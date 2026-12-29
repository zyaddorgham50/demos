const PHONE = "201557598888";
const MENU = [
  {c:"قهوة ساخنة", n:"إسبريسو", d:"شوت مضبوط من حبوب مختصة", p:45, t:"ساخن"},
  {c:"قهوة ساخنة", n:"أمريكانو", d:"إسبريسو + مياه ساخنة، خفيف وواضح", p:55, t:"ساخن"},
  {c:"قهوة ساخنة", n:"كابتشينو", d:"إسبريسو مع رغوة لبن حرير", p:70, t:"ساخن"},
  {c:"قهوة ساخنة", n:"هوت سولتد كراميل لاتيه", d:"كراميل مملح مع لاتيه سخن", p:90, t:"الأكثر طلبًا"},
  {c:"قهوة ساخنة", n:"موكا بالشوكولاتة", d:"إسبريسو وشوكولاتة ولبن", p:85, t:"ساخن"},
  {c:"آيس", n:"آيس لاتيه سولتد كراميل", d:"الطلب الأشهر — كراميل مملح وثلج", p:95, t:"الأكثر طلبًا"},
  {c:"آيس", n:"آيس أمريكانو", d:"قهوة باردة صافية", p:60, t:"بارد"},
  {c:"آيس", n:"آيس سبانيش لاتيه", d:"لبن مكثف محلى مع إسبريسو", p:95, t:"بارد"},
  {c:"آيس", n:"كولد برو", d:"تنقيط بارد ١٨ ساعة", p:85, t:"بارد"},
  {c:"فرابيه", n:"سولتد كراميل فرابيه", d:"مخفوق كراميل بالثلج والكريمة", p:100, t:"الأكثر طلبًا"},
  {c:"فرابيه", n:"موكا فرابيه", d:"شوكولاتة وقهوة مخفوقة", p:95, t:"بارد"},
  {c:"فرابيه", n:"فرابيه فانيليا", d:"بدون قهوة، حلو وخفيف", p:90, t:"بدون كافيين"},
  {c:"مشروبات تانية", n:"ماتشا لاتيه", d:"شاي ماتشا ياباني مع لبن", p:95, t:"جديد"},
  {c:"مشروبات تانية", n:"هوت شوكليت", d:"شوكولاتة غامقة سخنة", p:80, t:"ساخن"},
  {c:"مشروبات تانية", n:"ليمون بالنعناع", d:"طازة، منعش", p:55, t:"منعش"},
  {c:"مع جنبها", n:"كرواسون بالزبدة", d:"بيتخبز كل صباح", p:45, t:"مخبوز"},
  {c:"مع جنبها", n:"كوكيز شوكولاتة", d:"قطعة كبيرة سخنة", p:40, t:"مخبوز"},
  {c:"مع جنبها", n:"براوني", d:"شوكولاتة غامقة مكثفة", p:55, t:"مخبوز"}
];

const tabsEl = document.getElementById("tabs");
const gridEl = document.getElementById("grid");
const cats = ["الكل", ...new Set(MENU.map(m => m.c))];
let activeCat = "الكل";
const cart = new Map();

cats.forEach((c, i) => {
  const b = document.createElement("button");
  b.className = "tab" + (i === 0 ? " on" : "");
  b.textContent = c;
  b.onclick = () => { activeCat = c; document.querySelectorAll(".tab").forEach(t => t.classList.remove("on")); b.classList.add("on"); render(); };
  tabsEl.appendChild(b);
});

function render() {
  gridEl.innerHTML = "";
  MENU.filter(m => activeCat === "الكل" || m.c === activeCat).forEach(m => {
    const el = document.createElement("article");
    el.className = "item";
    el.innerHTML = `<div class="item-top"><h3>${m.n}</h3><span class="price">${m.p}</span></div>
      <p>${m.d}</p>
      <div class="item-actions"><span class="tag">${m.t}</span><button class="add">أضف للطلب</button></div>`;
    el.querySelector(".add").onclick = () => add(m);
    gridEl.appendChild(el);
  });
}

function add(m) {
  const k = m.n;
  cart.set(k, { ...m, q: (cart.get(k)?.q || 0) + 1 });
  drawCart();
  const btn = document.getElementById("cartBtn");
  btn.animate([{ transform: "scale(1)" }, { transform: "scale(1.12)" }, { transform: "scale(1)" }], { duration: 260 });
}

function drawCart() {
  const box = document.getElementById("cartItems");
  let total = 0, count = 0;
  box.innerHTML = "";
  if (!cart.size) { box.innerHTML = `<p class="empty">لسه مفيش حاجة في الطلب.<br>اختار من المنيو وابدأ.</p>`; }
  cart.forEach((it, k) => {
    total += it.p * it.q; count += it.q;
    const row = document.createElement("div");
    row.className = "ci";
    row.innerHTML = `<div><b>${it.n}</b><small>${it.p} جنيه</small></div>
      <div class="qty"><button data-m="-">−</button><span>${it.q}</span><button data-m="+">+</button></div>`;
    row.querySelectorAll("button").forEach(b => b.onclick = () => {
      const q = it.q + (b.dataset.m === "+" ? 1 : -1);
      if (q <= 0) cart.delete(k); else cart.set(k, { ...it, q });
      drawCart();
    });
    box.appendChild(row);
  });
  document.getElementById("cartCount").textContent = count;
  document.getElementById("total").textContent = total + " جنيه";
}

document.getElementById("cartBtn").onclick = () => document.getElementById("sheet").classList.add("open");
document.getElementById("closeSheet").onclick = () => document.getElementById("sheet").classList.remove("open");
document.getElementById("sheet").addEventListener("click", e => { if (e.target.id === "sheet") e.currentTarget.classList.remove("open"); });

document.getElementById("sendOrder").onclick = () => {
  if (!cart.size) { document.getElementById("sheet").classList.remove("open"); document.getElementById("menu").scrollIntoView(); return; }
  let lines = ["مساء الخير، عايز أطلب من ريتش كوفي:", ""];
  let total = 0;
  cart.forEach(it => { lines.push(`• ${it.n} × ${it.q} — ${it.p * it.q} جنيه`); total += it.p * it.q; });
  lines.push("", `الإجمالي التقديري: ${total} جنيه`, "الاسم: ", "الاستلام: تيك أواي");
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank");
};

window.addEventListener("scroll", () => {
  document.getElementById("top").classList.toggle("on", window.scrollY > 40);
});
const strip = document.getElementById("strip");
strip.innerHTML += strip.innerHTML;

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.opacity = 1; e.target.style.transform = "none"; } }), { threshold: .12 });
document.querySelectorAll(".item,.points li,.gal-grid img,.vcard,.vmap").forEach(el => {
  el.style.opacity = 0; el.style.transform = "translateY(18px)"; el.style.transition = "opacity .6s, transform .6s";
  io.observe(el);
});

render();
drawCart();
setTimeout(() => {
  document.querySelectorAll(".item,.points li,.gal-grid img,.vcard,.vmap").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
}, 1800);

/* theme toggle */
const root=document.documentElement;
const saved=localStorage.getItem('rich-theme');
if(saved==='dark'||(!saved&&window.matchMedia('(prefers-color-scheme:dark)').matches)) root.dataset.theme='dark';
document.getElementById('themeBtn').onclick=()=>{
  const dark=root.dataset.theme==='dark';
  if(dark){delete root.dataset.theme;localStorage.setItem('rich-theme','light');}
  else{root.dataset.theme='dark';localStorage.setItem('rich-theme','dark');}
};
/* reveal new blocks */
const extra=document.querySelectorAll('.step,.rev,.reel-vid,.reel-txt,.faq-list details,.fcols>div');
extra.forEach(el=>{el.style.opacity=0;el.style.transform='translateY(16px)';el.style.transition='opacity .6s,transform .6s';io.observe(el);});
setTimeout(()=>extra.forEach(el=>{el.style.opacity=1;el.style.transform='none';}),1800);
/* lazy videos: play the reel only when visible */
const rv=document.querySelector('.reel-vid video');
if(rv){
  new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){rv.play().catch(()=>{});}else{rv.pause();}}),{threshold:.35}).observe(rv);
}
