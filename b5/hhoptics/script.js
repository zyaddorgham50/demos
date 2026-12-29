(function(){
  var WA='https://wa.me/201028547472';
  var SH=[
    {n:'مربع',d:'كلاسيك وواسع على الوش',svg:'<rect x="3" y="8" width="18" height="9" rx="2"/>'},
    {n:'دائري',d:'خفيف ومناسب للاستخدام الطويل',svg:'<circle cx="7.5" cy="12.5" r="3.5"/><circle cx="16.5" cy="12.5" r="3.5"/><path d="M11 12.5h2"/>'},
    {n:'كت (قطة)',d:'زوايا مرفوعة وشكل مميز',svg:'<path d="M4 9l3 6h4l1-4 1 4h4l3-6z"/>'},
    {n:'أفياتور',d:'عدسة كبيرة وشكل رياضي',svg:'<path d="M3 10h18l-3 6h-4l-2-3-2 3H6z"/>'},
    {n:'بيضاوي',d:'ناعم على الوش',svg:'<ellipse cx="7.5" cy="12.5" rx="4" ry="3"/><ellipse cx="16.5" cy="12.5" rx="4" ry="3"/><path d="M11.5 12.5h1"/>'},
    {n:'شمسي كبير',d:'تغطية أكتر للشمس',svg:'<rect x="2" y="7" width="20" height="11" rx="4"/>'}
  ];
  var LENS=[
    {n:'عدسة عادية',d:'عدسة طبية على الوصفة — الأساسية.'},
    {n:'بلو لايت',d:'تقليل الضوء الأزرق من الشاشات.'},
    {n:'فوتوكروماتيك',d:'بتغمق في الشمس وترجع صافية جوه.'},
    {n:'عدسة شمسية',d:'عدسة شمسية مع برواز شمسي.'}
  ];
  var REV=[{t:'قاستلي النظر في المحل والنظارة طلعت مظبوطة من أول مرة.',n:'عميل'},
    {t:'اختارتلي شكل مناسب لوشي بصراحة، مش بس بيبيع.',n:'عميل'},
    {t:'العدسة الفوتوكروماتيك مريحة جدًا في الشمس.',n:'عميل'},
    {t:'الحجز على واتساب وفّر عليّ وقت كبير.',n:'عميل'},
    {t:'البرواز خفيف ومريح للاستخدام طول اليوم.',n:'عميل'},
    {t:'سعر واضح من الأول ومفيش مفاجآت.',n:'عميل'}];
  var FAQ=[['الأسعار إيه؟','السعر بيتحدد على واتساب حسب البرواز ونوع العدسة والوصفة.'],
    ['بتعملوا قياس نظر؟','أيوه، قياس نظر في المحل — تقدر تحجز ميعاد من الفورم فوق.'],
    ['محتاج وصفة طبية؟','لو معاك وصفة هاتها، ولو مش معاك بنقيس في المحل.'],
    ['العدسات بتتركب في نفس اليوم؟','بيتعتمد على نوع العدسة — التأكيد على واتساب.'],
    ['فيه نظارات شمسية؟','أيوه، أشكال شمسية مختلفة.'],
    ['المحل فين؟','امتداد يسري راغب — أول شارع السادات، أسيوط.']];
  var cart={};try{cart=JSON.parse(localStorage.getItem('hh-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('hh-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}
  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}if(b)b.textContent=n;
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار شكل نظارة أو نوع عدسة.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['استفسار من H.H Optics:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والمقاس بيتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1}):null;
  var sg=document.getElementById('shapes-grid');
  if(sg){SH.forEach(function(s){
    var d=document.createElement('div');d.className='shc rv';
    d.innerHTML='<svg width="46" height="26" viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-width="1.4">'+s.svg+'</svg><b>'+s.n+'</b><small>'+s.d+'</small>';
    d.addEventListener('click',function(){
      [].forEach.call(sg.children,function(x){x.classList.remove('on')});d.classList.add('on');
      var k='شكل '+s.n;cart[k]=(cart[k]||0)+1;save();paint();toast('اتضاف: '+s.n);
    });
    sg.appendChild(d);if(io)io.observe(d);
  });}
  var lg=document.getElementById('lens-grid');
  if(lg){LENS.forEach(function(l){
    var d=document.createElement('div');d.className='lnc rv';
    d.innerHTML='<b>'+l.n+'</b><small>'+l.d+'</small><div class="pr">السعر على واتساب</div><button>أضف للسلة</button>';
    d.querySelector('button').addEventListener('click',function(ev){
      var k='عدسة '+l.n;cart[k]=(cart[k]||0)+1;save();paint();toast('اتضاف: '+l.n);
      var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');setTimeout(function(){b.textContent='أضف للسلة';b.classList.remove('done')},1300);
    });
    lg.appendChild(d);if(io)io.observe(d);
  });}
  var bk=document.getElementById('bkform');
  if(bk)bk.addEventListener('submit',function(e){
    e.preventDefault();
    var nm=document.getElementById('bk-name').value||'—',dy=document.getElementById('bk-day').value||'—',
        tm=document.getElementById('bk-time').value,nt=document.getElementById('bk-note').value||'—';
    var msg='حجز قياس نظر — H.H Optics\n\nالاسم: '+nm+'\nاليوم: '+dy+'\nالميعاد: '+tm+'\nملاحظات: '+nt;
    window.open(WA+'?text='+encodeURIComponent(msg),'_blank');
  });
  var gg=document.getElementById('gal-grid');
  if(gg){['frames','exam','trial','doctor','chart','person'].forEach(function(g){
    var im=document.createElement('img');im.loading='lazy';im.src='img/'+g+'.jpg';im.alt='نظارات';im.className='rv';gg.appendChild(im);if(io)io.observe(im);});}
  var rg=document.getElementById('rev-grid');
  if(rg){var h='<div class="rv3">';REV.forEach(function(r){h+='<div class="rc"><div class="stars">★★★★★</div><p>'+r.t+'</p><b>'+r.n+'</b></div>'});rg.innerHTML=h+'</div>';}
  var fq=document.getElementById('faq-list');
  if(fq){FAQ.forEach(function(q,i){var d=document.createElement('details');if(i===0)d.open=true;d.innerHTML='<summary>'+q[0]+'</summary><p>'+q[1]+'</p>';fq.appendChild(d)})}
  var root=document.documentElement,saved=null;try{saved=localStorage.getItem('hh-theme')}catch(e){}
  if(saved)root.setAttribute('data-theme',saved);else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)root.setAttribute('data-theme','dark');
  var tb=document.getElementById('themeBtn');if(tb)tb.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('hh-theme',n)}catch(e){}});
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
  paint();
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
