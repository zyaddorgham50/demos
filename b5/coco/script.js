(function(){
  var root=document.documentElement;

  /* theme */
  var tg=document.getElementById('themeBtn');
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='light'?'#fffaf2':'#12100e')}
  var sv=null;try{sv=localStorage.getItem('coco-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  meta();
  if(tg)tg.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='light'?'dark':'light';
    root.setAttribute('data-theme',n);try{localStorage.setItem('coco-theme',n)}catch(e){}meta();
  });

  /* progress */
  var prog=document.getElementById('prog');
  addEventListener('scroll',window.rq(function(){
    if(!prog)return;
    var h=document.body.scrollHeight-innerHeight;
    prog.style.width='100%';var pp2=h>0?Math.min(1,Math.max(0,scrollY/h)):0;prog.style.transformOrigin='right center';prog.style.transform='scaleX('+pp2+')'
  }),{passive:true});

  /* reveal */
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
  },{threshold:.12}):null;
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){if(io)io.observe(e);else e.classList.add('in')});

  /* counters */
  var co=('IntersectionObserver' in window)?new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;
      var el=e.target,end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/26));
      var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t.toLocaleString('ar-EG')},34);
      co.unobserve(el);
    });
  },{threshold:.6}):null;
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){if(co)co.observe(e)});

  /* marquee duplicate */
  var mq=document.getElementById('mq');if(mq)mq.innerHTML+=mq.innerHTML;

  /* parallax */
  var px=[].slice.call(document.querySelectorAll('[data-px]'));
  if(px.length){
    var tick=false;
    function run(){tick=false;px.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight)return;
      var s=(r.top+r.height/2-innerHeight/2)/innerHeight*(parseFloat(el.dataset.px)||10);
      el.style.transform='translateY('+(-s).toFixed(1)+'px)';
    })}
    addEventListener('scroll',window.rq(function(){if(!tick){tick=true;requestAnimationFrame(run)}}),{passive:true});
    run();
  }

  /* menu */
  var CATS=['الكل','فرايد تشيكن','برجر بيف','ميجا','على الفحم','إضافات'];
  var P=[
    {n:'فرايد كلاسيك',c:'فرايد تشيكن',s:'صدر فرايد + خس + طماطم + خيار مخلل',p:70,img:'sandwich1'},
    {n:'تشيكن ساندوتش',c:'فرايد تشيكن',s:'فرايد تشيكن ساده في عيش طري',p:80,img:'chicken3'},
    {n:'رانش',c:'فرايد تشيكن',s:'فرايد + صوص رانش + خس',p:80,img:'c1'},
    {n:'باربيكيو',c:'فرايد تشيكن',s:'فرايد + صوص باربيكيو',p:80,img:'chicken1'},
    {n:'بافلو',c:'فرايد تشيكن',s:'فرايد + صوص بافلو حار',p:80,img:'chicken2'},
    {n:'تشيلي',c:'فرايد تشيكن',s:'فرايد + صوص تشيلي',p:80,img:'meal1'},
    {n:'ساندوتش بافلو',c:'فرايد تشيكن',s:'ساندوتش كبير بصوص بافلو',p:130,img:'c2'},
    {n:'رانش أكس',c:'فرايد تشيكن',s:'دوبل فرايد + رانش',p:130,img:'c3'},
    {n:'باربيكيو دوبل',c:'فرايد تشيكن',s:'دوبل فرايد + باربيكيو',p:130,img:'c4'},
    {n:'فلو سموكينج',c:'فرايد تشيكن',s:'فرايد مدخن + صوص خاص',p:130,img:'c5'},
    {n:'تشيلي فاير',c:'فرايد تشيكن',s:'فرايد + تشيلي حار',p:130,img:'c6'},
    {n:'أنا الكبير',c:'فرايد تشيكن',s:'أكبر ساندوتش عندنا',p:185,img:'c7'},
    {n:'برجر كلاسيك',c:'برجر بيف',s:'لحمة بيف + خس + طماطم + خيار مخلل',p:null,img:'burger1'},
    {n:'تكساس',c:'برجر بيف',s:'بيف + تكساس صوص',p:null,img:'burger2'},
    {n:'رانش بيف',c:'برجر بيف',s:'بيف + رانش',p:null,img:'c8'},
    {n:'باربيكيو بيف',c:'برجر بيف',s:'بيف + باربيكيو',p:null,img:'burger3'},
    {n:'بافلو بيف',c:'برجر بيف',s:'بيف + بافلو',p:null,img:'c9'},
    {n:'تشيلي بيف',c:'برجر بيف',s:'بيف + تشيلي',p:null,img:'burger4'},
    {n:'تكساس ميجا',c:'ميجا',s:'لحمتين + تكساس + موتزاريلا + بطاطس',p:130,img:'c10'},
    {n:'رانش أكسترا',c:'ميجا',s:'لحمتين + رانش + جبنة',p:130,img:'c11'},
    {n:'باربيكيو مدخن',c:'ميجا',s:'لحمتين + باربيكيو + جبنة شيدر',p:130,img:'c12'},
    {n:'لحمة على الفحم',c:'على الفحم',s:'طبق لحمة مشوية على الفحم مع إضافات',p:340,img:'grill1'},
    {n:'بطاطس',c:'إضافات',s:'بطاطس مقلية سخنة',p:null,img:'fries'},
    {n:'بطاطس بالجبنة',c:'إضافات',s:'بطاطس + صوص جبنة',p:null,img:'c13'},
    {n:'ساندوتش سوري',c:'إضافات',s:'ساندوتش سوري — عرض ٢ بـ ١٠٠',p:null,img:'sandwich2'},
    {n:'مشروب ساقع',c:'إضافات',s:'لتر أو علبة — اسأل المتوفر',p:null,img:'drink1'}
  ];

  var grid=document.getElementById('grid'),cats=document.getElementById('cats'),cur='الكل';
  var cart={};try{cart=JSON.parse(localStorage.getItem('coco-cart')||'{}')}catch(e){cart={}}
  function save(){try{localStorage.setItem('coco-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;for(var k in cart)n+=cart[k];return n}
  function priceOf(name){for(var i=0;i<P.length;i++)if(P[i].n===name)return P[i].p;return null}
  function money(v){return v.toLocaleString('ar-EG')+' ج'}

  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.style.display=n?'inline-flex':'none'}
    if(b)b.textContent=n;
    var total=0;
    Object.keys(cart).forEach(function(k){var p=priceOf(k);if(p)total+=p*cart[k]});
    var ct=document.getElementById('ctotal');if(ct)ct.textContent=total?money(total):'—';
    var body=document.getElementById('cbody');
    var wa=document.getElementById('cwa');
    if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من المنيو.</p>'}
    else{
      var html='';
      Object.keys(cart).forEach(function(k){
        var p=priceOf(k);
        html+='<div class="ci"><span>'+k+(p?'':' <small style="opacity:.6">(على واتساب)</small>')+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';
      });
      body.innerHTML=html;
    }
    if(wa){
      var lines=['طلب من كوكو موكا:',''];
      Object.keys(cart).forEach(function(k){var p=priceOf(k);lines.push('• '+k+' × '+cart[k]+(p?' — '+(p*cart[k])+' ج':' — السعر على واتساب'))});
      if(total)lines.push('','الإجمالي التقديري: '+total+' جنيه');
      wa.href='https://wa.me/201031164618?text='+encodeURIComponent(lines.join('\n'));
    }
  }

  function draw(){
    if(!grid)return;
    grid.innerHTML='';var _i=0;
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p){
      var a=document.createElement('article');a.className='mc rv';var _lz=(_i++<6)?'':' loading="lazy"';
      a.innerHTML='<img'+_lz+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="mcb"><b>'+p.n+'</b><small>'+p.s+'</small><div class="mcf"><em>'+(p.p?money(p.p):'السعر على واتساب')+'</em><button>أضف</button></div></div>';
      a.querySelector('button').addEventListener('click',function(ev){
        cart[p.n]=(cart[p.n]||0)+1;save();paint();toast('اتضاف للسلة: '+p.n);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');
        setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      grid.appendChild(a);
      if(io)io.observe(a);else a.classList.add('in');
    });
  }

  if(cats){
    CATS.forEach(function(c){
      var b=document.createElement('button');b.textContent=c;if(c===cur)b.className='on';
      b.addEventListener('click',function(){cur=c;Array.prototype.forEach.call(cats.children,function(x){x.classList.toggle('on',x.textContent===cur)});draw()});
      cats.appendChild(b);
    });
  }
  draw();paint();

  /* toast */
  var tt=document.getElementById('toast'),tid=null;
  function toast(msg){if(!tt)return;tt.textContent=msg;tt.classList.add('on');clearTimeout(tid);tid=setTimeout(function(){tt.classList.remove('on')},1900)}

  /* cart drawer */
  var drawer=document.getElementById('cart'),ov=document.getElementById('ov');
  function openCart(){if(drawer)drawer.classList.add('on');if(ov)ov.classList.add('on')}
  function closeCart(){if(drawer)drawer.classList.remove('on');if(ov)ov.classList.remove('on')}
  var oc=document.getElementById('openCart');if(oc)oc.addEventListener('click',openCart);
  var mbc=document.getElementById('mbCart');if(mbc)mbc.addEventListener('click',function(e){e.preventDefault();openCart()});
  var cc=document.getElementById('closeCart');if(cc)cc.addEventListener('click',closeCart);
  if(ov)ov.addEventListener('click',closeCart);
  document.addEventListener('click',function(e){
    var m=e.target.closest?e.target.closest('[data-m],[data-p]'):null;if(!m)return;
    var k=m.dataset.m||m.dataset.p,d=m.dataset.m?-1:1;
    cart[k]=(cart[k]||0)+d;
    if(cart[k]<=0)delete cart[k];
    save();paint();
  });

  /* accordion */
  Array.prototype.forEach.call(document.querySelectorAll('.acc .q'),function(q){
    var b=q.querySelector('button');
    b.addEventListener('click',function(){q.classList.toggle('open')});
  });

  /* scroll spy + back to top */
  var btt=document.getElementById('btt');
  if(btt){
    addEventListener('scroll',window.rq(function(){btt.classList.toggle('on',scrollY>720)}),{passive:true});
    btt.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});
  }
  var links=[].slice.call(document.querySelectorAll('.nv a[href^="#"]'));
  if(links.length){
    var secs=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
    var t2=false;
    function spy(){t2=false;var y=scrollY+150,idx=-1;
      if(!secs._o||!secs._t||Date.now()-secs._t>1500){secs._o=secs.map(function(s){return s?s.offsetTop:0});secs._t=Date.now()}secs._o.forEach(function(v,i){if(v<=y)idx=i});
      links.forEach(function(a,i){a.classList.toggle('on',i===idx)});}
    addEventListener('scroll',window.rq(function(){if(!t2){t2=true;requestAnimationFrame(spy)}}),{passive:true});
    spy();
  }
})();
