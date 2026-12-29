const WA='201008292684';
const P=[
 {n:'صالون أبيض كامل',c:'صالون',s:'٣ + ٢ + طاولة',d:'ركنة وقطعتين وطاولة بلون فاتح، يناسب الأوض الواسعة.',i:'img/p1.jpg'},
 {n:'صالون كريمي',c:'صالون',s:'ركنة + ٢',d:'ألوان كريمي هادية مع وحدة تلفزيون على نفس اللون.',i:'img/p2.jpg'},
 {n:'وحدة تلفزيون وحيطة',c:'صالون',s:'٣ + ٢ + وحدة',d:'وحدة تلفزيون مدمجة في الحيطة مع ركنة جلد.',i:'img/p3.jpg'},
 {n:'كنبة خضرا على خشب',c:'صالون',s:'٣ مقاعد',d:'كنبة قماش أخضر على حيطة خشب، شكل مختلف.',i:'img/p4.jpg'},
 {n:'صالون رمادي ببراويز',c:'صالون',s:'٣ + ٢',d:'رمادي فاتح مع براويز ونباتات، ينفع أي أوضة.',i:'img/p5.jpg'},
 {n:'صالون بيج مع تلفزيون',c:'صالون',s:'٣ + ٢ + وحدة',d:'تشكيلة بيج كاملة مع وحدة تلفزيون خشب.',i:'img/p6.jpg'},
 {n:'كنبة كحلي',c:'صالون',s:'٣ مقاعد',d:'كنبة كحلي قطيفة، لون غامق وشكل مرتب.',i:'img/p7.jpg'},
 {n:'فوتيه وترابيزة',c:'صالون',s:'قطعة واحدة',d:'فوتيه مريح مع ترابيزة صغيرة، يكمل ركنة.',i:'img/p8.jpg'},
 {n:'صالون واسع',c:'صالون',s:'٣ + ٢ + ٢',d:'تشكيلة كبيرة للأوض الواسعة والصالات.',i:'img/p9.jpg'},
 {n:'صالون وردي وخشب',c:'صالون',s:'ركنة زاوية',d:'ركنة بلون وردي على حيطة خشب فاتح.',i:'img/p10.jpg'},
 {n:'صالون مفتوح',c:'صالون',s:'٣ + ٢',d:'تشكيلة رمادي فاتح على أرضية خشب.',i:'img/p12.jpg'},
 {n:'ركنة معروضة',c:'صالون',s:'زاوية',d:'ركنة معروضة في المعرض، بتتشاف على الطبيعة.',i:'img/p14.jpg'},
 {n:'صالون معروض',c:'صالون',s:'٣ + ٢',d:'تشكيلة معروضة دلوقتي في المعرض.',i:'img/p17.jpg'},
 {n:'سفرة خشب ٦ كراسي',c:'سفرة',s:'١٦٠ سم',d:'طاولة خشب غامق و٦ كراسي، للعزايم والمناسبات.',i:'img/p11.jpg'},
 {n:'طقم كافيه',c:'سفرة',s:'طاولة + ٢',d:'طقم صغير لركنة القهوة أو البلكونة.',i:'img/p15.jpg'},
 {n:'سفرة على حيطة خضرا',c:'سفرة',s:'١٤٠ سم',d:'طاولة وكراسي خشب فاتح مع نباتات.',i:'img/p18.jpg'},
 {n:'سفرة بيضاء',c:'سفرة',s:'١٢٠ سم',d:'طاولة بيضاء وكراسي، شكل هادي للمطبخ المفتوح.',i:'img/p23.jpg'},
 {n:'سفرة ٤ كراسي',c:'سفرة',s:'١٤٠ سم',d:'طاولة و٤ كراسي بلون فاتح، مع نجفة.',i:'img/p25.jpg'},
 {n:'غرفة نوم كاملة',c:'غرفة نوم',s:'١٨٠ سم',d:'سرير ودولاب وكومودينو بنفس التشطيب.',i:'img/p13.jpg'},
 {n:'سرير خشب',c:'غرفة نوم',s:'١٦٠ سم',d:'سرير خشب بظهر عالي وشبكة تحت المرتبة.',i:'img/p16.jpg'},
 {n:'سرير مودرن',c:'غرفة نوم',s:'١٨٠ سم',d:'سرير بسيط بظهر داكن، ينفع أوضة واسعة.',i:'img/p19.jpg'},
 {n:'كومودينو وأباجورة',c:'غرفة نوم',s:'٥٠ × ٤٠',d:'كومودينو خشب مع أباجورة، يكمل غرفة النوم.',i:'img/p24.jpg'},
 {n:'دولاب سحاب',c:'تخزين',s:'٢٤٠ × ٦٠',d:'دولاب أبواب سحاب خشب، بيوفر مساحة في الأوضة.',i:'img/p20.jpg'},
 {n:'دولاب وتسريحة',c:'تخزين',s:'٢٢٠ × ٦٠',d:'دولاب مع تسريحة ومراية على نفس التشطيب.',i:'img/p21.jpg'},
 {n:'بنش ووحدة حيطة',c:'تخزين',s:'١٢٠ سم',d:'بنش خشب مع وحدة أرفف على الحيطة.',i:'img/p22.jpg'}
];

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const grid=$('#grid'), cartBody=$('#cartBody'), toastEl=$('#toast');
let cart=[], cat='الكل';

const root=document.documentElement;
const saved=localStorage.getItem('er-theme');
if(saved) root.dataset.theme=saved;
$('#themeBtn').addEventListener('click',()=>{
  const t=root.dataset.theme==='dark'?'light':'dark';
  root.dataset.theme=t; localStorage.setItem('er-theme',t);
});

let tT;
function toast(m){toastEl.textContent=m;toastEl.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>toastEl.classList.remove('on'),2200)}

function render(){
  grid.innerHTML=P.filter(p=>cat==='الكل'||p.c===cat).map(p=>`
    <article class="pc rv">
      <div class="pc__img"><img src="${p.i}" alt="${p.n}" loading="lazy" decoding="async"><span>${p.c}</span></div>
      <div class="pc__b">
        <h3>${p.n}</h3>
        <small>${p.d}<br>المقاس: ${p.s}</small>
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
$$('.coll[data-cat]').forEach(a=>a.addEventListener('click',()=>{
  const b=$$('#filters button').find(x=>x.dataset.cat===a.dataset.cat); if(b)b.click();
}));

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
  const txt='طلب من الروماني للأثاث:\n'+cart.map(c=>'• '+c.n+' ('+c.d+')'+(c.q>1?' × '+c.q:'')).join('\n')+'\n\nالسعر والمقاس يتأكدوا معاكم.';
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

/* room builder */
const rSofa=$('#rSofa'), rTable=$('#rTable'), rChair=$('#rChair'), rNote=$('#rNote');
function rsum(){
  const parts=[rSofa.value,rTable.value];
  if(rChair.value!=='مش محتاج')parts.push(rChair.value);
  if(rNote.value)parts.push(rNote.value);
  const t=parts.join(' · ');
  $('#rSum').textContent=t; return t;
}
[rSofa,rTable,rChair].forEach(s=>s.addEventListener('change',rsum));
rNote.addEventListener('input',rsum);
$('#rAdd').addEventListener('click',()=>{
  cart.push({n:'صالون كامل',d:rsum(),i:'img/p1.jpg',q:1});
  draw(); toast('الصالون اتضاف للسلة');
});

draw(); render();
