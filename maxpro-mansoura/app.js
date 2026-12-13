(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = document.getElementById('topbar');
  const onScroll = () => bar.classList.toggle('is-stuck', window.scrollY > 24);
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  const burger = document.getElementById('burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  document.querySelectorAll('.menu a').forEach((a) => a.addEventListener('click', () => {
    document.body.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
  }));

  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  const cio = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, target = parseFloat(el.dataset.count || '0'), dec = parseInt(el.dataset.dec || '0', 10);
      cio.unobserve(el);
      if (reduce) { el.textContent = target.toFixed(dec); return; }
      const t0 = performance.now(), dur = 1400;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

  /* horizontal parallax on branch media */
  if (!reduce) {
    const media = [...document.querySelectorAll('.branch__media img')];
    let raf = false;
    const run = () => {
      media.forEach((img) => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        img.style.transform = `translate3d(0,${(p * 22).toFixed(1)}px,0) scale(1.06)`;
      });
      raf = false;
    };
    addEventListener('scroll', () => { if (!raf) { raf = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  const player = document.querySelector('.player');
  if (player) {
    const v = player.querySelector('video'), btn = player.querySelector('.player__btn');
    const start = () => v.play().then(() => player.classList.add('is-playing')).catch(() => {});
    btn.addEventListener('click', start);
    v.addEventListener('click', () => { if (v.paused) start(); else { v.pause(); player.classList.remove('is-playing'); } });
    new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (e.isIntersecting) { v.play().then(() => player.classList.add('is-playing')).catch(() => {}); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.5 }).observe(player);
  }

  const lb = document.getElementById('lightbox'), body = lb.querySelector('.lightbox__body');
  const open = (node) => { body.innerHTML = ''; body.appendChild(node); lb.classList.add('is-open'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; };
  const close = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; body.innerHTML = ''; };
  lb.querySelector('.lightbox__close').addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  document.querySelectorAll('.cell img').forEach((img) => {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => { const big = new Image(); big.src = img.src.replace('-700.webp', '-1400.webp'); big.alt = img.alt; open(big); });
  });
  document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
    const v = document.createElement('video'); v.src = b.dataset.open; v.controls = true; v.autoplay = true; v.loop = true; v.muted = true; v.playsInline = true; open(v);
  }));
})();
