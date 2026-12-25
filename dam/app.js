/* ================= دم — التطبيق (نسخة السيرفر) ================= */
(function () {
  'use strict';

  var SB_URL = 'https://kibpwrwjhmvtuyecuwur.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpYnB3cndqaG12dHV5ZWN1d3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwNjA4OTIsImV4cCI6MjExMzYzNjg5Mn0.v3EjW-LMwzhG03Da_a3IvA7Y1Q84_USlO7x2vU3gP78';

  var TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
  var GOVS = ['أسيوط','القاهرة','الجيزة','الإسكندرية','الدقهلية','الشرقية','القلوبية','كفر الشيخ','الغربية','المنوفية','البحيرة','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء','الفيوم','بني سويف','المنيا','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح'];
  var K_TOKEN = 'dam.v2.token';
  var URG = { normal: 'عادي', urgent: 'مستعجل', critical: 'حالة حرجة' };
  var STATUS = { open: 'مفتوح', fulfilled: 'اتغطى', closed: 'مقفول' };

  var app = document.getElementById('app');
  var tabbar = document.getElementById('tabbar');
  var topAction = document.getElementById('topbar-action');
  var toastEl = document.getElementById('toast');
  var sheetWrap = document.getElementById('sheet-wrap');
  var sheetBody = document.getElementById('sheet-body');

  var state = { token: null, me: null, booted: false };

  /* ---------------- أدوات ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }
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
    if (!d) return 'اكتب رقم التليفون';
    if (/^01/.test(d)) return 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015';
    if (/^0/.test(d)) return 'الرقم الأرضي لازم يبقى 0 + كود المحافظة + الرقم (٩ أو ١٠ أرقام)';
    return 'اكتب الرقم بالشكل ده: 010xxxxxxxx أو 0xx xxxxxxx';
  }
  function prettyPhone(raw) {
    var d = normPhone(raw);
    if (d.length === 11) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + ' ' + d.slice(3, 7) + ' ' + d.slice(7);
    if (d.length === 9) return d.slice(0, 2) + ' ' + d.slice(2, 6) + ' ' + d.slice(6);
    return raw || '';
  }
  function arDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    try { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return d.toISOString().slice(0, 10); }
  }
  function timeAgo(iso) {
    var t = new Date(iso).getTime();
    if (!t) return '';
    var m = Math.floor((Date.now() - t) / 60000);
    if (m < 1) return 'الآن';
    if (m < 60) return 'من ' + m + ' دقيقة';
    var h = Math.floor(m / 60);
    if (h < 24) return 'من ' + h + ' ساعة';
    var d = Math.floor(h / 24);
    if (d === 1) return 'امبارح';
    if (d < 30) return 'من ' + d + ' يوم';
    return arDate(iso);
  }
  function todayISO() { var d = new Date(); return d.toISOString().slice(0, 10); }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2800);
  }
  function copyText(text, okMsg) {
    function done() { toast(okMsg || 'اتنسخ'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('مش قادر أنسخ، اختار اللينك بإيدك'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }
  function baseURL() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
  function requestURL(id) { return baseURL() + '#/q/' + id; }

  /* ---------------- API ---------------- */
  function rpc(fn, args) {
    return fetch(SB_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var msg = (data && (data.message || data.hint || data.error)) || 'حصلت مشكلة في الاتصال بالسيرفر';
          if (data && data.code === '42883') msg = 'الخدمة مش متاحة دلوقتي، جرب تاني';
          throw new Error(msg);
        }
        return data;
      });
    }, function () { throw new Error('مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرب تاني.'); });
  }
  function errText(e) { return (e && e.message) ? e.message : 'حصلت مشكلة، جرب تاني'; }

  /* ---------------- الجلسة ---------------- */
  function saveToken(t) { state.token = t || null; try { if (t) localStorage.setItem(K_TOKEN, t); else localStorage.removeItem(K_TOKEN); } catch (e) {} }
  function loadToken() { try { return localStorage.getItem(K_TOKEN); } catch (e) { return null; } }
  function isDonor() { return state.me && state.me.role === 'donor'; }
  function isHospital() { return state.me && state.me.role === 'hospital'; }

  function refreshMe() {
    if (!state.token) { state.me = null; state.booted = true; return Promise.resolve(null); }
    return rpc('bd_me_json', { p_token: state.token }).then(function (r) {
      if (!r || !r.ok) { saveToken(null); state.me = null; state.booted = true; return null; }
      state.me = r.user; state.booted = true; return state.me;
    }, function () { state.booted = true; return state.me; });
  }
  function logout() {
    govDefaulted = false; filters = { type: '', gov: '' };
    var t = state.token;
    saveToken(null); state.me = null;
    if (t) rpc('bd_logout', { p_token: t }).catch(function () {});
    toast('خرجت من الحساب');
    go('#/');
    renderTabs();
  }

  /* ---------------- شيت ---------------- */
  var sheetOpenedAt = 0;
  function openSheet(html) {
    sheetBody.innerHTML = html;
    sheetWrap.classList.add('open');
    sheetWrap.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    sheetOpenedAt = Date.now();
  }
  function closeSheet() {
    sheetWrap.classList.remove('open');
    sheetWrap.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    sheetBody.innerHTML = '';
  }
  window.sheetClose = closeSheet;
  document.getElementById('sheet-bg').addEventListener('click', function () {
    // أول نص ثانية بعد الفتح الشيت بيطلع لفوق، فأي ضغطة فيها بتتحسب غلط على الخلفية
    if (Date.now() - sheetOpenedAt < 450) return;
    closeSheet();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  /* ---------------- تنقل ---------------- */
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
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
  var scrollMemo = {};      /* مكان الوقوف في صفحة قائمة، عشان الرجوع يرجّعك لنفس المكان */
  var pendingScrollY = null; /* لسه هنرجع لليوزر لمكانه بعد ما الصفحة ترسم */
  var softNav = false;       /* تحديث في نفس المكان من غير سبينر ولا رجوع لفوق */
  var paintingLoader = false;
  function mount(html) {
    app.innerHTML = backLink() + html;
    syncInstallBtn();
    if (paintingLoader) { paintingLoader = false; return; }
    if (pendingScrollY != null) { var y = pendingScrollY; pendingScrollY = null; window.scrollTo(0, y); }
    else window.scrollTo(0, 0);
  }
  function loadingBox() {
    if (softNav) return;
    paintingLoader = true;
    mount('<div class="card" style="padding:40px 16px"><div class="spinner"></div></div>');
  }
  function emptyBox(title, sub, cta) {
    return '<div class="empty">' +
      '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.6"/></svg>' +
      '<b>' + esc(title) + '</b><div class="small">' + esc(sub || '') + '</div>' +
      (cta ? '<div style="margin-top:14px">' + cta + '</div>' : '') + '</div>';
  }
  function typeBadge(t, cls) { return '<span class="type ' + (cls || '') + '">' + esc(t || '—') + '</span>'; }
  function urgencyPill(u) {
    var cls = u === 'critical' ? 'pill-critical' : (u === 'urgent' ? 'pill-urgent' : 'pill-normal');
    return '<span class="pill ' + cls + '"><span class="pill-dot"></span>' + (URG[u] || URG.normal) + '</span>';
  }
  function pledgeText(n) {
    n = n || 0;
    if (n === 0) return 'لسه محدش سجل';
    if (n === 1) return 'متبرع واحد سجل استعداده';
    if (n === 2) return 'متبرعين سجلوا استعدادهم';
    return n + ' متبرعين سجلوا استعدادهم';
  }
  function statusPill(s) {
    return '<span class="pill ' + (s === 'open' ? 'pill-open' : 'pill-done') + '">' + (STATUS[s] || s) + '</span>';
  }
  function waLink(phone, text) {
    var p = normPhone(phone);
    if (p.indexOf('0') === 0) p = '20' + p.slice(1);
    return 'https://wa.me/' + p + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  /* ---------------- التبويبات ---------------- */
  function renderTabs() {
    var items = [
      { h: '#/requests', t: 'الطلبات', i: 'list' },
      { h: '#/me', t: isHospital() ? 'حسابي' : (isDonor() ? 'حسابي' : 'حسابي'), i: 'user' }
    ];
    var icons = {
      home: '<path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H15v-5H9v5H5.5A1.5 1.5 0 0 1 4 19v-7.8Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
      list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      search: '<circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      user: '<circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.7"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'
    };
    tabbar.style.gridTemplateColumns = 'repeat(' + items.length + ',1fr)';
    var cur = location.hash || '#/';
    tabbar.innerHTML = items.map(function (it) {
      var active = it.h === '#/'
        ? (cur === '#/' || cur === '')
        : (cur.indexOf(it.h) === 0 || (it.h === '#/me' && isHospital() && cur.indexOf('#/hospital') === 0));
      return '<a href="' + it.h + '" class="' + (active ? 'active' : '') + '">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' + icons[it.i] + '</svg><span>' + it.t + '</span></a>';
    }).join('');
    if (state.me) topAction.textContent = 'حسابي';
    else topAction.textContent = 'دخول';
    topAction.setAttribute('href', state.me ? '#/me' : '#/login');
  }
  window.addEventListener('hashchange', function () { route(); });

  /* ---------------- الراوتر ---------------- */
  function route() {
    renderTabs();
    var hash = location.hash || '#/';
    var prev = state.routeHash || '';
    state.routeHash = hash;
    if (prev && (prev === '#/' || prev.indexOf('#/requests') === 0)) scrollMemo[prev] = window.scrollY;
    var isList = (hash === '#/' || hash.indexOf('#/requests') === 0);
    if (softNav) { pendingScrollY = window.scrollY; softNav = false; }
    else if (isList && prev.indexOf('#/q/') === 0 && scrollMemo[hash] != null) pendingScrollY = scrollMemo[hash];
    else pendingScrollY = null;
    var parts = hash.replace(/^#\/?/, '').split('/');
    var page = parts[0] || '';
    closeSheet();
    if (page === '') return renderHome();
    if (page === 'requests') { if (parts[1]) filters.type = decodeURIComponent(parts[1]); return renderRequests(); }
    if (page === 'q') return renderRequestDetail(parts[1]);
    if (page === 'login') return renderLogin();
    if (page === 'register') return renderRegister(parts[1] || 'donor');
    if (page === 'welcome') return renderWelcome();
    if (page === 'help') return renderHelp();
    if (page === 'me') return renderMe();
    if (page === 'hospital') return renderHospital();
    if (page === 'privacy') return renderPrivacy();
    renderHome();
  }


  /* ---------------- الرئيسية ---------------- */
  function reqCard(r) {
    return '<a class="req" href="#/q/' + r.id + '">' +
      typeBadge(r.blood_type) +
      '<div class="req-body">' +
        '<div class="req-title">' + esc(r.hospital_name) + '</div>' +
        '<div class="req-meta">' +
          '<span>' + esc(r.governorate) + (r.area ? ' — ' + esc(r.area) : '') + '</span>' +
          '<span>·</span><span>' + timeAgo(r.created_at) + '</span>' +
        '</div>' +
        '<div class="req-tags">' + urgencyPill(r.urgency) +
          '<span class="pill">' + r.units + ' كيس</span>' +
          (r.pledges ? '<span class="pill pill-open">' + r.pledges + ' متبرع سجل</span>' : '') +
        '</div>' +
      '</div></a>';
  }

  function renderHome() {
    loadingBox();
    Promise.all([
      rpc('bd_stats', {}).catch(function () { return { ok: false }; }),
      rpc('bd_public_requests', { p_limit: 8 }).catch(function () { return { requests: [] }; })
    ]).then(function (res) {
      var s = res[0] || {};
      var reqs = (res[1] && res[1].requests) || [];
      var me = state.me;

      var intro = me
        ? '<div class="card row" style="gap:12px;align-items:center">' +
            (isDonor() ? typeBadge(me.blood_type, '') : '<span class="type">' +
              '<svg viewBox="0 0 24 24" fill="none" style="width:22px;height:22px"><path d="M4 21V8.5L12 4l8 4.5V21" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 10.5v6M9 13.5h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>') +
            '<div class="grow"><div style="font-weight:800">' + esc(me.name) + '</div>' +
            '<div class="tiny muted">' + esc(isDonor() ? (me.governorate || '') : (me.org_name || '')) + '</div></div>' +
          '</div>'
        : '<section class="card" style="padding:20px 16px">' +
            '<div class="center" style="margin-bottom:16px">' +
              '<div style="font-size:20px;font-weight:800;line-height:1.4">انت مين؟</div>' +
              '<div class="small muted" style="margin-top:4px">اختار عشان نوديك على طول للمكان الصح.</div>' +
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
              '<a href="#/help" style="display:block;text-align:center;font-size:12.5px;font-weight:700;color:var(--red);margin-top:2px">إزاي تستخدمه؟ ٣ خطوات</a>' +
            '</div>' +
          '</section>';

      var list = reqs.length
        ? '<div class="card flush">' + reqs.map(reqCard).join('') + '</div>'
        : '<div class="card">' + emptyBox('مفيش طلبات مفتوحة دلوقتي', 'أول ما مستشفى موثّقة تنشر طلب، هيظهر هنا على طول.') + '</div>';

      mount('<div class="stack">' +
        intro +
        '<div class="section-title" style="margin-top:6px">' +
          '<h2>طلبات محتاجة دم دلوقتي</h2>' +
          '<a href="#/requests">الكل' + (s.open_requests ? ' (' + s.open_requests + ')' : '') + '</a>' +
        '</div>' +
        list +
        '<a class="card row" href="#/help" style="gap:10px;align-items:center;justify-content:space-between;font-size:13.5px;font-weight:700">' +
          '<span>إزاي تستخدمه؟ — شرح في ٣ خطوات</span><span style="color:var(--red)">‹</span></a>' +
        installBtnHTML() +
        '<div class="card row" style="gap:10px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:12.5px;color:var(--muted)">' +
          '<span>' + (s.donors || 0) + ' متبرع مسجل</span><span>·</span>' +
          '<span>' + (s.hospitals || 0) + ' مستشفى موثّق</span><span>·</span>' +
          '<span>' + (s.open_requests || 0) + ' طلب مفتوح</span>' +
        '</div>' +
        '<div class="card banner banner-info">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.5 5 6v6c0 4 3 6.8 7 8.5 4-1.7 7-4.5 7-8.5V6l-7-2.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m9.3 12 2 2 3.4-3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '<div><b>بياناتك محمية.</b> أرقام المتبرعين مش ظاهرة لأي حد، والمتبرع هو اللي بيقرر يبعت رقمه لمين. <a href="#/privacy" style="color:inherit;text-decoration:underline">سياسة الخصوصية</a></div>' +
        '</div>' +
      '</div>');
    });
  }

  /* ---------------- قايمة الطلبات ---------------- */
  var filters = { type: '', gov: '' };
  var govDefaulted = false;
  function setTypeFilter(t) { filters.type = t || ''; }

  function renderRequests() {
    loadingBox();
    if (!govDefaulted) {
      govDefaulted = true;
      if (isDonor() && state.me && state.me.governorate) filters.gov = state.me.governorate;
    }
    function load() {
      rpc('bd_public_requests', { p_type: filters.type, p_gov: filters.gov, p_limit: 60 }).then(function (res) {
        var reqs = res.requests || [];
        var chips = '<div class="chips">' +
          '<button class="chip" data-type="" aria-pressed="' + (filters.type === '' ? 'true' : 'false') + '">كل الفصائل</button>' +
          TYPES.map(function (t) {
            return '<button class="chip" data-type="' + t + '" aria-pressed="' + (filters.type === t ? 'true' : 'false') + '">' + t + '</button>';
          }).join('') + '</div>';
        var govSel = '<select class="select" id="f-gov"><option value="">كل المحافظات</option>' +
          GOVS.map(function (g) { return '<option value="' + esc(g) + '"' + (filters.gov === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>';

        var body = reqs.length
          ? '<div class="card flush">' + reqs.map(reqCard).join('') + '</div>'
          : '<div class="card">' + emptyBox('مفيش طلبات مطابقة',
              filters.gov ? 'مفيش طلبات مفتوحة في ' + filters.gov + ' دلوقتي. جرب تشوف كل المحافظات.' : 'جرب تغيّر الفصيلة أو المحافظة، أو شوف كل الطلبات.',
              '<button class="btn btn-soft btn-sm" id="clear-f">' + (filters.gov ? 'شوف كل المحافظات' : 'مسح الفلاتر') + '</button>') + '</div>';

        mount('<div class="stack">' +
          '<div><h1 style="font-size:20px;font-weight:800">الطلبات المفتوحة</h1>' +
          '<div class="small muted">' + (isDonor()
            ? 'طلبات من مستشفيات موثّقة. قول «أنا متبرع» والمستشفى هيكلمك.'
            : 'طلبات من مستشفيات موثّقة.') + '</div></div>' +
          chips + govSel + body + '</div>');

        Array.prototype.forEach.call(document.querySelectorAll('.chip'), function (b) {
          b.addEventListener('click', function () { filters.type = b.getAttribute('data-type'); load(); });
        });
        $('#f-gov').addEventListener('change', function () { filters.gov = this.value; load(); });
        var cf = $('#clear-f');
        if (cf) cf.addEventListener('click', function () { filters = { type: '', gov: '' }; load(); });
      }, function (e) {
        mount('<div class="card"><div class="err">' + esc(errText(e)) + '</div></div>');
      });
    }
    load();
  }

  /* ---------------- صفحة الطلب ---------------- */
  function renderRequestDetail(id) {
    loadingBox();
    rpc('bd_public_request', { p_id: id }).then(function (res) {
      if (!res || !res.ok) {
        mount('<div class="card">' + emptyBox('الطلب مش موجود', 'يمكن اتقفل أو اتشال.') + '</div>');
        return;
      }
      var r = res.request;
      var closed = r.status !== 'open';
      var shareText = 'طلب دم ' + r.blood_type + ' — ' + r.hospital_name + '، ' + r.governorate +
        (r.area ? ' (' + r.area + ')' : '') + '\nمحتاجين ' + r.units + ' كيس' +
        (r.note ? '\n' + r.note : '') + '\n' + requestURL(r.id);

      mount('<div class="stack">' +
        '<div class="detail-hero">' +
          '<div class="detail-top">' + typeBadge(r.blood_type, 'lg') +
            '<div><h1>' + esc(r.hospital_name) + '</h1>' +
            '<div class="req-tags">' + urgencyPill(r.urgency) + statusPill(r.status) + '</div></div>' +
          '</div>' +
          '<div class="divider"></div>' +
          '<dl class="kv">' +
            '<dt>الفصيلة المطلوبة</dt><dd>' + esc(r.blood_type) + '</dd>' +
            '<dt>عدد الأكياس</dt><dd>' + r.units + ' كيس</dd>' +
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
          '<button class="btn btn-lg btn-block" id="pledge-btn">أنا متبرع — ابعت رقمي للمستشفى</button>' +
          '<div class="grid-2">' +
            '<a class="btn btn-outline" href="tel:' + esc(normPhone(r.contact_phone)) + '">اتصل بالمستشفى</a>' +
            '<a class="btn btn-outline" target="_blank" rel="noopener" href="' + waLink(r.contact_phone, 'بخصوص طلب الدم ' + r.blood_type) + '">واتساب</a>' +
          '</div>' +
        '</div>') +

        '<div class="card stack">' +
          '<b>ساعد الطلب يوصل</b>' +
          '<div class="grid-2">' +
            '<a class="btn btn-soft" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText) + '">مشاركة على واتساب</a>' +
            '<button class="btn btn-outline" id="copy-link">نسخ اللينك</button>' +
          '</div>' +
          '<div class="tiny muted">اللينك بيفتح لأي حد من غير تسجيل، فتقدر تبعته في جروبات الواتساب.</div>' +
        '</div>' +

        '<div class="card banner banner-info" style="display:block">' +
          '<b>قبل ما تتبرع:</b><div class="small" style="margin-top:4px">لازم يكون سنك من ١٨ لـ ٦٥ سنة، ووزنك ٥٠ كيلو أو أكتر، وفاضل ٣ شهور على آخر تبرع.</div>' +
        '</div>' +
      '</div>');

      var cb = $('#copy-link');
      if (cb) cb.addEventListener('click', function () { copyText(requestURL(r.id), 'لينك الطلب اتنسخ'); });
      var pb = $('#pledge-btn');
      if (pb) pb.addEventListener('click', function () { openPledge(r); });
    }, function (e) {
      mount('<div class="card"><div class="err">' + esc(errText(e)) + '</div></div>');
    });
  }

  /* ---------------- التسجيل كمتبرع على طلب ---------------- */
  function openPledge(r) {
    if (isHospital()) { toast('انت داخل بحساب مستشفى'); return; }
    var donor = isDonor() ? state.me : null;
    if (donor && !donor.can_donate) {
      openSheet('<h3>مش مسموح دلوقتي</h3>' +
        '<p class="small muted" style="margin-bottom:14px">لسه فاضل ' + donor.days_left + ' يوم على ما يحق لك تتبرع تاني. القاعدة الطبية: ٣ شهور بين كل تبرعين.</p>' +
        '<button class="btn btn-block btn-outline" onclick="sheetClose()">تمام</button>');
      return;
    }
    if (donor) {
      openSheet('<h3>تأكيد استعدادك للتبرع</h3>' +
        '<p class="small muted" style="margin-bottom:12px">هنبعت اسمك ورقمك (' + esc(prettyPhone(donor.phone)) + ') للمستشفى، وهما هيكلموك.</p>' +
        '<div class="field" style="margin-bottom:14px"><label class="label">ملاحظة (اختياري)</label>' +
        '<input class="input" id="p-note" placeholder="مثلاً: أقدر أجي بعد العصر"></div>' +
        '<div id="p-err"></div>' +
        '<button class="btn btn-lg btn-block" id="p-go" style="margin-top:10px">ابعت للمستشفى</button>');
    } else {
      openSheet('<h3>أنا متبرع</h3>' +
        '<p class="small muted" style="margin-bottom:12px">اكتب اسمك ورقمك، والمستشفى هيكلمك. لو عملت حساب متبرع، رقمك مش هيظهر غير للمستشفيات اللي تختار تساعدها.</p>' +
        '<div class="stack">' +
          '<div class="field"><label class="label">الاسم</label><input class="input" id="p-name" autocomplete="name"></div>' +
          '<div class="field"><label class="label">رقم الموبايل</label><input class="input" id="p-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></div>' +
          '<div class="field"><label class="label">ملاحظة (اختياري)</label><input class="input" id="p-note" placeholder="مثلاً: فصيلتي O+"></div>' +
        '</div>' +
        '<div id="p-err"></div>' +
        '<button class="btn btn-lg btn-block" id="p-go" style="margin-top:14px">ابعت للمستشفى</button>' +
        '<div class="tiny muted center" style="margin-top:10px"><a href="#/register/donor" style="color:var(--red);font-weight:700">عايز تسجل حساب متبرع دائم؟</a></div>');
    }
    $('#p-go').addEventListener('click', function () {
      var btn = this;
      var note = ($('#p-note') && $('#p-note').value.trim()) || '';
      var name = donor ? '' : (($('#p-name') && $('#p-name').value.trim()) || '');
      var phone = donor ? '' : (($('#p-phone') && $('#p-phone').value.trim()) || '');
      var errBox = $('#p-err');
      errBox.innerHTML = '';
      if (!donor) {
        if (!name) { errBox.innerHTML = '<div class="err" style="margin-top:10px">اكتب اسمك</div>'; return; }
        if (!validMobile(phone)) { errBox.innerHTML = '<div class="err" style="margin-top:10px">' + esc(phoneError(phone)) + '</div>'; return; }
      }
      btn.disabled = true; btn.textContent = 'بيبعت...';
      rpc('bd_pledge', { p_token: state.token || '', p_request_id: r.id, p_name: name, p_phone: phone, p_note: note })
        .then(function (res) {
          if (!res || !res.ok) {
            btn.disabled = false; btn.textContent = 'ابعت للمستشفى';
            errBox.innerHTML = '<div class="err" style="margin-top:10px">' + esc(res && res.error ? res.error : 'حصلت مشكلة') + '</div>';
            return;
          }
          closeSheet();
          toast(res.message || 'تم');
          renderRequestDetail(r.id);
        }, function (e) {
          btn.disabled = false; btn.textContent = 'ابعت للمستشفى';
          errBox.innerHTML = '<div class="err" style="margin-top:10px">' + esc(errText(e)) + '</div>';
        });
    });
  }

  /* ---------------- دخول ---------------- */
  function renderLogin() {
    if (state.me) { go('#/me'); return; }
    mount('<div class="stack">' +
      '<div><h1 style="font-size:21px;font-weight:800">دخول</h1>' +
      '<div class="small muted">برقم الموبايل وكلمة السر.</div></div>' +
      '<div class="card stack">' +
        '<div class="field"><label class="label">رقم الموبايل</label><input class="input" id="l-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></div>' +
        '<div class="field"><label class="label">كلمة السر</label><input class="input" id="l-pass" type="password" autocomplete="current-password"></div>' +
        '<div id="l-err"></div>' +
        '<button class="btn btn-lg btn-block" id="l-go">دخول</button>' +
      '</div>' +
      '<div class="card center small">معندكش حساب؟ <a href="#/register/donor" style="color:var(--red);font-weight:800">سجّل كمتبرع</a> أو <a href="#/register/hospital" style="color:var(--red);font-weight:800">كمستشفى</a></div>' +
    '</div>');
    function submit() {
      var phone = $('#l-phone').value.trim(), pass = $('#l-pass').value;
      var err = $('#l-err'); err.innerHTML = '';
      if (!validAnyPhone(phone)) { err.innerHTML = '<div class="err">' + esc(phoneError(phone)) + '</div>'; return; }
      if (!pass) { err.innerHTML = '<div class="err">اكتب كلمة السر</div>'; return; }
      var b = $('#l-go'); b.disabled = true; b.textContent = 'بيدخل...';
      rpc('bd_login', { p_phone: phone, p_password: pass }).then(function (res) {
        if (!res || !res.ok) {
          b.disabled = false; b.textContent = 'دخول';
          err.innerHTML = '<div class="err">' + esc(res && res.error ? res.error : 'مش قادر أدخل') + '</div>';
          return;
        }
        saveToken(res.token); state.me = res.user;
        toast('أهلاً ' + (res.user.name || ''));
        renderTabs();
        go(res.user.role === 'hospital' ? '#/hospital' : '#/me');
      }, function (e) {
        b.disabled = false; b.textContent = 'دخول';
        err.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>';
      });
    }
    $('#l-go').addEventListener('click', submit);
    $('#l-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  /* ---------------- تسجيل ---------------- */
  function typePicker(sel) {
    return '<div class="type-picker" id="tp">' + TYPES.map(function (t) {
      return '<button type="button" data-t="' + t + '" aria-pressed="' + (sel === t ? 'true' : 'false') + '">' + t + '</button>';
    }).join('') + '</div>';
  }
  function govSelect(id, sel) {
    return '<select class="select" id="' + id + '"><option value="">اختار المحافظة</option>' +
      GOVS.map(function (g) { return '<option value="' + esc(g) + '"' + (sel === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>';
  }
  function yearsSelect(id, sel) {
    var out = '<select class="select" id="' + id + '"><option value="">اختار سنة الميلاد</option>';
    for (var y = 2008; y >= 1961; y--) out += '<option value="' + y + '"' + (String(sel) === String(y) ? ' selected' : '') + '>' + y + '</option>';
    return out + '</select>';
  }

  function renderRegister(kind) {
    if (state.me) { go('#/me'); return; }
    var isHosp = kind === 'hospital';
    var seg = '<div class="seg" style="margin-bottom:6px">' +
      '<button type="button" data-k="donor" aria-pressed="' + (!isHosp) + '">متبرع</button>' +
      '<button type="button" data-k="hospital" aria-pressed="' + isHosp + '">مستشفى / بنك دم</button></div>';

    var donorForm = '<div class="stack">' +
      '<div class="field"><label class="label">اسمك</label><input class="input" id="r-name" autocomplete="name" placeholder="الاسم بالكامل"></div>' +
      '<div class="field"><label class="label">فصيلتك</label>' + typePicker('') + '</div>' +
      '<div class="field"><label class="label">محافظتك</label>' + govSelect('r-gov', '') + '</div>' +
      '<div class="field"><label class="label">رقم الموبايل</label><input class="input" id="r-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></div>' +
      '<div class="field"><label class="label">كلمة السر</label><input class="input" id="r-pass" type="password" autocomplete="new-password">' +
        '<div class="hint">٦ حروف أو أرقام على الأقل، وانت اللي هتفتح بيها تاني.</div></div>' +
      '<div class="banner banner-info small">بكده خلصت. تقدر بعدين تضيف منطقتك ووزنك وتاريخ آخر تبرع من «حسابي».<br>رقمك مش بيظهر لأي حد، وبيتبعت بس للمستشفى اللي تختار تساعدها.</div>' +
      '<div id="r-err"></div>' +
      '<button class="btn btn-lg btn-block" id="r-go">إنشاء الحساب</button>' +
    '</div>';

    var hospForm = '<div class="stack">' +
      '<div class="field"><label class="label">اسم المستشفى أو بنك الدم</label><input class="input" id="h-org" placeholder="مثلاً: مستشفى أسيوط الجامعي"></div>' +
      '<div class="grid-2">' +
        '<div class="field"><label class="label">النوع</label><select class="select" id="h-kind">' +
          '<option value="hospital">مستشفى</option><option value="bloodbank">بنك دم</option><option value="center">مركز تجميع</option></select></div>' +
        '<div class="field"><label class="label">المحافظة</label>' + govSelect('h-gov', '') + '</div>' +
      '</div>' +
      '<div class="grid-2">' +
        '<div class="field"><label class="label">المنطقة</label><input class="input" id="h-area"></div>' +
        '<div class="field"><label class="label">رقم التواصل للطلبات</label><input class="input" id="h-contact" inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
      '</div>' +
      '<div class="field"><label class="label">العنوان بالتفصيل</label><input class="input" id="h-address" placeholder="الشارع، أقرب علامة"></div>' +
      '<div class="field"><label class="label">رقم الترخيص / كود المنشأة (اختياري)</label><input class="input" id="h-license"></div>' +
      '<div class="divider"></div>' +
      '<div class="field"><label class="label">رقم الموبايل للدخول</label><input class="input" id="h-phone" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel"></div>' +
      '<div class="field"><label class="label">كلمة السر</label><input class="input" id="h-pass" type="password" autocomplete="new-password"></div>' +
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
    var picked = '';
    Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (b) {
      b.addEventListener('click', function () {
        picked = b.getAttribute('data-t');
        Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });

    $('#r-go').addEventListener('click', function () {
      var b = this, err = $('#r-err'); err.innerHTML = '';
      function fail(m) {
        var extra = (m.indexOf('متسجل') !== -1) ? ' <a href="#/login" style="color:inherit;text-decoration:underline;font-weight:800">ادخل بحسابك</a>' : '';
        err.innerHTML = '<div class="err">' + esc(m) + extra + '</div>';
        err.scrollIntoView({ block: 'center' });
        b.disabled = false; b.textContent = isHosp ? 'إنشاء حساب المستشفى' : 'إنشاء حساب متبرع';
      }
      b.disabled = true; b.textContent = 'ثانية واحدة...';
      var p;
      if (isHosp) {
        p = {
          p_phone: $('#h-phone').value.trim(), p_password: $('#h-pass').value,
          p_org: $('#h-org').value.trim(), p_kind: $('#h-kind').value,
          p_gov: $('#h-gov').value, p_area: $('#h-area').value.trim(),
          p_address: $('#h-address').value.trim(), p_contact: $('#h-contact').value.trim(),
          p_license: $('#h-license').value.trim()
        };
        if (!p.p_org) return fail('اكتب اسم المستشفى');
        if (!p.p_gov) return fail('اختار المحافظة');
        if (!p.p_address) return fail('اكتب العنوان');
        if (!validAnyPhone(p.p_contact)) return fail(phoneError(p.p_contact));
      } else {
        p = {
          p_phone: $('#r-phone').value.trim(), p_password: $('#r-pass').value,
          p_name: $('#r-name').value.trim(), p_blood: picked,
          p_gov: $('#r-gov').value, p_area: '',
          p_birth_year: null, p_weight: null,
          p_last_donation: null, p_notes: ''
        };
        if (!p.p_name) return fail('اكتب اسمك');
        if (!p.p_blood) return fail('اختار فصيلة الدم');
        if (!p.p_gov) return fail('اختار المحافظة');
        if (!validAnyPhone(p.p_phone)) return fail(phoneError(p.p_phone));
        if (!p.p_password || p.p_password.length < 6) return fail('كلمة السر ٦ حروف على الأقل');
      }
      rpc(isHosp ? 'bd_register_hospital' : 'bd_register_donor', p).then(function (res) {
        if (!res || !res.ok) return fail(res && res.error ? res.error : 'مش قادر أسجل');
        saveToken(res.token); state.me = res.user;
        renderTabs();
        if (isHosp) {
          toast('اتسجلت. حسابك مستني تفعيل من الإدارة');
          go('#/hospital');
        } else {
          toast('أهلاً بيك. حسابك جاهز');
          go('#/welcome');
        }
      }, function (e) { fail(errText(e)); });
    });
  }

  /* ---------------- حسابي ---------------- */
  function renderMe() {
    if (!state.me) {
      mount('<div class="stack">' +
        '<div class="card">' +
          '<div class="center" style="padding:8px 0 14px">' +
            '<div class="brand-mark" style="margin:0 auto 12px;width:52px;height:52px;border-radius:16px">' +
            '<svg viewBox="0 0 24 24" fill="none" style="width:28px;height:28px"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" fill="currentColor"/><path d="M12 10.6v6M9 13.6h6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg></div>' +
            '<b style="font-size:17px">سجّل حسابك</b>' +
            '<div class="small muted" style="margin-top:4px">حساب المتبرع بيوريك الطلبات المتوافقة مع فصيلتك في محافظتك، وحساب المستشفى بيسمح بنشر طلبات موثّقة.</div>' +
          '</div>' +
          '<div class="stack">' +
            '<a class="btn btn-lg btn-block" href="#/register/donor">تسجيل متبرع</a>' +
            '<a class="btn btn-block btn-outline" href="#/register/hospital">تسجيل مستشفى / بنك دم</a>' +
            '<a class="btn btn-block btn-ghost" href="#/login">عندي حساب — دخول</a>' +
          '</div>' +
        '</div>' +
        '<div class="card banner banner-info"><b>ليه حساب؟</b><div class="small" style="margin-top:4px">عشان الطلبات توصلك على طول حسب فصيلتك ومحافظتك، وعشان المستشفى تعرف إنك متبرع حقيقي.</div></div>' +
      '</div>');
      return;
    }
    if (isHospital()) { go('#/hospital'); return; }
    renderDonorHome();
  }

  function renderDonorHome() {
    loadingBox();
    Promise.all([
      rpc('bd_matching_requests', { p_token: state.token }).catch(function () { return { requests: [] }; }),
      rpc('bd_my_pledges', { p_token: state.token }).catch(function () { return { pledges: [] }; })
    ]).then(function (res) {
      var m = res[0] || {}, pledges = (res[1] && res[1].pledges) || [];
      var me = state.me;
      var reqs = m.requests || [];
      var elig = me.can_donate
        ? '<span class="pill pill-open"><span class="pill-dot"></span>تقدر تتبرع دلوقتي</span>'
        : '<span class="pill pill-urgent"><span class="pill-dot"></span>فاضل ' + me.days_left + ' يوم</span>';

      var list = reqs.length
        ? '<div class="card flush">' + reqs.map(reqCard).join('') + '</div>'
        : '<div class="card">' + emptyBox('مفيش طلبات متوافقة دلوقتي', 'أول ما مستشفى تنشر طلب لفصيلتك، هيظهر هنا.') + '</div>';

      var plist = pledges.length
        ? '<div class="card flush">' + pledges.map(function (p) {
            var r = p.request || {};
            return '<a class="rowitem" href="#/q/' + r.id + '">' + typeBadge(r.blood_type, 'sm') +
              '<div class="grow"><div class="t1">' + esc(r.hospital_name || '') + '</div>' +
              '<div class="t2">' + esc(r.governorate || '') + ' · ' + timeAgo(p.created_at) + '</div></div>' +
              statusPill(r.status) + '</a>';
          }).join('') + '</div>'
        : '<div class="card small muted center" style="padding:18px">لسه ما سجلتش استعدادك في أي طلب.</div>';

      mount('<div class="stack">' +
        '<div class="card">' +
          '<div class="row">' + typeBadge(me.blood_type, 'lg') +
            '<div class="grow"><div style="font-size:17px;font-weight:800">' + esc(me.name) + '</div>' +
            '<div class="small muted">' + esc(me.governorate) + (me.area ? ' — ' + esc(me.area) : '') + '</div></div>' +
            '<button class="icon-btn" id="d-edit" aria-label="تعديل البيانات"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20h4l10-10-4-4L4 16v4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>' +
          '</div>' +
          '<div class="row" style="margin-top:12px;flex-wrap:wrap;gap:6px">' + elig +
            '<span class="pill">' + esc(prettyPhone(me.phone)) + '</span>' +
            (me.last_donation ? '<span class="pill">آخر تبرع: ' + arDate(me.last_donation) + '</span>' : '<span class="pill">مفيش تبرع مسجل</span>') +
          '</div>' +
          (me.can_donate ? '' : '<div class="banner banner-warn small" style="margin-top:12px">القاعدة الطبية: ٣ شهور بين كل تبرعين. هتقدر تسجل استعدادك تاني بعد ' + me.days_left + ' يوم.</div>') +
        '</div>' +
        (reqs.length
          ? '<a class="card row" href="#/requests" style="gap:10px;align-items:center;justify-content:space-between;font-size:14px;font-weight:700">' +
              '<span>' + reqs.length + ' طلب محتاج فصيلتك ' + esc(me.blood_type) + '</span><span style="color:var(--red)">‹</span></a>'
          : '') +
        '<div class="section-title"><h2>استعداداتي</h2></div>' +
        plist +
        '<button class="btn btn-ghost btn-block" id="d-out" style="margin-top:6px">خروج</button>' +
      '</div>');

      $('#d-edit').addEventListener('click', function () { donorEditSheet(); });
      $('#d-out').addEventListener('click', logout);
    });
  }

  function donorEditSheet() {
    var me = state.me;
    openSheet('<h3>تعديل بياناتي</h3>' +
      '<div class="stack" style="margin-top:12px">' +
        '<div class="field"><label class="label">الاسم</label><input class="input" id="e-name" value="' + esc(me.name) + '"></div>' +
        '<div class="field"><label class="label">فصيلة الدم</label>' + typePicker(me.blood_type) + '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">المحافظة</label>' + govSelect('e-gov', me.governorate) + '</div>' +
          '<div class="field"><label class="label">المنطقة</label><input class="input" id="e-area" value="' + esc(me.area || '') + '"></div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">سنة الميلاد</label>' + yearsSelect('e-year', me.birth_year) + '</div>' +
          '<div class="field"><label class="label">الوزن</label><input class="input" id="e-weight" inputmode="numeric" value="' + (me.weight || '') + '"></div>' +
        '</div>' +
        '<div class="field"><label class="label">آخر تبرع</label><input class="input" id="e-last" type="date" max="' + todayISO() + '" value="' + (me.last_donation || '') + '">' +
          '<div class="hint">كل ما تسجل تبرع جديد، المنصة تحسب لك الميعاد المسموح للتبرع اللي بعده.</div></div>' +
        '<div id="e-err"></div>' +
        '<button class="btn btn-lg btn-block" id="e-go">حفظ</button>' +
      '</div>');
    var picked = me.blood_type;
    Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (b) {
      b.addEventListener('click', function () {
        picked = b.getAttribute('data-t');
        Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $('#e-go').addEventListener('click', function () {
      var b = this, err = $('#e-err'); err.innerHTML = '';
      b.disabled = true; b.textContent = 'ثانية واحدة...';
      rpc('bd_update_donor', {
        p_token: state.token, p_name: $('#e-name').value.trim(), p_blood: picked,
        p_gov: $('#e-gov').value, p_area: $('#e-area').value.trim(),
        p_birth_year: $('#e-year').value ? parseInt($('#e-year').value, 10) : null,
        p_weight: $('#e-weight').value ? parseInt($('#e-weight').value, 10) : null,
        p_last_donation: $('#e-last').value || null, p_notes: ''
      }).then(function (res) {
        if (!res || !res.ok) {
          b.disabled = false; b.textContent = 'حفظ';
          err.innerHTML = '<div class="err">' + esc(res && res.error ? res.error : 'مش قادر أحفظ') + '</div>';
          return;
        }
        state.me = res.user; closeSheet(); toast('اتحفظ'); renderDonorHome();
      }, function (e) {
        b.disabled = false; b.textContent = 'حفظ';
        err.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>';
      });
    });
  }

  /* ---------------- لوحة المستشفى ---------------- */
  function pendingCard(me) {
    return '<div class="card">' +
      '<div style="font-size:16.5px;font-weight:800">حسابك مستني تفعيل من إدارة «دم»</div>' +
      '<div class="small muted" style="margin:6px 0 12px">مفيش حاجة تانية تعملها من هنا دلوقتي. اللي بيحصل بعد كده:</div>' +
      '<div class="stack" style="gap:9px;font-size:13.5px;line-height:1.6">' +
        '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill">١</span><span>الإدارة بتراجع اسم المستشفى ورقم الترخيص اللي كتبتهم.</span></div>' +
        '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill">٢</span><span>لو محتاجين أي حاجة، هنكلمك على ' + esc(prettyPhone(me.contact_phone || me.phone)) + '.</span></div>' +
        '<div class="row" style="gap:8px;align-items:flex-start"><span class="pill">٣</span><span>أول ما يتفعّل حسابك، هتقدر تنشر طلبات وتظهر للمتبرعين على طول.</span></div>' +
      '</div>' +
      '<div class="tiny muted" style="margin-top:12px">التفعيل هو اللي بيخلي المتبرعين يثقوا إن الطلب من مستشفى حقيقية.</div>' +
    '</div>';
  }

  function renderHospital() {
    if (!state.me) { go('#/login'); return; }
    if (!isHospital()) { go('#/me'); return; }
    loadingBox();
    rpc('bd_my_requests', { p_token: state.token }).then(function (res) {
      var reqs = (res && res.requests) || [];
      var me = state.me;
      var open = reqs.filter(function (r) { return r.status === 'open'; }).length;
      var totalPledges = reqs.reduce(function (a, r) { return a + (r.pledges || 0); }, 0);

      var cards = reqs.length ? reqs.map(function (r) {
        return '<div class="card">' +
          '<div class="row-between" style="align-items:flex-start">' +
            '<div class="row">' + typeBadge(r.blood_type) +
              '<div><div style="font-weight:800">' + esc(r.blood_type) + ' — ' + r.units + ' كيس</div>' +
              '<div class="tiny muted">' + timeAgo(r.created_at) + (r.area ? ' · ' + esc(r.area) : '') + '</div></div>' +
            '</div>' + statusPill(r.status) +
          '</div>' +
          '<div class="req-tags" style="margin-top:10px">' + urgencyPill(r.urgency) +
            '<span class="pill">' + (r.pledges || 0) + ' متبرع سجل</span></div>' +
          '<div class="grid-2" style="margin-top:12px">' +
            '<button class="btn btn-sm btn-soft" data-pledges="' + r.id + '">المتبرعين' + (r.pledges ? ' (' + r.pledges + ')' : '') + '</button>' +
            (r.status === 'open'
              ? '<button class="btn btn-sm btn-outline" data-close="' + r.id + '">اقفل الطلب</button>'
              : '<a class="btn btn-sm btn-outline" href="#/q/' + r.id + '">صفحة الطلب</a>') +
          '</div>' +
        '</div>';
      }).join('') : '<div class="card">' + emptyBox('مفيش طلبات لسه',
          me.verified ? 'اضغط «+ طلب دم جديد» فوق، والطلب هيظهر للمتبرعين المتوافقين في نفس المحافظة.'
                      : 'أول ما يتفعّل حسابك هتقدر تنشر طلبات.') + '</div>';

      mount('<div class="stack">' +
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
            '<span class="pill">' + open + ' طلب مفتوح</span>' +
            '<span class="pill">' + totalPledges + ' متبرع</span>' +
          '</div>' +
        '</div>' +

        (me.verified ? '<button class="btn btn-lg btn-block" id="h-new">+ طلب دم جديد</button>' : pendingCard(me)) +

        '<div class="section-title"><h2>طلباتي</h2></div>' +
        cards +
        '<button class="btn btn-ghost btn-block" id="h-out" style="margin-top:6px">خروج</button>' +
      '</div>');

      $('#h-edit').addEventListener('click', function () { hospitalEditSheet(); });
      $('#h-out').addEventListener('click', logout);
      var hn = $('#h-new');
      if (hn) hn.addEventListener('click', newRequestSheet);
      var n2 = $('#h-new2');
      if (n2) n2.addEventListener('click', function () { newRequestSheet(); });
      Array.prototype.forEach.call(document.querySelectorAll('[data-pledges]'), function (b) {
        b.addEventListener('click', function () { pledgesSheet(b.getAttribute('data-pledges')); });
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
        b.addEventListener('click', function () { closeRequest(b.getAttribute('data-close')); });
      });
    }, function (e) {
      mount('<div class="card"><div class="err">' + esc(errText(e)) + '</div></div>');
    });
  }

  function closeRequest(id) {
    openSheet('<h3>تقفيل الطلب</h3>' +
      '<p class="small muted" style="margin:6px 0 14px">اختار سبب التقفيل. الطلب المقفول مش هيظهر للمتبرعين تاني.</p>' +
      '<div class="stack">' +
        '<button class="btn btn-block" data-st="fulfilled">اتغطى — لقينا متبرعين</button>' +
        '<button class="btn btn-outline btn-block" data-st="closed">إلغاء الطلب</button>' +
        '<button class="btn btn-ghost btn-block" id="c-cancel">رجوع</button>' +
      '</div>');
    $('#c-cancel').addEventListener('click', closeSheet);
    Array.prototype.forEach.call(document.querySelectorAll('[data-st]'), function (b) {
      b.addEventListener('click', function () {
        rpc('bd_set_request_status', { p_token: state.token, p_id: id, p_status: b.getAttribute('data-st') })
          .then(function (res) {
            if (!res || !res.ok) { toast(res && res.error ? res.error : 'مش قادر'); return; }
            closeSheet(); toast('اتقفل'); renderHospital();
          }, function (e) { toast(errText(e)); });
      });
    });
  }

  function newRequestSheet() {
    var me = state.me;
    openSheet('<h3>طلب دم جديد</h3>' +
      '<div class="stack" style="margin-top:12px">' +
        '<div class="field"><label class="label">الفصيلة المطلوبة</label>' + typePicker('') + '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">عدد الأكياس</label><input class="input" id="n-units" inputmode="numeric" value="1"></div>' +
          '<div class="field"><label class="label">درجة الاستعجال</label><select class="select" id="n-urg"><option value="normal">عادي</option><option value="urgent">مستعجل</option><option value="critical">حالة حرجة</option></select></div>' +
        '</div>' +
        '<div class="field"><label class="label">لصالح مريض (اختياري)</label><input class="input" id="n-patient" placeholder="اسم المريض أو رقم الملف"></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">المحافظة</label>' + govSelect('n-gov', me.governorate) + '</div>' +
          '<div class="field"><label class="label">المنطقة</label><input class="input" id="n-area" value="' + esc(me.area || '') + '"></div>' +
        '</div>' +
        '<div class="field"><label class="label">العنوان</label><input class="input" id="n-address" value="' + esc(me.address || '') + '"></div>' +
        '<div class="field"><label class="label">رقم التواصل</label><input class="input" id="n-contact" inputmode="tel" value="' + esc(me.contact_phone || '') + '"></div>' +
        '<div class="field"><label class="label">ملاحظات</label><textarea class="input" id="n-note" placeholder="مثلاً: الحالة في الرعاية، محتاجين التبرع النهاردة"></textarea></div>' +
        '<div id="n-err"></div>' +
        '<button class="btn btn-lg btn-block" id="n-go">نشر الطلب</button>' +
        '<div class="tiny muted center">الطلب هيتنشر باسم المستشفى وهيبان لكل المتبرعين المتوافقين مع الفصيلة.</div>' +
      '</div>');
    var picked = '';
    Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (b) {
      b.addEventListener('click', function () {
        picked = b.getAttribute('data-t');
        Array.prototype.forEach.call(document.querySelectorAll('#tp button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    $('#n-go').addEventListener('click', function () {
      var b = this, err = $('#n-err'); err.innerHTML = '';
      function fail(m) { err.innerHTML = '<div class="err">' + esc(m) + '</div>'; b.disabled = false; b.textContent = 'نشر الطلب'; }
      if (!picked) return fail('اختار الفصيلة');
      var units = parseInt($('#n-units').value, 10);
      if (!units || units < 1) return fail('عدد الأكياس مش مظبوط');
      if (!$('#n-address').value.trim()) return fail('اكتب العنوان');
      if (!validAnyPhone($('#n-contact').value)) return fail(phoneError($('#n-contact').value));
      b.disabled = true; b.textContent = 'بينشر...';
      rpc('bd_create_request', {
        p_token: state.token, p_blood: picked, p_units: units,
        p_patient: $('#n-patient').value.trim(), p_hospital_name: '',
        p_gov: $('#n-gov').value, p_area: $('#n-area').value.trim(),
        p_address: $('#n-address').value.trim(), p_contact: $('#n-contact').value.trim(),
        p_note: $('#n-note').value.trim(), p_urgency: $('#n-urg').value
      }).then(function (res) {
        if (!res || !res.ok) return fail(res && res.error ? res.error : 'مش قادر أنشر');
        closeSheet(); toast('الطلب اتنشر'); renderHospital();
      }, function (e) { fail(errText(e)); });
    });
  }

  function pledgesSheet(id) {
    openSheet('<h3>المتبرعين اللي سجلوا</h3><div id="pl-box" style="margin-top:12px"><div class="spinner"></div></div>');
    rpc('bd_request_pledges', { p_token: state.token, p_id: id }).then(function (res) {
      var box = $('#pl-box');
      if (!res || !res.ok) { box.innerHTML = '<div class="err">' + esc(res && res.error ? res.error : 'مش قادر أجيب البيانات') + '</div>'; return; }
      var list = res.pledges || [];
      if (!list.length) { box.innerHTML = '<div class="small muted center" style="padding:18px">لسه محدش سجل. شارك صفحة الطلب على واتساب عشان توصل أسرع.</div>'; return; }
      box.innerHTML = list.map(function (p) {
        return '<div class="rowitem" style="padding-inline:0">' +
          '<div class="grow"><div class="t1">' + esc(p.name) + (p.registered ? ' <span class="pill pill-open tiny">مسجل</span>' : '') + '</div>' +
          '<div class="t2" dir="ltr" style="text-align:right">' + esc(prettyPhone(p.phone)) + (p.note ? ' · ' + esc(p.note) : '') + '</div></div>' +
          '<a class="icon-btn" href="tel:' + esc(normPhone(p.phone)) + '" aria-label="اتصال"><svg viewBox="0 0 24 24" fill="none"><path d="M6.5 4h3l1.5 4-2 1.5a11 11 0 0 0 5.5 5.5L16 13l4 1.5v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg></a>' +
          '<a class="icon-btn wa" target="_blank" rel="noopener" href="' + waLink(p.phone, 'بخصوص طلب الدم في ' + (state.me.org_name || 'مستشفانا')) + '" aria-label="واتساب"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5 0-2.3-.2-4.4-2.1-1.8-1.6-2.4-3.3-2.5-3.8-.1-.5.5-1.5 1-1.8.2-.1.4-.1.6-.1h.4c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.5l-.4.5c-.1.2-.3.3-.1.6.2.3.7 1.1 1.5 1.8.9.8 1.6 1 1.9 1.1.2.1.4 0 .5-.1l.7-.8c.2-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3 0 .1 0 .6-.2 1.1Z"/></svg></a>' +
        '</div>';
      }).join('');
    }, function (e) { $('#pl-box').innerHTML = '<div class="err">' + esc(errText(e)) + '</div>'; });
  }

  function hospitalEditSheet() {
    var me = state.me;
    openSheet('<h3>بيانات المستشفى</h3>' +
      '<div class="stack" style="margin-top:12px">' +
        '<div class="field"><label class="label">الاسم</label><input class="input" id="he-org" value="' + esc(me.org_name || '') + '"></div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">النوع</label><select class="select" id="he-kind">' +
            '<option value="hospital"' + (me.kind === 'hospital' ? ' selected' : '') + '>مستشفى</option>' +
            '<option value="bloodbank"' + (me.kind === 'bloodbank' ? ' selected' : '') + '>بنك دم</option>' +
            '<option value="center"' + (me.kind === 'center' ? ' selected' : '') + '>مركز تجميع</option></select></div>' +
          '<div class="field"><label class="label">المحافظة</label>' + govSelect('he-gov', me.governorate) + '</div>' +
        '</div>' +
        '<div class="grid-2">' +
          '<div class="field"><label class="label">المنطقة</label><input class="input" id="he-area" value="' + esc(me.area || '') + '"></div>' +
          '<div class="field"><label class="label">رقم التواصل</label><input class="input" id="he-contact" inputmode="tel" value="' + esc(me.contact_phone || '') + '"></div>' +
        '</div>' +
        '<div class="field"><label class="label">العنوان</label><input class="input" id="he-address" value="' + esc(me.address || '') + '"></div>' +
        '<div class="field"><label class="label">رقم الترخيص</label><input class="input" id="he-license" value="' + esc(me.license_no || '') + '"></div>' +
        '<div id="he-err"></div>' +
        '<button class="btn btn-lg btn-block" id="he-go">حفظ</button>' +
      '</div>');
    $('#he-go').addEventListener('click', function () {
      var b = this, err = $('#he-err'); err.innerHTML = '';
      b.disabled = true; b.textContent = 'ثانية واحدة...';
      rpc('bd_update_hospital', {
        p_token: state.token, p_org: $('#he-org').value.trim(), p_kind: $('#he-kind').value,
        p_gov: $('#he-gov').value, p_area: $('#he-area').value.trim(),
        p_address: $('#he-address').value.trim(), p_contact: $('#he-contact').value.trim(),
        p_license: $('#he-license').value.trim()
      }).then(function (res) {
        if (!res || !res.ok) {
          b.disabled = false; b.textContent = 'حفظ';
          err.innerHTML = '<div class="err">' + esc(res && res.error ? res.error : 'مش قادر أحفظ') + '</div>';
          return;
        }
        state.me = res.user; closeSheet(); toast('اتحفظ'); renderHospital();
      }, function (e) {
        b.disabled = false; b.textContent = 'حفظ';
        err.innerHTML = '<div class="err">' + esc(errText(e)) + '</div>';
      });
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
        '<div class="small muted" style="margin-top:6px">أهلاً ' + esc(me.name) + ' — حسابك جاهز، وأي مستشفى تنشر طلب لفصيلتك هتلاقيه في التطبيق.</div>' +
        '<div class="row" style="justify-content:center;gap:6px;margin-top:14px;flex-wrap:wrap">' +
          '<span class="pill pill-open">' + esc(me.blood_type) + '</span>' +
          '<span class="pill">' + esc(me.governorate) + '</span>' +
          '<span class="pill">' + esc(prettyPhone(me.phone)) + '</span>' +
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
        step('١', 'سجل حسابك', 'اسمك، فصيلتك، محافظتك، رقمك، وكلمة سر. خمس خانات وخلاص.') +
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
        '<div class="small muted" style="margin-top:4px">' +
        '<b>المتبرع:</b> الاسم، رقم الموبايل، فصيلة الدم، المحافظة والمنطقة، سنة الميلاد، الوزن، تاريخ آخر تبرع.<br>' +
        '<b>المستشفى أو بنك الدم:</b> اسم المنشأة، النوع، العنوان، رقم التواصل، رقم الترخيص (لو موجود)، وبيانات الدخول.<br>' +
        'مش بنجمع أي بيانات عن الموقع الجغرافي ولا بنتابع الموبايل.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٢. مين يشوف أرقام المتبرعين</b>' +
        '<div class="small muted" style="margin-top:4px">أرقام المتبرعين مش بتظهر في أي قايمة أو صفحة عامة، ولا بتتباع ولا بتتشارك مع أي جهة.<br>' +
        'الرقم بيتبعت لمستشفى واحدة بس: المستشفى اللي صاحب الطلب، ولما المتبرع نفسه يضغط «أنا متبرع» على الطلب ده. ساعتها المستشفى تشوف اسمه ورقمه عشان تكلمه.<br>' +
        'المتبرع يقدر يسجل استعداده في أي طلب أو ميسجلش، ومفيش حد بياخد رقمه من غير ما يبعته بنفسه.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٣. بيانات صحية</b>' +
        '<div class="small muted" style="margin-top:4px">فصيلة الدم والوزن وسنة الميلاد وتاريخ آخر تبرع بيانات صحية. بتتحفظ على سيرفر محمي، والوصول ليها بيتم من خلال عمليات محددة في المنصة مش من قايمة مفتوحة، ومفيش أي حد يقدر يقرأ الجداول مباشرة.<br>' +
        'كلمة السر بتتحفظ مشفّرة (هاش) ومحدش يقدر يقراها، ولا إحنا نفسنا.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٤. المستشفيات بتتراجع قبل النشر</b>' +
        '<div class="small muted" style="margin-top:4px">كل حساب مستشفى أو بنك دم بيتراجع من إدارة المنصة قبل تفعيله، وبعد كده بس يقدر ينشر طلبات دم. ده بيمنع الطلبات الكاذبة أو غير الطبية.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٥. مدة الحفظ والحذف</b>' +
        '<div class="small muted" style="margin-top:4px">بياناتك بتتحفظ طول ما حسابك شغال. تقدر تطلب حذف حسابك في أي وقت، وبياناتك بتتشال من قواعد البيانات. الطلبات القديمة بتتقفل بعد ما تتغطى وبتفضل للتوثيق بدون أرقام متبرعين.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٦. مسؤولية طبية</b>' +
        '<div class="small muted" style="margin-top:4px">المنصة أداة توصيل بين المستشفيات والمتبرعين، ومش بديل عن الفحص الطبي أو بنوك الدم الرسمية. قرار التبرع في كل الأحوال بيد الطبيب والمتبرع، وكل مستشفى مسؤولة عن إجراءاتها.</div></div>' +

        '<div class="divider"></div>' +
        '<div><b>٧. التواصل</b>' +
        '<div class="small muted" style="margin-top:4px">لأي سؤال عن بياناتك أو لطلب حذف الحساب، كلم إدارة المنصة من داخل التطبيق.</div></div>' +
      '</div>' +

      '<div class="card banner banner-info"><b>باختصار:</b> <span class="small">رقمك مش بيظهر لحد. بيتبعت بس للمستشفى اللي تختار تساعدها، وانت اللي بتقرر.</span></div>' +
    '</div>');
  }

  /* ---------------- التثبيت ---------------- */
  var deferredPrompt = null;
  function installHidden() {
    try { return localStorage.getItem('dam.v2.installx') === '1'; } catch (e) { return false; }
  }
  function installBtnHTML() {
    return '<button type="button" class="card row install-mini" id="install-btn" hidden>' +
      '<span style="display:flex;align-items:center;gap:9px">' +
        '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style="width:17px;height:17px;color:var(--red);flex:none">' +
          '<path d="M12 4.5v9.5m0 0 3.4-3.4M12 14l-3.4-3.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<path d="M5 17.6v.9A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
        '</svg>' +
        '<span>ثبّت «دم» على موبايلك</span>' +
      '</span>' +
      '<span style="color:var(--red)">‹</span></button>';
  }
  function syncInstallBtn() {
    var b = document.getElementById('install-btn');
    if (!b) return;
    b.hidden = !deferredPrompt || installHidden();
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
    var b = (e.target && e.target.closest) ? e.target.closest('#install-btn') : null;
    if (!b) return;
    e.preventDefault();
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; }
    else { toast('من قايمة المتصفح اختار «إضافة إلى الشاشة الرئيسية»'); }
    syncInstallBtn();
  });

  /* ---------------- تحديث تلقائي عند الرجوع للتطبيق ---------------- */
  var lastVisible = Date.now();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - lastVisible < 4000) return;
    lastVisible = Date.now();
    var h = location.hash || '#/';
    if (h === '#/' || h.indexOf('#/requests') === 0 || h.indexOf('#/me') === 0 || h.indexOf('#/hospital') === 0) { softNav = true; route(); }
  });

  /* ---------------- البداية ---------------- */
  function boot() {
    state.token = loadToken();
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }
    if (!location.hash) location.hash = '#/';
    refreshMe().then(function () {
      renderTabs();
      route();
    });
  }

  boot();
})();
