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
  var hasAdd = !!document.querySelector('[data-add]');
  if (!hasAdd) return;

  var drawer = document.createElement('div');
  drawer.className = 'cart-drawer';
  drawer.innerHTML =
    '<div class="cart-panel" role="dialog" aria-label="طلبك">' +
      '<div class="cart-head"><strong>طلبك</strong><button class="cart-x" aria-label="إغلاق">&times;</button></div>' +
      '<div class="cart-body"></div>' +
      '<div class="cart-foot"><div class="cart-sum"></div>' +
      '<a class="cart-go" href="#" target="_blank" rel="noopener">إرسال الطلب على واتساب</a>' +
      '<small>الطلب يوصلنا على واتساب للتأكيد والتوصيل.</small></div>' +
    '</div>';
  body.appendChild(drawer);

  var float = document.createElement('button');
  float.className = 'cart-float';
  float.innerHTML = '<span>طلبك</span><b class="cart-n">0</b>';
  body.appendChild(float);

  function money(n) { return n.toLocaleString('ar-EG') + ' ج.م'; }
  function count() { var t = 0; for (var k in cart) t += cart[k].q; return t; }

  function render() {
    var box = drawer.querySelector('.cart-body');
    var keys = Object.keys(cart);
    if (!keys.length) {
      box.innerHTML = '<p class="cart-empty">لسه مفيش حاجة في الطلب. اختار من القائمة وهتلاقيها هنا.</p>';
    } else {
      box.innerHTML = keys.map(function (k) {
        var it = cart[k];
        return '<div class="cart-row" data-k="' + k + '">' +
          '<div class="cart-t"><b>' + it.name + '</b><span>' + money(it.price) + '</span></div>' +
          '<div class="cart-q"><button data-m="-1">&minus;</button><span>' + it.q + '</span><button data-m="1">+</button></div>' +
          '</div>';
      }).join('');
    }
    var total = keys.reduce(function (s, k) { return s + cart[k].price * cart[k].q; }, 0);
    drawer.querySelector('.cart-sum').textContent = 'الإجمالي: ' + money(total);
    drawer.querySelector('.cart-n').textContent = count();
    float.classList.toggle('show', count() > 0);

    var lines = ['طلب من ' + BRAND + ':'];
    keys.forEach(function (k) { lines.push('• ' + cart[k].name + ' × ' + cart[k].q + ' = ' + money(cart[k].price * cart[k].q)); });
    if (keys.length) lines.push('الإجمالي: ' + money(total));
    drawer.querySelector('.cart-go').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
    save();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }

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
      float.classList.add('pulse');
      setTimeout(function () { float.classList.remove('pulse'); }, 420);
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
    if (e.target.closest('.cart-float')) { drawer.classList.add('open'); return; }
    if (e.target.closest('.cart-x') || e.target === drawer) { drawer.classList.remove('open'); }
  });

  render();
})();
