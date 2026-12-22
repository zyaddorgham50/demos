(function () {
  var root = document.documentElement;
  var THEME_KEY = 'spicy-theme';
  var LANG_KEY = 'spicy-lang';
  var CART_KEY = 'spicy-cart-v1';
  var SHOP_WA = '201034369106';

  /* ---------- theme ---------- */
  try { var t = localStorage.getItem(THEME_KEY); if (t) root.setAttribute('data-theme', t); } catch (e) {}
  var themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', next === 'dark' ? '#100e0c' : '#fbf5ec');
    });
  }

  /* ---------- language ---------- */
  var langBtn = document.getElementById('langBtn');
  try {
    var l = localStorage.getItem(LANG_KEY);
    if (l) {
      root.setAttribute('data-lang', l);
      root.setAttribute('lang', l === 'en' ? 'en' : 'ar-EG');
      root.setAttribute('dir', l === 'en' ? 'ltr' : 'rtl');
    }
  } catch (e) {}
  function lang() { return root.getAttribute('data-lang') === 'en' ? 'en' : 'ar'; }
  function syncLang() { if (langBtn) langBtn.textContent = lang() === 'en' ? 'ع' : 'EN'; }
  syncLang();
  if (langBtn) {
    langBtn.addEventListener('click', function () {
      var next = lang() === 'en' ? 'ar' : 'en';
      root.setAttribute('data-lang', next);
      root.setAttribute('lang', next === 'en' ? 'en' : 'ar-EG');
      root.setAttribute('dir', next === 'en' ? 'ltr' : 'rtl');
      try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
      syncLang();
      renderCart();
    });
  }

  /* ---------- header ---------- */
  var hdr = document.getElementById('hdr');
  if (hdr) {
    var onScroll = function () {
      if (window.scrollY > 20) hdr.classList.add('small'); else hdr.classList.remove('small');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- menu tabs ---------- */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.menu-panel');
  function show(cat) {
    tabs.forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-cat') === cat); });
    panels.forEach(function (p) { p.classList.toggle('is-on', p.getAttribute('data-panel') === cat); });
  }
  tabs.forEach(function (x) { x.addEventListener('click', function () { show(x.getAttribute('data-cat')); }); });
  document.querySelectorAll('[data-cat-link]').forEach(function (a) {
    a.addEventListener('click', function () {
      var c = a.getAttribute('data-cat-link');
      if (c) setTimeout(function () { show(c); }, 60);
    });
  });

  /* ---------- reveal ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en, i) {
        if (en.isIntersecting) {
          var el = en.target;
          setTimeout(function () { el.classList.add('is-in'); }, Math.min(i * 65, 220));
          io.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else { items.forEach(function (el) { el.classList.add('is-in'); }); }

  /* ---------- hero parallax ---------- */
  var heroImg = document.getElementById('heroImg');
  if (heroImg && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y < 900) heroImg.style.transform = 'translateY(' + (y * 0.08) + 'px) scale(1.04)';
    }, { passive: true });
  }

  /* ---------- cart ---------- */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}') || {}; } catch (e) { cart = {}; }

  var cartEl = document.getElementById('cart');
  var overlay = document.getElementById('cartOverlay');
  var body = document.getElementById('cartBody');
  var countEl = document.getElementById('cartCount');
  var cartBtn = document.getElementById('cartBtn');
  var mbCount = document.getElementById('mbCount');
  var errEl = document.getElementById('cartErr');

  function save() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} }
  function totalQty() {
    var n = 0; Object.keys(cart).forEach(function (k) { n += cart[k].qty; }); return n;
  }
  function esc(s) { return String(s).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; }); }

  function renderCart() {
    var n = totalQty();
    if (countEl) countEl.textContent = n;
    if (mbCount) mbCount.textContent = n;
    if (cartBtn) cartBtn.classList.toggle('has', n > 0);
    if (!body) return;
    var keys = Object.keys(cart);
    if (!keys.length) {
      body.innerHTML = '<p class="cart-empty"><span class="ar">السلة فاضية — ضيف أصناف من المنيو.</span><span class="en">Your cart is empty — add items from the menu.</span></p>';
      return;
    }
    body.innerHTML = keys.map(function (k) {
      var it = cart[k];
      var name = lang() === 'en' ? it.en : it.ar;
      return '<div class="ci" data-k="' + esc(k) + '">' +
        '<div><div class="ci-name">' + esc(name) + '</div><div class="ci-sub">' +
        (lang() === 'en' ? 'price confirmed on WhatsApp' : 'السعر يتأكد على الواتساب') + '</div></div>' +
        '<div class="qty"><button type="button" data-act="minus">−</button><b>' + it.qty + '</b>' +
        '<button type="button" data-act="plus">+</button></div>' +
        '<button class="ci-del" type="button" data-act="del">' +
        (lang() === 'en' ? 'remove' : 'امسح') + '</button></div>';
    }).join('');
  }

  function addItem(id, ar, en) {
    if (!cart[id]) cart[id] = { ar: ar, en: en, qty: 0 };
    cart[id].qty += 1;
    save(); renderCart();
    if (cartBtn) { cartBtn.classList.remove('pop'); void cartBtn.offsetWidth; cartBtn.classList.add('pop'); }
  }

  document.querySelectorAll('.dish, .pick').forEach(function (card) {
    var btn = card.querySelector('.add');
    if (!btn) return;
    btn.addEventListener('click', function () {
      addItem(card.getAttribute('data-id'), card.getAttribute('data-ar'), card.getAttribute('data-en'));
      var old = btn.getAttribute('data-old') || btn.innerHTML;
      btn.setAttribute('data-old', old);
      btn.classList.add('done');
      btn.innerHTML = '<span class="ar">تمت الإضافة ✓</span><span class="en">Added ✓</span>';
      setTimeout(function () {
        btn.classList.remove('done');
        btn.innerHTML = old;
      }, 1200);
    });
  });

  if (body) {
    body.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-act]');
      if (!b) return;
      var row = b.closest('.ci');
      var k = row.getAttribute('data-k');
      var act = b.getAttribute('data-act');
      if (!cart[k]) return;
      if (act === 'plus') cart[k].qty += 1;
      if (act === 'minus') cart[k].qty -= 1;
      if (act === 'del' || cart[k].qty <= 0) delete cart[k];
      save(); renderCart();
    });
  }

  function openCart() {
    if (!cartEl) return;
    cartEl.classList.add('on');
    if (overlay) overlay.classList.add('on');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    if (!cartEl) return;
    cartEl.classList.remove('on');
    if (overlay) overlay.classList.remove('on');
    document.body.style.overflow = '';
  }
  if (cartBtn) cartBtn.addEventListener('click', openCart);
  var mbOpen = document.getElementById('mbOpen');
  if (mbOpen) mbOpen.addEventListener('click', openCart);
  var openCart2 = document.getElementById('openCart2');
  if (openCart2) openCart2.addEventListener('click', openCart);
  var cartClose = document.getElementById('cartClose');
  if (cartClose) cartClose.addEventListener('click', closeCart);
  if (overlay) overlay.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  var clearBtn = document.getElementById('clearCart');
  if (clearBtn) clearBtn.addEventListener('click', function () {
    cart = {}; save(); renderCart();
  });

  /* ---------- send order ---------- */
  var sendBtn = document.getElementById('sendOrder');
  if (sendBtn) sendBtn.addEventListener('click', function () {
    var name = (document.getElementById('fName') || {}).value || '';
    var phone = (document.getElementById('fPhone') || {}).value || '';
    var addr = (document.getElementById('fAddr') || {}).value || '';
    var note = (document.getElementById('fNote') || {}).value || '';
    name = name.trim(); phone = phone.trim(); addr = addr.trim(); note = note.trim();

    var keys = Object.keys(cart);
    function bad(el, on) { if (el) el.classList.toggle('bad', on); }
    var errs = [];
    if (!keys.length) errs.push(lang() === 'en' ? 'Your cart is empty.' : 'السلة فاضية — ضيف أصناف الأول.');
    if (name.length < 2) { errs.push(lang() === 'en' ? 'Write your name.' : 'اكتب اسمك.'); bad(document.getElementById('fName'), true); }
    else bad(document.getElementById('fName'), false);
    var digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 8) { errs.push(lang() === 'en' ? 'Write a correct phone number.' : 'اكتب رقم تليفون صح.'); bad(document.getElementById('fPhone'), true); }
    else bad(document.getElementById('fPhone'), false);
    if (addr.length < 4) { errs.push(lang() === 'en' ? 'Write your address.' : 'اكتب عنوانك.'); bad(document.getElementById('fAddr'), true); }
    else bad(document.getElementById('fAddr'), false);

    if (errs.length) { if (errEl) errEl.textContent = errs.join(' '); return; }
    if (errEl) errEl.textContent = '';

    var lines = [];
    lines.push(lang() === 'en' ? 'New order from the Spicy Qutur website' : 'طلب جديد من موقع سبايسي قطور');
    lines.push('');
    keys.forEach(function (k) {
      var it = cart[k];
      lines.push('• ' + it.ar + ' × ' + it.qty);
    });
    lines.push('');
    lines.push((lang() === 'en' ? 'Items: ' : 'عدد الأصناف: ') + totalQty());
    lines.push(lang() === 'en' ? 'Price: to be confirmed on WhatsApp' : 'السعر: يتأكد على الواتساب');
    lines.push('');
    lines.push((lang() === 'en' ? 'Name: ' : 'الاسم: ') + name);
    lines.push((lang() === 'en' ? 'Phone: ' : 'التليفون: ') + phone);
    lines.push((lang() === 'en' ? 'Address: ' : 'العنوان: ') + addr);
    if (note) lines.push((lang() === 'en' ? 'Notes: ' : 'ملاحظات: ') + note);

    var url = 'https://wa.me/' + SHOP_WA + '?text=' + encodeURIComponent(lines.join('\n'));
    window.open(url, '_blank');
  });

  renderCart();
})();
