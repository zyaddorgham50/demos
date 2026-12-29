(function(){
  var root=document.documentElement;
  var saved=null;try{saved=localStorage.getItem('aboleefa-theme')}catch(e){}
  if(saved){root.setAttribute('data-theme',saved)}
  else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches){root.setAttribute('data-theme','dark')}
  function metaSync(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='dark'?'#12100e':'#f5f0e7')}
  metaSync();
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){
    document.body.classList.add('theming');
    var next=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',next);
    try{localStorage.setItem('aboleefa-theme',next)}catch(e){}
    metaSync();
    setTimeout(function(){document.body.classList.remove('theming')},520);
  });

  var prog=document.getElementById('prog');
  function onScroll(){
    var h=document.documentElement;
    var max=h.scrollHeight-h.clientHeight;
    if(prog)prog.style.width=(max>0?(h.scrollTop/max)*100:0)+'%';
    var hi=document.getElementById('himg');
    if(hi&&window.innerWidth>900){
      var y=window.scrollY;
      if(y<900)hi.style.transform='rotate(-1.2deg) translateY('+(y*0.06)+'px)';
    }
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();

  var io=new IntersectionObserver(function(es){
    es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})
  },{threshold:.12,rootMargin:'0px 0px -8% 0px'});
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(el){io.observe(el)});

  var co=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting)return;var el=e.target;co.unobserve(el);
      var end=parseInt(el.getAttribute('data-count'),10)||0,t=0;
      var step=Math.max(1,Math.round(end/28));
      var id=setInterval(function(){t+=step;if(t>=end){t=end;clearInterval(id)}el.textContent=t},40);
    })
  },{threshold:.5});
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(el){co.observe(el)});

  var strip=document.getElementById('strip');
  if(strip)strip.innerHTML+=strip.innerHTML;

  var items=[
    {n:'مطبخ HPL أبيض مطفي',img:'furniture1.jpg',s:[['الخامة','HPL'],['اللون','أبيض مطفي'],['الفرز','جرانيت'],['المساحة','حوائط مستقيمة']]},
    {n:'مطبخ حرف U',img:'furniture2.jpg',s:[['الخامة','HPL'],['الشكل','حرف U'],['الوحدات','أرضي + معلق'],['الاستخدام','مطبخ كبير']]},
    {n:'وحدات تخزين',img:'furniture4.jpg',s:[['الخامة','لامينيشن / HPL'],['النوع','دواليب جرار'],['المقاس','على الحائط'],['التشطيب','حسب الاختيار']]},
    {n:'وحدة على المقاس',img:'furniture3.jpg',s:[['الخامة','HPL'],['النوع','وحدة تخزين'],['التنفيذ','ورشة ابوليفة'],['التركيب','في المكان']]}
  ];
  var tabs=document.getElementById('tabs'),spec=document.getElementById('spec'),gimg=document.getElementById('gimg'),gcap=document.getElementById('gcap'),ask=document.getElementById('ask');
  function paint(i){
    var it=items[i];
    spec.innerHTML='';
    it.s.forEach(function(r,idx){
      var d=document.createElement('div');d.className='row';d.style.animationDelay=(idx*60)+'ms';
      d.innerHTML='<span>'+r[0]+'</span><b>'+r[1]+'</b>';spec.appendChild(d);
    });
    if(gimg){gimg.style.opacity=0;setTimeout(function(){gimg.src='img/'+it.img;gimg.style.opacity=1},180)}
    if(gcap)gcap.textContent=it.n;
    if(ask)ask.href='https://wa.me/201090133015?text='+encodeURIComponent('السلام عليكم، عايز أسأل عن '+it.n);
    var al=document.getElementById('addList');
    if(al){al.textContent='أضف «'+it.n+'» للقائمة';al.onclick=function(){addToList(it.n,'خامة: '+(it.s[0]?it.s[0][1]:''));}}
    Array.prototype.forEach.call(tabs.children,function(b,idx){b.classList.toggle('on',idx===i)});
  }
  if(tabs){
    items.forEach(function(it,i){
      var b=document.createElement('button');b.type='button';b.textContent=it.n;
      b.addEventListener('click',function(){paint(i)});tabs.appendChild(b);
    });
    paint(0);
  }

  var rows=[
    ['مطبخ HPL','ألواح HPL','على المقاس','أرضي ومعلق بأدراج'],
    ['دولاب جرار','HPL / لامينيشن','على الحائط','ضلفتين لثلاثة'],
    ['وحدة تخزين','لامينيشن','حسب المكان','أرفف وأدراج'],
    ['مكتب','HPL','١٢٠ — ١٨٠ سم','درج أو درجين'],
    ['أنتريه','خشب طبيعي','حسب الطلب','تشطيب دهان'],
    ['جزيرة مطبخ','HPL','حسب المساحة','فرز جرانيت'],
    ['وحدة تلفزيون','لامينيشن','على الحائط','أرفف مفتوحة'],
    ['مطبخ صغير','HPL','حرف L','استغلال الزوايا'],
    ['دواليب غرفة نوم','خشب طبيعي','على الحائط','جرار داخلي'],
    ['وحدات حمام','HPL','حسب المكان','مقاوم للرطوبة'],
    ['رفوف مكتبة','لامينيشن','حسب الطلب','أرفف متغيرة'],
    ['مطبخ حرف U','HPL','مساحات كبيرة','وحدات معلقة']
  ];
  var ct=document.getElementById('ctable');
  if(ct){
    var hd=document.createElement('div');hd.className='cr hd';
    hd.innerHTML='<span>الوحدة</span><span>الخامة</span><span>المقاس</span><span>التفاصيل</span>';ct.appendChild(hd);
    rows.forEach(function(r){
      var d=document.createElement('div');d.className='cr';
      d.innerHTML='<span><b>'+r[0]+'</b></span><span>'+r[1]+'</span><span>'+r[2]+'</span><span>'+r[3]+'</span>';
      ct.appendChild(d);
    });
  }

  var acc=document.getElementById('acc');
  if(acc){
    Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(q){
      var b=q.querySelector('button'),a=q.querySelector('.a');
      b.addEventListener('click',function(){
        var open=q.classList.contains('open');
        Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(o){o.classList.remove('open');o.querySelector('.a').style.maxHeight=null});
        if(!open){q.classList.add('open');a.style.maxHeight=a.scrollHeight+'px'}
      });
    });
  }

  var bb=document.getElementById('bookBtn');
  if(bb)bb.addEventListener('click',function(){
    var n=(document.getElementById('fname').value||'بدون اسم').trim();
    var d=document.getElementById('fday').value,t=document.getElementById('ftime').value,need=document.getElementById('fneed').value;
    var msg='السلام عليكم، أنا '+n+' — عايز أحجز زيارة للمعرض.\nاليوم: '+d+'\nالميعاد: '+t+'\nمحتاج: '+need;
    window.open('https://wa.me/201090133015?text='+encodeURIComponent(msg),'_blank');
  });

  /* ---- quote list (cart) ---- */
  var qcart={};
  var cartBtn=document.getElementById('cartBtn'),cartOv=document.getElementById('cartOv'),cartBody=document.getElementById('cartBody');
  function drawList(){
    var n=0,keys=Object.keys(qcart);
    cartBody.innerHTML='';
    if(!keys.length){cartBody.innerHTML='<p class="cempty">لسه مفيش حاجة.<br>اختار وحدة من «المطابخ» وضيفها للقائمة.</p>';}
    keys.forEach(function(k){
      var it=qcart[k];n+=it.q;
      var row=document.createElement('div');row.className='drow';
      row.innerHTML='<div><b>'+k+'</b><small>'+it.note+'</small></div><div class="cqty"><button data-m="-">−</button><span>'+it.q+'</span><button data-m="+">+</button></div>';
      Array.prototype.forEach.call(row.querySelectorAll('button'),function(b){
        b.onclick=function(){
          var q=it.q+(b.getAttribute('data-m')==='+'?1:-1);
          if(q<=0)delete qcart[k];else qcart[k].q=q;
          drawList();
        };
      });
      cartBody.appendChild(row);
    });
    if(document.getElementById('cartCount'))document.getElementById('cartCount').textContent=n;
  }
  function addToList(name,note){
    if(!qcart[name])qcart[name]={q:0,note:note||''};
    qcart[name].q++;
    drawList();
    if(cartBtn&&cartBtn.animate)cartBtn.animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:260});
  }
  window.addToList=addToList;
  if(cartBtn)cartBtn.onclick=function(){cartOv.classList.add('open');cartOv.setAttribute('aria-hidden','false')};
  var cc=document.getElementById('cartClose');
  if(cc)cc.onclick=function(){cartOv.classList.remove('open');cartOv.setAttribute('aria-hidden','true')};
  if(cartOv)cartOv.addEventListener('click',function(e){if(e.target===cartOv){cartOv.classList.remove('open');cartOv.setAttribute('aria-hidden','true')}});
  var cs=document.getElementById('cartSend');
  if(cs)cs.onclick=function(){
    var keys=Object.keys(qcart);
    if(!keys.length){cartOv.classList.remove('open');document.getElementById('kitchens').scrollIntoView();return}
    var L=['السلام عليكم، عايز عرض سعر من ابوليفة:',''];
    keys.forEach(function(k){L.push('• '+k+' × '+qcart[k].q)});
    L.push('','المقاسات/المساحة: ','الخامة المفضلة: ','الاسم: ');
    window.open('https://wa.me/201090133015?text='+encodeURIComponent(L.join('\n')),'_blank');
  };
  drawList();
  var rv4=document.querySelector('.reelvid video');
  if(rv4&&window.IntersectionObserver){new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)rv4.play().catch(function(){});else rv4.pause()})},{threshold:.35}).observe(rv4)}
})();
