/* ============================================================
   views: home, listing
   ============================================================ */

function listingCard(l) {
  const img = (l.images && l.images[0]) ? `<img src="${l.images[0]}" alt="${esc(l.material)}" loading="lazy">`
    : `<div class="lcard-ph">${esc(l.material)}</div>`;
  const sold = l.status === 'sold';
  return `
  <a class="lcard" href="#/l/${l.id}">
    <div class="lcard-img">
      ${img}
      <span class="badge ${sold ? 'sold' : ''}">${sold ? 'اتباع' : esc(l.kind)}</span>
      <span class="badge kind">${esc(l.material)}</span>
    </div>
    <div class="lcard-body">
      <div class="lcard-title"><b>${esc(l.kind)} ${esc(l.material)}</b><em>${num(l.quantity)} طن</em></div>
      <div class="lcard-price">${l.price ? num(l.price) + ' <small>ج / طن</small>' : '<span style="font-size:14px">السعر بالاتفاق</span>'}</div>
      <div class="lcard-meta">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
        ${esc(l.city)}${l.area ? ' · ' + esc(l.area) : ''}
        <span class="dot"></span>
        ${timeAgo(l.created_at)}
      </div>
    </div>
  </a>`;
}

function skeletonCards(n = 4) {
  return Array.from({ length: n }).map(() =>
    `<div class="skel"><div class="skel-i"></div><div class="skel-l"></div><div class="skel-l" style="width:55%"></div></div>`
  ).join('');
}

/* ---------------- home ---------------- */
routes.home = async ({ view }) => {
  view.innerHTML = `
    <section class="hero">
      <h1>كل إعلانات <span>البلاستيك</span></h1>
      <p class="hero-line">دي إعلانات كل التجار، دوس على أي إعلان تشوف تفاصيله وتكلم صاحبه.</p>
      <div id="installSlot"></div>
    </section>

    <div class="searchbar">
      <label class="search-field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="q" type="search" placeholder="اكتب نوع البلاستيك أو المنطقة" value="${esc(S.filters.q)}">
      </label>
      <button class="filter-btn" id="openFilters" aria-label="فلتر">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M7 12h10M10 17h4"/></svg>
        فلتر
        <span class="filter-dot ${hasFilters() ? 'on' : ''}" id="filterDot"></span>
      </button>
    </div>

    <div class="chips" id="matChips">
      <button class="chip ${!S.filters.material ? 'on' : ''}" data-mat="">كل الأنواع</button>
      ${MATERIALS.map(m => `<button class="chip ${S.filters.material === m ? 'on' : ''}" data-mat="${m}">${m}</button>`).join('')}
    </div>

    <div style="padding:0 16px 12px">
      <select class="select" id="citySel" aria-label="المحافظة">
        <option value="">كل المحافظات</option>
        ${GOVS.map(g => `<option value="${g}" ${S.filters.city === g ? 'selected' : ''}>${g}</option>`).join('')}
      </select>
    </div>

    <div class="list-head">
      <h2>أحدث الإعلانات</h2>
      <span class="count" id="count"></span>
    </div>
    <div class="cards" id="cards">${skeletonCards(4)}</div>
    <div class="foot">
      <a href="#/how">إزاي تستخدمه</a> · <a href="#/sub">الاشتراك</a>
    </div>
  `;

  document.getElementById('matChips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    S.filters.material = b.dataset.mat;
    document.querySelectorAll('#matChips .chip').forEach(c => c.classList.toggle('on', c.dataset.mat === S.filters.material));
    document.getElementById('filterDot').classList.toggle('on', hasFilters());
    loadListings();
  });

  document.getElementById('citySel').addEventListener('change', e => {
    S.filters.city = e.target.value;
    document.getElementById('filterDot').classList.toggle('on', hasFilters());
    loadListings();
  });

  let t;
  document.getElementById('q').addEventListener('input', e => {
    clearTimeout(t);
    t = setTimeout(() => { S.filters.q = e.target.value.trim(); loadListings(); }, 380);
  });

  document.getElementById('openFilters').addEventListener('click', openFilterSheet);
  document.getElementById('topSearch').onclick = () => {
    location.hash = '#/';
    setTimeout(() => { const q = document.getElementById('q'); if (q) { q.focus(); q.scrollIntoView({ block: 'center' }); } }, 60);
  };

  await loadListings();
};

function hasFilters() {
  const f = S.filters;
  return !!(f.kind || f.min || f.max);
}

async function loadListings() {
  const cards = document.getElementById('cards');
  const count = document.getElementById('count');
  if (!cards) return;
  cards.innerHTML = skeletonCards(3);
  const f = S.filters;
  try {
    const list = await rpc('pm_search', {
      p_material: f.material || null,
      p_city: f.city || null,
      p_kind: f.kind || null,
      p_min: f.min ? Number(f.min) : null,
      p_max: f.max ? Number(f.max) : null,
      p_q: f.q || null,
      p_limit: 60
    });
    S.listings = Array.isArray(list) ? list : [];
    if (count) count.textContent = S.listings.length ? `${num(S.listings.length)} إعلان` : '';
    if (!S.listings.length) {
      const filtered = f.material || f.city || f.q || f.kind || f.min || f.max;
      cards.innerHTML = `<div class="empty" style="grid-column:1/-1">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <b>${filtered ? 'مفيش إعلانات بالفلتر ده' : 'لسه مفيش إعلانات'}</b>
        <p>${filtered ? 'جرب تشيل الفلتر، أو اعرض بضاعتك إنت.' : 'اعرض بضاعتك إنت، وتبقى أول واحد في السوق.'}</p>
        <button class="btn btn-primary" style="max-width:220px;margin:0 auto" onclick="location.hash='#/new'">أضف إعلان</button>
      </div>`;
      return;
    }
    cards.innerHTML = S.listings.map(listingCard).join('');
  } catch (e) {
    cards.innerHTML = `<div class="empty" style="grid-column:1/-1"><b>مش قادر أجيب الإعلانات</b><p>${esc(e.message)}</p>
      <button class="btn btn-ghost" style="max-width:200px;margin:0 auto" onclick="loadListings()">حاول تاني</button></div>`;
  }
}

function openFilterSheet() {
  const f = S.filters;
  openSheet(`
    <div class="sheet-handle"></div>
    <h3>فلتر متقدم</h3>
    <div class="field">
      <label>البضاعة</label>
      <div class="seg" id="fKind">
        ${['', 'خرز', 'كسرة'].map(k => `<button class="${f.kind === k ? 'on' : ''}" data-v="${k}">${k || 'الكل'}</button>`).join('')}
      </div>
      <div class="hint">عشان تشوف الخرز بس أو الكسرة بس.</div>
    </div>
    <div class="row2">
      <div class="field">
        <label>السعر من</label>
        <input class="input" id="fMin" type="number" inputmode="numeric" placeholder="5000" value="${esc(f.min)}">
      </div>
      <div class="field">
        <label>السعر لـ</label>
        <input class="input" id="fMax" type="number" inputmode="numeric" placeholder="30000" value="${esc(f.max)}">
      </div>
    </div>
    <div class="hint" style="margin-bottom:4px">السعر بالطن بالجنيه. سيبها فاضية لو مش مهم.</div>
    <div class="sheet-actions">
      <button class="btn btn-ghost" id="fReset">مسح</button>
      <button class="btn btn-primary" id="fApply">اعرض النتائج</button>
    </div>
  `);

  let kind = f.kind;
  document.getElementById('fKind').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    kind = b.dataset.v;
    document.querySelectorAll('#fKind button').forEach(x => x.classList.toggle('on', x.dataset.v === kind));
  });
  document.getElementById('fReset').onclick = () => {
    S.filters = { kind: '', material: '', city: '', min: '', max: '', q: '' };
    closeSheet();
    render();
  };
  document.getElementById('fApply').onclick = () => {
    S.filters.kind = kind;
    S.filters.min = document.getElementById('fMin').value.trim();
    S.filters.max = document.getElementById('fMax').value.trim();
    closeSheet();
    render();
  };
}

/* ---------------- listing detail ---------------- */
routes.l = async ({ parts, view }) => {
  const id = parts[1];
  const r = await rpc('pm_listing', { p_id: id });
  if (!r || !r.ok) {
    view.innerHTML = `<div class="wrap"><div class="empty"><b>الإعلان مش موجود</b><p>يمكن صاحبه شاله.</p>
      <button class="btn btn-primary" style="max-width:220px;margin:0 auto" onclick="location.hash='#/'">رجوع للسوق</button></div></div>`;
    return;
  }
  const l = r.listing;
  const imgs = (l.images && l.images.length) ? l.images : [];
  const sold = l.status === 'sold';
  const msg = `السلام عليكم، شفت إعلانك على سوق البلاستيك: ${l.kind} ${l.material} ${num(l.quantity)} طن في ${l.city}. عايز أستفسر عن التفاصيل.`;
  const isMine = S.user && l.owner_id === S.user.id;

  view.innerHTML = `
    <div class="screen">
      <div class="gallery" id="gallery">
        ${imgs.length ? imgs.map(src => `<div class="slide"><img src="${src}" alt="${esc(l.material)}"></div>`).join('')
          : `<div class="slide"><div class="ph">${esc(l.material)}</div></div>`}
      </div>
      ${imgs.length > 1 ? `<div class="gdots" id="gdots">${imgs.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>` : ''}

      <div class="detail-body">
        <div class="d-price">${l.price ? `<b>${num(l.price)}</b><small>جنيه للطن</small>` : `<b style="font-size:22px">السعر بالاتفاق</b>`}</div>
        <div class="d-title">
          ${esc(l.kind)} ${esc(l.material)}
          <span class="tag ${sold ? 'sold' : ''}">${sold ? 'اتباع' : 'متاح'}</span>
        </div>

        <div class="specs">
          <div class="spec"><span>الكمية</span><b>${num(l.quantity)} طن</b></div>
          <div class="spec"><span>المحافظة</span><b>${esc(l.city)}</b></div>
          ${l.area ? `<div class="spec"><span>المنطقة</span><b>${esc(l.area)}</b></div>` : ''}
        </div>

        ${l.description ? `<div class="desc"><h4>تفاصيل البضاعة</h4><p>${esc(l.description)}</p></div>` : ''}

        <div class="seller">
          <div class="av">${esc((l.owner_name || '؟').slice(0, 1))}</div>
          <div style="flex:1">
            <b>${esc(l.owner_name)}</b>
            <span>على السوق من ${dateShort(l.owner_since || l.created_at)}</span>
          </div>
        </div>

        <div class="note" style="margin-bottom:90px">
          <b>قبل ما تحوّل فلوس:</b> اتفق وعاين البضاعة قبل الدفع. سوق البلاستيك بيعرض البضاعة والتواصل بس، ومش طرف في البيع.
        </div>
      </div>

      <div class="action-bar">
        ${isMine
          ? `<button class="btn btn-ghost" onclick="location.hash='#/edit/${l.id}'">تعديل إعلاني</button>
             <a class="btn btn-primary" href="#/mine" style="text-decoration:none">إعلاناتي</a>`
          : `<a class="btn btn-call" href="${telLink(l.contact_phone)}" style="text-decoration:none">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3h3l2 5-2.5 1.5a12 12 0 0 0 5 5L14 12l5 2v3a2 2 0 0 1-2.2 2A16 16 0 0 1 3 5.2 2 2 0 0 1 5 3z"/></svg>
               اتصل</a>
             <a class="btn btn-wa" href="${waLink(l.contact_phone, msg)}" target="_blank" rel="noopener" style="text-decoration:none">
               <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.1-1.3A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .1-1.7-.1a12 12 0 0 1-4-2.3 11 11 0 0 1-2.3-3.4c-.3-.8-.3-1.4 0-1.9.2-.4.5-.7.7-.9.2-.2.4-.2.6-.2h.4c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.4.5c-.1.1-.2.3-.1.5.4.8 1 1.5 1.7 2 .4.3.8.5 1.1.6.2.1.4 0 .5-.1l.6-.7c.2-.2.3-.2.5-.1l1.7.8c.2.1.4.2.4.3.1.2.1.5 0 1z"/></svg>
               واتساب</a>`}
      </div>
    </div>
  `;

  const g = document.getElementById('gallery');
  const dots = document.getElementById('gdots');
  if (g && dots) {
    g.addEventListener('scroll', () => {
      const i = Math.round(g.scrollLeft / g.clientWidth);
      dots.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === i));
    }, { passive: true });
  }
};
