/* اختبارات الدوال الخالصة في lib.js — بتشتغل بـ: node tests/lib.test.js */
'use strict';

var assert = require('assert');
var lib = require('../lib.js');

var passed = 0;
var failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok  ' + name);
  } catch (e) {
    failed++;
    console.log('FAIL  ' + name + ' — ' + e.message);
  }
}

console.log('lib.js');

test('esc بيحمي HTML', function () {
  assert.strictEqual(lib.esc('<b>"x" & \'y\'</b>'), '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');
});

test('esc بيتعامل مع null و undefined والأرقام', function () {
  assert.strictEqual(lib.esc(null), '');
  assert.strictEqual(lib.esc(undefined), '');
  assert.strictEqual(lib.esc(0), '0');
});

test('digits بيشيل كل حاجة غير الأرقام', function () {
  assert.strictEqual(lib.digits('0100-000 202a'), '0100000202');
  assert.strictEqual(lib.digits(null), '');
});

test('cleanPhone بيشيل المسافات والشرطات', function () {
  assert.strictEqual(lib.cleanPhone('0100 000 2020'), '01000002020');
  assert.strictEqual(lib.cleanPhone('0100-000-2020'), '01000002020');
  assert.strictEqual(lib.cleanPhone('(0100) 000 2020'), '01000002020');
});

test('cleanPhone بيحوّل الأرقام العربية', function () {
  assert.strictEqual(lib.cleanPhone('٠١٠٠٠٠٠٢٠٢٠'), '01000002020');
});

test('cleanPhone بيوحّد 0020 و +20 لصيغة 0', function () {
  assert.strictEqual(lib.cleanPhone('+201000000202'), '01000000202');
  assert.strictEqual(lib.cleanPhone('00201000000202'), '01000000202');
  assert.strictEqual(lib.cleanPhone('201000000202'), '01000000202');
});

test('validMobile بيقبل الشبكات المصرية الأربعة', function () {
  ['01000000202', '01100000202', '01200000202', '01500000202'].forEach(function (p) {
    assert.strictEqual(lib.validMobile(p), true, p);
  });
});

test('validMobile بيرفض رقم قصير أو شبكة غلط أو أرضي', function () {
  ['0100000020', '01300000202', '0883333333', '', null].forEach(function (p) {
    assert.strictEqual(lib.validMobile(p), false, String(p));
  });
});

test('validLandline بيقبل أرقام المحافظات ويرفض الموبايل', function () {
  assert.strictEqual(lib.validLandline('0883333333'), true);
  assert.strictEqual(lib.validLandline('0223456789'), true);
  assert.strictEqual(lib.validLandline('01000000202'), false);
});

test('validAnyPhone بيقبل النوعين', function () {
  assert.strictEqual(lib.validAnyPhone('01000000202'), true);
  assert.strictEqual(lib.validAnyPhone('0883333333'), true);
  assert.strictEqual(lib.validAnyPhone('123'), false);
});

test('phoneError بيدي رسالة مناسبة لكل حالة', function () {
  assert.strictEqual(lib.phoneError(''), 'اكتب رقم التليفون');
  assert.ok(lib.phoneError('0100000020').indexOf('١١ رقم') > -1);
  assert.ok(lib.phoneError('088333333').indexOf('الأرضي') > -1);
  assert.ok(lib.phoneError('5555').indexOf('010xxxxxxxx') > -1);
});

test('prettyPhone بيقسّم الرقم للقراءة', function () {
  assert.strictEqual(lib.prettyPhone('01000000202'), '0100 000 0202');
  assert.strictEqual(lib.prettyPhone('0883333333'), '088 3333 333');
  assert.strictEqual(lib.prettyPhone('022345678'), '02 2345 678');
  assert.strictEqual(lib.prettyPhone(''), '');
});

test('normPhone مرادف cleanPhone', function () {
  assert.strictEqual(lib.normPhone('0100 000 2020'), lib.cleanPhone('0100 000 2020'));
});

test('pledgeText بيجمع صح', function () {
  assert.strictEqual(lib.pledgeText(0), 'لسه محدش سجل');
  assert.strictEqual(lib.pledgeText(1), 'متبرع واحد سجل استعداده');
  assert.strictEqual(lib.pledgeText(2), 'متبرعين سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(5), '5 متبرعين سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(12), '12 متبرع سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(null), 'لسه محدش سجل');
});

test('waLink بيبني لينك واتساب دولي', function () {
  assert.strictEqual(lib.waLink('01000000202'), 'https://wa.me/201000000202');
  assert.strictEqual(lib.waLink('0100 000 2020', 'أهلاً'), 'https://wa.me/201000002020?text=' + encodeURIComponent('أهلاً'));
});

test('todayISO بيرجّع تاريخ بصيغة ISO', function () {
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(lib.todayISO()));
  assert.strictEqual(lib.todayISO(new Date('2026-03-05T10:00:00Z')), '2026-03-05');
});

test('arDate بيتعامل مع الفاضي والغلط', function () {
  assert.strictEqual(lib.arDate(''), '');
  assert.strictEqual(lib.arDate('مش تاريخ'), '');
  assert.ok(lib.arDate('2026-01-04T10:00:00Z').length > 3);
});

test('timeAgo بيوصف الوقت بالعربي', function () {
  var now = Date.parse('2026-12-25T12:00:00Z');
  assert.strictEqual(lib.timeAgo('2026-12-25T11:59:40Z', now), 'الآن');
  assert.strictEqual(lib.timeAgo('2026-12-25T11:59:00Z', now), 'من دقيقة');
  assert.strictEqual(lib.timeAgo('2026-12-25T11:58:00Z', now), 'من دقيقتين');
  assert.strictEqual(lib.timeAgo('2026-12-25T11:30:00Z', now), 'من ٣٠ دقيقة');
  assert.strictEqual(lib.timeAgo('2026-12-25T11:00:00Z', now), 'من ساعة');
  assert.strictEqual(lib.timeAgo('2026-12-25T10:00:00Z', now), 'من ساعتين');
  assert.strictEqual(lib.timeAgo('2026-12-25T07:00:00Z', now), 'من ٥ ساعات');
  assert.strictEqual(lib.timeAgo('2026-12-24T10:00:00Z', now), 'امبارح');
  assert.strictEqual(lib.timeAgo('2026-12-23T10:00:00Z', now), 'من يومين');
  assert.strictEqual(lib.timeAgo('2026-12-20T10:00:00Z', now), 'من ٥ أيام');
  assert.strictEqual(lib.timeAgo('2026-12-10T10:00:00Z', now), 'من ١٥ يوم');
  assert.ok(lib.timeAgo('2026-10-01T10:00:00Z', now).length > 3);
  assert.strictEqual(lib.timeAgo(''), '');
});

test('unitsText بيكتب عدد الأكياس بالعربي', function () {
  assert.strictEqual(lib.unitsText(1), 'كيس واحد');
  assert.strictEqual(lib.unitsText(2), 'كيسين');
  assert.strictEqual(lib.unitsText(3), '٣ أكياس');
  assert.strictEqual(lib.unitsText(10), '١٠ أكياس');
  assert.strictEqual(lib.unitsText(11), '١١ كيس');
  assert.strictEqual(lib.unitsText('4'), '٤ أكياس');
  assert.strictEqual(lib.unitsText(null), '٠ كيس');
});

test('todayISO بياخد تاريخ الجهاز المحلي مش UTC', function () {
  // ١٢:٣٠ بالليل بالتوقيت المحلي — التاريخ لازم يبقى النهاردة مش امبارح
  var lateNight = new Date(2026, 11, 27, 0, 30, 0);
  assert.strictEqual(lib.todayISO(lateNight), '2026-12-27');
  var earlyMorning = new Date(2026, 0, 5, 6, 0, 0);
  assert.strictEqual(lib.todayISO(earlyMorning), '2026-01-05');
});

test('arDate مابيزحلش اليوم في التاريخ بدون وقت', function () {
  var out = lib.arDate('2026-12-26');
  assert.ok(out.indexOf('٢٦') !== -1, 'اليوم لازم يفضل ٢٦ — طلع: ' + out);
  assert.ok(out.indexOf('٢٠٢٦') !== -1, 'السنة لازم تفضل ٢٠٢٦ — طلع: ' + out);
  assert.strictEqual(lib.arDate(''), '');
  assert.strictEqual(lib.arDate(null), '');
});

test('URG فيه التلات حالات', function () {
  assert.strictEqual(lib.URG.normal, 'عادي');
  assert.strictEqual(lib.URG.urgent, 'مستعجل');
  assert.strictEqual(lib.URG.critical, 'حالة حرجة');
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
