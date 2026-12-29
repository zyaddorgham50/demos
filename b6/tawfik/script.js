const WA='201128894929';
const ITEMS=[
 {n:'تيشيرت قطن أبيض',d:'قطن ١٠٠٪، مقاسات S–XXL.',img:'i1',t:'رجالي'},
 {n:'قميص مطوي كلاسيك',d:'قميص بأكمام طويلة، ألوان متعددة.',img:'i2',t:'رجالي'},
 {n:'قميص كلاسيك معلّق',d:'قماش خفيف للصيف، مقاسات M–XL.',img:'i3',t:'رجالي'},
 {n:'جاكيت خفيف',d:'مناسب للصبح والمسا، مقاسات S–L.',img:'i4',t:'رجالي'},
 {n:'طقم رجالي كامل',d:'قميص وبنطلون بنفس القماش.',img:'i5',t:'رجالي'},
 {n:'بيجامة قطن',d:'طقم بيت قطن، مقاسات من ٢ لـ ١٤ سنة.',img:'i6',t:'أطفال'},
 {n:'تفصيل قميص على المقاس',d:'تختار القماش والمقاس، ٣ أيام عمل.',img:'i7',t:'تفصيل'},
 {n:'تفصيل فستان/جيبة',d:'حريمي على المقاس، قماش من عندك أو من عندنا.',img:'i8',t:'تفصيل'},
];

/* theme */
const root=document.documentElement;
const saved=localStorage.getItem('tw-theme');
if(saved) root.setAttribute('data-theme',saved);
document.getElementById('themeBtn').addEventListener('click',()=>{
  const next=root.getAttribute('data-theme')==='dark'?'light':'dark';
  root.setAttribute('data-theme',next); localStorage.setItem('tw-theme',next);
});

/* list */
const listEl=document.getElementById('list');
listEl.innerHTML=ITEMS.map((it,i)=>`
 <li class="item rv">
   <div class="item__img"><img src="img/${it.img}.jpg" alt="${it.n}" loading="lazy"></div>
   <div><h3>${it.n}</h3><p>${it.d}</p><span class="tag">${it.t}</span></div>
   <button data-i="${i}">أضف</button>
 </li>`).join('');

/* cart */
const CART_KEY='tw-cart';
let cart=JSON.parse(localStorage.getItem(CART_KEY)||'[]');
const cartN=document.getElementById('cartN'), drawer=document.getElementById('cart'),
      cartList=document.getElementById('cartList'), toast=document.getElementById('toast'),
      waSend=document.getElementById('waSend');

function save(){localStorage.setItem(CART_KEY,JSON.stringify(cart))}
function paint(){
  cartN.textContent=cart.reduce((t,c)=>t+(c.q||1),0);
  if(!cart.length){cartList.innerHTML='<li class="empty">السلة فاضية — اختار من الجاهز أو ابعت طلب تفصيل.</li>'}
  else{
    cartList.innerHTML=cart.map((c,i)=>`<li><div><b>${c.n}</b><small>${c.d}</small></div><span class="qty"><button data-m="${i}" aria-label="تقليل">−</button><b>${c.q||1}</b><button data-p="${i}" aria-label="زيادة">+</button></span><button data-x="${i}" aria-label="حذف">✕</button></li>`).join('');
  }
  const msg=cart.length?encodeURIComponent('السلام عليكم، عايز أطلب:\n'+cart.map(c=>'• '+c.n+((c.q||1)>1?' × '+c.q:'')+' — '+c.d).join('\n')):encodeURIComponent('السلام عليكم، عايز أسأل عن الملابس');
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
listEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-i]'); if(!b)return;
  const it=ITEMS[+b.dataset.i]; add({n:it.n,d:it.t+' · '+it.d});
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
document.getElementById('closeCart').addEventListener('click',()=>{drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true')});
drawer.addEventListener('click',e=>{if(e.target===drawer){drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true')}});

/* fit form */
document.getElementById('fitAdd').addEventListener('click',()=>{
  const h=document.getElementById('h').value.trim(), w=document.getElementById('w').value.trim(),
        sz=document.getElementById('sz').value, pc=document.getElementById('pc').value;
  add({n:'طلب تفصيل: '+pc, d:`مقاس ${sz}${h?' · طول '+h+' سم':''}${w?' · وزن '+w+' كجم':''}`});
});

paint();

/* reveal */
const io=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.12,rootMargin:'0px 0px -40px 0px'});
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*60+'ms';io.observe(el)});
