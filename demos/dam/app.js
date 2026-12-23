/* ================= دم — app ================= */
(function () {
  'use strict';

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
  var K_DONORS = 'dam.donors.v1';
  var K_REQS = 'dam.requests.v1';
  var K_ME = 'dam.me.v1';

  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ---------- تخزين ---------- */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function donors() { var d = read(K_DONORS, []); return Array.isArray(d) ? d : []; }
  function myReqs() { var r = read(K_REQS, []); return Array.isArray(r) ? r : []; }
  function myId() { return read(K_ME, ''); }

  /* ---------- أدوات ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function b64e(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(s) {
    var t = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    var bin = atob(t), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }

  /* رقم مصري 01xxxxxxxxx → 201xxxxxxxxx ، وغير المصري يسيبه */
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
  function daysBetween(fromISO, toDate) {
    var from = new Date(fromISO + 'T00:00:00');
    return Math.floor((toDate - from) / 86400000);
  }
  function arDate(iso) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
        .format(new Date(iso.length <= 10 ? iso + 'T00:00:00' : iso));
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

  /* حالة المتبرع: متاح ولا لسه فاضل */
  function donorState(donor) {
    if (!donor.last) return { ok: true, days: 0, next: '' };
    var next = new Date(donor.last + 'T00:00:00');
    next.setDate(next.getDate() + COOLDOWN);
    var diff = Math.ceil((next - new Date()) / 86400000);
    if (diff <= 0) return { ok: true, days: 0, next: next.toISOString().slice(0, 10) };
    return { ok: false, days: diff, next: next.toISOString().slice(0, 10) };
  }

  function typeClass(t) {
    var g = t.slice(0, 2) === 'AB' ? 'AB' : t.charAt(0);
    return 'tbadge tbadge--' + g;
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function copyText(text, okMsg) {
    function done() { toast(okMsg || 'اتنسخ'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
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
  }

  function shareLink(url, text) {
    if (navigator.share) {
      navigator.share({ title: 'طلب دم', text: text || '', url: url })
        .catch(function () { /* المستخدم قفل الشير */ });
    } else {
      copyText(url, 'اللينك اتنسخ — ابعته في الجروب');
    }
  }

  /* ---------- بناء اللينك ---------- */
  function requestLink(payload) {
    var base = location.origin + location.pathname;
    return base + '#/r/' + b64e(JSON.stringify(payload));
  }
  function groupMessage(req) {
    var p = req.payload || req;
    var lines = [];
    lines.push('🚨 طلب دم عاجل');
    lines.push('الفصيلة: ' + p.t + ' — عدد الأكياس: ' + p.b);
    lines.push('المستشفى: ' + p.h);
    if (p.a) lines.push('العنوان: ' + p.a);
    if (p.n) lines.push('المحتاج: ' + p.n);
    lines.push('للتواصل: ' + p.p);
    if (p.no) lines.push('ملاحظة: ' + p.no);
    lines.push('الطلب والتفاصيل: ' + (req.link || requestLink(p)));
    lines.push('اللي يقدر يتبرع يفتح اللينك ويكلم صاحب الطلب.');
    return lines.join('\n');
  }

  /* ---------- التنقل ---------- */
  var TABS = { home: 'home', request: 'request', donor: 'donor', donors: 'donors', how: 'how', created: 'request' };

  function setTab(name) {
    var links = document.querySelectorAll('.tabbar a');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-tab') === name) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    }
  }

  function go(hash) { location.hash = hash; }

  var lastCreated = null;

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    window.scrollTo(0, 0);
    if (h.indexOf('r/') === 0) {
      setTab('');
      renderRequestView(h.slice(2));
      return;
    }
    switch (h) {
      case '':
      case 'home': setTab('home'); renderHome(); break;
      case 'request': setTab('request'); renderRequestForm(); break;
      case 'created': setTab('request'); renderCreated(); break;
      case 'donor': setTab('donor'); renderDonorForm(); break;
      case 'donors': setTab('donors'); renderDonors(); break;
      case 'how': setTab('how'); renderHow(); break;
      default: setTab(''); renderNotFound();
    }
  }

  function mount(html) {
    app.innerHTML = '<div class="view">' + html + '</div>';
  }

  /* ================= الرئيسية ================= */
  function renderHome() {
    var ds = donors();
    var avail = ds.filter(function (d) { return donorState(d).ok; }).length;
    var reqs = myReqs();
    var reqBlock = '';

    if (reqs.length) {
      var items = reqs.slice(0, 3).map(function (r) {
        return '' +
          '<div class="card card--tight">' +
            '<div class="row" style="align-items:center;gap:12px">' +
              '<span class="' + typeClass(r.payload.t) + '">' + esc(r.payload.t) + '</span>' +
              '<div style="flex:1;min-width:0">' +
                '<strong style="display:block;font-size:14px;font-weight:800">' + esc(r.payload.h) + '</strong>' +
                '<span class="tiny muted">' + esc(r.payload.b) + ' كيس · ' + timeAgo(r.created) + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="btn-row" style="margin-top:11px">' +
              '<a class="btn btn--ghost btn--sm" href="' + esc(r.link.replace(location.origin, '')) + '">افتح الطلب</a>' +
              '<button class="btn btn--soft btn--sm" data-action="share-req" data-id="' + esc(r.id) + '">شارك الطلب</button>' +
            '</div>' +
          '</div>';
      }).join('');

      reqBlock = '' +
        '<section class="section">' +
          '<div class="section-head"><h2>طلباتي</h2><span class="tiny muted">' + reqs.length + ' طلب</span></div>' +
          '<div class="stack">' + items + '</div>' +
        '</section>';
    }

    mount('' +
      '<section class="hero">' +
        '<span class="eyebrow"><span class="dot"></span>طلب دم في دقيقة</span>' +
        '<h1>كل كيس دم <mark>بينقذ حياة</mark>.</h1>' +
        '<p>محتاج دم لمريض؟ اعمل طلب وطلع لينك يفتح لأي حد من غير تسجيل، وابعته في جروبات الواتساب. ولو جاهز تتبرع، سجل نفسك عشان اللي محتاج يلاقيك.</p>' +
        '<div class="actions">' +
          '<a class="act act--primary" href="#/request">' +
            '<span class="act-icon"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10.4v6M9 13.4h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
            '<span class="act-body"><strong>محتاج دم</strong><span>اعمل طلب وطلع لينك تبعته</span></span>' +
            '<span class="act-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '</a>' +
          '<a class="act act--ghost" href="#/donor">' +
            '<span class="act-icon"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.8"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
            '<span class="act-body"><strong>أنا متبرع</strong><span>سجل فصيلتك ورقمك ومنطقتك</span></span>' +
            '<span class="act-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M14 6l-6 6 6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '</a>' +
        '</div>' +
        '<div class="stats">' +
          '<div class="stat"><b>' + ds.length + '</b><span>متبرع مسجل على الجهاز</span></div>' +
          '<div class="stat"><b>' + avail + '</b><span>منهم متاحين دلوقتي</span></div>' +
        '</div>' +
      '</section>' +

      '<section class="section">' +
        '<div class="section-head"><h2>إزاي بيشتغل</h2></div>' +
        '<ol class="steps">' +
          '<li class="step"><span class="step-n">1</span><span class="step-t"><strong>اكتب الطلب</strong><span>الفصيلة، عدد الأكياس، المستشفى، ورقم للتواصل.</span></span></li>' +
          '<li class="step"><span class="step-n">2</span><span class="step-t"><strong>طلع اللينك</strong><span>لينك فيه الطلب كله، يفتح لأي حد على أي موبايل من غير تحميل ولا تسجيل.</span></span></li>' +
          '<li class="step"><span class="step-n">3</span><span class="step-t"><strong>ابعته في الجروبات</strong><span>اللي فصيلته تنفع يدوس «أنا متبرع» فيكلم صاحب الطلب على واتساب على طول.</span></span></li>' +
        '</ol>' +
      '</section>' +

      reqBlock +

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
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 8h.01M11 12h1v4h1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
          '<p>النسخة دي شغالة من غير سيرفر: الطلبات بتتنقل باللينك، والمتبرعين المسجلين محفوظين على الجهاز ده. الإشعار التلقائي للمتبرعين القريبين هو الخطوة اللي بعدها.</p>' +
        '</div>' +
      '</section>'
    );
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
          '<input id="f-hospital" type="text" inputmode="text" placeholder="مثال: مستشفى أسيوط الجامعي" autocomplete="off">' +
          '<span class="err">اكتب اسم المستشفى</span>' +
        '</div>' +

        '<div class="field" data-field="address">' +
          '<label for="f-address">العنوان أو المنطقة</label>' +
          '<input id="f-address" type="text" inputmode="text" placeholder="مثال: شارع الجمهورية، الدور الثالث، بنك الدم" autocomplete="off">' +
          '<span class="err">اكتب العنوان أو المنطقة</span>' +
        '</div>' +

        '<div class="field" data-field="phone">' +
          '<label for="f-phone">رقم للتواصل (واتساب)</label>' +
          '<input id="f-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr" style="text-align:left">' +
          '<span class="err">اكتب رقم موبايل صحيح</span>' +
        '</div>' +

        '<div class="field" data-field="name">' +
          '<label for="f-name">اسم المريض <span class="hint">(اختياري)</span></label>' +
          '<input id="f-name" type="text" inputmode="text" placeholder="الاسم اللي المتبرعين يسألوا عليه" autocomplete="off">' +
        '</div>' +

        '<div class="field" data-field="note">' +
          '<label for="f-note">ملاحظة <span class="hint">(اختياري)</span></label>' +
          '<textarea id="f-note" maxlength="200" placeholder="مثال: الحالة في الرعاية، محتاجين النهاردة قبل المغرب"></textarea>' +
        '</div>' +

        '<button class="btn btn--primary" type="submit">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' +
          'اعمل الطلب وطلع اللينك' +
        '</button>' +
        '<p class="tiny muted" style="text-align:center">بياناتك مش بتترفع على أي سيرفر — كلها جوه اللينك نفسه.</p>' +
      '</form>'
    );

    var bags = 1;
    var out = document.getElementById('bags-out');
    var form = document.getElementById('req-form');
    var chosen = '';

    form.addEventListener('click', function (e) {
      var chip = e.target.closest('.type-chip');
      if (chip) {
        chosen = chip.getAttribute('data-type');
        var all = form.querySelectorAll('.type-chip');
        for (var i = 0; i < all.length; i++) {
          all[i].setAttribute('aria-pressed', all[i] === chip ? 'true' : 'false');
        }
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
        if (!test && ok) { ok = false; }
      }
      var hospital = document.getElementById('f-hospital').value.trim();
      var address = document.getElementById('f-address').value.trim();
      var phone = document.getElementById('f-phone').value.trim();
      var name = document.getElementById('f-name').value.trim();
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

      var payload = {
        v: 1, t: chosen, b: bags, h: hospital, a: address,
        p: digits(phone), n: name, no: note, c: new Date().toISOString()
      };
      var link = requestLink(payload);
      var req = { id: uid(), payload: payload, link: link, created: payload.c };
      var list = myReqs();
      list.unshift(req);
      write(K_REQS, list.slice(0, 20));
      lastCreated = req;
      go('#/created');
    });
  }

  /* ================= الطلب اتكون ================= */
  function renderCreated() {
    var req = lastCreated;
    if (!req) { go('#/'); return; }
    var p = req.payload;

    mount('' +
      '<div class="page-head">' +
        '<h1>الطلب جاهز</h1>' +
        '<p>دلوقتي ابعت اللينك في جروبات الواتساب اللي فيها ناس من منطقتك. اللي يقدر يتبرع بيفتحه ويكلمك على طول.</p>' +
      '</div>' +

      '<div class="card" style="margin-bottom:14px">' +
        '<div class="row" style="align-items:center;gap:12px">' +
          '<span class="' + typeClass(p.t) + '">' + esc(p.t) + '</span>' +
          '<div style="flex:1;min-width:0">' +
            '<strong style="display:block;font-size:15px;font-weight:800">' + esc(p.h) + '</strong>' +
            '<span class="tiny muted">' + esc(p.b) + ' كيس · ' + esc(p.a) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="linkbox" style="margin-top:14px">' +
          '<input id="share-url" type="text" readonly value="' + esc(req.link) + '">' +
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
        '<a class="btn btn--soft" href="' + esc(req.link.replace(location.origin, '')) + '">شوف الطلب زي ما الناس شايفينه</a>' +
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

  /* ================= تسجيل متبرع ================= */
  function renderDonorForm() {
    var chips = TYPES.map(function (t) {
      return '<button type="button" class="type-chip" data-type="' + t + '" aria-pressed="false">' + t + '</button>';
    }).join('');
    var me = donors().filter(function (d) { return d.id === myId(); })[0];

    mount('' +
      '<div class="page-head">' +
        '<h1>أنا متبرع</h1>' +
        '<p>سجل فصيلتك ومنطقتك عشان تعرف مين محتاج قريب منك، ورقمك يفضل مخفي لحد ما انت بنفسك تقرر تتبرع.</p>' +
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
            '<input id="d-gov" type="text" placeholder="مثال: أسيوط" autocomplete="address-level1" value="' + esc(me ? me.gov : '') + '">' +
            '<span class="err">اكتب المحافظة</span>' +
          '</div>' +
          '<div class="field" data-field="area">' +
            '<label for="d-area">المنطقة / الحي</label>' +
            '<input id="d-area" type="text" placeholder="مثال: الوليدية" autocomplete="address-level2" value="' + esc(me ? me.area : '') + '">' +
            '<span class="err">اكتب المنطقة</span>' +
          '</div>' +
        '</div>' +

        '<div class="field" data-field="phone">' +
          '<label for="d-phone">رقم الموبايل (واتساب)</label>' +
          '<input id="d-phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="tel" dir="ltr" style="text-align:left" value="' + esc(me ? me.phone : '') + '">' +
          '<span class="hint">رقمك بيتحفظ على جهازك بس. مش بيظهر لحد، ومش بيتبعت لحد غير لما انت بنفسك تدوس «أنا متبرع» في طلب وتكلم صاحبه.</span>' +
          '<span class="err">اكتب رقم موبايل صحيح</span>' +
        '</div>' +

        '<div class="field" data-field="last">' +
          '<label for="d-last">آخر مرة تبرعت <span class="hint">(اختياري)</span></label>' +
          '<input id="d-last" type="date" max="' + todayISO() + '" value="' + esc(me && me.last ? me.last : '') + '">' +
          '<span class="hint">بنحسب منها ميعاد التبرع الجاي: بعد 3 شهور.</span>' +
        '</div>' +

        '<button class="btn btn--primary" type="submit">' +
          '<svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          (me ? 'حدّث بياناتي' : 'سجلني متبرع') +
        '</button>' +
      '</form>'
    );

    var form = document.getElementById('donor-form');
    var chosen = me ? me.type : '';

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

      var list = donors();
      var id = me ? me.id : uid();
      var record = {
        id: id, name: name, type: chosen, gov: gov, area: area,
        phone: digits(phone), last: last || '', created: me ? me.created : new Date().toISOString()
      };
      var idx = -1;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) idx = i;
      if (idx >= 0) list[idx] = record; else list.unshift(record);
      write(K_DONORS, list);
      write(K_ME, id);
      toast(me ? 'بياناتك اتحدثت' : 'تم التسجيل — شكرًا إنك متبرع');
      go('#/donors');
    });
  }

  /* ================= المتبرعين على الجهاز ================= */
  var donorsFilter = 'all';

  function renderDonors() {
    var list = donors();
    var shown = donorsFilter === 'all' ? list : list.filter(function (d) { return d.type === donorsFilter; });

    var filters = ['all'].concat(TYPES).map(function (t) {
      var label = t === 'all' ? 'كل الفصائل' : t;
      return '<button type="button" class="fchip" data-filter="' + t + '" aria-pressed="' + (donorsFilter === t ? 'true' : 'false') + '">' + label + '</button>';
    }).join('');

    var cards = shown.map(function (d) {
      var st = donorState(d);
      var pill = st.ok
        ? '<span class="pill pill--ok"><svg viewBox="0 0 24 24" width="11" height="11" fill="none"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>متاح يتبرع</span>'
        : '<span class="pill pill--wait">مش متاح دلوقتي — فاضل ' + st.days + ' يوم</span>';
      var sub = d.last
        ? 'آخر تبرع: ' + arDate(d.last) + (st.ok ? '' : ' · يرجع ' + arDate(st.next))
        : 'لسه مسجل، مفيش تبرع متسجل';
      return '' +
        '<div class="donor" data-donor="' + esc(d.id) + '">' +
          '<span class="donor-type ' + (typeClass(d.type).replace('tbadge ', '')) + '">' + esc(d.type) + '</span>' +
          '<div class="donor-body">' +
            '<strong>' + esc(d.area) + '، ' + esc(d.gov) + '</strong>' +
            '<span class="sub">' + esc(sub) + '</span>' +
            pill +
            '<div class="secret" hidden style="margin-top:8px;font-size:13px;color:var(--ink-2)">' +
              '<div style="font-weight:700">' + esc(d.name) + '</div>' +
              '<a href="tel:' + esc(d.phone) + '" dir="ltr" style="display:inline-block;text-align:left;font-weight:700;color:var(--red-deep);text-decoration:none">' + esc(prettyPhone(d.phone)) + '</a>' +
            '</div>' +
            '<div class="row" style="gap:7px;margin-top:9px;flex-wrap:wrap">' +
              '<button class="btn btn--ghost btn--sm" data-action="reveal" data-id="' + esc(d.id) + '">أظهر بياناتي</button>' +
              '<button class="btn btn--soft btn--sm" data-action="donated" data-id="' + esc(d.id) + '">تبرعت النهاردة</button>' +
              '<button class="btn btn--ghost btn--sm" data-action="remove-donor" data-id="' + esc(d.id) + '" aria-label="حذف">حذف</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    }).join('');

    var body;
    if (!list.length) {
      body = '<div class="empty">' +
        '<div class="empty-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.7"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></div>' +
        '<h3>لسه مفيش متبرعين على الجهاز ده</h3>' +
        '<p>سجل نفسك الأول. كل واحد يسجل من تليفونه، والمتبرعين بيفضلوا محفوظين على الجهاز — مفيش أرقام بتترفع على أي سيرفر.</p>' +
        '<a class="btn btn--primary" href="#/donor" style="margin-top:14px">سجلني متبرع</a>' +
        '</div>';
    } else if (!shown.length) {
      body = '<div class="empty"><h3>مفيش متبرعين بالفصيلة دي</h3><p>جرب فصيلة تانية، أو سجل متبرع جديد.</p></div>';
    } else {
      body = '<div class="stack">' + cards + '</div>';
    }

    mount('' +
      '<div class="page-head">' +
        '<h1>المتبرعين</h1>' +
        '<p>' + (list.length ? list.length + ' متبرع مسجل على الجهاز ده. الفصيلة والمنطقة بس اللي بتظهر — الرقم مخفي.' : 'المتبرعين المسجلين على الجهاز ده.') + '</p>' +
      '</div>' +
      (list.length ? '<div class="filter-chips" id="donor-filters">' + filters + '</div>' : '') +
      '<div style="margin-top:14px">' + body + '</div>' +
      '<section class="section">' +
        '<div class="note">' +
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.6 5 6.5v5c0 4.2 2.9 7.7 7 8.9 4.1-1.2 7-4.7 7-8.9v-5l-7-2.9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M9.4 12.2l1.9 1.9 3.4-3.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '<p>الأرقام مش ظاهرة لأي حد غيرك على الجهاز ده. اللي بيفتح لينك طلب مش بيشوف أي أرقام متبرعين — هو بيكلم صاحب الطلب بس. وانت اللي تقرر تكلم مين.</p>' +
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
  }

  /* ================= صفحة الطلب (لينك عام) ================= */
  var currentReq = null;

  function renderRequestView(encoded) {
    var p;
    try {
      p = JSON.parse(b64d(encoded));
      if (!p || !p.t || !p.h || !p.p) throw new Error('bad');
    } catch (e) {
      mount('' +
        '<div class="empty" style="margin-top:40px">' +
          '<div class="empty-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.7"/><path d="M12 8h.01M12 11v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></div>' +
          '<h3>اللينك مش مظبوط</h3>' +
          '<p>يمكن اللينك اتقطع وهو بيتنقل. اطلب من صاحب الطلب يبعته تاني كامل.</p>' +
          '<a class="btn btn--ghost" href="#/" style="margin-top:14px">ارجع للرئيسية</a>' +
        '</div>'
      );
      return;
    }

    var link = requestLink(p);
    currentReq = { payload: p, link: link };
    var compat = CAN_GIVE_TO[p.t] || [];
    var me = donors().filter(function (d) { return d.id === myId(); })[0];

    var waMsg = 'السلام عليكم، شفت طلب الدم على «دم».\n';
    if (me) waMsg += 'أنا ' + me.name + '، فصيلتي ' + me.type + '، من ' + me.area + ' - ' + me.gov + '.\n';
    waMsg += 'أنا جاهز أتبرع لطلب ' + p.h + ' (' + p.t + ' · ' + p.b + ' كيس).\n';
    waMsg += 'قولولي إمتى ومكان إيه.';
    var waURL = 'https://wa.me/' + intlPhone(p.p) + '?text=' + encodeURIComponent(waMsg);

    var meNote = '';
    if (me && compat.indexOf(me.type) === -1) {
      meNote = '<div class="note" style="margin-top:12px">' +
        '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8"/><path d="M12 8h.01M11 12h1v4h1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span>' +
        '<p>فصيلتك (' + esc(me.type) + ') مش من الفصائل اللي تنفع للطلب ده. لو حابب، كلم صاحب الطلب وأكيد هيعرف يفيدك.</p></div>';
    }

    var onDevice = donors().filter(function (d) {
      return compat.indexOf(d.type) !== -1 && donorState(d).ok;
    }).length;

    mount('' +
      '<div class="req-hero">' +
        '<div class="req-hero-top">' +
          '<span class="urgent"><span class="dot"></span>طلب دم</span>' +
          '<span class="req-time">' + (p.c ? timeAgo(p.c) : '') + '</span>' +
        '</div>' +
        '<div class="req-main">' +
          '<span class="req-type">' + esc(p.t) + '</span>' +
          '<span class="req-meta">' +
            '<strong>' + esc(p.h) + '</strong>' +
            '<span>' + esc(p.a || '') + '</span>' +
            '<span class="req-bags"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.2c3.4 4.2 6 7.2 6 10.4A6 6 0 0 1 6 13.6c0-3.2 2.6-6.2 6-10.4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>' + esc(p.b) + ' كيس</span>' +
          '</span>' +
        '</div>' +
      '</div>' +

      '<div style="margin-top:14px" class="facts">' +
        '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M4 20V9.6L12 4l8 5.6V20" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M10 20v-5h4v5" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<span class="fact-b"><strong>المستشفى</strong><span>' + esc(p.h) + '</span>' + (p.a ? '<span class="sub">' + esc(p.a) + '</span>' : '') + '</span>' +
        '</div>' +
        (p.n ? '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.4" stroke="currentColor" stroke-width="1.7"/><path d="M5 19.5c.9-3.4 3.6-5 7-5s6.1 1.6 7 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></span>' +
          '<span class="fact-b"><strong>المحتاج</strong><span>' + esc(p.n) + '</span></span>' +
        '</div>' : '') +
        '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M7 4h3l1.6 4-2 1.4a11 11 0 0 0 5 5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A16 16 0 0 1 5 6.2 2 2 0 0 1 7 4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<span class="fact-b"><strong>للتواصل</strong><span dir="ltr" style="text-align:right">' + esc(prettyPhone(p.p)) + '</span></span>' +
        '</div>' +
        (p.no ? '<div class="fact">' +
          '<span class="fact-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M5 5.5h14v10H9.5L5 19V5.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<span class="fact-b"><strong>ملاحظة</strong><span>' + esc(p.no) + '</span></span>' +
        '</div>' : '') +
      '</div>' +

      '<section class="section">' +
        '<div class="section-head"><h2>مين ينفع يتبرع للطلب ده؟</h2></div>' +
        '<div class="card card--tight">' +
          '<div class="compat">' + compat.map(function (t) { return '<span class="' + typeClass(t) + '">' + t + '</span>'; }).join('') + '</div>' +
          '<p class="tiny muted" style="margin-top:10px">دي الفصائل اللي ينفع صاحبها يتبرع لصاحب الطلب (كيس دم كامل). الفحص النهائي بيعمله بنك الدم.</p>' +
        '</div>' +
      '</section>' +

      '<section class="section stack">' +
        '<a class="btn btn--primary" href="' + esc(waURL) + '" rel="noopener">' +
          '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-1.7-.1a12 12 0 0 1-5.7-4.9c-.4-.7-.7-1.5-.7-2.2 0-.6.4-1.4.8-1.7.2-.2.4-.2.6-.2h.5c.2 0 .4 0 .6.5l.7 1.7c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3-.1.5.3.6.7 1.2 1.2 1.7.5.4 1 .7 1.6 1 .2.1.4.1.5-.1l.6-.7c.1-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.3.1.3 0 .9-.2 1.4Z"/></svg>' +
          'أنا متبرع — كلم صاحب الطلب' +
        '</a>' +
        meNote +
        '<div class="btn-row">' +
          '<a class="btn btn--ghost" href="tel:' + esc(p.p) + '">' +
            '<svg viewBox="0 0 24 24" fill="none"><path d="M7 4h3l1.6 4-2 1.4a11 11 0 0 0 5 5l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A16 16 0 0 1 5 6.2 2 2 0 0 1 7 4Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>' +
            'اتصل' +
          '</a>' +
          '<button class="btn btn--ghost" data-action="share-current">' +
            '<svg viewBox="0 0 24 24" fill="none"><path d="M12 15V4m0 0L8.5 7.5M12 4l3.5 3.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>' +
            'شارك الطلب' +
          '</button>' +
        '</div>' +
        '<button class="btn btn--soft" data-action="copy-current-group">انسخ رسالة الطلب للجروبات</button>' +
        (onDevice ? '<a class="btn btn--ghost" href="#/donors">فيه ' + onDevice + ' متبرع متاح على جهازك ينفع للطلب ده</a>' : '') +
      '</section>' +

      '<section class="section">' +
        '<div class="note">' +
          '<span class="note-ic"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.6 5 6.5v5c0 4.2 2.9 7.7 7 8.9 4.1-1.2 7-4.7 7-8.9v-5l-7-2.9Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span>' +
          '<p>الصفحة دي فيها بيانات الطلب بس. مفيش أرقام متبرعين ظاهرة لأي حد — المتبرع هو اللي بيكلم صاحب الطلب بنفسه لما يقرر.</p>' +
        '</div>' +
      '</section>' +

      '<section class="section"><a class="btn btn--ghost" href="#/donor">عندك فصيلة تنفع؟ سجل نفسك متبرع</a></section>'
    );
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
          '<p style="margin:0 0 10px">• لو الطلب اتغطى، ابعت في نفس الجروبات إنه اتغطى، عشان محدش يفضل يجري وراه.</p>' +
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
    mount('' +
      '<div class="empty" style="margin-top:40px">' +
        '<h3>الصفحة مش موجودة</h3>' +
        '<p>يمكن اللينك قديم أو مكتوب غلط.</p>' +
        '<a class="btn btn--ghost" href="#/" style="margin-top:14px">ارجع للرئيسية</a>' +
      '</div>'
    );
  }

  /* ================= أزرار عامة ================= */
  function findReq(id) {
    var list = myReqs();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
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
      if (lastCreated) shareLink(lastCreated.link, groupMessage(lastCreated));
    } else if (action === 'share-wa') {
      if (lastCreated) {
        window.open('https://wa.me/?text=' + encodeURIComponent(groupMessage(lastCreated)), '_blank', 'noopener');
      }
    } else if (action === 'copy-group') {
      if (lastCreated) copyText(groupMessage(lastCreated), 'رسالة الجروبات اتنسخت');
    } else if (action === 'share-req') {
      var r = findReq(id);
      if (r) shareLink(r.link, groupMessage(r));
    } else if (action === 'share-current') {
      if (currentReq) shareLink(currentReq.link, groupMessage(currentReq));
    } else if (action === 'copy-current-group') {
      if (currentReq) copyText(groupMessage(currentReq), 'رسالة الطلب اتنسخت');
    } else if (action === 'reveal') {
      var card = el.closest('.donor');
      var box = card && card.querySelector('.secret');
      if (!box) return;
      box.hidden = !box.hidden;
      el.textContent = box.hidden ? 'أظهر بياناتي' : 'اخفي بياناتي';
    } else if (action === 'donated') {
      var list = donors();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) { list[i].last = todayISO(); }
      }
      write(K_DONORS, list);
      toast('ربنا يبارك فيك — التبرع الجاي بعد 3 شهور');
      renderDonors();
    } else if (action === 'remove-donor') {
      if (!confirm('تحذف المتبرع ده من الجهاز؟')) return;
      var rest = donors().filter(function (d) { return d.id !== id; });
      write(K_DONORS, rest);
      if (myId() === id) write(K_ME, '');
      toast('اتحذف');
      renderDonors();
    }
  });

  /* ================= تشغيل ================= */
  window.addEventListener('hashchange', route);
  route();
})();
