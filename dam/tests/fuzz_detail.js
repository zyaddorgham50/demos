/* صفحة الطلب مع بيانات ناقصة أو مسمومة (جولة ٢٣٢).
   اللي بنتأكد منه: الصفحة اللي بتتفتح من لينك واتساب لازم تعرض حاجة معقولة مهما
   كان اللي رجع من السيرفر — مفيش استثناء بيكسر الصفحة، مفيش «undefined/null/NaN»
   في النص، وأي HTML جاي في اسم المستشفى أو الملاحظات بيتعرض كنص مش بيتنفذ.
   لو jsdom مش متثبت، التست بيتخطى نفسه. */
'use strict';
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var ok = 0, bad = 0;
function check(name, cond, detail) {
  if (cond) { ok++; console.log('  نجح  ' + name); }
  else { bad++; console.log('  فشل  ' + name + (detail ? ' — ' + String(detail).slice(0, 160) : '')); }
}

var JSDOM;
try { JSDOM = require('jsdom').JSDOM; }
catch (e) { console.log('jsdom مش متاح — التست اتخطى (npm install jsdom)'); process.exit(0); }

var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var libSrc = fs.readFileSync(path.join(root, 'lib.js'), 'utf8');
var appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

var RID = '44444444-4444-4444-4444-444444444444';

function base(over) {
  var r = { id: RID, blood_type: 'O+', units: 3, patient_name: 'مريض', hospital_name: 'مستشفى',
    governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000000000',
    urgency: 'normal', status: 'open', created_at: new Date().toISOString(), note: '', pledges: 1 };
  for (var k in (over || {})) r[k] = over[k];
  return r;
}

var CASES = [
  { name: 'كل الحقول الاختيارية فاضية', req: base({ blood_type: null, units: null, patient_name: null,
      hospital_name: null, governorate: null, area: null, address: null, contact_phone: null,
      urgency: null, created_at: null, note: null, pledges: null }) },
  { name: 'تاريخ مش صالح', req: base({ created_at: 'not-a-date' }) },
  { name: 'صفر أكياس وطلب مقفول', req: base({ units: 0, status: 'fulfilled', pledges: 0 }) },
  { name: 'أرقام ضخمة', req: base({ units: 999999, pledges: 100000 }) },
  { name: 'HTML في كل حقل نصي', req: base({ blood_type: '<img src=x onerror=alert(1)>', patient_name: '<b>x</b>',
      hospital_name: '<script>alert(1)</script>', governorate: '<i>x</i>', area: '<u>a</u>',
      address: '"><svg onload=alert(1)>', note: '<iframe src="//evil"></iframe>' }) },
  { name: 'الطلب مش موجود', missing: true }
];

function run(c) {
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/#/q/' + RID,
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  var errs = [];
  w.addEventListener('error', function (e) { errs.push(String(e.message)); });
  w.fetch = function (url) {
    var n = String(url).split('/rpc/')[1] || '';
    var out;
    if (n === 'bd_public_request') out = c.missing ? { ok: false, error: 'الطلب مش موجود أو اتشال' }
      : { ok: true, request: c.req, hospital_verified: true, hospital_kind: 'hospital' };
    else if (n === 'bd_notifications') out = { ok: true, items: [], total: 0, unread: 0 };
    else if (n === 'bd_me_json') out = { ok: false, error: 'الجلسة انتهت' };
    else out = { ok: true, pledges: [], requests: [] };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.eval(libSrc);
  w.eval(appSrc);
  return { w: w, errs: errs };
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

(async function () {
  for (var i = 0; i < CASES.length; i++) {
    var c = CASES[i];
    var r = run(c);
    await tick(900);
    var app = r.w.document.getElementById('app');
    var txt = (app.textContent || '').replace(/\s+/g, ' ').trim();
    check('[' + c.name + '] الصفحة عرضت حاجة', txt.length > 5, txt.slice(0, 60));
    check('[' + c.name + '] مفيش نص مكسور', !/\b(undefined|null|NaN|Invalid Date|\[object)\b/.test(txt), txt.slice(0, 140));
    check('[' + c.name + '] مفيش استثناء', r.errs.length === 0, r.errs.join(' | '));
    /* الأيقونات اللي التطبيق بيرسمها بنفسه svg عادي (من غير onload)، والـ<b> جزء من
       تصميم البانرات — اللي بيهمنا إن مفيش عنصر جاي من البيانات اتنفذ */
    var injected = app.querySelectorAll('script, iframe, img, object, embed, [onerror], [onload], [onclick]');
    check('[' + c.name + '] مفيش HTML اتنفذ', injected.length === 0, String(injected.length));
    if (c.missing) {
      check('[' + c.name + '] رسالة واضحة للمستخدم', txt.indexOf('مش موجود') !== -1, txt.slice(0, 80));
    }
    r.w.close();
  }

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
