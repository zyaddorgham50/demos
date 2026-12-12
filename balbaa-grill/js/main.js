(function () {
  var bar = document.getElementById('topbar');
  var onScroll = function () {
    if (window.scrollY > 40) bar.classList.add('is-solid'); else bar.classList.remove('is-solid');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // tabs
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var panels = [].slice.call(document.querySelectorAll('.panel'));
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.remove('is-on'); });
      panels.forEach(function (p) { p.classList.remove('is-on'); });
      t.classList.add('is-on');
      var p = document.querySelector('[data-panel="' + t.dataset.tab + '"]');
      if (p) p.classList.add('is-on');
    });
  });

  // lightbox
  var lb = document.getElementById('lightbox');
  var lbTitle = document.getElementById('lb-title');
  var lbCta = document.getElementById('lb-cta');
  document.querySelectorAll('.vid').forEach(function (v) {
    v.addEventListener('click', function () {
      lbTitle.textContent = v.dataset.title || 'فيديو من المحل';
      lbCta.href = 'https://wa.me/201500052281?text=' + encodeURIComponent('السلام عليكم، شفت فيديو ' + (v.dataset.title || '') + ' على موقعكم وعايز أستفسر');
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
    });
  });
  function closeLb() { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden', 'true'); }
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-close')) closeLb(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLb(); });

  // reveal
  var targets = document.querySelectorAll('.sec-head, .dish, .story-img, .story-txt, .step-list li, .vid, .place-info, .map, .menu-cta, .marquee');
  targets.forEach(function (el) { el.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('in'); });
  }
})();
