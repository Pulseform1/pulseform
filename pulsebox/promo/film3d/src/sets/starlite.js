// THE LAST RULE (Night Shift): the Starlite gas station on Route 9, 11 PM to 5 AM.
//   Inside: the register counter (clipboard, register, a little CCTV monitor), the glass storefront (a real reflection:
//   a Reflector added over the glass, so the night glass mirrors the bright store, the way it does), the glass door,
//   two aisles, the wall coolers, fluorescent troffers. Behind the counter: the doorway to the back room (one bare bulb,
//   the back door where deliveries come in, the fusebox, stock boxes, the pump 4 log).
//   Outside: the wet forecourt, the canopy over pumps 1-4 (pump 4 at the end: rusted, its own sickly lamp, a meter),
//   the field beyond in the fog, Route 9 with a sodium lamp and the odd car, rain.
// Everything that happens in the film is posed by the shots; update(t, o) sets the lights and the moving parts.
import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { tex, hdri, canvas, ctex, model, V, clamp, lerp, rng } from "./kit.js";
import { glowSprite } from "./common.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, ...o });
const box = (parent, w, h, d, m, x, y, z, shadow = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; b.receiveShadow = true; parent.add(b); return b; };
const pbrM = (id, rep, o = {}, Phys = THREE.MeshStandardMaterial) => new Phys({ map: tex(`tex/${id}/diff.jpg`, true, rep), normalMap: tex(`tex/${id}/nor_gl.jpg`, false, rep), roughnessMap: tex(`tex/${id}/rough.jpg`, false, rep), ...o });
function paint(w, h, draw, rep) { const c = canvas(w, h); draw(c.getContext("2d"), w, h); const t = ctex(c); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }

// the store front is the plane z = FRONT; the counter top is at y = 1.0; the clerk stands at z ~ +0.8
export const FRONT = -3.4, CTR = 1.0, EYE = V(0.05, 1.63, 0.9), PUMPS = [V(-5, 0, -9.2), V(-2, 0, -9.2), V(1, 0, -9.2), V(4.6, 0, -9.4)];

// the rules on the clipboard (the game's own words, night by night)
export const RULES = [
  [1, "If a customer has NO REFLECTION in the glass, LOOK DOWN and keep your eyes down until they leave. Never serve them."],
  [1, "Pump 4 is broken. Never turn it on, no matter who asks."],
  [2, "If the lights flicker three times, LOCK THE DOOR right away."],
  [2, "The restroom closes at 2:00 AM."],
  [3, "Never answer the phone between 2:00 and 3:00 AM."],
  [3, "If the radio starts talking to YOU, switch it OFF."],
  [4, "If anyone asks what time it is, tell them it is closing time."],
  [4, "Never tell a customer your name. Not even the regulars."],
  [5, "If the camera shows someone in the store that you cannot see, press the ALARM."],
  [5, "Do not leave the counter before 5:00 AM. Not for anyone. Not even for me."],
  [6, "Never touch breaker 4, the red one with the tape."],
  [7, "Never open the back door for THREE knocks."],
  [7, "An empty aisle is a place for something to stand."],
  [8, "If something behind you starts whistling, do NOT turn around until it stops."],
  [8, "If your reflection in the glass moves when you do not, LOOK DOWN until it stops."],
];

export const SHORT = ["No reflection in the glass? LOOK DOWN. Never serve them.", "Pump 4 is broken. NEVER turn it on.", "Lights flicker 3 times: LOCK THE DOOR.", "Never answer the phone 2-3 AM.", "Never tell a customer your name.", "Don't leave the counter before 5:00.", "Never open the back door for 3 knocks.", "Whistling behind you? DON'T turn around.", "Your reflection moves? LOOK DOWN."];
function clipboardTex(n = 9, hi = -1) {
  return paint(900, 1240, (g, w, h) => {
    g.fillStyle = "#d8d0bc"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(90,70,40,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 3); }
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(120,90,50,${0.05 + Math.random() * 0.06})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 40 + Math.random() * 90, 0, 7); g.fill(); }
    g.strokeStyle = "rgba(60,90,160,.22)"; g.lineWidth = 2; for (let y = 200; y < h; y += 104) { g.beginPath(); g.moveTo(30, y + 18); g.lineTo(w - 30, y + 18); g.stroke(); }
    g.fillStyle = "#121216"; g.font = "700 50px 'Chakra Petch', sans-serif"; g.fillText("STARLITE  NIGHT SHIFT", 60, 96);
    g.font = "400 34px 'Permanent Marker', sans-serif"; g.fillStyle = "#26262c"; g.fillText("THE RULES. They are not a joke.", 60, 150);
    SHORT.slice(0, n).forEach((r, i) => { g.save(); g.translate(60, 210 + i * 104); g.rotate((Math.sin(i * 7.3) * 0.012)); g.fillStyle = i === hi ? "#7a0a0a" : "#101014"; g.font = "400 40px 'Permanent Marker', sans-serif";
      let fs = 40; while (g.measureText(`${i + 1}. ${r}`).width > 790 && fs > 26) { fs -= 2; g.font = `400 ${fs}px 'Permanent Marker', sans-serif`; } g.fillText(`${i + 1}. ${r}`, 0, 0); g.restore(); });
    g.font = "400 38px 'Permanent Marker', sans-serif"; g.fillStyle = "#101014"; g.fillText("- Ray", w - 230, h - 50);
  });
}

function pumpFace(n, { rusty = false } = {}) {
  return paint(256, 640, (g, w, h) => {
    g.fillStyle = rusty ? "#6a6456" : "#d8dad6"; g.fillRect(0, 0, w, h);
    if (rusty) for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${40 + Math.random() * 30},20,${Math.random() * 0.4})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 14, 0, 7); g.fill(); }
    g.fillStyle = rusty ? "#5a1a14" : "#b01e24"; g.fillRect(0, 0, w, 110); g.fillStyle = "#fff"; g.font = "700 90px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText(String(n), w / 2, 90);
    g.fillStyle = "#101214"; g.fillRect(28, 150, w - 56, 150);
    g.fillStyle = rusty ? "#1a1a14" : "#2a2c2a"; g.fillRect(40, 340, w - 80, 120);
    g.fillStyle = rusty ? "#3a2a1a" : "#7a7c78"; for (let i = 0; i < 3; i++) g.fillRect(40 + i * 62, 490, 50, 60);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, h - 40, w, 40);
    if (rusty) { g.fillStyle = "#e8e0c8"; g.fillRect(30, 360, w - 60, 70); g.fillStyle = "#8a1010"; g.font = "700 38px 'Permanent Marker', sans-serif"; g.fillText("OUT OF ORDER", w / 2, 410); }
  });
}

export async function createStarlite(renderer) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020306); scene.fog = new THREE.FogExp2(0x07090c, 0.045);
  const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.02, 300); camera.layers.enable(1);
  const sky = await hdri(renderer, scene, "qwantani_night_puresky_2k.hdr", { env: 0.18, bg: 0 }); sky.apply(scene, 0.18, 0); scene.background = new THREE.Color(0x020306);

  // ---------------------------------------------------------------- materials
  const tileM = pbrM("long_white_tiles", [4, 4], { color: 0x7a786c, roughness: 0.45 });
  const wallM = pbrM("painted_concrete", [3, 1.2], { color: 0xb8b2a2 });
  const extWallM = pbrM("concrete_wall_008", [4, 1.5], { color: 0x8a8478 });
  const asphaltM = pbrM("asphalt_02", [18, 18], { color: 0x6a6a6a, clearcoat: 1, clearcoatRoughness: 0.22, envMapIntensity: 1.2 }, THREE.MeshPhysicalMaterial);
  const metalM = std(0x2a2c30, { metalness: 0.8, roughness: 0.35 }), alumM = std(0x8a8e92, { metalness: 0.9, roughness: 0.3 }), blackM = std(0x0b0c0e, { roughness: 0.5 });
  const ceilT = paint(256, 256, (g, w, h) => { g.fillStyle = "#cfcbbf"; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(80,70,50,${Math.random() * 0.12})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = "#8a8a86"; g.fillRect(0, 0, w, 5); g.fillRect(0, 0, 5, h); g.fillStyle = "rgba(120,90,40,.25)"; g.beginPath(); g.arc(170, 140, 40, 0, 7); g.fill(); }, [14, 10]);
  const ceilM = std(0xffffff, { map: ceilT, roughness: 0.9 });

  // ---------------------------------------------------------------- the store (x -4.6..3.6, z FRONT..1.9, back room z 1.9..5.2)
  const store = new THREE.Group(); scene.add(store);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 9), tileM); floor.rotation.x = -Math.PI / 2; floor.position.set(-0.5, 0.001, 0.9); floor.receiveShadow = true; store.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 5.4), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(-0.5, 2.9, -0.75); store.add(ceil);
  box(store, 0.2, 3.3, 9, extWallM, -4.7, 1.65, 0.9); box(store, 0.2, 3.3, 9, extWallM, 3.7, 1.65, 0.9);   // side walls
  const innerL = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.9), wallM); innerL.rotation.y = Math.PI / 2; innerL.position.set(-4.59, 1.45, 0.9); store.add(innerL);
  const innerR = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.9), wallM); innerR.rotation.y = -Math.PI / 2; innerR.position.set(3.59, 1.45, 0.9); store.add(innerR);
  // the wall behind the clerk (z 1.9) with the doorway to the back room (x -2.6..-1.6)
  box(store, 2.0, 2.9, 0.16, wallM, -3.6, 1.45, 1.95); box(store, 5.2, 2.9, 0.16, wallM, 1.0, 1.45, 1.95); box(store, 1.0, 0.75, 0.16, wallM, -2.1, 2.52, 1.95);
  box(store, 8.6, 0.3, 9.2, extWallM, -0.5, 3.15, 0.9);   // roof
  // the storefront: bulkhead, header, mullions, glass; the door at x 1.9..2.9
  box(store, 8.4, 0.45, 0.14, metalM, -0.5, 0.225, FRONT); box(store, 8.4, 0.42, 0.14, metalM, -0.5, 2.69, FRONT);
  for (const x of [-4.55, -2.5, -0.45, 1.4, 2.45, 3.55]) box(store, 0.07, 2.05, 0.12, alumM, x, 1.47, FRONT);
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0x9fb2b8, roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.03), glassM); glass.position.set(-0.5, 1.465, FRONT); store.add(glass);
  // the reflection: the night glass mirrors the store (added on top of whatever is outside)
  const refl = new Reflector(new THREE.PlaneGeometry(8.1, 2.03), { textureWidth: 720, textureHeight: 1280, clipBias: 0.002, multisample: 4, shader: {
    name: "NightGlass", uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, k: { value: 0.32 }, smear: { value: 0 } },
    vertexShader: "uniform mat4 textureMatrix; varying vec4 vUv; varying vec2 vP; void main() { vUv = textureMatrix * vec4(position, 1.0); vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform float k, smear; varying vec4 vUv; varying vec2 vP;
      float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() { vec3 c = texture2DProj(tDiffuse, vUv).rgb; float s = 0.85 + 0.15 * h(floor(vP * vec2(40.0, 30.0)));
        gl_FragColor = vec4(c * k * s, 1.0); }` } });
  refl.position.set(-0.5, 1.465, FRONT + 0.012); refl.material.transparent = true; refl.material.blending = THREE.AdditiveBlending; refl.material.depthWrite = false; refl.renderOrder = 5; store.add(refl);
  const dropsT = paint(1024, 512, (g, w, h) => { for (let i = 0; i < 1400; i++) { const x = Math.random() * w, y = Math.random() * h, r = 0.7 + Math.random() * 2.2; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); if (Math.random() < 0.06) { g.fillStyle = "rgba(220,230,255,.1)"; g.fillRect(x - 0.6, y, 1.2, 20 + Math.random() * 90); } } });
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.03), new THREE.MeshBasicMaterial({ map: dropsT, transparent: true, opacity: 0.1, depthWrite: false, fog: false })); wet.position.set(-0.5, 1.465, FRONT - 0.01); store.add(wet);
  // the door: a push bar, the lock cylinder, a hanging OPEN sign, the hours on the glass
  const door = new THREE.Group(); door.position.set(2.45, 0, FRONT); store.add(door);
  box(door, 0.9, 0.06, 0.04, alumM, 0.5, 1.02, 0.05); const lockCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 16), std(0xc8b070, { metalness: 1, roughness: 0.3 })); lockCyl.rotation.x = Math.PI / 2; lockCyl.position.set(0.12, 1.1, 0.06); door.add(lockCyl);
  const lockBar = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.028, 0.005), blackM); lockBar.position.set(0, 0, 0.017); lockCyl.add(lockBar); lockBar.rotation.set(-Math.PI / 2, 0, 0);
  const hoursT = paint(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.85)"; g.font = "700 46px Inter, sans-serif"; g.textAlign = "center"; g.fillText("STARLITE", w / 2, 90); g.font = "600 30px Inter, sans-serif"; ["OPEN 24 HOURS", "NIGHT CLERK ON DUTY", "11 PM - 5 AM", "", "NO CASH KEPT", "IN REGISTER"].forEach((l, i) => g.fillText(l, w / 2, 160 + i * 46)); });
  const hours = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: hoursT, transparent: true, depthWrite: false })); hours.position.set(0.5, 1.6, -0.005); hours.rotation.y = Math.PI; door.add(hours);
  // the counter
  const ctrTop = new THREE.MeshPhysicalMaterial({ color: 0x3a3632, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const ctrFront = pbrM("painted_concrete", [2, 1], { color: 0x8a2a26 });
  const counter = new THREE.Group(); store.add(counter);
  const top = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.05, 0.8, 2, 0.01), ctrTop); top.position.set(0.1, CTR - 0.025, 0); top.castShadow = top.receiveShadow = true; counter.add(top);
  box(counter, 3.1, CTR - 0.05, 0.7, ctrFront, 0.1, (CTR - 0.05) / 2, 0); box(counter, 3.2, 0.06, 0.04, alumM, 0.1, 0.92, -0.4);
  const stripT = paint(1024, 64, (g, w, h) => { g.fillStyle = "#e8b81e"; g.fillRect(0, 0, w, h); g.fillStyle = "#14161a"; g.font = "700 40px 'Chakra Petch', sans-serif"; for (let x = 20; x < w; x += 330) g.fillText("STARLITE", x, 46); });
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.12), std(0xffffff, { map: stripT, roughness: 0.6 })); strip.position.set(0.1, 0.74, -0.352); strip.rotation.y = Math.PI; counter.add(strip);
  // the register
  const reg = new THREE.Group(); reg.position.set(-0.55, CTR, 0.1); counter.add(reg);
  box(reg, 0.42, 0.12, 0.4, std(0x1c1d20, { roughness: 0.45 }), 0, 0.06, 0); const keysT = paint(256, 256, (g, w, h) => { g.fillStyle = "#26282c"; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) { g.fillStyle = x > 3 ? "#7a2a24" : "#c8c8c0"; g.fillRect(14 + x * 40, 14 + y * 46, 32, 36); } });
  const keys = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), std(0xffffff, { map: keysT, roughness: 0.5 })); keys.rotation.x = -Math.PI / 2 + 0.25; keys.position.set(0, 0.13, 0.04); reg.add(keys);
  box(reg, 0.3, 0.2, 0.04, std(0x1c1d20), 0, 0.24, -0.12); const regScrT = paint(256, 128, (g, w, h) => { g.fillStyle = "#031006"; g.fillRect(0, 0, w, h); g.fillStyle = "#3dff7a"; g.font = "700 54px 'Chakra Petch', sans-serif"; g.fillText("0.00", 60, 84); });
  const regScr = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshBasicMaterial({ map: regScrT, toneMapped: false })); regScr.position.set(0, 0.25, -0.098); reg.add(regScr); regScr.material.color.setScalar(0.6);
  // the clipboard
  const clipT = clipboardTex(); const clip = new THREE.Group(); clip.position.set(0.32, CTR + 0.006, 0.24); clip.rotation.y = -0.08; counter.add(clip);
  const board = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.006, 0.35, 2, 0.003), std(0x7a5a36, { roughness: 0.6 })); board.castShadow = board.receiveShadow = true; clip.add(board);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.23, 0.316), std(0xa8a298, { map: clipT, roughness: 0.85 })); paper.rotation.x = -Math.PI / 2; paper.position.set(0, 0.0045, 0.012); paper.receiveShadow = true; clip.add(paper);
  box(clip, 0.1, 0.012, 0.035, alumM, 0, 0.008, -0.16);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14, 10), std(0x101014)); pen.rotation.set(Math.PI / 2, 0, 0.6); pen.position.set(0.17, 0.005, 0.05); clip.add(pen);
  // the CCTV monitor (its picture is a render target the shots fill in)
  const mon = new THREE.Group(); mon.position.set(1.3, CTR, 0.12); mon.rotation.y = -0.55; counter.add(mon);
  box(mon, 0.32, 0.27, 0.26, std(0x2a2a28, { roughness: 0.6 }), 0, 0.135, 0); const monScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.2), new THREE.MeshBasicMaterial({ color: 0x223322, toneMapped: false })); monScreen.position.set(0, 0.14, 0.131); mon.add(monScreen);
  // a bell, a lotto stand, gum racks on the counter front
  const alarmBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.025, 24), std(0xb01010, { roughness: 0.3, emissive: 0x300000 })); alarmBtn.position.set(0.95, CTR + 0.012, 0.3); counter.add(alarmBtn);
  // the wall behind the clerk: a cigarette rack, a clock, the phone
  const rackT = paint(1024, 512, (g, w, h) => { g.fillStyle = "#16161a"; g.fillRect(0, 0, w, h); const r = rng(5); for (let y = 0; y < 14; y++) for (let x = 0; x < 44; x++) { const c = ["#5a544a", "#4a1616", "#16223a", "#6a645a", "#1e3424", "#5a4618"][Math.floor(r() * 6)]; g.fillStyle = c; g.fillRect(4 + x * 23.2, 6 + y * 36, 20, 30); g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(6 + x * 23.2, 10 + y * 36, 15, 6); } g.fillStyle = "rgba(0,0,0,.5)"; for (let y = 0; y < 14; y++) g.fillRect(0, 34 + y * 36, w, 4); });
  const rack = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), std(0xffffff, { map: rackT, roughness: 0.6 })); rack.position.set(1.0, 1.75, 1.86); rack.rotation.y = Math.PI; store.add(rack);
  const clockT = paint(256, 128, (g, w, h) => { g.fillStyle = "#050505"; g.fillRect(0, 0, w, h); });
  const clockC = clockT.image, clockFace = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.22), new THREE.MeshBasicMaterial({ map: clockT, toneMapped: false })); clockFace.position.set(2.6, 2.45, 1.86); clockFace.rotation.y = Math.PI; store.add(clockFace);
  function setClock(str) { const g = clockC.getContext("2d"); g.fillStyle = "#050505"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#ff3324"; g.shadowColor = "#ff2a1a"; g.shadowBlur = 14; g.font = "700 86px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText(str, 128, 96); g.shadowBlur = 0; clockT.needsUpdate = true; }
  setClock("2:14");
  // the aisles (two gondolas along z) and the wall coolers
  const shelfM = std(0xd8d6d0, { roughness: 0.5, metalness: 0.3 });
  const prodGeo = new THREE.BoxGeometry(1, 1, 1), prodM = std(0xffffff, { roughness: 0.55 }), nProd = 520, prods = new THREE.InstancedMesh(prodGeo, prodM, nProd); prods.castShadow = true; prods.receiveShadow = true; store.add(prods);
  const PCOL = [0x8a2a26, 0xb08a30, 0x2a3a6a, 0xb8b0a0, 0x34563a, 0x5a3a5a, 0xa8602a, 0x222222, 0x3a7a8a], r = rng(11), mtx = new THREE.Matrix4(), col = new THREE.Color(); let pi = 0;
  const aisles = [];
  for (const ax of [-1.55, -3.25]) {
    const g = new THREE.Group(); g.position.set(ax, 0, -1.6); store.add(g); aisles.push(g);
    box(g, 0.08, 1.6, 2.4, shelfM, 0, 0.8, 0); for (const y of [0.12, 0.5, 0.88, 1.26]) { box(g, 0.7, 0.03, 2.4, shelfM, 0, y, 0); }
    box(g, 0.72, 0.2, 0.06, std(0xb01e24, { roughness: 0.5 }), 0, 1.7, -1.22);
    for (const s of [-1, 1]) for (const y of [0.13, 0.51, 0.89, 1.27]) for (let z = -1.12; z < 1.12;) {
      const w = 0.05 + r() * 0.08, hh = 0.08 + r() * 0.16, d = 0.1 + r() * 0.12;
      if (ax === -1.55 && s === -1 && y === 0.89 && z > -0.3 && z < 0.5) { z += w + 0.01; continue; }   // an empty stretch of shelf (aisle facing the other aisle)
      if (pi < nProd) { mtx.compose(V(ax + s * (0.2 + r() * 0.04), y + 0.015 + hh / 2, -1.6 + z + w / 2), new THREE.Quaternion(), V(d, hh, w)); prods.setMatrixAt(pi, mtx); col.setHex(PCOL[Math.floor(r() * PCOL.length)]).multiplyScalar(0.35 + r() * 0.35); prods.setColorAt(pi, col); pi++; }
      z += w + 0.01; }
  }
  prods.count = pi;
  const coolT = paint(512, 1024, (g, w, h) => { g.fillStyle = "#0e1418"; g.fillRect(0, 0, w, h); const r2 = rng(3); for (let s = 0; s < 5; s++) { g.fillStyle = "#3a4248"; g.fillRect(0, 180 + s * 190, w, 8); for (let x = 10; x < w - 30; x += 34) { const c = ["#c8202a", "#e8e8e8", "#2a8a3a", "#f0a020", "#2a5ac8", "#101010"][Math.floor(r2() * 6)]; g.fillStyle = c; g.fillRect(x, 60 + s * 190, 26, 120); g.fillStyle = "rgba(255,255,255,.25)"; g.fillRect(x + 4, 70 + s * 190, 5, 100); } } });
  for (let i = 0; i < 4; i++) {
    const cd = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.0), new THREE.MeshStandardMaterial({ color: 0xffffff, map: coolT, emissive: 0xc8e8ff, emissiveMap: coolT, emissiveIntensity: 0.55, roughness: 0.15 })); cd.rotation.y = Math.PI / 2; cd.position.set(-4.58, 1.15, -2.7 + i * 0.95); store.add(cd);
    box(store, 0.06, 2.1, 0.05, alumM, -4.55, 1.15, -3.15 + i * 0.95);
  }
  const coolL = new THREE.RectAreaLight(0xbfe0ff, 1.6, 3.8, 2.0); coolL.position.set(-4.5, 1.15, -1.3); coolL.lookAt(0, 1.15, -1.3); store.add(coolL);
  // the ceiling troffers (emissive panels) and their light
  const tubeM = new THREE.MeshBasicMaterial({ color: 0xeef6ff, toneMapped: false }), troffers = [];
  for (const [x, z] of [[-3.1, -2.4], [-0.6, -2.4], [1.9, -2.4], [-3.1, -0.4], [-0.6, -0.3], [1.9, -0.3], [-0.6, 1.2], [1.9, 1.2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), tubeM.clone()); p.rotation.x = Math.PI / 2; p.position.set(x, 2.885, z); store.add(p); troffers.push(p); }
  const areaA = new THREE.RectAreaLight(0xe0f4ec, 1.3, 6, 1.6); areaA.position.set(-0.6, 2.86, -2.3); areaA.lookAt(-0.6, 0, -2.3); store.add(areaA);
  const areaB = new THREE.RectAreaLight(0xe0f4ec, 1.2, 6, 1.6); areaB.position.set(-0.6, 2.86, -0.35); areaB.lookAt(-0.6, 0, -0.35); store.add(areaB);
  const areaC = new THREE.RectAreaLight(0xe0f4ec, 1.1, 3.5, 1.2); areaC.position.set(0.6, 2.86, 1.2); areaC.lookAt(0.6, 0, 1.2); store.add(areaC);
  const key = new THREE.SpotLight(0xe8f6ee, 5, 7, 0.95, 0.9, 1.6); key.position.set(0.0, 2.8, 0.3); key.target.position.set(0, 0.5, -0.8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.radius = 4; store.add(key, key.target);
  const youFill = new THREE.PointLight(0xe8f2ec, 0, 2.6, 1.4); store.add(youFill);
  const alarmL = new THREE.PointLight(0xff1010, 0, 9, 1.5); alarmL.position.set(0.5, 2.6, -0.5); store.add(alarmL);
  const alarmLamp = glowSprite(0xff2020, 0.5, 0); alarmLamp.position.set(3.3, 2.6, 1.7); store.add(alarmLamp);

  // ---------------------------------------------------------------- the back room (behind the clerk, through the doorway)
  const back = new THREE.Group(); scene.add(back);
  const bwM = pbrM("concrete_wall_008", [2, 1], { color: 0x6a6458 });
  box(back, 0.16, 2.9, 3.3, bwM, -4.6, 1.45, 3.55); box(back, 0.16, 2.9, 3.3, bwM, -0.5, 1.45, 3.55);
  box(back, 1.55, 2.9, 0.16, bwM, -3.85, 1.45, 5.2); box(back, 1.6, 2.9, 0.16, bwM, -1.3, 1.45, 5.2); box(back, 1.0, 0.75, 0.16, bwM, -2.6, 2.52, 5.2);
  const bceil = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), std(0x2a2824)); bceil.rotation.x = Math.PI / 2; bceil.position.set(-2.55, 2.9, 3.55); back.add(bceil);
  const backDoor = new THREE.Group(); backDoor.position.set(-3.1, 0, 5.12); back.add(backDoor);   // hinge on the left (seen from inside)
  const bdM = pbrM("rusty_metal_02", [1, 2], { color: 0x3a3e42, metalness: 0.4 });
  const bdLeaf = box(backDoor, 0.98, 2.12, 0.05, bdM, 0.5, 1.06, 0); bdLeaf.castShadow = true;
  const handle = new THREE.Group(); handle.position.set(0.88, 1.02, -0.05); backDoor.add(handle);
  const hbar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 12), alumM); hbar.rotation.z = Math.PI / 2; hbar.position.x = -0.07; handle.add(hbar);
  const hrose = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 20), alumM); hrose.rotation.x = Math.PI / 2; handle.add(hrose);
  const bolt = new THREE.Group(); bolt.position.set(0.86, 1.35, -0.05); backDoor.add(bolt);
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.012, 32), std(0xb8a070, { metalness: 1, roughness: 0.35 })); rose.rotation.x = Math.PI / 2; bolt.add(rose); const thumb = new THREE.Mesh(new RoundedBoxGeometry(0.014, 0.05, 0.022, 2, 0.005), std(0xc8b070, { metalness: 1, roughness: 0.3 })); thumb.position.z = -0.016; bolt.add(thumb);
  const boltT = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.018), alumM); boltT.position.set(0.06, 0, -0.005); bolt.add(boltT);
  const gapM = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }); const gap = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.012), gapM); gap.position.set(-2.6, 0.006, 5.1); gap.rotation.y = Math.PI; back.add(gap);
  const gapL = new THREE.SpotLight(0xffc020, 0, 2.6, 1.2, 1, 2); gapL.position.set(-2.6, 0.02, 5.08); gapL.target.position.set(-2.6, 0, 4.2); back.add(gapL, gapL.target);
  const bulbS = glowSprite(0xffd8a0, 0.35, 0.9); bulbS.position.set(-2.55, 2.55, 3.6); back.add(bulbS);
  const bulbM = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 10), new THREE.MeshBasicMaterial({ color: 0xfff0d0, toneMapped: false })); bulbM.position.copy(bulbS.position); back.add(bulbM);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.32), blackM); cord.position.set(-2.55, 2.75, 3.6); back.add(cord);
  const bulb = new THREE.PointLight(0xffc890, 5, 7, 1.6); bulb.position.set(-2.55, 2.5, 3.6); bulb.castShadow = false; bulb.shadow.mapSize.set(1024, 1024); bulb.shadow.bias = -0.002; back.add(bulb);
  // the fusebox (right wall), breaker 4 red with tape
  const fuse = new THREE.Group(); fuse.position.set(-0.6, 1.5, 3.2); fuse.rotation.y = -Math.PI / 2; back.add(fuse);
  box(fuse, 0.5, 0.7, 0.1, std(0x6a6c66, { metalness: 0.5, roughness: 0.5 }), 0, 0, 0);
  for (let i = 0; i < 6; i++) { const b = box(fuse, 0.08, 0.05, 0.04, i === 3 ? std(0xb01010) : std(0x1a1a1a), -0.12 + (i % 2) * 0.24, 0.2 - Math.floor(i / 2) * 0.16, 0.06, false); if (i === 3) box(fuse, 0.1, 0.022, 0.045, std(0xd8d0a0), b.position.x, b.position.y, 0.065, false); }
  // the pump 4 log, stock boxes
  const logT = paint(512, 700, (g, w, h) => { g.fillStyle = "#d8d0b8"; g.fillRect(0, 0, w, h); g.fillStyle = "#14141a"; g.font = "700 30px 'Chakra Petch', sans-serif"; g.fillText("PUMP 4 - MAINTENANCE LOG", 24, 50);
    g.font = "600 19px Inter, sans-serif"; [["06/02/1962", "Pump set over the old fixture."], ["", "Ground warm to the touch."], ["11/14/1962", "Meter reads 0.4 gal. Tank is"], ["", "not connected to anything."], ["03/09/1971", "Running with the breaker off."], ["08/22/1984", "Meter 3.0 gal."], ["10/30/1997", "Breaker 4 taped. DO NOT FLIP."], ["", "Gary did not clock out."], ["03/17", "Meter 7.0 gal. D. Reyes did"], ["", "not clock out."]].forEach(([d, t], i) => { g.fillStyle = "#3a3a44"; g.fillText(d, 24, 110 + i * 54); g.fillStyle = "#14141a"; g.fillText(t, 160, 110 + i * 54); }); });
  const log = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), std(0xffffff, { map: logT })); log.position.set(-1.7, 1.45, 5.11); log.rotation.y = Math.PI; back.add(log);
  const boxM = pbrM("plywood", [1, 1], { color: 0xb08a5a });
  [[-4.1, 0.25, 2.5, 0.5], [-4.1, 0.75, 2.5, 0.45], [-4.15, 0.25, 3.1, 0.5], [-3.9, 0.22, 4.4, 0.44]].forEach(([x, y, z, s]) => { const b = box(back, s, s, s * 0.8, boxM, x, y, z); b.rotation.y = (x + z) * 0.3; });

  // ---------------------------------------------------------------- outside
  const out = new THREE.Group(); scene.add(out);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 120), asphaltM); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -50); ground.receiveShadow = true; out.add(ground);
  box(out, 9, 0.14, 1.6, pbrM("concrete_floor_02", [4, 1], { color: 0x8a8880 }), -0.5, 0.07, FRONT - 0.85);   // the walk in front of the store
  // the canopy over pumps 1-4
  const canopy = new THREE.Group(); out.add(canopy);
  const fasciaT = paint(2048, 128, (g, w, h) => { g.fillStyle = "#e8e6e0"; g.fillRect(0, 0, w, h); g.fillStyle = "#b01e24"; g.fillRect(0, 70, w, 40); g.fillStyle = "#e8b81e"; g.fillRect(0, 60, w, 10); g.fillStyle = "#b01e24"; g.font = "700 56px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText("STARLITE", w / 2, 52); });
  const fasciaM = std(0xffffff, { map: fasciaT, roughness: 0.5 });
  const cy = 4.7; box(canopy, 13, 0.55, 6.4, std(0xe0ded8, { roughness: 0.6 }), -0.4, cy, -9.3);
  const fF = new THREE.Mesh(new THREE.PlaneGeometry(13.02, 0.56), fasciaM); fF.position.set(-0.4, cy, -12.51); fF.rotation.y = Math.PI; canopy.add(fF);
  const fB = new THREE.Mesh(new THREE.PlaneGeometry(13.02, 0.56), fasciaM); fB.position.set(-0.4, cy, -6.09); canopy.add(fB);
  for (const x of [-3.5, 2.8]) box(canopy, 0.32, cy, 0.32, std(0xd8d6d0, { roughness: 0.5 }), x, cy / 2, -9.3);
  const panels = []; for (let i = 0; i < 4; i++) for (const z of [-10.6, -8.0]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8), new THREE.MeshBasicMaterial({ color: 0xe8fff0, toneMapped: false })); p.rotation.x = Math.PI / 2; p.position.set(-5 + i * 3.1, cy - 0.28, z); canopy.add(p); panels.push(p); }
  panels[7].material.color.setHex(0x101010);   // the light over pump 4 is dead
  const canA = new THREE.RectAreaLight(0xdcffe8, 2.0, 9, 4.4); canA.position.set(-1.6, cy - 0.3, -9.3); canA.lookAt(-1.6, 0, -9.3); canopy.add(canA);
  const canKey = new THREE.SpotLight(0xd8ffe8, 26, 16, 0.9, 0.7, 1.4); canKey.position.set(-1.0, cy - 0.35, -9.0); canKey.target.position.set(-1.0, 0, -8.5); canKey.castShadow = true; canKey.shadow.mapSize.set(1024, 1024); canKey.shadow.bias = -0.0005; canopy.add(canKey, canKey.target);
  // the pump islands
  const pumpLamp4 = new THREE.PointLight(0xd8e070, 2.5, 6, 1.6), pumps = [];
  PUMPS.forEach((p, i) => {
    const g = new THREE.Group(); g.position.copy(p); out.add(g); pumps.push(g);
    box(g, 1.1, 0.16, 2.4, pbrM("concrete_floor_02", [1, 2], { color: i === 3 ? 0x5a5650 : 0x8a8880 }), 0, 0.08, 0);
    const faceT = pumpFace(i + 1, { rusty: i === 3 }), bodyM = std(i === 3 ? 0x5a5448 : 0xd8dad6, { roughness: i === 3 ? 0.8 : 0.45, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.75, 0.42), [bodyM, bodyM, bodyM, bodyM, std(0xffffff, { map: faceT, roughness: i === 3 ? 0.8 : 0.4 }), std(0xffffff, { map: faceT, roughness: i === 3 ? 0.8 : 0.4 })]);
    body.position.y = 0.16 + 0.875; body.castShadow = body.receiveShadow = true; g.add(body);
    const hose = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 24, Math.PI * 1.2), blackM); hose.position.set(0.33, 1.0, 0); hose.rotation.y = Math.PI / 2; g.add(hose);
    box(g, 0.08, 0.2, 0.12, blackM, 0.34, 1.25, 0.1); g.rotation.y = 0;
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.13), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, transparent: true })); disp.position.set(0, 0.16 + 1.75 - 0.31, 0.212); g.add(disp); g.userData.disp = disp;
    const dispB = disp.clone(); dispB.material = disp.material; dispB.position.z = -0.212; dispB.rotation.y = Math.PI; g.add(dispB);
  });
  const meterC = canvas(256, 64), meterT = ctex(meterC);
  function setMeter(str, lit = 1) { const g = meterC.getContext("2d"); g.fillStyle = "#020302"; g.fillRect(0, 0, 256, 64); g.fillStyle = `rgba(150,255,120,${0.25 + 0.75 * lit})`; g.font = "700 44px 'Chakra Petch', sans-serif"; g.textAlign = "right"; g.fillText(str, 200, 48); g.font = "700 20px 'Chakra Petch', sans-serif"; g.fillText("GAL", 248, 48); meterT.needsUpdate = true; }
  setMeter("7.0", 0.4); pumps[3].userData.disp.material.map = meterT; pumps[3].userData.disp.material.needsUpdate = true;
  const normD = ctex(Object.assign(canvas(256, 64), {})); { const g = normD.image.getContext("2d"); g.fillStyle = "#031406"; g.fillRect(0, 0, 256, 64); g.fillStyle = "#4aff6a"; g.font = "700 40px 'Chakra Petch', sans-serif"; g.textAlign = "right"; g.fillText("0.000", 230, 46); normD.needsUpdate = true; }
  for (let i = 0; i < 3; i++) { pumps[i].userData.disp.material.map = normD; pumps[i].userData.disp.material.color.setScalar(0.5); pumps[i].userData.disp.material.needsUpdate = true; }
  const p4pole = box(out, 0.08, 3.4, 0.08, metalM, 6.0, 1.7, -10.4); const p4head = box(out, 0.5, 0.1, 0.3, metalM, 5.8, 3.42, -10.4, false);
  pumpLamp4.position.set(5.75, 3.25, -10.3); out.add(pumpLamp4); const p4glow = glowSprite(0xe8f080, 0.9, 0.7); p4glow.position.set(5.75, 3.33, -10.3); out.add(p4glow);
  // a chain-link fence around the field beyond pump 4 (it was fenced around one pump)
  const fenceT = paint(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(170,175,170,.9)"; g.lineWidth = 3; for (let i = -h; i < w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, [18, 2]);
  const fence = new THREE.Mesh(new THREE.PlaneGeometry(30, 2.2), new THREE.MeshStandardMaterial({ map: fenceT, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5 })); fence.position.set(22, 1.1, -15.5); out.add(fence);
  for (let x = 7; x <= 37; x += 3) box(out, 0.05, 2.3, 0.05, alumM, x, 1.15, -15.5, false);
  // the store's outside: fascia sign over the glass
  const sF = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.5), fasciaM); sF.position.set(-0.5, 3.0, FRONT - 0.09); sF.rotation.y = Math.PI; out.add(sF);
  // Route 9, its sodium lamp, a pole sign, distant cars; the field (dark), trees far off
  const road = new THREE.Mesh(new THREE.PlaneGeometry(160, 8), pbrM("asphalt_02", [40, 2], { color: 0x4a4a4a, roughness: 0.6 })); road.rotation.x = -Math.PI / 2; road.position.set(0, 0.01, -26); road.receiveShadow = true; out.add(road);
  const lineM = new THREE.MeshBasicMaterial({ color: 0x8a7a30 }); for (let x = -70; x < 70; x += 6) { const l = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.12), lineM); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.02, -26); out.add(l); }
  const sod = new THREE.SpotLight(0xff9a3a, 55, 30, 0.75, 0.6, 1.5); sod.position.set(-9, 7, -23); sod.target.position.set(-7, 0, -18); out.add(sod, sod.target);
  box(out, 0.14, 7, 0.14, metalM, -9.6, 3.5, -23.2); const sodG = glowSprite(0xffa040, 1.8, 0.85); sodG.position.set(-9, 6.9, -23); out.add(sodG);
  const signT = paint(512, 768, (g, w, h) => { g.fillStyle = "#0a0a0c"; g.fillRect(0, 0, w, h); g.fillStyle = "#b01e24"; g.fillRect(0, 0, w, 220); g.fillStyle = "#ffe8a0"; g.font = "700 96px 'Chakra Petch', sans-serif"; g.textAlign = "center"; g.fillText("STARLITE", w / 2, 150);
    g.fillStyle = "#f0f0e8"; g.font = "700 64px 'Chakra Petch', sans-serif"; ["REG   3.49", "PLUS  3.69", "DSL   3.89"].forEach((s, i) => g.fillText(s, w / 2, 330 + i * 120)); g.fillStyle = "#e8b81e"; g.font = "700 46px 'Chakra Petch', sans-serif"; g.fillText("OPEN 24 HRS", w / 2, 720); });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.6, 0.3), [blackM, blackM, blackM, blackM, new THREE.MeshBasicMaterial({ map: signT, toneMapped: false, color: 0x9a9a9a }), new THREE.MeshBasicMaterial({ map: signT, toneMapped: false, color: 0x9a9a9a })]); sign.position.set(-7.5, 6.2, -20.5); out.add(sign);
  box(out, 0.2, 4.4, 0.2, metalM, -7.5, 2.2, -20.5);
  const cars = [0, 1].map(() => { const g = new THREE.Group(); const l1 = glowSprite(0xfff4d8, 1.2, 0.9), l2 = glowSprite(0xfff4d8, 1.2, 0.9); l1.position.x = -0.7; l2.position.x = 0.7; g.add(l1, l2); const L = new THREE.SpotLight(0xfff0d0, 30, 40, 0.4, 0.5, 1.4); g.add(L, L.target); L.target.position.set(0, -1, -8); g.position.y = 0.7; out.add(g); return { g, L }; });
  const farL = new THREE.PointLight(0xffb070, 40, 30, 1.2); farL.position.set(16, 4, -30); out.add(farL); const farG = glowSprite(0xffa860, 16, 0.22); farG.position.set(17, 2.2, -32); out.add(farG);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), std(0x0c0e0a, { roughness: 1 })); field.rotation.x = -Math.PI / 2; field.position.set(20, 0.02, -36); out.add(field);
  const treeLine = new THREE.Mesh(new THREE.PlaneGeometry(240, 14), new THREE.MeshBasicMaterial({ color: 0x020304, fog: true })); treeLine.position.set(0, 7, -62); out.add(treeLine);
  // rain (streaks) and mist sprites drifting under the canopy lights
  function makeRain(n, [x0, x1], [y0, y1], [z0, z1], opacity = 0.32) {
    const p = new Float32Array(n * 6), b = []; for (let i = 0; i < n; i++) b.push([x0 + Math.random() * (x1 - x0), Math.random(), z0 + Math.random() * (z1 - z0)]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
    const obj = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xaab8c8, transparent: true, opacity })); obj.frustumCulled = false;
    return { obj, update(t, speed = 10) { const H = y1 - y0; for (let i = 0; i < n; i++) { const q = b[i], y = y0 + (((q[1] * H - t * speed) % H) + H) % H; p.set([q[0], y, q[2], q[0] + 0.012, y + 0.3, q[2]], i * 6); } geo.attributes.position.needsUpdate = true; } };
  }
  const rain = makeRain(2600, [-16, 16], [0, 9], [FRONT - 0.6, -30]); out.add(rain.obj);
  const mistT = paint(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, "rgba(200,210,215,.35)"); gr.addColorStop(1, "rgba(200,210,215,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const mists = []; { const r3 = rng(21); for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistT, transparent: true, depthWrite: false, opacity: 0.22, color: 0x8a9aa0 })); s.position.set(-12 + r3() * 26, 0.6 + r3() * 1.6, -11 - r3() * 12); s.scale.setScalar(5 + r3() * 6); s.userData.v = (r3() - 0.5) * 0.5; s.userData.x0 = s.position.x; out.add(s); mists.push(s); } }
  // dawn light (the last shots)
  const dawnHemi = new THREE.HemisphereLight(0x8aa0c8, 0x2a2420, 0); scene.add(dawnHemi);
  const ambient = new THREE.HemisphereLight(0x3a4250, 0x0a0806, 0.05); scene.add(ambient);
  // a monitor render target (the shots draw the CCTV picture into it)
  const monRT = new THREE.WebGLRenderTarget(320, 240); monScreen.material.map = monRT.texture; monScreen.material.color.setScalar(1);

  const base = { troff: troffers.map((p) => p.material.color.clone()), areaA: areaA.intensity, areaB: areaB.intensity, areaC: areaC.intensity, key: key.intensity, cool: coolL.intensity };
  return {
    scene, camera, bloom: { strength: 0.55, radius: 0.6, threshold: 0.86 }, exposure: 0.85,
    post: { grade: { grain: 0.06, ca: 0.35, warm: 0.25 } },
    youFill, store, back, out, glass, refl, wet, counter, clip, clipT, paper, mon, monScreen, monRT, reg, door, lockBar, backDoor, handle, bolt, boltT, thumb, gapL, gapM, bulb, bulbS, bulbM, pumps, aisles, alarmBtn, fuse, sign, cars,
    setClock, setMeter, clipboardTex,
    // inside 0..1 (store lights), flick (multiplier), alarm 0..1, back: bulb on, gapK yellow light under the back door, dawn 0..1, reflK glass reflection,
    // p4 (pump 4 lamp level), rainK, carT (a car passing on Route 9, 0..1 or null)
    update(t, { inside = 1, alarm = 0, backOn = 1, gapK = 0, dawn = 0, reflK = 0.32, p4 = 1, rainK = 1, car = null, canopy: canK = 1, mist = 1, bulbShadow = false, far = 0 } = {}) {
      farG.visible = far > 0; farG.material.opacity = 0.22 * far; farL.intensity = 40 * far;
      const L = inside;
      troffers.forEach((p, i) => p.material.color.copy(base.troff[i]).multiplyScalar(L * (i === 0 ? (Math.sin(t * 23) * Math.sin(t * 7.1) > 0.55 ? 0.55 : 0.04) : i === 3 ? 0.35 : i === 2 ? (Math.sin(t * 37) > 0.97 ? 0.2 : 1) : 1)));
      areaA.intensity = base.areaA * L; areaB.intensity = base.areaB * L; areaC.intensity = base.areaC * L; key.intensity = base.key * L; coolL.intensity = base.cool * (0.4 + 0.6 * L);
      alarmL.intensity = alarm * 40 * (Math.sin(t * 18) > 0 ? 1 : 0.1); alarmLamp.material.opacity = alarm * (Math.sin(t * 18) > 0 ? 1 : 0.2);
      bulb.intensity = 5 * backOn; bulbS.material.opacity = 0.9 * backOn; bulbM.material.color.setScalar(backOn); bulb.castShadow = bulbShadow;
      gapL.intensity = gapK * 6; gapM.color.setRGB(gapK * 1.0, gapK * 0.75, gapK * 0.1);
      refl.material.uniforms.k.value = reflK; refl.visible = reflK > 0.001;
      pumpLamp4.intensity = 2.5 * p4; p4glow.material.opacity = 0.7 * p4;
      canA.intensity = 2.0 * canK; canKey.intensity = 26 * canK; panels.forEach((p, i) => i !== 7 && p.material.color.setRGB(0.91 * canK, canK, 0.94 * canK));
      dawnHemi.intensity = dawn * 1.6; scene.background.setRGB(0.008 + dawn * 0.2, 0.012 + dawn * 0.16, 0.024 + dawn * 0.17); scene.fog.color.setRGB(0.027 + dawn * 0.17, 0.035 + dawn * 0.15, 0.047 + dawn * 0.16); scene.fog.density = 0.045 * (1 - dawn * 0.55);
      sod.intensity = 55 * (1 - dawn * 0.8); sodG.material.opacity = 0.85 * (1 - dawn * 0.8);
      rain.update(t); rain.obj.material.opacity = 0.32 * rainK; rain.obj.visible = rainK > 0.01; wet.material.opacity = 0.1 * Math.max(rainK, 0.4); dropsT.offset.y = Math.floor(t * 1.2) * 0.071;
      mists.forEach((s) => { s.position.x = s.userData.x0 + Math.sin(t * 0.07 + s.userData.x0) * 2 + t * s.userData.v * 0.3; s.material.opacity = 0.2 * mist; });
      cars.forEach((c, i) => { const k = car == null ? -1 : ((car + i * 0.47) % 1); c.g.visible = k >= 0; if (k >= 0) { c.g.position.set(lerp(-70, 70, k) * (i ? -1 : 1), 0.7, -26 + (i ? 1.8 : -1.8)); c.g.rotation.y = i ? Math.PI / 2 : -Math.PI / 2; c.L.intensity = 30; } });
    },
  };
}
