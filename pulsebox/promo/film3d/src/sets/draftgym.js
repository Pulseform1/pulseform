// THE DRAFT: two places in the clean toon style.
//  1. The COMETS' school gym (createDraftGym): a honey maple court with orange keys and a comet in the centre circle,
//     two glass-backboard hoops, pull-out wooden bleachers full of families (their arms go up when they cheer), the
//     team bench on the near sideline with a water cooler, towels, a ball rack and a pair of crutches, a wall
//     scoreboard (HOME / GUEST, period, clock: live canvas), steel trusses with round hanging lamps, team pennants,
//     tall windows with afternoon sun, the GO COMETS mural, a trophy case and the double doors on the near wall.
//     Court: x -9..9 (the main hoop at x = +9, rim 3.05 m up), z -5..5. Bench at z = +6.1 facing -z.
//  2. Nate's living room at dusk (createDraftDen): a mustard couch on the back wall, a lap desk with the laptop (its
//     screen is a live canvas), a footstool piled with pillows for the cast, a lamp, a window with the evening sky,
//     posters, a shelf of little trophies, a bowl of popcorn, and the front door in the back-right corner (it swings
//     open). Room: x -4..4, z -3 (back wall) .. 3.5, couch seat at z = -2.05, seat height 0.46.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";
import { makeLaptop, keyboardTex } from "./owenhome.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (o) => new THREE.MeshBasicMaterial(o);
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r = 0.04, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const glow = (rgb, size, op = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.scale.setScalar(size); s.userData.noInk = true; return s; };
const FD = "'Luckiest Guy', Impact, sans-serif";
export const ORANGE = "#ff7a1a", NAVY = "#1e2a5a", HAWK = "#2f8cff";
export const HOOPX = 9, RIMY = 3.05;

// ------------------------------------------------------------------ textures
function courtTex() {
  const c = canvas(2048, 1408), g = c.getContext("2d"), r = rng(3), PX = 2048 / 22;   // 22 x 15 m of floor
  for (let i = 0; i < 88; i++) { const y = i * 16; let x = -((i * 173) % 300);
    while (x < 2048) { const w = 140 + r() * 220; g.fillStyle = ["#f0c27a", "#eab872", "#f4c886", "#e6b26a"][Math.floor(r() * 4)]; g.fillRect(x, y, w, 16); g.fillStyle = "rgba(150,90,30,.35)"; g.fillRect(x, y, 2, 16); x += w; }
    g.fillStyle = "rgba(150,90,30,.22)"; g.fillRect(0, y, 2048, 1); }
  const X = (m) => 1024 + m * PX, Z = (m) => 704 + m * PX;
  // the keys in team orange, the centre circle, the comet
  g.fillStyle = "rgba(255,122,26,.9)"; for (const sd of [-1, 1]) { const x0 = sd > 0 ? X(9 - 4.6) : X(-9); g.fillRect(x0, Z(-1.8), 4.6 * PX, 3.6 * PX); }
  g.fillStyle = "rgba(30,42,90,.85)"; g.beginPath(); g.arc(X(0), Z(0), 1.8 * PX, 0, TAU); g.fill();
  g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(X(0.35), Z(0), 0.7 * PX, 0, TAU); g.fill();
  g.fillStyle = "#ff7a1a"; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X(-0.1), Z(-0.55 + k * 0.4)); g.lineTo(X(-1.45), Z(-0.85 + k * 0.6)); g.lineTo(X(-0.1), Z(-0.3 + k * 0.4)); g.closePath(); g.fill(); }
  g.strokeStyle = "#ffffff"; g.lineWidth = 7;
  g.strokeRect(X(-9), Z(-5), 18 * PX, 10 * PX); g.beginPath(); g.moveTo(X(0), Z(-5)); g.lineTo(X(0), Z(5)); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 1.8 * PX, 0, TAU); g.stroke();
  for (const sd of [-1, 1]) { const x0 = sd > 0 ? X(9 - 4.6) : X(-9); g.strokeRect(x0, Z(-1.8), 4.6 * PX, 3.6 * PX);
    g.beginPath(); g.arc(sd > 0 ? X(9 - 4.6) : X(-9 + 4.6), Z(0), 1.8 * PX, sd > 0 ? Math.PI / 2 : -Math.PI / 2, sd > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke();
    g.beginPath(); g.arc(sd > 0 ? X(9 - 1.2) : X(-9 + 1.2), Z(0), 6.0 * PX, sd > 0 ? Math.PI * 0.6 : -Math.PI * 0.4, sd > 0 ? Math.PI * 1.4 : Math.PI * 0.4); g.stroke(); }
  g.font = `110px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "rgba(30,42,90,.8)"; g.fillText("COMETS", X(0), Z(3.9));
  return ctex(c);
}
function wallTex(top, bot, stripe) {
  const c = canvas(64, 512), g = c.getContext("2d"); g.fillStyle = top; g.fillRect(0, 0, 64, 300); g.fillStyle = stripe; g.fillRect(0, 300, 64, 40); g.fillStyle = bot; g.fillRect(0, 340, 64, 172);
  g.fillStyle = "rgba(0,0,0,.06)"; for (let y = 0; y < 300; y += 24) g.fillRect(0, y, 64, 2); return ctex(c);
}
function muralTex() {
  const c = canvas(1600, 500), g = c.getContext("2d"); g.fillStyle = NAVY; rr(g, 0, 0, 1600, 500, 40); g.fill();
  g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(1300, 250, 140, 0, TAU); g.fill(); g.fillStyle = ORANGE; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(1180, 150 + k * 66); g.lineTo(760, 90 + k * 110); g.lineTo(1180, 200 + k * 66); g.closePath(); g.fill(); }
  g.font = `190px ${FD}`; g.textAlign = "left"; g.textBaseline = "middle"; g.lineWidth = 22; g.lineJoin = "round"; g.strokeStyle = "#141018"; g.strokeText("GO COMETS!", 70, 262); g.fillStyle = "#ffffff"; g.fillText("GO COMETS!", 70, 262);
  return ctex(c);
}
function pennantTex(col, txt) {
  const c = canvas(256, 384), g = c.getContext("2d"); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 0); g.lineTo(256, 300); g.lineTo(128, 384); g.lineTo(0, 300); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.9)"; g.fillRect(0, 0, 256, 26); g.font = `92px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText(txt, 128, 170); return ctex(c);
}
function windowTex() {
  const c = canvas(256, 512), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#8ad0ff"); gr.addColorStop(1, "#fff0d0"); g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.ellipse(90, 160, 70, 22, 0, 0, TAU); g.fill(); g.fillStyle = "#6aa86a"; g.beginPath(); g.arc(60, 520, 120, 0, TAU); g.arc(210, 540, 110, 0, TAU); g.fill();
  g.strokeStyle = "#e8e4dc"; g.lineWidth = 14; g.strokeRect(0, 0, 256, 512); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 512); g.moveTo(0, 256); g.lineTo(256, 256); g.stroke(); return ctex(c);
}
export function ballTex() {
  const c = canvas(512, 256), g = c.getContext("2d"); g.fillStyle = "#f07a24"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#3a1a08"; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); for (const x of [128, 384]) { g.moveTo(x, 0); g.lineTo(x, 256); } g.stroke();
  for (const x of [0, 256, 512]) { g.beginPath(); g.ellipse(x, 128, 70, 128, 0, 0, TAU); g.stroke(); } return ctex(c);
}
// the scoreboard face: HOME | period | GUEST, the clock under it (orange LED digits)
function drawBoard(g, s) {
  g.fillStyle = "#14161e"; g.fillRect(0, 0, 1024, 512); g.fillStyle = "#23262f"; rr(g, 16, 16, 992, 480, 26); g.fill();
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `64px ${FD}`; g.fillStyle = "#ffffff"; g.fillText(s.home || "COMETS", 230, 84); g.fillText(s.guest || "HAWKS", 794, 84);
  const dig = (txt, x, y, px, col) => { g.font = `900 ${px}px 'Chakra Petch', monospace`; g.fillStyle = "rgba(255,255,255,.05)"; g.fillText("88".slice(0, txt.length), x, y); g.save(); g.shadowColor = col; g.shadowBlur = 24; g.fillStyle = col; g.fillText(txt, x, y); g.restore(); };
  for (const [x, v, hot] of [[230, s.h, s.hotH], [794, s.g, s.hotG]]) { g.fillStyle = "#0a0b10"; rr(g, x - 170, 130, 340, 200, 18); g.fill(); dig(String(v), x, 236, 190, hot ? "#ffd23f" : "#ff5a2a"); }
  g.fillStyle = "#0a0b10"; rr(g, 412, 130, 200, 120, 14); g.fill(); g.font = `32px ${FD}`; g.fillStyle = "#9fb0d0"; g.fillText("PERIOD", 512, 112); dig(String(s.per ?? 4), 512, 194, 100, "#3ddc84");
  g.fillStyle = "#0a0b10"; rr(g, 332, 354, 360, 130, 16); g.fill(); dig(s.clock || "0:04", 512, 424, 110, s.clockC || "#ff5a2a");
}

export function createDraftGym() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 200);
  scene.background = new THREE.Color("#f6e6cc"); scene.fog = new THREE.Fog(0xf6e6cc, 26, 60);
  const sunDir = V(-0.35, 0.8, 0.5).normalize();
  const sun = new THREE.DirectionalLight(0xfff0dc, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 60; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sun.position.copy(sunDir.clone().multiplyScalar(25)); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xfff6ea, 0xc8905a, 1.05), amb = new THREE.AmbientLight(0xffeedd, 0.35); scene.add(hemi, amb);
  const fillL = new THREE.DirectionalLight(0xd8e4ff, 0.5); fillL.position.set(8, 6, 10); scene.add(fillL);

  // floor, walls, ceiling
  const floor = mesh(new THREE.PlaneGeometry(22, 15), std("#ffffff", 0.32, { map: courtTex() }), 0, 0, 0, false); floor.rotation.x = -Math.PI / 2; floor.userData.noInk = true; scene.add(floor);
  const apron = mesh(new THREE.PlaneGeometry(40, 30), std("#d89a58", 0.5), 0, -0.01, 0, false); apron.rotation.x = -Math.PI / 2; apron.userData.noInk = true; scene.add(apron);
  const wt = wallTex("#f6ead6", "#2a3a72", ORANGE), wm = std("#ffffff", 0.85, { map: wt });
  const far = mesh(new THREE.PlaneGeometry(30, 11), wm, 0, 5.5, -11.2, false); far.userData.noInk = true; scene.add(far);
  const near = mesh(new THREE.PlaneGeometry(30, 11), wm, 0, 5.5, 12, false); near.rotation.y = Math.PI; near.userData.noInk = true; scene.add(near);
  for (const sd of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(25, 11), wm, sd * 13.5, 5.5, 0.4, false); w.rotation.y = -sd * Math.PI / 2; w.userData.noInk = true; scene.add(w); }
  const ceil = mesh(new THREE.PlaneGeometry(30, 25), std("#e8dcc8", 0.9), 0, 10, 0.4, false); ceil.rotation.x = Math.PI / 2; ceil.userData.noInk = true; scene.add(ceil);
  // tall windows high on the far wall and the side walls, with soft sun shafts
  const winM = basic({ map: windowTex(), toneMapped: false, fog: false });
  for (let i = 0; i < 6; i++) { const w = mesh(new THREE.PlaneGeometry(1.6, 3.2), winM, -10 + i * 4, 7.9, -11.15, false); w.userData.noInk = true; scene.add(w); }
  for (let i = 0; i < 3; i++) { const w = mesh(new THREE.PlaneGeometry(1.6, 3.2), winM, 13.45, 7.9, -7 + i * 5, false); w.rotation.y = -Math.PI / 2; w.userData.noInk = true; scene.add(w); }
  // trusses and hanging lamps
  const steel = std("#2a3a72", 0.5, { metalness: 0.3 });
  for (let i = 0; i < 5; i++) { const x = -10 + i * 5; scene.add(mesh(new THREE.BoxGeometry(0.22, 0.4, 21), steel, x, 9.6, -1)); for (let k = 0; k < 6; k++) { const z = -10 + k * 3.6; const d = mesh(new THREE.BoxGeometry(0.08, 0.08, 3.8), steel, x, 9.25, z); d.rotation.x = k % 2 ? 0.2 : -0.2; scene.add(d); } }
  const lampM = basic({ color: "#fff8e0", toneMapped: false });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const x = -7.5 + i * 5, z = -7 + k * 5; scene.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), std("#333"), x, 8.9, z)); const sh = mesh(new THREE.CylinderGeometry(0.25, 0.6, 0.45, 18, 1, true), std("#3a4a7a", 0.5, { side: THREE.DoubleSide }), x, 8.0, z); scene.add(sh); const b = mesh(new THREE.CircleGeometry(0.5, 18), lampM, x, 7.78, z, false); b.rotation.x = Math.PI / 2; b.userData.noInk = true; scene.add(b); }
  // pennants from the rafters
  const pens = []; [["#ff7a1a", "'19"], ["#2a3a72", "'21"], ["#ff7a1a", "'22"], ["#ffd23f", "'24"]].forEach(([col, txt], i) => { const p = mesh(new THREE.PlaneGeometry(1.1, 1.65), std("#ffffff", 0.8, { map: pennantTex(col, txt), transparent: true, side: THREE.DoubleSide, alphaTest: 0.5 }), -6 + i * 4, 7.4, -10.6, false); p.userData.noInk = true; scene.add(p); pens.push(p); });
  // the far wall scoreboard (a live canvas)
  const bc = canvas(1024, 512), bg = bc.getContext("2d"), bT = ctex(bc); let bKey = "";
  const board = new THREE.Group(); board.position.set(0, 6.0, -11.0); scene.add(board);
  board.add(mesh(rbox(4.6, 2.4, 0.3, 0.08), std("#1a1c24", 0.5), 0, 0, 0));
  const bFace = mesh(new THREE.PlaneGeometry(4.3, 2.15), basic({ map: bT, toneMapped: false }), 0, 0, 0.16, false); bFace.userData.noInk = true; board.add(bFace);
  const setBoard = (s) => { const k = JSON.stringify(s); if (k === bKey) return; bKey = k; drawBoard(bg, s); bT.needsUpdate = true; }; setBoard({ h: 0, g: 0, per: 1, clock: "8:00" });

  // the bleachers on the far side (five tiers) with families
  const wood = std("#c8884a", 0.55), woodD = std("#9a6232", 0.6);
  for (let row = 0; row < 5; row++) { const y = 0.45 + row * 0.5, z = -6.6 - row * 0.85; scene.add(mesh(new THREE.BoxGeometry(24, 0.12, 0.55), wood, 0, y, z)); scene.add(mesh(new THREE.BoxGeometry(24, y, 0.3), woodD, 0, y / 2, z - 0.35)); }
  const CROWD = [ORANGE, "#2a3a72", "#ffd23f", "#e8e8e8", "#ff5fa2", "#3ddc84", "#9a6aff", "#29a8ff"], SK = ["#f0c8a0", "#c88a5a", "#8a5a3a", "#ffe0c0", "#e0a878", "#6a4028"];
  const NF = 5 * 30, bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.17, 0.26, 4, 10), std("#ffffff", 0.7), NF), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.155, 14, 10), std("#ffffff", 0.7), NF);
  const arms = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.045, 0.24, 3, 6), std("#ffffff", 0.7), NF * 2); [bodies, heads, arms].forEach((m) => { m.castShadow = false; scene.add(m); });
  const fans = []; { const r = rng(8); let i = 0; for (let row = 0; row < 5; row++) for (let k = 0; k < 30; k++, i++) { const x = -11 + k * 0.76 + (row % 2) * 0.35 + (r() - 0.5) * 0.15, y = 0.85 + row * 0.5, z = -6.55 - row * 0.85; const on = r() > 0.22;
    fans.push({ x, y, z, on, ph: r() * TAU, cheer: r() > 0.3 }); const col = new THREE.Color(CROWD[Math.floor(r() * CROWD.length)]), sk = new THREE.Color(SK[Math.floor(r() * SK.length)]);
    bodies.setColorAt(i, col); heads.setColorAt(i, sk); arms.setColorAt(i * 2, sk); arms.setColorAt(i * 2 + 1, sk); } }

  // the hoops: stanchion behind the baseline, arm, glass board, orange rim, white net
  const nets = [];
  for (const sd of [-1, 1]) { const g = new THREE.Group(); scene.add(g); const hx = sd * HOOPX;
    g.add(mesh(rbox(1.0, 1.0, 1.4, 0.1), std(NAVY, 0.6), hx + sd * 2.0, 0.5, 0)); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 12), std("#5a6070", 0.4, { metalness: 0.5 }), hx + sd * 2.0, 2.2, 0));
    const pad = mesh(rbox(0.5, 1.6, 0.5, 0.08), std(ORANGE, 0.6), hx + sd * 2.0, 0.8, 0); g.add(pad);
    const arm = mesh(new THREE.BoxGeometry(1.7, 0.14, 0.14), std("#5a6070", 0.4, { metalness: 0.5 }), hx + sd * 1.2, 3.75, 0); arm.rotation.z = sd * 0.25; g.add(arm);
    const bb = new THREE.Group(); bb.position.set(hx + sd * 0.42, 3.5, 0); g.add(bb);
    const glass = mesh(new THREE.BoxGeometry(0.05, 1.05, 1.8), std("#dcefff", 0.1, { transparent: true, opacity: 0.45 }), 0, 0, 0, false); glass.userData.noInk = true; bb.add(glass);
    const fr = std("#f4f6fa", 0.4); for (const y of [0.53, -0.53]) bb.add(mesh(new THREE.BoxGeometry(0.07, 0.06, 1.86), fr, 0, y, 0)); for (const z of [-0.9, 0.9]) bb.add(mesh(new THREE.BoxGeometry(0.07, 1.1, 0.06), fr, 0, 0, z));
    const sqM = std(ORANGE, 0.5); for (const [h, y, z, w] of [[0.04, -0.1, 0, 0.6], [0.04, -0.46, 0, 0.6], [0.4, -0.28, -0.29, 0.04], [0.4, -0.28, 0.29, 0.04]]) bb.add(mesh(new THREE.BoxGeometry(0.06, h, w), sqM, -sd * 0.03, y, z, false));
    const rim = mesh(new THREE.TorusGeometry(0.23, 0.022, 10, 32), std("#ff5a1a", 0.4, { emissive: "#7a2000", emissiveIntensity: 0.3 }), hx, RIMY, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.04, 0.12), std("#ff5a1a", 0.4), hx + sd * 0.3, RIMY, 0));
    const N = 12, pos = new Float32Array(N * 2 * 3 + N * 4 * 3), ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const net = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false })); net.position.set(hx, RIMY, 0); net.userData.noInk = true; g.add(net);
    nets.push({ set(k, t) { const sw = Math.sin(t * 30) * 0.05 * k, drop = 0.1 * k; let o = 0; const top = 0.23, bot = 0.13, len = 0.42 + drop;
      for (let i = 0; i < N; i++) { const a = i / N * TAU; pos.set([Math.cos(a) * top, 0, Math.sin(a) * top, Math.cos(a) * bot + sw, -len, Math.sin(a) * bot], o); o += 6; }
      for (const f of [0.35, 0.7]) for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, r0 = lerp(top, bot, f); pos.set([Math.cos(a0) * r0 + sw * f, -len * f, Math.sin(a0) * r0, Math.cos(a1) * r0 + sw * f, -len * f, Math.sin(a1) * r0], o); o += 6; }
      ng.attributes.position.needsUpdate = true; } });
    nets[nets.length - 1].set(0, 0); }

  // the near wall: GO COMETS mural, a trophy case, the double doors, a drinking fountain
  const mural = mesh(new THREE.PlaneGeometry(8, 2.5), basic({ map: muralTex(), toneMapped: false, transparent: true }), -2, 5.2, 11.95, false); mural.rotation.y = Math.PI; mural.userData.noInk = true; scene.add(mural);
  const tcase = new THREE.Group(); tcase.position.set(5.5, 0, 11.6); scene.add(tcase); tcase.add(mesh(rbox(3, 2.2, 0.7, 0.06), std("#8a5a32", 0.5), 0, 1.1, 0));
  tcase.add(mesh(new THREE.BoxGeometry(2.7, 1.5, 0.05), std("#dcefff", 0.1, { transparent: true, opacity: 0.35 }), 0, 1.35, -0.36, false)); const gold = std("#ffcf3a", 0.3, { metalness: 0.6 });
  for (let i = 0; i < 5; i++) { const x = -1.0 + i * 0.5, h = 0.3 + (i % 3) * 0.12; tcase.add(mesh(new THREE.CylinderGeometry(0.06, 0.09, h, 10), gold, x, 0.75 + h / 2, -0.05)); tcase.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), gold, x, 0.82 + h, -0.05)); }
  const doorM = std("#2a3a72", 0.5); for (const dx of [-0.62, 0.62]) { scene.add(mesh(rbox(1.2, 2.4, 0.1, 0.03), doorM, -8.5 + dx, 1.2, 11.92)); scene.add(mesh(new THREE.BoxGeometry(0.5, 0.6, 0.02), std("#dcefff", 0.1), -8.5 + dx, 1.7, 11.86, false)); }
  scene.add(mesh(rbox(2.7, 0.2, 0.2, 0.05), std("#f4f0e6", 0.5), -8.5, 2.5, 11.9));

  // the bench: a long wooden bench, the water cooler, towels, a ball rack, the crutches
  const bench = new THREE.Group(); bench.position.set(0, 0, 6.1); scene.add(bench);
  bench.add(mesh(rbox(7.5, 0.1, 0.5, 0.03), wood, 0, 0.44, 0)); for (const x of [-3.4, -1.2, 1.2, 3.4]) bench.add(mesh(new THREE.BoxGeometry(0.08, 0.44, 0.4), std("#5a6070", 0.4, { metalness: 0.5 }), x, 0.22, 0));
  const cooler = new THREE.Group(); cooler.position.set(4.6, 0, 0.1); bench.add(cooler); cooler.add(mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), std("#5a6070", 0.5), 0, 0.25, 0)); cooler.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.55, 20), std(ORANGE, 0.5), 0, 0.78, 0)); cooler.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), std("#ffffff", 0.5), 0, 1.07, 0));
  cooler.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 0.1), std("#ffffff"), 0, 0.6, 0.3));
  const towelM = std("#ffffff", 0.9); [-2.6, -0.4, 2.2].forEach((x) => bench.add(mesh(rbox(0.45, 0.04, 0.3, 0.015), towelM, x, 0.51, 0.02)));
  const rack = new THREE.Group(); rack.position.set(-4.7, 0, 0.2); bench.add(rack); rack.add(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), std("#3a3e48", 0.5), 0, 0.4, 0)); rack.add(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), std("#3a3e48", 0.5), 0, 0.85, 0));
  for (const x of [-0.4, 0.4]) for (const z of [-0.22, 0.22]) rack.add(mesh(new THREE.BoxGeometry(0.04, 1.0, 0.04), std("#3a3e48", 0.5), x, 0.5, z));
  const ballM = std("#ffffff", 0.55, { map: ballTex() }); for (let i = 0; i < 6; i++) rack.add(mesh(new THREE.SphereGeometry(0.12, 18, 12), ballM, -0.28 + (i % 3) * 0.28, (i < 3 ? 0.54 : 0.99), 0));
  // the crutches (grey aluminium with black pads), leaned against the bench (placed per shot)
  const crutches = new THREE.Group(); scene.add(crutches); const al = std("#b8bec8", 0.35, { metalness: 0.6 }), padM = std("#2a2a30", 0.8);
  for (const dz of [-0.08, 0.08]) { const c = new THREE.Group(); c.position.z = dz; crutches.add(c); for (const dx of [-0.05, 0.05]) { const r = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.85, 8), al, dx, 0.82, 0); r.rotation.z = -dx * 0.6; c.add(r); }
    c.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 8), al, 0, 0.25, 0)); c.add(mesh(rbox(0.2, 0.05, 0.06, 0.02), padM, 0, 1.24, 0)); c.add(mesh(rbox(0.1, 0.035, 0.035, 0.012), padM, 0, 0.7, 0)); }
  crutches.position.set(-1.7, 0, 6.42); crutches.rotation.z = 0.18;

  // the game ball and its shadow
  const ball = mesh(new THREE.SphereGeometry(0.12, 28, 20), ballM, 0, 1, 0); scene.add(ball);
  const bShadow = mesh(new THREE.CircleGeometry(0.13, 20), basic({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), 0, 0.012, 0, false); bShadow.rotation.x = -Math.PI / 2; bShadow.userData.noInk = true; scene.add(bShadow);

  function focus(p, rad = 12) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 25); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const set = { scene, camera, exposure: 1.0, bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 }, post: {}, sunDir };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1), zero = V(0, 0, 0);
  return { ...set, set, sun, focus, ball, bShadow, nets, board, setBoard, crutches, bench, cooler, pens,
    // o: { cheer (0..1 families jump up, arms up), ball: { p: Vector3 | null, spin }, net: [kLeft, kRight] }
    update(t, o = {}) {
      let i = 0; fans.forEach((f) => { const ch = (o.cheer || 0) * (f.cheer ? 1 : 0.4), hop = ch ? Math.abs(Math.sin(t * 11 + f.ph)) * 0.16 * ch : Math.sin(t * 1.7 + f.ph) * 0.012, sc2 = f.on ? one : zero;
        m4.compose(V(f.x, f.y + hop, f.z), q.identity(), sc2); bodies.setMatrixAt(i, m4); m4.compose(V(f.x, f.y + 0.37 + hop, f.z), q.identity(), sc2); heads.setMatrixAt(i, m4);
        for (const sd of [-1, 1]) { const up = ch > 0.3; q.setFromEuler(e.set(0, 0, up ? sd * (0.3 + Math.sin(t * 9 + f.ph) * 0.15) : sd * 2.9)); m4.compose(V(f.x + sd * 0.2, f.y + (up ? 0.52 : 0.05) + hop, f.z + 0.05), q, sc2); arms.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), m4); } i++; });
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true;
      if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
      pens.forEach((p, k) => (p.rotation.y = Math.sin(t * 0.8 + k) * 0.08));
      const b = o.ball; ball.visible = bShadow.visible = !!(b && b.p);
      if (ball.visible) { ball.position.copy(b.p); ball.rotation.set(0.3, 0, -(b.spin ?? t * 6)); bShadow.position.set(b.p.x, 0.012, b.p.z); const hk = clamp(1 - b.p.y / 5, 0.3, 1); bShadow.scale.setScalar(hk); bShadow.material.opacity = 0.3 * hk; }
      nets.forEach((n, k) => n.set((o.net || [0, 0])[k] || 0, t));
    },
  };
}

// ------------------------------------------------------------------ the living room
function denWall() {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#7fc4b8"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,.12)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 26, 512); const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 1.5); return t;
}
function denFloor() {
  const c = canvas(1024, 1024), g = c.getContext("2d"), r = rng(4);
  for (let i = 0; i < 16; i++) { const y = i * 64; let x = -((i * 211) % 400); while (x < 1024) { const w = 240 + r() * 260; g.fillStyle = ["#c98a52", "#c0824a", "#d0925a", "#b97a44"][Math.floor(r() * 4)]; g.fillRect(x, y, w, 64); g.fillStyle = "rgba(90,45,15,.4)"; g.fillRect(x, y, 3, 64); x += w; } g.fillStyle = "rgba(90,45,15,.35)"; g.fillRect(0, y, 1024, 3); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
}
function rugTex() {
  const c = canvas(1024, 640), g = c.getContext("2d"); g.fillStyle = NAVY; rr(g, 0, 0, 1024, 640, 200); g.fill(); g.fillStyle = "#f4ead4"; rr(g, 36, 36, 952, 568, 170); g.fill(); g.fillStyle = ORANGE; rr(g, 80, 80, 864, 480, 140); g.fill();
  g.fillStyle = "#ffd23f"; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(200 + i * 105, 320, 26, 0, TAU); g.fill(); } return ctex(c);
}
function duskTex() {
  const c = canvas(512, 512), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#3a4a9a"); gr.addColorStop(0.55, "#c87aa8"); gr.addColorStop(1, "#ffb070"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#fff6d0"; for (let i = 0; i < 18; i++) { g.globalAlpha = 0.7; g.fillRect((i * 97) % 512, (i * 53) % 200, 3, 3); } g.globalAlpha = 1;
  g.fillStyle = "#2a3058"; for (let i = 0; i < 6; i++) { const x = i * 92, h = 120 + ((i * 37) % 90); g.fillRect(x, 512 - h, 80, h); g.fillStyle = "#ffd88a"; for (let k = 0; k < 4; k++) g.fillRect(x + 14 + (k % 2) * 32, 512 - h + 20 + Math.floor(k / 2) * 40, 16, 20); g.fillStyle = "#2a3058"; }
  return ctex(c);
}
function posterTex(kind) {
  const c = canvas(384, 512), g = c.getContext("2d");
  if (kind === 0) { g.fillStyle = ORANGE; g.fillRect(0, 0, 384, 512); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(192, 220, 110, 0, TAU); g.fill(); g.strokeStyle = "#5a2a0a"; g.lineWidth = 10; g.beginPath(); g.arc(192, 220, 110, 0, TAU); g.moveTo(82, 220); g.lineTo(302, 220); g.moveTo(192, 110); g.lineTo(192, 330); g.stroke();
    g.font = `76px ${FD}`; g.textAlign = "center"; g.fillStyle = "#ffffff"; g.fillText("HOOPS", 192, 440); }
  else { g.fillStyle = NAVY; g.fillRect(0, 0, 384, 512); g.fillStyle = ORANGE; g.font = `120px ${FD}`; g.textAlign = "center"; g.fillText("#7", 192, 250); g.fillStyle = "#ffffff"; g.font = `52px ${FD}`; g.fillText("COMETS", 192, 380); }
  return ctex(c);
}

export function createDraftDen() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 100);
  scene.background = new THREE.Color("#2a3058"); scene.fog = new THREE.Fog(0x3a3a5a, 14, 40);
  const sunDir = V(0.5, 0.8, 0.45).normalize();
  const sun = new THREE.DirectionalLight(0xffd8a8, 1.15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.near = 0.5; sc.far = 30; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sun.position.copy(sunDir.clone().multiplyScalar(12)); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffe8d0, 0x6a5a8a, 0.9), amb = new THREE.AmbientLight(0xfff0e0, 0.3); scene.add(hemi, amb);
  const lampL = new THREE.PointLight(0xffc880, 5, 6, 1.6); lampL.position.set(-2.3, 1.45, -2.2); scene.add(lampL);

  const floor = mesh(new THREE.PlaneGeometry(9, 8), std("#ffffff", 0.45, { map: denFloor() }), 0, 0, 0.25, false); floor.rotation.x = -Math.PI / 2; floor.userData.noInk = true; scene.add(floor);
  const rug = mesh(new THREE.PlaneGeometry(4.2, 2.6), std("#ffffff", 0.9, { map: rugTex() }), 0.2, 0.006, -0.4, false); rug.rotation.x = -Math.PI / 2; rug.userData.noInk = true; scene.add(rug);
  const wm = std("#ffffff", 0.9, { map: denWall() });
  const back = mesh(new THREE.PlaneGeometry(9, 3.2), wm, 0, 1.6, -3, false); back.userData.noInk = true; scene.add(back);
  for (const sd of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(7, 3.2), wm, sd * 4.2, 1.6, 0.5, false); w.rotation.y = -sd * Math.PI / 2; w.userData.noInk = true; scene.add(w); }
  const wains = std("#f4ecda", 0.7); scene.add(mesh(new THREE.BoxGeometry(8.4, 0.9, 0.05), wains, 0, 0.45, -2.97)); scene.add(mesh(new THREE.BoxGeometry(8.4, 0.06, 0.09), std("#ffffff", 0.6), 0, 0.92, -2.95));
  // the window (dusk outside) behind the couch, a little to the left
  const win = new THREE.Group(); win.position.set(-1.1, 1.85, -2.98); scene.add(win);
  const wv = mesh(new THREE.PlaneGeometry(1.5, 1.1), basic({ map: duskTex(), toneMapped: false, fog: false }), 0, 0, 0.01, false); wv.userData.noInk = true; win.add(wv);
  const frM = std("#ffffff", 0.5); for (const [w, h, x, y] of [[1.66, 0.08, 0, 0.59], [1.66, 0.08, 0, -0.59], [0.08, 1.26, -0.79, 0], [0.08, 1.26, 0.79, 0], [0.05, 1.1, 0, 0], [1.5, 0.05, 0, 0]]) win.add(mesh(new THREE.BoxGeometry(w, h, 0.06), frM, x, y, 0.03));
  win.add(mesh(new THREE.BoxGeometry(1.8, 0.06, 0.18), frM, 0, -0.62, 0.08));
  // posters and a shelf of little trophies
  [[1.6, 1.95, 0], [2.4, 1.75, 1]].forEach(([x, y, k]) => { const p = mesh(new THREE.PlaneGeometry(0.6, 0.8), basic({ map: posterTex(k), toneMapped: true }), x, y, -2.97, false); p.userData.noInk = true; scene.add(p); });
  const shelf = mesh(new THREE.BoxGeometry(1.4, 0.05, 0.25), std("#8a5a32", 0.6), -3.0, 1.9, -2.85); scene.add(shelf); const gold = std("#ffcf3a", 0.3, { metalness: 0.6 });
  for (let i = 0; i < 4; i++) { const x = -3.5 + i * 0.32; scene.add(mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.16, 10), gold, x, 2.0, -2.85)); scene.add(mesh(new THREE.SphereGeometry(0.065, 10, 8), gold, x, 2.12, -2.85)); }
  // the couch
  const couch = new THREE.Group(); couch.position.set(0, 0, -2.25); scene.add(couch); const cm = std("#e8a830", 0.85), cm2 = std("#d89420", 0.85);
  couch.add(mesh(rbox(2.6, 0.32, 0.95, 0.1), cm2, 0, 0.22, 0.05)); couch.add(mesh(rbox(2.6, 0.75, 0.3, 0.12), cm, 0, 0.7, -0.38));
  for (const x of [-0.62, 0.62]) couch.add(mesh(rbox(1.2, 0.16, 0.78, 0.08), cm, x, 0.43, 0.12)); for (const sd of [-1, 1]) couch.add(mesh(rbox(0.26, 0.62, 0.95, 0.1), cm, sd * 1.36, 0.4, 0.05));
  for (const sd of [-1, 1]) { const pl = mesh(rbox(0.42, 0.38, 0.14, 0.07), std(sd > 0 ? NAVY : ORANGE, 0.9), sd * 1.0, 0.72, -0.15); pl.rotation.z = sd * 0.2; couch.add(pl); }
  // side table and lamp
  scene.add(mesh(rbox(0.5, 0.55, 0.5, 0.03), std("#8a5a32", 0.6), -1.95, 0.275, -2.3)); const lampBase = mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.5, 14), std("#f4ecda", 0.5), -1.95, 0.8, -2.3); scene.add(lampBase);
  const shade = mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.32, 20, 1, true), std("#fff2d0", 0.8, { side: THREE.DoubleSide, emissive: "#ffcf80", emissiveIntensity: 0.6 }), -1.95, 1.2, -2.3); scene.add(shade);
  const lg = glow("255,200,120", 1.4, 0.5); lg.position.set(-1.95, 1.2, -2.25); scene.add(lg);
  // the footstool with a pile of pillows (for the cast; placed per shot)
  const stool = new THREE.Group(); scene.add(stool); stool.add(mesh(rbox(0.6, 0.3, 0.5, 0.08), std(NAVY, 0.8), 0, 0.15, 0)); stool.add(mesh(rbox(0.5, 0.12, 0.42, 0.06), std("#f4ecda", 0.9), 0, 0.36, 0)); stool.add(mesh(rbox(0.44, 0.1, 0.36, 0.05), std(ORANGE, 0.9), 0.02, 0.46, 0));
  // the lap desk and the laptop (screen = a live canvas, the keyboard canvas)
  const scrC = canvas(1280, 800), scrT = ctex(scrC); const kb = keyboardTex(), kbT = ctex(kb.canvas);
  const desk = new THREE.Group(); scene.add(desk); desk.add(mesh(rbox(0.72, 0.035, 0.46, 0.012), std("#c8945a", 0.6), 0, 0, 0)); for (const sd of [-1, 1]) desk.add(mesh(new THREE.BoxGeometry(0.03, 0.12, 0.42), std("#a8743a", 0.6), sd * 0.33, -0.07, 0));
  const laptop = makeLaptop(scrT, kbT); laptop.scale.setScalar(0.85); laptop.position.set(0, 0.018, 0); laptop.rotation.y = Math.PI; desk.add(laptop);
  const lapL = new THREE.PointLight(0x9fc4ff, 0, 2.5, 1.6); scene.add(lapL);
  // the coffee table with a popcorn bowl and a basketball on the floor
  const table = new THREE.Group(); table.position.set(0.9, 0, -0.6); scene.add(table); table.add(mesh(rbox(1.1, 0.06, 0.6, 0.02), std("#8a5a32", 0.6), 0, 0.42, 0)); for (const x of [-0.48, 0.48]) for (const z of [-0.24, 0.24]) table.add(mesh(new THREE.BoxGeometry(0.05, 0.4, 0.05), std("#6a4224", 0.6), x, 0.2, z));
  table.add(mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.12, 18), std("#e8343a", 0.5), -0.2, 0.51, 0)); for (let i = 0; i < 9; i++) table.add(mesh(new THREE.SphereGeometry(0.04, 8, 6), std("#fff6dc", 0.9), -0.2 + Math.cos(i * 2.4) * 0.08, 0.58 + (i % 3) * 0.015, Math.sin(i * 2.4) * 0.08));
  const hball = mesh(new THREE.SphereGeometry(0.12, 24, 16), std("#ffffff", 0.55, { map: ballTex() }), 2.2, 0.12, 0.4); scene.add(hball);
  // the front door, back-right corner (hinged on its right edge; open: 0..1)
  const doorG = new THREE.Group(); doorG.position.set(3.55, 0, -2.95); scene.add(doorG);
  const door = mesh(rbox(1.0, 2.15, 0.06, 0.02), std("#c84a3a", 0.6), -0.5, 1.075, 0); doorG.add(door); door.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), std("#ffd23f", 0.3, { metalness: 0.6 }), -0.4, 0, 0.05));
  for (const [x, y] of [[-0.25, 0.45], [0.25, 0.45], [-0.25, -0.35], [0.25, -0.35]]) door.add(mesh(rbox(0.36, 0.6, 0.03, 0.02), std("#b8402f", 0.6), x, y, 0.03));
  const frameM = std("#ffffff", 0.5); scene.add(mesh(new THREE.BoxGeometry(0.08, 2.25, 0.1), frameM, 2.48, 1.12, -2.95)); scene.add(mesh(new THREE.BoxGeometry(0.08, 2.25, 0.1), frameM, 3.6, 1.12, -2.95)); scene.add(mesh(new THREE.BoxGeometry(1.2, 0.08, 0.1), frameM, 3.04, 2.24, -2.95));
  const porch = mesh(new THREE.PlaneGeometry(1.05, 2.15), basic({ color: "#3a4a8a", fog: false }), 3.03, 1.075, -3.0, false); porch.userData.noInk = true; scene.add(porch);
  const porchL = glow("255,220,160", 1.2, 0.6); porchL.position.set(3.03, 2.0, -3.1); scene.add(porchL);

  function focus(p, rad = 5) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 12); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const set = { scene, camera, exposure: 1.0, bloom: { strength: 0.4, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, sun, focus, couch, stool, desk, laptop, scrC, scrT, lapL, doorG, table, hball, lampL,
    // o: { door: 0..1 open, glow: laptop light 0..1 }
    update(t, o = {}) { doorG.rotation.y = (o.door || 0) * 1.6; lapL.intensity = 2.2 * (o.glow ?? 1); const p = laptop.getWorldPosition(V(0, 0, 0)); lapL.position.copy(p).add(V(0, 0.35, 0.35)); scrT.needsUpdate = true; },
  };
}
