/* ============================================================
   views: add / edit listing, my listings
   ============================================================ */

async function renderForm(view, existing) {
  const l = existing || {};
  S.draftImages = (l.images || []).slice();
  const isEdit = !!existing;

  view.innerHTML = `
    <div class="page screen">
      <div class="page-head">
        <button class="back" onclick="history.length>1?history.back():location.hash='#/'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <div>
          <h2>${isEdit ? 'تعديل الإعلان' : 'أضف بضاعتك'}</h2>
          <p>٥ خانات وبس، وتنشر</p>
        </div>
      </div>

      <form id="lform" autocomplete="off">
        <div class="field">
          <label>نوع البلاستيك</label>
          <div class="mat-grid" id="fMat">
            ${MATERIALS.map(m => `<button type="button" class="mat ${l.material === m ? 'on' : ''}" data-v="${m}">${m}</button>`).join('')}
          </div>
          <div class="hint">عشان اللي بيدور يلاقيك وهو بيفلتر بالنوع.</div>
        </div>

        <div class="row2">
          <div class="field">
            <label>الكمية (طن)</label>
            <input class="input" id="fQty" type="number" inputmode="decimal" min="0" step="0.5" placeholder="20" value="${l.quantity != null ? l.quantity : ''}">
            <div class="hint">يعرف على طول لو الكمية تكفيه.</div>
          </div>
          <div class="field">
            <label>السعر للطن</label>
            <input class="input" id="fPrice" type="number" inputmode="numeric" min="0" placeholder="24000" value="${l.price != null ? l.price : ''}">
            <div class="hint">بالجنيه. سيبه فاضي لو مش عايز تحدده.</div>
          </div>
        </div>

        <div class="field">
          <label>المحافظة</label>
          <select class="select" id="fCity">
            <option value="">اختار</option>
            ${GOVS.map(g => `<option value="${g}" ${l.city === g ? 'selected' : ''}>${g}</option>`).join('')}
          </select>
          <div class="hint">أغلب اللي بيدور بيفلتر بالمحافظة.</div>
        </div>

        <div class="field">
          <label>رقم التواصل</label>
          <input class="input" id="fPhone" type="tel" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(l.contact_phone || (S.user && S.user.phone) || '')}">
          <div class="hint">عليه هتوصلك المكالمات والواتساب.</div>
        </div>

        <button type="button" class="more-toggle" id="moreBtn">
          <span>تفاصيل إضافية (اختياري)</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
        </button>

        <div id="moreBox" hidden>
          <div class="field">
            <label>البضاعة خرز ولا كسرة؟</label>
            <div class="seg" id="fKind">
              <button type="button" data-v="خرز" class="${(l.kind || 'خرز') === 'خرز' ? 'on' : ''}">خرز</button>
              <button type="button" data-v="كسرة" class="${l.kind === 'كسرة' ? 'on' : ''}">كسرة</button>
            </div>
            <div class="hint">لو سبتها، بتنزل «خرز».</div>
          </div>

          <div class="field">
            <label>المنطقة / المركز</label>
            <input class="input" id="fArea" placeholder="مثال: أبنوب" value="${esc(l.area || '')}">
            <div class="hint">بتقرّب المسافة على اللي بيدور قريب منك.</div>
          </div>

          <div class="field">
            <label>وصف البضاعة</label>
            <textarea class="input" id="fDesc" placeholder="مثال: نضيف، مغسول ومجفف، معبأ في جامبو، جاهز للتحميل.">${esc(l.description || '')}</textarea>
            <div class="hint">النضافة والمصدر والتعبئة. الوصف الواضح بيجيب مكالمات جد.</div>
          </div>

          <div class="field">
            <label>صور (لحد ٣)</label>
            <div class="imgs-picker" id="imgs">
              <button type="button" class="img-add" id="addImg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
                صورة
              </button>
            </div>
            <input type="file" id="fileInput" accept="image/*" multiple hidden>
            <div class="hint">الإعلان اللي فيه صورة بياخد مكالمات أكتر.</div>
          </div>
        </div>

        <button class="btn btn-primary" type="submit" id="saveBtn" style="margin-top:14px">
          ${isEdit ? 'احفظ التعديل' : 'انشر الإعلان'}
        </button>
        <div style="height:26px"></div>
      </form>
    </div>
  `;

  let kind = l.kind || 'خرز';
  let material = l.material || '';
  document.getElementById('fKind').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    kind = b.dataset.v;
    document.querySelectorAll('#fKind button').forEach(x => x.classList.toggle('on', x.dataset.v === kind));
  });
  document.getElementById('fMat').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    material = b.dataset.v;
    document.querySelectorAll('#fMat button').forEach(x => x.classList.toggle('on', x.dataset.v === material));
  });

  const moreBox = document.getElementById('moreBox');
  const moreBtn = document.getElementById('moreBtn');
  if (isEdit || l.description || l.area || (l.images && l.images.length) || l.kind === 'كسرة') {
    moreBox.hidden = false;
    moreBtn.classList.add('open');
  }
  moreBtn.onclick = () => {
    moreBox.hidden = !moreBox.hidden;
    moreBtn.classList.toggle('open', !moreBox.hidden);
  };

  const imgsEl = document.getElementById('imgs');
  const fileInput = document.getElementById('fileInput');
  function paintImages() {
    imgsEl.querySelectorAll('.img-prev').forEach(n => n.remove());
    S.draftImages.forEach((src, i) => {
      const d = document.createElement('div');
      d.className = 'img-prev';
      d.innerHTML = `<img src="${src}" alt=""><button type="button" data-i="${i}" aria-label="شيل">×</button>`;
      imgsEl.appendChild(d);
    });
    document.getElementById('addImg').style.display = S.draftImages.length >= 3 ? 'none' : '';
  }
  imgsEl.addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    S.draftImages.splice(Number(b.dataset.i), 1);
    paintImages();
  });
  document.getElementById('addImg').onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const files = Array.from(fileInput.files || []).slice(0, 3 - S.draftImages.length);
    for (const f of files) {
      try { S.draftImages.push(await compressImage(f)); } catch (e) { toast('صورة مش مقروءة', 'err'); }
    }
    fileInput.value = '';
    paintImages();
  };
  paintImages();

  document.getElementById('lform').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = document.getElementById('saveBtn');
    const qty = parseFloat(document.getElementById('fQty').value);
    const priceRaw = document.getElementById('fPrice').value.trim();
    const city = document.getElementById('fCity').value;
    const phone = document.getElementById('fPhone').value.trim();

    if (!material) return toast('اختار نوع البلاستيك', 'err');
    if (!qty || qty <= 0) return toast('اكتب الكمية بالطن', 'err');
    if (!city) return toast('اختار المحافظة', 'err');
    if (phone.replace(/[^0-9]/g, '').length < 10) return toast('رقم التواصل مش مظبوط', 'err');

    btn.disabled = true;
    btn.textContent = 'بيتحفظ...';
    try {
      const payload = {
        p_kind: kind,
        p_material: material,
        p_quantity: qty,
        p_price: priceRaw === '' ? null : Number(priceRaw),
        p_city: city,
        p_area: document.getElementById('fArea').value.trim(),
        p_description: document.getElementById('fDesc').value.trim(),
        p_contact_phone: phone,
        p_images: S.draftImages
      };
      let r;
      if (isEdit) {
        r = await rpc('pm_update_listing', Object.assign({ p_token: S.token, p_id: l.id }, payload));
      } else {
        r = await rpc('pm_create_listing', Object.assign({ p_token: S.token }, payload));
      }
      if (!r || !r.ok) throw new Error((r && r.error) || 'مش قادر أحفظ');
      toast(isEdit ? 'تم حفظ التعديل' : 'إعلانك اتنشر', 'ok');
      S.draftImages = [];
      location.hash = isEdit ? '#/l/' + l.id : '#/l/' + r.id;
    } catch (err) {
      toast(err.message || 'حصلت مشكلة', 'err');
      btn.disabled = false;
      btn.textContent = isEdit ? 'احفظ التعديل' : 'انشر الإعلان';
    }
  });
}

function renderNeedActivation(view) {
  const vf = S.cfg.vodafone_cash || '—';
  const waPhone = S.cfg.whatsapp || S.cfg.vodafone_cash || '—';
  const fee = S.cfg.monthly_fee || '1000';
  const u = S.user || {};
  const msg = `السلام عليكم، عايز أفعّل حسابي في سوق البلاستيك عشان أقدر أنشر إعلان. الاسم: ${u.name || ''} — الرقم: ${u.phone || ''}`;
  view.innerHTML = `
    <div class="page screen">
      <div class="page-head">
        <button class="back" onclick="history.length>1?history.back():location.hash='#/'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
        </button>
        <div><h2>حسابك لسه مش مفعّل</h2><p>عشان تنشر إعلان، لازم اشتراكك يتفعّل الأول</p></div>
      </div>

      <div class="card-box" style="margin-bottom:12px">
        <p style="font-size:14px;line-height:1.95;margin:0">
          التصفح والاتصال بأي تاجر شغالين عادي من غير اشتراك.<br>
          إنما <b>نشر إعلان</b> محتاج اشتراك مفعّل — عشان السوق يفضل نضيف والناس تلاقي بضاعة حقيقية.
        </p>
      </div>

      <div class="pay-box">
        <b style="font-size:15px">إزاي تفعّل حسابك</b>
        <div class="pay-num">
          <span style="font-size:12px;font-weight:700;color:var(--brand-dark)">فودافون كاش</span>
          <b id="vfNum2">${esc(vf)}</b>
          <button class="copy-btn" id="copyVf2">نسخ</button>
        </div>
        <div class="pay-num" style="margin-top:8px">
          <span style="font-size:12px;font-weight:700;color:var(--brand-dark)">واتساب</span>
          <b id="waNum2">${esc(waPhone)}</b>
          <button class="copy-btn" id="copyWa2">نسخ</button>
        </div>
        <ol style="padding-inline-start:18px;margin:12px 0 0;font-size:13px;line-height:2;color:var(--ink-2)">
          <li>حوّل ${esc(fee)} جنيه على رقم <b>فودافون كاش</b> اللي فوق.</li>
          <li>ابعت صورة التحويل على رقم <b>الواتساب</b>، واكتب اسمك.</li>
          <li>بنفعّل حسابك في نفس اليوم، وبعدها تقدر تنشر إعلانك على طول.</li>
        </ol>
        <a class="btn btn-primary" style="margin-top:16px;text-decoration:none" href="${waLink(waPhone, msg)}" target="_blank" rel="noopener">ابعت التحويل على واتساب</a>
        <a class="btn btn-ghost" style="margin-top:10px;text-decoration:none" href="#/sub">تفاصيل الاشتراك</a>
      </div>
      <div style="height:26px"></div>
    </div>
  `;
  const cbw = document.getElementById('copyWa2');
  if (cbw) cbw.onclick = async () => {
    try { await navigator.clipboard.writeText(waPhone); toast('اتنسخ الرقم', 'ok'); }
    catch (e) { toast('اختار الرقم وانسخه'); }
  };
  const cb = document.getElementById('copyVf2');
  if (cb) cb.onclick = async () => {
    try {
      await navigator.clipboard.writeText(vf);
      toast('اتنسخ الرقم', 'ok');
    } catch (e) { toast('اختار الرقم وانسخه'); }
  };
}

routes.new = async ({ view }) => {
  if (!requireLogin('#/new')) return;
  if (!isActiveUser(S.user)) { renderNeedActivation(view); return; }
  await renderForm(view, null);
};

routes.edit = async ({ parts, view }) => {
  if (!requireLogin('#/edit/' + parts[1])) return;
  const r = await rpc('pm_listing', { p_id: parts[1] });
  if (!r || !r.ok) { toast('الإعلان مش موجود', 'err'); location.hash = '#/mine'; return; }
  if (r.listing.owner_id !== S.user.id) { toast('الإعلان ده مش بتاعك', 'err'); location.hash = '#/mine'; return; }
  await renderForm(view, r.listing);
};

/* ---------------- my listings ---------------- */
routes.mine = async ({ view }) => {
  if (!requireLogin('#/mine')) return;
  view.innerHTML = `
    <div class="page screen">
      <div class="page-head">
        <div>
          <h2>إعلاناتي</h2>
          <p>عدّل، علّم «اتباع»، أو شيل الإعلان</p>
        </div>
        <a href="#/new" class="btn btn-primary btn-sm" style="width:auto;padding:0 14px;margin-inline-start:auto;text-decoration:none">
          + جديد
        </a>
      </div>
      ${(S.cfg.enforce_subscription === '1' && !(S.user.is_active && (!S.user.active_until || new Date(S.user.active_until) > new Date())))
        ? `<div class="note" style="margin-bottom:12px">اشتراكك مش مفعّل، فإعلاناتك مش ظاهرة للتجار دلوقتي. <a href="#/sub" style="font-weight:800;color:var(--brand)">فعّل من هنا</a></div>` : ''}
      <div id="mineBody">
        <div class="skel" style="height:88px;margin-bottom:9px"></div>
        <div class="skel" style="height:88px"></div>
      </div>
      <div style="height:20px"></div>
    </div>
  `;
  await paintMine();
};

async function paintMine() {
  const body = document.getElementById('mineBody');
  if (!body) return;
  try {
    const r = await rpc('pm_my_listings', { p_token: S.token });
    const list = (r && r.listings) || [];
    if (!list.length) {
      body.innerHTML = `<div class="empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h10"/></svg>
        <b>لسه مفيش إعلانات</b>
        <p>اعرض أول بضاعة عندك، وتاجر من محافظة تانية يلاقيها.</p>
        <button class="btn btn-primary" style="max-width:220px;margin:0 auto" onclick="location.hash='#/new'">أضف إعلان</button>
      </div>`;
      return;
    }
    body.innerHTML = list.map(l => `
      <div class="mini-row">
        <div class="thumb">${l.images && l.images[0] ? `<img src="${l.images[0]}" alt="">` : esc(l.material)}</div>
        <div class="grow">
          <b>${esc(l.kind)} ${esc(l.material)} · ${num(l.quantity)} طن</b>
          <span>${esc(l.city)} · ${l.price ? num(l.price) + ' ج/طن' : 'بالاتفاق'} · ${timeAgo(l.created_at)}</span>
          <div class="row-btns">
            <a class="pill-btn" href="#/l/${l.id}" style="text-decoration:none">شوف</a>
            <a class="pill-btn" href="#/edit/${l.id}" style="text-decoration:none">تعديل</a>
            <button class="pill-btn ${l.status === 'sold' ? 'ok' : ''}" data-sold="${l.id}" data-status="${l.status}">
              ${l.status === 'sold' ? 'رجّعه متاح' : 'اتباع'}
            </button>
            <button class="pill-btn danger" data-del="${l.id}">حذف</button>
          </div>
        </div>
      </div>
    `).join('');

    body.querySelectorAll('[data-sold]').forEach(b => {
      b.onclick = async () => {
        const next = b.dataset.status === 'sold' ? 'available' : 'sold';
        b.disabled = true;
        try {
          const r = await rpc('pm_set_listing_status', { p_token: S.token, p_id: b.dataset.sold, p_status: next });
          if (!r.ok) throw new Error(r.error);
          toast(next === 'sold' ? 'اتعلّم إنه اتباع' : 'رجع متاح', 'ok');
          paintMine();
        } catch (e) { toast(e.message || 'حصلت مشكلة', 'err'); b.disabled = false; }
      };
    });
    body.querySelectorAll('[data-del]').forEach(b => {
      b.onclick = () => {
        openSheet(`
          <div class="sheet-handle"></div>
          <h3>تشيل الإعلان؟</h3>
          <p style="color:var(--muted);font-size:13.5px;margin-top:0">مش هيرجع تاني، وأي حد كان بيتواصل عليه مش هيلاقيه.</p>
          <div class="sheet-actions">
            <button class="btn btn-ghost" onclick="closeSheet()">لأ سيبو</button>
            <button class="btn btn-danger" id="confirmDel">أيوة، شيله</button>
          </div>
        `);
        document.getElementById('confirmDel').onclick = async () => {
          try {
            const r = await rpc('pm_delete_listing', { p_token: S.token, p_id: b.dataset.del });
            if (!r.ok) throw new Error(r.error);
            closeSheet();
            toast('الإعلان اتشال', 'ok');
            paintMine();
          } catch (e) { toast(e.message || 'حصلت مشكلة', 'err'); }
        };
      };
    });
  } catch (e) {
    body.innerHTML = `<div class="empty"><b>مش قادر أجيب إعلاناتك</b><p>${esc(e.message)}</p>
      <button class="btn btn-ghost" style="max-width:200px;margin:0 auto" onclick="paintMine()">حاول تاني</button></div>`;
  }
}
