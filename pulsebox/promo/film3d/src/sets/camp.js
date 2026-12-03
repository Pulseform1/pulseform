// THE THIRTEENTH CAMPER: the bunkhouse at Camp Pinewood. One long plank room: six bunk beds (twelve beds) with their
// heads against the long walls and an aisle down the middle, and at the far end, under the window, one more bunk
// that nobody was given. The counselor's cot is by the door. A cork board by the door holds the old camp photos.
// Lit by a hanging lantern, by moonlight through three windows (painted pine woods outside), and by the counselor's
// flashlight (a shadow-casting spotlight the shots aim). Built from Poly Haven plank / floor textures.
import * as THREE from "three";
import { pbr, hdri, canvas, ctex, V, clamp, lerp, glowTex, rng } from "./kit.js";
import { worldUV } from "./town.js";

const TAU = Math.PI * 2;
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });

// the woods outside the windows, painted: sky, moon, three layers of pines, a low mist
function woodsCanvas(night) {
  const c = canvas(1024, 512), g = c.getContext("2d"), R = rng(night ? 7 : 3);
  const sky = g.createLinearGradient(0, 0, 0, 512);
  if (night) { sky.addColorStop(0, "#02040c"); sky.addColorStop(0.6, "#0c1630"); sky.addColorStop(1, "#16223e"); } else { sky.addColorStop(0, "#9cc4e4"); sky.addColorStop(1, "#e4eef0"); }
  g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  if (night) { for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.7})`; g.fillRect(R() * 1024, R() * 300, 1.5, 1.5); }
    const mg = g.createRadialGradient(640, 120, 10, 640, 120, 140); mg.addColorStop(0, "rgba(220,230,255,0.9)"); mg.addColorStop(0.25, "rgba(160,180,240,0.25)"); mg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = mg; g.fillRect(400, 0, 500, 300); g.fillStyle = "#eef2ff"; g.beginPath(); g.arc(640, 120, 34, 0, TAU); g.fill(); }
  const layer = (y0, hMin, hMax, col, n) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const x = (i / n) * 1100 - 40 + R() * 30, h = hMin + R() * (hMax - hMin), w = h * 0.32;
    g.beginPath(); g.moveTo(x, y0 - h); for (let k = 1; k <= 6; k++) { const yy = y0 - h + (h * k) / 6, ww = (w * k) / 6; g.lineTo(x + ww, yy); g.lineTo(x + ww * 0.55, yy); } g.lineTo(x, y0);
    for (let k = 6; k >= 1; k--) { const yy = y0 - h + (h * k) / 6, ww = (w * k) / 6; g.lineTo(x - ww * 0.55, yy); g.lineTo(x - ww, yy); } g.closePath(); g.fill(); g.fillRect(x - 4, y0 - 10, 8, 30); } g.fillRect(0, y0, 1024, 512 - y0); };
  layer(380, 120, 220, night ? "#0e1a30" : "#7a9a8a", 26); layer(430, 160, 280, night ? "#081222" : "#4a6e5a", 20); layer(500, 220, 360, night ? "#040a14" : "#2a4a38", 14);
  const mist = g.createLinearGradient(0, 330, 0, 512); mist.addColorStop(0, "rgba(0,0,0,0)"); mist.addColorStop(1, night ? "rgba(30,44,80,0.35)" : "rgba(220,230,230,0.3)"); g.fillStyle = mist; g.fillRect(0, 330, 1024, 182);
  return ctex(c);
}
// a wool camp blanket: plaid
function plaid(base, line) {
  const c = canvas(256, 256), g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.35; g.fillStyle = line; for (let k = 0; k < 256; k += 64) { g.fillRect(k + 10, 0, 18, 256); g.fillRect(0, k + 10, 256, 18); }
  g.globalAlpha = 0.25; g.fillStyle = "#000"; for (let k = 0; k < 256; k += 64) { g.fillRect(k + 40, 0, 4, 256); g.fillRect(0, k + 40, 256, 4); }
  g.globalAlpha = 1; for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
}

export async function createCamp(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 120);
  const env = await hdri(renderer, scene, "cabin_1k.hdr"); env.apply(scene, 0.25, 0, 0);
  scene.background = new THREE.Color(0x000000);
  const X0 = -4.5, X1 = 4.5, Z0 = -2.6, Z1 = 2.6, HH = 2.8;
  const wallM = pbr("wood_plank_wall", [1, 1], { roughness: 0.9, envMapIntensity: 0.6 }), floorM = pbr("old_wood_floor", [3, 2], { roughness: 0.8 });
  for (const t of [wallM.map, wallM.normalMap, wallM.roughnessMap, wallM.aoMap]) if (t) t.repeat.set(1, 1);
  const woodM = pbr("old_wood_floor", [0.4, 1], { color: 0xb08860, roughness: 0.75 }), darkWood = pbr("old_wood_floor", [0.4, 1], { color: 0x6a4a34, roughness: 0.8 });
  // floor and ceiling
  const floor = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(-Math.PI / 2), floorM, 0, 0, 0, false); floor.geometry.setAttribute("uv1", floor.geometry.attributes.uv); scene.add(floor);
  const ceil = mesh(worldUV(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0).rotateX(Math.PI / 2), 1.6), wallM, 0, HH, 0, false); scene.add(ceil);
  for (let x = X0 + 1; x < X1; x += 2) scene.add(mesh(new THREE.BoxGeometry(0.14, 0.18, Z1 - Z0), darkWood, x, HH - 0.09, 0));
  scene.add(mesh(new THREE.BoxGeometry(X1 - X0, 0.2, 0.16), darkWood, 0, HH - 0.1, 0));

  // walls: plank slabs with rectangular holes (windows, the door)
  function wall(len, h, holes = []) {
    const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(len / 2, 0); s.lineTo(len / 2, h); s.lineTo(-len / 2, h); s.lineTo(-len / 2, 0);
    holes.forEach(([cx, cy, w, hh]) => { const p = new THREE.Path(); p.moveTo(cx - w / 2, cy); p.lineTo(cx - w / 2, cy + hh); p.lineTo(cx + w / 2, cy + hh); p.lineTo(cx + w / 2, cy); p.lineTo(cx - w / 2, cy); s.holes.push(p); });
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false });
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6); g.setAttribute("uv1", g.attributes.uv);
    const m = new THREE.Mesh(g, wallM); m.castShadow = m.receiveShadow = true; return m;
  }
  const WIN = { y: 1.4, w: 1.1, h: 0.85 }, SWIN = { x: 0.6, y: 1.35, w: 0.8, h: 0.75 }, DOOR = { z: -1.2, w: 0.95, h: 2.05 };
  const wW = wall(Z1 - Z0, HH, [[0, WIN.y, WIN.w, WIN.h]]); wW.position.set(X0, 0, 0); wW.rotation.y = Math.PI / 2; wW.position.x -= 0.12; scene.add(wW);
  const wE = wall(Z1 - Z0, HH, [[-DOOR.z, 0, DOOR.w, DOOR.h]]); wE.position.set(X1, 0, 0); wE.rotation.y = -Math.PI / 2; wE.position.x += 0.12; scene.add(wE);
  const wN = wall(X1 - X0 + 0.24, HH, [[SWIN.x, SWIN.y, SWIN.w, SWIN.h]]); wN.position.set(0, 0, Z0 - 0.12); scene.add(wN);
  const wS = wall(X1 - X0 + 0.24, HH, [[-SWIN.x, SWIN.y, SWIN.w, SWIN.h]]); wS.position.set(0, 0, Z1 + 0.12); wS.rotation.y = Math.PI; scene.add(wS);
  // window frames, crosses, glass; the woods beyond
  const frameM = std(0xe8e0cc, 0.6), glassM = std(0x9ab0c8, 0.05, { metalness: 0.2, transparent: true, opacity: 0.12, depthWrite: false });
  const nightT = woodsCanvas(true), dayT = woodsCanvas(false), outM = new THREE.MeshBasicMaterial({ map: nightT, toneMapped: false, fog: false });
  function frame(w, h, pos, ry) {
    const g = new THREE.Group(); g.position.copy(pos); g.rotation.y = ry; scene.add(g);
    for (const [fw, fh, x, y] of [[w + 0.12, 0.07, 0, h / 2], [w + 0.12, 0.07, 0, -h / 2], [0.07, h, -w / 2, 0], [0.07, h, w / 2, 0], [0.04, h, 0, 0], [w, 0.04, 0, 0]]) g.add(mesh(new THREE.BoxGeometry(fw, fh, 0.16), frameM, x, y, 0));
    g.add(mesh(new THREE.BoxGeometry(w + 0.2, 0.05, 0.24), frameM, 0, -h / 2 - 0.04, 0.06));
    const gl = mesh(new THREE.PlaneGeometry(w, h), glassM, 0, 0, 0, false); g.add(gl);
    const out = mesh(new THREE.PlaneGeometry(w * 6, h * 4), outM, 0, 0.6, -3.5, false); out.castShadow = false; out.receiveShadow = false; g.add(out);
    return g;
  }
  const winW = frame(WIN.w, WIN.h, V(X0 - 0.06, WIN.y + WIN.h / 2, 0), Math.PI / 2);
  frame(SWIN.w, SWIN.h, V(SWIN.x, SWIN.y + SWIN.h / 2, Z0 - 0.06), 0);
  frame(SWIN.w, SWIN.h, V(SWIN.x, SWIN.y + SWIN.h / 2, Z1 + 0.06), Math.PI);
  // the west window opens (a hinged sash) and has a thin curtain that can blow in
  const curtC = canvas(256, 256), cg = curtC.getContext("2d"); cg.fillStyle = "#e8dcc0"; cg.fillRect(0, 0, 256, 256); cg.fillStyle = "rgba(160,60,50,0.35)"; for (let x = 0; x < 256; x += 32) cg.fillRect(x, 0, 10, 256);
  const curtGeo = new THREE.PlaneGeometry(0.6, 1.05, 12, 16), curtBase = Float32Array.from(curtGeo.attributes.position.array);
  const curtain = mesh(curtGeo, new THREE.MeshStandardMaterial({ map: ctex(curtC), side: THREE.DoubleSide, roughness: 0.9, transparent: true, opacity: 0.9 }), X0 + 0.04, WIN.y + WIN.h / 2 - 0.05, -0.32, true);
  curtain.rotation.y = Math.PI / 2; scene.add(curtain);
  const setCurtain = (k, t) => { const a = curtGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = curtBase[i * 3], y = curtBase[i * 3 + 1], hang = (0.525 - y) / 1.05;
    a.setZ(i, k * hang * hang * (0.35 + 0.12 * Math.sin(t * 3 + x * 6 + y * 2)) + 0.015 * Math.sin(t * 2 + y * 8) * (0.2 + k)); } a.needsUpdate = true; curtGeo.computeVertexNormals(); };
  setCurtain(0, 0);

  // the door (hinged on its north edge) and the night outside it
  const doorG = new THREE.Group(); doorG.position.set(X1 - 0.02, 0, DOOR.z - DOOR.w / 2); scene.add(doorG);
  const doorP = mesh(new THREE.BoxGeometry(0.05, DOOR.h - 0.02, DOOR.w - 0.02), pbr("wood_plank_wall", [0.6, 1.2], { color: 0x9a7a5a }), 0, DOOR.h / 2, DOOR.w / 2); doorG.add(doorP);
  const knob = mesh(new THREE.SphereGeometry(0.035, 12, 8), std(0xc8a050, 0.3, { metalness: 0.8 }), -0.05, 1.0, DOOR.w - 0.1); doorG.add(knob);
  for (const [w, h, y, z] of [[0.1, DOOR.h + 0.08, DOOR.h / 2, DOOR.z - DOOR.w / 2 - 0.05], [0.1, DOOR.h + 0.08, DOOR.h / 2, DOOR.z + DOOR.w / 2 + 0.05], [0.1, 0.1, DOOR.h + 0.04, DOOR.z]]) scene.add(mesh(new THREE.BoxGeometry(0.06, h, z === DOOR.z ? DOOR.w + 0.2 : w), frameM, X1 - 0.03, y, z));
  const outDoor = mesh(new THREE.PlaneGeometry(6, 4), outM, X1 + 2.5, 1.5, DOOR.z, false); outDoor.rotation.y = -Math.PI / 2; scene.add(outDoor);
  const setDoor = (k) => (doorG.rotation.y = -k * 1.9);

  // ---- bunks: heads against the long walls, an aisle down the middle; and the one under the window
  const plaids = [["#8a2a2a", "#e8c070"], ["#2a4a7a", "#d8d8e8"], ["#2e5a3a", "#e8d8a0"], ["#6a4a2a", "#e0a060"], ["#5a2a5a", "#e0b0d0"], ["#2a5a5a", "#f0e0b0"]];
  const blankets = plaids.map(([a, b]) => new THREE.MeshStandardMaterial({ map: plaid(a, b), roughness: 0.95 }));
  const sheetM = std(0xeee6d4, 0.9), mattM = std(0xd8d0bc, 0.9), pillowM = std(0xf4eee0, 0.95);
  const beds = [];   // { x, z, y (mattress top), seat (aisle end), heading (to the aisle), lump, blanket }
  const LT = 0.48, LB = 0.44, LT2 = 1.4;
  function bunk(x, z, ry, i) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    // local: length along +z (head at z = 0), width along x
    const L = 1.95, Wd = 0.95;
    for (const [px, pz] of [[-Wd / 2, 0.04], [Wd / 2, 0.04], [-Wd / 2, L - 0.04], [Wd / 2, L - 0.04]]) g.add(mesh(new THREE.BoxGeometry(0.075, 1.82, 0.075), woodM, px, 0.91, pz));
    for (const y of [0.3, 1.22]) { for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.12, L), woodM, s * Wd / 2, y, L / 2)); for (const zz of [0.04, L - 0.04]) g.add(mesh(new THREE.BoxGeometry(Wd, 0.22, 0.05), woodM, 0, y + 0.06, zz)); }
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.1, L * 0.8), woodM, s * Wd / 2, 1.62, L / 2));
    // ladder at the foot, on the +x side
    for (let k = 0; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.04, 0.04, 0.32), darkWood, Wd / 2 + 0.05, 0.38 + k * 0.28, L - 0.25));
    for (const y of [0.36, 1.28]) {
      const lv = y < 1 ? 0 : 1, bi = beds.length;
      g.add(mesh(new THREE.BoxGeometry(Wd - 0.08, 0.13, L - 0.1), mattM, 0, y + 0.065, L / 2));
      g.add(mesh(new THREE.BoxGeometry(Wd - 0.06, 0.02, L - 0.14), sheetM, 0, y + 0.14, L / 2));
      const pil = mesh(new THREE.CapsuleGeometry(0.11, 0.42, 4, 10).rotateZ(Math.PI / 2), pillowM, 0, y + 0.2, 0.28); pil.scale.set(1, 0.6, 1.4); g.add(pil);
      const bm = blankets[(i * 2 + lv) % blankets.length];
      const bl = mesh(new THREE.BoxGeometry(Wd - 0.02, 0.035, L * 0.62), bm, 0, y + 0.165, L * 0.63); g.add(bl);
      // a sleeper under the blanket (a lump, head under too)
      const lump = mesh(new THREE.CapsuleGeometry(0.2, 1.0, 4, 12).rotateX(Math.PI / 2), bm, 0, y + 0.2, L * 0.5); lump.scale.set(1, 0.55, 1); lump.visible = false; g.add(lump);
      const seat = new THREE.Vector3(0, y + 0.14, L - 0.12).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)).add(g.position);
      const mid = new THREE.Vector3(0, y + 0.14, L / 2).applyMatrix4(new THREE.Matrix4().makeRotationY(ry)).add(g.position);
      beds.push({ i: bi, level: lv, seat, mid, heading: ry, lump, blanket: bl, group: g });
    }
    return g;
  }
  const XS = [-2.45, -0.45, 1.55];
  XS.forEach((x, i) => bunk(x, Z0 + 0.02, 0, i));          // north wall, facing +z
  XS.forEach((x, i) => bunk(x, Z1 - 0.02, Math.PI, i + 3)); // south wall, facing -z
  // the window bunk: along the west wall, under the window, its open side to the room (+x)
  // the window bunk: along the west wall, under the window; its long open side faces the room (+x)
  const winBunk = bunk(X0 + 0.55, -0.97, 0, 6);
  beds.slice(12).forEach((b, k) => { const y = k ? 1.28 + 0.14 : 0.36 + 0.14; b.seat = V(X0 + 0.95, y, 0.05); b.mid = V(X0 + 0.55, y, 0.0); b.heading = Math.PI / 2; });
  // the counselor's cot, by the door: canvas on a low frame
  const cot = new THREE.Group(); cot.position.set(3.75, 0, 1.45); scene.add(cot);
  cot.add(mesh(new THREE.BoxGeometry(0.8, 0.1, 1.9), std(0x4a5a3a, 0.9), 0, 0.4, 0));
  for (const [x, z] of [[-0.38, -0.9], [0.38, -0.9], [-0.38, 0.9], [0.38, 0.9]]) cot.add(mesh(new THREE.BoxGeometry(0.04, 0.4, 0.04), std(0x3a3a3a, 0.5, { metalness: 0.6 }), x, 0.2, z));
  const cotBlanket = mesh(new THREE.BoxGeometry(0.82, 0.04, 1.2), blankets[3], 0, 0.47, 0.3); cot.add(cotBlanket);
  const cotPillow = mesh(new THREE.CapsuleGeometry(0.11, 0.4, 4, 10).rotateZ(Math.PI / 2), pillowM, 0, 0.5, 0.72); cotPillow.scale.set(1, 0.6, 1.4); cot.add(cotPillow);
  // a footlocker at the foot of each bottom bunk, a few duffels
  const lockerM = std(0x3a4a6a, 0.6);
  XS.forEach((x) => { scene.add(mesh(new THREE.BoxGeometry(0.7, 0.35, 0.4), lockerM, x, 0.175, Z0 + 2.2)); scene.add(mesh(new THREE.BoxGeometry(0.7, 0.35, 0.4), std(0x6a3a2a, 0.6), x, 0.175, Z1 - 2.2)); });

  // ---- the cork board by the door: a pennant, notices, and the old camp photos (canvases the shots draw)
  const board = new THREE.Group(); board.position.set(3.25, 1.45, Z1 - 0.01); board.rotation.y = Math.PI; scene.add(board);
  const corkC = canvas(256, 256), kg = corkC.getContext("2d"); kg.fillStyle = "#b8875a"; kg.fillRect(0, 0, 256, 256); for (let i = 0; i < 6000; i++) { kg.fillStyle = `rgba(${Math.random() > 0.5 ? "80,50,20" : "230,190,140"},${Math.random() * 0.25})`; kg.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  board.add(mesh(new THREE.BoxGeometry(1.3, 0.9, 0.03), new THREE.MeshStandardMaterial({ map: ctex(corkC), roughness: 1 }), 0, 0, 0.015));
  board.add(mesh(new THREE.BoxGeometry(1.36, 0.96, 0.02), darkWood, 0, 0, 0.005));
  const photoC = canvas(768, 512), photoT = ctex(photoC), photoM = new THREE.MeshStandardMaterial({ map: photoT, roughness: 0.4 });
  const photo = mesh(new THREE.PlaneGeometry(0.54, 0.36), photoM, 0.22, 0.05, 0.035, false); board.add(photo);
  board.add(mesh(new THREE.BoxGeometry(0.6, 0.42, 0.012), std(0x2a1a10, 0.5), 0.22, 0.05, 0.028));
  const note = (w, h, x, y, col, txt, rot = 0) => { const c = canvas(256, Math.round(256 * h / w)), g = c.getContext("2d"); g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#2a2a3a"; g.font = "bold 30px Nunito, sans-serif"; g.textAlign = "center"; txt.split("\n").forEach((l, k) => g.fillText(l, 128, 46 + k * 38));
    const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: ctex(c), roughness: 0.9 }), x, y, 0.034, false); m.rotation.z = rot; board.add(m); };
  note(0.3, 0.38, -0.4, 0.12, "#f4ecd0", "LIGHTS OUT\n9:00 PM\n\nHEADCOUNT\nEVERY\nNIGHT", 0.05);
  note(0.26, 0.2, -0.42, -0.28, "#f2d24a", "SWIM TEST\nTUESDAY", -0.06);
  const penC = canvas(512, 160), pg = penC.getContext("2d"); pg.fillStyle = "#2e6a3e"; pg.beginPath(); pg.moveTo(0, 0); pg.lineTo(512, 80); pg.lineTo(0, 160); pg.closePath(); pg.fill(); pg.fillStyle = "#f4ecd0"; pg.font = "900 54px Nunito, sans-serif"; pg.fillText("PINEWOOD", 24, 98);
  const pennant = mesh(new THREE.PlaneGeometry(0.7, 0.22), new THREE.MeshStandardMaterial({ map: ctex(penC), transparent: true, roughness: 0.9, side: THREE.DoubleSide }), 0, 0.62, 0.02, false); board.add(pennant);

  // ---- light: a hanging lantern, moonlight through the windows, the counselor's flashlight
  const hemi = new THREE.HemisphereLight(0x8aa0d0, 0x2a2018, 0); scene.add(hemi);
  const lanternG = new THREE.Group(); lanternG.position.set(0.6, HH - 0.55, 0.75); scene.add(lanternG);
  lanternG.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.45, 4), std(0x222222), 0, 0.33, 0, false));
  const lampGlass = new THREE.MeshStandardMaterial({ color: 0xffe0a0, emissive: 0xffa040, emissiveIntensity: 0, transparent: true, opacity: 0.85 });
  lanternG.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12), lampGlass, 0, 0, 0, false));
  lanternG.add(mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.06, 12), std(0x2a2a2a, 0.5, { metalness: 0.6 }), 0, 0.12, 0, false));
  const lantern = new THREE.PointLight(0xffa850, 0, 9, 1.6); lantern.castShadow = true; lantern.shadow.mapSize.set(1024, 1024); lantern.shadow.bias = -0.002; lanternG.add(lantern);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("255,170,90"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.scale.setScalar(0.6); lanternG.add(glow);
  const moonW = new THREE.SpotLight(0x8aa6e8, 0, 12, 0.55, 0.6, 1.2); moonW.position.set(X0 - 2.2, 3.0, 0.3); moonW.target.position.set(X0 + 1.6, 0.6, 0.0); moonW.castShadow = true; moonW.shadow.mapSize.set(1024, 1024); moonW.shadow.bias = -0.002; scene.add(moonW, moonW.target);
  const moonN = new THREE.SpotLight(0x8aa6e8, 0, 8, 0.5, 0.7, 1.2); moonN.position.set(SWIN.x - 0.6, 2.6, Z0 - 2.0); moonN.target.position.set(SWIN.x + 0.3, 0, 0.6); scene.add(moonN, moonN.target);
  const sunS = new THREE.SpotLight(0xfff0d0, 0, 12, 0.6, 0.6, 1.0); sunS.position.set(-SWIN.x - 1.0, 3.0, Z1 + 2.2); sunS.target.position.set(-SWIN.x + 0.6, 0, -0.6); sunS.castShadow = true; sunS.shadow.mapSize.set(1024, 1024); scene.add(sunS, sunS.target);
  const flash = new THREE.SpotLight(0xfff2d8, 0, 14, 0.32, 0.45, 1.4); flash.castShadow = true; flash.shadow.mapSize.set(1024, 1024); flash.shadow.bias = -0.002; flash.shadow.camera.near = 0.1; scene.add(flash, flash.target);
  const doorLight = new THREE.SpotLight(0x8aa6e8, 0, 8, 0.6, 0.7, 1.2); doorLight.position.set(X1 + 1.5, 2.2, DOOR.z); doorLight.target.position.set(X1 - 2.0, 0, DOOR.z); scene.add(doorLight, doorLight.target);

  // mood: 'evening' (lantern on), 'night' (moonlight only), 'day'; flash 0..1 (the shots place it)
  let mood = "night";
  function light({ mood: m = "night", lantern: lk = 1, moon = 1, flash: fk = 0, door = 0, t = 0 } = {}) {
    mood = m; const day = m === "day", eve = m === "evening";
    lantern.intensity = eve ? 7 * lk * (0.94 + 0.06 * Math.sin(t * 9) * Math.sin(t * 4.3)) : 0; lampGlass.emissiveIntensity = eve ? 2.5 * lk : 0; glow.material.opacity = eve ? 0.55 * lk : 0;
    hemi.intensity = day ? 0.9 : eve ? 0.12 : 0.16 * moon; hemi.color.set(day ? 0xfff4e4 : 0x6a80c0);
    moonW.intensity = day ? 0 : (eve ? 14 : 40) * moon; moonN.intensity = day ? 0 : 16 * moon; sunS.intensity = day ? 40 : 0;
    scene.environmentIntensity = day ? 0.6 : eve ? 0.12 : 0.08; outM.map = day ? dayT : nightT; outM.color.setScalar(day ? 1 : 0.9);
    flash.intensity = 60 * fk; doorLight.intensity = 18 * door;
    for (const l of [lantern, moonW, moonN, sunS, flash, doorLight]) l.visible = l.intensity > 0;
  }
  light({});
  return {
    scene, camera, bloom: { strength: 0.6, radius: 0.5, threshold: 0.85 }, exposure: 1, post: {},
    light, get mood() { return mood; }, beds, winBunk, cot, cotBlanket, board, photo, photoC, photoT, curtain, setCurtain, setDoor, doorG, flash, lantern, lanternG,
    X0, X1, Z0, Z1, HH, WIN, SWIN, DOOR,
  };
}
