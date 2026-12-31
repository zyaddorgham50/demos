(function(){
  var WA='201009311204', KEY='ahmed-elrassam-cart';
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};

  /* reveal with fallback */
  var rvs=$$('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{threshold:.08});
    rvs.forEach(function(el,i){el.style.transitionDelay=(i%4*50)+'ms';io.observe(el);});
  } else { rvs.forEach(function(el){el.classList.add('in');}); }
  setTimeout(function(){rvs.forEach(function(el){el.classList.add('in');});},2200);

  var hd=$('#hd');
  if(hd) window.addEventListener('scroll',function(){hd.classList.toggle('on',window.scrollY>10);},{passive:true});
  var burger=$('#burger'),nav=$('#nav');
  if(burger&&nav) burger.addEventListener('click',function(){nav.classList.toggle('open');});

  var vid=$('.film-wrap video');
  if(vid&&'IntersectionObserver' in window){
    var vio=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){vid.play().catch(function(){});}else{vid.pause();}});},{threshold:.3});
    vio.observe(vid);
  }

  function toast(m){var t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');setTimeout(function(){t.classList.remove('on');},2200);}

  /* cart */
  function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]');}catch(e){return[];}}
  function save(c){try{localStorage.setItem(KEY,JSON.stringify(c));}catch(e){}}
  var cart=load();
  function count(){return cart.reduce(function(s,i){return s+i.q;},0);}
  function paintN(){
    var n=$('#cartN'); if(!n)return;
    n.textContent=count();
    var b=$('#cartBtn'); b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick');
  }
  paintN();

  function render(){
    var body=$('#cartBody'), empty=$('#cartEmpty');
    if(!body)return;
    $$('.li',body).forEach(function(x){x.remove();});
    if(!cart.length){ if(empty) empty.style.display='block'; return; }
    if(empty) empty.style.display='none';
    cart.forEach(function(it,idx){
      var row=document.createElement('div');row.className='li';
      var nm=document.createElement('div');nm.className='nm';nm.textContent=it.name;
      var sm=document.createElement('small');sm.textContent=it.grade;nm.appendChild(sm);
      var qty=document.createElement('div');qty.className='qty';
      var mi=document.createElement('button');mi.type='button';mi.textContent='−';
      var sp=document.createElement('span');sp.textContent=it.q;
      var pl=document.createElement('button');pl.type='button';pl.textContent='+';
      mi.addEventListener('click',function(){it.q--;if(it.q<1){cart.splice(idx,1);}save(cart);render();paintN();});
      pl.addEventListener('click',function(){it.q++;save(cart);render();paintN();});
      qty.appendChild(mi);qty.appendChild(sp);qty.appendChild(pl);
      var del=document.createElement('button');del.className='del';del.type='button';del.textContent='✕';del.setAttribute('aria-label','مسح');
      del.addEventListener('click',function(){cart.splice(idx,1);save(cart);render();paintN();});
      row.appendChild(nm);row.appendChild(qty);row.appendChild(del);
      body.appendChild(row);
    });
  }
  function add(item){
    var f=cart.filter(function(x){return x.name===item.name&&x.grade===item.grade;})[0];
    if(f){f.q++;}else{cart.push(item);}
    save(cart);paintN();render();toast('اتضاف للطلب — '+item.name+' · '+item.grade);
  }
  $$('.card').forEach(function(c){
    var h=$('h3',c), btn=$('.add',c);
    if(!h||!btn)return;
    btn.addEventListener('click',function(){
      var sel=$('.wt.on',c);
      add({name:h.textContent.trim(),grade:sel?sel.textContent.trim():'غير محدد',q:1});
    });
  });
  $$('.picks').forEach(function(g){$$('.wt',g).forEach(function(b){b.addEventListener('click',function(){$$('.wt',g).forEach(function(x){x.classList.remove('on')});b.classList.add('on');});});});
  $$('.add-plain').forEach(function(b){b.addEventListener('click',function(){add({name:b.getAttribute('data-name'),grade:'—',q:1});});});

  var drawer=$('#cart'),shade=$('#shade');
  function openCart(){if(!drawer)return;drawer.classList.add('on');shade.classList.add('on');drawer.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';render();}
  function closeCart(){if(!drawer)return;drawer.classList.remove('on');shade.classList.remove('on');drawer.setAttribute('aria-hidden','true');document.body.style.overflow='';}
  if($('#cartBtn'))$('#cartBtn').addEventListener('click',openCart);
  if($('#cartX'))$('#cartX').addEventListener('click',closeCart);
  if(shade)shade.addEventListener('click',closeCart);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeCart();});

  function waOpen(t){window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(t),'_blank');}
  function msg(){
    var lines=['طلب من أحمد الرسام للأثاث',''];
    cart.forEach(function(it,i){lines.push((i+1)+') '+it.name+' — '+it.grade+' — عدد '+it.q);});
    var n=$('#note'); if(n&&n.value.trim()){lines.push('');lines.push('ملاحظة: '+n.value.trim());}
    lines.push('');lines.push('محتاج أعرف المواعيد المتاحة والسعر.');
    return lines.join('\n');
  }
  if($('#checkout'))$('#checkout').addEventListener('click',function(){
    if(!cart.length){toast('السلة فاضية — اختار المادة الأول');return;}
    waOpen(msg());
  });
  if($('#fabWa'))$('#fabWa').addEventListener('click',function(e){e.preventDefault();waOpen('السلام عليكم، عايز أسأل عن الطلب من أحمد الرسام للأثاث.');});

  /* booking page: render summary */
  var sum=$('#summary');
  if(sum){
    render();
    function paint(){
      sum.innerHTML='';
      if(!cart.length){sum.innerHTML='<p class="note">مفيش حاجة في الطلب — اختار من صفحة المواد الأول.</p>';return;}
      cart.forEach(function(it){
        var d=document.createElement('div');d.className='li';
        d.innerHTML='<div class="nm">'+it.name+'<small>'+it.grade+'</small></div><div class="qty"><span>'+it.q+'</span></div>';
        sum.appendChild(d);
      });
    }
    paint();
    var send=$('#send');
    if(send)send.addEventListener('click',function(){
      if(!cart.length){toast('السلة فاضية');return;}
      var nm=$('#bname'), gr=$('#bgrade');
      var lines=['طلب حجز من Positive Energy',''];
      if(nm&&nm.value.trim())lines.push('الاسم: '+nm.value.trim());
      if(gr&&gr.value.trim())lines.push('الصف: '+gr.value.trim());
      lines.push('');
      cart.forEach(function(it,i){lines.push((i+1)+') '+it.name+' — '+it.grade+' — عدد '+it.q);});
      var n=$('#note'); if(n&&n.value.trim()){lines.push('');lines.push('ملاحظة: '+n.value.trim());}
      lines.push('');lines.push('محتاج أعرف المواعيد المتاحة والسعر.');
      waOpen(lines.join('\n'));
    });
  }

  /* counters */
  var cts=$$('[data-count]');
  if(cts.length && 'IntersectionObserver' in window){
    var cio=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting)return;
        var el=e.target, to=parseFloat(el.getAttribute('data-count')), suf=el.getAttribute('data-suffix')||'';
        var t0=performance.now(), dur=1200;
        function step(t){
          var k=Math.min(1,(t-t0)/dur), v=Math.round(to*(k<.5?2*k*k:-1+(4-2*k)*k));
          el.textContent=v+suf;
          if(k<1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
        cio.unobserve(el);
      });
    },{threshold:.4});
    cts.forEach(function(c){cio.observe(c);});
  }

  /* tilt (pointer only) */
  if(window.matchMedia('(hover:hover) and (pointer:fine)').matches && !window.matchMedia('(prefers-reduced-motion:reduce)').matches){
    $$('.tilt').forEach(function(c){
      c.addEventListener('mousemove',function(e){
        var r=c.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
        c.style.transform='perspective(800px) rotateY('+(x*7).toFixed(2)+'deg) rotateX('+(-y*7).toFixed(2)+'deg) translateY(-4px)';
      });
      c.addEventListener('mouseleave',function(){c.style.transform='';});
    });
  }

  /* hero parallax */
  var pl=$$('[data-par]');
  if(pl.length && !window.matchMedia('(prefers-reduced-motion:reduce)').matches){
    window.addEventListener('scroll',function(){
      var y=window.scrollY;
      pl.forEach(function(el){
        var k=parseFloat(el.getAttribute('data-par'))||.08;
        el.style.transform='translate3d(0,'+(y*k).toFixed(1)+'px,0)';
      });
    },{passive:true});
  }

  var yr=$('#yr'); if(yr) yr.textContent=new Date().getFullYear();
})();
