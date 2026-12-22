(function () {
  var root = document.documentElement;
  var THEME_KEY = 'spicy-theme';
  var LANG_KEY = 'spicy-lang';
  var CART_KEY = 'spicy-cart-v1';
  var SHOP_WA = '201034369106';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      goSlide(index, true);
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

  /* ---------- reveal ---------- */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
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

  /* ---------- card stagger ---------- */
  var cards = document.querySelectorAll('.menu-panel .dish, .picks-grid .pick, .why-grid .why-card, .rev-grid .rev-card, .gal-grid figure, .story-num');
  function showCards(list) {
    list.forEach(function (el, i) {
      if (reduce) { el.classList.add('is-in'); return; }
      setTimeout(function () { el.classList.add('is-in'); }, i * 70);
    });
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io2.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
    cards.forEach(function (el) { io2.observe(el); });
  } else { cards.forEach(function (el) { el.classList.add('is-in'); }); }

  /* ---------- count-up ---------- */
  var nums = document.querySelectorAll('.hero-facts b, .story-stats b');
  function countUp(el) {
    var raw = (el.textContent || '').trim();
    if (!/^\d+$/.test(raw)) return;
    var target = parseInt(raw, 10);
    if (reduce || target === 0) return;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 900, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step); else el.textContent = String(target);
    }
    el.textContent = '0';
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window && !reduce) {
    var io3 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { countUp(en.target); io3.unobserve(en.target); } });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io3.observe(el); });
  }

  /* ---------- menu tabs ---------- */
  var tabs = document.querySelectorAll('.tab');
  var panels = document.querySelectorAll('.menu-panel');
  function show(cat) {
    tabs.forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-cat') === cat); });
    panels.forEach(function (p) {
      var on = p.getAttribute('data-panel') === cat;
      p.classList.toggle('is-on', on);
      if (on) showCards([].slice.call(p.querySelectorAll('.dish')));
    });
  }
  tabs.forEach(function (x) { x.addEventListener('click', function () { show(x.getAttribute('data-cat')); }); });
  document.querySelectorAll('[data-cat-link]').forEach(function (a) {
    a.addEventListener('click', function () {
      var c = a.getAttribute('data-cat-link');
      if (c) setTimeout(function () { show(c); }, 60);
    });
  });

  /* ---------- hero parallax ---------- */
  var heroImg = document.getElementById('heroImg');
  if (heroImg && !reduce) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      if (y < 900) heroImg.style.transform = 'translateY(' + (y * 0.07) + 'px) scale(1.04)';
    }, { passive: true });
  }

  /* ---------- slider ---------- */
  var track = document.getElementById('sliderTrack');
  var box = document.getElementById('sliderBox');
  var slides = track ? [].slice.call(track.querySelectorAll('.slide')) : [];
  var dotsWrap = document.getElementById('sliderDots');
  var bar = document.getElementById('sliderBar');
  var index = 0, timer = null, playing = !reduce;
  var DELAY = 5000;

  function rtl() { return root.getAttribute('dir') !== 'ltr'; }

  function goSlide(i, instant) {
    if (!track || !slides.length) return;
    index = (i + slides.length) % slides.length;
    var factor = rtl() ? 1 : -1;
    if (instant) track.style.transition = 'none';
    track.style.transform = 'translateX(' + (index * 100 * factor) + '%)';
    if (instant) { void track.offsetWidth; track.style.transition = ''; }
    slides.forEach(function (s, n) { s.classList.toggle('is-on', n === index); });
    if (dotsWrap) {
      [].slice.call(dotsWrap.children).forEach(function (d, n) {
        d.classList.toggle('on', n === index);
        d.setAttribute('aria-selected', n === index ? 'true' : 'false');
      });
    }
    restartBar();
  }

  function restartBar() {
    if (!bar) return;
    bar.classList.remove('run');
    void bar.offsetWidth;
    if (playing) bar.classList.add('run');
  }

  function play() {
    if (!playing) return;
    clearInterval(timer);
    timer = setInterval(function () { goSlide(index + 1); }, DELAY);
    restartBar();
  }
  function pause() { clearInterval(timer); if (bar) bar.classList.remove('run'); }

  if (track && slides.length) {
    if (dotsWrap) {
      slides.forEach(function (s, n) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', (n + 1) + '');
        b.addEventListener('click', function () { goSlide(n); play(); });
        dotsWrap.appendChild(b);
      });
    }
    var prev = document.getElementById('slPrev');
    var next = document.getElementById('slNext');
    if (prev) prev.addEventListener('click', function () { goSlide(index - 1); play(); });
    if (next) next.addEventListener('click', function () { goSlide(index + 1); play(); });

    if (box) {
      box.addEventListener('mouseenter', pause);
      box.addEventListener('mouseleave', play);
      box.addEventListener('focusin', pause);
      box.addEventListener('focusout', play);
    }
    document.addEventListener('keydown', function (e) {
      if (!box || document.activeElement === document.body) return;
      if (!box.contains(document.activeElement)) return;
      if (e.key === 'ArrowRight') { goSlide(rtl() ? index - 1 : index + 1); }
      if (e.key === 'ArrowLeft') { goSlide(rtl() ? index + 1 : index - 1); }
    });

    /* swipe / drag */
    var sx = 0, sy = 0, dragging = false;
    box.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.slider-arrow, .slider-dots')) return;
      dragging = true; sx = e.clientX; sy = e.clientY; pause();
    });
    box.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goSlide(index + 1); else goSlide(index - 1);
      }
      play();
    });
    box.addEventListener('pointercancel', function () { dragging = false; play(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause(); else play();
    });

    goSlide(0, true);
    play();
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
  function totalQty() { var n = 0; Object.keys(cart).forEach(function (k) { n += cart[k].qty; }); return n; }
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
        '<div class="qty"><button type="button" data-act="minus" aria-label="أقل">−</button><b>' + it.qty + '</b>' +
        '<button type="button" data-act="plus" aria-label="أكتر">+</button></div>' +
        '<button class="ci-del" type="button" data-act="del">' + (lang() === 'en' ? 'remove' : 'امسح') + '</button></div>';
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
      if (btn.classList.contains('done')) return;
      var old = btn.innerHTML;
      btn.classList.add('done');
      btn.innerHTML = '<span class="ar">تمت الإضافة ✓</span><span class="en">Added ✓</span>';
      setTimeout(function () { btn.classList.remove('done'); btn.innerHTML = old; }, 1200);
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
    pause();
  }
  function closeCart() {
    if (!cartEl) return;
    cartEl.classList.remove('on');
    if (overlay) overlay.classList.remove('on');
    document.body.style.overflow = '';
    play();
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
  if (clearBtn) clearBtn.addEventListener('click', function () { cart = {}; save(); renderCart(); });

  /* ---------- send order ---------- */
  var sendBtn = document.getElementById('sendOrder');
  if (sendBtn) sendBtn.addEventListener('click', function () {
    var nameEl = document.getElementById('fName'), phoneEl = document.getElementById('fPhone'),
        addrEl = document.getElementById('fAddr'), noteEl = document.getElementById('fNote');
    var name = (nameEl && nameEl.value || '').trim();
    var phone = (phoneEl && phoneEl.value || '').trim();
    var addr = (addrEl && addrEl.value || '').trim();
    var note = (noteEl && noteEl.value || '').trim();
    var keys = Object.keys(cart);
    function bad(el, on) { if (el) el.classList.toggle('bad', on); }
    var errs = [];
    if (!keys.length) errs.push(lang() === 'en' ? 'Your cart is empty.' : 'السلة فاضية — ضيف أصناف الأول.');
    if (name.length < 2) { errs.push(lang() === 'en' ? 'Write your name.' : 'اكتب اسمك.'); bad(nameEl, true); } else bad(nameEl, false);
    var digits = phone.replace(/[^0-9]/g, '');
    if (digits.length < 8) { errs.push(lang() === 'en' ? 'Write a correct phone number.' : 'اكتب رقم تليفون صح.'); bad(phoneEl, true); } else bad(phoneEl, false);
    if (addr.length < 4) { errs.push(lang() === 'en' ? 'Write your address.' : 'اكتب عنوانك.'); bad(addrEl, true); } else bad(addrEl, false);
    if (errs.length) { if (errEl) errEl.textContent = errs.join(' '); return; }
    if (errEl) errEl.textContent = '';

    var lines = [];
    lines.push(lang() === 'en' ? 'New order from the Spicy Qutur website' : 'طلب جديد من موقع سبايسي قطور');
    lines.push('');
    keys.forEach(function (k) { lines.push('• ' + cart[k].ar + ' × ' + cart[k].qty); });
    lines.push('');
    lines.push((lang() === 'en' ? 'Items: ' : 'عدد الأصناف: ') + totalQty());
    lines.push(lang() === 'en' ? 'Price: to be confirmed on WhatsApp' : 'السعر: يتأكد على الواتساب');
    lines.push('');
    lines.push((lang() === 'en' ? 'Name: ' : 'الاسم: ') + name);
    lines.push((lang() === 'en' ? 'Phone: ' : 'التليفون: ') + phone);
    lines.push((lang() === 'en' ? 'Address: ' : 'العنوان: ') + addr);
    if (note) lines.push((lang() === 'en' ? 'Notes: ' : 'ملاحظات: ') + note);
    window.open('https://wa.me/' + SHOP_WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank');
  });

  renderCart();
})();
