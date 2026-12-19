// SIEGEVALE: the blocky world of LAST WAVE, made to be cel-shaded (celshade.js). Tower Siege's first world, Greenvale
// (tower-siege.html WORLDS: grass #5fae4a, road #c9a26b), built from boxes: a studded grass baseplate, the winding dirt
// road of Greenvale's boss level (MAPS[4]: '-1,6 5,6 5,2 11,2 11,11 17,11 17,2 21,2 21,7 24,7' on the game's 24 x 14
// grid) from a dark cave on the left to the castle on the right, stone build pads, blocky trees, bushes, flowers and
// rocks on the free tiles, stepped hills and more trees beyond. The towers are this film's own blocky takes on the game's
// (TOWERS: Archer Tower #7cc3ff, Barracks #ff6b6b, Mage Tower #c07cff and its elite Arcane Sanctum); the castle flies the
// game's default banner colours (BANNERS 'royal': #3d7cff and #ffd23f). Shared effect pieces the film fills per frame:
// arrows, magic bolts, the arcane beam, puffs, cube debris, coins, a stomp ring, a frost-nova burst and an ice block.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
const std = (color, rough = 0.65, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...x });
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y + h / 2, z);   // sits on y
let ramp = null;
const softRamp = () => { if (ramp) return ramp; const N = 64, d = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const x = i / (N - 1), k = Math.min(1, Math.max(0, (x - 0.4) / 0.26)), s = k * k * (3 - 2 * k), v = Math.round(255 * (0.46 + 0.5 * s + 0.04 * Math.max(0, (x - 0.75) / 0.25))); d.set([v, v, v, 255], i * 4); }
  ramp = new THREE.DataTexture(d, N, 1, THREE.RGBAFormat); ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp; };
const toonTex = (t, o = {}) => new THREE.MeshToonMaterial({ map: t, gradientMap: softRamp(), ...o });
export const popK = (a) => { if (a == null || a < 0) return 0; const k = a / 0.6; if (k >= 1) return 1; return 1 - Math.cos(k * 9) * Math.exp(-k * 5) * (1 - k); };

function skyTex() {
  const Wd = 2048, Hd = 1024, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#2f8fff"); gr.addColorStop(0.6, "#6cc0ff"); gr.addColorStop(1, "#c8ecff"); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = "#c8ecff"; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 30; k++) { const cx = r() * Wd, cy = Hd * (0.16 + r() * 0.26), w = 90 + r() * 170, h = 22 + r() * 18;
    for (const ox of [0, -Wd, Wd]) { const x = cx + ox; g.fillStyle = "#b8d8f4"; g.fillRect(x - w / 2, cy + h * 0.6, w, h * 0.7); g.fillStyle = "#ffffff"; g.fillRect(x - w / 2, cy, w, h * 1.1); g.fillRect(x - w * 0.3, cy - h * 0.8, w * 0.5, h); g.fillRect(x - w * 0.05, cy - h * 1.4, w * 0.3, h * 0.8); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
function plateTex(base, line, stud, cells = 4, studs = true) {
  const c = canvas(512, 512), g = c.getContext("2d"), n = 512 / cells; g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  if (studs) for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) { const x = i * n + n / 2, y = j * n + n / 2; g.fillStyle = line; g.beginPath(); g.arc(x + 3, y + 4, n * 0.26, 0, TAU); g.fill(); g.fillStyle = stud; g.beginPath(); g.arc(x, y, n * 0.26, 0, TAU); g.fill(); }
  g.strokeStyle = line; g.lineWidth = 3; for (let i = 0; i <= cells; i++) { g.beginPath(); g.moveTo(i * n, 0); g.lineTo(i * n, 512); g.stroke(); g.beginPath(); g.moveTo(0, i * n); g.lineTo(512, i * n); g.stroke(); }
  const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// the game's grid: 24 x 14 tiles; a tile is T metres here. Tile (c, r) centre -> world (x, z); the ground top is y 0
export const T = 2.4;
export const tw = (c, r, y = 0) => V((c + 0.5 - 12) * T, y, (r + 0.5 - 7) * T);
export const ROADPTS = [[-3, 6], [5, 6], [5, 2], [11, 2], [11, 11], [17, 11], [17, 2], [21, 2], [21, 7], [24, 7]];

export function createSiegeVale() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff2dc, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6aa84a, 0.8), amb = new THREE.AmbientLight(0xfff4ec, 0.55); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(0xc8ecff, 140, 560); scene.background = skyTex();
  const sunDir = V(-0.38, 0.8, 0.46).normalize();
  const world = new THREE.Group(); scene.add(world);
  const keep = [];

  // ---- the road as a path: world points, cumulative lengths, position + heading at distance d
  const P = ROADPTS.map(([c, r]) => tw(c, r)), cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const LEN = cum[cum.length - 1];
  const pathAt = (d) => { d = clamp(d, 0, LEN); let i = 1; while (i < P.length - 1 && cum[i] < d) i++; const a = P[i - 1], b = P[i], l = cum[i] - cum[i - 1], f = (d - cum[i - 1]) / l;
    const dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; return { p: V(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f), dx, dz, yaw: Math.atan2(dx, dz) }; };
  // the distance along the road of the point nearest (x, z) on segment i (for placing things at a corner)
  const distAt = (c, r) => { const q = tw(c, r); let best = 0, bd = 1e9; for (let d = 0; d <= LEN; d += 0.1) { const p = pathAt(d).p, dd = p.distanceToSquared(q); if (dd < bd) { bd = dd; best = d; } } return best; };
  const onRoad = (x, z, pad = 0) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; const minx = Math.min(a.x, b.x) - T * 0.7 - pad, maxx = Math.max(a.x, b.x) + T * 0.7 + pad, minz = Math.min(a.z, b.z) - T * 0.7 - pad, maxz = Math.max(a.z, b.z) + T * 0.7 + pad; if (x > minx && x < maxx && z > minz && z < maxz) return true; } return false; };

  // ---- the ground: a studded grass baseplate everywhere (Greenvale's two greens)
  { const t = plateTex("#5fae4a", "#4f9a3e", "#6cbc56", 2); t.repeat.set(400 / T, 400 / T); const m = toonTex(t); keep.push(m);
    const gr = mesh(new THREE.PlaneGeometry(400, 400), m, 0, 0, 0, false); gr.rotation.x = -Math.PI / 2; gr.userData.noInk = true; world.add(gr); }
  // ---- the road: tan dirt slabs (one tile and a bit wide), darker cobble blocks along both edges, a few pebbles
  const roadM = std("#c9a26b", 0.95), road2 = std("#a8834f", 0.9), peb = std("#e2c48e", 0.9), RW = T * 1.32;
  { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], len = a.distanceTo(b), mid = a.clone().lerp(b, 0.5), hor = Math.abs(b.x - a.x) > 0.01;
      world.add(bx(hor ? len + RW : RW, 0.1, hor ? RW : len + RW, roadM, mid.x, 0, mid.z));
      const n = Math.floor(len / 1.2); for (let k = 0; k <= n; k++) for (const sd of [-1, 1]) { const f = k / Math.max(1, n), p = a.clone().lerp(b, f); const ox = hor ? 0 : sd * (RW / 2 + 0.05), oz = hor ? sd * (RW / 2 + 0.05) : 0;
        if (onRoad(p.x + ox * 1.6, p.z + oz * 1.6)) continue; const s = 0.42 + ((k * 7 + i * 3 + (sd + 1)) % 3) * 0.08; world.add(bx(hor ? 0.9 : s, 0.2, hor ? s : 0.9, (k + i) % 2 ? road2 : peb, p.x + ox, 0, p.z + oz)); } }
    const r = rng(9); for (let k = 0; k < 140; k++) { const d = r() * LEN, q = pathAt(d), off = (r() - 0.5) * RW * 0.8; world.add(bx(0.2 + r() * 0.2, 0.08, 0.2 + r() * 0.2, r() > 0.5 ? peb : road2, q.p.x + q.dz * off, 0.1, q.p.z - q.dx * off)); } }

  // ---- the cave where the monsters come from (left end of the road): a mound of grey stone blocks round a dark mouth
  const CAVE = tw(-3.4, 6);
  { const g = new THREE.Group(), s1 = std("#8a8f9a"), s2 = std("#727884"), s3 = std("#a2a7b2"), dark = new THREE.MeshBasicMaterial({ color: "#14121a" }); g.position.copy(CAVE);
    const r = rng(4); for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.6, R = 2.4 + r() * 2.6, h = 1.6 + r() * 4.2; g.add(bx(1.8 + r() * 1.6, h, 1.8 + r() * 1.6, [s1, s2, s3][i % 3], -Math.cos(a) * R * 0.6 - 1.2, 0, Math.sin(a) * R)); }
    g.add(bx(4.2, 6.2, 6.4, s2, -2.6, 0, 0)); g.add(bx(3.2, 1.2, 5.2, s3, -2.2, 6.2, 0));
    const mouth = bx(0.2, 3.4, RW * 0.9, dark, -0.45, 0, 0); mouth.userData.noInk = true; g.add(mouth); world.add(g); }

  // ---- the castle at the end of the road (its gate faces the road, west): stone walls, crenellations, two front towers
  // with blue stepped roofs, a wooden gate in a dark arch, blue-and-gold banners, a wall walk the players stand on
  const CASTLE = tw(25.4, 7), GATE = tw(22.9, 7), flags = [];
  { const g = new THREE.Group(), st = std("#c9ced8"), st2 = std("#b0b6c2"), st3 = std("#9aa1ae"), roof = std("#3d7cff", 0.55), gold = std("#ffd23f", 0.45), wood = std("#8a5a32"), dark = new THREE.MeshBasicMaterial({ color: "#1a1620" });
    g.position.copy(CASTLE); world.add(g);
    // the keep behind
    g.add(bx(7, 9, 9, st2, 2.4, 0, 0)); for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) g.add(bx(0.9, 0.9, 0.9, st3, 0.0 + i * 1.2, 9, sz * 4.1)); for (let i = 0; i < 7; i++) g.add(bx(0.9, 0.9, 0.9, st3, -0.9, 9, -3.6 + i * 1.2));
    g.add(bx(3.6, 2.6, 3.6, st, 3.0, 9, 0)); g.add(bx(4.2, 0.8, 4.2, roof, 3.0, 11.6, 0)); g.add(bx(3.0, 0.8, 3.0, roof, 3.0, 12.4, 0)); g.add(bx(1.8, 0.8, 1.8, roof, 3.0, 13.2, 0)); g.add(bx(0.7, 0.8, 0.7, gold, 3.0, 14.0, 0));
    for (let i = 0; i < 3; i++) g.add(bx(0.12, 1.0, 0.7, std("#2a3b6a"), -1.07, 4.6 + (i % 2) * 2.2, -2.4 + i * 2.4));
    // the front wall: two halves either side of the gate, the wall walk on top, merlons on the front edge
    for (const sz of [-1, 1]) g.add(bx(2.2, 5.6, 4.4, st, -1.6, 0, sz * 3.6));
    g.add(bx(2.2, 1.4, 2.8, st, -1.6, 4.2, 0)); g.add(bx(2.6, 0.3, 12.2, st3, -1.6, 5.6, 0));
    for (let i = 0; i < 9; i++) g.add(bx(0.6, 0.8, 0.8, st3, -2.6, 5.9, -5.2 + i * 1.3));
    const arch = bx(0.3, 4.2, 2.8, dark, -2.62, 0, 0); arch.userData.noInk = true; g.add(arch);
    const door = bx(0.2, 3.6, 2.4, wood, -2.75, 0, 0); g.add(door); for (let i = 0; i < 3; i++) g.add(bx(0.24, 0.16, 2.5, std("#5a3a22"), -2.78, 0.8 + i * 1.2, 0));
    // two front towers
    for (const sz of [-1, 1]) { const z = sz * 6.4; g.add(bx(3.2, 8.4, 3.2, st2, -1.4, 0, z)); for (const [dx, dz] of [[-1.2, -1.2], [-1.2, 0], [-1.2, 1.2], [0, -1.2], [0, 1.2], [1.2, -1.2], [1.2, 0], [1.2, 1.2]]) g.add(bx(0.7, 0.8, 0.7, st3, -1.4 + dx, 8.4, z + dz));
      g.add(bx(3.0, 0.9, 3.0, roof, -1.4, 9.2, z)); g.add(bx(2.1, 0.9, 2.1, roof, -1.4, 10.1, z)); g.add(bx(1.2, 0.9, 1.2, roof, -1.4, 11.0, z)); g.add(bx(0.18, 1.6, 0.18, wood, -1.4, 11.9, z));
      const fl = new THREE.Group(); fl.position.set(-1.4, 13.2, z); fl.add(bx(1.4, 0.8, 0.08, roof, 0.7, -0.4, 0)); fl.add(bx(1.42, 0.2, 0.1, gold, 0.7, -0.1, 0)); g.add(fl); flags.push(fl);
      for (let i = 0; i < 2; i++) g.add(bx(0.12, 1.0, 0.7, std("#2a3b6a"), -3.02, 4.4 + i * 1.8, z)); }
    // banners down the front wall (blue with a gold stripe and a gold block crest)
    for (const sz of [-1, 1]) { const b = new THREE.Group(); b.position.set(-2.78, 5.2, sz * 3.3); b.add(bx(0.08, 2.6, 1.3, roof, 0, -2.6, 0)); b.add(bx(0.1, 0.24, 1.32, gold, 0, -0.6, 0)); b.add(bx(0.12, 0.5, 0.5, gold, 0, -1.7, 0)); g.add(b); }
    // sides of the castle running off
    for (const sz of [-1, 1]) g.add(bx(9, 4.8, 1.6, st2, 4.0, 0, sz * 7.4)); }
  const WALLY = 5.9;   // the top of the wall walk (players stand here), world y
  const wallSpot = (k) => CASTLE.clone().add(V(-1.4, WALLY, lerp(-4.4, 4.4, k)));

  // ---- build pads and the towers (each a group; the film shows the ones built so far)
  const T0 = {}, TW = [];
  const pad = (c, r) => { const g = new THREE.Group(), p = tw(c, r); g.position.copy(p); g.add(bx(T * 0.86, 0.16, T * 0.86, std("#b8bcc6"))); g.add(bx(T * 0.7, 0.18, T * 0.7, std("#d0d4dc"), 0, 0.0, 0)); world.add(g); return g; };
  const flagOn = (g, x, y, z, col) => { const f = new THREE.Group(); f.position.set(x, y, z); f.add(bx(0.1, 1.2, 0.1, std("#6f4526"), 0, -1.2, 0)); f.add(bx(0.06, 0.5, 0.8, std(col), 0, -0.5, 0.4)); f.add(bx(0.07, 0.12, 0.82, std("#ffd23f"), 0, -0.25, 0.4)); g.add(f); flags.push(f); return f; };
  // Archer Tower: stone base, a wooden top with a railing, a blue stepped roof on four posts; the archer stands at "top"
  const archer = () => { const g = new THREE.Group(), s = std("#c4c9d2"), s2 = std("#a9afba"), w = std("#a8743f"), w2 = std("#7f5530"), b = std("#7cc3ff", 0.55), b2 = std("#4f9ee8", 0.55);
    g.add(bx(1.9, 1.0, 1.9, s2)); g.add(bx(1.6, 2.2, 1.6, s, 0, 1.0, 0)); g.add(bx(0.5, 0.7, 0.08, std("#2a2630"), 0, 2.0, 0.81));
    g.add(bx(2.3, 0.25, 2.3, w, 0, 3.2, 0)); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.16, 1.7, 0.16, w2, dx * 1.0, 3.45, dz * 1.0));
    for (const sd of [-1, 1]) { g.add(bx(2.2, 0.14, 0.1, w2, 0, 3.95, sd * 1.05)); g.add(bx(0.1, 0.14, 2.2, w2, sd * 1.05, 3.95, 0)); }
    g.add(bx(2.6, 0.35, 2.6, b, 0, 5.15, 0)); g.add(bx(1.8, 0.35, 1.8, b2, 0, 5.5, 0)); g.add(bx(1.0, 0.35, 1.0, b, 0, 5.85, 0)); flagOn(g, 0, 7.3, 0, "#3d7cff");
    g.userData.top = V(0, 3.45, 0.2); return g; };
  // Barracks: a red-roofed stone hut with a wooden door, a shield on the front, a flag
  const barracks = () => { const g = new THREE.Group(), s = std("#d8d0c0"), r1 = std("#ff6b6b", 0.6), r2 = std("#e04e52", 0.6);
    g.add(bx(2.2, 1.8, 1.9, s)); g.add(bx(2.6, 0.4, 2.3, r1, 0, 1.8, 0)); g.add(bx(2.1, 0.4, 1.8, r2, 0, 2.2, 0)); g.add(bx(1.4, 0.4, 1.2, r1, 0, 2.6, 0));
    g.add(bx(0.7, 1.1, 0.08, std("#7a4a2a"), 0, 0, 0.96)); const sh = bx(0.5, 0.6, 0.08, std("#3d7cff"), 0.75, 0.9, 0.97); g.add(sh); g.add(bx(0.18, 0.18, 0.1, std("#ffd23f"), 0.75, 1.1, 0.99));
    g.add(bx(0.8, 0.3, 0.6, std("#8a5a32"), -1.4, 0, 0.6)); g.add(bx(0.3, 0.3, 0.3, std("#c8b08a"), -1.4, 0.3, 0.6)); flagOn(g, 0.5, 4.3, -0.3, "#ff6b6b"); return g; };
  // Mage Tower: a purple tower on a stone base with gold trim and a glowing orb floating on top
  // (elite: the Arcane Sanctum, taller, a gold crown of blocks, a big crystal with two rings round it)
  const orbM = new THREE.MeshStandardMaterial({ color: "#e6c8ff", emissive: "#c07cff", emissiveIntensity: 1.1, roughness: 0.3 });
  const mage = (elite) => { const g = new THREE.Group(), s = std("#bfc4ce"), p1 = std("#c07cff", 0.55), p2 = std("#9a54e0", 0.55), gold = std("#ffd23f", 0.4), hh = elite ? 1.35 : 1;
    g.add(bx(2.0, 0.9, 2.0, s)); g.add(bx(1.5, 2.6 * hh, 1.5, p1, 0, 0.9, 0)); g.add(bx(1.56, 0.16, 1.56, gold, 0, 1.6, 0)); g.add(bx(0.5, 0.8, 0.08, std("#ffe9a0", 0.5, { emissive: "#ffd36a", emissiveIntensity: 0.3 }), 0, 2.0 * hh, 0.77));
    const top = 0.9 + 2.6 * hh; g.add(bx(2.0, 0.3, 2.0, p2, 0, top, 0)); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.4, 0.5, 0.4, elite ? gold : p2, dx * 0.8, top + 0.3, dz * 0.8));
    if (elite) { g.add(bx(2.4, 0.2, 2.4, gold, 0, top + 0.05, 0)); for (const sd of [-1, 1]) { g.add(bx(0.3, 1.2, 0.3, p1, sd * 1.25, 0.9, 1.25)); g.add(bx(0.3, 1.2, 0.3, p1, sd * 1.25, 0.9, -1.25)); } }
    const orb = new THREE.Group(); orb.position.set(0, top + (elite ? 1.9 : 1.3), 0); g.add(orb);
    const core = new THREE.Mesh(elite ? new THREE.OctahedronGeometry(0.75) : new THREE.IcosahedronGeometry(0.5, 0), orbM); core.userData.noInk = !elite; orb.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("200,140,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(elite ? 3.4 : 2.2); glow.material.opacity = 0.7; orb.add(glow);
    if (elite) for (let i = 0; i < 2; i++) { const ring = new THREE.Group(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ring.add(bx(0.22, 0.22, 0.22, gold, Math.cos(a) * 1.25, -0.11, Math.sin(a) * 1.25)); } ring.rotation.x = i ? 0.5 : -0.4; orb.add(ring); orb.userData["ring" + i] = ring; }
    g.userData.orb = orb; g.userData.tip = () => orb.getWorldPosition(V(0, 0, 0)); return g; };
  // every tower spot the film uses (tile c, r on free grass beside the road), its kind, and the pad under it
  const SPOTS = { a1: [3, 4, "archer"], b1: [8, 4, "barracks"], a2: [9, 9, "archer"], m1: [13, 8, "mage"], a3: [15, 4, "archer"], b2: [15, 9, "barracks"], a4: [19, 9, "archer"], m2: [19, 5, "mage"], m2e: [19, 5, "elite"], a5: [23, 4, "archer"] };
  for (const [id, [c, r, kind]] of Object.entries(SPOTS)) { if (id !== "m2e") T0[id + "pad"] = pad(c, r); const g = kind === "archer" ? archer() : kind === "barracks" ? barracks() : mage(kind === "elite"); g.position.copy(tw(c, r, 0.34)); g.rotation.y = 0; g.visible = false; g.userData.home = g.position.clone(); world.add(g); T0[id] = g; TW.push(g); }
  // the rally point of each barracks on the road (where its soldiers stand)
  const RALLY = { b1: tw(7.5, 2), b2: tw(14.5, 11) };
  // build: ages { id: seconds since built } -> the tower pops in
  const build = (ages = {}) => { for (const g of TW) g.visible = false; for (const [id, a] of Object.entries(ages)) { const g = T0[id]; if (!g || a == null || a < 0) continue; const s = popK(a); if (s <= 0.001) continue; g.visible = true; g.scale.set(s, s, s); } };

  // ---- scenery on the free tiles: blocky trees, bushes, flower clumps, rocks (none on the road, the pads or the castle)
  const r = rng(31), leafA = std("#3fae3a"), leafB = std("#56c24a"), leafC = std("#2f9a36"), trunk = std("#8a5a32");
  const used = new Set(Object.values(SPOTS).map(([c, rr]) => c + "," + rr));
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = r() * 0.6; g.add(bx(0.6, 1.5, 0.6, trunk)); g.add(bx(2.3, 1.3, 2.3, r() > 0.5 ? leafA : leafB, 0, 1.4, 0)); g.add(bx(1.5, 1.0, 1.5, r() > 0.5 ? leafB : leafC, 0, 2.7, 0)); world.add(g); return g; };
  const petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff", "#ff9a3c", "#8fd8ff"].map((c) => std(c, 0.5));
  const flowers = (x, z) => { for (let i = 0; i < 4; i++) { const ox = (r() - 0.5) * 1.4, oz = (r() - 0.5) * 1.4, h = 0.25 + r() * 0.25; world.add(bx(0.08, h, 0.08, leafC, x + ox, 0, z + oz)); world.add(bx(0.24, 0.2, 0.24, petals[Math.floor(r() * 6)], x + ox, h, z + oz)); } };
  const bush = (x, z) => { const s = 0.7 + r() * 0.5; world.add(bx(1.3 * s, 0.9 * s, 1.1 * s, r() > 0.5 ? leafB : leafA, x, 0, z)); world.add(bx(0.8 * s, 0.5 * s, 0.7 * s, leafA, x + 0.3, 0.8 * s, z - 0.1)); };
  const rock = (x, z) => { const s = 0.5 + r() * 0.7; world.add(bx(1.2 * s, 0.7 * s, 1.0 * s, std(r() > 0.5 ? "#a2a7b2" : "#8a8f9a"), x, 0, z)); };
  // spots the cameras pass through or look across (kept free of bushes and trees): x, z, radius
  const CLEAR = [[-9.6, -14.5, 5], [-21.3, 3.8, 5], [5, 13, 7], [6, 12, 6], [24, 9, 6], [16, 9, 4], [-26, 6, 6], [12, -3, 5], [6, 20, 6], [5.6, 23, 5]];
  const clearAt = (x, z) => CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr);
  for (let c = -6; c < 31; c++) for (let rr = -8; rr < 22; rr++) {
    const p = tw(c, rr); if (onRoad(p.x, p.z, 0.2) || used.has(c + "," + rr)) continue;
    if (p.distanceTo(CASTLE) < 11.5 || p.distanceTo(CAVE) < 6.5) continue;
    // keep a free ring round each tower and an open strip of grass at the castle's front
    let near = false; for (const [cc, rrr] of Object.values(SPOTS)) if (Math.abs(cc - c) <= 1 && Math.abs(rrr - rr) <= 1) near = true; if (near) continue;
    const inMap = c >= 0 && c < 24 && rr >= 0 && rr < 14, k = r(), jx = (r() - 0.5) * T * 0.5, jz = (r() - 0.5) * T * 0.5;
    const edge = c < -2 || c > 25 || rr < -2 || rr > 15;
    if (!inMap) { if (clearAt(p.x, p.z)) continue; if (!edge) { if (k < 0.18) bush(p.x + jx, p.z + jz); else if (k < 0.4) flowers(p.x + jx, p.z + jz); else if (k < 0.47) rock(p.x + jx, p.z + jz); continue; } if (k < 0.45) tree(p.x + jx, p.z + jz, 0.9 + r() * 0.6); else if (k < 0.6) bush(p.x + jx, p.z + jz); else if (k < 0.75) flowers(p.x + jx, p.z + jz); continue; }
    if (k < 0.0) tree(p.x + jx, p.z + jz, 0.75 + r() * 0.35); else if (k < 0.14 && !clearAt(p.x, p.z)) bush(p.x + jx, p.z + jz); else if (k < 0.47) flowers(p.x + jx, p.z + jz); else if (k < 0.55) rock(p.x + jx, p.z + jz);
  }
  for (let i = 0; i < 160; i++) { const a = r() * TAU, R = 75 + r() * 90, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.8; tree(x, z, 1.1 + r() * 1.0); }
  const hillC = ["#4fb846", "#5ec552", "#47aa40"].map((c) => std(c, 0.9));
  for (let i = 0; i < 18; i++) { const a = r() * TAU, R = 190 + r() * 70, x = Math.cos(a) * R, z = Math.sin(a) * R, s = 24 + r() * 34;
    for (let k = 0; k < 4; k++) world.add(bx(s * (1 - k * 0.22), s * 0.16, s * (1 - k * 0.22) * 0.8, hillC[(i + k) % 3], x, k * s * 0.16, z)); }

  // ---- effect pieces
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const pool = (im) => ({ clear() { im.count = 0; }, add(p, rx = 0, ry = 0, rz = 0, s = 1, col = null, sv = null) { if (im.count >= im.instanceMatrix.count) return; _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")); _m.compose(p, _q, sv || _s.set(s, s, s)); im.setMatrixAt(im.count, _m); if (col) im.setColorAt(im.count, _c.set(col)); im.count++; },
    done() { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; } });
  // arrows: a wooden shaft, a grey tip, white fletching (one instanced mesh each, posed together)
  const arrowShaft = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 1.0), std("#a8743f"), 120), arrowTip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.14, 0.2), std("#dfe4ec", 0.4), 120), arrowFl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.03, 0.22), std("#ffffff"), 120);
  for (const im of [arrowShaft, arrowTip, arrowFl]) { im.count = 0; im.frustumCulled = false; im.castShadow = true; scene.add(im); }
  const _f = new THREE.Vector3(), _o = new THREE.Object3D();
  const arrowP = { clear() { arrowShaft.count = arrowTip.count = arrowFl.count = 0; }, add(p, dir) { _o.position.copy(p); _o.lookAt(_f.copy(p).add(dir)); const ry = _o.rotation, add = (im, off) => { if (im.count >= 120) return; const q = _o.quaternion, pp = _f.set(0, 0, off).applyQuaternion(q).add(p); _m.compose(pp, q, _s.set(1, 1, 1)); im.setMatrixAt(im.count++, _m); };
      add(arrowShaft, 0); add(arrowTip, 0.55); add(arrowFl, -0.42); }, done() { for (const im of [arrowShaft, arrowTip, arrowFl]) im.instanceMatrix.needsUpdate = true; } };
  // magic bolts: glowing purple cubes with a soft glow (instanced cube + sprite glow pool)
  const boltM = new THREE.MeshStandardMaterial({ color: "#f0dcff", emissive: "#c07cff", emissiveIntensity: 1.4 }); const bolts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), boltM, 60); bolts.count = 0; bolts.frustumCulled = false; bolts.userData.noInk = true; scene.add(bolts);
  const boltP = pool(bolts);
  const glowM = new THREE.SpriteMaterial({ map: glowTex("200,140,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const glows = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(glowM); s.visible = false; scene.add(s); return s; }); let gk = 0;
  const glowP = { clear() { gk = 0; glows.forEach((s) => (s.visible = false)); }, add(p, sz = 1.6) { if (gk >= glows.length) return; const s = glows[gk++]; s.visible = true; s.position.copy(p); s.scale.setScalar(sz); } };
  // debris cubes, coins
  const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), std(0xffffff, 0.6), 400); debris.count = 0; debris.frustumCulled = false; scene.add(debris); const debrisP = pool(debris); debrisP.add(V(0, -50, 0), 0, 0, 0, 1, "#ffffff"); debrisP.clear();
  const coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 20); coinGeo.rotateX(Math.PI / 2);
  const coins = new THREE.InstancedMesh(coinGeo, std("#ffcf2a", 0.3, { metalness: 0.4, emissive: "#ffb000", emissiveIntensity: 0.12 }), 300); coins.count = 0; coins.frustumCulled = false; scene.add(coins); const coinP = pool(coins);
  // puffs (dust and smoke)
  const puffT = (() => { const c = canvas(64, 64), g = c.getContext("2d"); g.fillStyle = "#ffffff"; g.beginPath(); g.arc(32, 32, 28, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = "rgba(160,150,130,.9)"; g.stroke(); return ctex(c); })();
  const puffGeo = new THREE.BufferGeometry(); puffGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(400 * 3), 3)); puffGeo.setDrawRange(0, 0);
  const puffs = new THREE.Points(puffGeo, new THREE.PointsMaterial({ size: 1.6, map: puffT, alphaTest: 0.5, sizeAttenuation: true, color: "#f4ead8" })); puffs.frustumCulled = false; puffs.userData.noInk = true; scene.add(puffs);
  let pk = 0; const puffP = { clear() { pk = 0; puffGeo.setDrawRange(0, 0); }, add(p) { if (pk >= 400) return; puffGeo.attributes.position.setXYZ(pk++, p.x, p.y, p.z); }, done() { puffGeo.attributes.position.needsUpdate = true; puffGeo.setDrawRange(0, pk); }, size(s) { puffs.material.size = s; } };
  // the arcane beam: a glowing purple box stretched from the crystal to the target, a white core
  const beam = new THREE.Group(); { const outer = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#c07cff", transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })), inner = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }));
    outer.userData.noInk = inner.userData.noInk = true; beam.add(outer, inner); beam.userData = { outer, inner }; beam.visible = false; scene.add(beam); }
  const setBeam = (a, b, w) => { if (!a) { beam.visible = false; return; } beam.visible = true; const d = a.distanceTo(b); beam.position.copy(a).lerp(b, 0.5); beam.lookAt(b); beam.userData.outer.scale.set(w, w, d); beam.userData.inner.scale.set(w * 0.35, w * 0.35, d); };
  // the stomp ring (a flat ring of tan cubes spreading out) and the frost nova (a ring of ice blocks + a pale disc)
  const ringG = new THREE.Group(); const ringM = std("#d8b47a", 0.9); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; const b = mesh(new THREE.BoxGeometry(0.6, 0.4, 0.6), ringM, Math.cos(a), 0.2, Math.sin(a)); b.rotation.y = -a; ringG.add(b); } ringG.visible = false; scene.add(ringG);
  const setRing = (p, rad, k) => { if (k <= 0 || k >= 1) { ringG.visible = false; return; } ringG.visible = true; ringG.position.copy(p); ringG.children.forEach((b, i) => { const a = i / 28 * TAU; b.position.set(Math.cos(a) * rad, 0.2 + Math.sin(k * Math.PI) * 0.4, Math.sin(a) * rad); b.scale.setScalar(1 - k * 0.6); }); };
  const nova = new THREE.Group(); { const iceM = new THREE.MeshStandardMaterial({ color: "#c8f4ff", emissive: "#8fe8ff", emissiveIntensity: 0.35, roughness: 0.2 });
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, h = 0.8 + (k % 3) * 0.5; const b = mesh(new THREE.BoxGeometry(0.7, h, 0.7), iceM, Math.cos(a), h / 2, Math.sin(a)); b.rotation.y = -a + 0.4; b.userData.h = h; nova.add(b); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#dff8ff", transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; disc.userData.noInk = true; nova.add(disc); nova.userData.disc = disc; nova.visible = false; scene.add(nova); }
  const setNova = (p, rad, k) => { if (k <= 0) { nova.visible = false; return; } nova.visible = true; nova.position.copy(p); const e = 1 - Math.pow(1 - clamp(k / 0.35), 3); const sink = 1 - clamp((k - 1.0) / 0.5) * 0.65; nova.children.forEach((b, i) => { if (b === nova.userData.disc) { b.scale.setScalar(rad * e); b.material.opacity = 0.55 * clamp(1.6 - k); return; } const a = i / 22 * TAU; b.position.set(Math.cos(a) * rad * e, b.userData.h / 2 * Math.min(1, e * 1.4) * sink, Math.sin(a) * rad * e); b.scale.set(1, Math.min(1, e * 1.4) * sink, 1); }); };
  // ice round a frozen monster's feet and legs: a cluster of solid pale-blue blocks (inked), growing up out of the ground
  const ice = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: "#d4f6ff", emissive: "#8fe8ff", emissiveIntensity: 0.3, roughness: 0.2 }), m2 = new THREE.MeshStandardMaterial({ color: "#a8e6ff", emissive: "#6fd0ff", emissiveIntensity: 0.25, roughness: 0.2 });
    const rr = rng(77); for (let i = 0; i < 26; i++) { const a = rr() * TAU, d = 0.25 + rr() * 0.55, h = 0.25 + rr() * 0.55, w = 0.22 + rr() * 0.22; const b = mesh(new THREE.BoxGeometry(w, h, w), i % 3 ? m : m2, Math.cos(a) * d, h / 2, Math.sin(a) * d); b.rotation.set((rr() - 0.5) * 0.5, rr() * TAU, (rr() - 0.5) * 0.5); b.userData.h = h; ice.add(b); }
    ice.visible = false; scene.add(ice); }
  const setIce = (p, w, h, d, k = 1) => { if (k <= 0) { ice.visible = false; return; } ice.visible = true; ice.position.copy(p); const e = Math.min(1, k); ice.scale.set(w, h * e, d); };
  // spinning stun stars over a stunned head (gold five-point stars)
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 0.42 : 1; i ? starShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : starShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.2, bevelEnabled: false }); starGeo.translate(0, 0, -0.1); starGeo.scale(0.18, 0.18, 0.18);
  const stars = new THREE.InstancedMesh(starGeo, std("#ffd23f", 0.35, { emissive: "#ffb000", emissiveIntensity: 0.3 }), 60); stars.count = 0; stars.frustumCulled = false; scene.add(stars); const starP = pool(stars);

  function focus(p, rad = 30) { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 150); sc.left = -rad; sc.right = rad; sc.top = rad; sc.bottom = -rad; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  const flutter = (t) => flags.forEach((f, i) => { f.rotation.y = Math.sin(t * 3 + i * 1.7) * 0.25; });
  const clearFx = () => { arrowP.clear(); arrowP.done(); boltP.clear(); boltP.done(); glowP.clear(); debrisP.clear(); debrisP.done(); coinP.clear(); coinP.done(); puffP.clear(); puffP.done(); starP.clear(); starP.done(); setBeam(null); ringG.visible = false; nova.visible = false; ice.visible = false; };
  const set = { scene, camera, exposure: 1, bloom: { strength: 0.35, radius: 0.5, threshold: 0.92 }, post: {}, sunDir };
  return { ...set, set, sun, hemi, amb, focus, world, keep, pathAt, distAt, LEN, P, CAVE, CASTLE, GATE, WALLY, wallSpot, T0, SPOTS, RALLY, build, flutter,
    arrowP, boltP, glowP, debrisP, coinP, puffP, setBeam, setRing, setNova, setIce, starP, clearFx };
}
