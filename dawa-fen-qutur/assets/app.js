/* صفحة المريض — بحث عن الدوا، ومين من صيدليات قطور علّم إنه عنده */

const $ = sel => document.querySelector(sel);
const qEl = $('#q');
const suggestEl = $('#suggest');
const resultsEl = $('#results');
const chipsEl = $('#chips');
const clearEl = $('#clear');
const coverageEl = $('#coverage');
const directoryEl = $('#directory');

const POPULAR = ['panadol', 'augmentin', 'concor', 'glucophage', 'congestal', 'cetrak', 'flagyl', 'nexium'];

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function icon(name) {
  const paths = {
    call: '<path d="M6.6 3.5h2.2l1.4 3.6-1.8 1.3a11 11 0 0 0 5.2 5.2l1.3-1.8 3.6 1.4v2.2a2.5 2.5 0 0 1-2.7 2.5A15.5 15.5 0 0 1 4.1 6.2 2.5 2.5 0 0 1 6.6 3.5Z"/>',
    wa: '<path d="M12 3.8a8.2 8.2 0 0 0-7 12.4L4 20.2l4.1-1a8.2 8.2 0 1 0 3.9-15.4Zm4.3 11.6c-.2.6-1.1 1.1-1.6 1.2-.5 0-1 .1-2.8-.7a9.4 9.4 0 0 1-3.8-3.8c-.6-1.1-.8-1.9-.7-2.5.1-.5.6-1.2 1-1.4.3-.1.7-.1.9.1l.9 1.6c.1.2.1.4 0 .6l-.5.7c-.1.2-.1.4 0 .5.4.8 1.5 1.9 2.4 2.3.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.7.9c.3.2.4.5.2 1Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    pin: '<path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    store: '<path d="M4 9.5 6 4h12l2 5.5"/><path d="M4 9.5h16V20H4z"/><path d="M9.5 20v-5.5h5V20"/>'
  };
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
}

/* ---------- بحث ---------- */

function scoreMed(med, nq) {
  if (!medMatches(med, nq)) return 0;
  const tokens = nq.split(' ').filter(Boolean);
  const fields = [med.ar, med.en, med.ing, med.ingAr, med.cat].map(norm);
  const looseFields = [med.ar, med.en, med.ing, med.ingAr, med.cat].map(loose);
  const lq = loose(nq);

  let score = 0;
  fields.forEach((f, i) => {
    const weight = [10, 8, 9, 7, 3][i];
    if (f === nq) score = Math.max(score, 100 + weight);
    else if (f.indexOf(nq) === 0) score = Math.max(score, 80 + weight);
    else if (f.indexOf(nq) !== -1) score = Math.max(score, 55 + weight);
    else if (tokens.every(t => f.indexOf(t) !== -1)) score = Math.max(score, 30 + weight);
    else if (lq && looseFields[i].indexOf(lq) !== -1) score = Math.max(score, 20 + weight);
  });
  return score;
}

function findMeds(query) {
  const nq = norm(query);
  if (!nq) return [];
  return MEDS
    .map(m => ({ m, s: scoreMed(m, nq) }))
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s || a.m.ar.localeCompare(b.m.ar, 'ar'))
    .map(x => x.m);
}

/* ---------- ترتيب الصيدليات: اللي فاتح الأول ---------- */

function sortPharmacies(list) {
  return list.slice().sort((a, b) => {
    const oa = isOpenNow(a) === true ? 0 : (isOpenNow(a) === null ? 1 : 2);
    const ob = isOpenNow(b) === true ? 0 : (isOpenNow(b) === null ? 1 : 2);
    if (oa !== ob) return oa - ob;
    return a.name.localeCompare(b.name, 'ar');
  });
}

function openBadge(p) {
  const open = isOpenNow(p);
  if (open === true) return '<span class="open-badge on">مفتوح دلوقتي</span>';
  if (open === false) return '<span class="open-badge off">مقفول دلوقتي</span>';
  return '';
}

/* ---------- صف صيدلية ---------- */

function phRow(med, p, index, opts) {
  const o = opts || {};
  const upd = getUpdated(p);
  const metaBits = [esc(p.area), esc(hoursText(p))];
  if (upd) metaBits.push('آخر تحديث: ' + esc(fmtWhen(upd)));
  else if (!o.plain) metaBits.push('لسه محدش علّم من عندها');

  return (
    '<div class="ph rise" style="--d:' + index + '">' +
      '<div class="ph-main">' +
        '<div class="ph-name">' + esc(p.name) + (p.custom ? ' <span class="tag new">جديد</span>' : '') + ' ' + openBadge(p) + '</div>' +
        '<div class="ph-meta">' + metaBits.join('<span class="sep">•</span>') + '</div>' +
        '<div class="ph-actions">' +
          '<a class="btn primary" href="tel:' + esc(digits(p.phone)) + '">' + icon('call') + ' اتصال</a>' +
          (isMobilePhone(p.phone)
            ? '<a class="btn wa" href="' + waLink(med || { ar: 'الدوا' }, p) + '" target="_blank" rel="noopener">' + icon('wa') + ' واتساب</a>'
            : '') +
        '</div>' +
        (p.phone2
          ? '<div class="alt-phone">رقم تاني: <a href="tel:' + esc(digits(p.phone2)) + '">' + esc(p.phone2) + '</a></div>'
          : '') +
      '</div>' +
    '</div>'
  );
}

/* ---------- التغطية (بتتحدث من المخزون الحقيقي) ---------- */

function renderCoverage() {
  const total = allPharmacies().length;
  const marked = pharmaciesMarked();
  coverageEl.innerHTML =
    '<div class="cov">' +
      '<div class="cov-main">' +
        '<span class="cov-n">' + toAr(total) + '</span>' +
        '<span class="cov-t">صيدلية مسجلة في قطور</span>' +
      '</div>' +
      '<div class="cov-sep"></div>' +
      '<div class="cov-main">' +
        '<span class="cov-n' + (marked ? '' : ' zero') + '">' + toAr(marked) + '</span>' +
        '<span class="cov-t">' + (marked ? 'علّمت مخزونها' : 'لسه محدش علّم مخزونه') + '</span>' +
      '</div>' +
    '</div>' +
    '<p class="cov-note">' + (marked
      ? 'المخزون بيتحدّث من الصيدليات نفسها. لو دوا مش معلّم عند حد، كلّم الصيدلية واسأل.'
      : 'التطبيق بيبدأ في قطور دلوقتي — المخزون بيتعلّم من الصيدليات بإيدها، مش من عندنا. لحد ما تعلّم، أرقام الصيدليات تحت جاهزة.') + '</p>';
}

/* ---------- دليل صيدليات قطور ---------- */

function renderDirectory() {
  const list = sortPharmacies(allPharmacies());
  directoryEl.innerHTML =
    '<div class="dir-head">' +
      '<h2>صيدليات قطور المسجلة</h2>' +
      '<span class="dir-count">' + toAr(list.length) + ' صيدلية</span>' +
    '</div>' +
    '<div class="card list-plain">' +
      list.map((p, i) => phRow(null, p, i, { plain: true })).join('') +
    '</div>' +
    '<div class="hint">' + icon('info') + '<span>الأرقام من دليل عام (عنواني و دواء جيت). الأرقام الأرضية مالهاش واتساب، عشان كده زرار الاتصال بس.</span></div>';
}

/* ---------- نتيجة البحث ---------- */

function altCard(alt, index) {
  const phs = sortPharmacies(pharmaciesWith(alt.id));
  const list = phs.length
    ? phs.map(p =>
        '<span class="mini">' + esc(p.name) + ' · ' +
          '<a href="tel:' + esc(digits(p.phone)) + '">اتصال</a>' +
          (isMobilePhone(p.phone) ? ' / <a href="' + waLink(alt, p) + '" target="_blank" rel="noopener">واتساب</a>' : '') +
        '</span>'
      ).join('')
    : '<span class="mini muted">محدش علّم إنه عنده البديل ده لسه</span>';

  return (
    '<div class="alt rise" style="--d:' + index + '">' +
      '<div class="alt-top">' +
        '<span class="alt-name">' + esc(alt.ar) + '</span>' +
        '<span class="alt-en">' + esc(alt.en) + '</span>' +
        '<span class="tag">' + esc(alt.form) + '</span>' +
      '</div>' +
      '<div class="alt-ph">' + list + '</div>' +
    '</div>'
  );
}

function renderMedicine(med) {
  const phs = sortPharmacies(pharmaciesWith(med.id));
  const alts = MEDS.filter(m => m.ing === med.ing && m.id !== med.id);
  let html = '';

  html +=
    '<article class="card rise">' +
      '<div class="med-head">' +
        '<div>' +
          '<h2 class="med-title">' + esc(med.ar) + '</h2>' +
          '<p class="med-en">' + esc(med.en) + '</p>' +
        '</div>' +
        '<span class="tag">' + esc(med.cat) + '</span>' +
      '</div>' +
      '<div class="med-ing">' + icon('info') +
        '<span class="ing-wrap"><span>المادة الفعالة: <b>' + esc(med.ingAr) + '</b></span>' +
        '<span class="ing-en" dir="ltr">' + esc(med.ing) + '</span></span>' +
      '</div>' +
      '<div class="status-line">' +
        (phs.length
          ? '<span class="count-badge">' + toAr(phs.length) + '</span><span class="ok">صيدلية في قطور علّمت إن عندها ' + esc(med.ar) + '</span>'
          : '<span class="no-dot"></span><span class="no">مفيش صيدلية علّمت إنها عندها ' + esc(med.ar) + ' لسه</span>') +
      '</div>';

  if (phs.length) {
    html += phs.map((p, i) => phRow(med, p, i)).join('');
    html += '<div class="hint">' + icon('clock') + '<span>الصيدليات اللي فاتحة دلوقتي فوق. كلم الصيدلية تتأكد قبل ما تروح — المخزون بيتغيّر على مدار اليوم.</span></div>';
  } else {
    const askable = sortPharmacies(allPharmacies()).slice(0, 4);
    html +=
      '<div class="empty-note">' + icon('info') +
        '<div><strong>مفيش صيدلية في قطور علّمت إن ' + esc(med.ar) + ' موجود لحد دلوقتي.</strong>' +
        'التطبيق لسه بيبدأ في قطور، والمخزون بيتعلّم من الصيدليات بإيدها. اسأل واحدة من اللي فاتحة دلوقتي — أو خلي الصيدلية تسجّل وتعلّم اللي عندها في دقيقة.' +
        '</div>' +
      '</div>' +
      '<div class="ask-title">اسأل صيدلية دلوقتي</div>' +
      askable.map((p, i) => phRow(med, p, i)).join('');
  }
  html += '</article>';

  if (!phs.length && alts.length) {
    html += '<h3 class="alt-title">بدائل بنفس المادة الفعالة (' + esc(med.ingAr) + ')</h3>';
    html += '<p class="alt-sub">لو الدوا مش متوفر، الصيدلي ممكن يديك بديل بنفس المادة الفعالة.</p>';
    html += alts.slice(0, 6).map((a, i) => altCard(a, i)).join('');
  } else if (!phs.length && !alts.length) {
    html += '<div class="alt" style="margin-top:14px">' +
      '<div class="alt-name">مفيش بديل مسجل بنفس المادة الفعالة</div>' +
      '<p class="alt-sub" style="margin:6px 0 0">' + esc(med.ingAr) + ' متسجل في الدوا ده بس. كلّم الصيدلي يسأله على المادة الفعالة نفسها.</p>' +
      '</div>';
  }

  resultsEl.innerHTML = html;
}

function renderNoMatch(query) {
  const nq = norm(query);
  const near = MEDS
    .map(m => ({ m, d: Math.min.apply(null, [m.ar, m.en, m.ing, m.ingAr].map(f => {
        const nf = norm(f);
        let same = 0;
        while (same < nf.length && same < nq.length && nf[same] === nq[same]) same++;
        return same;
      })) }))
    .filter(x => x.d >= 2)
    .sort((a, b) => b.d - a.d)
    .slice(0, 4)
    .map(x => x.m);

  resultsEl.innerHTML =
    '<article class="card rise">' +
      '<h2 class="med-title">مفيش دوا بالاسم ده</h2>' +
      '<p class="alt-sub" style="margin-top:6px">مفيش نتيجة لـ «' + esc(query) + '» في القايمة (' + toAr(MEDS.length) + ' دوا شائع في مصر).</p>' +
      (near.length
        ? '<div class="chips">' + near.map(m => '<button class="chip" type="button" data-med="' + esc(m.id) + '">' + esc(m.ar) + '</button>').join('') + '</div>'
        : '') +
      '<div class="hint">' + icon('info') + '<span>جرّب الاسم التجاري زي «بنادول»، أو المادة الفعالة زي «باراسيتامول».</span></div>' +
    '</article>';
}

/* ---------- اقتراحات ---------- */

function renderSuggestions(query) {
  const list = findMeds(query).slice(0, 6);
  if (!query || !list.length) {
    suggestEl.hidden = true;
    suggestEl.innerHTML = '';
    return;
  }
  suggestEl.innerHTML = list.map(m =>
    '<button type="button" data-med="' + esc(m.id) + '">' +
      '<span><span class="s-name">' + esc(m.ar) + '</span><br><span class="s-sub">' + esc(m.ingAr) + ' — ' + esc(m.form) + '</span></span>' +
    '</button>'
  ).join('');
  suggestEl.hidden = false;
}

/* ---------- أحداث ---------- */

let timer = null;
qEl.addEventListener('input', () => {
  const value = qEl.value.trim();
  clearEl.classList.toggle('show', value.length > 0);
  clearTimeout(timer);
  timer = setTimeout(() => {
    renderSuggestions(value);
    if (!value) resultsEl.innerHTML = '';
  }, 120);
});

qEl.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    const list = findMeds(qEl.value);
    suggestEl.hidden = true;
    if (list.length) show(list[0]); else if (qEl.value.trim()) renderNoMatch(qEl.value.trim());
  }
  if (e.key === 'Escape') { suggestEl.hidden = true; }
});

clearEl.addEventListener('click', () => {
  qEl.value = '';
  clearEl.classList.remove('show');
  suggestEl.hidden = true;
  resultsEl.innerHTML = '';
  qEl.focus();
});

suggestEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-med]');
  if (btn) show(MEDS.find(m => m.id === btn.dataset.med));
});

resultsEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-med]');
  if (btn) show(MEDS.find(m => m.id === btn.dataset.med));
});

document.addEventListener('click', e => {
  if (!e.target.closest('.search-box')) suggestEl.hidden = true;
});

chipsEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-med]');
  if (btn) show(MEDS.find(m => m.id === btn.dataset.med));
});

/* ---------- عرض ---------- */

function show(med) {
  if (!med) return;
  currentMed = med;
  qEl.value = med.ar;
  clearEl.classList.add('show');
  suggestEl.hidden = true;
  renderMedicine(med);
  if (history.replaceState) history.replaceState(null, '', '?m=' + med.id);
  requestAnimationFrame(() => {
    const bar = document.querySelector('.topbar');
    const top = resultsEl.getBoundingClientRect().top + window.scrollY - (bar ? bar.offsetHeight : 76) - 12;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  });
}

/* ---------- بدء ---------- */

let currentMed = null;

chipsEl.innerHTML = POPULAR
  .map(id => MEDS.find(m => m.id === id))
  .filter(Boolean)
  .map(m => '<button class="chip" type="button" data-med="' + esc(m.id) + '">' + esc(m.ar) + '</button>')
  .join('');

renderCoverage();
renderDirectory();

async function sync() {
  try { await refreshPharmacies(); } catch (e) { /* جدول الصيدليات مش موجود — التسجيل محلي */ }
  try { await refreshStock(); } catch (e) { return; }
  renderCoverage();
  renderDirectory();
  if (currentMed) renderMedicine(currentMed);
}

sync();

const params = new URLSearchParams(location.search);
const deep = params.get('m');
if (deep) {
  const med = MEDS.find(m => m.id === deep);
  if (med) { currentMed = med; qEl.value = med.ar; clearEl.classList.add('show'); renderMedicine(med); }
} else if (params.get('q')) {
  const list = findMeds(params.get('q'));
  if (list.length) { currentMed = list[0]; qEl.value = list[0].ar; clearEl.classList.add('show'); renderMedicine(list[0]); }
}

/* لو رجع من لوحة الصيدلي في تاب تاني، التغطية تتحدّث */
window.addEventListener('storage', () => { renderCoverage(); renderDirectory(); });
window.addEventListener('focus', () => { sync(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
