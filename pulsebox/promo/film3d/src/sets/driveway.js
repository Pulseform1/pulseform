// Shot 100: Jay's driveway at sunset. The house and garage, a hoop over the garage door (backboard, rim, a net that
// swishes), the driveway, the lawn, trees, a warm low sun with long shadows. Jay with the ball; Maya watching from the
// lawn. The ball flies on an arc from his hands: shoot(k, kind) puts it along the arc ("make", "rim", "short").
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeJay } from "../jay.js";
const lerp = (a, b, k) => a + (b - a) * k;
import { gradientSky, glowSprite } from "./common.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
function tex(draw, w = 512, h = 512, rep = null) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
export const RIM = new THREE.Vector3(0, 3.05, -4.45);

export function createDriveway({ day = false } = {}) {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(day ? 0xcfe4ff : 0xffb89a, 25, 90);
  const camera = new THREE.PerspectiveCamera(45, 1080 / 1920, 0.05, 300);
  const skyN = gradientSky([[0, "#ffd8a0"], [0.42, "#ff9a7a"], [0.52, "#d86a8a"], [0.7, "#6a4a9a"], [1, "#2a2a5a"]], { radius: 200 }), skyD = gradientSky([[0, "#e8f4ff"], [0.45, "#a8d4ff"], [0.6, "#6ab0ff"], [1, "#2a70d8"]], { radius: 200 }); scene.add(skyN, skyD); skyN.visible = !day; skyD.visible = day;
  const sunG = glowSprite(0xffd08a, 40, 0.9); sunG.position.set(-90, 14, 60); scene.add(sunG); sunG.visible = !day;
  // ground: concrete driveway, lawn, the street
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), std(0xffffff, { map: tex((g, w, h) => { g.fillStyle = "#4a7a2e"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${40 + Math.random() * 60},${90 + Math.random() * 70},${30 + Math.random() * 30},.6)`; g.fillRect(Math.random() * w, Math.random() * h, 1, 3 + Math.random() * 4); } }, 512, 512, [40, 40]), roughness: 0.95 })); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; scene.add(lawn);
  const conc = std(0xffffff, { map: tex((g, w, h) => { g.fillStyle = "#b8b2aa"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { const k = Math.random(); g.fillStyle = `rgba(${150 + k * 60},${145 + k * 60},${140 + k * 55},.5)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = "rgba(60,55,50,.5)"; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, 256, 256, [2, 4]), roughness: 0.85 });
  const drive = new THREE.Mesh(new THREE.PlaneGeometry(6, 16), conc); drive.rotation.x = -Math.PI / 2; drive.position.set(0, 0.01, 2.5); drive.receiveShadow = true; scene.add(drive);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(120, 8), std(0x3a3a40, { roughness: 0.9 })); street.rotation.x = -Math.PI / 2; street.position.set(0, 0.005, 14.5); street.receiveShadow = true; scene.add(street);
  // the house: walls, roof, the garage door, a window, the front door
  const sideM = std(0xe8dcc8, { roughness: 0.85 }), trimM = std(0xffffff, { roughness: 0.6 }), roofM = std(0x5a3a32, { roughness: 0.9 });
  const house = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 8), sideM); house.position.set(2.5, 2.3, -9.05); house.castShadow = house.receiveShadow = true; scene.add(house);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 5.2, 2.4, 4, 1), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1.45, 1, 0.82); roof.position.set(2.5, 5.8, -9.05); roof.castShadow = true; scene.add(roof);
  const garage = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), std(0xffffff, { map: tex((g, w, h) => { g.fillStyle = "#f2eee6"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += h / 5) { g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, y, w, 4); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(0, y + 5, w, 3); } for (let x = 0; x < w; x += w / 6) { g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(x + 8, 0, w / 6 - 16, h); } }), roughness: 0.6 })); garage.position.set(0, 1.3, -5.04); scene.add(garage);
  for (const [w, h, x, y] of [[4.5, 0.15, 0, 2.65], [0.15, 2.7, -2.17, 1.35], [0.15, 2.7, 2.17, 1.35]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), trimM); b.position.set(x, y, -5.0); scene.add(b); }
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ color: 0x8ab0d8, roughness: 0.1, metalness: 0.5, emissive: 0x3a2a1a, emissiveIntensity: 0.4 })); win.position.set(5.5, 2.4, -5.04); scene.add(win);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), std(0x3a5a7a, { roughness: 0.5 })); door.position.set(3.4, 1.05, -5.04); scene.add(door);
  // the hoop: backboard over the garage, the rim, the net
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.05, 0.05, 3, 0.02), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, transparent: true, opacity: 0.75 })); board.position.set(0, 3.45, -4.95); board.castShadow = true; scene.add(board);
  const sq = new THREE.Mesh(new THREE.PlaneGeometry(0.59, 0.45), new THREE.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: 0.9, wireframe: false })); sq.position.set(0, 3.25, -4.92); const sqIn = new THREE.Mesh(new THREE.PlaneGeometry(0.53, 0.39), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15 })); sqIn.position.set(0, 3.25, -4.918); scene.add(sq, sqIn);
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.45), std(0x2a2a2e, { metalness: 0.6 })); bracket.position.set(0, 3.0, -4.75); scene.add(bracket);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.012, 8, 40), std(0xff5a1a, { metalness: 0.6, roughness: 0.35 })); rim.rotation.x = Math.PI / 2; rim.position.copy(RIM); rim.castShadow = true; scene.add(rim);
  const netM = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }); const netG = new THREE.BufferGeometry(); const NETN = 16, netP = new Float32Array(NETN * 4 * 12); netG.setAttribute("position", new THREE.BufferAttribute(netP, 3)); const net = new THREE.LineSegments(netG, netM); scene.add(net);
  function setNet(sw) { let o = 0; const pt = (i, k) => { const a = (i / NETN) * Math.PI * 2 + k * 0.3 * (i % 2 ? 1 : -1), r = 0.23 * (1 - k * 0.38), y = RIM.y - k * 0.42 + Math.sin(sw * 9 + i) * 0.04 * sw * k; return [RIM.x + Math.cos(a) * r + Math.sin(sw * 7 + i) * 0.03 * sw * k, y, RIM.z + Math.sin(a) * r]; };
    for (let i = 0; i < NETN; i++) for (let s = 0; s < 4; s++) { netP.set([...pt(i, s / 4), ...pt(i + 1, (s + 1) / 4)], o); o += 6; netP.set([...pt(i, s / 4), ...pt(i, (s + 1) / 4)], o); o += 6; } netG.attributes.position.needsUpdate = true; }
  setNet(0);
  // trees and a fence along the lawn
  for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * (9 + Math.random() * 14), z = -14 + Math.random() * 22, h = 4 + Math.random() * 4; const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, h * 0.5, 7), std(0x4a3222)); tr.position.set(x, h * 0.25, z); tr.castShadow = true; scene.add(tr);
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 + Math.random(), 1), std(0x3a6a2a, { flatShading: true })); lf.position.set(x, h * 0.6, z); lf.scale.y = 1.2; lf.castShadow = true; scene.add(lf); }
  for (let i = 0; i < 6; i++) { const nb = new THREE.Mesh(new THREE.BoxGeometry(9, 4, 7), std([0xc8b8a8, 0xa8b8c8, 0xd8c8a0][i % 3])); nb.position.set(-22 + (i % 3) * 22 + (i > 2 ? 0 : -2), 2, i > 2 ? 24 : -12); scene.add(nb); }
  // light: low warm sun, a cool sky fill
  const sun = new THREE.DirectionalLight(day ? 0xfff4e0 : 0xffc890, day ? 3.0 : 2.6); sun.position.set(...(day ? [-8, 16, 8] : [-14, 6, 10])); sun.target.position.set(0, 0, -2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 50 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(day ? 0xcfe4ff : 0xa8a0d8, 0x5a4a3a, day ? 1.2 : 0.9); scene.add(hemi);
  // people and the ball
  const jay = makeJay(); scene.add(jay.root); const maya = makeJay({ variant: "maya" }); scene.add(maya.root);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), new THREE.MeshStandardMaterial({ map: tex((g, w, h) => { g.fillStyle = "#e8742a"; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = "#1a0c06"; g.lineWidth = 6; for (const x of [0, w / 4, w / 2, (3 * w) / 4]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); }, 256, 128), roughness: 0.75 }));
  ball.castShadow = true; scene.add(ball);
  const set = {
    scene, camera, jay, maya, ball, RIM, bloom: { strength: 0.35, radius: 0.5, threshold: 0.88 },
    // the ball on its way from `from` (his hands) to the rim: kind "make" (through), "rim" (off the front of the rim), "short" (airball)
    shoot(k, kind = "make", from = new THREE.Vector3(0.05, 2.25, -0.15)) {
      const end = kind === "make" ? RIM.clone().add(new THREE.Vector3(0, 0.05, 0)) : kind === "rim" ? RIM.clone().add(new THREE.Vector3(0.02, 0.1, 0.22)) : RIM.clone().add(new THREE.Vector3(0.1, -0.5, 0.6));
      const top = Math.max(from.y, end.y) + 1.25;
      if (k <= 1) { const p = from.clone().lerp(end, k); p.y = lerp(from.y, end.y, k) + 4 * (top - Math.max(from.y, end.y) + 0.2) * k * (1 - k); ball.position.copy(p); }
      else { const q = k - 1; if (kind === "make") ball.position.set(RIM.x, RIM.y - q * 2.6 - q * q * 3, RIM.z); else if (kind === "rim") ball.position.set(RIM.x + q * 0.8, RIM.y + 0.1 + q * 1.4 - q * q * 4.5, RIM.z + 0.22 + q * 2.4); else ball.position.set(end.x + q * 0.3, Math.max(0.12, end.y - q * 4), end.z + q * 1.5); }
      ball.rotation.x = -k * 12;
    },
    // dusk 0..1: day turning to sunset (for a set made with day: true)
    update(t, { swish = 0, dusk = 0 } = {}) { setNet(swish); if (day) { skyD.visible = dusk < 0.5; skyN.visible = dusk >= 0.5; sun.color.setRGB(1, lerp(0.96, 0.78, dusk), lerp(0.88, 0.56, dusk)); sun.position.set(-8 - dusk * 6, lerp(16, 6, dusk), 8 + dusk * 2); scene.fog.color.setRGB(lerp(0.81, 1, dusk), lerp(0.89, 0.72, dusk), lerp(1, 0.6, dusk)); } },
  };
  return set;
}
