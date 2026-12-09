// SUNSET LOOP: the world of "Final Lap". The Turbo Laps track Sunset Loop (turbo-laps.js: the same spline, 640 samples,
// half-width 120) built in 3D at SC metres per game unit, to be cel-shaded (celshade.js): dark asphalt with a faint
// racing line and the dashed white middle line, red-and-white kerbs, the chequered start line, the grid boxes, the
// yellow boost-pad arrows where the game puts them, and the game's own scatter of round trees and grey rocks (the same
// seeded makeDecor) on a two-tone chequered lawn. Added around it for the film: a grandstand with a crowd and a big
// results screen beside the start straight, a start gantry with the three countdown lights, tyre stacks on the outside
// of the big corners, low hills, a painted sunset sky.
// The karts (makeKart): the game's car in 3D (body 46 x 24, four wheels, a dark windscreen, the black rear bar, two pale
// headlights) with the six paint jobs (stock, racing stripes, checkered roof, hot flames, big spoiler, neon underglow,
// gold plated), a drift glow in the spark colour, and a boost flame. Sparks, smoke and grass dirt are shared particles.
// Ground is y = 0; game (x, y) maps to (X, Z) = ((x - 1300) * SC, (y - 900) * SC).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const SC = 0.04, OX = 1300, OY = 900;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
export const wp = (x, y, h = 0) => V((x - OX) * SC, h, (y - OY) * SC);

// a strip along the track between two lateral offsets, coloured per segment: col(i, s) -> THREE.Color or null (skip)
function strip(tr, lat0, lat1, y, col, { from = 0, to = 640, step = 1 } = {}) {
  const P = [], C = [];
  for (let i = from; i < to; i += step) {
    const s0 = i * tr.step, s1 = (i + step) * tr.step, c = col(i, s0); if (!c) continue;
    const a0 = tr.at(s0, lat0), b0 = tr.at(s0, lat1), a1 = tr.at(s1, lat0), b1 = tr.at(s1, lat1);
    const q = [a0, b0, b1, a0, b1, a1]; for (const p of q) { P.push((p.x - OX) * SC, y, (p.y - OY) * SC); C.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  // the winding flips with the side: make every face point up
  const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0);
  return g;
}
const flatMat = (o = {}) => std(0xffffff, 0.85, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, ...o });

function skyTex(az, el) {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#2f4fb8"); gr.addColorStop(0.42, "#7a6ad0"); gr.addColorStop(0.72, "#f07aa0"); gr.addColorStop(1, "#ffb066"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#ffb066"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  const su = (Math.atan2(Math.sin(az), Math.cos(az)) / TAU + 0.5) * Wd, sv = (0.5 - Math.asin(Math.min(0.95, el)) / Math.PI) * Hd;
  for (const dx of [-Wd, 0, Wd]) { const x = su + dx; const gl = g.createRadialGradient(x, sv, 0, x, sv, 360); gl.addColorStop(0, "rgba(255,226,150,0.95)"); gl.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = gl; g.fillRect(x - 360, sv - 360, 720, 720);
    g.fillStyle = "#fff3c8"; g.beginPath(); g.arc(x, sv, 40, 0, TAU); g.fill(); }
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const CL = ["#ffe6cc", "#ffaa98", "#c87a9a"];
  for (let k = 0; k < 24; k++) { const cx = r() * Wd, cy = Hd * (0.18 + r() * 0.26), w = 150 + r() * 300, h = w * (0.2 + r() * 0.1);
    for (const [col, dy, sc] of [[CL[2], h * 0.2, 1], [CL[1], h * 0.07, 0.96], [CL[0], -h * 0.05, 0.82]]) { g.fillStyle = col;
      for (let i = 0; i < 6; i++) { const px = cx - w / 2 + (i + 0.5) * w / 6, rr = h * (0.55 + Math.sin(i * 1.7 + k) * 0.25) * sc; for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.arc(px + ox, cy + dy - Math.sin((i + 0.5) / 6 * Math.PI) * h * 0.35, rr, 0, TAU); g.fill(); } }
      for (const ox of [0, -Wd, Wd]) { g.beginPath(); g.ellipse(cx + ox, cy + dy + h * 0.1, w / 2, h * 0.35 * sc, 0, 0, TAU); g.fill(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }

// ------------------------------------------------------------------ the karts
export const KART_LEN = 46 * SC;
export function makeKart(col, skin = "none") {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); g.rotation.order = "YXZ";
  const S = SC, paint = std(skin === "gold" ? "#f2c230" : col, skin === "gold" ? 0.28 : 0.45, skin === "gold" ? { metalness: 0.55 } : {});
  const dark = std("#22242c", 0.6), tyre = std("#34353e", 0.9), hub = std("#e4e8f0", 0.4, { metalness: 0.2 }), glass = std("#1c2a44", 0.2), seat = std("#2a2a32", 0.8);
  // a low open kart: the floor pan, a coloured tub round the driver, a raised nose cowl with a little dark visor (the
  // game's windscreen), side pods, the seat, the black rear bar (x forward, -22..24; z across, -12..12)
  body.add(mesh(new RoundedBoxGeometry(44 * S, 0.08, 22 * S, 2, 0.03), dark, 0, 0.13, 0));
  const tub = mesh(new RoundedBoxGeometry(30 * S, 0.2, 21 * S, 3, 0.08), paint, -4 * S, 0.24, 0); body.add(tub);
  const nose = mesh(new RoundedBoxGeometry(16 * S, 0.24, 18 * S, 3, 0.1), paint, 15 * S, 0.28, 0); nose.rotation.z = -0.12; body.add(nose);
  const tip = mesh(new RoundedBoxGeometry(8 * S, 0.14, 22 * S, 2, 0.06), paint, 23 * S, 0.2, 0); body.add(tip);
  const ws = mesh(new RoundedBoxGeometry(5 * S, 0.12, 14 * S, 2, 0.04), glass, 8.5 * S, 0.42, 0); ws.rotation.z = 0.6; body.add(ws);
  for (const sd of [-1, 1]) body.add(mesh(new RoundedBoxGeometry(22 * S, 0.16, 4 * S, 2, 0.05), std(new THREE.Color(skin === "gold" ? "#f2c230" : col).multiplyScalar(0.72), 0.5), -4 * S, 0.27, sd * 12 * S));
  const back = mesh(new RoundedBoxGeometry(3 * S, 0.34, 12 * S, 2, 0.05), seat, -12 * S, 0.44, 0); back.rotation.z = 0.25; body.add(back);
  body.add(bx(3 * S, 0.18, 24 * S, dark, -22.5 * S, 0.24, 0));
  for (const sd of [-1, 1]) { const ex = mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.26, 10), std("#8a8e98", 0.35, { metalness: 0.5 }), -24 * S, 0.3, sd * 5 * S); ex.rotation.z = Math.PI / 2; body.add(ex); }
  // headlights (21..24, ±5..10)
  const hl = new THREE.MeshBasicMaterial({ color: "#fff8c0" }); for (const sd of [-1, 1]) { const h = mesh(new THREE.BoxGeometry(0.04, 0.06, 4 * S), hl, 27.1 * S, 0.22, sd * 7.5 * S, false); h.userData.noInk = true; body.add(h); }
  // a steering wheel on its column
  const sw = mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 16), dark, 3.5 * S, 0.5, 0); sw.rotation.y = Math.PI / 2; sw.rotation.z = -0.9; body.add(sw);
  // wheels: rear at -13+3, front at 11+3; outside the tub
  const wheels = [], fronts = [];
  for (const [x, z] of [[-12, -14.5], [-12, 14.5], [15, -14], [15, 14]]) { const w = new THREE.Group(); w.position.set(x * S, 0.2, z * S); const t = mesh(new THREE.CylinderGeometry(x < 0 ? 0.21 : 0.18, x < 0 ? 0.21 : 0.18, x < 0 ? 0.22 : 0.17, 18), tyre); t.rotation.x = Math.PI / 2; w.add(t);
    const hc = mesh(new THREE.CylinderGeometry(0.09, 0.09, x < 0 ? 0.225 : 0.175, 10), hub); hc.rotation.x = Math.PI / 2; w.add(hc); body.add(w); wheels.push(w); if (x > 0) fronts.push(w); }
  // paint jobs (turbo-laps.js carDeco)
  const white = std("#ffffff", 0.5);
  if (skin === "stripes") for (const z of [-3, 3]) { body.add(bx(16 * S, 0.02, 3 * S, white, 15 * S, 0.41, z * S)); body.add(bx(18 * S, 0.02, 3 * S, white, -10 * S, 0.345, z * S)); }
  if (skin === "check") for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) body.add(bx(2.6 * S, 0.02, 4 * S, (i + j) % 2 ? std("#111114") : white, (11 + i * 2.6) * S, 0.42, (-6 + j * 4) * S));
  if (skin === "flames") { const fl = (c, sc, y) => { for (const sd of [-1, 1]) { const sh = new THREE.Shape(); const P = [[24, 2], [6, 11], [12, 6], [-2, 10], [8, 3]].map(([x, z]) => [x * sc + (1 - sc) * 24, z * sc]);
        sh.moveTo(P[0][0] * S, -sd * P[0][1] * S); P.slice(1).forEach(([x, z]) => sh.lineTo(x * S, -sd * z * S)); sh.lineTo(24 * S, 0); const m = mesh(new THREE.ShapeGeometry(sh), std(c, 0.5, { side: THREE.DoubleSide }), 0, y, 0, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; body.add(m); } };
    fl("#ff9f43", 0.62, 0.405); fl("#ffd23f", 0.38, 0.409); }
  if (skin === "spoiler") { body.add(bx(5 * S, 0.06, 30 * S, std("#222228"), -26 * S, 0.7, 0)); for (const sd of [-1, 1]) body.add(bx(0.06, 0.36, 0.06, std("#555560"), -24 * S, 0.5, sd * 4.5 * S)); }
  if (skin === "gold") for (const sd of [-1, 1]) body.add(bx(16 * S, 0.02, 2.4 * S, std("#fff6c8", 0.2, { metalness: 0.3 }), 15 * S, 0.41, sd * 5 * S));
  let under = null;
  if (skin === "glow") { under = new THREE.Mesh(new THREE.PlaneGeometry(80 * S, 56 * S), new THREE.MeshBasicMaterial({ map: glowTex("120,255,240"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    under.rotation.x = -Math.PI / 2; under.position.y = 0.04; under.userData.noInk = true; under.renderOrder = 3; g.add(under); }
  // the drift glow (rear, the spark tier's colour) and the boost flame
  const dg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), color: 0x3ec5ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  dg.position.set(-20 * S, 0.25, 0); dg.scale.setScalar(1.6); dg.visible = false; g.add(dg);
  const flame = new THREE.Group(); flame.position.set(-24 * S, 0.3, 0); g.add(flame);
  const fo = mesh(new THREE.ConeGeometry(0.085, 0.8, 14), new THREE.MeshBasicMaterial({ color: "#ff7a1a", transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }), 0, 0, 0, false);
  const fi = mesh(new THREE.ConeGeometry(0.06, 0.5, 12), new THREE.MeshBasicMaterial({ color: "#fff27a", transparent: true, opacity: 1, depthWrite: false, toneMapped: false }), 0, 0, 0, false);
  for (const f of [fo, fi]) { f.rotation.z = Math.PI / 2; f.userData.noInk = true; f.renderOrder = 3; flame.add(f); }
  const fg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,190,90"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); fg.scale.setScalar(0.42); fg.position.x = -0.1; flame.add(fg);
  flame.visible = false;
  g.userData = { body, wheels, fronts, dg, flame, fo, fi, fg, under, seat: V(-6 * S, 0.3, 0) };
  // pose: game position (x, y), heading a (game radians), plus a steer angle for the front wheels, body roll and pitch
  g.userData.pose = (x, y, a, o = {}) => { const p = wp(x, y, o.h || 0); g.position.copy(p); g.rotation.set(0, -a, 0); body.rotation.set(o.roll || 0, 0, o.pitch || 0);
    fronts.forEach((w) => (w.rotation.y = -(o.steer || 0))); wheels.forEach((w) => (w.children[0].rotation.y = (o.spin || 0))); g.updateMatrixWorld(true); return g; };
  g.userData.seatWorld = () => { g.updateMatrixWorld(true); return g.localToWorld(g.userData.seat.clone()); };
  g.userData.rear = (side = 0, back = 22) => { g.updateMatrixWorld(true); return g.localToWorld(V(-back * S, 0.08, side * 12 * S)); };
  g.userData.fwd = () => V(Math.cos(g.rotation.y), 0, -Math.sin(g.rotation.y));
  return g;
}

// ------------------------------------------------------------------ the world
export function createSunsetLoop(tr, decor) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 3000);
  const sun = new THREE.DirectionalLight(0xffe6cc, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 900; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xc8d8ff, 0x4a7a3a, 0.6), amb = new THREE.AmbientLight(0xffe8f0, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xf0b8a8, 160, 900);
  const world = new THREE.Group(); scene.add(world);
  const sunDir = new THREE.Vector3();
  const AZ = -2.45, EL = 0.27;   // the low sun over the far side of the loop, behind the main grandstand cameras
  sunDir.set(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL));
  scene.background = skyTex(AZ, EL);

  // ---- the lawn: the game's two-tone chequer (160 x 160 squares), and a plain green beyond
  { const Q = 160, x0 = Math.floor(tr.minX / Q) * Q - Q * 2, y0 = Math.floor(tr.minY / Q) * Q - Q * 2, x1 = tr.maxX + Q * 2, y1 = tr.maxY + Q * 2, P = [], C = [];
    const A = new THREE.Color("#4cae3f"), B = new THREE.Color("#5cbf4b");
    for (let x = x0; x < x1; x += Q) for (let y = y0; y < y1; y += Q) { const c = ((x + y) / Q) % 2 === 0 ? B : A; const q = [[x, y], [x, y + Q], [x + Q, y + Q], [x, y], [x + Q, y + Q], [x + Q, y]];
      for (const [px, py] of q) { P.push((px - OX) * SC, 0, (py - OY) * SC); C.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const lawn = mesh(geo, std(0xffffff, 0.95, { vertexColors: true }), 0, 0, 0, false); lawn.userData.noInk = true; world.add(lawn);
    const far = mesh(new THREE.CircleGeometry(1400, 64), std("#4aa63e", 1), 0, -0.02, 0, false); far.rotation.x = -Math.PI / 2; far.userData.noInk = true; world.add(far); }
  // ---- the track (asphalt, the faint racing line, the run-off shade, the kerbs, the dashed middle line)
  const ASP = new THREE.Color("#3e4049"), ASP2 = new THREE.Color("#454852"), RUN = new THREE.Color("#3f9536"), KW = new THREE.Color("#ffffff"), KR = new THREE.Color("#e8343a");
  const track = new THREE.Group(); world.add(track);
  const addStrip = (geo, y, o) => { const m = mesh(geo, flatMat(o), 0, y, 0, false); m.userData.noInk = true; track.add(m); return m; };
  addStrip(strip(tr, -HW_ - 35, HW_ + 35, 0, () => RUN), 0.004);
  addStrip(strip(tr, -HW_, HW_, 0, () => ASP), 0.02);
  addStrip(strip(tr, -HW_ * 0.6, HW_ * 0.6, 0, () => ASP2), 0.024);
  for (const sd of [-1, 1]) addStrip(strip(tr, sd * HW_, sd * (HW_ + 11), 0, (i, s) => (Math.floor(s / 26) % 2 ? KR : KW)), 0.03);
  addStrip(strip(tr, -2, 2, 0, (i, s) => (s % 64 < 34 ? KW : null), { step: 1 }), 0.028);
  // ---- the chequered start line (12 squares of 20 across, two rows of 12) and the grid boxes
  { const P = [], C = [], blk = new THREE.Color("#141418"); const a = tr.at(0), nx = -Math.sin(a.a), ny = Math.cos(a.a), fx = Math.cos(a.a), fy = Math.sin(a.a);
    for (let k = -6; k < 6; k++) for (let r = 0; r < 2; r++) { const c = (k + r) % 2 ? blk : KW, q = [[k * 20, r * 12 - 12], [k * 20 + 20, r * 12 - 12], [k * 20 + 20, r * 12], [k * 20, r * 12 - 12], [k * 20 + 20, r * 12], [k * 20, r * 12]];
      for (const [u, v] of q) { const x = a.x + nx * u + fx * v, y = a.y + ny * u + fy * v; P.push((x - OX) * SC, 0, (y - OY) * SC); C.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals(); const n = geo.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, 0, 1, 0);
    addStrip(geo, 0.034, { side: THREE.DoubleSide });
    const lines = []; for (let i = 0; i < 6; i++) { const gi = 640 - 8 - Math.floor(i / 2) * 9, side = i % 2 ? 1 : -1, s = gi * tr.step; lines.push([s + 26, side * 42]); }
    const P2 = []; for (const [s, lat] of lines) { const box = [[0, -22, 4, 22], [-34, -22, 0, -18], [-34, 18, 0, 22]]; for (const [u0, v0, u1, v1] of box) { const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v0], [u1, v1], [u0, v1]];
        for (const [u, v] of pts) { const p = tr.at(s + u, lat + v); P2.push((p.x - OX) * SC, 0, (p.y - OY) * SC); } } }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3)); g2.computeVertexNormals(); const n2 = g2.attributes.normal; for (let k = 0; k < n2.count; k++) n2.setXYZ(k, 0, 1, 0);
    const gm = mesh(g2, std("#f4f4f4", 0.8, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0, 0.032, 0, false); gm.userData.noInk = true; track.add(gm); }
  // ---- boost pads: a soft yellow patch and three chevrons (flashing yellow / orange, like the game)
  const padMats = [];
  const pads = tr.pads.map((p) => { const a = tr.at(p * tr.step), grp = new THREE.Group(); grp.position.copy(wp(a.x, a.y, 0.036)); grp.rotation.y = -a.a; track.add(grp);
    const base = new THREE.Mesh(new THREE.PlaneGeometry(72 * SC, 80 * SC), new THREE.MeshBasicMaterial({ color: "#ffd23f", transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); base.rotation.x = -Math.PI / 2; base.userData.noInk = true; grp.add(base);
    const m = new THREE.MeshBasicMaterial({ color: "#ffd23f", toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); padMats.push(m);
    for (let k = 0; k < 3; k++) { const sh = new THREE.Shape(); const P = [[-26, -24], [-10, 0], [-26, 24], [-18, 24], [-2, 0], [-18, -24]].map(([x, y]) => [(x + k * 20) * SC, y * SC]); sh.moveTo(...P[0]); P.slice(1).forEach((q) => sh.lineTo(...q));
      const ch = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); ch.rotation.x = Math.PI / 2; ch.position.y = 0.004; ch.userData.noInk = true; grp.add(ch); }
    return { i: p, s: p * tr.step, grp }; });

  // ---- the game's trees and rocks (merged: dark canopy, light canopy, trunks, rocks), minus the ones under the stands
  const keepOut = [];   // filled below (structures) and checked as the decor is built
  const DE = { canopy: [], canopy2: [], trunk: [], rock: [] };
  const addDecor = () => { const r = rng(91);
    for (const d of decor) { if (keepOut.some(([x0, y0, x1, y1]) => d.x > x0 && d.x < x1 && d.y > y0 && d.y < y1)) continue; const p = wp(d.x, d.y);
      if (d.k === "tree") { const R = 34 * d.s * SC * 1.45, H = 1.3 + d.s * 1.2;
        const t = new THREE.CylinderGeometry(0.16 * d.s, 0.24 * d.s, H, 7); t.translate(p.x, H / 2, p.z); DE.trunk.push(t);
        const c = new THREE.IcosahedronGeometry(R, 1); c.scale(1, 0.88, 1); c.translate(p.x, H + R * 0.62, p.z); DE.canopy.push(c);
        const c2 = new THREE.IcosahedronGeometry(R * 0.62, 1); c2.translate(p.x - R * 0.28, H + R * 1.28, p.z - R * 0.22); DE.canopy2.push(c2); }
      else { const R = 18 * d.s * SC * 1.7, c = new THREE.DodecahedronGeometry(R, 0); c.scale(1.2, 0.62, 0.92); c.rotateY(r() * TAU); c.translate(p.x, R * 0.35, p.z); DE.rock.push(c); } }
    const put = (arr, mat) => { if (!arr.length) return; const m = mesh(mergeGeometries(arr), mat); world.add(m); };
    put(DE.trunk, std("#7a4a2a", 0.9)); put(DE.canopy, std("#2b8a3e", 0.85)); put(DE.canopy2, std("#45ad4c", 0.85)); put(DE.rock, std("#8a8a94", 0.9)); };

  // ---- distant hills and a ring of trees on them
  { const r = rng(33); const hm = std("#58b04a", 1), hm2 = std("#4a9e48", 1), tm = std("#2b7e3e", 0.9);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + r() * 0.2, R = 160 + r() * 60, w = 70 + r() * 70, h = 14 + r() * 22; const hill = mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), i % 2 ? hm : hm2, Math.cos(a) * R, -1, Math.sin(a) * R, false);
      hill.scale.set(w, h, w * 0.7); hill.rotation.y = r() * TAU; hill.userData.noInk = true; world.add(hill); }
    const tg = []; for (let i = 0; i < 160; i++) { const a = r() * TAU, R = 118 + r() * 40, s = 2.2 + r() * 2.6, c = new THREE.ConeGeometry(s * 0.8, s * 2.6, 7); c.translate(Math.cos(a) * R, s * 1.3, Math.sin(a) * R); tg.push(c); }
    const trees = mesh(mergeGeometries(tg), tm, 0, 0, 0, false); world.add(trees); }

  // ---- the grandstand, beside the start straight (outside, west), facing the track
  const stand = new THREE.Group(); const S0 = tr.at(620 * tr.step), SP = wp(S0.x - 290, S0.y + 20); stand.position.copy(SP); stand.rotation.y = 0; world.add(stand);
  keepOut.push([S0.x - 520, S0.y - 330, S0.x - 160, S0.y + 360]);
  const crowdSpots = [];
  { const L = 22, rows = 6, seatC = ["#ff4d6d", "#ffd23f", "#3ec5ff", "#ffffff"];
    for (let r = 0; r < rows; r++) { const step = bx(2.2, 0.5 + r * 0.55, L, std(r % 2 ? "#d8dce6" : "#c4c8d4", 0.8), -r * 1.1, (0.5 + r * 0.55) / 2, 0); stand.add(step);
      const seats = bx(0.5, 0.25, L - 0.4, std(seatC[r % 4], 0.6), -r * 1.1 + 0.6, 0.5 + r * 0.55 + 0.12, 0); stand.add(seats);
      for (let k = 0; k < 18; k++) crowdSpots.push({ r, k, p: V(-r * 1.1 + 0.4, 0.5 + r * 0.55, -L / 2 + 0.8 + k * (L - 1.6) / 17) }); }
    for (const z of [-L / 2, L / 2]) { stand.add(bx(7.4, 0.35, 0.4, std("#a8acb8"), -2.6, 3.4, z)); for (const x of [-6.2, 0.9]) stand.add(bx(0.3, 7.2, 0.3, std("#e8e8ee"), x, 3.6, z)); }
    // a striped roof
    for (let k = 0; k < 8; k++) stand.add(bx(8.2, 0.18, L / 8, std(k % 2 ? "#ff4d6d" : "#ffffff", 0.6), -2.6, 7.3, -L / 2 + (k + 0.5) * L / 8));
    stand.add(bx(0.6, 0.6, L, std("#ffd23f", 0.5), 1.4, 7.0, 0)); }
  // the crowd in the stands: little round people (merged), and drawn folk in the front row are added by the film
  { const r = rng(12), heads = [], bodies = [], P = [], C = [], cols = ["#ff4d6d", "#3ec5ff", "#ffd23f", "#2fd06a", "#a05aff", "#ff8a2a", "#ffffff", "#2a5a9a"].map((h) => new THREE.Color(h));
    for (const c of crowdSpots) { if (c.r === 0 && c.k % 3 === 0) continue; const p = c.p.clone().add(V(r() * 0.2, 0, r() * 0.3 - 0.15)); const b = new THREE.CapsuleGeometry(0.22, 0.32, 3, 8); b.translate(p.x, p.y + 0.38, p.z);
      const col = cols[Math.floor(r() * cols.length)]; const cc = new Float32Array(b.attributes.position.count * 3); for (let i = 0; i < cc.length; i += 3) cc.set([col.r, col.g, col.b], i); b.setAttribute("color", new THREE.BufferAttribute(cc, 3)); bodies.push(b);
      const h = new THREE.SphereGeometry(0.17, 10, 8); h.translate(p.x, p.y + 0.86, p.z); heads.push(h); }
    const cb = mesh(mergeGeometries(bodies), std(0xffffff, 0.7, { vertexColors: true })), ch = mesh(mergeGeometries(heads), std("#f6dcc4", 0.7)); stand.add(cb, ch); stand.userData.crowd = [cb, ch]; }
  // ---- the big screen: the standings, like the game's list (position, colour tab, name, finish time), and the lap
  const boardTex = signTex(() => {}, 1024, 640);
  const board = new THREE.Group(); { const b0 = tr.at(24 * tr.step), p = wp(b0.x - 250, b0.y); board.position.copy(p); board.rotation.y = Math.PI / 2 - 0.25; world.add(board);
    keepOut.push([b0.x - 330, b0.y - 160, b0.x - 160, b0.y + 160]);
    for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.22, 0.26, 6, 10), std("#2a2a34"), sd * 3.6, 3, -0.3));
    board.add(bx(9.6, 6.2, 0.5, std("#20202a"), 0, 7.6, -0.3));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 5.625), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.position.set(0, 7.6, 0); f.userData.noInk = true; board.add(f);
    board.add(bx(9.6, 0.5, 0.6, std("#ffd23f", 0.5), 0, 10.9, -0.3)); }
  let boardKey = "";
  // rows: [{ name, col, time? }], o: { lap, final, flash, hi (row to light up), title, k (0..1 rows shown) }
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1024, h = 640;
    g.fillStyle = "#10142a"; g.fillRect(0, 0, w, h);
    const fin = !!o.final, fl = o.flash ?? 0; g.fillStyle = fin ? (fl ? "#ff4d6d" : "#ffffff") : "#ffd23f"; g.fillRect(0, 0, w, 120);
    g.font = "400 86px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = fin ? (fl ? "#ffffff" : "#ff4d6d") : "#10142a";
    g.fillText(o.title ?? (fin ? "FINAL LAP" : `LAP ${o.lap ?? 1}/3`), w / 2, 66);
    const n = rows.length, rh = Math.min(84, 500 / n);
    rows.forEach((r, i) => { const y = 120 + 16 + i * rh + rh / 2, show = clamp((o.k ?? 1) * n - i); if (show <= 0) return; g.globalAlpha = show;
      if (i === o.hi) { g.fillStyle = "rgba(255,210,63,.35)"; g.fillRect(14, y - rh / 2 + 4, w - 28, rh - 8); }
      g.fillStyle = r.col; g.fillRect(14, y - rh / 2 + 4, 22, rh - 8);
      g.fillStyle = i === 0 ? "#ffd23f" : "#ffffff"; g.font = `700 ${rh * 0.78}px 'Chakra Petch', monospace`; g.textAlign = "left"; g.fillText(`${i + 1}.`, 56, y + 3);
      g.fillStyle = "#ffffff"; g.font = `400 ${rh * 0.7}px Bungee, 'Luckiest Guy', sans-serif`; g.fillText(r.name, 170, y + 4);
      if (r.time) { g.textAlign = "right"; g.font = `700 ${rh * 0.74}px 'Chakra Petch', monospace`; g.fillStyle = "#7cf2ff"; g.fillText(r.time, w - 40, y + 3); } g.globalAlpha = 1; });
    boardTex.needsUpdate = true; };
  // ---- the start gantry with the three countdown lights and a TURBO LAPS banner, just before the line
  const gantry = new THREE.Group(), lightsM = [];
  { const a = tr.at(-3 * tr.step); gantry.position.copy(wp(a.x, a.y)); gantry.rotation.y = -a.a; world.add(gantry); const span = (HW_ + 40) * SC;
    for (const sd of [-1, 1]) { gantry.add(bx(0.7, 6.4, 0.7, std("#2a2a34", 0.6), 0, 3.2, sd * span)); gantry.add(bx(0.9, 0.3, 0.9, std("#ffd23f", 0.5), 0, 0.15, sd * span)); }
    gantry.add(bx(1.0, 1.4, span * 2 + 0.7, std("#20202a", 0.6), 0, 6.0, 0));
    const ban = signTex((g, w, h) => { g.fillStyle = "#ff4d6d"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h * 0.1); g.fillRect(0, h * 0.9, w, h * 0.1);
      g.font = `400 ${h * 0.56}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = h * 0.08; g.strokeStyle = "#1d1b1f"; g.strokeText("TURBO LAPS", w / 2, h * 0.55); g.fillStyle = "#ffffff"; g.fillText("TURBO LAPS", w / 2, h * 0.55); }, 1400, 200);
    for (const f of [0, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(span * 2 - 2.4, (span * 2 - 2.4) / 7), new THREE.MeshBasicMaterial({ map: ban })); b.position.set(f ? 0.52 : -0.52, 6.0, 0); b.rotation.y = f ? Math.PI / 2 : -Math.PI / 2; b.userData.noInk = true; gantry.add(b); }
    for (let k = 0; k < 3; k++) { const m = new THREE.MeshBasicMaterial({ color: "#3a1414", toneMapped: false }); lightsM.push(m); const box = bx(0.7, 0.9, 0.9, std("#16161c"), 0, 4.75, (k - 1) * 1.05); gantry.add(box);
      for (const sd of [-1, 1]) { const l = mesh(new THREE.CircleGeometry(0.34, 20), m, sd * 0.36, 4.75, (k - 1) * 1.05, false); l.rotation.y = sd * Math.PI / 2; l.userData.noInk = true; gantry.add(l); } } }
  // lights: n red lit (0..3), or go (all green)
  const setLights = (n, go = false) => lightsM.forEach((m, k) => m.color.set(go ? "#3dff7a" : k < n ? "#ff3b3b" : "#3a1414"));
  // ---- tyre stacks on the outside of the big corners (the barrier the game bounces you off is 150 past the asphalt)
  { const tyres = [], r = rng(5); const T = (s, lat) => { const p = tr.at(s, lat); for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(0.34, 0.16, 8, 14); t.rotateX(Math.PI / 2); t.translate((p.x - OX) * SC, 0.16 + k * 0.3, (p.y - OY) * SC); const c = (k + Math.floor(s / 30)) % 2 ? new THREE.Color("#e8343a") : new THREE.Color("#f4f4f4");
        const cc = new Float32Array(t.attributes.position.count * 3); for (let i = 0; i < cc.length; i += 3) cc.set([c.r, c.g, c.b], i); t.setAttribute("color", new THREE.BufferAttribute(cc, 3)); tyres.push(t); } keepOut.push([p.x - 50, p.y - 50, p.x + 50, p.y + 50]); };
    const run = (i0, i1, lat) => { for (let i = i0; i < i1; i += 2.4) T(i * tr.step, lat); };
    run(20, 75, -(HW_ + 70)); run(462, 508, HW_ + 75); run(522, 598, -(HW_ + 75)); run(212, 262, -(HW_ + 70));
    const m = mesh(mergeGeometries(tyres), std(0xffffff, 0.8, { vertexColors: true })); world.add(m); }
  // flags on poles along the outside of the straight
  const flags = []; { const FC = ["#ff4d6d", "#ffd23f", "#3ec5ff", "#2fd06a", "#a05aff"]; for (let i = 0; i < 6; i++) { const a = tr.at((584 + i * 8) * tr.step, HW_ + 60), f = new THREE.Group(); f.position.copy(wp(a.x, a.y)); world.add(f);
      keepOut.push([a.x - 30, a.y - 30, a.x + 30, a.y + 30]);
      f.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 5, 6), std("#e8e8ee"), 0, 2.5, 0)); const cl = mesh(new THREE.PlaneGeometry(1.6, 1.0), std(FC[i % 5], 0.6, { side: THREE.DoubleSide }), 0.8, 4.4, 0, false); cl.userData.noInk = true; f.add(cl); f.userData.cl = cl; flags.push(f); } }
  addDecor();

  // ---- particles: sparks (additive, bright), smoke (soft grey), dirt (brown clods); filled every frame by the film
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const puff = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(0.6, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const pool = (n, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const sparks = pool(6000, new THREE.PointsMaterial({ size: 0.15, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
  const smoke = pool(600, new THREE.PointsMaterial({ size: 1.2, map: puff, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true }));
  const dirt = pool(800, new THREE.PointsMaterial({ size: 0.2, map: dot, vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
  // skid marks: dark quads on the asphalt (refilled by the film)
  const skidGeo = new THREE.BufferGeometry(); skidGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6000 * 3), 3)); skidGeo.setDrawRange(0, 0);
  const skidMesh = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ color: "#16161a", transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); skidMesh.frustumCulled = false; skidMesh.userData.noInk = true; skidMesh.position.y = 0.038; scene.add(skidMesh);
  const skids = { k: 0, clear() { this.k = 0; skidGeo.setDrawRange(0, 0); }, seg(a, b, w = 0.12) { if (this.k + 6 > 6000) return; const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, P = skidGeo.attributes.position;
      const q = [[a.x + nx, a.z + nz], [b.x + nx, b.z + nz], [b.x - nx, b.z - nz], [a.x + nx, a.z + nz], [b.x - nx, b.z - nz], [a.x - nx, a.z - nz]]; q.forEach(([x, z]) => P.setXYZ(this.k++, x, 0, z)); }, done() { skidGeo.attributes.position.needsUpdate = true; skidGeo.setDrawRange(0, this.k); } };

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 400); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const flutter = (t) => flags.forEach((f, i) => (f.userData.cl.rotation.y = Math.sin(t * 3 + i) * 0.4));
  const padFlash = (t) => padMats.forEach((m) => m.color.set(Math.sin(t * 10) > 0 ? "#ffd23f" : "#ff9f43"));
  focus(V(0, 0, 0)); setLights(0);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.4, radius: 0.5, threshold: 0.9 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, flutter, padFlash, sunDir, track, pads, board, stand, gantry, setLights, sparks, smoke, dirt, skids, wp };
}
const HW_ = 120;
