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
  addEventListener('scroll',function(){
    var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
    if(prog)prog.style.width=(max>0?(h.scrollTop/max)*100:0)+'%';
  },{passive:true});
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
