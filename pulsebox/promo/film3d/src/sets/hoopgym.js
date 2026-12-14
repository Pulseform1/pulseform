// HOOP GYM: the world inside the laptop in "First Thing". Flop Hoops (pulsebox/src/games/flop-hoops.js) stood up in 3D,
// as it really looks: the game's side-on gym at S metres per game pixel. Navy wall (the game's gradient), four tiers of
// fans in the team colours, the dark rail with its yellow trim and the hanging orange / blue pennants, three soft
// spotlights, the LED ad boards along the sideline scrolling FLOP HOOPS / PULSEBOX / SLAM CITY / BOING / HOOP DREAMS,
// the glossy hardwood (or, on Ice Floor, ice) with the painted keys and the centre circle, and the two hoops: grey poles
// padded in the other team's colour, a glass backboard with a white frame and a colour square, the orange rim and a
// white net that kicks when the ball drops through. The balls: the basketball and the striped beach ball.
// Game (x, y) maps to world (X, Y) = ((x - 640) * S, (610 - y) * S): FLOOR (610) is y = 0, the rims (y 300) are at 3.1 m.
// The court plane is z = 0; the stands are behind it (-z), the camera is usually in front (+z).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvas, ctex, V, clamp, lerp, rng, glowTex, beam } from "./kit.js";

const TAU = Math.PI * 2;
export const S = 0.01, FLOOR = 610, HOOPY = 300, RIM = 34, HOOP = [{ x: 1150, dir: 1 }, { x: 130, dir: -1 }];
export const COL = [["#ff7a1a", "#7a2a0a", "#ffd23f"], ["#29a8ff", "#0a2a5a", "#e8f4ff"]];
export const gw = (x, h = 0, z = 0) => V((x - 640) * S, h * S, z);   // game x, height above the floor in game px
const std = (color, rough = 0.6, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const basic = (o) => new THREE.MeshBasicMaterial(o);
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const FD = "'Luckiest Guy', Impact, sans-serif";

function wallTex() {
  const c = canvas(64, 512), g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#121a36"); gr.addColorStop(0.45, "#1e2c5a"); gr.addColorStop(1, "#30478a"); g.fillStyle = gr; g.fillRect(0, 0, 64, 512); return ctex(c);
}
function floorTex(ice) {
  const c = canvas(2048, 1024), g = c.getContext("2d");
  if (ice) { const gr = g.createLinearGradient(0, 0, 0, 1024); gr.addColorStop(0, "#e4f6ff"); gr.addColorStop(1, "#a8d8f6"); g.fillStyle = gr; g.fillRect(0, 0, 2048, 1024); g.strokeStyle = "rgba(255,255,255,.7)"; g.lineWidth = 3; const r = rng(4); for (let i = 0; i < 40; i++) { g.beginPath(); let x = r() * 2048, y = r() * 1024; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 160; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); } }
  else { for (let i = 0; i < 64; i++) { g.fillStyle = ["#e8aa66", "#e2a05c", "#eeb470", "#dc9a58"][i % 4]; g.fillRect(i * 32, 0, 32, 1024); g.fillStyle = "rgba(120,60,20,.25)"; g.fillRect(i * 32, 0, 2, 1024); for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(90,45,15,.3)"; g.fillRect(i * 32, ((i * 137 + k * 311) % 1024), 32, 2); } } }
  // court paint (x across 2048 = 14 m, the court is 12 m: 146 px per metre; z down the canvas: 1024 = 7 m)
  const X = (m) => 1024 + m * 146.3, Z = (m) => 512 + m * 146.3; g.strokeStyle = ice ? "rgba(255,255,255,.9)" : "rgba(255,255,255,.8)"; g.lineWidth = 8;
  g.strokeRect(X(-6), Z(-2.4), X(6) - X(-6), Z(2.4) - Z(-2.4)); g.beginPath(); g.moveTo(X(0), Z(-2.4)); g.lineTo(X(0), Z(2.4)); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 1.2 * 146, 0, TAU); g.stroke();
  g.fillStyle = ice ? "rgba(120,180,230,.35)" : "rgba(255,210,63,.45)"; g.beginPath(); g.arc(X(0), Z(0), 0.6 * 146, 0, TAU); g.fill();
  for (const sd of [-1, 1]) { g.fillStyle = ice ? "rgba(120,180,230,.3)" : "rgba(160,60,12,.35)"; const x0 = sd > 0 ? X(6 - 1.9) : X(-6), w = X(-6 + 1.9) - X(-6); g.fillRect(x0, Z(-0.9), w, Z(0.9) - Z(-0.9)); g.strokeRect(x0, Z(-0.9), w, Z(0.9) - Z(-0.9));
    g.beginPath(); g.arc(sd > 0 ? X(6 - 1.9) : X(-6 + 1.9), Z(0), 0.9 * 146, sd > 0 ? Math.PI / 2 : -Math.PI / 2, sd > 0 ? Math.PI * 1.5 : Math.PI / 2); g.stroke();
    g.beginPath(); g.arc(sd > 0 ? X(5.1) : X(-5.1), Z(0), 3.8 * 146, sd > 0 ? Math.PI * 0.62 : -Math.PI * 0.38, sd > 0 ? Math.PI * 1.38 : Math.PI * 0.38); g.stroke(); }
  return ctex(c);
}
function adTex() {
  const c = canvas(2600, 76), g = c.getContext("2d"), ads = ["FLOP HOOPS", "PULSEBOX", "SLAM CITY", "BOING", "HOOP DREAMS"];
  for (let i = 0; i < 10; i++) { const x = i * 260; g.fillStyle = i % 2 ? "#14306a" : "#5a1a0a"; g.fillRect(x + 4, 0, 252, 76); g.font = `44px ${FD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = i % 2 ? "#7ac8ff" : "#ffb07a"; g.fillText(ads[i % 5], x + 130, 42); }
  const t = ctex(c); t.wrapS = THREE.RepeatWrapping; return t;
}
function ballTex(kind) {
  const c = canvas(512, 256), g = c.getContext("2d");
  if (kind === "beach") { for (let i = 0; i < 6; i++) { g.fillStyle = ["#ff4a4a", "#ffffff", "#3a8aff", "#ffffff", "#ffd23f", "#ffffff"][i]; g.fillRect(i * 512 / 6, 0, 512 / 6 + 1, 256); } g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 18); g.fillRect(0, 238, 512, 18); }
  else { g.fillStyle = "#f07020"; g.fillRect(0, 0, 512, 256); g.strokeStyle = "#5a2a0a"; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 128); g.lineTo(512, 128); for (const x of [128, 384]) { g.moveTo(x, 0); g.lineTo(x, 256); } g.stroke(); for (const x of [0, 256, 512]) { g.beginPath(); g.ellipse(x, 128, 70, 128, 0, 0, TAU); g.stroke(); } }
  return ctex(c);
}

export function createHoopGym() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 300);
  scene.background = new THREE.Color("#0c1228"); scene.fog = new THREE.Fog(0x141c3a, 16, 46);
  const sunDir = V(0.25, 0.85, 0.75).normalize();
  const sun = new THREE.DirectionalLight(0xfff4e8, 2.0); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 60; sc.left = -10; sc.right = 10; sc.top = 10; sc.bottom = -10; sun.position.copy(sunDir.clone().multiplyScalar(25)); scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xd8e4ff, 0x8a5a3a, 1.0), amb = new THREE.AmbientLight(0xffffff, 0.35); scene.add(hemi, amb);
  const fillL = new THREE.DirectionalLight(0xbcd0ff, 0.6); fillL.position.set(-8, 6, 10); scene.add(fillL);

  // the floor (hardwood or ice), the wall, the stands with the fans, the rail and pennants, the ad boards
  const woodM = std("#ffffff", 0.35, { map: floorTex(false) }), iceM = std("#ffffff", 0.12, { map: floorTex(true), metalness: 0.1 });
  const floor = mesh(new THREE.PlaneGeometry(14, 7), woodM, 0, 0, 0.4, false); floor.rotation.x = -Math.PI / 2; floor.userData.noInk = true; scene.add(floor);
  const apron = mesh(new THREE.PlaneGeometry(40, 30), std("#3a2a40", 0.8), 0, -0.01, 2, false); apron.rotation.x = -Math.PI / 2; apron.userData.noInk = true; scene.add(apron);
  const wall = mesh(new THREE.PlaneGeometry(44, 14), basic({ map: wallTex(), fog: false }), 0, 5, -9.5, false); wall.userData.noInk = true; scene.add(wall);
  // the stands: four tiers rising behind the far sideline
  const CROWD = ["#ff7a1a", "#29a8ff", "#ffd23f", "#e8e8e8", "#ff5fa2", "#7ad86a", "#9a6aff"], SKIN = ["#f0c8a0", "#c88a5a", "#8a5a3a", "#ffe0c0", "#e0a878", "#6a4028"];
  for (let row = 0; row < 4; row++) { const st = mesh(new THREE.BoxGeometry(30, 0.5, 1.1), std(["#1a2240", "#1d2648", "#202a50", "#232e58"][row], 0.8), 0, 0.9 + row * 0.62, -4.4 - row * 1.1); scene.add(st); }
  const NF = 4 * 46, bodyG = new THREE.CapsuleGeometry(0.17, 0.26, 4, 10), headG = new THREE.SphereGeometry(0.16, 12, 10);
  const bodies = new THREE.InstancedMesh(bodyG, std("#ffffff", 0.7), NF), heads = new THREE.InstancedMesh(headG, std("#ffffff", 0.7), NF); bodies.castShadow = heads.castShadow = false; scene.add(bodies, heads);
  const fans = []; { const r = rng(5); let i = 0; for (let row = 0; row < 4; row++) for (let k = 0; k < 46; k++, i++) { const x = -13.5 + k * 0.6 + (row % 2) * 0.3 + (r() - 0.5) * 0.1, y = 1.15 + row * 0.62, z = -4.3 - row * 1.1; fans.push({ x, y, z, ph: r() * TAU, cheer: (k * 7 + row * 13) % 2 });
    bodies.setColorAt(i, new THREE.Color(CROWD[(k * 7 + row * 13) % 17 % 7])); heads.setColorAt(i, new THREE.Color(SKIN[(k * 7 + row * 13) % 17 % 6])); } }
  const fanArmsG = new THREE.CapsuleGeometry(0.04, 0.22, 3, 6), arms = new THREE.InstancedMesh(fanArmsG, std("#f0c8a0", 0.7), NF * 2); arms.castShadow = false; scene.add(arms);
  // the rail with its yellow trim, the pennants
  const rail = mesh(new THREE.BoxGeometry(30, 0.16, 0.2), std("#0a0e20", 0.6), 0, 4.75, -3.2); scene.add(rail); const trim = mesh(new THREE.BoxGeometry(30, 0.035, 0.22), basic({ color: "#ffd23f", toneMapped: false }), 0, 4.66, -3.2, false); trim.userData.noInk = true; scene.add(trim);
  const pennants = []; for (let i = 0; i < 14; i++) { const sh = new THREE.Shape(); sh.moveTo(-0.24, 0); sh.lineTo(0.24, 0); sh.lineTo(0, -0.5); sh.closePath(); const p = mesh(new THREE.ShapeGeometry(sh), std(COL[i % 2][0], 0.7, { side: THREE.DoubleSide }), -9.1 + i * 1.4, 4.64, -3.15); scene.add(p); pennants.push(p); }
  // the ad boards along the far sideline (scrolling)
  const adT = adTex(); adT.repeat.set(2, 1); const ads = mesh(new THREE.BoxGeometry(24, 0.55, 0.12), [std("#0a0c18"), std("#0a0c18"), std("#0a0c18"), std("#0a0c18"), basic({ map: adT, toneMapped: false }), std("#0a0c18")], 0, 0.3, -2.75); scene.add(ads);
  // spotlights from the roof
  const beams = []; for (const [x, k] of [[-4.0, 0.5], [0, 0.65], [4.0, 0.5]]) { const b = beam("#b4d2ff", 9.5, 2.6, k); b.position.set(x, 9.2, -1.2); b.rotation.z = x * -0.04; scene.add(b); beams.push(b); }
  // the hoops
  const nets = [];
  HOOP.forEach((h, team) => { const g = new THREE.Group(); scene.add(g); const hx = (h.x - 640) * S, d = h.dir, Y = (FLOOR - HOOPY) * S;
    const poleX = hx + d * 1.0; g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, Y + 0.7, 14), std("#3a4050", 0.45, { metalness: 0.5 }), poleX, (Y + 0.7) / 2, 0));
    g.add(mesh(new RoundedBoxGeometry(0.4, 1.25, 0.4, 3, 0.06), std(COL[1 - team][0], 0.6), poleX, 0.62, 0));
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.12, 0.14), std("#3a4050", 0.45, { metalness: 0.5 }), hx + d * 0.72, Y + 0.6, 0));
    const bb = new THREE.Group(); bb.position.set(hx + d * 0.48, Y + 0.6, 0); g.add(bb);
    const glass = mesh(new THREE.BoxGeometry(0.06, 1.15, 1.6), std("#dcefff", 0.1, { transparent: true, opacity: 0.55, metalness: 0.1 }), 0, 0, 0, false); glass.userData.noInk = true; bb.add(glass);
    for (const [w, hh, y, z] of [[0.08, 0.07, 0.575, 0], [0.08, 0.07, -0.575, 0]]) bb.add(mesh(new THREE.BoxGeometry(w, hh, 1.66), std("#f4f6fa", 0.4), 0, y, z)); for (const z of [-0.8, 0.8]) bb.add(mesh(new THREE.BoxGeometry(0.08, 1.2, 0.07), std("#f4f6fa", 0.4), 0, 0, z));
    const sqM = std(COL[1 - team][0], 0.5); for (const [hh, y, z, ww] of [[0.05, -0.08, 0, 0.6], [0.05, -0.48, 0, 0.6], [0.45, -0.28, -0.28, 0.05], [0.45, -0.28, 0.28, 0.05]]) bb.add(mesh(new THREE.BoxGeometry(0.07, hh, ww), sqM, -d * 0.01, y, z, false));
    const rim = mesh(new THREE.TorusGeometry(RIM * S, 0.025, 10, 32), std("#ff5a1a", 0.4, { emissive: "#8a2000", emissiveIntensity: 0.3 }), hx, Y, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.04, 0.12), std("#ff5a1a", 0.4), hx + d * (RIM * S + 0.07), Y, 0));
    // the net: 12 strings from the rim to a narrower ring, and two cross rings; it kicks on a score
    const N = 12, pos = new Float32Array(N * 2 * 3 + N * 4 * 3), ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const net = new THREE.LineSegments(ng, new THREE.LineBasicMaterial({ color: 0xffffff, toneMapped: false })); net.position.set(hx, Y, 0); net.userData.noInk = true; g.add(net);
    nets.push({ ng, pos, N, set(k, t) { const sw = Math.sin(t * 30) * 0.06 * k, drop = 0.1 * k; let o = 0; const top = RIM * S, bot = top * 0.55, len = 0.5 + drop;
      for (let i = 0; i < N; i++) { const a = i / N * TAU; pos.set([Math.cos(a) * top, 0, Math.sin(a) * top, Math.cos(a) * bot + sw, -len, Math.sin(a) * bot], o); o += 6; }
      for (const f of [0.35, 0.7]) for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, r0 = lerp(top, bot, f); pos.set([Math.cos(a0) * r0 + sw * f, -len * f, Math.sin(a0) * r0, Math.cos(a1) * r0 + sw * f, -len * f, Math.sin(a1) * r0], o); o += 6; }
      ng.attributes.position.needsUpdate = true; } });
    nets[team].set(0, 0); });
  // the balls
  const ballM = std("#ffffff", 0.55, { map: ballTex("ball") }), beachM = std("#ffffff", 0.5, { map: ballTex("beach") });
  const ball = mesh(new THREE.SphereGeometry(1, 28, 20), ballM, 0, 3, 0); scene.add(ball);
  const ballShadow = mesh(new THREE.CircleGeometry(1, 24), basic({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }), 0, 0.01, 0, false); ballShadow.rotation.x = -Math.PI / 2; ballShadow.userData.noInk = true; scene.add(ballShadow);

  function focus(p, rad = 10) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 25); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  const set = { scene, camera, exposure: 1.0, bloom: { strength: 0.45, radius: 0.5, threshold: 0.85 }, post: {}, sunDir };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = V(1, 1, 1);
  return { ...set, set, sun, focus, floor, ball, nets,
    // t: film seconds; o: { ice, cheer (0..1 the fans jump), ball: { x, h, r (game px), kind: "ball"|"beach", spin }, net: [k0, k1] }
    update(t, o = {}) {
      floor.material = o.ice ? iceM : woodM;
      adT.offset.x = (t * 30 / 2600) % 1;
      let i = 0; fans.forEach((f) => { const ch = (o.cheer || 0) * f.cheer, hop = ch ? Math.abs(Math.sin(t * 13 + f.ph)) * 0.18 * ch : Math.sin(t * 2 + f.ph) * 0.015;
        m4.compose(V(f.x, f.y + hop, f.z), q.identity(), one); bodies.setMatrixAt(i, m4); m4.compose(V(f.x, f.y + 0.38 + hop, f.z), q.identity(), one); heads.setMatrixAt(i, m4);
        for (const sd of [-1, 1]) { const up = ch > 0.3; q.setFromEuler(e.set(0, 0, up ? sd * 0.25 : sd * 2.9)); m4.compose(V(f.x + sd * 0.2, f.y + (up ? 0.5 : 0.05) + hop, f.z + 0.05), q, one); arms.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), m4); } i++; });
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true;
      pennants.forEach((p, k) => (p.rotation.y = Math.sin(t * 2 + k) * 0.15));
      const b = o.ball; ball.visible = !!b && b.visible !== false; ballShadow.visible = ball.visible;
      if (ball.visible) { const r = (b.r || 20) * S; ball.material = b.kind === "beach" ? beachM : ballM; ball.scale.setScalar(r); ball.position.copy(gw(b.x, b.h + (b.r || 20), b.z || 0)); ball.rotation.set(0.3, 0, -(b.spin ?? b.x * 0.02));
        ballShadow.position.set(ball.position.x, 0.012, b.z || 0); const hk = clamp(1 - b.h / 500, 0.3, 1); ballShadow.scale.setScalar(r * 1.1 * hk); ballShadow.material.opacity = 0.3 * hk; }
      nets.forEach((n, k) => n.set((o.net || [0, 0])[k] || 0, t));
    },
  };
}
