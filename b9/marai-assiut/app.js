(function(){
  var KEY='marai-assiut-cart', TKEY='marai-assiut-theme', WA='201006687625', NAME='مشويات محمود مرعي', CTA='whatsapp';
  var CART={};
  try{CART=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){CART={}}

  /* ---------- theme ---------- */
  function setTheme(t){document.documentElement.setAttribute('data-theme',t);
    try{localStorage.setItem(TKEY,t)}catch(e){}
    }
  var saved=null; try{saved=localStorage.getItem(TKEY)}catch(e){}
  if(saved)setTheme(saved);
  document.addEventListener('click',function(e){
    if(e.target.closest('[data-theme-toggle]')){var cur=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';setTheme(cur);return}
  });

  /* ---------- cart ---------- */
  function save(){try{localStorage.setItem(KEY,JSON.stringify(CART))}catch(e){}}
  function count(){var n=0;for(var k in CART)n+=CART[k].q||0;return n}
  function money(v){return v?v+' ج':'السعر على واتساب'}
  function total(){var t=0;for(var k in CART){if(CART[k].p)t+=CART[k].p*CART[k].q}return t}
  function render(){
    var n=count();
    document.querySelectorAll('[data-count]').forEach(function(el){el.textContent=n;if(el.hasAttribute('hidden')||n===0){el.hidden=n===0}else{el.hidden=false}});
    var box=document.getElementById('cartBody');
    if(!box)return;
    var keys=Object.keys(CART);
    if(!keys.length){box.innerHTML='<p class="note">السلة فاضية — اختار من الأقسام الأول، والطلب بيتبعت على واتساب في رسالة واحدة.</p>';}
    else{box.innerHTML=keys.map(function(k){var it=CART[k];
      return '<div class="ci"><div><b>'+it.n+'</b><div class="mut" style="font-size:12.5px">'+(it.v?it.v+' · ':'')+money(it.p)+'</div></div>'+
        '<div class="q"><button data-dec="'+k+'" aria-label="تقليل">−</button><b>'+it.q+'</b><button data-inc="'+k+'" aria-label="زيادة">+</button>'+
        '<button data-del="'+k+'" aria-label="حذف" style="color:#b4472e">×</button></div></div>'}).join('');}
    var t=document.getElementById('cartTotal'); if(t)t.textContent=total()?total()+' ج':'السعر على واتساب';
  }
  function msg(){
    var lines=['طلب من موقع '+NAME,''], keys=Object.keys(CART);
    if(!keys.length){lines.push('عايز أسأل عن الأصناف والأسعار.');}
    else{keys.forEach(function(k,i){var it=CART[k];lines.push((i+1)+') '+it.n+(it.v?' — '+it.v:'')+' — عدد: '+it.q+(it.p?' — '+(it.p*it.q)+' ج':''))});
      lines.push('');lines.push('الإجمالي: '+(total()?total()+' ج':'على واتساب'));}
    return lines.join('\n');
  }
  function openWA(){var t=msg();var url=CTA==='messenger'?('https://m.me/'+WA+'?text='+encodeURIComponent(t)):('https://wa.me/'+WA+'?text='+encodeURIComponent(t));
    window.open(url,'_blank','noopener')}
  function toast(t){var el=document.getElementById('toast');if(!el)return;el.textContent=t;el.classList.add('on');
    clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},2000)}
  function openDrawer(){var d=document.getElementById('drawer'),s=document.getElementById('scrim');if(!d)return;
    d.classList.add('on');s.classList.add('on');document.body.style.overflow='hidden'}
  function closeDrawer(){var d=document.getElementById('drawer'),s=document.getElementById('scrim');if(!d)return;
    d.classList.remove('on');s.classList.remove('on');document.body.style.overflow=''}

  document.addEventListener('click',function(e){
    var a=e.target.closest('[data-add]');
    if(a){e.preventDefault();var d=a.dataset,k=d.id;
      CART[k]=CART[k]||{n:d.name,v:d.var||'',p:parseInt(d.price||'0',10)||0,q:0};
      CART[k].q++;save();render();toast('اتضاف للطلب — كمّل من السلة');
      var b=a.getBoundingClientRect();a.style.setProperty('--x',(e.clientX-b.left)+'px');a.style.setProperty('--y',(e.clientY-b.top)+'px');
      var badge=document.querySelector('.cartbtn .badge'); if(badge){badge.animate?badge.animate([{transform:'scale(1)'},{transform:'scale(1.45)'},{transform:'scale(1)'}],{duration:420}):0}
      return;}
    if(e.target.closest('[data-open]')){e.preventDefault();openDrawer();return}
    if(e.target.closest('[data-close]')){e.preventDefault();closeDrawer();return}
    var inc=e.target.closest('[data-inc]'),dec=e.target.closest('[data-dec]'),del=e.target.closest('[data-del]');
    if(inc){CART[inc.dataset.inc].q++;save();render();return}
    if(dec){var k2=dec.dataset.dec;CART[k2].q--;if(CART[k2].q<1)delete CART[k2];save();render();return}
    if(del){delete CART[del.dataset.del];save();render();return}
    if(e.target.closest('[data-wa]')){e.preventDefault();openWA();return}
    if(e.target.closest('#burger')){var nv=document.getElementById('nav');nv.classList.toggle('open');return}
    var navlink=e.target.closest('.nav a'); if(navlink){document.getElementById('nav').classList.remove('open')}
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeDrawer();var lb=document.getElementById('lb');if(lb)lb.classList.remove('on')}});
  render();

  /* ---------- reveal ---------- */
  var els=[].slice.call(document.querySelectorAll('.rv,.rv-x,.rv-s,.clip'));
  els.forEach(function(el,i){if(!el.style.getPropertyValue('--d')){
    var p=el.parentElement;var sibs=p?[].slice.call(p.children).filter(function(c){return c.classList.contains('rv')||c.classList.contains('rv-s')||c.classList.contains('clip')}):[];
    var idx=sibs.indexOf(el); if(idx>0)el.style.setProperty('--d',Math.min(idx*0.09,0.5)+'s');}});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -6% 0px',threshold:.06});
    els.forEach(function(el){io.observe(el)});
  }else{els.forEach(function(el){el.classList.add('in')})}

  /* ---------- counters ---------- */
  var counters=[].slice.call(document.querySelectorAll('[data-to]'));
  if(counters.length){
    var cio=new IntersectionObserver(function(en){en.forEach(function(x){
      if(!x.isIntersecting)return;var el=x.target,to=parseInt(el.dataset.to,10)||0,cur=0,step=Math.max(1,Math.round(to/34));
      var t=setInterval(function(){cur+=step;if(cur>=to){cur=to;clearInterval(t)}el.textContent=cur+(el.dataset.suffix||'')},28);
      cio.unobserve(el)})},{threshold:.4});
    counters.forEach(function(c){cio.observe(c)});
  }

  /* ---------- parallax ---------- */
  var pars=[].slice.call(document.querySelectorAll('[data-par]'));
  var lastY=0,ticking=false;
  function onScroll(){
    var y=window.pageYOffset||document.documentElement.scrollTop;
    if(!ticking){requestAnimationFrame(function(){
      pars.forEach(function(el){
        var r=el.getBoundingClientRect(),vh=window.innerHeight;
        if(r.bottom<-200||r.top>vh+200)return;
        var sp=parseFloat(el.dataset.par)||0.12,off=(r.top+r.height/2-vh/2)*sp;
        el.style.transform='translate3d(0,'+(-off).toFixed(2)+'px,0) scale('+(el.dataset.scale||1.06)+')';
      });
      var hd=document.querySelector('.hd');
      if(hd){if(y>420&&y>lastY)hd.classList.add('up');else hd.classList.remove('up')}
      lastY=y;ticking=false;
    });ticking=true;}
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* ---------- rails ---------- */
  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-rail]'); if(!b)return;
    var rail=document.getElementById(b.dataset.rail); if(!rail)return;
    var dir=b.dataset.dir==='next'?-1:1; /* RTL: next moves left */
    rail.scrollBy({left:dir*(rail.clientWidth*0.8),behavior:'smooth'});
  });

  /* ---------- lightbox ---------- */
  var lb=document.getElementById('lb');
  document.addEventListener('click',function(e){
    var a=e.target.closest('[data-lb]');
    if(a&&lb){e.preventDefault();lb.querySelector('img').src=a.getAttribute('href');
      var cap=lb.querySelector('.cap');if(cap)cap.textContent=a.dataset.cap||'';
      lb.classList.add('on');return}
    if(lb&&(e.target===lb||e.target.closest('[data-lb-close]'))){lb.classList.remove('on')}
  });

  /* ---------- video ---------- */
  document.addEventListener('click',function(e){
    var p=e.target.closest('.vid .play'); if(!p)return;
    var box=p.closest('.vid'),v=box.querySelector('video');
    if(!v)return; box.classList.add('playing'); v.setAttribute('controls',''); v.play();
  });

  window.__rv=true;
  document.documentElement.classList.add('rv-on');
})();

/* b9: guarantee content is visible even if the reveal observer never fires */
window.addEventListener('load', function () {
  setTimeout(function () {
    document.querySelectorAll('.rv,.rv-x,.rv-s,.clip').forEach(function (el) { el.style.transition = 'none'; el.classList.add('in'); });
  }, 1400);
});

/* b9: if the counter observer never fires, land on the final numbers */
window.addEventListener('load', function () {
  setTimeout(function () {
    document.querySelectorAll('[data-to]').forEach(function (el) {
      var v = el.getAttribute('data-to');
      if (el.textContent.replace(/[^0-9]/g, '') !== v) el.textContent = v + (el.getAttribute('data-suffix') || '');
    });
  }, 1500);
});
