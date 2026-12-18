(function(){
  "use strict";
  var hdr = document.getElementById('hdr');
  var heroBg = document.querySelector('.hero-bg img');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function onScroll(){
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (hdr) hdr.classList.toggle('solid', y > 60);
    if (heroBg && !reduce && y < window.innerHeight * 1.2) {
      heroBg.style.transform = 'translate3d(0,' + (y * 0.16).toFixed(1) + 'px,0)';
    }
  }
  var ticking = false;
  window.addEventListener('scroll', function(){
    if (!ticking) { ticking = true; requestAnimationFrame(function(){ onScroll(); ticking = false; }); }
  }, {passive:true});
  onScroll();

  // reveal images on scroll
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function(es){
    es.forEach(function(e){ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, {threshold:0.12, rootMargin:'0px 0px -6% 0px'}) : null;
  var revealables = document.querySelectorAll('.story-img, .cat, .gal button, .place-img');
  if (io) { revealables.forEach(function(el){ io.observe(el); }); }
  else { revealables.forEach(function(el){ el.classList.add('in'); }); }

  // menu tabs
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  function selectTab(tab){
    tabs.forEach(function(t){
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    var wrapEl = tab.parentElement;
    var left = tab.offsetLeft - (wrapEl.clientWidth - tab.offsetWidth) / 2;
    if (wrapEl.scrollTo) wrapEl.scrollTo({left: left, behavior: reduce ? 'auto' : 'smooth'});
  }
  tabs.forEach(function(t){
    t.addEventListener('click', function(){ selectTab(t); });
    t.addEventListener('keydown', function(ev){
      var i = tabs.indexOf(t);
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
        ev.preventDefault();
        var next = tabs[(i + (ev.key === 'ArrowLeft' ? 1 : -1) + tabs.length) % tabs.length];
        next.focus(); selectTab(next);
      }
    });
  });

  // lightbox
  var lb = document.getElementById('lb'), lbImg = document.getElementById('lbImg'),
      lbCap = document.getElementById('lbCap'), items = [].slice.call(document.querySelectorAll('.gal button')),
      cur = 0;
  function show(i){
    cur = (i + items.length) % items.length;
    var b = items[cur];
    lbImg.src = b.getAttribute('data-src');
    lbImg.alt = b.getAttribute('data-cap') || '';
    lbCap.textContent = b.getAttribute('data-cap') || '';
  }
  function open(i){ show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function close(){ lb.classList.remove('open'); document.body.style.overflow = ''; }
  items.forEach(function(b, i){ b.addEventListener('click', function(){ open(i); }); });
  document.getElementById('lbPrev').addEventListener('click', function(){ show(cur + 1); });
  document.getElementById('lbNext').addEventListener('click', function(){ show(cur - 1); });
  document.getElementById('lbClose').addEventListener('click', close);
  lb.addEventListener('click', function(e){ if (e.target === lb) close(); });
  document.addEventListener('keydown', function(e){
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight') show(cur - 1);
    else if (e.key === 'ArrowLeft') show(cur + 1);
  });
  var sx = null;
  lb.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; }, {passive:true});
  lb.addEventListener('touchend', function(e){
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 45) show(cur + (dx > 0 ? 1 : -1));
    sx = null;
  }, {passive:true});

  // anchor offset for fixed header
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click', function(e){
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var top = el.getBoundingClientRect().top + window.pageYOffset - 64;
      window.scrollTo({top: top, behavior: reduce ? 'auto' : 'smooth'});
    });
  });
})();
