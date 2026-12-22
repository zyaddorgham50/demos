/* Momo's Burger — menu, cart, language */
const PHONE = "+201115561142";

const MENU = [
  { id:"beef", ar:"برجر لحمة", en:"Beef Burgers", img:"media/s1.webp",
    imgAlt:"سماش برجر بجبنة سائحة على ورق مربعات",
    dAr:"باتي أنجوس سماش بيتشوى على الجريل، جبنة أمريكاني، وعيش بريوش دهبي.",
    dEn:"Angus smash patties on the grill, American cheese, golden brioche.",
    items:[
      { id:"b1", ar:"اوريجينال مو", en:"Original Moo", ask:true,
        arD:"أنجوس وجبنة أمريكاني وخس عضوي وطماطم وبصل ومخلل وصوص مومو، في بريوش ومعاه بطاطس.",
        enD:"Angus, American cheese, organic lettuce, tomato, onion, pickles, Momo sauce, brioche, with fries." },
      { id:"b2", ar:"موموز برجر", en:"Momo's Burger", ask:true,
        arD:"أنجوس وجبنة أمريكاني وخس وطماطم وبصل كراميل ومخلل وصوص موموز، في بريوش ومعاه بطاطس.",
        enD:"Angus, American cheese, lettuce, tomato, caramelised onion, pickles, Momo sauce, brioche, with fries." },
      { id:"b3", ar:"اس تي ريبيل", en:"S.T. Rebel", ask:true,
        arD:"أنجوس وجبنة وبيكون وفلفل حار وخس وطماطم وبصل ومخلل وصوص سري حار.",
        enD:"Angus, cheese, beef bacon, jalapeños, lettuce, tomato, onion, pickles, spicy secret sauce." },
      { id:"b4", ar:"ترافل برجر", en:"Truffle Burger", ask:true,
        arD:"أنجوس وجبنة وجرجير وطماطم ومخلل وبصل كراميل ومشروم ومايونيز ترافل.",
        enD:"Angus, cheese, arugula, tomato, pickles, caramelised onion, mushrooms, truffle mayo." },
      { id:"b5", ar:"بونز", en:"Bonz", ask:true,
        arD:"أنجوس وجبنة وخس وطماطم وبيف مدخن ومشروم ومخلل وصوص موموز، في بريوش ومعاه بطاطس.",
        enD:"Angus, cheese, lettuce, tomato, smoked beef, mushrooms, pickles, Momo sauce, with fries." },
      { id:"b6", ar:"تريبل تشيز برجر", en:"Triple Cheese Burger", price:370,
        arD:"٣ باتيز أنجوس سماش و٥ سلايسات جبنة أمريكاني وصوص موموز ومخلل، ومعاه بطاطس.",
        enD:"3 Angus smash patties, 5 slices of American cheese, Momo sauce, pickles, with fries." }
    ]},
  { id:"chicken", ar:"برجر فراخ", en:"Chicken Burgers", img:"media/s2.webp",
    imgAlt:"برجر فراخ مقرمش مع بطاطس",
    dAr:"صدر فراخ مقلي مقرمش مع الصوصات والإضافات.",
    dEn:"Crispy fried chicken breast with sauces and toppings.",
    items:[
      { id:"c1", ar:"كلاسيك تشيكن", en:"Classic Chicken", price:270,
        arD:"صدر فراخ مقلي وجبنة أمريكاني وخس وطماطم وبصل ومخلل وصوص مومو.",
        enD:"Fried chicken breast, American cheese, lettuce, tomato, onion, pickles, Momo sauce." },
      { id:"c2", ar:"مو بومب", en:"Moo-Bomb", price:290,
        arD:"فراخ مقلي مع بيف مدخن وجبنة وخس وطماطم ومخلل وصوص سري حار.",
        enD:"Fried chicken with smoked beef, cheese, lettuce, tomato, pickles, spicy secret sauce." },
      { id:"c3", ar:"ديناميت تشيكن", en:"Dynamite Chicken", price:280,
        arD:"فراخ مقلي بجبنة أمريكاني وخس وطماطم وبصل ومخلل وصوص ديناميت.",
        enD:"Fried chicken, American cheese, lettuce, tomato, onion, pickles, dynamite sauce." },
      { id:"c4", ar:"بافلو تشيكن", en:"Buffalo Chicken", price:280,
        arD:"فراخ مقلي بصوص بافلو وجبنة أمريكاني وخس ومخلل.",
        enD:"Fried chicken, buffalo sauce, American cheese, lettuce, pickles." },
      { id:"c5", ar:"ترافل تشيكن", en:"Truffle Chicken", price:330,
        arD:"فراخ مقلي بجبنة وجرجير ومشروم وبصل كراميل ومخلل وطماطم ومايونيز ترافل.",
        enD:"Fried chicken, cheese, arugula, mushrooms, caramelised onion, pickles, tomato, truffle mayo." },
      { id:"c6", ar:"تشيكن تندرز", en:"Chicken Tenders", price:270,
        arD:"قطع فراخ طرية بالصوص اللي تختاره.",
        enD:"Tender chicken pieces in the sauce of your choice." }
    ]},
  { id:"sides", ar:"أطباق جانبية", en:"Sides", img:"media/s3.webp",
    imgAlt:"بطاطس مقلية مقرمشة في سلة",
    dAr:"فرايز سخنة وحاجات تتحط جنب البرجر.",
    dEn:"Hot fries and everything that goes next to the burger.",
    items:[
      { id:"s1", ar:"بطاطس مقلية", en:"French Fries", price:90,
        arD:"بطاطس ذهبية مقرمشة من برّه وطرية من جوّه.", enD:"Golden fries, crisp outside, soft inside." },
      { id:"s2", ar:"حلقات بصل", en:"Onion Rings", price:110,
        arD:"حلقات بصل مقرمشة بتتقدم سخنة.", enD:"Crispy onion rings, served hot." },
      { id:"s3", ar:"تشيز فرايز", en:"Cheese Fries", price:160,
        arD:"بطاطس مغطاة بصوص جبنة سايح.", enD:"Fries covered in melted cheese sauce." },
      { id:"s4", ar:"موتزاريلا ستيكس", en:"Mozzarella Sticks", price:180,
        arD:"أصابع موتزاريلا مقرمشة ومعاها صوص للتغميس.", enD:"Breaded mozzarella sticks with a dipping sauce." },
      { id:"s5", ar:"لودد فرايز", en:"Loaded Fries", price:200,
        arD:"بطاطس بالجبنة والصوصات والإضافات — للمشاركة.", enD:"Fries with cheese, sauces and toppings — made to share." },
      { id:"s6", ar:"تشيكن بايتس", en:"Chicken Bites", price:250,
        arD:"قطع فراخ صغيرة بالصوص اللي تختاره.", enD:"Chicken bites in the sauce of your choice." },
      { id:"s7", ar:"أجنحة دجاج", en:"Chicken Wings", price:250,
        arD:"٣٨٠ جرام — مش أقل من ٨ قطع أجنحة مقرمشة مع صوص من اختيارك.",
        enD:"380 g, at least 8 crispy wings with a sauce of your choice." },
      { id:"s8", ar:"تشيكن تندرز (طبق)", en:"Chicken Tenders (plate)", price:250,
        arD:"استربس فراخ مقرمشة بتتبيلة المحل.", enD:"Crispy chicken strips in the house seasoning." }
    ]},
  { id:"sweet", ar:"حلويات", en:"Dessert", img:"media/s4.webp",
    imgAlt:"حلوى بالشوكولاتة والكريمة",
    dAr:"حاجة ساقعة وحلوة بعد البرجر.",
    dEn:"Something sweet after the burger.",
    items:[
      { id:"w1", ar:"موموز شوكو فرايز", en:"Momo's Choco Fries", price:150,
        arD:"بطاطس بالقرفة والسكر وشوكولاتة نوتيلا.", enD:"Fries with cinnamon, sugar and Nutella chocolate." }
    ]},
  { id:"drinks", ar:"مشروبات", en:"Drinks", img:"media/s5.webp",
    imgAlt:"كوب كولا بالتلج",
    dAr:"مشروبات ساقعة مع الطلب.",
    dEn:"Cold drinks for the order.",
    items:[
      { id:"d1", ar:"بيبسي", en:"Pepsi", price:40, arD:"مشروب غازي ساقع.", enD:"Chilled soft drink." },
      { id:"d2", ar:"ريد بُل", en:"Red Bull", price:120, arD:"مشروب طاقة.", enD:"Energy drink." },
      { id:"d3", ar:"مياه", en:"Water", price:30, arD:"مياه معدنية صغيرة.", enD:"Small mineral water." },
      { id:"d4", ar:"سودا", en:"Soda", price:40, arD:"مشروب غازي.", enD:"Soft drink." }
    ]},
  { id:"extra", ar:"إضافات وصوصات", en:"Extras & Sauces", img:"media/s6.webp",
    imgAlt:"طبق صوص للتغميس",
    dAr:"زوّد صوص أو إضافة على أي برجر.",
    dEn:"Add a sauce or an extra to any burger.",
    items:[
      { id:"e1", ar:"صوص موموز", en:"Momo Sauce", price:40, arD:"صوص المحل.", enD:"House sauce." },
      { id:"e2", ar:"صوص باربكيو", en:"BBQ Sauce", price:40, arD:"صوص باربكيو مدخّن.", enD:"Smoky BBQ sauce." },
      { id:"e3", ar:"صوص ديناميت", en:"Dynamite Sauce", price:40, arD:"صوص حار.", enD:"Spicy sauce." },
      { id:"e4", ar:"صوص بافلو", en:"Buffalo Sauce", price:40, arD:"صوص بافلو حار.", enD:"Hot buffalo sauce." },
      { id:"e5", ar:"عسل وسيراتشا", en:"Honey Sriracha", price:60, arD:"صوص حلو وحار.", enD:"Sweet and spicy sauce." },
      { id:"e6", ar:"مايونيز ترافل", en:"Truffle Mayo", price:80, arD:"مايونيز بالترافل.", enD:"Truffle mayonnaise." },
      { id:"e7", ar:"صوص شيدر", en:"Cheddar Sauce", price:60, arD:"صوص جبنة شيدر كريمي.", enD:"Creamy cheddar sauce." },
      { id:"e8", ar:"بصل كراميل", en:"Caramelised Onion", price:30, arD:"بصل مكرمل حلو.", enD:"Slow-cooked sweet onions." },
      { id:"e9", ar:"مخلل أمريكاني", en:"American Pickles", price:30, arD:"مخلل أمريكاني حلو.", enD:"Sweet American pickles." }
    ]}
];

const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const lang = () => document.documentElement.getAttribute("data-lang") || "ar";
const money = n => lang() === "ar" ? `${n} ج.م` : `EGP ${n}`;
const askLabel = () => lang() === "ar" ? "السعر عند الاختيار" : "Price on choice";

const ALL = {};
MENU.forEach(s => s.items.forEach(it => { it.sec = s.id; ALL[it.id] = it; }));

/* ---------- render menu ---------- */
function renderMenu(){
  const rows = $("#menuRows");
  rows.innerHTML = MENU.map((s, i) => `
    <article class="mrow reveal ${i % 2 ? "rev" : ""}" id="sec-${s.id}">
      <div class="mrow-fig"><img src="${s.img}" alt="${s.imgAlt}" width="1200" height="750" loading="lazy"></div>
      <div class="mrow-b">
        <header class="msec-h">
          <span class="mn">${String(i + 1).padStart(2, "0")}</span>
          <h3>${lang() === "ar" ? s.ar : s.en}</h3>
          <span class="men">${lang() === "ar" ? s.en : s.ar}</span>
        </header>
        <p class="msec-d">${lang() === "ar" ? s.dAr : s.dEn}</p>
        <ul class="items">
          ${s.items.map(it => `
            <li class="item">
              <div class="item-b">
                <div class="item-top">
                  <span class="item-n">${lang() === "ar" ? it.ar : it.en}</span>
                  <span class="item-p ${it.ask ? "ask" : ""}">${it.ask ? askLabel() : money(it.price)}</span>
                </div>
                <div class="item-d">${lang() === "ar" ? it.arD : it.enD}</div>
              </div>
              ${it.ask
                ? `<a class="ask-link" href="tel:+201115561142" aria-label="${lang() === "ar" ? "اسأل على السعر — اتصل بالفرع" : "Ask for the price — call the branch"}"><span class="ar">اسأل على السعر</span><span class="en">Ask price</span></a>`
                : `<button class="add" type="button" data-add="${it.id}" aria-label="${lang() === "ar" ? "ضيف " + it.ar : "Add " + it.en}">+</button>`}
            </li>`).join("")}
        </ul>
      </div>
    </article>`).join("");
  const idx = $("#mindex");
  idx.innerHTML = MENU.map((s, i) => `<a href="#sec-${s.id}"><span>${String(i + 1).padStart(2, "0")}</span>${lang() === "ar" ? s.ar : s.en}</a>`).join("");
  observeReveals();
}

/* ---------- cart ---------- */
let cart = [];
try { cart = JSON.parse(localStorage.getItem("momoCart") || "[]"); } catch (e) { cart = []; }
cart = cart.filter(l => ALL[l.id] && !ALL[l.id].ask);
const saveCart = () => { try { localStorage.setItem("momoCart", JSON.stringify(cart)); } catch (e) {} };
const total = () => cart.reduce((t, l) => t + (ALL[l.id] && ALL[l.id].price ? ALL[l.id].price * l.qty : 0), 0);
const hasAsk = () => cart.some(l => ALL[l.id] && ALL[l.id].ask);

function renderCart(){
  const list = $("#drawerList");
  $("#cartCount").textContent = cart.reduce((t, l) => t + l.qty, 0);
  if (!cart.length){
    list.innerHTML = `<p class="empty">${lang() === "ar" ? "السلة فاضية — اختار من المنيو." : "Your cart is empty — pick from the menu."}</p>`;
  } else {
    list.innerHTML = cart.map(l => {
      const it = ALL[l.id];
      return `<div class="ci">
        <div class="ci-b">
          <div class="ci-n">${lang() === "ar" ? it.ar : it.en}</div>
          <div class="ci-p">${it.ask ? askLabel() : money(it.price)}</div>
        </div>
        <div class="qty">
          <button type="button" data-dec="${l.id}" aria-label="−">−</button>
          <b>${l.qty}</b>
          <button type="button" data-inc="${l.id}" aria-label="+">+</button>
        </div>
        <button class="ci-x" type="button" data-del="${l.id}" aria-label="✕">✕</button>
      </div>`;
    }).join("");
  }
  $("#totalVal").textContent = money(total());
}

function addItem(id){
  const line = cart.find(l => l.id === id);
  if (line) line.qty++; else cart.push({ id, qty: 1 });
  saveCart(); renderCart();
}

/* ---------- drawer ---------- */
function openDrawer(){ $("#drawer").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; }
function closeDrawer(){ $("#drawer").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true"); document.body.style.overflow = ""; }

/* ---------- copy summary ---------- */
function summary(){
  const lines = cart.map(l => {
    const it = ALL[l.id];
    const nm = lang() === "ar" ? it.ar : it.en;
    return it.ask ? `• ${nm} × ${l.qty} — ${askLabel()}` : `• ${nm} × ${l.qty} = ${it.price * l.qty} ${lang() === "ar" ? "ج.م" : "EGP"}`;
  });
  const head = lang() === "ar" ? "طلب موموز برجر:" : "Momo's Burger order:";
  const foot = lang() === "ar"
    ? `الإجمالي (من غير أصناف السعر عند الاختيار): ${total()} ج.م`
    : `Total (excluding price-on-choice items): EGP ${total()}`;
  return [head, ...lines, "", foot].join("\n");
}

/* ---------- language ---------- */
function setLang(l){
  document.documentElement.setAttribute("data-lang", l);
  document.documentElement.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
  document.documentElement.setAttribute("lang", l === "ar" ? "ar-EG" : "en");
  $("#langBtn").textContent = l === "ar" ? "EN" : "ع";
  try { localStorage.setItem("momoLang", l); } catch (e) {}
  renderMenu(); renderCart();
}

/* ---------- reveals ---------- */
let io;
function observeReveals(){
  if (!("IntersectionObserver" in window)){ $$(".reveal").forEach(el => el.classList.add("in")); return; }
  if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: .08 });
  $$(".reveal:not(.in)").forEach(el => io.observe(el));
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const add = e.target.closest("[data-add]");
  if (add){
    addItem(add.dataset.add);
    add.classList.add("done"); add.textContent = "✓";
    setTimeout(() => { add.classList.remove("done"); add.textContent = "+"; }, 900);
    return;
  }
  const inc = e.target.closest("[data-inc]"); if (inc){ addItem(inc.dataset.inc); return; }
  const dec = e.target.closest("[data-dec]");
  if (dec){
    const l = cart.find(x => x.id === dec.dataset.dec);
    if (l){ l.qty--; if (l.qty <= 0) cart = cart.filter(x => x.id !== l.id); saveCart(); renderCart(); }
    return;
  }
  const del = e.target.closest("[data-del]");
  if (del){ cart = cart.filter(x => x.id !== del.dataset.del); saveCart(); renderCart(); return; }
});

$("#cartBtn").addEventListener("click", () => { renderCart(); openDrawer(); });
$("#drawerClose").addEventListener("click", closeDrawer);
$("#drawerBd").addEventListener("click", closeDrawer);
document.addEventListener("keydown", e => { if (e.key === "Escape") closeDrawer(); });
$("#langBtn").addEventListener("click", () => setLang(lang() === "ar" ? "en" : "ar"));
$("#copyBtn").addEventListener("click", async () => {
  const txt = summary();
  const ok = lang() === "ar" ? "اتنسخ — الصقه في رسالة أو اقراه في المكالمة." : "Copied — paste it in a message or read it on the call.";
  const no = lang() === "ar" ? "مقدرتش أنسخ، اختار النص وانسخه بنفسك." : "Couldn't copy automatically.";
  try { await navigator.clipboard.writeText(txt); $("#copied").textContent = ok; }
  catch (e){
    const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); $("#copied").textContent = ok; } catch (e2){ $("#copied").textContent = no; }
    document.body.removeChild(ta);
  }
  setTimeout(() => { $("#copied").textContent = ""; }, 4000);
});


/* ---------- theme ---------- */
function setTheme(t){
  document.documentElement.setAttribute("data-theme", t);
  const b = $("#themeBtn");
  if (b) b.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
  try { localStorage.setItem("momoTheme", t); } catch (e) {}
}
$("#themeBtn").addEventListener("click", () => {
  setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
});
setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");

/* ---------- init ---------- */
let saved = "ar";
try { saved = localStorage.getItem("momoLang") || "ar"; } catch (e) {}
$("#yr").textContent = new Date().getFullYear();
renderMenu();
renderCart();
if (saved !== "ar") setLang(saved);
observeReveals();
