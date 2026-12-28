const PHONE = "201060539555";

const BOUQETS = [
  { n: "بوكيه ورد بلدي كبير", c: "كلاسيك", d: "ورد بلدي بلون واحد، لف سادة", img: "img/flowers1.jpg" },
  { n: "بوكيه جوري وردي", c: "جوري", d: "جوري وردي مع أزهار بيضاء", img: "img/flowers5.jpg" },
  { n: "بوكيه مشكل ألوان", c: "مشكل", d: "تشكيلة ألوان وأشكال", img: "img/flowers8.jpg" },
  { n: "بوكيه ليزيانثس", c: "مشكل", d: "بنفسجي مع ورد أبيض", img: "img/flowers2.jpg" },
  { n: "قلب ورد أحمر", c: "قلوب", d: "قلب من الورد الأحمر", img: "img/flowers4.jpg" },
  { n: "بوكيه تهنئة بكارت", c: "كلاسيك", d: "بشريط مكتوب عليه", img: "img/flowers3.jpg" },
  { n: "توزيعة ورد صغيرة", c: "توزيعات", d: "مناسبة للمواليد والسبوع", img: "img/flowers6.jpg" },
  { n: "بوكيه جوري مشكل", c: "جوري", d: "ورد جوري بألوان متداخلة", img: "img/flowers7.jpg" }
];

const filters = document.getElementById("filters");
const bgrid = document.getElementById("bgrid");
const cats = ["الكل", ...new Set(BOUQETS.map(b => b.c))];
let cat = "الكل";
cats.forEach((c, i) => {
  const b = document.createElement("button");
  b.textContent = c;
  if (!i) b.className = "on";
  b.onclick = () => { cat = c; document.querySelectorAll(".filters button").forEach(x => x.classList.remove("on")); b.classList.add("on"); draw(); };
  filters.appendChild(b);
});

function draw() {
  bgrid.innerHTML = "";
  BOUQETS.filter(b => cat === "الكل" || b.c === cat).forEach(b => {
    const el = document.createElement("article");
    el.className = "bc";
    el.innerHTML = `<img src="${b.img}" alt="${b.n}" loading="lazy">
      <div class="ov"><b>${b.n}</b><span>${b.d}</span><br>
      <a href="https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أستفسر عن " + b.n + " من قصر الورد")}" target="_blank" rel="noopener">اسأل عن السعر ›</a></div>`;
    bgrid.appendChild(el);
  });
}
draw();

const state = { occ: "", bouq: "", day: "", slot: "", card: "" };
document.querySelectorAll(".opts[data-k]").forEach(g => {
  const k = g.dataset.k;
  g.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      g.querySelectorAll("button").forEach(x => x.classList.remove("on"));
      btn.classList.add("on");
      state[k] = btn.dataset.v;
      paint();
    };
  });
});
document.getElementById("card").addEventListener("input", e => { state.card = e.target.value.trim(); paint(); });

function paint() {
  const map = { occ: "v-occ", bouq: "v-bouq", day: "v-day", slot: "v-slot", card: "v-card" };
  for (const k in map) document.getElementById(map[k]).textContent = state[k] || "—";
  const filled = ["occ", "bouq", "day"].filter(k => state[k]).length;
  document.getElementById("pd").style.width = (filled / 3 * 100) + "%";
}

document.getElementById("send").onclick = () => {
  const L = ["مساء الخير، عايز أطلب من قصر الورد:", ""];
  L.push("المناسبة: " + (state.occ || "—"));
  L.push("البوكيه: " + (state.bouq || "—"));
  L.push("يوم التوصيل: " + (state.day || "—"));
  L.push("الميعاد: " + (state.slot || "—"));
  if (state.card) L.push("كتابة الكارت: " + state.card);
  L.push("", "ممكن تأكدوا السعر والتوفر؟", "الاسم: ", "العنوان: ");
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(L.join("\n"))}`, "_blank");
};

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.opacity = 1; e.target.style.transform = "none"; } }), { threshold: .1 });
document.querySelectorAll(".bc,.ocard,.step,.vinfo,.vimg,.whead").forEach((el, i) => {
  el.style.opacity = 0; el.style.transform = "translateY(14px)";
  el.style.transition = `opacity .5s ${i * 25}ms, transform .5s ${i * 25}ms`;
  io.observe(el);
});
setTimeout(() => document.querySelectorAll(".bc,.ocard,.step,.vinfo,.vimg,.whead").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; }), 1800);
paint();
