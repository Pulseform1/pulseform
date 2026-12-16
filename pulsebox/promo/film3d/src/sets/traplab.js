// TRAP LAB's set: a blocky trap room floating high in a bright sky, built from boxes (the film's original look for a
// blocky-avatar world). Chaos Climb's traps acted out as one lab room, each with its warning, like the game:
//   cracked tan blocks over a spike pit (they shake, then fall)       x 2..5
//   a strip of floor with little holes (spikes pop out after a step)  x 7..11
//   a laser on a gantry (a thin dotted red line, then the beam)       x 14
//   a crusher with warning eyes and teeth (it shakes, then drops)     x 19
//   a dart vent with an eye (white idle, red when it sees you)        in the ledge face at x 23.5
//   on the ledge (top y = 1.1): a flag (grey and low; raised and yellow once saved) x 24.5, a green data chip x 25.7,
//   and the green EXIT door x 28.2
// Floor tops are y = 0 (the ledge y = 1.1); the course runs along +x, the back wall at z = -2.2, the open front at z = 2.
// Also: the poster on the back wall by the spawn pad, X marks where you fell (the game draws them too), blocky clouds,
// floating islands with blocky trees, and the lab tower rising off to the side.
import * as THREE from "three";
import { paintedSky } from "./celshade.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const basic = (color, o = {}) => new THREE.MeshBasicMaterial({ color, ...o });
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const INK = "#1d1b1f";
export const COL = { teal: "#4fb3a9", tealD: "#2c7a72", tealL: "#9fe0d6", floor: "#e9e2cf", floorD: "#cfc5ab", crack: "#d8b48a", crackD: "#b48a5e", hazard: "#ff5a5f", yellow: "#ffc93c", green: "#2bd99a", ink: INK };

export function createTrapLab() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 900);
  const sunDir = V(0.35, 0.85, 0.55).normalize();
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 200; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdfeeff, 0xc8d8c0, 0.5), amb = new THREE.AmbientLight(0xffffff, 0.6); scene.add(hemi, amb);
  scene.background = paintedSky("gold", { az: -2.1, el: 0.75 }); scene.fog = new THREE.Fog(0xcfe4f6, 60, 260);
  const focus = (p, rad = 14) => { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 60); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); };
  focus(V(10, 0, 0), 22);

  const box = (w, h, d, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o; };
  const M = { teal: std(COL.teal), tealD: std(COL.tealD), tealL: std(COL.tealL), floor: std(COL.floor), floorD: std(COL.floorD), crack: std(COL.crack), dark: std("#3b3550"), metal: std("#8f8ba6"), metalD: std("#5b5670"),
    red: std(COL.hazard), yellow: std(COL.yellow), stud: std("#f6f0e0"), studT: std("#7fd0c6"), white: std("#fbf8f0"), grass: std("#5ed36a"), dirt: std("#b8865a"), leaf: std("#3fbf5a"), leafL: std("#7fe06a"), trunk: std("#8a5a32") };

  // ------------------------------------------------------------------ the floor (y top = 0), split by the crack pit
  const floorSeg = (x0, x1, top = 0, z0 = -2.2, z1 = 2) => { const o = box(x1 - x0, 1.4, z1 - z0, M.floor, (x0 + x1) / 2, top - 0.7, (z0 + z1) / 2); const base = box(x1 - x0, 1.6, z1 - z0 - 0.2, M.teal, (x0 + x1) / 2, top - 2.2, (z0 + z1) / 2 - 0.1); return o; };
  floorSeg(-6, 2); floorSeg(5, 7); floorSeg(11, 23.5); floorSeg(23.5, 31, 1.1);
  // the holes strip: four tiles, each with a 4 x 3 grid of little holes and a bed of red spikes inside
  const holeTiles = []; for (let i = 0; i < 4; i++) { const x = 7.5 + i; const t = box(1, 1.4, 4.2, M.floorD, x, -0.7, -0.1); box(1, 1.6, 4.0, M.teal, x, -2.2, -0.2);
    const holes = new THREE.Group(); scene.add(holes); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.01, 12), basic("#2a2433")); h.position.set(x - 0.3 + a * 0.3, 0.006, -0.55 + b * 0.55); holes.add(h); }
    const sp = new THREE.Group(); scene.add(sp); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 4), M.red); s.rotation.y = Math.PI / 4; s.position.set(x - 0.3 + a * 0.3, 0, -0.55 + b * 0.55); s.castShadow = true; sp.add(s); }
    holeTiles.push({ tile: t, spikes: sp, x }); }
  const setPop = (i, k) => { const s = holeTiles[i].spikes; s.position.y = -0.24 + 0.46 * k; s.visible = k > 0.01; };
  holeTiles.forEach((_, i) => setPop(i, 0));
  // floor studs (instanced) on the walkable tops
  { const g = new THREE.CylinderGeometry(0.09, 0.09, 0.05, 14), pts = [];
    const area = (x0, x1, z0, z1, y = 0) => { for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) pts.push([x, y + 0.025, z]); };
    area(-6, 2, -2.2, 2); area(5, 7, -2.2, 2); area(11, 23.5, -2.2, 2); area(23.5, 31, -2.2, 2, 1.1);
    const im = new THREE.InstancedMesh(g, M.stud, pts.length), m4 = new THREE.Matrix4(); pts.forEach((p, i) => { m4.makeTranslation(...p); im.setMatrixAt(i, m4); }); im.receiveShadow = true; im.castShadow = false; scene.add(im); }
  // the front edge: a hazard-stripe trim band
  { const c = canvas(1024, 64), g = c.getContext("2d"); g.fillStyle = "#ffd23f"; g.fillRect(0, 0, 1024, 64); g.fillStyle = "#2a2433"; for (let x = -64; x < 1100; x += 128) { g.beginPath(); g.moveTo(x, 64); g.lineTo(x + 64, 0); g.lineTo(x + 128, 0); g.lineTo(x + 64, 64); g.fill(); }
    const t = ctex(c); t.wrapS = THREE.RepeatWrapping;
    const strip = (x0, x1, top) => { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set((x1 - x0) / 4, 1); const m = new THREE.MeshToonMaterial({ map: tt }); const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.26), m); o.position.set((x0 + x1) / 2, top - 0.2, 2.005); scene.add(o); };
    strip(-6, 2, 0); strip(5, 7, 0); strip(11, 23.5, 0); strip(23.5, 31, 1.1);
    const s2 = t.clone(); s2.needsUpdate = true; s2.repeat.set(1, 1); const o = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.26), new THREE.MeshToonMaterial({ map: s2 })); o.position.set(9, -0.2, 2.005); scene.add(o); }

  // ------------------------------------------------------------------ the crack pit: spikes at the bottom, three cracked blocks
  box(3, 0.4, 4.2, M.dark, 3.5, -2.0, -0.1);
  box(3, 2.2, 0.3, M.tealD, 3.5, -1.1, -2.15);
  const pitSpikes = new THREE.Group(); scene.add(pitSpikes);
  for (let x = 2.2; x < 5; x += 0.36) for (let z = -1.8; z < 1.9; z += 0.42) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.55, 4), M.red); s.rotation.y = Math.PI / 4; s.position.set(x, -1.55, z); s.castShadow = true; pitSpikes.add(s); }
  const crackTex = (() => { const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = "#d8b48a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#c29a6c"; g.fillRect(0, 200, 256, 56);
    g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(52, 0); g.lineTo(104, 92); g.lineTo(78, 156); g.moveTo(104, 92); g.lineTo(178, 118); g.lineTo(218, 196); g.moveTo(178, 118); g.lineTo(232, 70); g.stroke(); return ctex(c); })();
  const crackTop = new THREE.MeshToonMaterial({ map: crackTex }), crackSide = std(COL.crack);
  const cracks = [0, 1, 2].map((i) => { const g = new THREE.Group(); g.position.set(2.5 + i, -0.25, 0); scene.add(g);
    const o = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.5, 1.8), [crackSide, crackSide, crackTop, crackSide, crackTop, crackSide]); o.castShadow = o.receiveShadow = true; g.add(o); return g; });
  // crack state: k 0 = whole, (0, 1) shaking, >= 1 falling (fall = seconds since it let go)
  const setCrack = (i, shake = 0, fall = -1, t = 0) => { const g = cracks[i]; if (fall < 0) { g.visible = true; g.position.set(2.5 + i + Math.sin(t * 70 + i) * 0.03 * shake, -0.25 + Math.sin(t * 53 + i * 2) * 0.015 * shake, 0); g.rotation.set(0, 0, Math.sin(t * 47 + i) * 0.02 * shake); return; }
    const y = -0.25 - 4.9 * fall * fall - fall * 0.5; g.visible = y > -2.4; g.position.set(2.5 + i + fall * 0.2 * (i - 1), y, 0); g.rotation.set(fall * 1.2 * (i % 2 ? 1 : -1), 0, fall * 1.8 * (i - 1 || 0.6)); };
  const resetCracks = () => [0, 1, 2].forEach((i) => setCrack(i));

  // ------------------------------------------------------------------ the back wall: teal panels, pipes, lamps, the poster
  box(37, 6.5, 0.4, M.teal, 12.5, 2.0, -2.4);
  for (let x = -5; x < 31; x += 3) { box(2.6, 2.2, 0.1, M.tealL, x + 1.5, 3.6, -2.17); box(2.6, 1.6, 0.1, M.tealL, x + 1.5, 1.0, -2.17); }
  box(37, 0.35, 0.3, M.tealD, 12.5, 5.3, -2.1); box(37, 0.25, 0.2, M.tealD, 12.5, 2.35, -2.1);
  for (const [x0, x1, y] of [[-6, 6, 4.75], [12, 22, 4.75], [24, 31, 4.6]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.22, 0.22), M.metal); p.position.set((x0 + x1) / 2, y, -1.95); p.castShadow = true; scene.add(p); for (let x = x0 + 1; x < x1; x += 2.5) box(0.3, 0.32, 0.32, M.metalD, x, y, -1.95); }
  for (const x of [6.5, 12, 22.5]) { box(0.5, 0.3, 0.3, M.dark, x, 4.0, -2.05); const l = box(0.36, 0.18, 0.2, basic("#fff2b0"), x, 3.8, -1.98); l.castShadow = false; }
  // the poster: the game's own words
  const posterC = canvas(1024, 1280); { const g = posterC.getContext("2d"); g.fillStyle = "#f4ecd9"; g.fillRect(0, 0, 1024, 1280);
    g.strokeStyle = "rgba(120,150,160,.25)"; g.lineWidth = 2; for (let x = 0; x < 1024; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1280); g.stroke(); } for (let y = 0; y < 1280; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 26; g.strokeRect(13, 13, 998, 1254);
    g.fillStyle = "#ff5a5f"; g.fillRect(40, 40, 944, 190); g.strokeStyle = INK; g.lineWidth = 12; g.strokeRect(40, 40, 944, 190);
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.font = "400 84px Bungee, 'Luckiest Guy', sans-serif"; g.lineWidth = 16; g.strokeStyle = INK; g.strokeText("EVERY TRAP", 512, 104); g.fillStyle = "#fff"; g.fillText("EVERY TRAP", 512, 104); g.strokeText("WARNS YOU", 512, 186); g.fillText("WARNS YOU", 512, 186);
    g.fillStyle = INK; g.font = "400 112px Bungee, 'Luckiest Guy', sans-serif"; g.fillText("DIED?", 512, 330); g.font = "400 92px Bungee, 'Luckiest Guy', sans-serif"; g.fillText("LOOK AGAIN.", 512, 450);
    g.font = "400 70px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "#2c7a72"; g.fillText("THE CLUE", 512, 560); g.fillText("WAS THERE!", 512, 640);
    // the clue icons: cracks, little holes, a dotted wire, a flickering floor, a shaking block, a red eye
    const ic = (i, f) => { const x = 180 + (i % 3) * 332, y = 820 + Math.floor(i / 3) * 280; g.save(); g.translate(x, y); g.fillStyle = "#fffaf0"; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); g.roundRect(-130, -110, 260, 220, 26); g.fill(); g.stroke(); f(g); g.restore(); };
    ic(0, (g) => { g.fillStyle = "#d8b48a"; g.fillRect(-80, -60, 160, 120); g.strokeRect(-80, -60, 160, 120); g.lineWidth = 7; g.beginPath(); g.moveTo(-40, -60); g.lineTo(-5, -5); g.lineTo(-25, 40); g.moveTo(-5, -5); g.lineTo(45, 10); g.lineTo(60, 60); g.stroke(); });
    ic(1, (g) => { g.fillStyle = "#cfc5ab"; g.fillRect(-90, -20, 180, 70); g.strokeRect(-90, -20, 180, 70); g.fillStyle = INK; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-60 + k * 40, 2, 11, 6, 0, 0, 7); g.fill(); } });
    ic(2, (g) => { g.strokeStyle = "#ff3b3b"; g.lineWidth = 10; g.setLineDash([12, 16]); g.beginPath(); g.moveTo(0, -80); g.lineTo(0, 80); g.stroke(); g.setLineDash([]); g.fillStyle = "#4b4663"; g.strokeStyle = INK; g.lineWidth = 7; g.fillRect(-36, -96, 72, 40); g.strokeRect(-36, -96, 72, 40); });
    ic(3, (g) => { g.lineWidth = 7; g.fillStyle = "#8f75e6"; g.fillRect(-80, -30, 70, 70); g.strokeRect(-80, -30, 70, 70); g.setLineDash([12, 10]); g.strokeRect(10, -30, 70, 70); g.setLineDash([]); });
    ic(4, (g) => { g.lineWidth = 7; g.fillStyle = "#6a6582"; g.fillRect(-60, -70, 120, 90); g.strokeRect(-60, -70, 120, 90); g.fillStyle = "#ff3b3b"; g.beginPath(); g.arc(-22, -38, 10, 0, 7); g.arc(22, -38, 10, 0, 7); g.fill(); g.beginPath(); g.moveTo(-90, -20); g.lineTo(-76, -40); g.moveTo(90, -20); g.lineTo(76, -40); g.moveTo(-90, 10); g.lineTo(-76, -6); g.moveTo(90, 10); g.lineTo(76, -6); g.stroke(); });
    ic(5, (g) => { g.lineWidth = 7; g.fillStyle = "#4b4663"; g.fillRect(-70, -60, 140, 120); g.strokeRect(-70, -60, 140, 120); g.fillStyle = "#ff3b3b"; g.beginPath(); g.ellipse(0, -10, 44, 30, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(-10, -10, 14, 0, 7); g.fill(); }); }
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.75), basic(0xffffff, { map: ctex(posterC) })); poster.position.set(-1.6, 2.45, -1.93); scene.add(poster);
  const posterBack = box(2.4, 2.95, 0.12, M.dark, -1.6, 2.45, -2.0);
  const showPoster = (v) => { poster.visible = posterBack.visible = v; };

  // ------------------------------------------------------------------ the spawn pad
  const spawn = new THREE.Group(); spawn.position.set(-2.6, 0, 0); scene.add(spawn);
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.12, 32), std("#5ec4e8")); r.position.y = 0.06; r.castShadow = r.receiveShadow = true; spawn.add(r); const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.13, 32), basic("#c8f4ff")); r2.position.y = 0.07; spawn.add(r2); }
  const ringM = basic("#9ff", { transparent: true, opacity: 0, depthWrite: false }), ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 8, 40), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; spawn.add(ring);
  const setSpawn = (k) => { ringM.opacity = k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0; ring.scale.setScalar(0.6 + k * 0.9); ring.position.y = 0.15 + k * 1.0; };

  // ------------------------------------------------------------------ the laser gantry at x = 14
  const LX = 14; box(0.3, 3.9, 0.3, M.metalD, LX, 1.95, -1.9); box(0.32, 0.3, 4.0, M.metal, LX, 3.85, -0.05); box(0.3, 3.9, 0.3, M.metalD, LX, 1.95, 1.75);
  const emit = box(0.5, 0.42, 0.5, std("#4b4663"), LX, 3.5, 0); const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 16), basic("#7a2a3a")); lens.position.set(LX, 3.27, 0); scene.add(lens);
  const beamC = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.25, 10), basic("#fff0f0")); beamC.position.set(LX, 1.63, 0); scene.add(beamC);
  const beamG = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.25, 16, 1, true), basic("#ff3b4f", { transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); beamG.position.copy(beamC.position); scene.add(beamG);
  const dots = new THREE.Group(); scene.add(dots); const dotM = basic("#ff2a3a"); for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.06), dotM); d.position.set(LX, 0, 0); dots.add(d); }
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), basic("#ff3b4f", { transparent: true, opacity: 0.0, depthWrite: false })); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(LX, 0.06, 0); scene.add(floorGlow);
  // laser: 0 off, 1 warning (the dotted line), 2 firing
  const setLaser = (st, t = 0) => { beamC.visible = beamG.visible = st === 2; dots.visible = st === 1; floorGlow.material.opacity = st === 2 ? 0.7 : 0; lens.material.color.set(st === 2 ? "#ff3b3b" : st === 1 ? (Math.floor(t * 12) % 2 ? "#ffb13b" : "#ff3b3b") : "#7a2a3a");
    if (st === 1) dots.children.forEach((d, i) => { d.position.y = 3.2 - (((i / 14) + (t * 0.9) % (1 / 14)) * 3.2); });
    if (st === 2) { const w = 1 + Math.sin(t * 40) * 0.12; beamG.scale.set(w, 1, w); } };
  setLaser(0);

  // ------------------------------------------------------------------ the flag on the ledge at x = 24.5
  const flag = new THREE.Group(); flag.position.set(24.5, 1.1, -1.2); scene.add(flag);
  box(0.5, 0.12, 0.5, M.metalD, 0, 0.06, 0, flag); box(0.08, 2.1, 0.08, std("#2a2632"), 0, 1.05, 0, flag);
  const clothM = std("#bdb8cc"), cloth = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.04), clothM); cloth.castShadow = true; flag.add(cloth);
  const setFlag = (k, t = 0) => { cloth.position.set(0.42, 1.15 + 0.7 * k, 0); cloth.rotation.y = Math.sin(t * 6) * 0.12; (clothM.userData.toon || clothM).color.set(k > 0.5 ? COL.yellow : "#bdb8cc"); };
  setFlag(0);

  // ------------------------------------------------------------------ the crusher at x = 19
  const CX = 19; box(0.3, 4.6, 0.3, M.metalD, CX - 1.1, 2.3, -1.9); box(0.3, 4.6, 0.3, M.metalD, CX + 1.1, 2.3, -1.9); box(2.6, 0.4, 0.5, M.metal, CX, 4.6, -1.9);
  box(1.2, 0.5, 1.2, M.metalD, CX, 4.75, 0); box(2.7, 0.3, 0.3, M.metal, CX, 4.75, -1.0);
  const crusher = new THREE.Group(); scene.add(crusher);
  const rod = box(0.24, 3, 0.24, std("#9b97b0"), 0, 1.5, 0, crusher);
  const cb = box(1.5, 0.9, 1.5, std("#6a6582"), 0, 0.45, 0, crusher);
  const teethM = std("#ffd23f"), teeth = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.24, 4), teethM); s.rotation.set(Math.PI, Math.PI / 4, 0); s.position.set(-0.54 + a * 0.36, -0.12, -0.54 + b * 0.36); crusher.add(s); teeth.push(s); }
  const eyeM = basic("#ffe9a8"); for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), eyeM); e.position.set(sd * 0.25, 0.62, 0.756); crusher.add(e); const r = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.15, 16), basic(INK)); r.position.copy(e.position); r.position.z += 0.001; crusher.add(r); }
  // crusher: drop 0 = up (bottom at y 2.6), 1 = down on the floor; warn = shaking with red eyes and red teeth
  const setCrusher = (drop, warn = 0, t = 0) => { const sh = warn ? Math.sin(t * 80) * 0.04 : 0; crusher.position.set(CX + sh, 2.6 - 2.6 * drop, 0); rod.scale.y = 1 + drop * 2.6 / 3; rod.position.y = 1.5 + drop * 1.3;
    const red = warn || drop > 0.02; eyeM.color.set(red ? "#ff3b3b" : "#ffe9a8"); (teethM.userData.toon || teethM).color.set(red ? COL.hazard : "#ffd23f"); };
  setCrusher(0);

  // ------------------------------------------------------------------ the data chip over the ledge at x = 25.7
  const chip = new THREE.Group(); chip.position.set(25.7, 3.45, 0); scene.add(chip);
  box(0.4, 0.4, 0.1, std(COL.green), 0, 0, 0, chip); box(0.2, 0.2, 0.12, std("#1f1b2e"), 0, 0, 0, chip); box(0.07, 0.07, 0.13, basic("#b6ffe6"), -0.04, 0.04, 0, chip);
  for (let k = -1; k <= 1; k++) for (const [dx, dy, w, h] of [[k * 0.12, 0.25, 0.04, 0.1], [k * 0.12, -0.25, 0.04, 0.1], [0.25, k * 0.12, 0.1, 0.04], [-0.25, k * 0.12, 0.1, 0.04]]) box(w, h, 0.05, std("#1f1b2e"), dx, dy, 0, chip);
  const chipGlow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), basic("#50ffbe", { transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })); chip.add(chipGlow);
  const setChip = (vis, t = 0) => { chip.visible = vis; chip.rotation.y = Math.sin(t * 2) * 0.5; chip.position.y = 3.45 + Math.sin(t * 3) * 0.06; chipGlow.scale.setScalar(1 + Math.sin(t * 5) * 0.15); };

  // ------------------------------------------------------------------ the ledge face: the dart vent with its eye (faces -x)
  const vent = new THREE.Group(); vent.position.set(23.5, 0.5, 0); scene.add(vent);
  box(0.5, 0.9, 0.9, std("#4b4663"), -0.2, 0.05, 0, vent); box(0.12, 0.2, 0.3, std("#2a2640"), -0.48, -0.16, 0, vent);
  const ventEyeM = basic("#fffbe8"), ventEye = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), ventEyeM); ventEye.rotation.y = -Math.PI / 2; ventEye.position.set(-0.46, 0.2, 0); vent.add(ventEye);
  const ventRim = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.22, 20), basic(INK)); ventRim.rotation.y = -Math.PI / 2; ventRim.position.set(-0.461, 0.2, 0); vent.add(ventRim);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.07, 14), basic(INK)); pupil.rotation.y = -Math.PI / 2; pupil.position.set(-0.462, 0.2, 0); vent.add(pupil);
  const ventGlow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), basic("#ff3c3c", { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); ventGlow.rotation.y = -Math.PI / 2; ventGlow.position.set(-0.47, 0.2, 0); vent.add(ventGlow);
  const setVent = (seeing) => { ventEyeM.color.set(seeing ? "#ff3b3b" : "#fffbe8"); ventEye.scale.set(1, seeing ? 1 : 0.8, 1); ventGlow.material.opacity = seeing ? 0.45 : 0; };
  const dart = new THREE.Group(); scene.add(dart); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), std("#ffe9a8")); b.rotation.z = Math.PI / 2; b.castShadow = true; dart.add(b);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), std("#ffe9a8")); tip.rotation.z = Math.PI / 2; tip.position.x = -0.28; dart.add(tip); const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.16), M.red); fin.position.x = 0.2; dart.add(fin); }
  const setDart = (x) => { dart.visible = x != null; if (x != null) dart.position.set(x, 0.34, 0); };
  setDart(null);

  // ------------------------------------------------------------------ the EXIT door on the ledge at x = 28.2
  const EX = 28.2, ET = 1.1, exit = new THREE.Group(); exit.position.set(EX, ET, -1.6); scene.add(exit);
  box(1.7, 2.7, 0.5, M.dark, 0, 1.35, 0, exit);
  const glowM = basic("#78ffaa"), glow = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 2.3), glowM); glow.position.set(0, 1.18, 0.26); exit.add(glow);
  const panL = box(0.62, 2.3, 0.08, std("#6d6a86"), -0.31, 1.18, 0.29, exit), panR = box(0.62, 2.3, 0.08, std("#6d6a86"), 0.31, 1.18, 0.29, exit);
  const signC = canvas(512, 160); { const g = signC.getContext("2d"); g.fillStyle = "#2bd96a"; g.fillRect(0, 0, 512, 160); g.strokeStyle = INK; g.lineWidth = 16; g.strokeRect(8, 8, 496, 144); g.fillStyle = "#0f3b1f"; g.font = "400 112px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("EXIT", 256, 86); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), basic(0xffffff, { map: ctex(signC) })); sign.position.set(0, 2.98, 0.27); exit.add(sign); box(1.6, 0.55, 0.1, M.dark, 0, 2.98, 0.2, exit);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.34, 4), std("#2bd96a")); arrow.rotation.x = Math.PI; arrow.position.set(0, 3.6, 0.2); arrow.castShadow = true; exit.add(arrow);
  const setExit = (open, t = 0) => { const o = Math.max(0.12, open); panL.position.x = -0.31 - 0.62 * o; panR.position.x = 0.31 + 0.62 * o; panL.scale.x = panR.scale.x = 1; arrow.position.y = 3.6 + Math.sin(t * 4) * 0.08; glowM.color.set(open > 0.5 ? "#b8ffd2" : "#78ffaa"); };
  setExit(0);
  // steps up to the ledge? no: in the game you jump up. A railing at the far end
  box(0.3, 1.4, 4.2, M.tealD, 31, 1.8, -0.1);

  // ------------------------------------------------------------------ X marks (where you fell before)
  const xC = canvas(128, 128); { const g = xC.getContext("2d"); g.strokeStyle = "rgba(31,27,46,.85)"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(24, 24); g.lineTo(104, 104); g.moveTo(104, 24); g.lineTo(24, 104); g.stroke(); }
  const xM = basic(0xffffff, { map: ctex(xC), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), marks = new THREE.Group(); scene.add(marks);
  const xAt = (x, y, z, s = 0.32, wall = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), xM); if (wall) m.position.set(x, y, z); else { m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.055, z); } m.rotation.z = (x * 7.1 + z * 3.3) % 0.6 - 0.3; marks.add(m); };
  { let s = 9; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 9; i++) xAt(1.65 + r() * 0.3, 0, -1 + r() * 2);                       // at the pit's edge
    for (let i = 0; i < 9; i++) xAt(7.2 + r() * 3.6, 0, -0.7 + r() * 1.4);                    // on the holes
    for (let i = 0; i < 6; i++) xAt(13.6 + r() * 0.8, 0, -0.6 + r() * 1.2);                   // under the laser
    for (let i = 0; i < 6; i++) xAt(18.5 + r() * 1.0, 0, -0.6 + r() * 1.2);                   // under the crusher
    for (let i = 0; i < 6; i++) xAt(21.8 + r() * 1.4, 0, -0.6 + r() * 1.2); }                 // in front of the vent
  marks.visible = false;

  // ------------------------------------------------------------------ foreground props along the open front (fill the lower frame)
  const crate = (x, z, s = 0.6, col = "#f2a33a") => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); box(s, s, s, std(col), 0, s / 2, 0, g); box(s + 0.02, s * 0.14, s + 0.02, std("#8a5a32"), 0, s * 0.85, 0, g); box(s + 0.02, s * 0.14, s + 0.02, std("#8a5a32"), 0, s * 0.15, 0, g); return g; };
  const cone = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); box(0.5, 0.08, 0.5, std("#2a2632"), 0, 0.04, 0, g); box(0.3, 0.22, 0.3, std("#ff8a2a"), 0, 0.19, 0, g); box(0.22, 0.12, 0.22, std("#ffffff"), 0, 0.36, 0, g); box(0.14, 0.18, 0.14, std("#ff8a2a"), 0, 0.51, 0, g); return g; };
  const barrel = (x, z, col = "#5ec4e8") => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); box(0.6, 0.85, 0.6, std(col), 0, 0.425, 0, g); box(0.64, 0.08, 0.64, std("#2a2632"), 0, 0.2, 0, g); box(0.64, 0.08, 0.64, std("#2a2632"), 0, 0.65, 0, g); return g; };
  const props = { crates: [crate(-4.6, 1.3), crate(-4.0, 1.5, 0.45, "#ff5a8a"), crate(12.0, 1.5, 0.55, "#8f75e6"), crate(29.6, 1.3, 0.6).translateY(1.1)], cones: [cone(1.55, 1.6), cone(5.4, 1.6), cone(11.4, 1.65), cone(22.8, 1.65)],
    barrels: [barrel(-5.2, -1.6), barrel(6.3, -1.7, "#ffc93c"), barrel(11.8, -1.7, "#ff5a5f"), barrel(30.2, -1.6, "#5ec4e8").translateY(1.1)] };
  // a lab bench by the spawn pad
  { const g = new THREE.Group(); g.position.set(0.6, 0, -1.65); scene.add(g); box(1.6, 0.12, 0.7, std("#f6f0e0"), 0, 0.9, 0, g); box(0.12, 0.9, 0.6, M.metalD, -0.7, 0.45, 0, g); box(0.12, 0.9, 0.6, M.metalD, 0.7, 0.45, 0, g);
    box(0.22, 0.34, 0.22, std("#7fe06a"), -0.4, 1.13, 0, g); box(0.18, 0.26, 0.18, std("#ff8ac6"), -0.05, 1.09, 0.1, g); box(0.5, 0.36, 0.36, std("#3b3550"), 0.4, 1.14, -0.05, g); box(0.36, 0.22, 0.02, basic("#7af5ff"), 0.4, 1.16, 0.14, g); }

  // ------------------------------------------------------------------ the sky world: blocky clouds, floating islands, the lab tower
  const cloudM = std("#ffffff", { emissive: "#dfe9ff", emissiveIntensity: 0.35 });
  const cloud = (x, y, z, s) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g); [[0, 0, 0, 3, 1.2, 2], [1.6, 0.5, 0.2, 2, 1.4, 1.8], [-1.5, 0.3, -0.2, 2, 1, 1.6], [0.4, 1.0, 0, 1.6, 1, 1.4]].forEach(([a, b, c, w, h, d]) => box(w, h, d, cloudM, a, b, c, g)); return g; };
  [[-30, 12, -60, 2.4], [10, 22, -90, 3], [55, 14, -70, 2.6], [-10, -10, -50, 2], [35, -14, -45, 2.4], [80, 6, -110, 3.4], [-45, 2, -80, 2.8], [20, 2, -40, 1.6], [-20, -22, -30, 2.2], [40, -30, 10, 3], [-10, -28, 20, 2.6]].forEach((c) => cloud(...c));
  const tree = (g, x, z, s = 1) => { box(0.4 * s, 1.2 * s, 0.4 * s, M.trunk, x, 0.6 * s, z, g); box(1.6 * s, 1.1 * s, 1.6 * s, M.leaf, x, 1.6 * s, z, g); box(1.0 * s, 0.7 * s, 1.0 * s, M.leafL, x, 2.4 * s, z, g); };
  const island = (x, y, z, w, d, n) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); box(w, 0.6, d, M.grass, 0, 0, 0, g); box(w * 0.9, 1.6, d * 0.9, M.dirt, 0, -1.1, 0, g); box(w * 0.55, 1.4, d * 0.55, M.dirt, 0, -2.5, 0, g);
    for (let i = 0; i < n; i++) tree(g, (i - (n - 1) / 2) * (w / (n + 0.5)), (i % 2 ? 0.25 : -0.25) * d, 0.9 + (i % 3) * 0.15); return g; };
  island(-14, -3, -26, 7, 5, 2); island(22, 3, -34, 9, 6, 3); island(46, -6, -28, 6, 5, 2); island(-34, 8, -48, 8, 6, 2); island(6, -14, -30, 5, 4, 1);
  // the lab tower: rooms stacked up to the right, windows lit
  { const g = new THREE.Group(); g.position.set(40, -6, -42); scene.add(g);
    for (let i = 0; i < 6; i++) { const w = 10 - i * 0.8; box(w, 4.6, 8, i % 2 ? M.teal : M.tealD, i * 0.4, i * 5, 0, g); box(w + 0.5, 0.4, 8.5, M.yellow, i * 0.4, i * 5 + 2.4, 0, g); for (let k = 0; k < 3; k++) box(1.2, 1.4, 0.1, basic("#c8f4ff"), i * 0.4 - w / 3 + k * w / 3, i * 5 + 0.2, 4.05, g); }
    box(2, 1.2, 1.2, std("#2bd96a"), 2.4, 29.6, 0, g); }

  const set = { scene, camera, exposure: 1.06, bloom: { strength: 0.3, radius: 0.45, threshold: 0.95 }, post: {}, sunDir };
  return { ...set, set, sun, focus, holeTiles, setPop, cracks, setCrack, resetCracks, setSpawn, setLaser, setFlag, setCrusher, setChip, setVent, setDart, setExit, marks, poster, showPoster, props, spawn, exit, LX, CX, EX, ET };
}
