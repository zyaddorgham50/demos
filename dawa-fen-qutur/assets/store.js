/* التخزين — المخزون على سيرفر Supabase، وكل صيدلية ليها كود.
   المتصفح بيحتفظ بآخر نسخة معروفة عشان الصفحة تفتح على طول، وبعدها بتتحدّث من السيرفر.
   المخزون بيبدأ فاضي: مفيش صف لأي صيدلية غير لما تعلّم بنفسها. */

const STOCK_KEY = 'dawafen_qutur_stock_v2';
const UPDATED_KEY = 'dawafen_qutur_updated_v2';
const SESSION_KEY = 'dawafen_qutur_session';
const CUSTOM_KEY = 'dawafen_qutur_custom_v1';
const PHARMACIES_KEY = 'dawafen_qutur_pharmacies_v1';

/* ---------- التخزين المحلي ---------- */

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

function getServerPharmacies() {
  const list = readJSON(PHARMACIES_KEY, []);
  return Array.isArray(list) ? list : [];
}

function allPharmacies() {
  const seen = {};
  const out = [];
  /* السيرفر الأول (هو المصدر)، وبعده القايمة المدمجة كنسخة احتياطية لو السيرفر وقع */
  getServerPharmacies().concat(PHARMACIES, getCustomPharmacies()).forEach(p => {
    if (p && p.code && !seen[p.code]) { seen[p.code] = true; out.push(p); }
  });
  return out;
}

function getPharmacy(id) {
  return allPharmacies().find(p => p.id === id) || null;
}

function getPharmacyByCode(code) {
  return allPharmacies().find(p => String(p.code) === String(code)) || null;
}

/* التسجيل بيروح للسيرفر الأول. لو السيرفر رفض، بنرمي الخطأ عشان الصفحة تقول للصيدلي إنها ما اتسجلتش */
async function addCustomPharmacy(data) {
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
  await savePharmacyToServer(ph);
  const list = getCustomPharmacies();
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

function cacheStock(stock) { writeJSON(STOCK_KEY, stock); }

function stockOf(pharmacyOrCode) {
  const code = typeof pharmacyOrCode === 'object' ? pharmacyOrCode.code : pharmacyOrCode;
  const list = getStock()[code];
  return Array.isArray(list) ? list : [];
}

function pharmaciesWith(medId) {
  return allPharmacies().filter(p => stockOf(p).indexOf(medId) !== -1);
}

function pharmaciesMarked() {
  const stock = getStock();
  return Object.keys(stock).filter(code => Array.isArray(stock[code]) && stock[code].length > 0).length;
}

/* ---------- وقت آخر تحديث ---------- */

function getUpdated(pharmacyOrCode) {
  const code = typeof pharmacyOrCode === 'object' ? pharmacyOrCode.code : pharmacyOrCode;
  return readJSON(UPDATED_KEY, {})[code] || null;
}

/* ---------- السيرفر ---------- */

function sbReady() {
  return typeof SUPABASE_URL === 'string' && SUPABASE_URL.indexOf('http') === 0
    && typeof SUPABASE_ANON_KEY === 'string' && SUPABASE_ANON_KEY.length > 20;
}

function sbHeaders(extra) {
  return Object.assign({
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
    'Content-Type': 'application/json'
  }, extra || {});
}

/* بيقرا كل صفوف المخزون مرة واحدة، ويحدّث نسخة المتصفح */
async function refreshStock() {
  if (!sbReady()) return getStock();
  const res = await fetch(SUPABASE_URL + '/rest/v1/pharmacy_stock?select=pharmacy_code,drug_id,in_stock,updated_at', { headers: sbHeaders() });
  if (!res.ok) throw new Error('stock ' + res.status);
  const rows = await res.json();
  const stock = {};
  const updated = {};
  (rows || []).forEach(r => {
    if (r.in_stock) {
      const code = String(r.pharmacy_code);
      (stock[code] = stock[code] || []).push(r.drug_id);
    }
    if (r.updated_at) {
      const code = String(r.pharmacy_code);
      if (!updated[code] || String(r.updated_at) > String(updated[code])) updated[code] = r.updated_at;
    }
  });
  cacheStock(stock);
  writeJSON(UPDATED_KEY, updated);
  return stock;
}

/* بيعلّم دوا موجود/مش موجود لصيدلية، على السيرفر */
async function setStock(pharmacyOrCode, drugId, available) {
  const code = typeof pharmacyOrCode === 'object' ? pharmacyOrCode.code : pharmacyOrCode;

  /* تحديث فوري في المتصفح عشان الضغطة تبان على طول */
  const stock = getStock();
  const list = Array.isArray(stock[code]) ? stock[code] : (stock[code] = []);
  const at = list.indexOf(drugId);
  if (available && at === -1) list.push(drugId);
  if (!available && at !== -1) list.splice(at, 1);
  cacheStock(stock);

  const now = new Date().toISOString();
  const updated = readJSON(UPDATED_KEY, {});
  updated[code] = now;
  writeJSON(UPDATED_KEY, updated);

  if (!sbReady()) return { offline: true };

  const res = await fetch(SUPABASE_URL + '/rest/v1/pharmacy_stock', {
    method: 'POST',
    headers: sbHeaders({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{ pharmacy_code: String(code), drug_id: drugId, in_stock: !!available, updated_at: now }])
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error('save ' + res.status + ' ' + body.slice(0, 120));
  }
  return { ok: true };
}

/* تسجيل صيدلية جديدة على السيرفر (لو الجدول موجود) */
async function savePharmacyToServer(ph) {
  if (!sbReady()) return;
  const res = await fetch(SUPABASE_URL + '/rest/v1/pharmacies', {
    method: 'POST',
    headers: sbHeaders({ 'Prefer': 'resolution=merge-duplicates,return=minimal' }),
    body: JSON.stringify([{
      code: String(ph.code),
      name: ph.name,
      area: ph.area,
      phone: ph.phone,
      open24: !!ph.open24,
      from_time: ph.from || null,
      to_time: ph.to || null,
      created_at: new Date().toISOString()
    }])
  });
  if (!res.ok) throw new Error('pharmacy ' + res.status);
}

/* صيدليات سجّلها ناس من أجهزة تانية */
async function refreshPharmacies() {
  if (!sbReady()) return getServerPharmacies();
  const res = await fetch(SUPABASE_URL + '/rest/v1/pharmacies?select=code,name,area,phone,open24,from_time,to_time,created_at', { headers: sbHeaders() });
  if (!res.ok) throw new Error('pharmacies ' + res.status);
  const rows = await res.json();
  const list = (rows || []).map(r => ({
    id: 's' + r.code,
    code: String(r.code),
    name: r.name,
    area: r.area,
    phone: r.phone,
    open24: !!r.open24,
    from: r.from_time || null,
    to: r.to_time || null,
    custom: Number(r.code) >= 7200,
    createdAt: r.created_at || null
  }));
  writeJSON(PHARMACIES_KEY, list);
  return list;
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
