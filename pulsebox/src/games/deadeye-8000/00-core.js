/* DEADEYE: 8000 — a 3D arcade sniper game. 8,000 seeded procedural levels across 12 worlds, 12 mission types,
   robot bosses every 25 levels and championships every 100, 60 blasters, a headquarters, seven extra modes.
   All targets are robots, drones, machines, balloons and holograms: they break apart into sparks and parts, never blood.
   Parts (joined in name order inside one function):
     00-core      helpers, seeded random numbers, the save (autosave, backup copy, checksum, recovery)
     05-data      worlds, tiers, mission types, blasters, scopes, trails, skins, charms, HQ rooms, ranks
     07-achieve   the 200+ achievements, titles, daily and weekly challenges
     10-levels    the level generator: one seed per level, every level checked to be winnable and unique
     20-gfx       three.js: renderer, quality settings, the 12 worlds' scenery, sky, weather, light
     25-models    blaster models, robots, drones, holograms, balloons, switches, generators, bosses
     30-fx        debris, sparks, rings, trails (pooled)
     40-play      the shooting, projectiles, every mission type, bosses, slow motion, scoring
     45-modes     Endless, Time Trial, Boss Arena, Practice, Puzzle, Championship, Free Play
     50-audio     synthesized sound effects and music
     60-ui        menus: home, campaign map, modes, equipment showroom, HQ, shop, achievements, records, settings, results
     99-main      boot, the frame loop, test hooks */
const TAU = Math.PI * 2, PI = Math.PI;
const cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, sm = t => t * t * (3 - 2 * t);
const $ = id => document.getElementById(id);
const fmt = n => Math.round(n).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;   // only picks the default graphics quality
// touch controls or mouse controls: follows what the player actually uses, so a touchscreen laptop still plays with the mouse
let TOUCH = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
function setTouch(v) {
  if (TOUCH === v) return; TOUCH = v; document.body.classList.toggle('touch', v);
  const h = document.getElementById('hud'); if (h && h.style.display !== 'none') { h.classList.toggle('touch', v); const hi = document.getElementById('hHint'); if (hi) hi.innerHTML = hintText(); }
}
const hintText = () => TOUCH ? 'Drag to look · hold <b>FIRE</b> to zoom · let go to shoot' : 'Move the mouse to look · hold the left button to zoom · let go to shoot · right-click cancels · wheel changes zoom · Esc pauses';
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') setTouch(false); else if (e.pointerType === 'touch' || e.pointerType === 'pen') setTouch(true); }, true);
const R = Math.random, rr = (a, b) => a + R() * (b - a);
// seeded random numbers (mulberry32) and a string/number hash, so a level's seed always builds the same level
function hash32(x) { let h = 2166136261 >>> 0; const s = String(x); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (x, y) => x + f() * (y - x); f.i = (x, y) => Math.floor(x + f() * (y - x + 1)); f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.chance = p => f() < p; f.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  return f;
}
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const weekKey = (d = new Date()) => { const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return 'w' + dayKey(t); };

/* ---------- the save ----------
   One JSON record under SAVE_KEY, plus a backup copy written every save that last loaded cleanly. Each copy carries a checksum;
   a copy that fails it (cut off mid-write, edited, corrupted) is skipped and the other used. Missing fields are filled from
   the defaults, so older saves keep working when new things are added. */
const SAVE_KEY = 'deadeye8000-save', SAVE_BAK = 'deadeye8000-save-bak', SAVE_VER = 1;
function defSave() {
  return {
    v: SAVE_VER, created: Date.now(), credits: 300, xp: 0, name: 'Agent',
    lvl: 1,                     // the next campaign level to play (highest unlocked)
    best: {},                   // level -> { s: stars, sc: best score, acc: best accuracy, t: best time, seed }
    owned: { bl: ['b0'], sc: ['sc0'], tr: ['tr0'], sk: ['sk0'], ch: ['ch0'], ar: [], av: ['av0'], bn: ['bn0'] },
    eq: { bl: 'b0', sc: 'sc0', tr: 'tr0', sk: 'sk0', ch: 'ch0', av: 'av0', bn: 'bn0', title: 't0' },
    mast: {},                   // blaster id -> hits landed with it (mastery)
    hq: { display: 0, trophy: 0, practice: 0, control: 0, cases: 0, decor: 0, wall: 0, upgrade: 0, light: 'cyan', furn: 'f0', ownLight: ['cyan'], ownFurn: ['f0'] },
    ach: {},                    // achievement id -> time claimed
    titles: ['t0'],
    trophies: [],               // championship numbers won (each 100 levels)
    bosses: [],                 // boss ids defeated (for the Boss Arena)
    coll: [],                   // hidden collectibles found: 'level:index'
    st: { shots: 0, hits: 0, kills: 0, drones: 0, robots: 0, holo: 0, balloons: 0, switches: 0, bossKills: 0, champs: 0, perfect: 0, levels: 0, stars: 0,
      credEarned: 0, credSpent: 0, playMs: 0, longShot: 0, bestStreak: 0, slowmo: 0, gens: 0, puzzles: 0, timed: 0, ammoLvls: 0, tourn: 0,
      endlessBest: 0, trialBest: 0, puzzleMode: 0, champMode: 0, freePlays: 0, practice: 0, arenaWins: 0, headshots: 0, ricochets: 0, pierces: 0, chain: 0, nightLvls: 0, weatherLvls: 0, dailies: 0, weeklies: 0, improves: 0, collects: 0 },
    mtype: {},                  // mission type -> levels cleared of it
    env: {},                    // world id -> levels cleared there
    daily: { key: '', list: [], prog: {}, done: {} }, weekly: { key: '', list: [], prog: {}, done: {} },
    set: { q: IS_TOUCH ? 'medium' : 'high', vol: .8, music: .5, sens: 1, slowmo: true, shake: true, intro: true, invert: false, aimAssist: true, fps: false },
    recs: { endless: [], trial: [], champ: [], puzzle: [] },   // local high-score tables (top 10 each)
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
  S = fillDefaults(defSave(), s || {});
  // sanity: numbers stay numbers and in range, so a damaged save can't break the game
  const num = (v, lo = 0, hi = Infinity) => { v = +v; return Number.isFinite(v) ? cl(v, lo, hi) : lo; }, D = defSave();
  S.credits = Math.floor(num(S.credits, 0, 1e12)); S.xp = num(S.xp, 0, 1e12); S.lvl = Math.floor(num(S.lvl, 1, LEVEL_MAX));
  for (const k of Object.keys(S.st)) S.st[k] = num(S.st[k], 0, 1e15);
  for (const k of Object.keys(S.mast)) S.mast[k] = num(S.mast[k], 0, 1e9);
  // owned lists: arrays of ids that always hold the free starter item, so the equipped slot can never be empty
  for (const k of Object.keys(D.owned)) { const l = Array.isArray(S.owned[k]) ? S.owned[k].filter(x => typeof x === 'string') : []; for (const f of D.owned[k]) if (!l.includes(f)) l.unshift(f); S.owned[k] = [...new Set(l)]; }
  for (const k of ['bl', 'sc', 'tr', 'sk', 'ch', 'av', 'bn']) if (!S.owned[k].includes(S.eq[k])) S.eq[k] = S.owned[k][0];
  if (!Array.isArray(S.titles) || !S.titles.includes('t0')) S.titles = ['t0'].concat(Array.isArray(S.titles) ? S.titles : []);
  if (!S.titles.includes(S.eq.title)) S.eq.title = 't0';
  // headquarters room levels are 0..5 (the menus draw one pip per level)
  for (const k of Object.keys(D.hq)) if (typeof D.hq[k] === 'number') S.hq[k] = Math.floor(num(S.hq[k], 0, 5));
  for (const k of ['ownLight', 'ownFurn']) { S.hq[k] = S.hq[k].filter(x => typeof x === 'string'); if (!S.hq[k].includes(D.hq[k][0])) S.hq[k].unshift(D.hq[k][0]); }
  if (!S.hq.ownLight.includes(S.hq.light)) S.hq.light = 'cyan'; if (!S.hq.ownFurn.includes(S.hq.furn)) S.hq.furn = 'f0';
  // settings: a known quality and numbers in range
  if (!['low', 'medium', 'high', 'ultra'].includes(S.set.q)) S.set.q = D.set.q;
  S.set.vol = num(S.set.vol, 0, 1); S.set.music = num(S.set.music, 0, 1); S.set.sens = num(S.set.sens, .3, 2.5);
  for (const k of Object.keys(S.recs)) if (!Array.isArray(S.recs[k])) S.recs[k] = [];
  // older builds stored the Time Trial score in trialBest; it now counts targets (what its achievements say), so recover that from the records
  if (S.st.trialBest > 150) S.st.trialBest = S.recs.trial.reduce((m, r) => Math.max(m, parseInt(r && r.l, 10) || 0), 0);
  for (const k of Object.keys(S.best)) if (!S.best[k] || typeof S.best[k] !== 'object') delete S.best[k];
  for (const k of ['trophies', 'bosses', 'coll']) if (!Array.isArray(S[k])) S[k] = [];
  if (typeof S.name !== 'string' || !S.name.trim()) S.name = 'Agent'; else S.name = S.name.slice(0, 16);
  // challenge lists from a damaged or older save: roll fresh ones
  for (const kind of ['daily', 'weekly']) { const sl = S[kind]; if (!Array.isArray(sl.list) || sl.list.some(c => !c || typeof c.k !== 'string' || !(c.g > 0) || typeof c.n !== 'string')) S[kind] = D[kind]; }
  rollChallenges('daily'); rollChallenges('weekly');
}
let saveT = 0;
function save(now) {
  if (!S) return;
  try { const d = JSON.stringify(S), rec = JSON.stringify({ d, c: sum32(d), t: Date.now() }); const prev = localStorage.getItem(SAVE_KEY); if (prev && readCopy(SAVE_KEY)) localStorage.setItem(SAVE_BAK, prev); localStorage.setItem(SAVE_KEY, rec); } catch (e) { /* storage full or blocked: keep playing */ }
  saveT = 0;
}
const saveSoon = () => { saveT = Math.max(saveT, .01); };
function addCredits(n, why) { n = Math.max(0, Math.round(+n || 0)); S.credits += n; S.st.credEarned += n; saveSoon(); return n; }
function spend(n) { n = Math.round(+n); if (!Number.isFinite(n) || n < 0 || S.credits < n) return false; S.credits -= n; S.st.credSpent += n; saveSoon(); return true; }
const LEVEL_MAX = 8000;
