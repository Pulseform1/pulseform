// PINEWOOD: the world of "Room Nine" (Lights Out Motel). The Pinewood Motel on Route 9 on a stormy night, built for the
// clean toon look (celShade): the night clerk's office (a teal room with a fluorescent tube, the front desk under the
// window, the guest book, a green desk lamp that throws shadows out through the glass, a red rotary phone, the bell,
// the big KEY and SHUTTER buttons, a board of room keys 1-9 with a light per room, the house rules, a clock, a CRT TV on
// NEWS 9, the breaker box) and the window itself (rain on the glass, the slot under it, a metal roll-down shutter).
// Outside: the covered walkway where guests stand, a brick pillar behind them (where the lamp throws their shadow), the
// wet lot with parked cars and neon puddles, the row of rooms 1-8 with lit windows, the MOTEL / VACANCY sign on its pole,
// pines, a painted storm sky, rain, and lightning (a bolt and a flash).
// Ground is y = 0; the window is in the plane z = 0 (the office is z < 0, outside z > 0); x runs left to right as seen
// from the desk. Everything is sized for the round-headed folk (a grown-up is about 1.2 m).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.75, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0, cast = true) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ct = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const FD = "'Luckiest Guy', Nunito, sans-serif", FB = "900 Nunito, sans-serif";
// a crisp text-carrying material: lit, but celShade leaves it alone (userData.keep), so its letters stay sharp
const keepM = (map, x = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, ...x });
const keep = (m) => { m.userData.keep = true; return m; };
const ad = (p, o) => { p.add(o); return o; };

export function createPinewood() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.04, 600);
  const world = new THREE.Group(); scene.add(world);
  const skies = {};
  scene.fog = new THREE.Fog(0x2a2a5e, 26, 120);

  // ---------------------------------------------------------------- the storm sky (equirect), dimmed / flashed with backgroundIntensity
  { const Wd = 2048, Hd = 1024, c = cv(Wd, Hd), g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#141640"); gr.addColorStop(0.55, "#2c2a6a"); gr.addColorStop(0.86, "#5a3c88"); gr.addColorStop(1, "#8a4a90"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
    g.fillStyle = "#3a2c5a"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
    const r = rng(77);
    for (let k = 0; k < 34; k++) { const cx = r() * Wd, cy = Hd * (0.12 + r() * 0.3), w = 220 + r() * 380, h = w * (0.2 + r() * 0.1);
      for (const [col, dy, sc] of [["#1c1c48", h * 0.2, 1], ["#2e2c66", h * 0.06, 0.95], ["#46407e", -h * 0.06, 0.8]]) { g.fillStyle = col;
        for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
        for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, TAU); g.fill(); } } }
    const t = ct(c); t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; scene.backgroundIntensity = 1; skies.storm = t; }
  { const Wd = 2048, Hd = 1024, c = cv(Wd, Hd), g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#5a7ad0"); gr.addColorStop(0.5, "#c89ac8"); gr.addColorStop(0.85, "#ffb88a"); gr.addColorStop(1, "#ffd8a0"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
    g.fillStyle = "#e8b090"; g.fillRect(0, Hd / 2, Wd, Hd / 2); const r = rng(78);
    const sx = Wd * 0.75, sy = Hd * 0.47, gl = g.createRadialGradient(sx, sy, 0, sx, sy, 300); gl.addColorStop(0, "rgba(255,230,170,.95)"); gl.addColorStop(1, "rgba(255,200,140,0)"); g.fillStyle = gl; g.fillRect(sx - 300, sy - 300, 600, 600); g.fillStyle = "#fff4d0"; g.beginPath(); g.arc(sx, sy, 40, 0, TAU); g.fill();
    for (let k = 0; k < 22; k++) { const cx = r() * Wd, cy = Hd * (0.14 + r() * 0.26), w = 160 + r() * 280, h = w * 0.22; for (const [col, dy, sc] of [["#d890a0", h * 0.18, 1], ["#f0b0a8", h * 0.05, 0.95], ["#ffe0c8", -h * 0.05, 0.8]]) { g.fillStyle = col; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy, w / 2 * sc, h * 0.45 * sc, 0, 0, TAU); g.fill(); } } }
    const t = ct(c); t.mapping = THREE.EquirectangularReflectionMapping; skies.dawn = t; }

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(0x8a90ff, 0x3a2a5a, 1.15), amb = new THREE.AmbientLight(0x6a6ab0, 0.55); scene.add(hemi, amb);
  const moon = new THREE.DirectionalLight(0xb8b8ff, 1.1); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0005; moon.shadow.normalBias = 0.03;
  const msc = moon.shadow.camera; msc.near = 1; msc.far = 200; scene.add(moon, moon.target);
  const moonDir = V(-0.45, 0.75, 0.5).normalize(), sunDir = moonDir.clone();   // sunDir: where the folk cards cast toward (the film turns it to the desk lamp)
  function focus(p, rad = 12) { moon.target.position.copy(p); moon.position.copy(p).addScaledVector(moonDir, 60); msc.left = -rad; msc.right = rad; msc.top = rad; msc.bottom = -rad; msc.updateProjectionMatrix(); }
  // inside: the fluorescent tube (cool), the desk lamp (warm spot, shadows out through the window), the TV's blue
  const fluo = new THREE.PointLight(0xd8fff0, 9, 7, 1.6); fluo.position.set(0, 2.15, -1.4); scene.add(fluo);
  const LAMP = V(0.95, 0.98, -0.62);
  const lampL = new THREE.SpotLight(0xffc880, 0, 14, 0.9, 0.55, 1.1); lampL.position.copy(LAMP); lampL.castShadow = true; lampL.shadow.mapSize.set(2048, 2048); lampL.shadow.bias = -0.0006; lampL.shadow.normalBias = 0.02;
  lampL.shadow.camera.near = 0.1; lampL.shadow.camera.far = 14; lampL.target.position.set(-0.35, 0.9, 1.2); scene.add(lampL, lampL.target);
  const lampPool = new THREE.PointLight(0xffc070, 0, 2.2, 1.5); lampPool.position.copy(LAMP).add(V(-0.1, -0.15, 0.05)); scene.add(lampPool);
  const tvL = new THREE.PointLight(0x5a8aff, 2.2, 3.2, 1.5); tvL.position.set(1.55, 1.55, -1.7); scene.add(tvL);
  // outside: the neon (pink and teal), the walkway lamp on the pillar, the lit rooms
  const neonP = new THREE.PointLight(0xff4f9b, 26, 16, 1.4); neonP.position.set(3.4, 4.2, 5.2); scene.add(neonP);
  const neonT = new THREE.PointLight(0x4ff0c8, 8, 9, 1.5); neonT.position.set(3.4, 3.2, 5.0); scene.add(neonT);
  const porch = new THREE.PointLight(0xffd08a, 5, 5, 1.4); porch.position.set(-1.1, 2.0, 0.95); scene.add(porch);
  const flashL = new THREE.DirectionalLight(0xe0e8ff, 0); flashL.position.set(4, 12, 20); scene.add(flashL);

  // ---------------------------------------------------------------- the lot, the walkway, puddles
  { const c = cv(1024, 1024), g = c.getContext("2d"); g.fillStyle = "#3a3a66"; g.fillRect(0, 0, 1024, 1024); const r = rng(5);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.035)" : "rgba(0,0,30,.07)"; g.fillRect(r() * 1024, r() * 1024, 3, 3); }
    const lot = mesh(new THREE.PlaneGeometry(140, 140), std(0xffffff, 0.6, { map: ct(c, [30, 30]) }), 0, 0, 0, false); lot.rotation.x = -Math.PI / 2; lot.userData.noInk = true; world.add(lot); }
  // parking lines
  for (let i = 0; i < 9; i++) { const l = mesh(new THREE.PlaneGeometry(0.1, 3.0), basic(0xe8e4f8), -6 + i * 2.6, 0.012, 9.6, false); l.rotation.x = -Math.PI / 2; l.userData.noInk = true; world.add(l); }
  // puddles: dark glossy blobs that hold the neon
  const puddles = [];
  { const r = rng(31); for (let i = 0; i < 9; i++) { const p = mesh(new THREE.CircleGeometry(1, 28), basic(0x6a4aa8, { transparent: true, opacity: 0.55, depthWrite: false }), -5 + r() * 12, 0.015, 3.2 + r() * 7, false);
      p.rotation.x = -Math.PI / 2; p.scale.set(0.6 + r() * 1.2, 0.3 + r() * 0.5, 1); p.userData.noInk = true; world.add(p); puddles.push(p); } }
  const walk = bx(12, 0.08, 1.9, std("#8a86a8", 0.9), -1, 0.04, 0.95, false); walk.userData.noInk = true; world.add(walk);
  const curb = bx(12, 0.12, 0.12, std("#b8b4d0", 0.9), -1, 0.06, 1.92, false); world.add(curb);

  // ---------------------------------------------------------------- the office building (seen from outside: pastel teal siding, cream trim)
  const sid = (() => { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = "#5ec0c0"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 32) { g.fillStyle = "#4aa8aa"; g.fillRect(0, y + 26, 256, 6); } return ct(c, [3, 2]); })();
  const sideM = std(0xffffff, 0.8, { map: sid }), trimM = std("#f4ecd8", 0.7), inWall = std("#2fa89a", 0.85), inWall2 = std("#24887e", 0.85);
  const OW = { x0: -1.05, x1: 1.05, y0: 0.62, y1: 1.78 };   // the window opening
  { // front wall z = 0 around the window: outside face siding, inside face teal
    const T = 0.14, L = -2.6, R = 2.6, Ht = 2.5;
    const parts = [[L, OW.x0, 0, Ht], [OW.x1, R, 0, Ht], [OW.x0, OW.x1, 0, OW.y0], [OW.x0, OW.x1, OW.y1, Ht]];
    for (const [a, b, y0, y1] of parts) { const w = b - a, h = y1 - y0; world.add(mesh(new THREE.BoxGeometry(w, h, T), [sideM, sideM, sideM, sideM, sideM, inWall], (a + b) / 2, (y0 + y1) / 2, 0)); }
    // the window frame (cream) and sill
    for (const [w, h, x, y] of [[2.24, 0.1, 0, OW.y1 + 0.05], [0.1, 1.26, OW.x0 - 0.05, (OW.y0 + OW.y1) / 2], [0.1, 1.26, OW.x1 + 0.05, (OW.y0 + OW.y1) / 2]]) world.add(bx(w, h, 0.22, trimM, x, y, 0));
    world.add(bx(2.4, 0.07, 0.42, trimM, 0, OW.y0 - 0.02, 0.12));
    // side walls and back wall of the office, roof
    world.add(bx(T, Ht, 3.4, [sideM, inWall2, sideM, sideM, sideM, sideM].map((m) => m), R, Ht / 2, -1.7)); world.add(bx(T, Ht, 3.4, inWall2, L, Ht / 2, -1.7));
    world.add(bx(5.3, Ht, T, inWall, 0, Ht / 2, -3.4));
    const roof = bx(5.6, 0.18, 3.8, std("#f4ecd8", 0.8), 0, Ht + 0.09, -1.6); world.add(roof);
    // floor: a checkerboard of cream and teal tiles
    const c = cv(256, 256), g = c.getContext("2d"); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#e8e0cc" : "#3a8c90"; g.fillRect(i * 64, j * 64, 64, 64); }
    const fl = mesh(new THREE.PlaneGeometry(5.2, 3.4), std(0xffffff, 0.7, { map: ct(c, [5, 3.4]) }), 0, 0.005, -1.7, false); fl.rotation.x = -Math.PI / 2; fl.userData.noInk = true; world.add(fl);
    const ceil = mesh(new THREE.PlaneGeometry(5.2, 3.4), std("#dceee8", 0.9), 0, Ht - 0.01, -1.7, false); ceil.rotation.x = Math.PI / 2; ceil.userData.noInk = true; world.add(ceil);
  }
  // the fluorescent tube
  const tube = mesh(new THREE.CapsuleGeometry(0.035, 1.1, 4, 10), basic(0xeafff8), 0, 2.36, -1.2, false); tube.rotation.z = Math.PI / 2; world.add(tube);
  world.add(bx(1.3, 0.05, 0.16, std("#c8d0d0"), 0, 2.42, -1.2));
  // the awning over the walkway: red and white stripes, and a sign board over the window ("OFFICE")
  { const c = cv(512, 64), g = c.getContext("2d"); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "#f4f0e8" : "#e8465a"; g.fillRect(i * 32, 0, 32, 64); }
    const aw = mesh(new THREE.BoxGeometry(6.4, 0.06, 2.1), std(0xffffff, 0.8, { map: ct(c, [1, 1]) }), -1, 2.32, 1.0); aw.rotation.x = 0.16; world.add(aw);
    const val = mesh(new THREE.BoxGeometry(6.4, 0.2, 0.05), std(0xffffff, 0.8, { map: ct(c, [1, 1]) }), -1, 2.08, 2.06); world.add(val);
    for (const x of [-3.9, 1.9]) world.add(rbx(0.14, 2.2, 0.14, 0.03, trimM, x, 1.1, 1.95));
    const sc = cv(512, 128), sg = sc.getContext("2d"); sg.fillStyle = "#24204a"; sg.fillRect(0, 0, 512, 128); sg.strokeStyle = "#f4ecd8"; sg.lineWidth = 10; sg.strokeRect(5, 5, 502, 118); sg.font = `400 84px ${FD}`; sg.textAlign = "center"; sg.textBaseline = "middle"; sg.fillStyle = "#ffd23f"; sg.fillText("OFFICE", 256, 68);
    world.add(keep(mesh(new THREE.BoxGeometry(1.5, 0.36, 0.04), keepM(ct(sc), { emissive: 0x302a10, emissiveIntensity: 0.6 }), 0, 2.05, 0.1))); }
  // the brick pillar behind the walkway (room 4's end wall): the lamp throws a guest's shadow onto its face (z = 1.55)
  const pillar = new THREE.Group(); world.add(pillar);
  { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = "#c0524a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e6d6c8";
    for (let y = 0; y < 256; y += 32) { g.fillRect(0, y, 256, 4); for (let x = (y / 32) % 2 ? 0 : 32; x < 256; x += 64) g.fillRect(x, y, 4, 32); }
    const br = std(0xffffff, 0.85, { map: ct(c, [2, 3]) });
    const p = bx(1.9, 2.3, 1.2, br, -1.05, 1.15, 2.15); pillar.add(p);
    // the walkway lamp on it, and the room number
    pillar.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), basic(0xffe6a8), -1.05, 2.02, 1.5, false));
    pillar.add(bx(0.22, 0.05, 0.12, std("#2a2830"), -1.05, 2.12, 1.52));
    const nc = cv(128, 128), ng = nc.getContext("2d"); ng.fillStyle = "#f4ecd8"; ng.beginPath(); ng.arc(64, 64, 60, 0, TAU); ng.fill(); ng.fillStyle = "#2a2440"; ng.font = `400 86px ${FD}`; ng.textAlign = "center"; ng.textBaseline = "middle"; ng.fillText("4", 64, 72);
    const num = keep(mesh(new THREE.CircleGeometry(0.15, 24), keepM(ct(nc)), -1.75, 1.7, 1.545, false)); num.rotation.y = Math.PI; pillar.add(num); }

  // ---------------------------------------------------------------- the row of rooms 1-8 across the lot, windows lit or dark
  const rooms = [];   // rooms[n] = { win: material, glow }
  { const rowZ = 15, x0 = -10, step = 2.7;
    const body = bx(8 * step + 2, 2.4, 2.4, sideM, x0 + 4 * step - 0.5, 1.2, rowZ + 1.2); world.add(body);
    const roof = bx(8 * step + 2.6, 0.2, 3.4, std("#e8465a", 0.8), x0 + 4 * step - 0.5, 2.5, rowZ + 0.9); world.add(roof);
    for (let i = 0; i < 8; i++) { const x = x0 + i * step, n = i + 1;
      world.add(bx(0.8, 1.6, 0.06, std(["#e8465a", "#ffd23f", "#3e7cff", "#ff8a3a"][i % 4], 0.7), x - 0.5, 0.8, rowZ - 0.02));
      const wm = basic(0xffd890); const w = mesh(new THREE.PlaneGeometry(0.9, 0.7), wm, x + 0.55, 1.35, rowZ - 0.04, false); w.rotation.y = Math.PI; world.add(w);
      world.add(bx(1.04, 0.08, 0.1, trimM, x + 0.55, 0.96, rowZ - 0.06));
      const nc = cv(128, 128), ng = nc.getContext("2d"); ng.fillStyle = "#f4ecd8"; ng.beginPath(); ng.arc(64, 64, 60, 0, TAU); ng.fill(); ng.fillStyle = "#2a2440"; ng.font = `400 86px ${FD}`; ng.textAlign = "center"; ng.textBaseline = "middle"; ng.fillText(String(n), 64, 72);
      const nm = keep(mesh(new THREE.CircleGeometry(0.16, 24), keepM(ct(nc), { emissive: 0x404040 }), x - 0.5, 1.85, rowZ - 0.06, false)); nm.rotation.y = Math.PI; world.add(nm);
      const glow = new THREE.PointLight(0xffc878, 0, 3.2, 1.6); glow.position.set(x + 0.55, 1.35, rowZ - 0.8); world.add(glow);
      rooms[n] = { win: wm, glow, pos: V(x + 0.55, 1.35, rowZ - 0.05) }; } }
  function setRooms(on) { for (let n = 1; n <= 8; n++) { const v = typeof on === "function" ? on(n) : on[n] ?? 0; rooms[n].win.color.set(v > 0 ? 0xffd890 : 0x1c1a3a).multiplyScalar(v > 0 ? 0.4 + 0.6 * v : 1); rooms[n].glow.intensity = v * 2.2; } }

  // ---------------------------------------------------------------- parked cars (round toon cars, headlights off)
  const cars = [];
  function car(col, x, z, rot) { const g = new THREE.Group(), m = std(col, 0.45), dk = std("#1c1a2a", 0.4);
    g.add(rbx(2.5, 0.55, 1.25, 0.2, m, 0, 0.5, 0)); g.add(rbx(1.4, 0.48, 1.12, 0.18, m, -0.15, 0.95, 0)); g.add(rbx(1.25, 0.36, 1.16, 0.12, std("#2a3050", 0.2), -0.15, 0.97, 0));
    for (const [wx, wz] of [[-0.8, 0.6], [0.8, 0.6], [-0.8, -0.6], [0.8, -0.6]]) { const w = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 18), dk, wx, 0.28, wz); w.rotation.x = Math.PI / 2; g.add(w); }
    for (const sz of [-0.38, 0.38]) g.add(mesh(new THREE.SphereGeometry(0.1, 12, 10), basic(0xfff4d0), 1.24, 0.55, sz, false));
    g.position.set(x, 0, z); g.rotation.y = rot; world.add(g); cars.push(g); return g; }
  car("#ff8a3a", -4.6, 11.4, Math.PI / 2); car("#3e7cff", 0.6, 11.6, Math.PI / 2 + 0.05); car("#a05aff", 6.0, 11.3, Math.PI / 2 - 0.04); car("#2fd06a", 8.6, 11.5, Math.PI / 2);

  // ---------------------------------------------------------------- the neon sign on its pole: MOTEL (pink), VACANCY (teal), NO (red)
  const sign = new THREE.Group(); sign.position.set(3.4, 0, 5.4); world.add(sign);
  const neon = { motel: null, vac: null, no: null };
  { sign.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.4, 12), std("#3a3650", 0.5), 0, 2.2, 0));
    sign.add(rbx(2.6, 1.0, 0.2, 0.06, std("#1e1a3a", 0.6), 0, 4.6, 0)); sign.add(rbx(2.2, 0.5, 0.18, 0.05, std("#1e1a3a", 0.6), 0, 3.85, 0));
    const word = (txt, px, col, w, h) => { const c = cv(Math.round(w * 256), Math.round(h * 256)), g = c.getContext("2d"); g.font = `400 ${px}px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = "#ffffff"; g.fillText(txt, c.width / 2, c.height / 2 + px * 0.06); g.fillStyle = col; g.globalCompositeOperation = "source-atop"; g.globalAlpha = 0.45; g.fillRect(0, 0, c.width, c.height);
      const m = basic(0xffffff, { map: ct(c), transparent: true, alphaTest: 0.02, toneMapped: false }); return m; };
    const mM = word("MOTEL", 200, "#ff4f9b", 2.4, 0.9); neon.motel = mM; const mm = mesh(new THREE.PlaneGeometry(2.4, 0.9), mM, 0, 4.6, -0.11, false); mm.rotation.y = Math.PI; sign.add(mm);
    const vM = word("VACANCY", 92, "#4ff0c8", 1.5, 0.45); neon.vac = vM; const vm = mesh(new THREE.PlaneGeometry(1.5, 0.45), vM, -0.25, 3.85, -0.1, false); vm.rotation.y = Math.PI; sign.add(vm);
    const nM = word("NO", 92, "#ff4a4a", 0.5, 0.45); neon.no = nM; const nm = mesh(new THREE.PlaneGeometry(0.5, 0.45), nM, 0.78, 3.85, -0.1, false); nm.rotation.y = Math.PI; sign.add(nm);
    // the same words on the far face too
    for (const m of [mm, vm, nm]) { const b = mesh(m.geometry, m.material, -m.position.x, m.position.y, 0.11, false); sign.add(b); }
    // a soft pink haze round the sign
    const hz = cv(128, 128), hg = hz.getContext("2d"), gg = hg.createRadialGradient(64, 64, 0, 64, 64, 64); gg.addColorStop(0, "rgba(255,90,170,.55)"); gg.addColorStop(1, "rgba(255,90,170,0)"); hg.fillStyle = gg; hg.fillRect(0, 0, 128, 128);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct(hz), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(5, 3.4, 1); halo.position.set(0, 4.4, 0); sign.add(halo); }
  function setNeon({ motel = 1, vac = 1, no = 0 } = {}) { neon.motel.opacity = 0.12 + 0.88 * motel; neon.vac.opacity = 0.1 + 0.9 * vac; neon.no.opacity = no ? 1 : 0.08; neonP.intensity = 26 * motel; neonT.intensity = 8 * vac; }

  // ---------------------------------------------------------------- pines (dark blue-green cones) and far hills
  { const r = rng(9), pm = std("#1e4a5a", 0.9), pm2 = std("#245a64", 0.9), tm = std("#3a2a3a", 0.9);
    const pine = (x, z, s) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.8 * s, 8), tm, 0, 0.4 * s, 0));
      for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry((1.2 - i * 0.3) * s, 1.5 * s, 10), i % 2 ? pm2 : pm, 0, (1.2 + i * 0.85) * s, 0)); g.position.set(x, 0, z); g.rotation.y = r() * TAU; world.add(g); };
    for (let i = 0; i < 26; i++) pine(-22 + i * 1.8 + r() * 1.2, 19.5 + r() * 6, 1.1 + r() * 0.9);
    for (let i = 0; i < 10; i++) pine(-14 + r() * 4, 2 + i * 1.9 + r(), 1 + r() * 0.7);
    for (let i = 0; i < 10; i++) pine(13 + r() * 5, 2 + i * 1.9 + r(), 1 + r() * 0.7);
    const hill = mesh(new THREE.SphereGeometry(40, 24, 12, 0, TAU, 0, Math.PI / 2), std("#262a5a", 1), 0, -30, 75, false); hill.scale.set(3, 1, 1); hill.userData.noInk = true; world.add(hill); }

  // ---------------------------------------------------------------- the office inside: desk, items, walls
  const desk = new THREE.Group(); world.add(desk);
  const wood = std("#a8643a", 0.6), wood2 = std("#7a4428", 0.7);
  desk.add(rbx(3.6, 0.08, 0.9, 0.03, wood, 0, 0.58, -0.47));   // top: y = 0.62
  desk.add(bx(3.6, 0.54, 0.08, wood2, 0, 0.27, -0.88));   // its front panel (the clerk's side is open: a kneehole)
  for (const x of [-1.76, 1.76]) desk.add(bx(0.08, 0.54, 0.86, wood2, x, 0.27, -0.47));
  const TOP = 0.62;
  // the slot under the glass: a metal trough through the sill
  desk.add(bx(0.5, 0.03, 0.5, std("#b8bcc8", 0.3, { metalness: 0.5 }), 0, TOP + 0.005, 0.0));
  // the guest book (an open book, its pages a canvas so names can be written, struck out, circled)
  const bookC = cv(1024, 640), bookT = ct(bookC);
  const book = new THREE.Group(); book.position.set(-0.55, TOP + 0.01, -0.42); book.rotation.y = 0.12; desk.add(book);
  book.add(bx(0.66, 0.03, 0.44, std("#7a2a2a", 0.6), 0, 0.0, 0));
  { const pg = keep(mesh(new THREE.PlaneGeometry(0.62, 0.4), keepM(bookT), 0, 0.022, 0, false)); pg.rotation.set(-Math.PI / 2, 0, Math.PI); book.add(pg); }
  function drawBook(title, rows, mark = {}) {
    const g = bookC.getContext("2d"), W = 1024, H = 640; g.setTransform(1, 0, 0, 1, 0, 0);
    for (const s of [0, 1]) { const gr = g.createLinearGradient(s * 512, 0, s * 512 + 512, 0); gr.addColorStop(s ? 0 : 1, "#d8cca8"); gr.addColorStop(s ? 0.1 : 0.9, "#f6efd8"); gr.addColorStop(s ? 1 : 0, "#efe6cc"); g.fillStyle = gr; g.fillRect(s * 512, 0, 512, H); }
    g.fillStyle = "#8a2a2a"; g.font = `400 46px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(title, 256, 60); g.fillText("PINEWOOD MOTEL", 768, 60);
    g.font = "900 22px Nunito, sans-serif"; g.fillStyle = "#9a8a6a"; for (const s of [0, 1]) { g.textAlign = "left"; g.fillText("NAME", s * 512 + 40, 112); g.textAlign = "right"; g.fillText("ROOM", s * 512 + 472, 112); }
    rows.forEach(([n, r], i) => { const s = i < 4 ? 0 : 1, y = 170 + (i % 4) * 104, x = s * 512;
      g.fillStyle = "rgba(90,60,30,.25)"; g.fillRect(x + 36, y + 30, 440, 3); g.fillStyle = "#24160c"; g.font = "800 40px 'Courier New', monospace"; g.textAlign = "left"; g.fillText(n, x + 40, y); g.textAlign = "right"; g.fillText(String(r), x + 472, y);
      if (mark.done && mark.done.includes(i)) { g.strokeStyle = "rgba(170,30,40,.8)"; g.lineWidth = 6; g.beginPath(); g.moveTo(x + 36, y + 2); g.lineTo(x + 476, y - 4); g.stroke(); }
      if (mark.hi === i) { g.strokeStyle = "#e8344a"; g.lineWidth = 7; g.beginPath(); g.ellipse(x + 256, y, 236, 40, -0.02, 0, TAU); g.stroke(); } });
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(508, 0, 8, H); bookT.needsUpdate = true; }
  // the desk lamp (a green banker's shade on a black arm) at LAMP
  const lampG = new THREE.Group(); desk.add(lampG);
  const bulbM = basic(0x5a5040);
  { const k = std("#1c1a24", 0.4), shade = std("#2f8a5a", 0.4);
    lampG.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.04, 20), k, LAMP.x + 0.12, TOP + 0.02, LAMP.z - 0.12));
    const arm = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), k, LAMP.x + 0.08, TOP + 0.2, LAMP.z - 0.08); arm.rotation.z = 0.35; arm.rotation.x = -0.25; lampG.add(arm);
    const sh = mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.14, 20, 1, true), shade, LAMP.x, LAMP.y + 0.05, LAMP.z); sh.material.side = THREE.DoubleSide; sh.rotation.x = 0.55; sh.rotation.z = 0.35; lampG.add(sh);
    const b = mesh(new THREE.SphereGeometry(0.05, 14, 10), bulbM, LAMP.x, LAMP.y, LAMP.z, false); lampG.add(b); }
  function setLamp(k) { lampL.intensity = 26 * k; lampPool.intensity = 3 * k; bulbM.color.set(0x5a5040).lerp(new THREE.Color(0xfff4d0), clamp(k)); }
  // the big KEY and SHUTTER buttons (like the game's two big buttons), on a little console at the clerk's right
  const btn = {};
  { const con = rbx(0.62, 0.08, 0.3, 0.03, std("#2a2832", 0.5), 0.42, TOP + 0.04, -0.66); desk.add(con);
    const mk = (txt, col, x) => { const c = cv(256, 128), g = c.getContext("2d"); g.fillStyle = col; g.fillRect(0, 0, 256, 128); g.font = `400 70px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 10; g.strokeStyle = "rgba(0,0,0,.35)"; g.strokeText(txt, 128, 70); g.fillStyle = "#ffffff"; g.fillText(txt, 128, 70);
      const top = keep(mesh(new RoundedBoxGeometry(0.26, 0.07, 0.2, 3, 0.025), [std(col), std(col), keepM(ct(c), { emissive: new THREE.Color(col), emissiveIntensity: 0.25 }), std(col), std(col), std(col)], x, TOP + 0.11, -0.66)); top.rotation.y = Math.PI;
      desk.add(top); return top; };
    btn.key = mk("KEY", "#2fbf6a", 0.28); btn.shut = mk("SHUTTER", "#e8344a", 0.56);
    btn.shut.material[2].map.repeat.set(1, 1); }
  function press(which, k) { const b = btn[which]; b.position.y = TOP + 0.11 - 0.035 * clamp(k); }
  // the red rotary phone, the bell, a mug
  const phone = new THREE.Group(); phone.position.set(-1.25, TOP, -0.55); desk.add(phone);
  { const red = std("#e8344a", 0.45); phone.add(rbx(0.34, 0.14, 0.26, 0.05, red, 0, 0.07, 0)); phone.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 20), std("#f4ecd8"), 0, 0.15, 0.04));
    const hs = new THREE.Group(); hs.position.set(0, 0.2, -0.02); phone.add(hs); hs.add(rbx(0.36, 0.06, 0.08, 0.03, red, 0, 0, 0)); for (const x of [-0.16, 0.16]) hs.add(rbx(0.09, 0.08, 0.11, 0.03, red, x, -0.03, 0)); phone.userData.hs = hs; }
  desk.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 18), std("#e8c34a", 0.3, { metalness: 0.6 }), 0.95, TOP + 0.012, -0.2));
  desk.add(mesh(new THREE.SphereGeometry(0.05, 16, 10, 0, TAU, 0, Math.PI / 2), std("#ffd23f", 0.25, { metalness: 0.7 }), 0.95, TOP + 0.025, -0.2));
  desk.add(mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 16), std("#f4f0e8"), -1.5, TOP + 0.055, -0.25));
  // the back wall: key board with rooms 1-9 and their lights, the house rules, the clock, the breaker box, the TV on a shelf
  const keyLights = [];
  { const kb = new THREE.Group(); kb.position.set(-1.25, 1.5, -3.32); world.add(kb);
    const c = cv(512, 448), g = c.getContext("2d"); g.fillStyle = "#7a4428"; g.fillRect(0, 0, 512, 448); g.fillStyle = "#f4dca8"; g.font = `400 52px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ROOM KEYS", 256, 44);
    for (let i = 1; i <= 9; i++) { const x = 90 + ((i - 1) % 3) * 160, y = 130 + Math.floor((i - 1) / 3) * 112; g.font = "900 30px Nunito, sans-serif"; g.fillStyle = "#f4dca8"; g.fillText(i === 9 ? "STAFF" : String(i), x - 40, y + 10); g.fillStyle = "#c8c8d0"; g.beginPath(); g.arc(x + 12, y, 6, 0, TAU); g.fill(); }
    kb.add(keep(mesh(new THREE.BoxGeometry(1.1, 0.96, 0.05), [std("#5a3020"), std("#5a3020"), std("#5a3020"), std("#5a3020"), keepM(ct(c)), std("#5a3020")], 0, 0, 0)));
    for (let i = 1; i <= 9; i++) { const x = -0.55 + (90 + ((i - 1) % 3) * 160) / 512 * 1.1 + 0.025, y = 0.48 - (130 + Math.floor((i - 1) / 3) * 112) / 448 * 0.96;
      const key = new THREE.Group(); key.position.set(x, y - 0.05, 0.04); key.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08, 6), std("#e8c34a", 0.3, { metalness: 0.6 }), 0, 0.02, 0)); key.add(mesh(new THREE.OctahedronGeometry(0.05), std(i === 9 ? "#3e6ab8" : "#c8323a", 0.6), 0, -0.05, 0)); key.children[1].scale.set(1, 1.2, 0.35); kb.add(key);
      const lt = basic(0x2a2224); kb.add(mesh(new THREE.SphereGeometry(0.022, 10, 8), lt, x + 0.11, y, 0.04, false)); keyLights[i] = { m: lt, key }; } }
  function setKeyLights(on) { for (let i = 1; i <= 9; i++) { const v = typeof on === "function" ? on(i) : on[i] ?? 0; keyLights[i].m.color.set(v ? 0xffe2a0 : 0x2a2224); } }
  { const c = cv(512, 560), g = c.getContext("2d"); g.fillStyle = "#efe6cc"; g.fillRect(0, 0, 512, 560); g.strokeStyle = "#7a4428"; g.lineWidth = 22; g.strokeRect(11, 11, 490, 538);
    g.fillStyle = "#b0203a"; g.font = `400 58px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("HOUSE RULES", 256, 70);
    g.textAlign = "left"; g.fillStyle = "#24160c"; g.font = "900 31px Nunito, sans-serif"; ["1. Name is in the book", "2. ID matches, 5 fingers", "3. Casts a shadow", "4. Knows room, blinks", "5. Not on TV bulletin"].forEach((t, i) => g.fillText(t, 44, 150 + i * 72));
    g.font = "italic 800 26px Nunito, sans-serif"; g.fillStyle = "#8a1f2c"; g.fillText("Human: give a key. Anything else: shutter.", 34, 518);
    ad(world, keep(mesh(new THREE.BoxGeometry(0.86, 0.94, 0.04), [std("#7a4428"), std("#7a4428"), std("#7a4428"), std("#7a4428"), keepM(ct(c)), std("#7a4428")], -2.2, 1.45, -1.6))).rotation.y = Math.PI / 2; }
  // clock (hands set by setClock)
  const clock = new THREE.Group(); clock.position.set(0.2, 2.0, -3.3); world.add(clock);
  { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = "#f4ecd8"; g.beginPath(); g.arc(128, 128, 124, 0, TAU); g.fill(); g.fillStyle = "#2a2018"; g.font = "900 40px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; [["12", 0, -1], ["3", 1, 0], ["6", 0, 1], ["9", -1, 0]].forEach(([t, a, b]) => g.fillText(t, 128 + a * 92, 128 + b * 92));
    ad(clock, mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 32), std("#2a2440"), 0, 0, 0)).rotation.x = Math.PI / 2; const f = keep(mesh(new THREE.CircleGeometry(0.23, 32), keepM(ct(c)), 0, 0, 0.03, false)); clock.add(f);
    const h = bx(0.025, 0.13, 0.01, std("#1a1410"), 0, 0.06, 0.04); const m = bx(0.018, 0.19, 0.01, std("#1a1410"), 0, 0.09, 0.045); const hp = new THREE.Group(), mp = new THREE.Group(); hp.add(h); mp.add(m); hp.position.z = mp.position.z = 0; clock.add(hp, mp); clock.userData = { hp, mp }; }
  function setClock(hr) { clock.userData.hp.rotation.z = -(hr % 12) / 12 * TAU; clock.userData.mp.rotation.z = -(hr % 1) * TAU; }
  // the breaker box (9 switches; the one for a room flips down)
  const breakers = [];
  { const bb = new THREE.Group(); bb.position.set(2.42, 1.35, -1.0); bb.rotation.y = -Math.PI / 2; world.add(bb);
    const c = cv(512, 512), g = c.getContext("2d"); g.fillStyle = "#9aa0b4"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#2a2440"; g.font = `400 50px ${FD}`; g.textAlign = "center"; g.fillText("BREAKERS", 256, 62); g.fillStyle = "#ffd23f"; g.fillRect(30, 84, 452, 14);
    g.font = "900 34px Nunito, sans-serif"; g.fillStyle = "#2a2440"; for (let i = 1; i <= 9; i++) { const x = 70 + ((i - 1) % 5) * 93, y = 165 + Math.floor((i - 1) / 5) * 180; if (i === 9) { g.font = "900 24px Nunito, sans-serif"; g.fillText("DESK", x, y + 120); } else { g.font = "900 34px Nunito, sans-serif"; g.fillText(String(i), x, y + 120); } }
    bb.add(keep(mesh(new THREE.BoxGeometry(0.62, 0.62, 0.08), [std("#7a8090"), std("#7a8090"), std("#7a8090"), std("#7a8090"), keepM(ct(c)), std("#7a8090")], 0, 0, 0)));
    for (let i = 1; i <= 9; i++) { const x = -0.31 + (70 + ((i - 1) % 5) * 93) / 512 * 0.62, y = 0.31 - (165 + Math.floor((i - 1) / 5) * 180 + 40) / 512 * 0.62; const sw = new THREE.Group(); sw.position.set(x, y, 0.05);
      sw.add(rbx(0.06, 0.1, 0.03, 0.01, std("#2a2832"), 0, 0, 0)); const lev = rbx(0.035, 0.06, 0.04, 0.01, std(i === 6 ? "#e8344a" : "#f4ecd8"), 0, 0.025, 0.03); sw.add(lev); bb.add(sw); breakers[i] = lev; } }
  function setBreaker(i, k) { const l = breakers[i]; if (!l) return; l.position.y = lerp(0.025, -0.025, clamp(k)); }
  // the TV (a CRT on a shelf in the corner): its screen is a canvas the film draws into
  const tvC = cv(640, 480), tvT = ct(tvC);
  const tv = new THREE.Group(); tv.position.set(1.55, 1.48, -2.0); tv.rotation.y = -0.65; world.add(tv);
  { tv.add(bx(0.9, 0.05, 0.6, wood2, 0, -0.33, 0)); tv.add(rbx(0.78, 0.6, 0.55, 0.08, std("#4a4658", 0.5), 0, 0, 0));
    const scr = keep(mesh(new THREE.PlaneGeometry(0.6, 0.45), basic(0xffffff, { map: tvT, toneMapped: false }), -0.05, 0.01, 0.28, false)); tv.add(scr); tv.userData.scr = scr;
    for (let i = 0; i < 2; i++) ad(tv, mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), std("#1c1a24"), 0.31, 0.12 - i * 0.12, 0.28)).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 6), std("#c8ccd4", 0.3, { metalness: 0.6 }), s * 0.12, 0.45, 0); a.rotation.z = s * -0.5; tv.add(a); } }
  // a stool for the clerk
  const stool = new THREE.Group(); { const st = stool; st.position.set(0, 0, -1.08); world.add(st); st.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), std("#e8344a", 0.5), 0, 0.42, 0)); st.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 8), std("#c8ccd4", 0.3, { metalness: 0.6 }), 0, 0.2, 0)); st.add(mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.03, 16), std("#c8ccd4", 0.3, { metalness: 0.6 }), 0, 0.02, 0)); }

  // ---------------------------------------------------------------- the window glass (a faint tint + raindrops) and the shutter
  const dropC = cv(512, 320), dropT = ct(dropC);
  { const g = dropC.getContext("2d"), r = rng(12); for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 320, rr = 2 + r() * 6; g.fillStyle = "rgba(220,235,255,.5)"; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(x - rr * 0.4, y - rr * 0.5, 2, 2); }
    g.strokeStyle = "rgba(210,230,255,.35)"; g.lineWidth = 3; for (let i = 0; i < 10; i++) { const x = r() * 512, y = r() * 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(i) * 4, y + 60 + r() * 80); g.stroke(); } }
  const GY0 = 0.71;   // the glass stops above the counter: the gap under it is the slot
  const glass = mesh(new THREE.PlaneGeometry(OW.x1 - OW.x0, OW.y1 - GY0), basic(0xb8d0ff, { transparent: true, opacity: 0.08, depthWrite: false }), 0, (GY0 + OW.y1) / 2, 0.02, false); world.add(glass);
  const drops = mesh(new THREE.PlaneGeometry(OW.x1 - OW.x0, OW.y1 - GY0), basic(0xffffff, { map: dropT, transparent: true, opacity: 0.85, depthWrite: false }), 0, (GY0 + OW.y1) / 2, 0.03, false); world.add(drops);
  world.add(bx(OW.x1 - OW.x0, 0.035, 0.05, std("#c8ccd8", 0.3, { metalness: 0.5 }), 0, GY0 - 0.01, 0.02));
  // the shutter: corrugated slats rolling down from a box over the window, on the inside of the glass
  const shut = new THREE.Group(); shut.position.set(0, OW.y1, -0.07); world.add(shut);
  { const c = cv(64, 256), g = c.getContext("2d"); for (let y = 0; y < 256; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, "#c8c4dc"); gr.addColorStop(0.7, "#9894b4"); gr.addColorStop(1, "#5a5678"); g.fillStyle = gr; g.fillRect(0, y, 64, 32); }
    const slats = mesh(new THREE.BoxGeometry(OW.x1 - OW.x0 + 0.06, 1, 0.03), std(0xffffff, 0.45, { map: ct(c, [1, 7]), metalness: 0.2 }), 0, -0.5, 0); shut.add(slats); shut.userData.slats = slats;
    const bar = rbx(OW.x1 - OW.x0 + 0.1, 0.06, 0.06, 0.02, std("#4a4660", 0.4), 0, -1, 0); shut.add(bar); shut.userData.bar = bar;
    world.add(rbx(2.3, 0.16, 0.2, 0.04, std("#4a4660", 0.5), 0, OW.y1 + 0.1, -0.08)); }
  function setShutter(k, dent = 0) { const h = Math.max(0.001, (OW.y1 - OW.y0 + 0.02) * clamp(k)); const s = shut.userData.slats; s.scale.y = h; s.position.y = -h / 2; s.visible = k > 0.005; s.position.z = dent; shut.userData.bar.position.y = -h; shut.userData.bar.visible = k > 0.005; s.material.map.repeat.set(1, 7 * h / 1.18); }

  // ---------------------------------------------------------------- rain (streaks round the window and over the lot), lightning
  const RN = 1400, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RN * 6); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainM = new THREE.LineBasicMaterial({ color: 0xb8c8ff, transparent: true, opacity: 0.55, depthWrite: false }), rain = new THREE.LineSegments(rainGeo, rainM); rain.frustumCulled = false; scene.add(rain);
  const RS = Array.from({ length: RN }, (_, i) => { const r = rng(1000 + i); r(); return [r(), r(), r(), r()]; });
  function setRain(t, box = { x0: -6, x1: 8, z0: 0.25, z1: 16, y1: 6 }) {
    for (let i = 0; i < RN; i++) { const [a, b, c, d] = RS[i], sp = 9 + d * 4, y = box.y1 - ((b * box.y1 + t * sp) % box.y1), x = lerp(box.x0, box.x1, a) - (t * 0.8) % 1 * 0, z = lerp(box.z0, box.z1, c * c);
      const L = 0.22 + d * 0.12; rainPos.set([x, y, z, x - 0.04, y - L, z], i * 6); }
    rainGeo.attributes.position.needsUpdate = true; }
  const boltGeo = new THREE.BufferGeometry(), boltPos = new Float32Array(40 * 3); boltGeo.setAttribute("position", new THREE.BufferAttribute(boltPos, 3));
  const bolt = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: 0xf4f6ff, toneMapped: false })); bolt.frustumCulled = false; scene.add(bolt);
  const boltW = new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: 0xa8b8ff, transparent: true, opacity: 0.5, toneMapped: false })); boltW.frustumCulled = false; scene.add(boltW);
  // flash k (0..1): the sky and everything outside goes bright blue-white; a bolt at x (or none)
  function setFlash(k, seed = 1, bx0 = -4, bz = 40) {
    scene.backgroundIntensity = 1 + k * 2.2; flashL.intensity = k * 3.5; hemi.intensity = 1.15 + k * 1.6;
    bolt.visible = boltW.visible = k > 0.45; if (bolt.visible) { const r = rng(seed * 97 + 5); let x = bx0, y = 30; for (let i = 0; i < 40; i++) { boltPos.set([x, y, bz], i * 3); y -= 0.8; x += (r() - 0.5) * 2.4; } boltGeo.attributes.position.needsUpdate = true; } }
  function tick(t) { setRain(t); }
  // dawn (k = 1): the warm sky, a warm low sun instead of the moon, no rain, no neon
  function setDawn(k) { scene.background = k > 0.5 ? skies.dawn : skies.storm; rain.visible = k < 0.5; hemi.color.set(0x8a90ff).lerp(new THREE.Color(0xffd0b0), k); hemi.groundColor.set(0x3a2a5a).lerp(new THREE.Color(0x8a6a6a), k);
    moon.color.set(0xb8b8ff).lerp(new THREE.Color(0xffc890), k); moon.intensity = 1.1 + k * 1.2; amb.color.set(0x6a6ab0).lerp(new THREE.Color(0xffd8c0), k); scene.fog.color.set(0x2a2a5e).lerp(new THREE.Color(0xe8b8a8), k); }

  // ---------------------------------------------------------------- props the film moves: a key, the ID card, a hand
  const keyProp = new THREE.Group(); world.add(keyProp);
  { const gold = std("#ffd23f", 0.3, { metalness: 0.6 }); ad(keyProp, mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 18), gold, -0.05, 0, 0)).rotation.x = Math.PI / 2; keyProp.add(bx(0.1, 0.014, 0.02, gold, 0.03, 0, 0)); keyProp.add(bx(0.014, 0.014, 0.03, gold, 0.07, 0, 0.02));
    ad(keyProp, mesh(new THREE.OctahedronGeometry(0.06), std("#c8323a", 0.6), -0.13, 0, 0)).scale.set(1.2, 0.35, 1); keyProp.visible = false; }
  const idC = cv(512, 320), idT = ct(idC);
  const idCard = keep(mesh(new THREE.PlaneGeometry(0.3, 0.19), keepM(idT, { side: THREE.DoubleSide }), 0, TOP + 0.02, 0, false)); idCard.rotation.x = -Math.PI / 2; world.add(idCard); idCard.visible = false;

  celShadeSkip.set(scene, (o) => o.userData.keep);
  const set = { scene, camera, exposure: 1.08, bloom: { strength: 0.5, radius: 0.5, threshold: 0.9 }, post: {}, sunDir };
  focus(V(0, 0, 2));
  setLamp(0); setNeon(); setRooms(() => 0); setKeyLights(() => 0); setShutter(0); setFlash(0); setClock(0); drawBook("NIGHT 1", []); setRain(0);
  return { ...set, set, OW, TOP, LAMP, lampL, hemi, amb, moon, fluo, porch, neonP, tvL, focus, setLamp, setNeon, setRooms, setKeyLights, setShutter, setFlash, setClock, setBreaker, press, drawBook, tick,
    setDawn, stool, rooms, keyLights, phone, tv, tvC, tvT, idC, idT, idCard, keyProp, glass, drops, shut, sign, pillar, cars, puddles, desk, book, rain, rainM };
}
// which meshes celShade should leave alone (crisp text): the film passes celShadeSkip.get(scene) as celShade's `skip`
export const celShadeSkip = new Map();
