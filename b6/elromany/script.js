const WA='201008292684';
const P=[
 {n:'صالون ركنة جلد',d:'ركنة ٧ مقاعد جلد طبيعي، خشب زان.',c:'صالون',img:'p1'},
 {n:'صالون أنتيك كلاسيك',d:'طقم أنتيك ٨ مقاعد بتشطيب دهبي.',c:'صالون',img:'p3'},
 {n:'مجلس عربي مودرن',d:'مجلس أرضي بمقاسات الأوضة.',c:'صالون',img:'p4'},
 {n:'سفرة خشب ٨ كراسي',d:'طاولة زان ١٨٠ سم مع ٨ كراسي منجّدة.',c:'سفرة',img:'p7'},
 {n:'سفرة كلاسيك ٦ كراسي',d:'طاولة مستديرة بتشطيب بني.',c:'سفرة',img:'p9'},
 {n:'غرفة نوم كاملة',d:'دولاب ٦ ضلفة وتسريحة وكومودينو.',c:'نوم',img:'p5'},
 {n:'غرفة نوم مودرن',d:'سرير ١٨٠ ودولاب منزلق.',c:'نوم',img:'p6'},
 {n:'دولاب تفصيل على الحايط',d:'دولاب من الأرض للسقف بمقاس الأوضة.',c:'نوم',img:'p10'},
 {n:'أوضة أطفال كاملة',d:'سرير ودولاب ومكتب بمقاس الغرفة.',c:'أطفال',img:'p2'},
];
const CHIPS=[['الكل','*'],['صالون','صالون'],['سفرة','سفرة'],['غرف نوم','نوم'],['أطفال','أطفال']];

/* theme */
const root=document.documentElement;
const saved=localStorage.getItem('rm-theme');
if(saved) root.setAttribute('data-theme',saved);
document.getElementById('themeBtn').addEventListener('click',()=>{
  const n=root.getAttribute('data-theme')==='dark'?'light':'dark';
  root.setAttribute('data-theme',n);localStorage.setItem('rm-theme',n);
});

/* chips + grid */
const chipsEl=document.getElementById('chips'), gridEl=document.getElementById('grid');
chipsEl.innerHTML=CHIPS.map((c,i)=>`<button class="chip${i===0?' on':''}" data-c="${c[1]}">${c[0]}</button>`).join('');
function render(cat){
  const list=cat==='*'?P:P.filter(p=>p.c===cat);
  gridEl.innerHTML=list.map(p=>`
    <article class="pc rv">
      <div class="pc__img"><img src="img/${p.img}.jpg" alt="${p.n}" loading="lazy"></div>
      <div class="pc__body">
        <h3>${p.n}</h3><p>${p.d}</p>
        <div class="pc__row"><span class="pc__price">السعر على واتساب</span>
        <button class="add" data-n="${p.n}" data-d="${p.c}" aria-label="أضف ${p.n}">+</button></div>
      </div>
    </article>`).join('');
  gridEl.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*50+'ms';io.observe(el)});
}
chipsEl.addEventListener('click',e=>{
  const b=e.target.closest('.chip'); if(!b)return;
  chipsEl.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===b));
  render(b.dataset.c);
});

/* cart */
const K='rm-cart';
let cart=JSON.parse(localStorage.getItem(K)||'[]');
const cartN=document.getElementById('cartN'),drawer=document.getElementById('cart'),
      cartList=document.getElementById('cartList'),toast=document.getElementById('toast'),
      waSend=document.getElementById('waSend');
const save=()=>localStorage.setItem(K,JSON.stringify(cart));
function paint(){
  cartN.textContent=cart.reduce((t,c)=>t+(c.q||1),0);
  cartList.innerHTML=cart.length
    ? cart.map((c,i)=>`<li><div><b>${c.n}</b><small>${c.d}</small></div><span class="qty"><button data-m="${i}" aria-label="تقليل">−</button><b>${c.q||1}</b><button data-p="${i}" aria-label="زيادة">+</button></span><button data-x="${i}" aria-label="حذف">✕</button></li>`).join('')
    : '<li class="empty">السلة فاضية — اختار قطعة أو جهّز باقة.</li>';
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
  cartN.animate([{transform:'scale(1)'},{transform:'scale(1.55)'},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});
  ping('اتضاف للسلة: '+item.n);
}
gridEl.addEventListener('click',e=>{
  const b=e.target.closest('.add'); if(!b)return;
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

/* bundle */
document.getElementById('bundleAdd').addEventListener('click',()=>{
  const t=document.getElementById('roomType').value,
        s=document.getElementById('roomSize').value.split(' ')[0],
        m=document.getElementById('roomMat').value;
  add({n:'باقة '+t,d:`أوضة ${s} · ${m}`});
});

paint();
render('*');

/* reveal */
const io=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.1,rootMargin:'0px 0px -40px 0px'});
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*50+'ms';io.observe(el)});
