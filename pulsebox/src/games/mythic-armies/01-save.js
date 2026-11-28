/* ---------- the save: compact, compressed, backed up, and never overwritten by mistake ----------
   Stored as "DPS.<format>.<checksum>.<base64>": the save as JSON with the card list packed (one short record per copy, in
   creation order, with deltas) and the discovered/new sets as bitsets over the card list, then LZW-compressed. Older plain
   JSON saves load and are migrated. A save that cannot be read is never written over: it is copied aside and the player
   chooses what to do. Rolling backups live in IndexedDB. Only one tab plays at a time, and a newer copy written by the
   site's cloud sync is picked up instead of being overwritten. */
const SAVE_FMT = 2, SAVE_BUDGET = 150000, LOCK_KEY = 'mythic-armies-lock', REC_KEY = 'mythic-armies-recovery', SAVE_EPOCH = Date.UTC(2026, 0, 1) / 60000;
const SV = { readOnly: false, fail: null, blocked: false, bytes: 0, last: null, warned: false, quota: false, bakAt: 0, tab: null, lockT: 0 };
const CARD_KEYS = new Set(['uid', 'id', 'foil', 'grade', 'at', 'stars']);
let CARD_IXS = null;
function cardIx() { if (!CARD_IXS) { CARD_IXS = {}; CARDS.forEach((c, i) => { CARD_IXS[c.id] = i; }); } return CARD_IXS; }

/* LZW over UTF-8 bytes with 9 to 16 bit codes; code 256 clears the table, 257 ends. Both sides size each code from the
   number of codes sent since the last clear, so they always agree on the width. */
function lzwBits(n) { return n <= 512 ? 9 : Math.min(16, Math.ceil(Math.log2(n))); }
function lzwPack(str) {
  const src = new TextEncoder().encode(str);
  let out = new Uint8Array(Math.max(64, src.length >> 1)), o = 0, acc = 0, nb = 0;
  const emit = (c, bits) => { acc |= c << nb; nb += bits; while (nb >= 8) { if (o >= out.length) { const t = new Uint8Array(out.length * 2); t.set(out); out = t; } out[o++] = acc & 255; acc >>>= 8; nb -= 8; } };
  let dict = new Map(), next = 258, sent = 0;
  const send = c => { emit(c, lzwBits(Math.min(65536, 258 + sent))); sent++; };
  if (src.length) {
    let w = src[0];
    for (let i = 1; i < src.length; i++) {
      const b = src[i], k = w * 256 + b, h = dict.get(k);
      if (h !== undefined) { w = h; continue; }
      send(w);
      if (next < 65536) dict.set(k, next++);
      else { send(256); dict = new Map(); next = 258; sent = 0; }
      w = b;
    }
    send(w);
  }
  send(257);
  if (nb > 0) { if (o >= out.length) { const t = new Uint8Array(out.length + 4); t.set(out); out = t; } out[o++] = acc & 255; }
  return out.subarray(0, o);
}
function lzwUnpack(u8) {
  let pos = 0, acc = 0, nb = 0;
  const read = bits => { while (nb < bits) { if (pos >= u8.length) throw new Error('truncated'); acc |= u8[pos++] << nb; nb += 8; } const c = acc & ((1 << bits) - 1); acc >>>= bits; nb -= bits; return c; };
  const pre = new Int32Array(65536), suf = new Uint8Array(65536), len = new Int32Array(65536);
  for (let i = 0; i < 256; i++) { pre[i] = -1; suf[i] = i; len[i] = 1; }
  let out = new Uint8Array(Math.max(256, u8.length * 3)), o = 0, next = 258, sent = 0, prev = -1;
  const put = c => {
    const L = len[c];
    if (o + L > out.length) { const t = new Uint8Array(Math.max(out.length * 2, o + L + 1024)); t.set(out); out = t; }
    let k = c; for (let i = o + L - 1; i >= o; i--) { out[i] = suf[k]; k = pre[k]; }
    o += L;
  };
  const first = c => { let k = c; while (pre[k] >= 0) k = pre[k]; return suf[k]; };
  for (;;) {
    const c = read(lzwBits(Math.min(65536, 258 + sent))); sent++;
    if (c === 257) break;
    if (c === 256) { next = 258; sent = 0; prev = -1; continue; }
    if (prev < 0) { if (c > 255) throw new Error('bad code'); put(c); prev = c; continue; }
    let fc;
    if (c < next && (c < 256 || c >= 258)) fc = first(c);
    else if (c === next) fc = first(prev);
    else throw new Error('bad code');
    if (next < 65536) { pre[next] = prev; suf[next] = fc; len[next] = len[prev] + 1; next++; }
    put(c); prev = c;
  }
  return new TextDecoder().decode(out.subarray(0, o));
}

/* a set of card ids as a bitset over the card list, plus any ids the list does not know */
function setPack(m) {
  const ix = cardIx(), bytes = new Uint8Array((CARDS.length + 7) >> 3), x = [];
  for (const id of Object.keys(m || {})) { if (!m[id]) continue; const i = ix[id]; if (i == null) x.push(id); else bytes[i >> 3] |= 1 << (i & 7); }
  return [b64(bytes)].concat(x).join('|');
}
function setUnpack(s) {
  const [b, ...x] = String(s || '').split('|'), m = {};
  if (b) { const u = unb64(b); for (let i = 0; i < CARDS.length; i++) if (u[i >> 3] & (1 << (i & 7))) m[CARDS[i].id] = 1; }
  for (const id of x) if (id) m[id] = 1;
  return m;
}
const uidNum = u => parseInt(u.slice(1), 36);
/* cards: in creation order, one record each: card index, then ":flags" (foil, grade, stars) if any, "^n" if the uid does
   not follow the previous one by 1, "@n" if the minute it was found differs from the previous card's */
function packSave(s) {
  const o = Object.assign({}, s);
  delete o.cards; delete o.seen; delete o.fresh;
  o.seen_ = setPack(s.seen); o.fresh_ = setPack(s.fresh);
  /* claimed achievements and album steps as lists; market prices (kept to four decimals) as whole numbers in base 36 */
  if (s.ach && Object.values(s.ach).every(v => v === 'claimed')) { o.ach_ = Object.keys(s.ach).join(','); delete o.ach; }
  if (s.albumRw && Object.values(s.albumRw).every(v => v === 1)) { o.albumRw_ = Object.keys(s.albumRw).join(','); delete o.albumRw; }
  if (s.market) {
    const q = v => Math.round(v * 1e4), ok = v => typeof v === 'number' && q(v) / 1e4 === v;
    const idx = s.market.idx || {}, hist = s.market.hist || {};
    if (Object.values(idx).every(ok) && Object.values(hist).every(h => Array.isArray(h) && h.every(ok))) {
      o.market = Object.assign({}, s.market); delete o.market.idx; delete o.market.hist;
      o.market.idx_ = Object.keys(idx).map(k => k + '=' + q(idx[k]).toString(36)).join(',');
      o.market.hist_ = Object.keys(hist).map(k => k + '=' + hist[k].map(v => q(v).toString(36)).join('.')).join(',');
    }
  }
  if (!s.cards.every(c => /^c[0-9a-z]{1,9}$/.test(c.uid))) { o.cards_raw = s.cards; return o; }
  const ix = cardIx(), list = s.cards.slice().sort((a, b) => uidNum(a.uid) - uidNum(b.uid)), recs = [], extra = {};
  let pu = 0, pa = SAVE_EPOCH;
  for (const c of list) {
    const n = uidNum(c.uid), a = Math.round(c.at / 60000), f = (c.foil ? 1 : 0) | ((c.grade || 0) << 1) | (((c.stars || 1) - 1) << 5);
    let r = ix[c.id] != null ? ix[c.id].toString(36) : '~' + c.id;
    if (f) r += ':' + f.toString(36);
    if (n - pu !== 1) r += '^' + (n - pu).toString(36);
    if (a !== pa) r += '@' + (a - pa).toString(36);
    pu = n; pa = a; recs.push(r);
    const ex = Object.keys(c).filter(k => !CARD_KEYS.has(k));
    if (ex.length) extra[c.uid] = Object.fromEntries(ex.map(k => [k, c[k]]));
  }
  o.cards_ = recs.join(',');
  if (Object.keys(extra).length) o.cards_x = extra;
  return o;
}
function unpackSave(o) {
  const d = Object.assign({}, o);
  d.seen = setUnpack(o.seen_); d.fresh = setUnpack(o.fresh_);
  if (o.cards_raw) d.cards = o.cards_raw;
  else {
    const cards = []; let pu = 0, pa = SAVE_EPOCH;
    for (const r of (o.cards_ ? o.cards_.split(',') : [])) {
      const m = /^(~[^:^@]+|[0-9a-z]+)(?::([0-9a-z]+))?(?:\^(-?[0-9a-z]+))?(?:@(-?[0-9a-z]+))?$/.exec(r);
      if (!m) throw new Error('bad card record');
      const id = m[1][0] === '~' ? m[1].slice(1) : (CARDS[parseInt(m[1], 36)] || {}).id, f = m[2] ? parseInt(m[2], 36) : 0;
      if (!id) throw new Error('unknown card');
      pu += m[3] ? parseInt(m[3], 36) : 1; pa += m[4] ? parseInt(m[4], 36) : 0;
      const c = { uid: 'c' + pu.toString(36), id, foil: !!(f & 1), grade: (f >> 1) & 15, at: pa * 60000 };
      if (f >> 5) c.stars = (f >> 5) + 1;
      if (o.cards_x && o.cards_x[c.uid]) Object.assign(c, o.cards_x[c.uid]);
      cards.push(c);
    }
    d.cards = cards;
  }
  if (o.ach_ != null) { d.ach = {}; for (const k of o.ach_.split(',')) if (k) d.ach[k] = 'claimed'; }
  if (o.albumRw_ != null) { d.albumRw = {}; for (const k of o.albumRw_.split(',')) if (k) d.albumRw[k] = 1; }
  if (o.market && o.market.idx_ != null) {
    const m = d.market = Object.assign({}, o.market); m.idx = {}; m.hist = {};
    for (const e of o.market.idx_.split(',')) if (e) { const [k, v] = e.split('='); m.idx[k] = parseInt(v, 36) / 1e4; }
    for (const e of o.market.hist_.split(',')) if (e) { const [k, v] = e.split('='); m.hist[k] = v ? v.split('.').map(x => parseInt(x, 36) / 1e4) : []; }
    delete m.idx_; delete m.hist_;
  }
  delete d.ach_; delete d.albumRw_;
  delete d.seen_; delete d.fresh_; delete d.cards_; delete d.cards_x; delete d.cards_raw;
  return d;
}
function encodeSave(s) { const json = JSON.stringify(packSave(s)); return `DPS.${SAVE_FMT}.${hashStr(json).toString(36)}.${b64(lzwPack(json))}`; }
/* reads either format; throws on anything it cannot read, and marks saves from a newer game version */
function decodeStored(raw) {
  raw = String(raw);
  if (raw[0] === '{') return JSON.parse(raw);
  const m = /^DPS\.(\d+)\.([0-9a-z]+)\.([A-Za-z0-9+/=]+)$/.exec(raw);
  if (!m) throw new Error('unknown save format');
  if (+m[1] > SAVE_FMT) { const e = new Error('newer save format'); e.newer = true; throw e; }
  const json = lzwUnpack(unb64(m[3]));
  if (hashStr(json).toString(36) !== m[2]) throw new Error('checksum mismatch');
  return unpackSave(JSON.parse(json));
}
/* one-time tidy of an older save: short card ids in creation order (every reference follows), found times to the minute,
   and the discovered and new sets as plain flags */
function normalizeSave(d) {
  const short = d.cards.every(c => /^c[0-9a-z]{1,9}$/.test(c.uid)) && d.cseq >= d.cards.reduce((a, c) => Math.max(a, uidNum(c.uid)), 0);
  if (!short) {
    const map = {}; let n = 0;
    for (const c of d.cards) { n++; map[c.uid] = 'c' + n.toString(36); c.uid = map[c.uid]; }
    d.cseq = n;
    const re = u => (u && map[u]) || u;
    d.display = (d.display || []).map(re);
    for (const a of d.auctions || []) a.uid = re(a.uid);
    for (const j of d.grading || []) j.uid = re(j.uid);
    if (d.exp && d.exp.list) for (const e of d.exp.list) e.uids = e.uids.map(re);
  }
  for (const c of d.cards) { c.at = Math.round((c.at || 0) / 60000) * 60000; c.foil = !!c.foil; c.grade = c.grade || 0; if (c.stars != null && c.stars <= 1) delete c.stars; }
  for (const k of ['seen', 'fresh']) { const m = d[k] || {}; d[k] = {}; for (const id of Object.keys(m)) if (m[id]) d[k][id] = 1; }
  d.rev = d.rev || 0; d.savedAt = d.savedAt || 0; d.cseq = d.cseq || d.cards.length;
  const r4 = v => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v;
  if (d.market) { for (const k of Object.keys(d.market.idx || {})) d.market.idx[k] = r4(d.market.idx[k]); for (const k of Object.keys(d.market.hist || {})) d.market.hist[k] = (d.market.hist[k] || []).map(r4); }
  return d;
}
/* version 1 saves belonged to the combat prototype and cannot be read */
function migrate(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.cards) || !(d.v >= SAVE_VERSION)) return null;
  const base = newSave();
  for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
  for (const k of Object.keys(base.stats)) if (d.stats[k] === undefined) d.stats[k] = base.stats[k];
  for (const k of Object.keys(base.up)) if (d.up[k] === undefined) d.up[k] = 0;
  /* the Primeval tier is rarity 7, after the Cataclysm's 6, so older pull counts keep their meaning */
  while (d.stats.pulls.length < base.stats.pulls.length) d.stats.pulls.push(0);
  return normalizeSave(d);
}
function loadSave() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
  if (raw == null) { S = newSave(); return S; }
  try {
    const d = migrate(decodeStored(raw));
    if (!d) throw new Error('this save could not be read');
    if (d.v > SAVE_VERSION) SV.readOnly = true;
    S = d; SV.last = raw; SV.bytes = raw.length;
    backupPut('r', raw);
  } catch (e) {
    /* never start over on top of a save we could not read: keep it aside and let the player decide */
    SV.fail = { reason: e.newer ? 'newer' : String(e.message || e), raw };
    try { localStorage.setItem(REC_KEY, raw); } catch (e2) {}
    idbPut('x' + Date.now(), { enc: raw, at: Date.now(), bad: true });
    S = newSave();
  }
  return S;
}
function saveNow() {
  clearTimeout(saveTimer); saveTimer = 0;
  if (NO_SAVE || SV.readOnly || SV.blocked || SV.fail || !S) return false;
  S.rev = (S.rev || 0) + 1; S.savedAt = Date.now();
  let enc;
  try { enc = encodeSave(S); } catch (e) { console.warn('save could not be encoded', e); return false; }
  SV.bytes = enc.length;
  if (!writeSave(enc)) return false;
  SV.last = enc;
  if (enc.length > SAVE_BUDGET) budgetWarn();
  if (Date.now() - SV.bakAt > 120000) { SV.bakAt = Date.now(); backupPut('r', enc); }
  return true;
}
/* a full storage area: make room by dropping our own recovery copy, try once more, then warn and keep playing in memory */
function writeSave(enc) {
  try { localStorage.setItem(SAVE_KEY, enc); SV.quota = false; return true; } catch (e) {
    try { localStorage.removeItem(REC_KEY); localStorage.setItem(SAVE_KEY, enc); SV.quota = false; return true; } catch (e2) {}
    if (!SV.quota) { SV.quota = true; saveBanner('Storage on this device is full, so the last save could not be written. Your progress is safe while this tab stays open: export a save code in Settings to keep it.', null); }
    return false;
  }
}
function saveBanner(text, act) {
  if (typeof document === 'undefined' || !document.body) return;
  let b = document.getElementById('saveWarn'); if (b) b.remove();
  b = document.createElement('div'); b.id = 'saveWarn'; b.innerHTML = `<span>${text}</span>`;
  if (act) { const x = document.createElement('button'); x.className = 'btn small gold'; x.textContent = act.t; x.onclick = () => { act.fn(); b.remove(); }; b.appendChild(x); }
  const c = document.createElement('button'); c.className = 'btn small'; c.textContent = '✕'; c.setAttribute('aria-label', 'Close'); c.onclick = () => b.remove(); b.appendChild(c);
  document.body.appendChild(b);
}
function budgetWarn() {
  if (SV.warned || !uiOn()) return;
  SV.warned = true;
  saveBanner('Your collection is huge. Sell some spares to keep cloud saves fast.', { t: 'Sell spare Commons and Uncommons', fn: () => { let t = 0, n = 0; for (const i of spareCopies(true).filter(i => CARD[i.id].r <= 1 && !locked(i.uid))) { t += sellCard(i.uid); n++; } saveNow(); refreshCurrency(); if (typeof toast === 'function') toast(`Sold ${n} spares for ${fmt(t)} coins`, 'coin'); } });
}

/* ---------- backups in IndexedDB: the last 5 good saves and one a day for a week ---------- */
const IDB = { p: null };
function idb() {
  if (IDB.p) return IDB.p;
  IDB.p = new Promise(res => { try { const r = indexedDB.open('dragon-packs-backups', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } });
  return IDB.p;
}
async function idbTx(mode, fn) { try { const db = await idb(); if (!db) return null; return await new Promise(res => { try { const tx = db.transaction('b', mode), st = tx.objectStore('b'), out = fn(st); tx.oncomplete = () => res(out && 'result' in out ? out.result : true); tx.onerror = tx.onabort = () => res(null); } catch (e) { res(null); } }); } catch (e) { return null; } }
function idbPut(k, v) { return idbTx('readwrite', st => { st.put(v, k); }); }
async function idbList() {
  const keys = await idbTx('readonly', st => st.getAllKeys()), vals = await idbTx('readonly', st => st.getAll());
  if (!keys || !vals) return [];
  return keys.map((k, i) => Object.assign({ key: k }, vals[i]));
}
async function backupPut(kind, enc) {
  if (!enc || typeof indexedDB === 'undefined') return;
  const s = S || {}, v = { enc, at: Date.now(), level: s.level, coins: s.coins, cards: s.cards ? s.cards.length : 0 };
  await idbPut('r' + Date.now(), v);
  await idbPut('d' + dayKey(new Date()), v);
  const all = (await idbList()).sort((a, b) => b.at - a.at);
  const drop = all.filter(x => x.key[0] === 'r').slice(5).concat(all.filter(x => x.key[0] === 'd').slice(7));
  for (const x of drop) await idbTx('readwrite', st => { st.delete(x.key); });
}
async function backupsList() { return (await idbList()).filter(x => x.key[0] !== 'x' || x.bad).sort((a, b) => b.at - a.at); }
/* restoring writes the chosen copy back as the save and reloads into it */
function restoreBackup(enc) {
  try { const d = migrate(decodeStored(enc)); if (!d || d.v > SAVE_VERSION) return false; } catch (e) { return false; }
  NO_SAVE = true;
  try { localStorage.setItem(SAVE_KEY, enc); } catch (e) { return false; }
  location.reload();
  return true;
}
async function backupsPanel(fromRecovery) {
  const list = (await backupsList()).filter(x => !x.bad);
  const rows = list.map((x, i) => `<button class="bakrow" data-i="${i}"><b>${new Date(x.at).toLocaleString()}</b><span class="sub">${x.key[0] === 'd' ? 'Daily backup' : 'Recent save'} · level ${x.level || '?'} · ${fmt(x.cards || 0)} cards · ${fmt(x.coins || 0)} coins</span></button>`).join('');
  const box = showModal({ title: 'Restore a backup', html: list.length ? `<p class="sub">Pick a copy to go back to. Your current save is replaced by it.</p><div class="baklist">${rows}</div>` : '<p class="sub">No backups yet. They are made every couple of minutes while you play.</p>', buttons: [{ t: fromRecovery ? 'Back' : 'Close', fn: fromRecovery ? () => showRecovery() : null }] });
  box.querySelectorAll('.bakrow').forEach(b => { b.onclick = () => { const x = list[+b.dataset.i]; showModal({ title: 'Restore this backup?', html: `<p>Go back to the save from <b>${new Date(x.at).toLocaleString()}</b>?</p>`, buttons: [{ t: 'Cancel', fn: () => backupsPanel(fromRecovery) }, { t: 'Restore', cls: 'gold', fn: () => { if (!restoreBackup(x.enc)) showModal({ title: 'That backup could not be read', html: '<p>Try another one.</p>', buttons: [{ t: 'OK', fn: () => backupsPanel(fromRecovery) }] }); } }] }); }; });
}
/* the save on this device could not be read: nothing is written until the player chooses */
function showRecovery() {
  const f = SV.fail; if (!f) return;
  let ov = document.getElementById('recover'); if (ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'recover';
  const newer = f.reason === 'newer';
  ov.innerHTML = `<div class="panel pad"><h2 class="title">${newer ? 'Please refresh' : "We couldn't load your save"}</h2><p>${newer ? 'Your save was made by a newer version of Dragon Packs. Refresh the page to get the latest version; your save has not been touched.' : 'Your progress has not been touched or replaced. You can try again, or go back to a backup.'}</p><div class="btns"></div><p class="sub">${esc(newer ? '' : 'Details: ' + f.reason)}</p></div>`;
  const btns = ov.querySelector('.btns'), add = (t, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = t; b.onclick = fn; btns.appendChild(b); };
  add(newer ? 'Refresh' : 'Try again', 'gold', () => location.reload());
  if (!newer) {
    add('Restore a backup', 'teal', () => backupsPanel(true));
    add('Copy the save data', '', () => { try { navigator.clipboard.writeText(f.raw); toast('Copied'); } catch (e) {} });
    add('Start a new game', '', () => showModal({ title: 'Start over?', html: '<p>Your unreadable save is kept as a recovery copy, but a new game will be saved in its place. Are you sure?</p>', buttons: [{ t: 'Cancel', fn: () => showRecovery() }, { t: 'Start a new game', cls: 'pink', fn: () => { SV.fail = null; ov.remove(); saveNow(); location.reload(); } }] }));
  }
  document.body.appendChild(ov);
}
function readOnlyBanner() { saveBanner('This save comes from a newer version of Dragon Packs, so nothing is being saved here. Please refresh to get the latest version.', { t: 'Refresh', fn: () => location.reload() }); }

/* ---------- one tab at a time ---------- */
let BC = null;
function lockRead() { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || 'null'); } catch (e) { return null; } }
function lockWrite() { SV.lockT = Date.now(); try { localStorage.setItem(LOCK_KEY, JSON.stringify({ id: SV.tab, t: SV.lockT })); } catch (e) {} }
function tabLockInit() {
  try { SV.tab = sessionStorage.getItem('dp-tab') || Math.random().toString(36).slice(2, 10); sessionStorage.setItem('dp-tab', SV.tab); } catch (e) { SV.tab = Math.random().toString(36).slice(2, 10); }
  try { BC = new BroadcastChannel('dragon-packs'); BC.onmessage = e => tabMsg(e.data || {}); } catch (e) { BC = null; }
  let take = false; try { take = sessionStorage.getItem('dp-take') === '1'; sessionStorage.removeItem('dp-take'); } catch (e) {}
  const l = lockRead();
  if (!take && l && l.id !== SV.tab && Date.now() - l.t < 6000) SV.blocked = true;
  else lockWrite();
  setInterval(() => {
    if (SV.blocked) return;
    const l2 = lockRead();
    if (l2 && l2.id !== SV.tab && l2.t > SV.lockT - 1000 && Date.now() - l2.t < 6000) { yieldTab(); return; }
    lockWrite();
  }, 2000);
  window.addEventListener('pagehide', () => { const l3 = lockRead(); if (l3 && l3.id === SV.tab && !SV.blocked) try { localStorage.removeItem(LOCK_KEY); } catch (e) {} });
  return !SV.blocked;
}
/* another tab took over: save, stop, and reload into the "open in another tab" screen */
function yieldTab() { if (SV.blocked) return; saveNow(); SV.blocked = true; if (BC) BC.postMessage({ type: 'released', id: SV.tab }); setTimeout(() => location.reload(), 150); }
function tabMsg(m) {
  if (m.type === 'takeover' && m.id !== SV.tab) yieldTab();
  if (m.type === 'released' && SV.taking) location.reload();
}
function takeOver() {
  SV.taking = true;
  try { sessionStorage.setItem('dp-take', '1'); } catch (e) {}
  if (BC) BC.postMessage({ type: 'takeover', id: SV.tab });
  try { localStorage.setItem(LOCK_KEY, JSON.stringify({ id: SV.tab, t: Date.now() })); } catch (e) {}
  setTimeout(() => location.reload(), BC ? 1500 : 300);
}
function showBlocked() {
  let ov = document.getElementById('recover'); if (ov) ov.remove();
  ov = document.createElement('div'); ov.id = 'recover';
  ov.innerHTML = '<div class="panel pad"><h2 class="title">Dragon Packs is open in another tab</h2><p>Only one tab can play at a time, so your progress never gets mixed up.</p><div class="btns"><button class="btn gold">Play here instead</button></div></div>';
  ov.querySelector('.btn').onclick = () => { ov.querySelector('.btn').textContent = 'Switching…'; takeOver(); };
  document.body.appendChild(ov);
}

/* ---------- the site's cloud sync, or another device, writes a newer save: load it rather than overwrite it ---------- */
function progressOf(d) { return ((d.stats && d.stats.earned) || 0) + Object.keys(d.seen || {}).length * 500 + ((d.stats && d.stats.packs) || 0) * 50; }
function isNewerSave(d, s) { return ((d.rev || 0) > (s.rev || 0) || (d.savedAt || 0) > (s.savedAt || 0)) && progressOf(d) >= progressOf(s); }
window.addEventListener('storage', e => {
  if (e.key !== SAVE_KEY || e.newValue == null || SV.blocked || SV.fail || !S || e.newValue === SV.last) return;
  let d = null;
  try { d = migrate(decodeStored(e.newValue)); } catch (err) { d = null; }
  if (d && d.v <= SAVE_VERSION && isNewerSave(d, S)) { NO_SAVE = true; SV.last = e.newValue; location.reload(); }
  else saveNow();
});
window.addEventListener('pagehide', () => saveNow());
document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
