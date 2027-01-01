
(function(){
 var d=document,b=d.body,prog=d.getElementById('prog');
 function sc(){var h=d.documentElement;if(prog)prog.style.width=((h.scrollTop/(h.scrollHeight-h.clientHeight||1))*100)+'%';}
 d.addEventListener('scroll',sc,{passive:true});sc();
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.1});
 d.querySelectorAll('.rv').forEach(function(e){io.observe(e);});
 var ms=d.getElementById('msheet'),scrim=d.getElementById('scrim'),bg=d.getElementById('burger'),mc=d.getElementById('mclose');
 function open(){ms.classList.add('open');scrim.classList.add('on');}function close(){ms.classList.remove('open');scrim.classList.remove('on');}
 if(bg)bg.addEventListener('click',open);if(mc)mc.addEventListener('click',close);if(scrim)scrim.addEventListener('click',close);
 var t=d.querySelector('[data-theme-toggle]');
 if(t){var k='estar-theme';if(localStorage.getItem(k)==='night')b.classList.add('night');
  t.addEventListener('click',function(){b.classList.toggle('night');localStorage.setItem(k,b.classList.contains('night')?'night':'day');});}
 var f=d.getElementById('bookForm');
 if(f){f.addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(f),o=[];fd.forEach(function(v,k){if(v)o.push(k+': '+v);});
  window.open('https://wa.me/'+f.dataset.wa+'?text='+encodeURIComponent('حجز — '+document.title.split('—')[0].trim()+'\n'+o.join('\n')),'_blank');});}
 var st=d.getElementById('stage3d'),wall=d.getElementById('wall');
 if(st&&wall){var cs=wall.querySelectorAll('.wc3');
  st.addEventListener('mousemove',function(e){var r=st.getBoundingClientRect();var x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
   wall.style.animationPlayState='paused';wall.style.transform='rotateX('+(6-y*22)+'deg) rotateY('+(x*40)+'deg)';
   cs.forEach(function(c,i){c.style.animationPlayState='paused';c.style.transform='translateZ('+(20+Math.abs(x)*60+(i%3)*10)+'px)';});});
  st.addEventListener('mouseleave',function(){wall.style.animationPlayState='';wall.style.transform='';
   cs.forEach(function(c){c.style.animationPlayState='';c.style.transform='';});});}
})();

(function(){
 var d=document,KEY='cart-egyptian-star-fayoum',WA='201008331816',ACC='#e2725b';
 var btn=d.getElementById('cartBtn'),cnt=d.getElementById('cnt'),cart=d.getElementById('cart'),
     scrim=d.getElementById('cscrim'),box=d.getElementById('cartItems'),tot=d.getElementById('cartTotal'),
     order=d.getElementById('cartOrder'),cl=d.getElementById('cartClose'),toast=d.getElementById('ctoast');
 function load(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return []}}
 function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
 var items=load();
 function money(n){return n.toLocaleString('en-US')+' ج.م'}
 function mh(n){return '<bdi dir="ltr">'+money(n)+'</bdi>'}
 function render(){
  var q=items.reduce(function(a,b){return a+b.q},0);
  if(cnt){cnt.textContent=q;cnt.classList.toggle('on',q>0)}
  var sum=items.reduce(function(a,b){return a+b.p*b.q},0);
  if(tot)tot.innerHTML=mh(sum);
  if(!box)return;
  if(!items.length){box.innerHTML='<p class="cart-empty">السلة فاضية — ضيف اللي تحبه وهتلاقيه هنا.</p>';}
  else{
   box.innerHTML=items.map(function(it,i){
    return '<div class="ci"><b>'+it.n+'</b><div class="q"><button data-a="m" data-i="'+i+'">−</button><span>'+it.q+'</span><button data-a="p" data-i="'+i+'">+</button></div>'+
    '<span class="p"><bdi dir="ltr">'+it.q+' × '+money(it.p)+'</bdi></span><button class="rm" data-a="r" data-i="'+i+'">شيل من السلة</button></div>';
   }).join('');
  }
  if(order){
   var msg='طلب من الموقع:\n'+items.map(function(it){return '• '+it.n+' × '+it.q+' — '+money(it.p*it.q)}).join('\n')+
     (items.length?'\n\nالإجمالي التقديري: '+money(sum):'');
   order.href='https://wa.me/'+WA+'?text='+encodeURIComponent(msg);
  }
 }
 function open(){cart.classList.add('open');scrim.classList.add('on');cart.setAttribute('aria-hidden','false');}
 function close(){cart.classList.remove('open');scrim.classList.remove('on');cart.setAttribute('aria-hidden','true');}
 function add(n,p){
  var f=items.filter(function(x){return x.n===n})[0];
  if(f)f.q++;else items.push({n:n,p:p,q:1});
  save(items);render();
  if(toast){toast.classList.add('on');clearTimeout(window.__ct);window.__ct=setTimeout(function(){toast.classList.remove('on')},1500);}
 }
 if(btn)btn.addEventListener('click',open);
 if(cl)cl.addEventListener('click',close);
 if(scrim)scrim.addEventListener('click',close);
 d.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
 d.addEventListener('click',function(e){
  var a=e.target.closest?e.target.closest('[data-name]'):null;
  if(a){e.preventDefault();add(a.getAttribute('data-name'),parseInt(a.getAttribute('data-price'),10)||0);return;}
  var q=e.target.closest?e.target.closest('[data-a]'):null;
  if(q){var i=+q.getAttribute('data-i'),k=q.getAttribute('data-a');
   if(k==='p')items[i].q++;else if(k==='m'){items[i].q--;if(items[i].q<1)items.splice(i,1);}
   else if(k==='r')items.splice(i,1);
   save(items);render();}
 });
 render();
})();
