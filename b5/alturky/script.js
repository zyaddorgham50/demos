(function(){
  var WA='https://wa.me/201090261261';
  var P=[
    {n:'برتقال',s:'برتقال معصور طازة — من أشهر طلبات المحل.',c:'فواكه',img:'orange'},
    {n:'مانجو',s:'مانجو طبيعي تقيل — بيتقدم ساقع.',c:'فواكه',img:'mango'},
    {n:'فراولة',s:'فراولة مخفوقة مع سكر خفيف — تتطلب حلو أو سادة.',c:'فواكه',img:'mix'},
    {n:'ليمون بالنعناع',s:'ليمون طازة مع نعناع — منعش جدًا في الحر.',c:'فواكه',img:'lemon'},
    {n:'عصير أخضر',s:'تفاح وكيوي وخيار — خفيف على المعدة.',c:'فواكه',img:'green'},
    {n:'كوكتيل فواكه',s:'خلطة فواكه باللبن أو بالعصير — تحدّدها على واتساب.',c:'كوكتيلات',img:'glass'},
    {n:'موز باللبن',s:'موز مع لبن — تقيل ومشبّع.',c:'كوكتيلات',img:'shake'},
    {n:'أناناس',s:'أناناس طازة — حلو مع حموضة خفيفة.',c:'فواكه',img:'pine'},
    {n:'جوافة',s:'جوافة بيضاء — تتطلب مع لبن أو سادة.',c:'فواكه',img:'fruits'},
    {n:'عصير الموسم',s:'اللي متاح في السوق — اسأل عليه على واتساب.',c:'كوكتيلات',img:'stall'}
  ];
  var SIZES=['وسط','كبير'];
  var REV=[{t:'عصير المانجو تقيل وطبيعي، مش مخفف.',n:'طلب شخصي'},{t:'بطلب منهم كل يوم في الشغل، الليمون بالنعناع أحلى حاجة.',n:'عميل متكرر'},
    {t:'الكوكتيل باللبن عجب ولادي جدًا.',n:'طلب عائلي'},{t:'الأسعار واضحة على واتساب والطلب بيوصل بسرعة.',n:'طلب شخصي'},
    {t:'عصير أخضر خفيف ومنعش، مش حلو زيادة.',n:'عميل جديد'},{t:'اتفقت معاهم على طلب كبير لدرس ووصل في الميعاد.',n:'طلب مناسبة'}];
  var FAQ=[['الأسعار إيه؟','الأسعار بتتحدد على واتساب حسب النوع والحجم. ابعتلنا طلبك ونقولك السعر.'],
    ['الحجم إيه؟','وسط وكبير لكل العصائر — والكوكتيلات بتتحدد على واتساب.'],
    ['بتوصلوا؟','التوصيل بيتأكد على واتساب حسب المنطقة والوقت.'],
    ['العصير طازة؟','الفواكه بتتقطع وتتعصر في المحل.'],
    ['أقدر أطلب كمية كبيرة؟','أيوه، اطلب قبلها على واتساب عشان يتجهز.'],
    ['العنوان فين؟','شارع يسرى راغب في أسيوط.']];
  var cur='الكل',cart={};
  try{cart=JSON.parse(localStorage.getItem('turky-cart')||'{}')||{}}catch(e){cart={}}
  function save(){try{localStorage.setItem('turky-cart',JSON.stringify(cart))}catch(e){}}
  function qty(){var n=0;Object.keys(cart).forEach(function(k){n+=cart[k]});return n}
  function toast(t){var el=document.getElementById('toast');el.textContent=t;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(function(){el.classList.remove('on')},1500)}
  function paint(){
    var n=qty(),a=document.getElementById('cartN'),b=document.getElementById('cartN2');
    if(a){a.textContent=n;a.classList.toggle('on',n>0)}if(b)b.textContent=n;
    var body=document.getElementById('cbody');if(!body)return;
    if(!n){body.innerHTML='<p class="cempty">السلة فاضية — اختار عصيرك.</p>'}
    else{var h='';Object.keys(cart).forEach(function(k){
      h+='<div class="ci"><span>'+k.replace('|',' — ')+'</span><span class="qn"><button data-m="'+k+'">−</button><b>'+cart[k]+'</b><button data-p="'+k+'">+</button></span></div>';});body.innerHTML=h;}
    var wa=document.getElementById('cwa');
    if(wa){var l=['طلب من عصائر التركي:',''];
      Object.keys(cart).forEach(function(k){l.push('• '+k.replace('|',' — ')+' × '+cart[k])});
      l.push('','السعر والتوصيل يتأكدوا معاكم.');wa.href=WA+'?text='+encodeURIComponent(l.join('\n'));}
  }
  function draw(){
    var g=document.getElementById('grid');if(!g)return;g.innerHTML='';
    P.filter(function(p){return cur==='الكل'||p.c===cur}).forEach(function(p,i){
      var el=document.createElement('article');el.className='pc rv';
      el.innerHTML='<img'+(i<4?'':' loading="lazy"')+' decoding="async" src="img/'+p.img+'.jpg" alt="'+p.n+'"><div class="pcb"><b>'+p.n+'</b><small>'+p.s+'</small>'+
        '<div class="pcf"><div class="sz">'+SIZES.map(function(s,j){return '<button data-sz="'+s+'" class="'+(j===0?'on':'')+'">'+s+'</button>'}).join('')+'</div>'+
        '<button class="add">أضف</button></div></div>';
      var chosen=SIZES[0];
      el.querySelectorAll('[data-sz]').forEach(function(b){
        b.addEventListener('click',function(){chosen=b.getAttribute('data-sz');el.querySelectorAll('[data-sz]').forEach(function(x){x.classList.remove('on')});b.classList.add('on')});
      });
      el.querySelector('.add').addEventListener('click',function(ev){
        var k=p.n+'|'+chosen;cart[k]=(cart[k]||0)+1;save();paint();toast('اتضاف: '+p.n+' '+chosen);
        var b=ev.currentTarget;b.textContent='اتضاف ✓';b.classList.add('done');setTimeout(function(){b.textContent='أضف';b.classList.remove('done')},1300);
      });
      g.appendChild(el);if(io)io.observe(el);else el.classList.add('in');
    });
  }
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.1}):null;
  var chips=document.getElementById('chips');
  if(chips){['الكل','فواكه','كوكتيلات'].forEach(function(c,i){
    var b=document.createElement('button');b.className='chip'+(i===0?' on':'');b.textContent=c;
    b.addEventListener('click',function(){cur=c;[].forEach.call(chips.children,function(x){x.classList.remove('on')});b.classList.add('on');draw()});
    chips.appendChild(b);});}
  // builder
  var BB=['برتقال','مانجو','فراولة','ليمون','كوكتيل'],BS=SIZES,BE=['نعناع','عسل','لبن','سكر خفيف'];
  var st={b:BB[0],s:BS[0],e:[]};
  function sum(){
    var t=st.b+' · '+st.s+(st.e.length?' + '+st.e.join(' + '):'');
    var el=document.getElementById('b-sum');if(el)el.textContent=t;
    var wa=document.getElementById('b-wa');
    if(wa)wa.href=WA+'?text='+encodeURIComponent('طلب من عصائر التركي:\n\n• '+t+'\n\nالسعر يتأكد معاكم.');
  }
  function opts(id,arr,key,multi){
    var box=document.getElementById(id);if(!box)return;
    arr.forEach(function(v,i){
      var b=document.createElement('button');b.textContent=v;if(i===0&&!multi)b.classList.add('on');
      b.addEventListener('click',function(){
        if(multi){
          var k=st.e.indexOf(v);if(k>-1){st.e.splice(k,1);b.classList.remove('on')}else{st.e.push(v);b.classList.add('on')}
        }else{st[key]=v;[].forEach.call(box.children,function(x){x.classList.remove('on')});b.classList.add('on')}
        sum();
      });
      box.appendChild(b);
    });
  }
  opts('b-base',BB,'b',false);opts('b-size',BS,'s',false);opts('b-extra',BE,'e',true);sum();
  // gallery
  var strip=document.getElementById('strip');
  if(strip){['orange','mango','green','lemon','shake','pine'].forEach(function(g){
    var im=document.createElement('img');im.loading='lazy';im.src='img/'+g+'.jpg';im.alt='عصير';strip.appendChild(im);});}
  var rg=document.getElementById('rev-grid');
  if(rg){var h='<div class="rv3">';REV.forEach(function(r){h+='<div class="rc"><div class="stars">★★★★★</div><p>'+r.t+'</p><b>'+r.n+'</b></div>'});rg.innerHTML=h+'</div>';}
  var fq=document.getElementById('faq-list');
  if(fq){FAQ.forEach(function(q,i){var d=document.createElement('details');if(i===0)d.open=true;d.innerHTML='<summary>'+q[0]+'</summary><p>'+q[1]+'</p>';fq.appendChild(d)})}
  // theme
  var root=document.documentElement,saved=null;try{saved=localStorage.getItem('turky-theme')}catch(e){}
  if(saved)root.setAttribute('data-theme',saved);else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)root.setAttribute('data-theme','dark');
  var tb=document.getElementById('themeBtn');if(tb)tb.addEventListener('click',function(){
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',n);try{localStorage.setItem('turky-theme',n)}catch(e){}});
  // cart ui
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
  // scroll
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
  paint();draw();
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
