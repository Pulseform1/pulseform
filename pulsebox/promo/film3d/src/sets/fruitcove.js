// FRUIT COVE: the world of "Last Swipe". A sunny tropical cove built for the Fruit Frenzy film in the same clean toon style
// as Sunset Loop and Timber Fair (to be cel-shaded with celshade.js): pale sand, a turquoise lagoon with a foam line and
// little green islands, leaning palms, striped fruit stalls with crates of fruit, bunting, and in the middle a plank stage
// with the game's board standing on it: the wooden board from fruit-frenzy.js board(), drawn with the game's own code
// (Oak, the free one; Midnight, unlocked by the Frenzy Master trophy), in a chunky frame under a FRUIT FRENZY sign. Fruit
// pops up out of a trough in the stage at the foot of the board and flies in a plane just in front of it.
// The game's things in 3D: the nine fruits (melon, orange, apple, lemon, kiwi, strawberry, peach, plum, coconut), each with
// two halves whose cut faces are painted like the game's face() sprites, golden ones, the three power-up bananas (blue
// freeze, red frenzy, gold double points) with their glow, the bomb (red X, fuse, spark, red pulse), juice stains on the
// board, the blade trail (Steel and Rainbow), and particles. A wooden scoreboard stands to the left of the stage.
// Game (x, y) (1280 x 720, y down) maps to world (x, y, z) = ((x - 640) * PX, Y0 + (720 - y) * PX, ZF). Ground is y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";
import { paintedSky } from "./celshade.js";

const TAU = Math.PI * 2;
export const PX = 0.0075, Y0 = 1.25, ZF = 0.62, DECK = 0.8;   // metres per game pixel, the board's bottom edge, the fruit plane, the stage top
export const gw = (x, y, z = ZF) => V((x - 640) * PX, Y0 + (720 - y) * PX, z);
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }

// the game's fruit table (fruit-frenzy.js FR): radius in game pixels and juice colour; the bananas' colours (BAN)
export const FRUIT = { melon: { r: 62, j: "#ff2a48" }, orange: { r: 50, j: "#ff9a1a" }, apple: { r: 48, j: "#ffe9a8" }, lemon: { r: 43, j: "#fff06a" }, kiwi: { r: 43, j: "#9be05a" },
  straw: { r: 42, j: "#ff2a4a" }, peach: { r: 48, j: "#ffb060" }, plum: { r: 42, j: "#c03ae0" }, coco: { r: 52, j: "#f4f1e6" },
  freeze: { r: 50, j: "#9fe8ff" }, frenzy: { r: 50, j: "#ffb070" }, double: { r: 50, j: "#fff09a" }, bomb: { r: 40, j: "#444444" } };
export const BAN = { freeze: ["#7fe0ff", "FREEZE!", ["#e0f8ff", "#5ac8ff", "#1a6aa8"]], frenzy: ["#ff6a2a", "FRENZY!", ["#ffe0a0", "#ff6a2a", "#a8200a"]], double: ["#ffd23a", "DOUBLE POINTS!", ["#fff8c0", "#ffd21e", "#b07a00"]] };
export const FRUITS = ["melon", "orange", "apple", "lemon", "kiwi", "straw", "peach", "plum", "coco"];

// ------------------------------------------------------------------ the board: fruit-frenzy.js board(i), the game's code
const W0 = 1280, H0 = 720;
function gameBoard(i) {
  const BW2 = W0 + 480, BH2 = H0 + 240, c = canvas(BW2, BH2), g = c.getContext("2d"); let seed = 17 + i * 5; const sr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rad = (x, y, r, st, x0 = x, y0 = y, r0 = 0) => { const gd = g.createRadialGradient(x0, y0, r0, x, y, r); st.forEach((cc, k) => gd.addColorStop(k / (st.length - 1), cc)); return gd; };
  const th = [[26, 52, 34], [8, 55, 26], [62, 45, 52], [215, 22, 22]][i];
  g.fillStyle = `hsl(${th[0]},${th[1]}%,${th[2]}%)`; g.fillRect(0, 0, BW2, BH2);
  for (let y = 0; y < BH2; y += 120) {
    const l = th[2] + (sr() - 0.5) * 8, gd = g.createLinearGradient(0, y, 0, y + 120); gd.addColorStop(0, `hsl(${th[0]},${th[1]}%,${l + 4}%)`); gd.addColorStop(1, `hsl(${th[0]},${th[1]}%,${l - 5}%)`);
    g.fillStyle = gd; g.fillRect(0, y, BW2, 120);
    for (let j = 0; j < 34; j++) { const yy = y + 4 + sr() * 112, f = 0.004 + sr() * 0.006, ph = sr() * 9, am = 1 + sr() * 4; g.strokeStyle = sr() < 0.6 ? `hsla(${th[0]},${th[1]}%,${l - 14}%,.35)` : `hsla(${th[0] + 8},${th[1]}%,${l + 14}%,.18)`; g.lineWidth = 0.8 + sr() * 1.6; g.beginPath(); for (let x = 0; x <= BW2; x += 24) g.lineTo(x, yy + Math.sin(x * f + ph) * am); g.stroke(); }
    for (let k = 0; k < 2; k++) if (sr() < 0.7) { const kx = sr() * BW2, ky = y + 30 + sr() * 60; for (let q = 5; q > 0; q--) { g.strokeStyle = `hsla(${th[0]},${th[1]}%,${l - 18 + q}%,.55)`; g.lineWidth = 1.3; g.beginPath(); g.ellipse(kx, ky, 4 + q * 5, 2 + q * 2.2, 0, 0, TAU); g.stroke(); } g.fillStyle = `hsl(${th[0]},${th[1]}%,${l - 20}%)`; g.beginPath(); g.ellipse(kx, ky, 4, 2.4, 0, 0, TAU); g.fill(); }
    g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(0, y, BW2, 4); g.fillStyle = "rgba(255,230,190,.12)"; g.fillRect(0, y + 4, BW2, 2);
    for (const nx of [160, BW2 - 160]) { g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.arc(nx + 1, y + 61, 6, 0, TAU); g.fill(); g.fillStyle = rad(nx, y + 60, 5, ["#d8d8d8", "#6a6a6a"], nx - 2, y + 58); g.beginPath(); g.arc(nx, y + 60, 5, 0, TAU); g.fill(); }
  }
  g.strokeStyle = "rgba(255,240,210,.12)"; g.lineWidth = 1.2; for (let j = 0; j < 40; j++) { const x = sr() * BW2, y = sr() * BH2, a = sr() * TAU, l = 30 + sr() * 120; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  // (the game's top light and dark corners, softened: the cove's sun does the lighting here)
  const lt = g.createRadialGradient(BW2 / 2, 140, 60, BW2 / 2, 300, 900); lt.addColorStop(0, i === 3 ? "rgba(140,180,255,.2)" : "rgba(255,220,160,.22)"); lt.addColorStop(0.5, "rgba(0,0,0,0)"); lt.addColorStop(1, "rgba(0,0,0,.25)"); g.fillStyle = lt; g.fillRect(0, 0, BW2, BH2);
  if (i === 3) for (const lx of [380, BW2 - 380]) { const lg = g.createRadialGradient(lx, 200, 10, lx, 200, 300); lg.addColorStop(0, "rgba(255,170,90,.35)"); lg.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = lg; g.fillRect(lx - 300, 0, 600, 520); }
  return c;
}
// the part of the board the 3D panel shows: game x -60..1340, y -60..720 (the canvas starts at game (-240, -120))
export const BX0 = -60, BX1 = 1340, BY0 = -60, BY1 = 720;

// the fruit keep their painted skins sharp: toon materials made here (celshade.js leaves toon materials alone, but still
// outlines them), with the clean look's soft ramp, instead of being converted (which reads textures at a coarse mip)
let RAMP = null;
const ramp = () => { if (RAMP) return RAMP; const N = 64, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.5 + 0.46 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  RAMP = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); RAMP.minFilter = RAMP.magFilter = THREE.LinearFilter; RAMP.generateMipmaps = false; RAMP.needsUpdate = true; return RAMP; };
export const toonM = (color, rough = 0.7, x = {}) => { const { metalness, roughness, ...y } = x; return new THREE.MeshToonMaterial({ color, gradientMap: ramp(), ...y }); };
// ------------------------------------------------------------------ fruit
function tex(draw, w = 256, h = 128) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t; }
let seedF = 1; const sr = () => (seedF = (seedF * 16807) % 2147483647) / 2147483647;
const speck = (g, w, h, n, cols, s1, s2) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(sr() * w, sr() * h, s1 + sr() * (s2 - s1), 0, TAU); g.fill(); } };
// skins (sphere UV: u round the equator, v pole to pole). The melon's poles are its ends, so its stripes run end to end.
const SKIN = {
  melon: () => tex((g, w, h) => { g.fillStyle = "#58b848"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.strokeStyle = "#1c6a26"; g.lineWidth = 11; g.beginPath(); for (let y = 0; y <= h; y += 3) { const x = (i + 0.5) * w / 9 + Math.sin(y * 0.22 + i * 2) * 4 + Math.sin(y * 0.7 + i) * 1.5; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }),
  orange: () => tex((g, w, h) => { g.fillStyle = "#ff9a14"; g.fillRect(0, 0, w, h); speck(g, w, h, 500, ["rgba(255,255,255,.16)", "rgba(150,60,0,.18)"], 0.6, 1.5); }),
  apple: () => tex((g, w, h) => { g.fillStyle = "#e8222c"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,220,120,.25)"; g.lineWidth = 2; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(i * w / 24, 0); g.quadraticCurveTo(i * w / 24 + 3, h / 2, i * w / 24, h); g.stroke(); } speck(g, w, h, 80, ["rgba(255,230,150,.4)"], 0.6, 1.2); }),
  lemon: () => tex((g, w, h) => { g.fillStyle = "#ffe31a"; g.fillRect(0, 0, w, h); speck(g, w, h, 500, ["rgba(255,255,255,.2)", "rgba(150,110,0,.16)"], 0.6, 1.4); }),
  kiwi: () => tex((g, w, h) => { g.fillStyle = "#86592a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { const x = sr() * w, y = sr() * h; g.strokeStyle = i % 3 ? "rgba(50,30,10,.4)" : "rgba(220,190,130,.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (sr() - 0.5) * 5, y + (sr() - 0.5) * 5); g.stroke(); } }),
  straw: () => tex((g, w, h) => { g.fillStyle = "#f0162e"; g.fillRect(0, 0, w, h); for (let y = 8, k = 0; y < h; y += 13, k++) for (let x = (k % 2) * 8; x < w; x += 16) { g.fillStyle = "rgba(120,0,10,.4)"; g.beginPath(); g.ellipse(x, y + 1, 2.6, 3.4, 0, 0, TAU); g.fill(); g.fillStyle = "#ffe27a"; g.beginPath(); g.ellipse(x, y, 1.5, 2.4, 0, 0, TAU); g.fill(); } }),
  peach: () => tex((g, w, h) => { const gd = g.createLinearGradient(0, 0, w, 0); gd.addColorStop(0, "#ffb070"); gd.addColorStop(0.35, "#ff8a5a"); gd.addColorStop(0.55, "#e8485e"); gd.addColorStop(0.75, "#ff9a64"); gd.addColorStop(1, "#ffb070"); g.fillStyle = gd; g.fillRect(0, 0, w, h); }),
  plum: () => tex((g, w, h) => { g.fillStyle = "#7a2aa8"; g.fillRect(0, 0, w, h); speck(g, w, h, 120, ["rgba(230,220,255,.14)"], 1, 3); }),
  coco: () => tex((g, w, h) => { g.fillStyle = "#6a4220"; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const x = sr() * w, y = sr() * h; g.strokeStyle = i % 3 ? "rgba(40,20,5,.45)" : "rgba(200,150,90,.35)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (sr() - 0.5) * 9, y + (sr() - 0.5) * 9); g.stroke(); } }),
};
// the cut faces: fruit-frenzy.js face(), painted on a disc
function faceTex(n) {
  seedF = 99 + n.length * 31; const S = 256, c = canvas(S, S), g = c.getContext("2d"), r = S / 2 - 2; g.translate(S / 2, S / 2);
  const rad = (x, y, rr, st) => { const gd = g.createRadialGradient(x, y, 0, x, y, rr); st.forEach((cc, k) => gd.addColorStop(k / (st.length - 1), cc)); return gd; };
  const ring = (rs, cols) => rs.forEach((k, i) => { g.fillStyle = cols[i]; g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.fill(); });
  const seedT = (x, y, a, l, w, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w, l * 0.6, 0); g.quadraticCurveTo(0, w, -l, 0); g.fill(); g.restore(); };
  const s = r / 50;
  if (n === "melon") { ring([1, 0.93, 0.84], ["#1d6a24", "#dff7c8", "#ff3c50"]); g.fillStyle = rad(0, 0, r * 0.84, ["#ff7080", "#ff3048", "#e3183a"]); g.beginPath(); g.arc(0, 0, r * 0.84, 0, TAU); g.fill();
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; seedT(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, a, 6 * s, 3.6 * s, "#1a0e08"); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4; seedT(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28, a, 5 * s, 3 * s, "#2a160a"); } }
  else if (n === "orange" || n === "lemon") { const o = n === "orange"; ring([1, 0.92, 0.86], o ? ["#ff9a12", "#fff2d0", "#ffcf66"] : ["#ffd81a", "#fffbe0", "#fff6a0"]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.fillStyle = rad(0, 0, r * 0.82, o ? ["#ffd88a", "#ffb43a", "#ff9a12"] : ["#fffbd0", "#fff07a", "#ffe23a"]); g.beginPath(); g.moveTo(Math.cos(a + 0.05) * r * 0.1, Math.sin(a + 0.05) * r * 0.1); g.arc(0, 0, r * 0.8, a + 0.06, a + TAU / 10 - 0.06); g.closePath(); g.fill(); }
    g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(0, 0, r * 0.09, 0, TAU); g.fill(); }
  else if (n === "apple") { ring([1, 0.95], ["#c8141e", "#fff1cc"]); g.fillStyle = rad(0, 0, r * 0.95, ["#fff8e0", "#fff1c8", "#ffe6a8"]); g.beginPath(); g.arc(0, 0, r * 0.95, 0, TAU); g.fill();
    g.fillStyle = "#f2dc9a"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.16 : r * 0.36; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; seedT(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, a, 5 * s, 3.4 * s, "#4a2a10"); } }
  else if (n === "kiwi") { ring([1, 0.94], ["#6b4a22", "#7cc43a"]); g.fillStyle = rad(0, 0, r * 0.94, ["#f2ffd8", "#c8ef8a", "#8fd14f", "#5ea82e"]); g.beginPath(); g.arc(0, 0, r * 0.94, 0, TAU); g.fill();
    g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); g.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); g.stroke(); }
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + sr() * 0.1, d = r * (0.32 + sr() * 0.1); seedT(Math.cos(a) * d, Math.sin(a) * d, a, 3 * s, 1.8 * s, "#140e06"); } g.fillStyle = "#fbfff0"; g.beginPath(); g.ellipse(0, 0, r * 0.2, r * 0.14, 0, 0, TAU); g.fill(); }
  else if (n === "straw") { ring([1, 0.93], ["#d8102a", "#ff6a7a"]); g.fillStyle = rad(0, 0, r * 0.93, ["#fff0f0", "#ffb0ba", "#ff5a6a"]); g.beginPath(); g.arc(0, 0, r * 0.93, 0, TAU); g.fill();
    g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 2 * s; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); g.stroke(); } }
  else if (n === "peach" || n === "plum") { const pe = n === "peach"; ring([1, 0.95], pe ? ["#e0485e", "#ffc45a"] : ["#4a0a6a", "#ffc94a"]); g.fillStyle = rad(0, 0, r * 0.95, pe ? ["#ff6a3a", "#ffb04a", "#ffcc66", "#ffbe55"] : ["#ff7a3a", "#ffc04a", "#ffd86a", "#f4b03a"]); g.beginPath(); g.arc(0, 0, r * 0.95, 0, TAU); g.fill();
    g.fillStyle = "#7a3a1a"; g.beginPath(); g.ellipse(0, 0, r * 0.32, r * 0.42, 0, 0, TAU); g.fill(); }
  else if (n === "coco") { ring([1, 0.88, 0.72], ["#4a2a10", "#fbf8f0", "#eaf4f8"]); g.fillStyle = rad(0, 0, r * 0.72, ["#ffffff", "#e2eef4", "#cfe0ea"]); g.beginPath(); g.arc(0, 0, r * 0.72, 0, TAU); g.fill(); }
  else if (BAN[n]) { ring([1, 0.9], [BAN[n][2][1], "#fff6d8"]); g.fillStyle = rad(0, 0, r * 0.9, ["#fffbe8", "#fff2c8"]); g.beginPath(); g.arc(0, 0, r * 0.9, 0, TAU); g.fill(); g.fillStyle = "rgba(120,80,30,.6)"; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.beginPath(); g.arc(Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.14, 2.2 * s, 0, TAU); g.fill(); } }
  return ctex(c);
}
// the shape of each fruit: the sphere's scale (x along the long axis) and little extras (stem, leaf, crown, eyes)
const SHAPE = { melon: [1.18, 1, 1], orange: [1, 1, 1], apple: [1.04, 0.95, 1.04], lemon: [1.25, 0.9, 0.9], kiwi: [1.15, 0.95, 0.95], straw: [1, 1, 1], peach: [1, 1, 1], plum: [1, 1, 1], coco: [1, 1, 1] };
const LEAF = toonM("#4caf3a", 0.6), STEM = toonM("#5a3415", 0.8);
function strawGeo() { const pts = []; for (let i = 0; i <= 16; i++) { const v = i / 16, y = -1.05 + v * 1.65, w = Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.62) * (v < 0.92 ? 1 : 1 - (v - 0.92) * 3) * 0.95; pts.push(new THREE.Vector2(Math.max(0.001, w), y)); } return new THREE.LatheGeometry(pts, 24); }
const MATS = {};
function fruitMat(n, gold) { const k = n + (gold ? "g" : ""); if (MATS[k]) return MATS[k];
  if (gold) return (MATS[k] = toonM("#ffc21a", 0.3, { metalness: 0.35, map: SKIN[n] ? SKIN[n]() : null, emissive: new THREE.Color("#ffb000"), emissiveIntensity: 0.25 }));
  return (MATS[k] = toonM(0xffffff, n === "plum" || n === "apple" ? 0.35 : 0.55, { map: SKIN[n]() })); }
// a gold-tinted texture (the game's gold sprite: the fruit recoloured #ffc000 with a pale sheen)
function goldSkin(n) { const t = SKIN[n](), c = t.image, g = c.getContext("2d"); g.globalCompositeOperation = "color"; g.fillStyle = "#ffc000"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "source-over"; g.fillStyle = "rgba(255,236,140,.25)"; g.fillRect(0, 0, c.width, c.height); t.needsUpdate = true; return t; }
// a whole fruit (radius 1, scaled by the film to the game radius): a group with userData { n, gold }
export function makeFruit(n, gold = false) {
  const g = new THREE.Group(), sc = SHAPE[n], m = gold ? toonM(0xffffff, 0.3, { metalness: 0.3, map: goldSkin(n), emissive: new THREE.Color("#ff9a00"), emissiveIntensity: 0.18 }) : fruitMat(n);
  const leafM = gold ? toonM("#e8b020", 0.4) : LEAF, stemM = gold ? toonM("#b07a00", 0.5) : STEM;
  if (n === "straw") { const b = mesh(strawGeo(), m); b.rotation.z = Math.PI; b.position.y = -0.2; g.add(b);
    for (let i = 0; i < 7; i++) { const lf = mesh(new THREE.SphereGeometry(0.32, 8, 6), leafM, 0, 0, 0); lf.scale.set(1, 0.18, 0.45); const a = i / 7 * TAU; lf.position.set(Math.cos(a) * 0.25, -0.8 + 0.6, Math.sin(a) * 0.25); lf.rotation.y = -a; lf.rotation.z = 0.25; g.add(lf); }
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.3, 6), stemM, 0, 0.0 + 0.55, 0)); }
  else { const b = mesh(new THREE.SphereGeometry(1, 28, 18), m); b.scale.set(...sc); if (n === "melon" || n === "lemon" || n === "kiwi") b.rotation.z = Math.PI / 2, b.scale.set(sc[1], sc[0], sc[2]); g.add(b);
    if (n === "lemon") for (const sd of [-1, 1]) { const tip = mesh(new THREE.SphereGeometry(0.22, 10, 8), m, sd * 1.2, 0, 0); tip.scale.set(1.2, 0.8, 0.8); g.add(tip); }
    if (n === "apple" || n === "peach") { g.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.45, 6), stemM, 0.04, 1.02, 0)); const lf = mesh(new THREE.SphereGeometry(0.4, 10, 8), leafM, 0.3, 1.08, 0); lf.scale.set(1, 0.16, 0.48); lf.rotation.z = -0.35; g.add(lf); }
    if (n === "plum") g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 6), stemM, 0.02, 1.05, 0));
    if (n === "orange") { const st = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 6), leafM, 0.04, 0.99, 0); g.add(st); }
    if (n === "coco") for (const [x, y] of [[-0.18, 0.72], [0.18, 0.72], [0, 0.55]]) { const e = mesh(new THREE.SphereGeometry(0.13, 10, 8), toonM("#2a1608", 0.9), x, y, 0.62); e.scale.set(1, 1.15, 0.5); g.add(e); } }
  g.userData = { n, gold, kind: "fruit" }; g.visible = false; return g;
}
// a half: the dome with the cut face on its flat side (local: the face lies in y = 0, the dome toward +y)
export function makeHalf(n, gold = false) {
  const g = new THREE.Group(), sc = SHAPE[n] || [1, 1, 1], ban = !!BAN[n];
  const m = ban ? toonM(BAN[n][2][1], 0.45) : gold ? toonM(0xffffff, 0.3, { metalness: 0.3, map: goldSkin(n), emissive: new THREE.Color("#ff9a00"), emissiveIntensity: 0.18 }) : fruitMat(n);
  const dome = mesh(new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, Math.PI / 2), m); g.add(dome);
  const ft = faceTex(n); if (gold) { const c = ft.image, x = c.getContext("2d"); x.globalCompositeOperation = "color"; x.fillStyle = "#ffc000"; x.fillRect(0, 0, c.width, c.height); ft.needsUpdate = true; }
  const face = mesh(new THREE.CircleGeometry(1, 32), toonM(0xffffff, 0.5, { map: ft, side: THREE.DoubleSide }), 0, 0.002, 0, false); face.rotation.x = Math.PI / 2; face.userData.noInk = true; g.add(face);
  if (ban) { dome.scale.set(1.15, 0.55, 0.55); face.scale.set(0.55, 0.55, 1); }
  else { dome.scale.set(sc[0], sc[1], sc[2]); face.scale.set(sc[0], sc[2], 1); }
  g.userData = { n, gold }; g.visible = false; return g;
}
// a power-up banana: a curved, tapered tube in the banana's three-tone colour, a stem and a tip, and a glow round it
function bananaGeo() {
  const curve = new THREE.QuadraticBezierCurve3(V(-1.1, 0.55, 0), V(0, -0.95, 0), V(1.1, 0.55, 0)), seg = 28, rs = 14;
  const geo = new THREE.TubeGeometry(curve, seg, 0.34, rs, false), P = geo.attributes.position;
  for (let i = 0; i <= seg; i++) { const u = i / seg, k = Math.max(0.18, Math.pow(Math.sin(u * Math.PI), 0.55)), c = curve.getPoint(u);
    for (let j = 0; j <= rs; j++) { const idx = i * (rs + 1) + j; P.setXYZ(idx, c.x + (P.getX(idx) - c.x) * k, c.y + (P.getY(idx) - c.y) * k, c.z + (P.getZ(idx) - c.z) * k); } }
  geo.computeVertexNormals(); return geo;
}
let BG = null;
export function makeBanana(bt) {
  BG = BG || bananaGeo(); const b = BAN[bt], g = new THREE.Group();
  g.add(mesh(BG, toonM(b[2][1], 0.4, { emissive: new THREE.Color(b[2][1]), emissiveIntensity: 0.12 })));
  const stem = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.34, 6), toonM("#4a2a10", 0.8), -1.14, 0.72, 0); stem.rotation.z = 0.7; g.add(stem);
  g.add(mesh(new THREE.SphereGeometry(0.08, 8, 6), toonM("#4a2a10", 0.8), 1.12, 0.57, 0));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), color: b[0], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.6 })); glow.scale.setScalar(4.6); glow.userData.noInk = true; g.add(glow);
  g.userData = { n: bt, kind: "ban", glow }; g.visible = false; return g;
}
// the bomb (drawBomb): a dark ball with a red ring and X, a steel cap, a fuse with a spark, and a pulsing red glow
export function makeBomb() {
  const g = new THREE.Group();
  const face = signTex((x, w, h) => { x.fillStyle = "#26262e"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(255,40,40,.9)"; const cx = w * 0.75, cy = h / 2, r = h * 0.2; x.lineWidth = h * 0.03; x.beginPath(); x.ellipse(cx, cy, r * 0.5 * 1.0, r, 0, 0, TAU); x.stroke();
    x.lineWidth = h * 0.06; x.lineCap = "round"; x.beginPath(); x.moveTo(cx - r * 0.25, cy - r * 0.5); x.lineTo(cx + r * 0.25, cy + r * 0.5); x.moveTo(cx + r * 0.25, cy - r * 0.5); x.lineTo(cx - r * 0.25, cy + r * 0.5); x.stroke(); }, 512, 256);
  const ball = mesh(new THREE.SphereGeometry(1, 28, 18), toonM(0xffffff, 0.35, { map: face })); g.add(ball);
  g.add(mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 12), toonM("#9a9aa8", 0.3, { metalness: 0.6 }), 0, 1.0, 0));
  const fuse = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 1.1, 0), V(0.35, 1.45, 0), V(0.12, 1.8, 0)), 10, 0.07, 6), toonM("#a07a4a", 0.8)); g.add(fuse);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,207,58"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); spark.position.set(0.12, 1.86, 0); spark.scale.setScalar(1.4); spark.userData.noInk = true; g.add(spark);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,42,42"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.45 })); glow.scale.setScalar(4.4); glow.userData.noInk = true; g.add(glow);
  g.userData = { n: "bomb", kind: "bomb", spark, glow, ball }; g.visible = false; return g;
}

// ------------------------------------------------------------------ the world
export function createFruitCove() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 900);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfeaff, 0xe8c890, 0.7), amb = new THREE.AmbientLight(0xfff4e6, 0.5); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xcfeef6, 80, 360);
  const AZ = 1.95, EL = 0.66, sunDir = V(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)).normalize();   // high afternoon sun from the front left
  scene.background = paintedSky("gold", { az: AZ, el: EL });
  const world = new THREE.Group(); scene.add(world);

  // ---- sand, the lagoon behind the stage, islands
  { const sand = mesh(new THREE.CircleGeometry(420, 64), std("#f4d9a0", 1), 0, 0, 0, false); sand.rotation.x = -Math.PI / 2; sand.userData.noInk = true; world.add(sand);
    // a softly darker damp band and little ripples of shading
    const P = [], C = [], A = new THREE.Color("#f4d9a0"), B = new THREE.Color("#efcf8e"), r = rng(5);
    for (let i = 0; i < 160; i++) { const x = (r() - 0.5) * 70, z = -4 + r() * 30, w = 1 + r() * 3, d = 0.4 + r() * 0.8, c = r() < 0.5 ? B : new THREE.Color("#f8e2b2");
      for (const [px, pz] of [[x - w, z], [x, z - d], [x + w, z], [x - w, z], [x + w, z], [x, z + d]]) { P.push(px, 0.004, pz); C.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const n = geo.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0);
    const rip = mesh(geo, std(0xffffff, 1, { vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0, 0, 0, false); rip.userData.noInk = true; world.add(rip);
    // the sea: shallow turquoise near the shore, deep blue far out (vertex colours by distance), a white foam line
    const sea = new THREE.PlaneGeometry(900, 420, 90, 42); sea.rotateX(-Math.PI / 2); sea.translate(0, 0.03, -14 - 210);
    const sp = sea.attributes.position, scol = []; const c0 = new THREE.Color("#5ff0e0"), c1 = new THREE.Color("#2ab8e0"), c2 = new THREE.Color("#1a6ec8");
    for (let k = 0; k < sp.count; k++) { const d = -14 - sp.getZ(k), t = clamp(d / 40), t2 = clamp((d - 40) / 140), c = c0.clone().lerp(c1, t).lerp(c2, t2); scol.push(c.r, c.g, c.b); }
    sea.setAttribute("color", new THREE.Float32BufferAttribute(scol, 3));
    const seaM = mesh(sea, std(0xffffff, 0.25, { vertexColors: true, metalness: 0.05 }), 0, 0, 0, false); seaM.userData.noInk = true; world.add(seaM);
    const foam = mesh(new THREE.PlaneGeometry(900, 0.6), std("#ffffff", 0.6), 0, 0.045, -14.1, false); foam.rotation.x = -Math.PI / 2; foam.userData.noInk = true; world.add(foam);
    const wet = mesh(new THREE.PlaneGeometry(900, 2.4), std("#e6c084", 1), 0, 0.02, -12.8, false); wet.rotation.x = -Math.PI / 2; wet.userData.noInk = true; world.add(wet);
    // surf streaks on the water
    const sl = []; for (let i = 0; i < 60; i++) { const x = (r() - 0.5) * 200, z = -18 - r() * 120, w = 1.5 + r() * 5, p = new THREE.PlaneGeometry(w, 0.12 + r() * 0.12); p.rotateX(-Math.PI / 2); p.translate(x, 0.05, z); sl.push(p); }
    const slm = mesh(mergeGeometries(sl), std("#e8fffc", 0.6, { transparent: true, opacity: 0.7 }), 0, 0, 0, false); slm.userData.noInk = true; world.add(slm);
    // islands: green humps with a sand rim and a few palms on top
    const hm = std("#4cb84a", 1), hm2 = std("#3aa048", 1), rimM = std("#f4d9a0", 1);
    for (const [x, z, w, h] of [[-48, -95, 30, 10], [-26, -120, 18, 6], [40, -110, 36, 13], [78, -150, 26, 8], [-90, -160, 40, 12], [10, -190, 50, 9]]) {
      const hill = mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), (x > 0 ? hm : hm2), x, -0.5, z, false); hill.scale.set(w, h, w * 0.55); hill.userData.noInk = true; world.add(hill);
      const rr = mesh(new THREE.CylinderGeometry(w * 1.08, w * 1.12, 0.6, 32), rimM, x, 0.0, z, false); rr.scale.z = 0.55; rr.userData.noInk = true; world.add(rr); } }

  // ---- palms: a curved trunk of rings, a crown of arched fronds, coconuts
  const trunkM = std("#a8743e", 0.85), ringM = std("#8a5a2e", 0.85), frondM = std("#2fa84a", 0.7, { side: THREE.DoubleSide }), frondM2 = std("#4cc455", 0.7, { side: THREE.DoubleSide }), cocoM = std("#6a4220", 0.8);
  const frondGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 10; i++) { const u = i / 10; s.lineTo(u * 3.2, Math.sin(u * Math.PI) * 0.42 + (i % 2 ? 0.12 : 0)); } for (let i = 10; i >= 0; i--) { const u = i / 10; s.lineTo(u * 3.2, -Math.sin(u * Math.PI) * 0.42 - (i % 2 ? 0.12 : 0)); }
    const g = new THREE.ShapeGeometry(s, 4); const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setZ(k, -0.18 * x * x + 0.2 * x); } g.rotateX(-Math.PI / 2); g.computeVertexNormals(); return g; })();
  const palm = (x, z, h, lean, rot, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(s); world.add(g);
    const N = 9; let top = V(0, 0, 0);
    for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, p0 = V(Math.pow(u0, 1.6) * lean, u0 * h, 0), p1 = V(Math.pow(u1, 1.6) * lean, u1 * h, 0), d = p1.clone().sub(p0), L = d.length();
      const seg = mesh(new THREE.CylinderGeometry(0.2 - u1 * 0.06, 0.24 - u0 * 0.06, L * 1.02, 10), i % 2 ? trunkM : ringM); seg.position.copy(p0.clone().add(p1).multiplyScalar(0.5)); seg.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(seg); top = p1; }
    for (let i = 0; i < 9; i++) { const f = mesh(frondGeo, i % 2 ? frondM : frondM2); f.position.copy(top); f.rotation.y = i / 9 * TAU + 0.3; f.rotation.z = 0.25 + (i % 3) * 0.12; f.userData.noInk = false; g.add(f); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mesh(new THREE.SphereGeometry(0.2, 10, 8), cocoM, top.x + Math.cos(a) * 0.22, top.y - 0.22, top.z + Math.sin(a) * 0.22)); }
    return g; };
  [[-8.6, -3.2, 8.5, 1.6, 0.2], [8.4, -3.4, 9.2, -1.8, -0.1], [-12.5, 1.5, 7.4, -1.4, 2.6], [13.2, 2.4, 7.8, 1.5, 3.4], [-16, -8, 9, 2.0, 0.6], [17, -7.5, 8.6, -2.2, -0.4],
   [-22, 4, 8, 1.2, 1.3], [23, 5, 9, -1.4, 2.0], [-5.5, -9.5, 10, -1.6, 0.0], [6.0, -10.5, 9.4, 1.8, 0.4], [-30, -4, 9, 1.6, 0.9], [31, -3, 8.5, -1.5, 2.4]].forEach(([x, z, h, l, r], i) => palm(x, z, h, l, r, 1));

  // ---- the stage: a plank deck, a striped skirt, steps; the trough the fruit flies out of
  const wood = std("#c88a4e", 0.75), wood2 = std("#b87a40", 0.75), dark = std("#5a3420", 0.8);
  { const st = new THREE.Group(); world.add(st);
    for (let i = 0; i < 18; i++) { const x = -7.65 + i * 0.9; st.add(bx(0.86, 0.1, 2.7, i % 2 ? wood : wood2, x, DECK - 0.05, 2.45)); st.add(bx(0.86, 0.1, 0.9, i % 2 ? wood : wood2, x, DECK - 0.05, -0.75)); }
    st.add(bx(16.2, DECK - 0.1, 4.6, std("#8a5430", 0.85), 0, (DECK - 0.1) / 2, 1.5));
    const skirt = signTex((g, w, h) => { for (let i = 0; i < 28; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff6a5a"; g.fillRect(i * w / 28, 0, w / 28 + 1, h); } g.fillStyle = "#2ec8c0"; g.fillRect(0, 0, w, h * 0.18); }, 1024, 64);
    const sk = mesh(new THREE.PlaneGeometry(16.2, DECK - 0.1), new THREE.MeshStandardMaterial({ map: skirt, roughness: 0.8 }), 0, (DECK - 0.1) / 2, 3.81, false); sk.userData.noInk = true; st.add(sk);
    for (let k = 0; k < 3; k++) st.add(bx(3.0, 0.24, 0.5, k % 2 ? wood : wood2, 0, 0.12 + k * 0.22 - 0.0, 3.85 + 0.5 * (2 - k) - 0.25 + 0.25).translateY(0));
    // the trough: a dark slot along the foot of the board, with a rim
    st.add(bx(10.8, 0.08, 0.95, std("#1a0f08", 0.9), 0, DECK - 0.12, ZF)); for (const sd of [-1, 1]) st.add(bx(10.9, 0.12, 0.1, dark, 0, DECK + 0.01, ZF + sd * 0.5)); }

  // ---- the board: the game's board in a chunky frame, posts, the FRUIT FRENZY sign above
  const BW = (BX1 - BX0) * PX, BH = (BY1 - BY0) * PX, bcx = ((BX0 + BX1) / 2 - 640) * PX, bcy = Y0 + (720 - (BY0 + BY1) / 2) * PX;
  const boards = [0, 3].map((i) => { const c = gameBoard(i), t = ctex(c); t.repeat.set((BX1 - BX0) / c.width, (BY1 - BY0) / c.height); t.offset.set((BX0 + 240) / c.width, 1 - (BY1 + 120) / c.height); return t; });
  const boardM = toonM(0xffffff, 0.75, { map: boards[0] });
  const panel = mesh(new THREE.PlaneGeometry(BW, BH), boardM, bcx, bcy, 0, false); panel.userData.noInk = true; panel.userData.noCel = true; world.add(panel);
  const frame = std("#4a2a16", 0.8), frameHi = std("#6a3e22", 0.8);
  { const t = 0.28; world.add(bx(BW + t * 2, t, 0.42, frame, bcx, bcy + BH / 2 + t / 2, -0.05)); world.add(bx(BW + t * 2, t, 0.42, frame, bcx, bcy - BH / 2 - t / 2, -0.05));
    for (const sd of [-1, 1]) world.add(bx(t, BH + t * 2, 0.42, frame, bcx + sd * (BW / 2 + t / 2), bcy, -0.05));
    world.add(bx(BW, BH, 0.2, frameHi, bcx, bcy, -0.2));
    for (const sd of [-1, 1]) world.add(bx(0.4, bcy + BH / 2 + 1.2, 0.4, frame, bcx + sd * (BW / 2 + 0.5), (bcy + BH / 2 + 1.2) / 2, -0.35));
    for (const sd of [-1, 1]) for (const y of [1.4, bcy, bcy + BH / 2 - 0.2]) world.add(bx(0.62, 0.1, 0.62, std("#c8a060", 0.5, { metalness: 0.4 }), bcx + sd * (BW / 2 + 0.5), y, -0.35)); }
  // the sign: the game's title in its own font and colours
  const signT = signTex((g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#3a2414"; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 60); g.fill(); g.strokeStyle = "#ffcf3a"; g.lineWidth = 12; g.stroke();
    g.font = `400 ${h * 0.5}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = h * 0.12; g.strokeStyle = "#281204"; g.strokeText("FRUIT FRENZY", w / 2, h * 0.56);
    const gr = g.createLinearGradient(0, h * 0.3, 0, h * 0.8); gr.addColorStop(0, "#ffe680"); gr.addColorStop(1, "#ffb31a"); g.fillStyle = gr; g.fillText("FRUIT FRENZY", w / 2, h * 0.56);
    g.fillStyle = "#ff5a5a"; for (const x of [0.06, 0.94]) { g.beginPath(); g.arc(w * x, h / 2, h * 0.1, 0, TAU); g.fill(); } }, 1536, 320);
  const sign = mesh(new THREE.PlaneGeometry(6.4, 1.33), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.6, transparent: true, alphaTest: 0.5 }), bcx, bcy + BH / 2 + 1.0, 0.02, false); sign.userData.noInk = true; world.add(sign);
  // bunting from the board's posts out to the palms, and fruit crates either side of the stage
  { const FC = ["#ff5a5a", "#ffcf3a", "#2ec8c0", "#ff8ad8", "#7dffb0", "#3a9ae8"], tris = [];
    const run = (a, b, n, sag) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * sag, z = a.z + (b.z - a.z) * u, dx = (b.x - a.x) / n * 0.36, dz = (b.z - a.z) / n * 0.36;
        const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([x - dx, y, z - dz, x + dx, y, z + dz, x, y - 0.42, z], 3)); const c = new THREE.Color(FC[i % FC.length]), cc = new Float32Array(9); for (let k = 0; k < 9; k += 3) cc.set([c.r, c.g, c.b], k); tri.setAttribute("color", new THREE.BufferAttribute(cc, 3)); tri.computeVertexNormals(); tris.push(tri); } };
    const tl = V(bcx - BW / 2 - 0.5, bcy + BH / 2 + 1.15, -0.35), trr = V(bcx + BW / 2 + 0.5, bcy + BH / 2 + 1.15, -0.35);
    run(tl, V(-12.0, 6.2, 1.5), 14, 0.9); run(trr, V(12.8, 6.4, 2.4), 14, 0.9); run(tl, V(-8.0, 7.6, -3.0), 8, 0.4); run(trr, V(7.6, 8.2, -3.2), 8, 0.4);
    const bm = mesh(mergeGeometries(tris), std(0xffffff, 0.7, { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false); bm.userData.noInk = true; world.add(bm); }

  // ---- fruit stalls: striped awnings on poles, a counter, crates heaped with fruit
  const fruitBall = (col) => std(col, 0.5);
  const heap = (g, x, y, z, w, d, cols, r0 = 0.13, n = 26, seed = 1) => { const r = rng(seed); for (let i = 0; i < n; i++) { const rr = r0 * (0.8 + r() * 0.4); g.add(mesh(new THREE.SphereGeometry(rr, 12, 9), fruitBall(cols[i % cols.length]), x + (r() - 0.5) * w, y + rr + r() * 0.12, z + (r() - 0.5) * d)); } };
  const crate = (g, x, z, cols, seed, rot = 0) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = rot; g.add(c); c.add(bx(0.9, 0.5, 0.6, std("#c89a5a", 0.8), 0, 0.25, 0)); for (const sd of [-1, 1]) c.add(bx(0.92, 0.06, 0.62, std("#a07038", 0.8), 0, 0.25 + sd * 0.15, 0)); heap(c, 0, 0.42, 0, 0.7, 0.4, cols, 0.12, 12, seed); };
  const stall = (x, z, rot, c1, c2, cols, seed) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g);
    for (const [px, pz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 0.9], [1.6, 0.9]]) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.6, 8), std("#f4f0e6", 0.6), px, 1.3, pz));
    const aw = signTex((gg, w, h) => { for (let i = 0; i < 12; i++) { gg.fillStyle = i % 2 ? c1 : c2; gg.fillRect(i * w / 12, 0, w / 12 + 1, h); } }, 512, 64);
    const roof = mesh(new THREE.BoxGeometry(3.6, 0.12, 2.3), new THREE.MeshStandardMaterial({ map: aw, roughness: 0.8 }), 0, 2.65, 0); roof.rotation.x = 0.12; g.add(roof);
    const val = signTex((gg, w, h) => { for (let i = 0; i < 12; i++) { gg.fillStyle = i % 2 ? c1 : c2; gg.beginPath(); gg.moveTo(i * w / 12, 0); gg.lineTo((i + 1) * w / 12, 0); gg.lineTo((i + 0.5) * w / 12, h); gg.closePath(); gg.fill(); } }, 512, 64);
    const v = mesh(new THREE.PlaneGeometry(3.6, 0.32), new THREE.MeshStandardMaterial({ map: val, roughness: 0.8, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), 0, 2.45, 1.2, false); v.userData.noInk = true; g.add(v);
    g.add(bx(3.2, 0.9, 1.0, std("#d8a066", 0.8), 0, 0.45, 0.4)); g.add(bx(3.3, 0.08, 1.1, std("#b8783e", 0.8), 0, 0.92, 0.4));
    heap(g, -0.9, 0.96, 0.4, 0.9, 0.6, cols.slice(0, 2), 0.13, 20, seed); heap(g, 0.2, 0.96, 0.4, 0.8, 0.6, cols.slice(2, 4), 0.11, 20, seed + 3); heap(g, 1.1, 0.96, 0.4, 0.6, 0.6, cols.slice(4), 0.16, 10, seed + 7);
    crate(g, -1.2, 1.5, ["#ff9a14", "#ffb31a"], seed + 11, 0.2); crate(g, 0.2, 1.6, ["#e8222c", "#ff4a4a"], seed + 13, -0.15); return g; };
  stall(-11.5, 6.5, 0.75, "#ff5a5a", "#ffffff", ["#ff9a14", "#ffb31a", "#e8222c", "#ff4a4a", "#58b848"], 41);
  stall(11.8, 6.8, -0.75, "#2ec8c0", "#ffffff", ["#ffe31a", "#fff06a", "#7a2aa8", "#9a4ac8", "#6a4220"], 51);
  stall(-15.5, 1.0, 1.15, "#ffcf3a", "#ff8a3a", ["#58b848", "#3a9a3a", "#ff9a14", "#ffe31a", "#e8222c"], 61);
  stall(16.0, 1.4, -1.15, "#3a9ae8", "#ffffff", ["#e8222c", "#ffb070", "#ffe31a", "#ff9a14", "#58b848"], 71);
  { const g = new THREE.Group(); world.add(g); crate(g, -11.6, 3.2, ["#58b848"], 81, 0.3); crate(g, -12.2, 4.1, ["#ffe31a"], 83, -0.2); crate(g, 7.2, 4.5, ["#7a2aa8", "#e8222c"], 85, -0.3); crate(g, 6.4, 5.1, ["#ff9a14"], 87, 0.1);
    const bar = std("#b87a40", 0.7); for (const [x, z] of [[-12.6, 2.2], [8.3, 4.2]]) { world.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 16), bar, x, 0.5, z)); } }
  // beach umbrellas and towels far out on the sand
  { const um = (x, z, c1, c2) => { const g = new THREE.Group(); g.position.set(x, 0, z); world.add(g); g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), std("#f4f0e6"), 0, 1.2, 0));
      const t = signTex((gg, w, h) => { for (let i = 0; i < 16; i++) { gg.fillStyle = i % 2 ? c1 : c2; gg.fillRect(i * w / 16, 0, w / 16 + 1, h); } }, 512, 32);
      g.add(mesh(new THREE.ConeGeometry(1.4, 0.6, 16, 1, true), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide }), 0, 2.4, 0)); };
    um(-19, 10, "#ff5a5a", "#ffffff"); um(20, 11, "#2ec8c0", "#ffffff"); um(-24, -2, "#ffcf3a", "#ff8a3a"); um(26, -1, "#ff8ad8", "#ffffff"); }

  // ---- the scoreboard: a wooden board on two posts, left of the stage, turned toward the crowd
  const boardTex = signTex(() => {}, 1024, 768);
  const board = new THREE.Group(); board.position.set(-8.8, 0, 2.6); board.rotation.y = 0.55; world.add(board);
  { for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.6, 10), std("#8a5430", 0.8), sd * 1.95, 2.8, -0.12));
    board.add(rbx(4.2, 3.25, 0.22, 0.06, frame, 0, 3.6, -0.12));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.925), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.position.set(0, 3.6, 0.0); f.userData.noInk = true; board.add(f);
    const roof = mesh(new THREE.ConeGeometry(3.1, 0.7, 4, 1), std("#2ec8c0", 0.7), 0, 5.6, -0.1); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.32); board.add(roof); }
  let boardKey = "";
  // rows: [{ name, col, score }], o: { title, hi (row lit), flash, k (0..1 rows shown), sub }
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1024, h = 768;
    g.fillStyle = "#2a170a"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.03)"; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, (i * 53) % h, 160, 3);
    g.fillStyle = o.flash ? "#fff06a" : "#ffcf3a"; g.fillRect(0, 0, w, 150); g.font = "400 92px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#3a2414"; g.fillText(o.title ?? "FRUIT FRENZY", w / 2, 84);
    if (o.sub) { g.font = "400 56px 'Luckiest Guy', sans-serif"; g.fillStyle = "#ffe36e"; g.fillText(o.sub, w / 2, h - 66); }
    rows.forEach((r, i) => { const y = 270 + i * 190, show = clamp((o.k ?? 1) * rows.length - i); if (show <= 0) return; g.globalAlpha = show;
      if (i === o.hi) { g.fillStyle = "rgba(255,227,110,.25)"; g.fillRect(24, y - 82, w - 48, 164); }
      g.fillStyle = r.col; g.fillRect(40, y - 64, 26, 128);
      g.fillStyle = "#ffffff"; g.font = "400 110px 'Luckiest Guy', sans-serif"; g.textAlign = "left"; g.fillText(r.name, 100, y + 8);
      g.textAlign = "right"; g.font = "400 130px 'Luckiest Guy', sans-serif"; g.fillStyle = i === o.hi ? "#ffe36e" : "#ffffff"; g.fillText(r.score ?? "", w - 50, y + 8); g.globalAlpha = 1; });
    boardTex.needsUpdate = true; };

  // ---- the juice stains on the board: a transparent canvas just in front of it (the film paints the splats each frame)
  const stainC = canvas(700, 390), stainT = ctex(stainC); stainT.userData = { c: stainC, g: stainC.getContext("2d") };
  const stain = mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: stainT, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }), bcx, bcy, 0.015, false);
  stain.userData.noInk = true; stain.renderOrder = 1; world.add(stain);

  // ---- the game's things: pools the film positions every frame
  const pools = { whole: {}, gold: {}, half: {}, ghalf: {}, ban: {}, banHalf: {}, bomb: [] };
  for (const n of FRUITS) { pools.whole[n] = Array.from({ length: 7 }, () => makeFruit(n)); pools.half[n] = Array.from({ length: 12 }, () => makeHalf(n)); }
  for (const n of ["melon", "orange"]) { pools.gold[n] = [makeFruit(n, true), makeFruit(n, true)]; pools.ghalf[n] = Array.from({ length: 4 }, () => makeHalf(n, true)); }
  for (const b of Object.keys(BAN)) { pools.ban[b] = [makeBanana(b)]; pools.banHalf[b] = [makeHalf(b), makeHalf(b)]; }
  pools.bomb = [makeBomb(), makeBomb(), makeBomb()];
  const things = []; const addAll = (o) => { if (Array.isArray(o)) o.forEach(addAll); else if (o.isObject3D) { world.add(o); things.push(o); } else Object.values(o).forEach(addAll); }; addAll(pools);
  // the shockwave of a bomb (the game's expanding ring) and the blade trails (a ribbon each: glow and core)
  const shock = mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: "#fff3c0", transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), 0, 0, ZF + 0.05, false); shock.userData.noInk = true; shock.visible = false; world.add(shock);
  const ribbon = (n = 200) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3));
    const idx = []; for (let i = 0; i < n - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(idx); geo.setDrawRange(0, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.userData.noInk = true; m.renderOrder = 6; world.add(m); return m; };
  const blades = [0, 1].map(() => ({ glow: ribbon(), mid: ribbon(), core: ribbon(), tip: (() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.userData.noInk = true; s.renderOrder = 7; world.add(s); s.visible = false; return s; })() }));

  // ---- particles: juice and blast bits (squares that fall), glints (soft additive dots)
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const round = (() => { const c = canvas(32, 32), g = c.getContext("2d"); g.fillStyle = "#fff"; g.beginPath(); g.arc(16, 16, 13, 0, TAU); g.fill(); return ctex(c); })();
  const pool = (n, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const juice = pool(4000, new THREE.PointsMaterial({ size: 0.075, map: round, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: true, sizeAttenuation: true }));
  const smoke = pool(800, new THREE.PointsMaterial({ size: 0.5, map: dot, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.8, sizeAttenuation: true }));
  const glints = pool(2000, new THREE.PointsMaterial({ size: 0.09, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));

  function focus(p, rad = 14) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 2, 2));
  const setBoard = (i) => { boardM.map = boards[i === 3 ? 1 : 0]; };
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 }, post: {}, sunDir };
  return { ...set, set, sun, focus, world, panel, setBoard, board, stain: stainT, pools, things, shock, blades, juice, smoke, glints, BW, BH, bcx, bcy };
}
