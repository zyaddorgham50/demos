/* ============================================================
   Zezenia — interactions
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const html = document.documentElement;
  if (location.search.indexOf('shot') > -1) html.classList.add('shot');

  /* ---------- language ---------- */
  const langBtn = $('#langBtn');
  function applyLang(lang) {
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    if (langBtn) langBtn.textContent = lang === 'ar' ? 'EN' : 'ع';
    try { localStorage.setItem('zz-lang', lang); } catch (e) {}
    renderCart();
  }
  let lang = 'ar';
  try { lang = localStorage.getItem('zz-lang') || 'ar'; } catch (e) {}
  if (langBtn) langBtn.addEventListener('click', () => {
    lang = html.getAttribute('lang') === 'ar' ? 'en' : 'ar';
    applyLang(lang);
  });

  /* ---------- theme ---------- */
  const themeBtn = $('#themeBtn');
  let theme = 'light';
  try { theme = localStorage.getItem('zz-theme') || 'light'; } catch (e) {}
  html.setAttribute('data-theme', theme);
  if (themeBtn) themeBtn.addEventListener('click', () => {
    theme = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', theme);
    try { localStorage.setItem('zz-theme', theme); } catch (e) {}
  });

  /* ---------- header ---------- */
  const hdr = $('#hdr');
  const fab = $('#cartFab');
  function onScroll() {
    const y = window.scrollY || 0;
    if (hdr) hdr.classList.toggle('scrolled', y > 30);
    if (fab) fab.classList.toggle('show', y > 520 || totalQty() > 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- nav ---------- */
  const navBtn = $('#navBtn');
  const navMain = $('#navMain');
  if (navBtn) navBtn.addEventListener('click', () => {
    navBtn.classList.toggle('open');
    navMain.classList.toggle('open');
  });
  $$('#navMain a').forEach(a => a.addEventListener('click', () => {
    navBtn && navBtn.classList.remove('open');
    navMain && navMain.classList.remove('open');
  }));

  /* ---------- reveal ---------- */
  const items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    items.forEach((el, i) => {
      el.style.transitionDelay = (Math.min(i % 3, 3) * 90) + 'ms';
      io.observe(el);
    });
  } else {
    items.forEach(el => el.classList.add('in'));
  }

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 2400);
  }

  /* ---------- cart ---------- */
  const PRODUCTS = {
    o1: { ar: 'بقلاوة بالفستق', en: 'Pistachio baklava', uar: 'كيلو', uen: 'kg' },
    o2: { ar: 'تشكيلة مشكّلة', en: 'Mixed selection', uar: 'كيلو', uen: 'kg' },
    o3: { ar: 'أصابع بالفستق', en: 'Pistachio fingers', uar: 'كيلو', uen: 'kg' },
    o4: { ar: 'بقلاوة سادة', en: 'Classic baklava', uar: 'كيلو', uen: 'kg' },
    o5: { ar: 'كنافة بالكريمة', en: 'Konafa with cream', uar: 'كيلو', uen: 'kg' },
    o6: { ar: 'بسبوسة بالسمن البلدي', en: 'Basbousa in ghee', uar: 'كيلو', uen: 'kg' },
    w1: { ar: 'إكلير مشكّل', en: 'Assorted éclairs', uar: 'قطعة', uen: 'piece' },
    w2: { ar: 'إكلير شوكولاتة', en: 'Chocolate éclair', uar: 'قطعة', uen: 'piece' },
    w3: { ar: 'إكلير بالكريمة البيضاء', en: 'White cream éclair', uar: 'قطعة', uen: 'piece' },
    w4: { ar: 'تارت فواكه', en: 'Fruit tartlets', uar: 'قطعة', uen: 'piece' },
    w5: { ar: 'تشيز كيك', en: 'Cheesecake', uar: 'قطعة', uen: 'piece' },
    w6: { ar: 'تارت فراولة', en: 'Strawberry tart', uar: 'قطعة', uen: 'piece' }
  };

  let cart = {};
  try { cart = JSON.parse(localStorage.getItem('zz-cart') || '{}') || {}; } catch (e) { cart = {}; }

  function saveCart() {
    try { localStorage.setItem('zz-cart', JSON.stringify(cart)); } catch (e) {}
  }
  function totalQty() {
    return Object.values(cart).reduce((a, b) => a + b, 0);
  }
  function isAr() { return html.getAttribute('lang') === 'ar'; }

  const drawer = $('#drawer');
  const scrim = $('#scrim');
  const drawerList = $('#drawerList');
  const drawerEmpty = $('#drawerEmpty');
  const countEl = $('#cartCount');
  const fabCount = $('#fabCount');

  function renderCart() {
    const qty = totalQty();
    if (countEl) countEl.textContent = qty;
    if (fabCount) fabCount.textContent = qty;
    if (fab) fab.classList.toggle('show', qty > 0 || window.scrollY > 520);
    if (!drawerList) return;
    const ids = Object.keys(cart).filter(id => cart[id] > 0);
    drawerList.innerHTML = '';
    if (drawerEmpty) drawerEmpty.hidden = ids.length > 0;
    ids.forEach(id => {
      const p = PRODUCTS[id];
      if (!p) return;
      const row = document.createElement('div');
      row.className = 'd-item';
      row.innerHTML =
        '<div><div class="d-name">' + (isAr() ? p.ar : p.en) + '</div>' +
        '<div class="d-unit">' + (isAr() ? p.uar : p.uen) + '</div></div>' +
        '<div class="qty"><button data-act="minus" data-id="' + id + '" aria-label="less">−</button>' +
        '<span>' + cart[id] + '</span>' +
        '<button data-act="plus" data-id="' + id + '" aria-label="more">+</button></div>';
      drawerList.appendChild(row);
    });
    $$('[data-act]', drawerList).forEach(b => b.addEventListener('click', () => {
      const id = b.getAttribute('data-id');
      const act = b.getAttribute('data-act');
      cart[id] = (cart[id] || 0) + (act === 'plus' ? 1 : -1);
      if (cart[id] <= 0) delete cart[id];
      saveCart();
      renderCart();
    }));
  }

  $$('.add').forEach(btn => btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-id');
    cart[id] = (cart[id] || 0) + 1;
    saveCart();
    renderCart();
    btn.classList.add('done');
    const old = btn.innerHTML;
    btn.innerHTML = isAr() ? 'اتضاف ✓' : 'Added ✓';
    setTimeout(() => { btn.classList.remove('done'); btn.innerHTML = old; }, 1300);
    toast(isAr() ? 'اتضاف للطلب' : 'Added to your order');
  }));

  function openDrawer() {
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    if (scrim) scrim.hidden = false;
  }
  function closeDrawer() {
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    if (scrim) scrim.hidden = true;
  }
  const cartBtn = $('#cartBtn');
  if (cartBtn) cartBtn.addEventListener('click', openDrawer);
  if (fab) fab.addEventListener('click', openDrawer);
  const drawerX = $('#drawerX');
  if (drawerX) drawerX.addEventListener('click', closeDrawer);
  if (scrim) scrim.addEventListener('click', () => { closeDrawer(); closeNav(); });
  function closeNav() {
    navBtn && navBtn.classList.remove('open');
    navMain && navMain.classList.remove('open');
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); closeNav(); } });

  function orderText() {
    const ids = Object.keys(cart).filter(id => cart[id] > 0);
    const lines = [];
    if (isAr()) {
      lines.push('طلب من موقع زيزينيا — قطور');
      lines.push('');
      ids.forEach(id => {
        const p = PRODUCTS[id];
        lines.push('• ' + p.ar + ' — ' + cart[id] + ' ' + p.uar);
      });
      lines.push('');
      lines.push('محتاج أعرف السعر الإجمالي وميعاد الاستلام.');
      lines.push('الفرع: (ميدان الساعة / البريد)');
    } else {
      lines.push('Order from the Zezenia site — Qutur');
      lines.push('');
      ids.forEach(id => {
        const p = PRODUCTS[id];
        lines.push('• ' + p.en + ' — ' + cart[id] + ' ' + p.uen);
      });
      lines.push('');
      lines.push('Please confirm the total and the collection time.');
      lines.push('Branch: (clock square / post office)');
    }
    return lines.join('\n');
  }

  const copyOrder = $('#copyOrder');
  if (copyOrder) copyOrder.addEventListener('click', () => {
    if (totalQty() === 0) { toast(isAr() ? 'الطلب فاضي' : 'Your order is empty'); return; }
    copy(orderText(), isAr() ? 'الطلب اتنسخ — ابعته لنا على فيسبوك أو اقرأه في التليفون' : 'Order copied — send it on Facebook or read it over the phone');
  });

  function copy(text, okMsg) {
    const done = () => toast(okMsg);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else { fallback(); }
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast(text); }
      document.body.removeChild(ta);
    }
  }

  /* ---------- occasion form ---------- */
  const occForm = $('#occForm');
  const occOut = $('#occOut');
  const occText = $('#occText');
  if (occForm) occForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const typeSel = $('#occType');
    const type = isAr() ? typeSel.value : (typeSel.options[typeSel.selectedIndex].dataset.en || typeSel.value);
    const date = $('#occDate').value;
    const guests = $('#occCount').value;
    const note = $('#occNote').value.trim();
    const L = [];
    if (isAr()) {
      L.push('حجز مناسبة — زيزينيا، قطور');
      L.push('');
      L.push('المناسبة: ' + type);
      if (date) L.push('التاريخ: ' + date);
      if (guests) L.push('عدد الضيوف: ' + guests);
      if (note) L.push('تفاصيل: ' + note);
      L.push('');
      L.push('محتاج أعرف المتاح والسعر وميعاد الاستلام.');
    } else {
      L.push('Occasion booking — Zezenia, Qutur');
      L.push('');
      L.push('Occasion: ' + type);
      if (date) L.push('Date: ' + date);
      if (guests) L.push('Guests: ' + guests);
      if (note) L.push('Details: ' + note);
      L.push('');
      L.push('Please confirm availability, price and collection time.');
    }
    occText.textContent = L.join('\n');
    occOut.hidden = false;
    occOut.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  const occCopy = $('#occCopy');
  if (occCopy) occCopy.addEventListener('click', () => {
    copy(occText.textContent, isAr() ? 'رسالة الحجز اتنسخت' : 'Booking message copied');
  });

  /* ---------- smooth anchor offset ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', (ev) => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const t = document.querySelector(id);
    if (!t) return;
    ev.preventDefault();
    const top = t.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: 'smooth' });
  }));

  applyLang(lang);
  renderCart();
  onScroll();
})();
