// Unfurling — Supabase + IndexedDB Offline-First Sync Engine
// Uses existing public.unfurling table (rows 'writing' and 'companion') with zero SQL/RLS changes.

let api, db, base, version = 0, revision = 0, dirty = false;
let profileBase, profileVersion = 0, profileRevision = 0, profileDirty = false;
let busy = false, other = null, timer = null, ready = false, retryAttempt = 0;

function note(s, isSaving = false) {
  const txt = $('syncText');
  const pill = $('syncPill');
  const settingsNote = $('settingsSyncNote');
  const lower = String(s || '').toLowerCase();
  const isOffline = lower.includes('offline');
  const isError = lower.includes('unavailable') || lower.includes('failed') || lower.includes('conflict');
  const shortLabel = isSaving ? 'Sync…' : isError ? 'Check' : isOffline ? 'Offline' : lower.includes('synced') ? 'Synced' : '';
  if (txt) txt.textContent = s;
  if (pill) {
    pill.classList.toggle('saving', Boolean(isSaving));
    pill.classList.toggle('offline', !isSaving && isOffline);
    pill.classList.toggle('error', !isSaving && isError);
    pill.setAttribute('aria-label', `${s}. Click to sync now.`);
    pill.setAttribute('data-short-state', shortLabel);
  }
  if (settingsNote) settingsNote.textContent = s;
}

const message = s => { const el = $('message'); if (el) el.textContent = s; };

const stable = x => JSON.stringify(x, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]]))
    : v
);
const equal = (a, b) => stable(a) === stable(b);

const KNOWN_WRITE_GROUPS = ['daily', 'monthly', 'thread', 'ideasByMonth', 'archives'];
const KNOWN_WRITE_KEYS = new Set(['year', 'ideas', ...KNOWN_WRITE_GROUPS]);

function merge(original, mine, theirs) {
  const out = {
    year: mine.year || theirs.year || original.year || 2027,
    daily: {},
    monthly: {},
    thread: {},
    ideasByMonth: {},
    archives: {}
  };
  function choose(a, b, c) {
    if (equal(a, b)) return c;
    if (equal(a, c) || equal(b, c)) return b;
    throw Error('Conflict');
  }
  if (mine.year !== theirs.year) {
    out.year = choose(original.year, mine.year, theirs.year);
  }
  out.ideas = choose(original.ideas, mine.ideas, theirs.ideas);
  for (const group of KNOWN_WRITE_GROUPS) {
    const keys = new Set([original, mine, theirs].flatMap(o => Object.keys((o && o[group]) || {})));
    for (const key of keys) {
      const v = choose(
        original?.[group]?.[key],
        mine?.[group]?.[key],
        theirs?.[group]?.[key]
      );
      if (v !== undefined) out[group][key] = v;
    }
  }
  // Preserve unrecognized top-level fields atomically via 3-way choose() (no recursive guessing)
  const extraKeys = new Set([original, mine, theirs].flatMap(o => Object.keys(o || {})));
  for (const key of extraKeys) {
    if (KNOWN_WRITE_KEYS.has(key)) continue;
    const v = choose(original?.[key], mine?.[key], theirs?.[key]);
    if (v !== undefined) out[key] = v;
  }
  return out;
}

function openStore(id) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('unfurling-' + id, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('cache');
    req.onerror = () => reject(req.error);
    req.onsuccess = () => { db = req.result; resolve(); };
  });
}

function store(key, value, remove = false) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('cache', remove || value !== undefined ? 'readwrite' : 'readonly');
    const s = tx.objectStore('cache');
    const r = remove ? s.clear() : value === undefined ? s.get(key) : s.put(value, key);
    tx.oncomplete = () => resolve(r.result);
    tx.onabort = () => reject(tx.error);
  });
}

function persist() {
  return store('state', { data, base, version, dirty });
}

function persistProfile() {
  return store('profileState', {
    profile,
    base: profileBase,
    version: profileVersion,
    dirty: profileDirty
  }).then(() => store('profile', profile));
}

function syncSave() {
  if (!db) return;
  const at = ++revision;
  dirty = true;
  note('Saving…', true);
  persist()
    .then(() => {
      if (at === revision && dirty) note('Saved on device · syncing…', true);
    })
    .catch(() => {
      note('Device save failed');
      showToast('Device save failed. Export a JSON backup now.');
    });
  later();
}

function syncSaveProfile() {
  if (!db) return;
  const at = ++profileRevision;
  profileDirty = true;
  note('Saving companion…', true);
  persistProfile()
    .then(() => {
      if (at === profileRevision && profileDirty) note('Saved on device · syncing…', true);
    })
    .catch(() => {
      note('Device save failed');
      showToast('Could not save theme/photos locally—export a backup.');
    });
  later();
}

function syncFlushNow() {
  if (!db) return;
  if (dirty) persist().catch(() => {});
  if (profileDirty) persistProfile().catch(() => {});
}

function later() {
  clearTimeout(timer);
  timer = setTimeout(sync, 1200);
}

function getRetryDelay(attempt) {
  return Math.min(30000, 1200 * (2 ** attempt));
}

function scheduleRetry() {
  clearTimeout(timer);
  const delay = getRetryDelay(retryAttempt);
  retryAttempt += 1;
  timer = setTimeout(sync, delay);
}

async function readRow(name) {
  const { data: row, error } = await api.from('unfurling').select('version,body').eq('name', name).single();
  if (error) throw Error('Unable to read your private data. Check your connection, account and SQL setup.');
  return row;
}

async function writeRow(name, v, body) {
  const { data: row, error } = await api
    .from('unfurling')
    .update({ version: v + 1, body })
    .eq('name', name)
    .eq('version', v)
    .select('version')
    .maybeSingle();
  if (error) throw error;
  return row;
}

function redraw() {
  const t = document.activeElement;
  const id = t?.id;
  const isTextInput = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && (t.type === 'search' || t.type === 'text')));
  const start = isTextInput ? t.selectionStart : null;
  const end = isTextInput ? t.selectionEnd : null;

  // Preserve open <details> state (e.g. Earlier notes) and horizontal scroller offsets
  const mainEl = $('main');
  const openDetails = new Set();
  if (mainEl) {
    mainEl.querySelectorAll('details[open]').forEach((d, idx) => {
      const key = d.id || d.className || `details-${idx}`;
      openDetails.add(key);
    });
  }
  const scrollState = {};
  if (mainEl) {
    for (const sel of ['.month-scroller', '.lib-month-pills', '.thread-tabs']) {
      const sc = mainEl.querySelector(sel);
      if (sc && sc.scrollLeft > 0) scrollState[sel] = sc.scrollLeft;
    }
  }

  activeYear = Number(data.year) || activeYear;
  applyThemePalette(profile.themePalette);
  render();

  if (mainEl) {
    if (openDetails.size) {
      mainEl.querySelectorAll('details').forEach((d, idx) => {
        const key = d.id || d.className || `details-${idx}`;
        if (openDetails.has(key)) d.open = true;
      });
    }
    for (const [sel, left] of Object.entries(scrollState)) {
      const sc = mainEl.querySelector(sel);
      if (sc) sc.scrollLeft = left;
    }
  }

  const nextEl = id ? $(id) : null;
  if (isTextInput && nextEl) {
    nextEl.focus({ preventScroll: true });
    if (start !== null && end !== null && typeof nextEl.setSelectionRange === 'function') {
      nextEl.setSelectionRange(start, end);
    }
  }
}

function mergeProfile(original, mine, theirs) {
  const baseObj = original || {};
  const out = structuredClone(theirs);
  let mergedConflict = false;
  const arrayKeys = new Set(['photos', 'photoAlt', 'monthPhotos', 'monthPhotoAlt', 'threads', 'themes', 'prompts', 'intro', 'books']);
  const keys = new Set([...Object.keys(baseObj), ...Object.keys(mine || {}), ...Object.keys(theirs || {})]);
  for (const k of keys) {
    if (arrayKeys.has(k) && Array.isArray(mine?.[k]) && Array.isArray(theirs?.[k]) && mine[k].length === theirs[k].length) {
      out[k] = theirs[k].map((tItem, i) => {
        const oItem = baseObj?.[k]?.[i];
        const mItem = mine[k][i];
        if (equal(oItem, mItem)) return tItem;
        if (equal(oItem, tItem) || equal(mItem, tItem)) return mItem;
        mergedConflict = true;
        return mItem;
      });
    } else {
      const oVal = baseObj?.[k];
      const mVal = mine?.[k];
      const tVal = theirs?.[k];
      if (equal(oVal, mVal)) out[k] = tVal;
      else if (equal(oVal, tVal) || equal(mVal, tVal)) out[k] = mVal;
      else {
        mergedConflict = true;
        out[k] = mVal;
      }
    }
  }
  return { merged: mergeWithDefaultProfile(out), mergedConflict };
}

async function syncProfileRow() {
  const remote = await readRow('companion');
  if (!remote || !remote.version) return;
  const remoteProfile = mergeWithDefaultProfile(remote.body);

  if (remote.version !== profileVersion) {
    if (!profileDirty) {
      const changed = !equal(remoteProfile, profile);
      profileBase = remoteProfile;
      profileVersion = remote.version;
      profile = structuredClone(remoteProfile);
      await persistProfile();
      if (changed) redraw();
    } else {
      const { merged, mergedConflict } = mergeProfile(profileBase, profile, remoteProfile);
      profileVersion = remote.version;
      profileBase = remoteProfile;
      profile = merged;
      profileDirty = !equal(profile, remoteProfile);
      await persistProfile();
      redraw();
      if (mergedConflict) {
        showToast('Companion settings were updated on both devices; kept your latest edits.');
      }
    }
  }

  if (profileDirty) {
    const at = profileRevision;
    const snapshot = structuredClone(profile);
    const row = await writeRow('companion', profileVersion, snapshot);
    if (!row) { scheduleRetry(); return false; }
    profileVersion = row.version;
    profileBase = snapshot;
    profileDirty = profileRevision !== at;
    await persistProfile();
  }
  return true;
}

async function sync() {
  if (!ready || busy || other) return;
  if (!navigator.onLine) {
    note((dirty || profileDirty) ? 'Offline · sync pending' : 'Offline · device copy');
    return;
  }
  busy = true;
  try {
    // 1. Sync writing row
    const remote = await readRow('writing');
    valid(remote.body);
    if (remote.version !== version) {
      let next;
      try {
        next = dirty ? merge(base, data, remote.body) : remote.body;
      } catch {
        other = remote;
        $('conflict').hidden = false;
        note('Conflicting entries · review both copies');
        window.scrollTo(0, 0);
        return;
      }
      const changed = !equal(next, data);
      base = remote.body;
      version = remote.version;
      data = structuredClone(next);
      dirty = !equal(data, base);
      if (changed) redraw();
      await persist();
    }
    if (dirty) {
      const at = revision;
      const snapshot = structuredClone(data);
      const row = await writeRow('writing', version, snapshot);
      if (!row) { scheduleRetry(); return; }
      version = row.version;
      base = snapshot;
      dirty = revision !== at;
      await persist();
    }

    // 2. Sync companion row (theme, title, threads, monthly photos)
    const profileOk = await syncProfileRow();
    if (!profileOk) return;

    retryAttempt = 0;
    note(
      (dirty || profileDirty)
        ? 'Changes waiting to sync'
        : 'Synced · ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    );
  } catch (err) {
    console.warn('Unfurling sync error:', err);
    note('Sync unavailable · local copy safe');
  } finally {
    busy = false;
  }
}

async function decide(local) {
  if (!other) return;
  const ok = await showConfirmModal('This replaces the other copy. Have you exported both?', {
    title: 'Resolve sync conflict',
    okLabel: local ? 'Keep this device' : 'Keep cloud'
  });
  if (!ok || !other) return;
  base = other.body;
  version = other.version;
  other = null;
  $('conflict').hidden = true;
  if (!local) {
    data = structuredClone(base);
    redraw();
  }
  syncSave();
}

$('localFile').onclick = () => exportData(data, 'This-Device');
$('cloudFile').onclick = () => exportData(other.body, 'Cloud');
$('useLocal').onclick = () => decide(true);
$('useCloud').onclick = () => decide(false);
$('syncBtn').onclick = () => { sync(); showToast('Checking sync…'); };
$('syncPill').onclick = () => { sync(); };
$('retry').onclick = () => location.reload();

$('logoutBtn').onclick = async () => {
  if (dirty || profileDirty || busy || other) {
    await showNoticeModal('Wait until sync completes or resolve edits first.', 'Cannot sign out yet');
    return;
  }
  const ok = await showConfirmModal('Remove this device’s saved copy and sign out? Your synced journal stays in Supabase.', {
    title: 'Sign out on this device',
    okLabel: 'Sign out'
  });
  if (!ok) return;
  ready = false;
  $('journal').hidden = true;
  const { error } = await api.auth.signOut({ scope: 'local' });
  if (error) {
    ready = true;
    $('journal').hidden = false;
    await showNoticeModal('Sign-out failed. Reconnect and try again.', 'Sign-out failed');
    return;
  }
  await store('', undefined, true);
  localStorage.removeItem(deviceKey);
  location.reload();
};

function start(pState, state) {
  data = valid(state.data);
  base = state.base;
  version = state.version;
  dirty = Boolean(state.dirty);

  profileBase = pState.base || pState.profile;
  profileVersion = pState.version || 0;
  profileDirty = Boolean(pState.dirty);

  display(pState.profile);
  ready = true;
  note('Device copy · checking sync', true);
  sync();
}

async function connect(id) {
  await openStore(id);
  const state = await store('state');
  const pState = await store('profileState');
  const legacyProfile = await store('profile');

  if (state && (pState || legacyProfile)) {
    const resolvedPState = pState || {
      profile: mergeWithDefaultProfile(legacyProfile),
      base: mergeWithDefaultProfile(legacyProfile),
      version: 0,
      dirty: false
    };
    start(resolvedPState, state);
    return;
  }

  const template = await readRow('companion');
  if (!template.version) {
    $('setup').hidden = false;
    message('One-time setup. Import your private photos and prompts here.');
    $('file').onchange = async e => {
      try {
        const p = checkProfile(JSON.parse(await e.target.files[0].text()));
        message('Saving your private companion…');
        if (!await writeRow('companion', 0, p)) throw Error();
        location.reload();
      } catch (err) {
        console.error(err);
        message('Import failed. Check Companion.json and your connection, then retry.');
        $('retry').hidden = false;
      }
    };
    return;
  }

  const row = state ? null : await readRow('writing');
  const cleanProfile = mergeWithDefaultProfile(template.body);
  const initialPState = {
    profile: cleanProfile,
    base: structuredClone(cleanProfile),
    version: template.version,
    dirty: false
  };
  await store('profileState', initialPState);
  await store('profile', cleanProfile);

  const cleanData = valid(state ? state.data : row.body);
  const initial = state || {
    base: structuredClone(cleanData),
    data: cleanData,
    version: row.version,
    dirty: false
  };
  await store('state', initial);
  start(initialPState, initial);
}

const deviceKey = 'unfurling-owner-' + PROJECT_URL;

async function boot() {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(PROJECT_URL) || !PUBLIC_KEY.startsWith('sb_publishable_')) {
    message('Setup needed. Add your Supabase project URL and publishable key in config.js.');
    return;
  }
  api = supabase.createClient(PROJECT_URL, PUBLIC_KEY, {
    auth: {
      flowType: 'pkce',
      storageKey: 'unfurling-' + PROJECT_URL.split('.')[0].slice(8)
    }
  });
  const saved = localStorage.getItem(deviceKey);
  if (!navigator.onLine && saved) {
    await connect(saved);
    return;
  }
  const { data: { session } } = await api.auth.getSession();
  if (session) {
    localStorage.setItem(deviceKey, session.user.id);
    await connect(session.user.id);
    return;
  }
  message('Sign in on a trusted device. A local copy stays available offline until you sign out.');
  $('login').hidden = false;
  $('google').hidden = !GOOGLE_LOGIN;
  $('google').onclick = async () => {
    await api.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: new URL('./', location.href).href }
    });
  };
  $('login').onsubmit = async e => {
    e.preventDefault();
    message('Signing in…');
    const { error } = await api.auth.signInWithPassword({
      email: $('email').value.trim(),
      password: $('password').value
    });
    if (error) {
      message('Could not sign in. Check your details and connection.');
      return;
    }
    location.reload();
  };
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => message('Offline launch unavailable.'));
}
window.addEventListener('online', sync);
window.addEventListener('offline', sync);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) sync();
});
setInterval(() => {
  if (!document.hidden) sync();
}, 60000);

boot().catch(e => {
  message(e.message || 'Could not open the journal.');
  $('retry').hidden = false;
});
