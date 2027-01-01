
(function(){var KEY='sk-cart';var CART={};try{CART=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function count(){var n=0;for(var k in CART)n+=CART[k].q||0;return n}
function total(){var t=0;for(var k in CART)t+=(CART[k].p||0)*(CART[k].q||0);return t}
function save(){try{localStorage.setItem(KEY,JSON.stringify(CART))}catch(e){}}
function paint(){var n=count();$$('[data-count]').forEach(function(e){e.textContent=n;if(n===0)e.setAttribute('hidden','');else e.removeAttribute('hidden')});
var box=$('#cartItems'),tot=$('#cartTotal');if(box){var ks=Object.keys(CART);
if(!ks.length)box.innerHTML='<p class="empty">السلة فاضية — اضغط + جنب أي صنف.</p>';
else box.innerHTML=ks.map(function(k){var it=CART[k];return '<div class="li" data-k="'+k.replace(/"/g,'&quot;')+'"><div><b>'+it.n+'</b><div style="font-size:11.5px;color:var(--mut)">'+it.p+' ج.م — سعر تقديري</div><div class="q"><button data-dec type="button">−</button><span>'+it.q+'</span><button data-inc type="button">+</button></div></div><button class="rm" data-rm type="button">حذف</button></div>'}).join('')}
if(tot)tot.textContent=total()+' ج.م'}
function toast(m){var t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},2100)}
document.addEventListener('click',function(e){var a=e.target.closest('[data-add]');
if(a){e.preventDefault();var id=a.getAttribute('data-add'),nm=a.getAttribute('data-name'),p=parseInt(a.getAttribute('data-price')||'0',10);
if(!CART[id])CART[id]={n:nm,p:p,q:0};CART[id].q++;save();paint();toast('اتضاف: '+nm);return}
var li=e.target.closest('.li');if(li){var k=li.getAttribute('data-k');
if(e.target.closest('[data-inc]')){CART[k].q++;save();paint()}
if(e.target.closest('[data-dec]')){CART[k].q--;if(CART[k].q<=0)delete CART[k];save();paint()}
if(e.target.closest('[data-rm]')){delete CART[k];save();paint()}}});
var dr=$('#drawer'),sc=$('#scrim');
function open(){if(!dr)return;dr.classList.add('on');sc&&sc.classList.add('on');document.documentElement.style.overflow='hidden'}
function close(){if(!dr)return;dr.classList.remove('on');sc&&sc.classList.remove('on');document.documentElement.style.overflow=''}
$$('[data-open-cart]').forEach(function(b){b.addEventListener('click',open)});
$$('[data-close-cart]').forEach(function(b){b.addEventListener('click',close)});
sc&&sc.addEventListener('click',close);
var nav=$('#railnav'),bg=$('#burger');
bg&&bg.addEventListener('click',function(){nav.classList.toggle('on')});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){close();nav&&nav.classList.remove('on')}});
var T='sk-theme';try{var s=localStorage.getItem(T);if(s)document.documentElement.setAttribute('data-theme',s)}catch(e){}
$$('[data-theme-toggle]').forEach(function(b){b.addEventListener('click',function(){
var cur=document.documentElement.getAttribute('data-theme')==='dark'?'dark':'light';
var nx=cur==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',nx);
try{localStorage.setItem(T,nx)}catch(e){}})});
var rv=$$('.rv');
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{threshold:.08});rv.forEach(function(e){io.observe(e)})}
else rv.forEach(function(e){e.classList.add('in')});
window.addEventListener('load',function(){setTimeout(function(){rv.forEach(function(e){e.classList.add('in')})},1200)});
var cs=$$('[data-to]');
if(cs.length){if('IntersectionObserver' in window){var co=new IntersectionObserver(function(es){es.forEach(function(en){
if(!en.isIntersecting)return;var el=en.target,v=parseInt(el.getAttribute('data-to'),10)||0,t0=performance.now();
(function st(t){var k=Math.min(1,(t-t0)/1000);el.textContent=Math.round(v*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(st);else el.textContent=v})(t0);co.unobserve(el)})},{threshold:.4});cs.forEach(function(c){co.observe(c)})}
window.addEventListener('load',function(){setTimeout(function(){cs.forEach(function(c){c.textContent=c.getAttribute('data-to')})},1300)})}
var f=$('#orderForm');if(f){f.addEventListener('submit',function(e){e.preventDefault();var txt='طلب من الموقع\nالاسم: '+f.querySelector('[name=name]').value+'\nالمكان: '+f.querySelector('[name=place]').value+'\n';
for(var k in CART)txt+='- '+CART[k].n+' ×'+CART[k].q+' ('+CART[k].p*CART[k].q+' ج.م سعر تقديري)\n';
txt+='الإجمالي التقديري: '+total()+' ج.م';window.open('https://wa.me/'+f.getAttribute('data-wa')+'?text='+encodeURIComponent(txt),'_blank')})}
paint()})();
