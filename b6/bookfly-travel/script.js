(function () {
  'use strict';

  var WA = '201063888114';
  var KEY = 'bf_cart_v1';
  var FKEY = 'bf_fav_v1';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---------------- toast ---------------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ---------------- cart ---------------- */
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }
  if (!Array.isArray(cart)) cart = [];

  var cartEl = $('#cart'), ovl = $('#ovl'), badge = $('#cartN');
  var itemsEl = $('#cartItems'), count2 = $('#cartCount2');

  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }

  function totalQty() { return cart.reduce(function (n, i) { return n + i.qty; }, 0); }

  function render() {
    var n = totalQty();
    if (badge) {
      badge.textContent = n;
      badge.classList.add('tick');
      setTimeout(function () { badge.classList.remove('tick'); }, 300);
    }
    if (count2) count2.textContent = n;
    if (!itemsEl) return;
    if (!cart.length) {
      itemsEl.innerHTML = '<div class="cempty">' +
        '<svg viewBox="0 0 24 24"><path d="M7 4h-2l-.7 2H2v2h1.6l2.2 8.4c.2.9 1 1.6 2 1.6h8.4c.9 0 1.7-.6 2-1.5L20.5 9H6.2L5.6 6.8h13V4H7z"/></svg>' +
        'السلة فاضية — ضيف الوجهة أو الخدمة اللي تفكر فيها وابعت الطلب مرة واحدة.</div>';
      return;
    }
    itemsEl.innerHTML = cart.map(function (it) {
      return '<div class="cit" data-id="' + it.id + '">' +
        '<div><div class="nm">' + it.name + '</div>' +
        '<div class="mt">' + (it.meta || '') + '</div>' +
        '<div class="qty"><button data-q="-1" aria-label="أقل">−</button>' +
        '<span>' + it.qty + '</span>' +
        '<button data-q="1" aria-label="أكتر">+</button></div></div>' +
        '<button class="rm">مسح</button></div>';
    }).join('');
  }

  function add(id, name, meta) {
    var found = cart.filter(function (i) { return i.id === id; })[0];
    if (found) { found.qty += 1; } else { cart.push({ id: id, name: name, meta: meta || '', qty: 1 }); }
    save(); render();
    toast('تمت الإضافة للسلة: ' + name);
  }

  function openCart() {
    if (!cartEl) return;
    cartEl.classList.add('on');
    cartEl.setAttribute('aria-hidden', 'false');
    if (ovl) ovl.classList.add('on');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    if (!cartEl) return;
    cartEl.classList.remove('on');
    cartEl.setAttribute('aria-hidden', 'true');
    if (ovl) ovl.classList.remove('on');
    document.body.style.overflow = '';
  }

  var openBtn = $('#cartOpen');
  if (openBtn) openBtn.addEventListener('click', openCart);
  var closeBtn = $('#cartClose');
  if (closeBtn) closeBtn.addEventListener('click', closeCart);
  if (ovl) ovl.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  if (itemsEl) {
    itemsEl.addEventListener('click', function (e) {
      var row = e.target.closest('.cit');
      if (!row) return;
      var id = row.getAttribute('data-id');
      var it = cart.filter(function (i) { return i.id === id; })[0];
      if (!it) return;
      if (e.target.classList.contains('rm')) {
        cart = cart.filter(function (i) { return i.id !== id; });
      } else if (e.target.hasAttribute('data-q')) {
        it.qty += parseInt(e.target.getAttribute('data-q'), 10);
        if (it.qty < 1) it.qty = 1;
        if (it.qty > 30) it.qty = 30;
      } else { return; }
      save(); render();
    });
  }

  var clearBtn = $('#cartClear');
  if (clearBtn) clearBtn.addEventListener('click', function () {
    if (!cart.length) return;
    cart = []; save(); render(); toast('تم تفريغ السلة');
  });

  function waLink(lines) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines);
  }

  var sendBtn = $('#cartSend');
  if (sendBtn) sendBtn.addEventListener('click', function () {
    if (!cart.length) { toast('السلة فاضية — ضيف طلبك الأول'); return; }
    var msg = 'مساء الخير Book & Fly،\nعايز أعرف تفاصيل وتكلفة الطلبات دي:\n';
    cart.forEach(function (it, i) {
      msg += (i + 1) + '. ' + it.name + (it.meta ? ' — ' + it.meta : '') + ' — عدد الأفراد: ' + it.qty + '\n';
    });
    msg += '\nمن فضلكم ابعتوا التفاصيل والمواعيد المتاحة.';
    window.open(waLink(msg), '_blank', 'noopener');
  });

  /* ---------------- add buttons ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.add');
    if (!b) return;
    e.preventDefault();
    add(b.getAttribute('data-id'), b.getAttribute('data-name'), b.getAttribute('data-meta'));
  });

  render();

  /* ---------------- header ---------------- */
  var hdr = $('#hdr');
  var nav = $('#nav'), burger = $('#burger');
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (hdr) hdr.classList.toggle('on', y > 60);
    var tt = $('#toTop');
    if (tt) tt.classList.toggle('on', y > 700);
    var bg = $('#heroBg');
    if (bg && y < window.innerHeight) bg.style.transform = 'translateY(' + (y * 0.18) + 'px)';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (burger) burger.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    burger.classList.toggle('x', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
  });
  if (nav) nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      nav.classList.remove('open');
      if (burger) { burger.classList.remove('x'); burger.setAttribute('aria-expanded', 'false'); }
      document.body.style.overflow = '';
    }
  });

  var toTop = $('#toTop');
  if (toTop) toTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  /* ---------------- reveal ---------------- */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------------- counters ---------------- */
  var nums = $$('.num');
  function runCount(el) {
    var target = parseInt(el.getAttribute('data-n'), 10) || 0;
    var t0 = null, dur = 1300;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && nums.length) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { runCount(en.target); io2.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io2.observe(el); });
  } else {
    nums.forEach(function (el) { el.textContent = el.getAttribute('data-n'); });
  }

  /* ---------------- active nav ---------------- */
  var secs = ['services', 'dest', 'programs', 'why', 'reviews', 'faq', 'contact'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if ('IntersectionObserver' in window && secs.length) {
    var io3 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        $$('#nav a').forEach(function (a) {
          a.classList.toggle('act', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io3.observe(s); });
  }

  /* ---------------- destination filter ---------------- */
  var tabs = $$('.tab'), cards = $$('.dcard');
  tabs.forEach(function (t) {
    t.addEventListener('click', function () {
      tabs.forEach(function (x) { x.classList.remove('on'); });
      t.classList.add('on');
      var f = t.getAttribute('data-f');
      cards.forEach(function (c) {
        var cats = (c.getAttribute('data-cat') || '').split(' ');
        var show = f === 'all' || cats.indexOf(f) > -1;
        c.classList.toggle('hide', !show);
        if (show) { c.classList.add('in'); }
      });
    });
  });

  /* ---------------- favourites ---------------- */
  var favs = [];
  try { favs = JSON.parse(localStorage.getItem(FKEY)) || []; } catch (e) { favs = []; }
  if (!Array.isArray(favs)) favs = [];
  $$('.fav').forEach(function (b) {
    var k = b.getAttribute('data-fav');
    if (favs.indexOf(k) > -1) b.classList.add('on');
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var i = favs.indexOf(k);
      if (i > -1) { favs.splice(i, 1); b.classList.remove('on'); toast('اتشالت من المفضلة'); }
      else { favs.push(k); b.classList.add('on'); toast('اتضافت للمفضلة: ' + k); }
      try { localStorage.setItem(FKEY, JSON.stringify(favs)); } catch (err) {}
    });
  });

  /* ---------------- accordion ---------------- */
  $$('.ah').forEach(function (h) {
    h.addEventListener('click', function () {
      var it = h.parentNode, panel = $('.ab', it), open = it.classList.contains('on');
      $$('.ait').forEach(function (o) {
        o.classList.remove('on');
        var p = $('.ab', o); if (p) p.style.maxHeight = '0px';
        var hh = $('.ah', o); if (hh) hh.setAttribute('aria-expanded', 'false');
      });
      if (!open) {
        it.classList.add('on');
        panel.style.maxHeight = panel.scrollHeight + 40 + 'px';
        h.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------------- hero quick form ---------------- */
  $$('.st').forEach(function (b) {
    b.addEventListener('click', function () {
      var inp = $('#qPax');
      if (!inp) return;
      var v = parseInt(inp.value, 10) || 1;
      v += parseInt(b.getAttribute('data-step'), 10);
      if (v < 1) v = 1;
      if (v > 20) v = 20;
      inp.value = v;
    });
  });

  var form = $('#hero-form');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var dest = $('#qDest').value, serv = $('#qServ').value, when = $('#qWhen').value, pax = $('#qPax').value;
    var msg = 'مساء الخير Book & Fly،\nعايز عرض سعر:\n' +
      '• الوجهة: ' + dest + '\n• الخدمة: ' + serv + '\n• ميعاد السفر: ' + when + '\n• عدد الأفراد: ' + pax +
      '\n\nمن فضلكم ابعتوا التفاصيل المتاحة.';
    window.open(waLink(msg), '_blank', 'noopener');
  });

  /* ---------------- year ---------------- */
  var yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();
})();
