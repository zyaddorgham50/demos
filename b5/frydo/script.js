(function(){
  var root=document.documentElement, WA='201222726519';
  var tg=document.getElementById('themeBtn');
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#fff8ef':'#12100e')}
  var sv=null;try{sv=localStorage.getItem('frydo-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  meta();
  if(tg)tg.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('frydo-theme',n)}catch(e){}meta();
  });

  /* progress + back to top */
  var prog=document.getElementById('prog'),btt=document.getElementById('btt');
  addEventListener('scroll',window.rq(function(){
    var h=document.body.scrollHeight-innerHeight;
    if(prog)prog.style.width='100%';var pp2=h>0?Math.min(1,Math.max(0,scrollY/h)):0;prog.style.transformOrigin='right center';prog.style.transform='scaleX('+pp2+')'
    if(btt)btt.classList.toggle('on',scrollY>700);
  }),{passive:true});
  if(btt)btt.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});

  /* reveal */
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
  },{threshold:.1}):null;
  function watch(el){if(io)io.observe(el);else el.classList.add('in')}
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),watch);

  /* counter */
  var co=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      var el=e.target,end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/20));
      el.textContent='0';
      var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t.toLocaleString('ar-EG')},40);
      setTimeout(function(){clearInterval(id);el.textContent=end.toLocaleString('ar-EG')},1100);
      co.unobserve(el);
    });
  },{threshold:.5}):null;
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){if(co)co.observe(e)});

  /* marquee */
  var tk=document.getElementById('tk');

  /* menu data */
  var CATS=['الكل','الدجاج','البرجر والساندوتشات','الأطباق الجانبية','المشروبات'];
  var P=[
    {n:'باكت فرايدو ٨ قطع',c:'الدجاج',s:'٨ قطع دجاج مقرمش + بطاطس',img:'bucket8'},
    {n:'باكت ١٢ قطعة',c:'الدجاج',s:'١٢ قطعة دجاج للعزومة',img:'bucket12'},
    {n:'٤ قطع دجاج',c:'الدجاج',s:'٤ قطع مقرمشة مع صوص',img:'hero'},
    {n:'ستربس ٥ قطع',c:'الدجاج',s:'شرائح صدر دجاج مقرمشة',img:'strips'},
    {n:'ناجتس ١٠ قطع',c:'الدجاج',s:'ناجتس دجاج مع صوص',img:'nuggets'},
    {n:'وينجز بافلو',c:'الدجاج',s:'أجنحة بصوص بافلو حار',img:'wings2'},
    {n:'فرايدو برجر',c:'البرجر والساندوتشات',s:'دجاج مقرمش وصوص وخس',img:'burger1'},
    {n:'دبل برجر',c:'البرجر والساندوتشات',s:'دبل لحمة وجبنة',img:'burger2'},
    {n:'برجر بيف',c:'البرجر والساندوتشات',s:'لحمة مشوية وجبنة شيدر',img:'burger3'},
    {n:'ساندوتش دجاج مقرمش',c:'البرجر والساندوتشات',s:'دجاج وصوص وخس في عيش طري',img:'sand1'},
    {n:'ساندوتش كرانشي',c:'البرجر والساندوتشات',s:'دجاج كرانشي وصوص حار',img:'sand2'},
    {n:'كومبو برجر',c:'البرجر والساندوتشات',s:'برجر + بطاطس + مشروب',img:'combo'},
    {n:'بطاطس مقلية',c:'الأطباق الجانبية',s:'بطاطس مقرمشة سخنة',img:'fries'},
    {n:'حلقات بصل',c:'الأطباق الجانبية',s:'حلقات بصل مقرمشة',img:'rings'},
        {n:'طبق مشكل',c:'الأطباق الجانبية',s:'قطع دجاج وصوص وسلطة',img:'platter'},
    {n:'كولا',c:'المشروبات',s:'مشروب غازي ساقع',img:'cola'},
    {n:'مشروبات متنوعة',c:'المشروبات',s:'كولا وشاي ومشروبات باردة',img:'drinks'}
  ];

  var chips=document.getElementById('chips'),mlist=document.getElementById('mlist'),cur='الكل';
  var cart={};try{cart=JSON.parse(localStorage.getItem('frydo-cart')||'{}')}catch(e){cart={}}
  function save(){try{localStorage.setItem('frydo-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;for(var k in cart)n+=cart[k].q;return n}
  function toast(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},1900)}

  function paintCount(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n.toLocaleString('ar-EG');a.style.display=n?'inline-flex':'none'}
  }

  function renderChips(){
    if(!chips)return;
    chips.innerHTML=CATS.map(function(c){
      return '<button class="chip'+(c===cur?' on':'')+'" data-c="'+c+'">'+c+'</button>';
    }).join('');
    Array.prototype.forEach.call(chips.querySelectorAll('.chip'),function(b){
      b.addEventListener('click',function(){cur=b.dataset.c;renderChips();renderList()});
    });
  }

  function renderList(){
    if(!mlist)return;
    var list=P.filter(function(p){return cur==='الكل'||p.c===cur});
    mlist.innerHTML=list.map(function(p,i){
      return '<article class="mi"><img src="img/'+p.img+'.jpg" alt="'+p.n+'" loading="lazy" decoding="async">'+
        '<div class="mib"><h4>'+p.n+'</h4><p>'+p.s+'</p>'+
        '<div class="mif"><em>السعر على واتساب</em>'+
        '<button class="addb" data-n="'+p.n+'" data-s="'+p.s+'" data-i="'+p.img+'">أضف</button></div></div></article>';
    }).join('');
    Array.prototype.forEach.call(mlist.querySelectorAll('.addb'),function(b){
      b.addEventListener('click',function(){
        addItem({n:b.dataset.n,s:b.dataset.s,img:b.dataset.i});
      });
    });
  }

  function addItem(it){
    var k=it.n;
    if(cart[k])cart[k].q++;else cart[k]={n:it.n,s:it.s,img:it.img,q:1};
    save();paintCount();renderDrawer();
    toast('تمت الإضافة — '+it.n);
  }

  /* combo buttons */
  Array.prototype.forEach.call(document.querySelectorAll('.cc .add'),function(b){
    b.addEventListener('click',function(){addItem({n:b.dataset.n,s:b.dataset.s,img:'combo'})});
  });

  /* drawer */
  var dr=document.getElementById('cart'),ov=document.getElementById('ov'),drList=document.getElementById('drList');
  function openDrawer(){if(dr){dr.classList.add('on');ov.classList.add('on')}}
  function closeDrawer(){if(dr){dr.classList.remove('on');ov.classList.remove('on')}}
  var cb=document.getElementById('openCart');
  if(cb)cb.addEventListener('click',openDrawer);
  var dc=document.getElementById('closeCart');
  if(dc)dc.addEventListener('click',closeDrawer);
  if(ov)ov.addEventListener('click',closeDrawer);
  addEventListener('keydown',function(e){if(e.key==='Escape')closeDrawer()});

  function renderDrawer(){
    if(!drList)return;
    var keys=Object.keys(cart);
    if(!keys.length){drList.innerHTML='<p class="empty">السلة فاضية — اختار من المنيو وابدأ.</p>'}
    else{
      drList.innerHTML=keys.map(function(k){
        var it=cart[k];
        return '<div class="ci"><img src="img/'+(it.img||'hero')+'.jpg" alt="'+it.n+'"><div><b>'+it.n+'</b><small>'+it.s+'</small></div>'+
          '<div class="qty"><button data-m="-" data-k="'+k+'">−</button><span>'+it.q+'</span><button data-m="+" data-k="'+k+'">+</button></div></div>';
      }).join('');
      Array.prototype.forEach.call(drList.querySelectorAll('.qty button'),function(b){
        b.addEventListener('click',function(){
          var k=b.dataset.k,d=b.dataset.m==='+'?1:-1;
          if(!cart[k])return;
          cart[k].q+=d;
          if(cart[k].q<1)delete cart[k];
          save();paintCount();renderDrawer();
        });
      });
    }
    var link=document.getElementById('waSend');
    if(link){
      var lines=keys.map(function(k){return '• '+cart[k].q+' × '+cart[k].n});
      var msg='طلب من موقع فرايدو:\n'+(lines.length?lines.join('\n'):'(لسه مفيش أصناف)')+'\n\nالاسم:\nالعنوان / الاستلام:\nملاحظات:';
      link.href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
    }
  }

  var cc=document.getElementById('clearCart');
  if(cc)cc.addEventListener('click',function(){cart={};save();paintCount();renderDrawer();toast('تم تفريغ السلة')});

  /* scroll spy */
  var secs=['menu','combos','why','gal','order'].map(function(id){return document.getElementById(id)}).filter(Boolean);
  var links={};
  Array.prototype.forEach.call(document.querySelectorAll('.nv a'),function(a){links[a.getAttribute('href').slice(1)]=a});
  if('IntersectionObserver' in window&&secs.length){
    var so=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting){
          Object.keys(links).forEach(function(k){links[k].classList.remove('on')});
          var l=links[e.target.id];if(l)l.classList.add('on');
        }
      });
    },{rootMargin:'-45% 0px -50% 0px'});
    secs.forEach(function(s){so.observe(s)});
  }

  renderChips();renderList();renderDrawer();paintCount();
})();
