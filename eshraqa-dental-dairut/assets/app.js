(function () {
  var d = document;
  var hdr = d.getElementById('hdr');
  var burger = d.getElementById('burger');

  // header shrink
  var onScroll = function () {
    if (window.scrollY > 40) hdr.classList.add('scrolled');
    else hdr.classList.remove('scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // mobile menu
  if (burger) {
    burger.addEventListener('click', function () {
      d.body.classList.toggle('menu-open');
    });
    d.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () { d.body.classList.remove('menu-open'); });
    });
  }

  // reveal on scroll
  var reveal = function () {
    var items = d.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var delay = parseInt(el.getAttribute('data-d') || '0', 10);
        setTimeout(function () { el.classList.add('in'); }, delay);
        io.unobserve(el);
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  };
  reveal();

  // counters
  var counters = d.querySelectorAll('.count');
  var runCount = function (el) {
    var to = parseInt(el.getAttribute('data-to'), 10) || 0;
    var start = null, dur = 1400;
    var step = function (t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * eased);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { runCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  } else {
    counters.forEach(function (c) { c.textContent = c.getAttribute('data-to'); });
  }

  // lightbox
  var lb = d.getElementById('lightbox');
  var lbImg = lb ? lb.querySelector('img') : null;
  if (lb && lbImg) {
    d.querySelectorAll('.g-item').forEach(function (fig) {
      fig.addEventListener('click', function () {
        var img = fig.querySelector('img');
        lbImg.src = img.currentSrc || img.src;
        lbImg.alt = img.alt;
        lb.classList.add('on');
      });
    });
    var close = function () { lb.classList.remove('on'); };
    lb.addEventListener('click', close);
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  // gentle hero parallax
  var art = d.querySelector('.hero-art');
  var heroImg = d.querySelector('.hero-img img');
  if (art && heroImg && window.matchMedia('(min-width: 900px)').matches) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y < 900) {
        art.style.transform = 'translateY(' + (y * 0.05) + 'px)';
        heroImg.style.transform = 'scale(' + (1 + y / 9000) + ')';
      }
    }, { passive: true });
  }
})();
