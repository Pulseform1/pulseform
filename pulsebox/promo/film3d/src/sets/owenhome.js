// OWEN HOME: the world of "First Thing". A cozy living room on Christmas morning, in the clean toon style: honey oak
// floor, peach walls over a cream wainscot, a big window on the back wall with a snowy morning outside (snow falling
// past the glass, pines, a neighbour's lit-up house), the Christmas tree in the back-left corner (twinkling lights, a
// gold garland, baubles, a star), presents under it, a brick fireplace on the right with stockings and a crackling fire,
// a teal couch facing the front with a coffee table (cocoa, cookies), a rug, string lights round the window.
// Props for the story: a laptop (no brand anywhere: a plain silver lid) whose screen is a live canvas (LaptopScreen),
// the wrapped laptop for the cold open (red snowflake paper with a green ribbon) whose top tears open (a flap that
// lifts off along a jagged tear and scraps of paper that can hang frozen in the air), and opened paper on the floor.
// The night version (the flashback): the room in moonlight, the fire out, the tree lights on, the laptop glowing.
//   Room: x -4..4, z -3.5 (back wall) .. 3 (open front), y 0..3.2. Couch seat at z -1.55, coffee table at z -0.35.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.75, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (o) => new THREE.MeshBasicMaterial(o);
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r = 0.04, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const glow = (rgb, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.userData.noInk = true; s.renderOrder = 6; return s; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// ------------------------------------------------------------------ textures
function planks() {
  const c = canvas(1024, 1024), g = c.getContext("2d"), r = rng(5);
  for (let i = 0; i < 16; i++) { const y = i * 64; let x = -((i * 211) % 400);
    while (x < 1024) { const w = 260 + r() * 260, col = ["#d89a5a", "#cf9050", "#e0a464", "#c98a4c"][Math.floor(r() * 4)]; g.fillStyle = col; g.fillRect(x, y, w, 64);
      g.fillStyle = "rgba(120,60,20,.10)"; for (let k = 0; k < 4; k++) g.fillRect(x, y + 10 + k * 13 + r() * 6, w, 2);
      g.fillStyle = "rgba(90,45,15,.45)"; g.fillRect(x, y, 3, 64); x += w; }
    g.fillStyle = "rgba(90,45,15,.4)"; g.fillRect(0, y, 1024, 3); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function wallpaper() {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#f4b48a"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "rgba(255,240,220,.28)"; g.fillRect(x, 0, 22, 512); }
  g.fillStyle = "rgba(200,90,60,.35)"; for (let y = 32; y < 512; y += 64) for (let x = 43; x < 512; x += 64) { g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 5, y); g.lineTo(x, y + 7); g.lineTo(x - 5, y); g.closePath(); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2.2); return t;
}
function rugTex() {
  const c = canvas(1024, 640), g = c.getContext("2d"); g.fillStyle = "#c8323a"; rr(g, 0, 0, 1024, 640, 120); g.fill();
  g.fillStyle = "#f4ead4"; rr(g, 40, 40, 944, 560, 90); g.fill(); g.fillStyle = "#2f8a5a"; rr(g, 80, 80, 864, 480, 60); g.fill(); g.fillStyle = "#f4ead4"; rr(g, 110, 110, 804, 420, 44); g.fill();
  g.fillStyle = "#c8323a"; for (let i = 0; i < 9; i++) { const x = 170 + i * 85; g.beginPath(); g.moveTo(x, 300); g.lineTo(x + 26, 320); g.lineTo(x, 340); g.lineTo(x - 26, 320); g.closePath(); g.fill(); }
  g.strokeStyle = "#2f8a5a"; g.lineWidth = 10; g.beginPath(); g.moveTo(140, 200); for (let x = 140; x <= 884; x += 40) g.lineTo(x, x % 80 ? 180 : 220); g.stroke(); g.beginPath(); g.moveTo(140, 440); for (let x = 140; x <= 884; x += 40) g.lineTo(x, x % 80 ? 460 : 420); g.stroke();
  return ctex(c);
}
function brickTex() {
  const c = canvas(512, 512), g = c.getContext("2d"), r = rng(9); g.fillStyle = "#e8d8c8"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 5; i++) { const x = i * 128 + (row % 2) * 64, y = row * 32; g.fillStyle = ["#c0483a", "#b03e32", "#cc5444", "#a83a30"][Math.floor(r() * 4)]; rr(g, x + 3, y + 3, 122, 26, 4); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// the wrapping paper: red, white snowflakes, little gold stars, a green ribbon cross (drawn in, so it tears with the paper)
export function paperTex(ribbon = true) {
  const c = canvas(1024, 768), g = c.getContext("2d"), r = rng(31); g.fillStyle = "#d8283a"; g.fillRect(0, 0, 1024, 768);
  const flake = (x, y, s) => { g.save(); g.translate(x, y); g.strokeStyle = "#ffffff"; g.lineWidth = s * 0.12; g.lineCap = "round"; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -s); g.moveTo(0, -s * 0.55); g.lineTo(s * 0.25, -s * 0.8); g.moveTo(0, -s * 0.55); g.lineTo(-s * 0.25, -s * 0.8); g.stroke(); } g.restore(); };
  const star = (x, y, s) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fillStyle = "#ffd23f"; g.fill(); };
  for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { const px = x * 120 + (y % 2) * 60 + 20, py = y * 100 + 40; if ((x + y) % 2) flake(px, py, 26 + r() * 8); else star(px, py, 14); }
  if (ribbon) { g.fillStyle = "#1f9a52"; g.fillRect(620, 0, 90, 768); g.fillRect(0, 330, 1024, 90); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(620, 0, 14, 768); g.fillRect(0, 330, 1024, 14); }
  return ctex(c);
}
// the torn edge: a jagged line from the top edge to the bottom edge of the top sheet (u across, v down)
const TEAR = (() => { const r = rng(77), pts = []; for (let i = 0; i <= 18; i++) { const v = i / 18; pts.push([0.46 + Math.sin(v * 5.2) * 0.05 + (r() - 0.5) * 0.06, v]); } return pts; })();
function tearMask(side) {   // side -1: the flap (left of the tear), +1: what stays (right of it)
  const c = canvas(512, 384), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 384); g.fillStyle = "#fff"; g.beginPath();
  g.moveTo(side < 0 ? 0 : 512, 0); TEAR.forEach(([u, v]) => g.lineTo(u * 512, v * 384)); g.lineTo(side < 0 ? 0 : 512, 384); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); return t;
}
function outsideTex() {   // the view out of the window: a pale winter morning, snowy hills, pines, a neighbour's house with lights
  const c = canvas(1536, 1024), g = c.getContext("2d"), r = rng(12);
  const sky = g.createLinearGradient(0, 0, 0, 700); sky.addColorStop(0, "#8ec8ff"); sky.addColorStop(0.6, "#cfe8ff"); sky.addColorStop(1, "#fff0de"); g.fillStyle = sky; g.fillRect(0, 0, 1536, 1024);
  g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(1180, 230, 60, 0, TAU); g.fill(); const sg = g.createRadialGradient(1180, 230, 40, 1180, 230, 260); sg.addColorStop(0, "rgba(255,240,200,.7)"); sg.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = sg; g.fillRect(900, 0, 560, 500);
  const hill = (y0, amp, col, f) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 1536; x += 16) g.lineTo(x, y0 - Math.sin(x / 1536 * f + y0) * amp - Math.sin(x / 1536 * f * 2.7) * amp * 0.3); g.lineTo(1536, 1024); g.closePath(); g.fill(); };
  hill(560, 50, "#dce8f6", 5); hill(640, 40, "#eef4fc", 7);
  const pine = (x, y, s, col = "#2f6a4a") => { for (let k = 0; k < 3; k++) { const w = s * (0.9 - k * 0.22), yy = y - k * s * 0.42; g.fillStyle = col; g.beginPath(); g.moveTo(x - w / 2, yy); g.lineTo(x + w / 2, yy); g.lineTo(x, yy - s * 0.62); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(x - w * 0.18, yy - s * 0.42); g.lineTo(x + w * 0.18, yy - s * 0.42); g.lineTo(x, yy - s * 0.62); g.closePath(); g.fill(); } g.fillStyle = "#6a4a3a"; g.fillRect(x - s * 0.05, y, s * 0.1, s * 0.15); };
  for (let i = 0; i < 14; i++) pine(40 + i * 110 + r() * 40, 600 + r() * 30, 90 + r() * 60, "#3a7a5a");
  // the neighbour's house: red, snow on the roof, lit windows, a string of lights on the eaves, a wreath
  g.fillStyle = "#b8483a"; g.fillRect(860, 520, 380, 220); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(830, 530); g.lineTo(1050, 380); g.lineTo(1270, 530); g.closePath(); g.fill(); g.fillStyle = "#6a3a32"; g.beginPath(); g.moveTo(850, 540); g.lineTo(1050, 405); g.lineTo(1250, 540); g.closePath(); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(830, 530); g.lineTo(1050, 380); g.lineTo(1270, 530); g.lineTo(1250, 545); g.lineTo(1050, 410); g.lineTo(850, 545); g.closePath(); g.fill();
  for (const x of [900, 1140]) { g.fillStyle = "#ffd88a"; g.fillRect(x, 580, 70, 70); g.fillStyle = "#6a3a32"; g.fillRect(x + 32, 580, 6, 70); g.fillRect(x, 612, 70, 6); }
  g.fillStyle = "#3a2a2a"; g.fillRect(1020, 600, 64, 140); g.strokeStyle = "#2f8a4a"; g.lineWidth = 10; g.beginPath(); g.arc(1052, 640, 18, 0, TAU); g.stroke();
  for (let i = 0; i < 22; i++) { const x = 850 + i * 19, y = 548 - (x < 1050 ? (x - 850) * 0.67 : (1250 - x) * 0.67) * 0 + Math.sin(i) * 3; g.fillStyle = ["#ff4a4a", "#ffd23f", "#4ad86a", "#4ab8ff"][i % 4]; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); }
  // snow on the ground in front, a snowman
  g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, 1024); for (let x = 0; x <= 1536; x += 16) g.lineTo(x, 760 - Math.sin(x / 300) * 20); g.lineTo(1536, 1024); g.fill();
  g.fillStyle = "#ffffff"; g.strokeStyle = "#c8d8ea"; g.lineWidth = 4; for (const [y, rad] of [[760, 60], [680, 44], [620, 30]]) { g.beginPath(); g.arc(380, y, rad, 0, TAU); g.fill(); g.stroke(); }
  g.fillStyle = "#ff8a2a"; g.beginPath(); g.moveTo(380, 622); g.lineTo(412, 628); g.lineTo(380, 632); g.fill(); g.fillStyle = "#1d1b1f"; for (const x of [370, 392]) { g.beginPath(); g.arc(x, 612, 4, 0, TAU); g.fill(); } g.fillStyle = "#d8283a"; g.fillRect(350, 645, 62, 12);
  return ctex(c);
}
function stockingTex(name, col) {
  const c = canvas(256, 384), g = c.getContext("2d"); g.clearRect(0, 0, 256, 384);
  g.fillStyle = col; g.beginPath(); g.moveTo(40, 70); g.lineTo(170, 70); g.lineTo(170, 250); g.quadraticCurveTo(250, 260, 240, 320); g.quadraticCurveTo(230, 370, 150, 360); g.lineTo(70, 340); g.quadraticCurveTo(30, 320, 40, 280); g.closePath(); g.fill();
  g.fillStyle = "#ffffff"; rr(g, 26, 20, 160, 70, 22); g.fill(); g.fillStyle = col === "#d8283a" ? "#1f9a52" : "#d8283a"; g.font = "900 40px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, 106, 57);
  g.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(70 + (i % 2) * 50, 130 + i * 36, 7, 0, TAU); g.fill(); }
  return ctex(c);
}
function frameTex(kind) {   // little framed pictures: a beach day, the two of them, a dog
  const c = canvas(256, 320), g = c.getContext("2d"); const sk = [["#7ac8ff", "#e8f6ff"], ["#ffc07a", "#fff0d0"], ["#a8e0a0", "#f0ffe8"]][kind];
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, sk[0]); gr.addColorStop(1, sk[1]); g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.fillStyle = ["#f2d08a", "#c86a3a", "#4a8a4a"][kind]; g.fillRect(0, 230, 256, 90);
  const person = (x, h, col) => { g.fillStyle = col; rr(g, x - 22, 230 - h, 44, h, 18); g.fill(); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x, 230 - h - 22, 22, 0, TAU); g.fill(); g.strokeStyle = "#1d1b1f"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#1d1b1f"; g.beginPath(); g.arc(x - 7, 230 - h - 22, 2.5, 0, TAU); g.arc(x + 7, 230 - h - 22, 2.5, 0, TAU); g.fill(); };
  if (kind === 2) { g.fillStyle = "#c8904a"; rr(g, 90, 190, 90, 44, 20); g.fill(); g.beginPath(); g.arc(180, 190, 24, 0, TAU); g.fill(); } else { person(100, 110, "#3a7ab8"); person(165, 66, "#ff8a3d"); }
  return ctex(c);
}

// ------------------------------------------------------------------ the laptop (a generic silver laptop, no brand)
export function makeLaptop(screenTex, kbTex) {
  const g = new THREE.Group(), W = 0.62, D = 0.42, silver = std("#aab4c8", 0.3, { metalness: 0.6 }), dark = std("#2a2c34", 0.5);
  const base = mesh(rbox(W, 0.03, D, 0.012), silver, 0, 0.015, 0); g.add(base);
  const kb = mesh(new THREE.PlaneGeometry(W * 0.9, D * 0.62), std("#ffffff", 0.6, { map: kbTex }), 0, 0.0305, -D * 0.12, false); kb.rotation.x = -Math.PI / 2; kb.userData.noInk = true; g.add(kb);
  const pad = mesh(new THREE.PlaneGeometry(W * 0.3, D * 0.2), std("#b8bcc6", 0.3, { metalness: 0.4 }), 0, 0.0305, D * 0.32, false); pad.rotation.x = -Math.PI / 2; pad.userData.noInk = true; g.add(pad);
  const hinge = new THREE.Group(); hinge.position.set(0, 0.03, -D / 2 + 0.01); g.add(hinge);
  const lid = mesh(rbox(W, 0.4, 0.018, 0.012), silver, 0, 0.2, 0); hinge.add(lid);
  const bezel = mesh(new THREE.PlaneGeometry(W * 0.97, 0.385), dark, 0, 0.2, 0.0095, false); bezel.userData.noInk = true; hinge.add(bezel);
  const scrM = basic({ map: screenTex, toneMapped: false }); const scr = mesh(new THREE.PlaneGeometry(W * 0.9, W * 0.9 * 0.625), scrM, 0, 0.205, 0.0105, false); scr.userData.noInk = true; hinge.add(scr);
  const light = new THREE.PointLight(0xbcd4ff, 0, 2.2, 1.6); light.position.set(0, 0.3, 0.35); hinge.add(light);
  g.userData = { hinge, lid, scr, scrM, light, W, D, set(open, bright = 1) { hinge.rotation.x = lerp(Math.PI / 2 - 0.002, -0.3, open); light.intensity = 2.4 * bright * clamp(open * 2 - 0.6); scrM.color.setScalar(lerp(0.0, 1, clamp(bright))); } };
  g.userData.set(1, 1);
  return g;
}
export function keyboardTex(lit = {}) {   // lit: { W: k, UP: k } glows the two players' keys
  const c = canvas(1024, 640), g = c.getContext("2d"); g.fillStyle = "#3a3d48"; g.fillRect(0, 0, 1024, 640);
  const rows = [14, 14, 13, 12, 11], kw = 64, gap = 8, keys = {};
  rows.forEach((n, ri) => { const y = 24 + ri * 92, x0 = 24 + ri * 22; for (let i = 0; i < n; i++) { const x = x0 + i * (kw + gap); if (x + kw > 1000) break; keys[`${ri},${i}`] = [x, y]; } });
  const draw = (x, y, w, h, label, col, k) => { g.fillStyle = "#16171c"; rr(g, x, y, w, h, 10); g.fill(); if (k > 0) { g.save(); g.shadowColor = col; g.shadowBlur = 40 * k; g.fillStyle = col; rr(g, x, y, w, h, 10); g.fill(); g.restore(); }
    if (label) { g.fillStyle = k > 0 ? "#ffffff" : "#c8ccd8"; g.font = `800 ${label.length > 1 ? 30 : 40}px Nunito, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, x + w / 2, y + h / 2 + 2); } };
  const L = { "1,1": "Q", "1,2": "W", "1,3": "E", "1,4": "R", "1,5": "T", "2,1": "A", "2,2": "S", "2,3": "D", "2,4": "F", "3,1": "Z", "3,2": "X", "3,3": "C" };
  rows.forEach((n, ri) => { for (let i = 0; i < n; i++) { const p = keys[`${ri},${i}`]; if (!p) continue; if (ri === 4 && i > 2 && i < 9) continue; if (ri === 3 && i > 9) continue; const lab = L[`${ri},${i}`] || "";
    draw(p[0], p[1], kw, 78, lab, "#ff7a1a", lab === "W" ? (lit.W || 0) : 0); } });
  draw(24 + 4 * 22 + 3 * (kw + gap), 24 + 4 * 92, 5 * (kw + gap) + kw, 78, "", "#fff", 0);   // space bar
  // the arrow keys, bottom right: up above, left / down / right below
  const ax = 1000 - 3 * (kw + gap) + gap, ay = 24 + 3 * 92; draw(ax + kw + gap, ay, kw, 78, "▲", "#29a8ff", lit.UP || 0);
  for (let i = 0; i < 3; i++) draw(ax + i * (kw + gap), ay + 92, kw, 78, ["◀", "▼", "▶"][i], "#fff", 0);
  return { canvas: c, keys: { W: [24 + 22 + 2 * (kw + gap) + kw / 2, 24 + 92 + 39], UP: [ax + kw + gap + kw / 2, ay + 39] } };
}

// ------------------------------------------------------------------ the room
export function createHollyHome() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 200);
  scene.background = new THREE.Color("#f4b48a"); scene.fog = new THREE.Fog(0xf8d8c0, 14, 40);
  const sunDir = V(-0.45, 0.75, 0.6).normalize();
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.near = 0.5; sc.far = 30; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sun.position.copy(sunDir.clone().multiplyScalar(12)); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xfff4e4, 0xc08a6a, 0.95), amb = new THREE.AmbientLight(0xffe8d8, 0.35); scene.add(hemi, amb);
  const winL = new THREE.PointLight(0xd8ecff, 6, 7, 1.4); winL.position.set(0, 2.0, -2.8); scene.add(winL);
  const room = new THREE.Group(); scene.add(room);
  const add = (m) => (room.add(m), m);

  // floor, walls, ceiling, trim
  const floor = add(mesh(new THREE.PlaneGeometry(10, 9), std("#ffffff", 0.6, { map: planks() }), 0, 0, -0.5, false)); floor.rotation.x = -Math.PI / 2; floor.userData.noInk = true;
  const wallM = std("#ffffff", 0.9, { map: wallpaper() }), wainM = std("#fbf0dc", 0.7), trimM = std("#ffffff", 0.5);
  const WX = 4, WZ = -3.5, HH = 3.2, WIN = { x: 0.2, y: 1.85, w: 2.1, h: 1.7 };
  // the back wall, around the window hole
  const bw = (x0, x1, y0, y1) => { const m = add(mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), wallM, (x0 + x1) / 2, (y0 + y1) / 2, WZ, false)); m.userData.noInk = true; };
  bw(-WX, WIN.x - WIN.w / 2, 1.0, HH); bw(WIN.x + WIN.w / 2, WX, 1.0, HH); bw(WIN.x - WIN.w / 2, WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, HH); bw(WIN.x - WIN.w / 2, WIN.x + WIN.w / 2, 1.0, WIN.y - WIN.h / 2);
  for (const sd of [-1, 1]) { const m = add(mesh(new THREE.PlaneGeometry(9, HH - 1.0), wallM, sd * WX, 1.0 + (HH - 1.0) / 2, -0.5, false)); m.rotation.y = -sd * Math.PI / 2; m.userData.noInk = true; }
  // the wainscot (cream panels with a rail)
  add(mesh(new THREE.BoxGeometry(2 * WX, 1.0, 0.05), wainM, 0, 0.5, WZ + 0.02));
  for (const sd of [-1, 1]) { const m = add(mesh(new THREE.BoxGeometry(0.05, 1.0, 9), wainM, sd * (WX - 0.02), 0.5, -0.5)); }
  add(mesh(new THREE.BoxGeometry(2 * WX, 0.06, 0.09), trimM, 0, 1.0, WZ + 0.05)); add(mesh(new THREE.BoxGeometry(2 * WX, 0.12, 0.06), trimM, 0, 0.06, WZ + 0.05));
  for (let i = 0; i < 8; i++) { const x = -WX + 0.5 + i; const p = add(mesh(new THREE.BoxGeometry(0.8, 0.6, 0.02), std("#f6e6c8", 0.7), x, 0.5, WZ + 0.055)); p.userData.noInk = true; }
  const ceil = add(mesh(new THREE.PlaneGeometry(10, 9), std("#fff4e8", 0.9), 0, HH, -0.5, false)); ceil.rotation.x = Math.PI / 2; ceil.userData.noInk = true;
  // the window: frame, mullions, sill, the snowy outside, falling snow, red curtains, a string of lights
  const outside = mesh(new THREE.PlaneGeometry(9, 6), basic({ map: outsideTex(), fog: false }), WIN.x, WIN.y + 0.2, WZ - 2.2, false); outside.userData.noInk = true; scene.add(outside);
  const frM = std("#ffffff", 0.45);
  for (const [w, h, x, y] of [[WIN.w + 0.16, 0.1, WIN.x, WIN.y + WIN.h / 2 + 0.03], [WIN.w + 0.16, 0.1, WIN.x, WIN.y - WIN.h / 2 - 0.03], [0.1, WIN.h + 0.16, WIN.x - WIN.w / 2 - 0.03, WIN.y], [0.1, WIN.h + 0.16, WIN.x + WIN.w / 2 + 0.03, WIN.y], [0.05, WIN.h, WIN.x, WIN.y], [WIN.w, 0.05, WIN.x, WIN.y + 0.15]]) add(mesh(new THREE.BoxGeometry(w, h, 0.12), frM, x, y, WZ));
  add(mesh(rbox(WIN.w + 0.4, 0.06, 0.28, 0.02), frM, WIN.x, WIN.y - WIN.h / 2 - 0.08, WZ + 0.12));
  for (const sd of [-1, 1]) { const cur = add(mesh(rbox(0.42, 2.3, 0.14, 0.06), std("#c8283a", 0.9), WIN.x + sd * (WIN.w / 2 + 0.3), 1.95, WZ + 0.16)); for (let k = 0; k < 3; k++) { const f = add(mesh(new THREE.BoxGeometry(0.02, 2.2, 0.02), std("#9a1a2a", 0.9), WIN.x + sd * (WIN.w / 2 + 0.3) + (k - 1) * 0.12, 1.95, WZ + 0.235, false)); f.userData.noInk = true; } }
  add(mesh(new THREE.CylinderGeometry(0.025, 0.025, WIN.w + 1.4, 10), std("#c8a050", 0.4, { metalness: 0.6 }), WIN.x, 3.05, WZ + 0.2)).rotation.z = Math.PI / 2;
  // snow falling past the glass (between the window and the backdrop)
  const NS = 700, sp = new Float32Array(NS * 3), sseed = []; const r = rng(3);
  for (let i = 0; i < NS; i++) { sseed.push([r() * 6 - 3 + WIN.x, r() * 4, WZ - 0.15 - r() * 1.9, 0.25 + r() * 0.35, r() * TAU]); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.045, map: glowTex("255,255,255"), color: 0xffffff, transparent: true, depthWrite: false, fog: false })); snow.userData.noInk = true; scene.add(snow);
  // string lights round the window
  const bulbs = []; { const n = 34; for (let i = 0; i < n; i++) { const k = i / (n - 1), x = WIN.x - WIN.w / 2 - 0.25 + k * (WIN.w + 0.5), y = WIN.y + WIN.h / 2 + 0.22 - Math.sin(k * Math.PI * 4) * 0.07; const col = ["#ff4a5a", "#ffd23f", "#4ae07a", "#4ab8ff", "#ff8ad8"][i % 5];
    const b = mesh(new THREE.SphereGeometry(0.028, 10, 8), basic({ color: col, toneMapped: false }), x, y, WZ + 0.14, false); b.userData.noInk = true; room.add(b); const gl = glow(rgbOf(col), 0.22, 0.8); gl.position.copy(b.position); room.add(gl); bulbs.push([b, gl, col, i]); } }

  // the Christmas tree (back-left corner): five green tiers, a gold garland spiral, baubles, lights, the star; a red skirt
  const TREE = V(-2.55, 0, -2.45), tree = new THREE.Group(); tree.position.copy(TREE); room.add(tree);
  tree.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.4, 10), std("#6a4028"), 0, 0.2, 0));
  const tiers = [[1.05, 0.95, 0.45], [0.88, 0.85, 0.95], [0.7, 0.75, 1.42], [0.52, 0.65, 1.85], [0.32, 0.55, 2.22]];
  tiers.forEach(([rad, h, y], i) => { const m = mesh(new THREE.ConeGeometry(rad, h, 28, 1), std(["#1f7a3e", "#238a44", "#279a4a", "#2aa650", "#30b258"][i], 0.85), 0, y + h / 2, 0); tree.add(m); });
  tree.add(mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.04, 40), std("#c8283a", 0.9), 0, 0.02, 0));
  const coneR = (y) => { for (const [rad, h, y0] of tiers) if (y >= y0 && y <= y0 + h) return rad * (1 - (y - y0) / h); return 0.1; };
  { const pts = []; for (let i = 0; i <= 220; i++) { const k = i / 220, y = 0.55 + k * 1.95, a = k * TAU * 4.2, rad = coneR(y) * 0.92 + 0.05; pts.push(V(Math.cos(a) * rad, y, Math.sin(a) * rad)); }
    const gar = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.022, 6, false), std("#ffcf3a", 0.3, { metalness: 0.6, emissive: "#a87a10", emissiveIntensity: 0.3 })); gar.userData.noInk = true; tree.add(gar); }
  const rb = rng(21), bcol = ["#e8283a", "#ffd23f", "#3a8aff", "#f4f4f8", "#ff6ad0", "#e8283a"];
  for (let i = 0; i < 46; i++) { const y = 0.55 + rb() * 1.75, a = rb() * TAU, rad = coneR(y) * 0.9 + 0.04; const b = mesh(new THREE.SphereGeometry(0.06 + rb() * 0.025, 14, 10), std(bcol[i % 6], 0.25, { metalness: 0.3 }), Math.cos(a) * rad, y, Math.sin(a) * rad); tree.add(b); }
  const tlights = []; { const lc = ["#fff0b0", "#ff5a5a", "#5aff8a", "#6ab8ff", "#ffd23f"]; for (let i = 0; i < 70; i++) { const y = 0.55 + rb() * 1.85, a = rb() * TAU, rad = coneR(y) * 0.96 + 0.03, col = lc[i % 5];
    const b = mesh(new THREE.SphereGeometry(0.026, 8, 6), basic({ color: col, toneMapped: false }), Math.cos(a) * rad, y, Math.sin(a) * rad, false); b.userData.noInk = true; tree.add(b); const gl = glow(rgbOf(col), 0.2, 0.85); gl.position.copy(b.position); tree.add(gl); tlights.push([b, gl, col, i]); } }
  { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? 0.09 : 0.22; i ? sh.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : sh.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    const st = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), std("#ffd23f", 0.3, { emissive: "#ffc020", emissiveIntensity: 0.9 }), 0, 2.98, -0.03); st.rotation.y = 0.5; tree.add(st); const sgl = glow("255,220,120", 1.1, 0.75); sgl.position.set(0, 2.98, 0); tree.add(sgl); }
  const treeL = new THREE.PointLight(0xffc878, 5, 4.5, 1.5); treeL.position.set(0.5, 1.4, 0.9); tree.add(treeL);

  // presents under the tree (boxes with ribbon bands and bows), and opened paper on the floor
  const present = (w, h, d, col, rib) => { const p = new THREE.Group(); p.add(mesh(rbox(w, h, d, 0.015), std(col, 0.7), 0, h / 2, 0)); const rm = std(rib, 0.5);
    p.add(mesh(new THREE.BoxGeometry(w + 0.01, h + 0.01, 0.05), rm, 0, h / 2, 0)); p.add(mesh(new THREE.BoxGeometry(0.05, h + 0.01, d + 0.01), rm, 0, h / 2, 0));
    for (const sd of [-1, 1]) { const lp = mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 16), rm, sd * 0.05, h + 0.03, 0); lp.rotation.y = Math.PI / 2; lp.rotation.x = sd * 0.5; lp.scale.set(1, 0.8, 1.4); p.add(lp); } return p; };
  const presents = [[-1.95, -1.75, 0.45, 0.3, 0.4, "#3a8aff", "#ffd23f", 0.3], [-2.0, -2.95, 0.5, 0.45, 0.42, "#ffd23f", "#e8283a", -0.2], [-3.1, -1.75, 0.38, 0.26, 0.38, "#2fbf6a", "#ffffff", 0.5], [-1.6, -2.3, 0.3, 0.22, 0.3, "#ff6ad0", "#ffffff", -0.4], [-3.2, -2.9, 0.42, 0.5, 0.42, "#e8283a", "#ffd23f", 0.1]];
  const pres = presents.map(([x, z, w, h, d, c, rbn, ry]) => { const p = present(w, h, d, c, rbn); p.position.set(x, 0, z); p.rotation.y = ry; room.add(p); return p; });
  const scraps = new THREE.Group(); room.add(scraps); { const pt = paperTex(false), rs = rng(44); for (let i = 0; i < 10; i++) { const geo = new THREE.PlaneGeometry(0.3 + rs() * 0.3, 0.22 + rs() * 0.2, 3, 3); const pa = geo.attributes.position; for (let k = 0; k < pa.count; k++) pa.setZ(k, (rs() - 0.5) * 0.06);
      geo.computeVertexNormals(); const m = mesh(geo, std(["#ffffff", "#ffffff", "#9ad0ff", "#ffe08a"][i % 4], 0.8, { map: i % 2 ? pt : null, side: THREE.DoubleSide }), -0.9 + rs() * 2.4, 0.02, 0.2 + rs() * 1.4, false); m.rotation.set(-Math.PI / 2 + (rs() - 0.5) * 0.3, 0, rs() * TAU); m.userData.noInk = true; scraps.add(m); } }

  // the fireplace on the back wall, right: brick surround, white mantel, the fire, stockings, a garland with lights, a wreath
  const FX = 2.55, fire = new THREE.Group(); fire.position.set(FX, 0, WZ + 0.18); room.add(fire);
  { const bt = brickTex(); bt.repeat.set(1.6, 1.4); const brick = std("#ffffff", 0.85, { map: bt });
    fire.add(mesh(new THREE.BoxGeometry(1.7, 1.3, 0.36), brick, 0, 0.65, 0)); fire.add(mesh(new THREE.BoxGeometry(0.9, 0.75, 0.38), std("#1d1410", 0.9), 0, 0.42, 0.01));
    fire.add(mesh(rbox(2.0, 0.1, 0.5, 0.03), std("#fbf4ea", 0.5), 0, 1.34, 0.04)); fire.add(mesh(new THREE.BoxGeometry(1.9, 0.08, 0.3), std("#8a3a2a"), 0, 0.03, 0.34));
    for (let i = 0; i < 3; i++) { const lg = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 10), std("#6a3a22"), 0, 0.12 + (i === 2 ? 0.1 : 0), 0.08); lg.rotation.z = Math.PI / 2; lg.rotation.y = (i - 1) * 0.4; fire.add(lg); } }
  const flames = []; for (let i = 0; i < 5; i++) { const fl = mesh(new THREE.ConeGeometry(0.09 + (i % 2) * 0.04, 0.38, 10), basic({ color: ["#ffb020", "#ff6a1a", "#ffd84a"][i % 3], toneMapped: false }), (i - 2) * 0.13, 0.38, 0.1 + (i % 2) * 0.03, false); fl.userData.noInk = true; fire.add(fl); flames.push(fl); }
  const fireGlow = glow("255,150,60", 1.6, 0.8); fireGlow.position.set(0, 0.4, 0.25); fire.add(fireGlow);
  const fireL = new THREE.PointLight(0xff8a3a, 4, 4.5, 1.6); fireL.position.set(0, 0.5, 0.7); fire.add(fireL);
  [["OWEN", "#d8283a", -0.55], ["MOM", "#1f9a52", 0.05], ["", "#d8283a", 0.6]].forEach(([n, c, x], i) => { const s = mesh(new THREE.PlaneGeometry(0.34, 0.51), basic({ map: stockingTex(n || "★", c), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }), x, 1.03, 0.31, false); s.userData.noInk = true; fire.add(s); });
  { const pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40; pts.push(V(-1.0 + k * 2.0, 1.36 - Math.sin(k * Math.PI * 3) * 0.06 - 0.02, 0.3)); } const gar = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.06, 8, false), std("#1f7a3e", 0.9)); fire.add(gar);
    for (let i = 0; i < 14; i++) { const p = pts[2 + i * 2.7 | 0], col = ["#ff4a5a", "#ffd23f", "#5aff8a", "#6ab8ff"][i % 4]; const b = mesh(new THREE.SphereGeometry(0.03, 8, 6), basic({ color: col, toneMapped: false }), p.x, p.y + 0.02, p.z + 0.06, false); b.userData.noInk = true; fire.add(b); bulbs.push([b, null, col, i + 40]); } }
  { const wr = mesh(new THREE.TorusGeometry(0.32, 0.09, 12, 32), std("#1f7a3e", 0.9), 0, 2.25, 0.0); fire.add(wr); const bow = mesh(new THREE.SphereGeometry(0.08, 12, 8), std("#d8283a", 0.5), 0, 1.95, 0.08); bow.scale.set(1.6, 0.8, 0.6); fire.add(bow);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; fire.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), std("#e8283a", 0.4), Math.cos(a) * 0.32, 2.25 + Math.sin(a) * 0.32, 0.08)); } }

  // the couch (teal, facing the front), pillows, a knit throw; the coffee table with cocoa and cookies; a rug; a side table lamp
  const couch = new THREE.Group(); couch.position.set(0.15, 0, -1.75); room.add(couch);
  { const cm = std("#2a8a9a", 0.9), cd = std("#237a8a", 0.9);
    couch.add(mesh(rbox(2.5, 0.3, 0.95, 0.08), cd, 0, 0.2, 0)); for (const x of [-0.6, 0.6]) couch.add(mesh(rbox(1.18, 0.16, 0.85, 0.07), cm, x, 0.42, 0.05));
    couch.add(mesh(rbox(2.5, 0.62, 0.26, 0.1), cm, 0, 0.66, -0.36)); for (const sd of [-1, 1]) couch.add(mesh(rbox(0.26, 0.55, 0.95, 0.1), cm, sd * 1.25, 0.5, 0));
    for (const [x, c, rot] of [[-0.95, "#e8283a", 0.2], [0.95, "#ffd23f", -0.2]]) { const p = mesh(rbox(0.42, 0.4, 0.14, 0.07), std(c, 0.9), x, 0.72, -0.2); p.rotation.set(-0.25, rot, rot * 0.4); couch.add(p); }
    const throwM = mesh(rbox(0.7, 0.05, 0.9, 0.025), std("#fbf0dc", 0.95), 0.85, 0.52, 0.05); throwM.rotation.z = -0.08; couch.add(throwM); }
  const table = new THREE.Group(); table.position.set(0.15, 0, -0.35); room.add(table);
  { const wd = std("#a8683a", 0.55); table.add(mesh(rbox(1.5, 0.07, 0.7, 0.03), wd, 0, 0.4, 0)); for (const [x, z] of [[-0.65, -0.28], [0.65, -0.28], [-0.65, 0.28], [0.65, 0.28]]) table.add(mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.38, 10), wd, x, 0.19, z)); }
  const mug = new THREE.Group(); { mug.add(mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.13, 18), std("#d8283a", 0.5), 0, 0.065, 0)); const hd = mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), std("#d8283a", 0.5), 0.065, 0.07, 0); mug.add(hd); mug.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.005, 18), std("#7a4a2a", 0.4), 0, 0.12, 0, false)); }
  mug.position.set(-0.58, 0.435, 0.12); table.add(mug);
  { const plate = mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 24), std("#ffffff", 0.4), 0.52, 0.445, 0.14); table.add(plate); for (let i = 0; i < 4; i++) { const ck = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.018, 14), std("#d89a4a", 0.8), 0.52 + Math.cos(i * 1.7) * 0.06, 0.465 + i * 0.006, 0.14 + Math.sin(i * 1.7) * 0.06); table.add(ck); } }
  const rug = add(mesh(new THREE.PlaneGeometry(3.6, 2.25), std("#ffffff", 0.95, { map: rugTex() }), 0.15, 0.006, -0.55, false)); rug.rotation.x = -Math.PI / 2; rug.userData.noInk = true;
  { const st = new THREE.Group(); st.position.set(1.75, 0, -2.0); room.add(st); st.add(mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.55, 20), std("#a8683a", 0.55), 0, 0.275, 0)); st.add(mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.35, 12), std("#fbf0dc", 0.5), 0, 0.72, 0));
    const shd = mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.28, 20, 1, true), std("#fff2c8", 0.6, { side: THREE.DoubleSide, emissive: "#ffc060", emissiveIntensity: 0.6 }), 0, 1.0, 0); st.add(shd); const ll = new THREE.PointLight(0xffc27a, 3, 3.5, 1.6); ll.position.set(0, 1.0, 0.1); st.add(ll); }
  // pictures on the wall left of the window, a clock to the right of the fireplace
  [[-1.75, 2.0, 0], [-1.25, 2.25, 1], [-1.3, 1.65, 2]].forEach(([x, y, k]) => { add(mesh(new THREE.BoxGeometry(0.38, 0.46, 0.03), std("#6a3a22"), x, y, WZ + 0.02)); const p = mesh(new THREE.PlaneGeometry(0.3, 0.37), std("#ffffff", 0.6, { map: frameTex(k) }), x, y, WZ + 0.04, false); p.userData.noInk = true; room.add(p); });
  // the side wall right: a bookshelf
  { const sh = new THREE.Group(); sh.position.set(3.75, 0, -1.2); sh.rotation.y = -Math.PI / 2; room.add(sh); const wd = std("#a8683a", 0.6); sh.add(mesh(new THREE.BoxGeometry(1.2, 2.0, 0.34), wd, 0, 1.0, 0));
    const rbk = rng(8); for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) { const h = 0.3 + rbk() * 0.08; sh.add(mesh(new THREE.BoxGeometry(0.1, h, 0.24), std(["#e8283a", "#3a8aff", "#ffd23f", "#2fbf6a", "#ff6ad0", "#f4f4f8"][(i + row * 3) % 6], 0.8), -0.48 + i * 0.12, 0.12 + row * 0.47 + h / 2, 0.06)); } }

  // ---- the cold open's present: the laptop, wrapped; its top sheet tears along TEAR (the flap lifts off), a tag from Mom
  const gift = new THREE.Group(); room.add(gift);
  const kb = keyboardTex(), kbT = ctex(kb.canvas); const giftTex = canvas(64, 40); giftTex.getContext("2d").fillStyle = "#000"; giftTex.getContext("2d").fillRect(0, 0, 64, 40);
  const giftLap = makeLaptop(ctex(giftTex), kbT); giftLap.userData.set(0, 0); gift.add(giftLap);
  const GW = 0.66, GD = 0.46, GH = 0.07, pt = paperTex(true), paperM = (mask) => std("#ffffff", 0.8, { map: pt, alphaMap: mask, alphaTest: 0.5, side: THREE.DoubleSide });
  const sideM = std("#ffffff", 0.8, { map: paperTex(false) });
  for (const [w, d, x, z, ry] of [[GW, GH, 0, GD / 2, 0], [GW, GH, 0, -GD / 2, Math.PI], [GD, GH, GW / 2, 0, Math.PI / 2]]) { const s = mesh(new THREE.PlaneGeometry(w, d), sideM, x, GH / 2, z, false); s.rotation.y = ry; s.userData.noInk = true; gift.add(s); }
  const leftSide = mesh(new THREE.PlaneGeometry(GD, GH), sideM, -GW / 2, GH / 2, 0, false); leftSide.rotation.y = -Math.PI / 2; leftSide.userData.noInk = true; gift.add(leftSide);
  const stay = mesh(new THREE.PlaneGeometry(GW, GD), paperM(tearMask(1)), 0, GH + 0.002, 0, false); stay.rotation.x = -Math.PI / 2; stay.userData.noInk = true; gift.add(stay);
  // the flap: hinged on the tear line (roughly u = 0.46); rotate the hinge to lift it off to the left
  const flapHinge = new THREE.Group(); flapHinge.position.set(-GW / 2 + GW * 0.46, GH + 0.003, 0); gift.add(flapHinge);
  const flapGeo = new THREE.PlaneGeometry(GW, GD, 12, 2); flapGeo.translate(GW / 2 - GW * 0.46, 0, 0);
  const flap = mesh(flapGeo, paperM(tearMask(-1)), 0, 0, 0, false); flap.rotation.x = -Math.PI / 2; flap.userData.noInk = true; flapHinge.add(flap);
  const flapPos0 = flapGeo.attributes.position.array.slice();
  const bow = new THREE.Group(); bow.position.set(-GW / 2 + GW * 0.65, GH + 0.02, -GD / 2 + GD * 0.48); gift.add(bow);
  { const bm = std("#1f9a52", 0.5); for (const sd of [-1, 1]) { const lp = mesh(new THREE.TorusGeometry(0.06, 0.02, 8, 18), bm, sd * 0.06, 0.03, 0); lp.rotation.set(0, 0, sd * 0.4); lp.scale.set(1, 0.75, 1); bow.add(lp); } bow.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), bm, 0, 0.02, 0)); }
  const tagC = canvas(256, 160), tg = tagC.getContext("2d"); tg.fillStyle = "#fffaf0"; rr(tg, 4, 4, 248, 152, 18); tg.fill(); tg.strokeStyle = "#c8a050"; tg.lineWidth = 6; tg.stroke(); tg.fillStyle = "#c8283a"; tg.font = "900 40px Nunito, sans-serif"; tg.textAlign = "center"; tg.fillText("To: Owen", 128, 64); tg.fillStyle = "#1f7a3e"; tg.fillText("Love, Mom", 128, 118);
  const tag = mesh(new THREE.PlaneGeometry(0.17, 0.106), basic({ map: ctex(tagC), side: THREE.DoubleSide }), GW * 0.3, GH + 0.004, GD * 0.26, false); tag.rotation.set(-Math.PI / 2, 0, 0.25); tag.userData.noInk = true; gift.add(tag);
  // paper scraps that fly off the tear (and hang in the air when time stops)
  const bits = []; { const rbt = rng(61); for (let i = 0; i < 14; i++) { const geo = new THREE.PlaneGeometry(0.04 + rbt() * 0.05, 0.03 + rbt() * 0.04); const m = mesh(geo, std("#ffffff", 0.8, { map: pt, side: THREE.DoubleSide }), 0, 0, 0, false); m.userData.noInk = true; m.visible = false; gift.add(m);
    bits.push({ m, v: V((rbt() - 0.8) * 1.4, 0.8 + rbt() * 1.2, (rbt() - 0.3) * 0.8), spin: V(rbt() * 9, rbt() * 9, rbt() * 9), t0: rbt() * 0.5 }); } }
  // tear: 0 = whole, 1 = the flap lifted right off; lift: how high the flap is pulled; bitsT: seconds since the scraps flew
  gift.userData.set = (tear, { bitsT = -1, curl = 1 } = {}) => {
    const k = clamp(tear); flapHinge.rotation.z = -k * 2.2; flapHinge.position.y = GH + 0.003 + k * 0.05;
    const pa = flapGeo.attributes.position; for (let i = 0; i < pa.count; i++) { const x0 = flapPos0[i * 3], dist = Math.max(0, -x0); pa.setZ(i, flapPos0[i * 3 + 2] + Math.pow(dist / GW, 2) * 0.5 * k * curl); } pa.needsUpdate = true; flapGeo.computeVertexNormals();
    bits.forEach((b, i) => { const t = bitsT - b.t0 * 0.4; b.m.visible = bitsT >= 0 && t >= 0; if (!b.m.visible) return; const p0 = V(-GW * 0.02, GH + 0.04, (i / bits.length - 0.5) * GD * 0.8);
      b.m.position.set(p0.x + b.v.x * t * 0.6, Math.max(0.01, p0.y + b.v.y * t * 0.7 - 2.2 * t * t), p0.z + b.v.z * t * 0.5); b.m.rotation.set(b.spin.x * t, b.spin.y * t, b.spin.z * t); });
  };
  gift.userData.set(0); gift.userData.laptop = giftLap; gift.userData.size = [GW, GD, GH];

  // ---- the laptop on the coffee table (its screen is the live LaptopScreen canvas), and its keyboard texture
  const lapScreen = new LaptopScreen(), kbLive = keyboardTex(), kbLiveT = ctex(kbLive.canvas);
  const laptop = makeLaptop(lapScreen.texture, kbLiveT); table.add(laptop); laptop.position.set(0.0, 0.435, -0.02); laptop.rotation.y = Math.PI;
  let kbKey = ""; const setKeys = (lit) => { const key = JSON.stringify(lit); if (key === kbKey) return; kbKey = key; const k2 = keyboardTex(lit); kbLive.canvas.getContext("2d").drawImage(k2.canvas, 0, 0); kbLiveT.needsUpdate = true; };

  // ---- night (the flashback): moonlight, the fire out, only the tree and the laptop glowing
  const moon = new THREE.DirectionalLight(0x8aa8ff, 0); moon.position.set(0.5, 3, -6); scene.add(moon);
  let night = 0;
  const set = { scene, camera, exposure: 1.02, bloom: { strength: 0.5, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, sun, room, tree, TREE, couch, table, mug, gift, laptop, lapScreen, setKeys, kbKeys: kbLive.keys, fire, WIN, WZ, pres, scraps, outside,
    // t: film seconds (lights twinkle, the fire flickers, snow falls). o.night 0..1 (the flashback), o.fire 0..1
    update(t, o = {}) {
      night = o.night ?? 0; const day = 1 - night;
      for (let i = 0; i < NS; i++) { const [x, y0, z, v, ph] = sseed[i], y = ((y0 - t * v) % 4 + 4) % 4; sp[i * 3] = x + Math.sin(t * 0.8 + ph) * 0.08; sp[i * 3 + 1] = y; sp[i * 3 + 2] = z; } sg.attributes.position.needsUpdate = true;
      const tw = (i, sp2) => 0.55 + 0.45 * Math.max(0, Math.sin(t * sp2 + i * 2.37));
      tlights.forEach(([b, gl, col, i]) => { const k = tw(i, 3.1); b.material.color.set(col).multiplyScalar(0.55 + 0.6 * k); gl.material.opacity = 0.35 + 0.55 * k; });
      bulbs.forEach(([b, gl, col, i]) => { const k = tw(i, 2.3); b.material.color.set(col).multiplyScalar(0.55 + 0.6 * k); if (gl) gl.material.opacity = 0.3 + 0.5 * k; });
      const fl = (o.fire ?? 1) * day; flames.forEach((f, i) => { f.visible = fl > 0.05; f.scale.set(1, 0.75 + 0.3 * Math.sin(t * 9 + i * 1.9) + 0.15 * Math.sin(t * 23 + i), 1); }); fireGlow.material.opacity = 0.8 * fl; fireL.intensity = fl * (3.6 + 0.8 * Math.sin(t * 13) + 0.5 * Math.sin(t * 29));
      sun.intensity = 1.7 * day + 0.25 * night; sun.color.set(night ? 0x9ab0ff : 0xfff0dc); hemi.intensity = 0.95 * day + 0.28 * night; hemi.color.set(night > 0.5 ? 0x6a7ab8 : 0xfff4e4); amb.intensity = 0.35 * day + 0.12 * night;
      winL.intensity = 6 * day + 2.5 * night; winL.color.set(night > 0.5 ? 0x7a9aff : 0xd8ecff); moon.intensity = 0.9 * night; treeL.intensity = 5 * day + 3.5 * night;
      outside.material.color.setRGB(lerp(1, 0.3, night), lerp(1, 0.36, night), lerp(1, 0.62, night)); scene.background.set(night > 0.5 ? "#1a2040" : "#f4b48a");
      snow.material.opacity = 1;
    },
  };
}
function rgbOf(hex) { const c = new THREE.Color(hex); return `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`; }

// ------------------------------------------------------------------ the laptop's screen
// modes: off | boot | browser (typing the address) | site (the Pulsebox home: the bar, the logo, "What do you want to
// play?", a shelf of games; hover/cursor/click) | menu (Flop Hoops' own menu) | game (Flop Hoops as it really looks,
// drawn from the game's draw code: the gym, the stick players, the scoreboard, the rule banner) | results
export const SHELF = ["Turbo Laps", "Tiny Tee", "Flop Hoops", "Penalty Shootout", "Spin Rally", "Brick Blitz", "Fruit Frenzy", "Axe Spin"];
const GCOL = { "Turbo Laps": ["#ff8a3d", "#3a1606"], "Tiny Tee": ["#5adf6a", "#0a3a16"], "Flop Hoops": ["#ff7a1a", "#1a2a48"], "Penalty Shootout": ["#3dff7a", "#06301a"], "Spin Rally": ["#3de0ff", "#062a3a"], "Brick Blitz": ["#ff5fa2", "#2a0a3a"], "Fruit Frenzy": ["#ffd23d", "#3a2a06"], "Axe Spin": ["#ff5a3d", "#3a0e06"] };
export class LaptopScreen {
  constructor() { this.w = 1280; this.h = 800; this.c = canvas(this.w, this.h); this.g = this.c.getContext("2d"); this.texture = ctex(this.c); }
  draw(s = {}) {
    const g = this.g, W = this.w, H = this.h, mode = s.mode || "off"; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textAlign = "left"; g.textBaseline = "alphabetic";
    if (mode === "off") { g.fillStyle = "#08090c"; g.fillRect(0, 0, W, H); }
    else if (mode === "boot") { const k = clamp(s.k ?? 1); const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#3a5ad8"); gr.addColorStop(1, "#8a4ad8"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalAlpha = k; g.fillStyle = "#ffffff"; g.font = "800 96px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Hello!", W / 2, H / 2 - 20); g.font = "700 34px Nunito, sans-serif"; g.fillText("Merry Christmas, Owen", W / 2, H / 2 + 60); g.globalAlpha = 1; }
    else if (mode === "browser" || mode === "site") this.site(g, W, H, s);
    else if (mode === "menu") { flopCourt(g, W, H, s); flopMenu(g, W, H, s); }
    else if (mode === "game") { flopCourt(g, W, H, s); flopPlay(g, W, H, s); }
    if (s.cursor) cursor(g, s.cursor[0] * W, s.cursor[1] * H, s.click);
    if (s.dim) { g.fillStyle = `rgba(0,0,0,${s.dim})`; g.fillRect(0, 0, W, H); }
    this.texture.needsUpdate = true;
  }
  site(g, W, H, s) {
    g.fillStyle = "#0a0c12"; g.fillRect(0, 0, W, H);
    // the browser bar
    g.fillStyle = "#1b1e2a"; g.fillRect(0, 0, W, 70); ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(28 + i * 26, 35, 9, 0, TAU); g.fill(); });
    g.fillStyle = "#0e1018"; rr(g, 120, 14, W - 150, 42, 21); g.fill(); const url = "box.pulseform.org", n = s.mode === "browser" ? Math.floor(clamp(s.type ?? 1) * url.length) : url.length;
    g.fillStyle = "#e8ecff"; g.font = "600 26px Inter, sans-serif"; g.textBaseline = "middle"; g.fillText(url.slice(0, n), 148, 36); if (s.mode === "browser" && (s.t * 2 % 1) < 0.6) { const w = g.measureText(url.slice(0, n)).width; g.fillRect(150 + w, 20, 3, 32); }
    if (s.mode === "browser") { g.fillStyle = "#14161e"; g.fillRect(0, 70, W, H - 70); if ((s.type ?? 0) >= 1) { g.fillStyle = "#c6ff3d"; g.fillRect(0, 70, W * clamp(s.load ?? 0), 5); } return; }
    // the site header: the logo, nav, the account chip
    const hy = 118; g.fillStyle = "#c6ff3d"; rr(g, 30, hy - 30, 60, 60, 14); g.fill(); g.fillStyle = "#0a0c12"; const ix = 44, iy = hy - 16; g.fillRect(ix, iy, 32, 10); g.fillRect(ix, iy + 12, 11, 8); g.fillRect(ix + 21, iy + 12, 11, 8); g.fillRect(ix, iy + 22, 32, 10);
    g.font = "700 50px 'Chakra Petch', sans-serif"; g.fillStyle = "#eef1f8"; g.fillText("PULSE", 106, hy + 2); g.fillStyle = "#c6ff3d"; g.fillText("BOX", 106 + g.measureText("PULSE").width, hy + 2);
    g.font = "700 24px Barlow, Inter, sans-serif"; g.fillStyle = "#8d95ab"; ["Games", "Leaderboard", "Elite"].forEach((t2, i) => g.fillText(t2, 560 + i * 170, hy + 2));
    g.fillStyle = "#1d2231"; rr(g, W - 190, hy - 26, 160, 52, 26); g.fill(); g.fillStyle = "#eef1f8"; g.fillText("Owen", W - 150, hy + 2); g.fillStyle = "#ff7a1a"; g.beginPath(); g.arc(W - 168, hy + 1, 10, 0, TAU); g.fill();
    // the finder: "What do you want to play?"
    g.font = "700 64px 'Chakra Petch', sans-serif"; g.fillStyle = "#eef1f8"; g.fillText("WHAT DO YOU WANT TO ", 34, 228); const w1 = g.measureText("WHAT DO YOU WANT TO ").width; g.save(); g.shadowColor = "rgba(198,255,61,.5)"; g.shadowBlur = 22; g.fillStyle = "#c6ff3d"; g.fillText("PLAY?", 34 + w1, 228); g.restore();
    g.font = "600 28px Barlow, Inter, sans-serif"; g.fillStyle = "#8d95ab"; g.fillText("Free games. No downloads. Pick a topic or just type what you feel like playing.", 36, 284);
    // the shelf of game cards (scrolls left as the cursor moves)
    const cw = 300, ch = 330, gap = 26, x0 = 34 - (s.scroll ?? 0), y0 = 330;
    SHELF.forEach((name, i) => { const x = x0 + i * (cw + gap), hov = s.hover === i, [a, b] = GCOL[name] || ["#888", "#222"]; if (x > W + 20 || x + cw < -20) return;
      g.save(); g.translate(x + cw / 2, y0 + ch / 2); const sc = hov ? 1.06 : 1; g.scale(sc, sc); g.translate(-cw / 2, -ch / 2);
      g.fillStyle = "#161a26"; rr(g, 0, 0, cw, ch, 18); g.fill(); g.save(); rr(g, 0, 0, cw, 210, [18, 18, 0, 0]); g.clip(); const gr = g.createLinearGradient(0, 0, cw, 210); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, cw, 210); thumb(g, name, cw, 210); g.restore();
      g.fillStyle = "#eef1f8"; g.font = "700 30px 'Chakra Petch', sans-serif"; g.fillText(name.toUpperCase(), 20, 250); g.fillStyle = "#8d95ab"; g.font = "600 22px Barlow, Inter, sans-serif"; g.fillText(["Racing", "Sports · Golf", "Sports · 2 players", "Sports", "Sports", "Arcade", "Arcade", "Arcade"][i], 20, 288);
      g.strokeStyle = hov ? "#c6ff3d" : "#2a3144"; g.lineWidth = hov ? 6 : 2; rr(g, 0, 0, cw, ch, 18); g.stroke(); g.restore(); });
  }
}
function cursor(g, x, y, click) { g.save(); g.translate(x, y); const s = 2.2 * (click ? 0.88 : 1); g.scale(s, s); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 26); g.lineTo(7, 20); g.lineTo(12, 31); g.lineTo(16, 29); g.lineTo(11, 18); g.lineTo(19, 18); g.closePath(); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#000"; g.stroke(); g.restore(); }
// little cartoon thumbnails for the shelf cards
function thumb(g, name, w, h) {
  g.save(); g.lineWidth = 5; g.strokeStyle = "#141420"; g.lineJoin = "round";
  if (name === "Flop Hoops") { g.fillStyle = "#e8aa66"; g.fillRect(0, h * 0.72, w, h); g.fillStyle = "#3a4050"; g.fillRect(w * 0.8, h * 0.2, 10, h * 0.55); g.fillStyle = "rgba(220,240,255,.8)"; g.fillRect(w * 0.76, h * 0.14, 12, 60); g.fillStyle = "#ff5a1a"; g.fillRect(w * 0.62, h * 0.32, 60, 7);
    for (const [x, c, a] of [[0.3, "#ff7a1a", 0.3], [0.5, "#29a8ff", -0.4]]) { g.save(); g.translate(w * x, h * 0.72); g.rotate(a); g.fillStyle = c; g.fillRect(-12, -80, 24, 50); g.fillStyle = "#f0c090"; g.beginPath(); g.arc(0, -96, 16, 0, TAU); g.fill(); g.stroke(); g.restore(); }
    g.fillStyle = "#f07020"; g.beginPath(); g.arc(w * 0.55, h * 0.25, 15, 0, TAU); g.fill(); g.stroke(); }
  else if (name === "Turbo Laps") { g.strokeStyle = "#4a4a50"; g.lineWidth = 40; g.beginPath(); g.ellipse(w / 2, h / 2 + 10, w * 0.36, h * 0.28, 0, 0, TAU); g.stroke(); for (const [x, y, c] of [[0.3, 0.3, "#ffd23f"], [0.7, 0.75, "#ff4d6d"]]) { g.fillStyle = c; g.fillRect(w * x - 18, h * y - 10, 36, 20); } }
  else if (name === "Tiny Tee") { g.fillStyle = "#3fa04a"; g.beginPath(); g.ellipse(w / 2, h * 0.7, w * 0.45, h * 0.3, 0, 0, TAU); g.fill(); g.fillStyle = "#1d1b1f"; g.beginPath(); g.ellipse(w * 0.66, h * 0.62, 12, 6, 0, 0, TAU); g.fill(); g.fillStyle = "#ff4d6d"; g.fillRect(w * 0.66, h * 0.3, 4, 60); g.fillRect(w * 0.66, h * 0.3, 30, 18); g.fillStyle = "#fff"; g.beginPath(); g.arc(w * 0.3, h * 0.72, 10, 0, TAU); g.fill(); }
  else { g.globalAlpha = 0.35; g.fillStyle = "#fff"; g.font = `400 ${h * 0.8}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name[0], w / 2, h * 0.52); g.globalAlpha = 1; }
  g.restore();
}

// ------------------------------------------------------------------ Flop Hoops on the laptop (from flop-hoops.js's own drawing)
// the game's frame is 1280 x 720; here it's scaled into the 1280 x 800 screen (letterboxed top and bottom)
const FD = "'Luckiest Guy', Impact, sans-serif", FB = "Nunito, system-ui, sans-serif", COLT = [["#ff7a1a", "#7a2a0a", "#ffd23f"], ["#29a8ff", "#0a2a5a", "#e8f4ff"]];
function flopCourt(g, W, H, s) {
  g.fillStyle = "#0a0c18"; g.fillRect(0, 0, W, H); g.save(); g.translate(0, 40); const FLOOR = 610, ice = s.ice, t = s.t || 0;
  const wall = g.createLinearGradient(0, 0, 0, FLOOR); wall.addColorStop(0, "#121a36"); wall.addColorStop(0.45, "#1e2c5a"); wall.addColorStop(1, "#30478a"); g.fillStyle = wall; g.fillRect(0, 0, 1280, FLOOR);
  const CROWD = ["#ff7a1a", "#29a8ff", "#ffd23f", "#e8e8e8", "#ff5fa2", "#7ad86a", "#9a6aff"];
  for (let row = 0; row < 4; row++) { const y = 96 + row * 34; for (let i = -2; i < 96; i++) { const x = i * 14 + (row % 2) * 7, h = (i * 7 + row * 13) % 17; g.globalAlpha = 0.55 + row * 0.15; g.fillStyle = CROWD[h % 7]; g.fillRect(x - 5, y - 4, 11, 14); g.fillStyle = "#e0b088"; g.beginPath(); g.arc(x, y - 9, 4.6, 0, 7); g.fill(); } }
  g.globalAlpha = 1; g.fillStyle = "#0a0e20"; g.fillRect(0, 226, 1280, 14); g.fillStyle = "#ffd23f"; g.fillRect(0, 238, 1280, 3);
  for (let i = 0; i < 8; i++) { const x = 90 + i * 160; g.fillStyle = COLT[i % 2][0]; g.beginPath(); g.moveTo(x - 22, 241); g.lineTo(x + 22, 241); g.lineTo(x, 286); g.fill(); }
  const adY = FLOOR - 46; g.fillStyle = "#0a0c18"; g.fillRect(0, adY, 1280, 46); const ads = ["FLOP HOOPS", "PULSEBOX", "SLAM CITY", "BOING", "HOOP DREAMS"], off = (t * 30) % 260;
  g.save(); g.beginPath(); g.rect(0, adY + 4, 1280, 38); g.clip(); for (let i = -1; i < 7; i++) { const x = i * 260 - off + 20; g.fillStyle = i % 2 ? "#14306a" : "#5a1a0a"; g.fillRect(x, adY + 4, 252, 38); g.font = `24px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = i % 2 ? "#7ac8ff" : "#ffb07a"; g.fillText(ads[(i + 10) % 5], x + 126, adY + 24); } g.restore();
  const fl = g.createLinearGradient(0, FLOOR, 0, 720); fl.addColorStop(0, ice ? "#d8f2ff" : "#e8aa66"); fl.addColorStop(1, ice ? "#8ac8f0" : "#b0702e"); g.fillStyle = fl; g.fillRect(0, FLOOR, 1280, 110);
  g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(0, FLOOR, 1280, 4);
  for (const [team, hx, dir] of [[0, 1150, 1], [1, 130, -1]]) { const back = hx + dir * 48, pole = hx + dir * 96; g.fillStyle = "#3a4050"; g.fillRect(pole - 9, 240, 18, FLOOR - 240); g.fillStyle = COLT[1 - team][0]; g.fillRect(pole - 16, FLOOR - 120, 32, 120);
    g.fillStyle = "#3a4050"; g.fillRect(Math.min(pole, back), 250, Math.abs(pole - back), 10); g.fillStyle = "rgba(220,240,255,.45)"; g.fillRect(back - 8, 172, 16, 150); g.strokeStyle = "#f4f6fa"; g.lineWidth = 3; g.strokeRect(back - 8, 172, 16, 150);
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2; for (let i = 0; i <= 6; i++) { const x0 = hx - 34 + i * 34 / 3, x1 = hx - 18.7 + i * 18.7 / 3; g.beginPath(); g.moveTo(x0, 300); g.lineTo(x1, 354); g.stroke(); }
    g.fillStyle = "#e8501a"; g.fillRect(hx - 39, 295, 78, 10); }
  g.restore();
}
// a stick player the game's way: legs, shorts, jersey with the number, the head with a headband, one swinging arm
function flopPlayer(g, p) {
  const [c, dark, light] = COLT[p.team], L = 120 * (p.s || 1), s = p.s || 1, a = p.a || 0, ux = Math.sin(a), uy = -Math.cos(a), face = p.team ? -1 : 1;
  const sh = { x: p.x + ux * L * 0.78, y: p.y + uy * L * 0.78 }, head = { x: p.x + ux * (L + 14 * s), y: p.y + uy * (L + 14 * s) }, aa = a + Math.PI - face * (0.35 + (p.arm || 0) * 2.6), hand = { x: sh.x + Math.sin(aa) * 58 * s, y: sh.y - Math.cos(aa) * 58 * s };
  const hip = { x: p.x + ux * L * 0.32, y: p.y + uy * L * 0.32 }, mid = { x: p.x + ux * L * 0.45, y: p.y + uy * L * 0.45 }; g.lineCap = "round";
  const line = (A, B, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(A.x, A.y); g.lineTo(B.x, B.y); g.stroke(); };
  for (const k of [-1, 1]) line(hip, { x: p.x + k * 10 * s, y: p.y }, 12 * s + 5, "#141420"); line(hip, mid, 35 * s, "#141420"); line(mid, sh, 37 * s, "#141420"); line(sh, hand, 16 * s, "#141420");
  for (const k of [-1, 1]) line(hip, { x: p.x + k * 10 * s, y: p.y }, 12 * s, "#f0b888"); line(hip, mid, 30 * s, dark); line(mid, sh, 32 * s, c);
  g.fillStyle = "#141420"; g.beginPath(); g.arc(head.x, head.y, 18.5 * s, 0, 7); g.fill(); g.fillStyle = p.team ? "#c88a5a" : "#f0c090"; g.beginPath(); g.arc(head.x, head.y, 16 * s, 0, 7); g.fill(); g.fillStyle = light; g.fillRect(head.x - 16 * s, head.y - 8 * s, 32 * s, 5 * s);
  line(sh, hand, 11 * s, p.team ? "#c88a5a" : "#f0c090");
  return hand;
}
function flopBall(g, b) { g.save(); g.translate(b.x, b.y); const r = b.r || 20; if (b.beach) { for (let i = 0; i < 6; i++) { g.fillStyle = ["#ff4a4a", "#fff", "#3a8aff", "#fff", "#ffd23f", "#fff"][i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.fill(); } }
  else { g.fillStyle = "#f07020"; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = "#5a2a0a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r); g.lineTo(0, r); g.stroke(); } g.restore(); }
function flopScore(g, s) { const sc = s.score || [0, 0], two = s.two;
  g.fillStyle = "#0a0c18"; rr(g, 496, 4, 288, 66, 14); g.fill(); g.fillStyle = "#1a1e34"; rr(g, 500, 8, 280, 58, 12); g.fill(); g.fillStyle = COLT[0][0]; rr(g, 510, 16, 110, 42, 8); g.fill(); g.fillStyle = COLT[1][0]; rr(g, 660, 16, 110, 42, 8); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `34px ${FD}`; g.fillStyle = "#fff"; g.fillText(String(sc[0]), 565, 40); g.fillText(String(sc[1]), 715, 40); g.font = `16px ${FD}`; g.fillStyle = "#9fb0d0"; g.fillText("to 5", 640, 40);
  g.font = `22px ${FD}`; g.textAlign = "right"; g.fillStyle = COLT[0][0]; g.fillText(two ? "P1  (W)" : "YOU", 420, 40); g.textAlign = "left"; g.fillStyle = COLT[1][0]; g.fillText(two ? "P2  (↑)" : "CPU", 860, 40); }
function flopPlay(g, W, H, s) {
  g.save(); g.translate(0, 40); (s.players || []).forEach((p) => flopPlayer(g, p)); if (s.ball) flopBall(g, s.ball); flopScore(g, s);
  if (s.banner) { g.globalAlpha = clamp(s.bannerA ?? 1); g.fillStyle = "rgba(10,14,30,.9)"; rr(g, 390, 250, 500, 120, 18); g.fill(); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `48px ${FD}`; g.fillStyle = "#ffd23f"; g.fillText(s.banner[0].toUpperCase(), 640, 296); g.font = `800 20px ${FB}`; g.fillStyle = "#fff"; g.fillText(s.banner[1], 640, 340); g.globalAlpha = 1; }
  if (s.big) { g.textAlign = "center"; g.textBaseline = "middle"; g.font = `90px ${FD}`; g.lineJoin = "round"; g.lineWidth = 12; g.strokeStyle = "#141420"; g.strokeText(s.big[0], 640, 200); g.fillStyle = s.big[1]; g.fillText(s.big[0], 640, 200); }
  if (s.over) { g.fillStyle = "rgba(6,8,18,.78)"; g.fillRect(0, -40, 1280, 800); g.fillStyle = "#161a2e"; rr(g, 340, 170, 600, 330, 28); g.fill(); g.strokeStyle = "#ff7a1a"; g.lineWidth = 4; g.stroke(); g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `64px ${FD}`; g.fillStyle = "#ffd23f"; g.fillText(s.over[0], 640, 250); g.font = `800 26px ${FB}`; g.fillStyle = "#fff"; g.fillText(s.over[1], 640, 320); g.fillText(s.over[2], 640, 358); g.fillStyle = "#ff7a1a"; rr(g, 520, 410, 240, 64, 32); g.fill(); g.fillStyle = "#fff"; g.font = `30px ${FD}`; g.fillText("PLAY AGAIN", 640, 444); }
  g.restore();
}
function flopMenu(g, W, H, s) {
  g.save(); g.translate(0, 40); g.fillStyle = "rgba(10,14,30,.55)"; g.fillRect(0, -40, 1280, 800); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.font = `110px ${FD}`; g.lineWidth = 14; g.strokeStyle = "#1a1a2a"; g.strokeText("FLOP HOOPS", 640, 150); g.fillStyle = "#ffd23f"; g.fillText("FLOP HOOPS", 640, 150);
  g.font = `800 24px ${FB}`; g.fillStyle = "#fff"; g.fillText("One button. Floppy players. Random rules.", 640, 236);
  for (const [k, y, col, txt] of [["cpu", 380, "#ff7a1a", "1 PLAYER  vs  CPU"], ["two", 496, "#29a8ff", "2 PLAYERS  ·  ONE DEVICE"]]) { const hv = s.hover === k; g.fillStyle = "rgba(0,0,0,.35)"; rr(g, 340, y + 6, 600, 96, 18); g.fill(); g.fillStyle = col; rr(g, 340, y + (hv ? 3 : 0), 600, 96, 18); g.fill(); if (hv) { g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.stroke(); }
    g.font = `38px ${FD}`; g.fillStyle = "#fff"; g.fillText(txt, 640, y + 48 + (hv ? 3 : 0)); }
  g.restore();
}
export { flopPlayer, flopBall, COLT };
