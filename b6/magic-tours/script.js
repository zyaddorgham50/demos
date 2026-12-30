(function(){
  var WA='201004734146', cart=[];
  var $=function(s,r){return (r||document).querySelector(s)};
  var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
  var tb=$('#themeBtn');
  if(tb) tb.addEventListener('click',function(){var h=document.documentElement;h.setAttribute('data-theme',h.getAttribute('data-theme')==='dark'?'light':'dark')});
  var nav=$('#nav'),bg=$('#burger');
  if(bg) bg.addEventListener('click',function(){nav.classList.toggle('open')});
  $$('.mn a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open')})});
  var rv=$$('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.08,rootMargin:'0px 0px -40px 0px'});
    rv.forEach(function(el){io.observe(el)});
  } else rv.forEach(function(el){el.classList.add('in')});
  setTimeout(function(){rv.forEach(function(el){el.classList.add('in')})},2500);
  var tEl=$('#toast'),tT;
  function toast(m){tEl.textContent=m;tEl.classList.add('on');clearTimeout(tT);tT=setTimeout(function(){tEl.classList.remove('on')},2200)}
  var drawer=$('#cart'),back=$('#back'),body=$('#cartBody'),cnt=$('#cartN'),tot=$('#cartTotal');
  function render(){
    cnt.textContent=cart.reduce(function(s,i){return s+i.qty},0);
    body.innerHTML=cart.length? cart.map(function(it){
      return '<div class="ci"><div class="ci-name">'+it.name+'</div><div class="ci-meta">عدد الأفراد: '+it.qty+' · السعر على واتساب</div>'+
      '<div class="ci-qty"><button class="qb" data-q="-1" data-id="'+it.id+'">−</button><span class="qn">'+it.qty+'</span><button class="qb" data-q="1" data-id="'+it.id+'">+</button></div>'+
      '<button class="cdel" data-del="'+it.id+'">امسح من الطلب</button></div>';
    }).join('') : '<p class="empty">طلبك فاضي — اختار برنامج وضيفه.</p>';
    tot.textContent='السعر على واتساب';
  }
  function open(){drawer.classList.add('on');back.classList.add('on');document.body.style.overflow='hidden'}
  function close(){drawer.classList.remove('on');back.classList.remove('on');document.body.style.overflow=''}
  function add(id,name){
    var f=cart.filter(function(i){return i.id===id})[0];
    if(f) f.qty++; else cart.push({id:id,name:name,qty:1});
    render(); toast('تم إضافة «'+name+'» لطلبك');
  }
  $$('.add-btn').forEach(function(b){b.addEventListener('click',function(){
    var host=b.closest('[data-name]');
    add(b.getAttribute('data-add'), host? host.getAttribute('data-name') : 'برنامج');
  })});
  if(body) body.addEventListener('click',function(e){
    var q=e.target.closest('.qb'),d=e.target.closest('.cdel');
    if(q){var id=q.getAttribute('data-id'),st=parseInt(q.getAttribute('data-q'),10);
      cart=cart.map(function(i){if(i.id===id)i.qty=Math.max(1,i.qty+st);return i});render()}
    if(d){var did=d.getAttribute('data-del');cart=cart.filter(function(i){return i.id!==did});render()}
  });
  var cb=$('#cartBtn'); if(cb) cb.addEventListener('click',open);
  var cc=$('#cartClose'); if(cc) cc.addEventListener('click',close);
  if(back) back.addEventListener('click',close);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  function msg(){
    var head='مساء الخير، أنا من موقع الرحلات السحرية للسياحة — فرع أسيوط.';
    if(!cart.length) return head+' عايز أعرف تفاصيل البرامج والأسعار.';
    return head+' عايز أستفسر/أحجز:\n'+cart.map(function(i){return '• '+i.name+' — عدد الأفراد: '+i.qty}).join('\n')+'\nممكن السعر والتفاصيل؟';
  }
  function go(){window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(msg()),'_blank')}
  var dw=$('#drawerWa'); if(dw) dw.addEventListener('click',go);
  var wb=$('#waBtn'); if(wb) wb.addEventListener('click',go);
  render();
})();
