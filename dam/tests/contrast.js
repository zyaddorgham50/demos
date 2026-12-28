/* تست تباين الألوان في لوحة «دم» (جولة ٢٢٠).
   بيقرأ متغيّرات الألوان من styles.css ويحسب نسبة التباين (WCAG) لكل تركيبة
   نص/خلفية مستخدمة فعلًا في التطبيق. لو حد غيّر لون لدرجة أفتح والتباين نزل
   تحت ٤.٥:١ (أو ٣:١ للنص الكبير)، التست يفشل قبل ما يوصل للمستخدم.
   الشاشات نفسها اتفحصت حي كمان (٦ شاشات، صفر فشل) — ده التست الدائم. */
'use strict';
var fs = require('fs');
var path = require('path');

var root = path.join(__dirname, '..');
var ok = 0, bad = 0;
function check(name, cond, detail) {
  if (cond) { ok++; console.log('  نجح  ' + name); }
  else { bad++; console.log('  فشل  ' + name + (detail ? ' — ' + detail : '')); }
}

var css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
var vars = {};
css.replace(/(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{3,8})/g, function (m, k, v) { vars[k] = v; return m; });

function hexToRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function lum(rgb) {
  var a = rgb.map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}
function ratio(fg, bg) {
  var L1 = lum(hexToRgb(fg)), L2 = lum(hexToRgb(bg));
  return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
}

var pairs = [
  ['--ink', '--card', 4.5, 'النص الأساسي على الكارت'],
  ['--ink-2', '--card', 4.5, 'النص الثانوي على الكارت'],
  ['--muted', '--card', 4.5, 'النص الباهت على الكارت'],
  ['--muted', '--bg', 4.5, 'النص الباهت على خلفية الصفحة'],
  ['--ink', '--bg', 4.5, 'النص الأساسي على خلفية الصفحة'],
  ['--muted', '--red-soft', 4.5, 'النص الباهت على البانر الأحمر الفاتح'],
  ['--red', '--card', 4.5, 'الأحمر على الكارت (روابط/أرقام)'],
  ['--red', '--red-soft', 4.5, 'الأحمر على البانر الأحمر'],
  ['--ok', '--card', 4.5, 'الأخضر على الكارت'],
  ['--ok', '--ok-soft', 4.5, 'الأخضر على الأخضر الفاتح'],
  ['--warn', '--warn-soft', 4.5, 'البني على الأصفر الفاتح'],
  ['--card', '--red', 4.5, 'النص الأبيض على الزرار الأحمر'],
  ['--card', '--red-deep', 4.5, 'النص الأبيض على الأحمر الغامق']
];

check('لقينا متغيّرات الألوان في styles.css', Object.keys(vars).length > 8, Object.keys(vars).join(','));

for (var i = 0; i < pairs.length; i++) {
  var p = pairs[i];
  var fg = vars[p[0]], bg = vars[p[1]];
  if (!fg || !bg) { check(p[3], false, 'متغيّر ناقص: ' + p[0] + ' / ' + p[1]); continue; }
  var r = ratio(fg, bg);
  check(p[3] + ' (' + fg + ' على ' + bg + ') = ' + (Math.round(r * 100) / 100) + ':1', r >= p[2], 'المطلوب ' + p[2]);
}

console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
process.exit(bad ? 1 : 0);
