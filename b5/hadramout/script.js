/* حضرموت عنتر — الأصناف والأسعار من منيو المطعم المنشور على موقعه */
const PHONE = '15280';

const ITEMS = [
  { n: '¼ كيلو فليتو مشوي', c: 'المشويات', p: 300, img: 'img/p5.jpg' },
  { n: 'رغيف حواوشي', c: 'المشويات', p: 100, img: 'img/p1.jpg' },
  { n: 'نفر لحم سوبر + الأرز', c: 'اللحوم', p: 485, img: 'img/p4.jpg' },
  { n: '¼ فرخة (مندي أو مشوي) + ⅛ كيلو كفتة + أرز', c: 'وجبات', p: 215, img: 'img/p3.jpg' },
  { n: 'نفر لحم إسبيشيال + الأرز', c: 'اللحوم', p: 550, img: 'img/p2.jpg' },
  { n: 'طاجن ورق عنب بالإستيك', c: 'الطواجن', p: 425, img: '' },
  { n: '½ كيلو استيك مشوي', c: 'المشويات', p: 530, img: '' },
  { n: 'طاجن فريك بالحمام', c: 'الطواجن', p: 210, img: '' },
  { n: 'ساندوتش سجق', c: 'الساندوتشات', p: 60, img: 'img/p6.jpg' },
  { n: 'طلب ممبار', c: 'المطبخ', p: 80, img: '' },
  { n: '½ كيلو كفتة + الأرز', c: 'المشويات', p: 425, img: '' },
  { n: 'عيش تميس', c: 'الركن اليمني', p: 15, img: '' }
];

const egp = v => v.toLocaleString('ar-EG') + ' ج';
const grid = document.getElementById('grid');
const filters = document.getElementById('filters');
const cart = new Map();
let cat = 'الكل';

const cats = ['الكل', ...new Set(ITEMS.map(i => i.c))];
cats.forEach((c, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = c;
  if (!i) b.className = 'on';
  b.onclick = () => {
    cat = c;
    document.querySelectorAll('#filters button').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    draw();
  };
  filters.appendChild(b);
});

function draw() {
  grid.innerHTML = '';
  ITEMS.filter(it => cat === 'الكل' || it.c === cat).forEach(it => {
    const el = document.createElement('article');
    el.className = 'card rvl';
    el.innerHTML = `<div class="im">${it.img
      ? `<img src="${it.img}" alt="${it.n}" loading="lazy" decoding="async">`
      : `<div class="ph"><span>ع</span></div>`}</div>
      <div class="bd"><span class="cat">${it.c}</span><h3>${it.n}</h3>
      <div class="row"><span class="pr">${egp(it.p)}<small>سعر المنيو</small></span>
      <button class="add" type="button">أضف للطلب</button></div></div>`;
    el.querySelector('.add').onclick = e => {
      add(it);
      const b = e.currentTarget;
      b.classList.add('done');
      b.textContent = 'اتضاف ✓';
      setTimeout(() => { b.classList.remove('done'); b.textContent = 'أضف للطلب'; }, 1400);
    };
    grid.appendChild(el);
  });
  observe(grid.querySelectorAll('.rvl'));
}

function add(it) {
  cart.set(it.n, { n: it.n, p: it.p, q: (cart.get(it.n)?.q || 0) + 1 });
  paint();
  toast();
  const badge = document.getElementById('cartCount');
  badge.classList.remove('pop');
  void badge.offsetWidth;
  badge.classList.add('pop');
}

function toast() {
  const t = document.getElementById('toast');
  t.classList.add('on');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('on'), 1500);
}

const cartBody = document.getElementById('cartBody');
const branchSel = document.getElementById('branch');

function totals() {
  let sub = 0, q = 0;
  cart.forEach(it => { sub += it.p * it.q; q += it.q; });
  const fee = cart.size ? Number(branchSel.value) : 0;
  return { sub, q, fee, total: sub + fee };
}

function paint() {
  cartBody.innerHTML = '';
  if (!cart.size) {
    cartBody.innerHTML = '<p class="empty">لسه مفيش حاجة في الطلب.<br>اختار من المنيو وابدأ.</p>';
  }
  cart.forEach((it, k) => {
    const row = document.createElement('div');
    row.className = 'ci';
    row.innerHTML = `<div><b>${it.n}</b><small>${egp(it.p)} × ${it.q.toLocaleString('ar-EG')} = ${egp(it.p * it.q)}</small></div>
      <div class="qty"><button type="button" data-m="-" aria-label="أقل">−</button><span>${it.q.toLocaleString('ar-EG')}</span><button type="button" data-m="+" aria-label="أكتر">+</button></div>`;
    row.querySelectorAll('button').forEach(b => b.onclick = () => {
      const q = it.q + (b.dataset.m === '+' ? 1 : -1);
      if (q <= 0) cart.delete(k); else cart.set(k, { ...it, q });
      paint();
    });
    cartBody.appendChild(row);
  });
  const t = totals();
  document.getElementById('cartCount').textContent = t.q;
  document.getElementById('sub').textContent = egp(t.sub);
  document.getElementById('fee').textContent = egp(t.fee);
  document.getElementById('tot').textContent = egp(t.total);
}

function orderText() {
  const t = totals();
  const L = ['أوردر من موقع حضرموت عنتر', ''];
  cart.forEach(it => L.push('• ' + it.n + ' × ' + it.q + ' — ' + it.p * it.q + ' ج'));
  L.push('', 'الأصناف: ' + t.sub + ' ج', 'التوصيل: ' + t.fee + ' ج', 'الإجمالي التقديري: ' + t.total + ' ج');
  L.push('الفرع: ' + branchSel.options[branchSel.selectedIndex].textContent);
  L.push('', 'الاسم:', 'العنوان:');
  return L.join('\n');
}

const ov = document.getElementById('ov');
const openCart = () => { ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); };
const closeCart = () => { ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); };
document.getElementById('cartBtn').onclick = openCart;
document.getElementById('closeCart').onclick = closeCart;
ov.addEventListener('click', e => { if (e.target === ov) closeCart(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });
branchSel.addEventListener('change', paint);

document.getElementById('send').onclick = () => {
  if (!cart.size) { closeCart(); document.getElementById('menu').scrollIntoView(); return; }
  copyOrder();
  window.location.href = 'tel:' + PHONE;
};

document.getElementById('copyBtn').onclick = copyOrder;
function copyOrder() {
  const txt = orderText();
  const btn = document.getElementById('copyBtn');
  const done = () => { btn.textContent = 'اتنسخ ✓'; setTimeout(() => btn.textContent = 'انسخ تفاصيل الطلب', 1600); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(done).catch(done);
  } else {
    const ta = document.createElement('textarea');
    ta.value = txt;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    done();
  }
}

/* theme */
window.b5Theme({ key: 'hadramout-theme', buttonId: 'themeBtn', light: '#f7efe1', dark: '#14100c' });

/* header state + progress */
const hd = document.getElementById('hd');
const prog = document.getElementById('prog');
addEventListener('scroll', () => {
  hd.classList.toggle('on', scrollY > 30);
  const h = document.documentElement;
  prog.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
}, { passive: true });

/* marquee loop */
const mq = document.getElementById('mq');
mq.innerHTML += mq.innerHTML;

/* reveal + counters */
let io;
function observe(nodes) {
  if (!io) {
    io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  }
  nodes.forEach(n => io.observe(n));
}

const nio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target;
  nio.unobserve(el);
  const to = parseFloat(el.dataset.count);
  const t0 = performance.now();
  (function tick(t) {
    const p = Math.min(1, (t - t0) / 1100);
    el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString('ar-EG');
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}), { threshold: .5 });

document.getElementById('yr').textContent = new Date().getFullYear();

draw();
paint();
observe(document.querySelectorAll('.rvl'));
document.querySelectorAll('[data-count]').forEach(n => nio.observe(n));
