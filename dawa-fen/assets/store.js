/* تخزين بسيط على المتصفح — بيحفظ علامات الصيدلي فورًا ويقراها صفحة المريض */

const STOCK_KEY = 'dawafen_stock_v1';
const SESSION_KEY = 'dawafen_pharmacy';

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function buildSeedStock() {
  const ratio = { p1: 0.74, p2: 0.64, p3: 0.56, p4: 0.49, p5: 0.41 };
  const stock = {};
  PHARMACIES.forEach(p => {
    const set = [];
    MEDS.forEach(m => {
      if (NEVER.indexOf(m.id) !== -1) return;
      const r = (hashStr(m.id + '|' + p.id) % 1000) / 1000;
      if (r < ratio[p.id]) set.push(m.id);
    });
    stock[p.id] = set;
  });

  /* كل دوا (مش في قايمة NEVER) لازم يكون موجود في صيدلية واحدة على الأقل،
     عشان البدائل تبقى ليها معنى */
  MEDS.forEach(m => {
    if (NEVER.indexOf(m.id) !== -1) return;
    const anywhere = PHARMACIES.some(p => stock[p.id].indexOf(m.id) !== -1);
    if (!anywhere) {
      const target = PHARMACIES[hashStr(m.id) % PHARMACIES.length];
      stock[target.id].push(m.id);
    }
  });

  /* الأدوية اليومية موجودة في أغلب الصيدليات */
  ['panadol', 'augmentin', 'concor', 'glucophage', 'cetrak', 'congestal'].forEach(id => {
    PHARMACIES.slice(0, 4).forEach(p => {
      if (stock[p.id].indexOf(id) === -1) stock[p.id].push(id);
    });
  });

  return stock;
}

function getStock() {
  try {
    const raw = localStorage.getItem(STOCK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (e) { /* أول زيارة أو التخزين مقفول */ }
  const seed = buildSeedStock();
  saveStock(seed);
  return seed;
}

function saveStock(stock) {
  try { localStorage.setItem(STOCK_KEY, JSON.stringify(stock)); } catch (e) {}
}

function setStock(pharmacyId, medId, available) {
  const stock = getStock();
  const list = stock[pharmacyId] || (stock[pharmacyId] = []);
  const at = list.indexOf(medId);
  if (available && at === -1) list.push(medId);
  if (!available && at !== -1) list.splice(at, 1);
  saveStock(stock);
  return stock;
}

function pharmaciesWith(medId, stock) {
  return PHARMACIES
    .filter(p => (stock[p.id] || []).indexOf(medId) !== -1)
    .sort((a, b) => a.dist - b.dist);
}

function norm(s) {
  return (s || '').toString().toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/* بحث متسامح مع الإملاء العربي: بنادول / بانادول، أوجمنتين / اوجمنتين */
function loose(s) {
  return norm(s).replace(/[اويىه]/g, '').replace(/\s+/g, '');
}

function medMatches(med, nq) {
  if (!nq) return false;
  const fields = [med.ar, med.en, med.ing, med.ingAr, med.cat];
  const nf = fields.map(norm);
  const tokens = nq.split(' ').filter(Boolean);
  if (tokens.every(t => nf.join(' ').indexOf(t) !== -1)) return true;
  const lq = loose(nq);
  return lq.length > 1 && fields.map(loose).join(' ').indexOf(lq) !== -1;
}

function waLink(med, pharmacy) {
  const text = 'السلام عليكم، عايز أتأكد إن ' + med.ar + ' موجود عندكم النهاردة؟';
  return 'https://wa.me/2' + pharmacy.phone + '?text=' + encodeURIComponent(text);
}
