/* دم — service worker
   الاستراتيجية (جولة ١٧٨):
   - الصفحة نفسها (HTML): من الشبكة الأول، ولو النت قطع نرجّع آخر نسخة مخزّنة.
     عشان أي نشر جديد يوصل للمستخدم على طول.
   - الملفات المربوطة بنسخة (app.js?v=171, styles.css?v=171) والخطوط: من الكاش
     الأول. الرابط بيتغيّر مع كل نشر، فمفيش خطر نسخة قديمة — وكان قبل كده
     المستخدم بينزّل ١٧٠ كيلو كل مرة يفتح التطبيق على نت ضعيف.
   - أي حاجة تانية: من الشبكة الأول مع كاش احتياطي.
   - لو الطلب مش من نوع «صفحة» ومفيش نسخة مخزّنة، بنرجّع خطأ حقيقي بدل ما نرجّع
     index.html مكان ملف جافاسكريبت (كان المتصفح بياخد HTML بدل السكربت). */
var CACHE = 'dam-v3-193';
var SLOW_MS = 3000;   /* قد إيه نستنى الشبكة قبل ما نعرض النسخة المخزّنة */
/* جولة ٢٨٤: ملفات التطبيق (app.js/lib.js/styles.css/boot.js) مش في القايمة دي.
   كانت بتتحمّل مرتين في أول زيارة: مرة من الصفحة بـ?v= ومرة للكاش بالاسم من غير
   ?v= — والنسخة المخزّنة دي كانت بتفضل مالهاش لازمة لأن الصفحة بتطلب الـ?v=
   على طول. الملفات دي بتتخزّن لوحدها من معالج الطلبات (immutable). */
var SHELL = ['./', './index.html', './manifest.webmanifest', './assets/icon-192.png', './assets/icon-512.png'];

/* جولة ٢٨٥: بعد ما بنخزّن الصفحة، بنقرا منها أسماء ملفات التطبيق بإصدارها
   (?v=) وبنخزّنها بنفس الروابط اللي الصفحة هتطلبها. الطلب هنا بيجي من كاش
   المتصفح (الملفات لسه اتحمّلت دلوقتي) فمفيش تحميل زيادة — بس الزيارة الجاية
   بتلاقي كل حاجة في كاش الـSW بدل ما تنزّل الـ١٧٠ كيلو تاني. */
function cacheVersioned() {
  return caches.open(CACHE).then(function (c) {
    return c.match('./index.html').then(function (r) { return r ? r.text() : ''; })
      .then(function (html) {
        var seen = {}, urls = [], m;
        var re = /(?:src|href)="([^"?#]+\?v=\d+)"/g;
        while ((m = re.exec(html))) { if (!seen[m[1]]) { seen[m[1]] = 1; urls.push(m[1]); } }
        if (!urls.length) return;
        return c.addAll(urls).catch(function () {});
      });
  }).catch(function () {});
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL).catch(function () {}); })
    .then(function () { return cacheVersioned(); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function offlinePage() {
  return new Response('', { status: 504, statusText: 'offline' });
}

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

  /* صفحة: بنجري بين الشبكة والكاش. على نت ضعيف (٢G) طلب الصفحة ممكن يعلّق
     ثواني طويلة والمستخدم قاعد قدام شاشة بيضا، مع إن عنده نسخة مخزّنة شغالة.
     فلو الشبكة ما ردّتش في SLOW_MS بنرجّع النسخة المخزّنة على طول، والطلب
     بيكمّل في الخلفية وبيحدّث الكاش — الزيارة اللي بعدها تبقى على الجديد. */
  if (req.mode === 'navigate') {
    e.respondWith(new Promise(function (resolve) {
      var done = false;
      var fallback = null;
      var timer = setTimeout(function () {
        if (done) return;
        done = true;
        (fallback || caches.match('./index.html')).then(function (r) {
          if (r) resolve(r);
          /* مفيش كاش خالص: بنستنى الشبكة لحد ما ترد أو تفشل */
          else fetch(req).then(resolve, function () { resolve(offlinePage()); });
        });
      }, SLOW_MS);
      fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        if (done) return;
        done = true; clearTimeout(timer); resolve(res);
      }).catch(function () {
        if (done) return;
        done = true; clearTimeout(timer);
        (fallback || caches.match(req)).then(function (r) {
          resolve(r || caches.match('./index.html').then(function (p) { return p || offlinePage(); }));
        });
      });
      fallback = caches.match('./index.html');
    }));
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
        /* ملف مش صفحة: خطأ حقيقي بدل ما نرجّع HTML مكان جافاسكريبت */
        return new Response('', { status: 504, statusText: 'offline' });
      });
    })
  );
});
