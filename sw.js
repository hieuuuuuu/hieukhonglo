/* Study Studio Service Worker v25 — Tự động cập nhật tức thì (Network-First OTA) cho HTML/JS/CSS, KHÔNG cần tải lại APK! */
const CACHE = 'study-studio-shell-v28';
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

  const isCodeOrDoc = req.mode === 'navigate' || /\.(html|js|css|json)$/i.test(url.pathname) || url.pathname === '/';
  const lookupKey = req.mode === 'navigate' ? '/' : req;

  if (isCodeOrDoc) {
    // NETWORK-FIRST (timeout 2.5s): luôn nhận bản cập nhật mới nhất NGAY LẦN MỞ ĐẦU TIÊN, offline thì mới lấy cache!
    event.respondWith(
      caches.open(CACHE).then(function (cache) {
        return new Promise(function (resolve) {
          let done = false;
          const timer = setTimeout(function () {
            if (done) return;
            cache.match(lookupKey, { ignoreSearch: true }).then(function (c) {
              if (!done && c) { done = true; resolve(c); }
            });
          }, 2500);

          fetch(req, { cache: 'no-cache' }).then(function (res) {
            if (res && res.status === 200) {
              cache.put(lookupKey, res.clone()).catch(function () {});
            }
            clearTimeout(timer);
            if (!done) { done = true; resolve(res); }
          }).catch(function () {
            clearTimeout(timer);
            cache.match(lookupKey, { ignoreSearch: true }).then(function (c) {
              if (!done) { done = true; resolve(c || new Response('Offline', { status: 503 })); }
            });
          });
        });
      })
    );
    return;
  }

  // Ảnh / icon tĩnh: Cache-First cho mượt
  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(lookupKey, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (res) {
          if (res && res.status === 200) cache.put(lookupKey, res.clone()).catch(function () {});
          return res;
        });
      });
    })
  );
});

// Nhận Native Web Push từ Cloudflare Cloud 24/7 — rung & phát âm thanh mặc định của điện thoại (KHÔNG cần ntfy!)
self.addEventListener('push', function (event) {
  let data = { title: 'Nhắc nhở', body: 'Bạn có nhiệm vụ đến hạn trên Study Studio!', noteId: '' };
  try {
    if (event.data) data = Object.assign(data, event.data.json());
  } catch (e) {
    try { if (event.data) data.body = event.data.text(); } catch (err) {}
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Nhắc nhở', {
      body: data.body || 'Kiểm tra Study Studio!',
      icon: '/icon-192.png',
      badge: '/favicon-32x32.png',
      vibrate: [220, 100, 220],
      silent: false,
      requireInteraction: true,
      tag: 'study-studio-rem-' + (data.noteId || Date.now()),
      renotify: true,
      data: { noteId: data.noteId || '' },
      actions: data.noteId ? [
        { action: 'done', title: 'Hoàn thành' },
        { action: 'snooze', title: 'Báo lại' }
      ] : []
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  const noteId = (event.notification && event.notification.data && event.notification.data.noteId) || '';
  const act = event.action || '';
  event.notification.close();

  if ((act === 'done' || act === 'snooze') && noteId) {
    event.waitUntil(
      fetch('/api/note-push-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: act, noteId: noteId })
      }).catch(function () {})
    );
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (let i = 0; i < list.length; i++) {
        if ('focus' in list[i]) return list[i].focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/?tab=home');
    })
  );
});
