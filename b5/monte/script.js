(function(){

  function toast(msg){
    var t=document.getElementById('toast');
    if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
    t.textContent=msg;t.classList.add('on');
    clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},1500);
    var b=document.getElementById('cartN');
    if(b){b.classList.add('bump');setTimeout(function(){b.classList.remove('bump')},420)}
  }

  var root=document.documentElement,WA='201021003456';
  var sv=null;try{sv=localStorage.getItem('monte-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#f5f8fb':'#0b1622')}
  meta();
  var tb=document.getElementById('themeBtn');
  tb&&tb.addEventListener('click',function(){
    document.body.classList.add('theming');
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('monte-theme',n)}catch(e){}meta();
    setTimeout(function(){document.body.classList.remove('theming')},520);
  });
  var prog=document.getElementById('prog');
  addEventListener('scroll',function(){
    var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
    if(prog)prog.style.width=(max>0?(h.scrollTop/max)*100:0)+'%';
  },{passive:true});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){io.observe(e)});
  var co=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;var el=e.target;co.unobserve(el);
    var end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/22));
    var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t},50);
  })},{threshold:.5});
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){co.observe(e)});
  var mqi=document.getElementById('mqi');if(mqi)mqi.innerHTML+=mqi.innerHTML;

  var P=[
    {n:'تلاجة ١٦ قدم',c:'تبريد',s:'نوفروست · إنفرتر',img:'fridge'},
    {n:'ديب فريزر',c:'تبريد',s:'٤ أدراج',img:''},
    {n:'غسالة أوتوماتيك',c:'غسيل',s:'٧ — ٩ كجم',img:'wash'},
    {n:'غسالة أطباق',c:'غسيل',s:'١٢ فرد',img:''},
    {n:'بوتاجاز ٥ عيون',c:'طبخ',s:'أمان كامل',img:'kitchen'},
    {n:'ميكروويف',c:'طبخ',s:'٢٥ لتر',img:'small'},
    {n:'تلفزيون ٥٥ بوصة',c:'شاشات',s:'4K سمارت',img:'tv'},
    {n:'تلفزيون ٦٥ بوصة',c:'شاشات',s:'4K سمارت',img:'living'},
    {n:'تكييف ١.٥ حصان',c:'تكييف',s:'بارد فقط',img:''},
    {n:'سخان كهرباء',c:'منزلي',s:'٥٠ — ٨٠ لتر',img:''},
    {n:'غلاية مياه',c:'منزلي',s:'١.٥ لتر',img:''},
    {n:'خلاط',c:'منزلي',s:'٥٠٠ واط',img:''}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('monte-cart')||'{}')}catch(e){cart={}}
  function save(){try{localStorage.setItem('monte-cart',JSON.stringify(cart))}catch(e){}}
  function count(){var n=0;for(var k in cart)n+=cart[k];return n}
  function paint(){
    var n=count();
    var a=document.getElementById('cartN'),b=document.getElementById('cartN2'),cc=document.getElementById('cCount');
    if(a)a.textContent=n;if(b)b.textContent=n;if(cc)cc.textContent=n;
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من الكتالوج.</p>';return}
    var html='';
    Object.keys(cart).forEach(function(k){
      html+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';
    });
    body.innerHTML=html;
    var send=document.getElementById('sendOrder');
    if(send){var lines=Object.keys(cart).map(function(k){return '• '+k+' × '+cart[k]}).join('\n');
      send.href='https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم، عايز أستفسر عن الأجهزة دي من مونت كارلو:\n'+lines+'\n\nالاسم: \nالمنطقة: ');}
  }
  document.addEventListener('click',function(e){
    var p=e.target.closest('[data-p]'),m=e.target.closest('[data-m]');
    if(p){cart[p.dataset.p]=(cart[p.dataset.p]||0)+1;save();paint()}
    if(m){var k=m.dataset.m;cart[k]--;if(cart[k]<=0)delete cart[k];save();paint()}
  });
  var grid=document.getElementById('grid'),flt=document.getElementById('flt');
  var cats=['الكل','تبريد','غسيل','طبخ','شاشات','تكييف','منزلي'];
  var cur='الكل';
  function draw(){
    grid.innerHTML='';
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p){
      var a=document.createElement('article');a.className='pc';
      var media=p.img?'<img src="img/'+p.img+'.jpg" alt="'+p.n+'">':'<div class="ph"><span>'+p.n+'</span><i>'+p.c+'</i></div>';
      a.innerHTML=media+'<div class="pcb"><b>'+p.n+'</b><small>'+p.s+'</small><div class="pcf"><em>السعر على واتساب</em><button>أضف</button></div></div>';
      a.querySelector('button').addEventListener('click',function(ev){
        cart[p.n]=(cart[p.n]||0)+1;save();paint();toast('اتضاف للسلة: '+p.n);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');
        setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      grid.appendChild(a);
    });
    Array.prototype.forEach.call(flt.children,function(b){b.classList.toggle('on',b.textContent===cur)});
  }
  if(flt){cats.forEach(function(c){var b=document.createElement('button');b.type='button';b.textContent=c;
    b.addEventListener('click',function(){cur=c;draw()});flt.appendChild(b)});draw()}
  var brow=document.getElementById('brow');
  if(brow)['هيتاشي','إل جي','سامسونج','توشيبا','بيكو','فريش'].forEach(function(b){
    var d=document.createElement('div');d.className='bcard';d.textContent=b;brow.appendChild(d)});

  var ov=document.getElementById('ov'),ct=document.getElementById('cart');
  function open(){ov.classList.add('on');ct.classList.add('on')}
  function close(){ov.classList.remove('on');ct.classList.remove('on')}
  document.getElementById('openCart').addEventListener('click',open);
  document.getElementById('mbCart').addEventListener('click',function(e){e.preventDefault();open()});
  document.getElementById('closeCart').addEventListener('click',close);
  ov.addEventListener('click',close);

  var acc=document.getElementById('acc');
  if(acc)Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(q){
    var b=q.querySelector('button'),a=q.querySelector('.a');
    b.addEventListener('click',function(){
      var o=q.classList.contains('open');
      Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(x){x.classList.remove('open');x.querySelector('.a').style.maxHeight=null});
      if(!o){q.classList.add('open');a.style.maxHeight=a.scrollHeight+'px'}
    });
  });
  var v=document.getElementById('expl');
  if(v){var vo=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting&&!v.paused)v.pause()})},{threshold:.2});vo.observe(v)}
  paint();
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
