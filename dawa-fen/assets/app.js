/* صفحة المريض: بحث عن الدوا + أقرب صيدلية عندها الدوا + البديل */

const $ = sel => document.querySelector(sel);
const qEl = $('#q');
const suggestEl = $('#suggest');
const resultsEl = $('#results');
const chipsEl = $('#chips');
const clearEl = $('#clear');
const stepsEl = $('#steps');

const POPULAR = ['panadol', 'augmentin', 'concor', 'glucophage', 'congestal', 'cetrak', 'nexium', 'zithromax'];

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function icon(name) {
  const paths = {
    call: '<path d="M6.6 3.5h2.2l1.4 3.6-1.8 1.3a11 11 0 0 0 5.2 5.2l1.3-1.8 3.6 1.4v2.2a2.5 2.5 0 0 1-2.7 2.5A15.5 15.5 0 0 1 4.1 6.2 2.5 2.5 0 0 1 6.6 3.5Z"/>',
    wa: '<path d="M12 3.8a8.2 8.2 0 0 0-7 12.4L4 20.2l4.1-1a8.2 8.2 0 1 0 3.9-15.4Zm4.3 11.6c-.2.6-1.1 1.1-1.6 1.2-.5 0-1 .1-2.8-.7a9.4 9.4 0 0 1-3.8-3.8c-.6-1.1-.8-1.9-.7-2.5.1-.5.6-1.2 1-1.4.3-.1.7-.1.9.1l.9 1.6c.1.2.1.4 0 .6l-.5.7c-.1.2-.1.4 0 .5.4.8 1.5 1.9 2.4 2.3.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.7.9c.3.2.4.5.2 1Z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
    pin: '<path d="M12 21s7-6.3 7-11a7 7 0 1 0-14 0c0 4.7 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
}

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

/* ---------------- render ---------------- */

function phRow(med, ph, index) {
  return (
    '<div class="ph rise" style="--d:' + index + '">' +
      '<div class="ph-main">' +
        '<div class="ph-name">' + esc(ph.name) + ' <span class="ph-dist">' + ph.dist + ' كم</span></div>' +
        '<div class="ph-meta">' + esc(ph.area) + '<span class="sep">•</span>' + esc(ph.hours) +
          '<span class="sep">•</span>آخر تحديث: ' + esc(ph.updated) + '</div>' +
        '<div class="ph-actions">' +
          '<a class="btn primary" href="tel:' + esc(ph.phone) + '">' + icon('call') + ' اتصال</a>' +
          '<a class="btn wa" href="' + waLink(med, ph) + '" target="_blank" rel="noopener">' + icon('wa') + ' واتساب</a>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function altCard(med, alt, stock, index) {
  const phs = pharmaciesWith(alt.id, stock);
  const list = phs.length
    ? phs.map(p =>
        '<span class="mini">' + esc(p.name) + ' — ' + p.dist + ' كم · ' +
          '<a href="tel:' + esc(p.phone) + '">اتصال</a> / ' +
          '<a href="' + waLink(alt, p) + '" target="_blank" rel="noopener">واتساب</a></span>'
      ).join('')
    : '<span class="mini" style="background:#f4efe6;color:#7c4a03">مش متسجل عند حد من الخمسة</span>';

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
  const stock = getStock();
  const phs = pharmaciesWith(med.id, stock);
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
          ? '<span class="count-badge">' + phs.length + '</span><span class="ok">صيدلية عندها ' + esc(med.ar) + ' دلوقتي</span>'
          : '<span class="count-badge zero">0</span><span class="no">مش موجود في الخمس صيدليات</span>') +
      '</div>';

  if (phs.length) {
    html += phs.map((p, i) => phRow(med, p, i)).join('');
    html += '<div class="hint">' + icon('pin') + '<span>المسافات من موقعك الحالي — الترتيب من الأقرب للأبعد. كلم الصيدلية تتأكد قبل ما تروح.</span></div>';
  } else {
    html +=
      '<div class="empty-note">' + icon('info') +
        '<div><strong>مفيش حد من الخمس صيدليات معلّم إن ' + esc(med.ar) + ' موجود.</strong>' +
        (alts.length
          ? 'جرّب البديل تحت بنفس المادة الفعالة (' + esc(med.ingAr) + ')، أو كلّم أقرب صيدلية تسأله.'
          : 'كلّم أقرب صيدلية تسأله على المادة الفعالة (' + esc(med.ingAr) + ') بنفسها.') +
        '</div>' +
      '</div>';
  }
  html += '</article>';

  if (!phs.length) {
    if (alts.length) {
      const anyAlt = alts.some(a => pharmaciesWith(a.id, stock).length);
      html += '<h3 class="alt-title">بدائل بنفس المادة الفعالة</h3>';
      html += '<p class="alt-sub">' + (anyAlt
        ? 'أدوية تانية فيها نفس المادة الفعالة، ومعلّم مين عنده منها.'
        : 'البدائل دي متسجلة بس مش موجودة في الخمس صيدليات دلوقتي.') + '</p>';
      html += alts.map((a, i) => altCard(med, a, stock, i)).join('');
    } else {
      html += '<div class="alt" style="margin-top:16px">' +
        '<div class="alt-name">مفيش بديل مسجل بنفس المادة الفعالة</div>' +
        '<p class="alt-sub" style="margin:6px 0 0">' + esc(med.ingAr) + ' متسجل في الدوا ده بس. كلّم الصيدلي القريب يسأله على المادة الفعالة نفسها.</p>' +
        '</div>';
    }
  }

  resultsEl.innerHTML = html;
  if (stepsEl) stepsEl.hidden = true;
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

  if (stepsEl) stepsEl.hidden = true;
  resultsEl.innerHTML =
    '<article class="card rise">' +
      '<h2 class="med-title">مفيش دوا بالاسم ده</h2>' +
      '<p class="alt-sub" style="margin-top:6px">مفيش نتيجة لـ «' + esc(query) + '» في قاعدة البيانات التجريبية (' + MEDS.length + ' دوا).</p>' +
      (near.length
        ? '<div class="chips">' + near.map(m => '<button class="chip" type="button" data-med="' + esc(m.id) + '">' + esc(m.ar) + '</button>').join('') + '</div>'
        : '') +
      '<div class="hint">' + icon('info') + '<span>جرّب الاسم التجاري زي «بنادول»، أو المادة الفعالة زي «باراسيتامول».</span></div>' +
    '</article>';
}

/* ---------------- suggestions ---------------- */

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

/* ---------------- events ---------------- */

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
  if (stepsEl) stepsEl.hidden = false;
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

/* ---------------- show ---------------- */

function show(med) {
  if (!med) return;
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

chipsEl.innerHTML = POPULAR
  .map(id => MEDS.find(m => m.id === id))
  .filter(Boolean)
  .map(m => '<button class="chip" type="button" data-med="' + esc(m.id) + '">' + esc(m.ar) + '</button>')
  .join('');

/* لينك مباشر: index.html?m=zithromax */
const params = new URLSearchParams(location.search);
const deep = params.get('m');
if (deep) {
  const med = MEDS.find(m => m.id === deep);
  if (med) { qEl.value = med.ar; clearEl.classList.add('show'); renderMedicine(med); }
} else if (params.get('q')) {
  const list = findMeds(params.get('q'));
  if (list.length) { qEl.value = list[0].ar; clearEl.classList.add('show'); renderMedicine(list[0]); }
}
