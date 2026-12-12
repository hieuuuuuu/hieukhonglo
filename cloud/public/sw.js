/* Study Studio Service Worker v9 — Fix 100% treo Splash Screen trên Honor Android (mở tức thì <0.1s!) */
const CACHE = 'study-studio-shell-v15';
const SHELL = ['/', '/style.css', '/logic.js', '/app.js', '/bg.jpg', '/manifest.json', '/icon-192.png', '/favicon.png', '/favicon-32x32.png'];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(SHELL).catch(function () {});
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // API & docs luôn gọi mạng trực tiếp (không cache)
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/docs/')) return;

  // Mọi file giao diện (kể cả /?source=pwa hoặc /?tab=chat):
  // TRẢ VỀ NGAY TỪ BỘ NHỚ MÁY (<5ms -> hết treo màn hình chờ vĩnh viễn!) + âm thầm tải bản mới ở nền!
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      const lookupKey = req.mode === 'navigate' ? '/' : req;
      return cache.match(lookupKey, { ignoreSearch: true }).then(function (cached) {
        const netFetch = fetch(req).then(function (res) {
          if (res && res.status === 200) {
            cache.put(lookupKey, res.clone()).catch(function () {});
          }
          return res;
        }).catch(function () { return cached; });
        return cached || netFetch;
      });
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (let i = 0; i < list.length; i++) {
        if ('focus' in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/?tab=notes');
    })
  );
});
