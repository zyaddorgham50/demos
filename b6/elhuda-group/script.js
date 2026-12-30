(function () {
  'use strict';

  var WA = '201011291479';
  var cart = [];

  var cartBtn = document.getElementById('cartBtn');
  var cartN = document.getElementById('cartN');
  var cartEl = document.getElementById('cart');
  var cartBody = document.getElementById('cartBody');
  var cartX = document.getElementById('cartX');
  var shade = document.getElementById('shade');
  var cartEmpty = document.getElementById('cartEmpty');
  var noteEl = document.getElementById('note');
  var checkout = document.getElementById('checkout');
  var toastEl = document.getElementById('toast');
  var fab = document.getElementById('fabWa');
  var hd = document.getElementById('hd');
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');

  var tt = null;
  function toast(m) {
    toastEl.textContent = m;
    toastEl.classList.add('on');
    clearTimeout(tt);
    tt = setTimeout(function () { toastEl.classList.remove('on'); }, 2100);
  }

  document.querySelectorAll('.w').forEach(function (g) {
    g.addEventListener('click', function (e) {
      var b = e.target.closest('.wt');
      if (!b) return;
      g.querySelectorAll('.wt').forEach(function (x) { x.classList.remove('on'); });
      b.classList.add('on');
    });
  });

  document.querySelectorAll('.card .add').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.card');
      var name = card.dataset.name;
      var img = card.querySelector('.ci img').getAttribute('src');
      var o = card.querySelector('.wt.on');
      var opt = o ? o.textContent.trim() : '';
      var key = name + '|' + opt;
      var hit = null;
      cart.forEach(function (it) { if (it.key === key) hit = it; });
      if (hit) hit.qty += 1;
      else cart.push({ key: key, name: name, opt: opt, img: img, qty: 1 });
      render();
      cartN.classList.remove('tick');
      void cartN.offsetWidth;
      cartN.classList.add('tick');
      toast('تمت الإضافة للسلة');
    });
  });

  function render() {
    var n = 0;
    cart.forEach(function (i) { n += i.qty; });
    cartN.textContent = n;

    cartBody.querySelectorAll('.cli').forEach(function (x) { x.remove(); });
    if (!cart.length) { cartEmpty.style.display = ''; return; }
    cartEmpty.style.display = 'none';

    cart.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'cli';
      row.innerHTML =
        '<img src="' + item.img + '" alt="">' +
        '<div><b></b><small></small>' +
          '<div class="qty">' +
            '<button type="button" data-a="minus">−</button><span>' + item.qty + '</span>' +
            '<button type="button" data-a="plus">+</button>' +
          '</div></div>' +
        '<button class="rm" type="button" data-a="rm">حذف</button>';
      row.querySelector('b').textContent = item.name;
      row.querySelector('small').textContent = item.opt || '';
      row.addEventListener('click', function (e) {
        var b = e.target.closest('[data-a]');
        if (!b) return;
        var a = b.dataset.a;
        if (a === 'plus') item.qty += 1;
        if (a === 'minus') { item.qty -= 1; if (item.qty < 1) cart.splice(idx, 1); }
        if (a === 'rm') cart.splice(idx, 1);
        render();
      });
      cartBody.appendChild(row);
    });
  }

  function openCart() {
    cartEl.classList.add('on');
    shade.classList.add('on');
    cartEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    cartEl.classList.remove('on');
    shade.classList.remove('on');
    cartEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  cartBtn.addEventListener('click', function () {
    if (cartEl.classList.contains('on')) closeCart(); else openCart();
  });
  cartX.addEventListener('click', closeCart);
  shade.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cartEl.classList.contains('on')) closeCart();
  });

  checkout.addEventListener('click', function () {
    if (!cart.length) { toast('السلة فاضية — اختار صنف الأول'); return; }
    var lines = ['طلب من موقع الهدي جروب للملابس — أسيوط:', ''];
    cart.forEach(function (it, i) {
      lines.push((i + 1) + ') ' + it.name + (it.opt ? ' — ' + it.opt : '') + ' × ' + it.qty);
    });
    var nt = noteEl.value.trim();
    if (nt) lines.push('', 'المقاس/ملاحظات: ' + nt);
    lines.push('', 'أرجو تأكيد السعر والمقاس المتوفر.');
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank');
  });

  fab.addEventListener('click', function () { window.open('https://wa.me/' + WA, '_blank'); });

  var chips = document.querySelectorAll('#chips .chip');
  var cards = document.querySelectorAll('#grid .card');
  var q = document.getElementById('q');
  var cat = 'all';

  function filt() {
    var term = (q.value || '').trim();
    cards.forEach(function (c) {
      var okCat = cat === 'all' || c.dataset.cat === cat;
      var okTerm = !term || c.dataset.name.indexOf(term) !== -1;
      c.classList.toggle('hide', !(okCat && okTerm));
    });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('on'); });
      c.classList.add('on');
      cat = c.dataset.f;
      filt();
    });
  });
  q.addEventListener('input', filt);

  window.addEventListener('scroll', function () {
    var y = window.scrollY || document.documentElement.scrollTop;
    hd.classList.toggle('st', y > 10);
    fab.classList.toggle('show', y > 500);
  }, { passive: true });

  burger.addEventListener('click', function () { nav.classList.toggle('on'); });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { nav.classList.remove('on'); });
  });

  var rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  var vids = document.querySelectorAll('.vid video');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  render();
})();
