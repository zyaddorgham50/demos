/* COAL & EMBER — behaviour */
(function () {
  'use strict';
  var KEY = 'ce-cart-' + (document.body.getAttribute('data-shop') || 'x');
  var CART = {};
  try { CART = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { CART = {}; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- cart ---------- */
  function count() { var n = 0; for (var k in CART) n += CART[k].q || 0; return n; }
  function total() { var t = 0; for (var k in CART) t += (CART[k].p || 0) * (CART[k].q || 0); return t; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(CART)); } catch (e) {} }

  function paint() {
    var n = count();
    $$('[data-count]').forEach(function (el) {
      el.textContent = n;
      if (n === 0) el.setAttribute('hidden', ''); else el.removeAttribute('hidden');
    });
    var items = $('#cartItems'), tot = $('#cartTotal');
    if (items) {
      var keys = Object.keys(CART);
      if (!keys.length) { items.innerHTML = '<p class="empty">السلة فاضية — اضغط + جنب أي صنف.</p>'; }
      else {
        items.innerHTML = keys.map(function (k) {
          var it = CART[k];
          return '<div class="li" data-k="' + k.replace(/"/g, '&quot;') + '">' +
            '<div><b>' + it.n + '</b>' + (it.p ? '<div class="mono" style="letter-spacing:0;text-transform:none">' + it.p + ' ج.م — سعر تقديري</div>' : '') +
            '<div class="q"><button data-dec type="button" aria-label="تقليل">−</button><span>' + it.q + '</span>' +
            '<button data-inc type="button" aria-label="زيادة">+</button></div></div>' +
            '<button class="rm" data-rm type="button">حذف</button></div>';
        }).join('');
      }
    }
    if (tot) tot.textContent = total() + ' ج.م';
  }

  function toast(msg) {
    var t = $('#toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  function add(id, name, price, qty) {
    if (!CART[id]) CART[id] = { n: name, p: price || 0, q: 0 };
    CART[id].q += (qty || 1);
    save(); paint(); toast('اتضاف: ' + name);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]');
    if (a) {
      e.preventDefault();
      add(a.getAttribute('data-add'), a.getAttribute('data-name') || 'صنف',
        parseInt(a.getAttribute('data-price') || '0', 10),
        parseInt(a.getAttribute('data-qty') || '1', 10));
      return;
    }
    var inc = e.target.closest('[data-inc]'), dec = e.target.closest('[data-dec]'), rm = e.target.closest('[data-rm]');
    var li = e.target.closest('.li');
    if (li) {
      var k = li.getAttribute('data-k');
      if (inc) { CART[k].q++; save(); paint(); }
      if (dec) { CART[k].q--; if (CART[k].q <= 0) delete CART[k]; save(); paint(); }
      if (rm) { delete CART[k]; save(); paint(); }
    }
  });

  /* ---------- drawer ---------- */
  var drawer = $('#drawer'), scrim = $('#scrim');
  function openCart() {
    if (!drawer) return;
    drawer.classList.add('on'); scrim && scrim.classList.add('on');
    document.documentElement.style.overflow = 'hidden';
    var f = drawer.querySelector('a,button'); f && f.focus({ preventScroll: true });
  }
  function closeCart() {
    if (!drawer) return;
    drawer.classList.remove('on'); scrim && scrim.classList.remove('on');
    document.documentElement.style.overflow = '';
  }
  $$('[data-open-cart]').forEach(function (b) { b.addEventListener('click', openCart); });
  $$('[data-close-cart]').forEach(function (b) { b.addEventListener('click', closeCart); });
  scrim && scrim.addEventListener('click', closeCart);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeCart(); closeSheet(); } });

  /* ---------- fullscreen nav ---------- */
  var sheet = $('#sheet'), burger = $('#burger');
  function closeSheet() { sheet && sheet.classList.remove('on'); burger && burger.classList.remove('on'); }
  burger && burger.addEventListener('click', function () {
    var on = sheet.classList.toggle('on');
    burger.classList.toggle('on', on);
    if (on) { $$('#sheet a').forEach(function (a, i) { a.style.transitionDelay = (0.05 + i * 0.045) + 's'; }); }
  });

  /* ---------- theme ---------- */
  var TKEY = 'ce-theme';
  var saved = null; try { saved = localStorage.getItem(TKEY); } catch (e) {}
  if (saved) document.documentElement.setAttribute('data-theme', saved);
  $$('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      var next = cur === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(TKEY, next); } catch (e) {}
    });
  });

  /* ---------- reveal ---------- */
  var rvs = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    rvs.forEach(function (el) { io.observe(el); });
  } else { rvs.forEach(function (el) { el.classList.add('in'); }); }
  window.addEventListener('load', function () { setTimeout(function () { rvs.forEach(function (el) { el.classList.add('in'); }); }, 1400); });

  /* ---------- counters ---------- */
  var counters = $$('[data-to]');
  function land(c) {
    var v = parseInt(c.getAttribute('data-to'), 10) || 0, suf = c.getAttribute('data-suffix') || '';
    if (c.textContent.replace(/[^0-9]/g, '') === String(v)) return;
    c.textContent = v + suf;
  }
  if (counters.length) {
    if ('IntersectionObserver' in window) {
      var co = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting) return;
          var el = en.target, v = parseInt(el.getAttribute('data-to'), 10) || 0,
            suf = el.getAttribute('data-suffix') || '', t0 = performance.now(), dur = 1100;
          function step(t) {
            var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
            el.textContent = Math.round(v * e) + suf;
            if (k < 1) requestAnimationFrame(step); else el.textContent = v + suf;
          }
          requestAnimationFrame(step);
          co.unobserve(el);
        });
      }, { threshold: 0.4 });
      counters.forEach(function (c) { co.observe(c); });
    }
    window.addEventListener('load', function () { setTimeout(function () { counters.forEach(land); }, 1500); });
  }

  /* ---------- parallax ---------- */
  var px = $$('[data-parallax]');
  if (px.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        px.forEach(function (el) {
          var sp = parseFloat(el.getAttribute('data-parallax')) || 0.12;
          var r = el.getBoundingClientRect();
          var d = (r.top + r.height / 2 - innerHeight / 2) * -sp;
          el.style.setProperty('--py', d.toFixed(1) + 'px');
        });
        var doc = document.documentElement;
        var p = doc.scrollTop / Math.max(1, doc.scrollHeight - innerHeight);
        var bar = $('#prog'); if (bar) bar.style.width = (p * 100).toFixed(2) + '%';
        var top = $('.bar'); if (top) top.classList.toggle('stuck', doc.scrollTop > 20);
        ticking = false;
      });
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- hover preview ---------- */
  var peek = $('#peek');
  if (peek) {
    var pimg = peek.querySelector('img');
    document.addEventListener('mousemove', function (e) {
      if (peek.classList.contains('on')) { peek.style.left = e.clientX + 'px'; peek.style.top = e.clientY + 'px'; }
    });
    $$('[data-peek]').forEach(function (r) {
      r.addEventListener('mouseenter', function () {
        var src = r.getAttribute('data-peek');
        if (!src) return;
        pimg.src = src; peek.classList.add('on');
      });
      r.addEventListener('mouseleave', function () { peek.classList.remove('on'); });
    });
  }

  /* ---------- gallery lightbox ---------- */
  var lb = $('#lb');
  if (lb) {
    $$('.mas a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        lb.querySelector('img').src = a.getAttribute('href');
        lb.classList.add('on');
      });
    });
    lb.addEventListener('click', function () { lb.classList.remove('on'); });
  }

  /* ---------- order form -> whatsapp ---------- */
  var form = $('#orderForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var wa = form.getAttribute('data-wa');
      var name = (form.querySelector('[name=name]') || {}).value || '';
      var place = (form.querySelector('[name=place]') || {}).value || '';
      var txt = 'طلب من الموقع\nالاسم: ' + name + '\nالمكان: ' + place + '\n';
      for (var k in CART) txt += '- ' + CART[k].n + ' ×' + CART[k].q + ' (' + (CART[k].p * CART[k].q) + ' ج.م سعر تقديري)\n';
      txt += 'الإجمالي التقديري: ' + total() + ' ج.م';
      window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(txt), '_blank');
    });
  }

  paint();
})();
