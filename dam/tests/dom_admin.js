/* تست DOM للوحة الإدارة (جولة ١٦٧).
   التطبيق كان عليه تست DOM، واللوحة لأ — مع إنها بتشيل عمليات خطيرة
   (تأكيد مستشفى، إيقاف حساب، حذف نهائي). التست بيشغّل admin.html في jsdom
   بردود وهمية ويتأكد من: الدخول، الهيكل، الجداول، الترقيم، وحذف الحساب
   (إنه بيسأل الأول ومابيبعتش غير لما يتأكد).
   محتاج jsdom: npm install jsdom (بيتخطى نفسه لو مش موجود). */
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
catch (e) {
  console.log('jsdom مش متاح — التست اتخطى (npm install jsdom)');
  process.exit(0);
}

var html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
var libSrc = fs.readFileSync(path.join(root, 'lib.js'), 'utf8');
var adminSrc = fs.readFileSync(path.join(root, 'admin.js'), 'utf8');

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

function a11y(doc, label) {
  var ids = {}, dup = [];
  [].forEach.call(doc.querySelectorAll('[id]'), function (el) {
    if (ids[el.id]) dup.push(el.id); else ids[el.id] = 1;
  });
  check(label + ': مفيش id متكرر', dup.length === 0, dup.join(', '));

  var unnamed = [];
  [].forEach.call(doc.querySelectorAll('input, select, textarea'), function (el) {
    if (el.type === 'hidden') return;
    var named = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title');
    if (!named && el.id) {
      var lab = doc.querySelector('label[for="' + el.id + '"]');
      if (lab) named = lab.textContent;
    }
    if (!named) unnamed.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''));
  });
  check(label + ': كل خانة ليها اسم', unnamed.length === 0, unnamed.join(', '));

  var emptyBtn = [];
  [].forEach.call(doc.querySelectorAll('button'), function (b) {
    var t = (b.textContent || '').trim() || b.getAttribute('aria-label');
    if (!t) emptyBtn.push(b.id || b.className);
  });
  check(label + ': كل زرار ليه اسم', emptyBtn.length === 0, emptyBtn.join(', '));
}

function boot(resp, code) {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/admin.html',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  var w = dom.window;
  w.__resp = resp || {};
  w.__calls = [];
  w.fetch = function (url, opts) {
    var name = String(url).split('/rpc/')[1] || '';
    var body = {};
    try { body = JSON.parse((opts && opts.body) || '{}'); } catch (e) {}
    w.__calls.push({ name: name, body: body });
    var out = w.__resp[name] || { ok: true };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  if (code) w.sessionStorage.setItem('dam.admin.code', code);
  w.eval(libSrc);
  w.eval(adminSrc);
  return { w: w, dom: dom };
}

var statsResp = { ok: true, stats: {
  donors: 12, hospitals: 3, hospitals_pending: 1, open_requests: 4, open_requests_visible: 3, pledges: 30,
  last_scrub: { at: new Date(Date.now() - 3600 * 1000).toISOString(), result: { scrubbed: 0 } },
  last_cleanup: { at: new Date(Date.now() - 7200 * 1000).toISOString(), result: { read_removed: 0 } }
} };
var hospResp = { ok: true, total: 250, hospitals: [
  { id: 'h1', org_name: 'مستشفى أ', phone: '01000000001', governorate: 'أسيوط', verified: false, is_active: true, created_at: new Date().toISOString() },
  { id: 'h2', org_name: 'مستشفى ب', phone: '01000000002', governorate: 'القاهرة', verified: true, is_active: true, created_at: new Date().toISOString() }
] };

(async function () {
  console.log('١) شاشة الدخول');
  var l = boot({});
  await tick(60);
  var rootEl = l.w.document.getElementById('admin');
  check('شاشة الكود ظهرت', (rootEl.textContent || '').indexOf('كود الإدارة') !== -1, (rootEl.textContent || '').slice(0, 60));
  var go = l.w.document.getElementById('a-go');
  check('في زرار دخول', !!go);
  l.w.__calls = [];
  if (go) go.dispatchEvent(new l.w.Event('click', { bubbles: true }));
  await tick(60);
  check('دخول بكود فاضي بيطلع رسالة', (l.w.document.getElementById('a-err').textContent || '').length > 0);
  check('دخول بكود فاضي ما بينداش السيرفر', l.w.__calls.length === 0, JSON.stringify(l.w.__calls.map(function (c) { return c.name; })));
  a11y(l.w.document, 'شاشة دخول اللوحة');
  l.w.close();

  console.log('\n٢) الدخول بكود صح والهيكل');
  var resp = { bd_admin_login: { ok: true }, bd_admin_stats: statsResp, bd_admin_hospitals: hospResp };
  var a = boot(resp);
  await tick(60);
  var inp = a.w.document.getElementById('a-code');
  inp.value = 'DAM-TEST-CODE';
  inp.dispatchEvent(new a.w.Event('input', { bubbles: true }));
  a.w.document.getElementById('a-go').dispatchEvent(new a.w.Event('click', { bubbles: true }));
  await tick(150);
  var text = (a.w.document.getElementById('admin').textContent || '');
  check('اللوحة فتحت بعد الكود', text.indexOf('المستشفيات') !== -1 && text.indexOf('المتبرعين') !== -1, text.slice(0, 80));
  check('الكود اتحفظ للجلسة', a.w.sessionStorage.getItem('dam.admin.code') === 'DAM-TEST-CODE');
  check('الإحصائيات ظهرت', text.indexOf('١٢') !== -1, text.slice(0, 160));
  check('سطر المهام المجدولة ظاهر', text.indexOf('آخر مسح') !== -1, text.slice(0, 200));
  check('جدول المستشفيات فيه الأسماء', text.indexOf('مستشفى أ') !== -1 && text.indexOf('مستشفى ب') !== -1);
  check('الترقيم بيقول صفحة ١ من ٢', text.indexOf('صفحة ١ من ٢') !== -1, text.slice(-160));
  a11y(a.w.document, 'لوحة الإدارة (فيها بيانات)');

  console.log('\n٣) الترقيم بيطلب الصفحة الصح');
  var next = a.w.document.getElementById('pg-next');
  check('زرار «التالي» موجود', !!next);
  if (next) {
    a.w.__calls = [];
    next.dispatchEvent(new a.w.Event('click', { bubbles: true }));
    await tick(150);
    var call = a.w.__calls.filter(function (c) { return c.name === 'bd_admin_hospitals'; })[0];
    check('الصفحة التانية بتتطلب بـoffset صح', !!call && call.body.p_offset === 200, JSON.stringify(call && call.body));
    var prev = a.w.document.getElementById('pg-prev');
    check('زرار «السابق» بقى شغال', !!prev && prev.disabled === false);
  }

  console.log('\n٤) حذف حساب بيسأل الأول');
  var dResp = { bd_admin_login: { ok: true }, bd_admin_stats: statsResp,
    bd_admin_donors: { ok: true, total: 1, donors: [
      { id: 'd1', name: 'متبرع للحذف', phone: '01000000003', blood_type: 'O+', governorate: 'أسيوط', is_active: true, created_at: new Date().toISOString() }
    ] },
    bd_admin_delete_user: { ok: true } };
  var d = boot(dResp);
  await tick(60);
  var di = d.w.document.getElementById('a-code');
  di.value = 'DAM-TEST-CODE';
  di.dispatchEvent(new d.w.Event('input', { bubbles: true }));
  d.w.document.getElementById('a-go').dispatchEvent(new d.w.Event('click', { bubbles: true }));
  await tick(150);
  var donorsTab = [].filter.call(d.w.document.querySelectorAll('.seg button'), function (b) { return b.getAttribute('data-tab') === 'donors'; })[0];
  check('تاب المتبرعين موجود', !!donorsTab);
  if (donorsTab) {
    donorsTab.dispatchEvent(new d.w.Event('click', { bubbles: true }));
    await tick(150);
    var delBtn = d.w.document.querySelector('[data-deluser]');
    check('زرار حذف الحساب موجود', !!delBtn, (d.w.document.getElementById('body').textContent || '').slice(0, 120));
    if (delBtn) {
      d.w.__calls = [];
      delBtn.dispatchEvent(new d.w.Event('click', { bubbles: true }));
      await tick(120);
      var confirmEl = d.w.document.getElementById('cf');
      check('بيظهر تأكيد قبل الحذف', !!confirmEl && confirmEl.getAttribute('aria-hidden') === 'false', confirmEl ? confirmEl.getAttribute('aria-hidden') : 'مفيش');
      check('الحذف ما اتبعتش قبل التأكيد', d.w.__calls.filter(function (c) { return c.name === 'bd_admin_delete_user'; }).length === 0);
      var okBtn = d.w.document.getElementById('cf-ok');
      if (okBtn) {
        okBtn.dispatchEvent(new d.w.Event('click', { bubbles: true }));
        await tick(150);
        var dc = d.w.__calls.filter(function (c) { return c.name === 'bd_admin_delete_user'; })[0];
        check('بعد التأكيد الحذف بيتبعت بالكود', !!dc && dc.body.p_code === 'DAM-TEST-CODE' && dc.body.p_id === 'd1', JSON.stringify(dc && dc.body));
      } else {
        check('زرار تأكيد الحذف موجود', false, 'مفيش cf-ok');
      }
    }
  }
  d.w.close();

  console.log('\n' + ok + ' نجح، ' + bad + ' فشل');
  process.exit(bad ? 1 : 0);
}());
