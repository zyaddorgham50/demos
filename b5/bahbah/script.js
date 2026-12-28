/* جمبري بحبح */
(function(){
  'use strict';
  var root=document.documentElement;
  var WA='https://wa.me/201119872721';

  /* ---------- theme ---------- */
  var tg=document.getElementById('themeBtn');
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#f7f2e8':'#05222c')}
  var sv=null;try{sv=localStorage.getItem('bahbah-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  meta();
  if(tg)tg.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('bahbah-theme',n)}catch(e){}meta();
  });

  /* ---------- header shrink + scroll spy + top btn ---------- */
  var hd=document.getElementById('hd'), topb=document.getElementById('top');
  var links=[].slice.call(document.querySelectorAll('#nav a'));
  var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))}).filter(Boolean);
  function onScroll(){
    var y=window.scrollY||0;
    if(hd)hd.classList.toggle('sm',y>30);
    if(topb)topb.classList.toggle('on',y>700);
    var cur=null;
    secs.forEach(function(s){if(s.getBoundingClientRect().top<=140)cur=s.id});
    if(cur)links.forEach(function(a){a.classList.toggle('on',a.getAttribute('href')==='#'+cur)});
    var hi=document.querySelector('.himg img');
    if(hi&&y<900)hi.style.transform='scale('+(1.06+y*0.00012)+')';
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  if(topb)topb.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});

  /* ---------- burger ---------- */
  var bg=document.getElementById('burger');
  if(bg)bg.addEventListener('click',function(){document.body.classList.toggle('navopen')});
  links.forEach(function(a){a.addEventListener('click',function(){document.body.classList.remove('navopen')})});

  /* ---------- reveal ---------- */
  var rvs=[].slice.call(document.querySelectorAll('.rv'));
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
    },{rootMargin:'0px 0px -8% 0px',threshold:.08});
    rvs.forEach(function(el,i){el.style.transitionDelay=(Math.min(i%4,3)*70)+'ms';io.observe(el)});
  }else{rvs.forEach(function(el){el.classList.add('in')})}

  /* ---------- helpers ---------- */
  var AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  function ar(n){return String(n).replace(/[0-9]/g,function(d){return AR[+d]})}
  function money(n){return ar(n)+' ج'}

  /* ---------- menu data ---------- */
  var MENU=[
    {id:'s1',c:'shrimp',n:'جمبري مشوي',d:'جمبري على الفحم بالليمون والثوم، مع صوص جانبي.',p:420,u:'كيلو',img:'shrimp-grill.jpg',b:'الأكثر طلبًا'},
    {id:'s2',c:'shrimp',n:'جمبري بالصوص',d:'جمبري في صوص طماطم وثوم حار، يتقدم مع عيش.',p:280,u:'طبق',img:'shrimp-sauce.jpg'},
    {id:'s3',c:'shrimp',n:'جمبري مقلي',d:'جمبري مقلي مقرمش، بيتقدم مع ليمون وصوص.',p:400,u:'كيلو',img:'shrimp-fried.jpg'},
    {id:'s4',c:'shrimp',n:'طبق جمبري مشكل',d:'جمبري مشوي ومقلي في طبق واحد للفرد.',p:320,u:'طبق',img:'shrimp-bowl.jpg'},
    {id:'s5',c:'shrimp',n:'جمبري بالليمون والثوم',d:'جمبري سوتيه بالثوم والليمون والزبدة.',p:340,u:'طبق',img:'shrimp-plate.jpg'},
    {id:'f1',c:'fish',n:'سمك بلطي مقلي',d:'بلطي مقلي مقرمش من بره وطري من جوه.',p:140,u:'كيلو',img:'fish-fried.jpg'},
    {id:'f2',c:'fish',n:'سمك بوري مشوي',d:'بوري مشوي على الجريل، متبل بالكمون والليمون.',p:190,u:'كيلو',img:'fish-grill.jpg'},
    {id:'f3',c:'fish',n:'فيليه سمك مشوي',d:'فيليه سمك مشوي مع ليمون وأعشاب.',p:220,u:'طبق',img:'fishplate.jpg'},
    {id:'f4',c:'fish',n:'صينية سمك مشكل',d:'تشكيلة سمك مشوي ومقلي للعيلة.',p:560,u:'صينية',img:'fish-tray.jpg',b:'للعيلة'},
    {id:'f5',c:'fish',n:'سمك سنجاري',d:'سمك متبل بالشطة والليمون ومشوي زي ما بيتعمل في البيت.',p:210,u:'طبق',img:'fish-tray2.jpg'},
    {id:'f6',c:'fish',n:'رنجة وفسيخ',d:'رنجة مدخنة وفسيخ — موسمي، اسأل عليه.',p:260,u:'كيلو',img:'fish-ice.jpg',b:'موسمي'},
    {id:'c1',c:'shell',n:'كابوريا',d:'كابوريا مشوية أو بالصوص، بتنضف قبل التقديم.',p:320,u:'كيلو',img:'crab.jpg'},
    {id:'c2',c:'shell',n:'استاكوزا',d:'استاكوزا مشوية بالزبدة والثوم.',p:650,u:'كيلو',img:'lobster.jpg'},
    {id:'c3',c:'shell',n:'كاليماري مقلي',d:'حلقات كاليماري مقرمشة مع صوص الثوم.',p:240,u:'طبق',img:'calamari.jpg',b:'مقرمش'},
    {id:'c4',c:'shell',n:'محار',d:'محار طازة على الثلج مع ليمون.',p:360,u:'طبق',img:'oyster.jpg'},
    {id:'e1',c:'extra',n:'شوربة سيفود',d:'شوربة جمبري وسمك بالكريمة والليمون.',p:90,u:'طبق',img:'soup.jpg'},
    {id:'e2',c:'extra',n:'طبق سيفود مشكل',d:'جمبري وسمك وكاليماري في طبق واحد للفرد.',p:380,u:'طبق',img:'mix.jpg',b:'الأشهر'},
    {id:'e3',c:'extra',n:'بطاطس مقلية',d:'بطاطس مقرمشة مع الصوص اللي تحبه.',p:45,u:'طبق',img:'chips.jpg'}
  ];

  var grid=document.getElementById('mgrid');
  function card(it){
    return '<article class="mcard" data-c="'+it.c+'">'+
      '<div class="ph"><img src="img/'+it.img+'" alt="'+it.n+'" loading="lazy">'+(it.b?'<span class="bdg">'+it.b+'</span>':'')+'</div>'+
      '<div class="bd"><b>'+it.n+'</b><p>'+it.d+'</p>'+
      '<div class="ft"><span class="price">'+money(it.p)+'<small>'+it.u+' · تقديري</small></span>'+
      '<button class="addb" data-id="'+it.id+'"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>أضف</button></div>'+
      '</div></article>';
  }
  if(grid)grid.innerHTML=MENU.map(card).join('');

  /* ---------- chips ---------- */
  var chips=document.getElementById('chips');
  if(chips)chips.addEventListener('click',function(e){
    var b=e.target.closest('.chip'); if(!b)return;
    [].slice.call(chips.children).forEach(function(c){c.classList.toggle('on',c===b)});
    var c=b.getAttribute('data-c');
    [].slice.call(grid.children).forEach(function(el,i){
      var show=(c==='all'||el.getAttribute('data-c')===c);
      el.style.display=show?'':'none';
      if(show){el.style.animation='none';el.offsetHeight;el.style.animation='pop .4s both';el.style.animationDelay=(i*30)+'ms'}
    });
  });

  /* ---------- cart ---------- */
  var cart={}, cN=document.getElementById('cartN'), cB=document.getElementById('cartB'),
      cT=document.getElementById('cartT'), drawer=document.getElementById('cart'),
      ov=document.getElementById('ov'), waBtn=document.getElementById('waBtn'),
      toast=document.getElementById('toast'), toastT=document.getElementById('toastT');
  try{var st=localStorage.getItem('bahbah-cart');if(st)cart=JSON.parse(st)||{}}catch(e){}

  function count(){var n=0;for(var k in cart)n+=cart[k];return n}
  function total(){var t=0;for(var k in cart){var it=MENU.filter(function(m){return m.id===k})[0];if(it)t+=it.p*cart[k]}return t}
  function save(){try{localStorage.setItem('bahbah-cart',JSON.stringify(cart))}catch(e){}}
  function paint(){
    var n=count();
    if(cN)cN.textContent=ar(n);
    if(!cB)return;
    var keys=Object.keys(cart).filter(function(k){return cart[k]>0});
    if(!keys.length){cB.innerHTML='<p class="empty">السلة فاضية — ضيف من المنيو.</p>'}
    else{
      cB.innerHTML=keys.map(function(k){
        var it=MENU.filter(function(m){return m.id===k})[0];if(!it)return '';
        return '<div class="ci"><img src="img/'+it.img+'" alt=""><div class="nm">'+it.n+'<small>'+money(it.p)+' '+it.u+'</small></div>'+
          '<div class="q"><button data-dec="'+k+'">−</button><span>'+ar(cart[k])+'</span><button data-inc="'+k+'">+</button></div></div>';
      }).join('');
    }
    if(cT)cT.textContent=money(total())+' تقديري';
    if(waBtn){
      if(keys.length){
        var lines=keys.map(function(k){
          var it=MENU.filter(function(m){return m.id===k})[0];
          return '• '+it.n+' × '+cart[k];
        }).join('\n');
        var msg='طلب من موقع جمبري بحبح:\n'+lines+'\n\nالإجمالي التقديري: '+total()+' ج';
        waBtn.href=WA+'?text='+encodeURIComponent(msg);
      }else{waBtn.href=WA}
    }
  }
  function toastShow(txt){
    if(!toast)return;
    if(toastT)toastT.textContent=txt;
    toast.classList.add('on');
    clearTimeout(toast._t);toast._t=setTimeout(function(){toast.classList.remove('on')},1900);
  }
  function add(id,silent){
    cart[id]=(cart[id]||0)+1;save();paint();
    if(!silent){var it=MENU.filter(function(m){return m.id===id})[0];toastShow('تمت إضافة '+(it?it.n:'الطبق')+' للسلة')}
  }
  function open(){if(!drawer)return;drawer.classList.add('on');if(ov)ov.classList.add('on')}
  function close(){if(!drawer)return;drawer.classList.remove('on');if(ov)ov.classList.remove('on')}

  document.addEventListener('click',function(e){
    var a=e.target.closest('.addb');
    if(a){e.preventDefault();add(a.getAttribute('data-id'),false);return}
    var inc=e.target.closest('[data-inc]'), dec=e.target.closest('[data-dec]');
    if(inc){add(inc.getAttribute('data-inc'),true);return}
    if(dec){var k=dec.getAttribute('data-dec');cart[k]=(cart[k]||0)-1;if(cart[k]<=0)delete cart[k];save();paint();return}
  });
  var oc=document.getElementById('openCart'), cc=document.getElementById('closeCart');
  if(oc)oc.addEventListener('click',open);
  if(cc)cc.addEventListener('click',close);
  if(ov)ov.addEventListener('click',close);
  addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  paint();

  /* ---------- faq ---------- */
  [].slice.call(document.querySelectorAll('.q')).forEach(function(q){
    var b=q.querySelector('button'), a=q.querySelector('.a');
    b.addEventListener('click',function(){
      var on=q.classList.toggle('on');
      a.style.maxHeight=on?(a.scrollHeight+8)+'px':'0px';
    });
  });

  /* ---------- year ---------- */
  var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
})();
