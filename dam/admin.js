/* ================= دم — لوحة الإدارة ================= */
(function () {
  'use strict';

  var SB_URL = 'https://kibpwrwjhmvtuyecuwur.supabase.co';
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpYnB3cndqaG12dHV5ZWN1d3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwNjA4OTIsImV4cCI6MjExMzYzNjg5Mn0.v3EjW-LMwzhG03Da_a3IvA7Y1Q84_USlO7x2vU3gP78';
  var K_CODE = 'dam.admin.code';

  var root = document.getElementById('admin');
  var toastEl = document.getElementById('toast');
  var logoutBtn = document.getElementById('logout');
  var code = '';
  var tab = 'hospitals';
  var q = '';
  var page = 0;
  var PAGE = 200;

  /* esc / arNum / arDate / errBox / rpc بقت من lib.js — نفس النسخة اللي التطبيق بيستخدمها */
  var L = window.DamLib;
  var esc = L.esc, arNum = L.arNum, countLabel = L.countLabel, agoText = L.agoText;
  function toast(m) {
    toastEl.textContent = m; toastEl.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2500);
  }
  var rpc = L.makeRpc(SB_URL, SB_KEY);
  function arDate(iso) { return iso ? (L.arDate(iso, true) || '—') : '—'; }

  /* ---------- دخول ---------- */
  function renderLogin() {
    logoutBtn.style.display = 'none';
    root.innerHTML = '<div style="max-width:400px;margin:40px auto">' +
      '<div class="card stack">' +
        '<div><b style="font-size:17px">كود الإدارة</b>' +
        '<div class="small muted" style="margin-top:4px">الكود بيتبعت لمالك المنصة بس.</div></div>' +
        '<div class="field"><label class="label" for="a-code">الكود</label><input class="input" id="a-code" placeholder="DAM-XXXX-XXXX" dir="ltr" style="text-align:left"></div>' +
        '<div id="a-err"></div>' +
        '<button class="btn btn-block" id="a-go">دخول</button>' +
      '</div></div>';
    var inp = document.getElementById('a-code');
    inp.focus();
    function submit() {
      var v = inp.value.trim();
      if (!v) { document.getElementById('a-err').innerHTML = L.errBox('اكتب الكود'); return; }
      rpc('bd_admin_login', { p_code: v }).then(function (res) {
        if (!res || !res.ok) { document.getElementById('a-err').innerHTML = L.errBox(res && res.error ? res.error : 'الكود غلط'); return; }
        code = v;
        try { sessionStorage.setItem(K_CODE, v); } catch (e) {}
        renderShell();
      }, function (e) { document.getElementById('a-err').innerHTML = L.errBox(e.message); });
    }
    document.getElementById('a-go').addEventListener('click', submit);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') submit(); });
  }

  /* ---------- الهيكل ---------- */
  function renderShell() {
    logoutBtn.style.display = 'inline-block';
    root.innerHTML =
      '<div id="stats" class="stat-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:14px"></div>' +
      '<div class="row" style="gap:8px;margin-bottom:12px;flex-wrap:wrap">' +
        '<div class="seg" style="flex:1;min-width:280px">' +
          '<button data-tab="hospitals" aria-pressed="true">المستشفيات</button>' +
          '<button data-tab="requests" aria-pressed="false">الطلبات</button>' +
          '<button data-tab="donors" aria-pressed="false">المتبرعين</button>' +
          '<button data-tab="deletions" aria-pressed="false">حذف الحسابات</button>' +
        '</div>' +
        /* aria-label مش زينة: الـplaceholder بيختفي أول ما المستخدم يكتب، وقارئ الشاشة
           محتاج اسم ثابت للخانة (اتكشف بتست DOM في جولة ١٦٧) */
        '<input class="input" id="q" aria-label="بحث بالاسم أو الرقم أو الفصيلة" placeholder="بحث بالاسم أو الرقم أو الفصيلة" style="max-width:240px;min-height:44px">' +
        '<button class="btn btn-sm btn-outline" id="refresh">تحديث</button>' +
      '</div>' +
      '<div id="body"><div class="card"><div class="spinner"></div></div></div>' +
      '<div class="admin-note">لوحة إدارة منصة دم — كل العمليات بتحتاج كود الإدارة.</div>';

    Array.prototype.forEach.call(document.querySelectorAll('.seg button'), function (b) {
      b.addEventListener('click', function () {
        tab = b.getAttribute('data-tab');
        page = 0;
        Array.prototype.forEach.call(document.querySelectorAll('.seg button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        load();
      });
    });
    var qi = document.getElementById('q');
    var qt;
    qi.addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { q = qi.value.trim(); page = 0; load(); }, 320); });
    document.getElementById('refresh').addEventListener('click', function () { load(); });
    load();
  }

  function load() {
    var body = document.getElementById('body');
    if (!body) return;
    /* لو المستخدم كان واقف جوه الجدول (زرار أو لينك) والجدول بيترسم من الأول
       بعد عملية، الفوكس كان بيضيع على body — كيبورد وقارئ شاشة بيفقدوا مكانهم.
       بنفتكرها ونرجّع الفوكس على صندوق الجدول نفسه بعد الرسم. */
    var hadFocus = !!(document.activeElement && body.contains(document.activeElement));
    body.innerHTML = '<div class="card"><div class="spinner"></div></div>';
    var statsP = rpc('bd_admin_stats', { p_code: code }).then(function (r) { renderStats(r.stats || {}); }).catch(function () {});
    var bodyP;
    var args = { p_code: code, p_q: q, p_limit: PAGE, p_offset: page * PAGE };
    if (tab === 'hospitals') bodyP = rpc('bd_admin_hospitals', args).then(renderHospitals);
    else if (tab === 'requests') bodyP = rpc('bd_admin_requests', args).then(renderRequests);
    else if (tab === 'deletions') bodyP = rpc('bd_admin_deletion_requests', { p_code: code }).then(renderDeletions);
    else bodyP = rpc('bd_admin_donors', args).then(renderDonors);
    Promise.all([statsP, bodyP.catch(function (e) { body.innerHTML = L.errBox(e.message); })]).then(function () {
      if (!hadFocus) return;
      var a = document.activeElement;
      if (a && a !== document.body) return;
      if (!document.getElementById('body')) return;
      var box = document.getElementById('body');
      box.setAttribute('tabindex', '-1');
      try { box.focus({ preventScroll: true }); } catch (e) { try { box.focus(); } catch (e2) {} }
    });
  }

  /* جولة ٣٠٧: طلبات حذف الحساب اللي المستخدمين بيسجلوها من داخل التطبيق.
     الأدمن بيراجعها وينفّذ الحذف بنفس دالة حذف الحساب الموجودة (بتمسح الرقم من
     سجلات الاستعداد وتبلّغ المتبرعين المرتبطين بمستشفى). */
  function renderDeletions(res) {
    var body = document.getElementById('body');
    if (!res || !res.ok) { body.innerHTML = L.errBox((res && res.error) || 'مش قادر أجيب الطلبات'); return; }
    var list = res.requests || [];
    if (!list.length) {
      body.innerHTML = '<div class="card"><div class="small muted center" style="padding:18px 0">مفيش طلبات حذف حساب دلوقتي.</div></div>';
      labelTable(body.querySelector('table'));
      return;
    }
    var rows = list.map(function (d) {
      return '<tr>' +
        '<td>' + L.esc(d.name || '—') + '</td>' +
        '<td>' + (d.role === 'hospital' ? 'مستشفى/بنك دم' : 'متبرع') + '</td>' +
        '<td dir="ltr" style="text-align:right">' + L.esc(d.phone || '') + '</td>' +
        '<td class="small">' + L.esc(d.reason || '—') + '</td>' +
        '<td class="small">' + L.timeAgo(d.requested_at) + '</td>' +
        '<td><button class="btn btn-sm" data-deluser="' + L.esc(d.user_id) + '">حذف الحساب</button></td>' +
      '</tr>';
    }).join('');
    body.innerHTML = '<div class="card flush"><table class="table"><thead><tr>' +
      '<th>الاسم</th><th>النوع</th><th>الموبايل</th><th>السبب</th><th>وقت الطلب</th><th>إجراء</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
    Array.prototype.forEach.call(body.querySelectorAll('[data-deluser]'), function (b) {
      b.addEventListener('click', function () {
        askConfirm('حذف الحساب نهائيًا؟ هيتمسح الحساب، ورقم المستخدم يتشال من سجلات الاستعداد عند المستشفيات.', 'احذف')
          .then(function (yes) {
            if (!yes) return;
            var oldText = b.textContent;
            b.disabled = true;
            b.textContent = 'بيتحذف...';
            var done = function () { b.disabled = false; b.textContent = oldText; };
            rpc('bd_admin_delete_user', { p_code: code, p_id: b.getAttribute('data-deluser') })
              .then(function (r) {
                done();
                if (!r || !r.ok) { alert((r && r.error) || 'مش قادر أحذف'); return; }
                load();
              }, function (e) { done(); alert(L.errText(e)); });
          });
      });
    });
    labelTable(body.querySelector('table'));
  }

  function labelTable(table) {
    if (!table) return;
    var heads = Array.prototype.map.call(table.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function (tr) {
      Array.prototype.forEach.call(tr.children, function (td, i) { if (heads[i]) td.setAttribute('data-label', heads[i]); });
    });
  }

  /* ---------- تأكيد جوه الصفحة ---------- */
  /* حوار التأكيد بيحرس عمليات خطيرة (إيقاف حساب، حذف نهائي). في جولة ١٧٧ اتصلّح:
     - الفوكس بيتنقل جوه الحوار على «رجوع» — الإجراء الخطير مايتنفذش بالـEnter
       من غير ما المستخدم يقصده، وقارئ الشاشة بيسمع السؤال.
     - Escape بيقفل، وTab مابيخرجش بره الحوار (aria-modal من غير حبس فوكس = وعد كدب).
     - الفوكس بيرجع لزرار اللي فتح الحوار بعد ما يتقفل.
     - لو اتطلب حوار تاني وهو مفتوح (Enter متكرر على نفس الزرار) بنرفض التاني
       بدل ما عمليتين يتنفذوا مع بعض. */
  var confirmOpen = false;
  function askConfirm(msg, okLabel) {
    return new Promise(function (resolve) {
      var wrap = document.getElementById('cf');
      var msgEl = document.getElementById('cf-msg');
      var ok = document.getElementById('cf-ok');
      var no = document.getElementById('cf-no');
      if (!wrap || !ok || !no) { resolve(window.confirm(msg)); return; }
      if (confirmOpen) { resolve(false); return; }
      confirmOpen = true;
      var back = document.activeElement;
      msgEl.textContent = msg;
      ok.textContent = okLabel || 'أيوة';
      wrap.classList.add('open');
      wrap.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      try { no.focus({ preventScroll: true }); } catch (e) { try { no.focus(); } catch (e2) {} }

      function onKey(e) {
        if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); done(false); return; }
        if (e.key !== 'Tab') return;
        /* الترتيب في الـDOM: ok ثم no */
        var first = ok, last = no;
        var a = document.activeElement;
        if (e.shiftKey && (a === first || !wrap.contains(a))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (a === last || !wrap.contains(a))) { e.preventDefault(); first.focus(); }
      }
      document.addEventListener('keydown', onKey, true);

      function done(v) {
        if (!confirmOpen) return;
        confirmOpen = false;
        wrap.classList.remove('open');
        wrap.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        document.removeEventListener('keydown', onKey, true);
        ok.removeEventListener('click', onOk);
        no.removeEventListener('click', onNo);
        wrap.removeEventListener('click', onBg);
        if (back && document.contains(back) && typeof back.focus === 'function') {
          try { back.focus({ preventScroll: true }); } catch (e) { try { back.focus(); } catch (e2) {} }
        }
        resolve(v);
      }
      function onOk() { done(true); }
      function onNo() { done(false); }
      function onBg(e) { if (e.target === wrap) done(false); }
      ok.addEventListener('click', onOk);
      no.addEventListener('click', onNo);
      wrap.addEventListener('click', onBg);
    });
  }

  function renderStats(s) {
    var box = document.getElementById('stats');
    if (!box) return;
    /* «١ مستشفيات» غلط — بنجمع الكلمة على قد الرقم */
    var hN = s.hospitals || 0;
    var hWord = hN === 1 ? 'مستشفى' : (hN === 2 ? 'مستشفيين' : (hN >= 3 && hN <= 10 ? 'مستشفيات' : 'مستشفى'));
    var cells = [
      ['المتبرعين', arNum(s.donors || 0)],
      [hWord, arNum(hN) + (s.hospitals_pending
        ? ' (' + countLabel(s.hospitals_pending, 'مستني', 'مستنيين', 'مستنيين', 'مستني') + ')' : '')],
      /* لو فيه طلبات مفتوحة من مستشفيات غير موثّقة أو موقوفة، بنقول كام منها ظاهر فعلًا */
      ['طلبات مفتوحة', arNum(s.open_requests || 0) +
        ((typeof s.open_requests_visible === 'number' && s.open_requests_visible !== s.open_requests)
          ? ' (' + arNum(s.open_requests_visible) + ' ظاهر)' : '')],
      ['استعدادات', arNum(s.pledges || 0)]
    ];
    box.innerHTML = cells.map(function (c) {
      return '<div class="stat-card"><b>' + esc(c[1]) + '</b><span>' + esc(c[0]) + '</span></div>';
    }).join('') + jobLine(s);
  }

  /* آخر تشغيل للمهام المجدولة — وعد الخصوصية شغّال عليها، فلازم يبان لو وقفت */
  function jobLine(s) {
    function when(j) {
      if (!j || !j.at) return 'لسه ما اشتغلتش';
      var t = new Date(j.at).getTime();
      var mins = Math.round((Date.now() - t) / 60000);
      /* المثنى: «من ساعتين» مش «من ٢ ساعة» — نفس helper التطبيق */
      return agoText(mins) || arDate(j.at);
    }
    return '<div class="tiny muted" style="margin-top:8px">آخر مسح فعلي لأرقام الاستعدادات: ' + when(s.last_scrub) +
      ' · آخر تنظيف (إشعارات وحماية): ' + when(s.last_cleanup) + '</div>';
  }

  /* شريط الصفحات: السابق / صفحة ن من م / التالي */
  function pagerHTML(res) {
    var total = (res && res.total) || 0;
    var pages = Math.max(1, Math.ceil(total / PAGE));
    if (pages <= 1) return '';
    return '<div class="pager">' +
      '<button class="btn btn-sm btn-outline" id="pg-prev"' + (page <= 0 ? ' disabled' : '') + '>السابق</button>' +
      '<span class="small muted">صفحة ' + arNum(page + 1) + ' من ' + arNum(pages) + ' · ' + arNum(total) + ' إجمالي</span>' +
      '<button class="btn btn-sm btn-outline" id="pg-next"' + (page >= pages - 1 ? ' disabled' : '') + '>التالي</button>' +
    '</div>';
  }
  function wirePager(res) {
    var total = (res && res.total) || 0;
    var pages = Math.max(1, Math.ceil(total / PAGE));
    var prev = document.getElementById('pg-prev'), next = document.getElementById('pg-next');
    if (prev) prev.addEventListener('click', function () { if (page > 0) { page -= 1; load(); } });
    if (next) next.addEventListener('click', function () { if (page < pages - 1) { page += 1; load(); } });
  }

  /* حذف حساب نهائي: بيشيل رقم صاحب الحساب من سجلات الاستعداد، وبعدين بيحذف الحساب
     وكل اللي مرتبط بيه (طلبات/إشعارات/جلسات) — قرار زياد: الوعد في سياسة الخصوصية يبقى حقيقي */
  function wireDeleteUser() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-deluser]'), function (b) {
      if (b.__wired) return;
      b.__wired = true;
      b.addEventListener('click', function () {
        var nm = b.getAttribute('data-name') || '';
        askConfirm('حذف حساب «' + nm + '» نهائي؟ هيتشال الحساب وكل طلباته وإشعاراته، ورقمه هيتشال من سجلات الاستعداد. مفيش رجوع بعد كده.', 'احذف نهائي').then(function (yes) {
          if (!yes) return;
          rpc('bd_admin_delete_user', { p_code: code, p_id: b.getAttribute('data-deluser') })
            .then(function (r) {
              if (r && r.ok) toast('اتحذف' + (r.pledges_scrubbed ? ' — واتشال رقمه من ' + countLabel(r.pledges_scrubbed, 'سجل استعداد', 'سجلين استعداد', '%n سجلات استعداد', '%n سجل استعداد') : ''));
              else toast(r && r.error ? r.error : 'فشل');
              load();
            }, function () { toast('فشل'); });
        });
      });
    });
  }

  function renderHospitals(res) {
    var list = (res && res.hospitals) || [];
    var body = document.getElementById('body');
    if (!list.length) { body.innerHTML = '<div class="card center small muted" style="padding:26px">مفيش مستشفيات مسجلة' + (q ? ' بالبحث ده' : '') + '.</div>'; return; }
    body.innerHTML = '<div class="scroll"><table class="tbl"><thead><tr>' +
      '<th>المنشأة</th><th>النوع</th><th>المكان</th><th>الموبايل</th><th>الترخيص</th><th>طلبات</th><th>الحالة</th><th><span class="sr-only">إجراءات</span></th>' +
      '</tr></thead><tbody>' + list.map(function (h) {
        return '<tr>' +
          '<td><b>' + esc(h.org_name) + '</b><div class="tiny muted">' + arDate(h.created_at) + '</div></td>' +
          '<td>' + esc(L.KIND[h.kind] || 'مستشفى') + '</td>' +
          '<td>' + esc(h.governorate) + (h.area ? '<div class="tiny muted">' + esc(h.area) + '</div>' : '') + '</td>' +
          '<td><span dir="ltr">' + esc(h.phone) + '</span></td>' +
          '<td class="tiny">' + esc(h.license_no || '—') + '</td>' +
          '<td>' + arNum(h.requests || 0) + '</td>' +
          '<td>' + (h.verified ? '<span class="pill pill-open">موثّق</span>' : '<span class="pill pill-urgent">مستني</span>') + '</td>' +
          '<td><div class="acts">' +
            '<button class="mini ' + (h.verified ? '' : 'on') + '" data-verify="' + h.id + '" data-v="' + (h.verified ? 'false' : 'true') + '">' + (h.verified ? 'إلغاء التوثيق' : 'تفعيل') + '</button>' +
            '<button class="mini ' + (h.is_active === false ? 'on' : 'danger') + '" data-active="' + h.id + '" data-a="' + (h.is_active === false ? 'true' : 'false') + '">' + (h.is_active === false ? 'تفعيل' : 'إيقاف') + '</button>' +
            '<button class="mini danger" data-deluser="' + h.id + '" data-name="' + esc(h.org_name || '') + '">حذف</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>' + pagerHTML(res);

    labelTable(document.querySelector('#body table'));
    wirePager(res);
    Array.prototype.forEach.call(document.querySelectorAll('[data-verify]'), function (b) {
      b.addEventListener('click', function () {
        var want = b.getAttribute('data-v') === 'true';
        function send() {
          rpc('bd_admin_verify', { p_code: code, p_id: b.getAttribute('data-verify'), p_verified: want })
            .then(function (r) { toast(r && r.ok ? 'اتحدّث' : (r && r.error ? r.error : 'فشل')); load(); });
        }
        if (want) { send(); return; }
        /* إلغاء التوثيق بيخفّي طلبات المستشفى المفتوحة عن المتبرعين على طول — محتاج تأكيد */
        askConfirm('إلغاء توثيق الحساب ده؟ طلباته المفتوحة مش هتظهر للمتبرعين لحد ما توثّقه تاني، والمستشفى هيوصلها إشعار إن حسابها رجع للمراجعة.', 'الغِ التوثيق')
          .then(function (yes) { if (yes) send(); });
      });
    });
    wireDeleteUser();
    Array.prototype.forEach.call(document.querySelectorAll('[data-active]'), function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('data-a') === 'true';
        askConfirm(on ? 'تفعيل الحساب ده تاني؟' : 'إيقاف الحساب ده؟ مش هيقدر يدخل تاني.', on ? 'فعّله' : 'وقفه').then(function (yes) {
          if (!yes) return;
          rpc('bd_admin_set_user_active', { p_code: code, p_id: b.getAttribute('data-active'), p_active: on })
            .then(function (r) { toast(r && r.ok ? (on ? 'اتفعّل' : 'اتوقف') : (r && r.error ? r.error : 'فشل')); load(); });
        });
      });
    });
  }

  function renderRequests(res) {
    var list = (res && res.requests) || [];
    var body = document.getElementById('body');
    if (!list.length) { body.innerHTML = '<div class="card center small muted" style="padding:26px">مفيش طلبات' + (q ? ' بالبحث ده' : '') + '.</div>'; return; }
    /* نفس تسميات التطبيق بالظبط — قبل كده كانت «حرج» هنا و«حالة حرجة» هناك */
    var urg = L.URG;
    var st = L.STATUS;
    body.innerHTML = '<div class="scroll"><table class="tbl"><thead><tr>' +
      '<th>المستشفى</th><th>الفصيلة</th><th>أكياس</th><th>المكان</th><th>الاستعجال</th><th>استعدادات</th><th>الحالة</th><th>التاريخ</th><th><span class="sr-only">إجراءات</span></th>' +
      '</tr></thead><tbody>' + list.map(function (r) {
        return '<tr>' +
          '<td><b>' + esc(r.hospital_name) + '</b>' + (r.hospital_verified ? '' : ' <span class="pill pill-urgent tiny">غير موثّق</span>') + '</td>' +
          '<td><b dir="ltr">' + esc(r.blood_type) + '</b></td>' +
          '<td>' + arNum(r.units || 0) + '</td>' +
          '<td>' + esc(r.governorate) + (r.area ? '<div class="tiny muted">' + esc(r.area) + '</div>' : '') + '</td>' +
          '<td>' + (urg[r.urgency] || r.urgency) + '</td>' +
          '<td>' + arNum(r.pledges || 0) + '</td>' +
          '<td>' + (r.status === 'open' ? '<span class="pill pill-open">مفتوح</span>' : '<span class="pill pill-done">' + (st[r.status] || r.status) + '</span>') + '</td>' +
          '<td class="tiny">' + arDate(r.created_at) + '</td>' +
          '<td><div class="acts">' +
            (r.status === 'open' ? '<button class="mini on" data-st="fulfilled" data-id="' + r.id + '">اتغطى</button>' +
              '<button class="mini" data-st="closed" data-id="' + r.id + '">اقفل</button>'
              /* طلب اتقفل بالغلط: المستشفى مش قادرة ترجّعه، والإدارة كانت كمان مش عندها زرار
                 (الدالة بتقبل «open» بس مفيش واجهة بتستدعيها) — فبقى فيه زرار هنا */
              : '<button class="mini on" data-st="open" data-id="' + r.id + '">ارجّع مفتوح</button>') +
            '<button class="mini danger" data-del="' + r.id + '">حذف</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>' + pagerHTML(res);

    labelTable(document.querySelector('#body table'));
    wirePager(res);
    Array.prototype.forEach.call(document.querySelectorAll('[data-st]'), function (b) {
      b.addEventListener('click', function () {
        var st = b.getAttribute('data-st');
        /* القفلة من هنا مش ليها رجوع من اللوحة، وبتوصل إشعار للمتبرعين على طول — تأكيد قبل التنفيذ */
        askConfirm(st === 'fulfilled'
          ? 'تحويل الطلب لـ«اتغطى»؟ هيختفي من قايمة المتبرعين، واللي سجلوا استعداد هيوصلهم إشعار إن الطلب اتغطى، والمستشفى صاحبة الطلب هيوصلها إشعار كمان.'
          : st === 'open'
            ? 'إرجاع الطلب مفتوح؟ هيرجع يظهر للمتبرعين تاني، واللي سجلوا استعداد قبل القفلة هيوصلهم إشعار إن الطلب رجع — واستعدادهم لسه مسجل عند المستشفى، والمستشفى هيوصلها إشعار بالرجوع.'
            : 'قفل الطلب؟ هيختفي من قايمة المتبرعين، واللي سجلوا استعداد هيوصلهم إشعار إن الطلب اتقفل، والمستشفى صاحبة الطلب هيوصلها إشعار كمان.',
          st === 'fulfilled' ? 'اتغطى' : st === 'open' ? 'ارجّعه مفتوح' : 'اقفل').then(function (yes) {
          if (!yes) return;
          rpc('bd_admin_set_status', { p_code: code, p_id: b.getAttribute('data-id'), p_status: st })
            .then(function (r) { toast(r && r.ok ? 'اتحدّث' : (r && r.error ? r.error : 'فشل')); load(); });
        });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-del]'), function (b) {
      b.addEventListener('click', function () {
        askConfirm('حذف الطلب نهائي؟ مفيش رجوع بعد كده.', 'احذفه').then(function (yes) {
          if (!yes) return;
          rpc('bd_admin_delete_request', { p_code: code, p_id: b.getAttribute('data-del') })
            .then(function (r) { toast(r && r.ok ? 'اتحذف' : (r && r.error ? r.error : 'فشل')); load(); });
        });
      });
    });
  }

  function renderDonors(res) {
    var list = (res && res.donors) || [];
    var body = document.getElementById('body');
    if (!list.length) { body.innerHTML = '<div class="card center small muted" style="padding:26px">مفيش متبرعين' + (q ? ' بالبحث ده' : '') + '.</div>'; return; }
    body.innerHTML = '<div class="scroll"><table class="tbl"><thead><tr>' +
      '<th>الاسم</th><th>الفصيلة</th><th>المكان</th><th>الموبايل</th><th>آخر تبرع</th><th>استعدادات</th><th>مسجل من</th><th><span class="sr-only">إجراءات</span></th>' +
      '</tr></thead><tbody>' + list.map(function (d) {
        return '<tr>' +
          '<td><b>' + esc(d.name) + '</b>' + (d.is_active ? '' : ' <span class="pill pill-done tiny">موقوف</span>') + '</td>' +
          '<td><b dir="ltr">' + esc(d.blood_type) + '</b></td>' +
          '<td>' + esc(d.governorate) + (d.area ? '<div class="tiny muted">' + esc(d.area) + '</div>' : '') + '</td>' +
          '<td><span dir="ltr">' + esc(d.phone) + '</span></td>' +
          '<td class="tiny">' + (d.last_donation ? arDate(d.last_donation) : '—') + '</td>' +
          '<td>' + arNum(d.pledges || 0) + '</td>' +
          '<td class="tiny">' + arDate(d.created_at) + '</td>' +
          '<td><div class="acts">' +
            '<button class="mini ' + (d.is_active ? 'danger' : 'on') + '" data-act="' + d.id + '" data-a="' + (d.is_active ? 'false' : 'true') + '">' + (d.is_active ? 'إيقاف' : 'تفعيل') + '</button>' +
            '<button class="mini danger" data-deluser="' + d.id + '" data-name="' + esc(d.name || '') + '">حذف</button>' +
          '</div></td>' +
        '</tr>';
      }).join('') + '</tbody></table></div>' + pagerHTML(res);

    labelTable(document.querySelector('#body table'));
    wirePager(res);
    wireDeleteUser();
    Array.prototype.forEach.call(document.querySelectorAll('[data-act]'), function (b) {
      b.addEventListener('click', function () {
        var on = b.getAttribute('data-a') === 'true';
        askConfirm(on ? 'تفعيل حساب المتبرع ده تاني؟' : 'إيقاف حساب المتبرع ده؟', on ? 'فعّله' : 'وقفه').then(function (yes) {
          if (!yes) return;
          rpc('bd_admin_set_user_active', { p_code: code, p_id: b.getAttribute('data-act'), p_active: on })
            .then(function (r) { toast(r && r.ok ? (on ? 'اتفعّل' : 'اتوقف') : (r && r.error ? r.error : 'فشل')); load(); });
        });
      });
    });
  }

  logoutBtn.addEventListener('click', function () {
    code = ''; try { sessionStorage.removeItem(K_CODE); } catch (e) {}
    renderLogin();
  });

  try { code = sessionStorage.getItem(K_CODE) || ''; } catch (e) {}
  if (code) renderShell(); else renderLogin();
})();
