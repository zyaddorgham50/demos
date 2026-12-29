(function(){

  function toast(msg){
    var t=document.getElementById('toast');
    if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
    t.textContent=msg;t.classList.add('on');
    clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},1500);
    var b=document.getElementById('cartN');
    if(b){b.classList.add('bump');setTimeout(function(){b.classList.remove('bump')},420)}
  }

  var root=document.documentElement,WA='201017186862';
  var sv=null;try{sv=localStorage.getItem('diamond-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='dark'?'#0e1512':'#f7f5ef')}
  meta();
  var tb=document.getElementById('themeBtn');
  tb&&tb.addEventListener('click',function(){
    document.body.classList.add('theming');
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',n);try{localStorage.setItem('diamond-theme',n)}catch(e){}meta();
    setTimeout(function(){document.body.classList.remove('theming')},520);
  });
  var prog=document.getElementById('prog');
  function onScroll(){
    var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
    if(prog){prog.style.width='100%';var pp=max>0?Math.min(1,Math.max(0,h.scrollTop/max)):0;prog.style.transformOrigin='right center';prog.style.transform='scaleX('+pp+')'}
    var hi=document.getElementById('hi');
    if(hi&&innerWidth>900&&scrollY<900)hi.style.transform='translateY('+(scrollY*.04)+'px)';
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){io.observe(e)});
  var co=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;var el=e.target;co.unobserve(el);
    var end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/24));
    var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t},50);
  })},{threshold:.5});
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){co.observe(e)});
  var mqi=document.getElementById('mqi');if(mqi)mqi.innerHTML+=mqi.innerHTML;

  var CATS=[['الكل','🛒'],['بقالة','🌾'],['ألبان','🥛'],['فراخ ولحوم','🍗'],['مخبوزات','🍞'],['منظفات','🧼']];
  var P=[
    {n:'أرز مصري',c:'بقالة',s:'كيلو / ٥ كيلو',img:'p_rice'},
    {n:'أرز بسمتي',c:'بقالة',s:'كيلو',img:'p_rice2'},
    {n:'مكرونة اسباجتي',c:'بقالة',s:'٥٠٠ جم',img:'p_pasta'},
    {n:'توابل وبهارات',c:'بقالة',s:'١٠٠ جم',img:'p_spice'},
    {n:'لبن طازج',c:'ألبان',s:'لتر',img:'p_milk'},
    {n:'جبنة رومي',c:'ألبان',s:'ربع كيلو',img:'p_cheese'},
    {n:'جبنة بيضاء',c:'ألبان',s:'نصف كيلو',img:'p_cheese'},
    {n:'فراخ طازة',c:'فراخ ولحوم',s:'كيلو',img:'p_chicken'},
    {n:'فراخ مجمدة',c:'فراخ ولحوم',s:'كيلو',img:'p_chicken2'},
    {n:'عيش بلدي',c:'مخبوزات',s:'٥ أرغفة',img:'p_bread'},
    {n:'توست / فينو',c:'مخبوزات',s:'كيس',img:'p_bread'},
    {n:'فواكه طازة',c:'بقالة',s:'كيلو',img:'p_fruit'},
    {n:'ورق مطبخ',c:'منظفات',s:'رول',img:'p_tissue'},
    {n:'منظف أرضيات',c:'منظفات',s:'١ لتر',img:'p_clean'},
    {n:'صابون سائل',c:'منظفات',s:'١ لتر',img:'p_soap'},
    {n:'مسحوق غسيل',c:'منظفات',s:'كيس',img:'p_clean'},
    {n:'عدس وفول',c:'بقالة',s:'كيلو',img:'p_legume'},
    {n:'زبادي',c:'ألبان',s:'علبة',img:'p_yogurt'}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('diamond-cart')||'{}')}catch(e){cart={}}
  function save(){try{localStorage.setItem('diamond-cart',JSON.stringify(cart))}catch(e){}}
  function count(){var n=0;for(var k in cart)n+=cart[k];return n}
  function paintCart(){
    var n=count();
    var a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.style.display=n?'inline-flex':'none'}if(b)b.textContent=n;
    var cc=document.getElementById('cCount');if(cc)cc.textContent=n;
    var body=document.getElementById('cbody');
    if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من الكتالوج.</p>';return}
    var html='';
    Object.keys(cart).forEach(function(k){
      html+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';
    });
    body.innerHTML=html;
    var send=document.getElementById('sendOrder');
    if(send){
      var lines=Object.keys(cart).map(function(k){return '• '+k+' × '+cart[k]}).join('\n');
      send.href='https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم، عايز أطلب من دياموند هايبر ماركت:\n'+lines+'\n\nالفرع: \nالاسم: \nالعنوان: ');
    }
  }
  document.addEventListener('click',function(e){
    var p=e.target.closest('[data-p]'),m=e.target.closest('[data-m]');
    if(p){cart[p.dataset.p]=(cart[p.dataset.p]||0)+1;save();paintCart()}
    if(m){var k=m.dataset.m;cart[k]--;if(cart[k]<=0)delete cart[k];save();paintCart()}
  });
  var grid=document.getElementById('grid'),filters=document.getElementById('filters'),cats=document.getElementById('cats'),q=document.getElementById('q');
  var cur='الكل',term='';
  function draw(){
    grid.innerHTML='';
    P.filter(function(p){return (cur==='الكل'||p.c===cur)&&(!term||p.n.indexOf(term)>-1)}).forEach(function(p){
      var a=document.createElement('article');a.className='pc';
      a.innerHTML='<img src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="pcb"><b>'+p.n+'</b><small>'+p.c+' · '+p.s+'</small><div class="pcf"><em>السعر في الفرع</em><button>أضف</button></div></div>';
      a.querySelector('button').addEventListener('click',function(ev){
        cart[p.n]=(cart[p.n]||0)+1;save();paintCart();toast('اتضاف للسلة: '+p.n);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');
        setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      grid.appendChild(a);
    });
    Array.prototype.forEach.call(filters.children,function(b){b.classList.toggle('on',b.textContent===cur)});
  }
  if(filters){
    CATS.forEach(function(c){
      var b=document.createElement('button');b.type='button';b.textContent=c[0];
      b.addEventListener('click',function(){cur=c[0];draw()});filters.appendChild(b);
    });
    CATS.slice(1).forEach(function(c){
      var d=document.createElement('div');d.className='cat';d.innerHTML='<em>'+c[1]+'</em>'+c[0];
      d.addEventListener('click',function(){cur=c[0];draw();document.getElementById('shop').scrollIntoView({behavior:'smooth'})});
      cats.appendChild(d);
    });
    draw();
  }
  q&&q.addEventListener('input',function(){term=q.value.trim();draw()});

  var ov=document.getElementById('ov'),ct=document.getElementById('cart');
  function open(){ov.classList.add('on');ct.classList.add('on')}
  function close(){ov.classList.remove('on');ct.classList.remove('on')}
  document.getElementById('openCart').addEventListener('click',open);
  document.getElementById('mbCart').addEventListener('click',function(e){e.preventDefault();open()});
  document.getElementById('closeCart').addEventListener('click',close);
  ov.addEventListener('click',close);

  var acc=document.getElementById('acc');
  if(acc)Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(qq){
    var b=qq.querySelector('button'),a=qq.querySelector('.a');
    b.addEventListener('click',function(){
      var o=qq.classList.contains('open');
      Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(x){x.classList.remove('open');x.querySelector('.a').style.maxHeight=null});
      if(!o){qq.classList.add('open');a.style.maxHeight=a.scrollHeight+'px'}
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
