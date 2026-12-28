/* اختبارات الدوال الخالصة في lib.js — بتشتغل بـ: node tests/lib.test.js */
'use strict';

var assert = require('assert');
var lib = require('../lib.js');

var passed = 0;
var failed = 0;
/* بنشغّل التستات بالتتابع، وبنقبل تستات async (بترجع Promise) —
   عشان نقدر نختبر makeRpc من غير شبكة حقيقية بـ fetch مزيّف */
var queue = Promise.resolve();
function test(name, fn) {
  queue = queue.then(function () {
    return Promise.resolve().then(fn).then(function () {
      passed++;
      console.log('  ok  ' + name);
    }, function (e) {
      failed++;
      console.log('FAIL  ' + name + ' — ' + (e && e.message));
    });
  });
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
  assert.strictEqual(lib.phoneError(''), 'اكتب رقم الموبايل');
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
  /* الأرقام عربية-هندية — التست ده كان بيثبّت الشكل الغلط (5 و12 بالإنجليزي) */
  assert.strictEqual(lib.pledgeText(5), '٥ متبرعين سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(12), '١٢ متبرع سجلوا استعدادهم');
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

test('passProblem: الحالات', function () {
  assert.strictEqual(lib.passProblem('', 'abcdef', 'abcdef'), 'اكتب كلمة السر الحالية');
  assert.strictEqual(lib.passProblem('old123', 'abc', 'abc'), 'كلمة السر الجديدة لازم ٦ حروف أو أرقام على الأقل');
  assert.strictEqual(lib.passProblem('old123', 'old123', 'old123'), 'كلمة السر الجديدة لازم تكون مختلفة عن القديمة');
  assert.strictEqual(lib.passProblem('old123', 'new1234', 'new12345'), 'التأكيد مش مطابق لكلمة السر الجديدة');
  assert.strictEqual(lib.passProblem('old123', 'new1234', 'new1234'), '');
  assert.strictEqual(lib.PASS_MIN, 6);
});

test('canGiveTo: الجدول الطبي كامل', function () {
  /* O- بيقدر يتبرع لأي فصيلة، AB+ لأي حد بس AB+ */
  ['O-','O+','A-','A+','B-','B+','AB-','AB+'].forEach(function (t) {
    assert.strictEqual(lib.canGiveTo('O-', t), true, 'O- → ' + t);
    assert.strictEqual(lib.canGiveTo('AB+', t), t === 'AB+', 'AB+ → ' + t);
  });
  assert.strictEqual(lib.canGiveTo('O+', 'A+'), true);
  assert.strictEqual(lib.canGiveTo('O+', 'O-'), false);
  assert.strictEqual(lib.canGiveTo('A+', 'O+'), false);
  assert.strictEqual(lib.canGiveTo('A+', 'AB+'), true);
  assert.strictEqual(lib.canGiveTo('B-', 'AB-'), true);
  assert.strictEqual(lib.canGiveTo('AB-', 'A-'), false);
  /* حروف صغيرة أو مسافات أو قيم غريبة */
  assert.strictEqual(lib.canGiveTo('o+', 'ab+'), true);
  assert.strictEqual(lib.canGiveTo(' O+ ', 'A+'), false);
  assert.strictEqual(lib.canGiveTo('', 'A+'), false);
  assert.strictEqual(lib.canGiveTo(null, 'A+'), false);
  assert.strictEqual(lib.canGiveTo('O+', null), false);
});

test('pledgeText: أرقام عربية-هندية ولفظ مظبوط', function () {
  /* ٣ متبرعين كانت بتطلع «3 متبرعين» بأرقام إنجليزية */
  assert.strictEqual(lib.pledgeText(3), '٣ متبرعين سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(10), '١٠ متبرعين سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(11), '١١ متبرع سجلوا استعدادهم');
  assert.strictEqual(lib.pledgeText(1), 'متبرع واحد سجل استعداده');
  assert.strictEqual(lib.pledgeText(0), 'لسه محدش سجل');
  [3, 7, 12, 100].forEach(function (n) {
    assert.ok(!/[0-9]/.test(lib.pledgeText(n)), 'فيه رقم إنجليزي في: ' + lib.pledgeText(n));
  });
});

test('unitsText: أكياس بالعربي', function () {
  assert.strictEqual(lib.unitsText(1), 'كيس واحد');
  assert.strictEqual(lib.unitsText(2), 'كيسين');
  assert.strictEqual(lib.unitsText(3), '٣ أكياس');
  assert.strictEqual(lib.unitsText(11), '١١ كيس');
  assert.ok(!/[0-9]/.test(lib.unitsText(12)));
});

test('errBox: صندوق خطأ موحّد + escape', function () {
  /* كان نفس الماركب مكتوب بالإيد ٢٩ مرة في app.js — الدالة دي بقت المصدر الوحيد */
  assert.strictEqual(lib.errBox('اختار الفصيلة'),
    '<div class="err" role="alert">اختار الفصيلة</div>');
  assert.strictEqual(lib.errBox('a<b>&"\''),
    '<div class="err" role="alert">a&lt;b&gt;&amp;&quot;&#39;</div>');
  assert.strictEqual(lib.errBox(null), '<div class="err" role="alert"></div>');
  assert.strictEqual(lib.errBox(undefined), '<div class="err" role="alert"></div>');
});

test('errBox: لينك إضافي وتنسيق اختياري', function () {
  var extra = ' <a href="#/login">ادخل بحسابك</a>';
  assert.strictEqual(lib.errBox('الرقم ده متسجل قبل كده.', extra),
    '<div class="err" role="alert">الرقم ده متسجل قبل كده.' + extra + '</div>');
  assert.strictEqual(lib.errBox('النت فصل', '', 'margin-top:10px'),
    '<div class="err" role="alert" style="margin-top:10px">النت فصل</div>');
  /* النص بيتعمله escape دايمًا، الـextra HTML جاهز من الكود مش من المستخدم */
  assert.strictEqual(lib.errBox('<script>x</script>', '<b>ok</b>'),
    '<div class="err" role="alert">&lt;script&gt;x&lt;/script&gt;<b>ok</b></div>');
});

test('arDate: الصيغة القصيرة للجداول', function () {
  var short = lib.arDate('2026-12-27', true);
  var long = lib.arDate('2026-12-27');
  assert.ok(/٢٠٢٦/.test(short) && /٢٧/.test(short), short);
  assert.ok(short.indexOf('/') >= 0, 'المفروض صيغة ٢٧/١٢/٢٠٢٦: ' + short);
  assert.ok(long.indexOf('ديسمبر') >= 0, 'المفروض الشهر بالاسم: ' + long);
  assert.strictEqual(lib.arDate(null, true), '');
  assert.strictEqual(lib.arDate(''), '');
});

/* ---------- makeRpc: نفس النقل للتطبيق ولوحة الإدارة ---------- */
function fakeFetch(impl) { global.fetch = impl; }

test('makeRpc: بيرجع JSON عند النجاح', function () {
  fakeFetch(function (url) {
    assert.ok(url.indexOf('/rest/v1/rpc/bd_x') > 0, url);
    return Promise.resolve({ ok: true, text: function () { return Promise.resolve('{"ok":true,"n":2}'); } });
  });
  return lib.makeRpc('https://x.test', 'k')('bd_x', { a: 1 }).then(function (d) {
    assert.strictEqual(d.ok, true);
    assert.strictEqual(d.n, 2);
  });
});

test('makeRpc: بيرجع null لو الرد فاضي', function () {
  fakeFetch(function () { return Promise.resolve({ ok: true, text: function () { return Promise.resolve(''); } }); });
  return lib.makeRpc('https://x.test', 'k')('bd_x', {}).then(function (d) {
    assert.strictEqual(d, null);
  });
});

test('makeRpc: خطأ HTTP بيوصّل رسالة السيرفر زي ما هي', function () {
  fakeFetch(function () {
    return Promise.resolve({ ok: false, text: function () { return Promise.resolve('{"message":"الجلسة انتهت، ادخل تاني"}'); } });
  });
  return lib.makeRpc('https://x.test', 'k')('bd_x', {}).then(function () {
    throw new Error('كان المفروض يفشل');
  }, function (e) {
    assert.strictEqual(e.message, 'الجلسة انتهت، ادخل تاني');
  });
});

test('makeRpc: دالة مش موجودة (42883) برسالة عربية مفهومة', function () {
  fakeFetch(function () {
    return Promise.resolve({ ok: false, text: function () { return Promise.resolve('{"code":"42883","message":"Could not find the function"}'); } });
  });
  return lib.makeRpc('https://x.test', 'k')('bd_x', {}).then(function () {
    throw new Error('كان المفروض يفشل');
  }, function (e) {
    assert.strictEqual(e.message, 'الخدمة مش متاحة دلوقتي، جرب تاني');
  });
});

test('makeRpc: الشبكة فاصلة برسالة عربية', function () {
  fakeFetch(function () { return Promise.reject(new TypeError('Failed to fetch')); });
  return lib.makeRpc('https://x.test', 'k')('bd_x', {}).then(function () {
    throw new Error('كان المفروض يفشل');
  }, function (e) {
    assert.strictEqual(e.message, 'مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرب تاني.');
  });
});

test('makeRpc: المهلة بتخلص برسالة مفهومة', function () {
  fakeFetch(function () {
    var err = new Error('aborted'); err.name = 'AbortError';
    return Promise.reject(err);
  });
  return lib.makeRpc('https://x.test', 'k', 50)('bd_x', {}).then(function () {
    throw new Error('كان المفروض يفشل');
  }, function (e) {
    assert.strictEqual(e.message, 'السيرفر مش بيرد. اتأكد من النت وجرب تاني.');
  });
});

test('canGiveTo: المصفوفة الكاملة ٨×٨ (٦٤ حالة)', function () {
  /* الجدول القياسي لكريات الدم الحمراء. أي غلط هنا معناه توجيه متبرع لمريض
     مش متوافق — أخطر غلطة ممكنة في المنصة، فبتتأكد حالة بحالة */
  var OK = {
    'O-':  ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    'O+':  ['O+', 'A+', 'B+', 'AB+'],
    'A-':  ['A-', 'A+', 'AB-', 'AB+'],
    'A+':  ['A+', 'AB+'],
    'B-':  ['B-', 'B+', 'AB-', 'AB+'],
    'B+':  ['B+', 'AB+'],
    'AB-': ['AB-', 'AB+'],
    'AB+': ['AB+']
  };
  var all = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
  var n = 0;
  all.forEach(function (donor) {
    all.forEach(function (recipient) {
      assert.strictEqual(lib.canGiveTo(donor, recipient), OK[donor].indexOf(recipient) >= 0,
        'متبرع ' + donor + ' → مريض ' + recipient);
      n++;
    });
  });
  assert.strictEqual(n, 64, 'لازم نكون فحصنا كل الحالات');
});

test('arCount: صيغ الجمع العربية', function () {
  assert.strictEqual(lib.arCount(1, 'يوم', 'يومين', '%n أيام', '%n يوم'), 'يوم');
  assert.strictEqual(lib.arCount(2, 'يوم', 'يومين', '%n أيام', '%n يوم'), 'يومين');
  assert.strictEqual(lib.arCount(3, 'يوم', 'يومين', '%n أيام', '%n يوم'), '٣ أيام');
  assert.strictEqual(lib.arCount(10, 'يوم', 'يومين', '%n أيام', '%n يوم'), '١٠ أيام');
  assert.strictEqual(lib.arCount(11, 'يوم', 'يومين', '%n أيام', '%n يوم'), '١١ يوم');
  assert.strictEqual(lib.arCount(100, 'يوم', 'يومين', '%n أيام', '%n يوم'), '١٠٠ يوم');
});

test('mergeById: مفيش تكرار لما صفحة جديدة ترجع سطر معروض', function () {
  var p1 = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  /* طلب جديد اتنشر فوق، فالصفحة التانية رجّعت 'c' تاني */
  var p2 = [{ id: 'c' }, { id: 'd' }, { id: 'e' }];
  var m = lib.mergeById(p1, p2);
  assert.deepStrictEqual(m.map(function (x) { return x.id; }), ['a', 'b', 'c', 'd', 'e']);
});

test('mergeById: بيحافظ على الترتيب الأصلي', function () {
  var m = lib.mergeById([{ id: 2 }, { id: 1 }], [{ id: 3 }, { id: 1 }]);
  assert.deepStrictEqual(m.map(function (x) { return x.id; }), [2, 1, 3]);
});

test('mergeById: صفحة فاضية أو null مبتكسرش', function () {
  assert.strictEqual(lib.mergeById([{ id: 'a' }], []).length, 1);
  assert.strictEqual(lib.mergeById(null, [{ id: 'a' }]).length, 1);
  assert.strictEqual(lib.mergeById([], []).length, 0);
  assert.strictEqual(lib.mergeById(undefined, undefined).length, 0);
});

test('mergeById: السطر اللي مالوش id مبيتشالش', function () {
  var m = lib.mergeById([{ id: 'a' }], [{ nope: 1 }, { nope: 1 }]);
  assert.strictEqual(m.length, 3);
});

test('mergeById: مبيغيّرش الأوبجكت الأصلي', function () {
  var p1 = [{ id: 'a' }];
  lib.mergeById(p1, [{ id: 'b' }]);
  assert.strictEqual(p1.length, 1);
});

test('blockedTitle/blockedText: سبب المنع من السيرفر بيطلع برسالة صح', function () {
  assert.strictEqual(lib.blockedTitle({ blocked_reason: 'age', age: 71 }), 'السن خارج نطاق التبرع');
  assert.strictEqual(lib.blockedTitle({ blocked_reason: 'weight', weight: 48 }), 'الوزن أقل من الحد');
  assert.strictEqual(lib.blockedTitle({ blocked_reason: 'wait', days_left: 12 }), 'لسه فاضل ١٢ يوم');
  assert.ok(lib.blockedText({ blocked_reason: 'age', age: 71 }).indexOf('٧١') !== -1);
  assert.ok(lib.blockedText({ blocked_reason: 'weight' }).indexOf('٥٠ كيلو') !== -1);
  assert.ok(lib.blockedText({ blocked_reason: 'wait', days_left: 12 }).indexOf('١٢') !== -1);
  assert.ok(lib.blockedText({ blocked_reason: 'age', age: 17 }).indexOf('١٨') !== -1);
});

test('blockedTitle/blockedText: مدخلات ناقصة مبتكسرش', function () {
  assert.strictEqual(lib.blockedTitle(null), '');
  assert.strictEqual(lib.blockedText(null), '');
  assert.strictEqual(lib.blockedTitle({}), 'لسه فاضل ٠ يوم');
});

test('compatWarn: الفصيلة المتوافقة مبتحذّرش', function () {
  assert.strictEqual(lib.compatWarn('O-', 'O-'), '');
  assert.strictEqual(lib.compatWarn('O-', 'A+'), '');
  assert.strictEqual(lib.compatWarn('O+', 'A+'), '');
});

test('compatWarn: الفصيلة الغلط بتحذّر وبتذكر الفصيلتين', function () {
  var w = lib.compatWarn('A+', 'O-');
  assert.ok(w.indexOf('A+') !== -1 && w.indexOf('O-') !== -1, w);
  assert.ok(lib.compatWarn('AB+', 'B-').length > 0);
  assert.strictEqual(lib.compatWarn('', 'O-'), '');
  assert.strictEqual(lib.compatWarn('A+', ''), '');
});

test('compatPhones: بيرجّع أرقام المتوافقين بس', function () {
  var list = [
    { phone: '01000000001', blood_type: 'O-' },
    { phone: '01000000002', blood_type: 'A+' },
    { phone: '01000000003', blood_type: 'O-' }
  ];
  assert.deepStrictEqual(lib.compatPhones(list, 'O-'), ['01000000001', '01000000003']);
});

test('compatPhones: بيستثني اللي رقمه اتشال والملغي', function () {
  var list = [
    { phone: '01000000001', blood_type: 'O-', scrubbed: true },
    { phone: null, blood_type: 'O-' },
    { phone: '01000000003', blood_type: 'O-' }
  ];
  assert.deepStrictEqual(lib.compatPhones(list, 'O-'), ['01000000003']);
});

test('compatPhones: الفصيلة المجهولة بتتحسب (مش بنستبعدها بالغلط)', function () {
  assert.deepStrictEqual(lib.compatPhones([{ phone: '01000000009' }], 'O-'), ['01000000009']);
});

test('compatPhones: مدخلات فاضية مبتكسرش', function () {
  assert.deepStrictEqual(lib.compatPhones(null, 'O-'), []);
  assert.deepStrictEqual(lib.compatPhones([], 'O-'), []);
  assert.deepStrictEqual(lib.compatPhones([{ phone: '01000000001', blood_type: 'A+' }], ''), ['01000000001']);
});

test('blockedText: بيقول تاريخ التبرع الجاي لما يكون متاح', function () {
  var t = lib.blockedText({ blocked_reason: 'wait', days_left: 12, next_donation: '2027-03-27' });
  assert.ok(t.indexOf('١٢') !== -1, t);
  assert.ok(t.indexOf('تقدر تتبرع يوم') !== -1, t);
  assert.ok(t.indexOf('مارس') !== -1, t);
  var t2 = lib.blockedText({ blocked_reason: 'wait', days_left: 12 });
  assert.ok(t2.indexOf('تقدر تتبرع يوم') === -1, t2);
});

test('requestShareText: نص المشاركة فيه كل المهم', function () {
  var t = lib.requestShareText({ blood_type: 'O-', hospital_name: 'مستشفى أ', governorate: 'أسيوط',
    area: 'الوليدية', units: 2, note: 'الحالة حرجة' }, 'https://x/y');
  assert.ok(t.indexOf('O-') !== -1 && t.indexOf('مستشفى أ') !== -1, t);
  assert.ok(t.indexOf('أسيوط') !== -1 && t.indexOf('الوليدية') !== -1, t);
  assert.ok(t.indexOf('كيسين') !== -1, t);
  assert.ok(t.indexOf('الحالة حرجة') !== -1, t);
  assert.ok(t.indexOf('https://x/y') !== -1, t);
});

test('requestShareText: من غير منطقة أو ملاحظات مبيسيبش فراغات', function () {
  var t = lib.requestShareText({ blood_type: 'A+', hospital_name: 'مستشفى ب', governorate: 'الجيزة', units: 1 }, 'u');
  assert.ok(t.indexOf('()') === -1, t);
  assert.strictEqual(lib.requestShareText(null, 'u'), '');
});

test('govOptions: بيبني كل المحافظات وبيعلّم المختار', function () {
  var h = lib.govOptions('أسيوط');
  assert.strictEqual(lib.GOVS.length, 27);
  assert.ok(h.indexOf('<option value="أسيوط" selected>أسيوط</option>') !== -1, h.slice(0, 120));
  assert.ok(h.indexOf('اختار المحافظة') !== -1);
  assert.strictEqual((h.match(/<option/g) || []).length, 28);   /* ٢٧ محافظة + خيار فاضي */
});

test('govOptions: عنوان الخيار الفاضي بيتغير للفلتر', function () {
  var h = lib.govOptions('', 'كل المحافظات');
  assert.ok(h.indexOf('كل المحافظات') !== -1 && h.indexOf('اختار المحافظة') === -1);
  assert.ok(h.indexOf(' selected>') === -1, 'مفيش حاجة متعلمة لما مفيش اختيار');
});

test('govOptions: بيهرب أي محافظة فيها رموز HTML', function () {
  lib.GOVS.push('A&B');
  var h = lib.govOptions('A&B');
  assert.ok(h.indexOf('A&amp;B') !== -1 && h.indexOf('value="A&B"') === -1, h.slice(-120));
  lib.GOVS.pop();
});

test('excludeIds: بيشيل المعروض قبل كده وبيسيب اللي مالوش id', function () {
  var out = lib.excludeIds([{ id: 'a' }, { id: 'b' }, { name: 'بدون id' }], { a: 1 });
  assert.deepStrictEqual(out.map(function (x) { return x.id || x.name; }), ['b', 'بدون id']);
});

test('excludeIds: بيستحمل قايمة فاضية أو null', function () {
  assert.deepStrictEqual(lib.excludeIds(null, { a: 1 }), []);
  assert.deepStrictEqual(lib.excludeIds([{ id: 'x' }], null).length, 1);
});

test('compatPhones: الأرقام الممسوحة مش بتدخل في النسخ', function () {
  var list = [
    { phone: '01000000001', blood_type: 'O-' },
    { phone: null, blood_type: 'O-', scrubbed: true },
    { phone: 'scrubbed:abc', blood_type: 'O-', scrubbed: true },
    { phone: '01000000002', blood_type: 'A+' }
  ];
  assert.deepStrictEqual(lib.compatPhones(list, 'O-'), ['01000000001']);
});

test('makeRpc: أخطاء الـHTTP مابتوصّلش نص إنجليزي داخلي للمستخدم', async function () {
  /* أي خطأ من طبقة الـAPI (400/500) بيرجع نص Postgres إنجليزي — المستخدم
     لازم يشوف رسالة عربية، وأي خطأ عربي من دوالنا يفضل زي ما هو. */
  var cases = [
    { status: 400, body: { code: '22P02', message: 'invalid input syntax for type integer: "x"' }, want: 'حصلت مشكلة مؤقتة' },
    { status: 500, body: { code: 'XX000', message: 'internal error' }, want: 'حصلت مشكلة مؤقتة' },
    { status: 404, body: { code: '42883', message: 'function does not exist' }, want: 'الخدمة مش متاحة' },
    { status: 429, body: { message: 'Too Many Requests' }, want: 'محاولات كتير' },
    { status: 400, body: { error: 'الجلسة انتهت، ادخل تاني' }, want: 'الجلسة انتهت' }
  ];
  for (var i = 0; i < cases.length; i++) {
    var cc = cases[i];
    var fake = function () {
      return Promise.resolve({
        ok: false, status: cc.status,
        text: function () { return Promise.resolve(JSON.stringify(cc.body)); }
      });
    };
    var rpc = lib.makeRpc('https://x.example', 'k');
    var err = null;
    var saved = global.fetch;
    global.fetch = fake;
    try { await rpc('bd_test', {}); } catch (e) { err = e; }
    global.fetch = saved;
    assert.ok(err, 'المفروض يرمي خطأ');
    assert.ok(String(err.message).indexOf(cc.want) !== -1, 'الحالة ' + cc.status + ': ' + err.message);
    assert.ok(!/[A-Za-z]{4,}/.test(err.message), 'فيه نص إنجليزي: ' + err.message);
  }
});

test('countLabel: المثنى من غير رقم قبله', function () {
  /* «٢ طلبين مفتوحين» غلط — المثنى بيقول اتنين لوحده */
  assert.strictEqual(lib.countLabel(2, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح'), 'طلبين مفتوحين');
  assert.strictEqual(lib.countLabel(1, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح'), '١ طلب مفتوح');
  assert.strictEqual(lib.countLabel(3, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح'), '٣ طلبات مفتوحة');
  assert.strictEqual(lib.countLabel(11, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح'), '١١ طلب مفتوح');
  assert.strictEqual(lib.countLabel(0, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح'), '٠ طلب مفتوح');
  assert.strictEqual(lib.countLabel(null, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح'), '٠ طلب مفتوح');
});

test('arDays: يوم واحد / يومين / ٣ أيام / ١٢ يوم', function () {
  assert.strictEqual(lib.arDays(1), 'يوم واحد');
  assert.strictEqual(lib.arDays(2), 'يومين');
  assert.strictEqual(lib.arDays(5), '٥ أيام');
  assert.strictEqual(lib.arDays(90), '٩٠ يوم');
  assert.strictEqual(lib.arDays(0), '٠ يوم');
});

test('agoText: المثنى في الوقت النسبي', function () {
  assert.strictEqual(lib.agoText(1), 'من دقيقة');
  assert.strictEqual(lib.agoText(2), 'من دقيقتين');
  assert.strictEqual(lib.agoText(15), 'من ١٥ دقيقة');
  assert.strictEqual(lib.agoText(120), 'من ساعتين');
  assert.strictEqual(lib.agoText(300), 'من ٥ ساعات');
  assert.strictEqual(lib.agoText(2880), 'من يومين');
  assert.strictEqual(lib.agoText(0), 'الآن');
  assert.strictEqual(lib.agoText(60 * 24 * 40), '');   /* شهر+ → التاريخ بدل «من كام يوم» */
});

test('blockedTitle: المثنى في الأيام', function () {
  assert.strictEqual(lib.blockedTitle({ blocked_reason: 'wait', days_left: 2 }), 'لسه فاضل يومين');
  assert.strictEqual(lib.blockedTitle({ blocked_reason: 'wait', days_left: 1 }), 'لسه فاضل يوم واحد');
  assert.strictEqual(lib.blockedTitle({ blocked_reason: 'weight' }), 'الوزن أقل من الحد');
});

test('makeRpc: مدة انتظار مخصّصة لكل نداء (القراءة تخلص بسرعة)', async function () {
  var calls = [];
  var realFetch = global.fetch;
  global.fetch = function (url, opts) {
    calls.push(opts);
    return new Promise(function (_, reject) {
      if (opts.signal) opts.signal.addEventListener('abort', function () {
        var e = new Error('aborted'); e.name = 'AbortError'; reject(e);
      });
    });
  };
  try {
    var rpc = lib.makeRpc('https://x.test', 'k', 45000);
    var t0 = Date.now();
    var msg = '';
    /* حارس: لو المدة المخصّصة اتلغت، التست يفشل بسرعة بدل ما يعلّق التنفيذ */
    var guard = new Promise(function (r) { setTimeout(function () { r('__hang__'); }, 3000); });
    var call = rpc('bd_public_requests', {}, 80).then(function () { return '__ok__'; }, function (e) { return e.message; });
    var out = await Promise.race([call, guard]);
    msg = out === '__hang__' ? 'النداء ما اتلغاش (مفيش مدة مخصّصة)' : out;
    var took = Date.now() - t0;
    assert.ok(msg.indexOf('السيرفر مش بيرد') !== -1, 'لازم رسالة «السيرفر مش بيرد»: ' + msg);
    assert.ok(took < 2000, 'لازم تخلص بسرعة مش تستنى ٤٥ ثانية: ' + took + 'ms');
    assert.ok(calls.length === 1, 'كل نداء بيعمل طلب واحد');
    /* نداء من غير مدة مخصّصة بيسيب الافتراضي (مش هيخلص هنا) */
    var p2 = rpc('bd_pledge', {}, 0).catch(function () {});
    await new Promise(function (r) { setTimeout(r, 100); });
    assert.ok(calls.length === 2, 'النداء التاني كمان بيتبعت');
    void p2;
  } finally {
    global.fetch = realFetch;
  }
});

queue.then(function () {
  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
});
