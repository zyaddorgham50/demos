/* رقم «طلب تقدر تساعد فيه» في «حسابي» (جولة ٢٤٠).
   العيب اللي التست بيحميه: القايمة بترجّع ٦٠ كحد أقصى، فالتطبيق كان بيعرض عدد الصفوف
   (٦٠) بدل العدد الحقيقي (مثلاً ٦٥). دلوقتي بيعرض total اللي السيرفر بيرجّعه، ولو السيرفر
   (نسخة قديمة) مش بيرجّعه بيرجع لعدد الصفوف.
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

function mkReq(i) {
  return { id: '66666666-6666-6666-6666-' + ('0000000000' + i).slice(-12), blood_type: 'O+', units: 2,
    hospital_name: 'مستشفى ' + i, governorate: 'أسيوط', area: '', urgency: 'normal', status: 'open',
    created_at: new Date().toISOString(), pledges: 0 };
}

function boot(matching) {
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/#/me',
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  w.fetch = function (url) {
    var n = String(url).split('/rpc/')[1] || '';
    var out;
    if (n === 'bd_me_json') out = { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع', blood_type: 'O+',
      governorate: 'أسيوط', area: '', is_active: true, can_donate: true, phone: '01000000002',
      last_donation: null } };
    else if (n === 'bd_matching_requests') out = matching;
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
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

(async function () {
  var reqs = [];
  for (var i = 0; i < 60; i++) reqs.push(mkReq(i));

  var w = boot({ ok: true, requests: reqs, total: 65, can_donate: true });
  await tick(1200);
  var link = w.document.getElementById('see-matches');
  check('لينك «طلبات تقدر تساعد فيها» ظاهر', !!link, (w.document.getElementById('app').textContent || '').slice(0, 80));
  var txt = link ? (link.textContent || '').replace(/\s+/g, ' ') : '';
  check('الرقم المعروض هو العدد الحقيقي (٦٥)', txt.indexOf('٦٥') !== -1, txt);
  check('ومش عدد الصفوف المحدود (٦٠)', txt.indexOf('٦٠ ') === -1, txt);
  check('واللينك بيفتح كل المحافظات', link && link.getAttribute('href') === '#/requests/all');
  w.close();

  /* سيرفر قديم مش بيرجّع total: التطبيق يرجع لعدد الصفوف بدل ما يطلع فاضي */
  var v = boot({ ok: true, requests: reqs, can_donate: true });
  await tick(1200);
  var l2 = v.document.getElementById('see-matches');
  var t2 = l2 ? (l2.textContent || '').replace(/\s+/g, ' ') : '';
  check('من غير total: بيرجع لعدد الصفوف', t2.indexOf('٦٠') !== -1, t2);
  v.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
