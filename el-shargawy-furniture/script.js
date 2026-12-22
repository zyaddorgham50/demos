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
    bindWa();
  });

  const hdr = $('#hdr');
  addEventListener('scroll', () => hdr.classList.toggle('is-scrolled', scrollY > 20), { passive: true });

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.1, rootMargin: '0px 0px -5% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  function bindWa() {
    $$('[data-wa]').forEach((a) => {
      const m = S.msgs[a.dataset.wa] || S.msgs.head;
      a.href = `https://wa.me/${S.wa}?text=${encodeURIComponent(T(m[0], m[1]))}`;
      a.target = '_blank'; a.rel = 'noopener';
    });
  }
  bindWa();

  /* lightbox */
  const lb = $('#lb'), lbimg = $('#lbimg');
  $$('.g').forEach((f) => f.addEventListener('click', () => {
    const img = f.querySelector('img');
    if (!img) return;
    lbimg.src = img.src;
    lb.classList.add('is-on');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }));
  const close = () => { lb.classList.remove('is-on'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; };
  $('#lbx')?.addEventListener('click', close);
  lb?.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
})();
