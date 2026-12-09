// Save: one localStorage key, a compact versioned object (well under 30 KB). MIGRATE upgrades older saves step by step,
// so a cloud copy written by an older build can be loaded too. DD.exportSave()/DD.importSave() are the hooks for cloud sync.
const SAVE_KEY = 'deliveryDisaster';
const SAVE_V = 2;
const MIGRATE = {
  // v1 (round 1) -> v2: golden packages, daily challenges and the delivery streak; everything else is kept
  1: s => { s.gold = s.gold || 0; s.dl = s.dl || { d: 0, p: [0, 0, 0], c: 0 }; s.streak = s.streak || 0; if (s.set && s.set.dn === undefined) s.set.dn = 1; return s; }
};
function freshSave() {
  return {
    v: SAVE_V, m: 150, xp: 0, co: COMPANY_DEFAULT, nm: 'Courier',
    own: { veh: ['van', 'bike'], cos: ['o_classic', 'h_cap', 'h_none', 'a_none', 'p_factory'], guns: [] }, gun: '', hol: false,
    look: { o: 'o_classic', h: 'h_cap', a: 'a_none', sk: 0 }, paint: {}, veh: 'van',
    up: {}, ach: {},
    st: { del: 0, earned: 0, rag: 0, ducks: 0, mys: 0, ev: 0, dist: 0, best: 0, time: 0, ta: 0 },
    lb: { ta: [], chaos: [], wins: 0, coop: 0 },
    set: { q: 'auto', mv: .8, mu: .55, sx: .9, sens: 1, inv: 0, shake: 1, fps: 0, frc: 0, dn: 1, police: 1, blood: 0 },
    tut: 0, gold: 0, dl: { d: 0, p: [0, 0, 0], c: 0 }, streak: 0, kar: 0
  };
}
function sanitizeSave(s) {
  const d = freshSave();
  if (!s || typeof s !== 'object') return d;
  for (const k of Object.keys(d)) if (s[k] === undefined || typeof s[k] !== typeof d[k]) s[k] = d[k];
  for (const k of ['own', 'look', 'st', 'lb', 'set']) for (const j of Object.keys(d[k])) if (s[k][j] === undefined) s[k][j] = d[k][j];
  s.own.veh = s.own.veh.filter(id => VEH[id]); if (!s.own.veh.includes('van')) s.own.veh.unshift('van');
  s.own.cos = s.own.cos.filter(id => COS[id]); for (const c of d.own.cos) if (!s.own.cos.includes(c)) s.own.cos.push(c);
  if (!VEH[s.veh] || !s.own.veh.includes(s.veh)) s.veh = 'van';
  s.own.guns = Array.isArray(s.own.guns) ? s.own.guns.filter((id, i, a) => GUN[id] && a.indexOf(id) === i) : [];
  if (s.gun && !s.own.guns.includes(s.gun)) s.gun = '';
  s.hol = !!s.hol;
  for (const k of ['o', 'h', 'a']) if (!COS[s.look[k]] || !s.own.cos.includes(s.look[k])) s.look[k] = d.look[k];
  s.m = Math.max(0, Math.floor(+s.m || 0)); s.xp = Math.max(0, Math.floor(+s.xp || 0));
  s.co = String(s.co).slice(0, 24) || COMPANY_DEFAULT; s.nm = String(s.nm).slice(0, 16) || 'Courier';
  s.lb.ta = s.lb.ta.slice(0, 10); s.lb.chaos = s.lb.chaos.slice(0, 10);
  return s;
}
function loadSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
  if (s && typeof s.v === 'number') { while (s.v < SAVE_V && MIGRATE[s.v]) { s = MIGRATE[s.v](s); s.v++; } }
  return sanitizeSave(s);
}
let S = loadSave();
let saveTimer = 0;
function saveNow() {
  clearTimeout(saveTimer); saveTimer = 0;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}
function saveSoon() { if (!saveTimer) saveTimer = setTimeout(saveNow, 800); }
addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });
addEventListener('pagehide', saveNow);
DD.exportSave = () => JSON.stringify(S);
DD.importSave = txt => { try { S = sanitizeSave(JSON.parse(txt)); saveNow(); return true; } catch (e) { return false; } };

// levels: XP needed to go from level n to n+1
const xpFor = n => Math.round(120 * Math.pow(n, 1.45));
function levelOf(xp) { let l = 1; while (xp >= xpFor(l) && l < 60) { xp -= xpFor(l); l++; } return { lvl: l, into: xp, need: xpFor(l) }; }
const lvl = () => levelOf(S.xp).lvl;
const up = id => S.up[id] || 0;
