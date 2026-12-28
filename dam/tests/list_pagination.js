/* تست صفحات «شوف أقدم» لما القايمة بتتزحزح (جولة ٢٣٠).
   العيب: رقم الصفحة اللي بيتطلب (offset) كان بيتحسب من عدد الصفوف *المعروضة*،
   واللي بينقص لما بنشيل المكرر. فلو طلب جديد اتنشر بين الصفحتين (القايمة بتتزحزح
   لتحت صف واحد)، الصفحة اللي بعدها بترجع صف شفناه قبل كده → عدد المعروض ما بيزيدش
   → الزرار بيفضل بيطلب نفس الصفحة للأبد: «شوف طلبات أقدم (١)» ومفيش حاجة بتحصل،
   وآخر طلب في القايمة عمره ما بيظهر.
   المطلوب بعد الإصلاح: كل دوسة بتقدّم الصفحة بعدد الصفوف اللي رجعت من السيرفر،
   ولما مفيش صفوف جديدة الزرار بيختفي بدل ما يفضل معلّق.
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

function mkReq(i) {
  return { id: '00000000-0000-0000-0000-' + ('0000000000' + i).slice(-12), blood_type: 'O+', units: 2,
    hospital_name: 'مستشفى ' + i, governorate: 'أسيوط', area: 'الوليدية', urgency: 'normal',
    status: 'open', created_at: new Date(Date.now() - i * 60000).toISOString(), pledges: 0 };
}

/* ٤٥ طلب. بعد أول صفحة اتنشر طلب جديد فوق، فالقايمة بقت ٤٦ وكل حاجة اتزحزحت صف. */
var ROWS = [];
for (var i = 0; i < 45; i++) ROWS.push(mkReq(i));
var WITH_NEW = [mkReq(999)].concat(ROWS);

function pubPage(body) {
  var off = body.p_offset || 0;
  var list = off === 0 ? ROWS : WITH_NEW;   /* الصفحة الأولى قبل ما الطلب الجديد يتنشر */
  var out = list.slice(off, off + 30);
  return { ok: true, requests: out, total: 46, shown: out.length, offset: off };
}

function boot(hash, opts) {
  opts = opts || {};
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/' + hash,
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  w.__calls = [];
  w.__notifPage = opts.notifPage;
  w.fetch = function (url, o) {
    var n = String(url).split('/rpc/')[1] || '';
    var body = {};
    try { body = JSON.parse((o && o.body) || '{}'); } catch (e) {}
    w.__calls.push({ name: n, body: body });
    var out;
    if (n === 'bd_public_requests') out = pubPage(body);
    else if (n === 'bd_notifications') out = opts.notifPage ? opts.notifPage(body)
      : { ok: true, items: [], total: 0, unread: 0 };
    else if (n === 'bd_me_json') out = { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع',
      blood_type: 'A+', governorate: 'أسيوط', area: '', is_active: true, can_donate: true, phone: '01000000002' } };
    else if (n === 'bd_matching_requests') out = { ok: true, requests: [] };
    else if (n === 'bd_my_pledges') out = { ok: true, pledges: [], total: 0 };
    else if (n === 'bd_stats') out = { ok: true, donors: 1, hospitals: 1, open_requests: 46, fulfilled: 0, governorates: 1 };
    else out = { ok: true };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  if (opts.donor) w.localStorage.setItem('dam.v2.token', 'tok-d');
  w.eval(libSrc);
  w.eval(appSrc);
  return w;
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function cards(w) { return Array.prototype.slice.call(w.document.querySelectorAll('.card.flush a.rowitem, .card.flush a')); }
function hrefs(w) {
  return cards(w).map(function (a) { return a.getAttribute('href') || ''; });
}
function dupes(list) {
  var seen = {}, d = 0;
  list.forEach(function (x) { if (seen[x]) d++; seen[x] = 1; });
  return d;
}
function pubCalls(w) { return w.__calls.filter(function (c) { return c.name === 'bd_public_requests'; }); }

(async function () {
  /* ---------- ١) قايمة الطلبات العامة ---------- */
  var w = boot('#/requests/all', { donor: true });
  await tick(1500);
  check('القايمة اترسمت بأول ٣٠ طلب', cards(w).length === 30, String(cards(w).length));
  var more = w.document.getElementById('more-req');
  check('زرار «شوف طلبات أقدم» ظاهر', !!more, (w.document.getElementById('app').textContent || '').slice(0, 60));

  more.click();
  await tick(700);
  check('بعد الصفحة التانية: ٤٥ طلب (المكرر اتشال)', cards(w).length === 45, String(cards(w).length));
  check('مفيش تكرار في القايمة', dupes(hrefs(w)) === 0, String(dupes(hrefs(w))));
  var offs = pubCalls(w).map(function (c) { return c.body.p_offset; });
  check('الصفحة التانية اتطلبت من offset ٣٠', offs[offs.length - 1] === 30, JSON.stringify(offs));

  /* الطلب الجديد اتنشر فوق الصفحة الأولى، فـ«فاضل ١» عمره ما هيتوصل بالتمرير:
     المطلوب إن الزرار ما يفضلش معلّق وبيطلب نفس الصفحة للأبد. */
  var more2 = w.document.getElementById('more-req');
  check('الزرار لسه ظاهر لفاضل ١', !!more2, more2 ? more2.textContent : '—');
  if (more2) {
    var before = pubCalls(w).length;
    more2.click();
    await tick(800);
    check('دوسة زيادة طلبت صفحة جديدة فعلًا', pubCalls(w).length === before + 1,
      String(pubCalls(w).length - before));
    var offs2 = pubCalls(w).map(function (c) { return c.body.p_offset; });
    check('الصفحة الجديدة اتطلبت من مكان جديد مش نفس المكان',
      offs2[offs2.length - 1] === 46, JSON.stringify(offs2));
    check('مفيش صفحة اتطلبت مرتين ورا بعض (سبب التعليق)',
      offs2[offs2.length - 1] !== offs2[offs2.length - 2], JSON.stringify(offs2));
    check('الزرار اختفى لما مبقاش فيه جديد (مش معلّق للأبد)',
      !w.document.getElementById('more-req'));
    var bodyTxt = (w.document.body.textContent || '').replace(/\s+/g, ' ');
    check('وفيه رسالة بتقول مفيش أقدم', bodyTxt.indexOf('مفيش طلبات أقدم') !== -1, bodyTxt.slice(-120));
    check('مفيش تكرار بعد كل الدوسات', dupes(hrefs(w)) === 0, String(dupes(hrefs(w))));
  }
  w.close();

  /* ---------- ٢) شيت الإشعارات ---------- */
  var N = [];
  for (var j = 0; j < 45; j++) {
    N.push({ id: 'n' + j, kind: 'new_request', title: 'إشعار ' + j, body: '', request_id: null,
      is_read: true, created_at: new Date(Date.now() - j * 60000).toISOString() });
  }
  var N2 = [{ id: 'nnew', kind: 'new_request', title: 'إشعار جديد', body: '', request_id: null,
    is_read: false, created_at: new Date().toISOString() }].concat(N);
  var v = boot('#/me', { donor: true, notifPage: function (body) {
    var off = body.p_offset || 0;
    var list = off === 0 ? N : N2;
    var out = list.slice(off, off + 30);
    return { ok: true, items: out, total: 46, unread: off === 0 ? 0 : 1 };
  } });
  await tick(1500);
  var bell = v.document.getElementById('bell') || v.document.querySelector('[aria-label*="إشعار"], #bell-btn');
  check('جرس الإشعارات موجود', !!bell, (v.document.getElementById('app').textContent || '').slice(0, 40));
  if (bell) {
    bell.click();
    await tick(600);
    var nm = v.document.getElementById('n-more');
    check('زرار «شوف إشعارات أقدم» ظاهر', !!nm, nm ? nm.textContent : '—');
    if (nm) {
      nm.click();
      await tick(700);
      var nm2 = v.document.getElementById('n-more');
      if (nm2) {
        nm2.click();
        await tick(700);
        var nm3 = v.document.getElementById('n-more');
        if (nm3) {
          nm3.click();
          await tick(800);
        }
      }
      var items = v.document.querySelectorAll('.notif-item').length;
      check('شيت الإشعارات بطل يعلّق على «فاضل ١»', !v.document.getElementById('n-more'),
        'عناصر: ' + items);
      var ids = Array.prototype.slice.call(v.document.querySelectorAll('.notif-item'))
        .map(function (a) { return a.getAttribute('data-nid'); });
      check('مفيش إشعار مكرر في الشيت', dupes(ids) === 0, String(dupes(ids)));
    }
  }
  v.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
