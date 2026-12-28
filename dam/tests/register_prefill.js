/* من استعداد الزائر للتسجيل: الإثبات + ملء الاسم والرقم (جولة ٢٣٤).
   اللي بنتأكد منه:
   - الزائر بيسجل استعداد → المتصفح بيحفظ الإثبات (claim) والاسم والرقم اللي كتبهم.
   - فورم «اعمل حساب متبرع» اللي بييجي بعدها بيفتح بالاسم والرقم (مش فاضي).
   - بعد الدخول/التسجيل التطبيق بيبعت الإثبات للسيرفر عشان الاستعداد يتربط بالحساب،
     وبعدها الإثبات بيتشال من المتصفح.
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

var RID = '55555555-5555-5555-5555-555555555555';
var REQ = { id: RID, blood_type: 'O+', units: 3, patient_name: 'مريض', hospital_name: 'مستشفى',
  governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000000000',
  urgency: 'normal', status: 'open', created_at: new Date().toISOString(), note: '', pledges: 0 };

function boot() {
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/#/q/' + RID,
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  w.__calls = [];
  w.fetch = function (url, o) {
    var n = String(url).split('/rpc/')[1] || '';
    var body = {};
    try { body = JSON.parse((o && o.body) || '{}'); } catch (e) {}
    w.__calls.push({ name: n, body: body });
    var out;
    if (n === 'bd_public_request') out = { ok: true, request: REQ, hospital_verified: true, hospital_kind: 'hospital' };
    else if (n === 'bd_pledge') out = { ok: true, claim: 'claim-abc-123', message: 'وصل للمستشفى' };
    else if (n === 'bd_my_pledges') out = { ok: true, pledges: [], total: 0 };
    else if (n === 'bd_claim_pledges') out = { ok: true, claimed: 1 };
    else if (n === 'bd_login') out = { ok: true, token: 'tok-new', user: { id: 'd1', role: 'donor', name: 'زياد',
      blood_type: 'O+', governorate: 'أسيوط', area: '', is_active: true, can_donate: true, phone: '01000099902' } };
    else if (n === 'bd_me_json') out = { ok: false, error: 'الجلسة انتهت' };
    else if (n === 'bd_notifications') out = { ok: true, items: [], total: 0, unread: 0 };
    else out = { ok: true };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function calls(w, n) { return w.__calls.filter(function (c) { return c.name === n; }); }
function store(w) {
  try { return JSON.parse(w.localStorage.getItem('dam.v2.pledges') || '{}'); } catch (e) { return {}; }
}

(async function () {
  var w = boot();
  await tick(1200);
  var cta = w.document.getElementById('pledge-btn');
  check('صفحة الطلب ظاهرة بزرار «أنا متبرع»', !!cta, (w.document.getElementById('app').textContent || '').slice(0, 60));
  if (!cta) { w.close(); process.exit(1); }
  cta.click();
  await tick(400);
  w.document.getElementById('p-name').value = 'زياد من الفورم';
  w.document.getElementById('p-phone').value = '01000099902';
  w.document.getElementById('p-go').click();
  await tick(700);

  var st = store(w);
  check('الاستعداد اتحفظ في المتصفح بالإثبات', !!(st[RID] && st[RID].claim === 'claim-abc-123'), JSON.stringify(st));
  check('ومعاه الاسم اللي كتبه', !!(st[RID] && st[RID].name === 'زياد من الفورم'), JSON.stringify(st[RID] || {}));
  check('ومعاه الرقم', !!(st[RID] && st[RID].phone === '01000099902'), JSON.stringify(st[RID] || {}));

  /* نفس المتصفح: نروح لفورم التسجيل من نفس الطلب */
  w.location.hash = '#/register/donor/q/' + RID;
  await tick(700);
  var nameEl = w.document.getElementById('r-name');
  var phoneEl = w.document.getElementById('r-phone');
  check('فورم التسجيل اتفتح', !!nameEl && !!phoneEl);
  check('الاسم متملّي تلقائيًا', !!nameEl && nameEl.value === 'زياد من الفورم', nameEl ? nameEl.value : '—');
  check('والرقم متملّي تلقائيًا', !!phoneEl && phoneEl.value === '01000099902', phoneEl ? phoneEl.value : '—');

  /* وبعد الدخول: الإثبات بيتبعت للسيرفر ويتشال من المتصفح */
  w.location.hash = '#/login';
  await tick(600);
  var lp = w.document.getElementById('l-phone');
  var lpw = w.document.getElementById('l-pass');
  check('شاشة الدخول ظاهرة', !!lp && !!lpw);
  if (lp && lpw) {
    lp.value = '01000099902';
    lpw.value = 'Dam12345';
    w.document.getElementById('l-go').click();
    await tick(900);
    var cl = calls(w, 'bd_claim_pledges');
    check('بعد الدخول: التطبيق بعت الإثبات للسيرفر', cl.length === 1, String(cl.length));
    check('وبالإثبات الصح', !!cl[0] && (cl[0].body.p_claims || []).indexOf('claim-abc-123') !== -1,
      cl[0] ? JSON.stringify(cl[0].body) : '—');
    check('وبعد ما اتربط، الإثبات اتشال من المتصفح', Object.keys(store(w)).length === 0, JSON.stringify(store(w)));
  }
  w.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
