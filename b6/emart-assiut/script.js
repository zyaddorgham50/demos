(function () {
  'use strict';

  var WA = '201092426390';
  var cart = [];

  var cartBtn = document.getElementById('cartBtn');
  var cartN = document.getElementById('cartN');
  var drawer = document.getElementById('drawer');
  var drawerBody = document.getElementById('drawerBody');
  var drawerX = document.getElementById('drawerX');
  var backdrop = document.getElementById('backdrop');
  var emptyMsg = document.getElementById('emptyMsg');
  var noteEl = document.getElementById('note');
  var checkout = document.getElementById('checkout');
  var toastEl = document.getElementById('toast');
  var fab = document.getElementById('fabWa');
  var head = document.getElementById('head');
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');

  /* ---------- toast ---------- */
  var toastTimer = null;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ---------- size / option pickers ---------- */
  document.querySelectorAll('.sizes').forEach(function (group) {
    group.addEventListener('click', function (e) {
      var b = e.target.closest('.sz');
      if (!b) return;
      group.querySelectorAll('.sz').forEach(function (s) { s.classList.remove('on'); });
      b.classList.add('on');
    });
  });

  /* ---------- add to cart ---------- */
  document.querySelectorAll('.prod .add').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.prod');
      var name = card.dataset.name;
      var img = card.querySelector('.pi img').getAttribute('src');
      var optEl = card.querySelector('.sz.on');
      var opt = optEl ? optEl.textContent.trim() : '';
      var key = name + '|' + opt;
      var found = null;
      for (var i = 0; i < cart.length; i++) {
        if (cart[i].key === key) { found = cart[i]; break; }
      }
      if (found) {
        found.qty += 1;
      } else {
        cart.push({ key: key, name: name, opt: opt, img: img, qty: 1 });
      }
      render();
      bump();
      toast('تمت الإضافة للسلة');
    });
  });

  function bump() {
    cartN.classList.remove('tick');
    void cartN.offsetWidth;
    cartN.classList.add('tick');
  }

  /* ---------- render cart ---------- */
  function render() {
    var count = 0;
    for (var i = 0; i < cart.length; i++) count += cart[i].qty;
    cartN.textContent = count;

    drawerBody.querySelectorAll('.li').forEach(function (n) { n.remove(); });

    if (!cart.length) {
      emptyMsg.style.display = '';
      return;
    }
    emptyMsg.style.display = 'none';

    cart.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'li';
      row.innerHTML =
        '<img src="' + item.img + '" alt="">' +
        '<div><b></b><small></small>' +
          '<div class="stepper">' +
            '<button type="button" data-a="minus">−</button>' +
            '<span>' + item.qty + '</span>' +
            '<button type="button" data-a="plus">+</button>' +
          '</div>' +
        '</div>' +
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
      drawerBody.appendChild(row);
    });
  }

  /* ---------- open / close ---------- */
  function openCart() {
    drawer.classList.add('on');
    backdrop.classList.add('on');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    drawer.classList.remove('on');
    backdrop.classList.remove('on');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  cartBtn.addEventListener('click', function () {
    if (drawer.classList.contains('on')) closeCart(); else openCart();
  });
  drawerX.addEventListener('click', closeCart);
  backdrop.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer.classList.contains('on')) closeCart();
  });

  /* ---------- checkout to WhatsApp ---------- */
  checkout.addEventListener('click', function () {
    if (!cart.length) { toast('السلة فاضية — اختار منتج الأول'); return; }
    var lines = ['طلب من موقع E-Mart:', ''];
    cart.forEach(function (it, i) {
      lines.push((i + 1) + ') ' + it.name + (it.opt ? ' — ' + it.opt : '') + ' × ' + it.qty);
    });
    var note = noteEl.value.trim();
    if (note) { lines.push('', 'ملاحظات/العنوان: ' + note); }
    lines.push('', 'الأسعار والمتاح: أرجو التأكيد.');
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank');
  });

  fab.addEventListener('click', function () {
    window.open('https://wa.me/' + WA, '_blank');
  });

  /* ---------- filters + search ---------- */
  var chips = document.querySelectorAll('#filters .chip');
  var prods = document.querySelectorAll('#prodGrid .prod');
  var q = document.getElementById('q');
  var activeCat = 'all';

  function applyFilter() {
    var term = (q.value || '').trim();
    prods.forEach(function (p) {
      var okCat = activeCat === 'all' || p.dataset.cat === activeCat;
      var okTerm = !term || p.dataset.name.indexOf(term) !== -1;
      p.classList.toggle('hide', !(okCat && okTerm));
    });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      chips.forEach(function (x) { x.classList.remove('on'); });
      c.classList.add('on');
      activeCat = c.dataset.f;
      applyFilter();
    });
  });
  q.addEventListener('input', applyFilter);

  /* ---------- header / nav / fab ---------- */
  window.addEventListener('scroll', function () {
    var y = window.scrollY || document.documentElement.scrollTop;
    head.classList.toggle('st', y > 10);
    fab.classList.toggle('show', y > 500);
  }, { passive: true });

  burger.addEventListener('click', function () { nav.classList.toggle('on'); });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { nav.classList.remove('on'); });
  });

  /* ---------- reveal ---------- */
  var rvs = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    rvs.forEach(function (el) { io.observe(el); });
  } else {
    rvs.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- videos: play when visible ---------- */
  var vids = document.querySelectorAll('.vid video');
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }
  vids.forEach(function (v) {
    v.addEventListener('mouseenter', function () { var p = v.play(); if (p && p.catch) p.catch(function(){}); });
  });

  render();
})();
