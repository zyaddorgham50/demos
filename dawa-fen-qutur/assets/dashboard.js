/* لوحة الصيدلي — دخول بكود، تسجيل صيدلية جديدة، تعليم الأدوية، حفظ فوري */

const $ = sel => document.querySelector(sel);
const loginEl = $('#login');
const registerEl = $('#register');
const doneEl = $('#done');
const appEl = $('#app');
const codeEl = $('#code');
const errEl = $('#loginErr');
const regErrEl = $('#regErr');
const listEl = $('#list');
const catsEl = $('#cats');
const filterEl = $('#filter');
const toastEl = $('#toast');
const emptyHintEl = $('#emptyHint');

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
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1600);
}

function showOnly(section) {
  [loginEl, registerEl, doneEl, appEl].forEach(el => { el.hidden = el !== section; });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- أكواد الدخول ---------- */

function renderCodeChips() {
  $('#codeChips').innerHTML = allPharmacies()
    .map(p => '<button class="chip" type="button" data-code="' + esc(p.code) + '">' + esc(p.code) + ' — ' + esc(p.name) + '</button>')
    .join('');
}

$('#codeChips').addEventListener('click', e => {
  const btn = e.target.closest('button[data-code]');
  if (btn) { codeEl.value = btn.dataset.code; codeEl.focus(); }
});

/* ---------- دخول ---------- */

$('#loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const code = digits(codeEl.value);
  const found = allPharmacies().find(p => String(p.code) === code);
  if (!found) {
    errEl.textContent = 'الكود مش صح. جرّب واحد من أكواد الصيدليات تحت، أو سجّل صيدليتك.';
    return;
  }
  errEl.textContent = '';
  try { localStorage.setItem(SESSION_KEY, found.id); } catch (err) {}
  enter(found);
});

$('#toRegister').addEventListener('click', e => { e.preventDefault(); showOnly(registerEl); });
$('#toLogin').addEventListener('click', e => { e.preventDefault(); showOnly(loginEl); });

/* ---------- تسجيل صيدلية ---------- */

$('#rHours').addEventListener('change', () => {
  $('#timeRow').hidden = $('#rHours').value !== 'day';
});

$('#regForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#rName').value.trim();
  const area = $('#rArea').value.trim();
  const phone = digits($('#rPhone').value);
  const mode = $('#rHours').value;

  if (name.length < 3) { regErrEl.textContent = 'اكتب اسم الصيدلية.'; return; }
  if (area.length < 3) { regErrEl.textContent = 'اكتب العنوان أو أقرب علامة.'; return; }
  if (!(/^01\d{9}$/.test(phone) || /^0[2-9]\d{7,8}$/.test(phone))) {
    regErrEl.textContent = 'الرقم مش مظبوط — اكتب موبايل ٠١xxxxxxxxx أو أرضي زي ٠٤٠xxxxxxx.';
    return;
  }
  if (allPharmacies().some(p => digits(p.phone) === phone)) {
    regErrEl.textContent = 'الرقم ده مسجل بالفعل لصيدلية تانية.';
    return;
  }
  regErrEl.textContent = '';

  const ph = addCustomPharmacy({
    name: name,
    area: area,
    phone: phone,
    open24: mode === '24',
    from: mode === 'day' ? $('#rFrom').value : null,
    to: mode === 'day' ? $('#rTo').value : null
  });

  try { localStorage.setItem(SESSION_KEY, ph.id); } catch (err) {}
  renderCodeChips();

  $('#doneName').textContent = ph.name + ' — ' + ph.area;
  $('#doneCode').textContent = ph.code;
  showOnly(doneEl);
  $('#doneEnter').onclick = () => enter(ph);
});

/* ---------- اللوحة ---------- */

function enter(p) {
  pharmacy = p;
  showOnly(appEl);
  $('#phName').textContent = p.name;
  $('#phArea').textContent = p.area + ' · ' + hoursText(p) + ' · كود الصيدلية ' + p.code;
  activeCat = 'الكل';
  filterText = '';
  filterEl.value = '';
  buildCats();
  renderList();
}

$('#logout').addEventListener('click', () => {
  try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  pharmacy = null;
  codeEl.value = '';
  errEl.textContent = '';
  showOnly(loginEl);
});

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
  const mine = stockOf(pharmacy.id);
  const meds = visibleMeds();

  listEl.innerHTML = meds.length
    ? meds.map(m => {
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

  $('#statOn').textContent = toAr(mine.length);
  $('#statTotal').textContent = toAr(MEDS.length);
  $('#statCat').textContent = toAr(new Set(MEDS.map(m => m.cat)).size);
  emptyHintEl.hidden = mine.length > 0;

  const upd = getUpdated(pharmacy.id);
  $('#savedLine').textContent = upd ? 'آخر تحديث لقايمتك: ' + fmtWhen(upd) : 'لسه محدش علّم حاجة من صيدليتك';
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

  const mine = stockOf(pharmacy.id);
  $('#statOn').textContent = toAr(mine.length);
  $('#savedLine').textContent = 'آخر تحديث لقايمتك: النهاردة ' + timeNow();
  emptyHintEl.hidden = mine.length > 0;
  toast(next ? 'اتحفظ: ' + med.ar + ' موجود' : 'اتحفظ: ' + med.ar + ' مش موجود');
});

/* ---------- بدء ---------- */

renderCodeChips();

const params = new URLSearchParams(location.search);
let saved = null;
try { saved = localStorage.getItem(SESSION_KEY); } catch (e) {}
const session = saved && getPharmacy(saved);

if (params.get('register')) {
  showOnly(registerEl);
} else if (session) {
  enter(session);
} else {
  showOnly(loginEl);
}
