// Unfurling — UI, Editor, Reflect, Months, Threads, Library, Print Book & Annual Rollover

const VALID_IMG_DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const safeImgUrl = s => typeof s === 'string' && VALID_IMG_DATA_URL.test(s);

function cloneJSON(v) {
  return JSON.parse(JSON.stringify(v));
}

function mergeWithDefaultProfile(p) {
  const base = cloneJSON(DEFAULT_PROFILE);
  const src = (p && typeof p === 'object' && !Array.isArray(p)) ? cloneJSON(p) : {};
  const merged = { ...base, ...src };
  if (!safeImgUrl(merged.cover)) merged.cover = DEFAULT_PROFILE.cover;
  if (!merged.quote) merged.quote = merged.footer || DEFAULT_PROFILE.quote;
  if (!Array.isArray(merged.intro) || merged.intro.length < 2) {
    merged.intro = [...DEFAULT_PROFILE.intro];
  }
  if (!Array.isArray(merged.threads) || merged.threads.length !== 5) {
    merged.threads = cloneJSON(DEFAULT_PROFILE.threads);
  }
  if (!Array.isArray(merged.themes) || merged.themes.length !== 12) {
    merged.themes = [...DEFAULT_PROFILE.themes];
  }
  if (!Array.isArray(merged.prompts) || merged.prompts.length !== 14) {
    merged.prompts = [...DEFAULT_PROFILE.prompts];
  }
  if (!Array.isArray(merged.books) || !merged.books.length) {
    merged.books = cloneJSON(DEFAULT_PROFILE.books);
  }
  if (!Array.isArray(merged.photos) || merged.photos.length !== 5) {
    merged.photos = [...DEFAULT_PROFILE.photos];
  } else {
    merged.photos = merged.photos.map((img, i) => safeImgUrl(img) ? img : DEFAULT_PROFILE.photos[i]);
  }
  if (!Array.isArray(merged.photoAlt) || merged.photoAlt.length !== 5) {
    merged.photoAlt = [...DEFAULT_PROFILE.photoAlt];
  }
  if (!Array.isArray(merged.monthPhotos) || merged.monthPhotos.length !== 12) {
    merged.monthPhotos = [...DEFAULT_PROFILE.monthPhotos];
  } else {
    merged.monthPhotos = merged.monthPhotos.map((img, i) => safeImgUrl(img) ? img : DEFAULT_PROFILE.monthPhotos[i]);
  }
  if (!Array.isArray(merged.monthPhotoAlt) || merged.monthPhotoAlt.length !== 12) {
    merged.monthPhotoAlt = [...DEFAULT_PROFILE.monthPhotoAlt];
  }
  return merged;
}

function checkProfile(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p) ||
      !Array.isArray(p.threads) || p.threads.length !== 5 ||
      p.threads.some(t => !Array.isArray(t) || t.length < 4 || t.some(x => typeof x !== 'string')) ||
      !Array.isArray(p.themes) || p.themes.length !== 12 ||
      p.themes.some(x => typeof x !== 'string') ||
      !Array.isArray(p.prompts) || p.prompts.length !== 14 ||
      p.prompts.some(x => typeof x !== 'string')) {
    throw Error('Invalid Companion.json format');
  }
  if (p.intro !== undefined && (!Array.isArray(p.intro) || p.intro.length < 2 || p.intro.some(x => typeof x !== 'string'))) {
    throw Error('Invalid intro lines');
  }
  if (p.books !== undefined && (!Array.isArray(p.books) || p.books.some(g => !Array.isArray(g) || typeof g[0] !== 'string' || !Array.isArray(g[1]) || g[1].some(b => typeof b !== 'string')))) {
    throw Error('Invalid reading list');
  }
  if (p.cover !== undefined && p.cover !== '' && !safeImgUrl(p.cover)) throw Error('Invalid cover image');
  if (p.photos && (!Array.isArray(p.photos) || p.photos.length !== 5 || p.photos.some(x => x && !safeImgUrl(x)))) {
    throw Error('Invalid thread photos');
  }
  if (p.photoAlt && (!Array.isArray(p.photoAlt) || p.photoAlt.length !== 5 || p.photoAlt.some(x => typeof x !== 'string'))) {
    throw Error('Invalid thread photo descriptions');
  }
  if (p.monthPhotos && (!Array.isArray(p.monthPhotos) || p.monthPhotos.length !== 12 || p.monthPhotos.some(x => x && !safeImgUrl(x)))) {
    throw Error('Invalid month photos');
  }
  if (p.monthPhotoAlt && (!Array.isArray(p.monthPhotoAlt) || p.monthPhotoAlt.length !== 12 || p.monthPhotoAlt.some(x => typeof x !== 'string'))) {
    throw Error('Invalid month photo descriptions');
  }
  return mergeWithDefaultProfile(p);
}

const DARK_THEME_PALETTES = {
  forest:     { bg: '#111a16', surface: '#18241e', surface2: '#203028', border: '#2e4439', borderStrong: '#436051', forest: '#4d8a6d', deep: '#e6f0ea', soft: '#1f3329', accent: '#d9a452', ink: '#e7efe9', muted: '#adc0b4' },
  coastal:    { bg: '#10181b', surface: '#162227', surface2: '#1e2e35', border: '#2c424c', borderStrong: '#3e5c69', forest: '#4c8ca0', deep: '#e5f0f3', soft: '#1d3139', accent: '#ddb064', ink: '#e5eff2', muted: '#a9bcc3' },
  terracotta: { bg: '#1a1412', surface: '#241c19', surface2: '#2f2521', border: '#463730', borderStrong: '#5e4b42', forest: '#b26e55', deep: '#f4ebe6', soft: '#352620', accent: '#d9a452', ink: '#f2e8e2', muted: '#c2b0a6' },
  plum:       { bg: '#17131a', surface: '#211b25', surface2: '#2c2432', border: '#42364a', borderStrong: '#5a4a65', forest: '#9a7cb0', deep: '#efe9f4', soft: '#302538', accent: '#d9a452', ink: '#eee8f2', muted: '#b9acc2' },
  meadow:     { bg: '#161811', surface: '#1f2218', surface2: '#292d20', border: '#3e4430', borderStrong: '#555d42', forest: '#8aa054', deep: '#eff2e6', soft: '#2b311e', accent: '#d9a452', ink: '#edf0e4', muted: '#b7bea6' }
};

function getAppearancePref() {
  try {
    const v = localStorage.getItem('unfurling-appearance');
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {}
  return 'system';
}
function isDarkResolved() {
  const pref = getAppearancePref();
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
}
function setAppearancePref(pref) {
  try { localStorage.setItem('unfurling-appearance', pref); } catch {}
  applyThemePalette(profile.themePalette);
  updateAppearanceButtons();
}
function updateAppearanceButtons() {
  const pref = getAppearancePref();
  document.querySelectorAll('[data-set-appearance]').forEach(btn => {
    const active = btn.dataset.setAppearance === pref;
    btn.classList.toggle('primary', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function applyThemePalette(key = profile.themePalette) {
  const dark = isDarkResolved();
  const basePal = THEME_PALETTES[key] || THEME_PALETTES.forest;
  const pal = dark ? (DARK_THEME_PALETTES[key] || DARK_THEME_PALETTES.forest) : basePal;
  const r = document.documentElement.style;
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  r.setProperty('--bg', pal.bg);
  r.setProperty('--surface', dark ? pal.surface : '#fffdf8');
  r.setProperty('--surface-2', pal.surface2);
  r.setProperty('--border', pal.border);
  r.setProperty('--border-strong', dark ? pal.borderStrong : '#adb9a5');
  r.setProperty('--forest', pal.forest);
  r.setProperty('--forest-deep', pal.deep);
  r.setProperty('--forest-soft', pal.soft);
  r.setProperty('--accent', pal.accent);
  r.setProperty('--ink', dark ? pal.ink : '#1e3129');
  r.setProperty('--muted', dark ? pal.muted : '#4b5e55');
}
if (window.matchMedia) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', () => {
      if (getAppearancePref() === 'system') applyThemePalette(profile.themePalette);
    });
  }
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const WEEKDAYS_SHORT = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const THREAD_COLORS = ['#2f5c4e','#466640','#48636d','#644b66','#9c6a27'];
let profile = JSON.parse(JSON.stringify(DEFAULT_PROFILE));
let data = { year: Math.max(2027, new Date().getFullYear()), daily: {}, monthly: {}, thread: {}, ideas: '', ideasByMonth: {}, archives: {} };
let activeYear = Number(data.year) || 2027;
function getTodayISO() {
  const now = new Date();
  if (now.getFullYear() === activeYear) return toISO(now);
  return `${activeYear}-01-01`;
}

let page = 'Home';             // Home | Daily | Reflect | Months | Threads | Library
let selectedDay = getTodayISO();
let selectedMonth = Number(selectedDay.slice(5, 7)) - 1;
let libraryMonth = selectedMonth;
let monthSubtab = 'overview';  // overview | threads | entries
let selectedThread = 0;        // 0..4
let reflectCalMonth = selectedMonth;
let reflectFocusDay = null;    // Optional single-day focus in Reflect calendar
let calModalMonth = selectedMonth;
let searchQuery = '';
let filterThread = 'all';
let filterMonth = 'all';
let toastTimer = null;
const modalStack = [];

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function isValidISODate(k) {
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/.test(k)) return false;
  const [y, m, d] = k.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function valid(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || typeof x.ideas !== 'string' || !x.daily || !x.monthly || !x.thread ||
      [x.daily, x.monthly, x.thread].some(v => typeof v !== 'object' || Array.isArray(v))) throw Error('Invalid journal format');
  for (const [k, v] of Object.entries(x.daily)) {
    if (!isValidISODate(k) || !v || typeof v !== 'object' || Array.isArray(v) || !Array.isArray(v.tags) ||
        v.tags.some(i => !Number.isInteger(i) || i < 0 || i > 4) ||
        ['reflection','joy','release'].some(p => typeof v[p] !== 'string')) throw Error('Invalid daily entry');
  }
  for (const [k, v] of Object.entries(x.monthly)) {
    if (!/^([0-9]|1[01])$/.test(k) || !v || typeof v !== 'object' || Array.isArray(v) || !Array.isArray(v.notes) || v.notes.length !== 5 ||
        v.notes.some(n => typeof n !== 'string') ||
        ['intention','review','chapter'].some(p => typeof v[p] !== 'string')) throw Error('Invalid monthly entry');
  }
  for (const [k, v] of Object.entries(x.thread)) {
    if (!/^[0-4]$/.test(k) || typeof v !== 'string') throw Error('Invalid thread note');
  }
  if (x.ideasByMonth === undefined || x.ideasByMonth === null) {
    x.ideasByMonth = {};
  } else if (typeof x.ideasByMonth !== 'object' || Array.isArray(x.ideasByMonth)) {
    throw Error('Invalid monthly ideas');
  } else {
    for (const [k, v] of Object.entries(x.ideasByMonth)) {
      if (!/^([0-9]|1[01])$/.test(k) || typeof v !== 'string') throw Error('Invalid monthly ideas entry');
      if (!v.trim()) delete x.ideasByMonth[k];
    }
  }
  if (x.year === undefined || x.year === null || x.year === '') {
    const firstKey = Object.keys(x.daily)[0];
    x.year = firstKey ? Number(firstKey.slice(0, 4)) : 2027;
  } else {
    const yr = Number(x.year);
    if (!Number.isInteger(yr) || yr < 2000 || yr > 2100) throw Error('Invalid journal year');
    x.year = yr;
  }
  if (!x.archives || typeof x.archives !== 'object' || Array.isArray(x.archives)) {
    x.archives = {};
  } else {
    for (const [yk, ar] of Object.entries(x.archives)) {
      if (!/^\d{4}$/.test(yk) || !ar || typeof ar !== 'object' || Array.isArray(ar)) {
        throw Error('Invalid archive folder');
      }
    }
  }
  return x;
}

function flushSaveNow() {
  if (typeof syncFlushNow === 'function') syncFlushNow();
}
function save() {
  if (typeof syncSave === 'function') syncSave();
}
function saveProfile() {
  if (typeof syncSaveProfile === 'function') syncSaveProfile();
}
window.addEventListener('pagehide', flushSaveNow);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushSaveNow();
});

let toastDuration = 3200;
function scheduleToastDismiss() {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, toastDuration);
}
function showToast(message, actionLabel, onAction) {
  const toast = $('toast');
  const msg = $('toastMsg');
  const btn = $('toastAction');
  msg.textContent = message;
  toastDuration = actionLabel ? 6500 : 3200;
  if (actionLabel && onAction) {
    btn.textContent = actionLabel;
    btn.hidden = false;
    btn.onclick = () => {
      toast.hidden = true;
      clearTimeout(toastTimer);
      onAction();
    };
  } else {
    btn.hidden = true;
    btn.onclick = null;
  }
  toast.hidden = false;
  scheduleToastDismiss();
}
(() => {
  const toastEl = $('toast');
  if (!toastEl) return;
  const pause = () => clearTimeout(toastTimer);
  const resume = () => { if (!toastEl.hidden) scheduleToastDismiss(); };
  toastEl.addEventListener('mouseenter', pause);
  toastEl.addEventListener('mouseleave', resume);
  toastEl.addEventListener('focusin', pause);
  toastEl.addEventListener('focusout', e => {
    if (!toastEl.contains(e.relatedTarget)) resume();
  });
})();

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function toISO(dt) {
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function formatHumanDate(iso) {
  const dt = parseISO(iso);
  return `${MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
}
function formatWeekday(iso) {
  return WEEKDAYS[parseISO(iso).getDay()];
}
function shiftDay(iso, delta) {
  const dt = parseISO(iso);
  dt.setDate(dt.getDate() + delta);
  const next = toISO(dt);
  if (next < `${activeYear}-01-01` || next > `${activeYear}-12-31`) return iso;
  return next;
}
function hasDailyContent(d) {
  if (!d) return false;
  return Boolean((d.reflection && d.reflection.trim()) || (d.joy && d.joy.trim()) || (d.release && d.release.trim()) || (d.tags && d.tags.length));
}
function hasMonthlyContent(m) {
  if (!m) return false;
  return Boolean((m.intention && m.intention.trim()) || (m.review && m.review.trim()) || (m.chapter && m.chapter.trim()) || (m.notes && m.notes.some(n => n && n.trim())));
}
function autoGrow(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.max(el.scrollHeight, el.classList.contains('primary-prompt') ? 150 : 92) + 'px';
}

const EDIT_PHOTO_ICON = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>';

function hexToRgba(hex, alpha) {
  const clean = String(hex || '#173025').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(23, 48, 37, ${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
}

function artBanner(idx, subtitle, title, caption, clickableAttrs = '', isMonth = false) {
  const photo = isMonth ? (profile.monthPhotos?.[idx] || DEFAULT_PROFILE.monthPhotos[idx]) : (profile.photos?.[idx] || DEFAULT_PROFILE.photos[idx]);
  const alt = isMonth ? (profile.monthPhotoAlt?.[idx] || title) : (profile.photoAlt?.[idx] || title);
  const label = isMonth ? MONTHS[idx] : (profile.threads?.[idx]?.[0] || `Thread ${idx + 1}`);
  const isCustomPhoto = isMonth
    ? Boolean(profile.monthPhotos?.[idx] && profile.monthPhotos[idx] !== DEFAULT_PROFILE.monthPhotos[idx])
    : Boolean(profile.photos?.[idx] && profile.photos[idx] !== DEFAULT_PROFILE.photos[idx]);
  const kind = isMonth ? 'month' : 'thread';
  if (clickableAttrs) {
    return `
      <div class="scenic-side-card-wrap">
        <button type="button" class="scenic-side-card" ${clickableAttrs}>
          ${photo ? `<div class="scenic-side-img"><img src="${photo}" alt="${esc(alt)}"></div>` : ''}
          <div class="scenic-side-body">
            <small>${esc(subtitle)}</small>
            <h3>${esc(title)}</h3>
            ${caption ? `<p>${esc(caption)}</p>` : ''}
          </div>
        </button>
        <button type="button" class="photo-edit-btn compact" data-edit-photo-kind="${kind}" data-edit-photo-idx="${idx}" title="Change ${esc(label)} image" aria-label="Change ${esc(label)} image">${EDIT_PHOTO_ICON}</button>
      </div>
    `;
  }
  return `
    <div class="scenic-banner">
      ${photo ? `
        <div class="scenic-banner-img">
          <img src="${photo}" alt="${esc(alt)}">
          <div class="photo-actions-overlay">
            ${isCustomPhoto ? `<button type="button" class="photo-edit-btn photo-reset-btn" data-reset-photo-kind="${kind}" data-reset-photo-idx="${idx}" title="Restore original ${esc(label)} image" aria-label="Restore default ${esc(label)} photo">Reset</button>` : ''}
            <button type="button" class="photo-edit-btn" data-edit-photo-kind="${kind}" data-edit-photo-idx="${idx}" title="Upload a new photo for ${esc(label)}" aria-label="Change ${esc(label)} photo">${EDIT_PHOTO_ICON}<span>Change photo</span></button>
          </div>
        </div>
      ` : ''}
      <div class="scenic-banner-body">
        <small>${esc(subtitle)}</small>
        <h3>${esc(title)}</h3>
        ${caption ? `<p>${esc(caption)}</p>` : ''}
      </div>
    </div>
  `;
}

// ============================================================================
// 4. NAVIGATION
// ============================================================================
const NAV_ITEMS = [
  { id: 'Home', label: 'Home', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/></svg>' },
  { id: 'Daily', label: 'Daily', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>' },
  { id: 'Reflect', label: 'Reflect', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' },
  { id: 'Months', label: 'Months', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" opacity="0.2"/></svg>' },
  { id: 'Threads', label: 'Threads', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V7"/><path d="M12 7c0-3 2.5-4.5 5-4 0 2.5-1.5 4.5-5 4Z"/><path d="M12 12c0-2.5-2.5-4-5-3.5 0 2.5 1.5 4 5 3.5Z"/></svg>' },
  { id: 'Library', label: 'Library', icon: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>' }
];

function renderNav() {
  const buildBtn = item => `
    <button type="button" class="${page === item.id ? 'active' : ''}" data-go="${item.id}" ${page === item.id ? 'aria-current="page"' : ''}>
      ${item.icon}<span>${item.label}</span>
    </button>
  `;
  $('navDesktop').innerHTML = NAV_ITEMS.map(buildBtn).join('');
  $('navMobile').innerHTML = NAV_ITEMS.map(buildBtn).join('');
  applyThemePalette(profile.themePalette);
  $('brandSub').textContent = `${activeYear} Companion`;
  $('footer').textContent = profile.footer;
}

let applyingHashRoute = false;
function buildHashForState() {
  if (page === 'Daily') return `#daily/${selectedDay}`;
  if (page === 'Reflect') return '#reflect';
  if (page === 'Months') return `#months/${selectedMonth}`;
  if (page === 'Threads') return `#threads/${selectedThread}`;
  if (page === 'Library') return `#library/${libraryMonth}`;
  return '#home';
}
function syncHash(replace = false) {
  if (applyingHashRoute) return;
  const nextHash = buildHashForState();
  if (location.hash === nextHash) return;
  try {
    if (replace) history.replaceState(null, '', nextHash);
    else location.hash = nextHash;
  } catch {}
}
function applyHashRoute(hashStr = location.hash) {
  const raw = String(hashStr || '').replace(/^#\/?/, '').trim();
  if (!raw) return false;
  const [section, arg] = raw.split('/');
  const key = (section || '').toLowerCase();
  applyingHashRoute = true;
  try {
    if (key === 'home') { page = 'Home'; return true; }
    if (key === 'reflect') { page = 'Reflect'; return true; }
    if (key === 'daily') {
      page = 'Daily';
      if (arg && isValidISODate(arg) && arg.startsWith(`${activeYear}-`)) {
        setSelectedDay(arg);
      }
      return true;
    }
    if (key === 'months') {
      page = 'Months';
      const m = Number(arg);
      if (Number.isInteger(m) && m >= 0 && m <= 11) selectedMonth = m;
      return true;
    }
    if (key === 'threads') {
      page = 'Threads';
      const t = Number(arg);
      if (Number.isInteger(t) && t >= 0 && t <= 4) selectedThread = t;
      return true;
    }
    if (key === 'library') {
      page = 'Library';
      const m = Number(arg);
      if (Number.isInteger(m) && m >= 0 && m <= 11) libraryMonth = m;
      return true;
    }
  } finally {
    applyingHashRoute = false;
  }
  return false;
}
window.addEventListener('hashchange', () => {
  if ($('journal').hidden) return;
  if (applyHashRoute(location.hash)) {
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
});

function go(p) {
  page = p;
  syncHash(false);
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ============================================================================
// 5. MINI CALENDAR & READING CARD COMPONENTS
// ============================================================================
function renderCalendarWidget(monthIdx, activeISO, scope) {
  const firstDow = new Date(activeYear, monthIdx, 1).getDay();
  const daysInMonth = new Date(activeYear, monthIdx + 1, 0).getDate();
  const mm = String(monthIdx + 1).padStart(2, '0');
  let loggedCount = 0;

  let cells = WEEKDAYS_SHORT.map(d => `<div class="cal-dow" aria-hidden="true">${d[0]}</div>`).join('');
  for (let i = 0; i < firstDow; i++) cells += `<div class="cal-cell empty"></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${activeYear}-${mm}-${String(day).padStart(2, '0')}`;
    const logged = hasDailyContent(data.daily[iso]);
    if (logged) loggedCount++;
    const cls = ['cal-cell', logged ? 'has-entry' : '', iso === activeISO ? 'selected' : ''].join(' ');
    const label = `${MONTHS[monthIdx]} ${day}, ${activeYear}${logged ? ', has reflection' : ''}`;
    cells += `<button type="button" class="${cls}" data-pick-day="${iso}" data-cal-scope="${scope}" aria-label="${label}">${day}</button>`;
  }

  return `
    <div class="cal-widget">
      <div class="cal-head">
        <button type="button" class="btn sm ghost" data-cal-shift="-1" data-cal-scope="${scope}" aria-label="Previous month" ${monthIdx === 0 ? 'disabled' : ''}>←</button>
        <strong>${MONTHS[monthIdx]} ${activeYear}</strong>
        <button type="button" class="btn sm ghost" data-cal-shift="1" data-cal-scope="${scope}" aria-label="Next month" ${monthIdx === 11 ? 'disabled' : ''}>→</button>
      </div>
      <div class="cal-grid">${cells}</div>
      <div class="small muted" style="margin-top:10px; text-align:center;">
        ${loggedCount} ${loggedCount === 1 ? 'day' : 'days'} logged in ${MONTHS[monthIdx]}
      </div>
    </div>
  `;
}

function renderEntryCard(iso, d, showEdit = true) {
  const sections = [];
  if (d.reflection && d.reflection.trim()) {
    sections.push(`<div class="entry-section"><div class="entry-section-label">${esc(profile.prompts[0])}</div><p>${esc(d.reflection)}</p></div>`);
  }
  if (d.joy && d.joy.trim()) {
    sections.push(`<div class="entry-section"><div class="entry-section-label">${esc(profile.prompts[2])}</div><p>${esc(d.joy)}</p></div>`);
  }
  if (d.release && d.release.trim()) {
    sections.push(`<div class="entry-section"><div class="entry-section-label">${esc(profile.prompts[4])}</div><p>${esc(d.release)}</p></div>`);
  }
  const tagHtml = (d.tags && d.tags.length)
    ? `<div class="entry-tags">${d.tags.map(i => `<button type="button" class="tag-chip" style="--pill-color:${THREAD_COLORS[i]}" data-jump-thread-filter="${i}" title="Filter reflections by ${esc(profile.threads[i]?.[0])}"><span class="dot"></span>${esc(profile.threads[i]?.[0])}</button>`).join('')}</div>`
    : '';

  return `
    <article class="entry-card">
      <div class="entry-card-head">
        <div>
          <div class="entry-date-title">${formatHumanDate(iso)}</div>
          <div class="entry-date-sub">${formatWeekday(iso)}</div>
        </div>
        ${showEdit ? `<button type="button" class="btn sm" data-edit-day="${iso}">Edit</button>` : ''}
      </div>
      ${sections.join('') || '<p class="muted small">Tagged day with no written notes yet.</p>'}
      ${tagHtml}
    </article>
  `;
}

// ============================================================================
// 6. VIEWS
// ============================================================================
function renderWideHero() {
  const hero = $('wideHero');
  if (page !== 'Home') {
    hero.hidden = true;
    return;
  }
  const todayIso = getTodayISO();
  const allLogged = Object.entries(data.daily).filter(([, d]) => hasDailyContent(d));
  const todayLogged = hasDailyContent(data.daily[todayIso]);
  const pal = THEME_PALETTES[profile.themePalette] || THEME_PALETTES.forest;
  const coverBg = safeImgUrl(profile.cover)
    ? `linear-gradient(90deg, ${hexToRgba(pal.deep, 0.90)}, ${hexToRgba(pal.deep, 0.72)} 48%, ${hexToRgba(pal.deep, 0.34)} 100%), url('${profile.cover}')`
    : `linear-gradient(135deg, ${pal.deep} 0%, ${pal.forest} 100%)`;

  hero.style.backgroundImage = coverBg;
  hero.innerHTML = `
    <div class="wide-hero-inner">
      <div class="wide-hero-copy">
        <div class="wide-hero-kicker">A Personal Companion · ${activeYear}</div>
        <h1>${esc(profile.title || 'The Year of Unfurling')}</h1>
        <p>${esc(profile.intro[0])}</p>
        <p>${esc(profile.intro[1])}</p>
      </div>
      <div class="wide-hero-actions">
        <button type="button" class="btn-light" data-edit-day="${todayIso}">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
          ${todayLogged ? 'Continue today’s entry' : 'Write today’s reflection'}
        </button>
        <span class="home-hero-meta">${formatWeekday(todayIso)}, ${formatHumanDate(todayIso)} · ${allLogged.length} ${allLogged.length === 1 ? 'day' : 'days'} logged</span>
      </div>
    </div>
  `;
  hero.hidden = false;
}

function renderHomeView() {
  const todayIso = getTodayISO();
  const allLogged = Object.entries(data.daily)
    .filter(([, d]) => hasDailyContent(d))
    .sort((a, b) => b[0].localeCompare(a[0]));
  const todayLogged = hasDailyContent(data.daily[todayIso]);
  const curMonthIdx = parseISO(todayIso).getMonth();
  const archiveYears = Object.keys(data.archives || {}).sort((a, b) => Number(b) - Number(a));
  const curMonthIntention = data.monthly[String(curMonthIdx)]?.intention?.trim();
  const latest = allLogged[0];
  const latestSnippet = latest ? (latest[1].reflection || latest[1].joy || latest[1].release) : '';
  const totalBooks = profile.books.reduce((sum, [, list]) => sum + list.length, 0);
  const ideasMap = data.ideasByMonth || {};
  const curMonthIdeas = (ideasMap[String(curMonthIdx)] || '').trim();
  const fallbackMonthKey = Object.keys(ideasMap)
    .filter(k => (ideasMap[k] || '').trim())
    .sort((a, b) => Number(b) - Number(a))[0];
  const rawIdeasPreview = curMonthIdeas
    || (fallbackMonthKey !== undefined ? ideasMap[fallbackMonthKey].trim() : '')
    || (data.ideas || '').trim();
  const ideasSnippet = rawIdeasPreview.split('\n')[0];

  return `
    <div class="home-intro-strip">
      <p class="home-values-line">${esc(profile.values)}</p>
      <p class="muted" style="margin:0;">${esc(profile.prompts[10])}</p>
    </div>

    <div class="thread-tile-grid">
      ${profile.threads.map((t, i) => `
        <button type="button" class="thread-tile" data-open-thread="${i}">
          <div class="tile-art">
            ${profile.photos[i] ? `<img src="${profile.photos[i]}" alt="${esc(profile.photoAlt?.[i] || t[0])}">` : ''}
          </div>
          <h3>${esc(t[0])}</h3>
          <span class="tile-sub">${esc(t[1])}</span>
          <p>${esc(t[3])}</p>
          <span class="btn sm" aria-hidden="true">Explore thread</span>
        </button>
      `).join('')}
    </div>

    <h2 style="margin-bottom:14px;">Your journal</h2>
    <div class="hub-grid">
      <button type="button" class="hub-card" data-go="Daily">
        <div>
          <div class="hub-card-top">
            <span class="hub-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
            </span>
            <span class="hub-badge">${todayLogged ? 'Today logged' : 'Open page'}</span>
          </div>
          <h3>Daily journal</h3>
          <p>Step through days with the week strip, tag what’s present, and jot a reflection, moment of joy, or release.</p>
        </div>
        <div class="hub-card-foot">
          <span>Open ${formatHumanDate(selectedDay)}</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>

      <button type="button" class="hub-card" data-go="Reflect">
        <div>
          <div class="hub-card-top">
            <span class="hub-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </span>
            <span class="hub-badge">${allLogged.length} ${allLogged.length === 1 ? 'entry' : 'entries'}</span>
          </div>
          <h3>Reflect &amp; search</h3>
          <p>${latestSnippet ? `Latest (${formatHumanDate(latest[0])}): “${esc(latestSnippet.slice(0, 96))}${latestSnippet.length > 96 ? '…' : ''}”` : 'Browse past days on a calendar, filter by thread, or search your writing.'}</p>
        </div>
        <div class="hub-card-foot">
          <span>Browse prior days</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>

      <button type="button" class="hub-card" data-open-month-overview="${curMonthIdx}">
        <div>
          <div class="hub-card-top">
            <span class="hub-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" opacity="0.2"/></svg>
            </span>
            <span class="hub-badge">${MONTHS[curMonthIdx]}</span>
          </div>
          <h3>Monthly pages</h3>
          <p><strong>${esc(profile.themes[curMonthIdx])}</strong> — ${curMonthIntention ? esc(curMonthIntention.slice(0, 95)) + (curMonthIntention.length > 95 ? '…' : '') : `Set a gentle intention, month-end review, and ${activeYear - 1} chapter notes.`}</p>
        </div>
        <div class="hub-card-foot">
          <span>Open ${MONTHS[curMonthIdx]} page</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>

      <button type="button" class="hub-card" data-go="Library">
        <div>
          <div class="hub-card-top">
            <span class="hub-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
            </span>
            <span class="hub-badge">${totalBooks} books</span>
          </div>
          <h3>Reading &amp; ideas</h3>
          <p>${ideasSnippet ? `Notebook: ${esc(ideasSnippet.slice(0, 90))}${ideasSnippet.length > 90 ? '…' : ''}` : esc(profile.prompts[12])}</p>
        </div>
        <div class="hub-card-foot">
          <span>Open collection &amp; notebook</span>
          <span aria-hidden="true">→</span>
        </div>
      </button>



      ${archiveYears.length ? `
        <div class="hub-card wide" style="cursor:default;">
          <div>
            <div class="hub-card-top">
              <div style="display:flex; align-items:center; gap:12px;">
                <span class="hub-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                </span>
                <div>
                  <h3 style="margin:0;">Archived year folders</h3>
                  <p>Browse compiled posts from past years or save any archived year as a PDF book.</p>
                </div>
              </div>
            </div>
            <div class="archive-folder-list">
              ${archiveYears.map(yr => {
                const ar = data.archives[yr];
                const cnt = Object.values(ar.daily || {}).filter(hasDailyContent).length;
                return `
                  <button type="button" class="archive-folder-btn" data-open-archive="${esc(yr)}">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--forest)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                    <span>
                      <strong>${esc(yr)} · ${esc(ar.profileSnapshot?.title || 'Unfurling')}</strong>
                      <span>${cnt} ${cnt === 1 ? 'day' : 'days'} archived</span>
                    </span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      ` : ''}
    </div>

    <div style="display:flex; justify-content:center; margin-top:20px;">
      <button type="button" class="btn ghost sm" id="homeSettingsBtn">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        <span>Settings</span>
      </button>
    </div>
  `;
}

function renderDailyView() {
  const d = data.daily[selectedDay] || { reflection: '', joy: '', release: '', tags: [] };
  const dt = parseISO(selectedDay);
  const mIdx = dt.getMonth();
  const isLogged = hasDailyContent(d);

  // Build 7-day strip (Sunday..Saturday of selectedDay's week)
  const sunday = new Date(dt);
  sunday.setDate(dt.getDate() - dt.getDay());
  let weekHtml = '';
  for (let i = 0; i < 7; i++) {
    const cur = new Date(sunday);
    cur.setDate(sunday.getDate() + i);
    const iso = toISO(cur);
    const inYear = cur.getFullYear() === activeYear;
    const logged = inYear && hasDailyContent(data.daily[iso]);
    const cls = ['week-day', iso === selectedDay ? 'selected' : '', logged ? 'has-entry' : '', !inYear ? 'out-of-year' : ''].join(' ');
    weekHtml += `
      <button type="button" class="${cls}" data-set-day="${iso}" aria-label="${WEEKDAYS[i]}, ${MONTHS[cur.getMonth()]} ${cur.getDate()}${logged ? ', logged' : ''}" ${iso === selectedDay ? 'aria-current="date"' : ''}>
        <span class="wd-name">${WEEKDAYS_SHORT[i]}</span>
        <span class="wd-num">${cur.getDate()}</span>
        <span class="wd-dot" aria-hidden="true"></span>
      </button>
    `;
  }

  const otherKeys = Object.keys(data.daily).filter(k => k !== selectedDay && hasDailyContent(data.daily[k])).sort().reverse();
  const peekKey = otherKeys[0];
  const peekEntry = peekKey ? data.daily[peekKey] : null;
  const peekQuote = peekEntry ? (peekEntry.reflection || peekEntry.joy || peekEntry.release) : '';
  const monthIntention = data.monthly[String(mIdx)]?.intention;

  return `
    <div class="daily-layout">
      <div>
        <div class="date-header">
          <button type="button" class="date-trigger" id="openCalModalBtn" title="Open month calendar">
            <span class="weekday">
              ${formatWeekday(selectedDay)}
              ${isLogged ? '<span class="logged-badge">Logged</span>' : ''}
            </span>
            <span class="full-date">
              ${formatHumanDate(selectedDay)}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.55" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </button>
          <div class="date-nav-group">
            ${selectedDay !== getTodayISO() ? `<button type="button" class="btn sm" id="jumpTodayBtn">Today</button>` : ''}
            <button type="button" class="btn sm" id="prevDayBtn" aria-label="Previous day" ${selectedDay <= `${activeYear}-01-01` ? 'disabled' : ''}>← Prev</button>
            <button type="button" class="btn sm" id="nextDayBtn" aria-label="Next day" ${selectedDay >= `${activeYear}-12-31` ? 'disabled' : ''}>Next →</button>
          </div>
        </div>

        <div class="week-strip" role="group" aria-label="Days in this week">${weekHtml}</div>

        <div class="card">
          <div class="small muted" style="margin-bottom:4px;">Threads present today</div>
          <div class="thread-pills" role="group" aria-label="Tag threads for this day">
            ${profile.threads.map((t, i) => {
              const active = (d.tags || []).includes(i);
              return `
                <button type="button" class="thread-pill ${active ? 'active' : ''}" style="--pill-color:${THREAD_COLORS[i]}" data-toggle-tag="${i}" aria-pressed="${active}" title="${esc(t[1])}">
                  <span class="dot" aria-hidden="true"></span>${esc(t[0])}
                </button>
              `;
            }).join('')}
          </div>

          <div class="prompt-block">
            <label class="prompt-label" for="reflection">
              <span>${esc(profile.prompts[0])}</span>
              <span class="prompt-hint">${esc(profile.prompts[11])}</span>
            </label>
            <textarea id="reflection" class="journal-input primary-prompt" placeholder="${esc(profile.prompts[1])}">${esc(d.reflection)}</textarea>
          </div>

          <div class="prompt-block">
            <label class="prompt-label" for="joy">
              <span>${esc(profile.prompts[2])}</span>
            </label>
            <textarea id="joy" class="journal-input" placeholder="${esc(profile.prompts[3])}">${esc(d.joy)}</textarea>
          </div>

          <div class="prompt-block">
            <label class="prompt-label" for="release">
              <span>${esc(profile.prompts[4])}</span>
            </label>
            <textarea id="release" class="journal-input" placeholder="Leave blank if nothing comes to mind…">${esc(d.release)}</textarea>
          </div>

          <div class="editor-footer">
            <span>Auto-saves as you write · No need to fill every space.</span>
            ${isLogged ? `<button type="button" class="btn sm ghost" id="clearDayBtn">Clear day</button>` : ''}
          </div>
        </div>
      </div>

      <aside class="side-stack">
        ${artBanner(
          mIdx,
          `${MONTHS[mIdx]} Theme · Open month →`,
          profile.themes[mIdx],
          monthIntention ? `Intention: “${monthIntention}”` : 'Set a gentle intention on your Monthly page.',
          `data-open-month-overview="${mIdx}"`,
          true
        )}

        ${peekEntry ? `
          <div class="peek-card">
            <div class="peek-head">
              <span class="peek-label">Recent reflection</span>
              <span class="small muted">${formatHumanDate(peekKey)}</span>
            </div>
            <blockquote>${esc(peekQuote)}</blockquote>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button type="button" class="btn sm" data-edit-day="${peekKey}">Open day</button>
              <button type="button" class="btn sm ghost" data-go="Reflect">All entries →</button>
            </div>
          </div>
        ` : ''}

        <div class="card-soft">
          <div class="small muted" style="text-transform:uppercase; letter-spacing:0.07em; font-size:11px; margin-bottom:4px;">Your values</div>
          <div style="font-family:Georgia,serif; font-size:15px; color:var(--forest-deep); margin-bottom:8px;">${esc(profile.values)}</div>
          <p class="small muted" style="margin:0;">${esc(profile.intro[1])}</p>
        </div>
      </aside>
    </div>
  `;
}

function getFilteredReflectEntries() {
  const allEntries = Object.entries(data.daily)
    .filter(([, d]) => hasDailyContent(d))
    .sort((a, b) => b[0].localeCompare(a[0]));

  if (reflectFocusDay) {
    const entry = data.daily[reflectFocusDay];
    return {
      total: allEntries.length,
      filtered: hasDailyContent(entry) ? [[reflectFocusDay, entry]] : []
    };
  }

  const q = searchQuery.trim().toLowerCase();
  const filtered = allEntries.filter(([k, d]) => {
    if (filterMonth !== 'all' && Number(k.slice(5, 7)) - 1 !== Number(filterMonth)) return false;
    if (filterThread !== 'all' && !(d.tags || []).includes(Number(filterThread))) return false;
    if (q) {
      const hay = `${d.reflection} ${d.joy} ${d.release} ${formatHumanDate(k)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return { total: allEntries.length, filtered };
}

function renderReflectResultsMarkup() {
  const { filtered } = getFilteredReflectEntries();
  let banner = '';

  if (reflectFocusDay) {
    banner = `
      <div class="active-filter-bar">
        <span>Showing <strong>${formatWeekday(reflectFocusDay)}, ${formatHumanDate(reflectFocusDay)}</strong></span>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn sm primary" data-edit-day="${reflectFocusDay}">${hasDailyContent(data.daily[reflectFocusDay]) ? 'Edit day' : 'Write for this day'}</button>
          <button type="button" class="btn sm" id="clearFocusDayBtn">Show all days</button>
        </div>
      </div>
    `;
  }

  if (filtered.length) {
    return banner + filtered.map(([k, d]) => renderEntryCard(k, d, true)).join('');
  }

  if (reflectFocusDay) {
    return banner + `
      <div class="card" style="text-align:center; padding:34px 20px;">
        <p class="muted">Nothing written for ${formatHumanDate(reflectFocusDay)} yet.</p>
        <button type="button" class="btn primary sm" data-edit-day="${reflectFocusDay}">Start writing for this day</button>
      </div>
    `;
  }

  const hasFilters = Boolean(searchQuery.trim() || filterThread !== 'all' || filterMonth !== 'all');
  return `
    <div class="card" style="text-align:center; padding:36px 20px;">
      <p class="muted">${hasFilters ? 'No reflections match those filters.' : 'No daily reflections logged yet.'}</p>
      ${hasFilters
        ? `<button type="button" class="btn sm" id="clearFiltersBtn">Clear filters</button>`
        : `<button type="button" class="btn primary sm" data-go="Daily">Write today’s reflection</button>`}
    </div>
  `;
}

function renderReflectView() {
  const { total, filtered } = getFilteredReflectEntries();
  const activeCalDay = reflectFocusDay || selectedDay;

  return `
    <div style="margin-bottom:18px; display:flex; align-items:flex-end; justify-content:space-between; gap:12px; flex-wrap:wrap;">
      <div>
        <h2>Reflect on prior days</h2>
        <p class="muted small" style="margin:4px 0 0;">Click any day on the calendar to read it here, filter by thread, or search your writing.</p>
      </div>
      <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
        <span class="small muted" id="reflectCount">${filtered.length} of ${total} ${total === 1 ? 'day' : 'days'} shown</span>
      </div>
    </div>

    <div class="reflect-layout">
      <aside class="side-stack">
        ${renderCalendarWidget(reflectCalMonth, activeCalDay, 'reflect')}
        <div class="card-soft">
          <strong style="display:block; font-size:14px; margin-bottom:8px;">Filter by thread</strong>
          <div style="display:flex; flex-wrap:wrap; gap:6px;">
            <button type="button" class="thread-pill ${filterThread === 'all' ? 'active' : ''}" data-filter-thread="all" aria-pressed="${filterThread === 'all'}">All</button>
            ${profile.threads.map((t, i) => {
              const active = String(filterThread) === String(i);
              return `
                <button type="button" class="thread-pill ${active ? 'active' : ''}" style="--pill-color:${THREAD_COLORS[i]}" data-filter-thread="${i}" aria-pressed="${active}">
                  <span class="dot" aria-hidden="true"></span>${esc(t[0])}
                </button>
              `;
            }).join('')}
          </div>
        </div>
      </aside>

      <div>
        <div class="search-bar">
          <div class="search-input-wrap">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input id="reflectSearch" type="search" aria-label="Search reflections" placeholder="Search reflections, joy, or releases…" value="${esc(searchQuery)}">
          </div>
          <select id="reflectMonthSelect" class="filter-select" aria-label="Filter by month">
            <option value="all" ${filterMonth === 'all' ? 'selected' : ''}>All months</option>
            ${MONTHS.map((m, i) => `<option value="${i}" ${String(filterMonth) === String(i) ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>

        <div id="reflectResults">${renderReflectResultsMarkup()}</div>
      </div>
    </div>
  `;
}

function renderMonthsView() {
  const m = data.monthly[String(selectedMonth)] || { intention: '', notes: ['','','','',''], review: '', chapter: '' };
  const mm = String(selectedMonth + 1).padStart(2, '0');
  const monthEntries = Object.entries(data.daily)
    .filter(([k, d]) => k.slice(5, 7) === mm && hasDailyContent(d))
    .sort((a, b) => b[0].localeCompare(a[0]));

  let tabContent = '';
  if (monthSubtab === 'overview') {
    tabContent = `
      <div class="card">
        <div class="prompt-block">
          <label class="prompt-label" for="m_intention">${esc(profile.prompts[5])}</label>
          <textarea id="m_intention" class="journal-input" placeholder="${esc(profile.prompts[6])}">${esc(m.intention)}</textarea>
        </div>
        <div class="prompt-block">
          <label class="prompt-label" for="m_review">${esc(profile.prompts[7])}</label>
          <textarea id="m_review" class="journal-input" placeholder="Gather what shifted, softened, or surprised you…">${esc(m.review)}</textarea>
        </div>
        <div class="prompt-block">
          <label class="prompt-label" for="m_chapter">${esc(profile.chapter)}</label>
          <textarea id="m_chapter" class="journal-input" placeholder="Notes looking back at ${activeYear - 1}…">${esc(m.chapter)}</textarea>
        </div>
      </div>
    `;
  } else if (monthSubtab === 'threads') {
    tabContent = `
      <div class="card">
        <p class="small muted" style="margin-bottom:16px;">Reflect on how each of the five threads showed up in ${MONTHS[selectedMonth]}. Leave any space blank.</p>
        ${profile.threads.map((t, i) => `
          <div class="prompt-block">
            <label class="prompt-label" for="m_note_${i}">
              <span style="display:inline-flex; align-items:center; gap:7px;">
                <span style="width:9px; height:9px; border-radius:50%; background:${THREAD_COLORS[i]};" aria-hidden="true"></span>
                ${esc(t[0])}
              </span>
              <span class="prompt-hint">${esc(t[1])}</span>
            </label>
            <textarea id="m_note_${i}" class="journal-input" placeholder="${esc(t[2])}">${esc(m.notes?.[i] || '')}</textarea>
          </div>
        `).join('')}
      </div>
    `;
  } else {
    tabContent = monthEntries.length
      ? monthEntries.map(([k, d]) => renderEntryCard(k, d, true)).join('')
      : `<div class="card" style="text-align:center; padding:32px;"><p class="muted">No daily reflections logged in ${MONTHS[selectedMonth]} yet.</p><button type="button" class="btn primary sm" data-edit-day="${activeYear}-${mm}-01">Start an entry in ${MONTHS[selectedMonth]}</button></div>`;
  }

  return `
    <div style="margin-bottom:14px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
      <h2>Monthly pages</h2>
      ${hasMonthlyContent(m) ? `<button type="button" class="btn sm ghost" id="clearMonthBtn">Clear ${MONTHS[selectedMonth]} notes</button>` : ''}
    </div>

    <div class="month-scroller" role="tablist" aria-label="Choose a month">
      ${MONTHS.map((name, i) => {
        const count = Object.entries(data.daily).filter(([k, d]) => k.slice(5, 7) === String(i + 1).padStart(2, '0') && hasDailyContent(d)).length;
        return `
          <button type="button" role="tab" aria-selected="${i === selectedMonth}" class="month-chip ${i === selectedMonth ? 'active' : ''}" data-pick-month="${i}">
            <strong>${name}${count ? ` · ${count}` : ''}</strong>
            <span>${esc(profile.themes[i])}</span>
          </button>
        `;
      }).join('')}
    </div>

    <div style="margin-bottom:18px;">
      ${artBanner(selectedMonth, `${MONTHS[selectedMonth]} ${activeYear}`, profile.themes[selectedMonth], `${monthEntries.length} daily ${monthEntries.length === 1 ? 'reflection' : 'reflections'} gathered this month`, '', true)}
    </div>

    <div class="subtabs" role="tablist" aria-label="Monthly sections">
      <button type="button" role="tab" aria-selected="${monthSubtab === 'overview'}" class="${monthSubtab === 'overview' ? 'active' : ''}" data-month-tab="overview">Intention &amp; Review</button>
      <button type="button" role="tab" aria-selected="${monthSubtab === 'threads'}" class="${monthSubtab === 'threads' ? 'active' : ''}" data-month-tab="threads">Five Threads</button>
      <button type="button" role="tab" aria-selected="${monthSubtab === 'entries'}" class="${monthSubtab === 'entries' ? 'active' : ''}" data-month-tab="entries">Daily Days (${monthEntries.length})</button>
    </div>

    ${tabContent}
  `;
}

function renderThreadsView() {
  const t = profile.threads[selectedThread];
  const monthlyHits = MONTHS
    .map((name, i) => ({ name, i, text: data.monthly[String(i)]?.notes?.[selectedThread] || '' }))
    .filter(x => x.text.trim());
  const dailyHits = Object.entries(data.daily)
    .filter(([, d]) => hasDailyContent(d) && (d.tags || []).includes(selectedThread))
    .sort((a, b) => b[0].localeCompare(a[0]));

  return `
    <div style="margin-bottom:16px;">
      <h2>Five threads</h2>
      <p class="muted small" style="margin:4px 0 0;">${esc(profile.prompts[10])}</p>
    </div>

    <div class="thread-tabs" role="tablist" aria-label="Choose a thread">
      ${profile.threads.map((tr, i) => `
        <button type="button" role="tab" aria-selected="${i === selectedThread}" class="thread-tab ${i === selectedThread ? 'active' : ''}" style="--pill-color:${THREAD_COLORS[i]}" data-pick-thread="${i}">
          <strong>${esc(tr[0])}</strong>
          <small>${esc(tr[1])}</small>
        </button>
      `).join('')}
    </div>

    <div style="margin-bottom:18px;">
      ${artBanner(selectedThread, t[1], t[0], `“${t[3]}”`)}
    </div>

    <div class="card" style="margin-bottom:24px;">
      <div class="prompt-block">
        <label class="prompt-label" for="threadnotes">${esc(profile.prompts[8])}</label>
        <textarea id="threadnotes" class="journal-input primary-prompt" placeholder="${esc(t[2])}">${esc(data.thread[String(selectedThread)] || '')}</textarea>
      </div>
    </div>

    ${monthlyHits.length ? `
      <h3 style="margin-bottom:12px;">Monthly notes on ${esc(t[0])}</h3>
      ${monthlyHits.map(x => `
        <article class="entry-card">
          <div class="entry-card-head">
            <div class="entry-date-title">${x.name} · ${esc(profile.themes[x.i])}</div>
            <button type="button" class="btn sm" data-open-month="${x.i}">Open month</button>
          </div>
          <p style="margin:0; white-space:pre-wrap;">${esc(x.text)}</p>
        </article>
      `).join('')}
    ` : ''}

    <h3 style="margin:22px 0 12px;">Daily moments tagged “${esc(t[0])}” (${dailyHits.length})</h3>
    ${dailyHits.length
      ? dailyHits.map(([k, d]) => renderEntryCard(k, d, true)).join('')
      : `<div class="card-soft"><p class="muted small" style="margin:0;">Tag any daily reflection with <strong>${esc(t[0])}</strong> to gather it here.</p></div>`
    }
  `;
}

function renderLibraryView() {
  const ideasMap = data.ideasByMonth || {};
  const curText = ideasMap[String(libraryMonth)] || '';
  const hasCurText = Boolean(curText.trim());
  const legacyText = data.ideas || '';
  const hasLegacy = Boolean(legacyText.trim());
  const monthTheme = profile.themes?.[libraryMonth] || '';

  return `
    <div style="margin-bottom:18px;">
      <h2>Reading &amp; ideas</h2>
      <p class="muted small" style="margin:4px 0 0;">${esc(profile.prompts[12])}</p>
    </div>

    <div class="library-grid">
      <div class="card">
        <h3 style="margin-bottom:6px;">${activeYear} reading collection</h3>
        <p class="small muted" style="margin-bottom:16px;">${esc(profile.prompts[13])}</p>
        ${profile.books.map(([title, list], i) => `
          <div class="book-group">
            <h4><span style="width:8px; height:8px; border-radius:50%; background:${THREAD_COLORS[i % 5]};" aria-hidden="true"></span>${esc(title)}</h4>
            <ul>${list.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="lib-month-bar">
          <button type="button" class="btn sm ghost lib-month-arrow" data-lib-shift="-1" aria-label="Previous month" ${libraryMonth === 0 ? 'disabled' : ''}>←</button>
          <div class="lib-month-heading" aria-live="polite">
            <div class="lib-month-title">${MONTHS[libraryMonth]} ${activeYear}</div>
            ${monthTheme ? `<div class="lib-month-theme">${esc(monthTheme)}</div>` : ''}
          </div>
          <button type="button" class="btn sm ghost lib-month-arrow" data-lib-shift="1" aria-label="Next month" ${libraryMonth === 11 ? 'disabled' : ''}>→</button>
        </div>

        <div class="lib-month-pills" role="tablist" aria-label="Choose a month for quotes, poems, and ideas">
          ${MONTHS.map((name, i) => {
            const populated = Boolean((ideasMap[String(i)] || '').trim());
            const active = i === libraryMonth;
            return `
              <button type="button" role="tab" aria-selected="${active}" class="lib-month-pill ${active ? 'active' : ''} ${populated ? 'has-notes' : ''}" data-lib-month="${i}" aria-label="${name}${populated ? ', has saved notes' : ', blank'}">
                <span>${name.slice(0, 3)}</span>
                <span class="lib-pill-dot" aria-hidden="true"></span>
              </button>
            `;
          }).join('')}
        </div>

        <div class="prompt-block">
          <label class="prompt-label" for="ideas">
            <span>${esc(profile.prompts[9])}</span>
            <span class="lib-status-badge ${hasCurText ? 'saved' : ''}" id="libIdeasStatus">${hasCurText ? 'Saved' : 'Blank'}</span>
          </label>
          <textarea id="ideas" class="journal-input primary-prompt" style="min-height:280px;" placeholder="Keep favorite lines, poems, or quiet sparks for ${MONTHS[libraryMonth]}…">${esc(curText)}</textarea>
        </div>
        <p class="small muted" style="margin:8px 0 0;">Auto-saves to ${MONTHS[libraryMonth]} as you write. Each new month starts blank.</p>

        ${hasLegacy ? `
          <details class="legacy-ideas-box">
            <summary>
              <span>Earlier notes (before monthly grouping)</span>
              <span class="small muted">Edit or clear</span>
            </summary>
            <div class="legacy-ideas-body">
              <label class="sr-only" for="legacyIdeas">Earlier notes</label>
              <textarea id="legacyIdeas" class="journal-input" style="min-height:140px;" placeholder="Earlier quotes, poems, or ideas…">${esc(legacyText)}</textarea>
              <p class="small muted" style="margin:8px 0 0;">Stored separately from monthly quotes so nothing is lost or duplicated. Erase all text here when you no longer need it.</p>
            </div>
          </details>
        ` : ''}
      </div>
    </div>
  `;
}

// ============================================================================
// 7. MAIN RENDER + EVENT WIRING
// ============================================================================
function render() {
  renderNav();
  renderWideHero();
  const main = $('main');
  if (page === 'Home') main.innerHTML = renderHomeView();
  if (page === 'Daily') main.innerHTML = renderDailyView();
  if (page === 'Reflect') main.innerHTML = renderReflectView();
  if (page === 'Months') main.innerHTML = renderMonthsView();
  if (page === 'Threads') main.innerHTML = renderThreadsView();
  if (page === 'Library') main.innerHTML = renderLibraryView();

  main.querySelectorAll('textarea.journal-input').forEach(autoGrow);

  if (page === 'Months') {
    const activeChip = main.querySelector('.month-chip.active');
    if (activeChip) activeChip.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }
  if (page === 'Library') {
    const activeLibPill = main.querySelector('.lib-month-pill.active');
    if (activeLibPill) activeLibPill.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }
  if ($('homeSettingsBtn')) {
    $('homeSettingsBtn').onclick = () => openSettings();
  }
}

let confirmResolver = null;
function showConfirmModal(message, { title = 'Please confirm', okLabel = 'Confirm', cancelLabel = 'Cancel', showCancel = true } = {}) {
  return new Promise(resolve => {
    confirmResolver = resolve;
    $('confirmModalTitle').textContent = title;
    $('confirmModalBody').textContent = message;
    $('confirmOkBtn').textContent = okLabel;
    $('confirmCancelBtn').textContent = cancelLabel;
    $('confirmCancelBtn').hidden = !showCancel;
    openModal('confirmModal');
  });
}
function showNoticeModal(message, title = 'Notice') {
  return showConfirmModal(message, { title, okLabel: 'OK', showCancel: false });
}
function finishConfirm(result) {
  const fn = confirmResolver;
  confirmResolver = null;
  closeModal('confirmModal');
  if (fn) fn(result);
}
$('confirmOkBtn').onclick = () => finishConfirm(true);
$('confirmCancelBtn').onclick = () => finishConfirm(false);
$('confirmModal').onclick = e => { if (e.target === $('confirmModal')) finishConfirm(false); };

function setSelectedDay(iso) {
  selectedDay = iso;
  selectedMonth = Number(iso.slice(5, 7)) - 1;
  if (page === 'Daily') syncHash(true);
}

function captureCurrentDay() {
  const prev = data.daily[selectedDay];
  const entry = prev ? { ...cloneJSON(prev) } : {};
  entry.reflection = $('reflection').value;
  entry.joy = $('joy').value;
  entry.release = $('release').value;
  entry.tags = prev?.tags ? [...prev.tags] : [];
  if (hasDailyContent(entry)) {
    data.daily[selectedDay] = entry;
  } else {
    delete data.daily[selectedDay];
  }
  save();
}

function captureCurrentMonth() {
  const key = String(selectedMonth);
  const existing = data.monthly[key] || { intention: '', notes: ['','','','',''], review: '', chapter: '' };
  if ($('m_intention')) existing.intention = $('m_intention').value;
  if ($('m_review')) existing.review = $('m_review').value;
  if ($('m_chapter')) existing.chapter = $('m_chapter').value;
  for (let i = 0; i < 5; i++) {
    const el = $('m_note_' + i);
    if (el) existing.notes[i] = el.value;
  }
  if (hasMonthlyContent(existing)) {
    data.monthly[key] = existing;
  } else {
    delete data.monthly[key];
  }
  save();
}

const BG_LANDMARKS = ['wideHero', 'main', 'footer', 'navMobile'];
function setBackgroundInert(isInert) {
  document.querySelector('header.topbar')?.toggleAttribute('inert', isInert);
  BG_LANDMARKS.forEach(id => {
    const el = $(id);
    if (el) el.toggleAttribute('inert', isInert);
  });
}
function getFocusableIn(container) {
  return [...container.querySelectorAll('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])')]
    .filter(el => el.offsetParent !== null || el.classList.contains('sr-only'));
}
function openModal(id) {
  const existingIdx = modalStack.findIndex(m => m.id === id);
  if (existingIdx !== -1) modalStack.splice(existingIdx, 1);
  modalStack.push({ id, opener: document.activeElement });
  $(id).hidden = false;
  setBackgroundInert(true);
  const focusables = getFocusableIn($(id));
  if (focusables.length) focusables[0].focus();
}

function closeModal(id) {
  const el = $(id);
  if (!el || el.hidden) return;
  el.hidden = true;
  let opener = null;
  const idx = modalStack.findIndex(m => m.id === id);
  if (idx !== -1) {
    opener = modalStack[idx].opener;
    modalStack.splice(idx, 1);
  }
  if (modalStack.length === 0) {
    setBackgroundInert(false);
  }
  if (opener && typeof opener.focus === 'function' && document.contains(opener)) {
    opener.focus();
  }
}

// Delegated clicks
document.addEventListener('click', e => {
  const goBtn = e.target.closest('[data-go]');
  if (goBtn) { go(goBtn.dataset.go); return; }

  const setDayBtn = e.target.closest('[data-set-day]');
  if (setDayBtn) {
    setSelectedDay(setDayBtn.dataset.setDay);
    render();
    return;
  }

  const editDayBtn = e.target.closest('[data-edit-day]');
  if (editDayBtn) {
    setSelectedDay(editDayBtn.dataset.editDay);
    go('Daily');
    return;
  }

  const openThreadBtn = e.target.closest('[data-open-thread]');
  if (openThreadBtn) {
    selectedThread = Number(openThreadBtn.dataset.openThread);
    go('Threads');
    return;
  }

  const openMonthOverview = e.target.closest('[data-open-month-overview]');
  if (openMonthOverview) {
    selectedMonth = Number(openMonthOverview.dataset.openMonthOverview);
    monthSubtab = 'overview';
    go('Months');
    return;
  }

  const jumpThreadFilter = e.target.closest('[data-jump-thread-filter]');
  if (jumpThreadFilter) {
    filterThread = jumpThreadFilter.dataset.jumpThreadFilter;
    reflectFocusDay = null;
    go('Reflect');
    return;
  }

  const toggleTagBtn = e.target.closest('[data-toggle-tag]');
  if (toggleTagBtn) {
    const idx = Number(toggleTagBtn.dataset.toggleTag);
    const cur = data.daily[selectedDay] || { reflection: '', joy: '', release: '', tags: [] };
    const tags = new Set(cur.tags || []);
    if (tags.has(idx)) tags.delete(idx); else tags.add(idx);
    cur.tags = [...tags].sort((a, b) => a - b);
    if (hasDailyContent(cur)) data.daily[selectedDay] = cur; else delete data.daily[selectedDay];
    save();
    render();
    return;
  }

  if (e.target.closest('#jumpTodayBtn')) { setSelectedDay(getTodayISO()); render(); return; }
  if (e.target.closest('#prevDayBtn')) { setSelectedDay(shiftDay(selectedDay, -1)); render(); return; }
  if (e.target.closest('#nextDayBtn')) { setSelectedDay(shiftDay(selectedDay, 1)); render(); return; }

  if (e.target.closest('#clearDayBtn')) {
    const dayKey = selectedDay;
    const backup = data.daily[dayKey] ? JSON.parse(JSON.stringify(data.daily[dayKey])) : null;
    delete data.daily[dayKey];
    save();
    render();
    showToast(`Cleared ${formatHumanDate(dayKey)}.`, 'Undo', () => {
      if (backup) {
        data.daily[dayKey] = backup;
        save();
        render();
      }
    });
    return;
  }

  if (e.target.closest('#openCalModalBtn')) {
    calModalMonth = parseISO(selectedDay).getMonth();
    $('calModalBody').innerHTML = renderCalendarWidget(calModalMonth, selectedDay, 'modal');
    openModal('calModal');
    return;
  }

  const calShift = e.target.closest('[data-cal-shift]');
  if (calShift) {
    const delta = Number(calShift.dataset.calShift);
    if (calShift.dataset.calScope === 'modal') {
      calModalMonth = Math.max(0, Math.min(11, calModalMonth + delta));
      $('calModalBody').innerHTML = renderCalendarWidget(calModalMonth, selectedDay, 'modal');
    } else {
      reflectCalMonth = Math.max(0, Math.min(11, reflectCalMonth + delta));
      render();
    }
    return;
  }

  const pickDay = e.target.closest('[data-pick-day]');
  if (pickDay) {
    const iso = pickDay.dataset.pickDay;
    if (pickDay.dataset.calScope === 'modal') {
      setSelectedDay(iso);
      closeModal('calModal');
      render();
    } else {
      // In Reflect view, clicking a calendar day focuses that day for reading (stays in Reflect!)
      reflectFocusDay = (reflectFocusDay === iso) ? null : iso;
      render();
    }
    return;
  }

  if (e.target.closest('#clearFocusDayBtn')) {
    reflectFocusDay = null;
    render();
    return;
  }

  const filterThreadBtn = e.target.closest('[data-filter-thread]');
  if (filterThreadBtn) {
    filterThread = filterThreadBtn.dataset.filterThread;
    reflectFocusDay = null;
    render();
    return;
  }

  if (e.target.closest('#clearFiltersBtn')) {
    searchQuery = ''; filterThread = 'all'; filterMonth = 'all'; reflectFocusDay = null; render(); return;
  }

  const pickMonth = e.target.closest('[data-pick-month]');
  if (pickMonth) { selectedMonth = Number(pickMonth.dataset.pickMonth); syncHash(true); render(); return; }

  const libMonthBtn = e.target.closest('[data-lib-month]');
  if (libMonthBtn) { libraryMonth = Number(libMonthBtn.dataset.libMonth); syncHash(true); render(); return; }

  const libShiftBtn = e.target.closest('[data-lib-shift]');
  if (libShiftBtn) {
    const nextM = Math.max(0, Math.min(11, libraryMonth + Number(libShiftBtn.dataset.libShift)));
    if (nextM !== libraryMonth) { libraryMonth = nextM; syncHash(true); render(); }
    return;
  }

  const monthTab = e.target.closest('[data-month-tab]');
  if (monthTab) { monthSubtab = monthTab.dataset.monthTab; render(); return; }

  const openMonth = e.target.closest('[data-open-month]');
  if (openMonth) { selectedMonth = Number(openMonth.dataset.openMonth); monthSubtab = 'threads'; go('Months'); return; }

  const pickThread = e.target.closest('[data-pick-thread]');
  if (pickThread) { selectedThread = Number(pickThread.dataset.pickThread); syncHash(true); render(); return; }

  const appearBtn = e.target.closest('[data-set-appearance]');
  if (appearBtn) { setAppearancePref(appearBtn.dataset.setAppearance); return; }


  const openArchiveBtn = e.target.closest('[data-open-archive]');
  if (openArchiveBtn) { openArchiveModal(openArchiveBtn.dataset.openArchive); return; }

  const editPhotoBtn = e.target.closest('[data-edit-photo-kind]');
  if (editPhotoBtn) {
    e.stopPropagation();
    pendingPhotoTarget = {
      kind: editPhotoBtn.dataset.editPhotoKind,
      idx: Number(editPhotoBtn.dataset.editPhotoIdx)
    };
    pendingPhotoTrigger = editPhotoBtn;
    $('monthPhotoUploadInput').click();
    return;
  }

  const resetPhotoBtn = e.target.closest('[data-reset-photo-kind]');
  if (resetPhotoBtn) {
    e.stopPropagation();
    const kind = resetPhotoBtn.dataset.resetPhotoKind;
    const idx = Number(resetPhotoBtn.dataset.resetPhotoIdx);
    const isMonth = kind === 'month';
    const arrKey = isMonth ? 'monthPhotos' : 'photos';
    const label = isMonth ? MONTHS[idx] : (profile.threads?.[idx]?.[0] || `Thread ${idx + 1}`);
    const prevImg = profile[arrKey][idx];
    profile[arrKey][idx] = DEFAULT_PROFILE[arrKey][idx];
    saveProfile();
    render();
    showToast(`Restored original ${label} image.`, 'Undo', () => {
      profile[arrKey][idx] = prevImg;
      saveProfile();
      render();
    });
    return;
  }

  if (e.target.closest('#clearMonthBtn')) {
    const key = String(selectedMonth);
    const prev = data.monthly[key] ? JSON.parse(JSON.stringify(data.monthly[key])) : null;
    delete data.monthly[key];
    save();
    render();
    showToast(`Cleared ${MONTHS[selectedMonth]} notes.`, 'Undo', () => {
      if (prev) data.monthly[key] = prev;
      save();
      render();
    });
    return;
  }
});

// Delegated inputs (live search updates only results list — no full re-render!)
document.addEventListener('input', e => {
  if (e.target.id === 'reflectSearch') {
    searchQuery = e.target.value;
    reflectFocusDay = null;
    const resultsEl = $('reflectResults');
    const countEl = $('reflectCount');
    if (resultsEl) resultsEl.innerHTML = renderReflectResultsMarkup();
    if (countEl) {
      const { total, filtered } = getFilteredReflectEntries();
      countEl.textContent = `${filtered.length} of ${total} ${total === 1 ? 'day' : 'days'} shown`;
    }
    return;
  }
  if (!e.target.matches('textarea.journal-input')) return;
  autoGrow(e.target);

  if (page === 'Daily') captureCurrentDay();
  if (page === 'Months') captureCurrentMonth();
  if (page === 'Threads') { data.thread[String(selectedThread)] = $('threadnotes').value; save(); }
  if (page === 'Library') {
    if (e.target.id === 'ideas') {
      if (!data.ideasByMonth || typeof data.ideasByMonth !== 'object' || Array.isArray(data.ideasByMonth)) {
        data.ideasByMonth = {};
      }
      const key = String(libraryMonth);
      const val = e.target.value;
      const hasText = Boolean(val.trim());
      if (hasText) {
        data.ideasByMonth[key] = val;
      } else {
        delete data.ideasByMonth[key];
      }
      const statusEl = $('libIdeasStatus');
      if (statusEl) {
        statusEl.textContent = hasText ? 'Saved' : 'Blank';
        statusEl.classList.toggle('saved', hasText);
      }
      const pillEl = document.querySelector(`.lib-month-pill[data-lib-month="${libraryMonth}"]`);
      if (pillEl) {
        pillEl.classList.toggle('has-notes', hasText);
        pillEl.setAttribute('aria-label', `${MONTHS[libraryMonth]}${hasText ? ', has saved notes' : ', blank'}`);
      }
      save();
    } else if (e.target.id === 'legacyIdeas') {
      data.ideas = e.target.value;
      save();
    }
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 'reflectMonthSelect') {
    filterMonth = e.target.value;
    reflectFocusDay = null;
    render();
  }
});

// Keyboard accessibility: Escape closes topmost modal, Tab traps focus inside modal, Alt+Left/Right steps days
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && modalStack.length > 0) {
    const topId = modalStack[modalStack.length - 1].id;
    if (topId === 'newYearModal') closeNewYearWizard();
    else if (topId === 'confirmModal') finishConfirm(false);
    else closeModal(topId);
    return;
  }
  if (e.key === 'Tab' && modalStack.length > 0) {
    const topEl = $(modalStack[modalStack.length - 1].id);
    if (!topEl) return;
    const focusables = getFocusableIn(topEl);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || !topEl.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (document.activeElement === last || !topEl.contains(document.activeElement))) {
      e.preventDefault();
      first.focus();
    }
    return;
  }
  if (page === 'Daily' && modalStack.length === 0 && e.altKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    const nextIso = shiftDay(selectedDay, e.key === 'ArrowLeft' ? -1 : 1);
    if (nextIso !== selectedDay) {
      e.preventDefault();
      setSelectedDay(nextIso);
      render();
    }
    return;
  }
  // Arrow-key navigation inside role="tablist" widgets (Months, subtabs, Threads, Library month pills)
  if (modalStack.length === 0 && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
    const tab = e.target.closest?.('[role="tab"]');
    const tablist = tab?.closest('[role="tablist"]');
    if (!tab || !tablist) return;
    const tabs = [...tablist.querySelectorAll('[role="tab"]:not([disabled])')];
    const idx = tabs.indexOf(tab);
    if (idx === -1 || tabs.length < 2) return;
    e.preventDefault();
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    const targetTab = tabs[nextIdx];
    const attrs = ['data-pick-month', 'data-month-tab', 'data-pick-thread', 'data-lib-month'];
    const selector = attrs.map(a => targetTab.hasAttribute(a) ? `[${a}="${targetTab.getAttribute(a)}"]` : '').find(Boolean);
    targetTab.click();
    if (selector) {
      const nextRendered = document.querySelector(selector);
      if (nextRendered) nextRendered.focus();
    }
  }
});

// Gentle horizontal swipe on Daily journal card for iPhone/iPad day navigation
let swipeStartX = 0, swipeStartY = 0;
$('main').addEventListener('touchstart', e => {
  if (page !== 'Daily' || e.touches.length !== 1) return;
  if (e.target.closest('textarea, input, button')) return;
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
}, { passive: true });
$('main').addEventListener('touchend', e => {
  if (page !== 'Daily' || !swipeStartX || e.changedTouches.length !== 1) return;
  const dx = e.changedTouches[0].clientX - swipeStartX;
  const dy = e.changedTouches[0].clientY - swipeStartY;
  swipeStartX = 0; swipeStartY = 0;
  if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.8) {
    const nextIso = shiftDay(selectedDay, dx < 0 ? 1 : -1);
    if (nextIso !== selectedDay) {
      setSelectedDay(nextIso);
      render();
    }
  }
}, { passive: true });

// Top bar & Modals
$('brandHome').onclick = () => go('Home');
$('closeCalModal').onclick = () => closeModal('calModal');
$('calModal').onclick = e => { if (e.target === $('calModal')) closeModal('calModal'); };

function renderSettingsArchives() {
  const wrap = $('settingsArchivesWrap');
  if (!wrap) return;
  const yrs = Object.keys(data.archives || {}).sort((a, b) => Number(b) - Number(a));
  if (!yrs.length) {
    wrap.innerHTML = '<p class="small muted" style="margin:0;">No archived year folders yet.</p>';
    return;
  }
  wrap.innerHTML = `
    <div class="small muted" style="margin-bottom:6px;">Archived year folders:</div>
    <div class="archive-folder-list">
      ${yrs.map(yr => {
        const ar = data.archives[yr];
        const cnt = Object.values(ar.daily || {}).filter(hasDailyContent).length;
        return `<button type="button" class="archive-folder-btn" data-open-archive="${esc(yr)}"><strong>${esc(yr)}</strong><span>${cnt} ${cnt === 1 ? 'day' : 'days'}</span></button>`;
      }).join('')}
    </div>
  `;
}
function openSettings() {
  renderSettingsArchives();
  updateAppearanceButtons();
  openModal('settingsModal');
}
$('closeSettingsModal').onclick = () => closeModal('settingsModal');
$('settingsModal').onclick = e => { if (e.target === $('settingsModal')) closeModal('settingsModal'); };

function exportData(body = data, label = '') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(body, null, 2)], { type: 'application/json' }));
  const stamp = new Date().toISOString().replace(/:/g, '-');
  a.download = 'Unfurling' + (label ? '-' + label : '') + '-' + stamp + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  showToast(label ? `Exported ${label.toLowerCase()} JSON backup.` : 'Exported journal JSON backup.');
}
$('exportBtn').onclick = () => exportData();

$('restoreInput').onchange = async e => {
  try {
    const imported = valid(JSON.parse(await e.target.files[0].text()));
    const prev = JSON.parse(JSON.stringify(data));
    const prevYear = activeYear;
    const prevDay = selectedDay;
    const prevMonth = selectedMonth;
    const prevLibraryMonth = libraryMonth;
    data = imported;
    activeYear = Number(data.year) || 2027;
    selectedDay = getTodayISO();
    selectedMonth = Number(selectedDay.slice(5, 7)) - 1;
    libraryMonth = selectedMonth;
    reflectCalMonth = selectedMonth;
    calModalMonth = selectedMonth;
    save();
    render();
    closeModal('settingsModal');
    showToast('Restored journal backup.', 'Undo', () => {
      data = prev;
      activeYear = prevYear;
      selectedDay = prevDay;
      selectedMonth = prevMonth;
      libraryMonth = prevLibraryMonth;
      reflectCalMonth = prevMonth;
      calModalMonth = prevMonth;
      save();
      render();
    });
  } catch {
    showToast('Could not read that file. Please choose a valid Unfurling JSON backup.');
  }
  e.target.value = '';
};


$('companionInput').onchange = async e => {
  try {
    const file = e.target.files[0];
    if (!file) return;
    const p = checkProfile(JSON.parse(await file.text()));
    profile = p;
    saveProfile();
    $('companionStatus').textContent = 'Loaded your photos & prompts!';
    render();
    showToast('Loaded your Companion.json photos and prompts.');
  } catch {
    $('companionStatus').textContent = 'Could not read Companion.json.';
  }
  e.target.value = '';
};

// ============================================================================
// 8. MULTI-YEAR PDF BOOK, ARCHIVE FOLDERS, DEC 31 POPUP & NEW YEAR SETUP WIZARD
// ============================================================================
function hasAnyYearContent(dObj = data) {
  const hasDaily = Object.values(dObj.daily || {}).some(hasDailyContent);
  const hasMonthly = Object.values(dObj.monthly || {}).some(hasMonthlyContent);
  const hasThread = Object.values(dObj.thread || {}).some(v => v && v.trim());
  const hasLegacyIdeas = Boolean(dObj.ideas && dObj.ideas.trim());
  const hasMonthlyIdeas = Object.values(dObj.ideasByMonth || {}).some(v => v && v.trim());
  return hasDaily || hasMonthly || hasThread || hasLegacyIdeas || hasMonthlyIdeas;
}

const KNOWN_ARCHIVE_SKIP_KEYS = new Set(['year', 'daily', 'monthly', 'thread', 'ideas', 'ideasByMonth', 'archives']);

function archiveYearSnapshot(yearToArchive = activeYear, profileSnapshot = profile) {
  const key = String(yearToArchive);
  if (!data.archives) data.archives = {};
  // Keep archives lightweight: store text/theme metadata without duplicating 1.8 MB+ of base64 photos per year
  const leanProfile = cloneJSON(profileSnapshot);
  delete leanProfile.cover;
  delete leanProfile.photos;
  delete leanProfile.monthPhotos;
  const snapshot = {
    year: yearToArchive,
    archivedAt: new Date().toISOString(),
    profileSnapshot: leanProfile,
    daily: cloneJSON(data.daily || {}),
    monthly: cloneJSON(data.monthly || {}),
    thread: cloneJSON(data.thread || {}),
    ideas: data.ideas || '',
    ideasByMonth: cloneJSON(data.ideasByMonth || {})
  };
  // Archive unknown top-level fields by default; rollover does not carry them into the new year
  for (const [dk, dv] of Object.entries(data)) {
    if (!KNOWN_ARCHIVE_SKIP_KEYS.has(dk) && dv !== undefined) {
      snapshot[dk] = cloneJSON(dv);
    }
  }
  data.archives[key] = snapshot;
  save();
  return data.archives[key];
}

function buildPrintBook(archiveYearKey = null) {
  const isArchive = Boolean(archiveYearKey && data.archives && data.archives[archiveYearKey]);
  const srcData = isArchive ? data.archives[archiveYearKey] : data;
  const srcProfile = isArchive ? (srcData.profileSnapshot || profile) : profile;
  const yr = isArchive ? Number(archiveYearKey) : activeYear;

  const allDaily = Object.entries(srcData.daily || {})
    .filter(([, d]) => hasDailyContent(d))
    .sort((a, b) => a[0].localeCompare(b[0]));

  const monthChapters = [];
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    const mm = String(mIdx + 1).padStart(2, '0');
    const mData = (srcData.monthly || {})[String(mIdx)];
    const mDays = allDaily.filter(([k]) => k.slice(5, 7) === mm);
    const hasMonth = hasMonthlyContent(mData);
    if (!hasMonth && !mDays.length) continue;
    monthChapters.push({ mIdx, mData, mDays, hasMonth });
  }

  const threadNotes = srcProfile.threads
    .map((t, i) => ({ t, text: ((srcData.thread || {})[String(i)] || '').trim() }))
    .filter(x => x.text);
  const monthlyIdeasEntries = Object.entries(srcData.ideasByMonth || {})
    .filter(([, txt]) => txt && txt.trim())
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  const legacyIdeasText = (srcData.ideas || '').trim();
  const hasIdeas = monthlyIdeasEntries.length > 0 || Boolean(legacyIdeasText);

  const savedOn = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  const coverSrc = safeImgUrl(srcProfile.cover) ? srcProfile.cover : (safeImgUrl(profile.cover) ? profile.cover : '');
  const coverImg = coverSrc ? `<img class="pb-cover-img" src="${coverSrc}" alt="">` : '';
  const yearQuote = (srcProfile.quote || srcProfile.footer || '').trim();
  const pal = THEME_PALETTES[srcProfile.themePalette] || THEME_PALETTES.forest;
  const pbEl = $('printBook');
  if (pbEl) {
    pbEl.style.setProperty('--pb-forest', pal.forest);
    pbEl.style.setProperty('--pb-soft', pal.soft);
  }

  let html = `
    <section class="pb-cover" id="pb-title">
      ${coverImg}
      <div class="pb-cover-kicker">Keepsake Journal</div>
      <div class="pb-cover-year">${yr}</div>
      <h1>${esc(srcProfile.title || 'The Year of Unfurling')}</h1>
      ${yearQuote ? `<blockquote class="pb-cover-quote">“${esc(yearQuote)}”</blockquote>` : ''}
      <p class="pb-cover-sub">${esc(srcProfile.intro[0])}<br>${esc(srcProfile.intro[1])}</p>
      <div class="pb-cover-values">${esc(srcProfile.values)}</div>
      <div class="pb-cover-meta">
        ${allDaily.length} ${allDaily.length === 1 ? 'day' : 'days'} reflected · ${monthChapters.length} ${monthChapters.length === 1 ? 'month' : 'months'} gathered · Saved ${esc(savedOn)}
      </div>
    </section>
  `;

  // Clickable Month Navigation / Table of Contents
  const tocItems = monthChapters.map(({ mIdx, mDays, hasMonth }) => {
    const parts = [];
    if (mDays.length) parts.push(`${mDays.length} ${mDays.length === 1 ? 'day' : 'days'}`);
    if (hasMonth) parts.push('Monthly notes');
    return `
      <li>
        <a class="pb-toc-item" href="#pb-month-${mIdx}">
          <span class="pb-toc-left">
            <span class="pb-toc-title">${MONTHS[mIdx]} ${yr}</span>
            <span class="pb-toc-theme">${esc(srcProfile.themes[mIdx])}</span>
          </span>
          <span class="pb-toc-meta">${parts.join(' · ')}</span>
        </a>
      </li>
    `;
  });
  if (threadNotes.length) {
    tocItems.push(`
      <li>
        <a class="pb-toc-item" href="#pb-threads">
          <span class="pb-toc-left">
            <span class="pb-toc-title">Five Threads</span>
            <span class="pb-toc-theme">${esc(srcProfile.prompts[10])}</span>
          </span>
          <span class="pb-toc-meta">${threadNotes.length} ${threadNotes.length === 1 ? 'thread' : 'threads'}</span>
        </a>
      </li>
    `);
  }
  if (hasIdeas) {
    tocItems.push(`
      <li>
        <a class="pb-toc-item" href="#pb-ideas">
          <span class="pb-toc-left">
            <span class="pb-toc-title">Quotes, Poems &amp; Ideas</span>
            <span class="pb-toc-theme">Year notebook</span>
          </span>
          <span class="pb-toc-meta">Notebook</span>
        </a>
      </li>
    `);
  }

  if (tocItems.length) {
    html += `
      <nav class="pb-toc" id="pb-toc" aria-label="Months and sections">
        <div class="pb-toc-kicker">${yr} · ${esc(srcProfile.title || 'The Year of Unfurling')}</div>
        <h2>Contents</h2>
        <p class="pb-toc-note">Entries are grouped by month. Click any month below—or use your PDF viewer’s navigation pane—to jump directly to that chapter.</p>
        <ul class="pb-toc-list">${tocItems.join('')}</ul>
      </nav>
    `;
  }

  for (const { mIdx, mData, mDays, hasMonth } of monthChapters) {
    let monthBlocks = '';
    if (hasMonth) {
      if (mData.intention && mData.intention.trim()) {
        monthBlocks += `<div class="pb-box"><div class="pb-label">${esc(srcProfile.prompts[5])}</div><p class="pb-text">${esc(mData.intention)}</p></div>`;
      }
      if (mData.notes && mData.notes.some(n => n && n.trim())) {
        const items = mData.notes
          .map((txt, i) => txt && txt.trim() ? `<div class="pb-entry-part"><strong>${esc(srcProfile.threads[i]?.[0])}:</strong> <span class="pb-text">${esc(txt)}</span></div>` : '')
          .join('');
        monthBlocks += `<div class="pb-box"><div class="pb-label">Five Threads in ${MONTHS[mIdx]}</div>${items}</div>`;
      }
      if (mData.review && mData.review.trim()) {
        monthBlocks += `<div class="pb-box"><div class="pb-label">${esc(srcProfile.prompts[7])}</div><p class="pb-text">${esc(mData.review)}</p></div>`;
      }
      if (mData.chapter && mData.chapter.trim()) {
        monthBlocks += `<div class="pb-box"><div class="pb-label">${esc(srcProfile.chapter)}</div><p class="pb-text">${esc(mData.chapter)}</p></div>`;
      }
    }

    const dayBlocks = mDays.map(([iso, d]) => {
      const tagNames = (d.tags || []).map(i => srcProfile.threads[i]?.[0]).filter(Boolean).join(' · ');
      let parts = '';
      if (d.reflection && d.reflection.trim()) {
        parts += `<div class="pb-entry-part"><div class="pb-label">${esc(srcProfile.prompts[0])}</div><p class="pb-text">${esc(d.reflection)}</p></div>`;
      }
      if (d.joy && d.joy.trim()) {
        parts += `<div class="pb-entry-part"><div class="pb-label">${esc(srcProfile.prompts[2])}</div><p class="pb-text">${esc(d.joy)}</p></div>`;
      }
      if (d.release && d.release.trim()) {
        parts += `<div class="pb-entry-part"><div class="pb-label">${esc(srcProfile.prompts[4])}</div><p class="pb-text">${esc(d.release)}</p></div>`;
      }
      return `
        <article class="pb-entry">
          <div class="pb-entry-head">
            <div class="pb-entry-date">${formatWeekday(iso)}, ${formatHumanDate(iso)}</div>
            ${tagNames ? `<div class="pb-entry-tags">${esc(tagNames)}</div>` : ''}
          </div>
          ${parts || '<p class="pb-text">Tagged reflection day.</p>'}
        </article>
      `;
    }).join('');

    html += `
      <section class="pb-chapter" id="pb-month-${mIdx}">
        <div class="pb-chapter-head">
          <div class="pb-chapter-top">
            <div class="pb-chapter-kicker">Month ${mIdx + 1} · ${yr}</div>
            <a class="pb-back-toc" href="#pb-toc">↑ Contents</a>
          </div>
          <h2>${MONTHS[mIdx]} ${yr}</h2>
          <div class="pb-chapter-theme">${esc(srcProfile.themes[mIdx])}</div>
        </div>
        ${monthBlocks}
        ${dayBlocks}
      </section>
    `;
  }

  if (threadNotes.length) {
    html += `
      <section class="pb-chapter" id="pb-threads">
        <div class="pb-chapter-head">
          <div class="pb-chapter-top">
            <div class="pb-chapter-kicker">Companions for ${yr}</div>
            <a class="pb-back-toc" href="#pb-toc">↑ Contents</a>
          </div>
          <h2>Five Threads</h2>
          <div class="pb-chapter-theme">${esc(srcProfile.prompts[10])}</div>
        </div>
        ${threadNotes.map(({ t, text }) => `
          <div class="pb-box">
            <div class="pb-label">${esc(t[0])} — ${esc(t[1])}</div>
            <p class="pb-text">${esc(text)}</p>
          </div>
        `).join('')}
      </section>
    `;
  }

  if (hasIdeas) {
    html += `
      <section class="pb-chapter" id="pb-ideas">
        <div class="pb-chapter-head">
          <div class="pb-chapter-top">
            <div class="pb-chapter-kicker">Notebook</div>
            <a class="pb-back-toc" href="#pb-toc">↑ Contents</a>
          </div>
          <h2>Quotes, Poems &amp; Ideas</h2>
        </div>
        ${monthlyIdeasEntries.map(([mKey, txt]) => {
          const mIdx = Number(mKey);
          return `
            <div class="pb-box">
              <div class="pb-label">${MONTHS[mIdx] || `Month ${mIdx + 1}`} ${yr}</div>
              <p class="pb-text">${esc(txt)}</p>
            </div>
          `;
        }).join('')}
        ${legacyIdeasText ? `
          <div class="pb-box">
            <div class="pb-label">${monthlyIdeasEntries.length ? 'Earlier Notes' : 'Notebook'}</div>
            <p class="pb-text">${esc(legacyIdeasText)}</p>
          </div>
        ` : ''}
      </section>
    `;
  }

  html += `<div class="pb-colophon">${esc(yearQuote || srcProfile.footer)}</div>`;
  $('printBook').innerHTML = html;
  return yr;
}

function saveAsPdfBook(archiveYearKey = null) {
  const yr = buildPrintBook(archiveYearKey);
  if (!$('settingsModal').hidden) closeModal('settingsModal');
  if (!$('yearEndModal').hidden) closeModal('yearEndModal');
  const prevTitle = document.title;
  document.title = `Unfurling - ${yr} Keepsake Book`;
  const restoreTitle = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restoreTitle);
  };
  window.addEventListener('afterprint', restoreTitle);
  window.print();
  setTimeout(restoreTitle, 3000);
}

// --- Year Archive Folder Viewer ---
function openArchiveModal(yearKey) {
  const ar = (data.archives || {})[yearKey];
  if (!ar) return;
  if (!$('settingsModal').hidden) closeModal('settingsModal');
  const p = ar.profileSnapshot || profile;
  const days = Object.entries(ar.daily || {})
    .filter(([, d]) => hasDailyContent(d))
    .sort((a, b) => a[0].localeCompare(b[0]));
  const months = Object.entries(ar.monthly || {})
    .filter(([, m]) => hasMonthlyContent(m))
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  const threadNotes = Object.entries(ar.thread || {})
    .filter(([, txt]) => txt && txt.trim())
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  const monthlyIdeasEntries = Object.entries(ar.ideasByMonth || {})
    .filter(([, txt]) => txt && txt.trim())
    .sort((a, b) => Number(a[0]) - Number(b[0]));
  const ideasText = (ar.ideas || '').trim();
  const hasAnyIdeas = monthlyIdeasEntries.length > 0 || Boolean(ideasText);

  const summaryParts = [
    `${days.length} ${days.length === 1 ? 'daily entry' : 'daily entries'}`,
    `${months.length} ${months.length === 1 ? 'monthly page' : 'monthly pages'}`
  ];
  if (threadNotes.length) summaryParts.push(`${threadNotes.length} ${threadNotes.length === 1 ? 'thread note' : 'thread notes'}`);
  if (hasAnyIdeas) summaryParts.push('ideas notebook');

  const monthsHtml = months.length ? `
    <h4 style="margin:14px 0 8px; font-size:15px; color:var(--forest-deep);">Monthly pages</h4>
    ${months.map(([mKey, m]) => {
      const mIdx = Number(mKey);
      const tNotes = (m.notes || []).map((txt, i) => txt && txt.trim()
        ? `<div class="entry-section"><div class="entry-section-label">${esc(p.threads?.[i]?.[0] || `Thread ${i + 1}`)}</div><p>${esc(txt)}</p></div>`
        : '').join('');
      return `
        <article class="entry-card" style="padding:14px 16px;">
          <div class="entry-card-head" style="margin-bottom:8px; padding-bottom:6px;">
            <div>
              <div class="entry-date-title" style="font-size:16px;">${MONTHS[mIdx] || `Month ${mIdx + 1}`} ${esc(yearKey)}</div>
              ${p.themes?.[mIdx] ? `<div class="entry-date-sub">${esc(p.themes[mIdx])}</div>` : ''}
            </div>
          </div>
          ${m.intention?.trim() ? `<div class="entry-section"><div class="entry-section-label">${esc(p.prompts?.[5] || 'Monthly intention')}</div><p>${esc(m.intention)}</p></div>` : ''}
          ${tNotes}
          ${m.review?.trim() ? `<div class="entry-section"><div class="entry-section-label">${esc(p.prompts?.[7] || 'Month-end review')}</div><p>${esc(m.review)}</p></div>` : ''}
          ${m.chapter?.trim() ? `<div class="entry-section"><div class="entry-section-label">${esc(p.chapter || 'Chapter notes')}</div><p>${esc(m.chapter)}</p></div>` : ''}
        </article>
      `;
    }).join('')}
  ` : '';

  const threadsHtml = threadNotes.length ? `
    <h4 style="margin:14px 0 8px; font-size:15px; color:var(--forest-deep);">Five threads</h4>
    ${threadNotes.map(([tKey, txt]) => {
      const t = p.threads?.[Number(tKey)];
      return `
        <article class="entry-card" style="padding:14px 16px;">
          <div class="entry-section" style="margin:0;">
            <div class="entry-section-label">${esc(t?.[0] || `Thread ${Number(tKey) + 1}`)}${t?.[1] ? ` — ${esc(t[1])}` : ''}</div>
            <p>${esc(txt)}</p>
          </div>
        </article>
      `;
    }).join('')}
  ` : '';

  const ideasHtml = hasAnyIdeas ? `
    <h4 style="margin:14px 0 8px; font-size:15px; color:var(--forest-deep);">Quotes, poems &amp; ideas</h4>
    ${monthlyIdeasEntries.map(([mKey, txt]) => {
      const mIdx = Number(mKey);
      return `
        <article class="entry-card" style="padding:14px 16px;">
          <div class="entry-section" style="margin:0;">
            <div class="entry-section-label">${MONTHS[mIdx] || `Month ${mIdx + 1}`} ${esc(yearKey)}</div>
            <p>${esc(txt)}</p>
          </div>
        </article>
      `;
    }).join('')}
    ${ideasText ? `
      <article class="entry-card" style="padding:14px 16px;">
        <div class="entry-section" style="margin:0;">
          ${monthlyIdeasEntries.length ? '<div class="entry-section-label">Earlier notes</div>' : ''}
          <p>${esc(ideasText)}</p>
        </div>
      </article>
    ` : ''}
  ` : '';

  const daysHtml = days.length ? `
    <h4 style="margin:${months.length ? '14px' : '4px'} 0 8px; font-size:15px; color:var(--forest-deep);">Daily entries</h4>
    ${days.map(([iso, d]) => {
      const tags = (d.tags || []).map(i => p.threads?.[i]?.[0]).filter(Boolean);
      return `
        <article class="entry-card" style="padding:14px 16px;">
          <div class="entry-card-head" style="margin-bottom:8px; padding-bottom:6px;">
            <div>
              <div class="entry-date-title" style="font-size:16px;">${formatHumanDate(iso)}</div>
              <div class="entry-date-sub">${formatWeekday(iso)}</div>
            </div>
            ${tags.length ? `<span class="small muted">${esc(tags.join(' · '))}</span>` : ''}
          </div>
          ${d.reflection?.trim() ? `<div class="entry-section"><div class="entry-section-label">${esc(p.prompts?.[0] || 'Reflection')}</div><p>${esc(d.reflection)}</p></div>` : ''}
          ${d.joy?.trim() ? `<div class="entry-section"><div class="entry-section-label">${esc(p.prompts?.[2] || 'Joy')}</div><p>${esc(d.joy)}</p></div>` : ''}
          ${d.release?.trim() ? `<div class="entry-section"><div class="entry-section-label">${esc(p.prompts?.[4] || 'Release')}</div><p>${esc(d.release)}</p></div>` : ''}
        </article>
      `;
    }).join('')}
  ` : '<p class="muted small">No daily entries were logged in this archived year.</p>';

  $('archiveModalTitle').textContent = `${yearKey} Archive · ${p.title || 'Unfurling'}`;
  $('archiveModalBody').innerHTML = `
    <div class="card-soft" style="margin-bottom:14px;">
      <div class="small muted">${esc(p.values || '')}</div>
      <p class="small" style="margin:4px 0 10px;">${esc(p.intro?.[0] || '')} ${esc(p.intro?.[1] || '')}</p>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn sm primary" id="archivePdfBtn">Save ${esc(yearKey)} PDF book</button>
        <button type="button" class="btn sm" id="archiveJsonBtn">Export ${esc(yearKey)} JSON</button>
      </div>
    </div>
    <div class="small muted">${summaryParts.join(' · ')} compiled</div>
    <div class="archive-scroll">
      ${daysHtml}
      ${monthsHtml}
      ${threadsHtml}
      ${ideasHtml}
    </div>
  `;
  $('archivePdfBtn').onclick = () => {
    closeModal('archiveModal');
    saveAsPdfBook(yearKey);
  };
  $('archiveJsonBtn').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(ar, null, 2)], { type: 'application/json' }));
    a.download = `Unfurling-${yearKey}-Archive.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    showToast(`Exported ${yearKey} archive JSON.`);
  };
  openModal('archiveModal');
}

// --- Last Day of Each Year Popup (December 31) ---
function openYearEndModal() {
  const loggedDays = Object.values(data.daily).filter(hasDailyContent).length;
  const activeMonths = new Set([
    ...Object.entries(data.daily).filter(([, d]) => hasDailyContent(d)).map(([k]) => Number(k.slice(5, 7)) - 1),
    ...Object.entries(data.monthly).filter(([, m]) => hasMonthlyContent(m)).map(([k]) => Number(k))
  ]).size;
  $('yearEndKicker').textContent = `December 31, ${activeYear} · Year-End Keepsake`;
  $('yearEndPdfBtn').textContent = `Save ${activeYear} PDF book`;
  $('yearEndArchiveBtn').textContent = `Archive ${activeYear} to folder`;
  $('yearEndSummary').textContent = loggedDays
    ? `You gathered ${loggedDays} ${loggedDays === 1 ? 'day' : 'days'} of reflections across ${activeMonths} ${activeMonths === 1 ? 'month' : 'months'} in ${activeYear}.`
    : `Today is the last day of ${activeYear}. Save a keepsake PDF book or archive this year before starting fresh.`;
  openModal('yearEndModal');
}

// --- Compress uploaded image to data URL so it stays fast in JSON/localStorage ---
function readCompressedImage(file, maxWidth = 1100) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// --- New Year Rollover & Companion Customization Wizard (January 1 or Edit Anytime) ---
let wizardState = {
  mode: 'rollover', // 'rollover' | 'edit'
  step: 1,          // 1 = Archive & Clean Slate, 2 = Customize Companion
  targetYear: 2028,
  keepIdeas: true,
  draftProfile: null,
  autoPrompted: false
};

function openNewYearWizard(mode = 'rollover', targetYear = activeYear + 1, autoPrompted = false) {
  if (!$('settingsModal').hidden) closeModal('settingsModal');
  if (!$('yearEndModal').hidden) closeModal('yearEndModal');
  wizardState = {
    mode,
    step: mode === 'edit' ? 2 : 1,
    targetYear: mode === 'edit' ? activeYear : targetYear,
    keepIdeas: true,
    draftProfile: JSON.parse(JSON.stringify(profile)),
    autoPrompted
  };
  renderNewYearWizard();
  openModal('newYearModal');
}

function renderNewYearWizard() {
  const { mode, step, targetYear, draftProfile } = wizardState;
  const loggedDays = Object.values(data.daily).filter(hasDailyContent).length;
  const loggedMonths = Object.values(data.monthly).filter(hasMonthlyContent).length;
  const alreadyArchived = Boolean(data.archives && data.archives[String(activeYear)]);

  $('newYearModalTitle').textContent = mode === 'edit'
    ? `Customize ${activeYear} Companion`
    : `Welcome to ${targetYear} — Fresh Slate`;

  const stepBar = mode === 'rollover' ? `
    <div class="wizard-steps">
      <span class="wizard-step-pill ${step === 1 ? 'active' : ''}">1. Archive ${activeYear} &amp; Clean Slate</span>
      <span class="wizard-step-pill ${step === 2 ? 'active' : ''}">2. Customize ${targetYear} Theme &amp; Threads</span>
    </div>
  ` : '';

  if (step === 1) {
    $('newYearModalBody').innerHTML = `
      ${stepBar}
      <div class="yearend-hero">
        <div class="yearend-kicker">January 1, ${targetYear} · New Year Start</div>
        <h3>Ready for a clean slate?</h3>
        <p>We’ll compile all of your ${activeYear} posts (${loggedDays} daily ${loggedDays === 1 ? 'entry' : 'entries'}, ${loggedMonths} monthly ${loggedMonths === 1 ? 'page' : 'pages'}) into a permanent <strong>${activeYear} Archive folder</strong>, then open a fresh ${targetYear} journal.</p>
      </div>

      <div class="card-soft" style="margin-bottom:14px;">
        <strong style="display:block; font-size:14px; margin-bottom:6px;">Optional: Save a PDF keepsake first</strong>
        <p class="small muted" style="margin-bottom:10px;">You can also save the ${activeYear} PDF book anytime later from your ${activeYear} Archive folder.</p>
        <button type="button" class="btn sm" id="wizSavePrevPdfBtn">Save ${activeYear} PDF book now</button>
        ${alreadyArchived ? `<span class="small muted" style="margin-left:8px;">✓ ${activeYear} already archived</span>` : ''}
      </div>

      <label style="display:flex; align-items:center; gap:8px; font-size:14px; margin-bottom:18px; cursor:pointer;">
        <input type="checkbox" id="wizKeepIdeas" ${wizardState.keepIdeas ? 'checked' : ''}>
        <span>Carry over my Earlier notes notebook into ${targetYear} (monthly quotes always start blank)</span>
      </label>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding-top:12px; border-top:1px solid var(--surface-2);">
        <button type="button" class="btn ghost sm" id="wizLaterBtn">Not yet</button>
        <button type="button" class="btn primary" id="wizNextStepBtn">Continue to customize ${targetYear} →</button>
      </div>
    `;
    $('wizKeepIdeas').onchange = e => { wizardState.keepIdeas = e.target.checked; };
    $('wizSavePrevPdfBtn').onclick = () => {
      closeModal('newYearModal');
      saveAsPdfBook();
    };
    $('wizLaterBtn').onclick = () => closeModal('newYearModal');
    $('wizNextStepBtn').onclick = () => {
      wizardState.step = 2;
      renderNewYearWizard();
    };
    return;
  }

  // Step 2: Prompt to edit/change Title, Intro, Cover Photo, Values, Five Threads (+ photos), and Monthly Themes
  $('newYearModalBody').innerHTML = `
    ${stepBar}
    <p class="small muted" style="margin-bottom:14px;">Keep what still resonates for ${targetYear}, or edit anything below to shape your new year’s companion.</p>

    <div class="field-group">
      <label for="wizTitle">Year Title</label>
      <input id="wizTitle" class="text-input" type="text" value="${esc(draftProfile.title || 'The Year of Unfurling')}">
    </div>

    <div class="field-group">
      <label for="wizIntro0">Subtitle / Opening Line 1</label>
      <input id="wizIntro0" class="text-input" type="text" value="${esc(draftProfile.intro[0] || '')}">
    </div>

    <div class="field-group">
      <label for="wizIntro1">Opening Line 2</label>
      <textarea id="wizIntro1" class="text-input" rows="2">${esc(draftProfile.intro[1] || '')}</textarea>
    </div>

    <div class="field-group">
      <label for="wizValues">Core Values</label>
      <input id="wizValues" class="text-input" type="text" value="${esc(draftProfile.values || '')}">
    </div>

    <div class="field-group">
      <label for="wizQuote">Year Quote (PDF Title Page &amp; Footer)</label>
      <textarea id="wizQuote" class="text-input" rows="2" placeholder="A favorite quote or guiding line for the year…">${esc(draftProfile.quote || draftProfile.footer || '')}</textarea>
    </div>

    <div class="field-group">
      <label>Home Screen Background Photo (Hero Banner &amp; PDF Cover)</label>
      <div class="photo-row">
        <div class="photo-thumb" id="wizCoverPreview" style="width:108px; height:64px;">
          ${draftProfile.cover ? `<img src="${draftProfile.cover}" alt="Home screen background preview">` : 'Default'}
        </div>
        <label class="btn sm" style="cursor:pointer;">
          Upload new background
          <input id="wizCoverInput" class="sr-only" type="file" accept="image/*">
        </label>
        ${draftProfile.cover !== DEFAULT_PROFILE.cover ? `<button type="button" class="btn sm ghost" id="wizClearCover">Reset to original</button>` : ''}
      </div>
    </div>

    <div class="field-group">
      <label>Color Theme</label>
      <div class="theme-swatches" role="group" aria-label="Choose a color theme">
        ${Object.entries(THEME_PALETTES).map(([k, pal]) => `
          <button type="button" class="theme-swatch ${(draftProfile.themePalette || 'forest') === k ? 'active' : ''}" data-wiz-palette="${k}">
            <span class="sw-dot" style="background:${pal.forest};" aria-hidden="true"></span>
            ${pal.label}
          </button>
        `).join('')}
      </div>
    </div>

    <div class="field-group" style="margin-top:18px;">
      <label for="wizThreadsLead">Five Threads Heading Subtitle</label>
      <input id="wizThreadsLead" class="text-input" type="text" value="${esc(draftProfile.prompts[10] || '')}">
    </div>

    <div style="margin:14px 0 8px; font-weight:600; font-size:14.5px; color:var(--forest-deep);">Five Threads</div>
    ${draftProfile.threads.map((t, i) => `
      <div class="thread-edit-card" style="--pill-color:${THREAD_COLORS[i]}">
        <div class="thread-edit-grid">
          <div class="field-group" style="margin-bottom:8px;">
            <label for="wizTName_${i}">Thread ${i + 1} Name</label>
            <input id="wizTName_${i}" class="text-input" type="text" value="${esc(t[0] || '')}">
          </div>
          <div class="field-group" style="margin-bottom:8px;">
            <label for="wizTSub_${i}">Subtitle</label>
            <input id="wizTSub_${i}" class="text-input" type="text" value="${esc(t[1] || '')}">
          </div>
        </div>
        <div class="field-group" style="margin-bottom:8px;">
          <label for="wizTQuote_${i}">Quote / Description</label>
          <input id="wizTQuote_${i}" class="text-input" type="text" value="${esc(t[3] || '')}">
        </div>
        <div class="field-group" style="margin-bottom:8px;">
          <label for="wizTPrompt_${i}">Reflection Question</label>
          <input id="wizTPrompt_${i}" class="text-input" type="text" value="${esc(t[2] || '')}">
        </div>
        <div class="photo-row">
          <div class="photo-thumb" id="wizTPhotoPrev_${i}">
            ${draftProfile.photos[i] ? `<img src="${draftProfile.photos[i]}" alt="${esc(draftProfile.photoAlt?.[i] || t[0])}">` : 'Default'}
          </div>
          <label class="btn sm" style="cursor:pointer;">
            Change photo
            <input data-wiz-thread-photo="${i}" class="sr-only" type="file" accept="image/*">
          </label>
          ${draftProfile.photos[i] !== DEFAULT_PROFILE.photos[i] ? `<button type="button" class="btn sm ghost" data-wiz-reset-photo="${i}">Reset to original</button>` : ''}
        </div>
      </div>
    `).join('')}

    <details style="margin:14px 0 18px;">
      <summary style="cursor:pointer; font-weight:600; font-size:14px; color:var(--forest);">Edit 12 Monthly Themes &amp; Photos (optional)</summary>
      <div class="thread-edit-grid" style="margin-top:10px;">
        ${MONTHS.map((mName, i) => `
          <div class="field-group" style="margin-bottom:10px; background:var(--surface-2); padding:10px; border-radius:10px; border:1px solid var(--border);">
            <label for="wizMonth_${i}">${mName}</label>
            <input id="wizMonth_${i}" class="text-input" type="text" value="${esc(draftProfile.themes[i] || '')}">
            <div class="photo-row" style="margin-top:8px;">
              <div class="photo-thumb" style="width:64px; height:38px;">
                ${draftProfile.monthPhotos?.[i] ? `<img src="${draftProfile.monthPhotos[i]}" alt="">` : ''}
              </div>
              <label class="btn sm" style="cursor:pointer; font-size:12px; padding:4px 9px;">
                Change photo
                <input data-wiz-month-photo="${i}" class="sr-only" type="file" accept="image/*">
              </label>
              ${draftProfile.monthPhotos?.[i] !== DEFAULT_PROFILE.monthPhotos[i] ? `<button type="button" class="btn sm ghost" data-wiz-reset-month-photo="${i}" style="font-size:12px; padding:4px 9px;">Reset</button>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </details>

    <div class="wiz-footer">
      ${mode === 'rollover'
        ? `<button type="button" class="btn sm ghost" id="wizBackBtn">← Back</button>`
        : `<button type="button" class="btn sm ghost" id="wizCancelEditBtn">Cancel</button>`}
      <button type="button" class="btn primary" id="wizFinishBtn">
        ${mode === 'rollover' ? `Archive ${activeYear} &amp; begin ${targetYear}` : `Save ${activeYear} changes`}
      </button>
    </div>
  `;

  function syncDraftFields() {
    draftProfile.title = $('wizTitle').value.trim() || 'The Year of Unfurling';
    draftProfile.intro[0] = $('wizIntro0').value.trim();
    draftProfile.intro[1] = $('wizIntro1').value.trim();
    draftProfile.values = $('wizValues').value.trim();
    const qVal = $('wizQuote').value.trim();
    draftProfile.quote = qVal;
    if (qVal) draftProfile.footer = qVal;
    draftProfile.prompts[10] = $('wizThreadsLead').value.trim();
    for (let i = 0; i < 5; i++) {
      draftProfile.threads[i][0] = $(`wizTName_${i}`).value.trim() || `Thread ${i + 1}`;
      draftProfile.threads[i][1] = $(`wizTSub_${i}`).value.trim();
      draftProfile.threads[i][2] = $(`wizTPrompt_${i}`).value.trim();
      draftProfile.threads[i][3] = $(`wizTQuote_${i}`).value.trim();
    }
    for (let i = 0; i < 12; i++) {
      const el = $(`wizMonth_${i}`);
      if (el) draftProfile.themes[i] = el.value.trim();
    }
  }

  $('wizCoverInput').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      syncDraftFields();
      draftProfile.cover = await readCompressedImage(file, 1400);
      renderNewYearWizard();
    } catch { showToast('Could not read that image file.'); }
  };
  if ($('wizClearCover')) {
    $('wizClearCover').onclick = () => {
      syncDraftFields();
      draftProfile.cover = DEFAULT_PROFILE.cover;
      renderNewYearWizard();
    };
  }
  $('newYearModalBody').querySelectorAll('[data-wiz-palette]').forEach(btn => {
    btn.onclick = () => {
      syncDraftFields();
      draftProfile.themePalette = btn.dataset.wizPalette;
      applyThemePalette(draftProfile.themePalette);
      renderNewYearWizard();
    };
  });
  $('newYearModalBody').querySelectorAll('[data-wiz-thread-photo]').forEach(inp => {
    inp.onchange = async e => {
      const idx = Number(inp.dataset.wizThreadPhoto);
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        syncDraftFields();
        draftProfile.photos[idx] = await readCompressedImage(file, 900);
        renderNewYearWizard();
      } catch { showToast('Could not read that image file.'); }
    };
  });
  $('newYearModalBody').querySelectorAll('[data-wiz-reset-photo]').forEach(btn => {
    btn.onclick = () => {
      syncDraftFields();
      const idx = Number(btn.dataset.wizResetPhoto);
      draftProfile.photos[idx] = DEFAULT_PROFILE.photos[idx];
      renderNewYearWizard();
    };
  });
  $('newYearModalBody').querySelectorAll('[data-wiz-month-photo]').forEach(inp => {
    inp.onchange = async e => {
      const idx = Number(inp.dataset.wizMonthPhoto);
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        syncDraftFields();
        draftProfile.monthPhotos[idx] = await readCompressedImage(file, 900);
        renderNewYearWizard();
      } catch { showToast('Could not read that image file.'); }
    };
  });
  $('newYearModalBody').querySelectorAll('[data-wiz-reset-month-photo]').forEach(btn => {
    btn.onclick = () => {
      syncDraftFields();
      const idx = Number(btn.dataset.wizResetMonthPhoto);
      draftProfile.monthPhotos[idx] = DEFAULT_PROFILE.monthPhotos[idx];
      renderNewYearWizard();
    };
  });

  if ($('wizBackBtn')) {
    $('wizBackBtn').onclick = () => {
      syncDraftFields();
      wizardState.step = 1;
      renderNewYearWizard();
    };
  }
  if ($('wizCancelEditBtn')) {
    $('wizCancelEditBtn').onclick = closeNewYearWizard;
  }

  $('wizFinishBtn').onclick = () => {
    syncDraftFields();
    const prevProfile = cloneJSON(profile);

    if (mode === 'rollover') {
      const prevYear = activeYear;
      const prevDay = selectedDay;
      const prevMonth = selectedMonth;
      const prevLibraryMonth = libraryMonth;
      const prevReflectCalMonth = reflectCalMonth;
      const prevCalModalMonth = calModalMonth;
      const prevSnapshot = cloneJSON(data);
      if (hasAnyYearContent(data) || !data.archives?.[String(prevYear)]) {
        archiveYearSnapshot(prevYear, prevProfile);
      }
      const preservedArchives = cloneJSON(data.archives || {});
      const preservedIdeas = wizardState.keepIdeas ? (data.ideas || '') : '';
      profile = cloneJSON(draftProfile);
      saveProfile();
      activeYear = targetYear;
      data = {
        year: activeYear,
        daily: {},
        monthly: {},
        thread: {},
        ideas: preservedIdeas,
        ideasByMonth: {},
        archives: preservedArchives
      };
      selectedDay = `${activeYear}-01-01`;
      selectedMonth = 0;
      libraryMonth = 0;
      reflectCalMonth = 0;
      calModalMonth = 0;
      reflectFocusDay = null;
      filterMonth = 'all';
      filterThread = 'all';
      searchQuery = '';
      try { localStorage.setItem(`unfurling-newyear-done-${activeYear}`, '1'); } catch {}
      save();
      closeModal('newYearModal');
      go('Home');
      showToast(`Archived ${prevYear} and started ${activeYear} with a clean slate.`, 'Undo', () => {
        const rolledYear = activeYear;
        data = prevSnapshot;
        profile = prevProfile;
        activeYear = prevYear;
        selectedDay = prevDay;
        selectedMonth = prevMonth;
        libraryMonth = prevLibraryMonth;
        reflectCalMonth = prevReflectCalMonth;
        calModalMonth = prevCalModalMonth;
        try { localStorage.removeItem(`unfurling-newyear-done-${rolledYear}`); } catch {}
        saveProfile();
        save();
        render();
      });
    } else {
      profile = cloneJSON(draftProfile);
      saveProfile();
      if (wizardState.autoPrompted || (new Date().getFullYear() === activeYear && new Date().getMonth() === 0 && new Date().getDate() === 1)) {
        try { localStorage.setItem(`unfurling-newyear-done-${activeYear}`, '1'); } catch {}
      }
      closeModal('newYearModal');
      render();
      showToast(`Updated your ${activeYear} companion.`);
    }
  };
}

// --- Automatic Annual Triggers: Dec 31 (every year) & Jan 1 / New Year Start ---
function checkAnnualPrompts() {
  const now = new Date();
  const isDec31 = now.getFullYear() === activeYear && now.getMonth() === 11 && now.getDate() === 31;
  const isNewYearRollover = now.getFullYear() > activeYear && now.getFullYear() >= 2027;
  const isJan1SameYear = now.getFullYear() === activeYear && now.getMonth() === 0 && now.getDate() === 1;

  if (isDec31) {
    let dismissed = false;
    try { dismissed = localStorage.getItem(`unfurling-yearend-dismissed-${activeYear}`) === '1'; } catch {}
    if (!dismissed) {
      setTimeout(openYearEndModal, 600);
      return;
    }
  }

  if (isNewYearRollover) {
    const nextYr = now.getFullYear();
    let done = false;
    try { done = localStorage.getItem(`unfurling-newyear-done-${nextYr}`) === '1'; } catch {}
    if (!done) {
      setTimeout(() => openNewYearWizard('rollover', nextYr), 600);
      return;
    }
  } else if (isJan1SameYear) {
    let done = false;
    try { done = localStorage.getItem(`unfurling-newyear-done-${activeYear}`) === '1'; } catch {}
    if (!done) {
      setTimeout(() => openNewYearWizard('edit', activeYear, true), 600);
    }
  }
}

$('pdfBookBtn').onclick = () => saveAsPdfBook();
$('editCompanionBtn').onclick = () => openNewYearWizard('edit', activeYear);
$('startNewYearBtn').onclick = () => openNewYearWizard('rollover', activeYear + 1);
$('settingsYearEndBtn').onclick = () => openYearEndModal();

$('yearEndPdfBtn').onclick = () => {
  try { localStorage.setItem(`unfurling-yearend-dismissed-${activeYear}`, '1'); } catch {}
  saveAsPdfBook();
};
$('yearEndArchiveBtn').onclick = () => {
  archiveYearSnapshot(activeYear);
  closeModal('yearEndModal');
  render();
  showToast(`Compiled and archived ${activeYear} into a year folder.`);
};
$('yearEndJsonBtn').onclick = () => $('exportBtn').click();
$('yearEndLaterBtn').onclick = () => closeModal('yearEndModal');
$('yearEndDismissBtn').onclick = () => {
  try { localStorage.setItem(`unfurling-yearend-dismissed-${activeYear}`, '1'); } catch {}
  closeModal('yearEndModal');
  showToast('You can still archive or save a PDF book anytime under Settings on the Home page.');
};
$('yearEndModal').onclick = e => { if (e.target === $('yearEndModal')) closeModal('yearEndModal'); };

function closeNewYearWizard() {
  if (wizardState.mode === 'edit' && wizardState.autoPrompted) {
    try { localStorage.setItem(`unfurling-newyear-done-${wizardState.targetYear}`, '1'); } catch {}
  }
  applyThemePalette(profile.themePalette);
  closeModal('newYearModal');
}
$('closeNewYearModal').onclick = closeNewYearWizard;
$('newYearModal').onclick = e => { if (e.target === $('newYearModal')) closeNewYearWizard(); };

$('closeArchiveModal').onclick = () => closeModal('archiveModal');
$('archiveModal').onclick = e => { if (e.target === $('archiveModal')) closeModal('archiveModal'); };

let pendingPhotoTarget = null;
let pendingPhotoTrigger = null;
$('monthPhotoUploadInput').onchange = async e => {
  const file = e.target.files[0];
  const target = pendingPhotoTarget;
  const trigger = pendingPhotoTrigger;
  pendingPhotoTarget = null;
  pendingPhotoTrigger = null;
  e.target.value = '';
  if (!file || !target) return;
  const isMonth = target.kind === 'month';
  const maxIdx = isMonth ? 11 : 4;
  if (target.idx < 0 || target.idx > maxIdx) return;
  const arrKey = isMonth ? 'monthPhotos' : 'photos';
  const label = isMonth ? MONTHS[target.idx] : (profile.threads?.[target.idx]?.[0] || `Thread ${target.idx + 1}`);
  const prevLabel = trigger ? trigger.innerHTML : '';
  if (trigger) {
    trigger.disabled = true;
    if (!trigger.classList.contains('compact')) trigger.textContent = 'Updating…';
  }
  try {
    const prevImg = profile[arrKey][target.idx];
    const dataUrl = await readCompressedImage(file, 900);
    profile[arrKey][target.idx] = dataUrl;
    saveProfile();
    render();
    showToast(`Updated ${label} image.`, 'Undo', () => {
      profile[arrKey][target.idx] = prevImg;
      saveProfile();
      render();
    });
  } catch {
    if (trigger && document.contains(trigger)) {
      trigger.disabled = false;
      trigger.innerHTML = prevLabel;
    }
    showToast('Could not read that image file.');
  }
};


// Entry point invoked by sync.js after authentication and IndexedDB/Supabase hydration
function display(p) {
  profile = mergeWithDefaultProfile(p);
  activeYear = Number(data.year) || Math.max(2027, new Date().getFullYear());
  selectedDay = getTodayISO();
  selectedMonth = Number(selectedDay.slice(5, 7)) - 1;
  libraryMonth = selectedMonth;
  reflectCalMonth = selectedMonth;
  calModalMonth = selectedMonth;
  applyHashRoute(location.hash);
  syncHash(true);
  applyThemePalette(profile.themePalette);
  $('welcome').hidden = true;
  $('journal').hidden = false;
  render();
  checkAnnualPrompts();
}
