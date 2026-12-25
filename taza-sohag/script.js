(function(){
  var WA='201225802070', cart={};
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1,rootMargin:'0px 0px -50px 0px'});
    rv.forEach(function(el){io.observe(el);});
  }else{rv.forEach(function(el){el.classList.add('in');});}
  var b=document.getElementById('burger'),n=document.getElementById('nav');
  if(b){b.addEventListener('click',function(){n.classList.toggle('open');});}
  n&&n.addEventListener('click',function(e){if(e.target.tagName==='A')n.classList.remove('open');});
  var bar=document.getElementById('cartbar'),sum=document.getElementById('cartsum'),send=document.getElementById('sendorder'),clr=document.getElementById('clearcart');
  function money(x){return x.toLocaleString('en-US');}
  function render(){
    var k=Object.keys(cart),c=0,t=0;
    k.forEach(function(x){c+=cart[x].q;t+=cart[x].q*cart[x].p;});
    if(!c){if(bar)bar.classList.remove('on');if(sum)sum.innerHTML='السلة فاضية<small>اختار من المنيو</small>';if(send)send.setAttribute('href','https://wa.me/'+WA);return;}
    if(bar)bar.classList.add('on');
    if(sum)sum.innerHTML='السلة: '+c+' صنف · '+money(t)+' ج.م<small>الأسعار تقديرية — المحل يأكد النهائي</small>';
    var lines=['السلام عليكم، عايز أطلب من مطعم طازة:'];
    k.forEach(function(x){lines.push('• '+x+' × '+cart[x].q+' = '+money(cart[x].q*cart[x].p)+' ج.م');});
    lines.push('الإجمالي التقديري: '+money(t)+' ج.م');
    if(send)send.setAttribute('href','https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n')));
  }
  document.querySelectorAll('.add').forEach(function(btn){
    btn.addEventListener('click',function(){
      var card=btn.closest('.mcard'),nm=card.getAttribute('data-name'),pr=parseInt(card.getAttribute('data-price'),10);
      if(!cart[nm])cart[nm]={p:pr,q:0};
      cart[nm].q++;
      btn.textContent='اتضاف ✓';setTimeout(function(){btn.textContent='ضيف';},1000);
      render();
    });
  });
  if(clr)clr.addEventListener('click',function(){cart={};render();});
  render();
})();
