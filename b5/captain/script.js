/* وحاتي الزهراء — الأصناف عامة (المحل مش ناشر منيو بأسعار)، والسعر بيتأكد على واتساب */
const WA = '201235797414';

const ITEMS = [
  { n: 'كباب بلدي', c: 'مشويات', d: 'أسياخ كباب بتتشوي على الفحم بعد الأوردر.', img: 'img/w07.jpg' },
  { n: 'كفتة بلدي', c: 'مشويات', d: 'كفتة بتتبّل في المحل وبتتشوي على الفحم.', img: '' },
  { n: 'ستيك بقري', c: 'لحوم', d: 'قطعة ستيك بتتقطع وتتوزن قدامك.', img: 'img/w01.jpg' },
  { n: 'ستيك مشوي بالخضار', c: 'لحوم', d: 'ستيك بيتشوي مع الخضار.', img: 'img/w03.jpg' },
  { n: 'فراخ مشوية', c: 'فراخ', d: 'فراخ متبّلة وبتتشوي على الفحم.', img: 'img/w04.jpg' },
  { n: 'وجبة فرخة بالبطاطس', c: 'وجبات', d: 'فرخة مشوية مع بطاطس.', img: 'img/w19.jpg' },
  { n: 'ساندوتش كباب', c: 'سندوتشات', d: 'كباب في عيش مع الطحينة والسلطة.', img: 'img/w11.jpg' },
  { n: 'كيلو لحمة بلدي', c: 'جزارة', d: 'لحمة بلدي بتتقطع حسب طلبك.', img: 'img/w24.jpg' },
  { n: 'كيلو كفتة للبيت', c: 'جزارة', d: 'كفتة متبّلة جاهزة للشوي في البيت.', img: '' },
  { n: 'كبدة وكلاوي', c: 'جزارة', d: 'من الجزارة — بتتقطع قدامك.', img: 'img/w23.jpg' }
];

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
      : `<div class="ph"><span>و</span></div>`}</div>
      <div class="bd"><span class="cat">${it.c}</span><h3>${it.n}</h3><p class="ds">${it.d}</p>
      <div class="row"><span class="pr">السعر على واتساب</span>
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
  cart.set(it.n, { n: it.n, q: (cart.get(it.n)?.q || 0) + 1 });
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

function paint() {
  let n = 0;
  cartBody.innerHTML = '';
  if (!cart.size) cartBody.innerHTML = '<p class="empty">لسه مفيش حاجة في الطلب.<br>اختار من المنيو وابدأ.</p>';
  cart.forEach((it, k) => {
    n += it.q;
    const row = document.createElement('div');
    row.className = 'ci';
    row.innerHTML = `<div><b>${it.n}</b><small>السعر على واتساب</small></div>
      <div class="qty"><button type="button" data-m="-" aria-label="أقل">−</button><span>${it.q.toLocaleString('ar-EG')}</span><button type="button" data-m="+" aria-label="أكتر">+</button></div>`;
    row.querySelectorAll('button').forEach(b => b.onclick = () => {
      const q = it.q + (b.dataset.m === '+' ? 1 : -1);
      if (q <= 0) cart.delete(k); else cart.set(k, { ...it, q });
      paint();
    });
    cartBody.appendChild(row);
  });
  document.getElementById('cartCount').textContent = n.toLocaleString('ar-EG');
}

const ov = document.getElementById('ov');
const openCart = () => { ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); };
const closeCart = () => { ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); };
document.getElementById('cartBtn').onclick = openCart;
document.getElementById('closeCart').onclick = closeCart;
ov.addEventListener('click', e => { if (e.target === ov) closeCart(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

document.getElementById('send').onclick = () => {
  if (!cart.size) { closeCart(); document.getElementById('menu').scrollIntoView(); return; }
  const L = ['مساء الخير، عايز أطلب من الكابتن جزار كبابجي:', ''];
  cart.forEach(it => L.push('• ' + it.n + ' × ' + it.q));
  L.push('', 'ممكن تأكدوا السعر والتوقيت؟', 'الاسم:', 'العنوان:');
  window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n')), '_blank');
};

/* theme */
window.b5Theme({ key: 'captain-theme', buttonId: 'themeBtn', light: '#f4f1e9', dark: '#0c1714' });

/* header + progress */
const hd = document.getElementById('hd');
const prog = document.getElementById('prog');
addEventListener('scroll', () => {
  hd.classList.toggle('on', scrollY > 30);
  const h = document.documentElement;
  prog.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight) * 100) + '%';
}, { passive: true });

/* marquee */
const mq = document.getElementById('mq');
mq.innerHTML += mq.innerHTML;

/* reveal */
let io;
function observe(nodes) {
  if (!io) {
    io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  }
  nodes.forEach(n => io.observe(n));
}

document.getElementById('yr').textContent = new Date().getFullYear();

draw();
paint();
observe(document.querySelectorAll('.rvl'));
