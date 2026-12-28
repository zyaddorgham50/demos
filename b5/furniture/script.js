const PHONE = "201090133015";

const ITEMS = [
  {
    k: "مطابخ HPL", img: "img/furniture1.jpg", cap: "مطبخ HPL أبيض مطفي مع جرانيت",
    spec: [["الخامة", "ألواح HPL مقاومة للرطوبة"], ["التشطيب", "مطفي / ملمس خشب"], ["الوحدات", "أدراج، جرارات، رفوف"], ["المقاس", "بيتقاس على المكان"]]
  },
  {
    k: "مطابخ حرف U", img: "img/furniture2.jpg", cap: "مطبخ حرف U بوحدات علوية وسفلية",
    spec: [["الخامة", "HPL + خشب"], ["التشطيب", "أبيض وبنّي خشبي"], ["الوحدات", "وحدة علوية + سفلية + ركن"], ["الإضاءة", "إضاءة تحت الوحدات"]]
  },
  {
    k: "دواليب", img: "img/furniture3.jpg", cap: "دولاب خشب بتشطيب فاتح",
    spec: [["الخامة", "خشب / HPL"], ["النوع", "جرار أو مفصلي"], ["المقاس", "على الحائط"], ["الداخل", "أرفف وأدراج"]]
  },
  {
    k: "وحدات تخزين", img: "img/furniture4.jpg", cap: "وحدة تخزين ورفوف بجرار",
    spec: [["الخامة", "HPL"], ["الاستخدام", "مطبخ أو مدخل"], ["التشطيب", "أبيض / رمادي"], ["التنفيذ", "حسب الطلب"]]
  }
];

const tabs = document.getElementById("tabs");
const spec = document.getElementById("spec");
const gimg = document.getElementById("gimg");
const gcap = document.getElementById("gcap");
const ask = document.getElementById("ask");
let cur = 0;

ITEMS.forEach((it, i) => {
  const b = document.createElement("button");
  b.textContent = it.k;
  if (!i) b.className = "on";
  b.onclick = () => { cur = i; document.querySelectorAll(".tabs button").forEach(x => x.classList.remove("on")); b.classList.add("on"); show(); };
  tabs.appendChild(b);
});

function show() {
  const it = ITEMS[cur];
  gimg.style.opacity = 0;
  setTimeout(() => { gimg.src = it.img; gimg.style.opacity = 1; }, 140);
  gcap.textContent = it.cap;
  spec.innerHTML = it.spec.map(([a, b]) => `<div class="srow"><span>${a}</span><b>${b}</b></div>`).join("");
  ask.href = `https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أستفسر عن " + it.k + " من ابوليفة")}`;
}
show();

document.getElementById("bookBtn").onclick = () => {
  const name = document.getElementById("fname").value.trim() || "—";
  const day = document.getElementById("fday").value;
  const time = document.getElementById("ftime").value;
  const need = document.getElementById("fneed").value;
  const L = ["مساء الخير، عايز أحجز زيارة للمعرض:", "", "الاسم: " + name, "اليوم: " + day, "الميعاد: " + time, "محتاج: " + need, "", "ممكن تأكدوا الميعاد؟"];
  window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(L.join("\n"))}`, "_blank");
};

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.opacity = 1; e.target.style.transform = "none"; } }), { threshold: .1 });
document.querySelectorAll(".kgrid article,.pline li,.himg,.stats,.gmain,.form,.btxt").forEach((el, i) => {
  el.style.opacity = 0; el.style.transform = "translateY(14px)";
  el.style.transition = `opacity .5s ${i * 30}ms, transform .5s ${i * 30}ms`;
  io.observe(el);
});
setTimeout(() => document.querySelectorAll(".kgrid article,.pline li,.himg,.stats,.gmain,.form,.btxt").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; }), 1800);
