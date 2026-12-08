// HOOPSBURY SQUARE: the world of "The Final Point". A village square at golden hour, built to be cel-shaded
// (celshade.js): chunky low-detail shapes, flat colours, ink outlines, a painted sky. A wooden basketball court sits in
// the middle of the cobbles (x along the court, -8..8; z across it, -4.5..4.5), with a wooden hoop at each end, a
// bleacher of crowd benches along the back (-z), a big flip sign hung over centre court that shows the rule for the
// point, and a scoreboard. Around it: pastel houses with red and blue roofs, a stone fountain past the right-hand hoop,
// striped market stalls along the front, bunting, round trees, a bell tower, hills and far mountains.
// Everything is ready to be wrecked: the hoops and the stand planks are separate pieces, and there are pools of debris
// (planks), dust puffs and water drops that a shot can throw around with burst(...).
// Ground (cobbles) is y = 0; the court floor is y = 0.12.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { paintedSky } from "./celshade.js";
import { canvas, ctex, V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2, FL = 0.12;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
function colorBoxes(list, mat) {   // many boxes, one mesh, each its own colour
  const geos = list.map(([w, h, d, x, y, z, col, ry = 0]) => { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); const c = new THREE.Color(col), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; });
  const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = m.receiveShadow = true; return m;
}
const FONT = "'Luckiest Guy', 'Lilita One', Nunito, sans-serif";

// the court: honey planks, white lines, a painted centre circle with a star; ice turns it pale blue and glossy
function courtTex(ice) {
  const W = 2048, H = 1152, c = canvas(W, H), g = c.getContext("2d"), r = rng(ice ? 9 : 4);
  if (!ice) { for (let y = 0; y < H; y += 48) for (let x = -(y * 7 % 300); x < W; x += 300) { g.fillStyle = ["#e4a462", "#d99858", "#eab070", "#dc9c5c", "#e0a060"][Math.floor(r() * 5)]; g.fillRect(x, y, 298, 46); } }
  else { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#dff4ff"); gr.addColorStop(1, "#a8d8f4"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 6; for (let i = 0; i < 40; i++) { const x = r() * W, y = r() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + r() * 140, y + (r() - 0.5) * 60); g.stroke(); } }
  const L = ice ? "rgba(70,140,200,0.9)" : "#fbf6ea"; g.strokeStyle = L; g.lineWidth = 16; g.strokeRect(40, 40, W - 80, H - 80);
  g.beginPath(); g.moveTo(W / 2, 40); g.lineTo(W / 2, H - 40); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 170, 0, TAU); g.stroke();
  g.fillStyle = ice ? "rgba(120,190,240,0.5)" : "rgba(214,70,58,0.85)"; g.beginPath(); g.arc(W / 2, H / 2, 150, 0, TAU); g.fill();
  g.fillStyle = ice ? "#ffffff" : "#ffd23f"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 50 : 120; g.lineTo(W / 2 + Math.cos(a) * rr, H / 2 + Math.sin(a) * rr); } g.closePath(); g.fill();
  for (const s of [0, 1]) { const x = s ? W - 40 : 40, d = s ? -1 : 1; g.fillStyle = ice ? "rgba(120,190,240,0.35)" : "rgba(58,106,184,0.8)"; g.fillRect(s ? W - 40 - 380 : 40, H / 2 - 230, 380, 460);
    g.strokeRect(s ? W - 40 - 380 : 40, H / 2 - 230, 380, 460); g.beginPath(); g.arc(x + d * 380, H / 2, 150, -Math.PI / 2, Math.PI / 2, d < 0); g.stroke(); g.beginPath(); g.arc(x, H / 2, 640, -Math.PI / 2, Math.PI / 2, d < 0); g.stroke(); }
  return ctex(c);
}
function cobbleTex() {
  const N = 1024, c = canvas(N, N), g = c.getContext("2d"), r = rng(3); g.fillStyle = "#c8b49a"; g.fillRect(0, 0, N, N);
  for (let y = 0; y < N; y += 64) for (let x = (y / 64) % 2 ? -32 : 0; x < N; x += 64) { g.fillStyle = ["#d8c4a8", "#cbb699", "#e0ccb0", "#bfa98e"][Math.floor(r() * 4)]; g.beginPath(); g.roundRect(x + 4, y + 4, 56, 56, 14); g.fill(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 30); return t;
}
// the four kinds of ball, painted
function ballTex(kind) {
  const W = 512, H = 256, c = canvas(W, H), g = c.getContext("2d");
  if (kind === "beach") { const cols = ["#ff4a5a", "#ffffff", "#ffd23f", "#ffffff", "#3aa0ff", "#ffffff"]; cols.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * W / 6, 0, W / 6 + 1, H); }); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, 22); g.fillRect(0, H - 22, W, 22); }
  else if (kind === "bowling") { g.fillStyle = "#2a2a6a"; g.fillRect(0, 0, W, H); g.fillStyle = "rgba(120,90,200,0.5)"; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(Math.random() * W, Math.random() * H, 10 + Math.random() * 30, 0, TAU); g.fill(); }
    g.fillStyle = "#0a0a18"; for (const [x, y] of [[250, 80], [285, 80], [268, 115]]) { g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); } }
  else { g.fillStyle = kind === "bouncy" ? "#ff4fb0" : "#f07a2a"; g.fillRect(0, 0, W, H); g.strokeStyle = "#1d1b1f"; g.lineWidth = 9;
    g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); for (const x of [W / 4, W * 3 / 4]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    g.beginPath(); g.ellipse(W / 2, H / 2, 70, H / 2, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(0, H / 2, 70, H / 2, 0, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(W, H / 2, 70, H / 2, 0, 0, TAU); g.stroke();
    if (kind === "bouncy") { g.fillStyle = "#ffe14a"; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc((i * 97) % W, 40 + (i * 53) % 180, 12, 0, TAU); g.fill(); } } }
  return ctex(c);
}

export async function createCourtSquare(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 6000);
  const sun = new THREE.DirectionalLight(0xffdcb0, 1.5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 500; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a3a, 0.2), amb = new THREE.AmbientLight(0xfff4e8, 0.62); scene.add(hemi, amb);
  scene.fog = new THREE.FogExp2(0xf0d8bc, 0.0022);
  const world = new THREE.Group(); scene.add(world);
  const vc = std(0xffffff, 0.85, { vertexColors: true });
  const wood = std(0xd89a5a, 0.8), woodD = std(0x8a5634, 0.8), white = std(0xf4f0e6, 0.7), stone = std(0xbfb6a8, 0.9), stoneD = std(0x9a9288, 0.9);

  // ---- the cobbled square and the court on it
  const ground = mesh(new THREE.PlaneGeometry(400, 400), std(0xffffff, 0.95, { map: cobbleTex() }), 0, 0, 0, false); ground.rotation.x = -Math.PI / 2; ground.userData.noInk = true; world.add(ground);
  const courtM = std(0xffffff, 0.75, { map: courtTex(false) }), iceT = courtTex(true), woodT = courtM.map;
  const court = new THREE.Group(); world.add(court);
  court.add(bx(16.4, FL, 9.4, woodD, 0, FL / 2 - 0.01, 0));
  const top = mesh(new THREE.PlaneGeometry(16, 9), courtM, 0, FL + 0.002, 0, false); top.rotation.x = -Math.PI / 2; top.userData.noInk = true; court.add(top);

  // ---- the hoops: a post, a white wooden backboard with a red square, an orange rim and a rope net. Each is a group
  // of loose parts so a shot can knock it apart (hoop.parts: { post, arm, board, rim, net }, all in the hoop group).
  const RIMY = 2.55;
  const netGeo = (() => { const pts = []; for (let i = 0; i <= 6; i++) { const y = -i * 0.08; pts.push(new THREE.Vector2(0.3 - i * 0.025, y)); } return new THREE.LatheGeometry(pts, 14, 0, TAU); })();
  const netTex = (() => { const c2 = canvas(256, 128), g = c2.getContext("2d"); g.strokeStyle = "#ffffff"; g.lineWidth = 8; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 24, 0); g.lineTo(i * 24 + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i * 24 + 128, 0); g.lineTo(i * 24, 128); g.stroke(); } const t = ctex(c2); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t; })();
  const netM = new THREE.MeshStandardMaterial({ map: netTex, alphaMap: netTex, transparent: true, side: THREE.DoubleSide, roughness: 0.9, alphaTest: 0.4 });
  const boardTex = (() => { const c2 = canvas(256, 192), g = c2.getContext("2d"); g.fillStyle = "#f8f4ea"; g.fillRect(0, 0, 256, 192); g.strokeStyle = "#d8463a"; g.lineWidth = 14; g.strokeRect(80, 92, 96, 70); g.lineWidth = 10; g.strokeRect(6, 6, 244, 180); return ctex(c2); })();
  const hoops = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(s * 8.6, 0, 0); world.add(g);
    const post = bx(0.32, RIMY + 0.9, 0.32, woodD, 0, (RIMY + 0.9) / 2, 0); g.add(post);
    const arm = bx(0.9, 0.18, 0.2, woodD, -s * 0.45, RIMY + 0.6, 0); g.add(arm);
    const board = new THREE.Group(); board.position.set(-s * 0.95, RIMY + 0.5, 0); g.add(board);
    board.add(bx(0.1, 1.15, 1.7, wood, 0, 0, 0)); const face = mesh(new THREE.PlaneGeometry(1.6, 1.05), std(0xffffff, 0.7, { map: boardTex }), -s * 0.056, 0, 0, false); face.rotation.y = -s * Math.PI / 2; face.userData.noInk = true; board.add(face);
    const rim = new THREE.Group(); rim.position.set(-s * 1.32, RIMY, 0); g.add(rim);
    const ring = mesh(new THREE.TorusGeometry(0.32, 0.035, 8, 24), std(0xf06a2a, 0.5), 0, 0, 0); ring.rotation.x = Math.PI / 2; rim.add(ring);
    const net = mesh(netGeo, netM, 0, 0, 0, false); net.userData.noInk = true; rim.add(net);
    rim.add(bx(0.36, 0.05, 0.08, std(0xf06a2a, 0.5), s * 0.34, 0, 0));
    const parts = { post, arm, board, rim, net };
    const home = {}; for (const [k, o] of Object.entries(parts)) home[k] = { p: o.position.clone(), r: o.rotation.clone() };
    return { g, s, parts, home, rimPos: () => rim.getWorldPosition(V(0, 0, 0)), reset() { for (const [k, o] of Object.entries(parts)) { o.position.copy(home[k].p); o.rotation.copy(home[k].r); o.visible = true; } g.rotation.set(0, 0, 0); g.position.set(s * 8.6, 0, 0); } };
  });

  // ---- the stand along the back: three tiers of benches, each bench a loose plank (stand.pieces) that can fly
  const stand = { pieces: [] };
  { const frame = []; for (let x = -7.5; x <= 7.5; x += 2.5) for (let t = 0; t < 3; t++) frame.push([0.16, 0.45 + t * 0.55, 0.16, x, (0.45 + t * 0.55) / 2, -5.6 - t * 0.7, "#7a4a2c"]);
    const fm = colorBoxes(frame, vc); world.add(fm); stand.frame = fm;
    const r = rng(21); for (let t = 0; t < 3; t++) for (let x = -7; x <= 7; x += 2) { const m = bx(2.0, 0.12, 0.5, std(["#d88a4a", "#c87a3a", "#e09a5a"][Math.floor(r() * 3)], 0.8), x, 0.5 + t * 0.55, -5.6 - t * 0.7); world.add(m); stand.pieces.push({ m, home: m.position.clone(), seat: V(x, 0.56 + t * 0.55, -5.6 - t * 0.7) }); } }
  stand.reset = () => stand.pieces.forEach((p) => { p.m.position.copy(p.home); p.m.rotation.set(0, 0, 0); p.m.visible = true; });

  // ---- the rule sign: a big wooden board on two posts over centre court (high up), flipping on its long axis
  const SIGN = { y: 6.2 };
  const signCanvas = canvas(1024, 384), signTex = ctex(signCanvas);
  const paintSign = (title, sub = "NEW RULE", col = "#ffd23f") => { const g = signCanvas.getContext("2d"); g.fillStyle = "#3a2618"; g.fillRect(0, 0, 1024, 384); g.fillStyle = "#5a3a22"; g.fillRect(16, 16, 992, 352);
    g.fillStyle = "#e8d8b0"; g.font = `76px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(sub, 512, 96);
    g.font = `150px ${FONT}`; { const w = g.measureText(title).width, px = Math.floor(150 * Math.min(1, 800 / Math.max(1, w))); g.font = `${px}px ${FONT}`; } g.lineJoin = "round"; g.lineWidth = 18; g.strokeStyle = "#1d1b1f"; g.strokeText(title, 512, 240); g.fillStyle = col; g.fillText(title, 512, 240); signTex.needsUpdate = true; };
  const sign = new THREE.Group(); sign.position.set(0, SIGN.y, -3.2); world.add(sign);
  for (const s of [-1, 1]) world.add(bx(0.3, SIGN.y + 1.4, 0.3, woodD, s * 3.2, (SIGN.y + 1.4) / 2, -3.2));
  world.add(bx(6.8, 0.26, 0.34, woodD, 0, SIGN.y + 1.3, -3.2));
  const signBoard = new THREE.Group(); sign.add(signBoard);
  signBoard.add(bx(5.4, 2.0, 0.16, woodD, 0, 0, 0));
  const sFace = mesh(new THREE.PlaneGeometry(5.3, 1.9), new THREE.MeshBasicMaterial({ map: signTex, fog: true }), 0, 0, 0.085, false); sFace.userData.noInk = true; signBoard.add(sFace);
  const sBack = sFace.clone(); sBack.rotation.y = Math.PI; sBack.position.z = -0.085; signBoard.add(sBack);
  for (const s of [-1, 1]) { const ch = bx(0.05, 1.0, 0.05, std(0x4a4a52, 0.5), s * 2.4, 1.0, 0); sign.add(ch); }
  let signKey = "";
  // flip: k 0..1 spins the board once round its long axis; the new text shows from halfway
  const setSign = (oldT, newT, k = 1, o = {}) => { const show = k < 0.5 ? oldT : newT, key = show + "|" + (o.sub || "") + "|" + (o.col || ""); if (key !== signKey) { paintSign(show, o.sub, o.col); signKey = key; } signBoard.rotation.x = k > 0 && k < 1 ? k * TAU * (o.turns || 1) : 0; };
  paintSign("CLASSIC");

  // ---- the scoreboard: a wooden frame on a post beside the stand
  const sbC = canvas(768, 384), sbT = ctex(sbC);
  const paintScore = (a, b) => { const g = sbC.getContext("2d"); g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, 768, 384); g.fillStyle = "#f4e8c8"; g.font = `58px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("BARRELS", 192, 70); g.fillText("FLOPS", 576, 70); g.font = `220px ${FONT}`; g.fillStyle = "#ffd23f"; g.fillText(String(a), 192, 250); g.fillText(String(b), 576, 250); g.fillStyle = "#f4e8c8"; g.fillText("-", 384, 240); sbT.needsUpdate = true; };
  const scoreboard = new THREE.Group(); scoreboard.position.set(-10.6, 0, -5.4); scoreboard.rotation.y = 0.5; world.add(scoreboard);
  scoreboard.add(bx(0.24, 4.2, 0.24, woodD, 0, 2.1, 0)); scoreboard.add(bx(3.1, 1.7, 0.2, woodD, 0, 4.4, 0));
  { const f = mesh(new THREE.PlaneGeometry(2.9, 1.5), new THREE.MeshBasicMaterial({ map: sbT, fog: true }), 0, 4.4, 0.11, false); f.userData.noInk = true; scoreboard.add(f); }
  let scoreKey = ""; const setScore = (a, b) => { const k = a + "-" + b; if (k !== scoreKey) { paintScore(a, b); scoreKey = k; } }; setScore(0, 0);

  // ---- the ball: one sphere, four looks. setBall(kind) changes its paint and size
  const ballMats = {}; for (const k of ["basket", "beach", "bowling", "bouncy"]) ballMats[k] = std(0xffffff, k === "bowling" ? 0.25 : 0.6, { map: ballTex(k) });
  const BALLR = { basket: 0.2, beach: 0.62, bowling: 0.22, bouncy: 0.17 };
  const ball = mesh(new THREE.SphereGeometry(1, 28, 18), ballMats.basket); ball.scale.setScalar(0.2); world.add(ball);
  for (const k in ballMats) { const d = mesh(new THREE.SphereGeometry(0.01, 4, 3), ballMats[k]); d.visible = false; d.userData.noInk = true; world.add(d); }   // so celShade converts every look
  const setBall = (kind, s = 1) => { ball.material = ballMats[kind].userData.toon || ballMats[kind]; ball.scale.setScalar(BALLR[kind] * s); ball.userData.r = BALLR[kind] * s; ball.visible = true; };
  setBall("basket");

  // ---- the fountain, past the right-hand hoop: a round stone basin, water, a column with a bowl spilling over
  const fountain = new THREE.Group(); fountain.position.set(13.2, 0, 1.0); world.add(fountain);
  { fountain.add(mesh(new THREE.CylinderGeometry(2.6, 2.75, 0.7, 28, 1, true), stone, 0, 0.35, 0)); const rimT = mesh(new THREE.TorusGeometry(2.65, 0.16, 8, 32), stoneD, 0, 0.7, 0); rimT.rotation.x = Math.PI / 2; fountain.add(rimT);
    const water = mesh(new THREE.CircleGeometry(2.55, 32), new THREE.MeshBasicMaterial({ color: 0x6ac8f0, fog: true }), 0, 0.55, 0, false); water.rotation.x = -Math.PI / 2; water.userData.noInk = true; fountain.add(water); fountain.userData.water = water;
    fountain.add(mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.8, 12), stone, 0, 1.2, 0)); fountain.add(mesh(new THREE.CylinderGeometry(1.0, 0.4, 0.4, 20), stone, 0, 2.2, 0));
    const spill = mesh(new THREE.CylinderGeometry(1.02, 1.35, 0.9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.55, depthWrite: false, fog: true }), 0, 1.75, 0, false); spill.userData.noInk = true; fountain.add(spill);
    fountain.add(mesh(new THREE.SphereGeometry(0.22, 12, 8), stone, 0, 2.55, 0)); }

  // ---- market stalls along the front (+z): striped awnings, crates of apples and pumpkins
  const stalls = [];
  const stall = (x, z, ry, col) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    g.add(bx(2.6, 0.9, 1.2, std(0xc8905a, 0.8), 0, 0.45, 0)); for (const sx of [-1.2, 1.2]) for (const sz of [-0.55, 0.55]) g.add(bx(0.1, 2.3, 0.1, woodD, sx, 1.15, sz));
    const sc2 = canvas(256, 64), gg = sc2.getContext("2d"); for (let i = 0; i < 8; i++) { gg.fillStyle = i % 2 ? "#ffffff" : col; gg.fillRect(i * 32, 0, 32, 64); }
    const aw = mesh(new THREE.BoxGeometry(2.9, 0.08, 1.6), std(0xffffff, 0.8, { map: ctex(sc2) }), 0, 2.35, 0.1); aw.rotation.x = 0.18; g.add(aw);
    const fruit = [0xd8382a, 0xf0b030, 0x8ac040, 0xe86a2a]; for (let i = 0; i < 9; i++) g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), std(fruit[(i + stalls.length) % 4], 0.7), -0.9 + (i % 5) * 0.42, 1.0, -0.25 + Math.floor(i / 5) * 0.4));
    stalls.push(g); return g; };
  stall(-9, 8.6, 0.1, "#e8443a"); stall(-5.2, 9.2, 0, "#3a8ae0"); stall(5.4, 9.2, 0, "#4ab06a"); stall(9.2, 8.6, -0.1, "#ff9a3a"); stall(-12.5, 6.2, 0.6, "#c84ab8"); stall(15.8, 6.6, -0.9, "#e8443a");
  const apples = []; { const am = std(0xd8382a, 0.7); for (let i = 0; i < 24; i++) { const m = mesh(new THREE.SphereGeometry(0.13, 8, 6), am); m.visible = false; world.add(m); apples.push(m); } }

  // ---- houses round the square (and a second row behind), a bell tower, trees, hills and mountains
  const roofC = [0xd8483a, 0x3a6ab8, 0xd8483a, 0x2f8a7a, 0xe08a3a, 0x3a6ab8, 0xd8483a, 0x8a4a8a], wallC = [0xf4e8d0, 0xf8d0a8, 0xcfe6f0, 0xf8e8a0, 0xf4d8e0, 0xe8f0d8, 0xf4f0e6, 0xd8e8f8];
  const houses = [];
  const house = (x, z, w, h, d, i, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; world.add(g);
    g.add(bx(w, h, d, std(wallC[i % 8], 0.9), 0, h / 2, 0)); const sh = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, h * 0.55)]);
    const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 0.6, bevelEnabled: false }); rg.translate(0, h, -d / 2 - 0.3); g.add(mesh(rg, std(roofC[i % 8], 0.8)));
    const win = std(0x2a3a5a, 0.4); for (const s of [-1, 1]) for (const fy of [0.32, 0.7]) { g.add(bx(0.8, 0.9, 0.1, win, s * w * 0.26, h * fy, d / 2 + 0.02)); g.add(bx(1.0, 0.12, 0.16, white, s * w * 0.26, h * fy - 0.5, d / 2 + 0.05)); }
    g.add(bx(0.9, 1.7, 0.1, std(0x6a4a3a), 0, 0.85, d / 2 + 0.02)); if (i % 3 === 0) g.add(bx(0.5, 1.4, 0.5, std(0x9a5a4a), w * 0.25, h + 0.9, -0.3));
    g.userData.top = V(x, h + h * 0.55, z); houses.push(g); return g; };
  // behind the stand (north), facing the square
  [-15, -8.5, -1.5, 5, 11.5, 18].forEach((x, i) => house(x, -13.5 - (i % 2) * 1.2, 6, 5.2 + (i % 3) * 1.2, 5, i));
  // the sides, turned to face in
  [-5, 2, 9].forEach((z, i) => house(-21, z - 2, 6, 5 + i, 5, i + 2, Math.PI / 2)); [-4, 3].forEach((z, i) => house(22, z - 2, 6, 5.5 + i, 5, i + 5, -Math.PI / 2));
  // across the front, behind the stalls (south), facing north
  [-16, -9, -2, 5, 12, 19].forEach((x, i) => house(x, 16 + (i % 2) * 1.3, 6, 4.8 + (i % 3) * 1.1, 5, i + 3, Math.PI));
  // a second row and far rows for depth
  for (let i = 0; i < 9; i++) house(-34 + i * 8.5, -24 - (i % 2) * 3, 6, 5 + (i % 4), 5, i + 1);
  for (let i = 0; i < 9; i++) house(-34 + i * 8.5, 27 + (i % 2) * 3, 6, 5 + (i % 3), 5, i + 4, Math.PI);
  // the bell tower (north-east corner), the tallest thing around
  const tower = new THREE.Group(); tower.position.set(-20.5, 0, -14); world.add(tower);
  { tower.add(bx(4, 14, 4, std(0xe8d8b8, 0.9), 0, 7, 0)); tower.add(bx(4.4, 0.5, 4.4, stoneD, 0, 14.25, 0)); for (const s of [-1, 1]) { tower.add(bx(0.6, 3, 4.4, std(0xe8d8b8, 0.9), s * 1.9, 16, 0)); tower.add(bx(4.4, 3, 0.6, std(0xe8d8b8, 0.9), 0, 16, s * 1.9)); }
    tower.add(mesh(new THREE.ConeGeometry(3.4, 4.5, 4), std(0x3a6ab8, 0.8), 0, 19.8, 0)).rotation.y = Math.PI / 4; const bell = mesh(new THREE.CylinderGeometry(0.4, 0.9, 1.2, 14), std(0xe8b83a, 0.4), 0, 15.8, 0); tower.add(bell); tower.userData.bell = bell;
    const cc = canvas(256, 256), gg = cc.getContext("2d"); gg.fillStyle = "#f8f4ea"; gg.beginPath(); gg.arc(128, 128, 120, 0, TAU); gg.fill(); gg.strokeStyle = "#1d1b1f"; gg.lineWidth = 14; gg.stroke(); gg.lineCap = "round"; gg.beginPath(); gg.moveTo(128, 128); gg.lineTo(128, 50); gg.moveTo(128, 128); gg.lineTo(185, 150); gg.stroke();
    const clock = mesh(new THREE.CircleGeometry(1.2, 24), std(0xffffff, 0.6, { map: ctex(cc) }), 0, 11, 2.02, false); clock.userData.noInk = true; tower.add(clock); }
  // bunting criss-crossing the square
  const FLAG = ["#e8443a", "#ffd23f", "#3aa0e0", "#f4f0e6", "#4ac07a", "#ff8a3a"], flagGeo = [], ropeM = std(0xe8d8a8, 0.9);
  for (const [A, B] of [[V(-16, 7.5, -11), V(16, 7.5, 13)], [V(16, 7.5, -11), V(-16, 7.5, 13)], [V(-19, 7, 1), V(19, 7, 1)]]) {
    const M = A.clone().add(B).multiplyScalar(0.5).add(V(0, -1.8, 0)), cv = new THREE.QuadraticBezierCurve3(A, M, B); world.add(mesh(new THREE.TubeGeometry(cv, 30, 0.025, 4), ropeM, 0, 0, 0, false));
    const n = Math.round(A.distanceTo(B) / 0.9); for (let k = 1; k < n; k++) { const p = cv.getPoint(k / n), tg = cv.getTangent(k / n), w = tg.clone().multiplyScalar(0.3), g = new THREE.BufferGeometry(), q = [p.clone().sub(w), p.clone().add(w), p.clone().add(V(0, -0.6, 0))];
      g.setAttribute("position", new THREE.Float32BufferAttribute(q.flatMap((v) => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); const c = new THREE.Color(FLAG[k % FLAG.length]), cc = new Float32Array(9); for (let i = 0; i < 3; i++) { cc[i * 3] = c.r; cc[i * 3 + 1] = c.g; cc[i * 3 + 2] = c.b; }
      g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); flagGeo.push(g); } }
  { const f = new THREE.Mesh(mergeGeometries(flagGeo), std(0xffffff, 0.8, { vertexColors: true, side: THREE.DoubleSide })); f.castShadow = true; f.userData.noInk = true; world.add(f); }
  // trees, hills, mountains
  { const rr = rng(11), leafC = [0x5aa04a, 0x4a9040, 0x6ab050];
    const tree = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.add(mesh(new THREE.CylinderGeometry(0.18 * s, 0.24 * s, 2 * s, 7), woodD, 0, s, 0)); g.add(mesh(new THREE.IcosahedronGeometry(1.4 * s, 1), std(leafC[Math.floor(rr() * 3)], 0.9), 0, 2.5 * s, 0)); world.add(g); };
    for (const [x, z] of [[-17, -8], [17.5, -8.5], [-17, 10.5], [18.5, 11], [-26, -2], [27, 5]]) tree(x, z, 1.3 + rr() * 0.4);
    for (let i = 0; i < 40; i++) { const a = rr() * TAU, d = 45 + rr() * 50; tree(Math.cos(a) * d, Math.sin(a) * d, 1.6 + rr() * 1.4); }
    const hillM = std(0x7ab450, 0.95), hillD = std(0x5a9448, 0.95), mtn = std(0x8ab0d0, 0.95);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, m = mesh(new THREE.SphereGeometry(1, 20, 12), i % 2 ? hillM : hillD, Math.cos(a) * 150, -8, Math.sin(a) * 150, false); m.scale.set(70, 26 + (i % 4) * 8, 50); m.rotation.y = -a; m.userData.noInk = true; world.add(m); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3, m = mesh(new THREE.ConeGeometry(1, 1, 7), mtn, Math.cos(a) * 420, -2, Math.sin(a) * 420, false); m.scale.set(130 + (i % 3) * 40, 150 + (i % 4) * 50, 130); m.userData.noInk = true; world.add(m); } }

  // ---- debris: planks, dust puffs, water drops and apples that a shot throws with burst(kind, origin, age, seed, o)
  const plankM = std(0xd08a4a, 0.8), dustM = new THREE.MeshBasicMaterial({ color: 0xf4e6cc, transparent: true, opacity: 0.85, fog: true }), dropM = new THREE.MeshBasicMaterial({ color: 0xe4f8ff, fog: true }), cfM = ["#ff3d5e", "#3de0ff", "#ffd23d", "#3dff7a", "#ffffff", "#ff3df0"].map((c) => std(new THREE.Color(c).getHex(), 0.7, { side: THREE.DoubleSide }));
  const pool = (n, make) => Array.from({ length: n }, () => { const m = make(); m.visible = false; world.add(m); return m; });
  const P = { plank: pool(46, () => mesh(new THREE.BoxGeometry(0.9, 0.08, 0.26), plankM)), dust: pool(40, () => { const m = mesh(new THREE.IcosahedronGeometry(1, 1), dustM, 0, 0, 0, false); m.userData.noInk = true; return m; }),
    drop: pool(70, () => { const m = mesh(new THREE.IcosahedronGeometry(1, 1), dropM, 0, 0, 0, false); m.userData.noInk = true; return m; }), conf: pool(160, () => { const m = mesh(new THREE.PlaneGeometry(0.16, 0.1), cfM[0], 0, 0, 0, false); m.userData.noInk = true; return m; }) };
  P.conf.forEach((m, i) => (m.material = cfM[i % 6]));
  const used = { plank: 0, dust: 0, drop: 0, conf: 0 };
  const resetFx = () => { for (const k in P) { P[k].forEach((m) => (m.visible = false)); used[k] = 0; } apples.forEach((a) => (a.visible = false)); };
  // age: seconds since the burst. o: { n, speed, up, spread (rad), dir (V), g, size, floor }
  function burst(kind, origin, age, seed = 1, o = {}) {
    if (age < 0) return; const r = rng(seed * 977 + 13), n = o.n ?? 12, G = o.g ?? 9.8, floor = o.floor ?? 0, list = P[kind];
    for (let i = 0; i < n; i++) { const m = list[used[kind]++]; if (!m) return; const a = r() * TAU, el = (o.up ?? 0.6) + (r() - 0.5) * (o.spread ?? 1.2), sp = (o.speed ?? 6) * (0.5 + r() * 0.8);
      const d = o.dir ? o.dir.clone().normalize() : V(Math.cos(a), 0, Math.sin(a)), side = V(-d.z, 0, d.x).multiplyScalar((r() - 0.5) * (o.fan ?? 1.4));
      const v = V(d.x + side.x, 0, d.z + side.z).normalize().multiplyScalar(Math.cos(el) * sp); v.y = Math.sin(el) * sp;
      const p = origin.clone().addScaledVector(v, age); p.y += -0.5 * G * age * age; m.visible = true;
      if (kind === "dust") { const k = age / (0.9 + r() * 0.6); if (k >= 1) { m.visible = false; continue; } const p2 = origin.clone().addScaledVector(v, (1 - Math.exp(-age * 3)) / 3); p2.y += k * 0.6; m.position.copy(p2); m.scale.setScalar((o.size ?? 0.6) * (0.4 + k * 1.3)); m.material.opacity = 1; m.visible = k < 0.85; continue; }
      if (kind === "conf") { const t2 = age, vy = v.y - G * 0.25 * t2; const pc = origin.clone().addScaledVector(V(v.x, 0, v.z), (1 - Math.exp(-t2 * 1.5)) / 1.5); pc.y += v.y * (1 - Math.exp(-t2 * 1.5)) / 1.5 - 0.9 * t2; pc.x += Math.sin(t2 * 3 + i) * 0.2; m.position.copy(pc); m.rotation.set(t2 * 7 + i, t2 * 5 + i * 2, t2 * 3); if (pc.y < floor) m.visible = false; continue; }
      if (p.y < floor) { p.y = floor + 0.04; } m.position.copy(p); const sp2 = p.y <= floor + 0.05 ? 0 : 1; m.rotation.set((age * 9 + i) * sp2 + i, (age * 7 + i * 2) * sp2, (age * 5) * sp2 + i * 0.5);
      if (kind === "drop") m.scale.setScalar((o.size ?? 0.1) * (0.6 + r() * 0.8)); else m.scale.setScalar(o.size ?? 1); }
  }

  // ---- moods: the painted sky, the sun's direction and colour
  const sunDir = new THREE.Vector3(); const skies = {};
  const MOODS = { gold: [0.95, 0.38, 0xffdcb0, 1.5, 0xfff4e8, 0.62, 0xf0d8bc], sunset: [0.95, 0.14, 0xffb070, 1.6, 0xffe0d0, 0.6, 0xf0b890] };
  let mood = null;
  function setMood(m, o = {}) {
    mood = m; const [az0, el, sc2, si, ac, ai, fog] = MOODS[m]; const az = az0 + (o.rot ?? 0);
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const key = m + az.toFixed(2); scene.background = skies[key] ||= paintedSky(m, { az: Math.atan2(sunDir.z, sunDir.x), el });
    sun.color.set(sc2); sun.intensity = o.sunI ?? si; amb.color.set(ac); amb.intensity = ai; scene.fog.color.set(fog); hemi.intensity = 0.2;
  }
  function focus(p, rad = 14) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 200); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const setIce = (on) => { const want = on ? iceT : woodT; if (courtM.map !== want) { courtM.map = want; courtM.needsUpdate = true; if (courtM.userData.toon) { courtM.userData.toon.map = want; courtM.userData.toon.needsUpdate = true; } } };
  const reset = () => { hoops.forEach((h) => h.reset()); stand.reset(); resetFx(); setIce(false); setBall("basket"); fountain.userData.water.position.y = 0.55; };
  const tick = (t) => { tower.userData.bell.rotation.z = Math.sin(t * 2.2) * 0.12; };
  setMood("gold"); focus(V(0, 0, 0));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.45, radius: 0.55, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, hemi, amb, setMood, focus, sunDir, tick, reset, FL, RIMY, court, hoops, stand, setSign, sign, signBoard, setScore, scoreboard, ball, setBall, BALLR, fountain, stalls, apples, houses, tower, burst, setIce, get mood() { return mood; } };
}
