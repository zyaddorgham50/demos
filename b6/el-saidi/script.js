const WA='201002128645';
const DISHES=[
 {n:'طاجن لحمة بالبصل',d:'لحمة بلدي على نار هادية مع بصل وبهارات البيت.',t:'طبق أساسي',img:'d1'},
 {n:'فراخ مشوية في الفرن',d:'فرخة كاملة متبّلة وبتتشوى في الفرن.',t:'طبق أساسي',img:'d2'},
 {n:'رز بالشعرية',d:'رز مصري بالشعرية، بيتعمل على دفعات.',t:'رز',img:'d3'},
 {n:'ملوخية بلدي',d:'ملوخية مقطعة وبتتقلّب على النار.',t:'طبق أساسي',img:'d4'},
 {n:'مسقعة باذنجان',d:'باذنجان وصلصة طماطم وفلفل.',t:'طبق جانبي',img:'d5'},
 {n:'محشي ورق عنب',d:'ورق عنب ملفوف بالإيد، كمية يومية محدودة.',t:'طبق أساسي',img:'d6'},
 {n:'كفتة في الصينية',d:'كفتة لحمة مع صلصة وبطاطس.',t:'طبق أساسي',img:'d7'},
 {n:'سلطات البيت',d:'طماطم وخيار وجرجير وطحينة.',t:'سلطة',img:'d8'},
 {n:'طاجن فراخ بالكريمة',d:'فراخ بكريمة ومشروم في طاجن فخار.',t:'طبق أساسي',img:'d9'},
 {n:'طبق العزومة الكبير',d:'رز وطبق أساسي وسلطات في صينية واحدة.',t:'عزومة',img:'d10'},
 {n:'أرز بلبن',d:'حلو النهاردة، بيتعمل بنفس اللبن الطازة.',t:'حلو',img:'d11'},
 {n:'شاي مغربي',d:'شاي بالنعناع في كوباية كبيرة.',t:'مشروب',img:'d12'},
];

/* theme */
const root=document.documentElement;
const saved=localStorage.getItem('sd-theme');
if(saved) root.setAttribute('data-theme',saved);
document.getElementById('themeBtn').addEventListener('click',()=>{
  const n=root.getAttribute('data-theme')==='dark'?'light':'dark';
  root.setAttribute('data-theme',n);localStorage.setItem('sd-theme',n);
});

/* reveal */
const io=new IntersectionObserver(es=>{
  es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
},{threshold:.1,rootMargin:'0px 0px -40px 0px'});

/* rail */
const rail=document.getElementById('rail');
rail.innerHTML=DISHES.map((d,i)=>`
  <article class="dish rv">
    <div class="dish__img"><img src="img/${d.img}.jpg" alt="${d.n}" loading="lazy" decoding="async"><span>صورة توضيحية</span></div>
    <div class="dish__b">
      <h3>${d.n}</h3><p>${d.d}</p>
      <div class="dish__f"><span>السعر على واتساب</span><button class="addbtn" data-i="${i}">أضف</button></div>
    </div>
  </article>`).join('');

const step=()=>Math.max(240,Math.round(rail.querySelector('.dish').getBoundingClientRect().width+16));
document.getElementById('nextBtn').addEventListener('click',()=>rail.scrollBy({left:-step(),behavior:'smooth'}));
document.getElementById('prevBtn').addEventListener('click',()=>rail.scrollBy({left:step(),behavior:'smooth'}));

/* cart */
const K='sd-cart';
let cart=JSON.parse(localStorage.getItem(K)||'[]');
const cartN=document.getElementById('cartN'),drawer=document.getElementById('cart'),
      cartList=document.getElementById('cartList'),toast=document.getElementById('toast'),
      waSend=document.getElementById('waSend');
const save=()=>localStorage.setItem(K,JSON.stringify(cart));
function total(){return cart.reduce((t,c)=>t+(c.q||1),0)}
function paint(){
  cartN.textContent=total();
  cartList.innerHTML=cart.length
    ? cart.map((c,i)=>`<li><div><b>${c.n}</b><small>${c.d}</small></div>
        <span class="qty"><button data-m="${i}" aria-label="تقليل">−</button><b>${c.q||1}</b><button data-p="${i}" aria-label="زيادة">+</button></span>
        <button class="del" data-x="${i}" aria-label="حذف">✕</button></li>`).join('')
    : '<li class="empty">السلة فاضية — اختار من أطباق النهاردة.</li>';
  const msg=cart.length
    ? encodeURIComponent('طلب من مطعم الصعيدي:\n'+cart.map(c=>'• '+c.n+((c.q||1)>1?' × '+c.q:'')).join('\n')+'\n\nالسعر والوقت يتأكدوا معاكم.')
    : encodeURIComponent('السلام عليكم، عايز أسأل عن أطباق النهاردة.');
  waSend.href='https://wa.me/'+WA+'?text='+msg;
}
let tt;
function ping(t){toast.textContent=t;toast.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>toast.classList.remove('on'),1900)}
function add(item){
  const ex=cart.find(c=>c.n===item.n&&c.d===item.d);
  if(ex){ex.q=(ex.q||1)+1}else{cart.push(Object.assign({},item,{q:1}))}
  save();paint();
  cartN.animate([{transform:'scale(1)'},{transform:'scale(1.55)'},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});
  ping('اتضاف للسلة: '+item.n);
}
rail.addEventListener('click',e=>{
  const b=e.target.closest('.addbtn'); if(!b)return;
  const d=DISHES[+b.dataset.i]; add({n:d.n,d:d.t});
});
cartList.addEventListener('click',e=>{
  const p=e.target.closest('button[data-p]'),m=e.target.closest('button[data-m]'),x=e.target.closest('button[data-x]');
  if(p){const c=cart[+p.dataset.p];if(c){c.q=(c.q||1)+1;save();paint()}return}
  if(m){const i=+m.dataset.m,c=cart[i];if(!c)return;
    if((c.q||1)>1){c.q--;save();paint()}else{cart.splice(i,1);save();paint()}return}
  if(x){cart.splice(+x.dataset.x,1);save();paint();return}
});
document.getElementById('cartBtn').addEventListener('click',()=>{drawer.classList.add('on');drawer.setAttribute('aria-hidden','false')});
const close=()=>{drawer.classList.remove('on');drawer.setAttribute('aria-hidden','true')};
document.getElementById('closeCart').addEventListener('click',close);
drawer.addEventListener('click',e=>{if(e.target===drawer)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});

/* om calculator */
let people=6;
const ar=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const pplEl=document.getElementById('people'),calcEl=document.getElementById('calc');
function calc(){
  const rice=Math.max(1,Math.round(people*0.25));
  const mains=Math.max(1,Math.ceil(people/3));
  const salads=people>=6?2:1;
  pplEl.textContent=ar(people);
  calcEl.textContent=`${ar(people)} أفراد: ${ar(rice)} كيلو رز · ${ar(mains)} ${mains>1?'أطباق':'طبق'} أساسي · ${ar(salads)} ${salads>1?'سلطات':'سلطة'}`;
  return {rice,mains,salads};
}
document.getElementById('plus').addEventListener('click',()=>{people=Math.min(20,people+1);calc()});
document.getElementById('minus').addEventListener('click',()=>{people=Math.max(2,people-1);calc()});
document.getElementById('omAdd').addEventListener('click',()=>{
  const base=document.getElementById('base').value, k=calc();
  add({n:'عزومة '+ar(people)+' أفراد',d:base+' · '+ar(k.rice)+' كيلو رز · '+ar(k.salads)+' سلطة'});
});


/* full menu */
const MENU={
 'أطباق أساسية':[
  ['طاجن لحمة بالبصل','لحمة بلدي على نار هادية','d1'],
  ['فراخ مشوية في الفرن','فرخة كاملة متبّلة','d2'],
  ['ملوخية بلدي','مقطعة وبتتقلّب على النار','d4'],
  ['محشي ورق عنب','ملفوف بالإيد','d6'],
  ['كفتة في الصينية','مع صلصة وبطاطس','d7'],
  ['طاجن فراخ بالكريمة','بمشروم في طاجن فخار','d9'],
  ['طاجن بطاطس باللحمة','طبق الشتا','d1'],
  ['ورق عنب بالكوارع','كمية محدودة','d6'],
 ],
 'رز ومعكرونة':[
  ['رز بالشعرية','رز مصري بالشعرية','d3'],
  ['رز معمر','باللبن والفرن','d3'],
  ['مكرونة بالبشاميل','طبقات بشاميل','d5'],
  ['مكرونة بالصلصة','صلصة بيت','d5'],
 ],
 'جانبي وسلطات':[
  ['مسقعة باذنجان','باذنجان وصلصة','d5'],
  ['سلطات البيت','طماطم وخيار وجرجير','d8'],
  ['طحينة','طحينة بلدي','d8'],
  ['بابا غنوج','باذنجان مشوي','d5'],
  ['مخلل بيتي','مخلل بلدي','d8'],
 ],
 'حلو':[
  ['أرز بلبن','باللبن الطازة','d11'],
  ['حلو النهاردة','بيتغير كل يوم','d11'],
  ['مهلبية','بالفستق','d11'],
 ],
 'مشروبات':[
  ['شاي مغربي','بالنعناع','d12'],
  ['شاي','عادي أو سادة','d12'],
  ['ينسون','كوباية كبيرة','d12'],
  ['عصير برتقال','طازة','d12'],
  ['مياه','زجاجة','d12'],
 ],
};
const tabsEl=document.getElementById('tabs'), mlistEl=document.getElementById('mlist');
const cats=Object.keys(MENU);
tabsEl.innerHTML=cats.map((c,i)=>`<button class="${i===0?'on':''}" data-c="${c}">${c}</button>`).join('');
function renderMenu(cat){
  mlistEl.innerHTML=MENU[cat].map(([n,d])=>`
    <div class="mrow">
      <div class="mrow__t"><b>${n}</b><small>${d}</small></div>
      <span class="dots"></span><span class="pr">على واتساب</span>
      <button data-n="${n}" data-c="${cat}">أضف</button>
    </div>`).join('');
}
tabsEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-c]'); if(!b)return;
  tabsEl.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
  renderMenu(b.dataset.c);
});
mlistEl.addEventListener('click',e=>{
  const b=e.target.closest('button[data-n]'); if(!b)return;
  add({n:b.dataset.n,d:b.dataset.c});
});
renderMenu(cats[0]);

paint();calc();
document.querySelectorAll('.rv').forEach((el,i)=>{el.style.transitionDelay=(i%6)*55+'ms';io.observe(el)});
