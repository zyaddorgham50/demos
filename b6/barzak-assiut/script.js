/* BARZAK — sizes + cart */
(function () {
  var WA = '201010979532';
  var cart = [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  var themeBtn = $('#themeBtn');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    themeBtn.textContent = next === 'dark' ? '☀' : '☾';
  });

  var hdr = $('#hdr');
  window.addEventListener('scroll', function () { if (hdr) hdr.classList.toggle('stuck', window.scrollY > 10); }, { passive: true });
  var burger = $('#burger'), nav = $('#nav');
  if (burger && nav) burger.addEventListener('click', function () { nav.classList.toggle('open'); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); }); });

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  $$('.item,.rv,.about-media,.film-box,.ct-media').forEach(function (el) {
    el.classList.add('reveal'); io ? io.observe(el) : el.classList.add('in');
  });
  setTimeout(function () { $$('.reveal').forEach(function (el) { el.classList.add('in'); }); }, 2500);

  $$('.sizes').forEach(function (box) {
    var list = (box.getAttribute('data-sizes') || '').split(',');
    box.innerHTML = list.map(function (s, i) {
      return '<button type="button" data-size="' + s + '"' + (i === 0 ? ' class="sel"' : '') + '>' + s + '</button>';
    }).join('');
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      $$('button', box).forEach(function (x) { x.classList.remove('sel'); });
      b.classList.add('sel');
    });
  });

  var toastEl = $('#toast'), tT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(tT); tT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  var cartEl = $('#cart'), cartN = $('#cartN'), cartItems = $('#cartItems'), cartQty = $('#cartQty');
  function total() { return cart.reduce(function (a, i) { return a + i.qty; }, 0); }

  function render() {
    if (cartN) { cartN.textContent = total(); cartN.classList.toggle('on', total() > 0); }
    if (cartQty) cartQty.textContent = total();
    if (!cartItems) return;
    if (!cart.length) {
      cartItems.innerHTML = '<p class="cart-empty">لسه مفيش حاجة في الطلب.<br>اختار القطعة والمقاس من الكولكشن.</p>';
      return;
    }
    cartItems.innerHTML = cart.map(function (it) {
      return '<div class="ci-row" data-key="' + it.key + '"><img src="' + it.img + '" alt="">' +
        '<div class="ci-body"><b>' + it.name + '</b><small>مقاس ' + it.size + '</small>' +
        '<div class="ci-ctl"><div class="qty">' +
        '<button type="button" data-act="dec" aria-label="تقليل">−</button><span>' + it.qty + '</span>' +
        '<button type="button" data-act="inc" aria-label="زيادة">+</button>' +
        '</div><button class="ci-del" type="button" data-act="del">حذف</button></div></div></div>';
    }).join('');
  }

  $$('.item').forEach(function (card) {
    var btn = $('.add', card);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var sel = $('.sizes button.sel', card);
      var size = sel ? sel.getAttribute('data-size') : '';
      var name = card.getAttribute('data-name');
      var key = card.getAttribute('data-id') + '-' + size;
      var img = $('img', card);
      var found = cart.filter(function (i) { return i.key === key; })[0];
      if (found) found.qty += 1;
      else cart.push({ key: key, name: name, size: size, img: img ? img.getAttribute('src') : '', qty: 1 });
      render();
      toast('تمت الإضافة — ' + name + ' (مقاس ' + size + ')');
    });
  });

  if (cartItems) cartItems.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var row = e.target.closest('.ci-row'); if (!row) return;
    var key = row.getAttribute('data-key');
    var item = cart.filter(function (i) { return i.key === key; })[0];
    if (!item) return;
    var act = b.getAttribute('data-act');
    if (act === 'inc') item.qty += 1;
    if (act === 'dec') item.qty = Math.max(0, item.qty - 1);
    if (act === 'del') item.qty = 0;
    if (item.qty === 0) cart = cart.filter(function (i) { return i.key !== key; });
    render();
  });

  function openCart() { if (!cartEl) return; cartEl.classList.add('on'); cartEl.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; }
  function closeCart() { if (!cartEl) return; cartEl.classList.remove('on'); cartEl.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; }
  var cartBtn = $('#cartBtn'), cartClose = $('#cartClose'), cartBd = $('#cartBd'), ctCart = $('#ctCart');
  if (cartBtn) cartBtn.addEventListener('click', openCart);
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (cartBd) cartBd.addEventListener('click', closeCart);
  if (ctCart) ctCart.addEventListener('click', openCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  var sendWa = $('#sendWa');
  if (sendWa) sendWa.addEventListener('click', function () {
    if (!cart.length) { toast('اختار قطعة الأول.'); return; }
    var lines = cart.map(function (i) { return '• ' + i.name + ' — مقاس ' + i.size + ' × ' + i.qty; });
    var msg = 'مرحبًا برزق أسيوط، عايز أطلب:\n' + lines.join('\n') + '\nعدد القطع: ' + total() + '.\nممكن تأكدوا لي المتاح والسعر؟';
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(msg), '_blank');
  });

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();
  render();
})();
