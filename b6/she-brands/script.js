(function(){
  var WA='https://wa.me/201288822251';
  var ITEMS=[
    {n:'جاكيت دنيم',img:'denim',d:'جاكيت دنيم واسع، مقاسات S–L.',sz:['S','M','L'],tag:'أوتلت'},
    {n:'بوت وردي',img:'boots',d:'بوت طويل لون وردي، مقاس ٣٧–٤٠.',sz:['S','M'],tag:''},
    {n:'جيبة جلد',img:'skirt',d:'جيبة قصيرة جلد صناعي، مقاسات S–M.',sz:['S','M'],tag:'قطعة واحدة'},
    {n:'بالطو صوف',img:'coat',d:'بالطو صوف طويل، مناسب للشتا.',sz:['M','L','XL'],tag:''},
    {n:'توب كروب',img:'top',d:'توب قصير ستايل يومي، مقاسات S–M.',sz:['S','M'],tag:'جديد'},
    {n:'جاكيت بومبر',img:'jacket',d:'جاكيت بومبر أسود، مقاسات M–XL.',sz:['M','L','XL'],tag:''},
    {n:'طقم رمادي',img:'bw',d:'طقم رمادي بسيط، يلبس كاجوال.',sz:['S','M','L'],tag:''},
    {n:'ستايل شارع',img:'street',d:'لوك كامل من قطع المحل.',sz:['M','L'],tag:'لوك كامل'},
    {n:'لوك شتوي',img:'street2',d:'جاكيت وبوت وشنطة، لوك شتوي كامل.',sz:['S','M','L'],tag:''},
    {n:'إكسسوارات',img:'access',d:'شنط وأحزمة وإكسسوارات مختارة.',sz:['S','M','L','XL'],tag:''}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('sb-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('sb-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  var root=document.documentElement;
  try{var th=localStorage.getItem('sb-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('sb-theme',cur)}catch(e){}
  });

  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اختار قطعة ومقاسها.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من She Brands Outlet:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والمقاس يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  var grid=document.getElementById('grid');
  var filter='all';
  function render(){
    if(!grid)return;
    grid.innerHTML='';
    ITEMS.forEach(function(it){
      if(filter!=='all'&&it.sz.indexOf(filter)<0)return;
      var el=document.createElement('article');el.className='pc';
      el.innerHTML=(it.tag?'<span class="tag">'+it.tag+'</span>':'')+
        '<img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy">'+
        '<div class="pb"><h3>'+it.n+'</h3><small>'+it.d+'</small><small>مقاسات: '+it.sz.join(' / ')+'</small>'+
        '<div class="prow"><span class="price">السعر على واتساب</span><button class="add" data-n="'+it.n+'" data-sz="'+it.sz[0]+'">أضف</button></div></div>';
      grid.appendChild(el);
    });
  }
  render();
  var sizes=document.getElementById('sizes');
  if(sizes)sizes.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    [].forEach.call(sizes.children,function(x){x.classList.remove('on')});b.classList.add('on');
    filter=b.getAttribute('data-s');render();
  });
  if(grid)grid.addEventListener('click',function(e){
    var a=e.target.closest('.add');if(!a)return;
    var n=a.getAttribute('data-n'),sz=a.getAttribute('data-sz');
    var key=n+' — مقاس '+sz;cart[key]=(cart[key]||0)+1;save();paint();toast('اتضاف: '+n);
  });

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
