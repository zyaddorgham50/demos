(function(){
  var WA='201008778748';
  var cart=[];
  var grid=document.getElementById('grid');
  var tabs=document.getElementById('tabs');
  var cartN=document.getElementById('cartN');
  var fabN=document.getElementById('fabN');
  var fab=document.getElementById('fab');
  var dw=document.getElementById('dw');
  var body=document.getElementById('dwBody');
  var toastEl=document.getElementById('toast');

  document.getElementById('yr').textContent=new Date().getFullYear();

  Array.prototype.forEach.call(document.querySelectorAll('.sz'),function(box){
    box.getAttribute('data-sizes').split('|').forEach(function(s,i){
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

  Array.prototype.forEach.call(grid.querySelectorAll('.card'),function(c){c.classList.add('show');});

  tabs.addEventListener('click',function(e){
    var b=e.target.closest('.tab'); if(!b){return;}
    Array.prototype.forEach.call(tabs.querySelectorAll('.tab'),function(t){t.classList.remove('on');});
    b.classList.add('on');
    var f=b.getAttribute('data-f');
    Array.prototype.forEach.call(grid.querySelectorAll('.card'),function(c){
      if(f==='all'||c.getAttribute('data-cat')===f){c.classList.add('show');}else{c.classList.remove('show');}
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-jump]'),function(a){
    a.addEventListener('click',function(){
      var f=a.getAttribute('data-jump'), t=null;
      Array.prototype.forEach.call(tabs.querySelectorAll('.tab'),function(x){if(x.getAttribute('data-f')===f){t=x;}});
      if(t){t.click();}
    });
  });

  function toast(m){
    toastEl.textContent=m;
    toastEl.classList.add('on');
    clearTimeout(toastEl._t);
    toastEl._t=setTimeout(function(){toastEl.classList.remove('on');},2100);
  }

  function count(){
    var n=cart.reduce(function(s,i){return s+i.q;},0);
    cartN.textContent=n; fabN.textContent=n;
    if(n>0){cartN.classList.add('on');fab.classList.add('on');}else{cartN.classList.remove('on');fab.classList.remove('on');}
    cartN.classList.remove('tk'); void cartN.offsetWidth; cartN.classList.add('tk');
  }

  grid.addEventListener('click',function(e){
    var btn=e.target.closest('.add'); if(!btn){return;}
    var card=btn.closest('.card');
    var name=btn.getAttribute('data-name');
    var img=card.querySelector('.c-img img').getAttribute('src');
    var sEl=card.querySelector('.sz button.on');
    var size=sEl?sEl.textContent:'';
    var found=null;
    cart.forEach(function(it){if(it.name===name&&it.size===size){found=it;}});
    if(found){found.q++;}else{cart.push({name:name,size:size,img:img,q:1});}
    count();
    toast('اتضاف: '+name+(size?' — '+size:''));
  });

  function render(){
    body.innerHTML='';
    if(!cart.length){
      var p=document.createElement('p'); p.className='empty';
      p.textContent='السلة فاضية — اختار من المعروض وابدأ الطلب.';
      body.appendChild(p); return;
    }
    cart.forEach(function(it,idx){
      var row=document.createElement('div'); row.className='row';
      var im=document.createElement('img'); im.src=it.img; im.alt=it.name;
      var b=document.createElement('div'); b.className='rb';
      var t=document.createElement('b'); t.textContent=it.name;
      var s=document.createElement('span'); s.textContent=it.size?('المقاس: '+it.size):'';
      var r=document.createElement('div'); r.className='rr';
      var q=document.createElement('div'); q.className='qty';
      var mi=document.createElement('button'); mi.type='button'; mi.textContent='−';
      var num=document.createElement('i'); num.textContent=it.q;
      var pl=document.createElement('button'); pl.type='button'; pl.textContent='+';
      var dl=document.createElement('button'); dl.type='button'; dl.className='del'; dl.textContent='مسح';
      mi.addEventListener('click',function(){it.q--; if(it.q<1){cart.splice(idx,1);} count(); render();});
      pl.addEventListener('click',function(){it.q++; count(); render();});
      dl.addEventListener('click',function(){cart.splice(idx,1); count(); render();});
      q.appendChild(mi); q.appendChild(num); q.appendChild(pl);
      r.appendChild(q); r.appendChild(dl);
      b.appendChild(t); b.appendChild(s); b.appendChild(r);
      row.appendChild(im); row.appendChild(b);
      body.appendChild(row);
    });
  }

  function open(){ render(); dw.classList.add('on'); document.body.style.overflow='hidden'; }
  function close(){ dw.classList.remove('on'); document.body.style.overflow=''; }

  document.getElementById('cartBtn').addEventListener('click',open);
  fab.addEventListener('click',open);
  document.getElementById('dwX').addEventListener('click',close);
  document.getElementById('dwBd').addEventListener('click',close);
  document.addEventListener('keydown',function(e){ if(e.key==='Escape'){close();} });

  document.getElementById('send').addEventListener('click',function(){
    if(!cart.length){ toast('السلة فاضية — اختار من المعروض الأول'); return; }
    var lines=['مرحبًا محلات خالد جلال، عايز أطلب:',''];
    cart.forEach(function(it,i){ lines.push((i+1)+') '+it.name+(it.size?(' — '+it.size):'')+' × '+it.q); });
    var note=document.getElementById('note').value.trim();
    if(note){ lines.push(''); lines.push('المقاسات/ملاحظات: '+note); }
    lines.push('');
    lines.push('السعر على واتساب.');
    window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(lines.join('\n')),'_blank');
  });

  count();
})();
