
document.getElementById('yr').textContent=new Date().getFullYear();
var hdr=document.getElementById('hdr');
function onScroll(){ hdr.classList.toggle('on', window.scrollY>40); }
onScroll(); addEventListener('scroll',onScroll,{passive:true});
var burger=document.getElementById('burger'), nav=document.getElementById('nav');
if(burger){burger.onclick=function(){nav.classList.toggle('on');};}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
document.querySelectorAll('.rv').forEach(function(el,i){el.style.transitionDelay=(Math.min(i,6)*40)+'ms';io.observe(el);});
var hi=document.getElementById('heroImg');
if(hi){addEventListener('scroll',function(){var y=window.scrollY; if(y<900) hi.style.transform='scale(1.06) translateY('+(y*0.12)+'px)';},{passive:true});}
var counted=new Set();
var io2=new IntersectionObserver(function(es){es.forEach(function(e){
  if(!e.isIntersecting||counted.has(e.target))return; counted.add(e.target);
  var el=e.target, target=parseInt(el.getAttribute('data-count'),10), n=0;
  var step=Math.max(1,Math.round(target/28));
  var t=setInterval(function(){n+=step; if(n>=target){n=target;clearInterval(t);} el.textContent=n;},34);
});},{threshold:.5});
document.querySelectorAll('[data-count]').forEach(function(el){io2.observe(el);});
