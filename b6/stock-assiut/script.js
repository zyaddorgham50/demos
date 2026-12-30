(function () {
  'use strict';
  var WA = '201098827240';
  var KEY = 'st_cart_v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* toast */
  var tEl = $('#toast'), tT;
  function toast(m) {
    if (!tEl) return;
    tEl.textContent = m; tEl.classList.add('on');
    clearTimeout(tT); tT = setTimeout(function () { tEl.classList.remove('on'); }, 2100);
  }

  /* cart state */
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
      itemsEl.innerHTML = '<div class="cempty"><svg viewBox="0 0 24 24"><path d="M7 4h-2l-.7 2H2v2h1.6l2.2 8.4c.2.9 1 1.6 2 1.6h8.4c.9 0 1.7-.6 2-1.5L20.5 9H6.2L5.6 6.8h13V4H7z"/></svg>السلة فاضية — اختار قطعة وحدد المقاس واللون.</div>';
      return;
    }
    itemsEl.innerHTML = cart.map(function (it) {
      return '<div class="cit" data-k="' + it.k + '"><div><div class="nm">' + it.name + '</div>' +
        '<div class="mt">' + it.size + ' · ' + it.color + '</div>' +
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
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeCart(); closeSheet(); } });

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
    cart = []; save(); render(); toast('تم تفريغ السلة');
  });

  $('#cartSend').addEventListener('click', function () {
    if (!cart.length) { toast('السلة فاضية — ضيف قطعة الأول'); return; }
    var m = 'مساء الخير ستوك أسيوط،\nعايز أستفسر عن الطلب ده:\n';
    cart.forEach(function (it, i) {
      m += (i + 1) + '. ' + it.name + ' — المقاس: ' + it.size + ' — اللون: ' + it.color + ' — العدد: ' + it.qty + '\n';
    });
    m += '\nمن فضلكم قولولي المتوفر والسعر.';
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(m), '_blank', 'noopener');
  });

  /* product sheet */
  var sheet = $('#sheet'), shName = $('#shName'), shSizes = $('#shSizes'), shColors = $('#shColors'), shQty = $('#shQty');
  var cur = null, curSize = '', curColor = '', curQty = 1;

  function openSheet(btn) {
    cur = {
      id: btn.getAttribute('data-id'),
      name: btn.getAttribute('data-name'),
      sizes: (btn.getAttribute('data-sizes') || '').split(',').filter(Boolean),
      colors: (btn.getAttribute('data-colors') || '').split(',').filter(Boolean)
    };
    shName.textContent = cur.name;
    curSize = cur.sizes[0] || '—';
    curColor = cur.colors[0] || '—';
    curQty = 1; shQty.textContent = '1';
    shSizes.innerHTML = cur.sizes.map(function (s, i) {
      return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-v="' + s + '">' + s + '</button>';
    }).join('');
    shColors.innerHTML = cur.colors.map(function (c, i) {
      return '<button class="opt' + (i === 0 ? ' on' : '') + '" data-v="' + c + '">' + c + '</button>';
    }).join('');
    sheet.classList.add('on'); sheet.setAttribute('aria-hidden', 'false');
  }
  function closeSheet() { sheet.classList.remove('on'); sheet.setAttribute('aria-hidden', 'true'); }

  function quickAdd(btn) {
    var nm = btn.getAttribute('data-name');
    var sz = (btn.getAttribute('data-sizes') || '').split(',')[0] || '—';
    var cl = (btn.getAttribute('data-colors') || '').split(',')[0] || '—';
    var k = btn.getAttribute('data-id') + '|' + sz + '|' + cl;
    var found = cart.filter(function (i) { return i.k === k; })[0];
    if (found) found.qty = Math.min(found.qty + 1, 20);
    else cart.push({ k: k, name: nm, size: sz, color: cl, qty: 1 });
    save(); render();
    toast('أضفنا: ' + nm + ' (' + sz + ' · ' + cl + ')');
  }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('.add');
    if (add) { e.preventDefault(); quickAdd(add); return; }
    var card = e.target.closest('.pcard');
    if (card && e.target.closest('.pimg') ) {
      var b = $('.add', card);
      if (b) openSheet(b);
    }
  });
  $('#shClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });

  function pick(container, val) {
    $$('.opt', container).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === val); });
  }
  shSizes.addEventListener('click', function (e) {
    var b = e.target.closest('.opt'); if (!b) return;
    curSize = b.getAttribute('data-v'); pick(shSizes, curSize);
  });
  shColors.addEventListener('click', function (e) {
    var b = e.target.closest('.opt'); if (!b) return;
    curColor = b.getAttribute('data-v'); pick(shColors, curColor);
  });
  $('#shMinus').addEventListener('click', function () { if (curQty > 1) curQty--; shQty.textContent = curQty; });
  $('#shPlus').addEventListener('click', function () { if (curQty < 20) curQty++; shQty.textContent = curQty; });

  $('#shAdd').addEventListener('click', function () {
    if (!cur) return;
    var k = cur.id + '|' + curSize + '|' + curColor;
    var found = cart.filter(function (i) { return i.k === k; })[0];
    if (found) found.qty = Math.min(found.qty + curQty, 20);
    else cart.push({ k: k, name: cur.name, size: curSize, color: curColor, qty: curQty });
    save(); render(); closeSheet();
    toast('تمت الإضافة: ' + cur.name + ' (' + curSize + ' · ' + curColor + ')');
  });

  render();

  /* header */
  var hdr = $('#hdr');
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    hdr.classList.toggle('on', y > 20);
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

  /* reveal */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else rvs.forEach(function (el) { el.classList.add('in'); });

  /* active nav */
  var secs = ['cats', 'shop', 'story', 'look', 'reviews', 'faq', 'contact'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if ('IntersectionObserver' in window) {
    var io3 = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        if (!x.isIntersecting) return;
        $$('#nav a').forEach(function (a) { a.classList.toggle('act', a.getAttribute('href') === '#' + x.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io3.observe(s); });
  }

  /* filters */
  var fcat = 'all', fsize = 'all';
  function applyFilter() {
    $$('.pcard').forEach(function (c) {
      var cats = (c.getAttribute('data-cat') || '').split(' ');
      var sizes = (c.getAttribute('data-sizes') || '').split(' ');
      var ok = (fcat === 'all' || cats.indexOf(fcat) > -1) && (fsize === 'all' || sizes.indexOf(fsize) > -1);
      c.classList.toggle('hide', !ok);
      if (ok) c.classList.add('in');
    });
  }
  $('#fcat').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    $$('#fcat .chip').forEach(function (x) { x.classList.remove('on'); });
    b.classList.add('on'); fcat = b.getAttribute('data-f'); applyFilter();
  });
  $('#fsize').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b || !b.hasAttribute('data-s')) return;
    $$('#fsize .chip').forEach(function (x) { x.classList.remove('on'); });
    b.classList.add('on'); fsize = b.getAttribute('data-s'); applyFilter();
  });

  /* category jump */
  $$('.cat').forEach(function (a) {
    a.addEventListener('click', function () {
      var f = a.getAttribute('data-jump');
      if (!f) return;
      setTimeout(function () {
        var b = $$('#fcat .chip').filter(function (x) { return x.getAttribute('data-f') === f; })[0];
        if (b) { b.click(); }
      }, 260);
    });
  });

  /* accordion */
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
