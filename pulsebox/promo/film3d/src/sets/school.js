// A sunny elementary-school classroom for "3:07": real CC0 Poly Haven school desks and chairs, an oak floor, plaster
// walls over oak panelling, a chalkboard (canvas, so it can say anything), a wall clock whose hands can be set to any
// time, tall windows on the left with the afternoon sun coming through them (their frames cast shadows across the
// floor), a bookshelf, posters, a globe, plants, the teacher's desk, and sticky notes that can appear on any desk.
// The room: x -4.5..4.5, z -5..5, floor y 0, ceiling 3.3. The board is on the front wall (z -5), windows on the left
// (x -4.5), the door on the right (x 4.5). Students face the board (-z).
import * as THREE from "three";
import { pbr, model, hdri, canvas, ctex, V } from "./kit.js";

const TAU = Math.PI * 2;
const std = (c, r = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const uvBox = (w, h, d, k = 1) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); const u = ax > 0.5 ? p.getZ(i) : p.getX(i), v = ay > 0.5 ? p.getZ(i) : p.getY(i); uv.setXY(i, u / k, v / k); } return g; };

export function noteTex(lines, { w = 512, h = 512, color = "#ffe066", ink = "#22265a", px = 92, tilt = 0 } = {}) {
  const c = canvas(w, h), g = c.getContext("2d");
  g.fillStyle = color; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,255,255,0.18)"); gr.addColorStop(0.15, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(120,90,0,0.16)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,0.06)"; g.fillRect(0, 0, w, h * 0.12);
  g.save(); g.translate(w / 2, h / 2); g.rotate(tilt); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
  const n = lines.length, lh = px * 1.12; lines.forEach((l, i) => { g.font = `400 ${l.px || px}px 'Permanent Marker', 'Comic Sans MS', cursive`; g.fillText(l.t ?? l, 0, (i - (n - 1) / 2) * lh + 6); });
  g.restore(); return ctex(c);
}

export async function createSchool(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 300);
  const sky = await hdri(renderer, scene, "qwantani_late_afternoon_puresky_2k.hdr"); sky.apply(scene, 0.55, 1, 0);
  const X0 = -4.5, X1 = 4.5, Z0 = -5, Z1 = 5, HH = 3.3;
  const floorM = pbr("old_wood_floor", [3, 3], { color: 0xf0d8b8 }), wallM = pbr("white_plaster_02", [2.5, 2.5], { color: 0xf4ecc8 }), panelM = pbr("oak_veneer_01", [2, 2], { color: 0xd8b088 });
  for (const m of [floorM, wallM, panelM]) m.normalScale = new THREE.Vector2(0.6, 0.6);
  // floor + ceiling
  const fl = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), floorM, 0, 0, 0, false); scene.add(fl);
  { const uv = fl.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4.5); }
  scene.add(mesh(new THREE.BoxGeometry(X1 - X0 + 0.4, 0.1, Z1 - Z0 + 0.4), std(0xf6f4ee, 0.95), 0, HH + 0.05, 0));
  // ceiling lights: soft panels (they glow; the room light is from the windows)
  const panelGlow = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6e6, emissiveIntensity: 0.9 });
  for (const x of [-2, 2]) for (const z of [-2.8, 0, 2.8]) { scene.add(mesh(new THREE.BoxGeometry(1.2, 0.05, 0.5), std(0xdddddd), x, HH - 0.02, z, false)); scene.add(mesh(new THREE.PlaneGeometry(1.1, 0.4).rotateX(Math.PI / 2), panelGlow, x, HH - 0.05, z, false)); }

  // walls: a box per stretch, with real window openings in the left wall
  const wall = (w, h, d, x, y, z) => { scene.add(mesh(uvBox(w, h, d, 2.2), wallM, x, y, z)); };
  const pan = (w, h, d, x, y, z) => { scene.add(mesh(uvBox(w, h, d, 1.6), panelM, x, y, z)); };
  wall(X1 - X0, HH, 0.2, 0, HH / 2, Z0 - 0.1); wall(X1 - X0, HH, 0.2, 0, HH / 2, Z1 + 0.1);   // front, back
  // right wall with the door gap (z -3.9..-2.8)
  wall(0.2, HH, Z1 - (-2.8), X1 + 0.1, HH / 2, (Z1 + -2.8) / 2); wall(0.2, HH, -3.9 - Z0, X1 + 0.1, HH / 2, (Z0 + -3.9) / 2); wall(0.2, HH - 2.3, 1.1, X1 + 0.1, 2.3 + (HH - 2.3) / 2, -3.35);
  // left wall: three windows (z centres -2.9, 0, 2.9; 2.0 wide; sill 0.95, head 2.75)
  const WZ = [-2.9, 0, 2.9], WW = 2.0, SILL = 0.95, HEAD = 2.75;
  wall(0.2, SILL, Z1 - Z0, X0 - 0.1, SILL / 2, 0); wall(0.2, HH - HEAD, Z1 - Z0, X0 - 0.1, HEAD + (HH - HEAD) / 2, 0);
  const piers = [[Z0, WZ[0] - WW / 2], [WZ[0] + WW / 2, WZ[1] - WW / 2], [WZ[1] + WW / 2, WZ[2] - WW / 2], [WZ[2] + WW / 2, Z1]];
  piers.forEach(([a, b]) => wall(0.2, HEAD - SILL, b - a, X0 - 0.1, SILL + (HEAD - SILL) / 2, (a + b) / 2));
  const frameM = std(0xf8f6f0, 0.5), glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.95, transparent: true, opacity: 0.12, depthWrite: false });
  WZ.forEach((z) => {
    scene.add(mesh(new THREE.BoxGeometry(0.34, 0.06, WW + 0.1), frameM, X0 + 0.02, SILL, z));   // sill
    for (const y of [SILL + 0.03, HEAD - 0.03, (SILL + HEAD) / 2 + 0.2]) scene.add(mesh(new THREE.BoxGeometry(0.12, 0.07, WW), frameM, X0 - 0.05, y, z));
    for (const dz of [-WW / 2 + 0.035, 0, WW / 2 - 0.035]) scene.add(mesh(new THREE.BoxGeometry(0.12, HEAD - SILL, 0.07), frameM, X0 - 0.05, (SILL + HEAD) / 2, z + dz));
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(WW, HEAD - SILL), glassM); gl.rotation.y = Math.PI / 2; gl.position.set(X0 - 0.06, (SILL + HEAD) / 2, z); scene.add(gl);
  });
  // oak panelling (wainscot) around the room, a chair rail
  pan(X1 - X0, 0.95, 0.04, 0, 0.475, Z0 + 0.02); pan(X1 - X0, 0.95, 0.04, 0, 0.475, Z1 - 0.02); pan(0.04, 0.95, Z1 - (-2.8), X1 - 0.02, 0.475, (Z1 - 2.8) / 2); pan(0.04, 0.95, Z1 - Z0, X0 + 0.02, 0.475, 0);
  const rail = std(0x9a6a44, 0.5); for (const [w, d, x, z] of [[X1 - X0, 0.06, 0, Z0 + 0.04], [X1 - X0, 0.06, 0, Z1 - 0.04], [0.06, Z1 - Z0, X1 - 0.04, 0]]) scene.add(mesh(new THREE.BoxGeometry(w, 0.06, d), rail, x, 0.97, z));
  // outside: a lawn, a few trees and the school fence seen through the windows
  scene.add(mesh(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2), std(0x7aae4f, 1), X0 - 30, -0.4, 0, false));
  const leafM = [std(0x5f9a45, 0.85), std(0x4a8a3c, 0.85), std(0x7aae4f, 0.85)], trunkM = std(0x6b4a32, 0.9);
  for (const [x, z, k] of [[-11, -6, 1.3], [-14, 1, 1.6], [-10, 5, 1.1], [-18, -2, 1.8], [-9, -1.5, 0.9], [-16, 8, 1.4]]) {
    scene.add(mesh(new THREE.CylinderGeometry(0.18 * k, 0.24 * k, 3 * k, 8), trunkM, x, 1.1 * k, z));
    for (let b = 0; b < 3; b++) scene.add(mesh(new THREE.SphereGeometry((1.4 - b * 0.25) * k, 14, 10), leafM[b], x + (b - 1) * 0.6 * k, (2.9 + b * 0.8) * k, z + (b % 2 ? 0.4 : -0.3) * k));
  }
  for (let z = -16; z <= 16; z += 0.5) scene.add(mesh(new THREE.BoxGeometry(0.05, 1.0, 0.08), std(0xf2f2ec), -8, 0.1, z, false));
  scene.add(mesh(new THREE.BoxGeometry(0.06, 0.06, 32), std(0xf2f2ec), -8, 0.5, 0, false));

  // the chalkboard (front wall) and its tray
  const bc = canvas(2048, 720), bg = bc.getContext("2d"), boardTex = ctex(bc);
  const drawBoard = (lines = []) => {
    bg.fillStyle = "#24443a"; bg.fillRect(0, 0, 2048, 720);
    for (let i = 0; i < 900; i++) { bg.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; bg.fillRect(Math.random() * 2048, Math.random() * 720, 40 + Math.random() * 200, 2 + Math.random() * 6); }
    bg.fillStyle = "rgba(240,240,230,0.92)"; bg.textBaseline = "top";
    lines.forEach((l) => { bg.font = `400 ${l.px || 80}px 'Permanent Marker', 'Comic Sans MS', cursive`; bg.fillStyle = l.c || "rgba(240,240,230,0.92)"; bg.fillText(l.t, l.x, l.y); });
    boardTex.needsUpdate = true;
  };
  drawBoard([{ t: "SPELLING TEST", x: 120, y: 70, px: 120 }, { t: "1. minute   2. freeze   3. second", x: 140, y: 260 }, { t: "4. moment   5. forever", x: 140, y: 380 }, { t: "Mon.", x: 1760, y: 70, px: 90 }]);
  const board = mesh(new THREE.PlaneGeometry(4.6, 1.62), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.9 }), -0.2, 1.75, Z0 + 0.03, false); scene.add(board);
  const bfM = std(0x9a6a44, 0.55);
  for (const [w, h, x, y] of [[4.8, 0.1, -0.2, 2.6], [4.8, 0.1, -0.2, 0.9], [0.1, 1.8, -2.6, 1.75], [0.1, 1.8, 2.2, 1.75]]) scene.add(mesh(new THREE.BoxGeometry(w, h, 0.07), bfM, x, y, Z0 + 0.05));
  scene.add(mesh(new THREE.BoxGeometry(4.6, 0.04, 0.14), bfM, -0.2, 0.96, Z0 + 0.1));
  for (let i = 0; i < 4; i++) scene.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8).rotateZ(Math.PI / 2), std([0xffffff, 0xffe0e0, 0xe0f0ff, 0xffffff][i]), -1.5 + i * 0.25, 1.0, Z0 + 0.12));

  // the clock over the door side of the board (hands set with setClock(h, m, s))
  const cf = canvas(512, 512), cg = cf.getContext("2d");
  cg.fillStyle = "#fffdf6"; cg.beginPath(); cg.arc(256, 256, 250, 0, TAU); cg.fill();
  cg.fillStyle = "#1e2a3a"; cg.font = "900 70px Nunito, sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle";
  for (let h = 1; h <= 12; h++) { const a = (h / 12) * TAU - Math.PI / 2; cg.fillText(String(h), 256 + Math.cos(a) * 188, 256 + Math.sin(a) * 188); }
  for (let k = 0; k < 60; k++) { const a = (k / 60) * TAU; const r = k % 5 ? 4 : 7; cg.beginPath(); cg.arc(256 + Math.cos(a) * 232, 256 + Math.sin(a) * 232, r, 0, TAU); cg.fill(); }
  const clock = new THREE.Group(); clock.position.set(3.2, 2.55, Z0 + 0.06); scene.add(clock);
  clock.add(mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 40).rotateX(Math.PI / 2), std(0x1e2a3a, 0.4), 0, 0, 0.02));
  clock.add(mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshStandardMaterial({ map: ctex(cf), roughness: 0.5 }), 0, 0, 0.056, false));
  const handM = std(0x1e2a3a, 0.5), hH = new THREE.Group(), hM = new THREE.Group(), hS = new THREE.Group(); clock.add(hH, hM, hS);
  hH.add(mesh(new THREE.BoxGeometry(0.03, 0.17, 0.01), handM, 0, 0.07, 0.065, false)); hM.add(mesh(new THREE.BoxGeometry(0.02, 0.25, 0.01), handM, 0, 0.11, 0.075, false));
  hS.add(mesh(new THREE.BoxGeometry(0.008, 0.29, 0.008), std(0xe83a3a), 0, 0.1, 0.085, false));
  clock.add(mesh(new THREE.SphereGeometry(0.02, 10, 8), std(0xe83a3a), 0, 0, 0.09, false));
  clock.add(mesh(new THREE.CircleGeometry(0.33, 40), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, transparent: true, opacity: 0.12, depthWrite: false }), 0, 0, 0.1, false));
  const setClock = (h, m, s = 0) => { hS.rotation.z = -(s / 60) * TAU; hM.rotation.z = -((m + s / 60) / 60) * TAU; hH.rotation.z = -(((h % 12) + m / 60) / 12) * TAU; };
  setClock(3, 6, 50);

  // desks and chairs: three rows of three, all facing the board; Nico sits middle row, by the window
  const deskSrc = await model("SchoolDesk_01"), chairSrc = await model("SchoolChair_01");
  const desks = [], cols = [-2.4, 0, 2.4], rows = [-1.6, 0.6, 2.8];
  rows.forEach((z, r) => cols.forEach((x, c) => {
    const d = deskSrc.clone(true); d.position.set(x, 0, z); d.rotation.y = 0; scene.add(d);
    const ch = chairSrc.clone(true); ch.position.set(x, 0, z + 0.62); ch.rotation.y = Math.PI; scene.add(ch);
    desks.push({ desk: d, chair: ch, top: V(x, 0.76, z), seat: V(x, 0, z + 0.6), r, c });
  }));
  // the real desktop height (cast a ray down onto the first desk)
  { scene.updateMatrixWorld(true); const rc = new THREE.Raycaster(V(cols[0], 3, rows[0]), V(0, -1, 0)); const hit = rc.intersectObject(desks[0].desk, true)[0];
    const topY = hit ? hit.point.y : 0.76; desks.forEach((d) => (d.top.y = topY)); }
  const NICO = 3;   // middle row, left (window) column
  // things on the desks: notebooks, pencils
  const nbM = [std(0x3a8ee8), std(0xe84a5a), std(0x4ac86a), std(0xf2c23a)];
  desks.forEach((d, i) => { const nb = mesh(new THREE.BoxGeometry(0.3, 0.015, 0.22), nbM[i % 4], d.top.x + (i % 2 ? 0.12 : -0.1), d.top.y + 0.01, d.top.z + 0.03); nb.rotation.y = (i * 0.37) % 0.4 - 0.2; scene.add(nb);
    const pn = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.17, 6).rotateZ(Math.PI / 2), std(0xf2c23a), d.top.x + (i % 2 ? -0.15 : 0.16), d.top.y + 0.01, d.top.z + 0.06); pn.rotation.y = i * 0.7; scene.add(pn); });
  // a sticky note that can appear on a desk (or anywhere): setNote(i, lines | null)
  // every note is its own little sheet (its own material and texture)
  const notes = {}; let note = null;
  const setNote = (i, lines, { rot = 0.15, dx = 0, dz = 0 } = {}) => {
    Object.values(notes).forEach((n) => (n.visible = false));
    if (!lines) return note;
    const key = JSON.stringify(lines);
    if (!notes[key]) { notes[key] = mesh(new THREE.PlaneGeometry(0.16, 0.16).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.85, map: noteTex(lines) }), 0, 0, 0, false); scene.add(notes[key]); }
    note = notes[key]; const d = desks[i]; note.visible = true; note.position.set(d.top.x - 0.02 + dx, d.top.y + 0.02, d.top.z + 0.05 + dz); note.rotation.set(0, rot, 0); return note;
  };

  // the teacher's desk (front right), globe, apple, books
  const tdesk = new THREE.Group(); tdesk.position.set(2.7, 0, -3.6); scene.add(tdesk);
  tdesk.add(mesh(uvBox(1.7, 0.06, 0.8, 1.2), panelM, 0, 0.78, 0)); tdesk.add(mesh(uvBox(1.6, 0.74, 0.04, 1.2), panelM, 0, 0.38, 0.36));
  for (const x of [-0.78, 0.78]) tdesk.add(mesh(uvBox(0.06, 0.76, 0.76, 1.2), panelM, x, 0.38, 0));
  const globe = new THREE.Group(); globe.position.set(-0.55, 0.81, -0.1); tdesk.add(globe);
  const gc = canvas(512, 256), gg = gc.getContext("2d"); gg.fillStyle = "#3a7ac8"; gg.fillRect(0, 0, 512, 256); gg.fillStyle = "#6ab84a";
  for (const [x, y, rx, ry] of [[110, 80, 55, 40], [140, 170, 30, 50], [270, 75, 40, 30], [280, 160, 35, 45], [390, 90, 70, 40], [420, 190, 30, 20]]) { gg.beginPath(); gg.ellipse(x, y, rx, ry, 0.3, 0, TAU); gg.fill(); }
  globe.add(mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.03, 16), std(0x6a4a2a), 0, 0.015, 0)); globe.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 8), std(0xc8a050, 0.3, { metalness: 0.7 }), 0, 0.08, 0));
  const ball = mesh(new THREE.SphereGeometry(0.13, 32, 20), new THREE.MeshStandardMaterial({ map: ctex(gc), roughness: 0.4 }), 0, 0.27, 0); ball.rotation.z = 0.4; globe.add(ball);
  const apple = mesh(new THREE.SphereGeometry(0.045, 16, 12), std(0xd02a2a, 0.35), 0.5, 0.85, 0.12); apple.scale.y = 0.9; tdesk.add(apple);
  tdesk.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), std(0x4a2e1a), 0.5, 0.9, 0.12));
  for (let i = 0; i < 4; i++) tdesk.add(mesh(new THREE.BoxGeometry(0.22, 0.04, 0.3), nbM[(i + 1) % 4], 0.05, 0.83 + i * 0.04, -0.15));

  // the back wall: a bookshelf, cubbies, posters; the right wall: posters and the door
  try { const sh = await model("Shelf_01"); sh.position.set(-2.6, 0, Z1 - 0.3); sh.rotation.y = Math.PI; scene.add(sh);
    const bcol = [0xe84a5a, 0x3a8ee8, 0xf2c23a, 0x4ac86a, 0x9a5ae8, 0xf28a3a];
    for (const y of [0.42, 0.9, 1.38]) for (let k = 0; k < 9; k++) { const h = 0.22 + ((k * 37) % 7) * 0.012; const b = mesh(new THREE.BoxGeometry(0.06 + ((k * 13) % 3) * 0.015, h, 0.18), std(bcol[(k + y * 7) % 6 | 0], 0.7), -2.98 + k * 0.09, y + h / 2, Z1 - 0.18); scene.add(b); } } catch (e) {}
  const cub = new THREE.Group(); cub.position.set(1.6, 0, Z1 - 0.25); scene.add(cub);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { cub.add(mesh(new THREE.BoxGeometry(0.5, 0.04, 0.4), panelM, -0.75 + c * 0.5, 0.45 + r * 0.45, 0)); const bin = mesh(new THREE.BoxGeometry(0.42, 0.3, 0.34), std([0xe84a5a, 0x3a8ee8, 0xf2c23a, 0x4ac86a][(r + c) % 4], 0.6), -0.75 + c * 0.5, 0.63 + r * 0.45, 0.02); cub.add(bin); }
  cub.add(mesh(new THREE.BoxGeometry(2.05, 0.04, 0.42), panelM, 0, 1.35, 0));
  const poster = (lines, bgc, x, y, z, ry, w = 0.8, h = 1.05) => {
    const c = canvas(512, 672), g = c.getContext("2d"); g.fillStyle = bgc; g.fillRect(0, 0, 512, 672); g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((l) => { g.font = `900 ${l.px}px Nunito, sans-serif`; g.fillStyle = l.c || "#fff"; g.fillText(l.t, 256, l.y); });
    if (lines.planets) lines.planets.forEach(([px, py, r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(px, py, r, 0, TAU); g.fill(); });
    const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.8 }), x, y, z, false); m.rotation.y = ry; scene.add(m); return m;
  };
  const solar = [{ t: "OUR", px: 70, y: 70 }, { t: "SOLAR SYSTEM", px: 56, y: 140 }]; solar.planets = [[256, 330, 70, "#ffc83a"], [110, 470, 18, "#c8a070"], [180, 520, 26, "#e8a050"], [270, 560, 28, "#3a8ee8"], [350, 500, 22, "#e8543a"], [420, 420, 44, "#d8b080"]];
  poster(solar, "#1a2050", X1 - 0.02, 1.8, 0.2, -Math.PI / 2); poster([{ t: "READ", px: 150, y: 260, c: "#ffe066" }, { t: "every day!", px: 70, y: 420 }], "#e84a5a", X1 - 0.02, 1.8, 1.6, -Math.PI / 2);
  poster([{ t: "A B C", px: 120, y: 180, c: "#3a8ee8" }, { t: "D E F", px: 120, y: 340, c: "#e84a5a" }, { t: "G H I", px: 120, y: 500, c: "#4ac86a" }], "#fff8e8", 0.6, 2.0, Z1 - 0.02, Math.PI, 1.0, 1.2);
  poster([{ t: "BE", px: 120, y: 220, c: "#1a2050" }, { t: "KIND", px: 140, y: 400, c: "#1a2050" }], "#ffe066", -1.0, 1.9, Z1 - 0.02, Math.PI, 0.7, 0.9);
  // the door (right wall)
  const door = new THREE.Group(); door.position.set(X1 + 0.02, 0, -3.9); scene.add(door);
  door.add(mesh(uvBox(0.06, 2.25, 1.08, 1.2), panelM, 0, 1.13, 0.55)); door.add(mesh(new THREE.BoxGeometry(0.03, 0.5, 0.35), new THREE.MeshPhysicalMaterial({ color: 0xcfe4ff, roughness: 0.1, transparent: true, opacity: 0.5 }), -0.03, 1.6, 0.55, false));
  door.add(mesh(new THREE.SphereGeometry(0.04, 12, 8), std(0xc8a050, 0.3, { metalness: 0.8 }), -0.06, 1.0, 0.95));
  // plants on the window sills, a paper chain over the board
  try { const pl = await model("potted_plant_01"); for (const [z, s] of [[-2.2, 0.45], [0.7, 0.4], [3.5, 0.5]]) { const p = pl.clone(true); p.scale.setScalar(s); p.position.set(X0 + 0.1, SILL + 0.03, z); scene.add(p); } } catch (e) {}
  for (let k = 0; k < 26; k++) { const a = k / 25, x = -2.5 + a * 4.6, y = 2.92 - Math.sin(a * Math.PI) * 0.18; const r = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), std([0xe84a5a, 0x3a8ee8, 0xf2c23a, 0x4ac86a, 0x9a5ae8][k % 5], 0.8), x, y, Z0 + 0.08, false); r.rotation.y = k % 2 ? Math.PI / 2 : 0; scene.add(r); }

  // light: the afternoon sun through the windows (low, from the left), sky fill, warm bounce
  const sun = new THREE.DirectionalLight(0xffe6c0, 4.2); sun.position.set(-14, 7.5, -3.5); sun.target.position.set(0, 0, 0.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xe8f0ff, 0xb89a70, 0.55); scene.add(hemi);
  const fill = new THREE.PointLight(0xfff0e0, 6, 12, 1.5); fill.position.set(1.5, 2.8, 1.5); scene.add(fill);
  const fill2 = new THREE.PointLight(0xfff0e0, 3, 10, 1.5); fill2.position.set(0.5, 2.8, -3.0); scene.add(fill2);
  // dust in the sunbeams (frozen when time stops)
  const dN = 500, dpos = new Float32Array(dN * 3), dseed = Array.from({ length: dN }, () => [Math.random(), Math.random(), Math.random()]);
  const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute("position", new THREE.BufferAttribute(dpos, 3));
  const dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xfff2d0, size: 0.012, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(dust);
  const setDust = (t) => { dseed.forEach(([a, b, c], i) => { dpos[i * 3] = X0 + 0.3 + a * 5 + Math.sin(t * 0.3 + i) * 0.05; dpos[i * 3 + 1] = 0.3 + ((b + t * 0.01) % 1) * 2.6; dpos[i * 3 + 2] = Z0 + 1 + c * 8 + Math.cos(t * 0.2 + i) * 0.05; }); dgeo.attributes.position.needsUpdate = true; };
  setDust(0);

  return { scene, camera, sky, fill, fill2, panelGlow, HH, SILL, HEAD, WZ, bloom: { strength: 0.35, radius: 0.5, threshold: 0.9 }, exposure: 1, post: {}, desks, NICO, setNote, note, setClock, drawBoard, board, clock, tdesk, door, sun, hemi, X0, X1, Z0, Z1, setDust };
}
