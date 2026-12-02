// The World Finals: an esports arena. A black gloss stage with two player pods (JAY / ZERO), a giant LED wall that
// shows the race live (or any canvas), a bowl of tiered seats holding thousands of fans with phone lights, LED ribbon
// boards, a lighting rig with moving-head beams through haze, a follow spot, pyro jets, spark fountains and confetti.
// Also: the game pad (with a light bar that can die), Jay's dad (ZERO, with the mask) and the barracks room overseas.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { radialGlow } from "../textures.js";
import { glowSprite } from "./common.js";
import { makeJay } from "../jay.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const STAGE_Y = 1.2, C = V(0, 0, -2);   // stage top; the centre the seating bowl wraps around
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

// ---------------------------------------------------------------------------------------------- shared pieces
// a fake volumetric light cone: bright at the fixture, fading along its length and toward its edges
function beamMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: "varying float vy; varying vec3 vN, vV; void main() { vy = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 color; uniform float k; varying float vy; varying vec3 vN, vV; void main() { float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 2.2) * pow(vy, 2.4) * k; gl_FragColor = vec4(color * a, 1.0); }",
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
}
function makeBeam(color, len = 22, r = 1.6) {
  const geo = new THREE.ConeGeometry(r, len, 40, 1, true); geo.translate(0, -len / 2, 0);   // apex at the origin, pointing down (-y)
  const m = new THREE.Mesh(geo, beamMaterial(color)); m.userData.noAO = true; m.renderOrder = 5; m.frustumCulled = false; return m;
}
const DOWN = V(0, -1, 0);
function aimBeam(b, dir) { b.quaternion.setFromUnitVectors(DOWN, dir.clone().normalize()); }

function ledTexture(text, { w = 2048, h = 128, bg = "#05030c", fg = "#ffffff", accent = "#ff3df0", px = 84 } = {}) {
  const c = canvas(w, h), g = c.getContext("2d"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.font = `700 ${px}px 'Chakra Petch', sans-serif`; g.textBaseline = "middle"; let x = 20;
  while (x < w) { g.fillStyle = fg; g.fillText(text, x, h / 2 + 4); x += g.measureText(text).width + 50; g.fillStyle = accent; g.fillRect(x - 36, h / 2 - 10, 20, 20); }
  for (let y = 0; y < h; y += 4) { g.fillStyle = "rgba(0,0,0,.28)"; g.fillRect(0, y, w, 1); }   // the LED rows
  const t = tex(c); t.wrapS = THREE.RepeatWrapping; return t;
}
function concreteTexture(seed = 1, base = "#2a2a30") {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = base; g.fillRect(0, 0, 512, 512); let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 9000; i++) { const v = r(); g.fillStyle = `rgba(${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${v > 0.5 ? 255 : 0},${r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3); }
  const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// the game pad: a dark shell with grips, sticks, buttons and a light bar (the bar is what dies)
export function makePad({ led = 0xff7a1a, shell = 0x16171d } = {}) {
  const g = new THREE.Group(), mat = new THREE.MeshPhysicalMaterial({ color: shell, roughness: 0.42, metalness: 0.15, clearcoat: 0.5, clearcoatRoughness: 0.3 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.3, 0.07, 0.15, 5, 0.03), mat); g.add(body);
  for (const s of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.09, 8, 16), mat); grip.rotation.x = Math.PI / 2 + 0.55; grip.position.set(0.11 * s, -0.02, 0.08); g.add(grip);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.025, 20), new THREE.MeshStandardMaterial({ color: 0x2a2b33, roughness: 0.8 })); stick.position.set(0.05 * s - (s > 0 ? 0 : 0.03), 0.045, s > 0 ? 0.03 : -0.01); g.add(stick);
    const trig = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.03, 0.04, 2, 0.01), mat); trig.position.set(0.1 * s, 0.03, -0.075); g.add(trig);
  }
  [[0.1, -0.025, 0x3d8aff], [0.125, 0, 0xff4a5a], [0.075, 0, 0xff4ad8], [0.1, 0.025, 0x3dff9a]].forEach(([x, z, c]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 14), new THREE.MeshStandardMaterial({ color: 0x1c1d24, emissive: c, emissiveIntensity: 0.25 })); b.position.set(x, 0.04, z - 0.03); g.add(b); });
  const barM = new THREE.MeshBasicMaterial({ color: led }); const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.022, 0.02), barM); bar.position.set(0, 0.028, -0.08); g.add(bar);
  const halo = glowSprite(led, 0.55, 0.6); halo.position.set(0, 0.03, -0.1); g.add(halo);
  const light = new THREE.PointLight(led, 0.5, 1.6, 1); light.position.set(0, 0.12, -0.32); g.add(light);   // kept off the hands: a light right on a surface blows up to infinity
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const col = new THREE.Color(led);
  return { group: g, setLed(on = 1, color = null) { const c = color === null ? col : new THREE.Color(color); barM.color.copy(c).multiplyScalar(0.08 + 0.92 * on); halo.material.color.copy(c); halo.material.opacity = 0.6 * on; light.color.copy(c); light.intensity = 0.22 * on; } };
}
// put a pad in a rig's hands (after the pose is set): halfway between the hands, facing the way the rig faces
export function holdPad(rig, pad, { tilt = 0.5, lift = 0.0, fwd = 0.04 } = {}) {
  rig.root.updateMatrixWorld(true);
  const a = rig.J.hand1.getWorldPosition(V(0, 0, 0)), b = rig.J["hand-1"].getWorldPosition(V(0, 0, 0)), m = a.clone().add(b).multiplyScalar(0.5);
  const q = rig.root.getWorldQuaternion(new THREE.Quaternion()), f = V(0, 0, 1).applyQuaternion(q);
  pad.group.position.copy(m).addScaledVector(f, fwd); pad.group.position.y += lift; pad.group.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, Math.PI, 0)));
}

// Jay's dad: tall, dark short hair, a beard; in the ZERO jacket (or an olive T-shirt overseas); with the ZERO mask
export function makeDad({ outfit = "zero" } = {}) {
  const rig = makeJay({ variant: "guard" }), m = rig.mats;
  if (outfit === "zero") { m.hood.color.set(0x0d0d12); m.hood.roughness = 0.42; m.hood.metalness = 0.15; m.jeans.color.set(0x15161c); m.shoe.color.set(0x1a1a1e); }
  else { m.hood.color.set(0x4a5238); m.hood.roughness = 0.95; m.jeans.color.set(0x8a7a5a); m.shoe.color.set(0x5a4630); }
  m.skin.color.set(0xd09a74); m.hair.color.set(0x1c130e);
  const H = rig.J.head;
  // beard (jaw and chin) and a squarer haircut
  const beardM = new THREE.MeshStandardMaterial({ color: 0x3a281c, roughness: 1 });
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.312, 40, 16, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.69, Math.PI * 0.24), beardM); beard.position.set(0, 0.0, 0.006); H.add(beard);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 12), beardM); chin.scale.set(1.2, 0.75, 0.6); chin.position.set(0, -0.235, 0.2); H.add(chin);
  const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.1, 6, 12), beardM); stache.rotation.z = Math.PI / 2; stache.position.set(0, -0.088, 0.292); H.add(stache);
  rig.J.mouth.position.z = 0.29; rig.J.smile.position.z = 0.295;
  if (outfit === "zero") {   // a white zero on the back of the jacket
    const c = canvas(256, 256), g = c.getContext("2d"); g.clearRect(0, 0, 256, 256); g.strokeStyle = "#f2f2f6"; g.lineWidth = 26; g.beginPath(); g.ellipse(128, 128, 62, 96, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(80, 200); g.lineTo(176, 56); g.stroke();
    const z = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: 0.6 })); z.position.set(0, 0.36, -0.235); z.rotation.y = Math.PI; rig.J.spine.add(z);
  } else {   // dog tags
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.006, 6, 40), new THREE.MeshStandardMaterial({ color: 0xc8c8cc, metalness: 1, roughness: 0.3 })); chain.position.set(0, 0.6, 0.06); chain.rotation.x = 1.25; rig.J.spine.add(chain);
    const tag = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.1, 0.008, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0xd0d0d6, metalness: 1, roughness: 0.25 })); tag.position.set(0.0, 0.43, 0.215); rig.J.spine.add(tag);
  }
  // the mask: a gloss black shell over the whole head, a white visor slit and a thin glowing zero on the brow
  const mask = new THREE.Group(); H.add(mask);
  const shellM = new THREE.MeshPhysicalMaterial({ color: 0x08080b, roughness: 0.12, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.05 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.36, 48, 32), shellM); shell.scale.set(1, 1.06, 1.02); mask.add(shell);
  const visorM = new THREE.MeshBasicMaterial({ color: 0xf4f6ff });
  const visor = new THREE.Group(); mask.add(visor);
  for (const sx of [-1, 1]) { const slit = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.1, 6, 12), visorM); slit.rotation.z = Math.PI / 2 + 0.32 * sx; slit.position.set(0.12 * sx, 0.03, 0.345); slit.scale.z = 0.5; visor.add(slit); }
  { const c = canvas(256, 256), g = c.getContext("2d"); g.strokeStyle = "#ffffff"; g.lineWidth = 16; g.shadowColor = "#ffffff"; g.shadowBlur = 18; g.beginPath(); g.ellipse(128, 128, 54, 84, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(88, 190); g.lineTo(168, 66); g.stroke();
    const z = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false })); z.position.set(0, 0.21, 0.305); z.rotation.x = -0.55; mask.add(z); }
  const visorGlow = glowSprite(0xdfe6ff, 0.9, 0.18); visorGlow.position.set(0, 0.04, 0.36); mask.add(visorGlow);
  mask.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  rig.root.scale.setScalar(1.12);
  // the hair (not the brows) pokes through the helmet: shown only when the mask is off (shots.js calls syncMask)
  const brows = [rig.J.brow1, rig.J["brow-1"]], hair = H.children.filter((o) => o.isMesh && o.material === m.hair && !brows.includes(o));
  rig.syncMask = () => hair.forEach((o) => (o.visible = !mask.visible));
  rig.mask = mask; rig.maskParts = { shell, visor, visorGlow };
  return rig;
}

// ---------------------------------------------------------------------------------------------- the arena
export function createArena(renderer) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x030208); scene.fog = new THREE.FogExp2(0x0a0716, 0.014);
  const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 600);
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22; pm.dispose(); }

  // ---- the stage
  const gloss = new THREE.MeshPhysicalMaterial({ color: 0x07070b, roughness: 0.18, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(24, STAGE_Y, 10), gloss); deck.position.set(0, STAGE_Y / 2, -1.5); deck.receiveShadow = true; scene.add(deck);
  const frontTex = ledTexture("WORLD FINALS   HYPERLANE   JAY VS ZERO", { h: 96, px: 60, accent: "#ff7a1a" }); frontTex.repeat.set(2, 1);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.9), new THREE.MeshBasicMaterial({ map: frontTex, color: 0xb0b0b0 })); front.position.set(0, 0.6, 3.51); scene.add(front);
  const edgeM = new THREE.MeshBasicMaterial({ color: 0xff7a1a }); const edge = new THREE.Mesh(new THREE.BoxGeometry(24, 0.03, 0.03), edgeM); edge.position.set(0, STAGE_Y + 0.01, 3.49); scene.add(edge);
  // a centre walkway line of light, and the floor in front of the stage (dark concrete, wet-looking)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ color: 0x18181e, roughness: 0.55, metalness: 0.1, map: concreteTexture(3, "#3a3a44") })); floor.material.map.repeat.set(30, 30); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  // barrier between the stage and the floor crowd
  for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(2, 1.1, 0.3), new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.5, metalness: 0.6 })); b.position.set(-11 + i * 2, 0.55, 5.4); scene.add(b); }
  const barLed = new THREE.Mesh(new THREE.PlaneGeometry(24, 0.18), new THREE.MeshBasicMaterial({ map: ledTexture("HYPERLANE WORLD FINALS", { h: 64, px: 40 }), color: 0x909090 })); barLed.material.map.repeat.set(3, 1); barLed.position.set(0, 0.95, 5.56); scene.add(barLed);

  // ---- the two pods: desk, monitor (back to the crowd), chair, a glowing arch, a name plate
  const pods = {};
  for (const [name, x, col] of [["jay", -3.6, 0xff7a1a], ["zero", 3.6, 0xe8ecff]]) {
    const p = new THREE.Group(); p.position.set(x, STAGE_Y, 0); p.rotation.y = -Math.sign(x) * 0.12; scene.add(p);
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x0c0c10, roughness: 0.3, metalness: 0.5, clearcoat: 0.6 });
    const desk = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.08, 0.9, 3, 0.03), dark); desk.position.set(0, 0.86, 0.55); desk.castShadow = desk.receiveShadow = true; p.add(desk);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.82, 0.06), dark); panel.position.set(0, 0.41, 0.98); p.add(panel);
    const plateC = canvas(1024, 256), pg = plateC.getContext("2d"); pg.fillStyle = "#050508"; pg.fillRect(0, 0, 1024, 256); pg.font = "700 150px 'Chakra Petch', sans-serif"; pg.textAlign = "center"; pg.textBaseline = "middle"; pg.fillStyle = "#" + new THREE.Color(col).getHexString(); pg.shadowColor = pg.fillStyle; pg.shadowBlur = 30; pg.fillText(name.toUpperCase(), 512, 136);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({ map: tex(plateC), color: 0xcccccc })); plate.position.set(0, 0.42, 1.015); p.add(plate);
    const mon = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.62, 0.05, 2, 0.015), dark); mon.position.set(0, 1.32, 0.82); p.add(mon);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 10), dark); stand.position.set(0, 1.05, 0.86); p.add(stand);
    const scrM = new THREE.MeshBasicMaterial({ color: 0x9a9aa8 }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.55), scrM); scr.position.set(0, 1.32, 0.79); scr.rotation.y = Math.PI; p.add(scr);
    const glow = new THREE.PointLight(0x9ab0ff, 0.6, 3, 2); glow.position.set(0, 1.4, 0.72); p.add(glow);
    // chair
    const chairM = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.6 }), trimM = new THREE.MeshBasicMaterial({ color: col });
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.12, 0.65, 3, 0.05), chairM); seat.position.set(0, 0.55, -0.45); p.add(seat);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.66, 1.05, 0.14, 3, 0.06), chairM); back.position.set(0, 1.12, -0.8); back.rotation.x = -0.12; p.add(back);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.9, 0.02), trimM); trim.position.set(0, 1.12, -0.875); trim.rotation.x = -0.12; p.add(trim);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 10), chairM); post.position.set(0, 0.27, -0.45); p.add(post);
    [seat, back].forEach((m) => { m.castShadow = true; });
    // the arch behind the player
    const archM = new THREE.MeshBasicMaterial({ color: col }); const arch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.035, 8, 64, Math.PI), archM); arch.position.set(0, 0.0, -1.35); p.add(arch);
    const archGlow = new THREE.PointLight(col, 3, 4, 2); archGlow.position.set(0, 1.6, -1.2); p.add(archGlow);
    pods[name] = { group: p, mon, stand, scr, scrM, glow, archM, archGlow, plate, col: new THREE.Color(col), seatAt: (rig) => { p.updateMatrixWorld(true); rig.root.position.copy(p.localToWorld(V(0, 0, -0.42))); rig.root.rotation.set(0, p.rotation.y, 0); } };
  }

  // ---- the giant LED wall (16:9) and its light on everything in front of it
  const wallC = canvas(1280, 720), wallG = wallC.getContext("2d"), wallT = tex(wallC);
  const wallM = new THREE.MeshBasicMaterial({ map: wallT, color: 0xc8c8c8 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(25.6, 14.4), wallM); wall.position.set(0, STAGE_Y + 2.2 + 7.2, -7.2); scene.add(wall);
  const wallFrame = new THREE.Mesh(new THREE.BoxGeometry(26.2, 15, 0.5), new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.6 })); wallFrame.position.set(0, wall.position.y, -7.5); scene.add(wallFrame);
  const wallLight = new THREE.RectAreaLight(0x8a6aff, 3.5, 25.6, 14.4); wallLight.position.copy(wall.position).add(V(0, 0, 0.3)); wallLight.lookAt(0, wall.position.y, 10); scene.add(wallLight);
  // side screens (tall), angled toward the crowd
  const sideC = [canvas(512, 900), canvas(512, 900)], sideT = sideC.map(tex), sides = [];
  [-1, 1].forEach((s, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 11.25), new THREE.MeshBasicMaterial({ map: sideT[i], color: 0xb8b8b8 })); m.position.set(18.5 * s, STAGE_Y + 8, -4.5); m.rotation.y = -s * 0.5; scene.add(m); sides.push(m);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(6.8, 11.7, 0.3), new THREE.MeshStandardMaterial({ color: 0x050507 })); fr.position.copy(m.position).add(V(-0.18 * s * Math.sin(0.5) * 0, 0, -0.2)); fr.rotation.y = m.rotation.y; scene.add(fr); });

  // ---- the seating bowl: stepped tiers in an arc, ribbon boards, a dark roof with a few rig lights
  const rows = [], tierGeos = [];
  const annulus = (R0, R1, y, a0, a1, n) => { const pos = []; for (let i = 0; i < n; i++) { const u0 = a0 + (a1 - a0) * i / n, u1 = a0 + (a1 - a0) * (i + 1) / n; const p = (R, u) => [C.x + R * Math.sin(u), y, C.z + R * Math.cos(u)]; const A = p(R0, u0), B = p(R1, u0), Cc = p(R1, u1), D = p(R0, u1); pos.push(...A, ...B, ...Cc, ...A, ...Cc, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
  const riser = (R, y0, y1, a0, a1, n) => { const pos = []; for (let i = 0; i < n; i++) { const u0 = a0 + (a1 - a0) * i / n, u1 = a0 + (a1 - a0) * (i + 1) / n; const p = (u, y) => [C.x + R * Math.sin(u), y, C.z + R * Math.cos(u)]; const A = p(u0, y0), B = p(u1, y0), Cc = p(u1, y1), D = p(u0, y1); pos.push(...A, ...Cc, ...B, ...A, ...D, ...Cc); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };
  const A0 = -1.25, A1 = 1.25, R_FIRST = 24, ROWS = 34, DEPTH = 1.05, RISE = 0.52;
  for (let r = 0; r < ROWS; r++) {
    const R = R_FIRST + r * DEPTH, y = 1.6 + r * RISE + (r >= 17 ? 2.2 : 0);   // a gap (the ribbon board) between the lower and upper bowl
    tierGeos.push(annulus(R, R + DEPTH, y, A0, A1, 64)); tierGeos.push(riser(R, y - RISE - (r === 17 ? 2.2 : 0), y, A0, A1, 64)); rows.push({ R: R + DEPTH * 0.5, y });
  }
  tierGeos.push(riser(R_FIRST, 0, 1.6, A0, A1, 64));
  const tiers = new THREE.Mesh(mergeGeometries(tierGeos), new THREE.MeshStandardMaterial({ color: 0x15141c, roughness: 0.85, side: THREE.DoubleSide })); tiers.receiveShadow = true; scene.add(tiers);
  const ribbonT = ledTexture("HYPERLANE   WORLD FINALS   PULSEBOX", { h: 96, px: 60 }); ribbonT.repeat.set(5, 1);
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(R_FIRST + 17 * DEPTH - 0.02, R_FIRST + 17 * DEPTH - 0.02, 1.2, 128, 1, true, A0, A1 - A0), new THREE.MeshBasicMaterial({ map: ribbonT, side: THREE.BackSide, color: 0xa0a0a0 }));
  ribbon.position.set(C.x, rows[16].y + 1.25, C.z); scene.add(ribbon);
  const ribbon2 = new THREE.Mesh(new THREE.CylinderGeometry(R_FIRST - 0.02, R_FIRST - 0.02, 0.8, 128, 1, true, A0, A1 - A0), new THREE.MeshBasicMaterial({ map: ribbonT.clone(), side: THREE.BackSide, color: 0xa0a0a0 })); ribbon2.material.map.repeat.set(6, 1); ribbon2.position.set(C.x, 0.9, C.z); scene.add(ribbon2);
  // the roof: black, a grid of small house lights, catwalk trusses
  const roof = new THREE.Mesh(new THREE.CircleGeometry(80, 64), new THREE.MeshStandardMaterial({ color: 0x07070a, roughness: 1 })); roof.rotation.x = Math.PI / 2; roof.position.y = 46; scene.add(roof);
  { const n = 140, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = A0 + Math.random() * (A1 - A0), R = 10 + Math.random() * 50; pos.set([C.x + R * Math.sin(a), 45.5, C.z + R * Math.cos(a)], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, map: radialGlow(), color: 0xffe2b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }))); }

  // ---- the lighting rig over the stage: a truss frame, moving heads with beams
  const trussM = new THREE.MeshStandardMaterial({ color: 0x2a2a30, metalness: 0.9, roughness: 0.35 });
  const truss = new THREE.Group(); scene.add(truss);
  const bar = (x0, y0, z0, x1, y1, z1, r = 0.12) => { const a = V(x0, y0, z0), b = V(x1, y1, z1), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 8), trussM); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); truss.add(m); };
  for (const z of [-3.6, 2.6]) for (const dy of [0, 0.7]) bar(-14, 16 + dy, z, 14, 16 + dy, z);
  for (const x of [-14, 14]) for (const dy of [0, 0.7]) bar(x, 16 + dy, -3.6, x, 16 + dy, 2.6);
  for (let x = -14; x <= 14; x += 1.4) for (const z of [-3.6, 2.6]) bar(x, 16, z, x + 0.7, 16.7, z, 0.04);
  const heads = [], beams = [];
  const beamCols = [0xff3df0, 0x3de0ff, 0xffffff, 0x8a5cff];
  for (let i = 0; i < 10; i++) {
    const x = -12.6 + i * 2.8, z = i % 2 ? 2.6 : -3.6, col = beamCols[i % 4];
    const head = new THREE.Group(); head.position.set(x, 15.6, z); scene.add(head);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.55, 16), new THREE.MeshStandardMaterial({ color: 0x111114, metalness: 0.6, roughness: 0.4 })); head.add(body);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: col })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.28; head.add(lens);
    const beam = makeBeam(col, 30, 1.25); beam.position.copy(head.position).add(V(0, -0.3, 0)); scene.add(beam);
    heads.push({ head, lens, i, col }); beams.push(beam);
  }
  // beams from the back of the stage, up and out over the crowd
  const backBeams = [];
  for (let i = 0; i < 8; i++) { const col = i % 2 ? 0x3de0ff : 0xff3df0, b = makeBeam(col, 60, 2.2); b.position.set(-11 + i * (22 / 7), STAGE_Y + 0.6, -6.2); scene.add(b); backBeams.push(b); }
  // the follow spot from the back of the arena
  const follow = new THREE.SpotLight(0xfff4e6, 0, 80, 0.09, 0.45, 2); follow.position.set(0, 30, 60); scene.add(follow, follow.target);
  const followBeam = makeBeam(0xfff4e6, 36, 2.6); followBeam.position.copy(follow.position); scene.add(followBeam);
  followBeam.material.uniforms.k.value = 0;

  // ---- light
  const hemi = new THREE.HemisphereLight(0x5a4a9a, 0x0a0812, 0.35); scene.add(hemi);
  const keys = {};
  for (const [name, x] of [["jay", -3.6], ["zero", 3.6]]) {
    const k = new THREE.SpotLight(0xfff0e6, 130, 40, 0.32, 0.5, 1.4); k.position.set(x * 0.6, 14, 12); k.target.position.set(x, STAGE_Y + 1.2, 0); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0004; scene.add(k, k.target);
    const rim = new THREE.SpotLight(name === "jay" ? 0xff8a3a : 0x9ab8ff, 110, 30, 0.4, 0.6, 1.4); rim.position.set(x * 1.2, 12, -6); rim.target.position.set(x, STAGE_Y + 1.4, 0); scene.add(rim, rim.target);
    keys[name] = { k, rim };
  }
  const wash = [0xff3df0, 0x3de0ff].map((c, i) => { const l = new THREE.SpotLight(c, 110, 60, 0.7, 0.8, 1.2); l.position.set(i ? 16 : -16, 18, 8); l.target.position.set(0, STAGE_Y, -1); scene.add(l, l.target); return l; });
  const crowdWash = [0xff3df0, 0x3de0ff, 0x8a5cff].map((c, i) => { const l = new THREE.PointLight(c, 0, 60, 1.6); l.position.set(-20 + i * 20, 16, 30); scene.add(l); return l; });

  // ---- the crowd: thousands of fans (body + head instances), arms up when they cheer, phones held up
  const people = [];
  rows.forEach((r, ri) => { const n = Math.floor((r.R * (A1 - A0)) / 0.62); for (let i = 0; i < n; i++) { if (Math.random() < 0.04) continue; const a = A0 + (i + 0.5 + (Math.random() - 0.5) * 0.4) * (A1 - A0) / n; people.push({ x: C.x + r.R * Math.sin(a), y: r.y, z: C.z + r.R * Math.cos(a), face: a + Math.PI, row: ri }); } });
  for (let i = 0; i < 1500; i++) { const x = (Math.random() * 2 - 1) * 15, z = 6.4 + Math.random() * 15.5; if (Math.hypot(x - C.x, z - C.z) > R_FIRST - 0.6) continue; people.push({ x, y: 0, z, face: Math.atan2(-x * 0.3, -1) + (Math.random() - 0.5) * 0.4, row: -1 }); }
  const N = people.length;
  const bodyGeo = new THREE.CapsuleGeometry(0.2, 0.55, 4, 8); bodyGeo.translate(0, 0.475, 0);
  const headGeo = new THREE.SphereGeometry(0.13, 10, 8); headGeo.translate(0, 1.15, 0);
  const armGeo = new THREE.CapsuleGeometry(0.055, 0.5, 3, 6); armGeo.translate(0, 0.28, 0);
  const crowdM = new THREE.MeshStandardMaterial({ roughness: 0.85 }), headM = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  const bodies = new THREE.InstancedMesh(bodyGeo, crowdM, N), headsI = new THREE.InstancedMesh(headGeo, headM, N), arms = new THREE.InstancedMesh(armGeo, crowdM, N * 2);
  const shirt = [0x1a1a22, 0x23232e, 0x2a1830, 0x14202a, 0x30302f, 0x3a1414, 0x101014, 0x5a5a62, 0x1d2a44, 0x7a3a10], skin = [0xe0b090, 0xb07a56, 0x7a4e34, 0xf0c8a8, 0x5a3a28];
  const tmpC = new THREE.Color();
  people.forEach((p, i) => { p.ph = Math.random() * 6.28; p.sc = 0.92 + Math.random() * 0.2; p.armUp = Math.random() < 0.55; p.phone = Math.random() < 0.14; p.c = shirt[Math.floor(Math.random() * shirt.length)];
    bodies.setColorAt(i, tmpC.set(p.c)); headsI.setColorAt(i, tmpC.set(skin[Math.floor(Math.random() * skin.length)]).multiplyScalar(0.42)); arms.setColorAt(i * 2, tmpC.set(p.c)); arms.setColorAt(i * 2 + 1, tmpC.set(p.c)); });
  [bodies, headsI, arms].forEach((m) => { m.frustumCulled = false; scene.add(m); });
  const phoneIdx = people.map((p, i) => (p.phone ? i : -1)).filter((i) => i >= 0), PN = phoneIdx.length;
  const phonePos = new Float32Array(PN * 3), phoneCol = new Float32Array(PN * 3);
  const phoneGeo = new THREE.BufferGeometry(); phoneGeo.setAttribute("position", new THREE.BufferAttribute(phonePos, 3)); phoneGeo.setAttribute("color", new THREE.BufferAttribute(phoneCol, 3));
  const phones = new THREE.Points(phoneGeo, new THREE.PointsMaterial({ size: 0.32, map: radialGlow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); phones.frustumCulled = false; scene.add(phones);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qa = new THREE.Quaternion(), e = new THREE.Euler(), ea = new THREE.Euler(), sc = V(1, 1, 1), pv = V(0, 0, 0), YAX = V(0, 1, 0);

  // ---- pyro jets along the front of the stage, spark fountains, confetti
  const pyro = [-10.5, -6.5, 6.5, 10.5].map((x) => { const g = new THREE.Group(); g.position.set(x, STAGE_Y, 3.0); scene.add(g);
    const fm = new THREE.MeshBasicMaterial({ map: radialGlow("255,170,80"), color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 });
    const flames = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(fm.clone()); s.userData.noAO = true; g.add(s); flames.push(s); }
    const l = new THREE.PointLight(0xff8a3a, 0, 30, 1.5); l.position.y = 3; g.add(l); return { g, flames, l }; });
  const SP = 1200, spPos = new Float32Array(SP * 3), spSeed = Array.from({ length: SP }, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute("position", new THREE.BufferAttribute(spPos, 3));
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 0.09, map: radialGlow("255,230,170"), color: 0xffe0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sparks.frustumCulled = false; scene.add(sparks);
  const CF = 1800, confGeo = new THREE.PlaneGeometry(0.16, 0.09), confM = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.4, metalness: 0.3, emissive: 0x222222 });
  const confetti = new THREE.InstancedMesh(confGeo, confM, CF); confetti.frustumCulled = false; scene.add(confetti);
  const confSeed = Array.from({ length: CF }, () => ({ x: (Math.random() * 2 - 1) * 16, z: -4 + Math.random() * 22, y0: 17 + Math.random() * 26, v: 1.3 + Math.random() * 0.9, ph: Math.random() * 6.28, sp: 2 + Math.random() * 5 }));
  const confCols = [0xff7a1a, 0xffd23d, 0xffffff, 0xff3df0, 0x3de0ff, 0xc0c0c8];
  confSeed.forEach((c, i) => confetti.setColorAt(i, tmpC.set(confCols[i % confCols.length])));

  // ---- characters
  const jay = makeJay({ headset: true }); scene.add(jay.root);
  const dad = makeDad({ outfit: "zero" }); scene.add(dad.root);
  const jayPad = makePad({ led: 0xff7a1a }), dadPad = makePad({ led: 0xe8ecff }), sparePad = makePad({ led: 0x3dff9a });
  scene.add(jayPad.group, dadPad.group, sparePad.group); sparePad.group.visible = false;

  const wallCol = new THREE.Color();
  return {
    scene, camera, jay, dad, pods, jayPad, dadPad, sparePad, wall, wallM, wallC, wallG, wallT, sideC, sideT, follow, keys, STAGE_Y,
    bloom: { strength: 0.5, radius: 0.55, threshold: 0.82 },
    post: { ao: { intensity: 0.9, radius: 0.6 }, grade: { grain: 0.02, ca: 0.6, warm: 0.5 } },
    // wall: a texture (the race) or null (the canvas wallC, redrawn by the caller, then wallT.needsUpdate = true)
    // wallTint: the colour the wall throws on the stage; beams 0..1; crowd 0..1 (energy); phones 0..1; house 0..1 (crowd lit)
    // pyroT / sparkT / confT: seconds since each was fired (<0: off); followAt: a Vector3 the follow spot tracks (null: off)
    update(t, { wall = null, wallTint = 0x8a6aff, wallBright = 1, beams: beamK = 0.6, beamMode = "sweep", crowd = 0.3, phones = 0.6, house = 0.4, pyroT = -1, sparkT = -1, confT = -1, followAt = null, podScreens = null, mood = 1 } = {}) {
      const tx = wall || wallT; if (wallM.map !== tx) { wallM.map = tx; wallM.needsUpdate = true; }
      wallM.color.setScalar(0.98 * wallBright); wallLight.color.set(wallTint); wallLight.intensity = 4.5 * wallBright;
      for (const s of sides) s.material.color.setScalar(0.72 * wallBright);
      sideT.forEach((x) => (x.needsUpdate = true));
      frontTex.offset.x = (t * 0.03) % 1; ribbonT.offset.x = (-t * 0.01) % 1; ribbon2.material.map.offset.x = (t * 0.015) % 1; barLed.material.map.offset.x = (-t * 0.04) % 1;
      // moving heads
      heads.forEach((h, i) => { const ph = t * (beamMode === "frantic" ? 1.7 : 0.45) + i * 0.9;
        const dir = beamMode === "down" ? V((i % 2 ? 1 : -1) * 0.05, -1, 0.1) : beamMode === "stage" ? V(-h.head.position.x * 0.06 + Math.sin(ph) * 0.15, -1, 0.15 + Math.cos(ph) * 0.1) : V(Math.sin(ph) * 0.55, -1, 0.6 + Math.cos(ph * 1.3) * 0.5);
        aimBeam(beams[i], dir); beams[i].material.uniforms.k.value = beamK * 0.42; h.lens.material.color.set(h.col).multiplyScalar(0.3 + beamK * 0.7); });
      backBeams.forEach((b, i) => { const ph = t * 0.35 + i * 0.7; aimBeam(b, V(Math.sin(ph) * 0.45 + (i - 3.5) * 0.06, 0.75, 0.9 + Math.cos(ph) * 0.2)); b.material.uniforms.k.value = beamK * 0.2; });
      // follow spot
      follow.intensity = followAt ? 3000 : 0; followBeam.material.uniforms.k.value = followAt ? 0.3 : 0; if (followAt) { follow.position.set(followAt.x * 0.4, 24, 22); followBeam.position.copy(follow.position); follow.target.position.copy(followAt); follow.target.updateMatrixWorld(); aimBeam(followBeam, followAt.clone().sub(follow.position)); }
      // crowd
      hemi.intensity = 0.2 + 0.35 * house; crowdWash.forEach((l, i) => (l.intensity = 480 * house * (0.75 + 0.25 * Math.sin(t * 0.7 + i * 2))));
      for (let i = 0; i < N; i++) {
        const p = people[i], hop = crowd * Math.max(0, Math.sin(t * 7.5 + p.ph)) * 0.22 * (p.row < 0 ? 1.4 : 1), sway = Math.sin(t * 1.3 + p.ph) * 0.06 * (0.3 + crowd);
        q.setFromEuler(e.set(0, p.face, sway)); pv.set(p.x, p.y + hop, p.z); m4.compose(pv, q, sc.set(p.sc * 1.3, p.sc, p.sc * 0.8)); bodies.setMatrixAt(i, m4); m4.compose(pv, q, sc.setScalar(p.sc)); headsI.setMatrixAt(i, m4);
        const up = p.armUp ? clamp(crowd * 1.6 - 0.25) : 0;
        for (const s of [-1, 1]) { const k = i * 2 + (s > 0 ? 1 : 0);
          if (up <= 0) { m4.makeScale(0, 0, 0); arms.setMatrixAt(k, m4); continue; }
          q.setFromEuler(e.set(0, p.face, 0)); qa.setFromEuler(ea.set(Math.sin(t * 7.5 + p.ph + s) * 0.25 * crowd, 0, -s * (0.25 + (1 - up) * 2.4))); q.multiply(qa);
          pv.set(0.24 * s * p.sc, 0.85 * p.sc, 0).applyAxisAngle(YAX, p.face); pv.x += p.x; pv.y += p.y + hop; pv.z += p.z; m4.compose(pv, q, sc); arms.setMatrixAt(k, m4); }
      }
      bodies.instanceMatrix.needsUpdate = headsI.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true;
      for (let k = 0; k < PN; k++) { const p = people[phoneIdx[k]], hop = crowd * Math.max(0, Math.sin(t * 7.5 + p.ph)) * 0.22; phonePos.set([p.x + Math.sin(p.face) * -0.15, p.y + hop + 1.75 * p.sc, p.z + Math.cos(p.face) * -0.15], k * 3); const b = phones * (0.55 + 0.45 * Math.sin(t * 2 + p.ph * 3)); phoneCol.set([b * 0.85, b * 0.9, b], k * 3); }
      phoneGeo.attributes.position.needsUpdate = phoneGeo.attributes.color.needsUpdate = true;
      // pyro
      pyro.forEach((py, j) => { const u = pyroT, k = u < 0 ? 0 : u < 0.15 ? u / 0.15 : clamp(1 - (u - 0.15) / 1.1);
        py.flames.forEach((f, i) => { const h = i / 8, w = (1 - h * 0.6) * 1.6 * k; f.position.set(Math.sin(t * 40 + i * 3 + j) * 0.1, h * 6.5 * (0.6 + 0.4 * k), 0); f.scale.set(w * 2.4, w * 3.2, 1); f.material.opacity = k * (0.9 - h * 0.5); f.material.color.setHSL(0.07 - h * 0.03, 1, 0.55); f.visible = k > 0.01; });
        py.l.intensity = 60 * k; });
      // sparks: fountains along the stage front (gold rain)
      sparks.visible = sparkT >= 0; if (sparkT >= 0) { const env = clamp(sparkT / 0.3) * clamp((6 - sparkT) / 1.5);
        for (let i = 0; i < SP; i++) { const s = spSeed[i], life = 1.4, u = ((sparkT + s[0] * life) % life) / life, x0 = -11 + Math.floor(s[1] * 8) * (22 / 7), vx = (s[2] - 0.5) * 2.2, vy = 6 + s[3] * 4;
          spPos.set([x0 + vx * u * life, STAGE_Y + vy * u * life - 4.9 * (u * life) ** 2, 3.2 + (s[2] - 0.5) * 1.2 * u], i * 3); }
        spGeo.attributes.position.needsUpdate = true; sparks.material.opacity = env; }
      // confetti
      confetti.visible = confT >= 0; if (confT >= 0) { confSeed.forEach((c, i) => { const y = c.y0 - confT * c.v * 1.4; q.setFromEuler(e.set(t * c.sp + c.ph, t * c.sp * 0.7, c.ph)); pv.set(c.x + Math.sin(t * 1.4 + c.ph) * 0.6, Math.max(STAGE_Y * (Math.abs(c.x) < 12 && c.z < 3.5 ? 1 : 0) + 0.02, y), c.z + Math.cos(t * 1.1 + c.ph) * 0.4); m4.compose(pv, q, sc.setScalar(1)); confetti.setMatrixAt(i, m4); }); confetti.instanceMatrix.needsUpdate = true; }
      // pod screens and arches
      for (const [name, pd] of Object.entries(pods)) { const scrTex = podScreens?.[name] ?? null; if (scrTex && pd.scrM.map !== scrTex) { pd.scrM.map = scrTex; pd.scrM.needsUpdate = true; } if (!scrTex && pd.scrM.map) { pd.scrM.map = null; pd.scrM.needsUpdate = true; }
        pd.archGlow.intensity = 1.8 * mood; }
      wallCol.set(wallTint); void wallCol;
    },
  };
}

// ---------------------------------------------------------------------------------------------- the barracks, overseas
// a plywood room at night: a bunk, a locker, a desk with a laptop (the race), a photo of Jay taped up, a desk lamp,
// a window onto a desert night with floodlights; Dad in an olive T-shirt, playing
export function createBarracks() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x05060a); scene.fog = new THREE.Fog(0x05060a, 8, 40);
  const camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 200);
  const ply = (() => { const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#b08a5a"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${90 + Math.random() * 40},${60 + Math.random() * 30},${30},${0.15 + Math.random() * 0.2})`; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); const y = Math.random() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + (Math.random() - 0.5) * 30, 340, y + (Math.random() - 0.5) * 30, 512, y + (Math.random() - 0.5) * 20); g.stroke(); }
    g.fillStyle = "rgba(40,25,10,.5)"; g.fillRect(0, 0, 512, 4); g.fillRect(0, 0, 4, 512); for (const [x, y] of [[20, 20], [490, 20], [20, 490], [490, 490], [256, 20], [256, 490]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
    const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const wallM = new THREE.MeshStandardMaterial({ map: ply, roughness: 0.85 });
  const room = new THREE.Group(); scene.add(room);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), wallM); back.position.set(0, 1.5, -2); room.add(back); back.material.map.repeat.set(2.5, 1.25);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), wallM); left.rotation.y = Math.PI / 2; left.position.set(-3, 1.5, 1); room.add(left);
  const rightM = wallM.clone(); const right = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), rightM); right.rotation.y = -Math.PI / 2; right.position.set(3, 1.5, 1); room.add(right);
  const floorM = new THREE.MeshStandardMaterial({ color: 0x4a4038, roughness: 0.9, map: concreteTexture(7, "#5a5048") }); floorM.map.repeat.set(4, 4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), floorM); floor.rotation.x = -Math.PI / 2; floor.position.z = 1; floor.receiveShadow = true; room.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), wallM); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3, 1); room.add(ceil);
  [back, left, right].forEach((m) => (m.receiveShadow = true));
  // the window (desert night: a dark sky, a horizon glow, floodlights on poles), cut into the back wall
  const winC = canvas(512, 384), wg = winC.getContext("2d"); { const gr = wg.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, "#04060f"); gr.addColorStop(0.62, "#141a2e"); gr.addColorStop(0.7, "#3a2a22"); gr.addColorStop(1, "#1a140e"); wg.fillStyle = gr; wg.fillRect(0, 0, 512, 384);
    for (let i = 0; i < 160; i++) { wg.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; wg.fillRect(Math.random() * 512, Math.random() * 220, 1.5, 1.5); }
    for (const x of [90, 300, 450]) { wg.fillStyle = "#0a0806"; wg.fillRect(x, 200, 4, 70); const gl = wg.createRadialGradient(x + 2, 200, 0, x + 2, 200, 40); gl.addColorStop(0, "rgba(255,220,160,1)"); gl.addColorStop(1, "rgba(255,200,140,0)"); wg.fillStyle = gl; wg.fillRect(x - 40, 160, 84, 80); }
    wg.fillStyle = "#120e0a"; wg.beginPath(); wg.moveTo(0, 290); for (let x = 0; x <= 512; x += 32) wg.lineTo(x, 280 + Math.sin(x * 0.03) * 8); wg.lineTo(512, 384); wg.lineTo(0, 384); wg.fill(); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.95), new THREE.MeshBasicMaterial({ map: tex(winC), color: 0xaaaaaa })); win.position.set(-1.3, 1.85, -1.99); room.add(win);
  const winFr = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.07, 0.05), new THREE.MeshStandardMaterial({ color: 0x3a2a1a })); winFr.position.set(-1.3, 1.85, -2.02); room.add(winFr);
  // desk, laptop, lamp, photo
  const wood = new THREE.MeshStandardMaterial({ color: 0x6a5034, roughness: 0.7 });
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.75), wood); desk.position.set(0.4, 0.78, -1.5); desk.castShadow = desk.receiveShadow = true; room.add(desk);
  for (const [x, z] of [[-0.35, -1.2], [1.15, -1.2], [-0.35, -1.82], [1.15, -1.82]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.78, 0.05), wood); l.position.set(x, 0.39, z); room.add(l); }
  const lapM = new THREE.MeshStandardMaterial({ color: 0x2a2b30, metalness: 0.6, roughness: 0.4 });
  const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.42), lapM); lapBase.position.set(0.4, 0.825, -1.4); room.add(lapBase);
  const lid = new THREE.Group(); lid.position.set(0.4, 0.84, -1.61); lid.rotation.x = -0.25; room.add(lid);
  const lidBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.015), lapM); lidBox.position.y = 0.2; lid.add(lidBox);
  const lapScrM = new THREE.MeshBasicMaterial({ color: 0xb0b0b8 }); const lapScr = new THREE.Mesh(new THREE.PlaneGeometry(0.57, 0.35), lapScrM); lapScr.position.set(0, 0.2, 0.009); lid.add(lapScr);
  const lapGlow = new THREE.PointLight(0x9ab4ff, 3.2, 3, 2); lapGlow.position.set(0.4, 1.1, -1.1); room.add(lapGlow);
  const photoC = canvas(300, 380), photoT = tex(photoC);
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.3), new THREE.MeshStandardMaterial({ map: photoT, roughness: 0.4 })); photo.position.set(0.98, 1.3, -1.985); photo.rotation.z = 0.06; room.add(photo);
  const tape = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.025), new THREE.MeshStandardMaterial({ color: 0xe8e4d0, roughness: 0.9, transparent: true, opacity: 0.8 })); tape.position.set(0.99, 1.45, -1.98); tape.rotation.z = 0.2; room.add(tape);
  const lampG = new THREE.Group(); lampG.position.set(-0.2, 0.81, -1.65); room.add(lampG);
  const lampM = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.6, roughness: 0.4 });
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 8), lampM); arm.position.set(0, 0.22, 0); arm.rotation.z = 0.3; lampG.add(arm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 20, 1, true), lampM); shade.position.set(-0.07, 0.44, 0.04); shade.rotation.z = -0.7; lampG.add(shade);
  const lamp = new THREE.SpotLight(0xffb070, 16, 5, 0.9, 0.6, 1.4); lamp.position.set(-0.27, 1.25, -1.6); lamp.target.position.set(0.4, 1.2, -1.1); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); scene.add(lamp, lamp.target);
  // the bunk and a locker, a duffel bag
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a4030, metalness: 0.5, roughness: 0.6 });
  const bunk = new THREE.Group(); bunk.position.set(-2.2, 0, 0.6); room.add(bunk);
  for (const y of [0.45, 1.6]) { const mat = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.16, 2.0, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0x5a6048, roughness: 0.95 })); mat.position.y = y; bunk.add(mat); const fr = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 2.05), metal); fr.position.y = y - 0.1; bunk.add(fr); }
  for (const [x, z] of [[-0.5, -1], [0.5, -1], [-0.5, 1], [0.5, 1]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.0, 0.05), metal); p.position.set(x, 1.0, z); bunk.add(p); }
  const locker = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.9, 0.5), metal); locker.position.set(2.5, 0.95, -1.6); room.add(locker);
  const duffel = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.5, 6, 12), new THREE.MeshStandardMaterial({ color: 0x4a5238, roughness: 0.95 })); duffel.rotation.z = Math.PI / 2; duffel.position.set(2.2, 0.2, 0.3); room.add(duffel);
  // a string of warm bulbs along the ceiling
  const bulbs = []; for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc88a })); b.position.set(-2.6 + i * 0.65, 2.75 - Math.sin((i / 8) * Math.PI) * 0.15, -1.85); room.add(b); bulbs.push(b); }
  const strLight = new THREE.PointLight(0xffb070, 3, 7, 1.6); strLight.position.set(0, 2.5, -1.5); scene.add(strLight);
  const moon = new THREE.DirectionalLight(0x6a80c0, 0.4); moon.position.set(-2, 3, -5); scene.add(moon);
  scene.add(new THREE.HemisphereLight(0x5a6080, 0x2a1a0e, 0.55));
  // dad (olive T-shirt, dog tags), at the desk in a folding chair
  const dad = makeDad({ outfit: "tee" }); dad.mask.visible = false; scene.add(dad.root);
  const chair = new THREE.Group(); chair.position.set(0.4, 0, -0.85); room.add(chair);
  { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.45), metal); seat.position.y = 0.5; chair.add(seat); const bk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.03), metal); bk.position.set(0, 0.8, 0.22); chair.add(bk); }
  const pad = makePad({ led: 0xe8ecff }); scene.add(pad.group);
  return { scene, camera, dad, pad, lapScrM, photoC, photoT, lapGlow, chair, bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: { ao: { intensity: 1, radius: 0.35 }, grade: { grain: 0.045, ca: 0.4, warm: 0.7 } },
    update(t, { screen = null } = {}) { if (screen && lapScrM.map !== screen) { lapScrM.map = screen; lapScrM.needsUpdate = true; } lapGlow.intensity = 5 + Math.sin(t * 9) * 0.2; },
  };
}
