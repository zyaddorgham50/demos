/* يا كبدة — cart, tabs, reveal, reel, lightbox */
(function () {
  var body = document.body;
  var WA = body.dataset.wa || '';
  var SHOP = body.dataset.shop || '';
  var cart = {};

  var drawer = document.getElementById('drawer');
  var scrim = document.getElementById('scrim');
  var items = document.getElementById('cartitems');
  var totalEl = document.getElementById('carttotal');
  var countEl = document.getElementById('cartcount');
  var checkout = document.getElementById('checkout');

  function money(n) { return n.toLocaleString('en-US') + ' ج.م'; }

  function render() {
    var names = Object.keys(cart);
    var count = 0, total = 0;
    items.innerHTML = '';
    if (!names.length) {
      var d = document.createElement('div');
      d.className = 'dempty';
      d.textContent = 'السلة فاضية — اختار من المنيو وابدأ الطلب.';
      items.appendChild(d);
    }
    names.forEach(function (name) {
      var it = cart[name];
      count += it.qty;
      total += it.qty * it.price;
      var line = document.createElement('div');
      line.className = 'dline';
      line.innerHTML =
        '<div class="nm">' + name + '<small>' + money(it.price) + ' للصنف</small></div>' +
        '<div class="qty"><button type="button" data-act="minus">−</button><span>' + it.qty + '</span><button type="button" data-act="plus">+</button></div>' +
        '<div class="lp">' + money(it.qty * it.price) + '</div>';
      line.querySelector('[data-act="minus"]').addEventListener('click', function () { bump(name, -1); });
      line.querySelector('[data-act="plus"]').addEventListener('click', function () { bump(name, 1); });
      items.appendChild(line);
    });
    totalEl.textContent = money(total);
    countEl.textContent = count;
    countEl.classList.toggle('on', count > 0);

    var msg = 'السلام عليكم، عايز أطلب من ' + SHOP + ':\n';
    names.forEach(function (name) {
      var it = cart[name];
      msg += '• ' + name + ' × ' + it.qty + ' = ' + money(it.qty * it.price) + '\n';
    });
    msg += 'الإجمالي التقديري: ' + money(total) + '\nالعنوان: ';
    checkout.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
  }

  function bump(name, delta) {
    if (!cart[name]) return;
    cart[name].qty += delta;
    if (cart[name].qty <= 0) delete cart[name];
    render();
  }

  function addDish(el) {
    var name = el.dataset.name, price = parseInt(el.dataset.price, 10);
    if (!name || !price) return;
    if (!cart[name]) cart[name] = { price: price, qty: 0 };
    cart[name].qty += 1;
    render();
    el.textContent = 'اتضاف ✓';
    setTimeout(function () { el.textContent = 'أضف'; }, 1100);
  }

  document.querySelectorAll('.dish').forEach(function (dish) {
    var btn = dish.querySelector('.add');
    if (btn) btn.addEventListener('click', function () { addDish(dish); });
  });

  function openCart() { drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); }
  function closeCart() { drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true'); }
  document.getElementById('cartopen').addEventListener('click', openCart);
  document.getElementById('cartclose').addEventListener('click', closeCart);
  scrim.addEventListener('click', closeCart);
  document.getElementById('clearcart').addEventListener('click', function () { cart = {}; render(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeCart(); closeLb(); } });

  /* tabs */
  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t) { t.classList.remove('on'); });
      tab.classList.add('on');
      var cat = tab.dataset.cat;
      document.querySelectorAll('.dish').forEach(function (d) {
        d.style.display = (cat === 'all' || d.dataset.cat === cat) ? '' : 'none';
      });
    });
  });

  /* reveal */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });

  /* sticky header shrink */
  var site = document.querySelector('.site');
  window.addEventListener('scroll', function () {
    site.classList.toggle('small', window.scrollY > 40);
  }, { passive: true });

  /* burger */
  var nav = document.getElementById('nav'), burger = document.getElementById('burger');
  burger.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  nav.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); });
  });

  /* reel */
  var vid = document.getElementById('reelvid'), play = document.getElementById('reelplay');
  if (vid && play) {
    var start = function () {
      vid.play();
      play.classList.add('hide');
    };
    play.addEventListener('click', start);
    vid.addEventListener('click', function () {
      if (vid.paused) { start(); } else { vid.pause(); play.classList.remove('hide'); }
    });
    vid.addEventListener('ended', function () { play.classList.remove('hide'); });
  }

  /* lightbox */
  var lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img');
  function closeLb() { lb.classList.remove('on'); }
  document.querySelectorAll('.ph').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      lbImg.src = a.getAttribute('href');
      lb.classList.add('on');
    });
  });
  document.getElementById('lbclose').addEventListener('click', closeLb);
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  render();
})();
