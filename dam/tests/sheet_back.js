/* تست زرار «رجوع» والشيت مفتوح (جولة ٢٠٩).
   العيب اللي كان: المستخدم بيفتح شيت (تعديل بياناتي مثلاً)، يكتب حاجة، يدوس
   «رجوع» (زرار أندرويد أو سهم المتصفح) → كان بيتنقل لصفحة تانية والشيت يتقفل
   واللي كتبه يضيع. المطلوب: «رجوع» يقفل الشيت ويفضل في نفس الصفحة.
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

var donorMe = { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع فحص', blood_type: 'A+', governorate: 'أسيوط',
  is_active: true, can_donate: true, phone: '01000000002' } };
var resp = {
  bd_me_json: donorMe,
  bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
  bd_my_pledges: { ok: true, pledges: [], total: 0 },
  bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 0, fulfilled: 0, governorates: 1 },
  bd_public_requests: { ok: true, total: 0, shown: 0, offset: 0, requests: [] },
  bd_update_donor: { ok: true, user: donorMe.user }
};

function boot(hash) {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/' + hash,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  var w = dom.window;
  w.fetch = function (url, opts) {
    var name = String(url).split('/rpc/')[1] || '';
    var out = resp[name] || { ok: true };
    return Promise.resolve({
      ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); }
    });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.localStorage.setItem('dam.v2.token', 'tok-1');
  w.eval(libSrc);
  w.eval(appSrc);
  return { dom: dom, w: w };
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function sheetOpen(w) { return w.document.getElementById('sheet-wrap').classList.contains('open'); }

(async function () {
  var ctx = boot('#/me');
  await tick(1200);
  var w = ctx.w;
  check('صفحة حسابي اترسمت', !!w.document.getElementById('d-edit'), (w.document.getElementById('app').textContent || '').slice(0, 60));
  if (!w.document.getElementById('d-edit')) { w.close(); process.exit(1); }

  var lenBefore = w.history.length;
  w.document.getElementById('d-edit').click();
  await tick(400);
  check('شيت التعديل اتفتح', sheetOpen(w));
  check('الفتح سجّل خطوة في تاريخ المتصفح', w.history.length === lenBefore + 1, lenBefore + ' → ' + w.history.length);
  check('العنوان ما اتغيرش', w.location.hash === '#/me', w.location.hash);

  /* المستخدم بيكتب وزن، وبعدها بيدوس «رجوع» (popstate) */
  var wt = w.document.getElementById('e-weight');
  check('خانة الوزن موجودة', !!wt);
  if (wt) wt.value = '88';

  w.dispatchEvent(new w.Event('popstate'));
  await tick(400);
  check('«رجوع» قفل الشيت', !sheetOpen(w));
  check('«رجوع» ساب المستخدم في نفس الصفحة', w.location.hash === '#/me', w.location.hash);

  /* «رجوع» تاني بعد ما الشيت اتقفل = تنقّل عادي (مش هنختبره هنا: jsdom مش بيرجّع الـhash) */
  check('الشيت اتقفل من غير ما يعلّق خطوة زيادة', w.history.length === lenBefore + 1,
    lenBefore + ' → ' + w.history.length);

  /* قفل الشيت بالزرار «×» لازم يشيل خطوة التاريخ كمان */
  var ctx2 = boot('#/me');
  await tick(1200);
  var w2 = ctx2.w;
  var len2 = w2.history.length;
  w2.document.getElementById('d-edit').click();
  await tick(400);
  check('الفتح التاني سجّل خطوة', w2.history.length === len2 + 1, len2 + ' → ' + w2.history.length);
  var x = w2.document.querySelector('#sheet-body .sheet-x') ||
          Array.prototype.filter.call(w2.document.querySelectorAll('button'), function (b) {
            return (b.textContent || '').trim() === 'رجوع'; })[0];
  var closer = w2.document.querySelector('.sheet-x') || x;
  if (closer) closer.click(); else w2.sheetClose && w2.sheetClose();
  await tick(500);
  check('القفل بالزرار قفل الشيت', !sheetOpen(w2));

  /* Escape كمان لازم يقفل من غير ما يعلّق */
  var ctx3 = boot('#/me');
  await tick(1200);
  var w3 = ctx3.w;
  w3.document.getElementById('d-edit').click();
  await tick(400);
  check('شيت تالت اتفتح', sheetOpen(w3));
  w3.document.dispatchEvent(new w3.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await tick(400);
  check('Escape قفل الشيت', !sheetOpen(w3));

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
