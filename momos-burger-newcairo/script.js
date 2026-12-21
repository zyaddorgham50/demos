/* Momo's Burger — menu, cart, order summary */
const PHONE_INTL = "+201115561142";
const KEY = "momos-cart-v1";

const MENU = [
  { id: "beef", ar: "برجر لحمة", en: "Beef Burgers", items: [
    { id: "b1", ar: "اوريجينال مو", en: "Original Moo", d: "أنجوس بجبنة أمريكاني وخس عضوي وطماطم وبصل ومخلل وصلصة مومو، في عيش بريوش ومعاه بطاطس.", ask: true },
    { id: "b2", ar: "موموز برجر", en: "Momo's Burger", d: "أنجوس بجبنة أمريكاني وخس وطماطم وبصل كراميل ومخلل وصلصة مومو، في بريوش ومعاه بطاطس.", ask: true },
    { id: "b3", ar: "اس تي ريبيل", en: "S.t Rebel", d: "أنجوس بجبنة وبيكون وفلفل حار وخس وطماطم وبصل ومخلل وصلصة سرية حارة.", ask: true },
    { id: "b4", ar: "ترافل برجر", en: "Truffle Burger", d: "أنجوس بجبنة وجرجير وطماطم ومخلل وبصل كراميل ومشروم ومايونيز ترافل.", ask: true },
    { id: "b5", ar: "بونز", en: "Bonnez", d: "أنجوس بجبنة أمريكاني وإضافات المحل في عيش بريوش ومعاه بطاطس.", ask: true },
    { id: "b6", ar: "تريبل تشيز برجر", en: "Triple Cheese Burger", d: "٣ باتيز أنجوس سماش و٥ سلايسات جبنة أمريكاني.", price: 370 }
  ]},
  { id: "chicken", ar: "برجر فراخ", en: "Chicken Burgers", items: [
    { id: "c1", ar: "كلاسيك تشيكن", en: "Classic Chicken", d: "صدر فراخ مقلي بجبنة أمريكاني وخس وطماطم وبصل ومخلل وصوص موموز.", price: 270 },
    { id: "c2", ar: "مو بومب", en: "Moo - Bomb", d: "صدر فراخ مقلي مع بيف مدخن وجبنة وصوص المحل.", price: 290 },
    { id: "c3", ar: "ديناميت تشيكن برجر", en: "Dynamite Chicken Burger", d: "فراخ مقلي بجبنة وصوص ديناميت حار.", price: 280 },
    { id: "c4", ar: "بافلو تشيكن", en: "Buffalo Chicken", d: "فراخ مقلي بصوص بافلو وجبنة أمريكاني.", price: 280 },
    { id: "c5", ar: "ترافل تشيكن برجر", en: "Truffle Chicken Burger", d: "فراخ مقلي بجبنة ومايونيز ترافل.", price: 330 },
    { id: "c6", ar: "تشيكن تندرز", en: "Chicken Tenders", d: "قطع فراخ طرية بالصوص اللي تختاره.", price: 270 }
  ]},
  { id: "sides", ar: "أطباق جانبية", en: "Sides", items: [
    { id: "s1", ar: "بطاطس مقلية", en: "French Fries", d: "بطاطس ذهبية مقرمشة.", price: 90 },
    { id: "s2", ar: "حلقات بصل", en: "Onion Rings", d: "حلقات بصل مقرمشة.", price: 110 },
    { id: "s3", ar: "تشيز فرايز", en: "Cheese Fries", d: "بطاطس مغطاة بصوص الجبنة السايح.", price: 160 },
    { id: "s4", ar: "موتزاريلا ستيكس", en: "Mozzarella Sticks", d: "أصابع موتزاريلا مقرمشة.", price: 180 },
    { id: "s5", ar: "لودد فرايز", en: "Loaded Fries", d: "بطاطس بالجبنة والصوصات والإضافات.", price: 200 },
    { id: "s6", ar: "تشيكن بايتس", en: "Chicken Bites", d: "قطع فراخ صغيرة بالصوص اللي تختاره.", price: 250 },
    { id: "s7", ar: "تشيكن وينجز", en: "Chicken Wings", d: "٣٨٠ جرام — مش أقل من ٨ قطع وينجز مقرمشة.", price: 250 },
    { id: "s8", ar: "تشيكن تندرز (طبق)", en: "Original Chicken Tenders", d: "استربس فراخ مقرمشة بتتبيلة المحل.", price: 250 }
  ]},
  { id: "sweet", ar: "حلويات", en: "Dessert", items: [
    { id: "w1", ar: "شوكو فرايز", en: "Momo's Choco French Fries", d: "بطاطس بالقرفة والسكر والشوكولاتة.", price: 150 }
  ]},
  { id: "drinks", ar: "مشروبات", en: "Drinks", items: [
    { id: "d1", ar: "بيبسي", en: "Pepsi Cola", d: "مشروب غازي.", price: 40 },
    { id: "d2", ar: "ريد بُل", en: "Red Bull", d: "مشروب طاقة.", price: 120 },
    { id: "d3", ar: "مياه", en: "Water (Small)", d: "مياه معدنية صغيرة.", price: 30 },
    { id: "d4", ar: "سودا", en: "Soda", d: "مشروب غازي.", price: 40 }
  ]},
  { id: "extra", ar: "إضافات وصوصات", en: "Extras & Sauces", items: [
    { id: "e1", ar: "صوص موموز", en: "Momo's Sauce", d: "", price: 40 },
    { id: "e2", ar: "صوص باربكيو", en: "BBQ", d: "", price: 40 },
    { id: "e3", ar: "صوص ديناميت", en: "Dynam Sauce", d: "", price: 40 },
    { id: "e4", ar: "صوص بافلو", en: "Buffalo Sauce", d: "", price: 40 },
    { id: "e5", ar: "صوص هاني سيراشا", en: "Honey Sriracha Sauce", d: "", price: 60 },
    { id: "e6", ar: "مايونيز ترافل", en: "Truffle Mayo", d: "", price: 80 },
    { id: "e7", ar: "صوص شيدر", en: "Cheddar Cheese Sauce", d: "", price: 60 },
    { id: "e8", ar: "بصل كراميل", en: "Caramelized Onions", d: "", price: 30 },
    { id: "e9", ar: "مخلل أمريكاني", en: "American Pickles", d: "", price: 30 }
  ]}
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lang = () => document.documentElement.dataset.lang;
const money = n => new Intl.NumberFormat("en-US").format(n) + (lang() === "ar" ? " ج.م" : " EGP");

let cart = [];
try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }
let cat = "all", q = "";
const find = id => { for (const s of MENU) { const i = s.items.find(x => x.id === id); if (i) return i; } return null; };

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
    box.innerHTML = `<div class="sec-h"><h3>${lang() === "ar" ? sec.ar : sec.en}</h3><span>${lang() === "ar" ? sec.en : sec.ar}</span></div>`;
    items.forEach((it, i) => {
      const row = document.createElement("article");
      row.className = "row";
      const priceHtml = it.ask
        ? `<span class="ask">${lang() === "ar" ? "السعر عند الاختيار" : "price on choice"}</span>`
        : `<span class="amt" dir="ltr">${it.price}<small>${lang() === "ar" ? " ج.م" : " EGP"}</small></span>
           <button class="add" type="button" aria-label="أضف">+</button>`;
      row.innerHTML = `
        <span class="ix">${String(i + 1).padStart(2, "0")}</span>
        <div><h4>${lang() === "ar" ? it.ar : it.en}</h4><div class="lat">${lang() === "ar" ? it.en : it.ar}</div>${it.d ? `<p>${it.d}</p>` : ""}</div>
        <div class="pr">${priceHtml}</div>`;
      const btn = $(".add", row);
      if (btn) btn.addEventListener("click", () => add(it));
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
  [{ id: "all", ar: "كل المنيو", en: "Everything" }, ...MENU].forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = lang() === "ar" ? c.ar : c.en;
    if (c.id === cat) b.classList.add("on");
    b.addEventListener("click", () => { cat = c.id; renderChips(); renderMenu(); });
    box.appendChild(b);
  });
}

function add(it) {
  const l = cart.find(x => x.id === it.id);
  if (l) l.qty++; else cart.push({ id: it.id, qty: 1 });
  save(); openPanel();
}
function save() { localStorage.setItem(KEY, JSON.stringify(cart)); paint(); }
const total = () => cart.reduce((s, l) => { const it = find(l.id); return it && it.price ? s + it.price * l.qty : s; }, 0);
const count = () => cart.reduce((n, l) => n + l.qty, 0);

function paint() {
  const box = $("#lines");
  box.innerHTML = "";
  cart.forEach(l => {
    const it = find(l.id);
    if (!it) return;
    const row = document.createElement("div");
    row.className = "line";
    row.innerHTML = `<div><div class="nm">${lang() === "ar" ? it.ar : it.en}</div><div class="sz" dir="ltr">${it.price} ${lang() === "ar" ? "ج.م" : "EGP"}</div></div>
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
  $("#bar").classList.toggle("show", n > 0 && !$("#panel").classList.contains("open"));
}

function openPanel() {
  $("#panel").classList.add("open");
  $("#panel").setAttribute("aria-hidden", "false");
  $("#scrim").classList.add("on");
  $("#bar").classList.remove("show");
  document.body.style.overflow = "hidden";
}
function closePanel() {
  $("#panel").classList.remove("open");
  $("#panel").setAttribute("aria-hidden", "true");
  $("#scrim").classList.remove("on");
  document.body.style.overflow = "";
  paint();
}

function summary() {
  const f = new FormData($("#order"));
  const ar = lang() === "ar";
  const rows = cart.map(l => { const it = find(l.id); return `• ${ar ? it.ar : it.en} × ${l.qty} = ${it.price * l.qty}`; });
  const out = [ar ? "طلب موموز برجر" : "Momo's Burger order", ...rows,
    `${ar ? "الإجمالي" : "Total"}: ${total()} ${ar ? "ج.م" : "EGP"}`, ""];
  const add = (k, label) => { const v = (f.get(k) || "").toString().trim(); if (v) out.push(`${label}: ${v}`); };
  add("name", ar ? "الاسم" : "Name");
  add("phone", ar ? "الموبايل" : "Phone");
  add("addr", ar ? "العنوان" : "Address");
  add("notes", ar ? "ملاحظات" : "Notes");
  return out.join("\n");
}

document.addEventListener("DOMContentLoaded", () => {
  renderChips(); renderMenu(); paint();
  $("#q").addEventListener("input", e => { q = e.target.value.trim().toLowerCase(); renderMenu(); });
  $("#cartBtn").addEventListener("click", openPanel);
  $("#barOpen").addEventListener("click", openPanel);
  $("#closePanel").addEventListener("click", closePanel);
  $("#scrim").addEventListener("click", closePanel);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closePanel(); });

  $("#copyBtn").addEventListener("click", async () => {
    const txt = summary();
    try { await navigator.clipboard.writeText(txt); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    const b = $("#copyBtn"), old = b.innerHTML;
    b.innerHTML = lang() === "ar" ? "اتنسخ ✓" : "Copied ✓";
    setTimeout(() => { b.innerHTML = old; }, 1500);
  });

  const t = localStorage.getItem("momos-theme");
  if (t) document.documentElement.dataset.theme = t;
  $("#themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("momos-theme", next);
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
