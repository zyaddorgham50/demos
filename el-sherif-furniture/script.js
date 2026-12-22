(() => {
  const S = window.SHOP;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => document.documentElement.dataset.lang;
  const T = (ar, en) => (lang() === 'ar' ? ar : en);

  const langBtn = $('#lang');
  langBtn?.addEventListener('click', () => {
    const next = lang() === 'ar' ? 'en' : 'ar';
    document.documentElement.dataset.lang = next;
    document.documentElement.lang = next === 'ar' ? 'ar-EG' : 'en';
    langBtn.textContent = next === 'ar' ? 'EN' : 'ع';
    render(); bindWa();
  });

  const hdr = $('#hdr');
  addEventListener('scroll', () => hdr.classList.toggle('is-scrolled', scrollY > 20), { passive: true });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
  const watch = () => $$('.reveal:not(.in)').forEach((el) => io.observe(el));

  let filter = 'all';
  function render() {
    const grid = $('#work-grid');
    if (!grid) return;
    const items = S.work.filter((w) => filter === 'all' || w.cat === filter);
    grid.innerHTML = items.map((w) => `
      <article class="wk reveal" data-img="${w.img}">
        <img src="${w.img}" alt="${T(w.ar, w.en)}" loading="lazy">
        <div class="wk__b">
          <h3>${T(w.ar, w.en)}</h3>
          <p>${T(w.meta_ar, w.meta_en)}</p>
          <a href="${`https://wa.me/${S.wa}?text=${encodeURIComponent(T('السلام عليكم، مهتم بـ ' + w.ar + ' — ممكن السعر والمقاسات؟', 'Hello, interested in ' + w.en + ' — price and sizes?'))}`}" target="_blank" rel="noopener">${T('اسأل عن السعر', 'Ask price')}</a>
        </div>
      </article>`).join('');
    watch();
  }

  $$('#chips .chip').forEach((c) => c.addEventListener('click', () => {
    $$('#chips .chip').forEach((x) => x.classList.toggle('is-on', x === c));
    filter = c.dataset.f;
    render();
  }));

  function bindWa() {
    $$('[data-wa]').forEach((a) => {
      const m = S.msgs[a.dataset.wa] || S.msgs.head;
      a.href = `https://wa.me/${S.wa}?text=${encodeURIComponent(T(m[0], m[1]))}`;
      a.target = '_blank'; a.rel = 'noopener';
    });
  }

  const lb = $('#lb'), lbimg = $('#lbimg');
  document.addEventListener('click', (e) => {
    const card = e.target.closest('.wk');
    if (!card) return;
    if (e.target.tagName === 'A') return;
    lbimg.src = card.dataset.img;
    lb.classList.add('is-on');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  });
  const close = () => { lb.classList.remove('is-on'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
  $('#lbx')?.addEventListener('click', close);
  lb?.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  render(); bindWa(); watch();
})();
