/* Challenge Burger (Fuel Up) — menu, cart, order summary */
const PHONE = "01500900552";
const PHONE_INTL = "+201500900552";
const KEY = "challenge-cart-v1";

const MENU = [
  { id: "beef", ar: "برجر لحمة", en: "Beef Burger", items: [
    { id: "b1", ar: "سنجل تشيز برجر", en: "Single Cheese Burger", d: "سماش أنجوس، جبنة أمريكاني، كاتشب ومستردة ومخلل وبصل.", price: 120 },
    { id: "b2", ar: "دبل تشيز برجر", en: "Double Cheese Burger", d: "دبل سماش أنجوس بجبنة أمريكاني، كاتشب ومستردة ومخلل وبصل.", price: 200 },
    { id: "b3", ar: "تريبل تشيز برجر", en: "Triple Cheese Burger", d: "تلات باتيز سماش أنجوس بجبنة أمريكاني، كاتشب ومستردة ومخلل وبصل.", price: 270 },
    { id: "b4", ar: "سنجل ترافل ماشروم", en: "Single Truffle Mushroom", d: "سماش أنجوس بجبنة أمريكاني ومشروم ومايونيز ترافل.", price: 140 },
    { id: "b5", ar: "دبل ترافل ماشروم", en: "Double Truffle Mushroom", d: "دبل سماش أنجوس بجبنة أمريكاني ومشروم ومايونيز ترافل.", price: 235 },
    { id: "b6", ar: "تريبل ترافل ماشروم", en: "Triple Truffle Mushroom", d: "تلات باتيز سماش أنجوس بجبنة أمريكاني ومشروم ومايونيز ترافل.", price: 300 }
  ]},
  { id: "chicken", ar: "برجر فراخ", en: "Chicken Burger", items: [
    { id: "c1", ar: "تشيكن جريل برجر", en: "Chicken Grill Burger", d: "صدر فراخ مشوي مع الجبنة والصوص والخس والطماطم.", price: 200 }
  ]},
  { id: "fries", ar: "فرايز", en: "Fries", items: [
    { id: "f1", ar: "فرايز", en: "Fries", d: "بطاطس مقرمشة.", price: 50 },
    { id: "f2", ar: "تشيز فرايز", en: "Cheese Fries", d: "بطاطس بصوص الجبنة وهالابينو.", price: 75 },
    { id: "f3", ar: "لودد بيف فرايز", en: "Loaded Beef Fries", d: "بطاطس بباتي سماش أنجوس وجبنة وهالابينو.", price: 150 }
  ]},
  { id: "apps", ar: "مقبلات", en: "Appetizers", items: [
    { id: "a1", ar: "مكس ابيتيزر", en: "Mix Appetizer", d: "موتزاريلا ستيكس وحلقات جبنة وقطع فراخ.", price: 140 }
  ]},
  { id: "sauces", ar: "صوصات", en: "Sauces", items: [
    { id: "s1", ar: "سويت شيلي", en: "Sweet Chili", d: "", price: 10 },
    { id: "s2", ar: "ديناميت", en: "Dynamite", d: "", price: 13 },
    { id: "s3", ar: "لودد ايلاند", en: "Loaded Island", d: "", price: 10 },
    { id: "s4", ar: "رانش", en: "Ranch", d: "", price: 13 },
    { id: "s5", ar: "هالابينو", en: "Jalapeno", d: "", price: 30 },
    { id: "s6", ar: "تشيز صوص", en: "Cheese Sauce", d: "", price: 25 }
  ]},
  { id: "drinks", ar: "مشروبات", en: "Drinks", items: [
    { id: "d1", ar: "درينك", en: "Soft Drink", d: "مشروب غازي.", price: 25 },
    { id: "d2", ar: "مياه", en: "Water", d: "مياه معدنية.", price: 15 }
  ]},
  { id: "extras", ar: "إضافات وكومبو", en: "Extras & Combos", items: [
    { id: "e1", ar: "اكسترا تشيز", en: "Extra Cheese", d: "سلايس جبنة زيادة.", price: 15 },
    { id: "e2", ar: "كومبو فرايز + درينك", en: "Fries + Drink Combo", d: "بطاطس ومشروب غازي مع بعض.", price: 70 }
  ]}
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lang = () => document.documentElement.dataset.lang;
const money = n => new Intl.NumberFormat("en-US").format(n) + (lang() === "ar" ? " ج.م" : " EGP");

let cart = [];
try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { cart = []; }
let cat = "all", q = "";

function card(it) {
  const el = document.createElement("article");
  el.className = "card";
  el.innerHTML = `
    <h4>${lang() === "ar" ? it.ar : it.en}</h4>
    <div class="lat">${lang() === "ar" ? it.en : it.ar}</div>
    ${it.d ? `<p>${it.d}</p>` : "<p></p>"}
    <div class="row"><span class="pz" dir="ltr">${it.price}<small>${lang() === "ar" ? "ج.م" : "EGP"}</small></span><button class="add" type="button" aria-label="أضف">+</button></div>`;
  $(".add", el).addEventListener("click", () => { add(it); });
  return el;
}

function renderMenu() {
  const wrap = $("#sections");
  wrap.innerHTML = "";
  let n = 0;
  MENU.forEach(sec => {
    if (cat !== "all" && cat !== sec.id) return;
    const items = sec.items.filter(it => !q || (it.ar + " " + it.en + " " + (it.d || "")).toLowerCase().includes(q));
    if (!items.length) return;
    const b = document.createElement("section");
    b.className = "sec";
    b.innerHTML = `<h3>${lang() === "ar" ? sec.ar : sec.en}</h3>`;
    const g = document.createElement("div");
    g.className = "grid";
    items.forEach(it => { g.appendChild(card(it)); n++; });
    b.appendChild(g);
    wrap.appendChild(b);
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
  [{ id: "all", ar: "الكل", en: "ALL" }, ...MENU].forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = lang() === "ar" ? c.ar : c.en;
    if (c.id === cat) b.classList.add("on");
    b.addEventListener("click", () => { cat = c.id; renderChips(); renderMenu(); });
    box.appendChild(b);
  });
}

const find = id => { for (const s of MENU) { const i = s.items.find(x => x.id === id); if (i) return i; } return null; };
function add(it) {
  const l = cart.find(x => x.id === it.id);
  if (l) l.qty++; else cart.push({ id: it.id, qty: 1 });
  save(); openPanel();
}
function save() { localStorage.setItem(KEY, JSON.stringify(cart)); paint(); }
const total = () => cart.reduce((s, l) => { const it = find(l.id); return it ? s + it.price * l.qty : s; }, 0);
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
  $("#dockCount").textContent = n;
  $("#dockTotal").textContent = money(t);
  $("#dock").classList.toggle("show", n > 0 && !$("#panel").classList.contains("open"));
}

function openPanel() {
  $("#panel").classList.add("open");
  $("#panel").setAttribute("aria-hidden", "false");
  $("#scrim").classList.add("on");
  $("#dock").classList.remove("show");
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
  const out = [ar ? "طلب تشالنج برجر (فيول أب)" : "Challenge Burger order", ...rows,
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
  $("#dockOpen").addEventListener("click", openPanel);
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

  const savedTheme = localStorage.getItem("challenge-theme");
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;
  $("#themeBtn").addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("challenge-theme", next);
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
