// The Guest (Check In, from Lights Out Motel): a very tall, starved man in a soaked raincoat. Cold grey skin with veins
// and blotches under it, deep eye sockets, wet bloodshot eyes with pinprick pupils that never blink (when they finally do,
// a milky membrane slides across sideways), slicked-back wet hair, and a grin that splits all the way toward his ears when
// his jaw drops. Six digits on each hand (five long fingers and a thumb) with long dirty nails.
//   const g = makeGuest(); g.pose({ t, stoop, tilt, turn, nod, jaw, blink, shine, twitch, armR: { raise, out, elbow } })
//   const h = makeHand({ side }); h.pose({ curl: [..6], lift: [..6], spread })   (on its own, for close-ups)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { radialGlow } from "./textures.js";

const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const G = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
const lerp = (a, b, k) => a + (b - a) * k;

// ---------------------------------------------------------------- procedural textures (all tile)
function fbm(N, octaves) {
  const out = new Float32Array(N * N);
  for (const [cells, amp] of octaves) {
    const g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = Math.random();
    for (let y = 0; y < N; y++) { const fy = (y / N) * cells, iy = Math.floor(fy), ty = fy - iy, sy = ty * ty * (3 - 2 * ty), y0 = iy % cells, y1 = (iy + 1) % cells;
      for (let x = 0; x < N; x++) { const fx = (x / N) * cells, ix = Math.floor(fx), tx = fx - ix, sx = tx * tx * (3 - 2 * tx), x0 = ix % cells, x1 = (ix + 1) % cells;
        const a = g[x0 + y0 * cells], b = g[x1 + y0 * cells], c = g[x0 + y1 * cells], d = g[x1 + y1 * cells];
        out[x + y * N] += amp * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy); } }
  }
  return out;
}
function canvasTex(c, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
function normalFrom(H, N, strength) {   // height field -> tangent-space normal map
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = (xx, yy) => H[((xx + N) % N) + ((yy + N) % N) * N];
    let nx = (h(x - 1, y) - h(x + 1, y)) * strength, ny = (h(x, y + 1) - h(x, y - 1)) * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (x + y * N) * 4; d[i] = (nx * 0.5 + 0.5) * 255; d[i + 1] = (ny * 0.5 + 0.5) * 255; d[i + 2] = (nz * 0.5 + 0.5) * 255; d[i + 3] = 255; }
  g.putImageData(im, 0, 0); return c;
}
let SKIN = null;
function skinMaps() {   // albedo detail (blotches, veins, pores) and a normal map (pores, fine creases, raised veins)
  if (SKIN) return SKIN;
  const N = 512, mott = fbm(N, [[4, 0.5], [8, 0.3], [16, 0.2]]), fine = fbm(N, [[48, 0.35], [96, 0.35], [192, 0.3]]), crease = fbm(N, [[24, 0.6], [64, 0.4]]);
  const vc = document.createElement("canvas"); vc.width = vc.height = N; const vg = vc.getContext("2d"); vg.lineCap = "round"; vg.strokeStyle = "#fff";
  const walk = (x, y, a, w, n) => { for (let s = 0; s < n; s++) { const nx = x + Math.cos(a) * 5, ny = y + Math.sin(a) * 5;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { vg.lineWidth = w; vg.globalAlpha = 0.85; vg.beginPath(); vg.moveTo(x + ox, y + oy); vg.lineTo(nx + ox, ny + oy); vg.stroke(); }
      x = nx; y = ny; a += (Math.random() - 0.5) * 0.7; w *= 0.982; if (Math.random() < 0.06 && w > 0.9) walk(x, y, a + (Math.random() < 0.5 ? 0.9 : -0.9), w * 0.7, n - s); } };
  for (let i = 0; i < 16; i++) walk(Math.random() * N, Math.random() * N, Math.random() * 6.28, 1.6 + Math.random() * 1.8, 50);
  const vd = vg.getImageData(0, 0, N, N).data;
  const H = new Float32Array(N * N), ac = document.createElement("canvas"); ac.width = ac.height = N; const ag = ac.getContext("2d"), im = ag.createImageData(N, N), d = im.data;
  const pores = new Float32Array(N * N); for (let i = 0; i < 9000; i++) { const x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N), r = Math.random() < 0.2 ? 2 : 1; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) pores[((x + dx + N) % N) + ((y + dy + N) % N) * N] = Math.max(pores[((x + dx + N) % N) + ((y + dy + N) % N) * N], 1 - Math.hypot(dx, dy) / (r + 1)); }
  for (let i = 0; i < N * N; i++) {
    const v = vd[i * 4] / 255, m = mott[i], f = fine[i], p = pores[i], cr = Math.exp(-(((crease[i] - 0.5) / 0.03) ** 2));
    let r = 205, g = 205, b = 205; const k = 0.9 + 0.2 * (m - 0.5) + 0.06 * (f - 0.5);
    r *= k; g *= k; b *= k;
    const bl = sm(0.55, 0.75, m) * 0.35; r = lerp(r, 150, bl); g = lerp(g, 135, bl); b = lerp(b, 165, bl);   // purple-grey blotches
    r = lerp(r, 140, v * 0.22); g = lerp(g, 150, v * 0.22); b = lerp(b, 180, v * 0.26);   // veins
    r *= 1 - p * 0.1; g *= 1 - p * 0.11; b *= 1 - p * 0.1; 
    d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = 255;
    H[i] = f * 0.5 - p * 0.6 + v * 0.35 - cr * 0.25;
  }
  ag.putImageData(im, 0, 0);
  SKIN = { albedo: ac, normal: normalFrom(H, N, 2.2) }; return SKIN;
}
let FAB = null;
function fabricNormal() { if (FAB) return FAB; const N = 256, a = fbm(N, [[32, 0.5], [128, 0.5]]), H = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[x + y * N] = a[x + y * N] * 0.6 + 0.25 * Math.sin((x + y) * 0.9) * 0.5; FAB = normalFrom(H, N, 1.4); return FAB; }
let HAIRN = null;
function hairNormal() { if (HAIRN) return HAIRN; const N = 256, H = new Float32Array(N * N), cols = fbm(N, [[64, 1]]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[x + y * N] = cols[x + (Math.floor(y / 32) % 8) * N] + 0.15 * Math.sin(x * 1.7); HAIRN = normalFrom(H, N, 3); return HAIRN; }
function hairline() {   // alpha for the hair cap: solid on top, a ragged edge with thin wet strands at the hairline
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#fff";
  for (let x = 0; x < 512; x += 2) { const e = 256 * (0.16 + 0.05 * Math.sin(x * 0.05) + 0.03 * Math.sin(x * 0.21) + Math.random() * 0.04); g.fillRect(x, e, 2, 256 - e); if (Math.random() < 0.35) g.fillRect(x, e - Math.random() * 26, 1, 26); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; return t;
}
function eyeTexture() {   // sclera (yellowed, veined, darker at the rim), a pale grey iris and a pinprick pupil, centred at u .5 (the front)
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#c4bcac"; g.fillRect(0, 0, 512, 256);
  const cx = 256, cy = 128;
  const edge = g.createRadialGradient(cx, cy, 30, cx, cy, 150); edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(90,40,30,.55)"); g.fillStyle = edge; g.fillRect(0, 0, 512, 256);
  g.lineCap = "round"; for (let i = 0; i < 46; i++) { let a = Math.random() * 6.28, r = 150, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8, w = 1.4 + Math.random() * 1.6; g.strokeStyle = `rgba(${150 + Math.random() * 60},20,20,${0.45 + Math.random() * 0.35})`;
    for (let s = 0; s < 18 && r > 34; s++) { a += (Math.random() - 0.5) * 0.25; r -= 5 + Math.random() * 3; const nx = cx + Math.cos(a) * r, ny = cy + Math.sin(a) * r * 0.8; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; w *= 0.9; } }
  const ir = 27; const ig = g.createRadialGradient(cx, cy, 3, cx, cy, ir); ig.addColorStop(0, "#5a6262"); ig.addColorStop(0.35, "#9ba6a4"); ig.addColorStop(0.85, "#8a9692"); ig.addColorStop(1, "#2a2e2c");
  g.fillStyle = ig; g.beginPath(); g.arc(cx, cy, ir, 0, 7); g.fill();
  for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28; g.strokeStyle = `rgba(${Math.random() < 0.5 ? "230,236,230" : "40,46,44"},.35)`; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5); g.lineTo(cx + Math.cos(a) * ir * 0.95, cy + Math.sin(a) * ir * 0.95); g.stroke(); }
  g.fillStyle = "#020202"; g.beginPath(); g.arc(cx, cy, 4.5, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------------------------------------------------------------- materials
export function guestSkin({ repeat = [7, 4], color = 0xc4c8cc } = {}) {
  const s = skinMaps(), map = canvasTex(s.albedo), nrm = canvasTex(s.normal, false); map.repeat.set(...repeat); nrm.repeat.set(...repeat);
  return new THREE.MeshPhysicalMaterial({ color, map, normalMap: nrm, normalScale: new THREE.Vector2(0.38, 0.38), roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.35, sheen: 0.5, sheenColor: new THREE.Color(0x8a96a8), sheenRoughness: 0.6, vertexColors: false });
}

// ---------------------------------------------------------------- a hand: wrist at the origin, fingers along +z, palm down (-y)
// Each digit is one smooth tapered tube through its joints (rebuilt when it bends), with bony knuckles and a long nail.
function makeDigit(skin, nailM, { base, yaw = 0, pitch = 0, roll = 0, lens, r0 }) {
  const RAD = 14, SEG = 36, geo = new THREE.BufferGeometry(), pos = new Float32Array((SEG + 1) * RAD * 3 + 3), idx = [];
  for (let i = 0; i < SEG; i++) for (let j = 0; j < RAD; j++) { const a = i * RAD + j, b = i * RAD + (j + 1) % RAD, c = a + RAD, d = b + RAD; idx.push(a, c, b, b, c, d); }
  const tip = (SEG + 1) * RAD; for (let j = 0; j < RAD; j++) idx.push(SEG * RAD + j, tip, SEG * RAD + (j + 1) % RAD);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
  const uv = new Float32Array((SEG + 1) * RAD * 2 + 2); for (let i = 0; i <= SEG; i++) for (let j = 0; j < RAD; j++) { uv[(i * RAD + j) * 2] = j / RAD; uv[(i * RAD + j) * 2 + 1] = i / SEG; } geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, skin); mesh.frustumCulled = false;
  const nail = new THREE.Mesh(new RoundedBoxGeometry(r0 * 1.55, 0.0017, 0.019, 2, 0.0008), nailM);
  const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, "YXZ")), total = lens.reduce((a, b) => a + b, 0);
  const curve = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3()));
  const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Matrix4(), tipV = new THREE.Vector3();
  function bend(angles) {
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(q0), dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q0);
    const pts = [base.clone().addScaledVector(dir, -0.012), base.clone()]; let p = base.clone();
    lens.forEach((L, i) => { dir.applyAxisAngle(side, angles[i] || 0); p = p.clone().addScaledVector(dir, L); pts.push(p); });
    pts.push(p.clone().addScaledVector(dir, 0.004)); curve.points = pts; tipV.copy(p);
    const joints = [0.012]; lens.reduce((acc, L) => { joints.push(acc + L); return acc + L; }, 0.012); const full = total + 0.016;
    for (let i = 0; i <= SEG; i++) {
      const k = i / SEG; curve.getPointAt(k, P); curve.getTangentAt(k, T); U.crossVectors(side, T).normalize(); S.crossVectors(T, U).normalize();
      const sDist = k * full; let r = r0 * (1 - 0.32 * k);
      for (let j = 1; j < joints.length - 1; j++) r *= 1 + 0.16 * Math.exp(-(((sDist - joints[j]) / 0.006) ** 2));   // knuckles
      r *= 1 - 0.07 * Math.exp(-(((sDist - (joints[1] + joints[2]) / 2) / 0.012) ** 2));   // thinner between them (bony)
      if (k > 0.9) r *= Math.sqrt(Math.max(0.02, 1 - ((k - 0.9) / 0.1) ** 2));   // a rounded fingertip
      if (k < 0.1) r *= 1 + (0.1 - k) * 1.5;
      for (let j = 0; j < RAD; j++) { const a = (j / RAD) * Math.PI * 2, cx = Math.cos(a) * r * 1.1, cy = Math.sin(a) * r * (Math.sin(a) > 0 ? 0.88 : 0.95);
        pos.set([P.x + S.x * cx + U.x * cy, P.y + S.y * cx + U.y * cy, P.z + S.z * cx + U.z * cy], (i * RAD + j) * 3); }
      if (i === SEG) pos.set([P.x + T.x * 0.0015, P.y + T.y * 0.0015, P.z + T.z * 0.0015], tip * 3);
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
    curve.getPointAt(0.9, P); curve.getTangentAt(0.9, T); U.crossVectors(side, T).normalize(); S.crossVectors(T, U).normalize();
    M.makeBasis(S, U, T); nail.quaternion.setFromRotationMatrix(M); nail.position.copy(P).addScaledVector(U, r0 * 0.6).addScaledVector(T, 0.004); nail.rotateX(0.1);
  }
  return { mesh, nail, bend, tip: tipV };
}
export function makeHand({ side = 1, skin = guestSkin({ repeat: [9, 9], color: 0x9ea3a8 }), scale = 1.2 } = {}) {
  const root = new THREE.Group(), hand = new THREE.Group(); hand.scale.setScalar(scale); root.add(hand);
  const nailM = new THREE.MeshPhysicalMaterial({ color: 0x4e463a, roughness: 0.35, clearcoat: 0.7 }), veinM = guestSkin({ repeat: [1, 1], color: 0x9aa2b2 });
  // palm: a flattened ellipsoid, flatter on the back, wider at the knuckles, with the knuckles raised under the skin
  const pg = new THREE.SphereGeometry(1, 56, 36), pp = pg.attributes.position, KX = [-0.029, -0.0145, 0, 0.0148, 0.0295];
  for (let i = 0; i < pp.count; i++) { let x = pp.getX(i) * 0.042, y = pp.getY(i) * 0.0125, z = pp.getZ(i) * 0.052; const k = (z + 0.052) / 0.104;
    x *= 0.8 + 0.25 * k; if (y > 0) y *= 0.75; if (y < 0) y *= 1.1;
    if (y > 0) for (const kx of KX) y += 0.0045 * Math.exp(-(((x - kx * side) / 0.0055) ** 2 + ((z - 0.044) / 0.008) ** 2));
    if (y > 0) y += 0.0015 * Math.sin(x * 400) * Math.exp(-(((z - 0.01) / 0.03) ** 2));
    pp.setXYZ(i, x, y, z + 0.045); }
  pg.computeVertexNormals(); const palm = new THREE.Mesh(pg, skin); hand.add(palm);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, 0.07, 24), skin); wrist.rotation.x = Math.PI / 2; wrist.scale.set(1.25, 1, 0.75); wrist.position.z = -0.025; hand.add(wrist);
  const ulna = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 8), skin); ulna.position.set(0.026 * side, 0.004, -0.008); hand.add(ulna);
  const FX = [-0.029, -0.0145, 0, 0.0148, 0.0295], LEN = [0.112, 0.126, 0.12, 0.106, 0.096], BZ = [0.088, 0.093, 0.091, 0.087, 0.081];
  const digits = FX.map((x, i) => makeDigit(skin, nailM, { base: new THREE.Vector3(x * side, 0.001, BZ[i]), yaw: (i - 2) * 0.03 * side, lens: [LEN[i] * 0.46, LEN[i] * 0.3, LEN[i] * 0.24], r0: 0.0062 - i * 0.0002 }));
  digits.push(makeDigit(skin, nailM, { base: new THREE.Vector3(-0.033 * side, -0.005, 0.03), yaw: -0.5 * side, pitch: 0.35, roll: -0.4 * side, lens: [0.04, 0.032, 0.027], r0: 0.0075 }));
  digits.forEach((d) => hand.add(d.mesh, d.nail));
  // tendons and veins over the back of the hand
  for (let v = 0; v < 3; v++) { const pts = []; for (let k = 0; k <= 8; k++) { const z = -0.03 + k * 0.012, x = (-0.012 + v * 0.013 + Math.sin(k * 0.9 + v * 2) * 0.004 + (k > 5 ? (v - 1) * 0.004 * (k - 5) : 0)) * side; pts.push(new THREE.Vector3(x, 0.0102 + (z < 0 ? 0.004 * (-z / 0.03) : 0) - Math.abs(x) * 0.08, z)); }
    hand.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.001, 6), veinM)); }
  root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const h = {
    root, hand, digits, tipWorld: (i) => hand.localToWorld(digits[i].tip.clone()),
    // curl/lift per digit (0..4 fingers from the thumb side, 5 the thumb)
    pose({ curl = [0.15, 0.15, 0.15, 0.15, 0.15, 0.1], lift = [0, 0, 0, 0, 0, 0] } = {}) {
      digits.forEach((d, i) => { const c = curl[i] ?? 0.15, l = lift[i] ?? 0; d.bend(i === 5 ? [0.15 + c * 0.4 - l, c * 0.6, c * 0.6] : [-l + c * 0.55, c * 0.95, c * 0.75]); });
    },
  };
  h.pose(); return h;
}

// ---------------------------------------------------------------- the head (faces +z; centre of the skull at the origin)
const RX = 0.078, RY = 0.118, RZ = 0.1;
const mouthY = (x) => -0.058 + 5.5 * x * x;   // the grin: corners turned up, and the split keeps going toward the ears
function sculpt(dx, dy, dz) {
  let x = dx * RX, y = dy * RY, z = dz * RZ;
  x *= 1 - 0.2 * sm(-0.045, -0.11, y);   // a narrow jaw
  const ax = Math.abs(x), f = sm(0.1, 0.7, dz), my = mouthY(x);
  let d = 0;
  d += 0.0075 * G(x, y, 0, 0.039, 0.058, 0.011);   // brow ridge
  d -= 0.019 * G(ax, y, 0.032, 0.013, 0.019, 0.014);   // deep eye sockets
  d += 0.0028 * G(ax, y, 0.033, -0.0065, 0.015, 0.0035);   // bags under them
  d += 0.0065 * G(ax, y, 0.052, -0.006, 0.015, 0.011);   // cheekbones
  d -= 0.015 * G(ax, y, 0.046, -0.047, 0.017, 0.02);   // hollow cheeks
  const nh = (0.005 + 0.017 * sm(0.016, -0.03, y)) * sm(-0.047, -0.034, y) * sm(0.03, 0.012, y), nw = 0.0062 + 0.0045 * sm(0, -0.035, y);
  d += nh * Math.exp(-((x / nw) ** 2));   // nose: a long thin ridge to a sharp tip
  d += 0.0052 * G(ax, y, 0.0118, -0.034, 0.0055, 0.0058);   // nostril wings
  d -= 0.0045 * G(ax, y, 0.0062, -0.0405, 0.0028, 0.0021);   // nostrils
  d -= 0.0012 * G(x, y, 0, -0.048, 0.003, 0.006);   // philtrum
  const lipFade = sm(0.06, 0.042, ax);
  d += (0.0038 * G(x, y, 0, my + 0.0045, 0.03, 0.0033) + 0.0048 * G(x, y, 0, my - 0.0055, 0.026, 0.0042)) * lipFade;   // thin lips
  d -= 0.0055 * Math.exp(-(((y - my) / 0.0017) ** 2)) * lipFade;   // the mouth line
  { const ax0 = 0.0135, ay0 = -0.031, bx = 0.041, by = -0.058, vx = bx - ax0, vy = by - ay0, k = Math.max(0, Math.min(1, ((ax - ax0) * vx + (y - ay0) * vy) / (vx * vx + vy * vy))), dd = Math.hypot(ax - ax0 - vx * k, y - ay0 - vy * k); d -= 0.0035 * Math.exp(-((dd / 0.0025) ** 2)); }   // nasolabial folds
  d += 0.0085 * G(x, y, 0, -0.1, 0.015, 0.012);   // chin
  d -= 0.002 * G(x, y, 0, -0.079, 0.015, 0.004);
  d *= f;
  d -= 0.0065 * G(ax, y, 0.072, 0.03, 0.012, 0.022) * sm(-0.3, 0.2, dz);   // sunken temples
  const nx = x / (RX * RX), ny = y / (RY * RY), nz = z / (RZ * RZ), nl = Math.hypot(nx, ny, nz);
  return [x + (nx / nl) * d, y + (ny / nl) * d, z + (nz / nl) * d, x, y, z, f];
}
function headColor(x, y, z, f) {   // linear vertex colours: cold grey, dark sockets with raw red rims, bluish lips, a reddish nose tip
  const ax = Math.abs(x); let r = 0.6, g = 0.62, b = 0.645;
  const n = Math.sin(x * 140 + y * 60) * Math.sin(y * 110 - z * 70) * 0.5 + Math.sin(x * 37 - y * 53 + z * 90) * 0.5; r *= 1 + n * 0.05; g *= 1 + n * 0.04; b *= 1 + n * 0.03;
  const sock = G(ax, y, 0.032, 0.012, 0.026, 0.02) * f; r = lerp(r, 0.2, sock * 0.75); g = lerp(g, 0.15, sock * 0.75); b = lerp(b, 0.2, sock * 0.7);
  const rr = Math.hypot((ax - 0.032) / 1.1, y - 0.012), ring = Math.exp(-(((rr - 0.0145) / 0.0035) ** 2)) * f; r = lerp(r, 0.42, ring * 0.45); g = lerp(g, 0.2, ring * 0.45); b = lerp(b, 0.21, ring * 0.45);
  const my = mouthY(x), lip = (G(x, y, 0, my + 0.004, 0.032, 0.0045) + G(x, y, 0, my - 0.005, 0.028, 0.0055)) * f * sm(0.062, 0.045, ax); r = lerp(r, 0.3, lip * 0.7); g = lerp(g, 0.22, lip * 0.7); b = lerp(b, 0.3, lip * 0.7);
  const line = Math.exp(-(((y - my) / 0.0016) ** 2)) * f * sm(0.06, 0.04, ax); r *= 1 - line * 0.85; g *= 1 - line * 0.85; b *= 1 - line * 0.85;
  const nose = G(x, y, 0, -0.035, 0.013, 0.009) * f; r = lerp(r, 0.6, nose * 0.35); g = lerp(g, 0.36, nose * 0.35); b = lerp(b, 0.38, nose * 0.35);
  const under = sm(-0.07, -0.12, y); r *= 1 - under * 0.3; g *= 1 - under * 0.3; b *= 1 - under * 0.25;
  return [r, g, b];
}

export function makeGuest() {
  const root = new THREE.Group(), skin = guestSkin(), handSkin = guestSkin({ repeat: [9, 9], color: 0x9ea3a8 });
  const coatM = new THREE.MeshPhysicalMaterial({ color: 0x0a0b0c, roughness: 0.9, clearcoat: 0, clearcoatRoughness: 0.4, normalMap: canvasTex(fabricNormal(), false), normalScale: new THREE.Vector2(0.4, 0.4) });
  coatM.normalMap.repeat.set(6, 6);
  const pantM = new THREE.MeshPhysicalMaterial({ color: 0x101114, roughness: 0.7, clearcoat: 0.4 }), shoeM = new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.3, clearcoat: 1 });
  // ---- legs and the lower coat (fixed); the upper body bends at the hips (stoop)
  for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.62, 16), pantM); leg.position.set(0.085 * s, 0.33, 0); root.add(leg);
    const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.29, 3, 0.03), shoeM); shoe.position.set(0.085 * s, 0.035, 0.05); root.add(shoe); }
  // a long coat: one lathe, flattened front to back, with sloped shoulders pushed out of it and a hem that hangs unevenly
  const coatGeo = (pts, shoulders) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64, 0, Math.PI * 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i) * 0.6; const ax = Math.abs(x);
      if (shoulders) { const sh = sm(0.55, 0.86, y) * (1 - sm(0.9, 0.97, y)); x *= 1 + 0.42 * sh; y -= 0.07 * sh * (ax / 0.2) ** 2; z *= 1 - 0.1 * sh; }
      else { y += 0.03 * Math.sin(x * 9 + z * 6) * (1 - sm(0.42, 0.6, y)); x *= 1 + 0.04 * Math.sin(Math.atan2(z, x) * 7) * (1 - sm(0.45, 0.8, y)); }
      p.setXYZ(i, x, y, z); }
    g.computeVertexNormals(); return g; };
  const coatLow = new THREE.Mesh(coatGeo([[0.235, 0.36], [0.225, 0.5], [0.205, 0.72], [0.185, 1.0], [0.18, 1.03]], false), coatM); root.add(coatLow);
  const hips = new THREE.Group(); hips.position.y = 1.0; root.add(hips);
  const coatUp = new THREE.Mesh(coatGeo([[0.185, -0.02], [0.165, 0.25], [0.172, 0.5], [0.18, 0.72], [0.16, 0.86], [0.11, 0.93], [0.06, 0.96]], true), coatM); hips.add(coatUp);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.085, 0.13, 32, 1, true, 0.55, Math.PI * 2 - 1.1), coatM.clone()); collar.material.side = THREE.DoubleSide; collar.position.set(0, 0.99, 0); collar.rotation.y = Math.PI; collar.scale.z = 0.85; hips.add(collar);
  for (let i = 0; i < 4; i++) { const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.006, 12), shoeM); btn.rotation.x = Math.PI / 2; btn.position.set(0.03, 0.12 + i * 0.16, 0.107 - i * 0.002); hips.add(btn); }
  // ---- arms (tapered sleeves that hang close) and hands
  const arms = [-1, 1].map((s) => {
    const sh = new THREE.Group(); sh.position.set(0.2 * s, 0.8, 0); hips.add(sh);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.44, 18), coatM); up.position.y = -0.21; sh.add(up);
    const cap0 = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 12), coatM); sh.add(cap0);
    const el = new THREE.Group(); el.position.y = -0.42; sh.add(el);
    const elb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 10), coatM); el.add(elb);
    const lo = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.4, 18), coatM); lo.position.y = -0.2; el.add(lo);
    const wr = new THREE.Group(); wr.position.y = -0.4; el.add(wr);
    const h = makeHand({ side: -s, skin: handSkin }); h.root.rotation.set(Math.PI / 2, 0, 0); const turn = new THREE.Group(); turn.rotation.y = s * Math.PI / 2; turn.add(h.root); h.root.position.z = -0.01; wr.add(turn);
    return { sh, el, wr, hand: h, s };
  });
  // ---- neck and head
  const neckP = new THREE.Group(); neckP.position.set(0, 0.94, 0.012); hips.add(neckP);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, 0.17, 24), skin); neck.position.y = 0.075; neckP.add(neck);
  for (const s of [-1, 1]) { const tend = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.13, 4, 8), skin); tend.position.set(0.017 * s, 0.075, 0.022); tend.rotation.set(-0.2, 0, -0.38 * s); neckP.add(tend); }
  const adam = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), skin); adam.position.set(0, 0.08, 0.033); adam.scale.set(0.7, 1.2, 0.8); neckP.add(adam);
  const headP = new THREE.Group(); headP.position.set(0, 0.15, 0.01); neckP.add(headP);
  const head = new THREE.Group(); head.position.set(0, 0.105, 0.012); headP.add(head);
  // the sculpted head (and its inside: dark flesh, seen when the jaw opens)
  const hg = new THREE.SphereGeometry(1, 220, 160, -Math.PI / 2), hp = hg.attributes.position, nV = hp.count;
  const base = new Float32Array(nV * 3), col = new Float32Array(nV * 3), w = new Float32Array(nV);
  for (let i = 0; i < nV; i++) {
    const [x, y, z, ex, ey, ez, f] = sculpt(hp.getX(i), hp.getY(i), hp.getZ(i)); base.set([x, y, z], i * 3); col.set(headColor(ex, ey, ez, f), i * 3);
    w[i] = sm(mouthY(x) + 0.0004, mouthY(x) - 0.0014, y) * sm(-0.04, 0.02, z) * sm(0.084, 0.06, Math.abs(x));
  }
  hp.array.set(base); hg.setAttribute("color", new THREE.BufferAttribute(col, 3)); hg.computeVertexNormals();
  { const ix = hg.index.array, keep = []; const cut = (i) => { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; return [y < mouthY(x) ? 1 : 0, sm(-0.04, 0.02, z) * sm(0.084, 0.06, Math.abs(x))]; };
    for (let t = 0; t < ix.length; t += 3) { const c = [cut(ix[t]), cut(ix[t + 1]), cut(ix[t + 2])], side = c[0][0] + c[1][0] + c[2][0], f = Math.min(c[0][1], c[1][1], c[2][1]);
      if (side > 0 && side < 3 && f > 0.5) continue; keep.push(ix[t], ix[t + 1], ix[t + 2]); }
    hg.setIndex(keep); }
  for (let i = 0; i < nV; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; w[i] = (y < mouthY(x) ? 1 : 0) * sm(-0.02, 0.035, z) * sm(0.084, 0.06, Math.abs(x)); }
  const jawIdx = []; for (let i = 0; i < nV; i++) if (w[i] > 0.001) jawIdx.push(i);
  const faceM = skin.clone(); faceM.vertexColors = true; const face = new THREE.Mesh(hg, faceM); head.add(face);
  const inside = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x1c0306, roughness: 0.25, side: THREE.BackSide })); inside.scale.setScalar(0.985); inside.position.y = -0.002; head.add(inside);
  const HINGE = new THREE.Vector3(0, -0.028, -0.012);
  const throat = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0x0c0102, roughness: 0.75 })); throat.scale.set(0.04, 0.05, 0.045); throat.position.set(0, -0.085, 0.008); throat.visible = false; head.add(throat);
  // ears
  for (const s of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), faceM.clone()); ear.material.vertexColors = false; ear.material.color = new THREE.Color(0xc9b4b4); ear.scale.set(0.006, 0.03, 0.017); ear.position.set(0.077 * s, -0.004, -0.008); ear.rotation.set(0, 0.35 * s, -0.08 * s); head.add(ear);
    const hole = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: 0x1a0a0a })); hole.scale.set(0.003, 0.012, 0.007); hole.position.set(0.081 * s, -0.006, -0.006); head.add(hole); }
  // find points on the face (front surface) for the eyes, teeth and hair
  const rc = new THREE.Raycaster(), surfZ = (x, y) => { rc.set(new THREE.Vector3(x, y, 0.3), new THREE.Vector3(0, 0, -1)); const hit = rc.intersectObject(face)[0]; return hit ? hit.point.z : 0.08; };
  face.updateMatrixWorld();
  // eyes: wet, bulging slightly out of the sockets
  const eyeTex = eyeTexture(), eyeM = new THREE.MeshPhysicalMaterial({ map: eyeTex, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 });
  const lashM = new THREE.MeshStandardMaterial({ color: 0x1a0d0d, roughness: 0.6 }), lidM = new THREE.MeshPhysicalMaterial({ color: 0x8e8a8c, map: skin.map, normalMap: skin.normalMap, normalScale: new THREE.Vector2(0.2, 0.2), roughness: 0.45, clearcoat: 0.5, side: THREE.DoubleSide }), glowT = radialGlow("230,240,255"), memM = new THREE.MeshPhysicalMaterial({ color: 0xcfc6b0, roughness: 0.3, transparent: true, opacity: 0.88, clearcoat: 1 });
  const eyes = [-1, 1].map((s) => {
    const ex = 0.032 * s, ey = 0.0125, ez = surfZ(ex, ey) - 0.006;
    const g = new THREE.Group(); g.position.set(ex, ey, ez); head.add(g);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 40, 28, -Math.PI / 2), eyeM); g.add(ball);
    for (const [t0, tl, tilt] of [[0, 0.41, 0.14 * s], [0.63, 0.37, -0.1 * s]]) { const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0137, 36, 14, 0.15, Math.PI - 0.3, Math.PI * t0, Math.PI * tl), lidM); lid.rotation.z = tilt; g.add(lid);
      const edge = t0 === 0 ? Math.PI * tl : Math.PI * t0, rim = new THREE.Mesh(new THREE.TorusGeometry(0.0137 * Math.sin(edge), 0.00045, 6, 40, Math.PI - 0.3), lashM); rim.rotation.set(Math.PI / 2, 0, 0.15); rim.position.y = 0.0137 * Math.cos(edge); const rg = new THREE.Group(); rg.rotation.z = tilt; rg.add(rim); g.add(rg); }
    const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); shine.scale.setScalar(0.03); shine.position.set(0, 0, 0.014); g.add(shine);
    const piv = new THREE.Group(); piv.position.set(ex - s * 0.0134, ey, ez); head.add(piv);   // the membrane: hinged at the inner corner, sweeps across
    const mem = new THREE.Mesh(new THREE.SphereGeometry(0.0134, 24, 16, 0, Math.PI), memM); mem.position.x = s * 0.0134; piv.add(mem); piv.scale.x = 0.001; piv.visible = false;
    return { g, ball, shine, piv };
  });
  // teeth: a crowded row of thin yellowed teeth on each jaw, and dark gums
  const toothM = new THREE.MeshPhysicalMaterial({ color: 0xcfc2a0, roughness: 0.32, clearcoat: 0.5 }), gumM = new THREE.MeshStandardMaterial({ color: 0x3a0a10, roughness: 0.3 });
  const jaw = new THREE.Group(); jaw.position.copy(HINGE); head.add(jaw);
  for (const lower of [false, true]) { const pts = [];
    for (let i = 0; i < 26; i++) { const x = lerp(-0.03, 0.03, i / 25), my = mouthY(x), z = surfZ(x, my + (lower ? -0.003 : 0.003)) - 0.008 - Math.abs(x) * 0.12;
      const len = (0.008 + Math.random() * 0.008) * (1 - Math.abs(x) * 6) + 0.004, t = new THREE.Mesh(new THREE.ConeGeometry(0.0019 + Math.random() * 0.0008, len, 6), toothM);
      t.position.set(x, my + (lower ? -0.0005 + len / 2 - 0.004 : 0.0005 - len / 2 + 0.004), z); t.rotation.set((Math.random() - 0.5) * 0.3, 0, (lower ? 0 : Math.PI) + (Math.random() - 0.5) * 0.35);
      if (lower) { t.position.sub(HINGE); jaw.add(t); } else head.add(t); pts.push(new THREE.Vector3(x, my + (lower ? -0.005 : 0.005), z - 0.001)); }
    const gum = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0045, 8), gumM); if (lower) { gum.position.sub(HINGE); jaw.add(gum); } else head.add(gum); }
  // wet hair: slicked back from a high hairline, a few strands stuck to the forehead, clumps down the back
  const hairM = new THREE.MeshPhysicalMaterial({ color: 0x080707, roughness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.35, normalMap: canvasTex(hairNormal(), false), normalScale: new THREE.Vector2(0.8, 0.8) });
  const cg = new THREE.SphereGeometry(1, 384, 160, -Math.PI / 2, Math.PI * 2, 0, Math.PI * 0.68), cp = cg.attributes.position, ragged = [];
  for (let i = 0; i < 129; i++) ragged.push((Math.random() - 0.5) * 0.035 + (Math.random() < 0.12 ? 0.05 : 0));
  { const keep = [], ix = cg.index.array, ok = (i) => { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), th = Math.acos(Math.max(-1, Math.min(1, y))), fr = Math.max(0, z / Math.max(1e-6, Math.hypot(x, z))) * Math.sin(Math.acos(Math.max(-1, Math.min(1, y)))) > 0 ? z / Math.max(1e-6, Math.hypot(x, z)) : z / Math.max(1e-6, Math.hypot(x, z));
      const u = Math.round(((Math.atan2(x, z) / (2 * Math.PI)) + 0.5) * 128), edge = Math.PI * (0.5 - 0.17 * Math.max(0, fr) + 0.14 * Math.max(0, -fr) - 0.05 * Math.max(0, fr) ** 6) + ragged[u % 129]; return th < edge; };
    for (let t = 0; t < ix.length; t += 3) if (ok(ix[t]) && ok(ix[t + 1]) && ok(ix[t + 2])) keep.push(ix[t], ix[t + 1], ix[t + 2]); cg.setIndex(keep); }
  const hcap = new THREE.Mesh(cg, hairM); hcap.scale.set(RX * 1.018, RY * 1.014, RZ * 1.022); hcap.position.set(0, 0.002, -0.002); head.add(hcap);
  const strandM = hairM;
  for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13 - 0.5) * 2.0, pts = []; for (let k = 0; k <= 5; k++) pts.push(new THREE.Vector3(Math.sin(a) * (RX * 1.03 - k * 0.003), 0.03 - k * 0.019, Math.cos(a) * (RZ * 1.02 - k * 0.006) - 0.004)); head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.0028, 5), strandM)); }
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  inside.castShadow = false; inside.receiveShadow = false;

  let jawNow = -1; const tmp = new THREE.Vector3();
  function setJaw(j) { if (Math.abs(j - jawNow) < 1e-4) return; jawNow = j; const a = j * 0.38, c = Math.cos(a), sn = Math.sin(a), arr = hp.array;
    const dy = -0.075 * j, dz = 0.016 * j;   // it drops (much further than a jaw should), tipping only a little
    for (const i of jawIdx) { const k = w[i], cc = Math.cos(a * k), ss = Math.sin(a * k), y = base[i * 3 + 1] - HINGE.y, z = base[i * 3 + 2] - HINGE.z; arr[i * 3 + 1] = HINGE.y + y * cc - z * ss + dy * k; arr[i * 3 + 2] = HINGE.z + y * ss + z * cc + dz * k; }
    hp.needsUpdate = true; hg.computeVertexNormals(); jaw.rotation.x = a; jaw.position.set(HINGE.x, HINGE.y + dy, HINGE.z + dz); throat.visible = j > 0.04; throat.position.y = -0.085 + dy * 0.45; void c; void sn; void tmp; }
  const g = {
    root, hips, neckP, headP, head, face, eyes, arms, jaw, skin, faceM, handSkin, coatM, toothM, throat, inside,
    hand: (s) => arms[s < 0 ? 0 : 1].hand,
    eyePos: (s = 1) => eyes[s < 0 ? 0 : 1].g.getWorldPosition(new THREE.Vector3()),
    facePos: () => head.localToWorld(new THREE.Vector3(0, -0.01, 0.09)),
    // stoop: hunched forward; tilt/turn/nod: the head; jaw 0..1 (1 = split open); blink 0..1 the sideways membrane;
    // shine: eyes catching the light (night vision); twitch: sudden snaps of the head; gaze: a world point the eyes look at
    pose({ t = 0, stoop = 0.12, tilt = 0, turn = 0, nod = 0, jaw = 0, blink = 0, shine = 0, shineSize = 0.03, twitch = 0, breathe = 1, armL = {}, armR = {}, gaze = null, level = false } = {}) {
      if (level) nod += -0.6 * stoop;   // keep the face level however far he bends
      const br = Math.sin(t * 1.4) * 0.006 * breathe;
      hips.rotation.x = stoop + br; neckP.rotation.x = stoop * 0.8 + nod * 0.4; headP.rotation.set(nod * 0.6 - stoop * 1.2, turn, tilt);
      if (twitch) { const snap = (Math.sin(t * 5.3) > 0.55 ? 1 : 0) * Math.sign(Math.sin(t * 31)), snap2 = (Math.sin(t * 3.7 + 1) > 0.7 ? 1 : 0); headP.rotation.z += twitch * 0.16 * snap; headP.rotation.y += twitch * 0.1 * snap2 * Math.sign(Math.sin(t * 17)); headP.rotation.x += twitch * 0.05 * Math.sin(t * 43); }
      arms.forEach((a) => { const p = a.s < 0 ? armL : armR; a.sh.rotation.set(-(p.raise ?? 0.06), 0, a.s * (p.out ?? 0.04)); a.el.rotation.x = -(p.elbow ?? 0.12); a.hand.pose(p.hand || { curl: [0.35, 0.4, 0.4, 0.45, 0.5, 0.2] }); });
      setJaw(jaw);
      eyes.forEach((e, i) => { const bk = blink > 0 ? Math.min(1, blink) : 0; e.piv.visible = bk > 0.01; e.piv.scale.x = Math.max(0.001, bk); e.shine.material.opacity = shine; e.shine.scale.setScalar(shineSize); e.shine.material.depthTest = shineSize < 0.05;
        if (gaze) { root.updateMatrixWorld(true); e.g.lookAt(gaze); } else e.g.rotation.set(0, 0, 0); void i; });
    },
  };
  g.pose(); return g;
}
