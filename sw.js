/* اتعلم مع فارس - service worker
   غيّر رقم النسخة (CACHE) مع كل تحديث كبير، وبعدها التطبيق بياخد النسخة الجديدة أول ما يتفتح. */
var CACHE = 'fares-v4';
var CORE = ['./', 'index.html', 'app.js', 'data.js', 'thumbs.js', 'manifest.json',
            'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'splash.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isCode(url) {
  return /\.js$/.test(url.pathname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  // الصفحة نفسها: من النت الأول، ولو مفيش نت من الكاش
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        if (r && r.ok) {
          var cl = r.clone();
          caches.open(CACHE).then(function (c) { c.put('index.html', cl); });
        }
        return r;
      }).catch(function () {
        return caches.match('index.html', { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('./');
        });
      })
    );
    return;
  }

  // ملفات المجموعات والكود: الكاش فورًا وبعدين يتحدث في الخلفية
  if (isCode(url)) {
    e.respondWith(
      caches.match(req, { ignoreSearch: true }).then(function (hit) {
        var net = fetch(req).then(function (r) {
          if (r && r.ok) {
            var cl = r.clone();
            caches.open(CACHE).then(function (c) { c.put(req, cl); });
          }
          return r;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
    return;
  }

  // الباقي (صور وأيقونات): من الكاش الأول
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req).then(function (r) {
        if (r && r.ok) {
          var cl = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, cl); });
        }
        return r;
      });
    })
  );
});
