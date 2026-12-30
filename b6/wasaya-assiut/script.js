(function(){
  var WA='201005561167';
  var cart=[];
  var mode='دليفري';

  var grid=document.getElementById('grid');
  var chips=document.getElementById('chips');
  var cartN=document.getElementById('cartN');
  var fabN=document.getElementById('fabN');
  var fab=document.getElementById('cartFab');
  var wrapEl=document.getElementById('drawerWrap');
  var bodyEl=document.getElementById('drawerBody');
  var toastEl=document.getElementById('toast');
  var hdr=document.getElementById('hdr');

  document.getElementById('yr').textContent=new Date().getFullYear();

  window.addEventListener('scroll',function(){
    if(window.scrollY>12){hdr.classList.add('stuck');}else{hdr.classList.remove('stuck');}
  });

  /* size chips inside each product */
  Array.prototype.forEach.call(document.querySelectorAll('.sizes'),function(box){
    var sizes=box.getAttribute('data-sizes').split('|');
    sizes.forEach(function(s,i){
      var b=document.createElement('button');
      b.type='button'; b.textContent=s;
      if(i===0){b.classList.add('on');}
      b.addEventListener('click',function(){
        Array.prototype.forEach.call(box.querySelectorAll('button'),function(x){x.classList.remove('on');});
        b.classList.add('on');
      });
      box.appendChild(b);
    });
  });

  /* show all products by default */
  function showAll(){
    Array.prototype.forEach.call(grid.querySelectorAll('.prod'),function(p){p.classList.add('show');});
  }
  showAll();

  /* category filter */
  chips.addEventListener('click',function(e){
    var b=e.target.closest('.chip'); if(!b){return;}
    Array.prototype.forEach.call(chips.querySelectorAll('.chip'),function(c){c.classList.remove('on');});
    b.classList.add('on');
    var f=b.getAttribute('data-f');
    Array.prototype.forEach.call(grid.querySelectorAll('.prod'),function(p){
      if(f==='all'||p.getAttribute('data-cat')===f){p.classList.add('show');}else{p.classList.remove('show');}
    });
  });

  /* jump from category cards */
  Array.prototype.forEach.call(document.querySelectorAll('[data-jump]'),function(a){
    a.addEventListener('click',function(){
      var f=a.getAttribute('data-jump');
      var t=null;
      Array.prototype.forEach.call(chips.querySelectorAll('.chip'),function(c){if(c.getAttribute('data-f')===f){t=c;}});
      if(t){t.click();}
    });
  });

  function toast(msg){
    toastEl.textContent=msg;
    toastEl.classList.add('on');
    clearTimeout(toastEl._t);
    toastEl._t=setTimeout(function(){toastEl.classList.remove('on');},2200);
  }

  function count(){
    var n=cart.reduce(function(s,i){return s+i.q;},0);
    cartN.textContent=n; fabN.textContent=n;
    if(n>0){cartN.classList.add('on');fab.classList.add('on');}else{cartN.classList.remove('on');fab.classList.remove('on');}
    cartN.classList.remove('tick');
    void cartN.offsetWidth;
    cartN.classList.add('tick');
  }

  /* add to cart: silent, toast only, never opens the drawer */
  grid.addEventListener('click',function(e){
    var btn=e.target.closest('.add'); if(!btn){return;}
    var card=btn.closest('.prod');
    var name=btn.getAttribute('data-name');
    var img=card.querySelector('.prod-img img').getAttribute('src');
    var sizeEl=card.querySelector('.sizes button.on');
    var size=sizeEl?sizeEl.textContent:'';
    var found=null;
    for(var i=0;i<cart.length;i++){
      if(cart[i].name===name&&cart[i].size===size){found=cart[i];}
    }
    if(found){found.q++;}else{cart.push({name:name,size:size,img:img,q:1});}
    count();
    toast('اتضاف: '+name+(size?' — '+size:''));
  });

  function render(){
    bodyEl.innerHTML='';
    if(cart.length===0){
      var p=document.createElement('p');
      p.className='empty'; p.textContent='السلة فاضية — اختار من المنيو وابدأ الطلب.';
      bodyEl.appendChild(p);
      return;
    }
    cart.forEach(function(it,idx){
      var row=document.createElement('div');
      row.className='ci';
      var im=document.createElement('img'); im.src=it.img; im.alt=it.name;
      var b=document.createElement('div'); b.className='ci-b';
      var t=document.createElement('b'); t.textContent=it.name;
      var s=document.createElement('span'); s.textContent=it.size?('الحجم: '+it.size):'';
      var r=document.createElement('div'); r.className='ci-row';
      var q=document.createElement('div'); q.className='qty';
      var minus=document.createElement('button'); minus.type='button'; minus.textContent='−';
      var num=document.createElement('i'); num.textContent=it.q;
      var plus=document.createElement('button'); plus.type='button'; plus.textContent='+';
      var del=document.createElement('button'); del.type='button'; del.className='ci-del'; del.textContent='مسح';
      minus.addEventListener('click',function(){ it.q--; if(it.q<1){cart.splice(idx,1);} count(); render(); });
      plus.addEventListener('click',function(){ it.q++; count(); render(); });
      del.addEventListener('click',function(){ cart.splice(idx,1); count(); render(); });
      q.appendChild(minus); q.appendChild(num); q.appendChild(plus);
      r.appendChild(q); r.appendChild(del);
      b.appendChild(t); b.appendChild(s); b.appendChild(r);
      row.appendChild(im); row.appendChild(b);
      bodyEl.appendChild(row);
    });
  }

  function openDrawer(){
    render();
    wrapEl.classList.add('on');
    document.body.style.overflow='hidden';
  }
  function closeDrawer(){
    wrapEl.classList.remove('on');
    document.body.style.overflow='';
  }

  document.getElementById('cartBtn').addEventListener('click',openDrawer);
  fab.addEventListener('click',openDrawer);
  document.getElementById('drawerX').addEventListener('click',closeDrawer);
  document.getElementById('drawerBd').addEventListener('click',closeDrawer);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'){closeDrawer();} });

  var modeBox=document.getElementById('drMode');
  modeBox.addEventListener('click',function(e){
    var b=e.target.closest('.dr-opt'); if(!b){return;}
    Array.prototype.forEach.call(modeBox.querySelectorAll('.dr-opt'),function(x){x.classList.remove('on');});
    b.classList.add('on');
    mode=b.getAttribute('data-mode');
  });

  document.getElementById('sendWa').addEventListener('click',function(){
    if(cart.length===0){ toast('السلة فاضية — اختار من المنيو الأول'); return; }
    var lines=['مرحبًا مطعم وصايا، عايز أطلب:',''];
    cart.forEach(function(it,i){
      lines.push((i+1)+') '+it.name+(it.size?(' — '+it.size):'')+' × '+it.q);
    });
    lines.push('');
    lines.push('طريقة الطلب: '+mode);
    var note=document.getElementById('drNote').value.trim();
    if(note){ lines.push('العنوان/ملاحظات: '+note); }
    lines.push('السعر على واتساب.');
    var url='https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n'));
    window.open(url,'_blank');
  });

  count();
})();
