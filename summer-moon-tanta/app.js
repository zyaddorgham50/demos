(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* nav state + progress */
  const nav = document.getElementById('nav');
  const bar = document.getElementById('progress');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-stuck', y > 30);
    const h = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* reveal on scroll */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal, .reveal-media').forEach((el) => io.observe(el));

  /* counters */
  const num = (el) => {
    const target = parseFloat(el.dataset.count || '0');
    const dec = parseInt(el.dataset.dec || '0', 10);
    if (reduce) { el.textContent = target.toFixed(dec); return; }
    const start = performance.now(), dur = 1500;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(dec);
    };
    requestAnimationFrame(tick);
  };
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { num(e.target); cio.unobserve(e.target); } });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => cio.observe(el));

  /* horizontal strip arrows + drag */
  const rail = document.getElementById('stripRail');
  if (rail) {
    const step = () => Math.min(rail.clientWidth * 0.8, 460);
    document.querySelectorAll('[data-strip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dir = btn.dataset.strip === 'next' ? -1 : 1;
        rail.scrollBy({ left: dir * step(), behavior: 'smooth' });
      });
    });
    let down = false, startX = 0, startLeft = 0;
    rail.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      down = true; startX = e.clientX; startLeft = rail.scrollLeft; rail.setPointerCapture(e.pointerId);
    });
    rail.addEventListener('pointermove', (e) => {
      if (!down) return;
      rail.scrollLeft = startLeft - (e.clientX - startX);
    });
    rail.addEventListener('pointerup', () => { down = false; });
  }

  /* parallax on media blocks */
  const pars = [...document.querySelectorAll('.dish__media')];
  if (pars.length && !reduce) {
    let ticking = false;
    const run = () => {
      pars.forEach((el) => {
        const r = el.getBoundingClientRect();
        const vh = window.innerHeight;
        if (r.bottom < -200 || r.top > vh + 200) return;
        const p = (r.top + r.height / 2 - vh / 2) / vh;
        el.style.transform = `translate3d(0,${(p * -26).toFixed(1)}px,0)`;
      });
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(run); }
    }, { passive: true });
    run();
  }

  /* inline reel */
  const mainVideo = document.querySelector('.video--main');
  if (mainVideo) {
    const v = mainVideo.querySelector('video');
    const play = mainVideo.querySelector('.video__play');
    const start = () => {
      v.play().then(() => mainVideo.classList.add('is-playing')).catch(() => {});
    };
    play.addEventListener('click', start);
    v.addEventListener('click', () => {
      if (v.paused) start(); else { v.pause(); mainVideo.classList.remove('is-playing'); }
    });
    const vio = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && mainVideo.classList.contains('is-playing') === false && v.dataset.auto === '1') {
          v.play().catch(() => {});
        }
        if (!e.isIntersecting && !v.paused) v.pause();
      });
    }, { threshold: 0.35 });
    vio.observe(mainVideo);
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { v.dataset.auto = '1'; v.play().then(() => mainVideo.classList.add('is-playing')).catch(() => {}); }
      });
    }, { threshold: 0.5 }).observe(mainVideo);
  }

  /* lightbox */
  const lb = document.getElementById('lightbox');
  const body = lb.querySelector('.lightbox__body');
  const openLb = (node) => {
    body.innerHTML = '';
    body.appendChild(node);
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };
  const closeLb = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    body.innerHTML = '';
  };
  lb.querySelector('.lightbox__close').addEventListener('click', closeLb);
  lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  document.querySelectorAll('.tile img').forEach((img) => {
    img.style.cursor = 'zoom-in';
    img.addEventListener('click', () => {
      const big = new Image();
      big.src = img.src.replace('-700.webp', '-1400.webp');
      big.alt = img.alt;
      openLb(big);
    });
  });
  document.querySelectorAll('[data-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = document.createElement('video');
      v.src = btn.dataset.open; v.controls = true; v.autoplay = true; v.loop = true; v.muted = true; v.playsInline = true;
      openLb(v);
    });
  });
})();
