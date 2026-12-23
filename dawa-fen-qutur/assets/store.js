/* التخزين — المخزون بيبدأ فاضي تمامًا: مفيش صيدلية معلّمة حاجة لحد ما تعلّم بنفسها.
   الحفظ على المتصفح (ديمو). النسخة النهائية بتحفظ على سيرفر وكل الناس بتشوف نفس التحديث. */

const STOCK_KEY = 'dawafen_qutur_stock_v1';
const SESSION_KEY = 'dawafen_qutur_session';
const CUSTOM_KEY = 'dawafen_qutur_custom_v1';
const UPDATED_KEY = 'dawafen_qutur_updated_v1';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return v == null ? fallback : v;
  } catch (e) { return fallback; }
}

function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

/* ---------- الصيدليات ---------- */

function getCustomPharmacies() {
  const list = readJSON(CUSTOM_KEY, []);
  return Array.isArray(list) ? list : [];
}

function allPharmacies() {
  return PHARMACIES.concat(getCustomPharmacies());
}

function getPharmacy(id) {
  return allPharmacies().find(p => p.id === id) || null;
}

function addCustomPharmacy(data) {
  const list = getCustomPharmacies();
  const ph = {
    id: 'c' + Date.now(),
    name: data.name,
    area: data.area,
    phone: data.phone,
    open24: !!data.open24,
    from: data.from || null,
    to: data.to || null,
    code: nextCode(),
    custom: true,
    createdAt: new Date().toISOString()
  };
  list.push(ph);
  writeJSON(CUSTOM_KEY, list);
  return ph;
}

function nextCode() {
  const used = {};
  allPharmacies().forEach(p => { used[String(p.code)] = true; });
  for (let c = 7200; c < 8000; c++) {
    if (!used[String(c)]) return String(c);
  }
  return String(Date.now()).slice(-4);
}

/* ---------- المخزون ---------- */

function getStock() {
  const s = readJSON(STOCK_KEY, {});
  return (s && typeof s === 'object') ? s : {};
}

function saveStock(stock) { writeJSON(STOCK_KEY, stock); }

function stockOf(pharmacyId) {
  const list = getStock()[pharmacyId];
  return Array.isArray(list) ? list : [];
}

function setStock(pharmacyId, medId, available) {
  const stock = getStock();
  const list = Array.isArray(stock[pharmacyId]) ? stock[pharmacyId] : (stock[pharmacyId] = []);
  const at = list.indexOf(medId);
  if (available && at === -1) list.push(medId);
  if (!available && at !== -1) list.splice(at, 1);
  saveStock(stock);
  touch(pharmacyId);
  return stock;
}

function pharmaciesWith(medId) {
  return allPharmacies().filter(p => stockOf(p.id).indexOf(medId) !== -1);
}

function pharmaciesMarked() {
  const stock = getStock();
  return Object.keys(stock).filter(id => Array.isArray(stock[id]) && stock[id].length > 0).length;
}

function totalMarked() {
  const stock = getStock();
  return Object.keys(stock).reduce((n, id) => n + ((stock[id] || []).length), 0);
}

/* ---------- وقت آخر تحديث ---------- */

function getUpdated(pharmacyId) {
  const map = readJSON(UPDATED_KEY, {});
  return map[pharmacyId] || null;
}

function touch(pharmacyId) {
  const map = readJSON(UPDATED_KEY, {});
  map[pharmacyId] = new Date().toISOString();
  writeJSON(UPDATED_KEY, map);
}

/* ---------- المواعيد ---------- */

function toMinutes(hhmm) {
  const parts = String(hhmm).split(':').map(Number);
  return parts[0] * 60 + (parts[1] || 0);
}

function isOpenNow(p, now) {
  if (p.open24) return true;
  if (!p.from || !p.to) return null;
  const d = now || new Date();
  const cur = d.getHours() * 60 + d.getMinutes();
  const f = toMinutes(p.from);
  const t = toMinutes(p.to);
  return t > f ? (cur >= f && cur < t) : (cur >= f || cur < t);
}

function hoursText(p) {
  if (p.open24) return '٢٤ ساعة';
  if (p.from && p.to) return clockText(p.from) + ' — ' + clockText(p.to);
  return 'المواعيد مش مسجلة';
}

/* ---------- أرقام وصيغ ---------- */

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

function toAr(value) {
  return String(value).replace(/\d/g, d => AR_DIGITS[+d]);
}

function digits(phone) {
  return String(phone || '')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
}

function isMobilePhone(phone) {
  const d = digits(phone);
  return /^01\d{9}$/.test(d);
}

function clockText(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  const suffix = h < 12 ? 'ص' : 'م';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return toAr(h12) + (m ? ':' + toAr(String(m).padStart(2, '0')) : '') + ' ' + suffix;
}

function fmtWhen(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const yest = new Date(now.getTime() - 864e5);
  const time = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return 'النهاردة ' + time;
  if (d.toDateString() === yest.toDateString()) return 'امبارح ' + time;
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) + ' — ' + time;
}

/* ---------- بحث عربي متسامح ---------- */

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
  return 'https://wa.me/2' + digits(pharmacy.phone) + '?text=' + encodeURIComponent(text);
}
