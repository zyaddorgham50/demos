/* بيانات المستخدم على الجهاز بتتشال مع الخروج (جولة ٢٤١).
   العيب اللي التست بيحميه: على موبايل مشترك، بعد ما حد يخرج، كانت بتفضل في المتصفح:
   - إثباتات استعداد الزائر ومعاها الاسم والرقم اللي كتبهم،
   - نسخة آخر الطلبات اللي فتحها.
   فاللي بعده يفتح فورم التسجيل من نفس اللينك يلاقي اسم ورقم اللي قبله متملّيين.
   المطلوب: الخروج (وكذلك انتهاء الجلسة) يمسح الاتنين، ويسيب إشارة «شفت شرح التثبيت»
   لأنها مش شخصية.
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

var RID = '77777777-7777-7777-7777-777777777777';
var REQ = { id: RID, blood_type: 'O+', units: 2, patient_name: 'مريض', hospital_name: 'مستشفى',
  governorate: 'أسيوط', area: '', address: 'شارع', contact_phone: '01000000000', urgency: 'normal',
  status: 'open', created_at: new Date().toISOString(), note: '', pledges: 0 };

function boot(opts) {
  opts = opts || {};
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/#/me',
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  w.fetch = function (url) {
    var n = String(url).split('/rpc/')[1] || '';
    var out;
    if (n === 'bd_me_json') out = opts.sessionGone
      ? { ok: false, error: 'الجلسة انتهت، ادخل تاني' }
      : { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع', blood_type: 'O+', governorate: 'أسيوط',
          area: '', is_active: true, can_donate: true, phone: '01000000002', last_donation: null } };
    else if (n === 'bd_public_request') out = { ok: true, request: REQ, hospital_verified: true, mine: false };
    else if (n === 'bd_matching_requests') out = { ok: true, requests: [], total: 0 };
    else if (n === 'bd_my_pledges') out = { ok: true, pledges: [], total: 0 };
    else if (n === 'bd_notifications') out = { ok: true, items: [], total: 0, unread: 0 };
    else out = { ok: true };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.localStorage.setItem('dam.v2.token', 'tok');
  w.localStorage.setItem('dam.v2.pledges', JSON.stringify((function () {
    var o = {}; o[RID] = { claim: 'c1', name: 'زياد', phone: '01000000002', at: Date.now() }; return o;
  })()));
  w.localStorage.setItem('dam.v2.cache.req', JSON.stringify((function () {
    var o = {}; o[RID] = { at: Date.now(), res: { ok: true, request: REQ } }; return o;
  })()));
  w.localStorage.setItem('dam.v2.cache.list', JSON.stringify({ '|': { at: Date.now(), res: { ok: true, requests: [] } } }));
  w.localStorage.setItem('dam.v2.installx', '1');
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function keys(w) {
  var out = [];
  for (var i = 0; i < w.localStorage.length; i++) out.push(w.localStorage.key(i));
  return out.sort();
}

(async function () {
  /* ١) الخروج اليدوي */
  var w = boot();
  await tick(1200);
  check('قبل الخروج: بيانات محفوظة على الجهاز', keys(w).length >= 4, JSON.stringify(keys(w)));
  var outBtn = w.document.getElementById('d-out');
  check('زرار الخروج موجود', !!outBtn, (w.document.getElementById('app').textContent || '').slice(0, 60));
  if (outBtn) {
    outBtn.dispatchEvent(new w.Event('click', { bubbles: true }));
    await tick(500);
    var k = keys(w);
    check('التوكن اتشال', k.indexOf('dam.v2.token') === -1, JSON.stringify(k));
    check('إثباتات الاستعداد (وفيها الاسم والرقم) اتشالت', k.indexOf('dam.v2.pledges') === -1, JSON.stringify(k));
    check('نسخة الطلبات اتشالت', k.indexOf('dam.v2.cache.req') === -1, JSON.stringify(k));
    check('نسخة القوايم اتشالت', k.indexOf('dam.v2.cache.list') === -1, JSON.stringify(k));
    check('إشارة شرح التثبيت فضلت (مش شخصية)', k.indexOf('dam.v2.installx') !== -1, JSON.stringify(k));
  }
  w.close();

  /* ٢) انتهاء الجلسة (المستخدم ما داسش خروج) */
  var v = boot({ sessionGone: true });
  await tick(1400);
  var k2 = keys(v);
  check('انتهاء الجلسة: التوكن اتشال', k2.indexOf('dam.v2.token') === -1, JSON.stringify(k2));
  check('انتهاء الجلسة: إثباتات الاستعداد اتشالت', k2.indexOf('dam.v2.pledges') === -1, JSON.stringify(k2));
  v.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
