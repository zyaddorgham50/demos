/* تست لوحة المستشفى: تعديل البيانات وإعادة التوثيق + تقفيل الطلب (جولة ٢١١).
   اللي بنتأكد منه:
   - تعديل منطقة/عنوان من غير ما تلمس الاسم أو الترخيص → بيحفظ على طول من غير تحذير.
   - تغيير الاسم أو الترخيص وحسابك موثّق → شاشة تأكيد بتشرح إن الحساب هيرجع للمراجعة
     وطلباتك المفتوحة هتختفي من قايمة المتبرعين؛ «رجوع» مبيحفظش حاجة.
   - «كمّل» بيحفظ فعلًا وبيقول للمستخدم إن الحساب رجع للمراجعة.
   - شيت تقفيل الطلب بيقول عدد المتبرعين اللي هيوصلهم إشعار.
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

var REQ = { id: '22222222-2222-2222-2222-222222222222', blood_type: 'O+', units: 3, patient_name: '',
  governorate: 'أسيوط', area: 'الوليدية', address: 'شارع', contact_phone: '01000000003',
  urgency: 'urgent', status: 'open', created_at: new Date().toISOString(), pledges: 3, ready: 1 };

function hospMe(over) {
  var u = { id: 'h1', role: 'hospital', name: 'مستشفى فحص', org_name: 'مستشفى فحص',
    kind: 'hospital', governorate: 'أسيوط', area: 'الوليدية', address: 'شارع الجمهورية',
    contact_phone: '01000000003', license_no: 'LIC-1', verified: true, is_active: true };
  for (var k in (over || {})) u[k] = over[k];
  return { ok: true, user: u };
}

function boot(opts) {
  opts = opts || {};
  var me = hospMe(opts.me);
  var resp = {
    bd_me_json: me,
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_requests: { ok: true, requests: opts.requests === undefined ? [REQ] : opts.requests,
      total: 1, open: 1, pledges: 3, shown: 1 },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 },
    bd_update_hospital: { ok: true, reverify: true, user: Object.assign({}, me.user, { verified: false }) },
    bd_set_request_status: { ok: true, request: Object.assign({}, REQ, { status: 'closed' }) }
  };
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/hospital',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  var w = dom.window;
  w.__calls = [];
  w.fetch = function (url, o) {
    var n = String(url).split('/rpc/')[1] || '';
    var body = {};
    try { body = JSON.parse((o && o.body) || '{}'); } catch (e) {}
    w.__calls.push({ name: n, body: body });
    var out = resp[n] || { ok: true };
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
  return { w: w };
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function txt(w) { return (w.document.getElementById('sheet-body').textContent || '').replace(/\s+/g, ' ').trim(); }
function openSheetNow(w) { return w.document.getElementById('sheet-wrap').classList.contains('open'); }
function callsTo(w, n) { return w.__calls.filter(function (c) { return c.name === n; }); }

(async function () {
  /* ---------- ١) تعديل من غير لمس الاسم ---------- */
  var a = boot();
  await tick(1300);
  check('لوحة المستشفى اترسمت', !!a.w.document.getElementById('h-edit'),
    (a.w.document.getElementById('app').textContent || '').slice(0, 60));
  a.w.document.getElementById('h-edit').click();
  await tick(300);
  check('شيت البيانات اتفتح', openSheetNow(a.w) && txt(a.w).indexOf('بيانات المستشفى') !== -1);
  a.w.document.getElementById('he-area').value = 'ديروط';
  a.w.document.getElementById('he-go').click();
  await tick(500);
  var upd1 = callsTo(a.w, 'bd_update_hospital');
  check('تعديل المنطقة بيحفظ على طول', upd1.length === 1, 'نداءات: ' + upd1.length);
  check('الاسم زي ما هو في الطلب', !!upd1[0] && upd1[0].body.p_org === 'مستشفى فحص');
  check('المنطقة الجديدة اتبعتت', !!upd1[0] && upd1[0].body.p_area === 'ديروط');
  check('مفيش شاشة تأكيد في الحالة دي', txt(a.w).indexOf('متأكد') === -1);
  a.w.close();

  /* ---------- ٢) تغيير الاسم وحساب موثّق ---------- */
  var b = boot();
  await tick(1300);
  b.w.document.getElementById('h-edit').click();
  await tick(300);
  b.w.document.getElementById('he-org').value = 'مستشفى الاسم الجديد';
  b.w.document.getElementById('he-go').click();
  await tick(400);
  check('تغيير الاسم بيفتح شاشة تأكيد', txt(b.w).indexOf('متأكد') !== -1, txt(b.w).slice(0, 60));
  check('التحذير بيقول الحساب هيرجع للمراجعة', txt(b.w).indexOf('مستني تفعيل') !== -1);
  check('التحذير بيقول الطلبات مش هتظهر للمتبرعين', txt(b.w).indexOf('مش هتظهر للمتبرعين') !== -1);
  check('مفيش حفظ قبل التأكيد', callsTo(b.w, 'bd_update_hospital').length === 0);

  /* رجوع: مفيش حفظ، والفورم بيرجع */
  b.w.document.getElementById('hv-no').click();
  await tick(400);
  check('«رجوع للبيانات» بيفتح الفورم تاني', txt(b.w).indexOf('بيانات المستشفى') !== -1);
  check('«رجوع» مبيحفظش', callsTo(b.w, 'bd_update_hospital').length === 0);
  check('الاسم اللي كتبه لسه موجود', b.w.document.getElementById('he-org').value === 'مستشفى الاسم الجديد');

  /* كمّل: بيحفظ بالاسم الجديد */
  b.w.document.getElementById('he-go').click();
  await tick(400);
  b.w.document.getElementById('hv-yes').click();
  await tick(600);
  var upd2 = callsTo(b.w, 'bd_update_hospital');
  check('«كمّل» بيبعت الحفظ مرة واحدة', upd2.length === 1, 'نداءات: ' + upd2.length);
  check('الاسم الجديد اتبعت', !!upd2[0] && upd2[0].body.p_org === 'مستشفى الاسم الجديد');
  check('الشيت اتقفل بعد الحفظ', !openSheetNow(b.w));
  var toastTxt = (b.w.document.body.textContent || '').replace(/\s+/g, ' ');
  check('الرسالة بتقول إن الحساب رجع للمراجعة', toastTxt.indexOf('رجع للمراجعة') !== -1, toastTxt.slice(-160));
  b.w.close();

  /* ---------- ٣) حساب مش موثّق: تعديل الاسم من غير تحذير ---------- */
  var c = boot({ me: { verified: false } });
  await tick(1300);
  var editC = c.w.document.getElementById('h-edit');
  check('حساب مش موثّق: زرار التعديل موجود', !!editC);
  if (editC) {
    editC.click();
    await tick(300);
    c.w.document.getElementById('he-org').value = 'اسم تاني';
    c.w.document.getElementById('he-go').click();
    await tick(500);
    check('حساب مش موثّق: مفيش تحذير', txt(c.w).indexOf('متأكد') === -1);
    check('حساب مش موثّق: الحفظ بيتم على طول', callsTo(c.w, 'bd_update_hospital').length === 1);
  }
  c.w.close();

  /* ---------- ٤) شيت تقفيل الطلب ---------- */
  var d = boot();
  await tick(1300);
  var closeBtn = d.w.document.querySelector('[data-close]');
  check('زرار «اقفل الطلب» موجود', !!closeBtn);
  if (closeBtn) {
    closeBtn.click();
    await tick(400);
    var t1 = txt(d.w);
    check('شيت التقفيل بيقول عدد المتبرعين', t1.indexOf('٣') !== -1, t1.slice(0, 120));
    check('وبيقول إنهم هيوصلهم إشعار', t1.indexOf('إشعار') !== -1);
    check('فيه سببين للتقفيل', !!d.w.document.querySelector('[data-st="fulfilled"]') && !!d.w.document.querySelector('[data-st="closed"]'));
    d.w.document.querySelector('[data-st="fulfilled"]').click();
    await tick(500);
    var setc = callsTo(d.w, 'bd_set_request_status');
    check('التقفيل بيبعت الحالة الصح', setc.length === 1 && setc[0].body.p_status === 'fulfilled',
      JSON.stringify(setc.map(function (x) { return x.body; })));
    check('الشيت اتقفل بعد التقفيل', !openSheetNow(d.w));
  }
  d.w.close();

  /* ---------- ٥) طلب من غير متبرعين ---------- */
  var e = boot({ requests: [Object.assign({}, REQ, { pledges: 0, ready: 0 })] });
  await tick(1300);
  var cb2 = e.w.document.querySelector('[data-close]');
  if (cb2) {
    cb2.click();
    await tick(400);
    var t2 = txt(e.w);
    check('طلب من غير متبرعين: بيقول مفيش حد هيتأثر', t2.indexOf('مفيش متبرعين') !== -1, t2.slice(0, 120));
  } else {
    check('طلب من غير متبرعين: زرار التقفيل موجود', false);
  }
  e.w.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
