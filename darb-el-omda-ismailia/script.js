(function(){
  var WA='201273888319';
  /* reveal on scroll */
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{threshold:.12,rootMargin:'0px 0px -60px 0px'});
    rv.forEach(function(el){ io.observe(el); });
  } else { rv.forEach(function(el){ el.classList.add('in'); }); }

  /* mobile nav */
  var burger=document.getElementById('burger'), nav=document.getElementById('nav');
  if(burger){ burger.addEventListener('click',function(){ nav.classList.toggle('open'); }); }
  nav && nav.addEventListener('click',function(e){ if(e.target.tagName==='A') nav.classList.remove('open'); });

  /* menu filter */
  var tabs=document.querySelectorAll('.tab'), dishes=document.querySelectorAll('.dish');
  tabs.forEach(function(t){
    t.addEventListener('click',function(){
      tabs.forEach(function(x){ x.classList.remove('on'); });
      t.classList.add('on');
      var c=t.getAttribute('data-cat');
      dishes.forEach(function(d){
        var show = (c==='all'||d.getAttribute('data-cat')===c);
        d.style.display = show?'':'none';
        if(show){ d.classList.add('in'); }
      });
    });
  });

  /* cart */
  var cart={}, bar=document.getElementById('cartbar'), sum=document.getElementById('cartsum'), send=document.getElementById('sendorder'), clear=document.getElementById('clearcart');
  function money(n){ return n.toLocaleString('en-US'); }
  function render(){
    var keys=Object.keys(cart), count=0, total=0;
    keys.forEach(function(k){ count+=cart[k].q; total+=cart[k].q*cart[k].p; });
    if(!count){ bar.classList.remove('on'); sum.innerHTML='السلة فاضية<small>اختار من المنيو</small>'; send.setAttribute('href','https://wa.me/'+WA); return; }
    bar.classList.add('on');
    sum.innerHTML='السلة: '+count+' صنف · '+money(total)+' ج.م<small>الأسعار تقديرية — المحل يأكد السعر النهائي</small>';
    var lines=['السلام عليكم، عايز أطلب من درب العمدة:'];
    keys.forEach(function(k){ lines.push('• '+k+' × '+cart[k].q+' = '+money(cart[k].q*cart[k].p)+' ج.م'); });
    lines.push('الإجمالي التقديري: '+money(total)+' ج.م');
    lines.push('العنوان: ');
    send.setAttribute('href','https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n')));
  }
  document.querySelectorAll('.add').forEach(function(b){
    b.addEventListener('click',function(){
      var d=b.closest('.dish');
      var name=d.getAttribute('data-name'), price=parseInt(d.getAttribute('data-price'),10);
      if(!cart[name]) cart[name]={p:price,q:0};
      cart[name].q++;
      b.textContent='اتضاف ✓'; b.classList.add('done');
      setTimeout(function(){ b.textContent='ضيف'; b.classList.remove('done'); },1200);
      render();
    });
  });
  clear && clear.addEventListener('click',function(){ cart={}; render(); });

  /* lightbox */
  var lb=document.getElementById('lightbox'), lbimg=lb.querySelector('img'), close=document.getElementById('lbclose');
  document.querySelectorAll('#gal a').forEach(function(a){
    a.addEventListener('click',function(e){
      e.preventDefault();
      lbimg.src=a.getAttribute('href'); lb.classList.add('on');
    });
  });
  function hide(){ lb.classList.remove('on'); lbimg.src=''; }
  close.addEventListener('click',hide);
  lb.addEventListener('click',function(e){ if(e.target===lb) hide(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') hide(); });

  render();
})();
