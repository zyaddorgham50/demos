(function(){
  var root=document.documentElement, WA='201208881883';
  var tg=document.getElementById('themeBtn');
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#f5ead6':'#1a1410')}
  var sv=null;try{sv=localStorage.getItem('aknash-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  meta();
  if(tg)tg.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('aknash-theme',n)}catch(e){}meta();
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
      var el=e.target,end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/22));
      var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t.toLocaleString('ar-EG')},40);
      co.unobserve(el);
    });
  },{threshold:.6}):null;
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){if(co)co.observe(e)});

  /* marquee: duplicate content for seamless loop */
  var st=document.getElementById('strack');
  if(st){st.innerHTML=st.innerHTML+st.innerHTML}

  /* menu data — أقسام المحل، الأسعار على واتساب */
  var CATS=['الكل','مندي وأرز','مشويات','طواجن','مقبلات ومشروبات'];
  var P=[
    {n:'مندي لحمة',c:'مندي وأرز',s:'لحمة على الأرز بالبهارات البدوية',img:'mandi-lamb'},
    {n:'مندي فراخ',c:'مندي وأرز',s:'فرخة متبلة ومشوية على الأرز',img:'mandi-chicken'},
    {n:'سدق اسكندري',c:'مندي وأرز',s:'أرز بالسمنة والبهارات',img:'sedq'},
    {n:'موزة ضاني',c:'مندي وأرز',s:'موزة ضاني على الأرز',img:'moza'},
    {n:'كفتة على الفحم',c:'مشويات',s:'كفتة لحمة مشوية على الفحم',img:'kofta'},
    {n:'ريش مشوية',c:'مشويات',s:'ريش ضاني على اللهب',img:'riyash'},
    {n:'شيش طاووق',c:'مشويات',s:'فراخ متبلة على الأسياخ',img:'shish'},
    {n:'مشويات مشكلة',c:'مشويات',s:'تشكيلة من المشويات على الفحم',img:'grill'},
    {n:'طاجن لحمة',c:'طواجن',s:'لحمة وخضار في طاجن فخار',img:'tagine-meat'},
    {n:'طاجن خضار',c:'طواجن',s:'خضار مطبوخة على نار هادية',img:'tagine-veg'},
    {n:'طاجن بامية',c:'طواجن',s:'بامية بالصلصة واللحمة',img:'tagine-okra'},
    {n:'طاجن بط',c:'طواجن',s:'بط مطبوخ بالبهارات',img:'tagine-duck'},
    {n:'سلطة بلدي',c:'مقبلات ومشروبات',s:'طماطم وخيار وبصل',img:'salad'},
    {n:'خبز طازة',c:'مقبلات ومشروبات',s:'خبز بيتي مع الأكل',img:'bread'},
    {n:'شاي زردة',c:'مقبلات ومشروبات',s:'براد شاي على الفحم بعد الأكل',img:'tea'}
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
      var lines=['طلب من موقع عكنش:'];
      Object.keys(cart).forEach(function(k){lines.push('• '+k+' × '+cart[k])});
      if(Object.keys(cart).length===0)lines.push('(السلة فاضية)');
      lines.push('','الأصناف دي — محتاج أعرف السعر والوقت والميعاد.');
      wa.href='https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n'));
    }
  }

  function draw(){
    if(!grid)return;
    grid.innerHTML='';var i=0;
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p){
      var a=document.createElement('article');a.className='mi rv';
      var lz=(i++<6)?'':' loading="lazy"';
      a.innerHTML='<img'+lz+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="mib"><b>'+p.n+'</b><small>'+p.s+'</small><div class="mif"><em>السعر على واتساب</em><button>أضف</button></div></div>';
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
