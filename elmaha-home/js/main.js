(function () {
  var nav = document.getElementById('nav');
  var onScroll = function () {
    if (window.scrollY > 30) nav.classList.add('solid'); else nav.classList.remove('solid');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var modal = document.getElementById('modal');
  var title = document.getElementById('m-title');
  var cta = document.getElementById('m-cta');
  document.querySelectorAll('.vcard').forEach(function (c) {
    c.addEventListener('click', function () {
      var t = c.dataset.title || 'فيديو من المعرض';
      title.textContent = t;
      cta.href = 'https://wa.me/201005002795?text=' + encodeURIComponent('السلام عليكم، شفت ' + t + ' على موقعكم وعايز أستفسر');
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    });
  });
  function close() { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); }
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target.classList.contains('modal-x')) close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // drag-to-scroll rail
  var rail = document.getElementById('rail');
  if (rail) {
    var down = false, startX = 0, startL = 0;
    rail.addEventListener('pointerdown', function (e) { down = true; startX = e.clientX; startL = rail.scrollLeft; });
    rail.addEventListener('pointermove', function (e) {
      if (!down) return;
      rail.scrollLeft = startL - (e.clientX - startX);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      rail.addEventListener(ev, function () { down = false; });
    });
  }

  var targets = document.querySelectorAll('.sec-head, .row, .why-copy, .why-media, .vcard, .visit-copy, .map, .gal-head, .rail figure');
  targets.forEach(function (el) { el.classList.add('rv'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.1 });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('in'); });
  }
})();
