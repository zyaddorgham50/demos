(function () {
  var WA = '201017170000'; // واتساب HR Restaurant

  var MSG = {
    order: 'السلام عليكم، عايز أطلب من HR Restaurant 🍽️\nالطلب: \nالعنوان: ',
    book: 'السلام عليكم، عايز أحجز ترابيزة في HR Restaurant\nاليوم: \nالساعة: \nعدد الأفراد: ',
    visit: 'السلام عليكم، عايز أعرف مكان HR Restaurant بالظبط'
  };

  function link(key) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(MSG[key] || MSG.order);
  }

  document.querySelectorAll('[data-wa]').forEach(function (el) {
    var href = el.getAttribute('href');
    if (el.tagName === 'A' && (!href || href.charAt(0) === '#')) {
      el.setAttribute('href', link(el.getAttribute('data-wa')));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
    }
  });

  var tabs = document.querySelectorAll('.tab');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', 'false'); });
      tab.setAttribute('aria-selected', 'true');
      document.querySelectorAll('.mpanel').forEach(function (p) { p.classList.remove('active'); });
      var panel = document.getElementById('panel-' + tab.getAttribute('data-tab'));
      if (panel) panel.classList.add('active');
    });
  });

  var rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  if (location.search.indexOf('capture=1') > -1) {
    document.documentElement.classList.add('capture');
  }
})();
