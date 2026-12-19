/* واحة عدن — interactions */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- capture mode (screenshots) ---------- */
  const Q = new URLSearchParams(location.search);
  const SHOT = Q.get('shot') === '1';
  if (SHOT) {
    document.documentElement.classList.add('shot');
    const l0 = document.querySelector('.loader');
    if (l0) l0.remove();
    document.querySelectorAll('[data-rv]').forEach(e => e.classList.add('in'));
    document.querySelectorAll('.msection').forEach(e => e.classList.add('in'));
    document.querySelectorAll('[data-count]').forEach(e => {
      const v = parseFloat(e.dataset.count);
      e.textContent = e.dataset.dec ? v.toFixed(parseInt(e.dataset.dec, 10)) : Math.round(v).toLocaleString('ar-EG');
    });
    const nv = document.querySelector('.nav');
    if (nv) nv.classList.add('solid');
  }

  /* ---------- loader ---------- */
  window.addEventListener('load', () => {
    const l = $('.loader');
    if (!l) return;
    setTimeout(() => l.classList.add('done'), 1250);
  });
  setTimeout(() => { const l = $('.loader'); if (l) l.classList.add('done'); }, 3200);

  /* ---------- header ---------- */
  const nav = $('.nav');
  const prog = $('.progress i');
  let lastY = window.scrollY;
  function onScroll() {
    const y = window.scrollY;
    if (prog) {
      const h = document.documentElement.scrollHeight - innerHeight;
      prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    }
    if (nav && !SHOT) {
      nav.classList.toggle('solid', y > 60);
      if (y > lastY && y > 400) nav.classList.add('hide');
      else nav.classList.remove('hide');
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- mobile menu ---------- */
  const burger = $('.burger');
  const mm = $('.mobile-menu');
  if (burger && mm) {
    const open = () => { mm.classList.add('open'); document.body.style.overflow = 'hidden'; };
    const close = () => { mm.classList.remove('open'); document.body.style.overflow = ''; };
    burger.addEventListener('click', open);
    $('.mm-close', mm).addEventListener('click', close);
    $$('a', mm).forEach(a => a.addEventListener('click', close));
  }

  /* ---------- reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        if (e.target.dataset.count) countUp(e.target);
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
  $$('[data-rv]').forEach(el => io.observe(el));

  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const dur = 1400;
    const t0 = performance.now();
    const dec = el.dataset.dec ? parseInt(el.dataset.dec, 10) : 0;
    function tick(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = target * eased;
      el.textContent = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('ar-EG');
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* ---------- stagger menu items ---------- */
  $$('.msection').forEach(sec => {
    $$('.mitem', sec).forEach((it, i) => { it.style.animationDelay = Math.min(i * 22, 520) + 'ms'; });
  });

  /* ---------- platters rail ---------- */
  const rail = $('.rail');
  if (rail) {
    const prev = $('[data-rail="prev"]');
    const next = $('[data-rail="next"]');
    const step = () => Math.min(rail.clientWidth * 0.8, 560);
    const rtl = document.documentElement.dir === 'rtl';
    if (prev) prev.addEventListener('click', () => rail.scrollBy({ left: rtl ? step() : -step(), behavior: 'smooth' }));
    if (next) next.addEventListener('click', () => rail.scrollBy({ left: rtl ? -step() : step(), behavior: 'smooth' }));

    let down = false, startX = 0, startScroll = 0, moved = 0;
    rail.addEventListener('pointerdown', (e) => {
      down = true; moved = 0; startX = e.clientX; startScroll = rail.scrollLeft;
      rail.classList.add('dragging');
    });
    rail.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      moved = Math.abs(dx);
      rail.scrollLeft = startScroll - dx;
    });
    const up = () => { down = false; rail.classList.remove('dragging'); };
    rail.addEventListener('pointerup', up);
    rail.addEventListener('pointerleave', up);
    rail.addEventListener('click', (e) => { if (moved > 8) e.preventDefault(); }, true);
  }

  /* ---------- menu scrollspy ---------- */
  const railLinks = $$('.menu-rail a');
  const sections = $$('.msection');
  if (sections.length && railLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const id = e.target.id;
          railLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
        }
      });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });
    sections.forEach(s => spy.observe(s));
  }

  /* ---------- menu search ---------- */
  const search = $('#menuSearch');
  const empty = $('.menu-empty');
  if (search) {
    search.addEventListener('input', () => {
      const q = search.value.trim();
      let total = 0;
      sections.forEach(sec => {
        let hits = 0;
        $$('.mitem', sec).forEach(it => {
          const txt = it.dataset.k || it.textContent;
          const ok = !q || txt.includes(q);
          it.classList.toggle('hide', !ok);
          if (ok) hits++;
        });
        sec.classList.toggle('hide', hits === 0);
        total += hits;
      });
      if (empty) empty.classList.toggle('show', total === 0);
      const c = $('.menu-count');
      if (c) c.textContent = q ? total + ' صنف فيه «' + q + '»' : '١٥ قسم · ١٢٠ صنف';
    });
  }

  /* ---------- videos lightbox (photo reel) ---------- */
  const lb = $('#lb');
  if (lb) {
    const stage = $('.lb-stage', lb);
    const cap = $('.lb-cap b', lb);
    let timer = null;
    const close = () => {
      if (timer) { clearInterval(timer); timer = null; }
      lb.classList.remove('open');
      if (stage) stage.innerHTML = '<span class="lb-progress"><i></i></span>';
      document.body.style.overflow = '';
    };
    $$('.vcard').forEach(card => {
      card.addEventListener('click', () => {
        const srcs = (card.dataset.reel || '').split(',').filter(Boolean);
        if (!srcs.length || !stage) return;
        if (cap) cap.textContent = card.dataset.title || '';
        stage.innerHTML = '';
        const imgs = srcs.map(src => {
          const im = document.createElement('img');
          im.src = src; im.alt = '';
          stage.appendChild(im);
          return im;
        });
        const p = document.createElement('span');
        p.className = 'lb-progress'; p.innerHTML = '<i></i>';
        stage.appendChild(p);
        const pb = p.querySelector('i');
        lb.classList.add('open');
        document.body.style.overflow = 'hidden';
        let i = 0;
        const tick = () => {
          imgs.forEach((im, k) => im.classList.toggle('on', k === i));
          pb.style.transition = 'none'; pb.style.width = '0';
          requestAnimationFrame(() => { pb.style.transition = 'width 2.6s linear'; pb.style.width = '100%'; });
          i = (i + 1) % imgs.length;
        };
        tick();
        if (timer) clearInterval(timer);
        timer = setInterval(tick, 2800);
      });
    });
    $('.lb-close', lb).addEventListener('click', close);
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ---------- reserve form -> whatsapp ---------- */
  const form = $('#reserveForm');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const name = (d.get('name') || '').toString().trim();
      const phone = (d.get('phone') || '').toString().trim();
      const date = (d.get('date') || '').toString();
      const time = (d.get('time') || '').toString();
      const people = (d.get('people') || '').toString();
      const platter = (d.get('platter') || '').toString();
      const lines = [
        'السلام عليكم، عايز أحجز في واحة عدن',
        name ? 'الاسم: ' + name : '',
        phone ? 'رقم التواصل: ' + phone : '',
        date ? 'اليوم: ' + date : '',
        time ? 'الساعة: ' + time : '',
        people ? 'عدد الأفراد: ' + people : '',
        platter ? 'الصينية/الطلب: ' + platter : ''
      ].filter(Boolean);
      const url = 'https://wa.me/201120206612?text=' + encodeURIComponent(lines.join('\n'));
      window.open(url, '_blank', 'noopener');
    });
  }

  /* ---------- ticker duplicate ---------- */
  const track = $('.ticker-track');
  if (track && track.children.length) {
    track.innerHTML += track.innerHTML;
  }

  /* ---------- debug rects ---------- */
  if (Q.get('boxes')) {
    const st = document.createElement('style');
    st.textContent = '.msection-head{outline:2px solid red!important}.msection-head .n{outline:2px solid lime!important}.msection-head h3{outline:2px solid blue!important}.msection-head > span:last-child{outline:2px solid magenta!important}';
    document.head.appendChild(st);
  }
  if (Q.get('dbg')) {
    setTimeout(() => {
      const h = document.querySelector('.msection-head');
      const list = document.querySelector('.menu-list');
      const rail = document.querySelector('.menu-rail');
      const cs = h ? getComputedStyle(h) : null;
      document.title = 'DBGRECT head=' + JSON.stringify(h && h.getBoundingClientRect()) +
        ' list=' + JSON.stringify(list && list.getBoundingClientRect()) +
        ' rail=' + JSON.stringify(rail && rail.getBoundingClientRect()) +
        ' display=' + (cs && cs.display) + ' justify=' + (cs && cs.justifyContent) +
        ' nml=' + (h && getComputedStyle(h.querySelector('.n')).marginInlineStart);
    }, 500);
  }

  /* ---------- capture only-one-section ---------- */
  if (SHOT) {
    const only = Q.get('only');
    if (only) {
      document.querySelectorAll('main > section, footer, .ticker').forEach(el => {
        if (el.id !== only) el.style.display = 'none';
      });
      const yoff = parseInt(Q.get('yoff') || '0', 10);
      const el = document.getElementById(only);
      if (yoff && el) el.style.marginTop = (-yoff) + 'px';
    }
  }

  /* ---------- capture scroll ---------- */
  if (SHOT) {
    const sec = Q.get('sec');
    if (sec) {
      const el = document.getElementById(sec);
      if (el) {
        document.documentElement.style.scrollBehavior = 'auto';
        setTimeout(() => window.scrollTo(0, el.offsetTop - 70), 60);
      }
    }
  }

  /* ---------- year ---------- */
  const y = $('#yr');
  if (y) y.textContent = new Date().getFullYear();
})();
