// SNOW PEAK: the world of Cluck Launch (public/games/cluck-launch.html), for NUGGET, stood up in 3D for the clean toon
// look (celShade). A big snowy mountain on the left with Nugget's wooden ramp running down its shoulder to the jump lip
// (the game's own ramp shape: a straight run at 44 degrees, then a curve that kicks you up at 22 degrees, buildRamp());
// four ramps of the game's heights (Bunny Hill 20 m, Tall Ramp 34 m, Giant Ramp 74 m with its snack stand, Sky Ramp
// 130 m), one shown at a time. Below the lip the snowy valley rolls away to the right: pines with snow on every tier,
// boulders, the farm (a red barn and the coop), fences, a snowman, far blue peaks all round. Above it, the game's sky,
// layer by layer (setAlt(m): the game's own SKY colours, stars from 1,300 m, the sunset sun around 1,150 m, the Earth's
// curve from 2,400 m, the Moon from 3,000 m), the cloud band of Cloud Land with the game's pink boing clouds (faces and
// springs), balloons with a coin under them, coins, the angry slate birds, a little plane, a UFO and a satellite.
// Scale: 1 unit = 5 game metres sideways and up (K = 0.2); the ground under the lip is y = 0 (the game's plateau, 26 m);
// game height m sits at y = (m - 26) * K. Flights run along +x in the z = 0 plane.
//   setAlt(m), setRamp(i), frame(camera), focus(p, r), tick(t), props: coin(), balloon(), boing(), bird(), plane(),
//   ufo(), sat(), cloud() (all made up front so celShade inks them; place and show them per shot)
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const K = 0.2, LIPY = 40, PLAT = 26;
export const gy = (m) => (m - PLAT) * K;   // a game height (m) to film y
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rod = (a, b, r, mat) => { const d = a.distanceTo(b), m = mesh(new THREE.CylinderGeometry(r, r, d, 8), mat); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m; };
// a geometry painted one colour (for merging many parts into one mesh with vertex colours)
const paint = (geo, hex) => { const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute("uv"); return g; };
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => { geo.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s))); return geo; };

// ------------------------------------------------------------------ the game's sky (cluck-launch.html SKY, skyAt)
const SKY = [
  { a: 0, top: "#3d9bf0", mid: "#7cc4ff", bot: "#d4efff" }, { a: 300, top: "#347fe0", mid: "#6fb4f7", bot: "#bfe4ff" },
  { a: 750, top: "#5563cf", mid: "#c58fd0", bot: "#ffc98a" }, { a: 1200, top: "#3a2f8e", mid: "#b1589b", bot: "#ff8a5c" },
  { a: 1800, top: "#141c5c", mid: "#34469a", bot: "#7a7fd0" }, { a: 2800, top: "#060927", mid: "#121a52", bot: "#2c3a88" },
  { a: 4000, top: "#02030b", mid: "#060920", bot: "#101845" }, { a: 9000, top: "#000000", mid: "#04030f", bot: "#0b0a24" },
];
export function skyAt(alt) {
  let i = 0; while (i < SKY.length - 2 && alt > SKY[i + 1].a) i++;
  const A = SKY[i], B = SKY[i + 1], t = clamp((alt - A.a) / (B.a - A.a)), s = t * t * (3 - 2 * t), C = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), s);
  return { top: C(A.top, B.top), mid: C(A.mid, B.mid), bot: C(A.bot, B.bot) };
}
// the game's layers (LAYERS) and the ramps it sells (RAMPS: height above the lip)
export const LAYERS = [["Snowy Valley", 0], ["Cloud Land", 300], ["Sunset Sky", 900], ["Stratosphere", 1800], ["Edge of Space", 3000], ["SPACE!", 4000], ["Deep Space", 7000], ["The Moon", 12000], ["Asteroid Belt", 20000], ["Ringed Giant", 30000], ["Star Nebula", 45000], ["THE COSMIC EGG", 65000]];
export const RAMPH = [20, 34, 74, 130];   // Bunny Hill, Tall Ramp, Giant Ramp, Sky Ramp

// the game's ramp (buildRamp / rampAt), in game metres: a straight run at 44 deg, then an arc up to the 22 deg lip at x = 0
const LAUNCH_ANG = 22 * DEG, RAMP_ANG = 44 * DEG;
export function gameRamp(h) {
  const R = 26 + h * 0.18, a0 = -RAMP_ANG, a1 = LAUNCH_ANG, cx = -R * Math.sin(a1), cy = LIPY + R * Math.cos(a1);
  const bxx = cx + R * Math.sin(a0), by = cy - R * Math.cos(a0), topY = LIPY + h, straight = Math.max(4, (topY - by) / Math.sin(RAMP_ANG)), tx = bxx - straight * Math.cos(RAMP_ANG);
  const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push({ x: tx + (bxx - tx) * u, y: topY + (by - topY) * u, a: a0 }); }
  for (let i = 1; i <= 60; i++) { const a = a0 + (a1 - a0) * i / 60; pts.push({ x: cx + R * Math.sin(a), y: cy - R * Math.cos(a), a }); }
  let s = 0; pts[0].s = 0; for (let i = 1; i < pts.length; i++) { s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); pts[i].s = s; }
  const atS = (q) => { q = clamp(q, 0, s); let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s <= q) lo = m; else hi = m; } const A = pts[lo], B = pts[hi], u = clamp((q - A.s) / Math.max(1e-6, B.s - A.s));
    return { x: lerp(A.x, B.x, u) * K, y: gy(lerp(A.y, B.y, u)), a: lerp(A.a, B.a, u) }; };   // film units
  return { pts, len: s, h, R, at: atS, top: { x: tx * K, y: gy(topY) } };
}

// ------------------------------------------------------------------ the land
const NP = new Float32Array(512); { const r = rng(4411); for (let i = 0; i < 512; i++) NP[i] = r(); }
function vnoise(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => NP[(((a * 73 + b * 151) % 512) + 512) % 512]; return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); }
function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; } return s / n; }
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// the valley right of the lip follows the game's groundY (plateau 26 m, down to 0 m by 520 m, then rolling), the
// mountain rises to the left under the ramp, and the land lifts into ridges far behind
export function heightAt(x, z) {
  const gx = x / K; let gyv;
  if (gx < 2) gyv = PLAT; else if (gx < 520) { const u = (gx - 2) / 518; gyv = PLAT * (1 - (0.5 - 0.5 * Math.cos(Math.PI * u))); } else { const k = Math.min(1, (gx - 520) / 300); gyv = k * (5 * Math.sin((gx - 520) / 140) + 7 * Math.sin((gx - 520) / 610)); }
  let y = (gyv - PLAT) * K;
  const zf = sm(6, 40, Math.abs(z));   // the flight lane (z ~ 0) keeps the game's profile; the land wanders either side
  const mt = x < 0 ? -x * 0.6 + 26 * sm(-42, -130, x) + 8 * sm(-30, -90, x) * fbm(x * 0.05, z * 0.05, 2) : 0;   // the mountain (always under the deck of the tallest ramp)
  y += mt * (1 - 0.35 * zf) + zf * (fbm(x * 0.02, z * 0.02, 3) - 0.4) * 6 + 0.7 * (fbm(x * 0.09, z * 0.09, 2) - 0.5);
  y += sm(-60, -260, z) * (40 + 60 * fbm(x * 0.006 + 3, z * 0.01, 3));   // ridges behind
  y += sm(40, 160, z) * 6 * fbm(x * 0.02, z * 0.03, 2);
  return y;
}
function terrain() {
  const W0 = -420, W1 = 1100, D0 = -620, D1 = 260, nx = 300, nz = 150, geo = new THREE.PlaneGeometry(W1 - W0, D1 - D0, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((W0 + W1) / 2, 0, (D0 + D1) / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), snow = new THREE.Color("#f6f9ff"), blue = new THREE.Color("#cfe0f6"), rock = new THREE.Color("#8a90a8"), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = heightAt(x, z); p.setY(i, y);
    const sl = Math.abs(heightAt(x + 1, z) - heightAt(x - 1, z)) + Math.abs(heightAt(x, z + 1) - heightAt(x, z - 1));   // steep faces show rock
    c.copy(snow).lerp(blue, clamp(fbm(x * 0.03, z * 0.03, 2) * 0.9 - 0.15)).lerp(rock, sm(1.6, 2.6, sl) * 0.75); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = mesh(geo, std(0xffffff, { vertexColors: true, roughness: 0.95 }), 0, 0, 0, false); m.receiveShadow = true; m.userData.noInk = true; return m;
}
// far peaks all round: big snowy cones (toon, inked), blue with white caps
function peaks() {
  const g = new THREE.Group(), r = rng(77), body = std(0x7f9cc8), cap = std(0xf4f8ff);
  for (let i = 0; i < 26; i++) { const a = -Math.PI * 0.95 + (i / 25) * Math.PI * 0.9 + (r() - 0.5) * 0.08, d = 700 + r() * 380, h = 160 + r() * 220, w = h * (0.9 + r() * 0.5);
    const x = 300 + Math.cos(a) * d, z = -60 + Math.sin(a) * d; if (z > -150) continue;
    const pk = new THREE.Group(); pk.position.set(x, -20, z); pk.rotation.y = r() * TAU;
    pk.add(mesh(new THREE.ConeGeometry(w, h, 7, 1), body, 0, h / 2, 0, false)); const ch = h * 0.34; pk.add(mesh(new THREE.ConeGeometry(w * 0.34 * 1.02, ch, 7, 1), cap, 0, h - ch / 2 + 0.5, 0, false)); g.add(pk); }
  return g;
}
// pines: three snowy tiers on a brown trunk, merged into a few big meshes (one draw, one ink hull each)
function pineGeo(s, seed) {
  const r = rng(seed), parts = [paint(at(new THREE.CylinderGeometry(0.12, 0.16, 0.9, 7), 0, 0.45, 0), "#7a4a2a")];
  for (let k = 0; k < 3; k++) { const y = 0.7 + k * 0.62, w = 1.05 - k * 0.26, h = 1.0 - k * 0.12, ry = r() * TAU;
    parts.push(paint(at(new THREE.ConeGeometry(w, h, 8), 0, y + h / 2, 0, 0, ry), k % 2 ? "#2f7a52" : "#2a6a48"));
    parts.push(paint(at(new THREE.ConeGeometry(w * 0.62, h * 0.42, 8), 0, y + h - h * 0.21 + 0.02, 0, 0, ry), "#f4f8ff")); }
  const g = mergeGeometries(parts); g.scale(s, s, s); return g;
}
// a snowy boulder
const boulderGeo = (s, seed) => { const g = new THREE.DodecahedronGeometry(1, 0); const r = rng(seed), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.9 + r() * 0.25), p.getY(i) * (0.6 + r() * 0.2), p.getZ(i) * (0.9 + r() * 0.25)); g.computeVertexNormals();
  const top = new THREE.SphereGeometry(0.8, 10, 6, 0, TAU, 0, Math.PI * 0.32); return mergeGeometries([paint(g, "#8890a8"), paint(at(top, 0, 0.2, 0, 0, 0, 0, 1), "#f6f9ff")]).scale(s, s, s); };

// the farm: a red barn with a white-trimmed door and a snowy roof, the coop with its ramp, a fence, a snowman
function farm() {
  const g = new THREE.Group(), red = std(0xd23a30), white = std(0xf6f2ea), roof = std(0xf4f8ff), wood = std(0x9a6a3a), dark = std(0x5a3a22);
  const barn = new THREE.Group(); g.add(barn);
  barn.add(bx(8, 5, 10, red, 0, 2.5, 0));
  const rs = new THREE.Shape([new THREE.Vector2(-4.6, 0), new THREE.Vector2(4.6, 0), new THREE.Vector2(0, 3.6)]); const rg = new THREE.ExtrudeGeometry(rs, { depth: 10.8, bevelEnabled: false }); rg.translate(0, 0, -5.4); barn.add(mesh(rg, roof, 0, 5, 0));
  const fs = new THREE.Shape([new THREE.Vector2(-4, 0), new THREE.Vector2(4, 0), new THREE.Vector2(0, 3.1)]); barn.add(mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.2, bevelEnabled: false }), red, 0, 5, 5.0));
  barn.add(bx(3.2, 3.6, 0.2, white, 0, 1.8, 5.08)); barn.add(bx(2.8, 3.2, 0.22, red, 0, 1.7, 5.1));
  barn.add(rod(V(-1.4, 0.2, 5.22), V(1.4, 3.3, 5.22), 0.1, white)); barn.add(rod(V(1.4, 0.2, 5.22), V(-1.4, 3.3, 5.22), 0.1, white));
  barn.add(bx(1.2, 1.2, 0.2, white, 0, 6.2, 5.12)); barn.add(bx(0.9, 0.9, 0.22, std(0x3a2a2a), 0, 6.2, 5.14));
  const coop = new THREE.Group(); coop.position.set(9, 0, 3); coop.rotation.y = -0.4; g.add(coop);
  coop.add(bx(3, 1.8, 2.4, std(0xf2c14a), 0, 1.5, 0)); for (const [x, z] of [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]]) coop.add(bx(0.18, 0.7, 0.18, wood, x, 0.35, z));
  const cs = new THREE.Shape([new THREE.Vector2(-1.8, 0), new THREE.Vector2(1.8, 0), new THREE.Vector2(0, 1.2)]); const cg = new THREE.ExtrudeGeometry(cs, { depth: 2.8, bevelEnabled: false }); cg.translate(0, 0, -1.4); coop.add(mesh(cg, roof, 0, 2.4, 0));
  coop.add(bx(0.7, 0.8, 0.1, dark, 0.6, 1.3, 1.22)); const rp = bx(0.6, 0.06, 1.6, wood, 0.6, 0.45, 1.9); rp.rotation.x = 0.55; coop.add(rp);
  for (let i = 0; i < 14; i++) { const x = -6 + i * 2.2; g.add(bx(0.2, 1.2, 0.2, wood, x, 0.6, 9)); if (i) g.add(bx(2.2, 0.16, 0.1, wood, x - 1.1, 0.85, 9)); }
  const sn = new THREE.Group(); sn.position.set(-5, 0, 8); g.add(sn); sn.add(mesh(new THREE.SphereGeometry(0.9, 16, 12), white, 0, 0.8, 0)); sn.add(mesh(new THREE.SphereGeometry(0.62, 16, 12), white, 0, 2.0, 0)); sn.add(mesh(new THREE.SphereGeometry(0.42, 16, 12), white, 0, 2.9, 0));
  const nose = mesh(new THREE.ConeGeometry(0.09, 0.5, 8), std(0xff8a2a), 0, 2.92, 0.6); nose.rotation.x = Math.PI / 2; sn.add(nose); sn.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14), std(0x2a2a3a), 0, 3.22, 0)); sn.add(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.5, 14), std(0x2a2a3a), 0, 3.5, 0));
  return g;
}

// ------------------------------------------------------------------ the ramps
// a ramp of height h (game metres): planks with a packed-snow track down the middle, side rails, trestles to the
// mountain, a start deck at the top with a little flag (and, on the Giant Ramp, the game's snack stand at the top)
function makeRamp(h, idx) {
  const R = gameRamp(h), g = new THREE.Group(), wood = std(0xc8945a), wood2 = std(0xd8a468), dark = std(0x8a5a32), snow = std(0xf8fbff), steel = std(0xb8c4d4, { metalness: 0.3, roughness: 0.5 });
  const W = 1.5, step = 0.55; let k = 0;
  for (let s = 0; s < R.len * K; s += step, k++) { const p = R.at(s / K), q = R.at(Math.min(R.len, (s + step) / K)), L = Math.hypot(q.x - p.x, q.y - p.y) + 0.02, mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, a = Math.atan2(q.y - p.y, q.x - p.x);
    const pl = bx(L, 0.16, W, k % 2 ? wood : wood2, mx, my - 0.1, 0); pl.rotation.z = a; g.add(pl);
    const sn = bx(L, 0.06, W * 0.62, snow, mx, my - 0.0, 0); sn.rotation.z = a; sn.userData.noInk = true; g.add(sn);
    for (const sd of [-1, 1]) { const rl = bx(L, 0.22, 0.12, dark, mx, my + 0.08, sd * (W / 2 + 0.02)); rl.rotation.z = a; g.add(rl); } }
  // trestles: a post down to the mountain every few metres, cross braces
  for (let s = 0.6; s < R.len * K - 0.4; s += 2.4) { const p = R.at(s / K); for (const sd of [-1, 1]) { const z = sd * (W / 2 - 0.1), gr = Math.min(heightAt(p.x, z), p.y - 0.4); if (p.y - gr < 0.5) continue; g.add(rod(V(p.x, gr - 0.3, z), V(p.x, p.y - 0.2, z), 0.09, h > 100 ? steel : dark)); }
    const gr = heightAt(p.x, 0); if (p.y - gr > 1.6) g.add(rod(V(p.x, gr + 0.2, -W / 2 + 0.1), V(p.x, p.y - 0.3, W / 2 - 0.1), 0.05, dark)); }
  // the start deck and flag
  const t = R.at(0); g.add(bx(2.2, 0.2, W + 0.6, dark, t.x - 1.0, t.y - 0.12, 0)); { const pg = heightAt(t.x - 1.8, 0); g.add(rod(V(t.x - 1.9, Math.min(pg, t.y - 0.3), -W / 2 - 0.1), V(t.x - 1.9, t.y + 1.8, -W / 2 - 0.1), 0.05, dark));
    const fl = mesh(new THREE.PlaneGeometry(0.9, 0.55), std(["#ff4f6d", "#ffb33f", "#4fb3ff", "#7ce35a"][idx], { side: THREE.DoubleSide }), t.x - 1.45, t.y + 1.5, -W / 2 - 0.1); fl.userData.noInk = true; g.add(fl); g.userData.flag = fl; }
  if (h === 74) { const st = new THREE.Group(); st.position.set(t.x - 1.2, t.y, -W / 2 - 1.2); g.add(st); st.add(bx(1.2, 0.9, 0.8, std(0xff6a4a), 0, 0.45, 0)); st.add(bx(1.5, 0.1, 1.1, std(0xfff2d8), 0, 1.6, 0)); for (const x of [-0.6, 0.6]) st.add(bx(0.07, 0.75, 0.07, dark, x, 1.2, -0.35)); }
  g.userData.R = R; return g;
}

// ------------------------------------------------------------------ the sky dome (always round the camera)
function skyDome() {
  const mat = new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, fog: false, side: THREE.BackSide,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunD: { value: V(0.6, 0.1, -0.8).normalize() }, sunA: { value: 0 }, earthA: { value: 0 }, dip: { value: 0.1 }, glow: { value: 0 } },
    vertexShader: "varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }",
    fragmentShader: `uniform vec3 top, mid, bot, sunD; uniform float sunA, earthA, dip, glow; varying vec3 vD;
      void main() { vec3 d = normalize(vD); float h = d.y;
        vec3 c = mix(bot, mid, smoothstep(-0.12, 0.28, h)); c = mix(c, top, smoothstep(0.25, 0.85, h));
        float s = max(dot(d, normalize(sunD)), 0.0); c += vec3(1.0, 0.62, 0.32) * pow(s, 6.0) * 0.55 * sunA + vec3(1.0, 0.85, 0.6) * pow(s, 60.0) * 0.6 * sunA;
        // the Earth far below: a deep blue ball with a pale rim of air
        float e = -h - dip; if (earthA > 0.0) { float k = smoothstep(-0.004, 0.004, e); vec3 ec = mix(vec3(0.24, 0.6, 0.9), vec3(0.11, 0.37, 0.66), smoothstep(0.0, 0.5, e));
          float sw = sin(d.x * 30.0 + d.z * 21.0) * sin(d.z * 17.0 - d.x * 9.0); ec = mix(ec, vec3(0.92, 0.96, 1.0), smoothstep(0.55, 0.9, sw) * 0.7 * smoothstep(0.02, 0.2, e));
          vec3 rim = vec3(0.55, 0.82, 1.0) * exp(-abs(e) * 60.0) * 0.9; c = mix(c, ec, k * earthA) + rim * earthA; }
        c += glow * vec3(0.25, 0.3, 0.5) * smoothstep(0.3, -0.2, h);
        gl_FragColor = vec4(c, 1.0); }` });
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat); m.frustumCulled = false; m.renderOrder = -10; m.userData.noAO = true; m.userData.noInk = true; return m;
}
function starField(n = 1400) {
  const pos = new Float32Array(n * 3), sz = new Float32Array(n), r = rng(1312);
  for (let i = 0; i < n; i++) { const u = r() * 2 - 1, a = r() * TAU, s = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * s * 9, u * 9, Math.sin(a) * s * 9], i * 3); sz[i] = 2 + r() * r() * 7; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("size", new THREE.BufferAttribute(sz, 1));
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, uniforms: { a: { value: 0 }, t: { value: 0 } },
    vertexShader: "attribute float size; varying float vS; uniform float t; void main() { vS = 0.65 + 0.35 * sin(t * 2.0 + position.x * 13.0 + position.z * 7.0); vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_PointSize = size; }",
    fragmentShader: "uniform float a; varying float vS; void main() { vec2 q = gl_PointCoord - 0.5; float d = length(q); float k = smoothstep(0.5, 0.1, d) + smoothstep(0.06, 0.0, abs(q.x)) * smoothstep(0.5, 0.0, abs(q.y)) * 0.5 + smoothstep(0.06, 0.0, abs(q.y)) * smoothstep(0.5, 0.0, abs(q.x)) * 0.5; gl_FragColor = vec4(vec3(1.0, 0.98, 0.9), clamp(k, 0.0, 1.0) * a * vS); }" });
  const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.renderOrder = -9; p.userData.noAO = true; return p;
}
// a disc drawn in the toon style (the Moon: grey with craters and an ink rim; the sunset sun: a warm glowing disc)
function discTex(kind) {
  const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"), R = 200;
  if (kind === "moon") { g.translate(256, 256); const gr = g.createRadialGradient(-60, -60, 20, 0, 0, R); gr.addColorStop(0, "#fbfbf2"); gr.addColorStop(1, "#b9b9c8"); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.fillStyle = "rgba(120,120,140,.38)"; for (const [a, b, r] of [[0.2, -0.3, 0.18], [-0.35, 0.1, 0.22], [0.3, 0.35, 0.12], [-0.05, 0.5, 0.1], [0.55, 0.0, 0.08]]) { g.beginPath(); g.arc(a * R, b * R, r * R, 0, TAU); g.fill(); }
    g.lineWidth = 12; g.strokeStyle = "#2a2436"; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); }
  else { const gl = g.createRadialGradient(256, 256, 0, 256, 256, 256); gl.addColorStop(0, "rgba(255,240,190,1)"); gl.addColorStop(0.38, "rgba(255,226,160,1)"); gl.addColorStop(0.42, "rgba(255,190,120,.55)"); gl.addColorStop(1, "rgba(255,120,60,0)"); g.fillStyle = gl; g.fillRect(0, 0, 512, 512); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------ sky things (made up front, placed per shot)
function puffGeo(seed, w = 1, pink = false) {   // a flat-bottomed cumulus of merged balls
  const r = rng(seed), parts = [], top = pink ? "#fff4fb" : "#ffffff", under = pink ? "#f5b8dc" : "#dfe9f6";
  const n = 6 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 3.2 * w, rr = (0.55 + Math.sin((i / (n - 1)) * Math.PI) * 0.75) * (0.8 + r() * 0.35);
    parts.push(paint(at(new THREE.SphereGeometry(rr, 14, 10), x, rr * 0.35, (r() - 0.5) * 0.6), top)); }
  parts.push(paint(at(new THREE.CylinderGeometry(1.7 * w, 1.5 * w, 0.4, 18), 0, 0.05, 0, 0, 0, 0, 1).scale(1, 1, 0.55), under));
  return mergeGeometries(parts);
}
export function makeCoin() { const g = new THREE.Group(), gold = std(0xffcf3a, { metalness: 0.25, roughness: 0.4, emissive: 0x5a3a00, emissiveIntensity: 0.35 });
  const d = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 22), gold); d.rotation.x = Math.PI / 2; g.add(d); const st = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 5), std(0xffe27a, { emissive: 0x6a4a00, emissiveIntensity: 0.4 })); st.rotation.x = Math.PI / 2; g.add(st); return g; }
export function makeBalloon(col) { const g = new THREE.Group(), m = std(col, { roughness: 0.35 }); const b = mesh(new THREE.SphereGeometry(0.55, 20, 16), m, 0, 0, 0); b.scale.set(0.85, 1, 0.85); g.add(b);
  const kn = mesh(new THREE.ConeGeometry(0.1, 0.14, 8), m, 0, -0.58, 0); kn.rotation.x = Math.PI; g.add(kn); g.add(rod(V(0, -0.62, 0), V(0.04, -1.35, 0), 0.012, std(0x5a5a5a))); const c = makeCoin(); c.scale.setScalar(0.7); c.position.set(0.04, -1.5, 0); g.add(c); g.userData.coin = c; return g; }
export function makeBoing(seed) {   // the game's pink boing cloud: a face and two springs underneath
  const g = new THREE.Group(); const c = new THREE.Mesh(puffGeo(seed, 0.9, true), std(0xffffff, { vertexColors: true })); c.castShadow = true; g.add(c);
  const ink = std(0x5a2c4a); for (const x of [-0.55, 0.45]) g.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), ink, x, 0.75, 0.95));
  const sm2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 6, 16, Math.PI), ink); sm2.position.set(-0.05, 0.62, 0.98); sm2.rotation.z = Math.PI; g.add(sm2);
  for (const x of [-0.95, 0.85]) g.add(mesh(new THREE.SphereGeometry(0.14, 10, 8), std(0xff8ab8), x, 0.55, 0.85));
  const spr = std(0x8a9bb0, { metalness: 0.4, roughness: 0.4 }); for (const x of [-0.8, 0.8]) { const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 4; pts.push(V(Math.cos(a) * 0.16, -0.1 - i * 0.02, Math.sin(a) * 0.16)); }
    const tg = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.035, 6), spr); tg.position.x = x; g.add(tg); }
  return g; }
export function makeBird() {   // the game's bird: slate body, an angry brow, an orange beak, a red eye; flapping wings
  const g = new THREE.Group(), body = std(0x39364a), wing = std(0x4b4760);
  const b = mesh(new THREE.SphereGeometry(0.4, 16, 12), body); b.scale.set(1.3, 0.85, 0.85); g.add(b); g.add(mesh(new THREE.SphereGeometry(0.3, 16, 12), body, 0.42, 0.22, 0));
  const bk = mesh(new THREE.ConeGeometry(0.09, 0.3, 8), std(0xffb02e), 0.82, 0.18, 0); bk.rotation.z = -Math.PI / 2; g.add(bk);
  for (const z of [-0.22, 0.22]) { g.add(mesh(new THREE.SphereGeometry(0.085, 10, 8), std(0xffffff), 0.6, 0.3, z)); const e = mesh(new THREE.SphereGeometry(0.045, 8, 6), std(0xe8362f), 0.66, 0.3, z * 1.15); g.add(e);
    const br = bx(0.2, 0.04, 0.04, std(0x222222), 0.6, 0.42, z * 1.1); br.rotation.z = -0.4; g.add(br); }
  const tail = mesh(new THREE.ConeGeometry(0.18, 0.4, 4), body, -0.62, 0.05, 0); tail.rotation.z = Math.PI / 2; g.add(tail);
  const wings = []; for (const sd of [-1, 1]) { const w = new THREE.Group(); w.position.set(0, 0.15, sd * 0.25); const wm = mesh(new THREE.BoxGeometry(0.5, 0.05, 0.6), wing, -0.05, 0, sd * 0.3); w.add(wm); g.add(w); wings.push([w, sd]); }
  g.userData.flap = (t) => wings.forEach(([w, sd]) => (w.rotation.x = sd * Math.sin(t * 16) * 0.8)); return g; }
export function makePlane() { const g = new THREE.Group(), red = std(0xe8362f), dk = std(0xb02a24);
  const f = mesh(new THREE.CapsuleGeometry(0.35, 1.8, 6, 12), red); f.rotation.z = Math.PI / 2; g.add(f); g.add(bx(0.7, 0.06, 3.2, dk, 0.1, -0.05, 0)); g.add(bx(0.4, 0.5, 0.05, dk, -1.15, 0.35, 0)); g.add(bx(0.35, 0.05, 1.1, dk, -1.15, 0.05, 0));
  const cab = mesh(new THREE.SphereGeometry(0.28, 12, 8), std(0xbfe6ff, { roughness: 0.2 }), 0.35, 0.28, 0); cab.scale.set(1.3, 0.8, 0.9); g.add(cab);
  const pr = bx(0.05, 1.1, 0.12, std(0x666666), 1.32, 0, 0); g.add(pr); g.userData.prop = pr; return g; }
export function makeUfo() { const g = new THREE.Group(); const d = mesh(new THREE.SphereGeometry(1.2, 28, 12), std(0xc8d2e2, { metalness: 0.4, roughness: 0.35 })); d.scale.set(1, 0.26, 1); g.add(d);
  const dm = mesh(new THREE.SphereGeometry(0.5, 20, 12, 0, TAU, 0, Math.PI / 2), std(0x9fe8c0, { roughness: 0.2, emissive: 0x2a6a4a, emissiveIntensity: 0.4 }), 0, 0.18, 0); g.add(dm);
  g.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), std(0x6ce07a), 0, 0.35, 0)); const lights = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const l = mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe45a }), Math.cos(a) * 1.0, -0.05, Math.sin(a) * 1.0); l.userData.noInk = true; g.add(l); lights.push(l); }
  g.userData.blink = (t) => lights.forEach((l, i) => l.material.color.set((Math.floor(t * 6) + i) % 2 ? 0xffe45a : 0xff5ab0)); return g; }
export function makeSat() { const g = new THREE.Group(); g.add(bx(0.9, 0.8, 0.8, std(0xd9c46a, { metalness: 0.4, roughness: 0.4 }))); for (const s of [-1, 1]) { g.add(bx(1.6, 0.06, 0.8, std(0x2d4a9a, { roughness: 0.3, metalness: 0.3 }), s * 1.35, 0, 0)); g.add(rod(V(s * 0.45, 0, 0), V(s * 0.6, 0, 0), 0.04, std(0x999999))); }
  const dsh = mesh(new THREE.SphereGeometry(0.35, 14, 8, 0, TAU, 0, Math.PI / 2), std(0xdddddd), 0, 0.42, 0); g.add(dsh); return g; }

// ------------------------------------------------------------------ the set
export function createSnowPeak() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 9000);
  const sun = new THREE.DirectionalLight(0xfff2dc, 1.75); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 900; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x9ab0d0, 0.35), amb = new THREE.AmbientLight(0xffffff, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xd4efff, 300, 2600);
  const land = new THREE.Group(); scene.add(land);
  land.add(terrain()); land.add(peaks());
  // pines: a belt down the valley, clumps on the mountain, none on the ramp or the flight lane near the lip
  { const r = rng(55), near = [], far = [];
    for (let i = 0; i < 520; i++) { const x = -160 + r() * 760, z = -260 + r() * 330; if (Math.abs(z) < 7 && x > -45 && x < 140) continue; if (x < 2 && Math.abs(z) < 12) continue; const y = heightAt(x, z); if (y > 60) continue;
      const s = 1.6 + r() * 1.8, g = at(pineGeo(s, i % 9 + 1).clone(), x, y - 0.2, z, 0, r() * TAU); (Math.hypot(x - 20, z) < 120 ? near : far).push(g); }
    for (const arr of [near, far]) for (let i = 0; i < arr.length; i += 60) { const m = mesh(mergeGeometries(arr.slice(i, i + 60)), std(0xffffff, { vertexColors: true })); land.add(m); } }
  { const r = rng(91), arr = []; for (let i = 0; i < 90; i++) { const x = -120 + r() * 500, z = -150 + r() * 210; if (Math.abs(z) < 6 && x > -40 && x < 120) continue; arr.push(at(boulderGeo(0.6 + r() * 1.6, i).clone(), x, heightAt(x, z) - 0.2, z, 0, r() * TAU)); }
    land.add(mesh(mergeGeometries(arr), std(0xffffff, { vertexColors: true }))); }
  const FARM = V(44, 0, -26); const fm = farm(); fm.position.set(FARM.x, heightAt(FARM.x, FARM.z) - 0.1, FARM.z); fm.rotation.y = 0.25; land.add(fm);
  const ramps = RAMPH.map((h, i) => { const r = makeRamp(h, i); r.visible = i === 0; land.add(r); return r; });
  // the sky
  const dome = skyDome(), stars = starField(); scene.add(dome, stars);
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex("moon"), depthWrite: false, fog: false, transparent: true })); moon.renderOrder = -8; scene.add(moon);
  const sunset = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex("sun"), depthWrite: false, fog: false, transparent: true, blending: THREE.NormalBlending })); sunset.renderOrder = -8; scene.add(sunset);
  // Cloud Land: a band of cumulus around 300 m (y ~ 55), wide and deep
  const clouds = new THREE.Group(); scene.add(clouds);
  { const r = rng(808); for (let i = 0; i < 120; i++) { const x = -150 + r() * 900, z = -420 + r() * 400, y = gy(260 + r() * 320), s = 3 + r() * 6; if (Math.abs(z) < 14 && r() < 0.7) continue;
      const m = mesh(puffGeo(i, 1 + r() * 0.6), std(0xffffff, { vertexColors: true }), x, y, z, false); m.scale.setScalar(s); m.rotation.y = r() * 0.6; m.receiveShadow = false; clouds.add(m); } }
  // props for the shots (made now so celShade inks them; the shots place and show them)
  const pool = (n, f) => Array.from({ length: n }, (_, i) => { const o = f(i); o.visible = false; scene.add(o); return o; });
  const props = { coins: pool(24, () => makeCoin()), balloons: pool(5, (i) => makeBalloon(["#ff4f6d", "#ffb33f", "#4fb3ff", "#7ce35a", "#c77dff"][i])), boings: pool(3, (i) => makeBoing(60 + i)),
    birds: pool(4, () => makeBird()), plane: pool(1, () => makePlane())[0], ufo: pool(1, () => makeUfo())[0], sat: pool(1, () => makeSat())[0], puffs: pool(10, (i) => mesh(puffGeo(300 + i, 1.1), std(0xffffff, { vertexColors: true }), 0, 0, 0, false)) };
  const hideProps = () => { for (const k of Object.keys(props)) { const v = props[k]; (Array.isArray(v) ? v : [v]).forEach((o) => (o.visible = false)); } };

  // ---- altitude: the game's sky colours, the sun, stars, the Earth, the Moon
  let ALT = 0; const sunDir = V(-0.45, 0.62, 0.64).normalize(), u = dome.material.uniforms;
  function setAlt(m, o = {}) {
    ALT = m; const s = skyAt(m); u.top.value.copy(s.top); u.mid.value.copy(s.mid); u.bot.value.copy(s.bot);
    const sunA = clamp(1 - Math.abs(m - 1150) / 650); u.sunA.value = sunA; u.sunD.value.set(0.55, lerp(0.12, -0.02, clamp((m - 900) / 600)), -0.84).normalize();
    u.earthA.value = o.earth ?? clamp((m - 2400) / 1200); u.dip.value = o.dip ?? lerp(0.02, 0.32, clamp((m - 2400) / 4000)); u.glow.value = clamp((m - 2000) / 2000) * 0.6;
    stars.material.uniforms.a.value = o.stars ?? clamp((m - 1300) / 1400);
    scene.fog.color.copy(s.bot).lerp(s.mid, 0.25); const hi = clamp((m - 200) / 2000); scene.fog.near = lerp(300, 900, hi); scene.fog.far = lerp(2600, 9000, hi);
    // the light warms through the sunset and goes cold and hard in space
    const warm = sunA, cold = clamp((m - 1800) / 2200);
    sun.color.set(0xfff2dc).lerp(new THREE.Color(0xffa060), warm * 0.8).lerp(new THREE.Color(0xf4f6ff), cold); sun.intensity = lerp(1.75, 2.1, cold);
    hemi.color.set(0xd8e8ff).lerp(new THREE.Color(0xc8a0d0), warm * 0.6).lerp(new THREE.Color(0x4a5a9a), cold); hemi.groundColor.set(0x9ab0d0).lerp(new THREE.Color(0x3a6ab0), cold);
    amb.intensity = lerp(0.55, 0.42, cold); amb.color.set(0xdde9ff).lerp(new THREE.Color(0xffd8c0), warm * 0.5);
    sunDir.set(-0.45, 0.62, 0.64).lerp(V(0.7, 0.25, 0.4), warm * 0.8).normalize();
    land.visible = o.land ?? m < 2600; clouds.visible = o.clouds ?? (m > 120 && m < 2600);
    moonK = o.moon ?? clamp((m - 3000) / 1500); moonR = o.moonR ?? (0.05 + 0.3 * clamp((m - 4000) / 8000));
  }
  let moonK = 0, moonR = 0.05;
  // put the far things (the sunset sun, the Moon) at fixed directions from the camera; call after the camera is placed
  const MOONDIR = V(0.62, 0.42, -0.66).normalize();
  function frame(cam, o = {}) {
    cam.updateMatrixWorld(); const p = cam.position, d = 2600;
    sunset.position.copy(p).addScaledVector(u.sunD.value.clone().normalize(), d); sunset.scale.setScalar(d * 0.45); sunset.material.opacity = u.sunA.value; sunset.visible = u.sunA.value > 0.01;
    const md = (o.moonDir || MOONDIR).clone().normalize(); moon.position.copy(p).addScaledVector(md, d); moon.scale.setScalar(d * moonR * 2.6 * (o.moonScale ?? 1)); moon.material.opacity = moonK; moon.visible = moonK > 0.01;
  }
  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 300); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  function setRamp(i) { ramps.forEach((r, k) => (r.visible = k === i)); }
  const tick = (t) => { stars.material.uniforms.t.value = t; ramps.forEach((r) => r.userData.flag && (r.userData.flag.rotation.y = Math.sin(t * 3) * 0.35)); props.birds.forEach((b) => b.userData.flap(t)); props.plane.userData.prop.rotation.x = t * 40; props.ufo.userData.blink(t); };
  setAlt(0); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1.12, bloom: { strength: 0.4, radius: 0.5, threshold: 0.92 }, post: {} };
  return { ...set, set, sun, hemi, amb, sunDir, setAlt, frame, focus, setRamp, ramps, tick, props, hideProps, clouds, land, moon, heightAt, FARM, get alt() { return ALT; } };
}

// ------------------------------------------------------------------ the kid's nook (the cutaway): a corner of a bedroom
// at night, a desk under the window (snow falling outside, the moon), the computer: a monitor (its screen is the canvas
// the film draws) and a keyboard with a big space bar, a desk lamp, a mug of cocoa, a toy rocket on the shelf, a rocket
// poster. Floor y = 0; the desk top is y = 0.72 at z = -0.35 (the monitor on it, facing +z, toward the kid's chair).
export function createKidNook(screenCanvas) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 200);
  const sun = new THREE.DirectionalLight(0x9ab0ff, 0.5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; const sc = sun.shadow.camera; sc.left = -3; sc.right = 3; sc.top = 3; sc.bottom = -3; sc.near = 0.5; sc.far = 30;
  sun.position.set(-2, 5, -4); scene.add(sun, sun.target);
  const amb = new THREE.AmbientLight(0x6a78b8, 0.5), hemi = new THREE.HemisphereLight(0x8a9ad8, 0x3a2a3a, 0.3); scene.add(amb, hemi);
  const lampL = new THREE.PointLight(0xffc880, 2.2, 5, 1.6); lampL.position.set(-0.75, 1.25, -0.25); scene.add(lampL);
  const scrL = new THREE.PointLight(0x7ab8ff, 2.6, 3.2, 1.4); scrL.position.set(0, 1.0, 0.1); scene.add(scrL);
  scene.background = new THREE.Color(0x141a38); scene.fog = new THREE.Fog(0x141a38, 8, 30);
  const wall = std(0x2c3a78), trim = std(0xf2e8d8), wood = std(0xb07a4a), dk = std(0x5a3a26);
  { const fl = mesh(new THREE.PlaneGeometry(8, 4), std(0x3a2e3a), 0, 0, 0, false); fl.rotation.x = -Math.PI / 2; scene.add(fl); }
  const back = bx(8, 4, 0.1, wall, 0, 2, -1.0); scene.add(back);
  const side = bx(0.1, 4, 6, wall, -2.2, 2, 1.8); scene.add(side);
  // the window: frame, night sky with the moon, snow on the sill
  { const win = new THREE.Group(); win.position.set(0.15, 1.65, -0.94); scene.add(win);
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 384; const x = cv.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "#0c1440"); gr.addColorStop(1, "#3a4a8a"); x.fillStyle = gr; x.fillRect(0, 0, 512, 384);
    const r = rng(5); for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.6})`; x.fillRect(r() * 512, r() * 260, 2, 2); }
    x.fillStyle = "#f6f2d8"; x.beginPath(); x.arc(380, 90, 42, 0, TAU); x.fill(); x.fillStyle = "#e0dcc0"; x.beginPath(); x.arc(368, 80, 9, 0, TAU); x.arc(392, 104, 7, 0, TAU); x.fill();
    x.fillStyle = "#dfe8ff"; x.beginPath(); x.moveTo(0, 384); for (let i = 0; i <= 8; i++) x.lineTo(i * 64, 300 - Math.sin(i * 1.3) * 26 - (i === 4 ? 40 : 0)); x.lineTo(512, 384); x.fill();
    x.fillStyle = "#1e3a3a"; for (const px of [70, 150, 420]) { x.beginPath(); x.moveTo(px, 230); x.lineTo(px - 26, 310); x.lineTo(px + 26, 310); x.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: t })); gl.userData.noInk = true; win.add(gl);
    win.add(bx(1.7, 0.1, 0.12, trim, 0, 0.6, 0.02)); win.add(bx(1.7, 0.1, 0.12, trim, 0, -0.6, 0.02)); win.add(bx(0.1, 1.3, 0.12, trim, -0.8, 0, 0.02)); win.add(bx(0.1, 1.3, 0.12, trim, 0.8, 0, 0.02)); win.add(bx(0.06, 1.1, 0.08, trim, 0, 0, 0.03)); win.add(bx(1.5, 0.06, 0.08, trim, 0, 0, 0.03));
    win.add(bx(1.9, 0.08, 0.3, trim, 0, -0.66, 0.1)); }
  // the poster: a rocket over a starry sky
  { const cv = document.createElement("canvas"); cv.width = 256; cv.height = 360; const x = cv.getContext("2d"); x.fillStyle = "#ff8a3a"; x.fillRect(0, 0, 256, 360); x.fillStyle = "#2a1a5a"; x.fillRect(12, 12, 232, 336);
    x.fillStyle = "#fff"; for (let i = 0; i < 30; i++) x.fillRect((i * 97) % 232 + 12, (i * 53) % 300 + 12, 3, 3); x.translate(128, 190); x.rotate(-0.5); x.fillStyle = "#f4f6fa"; x.beginPath(); x.roundRect(-26, -90, 52, 150, 24); x.fill(); x.fillStyle = "#e8362f"; x.beginPath(); x.moveTo(-26, -60); x.quadraticCurveTo(0, -140, 26, -60); x.fill(); x.fillRect(-46, 30, 20, 40); x.fillRect(26, 30, 20, 40); x.fillStyle = "#ffd23f"; x.beginPath(); x.moveTo(-18, 62); x.lineTo(0, 120); x.lineTo(18, 62); x.fill();
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.84), std(0xffffff, { map: t })); pm.position.set(-1.35, 1.75, -0.94); pm.userData.noInk = true; scene.add(pm); }
  // the desk, the shelf with the toy rocket
  const desk = new THREE.Group(); desk.position.set(0, 0, -0.5); scene.add(desk);
  desk.add(bx(2.2, 0.06, 0.95, wood, 0, 0.72, 0.15)); for (const [x, z] of [[-1.0, -0.25], [1.0, -0.25], [-1.0, 0.55], [1.0, 0.55]]) desk.add(bx(0.07, 0.72, 0.07, dk, x, 0.36, z));
  desk.add(bx(1.9, 0.05, 0.28, wood, 0, 2.45, -0.36)); { const rk = new THREE.Group(); rk.position.set(-0.65, 2.48, -0.36); desk.add(rk); rk.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.3, 12), std(0xf4f6fa), 0, 0.2, 0)); rk.add(mesh(new THREE.ConeGeometry(0.06, 0.12, 12), std(0xe8362f), 0, 0.41, 0)); for (const a of [0, 2.1, 4.2]) rk.add(bx(0.02, 0.1, 0.08, std(0xe8362f), Math.cos(a) * 0.07, 0.08, Math.sin(a) * 0.07)); }
  desk.add(mesh(new THREE.SphereGeometry(0.09, 14, 10), std(0x5ab0e0), 0.5, 2.56, -0.36));
  // the monitor (faces +z) and its screen
  const mon = new THREE.Group(); mon.position.set(0.05, 0.75, -0.25); desk.add(mon);
  mon.add(bx(0.9, 0.56, 0.05, std(0x22242c), 0, 0.42, 0)); mon.add(bx(0.08, 0.16, 0.05, std(0x22242c), 0, 0.08, -0.03)); mon.add(bx(0.3, 0.02, 0.18, std(0x22242c), 0, 0.01, -0.02));
  const stex = new THREE.CanvasTexture(screenCanvas); stex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.5), new THREE.MeshBasicMaterial({ map: stex, toneMapped: false })); scr.position.set(0, 0.42, 0.027); scr.userData.noInk = true; mon.add(scr);
  // the keyboard: rows of round-cornered keys and a long space bar
  const kb = new THREE.Group(); kb.position.set(0.05, 0.755, 0.22); desk.add(kb); kb.add(bx(0.62, 0.03, 0.2, std(0x2a2c36), 0, 0, 0));
  const keyM = std(0xe8eaf0); for (let r0 = 0; r0 < 4; r0++) for (let i = 0; i < 12; i++) kb.add(bx(0.04, 0.02, 0.035, keyM, -0.26 + i * 0.0475, 0.022, -0.075 + r0 * 0.042));
  const space = bx(0.26, 0.022, 0.036, std(0xffd23f), 0, 0.022, 0.093); kb.add(space); kb.add(bx(0.62, 0.03, 0.04, std(0x2a2c36), 0, 0, 0.1));
  // the lamp and the mug
  { const lp = new THREE.Group(); lp.position.set(-0.75, 0.75, -0.2); desk.add(lp); lp.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 16), std(0xe8362f), 0, 0.02, 0)); lp.add(rod(V(0, 0.02, 0), V(0.05, 0.42, 0.05), 0.015, std(0xe8362f))); const sh = mesh(new THREE.ConeGeometry(0.12, 0.16, 16, 1, true), std(0xe8362f, { side: THREE.DoubleSide }), 0.08, 0.44, 0.09); sh.rotation.x = 0.5; lp.add(sh);
    const bulb = mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 0.09, 0.4, 0.11); bulb.userData.noInk = true; lp.add(bulb); }
  { const mg = new THREE.Group(); mg.position.set(0.6, 0.75, 0.05); desk.add(mg); mg.add(mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 16), std(0x3a8ae8), 0, 0.05, 0)); const hd = mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), std(0x3a8ae8), 0.05, 0.05, 0); mg.add(hd); mg.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 16), std(0x6a3a22), 0, 0.095, 0)); }
  // the chair back (the kid sits in front of the desk at z ~ +0.45)
  const chair = new THREE.Group(); chair.position.set(0.05, 0, 0.55); scene.add(chair); chair.add(bx(0.5, 0.06, 0.45, std(0x3a8ae8), 0, 0.42, 0)); chair.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), dk, 0, 0.2, 0));
  chair.add(bx(0.5, 0.55, 0.06, std(0x3a8ae8), 0, 0.75, 0.22));
  const set = { scene, camera, exposure: 1.12, bloom: { strength: 0.5, radius: 0.5, threshold: 0.9 }, post: {} };
  const focus = () => {};
  return { ...set, set, sun, amb, sunDir: V(-0.3, 0.8, -0.5).normalize(), focus, desk, mon, scr, stex, kb, space, scrL, lampL, chair };
}
