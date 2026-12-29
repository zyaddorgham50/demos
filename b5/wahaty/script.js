/* وحاتي الزهراء — الأصناف عامة (المحل مش ناشر منيو بأسعار)، والسعر بيتأكد على واتساب */
const WA = '201097565857';

const ITEMS = [
  { n: 'مشويات مشكلة', c: 'مشويات', d: 'طبق فيه تشكيلة من اللي على الفحم.', img: 'img/w02.jpg' },
  { n: 'كفتة مشوية', c: 'مشويات', d: 'كفتة بتتبّل في اليوم وبتتشوي على الفحم.', img: 'img/w08.jpg' },
  { n: 'ريش ضاني', c: 'مشويات', d: 'ريش بتتشوي لحد ما تطلع طريّة من جوه.', img: 'img/w09.jpg' },
  { n: 'كباب ضاني', c: 'مشويات', d: 'أسياخ كباب على الفحم.', img: 'img/w15.jpg' },
  { n: 'سجق بلدي', c: 'مشويات', d: 'سجق بلدي متشوي مع الفلفل.', img: 'img/w05.jpg' },
  { n: 'شيش طاووق', c: 'فراخ', d: 'أسياخ فراخ متبّلة ومشوية على الفحم.', img: 'img/w17.jpg' },
  { n: 'نصف فرخة مشوية', c: 'فراخ', d: 'نص فرخة بتتشوي طلب طلب.', img: 'img/w06.jpg' },
  { n: 'ساندوتش شاورما', c: 'سندوتشات', d: 'شاورما في عيش مع الصوص.', img: 'img/w10.jpg' },
  { n: 'ساندوتش كفتة', c: 'سندوتشات', d: 'كفتة مشوية في عيش بلدي.', img: 'img/w12.jpg' },
  { n: 'عيش بلدي وطحينة', c: 'إضافات', d: 'مع كل طبق مشويات.', img: '' },
  { n: 'سلطة ومخلل', c: 'إضافات', d: 'طبق جانبي على جنب.', img: '' }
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
  const L = ['مساء الخير، عايز أطلب من مطعم وحاتي الزهراء:', ''];
  cart.forEach(it => L.push('• ' + it.n + ' × ' + it.q));
  L.push('', 'ممكن تأكدوا السعر والتوقيت؟', 'الاسم:', 'العنوان:');
  window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(L.join('\n')), '_blank');
};

/* theme */
window.b5Theme({ key: 'wahaty-theme', buttonId: 'themeBtn', light: '#100d0c', dark: '#fdf7ef' });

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
