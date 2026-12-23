/* لوحة الصيدلي: دخول بكود، تعليم الأدوية الموجودة، حفظ فوري */

const $ = sel => document.querySelector(sel);
const loginEl = $('#login');
const appEl = $('#app');
const codeEl = $('#code');
const errEl = $('#loginErr');
const listEl = $('#list');
const catsEl = $('#cats');
const filterEl = $('#filter');
const toastEl = $('#toast');

let pharmacy = null;
let activeCat = 'الكل';
let filterText = '';

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function timeNow() {
  return new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}

let toastTimer = null;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1400);
}

/* ---------- login ---------- */

$('#codeChips').innerHTML = PHARMACIES
  .map(p => '<button class="chip" type="button" data-code="' + p.code + '">' + p.code + ' — ' + esc(p.name) + '</button>')
  .join('');

$('#codeChips').addEventListener('click', e => {
  const btn = e.target.closest('button[data-code]');
  if (btn) { codeEl.value = btn.dataset.code; codeEl.focus(); }
});

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const code = codeEl.value.trim();
  const found = PHARMACIES.find(p => p.code === code);
  if (!found) {
    errEl.textContent = 'الكود مش صح. جرّب واحد من الأكواد التجريبية تحت.';
    return;
  }
  errEl.textContent = '';
  try { localStorage.setItem(SESSION_KEY, found.id); } catch (err) {}
  enter(found);
});

function enter(p) {
  pharmacy = p;
  loginEl.hidden = true;
  appEl.hidden = false;
  $('#phName').textContent = p.name;
  $('#phArea').textContent = p.area + ' — آخر تحديث للقايمة: ' + p.updated;
  buildCats();
  renderList();
}

$('#logout').addEventListener('click', () => {
  try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  pharmacy = null;
  appEl.hidden = true;
  loginEl.hidden = false;
  codeEl.value = '';
});

/* ---------- list ---------- */

function buildCats() {
  const cats = ['الكل'].concat(Array.from(new Set(MEDS.map(m => m.cat))));
  catsEl.innerHTML = cats
    .map(c => '<button class="chip' + (c === activeCat ? ' active' : '') + '" type="button" data-cat="' + esc(c) + '">' + esc(c) + '</button>')
    .join('');
}

catsEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-cat]');
  if (!btn) return;
  activeCat = btn.dataset.cat;
  buildCats();
  renderList();
});

filterEl.addEventListener('input', () => {
  filterText = filterEl.value.trim();
  renderList();
});

function visibleMeds() {
  const nq = norm(filterText);
  return MEDS.filter(m => {
    if (activeCat !== 'الكل' && m.cat !== activeCat) return false;
    if (!nq) return true;
    return medMatches(m, nq);
  });
}

function renderList() {
  const stock = getStock();
  const mine = stock[pharmacy.id] || [];
  const meds = visibleMeds();

  listEl.innerHTML = meds.length
    ? meds.map((m, i) => {
        const on = mine.indexOf(m.id) !== -1;
        return '<div class="med-row' + (on ? ' on' : '') + '">' +
          '<div class="info">' +
            '<div class="n">' + esc(m.ar) + '</div>' +
            '<div class="s">' + esc(m.ingAr) + ' — ' + esc(m.form) + '</div>' +
          '</div>' +
          '<button class="switch" type="button" role="switch" aria-checked="' + on + '"' +
            ' aria-label="' + esc(m.ar) + '" data-med="' + esc(m.id) + '"></button>' +
        '</div>';
      }).join('')
    : '<div class="med-row"><div class="info"><div class="s">مفيش دوا بالاسم ده في القايمة.</div></div></div>';

  $('#statOn').textContent = mine.length;
  $('#statTotal').textContent = MEDS.length;
  $('#statCat').textContent = new Set(MEDS.map(m => m.cat)).size;
}

listEl.addEventListener('click', e => {
  const sw = e.target.closest('.switch');
  if (!sw) return;
  const id = sw.dataset.med;
  const med = MEDS.find(m => m.id === id);
  const next = sw.getAttribute('aria-checked') !== 'true';

  setStock(pharmacy.id, id, next);
  sw.setAttribute('aria-checked', String(next));
  const row = sw.closest('.med-row');
  if (row) row.classList.toggle('on', next);

  const stock = getStock();
  $('#statOn').textContent = (stock[pharmacy.id] || []).length;
  $('#savedLine').textContent = 'آخر حفظ: ' + timeNow();
  toast(next ? 'اتحفظ: ' + med.ar + ' موجود' : 'اتحفظ: ' + med.ar + ' مش موجود');
});

/* ---------- boot ---------- */

let saved = null;
try { saved = localStorage.getItem(SESSION_KEY); } catch (e) {}
const session = saved && PHARMACIES.find(p => p.id === saved);
if (session) enter(session);
else loginEl.hidden = false;
