// XMAS EVE: the living room on Christmas Eve, for STAY AWAKE, built for the clean toon look (celShade). A navy-blue
// room with cream trim: the couch against the back wall (a red plaid blanket over the cushions), the coffee table in
// front of it with the laptop on it (the screen is whatever canvas the film draws: Flop Hoops), the Christmas tree in
// the back-left corner (string lights that twinkle, ornaments, a star, presents under it), a little round table by the
// tree with Santa's cookies and milk, the window in the back wall (blue moonlight through it, snow falling, a snowy
// street, the moon), a wall clock above the couch whose hands the film sets, the fireplace on the front wall (stockings,
// a garland of lights on the mantel, a low fire), a rug, and a toon cat with a bell on its collar.
// Ground is y = 0; the back wall is z = -2.6, the front wall z = 2.6; x runs left to right as seen from the front.
// Sized for the round-headed kids (about 1 m tall).
//   setMood("night" | "morning"), setClock(h, m), setScreen(canvas, glow), setKeys(w, up), setCookies(n), tick(t)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, clamp, lerp, rng } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.75, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0, cast = true) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, cast);
const rbx = (w, h, d, r, mat, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ct = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
const keep = (m) => { m.userData.keep = true; return m; };
const noInk = (m) => { m.userData.noInk = true; return m; };
function glowTex() { const c = cv(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return ct(c); }

export function createXmasEve() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.03, 120);
  scene.background = new THREE.Color(0x0c1230);
  const world = new THREE.Group(); scene.add(world);
  const GLOW = glowTex();
  const glowSpr = (col, s, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); sp.scale.setScalar(s); sp.userData.noAO = true; return sp; };

  // ---------------------------------------------------------------- lights
  const hemi = new THREE.HemisphereLight(0x8a96e8, 0x3a2a40, 1.0), amb = new THREE.AmbientLight(0x8a84c8, 0.42); scene.add(hemi, amb);
  const moon = new THREE.DirectionalLight(0x9ab8ff, 1.5); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.02;
  const msc = moon.shadow.camera; msc.near = 0.5; msc.far = 40; msc.left = -5; msc.right = 5; msc.top = 5; msc.bottom = -5;
  const moonDir = V(0.35, 0.62, -0.7).normalize(); moon.position.copy(V(0.6, 0, -0.6)).addScaledVector(moonDir, 16); moon.target.position.set(0.6, 0, -0.6); scene.add(moon, moon.target);
  const sunDir = V(0.2, 0.5, 1).normalize();   // where the kids' cards cast toward (off the front)
  const treeL = new THREE.PointLight(0xffa850, 7, 6.5, 1.3); treeL.position.set(-1.75, 1.1, -1.55); scene.add(treeL);
  const fireL = new THREE.PointLight(0xff7a30, 5, 6, 1.4); fireL.position.set(0.2, 0.45, 2.2); scene.add(fireL);
  const lapL = new THREE.PointLight(0xc8dcff, 2.6, 2.6, 1.4); lapL.position.set(0, 0.66, -1.4); scene.add(lapL);
  const key = new THREE.SpotLight(0xffe2c0, 7, 9, 0.75, 0.7, 1.2); key.position.set(1.2, 2.4, 1.8); key.target.position.set(-0.2, 0.6, -1.2); scene.add(key, key.target);   // a soft warm key on the couch (the hall light)
  const sun = new THREE.DirectionalLight(0xffe0b0, 0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { near: 0.5, far: 40, left: -5, right: 5, top: 5, bottom: -5 }); sun.position.set(4, 7, -12); sun.target.position.set(0, 0, -0.8); scene.add(sun, sun.target);

  // ---------------------------------------------------------------- the room
  const HT = 2.7, X0 = -3.0, X1 = 3.0, Z0 = -2.6, Z1 = 2.6;
  const wallC = cv(256, 256); { const g = wallC.getContext("2d"); g.fillStyle = "#263f78"; g.fillRect(0, 0, 256, 256); for (let x = 0; x < 256; x += 64) { g.fillStyle = "#2d4a8a"; g.fillRect(x, 0, 30, 256); } }
  const wallM = std(0xffffff, 0.9, { map: ct(wallC, [6, 2]) }), trimM = std("#f4ead6", 0.6), woodM = std("#8a5a36", 0.6), darkWood = std("#5e3a22", 0.6);
  // floor: warm planks
  { const c = cv(512, 512), g = c.getContext("2d"); for (let i = 0; i < 8; i++) { g.fillStyle = ["#b07848", "#a87044", "#b88050", "#a46c40"][i % 4]; g.fillRect(0, i * 64, 512, 64); g.fillStyle = "rgba(60,30,10,.35)"; g.fillRect(0, i * 64, 512, 3); g.fillRect((i * 197) % 512, i * 64, 3, 64); }
    const fl = noInk(mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), std(0xffffff, 0.55, { map: ct(c, [3, 3]) }), 0, 0, 0, false)); fl.rotation.x = -Math.PI / 2; world.add(fl); }
  const ceil = noInk(mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), std("#26324e", 0.9), 0, HT, 0, false)); ceil.rotation.x = Math.PI / 2; world.add(ceil);
  // back wall with the window opening (x 0.75..2.15, y 0.85..2.15)
  const WO = { x0: 0.8, x1: 2.2, y0: 0.85, y1: 2.15 };
  { const T = 0.12, parts = [[X0, WO.x0, 0, HT], [WO.x1, X1, 0, HT], [WO.x0, WO.x1, 0, WO.y0], [WO.x0, WO.x1, WO.y1, HT]];
    for (const [a, b, y0, y1] of parts) world.add(noInk(mesh(new THREE.BoxGeometry(b - a, y1 - y0, T), wallM, (a + b) / 2, (y0 + y1) / 2, Z0 - T / 2)));
    // frame, mullions, sill
    const fx = (WO.x0 + WO.x1) / 2, fy = (WO.y0 + WO.y1) / 2, fw = WO.x1 - WO.x0, fh = WO.y1 - WO.y0;
    for (const [w, h, x, y] of [[fw + 0.16, 0.08, fx, WO.y1 + 0.04], [0.08, fh, WO.x0 - 0.04, fy], [0.08, fh, WO.x1 + 0.04, fy], [0.05, fh, fx, fy], [fw, 0.05, fx, fy + 0.1]]) world.add(bx(w, h, 0.14, trimM, x, y, Z0));
    world.add(bx(fw + 0.3, 0.06, 0.3, trimM, fx, WO.y0 - 0.02, Z0 + 0.1));
    // curtains, tied back
    for (const s of [-1, 1]) { const cu = rbx(0.28, 1.75, 0.08, 0.03, std("#b83a3a", 0.9), fx + s * (fw / 2 + 0.2), 1.45, Z0 + 0.1); world.add(cu); }
    world.add(rbx(fw + 0.9, 0.06, 0.06, 0.02, darkWood, fx, 2.3, Z0 + 0.12)); }
  // side walls, front wall
  world.add(noInk(mesh(new THREE.BoxGeometry(0.12, HT, Z1 - Z0), wallM, X0 - 0.06, HT / 2, 0)));
  world.add(noInk(mesh(new THREE.BoxGeometry(0.12, HT, Z1 - Z0), wallM, X1 + 0.06, HT / 2, 0)));
  world.add(noInk(mesh(new THREE.BoxGeometry(X1 - X0, HT, 0.12), wallM, 0, HT / 2, Z1 + 0.06)));
  // skirting and crown trim
  for (const [w, d, x, z] of [[X1 - X0, 0.04, 0, Z0 + 0.02], [X1 - X0, 0.04, 0, Z1 - 0.02], [0.04, Z1 - Z0, X0 + 0.02, 0], [0.04, Z1 - Z0, X1 - 0.02, 0]]) { world.add(noInk(bx(w, 0.12, d, trimM, x, 0.06, z, false))); world.add(noInk(bx(w, 0.08, d, trimM, x, HT - 0.04, z, false))); }
  // rug
  { const c = cv(512, 512), g = c.getContext("2d"); g.fillStyle = "#a8323a"; g.fillRect(0, 0, 512, 512); for (let r = 240; r > 30; r -= 40) { g.strokeStyle = (r / 40) % 2 ? "#f2d690" : "#2a5a4a"; g.lineWidth = 12; g.beginPath(); g.ellipse(256, 256, r, r * 0.62, 0, 0, TAU); g.stroke(); }
    const rug = noInk(mesh(new THREE.CircleGeometry(1, 64), std(0xffffff, 1, { map: ct(c) }), 0, 0.006, -1.0, false)); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.9, 1.2, 1); world.add(rug); }

  // ---------------------------------------------------------------- the couch, the blanket
  const COUCH = V(-0.05, 0, -1.95), SEAT = 0.36;
  let couchG; { const cm = std("#3a6a5a", 0.9), g = new THREE.Group(); couchG = g; g.position.copy(COUCH); world.add(g);
    g.add(rbx(2.1, 0.26, 0.8, 0.06, cm, 0, 0.2, 0)); g.add(rbx(2.1, 0.62, 0.22, 0.07, cm, 0, 0.62, -0.32));
    for (const s of [-1, 1]) g.add(rbx(0.2, 0.5, 0.8, 0.07, cm, s * 1.08, 0.38, 0));
    for (const s of [-1, 1]) g.add(rbx(0.96, 0.12, 0.62, 0.05, std("#4a7c6a", 0.9), s * 0.5, SEAT - 0.04, 0.06));
    for (const [x, c, r] of [[-0.78, "#e8c45a", 0.3], [0.8, "#d8504a", -0.25]]) { const p = rbx(0.36, 0.34, 0.1, 0.05, std(c, 0.9), x, 0.6, -0.16); p.rotation.z = r; p.rotation.x = -0.25; g.add(p); }
    for (const x of [-0.95, 0.95]) for (const z of [-0.3, 0.3]) g.add(bx(0.06, 0.08, 0.06, darkWood, x, 0.04, z)); }
  // the blanket over the kids' laps: a red-and-cream plaid throw draped from the seat to the floor
  const blanket = new THREE.Group(); world.add(blanket);
  { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = "#c8323a"; g.fillRect(0, 0, 256, 256); g.globalAlpha = 0.55; g.fillStyle = "#f4e6c8"; for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 18, 256); g.fillRect(0, i, 256, 18); } g.globalAlpha = 0.35; g.fillStyle = "#2a2a3a"; for (let i = 32; i < 256; i += 64) { g.fillRect(i, 0, 6, 256); g.fillRect(0, i, 256, 6); }
    const m = std(0xffffff, 0.95, { map: ct(c, [2, 1]) });
    const top = rbx(1.5, 0.08, 0.36, 0.035, m, 0, SEAT + 0.12, -0.1); blanket.add(top);
    const fall = rbx(1.5, 0.42, 0.07, 0.03, m, 0, SEAT - 0.08, 0.1); fall.rotation.x = 0.12; blanket.add(fall);
    blanket.position.set(COUCH.x, 0, COUCH.z + 0.18); }

  // ---------------------------------------------------------------- the coffee table, the laptop
  const TABLE = V(0, 0.34, -1.2);
  { world.add(rbx(1.2, 0.06, 0.56, 0.02, woodM, TABLE.x, TABLE.y - 0.03, TABLE.z)); for (const x of [-0.52, 0.52]) for (const z of [-0.22, 0.22]) world.add(bx(0.05, TABLE.y - 0.06, 0.05, darkWood, TABLE.x + x, (TABLE.y - 0.06) / 2, TABLE.z + z));
    // a mug of cocoa and a little bowl of popcorn on the table
    const mug = mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.1, 20), std("#f2f0ea", 0.5), TABLE.x + 0.45, TABLE.y + 0.05, TABLE.z + 0.06); world.add(mug);
    { const cf = mesh(new THREE.CircleGeometry(0.04, 20), basic("#6a3a22"), TABLE.x + 0.45, TABLE.y + 0.096, TABLE.z + 0.06); cf.rotation.x = -Math.PI / 2; world.add(cf); }
    const bowl = mesh(new THREE.SphereGeometry(0.09, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2), std("#3a7ad8", 0.5, { side: THREE.DoubleSide }), TABLE.x - 0.45, TABLE.y + 0.09, TABLE.z + 0.04); world.add(bowl);
    for (let i = 0; i < 9; i++) world.add(mesh(new THREE.IcosahedronGeometry(0.022, 0), std("#fff4d8", 0.8), TABLE.x - 0.45 + Math.cos(i * 2.4) * 0.05 * (i % 3) / 2, TABLE.y + 0.07 + (i % 2) * 0.02, TABLE.z + 0.04 + Math.sin(i * 2.4) * 0.05 * (i % 3) / 2, false)); }
  // desk props in front of the laptop, seen only in the game close-ups (deskG): a cocoa mug with marshmallows and a candy
  // cane on the left, a cookie on a napkin and a little wrapped present on the right
  const deskG = new THREE.Group(); deskG.visible = false; world.add(deskG);
  { const T = TABLE.y, Z = TABLE.z - 0.22;
    const mg = mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.085, 22), std("#f4f0ea", 0.5), -0.15, T + 0.0425, Z); deskG.add(mg);
    const band = mesh(new THREE.CylinderGeometry(0.0405, 0.0395, 0.02, 22), std("#d8324a", 0.6), -0.15, T + 0.05, Z, false); deskG.add(band);
    const top = mesh(new THREE.CircleGeometry(0.035, 20), basic("#6a3a22"), -0.15, T + 0.08, Z, false); top.rotation.x = -Math.PI / 2; deskG.add(top);
    for (let i = 0; i < 5; i++) deskG.add(mesh(new THREE.BoxGeometry(0.014, 0.012, 0.014), std("#fffaf2", 0.8), -0.15 + Math.cos(i * 1.3) * 0.018, T + 0.085, Z + Math.sin(i * 1.3) * 0.018, false));
    const hd = mesh(new THREE.TorusGeometry(0.022, 0.007, 8, 16), std("#f4f0ea", 0.5), -0.195, T + 0.045, Z, false); hd.rotation.y = Math.PI / 2; deskG.add(hd);
    { const c = cv(256, 32), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 32); g.fillStyle = "#e0203a"; for (let x = -32; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 14, 0); g.lineTo(x + 30, 32); g.lineTo(x + 16, 32); g.fill(); }
      const cane = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, 0.08, 0), V(0.012, 0.11, 0), V(0.035, 0.115, 0), V(0.05, 0.095, 0)]);
      const cm = mesh(new THREE.TubeGeometry(cane, 40, 0.007, 10), std(0xffffff, 0.4, { map: ct(c, [6, 1]) }), -0.075, T + 0.004, Z - 0.01); cm.material.userData.keep = true; cm.rotation.set(0, 0.5, -1.35); cm.position.y = T + 0.008; deskG.add(cm); }
    const nap = mesh(new THREE.BoxGeometry(0.1, 0.002, 0.1), std("#2f7a4a", 0.8), 0.13, T + 0.001, Z, false); nap.rotation.y = 0.3; deskG.add(nap);
    const ck = mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 20), std("#d89a52", 0.8), 0.12, T + 0.007, Z + 0.005); deskG.add(ck);
    for (let i = 0; i < 5; i++) deskG.add(mesh(new THREE.SphereGeometry(0.006, 6, 5), std("#4a2a18", 0.8), 0.12 + Math.cos(i * 2.1) * 0.02, T + 0.012, Z + 0.005 + Math.sin(i * 2.1) * 0.02, false));
    const gift = rbx(0.06, 0.05, 0.06, 0.004, std("#3a7ad8", 0.6), 0.2, T + 0.025, Z + 0.03); gift.rotation.y = -0.4; deskG.add(gift);
    const rb1 = bx(0.062, 0.052, 0.012, std("#ffd23f", 0.5), 0.2, T + 0.025, Z + 0.03, false); rb1.rotation.y = -0.4; deskG.add(rb1);
    const rb2 = bx(0.012, 0.052, 0.062, std("#ffd23f", 0.5), 0.2, T + 0.025, Z + 0.03, false); rb2.rotation.y = -0.4; deskG.add(rb2); }
  // the laptop: the screen faces the couch (-z). Base 0.44 x 0.3; the lid hinges at the back edge (+z side of the base, the side nearest the couch is the front)
  const lap = new THREE.Group(); lap.position.set(TABLE.x, TABLE.y, TABLE.z + 0.02); lap.rotation.y = Math.PI; world.add(lap);   // local +z = toward the couch
  const LW = 0.46, LD = 0.31;
  const alu = std("#b8bcc8", 0.35, { metalness: 0.3 });
  lap.add(rbx(LW, 0.018, LD, 0.008, alu, 0, 0.009, 0));
  // the keyboard: a canvas of dark keys (the W key and the arrow keys are separate, they press and light up)
  const KB = { x0: -0.19, x1: 0.19, z0: -0.13, z1: 0.04 };   // local (front edge = +z is the palm rest)
  { const c = cv(1024, 460), g = c.getContext("2d"); g.fillStyle = "#c8ccd6"; g.fillRect(0, 0, 1024, 460); g.fillStyle = "#9a9eaa"; g.fillRect(16, 16, 992, 428);
    const rows = [["esc", "1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="], ["tab", "Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P", "[", "]"], ["caps", "A", "S", "D", "F", "G", "H", "J", "K", "L", ";", "'", "ret"], ["shift", "Z", "X", "C", "V", "B", "N", "M", ",", ".", "/", "shift"], ["fn", "ctrl", "alt", "cmd", "", "cmd", "alt"]];
    const kw = 70, gap = 6; rows.forEach((row, r) => { let x = 30 + r * 10; row.forEach((k) => { const w = k === "" ? 300 : ["tab", "caps", "shift", "ret"].includes(k) ? 100 : kw; if (!(k === "W" && r === 1) && k !== "") { g.fillStyle = "#1c1e26"; g.beginPath(); g.roundRect(x, 30 + r * 80, w, 70, 10); g.fill(); g.fillStyle = "#d8dce8"; g.font = "700 26px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(k, x + w / 2, 30 + r * 80 + 36); } x += w + gap; }); });
    // the arrow block (cut out: separate keys), bottom right
    const mat = std(0xffffff, 0.6, { map: ct(c) }); mat.userData.keep = true;
    const kbm = keep(noInk(mesh(new THREE.PlaneGeometry(KB.x1 - KB.x0, KB.z1 - KB.z0), mat, (KB.x0 + KB.x1) / 2, 0.0185, (KB.z0 + KB.z1) / 2, false))); kbm.rotation.x = -Math.PI / 2; lap.add(kbm); }
  // keycap geometry for the live keys (W, and the four arrows); positions match the canvas layout
  const keyAt = (cx, cy, w = 70) => [KB.x0 + (cx / 1024) * (KB.x1 - KB.x0), KB.z0 + (cy / 460) * (KB.z1 - KB.z0), (w / 1024) * (KB.x1 - KB.x0)];
  const mkKey = (label, col, cx, cy, w = 70, h = 70) => { const c = cv(128, 128), g = c.getContext("2d"); g.fillStyle = "#1c1e26"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#ffffff"; g.font = "900 70px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, 64, 68);
    const m = new THREE.MeshStandardMaterial({ map: ct(c), roughness: 0.5, emissive: new THREE.Color(col), emissiveIntensity: 0 }); m.userData.keep = true;
    const [x, z, w2] = keyAt(cx + w / 2, cy + h / 2, w), k = mesh(new RoundedBoxGeometry(w2, 0.008, (h / 460) * (KB.z1 - KB.z0), 2, 0.002), m, x, 0.022, z, false); k.userData.noInk = true; lap.add(k);
    const halo = glowSpr(new THREE.Color(col), 0.09, 0); halo.position.set(x, 0.035, z); lap.add(halo); return { k, m, halo, y0: 0.022 }; };
  const keyW = mkKey("W", "#ff7a1a", 30 + 10 + (100 + 6) + 0 * 76, 30 + 80, 70, 70);
  // arrows: a little inverted T at the right end of the bottom row
  const ax = 30 + 40 + 6 * 76 + 300 + 6 + 10, ay = 30 + 4 * 80;
  const keyUp = mkKey("↑", "#29a8ff", ax + 60, ay - 2, 56, 34), arrows = [["←", ax, ay + 36], ["↓", ax + 60, ay + 36], ["→", ax + 120, ay + 36]].map(([l, x, y]) => mkKey(l, "#29a8ff", x, y, 56, 34));
  // the space bar (a live key too: Penalty Shootout charges and dives on it)
  const keySp = mkKey(" ", "#ffd23f", 30 + 4 * 10 + 4 * 76, 30 + 4 * 80, 300, 70);
  const keyL = arrows[0], keyDn = arrows[1], keyR = arrows[2];
  // trackpad
  lap.add(keep(noInk(mesh(new RoundedBoxGeometry(0.13, 0.002, 0.075, 2, 0.001), std("#aeb2be", 0.3), 0, 0.0185, 0.1, false))));
  // the lid, hinged at the back edge (local z = -LD/2), opened to ~105 degrees
  const lid = new THREE.Group(); lid.position.set(0, 0.018, -LD / 2 + 0.005); lid.rotation.x = -0.26; lap.add(lid);
  lid.add(rbx(LW, 0.3, 0.012, 0.008, alu, 0, 0.15, -0.006));
  const bezel = noInk(mesh(new THREE.PlaneGeometry(LW - 0.01, 0.29), basic("#0c0e14"), 0, 0.15, 0.0005, false)); lid.add(bezel);
  const SCR = { w: 0.42, h: 0.42 * 9 / 16 };
  const scrCanvas = cv(1280, 720), scrTex = ct(scrCanvas); scrTex.anisotropy = 16;
  const scrM = new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }); const screen = noInk(mesh(new THREE.PlaneGeometry(SCR.w, SCR.h), scrM, 0, 0.155, 0.001, false)); screen.userData.keep = true; lid.add(screen);
  const scrGlow = glowSpr(new THREE.Color("#a8c8ff"), 0.9, 0.0); scrGlow.position.set(0, 0.15, 0.05); lid.add(scrGlow);
  // the lid's back (the side the camera sees from the front of the room): a glowing Pulsebox mark
  { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = "#b8bcc8"; g.fillRect(0, 0, 256, 256); g.strokeStyle = "#5a5e6a"; g.lineWidth = 12; g.beginPath(); g.roundRect(88, 70, 80, 80, 18); g.stroke(); g.fillStyle = "#5a5e6a"; g.fillRect(106, 96, 44, 9); g.fillRect(106, 116, 44, 9);
    const back = keep(noInk(mesh(new THREE.PlaneGeometry(0.18, 0.18), std(0xffffff, 0.4, { map: ct(c) }), 0, 0.16, -0.0125, false))); back.rotation.y = Math.PI; lid.add(back); }

  // ---------------------------------------------------------------- the tree, the presents
  const TREE = V(-2.05, 0, -1.75);
  const tree = new THREE.Group(); tree.position.copy(TREE); world.add(tree);
  const bulbs = [], ornaments = [];
  { tree.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 10), darkWood, 0, 0.15, 0));
    tree.add(mesh(new THREE.CylinderGeometry(0.62, 0.66, 0.05, 32), std("#c8323a", 0.9), 0, 0.03, 0, false));   // the tree skirt
    const gm = std("#1f7a4a", 0.8), gm2 = std("#24905a", 0.8);
    [[0.78, 0.8, 0.5], [0.62, 0.72, 0.95], [0.46, 0.64, 1.36], [0.3, 0.52, 1.72]].forEach(([r, h, y], i) => tree.add(mesh(new THREE.ConeGeometry(r, h, 28, 1), i % 2 ? gm2 : gm, 0, y + h / 2 - 0.12, 0)));
    // the star
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.06 : 0.14; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    const star = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), std("#ffd23f", 0.4, { emissive: 0xffc020, emissiveIntensity: 1.2 }), 0, 2.2, -0.02); tree.add(star);
    const sg = glowSpr(new THREE.Color("#ffd870"), 0.9, 0.7); sg.position.set(0, 2.2, 0.05); tree.add(sg);
    // ornaments: glossy balls on the cone surfaces
    const R = rng(11), cols = ["#e8323a", "#ffd23f", "#3a8aff", "#f4f4f8", "#c84ad8", "#ff8a2a"];
    const coneR = (y) => (y < 0.9 ? 0.78 * (1 - (y - 0.38) / 0.8) : y < 1.3 ? 0.62 * (1 - (y - 0.83) / 0.72) : y < 1.65 ? 0.46 * (1 - (y - 1.24) / 0.64) : 0.3 * (1 - (y - 1.6) / 0.52));
    for (let i = 0; i < 26; i++) { const y = 0.45 + R() * 1.3, a = R() * TAU, r = Math.max(0.08, coneR(y) * 0.92); if (Math.sin(a) < -0.5) continue;
      const o = mesh(new THREE.SphereGeometry(0.045 + R() * 0.02, 16, 12), std(cols[i % cols.length], 0.25, { metalness: 0.2 }), Math.cos(a) * r, y, Math.sin(a) * r, false); tree.add(o); ornaments.push(o); }
    // string lights: a spiral of little bulbs
    const LC = ["#ffd890", "#ff5a5a", "#6aff8a", "#5ab0ff", "#ffe84a"];
    for (let i = 0; i < 70; i++) { const u = i / 70, y = 0.4 + u * 1.65, a = u * TAU * 4.2 + 0.5, r = Math.max(0.06, coneR(y) * 0.97); const col = LC[i % LC.length];
      const b = mesh(new THREE.SphereGeometry(0.022, 10, 8), basic(col), Math.cos(a) * r, y, Math.sin(a) * r, false); b.userData.noInk = true; tree.add(b);
      const gs = glowSpr(new THREE.Color(col), 0.16, 0.8); gs.position.copy(b.position); tree.add(gs); bulbs.push({ b, gs, ph: i * 1.7, col: new THREE.Color(col) }); }
  }
  // the ornament the cat knocks off: a big red one on a low branch, on the side facing the couch
  const bigOrn = new THREE.Group(); { const o = mesh(new THREE.SphereGeometry(0.085, 20, 14), std("#e8323a", 0.2, { metalness: 0.25 }), 0, 0, 0, true); bigOrn.add(o); bigOrn.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 10), std("#d8b040", 0.3, { metalness: 0.6 }), 0, 0.09, 0, false));
    const sp = mesh(new THREE.SphereGeometry(0.028, 10, 8), basic("#ffffff"), -0.03, 0.035, 0.06, false); sp.userData.noInk = true; bigOrn.add(sp); }
  const ORN0 = TREE.clone().add(V(0.25, 0.42, 0.72)); bigOrn.position.copy(ORN0); world.add(bigOrn);
  const shards = []; { const R = rng(5); for (let i = 0; i < 9; i++) { const s = mesh(new THREE.TetrahedronGeometry(0.025 + R() * 0.02, 0), std("#e8323a", 0.2, { metalness: 0.2 }), 0, -1, 0, false); s.userData.noInk = true; s.visible = false; world.add(s); shards.push({ s, a: R() * TAU, v: 0.4 + R() * 0.6, sp: R() * 6 }); } }
  // presents under the tree (more in the morning)
  const presents = [], morningPresents = [];
  const present = (w, h, d, col, rib, x, z, ry, morning = false) => { const g = new THREE.Group(); g.add(rbx(w, h, d, 0.012, std(col, 0.7), 0, h / 2, 0)); const rm = std(rib, 0.5);
    g.add(bx(w + 0.006, h + 0.006, 0.04, rm, 0, h / 2, 0, false)); g.add(bx(0.04, h + 0.006, d + 0.006, rm, 0, h / 2, 0, false));
    for (const s of [-1, 1]) { const l = mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 16), rm, s * 0.03, h + 0.025, 0, false); l.rotation.y = Math.PI / 2; l.rotation.x = s * 0.5; g.add(l); }
    g.position.set(TREE.x + x, 0, TREE.z + z); g.rotation.y = ry; world.add(g); (morning ? morningPresents : presents).push(g); return g; };
  present(0.36, 0.26, 0.3, "#d8323a", "#ffd23f", 0.55, 0.45, 0.3); present(0.3, 0.2, 0.3, "#2a8a5a", "#f4f0e8", 0.1, 0.62, -0.2); present(0.26, 0.34, 0.26, "#3a6ad8", "#f4f0e8", -0.45, 0.45, 0.5); present(0.22, 0.16, 0.22, "#ffd23f", "#d8323a", 0.85, 0.15, 0.1);
  present(0.48, 0.38, 0.4, "#9a4ad8", "#ffd23f", 0.4, 0.95, -0.35, true); present(0.3, 0.24, 0.3, "#ff8a2a", "#ffffff", -0.1, 1.0, 0.25, true); present(0.24, 0.2, 0.24, "#e8f0ff", "#3a8aff", 0.95, 0.62, -0.1, true);
  morningPresents.forEach((p) => (p.visible = false));

  // ---------------------------------------------------------------- Santa's cookies and milk, on a little round table by the tree
  const SIDE = V(-1.32, 0.44, -1.05);
  const cookieG = new THREE.Group(); cookieG.position.copy(SIDE); world.add(cookieG);
  const cookies = [], crumbs = [];
  let noteM = null;
  { world.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 28), woodM, SIDE.x, SIDE.y - 0.02, SIDE.z)); world.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, SIDE.y - 0.04, 10), darkWood, SIDE.x, (SIDE.y - 0.04) / 2, SIDE.z)); world.add(mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.03, 20), darkWood, SIDE.x, 0.015, SIDE.z));
    cookieG.add(mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.02, 28), std("#f4f2ec", 0.4), -0.02, 0.01, 0.03));
    { const c = cv(128, 128), g = c.getContext("2d"); g.fillStyle = "#d89a4a"; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.fillStyle = "#4a2a14"; const R = rng(3); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(20 + R() * 88, 20 + R() * 88, 6 + R() * 5, 0, TAU); g.fill(); }
      const m = std(0xffffff, 0.8, { map: ct(c) }); [[-0.06, 0.03, 0.0], [0.03, 0.07, 0.4], [0.0, -0.03, 1.2]].forEach(([x, z, r], i) => { const k = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.014, 20), m, x - 0.02, 0.03 + i * 0.012, z + 0.03); k.rotation.y = r; k.rotation.z = (i - 1) * 0.08; cookieG.add(k); cookies.push(k); }); }
    const R = rng(9); for (let i = 0; i < 14; i++) { const k = mesh(new THREE.IcosahedronGeometry(0.006 + R() * 0.006, 0), std("#c88a3a", 0.9), -0.02 + (R() - 0.5) * 0.18, 0.024, 0.03 + (R() - 0.5) * 0.16, false); k.userData.noInk = true; k.visible = false; cookieG.add(k); crumbs.push(k); }
    const milk = new THREE.Group(); milk.position.set(0.13, 0, -0.06); cookieG.add(milk);
    milk.add(mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.13, 20, 1, true), std("#dfe8f4", 0.1, { transparent: true, opacity: 0.5, side: THREE.DoubleSide }), 0, 0.065, 0, false));
    const milkIn = mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.1, 20), std("#fbfbf6", 0.5), 0, 0.052, 0, false); milk.add(milkIn); cookieG.userData.milk = milkIn;
    // the note (morning): a folded card leaning on the milk glass
    const c = cv(512, 360), g = c.getContext("2d"); g.fillStyle = "#fbf6e6"; g.fillRect(0, 0, 512, 360); g.strokeStyle = "#d84a4a"; g.lineWidth = 14; g.strokeRect(12, 12, 488, 336);
    g.fillStyle = "#c8323a"; g.font = "400 76px 'Permanent Marker', cursive"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NICE SHOT,", 256, 120); g.fillText("FINN!", 256, 210); g.font = "400 64px 'Permanent Marker', cursive"; g.fillStyle = "#2a3a6a"; g.fillText("- S.", 360, 296);
    noteM = std(0xffffff, 0.8, { map: ct(c) }); noteM.userData.keep = true;
    const note = keep(noInk(mesh(new THREE.BoxGeometry(0.2, 0.14, 0.004), noteM, 0.02, 0.085, 0.09, false))); note.rotation.x = -0.32; note.rotation.y = 0.15; note.visible = false; cookieG.add(note); cookieG.userData.note = note; }

  // ---------------------------------------------------------------- the clock (above the couch); the film sets the hands
  const CLOCK = V(-0.05, 1.95, Z0 + 0.03);
  const clockG = new THREE.Group(); clockG.position.copy(CLOCK); world.add(clockG);
  const hands = {};
  { const c = cv(512, 512), g = c.getContext("2d"); g.fillStyle = "#fbf4e2"; g.beginPath(); g.arc(256, 256, 250, 0, TAU); g.fill(); g.fillStyle = "#2a2030"; g.font = "800 64px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU; g.fillText(String(i), 256 + Math.sin(a) * 190, 260 - Math.cos(a) * 190); }
    for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r0 = i % 5 ? 232 : 222; g.lineWidth = i % 5 ? 3 : 7; g.strokeStyle = "#2a2030"; g.beginPath(); g.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); g.lineTo(256 + Math.sin(a) * 244, 256 - Math.cos(a) * 244); g.stroke(); }
    const m = std(0xffffff, 0.6, { map: ct(c) }); m.userData.keep = true;
    clockG.add(keep(noInk(mesh(new THREE.CircleGeometry(0.24, 48), m, 0, 0, 0.03, false))));
    clockG.add(mesh(new THREE.TorusGeometry(0.25, 0.03, 10, 48), std("#c8323a", 0.5), 0, 0, 0.03, false));
    // a sprig of holly on top
    for (const s of [-1, 1]) { const l = mesh(new THREE.SphereGeometry(0.05, 10, 8), std("#2a8a4a", 0.7), s * 0.05, 0.27, 0.05, false); l.scale.set(1.4, 0.6, 0.4); l.rotation.z = s * 0.5; clockG.add(l); }
    for (const [x, y] of [[0, 0.29], [0.025, 0.26], [-0.025, 0.26]]) clockG.add(mesh(new THREE.SphereGeometry(0.018, 10, 8), std("#e8323a", 0.4), x, y, 0.08, false));
    const hm = std("#1d1b24", 0.5);
    const mkHand = (len, w, z) => { const p = new THREE.Group(); p.position.z = z; const b = mesh(new THREE.BoxGeometry(w, len, 0.008), hm, 0, len / 2 - 0.02, 0, false); b.userData.noInk = true; p.add(b); clockG.add(p); return p; };
    hands.h = mkHand(0.13, 0.024, 0.045); hands.m = mkHand(0.19, 0.016, 0.052);
    { const pin = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12), hm, 0, 0, 0.055, false); pin.rotation.x = Math.PI / 2; clockG.add(pin); } }

  // ---------------------------------------------------------------- the fireplace (front wall), stockings, a garland of lights
  const FIRE = V(0.2, 0, Z1 - 0.12);
  const flames = [];
  { const brick = (() => { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = "#b8564a"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#e8d6c8"; for (let y = 0; y < 256; y += 32) { g.fillRect(0, y, 256, 4); for (let x = (y / 32) % 2 ? 0 : 32; x < 256; x += 64) g.fillRect(x, y, 4, 32); } return std(0xffffff, 0.85, { map: ct(c, [2, 2]) }); })();
    world.add(bx(0.32, 1.1, 0.3, brick, FIRE.x - 0.62, 0.55, FIRE.z)); world.add(bx(0.32, 1.1, 0.3, brick, FIRE.x + 0.62, 0.55, FIRE.z)); world.add(bx(1.56, 0.36, 0.3, brick, FIRE.x, 0.92, FIRE.z));
    world.add(bx(1.8, 0.08, 0.42, trimM, FIRE.x, 1.14, FIRE.z - 0.04));
    world.add(noInk(bx(0.92, 0.74, 0.04, basic("#120806"), FIRE.x, 0.37, FIRE.z + 0.12, false)));
    world.add(bx(1.7, 0.04, 0.5, std("#7a4a3a", 0.8), FIRE.x, 0.02, FIRE.z - 0.18, false));
    for (const [x, r] of [[-0.15, 0.3], [0.12, -0.25]]) { const l = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), darkWood, FIRE.x + x, 0.1, FIRE.z, false); l.rotation.z = Math.PI / 2; l.rotation.y = r; world.add(l); }
    for (let i = 0; i < 3; i++) { const f = mesh(new THREE.ConeGeometry(0.09 - i * 0.02, 0.32 - i * 0.07, 12), basic(["#ff7a1a", "#ffb02a", "#fff0a0"][i]), FIRE.x + (i - 1) * 0.06, 0.28, FIRE.z - 0.02 - i * 0.01, false); f.userData.noInk = true; world.add(f); flames.push(f); }
    const fg = glowSpr(new THREE.Color("#ff8a30"), 1.2, 0.6); fg.position.set(FIRE.x, 0.35, FIRE.z - 0.15); world.add(fg); flames.push(fg);
    // stockings
    [["#d8323a", -0.55], ["#2a8a5a", 0], ["#3a6ad8", 0.55]].forEach(([c, x], i) => { const s = new THREE.Group(); s.position.set(FIRE.x + x, 1.08, FIRE.z - 0.26); world.add(s);
      s.add(rbx(0.14, 0.3, 0.06, 0.03, std(c, 0.9), 0, -0.15, 0)); s.add(rbx(0.2, 0.09, 0.06, 0.03, std(c, 0.9), 0.04, -0.3, 0)); s.add(rbx(0.18, 0.07, 0.075, 0.03, std("#f6f2ea", 0.95), 0, -0.01, 0)); });
    // garland on the mantel with lights
    for (let i = 0; i < 18; i++) { const x = FIRE.x - 0.85 + i * 0.1, y = 1.19 + Math.sin(i * 1.3) * 0.015; const lf = mesh(new THREE.SphereGeometry(0.05, 8, 6), std("#1f7a4a", 0.8), x, y, FIRE.z - 0.18, false); lf.scale.set(1.3, 0.7, 0.9); world.add(lf);
      if (i % 2) { const col = ["#ffd890", "#ff5a5a", "#6aff8a", "#5ab0ff"][(i >> 1) % 4], b = mesh(new THREE.SphereGeometry(0.018, 8, 6), basic(col), x, y - 0.03, FIRE.z - 0.24, false); b.userData.noInk = true; world.add(b); const gs = glowSpr(new THREE.Color(col), 0.14, 0.8); gs.position.copy(b.position); world.add(gs); bulbs.push({ b, gs, ph: i * 2.3, col: new THREE.Color(col) }); } }
  }
  // lights round the window frame
  { const fx = (WO.x0 + WO.x1) / 2, n = 22; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = WO.x0 - 0.06 + u * (WO.x1 - WO.x0 + 0.12), y = WO.y1 + 0.12 - Math.sin(u * Math.PI) * 0.06, col = ["#ffd890", "#ff5a5a", "#6aff8a", "#5ab0ff"][i % 4];
      const b = mesh(new THREE.SphereGeometry(0.02, 8, 6), basic(col), x, y, Z0 + 0.1, false); b.userData.noInk = true; world.add(b); const gs = glowSpr(new THREE.Color(col), 0.15, 0.8); gs.position.copy(b.position); world.add(gs); bulbs.push({ b, gs, ph: i * 1.1, col: new THREE.Color(col) }); } }
  // a bookshelf by the window and a floor lamp (off) on the right, a picture
  { world.add(bx(0.7, 1.5, 0.3, darkWood, 2.55, 0.75, -2.35)); const BC = ["#d8323a", "#3a6ad8", "#ffd23f", "#2a8a5a", "#9a4ad8", "#ff8a2a"]; for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) world.add(bx(0.07, 0.24 + (i % 3) * 0.03, 0.2, std(BC[(i + r) % 6], 0.8), 2.32 + i * 0.09, 0.28 + r * 0.46, -2.3));
    const pc = cv(256, 200), g = pc.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, "#8ac6ff"); gr.addColorStop(1, "#f0f6ff"); g.fillStyle = gr; g.fillRect(0, 0, 256, 200); g.fillStyle = "#f8fbff"; g.fillRect(0, 140, 256, 60); g.fillStyle = "#2a6a4a"; for (const x of [50, 120, 190]) { g.beginPath(); g.moveTo(x, 50); g.lineTo(x - 30, 150); g.lineTo(x + 30, 150); g.fill(); }
    world.add(bx(0.62, 0.5, 0.03, darkWood, -1.45, 1.75, Z0 + 0.02)); const pm = std(0xffffff, 0.7, { map: ct(pc) }); pm.userData.keep = true; world.add(keep(noInk(mesh(new THREE.PlaneGeometry(0.54, 0.42), pm, -1.45, 1.75, Z0 + 0.04, false)))); }

  // ---------------------------------------------------------------- outside the window: the snowy street, the moon, falling snow
  const out = new THREE.Group(); world.add(out);
  const outC = cv(2048, 1024), outT = ct(outC);
  const outM = basic(0xffffff, { map: outT, fog: false }); const backdrop = noInk(mesh(new THREE.PlaneGeometry(16, 8), outM, 1.6, 2.4, -8.5, false)); out.add(backdrop);
  const MOONP = V(3.8, 2.9, -8.4);   // the moon's place on the backdrop (where the sleigh crosses)
  function paintOutside(mood) {
    const g = outC.getContext("2d"), W = 2048, H = 1024, night = mood === "night", R = rng(4);
    const gr = g.createLinearGradient(0, 0, 0, H * 0.75); if (night) { gr.addColorStop(0, "#0e1844"); gr.addColorStop(0.6, "#22357a"); gr.addColorStop(1, "#3a52a0"); } else { gr.addColorStop(0, "#5aa0e8"); gr.addColorStop(0.6, "#a8d4f8"); gr.addColorStop(1, "#fff0d8"); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (night) { for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.6})`; g.beginPath(); g.arc(R() * W, R() * H * 0.55, 1 + R() * 2.2, 0, TAU); g.fill(); }
      const mx = (MOONP.x - 1.6 + 8) / 16 * W, my = (1 - (MOONP.y - 2.4 + 4) / 8) * H; const mg = g.createRadialGradient(mx, my, 0, mx, my, 220); mg.addColorStop(0, "rgba(220,230,255,.9)"); mg.addColorStop(0.3, "rgba(180,200,255,.35)"); mg.addColorStop(1, "rgba(150,170,255,0)"); g.fillStyle = mg; g.fillRect(mx - 220, my - 220, 440, 440);
      g.fillStyle = "#fbf8ea"; g.beginPath(); g.arc(mx, my, 78, 0, TAU); g.fill(); g.fillStyle = "rgba(200,200,220,.5)"; for (const [dx, dy, r] of [[-20, -15, 14], [25, 10, 10], [-5, 30, 8]]) { g.beginPath(); g.arc(mx + dx, my + dy, r, 0, TAU); g.fill(); } }
    else { const sx = W * 0.2, sy = H * 0.2, sg = g.createRadialGradient(sx, sy, 0, sx, sy, 300); sg.addColorStop(0, "rgba(255,250,220,1)"); sg.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = sg; g.fillRect(sx - 300, sy - 300, 600, 600); }
    // snowy hills, pines, the houses across the street (lit windows at night), the snowy street
    g.fillStyle = night ? "#5a6eb0" : "#e6f0ff"; g.beginPath(); g.moveTo(0, H * 0.62); for (let x = 0; x <= W; x += 64) g.lineTo(x, H * 0.6 - Math.sin(x * 0.004) * 40 - Math.sin(x * 0.011) * 18); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    for (let i = 0; i < 18; i++) { const x = R() * W, y = H * (0.58 + R() * 0.06), h = 60 + R() * 70; g.fillStyle = night ? "#1a3048" : "#2a6a4a"; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.35, y); g.lineTo(x + h * 0.35, y); g.fill(); g.fillStyle = night ? "#d8e4ff" : "#ffffff"; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - h * 0.12, y - h * 0.62); g.lineTo(x + h * 0.12, y - h * 0.62); g.fill(); }
    for (const [x, w, h, c] of [[250, 300, 200, "#7a4a5a"], [700, 340, 230, "#4a5a8a"], [1250, 300, 210, "#8a5a3a"], [1700, 320, 220, "#5a7a6a"]]) { const y = H * 0.74;
      g.fillStyle = night ? c : c; g.globalAlpha = night ? 0.75 : 1; g.fillRect(x - w / 2, y - h, w, h); g.globalAlpha = 1;
      g.fillStyle = night ? "#e8eeff" : "#ffffff"; g.beginPath(); g.moveTo(x - w / 2 - 30, y - h + 6); g.lineTo(x, y - h - 110); g.lineTo(x + w / 2 + 30, y - h + 6); g.fill();
      for (const dx of [-80, 80]) { g.fillStyle = night ? "#ffd27a" : "#9ac8f0"; g.fillRect(x + dx - 34, y - h + 60, 68, 60); g.fillStyle = night ? "rgba(255,210,122,.25)" : "rgba(0,0,0,0)"; g.fillRect(x + dx - 50, y - h + 44, 100, 92); }
      if (night) for (let i = 0; i < 12; i++) { g.fillStyle = ["#ff5a5a", "#6aff8a", "#ffd890", "#5ab0ff"][i % 4]; g.beginPath(); g.arc(x - w / 2 - 20 + i * (w + 40) / 11, y - h + 4 + Math.sin(i) * 4, 5, 0, TAU); g.fill(); } }
    g.fillStyle = night ? "#8a9ad8" : "#ffffff"; g.fillRect(0, H * 0.74, W, H * 0.26); g.fillStyle = night ? "#7080c0" : "#dfe8f8"; g.fillRect(0, H * 0.8, W, 30);
    outT.needsUpdate = true;
  }
  paintOutside("night");
  // the sleigh: a tiny silhouette (reindeer and sleigh) that crosses the moon at midnight
  const sleigh = (() => { const c = cv(512, 160), g = c.getContext("2d"); g.fillStyle = "#0e1430"; g.strokeStyle = "#0e1430"; g.lineWidth = 5;
    for (let i = 0; i < 4; i++) { const x = 40 + i * 70, y = 60 + i * -6; g.beginPath(); g.ellipse(x, y, 24, 10, -0.1, 0, TAU); g.fill(); g.beginPath(); g.arc(x + 26, y - 14, 7, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + 26, y - 20); g.lineTo(x + 20, y - 34); g.moveTo(x + 28, y - 20); g.lineTo(x + 36, y - 34); g.stroke();
      for (const lx of [-12, -4, 8, 16]) { g.beginPath(); g.moveTo(x + lx, y + 6); g.lineTo(x + lx + (lx % 8 ? 6 : -6), y + 24); g.stroke(); } }
    g.beginPath(); g.moveTo(300, 50); g.lineTo(330, 50); g.stroke(); g.beginPath(); g.moveTo(330, 40); g.lineTo(440, 40); g.quadraticCurveTo(470, 40, 470, 70); g.lineTo(460, 95); g.lineTo(350, 95); g.quadraticCurveTo(330, 80, 330, 40); g.fill();
    g.beginPath(); g.moveTo(330, 112); g.lineTo(470, 112); g.quadraticCurveTo(500, 112, 500, 92); g.stroke(); g.beginPath(); g.arc(400, 30, 18, 0, TAU); g.fill(); g.beginPath(); g.ellipse(445, 28, 22, 26, 0, 0, TAU); g.fill();
    const m = noInk(mesh(new THREE.PlaneGeometry(1.2, 0.375), basic(0xffffff, { map: ct(c), transparent: true, fog: false, depthWrite: false }), 0, 0, -8.3, false)); m.visible = false; out.add(m); return m; })();
  // a clump of snow sliding off the roof past the window (the thump)
  const clump = new THREE.Group(); { const m = std("#f4f8ff", 0.9); for (let i = 0; i < 7; i++) { const s = mesh(new THREE.IcosahedronGeometry(0.07 + (i % 3) * 0.03, 1), m, (i - 3) * 0.08, Math.sin(i * 2) * 0.05, Math.cos(i * 3) * 0.05, false); s.userData.noInk = true; clump.add(s); } clump.visible = false; world.add(clump); }
  // falling snow, outside the glass (a box behind the window)
  const SN = 700, sp = new Float32Array(SN * 3), sseed = []; { const R = rng(21); for (let i = 0; i < SN; i++) { sseed.push([R() * 7 - 2, R() * 5, -2.75 - R() * 5, 0.25 + R() * 0.35, R() * TAU]); } }
  const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.045, map: GLOW, color: 0xeef4ff, transparent: true, depthWrite: false, fog: false })); snow.userData.noAO = true; out.add(snow);

  // ---------------------------------------------------------------- the cat: an orange tabby with a red collar and a bell
  const cat = new THREE.Group(); world.add(cat);
  const catP = {};
  { const fur = std("#f0903a", 0.85), dark = std("#c8662a", 0.85), white = std("#fbf4ea", 0.85);
    const body = mesh(new THREE.SphereGeometry(0.15, 20, 14), fur, 0, 0.16, 0); body.scale.set(1.5, 0.9, 0.95); cat.add(body);
    for (let i = 0; i < 3; i++) { const st = mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 20, Math.PI), dark, -0.1 + i * 0.1, 0.17, 0, false); st.rotation.y = Math.PI / 2; st.scale.set(1, 1.05, 1.2); st.userData.noInk = true; cat.add(st); }
    const head = new THREE.Group(); head.position.set(0.22, 0.28, 0); cat.add(head); catP.head = head;
    head.add(mesh(new THREE.SphereGeometry(0.105, 20, 14), fur, 0, 0, 0)); const muz = mesh(new THREE.SphereGeometry(0.05, 14, 10), white, 0.075, -0.03, 0, false); muz.scale.set(0.7, 0.8, 1.2); head.add(muz);
    for (const s of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.04, 0.07, 4), fur, 0.0, 0.1, s * 0.055); ear.rotation.x = s * -0.25; head.add(ear);
      const eye = mesh(new THREE.SphereGeometry(0.022, 12, 10), basic("#fdfbe8"), 0.085, 0.02, s * 0.04, false); eye.userData.noInk = true; head.add(eye); const pu = mesh(new THREE.SphereGeometry(0.012, 10, 8), basic("#141018"), 0.103, 0.02, s * 0.04, false); pu.scale.set(0.6, 1.4, 0.6); pu.userData.noInk = true; head.add(pu); catP["eye" + s] = eye; }
    head.add(mesh(new THREE.SphereGeometry(0.012, 8, 6), basic("#e87a8a"), 0.11, -0.012, 0, false));
    const collar = mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), std("#d8323a", 0.5), 0.17, 0.22, 0, false); collar.rotation.y = Math.PI / 2; collar.rotation.x = 0.4; cat.add(collar);
    const bell = mesh(new THREE.SphereGeometry(0.022, 12, 10), std("#ffd23f", 0.25, { metalness: 0.7, emissive: 0x403000, emissiveIntensity: 0.5 }), 0.24, 0.17, 0, false); cat.add(bell); catP.bell = bell;
    const tail = new THREE.Group(); tail.position.set(-0.2, 0.2, 0); cat.add(tail); catP.tail = tail;
    const tc = new THREE.CatmullRomCurve3([V(0, 0, 0), V(-0.08, 0.08, 0), V(-0.1, 0.2, 0), V(-0.04, 0.28, 0)]); tail.add(mesh(new THREE.TubeGeometry(tc, 16, 0.025, 8), fur, 0, 0, 0));
    const legs = []; for (const [x, z] of [[0.12, 0.06], [0.12, -0.06], [-0.12, 0.06], [-0.12, -0.06]]) { const l = new THREE.Group(); l.position.set(x, 0.1, z); cat.add(l); l.add(mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.12, 8), fur, 0, -0.05, 0)); l.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), white, 0.01, -0.1, 0, false)); legs.push(l); }
    catP.legs = legs; }
  // pose the cat: pos, heading (radians, 0 = facing +x), o: { walk, look, paw (0..1 the front paw up), sit, sleep, tail }
  function poseCat(pos, head = 0, o = {}) { cat.visible = o.visible ?? true; cat.position.copy(pos); cat.rotation.set(0, head, 0); const w = o.walk || 0;
    catP.legs.forEach((l, i) => { l.rotation.z = Math.sin(w * TAU + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5 * (o.walk != null ? 1 : 0); });
    if (o.paw) { catP.legs[0].rotation.z = 1.4 * o.paw; catP.legs[0].position.y = 0.1 + 0.06 * o.paw; } else catP.legs[0].position.y = 0.1;
    catP.head.rotation.set(o.tilt || 0, o.look || 0, o.nod || 0); catP.tail.rotation.z = Math.sin((o.t || 0) * 3) * 0.25 + (o.tail || 0);
    const sl = o.sleep ? 0.25 : 1; [catP["eye-1"], catP["eye1"]].forEach((e) => e.scale.set(1, sl, 1));
    cat.scale.setScalar(o.scale || 1); }
  poseCat(V(1.4, 0, -0.4), 2.5, { visible: false });

  // ---------------------------------------------------------------- the kids' hands for the keyboard close-ups (pyjama sleeves, round hands)
  // a pyjama sleeve (Hazel: red with white dots; Finn: blue with pale stripes), a short cuff, a round kid's hand with a thumb,
  // the pointing finger and two curled fingertips
  const pj = (col, pat, patC) => { const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.fillStyle = patC;
    if (pat === "dots") for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(32 + x * 64 + (y % 2) * 32, 32 + y * 64, 11, 0, TAU); g.fill(); }
    else for (let y = 0; y < 4; y++) g.fillRect(0, 18 + y * 64, 256, 22);
    const m = std(0xffffff, 0.85, { map: ct(c, [2, 2]) }); m.userData.keep = true; return m; };
  const SKIN = "#f4d2b4";
  const mkArm = (col, pat, patC) => { const g = new THREE.Group();
    const sl = mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.3, 18), pj(col, pat, patC), 0, 0, 0.17, false); sl.rotation.x = Math.PI / 2; g.add(sl);
    const cuff = mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.022, 18), std(col, 0.8), 0, 0, 0.022, false); cuff.rotation.x = Math.PI / 2; g.add(cuff);
    const hand = mesh(new THREE.SphereGeometry(0.03, 18, 14), std(SKIN, 0.6), 0, -0.004, -0.012); hand.scale.set(1.15, 0.72, 1.25); g.add(hand);
    const thumb = new THREE.Group(); thumb.position.set(0.026, -0.006, -0.012); g.add(thumb); const th = mesh(new THREE.CapsuleGeometry(0.0095, 0.022, 4, 10), std(SKIN, 0.6), 0, 0, -0.012, false); th.rotation.x = Math.PI / 2; thumb.rotation.y = -0.6; thumb.add(th);
    for (const x of [-0.016, -0.004]) { const k = mesh(new THREE.SphereGeometry(0.0095, 12, 10), std(SKIN, 0.6), x - 0.004, -0.013, -0.042, false); g.add(k); }
    const finger = new THREE.Group(); finger.position.set(0.01, -0.008, -0.04); g.add(finger); const f = mesh(new THREE.CapsuleGeometry(0.0095, 0.03, 4, 10), std(SKIN, 0.6), 0, 0, -0.018, false); f.rotation.x = Math.PI / 2; finger.add(f);
    g.userData.finger = finger; g.userData.thumb = thumb; g.visible = false; lap.add(g); return g; };
  const armH = mkArm("#d8324a", "dots", "#ffe8ec"), armF = mkArm("#3a7ad8", "stripes", "#cfe4ff"), armH2 = mkArm("#d8324a", "dots", "#ffe8ec"), armF2 = mkArm("#3a7ad8", "stripes", "#cfe4ff");

  // ---------------------------------------------------------------- state
  let mood = "night";
  function setMood(m) {
    mood = m; const night = m === "night"; paintOutside(m);
    hemi.color.set(night ? 0x8a96e8 : 0xfff0e0); hemi.groundColor.set(night ? 0x3a2a40 : 0x8a6a50); hemi.intensity = night ? 0.72 : 1.3; amb.color.set(night ? 0x8a84c8 : 0xfff4e8); amb.intensity = night ? 0.3 : 0.5;
    moon.intensity = night ? 1.5 : 0; sun.intensity = night ? 0 : 3.2; key.intensity = night ? 7 : 3; fireL.intensity = night ? 5 : 1.5; treeL.intensity = night ? 7 : 3;
    scene.background.set(night ? 0x0c1230 : 0xa8d0f8); snow.material.color.set(night ? 0xeef4ff : 0xffffff);
    flames.forEach((f) => (f.visible = night)); morningPresents.forEach((p) => (p.visible = !night));
  }
  function setClock(h, m) { const mm = h * 60 + m; hands.m.rotation.z = -(mm % 60) / 60 * TAU; hands.h.rotation.z = -((mm / 60) % 12) / 12 * TAU; }
  setClock(23, 0);
  let lapOn = 1;
  function setScreen(draw, glow = 1) { if (draw) { const g = scrCanvas.getContext("2d"); g.save(); draw(g); g.restore(); scrTex.needsUpdate = true; } lapOn = glow; lapL.intensity = 2.6 * glow; scrGlow.material.opacity = 0.18 * glow; scrM.color.setScalar(Math.max(0.05, glow)); }
  // keys: w, up in 0..1 (pressed)
  function setKeys(w = 0, up = 0) { for (const [K, v] of [[keyW, w], [keyUp, up]]) { K.k.position.y = K.y0 - 0.004 * v; K.m.emissiveIntensity = 1.6 * v; K.halo.material.opacity = 0.9 * v; } }
  setKeys(0, 0);
  // hands on the keys: w, up = how far down each finger is; vis
  function setHands(vis, w = 0, up = 0) { armH.visible = !!vis && vis !== "f"; armF.visible = !!vis; armH2.visible = armF2.visible = false; if (!vis) return;
    const kw = keyW.k.position, ku = keyUp.k.position;
    armH.position.set(kw.x, 0.075 - 0.025 * w, kw.z + 0.075); armH.rotation.set(-0.5 - 0.12 * w, -0.25, 0); armH.userData.finger.rotation.x = -0.5 - 0.35 * w;
    armF.position.set(ku.x, 0.075 - 0.025 * up, ku.z + 0.075); armF.rotation.set(-0.5 - 0.12 * up, 0.2, 0); armF.userData.finger.rotation.x = -0.5 - 0.35 * up; }
  // Penalty Shootout's keys: { sp, l, r, u, d } in 0..1 (pressed)
  const PK = () => ({ sp: keySp, l: keyL, r: keyR, u: keyUp, d: keyDn });
  function setPKeys(o = {}) { for (const [n, K] of Object.entries(PK())) { const v = o[n] || 0; K.k.position.y = K.y0 - 0.004 * v; K.m.emissiveIntensity = 1.6 * v; K.halo.material.opacity = 0.9 * v; } }
  // hands on those keys: a list of { c: "h" | "f", key: "sp" | "l" | "r" | "u" | "d", p (0..1, how far the finger is down), dx, dz }
  function setArms(list = []) { const pool = { h: [armH, armH2], f: [armF, armF2] }, used = { h: 0, f: 0 }; for (const a of [armH, armH2, armF, armF2]) a.visible = false;
    for (const o of list) { const A = pool[o.c][used[o.c]++]; if (!A) continue; const kp = PK()[o.key].k.position, p = o.p || 0; A.visible = true;
      A.position.set(kp.x + (o.dx || 0), 0.07 - 0.025 * p, kp.z + 0.03 + (o.dz || 0)); A.rotation.set(-0.5 - 0.12 * p, o.c === "h" ? -0.25 : 0.2, 0); A.userData.finger.rotation.x = -0.5 - 0.35 * p; A.scale.x = o.mirror ? -1 : 1; } }
  function setCookies(n, crumbsOn = false, note = false, milk = 1) { cookies.forEach((k, i) => (k.visible = i < n)); crumbs.forEach((k) => (k.visible = crumbsOn)); cookieG.userData.note.visible = note; const mi = cookieG.userData.milk; mi.visible = milk > 0.02; mi.scale.y = Math.max(0.02, milk); mi.position.y = 0.052 * Math.max(0.02, milk); }
  setCookies(3);
  // the ornament: k 0 = on the branch, then swatted, falls (k 0..1), smashes (shards scatter)
  function setOrnament(k, t = 0) {
    if (k <= 0) { bigOrn.visible = true; bigOrn.position.copy(ORN0); bigOrn.rotation.set(0, 0, Math.sin(t * 2) * 0.05); shards.forEach((s) => (s.s.visible = false)); return; }
    const fall = clamp(k / 0.55), land = V(ORN0.x + 0.35, 0.08, ORN0.z + 0.35);
    if (k < 0.55) { bigOrn.visible = true; bigOrn.position.set(lerp(ORN0.x, land.x, fall), ORN0.y + 0.15 * fall - (ORN0.y - 0.08 + 0.15) * fall * fall, lerp(ORN0.z, land.z, fall)); bigOrn.rotation.z = fall * 4; shards.forEach((s) => (s.s.visible = false)); return; }
    bigOrn.visible = false; const a = (k - 0.55) * 1.2;
    shards.forEach((s) => { s.s.visible = true; const d = Math.min(1, a * 3) * s.v * 0.45; s.s.position.set(land.x + Math.cos(s.a) * d, Math.max(0.012, 0.03 + 0.25 * Math.sin(Math.min(1, a * 3) * Math.PI) * s.v * 0.5), land.z + Math.sin(s.a) * d); s.s.rotation.set(s.sp * Math.min(1, a * 3), s.a, 0); });
  }
  // the thump: a clump of snow falls past the window (k 0..1)
  function setClump(k) { clump.visible = k > 0 && k < 1; if (!clump.visible) return; clump.position.set(1.45 + 0.1 * k, 2.9 - 3.2 * k * k, Z0 - 0.45); clump.rotation.set(k * 3, k * 2, 0); }
  function setSleigh(k) { sleigh.visible = k > 0 && k < 1; if (!sleigh.visible) return; sleigh.position.set(lerp(MOONP.x - 2.9, MOONP.x - 0.3, k), MOONP.y - 0.3 + 0.4 * k, -8.3); }
  function tick(t) {
    for (const b of bulbs) { const tw = 0.65 + 0.35 * Math.sin(t * 2.2 + b.ph) * Math.sin(t * 0.9 + b.ph * 0.37); b.gs.material.opacity = (mood === "night" ? 0.85 : 0.35) * tw; b.b.material.color.copy(b.col).multiplyScalar(0.7 + 0.5 * tw); }
    for (let i = 0; i < SN; i++) { const s = sseed[i], y = ((s[1] - t * s[3]) % 5 + 5) % 5; sp[i * 3] = s[0] + Math.sin(t * 0.8 + s[4]) * 0.15; sp[i * 3 + 1] = y - 0.2; sp[i * 3 + 2] = s[2]; }
    sgeo.attributes.position.needsUpdate = true;
    flames.forEach((f, i) => { if (f.isSprite) f.material.opacity = 0.5 + 0.15 * Math.sin(t * 9 + i); else f.scale.set(1, 0.85 + 0.25 * Math.sin(t * (11 + i * 3) + i), 1); });
    treeL.intensity = (mood === "night" ? 7 : 3) * (0.92 + 0.08 * Math.sin(t * 3.1)); fireL.intensity = (mood === "night" ? 5 : 1.5) * (0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3));
  }
  const set = { scene, camera, exposure: 1.05, bloom: { strength: 0.55, radius: 0.55, threshold: 0.82 }, post: {}, sunDir };
  setMood("night");
  return { ...set, set, world, hemi, amb, moon, sun, treeL, fireL, lapL, key, COUCH, SEAT, TABLE, TREE, SIDE, CLOCK, FIRE, WO, Z0, Z1, lap, lid, screen, deskG, keyW, keyUp, keySp, keyL, keyR, keyDn, cookieG, bigOrn, ORN0, cat, poseCat, tree, couchG, blanket,
    setMood, setClock, setScreen, setKeys, setPKeys, setArms, setHands, setCookies, setOrnament, setClump, setSleigh, tick, scrCanvas, get mood() { return mood; } };
}
