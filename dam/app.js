/* ================= دم — app ================= */
(function () {
  'use strict';

  /* ---------- إعدادات ---------- */
  var SB_URL = 'https://kibpwrwjhmvtuyecuwur.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpYnB3cndqaG12dHV5ZWN1d3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwNjA4OTIsImV4cCI6MjExMzYzNjg5Mn0.v3EjW-LMwzhG03Da_a3IvA7Y1Q84_USlO7x2vU3gP78';

  var TYPES = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

  /* الفصائل اللي ينفع صاحبها يتبرع لصاحب الفصيلة دي */
  var CAN_GIVE_TO = {
    'O-':  ['O-'],
    'O+':  ['O-', 'O+'],
    'A-':  ['O-', 'A-'],
    'A+':  ['O-', 'O+', 'A-', 'A+'],
    'B-':  ['O-', 'B-'],
    'B+':  ['O-', 'O+', 'B-', 'B+'],
    'AB-': ['O-', 'A-', 'B-', 'AB-'],
    'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
  };

  var COOLDOWN = 90;                 /* ٣ شهور بين كل تبرعين */
  var K_ME = 'dam.me.v2';
  var K_REQS = 'dam.requests.v2';

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ---------- تخزين محلي (معرّفات بس) ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function myId() { return read(K_ME, ''); }
  function myReqs() { var r = read(K_REQS, []); return Array.isArray(r) ? r : []; }

  /* ---------- Supabase REST ---------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = {
      'apikey': SB_KEY,
      'Authorization': 'Bearer ' + SB_KEY,
      'Content-Type': 'application/json'
    };
    if (opts.prefer) headers['Prefer'] = opts.prefer;
    return fetch(SB_URL + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      if (!r.ok) {
        return r.text().then(function (t) {
          throw new Error('API ' + r.status + ': ' + t.slice(0, 300));
        });
      }
      if (r.status === 204) return null;
      return r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }

  /* ---------- أدوات ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }
  function intlPhone(raw) {
    var d = digits(raw);
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === '0') return '2' + d;
    if (d.length === 10 && d.charAt(0) === '1') return '20' + d;
    return d;
  }
  function prettyPhone(raw) {
    var d = digits(raw);
    return d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7) : d;
  }
  function validPhone(raw) {
    var d = digits(raw);
    return (d.length === 11 && /^01[0125]/.test(d)) || (d.length >= 10 && d.length <= 15);
  }
  function todayISO() {
    var d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function arDate(iso) {
    if (!iso) return '';
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
        .format(new Date(String(iso).length <= 10 ? iso + 'T00:00:00' : iso));
    } catch (e) { return iso; }
  }
  function timeAgo(iso) {
    var mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (mins < 1) return 'دلوقتي';
    if (mins < 60) return 'من ' + mins + ' دقيقة';
    var h = Math.round(mins / 60);
    if (h < 24) return 'من ' + h + ' ساعة';
    var d = Math.round(h / 24);
    if (d === 1) return 'من يوم';
    if (d < 30) return 'من ' + d + ' أيام';
    return 'من ' + Math.round(d / 30) + ' شهر';
  }
  function donorState(donor) {
    var last = donor.last_donation_date || donor.last;
    if (!last) return { ok: true, days: 0, next: '' };
    var next = new Date(String(last).slice(0, 10) + 'T00:00:00');
    next.setDate(next.getDate() + COOLDOWN);
    var diff = Math.ceil((next - new Date()) / 86400000);
    if (diff <= 0) return { ok: true, days: 0, next: next.toISOString().slice(0, 10) };
    return { ok: false, days: diff, next: next.toISOString().slice(0, 10) };
  }
  function typeClass(t) {
    var g = String(t).slice(0, 2) === 'AB' ? 'AB' : String(t).charAt(0);
    return 'tbadge tbadge--' + g;
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function copyText(text, okMsg) {
    function done() { toast(okMsg || 'اتنسخ'); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('مش عارف أنسخ — انسخ اللينك بإيدك'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else { fallback(); }
  }
  function shareLink(url, text) {
    if (navigator.share) {
      navigator.share({ title: 'طلب دم', text: text || '', url: url }).catch(function () {});
    } else {
      copyText(url, 'اللينك اتنسخ — ابعته في الجروب');
    }
  }

  function baseURL() { return location.origin + location.pathname; }
  function requestURL(id) { return baseURL() + '#/q/' + id; }

  function groupMessage(r) {
    var lines = [];
    lines.push('🚨 طلب دم');
    lines.push('الفصيلة: ' + r.blood_type + ' — عدد الأكياس: ' + r.units);
    lines.push('المستشفى: ' + r.hospital);
    if (r.address) lines.push('العنوان: ' + r.address);
    if (r.note) lines.push('ملاحظة: ' + r.note);
    lines.push('للتواصل: ' + r.contact_phone);
    lines.push('الطلب والتفاصيل: ' + requestURL(r.id));
    lines.push('اللي فصيلته تنفع يفتح اللينك ويكلم صاحب الطلب.');
    return lines.join('\n');
  }

  /* ---------- تنقل ---------- */
  function setTab(name) {
    var links = document.querySelectorAll('.tabbar a');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-tab') === name) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
  }
  function go(hash) { location.hash = hash; }
  function mount(html) {
    app.innerHTML = '<div class="view">' + html + '</div>';
  }
  function loading(text) {
    mount('<div class="empty" style="margin-top:36px"><h3>' + esc(text || 'بنجهز البيانات…') + '</h3></div>');
  }
  function errorBox(err, retryHash) {
    return '<div class="empty" style="margin-top:24px">' +
      '<h3>مش قادر أوصل للسيرفر</h3>' +
      '<p>اتأكد إن النت شغال وجرب تاني.</p>' +
      '<a class="btn btn--ghost" href="' + esc(retryHash || '#/') + '" style="margin-top:14px">جرب تاني</a>' +
      '</div>';
  }
  function lastRoute() { return location.hash || '#/'; }

  var lastCreated = null;
  var currentReq = null;

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    window.scrollTo(0, 0);
    if (h.indexOf('q/') === 0) { setTab(''); renderRequestPage(h.slice(2)); return; }
    if (h.indexOf('r/') === 0) { setTab(''); renderLegacy(h.slice(2)); return; }
    switch (h) {
      case '': case 'home': setTab('home'); renderHome(); break;
      case 'request': setTab('request'); renderRequestForm(); break;
      case 'created': setTab('request'); renderCreated(); break;
      case 'donor': setTab('donor'); renderDonorForm(); break;
      case 'donors': setTab('donors'); renderDonors(); break;
      case 'how': setTab('how'); renderHow(); break;
      default: setTab(''); renderNotFound();
    }
  }

  /* ---------- جلب البيانات ---------- */
  var DONOR_FIELDS = 'select=id,blood_type,governorate,area,last_donation_date&order=created_at.desc&limit=1000';
  var REQ_FIELDS = 'select=id,blood_type,units,hospital,address,contact_phone,note,status,created_at';

  function fetchDonors() {
    return api('donors_public?' + DONOR_FIELDS).then(function (rows) { return rows || []; });
  }
  function fetchOpenRequests() {
    return api('requests?' + REQ_FIELDS + '&status=eq.open&order=created_at.desc&limit=30')
      .then(function (rows) { return rows || []; });
  }
  function fetchRequest(id) {
    return api('requests?' + REQ_FIELDS + '&id=eq.' + encodeURIComponent(id) + '&limit=1')
      .then(function (rows) { return rows && rows[0] ? rows[0] : null; });
  }

  /* ================= الرئيسية ================= */
  function renderHome() {
    var reqs = myReqs();

    var mine = reqs.length ? ('<section class="section">' +
      '<div class="section-head"><h2>طلباتي</h2><span class="tiny muted">' + reqs.length + ' طلب</span></div>' +
      '<div class="stack">' + reqs.slice(0, 3).map(function (r) {
        return '<div class="card card--tight">' +
            '<div class="row" style="align-items:center;gap:12px">' +
              '<span class="' + typeClass(r.blood_type) + '">' + esc(r.blood_type) + '</span>' +
              '<div style="flex:1;min-width:0">' +
                '<strong style="display:block;font-size:14px;font-weight:800">' + esc(r.hospital) + '</strong>' +
                '<span class="tiny muted">' + esc(r.units) + ' كيس · ' + timeAgo(r.created_at) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="btn-row" style="margin-top:11px">' +
              '<a class="btn btn--ghost btn--sm" href="#/q/' + esc(r.id) + '">افتح الطلب</a>' +
              '<button class="btn btn--soft btn--sm" data-action="share-mine" data-id="' + esc(r.id) + '">شارك الطلب</button>' +
            '</div>' +
          '</div>';
      }).join('') + '</div></section>') : '';

    mount('' +
      '<section class="hero">' +
        '<span class="eyebrow"><span class="dot"></span>طلب دم في دقيقة</span>' +
        '<h1>كل كيس دم <mark>بينقذ حياة</mark>.</h1>' +
        '<p>محتاج دم لمريض؟ اعمل طلب وطلع لينك يفتح لأي حد، وابعته في جروبات الواتساب. ولو جاهز تتبرع، سجل نفسك عشان اللي محتاج يلاقيك.</p>' +
        '<div class="actions">' +
          '<a class="act act--primary" href="#/request">' +
            '<span class="act-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10.4v6M9 13.4h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
            '<span class="act-body"><strong>محتاج دم</strong><span>اعمل طلب وطلع لينك تبعته</span></span>' +
            '<span class="act-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '</a>' +
          '<a class="act act--ghost" href="#/donor">' +
            '<span class="act-icon"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
            '<span class="act-body"><strong>أنا متبرع</strong><span>سجل فصيلتك ومنطقتك</span></span>' +
            '<span class="act-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '</a>' +
        '</div>' +
        '<div class="stats">' +
          '<div class="stat"><b id="stat-donors">—</b><span>متبرع مسجل</span></div>' +
          '<div class="stat"><b id="stat-reqs">—</b><span>طلب دم مفتوح</span></div>' +
        '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2>طلبات محتاجة فصيلتك</h2><a href="#/donors">المتبرعين</a></div>' +
        '<div class="stack" id="my-reqs"><div class="card card--tight tiny muted">بنجهز الطلبات…</div></div>' +
      '</section>' +

      '<section class="section" id="open-reqs">' +
        '<div class="section-head"><h2 id="all-reqs">كل الطلبات المفتوحة</h2><a href="#/how">إزاي تنشر</a></div>' +
        '<div class="stack" id="open-reqs-list"><div class="card card--tight tiny muted">بنجيب الطلبات…</div></div>' +
      '</section>' +

      mine +

      '<section class="section">' +
        '<div class="section-head"><h2>إزاي بيشتغل</h2></div>' +
        '<ol class="steps">' +
          '<li class="step"><span class="step-n">1</span><span class="step-t"><strong>اكتب الطلب</strong><span>الفصيلة، عدد الأكياس، المستشفى، ورقم للتواصل.</span></span></li>' +
          '<li class="step"><span class="step-n">2</span><span class="step-t"><strong>طلع اللينك</strong><span>لينك يفتح لأي حد على أي موبايل من غير تحميل ولا تسجيل.</span></span></li>' +
          '<li class="step"><span class="step-n">3</span><span class="step-t"><strong>ابعته في الجروبات</strong><span>اللي فصيلته تنفع يدوس «أنا متبرع» فيكلم صاحب الطلب على واتساب على طول.</span></span></li>' +
        '</ol>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2>قبل ما تتبرع</h2></div>' +
        '<div class="card">' +
          '<h3>التبرع آمن للشخص السليم</h3>' +
          '<p>السن من 18 لـ65 سنة، والوزن أكتر من 50 كجم، وفاصل 3 شهور على الأقل بين كل تبرعين. الكيس بياخد حوالي 10 دقايق، والجسم بيرجع الكمية اللي اتبرعت بيها في خلال يومين لثلاثة.</p>' +
          '<div class="divider"></div>' +
          '<h3>لو عندك أنيميا أو مرض مزمن</h3>' +
          '<p>اسأل دكتور المستشفى قبل ما تتبرع. بنك الدم بيفحص كل متبرع قبل السحب، ولو مش مناسب بيرفض بأدب.</p>' +
        '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="note">' +
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.6 5 6.5v5c0 4.2 2.9 7.7 7 8.9 4.1-1.2 7-4.7 7-8.9v-5l-7-2.9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '<p>أرقام المتبرعين مش ظاهرة لأي حد. اللي بيفتح لينك طلب بيشوف الطلب وصاحب الطلب بس، والمتبرع هو اللي بيقرر يكلم مين.</p>' +
        '</div>' +
      '</section>'
    );

    Promise.all([fetchDonors(), fetchOpenRequests()]).then(function (res) {
      var donors = res[0], reqsList = res[1];
      var dEl = document.getElementById('stat-donors');
      var rEl = document.getElementById('stat-reqs');
      if (dEl) dEl.textContent = donors.length;
      if (rEl) rEl.textContent = reqsList.length;
      var me = read(K_ME, null);
      var mine = (me && me.blood_type)
        ? reqsList.filter(function (r) { return (CAN_GIVE_TO[r.blood_type] || []).indexOf(me.blood_type) !== -1; })
        : [];
      mine.sort(function (a, b) {
        var ag = (a.address || '').indexOf(me ? me.governorate : '') !== -1 ? 0 : 1;
        var bg = (b.address || '').indexOf(me ? me.governorate : '') !== -1 ? 0 : 1;
        if (ag !== bg) return ag - bg;
        return new Date(b.created_at) - new Date(a.created_at);
      });

      var mineBox = document.getElementById('my-reqs');
      if (mineBox) {
        if (!me || !me.blood_type) {
          mineBox.innerHTML = '<div class="note">' +
            '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.7"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>' +
            '<p>سجل فصيلتك وهنوريك الطلبات اللي ينفع تتبرع لها أول ما تفتح التطبيق. <a href="#/donor" style="color:var(--red-deep);font-weight:800">سجل دلوقتي</a></p></div>';
        } else if (!mine.length) {
          mineBox.innerHTML = '<div class="empty"><h3>مفيش طلبات محتاجة فصيلتك دلوقتي</h3>' +
            '<p>هنوريك هنا أول ما حد ينشر طلب فصيلتك تنفع له.</p>' +
            '<a class="btn btn--ghost" href="#all-reqs" style="margin-top:14px">شوف كل الطلبات</a></div>';
        } else {
          mineBox.innerHTML = mine.slice(0, 6).map(function (r) {
            return '<a class="card card--tight" href="#/q/' + esc(r.id) + '" style="text-decoration:none;display:block;border-color:rgba(207,31,49,.22)">' +
                '<div class="row" style="align-items:center;gap:12px">' +
                  '<span class="' + typeClass(r.blood_type) + '">' + esc(r.blood_type) + '</span>' +
                  '<div style="flex:1;min-width:0">' +
                    '<strong style="display:block;font-size:14px;font-weight:800">' + esc(r.hospital) + '</strong>' +
                    '<span class="tiny muted">' + esc(r.units) + ' كيس · ' + esc(r.address || '') + ' · ' + timeAgo(r.created_at) + '</span>' +
                  '</div>' +
                  '<span class="pill pill--ok" style="margin:0">ينفع لك</span>' +
                '</div>' +
              '</a>';
          }).join('');
        }
      }

      var box = document.getElementById('open-reqs-list');
      if (!box) return;
      if (!reqsList.length) {
        box.innerHTML = '<div class="empty"><h3>مفيش طلبات مفتوحة دلوقتي</h3><p>لو محتاج دم، اعمل طلب وابعته في جروبات منطقتك.</p><a class="btn btn--primary" href="#/request" style="margin-top:14px">اعمل طلب دم</a></div>';
        return;
      }
      box.innerHTML = reqsList.slice(0, 8).map(function (r) {
        return '<a class="card card--tight" href="#/q/' + esc(r.id) + '" style="text-decoration:none;display:block">' +
            '<div class="row" style="align-items:center;gap:12px">' +
              '<span class="' + typeClass(r.blood_type) + '">' + esc(r.blood_type) + '</span>' +
              '<div style="flex:1;min-width:0">' +
                '<strong style="display:block;font-size:14px;font-weight:800">' + esc(r.hospital) + '</strong>' +
                '<span class="tiny muted">' + esc(r.units) + ' كيس · ' + esc(r.address || '') + ' · ' + timeAgo(r.created_at) + '</span>' +
              '</div>' +
              '<span class="act-arrow"><svg viewBox="0 0 24 24" fill="none" width="18" height="18"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
            '</div>' +
          '</a>';
      }).join('');
    }).catch(function (err) {
      var box = document.getElementById('open-reqs-list');
      if (box) box.innerHTML = errorBox(err, '#/');
    });
  }

  /* ================= عمل طلب ================= */
  function renderRequestForm() {
    var chips = TYPES.map(function (t) {
      return '<button type="button" class="type-chip" data-type="' + t + '" aria-pressed="false">' + t + '</button>';
    }).join('');

    mount('' +
      '<div class="page-head">' +
        '<h1>محتاج دم</h1>' +
        '<p>اكتب بيانات الطلب مرة واحدة، وخد لينك تبعته في الجروبات. اللينك بيفتح عند أي حد على طول.</p>' +
      '</div>' +
      '<form class="form" id="req-form" novalidate>' +
        '<div class="field" data-field="type">' +
          '<span class="field-label">الفصيلة المطلوبة</span>' +
          '<div class="types" role="group" aria-label="الفصيلة">' + chips + '</div>' +
          '<span class="err">اختار الفصيلة المطلوبة</span>' +
        '</div>' +
        '<div class="field" data-field="bags">' +
          '<span class="field-label">عدد الأكياس</span>' +
          '<div class="stepper">' +
            '<button type="button" data-step="-1" aria-label="أقل">−</button>' +
            '<output id="bags-out">1</output>' +
            '<button type="button" data-step="1" aria-label="أكتر">+</button>' +
          '</div>' +
          '<span class="hint">الكيس الواحد حوالي 450 مللي.</span>' +
        '</div>' +
        '<div class="field" data-field="hospital">' +
          '<label for="f-hospital">المستشفى</label>' +
          '<input id="f-hospital" type="text" placeholder="مثال: مستشفى أسيوط الجامعي" autocomplete="off">' +
          '<span class="err">اكتب اسم المستشفى</span>' +
        '</div>' +
        '<div class="field" data-field="address">' +
          '<label for="f-address">العنوان أو المنطقة</label>' +
          '<input id="f-address" type="text" placeholder="مثال: شارع الجمهورية، الدور الثالث، بنك الدم" autocomplete="off">' +
          '<span class="err">اكتب العنوان أو المنطقة</span>' +
        '</div>' +
        '<div class="field" data-field="phone">' +
          '<label for="f-phone">رقم للتواصل (واتساب)</label>' +
          '<input id="f-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr" style="text-align:left">' +
          '<span class="hint">الرقم ده هيظهر للمتبرعين عشان يكلموك — متكتبش رقم حد غيرك من غير إذنه.</span>' +
          '<span class="err">اكتب رقم موبايل صحيح</span>' +
        '</div>' +
        '<div class="field" data-field="note">' +
          '<label for="f-note">ملاحظة <span class="hint">(اختياري)</span></label>' +
          '<textarea id="f-note" maxlength="200" placeholder="مثال: الحالة في الرعاية، محتاجين النهاردة قبل المغرب"></textarea>' +
        '</div>' +
        '<button class="btn btn--primary" type="submit" id="req-submit">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' +
          'اعمل الطلب وطلع اللينك' +
        '</button>' +
      '</form>'
    );

    var bags = 1;
    var form = document.getElementById('req-form');
    var out = document.getElementById('bags-out');
    var chosen = '';

    form.addEventListener('click', function (e) {
      var chip = e.target.closest('.type-chip');
      if (chip) {
        chosen = chip.getAttribute('data-type');
        var all = form.querySelectorAll('.type-chip');
        for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', all[i] === chip ? 'true' : 'false');
        form.querySelector('[data-field="type"]').classList.remove('invalid');
      }
      var step = e.target.closest('[data-step]');
      if (step) {
        bags = Math.min(10, Math.max(1, bags + Number(step.getAttribute('data-step'))));
        out.textContent = bags;
        form.querySelector('[data-step="-1"]').disabled = bags <= 1;
        form.querySelector('[data-step="1"]').disabled = bags >= 10;
      }
    });
    form.querySelector('[data-step="-1"]').disabled = true;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      function bad(name, test) {
        var wrap = form.querySelector('[data-field="' + name + '"]');
        if (!wrap) return;
        wrap.classList.toggle('invalid', !test);
        if (!test && ok) ok = false;
      }
      var hospital = document.getElementById('f-hospital').value.trim();
      var address = document.getElementById('f-address').value.trim();
      var phone = document.getElementById('f-phone').value.trim();
      var note = document.getElementById('f-note').value.trim();

      bad('type', !!chosen);
      bad('hospital', hospital.length >= 3);
      bad('address', address.length >= 3);
      bad('phone', validPhone(phone));
      if (!ok) {
        var first = form.querySelector('.field.invalid');
        if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      var btn = document.getElementById('req-submit');
      btn.disabled = true;
      btn.textContent = 'بنسجل الطلب…';

      api('requests', {
        method: 'POST',
        prefer: 'return=representation',
        body: {
          blood_type: chosen, units: bags, hospital: hospital, address: address,
          contact_phone: digits(phone), note: note || null, status: 'open'
        }
      }).then(function (rows) {
        var row = rows && rows[0];
        if (!row) throw new Error('no row');
        var list = myReqs();
        list.unshift({
          id: row.id, blood_type: row.blood_type, units: row.units,
          hospital: row.hospital, created_at: row.created_at
        });
        write(K_REQS, list.slice(0, 20));
        lastCreated = row;
        go('#/created');
      }).catch(function (err) {
        btn.disabled = false;
        btn.textContent = 'اعمل الطلب وطلع اللينك';
        toast('مش قادر أسجل الطلب — اتأكد من النت وجرب تاني');
      });
    });
  }

  /* ================= الطلب اتكون ================= */
  function renderCreated() {
    var r = lastCreated;
    if (!r) { go('#/'); return; }
    var link = requestURL(r.id);

    mount('' +
      '<div class="page-head">' +
        '<h1>الطلب جاهز</h1>' +
        '<p>دلوقتي ابعت اللينك في جروبات الواتساب اللي فيها ناس من منطقتك. اللي يقدر يتبرع بيفتحه ويكلمك على طول.</p>' +
      '</div>' +
      '<div class="card" style="margin-bottom:14px">' +
        '<div class="row" style="align-items:center;gap:12px">' +
          '<span class="' + typeClass(r.blood_type) + '">' + esc(r.blood_type) + '</span>' +
          '<div style="flex:1;min-width:0">' +
            '<strong style="display:block;font-size:15px;font-weight:800">' + esc(r.hospital) + '</strong>' +
            '<span class="tiny muted">' + esc(r.units) + ' كيس · ' + esc(r.address || '') + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="linkbox" style="margin-top:14px">' +
          '<input id="share-url" type="text" readonly value="' + esc(link) + '">' +
          '<button type="button" data-action="copy-link">نسخ</button>' +
        '</div>' +
      '</div>' +
      '<div class="stack">' +
        '<button class="btn btn--primary" data-action="share-link">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>' +
          'شارك الطلب' +
        '</button>' +
        '<button class="btn btn--wa" data-action="share-wa">' +
          '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1a12 12 0 0 1-5.7-4.9c-.4-.7-.7-1.5-.7-2.2 0-.6.4-1.4.8-1.7.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .6.5l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3-.1.5.3.6.7 1.2 1.2 1.7.5.4 1 .7 1.6 1 .2.1.4.1.5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3.1.3 0 .9-.2 1.4Z"/></svg>' +
          'ابعته على واتساب' +
        '</button>' +
        '<button class="btn btn--ghost" data-action="copy-group">' +
          '<svg viewBox="0 0 24 24" fill="none"><rect x="8" y="8" width="11" height="12" rx="2.4" stroke="currentColor" stroke-width="1.8"/><path d="M16 5.5H6.5A1.5 1.5 0 0 0 5 7v9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
          'انسخ رسالة الجروبات' +
        '</button>' +
        '<a class="btn btn--soft" href="#/q/' + esc(r.id) + '">شوف الطلب زي ما الناس شايفينه</a>' +
      '</div>' +
      '<section class="section">' +
        '<div class="note">' +
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 8h.01M11 12h1v4h1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
          '<p>ابعت اللينك مش صورة. الصورة بتتقري مرة واللينك بيفضل شغال، وأي حد يفتحه يشوف الطلب والمستشفى ورقم التواصل.</p>' +
        '</div>' +
      '</section>' +
      '<section class="section"><a class="btn btn--ghost" href="#/how">إزاي تنشر الطلب صح؟</a></section>'
    );
  }

  /* ================= صفحة الطلب ================= */
  function renderRequestPage(id) {
    loading('بنجيب الطلب…');
    fetchRequest(id).then(function (r) {
      if (!r) {
        mount('<div class="empty" style="margin-top:40px"><h3>الطلب مش موجود</h3><p>يمكن اللينك قديم أو الطلب اتحذف.</p><a class="btn btn--ghost" href="#/" style="margin-top:14px">ارجع للرئيسية</a></div>');
        return;
      }
      renderRequestData(r, true);
    }).catch(function () {
      mount(errorBox(null, '#/q/' + id));
    });
  }

  function renderRequestData(r, fromServer) {
    currentReq = r;
    var compat = CAN_GIVE_TO[r.blood_type] || [];
    var me = read(K_ME, null);
    var mine = myReqs().filter(function (x) { return String(x.id) === String(r.id); }).length > 0;
    var closed = r.status && r.status !== 'open';

    var waMsg = 'السلام عليكم، شفت طلب الدم على «دم».\n';
    if (me && me.name) waMsg += 'أنا ' + me.name + '، فصيلتي ' + me.blood_type + '، من ' + me.area + ' - ' + me.governorate + '.\n';
    waMsg += 'أنا جاهز أتبرع لطلب ' + r.hospital + ' (' + r.blood_type + ' · ' + r.units + ' كيس).\n';
    waMsg += 'قولولي إمتى ومكان إيه.';
    var waURL = 'https://wa.me/' + intlPhone(r.contact_phone) + '?text=' + encodeURIComponent(waMsg);

    var meNote = '';
    if (me && me.blood_type && compat.indexOf(me.blood_type) === -1) {
      meNote = '<div class="note" style="margin-top:12px">' +
        '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 8h.01M11 12h1v4h1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
        '<p>فصيلتك (' + esc(me.blood_type) + ') مش من الفصائل اللي تنفع للطلب ده، بس لو حابب كلم صاحب الطلب.</p></div>';
    }

    mount('' +
      '<div class="req-hero">' +
        '<div class="req-hero-top">' +
          '<span class="urgent"><span class="dot"></span>' + (closed ? 'الطلب اتقفل' : 'طلب دم') + '</span>' +
          '<span class="req-time">' + (r.created_at ? timeAgo(r.created_at) : '') + '</span>' +
        '</div>' +
        '<div class="req-main">' +
          '<span class="req-type">' + esc(r.blood_type) + '</span>' +
          '<span class="req-meta">' +
            '<strong>' + esc(r.hospital) + '</strong>' +
            '<span>' + esc(r.address || '') + '</span>' +
            '<span class="req-bags"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' + esc(r.units) + ' كيس</span>' +
          '</span>' +
        '</div>' +
      '</div>' +

      '<div style="margin-top:14px" class="facts">' +
        '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20V9.6L12 4l8 5.6V20" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 20v-5h4v5" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<span class="fact-b"><strong>المستشفى</strong><span>' + esc(r.hospital) + '</span>' + (r.address ? '<span class="sub">' + esc(r.address) + '</span>' : '') + '</span>' +
        '</div>' +
        '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M7 4h3l1.6 4-2 1.4a11 11 0 0 0 5 5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A16 16 0 0 1 5 6.2 2 2 0 0 1 7 4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<span class="fact-b"><strong>للتواصل</strong><span dir="ltr" style="text-align:right">' + esc(prettyPhone(r.contact_phone)) + '</span></span>' +
        '</div>' +
        (r.note ? '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M5 5.5h14v10H9.5L5 19V5.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<span class="fact-b"><strong>ملاحظة</strong><span>' + esc(r.note) + '</span></span>' +
        '</div>' : '') +
      '</div>' +

      '<section class="section">' +
        '<div class="section-head"><h2>مين ينفع يتبرع للطلب ده؟</h2></div>' +
        '<div class="card card--tight">' +
          '<div class="compat">' + compat.map(function (t) { return '<span class="' + typeClass(t) + '">' + t + '</span>'; }).join('') + '</div>' +
          '<p class="tiny muted" style="margin-top:10px">دي الفصائل اللي ينفع صاحبها يتبرع لصاحب الطلب (كيس دم كامل). الفحص النهائي بيعمله بنك الدم.</p>' +
        '</div>' +
      '</section>' +

      (closed ? '<section class="section"><div class="card"><h3>الطلب اتقفل</h3><p>صاحب الطلب علّم إنه مش محتاج تبرع دلوقتي. شكرًا لكل اللي سأل.</p></div></section>' :
      '<section class="section stack">' +
        '<a class="btn btn--primary" href="' + esc(waURL) + '" rel="noopener">' +
          '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1a12 12 0 0 1-5.7-4.9c-.4-.7-.7-1.5-.7-2.2 0-.6.4-1.4.8-1.7.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .6.5l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3-.1.5.3.6.7 1.2 1.2 1.7.5.4 1 .7 1.6 1 .2.1.4.1.5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3.1.3 0 .9-.2 1.4Z"/></svg>' +
          'أنا متبرع — كلم صاحب الطلب' +
        '</a>' +
        '<p class="tiny muted" style="text-align:center">الزرار بيفتح واتساب على رقم صاحب الطلب برسالة جاهزة فيها فصيلتك ومنطقتك — انت اللي بتبعت، ورقمك بيوصل لصاحب الطلب بس.</p>' +
        meNote +
        '<div class="btn-row">' +
          '<a class="btn btn--ghost" href="tel:' + esc(r.contact_phone) + '">' +
            '<svg viewBox="0 0 24 24" fill="none"><path d="M7 4h3l1.6 4-2 1.4a11 11 0 0 0 5 5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A16 16 0 0 1 5 6.2 2 2 0 0 1 7 4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' +
            'اتصل' +
          '</a>' +
          '<button class="btn btn--ghost" data-action="share-current">' +
            '<svg viewBox="0 0 24 24" fill="none"><path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>' +
            'شارك الطلب' +
          '</button>' +
        '</div>' +
        '<button class="btn btn--soft" data-action="copy-current-group">انسخ رسالة الطلب للجروبات</button>' +
        '<button class="btn btn--ghost" data-action="save-image">' +
          '<svg viewBox="0 0 24 24" fill="none"><rect x="3.5" y="5" width="17" height="14" rx="2.4" stroke="currentColor" stroke-width="1.7"/><circle cx="9" cy="10" r="1.6" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 16.5l4.2-3.6 3.4 2.9 2.7-2.2 4.7 4" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' +
          'احفظ الطلب كصورة' +
        '</button>' +
        (mine && fromServer ? '<button class="btn btn--ghost" data-action="close-req" data-id="' + esc(r.id) + '">الطلب اتغطى — اقفله</button>' : '') +
      '</section>') +

      '<section class="section">' +
        '<div class="note">' +
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.6 5 6.5v5c0 4.2 2.9 7.7 7 8.9 4.1-1.2 7-4.7 7-8.9v-5l-7-2.9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<p>الصفحة دي فيها بيانات الطلب بس. مفيش أرقام متبرعين ظاهرة لأي حد — المتبرع هو اللي بيكلم صاحب الطلب بنفسه لما يقرر.</p>' +
        '</div>' +
      '</section>' +

      '<section class="section"><a class="btn btn--ghost" href="#/donor">عندك فصيلة تنفع؟ سجل نفسك متبرع</a></section>'
    );
  }

  function renderLegacy(encoded) {
    try {
      var t = String(encoded).replace(/-/g, '+').replace(/_/g, '/');
      while (t.length % 4) t += '=';
      var bin = atob(t), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var p = JSON.parse(new TextDecoder().decode(bytes));
      if (!p || !p.t || !p.h) throw new Error('bad');
      renderRequestData({
        blood_type: p.t, units: p.b, hospital: p.h, address: p.a || '',
        contact_phone: p.p, note: p.no || '', status: 'open', created_at: p.c
      }, false);
    } catch (e) {
      mount('<div class="empty" style="margin-top:40px"><h3>اللينك مش مظبوط</h3><p>اطلب من صاحب الطلب يبعته تاني كامل.</p><a class="btn btn--ghost" href="#/" style="margin-top:14px">ارجع للرئيسية</a></div>');
    }
  }

  /* ================= تسجيل متبرع ================= */
  function renderDonorForm() {
    var me = read(K_ME, null);
    var chips = TYPES.map(function (t) {
      return '<button type="button" class="type-chip" data-type="' + t + '" aria-pressed="false">' + t + '</button>';
    }).join('');

    mount('' +
      '<div class="page-head">' +
        '<h1>أنا متبرع</h1>' +
        '<p>سجل فصيلتك ومنطقتك عشان تشوف طلبات الدم اللي محتاجة فصيلتك، وتقرر انت مين تكلمه.</p>' +
      '</div>' +
      '<form class="form" id="donor-form" novalidate>' +
        '<div class="field" data-field="name">' +
          '<label for="d-name">الاسم</label>' +
          '<input id="d-name" type="text" placeholder="اسمك" autocomplete="name" value="' + esc(me ? me.name : '') + '">' +
          '<span class="err">اكتب اسمك</span>' +
        '</div>' +
        '<div class="field" data-field="type">' +
          '<span class="field-label">فصيلتك</span>' +
          '<div class="types" role="group" aria-label="الفصيلة">' + chips + '</div>' +
          '<span class="err">اختار فصيلتك</span>' +
        '</div>' +
        '<div class="two">' +
          '<div class="field" data-field="gov">' +
            '<label for="d-gov">المحافظة</label>' +
            '<input id="d-gov" type="text" placeholder="مثال: أسيوط" value="' + esc(me ? me.governorate : '') + '">' +
            '<span class="err">اكتب المحافظة</span>' +
          '</div>' +
          '<div class="field" data-field="area">' +
            '<label for="d-area">المنطقة / الحي</label>' +
            '<input id="d-area" type="text" placeholder="مثال: الوليدية" value="' + esc(me ? me.area : '') + '">' +
            '<span class="err">اكتب المنطقة</span>' +
          '</div>' +
        '</div>' +
        '<div class="field" data-field="phone">' +
          '<label for="d-phone">رقم الموبايل (واتساب)</label>' +
          '<input id="d-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr" style="text-align:left">' +
          '<span class="hint">رقمك مش بيظهر في التطبيق لأي حد. بيوصل لصاحب الطلب بس لما انت بنفسك تدوس «أنا متبرع» وتبعتله على واتساب.</span>' +
          '<span class="err">اكتب رقم موبايل صحيح</span>' +
        '</div>' +
        '<div class="field" data-field="last">' +
          '<label for="d-last">آخر مرة تبرعت <span class="hint">(اختياري)</span></label>' +
          '<input id="d-last" type="date" max="' + todayISO() + '">' +
          '<span class="hint">بنحسب منها ميعاد التبرع الجاي: بعد 3 شهور.</span>' +
        '</div>' +
        '<button class="btn btn--primary" type="submit" id="donor-submit">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          'سجلني متبرع' +
        '</button>' +
      '</form>'
    );

    var form = document.getElementById('donor-form');
    var chosen = me ? me.blood_type : '';
    if (chosen) {
      var c = form.querySelector('.type-chip[data-type="' + chosen + '"]');
      if (c) c.setAttribute('aria-pressed', 'true');
    }

    form.addEventListener('click', function (e) {
      var chip = e.target.closest('.type-chip');
      if (!chip) return;
      chosen = chip.getAttribute('data-type');
      var all = form.querySelectorAll('.type-chip');
      for (var i = 0; i < all.length; i++) all[i].setAttribute('aria-pressed', all[i] === chip ? 'true' : 'false');
      form.querySelector('[data-field="type"]').classList.remove('invalid');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      function bad(name, test) {
        var wrap = form.querySelector('[data-field="' + name + '"]');
        if (!wrap) return;
        wrap.classList.toggle('invalid', !test);
        if (!test && ok) ok = false;
      }
      var name = document.getElementById('d-name').value.trim();
      var gov = document.getElementById('d-gov').value.trim();
      var area = document.getElementById('d-area').value.trim();
      var phone = document.getElementById('d-phone').value.trim();
      var last = document.getElementById('d-last').value;

      bad('name', name.length >= 2);
      bad('type', !!chosen);
      bad('gov', gov.length >= 2);
      bad('area', area.length >= 2);
      bad('phone', validPhone(phone));
      bad('last', !last || last <= todayISO());
      if (!ok) {
        var first = form.querySelector('.field.invalid');
        if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      var btn = document.getElementById('donor-submit');
      btn.disabled = true;
      btn.textContent = 'بنسجل…';

      api('rpc/donor_register', {
        method: 'POST',
        body: {
          p_phone: digits(phone), p_name: name, p_type: chosen,
          p_gov: gov, p_area: area, p_last: last || null
        }
      })
        .then(function (row) {
          if (!row || !row.id || !row.token) throw new Error('no row');
          write(K_ME, {
            id: row.id, token: row.token, name: name, blood_type: chosen,
            governorate: gov, area: area
          });
          toast('تم التسجيل — شكرًا إنك متبرع');
          go('#/donors');
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = 'سجلني متبرع';
          toast('مش قادر أسجل دلوقتي — اتأكد من النت وجرب تاني');
        });
    });
  }

  /* ================= المتبرعين ================= */
  var donorsFilter = 'all';

  function renderDonors() {
    loading('بنجيب المتبرعين…');
    fetchDonors().then(function (list) {
      var me = read(K_ME, null);
      var shown = donorsFilter === 'all' ? list : list.filter(function (d) { return d.blood_type === donorsFilter; });

      var filters = ['all'].concat(TYPES).map(function (t) {
        return '<button type="button" class="fchip" data-filter="' + t + '" aria-pressed="' + (donorsFilter === t ? 'true' : 'false') + '">' + (t === 'all' ? 'كل الفصائل' : t) + '</button>';
      }).join('');

      var cards = shown.map(function (d) {
        var st = donorState(d);
        var pill = st.ok
          ? '<span class="pill pill--ok"><svg viewBox="0 0 24 24" width="11" height="11" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>متاح يتبرع</span>'
          : '<span class="pill pill--wait">مش متاح دلوقتي — فاضل ' + st.days + ' يوم</span>';
        var sub = d.last_donation_date
          ? 'آخر تبرع: ' + arDate(d.last_donation_date)
          : 'لسه مسجل، مفيش تبرع متسجل';
        var isMine = me && String(me.id) === String(d.id);
        var acts = isMine
          ? '<div class="row" style="gap:7px;margin-top:9px;flex-wrap:wrap">' +
              '<button class="btn btn--soft btn--sm" data-action="donated" data-id="' + esc(d.id) + '">تبرعت النهاردة</button>' +
              '<button class="btn btn--ghost btn--sm" data-action="remove-donor" data-id="' + esc(d.id) + '">حذف تسجيلي</button>' +
            '</div>'
          : '';
        return '' +
          '<div class="donor">' +
            '<span class="donor-type ' + typeClass(d.blood_type).replace('tbadge ', '') + '">' + esc(d.blood_type) + '</span>' +
            '<div class="donor-body">' +
              '<strong>' + esc(d.area || '') + (d.governorate ? '، ' + esc(d.governorate) : '') + '</strong>' +
              '<span class="sub">' + esc(sub) + '</span>' +
              pill + acts +
            '</div>' +
          '</div>';
      }).join('');

      var body;
      if (!list.length) {
        body = '<div class="empty">' +
          '<div class="empty-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.7"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></div>' +
          '<h3>لسه مفيش متبرعين مسجلين</h3>' +
          '<p>كن أول واحد. سجل فصيلتك ومنطقتك، وهتشوف طلبات الدم اللي محتاجة فصيلتك.</p>' +
          '<a class="btn btn--primary" href="#/donor" style="margin-top:14px">سجلني متبرع</a>' +
          '</div>';
      } else if (!shown.length) {
        body = '<div class="empty"><h3>مفيش متبرعين بالفصيلة دي</h3><p>جرب فصيلة تانية.</p></div>';
      } else {
        body = '<div class="stack">' + cards + '</div>';
      }

      mount('' +
        '<div class="page-head">' +
          '<h1>المتبرعين</h1>' +
          '<p>' + (list.length ? list.length + ' متبرع مسجل. الفصيلة والمنطقة وحالة الإتاحة بس — مفيش أسماء ولا أرقام.' : 'كل متبرع مسجل بيظهر بفصيلته ومنطقته.') + '</p>' +
        '</div>' +
        (list.length ? '<div class="filter-chips" id="donor-filters">' + filters + '</div>' : '') +
        '<div style="margin-top:14px">' + body + '</div>' +
        '<section class="section">' +
          '<div class="note">' +
            '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.6 5 6.5v5c0 4.2 2.9 7.7 7 8.9 4.1-1.2 7-4.7 7-8.9v-5l-7-2.9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
            '<p>أرقام المتبرعين مخفية. المتبرع هو اللي بيكلم صاحب الطلب بنفسه لما يقرر، وساعتها رقمه بيوصل لصاحب الطلب بس.</p>' +
          '</div>' +
        '</section>'
      );

      var f = document.getElementById('donor-filters');
      if (f) {
        f.addEventListener('click', function (e) {
          var b = e.target.closest('[data-filter]');
          if (!b) return;
          donorsFilter = b.getAttribute('data-filter');
          renderDonors();
        });
      }
    }).catch(function () {
      mount(errorBox(null, '#/donors'));
    });
  }


  /* ---------- صورة الطلب ---------- */
  function wrapText(ctx, text, maxWidth) {
    var words = String(text).split(' ');
    var lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    return lines.slice(0, 3);
  }

  function requestImageBlob(r, cb) {
    var W = 1080, H = 1400;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    var url = requestURL(r.id);

    function draw() {
      x.fillStyle = '#faf6f5'; x.fillRect(0, 0, W, H);

      var g = x.createLinearGradient(0, 0, W, 430);
      g.addColorStop(0, '#d9253a'); g.addColorStop(.6, '#a8121f'); g.addColorStop(1, '#820c17');
      x.fillStyle = g; x.fillRect(0, 0, W, 430);

      x.direction = 'rtl'; x.textAlign = 'right';
      x.fillStyle = 'rgba(255,255,255,.92)';
      x.font = '700 38px Cairo, system-ui, sans-serif';
      x.fillText('طلب دم', W - 70, 92);

      x.direction = 'ltr'; x.textAlign = 'right';
      x.fillStyle = '#ffffff';
      x.font = '800 170px Cairo, system-ui, sans-serif';
      x.fillText(r.blood_type, W - 70, 300);

      x.direction = 'rtl';
      x.font = '700 44px Cairo, system-ui, sans-serif';
      x.fillStyle = 'rgba(255,255,255,.95)';
      x.fillText(r.units + ' كيس', W - 70, 385);

      // white card
      x.fillStyle = '#ffffff';
      x.beginPath();
      var cx = 60, cy = 460, cw = W - 120, ch = 440, rr = 36;
      x.moveTo(cx + rr, cy);
      x.arcTo(cx + cw, cy, cx + cw, cy + ch, rr);
      x.arcTo(cx + cw, cy + ch, cx, cy + ch, rr);
      x.arcTo(cx, cy + ch, cx, cy, rr);
      x.arcTo(cx, cy, cx + cw, cy, rr);
      x.closePath(); x.fill();

      x.direction = 'rtl'; x.textAlign = 'right';
      x.fillStyle = '#8a7c80';
      x.font = '600 28px Cairo, system-ui, sans-serif';
      x.fillText('المستشفى', W - 110, 528);

      x.fillStyle = '#1b1114';
      x.font = '800 46px Cairo, system-ui, sans-serif';
      var lines = wrapText(x, r.hospital, W - 220);
      var ty = 592;
      for (var i = 0; i < lines.length; i++) { x.fillText(lines[i], W - 110, ty); ty += 60; }

      if (r.address) {
        x.fillStyle = '#6f6266';
        x.font = '500 32px Cairo, system-ui, sans-serif';
        var al = wrapText(x, r.address, W - 220);
        for (var j = 0; j < al.length; j++) { x.fillText(al[j], W - 110, ty + 4); ty += 44; }
      }

      x.fillStyle = '#8a7c80';
      x.font = '600 28px Cairo, system-ui, sans-serif';
      x.fillText('للتواصل', W - 110, 812);

      x.direction = 'ltr'; x.textAlign = 'right';
      x.fillStyle = '#a8121f';
      x.font = '800 54px Cairo, system-ui, sans-serif';
      x.fillText(prettyPhone(r.contact_phone), W - 110, 872);
      x.direction = 'rtl';

      // QR centered
      var qrSize = 300, qx = (W - qrSize) / 2, qy = 940;
      try {
        var q = qrcode(0, 'M');
        q.addData(url);
        q.make();
        var n = q.getModuleCount();
        var pad = 16, cell = (qrSize - pad * 2) / n;
        x.fillStyle = '#ffffff';
        x.fillRect(qx - 8, qy - 8, qrSize + 16, qrSize + 16);
        x.fillStyle = '#1b1114';
        for (var row = 0; row < n; row++) {
          for (var col = 0; col < n; col++) {
            if (q.isDark(row, col)) x.fillRect(qx + pad + col * cell, qy + pad + row * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      } catch (e) {}

      x.direction = 'rtl'; x.textAlign = 'center';
      x.fillStyle = '#1b1114';
      x.font = '700 32px Cairo, system-ui, sans-serif';
      x.fillText('امسح الكود أو افتح اللينك', W / 2, 1290);

      x.direction = 'ltr'; x.textAlign = 'center';
      x.fillStyle = '#3d2f33';
      x.font = '500 24px Cairo, system-ui, sans-serif';
      var shortUrl = url.length > 62 ? url.slice(0, 59) + '…' : url;
      x.fillText(shortUrl, W / 2, 1330);

      x.direction = 'rtl'; x.textAlign = 'center';
      x.fillStyle = '#b3a6a9';
      x.font = '600 22px Cairo, system-ui, sans-serif';
      x.fillText("دم — طلبات الدم والمتبرعين", W / 2, 1372);

      c.toBlob(function (b) { cb(b); }, 'image/png');
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { setTimeout(draw, 30); });
    } else {
      draw();
    }
  }

  /* ================= إزاي تنشر ================= */
  function renderHow() {
    mount('' +
      '<div class="page-head">' +
        '<h1>انشر الطلب صح</h1>' +
        '<p>الطلب بيلاقي متبرعين في ساعات لو اتنشر صح. دي أسرع طريقة.</p>' +
      '</div>' +
      '<ol class="steps">' +
        '<li class="step"><span class="step-n">1</span><span class="step-t"><strong>اعمل الطلب</strong><span>الفصيلة، عدد الأكياس، المستشفى، ورقم للتواصل.</span></span></li>' +
        '<li class="step"><span class="step-n">2</span><span class="step-t"><strong>دوس «شارك الطلب»</strong><span>هيفتحلك الواتساب واختار الجروبات اللي فيها ناس من منطقتك.</span></span></li>' +
        '<li class="step"><span class="step-n">3</span><span class="step-t"><strong>أو انسخ اللينك</strong><span>لو الشير مش شغال على تليفونك، انسخ اللينك وابعته بنفسك.</span></span></li>' +
        '<li class="step"><span class="step-n">4</span><span class="step-t"><strong>اللي يقدر يتبرع بيكلمك</strong><span>بيفتح اللينك ويشوف المستشفى ويبعتلك على واتساب على طول.</span></span></li>' +
      '</ol>' +
      '<section class="section">' +
        '<div class="card">' +
          '<h3>حاجات بتفرق</h3>' +
          '<div class="divider" style="margin:12px 0"></div>' +
          '<p style="margin:0 0 10px">• اكتب الفصيلة والمستشفى في أول سطر — الناس بتقرا أول سطر بس.</p>' +
          '<p style="margin:0 0 10px">• ابعت اللينك مش صورة. الصورة بتتهرس في الجروب واللينك بيفضل شغال.</p>' +
          '<p style="margin:0 0 10px">• ابدأ بجروبات منطقتك وجروب مستشفى المدينة — أقرب من الجروبات العامة.</p>' +
          '<p style="margin:0 0 10px">• لو الطلب اتغطى، اقفله من صفحة الطلب، عشان محدش يفضل يجري وراه.</p>' +
          '<p style="margin:0">• متبعتش رقم حد تاني من غير ما تسأله.</p>' +
        '</div>' +
      '</section>' +
      '<section class="section">' +
        '<div class="note">' +
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.6 5 6.5v5c0 4.2 2.9 7.7 7 8.9 4.1-1.2 7-4.7 7-8.9v-5l-7-2.9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<p>رقم صاحب الطلب بيظهر في اللينك لأنه هو اللي بيتكلم مع المتبرعين. مفيش أرقام متبرعين بتظهر لأي حد.</p>' +
        '</div>' +
      '</section>' +
      '<section class="section"><a class="btn btn--primary" href="#/request">اعمل طلب دم</a></section>'
    );
  }

  function renderNotFound() {
    mount('<div class="empty" style="margin-top:40px"><h3>الصفحة مش موجودة</h3><p>يمكن اللينك قديم أو مكتوب غلط.</p><a class="btn btn--ghost" href="#/" style="margin-top:14px">ارجع للرئيسية</a></div>');
  }

  /* ================= أزرار عامة ================= */
  function findMine(id) {
    var list = myReqs();
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
    return null;
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    var id = el.getAttribute('data-id');

    if (action === 'copy-link') {
      var input = document.getElementById('share-url');
      if (input) copyText(input.value, 'اللينك اتنسخ');
    } else if (action === 'share-link') {
      if (lastCreated) shareLink(requestURL(lastCreated.id), groupMessage(lastCreated));
    } else if (action === 'share-wa') {
      if (lastCreated) window.open('https://wa.me/?text=' + encodeURIComponent(groupMessage(lastCreated)), '_blank', 'noopener');
    } else if (action === 'copy-group') {
      if (lastCreated) copyText(groupMessage(lastCreated), 'رسالة الجروبات اتنسخت');
    } else if (action === 'share-mine') {
      var r = findMine(id);
      if (r) shareLink(requestURL(r.id), groupMessage(r));
    } else if (action === 'share-current') {
      if (currentReq) shareLink(requestURL(currentReq.id), groupMessage(currentReq));
    } else if (action === 'copy-current-group') {
      if (currentReq) copyText(groupMessage(currentReq), 'رسالة الطلب اتنسخت');
    } else if (action === 'donated') {
      el.disabled = true;
      var meD = read(K_ME, null);
      api('rpc/donor_update_last', {
        method: 'POST', body: { p_token: (meD && meD.token) || '', p_date: todayISO() }
      }).then(function (ok) {
        if (ok === false) { el.disabled = false; toast('سجل بياناتك تاني عشان أحدّث التبرع'); return; }
        toast('ربنا يبارك فيك — التبرع الجاي بعد 3 شهور');
        renderDonors();
      }).catch(function () {
        el.disabled = false;
        toast('مش قادر أحدّث دلوقتي — جرب تاني');
      });
    } else if (action === 'remove-donor') {
      if (el.getAttribute('data-confirm') !== '1') {
        el.setAttribute('data-confirm', '1');
        el.textContent = 'متأكد؟ اضغط تاني';
        setTimeout(function () {
          if (el.isConnected) { el.removeAttribute('data-confirm'); el.textContent = 'حذف تسجيلي'; }
        }, 5000);
        return;
      }
      var meX = read(K_ME, null);
      api('rpc/donor_delete', { method: 'POST', body: { p_token: (meX && meX.token) || '' } }).then(function (ok) {
        if (ok === false) {
          toast('مش لاقي تسجيلك على السيرفر — سجل تاني وبعدها اقدر أحذفه');
          return;
        }
        write(K_ME, null);
        toast('اتحذف تسجيلك');
        renderDonors();
      }).catch(function () { toast('مش قادر أحذف دلوقتي — جرب تاني'); });
    } else if (action === 'save-image') {
      if (!currentReq) return;
      toast('بنجهز الصورة…');
      requestImageBlob(currentReq, function (blob) {
        if (!blob) { toast('مش قادر أطلع الصورة على المتصفح ده'); return; }
        var file = null;
        try { file = new File([blob], 'طلب-دم.png', { type: 'image/png' }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'طلب دم', text: groupMessage(currentReq) }).catch(function () {});
          return;
        }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'طلب-دم-' + currentReq.id + '.png';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        toast('الصورة اتنزلت — ابعتها في الجروبات');
      });
    } else if (action === 'close-req') {
      api('requests?id=eq.' + encodeURIComponent(id), {
        method: 'PATCH', prefer: 'return=representation', body: { status: 'closed' }
      }).then(function () {
        toast('الطلب اتقفل');
        renderRequestPage(id);
      }).catch(function () { toast('مش قادر أقفل الطلب دلوقتي'); });
    }
  });


  /* ================= تطبيق قابل للتثبيت (PWA) ================= */
  var installEvent = null;

  function isStandalone() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
             window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function uaInfo() {
    var ua = navigator.userAgent || '';
    var ios = /iPad|iPhone|iPod/.test(ua) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var android = /Android/i.test(ua);
    var inApp = /FBAN|FBAV|FB_IAB|FB4A|Instagram|Line\/|Twitter|TikTok|musical_ly|Snapchat|Pinterest|LinkedInApp|WhatsApp|MicroMessenger|GSA\//i.test(ua);
    var safari = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|Chrome/i.test(ua);
    var mobile = ios || android || /Mobile|Tablet/i.test(ua);
    return { ios: ios, android: android, inApp: inApp, safari: safari, mobile: mobile };
  }

  function setInstallBar(text, btn, mode) {
    var bar = document.getElementById('install-bar');
    var txt = document.getElementById('install-txt');
    var go = document.getElementById('install-go');
    if (!bar || !txt || !go) return;
    txt.textContent = text;
    go.textContent = btn;
    go.setAttribute('data-mode', mode);
    go.style.display = '';
    bar.classList.add('show');
  }

  function hideInstallBar() {
    var bar = document.getElementById('install-bar');
    if (bar) bar.classList.remove('show');
  }

  function refreshInstallBar() {
    if (isStandalone()) { hideInstallBar(); return; }
    try { if (sessionStorage.getItem('dam.install.hidden') === '1') return; } catch (e) {}

    var u = uaInfo();
    if (!u.mobile && window.innerWidth > 820 && !('ontouchstart' in window)) { hideInstallBar(); return; }

    var link = baseURL();

    if (u.inApp) {
      setInstallBar('انت فاتح اللينك من جوه تطبيق (فيسبوك أو إنستجرام) والتثبيت مش بيشتغل جواه. اضغط ⋯ فوق واختار «فتح في المتصفح»، أو انسخ اللينك وافتحه في كروم.', 'انسخ اللينك', 'copy');
      return;
    }
    if (u.ios) {
      if (!u.safari) {
        setInstallBar('التثبيت على الآيفون من Safari بس. افتح اللينك في Safari، وبعدها: زرار المشاركة ⬆️ ← «إضافة إلى الشاشة الرئيسية».', 'انسخ اللينك', 'copy');
      } else {
        setInstallBar('ثبّت «دم» على موبايلك: اضغط زرار المشاركة ⬆️ تحت، وبعدين «إضافة إلى الشاشة الرئيسية».', 'تمام', 'ok');
      }
      return;
    }
    if (installEvent) {
      setInstallBar('ثبّت «دم» على موبايلك عشان يفتح بضغطة من الشاشة الأساسية.', 'تثبيت', 'install');
      return;
    }
    if (u.android) {
      setInstallBar('عشان تثبّت «دم»: من قائمة كروم (⋮) فوق يمين اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'فهمت', 'ok');
      return;
    }
    setInstallBar('تثبيت «دم» على موبايلك: افتح اللينك في كروم أو سفاري واختار «إضافة إلى الشاشة الرئيسية».', 'انسخ اللينك', 'copy');
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installEvent = e;
    refreshInstallBar();
  });

  window.addEventListener('appinstalled', function () {
    hideInstallBar();
    toast('تم التثبيت — هتلاقي «دم» على شاشة موبايلك');
  });

  document.addEventListener('click', function (e) {
    var x = e.target.closest('#install-x');
    if (x) {
      try { sessionStorage.setItem('dam.install.hidden', '1'); } catch (err) {}
      hideInstallBar();
      return;
    }
    var go = e.target.closest('#install-go');
    if (!go) return;
    var mode = go.getAttribute('data-mode');
    if (mode === 'install' && installEvent) {
      installEvent.prompt();
      installEvent.userChoice.then(function () { installEvent = null; hideInstallBar(); });
    } else if (mode === 'copy') {
      copyText(baseURL(), 'اللينك اتنسخ — افتحه في كروم');
    } else {
      hideInstallBar();
    }
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {});
    });
  }

  setTimeout(refreshInstallBar, 1200);

  /* ================= تشغيل ================= */
  window.addEventListener('hashchange', route);
  route();
})();
