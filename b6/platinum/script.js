(function(){
  var WA='https://wa.me/201066669850';
  var ITEMS=[
    {n:'V60',img:'v60',d:'قهوة مقطرة، تحميص فاتح، طعم فاكهي.'},
    {n:'إسبريسو',img:'espresso',d:'شوت مركز من تحميصة غامقة.'},
    {n:'كولد برو',img:'coldbrew',d:'منقوع ١٨ ساعة، بيتقدم على تلج.'},
    {n:'لاتيه',img:'latte',d:'إسبريسو مع لبن مبخر ورسمة على الوش.'},
    {n:'فلات وايت',img:'flatwhite',d:'لبن أقل ورغوة أنعم، طعم قهوة أوضح.'},
    {n:'كورتادو',img:'cortado',d:'إسبريسو مع شوية لبن متوازنة.'},
    {n:'أمريكانو',img:'americano',d:'إسبريسو مع مياه سخنة، خفيف وطويل.'},
    {n:'موكا',img:'mocha',d:'إسبريسو وشوكولاتة ولبن.'},
    {n:'شاي أعشاب',img:'tea',d:'شاي وكركديه ونعناع طازة.'},
    {n:'تحميص للبيت',img:'beans',d:'كيس ٢٥٠ أو ٥٠٠ جرام، تحميص على طلبك.'}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('pl-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('pl-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  var root=document.documentElement;
  try{var th=localStorage.getItem('pl-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('pl-theme',cur)}catch(e){}
  });

  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اعمل أوردرك أو اختار من المنيو.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من Platinum café:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والوقت يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  var sel={m:'V60',s:'وسط',l:'بدون'};
  function sumTxt(){return sel.m+' — '+sel.s+' — '+sel.l}
  function paintSum(){var e=document.getElementById('sumTxt');if(e)e.textContent=sumTxt()}
  [['m','m'],['s','s'],['l','l']].forEach(function(p){
    var box=document.getElementById(p[0]);if(!box)return;
    box.addEventListener('click',function(e){
      var b=e.target.closest('button');if(!b)return;
      [].forEach.call(box.children,function(x){x.classList.remove('on')});b.classList.add('on');
      sel[p[1]]=b.getAttribute('data-v');paintSum();
    });
  });
  var ac=document.getElementById('addCup');
  if(ac)ac.addEventListener('click',function(){
    var key=sumTxt();cart[key]=(cart[key]||0)+1;save();paint();toast('اتضاف الأوردر');
  });

  var rail=document.getElementById('rail');
  if(rail){
    ITEMS.forEach(function(it){
      var el=document.createElement('article');el.className='item';
      el.innerHTML='<img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy">'+
        '<div class="ib"><h3>'+it.n+'</h3><small>'+it.d+'</small>'+
        '<div class="irow"><span class="price">السعر على واتساب</span><button class="add" data-n="'+it.n+'">أضف</button></div></div>';
      rail.appendChild(el);
    });
    rail.addEventListener('click',function(e){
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
