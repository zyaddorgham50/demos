/* ============================================================
   لوحة الإدارة
   ============================================================ */
const ADMIN = { code: sessionStorage.getItem('pm_admin_code') || '', tab: 'subs' };

routes.admin = async ({ view }) => {
  if (!ADMIN.code) { paintAdminGate(view); return; }
  try {
    const r = await rpc('pm_admin_check', { p_code: ADMIN.code });
    if (!r.ok) { ADMIN.code = ''; sessionStorage.removeItem('pm_admin_code'); paintAdminGate(view); return; }
    await paintAdmin(view, r.stats);
  } catch (e) {
    paintAdminGate(view, 'مش قادر أوصل للسيرفر، جرب تاني');
  }
};

function paintAdminGate(view, err) {
  view.innerHTML = `
    <div class="auth-wrap screen">
      <div class="auth-logo">
        <span class="logo-mark" aria-hidden="true" style="background:linear-gradient(150deg,#0B2E24,#0E7C5A);color:#fff">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v6c0 4.4-3.4 7.4-8 8-4.6-.6-8-3.6-8-8V7l8-4z"/></svg>
        </span>
        <h2>لوحة الإدارة</h2>
        <p>اكتب كود الدخول</p>
      </div>
      <div class="card-box">
        ${err ? `<div class="note" style="margin-bottom:12px">${esc(err)}</div>` : ''}
        <div class="field">
          <label>كود الإدارة</label>
          <input class="input" id="ac" placeholder="XXXX-XXXX-XXXX" style="direction:ltr;text-align:center;letter-spacing:1.5px;font-weight:800">
        </div>
        <button class="btn btn-primary" id="acBtn">دخول</button>
      </div>
      <div class="switch-line"><a href="#/account" style="color:var(--muted)">رجوع لحسابي</a></div>
    </div>`;
  const go = async () => {
    const code = document.getElementById('ac').value.trim();
    if (!code) return;
    const btn = document.getElementById('acBtn');
    btn.disabled = true; btn.textContent = 'بيتحقق...';
    try {
      const r = await rpc('pm_admin_check', { p_code: code });
      if (!r.ok) throw new Error(r.error || 'الكود غلط');
      ADMIN.code = code;
      sessionStorage.setItem('pm_admin_code', code);
      render();
    } catch (e) {
      toast(e.message, 'err');
      btn.disabled = false; btn.textContent = 'دخول';
    }
  };
  document.getElementById('acBtn').onclick = go;
  document.getElementById('ac').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

async function paintAdmin(view, stats) {
  view.innerHTML = `
    <div class="page screen">
      <div class="page-head">
        <div><h2>لوحة الإدارة</h2><p>متابعة السوق وتفعيل الاشتراكات</p></div>
        <button class="pill-btn" id="exitAdmin" style="margin-inline-start:auto">خروج</button>
      </div>

      <div class="kpi">
        <div><b>${num(stats.users)}</b><span>حساب</span></div>
        <div><b>${num(stats.active_users)}</b><span>مشترك مفعّل</span></div>
        <div><b>${num(stats.listings)}</b><span>إعلان</span></div>
        <div><b>${num(stats.available)}</b><span>إعلان متاح</span></div>
      </div>

      <div class="tabs" id="adminTabs">
        <button data-t="subs" class="${ADMIN.tab === 'subs' ? 'on' : ''}">الاشتراكات</button>
        <button data-t="users" class="${ADMIN.tab === 'users' ? 'on' : ''}">المستخدمين</button>
        <button data-t="listings" class="${ADMIN.tab === 'listings' ? 'on' : ''}">الإعلانات</button>
        <button data-t="settings" class="${ADMIN.tab === 'settings' ? 'on' : ''}">الإعدادات</button>
      </div>

      <div id="adminBody"></div>
      <div style="height:26px"></div>
    </div>`;

  document.getElementById('exitAdmin').onclick = () => {
    ADMIN.code = ''; sessionStorage.removeItem('pm_admin_code'); location.hash = '#/account';
  };
  document.getElementById('adminTabs').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    ADMIN.tab = b.dataset.t;
    document.querySelectorAll('#adminTabs button').forEach(x => x.classList.toggle('on', x.dataset.t === ADMIN.tab));
    paintAdminBody();
  });
  await paintAdminBody();
}

async function paintAdminBody() {
  const body = document.getElementById('adminBody');
  if (!body) return;
  body.innerHTML = '<div class="skel" style="height:80px;margin-bottom:8px"></div><div class="skel" style="height:80px"></div>';

  if (ADMIN.tab === 'subs') {
    const r = await rpc('pm_admin_subs', { p_code: ADMIN.code });
    if (!r || !r.ok) { body.innerHTML = '<div class="empty"><b>مش قادر أجيب الاشتراكات</b></div>'; return; }
    const fee = S.cfg.monthly_fee || '1000';
    const vf = S.cfg.vodafone_cash || '';
    const rowHtml = (u, expired) => {
      const d = new Date(u.active_until);
      const dstr = d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
      const g = u.grace_until ? new Date(u.grace_until) : null;
      const gstr = g ? g.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      const inGrace = !!u.in_grace;
      const msg = expired
        ? `السلام عليكم ${u.name}، اشتراكك في سوق البلاستيك انتهى يوم ${dstr}. عشان ترجع إعلاناتك تظهر تاني، جدد الاشتراك: حوّل ${fee} جنيه على فودافون كاش ${vf} وابعتلنا صورة التحويل.`
        : inGrace
          ? `السلام عليكم ${u.name}، اشتراكك في سوق البلاستيك انتهى يوم ${dstr} وفاضلك مهلة لحد ${gstr}. جدد عشان إعلاناتك تفضل ظاهرة: حوّل ${fee} جنيه على فودافون كاش ${vf} وابعتلنا صورة التحويل.`
          : `السلام عليكم ${u.name}، اشتراكك في سوق البلاستيك هينتهي يوم ${dstr}. عشان إعلاناتك تفضل ظاهرة، جدد الاشتراك: حوّل ${fee} جنيه على فودافون كاش ${vf} وابعتلنا صورة التحويل.`;
      return `
        <div class="admin-row">
          <div class="top">
            <b>${esc(u.name)}</b>
            <span class="status-pill ${expired ? 'off' : (inGrace ? 'warn' : 'on')}">${expired ? 'منتهي' : (inGrace ? 'مهلة سماح' : 'هينتهي')}</span>
          </div>
          <div class="sub" style="direction:ltr;text-align:right">${esc(u.phone)}</div>
          <div class="sub">${expired ? 'انتهى يوم' : 'بينتهي يوم'} ${dstr}${!expired && inGrace ? ' · فاضله لحد ' + gstr : ''}</div>
          <div class="row-btns" style="display:flex;gap:5px;margin-top:8px">
            <a class="pill-btn ok" href="${waLink(u.phone, msg)}" target="_blank" rel="noopener" style="text-decoration:none">واتساب تذكير</a>
            <button class="pill-btn" data-act="${u.id}" data-months="1">جدّد شهر</button>
          </div>
        </div>`;
    };
    const expiring = r.expiring || [];
    const expired = r.expired || [];
    body.innerHTML = `
      <div class="kpi" style="grid-template-columns:1fr 1fr">
        <div><b>${num(r.active_count)}</b><span>مشترك مفعّل</span></div>
        <div><b>${num(r.expired_count)}</b><span>اشتراك منتهي</span></div>
      </div>

      <div class="sec-title" style="margin-top:6px">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/></svg>
        هتنتهي خلال ٧ أيام
      </div>
      <div>${expiring.length ? expiring.map(u => rowHtml(u, false)).join('') : '<div class="empty" style="padding:24px 16px"><p style="margin:0">مفيش اشتراكات هتنتهي الأسبوع ده.</p></div>'}</div>

      <div class="sec-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>
        اشتراكات منتهية
      </div>
      <div>${expired.length ? expired.map(u => rowHtml(u, true)).join('') : '<div class="empty" style="padding:24px 16px"><p style="margin:0">مفيش اشتراكات منتهية.</p></div>'}</div>
    `;
    bindUserButtons([]);
  }

  if (ADMIN.tab === 'users') {
    const r = await rpc('pm_admin_users', { p_code: ADMIN.code });
    const users = (r && r.users) || [];
    body.innerHTML = `
      <div class="field"><input class="input" id="uq" placeholder="دور بالاسم أو الرقم"></div>
      <div id="ulist">${users.length ? users.map(userRow).join('') : '<div class="empty"><b>مفيش حسابات لسه</b></div>'}</div>`;
    document.getElementById('uq').addEventListener('input', e => {
      const q = e.target.value.trim();
      document.getElementById('ulist').innerHTML = users.filter(u =>
        !q || u.name.includes(q) || u.phone.includes(q)
      ).map(userRow).join('') || '<div class="empty"><b>مفيش نتايج</b></div>';
      bindUserButtons(users);
    });
    bindUserButtons(users);
  }

  if (ADMIN.tab === 'listings') {
    const r = await rpc('pm_admin_listings', { p_code: ADMIN.code });
    const list = (r && r.listings) || [];
    body.innerHTML = list.length ? list.map(l => `
      <div class="admin-row">
        <div class="top">
          <b>${esc(l.kind)} ${esc(l.material)} · ${num(l.quantity)} طن</b>
          <span class="status-pill ${l.status === 'sold' ? 'off' : 'on'}">${l.status === 'sold' ? 'اتباع' : 'متاح'}</span>
        </div>
        <div class="sub">${esc(l.city)} · ${l.price ? num(l.price) + ' ج/طن' : 'بالاتفاق'} · ${esc(l.owner_name)} · ${timeAgo(l.created_at)}</div>
        <div class="row-btns" style="display:flex;gap:5px;margin-top:8px">
          <a class="pill-btn" href="#/l/${l.id}" style="text-decoration:none">شوف</a>
          <button class="pill-btn danger" data-admindel="${l.id}">حذف</button>
        </div>
      </div>`).join('') : '<div class="empty"><b>مفيش إعلانات</b></div>';

    body.querySelectorAll('[data-admindel]').forEach(b => {
      b.onclick = async () => {
        if (!confirm('تشيل الإعلان نهائي؟')) return;
        try {
          const rr = await rpc('pm_admin_delete_listing', { p_code: ADMIN.code, p_id: b.dataset.admindel });
          if (!rr.ok) throw new Error(rr.error);
          toast('اتشال', 'ok');
          paintAdminBody();
        } catch (e) { toast(e.message, 'err'); }
      };
    });
  }

  if (ADMIN.tab === 'settings') {
    const r = await rpc('pm_admin_config', { p_code: ADMIN.code });
    const c = (r && r.config) || {};
    body.innerHTML = `
      <div class="card-box">
        <div class="field"><label>سعر الاشتراك الشهري (جنيه)</label><input class="input" id="sFee" value="${esc(c.monthly_fee || '')}"></div>
        <div class="field"><label>رقم فودافون كاش</label><input class="input" id="sVf" value="${esc(c.vodafone_cash || '')}" style="direction:ltr;text-align:right"></div>
        <div class="field"><label>اسم التطبيق</label><input class="input" id="sName" value="${esc(c.app_name || '')}"></div>
        <div class="field">
          <label>مهلة السماح بعد انتهاء الاشتراك (أيام)</label>
          <div class="mat-grid" id="sGrace" style="grid-template-columns:repeat(4,1fr)">
            ${['3','5','7','10'].map(g => `<button type="button" class="mat ${String(c.grace_days || '5') === g ? 'on' : ''}" data-v="${g}">${g}</button>`).join('')}
          </div>
          <input class="input" id="sGraceCustom" type="number" min="0" max="60" inputmode="numeric" placeholder="أو اكتب رقم" value="${esc(c.grace_days || '5')}" style="margin-top:8px">
          <div class="hint">الحساب بيفضل شغال بعد تاريخ الانتهاء بالمدة دي، وبعدها بيتقفل ولو الإخفاء شغال إعلاناته تختفي.</div>
        </div>
        <div class="field">
          <label>إخفاء إعلانات الاشتراك غير المفعّل</label>
          <div class="seg" id="sEnforce">
            <button type="button" data-v="0" class="${c.enforce_subscription !== '1' ? 'on' : ''}">مقفول</button>
            <button type="button" data-v="1" class="${c.enforce_subscription === '1' ? 'on' : ''}">مفتوح</button>
          </div>
          <div class="hint">لو فتحته، إعلانات التاجر اللي اشتراكه مش مفعّل مش هتظهر في نتايج البحث لحد ما تفعّله.</div>
        </div>
        <button class="btn btn-primary" id="saveCfg">احفظ</button>
      </div>
      <div class="note" style="margin-top:12px">الرقم ده هو اللي بيظهر للتجار في صفحة الاشتراك، وهو نفس الرقم اللي بيتبعت عليه طلب التفعيل على واتساب.</div>`;
    document.getElementById('sGrace').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      document.querySelectorAll('#sGrace button').forEach(x => x.classList.toggle('on', x === b));
      document.getElementById('sGraceCustom').value = b.dataset.v;
    });
    document.getElementById('sGraceCustom').addEventListener('input', e => {
      const v = e.target.value.trim();
      document.querySelectorAll('#sGrace button').forEach(x => x.classList.toggle('on', x.dataset.v === v));
    });
    document.getElementById('sEnforce').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      document.querySelectorAll('#sEnforce button').forEach(x => x.classList.toggle('on', x === b));
    });
    document.getElementById('saveCfg').onclick = async () => {
      const enforceBtn = document.querySelector('#sEnforce button.on');
      const pairs = [
        ['monthly_fee', document.getElementById('sFee').value.trim()],
        ['vodafone_cash', document.getElementById('sVf').value.trim()],
        ['app_name', document.getElementById('sName').value.trim()],
        ['enforce_subscription', enforceBtn ? enforceBtn.dataset.v : '0'],
        ['grace_days', document.getElementById('sGraceCustom').value.trim() || '5']
      ];
      try {
        for (const [k, v] of pairs) {
          const rr = await rpc('pm_admin_set_config', { p_code: ADMIN.code, p_key: k, p_value: v });
          if (!rr.ok) throw new Error(rr.error);
        }
        await loadConfig();
        toast('اتحفظ', 'ok');
      } catch (e) { toast(e.message, 'err'); }
    };
  }
}

function userRow(u) {
  const active = u.is_active && (!u.active_until || new Date(u.active_until) > new Date());
  const until = u.active_until ? new Date(u.active_until).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  return `
    <div class="admin-row">
      <div class="top">
        <b>${esc(u.name)}</b>
        <span class="status-pill ${active ? 'on' : 'off'}">${active ? 'مفعّل' : 'مش مفعّل'}</span>
      </div>
      <div class="sub" style="direction:ltr;text-align:right">${esc(u.phone)}</div>
      <div class="sub">${u.listings} إعلان · ${u.city ? esc(u.city) + ' · ' : ''}انضم ${timeAgo(u.created_at)}${until ? ' · لحد ' + until : ''}</div>
      <div class="row-btns" style="display:flex;gap:5px;margin-top:8px">
        <button class="pill-btn ok" data-act="${u.id}" data-months="1">فعّل شهر</button>
        <button class="pill-btn ok" data-act="${u.id}" data-months="3">٣ شهور</button>
        ${active ? `<button class="pill-btn danger" data-deact="${u.id}">إلغاء التفعيل</button>` : ''}
        <a class="pill-btn" href="${waLink(u.phone, 'السلام عليكم ' + u.name + '، بخصوص اشتراكك في سوق البلاستيك')}" target="_blank" rel="noopener" style="text-decoration:none">واتساب</a>
      </div>
    </div>`;
}

async function refreshAdminKpis() {
  try {
    const r = await rpc('pm_admin_check', { p_code: ADMIN.code });
    const k = document.querySelector('.kpi');
    if (!r.ok || !k) return;
    const s = r.stats;
    k.innerHTML = `
      <div><b>${num(s.users)}</b><span>حساب</span></div>
      <div><b>${num(s.active_users)}</b><span>مشترك مفعّل</span></div>
      <div><b>${num(s.listings)}</b><span>إعلان</span></div>
      <div><b>${num(s.available)}</b><span>إعلان متاح</span></div>`;
  } catch (e) {}
}

function bindUserButtons(users) {
  document.querySelectorAll('[data-act]').forEach(b => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await rpc('pm_admin_activate', { p_code: ADMIN.code, p_user_id: b.dataset.act, p_months: Number(b.dataset.months) });
        if (!r.ok) throw new Error(r.error);
        toast('اتفعّل لحد ' + new Date(r.user.active_until).toLocaleDateString('ar-EG'), 'ok');
        await paintAdminBody();
        refreshAdminKpis();
      } catch (e) { toast(e.message, 'err'); b.disabled = false; }
    };
  });
  document.querySelectorAll('[data-deact]').forEach(b => {
    b.onclick = async () => {
      b.disabled = true;
      try {
        const r = await rpc('pm_admin_deactivate', { p_code: ADMIN.code, p_user_id: b.dataset.deact });
        if (!r.ok) throw new Error(r.error);
        toast('اتلغى التفعيل', 'ok');
        await paintAdminBody();
        refreshAdminKpis();
      } catch (e) { toast(e.message, 'err'); b.disabled = false; }
    };
  });
}
