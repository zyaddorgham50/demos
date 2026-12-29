const WA='201066669850';
const MENU={
 'ساخن':[
  {n:'إسبريسو',d:'شوت مزدوج من تحميصة البيت',img:'c1'},
  {n:'لاتيه',d:'إسبريسو وحليب مبخّر ١:٣',img:'c2'},
  {n:'كابتشينو',d:'رغوة أكتر وحليب أقل',img:'c3'},
  {n:'فلات وايت',d:'حليب أقل ورغوة ناعمة',img:'c10'},
  {n:'V60',d:'تحميصة فاتحة، نوتات فواكه',img:'c5'},
  {n:'شاي أخضر',d:'بالنعناع أو سادة',img:'c4'},
 ],
 'بارد':[
  {n:'آيس لاتيه',d:'إسبريسو على تلج وحليب بارد',img:'c4'},
  {n:'كولد برو',d:'تنقيط ١٨ ساعة',img:'c5'},
  {n:'آيس سبانيش لاتيه',d:'حليب مكثف وإسبريسو',img:'c6'},
  {n:'فرابيه قهوة',d:'مخفوق مع كريمة',img:'c7'},
  {n:'موهيتو كلاسيك',d:'نعناع وليمون وصودا',img:'c9'},
  {n:'موهيتو فراولة',d:'فراولة ونعناع',img:'c11'},
 ],
 'حلو':[
  {n:'تشيز كيك',d:'قطعة، بيتعمل في المطبخ',img:'e1'},
  {n:'براوني',d:'شوكولاتة غامقة',img:'e2'},
  {n:'كرواسون',d:'زبدة، بيتخبز الصبح',img:'g2'},
  {n:'بان كيك',d:'ثلاث قطع مع عسل',img:'f3'},
 ],
 'فطار':[
  {n:'بان كيك الفطار',d:'عسل وزبدة',img:'f3'},
  {n:'أومليت جبنة',d:'بيض وطماطم وجبنة',img:'e1'},
  {n:'توست أفوكادو',d:'خبز محمص وأفوكادو',img:'e2'},
  {n:'شكشوكة',d:'طماطم وفلفل وبيض',img:'g5'},
 ],
};
const LIGHT=[
 ['شاي بالنعناع','كوباية كبيرة'],
 ['شاي سادة',''],
 ['ينسون',''],
 ['عصير برتقال','طازة'],
];
const CATS=Object.keys(MENU);

/* theme (default dark) */
const root=document.documentElement;
const saved=localStorage.getItem('pl-theme');
if(saved) root.setAttribute('data-theme',saved);
document.getElementById('themeBtn').addEventListener('click',()=>{
  const n=root.getAttribute('data-theme')==='dark'?'light':'dark';
  root.setAttribute('data-theme',n);localStorage.setItem('pl-theme',n);
});

const io=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.1,rootMargin:'0px 0px -40px 0px'});

/* cart */
const K='pl-cart';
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
    : '<li class="empty">السلة فاضية — اختار من القائمة أو ظبط قهوتك.</li>';
  const msg=cart.length
    ? encodeURIComponent('طلب من Platinum café:\n'+cart.map(c=>'• '+c.n+((c.q||1)>1?' × '+c.q:'')+(c.d?' — '+c.d:'')).join('\n')+'\n\nالسعر والوقت يتأكدوا معاكم.')
    : encodeURIComponent('السلام عليكم، عايز أسأل عن القائمة.');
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
document.body.addEventListener('click',e=>{
  const b=e.target.closest('.addbtn'); if(!b)return;
  add({n:b.dataset.n,d:b.dataset.c});
});

/* menu */
const tabsEl=document.getElementById('tabs'),mgridEl=document.getElementById('mgrid'),mlistEl=document.getElementById('mlist');
tabsEl.innerHTML=CATS.map((c,i)=>`<button class="${i===0?'on':''}" data-c="${c}">${c}</button>`).join('');
function renderMenu(cat){
  const items=MENU[cat];
  mgridEl.innerHTML=items.map(it=>`
    <article class="mcard">
      <img src="img/${it.img}.jpg" alt="${it.n}" loading="lazy" decoding="async">
      <div class="mcard__b"><h3>${it.n}</h3><p>${it.d}</p>
        <div class="mcard__f"><span>السعر على واتساب</span><button class="addbtn" data-n="${it.n}" data-c="${cat}">أضف</button></div>
      </div>
    </article>`).join('');
  mlistEl.innerHTML=LIGHT.map(([n,d])=>`
    <div class="mrow"><div class="mrow__t"><b>${n}</b><small>${d}</small></div>
      <span class="dots"></span><span class="pr">على واتساب</span>
      <button data-n="${n}" data-c="مشروبات">أضف</button></div>`).join('');
  mlistEl.querySelectorAll('button[data-n]').forEach(b=>b.addEventListener('click',()=>add({n:b.dataset.n,d:b.dataset.c})));
}
tabsEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-c]'); if(!b)return;
  tabsEl.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  renderMenu(b.dataset.c);
});
renderMenu(CATS[0]);

/* builder */
const state={size:'وسط ٣٥٠ مل',milk:'حليب كامل',sugar:'سكر عادي',extras:[]};
function bindOpts(id,key,multi){
  const el=document.getElementById(id);
  el.addEventListener('click',e=>{
    const b=e.target.closest('button[data-v]'); if(!b)return;
    if(multi){
      b.classList.toggle('on');
      state.extras=[...el.querySelectorAll('button.on')].map(x=>x.dataset.v);
    }else{
      el.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
      state[key]=b.dataset.v;
    }
    sum();
  });
}
bindOpts('sizeOpts','size');bindOpts('milkOpts','milk');bindOpts('sugarOpts','sugar');bindOpts('extraOpts','extras',true);
const sumEl=document.getElementById('sum');
function sum(){
  const t=document.getElementById('bType').value;
  sumEl.textContent=[t,state.size,state.milk,state.sugar,...state.extras].join(' · ');
}
document.getElementById('bType').addEventListener('change',sum);
document.getElementById('buildAdd').addEventListener('click',()=>{
  const t=document.getElementById('bType').value;
  add({n:t+' (على مزاجك)',d:[state.size,state.milk,state.sugar,...state.extras].join(' · ')});
});
sum();

paint();
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*55+'ms';io.observe(el)});
