(function(){
  var WA='https://wa.me/201002128645';
  var ITEMS=[
    {n:'طاجن لحمة بالبصل',img:'tagin-meat',d:'لحمة بلدي بالبصل والبهار، بتتعمل على النار في طاجن فخار.'},
    {n:'طاجن بطاطس باللحمة',img:'tagin-potato',d:'بطاطس وطماطم مع قطع لحمة صغيرة، طعم بيتي.'},
    {n:'ملوخية بالدجاج',img:'molokhia',d:'ملوخية خضرا مقطعة بالسكين مع دجاج بلدي ورز.'},
    {n:'فطير مشلتت',img:'feteer',d:'فطير بلدي سادة أو حادق، من الفرن على الترابيزة.'},
    {n:'عيش بلدي',img:'bread',d:'عيش بلدي طازة بيتعمل في المطعم كل يوم.'},
    {n:'رز بالشعرية',img:'rice',d:'رز بالشعرية مع صوص طماطم وشطة حسب الطلب.'},
    {n:'كبدة إسكندراني',img:'kebda',d:'كبدة بالفلفل والليمون، تتقدم سخنة مع عيش.'},
    {n:'فول وطعمية',img:'foul',d:'فطار مصري كامل: فول بزيت حار وطعمية وسلطة.'},
    {n:'سلطة بلدي',img:'salad',d:'طماطم وخيار وبصل وبقدونس مع ليمون.'},
    {n:'مشويات مشكلة',img:'grill',d:'كباب وكفتة على الفحم مع رز وسلطة.'},
    {n:'حواوشي',img:'hawawshi',d:'عيش محشي لحمة مفرومة ومتبل، يتعمل في الفرن.'},
    {n:'سفرة العيلة',img:'bakery',d:'طاجن + رز + فطير + سلطة، تكفي ٤ أشخاص.'}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('sd-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('sd-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  var root=document.documentElement;
  try{var th=localStorage.getItem('sd-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('sd-theme',cur)}catch(e){}
  });

  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اختار من دفتر المنيو.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من مطعم الصعيدي — دمياط:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والوقت يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  var led=document.getElementById('ledger');
  if(led){
    ITEMS.forEach(function(it,i){
      var row=document.createElement('div');row.className='lrow';
      row.innerHTML='<span class="lnum">'+('0'+(i+1)).slice(-2)+'</span>'+
        '<img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy">'+
        '<div class="lmain"><b>'+it.n+'</b><small>'+it.d+'</small></div>'+
        '<div class="lend"><span class="ldots"></span><span class="lprice">السعر على واتساب</span><button class="add" data-n="'+it.n+'">أضف</button></div>';
      led.appendChild(row);
    });
    led.addEventListener('click',function(e){
      var a=e.target.closest('.add');if(!a)return;
      var n=a.getAttribute('data-n');cart[n]=(cart[n]||0)+1;save();paint();toast('اتضاف: '+n);
    });
  }

  /* booking */
  function bookLink(){
    var nm=(document.getElementById('bName')||{}).value||'';
    var pp=(document.getElementById('bPpl')||{}).value||'';
    var tm=(document.getElementById('bTime')||{}).value||'';
    var l=['حجز ترابيزة في مطعم الصعيدي','', 'الاسم: '+(nm||'—'),'عدد الأشخاص: '+pp,'الوقت: '+tm,'','ممكن تأكيد الحجز؟'];
    var a=document.getElementById('bSend');if(a)a.href=WA+'?text='+encodeURIComponent(l.join('\n'));
  }
  ['bName','bPpl','bTime'].forEach(function(id){var el=document.getElementById(id);if(el)el.addEventListener('input',bookLink)});
  bookLink();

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

  paint();
})();
