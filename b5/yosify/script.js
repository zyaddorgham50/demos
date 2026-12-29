(function(){
  var WA='https://wa.me/201070751521';
  var P=[
    {n:'بقلاوة بالفستق',s:'طبقات رقيقة بالسمن والفستق — تتقطع بالكيلو.',c:'شرقي',img:'baklava',u:'كيلو'},
    {n:'كنافة بالقشطة',s:'كنافة ناعمة بالقشطة والفستق — سخنة أو ساقعة.',c:'شرقي',img:'kunafa',u:'كيلو'},
    {n:'تشكيلة شرقية',s:'بقلاوة وكنافة ومعمول في علبة واحدة — تتظبط على العدد.',c:'شرقي',img:'oriental',u:'علبة'},
    {n:'معمول',s:'معمول محشّي بالتمر أو المربى — بالكيلو.',c:'شرقي',img:'maamoul',u:'كيلو'},
    {n:'تورتة شوكولاتة',s:'طبقات كيك شوكولاتة مع كريمة — بالحجم اللي تحدده.',c:'غربي',img:'cake',u:'تورتة'},
    {n:'براوني',s:'براوني شوكولاتة غني — بالقطعة.',c:'غربي',img:'brownie',u:'قطعة'},
    {n:'كرواسون',s:'كرواسون بالزبدة — طازة كل يوم.',c:'غربي',img:'croissant',u:'قطعة'},
    {n:'كاسات حلى',s:'كاسات حلى بطبقات كريمة وفواكه — بالقطعة.',c:'غربي',img:'cups',u:'قطعة'},
    {n:'دوناتس',s:'دوناتس بالشوكولاتة والملوّنات — بالقطعة.',c:'غربي',img:'donut',u:'قطعة'},
    {n:'حلى بصوص',s:'حلى بيتقدم مع صوص — بالقطعة.',c:'غربي',img:'sauce',u:'قطعة'},
    {n:'علبة تورتة',s:'علبة تورتة كاملة للتقديم أو الهدايا.',c:'علب',img:'box',u:'علبة'},
    {n:'تشكيلة مناسبات',s:'تشكيلة تتظبط على عدد الضيوف والمناسبة.',c:'علب',img:'cakes',u:'علبة'},
    {n:'صينية مناسبات',s:'صينية مشكّلة لأعياد الميلاد والمناسبات.',c:'علب',img:'table',u:'صينية'},
    {n:'مخبوزات صغيرة',s:'تشكيلة مخبوزات وحلويات صغيرة للضيافة.',c:'علب',img:'pastries',u:'علبة'}
  ];
  var REV=[
    {t:'طلبت علبة مشكّلة للعزومة ووصلت مرتبة والطعم زي ما توقعت.',n:'طلب عزومة'},
    {t:'الكنافة بالكريمة كانت أحلى حاجة في العلبة.',n:'طلب عائلي'},
    {t:'اتفقت معاهم على تورتة صغيرة لعيد ميلاد، وظبطوها على الميعاد.',n:'طلب مناسبة'},
    {t:'الأسعار واضحة على واتساب من الأول، مفيش مفاجآت.',n:'طلب مناسبات'},
    {t:'بقلاوة بالفستق كمية الفستق فيها محترمة فعلاً.',n:'طلب شخصي'},
    {t:'اتعاملت معاهم مرتين والطلب بيتبعت بسهولة على واتساب.',n:'عميل متكرر'}
  ];
  var FAQ=[
    ['الأسعار إيه؟','الأسعار بتتحدد على واتساب حسب النوع والوزن، لأن الكيلو بيتغير بحسب التشكيلة. ابعتلنا اللي محتاجه ونقولك السعر.'],
    ['بتوصلوا؟','التوصيل بيتأكد على واتساب حسب المنطقة والوقت.'],
    ['أقدر أطلب تورتة بحجم معين؟','أيوه، التورتة بتتظبط على الحجم اللي تحدده — ابعتلنا المقاس وعدد الأفراد.'],
    ['الطلب بياخد وقت قد إيه؟','الطلب العادي بيتجهز في نفس اليوم حسب المتاح، وطلبات المناسبات بتتحجز قبلها — اتأكد على واتساب.'],
    ['فيه علب هدايا جاهزة؟','فيه علب مشكّلة، والشكل والتشكيلة بيتظبطوا على واتساب حسب المناسبة.'],
    ['العنوان فين؟','ميدان العتبة الزرقاء في أسيوط. لو محتاج وصف أدق ابعتلنا على واتساب.']
  ];
  var grid=document.getElementById('grid'),chips=document.getElementById('chips');
  var cur='الكل',cart={};
  try{cart=JSON.parse(localStorage.getItem('yosify-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('yosify-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1600)}
  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)} if(b)b.textContent=n;
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من الأنواع.</p>'}
    else{
      var h='';
      Object.keys(cart).forEach(function(k){
        var it=P.filter(function(p){return p.n===k})[0]||{u:'كيلو'};
        h+='<div class="ci"><span>'+k+' <small style="color:var(--mut)">('+it.u+')</small></span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';
      });
      body.innerHTML=h;
    }
    var wa=document.getElementById('cwa');
    if(wa){
      var lines=['طلب من حلواني اليوسفي:',''];
      Object.keys(cart).forEach(function(k){
        var it=P.filter(function(p){return p.n===k})[0]||{u:''};
        lines.push('• '+k+' × '+cart[k]+' '+it.u);
      });
      lines.push('','السعر والتوصيل يتأكدوا معاكم.');
      wa.href=WA+'?text='+encodeURIComponent(lines.join('\n'));
    }
  }
  function draw(){
    if(!grid)return;
    grid.innerHTML='';
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p,i){
      var el=document.createElement('article');
      el.className='mc rv';
      el.innerHTML='<img'+(i<4?'':' loading="lazy"')+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="mcb"><b>'+p.n+'</b><small>'+p.s+'</small><div class="mcf"><em>السعر على واتساب</em><button>أضف</button></div></div>';
      el.querySelector('button').addEventListener('click',function(ev){
        cart[p.n]=(cart[p.n]||0)+1;save();paint();toast('اتضاف للسلة: '+p.n);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');
        setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      grid.appendChild(el);
      if(io)io.observe(el);else el.classList.add('in');
    });
  }
  if(chips){
    ['الكل','شرقي','غربي','علب'].forEach(function(c,i){
      var b=document.createElement('button');b.className='chip'+(i===0?' on':'');b.textContent=c;
      b.addEventListener('click',function(){
        cur=c;[].forEach.call(chips.children,function(x){x.classList.remove('on')});b.classList.add('on');draw();
      });
      chips.appendChild(b);
    });
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
  },{threshold:.1}):null;
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){if(io)io.observe(e);else e.classList.add('in')});

  // boxes
  var bx=document.getElementById('boxes-grid');
  if(bx){
    [['علبة تشكيلة شرقي','بقلاوة وكنافة وبسبوسة مع بعض في علبة واحدة.','box'],
     ['علبة مناسبات','تتظبط على عدد الضيوف والمناسبة.','table'],
     ['تشكيلة غربي','تورتة صغيرة مع حلويات صغيرة بالقطعة.','cake']].forEach(function(b){
      var d=document.createElement('article');d.className='bcard rv';
      d.innerHTML='<img loading="lazy" src="img/'+b[2]+'.jpg" alt="'+b[0]+'"><div><b>'+b[0]+'</b><small>'+b[1]+'</small></div>';
      bx.appendChild(d);if(io)io.observe(d);
    });
  }
  // gallery
  var gg=document.getElementById('gal-grid');
  if(gg){['baklava','kunafa','cake','maamoul','donut','oriental'].forEach(function(g){
    var im=document.createElement('img');im.loading='lazy';im.src='img/'+g+'.jpg';im.alt='حلويات';im.className='rv';
    gg.appendChild(im);if(io)io.observe(im);
  });}
  // reviews
  var rg=document.getElementById('rev-grid');
  if(rg){var h='<div class="rv">';REV.forEach(function(r){
    h+='<div class="rc"><div class="stars">★★★★★</div><p>'+r.t+'</p><b>'+r.n+'</b></div>';
  });rg.innerHTML=h+'</div>';}
  // faq
  var fq=document.getElementById('faq-list');
  if(fq){FAQ.forEach(function(q,i){
    var d=document.createElement('details');if(i===0)d.open=true;
    d.innerHTML='<summary>'+q[0]+'</summary><p>'+q[1]+'</p>';fq.appendChild(d);
  });}
  // theme
  var root=document.documentElement;
  var saved=null;try{saved=localStorage.getItem('yosify-theme')}catch(e){}
  if(saved)root.setAttribute('data-theme',saved);
  else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)root.setAttribute('data-theme','dark');
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',n);try{localStorage.setItem('yosify-theme',n)}catch(e){}
  });
  // cart ui
  var cartEl=document.getElementById('cart'),ov=document.getElementById('ov');
  function openC(){cartEl.classList.add('on');ov.classList.add('on')}
  function closeC(){cartEl.classList.remove('on');ov.classList.remove('on')}
  var oc=document.getElementById('openCart');if(oc)oc.addEventListener('click',openC);
  var cc=document.getElementById('closeCart');if(cc)cc.addEventListener('click',closeC);
  if(ov)ov.addEventListener('click',closeC);
  var mbc=document.getElementById('mbCart');if(mbc)mbc.addEventListener('click',function(e){e.preventDefault();openC()});
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('[data-p],[data-m]'):null;if(!t)return;
    var k=t.getAttribute('data-p')||t.getAttribute('data-m');
    if(t.hasAttribute('data-p'))cart[k]=(cart[k]||0)+1;
    else{cart[k]--;if(cart[k]<=0)delete cart[k]}
    save();paint();
  });
  // progress + back to top, rAF throttled
  var prog=document.getElementById('prog');
  var rq=function(f){var q=0;return function(){if(q)return;q=1;requestAnimationFrame(function(){q=0;f()})}};
  addEventListener('scroll',rq(function(){
    var h=document.documentElement.scrollHeight-innerHeight,p=h>0?Math.min(1,Math.max(0,scrollY/h)):0;
    if(prog)prog.style.transform='scaleX('+p+')';
  }),{passive:true});
  // scroll spy with cached offsets
  var links=[].slice.call(document.querySelectorAll('.nv a'));
  var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))}).filter(Boolean);
  if(secs.length){
    addEventListener('scroll',rq(function(){
      var y=scrollY+150,idx=-1;
      if(!secs._o||!secs._t||Date.now()-secs._t>1500){secs._o=secs.map(function(s){return s.offsetTop});secs._t=Date.now()}
      secs._o.forEach(function(t,i){if(t<=y)idx=i});
      links.forEach(function(a,i){a.classList.toggle('on',i===idx)});
    }),{passive:true});
  }
  var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
  paint();draw();
})();

/* reveal fallback: observe every .rv element (static + dynamic) */
(function(){
  var els=[].slice.call(document.querySelectorAll('.rv'));
  if(!els.length)return;
  function show(e){e.classList.add('in')}
  if('IntersectionObserver' in window){
    var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){show(e.target);o.unobserve(e.target)}})},{threshold:.08});
    els.forEach(function(e){o.observe(e)});
  } else { els.forEach(show) }
  setTimeout(function(){els.forEach(function(e){var r=e.getBoundingClientRect();if(r.top<innerHeight)show(e)})},900);
})();
