/* ============================================================
   views: auth, account, how-to, subscription
   ============================================================ */

/* ---------------- login ---------------- */
routes.login = async ({ view, query }) => {
  const next = query.next || '#/';
  view.innerHTML = `
    <div class="auth-wrap screen">
      <div class="auth-logo">
        <span class="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7 7h4V3M17 7h-4V3M7 17h4v4M17 17h-4v4"/><rect x="7" y="7" width="10" height="10" rx="2.5"/>
          </svg>
        </span>
        <h2>تسجيل الدخول</h2>
        <p>ادخل برقمك وكلمة السر</p>
      </div>
      <div class="card-box">
        <form id="loginForm" autocomplete="on">
          <div class="field">
            <label>رقم الموبايل</label>
            <input class="input" id="phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="username" required>
          </div>
          <div class="field">
            <label>كلمة السر</label>
            <input class="input" id="pass" type="password" placeholder="••••••" autocomplete="current-password" required>
          </div>
          <button class="btn btn-primary" type="submit" id="btn">ادخل</button>
        </form>
      </div>
      <div class="switch-line">معندكش حساب؟ <a href="#/register?next=${encodeURIComponent(next)}">سجّل جديد</a></div>
      <div class="switch-line"><a href="#/how" style="color:var(--muted)">إزاي تستخدم السوق؟</a></div>
    </div>
  `;
  document.getElementById('loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('btn');
    btn.disabled = true; btn.textContent = 'بيدخل...';
    try {
      const r = await rpc('pm_login', {
        p_phone: document.getElementById('phone').value.trim(),
        p_password: document.getElementById('pass').value
      });
      if (!r.ok) throw new Error(r.error || 'مش قادر أدخل');
      setUser(r.user, r.token);
      toast('أهلاً ' + r.user.name, 'ok');
      location.hash = next;
    } catch (err) {
      toast(err.message, 'err');
      btn.disabled = false; btn.textContent = 'ادخل';
    }
  });
};

/* ---------------- register ---------------- */
routes.register = async ({ view, query }) => {
  const next = query.next || '#/';
  view.innerHTML = `
    <div class="auth-wrap screen">
      <div class="auth-logo">
        <span class="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M7 7h4V3M17 7h-4V3M7 17h4v4M17 17h-4v4"/><rect x="7" y="7" width="10" height="10" rx="2.5"/>
          </svg>
        </span>
        <h2>حساب جديد</h2>
        <p>دقيقة واحدة وتقدر تعرض بضاعتك</p>
      </div>
      <div class="card-box">
        <form id="regForm" autocomplete="on">
          <div class="field">
            <label>الاسم (أو اسم المحل / المصنع)</label>
            <input class="input" id="name" placeholder="مثال: محمد عبد الرحيم" required>
          </div>
          <div class="field">
            <label>رقم الموبايل</label>
            <input class="input" id="phone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" autocomplete="username" required>
            <div class="hint">الرقم ده هو حسابك، وهو اللي هيظهر للناس تتواصل معاك.</div>
          </div>
          <div class="field">
            <label>المحافظة</label>
            <select class="select" id="city">
              <option value="">اختار (اختياري)</option>
              ${GOVS.map(g => `<option value="${g}">${g}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label>كلمة السر</label>
            <input class="input" id="pass" type="password" placeholder="٦ حروف أو أرقام على الأقل" autocomplete="new-password" required>
          </div>
          <button class="btn btn-primary" type="submit" id="btn">اعمل الحساب</button>
        </form>
      </div>
      <div class="switch-line">عندك حساب؟ <a href="#/login?next=${encodeURIComponent(next)}">ادخل</a></div>
    </div>
  `;
  document.getElementById('regForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('btn');
    btn.disabled = true; btn.textContent = 'بيعمل الحساب...';
    try {
      const r = await rpc('pm_register', {
        p_name: document.getElementById('name').value.trim(),
        p_phone: document.getElementById('phone').value.trim(),
        p_password: document.getElementById('pass').value,
        p_city: document.getElementById('city').value || null
      });
      if (!r.ok) throw new Error(r.error || 'مش قادر أعمل الحساب');
      setUser(r.user, r.token);
      toast('الحساب اتعمل، أهلاً بيك', 'ok');
      location.hash = next;
    } catch (err) {
      toast(err.message, 'err');
      btn.disabled = false; btn.textContent = 'اعمل الحساب';
    }
  });
};

/* ---------------- account ---------------- */
routes.account = async ({ view }) => {
  if (!S.user) {
    view.innerHTML = `
      <div class="auth-wrap screen">
        <div class="auth-logo">
          <h2>حسابي</h2>
          <p>سجّل دخولك تشوف إعلاناتك واشتراكك</p>
        </div>
        <div class="card-box">
          <a class="btn btn-primary" href="#/login?next=%23/account" style="text-decoration:none;margin-bottom:10px">تسجيل الدخول</a>
          <a class="btn btn-ghost" href="#/register" style="text-decoration:none">حساب جديد</a>
        </div>
      </div>`;
    return;
  }
  await refreshUser();
  const u = S.user;
  const graceDays = Number(S.cfg.grace_days || 5);
  const exp = u.active_until ? new Date(u.active_until) : null;
  const graceEnd = exp ? new Date(exp.getTime() + graceDays * 86400000) : null;
  const inGrace = !!(u.is_active && exp && exp <= new Date() && graceEnd > new Date());
  const active = !!(u.is_active && (!exp || graceEnd > new Date()));
  const until = graceEnd ? graceEnd.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

  view.innerHTML = `
    <div class="page screen">
      <div class="card-box" style="margin-bottom:12px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
          <div class="av" style="width:52px;height:52px;border-radius:16px;flex:0 0 52px;display:grid;place-items:center;background:linear-gradient(145deg,#E6F4EE,#CFE9DE);color:var(--brand-dark);font-weight:800;font-size:20px">${esc((u.name || '؟').slice(0, 1))}</div>
          <div style="flex:1;min-width:0">
            <b style="font-size:16px">${esc(u.name)}</b>
            <div style="font-size:12.5px;color:var(--muted);direction:ltr;text-align:right">${esc(u.phone)}</div>
          </div>
        </div>
        <div class="status-pill ${active ? (inGrace ? 'warn' : 'on') : 'off'}">
          ${active
            ? (inGrace
                ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/></svg> مهلة سماح`
                : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg> مشترك مفعّل`)
            : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/></svg> الاشتراك مش مفعّل`}
        </div>
        ${active && until ? `<div style="font-size:12px;color:var(--muted);margin-top:8px">${inGrace ? 'الاشتراك متأخر، وعندك لحد' : 'الاشتراك ساري لحد'} ${until}</div>` : ''}
        ${!active ? `<a href="#/sub" style="display:inline-block;margin-top:10px;font-size:13px;font-weight:800;color:var(--brand)">فعّل اشتراكك من هنا</a>` : ''}
      </div>

      <a class="mini-row" href="#/mine" style="text-decoration:none">
        <div class="thumb" style="background:var(--brand-soft);color:var(--brand-dark)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h10"/></svg>
        </div>
        <div class="grow"><b>إعلاناتي</b><span>تعديل، حذف، تعليم «اتباع»</span></div>
      </a>
      <a class="mini-row" href="#/sub" style="text-decoration:none">
        <div class="thumb" style="background:var(--accent-soft);color:#8A5A00">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M2.5 10h19"/></svg>
        </div>
        <div class="grow"><b>الاشتراك</b><span>${esc(S.cfg.monthly_fee)} جنيه في الشهر</span></div>
      </a>
      <a class="mini-row" href="#/how" style="text-decoration:none">
        <div class="thumb" style="background:#EEF2FF;color:#3B4CA8">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>
        </div>
        <div class="grow"><b>إزاي تستخدمه</b><span>خطوة خطوة للتاجر واللي بيدور</span></div>
      </a>
      <button class="mini-row" id="editProfile" style="text-decoration:none;width:100%;text-align:right">
        <div class="thumb" style="background:#F1F5F3;color:var(--ink-2)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h4L20 8l-4-4L4 16v4z"/></svg>
        </div>
        <div class="grow"><b>تعديل بياناتي</b><span>الاسم والمحافظة</span></div>
      </button>
      <button class="mini-row" id="installRow" style="text-decoration:none;width:100%;text-align:right">
        <div class="thumb" style="background:var(--brand-soft);color:var(--brand-dark)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>
        </div>
        <div class="grow"><b>نزّل التطبيق</b><span>خليه أيقونة على شاشة موبايلك</span></div>
      </button>
      <div class="mini-row" id="installedRow" style="display:none">
        <div class="thumb" style="background:var(--brand-soft);color:var(--brand-dark)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>
        </div>
        <div class="grow"><b>التطبيق متثبت</b><span>افتحه من الأيقونة على شاشتك</span></div>
      </div>
      <button class="mini-row" id="adminLink" style="text-decoration:none;width:100%;text-align:right">
        <div class="thumb" style="background:#F1F5F3;color:var(--ink-2)">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 4v6c0 4.4-3.4 7.4-8 8-4.6-.6-8-3.6-8-8V7l8-4z"/></svg>
        </div>
        <div class="grow"><b>لوحة الإدارة</b><span>لصاحب السوق بكود الدخول</span></div>
      </button>

      <button class="btn btn-ghost" id="logoutBtn" style="margin-top:16px;color:var(--danger)">تسجيل الخروج</button>
      <div style="height:24px"></div>
    </div>
  `;

  paintInstall();
  document.getElementById('logoutBtn').onclick = () => {
    logout();
    toast('خرجت من الحساب');
    location.hash = '#/';
  };
  document.getElementById('adminLink').onclick = () => { location.hash = '#/admin'; };
  document.getElementById('editProfile').onclick = () => {
    openSheet(`
      <div class="sheet-handle"></div>
      <h3>تعديل بياناتي</h3>
      <div class="field"><label>الاسم</label><input class="input" id="pName" value="${esc(u.name)}"></div>
      <div class="field"><label>المحافظة</label>
        <select class="select" id="pCity"><option value="">—</option>
        ${GOVS.map(g => `<option value="${g}" ${u.city === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
      </div>
      <div class="sheet-actions">
        <button class="btn btn-ghost" onclick="closeSheet()">إلغاء</button>
        <button class="btn btn-primary" id="saveProfile">احفظ</button>
      </div>
    `);
    document.getElementById('saveProfile').onclick = async () => {
      try {
        const r = await rpc('pm_update_profile', {
          p_token: S.token,
          p_name: document.getElementById('pName').value.trim(),
          p_city: document.getElementById('pCity').value
        });
        if (!r.ok) throw new Error(r.error);
        setUser(r.user);
        closeSheet();
        toast('اتحفظ', 'ok');
        render();
      } catch (e) { toast(e.message || 'حصلت مشكلة', 'err'); }
    };
  };
};

/* ---------------- how to use ---------------- */
routes.how = async ({ view }) => {
  view.innerHTML = `
    <div class="page screen">
      <div class="page-head">
        <button class="back" onclick="history.length>1?history.back():location.hash='#/'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <div><h2>إزاي تستخدم السوق</h2><p>دقيقتين وتكون عارف كل حاجة</p></div>
      </div>

      <div class="note" style="margin-bottom:18px">
        <b>ليه السوق ده موجود؟</b> تجار البلاستيك بيدوروا على بعض على فيسبوك، والإعلان بيضيع بين البوستات ومحدش بيلاقي حاجة.
        هنا كل إعلان منظم بنوع البلاستيك والكمية والسعر والمحافظة، فتلاقي اللي محتاجه في ثانية وتكلم صاحبه على طول.
      </div>

      <div class="sec-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h18v13H3z"/><path d="M8 7V4h8v3"/></svg>
        لو عندك بضاعة وعايز تبيع
      </div>
      <div class="step"><div class="n">١</div><div><b>اعمل حساب باسمك ورقمك</b><p>دقيقة واحدة. الرقم ده هو حسابك، وهو اللي هيظهر في إعلاناتك.</p></div></div>
      <div class="step"><div class="n">٢</div><div><b>اضغط «أضف إعلان»</b><p>اختار نوع البلاستيك (PET، HDPE، PP...) واكتب الكمية بالطن والسعر. خمس خانات بس والباقي اختياري.</p></div></div>
      <div class="step"><div class="n">٣</div><div><b>حدد المحافظة والمنطقة</b><p>اللي بيدور بيفلتر بالمحافظة، فالمحافظة الغلط بتضيّع عليك نص الفرص.</p></div></div>
      <div class="step"><div class="n">٤</div><div><b>لو حبيت: وصف وصور</b><p>تحت «تفاصيل إضافية» تقدر تكتب النضافة والمصدر والتعبئة، وتحط صور. الإعلان اللي فيه صورة بياخد مكالمات أكتر.</p></div></div>
      <div class="step"><div class="n">٥</div><div><b>استقبل المكالمات والواتساب</b><p>اللي عايز البضاعة بيكلمك مباشرة على رقمك. مفيش وسيط ولا عمولة على البيع.</p></div></div>
      <div class="step"><div class="n">٦</div><div><b>لما تبيع علّم «اتباع»</b><p>من «إعلاناتي». كده الإعلان بيختفي من نتايج البحث وتفضل سمعتك نضيفة.</p></div></div>

      <div class="sec-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        لو بتدور على بضاعة
      </div>
      <div class="step"><div class="n">١</div><div><b>افتح الرئيسية وشوف أحدث الإعلانات</b><p>كل إعلان فيه النوع والكمية والسعر والمحافظة، من غير ما تفتح حاجة.</p></div></div>
      <div class="step"><div class="n">٢</div><div><b>استخدم الفلتر</b><p>اختار نوع البلاستيك والمحافظة، وحط سعر من وسعر لـ. النتايج بتتضيق على طول.</p></div></div>
      <div class="step"><div class="n">٣</div><div><b>افتح الإعلان وشوف التفاصيل</b><p>الوصف، الصور، الكمية، والإجمالي التقديري للكمية كلها بالسعر اللي كتبه صاحب البضاعة.</p></div></div>
      <div class="step"><div class="n">٤</div><div><b>اتصل أو ابعت واتساب</b><p>زرار واتساب بيفتح برسالة جاهزة فيها نوع البضاعة والكمية، فمبتضيعش وقت في التعريف.</p></div></div>
      <div class="step"><div class="n">٥</div><div><b>اتفق وعاين قبل الدفع</b><p>السوق بيعرض البضاعة والتواصل. المعاينة والوزن والدفع بينك وبين صاحب البضاعة.</p></div></div>

      <div class="sec-title">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l8 4v6c0 4.4-3.4 7.4-8 8-4.6-.6-8-3.6-8-8V7l8-4z"/><path d="M9 12l2 2 4-4"/></svg>
        نصائح بتفرق
      </div>
      <div class="step"><div class="n">!</div><div><b>السعر للطن دايماً</b><p>لو كتبت سعر الطن صح، الناس بتحسب الإجمالي بنفسها وبتحترم إعلانك.</p></div></div>
      <div class="step"><div class="n">!</div><div><b>حدّث إعلانك بدل ما تسيبه قديم</b><p>إعلان شهره قديم بيخلي الناس تفتكر إنك مش شغال. عدّل السعر أو علّم «اتباع».</p></div></div>
      <div class="step"><div class="n">!</div><div><b>ردّ بسرعة</b><p>اللي بيدور بيبعت لكذا حد. اللي بيرد الأول بياخد البيعة.</p></div></div>

      <a class="btn btn-primary" href="#/new" style="text-decoration:none;margin-top:18px">ابدأ وأضف إعلانك</a>
      <a class="btn btn-ghost" href="#/sub" style="text-decoration:none;margin-top:10px">شوف الاشتراك</a>
      <div style="height:26px"></div>
    </div>
  `;
};

/* ---------------- subscription ---------------- */
routes.sub = async ({ view }) => {
  await loadConfig();
  const u = S.user;
  const active = u && u.is_active && (!u.active_until || new Date(u.active_until) > new Date());
  const until = u && u.active_until ? new Date(u.active_until).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const vf = S.cfg.vodafone_cash || '—';
  const waPhone = S.cfg.whatsapp || S.cfg.vodafone_cash || '';
  const msg = `السلام عليكم، عايز أفعّل اشتراكي في سوق البلاستيك. الاسم: ${u ? u.name : ''} — الرقم: ${u ? u.phone : ''}`;

  view.innerHTML = `
    <div class="page screen">
      <div class="page-head">
        <button class="back" onclick="history.length>1?history.back():location.hash='#/'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <div><h2>الاشتراك</h2><p>اشتراك شهري بسيط، من غير عمولة على البيعة</p></div>
      </div>

      <div class="plan">
        <div class="tagline">اشتراك التاجر</div>
        <div class="price"><b>${esc(S.cfg.monthly_fee)}</b><span>جنيه / شهر</span></div>
        <ul>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg> إعلانات بلا حدود بنوع البلاستيك والكمية والسعر</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg> صور ووصف كامل لكل إعلان</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg> ظهور في نتايج البحث والفلتر على مستوى الجمهورية</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg> زرار اتصال وواتساب مباشر من غير وسيط</li>
          <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6L9 17l-5-5"/></svg> صفر عمولة على أي بيعة</li>
        </ul>
      </div>

      ${u ? `<div class="card-box" style="margin-bottom:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
          <div>
            <b style="font-size:14.5px">حالة حسابك</b>
            <div style="font-size:12px;color:var(--muted)">${esc(u.name)} · ${esc(u.phone)}</div>
          </div>
          <span class="status-pill ${active ? 'on' : 'off'}">${active ? 'مفعّل' : 'مش مفعّل'}</span>
        </div>
        ${active && until ? `<div style="font-size:12px;color:var(--muted);margin-top:8px">ساري لحد ${until}</div>` : ''}
      </div>` : ''}

      <div class="pay-box">
        <b style="font-size:15px">إزاي تدفع</b>
        <p style="font-size:13px;color:var(--muted);margin:6px 0 0">حوّل ${esc(S.cfg.monthly_fee)} جنيه على فودافون كاش، وبعدها ابعتلنا صورة التحويل على نفس الرقم.</p>
        <div class="pay-num">
          <span style="font-size:12px;font-weight:700;color:var(--brand-dark)">فودافون كاش</span>
          <b id="vfNum">${esc(vf)}</b>
          <button class="copy-btn" id="copyVf">نسخ</button>
        </div>
        <div class="pay-num" style="margin-top:8px">
          <span style="font-size:12px;font-weight:700;color:var(--brand-dark)">واتساب</span>
          <b id="waNum">${esc(waPhone)}</b>
          <button class="copy-btn" id="copyWa">نسخ</button>
        </div>
        <ol style="padding-inline-start:18px;margin:12px 0 0;font-size:13px;line-height:2;color:var(--ink-2)">
          <li>حوّل المبلغ من محفظتك على رقم <b>فودافون كاش</b> اللي فوق.</li>
          <li>ابعت صورة التحويل على رقم <b>الواتساب</b>، واكتب اسمك.</li>
          <li>بنفعّل حسابك في نفس اليوم، وبتبان لك «مفعّل» في صفحة حسابك.</li>
        </ol>
        ${u ? `<a class="btn btn-primary" style="margin-top:16px;text-decoration:none" href="${waLink(waPhone, msg)}" target="_blank" rel="noopener">ابعت التحويل على واتساب</a>`
          : `<a class="btn btn-primary" style="margin-top:16px;text-decoration:none" href="#/register">اعمل حساب الأول</a>`}
      </div>

      <div class="note" style="margin-top:14px">
        الدفع حاليًا فودافون كاش أو تحويل يدوي، والتفعيل بيتم من إدارة السوق. مفيش خصم أوتوماتيك من المحفظة.
      </div>
      <div style="height:26px"></div>
    </div>
  `;

  const copyWa = document.getElementById('copyWa');
  if (copyWa) {
    copyWa.onclick = async () => {
      try { await navigator.clipboard.writeText(waPhone); toast('اتنسخ الرقم', 'ok'); }
      catch (e) { toast('اختار الرقم وانسخه'); }
    };
  }
  const copyBtn = document.getElementById('copyVf');
  if (copyBtn) {
    copyBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(vf);
        toast('اتنسخ الرقم', 'ok');
      } catch (e) {
        const r = document.createRange();
        r.selectNodeContents(document.getElementById('vfNum'));
        const sel = window.getSelection();
        sel.removeAllRanges(); sel.addRange(r);
        toast('اختار الرقم وانسخه');
      }
    };
  }
};
