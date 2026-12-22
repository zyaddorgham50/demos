/* Challenge Burger (Fuel Up) — menu, cart, order summary */
const PHONE_INTL = "+201500900552";
const KEY = "challenge-cart-v1";
const LKEY = "challenge-lang";
const TKEY = "challenge-theme";

const MENU = [
  { id: "sig", chipAr: "سيجنتشر", chipEn: "Signature", img: "media/s1.webp", imgAlt: "برجر لحمة سماش على عيش بريوش", ar: "سيجنتشر برجر", en: "Signature Burger", items: [
    { id: "s1", ar: "سنجل تشيز برجر", en: "Single Cheese Burger", arD: "سماش أنجوس، جبنة أمريكاني، كاتشب ومستردة ومخلل وبصل.", enD: "Angus smash, American cheese, ketchup, mustard, pickles, onion.", price: 120 },
    { id: "s2", ar: "دبل تشيز برجر", en: "Double Cheese Burger", arD: "باتين سماش أنجوس بجبنة أمريكاني، كاتشب ومستردة ومخلل وبصل.", enD: "Two Angus smash patties, American cheese, ketchup, mustard, pickles, onion.", price: 200 },
    { id: "s3", ar: "تريبل تشيز برجر", en: "Triple Cheese Burger", arD: "تلات باتيز سماش أنجوس بجبنة أمريكاني، كاتشب ومستردة ومخلل وبصل.", enD: "Three Angus smash patties, American cheese, ketchup, mustard, pickles, onion.", price: 270 }
  ]},
  { id: "truffle", chipAr: "ترافل", chipEn: "Truffle", img: "media/s2.webp", imgAlt: "برجر بصوص الترافل المشروم", ar: "ترافل مشروم", en: "Truffle Mushroom", items: [
    { id: "t1", ar: "سنجل ترافل مشروم", en: "Single Truffle Mushroom", arD: "سماش أنجوس وجبنة أمريكاني وصوص ترافل مشروم.", enD: "Angus smash, American cheese, truffle mushroom sauce.", price: 140 },
    { id: "t2", ar: "دبل ترافل مشروم", en: "Double Truffle Mushroom", arD: "باتين سماش أنجوس وجبنة أمريكاني وصوص ترافل مشروم.", enD: "Two Angus smash patties, American cheese, truffle mushroom sauce.", price: 235 },
    { id: "t3", ar: "تريبل ترافل مشروم", en: "Triple Truffle Mushroom", arD: "تلات باتيز سماش أنجوس وجبنة أمريكاني وصوص ترافل مشروم.", enD: "Three Angus smash patties, American cheese, truffle mushroom sauce.", price: 300 }
  ]},
  { id: "chicken", chipAr: "فراخ", chipEn: "Chicken", img: "media/s3.webp", imgAlt: "برجر فراخ على الجريل", ar: "برجر فراخ", en: "Chicken Burger", items: [
    { id: "c1", ar: "تشيكن جريل برجر", en: "Chicken Grill Burger", arD: "برجر فراخ على الجريل.", enD: "Grilled chicken burger.", price: 200 }
  ]},
  { id: "items", chipAr: "سايد", chipEn: "Sides+", img: "media/s4.webp", imgAlt: "بطاطس مقلية وعلبة تشالنج برجر", ar: "سايد آيتيمز", en: "Side Items", items: [
    { id: "i1", ar: "تشيز فرايز", en: "Cheese Fries", arD: "بطاطس بصوص الجبنة وهالابينو.", enD: "Fries, cheese sauce, jalapeno.", price: 75 },
    { id: "i2", ar: "لودد بيف فرايز", en: "Loaded Beef Fries", arD: "بطاطس بباتي سماش وجبنة وهالابينو.", enD: "Smash beef patty, fries, cheese, jalapeno.", price: 150 },
    { id: "i3", ar: "مكس ابيتيزر", en: "Mix Appetizer", arD: "موتزاريلا ستيكس وحلقات جبنة وقطع فراخ وهالابينو وصوص باربكيو.", enD: "Mozzarella sticks, cheese rings, chicken tenders, jalapeno, BBQ sauce.", price: 140 }
  ]},
  { id: "sauces", chipAr: "صوصات", chipEn: "Sauces", img: "media/s5.webp", imgAlt: "صوصات تشالنج برجر", ar: "صوصات", en: "Sauces", items: [
    { id: "a1", ar: "سويت شيلي", en: "Sweet Chili", arD: "", enD: "", price: 10 },
    { id: "a2", ar: "ديناميت", en: "Dynamite", arD: "", enD: "", price: 13 },
    { id: "a3", ar: "لودد آيلاند", en: "Loaded Island", arD: "", enD: "", price: 10 },
    { id: "a4", ar: "رانش", en: "Ranch", arD: "", enD: "", price: 13 },
    { id: "a5", ar: "هالابينو", en: "Jalapeno", arD: "", enD: "", price: 30 },
    { id: "a6", ar: "تشيز صوص", en: "Cheese Sauce", arD: "", enD: "", price: 25 }
  ]},
  { id: "sides", chipAr: "بطاطس", chipEn: "Fries", img: "media/s6c.webp", imgAlt: "بطاطس مقلية في علبة كرتون بسيطة", ar: "بطاطس ومشروبات", en: "Sides & Drinks", items: [
    { id: "d1", ar: "فرايز", en: "Fries", arD: "بطاطس مقرمشة.", enD: "Crispy fries.", price: 50 },
    { id: "d2", ar: "درينك", en: "Soft Drink", arD: "مشروب غازي.", enD: "Soft drink.", price: 25 },
    { id: "d3", ar: "مياه", en: "Water", arD: "مياه معدنية.", enD: "Mineral water.", price: 15 },
    { id: "d4", ar: "اكسترا تشيز", en: "Extra Cheese", arD: "سلايس جبنة زيادة.", enD: "Extra slice of cheese.", price: 15 }
  ]},
  { id: "combo", chipAr: "كومبو", chipEn: "Combo", img: "media/s7.webp", imgAlt: "وجبة كومبو برجر وبطاطس", ar: "كومبو", en: "Combo", items: [
    { id: "m1", ar: "فرايز + درينك", en: "Fries + Drink", arD: "بطاطس ومشروب غازي مع بعض.", enD: "Fries and a soft drink together.", price: 70 }
  ]}
];

const I18N = {
  en: {
    skip: "Skip to menu", brandSub: "Burger · New Cairo",
    navMenu: "Menu", navVideos: "Videos", navReviews: "Reviews", navVisit: "Find us", cart: "Cart",
    heroEyebrow: "New Cairo · by the Police Academy",
    heroH1a: "Smash burgers", heroH1b: "simple, fresh, done right.",
    heroLead: "Angus beef smashed on a hot griddle, American cheese melting over it, soft brioche bun. Open every day from noon until 3 AM.",
    ctaMenu: "Order from the menu", ctaCall: "Call the shop",
    fact1b: "Noon – 3 AM", fact1s: "Every day, all week",
    fact2b: "Delivery & pickup", fact2s: "Build the order here",
    fact3b: "Angus smash", fact3s: "Smashed to order",
    menuEyebrow: "Menu", menuH2: "Everything on the griddle",
    menuSub: "21 items at the shop's published prices. Tap + next to any item to add it to the cart.",
    bandCap: "Orange boxes, smash burgers, hot fries. Every order is packed like this.",
    vidTag: "Sample video", vidCap: "15 seconds from the kitchen. This player takes the shop's own video at handover.",
    vidEyebrow: "Shop videos", vidH2: "See the burger being made",
    vidSub: "This is where the shop's own footage goes: the patty hitting the griddle, order time, and the burger being built.",
    st1b: "The beef gets smashed", st1s: "An Angus patty pressed on a hot griddle for that caramelised crust.",
    st2b: "The sandwich is built", st2s: "Cheese melting on the patty, pickles and onion, butter-toasted brioche.",
    st3b: "Wrapped and handed over hot", st3s: "Wrapped in paper, boxed in orange, out the door.",
    revEyebrow: "Customer reviews", revH2: "What people say",
    revPill: "Sample reviews — not real customer reviews",
    rev1: "“Best double cheese I've had in New Cairo. The beef is tender, the cheese melts, and the fries stay crunchy to the last bite.”",
    rev1n: "Ahmed M.",
    rev2: "“Arrived hot and the boxes were packed well. The truffle mushroom is something else.”", rev2n: "Mennah A.",
    rev3: "“Prices are clear on the menu and the portions are right. I'll order again.”", rev3n: "Karim S.",
    visitEyebrow: "Find us", visitH2: "Come by",
    addr: "First Settlement — Mostafa Kamel Axis, past the Police Academy wall, New Cairo.",
    iAddr: "Address", iAddrV: "Mostafa Kamel Axis, past the Police Academy wall, New Cairo",
    iPhone: "Phone", iHours: "Hours", iHoursV: "Every day, noon until 3 AM",
    ctaMap: "Open in Maps", mapPin: "Challenge Burger", mapCap: "© OpenStreetMap",
    ftDesc: "Angus smash burgers and fried chicken in New Cairo. Full menu with prices on this page; order by phone or at the shop.",
    ftMenu: "Menu", ftL1: "Signature burger", ftL2: "Truffle mushroom", ftL3: "Chicken burger", ftL4: "Fries & sauces",
    ftMore: "Page", ftContact: "Contact",
    ftNote: "Photos, video and reviews on this page are illustrative samples for the demo — they are replaced with the shop's own photos and real customer reviews at handover.",
    ftCopy: "© 2026 Challenge Burger (Fuel Up) — all rights reserved",
    total: "Total", dwNote: "No online payment. Build the order here, then send it to the shop by phone and they confirm with you.",
    toForm: "Continue with your details",
    fName: "Name", fPhone: "Phone", fPickup: "Pickup", fDelivery: "Delivery", fAddr: "Address",
    fNotes: "Notes (optional)", makeOrder: "Build the order summary", copy: "Copy order", callSend: "Call & send",
    backCart: "Back to cart",
    cur: "EGP", empty: "Your cart is empty.", emptyBtn: "Browse the menu",
    added: "Added to cart", removed: "Removed", copied: "Order copied",
    errName: "Please write your name.", errPhone: "Please write a correct Egyptian mobile number (11 digits).",
    errAddr: "Please write the delivery address.",
    sumTitle: "Challenge Burger order", sumMode: "Order type", sumPickup: "Pickup from the shop",
    sumDelivery: "Delivery", sumName: "Name", sumPhone: "Phone", sumAddr: "Address", sumNotes: "Notes",
    sumTotal: "Total", sumItems: "Items", sumCall: "Call 0150 090 0552 to send the order."
  }
};
const AR = {
  total: "الإجمالي", cur: "ج.م", empty: "السلة فاضية.", emptyBtn: "اتفرج على المنيو",
  added: "اتضاف للسلة", removed: "اتشال", copied: "تم النسخ",
  errName: "اكتب اسمك الأول.", errPhone: "اكتب رقم موبايل مصري صح (١١ رقم يبدأ بـ 01).",
  errAddr: "اكتب عنوان التوصيل.",
  sumTitle: "طلب تشالنج برجر", sumName: "الاسم", sumPhone: "التليفون", sumMode: "طريقة الطلب",
  sumPickup: "استلام من الفرع", sumDelivery: "توصيل", sumAddr: "العنوان", sumNotes: "ملاحظات",
  sumTotal: "الإجمالي", sumItems: "الأصناف", sumCall: "اتصل على 0150 090 0552 وقول الطلب."
};
const AR_DEFAULT = {};
document.querySelectorAll("[data-i18n]").forEach(el => { AR_DEFAULT[el.dataset.i18n] = el.innerHTML; });

let lang = localStorage.getItem(LKEY) === "en" ? "en" : "ar";
let cart = {};
try { cart = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { cart = {}; }
let mode = "pickup";

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const T = k => (lang === "en" ? (I18N.en[k] || AR_DEFAULT[k] || AR[k] || k) : (AR_DEFAULT[k] || AR[k] || k));
const cur = () => (lang === "en" ? "EGP" : "ج.م");
const allItems = () => MENU.flatMap(s => s.items);
const findItem = id => allItems().find(i => i.id === id);
const fmt = n => String(n);

/* ---------- menu render ---------- */
function renderMenu() {
  const chips = $("#chips");
  const body = $("#menuBody");
  chips.innerHTML = MENU.map((s, i) =>
    `<button class="chip${i === 0 ? " on" : ""}" type="button" data-go="${s.id}" role="tab">${lang === "en" ? s.chipEn : s.chipAr}</button>`
  ).join("");

  body.innerHTML = MENU.map((s, i) => `
    <section class="msec" id="sec-${s.id}" data-sec="${s.id}">
      <div class="msec-h">
        <span class="num">0${i + 1}</span>
        <h3>${lang === "en" ? s.en : s.ar}</h3>
        <span class="en">${lang === "en" ? s.ar : s.en}</span>
      </div>
      <div class="msec-fig"><img src="${s.img}" alt="${s.imgAlt}" loading="lazy" width="1000" height="562"></div>
      ${s.items.map(it => {
        const d = lang === "en" ? it.enD : it.arD;
        return `<div class="mrow">
          <div class="mrow-t">
            <b>${lang === "en" ? it.en : it.ar}</b>
            ${d ? `<i>${d}</i>` : ""}
          </div>
          <div class="mrow-r">
            <span class="price">${fmt(it.price)}<small>${cur()}</small></span>
            <button class="add" type="button" data-add="${it.id}" aria-label="${lang === "en" ? "Add" : "أضف"} ${lang === "en" ? it.en : it.ar}">+</button>
          </div>
        </div>`;
      }).join("")}
    </section>`).join("");

  chips.onclick = e => {
    const b = e.target.closest("[data-go]");
    if (!b) return;
    const sec = document.getElementById("sec-" + b.dataset.go);
    if (sec) {
      const off = document.querySelector(".hdr").offsetHeight + document.querySelector(".chips").offsetHeight + 12;
      const y = sec.getBoundingClientRect().top + window.scrollY - off;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
    chips.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === b));
  };
  body.onclick = e => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    addToCart(b.dataset.add);
  };
  observeSections();
}

function observeSections() {
  const secs = $$(".msec");
  if (!("IntersectionObserver" in window) || !secs.length) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.dataset.sec;
      $$(".chip").forEach(c => c.classList.toggle("on", c.dataset.go === id));
    });
  }, { rootMargin: "-140px 0px -70% 0px", threshold: 0 });
  secs.forEach(s => io.observe(s));
}

/* ---------- cart ---------- */
function save() { localStorage.setItem(KEY, JSON.stringify(cart)); }
function count() { return Object.values(cart).reduce((a, b) => a + b, 0); }
function total() { return Object.entries(cart).reduce((s, [id, q]) => s + (findItem(id)?.price || 0) * q, 0); }

function addToCart(id) {
  cart[id] = (cart[id] || 0) + 1;
  save(); paintCart(); toast(`${T("added")} · ${lang === "en" ? findItem(id).en : findItem(id).ar}`);
}
function setQty(id, q) {
  if (q <= 0) delete cart[id]; else cart[id] = q;
  save(); paintCart();
}
function paintCart() {
  const n = count();
  const badge = $("#cnt");
  badge.textContent = n;
  badge.classList.toggle("zero", n === 0);
  $("#total").textContent = `${total()} ${cur()}`;

  const body = $("#cartBody");
  const ids = Object.keys(cart);
  if (!ids.length) {
    body.innerHTML = `<div class="dw-empty"><p>${T("empty")}</p>
      <button class="btn btn-g" type="button" id="goMenu">${T("emptyBtn")}</button></div>`;
    $("#goMenu").onclick = () => { closeCart(); document.getElementById("menu").scrollIntoView({ behavior: "smooth" }); };
    $("#toForm").hidden = true;
    return;
  }
  $("#toForm").hidden = false;
  body.innerHTML = ids.map(id => {
    const it = findItem(id); if (!it) return "";
    return `<div class="citem">
      <div>
        <b>${lang === "en" ? it.en : it.ar}</b>
        <div class="p">${it.price * cart[id]} ${cur()}</div>
      </div>
      <div class="qty">
        <button type="button" data-q="${id}" data-d="-1" aria-label="minus">−</button>
        <span>${cart[id]}</span>
        <button type="button" data-q="${id}" data-d="1" aria-label="plus">+</button>
      </div>
      <button class="rm" type="button" data-rm="${id}">${lang === "en" ? "Remove" : "شيل من السلة"}</button>
    </div>`;
  }).join("");
  body.onclick = e => {
    const q = e.target.closest("[data-q]");
    if (q) { setQty(q.dataset.q, (cart[q.dataset.q] || 0) + Number(q.dataset.d)); return; }
    const r = e.target.closest("[data-rm]");
    if (r) setQty(r.dataset.rm, 0);
  };
}

/* ---------- drawer ---------- */
function openCart() {
  $("#scrim").hidden = false;
  requestAnimationFrame(() => $("#scrim").classList.add("on"));
  $("#drawer").classList.add("on");
  $("#drawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("lock");
}
function closeCart() {
  $("#scrim").classList.remove("on");
  $("#drawer").classList.remove("on");
  $("#drawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("lock");
  setTimeout(() => { if (!$("#scrim").classList.contains("on")) $("#scrim").hidden = true; }, 320);
}

/* ---------- order form ---------- */
function showErr(msg) { const e = $("#fErr"); e.textContent = msg; e.hidden = false; }

$("#toForm").addEventListener("click", () => {
  $("#toForm").hidden = true;
  $("#orderForm").hidden = false;
  $("#summaryBox").hidden = true;
});
$$(".seg-b").forEach(b => b.addEventListener("click", () => {
  mode = b.dataset.mode;
  $$(".seg-b").forEach(x => x.classList.toggle("on", x === b));
  $("#addrWrap").hidden = mode !== "delivery";
}));
$("#orderForm").addEventListener("submit", e => {
  e.preventDefault();
  $("#fErr").hidden = true;
  const name = $("#fName").value.trim();
  const phone = $("#fPhone").value.replace(/[^\d]/g, "");
  const addr = $("#fAddr").value.trim();
  if (name.length < 2) return showErr(T("errName"));
  if (!/^01\d{9}$/.test(phone)) return showErr(T("errPhone"));
  if (mode === "delivery" && addr.length < 5) return showErr(T("errAddr"));

  const lines = [];
  lines.push(`— ${T("sumTitle")} —`);
  lines.push(`${T("sumName")}: ${name}`);
  lines.push(`${T("sumPhone")}: ${phone}`);
  lines.push(`${T("sumMode")}: ${mode === "delivery" ? T("sumDelivery") : T("sumPickup")}`);
  if (mode === "delivery") lines.push(`${T("sumAddr")}: ${addr}`);
  lines.push("");
  lines.push(`${T("sumItems")}:`);
  Object.entries(cart).forEach(([id, q]) => {
    const it = findItem(id); if (!it) return;
    lines.push(`• ${q} × ${lang === "en" ? it.en : it.ar} = ${it.price * q} ${cur()}`);
  });
  lines.push("");
  lines.push(`${T("sumTotal")}: ${total()} ${cur()}`);
  const notes = $("#fNotes").value.trim();
  if (notes) lines.push(`${T("sumNotes")}: ${notes}`);
  lines.push("");
  lines.push(T("sumCall"));

  $("#summaryTxt").value = lines.join("\n");
  $("#orderForm").hidden = true;
  $("#summaryBox").hidden = false;
});
$("#backCart").addEventListener("click", () => {
  $("#summaryBox").hidden = true;
  $("#orderForm").hidden = false;
});
$("#copyBtn").addEventListener("click", async () => {
  const txt = $("#summaryTxt").value;
  try { await navigator.clipboard.writeText(txt); }
  catch (e) {
    const ta = document.createElement("textarea");
    ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e2) {}
    ta.remove();
  }
  const b = $("#copyBtn"), old = b.textContent;
  b.textContent = T("copied");
  setTimeout(() => { b.textContent = old; }, 1600);
});

/* ---------- chrome ---------- */
$("#cartBtn").addEventListener("click", openCart);
$("#closeCart").addEventListener("click", closeCart);
$("#scrim").addEventListener("click", closeCart);
document.addEventListener("keydown", e => { if (e.key === "Escape") closeCart(); });

let tT;
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("on");
  clearTimeout(tT);
  tT = setTimeout(() => t.classList.remove("on"), 1900);
}

/* theme */
function applyTheme(th) {
  document.documentElement.dataset.theme = th;
  localStorage.setItem(TKEY, th);
  document.querySelector('meta[name="theme-color"]').setAttribute("content", th === "light" ? "#F8F5F0" : "#0C0B0A");
}
applyTheme(localStorage.getItem(TKEY) === "light" ? "light" : "dark");
$("#themeBtn").addEventListener("click", () =>
  applyTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light"));

/* language */
function applyLang(l) {
  lang = l;
  localStorage.setItem(LKEY, l);
  document.documentElement.lang = l === "en" ? "en" : "ar";
  document.documentElement.dir = l === "en" ? "ltr" : "rtl";
  $("#langBtn").textContent = l === "en" ? "ع" : "EN";
  $$("[data-i18n]").forEach(el => {
    const k = el.dataset.i18n;
    if (l === "en") { if (I18N.en[k]) el.innerHTML = I18N.en[k]; }
    else el.innerHTML = AR_DEFAULT[k] || el.innerHTML;
  });
  renderMenu(); paintCart();
  // re-translate cart footer bits that are not data-i18n
  $("#toForm").textContent = T("toForm");
  $("#makeOrder").textContent = T("makeOrder");
  $("#copyBtn").textContent = T("copy");
  $("#backCart").textContent = T("backCart");
}
$("#langBtn").addEventListener("click", () => applyLang(lang === "en" ? "ar" : "en"));

/* header state + reveal */
const hdr = $("#hdr");
const onScroll = () => hdr.classList.toggle("stuck", window.scrollY > 8);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function reveal() {
  const els = $$(".sec-head, .rev, .steps li, .visit-info, .map-card, .vid-card, .band-in p, .facts .fact");
  if (!("IntersectionObserver" in window)) return;
  els.forEach(el => el.classList.add("rv"));
  const io = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -8% 0px", threshold: .12 });
  els.forEach(el => io.observe(el));
}

/* init */
applyLang(lang);
reveal();
