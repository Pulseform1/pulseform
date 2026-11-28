'use strict';
/* MYTHIC ARMIES - core helpers, save model and synthesised audio */

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeIn = t => t * t * t;
const easeInOut = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const fmt = n => Math.round(n).toLocaleString('en-US');
const IS_TOUCH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
/* reduced motion follows the system setting unless the player picks it in Settings */
let REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
function shuffle(r, arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function dayKey(d) { const t = d || new Date(); return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); }
function msToMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; }
const VTIMERS = [];
function wait(ms) { return new Promise(r => { if (SC.manual) VTIMERS.push({ ms, r }); else setTimeout(r, ms); }); }
function stepTimers(dt) { for (let i = VTIMERS.length - 1; i >= 0; i--) { const v = VTIMERS[i]; v.ms -= dt * 1000; if (v.ms <= 0) { VTIMERS.splice(i, 1); v.r(); } } }

/* ---------- save model ----------
   Built so a server can own it later: every card is an instance {uid, charId, variant, obtainedAt};
   coins, essence and unit upgrades are separate; unopened packs and boxes are items with their own ids. */
const SAVE_KEY = 'mythic-armies-save', SAVE_VERSION = 3;
let S = null;
function newSave() {
  return {
    v: SAVE_VERSION, created: Date.now(), device: Math.random().toString(36).slice(2, 8), seq: 1, cseq: 0, rev: 0, savedAt: 0,
    coins: 150, xp: 0, level: 1,
    cards: [], items: [], pity: 0,
    seen: {}, fresh: {}, wish: {},
    display: [null, null, null], jar: { v: 0, t: 0 },
    up: Object.fromEntries(UPGRADES.map(u => [u.id, 0])), staff: { clerkT: 0 },
    customers: [], nextCustomer: 0, auctions: [], grading: [],
    market: { t: 0, idx: {}, hist: {}, day: 0, hot: [], cold: [], next: {} },
    quests: { day: 0, list: [] }, weekly: { week: 0, list: [] }, ach: {}, albumRw: {},
    daily: { day: 0, streak: 0 }, limited: { day: 0, n: 0 },
    mastered: {}, badges: {}, fest: null, trades: null,
    exp: null, show: null, pass: null, rep: null, bounty: null, cos: null,
    stats: { packs: 0, sold: 0, earned: 0, spent: 0, upSpent: 0, clerk: 0, customers: 0, auctions: 0, graded: 0, gem10: 0, trades: 0, stars: 0, star5: 0, expeditions: 0, bounties: 0, reopens: 0, pulls: RAR.map(() => 0), best: null, bestAuction: 0, started: Date.now() },
    guide: 0, settings: { sfx: true, music: true }
  };
}
/* version 1 saves belonged to the combat prototype; they are replaced by a fresh v2 save */
function migrate(d) {
  if (!d || typeof d !== 'object' || d.v !== SAVE_VERSION) return null;
  const base = newSave();
  for (const k of Object.keys(base)) if (d[k] === undefined) d[k] = base[k];
  for (const k of Object.keys(base.stats)) if (d.stats[k] === undefined) d.stats[k] = base.stats[k];
  for (const k of Object.keys(base.up)) if (d.up[k] === undefined) d.up[k] = 0;
  /* the Primeval tier is rarity 7, after the Cataclysm's 6, so older pull counts keep their meaning */
  while (d.stats.pulls.length < base.stats.pulls.length) d.stats.pulls.push(0);
  return d;
}
let saveTimer = 0;
let NO_SAVE = false;
function save() { if (!saveTimer) saveTimer = setTimeout(saveNow, 400); }
/* ---------- save transfer ----------
   Each page address keeps its own browser storage, so progress can travel as a code: the save as JSON, deflated where
   the browser can, in base64, with a checksum. A code is checked (shape, checksum, version) and migrated before it
   replaces anything. */
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
async function exportSave() {
  saveNow();
  const json = JSON.stringify(S);
  let body = '', z = 0;
  if (window.CompressionStream) { try { body = b64(new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); z = 1; } catch (e) { body = ''; } }
  if (!body) body = b64(new TextEncoder().encode(json));
  return `MA1.${z}.${hashStr(json).toString(36)}.${body}`;
}
async function decodeSave(code) {
  const m = /^MA1\.([01])\.([0-9a-z]+)\.([A-Za-z0-9+/=]+)$/.exec(String(code || '').replace(/\s+/g, ''));
  if (!m) throw new Error('That does not look like a save code.');
  let json = '';
  try {
    const bytes = unb64(m[3]);
    if (m[1] === '1') { if (!window.DecompressionStream) throw new Error('old'); json = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
    else json = new TextDecoder().decode(bytes);
  } catch (e) { throw new Error('The code is damaged. Copy it again from the other page.'); }
  if (hashStr(json).toString(36) !== m[2]) throw new Error('The code is damaged or was changed. Copy it again from the other page.');
  let d = null; try { d = JSON.parse(json); } catch (e) { d = null; }
  if (!d || typeof d !== 'object' || !Array.isArray(d.cards)) throw new Error('The code does not hold a save.');
  if (d.v !== SAVE_VERSION) throw new Error('This save comes from a different version of the game.');
  const md = migrate(d);
  if (!md) throw new Error('This save could not be read.');
  return md;
}
function importSave(d) { normalizeSave(d); S = d; NO_SAVE = false; SV.fail = null; SV.readOnly = false; saveNow(); }
/* ids for items, auctions, trips and so on: short and unique within the save; cards have their own sequence (newCardUid) */
function newUid(prefix) { return (prefix || 'x') + '_' + (S.seq++).toString(36); }
function newCardUid() { S.cseq = (S.cseq || 0) + 1; return 'c' + S.cseq.toString(36); }

/* ---------- audio (all synthesised with Web Audio) ---------- */
const AU = { ctx: null, sfx: null, music: null, noiseBuf: null, musicTimer: 0, step: 0, nextT: 0, mood: 'hub' };
function auInit() {
  if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { AU.ctx = new C(); } catch (e) { return; }
  const c = AU.ctx;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  comp.connect(c.destination);
  AU.sfx = c.createGain(); AU.sfx.connect(comp);
  AU.music = c.createGain(); AU.music.connect(comp);
  applyVolumes();
  const len = c.sampleRate * 1.5, buf = c.createBuffer(1, len, c.sampleRate), ch = buf.getChannelData(0);
  for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  AU.noiseBuf = buf;
  startMusic();
}
window.addEventListener('pointerdown', auInit, true);
window.addEventListener('keydown', auInit, true);
function auOk() { return AU.ctx && AU.ctx.state === 'running'; }
function vol(k) { const v = S.settings.vol || {}; return v[k] == null ? 1 : v[k]; }
function applyVolumes() { if (AU.sfx) AU.sfx.gain.value = S.settings.sfx ? 0.55 * vol('master') * vol('sfx') : 0; if (AU.music) AU.music.gain.value = S.settings.music ? 0.16 * vol('master') * vol('music') : 0; }
function setSfx(on) { S.settings.sfx = on; applyVolumes(); save(); }
function setMusic(on) { S.settings.music = on; applyVolumes(); save(); }
function tone(f, dur, o) {
  if (!auOk() || !S.settings.sfx) return;
  o = o || {};
  const c = AU.ctx, t = c.currentTime + (o.at || 0);
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  if (o.detune) osc.detune.value = o.detune;
  const v = o.vol == null ? 0.3 : o.vol, a = o.attack || 0.005;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.dest || AU.sfx);
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noise(dur, o) {
  if (!auOk() || !S.settings.sfx) return;
  o = o || {};
  const c = AU.ctx, t = c.currentTime + (o.at || 0);
  const src = c.createBufferSource(); src.buffer = AU.noiseBuf;
  src.playbackRate.value = o.rate || 1;
  const f = c.createBiquadFilter(); f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
  f.frequency.setValueAtTime(o.freq || 2000, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const g = c.createGain(), v = o.vol == null ? 0.3 : o.vol;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(AU.sfx);
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
const SFX = {
  click() { tone(660, 0.07, { type: 'triangle', vol: 0.18 }); tone(990, 0.05, { type: 'sine', vol: 0.08, at: 0.02 }); },
  soft() { tone(520, 0.06, { type: 'sine', vol: 0.12 }); },
  back() { tone(500, 0.08, { type: 'triangle', vol: 0.15, to: 380 }); },
  error() { tone(180, 0.18, { type: 'square', vol: 0.08 }); tone(150, 0.2, { type: 'square', vol: 0.06, at: 0.08 }); },
  coin() { tone(1320, 0.09, { type: 'square', vol: 0.07 }); tone(1760, 0.18, { type: 'square', vol: 0.07, at: 0.07 }); },
  buy() { [0, 4, 7, 12].forEach((n, i) => tone(NOTE(72 + n), 0.25, { type: 'triangle', vol: 0.16, at: i * 0.06 })); noise(0.25, { freq: 6000, vol: 0.05, at: 0.1 }); },
  tearBit(k) { noise(0.05 + Math.random() * 0.04, { freq: 2500 + Math.random() * 3000, q: 2.5, vol: 0.10 + k * 0.18, filter: 'bandpass' }); },
  rip() {
    noise(0.35, { freq: 5000, to: 1200, q: 1.2, vol: 0.45 });
    for (let i = 0; i < 9; i++) noise(0.04, { freq: 2000 + Math.random() * 5000, q: 4, vol: 0.2, at: i * 0.025 });
    tone(140, 0.25, { type: 'sine', vol: 0.25, to: 60 });
  },
  slide() { noise(0.4, { freq: 900, to: 2600, q: 0.8, vol: 0.12, filter: 'bandpass', attack: 0.1 }); },
  whoosh() { noise(0.35, { freq: 400, to: 3000, q: 0.7, vol: 0.18, attack: 0.08 }); },
  flip(r) {
    noise(0.12, { freq: 3000, to: 1500, q: 1, vol: 0.18 });
    tone(NOTE(64 + r * 2), 0.18, { type: 'triangle', vol: 0.14, at: 0.04 });
  },
  shimmer(r) {
    const base = [72, 74, 76, 79, 81, 84][Math.min(5, r)];
    for (let i = 0; i < 4 + r * 2; i++) tone(NOTE(base + [0, 4, 7, 11, 12, 16, 19, 24][i % 8]), 0.5, { type: 'sine', vol: 0.06, at: i * 0.05 });
  },
  reveal(r) {
    const chords = [[60, 64, 67], [62, 66, 69], [64, 67, 71, 76], [62, 65, 69, 74, 77], [60, 64, 67, 72, 76, 79], [58, 62, 65, 70, 74, 77, 82]];
    const ch = chords[r];
    ch.forEach((n, i) => tone(NOTE(n + 12), 1.2 + r * 0.3, { type: r >= 3 ? 'sawtooth' : 'triangle', vol: (r >= 3 ? 0.04 : 0.09), at: i * (r >= 4 ? 0.07 : 0.03), attack: 0.02 }));
    ch.forEach((n, i) => tone(NOTE(n + 24), 0.9, { type: 'sine', vol: 0.07, at: 0.05 + i * 0.05 }));
    if (r >= 2) noise(0.8, { freq: 7000, q: 0.6, vol: 0.06 + r * 0.02, filter: 'highpass' });
    if (r >= 3) tone(NOTE(36), 1.4, { type: 'sine', vol: 0.4, to: NOTE(30) });
  },
  riser(dur) {
    tone(110, dur, { type: 'sawtooth', vol: 0.06, to: 880, attack: dur * 0.8 });
    noise(dur, { freq: 300, to: 8000, q: 1.5, vol: 0.12, attack: dur * 0.9 });
  },
  boom() { tone(80, 1.2, { type: 'sine', vol: 0.6, to: 30 }); noise(0.9, { freq: 600, to: 80, q: 0.5, vol: 0.4, filter: 'lowpass' }); },
  hit() { noise(0.08, { freq: 1200, q: 1.5, vol: 0.15 }); tone(160, 0.08, { type: 'square', vol: 0.06, to: 90 }); },
  slash() { noise(0.12, { freq: 3500, to: 1200, q: 2, vol: 0.14 }); },
  shoot() { tone(900, 0.12, { type: 'triangle', vol: 0.06, to: 400 }); },
  magic() { tone(500, 0.3, { type: 'sine', vol: 0.08, to: 1200 }); tone(750, 0.3, { type: 'sine', vol: 0.05, to: 1800, at: 0.05 }); },
  heal() { [0, 4, 7].forEach((n, i) => tone(NOTE(79 + n), 0.3, { type: 'sine', vol: 0.06, at: i * 0.05 })); },
  shield() { tone(300, 0.35, { type: 'triangle', vol: 0.08, to: 600 }); },
  aoe() { noise(0.4, { freq: 800, to: 200, q: 0.8, vol: 0.2, filter: 'lowpass' }); tone(120, 0.3, { type: 'sine', vol: 0.2, to: 50 }); },
  death() { tone(300, 0.4, { type: 'triangle', vol: 0.08, to: 80 }); },
  /* a short brass fanfare: one chord for a small prize, a rising run for a big one, a full flourish for the jackpot */
  fanfare(t) { const ch = t >= 3 ? [[60, 64, 67], [62, 65, 69], [64, 67, 71], [67, 72, 76, 79]] : t === 2 ? [[60, 64, 67], [65, 69, 72], [67, 72, 76]] : [[64, 67, 72], [67, 72, 76]]; ch.forEach((c, i) => { const end = i === ch.length - 1; c.forEach(n => tone(NOTE(n), end ? 0.9 : 0.2, { type: 'sawtooth', vol: 0.03, at: i * 0.16 })); if (end) c.forEach(n => tone(NOTE(n + 12), 1.0, { type: 'triangle', vol: 0.045, at: i * 0.16 })); }); },
  win() { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), 0.6, { type: 'triangle', vol: 0.12, at: i * 0.08 })); },
  lose() { [67, 63, 60, 55].forEach((n, i) => tone(NOTE(n), 0.6, { type: 'triangle', vol: 0.1, at: i * 0.15 })); },
  levelUp() { [72, 76, 79, 84].forEach((n, i) => tone(NOTE(n), 0.25, { type: 'square', vol: 0.05, at: i * 0.06 })); },
  lid() { noise(0.25, { freq: 400, q: 1, vol: 0.25 }); tone(200, 0.2, { type: 'sine', vol: 0.15, to: 120 }); },
  crinkle(k) { for (let i = 0; i < 2 + Math.round(k * 3); i++) noise(0.025 + Math.random() * 0.03, { freq: 2600 + Math.random() * 4000 + k * 2000, q: 3, vol: 0.05 + k * 0.15, at: i * 0.018 }); },
  rumble(dur, v) { v = v || 0.35; tone(46, dur, { type: 'sine', vol: v, attack: 0.08 }); tone(61, dur, { type: 'triangle', vol: v * 0.35, attack: 0.1 }); noise(dur, { freq: 150, q: 0.7, vol: v * 0.6, filter: 'lowpass', attack: 0.1 }); },
  choir() {
    [48, 55, 60, 64, 67, 72, 76, 79].forEach((n, i) => { tone(NOTE(n), 3.4, { type: 'sawtooth', vol: 0.03, attack: 0.35, at: i * 0.025, detune: -9 }); tone(NOTE(n), 3.4, { type: 'triangle', vol: 0.05, attack: 0.3, at: i * 0.025, detune: 9 }); });
    [84, 88, 91, 96].forEach((n, i) => tone(NOTE(n), 1.6, { type: 'sine', vol: 0.05, at: 0.4 + i * 0.09 }));
    noise(2.6, { freq: 5200, q: 0.5, vol: 0.07, filter: 'highpass', attack: 0.4 });
    tone(NOTE(36), 2.8, { type: 'sine', vol: 0.45, attack: 0.05 });
  },
  pop() { tone(700, 0.14, { type: 'sine', vol: 0.25, to: 1700 }); noise(0.2, { freq: 2600, to: 700, q: 0.8, vol: 0.3 }); tone(NOTE(84), 0.45, { type: 'triangle', vol: 0.08, at: 0.05 }); },
  chime(r) { const base = 70 + r * 3; [0, 4, 7, 12, 16, 19].slice(0, 2 + Math.min(4, r)).forEach((n, i) => tone(NOTE(base + n), 0.6 + r * 0.12, { type: 'sine', vol: 0.07, at: i * Math.max(0.035, 0.07 - r * 0.007) })); },
  thud(big) { tone(big ? 52 : 68, 0.55, { type: 'sine', vol: big ? 0.6 : 0.42, to: 30 }); noise(0.32, { freq: 320, to: 80, q: 0.6, vol: big ? 0.38 : 0.26, filter: 'lowpass' }); },
  twang() { tone(196, 0.5, { type: 'sawtooth', vol: 0.12, to: 92 }); tone(392, 0.35, { type: 'triangle', vol: 0.1, to: 180 }); noise(0.08, { freq: 3200, q: 2, vol: 0.25 }); tone(1200, 0.06, { type: 'square', vol: 0.05, to: 500 }); },
  thwip(i) { noise(0.09, { freq: 5200 - (i || 0) * 300, to: 1400, q: 1.2, vol: 0.12, attack: 0.005 }); tone(NOTE(84 + (i || 0) * 2), 0.05, { type: 'sine', vol: 0.04 }); },
  arp(i) { const sc = [0, 4, 7, 12, 16, 19, 24, 28]; tone(NOTE(67 + sc[Math.min(sc.length - 1, i)]), 0.32, { type: 'triangle', vol: 0.13 }); tone(NOTE(79 + sc[Math.min(sc.length - 1, i)]), 0.2, { type: 'sine', vol: 0.05, at: 0.02 }); },
  thump() { tone(58, 0.28, { type: 'sine', vol: 0.5, to: 34 }); noise(0.12, { freq: 240, to: 90, q: 0.7, vol: 0.18, filter: 'lowpass' }); },
  thunk() { tone(110, 0.16, { type: 'square', vol: 0.09, to: 60 }); noise(0.18, { freq: 900, to: 200, q: 0.8, vol: 0.2, filter: 'lowpass' }); },
  cash(n) { for (let i = 0; i < Math.min(8, n || 4); i++) tone(NOTE(84 + (i % 3) * 3), 0.08, { type: 'square', vol: 0.05, at: i * 0.055 }); },
  puff() { noise(0.45, { freq: 1300, to: 280, q: 0.5, vol: 0.14, attack: 0.03, filter: 'lowpass' }); },
  tick(i) { tone(NOTE(74 + i * 1.6), 0.09, { type: 'triangle', vol: 0.12 }); tone(NOTE(86 + i * 1.6), 0.06, { type: 'sine', vol: 0.05, at: 0.012 }); },
};

/* light procedural music: soft pad + plucked arpeggio, two moods */
const MUSIC = {
  hub: { bpm: 84, prog: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], arp: [0, 1, 2, 1, 2, 0, 1, 2] },
  battle: { bpm: 118, prog: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]], arp: [0, 2, 1, 2, 0, 2, 1, 0] }
};
function startMusic() {
  if (AU.musicTimer || !AU.ctx) return;
  AU.nextT = AU.ctx.currentTime + 0.2;
  AU.musicTimer = setInterval(musicTick, 120);
}
function setMood(m) { AU.mood = m; }
function musicTick() {
  const c = AU.ctx;
  if (!c || c.state !== 'running') return;
  const M = MUSIC[AU.mood] || MUSIC.hub, beat = 60 / M.bpm / 2;
  while (AU.nextT < c.currentTime + 0.4) {
    const t = AU.nextT, step = AU.step, bar = Math.floor(step / 8) % M.prog.length, ch = M.prog[bar];
    if (S.settings.music) {
      if (step % 8 === 0) for (const n of ch) mTone(NOTE(n), beat * 8.5, 0.05, 'triangle', t, 0.6);
      if (step % 8 === 0) mTone(NOTE(ch[0] - 12), beat * 8, 0.09, 'sine', t, 0.1);
      const n = ch[M.arp[step % 8]] + 12 + (step % 16 >= 8 ? 12 : 0);
      if ((step * 7) % 5 !== 3) mTone(NOTE(n), beat * 1.8, 0.035, 'sine', t, 0.005);
    }
    AU.step++; AU.nextT += beat;
  }
}
function mTone(f, dur, vol, type, t, attack) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.music); o.start(t); o.stop(t + dur + 0.05);
}
function vibrate(ms) { try { if (navigator.vibrate && IS_TOUCH) navigator.vibrate(ms); } catch (e) {} }
