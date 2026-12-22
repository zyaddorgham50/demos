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
  }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));

  /* hover peek */
  const peek = $('#peekimg');
  $$('#biglist li').forEach((li) => {
    const swap = (src) => {
      if (!peek || !src) return;
      peek.classList.add('swap');
      setTimeout(() => { peek.src = src; peek.classList.remove('swap'); }, 140);
    };
    li.addEventListener('mouseenter', () => swap(li.dataset.img));
    li.addEventListener('focusin', () => swap(li.dataset.img));
    li.addEventListener('click', () => swap(li.dataset.img));
  });

  /* whatsapp */
  function bindWa() {
    $$('[data-wa]').forEach((a) => {
      const m = S.msgs[a.dataset.wa] || S.msgs.head;
      a.href = `https://wa.me/${S.wa}?text=${encodeURIComponent(T(m[0], m[1]))}`;
      a.target = '_blank';
      a.rel = 'noopener';
    });
  }
  bindWa();
})();
