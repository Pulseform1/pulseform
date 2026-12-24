/* ==========================================================================
   State for the development preview. Everything lives in this browser's
   localStorage under 'pfav-dev:*'. Nothing is sent anywhere: there is no
   production account, database or service behind this page.

   pfav-dev:player  { cfg (saved avatar), draft (unsaved edits), owned [...], locks [...], pfp { circle, square, icon }, savedAt, prefs }
   pfav-dev:admin   { feature, disabled [...], reports [...], collections { id: active }, users { id: cfg }, role }

   In production the same shapes map onto the account: the player record next to 'pbx-profile', the admin
   record on the server (admin-only routes). See README.md.
   ========================================================================== */
/* site mode (?site=1): the studio opened inside Pulsebox (same site, in a frame). The avatar is kept under 'avatar',
   which the Pulsebox page copies to the player's account with the rest of their saves; there is no admin data here. */
const AV_SITE = window.AV_SITE = !!new URLSearchParams(location.search).get('site');
/* Pulsebox admins: they own every admin-only item (the all-black suit, the Agent suit and the Agent shades) and every
   exclusive item (the other suits). An admin is known by account id, or by Pulsebox username: a username is picked once,
   can't be changed and can't be taken by anyone else, and it comes from the site's own server (/api/players/me). */
const ADMIN_NAMES = ['philiothegoat', 'huddacreator'];   /* PhilioTHeGOAT and hud da creator (letters and digits only, lower case) */
const OWNER_UIDS = ['h9boirRnJFhTA8L5j6r1jmgYFsY2'];
const siteUser = () => { try { return window.parent && window.parent !== window && window.parent.pbxUser ? window.parent.pbxUser() : null; } catch (e) { return null; } };
const isOwnerUser = () => !AV_SITE || (() => { const u = siteUser(); return !!(u && (OWNER_UIDS.includes(u.uid) || adminSeen(u.uid))); })();
const adminSeen = uid => { try { return localStorage.getItem('av-admin') === uid; } catch (e) { return false; } };
/* asks the site for this account's username, once a visit; false when there was nothing to wait for */
function needAdminCheck() { const u = AV_SITE && siteUser(); if (!u || isOwnerUser()) return false; try { return sessionStorage.getItem('av-asked') !== u.uid; } catch (e) { return false; } }
async function adminCheck() {
  const u = siteUser(); try {
    const tok = await window.parent.pbxToken(); if (!tok) return;
    const r = await fetch('/api/players/me', { headers: { authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(2500) }); if (!r.ok) return;
    const j = await r.json(), key = String(j.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (ADMIN_NAMES.includes(key)) localStorage.setItem('av-admin', u.uid); else sessionStorage.setItem('av-asked', u.uid);
  } catch (e) { /* offline: try again next time */ }
}
const KEY_P = AV_SITE ? 'avatar' : 'pfav-dev:player', KEY_A = AV_SITE ? null : 'pfav-dev:admin';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { console.warn('storage', e); return false; } },
};
const ST = {
  player: null, admin: null,
  cur: null,          /* the avatar being edited */
  hist: [], fut: [],  /* undo / redo */
  view: 'full', shape: 'circle', zoom: 1, compare: false,
  cat: 'body', sub: null, group: 'All',
};
/* the fictional players shown on the example leaderboard, lobby and profile cards (made-up names, generated avatars) */
const DEMO_USERS = [
  ['u1', 'NovaSprint', 8421, 42], ['u2', 'PixelPanda', 7710, 38], ['u3', 'RiverByte', 7302, 35], ['u4', 'CometKid', 6650, 31], ['u5', 'MapleDash', 6120, 29],
  ['u6', 'LumaLoop', 5890, 27], ['u7', 'TurboTaco', 5402, 25], ['u8', 'SkyMarble', 4977, 22], ['u9', 'QuietQuasar', 4410, 19], ['u10', 'BoltBunny', 3985, 17],
];
const allIds = () => new Set(CATS.flatMap(k => AV.items[k].filter(x => !isExclusive(x)).map(x => k + ':' + x.id)));
/* exclusive items belong only to the accounts an admin gave them to (grants: { userId: ['top:suit-classic', ...] }; 'me' is you) */
const EXCLUSIVE_IDS = () => CATS.flatMap(k => AV.items[k].filter(it => isExclusive(it) && !isOwnerOnly(it)).map(x => k + ':' + x.id));
/* owner-only items: always the owner's ('me'), never in a grant, never anyone else's */
const OWNER_IDS = () => CATS.flatMap(k => AV.items[k].filter(isOwnerOnly).map(x => k + ':' + x.id));
function ownedFor(uid) { const s = allIds(); for (const k of (ST.admin.grants[uid] || [])) if (!OWNER_IDS().includes(k)) s.add(k); if (uid === 'me') OWNER_IDS().forEach(k => s.add(k)); return s; }

function loadState() {
  const p = store.get(KEY_P) || {}, a = (KEY_A && store.get(KEY_A)) || {};
  ST.admin = {
    feature: a.feature !== false, disabled: Array.isArray(a.disabled) ? a.disabled : [], reports: Array.isArray(a.reports) ? a.reports : [],
    collections: AV_SITE ? siteSeason() : Object.assign({ christmas: true, halloween: false, summer: false, school: false }, a.collections || {}), grants: a.grants && typeof a.grants === 'object' ? a.grants : {}, users: a.users || {}, role: a.role === 'admin' ? 'admin' : 'player', nextReport: a.nextReport || 1,
  };
  ST.player = { owned: Array.isArray(p.owned) ? p.owned : [], locks: Array.isArray(p.locks) ? p.locks : [], pfp: p.pfp || null, savedAt: p.savedAt || 0, prefs: Object.assign({ anim: true, bodyBg: true }, p.prefs || {}) };
  ST.player.cfg = p.cfg ? validateConfig(p.cfg, policy()).cfg : null;
  const draft = p.draft ? validateConfig(p.draft, policy({ preview: true })).cfg : null;
  ST.cur = draft || ST.player.cfg || defaultConfig();
  ST.dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(ST.player.cfg);
  /* demo users get a generated avatar once (admins can reset them; they then keep the reset one) */
  DEMO_USERS.forEach(([id], i) => { if (!ST.admin.users[id]) ST.admin.users[id] = randomConfig(null, [], { owned: allIds(), disabled: new Set() }, 1000 + i * 77); });
  saveAdmin();
}
function savePlayer() { const P = ST.player; if (AV_SITE) { store.set(KEY_P, { v: 1, cfg: P.cfg, draft: ST.dirty ? ST.cur : null, owned: P.owned, locks: P.locks, pfp: P.pfp ? { icon: P.pfp.icon, iv: P.pfp.iv } : null, savedAt: P.savedAt, prefs: P.prefs }); return; } store.set(KEY_P, { cfg: P.cfg, draft: ST.cur, owned: P.owned, locks: P.locks, pfp: P.pfp, savedAt: P.savedAt, prefs: P.prefs }); }
function saveAdmin() { if (KEY_A) store.set(KEY_A, ST.admin); }

/* what the current player may use: owned lockables + every free item, minus globally disabled assets */
/* on Pulsebox nothing hands out unlocks yet, so every non-exclusive unlockable is free there, and seasonal items are free
   while their event runs (Christmas: Dec 1 to Jan 5, by the visitor's local date). Exclusive and owner-only items stay locked. */
const siteSeason = () => { const d = new Date(), m = d.getMonth(), day = d.getDate(); return { christmas: m === 11 || (m === 0 && day <= 5), halloween: false, summer: false, school: false }; };
const SITE_FREE = () => CATS.flatMap(k => AV.items[k].filter(it => isLockable(it) && !isExclusive(it) && (!it.season || ST.admin.collections[it.season])).map(x => k + ':' + x.id));
const myOwned = () => new Set((ST.player ? ST.player.owned.filter(k => !OWNER_IDS().includes(k)) : []).concat(isOwnerUser() ? OWNER_IDS().concat(AV_SITE ? EXCLUSIVE_IDS() : []) : [], AV_SITE && ST.admin ? SITE_FREE() : []));
function policy(o = {}) { return Object.assign({ owned: myOwned(), disabled: new Set(ST.admin ? ST.admin.disabled : []) }, o); }
const owns = (cat, id) => myOwned().has(cat + ':' + id);
const isDisabled = (cat, id) => ST.admin.disabled.includes(cat + ':' + id);
const canUse = it => it && !isDisabled(it.cat, it.id) && (!isLockable(it) || owns(it.cat, it.id));
/* any avatar shown on the page goes through the validator: disabled or unknown assets fall back to safe defaults */
const shown = (cfg, owned, uid) => validateConfig(cfg, { owned: owned || (uid ? ownedFor(uid) : allIds()), disabled: new Set(ST.admin.disabled) }).cfg;
const myShown = () => shown(ST.player.cfg || ST.cur, myOwned());

/* ---------- editing with undo / redo ---------- */
function edit(fn, label) {
  const before = JSON.stringify(ST.cur), next = JSON.parse(before);
  fn(next);
  const after = JSON.stringify(next); if (after === before) return;
  ST.hist.push(before); if (ST.hist.length > 120) ST.hist.shift(); ST.fut = [];
  ST.cur = next; ST.dirty = true; savePlayer(); if (typeof studioRefresh === 'function') studioRefresh(label);
}
function undo() { if (!ST.hist.length) return; ST.fut.push(JSON.stringify(ST.cur)); ST.cur = JSON.parse(ST.hist.pop()); ST.dirty = true; savePlayer(); studioRefresh('undo'); }
function redo() { if (!ST.fut.length) return; ST.hist.push(JSON.stringify(ST.cur)); ST.cur = JSON.parse(ST.fut.pop()); ST.dirty = true; savePlayer(); studioRefresh('redo'); }

/* items in the current avatar that the player cannot save yet (locked previews or disabled assets) */
function blockedItems(cfg) {
  const out = [], chk = (cat, sel) => { if (!sel || !sel.id) return; const it = assetOf(cat, sel.id); if (it && !canUse(it)) out.push(it); };
  chk('hair', cfg.hair); chk('top', cfg.top); chk('bottom', cfg.bottom); chk('shoes', cfg.shoes); chk('hat', cfg.hat); chk('bg', cfg.bg); chk('frame', cfg.frame);
  for (const [s] of ACC_SLOTS) chk('acc', cfg.acc[s]);
  for (const [k, cat] of Object.entries(FACE_KEYS)) { const it = assetOf(cat, cfg.face[k]); if (it && isDisabled(cat, it.id)) out.push(it); }
  const sk = assetOf('skin', cfg.skin); if (sk && isDisabled('skin', sk.id)) out.push(sk);
  return out;
}
async function saveAvatar() {
  const bad = blockedItems(ST.cur);
  if (bad.length) return { ok: false, msg: 'Locked: ' + bad.map(b => b.name).join(', ') + (AV_SITE ? '. Pick something else to save.' : '. Unlock them in the Dev panel, or pick something else.') };
  const v = validateConfig(ST.cur, policy());
  if (v.problems.length) return { ok: false, msg: v.problems.join('; ') };
  const P = ST.player; P.cfg = v.cfg; ST.cur = JSON.parse(JSON.stringify(v.cfg)); ST.dirty = false; P.savedAt = Date.now();
  /* the stored picture is rendered from the config; the config stays the source of truth for editing */
  try {
    P.pfp = { circle: await svgToPng(pfpSvg(v.cfg, { shape: 'circle', size: 512, anim: false }), 256), square: await svgToPng(pfpSvg(v.cfg, { shape: 'square', size: 512, anim: false }), 256), icon: await svgToIcon(pfpSvg(v.cfg, { shape: 'circle', size: 512, anim: false }), 216), iv: ICON_V, v: v.cfg.v, at: P.savedAt };
  } catch (e) { console.warn('picture', e); P.pfp = null; }
  savePlayer(); return { ok: true };
}
