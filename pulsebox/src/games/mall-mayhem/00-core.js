'use strict';
// MALL MAYHEM: a 2.5D isometric party game drawn with Canvas 2D. Every file shares this one closure (see the build tool).
// World units: 1 = one floor tile (about a metre). x runs east-south, y runs west-south on screen, z is height.
const VERSION = 1;
const GAME_ID = 'mall-mayhem';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
const ang = a => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const TAU = Math.PI * 2;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('en-US');
const now = () => performance.now() / 1000;

// seeded random numbers (mulberry32): levels and the Daily Challenge are built from seeds so every player builds the same thing
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => (f() * n) | 0;
  f.range = (a, b) => a + f() * (b - a);
  f.pick = arr => arr[(f() * arr.length) | 0];
  f.chance = p => f() < p;
  f.shuffle = arr => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = (f() * (i + 1)) | 0; [r[i], r[j]] = [r[j], r[i]]; } return r; };
  return f;
}
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const R = rng((Math.random() * 4294967296) >>> 0);
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const weekKey = (d = new Date()) => { const t = new Date(d); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return dayKey(t); };

// colours: bright, warm and never the forbidden red
const PAL = {
  ink: '#1e1740', ink2: '#3b2f7a', paper: '#fff8ec', cream: '#fff1d6',
  pink: '#ff5fa2', orange: '#ff9a2e', yellow: '#ffd23f', mint: '#3fe0b0', teal: '#22b8c8', blue: '#3d8bff', purple: '#8a5cff', red: '#f0533a', green: '#5ccf4f', lime: '#b6ef3a'
};
const PLAYER_COLS = ['#ff5fa2', '#3d8bff', '#ffb020', '#3fd18c', '#a46cff', '#ff7a3d', '#22c3d8', '#e8e84a'];
const TEAM_COLS = ['#ff6a3d', '#3d8bff'];
const TEAM_NAMES = ['Team Sale', 'Team Bargain'];

// a tiny event bus
const bus = { h: {}, on(k, f) { (this.h[k] = this.h[k] || []).push(f); }, emit(k, ...a) { (this.h[k] || []).forEach(f => { try { f(...a); } catch (e) { console.error(e); } }); } };

// the one game state object
const G = {
  t: 0, dt: 0, frame: 0, paused: false,
  screen: 'boot',
  mode: null, match: null,
  level: null, players: [], me: null, ents: [], s: {}, mg: null,
  host: true, online: false,
  cam: { x: 0, y: 0, z: 0, zoom: 1, shake: 0, tx: 0, ty: 0 },
  events: [], quality: 'high', touch: false
};
