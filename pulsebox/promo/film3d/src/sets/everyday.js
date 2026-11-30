// Everyday pieces for the non-horror shorts.
//  makeStand(): Lily's lemonade stand (a table, a striped awning, the sign, a pitcher, cups, a cash jar that fills).
//  makeGoal(): a soccer goal; makeCrowd(n): simple people in bright shirts (cheap enough for a queue of thirty).
//  createClassroom(): a classroom (desks, chalkboard, windows, a clock, the door), the hallway beyond the door, and the
//    principal's office at the end of it (a desk with a coffee mug). makePlane(): a folded paper plane.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeJay } from "../jay.js";
import { labelTexture } from "../textures.js";

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
function tex(draw, w = 512, h = 512, rep = null) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
const box = (w, h, d, m, x, y, z, p) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; p.add(b); return b; };

export function makeStand() {
  const g = new THREE.Group(), wood = std(0xd8b07a, { roughness: 0.7 });
  box(1.6, 0.06, 0.7, wood, 0, 0.9, 0, g); box(1.6, 0.86, 0.04, std(0xffffff, { map: tex((c, w, h) => { c.fillStyle = "#fff6d0"; c.fillRect(0, 0, w, h); c.fillStyle = "#e8b81a"; c.font = "bold 92px Georgia, serif"; c.textAlign = "center"; c.fillText("LEMONADE", w / 2, 150); c.fillStyle = "#e84a2a"; c.font = "bold 70px Georgia, serif"; c.fillText("ICE COLD  $3", w / 2, 260); for (let i = 0; i < 6; i++) { c.fillStyle = "#f2d23a"; c.beginPath(); c.arc(60 + i * 80, 340, 26, 0, 7); c.fill(); } }, 512, 400) }), 0, 0.45, 0.33, g);
  for (const x of [-0.75, 0.75]) { box(0.05, 1.9, 0.05, wood, x, 0.95, -0.3, g); box(0.05, 1.9, 0.05, wood, x, 0.95, 0.3, g); }
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.9, 1, 1), std(0xffffff, { map: tex((c, w, h) => { for (let x = 0; x < w; x += 64) { c.fillStyle = (x / 64) % 2 ? "#ffffff" : "#ffcf2a"; c.fillRect(x, 0, 64, h); } }, 512, 256), side: THREE.DoubleSide })); awn.rotation.x = -Math.PI / 2 + 0.35; awn.position.set(0, 1.95, 0.05); g.add(awn);
  const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 20), new THREE.MeshPhysicalMaterial({ color: 0xffe25a, roughness: 0.1, transmission: 0.4, transparent: true, opacity: 0.85 })); pitcher.position.set(-0.45, 1.08, 0); g.add(pitcher);
  for (let i = 0; i < 5; i++) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.11, 14), std(0xff5a6a)); cup.position.set(-0.15 + i * 0.1, 0.99, 0.15); g.add(cup); }
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.32, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); jar.position.set(0.5, 1.09, 0); g.add(jar);
  const cash = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 20), std(0xffffff, { map: tex((c, w, h) => { c.fillStyle = "#6aa86a"; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? "40,90,40" : "200,230,180"},.6)`; c.save(); c.translate(Math.random() * w, Math.random() * h); c.rotate(Math.random() * 3); c.fillRect(-30, -12, 60, 24); c.restore(); } }, 256, 128) })); cash.position.set(0.5, 0.94, 0); g.add(cash);
  return { group: g, setCash(k) { const h = Math.max(0.01, k * 0.3); cash.scale.y = h; cash.position.y = 0.935 + h / 2; } };
}
export function makeGoal() {
  const g = new THREE.Group(), white = std(0xffffff, { roughness: 0.4 });
  for (const x of [-2.4, 2.4]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 10), white); p.position.set(x, 1.0, 0); g.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.9, 10), white); bar.rotation.z = Math.PI / 2; bar.position.y = 2.0; g.add(bar);
  const net = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2, 24, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.5 })); net.position.set(0, 1.0, -0.9); net.rotation.x = 0.4; g.add(net);
  return g;
}
export function makeCrowd(n) {
  const people = []; const skins = [0xf2c09a, 0xc8915e, 0x8a5a3a, 0xe8b08a, 0x5a3a2a], shirts = [0xff5a5a, 0x4fa8ff, 0x5ee08a, 0xffb23d, 0xb47bff, 0xffffff, 0x2a2a3a, 0xffe14a];
  for (let i = 0; i < n; i++) { const p = new THREE.Group(), h = 1.3 + ((i * 37) % 10) / 20, sh = std(shirts[i % shirts.length]);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, h * 0.35, 4, 10), sh); body.position.y = h * 0.58; body.castShadow = true; p.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), std(skins[i % skins.length])); head.position.y = h * 0.95; head.castShadow = true; p.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), std([0x2a1a12, 0xc89a4a, 0x1a1a1a, 0x8a4a2a][i % 4])); hair.position.y = h * 0.97; p.add(hair);
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, h * 0.3, 4, 8), std(0x2a3a5a)); leg.position.set(0.09 * s, h * 0.2, 0); p.add(leg); }
    people.push({ g: p, h, seed: i * 1.7 }); }
  return people;
}
export function makePlane() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xfbfbf6, roughness: 0.6, side: THREE.DoubleSide, flatShading: true });
  const geo = new THREE.BufferGeometry(); const P = [0, 0, 0.18, -0.11, 0.0, -0.1, 0, -0.02, -0.1, 0, 0, 0.18, 0.11, 0.0, -0.1, 0, -0.02, -0.1, 0, 0, 0.18, 0, -0.02, -0.1, 0, -0.05, -0.06];
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.computeVertexNormals(); const plane = new THREE.Mesh(geo, m); plane.castShadow = true; g.add(plane); return g;
}

export function createClassroom() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe8f0);
  const camera = new THREE.PerspectiveCamera(46, 1080 / 1920, 0.03, 120);
  const wallM = std(0xe8e0c8, { roughness: 0.9 }), floorT = tex((c, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { c.fillStyle = (x + y) / 64 % 2 ? "#d8d0c0" : "#c8beac"; c.fillRect(x, y, 64, 64); } }, 256, 256, [10, 10]);
  // the classroom: x -4..4, z -5..5; door on the right wall (x = 4) at z = -2.5
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 10), std(0xffffff, { map: floorT, roughness: 0.45 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  box(8, 3.2, 0.1, wallM, 0, 1.6, -5, scene); box(8, 3.2, 0.1, wallM, 0, 1.6, 5, scene); box(0.1, 3.2, 10, wallM, -4, 1.6, 0, scene);
  box(0.1, 3.2, 6.5, wallM, 4, 1.6, 1.75, scene); box(0.1, 3.2, 1.6, wallM, 4, 1.6, -4.2, scene); box(0.1, 1.0, 0.9, wallM, 4, 2.7, -2.95, scene);   // the door gap: z -3.4..-2.5
  box(8, 0.1, 10, std(0xf2f2ee), 0, 3.2, 0, scene);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 1.6), std(0xffffff, { map: tex((c, w, h) => { c.fillStyle = "#2a4a3a"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(255,255,255,.8)"; c.fillStyle = "rgba(255,255,255,.85)"; c.font = "48px 'Comic Sans MS', cursive"; c.fillText("Physics: Flight", 40, 80); c.font = "36px 'Comic Sans MS', cursive"; c.fillText("lift > weight", 60, 160); c.fillText("drag  thrust", 60, 220); c.lineWidth = 4; c.beginPath(); c.moveTo(600, 180); c.quadraticCurveTo(780, 60, 960, 200); c.stroke(); }, 1024, 364) })); board.position.set(0, 1.75, -4.94); scene.add(board);
  for (let i = 0; i < 3; i++) { const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.4), new THREE.MeshBasicMaterial({ color: 0xbfe0ff })); win.rotation.y = Math.PI / 2; win.position.set(-3.94, 1.8, -3 + i * 3); scene.add(win); }
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), std(0xffffff, { map: labelTexture("8:15", { w: 256, h: 256, px: 70, color: "#1a1a2a" }) })); clk.position.set(2.8, 2.6, -4.94); scene.add(clk);
  const deskM = std(0xc8a06a), legM = std(0x5a5a62, { metalness: 0.6 }), desks = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const d = new THREE.Group(); d.position.set(-2.2 + c * 2.2, 0, -2 + r * 2.2); scene.add(d); box(1.1, 0.05, 0.6, deskM, 0, 0.75, 0, d); for (const [x, z] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) box(0.04, 0.75, 0.04, legM, x, 0.375, z, d); box(0.45, 0.05, 0.45, std(0x3a6aa8), 0, 0.45, 0.6, d); desks.push(d); }
  // the hallway (x 4..16 at z -3), lockers; the office at the end (x 16..20)
  const hall = new THREE.Group(); scene.add(hall);
  const hf = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), std(0xffffff, { map: floorT, roughness: 0.4 })); hf.rotation.x = -Math.PI / 2; hf.position.set(12, 0.001, -2.95); hall.add(hf);
  box(16, 3.2, 0.1, wallM, 12, 1.6, -4.15, hall); box(16, 3.2, 0.1, wallM, 12, 1.6, -1.75, hall); box(16, 0.1, 2.4, std(0xf2f2ee), 12, 3.2, -2.95, hall);
  for (let i = 0; i < 18; i++) { const l = new THREE.Mesh(new RoundedBoxGeometry(0.55, 1.8, 0.4, 2, 0.02), std([0x3a6aa8, 0x2a5a98][i % 2], { metalness: 0.4, roughness: 0.4 })); l.position.set(5 + i * 0.6, 0.9, -3.92); hall.add(l); }
  for (let i = 0; i < 4; i++) { const lt = new THREE.PointLight(0xfff4e0, 3, 6, 1.6); lt.position.set(6 + i * 3.5, 3.0, -2.95); hall.add(lt); }
  const office = new THREE.Group(); office.position.set(19, 0, -2.95); scene.add(office);
  box(0.1, 3.2, 2.4, wallM, 1.6, 1.6, 0, office); const odesk = box(1.6, 0.06, 0.8, std(0x5a3a22), 0.6, 0.78, 0, office); box(1.5, 0.75, 0.7, std(0x4a2e1a), 0.6, 0.375, 0, office);
  const mug = new THREE.Group(); mug.position.set(0.35, 0.81, 0.1); office.add(mug);
  const mugB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.13, 24, 1, true), std(0xffffff, { side: THREE.DoubleSide, map: tex((c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#c82a2a"; c.font = "bold 30px sans-serif"; c.textAlign = "center"; c.fillText("WORLD'S BEST", w / 2, 50); c.fillText("PRINCIPAL", w / 2, 92); }, 512, 128) })); mugB.position.y = 0.065; mug.add(mugB);
  const mugBot = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20), std(0xffffff)); mugBot.rotation.x = -Math.PI / 2; mugBot.position.y = 0.002; mug.add(mugBot);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.056, 20), std(0x3a2010, { roughness: 0.1 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.11; mug.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16, Math.PI), std(0xffffff)); handle.position.set(0.065, 0.07, 0); handle.rotation.z = -Math.PI / 2; mug.add(handle);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.12), new THREE.MeshBasicMaterial({ map: labelTexture("PRINCIPAL", { w: 512, h: 100, px: 70, color: "#d8b04a" }), transparent: true })); plaque.position.set(0.6, 0.83, 0.41); office.add(plaque);
  // splash drops
  const drops = []; for (let i = 0; i < 18; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), std(0x3a2010, { roughness: 0.1 })); d.visible = false; mug.add(d); drops.push({ d, a: i * 0.35, v: 0.8 + (i % 5) * 0.25 }); }
  // light
  const sunIn = new THREE.DirectionalLight(0xfff4e0, 2.2); sunIn.position.set(-8, 6, 2); sunIn.target.position.set(0, 0, 0); sunIn.castShadow = true; sunIn.shadow.mapSize.set(2048, 2048); Object.assign(sunIn.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 }); scene.add(sunIn, sunIn.target);
  scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x8a7a6a, 1.1));
  const jay = makeJay(); scene.add(jay.root); const maya = makeJay({ variant: "maya" }); scene.add(maya.root);
  return {
    scene, camera, jay, maya, desks, mug, office, bloom: { strength: 0.3, radius: 0.4, threshold: 0.9 },
    update(t, { splash = -1 } = {}) { drops.forEach((q) => { q.d.visible = splash >= 0 && splash < 1.2; if (!q.d.visible) return; const k = splash; q.d.position.set(Math.cos(q.a) * 0.08 * k * q.v, 0.13 + k * q.v * 0.9 - k * k * 2.2, Math.sin(q.a) * 0.08 * k * q.v); }); },
  };
}
