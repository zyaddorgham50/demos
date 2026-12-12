(function () {
  var WA = '201203460706';
  var MSG = {
    hero: 'السلام عليكم، عايز أحجز موعد في عيادات بانوراما كير — الشيخ زايد.',
    how: 'السلام عليكم، عايز أبدأ الحجز في عيادات بانوراما كير. إيه أقرب مواعيد متاحة؟',
    place: 'السلام عليكم، عايز أعرف مواعيد عيادات بانوراما كير النهاردة.'
  };

  // ---- WhatsApp links with prefilled message
  document.querySelectorAll('[data-wa]').forEach(function (el) {
    var kind = el.getAttribute('data-wa');
    var text = MSG[kind] || MSG.hero;
    if (kind === 'spec') {
      var spec = el.getAttribute('data-spec') || '';
      text = 'السلام عليكم، عايز أحجز في تخصص ' + spec + ' في عيادات بانوراما كير — الشيخ زايد.';
    }
    el.setAttribute('href', 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text));
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
  });

  // ---- header state
  var hdr = document.getElementById('hdr');
  var mbar = document.getElementById('mbar');
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (hdr) hdr.classList.toggle('stuck', y > 24);
    if (mbar) mbar.classList.toggle('show', y > 240);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---- reveal on scroll
  var items = [].slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 60 + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // ---- video lightbox
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  var caps = {
    '1': 'جولة في العيادة — الفيديو الكامل بيترفع من العيادة على الموقع.',
    '2': 'الأجهزة والتحاليل — الفيديو الكامل بيترفع من العيادة على الموقع.',
    '3': 'ركن الأطفال — الفيديو الكامل بيترفع من العيادة على الموقع.'
  };
  document.querySelectorAll('.vid-poster').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-vid');
      var img = btn.querySelector('img');
      lbImg.src = img.getAttribute('src');
      lbImg.alt = img.getAttribute('alt') || '';
      lbCap.textContent = caps[id] || '';
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
    });
  });
  function closeLb() { lb.hidden = true; document.body.style.overflow = ''; }
  if (lb) {
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-close')) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
  }
})();
