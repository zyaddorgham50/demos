(function(){
  var KEY='elmadbouly-cart', WA='201284144767', NAME='سنتر المدبولي للملابس والمفروشات', CTA='whatsapp';
  var CART={};
  try{CART=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){CART={}}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(CART))}catch(e){}}
  function count(){var n=0;for(var k in CART)n+=CART[k].q||0;return n}
  function money(v){return v?v+' ج':'السعر على واتساب'}
  function total(){var t=0;for(var k in CART){if(CART[k].p)t+=CART[k].p*CART[k].q}return t}
  function render(){
    var n=count();
    document.querySelectorAll('[data-count]').forEach(function(el){el.textContent=n;el.hidden=n===0});
    var box=document.getElementById('cartBody'); if(!box)return;
    var keys=Object.keys(CART);
    if(!keys.length){box.innerHTML='<p class="note" style="border-color:var(--line)">السلة فاضية — اختار من الصفحات الأول.</p>';}
    else{
      box.innerHTML=keys.map(function(k){var it=CART[k];return '<div class="ci"><div><b>'+it.n+'</b><div style="color:var(--mut);font-size:12.5px">'+(it.v?it.v+' · ':'')+money(it.p)+'</div></div>'+
        '<div class="q"><button data-dec="'+k+'" aria-label="تقليل">−</button><b>'+it.q+'</b><button data-inc="'+k+'" aria-label="زيادة">+</button><button data-del="'+k+'" aria-label="حذف" style="color:#b4472e">×</button></div></div>'}).join('');
    }
    var t=document.getElementById('cartTotal'); if(t)t.textContent=total()?total()+' ج':'السعر على واتساب';
  }
  function msg(){
    var lines=['طلب من موقع '+NAME,''];
    var keys=Object.keys(CART);
    if(!keys.length){lines.push('عايز أسأل عن الخدمات والأسعار.');}
    else{keys.forEach(function(k,i){var it=CART[k];lines.push((i+1)+') '+it.n+(it.v?' — '+it.v:'')+' — عدد: '+it.q+(it.p?' — '+(it.p*it.q)+' ج':''))});
      lines.push('');lines.push('الإجمالي: '+(total()?total()+' ج':'على واتساب'));}
    return lines.join('\n');
  }
  function openWA(){var t=msg();var url=CTA==='messenger'?('https://m.me/'+WA+'?text='+encodeURIComponent(t)):('https://wa.me/'+WA+'?text='+encodeURIComponent(t));window.open(url,'_blank','noopener')}
  function toast(t){var el=document.getElementById('toast');if(!el)return;el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1900)}
  function openDrawer(){document.getElementById('drawer').classList.add('on');document.getElementById('scrim').classList.add('on');document.body.style.overflow='hidden'}
  function closeDrawer(){document.getElementById('drawer').classList.remove('on');document.getElementById('scrim').classList.remove('on');document.body.style.overflow=''}
  document.addEventListener('click',function(e){
    var a=e.target.closest('[data-add]');
    if(a){e.preventDefault();var d=a.dataset;var k=d.id;
      CART[k]=CART[k]||{n:d.name,v:d.var||'',p:parseInt(d.price||'0',10)||0,q:0};
      CART[k].q++;save();render();toast('اتضاف للطلب — كمّل من السلة');
      return;}
    if(e.target.closest('[data-open]')){e.preventDefault();openDrawer();return}
    if(e.target.closest('[data-close]')){e.preventDefault();closeDrawer();return}
    var inc=e.target.closest('[data-inc]'),dec=e.target.closest('[data-dec]'),del=e.target.closest('[data-del]');
    if(inc){CART[inc.dataset.inc].q++;save();render();return}
    if(dec){var k2=dec.dataset.dec;CART[k2].q--;if(CART[k2].q<1)delete CART[k2];save();render();return}
    if(del){delete CART[del.dataset.del];save();render();return}
    var go=e.target.closest('[data-wa]'); if(go){e.preventDefault();openWA();return}
    if(e.target.closest('#burger')){var nv=document.getElementById('nav');nv.classList.toggle('open');return}
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeDrawer()});
  render();
  var els=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window && !(CSS&&CSS.supports&&CSS.supports('animation-timeline:view()'))){
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}})},{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){io.observe(el)});
  } else { els.forEach(function(el){el.classList.add('in')}); }
})();
