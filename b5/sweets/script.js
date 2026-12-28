const PHONE = "201000417121";

const PRODS = [
  { n: "طبق حلويات مشكل", d: "بقلاوة ومعمول ورموش الست", img: "img/sweets1.jpg", w: "بالطبق" },
  { n: "بقلاوة ومعمول", d: "فسدق وجوز هند بالسمن", img: "img/sweets2.jpg", w: "بالكيلو" },
  { n: "حلويات بالشوكولاتة", d: "طبقة شوكولاتة ومكسرات", img: "img/sweets3.jpg", w: "بالطبق" },
  { n: "رموش الست", d: "شرقية بالقطر والمكسرات", img: "img/sweets6.jpg", w: "بالكيلو" },
  { n: "أصناف شرقية بالكيلو", d: "بتتوزن قدامك في الفرع", img: "img/sweets7.jpg", w: "بالكيلو" },
  { n: "تشكيلة العيد", d: "أطباق جاهزة للتوزيع", img: "img/sweets8.jpg", w: "بالطبق" },
  { n: "تورتة مناسبات", d: "بالحجم والطعم اللي تختاره", img: "img/sweets5.jpg", w: "بالطلب" },
  { n: "علب شوكولاتة", d: "توزيعات وهدايا", img: "img/sweets4.jpg", w: "بالعلبة" }
];

const rail = document.getElementById("rail");
PRODS.forEach(p => {
  const el = document.createElement("article");
  el.className = "pcard";
  el.innerHTML = `<img src="${p.img}" alt="${p.n}" loading="lazy">
    <div class="pb"><b>${p.n}</b><span>${p.d}</span>
    <div class="pw"><em style="font-style:normal">${p.w}</em><a href="https://wa.me/${PHONE}?text=${encodeURIComponent("مساء الخير، عايز أطلب " + p.n + " من دارين")}" target="_blank" rel="noopener">اطلب ›</a></div></div>`;
  rail.appendChild(el);
});
document.getElementById("next").onclick = () => rail.scrollBy({ left: -300, behavior: "smooth" });
document.getElementById("prev").onclick = () => rail.scrollBy({ left: 300, behavior: "smooth" });

const state = { size: "", flavor: "", look: "", write: "" };
const pv = { size: "pvSize", flavor: "pvFlavor", look: "pvLook", write: "pvWrite" };

document.querySelectorAll(".chips[data-group]").forEach(group => {
  const key = group.dataset.group;
  group.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      group.querySelectorAll("button").forEach(b => b.classList.remove("on"));
      btn.classList.add("on");
      state[key] = btn.dataset.v;
      paint();
setTimeout(() => {
  document.querySelectorAll(".pcard,.step,.ocard,.bc,.chead").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
}, 1800);
    };
  });
});

document.querySelectorAll('.chips.small button[data-note]').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.chips.small button[data-note]').forEach(b => b.classList.remove("on"));
    btn.classList.add("on");
    document.getElementById("writing").value = "";
    state.write = btn.dataset.note === "بدون كتابة" ? "بدون كتابة" : "";
    paint();
setTimeout(() => {
  document.querySelectorAll(".pcard,.step,.ocard,.bc,.chead").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
}, 1800);
  };
});

document.getElementById("writing").addEventListener("input", e => {
  state.write = e.target.value.trim();
  document.querySelectorAll('.chips.small button[data-note]').forEach(b => b.classList.remove("on"));
  paint();
setTimeout(() => {
  document.querySelectorAll(".pcard,.step,.ocard,.bc,.chead").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
}, 1800);
});

function paint() {
  document.getElementById("pvSize").textContent = state.size || "—";
  document.getElementById("pvFlavor").textContent = state.flavor || "—";
  document.getElementById("pvLook").textContent = state.look || "—";
  document.getElementById("pvWrite").textContent = state.write || "—";
  const ill = document.getElementById("pvIll");
  ill.style.background = state.flavor.includes("شوكولاتة") ? "radial-gradient(circle at 50% 40%, rgba(120,72,40,.5), rgba(230,199,126,.05))" : state.flavor.includes("لوتس") ? "radial-gradient(circle at 50% 40%, rgba(200,162,74,.45), rgba(230,199,126,.05))" : "radial-gradient(circle at 50% 40%, rgba(184,84,107,.35), rgba(230,199,126,.05))";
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
  c.onclick = e => {
    const v = c.dataset.occ;
    const grp = document.querySelector('.chips[data-group="look"]');
    grp.querySelectorAll("button").forEach(b => {
      const on = b.dataset.v === v || (v === "خطوبة أو كتب كتاب" && b.dataset.v.includes("خطوبة"));
      b.classList.toggle("on", on);
      if (on) state.look = b.dataset.v;
    });
    paint();
setTimeout(() => {
  document.querySelectorAll(".pcard,.step,.ocard,.bc,.chead").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
}, 1800);
  };
});

const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.style.opacity = 1; e.target.style.transform = "none"; }
}), { threshold: .1 });
document.querySelectorAll(".pcard,.step,.ocard,.bc,.chead").forEach((el, i) => {
  el.style.opacity = 0;
  el.style.transform = "translateY(16px)";
  el.style.transition = `opacity .55s ${i * 30}ms, transform .55s ${i * 30}ms`;
  io.observe(el);
});
paint();
setTimeout(() => {
  document.querySelectorAll(".pcard,.step,.ocard,.bc,.chead").forEach(el => { el.style.opacity = 1; el.style.transform = "none"; });
}, 1800);
