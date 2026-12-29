(function(){
  var WA='https://wa.me/201064590888';
  var P=[
    {n:'فستق حلبي',s:'فستق محمص — يتوزن على طلبك.',c:'مكسرات',img:'pistachio'},
    {n:'كاجو',s:'كاجو محمص وسط أو مملح.',c:'مكسرات',img:'cashew'},
    {n:'عين جمل',s:'عين جمل (جوز) — تحميص وسط.',c:'مكسرات',img:'walnut'},
    {n:'سوداني محمص',s:'سوداني بقشرة أو مقشر — تحميص غامق.',c:'مسليات',img:'peanut'},
    {n:'مشكل محمص',s:'خلطة مكسرات مشكلة — تتظبط على ذوقك.',c:'مكسرات',img:'mixed'},
    {n:'كستناء',s:'كستناء مشوية — موسمية، اسأل عليها.',c:'مسليات',img:'chestnut'},
    {n:'زبيب',s:'زبيب أحمر وأسود بالوزن.',c:'ناشف',img:'raisin'},
    {n:'بلح وتمر',s:'تشكيلة بلح وتمر بالوزن.',c:'ناشف',img:'dates'},
    {n:'تشكيلة مكسرات',s:'أطباق مكسرات متنوعة للضيافة.',c:'مكسرات',img:'bowls'},
    {n:'مكسرات بالعسل',s:'خلطة مكسرات بالعسل — تتطلب بالوزن.',c:'مسليات',img:'honey'}
  ];
  var W=['ربع','نص','كيلو'];
  var REV=[{t:'الفستق طازة ومحمص قدامي، الوزن مظبوط.',n:'عميل'},{t:'بطلب مشكل محمص كل شهر للبيت.',n:'عميل متكرر'},
    {t:'عين الجمل تحميصه مضبوط مش محروق.',n:'عميل'},{t:'الأسعار على واتساب واضحة والتوصيل وصل في نفس اليوم.',n:'طلب توصيل'},
    {t:'فرع محمود رشوان قريب وسهل الاستلام منه.',n:'عميل'},{t:'طلبت كمية للمكتب والوزن كان مضبوط.',n:'طلب مكتب'}];
  var FAQ=[['الأسعار إيه؟','الأسعار بتتحدد على واتساب حسب النوع والوزن — ابعتلنا اللي محتاجه.'],
    ['الوزن إيه؟','ربع، نص، وكيلو. ولو عايز وزن تاني قول على واتساب.'],
    ['بتوصلوا؟','التوصيل بيتأكد على واتساب حسب المنطقة.'],
    ['فيه تحميص على الطلب؟','أيوه، تقدر تحدد درجة التحميص (فاتح، وسط، غامق).'],
    ['الفروع فين؟','يسري راغب — سنتر أسيوط التجاري، ومحمود رشوان بجوار جامع مكة.'],
    ['بتقبلوا طلبات كبيرة؟','أيوه، اطلب قبلها على واتساب عشان يتجهز.']];
  var cur='الكل',cart={};
  try{cart=JSON.parse(localStorage.getItem('azab-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('azab-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}
  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}if(b)b.textContent=n;
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من المنيو.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k.replace('|',' — ')+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من محمصات عزب الحمصاني:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k.replace('|',' — ')+' × '+cart[k])});
      l.push('','السعر والتوصيل يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1}):null;
  function draw(){
    var g=document.getElementById('cat-list');if(!g)return;g.innerHTML='';
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p,i){
      var el=document.createElement('article');el.className='row rv';
      el.innerHTML='<img'+(i<5?'':' loading="lazy"')+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'">'+
        '<div class="txt"><div class="nm">'+p.n+'</div><div class="ds">'+p.s+'</div></div>'+
        '<div class="rt"><div class="wt">'+W.map(function(w,j){return '<button data-w="'+w+'" class="'+(j===2?'on':'')+'">'+w+'</button>'}).join('')+'</div>'+
        '<button class="add">أضف</button></div>';
      var chosen='كيلو';
      el.querySelectorAll('[data-w]').forEach(function(b){
        b.addEventListener('click',function(){chosen=b.getAttribute('data-w');el.querySelectorAll('[data-w]').forEach(function(x){x.classList.remove('on')});b.classList.add('on')});
      });
      el.querySelector('.add').addEventListener('click',function(ev){
        var k=p.n+'|'+chosen;cart[k]=(cart[k]||0)+1;save();paint();toast('اتضاف: '+p.n+' '+chosen);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      g.appendChild(el);if(io)io.observe(el);else el.classList.add('in');
    });
  }
  var chips=document.getElementById('chips');
  if(chips){['الكل','مكسرات','مسليات','ناشف'].forEach(function(c,i){
    var b=document.createElement('button');b.className='chip'+(i===0?' on':'');b.textContent=c;
    b.addEventListener('click',function(){cur=c;[].forEach.call(chips.children,function(x){x.classList.remove('on')});b.classList.add('on');draw()});
    chips.appendChild(b);});}
  var gg=document.getElementById('gal-grid');
  if(gg){['pistachio','cashew','mixed','dates','chestnut','scoop'].forEach(function(g){
    var im=document.createElement('img');im.loading='lazy';im.src='img/'+g+'.jpg';im.alt='محمصات';im.className='rv';gg.appendChild(im);if(io)io.observe(im);});}
  var rg=document.getElementById('rev-grid');
  if(rg){var h='<div class="rv3">';REV.forEach(function(r){h+='<div class="rc"><div class="stars">★★★★★</div><p>'+r.t+'</p><b>'+r.n+'</b></div>'});rg.innerHTML=h+'</div>';}
  var fq=document.getElementById('faq-list');
  if(fq){FAQ.forEach(function(q,i){var d=document.createElement('details');if(i===0)d.open=true;d.innerHTML='<summary>'+q[0]+'</summary><p>'+q[1]+'</p>';fq.appendChild(d)})}
  var root=document.documentElement,saved=null;try{saved=localStorage.getItem('azab-theme')}catch(e){}
  if(saved)root.setAttribute('data-theme',saved);else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)root.setAttribute('data-theme','dark');
  var tb=document.getElementById('themeBtn');if(tb)tb.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('azab-theme',n)}catch(e){}});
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
    if(t.hasAttribute('data-p'))cart[k]=(cart[k]||0)+1;else{cart[k]--;if(cart[k]<=0)delete cart[k]}
    save();paint();
  });
  var rq=function(f){var q=0;return function(){if(q)return;q=1;requestAnimationFrame(function(){q=0;f()})}};
  var prog=document.getElementById('prog');
  addEventListener('scroll',rq(function(){
    var h=document.documentElement.scrollHeight-innerHeight,p=h>0?Math.min(1,Math.max(0,scrollY/h)):0;
    if(prog)prog.style.transform='scaleX('+p+')';
  }),{passive:true});
  var links=[].slice.call(document.querySelectorAll('.nv a'));
  var secs=links.map(function(a){return document.querySelector(a.getAttribute('href'))}).filter(Boolean);
  if(secs.length){addEventListener('scroll',rq(function(){
    var y=scrollY+150,idx=-1;
    if(!secs._o||!secs._t||Date.now()-secs._t>1500){secs._o=secs.map(function(s){return s.offsetTop});secs._t=Date.now()}
    secs._o.forEach(function(t,i){if(t<=y)idx=i});
    links.forEach(function(a,i){a.classList.toggle('on',i===idx)});
  }),{passive:true});}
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
