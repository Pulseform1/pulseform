/* SKYBREAK — a modern-day aviation game with easy arcade flight. Fictional aircraft (fighters, stealth, thrust-vectoring,
   VTOL, supersonic, classic, aerobatic, airliners, cargo, experimental); take off, fly, race, stunt, rescue and land. The only
   things that break are fictional unmanned drones and scenery: they burst into sparks, smoke and parts (no people, ever).
   Parts (joined in name order inside one function, see tools/build-skybreak.mjs and CONTRACT.md / MODERN.md):
     00-core      helpers, seeded random numbers, the save (autosave, backup copy, checksum, recovery)
     05-data      aircraft, cosmetics, maps, modes, difficulty, AI personalities, ranks, flight numbers
     07-meta      XP and levels, daily and weekly challenges, achievements, lifetime stats, records, rewards
     10-gfx       renderer, Low / Medium / High / Ultra, automatic performance, camera
     12-world     the maps: terrain, airports and runways, water, sky, clouds, weather, time of day, scenery, collisions
     15-jets      the aircraft models, paint, engines, landing gear, cockpits and their instruments
     18-input     keyboard, mouse, gamepad and the touch controls, keybinds
     20-flight    flight model (air, ground, hover), landing gear, touchdowns, cameras, camera shake
     25-combat    cannon, missiles, lock-on, damage, drones breaking up, respawns
     30-fx        afterburners, contrails, vapour, smoke, sparks, debris, dust (all pooled)
     35-ai        drones and rival racers: difficulties, personalities, terrain avoidance
     40-modes     the game modes and the match flow, the flight lesson
     45-net       online rooms on the site's shared relay (/api/room): private codes, public matchmaking, rematch
     50-audio     engines, wind, cannon, missiles, alarms, callouts, radio chatter, thunder, music
     60-ui        menus, hangar, maps, challenges, leaderboards, stats, settings, keybinds, results
     65-hud       the head-up display (canvas): tapes, flight path marker, landing guidance, objectives, touch controls
     99-main      boot, the frame loop, test hooks */
const TAU = Math.PI * 2, PI = Math.PI, DEG = Math.PI / 180;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, sm = t => t * t * (3 - 2 * t);
const damp = (a, b, rate, dt) => lp(a, b, 1 - Math.exp(-rate * dt));
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
/* a computer is anything with a mouse or trackpad, touchscreen laptops and Chromebooks included; only phones and tablets
   without one start on touch controls (and the game switches when the player touches the screen or uses the keys) */
const HAS_FINE = matchMedia('(any-pointer: fine)').matches;
const IS_TOUCH = !HAS_FINE && (matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window);
const R = Math.random, rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(a + R() * (b - a + 1)), pick = a => a[Math.floor(R() * a.length)];
// seeded random numbers (mulberry32) and a string hash, so a map seed always builds the same scenery
function hash32(x) { let h = 2166136261 >>> 0; const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (x, y) => x + f() * (y - x); f.i = (x, y) => Math.floor(x + f() * (y - x + 1)); f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p; f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  return f;
}
// smooth value noise (2D), seeded; used by terrain, clouds and wind
function noise2(seed) {
  const p = new Uint8Array(512), r = rng(seed); for (let i = 0; i < 256; i++) p[i] = i; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; } for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const v = new Float32Array(256); for (let i = 0; i < 256; i++) v[i] = r() * 2 - 1;
  const f = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    const a = v[p[p[X] + Y]], b = v[p[p[X + 1] + Y]], c = v[p[p[X] + Y + 1]], d = v[p[p[X + 1] + Y + 1]]; return lp(lp(a, b, u), lp(c, d, u), w); };
  f.fbm = (x, y, oct = 4) => { let s = 0, a = 1, n = 0; for (let i = 0; i < oct; i++) { s += f(x, y) * a; n += a; a *= .5; x *= 2.03; y *= 2.03; } return s / n; };
  f.ridge = (x, y, oct = 4) => { let s = 0, a = 1, n = 0; for (let i = 0; i < oct; i++) { s += (1 - Math.abs(f(x, y))) * a; n += a; a *= .5; x *= 2.03; y *= 2.03; } return s / n; };
  return f;
}
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const weekKey = (d = new Date()) => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return 'w' + dayKey(t); };
// a season is a calendar quarter: Season 1 = Jan-Mar 2027 counts from the game's first quarter
const seasonOf = (d = new Date()) => { const q = d.getFullYear() * 4 + Math.floor(d.getMonth() / 3); return { n: Math.max(1, q - (2026 * 4 + 3) + 1), key: 's' + q, ends: new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3 + 3, 1) }; };

/* ---------- the save ----------
   One JSON record under SAVE_KEY, plus a backup copy written every save that last loaded cleanly. Each copy carries a checksum;
   a copy that fails it is skipped and the other used. Missing fields are filled from the defaults, so older saves keep working.
   On box.pulseform.org the hub copies this site's localStorage to the player's account (cloud save) when they are signed in. */
const SAVE_KEY = 'skybreak-save', SAVE_BAK = 'skybreak-save-bak', SAVE_VER = 2;
const DEFAULT_KEYS = {
  pitchUp: ['KeyS', 'ArrowDown'], pitchDown: ['KeyW', 'ArrowUp'], rollLeft: ['KeyA', 'ArrowLeft'], rollRight: ['KeyD', 'ArrowRight'],
  yawLeft: ['KeyQ', ''], yawRight: ['KeyE', ''], throttleUp: ['ShiftLeft', 'KeyR'], throttleDown: ['ControlLeft', 'KeyF'],
  fire: ['Space', 'KeyJ'], missile: ['KeyX', 'KeyK'], boost: ['Tab', 'KeyU'], brake: ['KeyB', 'Period'], gear: ['KeyG', ''], hover: ['KeyH', ''],
  camera: ['KeyC', 'KeyV'], target: ['KeyT', ''], lookBack: ['KeyZ', ''], pause: ['Escape', 'KeyP'], scores: ['Backquote', 'KeyO'],
};
function defSave() {
  return {
    v: SAVE_VER, created: Date.now(), name: 'Pilot' + (100 + Math.floor(Math.random() * 900)), credits: 0, xp: 0,
    owned: { jet: ['j0'], paint: ['p0'], engine: ['e0'], trail: ['t0'], cockpit: ['c0'], fx: ['f0'], banner: ['b0'], title: ['ti0'] },
    eq: { jet: 'j0', banner: 'b0', title: 'ti0' },
    // per-jet look: jet id -> { paint, engine, trail, cockpit, fx }
    look: {},
    ach: {},   /* achievement id -> time claimed */
    st: { matches: 0, wins: 0, kills: 0, deaths: 0, shots: 0, hits: 0, darts: 0, dartHits: 0, destroyed: 0, flightSec: 0, boostSec: 0, distKm: 0,
      races: 0, raceWins: 0, rings: 0, zonesCap: 0, waves: 0, bestWave: 0, tourneys: 0, tourneyWins: 0, courses: 0, freeSec: 0, online: 0, onlineWins: 0,
      credEarned: 0, credSpent: 0, crashes: 0, loops: 0, rolls: 0, maxSpeed: 0, maxAlt: 0, lowPasses: 0, bestStreak: 0, challenges: 0, playMs: 0, perMap: {}, perMode: {},
      takeoffs: 0, landings: 0, greasers: 0, vlandings: 0, hoverSec: 0, rescues: 0, missions: 0, tricks: 0, bestStunt: 0, bestLanding: 0, knifeSec: 0, invSec: 0, underBridge: 0, drones: 0, gearUpLand: 0 },
    recs: {},   /* record key -> { v, t } (personal bests: best wave, best lap per map, most kills in a match ...) */
    daily: { key: '', list: [], prog: {}, done: {} }, weekly: { key: '', list: [], prog: {}, done: {} },
    season: { key: '', xp: 0, claimed: [] },
    tut: { done: false },
    set: {
      q: IS_TOUCH ? 'medium' : 'high', auto: true, fps: false, shake: 1, fov: 70, cam: 'cockpit',
      vol: .8, sfx: 1, music: .55, voice: .9, radio: true,
      control: IS_TOUCH ? 'touch' : 'kbm',   /* 'kb' keyboard only, 'kbm' keyboard + mouse, 'touch' */
      mouseSens: 1, keySens: 1, touchSens: 1, invert: false, invertMouse: false, autoLevel: true, aimAssist: true, autoGear: true, hints: true,
      keys: JSON.parse(JSON.stringify(DEFAULT_KEYS)), touchLeft: false,
    },
    seen: {},
  };
}
function sum32(s) { return hash32(s).toString(36); }
function fillDefaults(d, t) { for (const k in d) { if (t[k] === undefined || t[k] === null || typeof t[k] !== typeof d[k] || Array.isArray(d[k]) !== Array.isArray(t[k])) t[k] = d[k]; else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && Object.keys(d[k]).length) fillDefaults(d[k], t[k]); } return t; }
function readCopy(key) {
  try { const raw = localStorage.getItem(key); if (!raw) return null; const o = JSON.parse(raw); if (!o || typeof o.d !== 'string' || sum32(o.d) !== o.c) return null; const s = JSON.parse(o.d); return s && typeof s === 'object' ? s : null; } catch (e) { return null; }
}
let S = null, saveRecovered = false;
function loadSave() {
  let s = readCopy(SAVE_KEY);
  if (!s) { s = readCopy(SAVE_BAK); if (s) saveRecovered = true; }
  const oldV = s && +s.v || 0;
  S = fillDefaults(defSave(), s || {});
  /* version 2 (modern aviation): new keys for brakes, gear and hover; the old bindings clash with them, so they go back to the defaults */
  if (s && oldV < 2) { S.set.keys = JSON.parse(JSON.stringify(DEFAULT_KEYS)); S.v = SAVE_VER; }
  /* computers that were put on touch controls by the old detection get keyboard + mouse back (unless the player picked touch) */
  if (HAS_FINE && S.set.control === 'touch' && !S.seen.ctlPicked && !S.seen.ctlFix) { S.set.control = 'kbm'; if (S.set.q === 'medium') S.set.q = 'high'; S.seen.ctlFix = 1; }
  S.credits = Math.max(0, Math.floor(+S.credits || 0)); S.xp = Math.max(0, +S.xp || 0);
  for (const k of Object.keys(defSave().owned)) if (!Array.isArray(S.owned[k]) || !S.owned[k].length) S.owned[k] = defSave().owned[k];
  S.owned.jet = S.owned.jet.filter(id => typeof JETBY === 'undefined' || JETBY[id]); if (!S.owned.jet.length) S.owned.jet = ['j0'];
  if (!S.owned.jet.includes(S.eq.jet)) S.eq.jet = S.owned.jet[0];
  /* first-person cockpit view became the default: switch older saves over once (C still toggles the chase view) */
  S.seen = S.seen || {}; if (!S.seen.fpv) { S.seen.fpv = 1; S.set.cam = 'cockpit'; }
  for (const a in DEFAULT_KEYS) if (!Array.isArray(S.set.keys[a]) || S.set.keys[a].length !== 2) S.set.keys[a] = DEFAULT_KEYS[a].slice();
}
let saveT = 0;
function save() {
  if (!S) return;
  try { const d = JSON.stringify(S), rec = JSON.stringify({ d, c: sum32(d), t: Date.now() }); const prev = localStorage.getItem(SAVE_KEY); if (prev && readCopy(SAVE_KEY)) localStorage.setItem(SAVE_BAK, prev); localStorage.setItem(SAVE_KEY, rec); } catch (e) { /* storage full or blocked: keep playing */ }
  saveT = 0;
}
const saveSoon = () => { saveT = Math.max(saveT, .01); };
function addCredits(n) { n = Math.max(0, Math.round(n)); S.credits += n; S.st.credEarned += n; saveSoon(); return n; }
function spend(n) { if (S.credits < n) return false; S.credits -= n; S.st.credSpent += n; saveSoon(); return true; }
// the equipped look of a jet (each jet remembers its own paint, engine colour, contrail, cockpit and effect)
function lookOf(jetId) { const l = S.look[jetId] || (S.look[jetId] = {}); for (const [k, d] of [['paint', 'p0'], ['engine', 'e0'], ['trail', 't0'], ['cockpit', 'c0'], ['fx', 'f0']]) if (!l[k] || !S.owned[k].includes(l[k])) l[k] = d; return l; }
