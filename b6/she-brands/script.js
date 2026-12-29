const WA='201288822251';
const P=[
 {n:'فستان مشجر',d:'قماش خفيف · S–L',c:'فساتين',s:['S','M','L'],img:'p1',isNew:true},
 {n:'جاكيت أوت لت',d:'قطن مبطن · M–XL',c:'جاكيتات',s:['M','L','XL'],img:'p2'},
 {n:'قميص أبيض',d:'قطن ١٠٠٪ · S–XL',c:'قمصان',s:['S','M','L','XL'],img:'p3'},
 {n:'طقم كاجوال',d:'قطعتين · S–L',c:'أطقم',s:['S','M','L'],img:'p4',isNew:true},
 {n:'بنطلون واسع',d:'كتّان · S–XL',c:'بنطلونات',s:['S','M','L','XL'],img:'p5'},
 {n:'بلوزة ساتان',d:'أكمام طويلة · S–XL',c:'بلوزات',s:['S','M','L','XL'],img:'p6',isNew:true},
 {n:'كارديجان تريكو',d:'خفيف · M–XXL',c:'جاكيتات',s:['M','L','XL','XXL'],img:'p7'},
 {n:'معطف صوف',d:'شتوي · M–XL',c:'جاكيتات',s:['M','L','XL'],img:'p8'},
 {n:'جيبة ميدي',d:'بليسيه · S–L',c:'جيبات',s:['S','M','L'],img:'p9'},
 {n:'توب ضيق',d:'استرتش · S–XL',c:'بلوزات',s:['S','M','L','XL'],img:'p10',isNew:true},
 {n:'جينز مستقيم',d:'دنيم · S–XXL',c:'بنطلونات',s:['S','M','L','XL','XXL'],img:'p11'},
 {n:'فستان أسود',d:'سواريه بسيط · S–L',c:'فساتين',s:['S','M','L'],img:'p12'},
 {n:'فستان روز',d:'مناسبات · S–M',c:'فساتين',s:['S','M'],img:'p13'},
 {n:'جاكيت جلد',d:'صناعي · M–L',c:'جاكيتات',s:['M','L'],img:'p14'},
 {n:'بلوزة كلاسيك',d:'قطن · S–XL',c:'بلوزات',s:['S','M','L','XL'],img:'p15'},
 {n:'طقم رياضي',d:'قطعتين · S–XL',c:'أطقم',s:['S','M','L','XL'],img:'p16'},
 {n:'معطف طويل',d:'صوف مخلوط · M–XL',c:'جاكيتات',s:['M','L','XL'],img:'p17'},
 {n:'جيبة جينز',d:'دنيم · S–XL',c:'جيبات',s:['S','M','L','XL'],img:'p18'},
];
const CATS=['الكل',...new Set(P.map(p=>p.c))];
const SIZES=['الكل','S','M','L','XL','XXL'];

/* theme */
const root=document.documentElement;
const saved=localStorage.getItem('sb-theme');
if(saved) root.setAttribute('data-theme',saved);
document.getElementById('themeBtn').addEventListener('click',()=>{
  const n=root.getAttribute('data-theme')==='dark'?'light':'dark';
  root.setAttribute('data-theme',n);localStorage.setItem('sb-theme',n);
});
const io=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.1,rootMargin:'0px 0px -40px 0px'});

/* cart */
const K='sb-cart';
let cart=JSON.parse(localStorage.getItem(K)||'[]');
const cartN=document.getElementById('cartN'),drawer=document.getElementById('cart'),
      cartList=document.getElementById('cartList'),toast=document.getElementById('toast'),
      waSend=document.getElementById('waSend');
const save=()=>localStorage.setItem(K,JSON.stringify(cart));
const total=()=>cart.reduce((t,c)=>t+(c.q||1),0);
function paint(){
  cartN.textContent=total();
  cartList.innerHTML=cart.length
    ? cart.map((c,i)=>`<li><div><b>${c.n}</b><small>${c.d}</small></div>
        <span class="qty"><button data-m="${i}" aria-label="تقليل">−</button><b>${c.q||1}</b><button data-p="${i}" aria-label="زيادة">+</button></span>
        <button class="del" data-x="${i}" aria-label="حذف">✕</button></li>`).join('')
    : '<li class="empty">السلة فاضية — اختاري من الكتالوج.</li>';
  const msg=cart.length
    ? encodeURIComponent('طلب من She Brands Outlet:\n'+cart.map(c=>'• '+c.n+((c.q||1)>1?' × '+c.q:'')+' — '+c.d).join('\n')+'\n\nالسعر والمقاس يتأكدوا معاكم.')
    : encodeURIComponent('السلام عليكم، عايزة أسأل عن المتاح.');
  waSend.href='https://wa.me/'+WA+'?text='+msg;
}
let tt;
function ping(t){toast.textContent=t;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),1900)}
function add(item){
  const ex=cart.find(c=>c.n===item.n&&c.d===item.d);
  if(ex){ex.q=(ex.q||1)+1}else{cart.push(Object.assign({},item,{q:1}))}
  save();paint();
  cartN.animate([{transform:'scale(1)'},{transform:'scale(1.5)'},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});
  ping('اتضاف للسلة: '+item.n);
}
cartList.addEventListener('click',e=>{
  const p=e.target.closest('button[data-p]'),m=e.target.closest('button[data-m]'),x=e.target.closest('button[data-x]');
  if(p){const c=cart[+p.dataset.p];if(c){c.q=(c.q||1)+1;save();paint()}return}
  if(m){const i=+m.dataset.m,c=cart[i];if(!c)return;
    if((c.q||1)>1){c.q--;save();paint()}else{cart.splice(i,1);save();paint()}return}
  if(x){cart.splice(+x.dataset.x,1);save();paint()}
});
document.getElementById('cartBtn').addEventListener('click',()=>{drawer.classList.add('on');drawer.setAttribute('aria-hidden','false')});
const close=()=>{drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true')};
document.getElementById('closeCart').addEventListener('click',close);
drawer.addEventListener('click',e=>{if(e.target===drawer)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

/* new rail */
const newRail=document.getElementById('newRail');
newRail.innerHTML=P.filter(p=>p.isNew).map(p=>`
  <article class="ncard">
    <img src="img/${p.img}.jpg" alt="${p.n}" loading="lazy" decoding="async">
    <div class="ncard__b"><h3>${p.n}</h3><small>${p.d}</small>
      <div class="ncard__f"><span>السعر على واتساب</span><button data-n="${p.n}" data-d="${p.d}">أضيفي</button></div>
    </div>
  </article>`).join('');
newRail.addEventListener('click',e=>{
  const b=e.target.closest('button[data-n]'); if(!b)return;
  add({n:b.dataset.n,d:b.dataset.d});
});

/* catalog filters */
let cat='الكل', size='الكل';
const catF=document.getElementById('catFilters'), sizeF=document.getElementById('sizeFilters'),
      gridEl=document.getElementById('grid');
catF.innerHTML=CATS.map((c,i)=>`<button class="${i===0?'on':''}" data-c="${c}">${c}</button>`).join('');
sizeF.innerHTML=SIZES.map((s,i)=>`<button class="${i===0?'on':''}" data-s="${s}">${s}</button>`).join('');
function renderGrid(){
  const list=P.filter(p=>(cat==='الكل'||p.c===cat)&&(size==='الكل'||p.s.includes(size)));
  gridEl.innerHTML=list.length?list.map(p=>`
    <article class="pcard">
      <div class="pcard__img"><img src="img/${p.img}.jpg" alt="${p.n}" loading="lazy" decoding="async"><span>${p.c}</span></div>
      <div class="pcard__b"><h3>${p.n}</h3><small>${p.d}</small>
        <div class="pcard__f"><span>السعر على واتساب</span><button data-n="${p.n}" data-d="${p.c} · ${p.d}">أضيفي</button></div>
      </div>
    </article>`).join('')
    : '<p class="fine">مفيش قطع بالمقاس ده في القسم ده دلوقتي — جرّبي قسم تاني أو اسألينا على واتساب.</p>';
}
catF.addEventListener('click',e=>{
  const b=e.target.closest('button[data-c]'); if(!b)return;
  cat=b.dataset.c; catF.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); renderGrid();
});
sizeF.addEventListener('click',e=>{
  const b=e.target.closest('button[data-s]'); if(!b)return;
  size=b.dataset.s; sizeF.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); renderGrid();
});
gridEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-n]'); if(!b)return;
  add({n:b.dataset.n,d:b.dataset.d});
});
renderGrid();

/* look builder */
const tops=P.filter(p=>p.c==='بلوزات'||p.c==='قمصان');
const bottoms=P.filter(p=>p.c==='بنطلونات'||p.c==='جيبات');
const outers=P.filter(p=>p.c==='جاكيتات');
function fill(id,arr){
  const el=document.getElementById(id);
  el.innerHTML=arr.map(p=>`<option value="${p.n} — ${p.d}">${p.n} (${p.d})</option>`).join('');
}
fill('lTop',tops);fill('lBottom',bottoms);fill('lOuter',outers);
const lSum=document.getElementById('lSum');
function lookSum(){
  const a=document.getElementById('lTop').value,b=document.getElementById('lBottom').value,c=document.getElementById('lOuter').value;
  lSum.textContent='اللوك: '+a.split(' — ')[0]+' + '+b.split(' — ')[0]+' + '+c.split(' — ')[0];
}
['lTop','lBottom','lOuter'].forEach(id=>document.getElementById(id).addEventListener('change',lookSum));
lookSum();
document.getElementById('lookAdd').addEventListener('click',()=>{
  const a=document.getElementById('lTop').value,b=document.getElementById('lBottom').value,c=document.getElementById('lOuter').value;
  add({n:'لوك كامل',d:a.split(' — ')[0]+' + '+b.split(' — ')[0]+' + '+c.split(' — ')[0]});
});

paint();
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*55+'ms';io.observe(el)});
