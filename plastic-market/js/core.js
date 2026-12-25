/* ============================================================
   سوق البلاستيك — core: api, helpers, router
   ============================================================ */
const SB = { url: window.PM_CONFIG.SUPABASE_URL, key: window.PM_CONFIG.SUPABASE_ANON_KEY };

const store = {
  get token() { return localStorage.getItem('pm_token') || ''; },
  set token(v) { v ? localStorage.setItem('pm_token', v) : localStorage.removeItem('pm_token'); },
  get user() { try { return JSON.parse(localStorage.getItem('pm_user') || 'null'); } catch (e) { return null; } },
  set user(v) { v ? localStorage.setItem('pm_user', JSON.stringify(v)) : localStorage.removeItem('pm_user'); }
};

const S = {
  installPrompt: null,
  installed: (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true,
  user: store.user,
  token: store.token,
  listings: [],
  filters: { kind: '', material: '', city: '', min: '', max: '', q: '' },
  cfg: { monthly_fee: '1000', vodafone_cash: '', whatsapp: '', app_name: 'سوق البلاستيك' },
  loading: false,
  draftImages: []
};

const GOVS = ['أسيوط','القاهرة','الجيزة','الإسكندرية','القليوبية','الشرقية','الدقهلية','البحيرة','المنوفية','الغربية','كفر الشيخ','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء','بني سويف','الفيوم','المنيا','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح'];
const MATERIALS = ['PET','HDPE','PP','LDPE','PVC','ABS','PS','أخرى'];

/* ---------- api ---------- */
async function rpc(fn, args = {}) {
  const res = await fetch(`${SB.url}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: {
      'apikey': SB.key,
      'Authorization': 'Bearer ' + SB.key,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) {
    let msg = 'مشكلة في الاتصال، جرب تاني';
    try { const j = await res.json(); if (j && j.message) msg = j.message; } catch (e) {}
    throw new Error(msg);
  }
  return res.json();
}

/* ---------- helpers ---------- */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function num(n) {
  if (n == null || n === '') return '—';
  const v = Number(n);
  if (isNaN(v)) return '—';
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
function money(n) {
  if (n == null || n === '') return 'اتفق';
  return num(n) + ' ج';
}
function timeAgo(iso) {
  const d = new Date(iso);
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 60) return 'دلوقتي';
  const m = Math.floor(s / 60);
  if (m < 60) return `من ${m} دقيقة`;
  const h = Math.floor(m / 60);
  if (h < 24) return `من ${h} ساعة`;
  const days = Math.floor(h / 24);
  if (days === 1) return 'امبارح';
  if (days < 30) return `من ${days} يوم`;
  const mo = Math.floor(days / 30);
  if (mo < 12) return `من ${mo} شهر`;
  return `من ${Math.floor(mo / 12)} سنة`;
}
function dateShort(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
}
function waLink(phone, text) {
  let p = String(phone || '').replace(/[^0-9]/g, '');
  if (p.startsWith('0')) p = '20' + p.slice(1);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}
function telLink(phone) { return 'tel:' + String(phone || '').replace(/\s/g, ''); }

function toast(msg, type = '') {
  const wrap = document.getElementById('toasts');
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 2600);
  setTimeout(() => el.remove(), 3000);
}

function openSheet(html) {
  const ov = document.getElementById('overlay');
  const sh = document.getElementById('sheet');
  sh.innerHTML = html;
  ov.classList.add('on');
  document.body.classList.add('locked');
  requestAnimationFrame(() => sh.classList.add('on'));
}
function closeSheet() {
  const ov = document.getElementById('overlay');
  const sh = document.getElementById('sheet');
  sh.classList.remove('on');
  ov.classList.remove('on');
  document.body.classList.remove('locked');
  setTimeout(() => { if (!ov.classList.contains('on')) sh.innerHTML = ''; }, 260);
}

function setUser(user, token) {
  S.user = user;
  store.user = user;
  if (token) { S.token = token; store.token = token; }
  paintAvatar();
}
function logout() {
  const t = S.token;
  if (t) rpc('pm_logout', { p_token: t }).catch(() => {});
  S.user = null; S.token = '';
  store.user = null; store.token = '';
  paintAvatar();
}
function paintAvatar() {
  const el = document.getElementById('topAvatar');
  if (!el) return;
  const n = S.user && S.user.name ? S.user.name.trim() : '';
  el.textContent = n ? n.slice(0, 1) : '؟';
}

function isActiveUser(u) {
  if (!u || !u.is_active) return false;
  if (!u.active_until) return true;
  return new Date(u.active_until) > new Date();
}

function requireLogin(next) {
  if (S.user && S.token) return true;
  location.hash = '#/login?next=' + encodeURIComponent(next || location.hash);
  return false;
}

async function loadConfig() {
  try {
    const c = await rpc('pm_public_config');
    if (c) S.cfg = Object.assign(S.cfg, c);
  } catch (e) {}
}

async function refreshUser() {
  if (!S.token) return;
  try {
    const r = await rpc('pm_me', { p_token: S.token });
    if (r && r.ok) setUser(r.user);
    else if (r && !r.ok) { S.user = null; S.token = ''; store.user = null; store.token = ''; paintAvatar(); }
  } catch (e) {}
}

/* ---------- images ---------- */
function compressImage(file, maxSide = 1000, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width: w, height: h } = img;
        if (w > h && w > maxSide) { h = Math.round(h * maxSide / w); w = maxSide; }
        else if (h >= w && h > maxSide) { w = Math.round(w * maxSide / h); h = maxSide; }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('الصورة مش مقروءة'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('الصورة مش مقروءة'));
    reader.readAsDataURL(file);
  });
}

/* ---------- install app ---------- */
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  S.installPrompt = e;
  paintInstall();
});
window.addEventListener('appinstalled', () => {
  S.installed = true;
  S.installPrompt = null;
  paintInstall();
  toast('التطبيق اتنزّل على شاشتك', 'ok');
});

function isIOS() {
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  return /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
}

function installCardHtml() {
  if (S.installed) return '';
  return `
    <div class="install-card" id="installCard">
      <div class="ic">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:20px;height:20px;max-width:20px;max-height:20px"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>
      </div>
      <div class="grow">
        <b>نزّل التطبيق على شاشتك</b>
        <span>تفتحه من غير متصفح، زي أي تطبيق</span>
      </div>
      <button class="btn-install" id="installBtn">نزّل التطبيق</button>
    </div>`;
}

function paintInstall() {
  const slot = document.getElementById('installSlot');
  if (slot) {
    slot.innerHTML = installCardHtml();
    const b = document.getElementById('installBtn');
    if (b) b.onclick = startInstall;
  }
  const row = document.getElementById('installRow');
  if (row) {
    row.style.display = S.installed ? 'none' : '';
    row.onclick = startInstall;
  }
  const rowInstalled = document.getElementById('installedRow');
  if (rowInstalled) rowInstalled.style.display = S.installed ? '' : 'none';
}

async function startInstall() {
  if (S.installed) { toast('التطبيق متثبت على شاشتك', 'ok'); return; }
  if (S.installPrompt) {
    const p = S.installPrompt;
    S.installPrompt = null;
    try {
      p.prompt();
      const res = await p.userChoice;
      if (res && res.outcome === 'accepted') {
        S.installed = true;
        paintInstall();
        toast('التطبيق اتنزّل على شاشتك', 'ok');
        return;
      }
    } catch (e) {}
  }
  showInstallSteps();
}

function showInstallSteps() {
  const ios = isIOS();
  openSheet(`
    <div class="sheet-handle"></div>
    <h3>نزّل التطبيق على شاشتك</h3>
    <p style="font-size:13px;color:var(--muted);margin:0 0 14px">دقيقة واحدة، وبعدها تفتحه من أيقونة على شاشتك زي أي تطبيق.</p>
    ${ios ? `
      <div class="step"><div class="n">١</div><div><b>دوس على زرار المشاركة</b><p>المربع اللي فيه سهم طالع، تحت في سفاري.</p></div></div>
      <div class="step"><div class="n">٢</div><div><b>اختار «إضافة إلى الشاشة الرئيسية»</b><p>بتلاقيها في القايمة اللي بتفتح.</p></div></div>
      <div class="step"><div class="n">٣</div><div><b>دوس «إضافة»</b><p>الأيقونة هتنزل على شاشتك على طول.</p></div></div>
    ` : `
      <div class="step"><div class="n">١</div><div><b>افتح قايمة المتصفح</b><p>التلات نقط اللي فوق على اليمين في كروم.</p></div></div>
      <div class="step"><div class="n">٢</div><div><b>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»</b><p>لو مش لاقيها، دور «Install app» أو «Add to Home screen».</p></div></div>
      <div class="step"><div class="n">٣</div><div><b>أكد</b><p>الأيقونة هتنزل على شاشتك على طول.</p></div></div>
    `}
    <div class="sheet-actions">
      <button class="btn btn-primary" onclick="closeSheet()">تمام</button>
    </div>
  `);
}

/* ---------- router ---------- */
const routes = {};
let currentRoute = '';

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '') || '';
  const [pathPart, queryPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const query = {};
  (queryPart || '').split('&').filter(Boolean).forEach(kv => {
    const [k, v] = kv.split('=');
    query[decodeURIComponent(k)] = decodeURIComponent(v || '');
  });
  return { parts, query };
}

async function render() {
  const { parts, query } = parseHash();
  const name = parts[0] || 'home';
  const fn = routes[name] || routes.home;
  currentRoute = name;
  document.querySelectorAll('.nav a').forEach(a => {
    a.classList.toggle('on', a.dataset.nav === name || (name === 'listing' && a.dataset.nav === 'home'));
  });
  window.scrollTo(0, 0);
  const view = document.getElementById('view');
  view.innerHTML = '<div class="wrap" style="padding-top:40px"><div class="skel"><div class="skel-i"></div><div class="skel-l"></div><div class="skel-l" style="width:60%"></div></div></div>';
  try {
    await fn({ parts, query, view });
    paintInstall();
  } catch (e) {
    view.innerHTML = `<div class="wrap"><div class="empty"><b>حصلت مشكلة</b><p>${esc(e.message || 'جرب تاني')}</p>
      <button class="btn btn-primary" onclick="location.reload()">حدّث الصفحة</button></div></div>`;
  }
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', async () => {
  paintAvatar();
  await loadConfig();
  if (S.token) await refreshUser();
  render();
  paintInstall();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
});
