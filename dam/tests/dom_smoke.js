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
  return function (url) { return fakeFetch(url, win); };
}

function fakeFetch(url, win) {
  var name = String(url).split('/rpc/')[1] || '';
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
    check('بيقول للمتبرع إنه يقدر يساعد في طلب متوافق', dtext.indexOf('تقدر تساعد') !== -1, dtext.slice(0, 160));
    var fits = [].filter.call(dctx.w.document.querySelectorAll('.req'), function (c) { return c.textContent.indexOf('تقدر تساعد') !== -1; });
    /* A+ يقدر يدّي لـA+ وAB+ بس — مش O-، فالشارة لازم تبقى على طلب A+ لوحده */
    check('الشارة على الطلب المتوافق بس', fits.length === 1 && fits[0].textContent.indexOf('مستشفى ب') !== -1,
      'عدد الشارات: ' + fits.length);
    check('قايمة الطلبات من غير استثناء', dctx.errors.length === 0, dctx.errors.join(' | ').slice(0, 160));
    dctx.w.close();
  }

  console.log('\n' + ok + ' نجح، ' + bad + ' فشل');
  process.exit(bad ? 1 : 0);
}());
