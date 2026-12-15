// SLICETOWN: the blocky world of SLICE TYCOON, made to be cel-shaded (celshade.js). A bright sky with blocky clouds; a
// big grass baseplate with a soft grid; the player's raised tycoon plot (a lighter studded plate with a stone rim) with a
// road loop round it; blocky trees, stepped hills and a few blocky houses beyond. In the middle of the plot, the game's
// big pizza on a pedestal (tap it for coins). Every building the film buys is built here from boxes, one group each, in
// Pizza Empire's own list (pizza-empire.html BUILDINGS): Slice Kid stands, Pizza Grandma's cottage, Brick Ovens, Delivery
// Scooters, the Pizzeria, a Food Truck, the Tomato Farm, the Dough Factory, Pizza Towers, the Pizza Blimp and the Pizza
// Rocket. Each pops in (the game's bouncy pop) or poofs out. Coins (instanced), cube debris, smoke puffs, the golden
// topping (a shiny glowing pepperoni) and the franchise stars are shared pieces the film fills each frame.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.65, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);   // sits on y
const cyl = (r, h, mat, x = 0, y = 0, z = 0, seg = 24) => mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y + h / 2, z);
// the clean look's soft toon ramp (as celshade.js), for the few materials that keep a sharp texture (the ground grid, signs)
let ramp = null;
const softRamp = () => { if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.46 + 0.5 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp; };
const toonTex = (t, o = {}) => new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), ...o });
export const popK = (a) => { if (a == null || a < 0) return 0; const k = a / 0.6; if (k >= 1) return 1; return 1 - Math.cos(k * 9) * Math.exp(-k * 5) * (1 - k); };   // pizza-empire.html popScale

// a sign: big outlined letters on a coloured board (canvas, kept sharp)
export function signMat(text, bg, fg = "#ffffff", w = 1024, h = 256, px = 150) {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, h * 0.86, w, h * 0.14);
  g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.16; g.strokeStyle = "#1d1b1f"; g.strokeText(text, w / 2, h * 0.5); g.fillStyle = fg; g.fillText(text, w / 2, h * 0.5);
  const t = ctex(c); return toonTex(t);
}

function skyTex() {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#2f8fff"); gr.addColorStop(0.6, "#6cc0ff"); gr.addColorStop(1, "#c8ecff"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#c8ecff"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  // blocky clouds: stacks of white rectangles with a soft blue underside
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 30; k++) { const cx = r() * Wd, cy = Hd * (0.16 + r() * 0.26), w = 90 + r() * 170, h = 22 + r() * 18;
    for (const ox of [0, -Wd, Wd]) { const x = cx + ox; g.fillStyle = "#b8d8f4"; g.fillRect(x - w / 2, cy + h * 0.6, w, h * 0.7); g.fillStyle = "#ffffff"; g.fillRect(x - w / 2, cy, w, h * 1.1); g.fillRect(x - w * 0.3, cy - h * 0.8, w * 0.5, h); g.fillRect(x - w * 0.05, cy - h * 1.4, w * 0.3, h * 0.8); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
// a plate texture: a soft grid with a round stud in every cell (a toon material keeps it sharp)
function plateTex(base, line, stud, cells = 4, studs = true) {
  const c = canvas(512, 512), g = c.getContext("2d"), n = 512 / cells; g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (studs) for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { const x = i * n + n / 2, y = j * n + n / 2; g.fillStyle = line; g.beginPath(); g.arc(x + 3, y + 4, n * 0.28, 0, TAU); g.fill(); g.fillStyle = stud; g.beginPath(); g.arc(x, y, n * 0.28, 0, TAU); g.fill(); }
  g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * n, 0); g.lineTo(i * n, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * n); g.lineTo(512, i * n); g.stroke(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export const PLOT = { x0: -20, x1: 20, z0: -21, z1: 15 }, ROAD = { x: 23, z0: -24, z1: 18, w: 3.2 };

export function createSliceTown() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6aa84a, 0.75), amb = new THREE.AmbientLight(0xfff4ec, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xc8ecff, 120, 520); scene.background = skyTex();
  const sunDir = V(0.42, 0.78, 0.46).normalize();
  const world = new THREE.Group(); scene.add(world);
  const keep = [];   // materials celShade must leave alone (sharp textures)

  // ---- the ground: grass baseplate everywhere, the raised plot, its stone rim, the road loop
  { const t = plateTex("#5cc84a", "#4fb440", "#6ad658", 2, false); t.repeat.set(200, 200); const m = toonTex(t); keep.push(m);
    const gr = mesh(new THREE.PlaneGeometry(800, 800), m, 0, 0, 0, false); gr.rotation.x = -Math.PI / 2; gr.userData.noInk = true; world.add(gr); }
  { const w = PLOT.x1 - PLOT.x0, d = PLOT.z1 - PLOT.z0, t = plateTex("#7ddc5e", "#68c64c", "#90e870", 2); t.repeat.set(w / 2, d / 2);
    const top = toonTex(t); keep.push(top); const side = std("#5aa844");
    const p = mesh(new THREE.BoxGeometry(w, 0.3, d), [side, side, top, side, side, side], (PLOT.x0 + PLOT.x1) / 2, 0.15, (PLOT.z0 + PLOT.z1) / 2, false); world.add(p);
    // stone rim blocks
    const rim = std("#c9ced8"), rim2 = std("#b4bac6"); let i = 0;
    for (let x = PLOT.x0; x < PLOT.x1; x += 2) for (const z of [PLOT.z0, PLOT.z1]) world.add(bx(2, 0.5, 0.6, i++ % 2 ? rim : rim2, x + 1, 0, z));
    for (let z = PLOT.z0; z < PLOT.z1; z += 2) for (const x of [PLOT.x0, PLOT.x1]) world.add(bx(0.6, 0.5, 2, i++ % 2 ? rim : rim2, x, 0, z + 1)); }
  // the road loop (a dark strip with yellow dashes), round the plot
  const roadM = std("#4a4e5a", 0.9), dashM = std("#ffd23f", 0.6), walkM = std("#e2e4ea", 0.8);
  { const { x, z0, z1, w } = ROAD;
    for (const sx of [-x, x]) { world.add(bx(w, 0.06, z1 - z0 + w, roadM, sx, 0, (z0 + z1) / 2)); for (let z = z0 + 1; z < z1; z += 3) world.add(bx(0.22, 0.08, 1.4, dashM, sx, 0, z)); }
    for (const sz of [z0, z1]) { world.add(bx(2 * x - w, 0.06, w, roadM, 0, 0, sz)); for (let xx = -x + 2; xx < x - 1; xx += 3) world.add(bx(1.4, 0.08, 0.22, dashM, xx, 0, sz)); }
    // a pavement edge outside the road
    for (const sx of [-1, 1]) world.add(bx(0.7, 0.18, z1 - z0 + w + 1.4, walkM, sx * (x + w / 2 + 0.35), 0, (z0 + z1) / 2));
    for (const sz of [z0 - w / 2 - 0.35, z1 + w / 2 + 0.35]) world.add(bx(2 * x + w + 1.4, 0.18, 0.7, walkM, 0, 0, sz)); }
  // the road path for things driving round (clockwise seen from above), u in [0,1)
  const loop = (() => { const { x, z0, z1 } = ROAD, pts = [[-x, z1], [x, z1], [x, z0], [-x, z0]], L = [], tot = []; let acc = 0;
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(l); tot.push(acc); acc += l; }
    return (u, lane = 0) => { let d = ((u % 1) + 1) % 1 * acc, i = 0; while (i < 3 && d > tot[i] + L[i]) i++; const a = pts[i], b = pts[(i + 1) % 4], k = (d - tot[i]) / L[i], dx = (b[0] - a[0]) / L[i], dz = (b[1] - a[1]) / L[i];
      return { p: V(a[0] + (b[0] - a[0]) * k + dz * lane, 0, a[1] + (b[1] - a[1]) * k - dx * lane), yaw: Math.atan2(dx, dz) }; }; })();

  // ---- beyond: blocky trees, stepped hills, a few blocky houses
  const r = rng(31);
  const leafA = std("#3fbf4a"), leafB = std("#5ad35a"), trunk = std("#8a5a32");
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.add(bx(0.6, 1.6, 0.6, trunk)); g.add(bx(2.4, 1.4, 2.4, r() > 0.5 ? leafA : leafB, 0, 1.5, 0)); g.add(bx(1.6, 1.0, 1.6, r() > 0.5 ? leafB : leafA, 0, 2.9, 0)); world.add(g); return g; };
  for (let i = 0; i < 90; i++) { const a = r() * TAU, R = 34 + r() * 60, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.9 - 6; if (z > 18 && Math.abs(x) < 46) continue; tree(x, z, 0.9 + r() * 0.8); }
  // a hedge of trees right behind the plot and along the sides, near the road
  for (let x = -30; x <= 30; x += 5 + r() * 2) tree(x, -30 - r() * 3, 1 + r() * 0.4);
  for (const sx of [-1, 1]) for (let z = -24; z <= 16; z += 6 + r() * 2) tree(sx * (29 + r() * 3), z, 0.9 + r() * 0.4);
  const hillC = ["#4fb846", "#5ec552", "#47aa40"].map((c) => std(c, 0.9));
  for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.1 - r() * Math.PI * 0.8, R = 150 + r() * 80, x = Math.cos(a) * R, z = Math.sin(a) * R, s = 20 + r() * 30;
    for (let k = 0; k < 4; k++) world.add(bx(s * (1 - k * 0.22), s * 0.18, s * (1 - k * 0.22) * 0.8, hillC[(i + k) % 3], x, k * s * 0.18, z)); }
  const houseC = ["#ff8a5a", "#ffd25a", "#8ac8ff", "#ff9ad0", "#b8f07a"];
  for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.15 - (i / 9) * Math.PI * 0.7, R = 60 + (i % 3) * 14, x = Math.cos(a) * R, z = Math.sin(a) * R - 10, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a - Math.PI / 2;
    g.add(bx(5, 4, 5, std(houseC[i % 5]))); g.add(bx(5.6, 1.2, 5.6, std("#c8463a"), 0, 4, 0)); g.add(bx(4, 1, 4, std("#c8463a"), 0, 5.2, 0)); g.add(bx(1.2, 2, 0.2, std("#6a4228"), 0, 0, 2.5)); world.add(g); }

  // ---- the big pizza on its pedestal (the game's tap target) in the front middle of the plot
  const PZ = V(0, 0.3, 3.2), pizza = new THREE.Group(), pizzaTilt = new THREE.Group();
  { const ped = new THREE.Group(); ped.position.copy(PZ); world.add(ped);
    ped.add(bx(3.6, 0.5, 3.6, std("#d8dce6"))); ped.add(bx(3.0, 0.9, 3.0, std("#e8412c"), 0, 0.5, 0)); ped.add(bx(3.2, 0.12, 3.2, std("#ffd23f"), 0, 1.4, 0));
    pizza.position.set(0, 2.35, 0); pizza.scale.setScalar(0.8); pizza.userData.s = 0.8; ped.add(pizza); pizza.add(pizzaTilt); pizzaTilt.rotation.x = 1.05;
    const crust = mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.32, 40), std("#e0a050")); pizzaTilt.add(crust);
    const cheese = mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.36, 40), std("#ffd35a")); pizzaTilt.add(cheese);
    const pep = std("#d8392b"), basil = std("#3fae49"), mush = std("#f2e2c4");
    const rr = rng(5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rr() * 0.4, d = 0.45 + (i % 3) * 0.38; pizzaTilt.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 18), pep, Math.cos(a) * d, 0.21, Math.sin(a) * d)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5, d = 0.9 + (i % 2) * 0.35; const b = mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), i % 2 ? basil : mush, Math.cos(a) * d, 0.21, Math.sin(a) * d); b.rotation.y = a; pizzaTilt.add(b); }
    pizzaTilt.add(mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), basil, 0, 0.21, 0)); }
  // squash / spin like the game's pizza (sq: squash amount, rot: spin)
  const pizzaPose = (sq = 0, rot = 0) => { const k = pizza.userData.s; pizza.scale.set(k * (1 + sq * 0.12), k * (1 - sq * 0.12), k * (1 + sq * 0.12)); pizzaTilt.rotation.y = rot; };
  const pizzaTop = () => pizza.localToWorld(V(0, 0.4, 0.8));

  // ---- the buildings (each a group that can pop in / poof out)
  const B = {}, list = [];
  const add = (id, g, x, z, yaw = 0, y = 0) => { g.position.set(x, y, z); g.rotation.y = yaw; g.userData.home = V(x, y, z); g.visible = false; world.add(g); B[id] = g; list.push(g); return g; };
  const awning = (w, d, cols, y) => { const g = new THREE.Group(), n = 6; for (let i = 0; i < n; i++) { const s = bx(w / n, 0.18, d, std(cols[i % 2]), -w / 2 + (i + 0.5) * w / n, y, 0); s.rotation.x = 0.28; s.castShadow = false; g.add(s); } return g; };
  // a Slice Kid's stand: a little counter, a striped awning on posts, a pizza box, a menu board
  const stand = () => { const g = new THREE.Group(); g.add(bx(2.6, 1.1, 1.0, std("#ffcf4a"), 0, 0, 0.5)); g.add(bx(2.8, 0.14, 1.2, std("#ffffff"), 0, 1.1, 0.5));
    for (const sx of [-1, 1]) g.add(bx(0.14, 3.4, 0.14, std("#e8e8ee"), sx * 1.25, 0, 0.0)); const a = awning(2.9, 1.6, ["#e8412c", "#ffffff"], 3.3); a.position.z = 0.35; g.add(a);
    g.add(bx(0.7, 0.1, 0.7, std("#f2e2c4"), -0.6, 1.24, 0.5)); g.add(bx(0.62, 0.06, 0.62, std("#ffd35a"), -0.6, 1.34, 0.5)); for (const [dx, dz] of [[-0.15, -0.1], [0.12, 0.12], [0.1, -0.15]]) g.add(bx(0.12, 0.04, 0.12, std("#d8392b"), -0.6 + dx, 1.4, 0.5 + dz));
    g.add(bx(0.06, 0.9, 0.6, std("#3b2419"), 1.45, 0.6, 1.0)); return g; };
  for (let i = 0; i < 12; i++) add("stand" + i, stand(), 0, 0);
  // Pizza Grandma's cottage: pink walls, a stepped roof, a round window, a door, a chimney with a flower box
  { const g = new THREE.Group(); g.add(bx(4.2, 3, 3.6, std("#f7a8c4"))); g.add(bx(4.8, 0.6, 4.2, std("#a8483c"), 0, 3, 0)); g.add(bx(3.8, 0.6, 3.4, std("#b8584a"), 0, 3.6, 0)); g.add(bx(2.6, 0.6, 2.4, std("#a8483c"), 0, 4.2, 0));
    g.add(bx(0.7, 1.6, 0.7, std("#c8c8d0"), 1.3, 3.6, -0.6)); g.add(bx(1.0, 1.7, 0.15, std("#7a4a2a"), -0.8, 0, 1.82)); g.add(bx(1.0, 0.9, 0.1, std("#bfe6ff"), 0.9, 1.2, 1.82)); g.add(bx(1.2, 0.3, 0.3, std("#7a4a2a"), 0.9, 0.9, 1.92));
    for (let k = 0; k < 4; k++) g.add(bx(0.18, 0.2, 0.18, std(["#ff5a7a", "#ffd23f"][k % 2]), 0.45 + k * 0.3, 1.2, 2.0)); add("gran", g, 0, 0); }
  // Brick Ovens: a stepped brick dome with a glowing mouth and a chimney
  const ovenM = std("#e8643c"), ovenD = std("#c8502c");
  const oven = () => { const g = new THREE.Group(); g.add(bx(2.8, 1.0, 2.6, std("#b8b0a8"))); g.add(bx(2.4, 0.8, 2.2, ovenM, 0, 1.0, 0)); g.add(bx(1.9, 0.6, 1.7, ovenD, 0, 1.8, 0)); g.add(bx(1.2, 0.5, 1.1, ovenM, 0, 2.4, 0));
    const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: "#ffb02e", toneMapped: false })); fire.position.set(0, 1.4, 1.12); fire.userData.noInk = true; g.add(fire);
    g.add(bx(0.5, 1.4, 0.5, std("#8a8f9a"), 0.5, 2.6, -0.4)); return g; };
  for (let i = 0; i < 4; i++) add("oven" + i, oven(), 0, 0);
  // the Pizzeria: a real shop (tables out front, an awning, a big sign)
  { const g = new THREE.Group(); g.add(bx(7, 4.6, 5, std("#fff4dc"))); g.add(bx(7.4, 0.6, 5.4, std("#e8412c"), 0, 4.6, 0)); g.add(bx(1.6, 2.4, 0.2, std("#7a4a2a"), 0, 0, 2.52));
    for (const sx of [-1, 1]) g.add(bx(1.8, 1.4, 0.12, std("#bfe6ff"), sx * 2.3, 1.0, 2.52));
    const a = awning(7.2, 1.8, ["#3fae49", "#ffffff"], 3.0); a.position.z = 2.9; g.add(a);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 1.55), signMat("PIZZERIA", "#e8412c")); sign.position.set(0, 5.95, 2.71); sign.userData.noInk = true; g.add(bx(6.5, 1.75, 0.3, std("#3b2419"), 0, 5.05, 2.55)); g.add(sign); g.userData.sign = sign;
    for (const sx of [-1, 1]) { g.add(cyl(0.6, 0.08, std("#ffffff"), sx * 2.2, 0.95, 4.3)); g.add(bx(0.14, 0.95, 0.14, std("#3b2419"), sx * 2.2, 0, 4.3)); for (const dz of [-1, 1]) g.add(bx(0.5, 0.5, 0.5, std("#e8412c"), sx * 2.2 + dz * 0.9, 0, 4.3)); }
    add("shop", g, 0, 0); }
  // the Food Truck
  { const g = new THREE.Group(), y = std("#ffd23f"); g.add(bx(2.2, 2.0, 4.4, y, 0, 0.5, -0.3)); g.add(bx(2.2, 1.3, 1.4, y, 0, 0.5, 2.5)); g.add(bx(2.0, 0.7, 0.1, std("#bfe6ff"), 0, 1.15, 3.21));
    g.add(bx(0.1, 1.0, 2.6, std("#3b2419"), 1.12, 1.2, -0.3)); g.add(bx(2.3, 0.3, 4.5, std("#e8412c"), 0, 2.5, -0.3));
    for (const [sx, sz] of [[-1, -1.6], [1, -1.6], [-1, 2.4], [1, 2.4]]) { const w = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), std("#2a2a34"), sx * 1.05, 0.42, sz); w.rotation.z = Math.PI / 2; g.add(w); }
    add("truck", g, 0, 0); }
  // Delivery Scooters (each with a little blue rider box shape added by the film)
  const scooter = () => { const g = new THREE.Group(), b = std("#3fb6ff"); g.add(bx(0.6, 0.5, 1.6, b, 0, 0.35, 0)); g.add(bx(0.5, 0.9, 0.2, b, 0, 0.5, 0.7)); g.add(bx(0.9, 0.12, 0.12, std("#2a2a34"), 0, 1.35, 0.7));
    g.add(bx(0.8, 0.7, 0.7, std("#e8412c"), 0, 0.85, -0.55)); for (const z of [-0.6, 0.7]) { const w = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 14), std("#2a2a34"), 0, 0.3, z); w.rotation.z = Math.PI / 2; g.add(w); }
    g.add(bx(0.5, 0.5, 0.5, std("#ffffff"), 0, 0.85, 0.05)); g.add(bx(0.55, 0.55, 0.55, std("#3fb6ff"), 0, 1.35, 0.05)); return g; };
  for (let i = 0; i < 6; i++) add("scoot" + i, scooter(), 0, 0);
  // the Tomato Farm: rows of green bushes with red cube tomatoes and a little red barn
  { const g = new THREE.Group(); g.add(bx(9, 0.2, 7, std("#8a5a32"))); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const x = -3.6 + j * 1.8, z = -2.4 + i * 1.6; g.add(bx(1.0, 0.8, 1.0, std("#3fae49"), x, 0.2, z)); g.add(bx(0.3, 0.3, 0.3, std("#ff3b2e"), x + 0.2, 0.8, z + 0.36)); g.add(bx(0.28, 0.28, 0.28, std("#ff3b2e"), x - 0.25, 0.55, z + 0.4)); }
    g.add(bx(3, 2.6, 2.4, std("#d8392b"), -2.4, 0, -5)); g.add(bx(3.4, 0.6, 2.8, std("#fff4dc"), -2.4, 2.6, -5)); add("farm", g, 0, 0); }
  // the Dough Factory: grey blocks, two tall chimneys with red bands, a conveyor of dough balls
  const factory = () => { const g = new THREE.Group(); g.add(bx(8, 5, 6, std("#9aa7b8"))); g.add(bx(8.2, 0.5, 6.2, std("#6f7a8a"), 0, 5, 0)); g.add(bx(4, 2.4, 4, std("#b4bfcc"), -1.4, 5.5, -0.4));
    for (const x of [1.6, 3.0]) { g.add(cyl(0.45, 7, std("#7b8494"), x, 5.5, -1.6, 12)); g.add(cyl(0.48, 0.6, std("#e8412c"), x, 11.5, -1.6, 12)); }
    for (let i = 0; i < 3; i++) g.add(bx(1.6, 1.4, 0.1, std("#fff3a0"), -2.6 + i * 2.6, 2.6, 3.02)); g.add(bx(2, 2.6, 0.12, std("#5a6270"), 0, 0, 3.03));
    g.add(bx(7, 0.3, 1.0, std("#3a3f4a"), 0, 0.8, 3.9)); for (let i = 0; i < 6; i++) g.add(bx(0.4, 0.3, 0.4, std("#f7e2b8"), -3 + i * 1.2, 1.1, 3.9)); return g; };
  for (let i = 0; i < 2; i++) add("fact" + i, factory(), 0, 0);
  // Pizza Towers: a tall teal skyscraper, lit windows in rows, a giant slice on top
  const tower = (hgt = 26) => { const g = new THREE.Group(), body = std("#5ad0c8"), win = std("#fff3a0", 0.5, { emissive: "#ffd86a", emissiveIntensity: 0.25 }), dark = std("#2d6e7a");
    g.add(bx(7, hgt, 7, body)); g.add(bx(7.4, 0.7, 7.4, dark, 0, hgt, 0)); g.add(bx(5, 2.2, 5, body, 0, hgt + 0.7, 0));
    for (let y = 2.2; y < hgt - 1; y += 2.0) for (const sx of [-2.2, -0.73, 0.73, 2.2]) { g.add(bx(1.0, 1.1, 0.1, (Math.floor(y * 3 + sx * 5) % 4) ? win : dark, sx, y, 3.52)); g.add(bx(0.1, 1.1, 1.0, (Math.floor(y * 7 + sx * 3) % 5) ? win : dark, 3.52, y, sx)); }
    g.add(bx(2.4, 3, 0.15, std("#3b2419"), 0, 0, 3.53));
    // the slice on top: a wedge (flat triangle prism) of crust and cheese with red cube pepperoni
    const sh = new THREE.Shape(); sh.moveTo(-2.4, 0); sh.lineTo(2.4, 0); sh.lineTo(0, 5.2); sh.closePath();
    const sl = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), std("#ffd35a")); sl.position.set(0, hgt + 3.1, -0.3); g.add(sl);
    g.add(bx(5.2, 0.8, 0.8, std("#e0a050"), 0, hgt + 2.9, 0)); for (const [x, y] of [[-0.9, 1.2], [0.8, 1.6], [0, 3.0]]) g.add(bx(0.7, 0.7, 0.25, std("#d8392b"), x, hgt + 3.1 + y, 0.32));
    return g; };
  add("tower0", tower(26), 0, 0); add("tower1", tower(32), 0, 0); add("tower2", tower(22), 0, 0);
  // the Pizza Blimp: a long pink balloon made of stepped boxes, fins, a gondola, a PIZZA banner
  { const g = new THREE.Group(), p = std("#ff8fb0"), p2 = std("#ff6f98"); g.add(bx(4, 3.6, 12, p, 0, -1.8, 0)); g.add(bx(3, 2.6, 14.6, p2, 0, -1.3, 0)); g.add(bx(4.6, 2.6, 9, p, 0, -1.3, 0)); g.add(bx(2, 1.6, 16, p2, 0, -0.8, 0));
    for (const [w, h, x, y] of [[0.3, 3, 0, 1.4], [4.6, 0.3, 0, -0.1]]) g.add(bx(w, h, 2.4, std("#ffd23f"), x, y - 0.6, -7.4));
    g.add(bx(1.6, 1.0, 3, std("#fff4dc"), 0, -2.9, 0.5)); for (let i = 0; i < 3; i++) g.add(bx(0.1, 0.5, 0.5, std("#bfe6ff"), 0.82, -2.7, -0.4 + i * 0.9));
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.75), signMat("PIZZA", "#ffd23f", "#e8412c")); ban.position.set(2.32, 0, 0); ban.rotation.y = Math.PI / 2; ban.userData.noInk = true; g.add(ban);
    const ban2 = ban.clone(); ban2.position.x = -2.32; ban2.rotation.y = -Math.PI / 2; g.add(ban2); add("blimp", g, 0, 0); }
  // the Pizza Rocket on its pad
  { const g = new THREE.Group(), w = std("#dfe6f0"), red = std("#e8412c"); g.add(bx(6, 0.6, 6, std("#8a8f9a"))); const r0 = new THREE.Group(); r0.position.y = 0.6; g.add(r0);
    r0.add(bx(2.2, 8, 2.2, w, 0, 0.8, 0)); r0.add(bx(1.6, 1.4, 1.6, red, 0, 8.8, 0)); r0.add(bx(0.9, 1.0, 0.9, red, 0, 10.2, 0)); r0.add(bx(0.4, 0.8, 0.4, red, 0, 11.2, 0));
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) r0.add(bx(sz ? 0.2 : 1.0, 2.2, sz ? 1.0 : 0.2, red, sx * 1.4, 0.4, sz * 1.4)); r0.add(cyl(0.6, 0.2, std("#bfe6ff"), 0, 5.8, 1.12, 14));
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.2, 12), new THREE.MeshBasicMaterial({ color: "#ffb02e", toneMapped: false })); fl.rotation.x = Math.PI; fl.position.y = -0.9; fl.userData.noInk = true; fl.visible = false; r0.add(fl);
    g.userData.rocket = r0; g.userData.flame = fl; add("rocket", g, 0, 0); }

  // where each building goes in the empire (and the second, bigger one)
  const SPOT = {
    stand0: [-3.4, -0.4, 0.25], stand1: [-6.9, 1.6, 0.3], stand2: [-10.2, 3.4, 0.35], stand3: [-13.6, 5.2, 0.4], stand4: [5.6, 8.8, -0.35], stand5: [9.2, 10.2, -0.4],
    stand6: [-16.6, -1, 0.9], stand7: [-16.6, -5, 1.2], stand8: [12.6, 11.4, -0.45], stand9: [-2.8, 7.8, 0.12], stand10: [0, 6.3, 0], stand11: [2.8, 7.8, -0.12],
    gran: [4.8, -1.8, -0.3], oven0: [8.6, 3.6, -0.5], oven1: [12, 0.2, -0.8], oven2: [-12.4, -2.4, 0.7], oven3: [15.2, -3.4, -1.1],
    shop: [-6.6, -7.2, 0.3], truck: [-21.4, -9, 0], farm: [-13.4, -15.4, 0.15], fact0: [8.6, -8.8, -0.35], fact1: [12.8, -17, -0.2],
    tower0: [0, -12.6, 0], tower1: [-6.2, -19, 0.15], tower2: [7, -19.6, -0.1], rocket: [15.6, -10.4, -0.3], blimp: [-4, 0, -6],
  };
  for (const [id, [x, z, yaw]] of Object.entries(SPOT)) if (B[id]) { B[id].position.set(x, 0.3, z); B[id].rotation.y = yaw; B[id].userData.home = B[id].position.clone(); }
  B.truck.position.y = 0; B.truck.userData.home.y = 0;
  // set every building: ages = { id: seconds since it appeared (pops in) }, gone = { id: seconds since it was sold (poofs) }
  const build = (ages = {}, gone = {}) => { for (const g of list) g.visible = false;
    for (const [id, a] of Object.entries(ages)) { const g = B[id]; if (!g || a == null || a < 0) continue; let s = popK(a); const gd = gone[id]; if (gd != null && gd >= 0) s *= Math.max(0, 1 - gd / 0.35) * (1 + 0.25 * Math.sin(Math.min(1, gd / 0.35) * Math.PI)); if (s <= 0.001) continue;
      g.visible = true; g.scale.set(s, s, s); } };

  // ---- coins (instanced, gold), cube debris, smoke puffs
  const coinGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.08, 20); coinGeo.rotateX(Math.PI / 2);
  const coinM = std("#ffcf2a", 0.3, { metalness: 0.4, emissive: "#ffb000", emissiveIntensity: 0.12 });
  const coins = new THREE.InstancedMesh(coinGeo, coinM, 900); coins.count = 0; coins.frustumCulled = false; coins.castShadow = true; scene.add(coins);
  const debrisM = std(0xffffff, 0.6); const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), debrisM, 600); debris.count = 0; debris.frustumCulled = false; scene.add(debris);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const pool = (im) => ({ clear() { im.count = 0; }, add(p, rx = 0, ry = 0, rz = 0, s = 1, col = null) { if (im.count >= im.instanceMatrix.count) return; _q.setFromEuler(_e.set(rx, ry, rz)); _m.compose(p, _q, _s.set(s, s, s)); im.setMatrixAt(im.count, _m); if (col) im.setColorAt(im.count, _c.set(col)); im.count++; },
    done() { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } });
  const coinP = pool(coins), debrisP = pool(debris); debrisP.add(V(0, -50, 0), 0, 0, 0, 1, "#ffffff"); debrisP.clear();
  const puffT = (() => { const c = canvas(64, 64), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(160,170,190,.9)"; g.stroke(); return ctex(c); })();
  const puffGeo = new THREE.BufferGeometry(); puffGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(400 * 3), 3)); puffGeo.setDrawRange(0, 0);
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({ size: 2.2, map: puffT, alphaTest: 0.5, sizeAttenuation: true, color: "#ffffff" })); puffs.frustumCulled = false; puffs.userData.noInk = true; scene.add(puffs);
  let pk = 0; const puffP = { clear() { pk = 0; puffGeo.setDrawRange(0, 0); }, add(p) { if (pk >= 400) return; puffGeo.attributes.position.setXYZ(pk++, p.x, p.y, p.z); }, done() { puffGeo.attributes.position.needsUpdate = true; puffGeo.setDrawRange(0, pk); } };

  // ---- the golden topping: a shiny glowing pepperoni with a soft glow (pizza-empire.html drawGolden)
  const golden = new THREE.Group(); { const gm = std("#ffd23f", 0.25, { metalness: 0.5, emissive: "#ffb000", emissiveIntensity: 0.45 });
    const d = mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.28, 32), gm); d.rotation.x = Math.PI / 2; golden.add(d);
    for (const [x, y] of [[-0.35, 0.25], [0.3, 0.32], [0.05, -0.35], [-0.38, -0.2], [0.42, -0.12]]) { const s = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12), std("#e0a000", 0.3, { metalness: 0.4 }), x, y, 0.16); s.rotation.x = Math.PI / 2; golden.add(s); }
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,220,90"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(4.6); golden.add(glow); golden.userData.glow = glow;
    golden.visible = false; scene.add(golden); }
  // ---- the franchise stars (pizza-empire.html .star: a five-point star)
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.42 : 1; i ? starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 1 }); starGeo.translate(0, 0, -0.15);
  const starM = std("#ffd23f", 0.3, { metalness: 0.35, emissive: "#ffb000", emissiveIntensity: 0.35 });
  const stars = [0, 1, 2, 3].map(() => { const s = mesh(starGeo, starM); s.visible = false; scene.add(s); return s; });

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, world, keep, B, list, SPOT, build, loop, pizza, pizzaPose, pizzaTop, PZ, coinP, debrisP, puffP, golden, stars, popK };
}
