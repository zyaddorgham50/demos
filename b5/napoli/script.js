const WA='201023335412';
const PH='01023335412';
const ITEMS=[
 {n:'فادج كيك دبي',c:'كيك',d:'طبقات فادج مع كنافة بالبستاشيو وصوص شوكولاتة.',img:'img/c11.jpg'},
 {n:'ماتيلدا كيك',c:'كيك',d:'كيك شوكولاتة غامق بطعم الشتا.',img:'img/c12.jpg'},
 {n:'كوكيز سكوب',c:'كوكيز',d:'سكوب كوكيز سخن بشوكولاتة سايحة.',img:'img/c19.jpg'},
 {n:'بوكس كوكيز شيك',c:'كوكيز',d:'بوكس مليان سكوبس كوكيز وشوكولاتة.',img:'img/c23.jpg'},
 {n:'كرامبل مانجا',c:'حلويات',d:'قطع كرامبل مقرمشة من بره وكريمة ومانجا من جوه.',img:''},
 {n:'طبق شرقي',c:'شرقي',d:'تشكيلة حلويات شرقية تتقدم في طبق واحد.',img:'img/c17.jpg'},
 {n:'تورت مناسبات',c:'كيك',d:'تورت بالحجم والكتابة اللي تطلبها للمناسبة.',img:'img/c3.jpg'},
 {n:'بوكس هدايا',c:'هدايا',d:'بوكس حلويات بيتلف بشريط ويتقدم هدية.',img:'img/c16.jpg'}
];
const grid=document.getElementById('grid'),filters=document.getElementById('filters');
const cats=['الكل',...new Set(ITEMS.map(i=>i.c))];
let cat='الكل';
const cart=new Map();
cats.forEach((c,i)=>{const b=document.createElement('button');b.textContent=c;if(!i)b.className='on';
  b.onclick=()=>{cat=c;document.querySelectorAll('.filters button').forEach(x=>x.classList.remove('on'));b.classList.add('on');draw();};
  filters.appendChild(b);});
function draw(){
  grid.innerHTML='';
  ITEMS.filter(i=>cat==='الكل'||i.c===cat).forEach(it=>{
    const el=document.createElement('article');el.className='card';
    el.innerHTML=`<div class="im">${it.img?`<img src="${it.img}" alt="${it.n}" loading="lazy">`:`<div class="ph">${it.n}</div>`}</div>
      <div class="bd"><h3>${it.n}</h3><p>${it.d}</p>
      <div class="row"><span class="pr">السعر على واتساب</span><button class="add" type="button">أضف للطلب</button></div></div>`;
    el.querySelector('.add').onclick=e=>{addTo(it);const b=e.currentTarget;b.classList.add('done');b.textContent='اتضاف ✓';setTimeout(()=>{b.classList.remove('done');b.textContent='أضف للطلب';},1400);};
    grid.appendChild(el);
  });
}
function addTo(it){cart.set(it.n,{n:it.n,q:(cart.get(it.n)?.q||0)+1});paint();toast();}
function toast(){const t=document.getElementById('toast');t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1500);}
const cartBody=document.getElementById('cartBody');
function paint(){
  let n=0;cartBody.innerHTML='';
  if(!cart.size)cartBody.innerHTML='<p class="empty">لسه مفيش حاجة في الطلب.<br>اختار من الأصناف وابدأ.</p>';
  cart.forEach((it,k)=>{n+=it.q;
    const row=document.createElement('div');row.className='ci';
    row.innerHTML=`<div><b>${it.n}</b><small>السعر على واتساب</small></div><div class="qty"><button data-m="-">−</button><span>${it.q}</span><button data-m="+">+</button></div>`;
    row.querySelectorAll('button').forEach(b=>b.onclick=()=>{const q=it.q+(b.dataset.m==='+'?1:-1);if(q<=0)cart.delete(k);else cart.set(k,{...it,q});paint();});
    cartBody.appendChild(row);});
  document.getElementById('cartCount').textContent=n;
}
const ov=document.getElementById('ov');
document.getElementById('cartBtn').onclick=()=>{ov.classList.add('open');ov.setAttribute('aria-hidden','false');};
document.getElementById('closeCart').onclick=()=>{ov.classList.remove('open');ov.setAttribute('aria-hidden','true');};
ov.addEventListener('click',e=>{if(e.target===ov){ov.classList.remove('open');ov.setAttribute('aria-hidden','true');}});
document.getElementById('boxBtn').onclick=()=>{addTo({n:'بوكس هدايا'});};
document.getElementById('send').onclick=()=>{
  if(!cart.size){ov.classList.remove('open');document.getElementById('shop').scrollIntoView();return;}
  const L=['مساء الخير، عايز أطلب من قصر نابولي:',''];
  cart.forEach(it=>L.push('• '+it.n+' × '+it.q));
  L.push('','ممكن تأكدوا السعر والتوقيت؟','الاسم: ','الاستلام: ');
  window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(L.join('\n')),'_blank');
};
/* theme */
const root=document.documentElement;
try{const s=localStorage.getItem('napoli-theme');if(s)root.dataset.theme=s;else if(matchMedia('(prefers-color-scheme:dark)').matches)root.dataset.theme='dark';}catch(e){}
document.getElementById('themeBtn').onclick=()=>{
  const d=root.dataset.theme==='dark';
  if(d){delete root.dataset.theme;localStorage.setItem('napoli-theme','light');}
  else{root.dataset.theme='dark';localStorage.setItem('napoli-theme','dark');}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',d?'#fbf4ea':'#17100c');
};
/* marquee */
const mq=document.getElementById('mq');mq.innerHTML+=mq.innerHTML;
/* scroll + reveal + counters */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.12,rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.card,.oc,.rg2 figure,.gg img,.vc,.vm,.bi img,.rt,.rv,.fl details,.fg>div').forEach(el=>{el.classList.add('rvl');io.observe(el);});
const nums=[...document.querySelectorAll('[data-count]')];
const nio=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;const el=e.target;nio.unobserve(el);
  const to=parseFloat(el.dataset.count),dec=to%1!==0?1:0,t0=performance.now();
  (function tick(t){const p=Math.min(1,(t-t0)/1100);const v=to*(1-Math.pow(1-p,3));
    el.textContent=dec?v.toFixed(1):Math.round(v).toLocaleString('ar-EG');if(p<1)requestAnimationFrame(tick);})(t0);
}),{threshold:.5});
nums.forEach(n=>nio.observe(n));
const prog=document.getElementById('prog');
addEventListener('scroll',()=>{const h=document.documentElement;prog.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';},{passive:true});
const v=document.querySelector('.rv video');
if(v)new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)v.play().catch(()=>{});else v.pause();}),{threshold:.35}).observe(v);
draw();paint();
