(function(){
  var WA='201030307267', branch='فرع محمد على مكارم';
  var cart=[], toastT=null;

  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};

  /* reveal */
  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} });
  },{threshold:.12});
  $$('.rv').forEach(function(el,i){ el.style.transitionDelay=(i%4*60)+'ms'; io.observe(el); });

  /* header shadow */
  var hd=$('#hd');
  window.addEventListener('scroll',function(){ hd.classList.toggle('on',window.scrollY>10); },{passive:true});

  /* burger */
  var burger=$('#burger'), nav=$('#nav');
  burger.addEventListener('click',function(){
    burger.classList.toggle('on'); nav.classList.toggle('open');
  });
  $$('#nav a').forEach(function(a){ a.addEventListener('click',function(){ burger.classList.remove('on'); nav.classList.remove('open'); }); });

  /* video */
  var vid=$('.film-wrap video');
  if(vid){
    var vio=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ vid.play().catch(function(){}); } else { vid.pause(); } });
    },{threshold:.3});
    vio.observe(vid);
  }

  /* toast */
  function toast(msg){
    var t=$('#toast'); t.textContent=msg; t.classList.add('on');
    clearTimeout(toastT); toastT=setTimeout(function(){ t.classList.remove('on'); },2200);
  }

  /* filters */
  var chips=$$('#chips .chip'), cards=$$('#grid .card'), q=$('#q');
  var curF='all', curQ='';
  function apply(){
    cards.forEach(function(c){
      var okF = curF==='all' || c.getAttribute('data-cat')===curF;
      var okQ = !curQ || (c.getAttribute('data-name')||'').indexOf(curQ)>-1;
      c.style.display = (okF&&okQ) ? 'flex' : 'none';
    });
  }
  chips.forEach(function(b){
    b.addEventListener('click',function(){
      chips.forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); curF=b.getAttribute('data-f'); apply();
    });
  });
  q.addEventListener('input',function(){ curQ=q.value.trim(); apply(); });

  /* size pickers */
  $$('#grid .w').forEach(function(w){
    $$('.wt',w).forEach(function(b){
      b.addEventListener('click',function(){
        $$('.wt',w).forEach(function(x){x.classList.remove('on')});
        b.classList.add('on');
      });
    });
  });

  /* cart */
  function count(){ return cart.reduce(function(s,i){return s+i.q;},0); }
  function paintN(){
    var n=$('#cartN'); n.textContent=count();
    var b=$('#cartBtn'); b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick');
  }
  function render(){
    var body=$('#cartBody'), empty=$('#cartEmpty');
    $$('.li',body).forEach(function(x){x.remove()});
    if(!cart.length){ empty.style.display='block'; return; }
    empty.style.display='none';
    cart.forEach(function(it,idx){
      var row=document.createElement('div'); row.className='li';
      var nm=document.createElement('div'); nm.className='nm';
      nm.textContent=it.name;
      var sm=document.createElement('small'); sm.textContent='مقاس '+it.size; nm.appendChild(sm);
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
    var f=cart.filter(function(x){return x.name===item.name && x.size===item.size;})[0];
    if(f){ f.q++; } else { cart.push(item); }
    paintN(); render();
    toast('اتضاف للسلة — '+item.name+' · '+item.size);
  }
  $$('#grid .card').forEach(function(c){
    var name=$('h3',c).textContent.trim();
    $('.add',c).addEventListener('click',function(){
      var sel=$('.wt.on',c);
      add({name:name, size:sel?sel.textContent.trim():'M', q:1});
    });
  });

  /* drawer */
  var drawer=$('#cart'), shade=$('#shade');
  function openCart(){
    drawer.classList.add('on'); shade.classList.add('on');
    drawer.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
  }
  function closeCart(){
    drawer.classList.remove('on'); shade.classList.remove('on');
    drawer.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
  }
  $('#cartBtn').addEventListener('click',openCart);
  $('#cartX').addEventListener('click',closeCart);
  shade.addEventListener('click',closeCart);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeCart(); });

  /* checkout */
  function waOpen(text){
    window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(text),'_blank');
  }
  $$('.brb').forEach(function(b){b.addEventListener('click',function(){$$('.brb').forEach(function(x){x.classList.remove('on')});b.classList.add('on');branch=b.getAttribute('data-b');});});
  $('#checkout').addEventListener('click',function(){
    if(!cart.length){ toast('السلة فاضية — اختار من المنيو الأول'); return; }
    var lines=['طلب من كمونة',''];
    cart.forEach(function(it,i){ lines.push((i+1)+') '+it.name+' — '+it.size+' — عدد '+it.q); });
    var note=$('#note').value.trim();
    lines.push(''); lines.push('الفرع: '+branch);
    if(note){ lines.push('ملاحظة: '+note); }
    lines.push(''); lines.push('محتاج أعرف السعر والإجمالي.');
    waOpen(lines.join('\n'));
  });
  $('#fabWa').addEventListener('click',function(){
    waOpen('السلام عليكم، عايز أطلب من كمونة.');
  });
})();
