/* ================= دم — دوال خالصة (من غير DOM) =================
   بتتحمّل قبل app.js، وبتشتغل كمان في Node عشان الاختبارات:
   module.exports = require('./lib.js') */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DamLib = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* التسميات المشتركة بين التطبيق ولوحة الإدارة — كانت مكتوبة نسختين، ونسخة
     الإدارة كانت بتقول «حرج» بدل «حالة حرجة» و«مركز» بدل «مركز تجميع» (جولة ٢٣٨) */
  var URG = { normal: 'عادي', urgent: 'مستعجل', critical: 'حالة حرجة' };
  var STATUS = { open: 'مفتوح', fulfilled: 'اتغطى', closed: 'مقفول' };
  var KIND = { hospital: 'مستشفى', bloodbank: 'بنك دم', center: 'مركز تجميع' };

  /* محافظات مصر — كانت مكتوبة في app.js والقايمة بتتبني بنفس الكود في مكانين
     (اختيار المحافظة في التسجيل/الفلتر)، فأي تعديل كان لازم يتكرر. */
  var GOVS = ['أسيوط','القاهرة','الجيزة','الإسكندرية','الدقهلية','الشرقية','القليوبية','كفر الشيخ',
    'الغربية','المنوفية','البحيرة','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء',
    'الفيوم','بني سويف','المنيا','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح'];

  /* خيارات <select> للمحافظات. emptyLabel بتفرق بين «اختار المحافظة» (فورم)
     و«كل المحافظات» (فلتر). */
  function govOptions(selected, emptyLabel) {
    return '<option value="">' + esc(emptyLabel || 'اختار المحافظة') + '</option>' +
      GOVS.map(function (g) {
        return '<option value="' + esc(g) + '"' + (selected === g ? ' selected' : '') + '>' + esc(g) + '</option>';
      }).join('');
  }

  /* بيرجّع السطور اللي id-ها مش موجود في مجموعة معروضة قبل كده.
     نفس مشكلة mergeById بس على مصدر id جاهز (مفاتيح اتلمّت من الشاشة). */
  function excludeIds(list, seen) {
    var s = seen || {};
    return (list || []).filter(function (it) { return !(it && it.id != null && s[it.id]); });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* نداء RPC لسوبابيز — كان مكرر في app.js و admin.js بنسختين مختلفتين
     (التطبيق كان فيه سقف انتظار ومعالجة أخطاء أحسن، واللوحة لأ).
     دلوقتي نسخة واحدة: سقف ٤٥ ثانية، ورسائل عربية واضحة. */
  function makeRpc(url, key, timeoutMs) {
    /* timeoutMsOverride: كل نداء ممكن يحدد مدة انتظار أقل. القراءة (قوايم/طلب/إشعارات)
       مش محتاجة ٤٥ ثانية — على نت ضعيف المستخدم بيقعد قدام سبينر طويل بلا داعي،
       والكتابة (تسجيل/نشر) بتسيب المدة كاملة عشان ما نكررش العملية بالغلط. */
    return function (fn, args, timeoutMsOverride) {
      var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var wait = timeoutMsOverride || timeoutMs || 45000;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, wait) : null;
      var opts = {
        method: 'POST',
        headers: { 'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify(args || {})
      };
      if (ctrl) opts.signal = ctrl.signal;
      return fetch(url + '/rest/v1/rpc/' + fn, opts).then(function (res) {
        if (timer) clearTimeout(timer);
        return res.text().then(function (txt) {
          var data = null;
          try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
          if (!res.ok) {
            /* أخطاء الـHTTP بتيجي من طبقة الـAPI/قاعدة البيانات بنص إنجليزي داخلي
               (زي «invalid input syntax for type integer»). المستخدم مش محتاج
               يشوف ده — بنعرض رسالة عربية واضحة، وبنحتفظ بالعربي اللي بيجي من
               دوالنا نفسها لو كان موجود. */
            var raw = data && (data.error || data.message || data.hint);
            var msg = 'حصلت مشكلة مؤقتة، جرب تاني';
            if (data && data.code === '42883') msg = 'الخدمة مش متاحة دلوقتي، جرب تاني';
            else if (res.status === 429 || (data && String(data.code) === '429')) msg = 'محاولات كتير، استنى شوية وجرب تاني';
            else if (raw && /[\u0600-\u06FF]/.test(String(raw))) msg = String(raw);
            throw new Error(msg);
          }
          return data;
        });
      }, function (e) {
        if (timer) clearTimeout(timer);
        if (e && e.name === 'AbortError') throw new Error('السيرفر مش بيرد. اتأكد من النت وجرب تاني.');
        throw new Error('مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرب تاني.');
      });
    };
  }

  /* صندوق رسالة خطأ موحّد — كان نفس الماركب مكتوب بالإيد ٢٩ مرة في app.js
     msg: النص (بيتعمل له escape دايمًا) · extra: HTML جاهز بيتحط بعد النص (زي لينك «ادخل بحسابك»)
     style: تنسيق إضافي اختياري */
  function errBox(msg, extra, style) {
    return '<div class="err" role="alert"' + (style ? ' style="' + style + '"' : '') + '>' +
      esc(msg) + (extra || '') + '</div>';
  }

  /* العكس: أرقام عربي-هندية -> إنجليزي، عشان لو المستخدم كتب «٤» بنفسه */
  function toLatin(v) {
    return String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return String(AR_DIGITS.indexOf(d)); });
  }

  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }

  /* أرقام عربية-هندية: كل الأرقام اللي بتتعرض للمستخدم بتبقى ٠١٢٣٤٥٦٧٨٩ */
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function arNum(v) {
    return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(+d); });
  }

  /* أرقام عربية + مسافات وشرطات، وتوحيد 0020 / +20 لصيغة 0 */
  function cleanPhone(raw) {
    var s = String(raw == null ? '' : raw).replace(/[\s\-().\u0660-\u0669]/g, function (c) {
      var ar = '٠١٢٣٤٥٦٧٨٩';
      var i = ar.indexOf(c);
      return i >= 0 ? String(i) : '';
    });
    if (/^\+?0020/.test(s)) s = '0' + s.replace(/^\+?0020/, '');
    else if (/^\+?20/.test(s)) s = '0' + s.replace(/^\+?20/, '');
    return s.replace(/[^\d]/g, '');
  }

  function normPhone(raw) { return cleanPhone(raw); }
  function validMobile(raw) { return /^01[0125]\d{8}$/.test(cleanPhone(raw)); }
  function validLandline(raw) { return /^0[2-9]\d{7,8}$/.test(cleanPhone(raw)); }
  function validAnyPhone(raw) { return validMobile(raw) || validLandline(raw); }

  function phoneError(raw) {
    var d = cleanPhone(raw);
    if (!d) return 'اكتب رقم الموبايل';
    if (/^01/.test(d)) return 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015';
    if (/^0/.test(d)) return 'الرقم الأرضي لازم يبقى 0 + كود المحافظة + الرقم (٩ أو ١٠ أرقام)';
    return 'اكتب الرقم بالشكل ده: 010xxxxxxxx أو 0xx xxxxxxx';
  }

  /* مين يقدر يتبرع لمين — نفس الجدول الطبي اللي في الداتابيز (bd_can_give_to).
     بنستخدمه في الواجهة عشان المتبرع يشوف الطلبات اللي يقدر يساعد فيها فعلاً. */
  var GIVE = {
    'O-':  ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    'O+':  ['O+', 'A+', 'B+', 'AB+'],
    'A-':  ['A-', 'A+', 'AB-', 'AB+'],
    'A+':  ['A+', 'AB+'],
    'B-':  ['B-', 'B+', 'AB-', 'AB+'],
    'B+':  ['B+', 'AB+'],
    'AB-': ['AB-', 'AB+'],
    'AB+': ['AB+']
  };
  function canGiveTo(donorType, recipientType) {
    var list = GIVE[String(donorType || '').toUpperCase()];
    if (!list) return false;
    return list.indexOf(String(recipientType || '').toUpperCase()) !== -1;
  }

  function prettyPhone(raw) {
    var d = normPhone(raw);
    if (d.length === 11) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + ' ' + d.slice(3, 7) + ' ' + d.slice(7);
    if (d.length === 9) return d.slice(0, 2) + ' ' + d.slice(2, 6) + ' ' + d.slice(6);
    return raw || '';
  }

  function arDate(iso, short) {
    if (!iso) return '';
    /* تاريخ بدون وقت (YYYY-MM-DD) بنقراه بالتوقيت المحلي، عشان ما يتزحلش يوم
       لو جهاز المستخدم في توقيت غرب UTC */
    var m0 = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    var d = m0 ? new Date(+m0[1], +m0[2] - 1, +m0[3]) : new Date(iso);
    if (isNaN(d)) return '';
    try {
      return d.toLocaleDateString('ar-EG', short
        ? { day: '2-digit', month: '2-digit', year: 'numeric' }   /* جداول الإدارة: ٢٧/١٢/٢٠٢٦ */
        : { day: 'numeric', month: 'long', year: 'numeric' });
    }
    catch (e) { return d.toISOString().slice(0, 10); }
  }

  /* صيغة العدد بالعربي: واحد / اتنين / من ٣ لـ ١٠ / ١١ واكتر */
  function arCount(n, one, two, few, many) {
    if (n === 1) return one;
    if (n === 2) return two;
    if (n >= 3 && n <= 10) return few.replace('%n', arNum(n));
    return many.replace('%n', arNum(n));
  }

  /* العدد + الاسم بصيغة عربية سليمة.
     المثنى بيقول «اتنين» لوحده، فكتابة الرقم قبله غلط: «٢ طلبين مفتوحين» ✗
     و«طلبين مفتوحين» ✓. من ٣ لـ ١٠ بنكتب الرقم + جمع، و١١+ بنكتب الرقم + مفرد. */
  function countLabel(n, one, two, few, many) {
    n = parseInt(n, 10) || 0;
    if (n === 2) return two;
    return arNum(n) + ' ' + arCount(n, one, two, few, many);
  }
  /* عدد الأيام: «يوم واحد» / «يومين» / «٣ أيام» / «١٢ يوم» */
  function arDays(n) {
    n = parseInt(n, 10) || 0;
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومين';
    if (n >= 3 && n <= 10) return arNum(n) + ' أيام';
    return arNum(n) + ' يوم';
  }

  /* «بقاله قد إيه» بالدقايق: نفس الصيغة اللي التطبيق ولوحة الإدارة بيستخدموها.
     بترجع '' لو الفرق شهر أو أكتر (ساعتها التاريخ نفسه أوضح). */
  function agoText(mins) {
    var m = Math.max(0, Math.round(mins || 0));
    if (m < 1) return 'الآن';
    if (m < 60) return 'من ' + arCount(m, 'دقيقة', 'دقيقتين', '%n دقايق', '%n دقيقة');
    var h = Math.floor(m / 60);
    if (h < 24) return 'من ' + arCount(h, 'ساعة', 'ساعتين', '%n ساعات', '%n ساعة');
    var d = Math.floor(h / 24);
    if (d === 1) return 'امبارح';
    if (d < 30) return 'من ' + arCount(d, 'يوم', 'يومين', '%n أيام', '%n يوم');
    return '';
  }

  function timeAgo(iso, nowMs) {
    var t = new Date(iso).getTime();
    if (!t) return '';
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var rel = agoText(Math.floor((now - t) / 60000));
    return rel || arDate(iso);
  }

  /* تاريخ اليوم بالتوقيت المحلي للجهاز، مش UTC:
     toISOString بترجع تاريخ UTC، وفي مصر (UTC+2/+3) بين ١٢ بالليل و٢ الصبح
     كانت بترجع «امبارح» فخانة «آخر تبرع» كانت بتمنع اختيار تاريخ النهاردة. */
  function todayISO(date) {
    var d = date || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }

  function pledgeText(n) {
    n = n || 0;
    if (n === 0) return 'لسه محدش سجل';
    if (n === 1) return 'متبرع واحد سجل استعداده';
    if (n === 2) return 'متبرعين سجلوا استعدادهم';
    /* الأرقام عربية-هندية زي باقي التطبيق (كانت بتطلع ٣ بالإنجليزي: 3 متبرعين) */
    if (n <= 10) return arNum(n) + ' متبرعين سجلوا استعدادهم';
    return arNum(n) + ' متبرع سجلوا استعدادهم';
  }

  /* عدد الأكياس بالعربي: كيس واحد / كيسين / ٣ أكياس / ١٢ كيس */
  function unitsText(n) {
    n = parseInt(n, 10) || 0;
    if (n === 1) return 'كيس واحد';
    if (n === 2) return 'كيسين';
    if (n >= 3 && n <= 10) return arNum(n) + ' أكياس';
    return arNum(n) + ' كيس';
  }

  /* فحص كلمة السر الجديدة قبل ما تتبعت للسيرفر.
     بيرجع رسالة الخطأ بالعربي، أو '' لو كله تمام. */
  var PASS_MIN = 6;
  function passProblem(oldPass, newPass, confirmPass) {
    if (!String(oldPass || '')) return 'اكتب كلمة السر الحالية';
    if (String(newPass || '').length < PASS_MIN) return 'كلمة السر الجديدة لازم ٦ حروف أو أرقام على الأقل';
    if (String(newPass) === String(oldPass)) return 'كلمة السر الجديدة لازم تكون مختلفة عن القديمة';
    if (String(newPass) !== String(confirmPass || '')) return 'التأكيد مش مطابق لكلمة السر الجديدة';
    return '';
  }

  /* ليه المتبرع مش قادر يسجل استعداد دلوقتي — السبب بييجي من السيرفر في blocked_reason
     (age / weight / wait). قبل كده كانت الرسالة مكتوبة ٩٠ يوم بس، فالمتبرع اللي بره
     السن كان بيدوس زرار وياخد خطأ من غير ما يعرف السبب. */
  function blockedTitle(me) {
    if (!me) return '';
    if (me.blocked_reason === 'age') return 'السن خارج نطاق التبرع';
    if (me.blocked_reason === 'weight') return 'الوزن أقل من الحد';
    return 'لسه فاضل ' + arDays(me.days_left || 0);
  }
  function blockedText(me) {
    if (!me) return '';
    if (me.blocked_reason === 'age') {
      return 'القاعدة الطبية: التبرع من ١٨ لـ ٦٥ سنة، وسنك المسجل ' + arNum(me.age) +
        ' سنة. لو سنة الميلاد فيها غلط، عدّلها من «حسابي».';
    }
    if (me.blocked_reason === 'weight') {
      return 'القاعدة الطبية: لازم وزنك ٥٠ كيلو أو أكتر. حدّث وزنك من «حسابي» لو اتغير.';
    }
    var t = 'لسه فاضل ' + arDays(me.days_left || 0) + ' على ما يحق لك تتبرع تاني. القاعدة الطبية: ٣ شهور بين كل تبرعين.';
    /* التاريخ نفسه أوضح من رقم مجرد: المتبرع يعرف يخطط لليوم اللي يقدر فيه */
    if (me.next_donation) t += ' تقدر تتبرع يوم ' + arDate(me.next_donation) + '.';
    return t;
  }

  /* نص مشاركة الطلب على واتساب — كان مكتوب جوّه صفحة الطلب، ودلوقتي بيتستخدم
     كمان في زرار المشاركة على كارت الطلب في لوحة المستشفى. */
  function requestShareText(r, url) {
    if (!r) return '';
    /* جولة ٣٠٠: الرسالة المتفورورد على واتساب مكانت بتقول الطلب مستعجل ولا حالة حرجة —
       اللي بيقرا الرسالة برة التطبيق مش شايف درجة الاستعجال، وده أهم سطر فيها. */
    var urg = r.urgency === 'critical' ? ' — حالة حرجة' : (r.urgency === 'urgent' ? ' — مستعجل' : '');
    return 'طلب دم ' + (r.blood_type || '') + ' — ' + (r.hospital_name || '') + '، ' + (r.governorate || '') +
      (r.area ? ' (' + r.area + ')' : '') + '\nمحتاجين ' + unitsText(r.units) + urg +
      (r.note ? '\n' + r.note : '') + '\n' + (url || '');
  }

  /* أرقام المتبرعين اللي فصيلتهم تنفع فعلًا للطلب — للزرار اللي بينسخهم مرة واحدة
     عشان المستشفى تعمل رسالة واتساب جماعية بدل ما تنسخ رقم رقم.
     بنستثني: الملغي (مفيش رقم)، اللي رقمه اتشال بعد ٣٠ يوم، والفصيلة اللي مش متوافقة. */
  function compatPhones(list, reqType) {
    var out = [];
    (list || []).forEach(function (p) {
      if (!p || p.scrubbed || !p.phone) return;
      if (p.blood_type && reqType && !canGiveTo(p.blood_type, reqType)) return;
      out.push(String(p.phone));
    });
    return out;
  }

  /* تحذير اختلاف الفصيلة: المنصة كلها مبنية على المطابقة، وقايمة الطلبات بتقول
     «تقدر تساعد» للمتوافق بس. صفحة الطلب كانت بتدعي أي متبرع يسجل استعداد حتى لو
     فصيلته مش متوافقة، فالمستشفى كانت بتاخد أسماء مش هتنفعها. مش بنمنع — بنوضّح. */
  function compatWarn(donorType, reqType) {
    if (!donorType || !reqType) return '';
    if (canGiveTo(donorType, reqType)) return '';
    return 'فصيلتك ' + donorType + ' مش متوافقة مع الطلب ده (' + reqType + '). المستشفى محتاجة ' + reqType +
      ' — سجّل استعدادك بس لو انت متأكد، أو ابعت اللينك لحد فصيلته مناسبة.';
  }

  /* دمج صفحة جديدة مع اللي معروض، من غير تكرار.
     ليه: الصفحات بتتجاب بالـoffset، فلو حاجة جديدة اتضافت فوق بين ما الصفحة
     الأولى اتحمّلت والتانية اتطلبت، الصفحة اللي بعدها بترجع سطر معروض قبل كده.
     الاختبار: اتضاف طلب «حرج» جديد والنتيجة كانت كارت مكرر في القايمة.
     بيشيل المكرر بالـid، والسطر اللي مالوش id بيفضل زي ما هو. */
  function mergeById(existing, incoming) {
    var seen = {}, out = [];
    (existing || []).forEach(function (it) {
      var id = it && it.id;
      if (id != null) seen[id] = 1;
      out.push(it);
    });
    (incoming || []).forEach(function (it) {
      var id = it && it.id;
      if (id != null) {
        if (seen[id]) return;
        seen[id] = 1;
      }
      out.push(it);
    });
    return out;
  }

  function waLink(phone, text) {
    var p = normPhone(phone);
    if (p.indexOf('0') === 0) p = '20' + p.slice(1);
    return 'https://wa.me/' + p + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  return {
    URG: URG,
    STATUS: STATUS,
    KIND: KIND,
    esc: esc,
    errBox: errBox,
    makeRpc: makeRpc,
    digits: digits,
    cleanPhone: cleanPhone,
    normPhone: normPhone,
    canGiveTo: canGiveTo,
    validMobile: validMobile,
    validLandline: validLandline,
    validAnyPhone: validAnyPhone,
    phoneError: phoneError,
    prettyPhone: prettyPhone,
    arDate: arDate,
    timeAgo: timeAgo,
    todayISO: todayISO,
    pledgeText: pledgeText,
    unitsText: unitsText,
    arCount: arCount,
    countLabel: countLabel,
    agoText: agoText,
    arDays: arDays,
    mergeById: mergeById,
    excludeIds: excludeIds,
    GOVS: GOVS,
    govOptions: govOptions,
    blockedTitle: blockedTitle,
    compatWarn: compatWarn,
    compatPhones: compatPhones,
    requestShareText: requestShareText,
    blockedText: blockedText,
    waLink: waLink,
    PASS_MIN: PASS_MIN,
    passProblem: passProblem,
    arNum: arNum,
    toLatin: toLatin
  };
}));
