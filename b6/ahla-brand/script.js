(function(){
  var WA='https://wa.me/201551883148';
  var ITEMS=[
    {n:'فستان صيفي',img:'rack6',d:'فستان قطن قصير، مقاسات S–L.',c:'نسائي'},
    {n:'طقم حريمي',img:'look2',d:'بلوزة وبنطلون، مناسب للخروج.',c:'نسائي'},
    {n:'بالطو حريمي',img:'look3',d:'بالطو خفيف للشتا، مقاسات M–XL.',c:'نسائي'},
    {n:'جاكيت رجالي',img:'look4',d:'جاكيت دنيم رجالي، مقاسات M–XL.',c:'رجالي'},
    {n:'قميص رجالي',img:'rack1',d:'قميص قطن مقلّم، مقاسات M–XL.',c:'رجالي'},
    {n:'بنطلون رجالي',img:'rack3',d:'بنطلون قماش للشغل والمناسبات.',c:'رجالي'},
    {n:'طقم أطفال',img:'kids1',d:'طقم صيفي للأطفال، سن ٢–٨.',c:'أطفال'},
    {n:'جاكيت أطفال',img:'kids2',d:'جاكيت خفيف للأطفال، سن ٤–١٠.',c:'أطفال'},
    {n:'أطقم مواليد',img:'rack5',d:'أطقم مواليد هدية، مقاسات صغيرة.',c:'أطفال'},
    {n:'طرح وأوشحة',img:'rack4',d:'طرح بألوان مختلفة، تتطلب مع أي لوك.',c:'نسائي'}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('ab-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('ab-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  var root=document.documentElement;
  try{var th=localStorage.getItem('ab-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('ab-theme',cur)}catch(e){}
  });

  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اختار من الأقسام.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من أحلي براند — سوهاج:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والمقاس يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  var grid=document.getElementById('grid'),filter='all';
  function render(){
    if(!grid)return;
    grid.innerHTML='';
    ITEMS.forEach(function(it){
      if(filter!=='all'&&it.c!==filter)return;
      var el=document.createElement('article');el.className='pc';
      el.innerHTML='<img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy">'+
        '<div class="pb"><h3>'+it.n+'</h3><small>'+it.d+'</small><small>'+it.c+'</small>'+
        '<div class="prow"><span class="price">السعر على واتساب</span><button class="add" data-n="'+it.n+'">أضف</button></div></div>';
      grid.appendChild(el);
    });
  }
  render();
  var tabs=document.getElementById('tabs');
  if(tabs)tabs.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;
    [].forEach.call(tabs.children,function(x){x.classList.remove('on')});b.classList.add('on');
    filter=b.getAttribute('data-c');render();
  });
  if(grid)grid.addEventListener('click',function(e){
    var a=e.target.closest('.add');if(!a)return;
    var n=a.getAttribute('data-n');cart[n]=(cart[n]||0)+1;save();paint();toast('اتضاف: '+n);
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
