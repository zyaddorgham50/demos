/* تست الحالة الفاضية في «استعداداتي» (جولة ٢٢٦).
   اللي كان: متبرع لسه ما سجلش استعداد في أي طلب كان بيشوف جملة وبس، من غير أي
   زرار يوديه على الطلبات — طريق مسدود.
   المطلوب: زرار «شوف الطلبات المفتوحة» بوديه على #/requests، والجملة نفسها تفضل.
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

var ME = { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع جديد', blood_type: 'O+',
  governorate: 'أسيوط', area: 'الوليدية', is_active: true, can_donate: true, phone: '01000000002' } };

function boot(pledges) {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/me',
    runScripts: 'outside-only', pretendToBeVisual: true
  });
  var w = dom.window;
  var resp = {
    bd_me_json: ME,
    bd_my_pledges: { ok: true, pledges: pledges, total: pledges.length },
    bd_matching_requests: { ok: true, requests: [] },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 0, fulfilled: 0, governorates: 1 },
    bd_public_requests: { ok: true, requests: [], total: 0, shown: 0, offset: 0 }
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
  w.localStorage.setItem('dam.v2.token', 'tok-d');
  w.eval(libSrc);
  w.eval(appSrc);
  return { w: w };
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

(async function () {
  /* ١) متبرع من غير استعدادات */
  var a = boot([]);
  await tick(1400);
  var app = a.w.document.getElementById('app');
  var t = (app.textContent || '').replace(/\s+/g, ' ');
  check('جملة الحالة الفاضية ظاهرة', t.indexOf('لسه ما سجلتش استعدادك') !== -1, t.slice(0, 120));
  var cta = Array.prototype.filter.call(app.querySelectorAll('a'), function (x) {
    return (x.textContent || '').indexOf('شوف الطلبات') !== -1;
  })[0];
  check('فيه زرار «شوف الطلبات المفتوحة»', !!cta);
  check('الزرار بودّي على قايمة الطلبات', !!cta && cta.getAttribute('href') === '#/requests',
    cta ? cta.getAttribute('href') : '—');
  a.w.close();

  /* ٢) متبرع عنده استعداد — الزرار ميظهرش مكان القايمة */
  var b = boot([{ created_at: new Date().toISOString(), request: { id: 'r1', blood_type: 'O+',
    hospital_name: 'مستشفى أ', governorate: 'أسيوط', status: 'open' } }]);
  await tick(1400);
  var app2 = b.w.document.getElementById('app');
  var t2 = (app2.textContent || '').replace(/\s+/g, ' ');
  check('مع وجود استعداد: الجملة مش ظاهرة', t2.indexOf('لسه ما سجلتش استعدادك') === -1);
  check('مع وجود استعداد: الطلب ظاهر', t2.indexOf('مستشفى أ') !== -1, t2.slice(0, 120));
  b.w.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
