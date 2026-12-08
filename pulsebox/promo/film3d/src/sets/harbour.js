// SALTWATER PIER: the world of "The Dark Squares". A little harbour at golden hour, built to be cel-shaded (celshade.js):
// low-detail chunky shapes, flat colours, ink outlines, a painted sky. A wooden pier runs out from a shore of pastel
// fishing houses to a wide square pier head hung with bunting, where the summer game is played on one big wooden table:
// a divider screen down the middle, and on each side two 10x10 boards (the player's own fleet with little carved ships,
// and the target board where they peg their shots: white for a miss, red for a hit). The girl's target board can be
// chalked over with a checkerboard. Boats bob on a painted sea; a red-and-white lighthouse stands on the rocks.
// Deck top is y = 0; the sea is at y = -1.4.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintedSky } from "./celshade.js";
import { canvas, ctex, V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2, SEA = -1.4;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
let ramp = null;
const toonRamp = () => { if (ramp) return ramp; const d = new Uint8Array([105, 105, 105, 255, 190, 190, 190, 255, 255, 255, 255, 255]); ramp = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true; return ramp; };
const toon = (o) => new THREE.MeshToonMaterial({ gradientMap: toonRamp(), ...o });

// merge many boxes into one mesh, each with its own colour (vertex colours), so a deck of planks is one drawable
function plankMesh(list, mat) {
  const geos = list.map(([w, h, d, x, y, z, col, ry = 0]) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; });
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; return m;
}

// the sea: a deep teal with lighter painted wave dashes, scrolling slowly (unlit paint, like the sky)
function seaTex() {
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"), r = rng(91); g.fillStyle = "#2f8fae"; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, l = 30 + r() * 90, w = 5 + r() * 6; g.strokeStyle = r() > 0.35 ? "rgba(150,222,236,0.75)" : "rgba(26,102,138,0.7)"; g.lineWidth = w; g.lineCap = "round";
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + l / 2, y + oy - 9, x + ox + l, y + oy); g.stroke(); } }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); return t;
}

// a 10x10 board: blue sea, white grid lines, a wooden frame. The texture is crisp (a toon material of its own)
function gridTex() {
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"); g.fillStyle = "#3b93c4"; g.fillRect(0, 0, N, N);
  const s = N / 10; g.strokeStyle = "#eaf6ff"; g.lineWidth = 7; for (let i = 0; i <= 10; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, N); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(N, i * s); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { g.beginPath(); g.arc(i * s + s / 2, j * s + s / 2, 9, 0, TAU); g.fill(); }   // the peg holes
  return ctex(c);
}
// the chalk checkerboard: the dark squares filled in, with chalky white edges, revealed in drawing order up to `k`
function chalkLayer() {
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"), t = ctex(c), r = rng(5), s = N / 10;
  const order = []; for (let j = 0; j < 10; j++) for (let i = 0; i < 10; i++) if ((i + j) % 2 === 0) order.push([i, j]);
  const jit = order.map(() => [r(), r(), r(), r()]);
  let last = -1;
  const draw = (k, lit = 0) => {
    const key = Math.round(k * 400) + lit * 1000; if (key === last) return; last = key; g.clearRect(0, 0, N, N);
    const n = k * order.length;
    order.forEach(([i, j], q) => { const f = clamp(n - q); if (f <= 0) return; const x = i * s, y = j * s, J = jit[q];
      g.fillStyle = lit ? `rgba(255,206,70,${0.7 + 0.25 * lit})` : "rgba(14,26,58,0.9)"; g.fillRect(x + 6, y + 6, (s - 12) * (q < n - 1 ? 1 : f), s - 12);
      g.strokeStyle = lit ? "rgba(255,250,220,0.5)" : "rgba(250,248,240,0.22)"; g.lineWidth = 3; g.lineCap = "round";   // a few faint chalk strokes inside
      for (let h = 0; h < 3; h++) { const u = (h + 0.5) / 3; if (u > f) break; g.beginPath(); g.moveTo(x + 16, y + s * u - 6 + J[h] * 8); g.lineTo(x + s - 16, y + s * u + 4 - J[(h + 1) % 4] * 8); g.stroke(); }
      if (f >= 1) { g.lineWidth = 5; g.strokeStyle = "rgba(250,248,240,0.95)"; g.strokeRect(x + 8, y + 8, s - 16, s - 16); } });
    t.needsUpdate = true;
  };
  draw(0); return { tex: t, draw, order };
}

// a carved wooden ship n cells long, lying along +x, centred: a pointed hull, a deck, a little cabin and a mast stub
function shipGeo(n, cell) {
  const L = n * cell - cell * 0.22, Wd = cell * 0.56, H = cell * 0.36, sh = new THREE.Shape();
  sh.moveTo(-L / 2, -Wd / 2); sh.lineTo(L / 2 - Wd * 0.7, -Wd / 2); sh.quadraticCurveTo(L / 2, -Wd / 4, L / 2, 0); sh.quadraticCurveTo(L / 2, Wd / 4, L / 2 - Wd * 0.7, Wd / 2); sh.lineTo(-L / 2, Wd / 2); sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: H, bevelEnabled: true, bevelThickness: cell * 0.04, bevelSize: cell * 0.04, bevelSegments: 2 }); hull.rotateX(-Math.PI / 2); hull.translate(0, cell * 0.04, 0);
  const cab = new THREE.BoxGeometry(Math.min(L * 0.32, cell * 1.1), H * 0.7, Wd * 0.62); cab.translate(-L * 0.08, H + H * 0.35 + cell * 0.04, 0);
  const mast = new THREE.CylinderGeometry(cell * 0.05, cell * 0.06, H * 1.3, 8); mast.translate(L * 0.18, H + H * 0.65, 0);
  return { hull, top: mergeGeometries([cab, mast]) };
}

export async function createHarbour(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 6000);
  const sun = new THREE.DirectionalLight(0xffdcb0, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 500; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a3a, 0.2), amb = new THREE.AmbientLight(0xfff4e8, 0.62); scene.add(hemi, amb);
  scene.fog = new THREE.FogExp2(0xf0d8bc, 0.0016);
  const world = new THREE.Group(); scene.add(world);
  const vc = std(0xffffff, 0.85, { vertexColors: true });
  const wood = std(0xd89a5a, 0.8), woodD = std(0x9a6038, 0.8), rope = std(0xe8d8a8, 0.9), white = std(0xf4f0e6, 0.7);

  // ---- the sea
  const seaT = seaTex(), sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshBasicMaterial({ map: seaT, fog: true }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA; sea.userData.noInk = true; world.add(sea);

  // ---- the pier: a walkway from the shore and a wide square pier head (planks across, posts down into the water)
  const PL = [], r = rng(7), plank = (x0, x1, z, w = 0.46) => PL.push([x1 - x0, 0.16, w, (x0 + x1) / 2, -0.08, z, ["#e0a464", "#d49858", "#e8b070", "#cc8e50", "#dca062"][Math.floor(r() * 5)]]);
  for (let z = -5.75; z <= 9.8; z += 0.5) plank(-9, 9, z);
  for (let z = -40; z < -6; z += 0.5) plank(-2.4, 2.4, z);
  // stringers along the edges
  PL.push([18.3, 0.3, 0.3, 0, -0.18, -6.05, "#a8683c"], [18.3, 0.3, 0.3, 0, -0.18, 10.05, "#a8683c"], [0.3, 0.3, 16.4, -9.1, -0.18, 2, "#a8683c"], [0.3, 0.3, 16.4, 9.1, -0.18, 2, "#a8683c"]);
  for (const s of [-1, 1]) PL.push([0.3, 0.3, 34, s * 2.5, -0.18, -23, "#a8683c"]);
  const deck = plankMesh(PL, vc); world.add(deck);
  const posts = [], post = (x, z, top = 0.55) => posts.push([0.34, top - SEA + 0.4, 0.34, x, (top + SEA - 0.4) / 2, z, "#8a5634"]);
  for (let i = 0; i <= 6; i++) { const x = -9 + i * 3; post(x, -6.1); post(x, 10.1); } for (let i = 1; i < 5; i++) { const z = -6 + i * 3.2; post(-9.1, z); post(9.1, z); }
  for (let z = -38; z < -7; z += 4) { post(-2.5, z, 0.4); post(2.5, z, 0.4); }
  world.add(plankMesh(posts, vc));
  // a rope rail on the pier head, sagging between the posts
  const railPts = []; const ring = [[-9, -6.1], [9, -6.1], [9, 10.1], [-9, 10.1]];
  for (let e = 0; e < 4; e++) { const [ax, az] = ring[e], [bx2, bz] = ring[(e + 1) % 4]; const n = Math.round(Math.hypot(bx2 - ax, bz - az) / 3);
    for (let k = 0; k < n; k++) { const a = V(lerp(ax, bx2, k / n), 0.5, lerp(az, bz, k / n)), b = V(lerp(ax, bx2, (k + 1) / n), 0.5, lerp(az, bz, (k + 1) / n)); if (e === 0 && Math.abs(a.x + b.x) < 7) continue;   // open where the walkway joins
      const c = new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -0.22, 0)), b); railPts.push(new THREE.TubeGeometry(c, 10, 0.035, 5)); } }
  world.add(mesh(mergeGeometries(railPts), rope, 0, 0, 0, false));

  // ---- bunting over the pier head: four tall poles and strings of little flags
  const FLAG = ["#e8443a", "#ffd23f", "#3aa0e0", "#f4f0e6", "#4ac07a", "#ff8a3a"];
  const flagGeo = [], fl = [], poles = [[-8.6, -5.6], [8.6, -5.6], [8.6, 9.6], [-8.6, 9.6]];
  for (const [x, z] of poles) world.add(mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.6, 8), woodD, x, 2.8, z));
  const strings = [[0, 1], [1, 2], [2, 3], [3, 0]];
  for (const [a, b] of strings) { const A = V(poles[a][0], 5.4, poles[a][1]), B = V(poles[b][0], 5.4, poles[b][1]), M = A.clone().add(B).multiplyScalar(0.5).add(V(0, -1.1, 0)), cv = new THREE.QuadraticBezierCurve3(A, M, B);
    world.add(mesh(new THREE.TubeGeometry(cv, 24, 0.02, 4), rope, 0, 0, 0, false));
    const n = Math.round(A.distanceTo(B) / 0.75); for (let k = 1; k < n; k++) { const p = cv.getPoint(k / n), tg = cv.getTangent(k / n), g = new THREE.BufferGeometry();
      const side = V(-tg.z, 0, tg.x).normalize().multiplyScalar(0), w = tg.clone().multiplyScalar(0.24); const q = [p.clone().sub(w), p.clone().add(w), p.clone().add(V(0, -0.5, 0)).add(side)];
      g.setAttribute("position", new THREE.Float32BufferAttribute(q.flatMap((v) => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); const c = new THREE.Color(FLAG[(k + a) % FLAG.length]), cc = new Float32Array(9); for (let i = 0; i < 3; i++) { cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); flagGeo.push(g); } }
  const flags = new THREE.Mesh(mergeGeometries(flagGeo), std(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide })); flags.castShadow = true; flags.userData.noInk = true; world.add(flags);

  // ---- barrels, crates, coiled rope, a lobster pot or two, a bench
  const barrel = (x, z, s = 1, col = 0xb87444) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s);
    const pts = []; for (let i = 0; i <= 8; i++) { const y = i / 8; pts.push(new THREE.Vector2(0.36 + Math.sin(y * Math.PI) * 0.07, y * 1.0)); }
    g.add(mesh(new THREE.LatheGeometry(pts, 14), std(col, 0.8))); for (const y of [0.18, 0.82]) { const h = mesh(new THREE.TorusGeometry(0.405, 0.025, 6, 20), std(0x5a5a62, 0.5), 0, y, 0); h.rotation.x = Math.PI / 2; g.add(h); }
    g.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 14), std(0xc88a54), 0, 1.0, 0)); world.add(g); return g; };
  const crate = (x, z, s = 0.7, ry = 0) => { const c = bx(s, s, s, std(0xc89058), x, s / 2, z); c.rotation.y = ry; world.add(c); return c; };
  const props = { trophyStand: barrel(-3.6, 0.4, 0.95) };
  barrel(7.6, -4.6); barrel(8.2, -3.7, 0.9, 0xa86a3c); crate(7.2, -3.2, 0.7, 0.3); crate(-7.8, 8.6, 0.8, 0.5); crate(-7.0, 8.9, 0.6, 0.1); barrel(-8.0, -4.8, 1, 0xa86a3c);
  { const coil = new THREE.Group(); coil.position.set(6.8, 0.05, 8.8); for (let i = 0; i < 5; i++) { const h = mesh(new THREE.TorusGeometry(0.42 - i * 0.02, 0.05, 6, 22), rope, 0, i * 0.08, 0); h.rotation.x = Math.PI / 2; coil.add(h); } world.add(coil); }
  // the trophy: a little gold cup on the barrel by the admiral's end of the table
  const gold = std(0xf2c23a, 0.35, { metalness: 0.2, emissive: 0x6a4000, emissiveIntensity: 0.15 });
  const cup = new THREE.Group(); { const pts = [[0, 0], [0.16, 0], [0.16, 0.03], [0.05, 0.06], [0.04, 0.2], [0.05, 0.24], [0.16, 0.3], [0.2, 0.46], [0.19, 0.48], [0.14, 0.34], [0.0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
    cup.add(mesh(new THREE.LatheGeometry(pts, 20), gold)); for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 14, Math.PI), gold, s * 0.2, 0.36, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; cup.add(h); } }
  cup.position.set(-3.6, 0.96, 0.4); world.add(cup); props.cup = cup;

  // ---- the game table: 2.9 m long (x), 2.5 m wide (z), the divider screen across the middle
  const table = new THREE.Group(); table.position.set(0, 0, 2); world.add(table);
  const TH = 0.66;
  table.add(bx(2.9, 0.1, 2.5, wood, 0, TH - 0.05, 0)); for (const [x, z] of [[-1.3, -1.1], [1.3, -1.1], [1.3, 1.1], [-1.3, 1.1]]) table.add(bx(0.14, TH - 0.1, 0.14, woodD, x, (TH - 0.1) / 2, z));
  table.add(bx(2.6, 0.08, 0.08, woodD, 0, 0.2, -1.1)); table.add(bx(2.6, 0.08, 0.08, woodD, 0, 0.2, 1.1));
  const divider = new THREE.Group(); table.add(divider); divider.position.set(0, TH, 0);
  { const panel = bx(0.06, 0.62, 2.3, std(0x2f5f9a, 0.7), 0, 0.31, 0); divider.add(panel); divider.add(bx(0.1, 0.08, 2.4, woodD, 0, 0.64, 0)); for (const z of [-1.15, 1.15]) divider.add(bx(0.1, 0.7, 0.1, woodD, 0, 0.35, z));
    // a painted anchor on each face of the screen
    const ac = canvas(256, 256), g = ac.getContext("2d"); g.fillStyle = "#2f5f9a"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#f4e8c8"; g.lineWidth = 16; g.lineCap = "round";
    g.beginPath(); g.arc(128, 62, 22, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(128, 84); g.lineTo(128, 210); g.stroke(); g.beginPath(); g.moveTo(84, 118); g.lineTo(172, 118); g.stroke(); g.beginPath(); g.arc(128, 150, 62, Math.PI * 0.15, Math.PI * 0.85); g.stroke();
    const am = toon({ map: ctex(ac) }); for (const s of [-1, 1]) { const q = mesh(new THREE.PlaneGeometry(0.5, 0.5), am, s * 0.035, 0.32, 0, false); q.rotation.y = s * Math.PI / 2; q.userData.noInk = true; divider.add(q); } }
  // the boards
  const CELL = 0.1, gridM = toon({ map: gridTex() }), boards = {};
  const mkBoard = (name, x, z, rotY) => { const b = new THREE.Group(); b.position.set(x, TH, z); b.rotation.y = rotY; table.add(b);
    b.add(bx(1.1, 0.04, 1.1, woodD, 0, 0.02, 0)); const top = mesh(new THREE.PlaneGeometry(1.0, 1.0), gridM, 0, 0.042, 0, false); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; top.userData.noInk = true; b.add(top);
    b.userData.cell = (i, j, h = 0) => b.localToWorld(V(-0.45 + i * CELL, 0.044 + h, -0.45 + j * CELL)); boards[name] = b; return b; };
  // the admiral stands at -x, the girl at +x. Each looks at their own two boards: fleet on their left, target on their right.
  mkBoard("admFleet", -0.78, 0.62, Math.PI / 2); mkBoard("admTarget", -0.78, -0.62, Math.PI / 2); mkBoard("girlFleet", 0.78, -0.62, -Math.PI / 2); mkBoard("girlTarget", 0.78, 0.62, -Math.PI / 2);
  // the chalk layer on the girl's target board (and a spare one, for the admiral next summer)
  const chalk = chalkLayer(), chalkAdm = chalkLayer();
  for (const [bn, ch] of [["girlTarget", chalk], ["admTarget", chalkAdm]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: ch.tex, transparent: true, depthWrite: false, fog: true }));
    q.rotation.x = -Math.PI / 2; q.position.y = 0.046; q.renderOrder = 2; q.userData.noInk = true; boards[bn].add(q); }

  // ---- the ships: carved wood, painted navy (the admiral's) or red (the girl's)
  const FLEET = [5, 4, 3, 3, 2];
  const shipMats = { adm: [std(0x3a4a6a, 0.6), std(0xe8dcc0, 0.6)], girl: [std(0xc84a3a, 0.6), std(0xf4e8c8, 0.6)] };
  const geos = {}; const sg = (n) => (geos[n] ||= shipGeo(n, CELL));
  const mkShip = (who, n) => { const g = new THREE.Group(), G = sg(n); g.add(mesh(G.hull, shipMats[who][0])); g.add(mesh(G.top, shipMats[who][1])); g.visible = false; table.add(g); g.userData.n = n; return g; };
  // place a ship on a board: cells (i..i+n-1, j) flat, or (i, j..j+n-1) standing up (v)
  const placeShip = (ship, board, i, j, v, lift = 0) => { const b = boards[board], n = ship.userData.n, c = v ? b.userData.cell(i, j + (n - 1) / 2) : b.userData.cell(i + (n - 1) / 2, j);
    table.worldToLocal(c); ship.position.copy(c).add(V(0, lift, 0)); ship.rotation.set(0, b.rotation.y + (v ? -Math.PI / 2 : 0), 0); ship.visible = true; };
  const ships = { adm: FLEET.map((n) => mkShip("adm", n)), girl: FLEET.map((n) => mkShip("girl", n)) };
  // a demo ship for the explanation (a 2-long, bright)
  const demo = mkShip("girl", 2);

  // ---- pegs: a pool; white for a miss, red for a hit
  const pegGeo = new THREE.LatheGeometry([[0, 0], [0.018, 0], [0.018, 0.05], [0.03, 0.055], [0.034, 0.075], [0.026, 0.095], [0, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 12);
  const pegM = { w: std(0xf8f6f0, 0.5), r: std(0xe8302a, 0.45, { emissive: 0x801010, emissiveIntensity: 0.25 }) };
  const pool = Array.from({ length: 300 }, () => { const m = mesh(pegGeo, pegM.w); m.visible = false; m.castShadow = true; world.add(m); return m; });
  let pi = 0;
  const peg = (board, i, j, hit, drop = 0) => { const m = pool[pi++]; if (!m) return null; m.material = hit ? pegM.r : pegM.w; m.position.copy(boards[board].userData.cell(i, j, drop)); m.scale.setScalar(1); m.visible = true; return m; };
  const resetPegs = () => { pool.forEach((m) => (m.visible = false)); pi = 0; };

  // ---- boats moored around the pier and out on the water
  const boats = [];
  const boat = (x, z, ry, hullC, sailC, s = 1, sail = true) => { const g = new THREE.Group(); g.position.set(x, SEA, z); g.rotation.y = ry; g.scale.setScalar(s); world.add(g);
    const sh = new THREE.Shape(); sh.moveTo(-2.4, 0.2); sh.quadraticCurveTo(-2.2, -0.75, -1.2, -0.8); sh.lineTo(1.4, -0.8); sh.quadraticCurveTo(2.4, -0.6, 2.8, 0.55); sh.lineTo(-2.5, 0.55); sh.closePath();
    const hg = new THREE.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.12, bevelSegments: 2 }); hg.translate(0, 0.4, -0.9);
    g.add(mesh(hg, std(hullC, 0.7))); g.add(bx(4.9, 0.12, 1.75, std(0xe8c890), 0.1, 0.92, 0)); g.add(bx(1.1, 0.7, 1.1, white, -0.9, 1.3, 0)); g.add(bx(1.3, 0.12, 1.3, std(0x3a4a6a), -0.9, 1.7, 0));
    if (sail) { g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8), woodD, 0.6, 3.2, 0)); const ss = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.0, 0), new THREE.Vector2(0, 3.6)]);
      const sm = mesh(new THREE.ShapeGeometry(ss), std(sailC, 0.8, { side: THREE.DoubleSide }), 0.7, 1.3, 0.02); g.add(sm); }
    g.userData.ph = boats.length * 1.7; boats.push(g); return g; };
  boat(-12.5, 1.5, 0.12, 0xd8463a, 0xf4f0e6); boat(12.8, -1, -0.1, 0x3a7ac8, 0xf6e6c0); boat(-5.6, -16, Math.PI / 2 + 0.1, 0x2f9a6a, 0xf4f0e6, 0.9, false); boat(6.0, -24, Math.PI / 2 - 0.2, 0xe8b03a, 0xf4f0e6, 0.85);
  boat(-38, 40, 0.6, 0xf4f0e6, 0xe8443a, 1.1); boat(30, 60, -0.4, 0xc8463a, 0xf4f0e6, 1.2); boat(-70, -10, 1.2, 0x3a6ac8, 0xf4f0e6, 1.3); boat(60, 20, 2.1, 0x2f9a6a, 0xf6e6c0, 1.1);

  // ---- the shore: sand, grass, pastel fishing houses with red and blue roofs, hills and far blue mountains
  const sand = std(0xf0d098, 0.95), grassM = std(0x8ac05a, 0.95), rock = std(0x9a948c, 0.9);
  world.add(bx(400, 2.2, 14, sand, 0, -1.0, -47)); world.add(bx(400, 3.2, 200, grassM, 0, -0.9, -154));
  const roofC = [0xd8483a, 0x3a6ab8, 0xd8483a, 0x2f8a7a, 0xe08a3a, 0x3a6ab8, 0xd8483a, 0x8a4a8a], wallC = [0xf4e8d0, 0xf8d0a8, 0xcfe6f0, 0xf8e8a0, 0xf4d8e0, 0xe8f0d8, 0xf4f0e6, 0xd8e8f8];
  const house = (x, z, w, h, d, i, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0.7, z); g.rotation.y = ry; world.add(g);
    g.add(bx(w, h, d, std(wallC[i % 8], 0.9), 0, h / 2, 0)); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, h * 0.6)]);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.6, bevelEnabled: false }); rg.translate(0, h, -d / 2 - 0.3); g.add(mesh(rg, std(roofC[i % 8], 0.8)));
    const win = std(0x2a3a5a, 0.4), trim = white; for (const s of [-1, 1]) { g.add(bx(0.8, 0.9, 0.1, win, s * w * 0.26, h * 0.58, d / 2 + 0.02)); g.add(bx(1.0, 0.12, 0.16, trim, s * w * 0.26, h * 0.58 - 0.5, d / 2 + 0.05)); }
    g.add(bx(0.9, 1.6, 0.1, std(0x6a4a3a), 0, 0.8, d / 2 + 0.02)); if (i % 3 === 0) g.add(bx(0.5, 1.4, 0.5, std(0x9a5a4a), w * 0.25, h + 0.9, -0.3)); return g; };
  const HX = [-46, -36, -27, -18, 16, 25, 34, 44, 54, -56];
  HX.forEach((x, i) => house(x, -46 - (i % 3) * 3, 6 + (i % 3), 4.2 + (i % 4) * 0.8, 5.5, i, (i % 2 ? 0.08 : -0.06)));
  for (let i = 0; i < 12; i++) house(-70 + i * 13 + (i % 2) * 3, -66 - (i % 3) * 5, 6, 4 + (i % 3), 5, i + 3, 0.1 * (i % 3 - 1));
  // the harbour master's hut at the land end of the pier
  house(-6.5, -41, 5, 3.6, 4, 2, 0.0);
  // a lighthouse on a heap of rocks, off to the right
  const LH = new THREE.Group(); LH.position.set(34, SEA, -16); world.add(LH);
  { const rr = rng(3); for (let i = 0; i < 9; i++) { const g = new THREE.DodecahedronGeometry(1.6 + rr() * 2.2, 0); const m = mesh(g, rock, (rr() - 0.5) * 9, 0.6 + rr() * 0.8, (rr() - 0.5) * 8); m.rotation.set(rr() * 3, rr() * 3, rr() * 3); m.scale.y = 0.6; LH.add(m); }
    LH.add(mesh(new THREE.CylinderGeometry(3.2, 3.6, 1.2, 20), white, 0, 2.2, 0));
    for (let k = 0; k < 6; k++) { const y0 = 2.8 + k * 2.2, r0 = 2.0 - k * 0.14, r1 = 2.0 - (k + 1) * 0.14; LH.add(mesh(new THREE.CylinderGeometry(r1, r0, 2.2, 20), std(k % 2 ? 0xf4f0e6 : 0xd8383a, 0.7), 0, y0 + 1.1, 0)); }
    const top = 2.8 + 13.2; LH.add(mesh(new THREE.CylinderGeometry(1.7, 1.6, 0.3, 20), std(0x2a2a30), 0, top + 0.15, 0));
    LH.add(mesh(new THREE.CylinderGeometry(1.05, 1.05, 1.6, 16), std(0xfff0b0, 0.3, { emissive: 0xffd070, emissiveIntensity: 0.5 }), 0, top + 1.1, 0));
    LH.add(mesh(new THREE.ConeGeometry(1.4, 1.6, 16), std(0xd8383a, 0.7), 0, top + 2.7, 0)); LH.add(mesh(new THREE.SphereGeometry(0.25, 10, 8), std(0x2a2a30), 0, top + 3.6, 0)); }
  // rocks along the shore, round trees, hills and mountains
  { const rr = rng(11); for (let i = 0; i < 26; i++) { const m = mesh(new THREE.DodecahedronGeometry(0.8 + rr() * 1.6, 0), rock, -90 + rr() * 180, -1.2, -40.5 - rr() * 1.5); m.scale.y = 0.55; m.rotation.y = rr() * 3; if (Math.abs(m.position.x) > 4) world.add(m); }
    const leafC = [0x5aa04a, 0x4a9040, 0x6ab050]; for (let i = 0; i < 34; i++) { const x = -110 + rr() * 220, z = -56 - rr() * 60; if (Math.abs(x) < 8 && z > -60) continue; const s = 1.4 + rr() * 1.4, g = new THREE.Group(); g.position.set(x, 0.7, z);
      g.add(mesh(new THREE.CylinderGeometry(0.18 * s, 0.24 * s, 2 * s, 7), woodD, 0, s, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.5 * s, 1), std(leafC[i % 3], 0.9), 0, 2.6 * s, 0)); world.add(g); } }
  const hillM = std(0x7ab450, 0.95), hillD = std(0x5a9448, 0.95), mtn = std(0x8ab0d0, 0.95);
  for (let i = 0; i < 9; i++) { const m = mesh(new THREE.SphereGeometry(1, 20, 12), i % 2 ? hillM : hillD, -260 + i * 66, -6, -190 - (i % 3) * 30, false); m.scale.set(60 + (i % 3) * 20, 26 + (i % 4) * 8, 40); m.userData.noInk = true; world.add(m); }
  for (let i = 0; i < 8; i++) { const m = mesh(new THREE.ConeGeometry(1, 1, 7), mtn, -420 + i * 120, -2, -520 - (i % 2) * 80, false); m.scale.set(120 + (i % 3) * 40, 150 + (i % 4) * 50, 120); m.userData.noInk = true; world.add(m); }
  // a far headland across the bay to the left
  { const m = mesh(new THREE.SphereGeometry(1, 20, 12), hillD, -220, -10, 120, false); m.scale.set(80, 30, 140); m.userData.noInk = true; world.add(m); }

  // ---- moods: the painted sky, the sun's direction and colour
  const sunDir = new THREE.Vector3(); const skies = {};
  const MOODS = { gold: [0.62, 0.34, 0xffdcb0, 1.5, 0xfff4e8, 0.62, 0xf0d8bc], sunset: [0.62, 0.12, 0xffb070, 1.6, 0xffe0d0, 0.6, 0xf0b890], dawn: [-2.3, 0.2, 0xffd0a0, 1.4, 0xfff0e8, 0.64, 0xf4d8c8] };
  let mood = null;
  function setMood(m, o = {}) {
    mood = m; const [az0, el, sc2, si, ac, ai, fog] = MOODS[m]; const az = az0 + (o.rot ?? 0);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2); scene.background = skies[key] ||= paintedSky(m, { az: Math.atan2(sunDir.z, sunDir.x), el });
    sun.color.set(sc2); sun.intensity = o.sunI ?? si; amb.color.set(ac); amb.intensity = ai; scene.fog.color.set(fog); hemi.intensity = 0.2;
  }
  function focus(p, rad = 12) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 200); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  // the water moves, the boats bob, the flags flap
  const tick = (t) => { seaT.offset.set(t * 0.004, t * 0.0025); boats.forEach((b) => { b.position.y = SEA + Math.sin(t * 1.1 + b.userData.ph) * 0.08; b.rotation.z = Math.sin(t * 0.9 + b.userData.ph) * 0.03; b.rotation.x = Math.sin(t * 0.7 + b.userData.ph) * 0.02; }); };
  setMood("gold"); focus(V(0, 0, 2));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.55, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, tick, table, TH, divider, boards, CELL, chalk, chalkAdm, ships, placeShip, demo, peg, resetPegs, props, boats, sea, get mood() { return mood; } };
}
