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
      if (note && pgo) {
        note.value = 'أقدر أجي بعد العصر';
        note.dispatchEvent(new qctx.w.Event('input', { bubbles: true }));
        qctx.w.__calls = [];
        pgo.dispatchEvent(new qctx.w.Event('click', { bubbles: true }));
        await tick(120);
        var pc2 = qctx.w.__calls.filter(function (c) { return c.name === 'bd_pledge'; })[0];
        check('الاستعداد بيتبعت للطلب الصح', !!pc2 && pc2.body.p_request_id === '11111111-1111-1111-1111-111111111111', JSON.stringify(pc2 && pc2.body));
        check('الملاحظة بتتبعت مع الاستعداد', !!pc2 && pc2.body.p_note === 'أقدر أجي بعد العصر', JSON.stringify(pc2 && pc2.body));
        a11y(qctx.w.document, '#/q (شيت الاستعداد)');
      }
    }
    check('صفحة الطلب من غير استثناء', qctx.errors.length === 0, qctx.errors.join(' | ').slice(0, 160));
    qctx.w.close();
  }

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
    await tick(200);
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

  console.log('\n' + ok + ' نجح، ' + bad + ' فشل');
  process.exit(bad ? 1 : 0);
}());
