/* حرس التحميل: لو ملفات التطبيق ما وصلتش (شبكة قطعت أو خطأ من الاستضافة)
   الصفحة تفضل فاضية — فبنقول للمستخدم إيه اللي حصل بدل شاشة بيضا.
   الملف ده خارجي (مش مضمّن في HTML) عشان نقدر نحط سياسة أمان محتوى (CSP)
   تمنع أي سكربت متزرع: script-src 'self' من غير unsafe-inline. */
(function () {
  window.__damBootCheck = function (force) {
    var app = document.getElementById('app');
    var root = document.getElementById('admin');
    if (!app && !root) return false;
    var host = app || root;
    if (host.getAttribute('data-boot-fallback') === '1') return false;
    if (!force) {
      if (app && typeof window.sheetClose === 'function') return false;
      if (root && root.textContent.replace(/\s+/g, '') !== '') return false;
    }
    host.setAttribute('data-boot-fallback', '1');
    host.innerHTML = '<div class="card stack">' +
      '<b style="font-size:17px">الصفحة مش حملت</b>' +
      '<div class="small muted">النت فصل أو السيرفر رد بخطأ مؤقت. اتأكد من الاتصال وجرب تاني.</div>' +
      '<button class="btn btn-lg btn-block" id="boot-retry">جرب تاني</button></div>';
    var b = document.getElementById('boot-retry');
    if (b) b.addEventListener('click', function () { location.reload(); });
    return true;
  };
  setTimeout(function () { window.__damBootCheck(); }, 7000);
})();
