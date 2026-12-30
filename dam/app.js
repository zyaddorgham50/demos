/* ================= دم — التطبيق (نسخة السيرفر) ================= */
(function () {
  'use strict';

  var SB_URL = 'https://kibpwrwjhmvtuyecuwur.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpYnB3cndqaG12dHV5ZWN1d3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwNjA4OTIsImV4cCI6MjExMzYzNjg5Mn0.v3EjW-LMwzhG03Da_a3IvA7Y1Q84_USlO7x2vU3gP78';

  var TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
  var MSG_MORE_FAIL = 'مش قادر أجيب الباقي — جرب تاني';   /* نفس الرسالة في ٤ أماكن */
  var K_TOKEN = 'dam.v2.token';
  var K_ROLE = 'dam.v2.role';   /* آخر دور معروف (متبرع/مستشفى) — بيتحفظ عشان نبدأ جلب الشاشة قبل التحقق من الجلسة */

  var app = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');
  var topAction = document.getElementById('topbar-action');
  var bellEl = document.getElementById('bell');
  var bellCount = document.getElementById('bell-count');
  var toastEl = document.getElementById('toast');
  var sheetWrap = document.getElementById('sheet-wrap');
  var sheetEl = document.querySelector('.sheet');
  var sheetBody = document.getElementById('sheet-body');

  var state = { token: null, me: null, booted: false };

  /* ---------------- أدوات ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  /* زرار مشغول: بيقفل الزرار ويغيّر نصه، وبيرجّع دالة ترجّعه لحاله */
  function busy(btn, label) {
    var original = btn.textContent;
    btn.disabled = true;
    btn.textContent = label;
    /* النت البطيء: بعد ٧ ثواني نقول للواحد إننا لسه بنحاول، بدل زرار واقف على «بيبعت...» */
    var slow = setTimeout(function () { btn.textContent = label + ' — النت بطيء شوية'; }, 7000);
    return function () { clearTimeout(slow); btn.disabled = false; btn.textContent = original; };
  }
  /* الدوال الخالصة في lib.js (مشتركة مع الاختبارات)، وهنا بنستخدمها بأسمائها */
  var L = window.DamLib;
  /* محافظات مصر في lib.js — مصدر واحد للاختيار في التسجيل وفلتر القايمة */
  var GOVS = L.GOVS;
  if (!L) throw new Error('lib.js مش متحمّل');
  var esc = L.esc, cleanPhone = L.cleanPhone, normPhone = L.normPhone, canGiveTo = L.canGiveTo;
  var validMobile = L.validMobile, validAnyPhone = L.validAnyPhone;
  var phoneError = L.phoneError, prettyPhone = L.prettyPhone;
  var arDate = L.arDate, timeAgo = L.timeAgo, todayISO = L.todayISO;
  var errBox = L.errBox, URG = L.URG, pledgeText = L.pledgeText, waLink = L.waLink, unitsText = L.unitsText, arCount = L.arCount, countLabel = L.countLabel, arDays = L.arDays, arNum = L.arNum, toLatin = L.toLatin;
  var passProblem = L.passProblem, mergeById = L.mergeById;
  /* معرّف طلب جاي من اللينك: بنتحقق من شكله قبل ما نستخدمه في أي مسار */
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var blockedTitle = L.blockedTitle, blockedText = L.blockedText, compatWarn = L.compatWarn, compatPhones = L.compatPhones, requestShareText = L.requestShareText;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
  }
  /* لو النسخ فشل خالص بنعرض اللينك نفسه في خانة محددة عشان المستخدم ينسخه بإيده */
  function showLink(text, msg) {
    var host = document.getElementById('copy-link');
    if (!host || !host.parentNode) { window.prompt('انسخ اللينك', text); return; }
    var inp = document.createElement('input');
    inp.type = 'text'; inp.readOnly = true; inp.value = text; inp.className = 'link-out';
    inp.setAttribute('aria-label', 'لينك الطلب');
    /* بنحط الخانة تحت الصف كله مش جواه، عشان اللينك يبان بعرض كامل */
    var box = (host.closest && host.closest('.grid-2')) || host;
    box.parentNode.insertBefore(inp, box.nextSibling);
    inp.focus(); inp.select();
    toast(msg || 'اللينك اهو تحت — انسخه بإيدك');
  }
  function copyText(text, okMsg, manualMsg) {
    /* نسخ نص: بنجرب clipboard، ولو اتأخر أو رفض بنرجع للطريقة القديمة.
       في متصفحات كتير writeText بيفضل معلّق من غير ما ينجح ولا يفشل،
       فمن غير المهلة دي الزرار كان بيبان كأنه مش شغال. */
    var settled = false;
    function done() { if (settled) return; settled = true; toast(okMsg || 'اتنسخ'); }
    function fallback() {
      if (settled) return;
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) done();
      else { settled = true; showLink(text, manualMsg); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      var t = setTimeout(fallback, 900);
      navigator.clipboard.writeText(text).then(
        function () { clearTimeout(t); done(); },
        function () { clearTimeout(t); fallback(); }
      );
    } else fallback();
  }
  function baseURL() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
  function requestURL(id) { return baseURL() + '#/q/' + id; }

  /* ---------------- API ---------------- */
  /* نفس النداء اللي بيتكرر في نفس اللحظة (شاشة بتترسم مرتين) بياخد نفس الرد
     بدل ما نضرب السيرفر مرتين — بنشيله أول ما الرد يرجع فمفيش بيانات قديمة */
  var inflight = {};
  function rpc(fn, args, bg) {
    var key = fn + '|' + JSON.stringify(args || {});
    if (inflight[key]) return inflight[key];
    /* أي كتابة بتغيّر أرقام الرئيسية والقايمة، فالكاش القصير بيتفضّى معاها */
    if (!READ_RPCS[fn]) invalidateHome();
    var hadToken = !!state.token;
    var p = withRetry(fn, args);
    inflight[key] = p;
    /* أي نداء من المستخدم بيرجع «الجلسة انتهت» بنطلّعه على شاشة الدخول من هنا،
       مرة واحدة للكل — بدل ما كل زرار في التطبيق يفضل يعرض نفس الخطأ.
       النداءات الخلفية (bg) ما تطردش وانت بتكتب في شيت؛ بتستنى أول حركة منك. */
    if (hadToken) p.then(function (r) {
      if (!sessionGone(r)) return;
      if (bg && sheetWrap.classList.contains('open')) return;
      noteSessionGone();
    }, function () {});
    var clear = function () { delete inflight[key]; };
    p.then(clear, clear);
    return p;
  }
  /* النقل نفسه بقى في lib.js — نسخة واحدة للتطبيق ولوحة الإدارة */
  var rpcRaw = L.makeRpc(SB_URL, SB_KEY);
  /* فشل شبكة في نداء قراءة (مش ردّ من السيرفر): محاولة تانية بعد لحظة.
     على نت متقطع، أول محاولة بتفشل كتير واللي بعدها بتنجح — قبل كده كان
     المستخدم بيشوف شاشة خطأ (أو نسخة محفوظة) على فشل عابر. القراءة آمنة
     إنها تتكرر، والكتابة لأ (بنسيبها للمستخدم يقرر). */
  function isNetErr(e) {
    var m = String((e && e.message) || '');
    return m.indexOf('اتصال') !== -1 || m.indexOf('مش بيرد') !== -1;
  }
  function withRetry(fn, args) {
    /* لو الجهاز عارف إنه أوفلاين أصلًا، المحاولة التانية مالهاش لازمة — بنعرض
       الشاشة المحفوظة على طول بدل ما نستنى ١.٢ ثانية بلا فايدة */
    var off = (typeof navigator !== 'undefined' && navigator.onLine === false);
    var tries = (READ_RPCS[fn] && !off) ? 2 : 1;
    function attempt(left) {
      return rpcRaw(fn, args, READ_RPCS[fn] ? READ_MS : 0).catch(function (e) {
        if (left > 1 && isNetErr(e)) {
          return new Promise(function (r) { setTimeout(r, 1200); }).then(function () { return attempt(left - 1); });
        }
        throw e;
      });
    }
    return attempt(tries);
  }
  /* نداءات قراءة بس: مدة انتظار أقصر (١٥ ثانية) — بعدها بنعرض النسخة المحفوظة
     أو شاشة «مش قادر أوصل» بدل سبينر ٤٥ ثانية على نت ضعيف. أي نداء مش في القايمة
     دي بيسيب المدة الافتراضية ٤٥ ثانية (كتابة/تسجيل/نشر — ما ينفعش تتكرر بالغلط). */
  var READ_MS = 15000;
  var READ_RPCS = {
    bd_public_requests: 1, bd_public_request: 1, bd_stats: 1, bd_matching_requests: 1,
    bd_my_pledges: 1, bd_my_requests: 1, bd_notifications: 1, bd_request_pledges: 1,
    bd_me_json: 1, bd_admin_stats: 1, bd_admin_hospitals: 1, bd_admin_requests: 1, bd_admin_donors: 1
  };

  function errText(e) { return (e && e.message) ? e.message : 'حصلت مشكلة، جرب تاني'; }

  /* مفتاح تكرار لكل عملية نشر: نفس المفتاح = طلب واحد بس، حتى لو النت قطع والإرسال اتكرر */
  function uuidv4() {
    try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  /* ---------------- الجلسة ---------------- */
  function saveToken(t) {
    var had = !!state.token;
    state.token = t || null;
    try { if (t) localStorage.setItem(K_TOKEN, t); else localStorage.removeItem(K_TOKEN); } catch (e) {}
    /* دخل/خرج: كاش الرئيسية بيتغير شكله (الزائر بيشوف القايمة، المسجّل لأ) */
    if (had !== !!state.token) invalidateHome();
  }
  function loadToken() { try { return localStorage.getItem(K_TOKEN); } catch (e) { return null; } }
  /* بيانات المستخدم على الجهاز: نسخة الطلبات للنت الضعيف + إثباتات استعداد الزائر
     (وفيها الاسم والرقم اللي كتبهم). على موبايل مشترك لازم تتشال مع الخروج —
     قبل كده كانت بتفضل، فاللي بعده يلاقي اسم ورقم اللي قبله في فورم التسجيل (جولة ٢٤١).
     إشارة «شفت شرح التثبيت» مش شخصية، فبتفضل. */
  function clearLocalData() {
    try {
      localStorage.removeItem(K_CACHE_REQ);
      localStorage.removeItem(K_CACHE_LIST);
      localStorage.removeItem(K_PLEDGE);
    } catch (e) {}
  }

  /* ---------------- نسخة محفوظة على الجهاز (نت ضعيف / أوفلاين) ----------------
     المتبرع بيفتح لينك طلب وهو على نت متقطع، وبعدها بيلاقي نفسه في مستشفى مفيش
     شبكة — لازم على الأقل يشوف اسم المستشفى ورقمها. بنحفظ آخر ١٥ طلب اتفتحوا
     وآخر ٦ قوايم، وبنعرضهم ببانر واضح إنهم مش نسخة لايف. */
  var K_CACHE_REQ = 'dam.v2.cache.req';
  var K_CACHE_LIST = 'dam.v2.cache.list';
  var CACHE_REQ_MAX = 15;
  var CACHE_LIST_MAX = 6;
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pruneOld(all, max) {
    var ids = Object.keys(all || {});
    if (ids.length <= max) return all;
    ids.sort(function (a, b) { return (all[a] && all[a].at ? all[a].at : 0) - (all[b] && all[b].at ? all[b].at : 0); });
    for (var i = 0; i < ids.length - max; i++) delete all[ids[i]];
    return all;
  }
  function cacheReq(id, res) {
    if (!id || !res || !res.ok || !res.request) return;
    var all = lsGet(K_CACHE_REQ) || {};
    all[id] = { at: Date.now(), res: { ok: true, request: res.request, hospital_verified: !!res.hospital_verified } };
    lsSet(K_CACHE_REQ, pruneOld(all, CACHE_REQ_MAX));
  }
  function cachedReq(id) { var all = lsGet(K_CACHE_REQ) || {}; return all[id] || null; }
  function cacheListKey(f) { return String((f && f.type) || '') + '|' + String((f && f.gov) || ''); }
  function cacheList(f, res) {
    if (!res || !res.ok) return;
    var all = lsGet(K_CACHE_LIST) || {};
    all[cacheListKey(f)] = { at: Date.now(), res: { ok: true, requests: (res.requests || []).slice(0, 30), total: res.total || 0 } };
    lsSet(K_CACHE_LIST, pruneOld(all, CACHE_LIST_MAX));
  }
  function cachedList(f) { var all = lsGet(K_CACHE_LIST) || {}; return all[cacheListKey(f)] || null; }

  /* إثبات استعداد الزائر: السيرفر بيرجّع «claim» عشوائي وقت ما الزائر يسجل استعداد،
     وبنحفظه هنا مع الاسم والرقم اللي كتبهم. بعد التسجيل/الدخول بنبعت الإثبات عشان
     الاستعداد يتربط بحسابه — من غير ما نطابق أرقام (رقم مش متأكَّد منه بكود)،
     فمتصفح تاني بيعمل حساب بنفس الرقم ما يشوفش استعدادات حد تاني. */
  var K_PLEDGE = 'dam.v2.pledges';
  function pledgeStore() { return lsGet(K_PLEDGE) || {}; }
  function savePledgeClaim(requestId, claim, name, phone) {
    if (!requestId || !claim) return;
    var all = pledgeStore();
    all[requestId] = { claim: claim, name: String(name || ''), phone: String(phone || ''), at: Date.now() };
    lsSet(K_PLEDGE, pruneOld(all, 10));
  }
  function claimMyPledges() {
    if (!state.token) return;
    var all = pledgeStore();
    var claims = [];
    Object.keys(all).forEach(function (k) { if (all[k] && all[k].claim) claims.push(all[k].claim); });
    if (!claims.length) return;
    rpc('bd_claim_pledges', { p_token: state.token, p_claims: claims.slice(0, 20) }).then(function (res) {
      /* اتربطوا (أو الإثبات مش بتاع الحساب ده): الإثباتات خلصت دورها */
      if (res && res.ok) lsSet(K_PLEDGE, {});
    }, function () {});
  }
  /* بانر واضح: البيانات دي محفوظة من آخر مرة، مش لايف */
  function staleBanner(at, retryId) {
    return '<div class="card banner banner-warn" style="display:block">' +
      '<b>مفيش نت دلوقتي — دي نسخة محفوظة.</b>' +
      '<div class="small mt-4">آخر تحديث ' + timeAgo(new Date(at).toISOString()) +
        '. ممكن تكون قديمة، فاتأكد من المستشفى قبل ما تروح.</div>' +
      (retryId ? '<button class="btn btn-sm btn-soft mt-10" id="' + retryId + '">جرب تحدّث</button>' : '') +
    '</div>';
  }
  /* شاشة الطلب من غير نت: اللي المتبرع محتاجه فعليًا — المستشفى ومكانها ورقمها */
  function paintStaleRequest(cached, id) {
    markStale();
    var r = (cached.res && cached.res.request) || {};
    var phone = r.contact_phone || '';
    mount('<div class="stack">' + staleBanner(cached.at, 'q-stale-retry') +
      '<div class="card stack">' +
        '<div class="row" style="align-items:flex-start">' +
          '<div class="grow"><h1 style="font-size:18px;margin:0">' + esc(r.hospital_name || '') + '</h1>' +
            '<div class="small muted mt-4">' + esc(r.governorate || '') + (r.area ? ' — ' + esc(r.area) : '') + '</div></div>' +
          typeBadge(r.blood_type || '', 'lg') +
        '</div>' +
        '<div class="divider"></div>' +
        '<dl class="kv">' +
          '<dt>عدد الأكياس</dt><dd>' + unitsText(r.units || 0) + '</dd>' +
          '<dt>العنوان</dt><dd>' + esc(r.address || '—') + '</dd>' +
          (phone ? '<dt>رقم التواصل</dt><dd dir="ltr" style="text-align:right">' + esc(prettyPhone(phone)) + '</dd>' : '') +
          '<dt>وقت النشر</dt><dd>' + timeAgo(r.created_at) + '</dd>' +
        '</dl>' +
        (phone
          ? '<div class="' + (validMobile(phone) ? 'grid-2' : '') + '">' +
              '<a class="btn btn-outline btn-block" href="tel:' + esc(normPhone(phone)) + '">اتصل بالمستشفى</a>' +
              (validMobile(phone) ? '<a class="btn btn-outline" target="_blank" rel="noopener" href="' +
                waLink(phone, 'بخصوص طلب الدم ' + (r.blood_type || '')) + '">واتساب</a>' : '') +
            '</div>'
          : '') +
      '</div>' +
      '<div class="small muted center">التسجيل في الطلب محتاج نت — جرب تحدّث لما الشبكة ترجع.</div>' +
    '</div>');
    var b = document.getElementById('q-stale-retry');
    if (b) b.addEventListener('click', function () { renderRequestDetail(id); });
  }
  function isDonor() { return state.me && state.me.role === 'donor'; }
  function isHospital() { return state.me && state.me.role === 'hospital'; }

  /* كاشات مربوطة بالحساب — جهاز واحد ممكن يستخدمه أكتر من حد (تليفون العيلة):
     أي حساب جديد لازم يبدأ نضيف، وإلا متبرع تاني يشوف حالة المتبرع اللي قبله */
  var lastUserId = null;
  function resetUserCaches() {
    pledgedNow = {};
    notifState = { items: [], unread: 0, seen: {}, loadedOnce: false, total: 0 };
  }
  function setMe(u) {
    if (!u) {
      state.me = null; lastUserId = null; resetUserCaches(); renderBell();
      try { localStorage.removeItem(K_ROLE); } catch (e) {}
      return;
    }
    if (lastUserId && lastUserId !== u.id) resetUserCaches();
    lastUserId = u.id;
    state.me = u;
    try { if (u.role) localStorage.setItem(K_ROLE, u.role); } catch (e) {}
  }

  /* فشل الشبكة مش زي «الجلسة انتهت»: النت بيقطع ثانية، فمينفعش نطرد المستشفى
     على شاشة الدخول وتضيع عليه شغله. بنعلّم إن التحقق فشل، والشاشات المحمية
     بتعرض «جرب تاني» بدل التحويل. */
  var meFailed = false;
  function refreshMe() {
    if (!state.token) { setMe(null); state.booted = true; return Promise.resolve(null); }
    return rpc('bd_me_json', { p_token: state.token }).then(function (r) {
      meFailed = false;
      if (!r || !r.ok) {
        /* جلسة منتهية: نقول للمستخدم ونوديه صفحة الدخول بدل ما نلاقيه فاتح التطبيق كأنه خرج لوحده */
        if (sessionGone(r)) { noteSessionGone(); return null; }
        saveToken(null); setMe(null); state.booted = true; return null;
      }
      setMe(r.user); state.booted = true; return state.me;
    }, function () { meFailed = true; state.booted = true; return state.me; });
  }

  /* شاشة «مش قادر أوصل للسيرفر» + زرار محاولة تانية (من غير ما نطرد حد) */
  function offlineCard(retry) {
    markStale();
    mount('<div class="stack">' +
      '<div class="card center" style="padding:22px 16px">' +
        '<div style="font-weight:800;font-size:16px;margin-bottom:6px">مش قادر أوصل للسيرفر</div>' +
        '<div class="small muted">النت عندك واقع شوية. بياناتك وحسابك زي ما هي — جرب تاني بعد لحظة.</div>' +
        '<button class="btn btn-soft btn-block mt-14" id="retry-net">جرب تاني</button>' +
      '</div></div>');
    var b = document.getElementById('retry-net');
    if (b) b.addEventListener('click', function () {
      var done = busy(b, 'بنجرب...');
      refreshMe().then(function () { done(); retry(); });
    });
  }
  /* شاشة معروضة من غير نت (نسخة محفوظة أو «مش قادر أوصل»): أول ما الشبكة ترجع
     بنحدّثها لوحدنا بدل ما نسيب المستخدم يدوس «جرب تحدّث» بنفسه. */
  var staleView = false;
  function markStale() { staleView = true; }
  function netBack() {
    if (!staleView) return;
    staleView = false;
    toast('النت رجع — بنحدّث');
    if (state.token) refreshMe().catch(function () {});
    softNav = true;
    route();
  }
  function netLost() {
    /* تنبيه مرة واحدة: بعد كده الشاشات نفسها بتقول إنها محفوظة */
    toast('النت قطع — لو الصفحة فيها نسخة محفوظة هتفضل ظاهرة');
  }

  /* الجلسة انتهت (توكن قديم/محذوف): نطلّع المستخدم بره بدل ما نعرضله حالة غلط */
  function sessionGone(res) {
    return !!(res && res.ok === false && String(res.error || '').indexOf('الجلسة') !== -1);
  }
  /* الجلسة بتموت في نص الشغل لأسباب عادية: المستخدم غيّر كلمة السر من جهاز تاني،
     أو الإدارة وقفت حسابه. قبل كده كان بيشوف رسالة خطأ حمرا في الفورم ويفضل قاعد
     على شاشة شكلها شغالة وكل زرار فيها بيرجع نفس الخطأ. دلوقتي بنطلّعه على الدخول،
     وبنفتكر مكانه عشان نرجّعه له بعد ما يدخل. */
  var sessionGoneAt = 0;
  function noteSessionGone() {
    var now = Date.now();
    if (now - sessionGoneAt < 4000) return;   /* كذا نداء في نفس اللحظة = تنبيه واحد */
    sessionGoneAt = now;
    handleSessionGone();
  }
  /* فين كان واقف لما الجلسة انتهت — بنرجّعه لنفس الشاشة بعد الدخول */
  var returnTo = null;
  var RETURN_OK = { '': 1, requests: 1, q: 1, me: 1, privacy: 1, help: 1, welcome: 1 };
  function takeReturnTo(role) {
    var h = returnTo; returnTo = null;
    if (!h || role !== 'donor') return null;
    var page = (h.replace(/^#\/?/, '').split('/')[0] || '');
    return RETURN_OK[page] ? h : null;
  }
  function handleSessionGone() {
    sessionGoneAt = Date.now();
    var here = location.hash || '#/';
    saveToken(null); setMe(null); state.booted = true;
    clearLocalData();
    renderBell(); renderTabs();
    closeSheet();
    /* الصفحات العامة (الطلب المشترك، القايمة، المساعدة) مالهاش دعوة بالجلسة:
       واحد بيدخل من لينك طلب على واتساب وكان في المتصفح توكن قديم كان بيترمي
       على شاشة الدخول ومشوفش الطلب خالص. بنمسح التوكن بهدوء ونرسم كزائر. */
    if (isPublicRoute(here)) { route(); return; }
    if (here.indexOf('#/login') !== 0 && here.indexOf('#/register') !== 0) returnTo = here;
    toast('الجلسة انتهت، ادخل تاني');
    go('#/login');
  }

  function logout() {
    govDefaulted = false; filters = { type: '', gov: '' }; returnTo = null;
    var t = state.token;
    saveToken(null); setMe(null);
    clearLocalData();
    if (t) rpc('bd_logout', { p_token: t }).catch(function () {});
    renderBell();
    toast('خرجت من الحساب');
    go('#/', true);
    renderTabs();
  }

  /* ---------------- الإشعارات ---------------- */
  var PAGE_NOTIF = 30;   /* عدد الإشعارات في الصفحة الواحدة */
  /* fetched = عدد الصفوف اللي وصلت من السيرفر (مش المعروض) — نفس سبب fetched في قايمة الطلبات */
  var notifState = { items: [], unread: 0, seen: {}, loadedOnce: false, total: 0, fetched: 0 };

  function renderBell() {
    if (!bellEl) return;
    bellEl.hidden = !state.me;
    var n = notifState.unread || 0;
    if (bellCount) { bellCount.hidden = n === 0; bellCount.textContent = n > 9 ? '٩+' : arNum(n); }
  }

  /* إشعار المتصفح: بيشتغل من غير أي سيرفر، بس لما الصفحة تكون مفتوحة في الخلفية */
  function browserNotify(item) {
    try {
      if (!('Notification' in window) || Notification.permission !== 'granted') return;
      if (!document.hidden) return;
      new Notification(item.title, { body: item.body || '', icon: 'assets/icon-192.png', tag: 'dam-' + item.id });
    } catch (e) {}
  }

  function fetchNotifs(opts) {
    opts = opts || {};
    if (!state.token) { notifState.items = []; notifState.unread = 0; renderBell(); return Promise.resolve(); }
    return rpc('bd_notifications', { p_token: state.token, p_limit: PAGE_NOTIF, p_offset: 0 }, opts.bg).then(function (res) {
      if (sessionGone(res)) {
        /* بول خلفي (كل ٣٠ ثانية) والشيت مفتوح؟ يمكن المستخدم بيكتب دلوقتي —
           مانطردهوش ونضيّع اللي كتبه؛ أول ما يقفل الشيت أو يعمل أي حركة بنطلّعه */
        if (opts.bg && sheetWrap.classList.contains('open')) return;
        noteSessionGone(); return;
      }
      if (!res || !res.ok) return;
      var items = res.items || [];
      if (notifState.loadedOnce) {
        items.forEach(function (it) { if (!it.is_read && !notifState.seen[it.id]) browserNotify(it); });
      }
      items.forEach(function (it) { notifState.seen[it.id] = true; });
      notifState.items = items;
      notifState.fetched = items.length;
      notifState.unread = res.unread || 0;
      notifState.total = res.total || items.length;
      notifState.loadedOnce = true;
      renderBell();
      if (opts.sheet) paintNotifsSheet();
    }).catch(function () {});
  }

  function notifTarget(it) {
    if (isHospital()) return '#/hospital';
    return it.request_id ? '#/q/' + it.request_id : '#/requests';
  }

  function paintNotifsSheet() {
    var box = document.getElementById('n-box');
    if (!box) return;
    var items = notifState.items || [];
    var head = items.length ? '<div class="row-between" style="margin-bottom:4px">' +
      '<span class="small muted">' + (notifState.unread
        ? countLabel(notifState.unread, 'غير مقروء', 'غير مقروءين', 'غير مقروءين', 'غير مقروء')
        : 'كله مقروء') + '</span>' +
      (notifState.unread ? '<button class="btn btn-sm btn-soft" id="n-read-all">تعليم الكل كمقروء</button>' : '') +
      '</div>' : '';

    var list = items.length ? items.map(function (it) {
      return '<a class="notif-item" href="' + notifTarget(it) + '" data-nid="' + esc(it.id) + '" data-rid="' + esc(it.request_id || '') + '">' +
        '<span class="notif-dot' + (it.is_read ? ' read' : '') + '"></span>' +
        '<span class="grow"><span class="notif-t">' + esc(it.title) + '</span>' +
        (it.body ? '<div class="notif-b">' + esc(it.body) + '</div>' : '') +
        '<div class="notif-w">' + timeAgo(it.created_at) + '</div></span></a>';
    }).join('') : '<div class="center small muted" style="padding:22px 0">مفيش إشعارات لسه.<br>أول ما يحصل جديد على حسابك هيظهر هنا.</div>';

    var older = (items.length < (notifState.total || 0))
      ? '<div class="mt-10"><button class="btn btn-soft btn-block" id="n-more">شوف إشعارات أقدم (' + arNum((notifState.total || 0) - items.length) + ')</button></div>'
      : '';

    box.innerHTML = head + list + older + '<div class="mt-14">' + browserNotifHTML() + '</div>';

    var nm = document.getElementById('n-more');
    if (nm) nm.addEventListener('click', function () {
      var done = busy(nm, 'بنجيب...');
      rpc('bd_notifications', { p_token: state.token, p_limit: PAGE_NOTIF, p_offset: (notifState.fetched || 0) })
        .then(function (res) {
          done();
          var more = (res && res.items) || [];
          var before = (notifState.items || []).length;
          notifState.fetched = (notifState.fetched || 0) + more.length;
          notifState.items = mergeById(notifState.items || [], more);
          notifState.total = (res && res.total) || notifState.total;
          more.forEach(function (it) { notifState.seen[it.id] = true; });
          /* مفيش جديد خالص: بنشيل الزرار بدل ما يفضل بيطلب نفس الصفحة للأبد */
          if (!more.length && (notifState.items || []).length === before) {
            notifState.total = (notifState.items || []).length;
            toast('مفيش إشعارات أقدم من كده');
          }
          paintNotifsSheet();
        }, function () { done(); toast(MSG_MORE_FAIL); });
    });

    var ra = document.getElementById('n-read-all');
    if (ra) ra.addEventListener('click', function () {
      ra.disabled = true;
      /* جولة ٢٩١: الزرار كان بيسيب الشيت زي ما هو لحد ما نداء السيرفر يرجع
         (~٦٥٠ مللي)، مع إن الحالة الجديدة معروفة من غير سؤال: كله مقروء.
         بنعلّم محليًا ونرسم على طول، والنداء بيأكد في الخلفية؛ ولو فشل
         بنرجّع الحالة زي ما كانت بالظبط. */
      var beforeFlags = (notifState.items || []).map(function (it) { return it.is_read; });
      var beforeUnread = notifState.unread;
      notifState.items = (notifState.items || []).map(function (it) {
        var c = {}; for (var k in it) { c[k] = it[k]; } c.is_read = true; return c;
      });
      notifState.unread = 0;
      renderBell();
      paintNotifsSheet();
      rpc('bd_notifications_read', { p_token: state.token, p_id: null }).then(function (res) {
        if (res && res.ok) { notifState.unread = res.unread || 0; }
        fetchNotifs({ sheet: true });
      }, function () {
        (notifState.items || []).forEach(function (it, i) {
          if (i < beforeFlags.length) it.is_read = beforeFlags[i];
        });
        notifState.unread = beforeUnread;
        renderBell();
        paintNotifsSheet();
        toast('مش قادر أحدّث الإشعارات — جرب تاني');
      });
    });

    Array.prototype.forEach.call(box.querySelectorAll('.notif-item'), function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('data-nid');
        var rid = a.getAttribute('data-rid');
        /* الضغط على الإشعار لازم يودّي مكانه. قبل كده closeSheet() كانت بتنادي
           history.back() (خطوة الشيت في التاريخ) فتلغي التنقل — الشيت يتقفل
           والمستخدم يفضل في نفس الصفحة (عيب جولة ٢٥٠). */
        e.preventDefault();
        rpc('bd_notifications_read', { p_token: state.token, p_id: id }).then(function (res) {
          /* العدد من السيرفر مش «ناقص واحد»: لو الإشعار كان مقروء قبل كده (أو دُست
             عليه مرتين) كنا بننقص واحد كل مرة، فالشارة كانت بتوري رقم أقل من
             الحقيقة لحد ما الـpoll الجاي يصححها */
          notifState.unread = (res && typeof res.unread === 'number')
            ? res.unread : Math.max(0, notifState.unread - 1);
          /* الإشعار نفسه يتعلّم مقروء محليًا كمان، عشان لو رجعت للشيت قبل الـpoll */
          (notifState.items || []).forEach(function (it) { if (it.id === id) it.is_read = true; });
          renderBell();
        }, function () {});
        /* المستشفى: نفتح الطلب اللي الإشعار بيخصه ونوسّع قايمة متبرعيه على طول */
        if (isHospital() && rid) { pendingPledge = rid; }
        var target = notifTarget({ request_id: rid });
        /* نقفل الشيت من غير history.back (اللي بيلغي التنقل)، وبعدين ننقل المستخدم */
        sheetHistPushed = false;
        closeSheet(true);
        if (target && target !== (location.hash || '#/')) {
          location.hash = target;
        } else if (isHospital() && rid) {
          renderHospital();
        } else {
          route();
        }
      });
    });

    var en = document.getElementById('n-enable');
    if (en) en.addEventListener('click', function () {
      try {
        Notification.requestPermission().then(function () {
          fetchNotifs({ sheet: true });
        });
      } catch (e) { fetchNotifs({ sheet: true }); }
    });
  }

  function browserNotifHTML() {
    if (!('Notification' in window)) {
      return '<div class="tiny muted center">المتصفح ده مش بيدعم إشعارات المتصفح — الإشعارات هتوصلك جوه التطبيق.</div>';
    }
    if (Notification.permission === 'granted') {
      return '<div class="tiny muted center">إشعارات المتصفح مفعّلة — بتظهر وانت فاتح «دم» في الخلفية على نفس الجهاز.</div>';
    }
    if (Notification.permission === 'denied') {
      return '<div class="tiny muted center">إشعارات المتصفح مقفولة من إعدادات المتصفح. تقدر تفتحها من إعدادات الموقع.</div>';
    }
    return '<button class="btn btn-soft btn-block" id="n-enable">فعّل إشعارات المتصفح</button>' +
      '<div class="tiny muted center mt-6">هنطلب إذن المتصفح مرة واحدة. الإشعار بيظهر وانت فاتح «دم» في تاب تاني على نفس الجهاز — لو التطبيق مقفول مش هيوصلك، بس الإشعارات بتتجمع هنا جوه التطبيق.</div>';
  }

  function openNotifs() {
    if (!state.me) { go('#/login'); return; }
    openSheet('<h2>الإشعارات</h2><div id="n-box" class="mt-10"><div class="spinner"></div></div>');
    /* جولة ٢٩٠: الشيت كان بيعرض لودينج لحد ما نداء الإشعارات يرجع (~نصف ثانية أو
       أكتر على الموبايل) مع إن معانا آخر نسخة من الجرس (أحدث من ٣٠ ثانية). بنرسمها
       على طول والتحديث بييجي بعده ويكتب فوقها. */
    if ((notifState.items || []).length) paintNotifsSheet();
    fetchNotifs({ sheet: true });
  }

  var notifTimer = null;
  function startNotifPolling() {
    clearInterval(notifTimer);
    notifTimer = setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      if (!state.token) return;
      fetchNotifs({ bg: true });
    }, 60000);   /* جولة ٣٠٠: ٣٠ ثانية كانت بتعمل ١٢٠ نداء في الساعة على تاب مفتوح؛ التنبيه الفوري لسه بيحصل عند الرجوع للتاب (visibilitychange) */
  }

  /* ---------------- شيت ---------------- */
  var sheetOpenedAt = 0;
  var sheetHistPushed = false;   /* الشيت سجّل خطوة في تاريخ المتصفح؟ */
  var sheetReturnFocus = null;
  function sheetFocusables() {
    return Array.prototype.slice.call(sheetBody.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
  }
  /* رسالة الخطأ بتتحط تحت الفورم. الشيت الطويل بيتزحلق، فالمستخدم بيضغط الزرار
     ومش شايف حاجة ويفتكر إنه مش شغال — أول ما الخطأ يتضاف نزوّم عليه لو مش باين */
  var sheetErrObs = null;
  function revealSheetError(el) {
    setTimeout(function () {
      if (!sheetWrap.classList.contains('open') || !document.contains(el)) return;
      var r = el.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      /* شريط الأزرار الثابت بيغطي آخر ~100 بكسل — بنحسب الظاهر فعليًا مش الشاشة كلها */
      var bar = sheetBody.querySelector('.sheet-actions');
      var limit = bar ? Math.min(bar.getBoundingClientRect().top, vh) : vh;
      var top = sheetEl.getBoundingClientRect().top;
      if (r.height > 0 && r.top >= top && r.bottom <= limit) return;   /* باينة خلاص */
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
      var msg = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (msg) toast(msg);   /* التوست ثابت فوق الشاشة، فبيبان حتى لو الزوم لسه مخلصش */
    }, 40);
  }
  function watchSheetErrors() {
    if (!window.MutationObserver) return;
    if (!sheetErrObs) {
      sheetErrObs = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var nodes = muts[i].addedNodes;
          for (var j = 0; j < nodes.length; j++) {
            var n = nodes[j];
            if (!n || n.nodeType !== 1) continue;
            var el = (n.classList && n.classList.contains('err')) ? n
                   : (n.querySelector ? n.querySelector('.err') : null);
            if (el) { revealSheetError(el); return; }
          }
        }
      });
    }
    sheetErrObs.disconnect();
    sheetErrObs.observe(sheetBody, { childList: true, subtree: true });
  }
  function openSheet(html) {
    sheetBody.innerHTML = html;
    /* اسم للدايلوج: aria-labelledby="sheet-title" لازم يلاقي عنوان فعلي */
    var h = sheetBody.querySelector('h2, h3');
    if (h) { h.id = 'sheet-title'; sheetEl.removeAttribute('aria-label'); }
    else { sheetEl.removeAttribute('aria-labelledby'); sheetEl.setAttribute('aria-label', 'نافذة'); }
    sheetReturnFocus = document.activeElement;
    sheetWrap.classList.add('open');
    sheetWrap.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    sheetOpenedAt = Date.now();
    /* بنسجّل خطوة في تاريخ المتصفح بنفس العنوان، عشان زرار «رجوع» (خصوصًا
       زرار أندرويد) يقفل الشيت ويرجّعك لنفس الصفحة، بدل ما يوديك لصفحة تانية
       ويضيّع اللي كتبته (جولة ٢٠٩) */
    if (!sheetHistPushed) {
      try { history.pushState({ damSheet: 1 }, ''); sheetHistPushed = true; } catch (e) {}
    }
    try { sheetEl.focus({ preventScroll: true }); } catch (e) { try { sheetEl.focus(); } catch (e2) {} }
    watchSheetErrors();
    /* أزرار «رجوع/تمام» جوه الشيت كانت onclick مضمّنة في HTML — CSP بيمنعها،
       فبقيت class وبنربطها هنا (وبكده كمان مفيش كود جوه نص) */
    Array.prototype.forEach.call(sheetBody.querySelectorAll('.sheet-x'), function (b) {
      b.addEventListener('click', function () { closeSheet(); });
    });
  }
  function closeSheet(skipHist) {
    sheetWrap.classList.remove('open');
    sheetWrap.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    sheetBody.innerHTML = '';
    if (sheetErrObs) sheetErrObs.disconnect();
    /* رجّع الفوكس لمكانه الأصلي عشان الكيبورد/قارئ الشاشة ما يتوهوش */
    if (sheetReturnFocus && document.contains(sheetReturnFocus) && typeof sheetReturnFocus.focus === 'function') {
      try { sheetReturnFocus.focus({ preventScroll: true }); } catch (e) {}
    }
    sheetReturnFocus = null;
    /* شيل خطوة التاريخ اللي اتسجلت وقت الفتح — من غيرها «رجوع» هيتعلّق على نفس الصفحة */
    if (sheetHistPushed) {
      sheetHistPushed = false;
      if (!skipHist) { try { history.back(); } catch (e) {} }
    }
  }
  /* كيبورد الموبايل بيغطي خانة الفورم اللي بتتكتب — بنزوّم على الخانة نفسها
     بعد ما الكيبورد يفتح، بدل ما المستخدم يكتب وهو مش شايف اللي بيكتبه */
  sheetBody.addEventListener('focusin', function (e) {
    var t = e.target;
    if (!t || !t.tagName || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    setTimeout(function () {
      if (!sheetWrap.classList.contains('open')) return;
      try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (err) { try { t.scrollIntoView(); } catch (e2) {} }
    }, 320);
  });
  window.sheetClose = closeSheet;
  document.getElementById('sheet-bg').addEventListener('click', function () {
    // أول نص ثانية بعد الفتح الشيت بيطلع لفوق، فأي ضغطة فيها بتتحسب غلط على الخلفية
    if (Date.now() - sheetOpenedAt < 450) return;
    closeSheet();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(); return; }
    if (e.key !== 'Tab' || !sheetWrap.classList.contains('open')) return;
    var f = sheetFocusables();
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (e.shiftKey && (a === first || !sheetBody.contains(a))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (a === last || !sheetBody.contains(a))) { e.preventDefault(); first.focus(); }
  });
  if (bellEl) bellEl.addEventListener('click', openNotifs);

  /* ---------------- تنقل ---------------- */
  /* replace=true: نستبدل الصفحة الحالية في تاريخ المتصفح بدل ما نضيف واحدة.
     بيستخدم بعد الدخول/التسجيل/الخروج — عشان زرار «رجوع» مايرجعش لشاشة
     فورم خلصنا منها (كان بيرجع للدخول وبعدها يتحوّل لـ«حسابي» فيبان كأنه معلّق). */
  function go(hash, replace) {
    if (location.hash === hash) { route(); return; }
    if (replace) { location.replace(location.pathname + location.search + hash); return; }
    location.hash = hash;
  }
  var BACK = {
    q: { href: '#/requests', label: 'الطلبات' },
    help: { href: '#/', label: 'الرئيسية' },
    privacy: { href: '#/', label: 'الرئيسية' },
    login: { href: '#/', label: 'الرئيسية' },
    register: { href: '#/', label: 'الرئيسية' }
  };
  function backLink() {
    var page = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || '';
    var b = BACK[page];
    if (!b) return '';
    return '<a class="backlink" href="' + b.href + '">' +
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m14 6-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
      '<span>' + b.label + '</span></a>';
  }
  /* كل تنقّل بياخد رقم جيل جديد، وأي بيانات بترجع متأخرة لصفحة قديمة بتتطنّش
     عشان ما ترسمش فوق الصفحة اللي المستخدم واقف عليها دلوقتي */
  var paintGen = 0;
  function alive(g) { return g === paintGen; }

  var scrollMemo = {};      /* مكان الوقوف في صفحة قائمة، عشان الرجوع يرجّعك لنفس المكان */
  var pendingScrollY = null; /* لسه هنرجع لليوزر لمكانه بعد ما الصفحة ترسم */
  var softNav = false;       /* تحديث في نفس المكان من غير سبينر ولا رجوع لفوق */
  var softPaint = false;     /* نفس التحديث، بس في وقت الرسم */
  var paintingLoader = false;
  function mount(html) {
    clearTimeout(slowTimer);
    app.innerHTML = backLink() + html;
    syncInstallBtn();
    if (paintingLoader) { paintingLoader = false; return; }
    if (pendingScrollY != null) { var y = pendingScrollY; pendingScrollY = null; window.scrollTo(0, y); }
    else window.scrollTo(0, 0);
  }
  var slowTimer = null;
  function loadingBox() {
    if (softPaint) return;
    paintingLoader = true;
    var keep = pendingScrollY;   /* السبينر مش القايمة، فنسيب مكان الرجوع للرسمة اللي بعدها */
    mount('<div class="card" style="padding:40px 16px"><div class="spinner"></div>' +
      '<div class="small muted center mt-10" id="slow-hint" hidden>النت بطيء شوية، لسه بنجيب البيانات…</div></div>');
    pendingScrollY = keep;
    clearTimeout(slowTimer);
    slowTimer = setTimeout(function () {
      var h = document.getElementById('slow-hint');
      if (h) h.hidden = false;
    }, 8000);
  }
  function emptyBox(title, sub, cta) {
    return '<div class="empty">' +
      '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.6"/></svg>' +
      '<b>' + esc(title) + '</b><div class="small">' + esc(sub || '') + '</div>' +
      (cta ? '<div class="mt-14">' + cta + '</div>' : '') + '</div>';
  }
  /* اختيار الفصيلة: بتربط أزرار #tp وترجّع دالة بترجّع المختار */
  function wireTypePicker(initial) {
    var picked = initial || '';
    var buttons = document.querySelectorAll('#tp button');
    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener('click', function () {
        picked = b.getAttribute('data-t');
        Array.prototype.forEach.call(buttons, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    return function () { return picked; };
  }

  /* حقل جاهز: تسمية مربوطة بعنصر الإدخال (for) + عنصر الإدخال (+ تلميح اختياري) */
  function field(label, control, hint) {
    var m = /id="([^"]+)"/.exec(control);
    return '<div class="field"><label class="label"' + (m ? ' for="' + m[1] + '"' : '') + '>' + label + '</label>' + control + (hint || '') + '</div>';
  }
  /* إدخال نصي بمواصفاته: inp('id', {type,mode,ac,ph,value,max}) */
  function inp(id, o) {
    o = o || {};
    var html = '<input class="input" id="' + id + '"';
    if (o.type) html += ' type="' + o.type + '"';
    if (o.mode) html += ' inputmode="' + o.mode + '"';
    if (o.ac) html += ' autocomplete="' + o.ac + '"';
    if (o.ph) html += ' placeholder="' + esc(o.ph) + '"';
    if (o.value != null) html += ' value="' + esc(o.value) + '"';
    if (o.max) html += ' max="' + o.max + '"';
    if (o.maxlen) html += ' maxlength="' + o.maxlen + '"';
    return html + '>';
  }

  function typeBadge(t, cls) { return '<span class="type ' + (cls || '') + '">' + esc(t || '—') + '</span>'; }
  function urgencyPill(u) {
    var cls = u === 'critical' ? 'pill-critical' : (u === 'urgent' ? 'pill-urgent' : 'pill-normal');
    return '<span class="pill ' + cls + '"><span class="pill-dot"></span>' + (URG[u] || URG.normal) + '</span>';
  }
  function statusPill(s) {
    return '<span class="pill ' + (s === 'open' ? 'pill-open' : 'pill-done') + '">' + (L.STATUS[s] || s) + '</span>';
  }

  /* ---------------- التبويبات ---------------- */
  function renderTabs() {
    var items = [
      { h: '#/requests', t: 'الطلبات', i: 'list' },
      { h: '#/me', t: 'حسابي', i: 'user' }
    ];
    var icons = {
      list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      user: '<circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.7"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
    };
    tabbar.style.gridTemplateColumns = 'repeat(' + items.length + ',1fr)';
    var cur = location.hash || '#/';
    tabbar.innerHTML = items.map(function (it) {
      var active = cur.indexOf(it.h) === 0 || (it.h === '#/me' && isHospital() && cur.indexOf('#/hospital') === 0);
      return '<a href="' + it.h + '" class="' + (active ? 'active' : '') + '"' +
        (active ? ' aria-current="page"' : '') + '>' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' + icons[it.i] + '</svg><span>' + it.t + '</span></a>';
    }).join('');
    renderBell();
    if (state.me) topAction.textContent = 'حسابي';
    else topAction.textContent = 'دخول';
    /* زائر واقف على صفحة طلب ودوس «دخول»: اللينك بياخد رقم الطلب معاه
       عشان بعد الدخول يرجع لنفس الطلب مش لـ«حسابي» */
    var mReq = /^#\/q\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(location.hash || '');
    topAction.setAttribute('href', state.me ? '#/me' : ('#/login' + (mReq ? '/q/' + mReq[1] : '')));
  }
  window.addEventListener('hashchange', function () { route(); });
  /* «رجوع» والشيت مفتوح = اقفل الشيت بس (منرجعش في التاريخ تاني) */
  window.addEventListener('popstate', function () {
    if (!sheetWrap.classList.contains('open')) { sheetHistPushed = false; return; }
    sheetHistPushed = false;
    closeSheet(true);
  });

  /* ---------------- وصولية التنقّل (جولة ١٧٦) ----------------
     التطبيق صفحة واحدة: التنقّل بيبدّل اللي جوّه <main> من غير ما الصفحة تتحمّل،
     فقارئ الشاشة ما كانش بيعرف إن الصفحة اتغيّرت، والكيبورد كان بيرجع لأول
     المستند من غير ما حد يقولّه فين بقى. هنا بنعمل اللي المتصفح بيعمله في
     تنقّل عادي: نعلن اسم الصفحة الجديدة في منطقة live، وننقل الفوكس للمحتوى. */
  var announcer = null;
  function announcePage(text) {
    if (!announcer) announcer = document.getElementById('route-announcer');
    if (!announcer) return;
    var t = String(text || '').replace(/\s*—\s*دم\s*$/, '').trim();
    if (!t) return;
    /* نفس النص مرتين ورا بعض مش بينطق تاني — منمسحه الأول عشان الإعلان يتكرر */
    if (announcer.textContent === t) announcer.textContent = '';
    announcer.textContent = t;
  }
  function focusMain() {
    if (!app) return;
    if (!app.hasAttribute('tabindex')) app.setAttribute('tabindex', '-1');
    try { app.focus({ preventScroll: true }); } catch (e) { try { app.focus(); } catch (e2) {} }
  }
  var lastRoutedHash = null;
  function route() {
    staleView = false;   /* تنقّل جديد = شاشة جديدة، مش شاشة محفوظة */
    var h = location.hash || '#/';
    var changed = lastRoutedHash !== null && lastRoutedHash !== h;
    routeInner();
    lastRoutedHash = h;
    if (changed) { announcePage(document.title); focusMain(); }
  }
  var skipLink = document.getElementById('skip-link');
  if (skipLink) skipLink.addEventListener('click', function (e) {
    /* اللينك ده مش تنقّل حقيقي: منخليش المتصفح يغيّر الـhash (ده هيقلب الراوتر) */
    e.preventDefault();
    focusMain();
  });

  /* ---------------- الراوتر ---------------- */
  var TITLES = {
    '': 'دم — منصة التبرع بالدم',
    requests: 'الطلبات المفتوحة — دم',
    q: 'طلب دم — دم',
    login: 'دخول — دم',
    register: 'حساب جديد — دم',
    welcome: 'أهلاً — دم',
    help: 'إزاي تستخدمه — دم',
    me: 'حسابي — دم',
    hospital: 'حساب المستشفى — دم',
    privacy: 'سياسة الخصوصية — دم'
  };
  function routeInner() {
    paintGen++;
    renderTabs();
    var h0 = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || '';
    document.title = TITLES[h0] || TITLES[''];
    var hash = location.hash || '#/';
    var prev = state.routeHash || '';
    state.routeHash = hash;
    if (prev && (prev === '#/' || prev.indexOf('#/requests') === 0)) scrollMemo[prev] = window.scrollY;
    var isList = (hash === '#/' || hash.indexOf('#/requests') === 0);
    var soft = softNav;
    softNav = false;
    softPaint = soft;
    if (soft) pendingScrollY = window.scrollY;
    else if (isList && prev.indexOf('#/q/') === 0 && scrollMemo[hash] != null) pendingScrollY = scrollMemo[hash];
    else pendingScrollY = null;
    var parts = hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || '';
    closeSheet(true);
    if (page === '') return renderHome();
    if (page === 'requests') {
      /* اللينك ممكن يكون متشوّه (مثلاً #/requests/XYZ) — نطبّق الفلتر لو فصيلة معروفة بس
         عشان ما نعرضش قايمة فاضية من غير سبب */
      if (parts[1]) {
        var rt = '';
        try { rt = decodeURIComponent(parts[1]); } catch (e) { rt = ''; }
        /* #/requests/all = «كل المحافظات»: المستخدم جاي من رقم بيعد كل المحافظات
           (زي «٥ طلبات تقدر تساعد فيها» في حسابي)، فمنضيّقش القايمة على محافظته
           من غير ما يقول — كان بيشوف رقم ٥ وبعدين قايمة فاضية (جولة ٢١٢) */
        if (rt === 'all') { govDefaulted = true; filters.gov = ''; filters.type = ''; }
        else if (TYPES.indexOf(rt) >= 0) filters.type = rt;
      }
      return renderRequests();
    }
    if (page === 'q') return renderRequestDetail(parts[1]);
    if (page === 'login') return renderLogin(parts[1] === 'q' ? parts[2] : '');
    if (page === 'register') return renderRegister(parts[1] || 'donor', parts[2] === 'q' ? parts[3] : '');
    if (page === 'welcome') return renderWelcome();
    if (page === 'help') return renderHelp();
    if (page === 'me') return renderMe();
    if (page === 'hospital') return renderHospital();
    if (page === 'privacy') return renderPrivacy();
    renderHome();
  }


  /* ---------------- الرئيسية ---------------- */
  /* forMe: الطلب ده متوافق مع فصيلة المتبرع الداخل (جدول التوافق الطبي) */
  function reqCard(r, forMe) {
    return '<a class="req" href="#/q/' + r.id + '">' +
      typeBadge(r.blood_type) +
      '<div class="req-body">' +
        '<div class="req-title">' + esc(r.hospital_name) + '</div>' +
        '<div class="req-meta">' +
          '<span>' + esc(r.governorate) + (r.area ? ' — ' + esc(r.area) : '') + '</span>' +
          '<span>·</span><span>' + timeAgo(r.created_at) + '</span>' +
        '</div>' +
        '<div class="req-tags">' + urgencyPill(r.urgency) +
          /* الطلب رجع بعد قفلة: بنقولها صريحة عشان تاريخ النشر القديم ما يلخبطش المتبرع */
          (r.reopened_at ? '<span class="pill pill-open" title="الطلب كان اتقفل ورجع تاني">رجع تاني</span>' : '') +
          (forMe ? '<span class="pill pill-open">تقدر تساعد</span>' : '') +
          '<span class="pill">' + unitsText(r.units) + '</span>' +
          (r.pledges ? '<span class="pill pill-open">' + countLabel(r.pledges, 'متبرع سجل', 'متبرعين سجلوا', 'متبرعين سجلوا', 'متبرع سجل') + '</span>' : '') +
        '</div>' +
      '</div></a>';
  }

  /* هل الطلب متوافق مع فصيلة المتبرع المسجل؟ (الزائر/المستشفى: مفيش شارة) */
  function fitsMe(r) {
    return !!(isDonor() && state.me && canGiveTo(state.me.blood_type, r.blood_type));
  }

  /* سطر ملخّص فوق قايمة الطلبات: كام طلب من المعروضين متوافق مع فصيلة المتبرع */
  function fitSummaryHTML(list) {
    if (!isDonor() || !state.me) return '';
    var n = 0;
    for (var i = 0; i < (list || []).length; i++) if (fitsMe(list[i])) n++;
    if (!n) return '';
    return '<div class="small muted" style="margin:2px 2px 8px">' + arNum(n) + ' من ' + arNum(list.length) +
      ' تقدر تساعد فيها بفصيلة ' + esc(state.me.blood_type) + '</div>';
  }

  /* الرئيسية بتترسم مرتين في أول تحميل: مرة على طول باللي معانا، ومرة تانية
     بعد ما نتأكد من الجلسة (عشان نغيّر الهيرو والتابس). الرسمة التانية كانت
     بتعيد نفس النداءين (bd_stats + bd_public_requests) من الأول، فالمستخدم على
     نت موبايل كان بيستنى جولتين كاملتين (~٧٧٠ مللي لكل واحدة) قبل ما يشوف
     القايمة. الكاش القصير ده بيخلي الرسمة التانية تستخدم نفس اللي وصل للتو؛
     وأي عملية كتابة (استعداد/نشر/قفل) بتفضّيه على طول. */
  /* جولة ٣٠٠: كاش الشاشات بقى دقيقة بدل ٦ ثواني — طلبات الدم مش بتتغير ثانية بثانية،
     والتنقل بين التابات بقى فوري بدل ما يستنى نداء شبكة كل مرة. */
  var HOME_TTL = 60000;
  var homeCache = { at: 0, data: null, failed: false, withList: null };
  var homePromise = null;
  /* كاش قصير لقايمة الطلبات: التنقل بين «الرئيسية» و«الطلبات» كان بيعمل نداء
     جديد كل مرة (~٣٠٠–٨٠٠ مللي) لنفس القايمة بالظبط. نفس فكرة كاش الرئيسية:
     ٦ ثواني، وبيتفرّغ مع أي عملية كتابة. */
  var listCache = {};
  var listPending = {};
  var hospCache = {};
  var hospPending = {};
  var LIST_TTL = 60000;
  function listData(type, gov) {
    var key = (type || '') + '|' + (gov || '');
    var hit = listCache[key];
    if (hit && (Date.now() - hit.at) < LIST_TTL) return Promise.resolve(hit.res);
    if (listPending[key]) return listPending[key];
    var p = rpc('bd_public_requests', { p_type: type, p_gov: gov, p_limit: PAGE_REQ, p_offset: 0 })
      .then(function (res) {
        delete listPending[key];
        listCache[key] = { at: Date.now(), res: res };
        return res;
      }, function (e) { delete listPending[key]; throw e; });
    listPending[key] = p;
    return p;
  }
  function invalidateHome() {
    homeCache = { at: 0, data: null, failed: false };
    homePromise = null;
    listCache = {};
    listPending = {};
    hospCache = {};
    hospPending = {};
    donorHomeCache = { at: 0, res: null, failed: false };
    donorHomePromise = null;
  }
  /* صفحة «حسابي» للمتبرع: نفس فكرة الكاش القصير — التنقل بينها وبين التابات
     التانية كان بيعمل نداءين كل مرة لنفس البيانات. */
  var donorHomeCache = { at: 0, res: null, failed: false };
  var donorHomePromise = null;
  function donorHomeData() {
    if (donorHomeCache.res && (Date.now() - donorHomeCache.at) < LIST_TTL) {
      return Promise.resolve({ res: donorHomeCache.res, failed: false });
    }
    if (donorHomePromise) return donorHomePromise;
    var failed = false;
    donorHomePromise = Promise.all([
      rpc('bd_matching_requests', { p_token: state.token }).catch(function () { failed = true; return { requests: [] }; }),
      rpc('bd_my_pledges', { p_token: state.token }).catch(function () { failed = true; return { pledges: [] }; })
    ]).then(function (res) {
      donorHomePromise = null;
      if (!failed) donorHomeCache = { at: Date.now(), res: res, failed: false };
      return { res: res, failed: failed };
    }, function (e) { donorHomePromise = null; throw e; });
    return donorHomePromise;
  }
  /* لوحة المستشفى: نفس فكرة كاش الرئيسية/القايمة. لازم لأن قفل الشيت بيرجّع
     الراوتر يرسم الصفحة تاني، فكانت كل عملية كتابة بتعمل نداءين للوحة. */
  function hospitalData(statusFilter) {
    var key = statusFilter || '';
    var hit = hospCache[key];
    if (hit && (Date.now() - hit.at) < LIST_TTL) return Promise.resolve(hit.res);
    if (hospPending[key]) return hospPending[key];
    var p = rpc('bd_my_requests', { p_token: state.token, p_status: statusFilter })
      .then(function (res) {
        delete hospPending[key];
        hospCache[key] = { at: Date.now(), res: res };
        return res;
      }, function (e) { delete hospPending[key]; throw e; });
    hospPending[key] = p;
    return p;
  }
  function homeData() {
    /* قايمة الرئيسية بتتعرض للزائر وللمسجّل (تحت كارت الحساب)، فبنطلبها دايمًا.
       جولة ٢٦٩ وقفت طلبها للمسجّل على أساس إنها مش بتتعرض له — ده كان غلط:
       المستخدم المسجّل كان هيشوف «مفيش طلبات مفتوحة» وهو فيه طلبات. اتصلّح هنا. */
    var needList = true;
    if (homeCache.data && homeCache.withList === needList && (Date.now() - homeCache.at) < HOME_TTL) {
      return Promise.resolve({ res: homeCache.data, failed: false });
    }
    /* جولة لسه شغالة: الرسمة التانية تستناها بدل ما تفتح جولة جديدة */
    if (homePromise) return homePromise;
    var failed = false;
    /* جولة ٢٨٦: prefetch.js (بيتحمّل قبل app.js) بيرمي النداءين دول بدري ويسيب
       وعودهم على window. لو موجودين وحديثين بنستخدمهم — النتيجة نفس النداء بالظبط.
       لو أي واحد فشل، بنعمل النداء بنفسنا زي الأول. */
    var pf = window.__damPF;
    var usePf = !!(pf && (Date.now() - pf.at) < 6000 && pf.stats && pf.list);
    var statsP = usePf
      ? pf.stats.catch(function () { failed = true; return rpc('bd_stats', {}).catch(function () { return { ok: false }; }); })
      : rpc('bd_stats', {}).catch(function () { failed = true; return { ok: false }; });
    var listP = needList
      ? (usePf
        ? pf.list.catch(function () { failed = true; return rpc('bd_public_requests', { p_limit: 8 }).catch(function () { return { requests: [] }; }); })
        : rpc('bd_public_requests', { p_limit: 8 }).catch(function () { failed = true; return { requests: [] }; }))
      : Promise.resolve({ requests: [] });
    homePromise = Promise.all([
      statsP,
      listP
    ]).then(function (res) {
      homePromise = null;
      /* الفشل مش بيتخزن: زرار «جرب تاني» لازم يجرّب فعلًا */
      if (!failed) {
        homeCache = { at: Date.now(), data: res, failed: false, withList: needList };
        prefetchListPage();
      }
      return { res: res, failed: failed };
    }, function (e) { homePromise = null; throw e; });
    return homePromise;
  }

  /* جولة ٢٨٩: تاب «الطلبات» كان بيفتح على شاشة تحميل ~١ ثانية كل مرة، لأن القايمة
     الكاملة بتتجاب أول ما المستخدم يدوس. بعد ما الرئيسية تستقر بنجيب أول صفحة في
     وقت الفراغ — فالتاب بيفتح على طول. طلب واحد صغير (~٣ كيلو مضغوط) في الزيارة،
     ولو المستخدم مش فتح التاب مفيش أي حاجة بتتعطل. */
  var listPrefetched = false;
  function prefetchListPage() {
    if (listPrefetched) return;
    /* جولة ٢٩٤: التحميل المسبق بيتنادى بعد ما بيانات الرئيسية توصل — ووقتها الجلسة
       ممكن تكون لسه بتتحقق (state.me فاضي)، فالفلتر الصحيح مش معروف. بنستنى
       refreshMe (اللي بينادي الدالة دي تاني) بدل ما نبعت نداء مش هيتستخدم. */
    if (state.token && !state.me) return;
    listPrefetched = true;
    var run = function () {
      if (location.hash && location.hash !== '#/' && location.hash !== '#' && location.hash !== '') return;
      /* جولة ٢٩٤: تاب «الطلبات» بيفتح مفلتر على محافظة المتبرع المسجّل، فالتحميل
         المسبق من غير فلتر كان بيتبعت ومش بيتستخدم أبدًا (نداء كامل + ~٣ كيلو
         زيادة على كل فتحة). بنجيب نفس اللي التاب هطلبه بالظبط — نفس مفتاح الكاش. */
      var pfGov = (isDonor() && state.me && state.me.governorate) ? state.me.governorate : null;
      listData(null, pfGov).catch(function () {});
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2500 });
    else setTimeout(run, 1200);
  }

  function renderHome() {
    var g = paintGen;
    loadingBox();
    homeData().then(function (out) {
      var failed = out.failed;
      var res = out.res;
      if (!alive(g)) return;
      var s = res[0] || {};
      var reqs = (res[1] && res[1].requests) || [];
      var me = state.me;

      var intro = me
        ? '<div class="card row" style="gap:12px;align-items:center">' +
            (isDonor() ? typeBadge(me.blood_type, '') : '<span class="type">' +
              '<svg viewBox="0 0 24 24" fill="none" style="width:22px;height:22px"><path d="M4 21V8.5L12 4l8 4.5V21" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 10.5v6M9 13.5h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>') +
            '<div class="grow"><div style="font-weight:800">' + esc(me.name) + '</div>' +
            '<div class="tiny muted">' + esc(isDonor()
              ? (me.governorate || '')
              : [me.governorate, me.area].filter(Boolean).join(' — ')) + '</div></div>' +
          '</div>'
        : '<section class="card" style="padding:20px 16px">' +
            '<div class="center" style="margin-bottom:16px">' +
              '<div style="font-size:20px;font-weight:800;line-height:1.4">انت مين؟</div>' +
              '<div class="small muted mt-4">اختار عشان نوديك على طول للمكان الصح.</div>' +
            '</div>' +
            '<div class="stack" style="gap:12px">' +
              '<a class="btn btn-lg btn-block" href="#/register/donor" style="flex-direction:column;gap:2px;padding:14px">' +
                '<span style="font-size:17px">أنا متبرع</span>' +
                '<span style="font-size:11.5px;font-weight:600;opacity:.9">سجل بياناتك، وتشوف الطلبات اللي محتاجة فصيلتك</span>' +
              '</a>' +
              '<a class="btn btn-lg btn-block btn-outline" href="#/register/hospital" style="flex-direction:column;gap:2px;padding:14px">' +
                '<span style="font-size:17px">أنا مستشفى أو بنك دم</span>' +
                '<span style="font-size:11.5px;font-weight:600;color:var(--muted)">فعّل حسابك وانشر طلبات دم موثّقة</span>' +
              '</a>' +
              '<a href="#/help" style="display:block;text-align:center;font-size:12.5px;font-weight:700;color:var(--red);padding:10px 0 4px">إزاي تستخدمه؟ ٣ خطوات</a>' +
            '</div>' +
          '</section>';

      /* لو الشبكة فشلت منقولش «مفيش طلبات» — ده كلام غلط، نقول الحقيقة ونعطي «جرب تاني» */
      var list = failed
        ? '<div class="card">' + errBox('مفيش اتصال بالإنترنت — مش قادرين نجيب الطلبات دلوقتي.') +
          '<div class="mt-12"><button class="btn btn-soft btn-block" id="home-retry">جرب تاني</button></div></div>'
        : (reqs.length
          ? '<div class="card flush">' + reqs.map(function (r) { return reqCard(r, fitsMe(r)); }).join('') + '</div>'
          : '<div class="card">' + emptyBox('مفيش طلبات مفتوحة دلوقتي', 'أول ما مستشفى موثّقة تنشر طلب، هيظهر هنا على طول.') + '</div>');

      mount('<div class="stack">' +
        '<h1 class="sr-only">دم — منصة التبرع بالدم</h1>' +
        intro +
        '<div class="section-title mt-6">' +
          '<h2>طلبات محتاجة دم دلوقتي</h2>' +
          '<a href="#/requests/all">الكل' + (s.open_requests ? ' (' + arNum(s.open_requests) + ')' : '') + '</a>' +
        '</div>' +
        list +
        '<a class="card row" href="#/help" style="gap:10px;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:700">' +
          '<span>إزاي تستخدمه؟ — شرح في ٣ خطوات</span><span style="color:var(--red)">‹</span></a>' +
        installBtnHTML() +
        (failed ? '' :
        '<div class="card row" style="gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:12.5px;color:var(--muted)">' +
          '<span>' + countLabel(s.donors, 'متبرع مسجل', 'متبرعين مسجلين', 'متبرعين مسجلين', 'متبرع مسجل') + '</span><span>·</span>' +
          '<span>' + countLabel(s.hospitals, 'مستشفى موثّق', 'مستشفيين موثّقين', 'مستشفيات موثّقة', 'مستشفى موثّق') + '</span><span>·</span>' +
          '<span>' + countLabel(s.open_requests, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح') + '</span>' +
        '</div>') +
        '<div class="card banner banner-info">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.5 5 6v6c0 4 3 6.8 7 8.5 4-1.7 7-4.5 7-8.5V6l-7-2.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m9.3 12 2 2 3.4-3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<div><b>بياناتك محمية.</b> أرقام المتبرعين مش ظاهرة لأي حد، والمتبرع هو اللي بيقرر يبعت رقمه لمين. <a href="#/privacy" style="color:inherit;text-decoration:underline">سياسة الخصوصية</a></div>' +
        '</div>' +
      '</div>');
      var hr = $('#home-retry');
      if (hr) hr.addEventListener('click', function () { renderHome(); });
    });
  }

  /* ---------------- قايمة الطلبات ---------------- */
  var filters = { type: '', gov: '' };
  var PAGE_REQ = 30;   /* عدد الطلبات في الصفحة الواحدة */
  var govDefaulted = false;

  function renderRequests() {
    var g = paintGen;
    if (!govDefaulted) {
      govDefaulted = true;
      if (isDonor() && state.me && state.me.governorate) filters.gov = state.me.governorate;
    }
    /* الهيدر والفلاتر مش محتاجين السيرفر، فبنرسمهم على طول والقايمة هي اللي بتستنى */
    function chrome() {
      var chips = '<div class="chips">' +
        '<button class="chip" data-type="" aria-pressed="' + (filters.type === '' ? 'true' : 'false') + '">كل الفصائل</button>' +
        TYPES.map(function (t) {
          return '<button class="chip" data-type="' + t + '" aria-pressed="' + (filters.type === t ? 'true' : 'false') + '"><span dir="ltr">' + t + '</span></button>';
        }).join('') + '</div>';
      var govSel = '<select class="select" id="f-gov" aria-label="فلتر المحافظة">' +
        L.govOptions(filters.gov, 'كل المحافظات') + '</select>';
      return '<div><h1 style="font-size:20px;font-weight:800">الطلبات المفتوحة</h1>' +
        '<div class="small muted">' + (isDonor()
          ? 'طلبات من مستشفيات موثّقة. قول «أنا متبرع» والمستشفى هيكلمك.'
          : 'طلبات من مستشفيات موثّقة.') + '</div></div>' + chips + govSel;
    }
    function wire() {
      Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (b) {
        b.addEventListener('click', function () { filters.type = b.getAttribute('data-type'); load(); });
      });
      var gs = $('#f-gov');
      if (gs) gs.addEventListener('change', function () { filters.gov = this.value; load(); });
      var cf = $('#clear-f');
      if (cf) cf.addEventListener('click', function () { filters = { type: '', gov: '' }; load(); });
    }
    function listLoader() {
      return '<div class="card" style="padding:32px 16px"><div class="spinner"></div>' +
        '<div class="small muted center mt-10" id="slow-hint" hidden>النت بطيء شوية، لسه بنجيب البيانات…</div></div>';
    }
    /* صفحات قايمة الطلبات: بنجيب ٣٠ ونزود لما المستخدم يطلب، بدل ما الأقدم يختفي */
    var all = [];
    var total = 0;
    /* رقم الصفحة بيتحسب من عدد الصفوف اللي وصلت من السيرفر، مش من عدد اللي معروض:
       لما بنشيل المكرر (طلب جديد اتنشر بين الصفحتين) الرقم المعروض بيقل، ولو
       حسبنا الـoffset بيه بنفضل نطلب نفس الصفحة للأبد. */
    var fetched = 0;
    function moreReqHTML() {
      if (all.length >= total) return '';
      return '<div class="mt-10"><button class="btn btn-soft btn-block" id="more-req">شوف طلبات أقدم (' + arNum(total - all.length) + ')</button></div>';
    }
    function wireMore() {
      var mr = $('#more-req');
      if (!mr) return;
      mr.addEventListener('click', function () {
        var done = busy(mr, 'بنجيب...');
        rpc('bd_public_requests', { p_type: filters.type, p_gov: filters.gov, p_limit: PAGE_REQ, p_offset: fetched })
          .then(function (res) {
            done();
            var more = (res && res.requests) || [];
            var before = all.length;
            fetched += more.length;
            all = mergeById(all, more);
            total = (res && res.total) || total;
            /* الصفحة دي كلها معروضة قبل كده (القايمة اتزحزحت): بدل ما الزرار يفضل
               بيطلب نفس الحاجة كل مرة، بنقول للمستخدم إن مفيش جديد ونشيله */
            if (all.length === before && !more.length) {
              pendingScrollY = window.scrollY;
              mount('<div class="stack">' + chrome() + fitSummaryHTML(all) + '<div class="card flush">' + all.map(function (r) { return reqCard(r, fitsMe(r)); }).join('') + '</div>' + '</div>');
              wire();
              toast('مفيش طلبات أقدم من كده');
              return;
            }
            /* القايمة بتترسم من الأول بعد «شوف طلبات أقدم»، فبنحافظ على مكان المستخدم
               بدل ما نرجّعه لأول الصفحة ويلاقي نفسه فوق وهو كان تحت */
            pendingScrollY = window.scrollY;
            mount('<div class="stack">' + chrome() + fitSummaryHTML(all) + '<div class="card flush">' + all.map(function (r) { return reqCard(r, fitsMe(r)); }).join('') + '</div>' + moreReqHTML() + '</div>');
            wire();
            wireMore();
          }, function () { done(); toast(MSG_MORE_FAIL); });
      });
    }
    function load() {
      var keep = pendingScrollY;
      mount('<div class="stack">' + chrome() + listLoader() + '</div>');
      pendingScrollY = keep;
      wire();
      clearTimeout(slowTimer);
      slowTimer = setTimeout(function () {
        var h = document.getElementById('slow-hint');
        if (h) h.hidden = false;
      }, 8000);
      listData(filters.type, filters.gov).then(function (res) {
        if (!alive(g)) return;
        all = (res && res.requests) || [];
        fetched = all.length;
        total = (res && res.total) || all.length;
        cacheList(filters, res);   /* نسخة على الجهاز للنت الضعيف */
        var reqs = all;
        var body = reqs.length
          ? fitSummaryHTML(reqs) + '<div class="card flush">' + reqs.map(function (r) { return reqCard(r, fitsMe(r)); }).join('') + '</div>' + moreReqHTML()
          : (filters.gov || filters.type)
            ? '<div class="card">' + emptyBox('مفيش طلبات مطابقة',
                (filters.type && filters.gov)
                  ? 'مفيش طلبات ' + filters.type + ' مفتوحة في ' + filters.gov + ' دلوقتي. جرب تشغّل كل الفصائل أو تشوف كل المحافظات.'
                  : filters.gov
                    ? 'مفيش طلبات مفتوحة في ' + filters.gov + ' دلوقتي. جرب تشوف كل المحافظات.'
                    : 'مفيش طلبات ' + filters.type + ' مفتوحة دلوقتي. جرب تشوف كل الفصائل.',
                '<button class="btn btn-soft btn-sm" id="clear-f">' + (filters.gov ? 'شوف كل المحافظات' : 'مسح الفلاتر') + '</button>') + '</div>'
            : '<div class="card">' + emptyBox('مفيش طلبات مفتوحة دلوقتي', 'أول ما مستشفى موثّقة تنشر طلب، هيظهر هنا على طول.') + '</div>';

        mount('<div class="stack">' + chrome() + body + '</div>');
        wire();
        wireMore();
      }, function (e) {
        if (!alive(g)) return;
        var cachedL = cachedList(filters);
        if (cachedL && cachedL.res && (cachedL.res.requests || []).length) {
          markStale();
          var cr = cachedL.res.requests;
          mount('<div class="stack">' + chrome() + staleBanner(cachedL.at, 'list-retry') +
            '<div class="card flush">' + cr.map(function (r) { return reqCard(r, fitsMe(r)); }).join('') + '</div>' +
            '<div class="small muted center">القايمة دي محفوظة من آخر مرة — مش كل الطلبات الجديدة.</div></div>');
          wire();
          var lb = $('#list-retry');
          if (lb) lb.addEventListener('click', function () { load(); });
          return;
        }
        mount('<div class="stack">' + chrome() + '<div class="card">' + errBox(errText(e)) +
          '<div class="mt-12"><button class="btn btn-soft btn-block" id="list-retry">جرب تاني</button></div></div></div>');
        wire();
        var lr = $('#list-retry');
        if (lr) lr.addEventListener('click', function () { load(); });
      });
    }
    load();
  }

  /* ---------------- صفحة الطلب ---------------- */
  var pledgedNow = {};   /* طلبات سجلت فيها استعدادي في الجلسة دي */
  var pendingPledge = null;   /* إشعار استعداد دوسنا عليه: نفتح الطلب ونوسّع متبرعيه */
  /* جولة ٢٩٢: صفحة الطلب بتستنى نداء واحد (~٦٥٠ مللي) من لحظة الدوس، مع إن النداء
     ممكن يبدأ قبل كده: أول ما الإصبع تنزل على الكارت (pointerdown/touchstart) أو
     الماوس يعدّي عليه (mouseover). الرد بيتاخد مرة واحدة وبعدها بيتشال، فمفيش أي
     بيانات قديمة بتتعرض — اللي بيحصل إن الطلب بيسبق الدوس بشوية. */
  var detailPF = {};
  var DETAIL_PF_TTL = 8000;
  function prefetchDetail(id) {
    if (!id) return;
    var hit = detailPF[id];
    if (hit && (Date.now() - hit.at) < DETAIL_PF_TTL) return;
    var p = rpc('bd_public_request', { p_id: id, p_token: state.token || '' });
    detailPF[id] = { at: Date.now(), p: p };
    p.catch(function () { delete detailPF[id]; });
  }
  function takePrefetchedDetail(id) {
    var hit = detailPF[id];
    if (!hit) return null;
    delete detailPF[id];
    if ((Date.now() - hit.at) > DETAIL_PF_TTL) return null;
    return hit.p;
  }
  function detailIntent(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a = t.closest('a[href*="#/q/"]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var id = (href.split('#/q/')[1] || '').split('?')[0].split('&')[0];
    if (id) prefetchDetail(id);
  }
  /* جولة ٢٩٣: نفس فكرة صفحة الطلب، لشيت «المتبرعين» في لوحة المستشفى: النداء
     بيبدأ أول ما الإصبع تنزل على الزرار، والرد بيتاخد مرة واحدة وبعدها بيتشال. */
  var pledgesPF = {};
  var PLEDGES_PAGE = 200;
  var PLEDGES_PF_TTL = 8000;
  function prefetchPledges(id) {
    if (!id) return;
    var hit = pledgesPF[id];
    if (hit && (Date.now() - hit.at) < PLEDGES_PF_TTL) return;
    var p = rpc('bd_request_pledges', { p_token: state.token, p_id: id, p_limit: PLEDGES_PAGE, p_offset: 0 });
    pledgesPF[id] = { at: Date.now(), p: p };
    p.catch(function () { delete pledgesPF[id]; });
  }
  function takePrefetchedPledges(id) {
    var hit = pledgesPF[id];
    if (!hit) return null;
    delete pledgesPF[id];
    if ((Date.now() - hit.at) > PLEDGES_PF_TTL) return null;
    return hit.p;
  }
  function pledgesIntent(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b = t.closest('[data-pledges]');
    if (!b) return;
    prefetchPledges(b.getAttribute('data-pledges'));
  }
  document.addEventListener('pointerdown', pledgesIntent, { passive: true, capture: true });
  document.addEventListener('touchstart', pledgesIntent, { passive: true, capture: true });
  document.addEventListener('mouseover', pledgesIntent, { passive: true, capture: true });

  document.addEventListener('pointerdown', detailIntent, { passive: true, capture: true });
  document.addEventListener('touchstart', detailIntent, { passive: true, capture: true });
  document.addEventListener('mouseover', detailIntent, { passive: true, capture: true });

  function renderRequestDetail(id) {
    var g = paintGen;
    loadingBox();
    /* لينك ناقص أو متعدل: منسيبش رسالة Postgres إنجليزي تطلع للمتبرع */
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''))) {
      mount('<div class="card">' + emptyBox('الطلب مش موجود', 'اللينك ناقص أو مش مظبوط. اتأكد إنك فتحت اللينك كامل.') + '</div>');
      return;
    }
    /* نداء واحد: السيرفر بيقول «هل أنا سجلت في الطلب ده؟» (mine).
       قبل كده كنا بنجيب كل استعدادات المتبرع (حتى ١٠٠ صف ببيانات الطلب كاملة)
       عشان boolean واحد — عشرات الكيلوبايتات على نت موبايل (جولة ٢٣٦). */
    var pending = takePrefetchedDetail(id) || rpc('bd_public_request', { p_id: id, p_token: state.token || '' });
    pending.then(function (res) {
      if (!alive(g)) return;
      paintRequestDetail(id, res);
    }, function (e) {
      if (!alive(g)) return;
      /* النت قطع: لو الطلب ده اتفتح قبل كده على الجهاز، نعرضه محفوظ ببانر واضح */
      var cached = cachedReq(id);
      if (cached && cached.res && cached.res.request) { paintStaleRequest(cached, id); return; }
      mount('<div class="card">' + errBox(errText(e)) +
        '<div class="mt-12"><button class="btn btn-soft btn-block" id="q-retry">جرب تاني</button></div></div>');
      $('#q-retry').addEventListener('click', function () { renderRequestDetail(id); });
    });
  }

  /* رسم صفحة الطلب من رد جاهز: بعد ما المتبرع يسجل استعداده السيرفر بيرجّع العدد
     الجديد في نفس الرد، فنرسم بيه على طول بدل نداء تاني (~٤٠٠ مللي كانت بتتستنى
     بعد ما يدوس «ابعت رقمي للمستشفى»). */
  function paintRequestDetail(id, res) {
      cacheReq(id, res);   /* نسخة على الجهاز للنت الضعيف */
      var mineHere = !!(res && res.ok && res.mine);
      /* لمتبرع مسجل: الحقيقة من السيرفر — لو مش مسجل في الطلب ده دلوقتي، أي أثر قديم يتشال
         (سجّل من جهاز تاني وألغى، أو جهاز مشترك). الزائر مالوش حساب، فبنعتمد على الجلسة. */
      if (isDonor()) { if (mineHere) pledgedNow[id] = true; else delete pledgedNow[id]; }
      else if (mineHere) pledgedNow[id] = true;
      if (!res || !res.ok) {
        /* السيرفر بيفرّق بين «الطلب مش موجود» و«مش متاح دلوقتي» (مستشفى موقوفة أو اتشال توثيقها)
           — منسيبش الاتنين بنفس الرسالة اللي بتقول للمتبرع إن اللينك غلط */
        var notAvailable = !!(res && res.error && String(res.error).indexOf('متاح') !== -1);
        mount('<div class="card">' + emptyBox(
          notAvailable ? 'الطلب مش متاح دلوقتي' : 'الطلب مش موجود',
          notAvailable ? 'حساب المستشفى مش مفعّل حاليًا، فطلبها مش ظاهر. جرب تاني بعد شوية.' : 'يمكن اتقفل أو اتشال.'
        ) + '</div>');
        return;
      }
      var r = res.request;
      document.title = 'طلب دم ' + r.blood_type + ' في ' + r.governorate + ' — دم';
      announcePage(document.title);   /* العنوان الحقيقي أوضح من «طلب دم» العام */
      var closed = r.status !== 'open';
      var shareText = requestShareText(r, requestURL(r.id));

      mount('<div class="stack">' +
        '<div class="detail-hero">' +
          '<div class="detail-top">' + typeBadge(r.blood_type, 'lg') +
            '<div><h1>' + esc(r.hospital_name) + '</h1>' +
            '<div class="req-tags">' + urgencyPill(r.urgency) + statusPill(r.status) +
              (r.reopened_at ? '<span class="pill pill-open">رجع تاني</span>' : '') + '</div></div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<dl class="kv">' +
            '<dt>عدد الأكياس</dt><dd>' + unitsText(r.units) + '</dd>' +
            '<dt>المكان</dt><dd>' + esc(r.governorate) + (r.area ? ' — ' + esc(r.area) : '') + '</dd>' +
            '<dt>العنوان</dt><dd>' + esc(r.address) + '</dd>' +
            '<dt>رقم التواصل</dt><dd dir="ltr" style="text-align:right">' + esc(prettyPhone(r.contact_phone)) + '</dd>' +
            (r.patient_name ? '<dt>لصالح</dt><dd>' + esc(r.patient_name) + '</dd>' : '') +
            '<dt>وقت النشر</dt><dd>' + timeAgo(r.created_at) + '</dd>' +
            (r.note ? '<dt>ملاحظات</dt><dd>' + esc(r.note) + '</dd>' : '') +
          '</dl>' +
          '<div class="divider"></div>' +
          '<div class="row small muted"><span class="pill pill-open">' + pledgeText(r.pledges) + '</span>' +
          (res.hospital_verified ? '<span class="pill">حساب المستشفى موثّق</span>' : '') + '</div>' +
        '</div>' +

        (closed ? '<div class="card banner banner-ok"><b>الطلب ده اتقفل.</b> شكراً لكل اللي سجلوا.</div>' :
        '<div class="stack">' +
          (pledgedNow[r.id]
            ? '<div class="card banner banner-ok"><b>سجلت استعدادك في الطلب ده.</b> اسمك ورقمك وصلوا للمستشفى، وهما هيكلموك.' +
              (isDonor()
                ? '<div class="mt-10"><button class="btn btn-sm btn-outline" id="unpledge-btn">إلغاء استعدادي</button></div>'
                /* زائر سجل استعداد: ده أوعى وقت نعرض عليه حساب — عشان الطلبات الجديدة توصله
                   بدل ما يحتاج حد يفتح الطلب ويبعتله. من غير حساب مفيش إشعارات خالص. */
                : state.me ? ''
                : '<div class="small mt-10">عايز الطلبات اللي محتاجة فصيلتك توصلك لوحدها؟ ' +
                  '<a href="#/register/donor/q/' + esc(r.id) + '" style="color:inherit;font-weight:800;text-decoration:underline">اعمل حساب متبرع</a>' +
                  ' — بياخد دقيقة، وبعدها بنبعتلك إشعار أول ما مستشفى تنشر طلب يناسبك.</div>') + '</div>'
            : (isHospital()
                ? '<div class="card banner banner-info" style="display:block"><b>انت داخل بحساب مستشفى.</b><div class="small mt-4">الاستعداد للتبرع بيتاح لحسابات المتبرعين بس.</div></div>'
                /* متبرع مسجل ولسه فاضل على ما يحق له يتبرع: نقول له ده قبل ما يدوس، بدل ما يملا شيت ويرجع
                   بانه مش مسموح — ونسيبه يفضل يقدر يتصل بالمستشفى لو حابب */
                : (isDonor() && state.me && state.me.can_donate === false)
                  ? '<div class="card banner banner-warn" style="display:block"><b>' + blockedTitle(state.me) + '.</b>' +
                    '<div class="small mt-4">' + blockedText(state.me) + ' تقدر تتصل بالمستشفى وتقول لهم الميعاد اللي يناسبك.</div></div>'
                  : ((isDonor() && compatWarn(state.me.blood_type, r.blood_type))
                      ? '<div class="card banner banner-warn" style="display:block"><b>فصيلتك مش متوافقة مع الطلب ده.</b>' +
                        '<div class="small mt-4">' + esc(compatWarn(state.me.blood_type, r.blood_type)) + '</div></div>' +
                        '<button class="btn btn-lg btn-block btn-outline" id="pledge-btn">سجّل استعدادي برضه</button>'
                      : '<button class="btn btn-lg btn-block" id="pledge-btn">أنا متبرع — ابعت رقمي للمستشفى</button>'))) +
          /* لو مفيش واتساب (رقم أرضي) زرار الاتصال بياخد العرض كله بدل ما يفضل نص فاضي */
          '<div class="' + (validMobile(r.contact_phone) ? 'grid-2' : '') + '">' +
            '<a class="btn btn-outline' + (validMobile(r.contact_phone) ? '' : ' btn-block') + '" href="tel:' + esc(normPhone(r.contact_phone)) + '">اتصل بالمستشفى</a>' +
            /* واتساب بيشتغل على الموبايل بس؛ رقم أرضي مالوش واتساب فمنعرضش زرار ميت */
            (validMobile(r.contact_phone)
              ? '<a class="btn btn-outline" target="_blank" rel="noopener" href="' + waLink(r.contact_phone, 'بخصوص طلب الدم ' + r.blood_type) + '">واتساب</a>'
              : '') +
          '</div>' +
        '</div>') +

        (closed ? '' : '<div class="card stack">' +
          '<b>ساعد الطلب يوصل</b>' +
          '<div class="grid-2">' +
            '<a class="btn btn-soft" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText) + '">مشاركة واتساب</a>' +
            '<button class="btn btn-outline" id="copy-link">نسخ اللينك</button>' +
          '</div>' +
          '<div class="tiny muted">اللينك بيفتح من غير تسجيل.</div>' +
        '</div>') +

        (closed ? '' : '<div class="card banner banner-info" style="display:block">' +
          '<b>قبل ما تتبرع:</b><div class="small mt-4">لازم يكون سنك من ١٨ لـ ٦٥ سنة، ووزنك ٥٠ كيلو أو أكتر، وعدّى ٣ شهور على آخر تبرع.</div>' +
        '</div>') +
      '</div>');

      var cb = $('#copy-link');
      if (cb) cb.addEventListener('click', function () { copyText(requestURL(r.id), 'لينك الطلب اتنسخ'); });
      var pb = $('#pledge-btn');
      if (pb) pb.addEventListener('click', function () { openPledge(r); });
      var ub = $('#unpledge-btn');
      if (ub) ub.addEventListener('click', function () { openUnpledge(r); });
  }

  /* ---------------- إلغاء الاستعداد ---------------- */
  function openUnpledge(r) {
    openSheet('<h2>إلغاء استعدادك؟</h2>' +
      '<p class="small muted" style="margin-bottom:14px">هنشيل اسمك ورقمك من الطلب ده، والمستشفى مش هتشوفهم تاني.</p>' +
      '<div id="u-err"></div>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-lg btn-block btn-danger" id="u-go">أيوة، الغِله</button>' +
        '<button class="btn btn-block btn-outline sheet-x" style="margin-top:8px">رجوع</button>' +
      '</div>');
    $('#u-go').addEventListener('click', function () {
      var btn = this, errEl = $('#u-err');
      errEl.innerHTML = '';
      var back = busy(btn, 'بيتشال...');
      rpc('bd_unpledge', { p_token: state.token, p_request_id: r.id }).then(function (res) {
        if (!res || !res.ok) {
          var msg = (res && res.error) || 'حصلت مشكلة';
          /* المستشفى قفلت الطلب والمتبرع لسه على الصفحة: نقفل الشيت ونعرض حالة الطلب الحقيقية */
          if (msg.indexOf('اتقفل') !== -1) {
            closeSheet();
            toast('الطلب ده اتقفل — مش هينفع تلغي استعدادك');
            renderRequestDetail(r.id);
            return;
          }
          back();
          errEl.innerHTML = errBox(msg, '', 'margin-top:10px');
          return;
        }
        pledgedNow[r.id] = false;
        closeSheet();
        toast('اتشال استعدادك من الطلب');
        /* الرد فيه العدد الجديد: نرسم بيه بدل نداء تاني (~٣١٠ مللي) */
        var hit = (lsGet(K_CACHE_REQ) || {})[r.id];
        if (typeof res.pledges === 'number' && hit && hit.res && hit.res.request) {
          hit.res.request.pledges = res.pledges;
          hit.res.mine = false;
          cacheReq(r.id, hit.res);
          paintRequestDetail(r.id, hit.res);
          return;
        }
        renderRequestDetail(r.id);
      }, function () {
        back();
        errEl.innerHTML = errBox('النت فصل. جرب تاني.', '', 'margin-top:10px');
      });
    });
  }

  /* ---------------- التسجيل كمتبرع على طلب ---------------- */
  function openPledge(r) {
    if (isHospital()) { toast('انت داخل بحساب مستشفى'); return; }
    var donor = isDonor() ? state.me : null;
    if (donor && !donor.can_donate) {
      openSheet('<h2>' + blockedTitle(donor) + '</h2>' +
        '<p class="small muted" style="margin-bottom:14px">' + blockedText(donor) + '</p>' +
        '<button class="btn btn-block btn-outline sheet-x">تمام</button>');
      return;
    }
    if (donor) {
      var warn = compatWarn(donor.blood_type, r.blood_type);
      openSheet('<h2>تأكيد استعدادك للتبرع</h2>' +
        (warn ? errBox(warn, '', 'margin-bottom:12px') : '') +
        '<p class="small muted" style="margin-bottom:12px">هنبعت اسمك ورقمك (<span dir="ltr">' + esc(prettyPhone(donor.phone)) + '</span>) للمستشفى، وهما هيكلموك.</p>' +
        '<div class="field" style="margin-bottom:14px"><label class="label" for="p-note">ملاحظة (اختياري)</label>' +
        '<input class="input" id="p-note" maxlength="500" placeholder="مثلاً: أقدر أجي بعد العصر"></div>' +
        '<div id="p-err"></div>' +
        /* الشريط ثابت تحت: على شاشة قصيرة (موبايل بالعرض ٣٢٠ بكسل) الزرار كان
           بيتزحلق بره الشاشة والمستخدم لازم يدوّر عليه — بقى ظاهر دايمًا */
        '<div class="sheet-actions"><button class="btn btn-lg btn-block" id="p-go">ابعت للمستشفى</button></div>');
    } else {
      openSheet('<h2>أنا متبرع</h2>' +
        '<p class="small muted" style="margin-bottom:12px">اكتب اسمك ورقمك، والمستشفى هيكلمك. رقمك مش بيظهر غير للمستشفى اللي بتساعده.</p>' +
        '<div class="stack">' +
          field('الاسم', inp('p-name', { ac: 'name', maxlen: 60 })) +
          field('رقم الموبايل', inp('p-phone', { mode: 'tel', ph: '01xxxxxxxxx', ac: 'tel', maxlen: 11 })) +
          /* عزل LTR حوالين الفصيلة جوه جملة عربية — من غيره بتتعرض «+O» بدل «O+» */
          field('ملاحظة (اختياري)', inp('p-note', { ph: 'مثلاً: فصيلتي ⁦O+⁩', maxlen: 500 })) +
        '</div>' +
        '<div id="p-err"></div>' +
        '<div class="sheet-actions">' +
          '<button class="btn btn-lg btn-block" id="p-go">ابعت للمستشفى</button>' +
          '<div class="tiny muted center mt-6"><a href="#/register/donor/q/' + esc(r.id) + '" style="color:var(--red);font-weight:700">عايز تسجل حساب متبرع دائم؟</a></div>' +
        '</div>');
    }
    $('#p-go').addEventListener('click', function () {
      var btn = this;
      var note = ($('#p-note') && $('#p-note').value.trim()) || '';
      var name = donor ? '' : (($('#p-name') && $('#p-name').value.trim()) || '');
      var phone = donor ? '' : (($('#p-phone') && $('#p-phone').value.trim()) || '');
      var errEl = $('#p-err');
      errEl.innerHTML = '';
      if (!donor) {
        if (!name) { errEl.innerHTML = errBox('اكتب اسمك', '', 'margin-top:10px'); return; }
        if (!validMobile(phone)) { errEl.innerHTML = errBox(phoneError(phone), '', 'margin-top:10px'); return; }
      }
      var pledgeDone = busy(btn, 'بيبعت...');
      rpc('bd_pledge', { p_token: state.token || '', p_request_id: r.id, p_name: name, p_phone: phone, p_note: note })
        .then(function (res) {
          if (!res || !res.ok) {
            var msg = res && res.error ? res.error : 'حصلت مشكلة';
            /* لو المستشفى عندها رقمه بالفعل (مثلاً النت قطع وهو فاكر إنه ما بعتش)، ده مش خطأ */
            if (msg.indexOf('مسجل في الطلب') !== -1) {
              pledgedNow[r.id] = true;
              closeSheet();
              toast('انت مسجل في الطلب ده خلاص — المستشفى عندها رقمك');
              renderRequestDetail(r.id);
              return;
            }
            /* المستشفى قفلت الطلب (أو حسابها اتوقف) وهو بيكتب: نقفل الشيت ونعرض حالة الطلب الحقيقية */
            if (msg.indexOf('اتقفل') !== -1 || msg.indexOf('مش متاح') !== -1) {
              closeSheet();
              toast(msg.indexOf('اتقفل') !== -1
                ? 'الطلب ده اتقفل — المستشفى مش محتاجة تبرع دلوقتي'
                : 'الطلب ده مش متاح دلوقتي');
              renderRequestDetail(r.id);
              return;
            }
            pledgeDone();
            errEl.innerHTML = errBox(msg, '', 'margin-top:10px');
            return;
          }
          pledgedNow[r.id] = true;
          if (!donor) savePledgeClaim(r.id, res.claim, name, phone);
          closeSheet();
          toast(res.message || 'تم');
          /* الرد فيه العدد الجديد للاستعدادات: نرسم بيه على طول بدل نداء تاني */
          var hit = (lsGet(K_CACHE_REQ) || {})[r.id];
          if (typeof res.pledges === 'number' && hit && hit.res && hit.res.request) {
            hit.res.request.pledges = res.pledges;
            hit.res.mine = true;
            cacheReq(r.id, hit.res);
            paintRequestDetail(r.id, hit.res);
            return;
          }
          renderRequestDetail(r.id);
        }, function (e) {
          pledgeDone();
          errEl.innerHTML = errBox(errText(e), '', 'margin-top:10px');
        });
    });
  }

  /* وسم الحقل الغلط + ربطه برسالة الخطأ، عشان قارئ الشاشة يعرف أنهي خانة فيها المشكلة */
  var errSeq = 0;
  function markInvalid(sel, box, on) {
    var el = $(sel);
    if (!el) return;
    if (!on) { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); return; }
    var e = box && box.querySelector('.err');
    if (!e) return;
    if (!e.id) { errSeq += 1; e.id = 'err-' + errSeq; }
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', e.id);
  }

  /* ---------------- دخول ---------------- */
  /* nextReq: لو المستخدم دخل من صفحة طلب، نرجّعه للطلب بعد الدخول
     (زي ما بنعمل في التسجيل) — بدل ما نرميه على «حسابي» */
  function renderLogin(nextReq) {
    if (state.me) { go('#/me'); return; }
    var backTo = UUID_RE.test(String(nextReq || '')) ? String(nextReq) : '';
    mount('<div class="stack">' +
      '<div><h1 style="font-size:21px;font-weight:800">دخول</h1>' +
      '<div class="small muted">برقم الموبايل وكلمة السر.</div></div>' +
      '<div class="card stack">' +
        field('رقم الموبايل', inp('l-phone', { mode: 'tel', ph: '01xxxxxxxxx', ac: 'tel' })) +
        field('كلمة السر', inp('l-pass', { type: 'password', ac: 'current-password' })) +
        '<div id="l-err"></div>' +
        '<button class="btn btn-lg btn-block" id="l-go">دخول</button>' +
      '</div>' +
      '<div class="card center small">معندكش حساب؟ <a href="#/register/donor' + (backTo ? '/q/' + backTo : '') + '" style="color:var(--red);font-weight:800">سجّل كمتبرع</a> أو <a href="#/register/hospital" style="color:var(--red);font-weight:800">كمستشفى</a></div>' +
    '</div>');
    function submit() {
      var phone = $('#l-phone').value.trim(), pass = $('#l-pass').value;
      var err = $('#l-err'); err.innerHTML = '';
      markInvalid('#l-phone', null, false); markInvalid('#l-pass', null, false);
      if (!validAnyPhone(phone)) { err.innerHTML = errBox(phoneError(phone)); markInvalid('#l-phone', err, true); return; }
      if (!pass) { err.innerHTML = errBox('اكتب كلمة السر'); markInvalid('#l-pass', err, true); return; }
      var loginDone = busy($('#l-go'), 'بيدخل...');
      rpc('bd_login', { p_phone: phone, p_password: pass }).then(function (res) {
        if (!res || !res.ok) {
          loginDone();
          var em = (res && res.error) || '';
          err.innerHTML = errBox(em || 'مش قادر أدخل');
          if (em.indexOf('كلمة السر') !== -1) markInvalid('#l-pass', err, true);
          else if (em.indexOf('الرقم') !== -1) markInvalid('#l-phone', err, true);
          return;
        }
        saveToken(res.token); setMe(res.user);
        claimMyPledges();
        toast('أهلاً ' + (res.user.name || ''));
        renderTabs();
        fetchNotifs({});
        /* لو كان اتطرد من شاشة معينة، نرجّعه لها بدل ما نرميه على «حسابي».
           وكمان لو دخل من لينك فيه طلب معيّن، نرجّعه للطلب نفسه. */
        var back = takeReturnTo(res.user.role) || (backTo ? '#/q/' + backTo : null);
        go(back || (res.user.role === 'hospital' ? '#/hospital' : '#/me'), true);
      }, function (e) {
        loginDone();
        err.innerHTML = errBox(errText(e));
      });
    }
    $('#l-go').addEventListener('click', submit);
    $('#l-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  /* ---------------- تسجيل ---------------- */
  function typePicker(sel) {
    return '<div class="type-picker" id="tp">' + TYPES.map(function (t) {
      return '<button type="button" data-t="' + t + '" dir="ltr" aria-pressed="' + (sel === t ? 'true' : 'false') + '">' + t + '</button>';
    }).join('') + '</div>';
  }
  function govSelect(id, sel) {
    return '<select class="select" id="' + id + '" aria-label="المحافظة">' + L.govOptions(sel) + '</select>';
  }
  function yearsSelect(id, sel) {
    var out = '<select class="select" id="' + id + '" aria-label="سنة الميلاد"><option value="">اختار سنة الميلاد</option>';
    for (var y = 2008; y >= 1961; y--) out += '<option value="' + y + '"' + (String(sel) === String(y) ? ' selected' : '') + '>' + y + '</option>';
    return out + '</select>';
  }

  /* nextReq: لو المستخدم جه من صفحة طلب معيّن، نرجّعه له بعد التسجيل
     بدل ما نرميه على صفحة ترحيب عامة ويضيّع الطلب اللي كان بيسجل عشانه */
  function renderRegister(kind, nextReq) {
    if (state.me) { go('#/me'); return; }
    var isHosp = kind === 'hospital';
    var backTo = UUID_RE.test(String(nextReq || '')) ? String(nextReq) : '';
    var seg = '<div class="seg" style="margin-bottom:6px">' +
      '<button type="button" data-k="donor" aria-pressed="' + (!isHosp) + '">متبرع</button>' +
      '<button type="button" data-k="hospital" aria-pressed="' + isHosp + '">مستشفى / بنك دم</button></div>';

    var donorForm = '<div class="stack">' +
      field('اسمك', inp('r-name', { ac: 'name', ph: 'الاسم بالكامل', maxlen: 60 })) +
      '<div class="field"><label class="label">فصيلتك</label>' + typePicker('') + '</div>' +
      '<div class="field"><label class="label">محافظتك</label>' + govSelect('r-gov', '') + '</div>' +
      field('رقم الموبايل', inp('r-phone', { mode: 'tel', ph: '01xxxxxxxxx', ac: 'tel', maxlen: 11 })) +
      field('كلمة السر', inp('r-pass', { type: 'password', ac: 'new-password' }),
        '<div class="hint">٦ حروف أو أرقام على الأقل، وانت اللي هتفتح بيها تاني.</div>') +
      '<div class="field"><label class="label" for="r-notes">ملاحظة (اختياري)</label>' +
        '<textarea class="input" id="r-notes" maxlength="500" placeholder="مثلاً: أقدر أجي بعد العصر أو في الويكند"></textarea>' +
        '<div class="hint">هي بس بتتكتب مع بياناتك، مش بتظهر لحد.</div></div>' +
      '<div class="banner banner-info small">بكده خلصت. تقدر بعدين تضيف منطقتك ووزنك وتاريخ آخر تبرع من «حسابي».<br>رقمك مش بيظهر لأي حد، وبيتبعت بس للمستشفى اللي تختار تساعدها.</div>' +
      '<div id="r-err"></div>' +
      '<button class="btn btn-lg btn-block" id="r-go">إنشاء الحساب</button>' +
    '</div>';

    var hospForm = '<div class="stack">' +
      field('اسم المستشفى أو بنك الدم', inp('h-org', { ph: 'مثلاً: مستشفى أسيوط الجامعي', maxlen: 60 })) +
      '<div class="grid-2">' +
        '<div class="field"><label class="label" for="h-kind">النوع</label><select class="select" id="h-kind">' +
          '<option value="hospital">مستشفى</option><option value="bloodbank">بنك دم</option><option value="center">مركز تجميع</option></select></div>' +
        '<div class="field"><label class="label">المحافظة</label>' + govSelect('h-gov', '') + '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        field('المنطقة', inp('h-area', { maxlen: 60 })) +
        field('رقم التواصل للطلبات', inp('h-contact', { mode: 'tel', ph: '01xxxxxxxxx', maxlen: 11 })) +
      '</div>' +
      field('العنوان بالتفصيل', inp('h-address', { ph: 'الشارع، أقرب علامة', maxlen: 200 })) +
      field('رقم الترخيص / كود المنشأة (اختياري)', inp('h-license', { maxlen: 40 })) +
      '<div class="divider"></div>' +
      field('رقم الموبايل للدخول', inp('h-phone', { mode: 'tel', ph: '01xxxxxxxxx', ac: 'tel', maxlen: 11 })) +
      field('كلمة السر', inp('h-pass', { type: 'password', ac: 'new-password' })) +
      '<div class="banner banner-warn small"><b>الحساب بيتفعّل من إدارة المنصة.</b> بعد المراجعة تقدر تنشر طلبات دم موثّقة، وده اللي بيمنع الطلبات الكاذبة.</div>' +
      '<div id="r-err"></div>' +
      '<button class="btn btn-lg btn-block" id="r-go">إنشاء حساب المستشفى</button>' +
    '</div>';

    mount('<div class="stack">' +
      '<div><h1 style="font-size:21px;font-weight:800">حساب جديد</h1>' +
      '<div class="small muted">اختار نوع الحساب واملأ البيانات.</div></div>' +
      '<div class="card stack">' + seg + (isHosp ? hospForm : donorForm) + '</div>' +
    '</div>');

    Array.prototype.forEach.call(document.querySelectorAll('.seg button'), function (b) {
      b.addEventListener('click', function () { go('#/register/' + b.getAttribute('data-k')); });
    });
    var picked = wireTypePicker('');
    /* جاي من استعداد زائر على نفس الطلب؟ الاسم والرقم اللي كتبهم بنفسه بنملّيهم —
       كان بيتبعت لفورم فاضي تمامًا ويكتبهم تاني (جولة ٢٣٤) */
    if (!isHosp && backTo) {
      var draft = pledgeStore()[backTo];
      if (draft) {
        if ($('#r-name') && !$('#r-name').value && draft.name) $('#r-name').value = draft.name;
        if ($('#r-phone') && !$('#r-phone').value && draft.phone) $('#r-phone').value = draft.phone;
      }
    }

    $('#r-go').addEventListener('click', function () {
      var b = this, err = $('#r-err'); err.innerHTML = '';
      ['#r-name', '#r-phone', '#r-pass', '#r-gov', '#h-org', '#h-gov', '#h-address', '#h-contact', '#h-phone', '#h-pass'].forEach(function (sel) { markInvalid(sel, null, false); });
      var formDone = busy(b, 'ثانية واحدة...');
      function fail(m, fid) {
        var extra = (m.indexOf('متسجل') !== -1) ? ' <a href="#/login" style="color:inherit;text-decoration:underline;font-weight:800">ادخل بحسابك</a>' : '';
        err.innerHTML = errBox(m, extra);
        if (fid) markInvalid(fid, err, true);
        err.scrollIntoView({ block: 'center' });
        formDone();
      }
      var p;
      if (isHosp) {
        p = {
          p_phone: $('#h-phone').value.trim(), p_password: $('#h-pass').value,
          p_org: $('#h-org').value.trim(), p_kind: $('#h-kind').value,
          p_gov: $('#h-gov').value, p_area: $('#h-area').value.trim(),
          p_address: $('#h-address').value.trim(), p_contact: $('#h-contact').value.trim(),
          p_license: $('#h-license').value.trim()
        };
        if (!p.p_org) return fail('اكتب اسم المستشفى', '#h-org');
        if (!p.p_gov) return fail('اختار المحافظة', '#h-gov');
        if (!p.p_address) return fail('اكتب العنوان', '#h-address');
        if (!validAnyPhone(p.p_contact)) return fail('رقم التواصل: ' + phoneError(p.p_contact), '#h-contact');
        /* رقم الدخول وكلمة السر كانوا بيتحققوا على السيرفر بس — الخطأ كان بيطلع في صندوق
           عام من غير ما يعلّم الخانة الغلط، عكس فورم المتبرع */
        if (!validAnyPhone(p.p_phone)) return fail('رقم الموبايل للدخول: ' + phoneError(p.p_phone), '#h-phone');
        if (!p.p_password || p.p_password.length < 6) return fail('كلمة السر ٦ حروف على الأقل', '#h-pass');
      } else {
        p = {
          p_phone: $('#r-phone').value.trim(), p_password: $('#r-pass').value,
          p_name: $('#r-name').value.trim(), p_blood: picked(),
          p_gov: $('#r-gov').value, p_area: '',
          p_birth_year: null, p_weight: null,
          p_last_donation: null, p_notes: $('#r-notes').value.trim()
        };
        if (!p.p_name) return fail('اكتب اسمك', '#r-name');
        if (!p.p_blood) return fail('اختار فصيلة الدم');
        if (!p.p_gov) return fail('اختار المحافظة', '#r-gov');
        if (!validAnyPhone(p.p_phone)) return fail(phoneError(p.p_phone), '#r-phone');
        if (!p.p_password || p.p_password.length < 6) return fail('كلمة السر ٦ حروف على الأقل', '#r-pass');
      }
      rpc(isHosp ? 'bd_register_hospital' : 'bd_register_donor', p).then(function (res) {
        if (!res || !res.ok) return fail(res && res.error ? res.error : 'مش قادر أسجل', (res && res.error && res.error.indexOf('متسجل') !== -1) ? (isHosp ? '#h-phone' : '#r-phone') : null);
        saveToken(res.token); setMe(res.user);
        claimMyPledges();   /* استعداد الزائر اللي اتعمل من نفس المتصفح */
        renderTabs();
        fetchNotifs({});
        if (isHosp) {
          toast('اتسجلت. حسابك مستني تفعيل من الإدارة');
          go('#/hospital', true);
        } else if (backTo) {
          toast('أهلاً بيك. حسابك جاهز — تقدر تسجل استعدادك في الطلب ده');
          go('#/q/' + backTo, true);
        } else {
          toast('أهلاً بيك. حسابك جاهز');
          go('#/welcome', true);
        }
      }, function (e) { fail(errText(e)); });
    });
  }

  /* ---------------- حسابي ---------------- */
  /* جولة ٣٠٧: طلب حذف الحساب من داخل التطبيق — سياسة الخصوصية كانت بتوعد بيه
     ومكانش ليه أي طريق. الطلب بيتسجل للإدارة، والأدمن هو اللي ينفّذ الحذف. */
  function deletionSheet() {
    if (!state.token) { go('#/login'); return; }
    openSheet('<h2>طلب حذف حسابك</h2>' +
      '<div class="small muted" style="margin:6px 0 12px">الحذف بيشيل حسابك وبياناتك نهائيًا، ورقمك بيتشال من سجلات الاستعداد اللي سجلتها عند المستشفيات. ' +
      'الطلب بيوصل لإدارة المنصة، وهي بتنفّذ الحذف وترد عليك.</div>' +
      '<div class="field" style="margin-bottom:12px"><label class="label" for="del-why">سبب الطلب (اختياري)</label>' +
      '<input class="input" id="del-why" maxlength="200" placeholder="مثلاً: مش محتاج الحساب"></div>' +
      '<div id="del-err"></div>' +
      '<div class="sheet-actions"><button class="btn btn-lg btn-block" id="del-go">ابعت طلب الحذف</button>' +
      '<button class="btn btn-ghost btn-block mt-6" id="del-cancel">رجوع</button></div>');
    $('#del-cancel').addEventListener('click', closeSheet);
    $('#del-go').addEventListener('click', function () {
      var btn = this;
      var why = ($('#del-why') && $('#del-why').value.trim()) || '';
      var done = busy(btn, 'بيبعت...');
      rpc('bd_request_deletion', { p_token: state.token, p_reason: why }).then(function (res) {
        done();
        if (!res || !res.ok) { $('#del-err').innerHTML = errBox((res && res.error) || 'مش قادر أسجل الطلب', '', 'margin-top:10px'); return; }
        closeSheet();
        toast(res.message || 'طلبك اتسجل');
        if (state.me) { state.me.deletion_pending = true; }
        if (location.hash === '#/me') renderMe(); else if (location.hash === '#/hospital') renderHospital();
      }, function (e) {
        done();
        $('#del-err').innerHTML = errBox(errText(e), '', 'margin-top:10px');
      });
    });
  }

  function deletionRowHTML() {
    if (state.me && state.me.deletion_pending) {
      return '<div class="card banner banner-warn small" style="margin-top:12px">' +
        '<b>طلب حذف حسابك مسجل.</b> الإدارة هتحذف حسابك وترد عليك. لو غيرت رأيك، كلم الإدارة قبل الحذف.</div>';
    }
    return '<div class="center" style="margin-top:14px">' +
      '<button class="btn btn-ghost btn-sm" id="del-ask" style="font-size:12.5px">طلب حذف حسابي</button></div>';
  }

  function renderMe() {
    if (!state.me && state.token && !state.booted) { loadingBox(); return; }
    if (!state.me && state.token && meFailed) { offlineCard(renderMe); return; }
    if (!state.me) {
      mount('<div class="stack">' +
        '<div class="card">' +
          '<div class="center" style="padding:8px 0 14px">' +
            '<div class="brand-mark" style="margin:0 auto 12px;width:52px;height:52px;border-radius:16px">' +
            '<svg viewBox="0 0 24 24" fill="none" style="width:28px;height:28px"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" fill="currentColor"/><path d="M12 10.6v6M9 13.6h6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg></div>' +
            '<h1 style="font-size:17px;margin:0">سجّل حسابك</h1>' +
            '<div class="small muted mt-4">حساب المتبرع بيوريك الطلبات المتوافقة مع فصيلتك في محافظتك، وحساب المستشفى بيسمح بنشر طلبات موثّقة.</div>' +
          '</div>' +
          '<div class="stack">' +
            '<a class="btn btn-lg btn-block" href="#/register/donor">تسجيل متبرع</a>' +
            '<a class="btn btn-block btn-outline" href="#/register/hospital">تسجيل مستشفى / بنك دم</a>' +
            '<a class="btn btn-block btn-ghost" href="#/login">عندي حساب — دخول</a>' +
          '</div>' +
        '</div>' +
        '<div class="card banner banner-info"><b>ليه حساب؟</b><div class="small mt-4">عشان الطلبات توصلك على طول حسب فصيلتك ومحافظتك، وعشان المستشفى تعرف إنك متبرع حقيقي.</div></div>' +
      '</div>');
      return;
    }
    if (isHospital()) { go('#/hospital'); return; }
    renderDonorHome();
  }

  function renderDonorHome() {
    var g = paintGen;
    var failed = false;
    loadingBox();
    donorHomeData().then(function (out) {
      if (!alive(g)) return;
      failed = out.failed;
      var res = out.res;
      if (sessionGone(res[0]) || sessionGone(res[1])) { noteSessionGone(); return; }
      var m = res[0] || {}, pledges = (res[1] && res[1].pledges) || [];
      var myTotal = (res[1] && res[1].total) || pledges.length;
      var moreMine = myTotal > pledges.length
        ? '<div class="card banner banner-info small">بيظهر أحدث ' + countLabel(pledges.length, 'استعداد واحد', 'استعدادين', '%n استعدادات', '%n استعداد') + ' من إجمالي ' + arNum(myTotal) + '.</div>'
        : '';
      var me = state.me;
      /* ممكن الجلسة تقع في نص الطلب — بدل ما الصفحة ترمي استثناء وتفضل فاضية */
      if (!me) { renderMe(); return; }
      var reqs = m.requests || [];
      /* العدد من السيرفر: القايمة بترجّع ٦٠ كحد أقصى، فالعدد الحقيقي ممكن يكون أكبر
         (كان بيعرض عدد الصفوف، فمحافظة مزدحمة تشوف رقم أقل من الحقيقة — جولة ٢٤٠) */
      var matchN = (typeof m.total === 'number') ? m.total : reqs.length;
      var elig = me.can_donate
        ? '<span class="pill pill-open"><span class="pill-dot"></span>تقدر تتبرع دلوقتي</span>'
        : '<span class="pill pill-urgent"><span class="pill-dot"></span>' + blockedTitle(me) + '</span>';

      var offline = '<div class="card">' + errBox('مفيش اتصال بالإنترنت — مش قادرين نجيب بياناتك دلوقتي.') +
        '<div class="mt-12"><button class="btn btn-soft btn-block" id="me-retry">جرب تاني</button></div></div>';
      var plist = failed ? offline
        : pledges.length
        ? '<div class="card flush">' + pledges.map(function (p) {
            var r = p.request || {};
            return '<a class="rowitem" href="#/q/' + r.id + '">' + typeBadge(r.blood_type, 'sm') +
              '<div class="grow"><div class="t1">' + esc(r.hospital_name || '') + '</div>' +
              '<div class="t2">' + esc(r.governorate || '') + ' · ' + timeAgo(p.created_at) + '</div></div>' +
              statusPill(r.status) + '</a>';
          }).join('') + '</div>'
        /* حالة فاضية من غير أي زرار كانت طريق مسدود — بنودّيه على الطلبات (جولة ٢٢٦) */
        : '<div class="card center small muted" style="padding:18px">لسه ما سجلتش استعدادك في أي طلب.' +
          '<div class="mt-12"><a class="btn btn-soft btn-sm" href="#/requests">شوف الطلبات المفتوحة</a></div></div>';

      mount('<div class="stack">' +
        '<h1 class="sr-only">حسابي</h1>' +
        '<div class="card">' +
          '<div class="row">' + typeBadge(me.blood_type, 'lg') +
            '<div class="grow"><div style="font-size:17px;font-weight:800">' + esc(me.name) + '</div>' +
            '<div class="small muted">' + esc(me.governorate) + (me.area ? ' — ' + esc(me.area) : '') + '</div></div>' +
            '<button class="icon-btn" id="d-edit" aria-label="تعديل البيانات"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20h4l10-10-4-4L4 16v4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>' +
          '</div>' +
          '<div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px">' + elig +
            '<span class="pill" dir="ltr">' + esc(prettyPhone(me.phone)) + '</span>' +
            (me.last_donation ? '<span class="pill">آخر تبرع: ' + arDate(me.last_donation) + '</span>' : '<span class="pill">مفيش تبرع مسجل</span>') +
          '</div>' +
          /* السبب من السيرفر: انتظار ٩٠ يوم، أو السن، أو الوزن — قبل كده كانت الرسالة
             بتقول «بعد ٠ يوم» لمتبرع ممنوع بسبب سنه */
          (me.can_donate ? '' : '<div class="banner banner-warn small mt-12">' + blockedText(me) + '</div>') +
        '</div>' +
        (reqs.length
          /* الرقم ده لكل المحافظات (طلبات متوافقة مع فصيلتك)، فلازم اللينك يفتح القايمة
             من غير فلتر المحافظة الافتراضي — وإلا المتبرع يشوف رقم وميلاقيش زيه */
          ? '<a class="card row" href="#/requests/all" id="see-matches" style="gap:10px;align-items:center;justify-content:space-between;font-size:14px;font-weight:700">' +
              '<span>' + arNum(matchN) + ' ' + (me.can_donate
                ? arCount(matchN, 'طلب تقدر تساعد فيه', 'طلبين تقدر تساعد فيهم', 'طلبات تقدر تساعد فيها', 'طلب تقدر تساعد فيه') + ' بفصيلتك ' + esc(me.blood_type)
                : arCount(matchN, 'طلب متوافق', 'طلبين متوافقين', 'طلبات متوافقة', 'طلب متوافق') + ' مع فصيلة ' + esc(me.blood_type)) +
              '</span><span style="color:var(--red)">‹</span></a>'
          : '') +
        '<div class="section-title"><h2>استعداداتي</h2></div>' +
        moreMine + plist +
        '<div class="grid-2 mt-6">' +
          '<button class="btn btn-outline" id="d-pass">تغيير كلمة السر</button>' +
          '<button class="btn btn-ghost" id="d-out">خروج</button>' +
        '</div>' +
        deletionRowHTML() +
      '</div>');

      var sm = $('#see-matches');
      if (sm) sm.addEventListener('click', function () { filters = { type: '', gov: '' }; govDefaulted = true; });
      $('#d-edit').addEventListener('click', function () { donorEditSheet(); });
      $('#d-pass').addEventListener('click', changePassSheet);
      $('#d-out').addEventListener('click', logout);
      var dAsk = $('#del-ask');
      if (dAsk) dAsk.addEventListener('click', deletionSheet);
      var mr = $('#me-retry');
      if (mr) mr.addEventListener('click', function () { renderDonorHome(); });
    });
  }

  function donorEditSheet() {
    var me = state.me;
    openSheet('<h2>تعديل بياناتي</h2>' +
      '<div class="stack mt-12">' +
        field('الاسم', inp('e-name', { value: me.name, maxlen: 60 })) +
        '<div class="field"><label class="label">فصيلة الدم</label>' + typePicker(me.blood_type) + '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">المحافظة</label>' + govSelect('e-gov', me.governorate) + '</div>' +
          field('المنطقة', inp('e-area', { value: me.area || '', maxlen: 60 })) +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">سنة الميلاد</label>' + yearsSelect('e-year', me.birth_year) + '</div>' +
          field('الوزن', inp('e-weight', { mode: 'numeric', value: me.weight || '' })) +
        '</div>' +
        field('آخر تبرع', inp('e-last', { type: 'date', max: todayISO(), value: me.last_donation || '' })) +
        '<div class="field"><label class="label" for="e-notes">ملاحظة (اختياري)</label>' +
          '<textarea class="input" id="e-notes" maxlength="500" placeholder="مثلاً: أقدر أجي بعد العصر">' + esc(me.notes || '') + '</textarea>' +
          '<div class="hint">هي بس بتتكتب مع بياناتك، مش بتظهر لحد.</div></div>' +
          '<div class="hint">كل ما تسجل تبرع جديد، المنصة تحسب لك الميعاد المسموح للتبرع اللي بعده.</div>' +
        '<div id="e-err"></div>' +
      '</div>' +
      '<div class="sheet-actions"><button class="btn btn-lg btn-block" id="e-go">حفظ</button></div>');
    var picked = wireTypePicker(me.blood_type);
    $('#e-go').addEventListener('click', function () {
      var b = this, err = $('#e-err'); err.innerHTML = '';
      var gov = $('#e-gov').value;
      if (!gov) { err.innerHTML = errBox('اختار المحافظة'); return; }
      /* الوزن: نتأكد منه هنا قبل ما نروح للسيرفر، ونعلّم الخانة نفسها
         (كانت بترجع رسالة عامة في صندوق تحت الفورم من غير ما تعرف الخانة الغلط) */
      markInvalid('#e-weight', null, false);
      var wRaw = toLatin($('#e-weight').value.trim());
      var wVal = wRaw ? parseInt(wRaw, 10) : null;
      if (wRaw && (!wVal || wVal < 50 || wVal > 300)) {
        err.innerHTML = errBox('الوزن لازم يكون بين ٥٠ و٣٠٠ كيلو');
        markInvalid('#e-weight', err, true);
        return;
      }
      var saveDone = busy(b, 'ثانية واحدة...');
      rpc('bd_update_donor', {
        p_token: state.token, p_name: $('#e-name').value.trim(), p_blood: picked(),
        p_gov: gov, p_area: $('#e-area').value.trim(),
        p_birth_year: $('#e-year').value ? parseInt($('#e-year').value, 10) : null,
        p_weight: wVal,
        p_last_donation: $('#e-last').value || null, p_notes: $('#e-notes').value.trim()
      }).then(function (res) {
        if (!res || !res.ok) {
          saveDone();
          err.innerHTML = errBox(res && res.error ? res.error : 'مش قادر أحفظ');
          return;
        }
        setMe(res.user); closeSheet(); toast('اتحفظ'); renderDonorHome();
      }, function (e) {
        saveDone();
        err.innerHTML = errBox(errText(e));
      });
    });
  }

  /* تغيير كلمة السر — نفس الشاشة للمتبرع والمستشفى */
  function changePassSheet() {
    openSheet('<h2>تغيير كلمة السر</h2>' +
      '<p class="small muted" style="margin:6px 0 14px">بعد ما تتغير، أي جهاز تاني داخل بحسابك هيخرج، والجهاز ده هيفضل داخل.</p>' +
      '<div class="stack">' +
        field('كلمة السر الحالية', inp('pw-old', { type: 'password', ac: 'current-password' })) +
        field('كلمة السر الجديدة', inp('pw-new', { type: 'password', ac: 'new-password' })) +
        field('تأكيد كلمة السر الجديدة', inp('pw-new2', { type: 'password', ac: 'new-password' })) +
        '<div class="hint">٦ حروف أو أرقام على الأقل، ومختلفة عن القديمة.</div>' +
        '<div id="pw-err"></div>' +
      '</div>' +
      '<div class="sheet-actions"><button class="btn btn-lg btn-block" id="pw-go">حفظ كلمة السر الجديدة</button></div>');
    var b = $('#pw-go');
    function submit() {
      var err = $('#pw-err'); err.innerHTML = '';
      var problem = passProblem($('#pw-old').value, $('#pw-new').value, $('#pw-new2').value);
      if (problem) { err.innerHTML = errBox(problem); return; }
      var done = busy(b, 'بيتغير...');
      rpc('bd_change_password', { p_token: state.token, p_old: $('#pw-old').value, p_new: $('#pw-new').value })
        .then(function (res) {
          if (!res || !res.ok) {
            done();
            err.innerHTML = errBox(res && res.error ? res.error : 'مش قادر أغيّر كلمة السر');
            return;
          }
          closeSheet();
          toast('اتغيرت كلمة السر');
        }, function (e) {
          done();
          err.innerHTML = errBox(errText(e));
        });
    }
    b.addEventListener('click', submit);
    $('#pw-new2').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  /* ---------------- لوحة المستشفى ---------------- */
  function pendingCard(me) {
    return '<div class="card">' +
      '<div style="font-size:16.5px;font-weight:800">حسابك مستني تفعيل من إدارة «دم»</div>' +
      '<div class="small muted" style="margin:6px 0 12px">مفيش حاجة تانية تعملها من هنا دلوقتي. اللي بيحصل بعد كده:</div>' +
      '<div class="stack" style="gap:9px;font-size:13.5px;line-height:1.6">' +
        '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill">١</span><span>الإدارة بتراجع اسم المستشفى ورقم الترخيص اللي كتبتهم.</span></div>' +
        '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill">٢</span><span>لو محتاجين أي حاجة، هنكلمك على <span dir="ltr">' + esc(prettyPhone(me.contact_phone || me.phone)) + '</span>.</span></div>' +
        '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill">٣</span><span>أول ما يتفعّل حسابك، هتقدر تنشر طلبات وتظهر للمتبرعين على طول.</span></div>' +
      '</div>' +
      '<div class="tiny muted mt-12">التفعيل هو اللي بيخلي المتبرعين يثقوا إن الطلب من مستشفى حقيقية.</div>' +
    '</div>';
  }

  /* ربط أزرار كروت الطلبات + زر «شوف المزيد». كل زرار بيتربط مرة واحدة بس. */
  function wireHospitalCards(total, shown, cardFn) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pledges]'), function (b) {
      if (b.__wired) return; b.__wired = true;
      b.addEventListener('click', function () { pledgesSheet(b.getAttribute('data-pledges')); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
      if (b.__wired) return; b.__wired = true;
      b.addEventListener('click', function () {
        closeRequest(b.getAttribute('data-close'), parseInt(b.getAttribute('data-pl') || '0', 10));
      });
    });
    var hm = $('#h-more');
    if (hm && !hm.__wired) {
      hm.__wired = true;
      hm.addEventListener('click', function () {
        var done = busy(hm, 'بنجيب...');
        /* offset من عدد الصفوف اللي وصلت من السيرفر: المكرر اللي بنشيله بيقلّل
           عدد الكروت على الشاشة، فلو حسبنا بيه بنفضل نطلب نفس الصفحة */
        var offset = hFetched || shown;
        rpc('bd_my_requests', { p_token: state.token, p_limit: 30, p_offset: offset, p_status: hFilter }).then(function (r2) {
          done();
          /* نفس مشكلة القايمة العامة: لو طلب جديد اتنشر فوق بين الصفحتين،
             الـoffset بيتزحزح والصفحة اللي بعدها بترجع طلب معروض. بنشيل المكرر
             بالـid من اللي متعرض في الشاشة قبل ما نضيف. */
          var seenIds = {};
          Array.prototype.forEach.call(document.querySelectorAll('#h-list [data-pledges]'), function (b) {
            seenIds[b.getAttribute('data-pledges')] = 1;
          });
          var rows = (r2 && r2.requests) || [];
          hFetched = offset + rows.length;
          var more = L.excludeIds(rows, seenIds);
          var holder = document.getElementById('h-list');
          if (holder && more.length) holder.insertAdjacentHTML('beforeend', more.map(cardFn).join(''));
          var newShown = offset + more.length;
          var total2 = (r2 && typeof r2.total === 'number') ? r2.total : total;
          if (newShown >= total2 || !more.length) {
            if (hm.parentNode) hm.parentNode.removeChild(hm);
          } else {
            hm.textContent = 'شوف طلبات أقدم (' + arNum(total2 - newShown) + ')';
            hm.__wired = false;
          }
          wireHospitalCards(total2, newShown, cardFn);
        }, function () { done(); toast(MSG_MORE_FAIL); });
      });
    }
  }

  /* زر «شوف طلبات أقدم» في لوحة المستشفى — القايمة بقت بصفحات (٣٠) */
  function moreReqsHTML(shown, total) {
    if (shown >= total) return '';
    return '<button class="btn btn-soft btn-block mt-10" id="h-more">شوف طلبات أقدم (' + arNum(total - shown) + ')</button>';
  }

  var hFilter = '';   /* فلتر حالة الطلبات في لوحة المستشفى: '' | open | fulfilled | closed */
  var hFetched = 0;   /* كام صف وصل من السيرفر في القايمة دي (للـoffset) */

  function renderHospital() {
    if (!state.me && state.token && !state.booted) { loadingBox(); return; }
    if (!state.me && state.token && meFailed) { offlineCard(renderHospital); return; }
    if (!state.me) { go('#/login'); return; }
    if (!isHospital()) { go('#/me'); return; }
    var g = paintGen;
    loadingBox();
    hospitalData(hFilter).then(function (res) {
      if (!alive(g)) return;
      if (sessionGone(res)) { noteSessionGone(); return; }
      /* الرسم اتفصل في paintHospital عشان نقدر نرسم من رد جاهز بعد النشر */
      paintHospital(res);
    }, function (e) {
      if (!alive(g)) return;
      /* النت قطع في لوحة المستشفى: قبل كده كانت شاشة خطأ من غير أي زرار —
         المستشفى كان لازم يقفل الصفحة ويفتحها تاني. بقى فيه «جرب تاني» زي
         قايمة الطلبات وصفحة الطلب (جولة ٢١٣) */
      mount('<div class="card">' + errBox(errText(e)) +
        '<div class="mt-12"><button class="btn btn-soft btn-block" id="h-retry">جرب تاني</button></div></div>');
      var hr = $('#h-retry');
      if (hr) hr.addEventListener('click', function () { renderHospital(); });
    });
  }

  /* رسم لوحة المستشفى من رد جاهز: بعد «نشر الطلب» السيرفر بيرجّع الطلب الجديد
     في نفس الرد، فنرسم بيه على طول بدل نداء تاني (~٧٧٠ مللي). */
  var lastHospitalRes = null;
  /* نرسم ونسجّل الرد في الكاش كمان — عشان لو الراوتر رسم الصفحة تاني بعد
     قفل الشيت، ما يعملش نداء جديد (فقط في الفلتر اللي احنا واقفين عليه). */
  function seedHospital(res) {
    var key = hFilter || '';
    hospCache[key] = { at: Date.now(), res: res };
    paintHospital(res);
  }
  function paintHospital(res) {
      lastHospitalRes = res;
      var reqs = (res && res.requests) || [];
      hFetched = reqs.length;
      var me = state.me;
      /* الأرقام من السيرفر (على كل الطلبات) — القايمة بقت بصفحات فمينفعش نحسبها منها */
      var open = (res && typeof res.open === 'number') ? res.open : reqs.filter(function (r) { return r.status === 'open'; }).length;
      var totalPledges = (res && typeof res.pledges === 'number') ? res.pledges
        : reqs.reduce(function (a, r) { return a + (r.pledges || 0); }, 0);
      var reqTotal = (res && typeof res.total === 'number') ? res.total : reqs.length;

      function hCard(r) {
        return '<div class="card">' +
          '<div class="row-between" style="align-items:flex-start">' +
            '<div class="row">' + typeBadge(r.blood_type) +
              '<div><div style="font-weight:800">محتاجين ' + unitsText(r.units) + '</div>' +
              '<div class="tiny muted">' + timeAgo(r.created_at) + (r.area ? ' · ' + esc(r.area) : '') + '</div></div>' +
            '</div>' +
            '<div class="row" style="gap:6px;align-items:center">' + statusPill(r.status) +
              /* مشاركة الطلب من اللوحة على طول، بدل ما يفتح صفحة الطلب عشان ياخد اللينك */
              '<a class="icon-btn wa" target="_blank" rel="noopener" aria-label="مشاركة الطلب على واتساب"' +
                ' href="https://wa.me/?text=' + encodeURIComponent(requestShareText(r, requestURL(r.id))) + '">' +
                '<svg viewBox="0 0 24 24" fill="currentColor" style="width:18px;height:18px"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-2.3-.2-4.4-2.1-1.8-1.6-2.4-3.3-2.5-3.8-.1-.5.5-1.5 1-1.8.2-.1.4-.1.6-.1h.4c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.2-.3.3-.1.6.2.3.7 1.1 1.5 1.8.9.8 1.6 1 1.9 1.1.2.1.4 0 .5-.1l.7-.8c.2-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3 0 .1 0 .6-.2 1.1Z"/></svg></a>' +
            '</div>' +
          '</div>' +
          '<div class="req-tags mt-10">' + urgencyPill(r.urgency) +
            /* بعد ما بقى مسموح يسجل أي فصيلة، لازم المستشفى تعرف كام واحد فيهم ينفع فعلًا */
            '<span class="pill">' + countLabel(r.pledges || 0, 'متبرع سجل', 'متبرعين سجلوا', 'متبرعين سجلوا', 'متبرع سجل') +
              ((typeof r.pledges_ok === 'number' && r.pledges_ok < (r.pledges || 0))
                ? ' · ' + countLabel(r.pledges_ok, 'متوافق', 'متوافقين', 'متوافقين', 'متوافق') : '') +
              /* «متوافق» مش معناه «جاهز» — واحد وزنه أقل من ٥٠ أو لسه متبرع قريب مش هينفع */
              (r.pledges_ready ? ' · ' + countLabel(r.pledges_ready, 'جاهز', 'جاهزين', 'جاهزين', 'جاهز') : '') + '</span>' +
            (r.status === 'open' && (r.pledges || 0) >= r.units ? '<span class="pill pill-open">اتغطى — تقدر تقفله</span>' : '') + '</div>' +
          '<div class="grid-2 mt-12">' +
            '<button class="btn btn-sm btn-soft" data-pledges="' + r.id + '">المتبرعين' + (r.pledges ? ' (' + arNum(r.pledges) + ')' : '') + '</button>' +
            (r.status === 'open'
              ? '<button class="btn btn-sm ' + ((r.pledges || 0) >= r.units ? 'btn-soft' : 'btn-outline') + '" data-close="' + r.id + '" data-pl="' + (r.pledges || 0) + '">اقفل الطلب</button>'
              : '<a class="btn btn-sm btn-outline" href="#/q/' + r.id + '">صفحة الطلب</a>') +
          '</div>' +
        '</div>';
      }
      var cards = reqs.length
        ? '<div id="h-list" class="stack">' + reqs.map(hCard).join('') + '</div>' + moreReqsHTML(reqs.length, reqTotal)
        : '<div class="card">' + emptyBox(hFilter ? 'مفيش طلبات في الحالة دي' : 'مفيش طلبات لسه',
            hFilter ? 'جرّب «الكل» أو حالة تانية.'
                    : (me.verified ? 'اضغط «+ طلب دم جديد» فوق، والطلب هيظهر للمتبرعين المتوافقين في نفس المحافظة.'
                                   : 'أول ما يتفعّل حسابك هتقدر تنشر طلبات.')) + '</div>';

      mount('<div class="stack">' +
        '<h1 class="sr-only">حساب المستشفى وطلباتي</h1>' +
        '<div class="card">' +
          '<div class="row">' +
            '<span class="type lg" style="font-size:12px">' +
              '<svg viewBox="0 0 24 24" fill="none" style="width:26px;height:26px"><path d="M4 21V8.5L12 4l8 4.5V21" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 10.5v6M9 13.5h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>' +
            '<div class="grow"><div style="font-size:17px;font-weight:800">' + esc(me.org_name || me.name) + '</div>' +
            '<div class="small muted">' + esc(me.governorate) + (me.area ? ' — ' + esc(me.area) : '') + '</div></div>' +
            '<button class="icon-btn" id="h-edit" aria-label="تعديل بيانات المستشفى"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20h4l10-10-4-4L4 16v4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>' +
          '</div>' +
          '<div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px">' +
            (me.verified ? '<span class="pill pill-open"><span class="pill-dot"></span>حساب موثّق</span>'
                         : '<span class="pill pill-urgent"><span class="pill-dot"></span>مستني تفعيل</span>') +
            /* «٣ طلب مفتوح» غلط — بنجمع على قد الرقم زي باقي الشاشات */
            '<span class="pill">' + countLabel(open, 'طلب مفتوح', 'طلبين مفتوحين', 'طلبات مفتوحة', 'طلب مفتوح') + '</span>' +
            '<span class="pill">' + countLabel(totalPledges, 'متبرع', 'متبرعين', 'متبرعين', 'متبرع') + '</span>' +
          '</div>' +
        '</div>' +

        (me.verified ? '<button class="btn btn-lg btn-block" id="h-new">+ طلب دم جديد</button>' : pendingCard(me)) +

        '<div class="section-title"><h2>طلباتي</h2></div>' +
        /* فلتر الحالة: مستشفى عندها طلبات كتير محتاجة تشوف المفتوح لوحده */
        '<div class="chips" role="group" aria-label="فلتر حالة الطلبات">' +
          [['', 'الكل'], ['open', 'مفتوح'], ['fulfilled', 'اتغطى'], ['closed', 'مقفول']].map(function (f) {
            return '<button class="chip" data-hf="' + f[0] + '" aria-pressed="' + (hFilter === f[0] ? 'true' : 'false') + '">' + f[1] + '</button>';
          }).join('') +
        '</div>' +
        cards +
        '<div class="grid-2 mt-6">' +
          '<button class="btn btn-outline" id="h-passbtn">تغيير كلمة السر</button>' +
          '<button class="btn btn-ghost" id="h-out">خروج</button>' +
        '</div>' +
        deletionRowHTML() +
      '</div>');

      $('#h-edit').addEventListener('click', function () { hospitalEditSheet(); });
      $('#h-passbtn').addEventListener('click', changePassSheet);
      $('#h-out').addEventListener('click', logout);
      var hAsk = $('#del-ask');
      if (hAsk) hAsk.addEventListener('click', deletionSheet);
      Array.prototype.forEach.call(document.querySelectorAll('[data-hf]'), function (b) {
        b.addEventListener('click', function () {
          var v = b.getAttribute('data-hf');
          if (v === hFilter) return;
          hFilter = v;
          renderHospital();
        });
      });
      var hn = $('#h-new');
      if (hn) hn.addEventListener('click', newRequestSheet);
      wireHospitalCards(reqTotal, reqs.length, hCard);
      if (pendingPledge) {
        var want = pendingPledge; pendingPledge = null;
        var cardBtn = document.querySelector('[data-pledges="' + want + '"]');
        if (cardBtn) {
          cardBtn.scrollIntoView({ block: 'center' });
          pledgesSheet(want);
        } else if (hFilter) {
          /* الإشعار بيخص طلب مش ظاهر في الفلتر الحالي (مثلاً طلب مقفول وانت واقف
             على «مفتوح») — قبل كده كان الضغط على الإشعار مبيعملش أي حاجة.
             بنرجّع الفلتر لـ«الكل» ونفتح الطلب (جولة ٢٢١) */
          hFilter = '';
          pendingPledge = want;
          renderHospital();
        }
      }
  }

  function closeRequest(id, pledges) {
    /* المستشفى لازم يعرف مين هيتأثر بالتقفيل: المتبرعين اللي سجلوا هيوصلهم إشعار (جولة ٢١١) */
    var nPl = pledges || 0;
    openSheet('<h2>تقفيل الطلب</h2>' +
      '<p class="small muted" style="margin:6px 0 12px">اختار سبب التقفيل. الطلب المقفول مش هيظهر للمتبرعين تاني.</p>' +
      '<div class="card banner ' + (nPl ? 'banner-warn' : 'banner-info') + ' small" style="margin-bottom:12px">' +
        (nPl
          ? 'المتبرعين اللي سجلوا استعداد (' + arNum(nPl) + ') هيوصلهم إشعار إن الطلب اتقفل، ومش محتاجين يروحوا.'
          : 'مفيش متبرعين سجلوا على الطلب ده لسه — مش هيتبعت لحد إشعار.') +
      '</div>' +
      '<div class="stack">' +
        '<button class="btn btn-block" data-st="fulfilled">اتغطى — لقينا متبرعين</button>' +
        '<button class="btn btn-outline btn-block" data-st="closed">إلغاء الطلب</button>' +
        '<button class="btn btn-ghost btn-block" id="c-cancel">رجوع</button>' +
      '</div>' +
      '<div id="c-err"></div>');
    $('#c-cancel').addEventListener('click', closeSheet);
    var closing = false;
    var statusBtns = document.querySelectorAll('[data-st]');
    var closeDone = null;
    function unlock(msg) {
      closing = false;
      if (closeDone) { closeDone(); closeDone = null; }
      if (msg) $('#c-err').innerHTML = errBox(msg);
    }
    Array.prototype.forEach.call(statusBtns, function (b) {
      b.addEventListener('click', function () {
        if (closing) return;   /* ضغطة تانية مش هتبعت طلب تاني */
        closing = true;
        $('#c-err').innerHTML = '';
        closeDone = busy(b, 'بيتقفل...');
        Array.prototype.forEach.call(statusBtns, function (x) { if (x !== b) x.disabled = true; });
        rpc('bd_set_request_status', { p_token: state.token, p_id: id, p_status: b.getAttribute('data-st') })
          .then(function (res) {
            if (!res || !res.ok) { unlock(res && res.error ? res.error : 'مش قادر'); return; }
            closeSheet(); toast('اتقفل');
            /* الرد فيه الطلب بعد التقفيل: نحدّثه في الكاش ونرسم — بدل ما نعمل
               نداءين للوحة (واحد منهم كان جاي من الراوتر بعد قفل الشيت). */
            var fresh = res && res.request;
            var prev = lastHospitalRes;
            if (fresh && fresh.id && prev && (prev.requests || []).some(function (x) { return x.id === fresh.id; })) {
              var wasOpen = false;
              var list = (prev.requests || []).map(function (x) {
                if (x.id !== fresh.id) return x;
                wasOpen = x.status === 'open';
                return fresh;
              });
              /* لو الفلتر الحالي مش بيسمح بالحالة الجديدة، الطلب بيتشال من العرض */
              if (hFilter && hFilter !== fresh.status) {
                list = list.filter(function (x) { return x.id !== fresh.id; });
              }
              seedHospital({
                ok: true,
                requests: list,
                open: Math.max(0, (prev.open || 0) + (fresh.status === 'open' ? 1 : 0) - (wasOpen ? 1 : 0)),
                pledges: prev.pledges || 0,
                total: prev.total || list.length
              });
              return;
            }
            renderHospital();
          }, function (e) { unlock(errText(e)); });
      });
    });
  }

  function newRequestSheet() {
    var me = state.me;
    var idem = uuidv4();   /* ثابت طول ما البيانات ما بتتغيرش (حماية من التكرار) */
    var lastSig = '';      /* بصمة آخر محاولة نشر: لو البيانات اتغيرت بنولّد مفتاح جديد */
    openSheet('<h2>طلب دم جديد</h2>' +
      '<div class="stack mt-12">' +
        '<div class="field"><label class="label">الفصيلة المطلوبة</label>' + typePicker('') + '</div>' +
        '<div class="grid-2">' +
          field('عدد الأكياس', inp('n-units', { mode: 'numeric', value: 1 })) +
          '<div class="field"><label class="label" for="n-urg">درجة الاستعجال</label><select class="select" id="n-urg"><option value="normal">عادي</option><option value="urgent">مستعجل</option><option value="critical">حالة حرجة</option></select></div>' +
        '</div>' +
        field('لصالح مريض (اختياري)', inp('n-patient', { ph: 'اسم المريض أو رقم الملف', maxlen: 60 })) +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">المحافظة</label>' + govSelect('n-gov', me.governorate) + '</div>' +
          field('المنطقة', inp('n-area', { value: me.area || '', maxlen: 60 })) +
        '</div>' +
        field('العنوان', inp('n-address', { value: me.address || '', maxlen: 200 })) +
        field('رقم التواصل', inp('n-contact', { mode: 'tel', value: me.contact_phone || '', maxlen: 11 })) +
        '<div class="field"><label class="label">ملاحظات</label><textarea class="input" id="n-note" maxlength="500" placeholder="مثلاً: الحالة في الرعاية، محتاجين التبرع النهاردة"></textarea></div>' +
        '<div id="n-err"></div>' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-lg btn-block" id="n-go">نشر الطلب</button>' +
        '<div class="tiny muted center mt-6">الطلب هيتنشر باسم ' + esc(me.org_name || 'حساب المستشفى') +
          ' وهيبان لكل المتبرعين المتوافقين مع الفصيلة.</div>' +
      '</div>');
    var picked = wireTypePicker('');
    $('#n-go').addEventListener('click', function () {
      var b = this, err = $('#n-err'); err.innerHTML = '';
      var publishDone = null;
      function fail(m, fid) {
        err.innerHTML = errBox(m);
        if (fid) markInvalid(fid, err, true);
        if (publishDone) publishDone();
      }
      ['#n-units', '#n-address', '#n-contact'].forEach(function (sel) { markInvalid(sel, null, false); });
      if (!picked()) return fail('اختار الفصيلة');
      var units = parseInt(toLatin($('#n-units').value), 10);
      if (!units || units < 1) return fail('عدد الأكياس مش مظبوط', '#n-units');
      if (!$('#n-address').value.trim()) return fail('اكتب العنوان', '#n-address');
      if (!validAnyPhone($('#n-contact').value)) return fail(phoneError($('#n-contact').value), '#n-contact');
      publishDone = busy(b, 'بينشر...');
      var payload = {
        p_token: state.token, p_blood: picked(), p_units: units,
        p_patient: $('#n-patient').value.trim(), p_hospital_name: '',
        p_gov: $('#n-gov').value, p_area: $('#n-area').value.trim(),
        p_address: $('#n-address').value.trim(), p_contact: $('#n-contact').value.trim(),
        p_note: $('#n-note').value.trim(), p_urgency: $('#n-urg').value
      };
      /* مفتاح التكرار بيمنع نشر نسختين لو الإرسال اتكرر (نت قطع). لكن لو المستخدم
         **عدّل البيانات** بعد محاولة فاشلة، المفتاح القديم هيرجّع الطلب القديم
         ببياناته القديمة والسيرفر هيقول «تم» — يعني التعديل يضيع في صمت.
         فبنولّد مفتاح جديد أول ما البيانات تتغير. */
      var sig = JSON.stringify(payload);
      if (lastSig && sig !== lastSig) idem = uuidv4();
      lastSig = sig;
      payload.p_idem = idem;
      rpc('bd_create_request', payload).then(function (res) {
        if (!res || !res.ok) return fail(res && res.error ? res.error : 'مش قادر أنشر');
        closeSheet(); toast('الطلب اتنشر');
        /* السيرفر بيرجّع الطلب الجديد في نفس الرد: نحطه أول القايمة ونرسم على طول
           بدل نداء bd_my_requests تاني (~٧٧٠ مللي بعد كل نشر). */
        var fresh = res && res.request;
        if (fresh && fresh.id && lastHospitalRes && (hFilter === '' || hFilter === 'open') &&
            !((lastHospitalRes.requests || []).some(function (x) { return x.id === fresh.id; }))) {
          seedHospital({
            ok: true,
            requests: [fresh].concat(lastHospitalRes.requests || []),
            open: (lastHospitalRes.open || 0) + (fresh.status === 'open' ? 1 : 0),
            pledges: lastHospitalRes.pledges || 0,
            total: (lastHospitalRes.total || 0) + 1
          });
          return;
        }
        renderHospital();
      }, function (e) { fail(errText(e)); });
    });
  }

  function pledgesSheet(id) {
    openSheet('<h2>المتبرعين اللي سجلوا</h2><div id="pl-box" class="mt-12"><div class="spinner"></div></div>');
    /* القايمة بتتقسم صفحات: الطلب الحرج ممكن ياخد أكتر من ٢٠٠ استعداد، وكان
       الأقدمين (أول ناس سجلت) بيغيبوا خالص من غير طريقة توصلهم. */
    var PL_PAGE = PLEDGES_PAGE;
    var shown = [];
    var total = 0;
    var reqType = '';   /* فصيلة الطلب نفسه — بنقارن بيها فصيلة كل متبرع */
    var readyCount = 0; /* كام واحد فيهم يقدر يتبرع فعلًا دلوقتي */
    function plFail(msg) {
      if (!$('#pl-box')) return;
      $('#pl-box').innerHTML = errBox(msg) +
        '<div class="mt-12"><button class="btn btn-soft btn-block" id="pl-retry">جرب تاني</button></div>';
      $('#pl-retry').addEventListener('click', function () { pledgesSheet(id); });
    }
    function rowHTML(p) {
      /* الرقم بيتشال تلقائيًا بعد ٣٠ يوم من تقفيل الطلب (سياسة الخصوصية) */
      var phoneBit = p.scrubbed
        ? '<span class="muted">الرقم اتشال بعد ٣٠ يوم من تقفيل الطلب</span>'
        : '<span dir="ltr">' + esc(prettyPhone(p.phone)) + '</span>';
      /* فصيلة المتبرع لازم تبان هنا: بعد ما بقى ممكن يسجل استعداد متبرع بفصيلة
         مش متوافقة (مع تحذير)، المستشفى محتاجة تعرف مين يقدر يفيدها فعلًا. */
      /* تسجيل الاستعداد متاح لأي فصيلة (بقرار المنتج) مع تحذير للمتبرع، فالمستشفى
         محتاجة تعرف على طول مين فصيلته مش متوافقة قبل ما تكلم حد. */
      var mism = !!(p.blood_type && reqType && !canGiveTo(p.blood_type, reqType));
      /* المتوافق في الفصيلة مش بالضرورة يقدر يتبرع دلوقتي (وزن/سن/لسه ٩٠ يوم).
         المستشفى بتكلم واحد مش جاهز فترجع من غير حاجة — فبنقولها الحالة على الكارت. */
      /* على ٣٩٠px السطر الأول ما بياخدش غير ٣ بادجات قصيرة، فالنص الظاهر مختصر
         والسبب الكامل في aria-label (قارئ الشاشة بيسمعه، والشكل بيفضل مرتب) */
      var readyWhy = p.ready_reason === 'age' ? 'السن' : p.ready_reason === 'weight' ? 'الوزن' : 'لسه ' + arDays(p.days_left || 0);
      var readyBit = p.ready === true
        ? ' <span class="pill pill-open tiny">جاهز</span>'
        : p.ready === false
          ? ' <span class="pill tiny" aria-label="مش جاهز للتبرع — ' + esc(readyWhy) + '">' +
              (p.ready_reason === 'wait' ? 'لسه ' + arDays(p.days_left || 0) : 'مش جاهز') + '</span>'
          : '';
      return '<div class="rowitem" style="padding-inline:0">' +
        typeBadge(p.blood_type, 'sm') +
        '<div class="grow"><div class="t1">' + esc(p.name) + (p.registered ? ' <span class="pill pill-open tiny">مسجل</span>' : '') +
          (mism ? ' <span class="pill pill-urgent tiny">فصيلة مختلفة</span>' : '') + readyBit + '</div>' +
        /* وقت التسجيل الأول (المستشفى تعرف مين لسه جديد)، بعدين الرقم والملاحظة —
           الرقم لوحده LTR، والملاحظة العربية تفضل في سياق RTL */
        '<div class="t2">' + (p.created_at ? timeAgo(p.created_at) + ' · ' : '') +
          phoneBit + (p.note ? ' · ' + esc(p.note) : '') + '</div></div>' +
        (p.scrubbed ? '' : '<a class="icon-btn" href="tel:' + esc(normPhone(p.phone)) + '" aria-label="اتصال"><svg viewBox="0 0 24 24" fill="none"><path d="M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></a>') +
        (p.scrubbed ? '' : '<a class="icon-btn wa" target="_blank" rel="noopener" href="' + waLink(p.phone, 'بخصوص طلب الدم في ' + (state.me.org_name || 'مستشفانا')) + '" aria-label="واتساب"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-2.3-.2-4.4-2.1-1.8-1.6-2.4-3.3-2.5-3.8-.1-.5.5-1.5 1-1.8.2-.1.4-.1.6-.1h.4c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.2-.3.3-.1.6.2.3.7 1.1 1.5 1.8.9.8 1.6 1 1.9 1.1.2.1.4 0 .5-.1l.7-.8c.2-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3 0 .1 0 .6-.2 1.1Z"/></svg></a>') +
      '</div>';
    }
    function paint() {
      var box = $('#pl-box');
      if (!box) return;
      if (!shown.length) {
        box.innerHTML = '<div class="small muted center" style="padding:6px 0 14px">لسه محدش سجل استعداد. لو شاركت صفحة الطلب على واتساب، المتبرعين هيوصلوا أسرع.</div>' +
          '<button class="btn btn-soft btn-block" id="pl-open">افتح صفحة الطلب وشاركها</button>';
        $('#pl-open').addEventListener('click', function () { closeSheet(); go('#/q/' + id); });
        return;
      }
      var extra = Math.max(0, total - shown.length);
      var ph = compatPhones(shown, reqType);
      box.innerHTML = '<div class="pl-head">' +
          '<span class="small muted">' + arNum(shown.length) + ' من ' + arNum(total) + ' ' +
            (total === 1 ? 'استعداد' : total === 2 ? 'استعدادين' : total <= 10 ? 'استعدادات' : 'استعداد') +
            (readyCount ? ' · ' + countLabel(readyCount, 'جاهز', 'جاهزين', 'جاهزين', 'جاهز') + ' دلوقتي' : '') + '</span>' +
          /* نسخ أرقام المتوافقين مرة واحدة: المستشفى تعمل رسالة واتساب جماعية بدل رقم رقم */
          /* اللي سجلوا من غير حساب فصيلتهم مش معروفة، فمش صح نسمّيهم «متوافقين».
             لو القايمة فيها أي حد كده بنسمّي الزرار «أرقام المتبرعين» (جولة ٢٢٥) */
          (ph.length ? '<button class="btn btn-sm btn-soft" id="pl-copy">انسخ أرقام ' +
            (shown.some(function (p) { return !p.scrubbed && p.phone && !p.blood_type; }) ? 'المتبرعين' : 'المتوافقين') +
            ' (' + arNum(ph.length) + ')</button>' : '') +
        '</div>' +
        shown.map(rowHTML).join('') +
        (extra ? '<div class="mt-10"><button class="btn btn-soft btn-block" id="pl-more">شوف استعدادات أقدم (' + arNum(extra) + ')</button></div>' : '');
      var pc = document.getElementById('pl-copy');
      if (pc) pc.addEventListener('click', function () {
        var nums = compatPhones(shown, reqType);
        if (!nums.length) return;
        copyText(nums.join('\n'), nums.length === 1 ? 'اتنسخ رقم واحد'
          : 'اتنسخوا ' + countLabel(nums.length, 'رقم', 'رقمين', 'أرقام', 'رقم'),
          'الأرقام اهي تحت — انسخها بإيدك');
      });
      var pm = document.getElementById('pl-more');
      if (pm) pm.addEventListener('click', function () {
        var done = busy(pm, 'بنجيب...');
        rpc('bd_request_pledges', { p_token: state.token, p_id: id, p_limit: PL_PAGE, p_offset: shown.length }).then(function (r2) {
          done();
          var more = (r2 && r2.pledges) || [];
          shown = mergeById(shown, more);
          total = (r2 && typeof r2.total === 'number') ? r2.total : total;
          paint();
        }, function () { done(); toast(MSG_MORE_FAIL); });
      });
    }
    var firstP = takePrefetchedPledges(id) ||
      rpc('bd_request_pledges', { p_token: state.token, p_id: id, p_limit: PL_PAGE, p_offset: 0 });
    firstP.then(function (res) {
      if (!$('#pl-box')) return;
      if (!res || !res.ok) { plFail(res && res.error ? res.error : 'مش قادر أجيب البيانات'); return; }
      shown = res.pledges || [];
      total = res.total || shown.length;
      readyCount = res.ready_count || 0;
      reqType = res.request_type || '';
      paint();
    }, function (e) { plFail(errText(e)); });
  }

  /* draft: القيم اللي المستخدم كتبها قبل ما نطلّع له شاشة التأكيد — عشان «رجوع»
     يرجّعه للفورم بنفس اللي كتبه، مش بنسخة قديمة (جولة ٢١١) */
  function hospitalEditSheet(draft) {
    var me = state.me;
    openSheet('<h2>بيانات المستشفى</h2>' +
      '<div class="stack mt-12">' +
        field('الاسم', inp('he-org', { value: me.org_name || '', maxlen: 60 })) +
        '<div class="grid-2">' +
          '<div class="field"><label class="label" for="he-kind">النوع</label><select class="select" id="he-kind">' +
            '<option value="hospital"' + (me.kind === 'hospital' ? ' selected' : '') + '>مستشفى</option>' +
            '<option value="bloodbank"' + (me.kind === 'bloodbank' ? ' selected' : '') + '>بنك دم</option>' +
            '<option value="center"' + (me.kind === 'center' ? ' selected' : '') + '>مركز تجميع</option></select></div>' +
          '<div class="field"><label class="label">المحافظة</label>' + govSelect('he-gov', me.governorate) + '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          field('المنطقة', inp('he-area', { value: me.area || '', maxlen: 60 })) +
          field('رقم التواصل', inp('he-contact', { mode: 'tel', value: me.contact_phone || '', maxlen: 11 })) +
        '</div>' +
        field('العنوان', inp('he-address', { value: me.address || '', maxlen: 200 })) +
        field('رقم الترخيص', inp('he-license', { value: me.license_no || '', maxlen: 40 })) +
        '<div id="he-err"></div>' +
      '</div>' +
      '<div class="sheet-actions"><button class="btn btn-lg btn-block" id="he-go">حفظ</button></div>');
    function saveHospital(payload, btn) {
      var err = $('#he-err');
      var done = btn ? busy(btn, 'ثانية واحدة...') : null;
      rpc('bd_update_hospital', payload).then(function (res) {
        if (!res || !res.ok) {
          if (done) done();
          err.innerHTML = errBox(res && res.error ? res.error : 'مش قادر أحفظ');
          return;
        }
        setMe(res.user); closeSheet();
        /* غيّرت الاسم أو الترخيص؟ الحساب رجع للمراجعة — نقول له إيه اللي اتغير كمان */
        toast(res.reverify
          ? 'اتحفظ — حسابك رجع للمراجعة، وطلباتك المفتوحة مش هتظهر للمتبرعين لحد ما يتم التفعيل'
          : 'اتحفظ');
        renderHospital();
      }, function (e) {
        if (done) done();
        err.innerHTML = errBox(errText(e));
      });
    }
    if (draft) {
      $('#he-org').value = draft.p_org || '';
      $('#he-kind').value = draft.p_kind || me.kind;
      $('#he-gov').value = draft.p_gov || me.governorate;
      $('#he-area').value = draft.p_area || '';
      $('#he-contact').value = draft.p_contact || '';
      $('#he-address').value = draft.p_address || '';
      $('#he-license').value = draft.p_license || '';
    }
    $('#he-go').addEventListener('click', function () {
      var b = this, err = $('#he-err'); err.innerHTML = '';
      var hgov = $('#he-gov').value;
      if (!hgov) { err.innerHTML = errBox('اختار المحافظة'); return; }
      var payload = {
        p_token: state.token, p_org: $('#he-org').value.trim(), p_kind: $('#he-kind').value,
        p_gov: hgov, p_area: $('#he-area').value.trim(),
        p_address: $('#he-address').value.trim(), p_contact: $('#he-contact').value.trim(),
        p_license: $('#he-license').value.trim()
      };
      var changed = payload.p_org !== (me.org_name || '').trim() ||
                    payload.p_license !== (me.license_no || '').trim();
      /* تغيير الاسم أو الترخيص بيرجّع الحساب للمراجعة، وطلباته المفتوحة تختفي من
         قايمة المتبرعين لحد التفعيل — نتأكد قبل الحفظ مش بعده (جولة ٢١١) */
      if (me.verified && changed) {
        openSheet('<h2>متأكد من التعديل؟</h2>' +
          '<div class="card banner banner-warn small" style="margin:8px 0 12px">' +
            'تغيير اسم المستشفى أو رقم الترخيص بيرجّع حسابك لـ«مستني تفعيل». ' +
            'طلباتك المفتوحة مش هتظهر للمتبرعين لحد ما الإدارة تفعّلك تاني.' +
          '</div>' +
          '<div class="stack">' +
            '<button class="btn btn-block" id="hv-yes">كمّل التعديل</button>' +
            '<button class="btn btn-outline btn-block" id="hv-no">رجوع للبيانات</button>' +
          '</div>');
        $('#hv-yes').addEventListener('click', function () { saveHospital(payload, this); });
        $('#hv-no').addEventListener('click', function () { hospitalEditSheet(payload); });
        return;
      }
      saveHospital(payload, b);
    });
  }


  /* ---------------- شاشة بعد التسجيل ---------------- */
  function renderWelcome() {
    if (!isDonor()) { go(state.me ? '#/me' : '#/'); return; }
    var me = state.me;
    mount('<div class="stack" style="padding-top:18px">' +
      '<div class="card center" style="padding:28px 18px">' +
        '<div style="width:64px;height:64px;border-radius:50%;background:var(--ok-soft);display:grid;place-items:center;margin:0 auto 14px">' +
          '<svg viewBox="0 0 24 24" fill="none" style="width:32px;height:32px;color:var(--ok)"><path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</div>' +
        '<div style="font-size:21px;font-weight:800">تم تسجيلك كمتبرع</div>' +
        '<div class="small muted mt-6">أهلاً ' + esc(me.name) + ' — حسابك جاهز، وأي مستشفى تنشر طلب لفصيلتك هتلاقيه في التطبيق.</div>' +
        '<div class="row" style="justify-content:center;gap:6px;margin-top:14px;flex-wrap:wrap">' +
          '<span class="pill pill-open">' + esc(me.blood_type) + '</span>' +
          '<span class="pill">' + esc(me.governorate) + '</span>' +
          '<span class="pill" dir="ltr">' + esc(prettyPhone(me.phone)) + '</span>' +
        '</div>' +
      '</div>' +
      '<a class="btn btn-lg btn-block" href="#/requests/' + encodeURIComponent(me.blood_type) + '">شوف الطلبات اللي محتاجة فصيلتك</a>' +
      '<a class="btn btn-ghost btn-block" href="#/me">عدّل بياناتي</a>' +
      '<div class="tiny muted center">رقمك مش بيظهر في أي قايمة عامة، وبيتبعت بس للمستشفى اللي تختار تساعدها.</div>' +
    '</div>');
  }


  /* ---------------- إزاي تستخدمه ---------------- */
  function renderHelp() {
    function step(n, title, text) {
      return '<div class="row" style="align-items:flex-start;gap:10px">' +
        '<span class="type sm">' + n + '</span>' +
        '<div><b>' + title + '</b><div class="small muted" style="margin-top:2px">' + text + '</div></div></div>';
    }
    mount('<div class="stack">' +
      '<div><h1 style="font-size:21px;font-weight:800">إزاي تستخدمه</h1>' +
      '<div class="small muted">٣ خطوات وخلاص.</div></div>' +

      '<div class="card stack">' +
        '<div class="row-between"><b style="font-size:16px">لو انت متبرع</b>' +
          '<a class="btn btn-sm btn-soft" href="#/register/donor">سجل</a></div>' +
        step('١', 'سجل حسابك', 'اسمك، فصيلتك، محافظتك، رقمك، وكلمة السر. خمس خانات وخلاص.') +
        step('٢', 'شوف الطلبات', 'في تاب «الطلبات» هتلاقي طلبات المستشفيات اللي محتاجة فصيلتك في محافظتك.') +
        step('٣', 'قول «أنا متبرع»', 'تدوس على الطلب وتأكد استعدادك، ورقمك يروح للمستشفى بس، وهما يكلموك.') +
      '</div>' +

      '<div class="card stack">' +
        '<div class="row-between"><b style="font-size:16px">لو انت مستشفى أو بنك دم</b>' +
          '<a class="btn btn-sm btn-soft" href="#/register/hospital">سجل</a></div>' +
        step('١', 'سجل المنشأة', 'اسم المستشفى، المحافظة، العنوان، ورقم للتواصل (موبايل أو أرضي).') +
        step('٢', 'استنى التفعيل', 'الإدارة بتراجع البيانات وتفعّل الحساب. ده اللي بيمنع الطلبات الكاذبة.') +
        step('٣', 'انشر طلب الدم', 'الفصيلة، عدد الأكياس، العنوان، ورقم التواصل. الطلب يظهر للمتبرعين على طول، وتشوف مين سجل استعداده.') +
      '</div>' +

      '<div class="card stack">' +
        '<b style="font-size:16px">أسئلة سريعة</b>' +
        '<div><b class="small">رقمي هيظهر لمين؟</b><div class="small muted">مش بيظهر في أي قايمة. بيتبعت بس للمستشفى اللي انت اخترت تساعدها، لما تدوس «أنا متبرع» على طلبها.</div></div>' +
        '<div class="divider" style="margin:2px 0"></div>' +
        '<div><b class="small">ليه المستشفى لازم تتفعل؟</b><div class="small muted">عشان أي طلب دم يبقى جاي من جهة حقيقية، مش أي حد ينشر طلب وخلاص.</div></div>' +
        '<div class="divider" style="margin:2px 0"></div>' +
        '<div><b class="small">إيه شروط التبرع؟</b><div class="small muted">السن من ١٨ لـ ٦٥، الوزن ٥٠ كيلو أو أكتر، و٣ شهور على الأقل بين كل تبرعين.</div></div>' +
        '<div class="divider" style="margin:2px 0"></div>' +
        '<div><b class="small">مش لاقي طلبات؟</b><div class="small muted">القايمة فيها الطلبات المفتوحة بس. لو فاضية يبقى مفيش مستشفى نشرت طلب في محافظتك دلوقتي — جرب «كل المحافظات».</div></div>' +
      '</div>' +

      '<a class="btn btn-ghost btn-block" href="#/">رجوع للرئيسية</a>' +
    '</div>');
  }

  /* ---------------- الخصوصية ---------------- */
  function renderPrivacy() {
    mount('<div class="stack">' +
      '<div><h1 style="font-size:21px;font-weight:800">سياسة الخصوصية</h1>' +
      '<div class="small muted">آخر تحديث: ديسمبر ٢٠٢٦</div></div>' +

      '<div class="card stack">' +
        '<div><b>١. إيه البيانات اللي بنجمعها</b>' +
        '<div class="small muted mt-4">' +
        '<b>المتبرع:</b> الاسم، رقم الموبايل، فصيلة الدم، المحافظة والمنطقة، سنة الميلاد، الوزن، تاريخ آخر تبرع.<br>' +
        '<b>المستشفى أو بنك الدم:</b> اسم المنشأة، النوع، العنوان، رقم التواصل، رقم الترخيص (لو موجود)، وبيانات الدخول.<br>' +
        'مش بنجمع أي بيانات عن الموقع الجغرافي ولا بنتابع الموبايل.<br>' +
        'التطبيق بيحفظ على جهازك نسخة من آخر الطلبات اللي فتحتها، عشان تقدر تشوفها لو النت قطع. النسخة دي بتتمسح لوحدها لما تفتح طلبات جديدة، وبتتشال أول ما تخرج من حسابك أو تمسح بيانات المتصفح، ومحدش غيرك بيشوفها.<br>' +
        'بنسجل عنوان IP الخاص بالاتصال بشكل مؤقت لحماية المنصة من المحاولات المتكررة (محاولات الدخول والتسجيل والاستعداد)، والرقم ده بيتمسح تلقائيًا خلال يوم من انتهاء مدة الحماية.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٢. مين يشوف أرقام المتبرعين</b>' +
        '<div class="small muted mt-4">أرقام المتبرعين مش بتظهر في أي قايمة أو صفحة عامة، ولا بتتباع ولا بتتشارك مع أي جهة.<br>' +
        'الرقم بيتبعت لمستشفى واحدة بس: المستشفى اللي صاحب الطلب، ولما المتبرع نفسه يضغط «أنا متبرع» على الطلب ده. ساعتها المستشفى تشوف اسمه ورقمه عشان تكلمه.<br>' +
        'المتبرع يقدر يسجل استعداده في أي طلب أو ميسجلش، ومفيش حد بياخد رقمه من غير ما يبعته بنفسه.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٣. بيانات صحية</b>' +
        '<div class="small muted mt-4">فصيلة الدم والوزن وسنة الميلاد وتاريخ آخر تبرع بيانات صحية. بتتحفظ على سيرفر محمي، والوصول ليها بيتم من خلال عمليات محددة في المنصة مش من قايمة مفتوحة، ومفيش أي حد يقدر يقرأ الجداول مباشرة.<br>' +
        'كلمة السر بتتحفظ مشفّرة (هاش) ومحدش يقدر يقراها، ولا إحنا نفسنا.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٤. المستشفيات بتتراجع قبل النشر</b>' +
        '<div class="small muted mt-4">كل حساب مستشفى أو بنك دم بيتراجع من إدارة المنصة قبل تفعيله، وبعد كده بس يقدر ينشر طلبات دم. ده بيمنع الطلبات الكاذبة أو غير الطبية.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٥. مدة الحفظ والحذف</b>' +
        '<div class="small muted mt-4">' +
        '<b>حسابك:</b> بياناتك بتتحفظ طول ما حسابك شغال. تقدر تطلب حذف حسابك في أي وقت من «حسابي» ← «طلب حذف حسابي»، والطلب بيوصل لإدارة المنصة وهي بتنفّذ الحذف. الحذف بيشيل حسابك وبياناتك، وكمان بيشيل رقمك من سجلات الاستعداد اللي سجلتها عند المستشفيات.<br>' +
        '<b>رقمك عند المستشفى:</b> لما تسجل استعدادك في طلب، اسمك ورقمك بيوصلوا للمستشفى صاحب الطلب عشان يكلموك. بعد ما الطلب يتقفل بـ٣٠ يوم، رقمك بيتشال تلقائيًا من سجل الطلب، وبيفضل الاسم بس للتوثيق عند المستشفى.<br>' +
        '<b>الطلبات:</b> بتتقفل لما تتغطى أو تتلغي، وبتفضل للتوثيق بدون أرقام متبرعين بعد المدة اللي فوق.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٦. مسؤولية طبية</b>' +
        '<div class="small muted mt-4">المنصة أداة توصيل بين المستشفيات والمتبرعين، ومش بديل عن الفحص الطبي أو بنوك الدم الرسمية. قرار التبرع في كل الأحوال بيد الطبيب والمتبرع، وكل مستشفى مسؤولة عن إجراءاتها.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٧. التواصل</b>' +
        '<div class="small muted mt-4">لأي سؤال عن بياناتك أو لطلب حذف الحساب: من «حسابي» ← «طلب حذف حسابي». الطلب بيتسجل عند إدارة المنصة، وهي بتراجعه وتنفّذ الحذف وترد عليك.</div></div>' +
      '</div>' +

      '<div class="card banner banner-info"><b>باختصار:</b> <span class="small">رقمك مش بيظهر لحد. بيتبعت بس للمستشفى اللي تختار تساعدها، وانت اللي بتقرر.</span></div>' +
    '</div>');
  }

  /* ---------------- التثبيت ---------------- */
  var deferredPrompt = null;
  /* التطبيق مفتوح كتطبيق مثبّت؟ (أندرويد/ديسكتوب: display-mode — آيفون: navigator.standalone) */
  function appInstalled() {
    try { if (navigator.standalone === true) return true; } catch (e) {}
    try {
      if (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches ||
          window.matchMedia('(display-mode: fullscreen)').matches)) return true;
    } catch (e) {}
    return false;
  }
  /* آيفون/آيباد: beforeinstallprompt مبيوصلش خالص — التثبيت من قايمة المشاركة في سفاري */
  function isIOS() {
    var ua = (navigator.userAgent || '');
    if (/iPad|iPhone|iPod/.test(ua)) return true;
    /* آيباد iOS 13+ بيعرّف نفسه كـ Mac — بنفرقه بلمس الشاشة */
    return /Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1;
  }
  /* شرح خطوات التثبيت على الآيفون — مرة واحدة، وبعدها البانر مبيظهرش تاني */
  function iosInstallHelp() {
    openSheet('<h2>ثبّت «دم» على الآيفون</h2>' +
      '<div class="small muted mt-6">التثبيت على الآيفون من سفاري في خطوتين، من غير App Store.</div>' +
      '<div class="card mt-10 small"><b>١.</b> دوس على زرار المشاركة <span aria-hidden="true">⤴</span> اللي تحت في سفاري.</div>' +
      '<div class="card mt-6 small"><b>٢.</b> اختار «إضافة إلى الشاشة الرئيسية» ← «إضافة».</div>' +
      '<div class="small muted mt-10">بعدها هتلاقي أيقونة «دم» على شاشتك، وتفتح زي أي تطبيق.</div>' +
      '<button class="btn btn-block btn-outline sheet-x" style="margin-top:12px">تمام</button>');
  }
  function installHidden() {
    try { return localStorage.getItem('dam.v2.installx') === '1'; } catch (e) { return false; }
  }
  function installBtnHTML() {
    /* مش زرار واحد: جواه زرار تثبيت وزرار «مش دلوقتي» — زرار جوه زرار مش HTML سليم */
    return '<div class="card row install-mini" id="install-btn" hidden>' +
      '<button type="button" id="install-go" style="all:unset;display:flex;align-items:center;gap:9px;flex:1;min-height:44px;cursor:pointer">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style="width:17px;height:17px;color:var(--red);flex:none">' +
          '<path d="M12 4.5v9.5m0 0 3.4-3.4M12 14l-3.4-3.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M5 17.6v.9A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
        '</svg>' +
        '<span>ثبّت «دم» على موبايلك</span>' +
        '<span style="color:var(--red)">‹</span>' +
      '</button>' +
      '<button type="button" id="install-x" aria-label="مش دلوقتي — اخفاء بانر التثبيت" style="all:unset;cursor:pointer;color:var(--muted);font-size:18px;line-height:1;min-width:44px;min-height:44px;display:flex;align-items:center;justify-content:center;padding:0 4px">×</button>' +
    '</div>';
  }
  function syncInstallBtn() {
    var b = document.getElementById('install-btn');
    if (!b) return;
    /* مثبّت خلاص؟ مفيش بانر. آيفون؟ البانر بيظهر بشرح الخطوات بدل prompt المتصفح. */
    b.hidden = installHidden() || appInstalled() || (!deferredPrompt && !isIOS());
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    syncInstallBtn();
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    try { localStorage.setItem('dam.v2.installx', '1'); } catch (err) {}
    syncInstallBtn();
  });
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    /* «مش دلوقتي»: نخفي البانر ونفتكر الاختيار — مش كل مرة يفتح التطبيق */
    if (t.closest('#install-x')) {
      try { localStorage.setItem('dam.v2.installx', '1'); } catch (err) {}
      syncInstallBtn();
      return;
    }
    if (!t.closest('#install-go')) return;
    e.preventDefault();
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; }
    else if (isIOS()) {
      /* مفيش prompt على الآيفون — بنشرح الخطوات مرة واحدة وبعدها البانر يختفي */
      try { localStorage.setItem('dam.v2.installx', '1'); } catch (err) {}
      iosInstallHelp();
      syncInstallBtn();
      return;
    } else { toast('من قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»'); }
    syncInstallBtn();
  });

  /* ---------------- تحديث تلقائي عند الرجوع للتطبيق ---------------- */
  var lastVisible = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    /* لو فيه شيت مفتوح أو المستخدم بيكتب، التحديث التلقائي هيضيّع اللي كتبه */
    if (sheetWrap.classList.contains('open')) return;
    var focused = document.activeElement;
    if (focused && /^(INPUT|TEXTAREA|SELECT)$/.test(focused.tagName)) return;
    if (Date.now() - lastVisible < 4000) return;
    lastVisible = Date.now();
    fetchNotifs({});
    if (dependsOnMe(location.hash || '#/')) { softNav = true; route(); }
  });

  /* المسارات اللي شكلها بيتغير حسب مين داخل (زائر / متبرع / مستشفى).
     أي مسار كده لازم يترسم تاني بعد ما الجلسة توصل — وإلا المستخدم بيشوف
     نسخة الزائر رغم إنه داخل. */
  /* صفحات بتشتغل للزائر عادي — انتهاء الجلسة مش سبب يمنع عرضها */
  function isPublicRoute(h) {
    return h === '#/' || h.indexOf('#/requests') === 0 || h.indexOf('#/q/') === 0 ||
           h.indexOf('#/help') === 0 || h.indexOf('#/privacy') === 0 || h.indexOf('#/welcome') === 0;
  }

  function dependsOnMe(h) {
    return h === '#/' || h.indexOf('#/requests') === 0 || h.indexOf('#/me') === 0 ||
           h.indexOf('#/hospital') === 0 || h.indexOf('#/q/') === 0;
  }

  /* ---------------- البداية ---------------- */
  /* بيبدأ جلب بيانات الشاشة اللي المستخدم بيروح لها على طول، بالتوازي مع
     التحقق من الجلسة. بيرجع بسرعة ومش بيرمي أخطاء. */
  function prefetchScreenData() {
    if (!state.token) return;
    var role = null;
    try { role = localStorage.getItem(K_ROLE); } catch (e) { return; }
    if (role === 'donor') donorHomeData().catch(function () {});
    else if (role === 'hospital') hospitalData('').catch(function () {});
  }

  function boot() {
    state.token = loadToken();
    window.addEventListener('online', netBack);
    window.addEventListener('offline', netLost);
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
    if (!location.hash) location.hash = '#/';
    /* بنرسم على طول باللي معانا، والتحقق من الجلسة بييجي بعده —
       على نت ضعيف كان المستخدم بيقعد قدام شاشة فاضية لحد ما السيرفر يرد */
    renderTabs();
    route();
    startNotifPolling();
    /* جرّس الإشعارات بيحتاج التوكن بس (موجود على الجهاز من الأول)، فمفيش
       سبب يستنى التحقق من الجلسة — قبل كده كان بيبدأ بعد ما bd_me_json يرجع
       (٧٥٠ مللي زيادة قبل ما جرّس الإشعارات يظهر رقمه). */
    var notifFirst = state.token ? fetchNotifs({}) : null;
    /* جولة ٢٧٩: شاشة «حسابي» للمتبرع (ولوحة المستشفى) كانت بتستنى التحقق من
       الجلسة (~٧٠٠ مللي) وبعدها تبدأ تجيب بياناتها (~٧٠٠ كمان) — يعني ثانيتين
       قبل ما تشوف حاجة. الدور محفوظ على الجهاز من آخر مرة، فبنبدأ جلب بيانات
       الشاشة على طول بالتوازي مع التحقق. لو الدور اتغيّر، setMe بتفضّي الكاش
       والطلب بيتبعت تاني عادي؛ ولو الطلب فشل مش بيتخزن. */
    prefetchScreenData();
    refreshMe().then(function () {
      renderTabs();
      if (!notifFirst) fetchNotifs({});
      /* نفس الشرط اللي في visibilitychange — قبل كده كان ناقصه #/requests،
         فمتبرع بيفتح التطبيق على القايمة على طول كان بيشوف نسخة الزائر
         (من غير شارة «تقدر تساعد») لحد ما يتنقل لصفحة تانية. */
      if (dependsOnMe(location.hash || '#/')) { softNav = true; route(); }
      /* التحميل المسبق للقايمة محتاج يعرف الدور والمحافظة (فوق) */
      prefetchListPage();
    });
  }

  boot();
})();
