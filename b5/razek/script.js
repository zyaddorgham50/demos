const WA='201149462471';
const cart=new Map();
const cartBody=document.getElementById('cartBody');
function toast(){const t=document.getElementById('toast');t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),1500);}
function paint(){
  let n=0;cartBody.innerHTML='';
  if(!cart.size)cartBody.innerHTML='<p class="empty">لسه مفيش طلبات.<br>اختار نوع الطلب وابدأ.</p>';
  cart.forEach((it,k)=>{n+=it.q;
    const row=document.createElement('div');row.className='ci';
    row.innerHTML=`<div><b>${it.kind}</b><small>${it.grade}${it.desc?' · '+it.desc:''}</small></div><div class="qty"><button data-m="-">−</button><span>${it.q}</span><button data-m="+">+</button></div>`;
    row.querySelectorAll('button').forEach(b=>b.onclick=()=>{const q=it.q+(b.dataset.m==='+'?1:-1);if(q<=0)cart.delete(k);else cart.set(k,{...it,q});paint();});
    cartBody.appendChild(row);});
  document.getElementById('cartCount').textContent=n;
}
document.getElementById('form').onsubmit=e=>{
  e.preventDefault();
  const kind=document.getElementById('kind').value,grade=document.getElementById('grade').value,desc=document.getElementById('desc').value.trim();
  const key=kind+'|'+grade+'|'+desc;
  cart.set(key,{kind,grade,desc,q:(cart.get(key)?.q||0)+1});
  document.getElementById('desc').value='';
  paint();toast();
};
const ov=document.getElementById('ov');
document.getElementById('cartBtn').onclick=()=>{ov.classList.add('open');ov.setAttribute('aria-hidden','false');};
document.getElementById('closeCart').onclick=()=>{ov.classList.remove('open');ov.setAttribute('aria-hidden','true');};
ov.addEventListener('click',e=>{if(e.target===ov){ov.classList.remove('open');ov.setAttribute('aria-hidden','true');}});
document.getElementById('send').onclick=()=>{
  if(!cart.size){ov.classList.remove('open');document.getElementById('plan').scrollIntoView();return;}
  const L=['السلام عليكم مستر عمرو، عايز أستفسر عن:',''];
  cart.forEach(it=>L.push('• '+it.kind+' — '+it.grade+(it.desc?' — '+it.desc:'')+' × '+it.q));
  L.push('','ممكن تفاصيل المواعيد والاشتراك؟','الاسم: ','الصف: ');
  window.open('https://wa.me/'+WA+'?text='+encodeURIComponent(L.join('\n')),'_blank');
};
const root=document.documentElement;
try{const s=localStorage.getItem('razek-theme');if(s)root.dataset.theme=s;else if(matchMedia('(prefers-color-scheme:dark)').matches)root.dataset.theme='dark';}catch(e){}
document.getElementById('themeBtn').onclick=()=>{
  const d=root.dataset.theme==='dark';
  if(d){delete root.dataset.theme;localStorage.setItem('razek-theme','light');}
  else{root.dataset.theme='dark';localStorage.setItem('razek-theme','dark');}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',d?'#fdf6ec':'#2b1030');
};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.12,rootMargin:'0px 0px -8% 0px'});
document.querySelectorAll('.pg3 article,.cc,.rg2 figure,.ctc,.ctm,.rt,.rv,.fl details,.fg>div,.form,.table').forEach(el=>{el.classList.add('rvl');io.observe(el);});
const prog=document.getElementById('prog');
addEventListener('scroll',()=>{const h=document.documentElement;prog.style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';},{passive:true});
const v=document.querySelector('.rv video');
if(v)new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)v.play().catch(()=>{});else v.pause();}),{threshold:.35}).observe(v);
paint();
