/* تست فلتر المحافظة في قايمة الطلبات (جولة ٢١٢).
   العيب اللي كان: رقم «٥ طلبات تقدر تساعد فيها» في حساب المتبرع بيعد كل المحافظات،
   ولما يدوس عليه القايمة كانت بتضيّق لوحدها على محافظة المتبرع، فيشوف رقم ٥
   وبعدين «مفيش طلبات». المطلوب:
   - لينك الرقم (ولينك «الكل» في الرئيسية) بيفتح كل المحافظات.
   - الدخول المباشر على «الطلبات» لسه بيفلتر على محافظة المتبرع (ده مقصود).
   - الزائر بيشوف كل المحافظات.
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

var REQ = { id: '33333333-3333-3333-3333-333333333333', blood_type: 'O+', units: 2,
  hospital_name: 'مستشفى أ', governorate: 'القاهرة', area: 'مدينة نصر', urgency: 'normal',
  status: 'open', created_at: new Date().toISOString(), pledges: 0 };

function boot(hash, opts) {
  opts = opts || {};
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/' + hash,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  var w = dom.window;
  var resp = {
    bd_me_json: opts.donor
      ? { ok: true, user: { id: 'd1', role: 'donor', name: 'متبرع', blood_type: 'A+', governorate: 'أسيوط',
          area: 'الوليدية', is_active: true, can_donate: true, phone: '01000000002' } }
      : { ok: false, error: 'الجلسة انتهت' },
    bd_public_requests: { ok: true, total: 1, shown: 1, offset: 0, requests: [REQ] },
    bd_matching_requests: { ok: true, requests: [REQ] },
    bd_stats: { ok: true, donors: 1, hospitals: 1, open_requests: 1, fulfilled: 0, governorates: 1 },
    bd_notifications: { ok: true, items: [], total: 0, unread: 0 },
    bd_my_pledges: { ok: true, pledges: [], total: 0 }
  };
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
  if (opts.donor) w.localStorage.setItem('dam.v2.token', 'tok-d');
  w.eval(libSrc);
  w.eval(appSrc);
  return { w: w };
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function lastPub(w) {
  var c = w.__calls.filter(function (x) { return x.name === 'bd_public_requests'; });
  return c.length ? c[c.length - 1].body : null;
}

(async function () {
  /* ١) لينك الرقم في حسابي بيودّي على كل المحافظات */
  var a = boot('#/me', { donor: true });
  await tick(1400);
  var link = a.w.document.getElementById('see-matches');
  check('لينك «طلبات تقدر تساعد فيها» موجود', !!link, (a.w.document.getElementById('app').textContent || '').slice(0, 60));
  check('اللينك بيفتح كل المحافظات', !!link && link.getAttribute('href') === '#/requests/all',
    link ? link.getAttribute('href') : '—');

  /* ٢) نفس اللينك فعليًا: القايمة بتتطلب من غير فلتر محافظة */
  a.w.location.hash = '#/requests/all';
  await tick(900);
  var p = lastPub(a.w);
  check('القايمة اتنادت', !!p);
  check('من غير فلتر محافظة', !!p && !p.p_gov, p ? 'p_gov=' + JSON.stringify(p.p_gov) : '—');
  a.w.close();

  /* ٣) التنقّل العادي على «الطلبات» (والمتبرع داخل) لسه بيفلتر على محافظته.
        ملاحظة: أول تحميل مباشر لـ#/requests بيحصل قبل ما بيانات الحساب توصل،
        فالفلاتر بتفضل على «كل المحافظات» — ده سلوك قديم ومش جزء من التست. */
  var b = boot('#/me', { donor: true });
  await tick(1400);
  b.w.location.hash = '#/requests';
  await tick(900);
  var pb = lastPub(b.w);
  check('التنقّل على «الطلبات» بيفلتر على محافظة المتبرع', !!pb && pb.p_gov === 'أسيوط',
    pb ? 'p_gov=' + JSON.stringify(pb.p_gov) : '—');
  b.w.close();

  /* ٤) الزائر بيشوف كل المحافظات */
  var c = boot('#/requests', {});
  await tick(1400);
  var pc = lastPub(c.w);
  check('الزائر من غير فلتر محافظة', !!pc && !pc.p_gov, pc ? 'p_gov=' + JSON.stringify(pc.p_gov) : '—');
  c.w.close();

  /* ٥) لينك «الكل» في الرئيسية */
  var d = boot('#/', { donor: true });
  await tick(1400);
  var all = Array.prototype.filter.call(d.w.document.querySelectorAll('#app a'),
    function (x) { return (x.textContent || '').indexOf('الكل') === 0; })[0];
  check('لينك «الكل» في الرئيسية بيفتح كل المحافظات', !!all && all.getAttribute('href') === '#/requests/all',
    all ? all.getAttribute('href') : '—');
  d.w.close();

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
