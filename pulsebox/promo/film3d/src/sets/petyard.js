// PETYARD: the low-poly backyard of PET LAB (early-2000s console style: faceted props, small Nearest textures, coloured haze). Merge Monsters calls its board a backyard
// (merge-monsters.html line 772, the "Big Backyard" trophy for unlocking every board space), so here the board IS the
// backyard: a raised wooden deck with 5 x 3 studded grass pads (START_CELLS 15, COLS 5, line 700), and three more rows
// that can pop in at the front (up to MAX_CELLS 30). Around it: a bright sky with blocky clouds, a grass baseplate, the
// kid's blocky house, a picket fence, blocky trees and hedges, flower beds, a doghouse and a mailbox. Each pad has a
// glowing frame (yellow: merge target, as the game highlights twins while you drag; red: no room). Cube particles
// (instanced, coloured) for merge bursts and egg shells are shared pieces the film fills each frame.
import * as THREE from "three";
import { canvas, ctex, V, rng } from "./kit.js";
import { pixTex, lam, cone, blob, prism } from "../films/pet-lab/lp.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.65, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);   // sits on y
let ramp = null;
const softRamp = () => { if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.46 + 0.5 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp; };
const toonTex = (t, o = {}) => new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), ...o });
// the game's bouncy pop-in
export const popK = (a) => { if (a == null || a < 0) return 0; const k = a / 0.5; if (k >= 1) return 1; return 1 - Math.cos(k * 9) * Math.exp(-k * 5) * (1 - k); };

function skyTex() {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#3a8cff"); gr.addColorStop(0.6, "#74c4ff"); gr.addColorStop(1, "#d0f0ff"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#d0f0ff"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 17; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 0; k++) { const cx = r() * Wd, cy = Hd * (0.14 + r() * 0.28), w = 90 + r() * 170, h = 22 + r() * 18;
    for (const ox of [0, -Wd, Wd]) { const x = cx + ox; g.fillStyle = "#bcdcf6"; g.fillRect(x - w / 2, cy + h * 0.6, w, h * 0.7); g.fillStyle = "#ffffff"; g.fillRect(x - w / 2, cy, w, h * 1.1); g.fillRect(x - w * 0.3, cy - h * 0.8, w * 0.5, h); g.fillRect(x - w * 0.05, cy - h * 1.4, w * 0.3, h * 0.8); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function plateTex(base, line, stud, cells = 4, studs = true) {
  const c = canvas(512, 512), g = c.getContext("2d"), n = 512 / cells; g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (studs) for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { const x = i * n + n / 2, y = j * n + n / 2; g.fillStyle = line; g.beginPath(); g.arc(x + 3, y + 4, n * 0.28, 0, TAU); g.fill(); g.fillStyle = stud; g.beginPath(); g.arc(x, y, n * 0.28, 0, TAU); g.fill(); }
  g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * n, 0); g.lineTo(i * n, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * n); g.lineTo(512, i * n); g.stroke(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// the board: cell i (0..29) sits at col i % 5, row floor(i / 5); row 0 is the back row, rows 3-5 are the extra rows
export const CELL = 1.7, PAD_TOP = 0.66, DECK_W = 5 * CELL + 0.7;
export const cellPos = (i) => V(((i % 5) - 2) * CELL, PAD_TOP, (Math.floor(i / 5) - 1) * CELL);

export function createPetYard() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.2); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd4eaff, 0x6aa84a, 0.8), amb = new THREE.AmbientLight(0xfff4ec, 0.6); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xa8d4ff, 40, 200); scene.background = skyTex();
  const sunDir = V(0.38, 0.8, 0.5).normalize();
  const world = new THREE.Group(); scene.add(world);
  const keep = [];

  // ---- the ground: a gently faceted terrain (flat inside the fence), a 32 px grass texture read Nearest
  { const t = pixTex(32, 32, (g, w, h) => { g.fillStyle = "#62c84c"; g.fillRect(0, 0, w, h); let q = 5; const r = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
      for (let i = 0; i < 70; i++) { g.fillStyle = ["#58bd44", "#6fd258", "#52b13f", "#7ad962"][i % 4]; g.fillRect(Math.floor(r() * w), Math.floor(r() * h), 2, 2); } }, [120, 120]);
    const geo = new THREE.PlaneGeometry(500, 500, 70, 70); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position; let q = 9; const rr = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), d = Math.max(Math.abs(x) - 14, z < 0 ? -z - 12 : z - 10, 0); pa.setY(i, d > 0 ? Math.min(d * 0.08, 2.5) * (0.4 + rr()) - 0.02 : -0.02); }
    const gg = geo.toNonIndexed(); gg.computeVertexNormals(); const m = lam("#ffffff", { map: t }); m.userData.lp = true; keep.push(m);
    const gr = mesh(gg, m, 0, 0, 0, false); gr.userData.noInk = true; world.add(gr); }

  // ---- the board: one deck strip per row (so a row can pop in), a grass pad per cell, a frame per pad
  const woodT = (a, b) => pixTex(32, 16, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let y = 3; y < h; y += 5) g.fillRect(0, y, w, 1); g.fillRect(9, 0, 1, 3); g.fillRect(22, 8, 1, 5); g.fillRect(4, 13, 1, 3); });
  const deckM = lam("#ffffff", { map: woodT("#d0904f", "#a8703a") }), deck2 = lam("#ffffff", { map: woodT("#bb7c40", "#94602c") }), rimM = lam("#8a5428", { map: woodT("#9a6232", "#7a4a22") });
  const padTex = (base, line, hi) => { const t = pixTex(16, 16, (g, w, h) => { g.fillStyle = line; g.fillRect(0, 0, w, h); g.fillStyle = base; g.fillRect(1, 1, w - 2, h - 2); g.fillStyle = hi; for (const [x, y] of [[3, 4], [10, 2], [6, 9], [12, 11], [2, 13], [9, 6]]) g.fillRect(x, y, 1, 2); }); const m = lam("#ffffff", { map: t }); keep.push(m); return m; };
  const padA = padTex("#8ee66a", "#5fb846", "#b2f590"), padB = padTex("#7cd85c", "#56ad3f", "#a2ec80"), padSide = lam("#5aa844");
  [deckM, deck2, rimM, padSide].forEach((m) => (m.userData.lp = true));
  const rows = [], pads = [], frames = [];
  const frameMat = () => std("#ffe23a", 0.5, { emissive: "#ffcc00", emissiveIntensity: 0.6 });
  for (let r = 0; r < 6; r++) {
    const g = new THREE.Group(), z = (r - 1) * CELL; g.position.set(0, 0, z); world.add(g); rows.push(g);
    // planks across the row, a darker rim at the sides (and at the back / front edge)
    for (let k = 0; k < 4; k++) g.add(bx(DECK_W, 0.42, CELL / 4 - 0.04, k % 2 ? deckM : deck2, 0, 0, -CELL / 2 + (k + 0.5) * CELL / 4));
    for (const sx of [-1, 1]) g.add(bx(0.5, 0.5, CELL, rimM, sx * (DECK_W / 2 + 0.25), 0, 0));
    for (let c = 0; c < 5; c++) {
      const i = r * 5 + c, x = (c - 2) * CELL, top = (r + c) % 2 ? padA : padB;
      const p = mesh(new THREE.BoxGeometry(1.5, 0.24, 1.5), [padSide, padSide, top, padSide, padSide, padSide], x, 0.42 + 0.12, 0); g.add(p); pads[i] = p; top.userData.lp = true;
      const fm = frameMat(), f = new THREE.Group(); f.position.set(x, 0.66, 0);
      for (const [w, d, fx, fz] of [[1.62, 0.1, 0, 0.77], [1.62, 0.1, 0, -0.77], [0.1, 1.62, 0.77, 0], [0.1, 1.62, -0.77, 0]]) { const b = mesh(new THREE.BoxGeometry(w, 0.08, d), fm, fx, 0.04, fz, false); b.userData.noInk = true; f.add(b); }
      f.visible = false; f.userData.mat = fm; g.add(f); frames[i] = f;
    }
  }
  // back and front edge rims of the 3-row board (the front one moves with the last shown row)
  const backRim = bx(DECK_W + 1, 0.5, 0.5, rimM, 0, 0, -CELL * 1.5 - 0.25); world.add(backRim);
  const frontRim = bx(DECK_W + 1, 0.5, 0.5, rimM, 0, 0, CELL * 1.5 + 0.25); world.add(frontRim);
  // rows shown: 3 (the start) up to 6; k = pop of the newest row
  const setRows = (n = 3, pops = {}) => { rows.forEach((g, r) => { const k = r < 3 ? 1 : pops[r] != null ? popK(pops[r]) : r < n ? 1 : 0; g.visible = k > 0.001; g.scale.set(1, Math.max(0.001, k), Math.max(0.001, k)); });
    let last = 2; for (let r = 3; r < 6; r++) if (rows[r].visible) last = r; frontRim.position.z = (last - 1) * CELL + CELL / 2 + 0.25; };
  const frame = (i, col = null, k = 1) => { const f = frames[i]; if (!f) return; f.visible = !!col && k > 0; if (!f.visible) return; const m = f.userData.mat, t = m.userData.toon || m; t.color.set(col); t.emissive.set(col); t.emissiveIntensity = 0.55 * k; };
  const framesOff = () => frames.forEach((f) => (f.visible = false));

  // ---- the yard around it
  const r = rng(41);
  const leafA = std("#3fbf4a"), leafB = std("#5ad35a"), trunk = std("#8a5a32");
  const pineA = std("#2f9e4a"), pineB = std("#3cb354");
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = r() * TAU; g.add(prism(0.22, 0.3, 1.8, 5, trunk, 0, 0.9, 0));
    if (r() > 0.45) { g.add(cone(1.6, 2.2, 6, pineA, 0, 2.2, 0)); g.add(cone(1.2, 1.8, 6, pineB, 0, 3.3, 0)); g.add(cone(0.75, 1.4, 5, pineA, 0, 4.3, 0)); }
    else { const b1 = blob(1.45, r() > 0.5 ? leafA : leafB, 0, 2.7, 0); b1.scale.y = 0.85; g.add(b1); g.add(blob(0.95, leafB, 0.7, 3.4, 0.3)); g.add(blob(0.85, leafA, -0.7, 2.4, -0.4)); }
    world.add(g); return g; };
  for (let i = 0; i < 80; i++) { const a = r() * TAU, R = 30 + r() * 60, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.9 - 10; if (z > 10 && Math.abs(x) < 40) continue; tree(x, z, 0.9 + r() * 0.8); }
  for (const sx of [-1, 1]) for (let z = -14; z <= 4; z += 5 + r() * 2) tree(sx * (15 + r() * 3), z, 1 + r() * 0.3);
  const hillC = ["#4fb846", "#5ec552", "#47aa40"].map((c) => std(c, 0.9));
  for (let i = 0; i < 12; i++) { const a = -Math.PI * 0.12 - r() * Math.PI * 0.76, R = 140 + r() * 80, x = Math.cos(a) * R, z = Math.sin(a) * R, s = 20 + r() * 30;
    const h = blob(s * 0.8, hillC[i % 3], x, -s * 0.25, z, 1); h.scale.set(1.3, 0.55, 0.9); world.add(h); }
  // low-poly clouds: clusters of white facets in the sky (unfogged)
  { const cm = new THREE.MeshLambertMaterial({ color: "#ffffff", flatShading: true, emissive: "#c8dcff", emissiveIntensity: 0.45, fog: false }); cm.userData.lp = true;
    for (let i = 0; i < 16; i++) { const a = -Math.PI * 0.05 - r() * Math.PI * 0.9, R = 170 + r() * 60, g = new THREE.Group(); g.position.set(Math.cos(a) * R, 38 + r() * 40, Math.sin(a) * R); g.lookAt(0, g.position.y, 0);
      for (let k = 0; k < 4; k++) { const c = blob(6 + r() * 5, cm, (k - 1.5) * 8 + r() * 3, r() * 3, 0); c.scale.set(1.3, 0.7, 0.8); c.castShadow = false; g.add(c); } world.add(g); } }
  // the kid's house (behind the board): walls, a stepped red roof, a door, windows with frames, a chimney
  { const g = new THREE.Group(); g.position.set(0, 0, -15); world.add(g);
    const wallT = pixTex(32, 32, (q, w, h) => { q.fillStyle = "#ffe6b0"; q.fillRect(0, 0, w, h); q.fillStyle = "#efcf92"; for (let y = 3; y < h; y += 4) q.fillRect(0, y, w, 1); }, [6, 2.4]);
    const roofT = pixTex(32, 32, (q, w, h) => { q.fillStyle = "#e8513c"; q.fillRect(0, 0, w, h); q.fillStyle = "#b8382a"; for (let y = 0; y < h; y += 6) { q.fillRect(0, y + 5, w, 1); for (let x = (y / 6) % 2 ? 0 : 4; x < w; x += 8) q.fillRect(x, y, 1, 6); } }, [6, 3]);
    const wall = lam("#ffffff", { map: wallT }), roof = lam("#ffffff", { map: roofT }), roof2 = std("#c8402e"), win = std("#9ee0ff", 0.3), wf = std("#ffffff"), door = std("#8a4a2a"); wall.userData.lp = roof.userData.lp = true;
    g.add(bx(16, 6.4, 6, wall)); g.add(bx(16.6, 0.4, 6.6, roof2, 0, 6.2, 0));
    { const rg = new THREE.CylinderGeometry(3.8, 3.8, 17.4, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); g.add(mesh(rg, roof, 0, 6.4 + 1.9, 0)); }
    g.add(bx(1.2, 2.6, 1.2, std("#b86a4a"), 4.6, 8.4, -1.2));
    g.add(bx(2.0, 3.4, 0.2, door, 0, 0, 3.02)); g.add(bx(0.24, 0.24, 0.1, std("#ffd23f"), 0.6, 1.6, 3.14)); g.add(bx(2.8, 0.3, 1.2, std("#d8dce6"), 0, 0, 3.4));
    for (const x of [-5.2, -2.6, 2.6, 5.2]) { g.add(bx(1.9, 1.9, 0.14, wf, x, 2.6, 3.02)); g.add(bx(1.5, 1.5, 0.16, win, x, 2.8, 3.04)); g.add(bx(0.12, 1.5, 0.18, wf, x, 2.8, 3.05)); g.add(bx(2.1, 0.22, 0.4, std("#ff8fb0"), x, 2.4, 3.12)); }
    for (const x of [-7.4, 7.4]) for (let k = 0; k < 3; k++) g.add(bx(0.8, 0.8, 0.8, k % 2 ? leafA : leafB, x + (k - 1) * 0.6, 0, 3.6)); }
  // a white picket fence at the back of the yard and down the sides
  const white = std("#f6f2e8");
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(L / 0.6), g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) { g.add(bx(0.18, 1.0, 0.12, white, i * 0.6, 0, 0)); g.add(bx(0.1, 0.1, 0.1, white, i * 0.6, 1.0, 0)); } g.add(bx(L, 0.12, 0.08, white, L / 2, 0.7, 0.07)); g.add(bx(L, 0.12, 0.08, white, L / 2, 0.32, 0.07)); world.add(g); };
  fence(-12, -9.5, -1.6, -9.5); fence(1.6, -9.5, 12, -9.5); fence(-12, -9.5, -12, 7); fence(12, -9.5, 12, 7);
  // a stone path from the house to the board
  { const st = std("#d8dce6"), st2 = std("#c4c9d4"); for (let k = 0; k < 4; k++) world.add(bx(1.6, 0.1, 1.1, k % 2 ? st : st2, (k % 2 ? 0.2 : -0.2), 0, -11.2 + k * 1.6)); }
  // a doghouse (right) and a mailbox (left back), hedges, flower beds, an egg crate stack
  const PROPS = {};
  { const g = new THREE.Group(); g.position.set(8.4, 0, -5.6); g.rotation.y = -0.5; world.add(g); PROPS.dog = g; const w = std("#ff8a5a"), rf = std("#6a7ad8");
    g.add(bx(2.6, 2.0, 2.6, w)); g.add(bx(3.0, 0.5, 3.0, rf, 0, 2.0, 0)); g.add(bx(2.2, 0.5, 2.6, rf, 0, 2.5, 0)); g.add(bx(1.2, 0.5, 2.4, rf, 0, 3.0, 0)); g.add(bx(1.0, 1.3, 0.1, std("#2a2030"), 0, 0, 1.31)); g.add(bx(1.4, 0.4, 0.1, std("#ffd23f"), 0, 2.0, 1.52)); }
  { const g = new THREE.Group(); g.position.set(-9.2, 0, -7.6); world.add(g); g.add(bx(0.2, 1.3, 0.2, std("#8a5a32"))); g.add(bx(0.7, 0.6, 1.0, std("#4a8ae8"), 0, 1.3, 0)); g.add(bx(0.06, 0.5, 0.14, std("#e8413c"), 0.38, 1.6, 0.2)); PROPS.mail = g; }
  const soil = std("#7a4a2a"), rimS = std("#c9c2b4"), leaf = std("#2f9e3a"), petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff", "#ff9a3c", "#9a7aff"].map((c) => std(c, 0.5));
  const bed = (n, seed) => { const g = new THREE.Group(), w = n * 0.55 + 0.3; g.add(bx(w + 0.2, 0.3, 1.1, rimS, 0, 0, 0)); g.add(bx(w, 0.32, 0.9, soil, 0, 0.02, 0));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + 0.42 + i * 0.55 + (j ? 0.2 : 0), z = j ? 0.2 : -0.2, h = 0.3 + ((i * 7 + j * 3 + seed) % 5) * 0.05; g.add(bx(0.08, h, 0.08, leaf, x, 0.33, z)); { const f = blob(0.17, petals[(i * 2 + j + seed) % 6], x, 0.42 + h, z); f.scale.y = 0.75; g.add(f); } g.add(bx(0.22, 0.1, 0.14, leaf, x + 0.12, 0.3 + h * 0.4, z)); }
    return g; };
  const hedge = (n) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const b = blob(0.62 + (i % 2) * 0.08, i % 2 ? leafA : leafB, i * 0.95, 0.5, 0); b.scale.y = 0.85; b.rotation.y = i; g.add(b); } return g; };
  const eggCrate = () => { const g = new THREE.Group(), wd = std("#c98a4e"), wd2 = std("#a86a34"), egg = std("#fff6e2"), sp = std("#e2a86a");
    for (let k = 0; k < 2; k++) { const c = new THREE.Group(); c.position.set(k * 0.3, k * 0.9, k * 0.1); c.rotation.y = k * 0.25; g.add(c); c.add(bx(1.6, 0.8, 1.2, wd)); for (const y of [0.15, 0.55]) c.add(bx(1.64, 0.1, 1.24, wd2, 0, y, 0));
      for (let e = 0; e < 3; e++) { c.add(bx(0.34, 0.38, 0.34, egg, -0.45 + e * 0.45, 0.8, (e % 2) * 0.2 - 0.1)); c.add(bx(0.24, 0.16, 0.24, egg, -0.45 + e * 0.45, 1.16, (e % 2) * 0.2 - 0.1)); c.add(bx(0.1, 0.1, 0.03, sp, -0.4 + e * 0.45, 0.95, (e % 2) * 0.2 + 0.08)); } }
    return g; };
  const yard = new THREE.Group(); world.add(yard);   // the low props round the board (the film hides the front ones for the bigger board)
  const front = new THREE.Group(); world.add(front);
  const place = (grp, o, x, z, yaw = 0) => { o.position.set(x, 0, z); o.rotation.y = yaw; grp.add(o); return o; };
  place(front, bed(6, 0), -2.6, 4.1, 0); place(front, bed(5, 2), 3.2, 4.3, 0.06); place(front, hedge(3), -7.6, 3.9, 0.2); place(front, hedge(3), 6.2, 4.0, -0.2);
  place(front, bed(4, 3), 0.2, 6.0, -0.05); place(front, bed(3, 4), -5.6, 6.2, 0.25); place(front, bed(3, 1), 5.8, 6.3, -0.25);
  place(yard, eggCrate(), 6.6, 0.4, -0.4); place(yard, bed(4, 5), -6.8, -2.6, Math.PI / 2); place(yard, hedge(4), -7.2, -6.2, Math.PI / 2 + 0.1); place(yard, bed(3, 2), 6.8, -2.8, -Math.PI / 2);

  // ---- cube particles (merge bursts, egg shells), coloured per instance
  const cubeM = std(0xffffff, 0.55, { emissive: "#000000" }); const cubes = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.11), cubeM, 800); cubes.count = 0; cubes.frustumCulled = false; scene.add(cubes);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const cubeP = { clear() { cubes.count = 0; }, add(p, rx = 0, ry = 0, rz = 0, s = 1, col = "#ffffff") { if (cubes.count >= 800) return; _q.setFromEuler(_e.set(rx, ry, rz)); _m.compose(p, _q, _s.set(s, s, s)); cubes.setMatrixAt(cubes.count, _m); cubes.setColorAt(cubes.count, _c.set(col)); cubes.count++; },
    done() { cubes.instanceMatrix.needsUpdate = true; if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true; } };
  cubeP.add(V(0, -50, 0)); cubeP.clear(); cubeP.done();

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  setRows(3);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.3, radius: 0.5, threshold: 0.93 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, world, keep, pads, frames, frame, framesOff, setRows, rows, yard, front, PROPS, cubeP, popK };
}
