// BUMPER BRAWL, as seen inside the game (built for "LAST CAR STANDING"): a round neon arena floating in deep space,
// in the game's own look: a dark floor with a glowing violet grid, a purple neon rim dotted with the four player colours,
// stars, violet nebulae and a sea of glowing cloud far, far below. The floor is four rings of tiles (a centre disc and
// three rings); when the arena shrinks, the outermost ring blinks red and its tiles drop away into the void, tumbling.
// Set pieces: four round bumper cars (a glossy tub, a fat rubber bumper with a neon stripe, a seat, a little wheel,
// headlights and underglow), the three power-ups (MEGA, SHOCK, ZOOM: glowing orbs with their icons), the SHOCK blast
// ring, dash trails and sparks.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng } from "./kit.js";
import { gradientSky } from "./common.js";
import { radialGlow } from "../textures.js";

const TAU = Math.PI * 2;
const std = (color, roughness = 0.6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
export const RINGS = [4.2, 7.0, 9.6, 12.2];   // outer radius of the centre disc and of each ring
export const COLORS = { mo: 0x3ec5ff, dev: 0xff4d6d, bea: 0xffc83a, kai: 0x4ade6a };
const RIM = 0xb65cff;

function gridTex() {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "#6a3ad0"; g.lineWidth = 5; g.strokeRect(0, 0, 512, 512); g.strokeStyle = "rgba(106,58,208,0.35)"; g.lineWidth = 2; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); return t;
}
function floorTex() {
  const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#1a1236"; g.fillRect(0, 0, 512, 512); const r = rng(4);
  for (let i = 0; i < 1800; i++) { const v = r(); g.fillStyle = v < 0.5 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.05)"; g.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.5, 0.5); return t;
}
// an annular sector, extruded down (the top face at y = 0)
function sector(r0, r1, a0, a1, depth) {
  const s = new THREE.Shape(), n = Math.max(4, Math.ceil((a1 - a0) * r1 * 2));
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); const x = Math.cos(a) * r1, y = Math.sin(a) * r1; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  for (let i = n; i >= 0; i--) { const a = lerp(a0, a1, i / n); s.lineTo(Math.cos(a) * r0, Math.sin(a) * r0); }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 4 });
  g.rotateX(Math.PI / 2); g.translate(0, -0.04, 0); g.computeVertexNormals(); return g;   // top at y=0, extruded downward
}
function disc(r, depth) { const g = new THREE.CylinderGeometry(r, r, depth, 64); g.translate(0, -depth / 2, 0); return g; }

// a round bumper car; forward is local +x. userData.seat: where the driver sits (a folk card at sit height)
export function makeCar(color) {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body);
  const col = new THREE.Color(color);
  const paint = std(color, 0.25, { metalness: 0.15, envMapIntensity: 1 });
  // the tub: a lathe profile, wide at the bumper, rounded at the top
  const prof = [[0, 0.12], [0.78, 0.12], [0.9, 0.18], [0.95, 0.32], [0.92, 0.5], [0.84, 0.58], [0.7, 0.6]].map(([x, y]) => new THREE.Vector2(x, y));
  const tub = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), paint); tub.castShadow = true; tub.receiveShadow = true; body.add(tub);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 40), std(0x1a1626, 0.8)); inner.position.y = 0.5; body.add(inner);
  // the rubber bumper and its neon stripe
  const bump = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.17, 16, 64), std(0x1c1a24, 0.55)); bump.rotation.x = Math.PI / 2; bump.position.y = 0.26; bump.castShadow = true; body.add(bump);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.035, 8, 64), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2), toneMapped: false })); stripe.rotation.x = Math.PI / 2; stripe.position.y = 0.3; body.add(stripe);
  // seat back (behind the driver), a dash bump in front with the wheel
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.26, 24, 1, false, Math.PI * 0.6, Math.PI * 0.8), std(0x2a2438, 0.5)); seat.position.set(0.0, 0.7, 0); seat.rotation.y = Math.PI / 2; body.add(seat);
  seat.material.side = THREE.DoubleSide;
  const dash = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 12, 0, TAU, 0, Math.PI / 2), paint); dash.scale.set(0.55, 0.42, 1.0); dash.position.set(0.66, 0.55, 0); body.add(dash);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 24), std(0x15131c, 0.4)); wheel.position.set(0.62, 0.7, 0); wheel.rotation.set(0, Math.PI / 2, 0.9); body.add(wheel);
  const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3), std(0x15131c)); col2.position.set(0.68, 0.62, 0); col2.rotation.z = 0.9; body.add(col2);
  // headlights
  const hl = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), hl); h.position.set(0.88, 0.45, s * 0.32); body.add(h);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow(), color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 })); gl.scale.setScalar(0.5); h.add(gl); }
  // a little flag pole with the player colour
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.1), std(0xdddde8, 0.3, { metalness: 0.6 })); pole.position.set(-0.72, 1.0, 0); body.add(pole);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.6), side: THREE.DoubleSide, toneMapped: false })); flag.position.set(-0.88, 1.45, 0); body.add(flag);
  // underglow
  const under = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({ map: radialGlow(), color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  under.rotation.x = -Math.PI / 2; under.position.y = 0.03; car.add(under);
  car.userData = { body, seat: V(-0.12, 0.12, 0), under, stripe, color: col, flag,
    glow(k) { stripe.material.color.copy(col).multiplyScalar(1.2 + k * 2.5); under.material.opacity = 0.6 + 0.4 * k; } };
  return car;
}

// a power-up: a glowing orb with an icon card inside, a halo, a ring on the floor
function iconTex(kind) {
  const c = canvas(256, 256), g = c.getContext("2d"); g.translate(128, 128); g.lineJoin = "round"; g.lineCap = "round";
  g.fillStyle = "#ffffff"; g.strokeStyle = "#ffffff";
  if (kind === "shock") { g.beginPath(); g.moveTo(20, -100); g.lineTo(-50, 10); g.lineTo(0, 10); g.lineTo(-20, 100); g.lineTo(55, -20); g.lineTo(5, -20); g.closePath(); g.fill(); }
  if (kind === "zoom") { g.lineWidth = 30; for (const dx of [-40, 30]) { g.beginPath(); g.moveTo(dx - 35, -60); g.lineTo(dx + 25, 0); g.lineTo(dx - 35, 60); g.stroke(); } }
  if (kind === "mega") { g.lineWidth = 26; g.beginPath(); g.moveTo(-60, 60); g.lineTo(60, -60); g.stroke(); g.beginPath(); g.moveTo(5, -70); g.lineTo(70, -70); g.lineTo(70, -5); g.stroke(); g.beginPath(); g.moveTo(-70, 5); g.lineTo(-70, 70); g.lineTo(-5, 70); g.stroke(); }
  return ctex(c);
}
export const PU = { mega: 0xff4d6d, shock: 0xffd23a, zoom: 0x3ec5ff };
function makeOrb(kind) {
  const o = new THREE.Group(), color = new THREE.Color(PU[kind]);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 20), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.55 })); o.add(shell);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex(kind), color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false })); core.scale.setScalar(0.62); o.add(core);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9, toneMapped: false })); halo.scale.setScalar(2.6); o.add(halo);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.82, 48), new THREE.MeshBasicMaterial({ color: color.clone().multiplyScalar(1.8), transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = -0.98; o.add(ring);
  o.userData = { kind, shell, halo, ring, update(t, k = 1) { shell.position.y = core.position.y = halo.position.y = Math.sin(t * 2.4) * 0.12; core.material.rotation = Math.sin(t * 1.5) * 0.15; halo.material.opacity = 0.6 + 0.3 * Math.sin(t * 5); ring.scale.setScalar(1 + ((t * 0.8) % 1) * 0.6); ring.material.opacity = 0.9 * (1 - ((t * 0.8) % 1)); o.scale.setScalar(k); } };
  return o;
}

export function createBrawlWorld() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.05, 1500);
  scene.fog = new THREE.FogExp2(0x0a0418, 0.0025);
  const sky = gradientSky([[0, "#020108"], [0.3, "#0a0520"], [0.46, "#1c0b40"], [0.5, "#3a1460"], [0.54, "#160830"], [1, "#05020c"]], { radius: 900, stars: 2200 }); scene.add(sky);
  // nebulae: big soft coloured clouds far away
  const r = rng(11);
  const neb = (color, x, y, z, s, op) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); scene.add(m); return m; };
  neb(0xb03aff, -260, 120, -500, 520, 0.35); neb(0x3a6aff, 300, 60, -450, 420, 0.3); neb(0xff3aa0, 120, 220, 520, 480, 0.22); neb(0x3ac0ff, -420, 40, 300, 380, 0.22); neb(0x8a3aff, 0, -60, -700, 700, 0.25);
  // a planet hanging in the distance
  { const pc = canvas(512, 256), g = pc.getContext("2d"); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#ff8ad8"); gr.addColorStop(0.5, "#8a4ae0"); gr.addColorStop(1, "#3a1a7a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.06})`; g.fillRect(0, r() * 256, 512, 4 + r() * 14); }
    const planet = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.MeshBasicMaterial({ map: ctex(pc), fog: false })); planet.position.set(-220, 90, -560); planet.rotation.z = 0.3; scene.add(planet);
    const pr = new THREE.Mesh(new THREE.RingGeometry(80, 120, 96), new THREE.MeshBasicMaterial({ color: 0xd8a8ff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false })); pr.position.copy(planet.position); pr.rotation.set(1.2, 0.2, 0.3); scene.add(pr); }
  // the sea of cloud far below: soft violet puffs
  const puffTex = (() => { const c = canvas(128, 128), g = c.getContext("2d"); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,0.9)"); gr.addColorStop(0.5, "rgba(255,255,255,0.35)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return ctex(c); })();
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 20 + Math.pow(r(), 0.7) * 380; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: new THREE.Color().setHSL(0.74 + r() * 0.1, 0.6, 0.35 + r() * 0.2), transparent: true, depthWrite: false, opacity: 0.55, fog: true }));
    m.position.set(Math.cos(a) * d, -70 - r() * 12, Math.sin(a) * d); m.scale.set(60 + r() * 70, 26 + r() * 20, 1); clouds.add(m); }
  // drifting rocks
  const rocks = [];
  for (let i = 0; i < 16; i++) { const g = new THREE.IcosahedronGeometry(0.6 + r() * 2.2, 0); const m = new THREE.Mesh(g, std(0x2a2440, 0.9, { flatShading: true })); const a = r() * TAU, d = 30 + r() * 60;
    m.position.set(Math.cos(a) * d, -8 + r() * 26, Math.sin(a) * d); m.userData.spin = V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.3); m.userData.y0 = m.position.y; scene.add(m); rocks.push(m); }

  // ------------------------------------------------------------------ the arena
  const arena = new THREE.Group(); scene.add(arena);
  const top = std(0xffffff, 0.32, { map: floorTex(), metalness: 0.25, emissive: 0xffffff, emissiveMap: gridTex(), emissiveIntensity: 1.1 });
  const side = std(0x221a3c, 0.6, { metalness: 0.3, emissive: 0x2a1050, emissiveIntensity: 0.6 });
  const tiles = [];   // { mesh, ring, a, home }
  const centre = new THREE.Mesh(disc(RINGS[0] - 0.03, 1.4), [side, top, side]); centre.receiveShadow = true; arena.add(centre);
  // the cylinder's groups: 0 side, 1 top, 2 bottom
  const counts = [0, 12, 16, 20];
  for (let k = 1; k < RINGS.length; k++) {
    const n = counts[k], r0 = RINGS[k - 1] + 0.04, r1 = RINGS[k] - 0.04;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + 0.012, a1 = ((i + 1) / n) * TAU - 0.012;
      const geo = sector(r0, r1, a0, a1, 1.2 - k * 0.12);
      const m = new THREE.Mesh(geo, [top.clone(), side]); m.receiveShadow = true; m.castShadow = true;
      const am = (a0 + a1) / 2, c = V(Math.cos(am) * (r0 + r1) / 2, 0, Math.sin(am) * (r0 + r1) / 2);
      geo.translate(-c.x, 0, -c.z); m.position.copy(c); arena.add(m);
      tiles.push({ mesh: m, ring: k, a: am, home: c.clone(), seed: r(), mat: m.material[0] });
    }
  }
  // the neon rim (moves in as rings fall) with the player-colour dots, as in the game
  const rimG = new THREE.Group(); arena.add(rimG);
  const rimM = new THREE.MeshBasicMaterial({ color: new THREE.Color(RIM).multiplyScalar(2.0), toneMapped: false });
  const rimGeos = RINGS.map((R) => new THREE.TorusGeometry(R + 0.04, 0.09, 12, 200)), glowGeos = RINGS.map((R) => new THREE.RingGeometry(R - 0.25, R + 0.6, 200));
  const rim = new THREE.Mesh(rimGeos[3], rimM); rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; rimG.add(rim);
  const rimGlow = new THREE.Mesh(glowGeos[3], new THREE.MeshBasicMaterial({ color: RIM, transparent: true, opacity: 0.3, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); rimGlow.rotation.x = -Math.PI / 2; rimGlow.position.y = 0.05; rimG.add(rimGlow);
  const dots = []; const DC = [COLORS.dev, COLORS.mo, COLORS.bea, COLORS.kai];
  for (let i = 0; i < 24; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(DC[i % 4]).multiplyScalar(2), toneMapped: false })); d.userData.a = (i / 24) * TAU + 0.13; rimG.add(d); dots.push(d); }
  // underside: a dark cone with glowing seams, under the centre disc
  { const prof = [[0.0, -9], [1.2, -8], [2.8, -5], [3.8, -2.6], [4.15, -1.4]].map(([x, y]) => new THREE.Vector2(x, y));
    const cone = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), std(0x1a1430, 0.85, { flatShading: true, side: THREE.DoubleSide })); arena.add(cone);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, 7.5, 0.06), new THREE.MeshBasicMaterial({ color: new THREE.Color(RIM).multiplyScalar(1.4), toneMapped: false }));
      seam.position.set(Math.cos(a) * 2.6, -5.2, Math.sin(a) * 2.6); seam.position.y = -5; const tilt = Math.atan2(4.1 - 1.2, 7); seam.rotation.set(0, -a, 0); seam.rotateZ(tilt); arena.add(seam); }
    const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialGlow(), color: RIM, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); coreGlow.scale.setScalar(9); coreGlow.position.y = -9.5; arena.add(coreGlow); }

  // ------------------------------------------------------------------ cars, power-ups, effects
  const cars = { mo: makeCar(COLORS.mo), dev: makeCar(COLORS.dev), bea: makeCar(COLORS.bea), kai: makeCar(COLORS.kai) };
  Object.values(cars).forEach((c) => scene.add(c));
  const orbs = { mega: makeOrb("mega"), shock: makeOrb("shock"), zoom: makeOrb("zoom") }; Object.values(orbs).forEach((o) => { o.visible = false; scene.add(o); });
  // the SHOCK blast: a flat electric ring + a sphere flash
  const blastTex = (() => { const c = canvas(512, 512), g = c.getContext("2d"); g.translate(256, 256); const gr = g.createRadialGradient(0, 0, 150, 0, 0, 256); gr.addColorStop(0, "rgba(255,230,120,0)"); gr.addColorStop(0.7, "rgba(255,230,120,0.5)"); gr.addColorStop(0.92, "rgba(255,255,230,1)"); gr.addColorStop(1, "rgba(255,230,120,0)"); g.fillStyle = gr; g.fillRect(-256, -256, 512, 512);
    g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 4; for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.beginPath(); let rr = 200; g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); for (let j = 0; j < 4; j++) { rr += 14; const aa = a + (Math.random() - 0.5) * 0.12; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } g.stroke(); } return ctex(c); })();
  const blast = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: blastTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, color: 0xffe08a }));
  blast.rotation.x = -Math.PI / 2; blast.position.y = 0.4; blast.visible = false; scene.add(blast);
  const blastSph = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); blastSph.visible = false; scene.add(blastSph);
  // dash/zoom trails: stretched glowing ribbons behind a car
  const trailTex = (() => { const c = canvas(256, 32), g = c.getContext("2d"); const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(255,255,255,1)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 32); return ctex(c); })();
  const mkTrail = () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.16), new THREE.MeshBasicMaterial({ map: trailTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); m.userData.o = V(0, 0.15 + (i % 3) * 0.32, (i - 2) * 0.38); g.add(m); } g.visible = false; scene.add(g); return g; };
  const trails = { a: mkTrail(), b: mkTrail() };
  // sparks
  const SPN = 70, sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.04, 0.04, 0.3), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }), SPN); sparks.visible = false; sparks.frustumCulled = false; scene.add(sparks);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 0, 1);

  // ------------------------------------------------------------------ light
  const hemi = new THREE.HemisphereLight(0x8a7aff, 0x2a0a3a, 0.9); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xf0e8ff, 2.2); key.position.set(-10, 26, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04;
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 80 }); scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight(0xff5ad0, 1.2); rimL.position.set(14, 6, -18); scene.add(rimL);
  const rimL2 = new THREE.DirectionalLight(0x3ab0ff, 1.0); rimL2.position.set(-16, 4, -14); scene.add(rimL2);

  // ------------------------------------------------------------------ state
  // fall[k]: time since ring k started to go (or -1); warn[k]: 0..1 red blink before it goes
  const state = { fall: [-1, -1, -1, -1], warn: [0, 0, 0, 0], edge: RINGS[3] };
  function setArena(t, { gone = 0, falling = -1, ft = 0, warn = 0 } = {}) {
    // gone: rings (from the outside) already gone; falling: ring index dropping now, ft seconds since it went; warn: blink on the next ring
    let edge = RINGS[3];
    for (const tl of tiles) {
      const outIdx = RINGS.length - tl.ring;   // 1 = outermost
      const isGone = outIdx <= gone, isFalling = tl.ring === falling;
      tl.mesh.visible = true; tl.mesh.position.copy(tl.home); tl.mesh.rotation.set(0, 0, 0);
      tl.mat.emissive.setRGB(1, 1, 1); tl.mat.color.setRGB(1, 1, 1);
      if (isGone && !isFalling) { tl.mesh.visible = false; continue; }
      if (isFalling) { const d = Math.max(0, ft - tl.seed * 0.35), out = V(tl.home.x, 0, tl.home.z).normalize();
        tl.mesh.position.add(out.multiplyScalar(d * 1.2)).add(V(0, -4.9 * d * d - d * 0.5, 0)); tl.mesh.rotation.set(d * (1.5 + tl.seed * 2) * Math.sin(tl.a), tl.seed * d, d * (1.5 + tl.seed * 2) * Math.cos(tl.a));
        const hot = clamp(1 - d * 2); tl.mat.emissive.setRGB(1 + hot * 2, 1 - hot * 0.6, 1 - hot * 0.6); if (d > 6) tl.mesh.visible = false; }
      if (!isGone && !isFalling && warn > 0 && tl.ring === RINGS.length - 1 - gone) { const b = Math.sin(t * 18) > 0 ? warn : 0; tl.mat.emissive.setRGB(1 + b * 3, 1 - b * 0.7, 1 - b * 0.7); tl.mat.color.setRGB(1 + b * 0.6, 1 - b * 0.3, 1 - b * 0.3); }
    }
    edge = RINGS[Math.max(0, RINGS.length - 1 - gone)]; if (falling >= 0) edge = RINGS[falling - 1] ?? RINGS[0];
    state.edge = edge; const gi = RINGS.indexOf(edge); rim.geometry = rimGeos[gi]; rimGlow.geometry = glowGeos[gi];
    dots.forEach((d) => d.position.set(Math.cos(d.userData.a + t * 0.05) * (edge + 0.04), 0.1, Math.sin(d.userData.a + t * 0.05) * (edge + 0.04)));
    rim.material.color.copy(new THREE.Color(RIM).multiplyScalar(2.0 + (warn > 0 && Math.sin(t * 18) > 0 ? 1.5 : 0)));
    return edge;
  }
  // a car at (x, z), heading a (radians, 0 = +x), with a little bounce; tilt for tipping off the edge
  const placeCar = (c, x, y, z, a = 0, tiltX = 0, tiltZ = 0, s = 1) => { c.position.set(x, y, z); c.rotation.set(tiltX, a, tiltZ, "YXZ"); c.scale.setScalar(s); c.updateMatrixWorld(true); };
  const seatPos = (c) => c.localToWorld(c.userData.seat.clone());
  const trail = (key, c, len, k = 1, color = 0xffffff) => { const tr = trails[key]; tr.visible = k > 0.01 && len > 0.05; if (!tr.visible) return; const fwd = V(1, 0, 0).applyQuaternion(c.quaternion), s = c.scale.x;
    tr.children.forEach((m, i) => { const o = m.userData.o.clone().multiplyScalar(s).applyQuaternion(c.quaternion); const L = len * (0.7 + (i % 2) * 0.3); m.position.copy(c.position).add(o).addScaledVector(fwd, -L / 2 - 0.8 * s); m.scale.set(L, s * 1.2, 1);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(V(0, 0, 0), V(0, 1, 0), V(0, 0, 1))); m.rotation.set(-Math.PI / 2, 0, 0); m.rotateZ(Math.atan2(-fwd.z, fwd.x)); m.material.color.set(color); m.material.opacity = k * (0.5 + (i % 3) * 0.2); }); };
  const sparkAt = (p, t, k = 1, spread = 1) => { sparks.visible = k > 0.01; if (!sparks.visible) return; for (let i = 0; i < SPN; i++) { const ph = (t * 2.5 + i * 0.137) % 1, a = (i * 2.399) % TAU, el = 0.3 + ((i * 0.618) % 1) * 1.1;
      const dir = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)); const pp = p.clone().addScaledVector(dir, ph * 2.6 * spread).add(V(0, -ph * ph * 1.5, 0)); Q.setFromUnitVectors(UP, dir); const s = (1 - ph) * k; M4.compose(pp, Q, V(s, s, s)); sparks.setMatrixAt(i, M4); } sparks.instanceMatrix.needsUpdate = true; };
  const shock = (p, k) => { blast.visible = blastSph.visible = k > 0 && k < 1; if (!blast.visible) return; const R = 1 + k * 16; blast.position.set(p.x, 0.45, p.z); blast.scale.set(R, R, 1); blast.material.opacity = 1 - k; blastSph.position.copy(p).setY(0.5); blastSph.scale.setScalar(0.8 + k * 6); blastSph.material.opacity = 0.5 * (1 - k) * (1 - k); };
  const reset = () => { blast.visible = blastSph.visible = false; sparks.visible = false; Object.values(trails).forEach((t) => (t.visible = false)); Object.values(orbs).forEach((o) => (o.visible = false)); Object.values(cars).forEach((c) => { c.visible = true; c.scale.setScalar(1); c.userData.glow(0); }); setArena(0); };

  const update = (t) => { rocks.forEach((m) => { m.rotation.x += m.userData.spin.x * 0.03; m.rotation.y += m.userData.spin.y * 0.03; m.position.y = m.userData.y0 + Math.sin(t * 0.3 + m.userData.y0) * 0.6; });
    clouds.position.x = Math.sin(t * 0.02) * 4; Object.values(orbs).forEach((o) => o.visible && o.userData.update(t, o.userData.k ?? 1)); };
  const setFocus = (p) => { key.target.position.copy(p); key.position.copy(p).add(V(-10, 26, 8)); key.target.updateMatrixWorld(); };

  return { scene, camera, sky, arena, tiles, cars, orbs, setArena, placeCar, seatPos, trail, sparkAt, shock, reset, update, setFocus, state, hemi, key,
    sunDir: V(-10, 26, 8).normalize(), bloom: { strength: 0.7, radius: 0.55, threshold: 0.9 }, exposure: 1.0, post: {} };
}
