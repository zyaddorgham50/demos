/* تسميات مشتركة بين التطبيق ولوحة الإدارة (جولة ٢٣٨).
   العيب اللي التست بيحميه: نفس الطلب كان بيتكتب «حالة حرجة» في التطبيق و«حرج» في
   لوحة الإدارة، ونفس المنشأة «مركز تجميع» في التطبيق و«مركز» في اللوحة — نسختين من
   نفس التسميات في ملفين. دلوقتي المصدر واحد في lib.js، والتست بيتأكد من ده.
   لو jsdom مش متثبت، جزء الـDOM بيتخطى. */
'use strict';
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var ok = 0, bad = 0;
function check(name, cond, detail) {
  if (cond) { ok++; console.log('  نجح  ' + name); }
  else { bad++; console.log('  فشل  ' + name + (detail ? ' — ' + String(detail).slice(0, 160) : '')); }
}

var libSrc = fs.readFileSync(path.join(root, 'lib.js'), 'utf8');
var appSrc = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
var adminSrc = fs.readFileSync(path.join(root, 'admin.js'), 'utf8');
var L = require(path.join(root, 'lib.js'));

console.log('\n١) المصدر الواحد في lib.js');
check('lib عندها STATUS', L.STATUS && L.STATUS.open === 'مفتوح' && L.STATUS.fulfilled === 'اتغطى' && L.STATUS.closed === 'مقفول',
  JSON.stringify(L.STATUS));
check('lib عندها URG بالاسم اللي التطبيق بيعرضه', L.URG && L.URG.critical === 'حالة حرجة', JSON.stringify(L.URG));
check('lib عندها KIND', L.KIND && L.KIND.hospital === 'مستشفى' && L.KIND.bloodbank === 'بنك دم' && L.KIND.center === 'مركز تجميع',
  JSON.stringify(L.KIND));

console.log('\n٢) مفيش نسخة تانية من نفس التسميات في الملفين');
check('app.js مش بيعرّف STATUS لوحده', !/var STATUS = \{/.test(appSrc));
check('admin.js مش بيعرّف urg لوحده', !/var urg = \{/.test(adminSrc));
check('admin.js مش بيعرّف st لوحده', !/var st = \{/.test(adminSrc));
check('admin.js مش فيه «حرج» كتسمية مستقلة', !/critical:\s*'حرج'/.test(adminSrc));
check('admin.js بياخد التسميات من lib', /var urg = L\.URG/.test(adminSrc) && /var st = L\.STATUS/.test(adminSrc));
check('app.js بياخد الحالة من lib', /L\.STATUS\[/.test(appSrc));

var JSDOM;
try { JSDOM = require('jsdom').JSDOM; }
catch (e) { JSDOM = null; }

if (JSDOM) {
  var html = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  var dom = new JSDOM(html, { url: 'https://zyaddorgham50.github.io/demos/dam/admin.html',
    runScripts: 'outside-only', pretendToBeVisual: true });
  var w = dom.window;
  var resp = {
    bd_admin_stats: { ok: true, stats: { donors: 1, hospitals: 1, open_requests: 1, pledges: 1 } },
    bd_admin_hospitals: { ok: true, total: 1, hospitals: [
      { id: 'h1', org_name: 'مركز دم', kind: 'center', phone: '01000000001', governorate: 'أسيوط',
        verified: true, is_active: true, created_at: new Date().toISOString() }] },
    bd_admin_requests: { ok: true, total: 1, requests: [
      { id: 'r1', blood_type: 'O+', units: 3, urgency: 'critical', status: 'fulfilled',
        hospital_name: 'مركز دم', governorate: 'أسيوط', pledges: 2,
        created_at: new Date().toISOString() }] }
  };
  w.fetch = function (url) {
    var n = String(url).split('/rpc/')[1] || '';
    var out = resp[n] || { ok: true };
    return Promise.resolve({ ok: true, status: 200,
      json: function () { return Promise.resolve(out); },
      text: function () { return Promise.resolve(JSON.stringify(out)); } });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.sessionStorage.setItem('dam.admin.code', 'CODE');
  w.eval(libSrc);
  w.eval(adminSrc);

  setTimeout(function () {
    console.log('\n٣) اللوحة نفسها بتعرض نفس كلام التطبيق');
    var tabs = [].slice.call(w.document.querySelectorAll('[data-tab]'));
    var reqTab = tabs.filter(function (b) { return b.getAttribute('data-tab') === 'requests'; })[0];
    var hTab = tabs.filter(function (b) { return b.getAttribute('data-tab') === 'hospitals'; })[0];
    if (reqTab) reqTab.dispatchEvent(new w.Event('click', { bubbles: true }));
    setTimeout(function () {
      var t2 = (w.document.getElementById('admin').textContent || '').replace(/\s+/g, ' ');
      check('الاستعجال الحرج مكتوب «حالة حرجة» زي التطبيق', t2.indexOf('حالة حرجة') !== -1, t2.slice(0, 140));
      check('ومش مكتوب «حرج» لوحده', !/(^|\s)حرج(\s|$)/.test(t2), t2.slice(0, 140));
      check('حالة «اتغطى» بنفس كلمة التطبيق', t2.indexOf('اتغطى') !== -1, t2.slice(0, 140));
      if (hTab) hTab.dispatchEvent(new w.Event('click', { bubbles: true }));
      setTimeout(function () {
        var t3 = (w.document.getElementById('admin').textContent || '').replace(/\s+/g, ' ');
        check('نوع «مركز تجميع» بنفس كلمة التطبيق', t3.indexOf('مركز تجميع') !== -1, t3.slice(0, 160));
        w.close();
        done();
      }, 150);
    }, 150);
  }, 150);
} else {
  console.log('\n٣) jsdom مش متاح — جزء اللوحة اتخطى');
  done();
}

function done() {
  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
}
