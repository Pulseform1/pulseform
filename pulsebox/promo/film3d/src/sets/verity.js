// VERITY: the world of "Last Floor" (Still Here), built for the clean toon look (celShade). Floor one of the building
// (the game's first floors are "Ward B": tiled hospital walls and a lino floor): one long corridor, mint tiles and a
// teal wainscot, orange ward doors, a bank of green lockers (one of them hollow, with slats, to hide in), dead strip
// lights and the game's red emergency lamps, a gurney, scattered papers, the fuses (gold, glowing), and at the far end
// the elevator: steel doors that slide, a lamp over them (red with no power, green with power), a floor number, and
// the car behind them with its own warm light. Floor three ("The Old School Wing": wood floor, warm walls) is the
// same corridor re-dressed (setTheme). Far off to the side, the elevator shaft going down into the dark, for the thing
// that gets up at the bottom of it.
// The monsters are built here too, before celShade, so they get the ink outline: the Hollow (tall, solid, dark, long
// arms past its knees, hair over the face, a jaw that drops open, glowing white pinprick eyes) and a doll (porcelain
// face, black eyes with a red glint, a dark red dress). Both are posable rigs.
// Ground is y = 0; the corridor runs along -z from the back wall (z = 7) to the elevator wall (z = -23).
import * as THREE from "three";
import { V, clamp, lerp, rng, beam } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.8, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (color, x = {}) => new THREE.MeshBasicMaterial({ color, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, cast = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m; };
const ad = (p, o) => { p.add(o); return o; };
const cv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ct = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
let GLOW = null;
const glowT = () => { if (GLOW) return GLOW; const c = cv(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.22, "rgba(255,255,255,.55)"); gr.addColorStop(0.5, "rgba(255,255,255,.16)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); GLOW = ct(c); return GLOW; };
const glowSprite = (col, s, op = 1) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); sp.scale.set(s, s, 1); sp.userData.noAO = true; return sp; };

export const HW = 1.7, CH = 2.9, ZB = 7, ZE = -23, LEN = ZB - ZE, ZM = (ZB + ZE) / 2;

// ---------------------------------------------------------------- painted textures for the two themes
function floorTex(theme) {
  const c = cv(512, 512), g = c.getContext("2d"), r = rng(theme === "ward" ? 5 : 9);
  if (theme === "ward") { const T = 128; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = (i + j) % 2 ? "#4fb8a6" : "#efe6cc"; g.fillRect(i * T, j * T, T, T); }
    g.strokeStyle = "rgba(20,50,60,.35)"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * T, 0); g.lineTo(i * T, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * T); g.lineTo(512, i * T); g.stroke(); } }
  else { for (let j = 0; j < 8; j++) { const off = r() * 512; g.fillStyle = j % 2 ? "#c07a3e" : "#ad6a34"; g.fillRect(0, j * 64, 512, 64); g.fillStyle = "rgba(60,30,10,.5)"; g.fillRect(0, j * 64, 512, 3); g.fillRect(off % 512, j * 64, 4, 64); g.fillRect((off + 256) % 512, j * 64, 4, 64);
      for (let k = 0; k < 6; k++) { g.strokeStyle = "rgba(255,220,170,.12)"; g.lineWidth = 2; g.beginPath(); const y = j * 64 + 10 + r() * 44; g.moveTo(0, y); g.bezierCurveTo(170, y + r() * 8 - 4, 340, y + r() * 8 - 4, 512, y); g.stroke(); } } }
  for (let i = 0; i < 160; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.06)" : "rgba(30,20,40,.08)"; g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 18, 2 + r() * 8, r() * 3, 0, TAU); g.fill(); }
  return c;
}
function wallTex(theme) {
  const c = cv(1024, 768), g = c.getContext("2d"), r = rng(theme === "ward" ? 13 : 17), Hp = 768, y = (m) => Hp - (m / CH) * Hp;   // 4 m of wall, 2.9 m tall
  const up = theme === "ward" ? "#8fdccb" : "#ecc98a", lo = theme === "ward" ? "#2e9592" : "#b8583a", rail = theme === "ward" ? "#f6eed6" : "#fbe9c4", skirt = theme === "ward" ? "#1f3a52" : "#4a2a1e";
  g.fillStyle = up; g.fillRect(0, 0, 1024, Hp);
  if (theme === "ward") { g.strokeStyle = "rgba(30,90,90,.22)"; g.lineWidth = 3; for (let x = 0; x <= 1024; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y(1.08)); g.stroke(); } for (let yy = y(1.08); yy > 0; yy -= 64) { g.beginPath(); g.moveTo(0, yy); g.lineTo(1024, yy); g.stroke(); } }
  for (let i = 0; i < 9; i++) { const x = r() * 1024, w = 20 + r() * 50, l = 80 + r() * 260; const gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, "rgba(60,70,40,.16)"); gr.addColorStop(1, "rgba(60,70,40,0)"); g.fillStyle = gr; g.fillRect(x, 0, w, l); }
  g.fillStyle = lo; g.fillRect(0, y(1.0), 1024, Hp - y(1.0));
  if (theme === "ward") { g.strokeStyle = "rgba(10,40,50,.3)"; g.lineWidth = 3; for (let x = 0; x <= 1024; x += 64) { g.beginPath(); g.moveTo(x, y(1.0)); g.lineTo(x, Hp); g.stroke(); } }
  else { g.strokeStyle = "rgba(60,20,10,.35)"; g.lineWidth = 4; for (let x = 0; x <= 1024; x += 128) { g.beginPath(); g.moveTo(x, y(1.0)); g.lineTo(x, Hp); g.stroke(); } }
  g.fillStyle = rail; g.fillRect(0, y(1.08), 1024, y(1.0) - y(1.08)); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(0, y(1.0) - 4, 1024, 4);
  g.fillStyle = skirt; g.fillRect(0, y(0.13), 1024, Hp - y(0.13));
  return c;
}
function ceilTex(theme) {
  const c = cv(256, 256), g = c.getContext("2d"); g.fillStyle = theme === "ward" ? "#46597e" : "#6a5240"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = theme === "ward" ? "#2c3a5a" : "#4a3626"; g.lineWidth = 6; for (let i = 0; i <= 256; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.fillStyle = "rgba(120,90,40,.25)"; g.beginPath(); g.ellipse(170, 80, 40, 26, 0.4, 0, TAU); g.fill(); return c;
}

export function createVerity() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.03, 200);
  const world = new THREE.Group(); scene.add(world);
  scene.background = new THREE.Color(0x0c0a20);
  scene.fog = new THREE.Fog(0x15123c, 6, 17);

  // ---------------------------------------------------------------- lights: a cool fill, an overhead key (shadows), the game's red lamps
  const hemi = new THREE.HemisphereLight(0x9cb4ff, 0x3a2a66, 1.25), amb = new THREE.AmbientLight(0x7078c8, 0.45); scene.add(hemi, amb);
  const key = new THREE.DirectionalLight(0xd8e6ff, 1.05); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.03;
  const ksc = key.shadow.camera; ksc.near = 0.5; ksc.far = 60; scene.add(key, key.target);
  const sunDir = V(0.25, 1, 0.5).normalize();
  function focus(p, rad = 6) { key.target.position.copy(p); key.position.copy(p).addScaledVector(sunDir, 20); ksc.left = -rad; ksc.right = rad; ksc.top = rad; ksc.bottom = -rad; ksc.updateProjectionMatrix(); }
  const LAMPZ = [2.5, -8.5, -17.5], lamps = [];
  const flashL = new THREE.PointLight(0xffffff, 0, 14, 1.2); scene.add(flashL);
  const elevL = new THREE.PointLight(0xff3030, 4, 5, 1.6); elevL.position.set(0, 2.45, ZE + 0.6); scene.add(elevL);
  const carL = new THREE.PointLight(0xffe2b0, 6, 6, 1.4); carL.position.set(0, 2.2, ZE - 1.2); scene.add(carL);
  // flashlights: a real spot plus a soft visible cone
  const torches = [0, 1].map(() => { const s = new THREE.SpotLight(0xfff0c8, 0, 14, 0.42, 0.55, 1.3); scene.add(s, s.target); const b = beam(0xfff0c8, 5, 0.9, 0.5); b.visible = false; scene.add(b); return { s, b }; });

  // ---------------------------------------------------------------- the corridor shell
  const T = { ward: { floor: ct(floorTex("ward"), [HW, LEN / 2]), wall: ct(wallTex("ward"), [LEN / 4, 1]), ceil: ct(ceilTex("ward"), [HW, LEN / 2]) },
    school: { floor: ct(floorTex("school"), [HW * 0.8, LEN / 2.5]), wall: ct(wallTex("school"), [LEN / 4, 1]), ceil: ct(ceilTex("school"), [HW, LEN / 2]) } };
  const floor = mesh(new THREE.PlaneGeometry(HW * 2, LEN), std(0xffffff, 0.75, { map: T.ward.floor }), 0, 0, ZM, false); floor.rotation.x = -Math.PI / 2; floor.userData.noInk = true; world.add(floor);
  const ceil = mesh(new THREE.PlaneGeometry(HW * 2, LEN), std(0xffffff, 0.9, { map: T.ward.ceil }), 0, CH, ZM, false); ceil.rotation.x = Math.PI / 2; ceil.userData.noInk = true; ceil.receiveShadow = false; world.add(ceil);
  const walls = [-1, 1].map((sd) => { const w = mesh(new THREE.PlaneGeometry(LEN, CH), std(0xffffff, 0.85, { map: T.ward.wall }), sd * HW, CH / 2, ZM, false); w.rotation.y = -sd * Math.PI / 2; w.userData.noInk = true; world.add(w); return w; });
  { const bw = mesh(new THREE.PlaneGeometry(HW * 2, CH), std(0xffffff, 0.85, { map: ct(wallTex("ward"), [0.85, 1]) }), 0, CH / 2, ZB, false); bw.rotation.y = Math.PI; bw.userData.noInk = true; world.add(bw); walls.push(bw); }
  // trim: a cornice where the walls meet the ceiling
  const trimM = std("#e8e0c8", 0.7); for (const sd of [-1, 1]) world.add(mesh(new THREE.BoxGeometry(0.08, 0.1, LEN), trimM, sd * (HW - 0.04), CH - 0.05, ZM, false));

  // ---------------------------------------------------------------- the elevator wall, the doors, the lamp, the car
  const EW = 0.8, EH = 2.25, ewallM = std("#4fa596", 0.85), frameM = std("#c4ccdc", 0.35, { metalness: 0.3 }), steelM = std("#a8b6d0", 0.35, { metalness: 0.35 });
  world.add(mesh(new THREE.BoxGeometry(HW - EW, CH, 0.2), ewallM, -(HW + EW) / 2, CH / 2, ZE));
  world.add(mesh(new THREE.BoxGeometry(HW - EW, CH, 0.2), ewallM, (HW + EW) / 2, CH / 2, ZE));
  world.add(mesh(new THREE.BoxGeometry(EW * 2, CH - EH, 0.2), ewallM, 0, EH + (CH - EH) / 2, ZE));
  for (const sd of [-1, 1]) world.add(mesh(new THREE.BoxGeometry(0.12, EH + 0.12, 0.28), frameM, sd * (EW + 0.06), (EH + 0.12) / 2, ZE + 0.02));
  world.add(mesh(new THREE.BoxGeometry(EW * 2 + 0.24, 0.12, 0.28), frameM, 0, EH + 0.06, ZE + 0.02));
  const STEEL0 = steelM.color.getHex();
  const doors = [-1, 1].map((sd) => { const d = mesh(new THREE.BoxGeometry(EW + 0.02, EH, 0.06), steelM, sd * EW / 2, EH / 2, ZE - 0.14); world.add(d);
    const st = mesh(new THREE.BoxGeometry(0.03, EH * 0.9, 0.02), std("#8a98b4", 0.4), sd * 0.2, 0, 0.035, false); d.add(st); return d; });
  // the lamp over the doors (the game: red with no power, green once the fuses are in) and the floor number
  const elamp = mesh(new THREE.SphereGeometry(0.075, 16, 12), basic(0xff3030, { toneMapped: false }), 0, EH + 0.32, ZE + 0.13, false); world.add(elamp);
  ad(world, mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), frameM, 0, EH + 0.32, ZE + 0.11, false)).rotation.x = Math.PI / 2;
  const eglow = glowSprite(0xff3030, 1.2, 0.9); eglow.position.set(0, EH + 0.32, ZE + 0.2); world.add(eglow);
  const numC = cv(128, 128), numT = ct(numC), num = mesh(new THREE.PlaneGeometry(0.22, 0.22), basic(0xffffff, { map: numT, toneMapped: false }), 0.45, EH + 0.32, ZE + 0.11, false); world.add(num);
  const drawNum = (n, col = "#ffb340") => { const g = numC.getContext("2d"); g.fillStyle = "#14101e"; g.fillRect(0, 0, 128, 128); g.fillStyle = col; g.font = "900 96px Nunito, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 64, 70); numT.needsUpdate = true; };
  drawNum(1);
  // the call panel
  const panel = mesh(new THREE.BoxGeometry(0.16, 0.3, 0.04), frameM, EW + 0.3, 1.15, ZE + 0.12); world.add(panel);
  for (const y of [-0.06, 0.06]) ad(panel, mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 12), basic(0xffd28a, { toneMapped: false }), 0, y, 0.03, false)).rotation.x = Math.PI / 2;
  // the car
  const car = new THREE.Group(); car.position.set(0, 0, ZE - 0.2); world.add(car);
  const carM = std("#8fa2c4", 0.4, { metalness: 0.3 }), carD = 2.2, carW = 1.05;
  car.add(mesh(new THREE.BoxGeometry(carW * 2, 0.06, carD), std("#3a3448", 0.8), 0, -0.03, -carD / 2, false));
  for (const sd of [-1, 1]) car.add(mesh(new THREE.BoxGeometry(0.06, 2.5, carD), carM, sd * carW, 1.25, -carD / 2, false));
  car.add(mesh(new THREE.BoxGeometry(carW * 2, 2.5, 0.06), carM, 0, 1.25, -carD, false));
  car.add(mesh(new THREE.BoxGeometry(carW * 2, 0.06, carD), std("#4a4a5a", 0.8), 0, 2.5, -carD / 2, false));
  car.add(mesh(new THREE.BoxGeometry(carW * 1.2, 0.03, carD * 0.6), basic(0xfff0d0, { toneMapped: false }), 0, 2.46, -carD / 2, false));
  for (const sd of [-1, 1]) car.add(mesh(new THREE.BoxGeometry(0.04, 0.04, carD * 0.8), frameM, sd * (carW - 0.07), 0.95, -carD / 2, false));
  car.add(mesh(new THREE.BoxGeometry(carW * 1.6, 0.04, 0.04), frameM, 0, 0.95, -carD + 0.07, false));

  // ---------------------------------------------------------------- doors along the walls, lockers, strip lights, the red lamps, props
  const doorM = std("#ff8a3d", 0.6), doorFrameM = std("#f4ecd8", 0.7), glassM = std("#1a2a58", 0.2, { emissive: 0x0c1438 }), plateM = basic(0xf4f0e6);
  const wardDoors = [];
  const DOORS = [[1, 3.5, "4A"], [-1, -2.5, "4B"], [1, -12.5, "4C"], [-1, -14.5, "4D"]];
  for (const [sd, z, lab] of DOORS) { const g = new THREE.Group(); g.position.set(sd * HW, 0, z); g.rotation.y = -sd * Math.PI / 2; world.add(g);
    g.add(mesh(new THREE.BoxGeometry(1.14, 2.22, 0.08), doorFrameM, 0, 1.11, 0.02)); const d = mesh(new THREE.BoxGeometry(0.98, 2.1, 0.08), doorM, 0, 1.05, 0.05); g.add(d);
    d.add(mesh(new THREE.BoxGeometry(0.32, 0.46, 0.02), glassM, 0, 0.42, 0.04, false)); d.add(mesh(new THREE.SphereGeometry(0.035, 10, 8), std("#e8d8a8", 0.3, { metalness: 0.5 }), 0.36, -0.05, 0.06, false));
    const pc = cv(128, 64), pg = pc.getContext("2d"); pg.fillStyle = "#f4f0e6"; pg.fillRect(0, 0, 128, 64); pg.fillStyle = "#1d2a48"; pg.font = "900 44px Nunito, sans-serif"; pg.textAlign = "center"; pg.textBaseline = "middle"; pg.fillText(lab, 64, 34);
    g.add(mesh(new THREE.PlaneGeometry(0.22, 0.11), basic(0xffffff, { map: ct(pc) }), 0, 2.38, 0.07, false)); wardDoors.push(g); }
  // the lockers (left wall): four, the second one hollow with slats at the eye line of a kid (to hide in)
  const LZ = [-6.2, -6.8, -7.4, -8.0], lockM = std("#5bbf84", 0.55, { metalness: 0.15 }), lockDark = std("#163a2a", 0.9), lockers = [];
  LZ.forEach((z, i) => { const g = new THREE.Group(); g.position.set(-HW + 0.25, 0, z); world.add(g); lockers.push(g);
    if (i !== 1) { g.add(mesh(new THREE.BoxGeometry(0.5, 1.95, 0.58), lockM, 0, 0.975, 0)); for (const y of [1.62, 1.7, 1.78, 0.3, 0.38]) g.add(mesh(new THREE.BoxGeometry(0.02, 0.03, 0.34), lockDark, 0.251, y, 0, false));
      g.add(mesh(new THREE.BoxGeometry(0.03, 0.14, 0.04), std("#d8d8d0", 0.3, { metalness: 0.6 }), 0.26, 1.0, 0.2, false)); ad(g, mesh(new THREE.PlaneGeometry(0.2, 0.06), basic(0xf4ecd4), 0.252, 1.3, 0, false)).rotation.y = Math.PI / 2; return; }
    // the hollow one: back, sides, top, bottom, and a door of slabs with gaps between them
    g.add(mesh(new THREE.BoxGeometry(0.03, 1.95, 0.58), lockM, -0.235, 0.975, 0)); for (const sd of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.5, 1.95, 0.03), lockM, 0, 0.975, sd * 0.275));
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.03, 0.58), lockM, 0, 1.935, 0)); g.add(mesh(new THREE.BoxGeometry(0.5, 0.05, 0.58), lockM, 0, 0.025, 0));
    const door = new THREE.Group(); door.position.set(0.25, 0, 0.28); g.add(door); g.userData.door = door;
    const SL = [[0, 0.7], [0.75, 0.8], [0.85, 0.9], [0.95, 1.0], [1.05, 1.95]];
    SL.forEach(([a, b]) => door.add(mesh(new THREE.BoxGeometry(0.03, b - a, 0.56), lockM, 0, (a + b) / 2, -0.28)));
    door.add(mesh(new THREE.BoxGeometry(0.03, 0.14, 0.04), std("#d8d8d0", 0.3, { metalness: 0.6 }), 0.02, 1.3, -0.5, false));
    const inside = mesh(new THREE.BoxGeometry(0.44, 1.9, 0.52), basic(0x0a0712, { side: THREE.BackSide }), 0, 0.975, 0, false); inside.userData.noInk = true; g.add(inside); g.userData.inside = inside; });
  // strip lights in the ceiling: most dead, one flickering
  const strips = []; for (let z = 4; z > ZE + 1; z -= 3.2) { const on = Math.abs(z + 5.6) < 0.1 || Math.abs(z - 4) < 0.1, m = mesh(new THREE.BoxGeometry(0.3, 0.05, 1.3), on ? basic(0xeaf6ff, { toneMapped: false }) : std("#3a4258", 0.6), 0, CH - 0.03, z, false); world.add(m); strips.push(m); }
  // the red emergency lamps (the game hangs one in every other room): a caged bulb on a short stem
  for (const z of LAMPZ) { const g = new THREE.Group(); g.position.set(0, CH, z); world.add(g);
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 6), std("#2a2a2a", 0.6), 0, -0.2, 0, false)); g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12), std("#2a2a2a", 0.6), 0, -0.4, 0, false));
    const bulb = mesh(new THREE.SphereGeometry(0.1, 16, 12), basic(0xff3a2a, { toneMapped: false }), 0, -0.5, 0, false); g.add(bulb);
    for (let i = 0; i < 4; i++) { const w = mesh(new THREE.TorusGeometry(0.11, 0.008, 4, 16, Math.PI), std("#2a2a2a", 0.6), 0, -0.5, 0, false); w.rotation.y = i * Math.PI / 4; g.add(w); }
    const gs = glowSprite(0xff3020, 1.4, 0.75); gs.position.y = -0.5; g.add(gs);
    const l = new THREE.PointLight(0xff2a1a, 5, 6.5, 1.5); l.position.y = -0.55; g.add(l); lamps.push({ g, bulb, gs, l }); }
  // a sign: WARD B (right wall, near the start), and ELEVATOR over the doors
  const sign = (txt, w, h, bg, fg, px) => { const c = cv(512, Math.round(512 * h / w)), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); g.fillStyle = fg; g.font = `400 ${px}px Bungee, 'Luckiest Guy', sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 256, c.height / 2 + 4); return mesh(new THREE.PlaneGeometry(w, h), basic(0xffffff, { map: ct(c) }), 0, 0, 0, false); };
  const wardSign = sign("WARD B", 1.1, 0.34, "#1d2a58", "#f6f0dc", 120); wardSign.position.set(HW - 0.01, 2.2, 1.3); wardSign.rotation.y = -Math.PI / 2; world.add(wardSign);
  const elevSign = sign("ELEVATOR", 0.9, 0.18, "#1d2a58", "#f6f0dc", 80); elevSign.position.set(-0.55, EH + 0.32, ZE + 0.11); world.add(elevSign);
  // a gurney against the right wall, a tipped chair, papers
  { const g = new THREE.Group(); g.position.set(HW - 0.45, 0, -4.6); g.rotation.y = 0.06; world.add(g); const fm = std("#c8d0dc", 0.4, { metalness: 0.4 });
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.14, 1.9), std("#e6f2fa", 0.8), 0, 0.82, 0)); g.add(mesh(new THREE.BoxGeometry(0.55, 0.1, 0.4), std("#ffffff", 0.9), 0, 0.94, -0.7));
    g.add(mesh(new THREE.BoxGeometry(0.66, 0.05, 1.95), fm, 0, 0.72, 0)); for (const [x, z] of [[-0.28, -0.85], [0.28, -0.85], [-0.28, 0.85], [0.28, 0.85]]) { g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.66, 6), fm, x, 0.38, z)); g.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), std("#2a2a32", 0.6), x, 0.05, z)); }
    const sh = mesh(new THREE.BoxGeometry(0.7, 0.03, 1.2), std("#9ad0f0", 0.9), 0.05, 0.9, 0.4); sh.rotation.z = 0.25; g.add(sh); }
  { const g = new THREE.Group(); g.position.set(-1.0, 0, -11.2); g.rotation.set(0, 0.7, Math.PI / 2 - 0.05); g.position.y = 0.22; world.add(g); const m = std("#ffd23f", 0.6);
    g.add(mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), m, 0, 0.45, 0)); g.add(mesh(new THREE.BoxGeometry(0.42, 0.42, 0.05), m, 0, 0.68, -0.2)); for (const [x, z] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) g.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 6), std("#3a3a44", 0.5), x, 0.22, z)); }
  { const r = rng(31), pm = std("#f6f2e6", 0.9); for (let i = 0; i < 16; i++) { const p = mesh(new THREE.PlaneGeometry(0.21, 0.28), pm, (r() - 0.5) * 2.6, 0.004 + i * 0.0004, 2 - r() * 22, false); p.rotation.x = -Math.PI / 2; p.rotation.z = r() * 3; p.userData.noInk = true; world.add(p); } }

  // ---------------------------------------------------------------- the fuses (the game: gold, glowing, with silver caps)
  const fuses = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); const gold = std("#ffc43a", 0.35, { metalness: 0.3, emissive: 0x7a4a00 }), cap = std("#e4e8f0", 0.3, { metalness: 0.6 });
    g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 14), gold, 0, 0, 0)); for (const y of [-0.085, 0.085]) g.add(mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.035, 14), cap, 0, y, 0));
    const gs = glowSprite(0xffd860, 0.75, 0.8); g.add(gs); g.userData.gs = gs; g.visible = false; world.add(g); return g; });

  // ---------------------------------------------------------------- the elevator shaft, far off to the side (x = 40): straight down into the dark
  const SX = 40, shaft = new THREE.Group(); shaft.position.set(SX, 0, 0); world.add(shaft);
  { const SW = 1.3, top = 14, cm = std("#2c4a66", 0.95), lm = std("#3e6488", 0.9);
    for (const [x, z, ry] of [[-SW, 0, Math.PI / 2], [SW, 0, -Math.PI / 2], [0, -SW, 0], [0, SW, Math.PI]]) { const w = mesh(new THREE.PlaneGeometry(SW * 2, top + 1), cm, x, top / 2 - 0.5, z, false); w.rotation.y = ry; w.userData.noInk = true; shaft.add(w); }
    for (let y = 3; y < top; y += 3) for (const [x, z, w, d] of [[-SW + 0.1, 0, 0.2, SW * 2], [SW - 0.1, 0, 0.2, SW * 2], [0, -SW + 0.1, SW * 2, 0.2]]) shaft.add(mesh(new THREE.BoxGeometry(w, 0.25, d), lm, x, y, z, false));
    for (const x of [-0.7, 0.7]) shaft.add(mesh(new THREE.BoxGeometry(0.08, top, 0.08), std("#8a9ab8", 0.4, { metalness: 0.4 }), x, top / 2, -SW + 0.08, false));
    const fl = mesh(new THREE.PlaneGeometry(SW * 2, SW * 2), std("#2a2a38", 0.95), 0, 0.001, 0, false); fl.rotation.x = -Math.PI / 2; fl.userData.noInk = true; shaft.add(fl); }
  const shaftL = new THREE.PointLight(0xff3020, 7, 5, 1.4); shaftL.position.set(SX - 1.1, 0.35, -1.1); scene.add(shaftL);
  const shaftLamp = glowSprite(0xff3020, 0.9, 0.85); shaftLamp.position.set(SX - 1.22, 0.35, -1.22); scene.add(shaftLamp);

  // ---------------------------------------------------------------- the Hollow: a posable rig (groups at the joints, capsules for limbs)
  const hollow = makeHollow(); world.add(hollow.root);
  const dolls = [0, 1].map(() => { const d = makeDoll(); world.add(d.root); return d; });

  // ---------------------------------------------------------------- themes and per-frame state
  let theme = "ward";
  function setTheme(th) { theme = th; const t = T[th]; floor.material.map = t.floor; ceil.material.map = t.ceil; walls.forEach((w) => { w.material.map = t.wall; });
    wardSign.visible = th === "ward"; wardDoors.forEach((d) => d.children[1].material.color.set(th === "ward" ? "#ff8a3d" : "#4a8ad8")); lockers.forEach((l) => (l.visible = th === "ward")); }
  // light level: 1 normal, 0 = everything off but the red lamps (and whatever else is lit)
  let dark = 0;
  function setDark(k, red = 1) { dark = k; const L = 1 - k; hemi.intensity = 1.25 * (0.22 + 0.78 * L); amb.intensity = 0.45 * (0.25 + 0.75 * L); key.intensity = 1.05 * L; lamps.forEach((l) => { l.l.intensity = 5 * red; l.gs.material.opacity = 0.75 * red; l.bulb.visible = red > 0.05; });
    scene.fog.color.set(0x15123c).multiplyScalar(0.55 + 0.45 * L); scene.background.set(0x0c0a20); }
  function setPower(on) { const c = on ? 0x3dff7a : 0xff3030; elamp.material.color.set(c); eglow.material.color.set(c); elevL.color.set(c); }
  function setDoors(open) { const k = clamp(open); doors.forEach((d, i) => { d.position.x = (i ? 1 : -1) * (EW / 2 + k * (EW + 0.02)); }); }
  function torch(i, from, to, k = 1, width = 1, showBeam = true) { const T2 = torches[i]; if (k <= 0) { T2.s.intensity = 0; T2.b.visible = false; return; }
    T2.s.position.copy(from); T2.s.target.position.copy(to); T2.s.intensity = 14 * k; T2.s.angle = 0.42 * width;
    const d = to.clone().sub(from).normalize(); T2.b.visible = showBeam; T2.b.position.copy(from); T2.b.quaternion.setFromUnitVectors(V(0, -1, 0), d); T2.b.material.uniforms.k.value = 0.4 * k; T2.b.scale.set(width, 1, width); }
  function reset(t) {
    doors.forEach((d) => d.material.color.set(STEEL0)); setTheme("ward"); setDark(0); setPower(false); setDoors(0); drawNum(1); flashL.intensity = 0; carL.intensity = 6; elevL.intensity = 4; torch(0, V(0, 0, 0), V(0, 0, 1), 0); torch(1, V(0, 0, 0), V(0, 0, 1), 0);
    fuses.forEach((f, i) => { f.visible = false; f.rotation.set(0, t * 1.2 + i, 0); f.userData.gs.material.opacity = 0.7 + 0.25 * Math.sin(t * 5 + i); });
    hollow.root.visible = false; dolls.forEach((d) => (d.root.visible = false)); lockers[1].userData.door.rotation.y = 0; lockers[1].userData.inside.visible = true;
    strips.forEach((s, i) => { if (s.material.isMeshBasicMaterial) s.visible = i === 0 || Math.sin(t * 23) * Math.sin(t * 7.3) > -0.55; });
    lamps.forEach((l, i) => { const f = Math.sin(t * 13 + i * 40) > 0.95 ? 0.25 : 1; l.l.intensity = 5 * f; });
  }
  const set = { scene, camera, exposure: 1.12, bloom: { strength: 0.5, radius: 0.45, threshold: 0.9 }, post: {}, sunDir };
  focus(V(0, 0, -6), 9); reset(0);
  return { ...set, set, hemi, amb, key, focus, lamps, flashL, elevL, carL, torches, torch, doors, setDoors, setPower, drawNum, car, lockers, fuses, strips, hollow, dolls, shaft, SX, shaftL,
    setTheme, setDark, reset, EW, EH, get dark() { return dark; } };
}

// ================================================================ the Hollow
// Built at the origin, facing +z, feet on y = 0, about 2.35 m tall. pose(o): pos, yaw, walk (phase), amt (0..1 stride),
// lean (forward bend at the waist), crouch (0..1: folded down on the floor), reach (0..1 both arms up and out at you),
// reachA/reachB (each arm on its own), head [pitch, tilt], mouth (0..1 the jaw drops), eyes (0..1 glow), stun (0..1 arms
// over the face, recoiling), twitch (a jitter, 0..1), t (time).
function makeHollow() {
  const skin = std("#2b2142", 0.6, { emissive: 0x0d0818 }), skin2 = std("#3a2e58", 0.55, { emissive: 0x100a1e }), hairM = std("#120e1c", 0.8), gumM = basic(0x3a0612), toothM = std("#f6f0e0", 0.4, { emissive: 0x9a927e });
  const root = new THREE.Group(), cap = (r, L, m = skin) => { const g = new THREE.Group(), c = mesh(new THREE.CapsuleGeometry(r, L, 6, 14), m, 0, -L / 2, 0); g.add(c); return g; };
  const hips = new THREE.Group(); root.add(hips);
  ad(hips, mesh(new THREE.SphereGeometry(0.15, 16, 12), skin, 0, 0, 0)).scale.set(1.25, 0.8, 0.9);
  const spine = new THREE.Group(); hips.add(spine);
  const torso = mesh(new THREE.CapsuleGeometry(0.15, 0.5, 6, 16), skin, 0, 0.36, 0); torso.scale.set(1.15, 1, 0.75); spine.add(torso);
  for (let i = 0; i < 4; i++) { const rib = mesh(new THREE.TorusGeometry(0.15, 0.014, 5, 18, Math.PI * 0.9), skin2, 0, 0.34 + i * 0.075, 0.035, false); rib.rotation.set(0, 0, Math.PI * 0.05 + Math.PI); rib.scale.set(1.12, 0.55, 1); rib.rotation.x = -0.15; rib.rotation.y = Math.PI / 2 - Math.PI / 2; spine.add(rib); rib.rotation.set(Math.PI / 2 - 0.2, 0, 0); rib.scale.set(1.05, 0.7, 1); }
  const chest = new THREE.Group(); chest.position.y = 0.66; spine.add(chest);
  ad(chest, mesh(new THREE.SphereGeometry(0.17, 16, 12), skin, 0, 0, 0)).scale.set(1.45, 0.7, 0.8);
  const neck = cap(0.045, 0.12); neck.position.y = 0.08; neck.rotation.x = Math.PI; chest.add(neck);
  const head = new THREE.Group(); head.position.y = 0.26; chest.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.14, 20, 16), skin, 0, 0.06, 0); skull.scale.set(0.95, 1.35, 1.0); head.add(skull);
  // the face: two dark sockets with glowing pinprick eyes, a jaw that drops open on a dark red mouth full of teeth
  const eyes = [], eyeGlow = [];
  for (const sd of [-1, 1]) { const so = mesh(new THREE.SphereGeometry(0.045, 12, 10), basic(0x07040c), sd * 0.055, 0.08, 0.128, false); so.scale.set(1, 1.2, 0.5); head.add(so);
    const e = mesh(new THREE.SphereGeometry(0.016, 10, 8), basic(0xffffff, { toneMapped: false, fog: false }), sd * 0.055, 0.08, 0.15, false); head.add(e); eyes.push(e);
    const gs = glowSprite(0xdff4ff, 0.1, 0.95); gs.position.set(sd * 0.055, 0.08, 0.17); head.add(gs); eyeGlow.push(gs); }
  const mouthG = new THREE.Group(); mouthG.position.set(0, -0.02, 0.1); head.add(mouthG);
  const maw = mesh(new THREE.SphereGeometry(0.06, 14, 10), gumM, 0, 0, 0.02, false); maw.scale.set(0.9, 1, 0.35); mouthG.add(maw);
  const teeth = []; for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2, tt = mesh(new THREE.ConeGeometry(0.009, 0.035, 5), toothM, Math.sin(a) * 0.045, 0.04, 0.045 + Math.cos(a) * 0.01, false); tt.rotation.x = Math.PI; mouthG.add(tt); teeth.push(tt);
    const tb = mesh(new THREE.ConeGeometry(0.009, 0.03, 5), toothM, Math.sin(a) * 0.04, -0.04, 0.045 + Math.cos(a) * 0.01, false); mouthG.add(tb); teeth.push(tb); }
  const jaw = mesh(new THREE.SphereGeometry(0.1, 16, 12, 0, TAU, Math.PI * 0.5, Math.PI * 0.5), skin, 0, 0, 0); jaw.scale.set(1, 1.1, 1.05); const jawG = new THREE.Group(); jawG.position.set(0, -0.0, 0.0); jawG.add(jaw); head.add(jawG);
  // hair: long dark strands falling over the sides of the face
  { const r = rng(77); for (let i = 0; i < 14; i++) { const sd = i % 2 ? 1 : -1, a = sd * (0.25 + r() * 0.9), L = 0.3 + r() * 0.35, s = mesh(new THREE.BoxGeometry(0.022, L, 0.03), hairM, Math.sin(a) * 0.12, 0.2 - L / 2, Math.cos(a) * 0.1 - 0.02, false); s.rotation.z = sd * (0.05 + r() * 0.12); head.add(s); } }
  const crown = mesh(new THREE.SphereGeometry(0.15, 16, 10, 0, TAU, 0, Math.PI * 0.55), hairM, 0, 0.1, -0.01); crown.scale.set(1.02, 1.3, 1.05); head.add(crown);
  // arms: shoulder -> elbow -> hand with long fingers (they hang past the knees)
  const arm = (sd) => { const sh = new THREE.Group(); sh.position.set(sd * 0.25, 0.0, 0); chest.add(sh); const up = cap(0.05, 0.55); sh.add(up);
    const el = new THREE.Group(); el.position.y = -0.6; up.add(el); const fo = cap(0.042, 0.55); el.add(fo);
    const hd = new THREE.Group(); hd.position.y = -0.6; fo.add(hd); ad(hd, mesh(new THREE.SphereGeometry(0.05, 10, 8), skin, 0, -0.03, 0)).scale.set(0.8, 1.2, 0.5);
    const fingers = [-1.5, -0.5, 0.5, 1.5].map((k) => { const f = cap(0.012, 0.2 + (k === 0.5 || k === -0.5 ? 0.04 : 0)); f.position.set(k * 0.022, -0.06, 0); f.rotation.z = k * 0.05; hd.add(f); return f; });
    return { sh, el, hd, fingers }; };
  const A = arm(-1), B = arm(1);
  const leg = (sd) => { const hp = new THREE.Group(); hp.position.set(sd * 0.1, -0.02, 0); hips.add(hp); const th = cap(0.065, 0.5); hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.55; th.add(kn); const sh = cap(0.05, 0.48); kn.add(sh); const ft = mesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 8), skin, 0, -0.52, 0.05); ft.rotation.x = Math.PI / 2; kn.add(ft);
    return { hp, kn }; };
  const LL = leg(-1), LR = leg(1);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); eyes.forEach((e) => (e.castShadow = false)); maw.castShadow = false;
  const S = { eyes, eyeGlow };
  function pose(o = {}) {
    root.visible = true; if (o.pos) root.position.copy(o.pos); root.rotation.y = o.yaw ?? 0; root.scale.setScalar(o.scale ?? 1);
    const t = o.t ?? 0, ph = (o.walk ?? 0) * TAU, amt = o.amt ?? 0, cr = clamp(o.crouch ?? 0), lean = (o.lean ?? 0.18) + cr * 1.25, st = clamp(o.stun ?? 0), tw = (o.twitch ?? 0);
    const jit = (k) => tw * 0.08 * Math.sin(t * 47 + k * 9.1) * Math.sin(t * 13 + k);
    // legs: a long, slow stride; folded under when crouched
    const sw = Math.sin(ph) * 0.45 * amt;
    LL.hp.rotation.x = -sw - cr * 1.7; LR.hp.rotation.x = sw - cr * 1.7; LL.kn.rotation.x = Math.max(0, Math.sin(ph + 1.6)) * 0.6 * amt + cr * 2.3; LR.kn.rotation.x = Math.max(0, Math.sin(ph + 1.6 + Math.PI)) * 0.6 * amt + cr * 2.3;
    LL.hp.rotation.z = 0.04; LR.hp.rotation.z = -0.04;
    hips.position.y = lerp(1.12, 0.36, cr) + Math.abs(Math.cos(ph)) * 0.03 * amt - st * 0.05; hips.position.z = cr * -0.15;
    spine.rotation.x = lean + st * -0.25 + jit(1); spine.rotation.z = jit(2) + Math.sin(ph) * 0.04 * amt;
    const hd = o.head || [0, 0]; head.rotation.set(hd[0] - cr * 0.6 + jit(3) - lean * 0.6, (o.headYaw ?? 0) + jit(5), hd[1] + jit(4));
    jawG.rotation.x = clamp(o.mouth ?? 0) * 0.9; mouthG.visible = (o.mouth ?? 0) > 0.05; mouthG.scale.set(1, 0.4 + clamp(o.mouth ?? 0) * 1.4, 1); mouthG.position.y = -0.03 - clamp(o.mouth ?? 0) * 0.03;
    // arms: hanging (a slight sway), reaching out at you, or thrown over the face (stunned)
    const rA = clamp(o.reachA ?? o.reach ?? 0), rB = clamp(o.reachB ?? o.reach ?? 0);
    const armP = (P, sd, r, k) => { const hang = -Math.sin(ph + (sd > 0 ? Math.PI : 0)) * 0.3 * amt;
      P.sh.rotation.x = lerp(hang + 0.05 - lean * 0.5, -1.55 - lean * 0.6, r) + lerp(0, -2.4, st) + jit(6 + k); P.sh.rotation.z = sd * lerp(0.08, 0.28, r) + sd * st * 0.35 - sd * cr * 0.2;
      P.el.rotation.x = lerp(-0.08, -0.15, r) + lerp(0, -1.7, st) - cr * 0.3; P.hd.rotation.x = lerp(0, -0.25, r);
      P.fingers.forEach((f, i) => { f.rotation.x = lerp(0.1, -0.35, r) + Math.sin(t * 3 + i) * 0.05 + jit(9 + i); }); };
    armP(A, -1, rA, 0); armP(B, 1, rB, 1);
    const eg = clamp(o.eyes ?? 1); eyes.forEach((e) => { e.visible = eg > 0.02; e.scale.setScalar(0.6 + 0.8 * eg); }); eyeGlow.forEach((g) => { g.material.opacity = 0.95 * eg; g.scale.setScalar((0.07 + 0.05 * eg) * (o.glow ?? 1)); });
    return root;
  }
  const headWorld = () => head.localToWorld(V(0, 0.08, 0.1));
  root.visible = false;
  return { root, pose, head, chest, hips, headWorld, S, handWorld: (sd) => (sd < 0 ? A : B).hd.localToWorld(V(0, -0.15, 0)) };
}

// ================================================================ a doll (the dolls wake on floor three)
function makeDoll() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const porc = std("#f6eee4", 0.35), dress = std("#a8162c", 0.6), lace = std("#fff4ea", 0.6), hairM = std("#4a2a1a", 0.7);
  body.add(mesh(new THREE.ConeGeometry(0.2, 0.42, 18), dress, 0, 0.32, 0)); ad(body, mesh(new THREE.TorusGeometry(0.195, 0.022, 6, 22), lace, 0, 0.12, 0)).rotation.x = Math.PI / 2;
  body.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 12), dress, 0, 0.56, 0));
  for (const sd of [-1, 1]) { body.add(mesh(new THREE.CapsuleGeometry(0.03, 0.08, 4, 8), porc, sd * 0.06, 0.06, 0)); ad(body, mesh(new THREE.SphereGeometry(0.035, 8, 6), std("#16121a", 0.4), sd * 0.06, 0.02, 0.015)).scale.set(1, 0.6, 1.4);
    const a = mesh(new THREE.CapsuleGeometry(0.025, 0.2, 4, 8), porc, sd * 0.12, 0.47, 0.02); a.rotation.z = sd * 0.35; body.add(a); }
  const head = new THREE.Group(); head.position.y = 0.73; body.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.13, 20, 16), porc, 0, 0, 0));
  const hair = mesh(new THREE.SphereGeometry(0.14, 18, 12, 0, TAU, 0, Math.PI * 0.5), hairM, 0, 0.01, -0.01); hair.rotation.x = -0.35; head.add(hair);
  for (const sd of [-1, 1]) { const cu = mesh(new THREE.SphereGeometry(0.05, 10, 8), hairM, sd * 0.12, -0.06, -0.03); cu.scale.set(0.7, 1.3, 0.8); head.add(cu); }
  const eyes = [];
  for (const sd of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.04, 12, 10), basic(0x05030a), sd * 0.047, 0.0, 0.11, false); e.scale.set(1, 1.15, 0.45); head.add(e);
    const p = mesh(new THREE.SphereGeometry(0.008, 8, 6), basic(0xff2020, { toneMapped: false, fog: false }), sd * 0.045, 0.004, 0.13, false); head.add(p); const gs = glowSprite(0xff2020, 0.03, 0.9); gs.position.set(sd * 0.045, 0.004, 0.14); head.add(gs); eyes.push(gs);
  }
  ad(head, mesh(new THREE.SphereGeometry(0.02, 10, 6), basic(0x14060a), 0, -0.068, 0.118, false)).scale.set(2.2, 0.35, 0.5);
  const crack = mesh(new THREE.BoxGeometry(0.006, 0.12, 0.01), basic(0x2a1a1a), 0.035, 0.06, 0.12, false); crack.rotation.z = 0.4; head.add(crack);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  function pose(o = {}) { root.visible = true; if (o.pos) root.position.copy(o.pos); root.rotation.y = o.yaw ?? 0; root.scale.setScalar(o.scale ?? 1); head.rotation.set(o.head?.[0] ?? 0, o.headYaw ?? 0, o.head?.[1] ?? 0); eyes.forEach((g) => (g.material.opacity = 0.9 * (o.eyes ?? 1))); return root; }
  root.visible = false;
  return { root, pose, head, headWorld: () => head.localToWorld(V(0, 0, 0.1)) };
}
