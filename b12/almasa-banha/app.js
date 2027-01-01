
(function(){
 var d=document,b=d.body,prog=d.getElementById('prog');
 function onScroll(){var h=d.documentElement;var p=h.scrollTop/(h.scrollHeight-h.clientHeight||1);if(prog)prog.style.width=(p*100)+'%';}
 d.addEventListener('scroll',onScroll,{passive:true});onScroll();
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12});
 d.querySelectorAll('.rv').forEach(function(e){io.observe(e);});
 var ms=d.getElementById('msheet'),sc=d.getElementById('scrim'),bg=d.getElementById('burger'),mc=d.getElementById('mclose');
 function open(){ms.classList.add('open');sc.classList.add('on');} function close(){ms.classList.remove('open');sc.classList.remove('on');}
 if(bg)bg.addEventListener('click',open); if(mc)mc.addEventListener('click',close); if(sc)sc.addEventListener('click',close);
 var t=d.querySelector('[data-theme-toggle]');
 if(t){var k='almasa-theme';if(localStorage.getItem(k)==='night')b.classList.add('night');
  t.addEventListener('click',function(){b.classList.toggle('night');localStorage.setItem(k,b.classList.contains('night')?'night':'day');});}
 var f=d.getElementById('bookForm');
 if(f){f.addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(f),o=[];fd.forEach(function(v,k){if(v)o.push(k+': '+v);});
  var msg='حجز جديد — '+document.title.split('—')[0].trim()+'\n'+o.join('\n');
  window.open('https://wa.me/'+f.dataset.wa+'?text='+encodeURIComponent(msg),'_blank');});}
 var st=d.getElementById('stage3d'),w=d.getElementById('world3d');
 if(st&&w){st.addEventListener('mousemove',function(e){var r=st.getBoundingClientRect();var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  w.style.animationPlayState='paused';w.style.transform='rotateX('+(-18-y*26)+'deg) rotateY('+(x*90)+'deg)';});
  st.addEventListener('mouseleave',function(){w.style.animationPlayState='';w.style.transform='';});}
})();
