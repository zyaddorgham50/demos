/* دم — تحميل مسبق لبيانات الرئيسية (جولة ٢٨٦)
   المشكلة: التطبيق بيقعد لحد ما app.js (٤٧ كيلو مضغوط) ينزل ويتفسّر (~٨٥٠ مللي
   على نت موبايل) وبعدها بس بيبدأ أول نداء للسيرفر (~٧٠٠ مللي كمان). يعني القايمة
   بتظهر بعد ~١.٥ ثانية.
   الحل: الملف الصغير ده بيتحمّل في الهيد قبل app.js، وبيرمي النداءين على طول
   (الإحصائيات + أول ٨ طلبات) ويسيب الوعود على window. app.js بياخد النتيجة جاهزة.
   لو أي حاجة فشلت، app.js بيعمل النداء بنفسه عادي — يعني الملف ده تحسين بحت
   ومستحيل يعطّل التطبيق. */
(function () {
  var SB_URL = 'https://kibpwrwjhmvtuyecuwur.supabase.co';   /* لازم يطابق app.js */
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpYnB3cndqaG12dHV5ZWN1d3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwNjA4OTIsImV4cCI6MjExMzYzNjg5Mn0.v3EjW-LMwzhG03Da_a3IvA7Y1Q84_USlO7x2vU3gP78'; /* لازم يطابق app.js */
  var h = location.hash || '#/';
  /* الرئيسية بس — أي صفحة تانية مش محتاجة البيانات دي */
  if (h !== '' && h !== '#' && h !== '#/') return;
  function rpc(name, body) {
    return fetch(SB_URL + '/rest/v1/rpc/' + name, {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('http ' + r.status)); });
  }
  window.__damPF = {
    at: Date.now(),
    stats: rpc('bd_stats', {}),
    list: rpc('bd_public_requests', { p_limit: 8 })
  };
  /* من غير مستهلك، الخطأ ده مالوش لازمة */
  window.__damPF.stats.catch(function () {});
  window.__damPF.list.catch(function () {});
})();
