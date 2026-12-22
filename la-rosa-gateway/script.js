(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wa = (m) => `https://wa.me/${S.wa}?text=${encodeURIComponent(m)}`;

  const hdr = $('#hdr');
  addEventListener('scroll', () => hdr.classList.toggle('is-scrolled', scrollY > 16), { passive: true });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .08, rootMargin: '0px 0px -4% 0px' });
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
      list.innerHTML = `<p class="cartempty">القايمة فاضية — ضيف اللي عاجبك من المنيو.</p>`;
    } else {
      list.innerHTML = [...cart.entries()].map(([id, q]) => {
        const p = S.products.find((x) => x.id === id);
        return `<div class="citem"><img src="${p.img}" alt="">
          <div><strong>${p.name}</strong><small>${p.cat} × ${q}</small></div>
          <button data-rm="${id}" aria-label="حذف">✕</button></div>`;
      }).join('');
      $$('[data-rm]', list).forEach((b) => b.addEventListener('click', () => { cart.delete(b.dataset.rm); paintCart(); }));
    }
    const items = [...cart.entries()].map(([id, q]) => {
      const p = S.products.find((x) => x.id === id);
      return `• ${p.name}${q > 1 ? ' × ' + q : ''}`;
    }).join('\n');
    $('#sendcart').href = cart.size ? wa(
      `السلام عليكم، جاي من موقع La Rosa.\nعايز أستفسر عن:\n${items}\n\nالسعر والطلب؟`)
      : wa('السلام عليكم، عايز أستفسر عن المنيو والحجز في La Rosa.');
  }
  function addToCart(id) {
    cart.set(id, (cart.get(id) || 0) + 1);
    paintCart(); openCart(true);
  }

  /* menu */
  let filter = 'all';
  function render() {
    const grid = $('#grid');
    if (!grid) return;
    const items = S.products.filter((p) => filter === 'all' || p.cat === filter);
    grid.innerHTML = items.map((p) => `
      <article class="dish reveal">
        <div class="dish__top"><div><h3>${p.name}</h3><div class="dish__en">${p.en}</div></div></div>
        <p>${p.desc}</p>
        <div class="dish__foot">
          <span class="price">${p.price}<small>${p.priceNote}</small></span>
          <button class="add" data-add="${p.id}">
            <svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg> ضيف للقايمة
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

  /* today row in hours */
  const t = new Date().getDay();
  $$('#hours li').forEach((li) => { if (+li.dataset.d === t) li.classList.add('today'); });

  render(); paintCart(); watch();
})();
