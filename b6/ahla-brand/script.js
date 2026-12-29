const WA='201551883148';
const P=[
 {n:'فستان سواريه شيفون',c:'حريمي',s:'S–L',g:'وسط',d:'شيفون بقصّة واسعة، مناسب للأفراح والمناسبات.',i:'img/p1.jpg'},
 {n:'توب كحلي سادة',c:'حريمي',s:'S–M',g:'صغير',d:'توب كحلي بأكمام رفيعة، ينفع تحت جاكيت أو لوحده.',i:'img/p2.jpg'},
 {n:'قميص أبيض واسع',c:'حريمي',s:'S–XL',g:'وسط',d:'قميص قطن واسع، لوك نضيف للشغل والخروج.',i:'img/p3.jpg'},
 {n:'ترنش كاجوال',c:'حريمي',s:'S–L',g:'وسط',d:'ترنش خفيف بوسط مربوط، ينفع شتا وربيع.',i:'img/p4.jpg'},
 {n:'توب أسود قصير',c:'حريمي',s:'S–M',g:'صغير',d:'توب أسود أساسي، بيتنسق مع أي بنطلون.',i:'img/p5.jpg'},
 {n:'سويتر تريكو',c:'حريمي',s:'M–XL',g:'وسط',d:'تريكو ناعم بأكمام طويلة، دافي من غير تقل.',i:'img/p6.jpg'},
 {n:'طقم أسود وأبيض',c:'حريمي',s:'S–M',g:'صغير',d:'توب أسود مع جيبة بيضاء، طقم جاهز للخروج.',i:'img/p7.jpg'},
 {n:'فستان تيلي قصير',c:'حريمي',s:'S–M',g:'صغير',d:'فستان قصير بلون واحد، مناسب للخروج النهاري.',i:'img/p8.jpg'},
 {n:'قميص كحلي كلاسيك',c:'رجالي',s:'M–XXL',g:'كبير',d:'قميص كحلي بقصة مستقيمة، شغل ومناسبات.',i:'img/p10.jpg'},
 {n:'قميص أبيض كلاسيك',c:'رجالي',s:'M–XXL',g:'كبير',d:'قميص قطن أبيض، القطعة اللي تنفع في كل حاجة.',i:'img/p11.jpg'},
 {n:'تيشيرت أسود',c:'رجالي',s:'M–XL',g:'وسط',d:'تيشيرت قطن سادة، أساسي في الدولاب.',i:'img/p12.jpg'},
 {n:'قميص أسود رسمي',c:'رجالي',s:'M–XL',g:'وسط',d:'قميص أسود بقصة ضيقة، ينفع سهرة أو شغل.',i:'img/p13.jpg'},
 {n:'قميص كاروهات',c:'رجالي',s:'L–XXL',g:'كبير',d:'قميص كاروهات بقماش دافي، للشتا والخروجات.',i:'img/p14.jpg'},
 {n:'بولو كحلي',c:'رجالي',s:'M–XL',g:'وسط',d:'بولو بياقة صغيرة، كاجوال وشبه رسمي.',i:'img/p15.jpg'},
 {n:'قميص مقلم فاتح',c:'رجالي',s:'M–XL',g:'وسط',d:'قميص بطبعة رفيعة على أبيض، رسمي وخفيف.',i:'img/p16.jpg'},
 {n:'قميص مشجر',c:'رجالي',s:'S–XL',g:'وسط',d:'قميص بطبعة مشجرة، ينفع مصيف وخروج.',i:'img/p17.jpg'},
 {n:'قميص أوكسفورد',c:'رجالي',s:'M–XXL',g:'كبير',d:'قميص أوكسفورد بقماش سميك شوية، شكل مرتب.',i:'img/p19.jpg'},
 {n:'طقم جينز ولادي',c:'أطفال',s:'٤–٨ سنين',g:'أطفال',d:'جاكيت جينز مع بنطلون، يتحمل اللعب والغسيل.',i:'img/p9.jpg'},
 {n:'قميص أطفال أبيض',c:'أطفال',s:'٦–١٠ سنين',g:'أطفال',d:'قميص أبيض قطن، للمدرسة والمناسبات.',i:'img/p18.jpg'},
 {n:'طقم أطفال شتوي',c:'أطفال',s:'٤–١٠ سنين',g:'أطفال',d:'توب تريكو مع جاكيت، دافي لشتا سوهاج.',i:'img/p20.jpg'},
 {n:'تيشيرت أطفال مطبوع',c:'أطفال',s:'٤–١٢ سنة',g:'أطفال',d:'تيشيرت قطن بطبعة، ألوان ثابتة بعد الغسيل.',i:'img/p21.jpg'},
 {n:'طقم بناتي أسود',c:'أطفال',s:'٦–١٢ سنة',g:'أطفال',d:'توب وجيبة سودا، طقم بناتي مرتب.',i:'img/p22.jpg'},
 {n:'طقم أولادي صيفي',c:'أطفال',s:'٤–١٠ سنين',g:'أطفال',d:'قطعتين قطن خفيف لصيف سوهاج.',i:'img/p23.jpg'},
 {n:'جاكيت أطفال',c:'أطفال',s:'٤–١٢ سنة',g:'أطفال',d:'جاكيت خفيف فوق أي طقم، بجيوب على الجناب.',i:'img/p24.jpg'}
];

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const grid=$('#grid'), cartBody=$('#cartBody'), toastEl=$('#toast');
let cart=[], cat='الكل', size='الكل';

/* theme */
const root=document.documentElement;
const saved=localStorage.getItem('ab-theme');
if(saved) root.dataset.theme=saved;
$('#themeBtn').addEventListener('click',()=>{
  const t=root.dataset.theme==='dark'?'light':'dark';
  root.dataset.theme=t; localStorage.setItem('ab-theme',t);
});

/* toast */
let tT;
function toast(m){toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>toastEl.classList.remove('on'),2200)}

/* products */
function render(){
  grid.innerHTML=P.filter(p=>(cat==='الكل'||p.c===cat)&&(size==='الكل'||p.g===size)).map(p=>`
    <article class="pcard rv">
      <div class="pcard__img"><img src="${p.i}" alt="${p.n}" loading="lazy" decoding="async"><span>${p.c}</span></div>
      <div class="pcard__b">
        <h3>${p.n}</h3>
        <small>${p.d}<br>المقاسات: ${p.s}</small>
        <div class="pcard__f"><span>السعر على واتساب</span><button data-n="${p.n}" data-d="${p.c} · مقاس ${p.s}" data-i="${p.i}">أضيفي</button></div>
      </div>
    </article>`).join('');
  observe();
}
function observe(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  $$('.rv:not(.in)').forEach(el=>io.observe(el));
}
observe();

$('#catFilters').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  $$('#catFilters button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); cat=b.dataset.cat; render();
});
$('#sizeFilters').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  $$('#sizeFilters button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); size=b.dataset.size; render();
});
$$('.cat[data-jump]').forEach(a=>a.addEventListener('click',()=>{
  const c=a.dataset.jump; const btn=$$('#catFilters button').find(b=>b.dataset.cat===c);
  if(btn){btn.click()}
}));

/* cart */
function count(){return cart.reduce((s,c)=>s+(c.q||1),0)}
function draw(){
  $('#cartN').textContent=count();
  if(!cart.length){cartBody.innerHTML='<p class="empty">السلة فاضية. اختار قطعة من الكتالوج.</p>'}
  else{cartBody.innerHTML=cart.map((c,i)=>`
    <div class="ci">
      <img src="${c.i}" alt="" decoding="async">
      <div class="ci__t"><b>${c.n}</b><small>${c.d}</small>
        <div class="qty"><button data-q="-1" data-i="${i}" aria-label="تقليل">−</button><span>${c.q||1}</span><button data-q="1" data-i="${i}" aria-label="زيادة">+</button></div>
      </div>
      <button class="ci__x" data-x="${i}" aria-label="حذف">✕</button>
    </div>`).join('')}
  const txt='طلب من أحلي براند:\n'+cart.map(c=>'• '+c.n+' ('+c.d+')'+(c.q>1?' × '+c.q:'')).join('\n')+'\n\nالسعر والمقاس يتأكدوا معاكم.';
  $('#waSend').href='https://wa.me/'+WA+'?text='+encodeURIComponent(txt);
}
function add(n,d,i){
  const f=cart.find(c=>c.n===n&&c.d===d);
  if(f)f.q=(f.q||1)+1; else cart.push({n,d,i,q:1});
  draw(); toast('اتضافت للسلة — '+n);
}
grid.addEventListener('click',e=>{
  const b=e.target.closest('button[data-n]'); if(!b)return;
  add(b.dataset.n,b.dataset.d,b.dataset.i);
});
cartBody.addEventListener('click',e=>{
  const q=e.target.closest('button[data-q]'), x=e.target.closest('button[data-x]');
  if(q){const it=cart[+q.dataset.i]; it.q=(it.q||1)+ +q.dataset.q; if(it.q<1)cart.splice(+q.dataset.i,1); draw();}
  if(x){cart.splice(+x.dataset.x,1); draw();}
});

/* drawer */
const drawer=$('#cart'), ov=$('#ov');
function openD(){drawer.classList.add('on');ov.classList.add('on')}
function closeD(){drawer.classList.remove('on');ov.classList.remove('on')}
$('#cartBtn').addEventListener('click',openD);
$('#closeDrawer').addEventListener('click',closeD);
ov.addEventListener('click',closeD);

/* builder */
const bH=$('#bH'), bR=$('#bR'), bK=$('#bK');
function fill(sel,c){
  sel.innerHTML='<option value="">— مش محتاج —</option>'+P.filter(p=>p.c===c).map(p=>`<option value="${p.n}">${p.n} — ${p.s}</option>`).join('');
}
fill(bH,'حريمي'); fill(bR,'رجالي'); fill(bK,'أطفال');
function sum(){
  const parts=[];
  [['حريمي',bH,'#bHq'],['رجالي',bR,'#bRq'],['أطفال',bK,'#bKq']].forEach(([lab,sel,q])=>{
    if(sel.value&&+$(q).value>0) parts.push(sel.value+' ('+lab+') × '+$(q).value);
  });
  $('#bSum').textContent=parts.length?'الطقم: '+parts.join(' + '):'اختار القطع.';
  return parts;
}
[bH,bR,bK].forEach(s=>s.addEventListener('change',sum));
['#bHq','#bRq','#bKq'].forEach(q=>$(q).addEventListener('input',sum));
$('#bAdd').addEventListener('click',()=>{
  const parts=sum();
  if(!parts.length){toast('اختار قطعة واحدة على الأقل');return}
  cart.push({n:'طقم العيلة',d:parts.join(' + '),i:'img/g1.jpg',q:1});
  draw(); toast('الطقم اتضاف للسلة');
});

draw(); render();
