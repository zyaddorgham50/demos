(function(){
  var WA='201024338397';
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.12,rootMargin:'0px 0px -60px 0px'});
    rv.forEach(function(el){io.observe(el);});
  }else{rv.forEach(function(el){el.classList.add('in');});}
  var b=document.getElementById('burger'),n=document.getElementById('nav');
  if(b){b.addEventListener('click',function(){n.classList.toggle('open');});}
  n&&n.addEventListener('click',function(e){if(e.target.tagName==='A')n.classList.remove('open');});
  var lb=document.getElementById('lightbox'),li=lb&&lb.querySelector('img'),lc=document.getElementById('lbclose');
  document.querySelectorAll('#gal a').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();li.src=a.getAttribute('href');lb.classList.add('on');});
  });
  function hide(){if(lb){lb.classList.remove('on');li.src='';}}
  lc&&lc.addEventListener('click',hide);
  lb&&lb.addEventListener('click',function(e){if(e.target===lb)hide();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hide();});
})();
