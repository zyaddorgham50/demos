/* ---------- theme ---------- */
(function () {
  const root = document.documentElement;
  const saved = localStorage.getItem("darin-theme");
  const sys = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.setAttribute("data-theme", saved || sys);
  const btn = document.getElementById("themeBtn");
  btn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.body.classList.add("theming");
    root.setAttribute("data-theme", next);
    localStorage.setItem("darin-theme", next);
    document.querySelector('meta[name="theme-color"]').setAttribute("content", next === "dark" ? "#120a0e" : "#33101c");
    setTimeout(() => document.body.classList.remove("theming"), 520);
  });
})();

const PHONE = "201000417121";

/* ---------- products ---------- */
const PRODS = [
  { n: "بسبوسة سايبة", d: "بالسمن البلدي والقشطة، قطعة تقيلة", img: "img/sweets1.jpg", w: "بالكيلو" },
  { n: "كنافة بالكريمة", d: "كنافة ناعمة وكريمة طازة فوقها", img: "img/sweets3.jpg", w: "بالكيلو" },
  { n: "بقلاوة فسدق", d: "طبقات رقيقة وفسدق وجوز هند", img: "img/sweets2.jpg", w: "بالكيلو" },
  { n: "رموش الست", d: "شرقية بالقطر والمكسرات", img: "img/sweets6.jpg", w: "بالكيلو" },
  { n: "بلح الشام", d: "مقرمش ومحشي، بيتعمل طازة", img: "img/sweets7.jpg", w: "بالكيلو" },
  { n: "طبق مشكل", d: "تشكيلة من كل حاجة على طبق", img: "img/sweets8.jpg", w: "بالطبق" },
  { n: "تورتة مناسبات", d: "بالحجم والطعم اللي تختاره", img: "img/sweets5.jpg", w: "بالطلب" },
  { n: "علب شوكولاتة", d: "توزيعات وهدايا بتتلف بشريط", img: "img/sweets4.jpg", w: "بالعلبة" }
];

const RAIL = PRODS.concat([
  { n: "معمول بالتمر", d: "معمول ناعم بالتمر والجوز", img: "img/sweets1.jpg", w: "بالكيلو" },
  { n: "غريبة", d: "بتذوب في البق، بالسمن", img: "img/sweets6.jpg", w: "بالكيلو" },
  { n: "حلاوة الجبن", d: "بالقشطة والفسدق", img: "img/sweets3.jpg", w: "بالكيلو" },
  { n: "رواني", d: "شرقي بالسمن والقطر", img: "img/sweets8.jpg", w: "بالكيلو" }
]);

const rail = document.getElementById("rail");
RAIL.forEach(p => {
  const el = document.createElement("article");
  el.className = "pc";
  el.innerHTML = `<div class="ph"><img src="${p.img}" alt="${p.n}" loading="lazy"><span class="w">${p.w}</span></div>
    <div class="pb"><b>${p.n}</b><span>${p.d}</span>
    <a href="https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أطلب " + p.n + " من دارين")}" target="_blank" rel="noopener">اطلب على واتساب ›</a></div>`;
  rail.appendChild(el);
});

/* rail drag + progress */
(function () {
  let down = false, startX = 0, startScroll = 0, moved = 0;
  rail.addEventListener("pointerdown", e => { down = true; moved = 0; startX = e.clientX; startScroll = rail.scrollLeft; rail.classList.add("drag"); });
  window.addEventListener("pointerup", () => { down = false; rail.classList.remove("drag"); });
  window.addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.abs(dx);
    rail.scrollLeft = startScroll - dx;
  });
  rail.addEventListener("click", e => { if (moved > 8) e.preventDefault(); }, true);
  const prog = document.getElementById("railprog");
  function paint() {
    const max = rail.scrollWidth - rail.clientWidth;
    const p = max > 0 ? Math.abs(rail.scrollLeft) / max : 0;
    prog.style.width = (22 + p * 78) + "%";
  }
  rail.addEventListener("scroll", paint);
  window.addEventListener("resize", paint);
  paint();
  document.getElementById("next").onclick = () => rail.scrollBy({ left: -300, behavior: "smooth" });
  document.getElementById("prev").onclick = () => rail.scrollBy({ left: 300, behavior: "smooth" });
})();

/* ---------- catalog table ---------- */
const CATALOG = [
  ["بسبوسة بالسمن البلدي", "سميد، سمن بلدي، قطر", "بتتقطع مربعات وتتقدم سخنة أو ساقعة"],
  ["بسبوسة بالقشطة", "بسبوسة + طبقة قشطة", "الطلب الأكثر على الترابيزة"],
  ["كنافة ناعمة", "كنافة + كريمة أو مكسرات", "بتتعمل على دفعات في اليوم"],
  ["كنافة بالكريمة", "كنافة + كريمة طازة", "الأشهر في رمضان والأعياد"],
  ["بقلاوة فسدق", "عجين رقيق + فسدق + سمن", "بتتوزن بالكيلو"],
  ["رموش الست", "بقلاوة ملفوفة بالفسدق", "قطعة كبيرة، بتتقطع نصين"],
  ["بلح الشام", "عجين محشي + قطر", "مقرمش، بيتعمل طازة"],
  ["معمول بالتمر", "سميد + تمر + سمن", "مناسب مع الشاي والقهوة"],
  ["غريبة", "دقيق + سمن + سكر بودرة", "بتذوب في البق"],
  ["حلاوة الجبن", "جبن + قشطة + فسدق", "بتتقدم ساقعة"],
  ["رواني", "سميد + جوز هند + قطر", "شرقي تقيل"],
  ["أطباق مشكلة", "تشكيلة من ٥ أصناف", "للعيادة والمناسبات"],
  ["علب شوكولاتة", "شوكولاتة + مكسرات", "بتتلف هدية بشريط"],
  ["تورتة مناسبات", "حسب الطلب", "حجم وطعم وكتابة على مزاجك"]
];
const rtable = document.getElementById("rtable");
rtable.innerHTML = CATALOG.map((r, i) => `
  <div class="rrow rv" style="transition-delay:${i * 30}ms">
    <span class="rn">${String(i + 1).padStart(2, "0")}</span>
    <div class="rmain"><b>${r[0]}</b><span>${r[1]}</span></div>
    <p>${r[2]}</p>
    <button class="radd" data-i="${i}">أضف</button>
  </div>`).join("");

/* ---------- cake builder ---------- */
const state = { size: "", sizeKey: "m", flavor: "", flavorKey: "", look: "", lookKey: "", write: "" };
const FROST = {
  choc: ["#6b4227", "#4a2a17"], straw: ["#f7e2e0", "#e9b6b4"], red: ["#a8324a", "#7d1f33"],
  lotus: ["#d9a35f", "#b57c3d"], mango: ["#f6cf7a", "#e5a94a"], oreo: ["#ded6cf", "#b7a99f"]
};
const TOPPER = {
  star: '<svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="#c9a227" stroke-width="2.4"><path d="M32 8l6 12 14 2-10 10 2 14-12-6-12 6 2-14L12 22l14-2z"/></svg>',
  ring: '<svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="#c9a227" stroke-width="2.4"><circle cx="32" cy="38" r="14"/><path d="M32 24l-6-8h12l-6 8z"/><path d="M32 16l-4-6 4-2 4 2-4 6z"/></svg>',
  cap: '<svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="#c9a227" stroke-width="2.4"><path d="M8 26l24-12 24 12-24 12z"/><path d="M18 32v12c0 4 6 8 14 8s14-4 14-8V32"/></svg>',
  heart: '<svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="#c9a227" stroke-width="2.4"><path d="M32 52S10 38 10 24a10 10 0 0 1 22-4 10 10 0 0 1 22 4c0 14-22 28-22 28z"/></svg>',
  leaf: '<svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="#c9a227" stroke-width="2.4"><path d="M32 56V26"/><path d="M32 30c0-10 8-18 18-18 0 10-8 18-18 18z"/><path d="M32 38c0-8-7-15-15-15 0 8 7 15 15 15z"/></svg>'
};

const tier = document.getElementById("tier");
const topper = document.getElementById("topper");
const bandText = document.getElementById("bandText");
const steps = [...document.querySelectorAll(".step")];
const navs = [...document.querySelectorAll("#stepsnav span")];
let step = 0;

function go(i) {
  step = Math.max(0, Math.min(3, i));
  steps.forEach(s => s.classList.toggle("on", +s.dataset.i === step));
  navs.forEach(s => s.classList.toggle("on", +s.dataset.i === step));
  document.getElementById("back").disabled = step === 0;
  document.getElementById("next2").textContent = step === 3 ? "خلصت" : "التالي";
  document.getElementById("next2").disabled = step === 3;
  const tags = ["اختار الحجم", "اختار الطعم", "اختار المناسبة", "اكتب على التورتة"];
  document.getElementById("stageTag").textContent = tags[step];
}
document.getElementById("next2").onclick = () => go(step + 1);
document.getElementById("back").onclick = () => go(step - 1);
navs.forEach(n => n.onclick = () => go(+n.dataset.i));

document.querySelectorAll(".opts[data-k]").forEach(g => {
  const k = g.dataset.k;
  g.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      g.querySelectorAll("button").forEach(x => x.classList.remove("on"));
      btn.classList.add("on");
      state[k] = btn.dataset.v;
      if (k === "size") { state.sizeKey = btn.dataset.s; tier.className = "tier " + btn.dataset.s; topper.style.bottom = btn.dataset.s === "s" ? "128px" : btn.dataset.s === "xl" ? "196px" : "152px"; }
      if (k === "flavor") {
        state.flavorKey = btn.dataset.c;
        const [a, b] = FROST[btn.dataset.c] || ["#f3e3cf", "#e3c9a8"];
        tier.style.setProperty("--frost", a);
        tier.style.setProperty("--frost2", b);
      }
      if (k === "look") {
        state.lookKey = btn.dataset.t;
        topper.innerHTML = TOPPER[btn.dataset.t] || TOPPER.star;
        topper.classList.remove("pop"); void topper.offsetWidth; topper.classList.add("pop");
      }
      paint();
      setTimeout(() => { if (step < 3) go(step + 1); }, 380);
    };
  });
});

document.getElementById("writing").addEventListener("input", e => {
  state.write = e.target.value.trim();
  bandText.textContent = state.write || "كل سنة وأنت طيب";
  paint();
});

function paint() {
  document.getElementById("v-size").textContent = state.size || "—";
  document.getElementById("v-flavor").textContent = state.flavor || "—";
  document.getElementById("v-look").textContent = state.look || "—";
  document.getElementById("v-write").textContent = state.write || "بدون كتابة";
}

document.getElementById("sendCake").onclick = () => {
  const L = ["مساء الخير، عايز أطلب تورتة من دارين:", ""];
  L.push("الحجم: " + (state.size || "لسه مش محدد"));
  L.push("الطعم: " + (state.flavor || "لسه مش محدد"));
  L.push("المناسبة/الشكل: " + (state.look || "لسه مش محدد"));
  L.push("الكتابة: " + (state.write || "بدون كتابة"));
  L.push("", "ممكن تأكدوا السعر والتوقيت؟", "الاسم: ", "الاستلام: ");
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(L.join("\n"))}`, "_blank");
};

document.querySelectorAll(".ocard").forEach(c => {
  c.addEventListener("click", () => {
    const v = c.dataset.occ;
    const grp = document.querySelector('.opts[data-k="look"]');
    grp.querySelectorAll("button").forEach(b => {
      const on = b.dataset.v === v || (v === "خطوبة أو كتب كتاب" && b.dataset.v.includes("خطوبة"));
      b.classList.toggle("on", on);
      if (on) { state.look = b.dataset.v; state.lookKey = b.dataset.t; topper.innerHTML = TOPPER[b.dataset.t]; topper.classList.remove("pop"); void topper.offsetWidth; topper.classList.add("pop"); }
    });
    paint();
  });
});

/* ---------- accordion ---------- */
document.querySelectorAll("#acc .q").forEach(q => {
  const btn = q.querySelector("button"), a = q.querySelector(".a");
  btn.onclick = () => {
    const open = q.classList.contains("open");
    document.querySelectorAll("#acc .q").forEach(o => { o.classList.remove("open"); o.querySelector(".a").style.maxHeight = 0; });
    if (!open) { q.classList.add("open"); a.style.maxHeight = a.scrollHeight + "px"; }
  };
});

/* ---------- reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: .12, rootMargin: "0px 0px -8% 0px" });
document.querySelectorAll(".rv").forEach(el => io.observe(el));
setTimeout(() => document.querySelectorAll(".rv:not(.in)").forEach(el => el.classList.add("in")), 2600);

/* ---------- counters ---------- */
const nums = [...document.querySelectorAll(".num b[data-count]")];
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
nums.forEach(n => nio.observe(n));

/* ---------- scroll: progress, bar, parallax ---------- */
const bar = document.getElementById("bar"), prog = document.getElementById("prog");
const frames = [...document.querySelectorAll(".pframe")];
function onScroll() {
  const h = document.documentElement;
  const p = h.scrollTop / (h.scrollHeight - h.clientHeight);
  prog.style.width = (p * 100) + "%";
  bar.classList.toggle("on", h.scrollTop > 40);
  const y = h.scrollTop;
  frames.forEach((f, i) => {
    if (y < 900) f.style.setProperty("--py", (y * (0.04 + i * 0.03)).toFixed(1) + "px");
  });
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* pointer tilt on hero frames */
document.querySelectorAll(".hart").forEach(h => {
  h.addEventListener("pointermove", e => {
    const r = h.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    h.querySelectorAll(".pframe").forEach((f, i) => {
      f.style.transform = `rotate(${(i - 1) * 2}deg) translate3d(${x * (8 + i * 4)}px,${y * (8 + i * 4)}px,0)`;
    });
  });
  h.addEventListener("pointerleave", () => h.querySelectorAll(".pframe").forEach((f, i) => f.style.transform = ""));
});

/* ribbon duplicate */
const ribbon = document.getElementById("ribbon");
ribbon.innerHTML += ribbon.innerHTML;
go(0);
paint();

/* ---------- cart ---------- */
const cart = new Map();
const cartBtn = document.getElementById("cartBtn");
const cartOv = document.getElementById("cartOv");
const cartBody = document.getElementById("cartBody");
function drawCart() {
  let n = 0;
  cartBody.innerHTML = "";
  if (!cart.size) cartBody.innerHTML = '<p class="cempty">لسه مفيش حاجة في الطلب.<br>اختار من الكتالوج وابدأ.</p>';
  cart.forEach((it, k) => {
    n += it.q;
    const row = document.createElement("div");
    row.className = "crow";
    row.innerHTML = `<div><b>${it.n}</b><small>${it.d}</small></div>
      <div class="cqty"><button data-m="-">−</button><span>${it.q}</span><button data-m="+">+</button></div>`;
    row.querySelectorAll("button").forEach(b => b.onclick = () => {
      const q = it.q + (b.dataset.m === "+" ? 1 : -1);
      if (q <= 0) cart.delete(k); else cart.set(k, { ...it, q });
      drawCart();
    });
    cartBody.appendChild(row);
  });
  document.getElementById("cartCount").textContent = n;
}
document.querySelectorAll(".radd").forEach(b => {
  b.onclick = () => {
    const r = CATALOG[+b.dataset.i];
    const k = r[0];
    cart.set(k, { n: r[0], d: r[2], q: (cart.get(k)?.q || 0) + 1 });
    drawCart();
    b.classList.add("done"); b.textContent = "اتضاف ✓";
    setTimeout(() => { b.classList.remove("done"); b.textContent = "أضف"; }, 1400);
    cartBtn.animate([{ transform: "scale(1)" }, { transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 260 });
  };
});
cartBtn.onclick = () => { cartOv.classList.add("open"); cartOv.setAttribute("aria-hidden", "false"); };
document.getElementById("cartClose").onclick = () => { cartOv.classList.remove("open"); cartOv.setAttribute("aria-hidden", "true"); };
cartOv.addEventListener("click", e => { if (e.target === cartOv) { cartOv.classList.remove("open"); cartOv.setAttribute("aria-hidden", "true"); } });
document.getElementById("cartSend").onclick = () => {
  if (!cart.size) { cartOv.classList.remove("open"); document.getElementById("range").scrollIntoView(); return; }
  const L = ["مساء الخير، عايز أطلب من حلواني دارين:", ""];
  cart.forEach(it => L.push(`• ${it.n} × ${it.q}`));
  L.push("", "ممكن تأكدوا السعر والتوقيت؟", "الاسم: ", "الاستلام: ");
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(L.join("\n"))}`, "_blank");
};
drawCart();
/* reel plays when visible */
const rv2 = document.querySelector(".reelvid video");
if (rv2) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) rv2.play().catch(() => {}); else rv2.pause(); }), { threshold: .35 }).observe(rv2);
