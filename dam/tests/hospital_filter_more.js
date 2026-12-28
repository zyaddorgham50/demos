/* تست «شوف طلبات أقدم» في لوحة المستشفى مع فلتر الحالة (جولة ٢٢٩).
   العيب اللي التست بيحميه: أول صفحة بتيجي مفلترة على الحالة اللي المستشفى اختارتها،
   لكن زرار «شوف طلبات أقدم» كان بيطلب الصفحة اللي بعدها من غير الفلتر — فمستشفى
   بتشوف «مقفول» كانت بتلاقي طلبات مفتوحة بتتزق وسط القايمة، والعدّاد اللي على
   الزرار بيبقى عدّاد كل الطلبات مش عدّاد الفلتر.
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

function req(id, status, i) {
  return { id: id, blood_type: 'O+', units: 2, patient_name: '', governorate: 'أسيوط',
    area: 'الوليدية', address: 'شارع', contact_phone: '01000000003', urgency: 'normal',
    status: status, created_at: new Date(Date.now() - i * 3600e3).toISOString(),
    pledges: 1, pledges_ok: 1, pledges_ready: 0 };
}

/* ٤٥ طلب مقفول: أول صفحة ٣٠ والتانية ١٥. لو الفلتر اتبعت، الصفحة التانية مقفولة.
   لو الفلتر اتنسي (العيب)، السيرفر بيرجّع طلبات من كل الحالات — بنحاكي ده. */
function page(body) {
  var off = body.p_offset || 0;
  var filtered = body.p_status === 'closed';
  var out = [];
  var n = off === 0 ? 30 : 15;
  for (var i = 0; i < n; i++) {
    var idx = off + i;
    /* مفلتر: كلهم مقفولين. غير مفلتر: نصهم مفتوح (زي ما السيرفر بيعمل) */
    out.push(filtered ? req('c' + idx, 'closed', idx) : req('m' + idx, idx % 2 ? 'closed' : 'open', idx));
  }
  return { ok: true, requests: out, total: 45, open: 3, pledges: 45, shown: out.length, offset: off };
}

function boot() {
  var me = { ok: true, user: { id: 'h1', role: 'hospital', name: 'مستشفى فحص', org_name: 'مستشفى فحص',
    kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000000003',
    license_no: 'LIC-1', verified: true, is_active: true } };
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/#/hospital',
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  w.__calls = [];
  w.fetch = function (url, o) {
    var n = String(url).split('/rpc/')[1] || '';
    var body = {};
    try { body = JSON.parse((o && o.body) || '{}'); } catch (e) {}
    w.__calls.push({ name: n, body: body });
    var out;
    if (n === 'bd_me_json') out = me;
    else if (n === 'bd_my_requests') out = page(body);
    else if (n === 'bd_notifications') out = { ok: true, items: [], total: 0, unread: 0 };
    else if (n === 'bd_stats') out = { ok: true, donors: 1, hospitals: 1, open_requests: 3, fulfilled: 42 };
    else out = { ok: true };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.localStorage.setItem('dam.v2.token', 'tok-h');
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function callsTo(w, n) { return w.__calls.filter(function (c) { return c.name === n; }); }
function cards(w) { return Array.prototype.slice.call(w.document.querySelectorAll('#h-list > .card')); }
function statusesInList(w) {
  return cards(w).map(function (c) { return (c.textContent || ''); });
}

(async function () {
  var w = boot();
  await tick(1400);

  var chips = Array.prototype.slice.call(w.document.querySelectorAll('[data-hf]'));
  check('فلتر الحالة موجود (٤ اختيارات)', chips.length === 4, String(chips.length));
  check('أول صفحة اتطلبت', callsTo(w, 'bd_my_requests').length === 1);
  check('أول صفحة ٣٠ كارت', cards(w).length === 30, String(cards(w).length));
  check('زرار «شوف طلبات أقدم» ظاهر', !!w.document.getElementById('h-more'));

  /* ---------- ١) اختيار فلتر «مقفول» ---------- */
  var closedChip = chips.filter(function (c) { return c.getAttribute('data-hf') === 'closed'; })[0];
  closedChip.click();
  await tick(600);
  var c2 = callsTo(w, 'bd_my_requests');
  check('الفلتر اتبعت للسيرفر', c2.length === 2 && c2[1].body.p_status === 'closed',
    JSON.stringify(c2.map(function (x) { return x.body; })));
  check('القايمة المفلترة ٣٠ كارت', cards(w).length === 30, String(cards(w).length));

  /* ---------- ٢) «شوف طلبات أقدم» جوّه الفلتر ---------- */
  var more = w.document.getElementById('h-more');
  check('زرار «أقدم» لسه ظاهر بعد الفلتر', !!more);
  if (more) {
    more.click();
    await tick(700);
    var c3 = callsTo(w, 'bd_my_requests');
    check('الصفحة التانية اتطلبت', c3.length === 3, String(c3.length));
    check('الصفحة التانية بتحافظ على الفلتر', c3.length === 3 && c3[2].body.p_status === 'closed',
      JSON.stringify(c3[2] && c3[2].body));
    check('الـoffset صح', c3.length === 3 && c3[2].body.p_offset === 30,
      JSON.stringify(c3[2] && c3[2].body));
    check('القايمة بقت ٤٥ كارت', cards(w).length === 45, String(cards(w).length));
    var openLeak = statusesInList(w).filter(function (t) { return t.indexOf('مفتوح') !== -1; });
    check('مفيش طلب مفتوح اتزق في قايمة «مقفول»', openLeak.length === 0, String(openLeak.length));
    check('الزرار اختفى بعد ما القايمة كملت', !w.document.getElementById('h-more'));
  }
  w.close();

  /* ---------- ٣) من غير فلتر: «أقدم» بيفضل شغال ---------- */
  var v = boot();
  await tick(1400);
  var m2 = v.document.getElementById('h-more');
  check('من غير فلتر: الزرار ظاهر', !!m2);
  if (m2) {
    m2.click();
    await tick(700);
    var c4 = callsTo(v, 'bd_my_requests');
    check('من غير فلتر: صفحة تانية اتطلبت', c4.length === 2, String(c4.length));
    check('من غير فلتر: مفيش فلتر مضروب', !c4[1].body.p_status || c4[1].body.p_status === '',
      JSON.stringify(c4[1] && c4[1].body));
    check('من غير فلتر: القايمة ٤٥', cards(v).length === 45, String(cards(v).length));
  }
  v.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
