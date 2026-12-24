/* دم — service worker: يخلي الشاشة الأساسية تفتح من غير نت، ومن غير ما يلمس طلبات Supabase */
var CACHE = 'dam-shell-v1';
var SCOPE = self.registration ? self.registration.scope : '/';

var CORE = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './assets/qrcode.js',
  './assets/fonts/cairo.css',
  './assets/fonts/cairo-arabic.woff2',
  './assets/fonts/cairo-latin.woff2',
  './assets/fonts/cairo-latin-ext.woff2',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-maskable-512.png',
  './assets/apple-touch-icon.png',
  './manifest.webmanifest'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(CORE).catch(function () { /* لو أصل واحد فشل، منكسرش التثبيت */ });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }

  /* أي طلب لسيرفر تاني (Supabase وغيره) يروح للشبكة زي ما هو */
  if (url.origin !== self.location.origin) return;

  var isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').indexOf('text/html') !== -1;
  var isCode = /\.(js|css)$/.test(url.pathname);

  if (isHTML || isCode) {
    /* الشبكة الأول (عشان التحديثات توصل)، ولو مفيش نت نرجع النسخة المحفوظة */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req).then(function (r) {
          return r || caches.match(SCOPE + 'index.html') || caches.match(SCOPE);
        });
      })
    );
    return;
  }

  /* الخطوط والأيقونات: من الكاش الأول */
  e.respondWith(
    caches.match(req).then(function (r) {
      if (r) return r;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      });
    })
  );
});
