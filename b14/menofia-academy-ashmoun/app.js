
(function(){var d=document;var h=d.getElementById('hdr');var p=d.getElementById('prog');
window.addEventListener('scroll',function(){var y=window.scrollY;var m=d.body.scrollHeight-window.innerHeight;p.style.width=(m>0?(y/m*100):0)+'%';},{passive:true});
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
d.querySelectorAll('.rv').forEach(function(e){io.observe(e);});
var b=d.getElementById('burger'),ms=d.getElementById('msheet'),sc=d.getElementById('scrim');
function tog(o){ms.classList.toggle('on',o);sc.classList.toggle('on',o);}
if(b)b.addEventListener('click',function(){tog(!ms.classList.contains('on'));});
var mc=d.getElementById('mclose');if(mc)mc.addEventListener('click',function(){tog(false)});
if(sc)sc.addEventListener('click',function(){tog(false)});
d.querySelectorAll('[data-theme-toggle]').forEach(function(t){t.addEventListener('click',function(){var r=d.documentElement;var n=r.getAttribute('data-theme')==='dark'?'':'dark';if(n)r.setAttribute('data-theme',n);else r.removeAttribute('data-theme');try{localStorage.setItem('th-menofia',n)}catch(e){}});});
try{if(localStorage.getItem('th-menofia')==='dark')d.documentElement.setAttribute('data-theme','dark');}catch(e){}
var st=d.getElementById('stack');
if(st){var drag=false,sx=0,rz=-32,base=-32;
st.addEventListener('pointerdown',function(e){drag=true;sx=e.clientX;base=rz;});
window.addEventListener('pointermove',function(e){if(!drag)return;rz=base+(e.clientX-sx)*.6;st.style.transform='rotateX(52deg) rotateZ('+rz+'deg)';});
window.addEventListener('pointerup',function(){drag=false;});}
var f=d.getElementById('bookForm');
if(f){f.addEventListener('submit',function(e){e.preventDefault();var g=new FormData(f);var t='حجز من الموقع:\n'+['name','phone','item','size','note'].map(function(k){var v=(g.get(k)||'').toString().trim();return v?({name:'اسم الطالب',phone:'رقم ولي الأمر',item:'الصف',size:'المادة',note:'ملاحظات'}[k]+': '+v):'';}).filter(Boolean).join('\n');
window.open('https://wa.me/'+f.getAttribute('data-wa')+'?text='+encodeURIComponent(t),'_blank');});}
})();
