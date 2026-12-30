/* مستر محمد المحمدي */
(function () {
  var WA = 'https://wa.me/201062862736?text=';
  var NAME = 'مستر محمد المحمدي';

  var bg = document.getElementById('bg'), nv = document.getElementById('nv');
  if (bg && nv) {
    bg.addEventListener('click', function () {
      var open = nv.classList.toggle('open');
      bg.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    [].forEach.call(nv.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () { nv.classList.remove('open'); bg.setAttribute('aria-expanded', 'false'); });
    });
  }

  var hd = document.querySelector('.hd');
  function onScroll() { if (hd) hd.classList.toggle('on', window.pageYOffset > 20); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  var acc = document.getElementById('acc');
  if (acc) acc.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !acc.contains(b)) return;
    var item = b.parentElement, was = item.classList.contains('on');
    [].forEach.call(acc.querySelectorAll('.q'), function (q) {
      q.classList.remove('on'); q.querySelector('.a').style.maxHeight = null;
    });
    if (!was) { item.classList.add('on'); item.querySelector('.a').style.maxHeight = item.querySelector('.a').scrollHeight + 'px'; }
  });

  var toast = document.getElementById('toast'), tId;
  function say(t) {
    if (!toast) return;
    toast.textContent = t; toast.classList.add('on');
    clearTimeout(tId); tId = setTimeout(function () { toast.classList.remove('on'); }, 2200);
  }

  [].forEach.call(document.querySelectorAll('.ask'), function (b) {
    b.addEventListener('click', function () {
      var item = b.getAttribute('data-item') || 'الحصص';
      window.open(WA + encodeURIComponent('السلام عليكم، عايز أستفسر عن ' + item + ' مع ' + NAME + '.'), '_blank', 'noopener');
    });
  });

  var targets = document.querySelectorAll('.sc,.stp,.wl li,.g-grid img,blockquote,.ftxt,.fimg,.rail-in div');
  if ('IntersectionObserver' in window && targets.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    [].forEach.call(targets, function (t, i) {
      t.classList.add('rv'); t.style.transitionDelay = (i % 4) * 55 + 'ms'; io.observe(t);
    });
  }

  [].forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var el = document.querySelector(id); if (!el) return;
      e.preventDefault();
      window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 72, behavior: 'smooth' });
    });
  });
})();
