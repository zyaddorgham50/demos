/* BRAND NUNA — cart, tabs, motion */
(function(){
  var body=document.body, WA=body.dataset.wa||'', SHOP=body.dataset.shop||'';
  var CATALOG=body.dataset.catalog==='1';
  var cart={};
  var drawer=document.getElementById('drawer'), scrim=document.getElementById('scrim');
  var items=document.getElementById('cartitems'), totalEl=document.getElementById('carttotal');
  var countEl=document.getElementById('cartcount'), checkout=document.getElementById('checkout');
  function money(n){return CATALOG?'':(n.toLocaleString('en-US')+' ج.م');}
  function render(){
    var names=Object.keys(cart), count=0, total=0;
    items.innerHTML='';
    if(!names.length){var d=document.createElement('div');d.className='dempty';d.textContent='السلة فاضية — اختار من المنيو وابدأ الطلب.';items.appendChild(d);}
    names.forEach(function(name){
      var it=cart[name]; count+=it.qty; total+=it.qty*it.price;
      var line=document.createElement('div'); line.className='dline';
      line.innerHTML='<div class="nm">'+name+'<small>'+money(it.price)+' للصنف</small></div><div class="qty"><button type="button" data-act="minus">−</button><span>'+it.qty+'</span><button type="button" data-act="plus">+</button></div><div class="lp">'+money(it.qty*it.price)+'</div>';
      line.querySelector('[data-act="minus"]').onclick=function(){bump(name,-1);};
      line.querySelector('[data-act="plus"]').onclick=function(){bump(name,1);};
      items.appendChild(line);
    });
    if(totalEl&&!CATALOG)totalEl.textContent=money(total); countEl.textContent=count; countEl.classList.toggle('on',count>0);
    var msg='السلام عليكم، عايز أطلب من '+SHOP+':\n';
    names.forEach(function(name){var it=cart[name];msg+='• '+name+' × '+it.qty+(CATALOG?'':(' = '+money(it.qty*it.price)))+'\n';});
    msg+=(CATALOG?'الأسعار تتأكد على واتساب قبل التحضير.\n':'الإجمالي التقديري: '+money(total)+'\n')+'العنوان: ';
    checkout.href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
  }
  function bump(name,d){ if(!cart[name])return; cart[name].qty+=d; if(cart[name].qty<=0)delete cart[name]; render(); }
  document.querySelectorAll('.dish').forEach(function(dish){
    var btn=dish.querySelector('.add'); if(!btn)return;
    btn.addEventListener('click',function(){
      var name=dish.dataset.name, price=parseInt(dish.dataset.price,10);
      if(!name||!price)return;
      if(!cart[name])cart[name]={price:price,qty:0};
      cart[name].qty++; render();
      btn.textContent='اتضاف ✓'; setTimeout(function(){btn.textContent='أضف';},1100);
    });
  });
  function openCart(){drawer.classList.add('on');scrim.classList.add('on');drawer.setAttribute('aria-hidden','false');}
  function closeCart(){drawer.classList.remove('on');scrim.classList.remove('on');drawer.setAttribute('aria-hidden','true');}
  document.getElementById('cartopen').onclick=openCart;
  document.getElementById('cartclose').onclick=closeCart;
  scrim.onclick=closeCart;
  document.getElementById('clearcart').onclick=function(){cart={};render();};
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){closeCart();closeLb();}});
  document.querySelectorAll('.tab').forEach(function(tab){
    tab.addEventListener('click',function(){
      document.querySelectorAll('.tab').forEach(function(t){t.classList.remove('on');});
      tab.classList.add('on');
      var cat=tab.dataset.cat;
      document.querySelectorAll('.dish').forEach(function(d){ d.style.display=(cat==='all'||d.dataset.cat===cat)?'':'none'; });
    });
  });
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1});
  document.querySelectorAll('.rv').forEach(function(el){io.observe(el);});
  var site=document.querySelector('.site'), totop=document.querySelector('.totop');
  window.addEventListener('scroll',function(){
    site.classList.toggle('small',window.scrollY>40);
    if(totop)totop.classList.toggle('on',window.scrollY>700);
    var hi=document.querySelector('.hero-shot img');
    if(hi&&window.scrollY<900){hi.style.transform='translateY('+(window.scrollY*0.06)+'px) scale(1.02)';}
  },{passive:true});
  if(totop)totop.onclick=function(){window.scrollTo({top:0,behavior:'smooth'});};
  var nav=document.getElementById('nav'), burger=document.getElementById('burger');
  burger.onclick=function(){var o=nav.classList.toggle('open');burger.setAttribute('aria-expanded',o?'true':'false');};
  nav.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){nav.classList.remove('open');burger.setAttribute('aria-expanded','false');});});
  var vid=document.getElementById('reelvid'), play=document.getElementById('reelplay');
  if(vid&&play){
    play.onclick=function(){vid.play();play.classList.add('hide');};
    vid.onclick=function(){ if(vid.paused){vid.play();play.classList.add('hide');} else {vid.pause();play.classList.remove('hide');} };
    vid.addEventListener('ended',function(){play.classList.remove('hide');});
  }
  var lb=document.getElementById('lightbox'), lbImg=lb.querySelector('img');
  function closeLb(){lb.classList.remove('on');}
  window.closeLb=closeLb;
  document.querySelectorAll('[data-lb]').forEach(function(a){
    a.addEventListener('click',function(e){e.preventDefault();lbImg.src=a.getAttribute('data-lb');lb.classList.add('on');});
  });
  document.getElementById('lbclose').onclick=closeLb;
  lb.onclick=function(e){if(e.target===lb)closeLb();};
  var hdr=document.querySelectorAll('.sec[id]');
  var spy=new IntersectionObserver(function(es){es.forEach(function(e){ if(e.isIntersecting){ var id=e.target.id; document.querySelectorAll('.nav a').forEach(function(a){a.classList.toggle('act',a.getAttribute('href')==='#'+id);}); } });},{threshold:.35});
  hdr.forEach(function(s){spy.observe(s);});
  var prog=document.querySelector('.progress');
  window.addEventListener('scroll',function(){
    if(prog){var h=document.documentElement.scrollHeight-window.innerHeight;prog.style.transform='scaleX('+(h>0?window.scrollY/h:0)+')';}
  },{passive:true});
  var counted=new WeakSet();
  var cio=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting||counted.has(e.target))return; counted.add(e.target);
    var el=e.target, target=parseInt(el.dataset.count,10)||0, cur=0, step=Math.max(1,Math.round(target/28));
    var t=setInterval(function(){cur+=step; if(cur>=target){cur=target;clearInterval(t);} el.textContent=el.dataset.fmt?cur.toLocaleString('ar-EG'):cur;},28);
  });},{threshold:.5});
  document.querySelectorAll('[data-count]').forEach(function(el){cio.observe(el);});
  render();
})();
