(function(){
  var WA='201117671881';
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1,rootMargin:'0px 0px -50px 0px'});
    rv.forEach(function(el){io.observe(el);});
  }else{rv.forEach(function(el){el.classList.add('in');});}
  var b=document.getElementById('burger'),n=document.getElementById('nav');
  if(b){b.addEventListener('click',function(){n.classList.toggle('open');});}
  n&&n.addEventListener('click',function(e){if(e.target.tagName==='A')n.classList.remove('open');});
  var f=document.getElementById('bookform');
  if(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var name=(document.getElementById('fname').value||'').trim();
      var phone=(document.getElementById('fphone').value||'').trim();
      var svc=document.getElementById('fsvc').value;
      var when=(document.getElementById('fwhen').value||'').trim();
      var msg=['السلام عليكم، عايز أحجز موعد في مركز الصياد لطب الأسنان.','الاسم: '+name,'الموبايل: '+phone,'الخدمة: '+svc];
      if(when) msg.push('الوقت المناسب: '+when);
      window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg.join('\n')),'_blank');
    });
  }
})();
