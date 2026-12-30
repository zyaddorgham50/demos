/* موبليات القاضي — interactions */
(function () {
  var WA = 'https://wa.me/201030901011?text=';

  /* mobile nav */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        nav.style.cssText = 'display:flex;position:absolute;top:100%;inset-inline:0;flex-direction:column;' +
          'gap:2px;background:#fffdf9;padding:14px 6vw;border-bottom:1px solid rgba(43,29,22,.14);' +
          'box-shadow:0 18px 40px rgba(43,29,22,.12)';
        [].forEach.call(nav.children, function (a) { a.style.padding = '10px 0'; });
      } else {
        nav.removeAttribute('style');
      }
    });
    [].forEach.call(nav.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        nav.removeAttribute('style');
      });
    });
  }

  /* faq accordion */
  var acc = document.getElementById('acc');
  if (acc) {
    acc.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn || !acc.contains(btn)) return;
      var item = btn.parentElement;
      var wasOpen = item.classList.contains('open');
      [].forEach.call(acc.querySelectorAll('.q'), function (q) { q.classList.remove('open'); });
      if (!wasOpen) item.classList.add('open');
    });
  }

  /* category ask buttons */
  var toast = document.getElementById('toast');
  function say(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(say._t);
    say._t = setTimeout(function () { toast.classList.remove('on'); }, 2200);
  }
  [].forEach.call(document.querySelectorAll('.ask'), function (b) {
    b.addEventListener('click', function () {
      var item = b.getAttribute('data-item') || 'الأثاث';
      var msg = 'السلام عليكم، عايز أستفسر عن ' + item + ' من موبليات القاضي.';
      window.open(WA + encodeURIComponent(msg), '_blank', 'noopener');
    });
  });

  /* reveal on scroll */
  var targets = document.querySelectorAll('.sec-head,.cat,.ccard,.step-list li,.rev-grid blockquote,.gal-grid img,.story-txt,.story-art,.choose-txt,.choose-art,.visit-txt,.visit-art');
  if ('IntersectionObserver' in window && targets.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    [].forEach.call(targets, function (t, i) {
      t.classList.add('rv');
      t.style.transitionDelay = (i % 4) * 60 + 'ms';
      io.observe(t);
    });
  }

  /* smooth anchors offset for sticky header */
  [].forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var top = el.getBoundingClientRect().top + window.pageYOffset - 66;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  });
})();
