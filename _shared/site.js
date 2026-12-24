/* shared behaviour: reveal, nav, counters, cart -> WhatsApp */
(function () {
  var body = document.body;
  var WA = (body.getAttribute('data-wa') || '').replace(/[^0-9]/g, '');
  var BRAND = body.getAttribute('data-brand') || document.title;
  var KEY = 'cart:' + location.pathname;

  /* ---------- reveal on scroll ---------- */
  var io = ('IntersectionObserver' in window)
    ? new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
        });
      }, { threshold: 0.14, rootMargin: '0px 0px -40px 0px' })
    : null;
  function bindReveal(root) {
    (root || document).querySelectorAll('.reveal:not(.in)').forEach(function (el) {
      if (io) io.observe(el); else el.classList.add('in');
    });
  }
  bindReveal(document);

  /* ---------- nav ---------- */
  var burger = document.querySelector('.burger');
  var nav = document.querySelector('nav.links');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      nav.classList.toggle('open');
      burger.classList.toggle('on');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') { nav.classList.remove('open'); burger.classList.remove('on'); }
    });
  }
  var hdr = document.querySelector('header.site');
  if (hdr) {
    addEventListener('scroll', function () {
      hdr.classList.toggle('stuck', scrollY > 40);
    }, { passive: true });
  }

  /* ---------- counters ---------- */
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    var started = false;
    var ob = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || started) return;
        started = true;
        var t0 = performance.now(), dur = 1400;
        (function step(t) {
          var p = Math.min(1, (t - t0) / dur);
          var v = Math.round(target * (1 - Math.pow(1 - p, 3)));
          el.textContent = v.toLocaleString('ar-EG') + suffix;
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.5 });
    ob.observe(el);
  });

  /* ---------- cart ---------- */
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cart = {}; }
  if (!document.querySelector('[data-add]')) return;

  var CART_SVG = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.6"/><circle cx="18" cy="20" r="1.6"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.6L21 7H6"/></svg>';

  var drawer = document.createElement('div');
  drawer.className = 'cart-drawer';
  drawer.innerHTML =
    '<div class="cart-panel" role="dialog" aria-modal="true" aria-label="سلة الطلب">' +
      '<div class="cart-head"><strong>سلة الطلب</strong><button class="cart-x" aria-label="إغلاق السلة">&times;</button></div>' +
      '<div class="cart-body"></div>' +
      '<div class="cart-foot"><div class="cart-sum"></div>' +
      '<a class="cart-go" href="#" target="_blank" rel="noopener">إرسال الطلب على واتساب</a>' +
      '<small>الطلب يوصلنا على واتساب للتأكيد والتوصيل.</small></div>' +
    '</div>';
  drawer.style.zIndex = '9999';
  document.body.appendChild(drawer);

  var float = document.createElement('button');
  float.type = 'button';
  float.className = 'cart-float show';
  float.style.cssText = 'position:fixed;z-index:9998;inset-inline-start:14px;bottom:calc(14px + env(safe-area-inset-bottom, 0px));display:inline-flex;align-items:center;gap:8px;';
  float.setAttribute('aria-label', 'افتح سلة الطلب');
  float.innerHTML = '<span class="cart-ico">' + CART_SVG + '</span><span class="cart-lbl">سلة الطلب</span><b class="cart-n">0</b>';
  document.body.appendChild(float);

  /* header cart button: visible from the very first pixel */
  var headBar = document.querySelector('header.site .bar') || document.querySelector('header .bar') || document.querySelector('.bar');
  if (headBar) {
    var hb = document.createElement('button');
    hb.type = 'button';
    hb.className = 'cart-head-btn';
    hb.setAttribute('aria-label', 'سلة الطلب');
    hb.style.cssText = 'position:relative;display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;flex:0 0 auto;border-radius:50%;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;padding:0;';
    hb.innerHTML = CART_SVG + '<b class="cart-n2" style="position:absolute;top:-3px;inset-inline-end:-3px;min-width:19px;height:19px;border-radius:10px;background:#d94f2b;color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;font-family:Cairo,sans-serif;line-height:1">0</b>';
    var burger = headBar.querySelector('.burger');
    if (burger && burger.parentNode) burger.parentNode.insertBefore(hb, burger);
    else headBar.appendChild(hb);
    hb.addEventListener('click', function (e) { e.preventDefault(); openCart(); });
  }

  function money(n) { return n.toLocaleString('ar-EG') + ' ج.م'; }
  function count() { var t = 0; for (var k in cart) t += cart[k].q; return t; }

  function render() {
    var box = drawer.querySelector('.cart-body');
    var keys = Object.keys(cart);
    if (!keys.length) {
      box.innerHTML = '<p class="cart-empty">السلة فاضية. اضغط «أضف للطلب» على أي صنف وهتلاقيه هنا.</p>';
    } else {
      box.innerHTML = keys.map(function (k) {
        var it = cart[k];
        return '<div class="cart-row" data-k="' + k + '">' +
          '<div class="cart-t"><b>' + it.name + '</b><span>' + money(it.price) + '</span></div>' +
          '<div class="cart-q"><button type="button" data-m="-1" aria-label="أنقص">&minus;</button><span>' + it.q + '</span><button type="button" data-m="1" aria-label="أزيد">+</button></div>' +
          '</div>';
      }).join('');
    }
    var total = keys.reduce(function (s, k) { return s + cart[k].price * cart[k].q; }, 0);
    drawer.querySelector('.cart-sum').textContent = keys.length ? 'الإجمالي: ' + money(total) : 'مفيش أصناف في السلة';
    float.querySelector('.cart-n').textContent = count();
    var n2 = document.querySelector('.cart-n2');
    if (n2) n2.textContent = count();
    float.classList.toggle('pulse', count() > 0);

    var lines = ['طلب من ' + BRAND + ':'];
    keys.forEach(function (k) { lines.push('• ' + cart[k].name + ' × ' + cart[k].q + ' = ' + money(cart[k].price * cart[k].q)); });
    if (keys.length) lines.push('الإجمالي: ' + money(total));
    drawer.querySelector('.cart-go').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
    drawer.querySelector('.cart-go').style.opacity = keys.length ? '1' : '.55';
    save();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function openCart() { drawer.classList.add('open'); document.documentElement.style.overflow = 'hidden'; }
  function closeCart() { drawer.classList.remove('open'); document.documentElement.style.overflow = ''; }

  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) {
      e.preventDefault();
      var name = add.getAttribute('data-add');
      var price = parseFloat(add.getAttribute('data-price') || '0');
      var k = name + '|' + price;
      cart[k] = cart[k] || { name: name, price: price, q: 0 };
      cart[k].q++;
      render();
      add.textContent = 'تمت الإضافة ✓';
      setTimeout(function () { add.textContent = add.getAttribute('data-label') || 'أضف للطلب'; }, 1200);
      return;
    }
    var m = e.target.closest('[data-m]');
    if (m) {
      var row = m.closest('.cart-row');
      var key = row.getAttribute('data-k');
      if (cart[key]) {
        cart[key].q += parseInt(m.getAttribute('data-m'), 10);
        if (cart[key].q <= 0) delete cart[key];
        render();
      }
      return;
    }
    if (e.target.closest('.cart-float')) { openCart(); return; }
    if (e.target.closest('.cart-x') || e.target === drawer) { closeCart(); }
  });

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeCart(); });

  document.querySelectorAll('[data-add]').forEach(function (b) {
    if (!b.getAttribute('data-label')) b.setAttribute('data-label', b.textContent.trim());
  });

  render();
})();
