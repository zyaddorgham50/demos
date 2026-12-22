(function () {
  var root = document.documentElement;
  var THEME_KEY = 'saada-theme';
  var LANG_KEY = 'saada-lang';

  // theme
  try {
    var savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme) root.setAttribute('data-theme', savedTheme);
  } catch (e) {}
  var themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', next === 'dark' ? '#15100d' : '#fbf4e9');
    });
  }

  // language
  var langBtn = document.getElementById('langBtn');
  try {
    var savedLang = localStorage.getItem(LANG_KEY);
    if (savedLang) {
      root.setAttribute('data-lang', savedLang);
      root.setAttribute('lang', savedLang === 'en' ? 'en' : 'ar-EG');
      root.setAttribute('dir', savedLang === 'en' ? 'ltr' : 'rtl');
    }
  } catch (e) {}
  function syncLangBtn() {
    if (!langBtn) return;
    langBtn.textContent = root.getAttribute('data-lang') === 'en' ? 'ع' : 'EN';
  }
  syncLangBtn();
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-lang') === 'en' ? 'ar' : 'en';
      root.setAttribute('data-lang', next);
      root.setAttribute('lang', next === 'en' ? 'en' : 'ar-EG');
      root.setAttribute('dir', next === 'en' ? 'ltr' : 'rtl');
      try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
      syncLangBtn();
    });
  }

  // header shrink
  var hdr = document.getElementById('hdr');
  if (hdr) {
    var onScroll = function () {
      if (window.scrollY > 24) hdr.classList.add('small');
      else hdr.classList.remove('small');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var delay = Math.min(i * 70, 240);
          setTimeout(function () { el.classList.add('is-in'); }, delay);
          io.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  // gentle parallax on hero shots
  var art = document.querySelectorAll('.hero-shot img');
  if (art.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y > 900) return;
      art.forEach(function (img, i) {
        img.style.transform = 'translateY(' + (y * (i ? 0.035 : 0.06)) + 'px) scale(1.02)';
      });
    }, { passive: true });
  }
})();
