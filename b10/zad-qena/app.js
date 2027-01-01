
(function(){var KEY='zd-cart';var C={};try{C=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
function n(){var k=0;for(var i in C)k+=C[i].q||0;return k}
function t(){var s=0;for(var i in C)s+=(C[i].p||0)*(C[i].q||0);return s}
function save(){try{localStorage.setItem(KEY,JSON.stringify(C))}catch(e){}}
function paint(){var c=n();$$('[data-count]').forEach(function(e){e.textContent=c;if(c===0)e.setAttribute('hidden','');else e.removeAttribute('hidden')});
var b=$('#cartItems'),tt=$('#cartTotal');
if(b){var ks=Object.keys(C);b.innerHTML=ks.length?ks.map(function(k){var it=C[k];return '<div class="li2" data-k="'+k.replace(/"/g,'&quot;')+'"><div><b>'+it.n+'</b><div style="font-size:11.5px;color:var(--mut)">'+it.p+' ج.م — سعر تقديري</div><div class="q"><button data-dec type="button">−</button><span>'+it.q+'</span><button data-inc type="button">+</button></div></div><button class="rm" data-rm type="button">حذف</button></div>'}).join(''):'<p class="empty">السلة فاضية.</p>'}
if(tt)tt.textContent=t()+' ج.م'}
function toast(m){var e=$('#toast');if(!e)return;e.textContent=m;e.classList.add('on');clearTimeout(e._x);e._x=setTimeout(function(){e.classList.remove('on')},2000)}
document.addEventListener('click',function(e){var a=e.target.closest('[data-add]');
if(a){e.preventDefault();var id=a.getAttribute('data-add'),nm=a.getAttribute('data-name'),p=parseInt(a.getAttribute('data-price')||'0',10);
if(!C[id])C[id]={n:nm,p:p,q:0};C[id].q++;save();paint();toast('اتضاف: '+nm);return}
var li=e.target.closest('.li2');if(li){var k=li.getAttribute('data-k');
if(e.target.closest('[data-inc]')){C[k].q++;save();paint()}
else if(e.target.closest('[data-dec]')){C[k].q--;if(C[k].q<=0)delete C[k];save();paint()}
else if(e.target.closest('[data-rm]')){delete C[k];save();paint()}}});
var dr=$('#drawer'),sc=$('#scrim');
function open(){if(!dr)return;dr.classList.add('on');sc&&sc.classList.add('on');document.documentElement.style.overflow='hidden'}
function close(){if(!dr)return;dr.classList.remove('on');sc&&sc.classList.remove('on');document.documentElement.style.overflow=''}
$$('[data-open-cart]').forEach(function(b){b.addEventListener('click',open)});
$$('[data-close-cart]').forEach(function(b){b.addEventListener('click',close)});
sc&&sc.addEventListener('click',close);
document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
var T='zd-theme';try{var s=localStorage.getItem(T);if(s)document.documentElement.setAttribute('data-theme',s)}catch(e){}
$$('[data-theme-toggle]').forEach(function(b){b.addEventListener('click',function(){
var c=document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';
var nx=c==='light'?'dark':'light';document.documentElement.setAttribute('data-theme',nx);try{localStorage.setItem(T,nx)}catch(e){}})});
var rv=$$('.rv');
if('IntersectionObserver' in window){var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{threshold:.07});rv.forEach(function(e){io.observe(e)})}
else rv.forEach(function(e){e.classList.add('in')});
function allIn(){rv.forEach(function(e){e.classList.add('in')})}
setTimeout(allIn,900);setTimeout(allIn,2400);
/* dot rail active */
var slides=$$('.slide[id]'),dots=$$('.dots a');
if(slides.length&&dots.length&&'IntersectionObserver' in window){var so=new IntersectionObserver(function(es){es.forEach(function(en){
if(en.isIntersecting){dots.forEach(function(d){d.classList.toggle('on',d.getAttribute('href')==='#'+en.target.id)})}})},{threshold:.4});slides.forEach(function(s){so.observe(s)})}
var cs=$$('[data-to]');
function land(){cs.forEach(function(c){c.textContent=c.getAttribute('data-to')})}
setTimeout(land,1000);setTimeout(land,2500);
var f=$('#orderForm');if(f){f.addEventListener('submit',function(e){e.preventDefault();
var txt='طلب من الموقع\nالاسم: '+f.querySelector('[name=name]').value+'\nالمكان: '+f.querySelector('[name=place]').value+'\n';
for(var k in C)txt+='- '+C[k].n+' ×'+C[k].q+' ('+C[k].p*C[k].q+' ج.م سعر تقديري)\n';
txt+='الإجمالي التقديري: '+t()+' ج.م';window.open('https://wa.me/'+f.getAttribute('data-wa')+'?text='+encodeURIComponent(txt),'_blank')})}
paint()})();
