// NEON ARCADE: the world of "Last Ball". A bright toon arcade at night (a cosmic carpet, violet walls with neon strips,
// a row of glowing cabinets down each side, a big FLIP FRENZY neon on the back wall) round one pinball machine: the
// Flip Frenzy table (flip-frenzy.js) built in 3D at S metres per game unit, on the game's own geometry: the dome and walls
// as cyan neon tubes (SEG), the two pink slingshots (KICK), the posts between the three top lanes A B C, the three pop
// bumpers with their "100" caps, the bank of three orange drop targets on the left, the saucer on the right with its two
// lock lights and its SAUCER / LOCK / JACKPOT label, the two pink flippers, the cyan plunger in the shooter lane and the
// chrome balls. The playfield art itself (the dark gradient, the faint grid, the twinkling stars, the big faded logo, the
// lane lights, BALL SAVE) is the game's own drawing, redrawn every frame onto the table. The backbox shows the game's
// score panel (SCORE, BALL n / 3, MULTIPLIER nX, BEST, MULTIBALL!).
// Game (x, y) maps onto the tilted playfield: local (X, Z) = ((x - 640) * S, (y - 700) * S); y = 740 is the player's end.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvas, ctex, V, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
export const S = 0.0017, BR = 9, TILT = 0.105, PFY = 0.8, PFK = 2;   // (the whole table is built at S and then scaled up PFK times: a big machine for little people)
// the table, exactly as flip-frenzy.js builds it
export const SEG = [];
{ const seg = (ax, ay, bx, by) => SEG.push({ ax, ay, bx, by });
  { const cx = 640, cy = 250, r = 230, a0 = Math.PI, a1 = Math.PI * 2, n = 28; let px = cx + Math.cos(a0) * r, py = cy + Math.sin(a0) * r; for (let i = 1; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; seg(px, py, x, y); px = x; py = y; } }
  seg(410, 250, 410, 545); seg(410, 545, 548, 642); seg(870, 250, 870, 720); seg(842, 290, 842, 545); seg(842, 545, 732, 642); seg(842, 720, 842, 640);
  for (const d of [-1, 1]) { const ax = d < 0 ? 452 : 800, ay = 470, bx = ax, by = 530, cx = d < 0 ? 507 : 773, cy = 552; seg(ax, ay, bx, by); seg(bx, by, cx, cy); }
  for (const x of [565, 615, 665, 715]) seg(x, 62, x, 104); }
export const KICK = [-1, 1].map((d) => ({ ax: d < 0 ? 452 : 800, ay: 470, bx: d < 0 ? 507 : 773, by: 552, d }));
export const LANES = [590, 640, 690];
export const BUMP = [{ x: 575, y: 215, r: 27 }, { x: 705, y: 215, r: 27 }, { x: 640, y: 300, r: 27 }];
export const DROPS = [{ x: 455, y: 380 }, { x: 455, y: 420 }, { x: 455, y: 460 }];
export const SAUCER = { x: 800, y: 340 };
export const FL = [{ x: 548, y: 642, side: -1 }, { x: 732, y: 642, side: 1 }], FLEN = 80, FREST = 0.52, FUP = -0.5;

const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (color, k = 1, x = {}) => { const m = new THREE.MeshBasicMaterial({ color, ...x }); m.color.multiplyScalar(k); return m; };
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z);
const noInk = (m) => { m.userData.noInk = true; return m; };
export function signTex(draw, w = 1024, h = 512) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c); t.userData = { c, g }; return t; }
const FONT = "Bungee, 'Luckiest Guy', sans-serif";

// a cosmic arcade carpet: deep indigo with neon squiggles, stars, rings and zigzags
function carpetTex() {
  return signTex((g, w, h) => { g.fillStyle = "#2a1a72"; g.fillRect(0, 0, w, h); const r = rng(31), C = ["#ff4fd8", "#3de8ff", "#ffd23f", "#5fe08a", "#ff8a3a", "#b07aff"];
    for (let i = 0; i < 140; i++) { const x = r() * w, y = r() * h, c = C[i % C.length], k = i % 5; g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
      if (k === 0) { g.beginPath(); for (let j = 0; j < 5; j++) g.lineTo(x + j * 14, y + (j % 2 ? 14 : -14)); g.stroke(); }
      else if (k === 1) { g.beginPath(); g.arc(x, y, 10 + r() * 8, 0, TAU); g.stroke(); }
      else if (k === 2) { g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, rr = j % 2 ? 6 : 15; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
      else if (k === 3) { g.beginPath(); g.moveTo(x - 18, y); g.quadraticCurveTo(x, y - 22, x + 18, y); g.quadraticCurveTo(x + 30, y + 14, x + 40, y); g.stroke(); }
      else { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); } } }, 1024, 1024);
}

export function createNeonArcade() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.02, 200);
  const sun = new THREE.DirectionalLight(0xfff0f6, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.015;
  const sc = sun.shadow.camera; sc.near = 0.5; sc.far = 60; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xe8d8ff, 0x8a4ab0, 0.95), amb = new THREE.AmbientLight(0xffe8f8, 0.45); scene.add(hemi, amb);
  const pinkL = new THREE.PointLight(0xff4fd8, 6, 6, 1.6), cyanL = new THREE.PointLight(0x3de8ff, 6, 6, 1.6); pinkL.position.set(-1.4, 2.2, 0.4); cyanL.position.set(1.5, 2.2, -1.2); scene.add(pinkL, cyanL);
  scene.background = new THREE.Color("#241050");
  const sunDir = V(0.3, 1, 0.65).normalize();
  const world = new THREE.Group(); scene.add(world);

  // ---- the room: the carpet, violet walls with neon strips, a dark ceiling
  { const ct = carpetTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(7, 7); ct.userData.flat = false;
    const f = mesh(new THREE.PlaneGeometry(20, 20), std(0xffffff, 0.95, { map: ct }), 0, 0, 0, false); f.rotation.x = -Math.PI / 2; noInk(f); world.add(f);
    const wallT = signTex((g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#3a1a7a"); gr.addColorStop(0.55, "#6a2ab0"); gr.addColorStop(0.56, "#2a145a"); gr.addColorStop(1, "#1e0f48"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = "rgba(255,255,255,.06)"; for (let x = 0; x < w; x += 64) g.fillRect(x, h * 0.56, 4, h * 0.44); }, 512, 512);
    wallT.wrapS = THREE.RepeatWrapping; wallT.repeat.set(6, 1);
    const wm = new THREE.MeshBasicMaterial({ map: wallT });
    const wall = (w, x, z, ry) => { const m = mesh(new THREE.PlaneGeometry(w, 4.2), wm, x, 2.1, z, false); m.rotation.y = ry; noInk(m); world.add(m); };
    wall(12, 0, -4.2, 0); wall(12, 0, 5.2, Math.PI); wall(10, -4.6, 0.5, Math.PI / 2); wall(10, 4.6, 0.5, -Math.PI / 2);
    const ceil = mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ color: "#160a34" }), 0, 4.2, 0.5, false); ceil.rotation.x = Math.PI / 2; noInk(ceil); world.add(ceil);
    // neon strips along the walls (a pink one at waist height, a cyan one up high)
    const strip = (col, y, k = 2.4) => { const m = basic(col, k); for (const [w, x, z, ry] of [[12, 0, -4.17, 0], [12, 0, 5.17, Math.PI], [10, -4.57, 0.5, Math.PI / 2], [10, 4.57, 0.5, -Math.PI / 2]]) { const s = mesh(new THREE.BoxGeometry(w, 0.05, 0.03), m, x, y, z, false); s.rotation.y = ry; noInk(s); world.add(s); } };
    strip("#ff4fd8", 1.55); strip("#3de8ff", 3.6); }

  // ---- neon signs: FLIP FRENZY above the machine on the back wall, PLAY! with stars on the front wall, bolts and stars
  const neon = (draw, w, h, x, y, z, ry, sw, k = 1.6) => { const t = signTex(draw, w, h), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); m.color.multiplyScalar(k);
    const p = mesh(new THREE.PlaneGeometry(sw, sw * h / w), m, x, y, z, false); p.rotation.y = ry; noInk(p); p.renderOrder = 3; world.add(p); return p; };
  const glowText = (g, txt, x, y, px, col, blur = 30) => { g.font = `400 ${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.shadowColor = col; g.shadowBlur = blur; g.lineWidth = px * 0.09; g.strokeStyle = col; g.strokeText(txt, x, y); g.shadowBlur = blur * 0.5; g.fillStyle = "#ffffff"; g.fillText(txt, x, y); g.shadowBlur = 0; };
  const bigSign = neon((g, w, h) => { glowText(g, "FLIP", w * 0.5, h * 0.3, 190, "#ff4fd8", 40); glowText(g, "FRENZY", w * 0.5, h * 0.72, 190, "#3de8ff", 40); }, 1024, 512, 0, 3.3, -4.15, 0, 3.2, 1.7);
  neon((g, w, h) => { glowText(g, "PLAY!", w * 0.5, h * 0.5, 200, "#ffd23f", 40); }, 1024, 400, 0.6, 2.6, 5.15, Math.PI, 2.6, 1.6);
  const star = (g, x, y, r, col) => { g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5 - Math.PI / 2, rr = j % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.shadowColor = col; g.shadowBlur = 30; g.lineWidth = 14; g.strokeStyle = col; g.stroke(); g.shadowBlur = 0; g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); };
  const bolt = (g, x, y, s, col) => { g.beginPath(); g.moveTo(x + 20 * s, y - 90 * s); g.lineTo(x - 30 * s, y + 5 * s); g.lineTo(x + 5 * s, y + 5 * s); g.lineTo(x - 20 * s, y + 90 * s); g.lineTo(x + 35 * s, y - 15 * s); g.lineTo(x, y - 15 * s); g.closePath(); g.shadowColor = col; g.shadowBlur = 30; g.lineWidth = 14; g.strokeStyle = col; g.stroke(); g.shadowBlur = 0; g.lineWidth = 5; g.strokeStyle = "#fff"; g.stroke(); };
  neon((g) => { star(g, 128, 128, 100, "#ffd23f"); }, 256, 256, -2.6, 2.9, -4.12, 0, 0.9);
  neon((g) => { bolt(g, 128, 128, 1.2, "#5fe08a"); }, 256, 256, 2.6, 2.8, -4.12, 0, 0.9);
  neon((g) => { star(g, 128, 128, 100, "#ff4fd8"); }, 256, 256, -1.6, 2.4, 5.12, Math.PI, 0.8);
  neon((g) => { bolt(g, 128, 128, 1.2, "#3de8ff"); }, 256, 256, 2.4, 2.3, 5.12, Math.PI, 0.8);

  // ---- the other cabinets: a row down each side wall, bright bodies, glowing screens and marquees
  { const r = rng(9), BODY = ["#ffd23f", "#3de8ff", "#ff8a3a", "#5fe08a", "#ff4fd8", "#b07aff"];
    const screenT = (i) => signTex((g, w, h) => { g.fillStyle = "#0a0820"; g.fillRect(0, 0, w, h); const C = ["#ff4fd8", "#3de8ff", "#ffd23f", "#5fe08a"];
      for (let k = 0; k < 14; k++) { g.fillStyle = C[(k + i) % 4]; const x = 20 + ((k * 53 + i * 31) % (w - 60)), y = 20 + ((k * 37 + i * 17) % (h - 60)), s = 16 + (k % 3) * 10; if (k % 2) g.fillRect(x, y, s, s); else { g.beginPath(); g.arc(x, y, s / 2, 0, TAU); g.fill(); } }
      g.fillStyle = "rgba(255,255,255,.85)"; g.fillRect(w * 0.2, h * 0.82, w * 0.6, 10); }, 256, 256);
    const cabinet = (x, z, ry, i) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; world.add(c); const col = BODY[i % BODY.length];
      c.add(rbx(0.78, 1.25, 0.72, 0.04, std(col, 0.55), 0, 0.625, 0)); c.add(rbx(0.82, 0.12, 0.5, 0.03, std("#20183a", 0.5), 0, 0.98, 0.3));
      c.add(rbx(0.8, 0.5, 0.6, 0.04, std(col, 0.55), 0, 1.6, -0.05)); c.add(rbx(0.86, 0.2, 0.7, 0.04, std("#1d1240", 0.5), 0, 1.95, 0));
      const sm = new THREE.MeshBasicMaterial({ map: screenT(i) }); sm.color.multiplyScalar(1.3); const s = mesh(new THREE.PlaneGeometry(0.62, 0.42), sm, 0, 1.6, 0.252, false); s.rotation.x = -0.12; noInk(s); c.add(s);
      const mq = mesh(new THREE.PlaneGeometry(0.76, 0.14), basic(["#ff4fd8", "#3de8ff", "#ffd23f"][i % 3], 1.8), 0, 1.95, 0.352, false); noInk(mq); c.add(mq);
      for (const sd of [-1, 1]) c.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), basic(["#ff4fd8", "#3de8ff", "#ffd23f", "#5fe08a"][(i + sd + 2) % 4], 1.5), sd * 0.14, 1.06, 0.38)); };
    for (let k = 0; k < 6; k++) { cabinet(-4.1, -3.0 + k * 1.05, Math.PI / 2, k); cabinet(4.1, -3.0 + k * 1.05, -Math.PI / 2, k + 3); }
    for (let k = 0; k < 4; k++) { if (k === 1 || k === 2) continue; cabinet(-2.6 + k * 1.75, -3.75, 0, k + 1); } }

  // ================================================================== the pinball machine
  const pf = new THREE.Group(); pf.position.set(0, PFY, 0); pf.rotation.x = TILT; pf.scale.setScalar(PFK); world.add(pf);
  const L = (x, y, h = 0) => V((x - 640) * S, h, (y - 700) * S);
  const W0 = 400, W1 = 880, D0 = -20, D1 = 760;   // the cabinet's playfield box in game units

  // ---- the playfield art (the game's table(), redrawn every frame), 2 px per game unit
  const PPU = 2, pc = canvas((W1 - W0) * PPU, (D1 - D0) * PPU), pg = pc.getContext("2d"), ptex = ctex(pc);
  { const m = new THREE.MeshBasicMaterial({ map: ptex }); m.color.multiplyScalar(1.15); const p = mesh(new THREE.PlaneGeometry((W1 - W0) * S, (D1 - D0) * S), m, ((W0 + W1) / 2 - 640) * S, 0, ((D0 + D1) / 2 - 700) * S, false); p.rotation.x = -Math.PI / 2; noInk(p); p.receiveShadow = true; pf.add(p); }

  // ---- the walls: a low dark rail under every segment, a cyan neon tube on top
  const segGeo = (list, r, h) => mergeGeometries(list.map((s) => { const ax = (s.ax - 640) * S, az = (s.ay - 700) * S, bx2 = (s.bx - 640) * S, bz = (s.by - 700) * S, len = Math.hypot(bx2 - ax, bz - az);
    const g = new THREE.CylinderGeometry(r, r, len + r * 1.6, 10); g.rotateZ(Math.PI / 2); g.rotateY(-Math.atan2(bz - az, bx2 - ax)); g.translate((ax + bx2) / 2, h, (az + bz) / 2); return g; }));
  const tubeM = basic("#3de8ff", 3.2), railM = std("#1a1440", 0.6);
  const walls = SEG.filter((s, i) => !(i >= 34 && i < 38));   // the slingshot edges get their own pink look
  { const rails = mergeGeometries(walls.map((s) => { const ax = (s.ax - 640) * S, az = (s.ay - 700) * S, bx2 = (s.bx - 640) * S, bz = (s.by - 700) * S, len = Math.hypot(bx2 - ax, bz - az);
      const g = new THREE.BoxGeometry(len + 0.008, 0.02, 0.008); g.rotateY(-Math.atan2(bz - az, bx2 - ax)); g.translate((ax + bx2) / 2, 0.01, (az + bz) / 2); return g; }));
    pf.add(mesh(rails, railM)); const t = mesh(segGeo(walls, 0.0042, 0.022), tubeM, 0, 0, 0, false); noInk(t); pf.add(t);
    const halo = mesh(segGeo(walls, 0.009, 0.022), new THREE.MeshBasicMaterial({ color: "#3de8ff", transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 0, 0, false); noInk(halo); pf.add(halo); }

  // ---- the cabinet: side rails (hot pink), the lockdown bar, the body under the playfield with side art, legs
  const cab = new THREE.Group(); pf.add(cab);
  const pinkM = std("#ff3fc8", 0.45), purpM = std("#3a1a8a", 0.6), chromeM = std("#aeb6c8", 0.35, { metalness: 0.2 });
  { const zf = (D1 - 700) * S, zb = (D0 - 700) * S, dz = zf - zb, cz = (zf + zb) / 2, wx = (W1 - W0) * S;
    for (const sd of [-1, 1]) cab.add(rbx(0.05, 0.085, dz + 0.1, 0.012, pinkM, sd * (wx / 2 + 0.025), 0.02, cz));
    cab.add(rbx(wx + 0.1, 0.05, 0.07, 0.015, chromeM, 0, 0.025, zf + 0.035));
    cab.add(rbx(wx + 0.1, 0.06, 0.06, 0.015, pinkM, 0, 0.02, zb - 0.03));
    // the body: deep purple with the game's logo and neon flames down each side
    const art = signTex((g, w, h) => { g.fillStyle = "#3a1a8a"; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#ff4fd8"); gr.addColorStop(1, "#3de8ff");
      for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? "#3de8ff" : "#ff4fd8"; g.beginPath(); const x0 = i * w / 7; g.moveTo(x0, h); g.quadraticCurveTo(x0 + w / 14, h * 0.35, x0 + w / 7 * 0.9, h * 0.15); g.quadraticCurveTo(x0 + w / 9, h * 0.6, x0 + w / 7, h); g.fill(); }
      g.font = `400 ${h * 0.42}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = h * 0.08; g.strokeStyle = "#1d1240"; g.strokeText("FLIP FRENZY", w / 2, h * 0.42); g.fillStyle = "#ffffff"; g.fillText("FLIP FRENZY", w / 2, h * 0.42);
      g.fillStyle = "#ffd23f"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * (0.06 + i * 0.11), h * 0.86, h * 0.045, 0, TAU); g.fill(); } }, 1024, 256);
    const artM = std(0xffffff, 0.6, { map: art }), body = rbx(wx + 0.1, 0.3, dz + 0.1, 0.02, purpM, 0, -0.16, cz);
    cab.add(body);
    for (const sd of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(dz + 0.06, 0.26), artM, sd * (wx / 2 + 0.0505), -0.16, cz, false); p.rotation.y = sd * Math.PI / 2; noInk(p); cab.add(p); }
    const fr = mesh(new THREE.PlaneGeometry(wx + 0.06, 0.26), std("#ff3fc8", 0.5), 0, -0.16, zf + 0.0505, false); noInk(fr); cab.add(fr);
    // the coin door: a dark panel and two glowing coin slots
    cab.add(rbx(0.26, 0.17, 0.012, 0.01, std("#1d1240", 0.5), 0, -0.17, zf + 0.055));
    for (const sd of [-1, 1]) cab.add(noInk(mesh(new THREE.BoxGeometry(0.06, 0.035, 0.006), basic("#ffd23f", 1.6), sd * 0.06, -0.15, zf + 0.063, false)));
    // flipper buttons on the sides, near the front
    for (const sd of [-1, 1]) { const b = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 16), basic("#ff4fd8", 1.7), sd * (wx / 2 + 0.06), -0.045, zf - 0.07, false); b.rotation.z = Math.PI / 2; noInk(b); cab.add(b); }
    // the plunger knob out of the front, under the shooter lane
    { const k = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 10), chromeM, (856 - 640) * S, -0.04, zf + 0.09); k.rotation.x = Math.PI / 2; cab.add(k); cab.add(mesh(new THREE.SphereGeometry(0.02, 16, 12), basic("#3de8ff", 1.4), (856 - 640) * S, -0.04, zf + 0.14)); }
    cab.userData = { zf, zb, wx }; }
  // legs in the world, straight down from the body's corners
  pf.updateMatrixWorld(true);
  { const { zf, zb, wx } = cab.userData; for (const [x, z] of [[-1, zf], [1, zf], [-1, zb], [1, zb]]) { const p = pf.localToWorld(V(x * (wx / 2 + 0.01), -0.3, z + (z === zf ? -0.04 : 0.04))); const h = p.y;
      world.add(mesh(new THREE.CylinderGeometry(0.03, 0.026, h, 12), chromeM, p.x, h / 2, p.z)); world.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.03, 14), std("#2a2a3a", 0.6), p.x, 0.015, p.z)); } }

  // ---- the backbox: a tall box at the far end, the score display on its face (the game's left panel), a marquee on top
  const BOXW = 1.78, BOXH = 1.3, boxTex = signTex(() => {}, 1024, 960);
  const backbox = new THREE.Group(); { const p = pf.localToWorld(V(0, 0, (D0 - 700) * S - 0.07)); backbox.position.set(0, p.y + 0.06, p.z - 0.06); backbox.rotation.x = -0.06; world.add(backbox); }
  { backbox.add(rbx(BOXW + 0.1, BOXH + 0.12, 0.4, 0.04, pinkM, 0, BOXH / 2, -0.16));
    const scr = mesh(new THREE.PlaneGeometry(BOXW - 0.02, BOXH - 0.02), new THREE.MeshBasicMaterial({ map: boxTex }), 0, BOXH / 2, 0.042, false); scr.material.color.multiplyScalar(1.12); noInk(scr); backbox.add(scr);
    backbox.add(rbx(BOXW + 0.18, 0.08, 0.46, 0.03, chromeM, 0, BOXH + 0.08, -0.16));
    // two neck posts down to the cabinet
    for (const sd of [-1, 1]) backbox.add(mesh(new THREE.BoxGeometry(0.1, 0.2, 0.16), purpM, sd * 0.7, -0.08, -0.16)); }
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  let boxKey = "";
  // o: { score, ball, mult, best, multiball (flash phase 0/1), over, msg: [text, colour] }
  const setBox = (o) => { const key = JSON.stringify(o); if (key === boxKey) return; boxKey = key; const g = boxTex.userData.g, w = 1024, h = 960;
    g.fillStyle = "#070616"; g.fillRect(0, 0, w, h);
    // the marquee: the logo on slow neon rays (the game's side art)
    for (let i = 0; i < 12; i++) { g.strokeStyle = `rgba(${i % 2 ? "255,79,216" : "61,232,255"},.16)`; g.lineWidth = 40; g.beginPath(); g.moveTo(w / 2, 420); const a = -Math.PI / 2 + (i - 5.5) * 0.28; g.lineTo(w / 2 + Math.cos(a) * 900, 420 + Math.sin(a) * 900); g.stroke(); }
    glowText(g, "FLIP FRENZY", w / 2, 120, 118, "#ff4fd8", 30);
    // the panel (the game's: rgba(20,14,50,.85), a pink edge)
    g.fillStyle = "rgba(20,14,50,.92)"; g.strokeStyle = "rgba(255,79,216,.75)"; g.lineWidth = 6; g.beginPath(); g.roundRect(60, 230, w - 120, h - 270, 34); g.fill(); g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#ff4fd8"; g.font = `400 54px ${FONT}`; g.fillText(o.over ? "GAME OVER" : "SCORE", w / 2, 300);
    g.fillStyle = "#ffffff"; g.font = `400 140px ${FONT}`; g.shadowColor = "#ff4fd8"; g.shadowBlur = 40; g.fillText(fmt(o.score ?? 0), w / 2, 420); g.shadowBlur = 0;
    g.font = `400 58px ${FONT}`; g.fillStyle = "#3de8ff"; g.fillText(`BALL ${o.ball ?? 1} / 3`, w / 2, 545);
    g.fillStyle = "#ffd23f"; g.fillText(`MULTIPLIER ${o.mult ?? 1}X`, w / 2, 630);
    g.fillStyle = o.bestHi ? "#ffffff" : "rgba(255,255,255,.7)"; g.font = `400 ${o.bestHi ? 66 : 52}px ${FONT}`; if (o.bestHi) { g.shadowColor = "#ffd23f"; g.shadowBlur = 30; } g.fillText(`BEST ${fmt(o.best ?? 0)}`, w / 2, 720); g.shadowBlur = 0;
    if (o.multiball != null) { g.fillStyle = o.multiball ? "#ff4fd8" : "#3de8ff"; g.font = `400 76px ${FONT}`; g.fillText("MULTIBALL!", w / 2, 830); }
    else if (o.msg) { g.fillStyle = o.msg[1]; g.font = `400 60px ${FONT}`; g.shadowColor = o.msg[1]; g.shadowBlur = 24; g.fillText(o.msg[0], w / 2, 830); g.shadowBlur = 0; }
    boxTex.needsUpdate = true; };
  setBox({ score: 0, ball: 1, mult: 1, best: 148500 });
  const boxAt = (u, v) => backbox.localToWorld(V((u - 0.5) * (BOXW - 0.02), BOXH / 2 + (0.5 - v) * (BOXH - 0.02), 0.045));   // a point on the display (u, v from its top left)

  // ---- the bumpers: a dark skirt, a glowing body, the cap with the game's "100"
  const capT = signTex((g, w, h) => { g.fillStyle = "#1a6a8a"; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, TAU); g.fill(); g.fillStyle = "#0a0820"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.31, 0, TAU); g.fill();
    g.strokeStyle = "#3de8ff"; g.lineWidth = 12; g.beginPath(); g.arc(w / 2, h / 2, w * 0.31, 0, TAU); g.stroke(); g.fillStyle = "#3de8ff"; g.font = `400 ${w * 0.2}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("100", w / 2, h / 2 + 4); }, 256, 256);
  const bumpers = BUMP.map((b) => { const grp = new THREE.Group(); grp.position.copy(L(b.x, b.y)); pf.add(grp); const r = b.r * S;
    grp.add(mesh(new THREE.CylinderGeometry(r * 1.12, r * 1.18, 0.008, 28), std("#ff3fc8", 0.5), 0, 0.004, 0));
    const bodyM = basic("#1a6a8a", 1.4), body = mesh(new THREE.CylinderGeometry(r * 0.96, r, 0.03, 28), bodyM, 0, 0.022, 0, true); noInk(body); grp.add(body);
    const capM = new THREE.MeshBasicMaterial({ map: capT }), cap = mesh(new THREE.CircleGeometry(r * 0.96, 28), capM, 0, 0.0375, 0, false); cap.rotation.x = -Math.PI / 2; noInk(cap); grp.add(cap);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("61,232,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 })); gl.scale.setScalar(r * 4); gl.position.y = 0.03; grp.add(gl);
    return { grp, body, bodyM, capM, gl, r }; });
  // ---- the slingshots: a pink triangle body, the kicking edge a brighter tube
  const slings = KICK.map((k) => { const sh = new THREE.Shape(); const ax = (k.ax - 640) * S, az = (k.ay - 700) * S, bx2 = (k.ax - 640) * S, bz = (k.ay + 60 - 700) * S, cx = (k.bx - 640) * S, cz = (k.by - 700) * S;
    sh.moveTo(ax, -az); sh.lineTo(bx2, -bz); sh.lineTo(cx, -cz); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.022, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
    const m = basic("#5a1a6a", 1); const body = mesh(g, m, 0, 0, 0, true); noInk(body); pf.add(body);
    const edge = mesh(segGeo([{ ax: k.ax, ay: k.ay, bx: k.bx, by: k.by }], 0.0055, 0.024), basic("#ff4fd8", 3.2), 0, 0, 0, false); noInk(edge); pf.add(edge);
    const edge2 = mesh(segGeo([{ ax: k.ax, ay: k.ay, bx: k.ax, by: k.ay + 60 }, { ax: k.ax, ay: k.ay + 60, bx: k.bx, by: k.by }], 0.0035, 0.024), basic("#ff4fd8", 1.2), 0, 0, 0, false); noInk(edge2); pf.add(edge2);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,79,216"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); gl.scale.setScalar(0.16); gl.position.copy(L((k.ax + k.bx) / 2, (k.ay + k.by) / 2, 0.03)); pf.add(gl);
    return { body, m, edge, gl }; });
  // ---- the drop targets: orange blades (12 x 32 units) that sink into the playfield
  const dropM = basic("#ff9a3a", 1.5), drops = DROPS.map((d) => { const m = mesh(new RoundedBoxGeometry(12 * S, 0.03, 32 * S, 2, 0.002), dropM, (d.x + 1 - 640) * S, 0.015, (d.y - 700) * S, true); noInk(m); pf.add(m); return m; });
  // ---- the saucer: a dark cup in the playfield, a cyan ring round it
  const saucerRing = mesh(new THREE.TorusGeometry(18 * S, 2.2 * S, 10, 36), basic("#3de8ff", 1.0), (SAUCER.x - 640) * S, 0.003, (SAUCER.y - 700) * S, false); saucerRing.rotation.x = Math.PI / 2; noInk(saucerRing); pf.add(saucerRing);
  const saucerGl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("61,232,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); saucerGl.scale.setScalar(0.16); saucerGl.position.copy(L(SAUCER.x, SAUCER.y, 0.01)); pf.add(saucerGl);
  // ---- the flippers: a tapered pink bar (pivot radius 10, tip 6 units), a pale inner stripe, the white pivot
  const flipGeo = (r0, r1, len, h) => { const sh = new THREE.Shape(); const n = 14; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI; sh.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); } for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; sh.lineTo(len + Math.cos(a) * r1, Math.sin(a) * r1); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; };
  const flippers = FL.map((f) => { const grp = new THREE.Group(); grp.position.copy(L(f.x, f.y)); pf.add(grp);
    const outer = mesh(flipGeo(10 * S, 6 * S, FLEN * S, 0.022), basic("#ff4fd8", 2.6), 0, 0, 0, true); noInk(outer); grp.add(outer);
    const inner = mesh(flipGeo(4.5 * S, 2.5 * S, FLEN * S, 0.0235), basic("#ffe0f8", 1.3), 0, 0, 0, false); noInk(inner); grp.add(inner);
    const piv = mesh(new THREE.CylinderGeometry(5 * S, 5 * S, 0.026, 14), basic("#ffffff", 1.5), 0, 0, 0, false); noInk(piv); grp.add(piv);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,79,216"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 })); gl.scale.set(0.2, 0.2, 1); gl.position.set(FLEN * S * 0.5, 0.02, 0); grp.add(gl);
    return grp; });
  // ---- the plunger: a cyan rod in the shooter lane
  const plunger = mesh(new THREE.BoxGeometry(16 * S, 0.016, 30 * S), basic("#3de8ff", 1.6), (856 - 640) * S, 0.008, 0, false); noInk(plunger); pf.add(plunger);
  const plungerTip = mesh(new THREE.BoxGeometry(16 * S, 0.017, 4 * S), basic("#ffffff", 1.6), (856 - 640) * S, 0.009, 0, false); noInk(plungerTip); pf.add(plungerTip);

  // ---- the balls: chrome (a matcap: a white window highlight, pink and cyan neon in the reflection), a glow and a trail
  const matcap = (() => { const c = canvas(256, 256), g = c.getContext("2d"); const gr = g.createRadialGradient(100, 90, 10, 128, 128, 128); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, "#d8dce8"); gr.addColorStop(0.75, "#8a94a8"); gr.addColorStop(1, "#2a2e3a"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255,79,216,.55)"; g.beginPath(); g.ellipse(70, 190, 60, 24, 0.6, 0, TAU); g.fill(); g.fillStyle = "rgba(61,232,255,.55)"; g.beginPath(); g.ellipse(190, 185, 55, 22, -0.6, 0, TAU); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(92, 78, 30, 18, -0.5, 0, TAU); g.fill(); return ctex(c); })();
  const ballMat = new THREE.MeshMatcapMaterial({ matcap }), trailMap = glowTex("255,255,255");
  const balls = [0, 1, 2].map(() => { const b = mesh(new THREE.SphereGeometry(BR * S, 24, 18), ballMat, 0, 0, 0, true); noInk(b); pf.add(b);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,255,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 })); gl.scale.setScalar(BR * S * 5); b.add(gl);
    const trail = Array.from({ length: 8 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: trailMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); pf.add(s); return s; });
    return { b, gl, trail }; });

  // particles (the jackpot burst, the slingshot flash)
  const dot = (() => { const c = canvas(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.85)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return ctex(c); })();
  const sparks = (() => { const n = 2000, geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); geo.setDrawRange(0, 0);
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.045, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); p.frustumCulled = false; noInk(p); p.renderOrder = 5; pf.add(p);
    let k = 0; return { clear() { k = 0; geo.setDrawRange(0, 0); }, add(v, c, m = 1) { if (k >= n) return; geo.attributes.position.setXYZ(k, v.x, v.y, v.z); geo.attributes.color.setXYZ(k, c.r * m, c.g * m, c.b * m); k++; },
      done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.setDrawRange(0, k); } }; })();

  // ---- the step stool (for a small player)
  const stool = new THREE.Group(); world.add(stool); { const y = std("#ffd23f", 0.55); stool.add(rbx(0.46, 0.5, 0.28, 0.03, y, 0, 0.25, 0)); stool.add(rbx(0.46, 0.25, 0.18, 0.03, std("#ff8a3a", 0.55), 0, 0.125, 0.22)); stool.position.set(0, 0, 0.44); }

  // ================================================================== the playfield state, every frame
  // st: { t, lanes[3], skill (lane index flashing, or -1), drops[3] (0 up .. 1 down), locks, lockLit, multiball, jackLit,
  //       bump[3] / sling[2] (flash 0..1), flip[2] (angles), plunger (0..1 pull), save, balls: [{x, y, trail: [[x, y]...]}] }
  const fl = (g, txt, x, y, px, col, a = 1) => { g.globalAlpha = a; g.font = `${px}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(txt, x, y); g.globalAlpha = 1; };
  function drawTable(st) {
    const g = pg, t = st.t || 0; g.setTransform(PPU, 0, 0, PPU, -W0 * PPU, -D0 * PPU);
    g.fillStyle = "#120a30"; g.fillRect(W0, D0, W1 - W0, D1 - D0);
    const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, "#2a2070"); gr.addColorStop(1, "#140f42");
    g.fillStyle = gr; g.beginPath(); g.moveTo(410, 740); g.lineTo(410, 250); g.arc(640, 250, 230, Math.PI, 0); g.lineTo(870, 740); g.fill();
    g.save(); g.clip(); g.strokeStyle = "rgba(140,110,255,.22)"; g.lineWidth = 1.2; for (let y = 0; y < 740; y += 40) { g.beginPath(); g.moveTo(400, y); g.lineTo(880, y); g.stroke(); } for (let x = 400; x < 880; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 740); g.stroke(); }
    for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + (Math.sin(t * 2 + i) + 1) * 0.2})`; g.fillRect(420 + (i * 97) % 440, 30 + (i * 61) % 600, 2, 2); }
    g.globalAlpha = 0.2; g.font = `54px ${FONT}`; g.textAlign = "center"; g.fillStyle = "#ff4fd8"; g.fillText("FLIP", 640, 470); g.fillText("FRENZY", 640, 525); g.globalAlpha = 1; g.restore();
    // the slingshot fill (the game draws them pink, brighter when they kick)
    KICK.forEach((k, i) => { const lit = (st.sling || [])[i] || 0; g.fillStyle = `rgba(255,79,216,${0.18 + 0.37 * lit})`; g.beginPath(); g.moveTo(k.ax, k.ay); g.lineTo(k.ax, k.ay + 60); g.lineTo(k.bx, k.by); g.fill(); });
    // the top lanes: the light below each, the letter above, pink flashing for the skill shot
    LANES.forEach((x, i) => { const on = (st.lanes || [])[i], sk = st.skill === i && Math.floor(t * 4) % 2; g.fillStyle = on ? "#ffd23f" : sk ? "#ff4fd8" : "rgba(255,210,63,.22)"; if (on || sk) { g.shadowColor = on ? "#ffd23f" : "#ff4fd8"; g.shadowBlur = 16; }
      g.beginPath(); g.arc(x, 128, 8, 0, TAU); g.fill(); g.shadowBlur = 0; fl(g, "ABC"[i], x, 86, 12, "rgba(255,255,255,.6)"); });
    // the drop targets' slots (a dark mark where a target has gone down)
    DROPS.forEach((D, i) => { if ((st.drops || [])[i] > 0.5) { g.fillStyle = "rgba(255,154,58,.3)"; g.fillRect(D.x - 7, D.y - 16, 5, 32); } });
    // the saucer: the hole, its label and the two lock lights
    const lit = st.lockLit || st.multiball; g.fillStyle = "#05030f"; g.beginPath(); g.arc(SAUCER.x, SAUCER.y, 16, 0, TAU); g.fill();
    g.fillStyle = lit ? "#3de8ff" : "rgba(255,255,255,.45)"; if (lit) { g.shadowColor = "#3de8ff"; g.shadowBlur = 10; } fl(g, st.multiball ? "JACKPOT" : st.lockLit ? "LOCK" : "SAUCER", SAUCER.x, SAUCER.y - 28, 12, g.fillStyle); g.shadowBlur = 0;
    for (let i = 0; i < 2; i++) { const on = i < (st.locks || 0); g.fillStyle = on ? "#3de8ff" : "rgba(61,232,255,.2)"; if (on) { g.shadowColor = "#3de8ff"; g.shadowBlur = 12; } g.beginPath(); g.arc(SAUCER.x - 8 + i * 16, SAUCER.y + 30, 5, 0, TAU); g.fill(); g.shadowBlur = 0; }
    // the shooter lane's floor and the ball save light
    if (st.save) fl(g, "BALL SAVE", 640, 700, 13, Math.floor(t * 6) % 2 ? "#5fe08a" : "rgba(95,224,138,.3)");
    ptex.needsUpdate = true;
  }
  function setTable(st) {
    const t = st.t || 0; drawTable(st);
    bumpers.forEach((b, i) => { const k = (st.bump || [])[i] || 0; b.bodyM.color.set(k > 0 ? "#bff8ff" : "#1a6a8a").multiplyScalar(k > 0 ? 1.6 : 1.4); b.grp.scale.set(1 + 0.12 * k, 1, 1 + 0.12 * k); b.gl.material.opacity = 0.3 + 0.7 * k; b.gl.scale.setScalar(b.r * (4 + 3 * k)); });
    slings.forEach((s, i) => { const k = (st.sling || [])[i] || 0; s.gl.material.opacity = 0.9 * k; s.m.color.set(k > 0 ? "#b02aa8" : "#5a1a6a"); });
    drops.forEach((m, i) => { const k = (st.drops || [])[i] || 0; m.position.y = 0.015 - k * 0.032; m.visible = k < 0.98; });
    const lit = st.lockLit || st.multiball, on = lit && Math.floor(t * 5) % 2; saucerRing.material.color.set(on ? "#3de8ff" : "#2a8aa0").multiplyScalar(on ? 2.4 : 1); saucerGl.material.opacity = lit ? (on ? 0.8 : 0.35) : 0.1;
    flippers.forEach((grp, i) => { const a = (st.flip || [FREST, FREST])[i], ang = FL[i].side < 0 ? a : Math.PI - a; grp.rotation.y = -ang; });
    { const p = st.plunger || 0, top = 712 - p * 26; plunger.position.z = ((top + 740) / 2 - 700) * S; plunger.scale.z = (740 - top) / 30; plungerTip.position.z = (top + 2 - 700) * S; }
    balls.forEach((B, i) => { const s = (st.balls || [])[i]; B.b.visible = !!s; B.trail.forEach((q) => (q.visible = false)); if (!s) return; B.b.position.copy(L(s.x, s.y, BR * S + (s.h || 0)));
      B.b.rotation.set(s.y * 0.02, 0, -s.x * 0.02); B.gl.material.opacity = s.glow ?? 0.45;
      (s.trail || []).forEach(([x, y], j, a) => { const q = B.trail[j]; if (!q) return; q.visible = true; q.position.copy(L(x, y, BR * S)); const k = (j + 1) / a.length; q.scale.setScalar(BR * S * 2.4 * k); q.material.opacity = 0.35 * k; }); });
  }
  setTable({});

  function focus(p, rad = 3) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 20); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0.8, -0.4), 3);
  // game (x, y) to the world, h metres above the playfield
  const gw = (x, y, h = 0) => { pf.updateMatrixWorld(); return pf.localToWorld(L(x, y, h)); };
  const pfUp = () => V(0, 1, 0).applyQuaternion(pf.quaternion);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.55, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  return { ...set, set, sun, signMat: bigSign.material, hemi, amb, focus, pf, gw, pfUp, setTable, setBox, boxAt, backbox, bigSign, stool, sparks, balls, L, cab };
}
