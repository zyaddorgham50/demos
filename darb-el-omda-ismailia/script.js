(function(){
  var WA='201273888319';
  /* ---------- reveal ---------- */
  var rv=document.querySelectorAll('.rv');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{threshold:.12,rootMargin:'0px 0px -60px 0px'});
    rv.forEach(function(el){ io.observe(el); });
  } else { rv.forEach(function(el){ el.classList.add('in'); }); }

  /* ---------- mobile nav ---------- */
  var burger=document.getElementById('burger'), nav=document.getElementById('nav');
  if(burger){ burger.addEventListener('click',function(){ nav.classList.toggle('open'); }); }
  nav && nav.addEventListener('click',function(e){ if(e.target.tagName==='A') nav.classList.remove('open'); });

  /* ---------- menu filter ---------- */
  var tabs=document.querySelectorAll('.tab'), dishes=document.querySelectorAll('.dish');
  tabs.forEach(function(t){
    t.addEventListener('click',function(){
      tabs.forEach(function(x){ x.classList.remove('on'); });
      t.classList.add('on');
      var c=t.getAttribute('data-cat');
      dishes.forEach(function(d){
        var show=(c==='all'||d.getAttribute('data-cat')===c);
        d.style.display=show?'':'none';
        if(show) d.classList.add('in');
      });
    });
  });

  /* ---------- cart ---------- */
  var cart={};
  var btnOpen=document.getElementById('cartopen'),
      countEl=document.getElementById('cartcount'),
      drawer=document.getElementById('drawer'),
      scrim=document.getElementById('scrim'),
      listEl=document.getElementById('cartitems'),
      totalEl=document.getElementById('carttotal'),
      checkout=document.getElementById('checkout'),
      closeBtn=document.getElementById('cartclose'),
      clearBtn=document.getElementById('clearcart');

  function money(n){ return n.toLocaleString('en-US'); }
  function count(){ return Object.keys(cart).reduce(function(a,k){ return a+cart[k].q; },0); }
  function total(){ return Object.keys(cart).reduce(function(a,k){ return a+cart[k].q*cart[k].p; },0); }

  function render(){
    var n=count(), t=total();
    if(countEl){ countEl.textContent=n; countEl.classList.toggle('on', n>0); }
    if(!listEl) return;
    if(!n){
      listEl.innerHTML='<p class="dempty">السلة فاضية<br>اختار من المنيو واضغط «ضيف»</p>';
    } else {
      var html='';
      Object.keys(cart).forEach(function(k){
        var it=cart[k];
        html+='<div class="dline" data-k="'+encodeURIComponent(k)+'">'
            + '<div class="nm">'+k+'<small>'+money(it.p)+' ج.م للصنف</small></div>'
            + '<div class="qty"><button data-act="minus" type="button" aria-label="تقليل">−</button>'
            + '<span>'+it.q+'</span>'
            + '<button data-act="plus" type="button" aria-label="زيادة">+</button></div>'
            + '<div class="lp" dir="rtl">'+money(it.q*it.p)+' ج.م</div>'
            + '</div>';
      });
      listEl.innerHTML=html;
    }
    if(totalEl){ totalEl.setAttribute('dir','rtl'); totalEl.textContent=money(t)+' ج.م'; }
    if(checkout){
      if(!n){ checkout.setAttribute('href','https://wa.me/'+WA); }
      else{
        var lines=['السلام عليكم، عايز أطلب من درب العمدة:'];
        Object.keys(cart).forEach(function(k){
          lines.push('• '+k+' × '+cart[k].q+' = '+money(cart[k].q*cart[k].p)+' ج.م');
        });
        lines.push('الإجمالي التقديري: '+money(t)+' ج.م');
        lines.push('العنوان: ');
        checkout.setAttribute('href','https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n')));
      }
    }
  }

  function openCart(){ if(!drawer) return; drawer.classList.add('on'); scrim.classList.add('on'); drawer.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; }
  function closeCart(){ if(!drawer) return; drawer.classList.remove('on'); scrim.classList.remove('on'); drawer.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }

  btnOpen && btnOpen.addEventListener('click',openCart);
  closeBtn && closeBtn.addEventListener('click',closeCart);
  scrim && scrim.addEventListener('click',closeCart);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') closeCart(); });

  /* add buttons */
  document.querySelectorAll('.add').forEach(function(b){
    b.addEventListener('click',function(){
      var d=b.closest('.dish');
      var name=d.getAttribute('data-name'), price=parseInt(d.getAttribute('data-price'),10);
      if(!cart[name]) cart[name]={p:price,q:0};
      cart[name].q++;
      b.textContent='اتضاف ✓'; b.classList.add('done');
      setTimeout(function(){ b.textContent='ضيف'; b.classList.remove('done'); },1100);
      render();
    });
  });

  /* qty controls inside drawer */
  listEl && listEl.addEventListener('click',function(e){
    var t=e.target;
    if(t.tagName!=='BUTTON') return;
    var row=t.closest('.dline'); if(!row) return;
    var key=decodeURIComponent(row.getAttribute('data-k'));
    if(!cart[key]) return;
    if(t.getAttribute('data-act')==='plus') cart[key].q++;
    else { cart[key].q--; if(cart[key].q<=0) delete cart[key]; }
    render();
  });

  clearBtn && clearBtn.addEventListener('click',function(){ cart={}; render(); });

  /* ---------- lightbox ---------- */
  var lb=document.getElementById('lightbox'), lbimg=lb&&lb.querySelector('img'), lbclose=document.getElementById('lbclose');
  document.querySelectorAll('#gal a').forEach(function(a){
    a.addEventListener('click',function(e){ e.preventDefault(); lbimg.src=a.getAttribute('href'); lb.classList.add('on'); });
  });
  function hide(){ if(lb){ lb.classList.remove('on'); lbimg.src=''; } }
  lbclose && lbclose.addEventListener('click',hide);
  lb && lb.addEventListener('click',function(e){ if(e.target===lb) hide(); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') hide(); });

  render();
})();
