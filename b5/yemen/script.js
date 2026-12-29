/* وحاتي الزهراء — الأصناف عامة (المحل مش ناشر منيو بأسعار)، والسعر بيتأكد على واتساب */
const WA = '201220051200';

const ITEMS = [
  { n: 'لحمة مندي على الرز', c: 'مندي وكبسة', d: 'لحمة طرية على رز يمني متبل.', img: 'img/y04.jpg' },
  { n: 'فراخ مندي', c: 'مندي وكبسة', d: 'فرخة متبّلة على الرز.', img: 'img/y08.jpg' },
  { n: 'كبسة لحمة', c: 'مندي وكبسة', d: 'كبسة بالبهارات اليمنية مع اللحمة.', img: 'img/y07.jpg' },
  { n: 'طبق مشكل', c: 'مندي وكبسة', d: 'تشكيلة لحوم ورز على نفس الطبق.', img: 'img/y06.jpg' },
  { n: 'طاجن لحمة', c: 'طواجن', d: 'طاجن بيتعمل على نار هادية.', img: 'img/y16.jpg' },
  { n: 'طاجن على الطريقة اليمنية', c: 'طواجن', d: 'طاجن بالبهارات اليمنية.', img: 'img/y03.jpg' },
  { n: 'سلطات ومقبلات', c: 'مقبلات', d: 'حاجات على جنب مع السفرة.', img: 'img/y09.jpg' },
  { n: 'قهوة يمنية', c: 'مشروبات', d: 'بالدلة على الطريقة التقليدية.', img: 'img/y13.jpg' },
  { n: 'شاي يمني', c: 'مشروبات', d: 'سادة أو بالحليب.', img: 'img/y12.jpg' },
  { n: 'عيش وسلطة', c: 'مقبلات', d: 'مع أي طبق رئيسي.', img: '' }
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
  const L = ['مساء الخير، عايز أطلب من أهل اليمن:', ''];
  cart.forEach(it => L.push('• ' + it.n + ' × ' + it.q));
  L.push('', 'ممكن تأكدوا السعر والتوقيت؟', 'الاسم:', 'العنوان:');
  window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n')), '_blank');
};

/* theme */
window.b5Theme({ key: 'yemen-theme', buttonId: 'themeBtn', light: '#f6efe2', dark: '#160e0c' });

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
