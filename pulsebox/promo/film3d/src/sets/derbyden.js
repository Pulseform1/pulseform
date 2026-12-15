// DERBY DEN: the two worlds of LIVE CALL (Shopping Cart Derby), both made to be cel-shaded (celshade.js) in the clean look.
//  * createDen(): the family living room on championship night, dressed up as a TV studio by a six-year-old. The family
//    computer on a desk against the left wall (a big monitor whose screen shows whatever texture the shot gives it, a
//    keyboard, a mouse, a gaming chair), a couch facing it (cushions, a throw), a coffee table with a cereal bowl and the
//    cereal box, a hand-painted bedsheet banner (WORLD CHAMPIONSHIP) and bunting, a lamp, a plant, a bookshelf, a rug,
//    the window, and through the back the open kitchen: a counter with the sink (one spoon in it), the tap, a dish rack,
//    a tea towel and the window over the sink.
//  * createAisle(): Shopping Cart Derby's Cereal Aisle in 3D (public/games/shopping-cart-derby.html, THEMES.cereal): a
//    cream checkered floor, tall white shelves packed with cereal boxes on both sides, the dark ceiling with its light
//    panels, the blue hanging aisle sign AISLE 5 · CEREAL & SNACKS, a red SALE! banner, and the CHECKOUT finish banner
//    (black and white checks, a red plate). The track: a straight, a right-hand bend, a straight. The game's things in
//    the aisle: FIZZ soda cans, the stack of cans, a basket, a CAUTION WET FLOOR sign, cardboard boxes, a spill, coins and
//    the mystery box. makeCart(): a shopping cart (wire basket, red handle, four casters) to ride on the back rail.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.7, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbox = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), mat, x, y, z);
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (r0, r1, h, mat, x = 0, y = 0, z = 0, n = 16) => mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat, x, y, z);
const glow = (col) => new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
function cTex(w, h, draw, srgb = true) { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = ctex(c, srgb); t.userData = { c, g }; return t; }
function rngF(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
function dotTex() { return cTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }); }
const rrp = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// a particle pool (points with their own colour): sparks, fizz, steam, soap bubbles
function particles(scene, n = 2400, size = 0.12, additive = true) {
  const geo = new THREE.BufferGeometry(), pp = new Float32Array(n * 3), pc = new Float32Array(n * 3); geo.setAttribute("position", new THREE.BufferAttribute(pp, 3)); geo.setAttribute("color", new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTex(), vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, alphaTest: 0.05, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  pts.frustumCulled = false; pts.userData.noInk = true; scene.add(pts);
  let k = 0; return { pts, clear() { k = 0; }, add(p, c, s = 1) { if (k >= n) return; pp.set([p.x, p.y, p.z], k * 3); pc.set([c.r * s, c.g * s, c.b * s], k * 3); k++; }, done() { geo.setDrawRange(0, k); geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; } };
}

// ====================================================================== the living room
function floorTex() { const t = cTex(512, 512, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = ["#c08a5a", "#b47f52", "#c8935f", "#b98656"][i % 4]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(90,50,20,.25)"; g.fillRect(0, i * 64, 512, 3); g.fillRect((i * 173) % 512, i * 64, 3, 64); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return t; }
function wallTex() { return cTex(512, 512, (g, w, h) => { g.fillStyle = "#8fd0c8"; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.16)"; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 26, h); }); }
function kitchenWallTex() { const t = cTex(256, 256, (g) => { g.fillStyle = "#f6f2e8"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#d8d2c4"; g.lineWidth = 3; for (let x = 0; x <= 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (let y = 0; y <= 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; }
function rugTex() { return cTex(512, 512, (g) => { g.fillStyle = "#f2b33a"; g.fillRect(0, 0, 512, 512); for (let r = 0; r < 6; r++) { g.strokeStyle = ["#e8523a", "#ffffff", "#2f7ad8"][r % 3]; g.lineWidth = 14; g.strokeRect(24 + r * 26, 24 + r * 26, 464 - r * 52, 464 - r * 52); } }); }
function bannerTex() {   // a bedsheet painted by a six-year-old: big wobbly letters, stars, a trophy
  return cTex(1024, 320, (g, w, h) => {
    g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(180,170,150,.5)"; g.lineWidth = 3; for (let x = 0; x < w; x += 90) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 30, h / 2, x + 8, h); g.stroke(); }
    const word = (txt, y, px, col, rot) => { g.save(); g.translate(w / 2, y); g.rotate(rot); g.font = `400 ${px}px 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * 0.14; g.strokeStyle = "#1d1b2a"; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
    word("WORLD", 92, 118, "#e8322b", -0.03); word("CHAMPIONSHIP", 222, 112, "#2f8cff", 0.02);
    for (const [x, y, c] of [[80, 80, "#ffd23f"], [940, 90, "#2dbd6e"], [70, 250, "#ff5fa2"], [950, 240, "#ffd23f"]]) { g.save(); g.translate(x, y); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 18 : 40; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 6; g.strokeStyle = "#1d1b2a"; g.stroke(); g.restore(); }
  });
}
function outsideTex() {   // the street at dusk: a purple sky, the first star, roofs, lit windows, a tree
  return cTex(512, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#3a3a8a"); sky.addColorStop(0.55, "#b06aa8"); sky.addColorStop(1, "#ffb07a"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff8d8"; g.beginPath(); g.arc(380, 90, 6, 0, TAU); g.fill();
    for (const [x, y, ww, hh, c] of [[-20, 360, 200, 200, "#5a4a8a"], [170, 330, 180, 240, "#6a5a9a"], [350, 370, 200, 200, "#4a3a7a"]]) { g.fillStyle = c; g.fillRect(x, y, ww, hh); g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x + ww / 2, y - 70); g.lineTo(x + ww + 10, y); g.fill(); g.fillStyle = "#ffd27a"; g.fillRect(x + 30, y + 40, 40, 44); g.fillRect(x + ww - 80, y + 40, 40, 44); }
    g.fillStyle = "#2a4a5a"; g.beginPath(); g.arc(120, 300, 70, 0, TAU); g.fill(); g.fillRect(112, 300, 16, 120);
  });
}
// a cereal box face: a coloured box, a bowl with a swirl of loops, a big name stripe
const CEREAL = [["#e8322b", "LOOPS"], ["#ffd23f", "CRUNCH"], ["#2f8cff", "OATIES"], ["#2dbd6e", "FLAKES"], ["#ff8a1f", "PUFFS"], ["#8a5cf6", "MALLOWS"], ["#d4145a", "BERRY O"], ["#00a7a0", "CRISPY"]];
function cerealFace(col, name) {
  return cTex(256, 360, (g, w, h) => {
    g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(0, 0, w, 30);
    g.fillStyle = "#ffffff"; rrp(g, 18, 34, w - 36, 74, 16); g.fill(); g.font = "900 46px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; g.fillText(name, w / 2, 74);
    g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(w / 2, 250, 96, 46, 0, 0, Math.PI); g.fill(); g.fillStyle = "#e8e4dc"; g.beginPath(); g.ellipse(w / 2, 250, 96, 20, 0, 0, TAU); g.fill();
    const lc = ["#ffd23f", "#e8322b", "#ff8a1f", "#2dbd6e", "#ffffff"]; for (let i = 0; i < 14; i++) { g.strokeStyle = lc[i % 5]; g.lineWidth = 9; g.beginPath(); g.arc(w / 2 - 70 + (i % 7) * 23, 232 - Math.floor(i / 7) * 18 + (i % 2) * 5, 10, 0, TAU); g.stroke(); }
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, h - 26, w, 26);
  });
}

export function createDen() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#2a1a2a");
  const camera = new THREE.PerspectiveCamera(44, 1080 / 1920, 0.05, 80);
  const add = (m) => (scene.add(m), m);
  // ---- the shell: a warm wood floor, mint walls, a white ceiling; back wall z = -3.4 with the kitchen opening on the right
  const BZ = -3.4, LX = -3.4, RX = 3.6;
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std("#ffffff", 0.65, { map: floorTex() }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const wallM = std("#ffffff", 0.95, { map: wallTex() });
  // the back wall: solid from LX to 0.9, the kitchen opening 0.9..3.6 (open above a counter: the kitchen is a step back)
  const KX0 = 0.9, KZ = -4.9;
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(KX0 - LX + 0.2, 3.2), wallM)); m.position.set((LX + KX0) / 2, 1.6, BZ); m.receiveShadow = true; }
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(RX - KX0, 0.5), wallM)); m.position.set((KX0 + RX) / 2, 2.95, BZ); }   // the header over the opening
  add(box(0.16, 3.2, 0.16, std("#fff6ea", 0.5), KX0, 1.6, BZ));
  const lw = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), wallM)); lw.rotation.y = Math.PI / 2; lw.position.set(LX, 1.6, 2); lw.receiveShadow = true;
  const rw = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), wallM)); rw.rotation.y = -Math.PI / 2; rw.position.set(RX, 1.6, 2); rw.receiveShadow = true;
  const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(12, 12), std("#fbf4ea"))); ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2;
  const trimM = std("#fff6ea", 0.5); add(box(KX0 - LX, 0.14, 0.04, trimM, (LX + KX0) / 2, 0.07, BZ + 0.02));
  // ---- the kitchen behind the opening: tiled walls, a counter with the sink, the tap, a dish rack, a window over the sink
  const kwM = std("#ffffff", 0.9, { map: kitchenWallTex() });
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(RX - KX0 + 0.4, 3.2), kwM)); m.position.set((KX0 + RX) / 2, 1.6, KZ); }
  for (const x of [KX0, RX]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(KZ - BZ < 0 ? BZ - KZ : 1.5, 3.2), kwM)); m.rotation.y = x === KX0 ? Math.PI / 2 : -Math.PI / 2; m.position.set(x, 1.6, (BZ + KZ) / 2); }
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(RX - KX0, BZ - KZ), std("#e8e0d0", 0.6))); m.rotation.x = -Math.PI / 2; m.position.set((KX0 + RX) / 2, 0.003, (BZ + KZ) / 2); m.receiveShadow = true; }
  const kit = new THREE.Group(); kit.position.set(2.25, 0, KZ + 0.34); add(kit);
  const cabM = std("#f2c94a", 0.6), topM = std("#f4f1ea", 0.35);
  // (the counter is built round a hole for the sink: the sink sits at kit-local x = -0.1, 0.62 wide, 0.44 deep)
  kit.add(rbox(0.84, 0.86, 0.62, 0.03, cabM, -0.88, 0.43, 0)); kit.add(rbox(1.08, 0.86, 0.62, 0.03, cabM, 0.76, 0.43, 0)); kit.add(rbox(0.6, 0.5, 0.62, 0.03, cabM, -0.1, 0.25, 0));
  kit.add(box(0.94, 0.06, 0.68, topM, -0.88, 0.89, 0.02)); kit.add(box(1.14, 0.06, 0.68, topM, 0.76, 0.89, 0.02)); kit.add(box(0.62, 0.06, 0.12, topM, -0.1, 0.89, 0.3)); kit.add(box(0.62, 0.06, 0.12, topM, -0.1, 0.89, -0.26));
  for (let i = 0; i < 4; i++) { kit.add(box(0.6, 0.7, 0.02, std("#ffd96a", 0.55), -0.96 + i * 0.64, 0.42, 0.32)); kit.add(rbox(0.16, 0.025, 0.03, 0.01, std("#5a5a6a", 0.4, { metalness: 0.4 }), -0.96 + i * 0.64, 0.72, 0.345)); }
  // the sink: a steel basin let into the counter, the tap arching over it
  const steel = std("#c8d0d8", 0.25, { metalness: 0.6 });
  const SINK = V(2.15, 0.9, KZ + 0.36);
  const sink = new THREE.Group(); sink.position.copy(SINK); add(sink);
  { const bm = std("#a8b2bc", 0.3, { metalness: 0.5, side: THREE.DoubleSide }); for (const [w, h, d, x, y, z] of [[0.54, 0.2, 0.01, 0, -0.1, -0.18], [0.54, 0.2, 0.01, 0, -0.1, 0.18], [0.01, 0.2, 0.36, -0.27, -0.1, 0], [0.01, 0.2, 0.36, 0.27, -0.1, 0]]) sink.add(box(w, h, d, bm, x, y, z));
    for (const [w, d, x, z] of [[0.62, 0.04, 0, -0.2], [0.62, 0.04, 0, 0.2], [0.04, 0.44, -0.29, 0], [0.04, 0.44, 0.29, 0]]) sink.add(box(w, 0.02, d, steel, x, 0.0, z)); }
  sink.add(box(0.5, 0.01, 0.32, std("#8a96a2", 0.3, { metalness: 0.5 }), 0, -0.19, 0));
  const tap = new THREE.Group(); tap.position.set(0, 0, -0.2); sink.add(tap); tap.add(cyl(0.022, 0.026, 0.3, steel, 0, 0.15, 0)); const arc = mesh(new THREE.TorusGeometry(0.1, 0.018, 8, 16, Math.PI), steel, 0, 0.3, 0.1); arc.rotation.y = Math.PI / 2; tap.add(arc); tap.add(cyl(0.02, 0.02, 0.06, steel, 0, 0.27, 0.2));
  // the one spoon, lying in the bottom of the sink
  const spoon = new THREE.Group(); spoon.position.set(0.02, -0.175, 0.03); spoon.rotation.y = 0.5; spoon.scale.setScalar(1.5); sink.add(spoon);
  const spoonM = std("#e8eef4", 0.15, { metalness: 0.7 }); const bowlG = new THREE.SphereGeometry(0.03, 16, 10, 0, TAU, 0, Math.PI / 2); bowlG.scale(1, 0.35, 1.4);
  spoon.add(mesh(bowlG, spoonM, 0, 0.004, -0.05)); spoon.add(box(0.012, 0.006, 0.13, spoonM, 0, 0.006, 0.04));
  // a held spoon (for the end: the same spoon, raised like a trophy)
  const heldSpoon = new THREE.Group(); heldSpoon.add(mesh(bowlG, spoonM, 0, 0.08, 0)); heldSpoon.children[0].rotation.x = Math.PI / 2; heldSpoon.add(box(0.012, 0.13, 0.006, spoonM, 0, -0.01, 0)); heldSpoon.visible = false; heldSpoon.scale.setScalar(2.4); add(heldSpoon);
  // dish rack (empty!), a tea towel on the oven rail, soap, a plant on the sill, the window over the sink
  const rack = new THREE.Group(); rack.position.set(2.95, 0.92, KZ + 0.36); add(rack); const wire = std("#e8eaee", 0.4, { metalness: 0.3 });
  rack.add(box(0.46, 0.02, 0.34, wire, 0, 0.01, 0)); for (let i = 0; i < 6; i++) rack.add(box(0.008, 0.16, 0.3, wire, -0.2 + i * 0.08, 0.09, 0)); for (const s of [-1, 1]) rack.add(box(0.46, 0.012, 0.012, wire, 0, 0.16, s * 0.16));
  add(cyl(0.035, 0.035, 0.16, std("#3dd06a", 0.3), 1.65, 0.98, KZ + 0.3)); add(cyl(0.012, 0.012, 0.06, std("#ffffff", 0.3), 1.65, 1.09, KZ + 0.3));
  add(box(0.5, 0.06, 0.14, std("#5ac8ff", 0.4), 1.18, 0.93, KZ + 0.4)).rotation.y = 0.15;   // a sponge
  const winM = new THREE.MeshBasicMaterial({ map: outsideTex(), toneMapped: false, fog: false }); winM.color.setScalar(0.95);
  { const w = mesh(new THREE.PlaneGeometry(1.1, 0.8), winM, 2.15, 1.75, KZ + 0.01, false); add(w); const frM = std("#ffffff", 0.45);
    for (const [ww, hh, x, y] of [[1.2, 0.06, 2.15, 2.15], [1.2, 0.06, 2.15, 1.35], [0.06, 0.86, 1.58, 1.75], [0.06, 0.86, 2.72, 1.75], [0.04, 0.8, 2.15, 1.75]]) add(box(ww, hh, 0.05, frM, x, y, KZ + 0.03));
    add(box(1.26, 0.05, 0.16, frM, 2.15, 1.32, KZ + 0.08)); const pot = cyl(0.07, 0.055, 0.12, std("#e8723a", 0.6), 2.55, 1.41, KZ + 0.08); add(pot);
    for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.06, 10, 8), std("#3a9a4a", 0.7), 2.55 + Math.cos(i * 1.3) * 0.05, 1.52 + (i % 2) * 0.04, KZ + 0.08 + Math.sin(i * 1.3) * 0.04); l.scale.set(1, 1.4, 1); add(l); } }
  // a wall clock and a fridge in the kitchen corner
  { const fr = new THREE.Group(); fr.position.set(1.25, 0, KZ + 0.4); add(fr); fr.add(rbox(0.7, 1.9, 0.66, 0.05, std("#e8f0f6", 0.4), 0, 0.95, 0)); fr.add(box(0.66, 0.012, 0.02, std("#a8b4c0", 0.4), 0, 1.3, 0.335)); fr.add(box(0.03, 0.4, 0.04, std("#a8b4c0", 0.3), 0.26, 1.55, 0.35));
    for (const [x, y, c] of [[-0.15, 1.6, "#ff5fa2"], [0.05, 1.0, "#ffd23f"], [-0.1, 0.9, "#2f8cff"]]) fr.add(box(0.12, 0.14, 0.01, std(c, 0.6), x, y, 0.34)); fr.visible = false; }
  // ---- the desk against the left wall: the family computer (a big monitor facing into the room), keyboard, mouse, chair
  const DESK = new THREE.Group(); DESK.position.set(LX + 0.45, 0, -1.6); add(DESK);
  const deskM = std("#ffffff", 0.45), legM = std("#2a2a3a", 0.4);
  DESK.add(rbox(0.8, 0.05, 1.6, 0.015, deskM, 0, 0.74, 0)); for (const [x, z] of [[-0.34, -0.74], [0.34, -0.74], [-0.34, 0.74], [0.34, 0.74]]) DESK.add(box(0.05, 0.74, 0.05, legM, x, 0.37, z));
  DESK.add(rbox(0.36, 0.5, 0.04, 0.01, std("#ffffff", 0.5), -0.1, 0.48, -0.55));   // a little drawer unit
  const mon = new THREE.Group(); mon.position.set(-0.12, 0.765, 0); mon.rotation.y = Math.PI / 2; DESK.add(mon);   // screen faces +x (into the room)
  const monM = std("#1d1d26", 0.35);
  mon.add(box(0.26, 0.02, 0.2, monM, 0, 0.01, -0.02)); mon.add(box(0.06, 0.3, 0.04, monM, 0, 0.16, -0.06));
  const SW = 1.06, SH = SW * 9 / 16; mon.add(rbox(SW + 0.06, SH + 0.06, 0.04, 0.012, monM, 0, 0.32 + SH / 2, -0.03));
  const scrM = new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }); const scr = mesh(new THREE.PlaneGeometry(SW, SH), scrM, 0, 0.32 + SH / 2, -0.008, false); scr.userData.noInk = true; mon.add(scr);
  const keysT = cTex(512, 170, (g, w, h) => { g.fillStyle = "#2a2c36"; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) { g.fillStyle = "#454858"; rrp(g, 8 + c * 35.5, 8 + r * 34, 31, 29, 4); g.fill(); } g.fillStyle = "#5a5e72"; rrp(g, 120, 140, 240, 24, 4); g.fill(); });
  const kb = new THREE.Group(); kb.position.set(0.18, 0.765, 0.05); kb.rotation.y = Math.PI / 2; DESK.add(kb);
  kb.add(rbox(0.5, 0.025, 0.17, 0.008, std("#1d1d26", 0.4), 0, 0.012, 0)); const keys = mesh(new THREE.PlaneGeometry(0.48, 0.16), new THREE.MeshStandardMaterial({ map: keysT, roughness: 0.6 }), 0, 0.026, 0, false); keys.rotation.x = -Math.PI / 2; kb.add(keys);
  DESK.add(rbox(0.07, 0.03, 0.11, 0.014, std("#1d1d26", 0.4), 0.2, 0.78, 0.42));   // the mouse
  DESK.add(cyl(0.04, 0.035, 0.1, std("#ff5fa2", 0.5), 0.15, 0.815, -0.62)); DESK.add(cyl(0.05, 0.05, 0.02, std("#ffffff", 0.4), 0.15, 0.775, -0.62));   // a mug
  DESK.add(cyl(0.07, 0.055, 0.1, std("#3a9ad8", 0.6), -0.18, 0.815, 0.68)); for (let i = 0; i < 4; i++) { const l = mesh(new THREE.SphereGeometry(0.05, 8, 6), std("#2fae5a", 0.7), -0.18 + Math.cos(i * 1.6) * 0.04, 0.9 + (i % 2) * 0.04, 0.68 + Math.sin(i * 1.6) * 0.04); l.scale.y = 1.5; DESK.add(l); }
  // the gaming chair: red and black, high back
  const chair = new THREE.Group(); chair.position.set(LX + 1.35, 0, -1.6); chair.rotation.y = Math.PI / 2; add(chair);
  const chR = std("#e8322b", 0.5), chK = std("#1d1d26", 0.5);
  chair.add(cyl(0.3, 0.3, 0.03, chK, 0, 0.06, 0, 5)); chair.add(cyl(0.035, 0.035, 0.36, std("#8a8e9a", 0.3, { metalness: 0.5 }), 0, 0.24, 0));
  chair.add(rbox(0.56, 0.1, 0.52, 0.04, chK, 0, 0.45, 0)); chair.add(rbox(0.5, 0.06, 0.46, 0.03, chR, 0, 0.51, 0));
  chair.add(rbox(0.54, 0.86, 0.1, 0.05, chK, 0, 0.95, 0.27)); chair.add(rbox(0.3, 0.72, 0.03, 0.02, chR, 0, 0.96, 0.21));
  for (const s of [-1, 1]) chair.add(rbox(0.06, 0.06, 0.34, 0.02, chK, s * 0.3, 0.66, 0.02));
  // ---- the couch on the right, facing the desk (seat runs along z), the coffee table, the cereal, the foam finger
  const COUCH = new THREE.Group(); COUCH.position.set(2.15, 0, -1.25); COUCH.rotation.y = -Math.PI / 2; add(COUCH);
  const couchM = std("#ff8a3a", 0.95), cushM = std("#ffa25a", 0.95);
  COUCH.add(rbox(2.3, 0.36, 0.92, 0.08, couchM, 0, 0.24, 0)); COUCH.add(rbox(2.3, 0.7, 0.26, 0.1, couchM, 0, 0.68, -0.34));
  for (const s of [-1, 1]) COUCH.add(rbox(0.26, 0.56, 0.92, 0.1, couchM, s * 1.15, 0.4, 0));
  for (const s of [-1, 1]) COUCH.add(rbox(1.0, 0.16, 0.76, 0.06, cushM, s * 0.52, 0.47, 0.05));
  COUCH.add(rbox(0.4, 0.34, 0.12, 0.06, std("#2f8cff", 0.9), -0.85, 0.7, -0.18)).rotation.z = 0.2; COUCH.add(rbox(0.4, 0.34, 0.12, 0.06, std("#2dbd6e", 0.9), 0.85, 0.7, -0.18)).rotation.z = -0.2;
  const table = new THREE.Group(); table.position.set(1.05, 0, -1.25); add(table); const wood = std("#a8693a", 0.55);
  table.add(rbox(0.7, 0.06, 1.2, 0.02, wood, 0, 0.4, 0)); for (const [x, z] of [[-0.3, -0.54], [0.3, -0.54], [-0.3, 0.54], [0.3, 0.54]]) table.add(cyl(0.025, 0.02, 0.38, wood, x, 0.19, z, 8));
  // tonight's dinner: pizza, eaten straight out of the box (so: no plates), and a TV remote
  const pizza = new THREE.Group(); pizza.position.set(0.02, 0.43, -0.12); pizza.rotation.y = 0.5; table.add(pizza);
  { const card = std("#d9b07a", 0.85), inside = std("#efe2c8", 0.9);
    pizza.add(box(0.46, 0.035, 0.46, card, 0, 0.018, 0)); pizza.add(box(0.44, 0.004, 0.44, inside, 0, 0.037, 0));
    const lid = new THREE.Group(); lid.position.set(0, 0.036, -0.23); lid.rotation.x = -1.9; pizza.add(lid); lid.add(box(0.46, 0.012, 0.46, card, 0, 0, 0.23));
    const lidT = cTex(256, 256, (g, w, h) => { g.fillStyle = "#d9b07a"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8322b"; g.beginPath(); g.arc(w / 2, h / 2, 86, 0, TAU); g.fill(); g.font = "900 54px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("PIZZA", w / 2, h / 2 + 4); });
    const lt = mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshStandardMaterial({ map: lidT, roughness: 0.8 }), 0, 0.0065, 0.23, false); lt.rotation.x = Math.PI / 2; lt.rotation.z = Math.PI; lt.rotation.y = 0; lt.userData.crisp = true; lid.add(lt); lt.rotation.set(Math.PI / 2, 0, 0); lt.position.y = -0.0065;
    // what's left: three slices of a pepperoni pizza
    const crust = std("#e0a050", 0.7), cheese = std("#ffd36a", 0.6), pep = std("#c8321e", 0.5);
    for (let i = 0; i < 3; i++) { const a0 = i * TAU / 8, sl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.014, 12, 1, false, a0, TAU / 8 - 0.04), cheese); sl.position.y = 0.046; sl.castShadow = true; pizza.add(sl);
      const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.024, 12, 1, true, a0, TAU / 8 - 0.04), crust); cr.position.y = 0.048; pizza.add(cr);
      for (let k = 0; k < 2; k++) { const r = 0.07 + k * 0.06, a = a0 + TAU / 16 + (k ? 0.1 : -0.08); pizza.add(cyl(0.022, 0.022, 0.006, pep, Math.sin(a) * r, 0.055, Math.cos(a) * r, 10)); } } }
  const cbox = pizza, bowl = pizza;
  table.add(rbox(0.05, 0.02, 0.17, 0.01, std("#2a2a34", 0.4), 0.2, 0.44, 0.35));
  // ---- the rug, the banner and the bunting on the back wall, a lamp, a plant, a bookshelf, a window on the right wall
  const rug = add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.4), std("#ffffff", 1, { map: rugTex() }))); rug.rotation.x = -Math.PI / 2; rug.position.set(0.0, 0.004, -1.2); rug.receiveShadow = true;
  const banner = mesh(new THREE.PlaneGeometry(2.6, 0.81), std("#ffffff", 0.95, { map: bannerTex(), side: THREE.DoubleSide }), -1.15, 2.35, BZ + 0.04, false); banner.userData.crisp = true; add(banner);
  for (const s of [-1, 1]) add(cyl(0.02, 0.02, 0.04, std("#888", 0.4), -1.15 + s * 1.28, 2.75, BZ + 0.05));
  const flagCols = ["#e8322b", "#ffd23f", "#2f8cff", "#2dbd6e", "#ff5fa2", "#ff8a1f"];
  { let i = 0; for (let x = LX + 0.1; x <= KX0 - 0.1; x += 0.22, i++) { const sag = Math.sin(((x - LX) / (KX0 - LX)) * Math.PI * 2) * 0.12; const f = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 3), std(flagCols[i % 6], 0.7)); f.rotation.z = Math.PI; f.position.set(x, 2.95 - Math.abs(sag) - 0.09, BZ + 0.06); f.rotation.y = 0.5; add(f); } }
  { let i = 0; for (let z = BZ + 0.2; z <= 1.0; z += 0.22, i++) { const sag = Math.abs(Math.sin(((z - BZ) / 2.2) * Math.PI)) * 0.12; const f = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 3), std(flagCols[i % 6], 0.7)); f.rotation.z = Math.PI; f.position.set(LX + 0.06, 2.95 - sag - 0.09, z); f.rotation.y = 0.5; add(f); } }
  const lamp = new THREE.Group(); lamp.position.set(3.05, 0, -2.6); add(lamp);
  lamp.add(cyl(0.18, 0.2, 0.04, std("#2a2a3a"), 0, 0.02, 0)); lamp.add(cyl(0.02, 0.02, 1.5, std("#2a2a3a"), 0, 0.77, 0)); lamp.add(mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.32, 20, 1, true), std("#fff0c8", 0.9, { side: THREE.DoubleSide, emissive: "#ffc070", emissiveIntensity: 0.6 }), 0, 1.6, 0));
  const shelf = new THREE.Group(); shelf.position.set(-0.3, 0, BZ + 0.2); add(shelf); const shM = std("#ffffff", 0.5);
  shelf.add(box(1.1, 1.3, 0.04, shM, 0, 0.65, -0.17)); for (let i = 0; i < 4; i++) shelf.add(box(1.1, 0.03, 0.34, shM, 0, 0.02 + i * 0.42, 0)); for (const s of [-1, 1]) shelf.add(box(0.03, 1.3, 0.34, shM, s * 0.55, 0.65, 0));
  { const r = rngF(5); for (let row = 0; row < 3; row++) { let x = -0.5; while (x < 0.45) { const w = 0.04 + r() * 0.04, h = 0.24 + r() * 0.1; shelf.add(box(w, h, 0.22, std(["#e8322b", "#2f8cff", "#ffd23f", "#2dbd6e", "#8a5cf6", "#ff8a1f"][Math.floor(r() * 6)], 0.7), x + w / 2, 0.04 + row * 0.42 + h / 2, 0)); x += w + 0.008; if (r() < 0.12) x += 0.1; } } }
  shelf.add(mesh(new THREE.TorusGeometry(0.07, 0.02, 8, 16), std("#ffd23f", 0.3, { metalness: 0.5 }), 0.3, 1.38, 0)); shelf.add(cyl(0.03, 0.05, 0.12, std("#ffd23f", 0.3, { metalness: 0.5 }), 0.3, 1.32, 0));   // a little trophy
  const plant = new THREE.Group(); plant.position.set(-2.95, 0, BZ + 0.45); add(plant); plant.add(cyl(0.18, 0.14, 0.36, std("#e8723a", 0.6), 0, 0.18, 0));
  for (let i = 0; i < 9; i++) { const l = mesh(new THREE.SphereGeometry(0.16, 10, 8), std(i % 2 ? "#3a9a4a" : "#2f8a3a", 0.7), Math.cos(i * 1.7) * 0.15, 0.5 + (i % 3) * 0.18, Math.sin(i * 1.7) * 0.15); l.scale.set(0.7, 1.4, 0.7); plant.add(l); }
  { const w = mesh(new THREE.PlaneGeometry(1.2, 1.1), winM, RX - 0.01, 1.7, -0.6, false); w.rotation.y = -Math.PI / 2; add(w); const frM = std("#ffffff", 0.45);
    for (const [ww, hh, z, y] of [[0.06, 1.2, -1.2, 1.7], [0.06, 1.2, 0.0, 1.7], [1.26, 0.06, -0.6, 2.25], [1.26, 0.06, -0.6, 1.15], [1.2, 0.04, -0.6, 1.7]]) { const b = box(0.05, hh, ww, frM, RX - 0.03, y, z); add(b); }
    for (const s of [-1, 1]) { const c = new THREE.Group(); c.position.set(RX - 0.1, 1.65, -0.6 + s * 0.78); add(c); for (let i = 0; i < 3; i++) c.add(cyl(0.06, 0.08, 2.1, std("#2f8cff", 0.95), 0, 0, (i - 1) * 0.09)); } }
  // ---- the foam finger (for whoever holds it; the shot places it at a hand)
  const finger = new THREE.Group(); add(finger); finger.visible = false;
  { const fm = std("#ffd23f", 0.85), s = new THREE.Shape(); s.moveTo(-0.11, -0.2); s.lineTo(0.11, -0.2); s.lineTo(0.12, 0.06); s.quadraticCurveTo(0.12, 0.12, 0.05, 0.12); s.lineTo(0.04, 0.34); s.quadraticCurveTo(0.0, 0.39, -0.04, 0.34); s.lineTo(-0.05, 0.12); s.quadraticCurveTo(-0.12, 0.12, -0.12, 0.05); s.closePath();
    const fg = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); fg.translate(0, 0, -0.03); finger.add(mesh(fg, fm));
    const ft = cTex(128, 128, (g) => { g.font = "400 96px 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#e8322b"; g.lineWidth = 8; g.strokeStyle = "#1d1b2a"; g.strokeText("#1", 64, 70); g.fillText("#1", 64, 70); });
    const lab = mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: ft, transparent: true, alphaTest: 0.3 }), 0, -0.07, 0.05, false); lab.userData.noInk = true; finger.add(lab); }
  // ---- particles (confetti, bubbles, sparkles) and the light: a warm evening room, a cool glow from the monitor
  const parts = particles(scene, 1200, 0.06, false);
  add(new THREE.HemisphereLight("#fff4e4", "#6a4a3a", 1.2));
  const key = new THREE.DirectionalLight("#fff2dc", 1.65); key.position.set(3.0, 4.8, 4.2); key.target.position.set(-0.2, 0.6, -1.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: 0.5, far: 20 }); add(key); add(key.target);
  add(new THREE.AmbientLight("#ffe8d8", 0.35));
  const lampL = new THREE.PointLight("#ffc888", 3.0, 6, 1.4); lampL.position.set(3.0, 1.7, -2.4); add(lampL);
  const scrL = new THREE.PointLight("#9cd0ff", 1.6, 2.6, 1.6); scrL.position.set(LX + 0.9, 1.2, -1.6); add(scrL);
  const kitL = new THREE.PointLight("#fff2d0", 2.2, 4.5, 1.4); kitL.position.set(2.2, 2.4, KZ + 1.2); add(kitL);
  const sunDir = key.position.clone().sub(key.target.position).normalize();
  const set = { scene, camera, exposure: 1.02, bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  // where things are, in world space
  const at = (obj, local) => { obj.updateWorldMatrix(true, false); return local.clone().applyMatrix4(obj.matrixWorld); };
  return {
    ...set, set, DESK, mon, scr, scrM, chair, COUCH, table, cbox, bowl, sink, spoon, heldSpoon, tap, finger, parts, banner, BZ, KZ, LX, RX, SINK, SW, SH,
    // points: the screen centre and its normal, the chair seat, the couch seats (0 = nearest the desk), the sink front
    scrCentre: () => at(scr, V(0, 0, 0)), scrNormal: () => { scr.updateWorldMatrix(true, false); return V(0, 0, 1).transformDirection(scr.matrixWorld); },
    scrPt: (u, v) => at(scr, V((u - 0.5) * SW, (0.5 - v) * SH, 0)),
    seat: () => chair.position.clone().add(V(0.08, 0, 0)),
    couchSeat: (i) => at(COUCH, V(-0.55 + i * 1.05, 0, 0.12)),
    update(t, { screen = null } = {}) {
      if (screen && scrM.map !== screen) { scrM.map = screen; scrM.needsUpdate = true; }
      scrL.intensity = 1.5 + 0.25 * Math.sin(t * 7) * Math.sin(t * 3.1);
    },
  };
}

// ====================================================================== the Cereal Aisle
// The track (metres): s = 0 at the CHECKOUT line, running along -z: a straight to s = 36, a right-hand bend (radius 16 m,
// 80 degrees), then a straight. at(s, lat) gives the point lat metres right of the middle of the aisle, and its heading.
export const AISLE = { half: 2.5, lane: 1.45, bend0: 36, R: 16, ang: 80 * Math.PI / 180 };
export function trackAt(s, lat = 0, y = 0) {
  const { bend0, R, ang } = AISLE, L = R * ang;
  let x, z, h;   // h: heading angle (0 = toward -z); forward = (sin h, 0, -cos h), right = (cos h, 0, sin h)
  if (s <= bend0) { x = 0; z = -s; h = 0; }
  else if (s <= bend0 + L) { const a = (s - bend0) / R; x = R - R * Math.cos(a); z = -bend0 - R * Math.sin(a); h = a; }
  else { const d = s - bend0 - L; x = R - R * Math.cos(ang) + Math.sin(ang) * d; z = -bend0 - R * Math.sin(ang) - Math.cos(ang) * d; h = ang; }
  const f = V(Math.sin(h), 0, -Math.cos(h)), r = V(Math.cos(h), 0, Math.sin(h));
  return { p: V(x + r.x * lat, y, z + r.z * lat), h, f, r };
}
function checkTex() { const t = cTex(256, 256, (g) => { g.fillStyle = "#ece6d8"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#ddd5c3"; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = "#c9bfa9"; g.lineWidth = 3; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke(); g.fillStyle = "rgba(255,255,255,.18)"; g.fillRect(10, 10, 60, 8); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function aisleSignTex() { return cTex(1024, 200, (g, w, h) => { g.fillStyle = "#2f8cff"; rrp(g, 0, 0, w, h, 26); g.fill(); g.fillStyle = "#ffffff"; rrp(g, 12, 12, w - 24, h - 24, 18); g.fill(); g.fillStyle = "#2f8cff"; rrp(g, 22, 22, w - 44, h - 44, 14); g.fill();
  g.font = "400 88px Bungee, 'Luckiest Guy', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("AISLE 5 · CEREAL & SNACKS", w / 2, h / 2 + 6); }); }
function saleTex() { return cTex(512, 160, (g, w, h) => { g.fillStyle = "#e8322b"; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h - 30); g.lineTo(w / 2, h); g.lineTo(0, h - 30); g.closePath(); g.fill(); g.font = "900 100px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffd23f"; g.fillText("SALE!", w / 2, 68); }); }
function finishTex() { return cTex(1024, 240, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 40) for (let y = 0; y < h; y += 40) if (((x + y) / 40) % 2 < 1) { g.fillStyle = "#111111"; g.fillRect(x, y, 40, 40); }
  g.fillStyle = "#e8322b"; rrp(g, 250, 40, 524, 160, 22); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 8; rrp(g, 250, 40, 524, 160, 22); g.stroke(); g.font = "900 96px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("CHECKOUT", w / 2, 124); }); }
function canTex(col) { return cTex(128, 128, (g) => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, col); gr.addColorStop(0.4, "#ffffff"); gr.addColorStop(0.55, col); gr.addColorStop(1, col); g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = "#ffffff"; g.fillRect(0, 44, 128, 34); g.fillStyle = col; g.fillRect(20, 56, 88, 8); }); }
function fizzTex() { return cTex(256, 256, (g) => { g.fillStyle = "#e8322b"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#b81e18"; g.fillRect(0, 0, 40, 256); g.save(); g.translate(150, 128); g.rotate(-Math.PI / 2); g.font = "900 70px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("FIZZ", 0, 0); g.restore();
  g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(200, 150); g.lineTo(225, 150); g.lineTo(212, 190); g.fill(); }); }
function giftTex() { return cTex(256, 256, (g) => { g.fillStyle = "#b06cff"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#ffd23f"; g.fillRect(108, 0, 40, 256); g.font = "900 150px Nunito, 'Arial Black', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 14; g.strokeStyle = "#1a1522"; g.strokeText("?", 128, 136); g.fillStyle = "#ffffff"; g.fillText("?", 128, 136); }); }
function cautionTex() { return cTex(256, 320, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a1522"; g.font = "900 46px Arial, sans-serif"; g.textAlign = "center"; g.fillText("CAUTION", w / 2, 190); g.font = "900 30px Arial, sans-serif"; g.fillText("WET FLOOR", w / 2, 232); g.beginPath(); g.arc(w / 2, 110, 26, 0, TAU); g.fill(); g.fillStyle = "#ffd23f"; g.fillRect(w / 2 - 6, 92, 12, 22); g.beginPath(); g.arc(w / 2, 125, 5, 0, TAU); g.fill(); }); }
function boxTex() { return cTex(128, 128, (g) => { g.fillStyle = "#c8955c"; g.fillRect(0, 0, 128, 128); g.fillStyle = "rgba(220,200,150,.95)"; g.fillRect(54, 0, 20, 128); g.strokeStyle = "#7a5226"; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124); }); }

export function makeCart({ handle = "#e8322b", body = "#c9ced6", ghost = false } = {}) {
  // a shopping cart, nose toward local -z; the rider stands on the back rail (local +z end). Wire = thin bars.
  const g = new THREE.Group(), wire = ghost ? new THREE.MeshBasicMaterial({ color: "#9fe6ff", transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }) : std(body, 0.3, { metalness: 0.55 });
  const red = ghost ? new THREE.MeshBasicMaterial({ color: "#bff4ff", transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false }) : std(handle, 0.4);
  const blk = ghost ? wire : std("#1b1b1f", 0.5);
  const L = 0.95, Wd = 0.62, H0 = 0.32, H1 = 0.78, bar = 0.012;
  const add = (m) => { if (ghost) { m.castShadow = false; m.userData.noInk = true; } g.add(m); return m; };
  // the basket: a frame and bars on the sides, front and floor (it tapers a little toward the nose)
  const corner = (z, top) => V(0, top ? H1 : H0, z);
  for (let i = 0; i <= 8; i++) { const z = -L / 2 + i * L / 8, k = i / 8, w = Wd * (0.86 + 0.14 * k); for (const s of [-1, 1]) add(box(bar, H1 - H0, bar, wire, s * w / 2, (H0 + H1) / 2, z)); }
  for (let j = 0; j <= 4; j++) { const y = H0 + j * (H1 - H0) / 4; for (const s of [-1, 1]) { const b = add(box(bar, bar, L, wire, s * Wd * 0.93 / 2, y, 0)); b.rotation.y = s * 0.07; } }
  for (let i = 0; i <= 6; i++) add(box(bar, H1 - H0, bar, wire, -Wd * 0.43 + i * Wd * 0.86 / 6, (H0 + H1) / 2, -L / 2));
  for (let j = 0; j <= 4; j++) add(box(Wd * 0.86, bar, bar, wire, 0, H0 + j * (H1 - H0) / 4, -L / 2));
  for (let i = 0; i <= 6; i++) add(box(Wd * 0.9, bar, bar, wire, 0, H0, -L / 2 + i * L / 6));
  add(box(Wd * 0.98, 0.02, 0.02, wire, 0, H1, L / 2)); add(box(Wd * 0.98, 0.02, 0.02, wire, 0, H0, L / 2));
  // chassis, the bottom tray, casters
  for (const s of [-1, 1]) { const r = add(box(0.03, 0.03, L * 1.04, wire, s * Wd * 0.4, 0.1, 0)); for (const z of [-L / 2 + 0.04, L / 2 - 0.04]) add(box(0.025, 0.24, 0.025, wire, s * Wd * 0.4, 0.21, z)); }
  add(box(Wd * 0.8, 0.012, L * 0.8, wire, 0, 0.12, 0));
  const wheels = []; for (const s of [-1, 1]) for (const z of [-L / 2 + 0.05, L / 2 - 0.05]) { const w = add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16), blk, s * Wd * 0.4, 0.06, z)); w.rotation.z = Math.PI / 2; wheels.push(w); }
  // the handle (the game draws it in the cart's trim colour) and the back rail the rider stands on
  const hd = add(mesh(new THREE.CylinderGeometry(0.025, 0.025, Wd * 1.02, 12), red, 0, H1 - 0.02, L / 2 + 0.1)); hd.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) add(box(0.02, 0.14, 0.12, wire, s * Wd * 0.47, H1 - 0.04, L / 2 + 0.05)).rotation.x = -0.6;
  add(box(Wd * 0.7, 0.03, 0.12, wire, 0, 0.16, L / 2 + 0.1));   // the rail
  const flame = new THREE.Group(); flame.position.set(0, 0.2, L / 2 + 0.05); g.add(flame); flame.visible = false;
  for (const sx of [-0.24, 0.24]) for (const [r, l, c] of [[0.075, 0.42, "#ff7a1a"], [0.045, 0.26, "#ffe680"]]) { const f = new THREE.Mesh(new THREE.ConeGeometry(r, l, 12), glow(c)); f.rotation.x = Math.PI / 2; f.position.set(sx, 0, l / 2); f.userData.noInk = true; flame.add(f); }
  g.userData = { wheels, flame, rail: V(0, 0.18, L / 2 + 0.12), handleY: H1 - 0.02, L };
  return g;
}

export function createAisle() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#2a2730"); scene.fog = new THREE.Fog("#3a3440", 18, 60);
  const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.05, 200);
  const add = (m) => (scene.add(m), m);
  const { half } = AISLE;
  // the floor: one long checkered strip that follows the track (a ribbon), plus a big plain floor under everything
  { const N = 260, s0 = -14, s1 = 110, pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N; for (const sd of [-1, 1]) { const q = trackAt(s, sd * (half + 0.8)); pos.push(q.p.x, 0, q.p.z); uv.push((sd + 1) / 2 * (half + 0.8) * 2 / 1.2, s / 1.2); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    if (geo.attributes.normal.getY(0) < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } geo.computeVertexNormals(); }
    const fl = new THREE.Mesh(geo, std("#ffffff", 0.35, { map: checkTex() })); fl.receiveShadow = true; fl.position.y = 0.002; add(fl); fl.userData.noInk = true; }
  { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(300, 300), std("#d8cfbd", 0.6))); m.rotation.x = -Math.PI / 2; m.position.set(30, -0.001, -40); m.receiveShadow = true; m.userData.noInk = true; }
  // the shelves: units every 1.25 m along both sides: white uprights, a grey back, five shelf boards, cereal boxes on each
  const shelfM = std("#eceef2", 0.5), lipM = std("#b9bcc6", 0.45), backM = std("#8d8f98", 0.7);
  const faces = CEREAL.map(([c, n]) => cerealFace(c, n));
  const boxGeo = new THREE.BoxGeometry(1, 1, 1), boxMats = CEREAL.map(([c], i) => { const side = std(new THREE.Color(c).multiplyScalar(0.82), 0.6); const fm = new THREE.MeshStandardMaterial({ map: faces[i], roughness: 0.55 }); return [side, side, side, side, fm, fm]; });
  const r = rngF(17), counts = CEREAL.map(() => []);
  const unitGeo = { up: new THREE.BoxGeometry(0.05, 2.7, 0.62), back: new THREE.BoxGeometry(1.25, 2.7, 0.04), board: new THREE.BoxGeometry(1.25, 0.04, 0.6), lip: new THREE.BoxGeometry(1.25, 0.08, 0.03) };
  const shelfParts = { up: [], back: [], board: [], lip: [] };
  const UNIT = 1.25;
  for (let s = -14; s < 110; s += UNIT) for (const sd of [-1, 1]) {
    const q = trackAt(s + UNIT / 2, sd * (half + 0.35)), rot = -q.h + (sd < 0 ? 0 : Math.PI);   // the shelf's open face looks at the aisle
    const M = new THREE.Matrix4().compose(q.p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rot + Math.PI / 2, 0)), V(1, 1, 1));
    const put = (k, x, y, z) => shelfParts[k].push(new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().makeTranslation(x, y, z)));
    put("back", 0, 1.35, -0.3); put("up", -UNIT / 2, 1.35, 0); for (let i = 0; i < 5; i++) { put("board", 0, 0.12 + i * 0.56, 0); put("lip", 0, 0.12 + i * 0.56, 0.3); }
    for (let i = 0; i < 5; i++) { let x = -UNIT / 2 + 0.05; const y0 = 0.14 + i * 0.56; while (x < UNIT / 2 - 0.12) { const k = Math.floor(r() * CEREAL.length), w = 0.18 + r() * 0.05, h = 0.3 + r() * 0.12;
        counts[k].push(new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().compose(V(x + w / 2, y0 + h / 2, 0.05), new THREE.Quaternion(), V(w, h, 0.07)))); x += w + 0.015; } }
  }
  for (const k of Object.keys(shelfParts)) { const list = shelfParts[k], im = new THREE.InstancedMesh(unitGeo[k], k === "back" ? backM : k === "lip" ? lipM : shelfM, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; add(im); }
  counts.forEach((list, k) => { const im = new THREE.InstancedMesh(boxGeo, boxMats[k], list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; add(im); });
  // the ceiling: dark, with long light panels down the aisle
  { const N = 120, s0 = -14, s1 = 110, pos = [], idx = []; for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N; for (const sd of [-1, 1]) { const q = trackAt(s, sd * (half + 1)); pos.push(q.p.x, 3.4, q.p.z); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); const c = new THREE.Mesh(geo, std("#3a3e49", 0.8, { side: THREE.DoubleSide })); c.userData.noInk = true; add(c); }
  const panelM = glow("#fffbe8"); for (let s = -10; s < 108; s += 4) { const q = trackAt(s, 0, 3.36), p = mesh(new THREE.BoxGeometry(0.5, 0.04, 2.4), panelM, q.p.x, q.p.y, q.p.z, false); p.rotation.y = -q.h; p.userData.noInk = true; add(p); }
  // hanging signs: the aisle sign, SALE!, and the CHECKOUT finish banner at s = 0
  const hang = (s, w, h, tex, y) => { const q = trackAt(s, 0, y), g = new THREE.Group(); g.position.copy(q.p); g.rotation.y = -q.h; add(g);
    for (const ry of [0, Math.PI]) { const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 0, 0, ry ? -0.004 : 0.004, false); m.rotation.y = ry; m.userData.crisp = true; g.add(m); }
    for (const s2 of [-1, 1]) g.add(cyl(0.008, 0.008, 3.4 - y - h / 2, std("#555", 0.4), s2 * w * 0.4, h / 2 + (3.4 - y - h / 2) / 2, 0, 6)); return g; };
  const aisleSign = hang(10, 3.6, 0.7, aisleSignTex(), 2.55), sale = hang(30, 1.6, 0.5, saleTex(), 2.6), sign2 = hang(70, 3.6, 0.7, aisleSignTex(), 2.55);
  const finish = hang(0, 4.4, 1.03, finishTex(), 2.78);
  // the finish line on the floor
  { const q = trackAt(0, 0, 0.004), m = mesh(new THREE.PlaneGeometry(half * 2, 0.5), std("#ffffff", 0.5, { map: cTex(256, 32, (g) => { for (let x = 0; x < 256; x += 16) for (let y = 0; y < 32; y += 16) { g.fillStyle = ((x + y) / 16) % 2 < 1 ? "#111" : "#fff"; g.fillRect(x, y, 16, 16); } }) }), q.p.x, q.p.y, q.p.z, false); m.rotation.x = -Math.PI / 2; m.userData.noInk = true; add(m); }
  // ---- the things in the aisle (each a group, placed by the film per shot: place(obj, s, lat))
  const place = (o, s, lat = 0, y = 0) => { const q = trackAt(s, lat, y); o.position.copy(q.p); o.rotation.y = -q.h; o.visible = true; return o; };
  const cansStack = () => { const g = new THREE.Group(), cols = ["#e8322b", "#ffd23f", "#2dbd6e"], cm = cols.map((c) => new THREE.MeshStandardMaterial({ map: canTex(c), roughness: 0.35, metalness: 0.2 })), top = std("#d7d9de", 0.3, { metalness: 0.6 });
    const can = (x, y, z, k) => { const m = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.22, 16), [cm[k], top, top], x, y + 0.11, z); g.add(m); };
    for (let row = 0; row < 4; row++) for (let i = 0; i <= 3 - row; i++) for (let j = 0; j <= 1; j++) can(-0.27 + row * 0.09 + i * 0.18, row * 0.22, -0.09 + j * 0.18, (i + row + j) % 3);
    add(g); return g; };
  const fizz = () => { const g = new THREE.Group(), m = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 18), [new THREE.MeshStandardMaterial({ map: fizzTex(), roughness: 0.3, metalness: 0.2, emissive: "#ff3a2a", emissiveIntensity: 0.15 }), std("#d7d9de", 0.3, { metalness: 0.6 }), std("#d7d9de", 0.3, { metalness: 0.6 })], 0, 0.55, 0);
    g.add(m); const halo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffe65a", transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false })); halo.position.y = 0.55; halo.userData.noInk = true; g.add(halo); g.userData.can = m; add(g); return g; };
  const gift = () => { const g = new THREE.Group(), t = giftTex(), m = mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 }), 0, 0.6, 0); g.add(m); g.userData.box = m; add(g); return g; };
  const basket = () => { const g = new THREE.Group(), red = std("#d12c2c", 0.5); g.add(mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.3, 4, 1, true), std("#d12c2c", 0.5, { side: THREE.DoubleSide }), 0, 0.15, 0)).rotation.y = Math.PI / 4; g.add(box(0.33, 0.02, 0.33, std("#9d1a1a", 0.5), 0, 0.01, 0));
    const hnd = mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 20, Math.PI), std("#1a1522", 0.5), 0, 0.3, 0); g.add(hnd); g.add(box(0.12, 0.1, 0.1, std("#ffd23f", 0.6), -0.07, 0.25, 0)); g.add(box(0.1, 0.12, 0.08, std("#2dbd6e", 0.6), 0.08, 0.26, 0.03)); add(g); return g; };
  const caution = () => { const g = new THREE.Group(), t = cautionTex(), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide });
    for (const s of [-1, 1]) { const p = mesh(new THREE.PlaneGeometry(0.42, 0.62), m, 0, 0.3, s * 0.1); p.rotation.x = s * 0.33; p.rotation.y = s < 0 ? Math.PI : 0; g.add(p); } add(g); return g; };
  const boxes = () => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: boxTex(), roughness: 0.7 }); for (const [x, y, z, w, h, d, ry] of [[-0.25, 0.2, 0, 0.5, 0.4, 0.45, 0.1], [0.27, 0.17, 0.05, 0.44, 0.34, 0.4, -0.15], [0.0, 0.56, 0.0, 0.5, 0.34, 0.42, 0.25]]) { const b = mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z); b.rotation.y = ry; g.add(b); } add(g); return g; };
  const spill = () => { const m = mesh(new THREE.CircleGeometry(0.8, 28), new THREE.MeshStandardMaterial({ color: "#6ebeff", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.8 }), 0, 0.006, 0, false); m.rotation.x = -Math.PI / 2; m.scale.set(1.2, 0.6, 1); const g = new THREE.Group(); g.add(m); add(g); return g; };
  const coin = () => { const g = new THREE.Group(), m = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 20), [std("#f2c230", 0.3, { metalness: 0.6, emissive: "#a8760a", emissiveIntensity: 0.3 }), std("#ffe27a", 0.3, { metalness: 0.5 }), std("#ffe27a", 0.3, { metalness: 0.5 })], 0, 0.45, 0); m.rotation.x = Math.PI / 2; g.add(m); g.userData.c = m; add(g); return g; };
  const ITEMS = { cans: cansStack(), cans2: cansStack(), fizz: fizz(), fizz2: fizz(), gift: gift(), basket: basket(), caution: caution(), boxes: boxes(), spill: spill(), coins: Array.from({ length: 6 }, coin) };
  Object.values(ITEMS).flat().forEach((o) => (o.visible = false));
  const sparks = particles(scene, 3000, 0.13, true), debris = particles(scene, 600, 0.12, false);
  // light: bright and even (store lights), a key from high front for soft shadows, a warm fill
  add(new THREE.HemisphereLight("#fffaf0", "#8a8070", 1.35));
  const key = new THREE.DirectionalLight("#fff8ec", 1.6); key.position.set(6, 22, 10); key.target.position.set(0, 0, -10); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 40, bottom: -40, near: 1, far: 80 }); add(key); add(key.target);
  add(new THREE.AmbientLight("#ffffff", 0.32));
  const sunDir = key.position.clone().sub(key.target.position).normalize();
  // the key light and its shadow box follow the action
  const focus = (p) => { key.position.copy(p).add(V(6, 22, 10)); key.target.position.copy(p); key.target.updateMatrixWorld(); };
  const set = { scene, camera, exposure: 1.0, bloom: { strength: 0.5, radius: 0.45, threshold: 0.84 }, post: {}, sunDir };
  return { ...set, set, ITEMS, place, sparks, debris, finish, aisleSign, sale, sign2, focus, signs(on) { aisleSign.visible = sale.visible = sign2.visible = on; },
    hideItems() { Object.values(ITEMS).flat().forEach((o) => (o.visible = false)); },
    update(t) { for (const k of ["fizz", "fizz2"]) { const f = ITEMS[k]; f.userData.can.rotation.y = t * 2.5; f.userData.can.position.y = 0.55 + 0.06 * Math.sin(t * 5); }
      ITEMS.gift.userData.box.rotation.y = t * 1.5; ITEMS.gift.userData.box.position.y = 0.6 + 0.06 * Math.sin(t * 5); ITEMS.coins.forEach((c, i) => (c.userData.c.rotation.z = t * 4 + i)); },
  };
}
