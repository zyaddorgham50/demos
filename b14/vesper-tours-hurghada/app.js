
(function(){var d=document;var p=d.getElementById('prog');
window.addEventListener('scroll',function(){var y=window.scrollY;var m=d.body.scrollHeight-window.innerHeight;p.style.width=(m>0?(y/m*100):0)+'%';},{passive:true});
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
d.querySelectorAll('.rv').forEach(function(e){io.observe(e);});
var b=d.getElementById('burger'),ms=d.getElementById('msheet'),sc=d.getElementById('scrim');
function tog(o){ms.classList.toggle('on',o);sc.classList.toggle('on',o);}
if(b)b.addEventListener('click',function(){tog(!ms.classList.contains('on'));});
var mc=d.getElementById('mclose');if(mc)mc.addEventListener('click',function(){tog(false)});
if(sc)sc.addEventListener('click',function(){tog(false)});
d.querySelectorAll('[data-theme-toggle]').forEach(function(t){t.addEventListener('click',function(){var r=d.documentElement;var n=r.getAttribute('data-theme')==='dark'?'':'dark';if(n)r.setAttribute('data-theme',n);else r.removeAttribute('data-theme');try{localStorage.setItem('th-vesper',n)}catch(e){}});});
try{if(localStorage.getItem('th-vesper')==='dark')d.documentElement.setAttribute('data-theme','dark');}catch(e){}
var dk=d.getElementById('deck');
if(dk){var drag=false,sx=0,sy=0,ry=-22,rx=18,by=-22,bx=18;
dk.addEventListener('pointerdown',function(e){drag=true;sx=e.clientX;sy=e.clientY;by=ry;bx=rx;});
window.addEventListener('pointermove',function(e){if(!drag)return;ry=by+(e.clientX-sx)*.5;rx=bx-(e.clientY-sy)*.3;dk.style.transform='rotateX('+rx+'deg) rotateY('+ry+'deg)';});
window.addEventListener('pointerup',function(){drag=false;});}
var q=d.getElementById('qform');
if(q){q.addEventListener('submit',function(e){e.preventDefault();var g=new FormData(q);
var t='طلب رحلة:\nنوع الرحلة: '+(g.get('trip')||'')+'\nعدد الأفراد: '+(g.get('pax')||'')+'\nالشهر: '+(g.get('month')||'');
window.open('https://wa.me/'+q.getAttribute('data-wa')+'?text='+encodeURIComponent(t),'_blank');});}
var f=d.getElementById('bookForm');
if(f){f.addEventListener('submit',function(e){e.preventDefault();var g=new FormData(f);var t='حجز من الموقع:\n'+['name','phone','item','size','note'].map(function(k){var v=(g.get(k)||'').toString().trim();return v?({name:'الاسم',phone:'الرقم',item:'الرحلة',size:'عدد الأفراد',note:'ملاحظات'}[k]+': '+v):'';}).filter(Boolean).join('\n');
window.open('https://wa.me/'+f.getAttribute('data-wa')+'?text='+encodeURIComponent(t),'_blank');});}
})();
(function(){
 var d=document,KEY='cart-vesper',WA='201126776444',ACC='#0e7490';
 var btn=d.getElementById('cartBtn'),cnt=d.getElementById('cnt'),cart=d.getElementById('cart'),
     scrim=d.getElementById('cscrim'),box=d.getElementById('cartItems'),tot=d.getElementById('cartTotal'),
     order=d.getElementById('cartOrder'),cl=d.getElementById('cartClose'),toast=d.getElementById('ctoast');
 function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
 function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
 var items=load();
 function money(n){return n.toLocaleString('en-US')+' ج.م'}
 function mh(n){return '<bdi dir="ltr">'+money(n)+'</bdi>'}
 function render(){
  var q=items.reduce(function(a,b){return a+b.q},0);
  if(cnt){cnt.textContent=q;cnt.classList.toggle('on',q>0)}
  var sum=items.reduce(function(a,b){return a+b.p*b.q},0);
  if(tot)tot.innerHTML=mh(sum);
  if(!box)return;
  if(!items.length){box.innerHTML='<p class="cart-empty">السلة فاضية — ضيفي اللي يعجبك وهتلاقيه هنا.</p>';}
  else{
   box.innerHTML=items.map(function(it,i){
    return '<div class="ci"><b>'+it.n+'</b><div class="q"><button data-a="m" data-i="'+i+'">−</button><span>'+it.q+'</span><button data-a="p" data-i="'+i+'">+</button></div>'+
    '<span class="p"><bdi dir="ltr">'+it.q+' × '+money(it.p)+'</bdi></span><button class="rm" data-a="r" data-i="'+i+'">شيل من السلة</button></div>';
   }).join('');
  }
  if(order){
   var msg='طلب من الموقع:\n'+items.map(function(it){return '• '+it.n+' × '+it.q+' — '+money(it.p*it.q)}).join('\n')+
     (items.length?'\n\nالإجمالي التقديري: '+money(sum):'');
   order.href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
  }
 }
 function open(){cart.classList.add('open');scrim.classList.add('on');cart.setAttribute('aria-hidden','false');}
 function close(){cart.classList.remove('open');scrim.classList.remove('on');cart.setAttribute('aria-hidden','true');}
 function add(n,p){
  var f=items.filter(function(x){return x.n===n})[0];
  if(f)f.q++;else items.push({n:n,p:p,q:1});
  save(items);render();
  if(toast){toast.classList.add('on');clearTimeout(window.__ct);window.__ct=setTimeout(function(){toast.classList.remove('on')},1500);}
 }
 if(btn)btn.addEventListener('click',open);
 if(cl)cl.addEventListener('click',close);
 if(scrim)scrim.addEventListener('click',close);
 d.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
 d.addEventListener('click',function(e){
  var a=e.target.closest?e.target.closest('[data-name]'):null;
  if(a){e.preventDefault();add(a.getAttribute('data-name'),parseInt(a.getAttribute('data-price'),10)||0);return;}
  var q=e.target.closest?e.target.closest('[data-a]'):null;
  if(q){var i=+q.getAttribute('data-i'),k=q.getAttribute('data-a');
   if(k==='p')items[i].q++;else if(k==='m'){items[i].q--;if(items[i].q<1)items.splice(i,1);}
   else if(k==='r')items.splice(i,1);
   save(items);render();}
 });
 render();
})();