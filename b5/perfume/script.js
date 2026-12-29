(function(){
 var root=document.documentElement, WA='201004156554';
 var qcart={},cartBtn=null,cartOv=null,cartBody=null;
 var sv=null;try{sv=localStorage.getItem('mahab-theme')}catch(e){}
 if(sv)root.setAttribute('data-theme',sv);
 else if(window.matchMedia&&matchMedia('(prefers-color-scheme:dark)').matches)root.setAttribute('data-theme','dark');
 function ms(){var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',root.getAttribute('data-theme')==='dark'?'#1a1018':'#faf4ee')}
 ms();
 var tb=document.getElementById('themeBtn');
 tb&&tb.addEventListener('click',function(){
   document.body.classList.add('theming');
   var n=root.getAttribute('data-theme')==='dark'?'light':'dark';
   root.setAttribute('data-theme',n);try{localStorage.setItem('mahab-theme',n)}catch(e){}ms();
   setTimeout(function(){document.body.classList.remove('theming')},520);
 });
 var pr=document.getElementById('prog');
 function sc(){
   var h=document.documentElement,max=h.scrollHeight-h.clientHeight;
   if(pr)pr.style.width=(max>0?(h.scrollTop/max)*100:0)+'%';
   var hi=document.getElementById('hi');
   if(hi&&window.innerWidth>900&&window.scrollY<900)hi.style.transform='translateY('+(window.scrollY*.05)+'px)';
 }
 addEventListener('scroll',sc,{passive:true});sc();
 var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -8% 0px'});
 Array.prototype.forEach.call(document.querySelectorAll('.rv'),function(e){io.observe(e)});
 var co=new IntersectionObserver(function(es){es.forEach(function(e){
   if(!e.isIntersecting)return;var el=e.target;co.unobserve(el);
   var end=parseInt(el.dataset.count,10)||0,t=0,st=Math.max(1,Math.round(end/26));
   var id=setInterval(function(){t+=st;if(t>=end){t=end;clearInterval(id)}el.textContent=t},45);
 })},{threshold:.5});
 Array.prototype.forEach.call(document.querySelectorAll('[data-count]'),function(e){co.observe(e)});
 var tk=document.getElementById('tick');if(tk)tk.innerHTML+=tk.innerHTML;

 var notes=[
  {t:'المقدمة',h:'أول ١٥ دقيقة',d:'الريحة الخفيفة اللي بتشمها أول ما تحط العطر — حمضيات أو أزهار. بتختفي بسرعة وبتفتح الطريق للي بعدها.',
   b:[['حمضيات',92],['أزهار',70],['أخشاب',35]]},
  {t:'القلب',h:'من ٣٠ دقيقة لـ ٣ ساعات',d:'قلب العطر: التوابل والأزهار والمسك. هنا بتظهر شخصية الريحة الحقيقية.',
   b:[['مسك',80],['توابل',65],['ياسمين',72]]},
  {t:'القاعدة',h:'بعد ٣ ساعات',d:'الثقيل اللي بيفضل على الهدوم لآخر اليوم — عود وعنبر وصندل وفانيليا. القاعدة هي اللي بتخلي الريحة «تفضل معاك».',
   b:[['عود',95],['عنبر',82],['فانيليا',68]]}
 ];
 var nt=document.getElementById('ntabs'),nb=document.getElementById('nbody');
 function paintNote(i){
  var n=notes[i];
  nb.innerHTML='<h3>'+n.t+'</h3><p style="color:var(--rose);font-size:.8rem;letter-spacing:.12em">'+n.h+'</p><p>'+n.d+'</p><div class="bars">'+
   n.b.map(function(x){return '<div class="bar"><span><em style="font-style:normal">'+x[0]+'</em><em style="font-style:normal">'+x[1]+'%</em></span><i><b data-w="'+x[1]+'"></b></i></div>'}).join('')+'</div>';
  Array.prototype.forEach.call(nt.children,function(b,idx){b.classList.toggle('on',idx===i)});
  setTimeout(function(){Array.prototype.forEach.call(nb.querySelectorAll('.bar b'),function(b){b.style.width=b.dataset.w+'%'})},60);
 }
 if(nt){notes.forEach(function(n,i){var b=document.createElement('button');b.type='button';b.innerHTML='<b>'+n.t+'</b><span>'+n.h+'</span>';b.addEventListener('click',function(){paintNote(i)});nt.appendChild(b)});paintNote(0)}

 var prods=[
  {n:'عود كمبودي',c:'شرقي',g:'رجالي',d:'عود ثقيل بدخان خفيف وثبات طويل.',img:'perfume1.jpg'},
  {n:'عنبر ليلي',c:'شرقي',g:'رجالي',d:'عنبر دافي مع لمسة بخور.',img:'perfume3.jpg'},
  {n:'مسك أبيض',c:'مسكي',g:'مشترك',d:'مسك ناعم مناسب للاستخدام اليومي.',img:'perfume4.jpg'},
  {n:'ياسمين مصري',c:'زهري',g:'نسائي',d:'ياسمين خفيف للصبح والجو الحار.',img:''},
  {n:'دهن عود',c:'عود',g:'مشترك',d:'مركّز — نقطة تكفي، ثبات لليوم.',img:''},
  {n:'علبة هدايا',c:'هدايا',g:'مشترك',d:'عطر + تغليف وكارت بالاسم.',img:'perfume2.jpg'}
 ];
 var pg=document.getElementById('pg'),flt=document.getElementById('flt');
 var groups=['الكل','رجالي','نسائي','مشترك'];
 function drawProd(g){
  pg.innerHTML='';
  prods.filter(function(p){return g==='الكل'||p.g===g}).forEach(function(p){
   var a=document.createElement('article');a.className='pc';
   a.innerHTML=(p.img?'<img src="img/'+p.img+'" alt="'+p.n+'">':'<div class="ph"><span>'+p.n+'</span><i>'+p.c+'</i></div>')+'<div class="pcb"><em>'+p.c+'</em><b>'+p.n+'</b><p>'+p.d+'</p><a href="https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم، عايز أعرف سعر '+p.n)+'" target="_blank" rel="noopener">السعر على واتساب ←</a><button class="padd" type="button">أضف للطلب</button></div>';
   pg.appendChild(a);
   var ab=a.querySelector('.padd');
   ab.onclick=function(){
     if(!qcart[p.n])qcart[p.n]={q:0,c:p.c};
     qcart[p.n].q++;drawList();
     ab.classList.add('done');ab.textContent='اتضاف ✓';
     setTimeout(function(){ab.classList.remove('done');ab.textContent='أضف للطلب'},1400);
     if(cartBtn&&cartBtn.animate)cartBtn.animate([{transform:'scale(1)'},{transform:'scale(1.14)'},{transform:'scale(1)'}],{duration:260});
   };
  });
 }
 if(pg){
  groups.forEach(function(g,i){var b=document.createElement('button');b.type='button';b.textContent=g;if(i===0)b.className='on';
   b.addEventListener('click',function(){Array.prototype.forEach.call(flt.children,function(x){x.classList.remove('on')});b.classList.add('on');drawProd(g)});
   flt.appendChild(b)});
  drawProd('الكل');
 }

 var picks=[],pickEl=document.getElementById('pick'),smg=document.getElementById('smgrid'),sendSet=document.getElementById('sendSet');
 function paintPick(){
  if(pickEl)pickEl.textContent=picks.length+' / ٣';
  if(sendSet){
   if(picks.length===3)sendSet.href='https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم، عايز طقم عينات: '+picks.join(' + '));
   else sendSet.href='https://wa.me/'+WA+'?text='+encodeURIComponent('السلام عليكم، عايز أعرف تفاصيل طقم العينات');
  }
 }
 if(smg){
  prods.forEach(function(p){
   var b=document.createElement('button');b.type='button';b.className='sm';
   b.innerHTML='<span>'+p.n+'</span><i>'+p.c+'</i>';
   b.addEventListener('click',function(){
     var i=picks.indexOf(p.n);
     if(i>-1){picks.splice(i,1);b.classList.remove('on')}
     else if(picks.length<3){picks.push(p.n);b.classList.add('on')}
     paintPick();
   });
   smg.appendChild(b);
  });
  paintPick();
 }

 var rows=[
  ['عود كمبودي','شرقي','٣٠ / ٥٠ / ١٠٠ مل','ثبات ١٠—١٢ ساعة'],
  ['دهن عود','عود','٣ / ٦ / ١٢ مل','مركّز بدون كحول'],
  ['مسك أبيض','مسكي','٥٠ / ١٠٠ مل','مناسب للنهار'],
  ['عنبر ليلي','شرقي','٥٠ / ١٠٠ مل','للمسا والشتا'],
  ['ياسمين مصري','زهري','٥٠ مل','خفيف للصبح'],
  ['فانيليا وقرفة','حلو','٥٠ / ١٠٠ مل','دافي'],
  ['حمضيات الصيف','حمضي','١٠٠ مل','منعش'],
  ['بخور ملكي','بخور','٥٠ / ١٠٠ مل','تقليدي'],
  ['طقم عينات','مختلط','٣ × ٣ مل','تختار ٣ عطور'],
  ['علبة هدايا','—','حسب الطلب','تغليف وكارت']
 ];
 var ct=document.getElementById('ct');
 if(ct){
  var hd=document.createElement('div');hd.className='cr hd';
  hd.innerHTML='<span>العطر</span><span>العائلة</span><span>الأحجام</span><span>ملاحظات</span>';ct.appendChild(hd);
  rows.forEach(function(r){var d=document.createElement('div');d.className='cr';
   d.innerHTML='<span><b>'+r[0]+'</b></span><span>'+r[1]+'</span><span>'+r[2]+'</span><span>'+r[3]+'</span>';ct.appendChild(d)});
 }

 var acc=document.getElementById('acc');
 if(acc)Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(q){
   var b=q.querySelector('button'),a=q.querySelector('.a');
   b.addEventListener('click',function(){
     var open=q.classList.contains('open');
     Array.prototype.forEach.call(acc.querySelectorAll('.q'),function(o){o.classList.remove('open');o.querySelector('.a').style.maxHeight=null});
     if(!open){q.classList.add('open');a.style.maxHeight=a.scrollHeight+'px'}
   });
 });

 /* ---- cart ---- */
 cartBtn=document.getElementById('cartBtn');
 cartOv=document.getElementById('cartOv');
 cartBody=document.getElementById('cartBody');
 function drawList(){
   var n=0,keys=Object.keys(qcart);
   cartBody.innerHTML='';
   if(!keys.length)cartBody.innerHTML='<p class="cempty">لسه مفيش حاجة في الطلب.<br>اختار عطر من فوق وابدأ.</p>';
   keys.forEach(function(k){
     var it=qcart[k];n+=it.q;
     var row=document.createElement('div');row.className='drow';
     row.innerHTML='<div><b>'+k+'</b><small>'+it.c+'</small></div><div class="cqty"><button data-m="-">−</button><span>'+it.q+'</span><button data-m="+">+</button></div>';
     Array.prototype.forEach.call(row.querySelectorAll('button'),function(b){
       b.onclick=function(){
         var q=it.q+(b.getAttribute('data-m')==='+'?1:-1);
         if(q<=0)delete qcart[k];else qcart[k].q=q;
         drawList();
       };
     });
     cartBody.appendChild(row);
   });
   document.getElementById('cartCount').textContent=n;
 }
 window.__drawList=drawList;
 if(cartBtn)cartBtn.onclick=function(){cartOv.classList.add('open');cartOv.setAttribute('aria-hidden','false')};
 var cc2=document.getElementById('cartClose');
 if(cc2)cc2.onclick=function(){cartOv.classList.remove('open');cartOv.setAttribute('aria-hidden','true')};
 if(cartOv)cartOv.addEventListener('click',function(e){if(e.target===cartOv){cartOv.classList.remove('open');cartOv.setAttribute('aria-hidden','true')}});
 var cs2=document.getElementById('cartSend');
 if(cs2)cs2.onclick=function(){
   var keys=Object.keys(qcart);
   if(!keys.length){cartOv.classList.remove('open');document.getElementById('shop').scrollIntoView();return}
   var L=['مساء الخير، عايز أطلب من مهاب للعطور:',''];
   keys.forEach(function(k){L.push('• '+k+' × '+qcart[k].q)});
   L.push('','ممكن تأكدوا السعر والتوصيل؟','الاسم: ','العنوان: ');
   window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(L.join('\n')),'_blank');
 };
 drawList();
 var rv5=document.querySelector('.reelvid video');
 if(rv5&&window.IntersectionObserver){new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)rv5.play().catch(function(){});else rv5.pause()})},{threshold:.35}).observe(rv5)}
})();
