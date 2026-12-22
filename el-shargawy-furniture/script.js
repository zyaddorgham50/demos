(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => document.documentElement.dataset.lang;
  const T = (ar, en) => (lang() === 'ar' ? ar : en);
  const wa = (m) => `https://wa.me/${S.wa}?text=${encodeURIComponent(m)}`;
  const catAr = (c) => ({ bed: 'غرف نوم', sit: 'صالونات', dine: 'ركنات', unit: 'وحدات' })[c] || c;
  const catEn = (c) => ({ bed: 'Bedrooms', sit: 'Salons', dine: 'Corners', unit: 'Units' })[c] || c;

  const langBtn = $('#lang');
  langBtn?.addEventListener('click', () => {
    const next = lang() === 'ar' ? 'en' : 'ar';
    document.documentElement.dataset.lang = next;
    document.documentElement.lang = next === 'ar' ? 'ar-EG' : 'en';
    langBtn.textContent = next === 'ar' ? 'EN' : 'ع';
    render(); paintCart(); bindWa();
  });

  const hdr = $('#hdr');
  addEventListener('scroll', () => hdr.classList.toggle('is-scrolled', scrollY > 20), { passive: true });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
  const watch = () => $$('.reveal:not(.in)').forEach((el) => io.observe(el));

  /* cart */
  const cart = new Map();
  const drawer = $('#drawer'), scrim = $('#scrim');
  const openCart = (on) => {
    drawer.classList.toggle('is-open', on);
    scrim.classList.toggle('is-on', on);
    drawer.setAttribute('aria-hidden', String(!on));
    document.body.style.overflow = on ? 'hidden' : '';
  };
  $('#cartbtn')?.addEventListener('click', () => openCart(true));
  $('#closecart')?.addEventListener('click', () => openCart(false));
  scrim?.addEventListener('click', () => openCart(false));

  function paintCart() {
    const n = [...cart.values()].reduce((a, b) => a + b, 0);
    $('#cartn').textContent = n;
    const list = $('#cartlist');
    if (!cart.size) {
      list.innerHTML = `<p class="cartempty">${T('القايمة فاضية — ضيف قطعة من المعروض.', 'Empty — add a piece from the showroom.')}</p>`;
    } else {
      list.innerHTML = [...cart.entries()].map(([id, q]) => {
        const p = S.products.find((x) => x.id === id);
        return `<div class="citem"><img src="${p.img}" alt="">
          <div><strong>${T(p.ar, p.en)}</strong><small>${T(p.meta_ar, p.meta_en)} × ${q}</small></div>
          <button data-rm="${id}" aria-label="حذف">✕</button></div>`;
      }).join('');
      $$('[data-rm]', list).forEach((b) => b.addEventListener('click', () => { cart.delete(b.dataset.rm); paintCart(); }));
    }
    const items = [...cart.keys()].map((id) => {
      const p = S.products.find((x) => x.id === id);
      return `• ${T(p.ar, p.en)} (${T(p.meta_ar, p.meta_en)})`;
    }).join('\n');
    $('#sendcart').href = wa(T(
      `السلام عليكم، جاي من موقع الشرقاوي للأثاث.\nمهتم بالقطع دي:\n${items}\n\nمحتاج أعرف المقاسات والسعر.`,
      `Hello, I'm on the El Shargawy furniture website.\nInterested in:\n${items}\n\nSizes and prices please.`));
  }
  function addToCart(id) { cart.set(id, (cart.get(id) || 0) + 1); paintCart(); openCart(true); }

  let filter = 'all';
  function render() {
    const grid = $('#grid');
    if (!grid) return;
    const items = S.products.filter((p) => filter === 'all' || p.cat === filter);
    grid.innerHTML = items.map((p) => `
      <article class="pitem reveal">
        <div class="pitem__img"><img src="${p.img}" alt="${T(p.ar, p.en)}" loading="lazy">
          <span class="pitem__tag">${T(catAr(p.cat), catEn(p.cat))}</span></div>
        <div class="pitem__b">
          <h3 class="pitem__n">${T(p.ar, p.en)}</h3>
          <p class="pitem__m">${T(p.meta_ar, p.meta_en)}</p>
          <button class="pitem__add" data-add="${p.id}">
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            ${T('ضيف للقايمة', 'Add to list')}
          </button>
        </div>
      </article>`).join('');
    $('#empty').hidden = items.length > 0;
    $$('[data-add]', grid).forEach((b) => b.addEventListener('click', () => addToCart(b.dataset.add)));
    watch();
  }
  $$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
    $$('#chips .chip').forEach((x) => x.classList.toggle('is-on', x === c));
    filter = c.dataset.f; render();
  }));

  function bindWa() {
    $$('[data-wa]').forEach((a) => {
      const m = S.msgs[a.dataset.wa] || S.msgs.head;
      a.href = wa(T(m[0], m[1])); a.target = '_blank'; a.rel = 'noopener';
    });
  }

  /* lightbox */
  const lb = $('#lb'), lbimg = $('#lbimg');
  document.addEventListener('click', (e) => {
    const f = e.target.closest('.g');
    if (!f || e.target.tagName === 'A') return;
    const img = f.querySelector('img');
    if (!img) return;
    lbimg.src = img.src;
    lb.classList.add('is-on'); lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  });
  const close = () => { lb.classList.remove('is-on'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
  $('#lbx')?.addEventListener('click', close);
  lb?.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  render(); paintCart(); bindWa(); watch();
})();
