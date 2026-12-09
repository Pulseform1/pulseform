// TIMBER FAIR: the world of "Last Axe". A lumberjack fair in a sunny forest clearing, built for the Axe Spin film in the
// same clean toon style as Sunset Loop (to be cel-shaded with celshade.js): a two-tone lawn, a sawdust throwing ring
// with a chalk throw line, a plank stage under a big log arch with the AXE SPIN sign and string lights, and on it the
// game's spinning log: a round log end with growth rings and a saw line (axes-pin.js log(): rim #8a5a2b, face #c98a4a;
// the boss log purple #4a2d6a / #6a46a0 with a skull), turning on an axle in an iron frame behind it. Axes (the game's
// axe in 3D: a curved blade, a little back spike, a long handle; the Woodsman and Royal skins), apples on the rim (red,
// or gold), the log's eight chunks for a stage clear, a wooden scoreboard, striped tents, bunting, hay bales, pines.
// The log sits at LOG (centre), radius LR; it faces +z, where the throwers stand. Ground is y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, rng, glowTex } from "./kit.js";
import { paintedSky } from "./celshade.js";

const TAU = Math.PI * 2;
export const LR = 1.0, LOG = V(0, 3.0, 0), LDEPTH = 0.8, AXL = 0.9;   // log radius, centre, depth; axe length
export const THROW_Z = 4.6;   // the chalk throw line
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }

// the game's skins (axe-spin.js GAME.skins): c[0] blade, c[1] handle
export const SKINS = { woodsman: { blade: "#d9dde6", handle: "#8a5a2b" }, royal: { blade: "#ffe36e", handle: "#7a2bd6", glow: true } };

// ------------------------------------------------------------------ an axe (origin at the middle of the head, handle along +y,
// blade to -x: the game's axe() drawing at 120 px = AXL metres)
const AK = AXL / 120;
function axeGeos() {
  const sh = new THREE.Shape(); sh.moveTo(-5 * AK, -12 * AK); sh.quadraticCurveTo(-40 * AK, -30 * AK, -46 * AK, -2 * AK); sh.quadraticCurveTo(-30 * AK, 8 * AK, -5 * AK, 14 * AK); sh.closePath();
  const blade = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 }); blade.translate(0, 0, -0.0175);
  const sp = new THREE.Shape(); sp.moveTo(5 * AK, -8 * AK); sp.lineTo(20 * AK, -2 * AK); sp.lineTo(5 * AK, 6 * AK); sp.closePath();
  const spike = new THREE.ExtrudeGeometry(sp, { depth: 0.03, bevelEnabled: false }); spike.translate(0, 0, -0.015);
  const eye = new THREE.BoxGeometry(12 * AK, 28 * AK, 0.05); eye.translate(0, 1 * AK, 0);
  const handle = new THREE.CylinderGeometry(5 * AK, 6 * AK, 118 * AK, 10); handle.translate(0, 50 * AK, 0);
  const knob = new THREE.SphereGeometry(6.5 * AK, 10, 8); knob.translate(0, 109 * AK, 0);
  return { metal: mergeGeometries([blade, spike, eye].map((g) => g.toNonIndexed())), wood: mergeGeometries([handle, knob].map((g) => g.toNonIndexed())) };
}
let AG = null;
export function makeAxe(skin = "woodsman") {
  AG = AG || axeGeos(); const s = SKINS[skin], g = new THREE.Group();
  const metal = mesh(AG.metal, std(s.blade, 0.3, { metalness: 0.35, ...(s.glow ? { emissive: new THREE.Color(s.blade), emissiveIntensity: 0.35 } : {}) }));
  const wood = mesh(AG.wood, std(s.handle, 0.6)); g.add(metal, wood);
  if (s.glow) { const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,227,110"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.55 })); gl.scale.setScalar(0.55); gl.position.set(-0.08, 0, 0); g.add(gl); g.userData.glow = gl; }
  g.visible = false; return g;
}

// the log end: growth rings, the saw line, the rim (the game's log(), boss = purple with a skull)
function logFace(boss) {
  return signTex((g, w) => { const c = w / 2, r = w / 2;
    g.fillStyle = boss ? "#4a2d6a" : "#8a5a2b"; g.fillRect(0, 0, w, w);
    g.fillStyle = boss ? "#6a46a0" : "#c98a4a"; g.beginPath(); g.arc(c, c, r * (1 - 12 / 118), 0, TAU); g.fill();
    // soft lighter heartwood
    const hg = g.createRadialGradient(c, c, 0, c, c, r * 0.8); hg.addColorStop(0, boss ? "rgba(160,120,220,.35)" : "rgba(255,220,160,.45)"); hg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = hg; g.beginPath(); g.arc(c, c, r * 0.86, 0, TAU); g.fill();
    g.strokeStyle = boss ? "rgba(255,255,255,.22)" : "rgba(90,52,21,.55)"; g.lineWidth = w * 0.006;
    for (let k = 20; k < 118 - 14; k += 18) { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, rr = r * k / 118 * (1 + 0.025 * Math.sin(a * 3 + k)); i ? g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr) : g.moveTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); } g.closePath(); g.stroke(); }
    g.beginPath(); g.moveTo(c, c); g.lineTo(c + r * (98 / 118), c + r * (12 / 118)); g.stroke();
    if (boss) {   // the boss mark: a little skull in the game's yellow
      g.save(); g.translate(c, c); const s = w * 0.07; g.fillStyle = "#ffe36e"; g.beginPath(); g.arc(0, -s * 0.2, s, 0, TAU); g.fill(); g.fillRect(-s * 0.55, s * 0.4, s * 1.1, s * 0.6);
      g.fillStyle = "#4a2d6a"; for (const sd of [-1, 1]) { g.beginPath(); g.arc(sd * s * 0.4, -s * 0.15, s * 0.26, 0, TAU); g.fill(); } g.beginPath(); g.moveTo(0, s * 0.15); g.lineTo(-s * 0.12, s * 0.42); g.lineTo(s * 0.12, s * 0.42); g.fill();
      for (const x of [-0.25, 0, 0.25]) g.fillRect(x * s - s * 0.04, s * 0.62, s * 0.08, s * 0.38); g.restore(); }
  }, 1024, 1024);
}
function barkTex(boss) {
  return signTex((g, w, h) => { g.fillStyle = boss ? "#4a2d6a" : "#7a4a22"; g.fillRect(0, 0, w, h); const r = rng(boss ? 3 : 4);
    for (let i = 0; i < 90; i++) { const x = r() * w, ww = 6 + r() * 18; g.fillStyle = boss ? `rgba(${30 + r() * 40},10,${60 + r() * 40},.5)` : `rgba(${60 + r() * 40},${32 + r() * 20},12,.55)`; g.fillRect(x, 0, ww, h); } }, 512, 128);
}

// ------------------------------------------------------------------ the world
export function createTimberFair() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 800);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x5a8a3a, 0.65), amb = new THREE.AmbientLight(0xfff0e0, 0.5); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xcfe6f0, 70, 320);
  const AZ = 2.05, EL = 0.62, sunDir = V(Math.cos(AZ) * Math.cos(EL), Math.sin(EL), Math.sin(AZ) * Math.cos(EL)).normalize();   // high afternoon sun from the front left
  scene.background = paintedSky("gold", { az: AZ, el: EL });
  const world = new THREE.Group(); scene.add(world);

  // ---- the lawn: a soft two-tone chequer, and the sawdust ring in front of the stage
  { const Q = 4, P = [], C = [], A = new THREE.Color("#58b847"), B = new THREE.Color("#66c553");
    for (let x = -80; x < 80; x += Q) for (let z = -80; z < 80; z += Q) { const c = ((x + z) / Q) % 2 === 0 ? B : A; for (const [px, pz] of [[x, z], [x, z + Q], [x + Q, z + Q], [x, z], [x + Q, z + Q], [x + Q, z]]) { P.push(px, 0, pz); C.push(c.r, c.g, c.b); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
    const lawn = mesh(geo, std(0xffffff, 0.95, { vertexColors: true }), 0, 0, 0, false); lawn.userData.noInk = true; world.add(lawn);
    const far = mesh(new THREE.CircleGeometry(400, 48), std("#52ad44", 1), 0, -0.02, 0, false); far.rotation.x = -Math.PI / 2; far.userData.noInk = true; world.add(far);
    const ring = mesh(new THREE.CircleGeometry(6.2, 48), std("#e8c98a", 1, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0, 0.01, 4.2, false); ring.rotation.x = -Math.PI / 2; ring.scale.set(1.25, 1, 1); ring.userData.noInk = true; world.add(ring);
    const rim = mesh(new THREE.RingGeometry(6.2, 6.5, 48), std("#c9a46a", 1, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 0, 0.012, 4.2, false); rim.rotation.x = -Math.PI / 2; rim.scale.set(1.25, 1, 1); rim.userData.noInk = true; world.add(rim);
    const line = mesh(new THREE.PlaneGeometry(3.2, 0.12), std("#ffffff", 0.9, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 0, 0.016, THROW_Z, false); line.rotation.x = -Math.PI / 2; line.userData.noInk = true; world.add(line);
    // sawdust flecks
    const r = rng(8), fl = []; for (let i = 0; i < 220; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 6, p = new THREE.PlaneGeometry(0.08 + r() * 0.1, 0.03 + r() * 0.04); p.rotateX(-Math.PI / 2); p.rotateY(r() * TAU); p.translate(Math.cos(a) * d * 1.25, 0.014, 4.2 + Math.sin(a) * d); fl.push(p); }
    const fm = mesh(mergeGeometries(fl), std("#c9985a", 1), 0, 0, 0, false); fm.userData.noInk = true; world.add(fm); }

  // ---- the stage: a plank platform with a striped skirt and two steps
  const wood = std("#b8783e", 0.75), wood2 = std("#a86a34", 0.75), dark = std("#6a4022", 0.8), iron = std("#4a4650", 0.5, { metalness: 0.4 });
  { const st = new THREE.Group(); world.add(st);
    for (let i = 0; i < 14; i++) st.add(bx(0.66, 0.1, 4.6, i % 2 ? wood : wood2, -4.55 + i * 0.7, 0.62, -0.7));
    const skirt = signTex((g, w, h) => { for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? "#ffffff" : "#ff5d5d"; g.fillRect(i * w / 24, 0, w / 24 + 1, h); } g.fillStyle = "#ffb547"; g.fillRect(0, 0, w, h * 0.16); }, 1024, 64);
    const sk = mesh(new THREE.PlaneGeometry(9.8, 0.58), new THREE.MeshStandardMaterial({ map: skirt, roughness: 0.8 }), 0, 0.29, 1.62, false); sk.userData.noInk = true; st.add(sk);
    st.add(bx(9.8, 0.58, 4.5, std("#8a5430", 0.85), 0, 0.29, -0.7));
    for (let k = 0; k < 2; k++) st.add(bx(2.4, 0.2, 0.45, k ? wood : wood2, 0, 0.1 + k * 0.2, 1.95 - k * 0.42 + 0.42)); }

  // ---- the arch: two log posts, a crossbeam with the AXE SPIN sign, string lights
  const logMat = std("#9a6232", 0.8), logEnd = std("#d8a464", 0.8);
  { const arch = new THREE.Group(); world.add(arch);
    for (const sd of [-1, 1]) { const p = mesh(new THREE.CylinderGeometry(0.26, 0.3, 7.4, 12), logMat, sd * 4.4, 3.7, -1.6); arch.add(p); arch.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 12), logEnd, sd * 4.4, 7.41, -1.6, false)); }
    const beam = mesh(new THREE.CylinderGeometry(0.24, 0.24, 9.8, 12), logMat, 0, 6.9, -1.6); beam.rotation.z = Math.PI / 2; arch.add(beam);
    for (const sd of [-1, 1]) { const e = mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.04, 12), logEnd, sd * 4.92, 6.9, -1.6, false); e.rotation.z = Math.PI / 2; arch.add(e); }
    const signT = signTex((g, w, h) => { g.fillStyle = "#3a2418"; g.fillRect(0, 0, w, h); g.fillStyle = "#6a4022"; g.fillRect(10, 10, w - 20, h - 20);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.05)"; g.fillRect(10, 10 + i * (h - 20) / 6, w - 20, (h - 20) / 6); }
      g.font = `400 ${h * 0.56}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = h * 0.1; g.strokeStyle = "#1d1430"; g.strokeText("AXE SPIN", w / 2, h * 0.55); g.fillStyle = "#ffb547"; g.fillText("AXE SPIN", w / 2, h * 0.55);
      g.fillStyle = "#ffe36e"; for (const x of [0.07, 0.93]) { g.beginPath(); g.arc(w * x, h / 2, h * 0.08, 0, TAU); g.fill(); } }, 1024, 256);
    const sign = mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshStandardMaterial({ map: signT, roughness: 0.7 }), 0, 6.15, -1.3, false); sign.userData.noInk = true; arch.add(sign);
    arch.add(bx(4.7, 1.25, 0.12, dark, 0, 6.15, -1.38));
    for (const sd of [-1, 1]) arch.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), iron, sd * 1.9, 6.8, -1.32));
    // bunting along the beam, and the string lights below it
    const FC = ["#ffb547", "#ff5d5d", "#7cf2ff", "#7dffb0", "#ffe36e", "#ff8ad8"], bunt = [];
    for (let i = 0; i < 26; i++) { const x = -4.2 + i * 8.4 / 25, y = 6.62 - 0.12 * Math.sin(((i % 13) / 12) * Math.PI); const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([x - 0.13, y, -1.36, x + 0.13, y, -1.36, x, y - 0.32, -1.36], 3));
      const c = new THREE.Color(FC[i % FC.length]), cc = new Float32Array(9); for (let k = 0; k < 9; k += 3) cc.set([c.r, c.g, c.b], k); tri.setAttribute("color", new THREE.BufferAttribute(cc, 3)); tri.computeVertexNormals(); bunt.push(tri); }
    const bm = mesh(mergeGeometries(bunt), std(0xffffff, 0.7, { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false); bm.userData.noInk = true; arch.add(bm); }

  // ---- the log: on an axle in an iron A-frame behind it. spinner.rotation.z = -rot (the game's rot, clockwise on screen)
  const logG = new THREE.Group(); logG.position.copy(LOG); world.add(logG);
  const spinner = new THREE.Group(); logG.add(spinner);
  const mkLog = (boss) => { const g = new THREE.Group(), face = logFace(boss), fm = new THREE.MeshStandardMaterial({ map: face, roughness: 0.8 }), bm = new THREE.MeshStandardMaterial({ map: barkTex(boss), roughness: 0.9 });
    const cyl = mesh(new THREE.CylinderGeometry(LR, LR, LDEPTH, 64, 1, true), bm); cyl.rotation.x = Math.PI / 2; g.add(cyl);
    for (const sd of [-1, 1]) { const f = mesh(new THREE.CircleGeometry(LR, 64), fm, 0, 0, sd * LDEPTH / 2, false); if (sd < 0) f.rotation.y = Math.PI; f.userData.noInk = true; g.add(f); }
    spinner.add(g); return g; };
  const logN = mkLog(false), logB = mkLog(true); logB.visible = false;
  { const hub = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 16), iron, 0, 0, -0.75); hub.rotation.x = Math.PI / 2; logG.add(hub);
    for (const sd of [-1, 1]) { const leg = mesh(new THREE.BoxGeometry(0.16, 3.0, 0.16), iron, sd * 0.62, -1.15, -1.15); leg.rotation.z = sd * 0.42; logG.add(leg); }
    logG.add(bx(1.9, 0.14, 0.3, iron, 0, -2.3, -1.15)); }
  // axes in the log (a pool per skin, positioned by the film), apples on the rim, and the eight chunks of a cleared log
  const stuck = { woodsman: [], royal: [] }, free = { woodsman: [], royal: [] };
  for (const sk of ["woodsman", "royal"]) for (let i = 0; i < 14; i++) { const a = makeAxe(sk); spinner.add(a); stuck[sk].push(a); const b = makeAxe(sk); world.add(b); free[sk].push(b); }
  const apples = []; { const red = std("#e8283c", 0.45), gold = std("#ffcf2e", 0.35, { metalness: 0.2 }), leaf = std("#4caf50", 0.6), stem = std("#5a3a1e", 0.8);
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); const body = mesh(new THREE.SphereGeometry(0.15, 20, 14), red); body.scale.set(1, 0.92, 1); g.add(body); const gb = mesh(new THREE.SphereGeometry(0.15, 20, 14), gold); gb.scale.set(1, 0.92, 1); g.add(gb);
      g.add(mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.08, 6), stem, 0, 0.16, 0)); const lf = mesh(new THREE.SphereGeometry(0.06, 8, 6), leaf, 0.05, 0.17, 0); lf.scale.set(1, 0.35, 0.6); lf.rotation.z = -0.5; g.add(lf);
      g.userData = { red: body, gold: gb }; g.visible = false; spinner.add(g); apples.push(g); } }
  // a chunk: a pie slice of the log (local origin = the log's centre), face texture mapped like the whole log's
  const chunks = []; for (const boss of [false, true]) { const fm = new THREE.MeshStandardMaterial({ map: logFace(boss), roughness: 0.8 });
    for (let i = 0; i < 8; i++) { const g = new THREE.Group(), s = new THREE.Shape(), a0 = i * TAU / 8; s.moveTo(0, 0); for (let k = 0; k <= 10; k++) { const a = a0 + k / 10 * TAU / 8; s.lineTo(Math.cos(a) * LR, Math.sin(a) * LR); } s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: LDEPTH, bevelEnabled: false, curveSegments: 4 }); geo.translate(0, 0, -LDEPTH / 2); const P = geo.attributes.position, U = geo.attributes.uv; for (let k = 0; k < P.count; k++) U.setXY(k, P.getX(k) / (2 * LR) + 0.5, P.getY(k) / (2 * LR) + 0.5);
      g.add(mesh(geo, fm)); g.visible = false; world.add(g); chunks.push({ g, boss, i }); } }

  // ---- the scoreboard (left of the stage): a wooden board, rows of names and scores
  const boardTex = signTex(() => {}, 1024, 768);
  const board = new THREE.Group(); board.position.set(-6.4, 0, 1.2); board.rotation.y = 0.5; world.add(board);
  { for (const sd of [-1, 1]) board.add(mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.2, 10), logMat, sd * 1.85, 2.6, -0.12));
    board.add(rbx(4.0, 3.1, 0.22, 0.05, dark, 0, 3.4, -0.12));
    const f = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 2.775), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false })); f.position.set(0, 3.4, 0.0); f.userData.noInk = true; board.add(f);
    const roof = mesh(new THREE.CylinderGeometry(0.2, 0.2, 4.5, 10), logMat, 0, 5.1, -0.1); roof.rotation.z = Math.PI / 2; board.add(roof); }
  let boardKey = "";
  // rows: [{ name, col, score }], o: { title, hi (row lit), flash, k (0..1 rows shown), sub }
  board.userData.set = (rows, o = {}) => { const key = JSON.stringify([rows, o]); if (key === boardKey) return; boardKey = key; const g = boardTex.userData.g, w = 1024, h = 768;
    g.fillStyle = "#1d2a22"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.03)"; for (let i = 0; i < 30; i++) g.fillRect((i * 97) % w, (i * 53) % h, 160, 3);
    g.fillStyle = o.flash ? "#ffe36e" : "#ffb547"; g.fillRect(0, 0, w, 150); g.font = "400 84px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1d1430"; g.fillText(o.title ?? "AXE SPIN", w / 2, 82);
    if (o.sub) { g.font = "400 50px Bungee, 'Luckiest Guy', sans-serif"; g.fillStyle = "#bfefff"; g.fillText(o.sub, w / 2, h - 60); }
    rows.forEach((r, i) => { const y = 260 + i * 190, show = clamp((o.k ?? 1) * rows.length - i); if (show <= 0) return; g.globalAlpha = show;
      if (i === o.hi) { g.fillStyle = "rgba(255,227,110,.28)"; g.fillRect(24, y - 80, w - 48, 160); }
      g.fillStyle = r.col; g.fillRect(40, y - 64, 26, 128);
      g.fillStyle = "#ffffff"; g.font = "400 100px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "left"; g.fillText(r.name, 100, y + 6);
      g.textAlign = "right"; g.font = "700 130px 'Chakra Petch', monospace"; g.fillStyle = i === o.hi ? "#ffe36e" : "#7cf2ff"; g.fillText(r.score ?? "", w - 50, y + 6); g.globalAlpha = 1; });
    boardTex.needsUpdate = true; };

  // ---- striped tents behind the stage and round the sides
  { const tent = (x, z, r, h, c1, c2, rot = 0) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.rotation.y = rot; world.add(t);
      const st = signTex((g, w, hh) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(i * w / 16, 0, w / 16 + 1, hh); } }, 512, 64);
      st.wrapS = THREE.RepeatWrapping; const m = new THREE.MeshStandardMaterial({ map: st, roughness: 0.8 });
      t.add(mesh(new THREE.CylinderGeometry(r, r, h, 32, 1, true), m, 0, h / 2, 0)); t.add(mesh(new THREE.ConeGeometry(r * 1.12, h * 0.8, 32), m, 0, h + h * 0.4, 0));
      t.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6), std("#e8e8ee"), 0, h * 1.8 + 0.4, 0)); const fl = mesh(new THREE.PlaneGeometry(0.7, 0.42), std(c1, 0.6, { side: THREE.DoubleSide }), 0.35, h * 1.8 + 0.7, 0, false); fl.userData.noInk = true; t.add(fl);
      t.add(mesh(new THREE.PlaneGeometry(r * 0.7, h * 0.85), std("#2a1a20", 0.9), 0, h * 0.42, r + 0.01, false)); return t; };
    tent(-11, -8, 2.6, 2.8, "#ff5d5d", "#ffffff"); tent(10.5, -9, 3.0, 3.0, "#3a8ae8", "#ffe36e", -0.3); tent(-4, -12.5, 2.2, 2.4, "#7a2bd6", "#ffffff", 0.2); tent(5, -14, 2.0, 2.2, "#2fae5a", "#ffffff");
    tent(-14.5, 3, 2.4, 2.6, "#ffb547", "#ffffff", 1.2); tent(14.5, 2, 2.5, 2.7, "#ff5d5d", "#ffe36e", -1.2); }

  // ---- bunting lines on poles around the ring
  { const FC = ["#ffb547", "#ff5d5d", "#7cf2ff", "#7dffb0", "#ffe36e", "#ff8ad8"], pole = std("#e8e2d6", 0.7), tris = [];
    const P = [[-6.5, 9], [-8.2, 4.4], [-7.6, -0.2], [6.5, 9], [8.2, 4.4], [7.6, -0.2]];
    for (const [x, z] of P) world.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), pole, x, 2.1, z));
    const run = (a, b) => { const n = 12; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, y = 4.0 - Math.sin(u * Math.PI) * 0.6, dx = (b[0] - a[0]) / n * 0.35, dz = (b[1] - a[1]) / n * 0.35;
        const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([x - dx, y, z - dz, x + dx, y, z + dz, x, y - 0.4, z], 3)); const c = new THREE.Color(FC[(i + Math.round(a[0])) % FC.length]), cc = new Float32Array(9); for (let k = 0; k < 9; k += 3) cc.set([c.r, c.g, c.b], k); tri.setAttribute("color", new THREE.BufferAttribute(cc, 3)); tri.computeVertexNormals(); tris.push(tri); } };
    run(P[0], P[1]); run(P[1], P[2]); run(P[3], P[4]); run(P[4], P[5]); run(P[2], [-4.4, -1.6]); run(P[5], [4.4, -1.6]);
    const bm = mesh(mergeGeometries(tris), std(0xffffff, 0.7, { vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, false); bm.userData.noInk = true; world.add(bm); }

  // ---- hay bales, log piles, a chopping block, barrels round the ring
  { const hay = std("#e8c05a", 0.9), band = std("#b8862a", 0.9), r = rng(21);
    const bale = (x, z, rot) => { const b = rbx(1.2, 0.55, 0.7, 0.08, hay, x, 0.28, z); b.rotation.y = rot; world.add(b); for (const o of [-0.3, 0.3]) { const s = bx(0.05, 0.57, 0.72, band, 0, 0, 0); s.position.set(o, 0, 0); b.add(s); } };
    [[-5.6, 6.6, 0.4], [-6.3, 7.6, 0.2], [5.6, 6.6, -0.4], [6.3, 7.6, -0.2], [-7.2, 2.4, 1.2], [7.2, 2.4, -1.2], [-4.6, 2.2, 0.1], [4.6, 2.2, -0.1]].forEach(([x, z, a]) => bale(x, z, a));
    const pile = (x, z, rot) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g); const rows = [4, 3, 2]; rows.forEach((n, ri) => { for (let i = 0; i < n; i++) { const l = mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.8, 12), logMat, (i - (n - 1) / 2) * 0.41, 0.2 + ri * 0.36, 0); l.rotation.x = Math.PI / 2; g.add(l); for (const sd of [-1, 1]) { const e = mesh(new THREE.CircleGeometry(0.2, 12), logEnd, (i - (n - 1) / 2) * 0.41, 0.2 + ri * 0.36, sd * 0.901, false); e.rotation.y = sd > 0 ? 0 : Math.PI; e.userData.noInk = true; g.add(e); } } }); };
    pile(-5.2, -2.2, 0.2); pile(5.6, -2.6, -0.3);
    const barrel = std("#8a5430", 0.7); for (const [x, z] of [[-6.6, 0.6], [6.8, 0.4], [7.6, 5.8]]) { world.add(mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 16), barrel, x, 0.5, z)); for (const y of [0.18, 0.82]) world.add(mesh(new THREE.TorusGeometry(0.43, 0.03, 6, 20), iron, x, y, z).rotateX(Math.PI / 2)); } }

  // ---- the forest: round trees and pines in a ring, hills beyond
  { const r = rng(33), canopy = [], canopy2 = [], trunks = [], pines = [];
    for (let i = 0; i < 150; i++) { const a = r() * TAU, d = 18 + r() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d - 4; if (z > 8 && Math.abs(x) < 14) continue;
      const s = 0.8 + r() * 0.8;
      if (r() < 0.55) { for (let k = 0; k < 3; k++) { const c = new THREE.ConeGeometry((2.0 - k * 0.5) * s, 2.2 * s, 9); c.translate(x, (1.6 + k * 1.3) * s, z); pines.push(c); } const t = new THREE.CylinderGeometry(0.2 * s, 0.28 * s, 1.4 * s, 7); t.translate(x, 0.7 * s, z); trunks.push(t); }
      else { const R = 1.8 * s, H = 1.6 * s, t = new THREE.CylinderGeometry(0.2 * s, 0.3 * s, H, 7); t.translate(x, H / 2, z); trunks.push(t); const c = new THREE.IcosahedronGeometry(R, 1); c.scale(1, 0.9, 1); c.translate(x, H + R * 0.62, z); canopy.push(c); const c2 = new THREE.IcosahedronGeometry(R * 0.62, 1); c2.translate(x - R * 0.28, H + R * 1.28, z - R * 0.22); canopy2.push(c2); } }
    const put = (arr, mat) => arr.length && world.add(mesh(mergeGeometries(arr), mat));
    put(trunks, std("#7a4a2a", 0.9)); put(canopy, std("#2b8a3e", 0.85)); put(canopy2, std("#45ad4c", 0.85)); put(pines, std("#21703a", 0.85));
    const hm = std("#5ab04a", 1), hm2 = std("#4a9e48", 1);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU + r() * 0.2, R = 120 + r() * 50, w = 50 + r() * 50, h = 14 + r() * 20; const hill = mesh(new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), i % 2 ? hm : hm2, Math.cos(a) * R, -1, Math.sin(a) * R, false); hill.scale.set(w, h, w * 0.7); hill.userData.noInk = true; world.add(hill); } }

  // ---- particles: wood chips / apple bits / sparkles (filled every frame by the film)
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const sq = (() => { const c = canvas(32, 32), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(4, 4, 24, 24); return ctex(c); })();
  const pool = (n, mat) => { const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; p.userData.noInk = true; p.renderOrder = 5; scene.add(p);
    let k = 0; return { p, clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; };
  const chips = pool(3000, new THREE.PointsMaterial({ size: 0.07, map: sq, vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: true, sizeAttenuation: true }));
  const glints = pool(2000, new THREE.PointsMaterial({ size: 0.09, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));

  function focus(p, rad = 14) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 1, 2));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 }, post: {}, sunDir };
  return { ...set, set, sun, focus, world, logG, spinner, logN, logB, stuck, free, apples, chunks, board, chips, glints };
}
