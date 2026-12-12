(function () {
  'use strict';
  var hdr = document.getElementById('hdr');
  window.addEventListener('scroll', function () {
    hdr.classList.toggle('stuck', window.scrollY > 8);
  }, { passive: true });

  var burger = document.getElementById('burger');
  var drawer = document.getElementById('drawer');
  function close() {
    drawer.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  burger.addEventListener('click', function () {
    var open = drawer.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  });
  drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }
})();
