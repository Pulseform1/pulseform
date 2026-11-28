// 11:11: Jay's bathroom at night. Grimy white tiles, a sink, a ceiling light, the door behind him onto a dark hallway, a
// little clock on the counter, and the mirror. The mirror isn't a reflection: it's a mirrored copy of the whole room behind
// the glass, with its own Jay (`mirrorJay`), so the reflection can do what it likes. Things can stand in the mirror's
// doorway that aren't in the real one. `crack` breaks the glass (from the inside).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeJay } from "../jay.js";

export const MZ = -1.5;   // the mirror's plane
const X0 = -1.3, X1 = 1.3, Z1 = 1.6, RH = 2.6, MW = 1.0, MY0 = 1.15, MY1 = 2.05, DOORX = -0.55;
function canvas(w, h, draw, rep = [1, 1]) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t; }
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.6, ...o });

function buildRoom(parent, mats) {
  const { tile, floorM, ceilM, dark, porcelain, wood, chrome } = mats;
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); p.receiveShadow = true; parent.add(p); return p; };
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
  const W = X1 - X0, D = Z1 - MZ, ZC = (Z1 + MZ) / 2;
  plane(W, D, floorM, 0, 0, ZC, 0, -Math.PI / 2); plane(W, D, ceilM, 0, RH, ZC, 0, Math.PI / 2);
  plane(D, RH, tile, X0, RH / 2, ZC, Math.PI / 2); plane(D, RH, tile, X1, RH / 2, ZC, -Math.PI / 2);
  // the mirror wall, with a hole where the glass is
  const side = (W - MW) / 2; plane(side, RH, tile, X0 + side / 2, RH / 2, MZ); plane(side, RH, tile, X1 - side / 2, RH / 2, MZ); plane(MW, MY0, tile, 0, MY0 / 2, MZ); plane(MW, RH - MY1, tile, 0, MY1 + (RH - MY1) / 2, MZ);
  // the door wall: a doorway onto the dark hall
  const dw = 0.85, l = DOORX - dw / 2 - X0, r = X1 - (DOORX + dw / 2); plane(l, RH, tile, X0 + l / 2, RH / 2, Z1, Math.PI); plane(r, RH, tile, X1 - r / 2, RH / 2, Z1, Math.PI); plane(dw, RH - 2.05, tile, DOORX, 2.05 + (RH - 2.05) / 2, Z1, Math.PI);
  plane(dw, 2.05, dark, DOORX, 1.025, Z1 + 0.6, Math.PI);   // the hall: black
  for (const s of [-1, 1]) plane(0.6, 2.05, dark, DOORX + s * dw / 2, 1.025, Z1 + 0.3, s * Math.PI / 2);
  for (const [w, h, x, y] of [[0.06, 2.1, DOORX - dw / 2 - 0.03, 1.05], [0.06, 2.1, DOORX + dw / 2 + 0.03, 1.05], [dw + 0.12, 0.06, DOORX, 2.08]]) box(w, h, 0.05, wood, x, y, Z1 - 0.02);
  // the vanity: counter, sink, tap; a frame round the glass; the light over it; a towel; a cup with brushes
  box(1.5, 0.08, 0.55, std({ color: 0xd8d4cc, roughness: 0.3 }), 0, 0.86, MZ + 0.275); box(1.46, 0.82, 0.5, wood, 0, 0.41, MZ + 0.26);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.12, 24, 1, true), porcelain); basin.position.set(0, 0.84, MZ + 0.3); parent.add(basin);
  box(0.03, 0.14, 0.03, chrome, 0, 0.97, MZ + 0.08); box(0.03, 0.03, 0.14, chrome, 0, 1.03, MZ + 0.14);
  for (const [w, h, x, y] of [[MW + 0.1, 0.05, 0, MY1 + 0.025], [MW + 0.1, 0.05, 0, MY0 - 0.025], [0.05, MY1 - MY0, -MW / 2 - 0.025, (MY0 + MY1) / 2], [0.05, MY1 - MY0, MW / 2 + 0.025, (MY0 + MY1) / 2]]) box(w, h, 0.04, chrome, x, y, MZ + 0.02);
  box(0.6, 0.06, 0.08, std({ color: 0xf0e8d8, emissive: 0xffe0b0, emissiveIntensity: 0.4 }), 0, MY1 + 0.15, MZ + 0.05);
  box(0.06, 0.6, 0.35, std({ color: 0x4a6a7a, roughness: 1 }), X1 - 0.04, 1.2, MZ + 0.7);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 16), std({ color: 0x8ac8d8 })); cup.position.set(0.5, 0.95, MZ + 0.12); parent.add(cup);
  box(0.1, 0.2, 0.08, std({ color: 0xe8e8e8 }), -0.55, 1.0, MZ + 0.1);
}

export function createBathroom() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x020203); scene.fog = new THREE.Fog(0x030305, 3, 9);
  const camera = new THREE.PerspectiveCamera(46, 1080 / 1920, 0.03, 40);
  const tileT = canvas(512, 512, (g, w, h) => { g.fillStyle = "#c8c6be"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a8880"; g.lineWidth = 4; for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? 32 : 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(60,50,30,${Math.random() * 0.12})`; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 40, 4 + Math.random() * 30, 0, 0, 7); g.fill(); } }, [4, 4]);
  const floorT = canvas(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#2a2a2e" : "#d0ccc4"; g.fillRect(x * 64, y * 64, 64, 64); } }, [4, 5]);
  const mats = { tile: std({ map: tileT, roughness: 0.4 }), floorM: std({ map: floorT, roughness: 0.5 }), ceilM: std({ color: 0xb8b4aa }), dark: new THREE.MeshBasicMaterial({ color: 0x000000 }),
    porcelain: std({ color: 0xf0ece4, roughness: 0.2, side: THREE.DoubleSide }), wood: std({ color: 0x3a2a1e }), chrome: std({ color: 0xb8bcc0, metalness: 0.9, roughness: 0.2 }) };
  buildRoom(scene, mats);
  const mirror = new THREE.Group(); mirror.position.z = 2 * MZ; mirror.scale.z = -1; scene.add(mirror); buildRoom(mirror, mats);   // the room behind the glass
  // the glass: a faint sheen you can see through; the crack (from the inside)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(MW, MY1 - MY0), new THREE.MeshPhysicalMaterial({ color: 0x9ab0c0, transparent: true, opacity: 0.06, roughness: 0.05, metalness: 0.2, depthWrite: false })); glass.position.set(0, (MY0 + MY1) / 2, MZ + 0.003); scene.add(glass);
  const crackT = canvas(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(235,240,245,.9)"; g.lineWidth = 2.5; const cx = w * 0.46, cy = h * 0.42;
    for (let i = 0; i < 16; i++) { let x = cx, y = cy, a = (i / 16) * Math.PI * 2 + Math.random() * 0.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { a += (Math.random() - 0.5) * 0.5; x += Math.cos(a) * (18 + Math.random() * 26); y += Math.sin(a) * (18 + Math.random() * 26); g.lineTo(x, y); } g.stroke(); }
    for (let r = 30; r < 260; r += 45 + Math.random() * 30) { g.beginPath(); for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI * 2, rr = r * (0.85 + Math.random() * 0.3); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.5)"; g.beginPath(); g.arc(cx, cy, 10, 0, 7); g.fill(); });
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(MW, MY1 - MY0), new THREE.MeshBasicMaterial({ map: crackT, transparent: true, depthWrite: false })); crack.position.set(0, (MY0 + MY1) / 2, MZ + 0.006); crack.visible = false; scene.add(crack);
  // Jay, and the Jay in the mirror (a mirror image, posed on his own)
  const jay = makeJay(), mirrorJay = makeJay(); [jay, mirrorJay].forEach((r) => r.root.scale.setScalar(0.78)); scene.add(jay.root); mirror.add(mirrorJay.root);
  const brush = (rig) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.18, 0.016), std({ color: 0x3ad8ff })); b.position.set(0, -0.42, 0.05); b.rotation.x = 0.9; rig.J.elbow1.add(b); return b; };
  const brushes = [brush(jay), brush(mirrorJay)];
  // the clock on the counter
  const cc = document.createElement("canvas"); cc.width = 256; cc.height = 96; const cg = cc.getContext("2d"); const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace; let cLast = null;
  const drawClock = (text) => { if (text === cLast) return; cLast = text; cg.fillStyle = "#050304"; cg.fillRect(0, 0, 256, 96); cg.font = "700 70px 'Chakra Petch', sans-serif"; cg.textAlign = "center"; cg.textBaseline = "middle"; cg.fillStyle = "rgba(255,40,40,.12)"; cg.fillText("88:88", 120, 50); cg.shadowColor = "#ff2a2a"; cg.shadowBlur = 12; cg.fillStyle = "#ff3a3a"; cg.fillText(text, 120, 50); cg.shadowBlur = 0; ct.needsUpdate = true; };
  const clock = new THREE.Group(); clock.position.set(-0.45, 0.94, MZ + 0.35); clock.rotation.y = 0.5; scene.add(clock);
  { const body = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.08, 0.07, 2, 0.012), std({ color: 0x15131a })); clock.add(body); const f = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.066), new THREE.MeshBasicMaterial({ map: ct })); f.position.z = 0.036; clock.add(f); }
  // light: the bulb over the mirror (and its double in the mirror), a little cold fill from the hall
  const bulb = new THREE.PointLight(0xffe2b8, 3.2, 6, 1.5); bulb.position.set(0, 2.3, MZ + 0.5); bulb.castShadow = true; bulb.shadow.mapSize.set(1024, 1024); scene.add(bulb);
  const bulbM = new THREE.PointLight(0xffe2b8, 3.2, 6, 1.5); bulbM.position.set(0, 2.3, MZ + 0.5); mirror.add(bulbM);
  const hemi = new THREE.HemisphereLight(0x6a7088, 0x1a1612, 0.25); scene.add(hemi);
  return {
    scene, camera, jay, mirrorJay, mirror, brushes, crack, glass, MZ, DOORX, Z1, bloom: { strength: 0.35, radius: 0.4, threshold: 0.9 },
    // light 0..1 (flicker below 1), clock text, crack, morning (daylight from the hall)
    update(t, { light = 1, flicker = 0, clock: ck = "11:10", crack: cr = 0, morning = 0, mirrorLight = 1 } = {}) {
      const fl = flicker > 0 && Math.sin(t * 37) + Math.sin(t * 13.1) * 0.8 > 0.9 ? 0.1 : 1; const k = light * fl;
      bulb.intensity = 3.2 * k; bulbM.intensity = 3.2 * k * mirrorLight; hemi.intensity = 0.25 * Math.max(0.15, k) + morning * 0.5; drawClock(ck); crack.visible = cr > 0;
    },
  };
}
