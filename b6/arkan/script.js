const WA='201000031208';
const P=[
 {n:'كنبة ثلاثية قماش',d:'قماش كتان، أرجل خشب، مقاس ٢٢٠ سم.',c:'صالون',img:'l2',w:1},
 {n:'كنبة ركنة جلد',d:'جلد صناعي، ٧ مقاعد، تشطيب بني.',c:'صالون',img:'l1'},
 {n:'طقم صالون كامل',d:'كنبة + كرسيين + طاولة.',c:'صالون',img:'hero',w:1},
 {n:'طاولة سفرة ١٨٠',d:'خشب زان، ٦ كراسي منجّدة.',c:'سفرة',img:'l3'},
 {n:'طاولة سفرة مستديرة',d:'قطر ١٢٠ سم، ٤ كراسي.',c:'سفرة',img:'l4'},
 {n:'دولاب ٦ ضلفة',d:'مقاس ٢٤٠×٢٢٠، مرايا على الضلفة.',c:'نوم',img:'d1'},
 {n:'كومودينو خشب',d:'درجين، تشطيب طبيعي.',c:'نوم',img:'d2'},
 {n:'كرسي جانبي',d:'كرسي خشب وظهر قماش.',c:'صالون',img:'d3'},
 {n:'وحدة تلفزيون',d:'طول ١٨٠ سم، تخزين مخفي.',c:'صالون',img:'l5'},
 {n:'سرير ١٨٠ وتخزين',d:'سرير بتخزين أسفل، وشيزلونج.',c:'نوم',img:'l6'},
];
const F=[['الكل','*'],['صالون','صالون'],['سفرة','سفرة'],['نوم','نوم']];

/* theme */
const root=document.documentElement;
const saved=localStorage.getItem('ak-theme');
if(saved) root.setAttribute('data-theme',saved);
document.getElementById('themeBtn').addEventListener('click',()=>{
  const n=root.getAttribute('data-theme')==='dark'?'light':'dark';
  root.setAttribute('data-theme',n);localStorage.setItem('ak-theme',n);
});

/* reveal observer (declared first, used by render) */
const io=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.1,rootMargin:'0px 0px -40px 0px'});

/* filters + magazine grid */
const fEl=document.getElementById('filters'), mEl=document.getElementById('mag');
fEl.innerHTML=F.map((f,i)=>`<button class="${i===0?'on':''}" data-f="${f[1]}">${f[0]}</button>`).join('');
function render(cat){
  const list=cat==='*'?P:P.filter(p=>p.c===cat);
  mEl.innerHTML=list.map(p=>`
    <article class="card${p.w?' card--wide':''} rv">
      <div class="card__img"><img src="img/${p.img}.jpg" alt="${p.n}" loading="lazy"></div>
      <div class="card__b">
        <h3>${p.n}</h3><p>${p.d}</p>
        <div class="card__f"><span>السعر على واتساب</span>
          <button class="addb" data-n="${p.n}" data-d="${p.c}">أضف</button></div>
      </div>
    </article>`).join('');
  mEl.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*50+'ms';io.observe(el)});
}
fEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-f]'); if(!b)return;
  fEl.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  render(b.dataset.f);
});

/* cart */
const K='ak-cart';
let cart=JSON.parse(localStorage.getItem(K)||'[]');
const cartN=document.getElementById('cartN'),drawer=document.getElementById('cart'),
      cartList=document.getElementById('cartList'),toast=document.getElementById('toast'),
      waSend=document.getElementById('waSend');
const save=()=>localStorage.setItem(K,JSON.stringify(cart));
function paint(){
  cartN.textContent=cart.reduce((t,c)=>t+(c.q||1),0);
  cartList.innerHTML=cart.length
    ? cart.map((c,i)=>`<li><div><b>${c.n}</b><small>${c.d}</small></div><span class="qty"><button data-m="${i}" aria-label="تقليل">−</button><b>${c.q||1}</b><button data-p="${i}" aria-label="زيادة">+</button></span><button data-x="${i}" aria-label="حذف">✕</button></li>`).join('')
    : '<li class="empty">السلة فاضية — اختار قطعة من المعروض.</li>';
  const msg=cart.length
    ? encodeURIComponent('السلام عليكم، عايز أستفسر عن:\n'+cart.map(c=>'• '+c.n+((c.q||1)>1?' × '+c.q:'')+' — '+c.d).join('\n'))
    : encodeURIComponent('السلام عليكم، عايز أسأل عن الأثاث');
  waSend.href='https://wa.me/'+WA+'?text='+msg;
}
let tt;
function ping(t){toast.textContent=t;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),1800)}
function add(item){
  const ex=cart.find(c=>c.n===item.n&&c.d===item.d);
  if(ex){ex.q=(ex.q||1)+1}else{cart.push(Object.assign({},item,{q:1}))}
  save();paint();
  cartN.animate([{transform:'scale(1)'},{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});
  ping('اتضاف للسلة: '+item.n);
}
mEl.addEventListener('click',e=>{
  const b=e.target.closest('.addb'); if(!b)return;
  add({n:b.dataset.n,d:'قسم '+b.dataset.d});
});
cartList.addEventListener('click',e=>{
  const p=e.target.closest('button[data-p]'), m=e.target.closest('button[data-m]');
  if(p){const c=cart[+p.dataset.p];if(c){c.q=(c.q||1)+1;save();paint()}return}
  if(m){const i=+m.dataset.m,c=cart[i];if(!c)return;
    if((c.q||1)>1){c.q--;save();paint()}else{cart.splice(i,1);save();paint()}return}
});
cartList.addEventListener('click',e=>{
  const b=e.target.closest('button[data-x]'); if(!b)return;
  cart.splice(+b.dataset.x,1);save();paint();
});
document.getElementById('cartBtn').addEventListener('click',()=>{drawer.classList.add('on');drawer.setAttribute('aria-hidden','false')});
const close=()=>{drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true')};
document.getElementById('closeCart').addEventListener('click',close);
drawer.addEventListener('click',e=>{if(e.target===drawer)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

/* space calculator */
document.getElementById('calc').addEventListener('click',()=>{
  const L=parseFloat(document.getElementById('len').value)||0;
  const W=parseFloat(document.getElementById('wid').value)||0;
  const area=Math.round(L*W*10)/10;
  const res=document.getElementById('res');
  if(!L||!W){res.textContent='اكتب الطول والعرض الأول.';return}
  let txt,item;
  if(area<12){txt=`أوضة <b>${area} م²</b>: كنبة مقعدين + كرسي + طاولة صغيرة. سيب ممر ٧٠ سم.`;item={n:'طقم أوضة صغيرة',d:`مساحة ${area} م² · كنبة مقعدين + كرسي`}}
  else if(area<22){txt=`أوضة <b>${area} م²</b>: كنبة ٣ مقاعد + كرسيين + طاولة وسط.`;item={n:'طقم أوضة متوسطة',d:`مساحة ${area} م² · كنبة ٣ + كرسيين`}}
  else{txt=`أوضة <b>${area} م²</b>: ركنة ٧ مقاعد أو كنبة ٣ + كرسيين + طاولة كبيرة.`;item={n:'طقم أوضة كبيرة',d:`مساحة ${area} م² · ركنة ٧ مقاعد`}}
  res.innerHTML=txt;
  add(item);
});

/* quote carousel */
const Q=[
 ['«القعدة عندهم مريحة، والراجل شرح لي الفرق بين الخشب والـMDF من غير ما يبيعني حاجة.»','محمد — المنصورة'],
 ['«استلمت الدولاب على المقاس بالظبط، والتركيب كان في نفس اليوم.»','سارة — طلخا'],
 ['«اخترنا الصالون من اللوك بوك على النت، ولما روحنا لقيناه زي الصور.»','أحمد — ميت غمر'],
];
let qi=0;
const qbox=document.getElementById('qbox'),qtxt=document.getElementById('qtxt'),
      qwho=document.getElementById('qwho'),qidx=document.getElementById('qidx');
function showQ(i){
  qi=(i+Q.length)%Q.length;
  qbox.style.opacity=0;
  setTimeout(()=>{qtxt.textContent=Q[qi][0];qwho.textContent=Q[qi][1];
    qidx.textContent=(qi+1)+' / '+Q.length;qbox.style.opacity=1},200);
}
document.getElementById('qnext').addEventListener('click',()=>showQ(qi+1));
document.getElementById('qprev').addEventListener('click',()=>showQ(qi-1));
setInterval(()=>showQ(qi+1),9000);

paint();
render('*');
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*50+'ms';io.observe(el)});
