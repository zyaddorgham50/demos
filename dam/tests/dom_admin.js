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

  console.log('\n٤ب) المثنى في أرقام اللوحة');
  var dualStats = { ok: true, stats: {
    donors: 2, hospitals: 2, hospitals_pending: 2, open_requests: 2, open_requests_visible: 2, pledges: 2,
    last_scrub: { at: new Date(Date.now() - 7200 * 1000).toISOString(), result: {} },
    last_cleanup: { at: new Date(Date.now() - 2 * 24 * 3600 * 1000).toISOString(), result: {} }
  } };
  var dc2 = boot({ bd_admin_login: { ok: true }, bd_admin_stats: dualStats,
    bd_admin_hospitals: { ok: true, total: 0, hospitals: [] } });
  await tick(60);
  var dci = dc2.w.document.getElementById('a-code');
  dci.value = 'DAM-TEST-CODE';
  dci.dispatchEvent(new dc2.w.Event('input', { bubbles: true }));
  dc2.w.document.getElementById('a-go').dispatchEvent(new dc2.w.Event('click', { bubbles: true }));
  await tick(200);
  var stxt = (dc2.w.document.getElementById('stats').textContent || '');
  check('اللوحة: «مستنيين» مش «٢ مستني»', stxt.indexOf('مستنيين') !== -1 && stxt.indexOf('٢ مستني)') === -1, stxt.slice(0, 200));
  check('اللوحة: «من ساعتين» مش «من ٢ ساعة»', stxt.indexOf('من ساعتين') !== -1, stxt.slice(0, 220));
  check('اللوحة: «من يومين» مش «من ٢ يوم»', stxt.indexOf('من يومين') !== -1, stxt.slice(0, 220));
  check('اللوحة: مفيش «٢ ساعة» ولا «٢ يوم»', stxt.indexOf('٢ ساعة') === -1 && stxt.indexOf('٢ يوم') === -1, stxt.slice(0, 220));
  dc2.w.close();

  console.log('\n٥) حوار التأكيد: فوكس، Escape، حبس الفوكس، ورجوع الفوكس');
  async function openConfirm() {
    var resp = { bd_admin_login: { ok: true }, bd_admin_stats: statsResp,
      bd_admin_donors: { ok: true, total: 1, donors: [
        { id: 'd1', name: 'متبرع للحذف', phone: '01000000003', blood_type: 'O+', governorate: 'أسيوط', is_active: true, created_at: new Date().toISOString() }
      ] },
      bd_admin_delete_user: { ok: true } };
    var d = boot(resp);
    await tick(60);
    var di = d.w.document.getElementById('a-code');
    di.value = 'DAM-TEST-CODE';
    di.dispatchEvent(new d.w.Event('input', { bubbles: true }));
    d.w.document.getElementById('a-go').dispatchEvent(new d.w.Event('click', { bubbles: true }));
    await tick(150);
    var dt = [].filter.call(d.w.document.querySelectorAll('.seg button'), function (b) { return b.getAttribute('data-tab') === 'donors'; })[0];
    dt.dispatchEvent(new d.w.Event('click', { bubbles: true }));
    await tick(150);
    var del = d.w.document.querySelector('[data-deluser]');
    d.w.__calls = [];
    /* الفوكس على الزرار الأول زي ما بيحصل لما المستخدم يوصله بالكيبورد
       (jsdom مابيفوكسش الزرار لوحده مع click صناعي) */
    del.focus();
    del.dispatchEvent(new d.w.Event('click', { bubbles: true }));
    await tick(80);
    return { d: d, del: del };
  }

  var c1 = await openConfirm();
  var cd1 = c1.d.w.document;
  check('الحوار المفتوح عليه role=dialog وaria-modal', cd1.getElementById('cf').getAttribute('role') === 'dialog' &&
    cd1.getElementById('cf').getAttribute('aria-modal') === 'true');
  check('الفوكس دخل جوه الحوار على «رجوع»', cd1.activeElement === cd1.getElementById('cf-no'),
    cd1.activeElement ? (cd1.activeElement.id || cd1.activeElement.tagName) : 'مفيش فوكس');
  check('الصفحة اللي ورا الحوار مابتسكرولش', c1.d.w.document.body.style.overflow === 'hidden', c1.d.w.document.body.style.overflow);
  /* الترتيب في الصفحة: cf-ok ثم cf-no. Tab من الآخر (cf-no) لازم يلف للأول (cf-ok) */
  cd1.getElementById('cf-no').focus();
  cd1.getElementById('cf-no').dispatchEvent(new c1.d.w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  await tick(20);
  check('Tab من آخر زرار بيلف لأول زرار', cd1.activeElement === cd1.getElementById('cf-ok'),
    cd1.activeElement ? cd1.activeElement.id : 'مفيش');
  cd1.getElementById('cf-ok').dispatchEvent(new c1.d.w.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
  await tick(20);
  check('Shift+Tab من أول زرار بيرجع لآخر زرار', cd1.activeElement === cd1.getElementById('cf-no'),
    cd1.activeElement ? cd1.activeElement.id : 'مفيش');
  cd1.body.focus();
  cd1.body.dispatchEvent(new c1.d.w.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  await tick(20);
  check('Tab والفوكس بره الحوار بيرجّعه جوه', cd1.activeElement === cd1.getElementById('cf-ok'),
    cd1.activeElement ? cd1.activeElement.id : 'مفيش');
  cd1.dispatchEvent(new c1.d.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await tick(60);
  check('Escape بيقفل الحوار', cd1.getElementById('cf').getAttribute('aria-hidden') === 'true' && !cd1.getElementById('cf').classList.contains('open'));
  check('Escape مابيبعتش حذف', c1.d.w.__calls.filter(function (c) { return c.name === 'bd_admin_delete_user'; }).length === 0,
    JSON.stringify(c1.d.w.__calls.map(function (c) { return c.name; })));
  check('الفوكس رجع لزرار اللي فتح الحوار', cd1.activeElement === c1.del,
    cd1.activeElement ? (cd1.activeElement.id || cd1.activeElement.tagName) : 'مفيش فوكس');
  check('قفل الحوار رجّع السكرول', cd1.body.style.overflow === '', cd1.body.style.overflow);
  c1.d.w.close();

  /* حوارين مع بعض: التاني بيترفض ومفيش عمليتين */
  var c2 = await openConfirm();
  var cd2 = c2.d.w.document;
  c2.del.dispatchEvent(new c2.d.w.Event('click', { bubbles: true }));
  await tick(60);
  cd2.getElementById('cf-ok').dispatchEvent(new c2.d.w.Event('click', { bubbles: true }));
  await tick(150);
  var dels = c2.d.w.__calls.filter(function (c) { return c.name === 'bd_admin_delete_user'; });
  check('دوسة مكررة على الزرار مش بتعمل حذفين', dels.length === 1, 'عدد نداءات الحذف: ' + dels.length);
  check('الحوار قفل بعد التأكيد', cd2.getElementById('cf').getAttribute('aria-hidden') === 'true');
  /* بعد التأكيد الجدول بيترسم من الأول والزرار القديم اتشال، فالفوكس بيروح لصندوق الجدول
     مش لـbody (كان بيضيع خالص) */
  check('الفوكس ماضاعش بعد تحديث الجدول', cd2.activeElement && cd2.activeElement.id === 'body',
    cd2.activeElement ? (cd2.activeElement.id || cd2.activeElement.tagName) : 'مفيش فوكس');
  c2.d.w.close();

  /* طلب مقفول: زرار «ارجّع مفتوح» بيبعت p_status=open */
  console.log('\n١٠) إرجاع طلب مقفول');
  var rc = boot({
    bd_admin_login: { ok: true },
    bd_admin_stats: statsResp,
    bd_admin_hospitals: { ok: true, total: 0, hospitals: [] },
    bd_admin_requests: { ok: true, total: 2, requests: [
      { id: 'r-closed', hospital_name: 'مستشفى أ', blood_type: 'O+', units: 2, governorate: 'أسيوط',
        urgency: 'urgent', pledges: 3, status: 'closed', created_at: new Date().toISOString(), hospital_verified: true },
      { id: 'r-open', hospital_name: 'مستشفى ب', blood_type: 'A+', units: 1, governorate: 'القاهرة',
        urgency: 'normal', pledges: 0, status: 'open', created_at: new Date().toISOString(), hospital_verified: true }
    ] },
    bd_admin_set_status: { ok: true }
  }, 'CODE');
  await tick(200);
  var rd = rc.w.document;
  var tabs = Array.prototype.slice.call(rd.querySelectorAll('[data-tab]'));
  var reqTab = tabs.filter(function (b) { return (b.textContent || '').trim() === 'الطلبات'; })[0];
  if (reqTab) { reqTab.dispatchEvent(new rc.w.Event('click', { bubbles: true })); await tick(250); }
  var reopen = rd.querySelector('[data-st="open"][data-id="r-closed"]');
  check('الطلب المقفول عنده زرار «ارجّع مفتوح»', !!reopen, (rd.body.textContent || '').slice(0, 120));
  check('الطلب المفتوح مش عنده زرار إرجاع', !rd.querySelector('[data-id="r-open"][data-st="open"]'));
  if (reopen) {
    rc.w.__calls = [];
    reopen.dispatchEvent(new rc.w.Event('click', { bubbles: true }));
    await tick(150);
    var cf = rd.getElementById('cf');
    check('الإرجاع بيطلب تأكيد', cf && cf.getAttribute('aria-hidden') === 'false', cf && cf.getAttribute('aria-hidden'));
    var okBtn = rd.getElementById('cf-ok');
    if (okBtn) {
      check('نص زرار التأكيد «ارجّعه مفتوح»', (okBtn.textContent || '').trim() === 'ارجّعه مفتوح', okBtn.textContent);
      okBtn.dispatchEvent(new rc.w.Event('click', { bubbles: true }));
      await tick(200);
      var call = rc.w.__calls.filter(function (c) { return c.name === 'bd_admin_set_status'; })[0];
      check('الإرجاع بيبعت p_status=open للطلب الصح',
        !!call && call.body.p_status === 'open' && call.body.p_id === 'r-closed', JSON.stringify(call && call.body));
    }
  }
  rc.w.close();

  /* حقن HTML من داتا السيرفر في جداول اللوحة */
  console.log('\n٩) حقن HTML في اللوحة');
  var XSS = '"><img src=x onerror="window.__xss=1">';
  var ax = boot({
    bd_admin_login: { ok: true },
    bd_admin_stats: statsResp,
    bd_admin_hospitals: { ok: true, total: 1, hospitals: [
      { id: 'hx', org_name: XSS, phone: '01000000001', governorate: XSS, verified: false, is_active: true, created_at: new Date().toISOString() }] },
    bd_admin_requests: { ok: true, total: 1, requests: [
      { id: 'rx', hospital_name: XSS, blood_type: 'O+', units: 2, governorate: XSS, area: XSS, urgency: 'urgent', pledges: 1, status: 'open', created_at: new Date().toISOString(), hospital_verified: true }] },
    bd_admin_donors: { ok: true, total: 1, donors: [
      { id: 'dx', name: XSS, phone: '01000000002', blood_type: 'O+', governorate: XSS, area: XSS, pledges: 1, created_at: new Date().toISOString(), is_active: true }] }
  }, 'CODE');
  await tick(250);
  var ad = ax.w.document;
  check('اللوحة: مفيش img متزرع', ad.querySelectorAll('img[src="x"]').length === 0);
  check('اللوحة: مفيش onerror في أي عنصر',
    !Array.prototype.some.call(ad.querySelectorAll('*'), function (el) { return el.hasAttribute && el.hasAttribute('onerror'); }));
  check('اللوحة: النص الخبيث ظاهر كنص', (ad.body.textContent || '').indexOf('<img') !== -1);
  ['الطلبات', 'المتبرعين'].forEach(function () {});
  var tabBtns = Array.prototype.slice.call(ad.querySelectorAll('[data-tab]'));
  for (var ti = 0; ti < tabBtns.length; ti++) {
    tabBtns[ti].dispatchEvent(new ax.w.Event('click', { bubbles: true }));
    await tick(200);
    check('اللوحة (تاب ' + (tabBtns[ti].textContent || '').trim() + '): مفيش حقن',
      ad.querySelectorAll('img[src="x"]').length === 0 && !ax.w.__xss);
  }
  ax.w.close();

  console.log('\n' + ok + ' نجح، ' + bad + ' فشل');
  process.exit(bad ? 1 : 0);
}());
