(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => document.documentElement.dataset.lang;
  const T = (ar, en) => (lang() === 'ar' ? ar : en);
  const wa = (msg) => `https://wa.me/${S.wa}?text=${encodeURIComponent(msg)}`;

  /* language */
  const langBtn = $('#lang');
  langBtn?.addEventListener('click', () => {
    const next = lang() === 'ar' ? 'en' : 'ar';
    document.documentElement.dataset.lang = next;
    document.documentElement.lang = next === 'ar' ? 'ar-EG' : 'en';
    langBtn.textContent = next === 'ar' ? 'EN' : 'ع';
    render();
    paintCart();
  });

  /* header state */
  const hdr = $('#hdr');
  const onScroll = () => hdr.classList.toggle('is-scrolled', window.scrollY > 24);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* reveal */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  const watch = () => $$('.reveal:not(.in)').forEach((el) => io.observe(el));

  /* cart */
  const cart = new Map();
  const cartn = $('#cartn');
  const drawer = $('#drawer');
  const scrim = $('#scrim');
  const openCart = (on) => {
    drawer.classList.toggle('is-open', on);
    scrim.classList.toggle('is-on', on);
    drawer.setAttribute('aria-hidden', String(!on));
    document.body.style.overflow = on ? 'hidden' : '';
  };
  $('#cartbtn')?.addEventListener('click', () => openCart(true));
  $('#closecart')?.addEventListener('click', () => openCart(false));
  scrim?.addEventListener('click', () => openCart(false));

  function addToCart(id) {
    const p = S.products.find((x) => x.id === id);
    if (!p) return;
    cart.set(id, (cart.get(id) || 0) + 1);
    paintCart();
    openCart(true);
  }

  function paintCart() {
    const n = [...cart.values()].reduce((a, b) => a + b, 0);
    cartn.textContent = n;
    const list = $('#cartlist');
    if (!list) return;
    if (!cart.size) {
      list.innerHTML = `<p class="cartempty">${T('لسه فاضي — ضيف حاجة من اللي وصل.', 'Empty — add something from the shelf.')}</p>`;
    } else {
      list.innerHTML = [...cart.entries()].map(([id, q]) => {
        const p = S.products.find((x) => x.id === id);
        return `<div class="citem">
          <img src="${p.img}" alt="">
          <div><strong>${T(p.ar, p.en)}</strong><small>${T(p.meta_ar, p.meta_en)} × ${q}</small></div>
          <button data-rm="${id}" aria-label="حذف">✕</button></div>`;
      }).join('');
      $$('[data-rm]', list).forEach((b) => b.addEventListener('click', () => {
        cart.delete(b.dataset.rm); paintCart();
      }));
    }
    const items = [...cart.keys()].map((id) => {
      const p = S.products.find((x) => x.id === id);
      return `• ${T(p.ar, p.en)} (${T(p.meta_ar, p.meta_en)})`;
    }).join('\n');
    $('#sendcart').href = wa(
      T(`السلام عليكم، أنا جاي من موقع أفريقيا ستور طنطا.\nعايز أستفسر عن:\n${items}\n\nمحتاج أعرف المقاسات المتاحة والسعر.`,
        `Hello, I'm coming from the Africa Store Tanta website.\nI'd like to ask about:\n${items}\n\nPlease send available sizes and prices.`)
    );
  }

  /* products */
  let filter = 'all';
  let q = '';

  function render() {
    const grid = $('#grid');
    if (!grid) return;
    const items = S.products.filter((p) => {
      const okCat = filter === 'all' || p.cat === filter;
      const hay = (p.ar + ' ' + p.en + ' ' + p.cat).toLowerCase();
      return okCat && (!q || hay.includes(q));
    });
    grid.innerHTML = items.map((p) => `
      <article class="pcard reveal">
        <div class="pcard__img">
          <img src="${p.img}" alt="${T(p.ar, p.en)}" loading="lazy">
          <span class="pcard__tag">${p.cat}</span>
        </div>
        <div class="pcard__b">
          <h3 class="pcard__n">${T(p.ar, p.en)}</h3>
          <p class="pcard__m">${T(p.meta_ar, p.meta_en)}</p>
          <button class="pcard__add" data-add="${p.id}">
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            ${T('اسأل عن السعر', 'Ask price')}
          </button>
        </div>
      </article>`).join('');
    $('#empty').hidden = items.length > 0;
    $$('[data-add]', grid).forEach((b) => b.addEventListener('click', () => addToCart(b.dataset.add)));
    watch();
  }

  $$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
    $$('#chips .chip').forEach((x) => x.classList.toggle('is-on', x === c));
    filter = c.dataset.f;
    render();
  }));

  $('#q')?.addEventListener('input', (e) => {
    q = e.target.value.trim().toLowerCase();
    render();
  });

  $$('.cat[data-cat]').forEach((a) => a.addEventListener('click', () => {
    const target = a.dataset.cat;
    const chip = $$('#chips .chip').find((c) => c.dataset.f === target);
    if (chip) { chip.click(); }
  }));

  /* whatsapp links */
  const messages = {
    hero: () => T('السلام عليكم، أنا جاي من موقع أفريقيا ستور طنطا — عايز أعرف إيه اللي وصل جديد ومقاسات الأحذية.',
      'Hello, I found Africa Store Tanta online — what came in new, and what shoe sizes do you have?'),
    order: () => T('السلام عليكم، عايز أطلب حاجة من أفريقيا ستور.\nالمقاس: \nاللون: \nياريت تبعتلي الصور والسعر.',
      'Hello, I want to order from Africa Store.\nSize: \nColour: \nPlease send photos and price.'),
    visit: () => T('السلام عليكم، الفرع فاتح لحد امتى النهاردة؟', 'Hello, how late is the shop open today?'),
    fab: () => T('السلام عليكم، جاي من موقع أفريقيا ستور — محتاج مساعدة في الاختيار.',
      'Hello, I am on the Africa Store website — I need help choosing.'),
    foot: () => T('السلام عليكم، جاي من موقع أفريقيا ستور — عايز أعرف المتاح والمواعيد.',
      'Hello, I am on the Africa Store website — what is in stock and when are you open?')
  };
  $$('[data-wa]').forEach((a) => {
    const k = a.dataset.wa;
    a.href = wa((messages[k] || messages.hero)());
    a.target = '_blank';
    a.rel = 'noopener';
  });

  render();
  paintCart();
  watch();
})();
