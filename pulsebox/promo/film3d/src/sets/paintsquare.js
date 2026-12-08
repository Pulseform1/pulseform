// THE TOWN SQUARE: the world of "Paint War". A village square at golden hour, built to be cel-shaded (celshade.js):
// 24 x 24 m of grey stone tiles (48 x 48, 0.5 m each) that the paint really covers, tile by tile (paintFloor(st) takes
// the floor state from paint-war/sim.js). A fountain in the north-west quarter, three market stalls down the east side
// (the middle one can be smashed: stallBreak), a clock tower over the north side whose face counts the match down,
// pastel houses all round with streets between them, bunting, lamps, a podium for the mayor, hills and a painted sky.
// Also the moving parts: four paint rollers (roller(team)), paint blobs (blobs), pickups (pickup), cabbages.
// Ground is y = 0.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintedSky } from "./celshade.js";
import { canvas, ctex, V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
let ramp = null;
const toonRamp = () => { if (ramp) return ramp; const d = new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]); ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; return ramp; };
const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: toonRamp(), ...o });
const shadeHex = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return "#" + c.getHexString(); };

export const TEAM = ["#a9a49a", "#ee3b3b", "#2f7fe8", "#ffc81e", "#3ccf4e"];

// ---- the paint floor: a canvas, 32 px per tile; only changed tiles are redrawn
function floorCanvas(N, TS) {
  const PX = 32, S = N * PX, c = canvas(S, S), g = c.getContext("2d"), r = rng(17);
  const jit = Array.from({ length: N * N }, () => [r(), r(), r(), r()]);
  const tile = (q, team) => { const i = q % N, j = Math.floor(q / N), x = i * PX, y = j * PX, J = jit[q];
    if (!team) { const v = Math.round(196 + J[0] * 20); g.fillStyle = `rgb(${v + 8},${v + 4},${v - 6})`; g.fillRect(x, y, PX, PX);
      g.fillStyle = "rgba(255,250,235,0.22)"; g.fillRect(x + 2, y + 2, PX - 4, 3); g.fillStyle = "rgba(60,50,40,0.16)"; g.fillRect(x + 2, y + PX - 5, PX - 4, 3);
      if (J[1] > 0.8) { g.strokeStyle = "rgba(90,84,74,0.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 6 + J[2] * 10, y + 8); g.lineTo(x + 14 + J[3] * 8, y + 20); g.stroke(); }
    } else { const base = new THREE.Color(TEAM[team]).multiplyScalar(0.94 + J[0] * 0.1); g.fillStyle = "#" + base.getHexString(); g.fillRect(x, y, PX, PX);
      // wet gloss: a soft highlight in one corner, a darker pool in the other
      g.fillStyle = "rgba(255,255,255,0.28)"; g.beginPath(); g.ellipse(x + 10 + J[1] * 6, y + 9 + J[2] * 4, 6, 3, -0.4, 0, TAU); g.fill();
      g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(x + 2, y + PX - 6, PX - 4, 4); }
    // the grout between tiles (darker on paint, so the tiles still read)
    g.fillStyle = team ? shadeHex(TEAM[team], 0.62) : "#7a746a"; g.fillRect(x, y, PX, 2); g.fillRect(x, y, 2, PX); };
  for (let q = 0; q < N * N; q++) tile(q, 0);
  const t = ctex(c); t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex: t, tile, size: S };
}

// the clock tower's face: the match clock, a big number in a ring
function clockFace() {
  const S = 512, c = canvas(S, S), g = c.getContext("2d"), t = ctex(c); let last = null;
  const show = (sec, hot = 0) => { const key = sec + "|" + hot; if (key === last) return; last = key; g.clearRect(0, 0, S, S);
    g.fillStyle = "#3a2a22"; g.beginPath(); g.arc(S / 2, S / 2, S * 0.49, 0, TAU); g.fill();
    g.fillStyle = hot ? "#ffe0d0" : "#fff4d8"; g.beginPath(); g.arc(S / 2, S / 2, S * 0.43, 0, TAU); g.fill();
    g.strokeStyle = "#3a2a22"; g.lineWidth = 10; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(S / 2 + Math.cos(a) * S * 0.36, S / 2 + Math.sin(a) * S * 0.36); g.lineTo(S / 2 + Math.cos(a) * S * 0.41, S / 2 + Math.sin(a) * S * 0.41); g.stroke(); }
    g.font = `400 ${sec >= 10 ? 220 : 260}px 'Luckiest Guy', Nunito`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = hot ? "#e8282a" : "#2a2420"; g.fillText(String(sec), S / 2, S / 2 + 16);
    t.needsUpdate = true; };
  show(75); return { tex: t, show };
}

// a striped awning
function stripeTex(a, b) { const c = canvas(256, 64), g = c.getContext("2d"); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * 32, 0, 32, 64); } const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t; }

export async function createPaintSquare(renderer, { N = 48, TS = 0.5, stalls = [], fountain = { x: -5.5, z: -3.5, r: 1.9 } } = {}) {
  const HALF = N * TS / 2;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 6000);
  const sun = new THREE.DirectionalLight(0xffdcb0, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 500; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a3a, 0.2), amb = new THREE.AmbientLight(0xfff4e8, 0.62); scene.add(hemi, amb);
  scene.fog = new THREE.FogExp2(0xf0d8bc, 0.0042);
  const world = new THREE.Group(); scene.add(world);
  const white = std(0xf4f0e6, 0.7), woodD = std(0x8a5634, 0.8), wood = std(0xc8945a, 0.8), stone = std(0xb8b0a2, 0.9), stoneD = std(0x8e877a, 0.9);

  // ---- the paint floor (crisp: a toon material of its own, no outline)
  const fl = floorCanvas(N, TS);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(N * TS, N * TS), toon({ map: fl.tex }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.002; floor.receiveShadow = true; floor.userData.noInk = true; world.add(floor);
  let shown = null;
  // draw the floor state: tiles that differ from what's on the canvas (any time, any direction)
  const painted = new Int8Array(N * N);
  function paintFloor(g) { let n = 0; for (let q = 0; q < N * N; q++) if (painted[q] !== g[q]) { painted[q] = g[q]; fl.tile(q, g[q]); n++; } if (n) fl.tex.needsUpdate = true; shown = g; return n; }
  // a kerb round the square and cobbles beyond it, out to the houses
  const kerb = []; for (const s of [-1, 1]) { kerb.push(bx(N * TS + 0.6, 0.12, 0.3, stoneD, 0, 0.06, s * (HALF + 0.15))); kerb.push(bx(0.3, 0.12, N * TS + 0.6, stoneD, s * (HALF + 0.15), 0.06, 0)); }
  kerb.forEach((m) => world.add(m));
  const cobC = canvas(256, 256), cg = cobC.getContext("2d"), cr = rng(3); cg.fillStyle = "#8a8174"; cg.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) { const v = 150 + Math.round(cr() * 30); cg.fillStyle = `rgb(${v},${v - 6},${v - 16})`; cg.beginPath(); cg.ellipse(x + 16 + ((y / 32) % 2) * 8, y + 16, 13, 12, 0, 0, TAU); cg.fill(); }
  const cobT = ctex(cobC); cobT.wrapS = cobT.wrapT = THREE.RepeatWrapping; cobT.repeat.set(30, 30);
  const cob = mesh(new THREE.PlaneGeometry(120, 120), toon({ map: cobT }), 0, -0.001, 0, false); cob.rotation.x = -Math.PI / 2; cob.userData.noInk = true; world.add(cob);
  const grass = mesh(new THREE.PlaneGeometry(1200, 1200), std(0x8ac05a, 0.95), 0, -0.02, 0, false); grass.rotation.x = -Math.PI / 2; grass.userData.noInk = true; world.add(grass);

  // ---- the fountain: a round stone basin, water, a column with a bowl, and jets
  const F = new THREE.Group(); F.position.set(fountain.x, 0, fountain.z); world.add(F);
  { const rim = new THREE.LatheGeometry([[fountain.r - 0.25, 0], [fountain.r, 0], [fountain.r + 0.05, 0.55], [fountain.r - 0.05, 0.62], [fountain.r - 0.28, 0.6], [fountain.r - 0.28, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 36);
    F.add(mesh(rim, stone)); const water = mesh(new THREE.CircleGeometry(fountain.r - 0.26, 36), new THREE.MeshBasicMaterial({ color: 0x6ac8e8, fog: true }), 0, 0.42, 0, false); water.rotation.x = -Math.PI / 2; water.userData.noInk = true; F.add(water);
    F.add(mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.6, 12), stone, 0, 0.8, 0)); const bowl = new THREE.LatheGeometry([[0, 0], [0.75, 0.18], [0.82, 0.32], [0.7, 0.3], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
    F.add(mesh(bowl, stone, 0, 1.55, 0)); F.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), stone, 0, 2.0, 0)); }
  const jetM = new THREE.MeshBasicMaterial({ color: 0xcff0ff, transparent: true, opacity: 0.75, fog: true, depthWrite: false });
  const jets = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, curve = new THREE.QuadraticBezierCurve3(V(0, 2.1, 0), V(Math.cos(a) * 0.5, 2.6, Math.sin(a) * 0.5), V(Math.cos(a) * 1.05, 0.45, Math.sin(a) * 1.05));
    const m = mesh(new THREE.TubeGeometry(curve, 16, 0.035, 5), jetM, 0, 0, 0, false); m.userData.noInk = true; F.add(m); jets.push(m); }

  // ---- market stalls down the east side: posts, a counter, a striped awning, crates of cabbages
  const cabbageM = std(0x7ac84a, 0.85), cabbageGeo = new THREE.IcosahedronGeometry(0.17, 1);
  const awnings = [["#e8443a", "#f4f0e6"], ["#3a7ac8", "#f4f0e6"], ["#ffc81e", "#f4f0e6"]];
  const stallG = stalls.map((s, k) => { const g = new THREE.Group(); g.position.set(s.x, 0, s.z); world.add(g); const parts = [];
    const add = (m) => { g.add(m); parts.push({ m, p0: m.position.clone(), r0: m.rotation.clone() }); return m; };
    add(bx(s.w, 0.9, s.d, wood, 0, 0.45, 0)); add(bx(s.w + 0.1, 0.08, s.d + 0.1, woodD, 0, 0.94, 0));
    for (const [px, pz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) add(bx(0.1, 2.3, 0.1, woodD, px * (s.w / 2), 1.15, pz * (s.d / 2)));
    const aw = mesh(new THREE.BoxGeometry(s.w + 0.6, 0.06, s.d + 0.4), toon({ map: stripeTex(...awnings[k % 3]) }), 0, 2.35, 0); aw.rotation.z = -0.22; add(aw);
    for (let q = 0; q < 9; q++) add(mesh(cabbageGeo, cabbageM, (q % 3 - 1) * 0.3, 1.12, (Math.floor(q / 3) - 1) * 0.55 + (q % 2) * 0.1));
    return { g, parts, s }; });
  // smash a stall: every part flies off from where Granny went through (k = seconds since the crash, dir = her heading)
  function stallBreak(i, k, dir = V(0, 0, 1)) { const st = stallG[i]; if (!st) return; const r = rng(40 + i);
    st.parts.forEach(({ m, p0, r0 }) => { const a = r() * TAU, sp = 2 + r() * 5, up = 3 + r() * 5, vx = Math.cos(a) * sp * 0.6 + dir.x * 4, vz = Math.sin(a) * sp * 0.6 + dir.z * 4;
      if (k <= 0) { m.position.copy(p0); m.rotation.copy(r0); m.visible = true; return; }
      const y = p0.y + up * k - 4.9 * k * k; m.visible = y > -0.3;
      m.position.set(p0.x + vx * k, Math.max(0.05, y), p0.z + vz * k); m.rotation.set(r0.x + k * (r() * 9 - 4), r0.y + k * (r() * 9 - 4), r0.z + k * (r() * 9 - 4)); }); }

  // ---- the clock tower over the north side
  const clock = clockFace();
  const TW = new THREE.Group(); TW.position.set(0, 0, -HALF - 3.6); world.add(TW);
  TW.add(bx(4.2, 14, 4.2, std(0xe8c8a0, 0.9), 0, 7, 0)); TW.add(bx(4.6, 0.4, 4.6, white, 0, 14.2, 0)); TW.add(bx(3.6, 2.6, 3.6, std(0xe8c8a0, 0.9), 0, 15.7, 0));
  { const roof = mesh(new THREE.ConeGeometry(3.3, 4.2, 4), std(0x3a6ab8, 0.8), 0, 19.1, 0); roof.rotation.y = Math.PI / 4; TW.add(roof); TW.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), std(0xe8c35a, 0.4), 0, 21.9, 0)); }
  const faceM = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), toon({ map: clock.tex, transparent: false })); faceM.position.set(0, 11.2, 2.12); faceM.userData.noInk = true; TW.add(faceM);
  TW.add(bx(1.6, 2.6, 0.12, std(0x6a4a3a), 0, 1.3, 2.11)); for (const y of [4.5, 7.5]) TW.add(bx(0.9, 1.4, 0.12, std(0x2a3a5a, 0.4), 0, y, 2.11));
  // a bell in the arches
  const bell = mesh(new THREE.LatheGeometry([[0, 0.9], [0.25, 0.85], [0.35, 0.4], [0.6, 0], [0.55, -0.05], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 18), std(0xe8b03a, 0.35, { metalness: 0.3 }), 0, 15.2, 0); TW.add(bell);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) TW.add(bx(0.5, 2.6, 0.5, white, sx * 1.55, 15.7, sz * 1.55));

  // ---- houses round the square, with streets between them
  const roofC = [0xd8483a, 0x3a6ab8, 0x2f8a7a, 0xe08a3a, 0x8a4a8a, 0xd8483a], wallC = [0xf4e8d0, 0xf8d0a8, 0xcfe6f0, 0xf8e8a0, 0xf4d8e0, 0xe8f0d8, 0xf4f0e6, 0xd8e8f8];
  const house = (x, z, w, h, d, i, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    g.add(bx(w, h, d, std(wallC[i % 8], 0.9), 0, h / 2, 0)); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, h * 0.5)]);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.6, bevelEnabled: false }); rg.translate(0, h, -d / 2 - 0.3); g.add(mesh(rg, std(roofC[i % 6], 0.8)));
    const win = std(0x2a3a5a, 0.4); const nw = Math.max(1, Math.round(w / 2.4));
    for (let f = 0; f < Math.floor(h / 3); f++) for (let k = 0; k < nw; k++) { const wx = -w / 2 + (k + 0.5) * w / nw; if (f === 0 && k === Math.floor(nw / 2)) { g.add(bx(1.0, 2.0, 0.1, std(0x6a4a3a), wx, 1.0, d / 2 + 0.03)); continue; }
      g.add(bx(0.8, 1.0, 0.1, win, wx, 1.6 + f * 3, d / 2 + 0.03)); g.add(bx(1.0, 0.12, 0.18, white, wx, 1.05 + f * 3, d / 2 + 0.06)); }
    if (i % 3 === 0) g.add(bx(0.5, 1.4, 0.5, std(0x9a5a4a), w * 0.25, h + 0.9, -0.3)); return g; };
  const ring = [];
  // north (either side of the tower), south, west, east, leaving street gaps at the corners and mid-sides
  [[-14, 6.5], [-7.6, 5.5], [7.6, 5.5], [14, 6.5]].forEach(([x, w], i) => ring.push(house(x, -HALF - 6, w, 7 + (i % 2) * 2.5, 6, i)));
  [[-13.5, 7], [-6.8, 5.5], [6.8, 5.5], [13.5, 7]].forEach(([x, w], i) => ring.push(house(x, HALF + 7, w, 6.5 + (i % 2) * 2, 6, i + 2, Math.PI)));
  [[-13.5, 7], [-5.8, 6.5], [5.8, 6.5], [13.5, 7]].forEach(([z, w], i) => ring.push(house(-HALF - 6.5, z, w, 6 + (i % 2) * 2.5, 6, i + 4, Math.PI / 2)));
  [[-13.5, 7], [-5.8, 6.5], [5.8, 6.5], [13.5, 7]].forEach(([z, w], i) => ring.push(house(HALF + 6.5, z, w, 7 + ((i + 1) % 2) * 2, 6, i + 1, -Math.PI / 2)));
  // far houses and trees on the slopes behind
  { const r = rng(11); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 40 + r() * 40; house(Math.cos(a) * d, Math.sin(a) * d, 6, 5 + r() * 3, 5, i, -a + Math.PI / 2); }
    const leafC = [0x5aa04a, 0x4a9040, 0x6ab050]; for (let i = 0; i < 40; i++) { const a = r() * TAU, d = 30 + r() * 60, s = 1.4 + r() * 1.4, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
      g.add(mesh(new THREE.CylinderGeometry(0.18 * s, 0.24 * s, 2 * s, 7), woodD, 0, s, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.5 * s, 1), std(leafC[i % 3], 0.9), 0, 2.6 * s, 0)); world.add(g); } }
  const hillM = std(0x7ab450, 0.95), hillD = std(0x5a9448, 0.95), mtn = std(0x8ab0d0, 0.95);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, m = mesh(new THREE.SphereGeometry(1, 20, 12), i % 2 ? hillM : hillD, Math.cos(a) * 200, -8, Math.sin(a) * 200, false); m.scale.set(70, 30 + (i % 4) * 10, 50); m.rotation.y = -a; m.userData.noInk = true; world.add(m); }
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3, m = mesh(new THREE.ConeGeometry(1, 1, 7), mtn, Math.cos(a) * 520, -2, Math.sin(a) * 520, false); m.scale.set(140, 170 + (i % 3) * 50, 140); m.userData.noInk = true; world.add(m); }

  // ---- bunting across the square, lamps at the corners, the mayor's podium on the south side
  const FLAG = ["#e8443a", "#ffd23f", "#3aa0e0", "#f4f0e6", "#4ac07a", "#ff8a3a"], rope = std(0xe8d8a8, 0.9);
  const flagGeo = [], poles = [[-HALF - 0.6, -HALF - 0.6], [HALF + 0.6, -HALF - 0.6], [HALF + 0.6, HALF + 0.6], [-HALF - 0.6, HALF + 0.6]];
  for (const [x, z] of poles) { world.add(mesh(new THREE.CylinderGeometry(0.1, 0.13, 6.4, 8), std(0x3a3a40, 0.5), x, 3.2, z)); world.add(mesh(new THREE.SphereGeometry(0.32, 12, 10), std(0xfff0b0, 0.3, { emissive: 0xffd070, emissiveIntensity: 0.4 }), x, 6.5, z)); }
  for (const [a, b] of [[0, 2], [1, 3], [0, 1], [1, 2], [2, 3], [3, 0]]) { const A = V(poles[a][0], 6.0, poles[a][1]), B = V(poles[b][0], 6.0, poles[b][1]), M = A.clone().add(B).multiplyScalar(0.5).add(V(0, -1.4, 0)), cv = new THREE.QuadraticBezierCurve3(A, M, B);
    world.add(mesh(new THREE.TubeGeometry(cv, 28, 0.025, 4), rope, 0, 0, 0, false));
    const n = Math.round(A.distanceTo(B) / 0.8); for (let k = 1; k < n; k++) { const p = cv.getPoint(k / n), tg = cv.getTangent(k / n), w = tg.clone().multiplyScalar(0.25), g = new THREE.BufferGeometry(); const q = [p.clone().sub(w), p.clone().add(w), p.clone().add(V(0, -0.55, 0))];
      g.setAttribute("position", new THREE.Float32BufferAttribute(q.flatMap((v) => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); const c = new THREE.Color(FLAG[(k + a) % FLAG.length]), cc = new Float32Array(9); for (let i = 0; i < 3; i++) { cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); flagGeo.push(g); } }
  const flags = new THREE.Mesh(mergeGeometries(flagGeo), std(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide })); flags.castShadow = true; flags.userData.noInk = true; world.add(flags);
  const podium = new THREE.Group(); podium.position.set(0, 0, HALF + 1.6); world.add(podium);
  podium.add(bx(2.4, 0.7, 1.6, wood, 0, 0.35, 0)); podium.add(bx(2.5, 0.08, 1.7, woodD, 0, 0.72, 0)); { const sk = mesh(new THREE.BoxGeometry(2.42, 0.4, 0.04), toon({ map: stripeTex("#e8443a", "#f4f0e6") }), 0, 0.5, 0.81); podium.add(sk); }
  // rope barriers round the square for the crowd
  for (const s of [-1, 1]) for (let k = -5; k <= 5; k++) { world.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6), std(0xc8a050, 0.4), k * 2.3, 0.45, s * (HALF + 0.7))); world.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6), std(0xc8a050, 0.4), s * (HALF + 0.7), 0.45, k * 2.3)); }

  // ---- the rollers: a big drum in the team colour at the front, a yoke, a deck the rider stands on, a paint tank
  const rollers = {};
  function roller(team, s = 1) {
    if (rollers[team + "|" + s]) return rollers[team + "|" + s];
    const col = TEAM[team], g = new THREE.Group(); world.add(g); g.scale.setScalar(s);
    const drumM = std(col, 0.55), frameM = std(0x3a3a44, 0.5), deckM = std(0xd8d4c8, 0.7);
    const drum = new THREE.Group(); drum.position.set(0, 0.48, 0.55); g.add(drum);
    const dm = mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.9, 24), drumM); dm.rotation.z = Math.PI / 2; drum.add(dm);
    for (const x of [-0.6, 0, 0.6]) { const b = mesh(new THREE.TorusGeometry(0.49, 0.035, 6, 24), std(shadeHex(col, 0.7), 0.5), x, 0, 0); b.rotation.y = Math.PI / 2; drum.add(b); }
    const caps = []; for (const sx of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), frameM, sx * 0.98, 0, 0); c.rotation.z = Math.PI / 2; drum.add(c); caps.push(c); }
    const yoke = new THREE.Group(); g.add(yoke); for (const sx of [-1, 1]) yoke.add(bx(0.08, 0.08, 1.0, frameM, sx * 1.02, 0.55, 0.05));
    yoke.add(bx(2.12, 0.1, 0.1, frameM, 0, 0.55, -0.45));
    g.add(bx(1.2, 0.14, 1.0, deckM, 0, 0.22, -0.95)); for (const sx of [-0.45, 0.45]) { const w = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 14), frameM, sx, 0.17, -1.25); w.rotation.z = Math.PI / 2; g.add(w); }
    g.add(bx(0.08, 0.7, 0.08, frameM, 0, 0.62, -0.5)); g.add(bx(0.8, 0.07, 0.07, frameM, 0, 0.95, -0.5)); for (const sx of [-1, 1]) g.add(bx(0.14, 0.09, 0.09, std(0x2a2a2a, 0.6), sx * 0.42, 0.95, -0.5));
    const tank = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 14), std(col, 0.5), 0, 0.62, -1.3); g.add(tank); g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), frameM, 0, 0.97, -1.3));
    // paint dripping off the drum
    const drips = []; for (let k = 0; k < 5; k++) { const d = mesh(new THREE.SphereGeometry(0.06, 8, 6), drumM, -0.8 + k * 0.4, 0.15, 0.95, false); d.scale.y = 1.6; d.userData.noInk = true; g.add(d); drips.push(d); }
    const R = { g, drum, dm, drips, team, s, deck: V(0, 0.29, -0.95) };
    // place it: x, z (the drum is over the point), heading (radians, 0 = +z), roll angle, width scale (the giant brush)
    R.at = (x, z, h, roll = 0, wide = 1, t = 0) => { g.visible = true; g.position.set(x, 0, z); g.rotation.set(0, h ?? g.rotation.y, 0); drum.rotation.x = roll; drum.scale.set(wide, 1, 1); yoke.scale.set(wide, 1, 1);
      drips.forEach((d, k) => { const u = ((t * 1.7 + k * 0.37) % 1); d.position.set((-0.8 + k * 0.4) * wide, 0.42 - u * 0.4, 0.95 + u * 0.08); d.visible = u < 0.9; }); return R; };
    // where the rider's feet go, in world space
    R.feet = () => g.localToWorld(R.deck.clone());
    g.visible = false; rollers[team + "|" + s] = R; return R;
  }

  // ---- paint blobs: one instanced mesh of lumpy balls; shots add them each frame (begin / add / end)
  const MAXB = 1400, blobGeo = new THREE.IcosahedronGeometry(1, 1);
  const blobM = std(0xffffff, 0.5); const blobsI = new THREE.InstancedMesh(blobGeo, blobM, MAXB); blobsI.instanceMatrix.setUsage(THREE.DynamicDrawUsage); blobsI.count = 0; blobsI.castShadow = true; blobsI.frustumCulled = false; world.add(blobsI);
  blobsI.setColorAt(0, new THREE.Color(1, 1, 1));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), BL = []; let nb = 0;
  // blobs are kept until the frame is done, then written out, skipping any that would sit right on the lens
  const blobs = { begin: () => { nb = 0; }, add: (x, y, z, s, col, stretch = 1, rx = 0, ry = 0) => { if (nb >= MAXB || s <= 0.003) return; (BL[nb] ||= []).splice(0, 8, x, y, z, s, col, stretch, rx, ry); nb++; },
    end: () => { const cp = camera.position; let n = 0;
      for (let i = 0; i < nb; i++) { const [x, y, z, s, col, st, rx, ry] = BL[i]; if (Math.hypot(x - cp.x, y - cp.y, z - cp.z) < 0.5 + s * 4) continue;
        _e.set(rx, ry, 0); _q.setFromEuler(_e); _m.compose(V(x, y, z), _q, V(s, s * st, s)); blobsI.setMatrixAt(n, _m); blobsI.setColorAt(n, _c.set(col)); n++; }
      blobsI.count = n; blobsI.instanceMatrix.needsUpdate = true; if (blobsI.instanceColor) blobsI.instanceColor.needsUpdate = true; } };
  // cabbages (and leaves) flying, the same way
  const cabI = new THREE.InstancedMesh(cabbageGeo, cabbageM, 60); cabI.count = 0; cabI.castShadow = true; cabI.frustumCulled = false; world.add(cabI); let nc = 0;
  const cabbages = { begin: () => { nc = 0; }, add: (x, y, z, rot = 0, s = 1) => { if (nc >= 60) return; _e.set(rot, rot * 0.7, 0); _q.setFromEuler(_e); _m.compose(V(x, y, z), _q, V(s, s, s)); cabI.setMatrixAt(nc++, _m); }, end: () => { cabI.count = nc; cabI.instanceMatrix.needsUpdate = true; } };

  // ---- pickups: a paint bomb (round, fuse, a white splat mark), a zoom bolt, a giant brush; each floats over a glow ring
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, fog: true, blending: THREE.AdditiveBlending });
  const mkPick = (kind) => { const g = new THREE.Group(); world.add(g); const body = new THREE.Group(); g.add(body);
    if (kind === "bomb") { body.add(mesh(new THREE.SphereGeometry(0.36, 20, 14), std(0xff4d6d, 0.45), 0, 0, 0)); body.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 12), std(0x3a3a44, 0.5), 0, 0.38, 0));
      const fuse = mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 12, Math.PI), std(0x8a6a3a), 0.12, 0.45, 0); fuse.rotation.z = Math.PI / 2; body.add(fuse);
      const sp = mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff0a0 }), 0.25, 0.6, 0, false); sp.userData.noInk = true; body.add(sp); body.userData.spark = sp; }
    if (kind === "zoom") { const sh = new THREE.Shape([[0.05, 0.42], [-0.22, -0.02], [-0.02, -0.02], [-0.1, -0.42], [0.22, 0.06], [0.02, 0.06], [0.12, 0.42]].map(([x, y]) => new THREE.Vector2(x, y)));
      const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), std(0x5cf28a, 0.4, { emissive: 0x1a7a3a, emissiveIntensity: 0.4 }), 0, 0, -0.05); body.add(m); }
    if (kind === "brush") { const h = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), std(0xa86a3a), 0, 0.25, 0); body.add(h); body.add(bx(0.5, 0.12, 0.16, std(0xc8ccd4, 0.4), 0, -0.08, 0));
      body.add(bx(0.48, 0.26, 0.14, std(0xffd23f, 0.6), 0, -0.27, 0)); body.add(bx(0.46, 0.08, 0.13, std(0x3ccf4e, 0.6), 0, -0.42, 0)); }
    const rg = mesh(new THREE.RingGeometry(0.35, 0.55, 28), ringM.clone(), 0, 0.02, 0, false); rg.rotation.x = -Math.PI / 2; rg.material.color.set(kind === "bomb" ? 0xff4d6d : kind === "zoom" ? 0x5cf28a : 0xffd23f); rg.userData.noInk = true; g.add(rg);
    g.visible = false; return { g, body, ring: rg, kind }; };
  const picks = { bomb: Array.from({ length: 4 }, () => mkPick("bomb")), zoom: [mkPick("zoom")], brush: [mkPick("brush")] }, used = { bomb: 0, zoom: 0, brush: 0 };
  const pickup = (kind, x, z, t, s = 1) => { const p = picks[kind][used[kind]++]; if (!p) return null; p.g.visible = true; p.g.position.set(x, 0, z); p.g.scale.setScalar(s);
    p.body.position.y = 0.75 + Math.sin(t * 3) * 0.12; p.body.rotation.y = t * 2.2; if (p.body.userData.spark) p.body.userData.spark.scale.setScalar(0.7 + Math.abs(Math.sin(t * 25)) * 0.8); p.ring.material.opacity = 0.45 + 0.25 * Math.sin(t * 6); return p; };

  // ---- reset all moving parts (each frame, before a shot places what it needs)
  function reset() { Object.values(rollers).forEach((R) => (R.g.visible = false)); Object.values(picks).flat().forEach((p) => (p.g.visible = false)); used.bomb = used.zoom = used.brush = 0;
    stallG.forEach((_, i) => stallBreak(i, 0)); blobs.begin(); cabbages.begin(); }
  function finish() { blobs.end(); cabbages.end(); }

  // ---- moods
  const sunDir = new THREE.Vector3(); const skies = {};
  const MOODS = { gold: [0.75, 0.62, 0xffdcb0, 1.5, 0xfff4e8, 0.62, 0xf0d8bc], sunset: [0.75, 0.4, 0xffb070, 1.6, 0xffe0d0, 0.6, 0xf0b890] };
  let mood = null;
  function setMood(m, o = {}) {
    mood = m; const [az0, el, sc2, si, ac, ai, fog] = MOODS[m]; const az = az0 + (o.rot ?? 0);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2); scene.background = skies[key] ||= paintedSky(m, { az: Math.atan2(sunDir.z, sunDir.x), el });
    sun.color.set(sc2); sun.intensity = o.sunI ?? si; amb.color.set(ac); amb.intensity = ai; scene.fog.color.set(fog); hemi.intensity = 0.2;
  }
  function focus(p, rad = 14) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 200); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const tick = (t) => { jets.forEach((j, k) => (j.material.opacity = 0.6 + 0.15 * Math.sin(t * 9 + k))); bell.rotation.z = 0; };
  setMood("gold"); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.55, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, tick, HALF, N, TS, paintFloor, roller, blobs, cabbages, pickup, stallBreak, reset, finish, clock, bell, tower: TW, fountain: F, podium,
    tileCenter: (q) => V(-HALF + ((q % N) + 0.5) * TS, 0, -HALF + (Math.floor(q / N) + 0.5) * TS), get mood() { return mood; } };
}
