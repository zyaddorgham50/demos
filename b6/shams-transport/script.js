/* شمس النهار للنقل والرحلات */
(function () {
  var WA = 'https://wa.me/201145899058?text=';
  var brg = document.getElementById('brg'), menu = document.getElementById('menu');
  if (brg && menu) {
    brg.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      brg.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        menu.style.cssText = 'display:flex;position:absolute;top:100%;inset-inline:0;flex-direction:column;gap:0;' +
          'background:#fffdfa;padding:12px 6vw;border-bottom:1px solid rgba(20,22,26,.13);box-shadow:0 18px 40px rgba(20,22,26,.12)';
        [].forEach.call(menu.children, function (a) { a.style.padding = '11px 0'; });
      } else { menu.removeAttribute('style'); }
    });
    [].forEach.call(menu.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('open'); brg.setAttribute('aria-expanded', 'false'); menu.removeAttribute('style');
      });
    });
  }
  var acc = document.getElementById('acc');
  if (acc) acc.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !acc.contains(b)) return;
    var item = b.parentElement, was = item.classList.contains('open');
    [].forEach.call(acc.querySelectorAll('.q'), function (q) { q.classList.remove('open'); });
    if (!was) item.classList.add('open');
  });
  var toast = document.getElementById('toast');
  [].forEach.call(document.querySelectorAll('.ask'), function (b) {
    b.addEventListener('click', function () {
      var item = b.getAttribute('data-item') || 'الأثاث';
      var msg = 'السلام عليكم، عايز أستفسر عن ' + item + ' من شمس النهار للنقل والرحلات.';
      window.open(WA + encodeURIComponent(msg), '_blank', 'noopener');
    });
  });
  var targets = document.querySelectorAll('.hd,.sec-row,.wood-grid figure,.wood-notes li,.flow-list li,.p-grid img,.r-grid blockquote,.about-txt,.about-art,.contact-in');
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
      window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 62, behavior: 'smooth' });
    });
  });
})();
