/* تست تسمية زرار نسخ الأرقام في شيت متبرعين الطلب (جولة ٢٢٥).
   اللي كان: الزرار بيقول «انسخ أرقام المتوافقين» حتى لو في القايمة واحد سجل
   من غير حساب (فصيلته مش معروفة) — يعني الوصف مش دقيق.
   المطلوب: «المتوافقين» لو كل الأرقام فصيلتها معروفة ومتوافقة، و«المتبرعين»
   لو فيهم حد من غير حساب. المحتوى نفسه مايتغيرش (بياخد الكل زي الأول).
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

var RID = '88888888-8888-8888-8888-888888888888';

function row(o) {
  var base = { id: o.id, name: o.name, note: null, phone: o.phone, ready: true, scrubbed: false,
    days_left: null, blood_type: o.blood_type, created_at: new Date().toISOString(),
    registered: o.registered, ready_reason: null };
  return base;
}

function boot(pledges) {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/hospital',
    runScripts: 'outside-only', pretendToBeVisual: true
  });
  var w = dom.window;
  var resp = {
    bd_me_json: { ok: true, user: { id: 'h1', role: 'hospital', name: 'مستشفى', org_name: 'مستشفى الزوار',
      kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية', verified: true, is_active: true } },
    bd_my_requests: { ok: true, total: 1, open: 1, pledges: pledges.length, shown: 1,
      requests: [{ id: RID, blood_type: 'O+', units: 2, governorate: 'أسيوط', area: 'الوليدية',
        urgency: 'urgent', status: 'open', created_at: new Date().toISOString(), pledges: pledges.length, ready: 1 }] },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_request_pledges: { ok: true, limit: 200, shown: pledges.length, total: pledges.length, offset: 0,
      ready_count: 1, request_type: 'O+', pledges: pledges },
    bd_stats: { ok: true, donors: 2, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 }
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
  w.localStorage.setItem('dam.v2.token', 'tok-h');
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function openSheetAndGetButton(pledges) {
  var w = boot(pledges);
  await tick(1500);
  var btn = w.document.querySelector('[data-pledges]');
  if (btn) btn.click();
  await tick(1200);
  var copy = w.document.getElementById('pl-copy');
  var out = { w: w, copy: copy, text: copy ? (copy.textContent || '').trim() : '' };
  return out;
}

(async function () {
  /* ١) كلهم مسجلين ومتوافقين */
  var a = await openSheetAndGetButton([
    row({ id: 'p1', name: 'متبرع أول', phone: '01000077778', blood_type: 'O+', registered: true }),
    row({ id: 'p2', name: 'متبرع تاني', phone: '01000077779', blood_type: 'O-', registered: true })
  ]);
  check('زرار النسخ موجود (كلهم مسجلين)', !!a.copy);
  check('كلهم مسجلين: الزرار بيقول «المتوافقين»', a.text.indexOf('المتوافقين') !== -1, a.text);
  check('العدد صح', a.text.indexOf('٢') !== -1, a.text);
  a.w.close();

  /* ٢) فيهم زائر من غير فصيلة */
  var b = await openSheetAndGetButton([
    row({ id: 'p1', name: 'زائر بلا حساب', phone: '01000077777', blood_type: null, registered: false }),
    row({ id: 'p2', name: 'متبرع مسجل', phone: '01000077778', blood_type: 'O+', registered: true })
  ]);
  check('زرار النسخ موجود (فيهم زائر)', !!b.copy);
  check('فيهم زائر: الزرار بيقول «المتبرعين»', b.text.indexOf('المتبرعين') !== -1, b.text);
  check('مبيقولش «المتوافقين» في الحالة دي', b.text.indexOf('المتوافقين') === -1, b.text);
  check('العدد لسه بيعد الزائر', b.text.indexOf('٢') !== -1, b.text);
  b.w.close();

  /* ٣) زائر لوحده */
  var c = await openSheetAndGetButton([
    row({ id: 'p1', name: 'زائر', phone: '01000077777', blood_type: null, registered: false })
  ]);
  check('زائر لوحده: «المتبرعين»', !!c.copy && c.text.indexOf('المتبرعين') !== -1, c.text);
  c.w.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
