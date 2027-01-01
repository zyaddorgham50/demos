
(function(){
 var d=document,b=d.body,prog=d.getElementById('prog');
 function sc(){var h=d.documentElement;if(prog)prog.style.width=((h.scrollTop/(h.scrollHeight-h.clientHeight||1))*100)+'%';}
 d.addEventListener('scroll',sc,{passive:true});sc();
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1});
 d.querySelectorAll('.rv').forEach(function(e){io.observe(e);});
 var ms=d.getElementById('msheet'),scrim=d.getElementById('scrim'),bg=d.getElementById('burger'),mc=d.getElementById('mclose');
 function open(){ms.classList.add('open');scrim.classList.add('on');}function close(){ms.classList.remove('open');scrim.classList.remove('on');}
 if(bg)bg.addEventListener('click',open);if(mc)mc.addEventListener('click',close);if(scrim)scrim.addEventListener('click',close);
 var t=d.querySelector('[data-theme-toggle]');
 if(t){var k='nasif-theme';if(localStorage.getItem(k)==='night')b.classList.add('night');
  t.addEventListener('click',function(){b.classList.toggle('night');localStorage.setItem(k,b.classList.contains('night')?'night':'day');});}
 var f=d.getElementById('bookForm');
 if(f){f.addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(f),o=[];fd.forEach(function(v,k){if(v)o.push(k+': '+v);});
  window.open('https://wa.me/'+f.dataset.wa+'?text='+encodeURIComponent('طلب — '+document.title.split('—')[0].trim()+'\n'+o.join('\n')),'_blank');});}
 var st=d.getElementById('stage3d'),room=d.getElementById('room');
 if(st&&room){st.addEventListener('mousemove',function(e){var r=st.getBoundingClientRect();var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
  room.style.animationPlayState='paused';room.style.transform='rotateX('+(-16-y*20)+'deg) rotateY('+(x*150)+'deg)';});
  st.addEventListener('mouseleave',function(){room.style.animationPlayState='';room.style.transform='';});}
})();
