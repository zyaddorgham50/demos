(function(){
  var WA='https://wa.me/201061005627';
  var ITEMS=[
    {n:'مندي لحم',img:'mandi-meat',d:'رز على الحجر مع لحمة ضاني مستوية في الفرن الحجري.',t:'الأكثر طلبًا'},
    {n:'مندي فراخ',img:'mandi-chick',d:'فراخ متبلة بالبهارات الحارة، رز مندي وطعم دخان خفيف.',t:''},
    {n:'كابسة لحم',img:'kabsa',d:'رز كابسة بالتوابل مع قطع لحم وصوص طماطم.',t:''},
    {n:'برياني فراخ',img:'biryani',d:'برياني بالزعفران والبهارات، مع زبادي بالخيار.',t:''},
    {n:'صينية مشكلة',img:'feast',d:'لحم وفراخ ومشويات على صينية واحدة، للعزومات.',t:'للعزومة'},
    {n:'رز على الحجر',img:'rice',d:'طبق رز مندي ساده، يتطلب مع أي مشوي.',t:''},
    {n:'مشويات مشكلة',img:'grill',d:'كباب وكفتة وشيش على الفحم مع رز وسلطة.',t:''},
    {n:'طبق فرد',img:'plate',d:'طبق فردي فيه رز ولحمة وسلطة، مناسب للغداء.',t:''},
    {n:'مقبلات وسلطات',img:'side',d:'سلطة خضرا، طحينة، ومخلل — طبق يتشارك.',t:''},
    {n:'رز أخضر بالدجاج',img:'green',d:'رز بالكزبرة والشبت مع قطع دجاج مشوي.',t:''},
    {n:'طاجن لحم',img:'tagin',d:'لحمة مطبوخة في طاجن مع بهارات وطماطم، تتقدم سخنة.',t:''},
    {n:'مندي نص فرخة',img:'chick2',d:'نص فرخة على الرز المندي مع صوص الثومية.',t:''},
    {n:'كباب مشوي',img:'kebab',d:'كباب لحمة مفرومة على الفحم مع رز وسلطة.',t:''},
    {n:'كفتة مشوية',img:'kofta',d:'كفتة بلدي متبهّرة ومشوية على الفحم، تتقدم سخنة.',t:'الأكثر طلبًا'},
    {n:'شيش طاووق',img:'shish',d:'قطع فراخ متبلة بالزبادي والليمون على أسياخ الفحم.',t:''},
    {n:'سجق مشوي',img:'sausage',d:'سجق بلدي مشوي مع فلفل وطماطم.',t:''},
    {n:'صينية مشاوي مشتركة',img:'platter',d:'كباب وكفتة وشيش وسجق على صينية واحدة للعيلة.',t:'للعزومة'},
    {n:'طبق مقبلات',img:'mezze',d:'حمص وطحينة وسلطة خضرا ومخلل، يتشارك على السفرة.',t:''},
    {n:'عيش بلدي على الفحم',img:'bread',d:'عيش بلدي طالع من الفرن، يتقدم مع المشويات.',t:''},
    {n:'صينية كفتة بالطحينة',img:'grilltray',d:'كفتة في صينية مع طحينة وصلصة، تدخل الفرن قبل التقديم.',t:''},
    {n:'سفرة العزومة',img:'feast2',d:'مشويات ومقبلات ورز على سفرة واحدة، تتظبط على عدد الأفراد.',t:'للعزومة'},
    {n:'مشويات على الفحم',img:'coal',d:'تشكيلة مشويات اليوم على الفحم، تتأكد معانا على واتساب.',t:''}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('kh-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('kh-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  var root=document.documentElement;
  try{var th=localStorage.getItem('kh-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('kh-theme',cur)}catch(e){}
  });

  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اختار صينية أو طبق من المنيو.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من خليها مشاوي — الزقازيق:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والوقت يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  /* tray builder */
  var sel={kind:'مندي لحم',size:'فرد',extra:'بدون'};
  function sumTxt(){return sel.kind+' — '+sel.size+' — '+sel.extra}
  function paintSum(){var e=document.getElementById('sumTxt');if(e)e.textContent=sumTxt()}
  [['kind','kind'],['size','size'],['extra','extra']].forEach(function(pair){
    var box=document.getElementById(pair[0]);if(!box)return;
    box.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      [].forEach.call(box.children,function(x){x.classList.remove('on')});b.classList.add('on');
      sel[pair[1]]=b.getAttribute('data-v');paintSum();
    });
  });
  var at=document.getElementById('addTray');
  if(at)at.addEventListener('click',function(){
    var key='صينية '+sumTxt();cart[key]=(cart[key]||0)+1;save();paint();toast('اتضافت الصينية');
  });

  /* dishes */
  var grid=document.getElementById('grid');
  if(grid){
    ITEMS.forEach(function(it){
      var el=document.createElement('article');el.className='dish rv';
      el.innerHTML='<img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy" decoding="async">'+
        '<div class="db"><h3>'+it.n+'</h3><small>'+it.d+'</small>'+
        '<div class="drow"><span class="price">السعر على واتساب</span><button class="add" data-n="'+it.n+'">أضف</button></div></div>';
      grid.appendChild(el);
    });
    grid.addEventListener('click',function(e){
      var a=e.target.closest('.add');if(!a)return;
      var n=a.getAttribute('data-n');cart[n]=(cart[n]||0)+1;save();paint();toast('اتضاف: '+n);
    });
  }

  var drawer=document.getElementById('cart'),scrim=document.getElementById('scrim');
  function openCart(){drawer.classList.add('on');scrim.classList.add('on')}
  function closeCart(){drawer.classList.remove('on');scrim.classList.remove('on')}
  var cb=document.getElementById('cartBtn');if(cb)cb.addEventListener('click',openCart);
  var xb=document.getElementById('closeCart');if(xb)xb.addEventListener('click',closeCart);
  if(scrim)scrim.addEventListener('click',closeCart);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeCart()});
  if(drawer)drawer.addEventListener('click',function(e){
    var m=e.target.closest('[data-m]'),p=e.target.closest('[data-p]');
    if(m){var k=m.getAttribute('data-m');cart[k]--;if(cart[k]<=0)delete cart[k];save();paint()}
    if(p){var k2=p.getAttribute('data-p');cart[k2]=(cart[k2]||0)+1;save();paint()}
  });

  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08}):null;
  var els=document.querySelectorAll('.rv');
  for(var i=0;i<els.length;i++){if(io)io.observe(els[i]);else els[i].classList.add('in')}
  setTimeout(function(){var e2=document.querySelectorAll('.rv');for(var j=0;j<e2.length;j++){if(e2[j].getBoundingClientRect().top<innerHeight)e2[j].classList.add('in')}},900);

  paintSum();paint();
})();
