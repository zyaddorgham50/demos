(function(){
  var WA='https://wa.me/201010484470';
  var ITEMS=[
    {n:'كباب بلدي',img:'kabab',d:'لحمة بلدي مفرومة على السيخ، بتتشوي على الفحم لحد ما تطلع طري.',t:'الأكثر طلبًا',w:['ربع كيلو','نص كيلو','كيلو']},
    {n:'كفتة مشوية',img:'kofta',d:'كفتة متبهّرة على طريقتنا، رقيقة على السيخ وبتتحمر على الجمر.',t:'',w:['ربع كيلو','نص كيلو','كيلو']},
    {n:'طرب',img:'tarab',d:'قطع لحمة صغيرة باللية، بتتشوي بسرعة وتبقى طريه من جوه.',t:'',w:['ربع كيلو','نص كيلو','كيلو']},
    {n:'شيش طاووق',img:'shish',d:'فراخ متبلة بالزبادي والليمون، على السيخ مع فلفل وطماطم.',t:'',w:['ربع كيلو','نص كيلو','كيلو']},
    {n:'ريش ضاني',img:'ribs',d:'ريش ضاني بتتتبل يوم قبل الشوي وتتشوي على نار هادية.',t:'حسب المتاح',w:['نص كيلو','كيلو']},
    {n:'مشويات مشكلة',img:'mixed',d:'طبق فيه كباب وكفتة وطرب وشيش، يكفي اتنين أو تلاتة.',t:'يكفي ٣',w:['طبق وسط','طبق كبير']},
    {n:'فراخ مشوية',img:'chicken',d:'فرخة مشوية على الفحم متبلة بالتوابل والليمون.',t:'',w:['نص فرخة','فرخة']},
    {n:'ستيك على الفحم',img:'sausage',d:'قطعة ستيك تتشوي على الجمر وتتقطع قدامك، مع طماطم مشوية.',t:'',w:['قطعة','قطعتين']},
    {n:'مقبلات مشكلة',img:'mezze',d:'طبق مقبلات: طحينة، بابا غنوج، سلطة خضرا، ومخلل.',t:'',w:['طبق صغير','طبق كبير']},
    {n:'حمص بالطحينة',img:'hummus',d:'حمص ناعم بالطحينة وزيت زيتون، مع عيش بلدي سخن.',t:'',w:['طبق','طبقين']},
    {n:'سلطات بلدي',img:'salad',d:'سلطة خضرا وطحينة وخيار بالزبادي، تتطلب مع المشويات.',t:'',w:['طبق','طبقين']},
    {n:'سفرة كاملة',img:'table',d:'مشويات مشكلة + مقبلات + عيش، تكفي عزومة صغيرة.',t:'يكفي ٤',w:['سفرة ٤','سفرة ٦']},
    {n:'أسياخ كفتة على الفحم',img:'kofta2',d:'كفتة مشوية على أسياخ الفحم مع رز وسلطة.',t:'',w:['ربع','نص','كيلو']},
    {n:'أسياخ كباب مشوية',img:'kebab2',d:'كباب لحمة على أسياخ، بيتشوى على الفحم ويقدم سخن.',t:'',w:['ربع','نص','كيلو']},
    {n:'شيش لحم',img:'shishbeef',d:'قطع لحم متبلة بالبهارات على أسياخ الفحم.',t:'',w:['ربع','نص','كيلو']},
    {n:'شيش دجاج بالتوابل',img:'shishchick',d:'قطع دجاج متبلة بالزبادي والتوابل على الفحم.',t:'',w:['ربع','نص','كيلو']},
    {n:'ريش مشوية',img:'ribs2',d:'ريش ضاني على الفحم، تتقدم مع رز أو عيش.',t:'',w:['نص','كيلو']},
    {n:'طبق مقبلات وسلطات',img:'sides2',d:'حمص وطحينة وسلطة خضرا، طبق يتشارك.',t:'',w:['طبق','طبق كبير']},
    {n:'طبق فرد مشويات',img:'single2',d:'طبق فردي فيه مشوي ورز وسلطة، مناسب للغداء.',t:'',w:['طبق فرد','طبق كبير']},
    {n:'صينية مشاوي للعيلة',img:'tray2',d:'صينية كبيرة فيها تشكيلة مشويات ومقبلات.',t:'للعزومة',w:['٤ أفراد','٦ أفراد']},
    {n:'عيش بلدي وسلطة',img:'bread2',d:'عيش بلدي طازة مع سلطة وطحينة، يتقدم مع المشويات.',t:'',w:['٢ عيش','٤ عيش']}
  ];
  var cart={};try{cart=JSON.parse(localStorage.getItem('as-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('as-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}

  /* theme */
  var root=document.documentElement;
  try{var th=localStorage.getItem('as-theme');if(th)root.setAttribute('data-theme',th)}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    var cur=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',cur);try{localStorage.setItem('as-theme',cur)}catch(e){}
  });

  /* cart paint */
  function paint(){
    var n=qty(),a=document.getElementById('cartN');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية. اختار طبق من المنيو وحدد الوزن.</p>'}
    else{
      var h='';
      Object.keys(cart).forEach(function(k){
        h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';
      });
      body.innerHTML=h;
    }
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من ابو صلاح للمشويات:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر النهائي والوقت يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }

  /* menu render */
  var grid=document.getElementById('grid');
  var chosen={};
  if(grid){
    ITEMS.forEach(function(it,i){
      var el=document.createElement('article');el.className='dish rv';
      var chips=it.w.map(function(w,j){return '<button class="'+(j===0?'on':'')+'" data-i="'+i+'" data-w="'+w+'">'+w+'</button>'}).join('');
      el.innerHTML='<div class="ph"><img src="img/'+it.img+'.jpg" alt="'+it.n+'" loading="lazy" decoding="async"><span class="tag">صورة توضيحية</span></div>'+
        '<div class="db"><h3>'+it.n+'</h3><small>'+it.d+'</small>'+
        '<div class="wch" data-i="'+i+'">'+chips+'</div>'+
        '<div class="drow"><span class="price">السعر على واتساب</span><button class="add" data-i="'+i+'">أضف</button></div></div>';
      grid.appendChild(el);
      chosen[i]=it.w[0];
    });
    grid.addEventListener('click',function(e){
      var c=e.target.closest('.wch button');
      if(c){var i=c.getAttribute('data-i');chosen[i]=c.getAttribute('data-w');
        [].forEach.call(c.parentNode.children,function(b){b.classList.remove('on')});c.classList.add('on');return}
      var a=e.target.closest('.add');
      if(a){
        var idx=a.getAttribute('data-i'),it=ITEMS[idx],key=it.n+' — '+chosen[idx];
        cart[key]=(cart[key]||0)+1;save();paint();toast('اتضاف: '+it.n);
      }
    });
  }

  /* drawer */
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

  /* reveal */
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08}):null;
  function observeAll(){var els=document.querySelectorAll('.rv');for(var i=0;i<els.length;i++){if(io)io.observe(els[i]);else els[i].classList.add('in')}}
  observeAll();
  setTimeout(function(){var els=document.querySelectorAll('.rv');for(var i=0;i<els.length;i++){var r=els[i].getBoundingClientRect();if(r.top<innerHeight)els[i].classList.add('in')}},900);

  /* hero parallax: transform only, rAF throttled */
  var hero=document.getElementById('heroImg');
  if(hero&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    var raf=false;
    addEventListener('scroll',function(){
      if(raf)return;raf=true;
      requestAnimationFrame(function(){
        var y=window.scrollY;
        if(y<900)hero.style.transform='translate3d(0,'+(y*0.12)+'px,0) scale(1.06)';
        raf=false;
      });
    },{passive:true});
  }

  paint();
})();
