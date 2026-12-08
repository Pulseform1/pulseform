// SKY DERBY MOUNTAIN: the world of "Big Wings". A real Sky Derby course (the game's own course generator, seed 1, exported
// with the race in films/big-wings/race.json) turned into a 3D valley: the game's side-view ground line is the valley floor
// running down -z (1 game pixel = SC metres along, SC*VX metres up), its ridges cross the valley with snow on top, its
// updrafts are columns of rising white streaks, its speed rings float where the game put them, its rock spires stand where
// they stood. Up top: a flat summit with the build pits (striped tents, workbenches with the 9x5 build grid, the big
// BUILD clock) and a start gate over the drop. At the bottom: a little modern village, the FINISH arch, a results board.
// Around it all: big snowy peaks, fir forests, a painted sky (clean, saturated: a bright day or a warm golden hour).
// The gliders are built from the game's build grid, part by part (makeDerbyGlider): wings, tail fins, nose cones,
// balloons, rockets, frame, and a seat for the drawn pilot.
import * as THREE from "three";
import { V, clamp, lerp, smooth, rng, canvas, ctex } from "./kit.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const TAU = Math.PI * 2;
export const SC = 0.05, VX = 1.6;
const NP = new Float32Array(512); { const r = rng(4242); for (let i = 0; i < 512; i++) NP[i] = r(); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => NP[(((a * 73 + b * 151) % 512) + 512) % 512]; return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; } return s / n; }

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rod = (a, b, r, mat, seg = 8) => { const d = a.distanceTo(b), m = mesh(new THREE.CylinderGeometry(r, r, d, seg), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };

// ------------------------------------------------------------------ the course, from the game
export function makeCourse(R) {
  const gy = R.ground.y, x0 = R.ground.x0, dx = R.ground.dx, L = R.L;
  const G = (x) => { const i = (x - x0) / dx, a = Math.max(0, Math.min(gy.length - 2, Math.floor(i))), f = clamp(i - a); return lerp(gy[a], gy[a + 1], f); };
  const GL = G(L);
  // the valley floor height (metres) at game x (along the course); flat summit before the launch, a gentle village after
  const Yc = (s) => s <= L ? (GL - G(Math.max(s, -400))) * SC * VX : -(G(s) - GL) * SC * 0.25;
  const Zs = (s) => -s * SC, Sz = (z) => -z / SC;
  // a game position (x along, y down) to metres
  const alt = (y) => (GL - y) * SC * VX;
  return { L, G, GL, Yc, Zs, Sz, alt, summit: Yc(0) };
}

// ------------------------------------------------------------------ a painted sky: clean and saturated
const SKY = {
  day: { top: "#2f7fe0", mid: "#7cc0f4", hor: "#d8f0ff", sun: "#fffbe8", glow: "rgba(255,250,220,", cloud: ["#ffffff", "#e4f0fb", "#b8cfe6"] },
  golden: { top: "#3a62c0", mid: "#e89ab0", hor: "#ffc078", sun: "#fff2c8", glow: "rgba(255,190,110,", cloud: ["#fff0dc", "#ffc0a0", "#d88a98"] },
};
function skyTex(mood, az, el) {
  const P = SKY[mood], Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, P.top); gr.addColorStop(0.6, P.mid); gr.addColorStop(1, P.hor); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = P.hor; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  const su = (Math.atan2(Math.sin(az), Math.cos(az)) / TAU + 0.5) * Wd, sv = (0.5 - Math.asin(Math.min(0.95, el)) / Math.PI) * Hd;
  for (const dxx of [-Wd, 0, Wd]) { const x = su + dxx; const gl = g.createRadialGradient(x, sv, 0, x, sv, 300); gl.addColorStop(0, P.glow + "0.95)"); gl.addColorStop(1, P.glow + "0)"); g.fillStyle = gl; g.fillRect(x - 300, sv - 300, 600, 600);
    g.fillStyle = P.sun; g.beginPath(); g.arc(x, sv, 36, 0, TAU); g.fill(); }
  let s = 11; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 22; k++) { const cx = r() * Wd, cy = Hd * (0.16 + r() * 0.26), w = 140 + r() * 300, h = w * (0.24 + r() * 0.1);
    for (const [col, dy, scl] of [[P.cloud[2], h * 0.2, 1], [P.cloud[1], h * 0.07, 0.96], [P.cloud[0], -h * 0.04, 0.84]]) { g.fillStyle = col;
      for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * scl; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
      for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * scl, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ------------------------------------------------------------------ signs
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g, draw }; return t; }
function bannerDraw(text, bg = "#ff4d6d", fg = "#ffffff", acc = "#ffd23f") {
  return (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = acc; g.fillRect(0, 0, w, h * 0.1); g.fillRect(0, h * 0.9, w, h * 0.1);
    g.font = `400 ${h * 0.56}px 'Luckiest Guy', 'Lilita One', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = h * 0.08; g.strokeStyle = "#1d1b1f"; g.strokeText(text, w / 2, h * 0.54); g.fillStyle = fg; g.fillText(text, w / 2, h * 0.54); };
}
function bunting(a, b, n, sag = 0.8, size = 0.55) {
  const cols = ["#ff3d5e", "#ffd23f", "#2f8cff", "#ffffff", "#2fd06a", "#ff8a2a"].map((hx) => new THREE.Color(hx)), P = [], C = [];
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.7) / n, p0 = a.clone().lerp(b, t0), p1 = a.clone().lerp(b, t1); p0.y -= Math.sin(t0 * Math.PI) * sag; p1.y -= Math.sin(t1 * Math.PI) * sag;
    const m = p0.clone().add(p1).multiplyScalar(0.5); m.y -= size; [p0, p1, m].forEach((p) => P.push(p.x, p.y, p.z)); const c = cols[i % cols.length]; for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
  const m = mesh(geo, std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false); m.userData.noInk = true; return m;
}

// ------------------------------------------------------------------ the gliders (built from the game's 9x5 build grid)
// grid cell "x,y": x 0..8 runs tail to nose (the pilot sits at 4,2), y 0..4 runs across the span. Local -z is the nose.
export const PARTS = { wing: "#f7f6f0", fin: "#ff6a4a", rocket: "#8a8ea0", balloon: "#ff7ad9", nose: "#ffd23f", frame: "#c8a46a" };
export function makeDerbyGlider(design, { color = "#3ec5ff", cell = 0.62 } = {}) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.rotation.order = "YXZ";
  const pos = (cx, cy) => V((cy - 2) * cell, 0, -(cx - 4) * cell);
  const trim = std(color, { roughness: 0.55 }), wingM = std(PARTS.wing, { roughness: 0.6 }), finM = std(PARTS.fin, { roughness: 0.55 }), noseM = std(PARTS.nose, { roughness: 0.45 }),
    frameM = std(PARTS.frame), rockM = std(PARTS.rocket, { roughness: 0.4, metalness: 0.3 }), red = std("#ff4d6d"), balM = std(PARTS.balloon, { roughness: 0.35 });
  const flames = [], balloons = [];
  // the seat (the pilot's cell): a little tub in the team colour
  { const tub = mesh(new THREE.CylinderGeometry(cell * 0.42, cell * 0.34, cell * 0.36, 16), trim, 0, 0.05, 0); body.add(tub); body.add(mesh(new THREE.CylinderGeometry(cell * 0.36, cell * 0.36, 0.04, 16), std("#2a2630"), 0, 0.24, 0)); }
  for (const k in design) {
    const p = design[k], [cx, cy] = k.split(",").map(Number), c = pos(cx, cy);
    if (p === "wing") { const tip = cy === 0 || cy === 4, w = mesh(new THREE.BoxGeometry(cell * 1.0, 0.07, cell * 0.98), wingM, c.x, 0.08 + (tip ? 0.07 : 0), c.z); w.rotation.z = (cy - 2) * -0.06; body.add(w);
      const st = mesh(new THREE.BoxGeometry(cell * 1.0, 0.075, cell * 0.16), trim, c.x, 0.085 + (tip ? 0.07 : 0), c.z - cell * 0.4); st.rotation.z = w.rotation.z; body.add(st); }
    else if (p === "fin") { const sh = new THREE.Shape([new THREE.Vector2(-cell * 0.45, 0), new THREE.Vector2(cell * 0.45, 0), new THREE.Vector2(-cell * 0.4, cell * 0.85)]);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }); geo.translate(0, 0, -0.03); const f = mesh(geo, finM, c.x, 0.08, c.z); f.rotation.y = -Math.PI / 2; body.add(f);
      body.add(bx(0.12, 0.1, cell * 0.9, frameM, c.x, 0.05, c.z)); }
    else if (p === "nose") { const n = mesh(new THREE.ConeGeometry(cell * 0.3, cell * 1.05, 20), noseM, c.x, 0.1, c.z - cell * 0.05); n.rotation.x = -Math.PI / 2; body.add(n); }
    else if (p === "frame") body.add(bx(cell * 0.22, 0.16, cell * 1.0, frameM, c.x, 0.06, c.z));
    else if (p === "rocket") { const r = mesh(new THREE.CylinderGeometry(cell * 0.2, cell * 0.2, cell * 0.85, 16), rockM, c.x, 0.12, c.z); r.rotation.x = Math.PI / 2; body.add(r);
      const band = mesh(new THREE.CylinderGeometry(cell * 0.21, cell * 0.21, cell * 0.12, 16), red, c.x, 0.12, c.z + cell * 0.36); band.rotation.x = Math.PI / 2; body.add(band);
      const fl = mesh(new THREE.ConeGeometry(cell * 0.17, cell * 0.9, 12), new THREE.MeshBasicMaterial({ color: 0xffa030, transparent: true, opacity: 0.9, depthWrite: false }), c.x, 0.12, c.z + cell * 0.9, false); fl.rotation.x = -Math.PI / 2; fl.visible = false; fl.userData.noInk = true; body.add(fl); flames.push(fl); }
    else if (p === "balloon") { const b = new THREE.Group(); b.position.set(c.x, 0, c.z); body.add(b);
      b.add(rod(V(0, 0.1, 0), V(0, 1.25, 0), 0.012, std("#e8e8e8"), 4)); const ball = mesh(new THREE.SphereGeometry(cell * 0.85, 24, 18), balM, 0, 1.25 + cell * 0.8, 0); ball.scale.y = 1.12; b.add(ball);
      const knot = mesh(new THREE.ConeGeometry(0.06, 0.12, 8), balM, 0, 1.25 + cell * 0.02, 0); b.add(knot); balloons.push(b); }
  }
  // the frame spine joining nose to tail (so the parts read as one craft)
  { let mn = 4, mx = 4; for (const k in design) { const [cx, cy] = k.split(",").map(Number); if (cy === 2) { mn = Math.min(mn, cx); mx = Math.max(mx, cx); } }
    if (mx > mn) body.add(bx(0.1, 0.08, (mx - mn) * cell, frameM, 0, 0.02, -((mn + mx) / 2 - 4) * cell)); }
  g.userData.seat = V(0, 0.18, 0.02);
  g.userData.flames = flames; g.userData.balloons = balloons; g.userData.body = body;
  g.userData.pose = (p, pitch = 0, yaw = 0, roll = 0) => { g.position.copy(p); g.rotation.set(pitch, yaw, roll); g.updateMatrixWorld(true); return g; };
  g.userData.seatWorld = () => { g.updateMatrixWorld(true); return g.localToWorld(g.userData.seat.clone()); };
  return g;
}

// ------------------------------------------------------------------ the world
export async function createSkyDerby(R) {
  const CO = makeCourse(R), { L, Yc, Zs } = CO;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.2, 12000);
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.06;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 1600; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xbfe0ff, 0x4a7a3a, 0.35), amb = new THREE.AmbientLight(0xffffff, 0.5); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xcfe6fb, 500, 3600);

  // the valley: floor follows the course; the sides climb into slopes, then walls
  const halfW = (s) => 30 + 7 * Math.sin(s * 0.0006 + 1.2) + 4 * Math.sin(s * 0.0017);
  const H = (X, Z) => {
    const s = -Z / SC, c = Yc(Math.min(s, L + 3000)), w = halfW(s), d = Math.max(0, Math.abs(X) - w);
    let h = c + Math.pow(d, 1.3) * 0.38 + Math.max(0, Math.abs(X) - 140) * 0.9 + (fbm(X * 0.02 + 7, Z * 0.02, 3) - 0.5) * (2 + d * 0.12);
    if (s < 200) { const k = smooth(-300, 120, s); h = lerp(Yc(0) + Math.pow(Math.max(0, Math.abs(X) - 70), 1.25) * 0.5 + (fbm(X * 0.03, Z * 0.03, 2) - 0.5) * 2, h, k); }   // the flat summit
    if (s < -900) h += Math.pow((-900 - s) * SC, 1.15) * 1.2;   // the mountain climbs on behind the summit
    return h;
  };
  CO.H = H; CO.halfW = halfW;
  const snowAt = (X, Z, h) => { const s = -Z / SC; let snow = h - Yc(Math.min(s, L)) > 95 + fbm(X * 0.05, Z * 0.05, 2) * 25; for (const rg of R.ridges) { const k = (s - rg.x) / rg.w; if (Math.abs(k) < 0.3 + fbm(X * 0.08, 3, 2) * 0.1 && h - Yc(Math.min(s, L)) > 14) snow = true; } return snow && !(s < 260 && Math.abs(X) < 90); };
  {
    const xs = [], zs = []; for (let x = -420; x <= 420; x += x > -160 && x < 160 ? 3 : 8) xs.push(x); for (let z = 110; z >= -1000; z -= 3) zs.push(z);
    const P = [], C = [], I = [], col = new THREE.Color();
    const GRASS = new THREE.Color("#4fb846"), GRASS2 = new THREE.Color("#3a9c46"), FOREST = new THREE.Color("#2f8a4a"), ROCK = new THREE.Color("#8c94a6"), SNOW = new THREE.Color("#f6fbff"), PATH = new THREE.Color("#7ccc52");
    zs.forEach((z) => xs.forEach((x) => {
      const h = H(x, z); P.push(x, h, z);
      const hx = H(x + 1, z) - H(x - 1, z), hz = H(x, z + 1) - H(x, z - 1), steep = Math.hypot(hx, hz) / 2, rel = h - Yc(Math.min(-z / SC, L));
      const sB = -z / SC;   // (the peak behind the summit is snowy too)
      if (snowAt(x, z, h) || (sB < -760 && h - Yc(0) > 28 + fbm(x * 0.05, z * 0.05, 2) * 10)) col.copy(SNOW); else if (steep > 1.25) col.copy(ROCK); else if (rel > 6) col.copy(FOREST).lerp(GRASS2, fbm(x * 0.04, z * 0.04, 2)); else col.copy(GRASS).lerp(PATH, clamp(1 - Math.abs(x) / 12) * 0.5);
      col.offsetHSL(0, 0, (fbm(x * 0.15, z * 0.15, 2) - 0.5) * 0.05); C.push(col.r, col.g, col.b);
    }));
    const nx = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; I.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
    const t = mesh(geo, std(0xffffff, { vertexColors: true, roughness: 0.95 }), 0, 0, 0, false); t.receiveShadow = true; t.userData.noInk = true; scene.add(t);
  }
  // big peaks all around: rock cones with snow caps
  {
    const rockM = std("#7e88a0", { roughness: 0.9 }), snowM = std("#f8fcff", { roughness: 0.8 }), r = rng(77), peaks = new THREE.Group();
    const peak = (x, z, h, rad) => { const base = H(Math.sign(x) * Math.min(Math.abs(x), 400), Math.max(-990, Math.min(100, z))) - 30;
      const geo = new THREE.ConeGeometry(rad, h, 7, 4); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (y + h / 2) / h; if (k > 0.02 && k < 0.98) { p.setX(i, p.getX(i) * (0.9 + r() * 0.22)); p.setZ(i, p.getZ(i) * (0.9 + r() * 0.22)); } } geo.computeVertexNormals();
      const m = mesh(geo, rockM, x, base + h / 2, z, false); m.userData.noInk = true; m.rotation.y = r() * TAU; peaks.add(m);
      const cap = new THREE.ConeGeometry(rad * 0.38, h * 0.38, 7, 1); const cm = mesh(cap, snowM, x, base + h - h * 0.19 + 0.5, z, false); cm.rotation.y = m.rotation.y; cm.scale.set(1.04, 1, 1.04); cm.userData.noInk = true; peaks.add(cm); };
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, z = 200 - (i / 26) * 1500 + (r() - 0.5) * 60, x = side * (520 + r() * 700); peak(x, z, 380 + r() * 520, 260 + r() * 220); }
    for (let i = 0; i < 7; i++) { peak((i - 3) * 260 + (r() - 0.5) * 80, 650 + r() * 300, 520 + r() * 300, 300 + r() * 120); }
    for (let i = 0; i < 6; i++) { peak((i - 2.5) * 320, -1700 - r() * 600, 300 + r() * 260, 280 + r() * 160); }
    scene.add(peaks);
  }
  // fir forests on the slopes (instanced, two sizes)
  {
    const fir = (() => { const parts = [], tr = new THREE.CylinderGeometry(0.25, 0.32, 1.6, 6); tr.translate(0, 0.8, 0); const tc = new THREE.Color("#7a4a2a"); parts.push(paint(tr, tc));
      const gc = [new THREE.Color("#2f9a50"), new THREE.Color("#268a48"), new THREE.Color("#3aaa58")];
      for (let k = 0; k < 3; k++) { const c = new THREE.ConeGeometry(2.2 - k * 0.55, 3.2 - k * 0.5, 9); c.translate(0, 2.2 + k * 1.7, 0); parts.push(paint(c, gc[k])); }
      return mergeGeometries(parts); })();
    function paint(geo, c) { const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); return geo.toNonIndexed ? geo.index ? geo.toNonIndexed() : geo : geo; }
    const r = rng(9), M = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < 4000 && M.length < 1800; i++) { const z = 60 - r() * 1000, s = -z / SC, side = r() < 0.5 ? -1 : 1, x = side * (halfW(s) + 4 + r() * 150), h = H(x, z), rel = h - Yc(Math.min(s, L));
      if (snowAt(x, z, h) || rel > 95 || rel < 1.5) continue; if (s < 300 && Math.abs(x) < 80) continue; if (fbm(x * 0.03, z * 0.03, 2) < 0.42) continue;
      const sc2 = 1.2 + r() * 1.4; q.setFromAxisAngle(V(0, 1, 0), r() * TAU); m4.compose(V(x, h - 0.3, z), q, V(sc2, sc2 * (0.9 + r() * 0.3), sc2)); M.push(m4.clone()); }
    const im = new THREE.InstancedMesh(fir, std(0xffffff, { vertexColors: true, roughness: 0.9 }), M.length); M.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }
  const world = new THREE.Group(); scene.add(world);
  const at = (x, z, dy = 0) => V(x, H(x, z) + dy, z);

  // ---- the course things: rings, spires, updrafts (game positions)
  const ringM = std("#ffd23f", { roughness: 0.3, metalness: 0.2, emissive: new THREE.Color("#ffb000"), emissiveIntensity: 0.55 });
  const laneX = (s) => 3.5 * Math.sin(s * 0.0011 + 0.4);   // the racing line wanders a little across the valley
  CO.laneX = laneX;
  const rings = R.rings.map((rg) => { const m = mesh(new THREE.TorusGeometry(2.4, 0.26, 12, 40), ringM, laneX(rg.x), CO.alt(rg.y), Zs(rg.x)); m.userData.s = rg.x; world.add(m); return m; });
  const spireM = std("#9a8e8e", { roughness: 0.9 }), spireD = std("#7a6e70", { roughness: 0.9 }), rs = rng(5);
  const spires = R.spires.map((sp, i) => { const s = sp.x, z = Zs(s), x = (i % 2 ? 1 : -1) * (6 + rs() * 9), base = H(x, z) - 1, h = sp.h * SC * VX * 1.05, rad = sp.w * SC * 0.55 * 1.6;
    const gp = new THREE.Group(); gp.position.set(x, base, z); world.add(gp);
    const geo = new THREE.CylinderGeometry(rad * 0.18, rad, h, 7, 5); const p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const yy = p.getY(k); p.setX(k, p.getX(k) * (0.85 + rs() * 0.3) + Math.sin(yy * 0.4) * 0.3); p.setZ(k, p.getZ(k) * (0.85 + rs() * 0.3)); } geo.computeVertexNormals();
    gp.add(mesh(geo, i % 2 ? spireM : spireD, 0, h / 2, 0)); gp.add(mesh(new THREE.DodecahedronGeometry(rad * 0.8, 0), spireD, rad * 0.6, rad * 0.3, rad * 0.4)); gp.userData.top = base + h; return gp; });
  // updrafts: columns of rising white streaks across the valley (only the ones that lift; the game's downdrafts sink)
  const streakM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const drafts = R.drafts.filter((d) => d.s > 0).map((d) => { const g = new THREE.Group(), s = d.x, z = Zs(s), r = rng(Math.round(s)), list = [];
    for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * 2 * (halfW(s) + 6), dz = (r() - 0.5) * d.w * SC * 2, base = H(x, z + dz), m = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 3.2 + r() * 2.2), streakM); m.userData = { x, dz, base, ph: r(), sp: 0.7 + r() * 0.5, top: 28 + d.s * SC * 0.9, noInk: true }; m.castShadow = false; g.add(m); list.push(m); }
    world.add(g); g.userData = { s, list, z }; return g; });
  function streaks(t, camPos) { drafts.forEach((d) => d.userData.list.forEach((m) => { const u = m.userData, k = (t * 0.22 * u.sp + u.ph) % 1; m.position.set(u.x, u.base + 1 + k * u.top, d.userData.z + u.dz); m.material.opacity = 0.75;
    m.scale.y = 1; if (camPos) { m.rotation.y = Math.atan2(camPos.x - u.x, camPos.z - d.userData.z - u.dz); } m.visible = Math.sin(k * Math.PI) > 0.08; })); }

  // ---- the summit: build pits, the BUILD clock, the start gate
  const SUM = Yc(0), sum = (x, z, dy = 0) => V(x, H(x, z) + dy, z);
  const pits = new THREE.Group(); world.add(pits);
  const TENTC = ["#ff4d6d", "#3ec5ff", "#ffd23f", "#2fd06a", "#a05aff", "#ff8a2a", "#ff7ad9", "#5a6aff"];
  const tents = [], benches = [];
  for (let i = 0; i < 8; i++) { const side = i < 4 ? -1 : 1, k = i % 4, x = side * (13 + 0 * k), z = 30 - k * 10.5, base = sum(x, z);
    const tg = new THREE.Group(); tg.position.copy(base); tg.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2; pits.add(tg);
    const legM = std("#e8e8ee", { metalness: 0.3, roughness: 0.4 }); for (const [lx, lz] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) tg.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.2, 8), legM, lx, 1.6, lz));
    const roof = new THREE.ConeGeometry(4.7, 1.6, 4, 1); roof.rotateY(Math.PI / 4); const rc = new THREE.Color(TENTC[i]);
    { const p = roof.attributes.position, cc = new Float32Array(p.count * 3); for (let v = 0; v < p.count; v++) { const a = Math.atan2(p.getZ(v), p.getX(v)), st = Math.floor(((a + Math.PI) / TAU) * 8) % 2; const c = st ? rc : new THREE.Color("#ffffff"); cc.set([c.r, c.g, c.b], v * 3); } roof.setAttribute("color", new THREE.BufferAttribute(cc, 3)); }
    const rf = mesh(roof.toNonIndexed(), std(0xffffff, { vertexColors: true, roughness: 0.6 }), 0, 4.0, 0); tg.add(rf);
    const val = bx(6.6, 0.5, 0.05, std(TENTC[i]), 0, 2.98, 3.3); tg.add(val);
    // the workbench with the build grid (9x5 cells, like the game)
    const bench = new THREE.Group(); bench.position.set(0, 0, 0.4); tg.add(bench);
    bench.add(bx(3.6, 0.12, 2.2, std("#c8a46a"), 0, 0.92, 0)); for (const [lx, lz] of [[-1.6, -0.9], [1.6, -0.9], [-1.6, 0.9], [1.6, 0.9]]) bench.add(bx(0.12, 0.9, 0.12, std("#8a6a4a"), lx, 0.45, lz));
    const grid = signTex((g, w, h) => { g.fillStyle = "#24344a"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(160,210,255,.55)"; g.lineWidth = 4; for (let a = 0; a <= 9; a++) { g.beginPath(); g.moveTo(a * w / 9, 0); g.lineTo(a * w / 9, h); g.stroke(); } for (let b = 0; b <= 5; b++) { g.beginPath(); g.moveTo(0, b * h / 5); g.lineTo(w, b * h / 5); g.stroke(); } }, 900, 500);
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ map: grid })); gm.rotation.x = -Math.PI / 2; gm.position.set(0, 0.985, 0); gm.userData.noInk = true; bench.add(gm);
    tents.push(tg); benches.push(bench); }
  // the big BUILD clock board at the foot of the pit lane, facing up it (the gate and the drop behind)
  const clockTex = signTex((g, w, h) => drawClock(g, w, h, 45), 1024, 640);
  function drawClock(g, w, h, secs) { g.fillStyle = "#1d1b2a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h * 0.3);
    g.font = `400 ${h * 0.2}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1d1b2a"; g.fillText("BUILD TIME", w / 2, h * 0.16);
    g.font = `700 ${h * 0.5}px 'Chakra Petch', monospace`; g.fillStyle = secs <= 10 ? "#ff4d6d" : "#7cf2ff"; g.shadowColor = g.fillStyle; g.shadowBlur = 30; g.fillText(`0:${String(Math.max(0, Math.ceil(secs))).padStart(2, "0")}`, w / 2, h * 0.66); g.shadowBlur = 0; }
  const clockBoard = new THREE.Group(); clockBoard.position.copy(sum(-6.5, 1.0)); pits.add(clockBoard);
  { for (const s of [-1, 1]) clockBoard.add(mesh(new THREE.CylinderGeometry(0.18, 0.2, 6, 10), std("#2a2630"), s * 3.4, 3, 0));
    clockBoard.add(bx(7.4, 4.8, 0.4, std("#2a2630"), 0, 5.4, 0)); const f = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.375), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false })); f.position.set(0, 5.4, 0.22); f.userData.noInk = true; clockBoard.add(f); }
  let clockShown = 45; const setClock = (s) => { const v = Math.max(0, Math.ceil(s)); if (v === clockShown) return; clockShown = v; drawClock(clockTex.userData.g, 1024, 640, v); clockTex.needsUpdate = true; };
  // the start gate: two pylons and a SKY DERBY banner over a deck that runs out over the drop
  const LAUNCH_S = 200, gateZ = Zs(LAUNCH_S) + 2, gate = new THREE.Group(); gate.position.copy(sum(0, gateZ)); world.add(gate);
  { const pyl = std("#ff4d6d", { roughness: 0.5 }), wh = std("#ffffff", { roughness: 0.5 });
    for (const s of [-1, 1]) { gate.add(bx(1.4, 9, 1.4, pyl, s * 11, 4.5, 0)); for (let k = 0; k < 4; k++) gate.add(bx(1.45, 0.5, 1.45, wh, s * 11, 1.2 + k * 2.2, 0)); gate.add(mesh(new THREE.SphereGeometry(0.9, 16, 12), std("#ffd23f", { emissive: 0x6a4a00, emissiveIntensity: 0.4 }), s * 11, 9.6, 0)); }
    const bt = signTex(bannerDraw("SKY DERBY"), 1400, 300); for (const f of [0, 1]) { const ban = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 4.4), new THREE.MeshBasicMaterial({ map: bt })); ban.position.set(0, 7.2, f ? -0.05 : 0.05); ban.rotation.y = f * Math.PI; ban.userData.noInk = true; gate.add(ban); }
    gate.add(bunting(V(-11, 9, 0), V(-24, 3, 10), 12)); gate.add(bunting(V(11, 9, 0), V(24, 3, 10), 12));
    // the launch deck: a plank deck from the gate out to the lip
    const deckM = std("#d8a468"), deckM2 = std("#c8945a"); for (let k = 0; k < 14; k++) gate.add(bx(16, 0.25, 0.9, k % 2 ? deckM : deckM2, 0, 0.15, -k * 0.95 + 4));
    for (const s of [-1, 1]) gate.add(bx(0.4, 1.0, 13.6, std("#8a5a32"), s * 8.1, 0.5, -2.2)); }
  // flags along the summit
  const flags = []; for (let i = 0; i < 10; i++) { const f = new THREE.Group(), s = i % 2 ? 1 : -1, z = 52 - Math.floor(i / 2) * 9; f.position.copy(sum(s * 21, z)); f.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), std("#e8e8ee"), 0, 3, 0));
    const cl = mesh(new THREE.PlaneGeometry(2.0, 1.2), std(TENTC[i % 8], { side: THREE.DoubleSide }), 1.0, 5.3, 0, false); cl.userData.noInk = true; f.add(cl); f.userData.cl = cl; world.add(f); flags.push(f); }

  // ---- the village at the bottom and the finish
  const FIN_S = L, finZ = Zs(FIN_S), village = new THREE.Group(); world.add(village);
  const ROOF = ["#ff4d6d", "#3e7cff", "#ffb020", "#2fbf6a", "#7a5aff", "#ff7a3a"], WALL = ["#fff4e2", "#ffe6c8", "#e8f4ff", "#fff0f4", "#f0ffe8"];
  const chalet = (r, i) => { const g = new THREE.Group(), w = 6 + r() * 3, d = 7 + r() * 3, h = 4 + r() * 2.5, wall = std(WALL[i % WALL.length]), roofM = std(ROOF[i % ROOF.length], { roughness: 0.55 });
    g.add(bx(w, h, d, wall, 0, h / 2, 0)); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.6, 0), new THREE.Vector2(w / 2 + 0.6, 0), new THREE.Vector2(0, w * 0.42)]);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 1.2, bevelEnabled: false }); rg.translate(0, 0, -(d + 1.2) / 2); g.add(mesh(rg, roofM, 0, h, 0));
    const win = std("#3a5a8a", { roughness: 0.2, emissive: 0x1a2a4a, emissiveIntensity: 0.3 }); for (const s of [-1, 1]) { g.add(bx(1.2, 1.2, 0.1, win, s * w * 0.25, h * 0.6, d / 2 + 0.05)); g.add(bx(1.5, 0.18, 0.3, std("#ffffff"), s * w * 0.25, h * 0.6 - 0.75, d / 2 + 0.1)); }
    g.add(bx(1.3, 2.2, 0.12, std("#8a5a3a"), 0, 1.1, d / 2 + 0.06)); return g; };
  { const r = rng(3); for (let i = 0; i < 26; i++) { const s = FIN_S + 300 + r() * 1300, side = i % 2 ? 1 : -1, x = side * (16 + r() * 50), z = Zs(s); if (Math.abs(x) < 15) continue; const c = chalet(r, i); c.position.copy(at(x, z, -0.2)); c.rotation.y = (side < 0 ? Math.PI / 2 : -Math.PI / 2) + (r() - 0.5) * 0.3; village.add(c); } }
  const finish = new THREE.Group(); finish.position.copy(at(0, finZ)); world.add(finish);
  { // an inflatable arch: a fat tube in red and yellow segments
    const segs = 26, R0 = 13; for (let i = 0; i < segs; i++) { const a0 = Math.PI * i / segs, a1 = Math.PI * (i + 1) / segs, p0 = V(Math.cos(a0) * R0, Math.sin(a0) * R0 * 0.85, 0), p1 = V(Math.cos(a1) * R0, Math.sin(a1) * R0 * 0.85, 0);
      const m = rod(p0, p1, 1.25, std(i % 2 ? "#ffd23f" : "#ff3d5e", { roughness: 0.45 }), 14); finish.add(m); }
    const ft = signTex(bannerDraw("FINISH", "#1d1b2a", "#ffffff", "#ffd23f"), 1200, 300); for (const f of [0, 1]) { const ban = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.5), new THREE.MeshBasicMaterial({ map: ft })); ban.position.set(0, 9.0, f ? -0.4 : 0.4); ban.rotation.y = f * Math.PI; ban.userData.noInk = true; finish.add(ban); }
    finish.add(bunting(V(-13, 1.5, 0), V(-30, 6, 10), 12)); finish.add(bunting(V(13, 1.5, 0), V(30, 6, 10), 12));
    // the chequered line on the ground
    const ck = signTex((g, w, h) => { for (let a = 0; a < 16; a++) for (let b = 0; b < 2; b++) { g.fillStyle = (a + b) % 2 ? "#1d1b2a" : "#ffffff"; g.fillRect(a * w / 16, b * h / 2, w / 16, h / 2); } }, 1024, 128);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.6), new THREE.MeshBasicMaterial({ map: ck })); line.rotation.x = -Math.PI / 2; line.position.y = 0.15; line.userData.noInk = true; finish.add(line); }
  // the results board, beside the finish: rows filled in by the film (board.set(rows, k))
  const boardTex = signTex(() => {}, 1024, 1280);
  const board = new THREE.Group(); board.position.copy(at(-22, finZ - 12)); board.rotation.y = 0.5; world.add(board);
  { for (const s of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.22, 0.25, 4, 10), std("#2a2630"), s * 4.2, 2, 0)); board.add(bx(9.2, 11.4, 0.5, std("#2a2630"), 0, 9.2, 0));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 11), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.position.set(0, 9.2, 0.27); f.userData.noInk = true; board.add(f); }
  let boardKey = ""; board.userData.set = (rows, k = 1, hi = -1) => { const key = rows.length + "|" + k.toFixed(2) + "|" + hi; if (key === boardKey) return; boardKey = key;
    const g = boardTex.userData.g, w = 1024, h = 1280; g.fillStyle = "#151a2e"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, 170);
    g.font = "400 112px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#151a2e"; g.fillText("RESULTS", w / 2, 92);
    rows.forEach((r, i) => { const y = 250 + i * 130, show = clamp(k * rows.length - i); if (show <= 0) return; g.globalAlpha = show;
      if (i === hi) { g.fillStyle = "rgba(255,77,109,.35)"; g.fillRect(20, y - 58, w - 40, 116); }
      g.fillStyle = i === 0 ? "#ffd23f" : "#ffffff"; g.font = "700 84px 'Chakra Petch', monospace"; g.textAlign = "left"; g.fillText(`${i + 1}`, 50, y + 4);
      g.fillStyle = r.col; g.beginPath(); g.arc(190, y, 30, 0, TAU); g.fill();
      g.fillStyle = "#ffffff"; g.font = "400 80px 'Luckiest Guy', sans-serif"; g.fillText(r.name, 250, y + 6);
      g.textAlign = "right"; g.font = "700 76px 'Chakra Petch', monospace"; g.fillStyle = i === hi ? "#ff8aa0" : "#7cf2ff"; g.fillText(r.time, w - 50, y + 4); g.globalAlpha = 1; });
    boardTex.needsUpdate = true; };

  // ---- moods: a clean bright day, a warm golden hour
  let mood = null; const sunDir = new THREE.Vector3(), skyCache = {};
  const LM = { day: [0xffffff, 1.75, 0xbfe0ff, 0.42, 0xcfe6fb, 0.48], golden: [0xffeedd, 1.7, 0xb4d0ff, 0.44, 0xf2e4dc, 0.48] };
  function setMood(m, o = {}) {
    mood = m; const az = o.az ?? (m === "day" ? -1.25 : -2.1), el = o.el ?? (m === "day" ? 0.62 : 0.28);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2) + el.toFixed(2); scene.background = skyCache[key] ||= skyTex(m, az, el);
    const l = LM[m]; sun.color.set(l[0]); sun.intensity = o.sunI ?? l[1]; hemi.color.set(l[2]); hemi.intensity = l[3]; scene.fog.color.set(l[4]); amb.intensity = l[5];
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 600); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const flutter = (t) => flags.forEach((f, i) => (f.userData.cl.rotation.y = Math.sin(t * 3 + i) * 0.4));
  setMood("day"); focus(V(0, SUM, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, CO, H, at, sum, rings, spires, drafts, streaks, tents, benches, clockBoard, setClock, gate, finish, board, flags, flutter, village, LAUNCH_S, get mood() { return mood; } };
}
