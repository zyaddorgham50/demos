(function () {
  var d = document, hdr = d.getElementById('hdr'), burger = d.getElementById('burger');
  var onScroll = function () { hdr.classList.toggle('scrolled', window.scrollY > 30); };
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
  if (burger) {
    burger.addEventListener('click', function () { d.body.classList.toggle('open'); });
    d.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () { d.body.classList.remove('open'); });
    });
  }
  var items = d.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, dl = parseInt(el.getAttribute('data-d') || '0', 10);
        setTimeout(function () { el.classList.add('in'); }, dl);
        io.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else { items.forEach(function (el) { el.classList.add('in'); }); }
})();
