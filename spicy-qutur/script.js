(function () {
  var root = document.documentElement;
  var THEME_KEY = 'spicy-theme';
  var LANG_KEY = 'spicy-lang';

  try {
    var t = localStorage.getItem(THEME_KEY);
    if (t) root.setAttribute('data-theme', t);
  } catch (e) {}
  var themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', next === 'dark' ? '#100e0c' : '#fbf5ec');
    });
  }

  var langBtn = document.getElementById('langBtn');
  try {
    var l = localStorage.getItem(LANG_KEY);
    if (l) {
      root.setAttribute('data-lang', l);
      root.setAttribute('lang', l === 'en' ? 'en' : 'ar-EG');
      root.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl');
    }
  } catch (e) {}
  function syncLang() {
    if (langBtn) langBtn.textContent = root.getAttribute('data-lang') === 'en' ? 'ع' : 'EN';
  }
  syncLang();
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-lang') === 'en' ? 'ar' : 'en';
      root.setAttribute('data-lang', next);
      root.setAttribute('lang', next === 'en' ? 'en' : 'ar-EG');
      root.setAttribute('dir', next === 'en' ? 'ltr' : 'rtl');
      try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
      syncLang();
    });
  }

  var hdr = document.getElementById('hdr');
  if (hdr) {
    var onScroll = function () {
      if (window.scrollY > 20) hdr.classList.add('small');
      else hdr.classList.remove('small');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // menu tabs
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.menu-panel');
  function show(cat) {
    tabs.forEach(function (t) { t.classList.toggle('is-on', t.getAttribute('data-cat') === cat); });
    panels.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-panel') === cat); });
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { show(t.getAttribute('data-cat')); });
  });
  document.querySelectorAll('[data-cat-link]').forEach(function (a) {
    a.addEventListener('click', function () {
      var cat = a.getAttribute('data-cat-link');
      if (cat) setTimeout(function () { show(cat); }, 60);
    });
  });

  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          var el = entry.target;
          setTimeout(function () { el.classList.add('is-in'); }, Math.min(i * 65, 220));
          io.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }
})();
