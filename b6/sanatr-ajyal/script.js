(function(){
  var WA='201125274985';
  var cart=[], toastT=null;
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};

  /* reveal with fallback so nothing stays hidden */
  var rvs=$$('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{threshold:.1});
    rvs.forEach(function(el,i){ el.style.transitionDelay=(i%4*50)+'ms'; io.observe(el); });
  } else { rvs.forEach(function(el){ el.classList.add('in'); }); }
  setTimeout(function(){ rvs.forEach(function(el){ el.classList.add('in'); }); },2500);

  var hd=$('#hd');
  window.addEventListener('scroll',function(){ hd.classList.toggle('on',window.scrollY>10); },{passive:true});

  var burger=$('#burger'), nav=$('#nav');
  burger.addEventListener('click',function(){ burger.classList.toggle('on'); nav.classList.toggle('open'); });
  $$('#nav a').forEach(function(a){ a.addEventListener('click',function(){ nav.classList.remove('open'); burger.classList.remove('on'); }); });

  var vid=$('.film-wrap video');
  if(vid && 'IntersectionObserver' in window){
    var vio=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ vid.play().catch(function(){}); } else { vid.pause(); } });
    },{threshold:.3});
    vio.observe(vid);
  }

  function toast(msg){
    var t=$('#toast'); t.textContent=msg; t.classList.add('on');
    clearTimeout(toastT); toastT=setTimeout(function(){ t.classList.remove('on'); },2200);
  }

  $$('.picks').forEach(function(g){
    $$('.wt',g).forEach(function(b){
      b.addEventListener('click',function(){
        $$('.wt',g).forEach(function(x){x.classList.remove('on')});
        b.classList.add('on');
      });
    });
  });

  function count(){ return cart.reduce(function(s,i){return s+i.q;},0); }
  function paintN(){
    $('#cartN').textContent=count();
    var b=$('#cartBtn'); b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick');
  }
  function render(){
    var body=$('#cartBody'), empty=$('#cartEmpty');
    $$('.li',body).forEach(function(x){x.remove()});
    if(!cart.length){ empty.style.display='block'; return; }
    empty.style.display='none';
    cart.forEach(function(it,idx){
      var row=document.createElement('div'); row.className='li';
      var nm=document.createElement('div'); nm.className='nm'; nm.textContent=it.name;
      var sm=document.createElement('small'); sm.textContent=it.grade; nm.appendChild(sm);
      var qty=document.createElement('div'); qty.className='qty';
      var mi=document.createElement('button'); mi.type='button'; mi.textContent='−';
      var sp=document.createElement('span'); sp.textContent=it.q;
      var pl=document.createElement('button'); pl.type='button'; pl.textContent='+';
      mi.addEventListener('click',function(){ it.q--; if(it.q<1){ cart.splice(idx,1); } render(); paintN(); });
      pl.addEventListener('click',function(){ it.q++; render(); paintN(); });
      qty.appendChild(mi); qty.appendChild(sp); qty.appendChild(pl);
      var del=document.createElement('button'); del.className='del'; del.type='button'; del.setAttribute('aria-label','مسح'); del.textContent='✕';
      del.addEventListener('click',function(){ cart.splice(idx,1); render(); paintN(); });
      row.appendChild(nm); row.appendChild(qty); row.appendChild(del);
      body.appendChild(row);
    });
  }
  function add(item){
    var f=cart.filter(function(x){return x.name===item.name && x.grade===item.grade;})[0];
    if(f){ f.q++; } else { cart.push(item); }
    paintN(); render();
    toast('اتضاف للطلب — '+item.name+' · '+item.grade);
  }
  $$('.card').forEach(function(c){
    var name=$('h3',c).textContent.trim();
    var addBtn=$('.add',c);
    if(!addBtn) return;
    addBtn.addEventListener('click',function(){
      var sel=$('.wt.on',c);
      add({name:name, grade:sel?sel.textContent.trim():'غير محدد', q:1});
    });
  });

  var drawer=$('#cart'), shade=$('#shade');
  function openCart(){
    drawer.classList.add('on'); shade.classList.add('on');
    drawer.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
  }
  function closeCart(){
    drawer.classList.remove('on'); shade.classList.remove('on');
    drawer.setAttribute('aria-hidden','true'); document.body.style.overflow='';
  }
  $('#cartBtn').addEventListener('click',openCart);
  $('#cartX').addEventListener('click',closeCart);
  shade.addEventListener('click',closeCart);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeCart(); });

  function waOpen(text){ window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(text),'_blank'); }
  $('#checkout').addEventListener('click',function(){
    if(!cart.length){ toast('السلة فاضية — اختار المادة والصف الأول'); return; }
    var lines=['طلب حجز من مركز أجيال التعليمي',''];
    cart.forEach(function(it,i){ lines.push((i+1)+') '+it.name+' — '+it.grade+' — عدد '+it.q); });
    var note=$('#note').value.trim();
    if(note){ lines.push(''); lines.push('ملاحظة: '+note); }
    lines.push(''); lines.push('محتاج أعرف المواعيد المتاحة والسعر.');
    waOpen(lines.join('\n'));
  });
  $('#fabWa').addEventListener('click',function(e){
    e.preventDefault();
    waOpen('السلام عليكم، عايز أسأل عن الحجز في مركز أجيال التعليمي.');
  });
  $('#yr').textContent=new Date().getFullYear();
})();
