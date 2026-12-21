/* Flippin Burger — menu, cart, order summary */
const PHONE = "01126061711";
const PHONE_INTL = "+201126061711";
const STORE_KEY = "flippin-cart-v1";

const MENU = [
  { id: "beef", ar: "برجر لحمة", en: "Beef Burger", items: [
    { id: "b1", ar: "كاراميلايزد كرايم برجر", en: "Caramelized Crime Burger",
      d: "باتي أنجوس مع بصل كراميل، بيكون مقرمش، جبنة سايحة وصوص باربكيو مدخّن في عيش بطاطس.",
      sizes: [["٢٥٠", 250], ["٣٥٠", 350]] },
    { id: "b2", ar: "تشيزي تويست برجر", en: "Cheesy Twist Burger",
      d: "باتي لحمة بصوص Big Tasty وشيتوس مجروش وجبنة سايحة في عيش بطاطس مقرمش.",
      sizes: [["٢٣٠", 230], ["٣٣٠", 330]] },
    { id: "b3", ar: "رويال برجر بالجبنة", en: "Royale Burger with Cheese",
      d: "باتي ١٤٠ جم، جبنة شيدر حمراء، خس وطماطم وبصل وصوص ثاوزند آيلاند.",
      sizes: [["٢٢٠", 220], ["٣٠٠", 300]] }
  ]},
  { id: "chicken", ar: "برجر فراخ", en: "Chicken Burger", items: [
    { id: "c1", ar: "فينجر ليكين برجر", en: "Finger Lickin Burger",
      d: "صدر فراخ مقلي مقرمش مع رانتش وباربكيو وسلطة طازة وجبنة.",
      sizes: [["٢٣٠", 230], ["٣٣٠", 330]] },
    { id: "c2", ar: "جريلد جود فيلاز برجر", en: "Grilled Good Fellas Burger",
      d: "نفس البرجر بس الفراخ مشوية بدل المقلية — أخف وبنفس الطعم.",
      sizes: [["٢٠٠", 200], ["٢٩٠", 290]] }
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
  { id: "drinks", ar: "مشروبات", en: "Soft Drinks", items: [
    { id: "d1", ar: "مياه معدنية", en: "Mineral Water", d: "", price: 15 },
    { id: "d2", ar: "في كولا", en: "V Cola", d: "", price: 30 }
  ]}
];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lang = () => document.documentElement.dataset.lang;
const money = n => new Intl.NumberFormat("en-US").format(n) + (lang() === "ar" ? " ج.م" : " EGP");

let cart = [];
try { cart = JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { cart = []; }
let activeCat = "all";
let query = "";

/* ---------- render menu ---------- */
function itemCard(it) {
  const card = document.createElement("article");
  card.className = "card";
  card.dataset.name = (it.ar + " " + it.en).toLowerCase();
  const title = lang() === "ar" ? it.ar : it.en;
  const sub = lang() === "ar" ? it.en : it.ar;
  let sizesHtml = "";
  if (it.sizes) {
    sizesHtml = `<div class="sizes">` + it.sizes.map((s, i) =>
      `<button type="button" data-size="${i}" class="${i === 0 ? "on" : ""}">${s[0]}</button>`).join("") + `</div>`;
  }
  const priceHtml = it.sizes
    ? `<span class="price">${lang() === "ar" ? `من ${it.sizes[0][0]} لـ ${it.sizes[it.sizes.length - 1][0]}` : `from ${it.sizes[0][0]} to ${it.sizes[it.sizes.length - 1][0]}`} <small>${lang() === "ar" ? "حسب الحجم" : "by size"}</small></span>`
    : `<span class="price" dir="ltr">${it.price} <small>${lang() === "ar" ? "ج.م" : "EGP"}</small></span>`;
  card.innerHTML = `
    <h4>${title}</h4>
    <div class="en-name">${sub}</div>
    ${it.d ? `<p>${it.d}</p>` : `<p></p>`}
    ${sizesHtml}
    <div class="foot">${priceHtml}<button class="add" type="button" aria-label="أضف">+</button></div>`;
  const sizeBtns = $$(".sizes button", card);
  sizeBtns.forEach(b => b.addEventListener("click", () => {
    sizeBtns.forEach(x => x.classList.remove("on"));
    b.classList.add("on");
  }));
  $(".add", card).addEventListener("click", () => {
    const idx = sizeBtns.findIndex(b => b.classList.contains("on"));
    const size = it.sizes ? Math.max(0, idx) : 0;
    addToCart(it, size);
  });
  return card;
}

function renderMenu() {
  const wrap = $("#sections");
  wrap.innerHTML = "";
  let shown = 0;
  MENU.forEach(sec => {
    if (activeCat !== "all" && activeCat !== sec.id) return;
    const items = sec.items.filter(it => {
      if (!query) return true;
      const hay = (it.ar + " " + it.en + " " + (it.d || "")).toLowerCase();
      return hay.includes(query);
    });
    if (!items.length) return;
    const block = document.createElement("section");
    block.className = "sec";
    block.innerHTML = `<h3>${lang() === "ar" ? sec.ar : sec.en}<em>${lang() === "ar" ? sec.en : sec.ar}</em></h3>`;
    const grid = document.createElement("div");
    grid.className = "grid";
    items.forEach(it => { grid.appendChild(itemCard(it)); shown++; });
    block.appendChild(grid);
    wrap.appendChild(block);
  });
  if (!shown) {
    const p = document.createElement("p");
    p.className = "no-res";
    p.textContent = lang() === "ar" ? "مفيش صنف بالاسم ده." : "Nothing matches that.";
    wrap.appendChild(p);
  }
}

function renderChips() {
  const box = $("#chips");
  box.innerHTML = "";
  const cats = [{ id: "all", ar: "الكل", en: "All" }, ...MENU.map(s => ({ id: s.id, ar: s.ar, en: s.en }))];
  cats.forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = lang() === "ar" ? c.ar : c.en;
    if (c.id === activeCat) b.classList.add("on");
    b.addEventListener("click", () => { activeCat = c.id; renderChips(); renderMenu(); });
    box.appendChild(b);
  });
}

/* ---------- cart ---------- */
function findItem(id) {
  for (const s of MENU) { const it = s.items.find(i => i.id === id); if (it) return it; }
  return null;
}
function unitPrice(it, size) {
  return it.sizes ? it.sizes[size][1] : it.price;
}
function sizeLabel(it, size) {
  return it.sizes ? it.sizes[size][0] : "";
}
function addToCart(it, size) {
  const key = it.id + ":" + size;
  const line = cart.find(l => l.key === key);
  if (line) line.qty++;
  else cart.push({ key, id: it.id, size, qty: 1 });
  save();
  openCart();
}
function save() {
  localStorage.setItem(STORE_KEY, JSON.stringify(cart));
  paintCart();
}
function total() {
  return cart.reduce((sum, l) => {
    const it = findItem(l.id);
    return it ? sum + unitPrice(it, l.size) * l.qty : sum;
  }, 0);
}
function count() { return cart.reduce((n, l) => n + l.qty, 0); }

function paintCart() {
  const lines = $("#lines");
  lines.innerHTML = "";
  cart.forEach(l => {
    const it = findItem(l.id);
    if (!it) return;
    const row = document.createElement("div");
    row.className = "line";
    const nm = lang() === "ar" ? it.ar : it.en;
    row.innerHTML = `
      <div><div class="nm">${nm}</div><div class="sz" dir="ltr">${unitPrice(it, l.size)} ${lang() === "ar" ? "ج.م" : "EGP"}</div></div>
      <div class="rt">
        <div class="qty"><button type="button" data-a="minus">−</button><b>${l.qty}</b><button type="button" data-a="plus">+</button></div>
        <button class="rm" type="button" data-a="rm">${lang() === "ar" ? "شيل" : "remove"}</button>
      </div>`;
    $("[data-a=minus]", row).addEventListener("click", () => { l.qty--; if (l.qty <= 0) cart = cart.filter(x => x !== l); save(); });
    $("[data-a=plus]", row).addEventListener("click", () => { l.qty++; save(); });
    $("[data-a=rm]", row).addEventListener("click", () => { cart = cart.filter(x => x !== l); save(); });
    lines.appendChild(row);
  });
  const n = count(), t = total();
  $("#empty").style.display = n ? "none" : "block";
  $("#total").textContent = money(t);
  $("#cartCount").textContent = n;
  $("#barCount").textContent = n;
  $("#barTotal").textContent = money(t);
  $("#stickyBar").classList.toggle("show", n > 0 && !$("#drawer").classList.contains("open"));
  $("#callBtn").href = "tel:" + PHONE_INTL;
}

/* ---------- drawer ---------- */
function openCart() {
  $("#drawer").classList.add("open");
  $("#drawer").setAttribute("aria-hidden", "false");
  $("#scrim").classList.add("on");
  $("#stickyBar").classList.remove("show");
  document.body.style.overflow = "hidden";
}
function closeCart() {
  $("#drawer").classList.remove("open");
  $("#drawer").setAttribute("aria-hidden", "true");
  $("#scrim").classList.remove("on");
  document.body.style.overflow = "";
  paintCart();
}

/* ---------- summary ---------- */
function summaryText() {
  const f = new FormData($("#order"));
  const ar = lang() === "ar";
  const lines = cart.map(l => {
    const it = findItem(l.id);
    const nm = ar ? it.ar : it.en;
    const sz = it.sizes ? ` (${sizeLabel(it, l.size)})` : "";
    return `• ${nm}${sz} × ${l.qty} = ${unitPrice(it, l.size) * l.qty}`;
  });
  const head = ar ? "طلب فليبن برجر" : "Flippin Burger order";
  const name = (f.get("name") || "").toString().trim();
  const phone = (f.get("phone") || "").toString().trim();
  const addr = (f.get("addr") || "").toString().trim();
  const notes = (f.get("notes") || "").toString().trim();
  const out = [head, ...lines, `${ar ? "الإجمالي" : "Total"}: ${total()} ${ar ? "ج.م" : "EGP"}`, ""];
  if (name) out.push(`${ar ? "الاسم" : "Name"}: ${name}`);
  if (phone) out.push(`${ar ? "الموبايل" : "Phone"}: ${phone}`);
  if (addr) out.push(`${ar ? "العنوان" : "Address"}: ${addr}`);
  if (notes) out.push(`${ar ? "ملاحظات" : "Notes"}: ${notes}`);
  return out.join("\n");
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderChips();
  renderMenu();
  paintCart();

  $("#q").addEventListener("input", e => { query = e.target.value.trim().toLowerCase(); renderMenu(); });
  $("#cartBtn").addEventListener("click", openCart);
  $("#barOpen").addEventListener("click", openCart);
  $("#closeCart").addEventListener("click", closeCart);
  $("#scrim").addEventListener("click", closeCart);
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeCart(); });

  $("#copyBtn").addEventListener("click", async () => {
    const txt = summaryText();
    try { await navigator.clipboard.writeText(txt); }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = txt; document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
    }
    const b = $("#copyBtn");
    const old = b.innerHTML;
    b.innerHTML = lang() === "ar" ? "اتنسخ ✓" : "Copied ✓";
    setTimeout(() => { b.innerHTML = old; }, 1600);
  });
  $("#callBtn").addEventListener("click", () => { $("#order").reportValidity?.(); });

  $("#themeBtn").addEventListener("click", () => {
    const cur = document.documentElement.dataset.theme;
    document.documentElement.dataset.theme = cur === "dark" ? "light" : "dark";
    localStorage.setItem("flippin-theme", document.documentElement.dataset.theme);
  });
  const savedTheme = localStorage.getItem("flippin-theme");
  if (savedTheme) document.documentElement.dataset.theme = savedTheme;

  $("#langBtn").addEventListener("click", () => {
    const next = lang() === "ar" ? "en" : "ar";
    document.documentElement.dataset.lang = next;
    document.documentElement.lang = next === "ar" ? "ar-EG" : "en";
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    $("#langBtn").textContent = next === "ar" ? "EN" : "ع";
    renderChips(); renderMenu(); paintCart();
  });
});
