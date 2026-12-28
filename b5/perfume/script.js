const PHONE = "201004156554";

const MOODS = [
  {
    k: "شرقي · عود", name: "عود ملكي", img: "img/perfume4.jpg",
    desc: "عود دافئ مع بخور وخشب الصندل. عطر ثقيل بيفضل على الهدوم.",
    notes: [["البداية", "بخور · ورد", 78], ["القلب", "عود · صندل", 92], ["القاعدة", "مسك · عنبر", 100]]
  },
  {
    k: "حلو · دهني", name: "عطر فرنسي حلو", img: "img/perfume8.jpg",
    desc: "فانيليا وكراميل مع لمسة فواكه، مناسب للسهرات.",
    notes: [["البداية", "برجموت · فواكه", 70], ["القلب", "فانيليا · ياسمين", 86], ["القاعدة", "كراميل · مسك", 96]]
  },
  {
    k: "منعش · يومي", name: "عطر نهاري منعش", img: "img/perfume6.jpg",
    desc: "حمضيات ومسك أبيض، خفيف ومناسب للشغل والصيف.",
    notes: [["البداية", "ليمون · برجموت", 88], ["القلب", "نعناع · لافندر", 66], ["القاعدة", "مسك أبيض", 54]]
  },
  {
    k: "عود · دهن", name: "دهن عود", img: "img/perfume7.jpg",
    desc: "دهن عود مركّز، نقطة واحدة تكفي. للّي بيحب العود الصافي.",
    notes: [["البداية", "عود خام", 96], ["القلب", "خشب · دخان", 88], ["القاعدة", "عنبر · مسك", 100]]
  },
  {
    k: "هدية", name: "علبة هدية", img: "img/perfume3.jpg",
    desc: "علبة فيها عطر وعود صغير، بتتلف هدية بمناسبة أو من غير.",
    notes: [["البداية", "ورد · فواكه", 72], ["القلب", "عود · زهور", 80], ["القاعدة", "مسك · فانيليا", 90]]
  }
];

const SAMPLES = ["عود ملكي", "دهن عود", "مسك أبيض", "عنبر", "ورد طائفي", "فانيليا", "بخور", "صندل", "ياسمين", "لافندر"];

const moods = document.getElementById("moods");
const pyr = document.getElementById("pyr");
let cur = 0;

MOODS.forEach((m, i) => {
  const b = document.createElement("button");
  b.textContent = m.k;
  if (!i) b.className = "on";
  b.onclick = () => { cur = i; document.querySelectorAll(".moods button").forEach(x => x.classList.remove("on")); b.classList.add("on"); show(); };
  moods.appendChild(b);
});

function show() {
  const m = MOODS[cur];
  document.getElementById("cimg").src = m.img;
  document.getElementById("ck").textContent = m.k;
  document.getElementById("cname").textContent = m.name;
  document.getElementById("cdesc").textContent = m.desc;
  pyr.innerHTML = m.notes.map(([l, n, w]) => `<div class="bar"><i>${l}</i><span style="width:${w}%">${n}</span></div>`).join("");
  document.getElementById("cask").href = `https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أسأل عن " + m.name + " من مهاب للعطور")}`;
}
show();

const chips = document.getElementById("chips");
const picked = new Set();
SAMPLES.forEach(s => {
  const b = document.createElement("button");
  b.textContent = s;
  b.onclick = () => {
    if (picked.has(s)) picked.delete(s); else if (picked.size < 3) picked.add(s);
    b.classList.toggle("on", picked.has(s));
    document.querySelectorAll("#chips button").forEach(x => x.disabled = !picked.has(x.textContent) && picked.size >= 3);
    document.getElementById("count").textContent = picked.size;
  };
  chips.appendChild(b);
});

document.getElementById("sendSamples").onclick = () => {
  if (!picked.size) { document.getElementById("samples").scrollIntoView({ behavior: "smooth" }); return; }
  const L = ["مساء الخير، عايز أطلب علبة عينات من مهاب للعطور:", ""];
  [...picked].forEach((s, i) => L.push(`${i + 1}. ${s}`));
  L.push("", "ممكن تأكدوا السعر والتوفر والشحن؟", "الاسم: ", "المحافظة: ");
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(L.join("\n"))}`, "_blank");
};

const PRODS = [
  { n: "عود ملكي", d: "عود · بخور · مسك", img: "img/perfume4.jpg" },
  { n: "دهن عود", d: "عود خام مركّز", img: "img/perfume7.jpg" },
  { n: "عطر فرنسي حلو", d: "فانيليا · كراميل", img: "img/perfume8.jpg" },
  { n: "مجموعة عطور", d: "تشكيلة زجاجات صغيرة", img: "img/perfume2.jpg" },
  { n: "علبة هدية", d: "عطر + عود صغير", img: "img/perfume3.jpg" },
  { n: "عطر نهاري", d: "حمضيات · مسك أبيض", img: "img/perfume6.jpg" },
  { n: "كريم عطري", d: "بمكونات عطرية", img: "img/perfume5.jpg" },
  { n: "زيت عطري", d: "عطر مركّز", img: "img/perfume1.jpg" }
];
const pg = document.getElementById("pgrid");
PRODS.forEach(p => {
  const el = document.createElement("article");
  el.className = "pc";
  el.innerHTML = `<img src="${p.img}" alt="${p.n}" loading="lazy"><div class="pi"><b>${p.n}</b><span>${p.d}</span>
    <a href="https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أسأل عن " + p.n + " من مهاب")}" target="_blank" rel="noopener">السعر على واتساب ›</a></div>`;
  pg.appendChild(el);
});

window.addEventListener("scroll", () => document.querySelector(".hd").classList.toggle("on", scrollY > 60));

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.opacity = 1; e.target.style.transform = "none"; } }), { threshold: .1 });
document.querySelectorAll(".pc,.card,.sh,.eh,.sbar,.shipw div").forEach((el, i) => {
  el.style.opacity = 0; el.style.transform = "translateY(14px)";
  el.style.transition = `opacity .55s ${i * 25}ms, transform .55s ${i * 25}ms`;
  io.observe(el);
});
setTimeout(() => document.querySelectorAll(".pc,.card,.sh,.eh,.sbar,.shipw div").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; }), 1800);
