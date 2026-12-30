(function () {
  'use strict';
  var WA = '201284418159';
  var KEY = 'si_cart_v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var tEl = $('#toast'), tT;
  function toast(m) {
    if (!tEl) return;
    tEl.textContent = m; tEl.classList.add('on');
    clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 2100);
  }

  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];
  var cartEl = $('#cart'), ovl = $('#ovl'), badge = $('#cartN'), itemsEl = $('#cartItems'), count2 = $('#cartCount2');

  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function total() { return cart.reduce(function (n, i) { return n + i.qty; }, 0); }

  function render() {
    var n = total();
    if (badge) { badge.textContent = n; badge.classList.add('tick'); setTimeout(function () { badge.classList.remove('tick'); }, 300); }
    if (count2) count2.textContent = n;
    if (!itemsEl) return;
    if (!cart.length) {
      itemsEl.innerHTML = '<div class="cempty"><svg viewBox="0 0 24 24"><path d="M7 4h-2l-.7 2H2v2h1.6l2.2 8.4c.2.9 1 1.6 2 1.6h8.4c.9 0 1.7-.6 2-1.5L20.5 9H6.2L5.6 6.8h13V4H7z"/></svg>السلة فاضية — اختار الصنف والوزن.</div>';
      return;
    }
    itemsEl.innerHTML = cart.map(function (it) {
      return '<div class="cit" data-k="' + it.k + '"><div><div class="nm">' + it.name + '</div>' +
        '<div class="mt">' + it.w + '</div>' +
        '<div class="qty"><button data-q="-1" aria-label="أقل">−</button><span>' + it.qty + '</span><button data-q="1" aria-label="أكتر">+</button></div></div>' +
        '<button class="rm">مسح</button></div>';
    }).join('');
  }

  function openCart() {
    cartEl.classList.add('on'); cartEl.setAttribute('aria-hidden', 'false');
    ovl.classList.add('on'); document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    cartEl.classList.remove('on'); cartEl.setAttribute('aria-hidden', 'true');
    ovl.classList.remove('on'); document.body.style.overflow = '';
  }
  $('#cartOpen').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  ovl.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  itemsEl.addEventListener('click', function (e) {
    var row = e.target.closest('.cit'); if (!row) return;
    var k = row.getAttribute('data-k');
    var it = cart.filter(function (i) { return i.k === k; })[0]; if (!it) return;
    if (e.target.classList.contains('rm')) cart = cart.filter(function (i) { return i.k !== k; });
    else if (e.target.hasAttribute('data-q')) {
      it.qty += parseInt(e.target.getAttribute('data-q'), 10);
      if (it.qty < 1) it.qty = 1; if (it.qty > 20) it.qty = 20;
    } else return;
    save(); render();
  });

  $('#cartClear').addEventListener('click', function () {
    if (!cart.length) return;
    cart = []; save(); render(); toast('تم تفريغ الحجز');
  });

  $('#cartSend').addEventListener('click', function () {
    if (!cart.length) { toast('الحجز فاضي — ضيف خدمة الأول'); return; }
    var m = 'مساء الخير EL Sisi Salon،\nعايز أحجز:\n';
    var br = document.getElementById('cartBranch');
    if (br) m += 'الفرع: ' + br.value + '\n';
    cart.forEach(function (it, i) {
      m += (i + 1) + '. ' + it.name + ' — ' + it.w + '\n';
    });
    m += '\nمن فضلكم أكدوا لي الميعاد والسعر. شكرًا.';
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(m), '_blank', 'noopener');
  });

  /* weight chips */
  document.addEventListener('click', function (e) {
    var w = e.target.closest('.w');
    if (w) {
      var box = w.parentNode;
      $$('.w', box).forEach(function (x) { x.classList.remove('on'); });
      w.classList.add('on');
      return;
    }
    var b = e.target.closest('.add');
    if (!b) return;
    e.preventDefault();
    var card = b.closest('.pcard');
    var sel = card ? $('.w.on', card) : null;
    var wv = sel ? sel.getAttribute('data-w') : 'كيلو';
    var k = b.getAttribute('data-id') + '|' + wv;
    var found = cart.filter(function (i) { return i.k === k; })[0];
    if (found) found.qty = Math.min(found.qty + 1, 20);
    else cart.push({ k: k, name: b.getAttribute('data-name'), w: wv, qty: 1 });
    save(); render();
    toast('أضفنا للحجز: ' + b.getAttribute('data-name') + ' (' + wv + ')');
  });

  render();

  var hdr = $('#hdr');
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    hdr.classList.toggle('on', y > 40);
    var tt = $('#toTop'); if (tt) tt.classList.toggle('on', y > 600);
  }, { passive: true });

  var nav = $('#nav'), burger = $('#burger');
  burger.addEventListener('click', function () {
    var o = nav.classList.toggle('open');
    burger.classList.toggle('x', o);
    burger.setAttribute('aria-expanded', o ? 'true' : 'false');
    document.body.style.overflow = o ? 'hidden' : '';
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open'); burger.classList.remove('x');
      burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = '';
    }
  });
  $('#toTop').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add('in'); });

  var secs = ['cats', 'shop', 'services', 'delivery', 'reviews', 'faq', 'contact'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    var io3 = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        $$('#nav a').forEach(function (a) { a.classList.toggle('act', a.getAttribute('href') === '#' + x.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io3.observe(s); });
  }

  var fcat = 'all';
  function applyFilter() {
    $$('.pcard').forEach(function (c) {
      var cats = (c.getAttribute('data-cat') || '').split(' ');
      var ok = fcat === 'all' || cats.indexOf(fcat) > -1;
      c.classList.toggle('hide', !ok);
      if (ok) c.classList.add('in');
    });
  }
  $('#fcat').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    $$('#fcat .chip').forEach(function (x) { x.classList.remove('on'); });
    b.classList.add('on'); fcat = b.getAttribute('data-f'); applyFilter();
  });
  $$('.cat').forEach(function (a) {
    a.addEventListener('click', function () {
      var f = a.getAttribute('data-jump');
      if (!f) return;
      setTimeout(function () {
        var b = $$('#fcat .chip').filter(function (x) { return x.getAttribute('data-f') === f; })[0];
        if (b) b.click();
      }, 260);
    });
  });

  $$('.ah').forEach(function (h) {
    h.addEventListener('click', function () {
      var it = h.parentNode, panel = $('.ab', it), open = it.classList.contains('on');
      $$('.ait').forEach(function (o) {
        o.classList.remove('on');
        var p = $('.ab', o); if (p) p.style.maxHeight = '0px';
        var hh = $('.ah', o); if (hh) hh.setAttribute('aria-expanded', 'false');
      });
      if (!open) {
        it.classList.add('on'); panel.style.maxHeight = panel.scrollHeight + 30 + 'px';
        h.setAttribute('aria-expanded', 'true');
      }
    });
  });

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
})();
