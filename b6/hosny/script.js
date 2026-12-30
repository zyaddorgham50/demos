/* م. أحمد حسني */
(function () {
  var WA = 'https://wa.me/201061663909?text=';
  var NAME = 'م. أحمد حسني';

  /* menu */
  var bg = document.getElementById('bg'), nv = document.getElementById('nv');
  if (bg && nv) {
    bg.addEventListener('click', function () {
      var open = nv.classList.toggle('open');
      bg.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    [].forEach.call(nv.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () { nv.classList.remove('open'); bg.setAttribute('aria-expanded', 'false'); });
    });
  }

  var hd = document.querySelector('.hd');
  function onScroll() { if (hd) hd.classList.toggle('on', window.pageYOffset > 16); }
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  /* toast */
  var toast = document.getElementById('toast'), tId;
  function say(t) {
    if (!toast) return;
    toast.textContent = t; toast.classList.add('on');
    clearTimeout(tId); tId = setTimeout(function () { toast.classList.remove('on'); }, 2000);
  }

  /* accordion */
  var acc = document.getElementById('acc');
  if (acc) acc.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || !acc.contains(b)) return;
    var item = b.parentElement, was = item.classList.contains('on');
    [].forEach.call(acc.querySelectorAll('.q'), function (q) {
      q.classList.remove('on'); q.querySelector('.a').style.maxHeight = null;
    });
    if (!was) { item.classList.add('on'); item.querySelector('.a').style.maxHeight = item.querySelector('.a').scrollHeight + 'px'; }
  });

  /* filter */
  var filters = document.getElementById('filters'), grid = document.getElementById('pGrid');
  if (filters && grid) {
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      [].forEach.call(filters.querySelectorAll('button'), function (x) { x.classList.remove('on'); });
      b.classList.add('on');
      var f = b.getAttribute('data-f');
      [].forEach.call(grid.querySelectorAll('.pc'), function (c) {
        var show = f === 'all' || c.getAttribute('data-cat') === f;
        c.style.display = show ? '' : 'none';
      });
    });
  }

  /* favourites */
  [].forEach.call(document.querySelectorAll('.fav'), function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var on = b.classList.toggle('on');
      say(on ? 'اتضافت للمفضلة' : 'اتشالت من المفضلة');
    });
  });

  /* cart */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem('hosny_cart') || '{}') || {}; } catch (e) { cart = {}; }
  var drawer = document.getElementById('drawer'), drBody = document.getElementById('drBody'),
      drTotal = document.getElementById('drTotal'), cartCount = document.getElementById('cartCount'),
      cartBtn = document.getElementById('cartOpen'), drClose = document.getElementById('drClose'),
      drSend = document.getElementById('drSend');

  function save() { try { localStorage.setItem('hosny_cart', JSON.stringify(cart)); } catch (e) {} }
  function count() { var n = 0; for (var k in cart) n += cart[k].q; return n; }
  function render() {
    var n = count();
    cartCount.textContent = n;
    drTotal.textContent = n;
    var keys = Object.keys(cart);
    if (!keys.length) { drBody.innerHTML = '<p class="dr-empty">السلة فاضية — اختار حصة من فوق.</p>'; return; }
    drBody.innerHTML = keys.map(function (k) {
      var it = cart[k];
      return '<div class="ci"><img src="' + it.img + '" alt=""><div><h4>' + it.name + '</h4>' +
        '<div class="qty"><button data-m="-1" data-k="' + k + '" aria-label="أقل">−</button><span>' + it.q + '</span>' +
        '<button data-m="1" data-k="' + k + '" aria-label="أكتر">+</button></div>' +
        '<button class="rm" data-rm="' + k + '">مسح</button></div></div>';
    }).join('');
  }
  function openCart() { drawer.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeCart() { drawer.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }

  [].forEach.call(document.querySelectorAll('.add'), function (b) {
    b.addEventListener('click', function () {
      var card = b.closest('.pc');
      var name = card.getAttribute('data-name');
      var img = card.querySelector('img').getAttribute('src');
      if (!cart[name]) cart[name] = { name: name, img: img, q: 0 };
      cart[name].q++;
      save(); render();
      b.classList.add('done'); b.textContent = 'اتضافت ✓';
      setTimeout(function () { b.classList.remove('done'); b.textContent = 'ضيف للسلة'; }, 1400);
      cartBtn.classList.add('tick'); setTimeout(function () { cartBtn.classList.remove('tick'); }, 220);
      say('اتضافت للسلة');
    });
  });

  if (cartBtn) cartBtn.addEventListener('click', openCart);
  if (drClose) drClose.addEventListener('click', closeCart);
  if (drawer) drawer.addEventListener('click', function (e) { if (e.target === drawer) closeCart(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  if (drBody) drBody.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.getAttribute('data-k'), rm = b.getAttribute('data-rm');
    if (rm) { delete cart[rm]; }
    else if (k) {
      var m = parseInt(b.getAttribute('data-m'), 10);
      cart[k].q += m;
      if (cart[k].q < 1) delete cart[k];
    }
    save(); render();
  });

  if (drSend) drSend.addEventListener('click', function () {
    var keys = Object.keys(cart);
    if (!keys.length) { say('السلة فاضية'); return; }
    var lines = keys.map(function (k) { return '• ' + cart[k].name + ' × ' + cart[k].q; });
    var msg = 'السلام عليكم ' + NAME + '، عايز أحجز:\n' + lines.join('\n') + '\nعدد الحصص: ' + count() + '\nاسم الطالب: \nالمرحلة: ';
    window.open(WA + encodeURIComponent(msg), '_blank', 'noopener');
  });

  render();

  /* reveal */
  var targets = document.querySelectorAll('.pc,.stp,.fc,.g-grid img,blockquote,.ftxt,.fimg,.float');
  if ('IntersectionObserver' in window && targets.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    [].forEach.call(targets, function (t, i) {
      t.classList.add('rv'); t.style.transitionDelay = (i % 3) * 60 + 'ms'; io.observe(t);
    });
  }

  /* anchors */
  [].forEach.call(document.querySelectorAll('a[href^="#"]'), function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href'); if (id.length < 2) return;
      var el = document.querySelector(id); if (!el) return;
      e.preventDefault();
      window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 68, behavior: 'smooth' });
    });
  });
})();
