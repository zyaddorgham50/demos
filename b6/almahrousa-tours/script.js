(function(){
  var WA='201002156002';
  var cart=[];
  var $=function(s,r){return (r||document).querySelector(s)};
  var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};

  /* theme */
  var tb=$('#themeBtn');
  if(tb) tb.addEventListener('click',function(){
    var h=document.documentElement;
    h.setAttribute('data-theme',h.getAttribute('data-theme')==='dark'?'light':'dark');
  });

  /* mobile menu */
  var nav=$('#nav'),bg=$('#burger');
  if(bg) bg.addEventListener('click',function(){nav.classList.toggle('open')});
  $$('.nav-links a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open')})});

  /* reveal with fallback */
  var rv=$$('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
    },{threshold:.08,rootMargin:'0px 0px -40px 0px'});
    rv.forEach(function(el){io.observe(el)});
  } else { rv.forEach(function(el){el.classList.add('in')}); }
  setTimeout(function(){rv.forEach(function(el){el.classList.add('in')})},2500);

  /* toast */
  var tEl=$('#toast'),tT;
  function toast(msg){
    tEl.textContent=msg; tEl.classList.add('on');
    clearTimeout(tT); tT=setTimeout(function(){tEl.classList.remove('on')},2200);
  }

  /* cart */
  var drawer=$('#cart'),back=$('#back'),body=$('#cartBody'),cnt=$('#cartN'),tot=$('#cartTotal');
  function priceOf(it){ return it.price? it.price*it.qty : null; }
  function render(){
    var n=cart.reduce(function(s,i){return s+i.qty},0);
    cnt.textContent=n;
    if(!cart.length){ body.innerHTML='<p class="empty">طلبك فاضي — اختار برنامج من فوق وضيفه.</p>'; }
    else{
      body.innerHTML=cart.map(function(it){
        return '<div class="ci">'+
          '<div class="ci-name">'+it.name+'</div>'+
          '<div class="ci-meta">عدد الأفراد: '+it.qty+' · '+(it.price? it.price.toLocaleString('en-US')+' جنيه للفرد':'السعر على واتساب')+'</div>'+
          '<div class="ci-qty"><button class="qty-b" data-q="-1" data-id="'+it.id+'">−</button><span class="qty-n">'+it.qty+'</span><button class="qty-b" data-q="1" data-id="'+it.id+'">+</button></div>'+
          '<button class="ci-del" data-del="'+it.id+'">امسح من الطلب</button>'+
        '</div>';
      }).join('');
    }
    var known=cart.every(function(i){return i.price}), sum=cart.reduce(function(s,i){return s+(priceOf(i)||0)},0);
    tot.textContent=(cart.length&&known)? sum.toLocaleString('en-US')+' جنيه' : 'السعر على واتساب';
  }
  function openDrawer(){ drawer.classList.add('on'); back.classList.add('on'); document.body.style.overflow='hidden'; }
  function closeDrawer(){ drawer.classList.remove('on'); back.classList.remove('on'); document.body.style.overflow=''; }
  function add(id,name,price){
    var f=cart.filter(function(i){return i.id===id})[0];
    if(f){ f.qty++; } else { cart.push({id:id,name:name,price:price||0,qty:1}); }
    render(); toast('تم إضافة «'+name+'» لطلبك');
  }
  $$('.add-btn').forEach(function(b){
    b.addEventListener('click',function(){
      var card=b.closest('.prog');
      add(b.getAttribute('data-add'),card.getAttribute('data-name'),parseInt(card.getAttribute('data-price')||'0',10));
    });
  });
  if(body) body.addEventListener('click',function(e){
    var q=e.target.closest('.qty-b'), d=e.target.closest('.ci-del');
    if(q){
      var id=q.getAttribute('data-id'), step=parseInt(q.getAttribute('data-q'),10);
      cart=cart.map(function(i){ if(i.id===id){ i.qty=Math.max(1,i.qty+step); } return i; });
      render();
    }
    if(d){
      var did=d.getAttribute('data-del');
      cart=cart.filter(function(i){return i.id!==did}); render();
    }
  });
  var cb=$('#cartBtn'); if(cb) cb.addEventListener('click',openDrawer);
  var cc=$('#cartClose'); if(cc) cc.addEventListener('click',closeDrawer);
  if(back) back.addEventListener('click',closeDrawer);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeDrawer(); });

  /* whatsapp */
  function msg(){
    var head='مساء الخير، أنا من موقع المحروسة للسياحة.';
    if(!cart.length) return head+' عايز أعرف تفاصيل البرامج والأسعار.';
    var lines=cart.map(function(i){return '• '+i.name+' — عدد الأفراد: '+i.qty});
    return head+' عايز أحجز:\n'+lines.join('\n')+'\nممكن التفاصيل والسعر؟';
  }
  function go(){ window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg()),'_blank'); }
  var dw=$('#drawerWa'); if(dw) dw.addEventListener('click',go);
  var wb=$('#waBtn'); if(wb) wb.addEventListener('click',go);

  render();
})();
