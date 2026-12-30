/* بابل للسياحة — cart + interactions */
(function () {
  var WA = '201103613335';
  var GREET = 'مرحبًا بابل للسياحة،';
  var cart = [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* theme */
  var themeBtn = $('#themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      themeBtn.textContent = next === 'dark' ? '☀' : '☾';
    });
  }

  /* header + burger */
  var hdr = $('#hdr');
  window.addEventListener('scroll', function () {
    if (hdr) hdr.classList.toggle('stuck', window.scrollY > 12);
  }, { passive: true });
  var burger = $('#burger'), nav = $('#nav');
  if (burger && nav) burger.addEventListener('click', function () { nav.classList.toggle('open'); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

  /* reveal */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('in'); });

  /* toast */
  var toastEl = $('#toast'), tT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(tT);
    tT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* cart state */
  var cartEl = $('#cart'), cartN = $('#cartN'), cartItems = $('#cartItems'), cartQty = $('#cartQty');

  function total() { return cart.reduce(function (a, i) { return a + i.qty; }, 0); }

  function render() {
    if (cartN) { cartN.textContent = total(); cartN.classList.toggle('on', total() > 0); }
    if (cartQty) cartQty.textContent = total();
    if (!cartItems) return;
    if (!cart.length) {
      cartItems.innerHTML = '<p class="cart-empty">لسه مفيش برنامج في الطلب.<br>اختار برنامج من فوق واضغط «أضف للطلب».</p>';
      return;
    }
    cartItems.innerHTML = cart.map(function (it) {
      return '<div class="ci-row" data-id="' + it.id + '">' +
        '<img src="' + it.img + '" alt="">' +
        '<div class="ci-body"><b>' + it.name + '</b><small>' + it.meta + '</small>' +
        '<div class="ci-ctl"><div class="qty">' +
        '<button type="button" data-act="dec" aria-label="تقليل">−</button>' +
        '<span>' + it.qty + '</span>' +
        '<button type="button" data-act="inc" aria-label="زيادة">+</button>' +
        '</div><button class="ci-del" type="button" data-act="del">حذف</button></div></div></div>';
    }).join('');
  }

  function addItem(data) {
    var found = cart.filter(function (i) { return i.id === data.id; })[0];
    if (found) { found.qty += 1; }
    else { cart.push({ id: data.id, name: data.name, meta: data.meta, img: data.img, qty: 1 }); }
    render();
    toast('تمت الإضافة — ' + (data.name) + ' (' + total() + ' في الطلب)');
  }

  $$('.pg').forEach(function (card) {
    var btn = $('.add', card);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var img = $('img', card);
      addItem({
        id: card.getAttribute('data-id'),
        name: card.getAttribute('data-name'),
        meta: card.getAttribute('data-meta'),
        img: img ? img.getAttribute('src') : ''
      });
    });
  });

  if (cartItems) {
    cartItems.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var row = e.target.closest('.ci-row');
      if (!row) return;
      var id = row.getAttribute('data-id');
      var item = cart.filter(function (i) { return i.id === id; })[0];
      if (!item) return;
      var act = b.getAttribute('data-act');
      if (act === 'inc') item.qty += 1;
      if (act === 'dec') item.qty = Math.max(0, item.qty - 1);
      if (act === 'del') item.qty = 0;
      if (item.qty === 0) cart = cart.filter(function (i) { return i.id !== id; });
      render();
    });
  }

  /* drawer */
  function openCart() {
    if (!cartEl) return;
    cartEl.classList.add('on');
    cartEl.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    if (!cartEl) return;
    cartEl.classList.remove('on');
    cartEl.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  var cartBtn = $('#cartBtn'), cartClose = $('#cartClose'), cartBd = $('#cartBd'), ctCart = $('#ctCart');
  if (cartBtn) cartBtn.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartBd) cartBd.addEventListener('click', closeCart);
  if (ctCart) ctCart.addEventListener('click', openCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  /* whatsapp */
  var sendWa = $('#sendWa');
  if (sendWa) {
    sendWa.addEventListener('click', function () {
      if (!cart.length) { toast('اختار برنامج الأول.'); return; }
      var lines = cart.map(function (i) { return '• ' + i.name + ' — عدد الأفراد: ' + i.qty; });
      var msg = GREET + ' عايز أستفسر عن البرامج دي:\n' + lines.join('\n') +
        '\nالإجمالي: ' + total() + ' فرد.\nعايز أعرف السعر النهائي والتفاصيل والميعاد.';
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(msg), '_blank');
    });
  }

  /* year */
  var yr = $('#yr');
  if (yr) yr.textContent = new Date().getFullYear();

  render();
})();
