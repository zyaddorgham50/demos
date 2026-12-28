(function(){
  var d=document.documentElement, b=document.body, tpl=b.getAttribute('data-tpl');
  var yr=document.getElementById('yr'); if(yr) yr.textContent=new Date().getFullYear();

  /* scroll progress */
  var prog=document.getElementById('prog');
  /* header */
  var hdr=document.getElementById('hdr'), last=0;
  function onScroll(){
    var y=window.scrollY||d.scrollTop;
    if(prog){var h=d.scrollHeight-window.innerHeight; prog.style.width=(h>0?(y/h)*100:0)+'%';}
    if(hdr){
      hdr.classList.toggle('on', y>40);
      if(!hdr.classList.contains('solid')) hdr.classList.toggle('hide', y>last && y>420);
    }
    var hi=document.getElementById('heroImg');
    if(hi && y<900 && !matchMedia('(prefers-reduced-motion:reduce)').matches) hi.style.transform='scale(1.05) translateY('+(y*0.1)+'px)';
    last=y;
  }
  onScroll(); addEventListener('scroll',onScroll,{passive:true});

  /* menu */
  var burger=document.getElementById('burger'), nav=document.getElementById('nav');
  if(burger){burger.addEventListener('click',function(){nav.classList.toggle('on');});}
  document.querySelectorAll('#nav a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('on');});});

  /* reveals */
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1,rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.rv').forEach(function(el,i){
    var sib=el.parentElement?Array.prototype.indexOf.call(el.parentElement.children,el):0;
    el.style.transitionDelay=(Math.min(sib,5)*70)+'ms';
    io.observe(el);
  });

  /* counters */
  var seen=new WeakSet();
  var io2=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting||seen.has(e.target))return; seen.add(e.target);
    var el=e.target, target=parseInt(el.getAttribute('data-count'),10), n=0;
    if(matchMedia('(prefers-reduced-motion:reduce)').matches){el.textContent=target;return;}
    var step=Math.max(1,Math.round(target/30));
    var t=setInterval(function(){n+=step; if(n>=target){n=target;clearInterval(t);} el.textContent=n;},32);
  });},{threshold:.6});
  document.querySelectorAll('[data-count]').forEach(function(el){io2.observe(el);});

  /* marquee duplicate (azure) */
  var mq=document.querySelector('.marq-t');
  if(mq){ mq.innerHTML=mq.innerHTML+mq.innerHTML; }

  /* reef tilt */
  if(tpl==='reef'){
    document.querySelectorAll('.card').forEach(function(c){
      c.addEventListener('mousemove',function(e){
        var r=c.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        c.style.transform='translateY(-6px) rotate('+(x*1.4)+'deg)';
        var im=c.querySelector('.cimg img'); if(im) im.style.transform='scale(1.06) translate('+(x*8)+'px,'+(y*8)+'px)';
      });
      c.addEventListener('mouseleave',function(){c.style.transform='';var im=c.querySelector('.cimg img');if(im)im.style.transform='';});
    });
  }

  /* anchor offset for fixed header */
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href'); if(id.length<2) return;
      var el=document.querySelector(id); if(!el) return;
      e.preventDefault(); var top=el.getBoundingClientRect().top+window.scrollY-88;
      window.scrollTo({top:top,behavior:'smooth'});
    });
  });
})();
