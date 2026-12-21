(function(){
  'use strict';
  var WA = '201558433636';
  var root = document.documentElement;
  var lang = localStorage.getItem('abuhanafi-lang') || 'ar';
  var theme = localStorage.getItem('abuhanafi-theme') || 'dark';
  var KEY = 'abuhanafi-cart-v1';
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e){ cart = []; }
  if (!Array.isArray(cart)) cart = [];

  function $(s,c){ return (c||document).querySelector(s); }
  function $$(s,c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); }
  function money(n){ return new Intl.NumberFormat('en-US',{maximumFractionDigits:0}).format(n); }
  function t(ar,en){ return lang==='en' ? en : ar; }
  function save(){ try{ localStorage.setItem(KEY, JSON.stringify(cart)); }catch(e){} }

  /* ---------- language ---------- */
  function applyLang(){
    root.setAttribute('data-lang', lang);
    root.setAttribute('lang', lang==='en' ? 'en' : 'ar-EG');
    root.setAttribute('dir', lang==='en' ? 'ltr' : 'rtl');
    var b = $('#lang');
    if (b) b.textContent = lang==='en' ? 'عربي' : 'EN';
    if (b) b.setAttribute('aria-label', lang==='en' ? 'اقرأ بالعربي' : 'Read in English');
    $$('.ar.blk, .en.blk').forEach(function(el){});
    render();
    renderMenuLabels();
  }
  function applyTheme(){
    root.setAttribute('data-theme', theme);
    var b = $('#theme');
    if (b) b.textContent = theme==='dark' ? '☀' : '◐';
    if (b) b.setAttribute('aria-label', theme==='dark' ? 'الوضع النهاري' : 'الوضع الليلي');
  }

  /* ---------- cart ---------- */
  function count(){ return cart.reduce(function(s,l){ return s+l.qty; },0); }
  function total(){ return cart.reduce(function(s,l){ return s+l.price*l.qty; },0); }
  function add(id, nameAr, nameEn, sizeAr, sizeEn, price){
    var key = id + '|' + sizeAr;
    var found = cart.filter(function(l){ return l.key===key; })[0];
    if (found) found.qty += 1;
    else cart.push({key:key, id:id, nameAr:nameAr, nameEn:nameEn, sizeAr:sizeAr, sizeEn:sizeEn, price:price, qty:1});
    save(); render(); flash();
  }
  function flash(){
    var b = $('#cartbtn'); if(!b) return;
    b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
  }
  function render(){
    var n = count(), sum = total();
    $$('[data-count]').forEach(function(e){ e.textContent = n; });
    $$('[data-total]').forEach(function(e){ e.textContent = money(sum); });
    var body = $('#cartbody');
    if (body){
      if (!cart.length){
        body.innerHTML = '<p class="empty">' + t('السلة فاضية. اختار من المنيو وابدأ الطلب.','Your cart is empty. Pick something from the menu.') + '</p>';
      } else {
        body.innerHTML = cart.map(function(l,i){
          var nm = t(l.nameAr, l.nameEn), sz = t(l.sizeAr, l.sizeEn);
          return '<div class="line">' +
            '<div><div class="nm">' + nm + '</div>' + (sz ? '<div class="csz">' + sz + '</div>' : '') + '</div>' +
            '<div class="pr">' + money(l.price*l.qty) + ' ' + t('ج.م','EGP') + '</div>' +
            '<div class="qty"><button type="button" data-q="-1" data-i="' + i + '" aria-label="' + t('أقل','less') + '">−</button><b>' + l.qty + '</b><button type="button" data-q="1" data-i="' + i + '" aria-label="' + t('أكتر','more') + '">+</button></div>' +
            '<button type="button" class="del" data-del="' + i + '">' + t('شيل','remove') + '</button>' +
            '</div>';
        }).join('');
      }
    }
    var send = $('#send');
    if (send) send.disabled = !cart.length;
    var mb = $('#mbtotal'); if (mb) mb.textContent = money(sum);
    var mbc = $('#mbcount'); if (mbc) mbc.textContent = n;
  }
  function renderMenuLabels(){
    $$('[data-price-label]').forEach(function(e){ e.textContent = t('ج.م','EGP'); });
  }

  function openCart(){
    $('#cart').classList.add('on');
    $('#scrim').classList.add('on');
    document.body.style.overflow = 'hidden';
    var x = $('#cart .x'); if (x) x.focus();
  }
  function closeCart(){
    $('#cart').classList.remove('on');
    $('#scrim').classList.remove('on');
    document.body.style.overflow = '';
  }

  function orderText(){
    var lines = cart.map(function(l){
      return '• ' + t(l.nameAr,l.nameEn) + (l.sizeAr ? ' (' + t(l.sizeAr,l.sizeEn) + ')' : '') + ' × ' + l.qty + ' = ' + (l.price*l.qty) + t(' ج.م',' EGP');
    });
    var name = ($('#cname')||{}).value || '';
    var addr = ($('#caddr')||{}).value || '';
    var note = ($('#cnote')||{}).value || '';
    var head = t('طلب من موقع مستر سلطع','New order from the Mr Saltaa website');
    var out = [head, '————————', lines.join('\n'), '————————',
      t('الإجمالي: ','Total: ') + total() + t(' ج.م',' EGP'),
      t('الاسم: ','Name: ') + name,
      t('العنوان: ','Address: ') + addr];
    if (note.trim()) out.push(t('ملاحظات: ','Notes: ') + note.trim());
    out.push(t('(التوصيل بيتحدد مع المحل حسب المنطقة)','(Delivery charge to be confirmed by the restaurant)'));
    return out.join('\n');
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function(e){
    var a = e.target.closest('[data-add]');
    if (a){
      add(a.getAttribute('data-id'), a.getAttribute('data-name-ar'), a.getAttribute('data-name-en'),
          a.getAttribute('data-size-ar')||'', a.getAttribute('data-size-en')||'', Number(a.getAttribute('data-price')));
      var old = a.getAttribute('data-html') || a.innerHTML;
      a.setAttribute('data-html', old);
      a.classList.add('done');
      a.innerHTML = t('اتضاف ✓','Added ✓');
      setTimeout(function(){ a.classList.remove('done'); a.innerHTML = old; }, 1100);
      return;
    }
    var q = e.target.closest('[data-q]');
    if (q){
      var i = Number(q.getAttribute('data-i')), d = Number(q.getAttribute('data-q'));
      cart[i].qty += d;
      if (cart[i].qty < 1) cart.splice(i,1);
      save(); render(); return;
    }
    var del = e.target.closest('[data-del]');
    if (del){ cart.splice(Number(del.getAttribute('data-del')),1); save(); render(); return; }
    if (e.target.closest('#cartbtn') || e.target.closest('#mbbtn')){ openCart(); return; }
    if (e.target.closest('#closecart') || e.target === $('#scrim')){ closeCart(); return; }
    if (e.target.closest('#lang')){ lang = lang==='en'?'ar':'en'; localStorage.setItem('abuhanafi-lang', lang); applyLang(); return; }
    if (e.target.closest('#theme')){ theme = theme==='dark'?'light':'dark'; localStorage.setItem('abuhanafi-theme', theme); applyTheme(); return; }
    if (e.target.closest('#burger')){ $('#nav').classList.toggle('open'); return; }
  });

  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') closeCart(); });

  $('#send').addEventListener('click', function(){
    var err = $('#cerr');
    var name = $('#cname').value.trim(), addr = $('#caddr').value.trim();
    if (!cart.length){ err.textContent = t('ضيف حاجة للسلة الأول.','Add something to the cart first.'); return; }
    if (name.length < 2){ err.textContent = t('اكتب اسمك عشان المحل يعرف يرد عليك.','Please add your name.'); $('#cname').focus(); return; }
    if (addr.length < 6){ err.textContent = t('اكتب العنوان بالتفصيل (الشارع وعلامة مميزة).','Please add your full address and a landmark.'); $('#caddr').focus(); return; }
    err.textContent = '';
    window.location.href = 'tel:' + WA;
  });

  var copyBtn = $('#copyorder');
  if (copyBtn){
    copyBtn.addEventListener('click', function(){
      var err = $('#cerr');
      if (!cart.length){ err.textContent = t('ضيف حاجة للسلة الأول.','Add something to the cart first.'); return; }
      var text = orderText();
      var done = function(){ err.textContent = t('اتنسخ ✓ — اقرأه للمحل في التليفون.','Copied ✓ — read it out to the shop on the phone.'); };
      if (navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(done, function(){ err.textContent = text; });
      } else { err.textContent = text; }
    });
  }

  /* ---------- menu search + tabs ---------- */
  var search = $('#q');
  if (search){
    search.addEventListener('input', function(){
      var v = search.value.trim().toLowerCase();
      var hits = 0;
      $$('.item').forEach(function(it){
        var hay = (it.getAttribute('data-search')||'').toLowerCase();
        var show = !v || hay.indexOf(v) !== -1;
        it.style.display = show ? '' : 'none';
        if (show) hits++;
      });
      $$('.cat').forEach(function(c){
        var any = $$('.item', c).some(function(it){ return it.style.display !== 'none'; });
        c.style.display = any ? '' : 'none';
      });
      var empty = $('#empty-hits');
      if (empty) empty.style.display = hits ? 'none' : 'block';
    });
  }
  var tabs = $$('.tab');
  tabs.forEach(function(tab){
    tab.addEventListener('click', function(){
      var id = tab.getAttribute('data-go');
      var target = document.getElementById(id);
      if (target) target.scrollIntoView({behavior:'smooth', block:'start'});
      tabs.forEach(function(x){ x.setAttribute('aria-selected', x===tab ? 'true':'false'); });
    });
  });
  if ('IntersectionObserver' in window){
    var spy = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting){
          tabs.forEach(function(x){ x.setAttribute('aria-selected', x.getAttribute('data-go')===en.target.id ? 'true':'false'); });
        }
      });
    }, {rootMargin:'-160px 0px -70% 0px', threshold:0});
    $$('.cat').forEach(function(c){ spy.observe(c); });

    var rev = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); rev.unobserve(en.target); } });
    }, {rootMargin:'0px 0px -8% 0px', threshold:.08});
    $$('.reveal').forEach(function(el){ rev.observe(el); });
  } else {
    $$('.reveal').forEach(function(el){ el.classList.add('in'); });
  }

  window.addEventListener('scroll', function(){
    var h = document.querySelector('header.site');
    if (h) h.classList.toggle('scrolled', window.scrollY > 8);
    var fab = document.querySelector('.fab'), heroEl = document.querySelector('.hero');
    if (fab && heroEl) fab.classList.toggle('on', window.scrollY > (heroEl.offsetHeight * 0.75));
  }, {passive:true});

  /* ---------- lightbox ---------- */
  var lb = $('#lightbox');
  if (lb){
    $$('.gal figure').forEach(function(f){
      f.addEventListener('click', function(){
        var img = f.querySelector('img');
        lb.querySelector('img').src = img.getAttribute('src');
        lb.querySelector('img').alt = img.getAttribute('alt') || '';
        lb.querySelector('p').textContent = f.getAttribute('data-cap') || img.getAttribute('alt') || '';
        if (lb.showModal) lb.showModal();
      });
    });
    lb.addEventListener('click', function(e){ if (e.target === lb) lb.close(); });
  }

  applyTheme(); applyLang(); render();
  if (location.hash === '#cart') openCart();
  document.addEventListener('DOMContentLoaded', function(){ render(); renderMenuLabels(); });
})();
