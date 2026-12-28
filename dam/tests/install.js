/* تست بانر التثبيت (جولة ٢٠٨).
   البانر لازم:
   - يختفي لو التطبيق مفتوح أصلاً كتطبيق مثبّت (standalone) — أندرويد أو آيفون.
   - يظهر على الآيفون بشرح خطوات «إضافة إلى الشاشة الرئيسية» (مفيش beforeinstallprompt هناك).
   - ميظهرش على ديسكتوب/أندرويد من غير ما المتصفح يبعت beforeinstallprompt.
   - «مش دلوقتي» يخفيه للأبد.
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

var UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
var UA_ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
var UA_DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function boot(opts) {
  opts = opts || {};
  var dom = new JSDOM(html, {
    url: 'https://zyaddorgham50.github.io/demos/dam/#/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    userAgent: opts.ua || UA_DESKTOP
  });
  var w = dom.window;
  var media = opts.media || [];
  w.matchMedia = function (q) {
    return {
      matches: media.indexOf(q) !== -1, media: q, onchange: null,
      addListener: function () {}, removeListener: function () {},
      addEventListener: function () {}, removeEventListener: function () {}
    };
  };
  /* jsdom بيطنّش خيار userAgent في النسخة اللي عندنا — بنحطه على navigator نفسه */
  try { Object.defineProperty(w.navigator, 'userAgent', { value: opts.ua || UA_DESKTOP, configurable: true }); } catch (e) {}
  if (opts.standalone !== undefined) {
    try { Object.defineProperty(w.navigator, 'standalone', { value: opts.standalone, configurable: true }); } catch (e) {}
  }
  if (opts.touch !== undefined) {
    try { Object.defineProperty(w.navigator, 'maxTouchPoints', { value: opts.touch, configurable: true }); } catch (e) {}
  }
  w.fetch = function () {
    return Promise.resolve({
      ok: true, status: 200,
      json: function () { return Promise.resolve({ ok: true, requests: [], total: 0, shown: 0, offset: 0, donors: 0, hospitals: 0, open_requests: 0, fulfilled: 0, governorates: 0 }); },
      text: function () { return Promise.resolve('{}'); }
    });
  };
  w.scrollTo = function () {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  if (opts.dismissed) { try { w.localStorage.setItem('dam.v2.installx', '1'); } catch (e) {} }
  w.eval(libSrc);
  w.eval(appSrc);
  return { dom: dom, w: w };
}

function tick(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function banner(w) { return w.document.getElementById('install-btn'); }
function sheetText(w) {
  var b = w.document.getElementById('sheet-body');
  return b ? (b.textContent || '').replace(/\s+/g, ' ').trim() : '';
}

(async function () {
  /* ١) ديسكتوب من غير prompt → مفيش بانر */
  var a = boot({ ua: UA_DESKTOP });
  await tick(800);
  check('ديسكتوب بدون prompt: البانر مخفي', !!banner(a.w) && banner(a.w).hidden === true);

  /* ٢) أندرويد من غير prompt → مفيش بانر */
  var b = boot({ ua: UA_ANDROID });
  await tick(800);
  check('أندرويد بدون prompt: البانر مخفي', !!banner(b.w) && banner(b.w).hidden === true);

  /* ٣) أندرويد بعد beforeinstallprompt → البانر ظاهر */
  b.w.dispatchEvent(new b.w.Event('beforeinstallprompt'));
  await tick(150);
  check('أندرويد بعد prompt المتصفح: البانر ظاهر', !!banner(b.w) && banner(b.w).hidden === false);

  /* ٤) أندرويد مثبّت (display-mode: standalone) + prompt → مخفي */
  var c = boot({ ua: UA_ANDROID, media: ['(display-mode: standalone)'] });
  await tick(800);
  c.w.dispatchEvent(new c.w.Event('beforeinstallprompt'));
  await tick(150);
  check('أندرويد مثبّت: البانر مخفي', !!banner(c.w) && banner(c.w).hidden === true);

  /* ٥) آيفون غير مثبّت → البانر ظاهر */
  var d = boot({ ua: UA_IPHONE, standalone: false });
  await tick(800);
  check('آيفون: البانر ظاهر', !!banner(d.w) && banner(d.w).hidden === false);

  /* ٦) الضغط على البانر في الآيفون → شيت بخطوات «إضافة إلى الشاشة الرئيسية» */
  var go = d.w.document.getElementById('install-go');
  check('آيفون: فيه زرار تثبيت', !!go);
  if (go) go.click();
  await tick(250);
  var st = sheetText(d.w);
  check('آيفون: الشيت اتفتح', st.indexOf('آيفون') !== -1, st.slice(0, 60));
  check('آيفون: فيه خطوة «إضافة إلى الشاشة الرئيسية»', st.indexOf('الشاشة الرئيسية') !== -1, st.slice(0, 90));
  check('آيفون: بعد الشرح البانر اختفى', !!banner(d.w) && banner(d.w).hidden === true);
  check('آيفون: الاختيار اتحفظ', d.w.localStorage.getItem('dam.v2.installx') === '1');

  /* ٧) آيفون مثبّت (navigator.standalone) → مخفي */
  var e = boot({ ua: UA_IPHONE, standalone: true });
  await tick(800);
  check('آيفون مثبّت: البانر مخفي', !!banner(e.w) && banner(e.w).hidden === true);

  /* ٨) «مش دلوقتي» على أندرويد → مخفي ومحفوظ */
  var f = boot({ ua: UA_ANDROID });
  await tick(800);
  f.w.dispatchEvent(new f.w.Event('beforeinstallprompt'));
  await tick(150);
  var x = f.w.document.getElementById('install-x');
  check('أندرويد: فيه زرار «مش دلوقتي»', !!x);
  if (x) x.click();
  await tick(150);
  check('«مش دلوقتي»: البانر اختفى', !!banner(f.w) && banner(f.w).hidden === true);
  check('«مش دلوقتي»: الاختيار اتحفظ', f.w.localStorage.getItem('dam.v2.installx') === '1');

  /* ٩) الاختيار المحفوظ يفضل شغال بعد إعادة الفتح */
  var g = boot({ ua: UA_IPHONE, standalone: false, dismissed: true });
  await tick(800);
  check('آيفون بعد «مش دلوقتي» قبل كده: البانر مخفي', !!banner(g.w) && banner(g.w).hidden === true);

  /* ١٠) آيباد iOS 13+ (بيعرّف نفسه Mac + لمس) → يتعامل كآيفون */
  var h = boot({ ua: UA_DESKTOP, touch: 5 });
  await tick(800);
  check('آيباد (Mac + لمس): البانر ظاهر بشرح الخطوات', !!banner(h.w) && banner(h.w).hidden === false);

  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();
