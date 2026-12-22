/* Flippin Burger — calm build: menu, cart, order summary */
const PHONE_INTL = "+201126061711";
const KEY = "flippin-cart-v2";

const MENU = [
  { id: "beef", ar: "برجر لحمة", en: "Beef Burger", items: [
    { id: "b1", ar: "كاراميلايزد كرايم برجر", en: "Caramelized Crime Burger", d: "باتي أنجوس مع بصل كراميل، بيكون مقرمش، جبنة سايحة وصوص باربكيو مدخّن في عيش بطاطس.", sizes: [["٢٥٠", 250], ["٣٥٠", 350]] },
    { id: "b2", ar: "تشيزي تويست برجر", en: "Cheesy Twist Burger", d: "باتي لحمة بصوص Big Tasty وشيتوس مجروش وجبنة سايحة في عيش بطاطس مقرمش.", sizes: [["٢٣٠", 230], ["٣٣٠", 330]] },
    { id: "b3", ar: "رويال برجر بالجبنة", en: "Royale Burger with Cheese", d: "باتي ١٤٠ جم، جبنة شيدر حمراء، خس وطماطم وبصل وصوص ثاوزند آيلاند.", sizes: [["٢٢٠", 220], ["٣٠٠", 300]] }
  ]},
  { id: "chicken", ar: "برجر فراخ", en: "Chicken Burger", items: [
    { id: "c1", ar: "فينجر ليكين برجر", en: "Finger Lickin Burger", d: "صدر فراخ مقلي مقرمش مع رانتش وباربكيو وسلطة طازة وجبنة.", sizes: [["٢٣٠", 230], ["٣٣٠", 330]] },
    { id: "c2", ar: "جريلد جود فيلاز برجر", en: "Grilled Good Fellas Burger", d: "نفس البرجر بس الفراخ مشوية بدل المقلية — أخف وبنفس الطعم.", sizes: [["٢٠٠", 200], ["٢٩٠", 290]] }
  ]},
  { id: "fries", ar: "بطاطس", en: "Fries", items: [
    { id: "f1", ar: "بطاطس مقلية", en: "French Fries", d: "بطاطس مقرمشة طازة.", price: 55 },
    { id: "f2", ar: "دارتي فرايز", en: "Dirty Fries", d: "بطاطس بالصوص والجبنة والإضافات.", price: 100 }
  ]},
  { id: "sides", ar: "أطباق جانبية", en: "Side Dishes", items: [
    { id: "s1", ar: "استربس فراخ مقلي", en: "Fried Chicken Strips", d: "استربس صدر فراخ مقرمش.", price: 200 },
    { id: "s2", ar: "استربس فراخ مشوي", en: "Grilled Chicken Strips", d: "استربس صدر فراخ مشوي.", price: 200 },
    { id: "s3", ar: "وينجز مقلية", en: "Fried Chicken Wings", d: "أجنحة فراخ مقلية.", price: 200 },
    { id: "s4", ar: "وينجز مشوية", en: "Grilled Chicken Wings", d: "أجنحة فراخ مشوية.", price: 200 }
  ]},
  { id: "sauces", ar: "صوصات", en: "Sauces", items: [
    { id: "sa1", ar: "صوص باربكيو", en: "BBQ Sauce", d: "", price: 25 },
    { id: "sa2", ar: "صوص بافلو", en: "Buffalo Sauce", d: "", price: 25 },
    { id: "sa3", ar: "صوص سويت تشيلي", en: "Sweet Chili Sauce", d: "", price: 25 },
    { id: "sa4", ar: "صوص رانتش", en: "Ranch Sauce", d: "", price: 25 },
    { id: "sa5", ar: "صوص هاني مستارد", en: "Honey Mustard Sauce", d: "", price: 25 },
    { id: "sa6", ar: "صوص تكساس", en: "Texas Sauce", d: "", price: 25 },
    { id: "sa7", ar: "صوص ثاوزند آيلاند", en: "Thousand Island Sauce", d: "", price: 25 },
    { id: "sa8", ar: "صوص جبنة", en: "Cheese Sauce", d: "", price: 25 },
    { id: "sa9", ar: "كاتشب", en: "Ketchup", d: "", price: 8 }
  ]},
  { id: "drinks", ar: "مشروبات", en: "Drinks", items: [
    { id: "d1", ar: "مياه معدنية", en: "Mineral Water", d: "", price: 15 },
    { id: "d2", ar: "في كولا", en: "V Cola", d: "", price: 30 }
  ]}
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lang = () => document.documentElement.dataset.lang;
const CUR = "\u200Fج.م";
const arD = v => String(v).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const money = n => {
  const v = new Intl.NumberFormat("en-US").format(n);
  return (lang() === "ar" ? arD(v) : v) + (lang() === "ar" ? " " + CUR : " EGP");
};
const find = id => { for (const s of MENU) { const i = s.items.find(x => x.id === id); if (i) return i; } return null; };
const unit = (it, size) => (it.sizes ? it.sizes[size][1] : it.price);

let cart = [];
try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }
let cat = "all", q = "";
const chosen = {};   /* itemId -> selected size index */
const SECPHOTO = { beef: "media/p1.jpg", chicken: "media/p4.jpg", fries: "media/p5.jpg", sides: "media/p3.jpg", sauces: "media/p2.jpg", drinks: "media/p6.jpg" };

function renderMenu() {
  const wrap = $("#sections");
  wrap.innerHTML = "";
  let n = 0;
  MENU.forEach(sec => {
    if (cat !== "all" && cat !== sec.id) return;
    const items = sec.items.filter(it => !q || (it.ar + " " + it.en + " " + (it.d || "")).toLowerCase().includes(q));
    if (!items.length) return;
    const box = document.createElement("section");
    box.className = "sec";
    box.innerHTML = `<h3>${lang() === "ar" ? sec.ar : sec.en}</h3>`;
    items.forEach(it => {
      const row = document.createElement("article");
      row.className = "row";
      const sizeIdx = chosen[it.id] || 0;
      const priceAt = i => (it.sizes ? it.sizes[i][1] : it.price);
      const label = i => (lang() === "ar" ? arD(priceAt(i)) : priceAt(i)) + " " + (lang() === "ar" ? CUR : "EGP");
      const sizesHtml = it.sizes
        ? `<div class="sizes">${it.sizes.map((sz, i) => `<button type="button" data-s="${i}" class="${i === sizeIdx ? "on" : ""}">${lang() === "ar" ? arD(sz[0]) : sz[0]}</button>`).join("")}</div>`
        : "";
      row.innerHTML = `
        <div><h4>${lang() === "ar" ? it.ar : it.en}</h4><div class="lat">${lang() === "ar" ? it.en : it.ar}</div>${it.d ? `<p>${it.d}</p>` : ""}</div>
        <div class="right">${sizesHtml}<button class="addbtn" type="button"><span class="ar">أضف</span><span class="en">Add</span><b data-price>${label(sizeIdx)}</b></button></div>`;
      $$(".sizes button", row).forEach(b => b.addEventListener("click", () => {
        const i = Number(b.dataset.s);
        chosen[it.id] = i;
        $$(".sizes button", row).forEach(x => x.classList.remove("on"));
        b.classList.add("on");
        $("[data-price]", row).textContent = label(i);
      }));
      $(".addbtn", row).addEventListener("click", () => add(it, chosen[it.id] || 0));
      box.appendChild(row);
      n++;
    });
    wrap.appendChild(box);
  });
  if (!n) {
    const p = document.createElement("p");
    p.className = "no-res";
    p.textContent = lang() === "ar" ? "مفيش صنف بالاسم ده." : "Nothing matches that.";
    wrap.appendChild(p);
  }
}

function renderChips() {
  const box = $("#chips");
  box.innerHTML = "";
  [{ id: "all", ar: "الكل", en: "All" }, ...MENU].forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = lang() === "ar" ? c.ar : c.en;
    if (c.id === cat) b.classList.add("on");
    b.addEventListener("click", () => { cat = c.id; renderChips(); renderMenu(); });
    box.appendChild(b);
  });
}

function add(it, size) {
  const key = it.id + ":" + size;
  const l = cart.find(x => x.key === key);
  if (l) l.qty++; else cart.push({ key, id: it.id, size, qty: 1 });
  save();
}
function save() { localStorage.setItem(KEY, JSON.stringify(cart)); paint(); }
const total = () => cart.reduce((s, l) => { const it = find(l.id); return it ? s + unit(it, l.size) * l.qty : s; }, 0);
const count = () => cart.reduce((n, l) => n + l.qty, 0);

function paint() {
  const box = $("#lines");
  box.innerHTML = "";
  cart.forEach(l => {
    const it = find(l.id);
    if (!it) return;
    const row = document.createElement("div");
    row.className = "line";
    row.innerHTML = `<div><div class="nm">${lang() === "ar" ? it.ar : it.en}</div><div class="sz" dir="auto">${lang() === "ar" ? arD(unit(it, l.size)) : unit(it, l.size)} ${lang() === "ar" ? CUR : "EGP"}</div></div>
      <div class="rt"><div class="qty"><button type="button" data-a="m">−</button><b>${l.qty}</b><button type="button" data-a="p">+</button></div>
      <button class="rm" type="button" data-a="r">${lang() === "ar" ? "شيل" : "remove"}</button></div>`;
    $("[data-a=m]", row).addEventListener("click", () => { l.qty--; if (l.qty <= 0) cart = cart.filter(x => x !== l); save(); });
    $("[data-a=p]", row).addEventListener("click", () => { l.qty++; save(); });
    $("[data-a=r]", row).addEventListener("click", () => { cart = cart.filter(x => x !== l); save(); });
    box.appendChild(row);
  });
  const n = count(), t = total();
  $("#empty").style.display = n ? "none" : "block";
  $("#total").textContent = money(t);
  $("#cartCount").textContent = n;
  $("#barCount").textContent = n;
  $("#barTotal").textContent = money(t);
  $("#bar").classList.toggle("show", n > 0 && !$("#drawer").classList.contains("open"));
}

function openDrawer() {
  $("#drawer").classList.add("open");
  $("#drawer").setAttribute("aria-hidden", "false");
  $("#scrim").classList.add("on");
  $("#bar").classList.remove("show");
  document.body.style.overflow = "hidden";
}
function closeDrawer() {
  $("#drawer").classList.remove("open");
  $("#drawer").setAttribute("aria-hidden", "true");
  $("#scrim").classList.remove("on");
  document.body.style.overflow = "";
  paint();
}

function summary() {
  const f = new FormData($("#order"));
  const ar = lang() === "ar";
  const rows = cart.map(l => { const it = find(l.id); return `• ${ar ? it.ar : it.en} × ${l.qty} = ${unit(it, l.size) * l.qty}`; });
  const out = [ar ? "طلب فليبن برجر" : "Flippin Burger order", ...rows,
    `${ar ? "الإجمالي" : "Total"}: ${ar ? arD(total()) : total()} ${ar ? CUR : "EGP"}`, ""];
  const add = (k, label) => { const v = (f.get(k) || "").toString().trim(); if (v) out.push(`${label}: ${v}`); };
  add("name", ar ? "الاسم" : "Name");
  add("phone", ar ? "الموبايل" : "Phone");
  add("addr", ar ? "العنوان" : "Address");
  add("notes", ar ? "ملاحظات" : "Notes");
  return out.join("\n");
}

document.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("flippin-theme");
  if (saved) document.documentElement.dataset.theme = saved;

  renderChips(); renderMenu(); paint();

  /* reveal on scroll */
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach((el, i) => { el.style.transitionDelay = Math.min(i * 60, 240) + "ms"; io.observe(el); });

  /* header state */
  const hdr = $("#hdr");
  const onScroll = () => hdr.classList.toggle("stuck", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  $("#q").addEventListener("input", e => { q = e.target.value.trim().toLowerCase(); renderMenu(); });

  /* footer category links */
  $$("[data-cat-link]").forEach(a => a.addEventListener("click", () => {
    cat = a.dataset.catLink; renderChips(); renderMenu();
  }));
  $("#cartBtn").addEventListener("click", openDrawer);
  $("#barOpen").addEventListener("click", openDrawer);
  $("#closeCart").addEventListener("click", closeDrawer);
  $("#scrim").addEventListener("click", closeDrawer);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });

  $("#copyBtn").addEventListener("click", async () => {
    const txt = summary();
    try { await navigator.clipboard.writeText(txt); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    const b = $("#copyBtn"), old = b.innerHTML;
    b.innerHTML = lang() === "ar" ? "اتنسخ ✓" : "Copied ✓";
    setTimeout(() => { b.innerHTML = old; }, 1600);
  });

  $("#themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("flippin-theme", next);
  });

  $("#langBtn").addEventListener("click", () => {
    const next = lang() === "ar" ? "en" : "ar";
    document.documentElement.dataset.lang = next;
    document.documentElement.lang = next === "ar" ? "ar-EG" : "en";
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    $("#langBtn").textContent = next === "ar" ? "EN" : "ع";
    renderChips(); renderMenu(); paint();
  });
});
