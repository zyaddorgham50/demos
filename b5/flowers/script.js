/* theme */
(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("flowers-theme");
  const sys = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.setAttribute("data-theme", saved || sys);
  document.getElementById("themeBtn").addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.body.classList.add("theming");
    root.setAttribute("data-theme", next);
    localStorage.setItem("flowers-theme", next);
    document.querySelector('meta[name="theme-color"]').setAttribute("content", next === "dark" ? "#150a10" : "#3d1226");
    setTimeout(() => document.body.classList.remove("theming"), 520);
  });
})();

const PHONE = "201060539555";

/* bouquets */
const BOUQETS = [
  { n: "بوكيه ورد بلدي كبير", c: "كلاسيك", d: "ورد بلدي بلون واحد، لف سادة بشريط", img: "img/flowers1.jpg" },
  { n: "بوكيه جوري وردي", c: "جوري", d: "جوري وردي مع أزهار بيضاء صغيرة", img: "img/flowers5.jpg" },
  { n: "بوكيه مشكل ألوان", c: "مشكل", d: "تشكيلة ألوان وأشكال في بوكيه واحد", img: "img/flowers8.jpg" },
  { n: "بوكيه ليزيانثس", c: "مشكل", d: "بنفسجي مع ورد أبيض وأخضر", img: "img/flowers2.jpg" },
  { n: "قلب ورد أحمر", c: "قلوب", d: "قلب من الورد الأحمر — للخطوبة والزواج", img: "img/flowers4.jpg" },
  { n: "بوكيه تهنئة بكارت", c: "كلاسيك", d: "بشريط مكتوب عليه اسم أو رسالة", img: "img/flowers3.jpg" },
  { n: "توزيعة ورد صغيرة", c: "توزيعات", d: "مناسبة للمواليد والسبوع والتوزيعات", img: "img/flowers6.jpg" },
  { n: "بوكيه جوري مشكل", c: "جوري", d: "ورد جوري بألوان متداخلة", img: "img/flowers7.jpg" }
];
const filters = document.getElementById("filters"), bgrid = document.getElementById("bgrid");
const cats = ["الكل", ...new Set(BOUQETS.map(b => b.c))];
let cat = "الكل";
cats.forEach((c, i) => {
  const b = document.createElement("button");
  b.textContent = c; if (!i) b.className = "on";
  b.onclick = () => { cat = c; document.querySelectorAll(".filters button").forEach(x => x.classList.remove("on")); b.classList.add("on"); draw(); };
  filters.appendChild(b);
});
function draw() {
  bgrid.innerHTML = "";
  BOUQETS.filter(b => cat === "الكل" || b.c === cat).forEach(b => {
    const el = document.createElement("article");
    el.className = "bc rv";
    el.innerHTML = `<button class="badd" data-n="${b.n}">أضف للسلة</button><img src="${b.img}" alt="${b.n}" loading="lazy">
      <div class="ov"><b>${b.n}</b><span>${b.d}</span>
      <a href="https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أستفسر عن " + b.n + " من قصر الورد")}" target="_blank" rel="noopener">اسأل عن السعر ›</a></div>`;
    bgrid.appendChild(el);
    el.querySelector(".badd").onclick = ev => {
      ev.preventDefault();
      const k = b.n;
      cart.set(k, { n: b.n, d: b.d, q: (cart.get(k)?.q || 0) + 1 });
      drawCart();
      const btn = ev.currentTarget;
      btn.classList.add("done"); btn.textContent = "اتضاف ✓";
      setTimeout(() => { btn.classList.remove("done"); btn.textContent = "أضف للسلة"; }, 1400);
      document.getElementById("cartBtn").animate([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 260 });
    };
    io.observe(el);
  });
}

/* catalog */
const CAT = [
  ["ورد بلدي", "أحمر · أبيض · وردي", "الأكثر طلبًا، بيفضل مدة أطول"],
  ["جوري", "كل الألوان", "رايحة قوية وشكل كلاسيك"],
  ["ليزيانثس", "بنفسجي · أبيض", "مناسب للتخرج والتهنئة"],
  ["جيربيرا", "ألوان مشرقة", "بيوكيهات مرحة لأعياد الميلاد"],
  ["كاسبلو", "أبيض · وردي", "للخطوبة والأفراح"],
  ["أوركيد", "أبيض · موف", "هدية راقية"],
  ["ستاتس", "موف · وردي", "بيتحمل بدون مياه فترة"],
  ["أقحوان", "أبيض · أصفر", "للتعازي وللتهنئة"],
  ["ورد مجفف", "بيج · ذهبي", "هدايا بتفضل فترة طويلة"],
  ["توزيعات صغيرة", "حسب الطلب", "للمواليد والسبوع والأفراح"]
];
document.getElementById("ctable").innerHTML = CAT.map((r, i) => `
  <div class="crow rv" style="transition-delay:${i * 25}ms">
    <span class="cn">${String(i + 1).padStart(2, "0")}</span>
    <div class="cmain"><b>${r[0]}</b><span>${r[1]}</span></div>
    <p>${r[2]}</p>
  </div>`).join("");

/* wizard */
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
document.querySelectorAll(".ocard").forEach(c => {
  c.addEventListener("click", () => {
    const v = c.dataset.occ;
    const grp = document.querySelector('.opts[data-k="occ"]');
    grp.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
    state.occ = v; paint();
  });
});

/* accordion */
document.querySelectorAll("#acc .q").forEach(q => {
  const btn = q.querySelector("button"), a = q.querySelector(".a");
  btn.onclick = () => {
    const open = q.classList.contains("open");
    document.querySelectorAll("#acc .q").forEach(o => { o.classList.remove("open"); o.querySelector(".a").style.maxHeight = 0; });
    if (!open) { q.classList.add("open"); a.style.maxHeight = a.scrollHeight + "px"; }
  };
});

/* reveal */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .12, rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".rv").forEach(el => io.observe(el));
setTimeout(() => document.querySelectorAll(".rv:not(.in)").forEach(el => el.classList.add("in")), 2600);

/* counters */
const nio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target, to = +el.dataset.count, t0 = performance.now();
  (function tick(t) {
    const p = Math.min(1, (t - t0) / 1200);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
  nio.unobserve(el);
}), { threshold: .5 });
document.querySelectorAll(".num b[data-count]").forEach(n => nio.observe(n));

/* scroll */
const bar = document.getElementById("bar"), prog = document.getElementById("prog");
const frames = [...document.querySelectorAll(".pframe")];
function onScroll() {
  const h = document.documentElement;
  prog.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + "%";
  bar.classList.toggle("on", h.scrollTop > 40);
  if (h.scrollTop < 900) frames.forEach((f, i) => f.style.setProperty("--py", (h.scrollTop * (0.04 + i * 0.03)).toFixed(1) + "px"));
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

document.querySelectorAll(".hart").forEach(h => {
  h.addEventListener("pointermove", e => {
    const r = h.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    h.querySelectorAll(".pframe").forEach((f, i) => {
      f.style.transform = `rotate(${(i - 1) * 2}deg) translate3d(${x * (8 + i * 4)}px,${y * (8 + i * 4)}px,0)`;
    });
  });
  h.addEventListener("pointerleave", () => h.querySelectorAll(".pframe").forEach(f => f.style.transform = ""));
});

const ribbon = document.getElementById("ribbon");
ribbon.innerHTML += ribbon.innerHTML;

draw(); paint();

/* cart drawer */
const cart = new Map();
const cartBtn = document.getElementById("cartBtn");
const cartOv = document.getElementById("cartOv");
const cartBody = document.getElementById("cartBody");
function drawCart() {
  let n = 0;
  cartBody.innerHTML = "";
  if (!cart.size) cartBody.innerHTML = '<p class="cempty">لسه مفيش حاجة في الطلب.<br>اختار بوكيه من فوق وابدأ.</p>';
  cart.forEach((it, k) => {
    n += it.q;
    const row = document.createElement("div");
    row.className = "drow";
    row.innerHTML = '<div><b>' + it.n + '</b><small>' + it.d + '</small></div>' +
      '<div class="cqty"><button data-m="-">−</button><span>' + it.q + '</span><button data-m="+">+</button></div>';
    row.querySelectorAll("button").forEach(bt => bt.onclick = () => {
      const q = it.q + (bt.dataset.m === "+" ? 1 : -1);
      if (q <= 0) cart.delete(k); else cart.set(k, { ...it, q });
      drawCart();
    });
    cartBody.appendChild(row);
  });
  document.getElementById("cartCount").textContent = n;
}
cartBtn.onclick = () => { cartOv.classList.add("open"); cartOv.setAttribute("aria-hidden", "false"); };
document.getElementById("cartClose").onclick = () => { cartOv.classList.remove("open"); cartOv.setAttribute("aria-hidden", "true"); };
cartOv.addEventListener("click", e => { if (e.target === cartOv) { cartOv.classList.remove("open"); cartOv.setAttribute("aria-hidden", "true"); } });
document.getElementById("cartSend").onclick = () => {
  if (!cart.size) { cartOv.classList.remove("open"); document.getElementById("bouquets").scrollIntoView(); return; }
  const L = ["مساء الخير، عايز أطلب من قصر الورد:", ""];
  cart.forEach(it => L.push("• " + it.n + " × " + it.q));
  L.push("", "المناسبة: ", "يوم الاستلام: ", "ممكن تأكدوا السعر والتوصيل؟", "الاسم: ");
  window.open("https://wa.me/" + PHONE + "?text=" + encodeURIComponent(L.join("\n")), "_blank");
};
drawCart();
const rv3 = document.querySelector(".reelvid video");
if (rv3) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) rv3.play().catch(() => {}); else rv3.pause(); }), { threshold: .35 }).observe(rv3);
