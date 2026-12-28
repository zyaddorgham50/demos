/* تست فشل الشبكة في لوحة المستشفى (جولة ٢١٣).
   العيب اللي كان: لو الطلبات ماجتش (نت قطع)، اللوحة كانت تعرض رسالة خطأ من غير
   أي زرار — المستشفى لازم يقفل الصفحة ويفتحها تاني. المطلوب:
   - رسالة واضحة + زرار «جرب تاني».
   - الزرار بيعيد المحاولة فعلًا، ولو النت رجع اللوحة ترسم عادي.
   - التوكن مبيتمسحش (فشل شبكة مش جلسة منتهية).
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

var ME = { ok: true, user: { id: 'h1', role: 'hospital', name: 'مستشفى فحص', org_name: 'مستشفى فحص',
  kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000000003',
  license_no: 'L1', verified: true, is_active: true } };
var REQ = { id: '44444444-4444-4444-4444-444444444444', blood_type: 'O+', units: 2,
  governorate: 'أسيوط', area: 'الوليدية', urgency: 'normal', status: 'open',
  created_at: new Date().toISOString(), pledges: 0 };

function boot() {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/hospital',
    runScripts: 'outside-only', pretendToBeVisual: true
  });
  var w = dom.window;
  w.__fail = { bd_my_requests: true };
  w.__reqCalls = 0;
  w.fetch = function (url) {
    var n = String(url).split('/rpc/')[1] || '';
    if (n === 'bd_my_requests') {
      w.__reqCalls++;
      if (w.__fail.bd_my_requests) return Promise.reject(new Error('مفيش اتصال بالإنترنت'));
    }
    var resp = {
      bd_me_json: ME,
      bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
      bd_my_requests: { ok: true, requests: [REQ], total: 1, open: 1, pledges: 0, shown: 1 },
      bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 }
    };
    var o = resp[n] || { ok: true };
    return Promise.resolve({
      ok: true, status: 200,
      json: function () { return Promise.resolve(o); },
      text: function () { return Promise.resolve(JSON.stringify(o)); }
    });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.localStorage.setItem('dam.v2.token', 'tok-h');
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function appText(w) { return (w.document.getElementById('app').textContent || '').replace(/\s+/g, ' '); }

(async function () {
  var w = boot();
  /* فشل الشبكة: قراءة بتتكرر مرة بعد ١.٢ ثانية، فبنسيب وقت كافي */
  await tick(3600);
  var t = appText(w);
  check('شاشة الخطأ ظهرت', t.indexOf('مفيش اتصال') !== -1 || t.indexOf('مش قادر') !== -1, t.slice(0, 100));
  check('فيه زرار «جرب تاني»', !!w.document.getElementById('h-retry'), t.slice(0, 100));
  check('التوكن لسه موجود (فشل نت مش جلسة)', w.localStorage.getItem('dam.v2.token') === 'tok-h');
  check('الصفحة لسه على لوحة المستشفى', w.location.hash === '#/hospital', w.location.hash);

  var before = w.__reqCalls;
  w.__fail.bd_my_requests = false;   /* النت رجع */
  var btn = w.document.getElementById('h-retry');
  if (btn) btn.click();
  await tick(1200);
  check('الزرار أعاد المحاولة', w.__reqCalls > before, before + ' → ' + w.__reqCalls);
  var t2 = appText(w);
  check('اللوحة اترسمت بعد المحاولة', t2.indexOf('طلباتي') !== -1 && t2.indexOf('مستشفى فحص') !== -1, t2.slice(0, 120));
  check('مفيش رسالة خطأ بعد النجاح', t2.indexOf('مفيش اتصال') === -1);

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
