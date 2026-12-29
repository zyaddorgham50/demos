(function(){
  var root=document.documentElement,WA='201007425042';
  var sv=null;try{sv=localStorage.getItem('denta-theme')}catch(e){}
  if(sv)root.setAttribute('data-theme',sv);
  function meta(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='dark'?'#0a1519':'#f6fafb')}
  meta();
  var tb=document.getElementById('themeBtn');
  tb&&tb.addEventListener('click',function(){
    document.body.classList.add('theming');
    var n=root.getAttribute('data-theme')==='dark'?'light':'dark';
    root.setAttribute('data-theme',n);try{localStorage.setItem('denta-theme',n)}catch(e){}meta();
    setTimeout(function(){document.body.classList.remove('theming')},520);
  });
  var prog=document.getElementById('prog');
  addEventListener('scroll',window.rq(function(){
    var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
    if(prog){prog.style.width='100%';var pp=max>0?Math.min(1,Math.max(0,h.scrollTop/max)):0;prog.style.transformOrigin='right center';prog.style.transform='scaleX('+pp+')'}
  }),{passive:true});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){io.observe(e)});
  var co=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting)return;var el=e.target;co.unobserve(el);
    var end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/22));
    var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t},50);
  })},{threshold:.5});
  Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){co.observe(e)});
  var mqi=document.getElementById('mqi');if(mqi)mqi.innerHTML+=mqi.innerHTML;

  var SVC=[
    ['تبييض بالليزر','جلسة واحدة بأجهزة ليزر — النتيجة بتظهر من أول مرة.','01'],
    ['زراعة أسنان','تعويض السن المفقود بدون برد الأسنان المجاورة.','02'],
    ['تقويم أسنان','تقويم ثابت أو متحرك حسب الحالة.','03'],
    ['حشو تجميلي','حشو بلون السن للضروس والأسنان الأمامية.','04'],
    ['علاج لثة','تنظيف وعلاج التهابات اللثة.','05'],
    ['تركيبات','تلبيسات وجسور بمعمل متخصص.','06']
  ];
  var sg=document.getElementById('sg'),fsvc=document.getElementById('fsvc');
  SVC.forEach(function(s){
    var a=document.createElement('article');a.className='sc rv';
    a.innerHTML='<em>'+s[2]+'</em><h3>'+s[0]+'</h3><p>'+s[1]+'</p>';
    sg.appendChild(a);io.observe(a);
    if(fsvc){var o=document.createElement('option');o.textContent=s[0];fsvc.appendChild(o)}
  });

  var bb=document.getElementById('bookBtn');
  bb&&bb.addEventListener('click',function(){
    var n=(document.getElementById('fname').value||'بدون اسم').trim();
    var svc=document.getElementById('fsvc').value,d=document.getElementById('fday').value,t=document.getElementById('ftime').value;
    var msg='السلام عليكم، أنا '+n+' — عايز أحجز ميعاد.\nالخدمة: '+svc+'\nاليوم: '+d+'\nالميعاد: '+t;
    window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg),'_blank');
  });

  var acc=document.getElementById('acc');
  if(acc)Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(q){
    var b=q.querySelector('button'),a=q.querySelector('.a');
    b.addEventListener('click',function(){
      var o=q.classList.contains('open');
      Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(x){x.classList.remove('open');x.querySelector('.a').style.maxHeight=null});
      if(!o){q.classList.add('open');a.style.maxHeight=a.scrollHeight+'px'}
    });
  });
  var v=document.getElementById('expl');
  if(v){var vo=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting&&!v.paused)v.pause()})},{threshold:.2});vo.observe(v)}
})();


(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // parallax on marked images
  var px=[].slice.call(document.querySelectorAll('[data-px]'));
  px.forEach(function(el){ el.style.willChange='transform'; });
  function frame(){
    var vh=innerHeight;
    px.forEach(function(el){
      var r=el.getBoundingClientRect();
      if(r.bottom<-200||r.top>vh+200) return;
      var mid=(r.top+r.height/2-vh/2)/vh;
      var amt=parseFloat(el.getAttribute('data-px'))||14;
      el.style.transform='translate3d(0,'+(-mid*amt).toFixed(1)+'px,0) scale(1.06)';
    });
    ticking=false;
  }
  var ticking=false;
  function onScroll(){ if(!ticking){ticking=true;requestAnimationFrame(frame)} }
  addEventListener('scroll',onScroll,{passive:true}); frame();
  // subtle tilt on cards (pointer devices only)
  if(matchMedia('(hover:hover)').matches){
    [].slice.call(document.querySelectorAll('.pc,.mc,.sc,.cat,.bcard,.lookrow,.pr,.ig4 article')).forEach(function(c){
      c.addEventListener('pointermove',function(e){
        var r=c.getBoundingClientRect();
        var dx=(e.clientX-r.left)/r.width-.5, dy=(e.clientY-r.top)/r.height-.5;
        c.style.transform='perspective(700px) rotateX('+(-dy*4).toFixed(2)+'deg) rotateY('+(dx*4).toFixed(2)+'deg) translateY(-3px)';
      });
      c.addEventListener('pointerleave',function(){ c.style.transform=''; });
    });
  }
  // staggered reveal for grid children
  [].slice.call(document.querySelectorAll('.pg,.gg,.og,.cg4,.s3,.ig4,.brow,.kgrid,.mgrid,.rg,.sizes,.steps,.s3')).forEach(function(g){
    [].slice.call(g.children).forEach(function(ch,i){
      if(ch.classList.contains('rv')) ch.style.transitionDelay=(i*70)+'ms';
    });
  });
})();

/* polish pass: scroll-spy + back to top */
(function(){
  var btt=document.getElementById('btt');
  if(btt){addEventListener('scroll',window.rq(function(){btt.classList.toggle('on',scrollY>720)}),{passive:true});
    btt.addEventListener('click',function(){scrollTo({top:0,behavior:'smooth'})});}
  var links=[].slice.call(document.querySelectorAll('.nv a[href^="#"]'));
  if(!links.length)return;
  var secs=links.map(function(a){var id=a.getAttribute('href').slice(1);return document.getElementById(id)});
  var tick=false;
  function spy(){tick=false;var y=scrollY+150,idx=-1;
    if(!secs._o||!secs._t||Date.now()-secs._t>1500){secs._o=secs.map(function(s){return s?s.offsetTop:0});secs._t=Date.now()}secs._o.forEach(function(v,i){if(v<=y)idx=i});
    links.forEach(function(a,i){a.classList.toggle('on',i===idx)});}
  addEventListener('scroll',window.rq(function(){if(!tick){tick=true;requestAnimationFrame(spy)}}),{passive:true});
  spy();
})();
