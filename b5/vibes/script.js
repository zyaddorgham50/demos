(function(){
  var root=document.documentElement, WA='201212888761';
  var tg=document.getElementById('themeBtn');
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#fbf7f2':'#101615')}
  var sv=null;try{sv=localStorage.getItem('vibes-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  meta();
  if(tg)tg.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('vibes-theme',n)}catch(e){}meta();
  });

  var prog=document.getElementById('prog');
  addEventListener('scroll',window.rq(function(){
    if(prog){prog.style.width='100%';var h=document.documentElement.scrollHeight-innerHeight,p2=h>0?Math.min(1,Math.max(0,scrollY/h)):0;prog.style.transformOrigin='right center';prog.style.transform='scaleX('+p2+')'}
    var btt=document.getElementById('btt');if(btt)btt.classList.toggle('on',scrollY>700);
  }),{passive:true});

  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
  },{threshold:.12}):null;
  function watch(el){if(io)io.observe(el);else el.classList.add('in')}
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),watch);

  var co=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      var el=e.target,end=parseInt(el.dataset.count,10)||0,t=0;el.textContent='0',st=Math.max(1,Math.round(end/22));
      var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t.toLocaleString('ar-EG')},40);setTimeout(function(){clearInterval(id);el.textContent=end.toLocaleString('ar-EG')},1100);
      co.unobserve(el);
    });
  },{threshold:.6}):null;
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){if(co)co.observe(e)});

  /* marquee: duplicate content for seamless loop */
  var st=document.getElementById('strack');
  if(st){st.innerHTML=st.innerHTML+st.innerHTML}

  /* menu data — أقسام المحل، الأسعار على واتساب */
  var CATS=['الكل','قهوة ساخنة','قهوة باردة','فطور','حلويات','وجبات'];
  var P=[
    {n:'إسبريسو',c:'قهوة ساخنة',s:'شوت مركّز من بن مختص',img:'esp'},
    {n:'أمريكانو',c:'قهوة ساخنة',s:'إسبريسو ومية سخنة',img:'cup'},
    {n:'لاتيه',c:'قهوة ساخنة',s:'إسبريسو وحليب مبخّر',img:'latte2'},
    {n:'كابتشينو',c:'قهوة ساخنة',s:'حليب مبخّر برغوة كتير',img:'cap'},
    {n:'فلات وايت',c:'قهوة ساخنة',s:'حليب أكتر وقهوة أوضح',img:'amer'},
    {n:'موكا',c:'قهوة ساخنة',s:'قهوة وشوكولاتة وحليب',img:'mocha'},
    {n:'آيس لاتيه',c:'قهوة باردة',s:'إسبريسو وحليب وتلج',img:'ice1'},
    {n:'آيس موكا',c:'قهوة باردة',s:'قهوة وشوكولاتة باردة',img:'ice2'},
    {n:'فرابيه كراميل',c:'قهوة باردة',s:'مخفوق بارد بالكريمة',img:'frappe'},
    {n:'آيس سبانيش لاتيه',c:'قهوة باردة',s:'حليب مكثف وقهوة وتلج',img:'spanish'},
    {n:'فطور كامل',c:'فطور',s:'بيض وبيكون وبان كيك',img:'b1'},
    {n:'بان كيك',c:'فطور',s:'بان كيك وفواكه وصوص',img:'b2'},
    {n:'أومليت',c:'فطور',s:'بيض وجبنة وخضار',img:'b4'},
    {n:'توست فرنساوي',c:'فطور',s:'عيش محمّر وسكر وقرفة',img:'b3'},
    {n:'براوني',c:'حلويات',s:'شوكولاتة سخنة وآيس كريم',img:'cake1'},
    {n:'تشيز كيك',c:'حلويات',s:'قطعة تشيز كيك باردة',img:'cake2'},
    {n:'تيراميسو',c:'حلويات',s:'قهوة وكريمه وكاكاو',img:'cake5'},
    {n:'كيك شوكولاتة',c:'حلويات',s:'قطعة كيك طازة',img:'cake4'},
    {n:'برجر',c:'وجبات',s:'برجر لحمة وبطاطس',img:'burger'},
    {n:'ساندوتش دجاج',c:'وجبات',s:'دجاج وصوص وخس',img:'sand'},
    {n:'سلطة',c:'وجبات',s:'خضار طازة وصوص خفيف',img:'salad'}
  ];

  var grid=document.getElementById('grid'),cats=document.getElementById('cats'),cur='الكل';
  var cart={};try{cart=JSON.parse(localStorage.getItem('lapasta-cart')||'{}')}catch(e){cart={}}
  function save(){try{localStorage.setItem('lapasta-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;for(var k in cart)n+=cart[k];return n}
  function toast(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},1900)}

  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.style.display=n?'inline-flex':'none'}
    if(b)b.textContent=n;
    var list=document.getElementById('cartList');
    if(list){
      list.innerHTML='';
      var keys=Object.keys(cart);
      if(!keys.length){list.innerHTML='<div class="ce">السلة فاضية — اختار من المنيو.</div>'}
      keys.forEach(function(k){
        var d=document.createElement('div');d.className='ci';
        d.innerHTML='<div><b>'+k+'</b><small>السعر على واتساب</small></div><div class="qb"><button data-m="-" data-k="'+k+'">−</button><span>'+cart[k]+'</span><button data-m="+" data-k="'+k+'">+</button></div>';
        list.appendChild(d);
      });
      Array.prototype.forEach.call(list.querySelectorAll('button'),function(btn){
        btn.addEventListener('click',function(){
          var k=btn.dataset.k;
          if(btn.dataset.m==='-'){cart[k]--;if(cart[k]<=0)delete cart[k]}
          else cart[k]++;
          save();paint();
        });
      });
    }
    var wa=document.getElementById('waBtn');
    if(wa){
      var lines=['طلب من موقع Vibes:'];
      Object.keys(cart).forEach(function(k){lines.push('• '+k+' × '+cart[k])});
      if(Object.keys(cart).length===0)lines.push('(السلة فاضية)');
      lines.push('','الأصناف دي — محتاج أعرف السعر والوقت.');
      wa.href='https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n'));
    }
  }

  function draw(){
    if(!grid)return;
    grid.innerHTML='';var i=0;
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p){
      var a=document.createElement('article');a.className='mc rv';
      var lz="";
      a.innerHTML='<img'+lz+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="mcb"><b>'+p.n+'</b><small>'+p.s+'</small><div class="mcf"><em>السعر على واتساب</em><button>أضف</button></div></div>';
      a.querySelector('button').addEventListener('click',function(ev){
        cart[p.n]=(cart[p.n]||0)+1;save();paint();
        toast('اتضاف للسلة: '+p.n);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');
        setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      grid.appendChild(a);watch(a);
    });
  }

  if(cats){
    CATS.forEach(function(c){
      var b=document.createElement('button');b.textContent=c;if(c===cur)b.className='on';
      b.addEventListener('click',function(){
        cur=c;Array.prototype.forEach.call(cats.children,function(x){x.classList.toggle('on',x.textContent===cur)});draw();
      });
      cats.appendChild(b);
    });
  }
  draw();

  /* cart drawer */
  var cEl=document.getElementById('cart'),ov=document.getElementById('ov');
  function open(){if(!cEl)return;cEl.classList.add('on');cEl.setAttribute('aria-hidden','false');if(ov)ov.classList.add('on')}
  function close(){if(!cEl)return;cEl.classList.remove('on');cEl.setAttribute('aria-hidden','true');if(ov)ov.classList.remove('on')}
  ['openCart','openCart2'].forEach(function(id){var b=document.getElementById(id);if(b)b.addEventListener('click',open)});
  var cc=document.getElementById('closeCart');if(cc)cc.addEventListener('click',close);
  if(ov)ov.addEventListener('click',close);
  addEventListener('keydown',function(e){if(e.key==='Escape')close()});

  /* accordion */
  Array.prototype.forEach.call(document.querySelectorAll('.acc .q'),function(q){
    var b=q.querySelector('button');
    b.addEventListener('click',function(){
      Array.prototype.forEach.call(document.querySelectorAll('.acc .q'),function(o){if(o!==q)o.classList.remove('open')});
      q.classList.toggle('open');
    });
  });

  /* back to top */
  var btt=document.getElementById('btt');
  if(btt)btt.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});

  /* scroll spy */
  var links=[].slice.call(document.querySelectorAll('.nv a'));
  var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))}).filter(Boolean);
  if(secs.length){
    addEventListener('scroll',window.rq(function(){
      var y=scrollY+140,idx=-1;
      if(!secs._o||!secs._t||Date.now()-secs._t>1500){secs._o=secs.map(function(s){return s.offsetTop});secs._t=Date.now()}secs._o.forEach(function(t,i){if(t<=y)idx=i});
      links.forEach(function(a,i){a.classList.toggle('on',i===idx)});
    }),{passive:true});
  }

  var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
  paint();
})();
