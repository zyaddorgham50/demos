const WA='201128894929';
const P=[
 {n:'جلباب أطفال كحلي',c:'جلباب',s:'٤–٨ سنين',d:'جلباب قطن للأطفال، خفيف ومريح للحر.',i:'img/p1.jpg'},
 {n:'جلباب رجالي زيتي',c:'جلباب',s:'M–XXL',d:'جلباب قطن بلون زيتي، واسع ومريح.',i:'img/p2.jpg'},
 {n:'جلباب شتوي',c:'جلباب',s:'L–XXL',d:'جلباب بقماش تقيل شوية، للشتا والجمعة.',i:'img/p3.jpg'},
 {n:'جلباب صوف',c:'جلباب',s:'M–XL',d:'جلباب صوف بكابوش، دافي جدًا.',i:'img/p4.jpg'},
 {n:'تيشيرت قطن',c:'قمصان',s:'S–XL',d:'تيشيرت قطن سادة، أساسي في الدولاب.',i:'img/p5.jpg'},
 {n:'قميص مقلم',c:'قمصان',s:'M–XL',d:'قميص مقلم بقماش ناعم، شغل وخروج.',i:'img/p6.jpg'},
 {n:'قميص كلاسيك',c:'قمصان',s:'M–XXL',d:'قميص بقصة مستقيمة، ينفع رسمي.',i:'img/p7.jpg'},
 {n:'بنطلون جينز',c:'قمصان',s:'٣٠–٣٨',d:'جينز مستقيم، قماش يتحمل الاستخدام.',i:'img/p8.jpg'},
 {n:'قميص كاروهات',c:'قمصان',s:'M–XL',d:'قميص كاروهات دافي، للشتا.',i:'img/p9.jpg'},
 {n:'قميص أبيض',c:'قمصان',s:'M–XXL',d:'قميص أبيض قطن، للمناسبات والشغل.',i:'img/p10.jpg'},
 {n:'عباية مطرزة',c:'عبايات',s:'M–XL',d:'عباية سودا بتطريز على الأكمام.',i:'img/p11.jpg'},
 {n:'عباية سواريه',c:'عبايات',s:'S–L',d:'عباية بقماش ساتان، للمناسبات.',i:'img/p12.jpg'},
 {n:'عباية كلاسيك',c:'عبايات',s:'M–XXL',d:'عباية سادة بقصة واسعة، تلبس كل يوم.',i:'img/p13.jpg'},
 {n:'عباية واسعة',c:'عبايات',s:'L–XXL',d:'عباية فضفاضة بقماش خفيف، مريحة للحر.',i:'img/p14.jpg'},
 {n:'تفصيل قميص',c:'تفصيل',s:'على المقاس',d:'قميص من قماشك أو من أقمشتنا، بقصة تختارها.',i:'img/p15.jpg'},
 {n:'تفصيل بنطلون',c:'تفصيل',s:'على المقاس',d:'بنطلون قماش أو جينز على مقاسك بالظبط.',i:'img/p16.jpg'},
 {n:'تفصيل سويتر',c:'تفصيل',s:'على المقاس',d:'سويتر تريكو بقصة تناسبك، شغل شتوي.',i:'img/p17.jpg'},
 {n:'تفصيل جاكيت',c:'تفصيل',s:'على المقاس',d:'جاكيت خفيف بقماش تختاره، بجيوب على الجناب.',i:'img/p18.jpg'},
 {n:'تفصيل تريكو',c:'تفصيل',s:'على المقاس',d:'قطعة تريكو بتفصيل يدوي، بتاخد وقت أطول.',i:'img/p19.jpg'},
 {n:'تفصيل قميص شتوي',c:'تفصيل',s:'على المقاس',d:'قميص بقماش تقيل، للشتا والمناسبات.',i:'img/p20.jpg'}
];

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const grid=$('#grid'), cartBody=$('#cartBody'), toastEl=$('#toast');
let cart=[], cat='الكل';

const root=document.documentElement;
const saved=localStorage.getItem('tw-theme');
if(saved) root.dataset.theme=saved;
$('#themeBtn').addEventListener('click',()=>{
  const t=root.dataset.theme==='dark'?'light':'dark';
  root.dataset.theme=t; localStorage.setItem('tw-theme',t);
});

let tT;
function toast(m){toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>toastEl.classList.remove('on'),2200)}

function render(){
  grid.innerHTML=P.filter(p=>cat==='الكل'||p.c===cat).map(p=>`
    <article class="pc rv">
      <div class="pc__img"><img src="${p.i}" alt="${p.n}" loading="lazy" decoding="async"><span>${p.c}</span></div>
      <div class="pc__b">
        <h3>${p.n}</h3>
        <small>${p.d}<br>المقاسات: ${p.s}</small>
        <div class="pc__f"><span>السعر على واتساب</span><button data-n="${p.n}" data-d="${p.c} · ${p.s}" data-i="${p.i}">أضف</button></div>
      </div>
    </article>`).join('');
  observe();
}
function observe(){
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
  $$('.rv:not(.in)').forEach(el=>io.observe(el));
}
observe();

$('#filters').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b)return;
  $$('#filters button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); cat=b.dataset.cat; render();
});

function count(){return cart.reduce((s,c)=>s+(c.q||1),0)}
function draw(){
  $('#cartN').textContent=count();
  if(!cart.length){cartBody.innerHTML='<p class="empty">السلة فاضية. اختار من الجاهز أو ابدأ تفصيل.</p>'}
  else{cartBody.innerHTML=cart.map((c,i)=>`
    <div class="ci">
      <img src="${c.i}" alt="" decoding="async">
      <div class="ci__t"><b>${c.n}</b><small>${c.d}</small>
        <div class="qty"><button data-q="-1" data-i="${i}" aria-label="تقليل">−</button><span>${c.q||1}</span><button data-q="1" data-i="${i}" aria-label="زيادة">+</button></div>
      </div>
      <button class="ci__x" data-x="${i}" aria-label="حذف">✕</button>
    </div>`).join('')}
  const txt='طلب من توفيق للملابس والتفصيل:\n'+cart.map(c=>'• '+c.n+' ('+c.d+')'+(c.q>1?' × '+c.q:'')).join('\n')+'\n\nالسعر والميعاد يتأكدوا معاكم.';
  $('#waSend').href='https://wa.me/'+WA+'?text='+encodeURIComponent(txt);
}
function add(n,d,i){
  const f=cart.find(c=>c.n===n&&c.d===d);
  if(f)f.q=(f.q||1)+1; else cart.push({n,d,i,q:1});
  draw(); toast('اتضاف للسلة — '+n);
}
grid.addEventListener('click',e=>{
  const b=e.target.closest('button[data-n]'); if(!b)return;
  add(b.dataset.n,b.dataset.d,b.dataset.i);
});
cartBody.addEventListener('click',e=>{
  const q=e.target.closest('button[data-q]'), x=e.target.closest('button[data-x]');
  if(q){const i=+q.dataset.i, it=cart[i]; it.q=(it.q||1)+ +q.dataset.q; if(it.q<1)cart.splice(i,1); draw();}
  if(x){cart.splice(+x.dataset.x,1); draw();}
});

const drawer=$('#cart'), ov=$('#ov');
function openD(){drawer.classList.add('on');ov.classList.add('on')}
function closeD(){drawer.classList.remove('on');ov.classList.remove('on')}
$('#cartBtn').addEventListener('click',openD);
$('#closeDrawer').addEventListener('click',closeD);
ov.addEventListener('click',closeD);

/* tailor builder */
const mType=$('#mType'), mSize=$('#mSize'), mFab=$('#mFab'), mNote=$('#mNote');
function sum(){
  const t=mType.value+' · مقاس '+mSize.value+' · '+mFab.value+(mNote.value?' · '+mNote.value:'');
  $('#mSum').textContent=t; return t;
}
[mType,mSize,mFab].forEach(s=>s.addEventListener('change',sum));
mNote.addEventListener('input',sum);
$('#mAdd').addEventListener('click',()=>{
  cart.push({n:'تفصيل: '+mType.value,d:sum(),i:'img/p15.jpg',q:1});
  draw(); toast('التفصيل اتضاف للسلة');
});

draw(); render();
