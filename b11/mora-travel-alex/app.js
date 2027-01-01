(function(){'use strict';
var SHOP=(document.body.getAttribute('data-shop')||'shop');
var KEY='cart-'+SHOP,C={};
try{C=JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch(e){C={};}
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s));};
function count(){var n=0;for(var k in C)n+=C[k].q||0;return n;}
function total(){var t=0;for(var k in C)t+=(C[k].p||0)*(C[k].q||0);return t;}
function save(){try{localStorage.setItem(KEY,JSON.stringify(C));}catch(e){}}
function paint(){
 var n=count();
 $$('[data-count]').forEach(function(e){e.textContent=n;if(n===0)e.setAttribute('hidden','');else e.removeAttribute('hidden');});
 var box=$('#cartItems'),tot=$('#cartTotal');
 if(box){var ks=Object.keys(C);
  box.innerHTML=ks.length?ks.map(function(k){var it=C[k];
   return '<div class="li" data-k="'+k.replace(/"/g,'&quot;')+'"><div><b>'+it.n+'</b>'+
    '<div style="font-size:.72rem;color:var(--ink2)">'+it.p+' ج.م — سعر تقديري</div>'+
    '<div class="q"><button data-dec type="button">−</button><span>'+it.q+'</span><button data-inc type="button">+</button></div></div>'+
    '<button class="rm" data-rm type="button">حذف</button></div>';}).join(''):'<p class="empty">السلة فاضية — اضغط «أضف» على أي صنف.</p>';}
 if(tot)tot.textContent=total()+' ج.م';}
function toast(m){var t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(t._x);t._x=setTimeout(function(){t.classList.remove('on');},2200);}
document.addEventListener('click',function(e){
 var a=e.target.closest('[data-add]');
 if(a){e.preventDefault();var id=a.getAttribute('data-add'),nm=a.getAttribute('data-name'),p=parseInt(a.getAttribute('data-price')||'0',10);
  if(!C[id])C[id]={n:nm,p:p,q:0};C[id].q+=1;save();paint();toast('اتضاف: '+nm);return;}
 var li=e.target.closest('.li');
 if(li){var k=li.getAttribute('data-k');
  if(e.target.closest('[data-inc]')){C[k].q+=1;save();paint();}
  else if(e.target.closest('[data-dec]')){C[k].q-=1;if(C[k].q<=0)delete C[k];save();paint();}
  else if(e.target.closest('[data-rm]')){delete C[k];save();paint();}}
});
var dr=$('#drawer'),sc=$('#scrim');
function openCart(){if(!dr)return;dr.classList.add('on');sc&&sc.classList.add('on');document.documentElement.style.overflow='hidden';}
function closeCart(){if(!dr)return;dr.classList.remove('on');sc&&sc.classList.remove('on');document.documentElement.style.overflow='';}
$$('[data-open-cart]').forEach(function(b){b.addEventListener('click',openCart);});
$$('[data-close-cart]').forEach(function(b){b.addEventListener('click',closeCart);});
sc&&sc.addEventListener('click',closeCart);
var sheet=$('#msheet'),burger=$('#burger');
burger&&burger.addEventListener('click',function(){sheet.classList.toggle('on');});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeCart();sheet&&sheet.classList.remove('on');}});
var T='theme-'+SHOP;
try{var s=localStorage.getItem(T);if(s)document.documentElement.setAttribute('data-theme',s);}catch(e){}
$$('[data-theme-toggle]').forEach(function(b){b.addEventListener('click',function(){
 var cur=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';
 var nx=cur==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',nx);
 try{localStorage.setItem(T,nx);}catch(e){}});});
var rv=$$('.rv');
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});},{threshold:.05});
 rv.forEach(function(e){io.observe(e);});}else{rv.forEach(function(e){e.classList.add('in');});}
function allIn(){rv.forEach(function(e){e.classList.add('in');});}
setTimeout(allIn,1100);setTimeout(allIn,2600);
var hdr=$('#hdr'),prog=$('#prog'),tick=false;
function onScroll(){if(tick)return;tick=true;requestAnimationFrame(function(){
 if(hdr)hdr.classList.toggle('stuck',scrollY>30);
 if(prog){var d=document.documentElement;prog.style.width=(d.scrollTop/Math.max(1,d.scrollHeight-innerHeight)*100).toFixed(2)+'%';}
 tick=false;});}
addEventListener('scroll',onScroll,{passive:true});onScroll();
var cs=$$('[data-to]');
function land(){cs.forEach(function(c){c.textContent=c.getAttribute('data-to');});}
if(cs.length&&'IntersectionObserver' in window){var co=new IntersectionObserver(function(es){es.forEach(function(en){
 if(!en.isIntersecting)return;var el=en.target,v=parseInt(el.getAttribute('data-to'),10)||0,t0=performance.now();
 (function st(x){var k=Math.min(1,(x-t0)/1100);el.textContent=Math.round(v*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(st);else el.textContent=v;})(t0);
 co.unobserve(el);});},{threshold:.4});cs.forEach(function(c){co.observe(c);});}
setTimeout(land,1200);setTimeout(land,2600);
var form=$('#orderForm');
if(form){form.addEventListener('submit',function(e){e.preventDefault();
 var txt='طلب من الموقع\nالاسم: '+form.querySelector('[name=name]').value+'\nالمكان: '+form.querySelector('[name=place]').value+'\n';
 for(var k in C)txt+='- '+C[k].n+' ×'+C[k].q+' ('+(C[k].p*C[k].q)+' ج.م سعر تقديري)\n';
 txt+='الإجمالي التقديري: '+total()+' ج.م';
 window.open('https://wa.me/'+form.getAttribute('data-wa')+'?text='+encodeURIComponent(txt),'_blank');});}
paint();})();

(function(){var t=document.getElementById('ticket');if(!t)return;
var fl=document.getElementById('tFlip');if(fl)fl.addEventListener('click',function(e){e.preventDefault();t.classList.toggle('flip');});
t.addEventListener('pointerenter',function(){t.classList.add('flip');});
t.addEventListener('pointerleave',function(){if(!t.classList.contains('hold'))t.classList.remove('flip');});
var go=document.getElementById('tGo');
if(go)go.addEventListener('click',function(){
 var d=document.getElementById('tDest').value,p=document.getElementById('tPax').value,m=document.getElementById('tMonth').value,n=document.getElementById('tName').value;
 var txt='طلب عرض من الموقع\nالوجهة: '+d+'\nعدد الأفراد: '+p+'\nالشهر: '+m+'\nالاسم: '+n;
 window.open('https://wa.me/'+t.getAttribute('data-wa')+'?text='+encodeURIComponent(txt),'_blank');});
var f=document.getElementById('bookForm');
if(f){f.addEventListener('submit',function(e){e.preventDefault();
 var g=function(n){var el=f.querySelector('[name='+n+']');return el?el.value:'';};
 var txt='طلب حجز من الموقع\nالوجهة: '+g('dest')+'\nعدد الأفراد: '+g('pax')+'\nالشهر: '+g('month')+'\nالاسم: '+g('name')+'\nملاحظات: '+g('note');
 window.open('https://wa.me/'+f.getAttribute('data-wa')+'?text='+encodeURIComponent(txt),'_blank');});}
})();
