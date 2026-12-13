(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const head = document.getElementById('head');
  const onScroll = () => head.classList.toggle('is-stuck', window.scrollY > 30);
  onScroll(); addEventListener('scroll', onScroll, { passive: true });

  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal, .reveal-media').forEach((el) => io.observe(el));

  const vmain = document.querySelector('.vmain');
  if (vmain) {
    const v = vmain.querySelector('video'), btn = vmain.querySelector('.vmain__btn');
    const start = () => v.play().then(() => vmain.classList.add('is-playing')).catch(() => {});
    btn.addEventListener('click', start);
    v.addEventListener('click', () => { if (v.paused) start(); else { v.pause(); vmain.classList.remove('is-playing'); } });
    new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) v.play().then(() => vmain.classList.add('is-playing')).catch(() => {});
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.5 }).observe(vmain);
  }

  const lb = document.getElementById('lightbox'), body = lb.querySelector('.lightbox__body');
  const open = (node) => { body.innerHTML = ''; body.appendChild(node); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; };
  const close = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; body.innerHTML = ''; };
  lb.querySelector('.lightbox__close').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.querySelectorAll('.col img, .art img').forEach((img) => {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => { const big = new Image(); big.src = img.src.replace('-700.webp', '-1400.webp'); big.alt = img.alt; open(big); });
  });
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const v = document.createElement('video'); v.src = b.dataset.open; v.controls = true; v.autoplay = true; v.loop = true; v.muted = true; v.playsInline = true; open(v);
  }));
})();
