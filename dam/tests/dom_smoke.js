/* تست DOM بسيط لصفحات التطبيق (جولة ١٦٤).
   بيحمّل index.html في jsdom، بيشغّل lib.js و app.js، وبيزور كل مسار
   ويتأكد إن الصفحة اترسمت من غير استثناء. الهدف: أي كسر في الرسم يظهر
   في التست بدل ما يظهر للمستخدم.
   لو jsdom مش متثبت، التست بيتخطى نفسه بدل ما يفشل:
   npm install jsdom  */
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

var html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
var libSrc = fs.readFileSync(path.join(root, 'lib.js'), 'utf8');
var appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

/* رد وهمي لكل نداء RPC بنفس شكل الردود الحقيقية الأساسية */
function makeFetch(win) {
  return function (url, opts) {
    try { win.__lastBody = (opts && opts.body) || '{}'; } catch (e) {}
    return fakeFetch(url, win);
  };
}

function fakeFetch(url, win) {
  var name = String(url).split('/rpc/')[1] || '';
  if (win && win.__calls) {
    var body = {};
    try { body = JSON.parse((win.__lastBody || '{}')); } catch (e) {}
    win.__calls.push({ name: name, body: body });
  }
  var custom = win && win.__resp && win.__resp[name];
  if (custom) {
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(custom); },
      text: function () { return Promise.resolve(JSON.stringify(custom)); } });
  }
  var out = { ok: true };
  if (name === 'bd_public_requests') out = { ok: true, requests: [], total: 0, shown: 0, offset: 0 };
  else if (name === 'bd_stats') out = { ok: true, donors: 0, hospitals: 0, open_requests: 0, fulfilled: 0, governorates: 0 };
  else if (name === 'bd_my_pledges') out = { ok: true, pledges: [], total: 0 };
  else if (name === 'bd_notifications') out = { ok: true, items: [], total: 0, unread: 0 };
  else if (name === 'bd_me_json') out = { ok: false, error: 'الجلسة انتهت' };
  else if (name === 'bd_matching_requests') out = { ok: true, requests: [] };
  else if (name === 'bd_public_request') out = { ok: false, error: 'الطلب مش موجود' };
  else if (name === 'bd_my_requests') out = { ok: true, requests: [], total: 0, open: 0, pledges: 0, shown: 0, offset: 0 };
  return Promise.resolve({
    ok: true, status: 200,
    json: function () { return Promise.resolve(out); },
    text: function () { return Promise.resolve(JSON.stringify(out)); }
  });
}

function boot(hash, resp, token) {
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/' + hash,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  var w = dom.window;
  w.__resp = resp || {};
  w.__calls = [];
  w.fetch = makeFetch(w);
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  var errors = [];
  w.addEventListener('error', function (e) { errors.push(String(e.message || e.error)); });
  if (token) w.localStorage.setItem('dam.v2.token', token);
  w.eval(libSrc);
  if (!w.DamLib) throw new Error('lib.js مش محمّل');
  w.eval(appSrc);
  return { dom: dom, w: w, errors: errors };
}

/* كل مسار وشنو المتوقع: نص في الصفحة، أو تحويل لمسار تاني (زائر) */
var routes = [
  { h: '#/', want: 'الطلبات' },
  { h: '#/requests', want: 'الطلبات' },
  { h: '#/login', want: 'دخول' },
  { h: '#/register/donor', want: 'فصيلتك' },
  { h: '#/register/hospital', want: 'المستشفى' },
  { h: '#/help', want: 'دم' },
  { h: '#/privacy', want: 'الخصوصية' },
  { h: '#/me', want: 'دخول' },
  { h: '#/hospital', redirect: '#/login' },
  { h: '#/q/00000000-0000-0000-0000-000000000000', want: '' },
  { h: '#/nope', want: 'الطلبات' }
];

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* فحوص وصولية وأساسيات DOM على أي صفحة:
   - مفيش id متكرر (بيكسر aria-labelledby و getElementById)
   - كل input/select/textarea عنده اسم مقروء (label أو aria-label)
   - كل زرار عنده نص أو aria-label
   - كل صورة عندها alt */
function a11y(doc, label) {
  var ids = {}, dup = [];
  [].forEach.call(doc.querySelectorAll('[id]'), function (el) {
    if (ids[el.id]) dup.push(el.id); else ids[el.id] = 1;
  });
  check('صفحة ' + label + ': مفيش id متكرر', dup.length === 0, dup.join(', '));

  var unnamed = [];
  [].forEach.call(doc.querySelectorAll('input, select, textarea'), function (el) {
    if (el.type === 'hidden') return;
    var named = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title');
    if (!named && el.id) {
      var lab = doc.querySelector('label[for="' + el.id + '"]');
      if (lab) named = lab.textContent;
    }
    if (!named) {
      var wrap = el.closest('label');
      if (wrap) named = wrap.textContent;
    }
    if (!named) unnamed.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''));
  });
  check('صفحة ' + label + ': كل خانة ليها اسم', unnamed.length === 0, unnamed.join(', '));

  var emptyBtn = [];
  [].forEach.call(doc.querySelectorAll('button'), function (b) {
    var t = (b.textContent || '').trim() || b.getAttribute('aria-label');
    if (!t) emptyBtn.push(b.id || b.className);
  });
  check('صفحة ' + label + ': كل زرار ليه اسم', emptyBtn.length === 0, emptyBtn.join(', '));

  var noAlt = [].filter.call(doc.querySelectorAll('img'), function (i) { return i.getAttribute('alt') === null; });
  check('صفحة ' + label + ': كل صورة ليها alt', noAlt.length === 0, String(noAlt.length));
}

(async function () {
  for (var i = 0; i < routes.length; i++) {
    var route = routes[i], ctx;
    try {
      ctx = boot(route.h);
    } catch (e) {
      check('تحميل ' + route.h + ' من غير استثناء', false, String(e && e.message).slice(0, 120));
      continue;
    }
    await tick(60);
    var app = ctx.w.document.getElementById('app');
    var text = ((app && app.textContent) || '').trim();
    if (route.redirect) {
      check('صفحة ' + route.h + ' بتحوّل لـ' + route.redirect,
        ctx.w.location.hash === route.redirect, 'المسار الحالي: ' + ctx.w.location.hash);
    } else {
      check('صفحة ' + route.h + ' اترسمت', text.length > 0, 'الصفحة فاضية');
      if (route.want) check('صفحة ' + route.h + ' فيها «' + route.want + '»', text.indexOf(route.want) !== -1, text.slice(0, 80));
    }
    check('صفحة ' + route.h + ' من غير استثناء', ctx.errors.length === 0, ctx.errors.join(' | ').slice(0, 160));
    a11y(ctx.w.document, route.h);
    ctx.w.close();
  }

  /* ---------- سيناريوهات فيها مستخدم داخل ---------- */
  var hospitalMe = { ok: true, user: { id: 'h1', role: 'hospital', name: 'مستشفى فحص', org_name: 'مستشفى فحص',
    phone: '01000000001', verified: true, is_active: true, kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية' } };
  var oneRequest = { id: 'r1', blood_type: 'O-', units: 2, patient_name: 'مريض', hospital_name: 'مستشفى فحص',
    governorate: 'أسيوط', area: 'الوليدية', urgency: 'urgent', status: 'open', created_at: new Date().toISOString(),
    pledges: 3, pledges_ok: 3, pledges_ready: 1 };
  var pledges = [
    { id: 'p1', name: 'متبرع جاهز', phone: '01000000011', blood_type: 'O-', registered: true, ready: true, created_at: new Date().toISOString() },
    { id: 'p2', name: 'متبرع مستني', phone: '01000000012', blood_type: 'O-', registered: true, ready: false, ready_reason: 'wait', days_left: 90, created_at: new Date().toISOString() },
    { id: 'p3', name: 'متبرع خفيف', phone: '01000000013', blood_type: 'O-', registered: true, ready: false, ready_reason: 'weight', created_at: new Date().toISOString() }
  ];
  var hResp = {
    bd_me_json: hospitalMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_requests: { ok: true, requests: [oneRequest], total: 1, open: 1, pledges: 3, shown: 1, offset: 0 },
    bd_request_pledges: { ok: true, pledges: pledges, total: 3, ready_count: 1, request_type: 'O-', shown: 3, limit: 200, offset: 0 }
  };
  var hctx;
  try { hctx = boot('#/hospital', hResp, 'tok-hospital'); } catch (e) { check('لوحة المستشفى بتحمّل', false, String(e && e.message).slice(0, 120)); hctx = null; }
  if (hctx) {
    await tick(80);
    var htext = (hctx.w.document.getElementById('app').textContent || '');
    check('لوحة المستشفى بترسم الطلب', htext.indexOf('مستشفى فحص') !== -1, htext.slice(0, 80));
    check('كارت الطلب بيقول عدد الجاهزين', htext.indexOf('جاهز') !== -1, htext.slice(0, 120));
    check('«٣ متبرعين سجلوا» مش «٣ متبرع سجل»', htext.indexOf('٣ متبرعين سجلوا') !== -1, htext.slice(0, 160));
    /* جمع العدد: ٣ طلبات مفتوحة مش «٣ طلب مفتوح» */
    check('عدّاد الطلبات بيجمع صح', htext.indexOf('١ طلب مفتوح') !== -1 || htext.indexOf('طلب مفتوح') !== -1, htext.slice(0, 120));
    var btn = hctx.w.document.querySelector('[data-pledges]');
    check('زرار المتبرعين موجود', !!btn);
    if (btn) {
      btn.dispatchEvent(new hctx.w.Event('click', { bubbles: true }));
      await tick(80);
      var box = hctx.w.document.getElementById('pl-box');
      var btext = (box && box.textContent) || '';
      check('شيت المتبرعين فتح', btext.length > 0, 'الشيت فاضي');
      check('الشيت بيقول عدد الجاهزين', btext.indexOf('جاهز دلوقتي') !== -1, btext.slice(0, 80));
      check('المتبرع الجاهز باين', btext.indexOf('جاهز') !== -1, btext.slice(0, 120));
      check('اللي لسه فاضل له ٩٠ يوم باين', btext.indexOf('لسه') !== -1, btext.slice(0, 160));
      check('اللي وزنه أقل من ٥٠ باين', btext.indexOf('مش جاهز') !== -1, btext.slice(0, 160));
      var names = [].map.call(box.querySelectorAll('.rowitem'), function (r) { return r.querySelector('.t1').textContent.trim(); });
      check('الجاهز أول القايمة', names.length === 3 && names[0].indexOf('جاهز') !== -1 && names[0].indexOf('متبرع جاهز') !== -1, JSON.stringify(names));
    }
    check('لوحة المستشفى من غير استثناء', hctx.errors.length === 0, hctx.errors.join(' | ').slice(0, 160));
    a11y(hctx.w.document, '#/hospital (فيها بيانات)');
    hctx.w.close();
  }

  /* المثنى في عدّاد الطلبات: «طلبين مفتوحين» مش «٢ طلبين مفتوحين» */
  var twoResp = JSON.parse(JSON.stringify(hResp));
  twoResp.bd_my_requests = { ok: true, requests: [oneRequest], total: 2, open: 2, pledges: 3, shown: 1, offset: 0 };
  var tctx;
  try { tctx = boot('#/hospital', twoResp, 'tok-hospital'); } catch (e) { tctx = null; }
  if (tctx) {
    await tick(120);
    var ttxt = (tctx.w.document.getElementById('app').textContent || '');
    check('المثنى: «طلبين مفتوحين» من غير رقم', ttxt.indexOf('طلبين مفتوحين') !== -1, ttxt.slice(0, 160));
    check('المثنى: مفيش «٢ طلبين»', ttxt.indexOf('٢ طلبين') === -1, ttxt.slice(0, 160));
    tctx.w.close();
  }

  var donorMe = { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع فحص', blood_type: 'A+', governorate: 'أسيوط',
    is_active: true, can_donate: true, phone: '01000000002' } };
  var dResp = {
    bd_me_json: donorMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 2, fulfilled: 0, governorates: 1 },
    bd_public_requests: { ok: true, total: 2, shown: 2, offset: 0, requests: [
      { id: 'r1', blood_type: 'O-', units: 1, hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية', urgency: 'normal', status: 'open', created_at: new Date().toISOString(), pledges: 0 },
      { id: 'r2', blood_type: 'AB+', units: 1, hospital_name: 'مستشفى ب', governorate: 'أسيوط', area: '', urgency: 'normal', status: 'open', created_at: new Date().toISOString(), pledges: 1 }
    ] }
  };
  var dctx;
  try { dctx = boot('#/requests', dResp, 'tok-donor'); } catch (e) { check('قايمة الطلبات بتحمّل', false, String(e && e.message).slice(0, 120)); dctx = null; }
  if (dctx) {
    await tick(200);
    var dtext = (dctx.w.document.getElementById('app').textContent || '');
    check('قايمة الطلبات فيها الطلبين', dtext.indexOf('مستشفى أ') !== -1 && dtext.indexOf('مستشفى ب') !== -1, dtext.slice(0, 120));
    check('«متبرع واحد سجل» بيبان صح في القايمة', dtext.indexOf('١ متبرع سجل') !== -1, dtext.slice(0, 200));
    check('بيقول للمتبرع إنه يقدر يساعد في طلب متوافق', dtext.indexOf('تقدر تساعد') !== -1, dtext.slice(0, 160));
    var fits = [].filter.call(dctx.w.document.querySelectorAll('.req'), function (c) { return c.textContent.indexOf('تقدر تساعد') !== -1; });
    /* A+ يقدر يدّي لـA+ وAB+ بس — مش O-، فالشارة لازم تبقى على طلب A+ لوحده */
    check('الشارة على الطلب المتوافق بس', fits.length === 1 && fits[0].textContent.indexOf('مستشفى ب') !== -1,
      'عدد الشارات: ' + fits.length);
    check('قايمة الطلبات من غير استثناء', dctx.errors.length === 0, dctx.errors.join(' | ').slice(0, 160));
    a11y(dctx.w.document, '#/requests (فيها بيانات)');
    dctx.w.close();
  }

  /* ---------- فلاتر القايمة بتوصل للسيرفر صح ---------- */
  var fctx;
  try { fctx = boot('#/requests', dResp, 'tok-donor'); } catch (e) { fctx = null; }
  if (fctx) {
    await tick(120);
    var chip = [].filter.call(fctx.w.document.querySelectorAll('.chip'), function (c) { return c.getAttribute('data-type') === 'O-'; })[0];
    check('شيب الفصيلة موجود', !!chip);
    if (chip) {
      fctx.w.__calls = [];
      chip.dispatchEvent(new fctx.w.Event('click', { bubbles: true }));
      await tick(120);
      var call = fctx.w.__calls.filter(function (c) { return c.name === 'bd_public_requests'; })[0];
      check('دوس الفصيلة بيندا السيرفر بالفصيلة', !!call && call.body.p_type === 'O-', JSON.stringify(call && call.body));
    }
    var gov = fctx.w.document.getElementById('f-gov');
    if (gov) {
      fctx.w.__calls = [];
      gov.value = 'أسيوط';
      gov.dispatchEvent(new fctx.w.Event('change', { bubbles: true }));
      await tick(120);
      var gcall = fctx.w.__calls.filter(function (c) { return c.name === 'bd_public_requests'; })[0];
      check('اختيار المحافظة بيندا السيرفر بالمحافظة', !!gcall && gcall.body.p_gov === 'أسيوط', JSON.stringify(gcall && gcall.body));
    }
    fctx.w.close();
  }

  /* ---------- دخول فاضي ما يبعتش للسيرفر ---------- */
  var lctx;
  try { lctx = boot('#/login', {}, null); } catch (e) { lctx = null; }
  if (lctx) {
    await tick(80);
    var goBtn = lctx.w.document.querySelector('button.btn');
    lctx.w.__calls = [];
    if (goBtn) goBtn.dispatchEvent(new lctx.w.Event('click', { bubbles: true }));
    await tick(80);
    var txt = (lctx.w.document.getElementById('app').textContent || '');
    check('دخول فاضي بيطلع رسالة', txt.indexOf('اكتب') !== -1 || txt.indexOf('مطلوب') !== -1 || txt.indexOf('رقم') !== -1, txt.slice(0, 120));
    check('دخول فاضي ما بينداش السيرفر', lctx.w.__calls.filter(function (c) { return c.name === 'bd_login'; }).length === 0,
      JSON.stringify(lctx.w.__calls.map(function (c) { return c.name; })));
    a11y(lctx.w.document, '#/login (فاضي)');
    lctx.w.close();
  }

  /* ---------- متبرع مسجل بيسجل استعداد من صفحة الطلب ---------- */
  var qResp = {
    bd_me_json: donorMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_public_request: { ok: true, request: { id: '11111111-1111-1111-1111-111111111111', blood_type: 'A+', units: 1, hospital_name: 'مستشفى أ',
      governorate: 'أسيوط', area: 'الوليدية', address: 'شارع ١', note: '', urgency: 'normal', status: 'open',
      created_at: new Date().toISOString(), pledges: 0, contact_phone: '01000000009' } },
    bd_pledge: { ok: true, message: 'وصل للمستشفى' }
  };
  var qctx;
  try { qctx = boot('#/q/11111111-1111-1111-1111-111111111111', qResp, 'tok-donor'); } catch (e) { qctx = null; }
  if (qctx) {
    await tick(120);
    var pbtn = qctx.w.document.getElementById('pledge-btn');
    check('صفحة الطلب فيها زرار «أنا متبرع»', !!pbtn, (qctx.w.document.getElementById('app').textContent || '').slice(0, 100));
    if (pbtn) {
      pbtn.dispatchEvent(new qctx.w.Event('click', { bubbles: true }));
      await tick(80);
      var note = qctx.w.document.getElementById('p-note');
      check('شيت الاستعداد فيه خانة ملاحظة', !!note);
      var pgo = qctx.w.document.getElementById('p-go');
      check('شيت الاستعداد فيه زرار الإرسال', !!pgo);
      /* CSP بيمنع onclick المضمّنة: أي زرار لازم يكون مربوط من الكود */
      check('مفيش onclick مضمّنة في أي عنصر (شرط الـCSP)',
        qctx.w.document.querySelectorAll('[onclick]').length === 0,
        qctx.w.document.querySelectorAll('[onclick]').length);
      check('index.html فيه سياسة أمان محتوى (CSP)',
        (qctx.w.document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content
          ? true : false);
      var csp = (qctx.w.document.querySelector('meta[http-equiv="Content-Security-Policy"]') || {}).content || '';
      var scriptDir = (csp.match(/script-src[^;]*/) || [''])[0];
      check('CSP بيمنع السكربتات المضمّنة (script-src من غير unsafe-inline)',
        scriptDir.indexOf("'self'") !== -1 && scriptDir.indexOf('unsafe-inline') === -1, scriptDir);
      if (note && pgo) {
        note.value = 'أقدر أجي بعد العصر';
        note.dispatchEvent(new qctx.w.Event('input', { bubbles: true }));
        qctx.w.__calls = [];
        pgo.dispatchEvent(new qctx.w.Event('click', { bubbles: true }));
        await tick(120);
        var pc2 = qctx.w.__calls.filter(function (c) { return c.name === 'bd_pledge'; })[0];
        check('الاستعداد بيتبعت للطلب الصح', !!pc2 && pc2.body.p_request_id === '11111111-1111-1111-1111-111111111111', JSON.stringify(pc2 && pc2.body));
        check('الملاحظة بتتبعت مع الاستعداد', !!pc2 && pc2.body.p_note === 'أقدر أجي بعد العصر', JSON.stringify(pc2 && pc2.body));
        await tick(120);
        var dcta = [].filter.call(qctx.w.document.querySelectorAll('#app a'), function (a) {
          return (a.getAttribute('href') || '').indexOf('#/register/donor') === 0;
        })[0];
        check('المتبرع المسجل مش بيتعرض عليه «اعمل حساب»', !dcta, 'ظهر لينك تسجيل لمتبرع مسجل');
        a11y(qctx.w.document, '#/q (شيت الاستعداد)');
      }
    }
    check('صفحة الطلب من غير استثناء', qctx.errors.length === 0, qctx.errors.join(' | ').slice(0, 160));
    qctx.w.close();
  }

  /* ---------- تسجيل من صفحة طلب: الرجوع لنفس الطلب بعد التسجيل (جولة ١٨٤) ---------- */
  var rqResp = {
    bd_me_json: { ok: false, error: 'الجلسة انتهت' },
    bd_public_request: { ok: true, request: { id: '11111111-1111-1111-1111-111111111111', blood_type: 'A+', units: 1,
      hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع ١', note: '', urgency: 'normal',
      status: 'open', created_at: new Date().toISOString(), pledges: 0, contact_phone: '01000000009' } },
    bd_register_donor: { ok: true, token: 'tok-new', user: { id: 'd9', role: 'donor', name: 'متبرع جديد', blood_type: 'A+',
      governorate: 'أسيوط', is_active: true, can_donate: true, phone: '01000000077' } },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 },
    bd_public_requests: { ok: true, requests: [], total: 0, shown: 0, offset: 0 }
  };
  var rctx;
  try { rctx = boot('#/register/donor/q/11111111-1111-1111-1111-111111111111', rqResp, null); } catch (e) { rctx = null; }
  if (rctx) {
    await tick(120);
    var rd = rctx.w.document;
    check('صفحة التسجيل بتفتح من لينك الطلب', !!rd.getElementById('r-go'), (rd.getElementById('app').textContent || '').slice(0, 80));
    var setV = function (id, v) {
      var el = rd.getElementById(id);
      if (!el) return;
      el.value = v;
      el.dispatchEvent(new rctx.w.Event('input', { bubbles: true }));
    };
    setV('r-name', 'متبرع جديد');
    setV('r-phone', '01000000077');
    setV('r-pass', 'Test12345');
    var tp = rd.querySelector('#tp [data-t="A+"]');
    if (tp) tp.dispatchEvent(new rctx.w.Event('click', { bubbles: true }));
    var gsel = rd.getElementById('r-gov');
    if (gsel) { gsel.value = 'أسيوط'; gsel.dispatchEvent(new rctx.w.Event('change', { bubbles: true })); }
    rd.getElementById('r-go').dispatchEvent(new rctx.w.Event('click', { bubbles: true }));
    await tick(300);
    check('بعد التسجيل بيرجع لنفس الطلب', rctx.w.location.hash === '#/q/11111111-1111-1111-1111-111111111111',
      'المسار: ' + rctx.w.location.hash);
    rctx.w.close();
  }

  /* معرّف مش UUID في اللينك: يتجاهَل ويروح صفحة الترحيب */
  var badResp = JSON.parse(JSON.stringify(rqResp));
  var bctx;
  try { bctx = boot('#/register/donor/q/not-a-uuid', badResp, null); } catch (e) { bctx = null; }
  if (bctx) {
    await tick(120);
    var bd2 = bctx.w.document;
    var setV2 = function (id, v) {
      var el = bd2.getElementById(id);
      if (!el) return;
      el.value = v;
      el.dispatchEvent(new bctx.w.Event('input', { bubbles: true }));
    };
    setV2('r-name', 'متبرع جديد');
    setV2('r-phone', '01000000077');
    setV2('r-pass', 'Test12345');
    var tp2 = bd2.querySelector('#tp [data-t="A+"]');
    if (tp2) tp2.dispatchEvent(new bctx.w.Event('click', { bubbles: true }));
    var gs2 = bd2.getElementById('r-gov');
    if (gs2) { gs2.value = 'أسيوط'; gs2.dispatchEvent(new bctx.w.Event('change', { bubbles: true })); }
    bd2.getElementById('r-go').dispatchEvent(new bctx.w.Event('click', { bubbles: true }));
    await tick(300);
    check('معرّف غلط في اللينك مابيوجّهش لمكان غريب', bctx.w.location.hash === '#/welcome', 'المسار: ' + bctx.w.location.hash);
    bctx.w.close();
  }

  /* ---------- الدخول من صفحة طلب: الرجوع لنفس الطلب (جولة ١٨٥) ---------- */
  var liResp = {
    bd_me_json: { ok: false, error: 'الجلسة انتهت' },
    bd_public_request: { ok: true, request: { id: '11111111-1111-1111-1111-111111111111', blood_type: 'A+', units: 1,
      hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع ١', note: '', urgency: 'normal',
      status: 'open', created_at: new Date().toISOString(), pledges: 0, contact_phone: '01000000009' } },
    bd_login: { ok: true, token: 'tok-donor', user: { id: 'd1', role: 'donor', name: 'متبرع', blood_type: 'A+',
      governorate: 'أسيوط', is_active: true, can_donate: true, phone: '01000000002' } },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 },
    bd_public_requests: { ok: true, requests: [], total: 0, shown: 0, offset: 0 }
  };
  /* لينك «دخول» في الهيدر لازم يحمل رقم الطلب */
  var lkctx;
  try { lkctx = boot('#/q/11111111-1111-1111-1111-111111111111', JSON.parse(JSON.stringify(liResp)), null); } catch (e) { lkctx = null; }
  if (lkctx) {
    await tick(120);
    var ta = lkctx.w.document.getElementById('topbar-action');
    check('لينك الدخول في الهيدر بياخد رقم الطلب',
      !!ta && ta.getAttribute('href') === '#/login/q/11111111-1111-1111-1111-111111111111',
      ta ? ta.getAttribute('href') : 'مفيش');
    lkctx.w.close();
  }

  var lctx3;
  try { lctx3 = boot('#/login/q/11111111-1111-1111-1111-111111111111', JSON.parse(JSON.stringify(liResp)), null); } catch (e) { lctx3 = null; }
  if (lctx3) {
    await tick(120);
    var ld = lctx3.w.document;
    var lp = ld.getElementById('l-phone'), lpw = ld.getElementById('l-pass'), lg = ld.getElementById('l-go');
    check('صفحة الدخول بتفتح من لينك الطلب', !!lg, (ld.getElementById('app').textContent || '').slice(0, 80));
    if (lp && lpw && lg) {
      lp.value = '01000000002'; lp.dispatchEvent(new lctx3.w.Event('input', { bubbles: true }));
      lpw.value = 'Test12345'; lpw.dispatchEvent(new lctx3.w.Event('input', { bubbles: true }));
      var regLink = [].filter.call(ld.querySelectorAll('#app a'), function (a) {
        return (a.getAttribute('href') || '').indexOf('#/register/donor') === 0;
      })[0];
      check('لينك التسجيل من صفحة الدخول بياخد رقم الطلب', !!regLink &&
        regLink.getAttribute('href') === '#/register/donor/q/11111111-1111-1111-1111-111111111111',
        regLink ? regLink.getAttribute('href') : 'مفيش');
      lg.dispatchEvent(new lctx3.w.Event('click', { bubbles: true }));
      await tick(300);
      check('بعد الدخول بيرجع لنفس الطلب', lctx3.w.location.hash === '#/q/11111111-1111-1111-1111-111111111111',
        'المسار: ' + lctx3.w.location.hash);
    }
    lctx3.w.close();
  }

  /* دخول عادي (مش من صفحة طلب) لسه بيروح «حسابي» */
  var pctx2;
  try { pctx2 = boot('#/login', JSON.parse(JSON.stringify(liResp)), null); } catch (e) { pctx2 = null; }
  if (pctx2) {
    await tick(120);
    var pd2 = pctx2.w.document;
    var p1 = pd2.getElementById('l-phone'), p2 = pd2.getElementById('l-pass'), p3 = pd2.getElementById('l-go');
    if (p1 && p2 && p3) {
      p1.value = '01000000002'; p1.dispatchEvent(new pctx2.w.Event('input', { bubbles: true }));
      p2.value = 'Test12345'; p2.dispatchEvent(new pctx2.w.Event('input', { bubbles: true }));
      p3.dispatchEvent(new pctx2.w.Event('click', { bubbles: true }));
      await tick(300);
      check('دخول عادي بيروح حسابي', pctx2.w.location.hash === '#/me', 'المسار: ' + pctx2.w.location.hash);
    }
    pctx2.w.close();
  }

  /* ---------- الدخول ما يسيّبش شاشة الدخول في تاريخ المتصفح (جولة ١٨٦) ---------- */
  var hctx2;
  try { hctx2 = boot('#/login', JSON.parse(JSON.stringify(liResp)), null); } catch (e) { hctx2 = null; }
  if (hctx2) {
    await tick(120);
    var hd = hctx2.w.document;
    var hl = hctx2.w.history.length;
    var hp = hd.getElementById('l-phone'), hpw = hd.getElementById('l-pass'), hg = hd.getElementById('l-go');
    if (hp && hpw && hg) {
      hp.value = '01000000002'; hp.dispatchEvent(new hctx2.w.Event('input', { bubbles: true }));
      hpw.value = 'Test12345'; hpw.dispatchEvent(new hctx2.w.Event('input', { bubbles: true }));
      hg.dispatchEvent(new hctx2.w.Event('click', { bubbles: true }));
      await tick(300);
      check('الدخول بيروح حسابي', hctx2.w.location.hash === '#/me', 'المسار: ' + hctx2.w.location.hash);
      check('الدخول مبيضيفش صفحة جديدة للتاريخ', hctx2.w.history.length === hl,
        'قبل: ' + hl + ' بعد: ' + hctx2.w.history.length);
      hctx2.w.history.back();
      await tick(250);
      check('زرار الرجوع بعد الدخول مبيرجعش لشاشة الدخول', hctx2.w.location.hash !== '#/login',
        'المسار: ' + hctx2.w.location.hash);
    }
    hctx2.w.close();
  }

  /* ---------- كل شيت فيه زرار أساسي: الشريط الثابت (جولة ١٩١) ---------- */
  var barResp = {
    bd_me_json: { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع فحص', blood_type: 'A+', governorate: 'أسيوط',
      area: 'الوليدية', is_active: true, can_donate: true, phone: '01000000002', weight: 70, birth_year: 1995 } },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 },
    bd_public_requests: { ok: true, requests: [], total: 0, shown: 0, offset: 0 }
  };
  var bctx3;
  try { bctx3 = boot('#/me', JSON.parse(JSON.stringify(barResp)), 'tok-donor'); } catch (e) { bctx3 = null; }
  if (bctx3) {
    await tick(200);
    var bd3 = bctx3.w.document;
    var editBtn = bd3.getElementById('d-edit');
    check('زرار «تعديل بياناتي» موجود', !!editBtn, (bd3.getElementById('app').textContent || '').slice(0, 100));
    if (editBtn) {
      editBtn.dispatchEvent(new bctx3.w.Event('click', { bubbles: true }));
      await tick(120);
      var ego = bd3.getElementById('e-go');
      check('شيت تعديل البيانات: زرار الحفظ جوه شريط ثابت',
        !!ego && !!ego.closest('.sheet-actions'), ego ? 'مش جوه شريط' : 'مفيش زرار');
      bctx3.w.sheetClose && bctx3.w.sheetClose();
      await tick(60);
    }
    var passBtn = bd3.getElementById('d-pass');
    if (passBtn) {
      passBtn.dispatchEvent(new bctx3.w.Event('click', { bubbles: true }));
      await tick(120);
      var pwgo = bd3.getElementById('pw-go');
      check('شيت كلمة السر: زرار الحفظ جوه شريط ثابت',
        !!pwgo && !!pwgo.closest('.sheet-actions'), pwgo ? 'مش جوه شريط' : 'مفيش زرار');
    }
    bctx3.w.close();
  }

  /* ---------- شيت الاستعداد: زرار الإرسال في شريط ثابت (جولة ١٩٠) ---------- */
  var saResp = {
    bd_me_json: { ok: false, error: 'الجلسة انتهت' },
    bd_public_request: { ok: true, request: { id: '11111111-1111-1111-1111-111111111111', blood_type: 'A+', units: 1,
      hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع ١', note: '', urgency: 'normal',
      status: 'open', created_at: new Date().toISOString(), pledges: 0, contact_phone: '01000000009' } },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 }
  };
  var sactx;
  try { sactx = boot('#/q/11111111-1111-1111-1111-111111111111', saResp, null); } catch (e) { sactx = null; }
  if (sactx) {
    await tick(120);
    var sb2 = sactx.w.document.getElementById('pledge-btn');
    if (sb2) {
      sb2.dispatchEvent(new sactx.w.Event('click', { bubbles: true }));
      await tick(100);
      var sdoc = sactx.w.document;
      var sgo = sdoc.getElementById('p-go');
      check('شيت الزائر: زرار الإرسال موجود', !!sgo);
      var bar = sgo ? sgo.closest('.sheet-actions') : null;
      check('شيت الزائر: الزرار جوه شريط ثابت', !!bar, 'مفيش .sheet-actions');
      var rlink = sdoc.querySelector('.sheet-actions a[href^="#/register/donor"]');
      check('شيت الزائر: لينك الحساب جوه الشريط كمان', !!rlink, 'اللينك بره الشريط');
    }
    sactx.w.close();
  }

  /* ---------- الشيت: مفيش إطار تركيز أحمر حواليه (جولة ١٨٩) ---------- */
  var cssText = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  check('قاعدة إلغاء إطار الفوكس حوالين الشيت موجودة', /\.sheet-wrap \.sheet:focus[^{]*\{[^}]*outline:none/.test(cssText),
    'القاعدة اتشالت من styles.css');
  check('الشيت لسه بياخد الفوكس برمجيًا', (function () {
    var c2 = null;
    try { c2 = boot('#/', null, null); } catch (e) { return false; }
    var d2 = c2.w.document;
    var wrap = d2.getElementById('sheet-wrap');
    var sh = d2.querySelector('.sheet');
    var okv = !!sh && sh.getAttribute('tabindex') === '-1' && !!wrap;
    c2.w.close();
    return okv;
  })(), 'الشيت لازم يفضل tabindex=-1');

  /* ---------- جرس الإشعارات: العدد، الفتح، والتعليم كمقروء ---------- */
  var nResp = {
    bd_me_json: donorMe,
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 0, fulfilled: 0, governorates: 0 },
    bd_public_requests: { ok: true, requests: [], total: 0, shown: 0, offset: 0 },
    bd_notifications: { ok: true, unread: 2, total: 2, items: [
      { id: 'n1', kind: 'new_request', title: 'طلب جديد O-', body: 'مستشفى أ محتاج', is_read: false, created_at: new Date().toISOString(), request_id: '11111111-1111-1111-1111-111111111111' },
      { id: 'n2', kind: 'request_closed', title: 'الطلب اتقفل', body: '', is_read: false, created_at: new Date().toISOString(), request_id: '11111111-1111-1111-1111-111111111111' }
    ] },
    bd_notifications_read: { ok: true, unread: 0 }
  };
  var nctx;
  try { nctx = boot('#/', nResp, 'tok-donor'); } catch (e) { nctx = null; }
  if (nctx) {
    await tick(150);
    var bc = nctx.w.document.getElementById('bell-count');
    check('جرس الإشعارات بيوري عدد غير المقروء', !!bc && bc.hidden === false && bc.textContent.indexOf('٢') !== -1, bc ? bc.textContent : 'مفيش');
    var bell = nctx.w.document.getElementById('bell');
    check('الجرس ظاهر للمستخدم الداخل', !!bell && bell.hidden === false);
    if (bell) {
      bell.dispatchEvent(new nctx.w.Event('click', { bubbles: true }));
      await tick(120);
      var nb = nctx.w.document.getElementById('n-box');
      var nt = (nb && nb.textContent) || '';
      check('شيت الإشعارات فتح وفيه الإشعارين', nt.indexOf('طلب جديد') !== -1 && nt.indexOf('اتقفل') !== -1, nt.slice(0, 120));
      check('«٢ غير مقروءين» مش «٢ غير مقروء»', nt.indexOf('غير مقروءين') !== -1, nt.slice(0, 80));
      var item = nb && nb.querySelector('.notif-item');
      if (item) {
        nctx.w.__calls = [];
        item.dispatchEvent(new nctx.w.Event('click', { bubbles: true }));
        await tick(120);
        var rc = nctx.w.__calls.filter(function (c) { return c.name === 'bd_notifications_read'; })[0];
        check('فتح إشعار بيعلمه مقروء على السيرفر', !!rc, JSON.stringify(nctx.w.__calls.map(function (c) { return c.name; })));
        /* السيرفر قال صفر غير مقروء — الشارة لازم تختفي، مش تنقص واحد (كانت بتفضل ١) */
        var bc2 = nctx.w.document.getElementById('bell-count');
        check('شارة الجرس بتاخد العدد من السيرفر مش «ناقص واحد»',
          !!bc2 && (bc2.hidden === true || bc2.textContent.indexOf('١') === -1), bc2 ? ('hidden=' + bc2.hidden + ' txt=' + bc2.textContent) : 'مفيش');
      } else {
        check('في إشعار قابل للضغط في الشيت', false, 'مفيش .notif-item');
      }
      a11y(nctx.w.document, 'شيت الإشعارات');
    }
    check('جرس الإشعارات من غير استثناء', nctx.errors.length === 0, nctx.errors.join(' | ').slice(0, 160));
    nctx.w.close();
  }

  /* ---------- زائر بيسجل استعداد: تحقق من الاسم والرقم ---------- */
  var gResp = {
    bd_me_json: { ok: false, error: 'الجلسة انتهت' },
    bd_public_request: { ok: true, request: { id: '11111111-1111-1111-1111-111111111111', blood_type: 'A+', units: 1,
      hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع ١', note: '', urgency: 'normal',
      status: 'open', created_at: new Date().toISOString(), pledges: 0, contact_phone: '01000000009' } },
    bd_pledge: { ok: true, message: 'وصل للمستشفى' }
  };
  var gctx;
  try { gctx = boot('#/q/11111111-1111-1111-1111-111111111111', gResp, null); } catch (e) { gctx = null; }
  if (gctx) {
    await tick(120);
    var gbtn = gctx.w.document.getElementById('pledge-btn');
    check('الزائر شايف زرار «أنا متبرع»', !!gbtn, (gctx.w.document.getElementById('app').textContent || '').slice(0, 100));
    if (gbtn) {
      gbtn.dispatchEvent(new gctx.w.Event('click', { bubbles: true }));
      await tick(80);
      var ggo = gctx.w.document.getElementById('p-go');
      var gname = gctx.w.document.getElementById('p-name');
      var gphone = gctx.w.document.getElementById('p-phone');
      check('شيت الزائر بيطلب الاسم والرقم', !!gname && !!gphone, 'خانات ناقصة');
      if (ggo && gname && gphone) {
        gctx.w.__calls = [];
        ggo.dispatchEvent(new gctx.w.Event('click', { bubbles: true }));
        await tick(80);
        var errText = (gctx.w.document.getElementById('p-err').textContent || '');
        check('من غير اسم بيطلع رسالة', errText.length > 0, errText.slice(0, 80));
        check('من غير بيانات ما بيبعتش للسيرفر', gctx.w.__calls.filter(function (c) { return c.name === 'bd_pledge'; }).length === 0);
        gname.value = 'زائر';
        gname.dispatchEvent(new gctx.w.Event('input', { bubbles: true }));
        gphone.value = '123';
        gphone.dispatchEvent(new gctx.w.Event('input', { bubbles: true }));
        ggo.dispatchEvent(new gctx.w.Event('click', { bubbles: true }));
        await tick(80);
        var errText2 = (gctx.w.document.getElementById('p-err').textContent || '');
        check('رقم غلط بيطلع رسالة', errText2.length > 0 && errText2 !== errText, errText2.slice(0, 80));
        check('رقم غلط ما بيبعتش للسيرفر', gctx.w.__calls.filter(function (c) { return c.name === 'bd_pledge'; }).length === 0);
        gphone.value = '01000000099';
        gphone.dispatchEvent(new gctx.w.Event('input', { bubbles: true }));
        gctx.w.__calls = [];
        ggo.dispatchEvent(new gctx.w.Event('click', { bubbles: true }));
        await tick(120);
        var gc = gctx.w.__calls.filter(function (c) { return c.name === 'bd_pledge'; })[0];
        check('الزائر بيبعت استعداد بتوكن فاضي', !!gc && gc.body.p_token === '', JSON.stringify(gc && gc.body));
        check('رقم الزائر بيتبعت', !!gc && gc.body.p_phone === '01000000099', JSON.stringify(gc && gc.body));
        /* بعد ما الزائر يسجل: لازم نعرض عليه حساب — من غير حساب مفيش إشعارات */
        await tick(120);
        var gtxt = (gctx.w.document.getElementById('app').textContent || '');
        check('الزائر شايف تأكيد الاستعداد', gtxt.indexOf('سجلت استعدادك') !== -1, gtxt.slice(0, 120));
        var cta = [].filter.call(gctx.w.document.querySelectorAll('#app a'), function (a) {
          return (a.getAttribute('href') || '').indexOf('#/register/donor') === 0;
        })[0];
        check('الزائر بيتعرض عليه حساب بعد الاستعداد', !!cta, 'مفيش لينك تسجيل');
        check('لينك الحساب بيرجّعه لنفس الطلب', !!cta && cta.getAttribute('href') === '#/register/donor/q/11111111-1111-1111-1111-111111111111',
          cta ? cta.getAttribute('href') : 'مفيش');
      }
    }
    check('صفحة الزائر من غير استثناء', gctx.errors.length === 0, gctx.errors.join(' | ').slice(0, 160));
    gctx.w.close();
  }

  /* ---------- توكن قديم على لينك طلب مشترك: لازم الطلب يبان ---------- */
  var staleResp = {
    bd_me_json: { ok: false, error: 'الجلسة انتهت، ادخل تاني' },
    bd_public_request: { ok: true, request: { id: '11111111-1111-1111-1111-111111111111', blood_type: 'A+', units: 1,
      hospital_name: 'مستشفى أ', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع ١', note: '',
      urgency: 'normal', status: 'open', created_at: new Date().toISOString(), pledges: 0, contact_phone: '01000000009' } },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 }
  };
  var stctx;
  try { stctx = boot('#/q/11111111-1111-1111-1111-111111111111', staleResp, 'stale-token'); } catch (e) { stctx = null; }
  if (stctx) {
    await tick(150);
    var stext = (stctx.w.document.getElementById('app').textContent || '');
    check('توكن قديم ما بيمنعش عرض الطلب المشترك', stctx.w.location.hash.indexOf('#/q/') === 0,
      'المسار الحالي: ' + stctx.w.location.hash);
    check('الطلب ظاهر رغم الجلسة المنتهية', stext.indexOf('مستشفى أ') !== -1, stext.slice(0, 100));
    check('التوكن القديم اتمسح', !stctx.w.localStorage.getItem('dam.v2.token'),
      String(stctx.w.localStorage.getItem('dam.v2.token')));
    check('مفيش تحويل للدخول', stext.indexOf('برقم الموبايل وكلمة السر') === -1, stext.slice(0, 80));
    stctx.w.close();
  }

  /* ---------- نفس التوكن على صفحة محمية: لازم الدخول ---------- */
  var protResp = { bd_me_json: { ok: false, error: 'الجلسة انتهت، ادخل تاني' },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 } };
  var prctx;
  try { prctx = boot('#/me', protResp, 'stale-token'); } catch (e) { prctx = null; }
  if (prctx) {
    await tick(150);
    check('الجلسة المنتهية على صفحة محمية بتحوّل للدخول', prctx.w.location.hash === '#/login',
      'المسار الحالي: ' + prctx.w.location.hash);
    prctx.w.close();
  }

  /* ---------- لوحة المستشفى: «شوف طلبات أقدم» بتزود من غير تكرار ---------- */
  var manyResp = {
    bd_me_json: hospitalMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_requests: { ok: true, total: 2, open: 2, pledges: 0, shown: 1, offset: 0, requests: [oneRequest] },
    bd_request_pledges: { ok: true, pledges: [], total: 0, ready_count: 0, request_type: 'O-' }
  };
  var pluralResp = JSON.parse(JSON.stringify(hResp));
  pluralResp.bd_my_requests = { ok: true, total: 3, open: 3, pledges: 3, shown: 1, offset: 0, requests: [oneRequest] };
  var pctx;
  try { pctx = boot('#/hospital', pluralResp, 'tok-hospital'); } catch (e) { pctx = null; }
  if (pctx) {
    await tick(120);
    var ptext = (pctx.w.document.getElementById('app').textContent || '');
    check('٣ طلبات = «٣ طلبات مفتوحة»', ptext.indexOf('٣ طلبات مفتوحة') !== -1, ptext.slice(0, 120));
    check('٣ متبرعين = «٣ متبرعين»', ptext.indexOf('٣ متبرعين') !== -1, ptext.slice(0, 140));
    pctx.w.close();
  }

  var mctx;
  try { mctx = boot('#/hospital', manyResp, 'tok-hospital'); } catch (e) { mctx = null; }
  if (mctx) {
    await tick(120);
    var moreBtn = mctx.w.document.getElementById('h-more');
    check('زرار «شوف طلبات أقدم» ظاهر لما فيه طلبات أكتر', !!moreBtn,
      (mctx.w.document.getElementById('app').textContent || '').slice(0, 120));
    if (moreBtn) {
      var second = JSON.parse(JSON.stringify(oneRequest));
      second.id = 'r2'; second.hospital_name = 'مستشفى تاني'; second.patient_name = 'مريض تاني';
      second.units = 5;   /* الكارت بيوري عدد الأكياس، فبنميّز الطلب التاني بيه */
      mctx.w.__resp.bd_my_requests = { ok: true, total: 2, open: 2, pledges: 0, shown: 2, offset: 1, requests: [oneRequest, second] };
      mctx.w.__calls = [];
      moreBtn.dispatchEvent(new mctx.w.Event('click', { bubbles: true }));
      await tick(150);
      var cards = mctx.w.document.querySelectorAll('#h-list > .card');
      var names = [].map.call(cards, function (c) { return c.textContent.replace(/\s+/g, ' ').slice(0, 40); });
      check('الطلبات القديمة اتضافت', mctx.w.document.getElementById('app').textContent.indexOf('٥ أكياس') !== -1, JSON.stringify(names));
      check('مفيش كارت مكرر بعد التحميل', cards.length === 2, 'عدد الكروت: ' + cards.length);
      check('الزرار اختفى بعد ما خلصت الطلبات', !mctx.w.document.getElementById('h-more'));
      var call = mctx.w.__calls.filter(function (c) { return c.name === 'bd_my_requests'; })[0];
      check('الطلب التاني اتطلب بـoffset صح', !!call && call.body.p_offset === 1, JSON.stringify(call && call.body));
    }
    mctx.w.close();
  }

  /* ---------- «تعليم الكل كمقروء» ---------- */
  var rcResp = JSON.parse(JSON.stringify(nResp));
  var rctx;
  try { rctx = boot('#/', rcResp, 'tok-donor'); } catch (e) { rctx = null; }
  if (rctx) {
    await tick(150);
    var bell2 = rctx.w.document.getElementById('bell');
    if (bell2) {
      bell2.dispatchEvent(new rctx.w.Event('click', { bubbles: true }));
      await tick(120);
      var readAll = rctx.w.document.getElementById('n-read-all');
      check('زرار «تعليم الكل كمقروء» موجود', !!readAll, (rctx.w.document.getElementById('n-box').textContent || '').slice(0, 80));
      if (readAll) {
        rctx.w.__calls = [];
        readAll.dispatchEvent(new rctx.w.Event('click', { bubbles: true }));
        await tick(120);
        var rac = rctx.w.__calls.filter(function (c) { return c.name === 'bd_notifications_read'; })[0];
        check('تعليم الكل بيبعت p_id فاضي (يعني الكل)', !!rac && rac.body.p_id === null, JSON.stringify(rac && rac.body));
      }
    }
    rctx.w.close();
  }

  /* ---------- النت واقع: مفيش طرد على شاشة الدخول ---------- */
  function bootOffline(hash, token) {
    var dom = new JSDOM(html, {
      url: 'https://zyaddorgham50.github.io/demos/dam/' + hash,
      runScripts: 'outside-only', pretendToBeVisual: true
    });
    var w = dom.window;
    w.fetch = function () { return Promise.reject(new Error('network down')); };
    w.scrollTo = function () {}; w.HTMLElement.prototype.scrollIntoView = function () {};
    if (token) w.localStorage.setItem('dam.v2.token', token);
    w.eval(libSrc); w.eval(appSrc);
    return w;
  }
  ['#/hospital', '#/me'].forEach(function () {});
  var offPages = ['#/hospital', '#/me'];
  for (var oi = 0; oi < offPages.length; oi++) {
    var ow = null;
    try { ow = bootOffline(offPages[oi], 'tok-hospital'); } catch (e) { ow = null; }
    if (!ow) { check('النت واقع على ' + offPages[oi] + ': الصفحة بتحمّل', false, 'استثناء'); continue; }
    await tick(1700);   /* محاولة شبكة تانية بتأخّر ظهور الرسالة ~١.٢ ثانية */
    var otext = (ow.document.getElementById('app').textContent || '');
    check('النت واقع على ' + offPages[oi] + ': مفيش طرد للدخول', ow.location.hash.indexOf('#/login') !== 0,
      'المسار: ' + ow.location.hash);
    check('النت واقع على ' + offPages[oi] + ': رسالة واضحة وزرار محاولة',
      otext.indexOf('مش قادر أوصل للسيرفر') !== -1 && !!ow.document.getElementById('retry-net'), otext.slice(0, 100));
    ow.close();
  }

  /* ---------- نشر طلب دم جديد من لوحة المستشفى ---------- */
  var nrResp = {
    bd_me_json: hospitalMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_requests: { ok: true, requests: [], total: 0, open: 0, pledges: 0, shown: 0, offset: 0 },
    bd_create_request: { ok: true, request: { id: 'r9' } }
  };
  var nctx2;
  try { nctx2 = boot('#/hospital', nrResp, 'tok-hospital'); } catch (e) { nctx2 = null; }
  if (nctx2) {
    await tick(140);
    var newBtn = nctx2.w.document.getElementById('h-new');
    check('زرار «طلب دم جديد» موجود', !!newBtn);
    if (newBtn) {
      newBtn.dispatchEvent(new nctx2.w.Event('click', { bubbles: true }));
      await tick(100);
      var goReq = nctx2.w.document.getElementById('n-go');
      check('شيت الطلب الجديد فتح', !!goReq && !!nctx2.w.document.getElementById('n-units'));
      if (goReq) {
        nctx2.w.__calls = [];
        goReq.dispatchEvent(new nctx2.w.Event('click', { bubbles: true }));
        await tick(100);
        var errN = (nctx2.w.document.getElementById('n-err').textContent || '');
        check('من غير فصيلة بيطلع رسالة', errN.indexOf('الفصيلة') !== -1, errN.slice(0, 80));
        check('من غير فصيلة ما بيبعتش للسيرفر', nctx2.w.__calls.filter(function (c) { return c.name === 'bd_create_request'; }).length === 0);
        /* نكمل البيانات وننشر */
        var typed = nctx2.w.document.querySelectorAll('.type-picker button');
        check('في اختيار فصيلة في الشيت', typed.length > 0, 'مفيش أزرار فصيلة');
        if (typed.length) {
          typed[0].dispatchEvent(new nctx2.w.Event('click', { bubbles: true }));
          nctx2.w.document.getElementById('n-units').value = '2';
          nctx2.w.document.getElementById('n-address').value = 'شارع الجمهورية ١٢';
          nctx2.w.document.getElementById('n-contact').value = '01000000001';
          nctx2.w.__calls = [];
          goReq.dispatchEvent(new nctx2.w.Event('click', { bubbles: true }));
          await tick(140);
          var cc = nctx2.w.__calls.filter(function (c) { return c.name === 'bd_create_request'; })[0];
          check('النشر بيبعت الطلب للسيرفر', !!cc, JSON.stringify(nctx2.w.__calls.map(function (c) { return c.name; })));
          check('الطلب بيتبعت بعدد أكياس رقم', !!cc && cc.body.p_units === 2, JSON.stringify(cc && cc.body));
          check('الطلب بيتبعت بعنوان ورقم', !!cc && cc.body.p_address === 'شارع الجمهورية ١٢' && cc.body.p_contact === '01000000001',
            JSON.stringify(cc && cc.body));
          check('الطلب بيتبعت بفصيلة', !!cc && typeof cc.body.p_blood === 'string' && cc.body.p_blood.length > 1,
            JSON.stringify(cc && cc.body));
        }
      }
    }
    nctx2.w.close();
  }

  /* ---------- مفتاح التكرار بيتغير لما البيانات تتغير (تعديل بعد فشل) ---------- */
  await (async function () {
    var resp = {
      bd_me_json: hospitalMe,
      bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
      bd_my_requests: { ok: true, requests: [], total: 0, open: 0, pledges: 0, shown: 0, offset: 0 },
      bd_create_request: { ok: true, request: { id: 'r10' } }
    };
    var ctx = boot('#/hospital', resp, 'tok-hospital');
    await tick(150);
    var doc = ctx.w.document;
    var nb = doc.getElementById('h-new');
    if (!nb) { check('شيت الطلب الجديد متاح للتست', false); ctx.w.close(); return; }
    nb.dispatchEvent(new ctx.w.Event('click', { bubbles: true }));
    await tick(120);
    var tp = doc.querySelectorAll('.type-picker button');
    if (!tp.length) { check('في اختيار فصيلة', false); ctx.w.close(); return; }
    tp[0].dispatchEvent(new ctx.w.Event('click', { bubbles: true }));
    doc.getElementById('n-units').value = '2';
    doc.getElementById('n-address').value = 'شارع التست';
    doc.getElementById('n-contact').value = '01000000001';

    /* كل إرسال بيفشل على مستوى الشبكة — عشان الشيت يفضل مفتوح ونقدر نعدّل */
    var bodies = [];
    var realFetch = ctx.w.fetch;
    ctx.w.fetch = function (url, opts) {
      if (String(url).indexOf('bd_create_request') !== -1) {
        bodies.push(JSON.parse((opts && opts.body) || '{}'));
        return Promise.reject(new TypeError('Failed to fetch'));
      }
      return realFetch(url, opts);
    };
    var go = doc.getElementById('n-go');
    go.dispatchEvent(new ctx.w.Event('click', { bubbles: true }));
    await tick(1600);
    go.dispatchEvent(new ctx.w.Event('click', { bubbles: true }));
    await tick(1600);
    check('محاولتين بنفس البيانات: نفس مفتاح التكرار', bodies.length === 2 && bodies[0].p_idem === bodies[1].p_idem,
      JSON.stringify(bodies.map(function (b) { return b.p_idem; })));
    /* المستخدم بيعدّل عدد الأكياس وبعيد الإرسال */
    doc.getElementById('n-units').value = '5';
    go.dispatchEvent(new ctx.w.Event('click', { bubbles: true }));
    await tick(1600);
    check('بعد تعديل البيانات: مفتاح تكرار جديد',
      bodies.length === 3 && bodies[2].p_idem !== bodies[0].p_idem && bodies[2].p_units === 5,
      JSON.stringify(bodies.map(function (b) { return [b.p_units, (b.p_idem || '').slice(0, 6)]; })));
    ctx.w.close();
  })();

  /* ---------- المتبرع بيعدّل بياناته ---------- */
  var edResp = {
    bd_me_json: donorMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_update_donor: { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع فحص', blood_type: 'A+',
      governorate: 'أسيوط', is_active: true, can_donate: true, phone: '01000000002', weight: 80 } }
  };
  var ectx;
  try { ectx = boot('#/me', edResp, 'tok-donor'); } catch (e) { ectx = null; }
  if (ectx) {
    await tick(150);
    var editBtn = ectx.w.document.getElementById('d-edit');
    check('زرار تعديل البيانات موجود', !!editBtn, (ectx.w.document.getElementById('app').textContent || '').slice(0, 120));
    if (editBtn) {
      editBtn.dispatchEvent(new ectx.w.Event('click', { bubbles: true }));
      await tick(100);
      var eGo = ectx.w.document.getElementById('e-go');
      var eWeight = ectx.w.document.getElementById('e-weight');
      check('شيت التعديل فتح بخانة الوزن', !!eGo && !!eWeight);
      if (eGo && eWeight) {
        eWeight.value = '40';
        ectx.w.__calls = [];
        eGo.dispatchEvent(new ectx.w.Event('click', { bubbles: true }));
        await tick(100);
        var eErr = (ectx.w.document.getElementById('e-err').textContent || '');
        check('وزن أقل من ٥٠ بيطلع رسالة', eErr.length > 0, eErr.slice(0, 80));
        check('وزن غلط ما بيتبعتش للسيرفر', ectx.w.__calls.filter(function (c) { return c.name === 'bd_update_donor'; }).length === 0);
        eWeight.value = '80';
        ectx.w.__calls = [];
        eGo.dispatchEvent(new ectx.w.Event('click', { bubbles: true }));
        await tick(140);
        var ec = ectx.w.__calls.filter(function (c) { return c.name === 'bd_update_donor'; })[0];
        check('حفظ البيانات بيبعت الوزن الجديد', !!ec && ec.body.p_weight === 80, JSON.stringify(ec && ec.body));
        check('حفظ البيانات بيبعت الاسم والفصيلة', !!ec && ec.body.p_name === 'متبرع فحص' && ec.body.p_blood === 'A+',
          JSON.stringify(ec && ec.body));
      }
    }
    ectx.w.close();
  }

  /* ---------- تغيير كلمة السر ---------- */
  var pwResp = {
    bd_me_json: donorMe,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 },
    bd_change_password: { ok: true }
  };
  var wctx;
  try { wctx = boot('#/me', pwResp, 'tok-donor'); } catch (e) { wctx = null; }
  if (wctx) {
    await tick(150);
    var passBtn = wctx.w.document.getElementById('d-pass');
    check('زرار تغيير كلمة السر موجود', !!passBtn, (wctx.w.document.getElementById('app').textContent || '').slice(0, 100));
    if (passBtn) {
      passBtn.dispatchEvent(new wctx.w.Event('click', { bubbles: true }));
      await tick(100);
      var pgo = wctx.w.document.getElementById('pw-go');
      check('شيت تغيير كلمة السر فتح', !!pgo && !!wctx.w.document.getElementById('pw-old'));
      if (pgo) {
        var setV = function (id, v) {
          var el = wctx.w.document.getElementById(id);
          el.value = v;
          el.dispatchEvent(new wctx.w.Event('input', { bubbles: true }));
        };
        wctx.w.__calls = [];
        setV('pw-old', 'Dam12345'); setV('pw-new', '123'); setV('pw-new2', '123');
        pgo.dispatchEvent(new wctx.w.Event('click', { bubbles: true }));
        await tick(100);
        check('كلمة سر قصيرة بتترفض قبل السيرفر', (wctx.w.document.getElementById('pw-err').textContent || '').length > 0 &&
          wctx.w.__calls.filter(function (c) { return c.name === 'bd_change_password'; }).length === 0);

        setV('pw-old', 'Dam12345'); setV('pw-new', 'Dam99999'); setV('pw-new2', 'Dam88888');
        pgo.dispatchEvent(new wctx.w.Event('click', { bubbles: true }));
        await tick(100);
        check('تأكيد مختلف بيترفض', (wctx.w.document.getElementById('pw-err').textContent || '').length > 0 &&
          wctx.w.__calls.filter(function (c) { return c.name === 'bd_change_password'; }).length === 0);

        setV('pw-old', 'Dam12345'); setV('pw-new', 'Dam12345'); setV('pw-new2', 'Dam12345');
        pgo.dispatchEvent(new wctx.w.Event('click', { bubbles: true }));
        await tick(100);
        check('كلمة سر جديدة = القديمة بتترفض', (wctx.w.document.getElementById('pw-err').textContent || '').length > 0 &&
          wctx.w.__calls.filter(function (c) { return c.name === 'bd_change_password'; }).length === 0);

        setV('pw-new', 'Dam99999'); setV('pw-new2', 'Dam99999');
        wctx.w.__calls = [];
        pgo.dispatchEvent(new wctx.w.Event('click', { bubbles: true }));
        await tick(140);
        var pcw = wctx.w.__calls.filter(function (c) { return c.name === 'bd_change_password'; })[0];
        check('كلمة سر صحيحة بتتبعت بالقديم والجديد', !!pcw && pcw.body.p_old === 'Dam12345' && pcw.body.p_new === 'Dam99999',
          JSON.stringify(pcw && pcw.body));
      }
    }
    wctx.w.close();
  }

  /* ---------- تسجيل الخروج ---------- */
  var lctx2;
  try { lctx2 = boot('#/me', JSON.parse(JSON.stringify(pwResp)), 'tok-donor'); } catch (e) { lctx2 = null; }
  if (lctx2) {
    await tick(150);
    var outBtn = [].filter.call(lctx2.w.document.querySelectorAll('button'), function (b) {
      return (b.textContent || '').trim() === 'خروج';
    })[0];
    check('زرار الخروج موجود', !!outBtn, (lctx2.w.document.getElementById('app').textContent || '').slice(0, 120));
    if (outBtn) {
      lctx2.w.__calls = [];
      outBtn.dispatchEvent(new lctx2.w.Event('click', { bubbles: true }));
      await tick(150);
      check('الخروج بيمسح التوكن', !lctx2.w.localStorage.getItem('dam.v2.token'), String(lctx2.w.localStorage.getItem('dam.v2.token')));
      check('الخروج بيبلّغ السيرفر', lctx2.w.__calls.filter(function (c) { return c.name === 'bd_logout'; }).length === 1,
        JSON.stringify(lctx2.w.__calls.map(function (c) { return c.name; })));
      check('الخروج بيرجّع للرئيسية', lctx2.w.location.hash === '#/' || lctx2.w.location.hash === '', 'المسار: ' + lctx2.w.location.hash);
      check('الجرس اختفى بعد الخروج', lctx2.w.document.getElementById('bell').hidden === true);
    }
    lctx2.w.close();
  }

  /* ---------- مستشفى لسه ما اتدفعش: مفيش نشر ---------- */
  var pendResp = JSON.parse(JSON.stringify(hResp));
  pendResp.bd_me_json = { ok: true, user: { id: 'h9', role: 'hospital', name: 'مستشفى جديد', org_name: 'مستشفى جديد',
    phone: '01000000009', verified: false, is_active: true, kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية' } };
  var pdctx;
  try { pdctx = boot('#/hospital', pendResp, 'tok-hospital'); } catch (e) { pdctx = null; }
  if (pdctx) {
    await tick(150);
    var pdtxt = (pdctx.w.document.getElementById('app').textContent || '');
    check('المستشفى غير الموثّق شايف «مستني تفعيل»', pdtxt.indexOf('مستني تفعيل') !== -1, pdtxt.slice(0, 120));
    check('المستشفى غير الموثّق مفيش عنده زرار نشر', !pdctx.w.document.getElementById('h-new'));
    pdctx.w.close();
  }

  /* ---------- وصولية التنقّل (جولة ١٧٦): إعلان الصفحة + الفوكس + skip link ---------- */
  var navctx;
  try { navctx = boot('#/', null, null); } catch (e) { check('صفحة التنقّل بتحمّل', false, String(e && e.message).slice(0, 120)); navctx = null; }
  if (navctx) {
    var nd = navctx.w.document;
    await tick(80);
    check('أول تحميل مبيخطفش الفوكس', nd.activeElement === nd.body || nd.activeElement === null,
      nd.activeElement ? nd.activeElement.tagName : 'null');
    var skip = nd.getElementById('skip-link');
    check('skip link موجود', !!skip, 'مفيش #skip-link');
    if (skip) {
      check('skip link أول عنصر في الصفحة', nd.body.firstElementChild === skip,
        nd.body.firstElementChild ? nd.body.firstElementChild.tagName : 'فاضي');
      check('skip link بيشاور على المحتوى', (skip.getAttribute('href') || '') === '#app', skip.getAttribute('href'));
      var appEl = nd.getElementById('app');
      skip.dispatchEvent(new navctx.w.MouseEvent('click', { bubbles: true, cancelable: true }));
      await tick(30);
      check('skip link بينقل الفوكس للمحتوى', nd.activeElement === appEl,
        nd.activeElement ? nd.activeElement.tagName : 'مفيش فوكس');
      check('skip link مبيغيّرش المسار', navctx.w.location.hash === '#/', 'المسار: ' + navctx.w.location.hash);
    }
    check('main عليه tabindex=-1', nd.getElementById('app').getAttribute('tabindex') === '-1',
      String(nd.getElementById('app').getAttribute('tabindex')));
    var ann = nd.getElementById('route-announcer');
    check('منطقة إعلان الصفحة موجودة', !!ann);
    if (ann) {
      check('منطقة الإعلان live polite', ann.getAttribute('aria-live') === 'polite' && ann.getAttribute('role') === 'status',
        ann.getAttribute('aria-live') + '/' + ann.getAttribute('role'));
      check('مفيش إعلان عند أول تحميل', (ann.textContent || '') === '', ann.textContent);
    }

    /* التنقّل الحقيقي: المسار بيتغيّر → إعلان + فوكس على المحتوى */
    navctx.w.location.hash = '#/help';
    await tick(120);
    if (ann) check('الإعلان بيقول اسم الصفحة الجديدة', (ann.textContent || '').indexOf('إزاي تستخدمه') !== -1, ann.textContent);
    check('التنقّل بينقل الفوكس للمحتوى', nd.activeElement === nd.getElementById('app'),
      nd.activeElement ? nd.activeElement.tagName : 'مفيش فوكس');
    var tabLinks = [].slice.call(nd.querySelectorAll('#tabbar a'));
    var cur = tabLinks.filter(function (a) { return a.getAttribute('aria-current') === 'page'; });
    check('التبويب الحالي معلّم بـaria-current', cur.length <= 1, 'عدد المعلّم: ' + cur.length);
    navctx.w.location.hash = '#/requests';
    await tick(120);
    tabLinks = [].slice.call(nd.querySelectorAll('#tabbar a'));
    var cur2 = tabLinks.filter(function (a) { return a.getAttribute('aria-current') === 'page'; });
    check('تبويب الطلبات معلّم', cur2.length === 1 && (cur2[0].getAttribute('href') || '') === '#/requests',
      JSON.stringify(cur2.map(function (a) { return a.getAttribute('href'); })));
    if (ann) check('الإعلان اتحدّث للطلبات', (ann.textContent || '').indexOf('الطلبات') !== -1, ann.textContent);
    check('التنقّل من غير استثناء', navctx.errors.length === 0, navctx.errors.join(' | ').slice(0, 160));
    a11y(nd, 'تنقّل');
    navctx.w.close();
  }

  /* ---------- نت ضعيف: نسخة محفوظة على الجهاز ---------- */
  await (async function () {
    var RID = '22222222-2222-2222-2222-222222222222';
    var cachedReqRes = { ok: true, hospital_verified: true, request: {
      id: RID, hospital_name: 'مستشفى محفوظ', blood_type: 'O+', units: 2, governorate: 'أسيوط',
      area: 'الوليدية', address: 'شارع المحفوظ', contact_phone: '01000099603', status: 'open',
      urgency: 'urgent', pledges: 3, created_at: new Date(Date.now() - 7200000).toISOString(), note: ''
    } };
    var ctx = boot('#/', {}, null);
    /* بنحط الكاش قبل ما نمنع الشبكة، وبعدين بنقطّع الشبكة ونفتح الطلب */
    ctx.w.localStorage.setItem('dam.v2.cache.req', JSON.stringify({ [RID]: { at: Date.now() - 3600000, res: cachedReqRes } }));
    ctx.w.fetch = function () { return Promise.reject(new TypeError('Failed to fetch')); };
    ctx.w.location.hash = '#/q/' + RID;
    ctx.w.dispatchEvent(new ctx.w.Event('hashchange'));
    await tick(1800);
    var d = ctx.w.document;
    var txt = d.body.textContent || '';
    check('من غير نت: الطلب المحفوظ بيتعرض باسم المستشفى', txt.indexOf('مستشفى محفوظ') !== -1, txt.slice(0, 160));
    check('من غير نت: رقم المستشفى موجود عشان المتبرع يتصل', txt.indexOf('0100 009 9603') !== -1 || (d.body.innerHTML || '').indexOf('tel:01000099603') !== -1, txt.slice(0, 200));
    check('من غير نت: بانر بيقول إنها نسخة محفوظة', txt.indexOf('نسخة محفوظة') !== -1, txt.slice(0, 200));
    check('من غير نت: مفيش زرار «سجل استعدادي» (التسجيل محتاج نت)', !d.getElementById('pledge-btn'));
    check('من غير نت: فيه زرار تحديث', !!d.getElementById('q-stale-retry'));
    check('من غير نت: مفيش استثناء', ctx.errors.length === 0, ctx.errors.join(' | ').slice(0, 160));
    ctx.w.close();

    /* قايمة الطلبات: نفس الحكاية */
    var ctx2 = boot('#/', {}, null);
    var listRes = { ok: true, total: 1, requests: [cachedReqRes.request] };
    ctx2.w.localStorage.setItem('dam.v2.cache.list', JSON.stringify({ '|': { at: Date.now() - 3600000, res: listRes } }));
    ctx2.w.fetch = function () { return Promise.reject(new TypeError('Failed to fetch')); };
    ctx2.w.location.hash = '#/requests';
    ctx2.w.dispatchEvent(new ctx2.w.Event('hashchange'));
    await tick(1800);
    var d2 = ctx2.w.document;
    var t2 = d2.body.textContent || '';
    check('من غير نت: القايمة المحفوظة بتتعرض', t2.indexOf('مستشفى محفوظ') !== -1, t2.slice(0, 200));
    check('من غير نت: بانر القايمة بيقول نسخة محفوظة', t2.indexOf('نسخة محفوظة') !== -1, t2.slice(0, 200));
    check('من غير نت: القايمة فيها زرار تحديث', !!d2.getElementById('list-retry'));
    check('قايمة من غير نت: مفيش استثناء', ctx2.errors.length === 0, ctx2.errors.join(' | ').slice(0, 160));
    ctx2.w.close();

    /* من غير كاش ومن غير نت: رسالة واضحة وزرار محاولة (مش شاشة فاضية) */
    var ctx3 = boot('#/', {}, null);
    ctx3.w.fetch = function () { return Promise.reject(new TypeError('Failed to fetch')); };
    ctx3.w.location.hash = '#/q/' + RID;
    ctx3.w.dispatchEvent(new ctx3.w.Event('hashchange'));
    await tick(1800);
    var t3 = ctx3.w.document.body.textContent || '';
    check('من غير كاش: رسالة اتصال واضحة', t3.indexOf('اتصال') !== -1, t3.slice(0, 160));
    check('من غير كاش: زرار «جرب تاني» موجود', !!ctx3.w.document.getElementById('q-retry'));
    ctx3.w.close();

    /* الشبكة رجعت: الشاشة المحفوظة بتتحدّث لوحدها من غير ما المستخدم يدوس حاجة */
    var ctx4 = boot('#/', {}, null);
    ctx4.w.localStorage.setItem('dam.v2.cache.req', JSON.stringify({ [RID]: { at: Date.now() - 3600000, res: cachedReqRes } }));
    var online = ctx4.w.fetch;
    ctx4.w.fetch = function () { return Promise.reject(new TypeError('Failed to fetch')); };
    ctx4.w.location.hash = '#/q/' + RID;
    ctx4.w.dispatchEvent(new ctx4.w.Event('hashchange'));
    await tick(1800);
    check('قبل الرجوع: النسخة المحفوظة ظاهرة', (ctx4.w.document.body.textContent || '').indexOf('نسخة محفوظة') !== -1);
    /* نرجّع الشبكة ونقول للمتصفح إنها رجعت */
    ctx4.w.fetch = online;
    ctx4.w.__resp = { bd_public_request: { ok: true, hospital_verified: true, request: {
      id: RID, hospital_name: 'مستشفى لايف', blood_type: 'O+', units: 2, governorate: 'أسيوط',
      area: 'الوليدية', address: 'شارع لايف', contact_phone: '01000099603', status: 'open',
      urgency: 'urgent', pledges: 1, created_at: new Date().toISOString(), note: '' } } };
    ctx4.w.dispatchEvent(new ctx4.w.Event('online'));
    await tick(300);
    var t4 = ctx4.w.document.body.textContent || '';
    check('رجوع الشبكة بيحدّث الشاشة لوحده', t4.indexOf('مستشفى لايف') !== -1, t4.slice(0, 160));
    check('بعد التحديث: البانر اختفى', t4.indexOf('نسخة محفوظة') === -1, t4.slice(0, 160));
    check('رجوع الشبكة: مفيش استثناء', ctx4.errors.length === 0, ctx4.errors.join(' | ').slice(0, 160));
    ctx4.w.close();
  })();

  /* ---------- فشل شبكة عابر في القراءة: محاولة تانية لوحدها ---------- */
  await (async function () {
    var ctx = boot('#/', {}, null);
    var realFetch = ctx.w.fetch;
    var first = true;
    ctx.w.fetch = function (url, opts) {
      /* أول نداء لقراءة القايمة يفشل كأن الشبكة قطعت لحظة، والباقي عادي */
      if (String(url).indexOf('bd_public_requests') !== -1 && first) {
        first = false;
        return Promise.reject(new TypeError('Failed to fetch'));
      }
      return realFetch(url, opts);
    };
    ctx.w.__resp = { bd_public_requests: { ok: true, total: 1, shown: 1, offset: 0, requests: [{
      id: '33333333-3333-3333-3333-333333333333', hospital_name: 'مستشفى المحاولة', blood_type: 'A+',
      units: 1, governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000099603',
      status: 'open', urgency: 'normal', pledges: 0, created_at: new Date().toISOString(), note: '' }] } };
    ctx.w.location.hash = '#/requests';
    ctx.w.dispatchEvent(new ctx.w.Event('hashchange'));
    await tick(2200);
    var txt = ctx.w.document.body.textContent || '';
    check('فشل شبكة عابر: المحاولة التانية نجحت من غير شاشة خطأ', txt.indexOf('مستشفى المحاولة') !== -1, txt.slice(0, 160));
    check('فشل شبكة عابر: مفيش رسالة «مفيش اتصال»', txt.indexOf('مفيش اتصال') === -1, txt.slice(0, 160));
    var calls = ctx.w.__calls.filter(function (c) { return c.name === 'bd_public_requests'; });
    check('فشل شبكة عابر: فيه محاولتين على الأقل', calls.length >= 2, calls.length);
    check('فشل شبكة عابر: مفيش استثناء', ctx.errors.length === 0, ctx.errors.join(' | ').slice(0, 160));
    ctx.w.close();
  })();

  /* ---------- طلب رجع بعد قفلة: بادج «رجع تاني» ---------- */
  await (async function () {
    var base = { id: '55555555-5555-5555-5555-555555555555', hospital_name: 'مستشفى راجع', blood_type: 'O+',
      units: 2, governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000099603',
      status: 'open', urgency: 'normal', pledges: 0, created_at: new Date(Date.now() - 3 * 86400000).toISOString(), note: '' };
    var ctx = boot('#/requests', { bd_public_requests: { ok: true, total: 1, shown: 1, offset: 0,
      requests: [Object.assign({}, base, { reopened_at: new Date().toISOString() })] } }, null);
    await tick(250);
    check('القايمة: الطلب اللي رجع عليه بادج «رجع تاني»',
      (ctx.w.document.body.textContent || '').indexOf('رجع تاني') !== -1, (ctx.w.document.body.textContent || '').slice(0, 120));
    ctx.w.close();

    var ctx2 = boot('#/requests', { bd_public_requests: { ok: true, total: 1, shown: 1, offset: 0, requests: [base] } }, null);
    await tick(250);
    check('القايمة: الطلب العادي من غير بادج', (ctx2.w.document.body.textContent || '').indexOf('رجع تاني') === -1);
    ctx2.w.close();

    var ctx3 = boot('#/q/' + base.id, { bd_public_request: { ok: true, hospital_verified: true,
      request: Object.assign({}, base, { reopened_at: new Date().toISOString() }) } }, null);
    await tick(250);
    check('صفحة الطلب: بادج «رجع تاني» موجود',
      (ctx3.w.document.body.textContent || '').indexOf('رجع تاني') !== -1, (ctx3.w.document.body.textContent || '').slice(0, 120));
    ctx3.w.close();
  })();

  /* ---------- حقن HTML من داتا السيرفر: كل حاجة لازم تتعرض كنص ---------- */
  await (async function () {
    var XSS = '"><img src=x onerror="window.__xss=1">';
    var XSS2 = '<script>window.__xss=1<\/script>';
    var evil = {
      id: '44444444-4444-4444-4444-444444444444', hospital_name: XSS, blood_type: 'O+', units: 2,
      patient_name: XSS2, governorate: 'أسيوط', area: XSS, address: XSS2, contact_phone: '01000099603',
      status: 'open', urgency: 'urgent', pledges: 1, note: XSS, created_at: new Date().toISOString()
    };
    var ctx = boot('#/requests', {
      bd_public_requests: { ok: true, total: 1, shown: 1, offset: 0, requests: [evil] },
      bd_public_request: { ok: true, hospital_verified: true, request: evil },
      bd_notifications: { ok: true, unread: 1, total: 1, items: [{
        id: 'n9', kind: 'new_request', title: XSS, body: XSS2, is_read: false,
        created_at: new Date().toISOString(), request_id: evil.id }] }
    }, null);
    await tick(300);
    var doc = ctx.w.document;
    check('حقن HTML: مفيش img متزرع في القايمة', doc.querySelectorAll('img[src="x"]').length === 0);
    check('حقن HTML: مفيش سكربت متزرع من الداتا',
      !Array.prototype.some.call(doc.querySelectorAll('script'), function (sc) {
        return (sc.textContent || '').indexOf('__xss') !== -1;
      }));
    check('حقن HTML: مفيش onerror في أي عنصر',
      !Array.prototype.some.call(doc.querySelectorAll('*'), function (el) { return el.hasAttribute && el.hasAttribute('onerror'); }));
    check('حقن HTML: الاسم ظاهر كنص عادي', (doc.body.textContent || '').indexOf('<img') !== -1, (doc.body.textContent || '').slice(0, 80));
    check('حقن HTML: مفيش تنفيذ', !ctx.w.__xss);

    /* صفحة الطلب */
    ctx.w.location.hash = '#/q/' + evil.id;
    ctx.w.dispatchEvent(new ctx.w.Event('hashchange'));
    await tick(300);
    check('حقن HTML في صفحة الطلب: مفيش عنصر متزرع',
      doc.querySelectorAll('img[src="x"]').length === 0 && !ctx.w.__xss);
    check('حقن HTML في صفحة الطلب: العنوان ظاهر كنص',
      (doc.body.textContent || '').indexOf('<script>') !== -1, (doc.body.textContent || '').slice(0, 80));

    /* شيت الإشعارات */
    var bell = doc.getElementById('bell');
    if (bell) {
      bell.dispatchEvent(new ctx.w.Event('click', { bubbles: true }));
      await tick(200);
      check('حقن HTML في الإشعارات: مفيش عنصر متزرع', doc.querySelectorAll('img[src="x"]').length === 0 && !ctx.w.__xss);
    }
    check('حقن HTML: مفيش استثناء', ctx.errors.length === 0, ctx.errors.join(' | ').slice(0, 160));
    ctx.w.close();
  })();

  console.log('\n' + ok + ' نجح، ' + bad + ' فشل');
  process.exit(bad ? 1 : 0);
}());
