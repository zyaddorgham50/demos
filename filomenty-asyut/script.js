/* shared demo engine: i18n, theme, cart -> WhatsApp, reveal */
(function(){
  var html=document.documentElement;
  var SHOP=window.SHOP||{};
  /* theme */
  function setTheme(t){html.setAttribute('data-theme',t);try{localStorage.setItem('theme-'+SHOP.slug,t)}catch(e){}}
  try{var st=localStorage.getItem('theme-'+SHOP.slug); if(st)setTheme(st);}catch(e){}
  var tb=document.getElementById('themeBtn');
  if(tb)tb.addEventListener('click',function(){setTheme(html.getAttribute('data-theme')==='dark'?'light':'dark')});
  /* lang */
  function setLang(l){
    html.setAttribute('data-lang',l); html.setAttribute('lang',l==='ar'?'ar-EG':'en'); html.setAttribute('dir',l==='ar'?'rtl':'ltr');
    document.querySelectorAll('[data-en]').forEach(function(el){
      if(!el.dataset.ar)el.dataset.ar=el.innerHTML;
      el.innerHTML=(l==='en')?el.dataset.en:el.dataset.ar;
    });
    var lb=document.getElementById('langBtn'); if(lb)lb.textContent=(l==='en')?'ع':'EN';
    try{localStorage.setItem('lang-'+SHOP.slug,l)}catch(e){}
  }
  var sl='ar'; try{sl=localStorage.getItem('lang-'+SHOP.slug)||'ar'}catch(e){}
  var lb=document.getElementById('langBtn');
  if(lb)lb.addEventListener('click',function(){setLang(html.getAttribute('data-lang')==='en'?'ar':'en')});
  setLang(sl);
  /* screenshot mode */
  if(location.search.indexOf('shot')>-1){html.classList.add('noanim')}
  /* reveal */
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.14});
    document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)});
  }else{document.querySelectorAll('.reveal').forEach(function(el){el.classList.add('in')})}
  /* header shrink */
  var hdr=document.getElementById('hdr');
  if(hdr)window.addEventListener('scroll',function(){hdr.classList.toggle('small',window.scrollY>40)},{passive:true});
  /* cart */
  var KEY='cart-'+SHOP.slug, cart=[];
  try{cart=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){cart=[]}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(cart))}catch(e){}}
  function money(n){return n}
  function render(){
    var box=document.getElementById('cartItems'), cnt=document.getElementById('cartCount'), tot=document.getElementById('cartTotal');
    if(!box)return;
    if(!cart.length){box.innerHTML='<p class="cart-empty">'+(html.getAttribute('data-lang')==='en'?'Your bag is empty. Add a piece from the collection.':'السلة فاضية. ضيف قطعة من الكولكشن.')+'</p>'}
    else{
      box.innerHTML=cart.map(function(it,i){
        return '<div class="cart-row"><div class="cr-main"><b>'+it.name+'</b><span>'+(it.size?('مقاس '+it.size+' · '):'')+'عدد '+it.qty+'</span></div>'+
        '<div class="cr-qty"><button type="button" data-dec="'+i+'">−</button><span>'+it.qty+'</span><button type="button" data-inc="'+i+'">+</button></div>'+
        '<button type="button" class="cr-x" data-del="'+i+'" aria-label="حذف">×</button></div>';
      }).join('');
    }
    if(cnt)cnt.textContent=cart.reduce(function(a,b){return a+b.qty},0);
    var sum=cart.reduce(function(a,b){return a+(b.price||0)*b.qty},0);
    if(tot){ if(sum>0){tot.textContent=sum.toLocaleString('en-US')+' ج.م'; tot.parentElement.style.display=''} else {tot.parentElement.style.display='none'} }
  }
  function add(item){
    var f=cart.find(function(x){return x.name===item.name&&x.size===item.size&&x.price===item.price});
    if(f)f.qty+=item.qty; else cart.push(item);
    save();render();openCart();
  }
  function openCart(){var d=document.getElementById('cartDrawer'),o=document.getElementById('cartOverlay');if(d)d.classList.add('open');if(o)o.classList.add('open');document.body.classList.add('locked')}
  function closeCart(){var d=document.getElementById('cartDrawer'),o=document.getElementById('cartOverlay');if(d)d.classList.remove('open');if(o)o.classList.remove('open');document.body.classList.remove('locked')}
  document.addEventListener('click',function(e){
    var t=e.target.closest('[data-add]');
    if(t){
      var card=t.closest('[data-item]');
      var name=card.querySelector('[data-name]').innerText.trim();
      var sizeSel=card.querySelector('select');
      var pr=card.getAttribute('data-price');
      add({name:name,size:sizeSel?sizeSel.value:'',qty:1,price:pr?parseFloat(pr):0});
    }
    var d=e.target.closest('[data-del]'); if(d){cart.splice(+d.dataset.del,1);save();render()}
    var inc=e.target.closest('[data-inc]'); if(inc){cart[+inc.dataset.inc].qty++;save();render()}
    var dec=e.target.closest('[data-dec]'); if(dec){var i=+dec.dataset.dec;cart[i].qty--;if(cart[i].qty<1)cart.splice(i,1);save();render()}
    if(e.target.closest('#cartBtn'))openCart();
    if(e.target.closest('#cartClose')||e.target.closest('#cartOverlay'))closeCart();
  });
  var send=document.getElementById('cartSend');
  if(send)send.addEventListener('click',function(ev){
    if(!cart.length){ev.preventDefault();return}
    var name=(document.getElementById('fName')||{}).value||'';
    var phone=(document.getElementById('fPhone')||{}).value||'';
    var addr=(document.getElementById('fAddr')||{}).value||'';
    var note=(document.getElementById('fNote')||{}).value||'';
    var lines=cart.map(function(it){return '• '+it.name+(it.size?(' — مقاس '+it.size):'')+' × '+it.qty+(it.price?(' = '+(it.price*it.qty)+' ج.م'):'')});
    var tot=cart.reduce(function(a,b){return a+(b.price||0)*b.qty},0);
    var msg='طلب من موقع '+SHOP.name+'\\n'+lines.join('\\n')+'\\n\\nالاسم: '+name+'\\nالتليفون: '+phone+'\\nالعنوان: '+addr+(note?('\\nملاحظات: '+note):'');
    if(SHOP.wa){send.href='https://wa.me/'+SHOP.wa+'?text='+encodeURIComponent(msg);}
    else{ev.preventDefault(); navigator.clipboard&&navigator.clipboard.writeText(msg); send.textContent=(html.getAttribute('data-lang')==='en')?'Copied — paste it in a message':'اتنسخ — الصقه في رسالة';}
  });
  render();
  /* year */
  document.querySelectorAll('[data-year]').forEach(function(el){el.textContent=new Date().getFullYear()});
})();
