(function(){
  var WA='https://wa.me/201092967272';
  var ITEMS=[
    {n:'كشري وسط',img:'koshary',d:'رز وعدس ومكرونة وصلصة، الطبق الأساسي عندنا.'},
    {n:'كشري كبير',img:'koshary-big',d:'نفس الطبق بحجم أكبر، يكفي واحد جعان جدًا أو اتنين.'},
    {n:'رز وعدس',img:'rice',d:'رز بسمتي مع عدس بجبة وبصل مقرمش.'},
    {n:'طعمية',img:'taameya',d:'طعمية بتتعمل على النار قدامك، مقرمشة من بره.'},
    {n:'فول مدمس',img:'foul',d:'فول بالزيت الحار والليمون، مع عيش بلدي.'},
    {n:'مكرونة بالصلصة',img:'pasta',d:'مكرونة بصلصة طماطم وبهارات، تتقدم سخنة.'},
    {n:'سلطة بلدي',img:'salad',d:'طماطم وخيار وبصل وبقدونس مع ليمون.'},
    {n:'شطة ودقة',img:'shatta',d:'شطة حمرا ودقة بالكمون، على جنب مع أي طبق.'},
    {n:'بصل مقرمش',img:'onion',d:'بصل محمر ومقرمش، بيتقدم على الكشري أو على جنب.'},
    {n:'حمص شام',img:'hummus',d:'حمص بالكمون والزيت، طبق صغير يتشارك.'},
    {n:'شوربة عدس',img:'lentil',d:'شوربة عدس بالكمون والليمون، بتتقدم سخنة.'},
    {n:'فول بالزيت الحار',img:'foul2',d:'فول مدمس بزيت حار وليمون، مع عيش بلدي.'},
    {n:'طبق مقبلات',img:'mezze2',d:'حمص وطحينة وسلطة، طبق يتشارك على السفرة.'},
    {n:'حمص بالطحينة',img:'tahina',d:'حمص بالطحينة مع عيش، طبق صغير للفطار.'},
    {n:'عيش بلدي',img:'bread',d:'رغيف عيش بلدي طازة بيتعمل في المحل.'},
    {n:'طبق مشكل',img:'plate',d:'كشري + طعمية + سلطة في طبق واحد.'}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('sk-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('sk-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  var root=document.documentElement;
  try{var th=localStorage.getItem('sk-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('sk-theme',cur)}catch(e){}
  });

  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اعمل طبقك أو اختار من المنيو.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من شيخ الكار — دمياط:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والوقت يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  var sel={size:'كبير',ex:'عادي',with:'بدون'};
  function sumTxt(){return 'كشري '+sel.size+' — '+sel.ex+' — '+sel.with}
  function paintSum(){var e=document.getElementById('sumTxt');if(e)e.textContent=sumTxt()}
  [['size','size'],['ex','ex'],['with','with']].forEach(function(p){
    var box=document.getElementById(p[0]);if(!box)return;
    box.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      [].forEach.call(box.children,function(x){x.classList.remove('on')});b.classList.add('on');
      sel[p[1]]=b.getAttribute('data-v');paintSum();
    });
  });
  var ad=document.getElementById('addDish');
  if(ad)ad.addEventListener('click',function(){
    var key=sumTxt();cart[key]=(cart[key]||0)+1;save();paint();toast('اتضاف الطبق');
  });

  var grid=document.getElementById('grid');
  if(grid){
    ITEMS.forEach(function(it){
      var el=document.createElement('article');el.className='card rv';
      el.innerHTML='<img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy" decoding="async">'+
        '<div class="cb"><h3>'+it.n+'</h3><small>'+it.d+'</small>'+
        '<div class="crow"><span class="price">السعر على واتساب</span><button class="add" data-n="'+it.n+'">أضف</button></div></div>';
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
