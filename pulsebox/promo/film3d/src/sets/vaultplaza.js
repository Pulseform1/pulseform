// VAULT PLAZA: the world of "THE CLICK" (Safecracker). A modern city plaza on the night the biggest bank in town unveils
// the Impossible Vault: a stage in front of the bank tower with the round vault door on it (a hundred-number dial in the
// middle, a colour keypad, a window of lock pins, a steel drill plate, hinges, bolts round the rim, gold behind it), a
// giant screen up on the tower (the promise, the clock, the alarm), searchlights, a skyline of lit towers, and a crowd
// of thousands filling the plaza (instanced, so the wide shot can be huge). Also the inside of the lock, on its own
// little stage: three wheels on a spindle with a gate cut in each, the fence riding on them, the drive cam.
// Built from flat colours to be cel-shaded (celshade.js) in the clean look: smooth, saturated, nothing hazy.
// Axes: +y up; the bank is to the north (-z); the crowd fills the plaza to the south (+z). Ground y = 0, stage top y = 0.9.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { paintedSky } from "./celshade.js";
import { V, clamp, lerp, rng, canvas, ctex } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rbox = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.04) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const glowMat = (color, o = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });

export const STAGE_Y = 0.9;
export const DOOR = { c: V(0, STAGE_Y + 2.05, -11.7), r: 1.9 };   // the vault door's centre (its front face) and radius
export const COLS = ["#ff3b4e", "#2f8cff", "#ffd23a", "#36d46a", "#b45cff", "#ff8a2a"];

// ---- textures
function dialTex() {   // the dial face: 100 ticks, a number every ten, brushed steel
  const S = 1024, c = canvas(S, S), g = c.getContext("2d"), m = S / 2;
  const gr = g.createRadialGradient(m * 0.7, m * 0.6, 20, m, m, m); gr.addColorStop(0, "#dfe3ea"); gr.addColorStop(0.7, "#aab2be"); gr.addColorStop(1, "#7a8290");
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, m, 0, TAU); g.fill();
  g.strokeStyle = "#1d1b1f"; for (let n = 0; n < 100; n++) { const a = n / 100 * TAU - Math.PI / 2, big = n % 10 === 0, mid = n % 5 === 0, r0 = m * (big ? 0.78 : mid ? 0.84 : 0.88);
    g.lineWidth = big ? 9 : mid ? 6 : 4; g.beginPath(); g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); g.lineTo(m + Math.cos(a) * m * 0.97, m + Math.sin(a) * m * 0.97); g.stroke();
    if (big) { g.save(); g.translate(m + Math.cos(a) * m * 0.66, m + Math.sin(a) * m * 0.66); g.rotate(a + Math.PI / 2); g.font = "400 84px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1d1b1f"; g.fillText(String(n), 0, 0); g.restore(); } }
  g.fillStyle = "#3a404c"; g.beginPath(); g.arc(m, m, m * 0.4, 0, TAU); g.fill(); g.fillStyle = "#525a68"; g.beginPath(); g.arc(m - 14, m - 14, m * 0.34, 0, TAU); g.fill();
  g.fillStyle = "#3a404c"; for (let k = 0; k < 16; k++) { g.save(); g.translate(m, m); g.rotate(k / 16 * TAU); g.fillRect(-12, -m * 0.44, 24, 28); g.restore(); }
  const t = ctex(c); t.anisotropy = 16; return t;
}
function facadeTex(seed, base, lit) {   // a tower's face: a grid of windows; the emissive map lights some of them at night
  const W = 256, H = 1024, c = canvas(W, H), g = c.getContext("2d"), e = canvas(W, H), ge = e.getContext("2d"), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, W, H); ge.fillStyle = "#000"; ge.fillRect(0, 0, W, H);
  const cw = 32, ch = 40; for (let y = 10; y < H - 20; y += ch) for (let x = 8; x < W - 8; x += cw) {
    g.fillStyle = "#26324a"; g.fillRect(x, y, cw - 10, ch - 14); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x, y, cw - 10, 5);
    if (r() < lit) { ge.fillStyle = ["#ffd88a", "#ffe9b8", "#9fd8ff", "#ffc070"][Math.floor(r() * 4)]; ge.fillRect(x, y, cw - 10, ch - 14); } }
  const t = ctex(c), te = ctex(e); for (const q of [t, te]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; } return [t, te];
}
function stoneTex() {   // the plaza: big pale slabs in a grid
  const S = 512, c = canvas(S, S), g = c.getContext("2d"), r = rng(5);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 206 + Math.round(r() * 16); g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x * 128, y * 128, 128, 128); }
  g.strokeStyle = "#9c968a"; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, S); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(S, i * 128); g.stroke(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t;
}
function bannerTex(text, sub) {
  const c = canvas(2048, 384), g = c.getContext("2d"); g.fillStyle = "#b8142e"; g.fillRect(0, 0, 2048, 384);
  g.fillStyle = "#e8b83a"; g.fillRect(0, 18, 2048, 14); g.fillRect(0, 352, 2048, 14);
  g.font = "400 200px 'Luckiest Guy', Nunito"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 18; g.strokeStyle = "#5a0a16"; g.strokeText(text, 1024, sub ? 170 : 200); g.fillStyle = "#ffd84a"; g.fillText(text, 1024, sub ? 170 : 200);
  if (sub) { g.font = "900 64px Nunito"; g.fillStyle = "#ffffff"; g.fillText(sub, 1024, 300); }
  return ctex(c);
}

// ---- the giant screen on the tower: what it shows is drawn each frame it changes
function giantScreen() {
  const Wd = 1600, Hd = 900, c = canvas(Wd, Hd), g = c.getContext("2d"), t = ctex(c); let last = "";
  const ink = (text, x, y, px, fill, stroke = "#0a0a14", lw = 0.14) => { g.font = `400 ${px}px 'Luckiest Guy', Nunito`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = px * lw; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y); };
  // o: { mode: "title" | "promise" | "clock" | "reset" | "opened" | "off", time (seconds left), alarm (0..1), hot, flash }
  function show(o) {
    const key = JSON.stringify(o); if (key === last) return; last = key;
    const bg = g.createLinearGradient(0, 0, 0, Hd); bg.addColorStop(0, "#151a3a"); bg.addColorStop(1, "#0a0c1e"); g.fillStyle = bg; g.fillRect(0, 0, Wd, Hd);
    g.strokeStyle = "rgba(120,160,255,0.08)"; g.lineWidth = 2; for (let x = 0; x < Wd; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, Hd); g.stroke(); }
    if (o.mode === "off") { g.fillStyle = "#05060c"; g.fillRect(0, 0, Wd, Hd); }
    if (o.mode === "title") { ink("THE IMPOSSIBLE", Wd / 2, 300, 190, "#ffffff"); ink("VAULT", Wd / 2, 520, 300, "#ffd23a"); ink("GRAND OPENING TONIGHT", Wd / 2, 760, 80, "#7fd8ff"); }
    if (o.mode === "promise") { ink("OPEN IT BEFORE", Wd / 2, 190, 140, "#ffffff"); ink("THE ALARM FILLS", Wd / 2, 360, 140, "#ff5a6a"); ink("AND KEEP", Wd / 2, 560, 130, "#ffffff"); ink("WHATEVER'S INSIDE!", Wd / 2, 720, 130, "#ffd23a"); }
    if (o.mode === "clock" || o.mode === "reset") {
      const s = Math.max(0, Math.ceil(o.time ?? 0)), mm = Math.floor(s / 60), ss = s % 60, hot = s <= 10;
      ink(`${mm}:${String(ss).padStart(2, "0")}`, Wd / 2, 300, 360, hot ? "#ff4a5a" : "#ffffff");
      // the alarm bar
      const a = clamp(o.alarm ?? 0), bx = 160, by = 600, bw = Wd - 320, bh = 110;
      ink("ALARM", bx + 130, by - 70, 80, a > 0.7 ? "#ff5a6a" : "#9fb0d0");
      g.fillStyle = "#05060c"; g.beginPath(); g.roundRect(bx - 12, by - 12, bw + 24, bh + 24, 40); g.fill(); g.fillStyle = "#262c48"; g.beginPath(); g.roundRect(bx, by, bw, bh, 30); g.fill();
      if (a > 0) { g.fillStyle = a > 0.7 ? (o.flash ? "#ff2a3a" : "#ff8a2a") : a > 0.4 ? "#ffb347" : "#36d46a"; g.beginPath(); g.roundRect(bx, by, Math.max(bh * 0.6, bw * a), bh, 30); g.fill();
        g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.roundRect(bx + 16, by + 14, Math.max(10, bw * a - 32), 20, 10); g.fill(); }
      if (o.mode === "reset") { g.fillStyle = "rgba(160,10,30,0.82)"; g.fillRect(0, 0, Wd, Hd); ink("WRONG!", Wd / 2, 330, 300, "#ffffff"); ink("THE TUMBLERS RESET", Wd / 2, 620, 120, "#ffd23a"); }
      if (o.flash && a > 0.9) { g.fillStyle = "rgba(255,0,30,0.35)"; g.fillRect(0, 0, Wd, Hd); }
    }
    if (o.mode === "opened") { const bg2 = g.createRadialGradient(Wd / 2, Hd / 2, 50, Wd / 2, Hd / 2, Wd * 0.6); bg2.addColorStop(0, "#ffe27a"); bg2.addColorStop(1, "#e89a1a"); g.fillStyle = bg2; g.fillRect(0, 0, Wd, Hd);
      ink("OPENED!", Wd / 2, 380, 380, "#ffffff"); ink("0:01 LEFT", Wd / 2, 700, 120, "#1d1b1f", "#ffffff", 0.06); }
    // a bezel glow so it reads as a lit screen
    g.strokeStyle = "rgba(160,200,255,0.25)"; g.lineWidth = 10; g.strokeRect(5, 5, Wd - 10, Hd - 10);
    t.needsUpdate = true;
  }
  show({ mode: "title" });
  return { tex: t, show };
}

// ---- the vault door, with all its locks; local origin = the hinge axis at the door's centre height
function vaultDoor() {
  const R = DOOR.r, g = new THREE.Group(), steel = std(0x737c8c, 0.42, { metalness: 0.35 }), steelD = std(0x4a5262, 0.45, { metalness: 0.3 }), brass = std(0xe0b048, 0.35, { metalness: 0.4 }), dark = std(0x2a2e38, 0.6);
  const leaf = new THREE.Group(); leaf.position.set(R + 0.18, 0, 0); g.add(leaf);   // the door itself, centred, hung from the hinge on its left
  const body = mesh(new THREE.CylinderGeometry(R, R, 0.7, 72), steel); body.rotation.x = Math.PI / 2; body.position.z = -0.25; leaf.add(body);
  const rim = mesh(new THREE.TorusGeometry(R - 0.06, 0.09, 12, 72), steelD, 0, 0, 0.1); leaf.add(rim);
  const ring2 = mesh(new THREE.TorusGeometry(R * 0.62, 0.05, 10, 64), steelD, 0, 0, 0.1); leaf.add(ring2);
  // bolts round the rim (they slide in when it opens)
  const bolts = []; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 20), brass); b.rotation.z = a + Math.PI / 2; b.position.set(Math.cos(a) * (R + 0.08), Math.sin(a) * (R + 0.08), -0.25); b.userData.a = a; leaf.add(b); bolts.push(b); }
  // the dial in the middle (turns), the pointer above it
  const dialG = new THREE.Group(); dialG.position.set(0, 0, 0.12); leaf.add(dialG);
  const dialBack = mesh(new THREE.CylinderGeometry(0.56, 0.6, 0.12, 64), steelD); dialBack.rotation.x = Math.PI / 2; dialBack.position.z = 0.02; leaf.add(dialBack);
  const dial = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 72), [std(0x8e96a4, 0.35, { metalness: 0.3 }), new THREE.MeshStandardMaterial({ map: dialTex(), roughness: 0.55, metalness: 0.15 }), std(0x8e96a4)], 0, 0, 0.08);
  dial.rotation.x = Math.PI / 2; dial.geometry.rotateY(-Math.PI / 2); dialG.add(dial); dial.userData.noInk = true;
  const knob = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 32), dark, 0, 0, 0.2); knob.rotation.x = Math.PI / 2; dialG.add(knob);
  const ptr = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), std(0xffd23a, 0.4)); ptr.rotation.z = Math.PI; ptr.position.set(0, 0.62, 0.16); leaf.add(ptr);
  // the spoked wheel, lower right
  const wheel = new THREE.Group(); wheel.position.set(1.2, 0.12, 0.16); wheel.scale.setScalar(0.8); leaf.add(wheel);
  wheel.add(mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 48), brass)); wheel.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 20), brass).rotateX(Math.PI / 2));
  for (let k = 0; k < 5; k++) { const s = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.84, 10), brass); s.rotation.z = k / 5 * Math.PI; wheel.add(s); const n = mesh(new THREE.SphereGeometry(0.07, 14, 10), brass); n.position.set(Math.cos(k / 5 * TAU) * 0.48, Math.sin(k / 5 * TAU) * 0.48, 0); wheel.add(n); }
  // the keypad, upper left: six colour buttons in a dark panel
  const keypad = new THREE.Group(); keypad.position.set(-0.78, -1.0, 0.12); keypad.scale.setScalar(0.82); leaf.add(keypad);
  keypad.add(rbox(0.92, 0.66, 0.08, dark, 0, 0, 0, 0.05));
  const keys = COLS.map((col, i) => { const k = rbox(0.22, 0.22, 0.08, std(col, 0.35, { emissive: new THREE.Color(col), emissiveIntensity: 0.12 }), -0.28 + (i % 3) * 0.28, 0.13 - Math.floor(i / 3) * 0.26, 0.06, 0.04); keypad.add(k); return k; });
  // the pin window, upper right: five brass pins riding up and down behind glass, a gold line across
  const pinsG = new THREE.Group(); pinsG.position.set(0.78, -1.0, 0.12); pinsG.scale.setScalar(0.82); leaf.add(pinsG);
  pinsG.add(rbox(0.92, 0.7, 0.08, dark, 0, 0, 0, 0.05)); pinsG.add(box(0.8, 0.56, 0.02, std(0x101422, 0.8), 0, 0, 0.045));
  const pins = Array.from({ length: 5 }, (_, i) => { const p = rbox(0.09, 0.3, 0.06, brass, -0.3 + i * 0.15, 0, 0.07, 0.03); pinsG.add(p); return p; });
  const pinLine = mesh(new THREE.PlaneGeometry(0.8, 0.025), new THREE.MeshBasicMaterial({ color: 0xffd23a, toneMapped: false }), 0, 0, 0.1, false); pinsG.add(pinLine);
  // the drill plate, top centre: a riveted steel square with the weak spot marked
  const plate = new THREE.Group(); plate.position.set(-1.12, 0.12, 0.12); plate.scale.setScalar(0.85); leaf.add(plate);
  plate.add(rbox(0.7, 0.42, 0.08, std(0x8a929e, 0.3, { metalness: 0.4 }), 0, 0, 0, 0.03));
  for (const [x, y] of [[-0.28, 0.15], [0.28, 0.15], [-0.28, -0.15], [0.28, -0.15]]) plate.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), steelD, x, y, 0.05));
  const xMark = new THREE.Group(); xMark.position.set(0.06, 0.02, 0.05); plate.add(xMark); for (const a of [0.78, -0.78]) { const s = box(0.16, 0.03, 0.01, std(0xff3b4e, 0.5), 0, 0, 0); s.rotation.z = a; s.castShadow = false; xMark.add(s); }
  const hole = mesh(new THREE.CircleGeometry(0.04, 20), new THREE.MeshBasicMaterial({ color: 0x15161c }), 0.06, 0.02, 0.06, false); hole.visible = false; plate.add(hole);
  // the frame the door sits in, and two big hinges
  const frame = new THREE.Group(); g.add(frame);
  const fr = mesh(new THREE.TorusGeometry(R + 0.3, 0.26, 16, 80), steelD, R + 0.18, 0, -0.2); frame.add(fr);
  for (const y of [1.05, -1.05]) { frame.add(rbox(0.6, 0.5, 0.5, steelD, -0.05, y, -0.1, 0.08)); leaf.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.62, 20), brass, -R - 0.12, y, -0.1)); }
  // a gold glow that pours out when it opens
  const glowIn = mesh(new THREE.CircleGeometry(R * 0.98, 48), new THREE.MeshBasicMaterial({ color: 0xffc860, toneMapped: false, transparent: true, opacity: 0 }), R + 0.18, 0, -0.62, false); glowIn.userData.noInk = true; g.add(glowIn);
  return { group: g, leaf, dialG, wheel, keys, pins, pinLine, plate, hole, bolts, glowIn, R,
    // number on the dial under the pointer -> rotation (0 at the top, numbers run clockwise)
    setDial(n) { dialG.rotation.z = n / 100 * TAU; },
    setOpen(k) { leaf.parent.rotation.y = 0; g.rotation.y = -k * 1.9; bolts.forEach((b) => { const a = b.userData.a, d = clamp(k * 6) * 0.42; b.position.set(Math.cos(a) * (R + 0.08 - d), Math.sin(a) * (R + 0.08 - d), -0.25); }); glowIn.visible = false; } };   // (the room behind is real now: no glow disc)
}

// ---- the inside of the lock: the wheel pack on its own little stage
function lockGuts() {
  const g = new THREE.Group(), steel = std(0xc0c8d4, 0.3, { metalness: 0.45 }), brass = std(0xe8b850, 0.3, { metalness: 0.45 }), dark = std(0x2a2e3a, 0.5);
  // three wheels on a spindle along z, each with a notch (the gate)
  const wheels = [0, 1, 2].map((i) => { const sh = new THREE.Shape(); const R = 1.2, gate = 0.22;
    sh.absarc(0, 0, R, Math.PI / 2 + gate / 2, Math.PI / 2 - gate / 2 + TAU, false);
    sh.lineTo(Math.cos(Math.PI / 2 - gate / 2) * (R - 0.28), Math.sin(Math.PI / 2 - gate / 2) * (R - 0.28)); sh.lineTo(Math.cos(Math.PI / 2 + gate / 2) * (R - 0.28), Math.sin(Math.PI / 2 + gate / 2) * (R - 0.28)); sh.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.16, 0, TAU, true); sh.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 64 }); geo.translate(0, 0, -0.08);
    const w = mesh(geo, i === 1 ? brass : steel, 0, 0, -0.7 + i * 0.7); g.add(w); return w; });
  const spindle = mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 24), dark, 0, 0, 0); spindle.rotation.x = Math.PI / 2; g.add(spindle);
  const cam = mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.2, 48), dark, 0, 0, 1.35); cam.rotation.x = Math.PI / 2; g.add(cam);
  // the fence: a bar riding on top of the wheels; it drops into the gates when they all line up
  const fence = new THREE.Group(); g.add(fence); fence.add(rbox(0.16, 0.2, 2.3, std(0xff3b4e, 0.4), 0, 0, 0, 0.04)); fence.add(rbox(0.5, 0.9, 0.22, dark, 0, 0.5, -1.25, 0.05));
  // a lever off the fence up to the bolt, so the drop reads
  const bolt = rbox(2.4, 0.34, 0.34, std(0xa8b0bc, 0.3, { metalness: 0.4 }), 1.4, 2.3, -1.25, 0.06); g.add(bolt);
  // the backdrop: a dark blue box lit from the side, so the steel shines
  const back = mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x0c1430, side: THREE.BackSide, fog: false }), 0, 0, 0, false); back.userData.noInk = true; g.add(back);
  const key = new THREE.DirectionalLight(0xfff0d8, 2.4); key.position.set(4, 6, 5); g.add(key, key.target);
  const rimL = new THREE.DirectionalLight(0x6ab8ff, 1.6); rimL.position.set(-6, 2, -4); g.add(rimL, rimL.target);
  g.add(new THREE.AmbientLight(0x8090c0, 0.5));
  return { group: g, wheels, cam, fence, bolt,
    // the wheels' angles (radians; 0 = gate on top) and how far the fence has dropped (0..1)
    set(angles, drop = 0) { wheels.forEach((w, i) => (w.rotation.z = angles[i])); cam.rotation.y = 0; fence.position.y = lerp(1.32, 1.06, drop); bolt.position.x = lerp(1.4, 2.6, clamp(drop * 1.5 - 0.4)); } };
}

export function createVaultPlaza(renderer) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 4000);
  const sun = new THREE.DirectionalLight(0xffb070, 1.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 600; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x6a5a5a, 0.3), amb = new THREE.AmbientLight(0xfff0f0, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xf0b890, 140, 900);
  const world = new THREE.Group(); scene.add(world);

  // ---- the plaza floor, kerbs, planters
  const st = stoneTex(); st.repeat.set(30, 30);
  const ground = mesh(new THREE.PlaneGeometry(240, 240), std(0xffffff, 0.85, { map: st }), 0, 0, 0, false); ground.rotation.x = -Math.PI / 2; ground.userData.noInk = true; world.add(ground);
  const road = mesh(new THREE.PlaneGeometry(600, 600), std(0x4a4e5c, 0.9), 0, -0.02, 0, false); road.rotation.x = -Math.PI / 2; road.userData.noInk = true; world.add(road);

  // ---- the bank tower behind the stage, the giant screen on it
  const bankC = std(0xe8e2d6, 0.6), bankD = std(0x3a4660, 0.5), gold = std(0xe8b83a, 0.35, { metalness: 0.4 });
  const [bt, be] = facadeTex(11, "#e8e2d6", 0.55); bt.repeat.set(4, 3); be.repeat.set(4, 3);
  const bankMat = std(0xffffff, 0.6, { map: bt, emissiveMap: be, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0 });
  const tower = mesh(new THREE.BoxGeometry(34, 96, 16), bankMat, 0, 48, -26); world.add(tower);
  world.add(box(36, 2, 18, bankD, 0, 97, -26)); world.add(box(30, 6, 12, bankC, 0, 100, -26));
  // the bank's front: a wide portico with columns, steps, the name in gold
  world.add(box(16.2, 12, 6, bankC, -11.9, 6, -15.5), box(16.2, 12, 6, bankC, 11.9, 6, -15.5), box(7.6, 12 - (STAGE_Y + 5.6), 6, bankC, 0, (12 + STAGE_Y + 5.6) / 2, -15.5));   // (a gap for the vault room) world.add(box(42, 1.2, 7, bankD, 0, 12.6, -15.5));
  for (let i = -4; i <= 4; i++) { if (Math.abs(i) <= 1) continue; world.add(mesh(new THREE.CylinderGeometry(0.7, 0.8, 11, 24), bankC, i * 4.4, 5.5, -12.2)); }
  const nameP = mesh(new THREE.PlaneGeometry(22, 2.6), new THREE.MeshBasicMaterial({ map: (() => { const c = canvas(2048, 256), q = c.getContext("2d"); q.fillStyle = "#3a4660"; q.fillRect(0, 0, 2048, 256); q.font = "400 170px 'Luckiest Guy', Nunito"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#ffd23a"; q.fillText("GRAND CITY BANK", 1024, 140); return ctex(c); })(), toneMapped: false }), 0, 12.6, -11.98, false);
  nameP.userData.noInk = true; world.add(nameP);
  const scr = giantScreen();
  const screenFrame = rbox(19.6, 11.4, 1, std(0x1a1e2c, 0.5), 0, 34, -17.6, 0.3); world.add(screenFrame);
  const screen = mesh(new THREE.PlaneGeometry(18.6, 10.46), new THREE.MeshBasicMaterial({ map: scr.tex, toneMapped: false }), 0, 34, -17.08, false); screen.userData.noInk = true; world.add(screen);
  const screenGlow = mesh(new THREE.PlaneGeometry(30, 20), glowMat(0x6a9aff, 0.0), 0, 34, -17.0, false); world.add(screenGlow);

  // ---- the stage, the vault block, the door, the banner
  const red = std(0xc8203a, 0.7), stageM = std(0x2a2e3e, 0.5);
  world.add(rbox(26, STAGE_Y, 10, stageM, 0, STAGE_Y / 2, -9.5, 0.08)); world.add(box(26.2, 0.08, 0.3, gold, 0, STAGE_Y - 0.02, -4.5));
  world.add(box(5, 0.02, 9, red, 0, STAGE_Y + 0.01, -8.6));   // the red carpet up to the door
  for (let i = 0; i < 4; i++) world.add(box(5, 0.225, 0.5, stageM, 0, 0.1125 + i * 0.225, -2.75 - i * 0.5 - 1.25));   // steps
  world.add(box(5, 0.02, 3, red, 0, 0.012, -1.2));
  // the vault block: steel all round a square doorway (the door covers it; open, you see into the room)
  const vbM = std(0x5a6474, 0.35, { metalness: 0.3 }), HO = 2.03, HY = STAGE_Y + 2.05;   // the doorway reaches the floor
  world.add(rbox(7.6 / 2 - HO, 5.6, 3, vbM, -(HO + (7.6 / 2 - HO) / 2), STAGE_Y + 2.8, -13.4, 0.1), rbox(7.6 / 2 - HO, 5.6, 3, vbM, HO + (7.6 / 2 - HO) / 2, STAGE_Y + 2.8, -13.4, 0.1));
  world.add(rbox(HO * 2, STAGE_Y + 5.6 - (HY + HO), 3, vbM, 0, (STAGE_Y + 5.6 + HY + HO) / 2, -13.4, 0.05));
  world.add(rbox(8.2, 0.5, 3.4, gold, 0, STAGE_Y + 5.75, -13.4, 0.1));
  const door = vaultDoor(); door.group.position.set(-DOOR.r - 0.18, DOOR.c.y, DOOR.c.z); world.add(door.group);
  const bannerM = new THREE.MeshStandardMaterial({ map: bannerTex("THE IMPOSSIBLE VAULT"), roughness: 0.8 });
  const banner = mesh(new THREE.PlaneGeometry(9, 1.7), bannerM, 0, STAGE_Y + 6.9, -11.75); world.add(banner);
  // velvet ropes and brass posts along the stage front
  for (let i = -6; i <= 6; i++) { if (Math.abs(i) <= 1) continue; world.add(mesh(new THREE.CylinderGeometry(0.06, 0.12, 1.0, 14), gold, i * 2, STAGE_Y + 0.5, -4.9)); world.add(mesh(new THREE.SphereGeometry(0.1, 14, 10), gold, i * 2, STAGE_Y + 1.02, -4.9)); }
  for (let i = -6; i < 6; i++) { if (i >= -2 && i <= 1) continue; const a = V(i * 2, STAGE_Y + 0.92, -4.9), b = V(i * 2 + 2, STAGE_Y + 0.92, -4.9), mid = a.clone().add(b).multiplyScalar(0.5).add(V(0, -0.25, 0));
    world.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 12, 0.04, 8), red)); }
  // the vault room behind the door: gold bars and coins, lit warm
  const room = new THREE.Group(); room.position.set(0, STAGE_Y, -16); world.add(room);
  room.add(box(7, 5.6, 0.3, std(0x4a4030, 0.6), 0, 2.8, -1.85));
  { const rw = std(0x4a4030, 0.6); room.add(box(0.3, 5.6, 3.0, rw, -3.5, 2.8, -0.4), box(0.3, 5.6, 3.0, rw, 3.5, 2.8, -0.4), box(7.2, 0.3, 3.0, rw, 0, 5.6, -0.4), box(7, 0.04, 3.0, std(0x6a5030, 0.7), 0, 0.02, -0.4)); }
  const barM = std(0xffc83a, 0.25, { metalness: 0.5, emissive: new THREE.Color(0x6a4a10), emissiveIntensity: 0.3 });
  const barG = new THREE.BoxGeometry(0.5, 0.18, 0.26); const bars = new THREE.InstancedMesh(barG, barM, 220); let bi = 0; const mtx = new THREE.Matrix4(), r0 = rng(31);
  for (const [cx, cz, n] of [[-1.6, -1.0, 6], [1.5, -0.9, 7], [0, -1.45, 8], [-0.4, 0.2, 3], [2.4, 0.4, 3]]) for (let l = 0; l < n; l++) for (let k = 0; k < n - l; k++) { if (bi >= 220) break;
    mtx.makeRotationY((r0() - 0.5) * 0.15).setPosition(cx + (k - (n - l) / 2) * 0.52, 0.09 + l * 0.19, cz + (l % 2) * 0.1); bars.setMatrixAt(bi++, mtx); }
  bars.count = bi; bars.castShadow = true; room.add(bars);
  const roomLight = new THREE.PointLight(0xffc060, 0, 14, 1.5); roomLight.position.set(0, 3.5, -0.5); room.add(roomLight);

  // ---- props: Nell's crate, the challenger's drill (the bit heats up yellow, red, white; then snaps)
  const crate = new THREE.Group(); world.add(crate); const woodM = std(0xc8945a, 0.7), woodD = std(0x8a5634, 0.7);
  crate.add(rbox(0.8, 0.6, 0.7, woodM, 0, 0.3, 0, 0.03)); for (const y of [0.12, 0.48]) crate.add(box(0.82, 0.08, 0.72, woodD, 0, y, 0)); crate.visible = false;
  const drill = new THREE.Group(); world.add(drill); drill.visible = false;
  const drillBody = rbox(0.5, 0.22, 0.2, std(0xffc81e, 0.45), -0.1, 0, 0, 0.06); drill.add(drillBody); drill.add(rbox(0.12, 0.3, 0.14, std(0x2a2e3a, 0.6), -0.22, -0.2, 0, 0.04));
  drill.add(rbox(0.12, 0.14, 0.14, std(0x2a2e3a, 0.6), 0.2, 0, 0, 0.03));
  const bitM = new THREE.MeshStandardMaterial({ color: 0xb8c0cc, roughness: 0.3, metalness: 0.5, emissive: new THREE.Color(0xff3a10), emissiveIntensity: 0 });
  const bit = mesh(new THREE.CylinderGeometry(0.025, 0.012, 0.36, 12), bitM, 0.44, 0, 0); bit.rotation.z = Math.PI / 2; drill.add(bit);
  const bitTip = mesh(new THREE.CylinderGeometry(0.025, 0.006, 0.14, 12), bitM, 0, 0, 0); world.add(bitTip); bitTip.visible = false;
  function drillAt(pos, rotY, heat = 0, broken = -1) { drill.visible = true; drill.position.copy(pos); drill.rotation.set(0, rotY, 0);
    const h = clamp(heat); bitM.emissive.setRGB(1, lerp(0.2, 0.85, clamp(h * 1.6 - 0.6)), lerp(0.05, 0.6, clamp(h * 2 - 1))); bitM.emissiveIntensity = h * 3;
    bit.scale.y = broken >= 0 ? 0.55 : 1; bit.position.x = broken >= 0 ? 0.34 : 0.44;
    bitTip.visible = broken >= 0; if (broken >= 0) { const a = Math.min(broken, 0.9), f = V(Math.cos(-rotY), 0, Math.sin(-rotY) * -1);
      bitTip.position.copy(pos).add(V(0, 0, 0)).addScaledVector(V(Math.cos(rotY), 0, -Math.sin(rotY)), 0.62 + a * 0.5).add(V(0, a * 1.2 - a * a * 6, 0)); if (bitTip.position.y < STAGE_Y + 0.02) bitTip.position.y = STAGE_Y + 0.02; bitTip.rotation.set(a * 9, 0, a * 14); } }
  // the red drape over the door before the unveiling: k 0 = covering it, 1 = fallen in a heap
  const drapeG = new THREE.PlaneGeometry(5.2, 5.0, 24, 24), dp = drapeG.attributes.position, dp0 = Float32Array.from(dp.array);
  const drape = mesh(drapeG, std(0xc8102e, 0.75, { side: THREE.DoubleSide }), 0, DOOR.c.y + 0.4, DOOR.c.z + 0.55); drape.userData.noInk = true; world.add(drape);
  function uncover(k) { k = clamp(k); drape.visible = k < 0.999; for (let i = 0; i < dp.count; i++) { const x = dp0[i * 3], y = dp0[i * 3 + 1], v = (y + 2.5) / 5;   // v: 0 bottom .. 1 top
      const fall = clamp(k * 1.25 - (1 - v) * 0.25), ny = lerp(y, -2.4 - DOOR.c.y + STAGE_Y + 0.4 + 2.5 + (v * 0.4), fall * fall);
      dp.setXYZ(i, x * (1 + fall * 0.15) + Math.sin(v * 9 + x * 2) * 0.12 * fall, Math.max(ny, -DOOR.c.y + STAGE_Y - 0.38 + v * 0.3), Math.sin(x * 3 + v * 7) * 0.08 + fall * (0.3 + v * 0.8)); }
    dp.needsUpdate = true; drapeG.computeVertexNormals(); }
  uncover(1);
  function crateAt(pos) { crate.visible = true; crate.position.copy(pos); }

  // ---- searchlights and stage spots (night)
  const spots = []; for (const x of [-7, 7]) { const s = new THREE.SpotLight(0xfff0d8, 0, 40, 0.42, 0.5, 1.2); s.position.set(x, 13, 4); s.target.position.set(0, STAGE_Y + 2, -10.5); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; world.add(s, s.target); spots.push(s); }
  const beams = []; for (const [x, z, ph] of [[-30, -30, 0], [30, -30, 1.7], [-60, -60, 3.1], [60, -55, 4.4]]) { const geo = new THREE.CylinderGeometry(0.5, 9, 220, 24, 1, true); geo.translate(0, 110, 0);
    const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    b.position.set(x, 0, z); b.userData = { ph, noInk: true }; world.add(b); beams.push(b); }

  // ---- the skyline: rings of towers round the plaza, every one lit at night
  const towers = [], r1 = rng(7), PAL = ["#7fa8d8", "#e89a7a", "#9ad0c0", "#e8d0a0", "#b0a0d8", "#f0c070", "#8ac0e8", "#d88aa0"];
  const facades = PAL.map((col, i) => { const [t, e] = facadeTex(20 + i, col, 0.5); return [t, e]; });
  for (let i = 0; i < 120; i++) { const a = r1() * TAU, d = 55 + r1() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.8 - 20;
    if (Math.abs(x) < 30 && z > -40 && z < 50) continue; if (Math.abs(x) < 40 && z > 0) continue;   // a clear avenue south (the aerial) if (Math.abs(x) < 22 && z < -12) continue;
    const w = 10 + r1() * 16, h = 18 + r1() * (d < 90 ? 60 : 110), dd = 10 + r1() * 14, fi = i % PAL.length, [t, e] = facades[fi];
    const tt = t.clone(), ee = e.clone(); tt.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(h / 32))); ee.repeat.copy(tt.repeat); tt.needsUpdate = ee.needsUpdate = true;
    const m = std(0xffffff, 0.6, { map: tt, emissiveMap: ee, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0 });
    const b = mesh(new THREE.BoxGeometry(w, h, dd), m, x, h / 2, z, false); b.receiveShadow = false; world.add(b); towers.push(m);
    if (r1() < 0.5) world.add(box(w * 0.6, 3, dd * 0.6, std(0x3a4660, 0.6), x, h + 1.5, z)); }
  towers.push(bankMat);
  // street lamps round the plaza edge
  const lampHeads = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, x = Math.cos(a) * 34, z = Math.sin(a) * 30 + 12; if (z < -6) continue;
    world.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 6, 10), std(0x2a2e3a, 0.5), x, 3, z)); const h = mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false }), x, 6.2, z, false); h.userData.noInk = true; world.add(h); lampHeads.push(h); }

  // ---- the crowd: thousands of little people filling the plaza (instanced bodies + heads, they bob and cheer)
  const CN = 2400, bodyG = new THREE.CapsuleGeometry(0.24, 0.5, 4, 10), headG = new THREE.SphereGeometry(0.25, 14, 10);
  bodyG.translate(0, 0.5, 0); headG.translate(0, 1.18, 0);
  const crowdB = new THREE.InstancedMesh(bodyG, std(0xffffff, 0.7), CN), crowdH = new THREE.InstancedMesh(headG, std(0xf6f4ef, 0.6), CN);
  const CP = [], rc = rng(99), CC = ["#e8343a", "#2f7fe8", "#ffc81e", "#3ccf4e", "#b45cff", "#ff8a2a", "#2bb3a8", "#f0f0f0", "#3a3a4a", "#e85aa0"];
  for (let i = 0; i < CN; i++) { let x, z; do { x = (rc() - 0.5) * 64; z = -3.6 + rc() * 52; } while (Math.abs(x) < 3.2 && z < 6 || (z < -1.5 && Math.abs(x) < 14)); CP.push([x, z, rc() * TAU, 0.85 + rc() * 0.3]); crowdB.setColorAt(i, new THREE.Color(CC[i % CC.length])); }
  crowdB.instanceColor.needsUpdate = true; crowdB.castShadow = crowdH.castShadow = true; crowdB.receiveShadow = crowdH.receiveShadow = true; crowdB.userData.noInk = crowdH.userData.noInk = true;
  world.add(crowdB, crowdH);
  const cm = new THREE.Matrix4(), cq = new THREE.Quaternion(), cs = new THREE.Vector3(), cpv = new THREE.Vector3();
  // cheer: 0 calm sway .. 1 everyone jumping; near: skip people inside this radius of a point (where drawn people stand)
  function crowd(t, cheer = 0, o = {}) { for (let i = 0; i < CN; i++) { const [x, z, ph, s] = CP[i]; let y = Math.abs(Math.sin(t * (2 + cheer * 6) + ph)) * (0.03 + cheer * 0.35) * s;
      if (o.clear && Math.hypot(x - o.clear[0], z - o.clear[1]) < o.clear[2]) y = -50;
      cpv.set(x, y, z); cq.setFromAxisAngle(V(0, 1, 0), Math.atan2(-x, -10 - z)); cs.setScalar(s); cm.compose(cpv, cq, cs); crowdB.setMatrixAt(i, cm); crowdH.setMatrixAt(i, cm); }
    crowdB.instanceMatrix.needsUpdate = crowdH.instanceMatrix.needsUpdate = true; }
  crowd(0);

  // ---- the lock's insides, far off on its own little stage
  const guts = lockGuts(); guts.group.position.set(600, 50, 0); scene.add(guts.group); const GUTS = guts.group.position.clone();

  // ---- the tool shop at the plaza's east edge (for the morning after)
  const shop = new THREE.Group(); shop.position.set(16, 0, 6); shop.rotation.y = -Math.PI / 2; world.add(shop);
  shop.add(rbox(6, 3.4, 3, std(0x2bb3a8, 0.6), 0, 1.7, -1.5, 0.1)); shop.add(box(6.4, 0.3, 3.4, std(0xffd23a, 0.5), 0, 3.5, -1.5));
  const shopWin = mesh(new THREE.PlaneGeometry(4.4, 1.8), std(0x9fd8ff, 0.2, { emissive: new THREE.Color(0x9fd8ff), emissiveIntensity: 0.25 }), 0, 1.6, 0.02, false); shopWin.userData.noInk = true; shop.add(shopWin);
  const shopSign = mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshStandardMaterial({ map: (() => { const c = canvas(1024, 192), q = c.getContext("2d"); q.fillStyle = "#1d1b1f"; q.fillRect(0, 0, 1024, 192); q.font = "400 120px 'Luckiest Guy', Nunito"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillStyle = "#ffd23a"; q.fillText("BETTER TOOLS", 512, 104); return ctex(c); })(), roughness: 0.6 }), 0, 4.15, 0.05, false);
  shop.add(shopSign); shop.add(box(5.4, 0.9, 0.1, std(0x1d1b1f), 0, 4.15, 0)); shop.add(box(6.4, 0.12, 1.6, std(0xff3b4e, 0.6), 0, 2.9, 0.8));

  // ---- moods: dusk, night, dawn
  const sunDir = new THREE.Vector3(), skies = {};
  const MOODS = {
    dusk: { sky: "sunset", az: -0.6, el: 0.22, sun: 0xffa060, si: 1.8, amb: 0xffe0e0, ai: 0.55, hemi: 0.35, fog: 0xf0a888, lights: 0.25, beams: 0, spots: 0.6 },
    night: { sky: "night", az: 2.4, el: 0.55, sun: 0x9ab8ff, si: 0.6, amb: 0x6a80c8, ai: 0.26, hemi: 0.14, fog: 0x1a2448, lights: 1, beams: 1, spots: 0.5 },
    dawn: { sky: "dawn", az: 0.9, el: 0.2, sun: 0xffc8a0, si: 1.7, amb: 0xfff0f0, ai: 0.6, hemi: 0.35, fog: 0xf0c8b8, lights: 0.1, beams: 0, spots: 0 } };
  let mood = null, moodK = null;
  function setMood(m) {
    mood = m; const M = MOODS[m]; moodK = M;
    sunDir.set(Math.cos(M.az) * Math.cos(M.el), Math.sin(M.el), Math.sin(M.az) * Math.cos(M.el));
    const key = m; scene.background = skies[key] ||= paintedSky(M.sky, { az: Math.atan2(sunDir.z, sunDir.x), el: M.el });
    sun.color.set(M.sun); sun.intensity = M.si; amb.color.set(M.amb); amb.intensity = M.ai; hemi.intensity = M.hemi; scene.fog.color.set(M.fog);
    towers.forEach((t) => (t.emissiveIntensity = M.lights * 1.1)); lampHeads.forEach((h) => (h.visible = M.lights > 0.2));
    spots.forEach((s) => (s.intensity = M.spots * 260));
    bankC.color.set(m === "night" ? 0x7c8298 : 0xe8e2d6); bankMat.color.set(m === "night" ? 0x8a90a8 : 0xffffff);   // stone goes blue-grey after dark
  }
  function focus(p, rad = 16) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 250); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  function tick(t) { beams.forEach((b) => { const k = moodK ? moodK.beams : 0; b.material.opacity = 0.09 * k; b.visible = k > 0; b.rotation.z = Math.sin(t * 0.45 + b.userData.ph) * 0.35; b.rotation.x = Math.cos(t * 0.37 + b.userData.ph) * 0.25; }); }
  // the door's state each frame: dial number, keypad flash (index or -1), pins (array of 0..1 heights, set flags), plate (drilled?), open (0..1)
  function vault(o = {}) {
    door.setDial(o.dial ?? 0); door.setOpen(o.open ?? 0);
    door.keys.forEach((k, i) => (k.material.emissiveIntensity = i === o.key ? 2.4 : 0.12));
    door.pins.forEach((p, i) => { const h = o.pins ? o.pins[i] : 0.5; p.position.y = lerp(-0.13, 0.13, h); p.material = o.pinSet && o.pinSet[i] ? pinOn : pinOff; });
    door.hole.visible = !!o.hole; crate.visible = false; drill.visible = false; bitTip.visible = false; roomLight.intensity = (o.open ?? 0) > 0.02 ? 5 : 0;
  }
  const pinOn = std(0x36d46a, 0.35, { emissive: new THREE.Color(0x36d46a), emissiveIntensity: 0.6 }), pinOff = door.pins[0].material;
  setMood("dusk"); focus(V(0, 0, -8));
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.5, radius: 0.5, threshold: 0.9 }, post: {} };
  return { ...set, set, sun, setMood, focus, sunDir, tick, crowd, vault, door, drillAt, crateAt, uncover, screen: scr, screenGlow, guts, GUTS, shop, banner, get mood() { return mood; } };
}
