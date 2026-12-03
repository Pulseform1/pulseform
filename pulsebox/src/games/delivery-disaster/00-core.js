'use strict';
// Delivery Disaster: shared helpers. Every file is joined into one closure by tools/build-delivery-disaster.mjs.
const T = THREE;
const DD = window.DD = window.DD || {};
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => Math.round(n).toLocaleString('en-US');
const money = n => '$' + fmt(n);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash2 = (x, z) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const tmpV = V3(), tmpV2 = V3(), tmpV3 = V3(), tmpQ = new T.Quaternion(), tmpM = new T.Matrix4(), tmpE = new T.Euler(), tmpC = new T.Color();
const UP = V3(0, 1, 0);
const now = () => performance.now() / 1000;

// a tiny event bus
const bus = { h: {}, on(n, f) { (this.h[n] = this.h[n] || []).push(f); }, emit(n, a, b) { const l = this.h[n]; if (l) for (const f of l) f(a, b); } };

// Rapier: the compat build embeds its wasm, loaded once from jsdelivr as an ES module.
const RAPIER_URL = 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js';
let RAP = null;
async function loadRapier() {
  const m = await import(RAPIER_URL);
  const R = m.default || m;
  await R.init();
  RAP = R;
  return R;
}

const IS_TOUCH = (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;
const QS = new URLSearchParams(location.search);

// game-wide state that many files share
const G = {
  scene: null, camera: null, renderer: null, clock: 0, dt: 0, frame: 0,
  mode: 'menu', playing: false, paused: false, gravity: 1, run: null,
  player: null, vehicles: [], myVehicle: null, packages: [], jobs: [], event: null,
  quality: null, net: null, menuCam: true
};
