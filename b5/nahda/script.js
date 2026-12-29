(function(){
  var WA='https://wa.me/201008387164';
  var ITEMS=[
    {n:'طقم أقلام',s:'أقلام رصاص وألوان',img:'pencils'},
    {n:'كراسة ٦٠ ورقة',s:'كراسات مسطرة ومربعة',img:'notebook'},
    {n:'مقلمة',s:'مقالم بأشكال مختلفة',img:'kit'},
    {n:'أدوات هندسية',s:'مسطرة وفرجار ومنقلة',img:'art'},
    {n:'ألوان خشبية',s:'علب ألوان بأحجام',img:'craft'},
    {n:'أوراق طباعة',s:'رزم ورق للطباعة',img:'journal'},
    {n:'أجندة ومذكرات',s:'أجندات ودفاتر',img:'agenda'},
    {n:'أدوات مكتبية',s:'دباسات ومشابك ومقصات',img:'clips'}
  ];
  var GRADES={'ابتدائي':['شنطة مدرسية','كراسات ٦٠ ورقة','طقم أقلام رصاص','مقلمة','ألوان خشبية','أدوات هندسية'],
    'إعدادي':['شنطة مدرسية','كراسات ٩٦ ورقة','طقم أقلام جاف','مقلمة','أدوات هندسية','أجندة'],
    'ثانوي':['شنطة مدرسية','كراسات ١٢٠ ورقة','طقم أقلام جاف','أدوات هندسية','أوراق طباعة','أجندة']};
  var REV=[{t:'جهزت شنطة ولادي الاتنين من قايمة واحدة على واتساب.',n:'أم لطالبين'},
    {t:'الكراسات والأقلام موجودة كلها في مكان واحد.',n:'عميل'},
    {t:'طبعت أوراق في المكتبة والتسعيرة كانت واضحة.',n:'عميل'},
    {t:'القايمة اللي بعتها على واتساب اتجهزت وروحت استلمتها.',n:'عميل'},
    {t:'الشنط مقاساتها حلوة ومريحة للأولاد.',n:'ولي أمر'},
    {t:'المكتبة قريبة وسهلة، وبيردوا على واتساب بسرعة.',n:'عميل'}];
  var FAQ=[['الأسعار إيه؟','الأسعار بتتحدد على واتساب حسب النوع والمقاس — ابعتلنا القايمة.'],
    ['بتجهزوا قايمة المدرسة؟','أيوه، اختار الصف وعلّم على اللي محتاجه، والقايمة بتتبعت على واتساب.'],
    ['فيه طباعة وتصوير؟','أيوه، طباعة وتصوير وتغليف كتب.'],
    ['بتوصلوا؟','التوصيل بيتأكد على واتساب حسب المنطقة.'],
    ['بتقبلوا طلبات المدارس؟','أيوه، اطلب قبلها على واتساب عشان يتجهز.'],
    ['المكتبة فين؟','شارع مصنع سيد، أسيوط.']];
  var cart={};try{cart=JSON.parse(localStorage.getItem('nahda-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('nahda-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}
  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}if(b)b.textContent=n;
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار من الأدوات.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من مكتبة النهضة:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k+' × '+cart[k])});
      l.push('','السعر والتوصيل يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1}):null;
  var grid=document.getElementById('items-grid');
  if(grid){ITEMS.forEach(function(p,i){
    var el=document.createElement('article');el.className='pcard rv';
    el.innerHTML='<img'+(i<4?'':' loading="lazy"')+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="in"><b>'+p.n+'</b><small>'+p.s+'</small><div class="f"><em>على واتساب</em><button>أضف</button></div></div>';
    el.querySelector('button').addEventListener('click',function(ev){
      cart[p.n]=(cart[p.n]||0)+1;save();paint();toast('اتضاف: '+p.n);
      var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
    });
    grid.appendChild(el);if(io)io.observe(el);
  });}
  // grade builder
  var gsel=document.getElementById('gsel'),glist=document.getElementById('glist'),gcount=document.getElementById('g-count'),gwa=document.getElementById('g-wa');
  var curG=Object.keys(GRADES)[0],picked={};
  function renderGrade(){
    glist.innerHTML='';
    GRADES[curG].forEach(function(it){
      var l=document.createElement('label');l.className='gitem';
      var cb=document.createElement('input');cb.type='checkbox';cb.checked=!!picked[curG+'-'+it];
      cb.addEventListener('change',function(){if(cb.checked)picked[curG+'-'+it]=true;else delete picked[curG+'-'+it];upd()});
      var sp=document.createElement('span');sp.textContent=it;
      l.appendChild(cb);l.appendChild(sp);glist.appendChild(l);
    });
    upd();
  }
  function upd(){
    var keys=Object.keys(picked).map(function(k){return k.split('-').slice(1).join('-')});
    gcount.textContent=keys.length?keys.length+' حاجة مختارة':'مفيش حاجة مختارة';
    var msg='قايمة مدرسية — مكتبة النهضة\n\nالصف: '+curG+'\n'+keys.map(function(k){return '• '+k}).join('\n');
    gwa.href=WA+'?text='+encodeURIComponent(msg);
  }
  if(gsel){Object.keys(GRADES).forEach(function(g,i){
    var b=document.createElement('button');b.textContent=g;if(i===0)b.classList.add('on');
    b.addEventListener('click',function(){curG=g;[].forEach.call(gsel.children,function(x){x.classList.remove('on')});b.classList.add('on');renderGrade()});
    gsel.appendChild(b);
  });renderGrade();}
  var gg=document.getElementById('gal-grid');
  if(gg){['pencils','art','clips','craft','notebook','students'].forEach(function(g){
    var im=document.createElement('img');im.loading='lazy';im.src='img/'+g+'.jpg';im.alt='مكتبة';im.className='rv';gg.appendChild(im);if(io)io.observe(im);});}
  var rg=document.getElementById('rev-grid');
  if(rg){var h='<div class="rv3">';REV.forEach(function(r){h+='<div class="rc"><div class="stars">★★★★★</div><p>'+r.t+'</p><b>'+r.n+'</b></div>'});rg.innerHTML=h+'</div>';}
  var fq=document.getElementById('faq-list');
  if(fq){FAQ.forEach(function(q,i){var d=document.createElement('details');if(i===0)d.open=true;d.innerHTML='<summary>'+q[0]+'</summary><p>'+q[1]+'</p>';fq.appendChild(d)})}
  var root=document.documentElement,saved=null;try{saved=localStorage.getItem('nahda-theme')}catch(e){}
  if(saved)root.setAttribute('data-theme',saved);else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)root.setAttribute('data-theme','dark');
  var tb=document.getElementById('themeBtn');if(tb)tb.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('nahda-theme',n)}catch(e){}});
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
