// TINYVALE: the low-poly farm kingdom of TINY CROWN (Tiny Kingdom, public/games/tiny-kingdom.html), in an original
// early-2000s console look: faceted props, small Nearest textures, a warm coloured haze. It starts the way the game's
// fresh farm starts (freshState, line 727-739): one little cottage (the "hut"), six empty fields in two rows of three, an
// Order Board, a barn and two flower beds, all inside a small wooden fence. Things the story unlocks pop in with the game's
// bouncy pop: the Feed Mill and the Chicken Coop (level 2, lines 338 and 372), the Bakery (level 3, line 380), more land
// past the For Sale sign (expand, line 1074) and the Whisper Forest when its clouds clear (line 290; Otto's line 632:
// "The clouds cleared up this morning"). Also: a tree-stump throne, rain (line 821: rain makes crops grow faster), the
// Blossom Fair's Balloon Arch (the spring festival's prize, lines 597 and 673) and festival bunting.
// No in-world text at all (signs carry pictures), so nothing can be cropped at the frame edge.
import * as THREE from "three";
import { V, rng } from "./kit.js";
import { pixTex, lam, cbox, prism, cone, blob, mesh } from "../films/tiny-crown/lp.js";

const TAU = Math.PI * 2;
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);   // sits on y
// the game's bouncy pop-in
export const popK = (a) => { if (a == null || a < 0) return 0; const k = a / 0.5; if (k >= 1) return 1; return 1 - Math.cos(k * 9) * Math.exp(-k * 5) * (1 - k); };

function skyTex() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2f86f0"); gr.addColorStop(0.55, "#6cc0ff"); gr.addColorStop(1, "#c8ecff"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = "#c8ecff"; g.fillRect(0, 256, 1024, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ------------------------------------------------------------------ the farm's fixed layout
export const HUT = V(-4.6, 0, -6.6), THRONE = V(-1.0, 0, -3.3), BOARD = V(2.2, 0, -6.4), BARN = V(8.6, 0, -7.2);
export const MILL = V(-9.3, 0, -3.3), COOP = V(-6.4, 0, 3.6), RUN = V(-3.9, 0, 3.9), BAKERY = V(8.9, 0, 1.4), SALE = V(13.4, 0, -1.4), ARCH = V(-1.0, 0, -3.0);
export const FIELD = [0, 1, 2, 3, 4, 5].map((i) => V(1.9 + (i % 3) * 1.75, 0, -1.9 + Math.floor(i / 3) * 1.75));

export function createTinyVale() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8ecff, 0x7ab04a, 0.85), amb = new THREE.AmbientLight(0xfff4ec, 0.55); scene.add(hemi, amb);
  const FOG = new THREE.Color(0xbfe4ff); scene.fog = new THREE.Fog(FOG.clone(), 45, 210); const sky = skyTex(); scene.background = sky;
  const sunDir = V(0.42, 0.8, 0.45).normalize();
  const world = new THREE.Group(); scene.add(world);
  const r = rng(73);

  // ---- materials (small Nearest textures)
  const grassT = pixTex(32, 32, (g, w, h) => { g.fillStyle = "#6acc4e"; g.fillRect(0, 0, w, h); let q = 5; const rr = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 80; i++) { g.fillStyle = ["#5fc045", "#78d85c", "#58b640", "#86e06a"][i % 4]; g.fillRect(Math.floor(rr() * w), Math.floor(rr() * h), 2, 2); } }, [140, 140]);
  const soilT = pixTex(32, 32, (g, w, h) => { g.fillStyle = "#8a5634"; g.fillRect(0, 0, w, h); g.fillStyle = "#6e4026"; for (let y = 2; y < h; y += 6) g.fillRect(0, y, w, 2); g.fillStyle = "#a06a42"; for (let y = 5; y < h; y += 6) g.fillRect(0, y, w, 1); });
  const pathT = pixTex(32, 32, (g, w, h) => { g.fillStyle = "#e8cf98"; g.fillRect(0, 0, w, h); let q = 3; const rr = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 40; i++) { g.fillStyle = ["#d8bc84", "#f2dcac", "#cfb27a"][i % 3]; g.fillRect(Math.floor(rr() * w), Math.floor(rr() * h), 3, 2); } }, [1, 6]);
  const woodT = (a, b) => pixTex(32, 16, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let y = 3; y < h; y += 5) g.fillRect(0, y, w, 1); g.fillRect(9, 0, 1, 3); g.fillRect(22, 8, 1, 5); });
  const wood = lam("#ffffff", { map: woodT("#c88a4e", "#9a6232") }), wood2 = lam("#ffffff", { map: woodT("#a8703a", "#7a4a22") }), post = lam("#8a5a30");
  const leafA = lam("#45b84a"), leafB = lam("#62cc52"), trunk = lam("#8a5a32"), pineA = lam("#2f9e4a"), pineB = lam("#3cb354");

  // ---- the ground: flat in the middle, gently faceted hills further out
  { const geo = new THREE.PlaneGeometry(600, 600, 90, 90); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position; let q = 9; const rr = () => ((q = (q * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), d = Math.max(Math.hypot(x * 0.8, z) - 26, 0); pa.setY(i, d > 0 ? Math.min(d * 0.1, 4) * (0.4 + rr()) - 0.02 : -0.02); }
    const gg = geo.toNonIndexed(); gg.computeVertexNormals(); const gr = mesh(gg, lam("#ffffff", { map: grassT }), 0, 0, 0); gr.castShadow = false; gr.userData.noInk = true; world.add(gr); }
  // a sandy path from the hut door down past the throne to the front
  { const p = mesh(new THREE.PlaneGeometry(1.5, 12), lam("#ffffff", { map: pathT }), -2.3, 0.015, -0.6); p.rotation.x = -Math.PI / 2; p.rotation.z = 0.32; p.castShadow = false; world.add(p);
    const p2 = mesh(new THREE.PlaneGeometry(1.4, 9), lam("#ffffff", { map: pathT }), 0.4, 0.012, 2.4); p2.rotation.x = -Math.PI / 2; p2.rotation.z = Math.PI / 2; p2.castShadow = false; world.add(p2); }

  // ---- the hut ("Your Cottage"): plaster walls with timber, a thatched roof, a round window, a red door, a chimney
  const hut = new THREE.Group(); hut.position.copy(HUT); world.add(hut);
  { const wallT = pixTex(32, 32, (q, w, h) => { q.fillStyle = "#fff0cc"; q.fillRect(0, 0, w, h); q.fillStyle = "#f0dcac"; for (let i = 0; i < 14; i++) q.fillRect((i * 13) % w, (i * 7) % h, 3, 2); }, [2, 1]);
    const thatch = pixTex(32, 32, (q, w, h) => { q.fillStyle = "#e8b44a"; q.fillRect(0, 0, w, h); q.fillStyle = "#c8902e"; for (let x = 0; x < w; x += 3) q.fillRect(x, 0, 1, h); q.fillStyle = "#f6cc66"; for (let y = 4; y < h; y += 8) q.fillRect(0, y, w, 2); }, [3, 2]);
    const wall = lam("#ffffff", { map: wallT }), roof = lam("#ffffff", { map: thatch }), timber = lam("#7a4a26");
    hut.add(cbox(4.0, 2.5, 3.2, wall, 0, 1.25, 0, 0.06));
    for (const x of [-1.95, 1.95]) hut.add(bx(0.18, 2.5, 3.3, timber, x, 0, 0));
    hut.add(bx(4.1, 0.18, 3.3, timber, 0, 2.38, 0));
    { const rg = new THREE.CylinderGeometry(2.45, 2.45, 4.8, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const rm = mesh(rg, roof, 0, 2.5 + 1.2, 0); rm.scale.set(1, 1, 0.92); hut.add(rm); }
    hut.add(bx(0.7, 1.6, 0.7, lam("#b86a4a"), 1.2, 3.4, -0.6)); hut.add(bx(0.86, 0.2, 0.86, lam("#8a4a32"), 1.2, 5.0, -0.6));
    hut.add(bx(1.0, 1.7, 0.12, lam("#d8403a"), 0, 0, 1.62)); hut.add(bx(0.14, 0.14, 0.08, lam("#ffd23f"), 0.3, 0.85, 1.7));
    hut.add(bx(1.4, 0.18, 0.7, lam("#c4c9d4"), 0, 0, 1.95));
    for (const x of [-1.25, 1.25]) { hut.add(bx(0.9, 0.9, 0.1, timber, x, 1.0, 1.62)); hut.add(bx(0.72, 0.72, 0.12, lam("#9ee0ff", { emissive: "#3a7aa8", emissiveIntensity: 0.2 }), x, 1.09, 1.63)); hut.add(bx(0.06, 0.72, 0.14, timber, x, 1.09, 1.64));
      hut.add(bx(1.0, 0.22, 0.34, lam("#ff8fb0"), x, 0.92, 1.8)); for (let k = 0; k < 3; k++) hut.add(blob(0.1, lam(["#ff5a6e", "#ffd23f", "#ffffff"][k]), x - 0.3 + k * 0.3, 1.2, 1.82)); } }

  // ---- the throne: a tree stump with a red cushion and a little carved back
  const throne = new THREE.Group(); throne.position.copy(THRONE); world.add(throne);
  { throne.add(prism(0.6, 0.72, 0.62, 7, lam("#8a5a30"), 0, 0.31, 0)); const top = prism(0.6, 0.6, 0.04, 7, lam("#e0b070"), 0, 0.63, 0); throne.add(top);
    throne.add(cbox(0.86, 0.14, 0.86, lam("#d8283a"), 0, 0.71, 0.04, 0.3)); for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.44], [0.4, 0.44]]) throne.add(blob(0.06, lam("#ffd23f"), x, 0.78, z));
    throne.add(cbox(0.9, 1.0, 0.16, lam("#a8703a"), 0, 1.15, -0.5, 0.25)); for (const sd of [-1, 1]) throne.add(blob(0.1, lam("#ffcf2a"), sd * 0.36, 1.72, -0.5)); }

  // ---- the six fields: tilled soil mounds; each holds 3 x 3 wheat or corn plants that grow (setField)
  const soil = lam("#ffffff", { map: soilT }), soilSide = lam("#6a3e22");
  const wheatG = lam("#7ad04a"), wheatY = lam("#f2c94c"), wheatS = lam("#d8a83a"), cornL = lam("#4fae3c"), cornY = lam("#ffd84a"), sproutM = lam("#5fc04a"), wet = lam("#5a3420");
  const fields = FIELD.map((p) => { const g = new THREE.Group(); g.position.copy(p); world.add(g);
    const base = mesh(new THREE.BoxGeometry(1.5, 0.22, 1.5), [soilSide, soilSide, soil, soilSide, soilSide, soilSide], 0, 0.11, 0); g.add(base); g.userData.base = base;
    const wheat = [], corn = [], sprout = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = (i - 1) * 0.44, z = (j - 1) * 0.44;
      const w = new THREE.Group(); w.position.set(x + (hsh(i, j) - 0.5) * 0.06, 0.22, z); g.add(w);
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + i, st = prism(0.018, 0.024, 0.6, 4, wheatG, Math.cos(a) * 0.06, 0.3, Math.sin(a) * 0.06); st.rotation.z = Math.cos(a) * 0.12; w.add(st);
        const hd = cone(0.055, 0.24, 4, wheatG, Math.cos(a) * 0.1, 0.68, Math.sin(a) * 0.1); hd.rotation.z = Math.cos(a) * 0.15; hd.userData.head = true; w.add(hd); }
      wheat.push(w);
      const c = new THREE.Group(); c.position.set(x, 0.22, z); g.add(c); c.add(prism(0.03, 0.045, 1.0, 5, cornL, 0, 0.5, 0));
      for (let k = 0; k < 3; k++) { const lf = cone(0.06, 0.55, 3, cornL, 0, 0.35 + k * 0.2, 0); lf.rotation.z = (k % 2 ? 1 : -1) * 0.9; lf.rotation.y = k * 2; lf.position.x = (k % 2 ? -1 : 1) * 0.14; c.add(lf); }
      const cob = blob(0.08, cornY, 0.07, 0.62, 0.02); cob.scale.set(0.8, 1.9, 0.8); cob.userData.cob = true; c.add(cob); corn.push(c);
      const s = cone(0.06, 0.16, 3, sproutM, x, 0.3, z); g.add(s); sprout.push(s); }
    return { g, base, wheat, corn, sprout }; });
  // k: 0 bare (just planted, a sprout), 1 ripe; crop null = an empty field; wetK darkens the soil (rain)
  function setField(i, crop, k = 1, o = {}) { const f = fields[i]; if (!f) return; const kk = THREE.MathUtils.clamp(k, 0, 1);
    f.wheat.forEach((w, j) => { w.visible = crop === "wheat" && kk > 0.12; if (!w.visible) return; const s = Math.max(0.05, kk) * (0.92 + hsh(i, j) * 0.16); w.scale.set(1, s, 1); w.rotation.z = Math.sin((o.t || 0) * 2.2 + j + i) * 0.06 * (o.wind ?? 1);
      w.children.forEach((c) => { if (c.userData.head) c.material = kk > 0.85 ? wheatY : wheatG; else c.material = kk > 0.85 ? wheatS : wheatG; }); });
    f.corn.forEach((c, j) => { c.visible = crop === "corn" && kk > 0.12; if (!c.visible) return; const s = Math.max(0.05, kk) * (0.92 + hsh(j, i) * 0.16); c.scale.set(1, s, 1); c.children.forEach((x) => { if (x.userData.cob) x.visible = kk > 0.85; }); });
    f.sprout.forEach((s) => { s.visible = !!crop && kk <= 0.12; s.scale.setScalar(0.6 + kk * 4); });
    f.base.material[2] = o.wet ? wet : soil; }
  for (let i = 0; i < 6; i++) setField(i, null);

  // ---- the Order Board: two posts, a shingle roof, a cork board with three paper order cards (pictures + coin numbers)
  const board = new THREE.Group(); board.position.copy(BOARD); world.add(board);
  const bc = document.createElement("canvas"); bc.width = 192; bc.height = 112; const bg = bc.getContext("2d"); const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.magFilter = THREE.NearestFilter;
  { board.add(prism(0.09, 0.11, 3.1, 6, post, -1.55, 1.55, 0)); board.add(prism(0.09, 0.11, 3.1, 6, post, 1.55, 1.55, 0));
    board.add(cbox(3.4, 1.9, 0.16, lam("#9a6232"), 0, 2.0, 0, 0.1)); const face = mesh(new THREE.PlaneGeometry(3.12, 1.68), new THREE.MeshLambertMaterial({ map: bt }), 0, 2.0, 0.09); face.userData.noInk = true; board.add(face);
    const rf = new THREE.CylinderGeometry(0.5, 0.5, 3.8, 3, 1); rf.rotateZ(Math.PI / 2); rf.rotateX(-Math.PI / 2); const rm = mesh(rf, lam("#d8563a"), 0, 3.1, 0); rm.scale.set(1, 0.7, 0.9); board.add(rm); }
  function setBoard(cards = []) { const g = bg; g.fillStyle = "#c8945a"; g.fillRect(0, 0, 192, 112); g.fillStyle = "#b8844a"; for (let i = 0; i < 30; i++) g.fillRect((i * 37) % 192, (i * 23) % 112, 3, 2);
    cards.forEach((c, i) => { const x = 8 + i * 61, y = 10 + (i % 2) * 4; g.fillStyle = c.done ? "#d8ffd0" : "#fff8e8"; g.fillRect(x, y, 54, 90); g.fillStyle = "#e85a3a"; g.fillRect(x + 23, y - 4, 8, 8);
      icon(g, c.icon || "wheat", x + 27, y + 32, 16); g.fillStyle = "#4a3020"; const n = c.n || 1; for (let k = 0; k < n; k++) g.fillRect(x + 27 - n * 3.5 + k * 7, y + 58, 5, 5);
      for (let k = 0; k < 3; k++) { g.fillStyle = "#a86a00"; g.beginPath(); g.arc(x + 15 + k * 12, y + 79, 6, 0, TAU); g.fill(); g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(x + 15 + k * 12, y + 79, 4.5, 0, TAU); g.fill(); }
      if (c.done) { g.strokeStyle = "#3f9a32"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 12, y + 44); g.lineTo(x + 24, y + 56); g.lineTo(x + 44, y + 26); g.stroke(); } });
    bt.needsUpdate = true; }
  setBoard([{ icon: "wheat", n: 4, c: 12 }, { icon: "corn", n: 2, c: 15 }, { icon: "wheat", n: 6, c: 18 }]);

  // ---- the barn (red, white trim, a hay loft)
  { const g = new THREE.Group(); g.position.copy(BARN); g.rotation.y = -0.35; world.add(g); const red = lam("#d8403a"), wh = lam("#fff6e8");
    g.add(cbox(4.2, 3.0, 3.6, red, 0, 1.5, 0, 0.04)); { const rg = new THREE.CylinderGeometry(2.6, 2.6, 3.9, 4, 1); rg.rotateX(Math.PI / 2); const rm = mesh(rg, lam("#6a4a3a"), 0, 3.0, 0); rm.rotation.z = Math.PI / 4; rm.scale.set(1.15, 0.62, 1); g.add(rm); }
    g.add(bx(1.8, 2.0, 0.12, lam("#a82a24"), 0, 0, 1.82)); for (const a of [0.8, -0.8]) { const x = bx(0.14, 2.6, 0.06, wh, 0, -0.3, 1.9); x.rotation.z = a; x.position.y = 1.0; g.add(x); }
    g.add(bx(2.0, 0.14, 0.14, wh, 0, 2.0, 1.88)); g.add(bx(0.9, 0.7, 0.12, lam("#3a2a1a"), 0, 3.0, 1.84)); g.add(bx(0.9, 0.24, 0.3, lam("#f2cf6a"), 0, 2.9, 1.9)); }

  // ---- the Feed Mill (level 2): a small stone-and-plank mill, a grain hopper on the roof, a turning millstone at the side
  const mill = new THREE.Group(); mill.position.copy(MILL); mill.rotation.y = 0.75; world.add(mill);
  const millWheel = new THREE.Group();
  { const stoneT = pixTex(32, 32, (q, w, h) => { q.fillStyle = "#c8c0b0"; q.fillRect(0, 0, w, h); q.fillStyle = "#a8a090"; for (let y = 0; y < h; y += 8) { q.fillRect(0, y, w, 1); for (let x = (y / 8) % 2 ? 0 : 6; x < w; x += 12) q.fillRect(x, y, 1, 8); } }, [2, 1]);
    const st = lam("#ffffff", { map: stoneT }); mill.add(cbox(2.8, 1.2, 2.6, st, 0, 0.6, 0, 0.08)); mill.add(cbox(2.7, 1.1, 2.5, lam("#ffffff", { map: woodT("#e8c890", "#c8a060") }), 0, 1.75, 0, 0.05));
    { const rg = new THREE.ConeGeometry(2.3, 1.5, 4, 1); rg.rotateY(Math.PI / 4); mill.add(mesh(rg, lam("#8a5a3a"), 0, 3.05, 0)); }
    mill.add(cbox(0.9, 0.7, 0.9, wood, 0, 3.9, 0, 0.15)); { const h = cone(0.42, 0.5, 4, wood2, 0, 3.4, 0); h.rotation.x = Math.PI; mill.add(h); }
    mill.add(bx(0.9, 1.4, 0.12, lam("#7a4a26"), 0.5, 0, 1.32));
    millWheel.position.set(1.55, 1.3, 0); mill.add(millWheel); { const d = prism(1.0, 1.0, 0.3, 10, lam("#b8b0a0"), 0, 0, 0); d.rotation.z = Math.PI / 2; millWheel.add(d); for (let k = 0; k < 6; k++) { const s = bx(0.12, 2.1, 0.12, wood2, 0, -1.05, 0); s.position.x = 0.18; s.rotation.x = k * Math.PI / 6; millWheel.add(s); } }
    // a sign with a picture of a feed sack
    const sg = new THREE.Group(); sg.position.set(-0.6, 1.9, 1.3); mill.add(sg); sg.add(cbox(0.9, 0.7, 0.08, wood2, 0, 0, 0, 0.2));
    const ic = pixTex(32, 32, (q) => { q.fillStyle = "#e8d4a8"; q.fillRect(0, 0, 32, 32); q.fillStyle = "#f2c94c"; q.fillRect(9, 10, 14, 17); q.fillRect(11, 6, 10, 5); q.fillStyle = "#c08a30"; q.fillRect(9, 10, 14, 2); q.fillRect(14, 4, 4, 3); q.fillStyle = "#7a5a20"; q.fillRect(13, 16, 6, 6); });
    const ip = mesh(new THREE.PlaneGeometry(0.62, 0.5), lam("#ffffff", { map: ic }), 0, 0, 0.05); ip.castShadow = false; sg.add(ip); }

  // ---- the Chicken Coop (level 2): a red hen house on stilts with a ramp, a fenced run, a feed trough (setTrough)
  const coop = new THREE.Group(); coop.position.copy(COOP); coop.rotation.y = 0.35; world.add(coop);
  const trough = new THREE.Group(), grain = new THREE.Group();
  { for (const [x, z] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) coop.add(prism(0.07, 0.07, 0.6, 5, post, x, 0.3, z));
    coop.add(cbox(1.8, 1.2, 1.4, lam("#e8503a"), 0, 1.2, 0, 0.06)); coop.add(bx(0.5, 0.6, 0.1, lam("#3a2214"), 0.3, 0.75, 0.72));
    { const rg = new THREE.CylinderGeometry(1.25, 1.25, 2.1, 3, 1); rg.rotateZ(Math.PI / 2); rg.rotateX(-Math.PI / 2); const rm = mesh(rg, lam("#fff0d8"), 0, 2.15, 0); rm.scale.set(1, 0.55, 0.7); coop.add(rm); }
    const rp = bx(0.45, 0.06, 1.1, wood, 0.3, 0, 1.15); rp.rotation.x = 0.55; rp.position.y = 0.35; coop.add(rp); }
  const run = new THREE.Group(); run.position.copy(RUN); world.add(run);
  { const n = 14, R = 2.0; for (let i = 0; i < n; i++) { const a = i / n * TAU; if (Math.abs(a - Math.PI) < 0.5) continue; run.add(prism(0.06, 0.07, 0.75, 5, lam("#f6f2e8"), Math.cos(a) * R, 0.37, Math.sin(a) * R * 0.8)); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.04, 3, 28), lam("#f6f2e8")); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.8; ring.position.y = 0.6; run.add(ring);
    trough.position.set(0.3, 0, -0.9); run.add(trough); trough.add(cbox(1.2, 0.3, 0.42, wood2, 0, 0.15, 0, 0.2)); trough.add(grain); grain.add(cbox(1.0, 0.08, 0.28, lam("#f2c94c"), 0, 0.3, 0, 0.3));
    for (let i = 0; i < 6; i++) grain.add(blob(0.05, lam("#e8b030"), -0.4 + i * 0.16, 0.36, (i % 2) * 0.08 - 0.04)); }
  const setTrough = (full) => (grain.visible = !!full);

  // ---- the Bakery (level 3): cream walls, a pink roof, a bread-loaf sign, a striped awning
  const bakery = new THREE.Group(); bakery.position.copy(BAKERY); bakery.rotation.y = -0.6; world.add(bakery);
  { bakery.add(cbox(3.0, 2.3, 2.6, lam("#ffe2b8"), 0, 1.15, 0, 0.05)); { const rg = new THREE.ConeGeometry(2.4, 1.6, 4, 1); rg.rotateY(Math.PI / 4); const rm = mesh(rg, lam("#ff6aa8"), 0, 3.1, 0); rm.scale.set(1, 1, 0.9); bakery.add(rm); }
    bakery.add(bx(0.9, 1.5, 0.1, lam("#8a4a2a"), -0.6, 0, 1.32)); bakery.add(bx(0.9, 0.8, 0.1, lam("#9ee0ff"), 0.7, 0.9, 1.32));
    for (let k = 0; k < 5; k++) { const a = bx(0.6, 0.08, 0.7, lam(k % 2 ? "#ffffff" : "#ff6aa8"), -1.2 + k * 0.6, 1.95, 1.55); a.rotation.x = 0.35; bakery.add(a); }
    const loaf = blob(0.34, lam("#e0a050"), 0, 2.75, 1.25); loaf.scale.set(1.3, 0.7, 0.5); bakery.add(loaf); bakery.add(bx(0.3, 1.2, 0.3, lam("#c8b8a8"), 0.9, 2.6, -0.5)); }

  // ---- the For Sale sign on the next block of land (the game's sign shows a price: here a big coin), and the fence
  const sale = new THREE.Group(); sale.position.copy(SALE); sale.rotation.y = -0.4; world.add(sale);
  { sale.add(prism(0.07, 0.08, 1.6, 5, post, 0, 0.8, 0)); sale.add(cbox(1.3, 0.9, 0.1, lam("#fff6e4"), 0, 1.6, 0.06, 0.2));
    const c = prism(0.3, 0.3, 0.06, 10, lam("#ffd23f", { emissive: "#a86a00", emissiveIntensity: 0.2 }), 0, 1.6, 0.14); c.rotation.x = Math.PI / 2; sale.add(c); }
  // the fence: a rectangle of posts and rails; setFence(x1) moves the right side out (more land)
  const fenceG = new THREE.Group(); world.add(fenceG); const white = lam("#f6f2e8");
  const fenceRun = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.floor(L / 1.0)), g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i <= n; i++) g.add(bx(0.14, 0.8, 0.14, white, i * L / n, 0, 0)); g.add(bx(L, 0.1, 0.06, white, L / 2, 0.58, 0.06)); g.add(bx(L, 0.1, 0.06, white, L / 2, 0.28, 0.06)); return g; };
  let fenceX = -1;
  function setFence(x1 = 11.6) { if (Math.abs(x1 - fenceX) < 1e-3) return; fenceX = x1; fenceG.clear();
    [[-11.6, -10.6, -3.2, -10.6], [-0.4, -10.6, x1, -10.6], [-11.6, -10.6, -11.6, 6.4], [x1, -10.6, x1, 6.4], [-11.6, 6.4, -1.2, 6.4], [1.6, 6.4, x1, 6.4]].forEach((a) => fenceG.add(fenceRun(...a))); }
  setFence(11.6);
  // the new block: a patch of fresh grass with a few young trees and a pond, shown when the land opens (setLand)
  const land = new THREE.Group(); world.add(land);
  { const pond = mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.06, 9), lam("#5ab8ff", { emissive: "#1a5a9a", emissiveIntensity: 0.25 }), 15.4, 0.02, 2.4); pond.scale.z = 0.7; land.add(pond);
    for (const [x, z] of [[16.5, -6], [14.2, -8.5], [18.2, -2.5]]) { const t = new THREE.Group(); t.position.set(x, 0, z); t.add(prism(0.18, 0.24, 1.4, 5, trunk, 0, 0.7, 0)); const b = blob(1.0, leafB, 0, 2.0, 0); b.scale.y = 0.85; t.add(b); land.add(t); } }
  land.visible = false;

  // ---- the Whisper Forest (west and north) and the clouds over it until it opens (setClouds)
  const tree = (x, z, s = 1, grp = world) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = r() * TAU; g.add(prism(0.22, 0.3, 1.8, 5, trunk, 0, 0.9, 0));
    if (r() > 0.45) { g.add(cone(1.6, 2.2, 6, pineA, 0, 2.2, 0)); g.add(cone(1.2, 1.8, 6, pineB, 0, 3.3, 0)); g.add(cone(0.75, 1.4, 5, pineA, 0, 4.3, 0)); }
    else { const b1 = blob(1.45, r() > 0.5 ? leafA : leafB, 0, 2.7, 0); b1.scale.y = 0.85; g.add(b1); g.add(blob(0.95, leafB, 0.7, 3.4, 0.3)); g.add(blob(0.85, leafA, -0.7, 2.4, -0.4)); }
    grp.add(g); return g; };
  const forest = new THREE.Group(); world.add(forest);
  for (let i = 0; i < 46; i++) tree(-14 - r() * 18, -16 + r() * 30, 0.9 + r() * 0.6, forest);
  for (let i = 0; i < 40; i++) { const x = -14 + r() * 40, z = -14 - r() * 16; tree(x, z, 0.9 + r() * 0.7); }
  for (let i = 0; i < 30; i++) { const a = r() * TAU, R = 34 + r() * 40, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.8 + 6; if (z > 12 && Math.abs(x) < 30) continue; tree(x, z, 1 + r() * 0.8); }
  // berry bushes, an apple tree and mushrooms at the forest edge (the forest's spots, NODE_KINDS line 535-539)
  { const berry = lam("#5a4ad8"), apple = lam("#e8302a"), cap = lam("#e8503a"), stem = lam("#fff4e0");
    for (const [x, z] of [[-13.2, -3], [-13.8, 2.5], [-12.8, -7.5]]) { const b = blob(0.6, leafB, x, 0.5, z); b.scale.y = 0.8; forest.add(b); for (let k = 0; k < 5; k++) forest.add(blob(0.09, berry, x + Math.cos(k * 1.3) * 0.5, 0.6 + (k % 2) * 0.2, z + Math.sin(k * 1.3) * 0.45)); }
    { const t = tree(-14.5, -0.4, 1.1, forest); for (let k = 0; k < 6; k++) t.add(blob(0.16, apple, Math.cos(k) * 1.2, 2.4 + (k % 3) * 0.4, Math.sin(k) * 1.2)); }
    for (const [x, z] of [[-12.6, 0.8], [-12.9, -5.2]]) for (let k = 0; k < 3; k++) { forest.add(prism(0.05, 0.06, 0.2, 5, stem, x + k * 0.25, 0.1, z)); const c = cone(0.16, 0.14, 6, cap, x + k * 0.25, 0.25, z); forest.add(c); } }
  const cloudM = new THREE.MeshLambertMaterial({ color: "#ffffff", flatShading: true, emissive: "#d8e4f4", emissiveIntensity: 0.5, transparent: true, opacity: 1 });
  const fog = new THREE.Group(); world.add(fog);
  for (let i = 0; i < 44; i++) { const c = blob(2.6 + r() * 1.8, cloudM, -14.5 - r() * 14, 1.0 + r() * 5.5, -16 + r() * 30); c.scale.set(1.3, 0.75, 1.1); c.castShadow = false; fog.add(c); }
  function setClouds(k = 1) { fog.visible = k > 0.01; cloudM.opacity = THREE.MathUtils.clamp(k, 0, 1); fog.position.y = (1 - k) * 6; fog.children.forEach((c, i) => (c.position.x += 0)); }
  setClouds(1);
  // the far hills and sky clouds
  { const hillC = ["#4fb846", "#5ec552", "#47aa40"].map((c) => lam(c)); for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.05 - r() * Math.PI * 0.9, R = 150 + r() * 80, s = 22 + r() * 30;
      const h = blob(s * 0.8, hillC[i % 3], Math.cos(a) * R, -s * 0.25, -Math.abs(Math.sin(a) * R), 1); h.scale.set(1.3, 0.55, 0.9); world.add(h); }
    const cm = new THREE.MeshLambertMaterial({ color: "#ffffff", flatShading: true, emissive: "#c8dcff", emissiveIntensity: 0.45, fog: false });
    for (let i = 0; i < 16; i++) { const a = -Math.PI * 0.05 - r() * Math.PI * 0.9, R = 170 + r() * 60, g = new THREE.Group(); g.position.set(Math.cos(a) * R, 40 + r() * 40, -Math.abs(Math.sin(a) * R)); g.lookAt(0, g.position.y, 0);
      for (let k = 0; k < 4; k++) { const c = blob(6 + r() * 5, cm, (k - 1.5) * 8 + r() * 3, r() * 3, 0); c.scale.set(1.3, 0.7, 0.8); c.castShadow = false; g.add(c); } world.add(g); } }

  // ---- the meadow: grass tufts and tiny flowers everywhere outside the farm's paths and buildings
  { const tuftG = new THREE.ConeGeometry(0.12, 0.34, 3), tuft = new THREE.InstancedMesh(tuftG, lam("#3f9e38"), 2600), tuft2 = new THREE.InstancedMesh(tuftG, lam("#86d860"), 1400);
    const flG = new THREE.IcosahedronGeometry(0.08, 0), fls = ["#ffffff", "#ffd23f", "#ff8fd0", "#ff5a6e"].map((c) => new THREE.InstancedMesh(flG, lam(c), 500));
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc3 = new THREE.Vector3(); const cnt = new Map();
    const busy = (x, z) => (x > -7.2 && x < -2.0 && z > -8.6 && z < -4.6) || (x > 0.9 && x < 6.4 && z > -2.8 && z < 0.8) || (x > 0.4 && x < 4.0 && z > -7.0 && z < -5.8) || (x > -10.9 && x < -7.6 && z > -5.0 && z < -1.6) || (x > -7.6 && x < -1.6 && z > 1.8 && z < 5.8) || (x > -3.2 && x < -1.4 && z > -5 && z < 5) || (Math.abs(z - 2.4) < 0.8 && x > -4.2 && x < 5) || (x > 6.2 && x < 11 && z > -9.6 && z < -4.8) || (x > 7.2 && x < 10.6 && z > -0.2 && z < 3.0) || (x > -2.2 && x < 0.2 && z > -4.2 && z < -2.4);
    const put = (im, x, z, s, y = 0.15) => { const n = cnt.get(im) || 0; if (n >= im.count) return; q.setFromEuler(e.set(0, r() * TAU, 0)); m4.compose(V(x, y * s, z), q, sc3.set(s, s, s)); im.setMatrixAt(n, m4); cnt.set(im, n + 1); };
    for (let i = 0; i < 9000; i++) { const x = -30 + r() * 60, z = -24 + r() * 44; if (busy(x, z)) continue; const k = r(); if (k < 0.55) put(tuft, x, z, 0.7 + r() * 0.8); else if (k < 0.85) put(tuft2, x, z, 0.6 + r() * 0.7); else put(fls[Math.floor(r() * 4)], x, z, 0.9 + r() * 0.6, 0.12); }
    [tuft, tuft2, ...fls].forEach((im) => { im.count = cnt.get(im) || 0; im.instanceMatrix.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; world.add(im); }); }
  // ---- low props that fill the front of the frame: hay bales, pumpkins, a barrel, crates, flower beds (the two from
  // the fresh farm, line 738), a well
  const soilB = lam("#7a4a2a"), rimS = lam("#c9c2b4"), leaf = lam("#2f9e3a"), petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff", "#ff9a3c", "#9a7aff"].map((c) => lam(c));
  const bed = (n, seed) => { const g = new THREE.Group(), w = n * 0.5 + 0.3; g.add(bx(w + 0.2, 0.28, 0.9, rimS)); g.add(bx(w, 0.3, 0.7, soilB, 0, 0.02, 0));
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const x = -w / 2 + 0.38 + i * 0.5 + (j ? 0.18 : 0), z = j ? 0.16 : -0.16, h = 0.24 + ((i * 7 + j * 3 + seed) % 5) * 0.05; g.add(bx(0.07, h, 0.07, leaf, x, 0.3, z)); const f = blob(0.15, petals[(i * 2 + j + seed) % 6], x, 0.38 + h, z); f.scale.y = 0.75; g.add(f); }
    return g; };
  const hay = () => { const g = new THREE.Group(), m = lam("#f2cf6a"), m2 = lam("#d8b04a"); g.add(cbox(1.2, 0.7, 0.8, m, 0, 0.35, 0, 0.2)); for (const x of [-0.3, 0.3]) g.add(bx(0.06, 0.72, 0.84, m2, x, 0, 0)); return g; };
  const pumpkin = (s = 1) => { const g = new THREE.Group(); const p = blob(0.32 * s, lam("#ff9a2a"), 0, 0.26 * s, 0); p.scale.y = 0.75; g.add(p); g.add(prism(0.04, 0.05, 0.16, 5, lam("#5f8a2a"), 0, 0.5 * s, 0)); return g; };
  const barrel = () => { const g = new THREE.Group(); g.add(prism(0.4, 0.36, 0.9, 8, wood, 0, 0.45, 0)); for (const y of [0.2, 0.7]) g.add(prism(0.42, 0.42, 0.07, 8, lam("#5a5a6a"), 0, y, 0)); return g; };
  const crate = () => cbox(0.7, 0.6, 0.7, wood, 0, 0.3, 0, 0.12);
  const place = (o, x, z, yaw = 0, grp = world) => { o.position.set(x, o.position.y, z); o.rotation.y = yaw; grp.add(o); return o; };
  place(bed(4, 1), -7.1, -4.3, 0); place(bed(4, 3), -1.9, -4.6, 0.05);
  place(hay(), 6.4, 4.4, 0.3); place(hay(), 7.2, 5.1, -0.2); { const h = hay(); h.position.y = 0.7; place(h, 6.8, 4.7, 0.1); }
  place(pumpkin(1), 0.2, 4.6); place(pumpkin(0.8), 0.9, 5.2); place(pumpkin(1.2), -0.6, 5.4, 0.4); place(barrel(), 10.2, -3.6); place(crate(), 10.4, -2.4, 0.3); place(crate(), 4.4, -5.0, 0.2);
  place(bed(5, 2), 3.6, 4.0, -0.05); place(bed(3, 5), -9.6, 5.4, 0.3);
  { const w = new THREE.Group(); w.add(prism(0.7, 0.75, 0.8, 8, lam("#c8c0b0"), 0, 0.4, 0)); w.add(prism(0.08, 0.08, 1.6, 5, post, -0.6, 1.4, 0)); w.add(prism(0.08, 0.08, 1.6, 5, post, 0.6, 1.4, 0)); { const rg = new THREE.ConeGeometry(1.0, 0.6, 4, 1); rg.rotateY(Math.PI / 4); w.add(mesh(rg, lam("#d8563a"), 0, 2.4, 0)); } place(w, 10.0, 4.2); }

  // ---- the Blossom Fair: the Balloon Arch (the spring festival's prize) and bunting (setFair)
  const arch = new THREE.Group(); arch.position.copy(ARCH); world.add(arch);
  { const cols = ["#ff5a8a", "#ffd23f", "#5ac8ff", "#7ee05a", "#ff9a3c", "#c77dff"].map((c) => lam(c, { emissive: c, emissiveIntensity: 0.15 })); const R = 2.4, n = 22;
    for (let i = 0; i <= n; i++) { const a = Math.PI * i / n, b = blob(0.36, cols[i % 6], Math.cos(a) * R, 0.6 + Math.sin(a) * (R + 0.9), -0.3); arch.add(b); }
    for (const sd of [-1, 1]) for (let k = 0; k < 2; k++) arch.add(blob(0.36, cols[(k + 2) % 6], sd * R, 0.25 + k * 0.4, -0.3)); }
  const bunting = new THREE.Group(); world.add(bunting);
  { const cols = ["#ff5a8a", "#ffd23f", "#5ac8ff", "#7ee05a", "#ff9a3c"].map((c) => lam(c, { side: THREE.DoubleSide }));
    const string = (a, b, sag = 0.7) => { const n = 12; for (let i = 0; i <= n; i++) { const u = i / n, p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * sag; if (i < n) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 3), cols[i % 5]); f.rotation.x = Math.PI; f.scale.z = 0.25; f.position.copy(p).add(V(0, -0.22, 0)); f.castShadow = true; bunting.add(f); } } };
    for (const [x, z] of [[-6.8, 1.2], [4.8, 1.0]]) bunting.add(prism(0.07, 0.08, 4.4, 5, post, x, 2.2, z));
    string(V(-6.8, 4.3, 1.2), V(4.8, 4.3, 1.0), 0.9); string(V(-6.8, 4.3, 1.2), HUT.clone().add(V(-1.95, 2.5, 1.6)), 0.4); string(V(4.8, 4.3, 1.0), BOARD.clone().add(V(1.55, 3.0, 0)), 0.4); }
  function setFair(k = 1) { arch.visible = bunting.visible = k > 0.001; const s = Math.max(0.001, popK(k)); arch.scale.setScalar(s); }
  setFair(0);

  // ---- rain: a grey cloud deck that slides in, falling streaks round the focus point, puddle-dark soil (setRain)
  const rainCloud = new THREE.Group(); scene.add(rainCloud);
  { const cm = new THREE.MeshLambertMaterial({ color: "#7a88a0", flatShading: true, emissive: "#2a3448", emissiveIntensity: 0.3 }); for (let i = 0; i < 18; i++) { const c = blob(2.6 + r() * 1.8, cm, -14 + r() * 28, 13 + r() * 2.5, -12 + r() * 18); c.scale.set(1.4, 0.6, 1.1); c.castShadow = false; rainCloud.add(c); } }
  const NR = 1400, rp = new Float32Array(NR * 6), seeds = Array.from({ length: NR }, () => [r(), r(), r()]);
  const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rgeo, new THREE.LineBasicMaterial({ color: "#d8ecff", transparent: true, opacity: 0.7, depthWrite: false })); rain.frustumCulled = false; rain.userData.noInk = true; scene.add(rain);
  function setRain(k = 0, t = 0, c = V(0, 0, 0)) { rainCloud.visible = k > 0.01; rainCloud.position.set(lerpN(-40, 0, Math.min(1, k * 1.4)), 0, 0); rain.visible = k > 0.25;
    const RX = 16, RZ = 16, H = 14;
    if (rain.visible) { for (let i = 0; i < NR; i++) { const [a, b, s] = seeds[i]; const x = c.x + (a - 0.5) * RX * 2, z = c.z + (b - 0.5) * RZ * 2, y = ((s * H - t * 16) % H + H) % H; rp.set([x, y, z, x - 0.06, y + 0.55, z], i * 6); } rgeo.attributes.position.needsUpdate = true; rain.material.opacity = 0.7 * Math.min(1, (k - 0.25) / 0.3); }
    const dim = 1 - 0.38 * Math.min(1, k); sun.intensity = 2.3 * dim; amb.intensity = 0.55 * (1 - 0.2 * Math.min(1, k)); hemi.intensity = 0.85 * (1 - 0.15 * Math.min(1, k));
    scene.fog.color.copy(FOG).lerp(new THREE.Color("#9fb4cc"), Math.min(1, k) * 0.6); }
  setRain(0);

  // ---- loose props the film places: feed sacks, eggs, an egg basket, a pie, a watering can, a wheat sheaf, a corn cob
  const PROPS = {};
  PROPS.sack = (col = "#f2c94c") => { const g = new THREE.Group(), m = lam("#efe2c0"), t = lam(col); const b = blob(0.3, m, 0, 0.3, 0); b.scale.set(1, 1.15, 0.8); g.add(b); { const nk = cone(0.16, 0.22, 5, m, 0, 0.66, 0); nk.rotation.x = Math.PI; g.add(nk); } g.add(prism(0.1, 0.1, 0.06, 6, lam("#c08a30"), 0, 0.56, 0)); const l = mesh(new THREE.BoxGeometry(0.34, 0.24, 0.02), t, 0, 0.32, 0.24); g.add(l); g.userData.folk = true; return g; };
  PROPS.egg = (s = 1) => { const e = blob(0.11 * s, lam("#fff6e2"), 0, 0.13 * s, 0, 1); e.scale.set(0.82, 1.08, 0.82); const g = new THREE.Group(); g.add(e); g.userData.folk = true; return g; };
  PROPS.basket = () => { const g = new THREE.Group(), m = lam("#c8904a"); g.add(prism(0.34, 0.26, 0.3, 8, m, 0, 0.15, 0)); const h = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 3, 10, Math.PI), m); h.position.y = 0.3; g.add(h);
    for (let i = 0; i < 4; i++) { const e = PROPS.egg(1); e.position.set(Math.cos(i * 1.6) * 0.15, 0.22, Math.sin(i * 1.6) * 0.12); g.add(e); } g.userData.folk = true; return g; };
  PROPS.pie = () => { const g = new THREE.Group(); g.add(prism(0.5, 0.42, 0.16, 10, lam("#e8b070"), 0, 0.08, 0)); g.add(prism(0.44, 0.44, 0.05, 10, lam("#ef4a3a"), 0, 0.17, 0)); for (let i = 0; i < 3; i++) { const s = bx(0.86, 0.04, 0.08, lam("#f2c890"), 0, 0.18, -0.2 + i * 0.2); g.add(s); } g.userData.folk = true; return g; };
  PROPS.sheaf = () => { const g = new THREE.Group(); g.add(prism(0.12, 0.09, 0.5, 6, wheatS, 0, 0.25, 0)); g.add(prism(0.115, 0.115, 0.08, 6, lam("#e8503a"), 0, 0.36, 0));
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, e = blob(0.085, wheatY, Math.cos(a) * 0.12, 0.68, Math.sin(a) * 0.12); e.scale.set(1, 1.9, 1); e.rotation.z = -Math.cos(a) * 0.35; e.rotation.x = Math.sin(a) * 0.35; g.add(e); }
    { const e = blob(0.09, wheatY, 0, 0.76, 0); e.scale.set(1, 1.9, 1); g.add(e); } g.userData.folk = true; return g; };
  PROPS.cob = () => { const g = new THREE.Group(), c = blob(0.1, cornY, 0, 0, 0); c.scale.set(0.8, 2, 0.8); g.add(c); for (const sd of [-1, 1]) { const l = cone(0.07, 0.36, 3, cornL, sd * 0.05, -0.05, 0); l.rotation.z = sd * 0.3; g.add(l); } g.userData.folk = true; return g; };

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0), 30);
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.25, radius: 0.5, threshold: 0.95 }, post: {}, sunDir };
  const pops = { mill, coop, run, bakery, land, sale };
  // things that pop in with the game's bounce (k = seconds since it was placed; null = gone, true = there)
  function show(name, a) { const o = pops[name]; if (!o) return; if (a === true) a = 9; o.visible = a != null && a >= 0; const s = o.visible ? Math.max(0.001, popK(a)) : 1; o.scale.set(s, s, s); }
  return { ...set, set, sun, hemi, amb, focus, world, hut, throne, board, setBoard, fields, setField, mill, millWheel, coop, run, setTrough, bakery, sale, land, setFence, forest, setClouds, arch, bunting, setFair, setRain, PROPS, show, popK };
}
function hsh(a, b = 0) { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
function lerpN(a, b, k) { return a + (b - a) * k; }
// a tiny item picture on a canvas (the board's order cards)
function icon(g, id, x, y, s) {
  g.save(); g.translate(x, y);
  if (id === "wheat") { g.strokeStyle = "#c99a2e"; g.lineWidth = 2; for (const dx of [-5, 0, 5]) { g.beginPath(); g.moveTo(dx * 0.6, s); g.lineTo(dx, -s * 0.2); g.stroke(); g.fillStyle = "#f2c94c"; g.fillRect(dx - 3, -s, 6, s * 0.9); } }
  else if (id === "corn") { g.fillStyle = "#5fb84a"; g.fillRect(-7, -2, 14, s + 2); g.fillStyle = "#ffd84a"; g.fillRect(-4, -s, 8, s * 1.6); }
  else if (id === "egg") { g.fillStyle = "#fff4e0"; g.beginPath(); g.ellipse(0, 0, s * 0.6, s * 0.8, 0, 0, TAU); g.fill(); g.strokeStyle = "#c8b090"; g.lineWidth = 2; g.stroke(); }
  else if (id === "bread") { g.fillStyle = "#e0a050"; g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, TAU); g.fill(); }
  g.restore();
}
