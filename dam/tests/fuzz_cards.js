/* تست صمود كارت الطلب مع بيانات غريبة (جولة ٢١٠).
   البيانات بتيجي من السيرفر، لكن أي قيمة ناقصة/غريبة (null، صفر، نص طويل، HTML)
   مينفعش تكسر الشاشة أو تطلّع «undefined» أو «NaN» للمستخدم، ومينفعش تتحقن كـHTML.
   كل حالة هنا بتترسم لوحدها في jsdom وبتتفحص.
   لو jsdom مش متثبت، التست بيتخطى نفسه. */
'use strict';
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var ok = 0, bad = 0;
function check(name, cond, detail) {
  if (cond) { ok++; console.log('  نجح  ' + name); }
  else { bad++; console.log('  فشل  ' + name + (detail ? ' — ' + detail : '')); }
}

var JSDOM;
try { JSDOM = require('jsdom').JSDOM; }
catch (e) { console.log('jsdom مش متاح — التست اتخطى (npm install jsdom)'); process.exit(0); }

var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var libSrc = fs.readFileSync(path.join(root, 'lib.js'), 'utf8');
var appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

var BASE = {
  id: '11111111-1111-1111-1111-111111111111', blood_type: 'O+', units: 2,
  hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية',
  urgency: 'urgent', status: 'open', created_at: new Date().toISOString(), pledges: 0
};

var CASES = {
  'عدد أكياس null': { units: null },
  'عدد أكياس صفر': { units: 0 },
  'عدد أكياس ١': { units: 1 },
  'عدد أكياس ٢١': { units: 21 },
  'اسم مستشفى فاضي': { hospital_name: '' },
  'اسم مستشفى null': { hospital_name: null },
  'منطقة null': { area: null },
  'محافظة null': { governorate: null },
  'عدد متبرعين null': { pledges: null },
  'عدد متبرعين ٥': { pledges: 5 },
  'أولوية critical': { urgency: 'critical' },
  'أولوية null': { urgency: null },
  'حالة covered': { status: 'covered' },
  'حالة closed': { status: 'closed' },
  'تاريخ نشر null': { created_at: null },
  'تاريخ نشر غير صالح': { created_at: 'not-a-date' },
  'اسم مستشفى طويل جدًا': { hospital_name: 'مستشفى '.repeat(20) },
  'اسم فيه HTML': { hospital_name: '<img src=x onerror=alert(1)>' },
  'منطقة إنجليزي': { area: 'El-Walidya Street 15' },
  'فصيلة O-': { blood_type: 'O-' }
};

function boot(req) {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/requests',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  var w = dom.window;
  var resp = {
    bd_public_requests: { ok: true, total: 1, shown: 1, offset: 0, requests: [req] },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 },
    bd_me_json: { ok: false, error: 'الجلسة انتهت' },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 }
  };
  w.fetch = function (url) {
    var n = String(url).split('/rpc/')[1] || '';
    var o = resp[n] || { ok: true };
    return Promise.resolve({
      ok: true, status: 200,
      json: function () { return Promise.resolve(o); },
      text: function () { return Promise.resolve(JSON.stringify(o)); }
    });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  var errs = [];
  w.addEventListener('error', function (e) { errs.push(String(e.message || e.error)); });
  w.eval(libSrc);
  w.eval(appSrc);
  return { w: w, errs: errs };
}

(async function () {
  var names = Object.keys(CASES);
  for (var i = 0; i < names.length; i++) {
    var label = names[i];
    var req = Object.assign({}, BASE, CASES[label]);
    var ctx = boot(req);
    await new Promise(function (r) { setTimeout(r, 900); });
    var app = ctx.w.document.getElementById('app');
    var txt = (app.textContent || '').replace(/\s+/g, ' ').trim();
    var problems = [];
    if (/\bundefined\b|\bnull\b|\bNaN\b/.test(txt)) problems.push('نص فيه undefined/null/NaN');
    if (ctx.errs.length) problems.push('استثناء: ' + String(ctx.errs[0]).slice(0, 50));
    if (app.querySelectorAll('img[src="x"]').length) problems.push('HTML اتحقن كعنصر');
    if (!txt.length) problems.push('الصفحة فاضية');
    check('كارت الطلب مع ' + label, problems.length === 0, problems.join(' | ') + ' :: ' + txt.slice(0, 80));
    ctx.w.close();
  }

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
