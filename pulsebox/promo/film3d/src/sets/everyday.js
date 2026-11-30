// Everyday pieces for the non-horror shorts.
//  makeStand(): Lily's lemonade stand (a table, a striped awning, the sign, a pitcher, cups, a cash jar that fills).
//  makeGoal(): a soccer goal; makeCrowd(n): simple people in bright shirts (cheap enough for a queue of thirty).
//  createClassroom(): a classroom (desks, chalkboard, windows, a clock, the door), the hallway beyond the door, and the
//    principal's office at the end of it (a desk with a coffee mug). makePlane(): a folded paper plane.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { makeJay } from "../jay.js";
import { labelTexture } from "../textures.js";
import { gradientSky } from "./common.js";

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
  const cash = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 20), std(0xffffff, { map: tex((c, w, h) => { c.fillStyle = "#7ac07a"; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${Math.random() < 0.5 ? "30,100,40" : "210,240,190"},.8)`; c.save(); c.translate(Math.random() * w, Math.random() * h); c.rotate(Math.random() * 3); c.fillRect(-30, -12, 60, 24); c.restore(); } }, 256, 128) })); cash.position.set(0.5, 0.94, 0); g.add(cash);
  const billM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, side: THREE.DoubleSide, map: tex((c, w, h) => { c.fillStyle = "#8ac88a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#2a6a3a"; c.lineWidth = 6; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = "#2a6a3a"; c.beginPath(); c.arc(w / 2, h / 2, h * 0.28, 0, 7); c.fill(); c.font = "bold 40px serif"; c.fillText("1", 16, 48); c.fillText("1", w - 40, h - 16); }, 256, 110) });
  const bills = []; for (let i = 0; i < 12; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.07), billM); const a = i * 2.4; b.position.set(0.5 + Math.cos(a) * 0.07, 1.26 + (i % 3) * 0.02, Math.sin(a) * 0.07); b.rotation.set(-1.2 + (i % 4) * 0.4, a, 0.5 - (i % 3) * 0.4); b.visible = false; g.add(b); bills.push(b); }
  cash.material.map.colorSpace = THREE.SRGBColorSpace;
  return { group: g, setCash(k) { const h = Math.max(0.01, Math.min(1, k) * 0.3); cash.scale.y = h; cash.position.y = 0.935 + h / 2; bills.forEach((b, i) => (b.visible = k > 0.8 + i * 0.016)); } };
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
    const legs = []; for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(0.09 * s, h * 0.36, 0); p.add(hip); const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, h * 0.3, 4, 8), std(0x2a3a5a)); leg.position.y = -h * 0.16; leg.castShadow = true; hip.add(leg); legs.push(hip); }
    people.push({ g: p, h, seed: i * 1.7, legs, body }); }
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
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), std(0xffffff, { map: tex((c, w, h) => { c.fillStyle = "#fbfbf6"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1a1a2a"; c.lineWidth = 14; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 10, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100); c.lineTo(w / 2 + Math.cos(a) * 112, h / 2 + Math.sin(a) * 112); c.stroke(); } c.lineWidth = 10; c.lineCap = "round"; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + 50, h / 2 + 20); c.moveTo(w / 2, h / 2); c.lineTo(w / 2, h / 2 + 90); c.stroke(); }, 256, 256) })); clk.position.set(2.8, 2.6, -4.94); scene.add(clk);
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

// a park: the soccer field (lines, two goals), trees, a parking-lot edge; a day sky that fades to sunset (dusk 0..1)
export function createPark() {
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xcfe4ff, 30, 110);
  const camera = new THREE.PerspectiveCamera(46, 1080 / 1920, 0.05, 300);
  const skyD = gradientSky([[0, "#e8f4ff"], [0.45, "#a8d4ff"], [0.6, "#6ab0ff"], [1, "#2a70d8"]], { radius: 200 }), skyN = gradientSky([[0, "#ffd8a0"], [0.42, "#ff9a7a"], [0.52, "#d86a8a"], [0.7, "#6a4a9a"], [1, "#2a2a5a"]], { radius: 199 });
  scene.add(skyD, skyN); const nm = skyN.children[0].material; nm.transparent = true; nm.opacity = 0;
  const grass = tex((g, w, h) => { g.fillStyle = "#4f8a32"; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${40 + Math.random() * 60},${100 + Math.random() * 70},${30 + Math.random() * 30},.6)`; g.fillRect(Math.random() * w, Math.random() * h, 1, 3 + Math.random() * 4); } }, 512, 512, [40, 40]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), std(0xffffff, { map: grass, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  // the field: z -3..-27, x -18..18, mowed stripes and white lines
  const field = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, map: tex((g, w, h) => { for (let x = 0; x < w; x += w / 12) { g.fillStyle = (x / (w / 12)) % 2 ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.06)"; g.fillRect(x, 0, w / 12, h); } g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 6; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, h * 0.18, 0, 7); g.stroke(); g.strokeRect(4, h * 0.25, w * 0.12, h * 0.5); g.strokeRect(w - 4 - w * 0.12, h * 0.25, w * 0.12, h * 0.5); }, 1024, 682) }));
  field.rotation.x = -Math.PI / 2; field.position.set(0, 0.01, -15); field.receiveShadow = true; scene.add(field);
  for (const s of [-1, 1]) { const g = makeGoal(); g.position.set(18 * s, 0, -15); g.rotation.y = -s * Math.PI / 2; scene.add(g); }
  // bleachers along the far side, trees, a fence
  for (let r = 0; r < 4; r++) box(16, 0.08, 0.6, std(0xb8bcc4, { metalness: 0.5, roughness: 0.4 }), 0, 0.4 + r * 0.4, -29 - r * 0.6, scene);
  for (let i = 0; i < 26; i++) { const a = i / 26, x = -40 + a * 80 + Math.sin(i * 7) * 3, z = -36 - Math.cos(i * 3) * 4, h = 5 + (i % 4); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h * 0.5, 7), std(0x4a3222)); tr.position.set(x, h * 0.25, z); scene.add(tr); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + (i % 3) * 0.5, 1), std([0x3a6a2a, 0x4a7a32, 0x2f5a24][i % 3], { flatShading: true })); lf.position.set(x, h * 0.62, z); lf.scale.y = 1.2; lf.castShadow = true; scene.add(lf); }
  for (let i = 0; i < 10; i++) { const x = (i % 2 ? 1 : -1) * (24 + (i * 13) % 12), z = -10 + (i * 17) % 28, h = 5 + (i % 3); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, h * 0.5, 7), std(0x4a3222)); tr.position.set(x, h * 0.25, z); scene.add(tr); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), std(0x3a6a2a, { flatShading: true })); lf.position.set(x, h * 0.62, z); lf.castShadow = true; scene.add(lf); }
  const lot = new THREE.Mesh(new THREE.PlaneGeometry(60, 14), std(0x4a4a50, { roughness: 0.9 })); lot.rotation.x = -Math.PI / 2; lot.position.set(0, 0.005, 12); lot.receiveShadow = true; scene.add(lot);
  for (let i = 0; i < 7; i++) { const car = new THREE.Mesh(new RoundedBoxGeometry(2, 1.3, 4.2, 3, 0.3), std([0xd83a3a, 0xf2f2f2, 0x3a5ad8, 0x2a2a2e, 0x9ac8e8][i % 5], { metalness: 0.5, roughness: 0.35 })); car.position.set(-15 + i * 5, 0.75, 13); car.castShadow = true; scene.add(car); }
  const sun = new THREE.DirectionalLight(0xfff4e0, 3.0); sun.position.set(-8, 16, 8); sun.target.position.set(0, 0, -2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); sun.shadow.bias = -0.0005; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x5a4a3a, 1.2); scene.add(hemi);
  const lerp = (a, b, k) => a + (b - a) * k, cD = new THREE.Color(0xfff4e0), cN = new THREE.Color(0xffb070), fD = new THREE.Color(0xcfe4ff), fN = new THREE.Color(0xffb89a);
  return { scene, camera, bloom: { strength: 0.3, radius: 0.5, threshold: 0.9 },
    update(t, { dusk = 0 } = {}) { nm.opacity = dusk; sun.color.copy(cD).lerp(cN, dusk); sun.intensity = lerp(3.0, 2.4, dusk); sun.position.set(lerp(-8, -16, dusk), lerp(16, 5, dusk), lerp(8, 10, dusk)); hemi.intensity = lerp(1.2, 0.85, dusk); scene.fog.color.copy(fD).lerp(fN, dusk); } };
}

// the spelling bee: a school auditorium. A raised stage (y 0.9) with red curtains and a banner, the mic, a spotlight
// on the speller, the judges' table below the stage, rows of seated kids and parents. makeTrophy(): a gold cup.
export function makeTrophy() {
  const g = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: 0xf2c23a, metalness: 0.85, roughness: 0.25 });
  const pts = [[0.0, 0], [0.16, 0], [0.16, 0.06], [0.06, 0.1], [0.04, 0.32], [0.06, 0.36], [0.2, 0.42], [0.24, 0.62], [0.25, 0.7], [0.0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), gold); cup.castShadow = true; g.add(cup);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 8, 20, Math.PI), gold); h.position.set(0.25 * s, 0.56, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.34), new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.5 })); base.position.y = -0.06; g.add(base);
  return g;
}
export function createStage() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0e0a12); scene.fog = new THREE.Fog(0x0e0a12, 12, 30);
  const camera = new THREE.PerspectiveCamera(46, 1080 / 1920, 0.05, 100);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), std(0x5a3a2a, { roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const wood = std(0xffffff, { roughness: 0.45, map: tex((c, w, h) => { for (let x = 0; x < w; x += 32) { c.fillStyle = `hsl(28,${45 + (x % 3) * 5}%,${38 + ((x / 32) % 4) * 3}%)`; c.fillRect(x, 0, 32, h); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(x, 0, 2, h); } }, 512, 512, [4, 2]) });
  box(14, 0.9, 5, wood, 0, 0.45, -2.5, scene); box(14, 0.9, 0.05, std(0x2a1a12), 0, 0.45, 0.01, scene);
  const curtain = std(0xffffff, { roughness: 0.9, map: tex((c, w, h) => { for (let x = 0; x < w; x++) { const k = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 28); c.fillStyle = `rgb(${120 + k * 70},${12 + k * 14},${24 + k * 18})`; c.fillRect(x, 0, 1, h); } }, 1024, 64) });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), curtain); back.position.set(0, 3.9, -4.9); scene.add(back);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6.5), curtain); side.position.set(5.9 * s, 4.1, -0.3); scene.add(side); }
  const valance = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.2), curtain); valance.position.set(0, 6.6, -0.2); scene.add(valance);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(6, 0.9), std(0xffffff, { map: tex((c, w, h) => { c.fillStyle = "#1a3a8a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#f2c23a"; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = "#f2c23a"; c.font = "bold 92px Georgia, serif"; c.textAlign = "center"; c.fillText("SPELLING BEE FINALS", w / 2, 118); }, 1024, 160) })); banner.position.set(0, 5.4, -4.85); scene.add(banner);
  // the mic
  const mic = new THREE.Group(); mic.position.set(0, 0.9, -1.0); scene.add(mic); const metal = std(0x2a2a30, { metalness: 0.8, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.25, 8), metal); pole.position.y = 0.62; mic.add(pole); const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.03, 20), metal); mic.add(foot);
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.08, 4, 10), std(0x1a1a1e, { metalness: 0.5 })); head.position.set(0, 1.28, 0.05); head.rotation.x = 1.0; mic.add(head);
  // the judges' table (in front of the stage, stage left), three judges' chairs
  const table = new THREE.Group(); table.position.set(-3.6, 0, 2.4); table.rotation.y = 0.35; scene.add(table);
  box(2.6, 0.06, 0.8, std(0xe8e4dc), 0, 0.76, 0, table); box(2.6, 0.7, 0.04, std(0x1a3a8a), 0, 0.4, 0.4, table);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd8b04a, { metalness: 0.8, roughness: 0.3 })); bell.position.set(0.6, 0.79, 0.1); table.add(bell);
  // the audience: rows of chairs and seated people
  const people = makeCrowd(36), seats = [];
  people.forEach((p, i) => { const r = Math.floor(i / 9), c = i % 9; const x = -4 + c * 1.0 + (r % 2) * 0.3, z = 4.2 + r * 1.3; box(0.5, 0.45, 0.5, std(0x2a2a3a), x, 0.225, z, scene); p.g.position.set(x, -p.h * 0.18, z + 0.05); p.g.rotation.y = Math.PI; p.legs.forEach((l) => (l.visible = false)); scene.add(p.g); seats.push(p); });
  // light: a dim house, warm stage wash, a spotlight on the speller
  scene.add(new THREE.HemisphereLight(0x8a7aa8, 0x2a1a12, 0.45));
  const wash = new THREE.DirectionalLight(0xffe0c0, 0.8); wash.position.set(2, 8, 6); wash.target.position.set(0, 0.9, -2); scene.add(wash, wash.target);
  const spot = new THREE.SpotLight(0xfff2dc, 60, 16, 0.32, 0.5, 1.2); spot.position.set(0, 8, 3.5); spot.target.position.set(0, 0.9, -1.4); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); scene.add(spot, spot.target);
  const house = new THREE.PointLight(0xffd8b0, 4, 12, 1.5); house.position.set(0, 4, 7); scene.add(house);
  const maya = makeJay({ variant: "maya" }); scene.add(maya.root);
  const judge = makeJay({ variant: "maya" }); judge.root.scale.setScalar(1.12); scene.add(judge.root);
  const cardi = new THREE.MeshPhysicalMaterial({ color: 0x2f6a5a, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0x7ab8a8) }), gray = std(0x9a9aa2, { roughness: 0.6 });
  judge.root.traverse((o) => { if (!o.isMesh) return; const hx = o.material?.color?.getHex(); if (hx === 0x7a4dff) o.material = cardi; else if (hx === 0x2b1a12) o.material = gray; });
  const glasses = new THREE.Group(); judge.J.head.add(glasses); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 20), std(0x1a1a1a)); r.position.set(0.1 * s, 0.03, 0.27); glasses.add(r); }
  const trophy = makeTrophy(); scene.add(trophy); trophy.visible = false;
  return { scene, camera, maya, judge, trophy, people: seats, mic, spot, house, bloom: { strength: 0.35, radius: 0.5, threshold: 0.85 },
    update(t, { house: hv = 1, spot: sv = 1 } = {}) { house.intensity = 4 * hv; spot.intensity = 60 * sv; seats.forEach((p, i) => { p.g.rotation.z = Math.sin(t * 0.8 + i) * 0.02; }); } };
}
