(function(){

  function toast(msg){
    var t=document.getElementById('toast');
    if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
    t.textContent=msg;t.classList.add('on');
    clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},1500);
    var b=document.getElementById('cartN');
    if(b){b.classList.add('bump');setTimeout(function(){b.classList.remove('bump')},420)}
  }

  var root=document.documentElement, WA='201001366035';
  var sv=null;try{sv=localStorage.getItem('king-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#fbf5ee':'#14100d')}
  meta();
  var tb=document.getElementById('themeBtn');
  tb&&tb.addEventListener('click',function(){
    document.body.classList.add('theming');
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('king-theme',n)}catch(e){}meta();
    setTimeout(function(){document.body.classList.remove('theming')},520);
  });

  var prog=document.getElementById('prog');
  function onScroll(){
    var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
    if(prog){prog.style.width='100%';var pp=max>0?Math.min(1,Math.max(0,h.scrollTop/max)):0;prog.style.transformOrigin='right center';prog.style.transform='scaleX('+pp+')'}
    var hi=document.getElementById('hi');
    if(hi&&innerWidth>900&&scrollY<900)hi.style.transform='translateY('+(scrollY*.05)+'px)';
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();

  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -8% 0px'});
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){io.observe(e)});
  var co=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;var el=e.target;co.unobserve(el);
    var end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/26));
    var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t},45);
  })},{threshold:.5});
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){co.observe(e)});
  var mqi=document.getElementById('mqi');if(mqi)mqi.innerHTML+=mqi.innerHTML;

  var IMG={mix:'mixed',kabab:'kofta',kofta:'kofta',chops:'chops',pan:'pan',steak:'steak',mezze:'mezze',bread:'bread',flame:'flame',hero:'hero'};
  var MENU={
    'مشويات':[
      {n:'كباب بلدي',d:'كباب لحم مفروم متبل على الفحم',img:'pan'},
      {n:'كفتة مشوية',d:'كفتة بلدي بالبقدونس والبصل',img:'kofta'},
      {n:'ريش ضاني',d:'ريش ضاني مشوية على الفحم',img:'chops'},
      {n:'مشكل مشويات',d:'كباب + كفتة + ريش + شيش',img:'mixed'},
      {n:'شيش طاووق',d:'قطع دجاج متبلة مشوية',img:'hero'},
      {n:'ستيك لحم',d:'ستيك بلدي مشوي مع صوص',img:'steak'},
      {n:'حمام مشوي',d:'حمام محشي على الفحم',img:'flame'},
      {n:'سجق شرقي',d:'سجق بلدي مشوي مع طماطم',img:'kofta'}
    ],
    'طواجن':[
      {n:'طاجن لحمة فرن',d:'لحمة بلدي في طاجن فخار',img:'steak'},
      {n:'طاجن بطاطس باللحمة',d:'بطاطس وطماطم مع قطع لحمة',img:'mixed'},
      {n:'طاجن مكرونة باللحمة',d:'مكرونة بالبشاميل واللحمة',img:'pan'},
      {n:'طاجن كوارع',d:'كوارع مطبوخة بالتوابل',img:'mixed'}
    ],
    'مقبلات':[
      {n:'سلطة خضرا',d:'طماطم وخيار وبصل وليمون',img:'mezze'},
      {n:'بابا غنوج',d:'باذنجان مشوي بالطحينة',img:'mezze'},
      {n:'طحينة',d:'طحينة بلدي بالليمون',img:'mezze'},
      {n:'مخلل مشكل',d:'مخلل بيتي',img:'mezze'},
      {n:'عيش بلدي',d:'عيش طازة من الفرن',img:'bread'},
      {n:'أرز بالشعرية',d:'أرز مع شعرية محمرة',img:'bread'}
    ],
    'إضافات':[
      {n:'شطة مشوية',d:'شطة على الفحم',img:'flame'},
      {n:'بصل مشوي',d:'بصل مشوي مع الطلب',img:'pan'},
      {n:'مشروب غازي',d:'كولا / سبرايت',img:'hero'},
      {n:'مياه معدنية',d:'زجاجة مياه',img:'hero'}
    ]
  };

  var cart={};try{cart=JSON.parse(localStorage.getItem('king-cart')||'{}')}catch(e){cart={}}
  function save(){try{localStorage.setItem('king-cart',JSON.stringify(cart))}catch(e){}}
  function count(){var n=0;for(var k in cart)n+=cart[k];return n}
  function paintCart(){
    var n=count();
    var a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.style.display=n?'inline-flex':'none'}if(b)b.textContent=n;
    var body=document.getElementById('cbody'),cc=document.getElementById('cCount');
    if(cc)cc.textContent=n;
    if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من المنيو.</p>';return}
    var html='';
    Object.keys(cart).forEach(function(k){
      html+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';
    });
    body.innerHTML=html;
    var send=document.getElementById('sendOrder');
    if(send){
      var lines=Object.keys(cart).map(function(k){return '• '+k+' × '+cart[k]}).join('\n');
      send.href='https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم، عايز أطلب من ملك الضاني:\n'+lines+'\n\nالاسم: \nالعنوان: ');
    }
  }
  function add(name){
    cart[name]=(cart[name]||0)+1;save();paintCart();
    toast('اتضاف للسلة: '+name);
  }
  document.addEventListener('click',function(e){
    var p=e.target.closest('[data-p]'),m=e.target.closest('[data-m]');
    if(p){var k=p.dataset.p;cart[k]=(cart[k]||0)+1;save();paintCart()}
    if(m){var k2=m.dataset.m;cart[k2]--;if(cart[k2]<=0)delete cart[k2];save();paintCart()}
  });

  var tabs=document.getElementById('tabs'),grid=document.getElementById('menuGrid');
  function draw(cat){
    grid.innerHTML='';
    MENU[cat].forEach(function(it){
      var a=document.createElement('article');a.className='mc';
      a.innerHTML='<img src="img/'+(IMG[it.img]||'mixed')+'.jpg" alt="'+it.n+'"><div class="mcb"><h3>'+it.n+'</h3><p>'+it.d+'</p><div class="mcf"><em>السعر على واتساب</em><button>أضف</button></div></div>';
      a.querySelector('button').addEventListener('click',function(ev){
        add(it.n);var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');
        setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1400);
      });
      grid.appendChild(a);
    });
    Array.prototype.forEach.call(tabs.children,function(b){b.classList.toggle('on',b.textContent===cat)});
  }
  if(tabs&&grid){
    Object.keys(MENU).forEach(function(cat,i){
      var b=document.createElement('button');b.type='button';b.textContent=cat;
      b.addEventListener('click',function(){draw(cat)});tabs.appendChild(b);
      if(i===0)setTimeout(function(){draw(cat)},0);
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('.addcombo'),function(b){
    b.addEventListener('click',function(){add(b.dataset.name);b.textContent='اتضاف ✓';setTimeout(function(){b.textContent='أضف للسلة'},1400)});
  });

  var ov=document.getElementById('ov'),ct=document.getElementById('cart');
  function closeCart(){ov&&ov.classList.remove('on');ct&&ct.classList.remove('on')}
  document.getElementById('openCart')&&document.getElementById('openCart').addEventListener('click',function(){ov.classList.add('on');ct.classList.add('on')});
  document.getElementById('mbCart')&&document.getElementById('mbCart').addEventListener('click',function(e){e.preventDefault();ov.classList.add('on');ct.classList.add('on')});
  document.getElementById('closeCart')&&document.getElementById('closeCart').addEventListener('click',closeCart);
  ov&&ov.addEventListener('click',closeCart);

  var acc=document.getElementById('acc');
  if(acc)Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(q){
    var b=q.querySelector('button'),a=q.querySelector('.a');
    b.addEventListener('click',function(){
      var open=q.classList.contains('open');
      Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(o){o.classList.remove('open');o.querySelector('.a').style.maxHeight=null});
      if(!open){q.classList.add('open');a.style.maxHeight=a.scrollHeight+'px'}
    });
  });

  var v=document.getElementById('expl');
  if(v){var vo=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting&&!v.paused)v.pause()})},{threshold:.2});vo.observe(v)}

  paintCart();
})();


(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // parallax on marked images
  var px=[].slice.call(document.querySelectorAll('[data-px]'));
  px.forEach(function(el){ el.style.willChange='transform'; });
  function frame(){
    var vh=innerHeight;
    px.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.bottom<-200||r.top>vh+200) return;
      var mid=(r.top+r.height/2-vh/2)/vh;
      var amt=parseFloat(el.getAttribute('data-px'))||14;
      el.style.transform='translate3d(0,'+(-mid*amt).toFixed(1)+'px,0) scale(1.06)';
    });
    ticking=false;
  }
  var ticking=false;
  function onScroll(){ if(!ticking){ticking=true;requestAnimationFrame(frame)} }
  addEventListener('scroll',onScroll,{passive:true}); frame();
  // subtle tilt on cards (pointer devices only)
  if(matchMedia('(hover:hover)').matches){
    [].slice.call(document.querySelectorAll('.pc,.mc,.sc,.cat,.bcard,.lookrow,.pr,.ig4 article')).forEach(function(c){
      c.addEventListener('pointermove',function(e){
        var r=c.getBoundingClientRect();
        var dx=(e.clientX-r.left)/r.width-.5, dy=(e.clientY-r.top)/r.height-.5;
        c.style.transform='perspective(700px) rotateX('+(-dy*4).toFixed(2)+'deg) rotateY('+(dx*4).toFixed(2)+'deg) translateY(-3px)';
      });
      c.addEventListener('pointerleave',function(){ c.style.transform=''; });
    });
  }
  // staggered reveal for grid children
  [].slice.call(document.querySelectorAll('.pg,.gg,.og,.cg4,.s3,.ig4,.brow,.kgrid,.mgrid,.rg,.sizes,.steps,.s3')).forEach(function(g){
    [].slice.call(g.children).forEach(function(ch,i){
      if(ch.classList.contains('rv')) ch.style.transitionDelay=(i*70)+'ms';
    });
  });
})();

/* polish pass: scroll-spy + back to top */
(function(){
  var btt=document.getElementById('btt');
  if(btt){addEventListener('scroll',window.rq(function(){btt.classList.toggle('on',scrollY>720)}),{passive:true});
    btt.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});}
  var links=[].slice.call(document.querySelectorAll('.nv a[href^="#"]'));
  if(!links.length)return;
  var secs=links.map(function(a){var id=a.getAttribute('href').slice(1);return document.getElementById(id)});
  var tick=false;
  function spy(){tick=false;var y=scrollY+150,idx=-1;
    if(!secs._o||!secs._t||Date.now()-secs._t>1500){secs._o=secs.map(function(s){return s?s.offsetTop:0});secs._t=Date.now()}secs._o.forEach(function(v,i){if(v<=y)idx=i});
    links.forEach(function(a,i){a.classList.toggle('on',i===idx)});}
  addEventListener('scroll',window.rq(function(){if(!tick){tick=true;requestAnimationFrame(spy)}}),{passive:true});
  spy();
})();
