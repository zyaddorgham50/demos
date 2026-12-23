(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wa = (m) => `https://wa.me/${S.wa}?text=${encodeURIComponent(m)}`;
  const root = document.documentElement;

  /* ---------- theme ---------- */
  const KEY = 'theme-' + (S.slug || 'x');
  const apply = (t) => {
    root.dataset.theme = t;
    try { localStorage.setItem(KEY, t); } catch (e) {}
    const b = $('#theme');
    if (b) {
      b.setAttribute('aria-pressed', String(t === 'dark'));
      b.setAttribute('aria-label', t === 'dark' ? 'تبديل للوضع الفاتح' : 'تبديل للوضع الداكن');
      b.innerHTML = t === 'dark'
        ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>';
    }
  };
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  apply(saved || S.defaultTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  $('#theme')?.addEventListener('click', () => apply(root.dataset.theme === 'dark' ? 'light' : 'dark'));

  /* ---------- header ---------- */
  const hdr = $('#hdr');
  addEventListener('scroll', () => hdr?.classList.toggle('is-scrolled', scrollY > 16), { passive: true });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .08, rootMargin: '0px 0px -4% 0px' });
  const watch = () => $$('.reveal:not(.in)').forEach((el) => io.observe(el));

  /* ---------- cart ---------- */
  const cart = new Map();
  const drawer = $('#drawer'), scrim = $('#scrim');
  const openCart = (on) => {
    const tt = document.getElementById('toast');
    if (on && tt) { tt.style.opacity = '0'; }
    drawer?.classList.toggle('is-open', on);
    scrim?.classList.toggle('is-on', on);
    drawer?.setAttribute('aria-hidden', String(!on));
    document.body.style.overflow = on ? 'hidden' : '';
  };
  $('#cartbtn')?.addEventListener('click', () => openCart(true));
  $('#closecart')?.addEventListener('click', () => openCart(false));
  scrim?.addEventListener('click', () => openCart(false));

  function paintCart() {
    const n = [...cart.values()].reduce((a, b) => a + b, 0);
    const cn = $('#cartn'); if (cn) cn.textContent = n;
    const list = $('#cartlist');
    if (!list) return;
    if (!cart.size) {
      list.innerHTML = `<p class="cartempty">${S.emptyCart || 'القايمة فاضية — ضيف اللي عاجبك.'}</p>`;
    } else {
      list.innerHTML = [...cart.entries()].map(([id, q]) => {
        const p = S.products.find((x) => x.id === id);
        return `<div class="citem"><img src="${p.img}" alt="">
          <div><strong>${p.name}</strong><small>${p.cat}</small>
            <div class="qty" style="display:inline-flex;align-items:center;gap:8px;margin-top:6px">
              <button data-dec="${id}" aria-label="تقليل" style="width:26px;height:26px;border:1px solid var(--line);background:transparent;color:inherit;border-radius:7px;font-size:15px;line-height:1;cursor:pointer">−</button>
              <b style="min-width:16px;text-align:center;font-size:13px">${q}</b>
              <button data-inc="${id}" aria-label="زيادة" style="width:26px;height:26px;border:1px solid var(--line);background:transparent;color:inherit;border-radius:7px;font-size:15px;line-height:1;cursor:pointer">+</button>
            </div>
          </div>
          <button data-rm="${id}" aria-label="حذف" style="font-size:13px">✕</button></div>`;
      }).join('');
      $$('[data-inc]', list).forEach((b) => b.addEventListener('click', () => { const id=b.dataset.inc; cart.set(id,(cart.get(id)||0)+1); paintCart(); }));
      $$('[data-dec]', list).forEach((b) => b.addEventListener('click', () => { const id=b.dataset.dec; const q=(cart.get(id)||0)-1; if(q<=0) cart.delete(id); else cart.set(id,q); paintCart(); }));
      $$('[data-rm]', list).forEach((b) => b.addEventListener('click', () => { cart.delete(b.dataset.rm); paintCart(); }));
    }
    const items = [...cart.entries()].map(([id, q]) => {
      const p = S.products.find((x) => x.id === id);
      return `• ${p.name}${q > 1 ? ' × ' + q : ''}`;
    }).join('\n');
    const send = $('#sendcart');
    if (send) send.href = cart.size ? wa(`${S.cartIntro || 'السلام عليكم، جاي من الموقع. عايز أستفسر عن:'}\n${items}\n\n${S.cartOutro || 'السعر والطلب؟'}`) : wa(S.msgs.head);
  }
  const toast = (msg) => {
    let t = document.getElementById('toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'toast';
      t.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%) translateY(12px);bottom:84px;z-index:120;background:#14201c;color:#fff;padding:11px 18px;border-radius:99px;font:700 13.5px/1.2 Cairo,sans-serif;box-shadow:0 12px 26px -14px rgba(0,0,0,.6);opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;display:flex;align-items:center;gap:7px';
      document.body.appendChild(t);
    }
    t.innerHTML = '✓ ' + msg;
    requestAnimationFrame(() => { t.style.opacity = '1'; t.style.transform = 'translateX(-50%) translateY(0)'; });
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(-50%) translateY(12px)'; }, 1600);
  };
  const addToCart = (id) => {
    cart.set(id, (cart.get(id) || 0) + 1);
    paintCart();
    toast(S.addedMsg || 'تمت الإضافة للقايمة');
  };

  /* ---------- products ---------- */
  let filter = 'all';
  function render() {
    const grid = $('#grid');
    if (!grid) return;
    const items = S.products.filter((p) => filter === 'all' || p.cat === filter);
    grid.innerHTML = items.map((p) => `
      <article class="dish reveal">
        ${p.pic === false ? '' : `<div class="dish__pic"><img src="${p.img}" alt="${p.name}" loading="lazy"></div>`}
        <div class="dish__top"><div><h3>${p.name}</h3><div class="dish__en">${p.en}</div></div></div>
        <p>${p.desc}</p>
        <div class="dish__foot">
          <span class="price">${p.price}<small>${p.priceNote}</small></span>
          <button class="add" data-add="${p.id}">
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg> ضيف
          </button>
        </div>
      </article>`).join('');
    $$('[data-add]', grid).forEach((b) => b.addEventListener('click', () => addToCart(b.dataset.add)));
    watch();
  }
  $$('#chips .mchip').forEach((c) => c.addEventListener('click', () => {
    $$('#chips .mchip').forEach((x) => x.classList.toggle('is-on', x === c));
    filter = c.dataset.f; render();
  }));

  $$('[data-wa]').forEach((a) => {
    a.href = wa(S.msgs[a.dataset.wa] || S.msgs.head);
    a.target = '_blank'; a.rel = 'noopener';
  });

  const t = new Date().getDay();
  $$('#hours li').forEach((li) => { if (+li.dataset.d === t) li.classList.add('today'); });

  render(); paintCart(); watch();
})();
