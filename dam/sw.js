/* دم — service worker
   الاستراتيجية (جولة ١٧٨):
   - الصفحة نفسها (HTML): من الشبكة الأول، ولو النت قطع نرجّع آخر نسخة مخزّنة.
     عشان أي نشر جديد يوصل للمستخدم على طول.
   - الملفات المربوطة بنسخة (app.js?v=158, styles.css?v=158) والخطوط: من الكاش
     الأول. الرابط بيتغيّر مع كل نشر، فمفيش خطر نسخة قديمة — وكان قبل كده
     المستخدم بينزّل ١٧٠ كيلو كل مرة يفتح التطبيق على نت ضعيف.
   - أي حاجة تانية: من الشبكة الأول مع كاش احتياطي.
   - لو الطلب مش من نوع «صفحة» ومفيش نسخة مخزّنة، بنرجّع خطأ حقيقي بدل ما نرجّع
     index.html مكان ملف جافاسكريبت (كان المتصفح بياخد HTML بدل السكربت). */
var CACHE = 'dam-v3-125';
var SHELL = ['./', './index.html', './styles.css', './lib.js', './app.js', './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL).catch(function () {}); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* ملف ثابت المحتوى: الاسم بيتغيّر مع كل نشر أو إنه خط مش بيتغيّر */
function immutable(url) {
  if (/\?v=\d+$/.test(url.search)) return true;
  if (url.pathname.indexOf('/assets/fonts/') !== -1) return true;
  return false;
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.hostname.indexOf('supabase') !== -1) return;
  if (url.origin !== location.origin) return;

  if (immutable(url)) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
          }
          return res;
        });
      })
    );
    return;
  }

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (r) {
        if (r) return r;
        /* صفحة: نرجّع آخر نسخة من التطبيق. ملف: خطأ حقيقي. */
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
