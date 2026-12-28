/* تست: الضغط على إشعار من الجرس وانت واقف على فلتر مش فيه الطلب (جولة ٢٢١).
   العيب اللي كان: المستشفى لو واقفة على فلتر «مفتوح» وضغطت إشعار عن طلب مقفول،
   مكنش بيحصل أي حاجة — لا الطلب بيظهر ولا المتبرعين بيتفتحوا. المطلوب:
   الفلتر يرجّع «الكل»، الطلب يظهر، وشيت المتبرعين يفتح لوحده.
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

var OPEN = { id: '66666666-6666-6666-6666-666666666666', blood_type: 'O+', units: 2,
  governorate: 'أسيوط', area: 'الوليدية', urgency: 'normal', status: 'open',
  created_at: new Date().toISOString(), pledges: 0, ready: 0 };
var DONE = { id: '77777777-7777-7777-7777-777777777777', blood_type: 'A+', units: 1,
  governorate: 'أسيوط', area: 'الوليدية', urgency: 'normal', status: 'closed',
  created_at: new Date().toISOString(), pledges: 2, ready: 1 };

function boot() {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/hospital',
    runScripts: 'outside-only', pretendToBeVisual: true
  });
  var w = dom.window;
  w.__calls = [];
  w.fetch = function (url, o) {
    var n = String(url).split('/rpc/')[1] || '';
    var body = {};
    try { body = JSON.parse((o && o.body) || '{}'); } catch (e) {}
    w.__calls.push({ n: n, body: body });
    var out;
    if (n === 'bd_my_requests') {
      var list = body.p_status === 'open' ? [OPEN] : [OPEN, DONE];
      out = { ok: true, requests: list, total: list.length, open: 1, pledges: 2, shown: list.length };
    } else if (n === 'bd_me_json') {
      out = { ok: true, user: { id: 'h1', role: 'hospital', name: 'مستشفى فحص', org_name: 'مستشفى فحص',
        kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية', verified: true, is_active: true } };
    } else if (n === 'bd_notifications') {
      out = { ok: true, total: 1, unread: 1, items: [{ id: 'n1', kind: 'request_status', is_read: false,
        title: 'الإدارة قفلت طلبك', body: 'اتقفل', request_id: DONE.id, created_at: new Date().toISOString() }] };
    } else if (n === 'bd_request_pledges') {
      out = { ok: true, pledges: [{ donor_id: 'd1', name: 'متبرع', blood_type: 'A+', status: 'ready',
        ready: true, created_at: new Date().toISOString(), phone: '01000000002' }], total: 1, ready: 1 };
    } else if (n === 'bd_notifications_read') {
      out = { ok: true, unread: 0 };
    } else {
      out = { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 };
    }
    return Promise.resolve({
      ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); }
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
function sheetOpen(w) { return w.document.getElementById('sheet-wrap').classList.contains('open'); }

(async function () {
  var w = boot();
  await tick(1500);

  /* ١) فلتر «مفتوح»: الطلب المقفول مش ظاهر */
  var chip = Array.prototype.filter.call(w.document.querySelectorAll('[data-hf]'),
    function (b) { return b.getAttribute('data-hf') === 'open'; })[0];
  check('فلتر «مفتوح» موجود', !!chip);
  if (chip) chip.click();
  await tick(900);
  check('الطلب المقفول مش ظاهر في فلتر «مفتوح»',
    !w.document.querySelector('[data-pledges="' + DONE.id + '"]'));
  check('الطلب المفتوح ظاهر', !!w.document.querySelector('[data-pledges="' + OPEN.id + '"]'));

  /* ٢) نفتح الجرس ونضغط الإشعار اللي بيخص الطلب المقفول */
  var bell = Array.prototype.filter.call(w.document.querySelectorAll('button'),
    function (b) { return (b.getAttribute('aria-label') || '').indexOf('شعار') !== -1; })[0];
  check('زرار الجرس موجود', !!bell);
  if (bell) bell.click();
  await tick(1200);
  var item = w.document.querySelector('.notif-item');
  check('الإشعار ظاهر في الشيت', !!item);
  if (item) item.click();
  await tick(1600);

  /* ٣) الفلتر رجع «الكل» والطلب ظهر وشيت المتبرعين اتفتح */
  var allChip = Array.prototype.filter.call(w.document.querySelectorAll('[data-hf]'),
    function (b) { return b.getAttribute('data-hf') === ''; })[0];
  check('الفلتر رجع «الكل»', !!allChip && allChip.getAttribute('aria-pressed') === 'true',
    allChip ? allChip.getAttribute('aria-pressed') : '—');
  check('الطلب المقفول بقى ظاهر', !!w.document.querySelector('[data-pledges="' + DONE.id + '"]'));
  check('شيت المتبرعين اتفتح', sheetOpen(w),
    (w.document.getElementById('sheet-body').textContent || '').slice(0, 60));
  var sheetTxt = (w.document.getElementById('sheet-body').textContent || '').replace(/\s+/g, ' ');
  check('الشيت بيعرض متبرعين الطلب الصح', sheetTxt.indexOf('متبرع') !== -1, sheetTxt.slice(0, 80));

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
