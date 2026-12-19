// SIEGEVALE: the low-poly world of LAST WAVE, in an early-2000s console look: flat-shaded faceted props and terrain, small
// pixel textures read with NearestFilter (grass, dirt road, stone bricks, planks), a strong warm key light and a gentle
// blue haze in the distance. Tower Siege's first world, Greenvale (tower-siege.html WORLDS: grass #5fae4a, road #c9a26b):
// the winding dirt road of Greenvale's boss level (MAPS[4]: '-1,6 5,6 5,2 11,2 11,11 17,11 17,2 21,2 21,7 24,7' on the
// game's 24 x 14 grid) painted into the ground texture, from a rocky cave on the left to the castle on the right, stone
// build pads, faceted trees, bushes, flowers and rocks on the free tiles, and faceted hills rising beyond. The towers are
// this film's own low-poly takes on the game's (TOWERS: Archer Tower #7cc3ff, Barracks #ff6b6b, Mage Tower #c07cff and its
// elite Arcane Sanctum); the castle flies the game's default banner colours (BANNERS 'royal': #3d7cff and #ffd23f).
// Shared effect pieces the film fills per frame: arrows, magic bolts, the arcane beam, puffs, faceted debris, coins, a
// stomp ring, a frost-nova burst of ice spikes and ice shards.
import * as THREE from "three";
import { canvas, ctex, V, clamp, lerp, rng, glowTex } from "./kit.js";

const TAU = Math.PI * 2;
// every lit surface: a flat-shaded Lambert (the facets read), optional emissive and texture
const lam = (color, x = {}) => { const o = { color, flatShading: true }; if (x.emissive) { o.emissive = x.emissive; o.emissiveIntensity = x.emissiveIntensity ?? 0.4; } if (x.map) o.map = x.map; if (x.side) o.side = x.side; return new THREE.MeshLambertMaterial(o); };
const std = (color, rough, x = {}) => lam(color, x);
const mesh = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; return m; };
// a small pixel texture (NearestFilter up close, mipmaps far away so it doesn't shimmer)
const pxTex = (w, h, draw) => { const c = canvas(w, h), g = c.getContext("2d"); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
// boxes and cylinders whose UVs are scaled by their size, so a repeating texture keeps one texel size (tile: metres per repeat)
const uvScale = (geo, fn) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const [u, v] = fn(i, uv.getX(i), uv.getY(i)); uv.setXY(i, u, v); } return geo; };
const boxGeo = (w, h, d, tile) => { const g = new THREE.BoxGeometry(w, h, d); if (!tile) return g; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; return uvScale(g, (i, u, v) => { const [a, b] = dims[Math.floor(i / 4)]; return [u * a / tile, v * b / tile]; }); };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0) => mesh(boxGeo(w, h, d, mat.userData.tile), mat, x, y + h / 2, z);   // sits on y
const cyl = (rt, rb, h, seg, mat, x = 0, y = 0, z = 0) => { const g = new THREE.CylinderGeometry(rt, rb, h, seg); const tl = mat.userData.tile; if (tl) uvScale(g, (i, u, v) => [u * TAU * Math.max(rt, rb) / tl, v * h / tl]); return mesh(g, mat, x, y + h / 2, z); };
const cone = (r, h, seg, mat, x = 0, y = 0, z = 0, rot = 0) => { const m = mesh(new THREE.ConeGeometry(r, h, seg), mat, x, y + h / 2, z); m.rotation.y = rot; return m; };
const pyramid = (side, h, mat, x, y, z) => cone(side / Math.SQRT2, h, 4, mat, x, y, z, Math.PI / 4);
const texM = (t, tile, color = "#ffffff") => { const m = lam(color, { map: t }); m.userData.tile = tile; return m; };
export const popK = (a) => { if (a == null || a < 0) return 0; const k = a / 0.6; if (k >= 1) return 1; return 1 - Math.cos(k * 9) * Math.exp(-k * 5) * (1 - k); };

// the sky: a blue gradient into the haze colour at the horizon, chunky pixel clouds
const HAZE = "#a9d9f6";
function skyTex() {
  const Wd = 512, Hd = 256, c = canvas(Wd, Hd), g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, Hd / 2); gr.addColorStop(0, "#2a7ff0"); gr.addColorStop(0.55, "#5fb2fa"); gr.addColorStop(1, HAZE); g.fillStyle = gr; g.fillRect(0, 0, Wd, Hd / 2);
  g.fillStyle = HAZE; g.fillRect(0, Hd / 2, Wd, Hd / 2);
  let s = 7; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let k = 0; k < 26; k++) { const cx = Math.round(r() * Wd), cy = Math.round(Hd * (0.12 + r() * 0.28)), w = Math.round(22 + r() * 40), h = Math.round(5 + r() * 4);
    for (const ox of [0, -Wd, Wd]) { const x = cx + ox; g.fillStyle = "#c4e2fb"; g.fillRect(x - w / 2, cy + h * 0.7, w, h * 0.6); g.fillStyle = "#ffffff"; g.fillRect(x - w / 2, cy, w, h); g.fillRect(x - w * 0.3, cy - h * 0.7, w * 0.5, h); g.fillRect(x - w * 0.05, cy - h * 1.3, w * 0.28, h * 0.8); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.mapping = THREE.EquirectangularReflectionMapping; return t;
}
// grass speckle (one texel ~ 0.3 m), stone bricks, planks
const speck = (g, x0, y0, w, h, r, cols, n) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x0 + Math.floor(r() * w), y0 + Math.floor(r() * h), 1, 1); } };
const grassTex = () => pxTex(64, 64, (g, w, h) => { g.fillStyle = "#5fae4a"; g.fillRect(0, 0, w, h); speck(g, 0, 0, w, h, rng(5), ["#6cbc56", "#4f9a3e", "#57a644", "#74c45c"], 900); speck(g, 0, 0, w, h, rng(6), ["#ffe066", "#ffffff", "#ff8fb0"], 10); });
const stoneTex = () => pxTex(64, 64, (g, w, h) => { const r = rng(12); g.fillStyle = "#8e93a0"; g.fillRect(0, 0, w, h);
  for (let row = 0; row < 8; row++) for (let col = -1; col < 4; col++) { const x = col * 16 + (row % 2) * 8, y = row * 8, v = Math.floor(r() * 3); g.fillStyle = ["#c9ced8", "#bcc2cd", "#d4d8e0"][v]; g.fillRect(x + 1, y + 1, 15, 7); g.fillStyle = "#e4e7ec"; g.fillRect(x + 1, y + 1, 15, 1); g.fillStyle = "#a9afbb"; g.fillRect(x + 1, y + 7, 15, 1); }
  speck(g, 0, 0, w, h, r, ["#b0b6c2", "#9aa1ae"], 120); });
const plankTex = () => pxTex(64, 64, (g, w, h) => { const r = rng(21); for (let i = 0; i < 8; i++) { g.fillStyle = ["#a8743f", "#9a6836", "#b27c45"][i % 3]; g.fillRect(i * 8, 0, 8, h); g.fillStyle = "#6f4526"; g.fillRect(i * 8, 0, 1, h); } speck(g, 0, 0, w, h, r, ["#8a5a32", "#c08850"], 140); g.fillStyle = "#4a2e18"; for (let i = 0; i < 8; i++) g.fillRect(i * 8 + 3, Math.floor(r() * 60), 2, 2); });

// the game's grid: 24 x 14 tiles; a tile is T metres here. Tile (c, r) centre -> world (x, z); the ground top is y 0
export const T = 2.4;
export const tw = (c, r, y = 0) => V((c + 0.5 - 12) * T, y, (r + 0.5 - 7) * T);
export const ROADPTS = [[-3, 6], [5, 6], [5, 2], [11, 2], [11, 11], [17, 11], [17, 2], [21, 2], [21, 7], [24, 7]];

export function createSiegeVale() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 2000);
  const sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.near = 1; sc.far = 400; scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x5a9a44, 0.95), amb = new THREE.AmbientLight(0xfff4ec, 0.45); scene.add(hemi, amb);
  scene.fog = new THREE.Fog(HAZE, 130, 520); scene.background = skyTex();
  const sunDir = V(-0.38, 0.8, 0.46).normalize();
  const world = new THREE.Group(); scene.add(world);
  const keep = [];
  const stoneM = texM(stoneTex(), 1.6), stoneM2 = texM(stoneM.map, 1.6, "#e2e4ea"), stoneM3 = texM(stoneM.map, 1.6, "#c6c9d2"), plankM = texM(plankTex(), 1.4);

  // ---- the road as a path: world points, cumulative lengths, position + heading at distance d
  const P = ROADPTS.map(([c, r]) => tw(c, r)), cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1]));
  const LEN = cum[cum.length - 1];
  const pathAt = (d) => { d = clamp(d, 0, LEN); let i = 1; while (i < P.length - 1 && cum[i] < d) i++; const a = P[i - 1], b = P[i], l = cum[i] - cum[i - 1], f = (d - cum[i - 1]) / l;
    const dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; return { p: V(a.x + (b.x - a.x) * f, 0, a.z + (b.z - a.z) * f), dx, dz, yaw: Math.atan2(dx, dz) }; };
  const distAt = (c, r) => { const q = tw(c, r); let best = 0, bd = 1e9; for (let d = 0; d <= LEN; d += 0.1) { const p = pathAt(d).p, dd = p.distanceToSquared(q); if (dd < bd) { bd = dd; best = d; } } return best; };
  const onRoad = (x, z, pad = 0) => { for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; const minx = Math.min(a.x, b.x) - T * 0.7 - pad, maxx = Math.max(a.x, b.x) + T * 0.7 + pad, minz = Math.min(a.z, b.z) - T * 0.7 - pad, maxz = Math.max(a.z, b.z) + T * 0.7 + pad; if (x > minx && x < maxx && z > minz && z < maxz) return true; } return false; };
  const RW = T * 1.32;

  // ---- the ground near the map: one painted pixel texture (8 texels a tile): grass with a faint tile checker, the dirt
  // road with darker edges and pebbles. Tiles C0..C1 x R0..R1
  const C0 = -30, C1 = 54, R0 = -26, R1 = 40, PX = 8;
  { const gw = (C1 - C0) * PX, gh = (R1 - R0) * PX, t = pxTex(gw, gh, (g) => { const r = rng(3); g.fillStyle = "#5fae4a"; g.fillRect(0, 0, gw, gh);
      for (let c = 0; c < 24; c++) for (let rr = 0; rr < 14; rr++) if ((c + rr) % 2) { g.fillStyle = "#63b34e"; g.fillRect((c - C0) * PX, (rr - R0) * PX, PX, PX); }
      speck(g, 0, 0, gw, gh, r, ["#6cbc56", "#4f9a3e", "#57a644", "#74c45c"], gw * gh * 0.22); speck(g, 0, 0, gw, gh, r, ["#ffe066", "#ffffff", "#ff8fb0"], gw * gh * 0.004);
      const toPx = (p) => [(p.x / T + 12 - C0) * PX, (p.z / T + 7 - R0) * PX], hw = RW / T * PX / 2;
      for (const [pad, col] of [[1, "#a8834f"], [0, "#c9a26b"]]) for (let i = 1; i < P.length; i++) { const [ax, az] = toPx(P[i - 1]), [bx2, bz] = toPx(P[i]); g.fillStyle = col; g.fillRect(Math.round(Math.min(ax, bx2) - hw - pad), Math.round(Math.min(az, bz) - hw - pad), Math.round(Math.abs(bx2 - ax) + 2 * hw + 2 * pad), Math.round(Math.abs(bz - az) + 2 * hw + 2 * pad)); }
      // pebbles and ruts on the dirt
      for (let i = 0; i < 2600; i++) { const d = r() * LEN, q = pathAt(d), off = (r() - 0.5) * RW * 0.9, [x, z] = toPx(V(q.p.x + q.dz * off, 0, q.p.z - q.dx * off)); g.fillStyle = ["#e2c48e", "#b08a55", "#d6b47c", "#9a7646"][Math.floor(r() * 4)]; g.fillRect(Math.floor(x), Math.floor(z), 1, 1); } });
    const m = lam("#ffffff", { map: t }); keep.push(m); const w = (C1 - C0) * T, h = (R1 - R0) * T;
    const gr = mesh(new THREE.PlaneGeometry(w, h), m, (C0 + C1) / 2 * T - 12 * T, 0, (R0 + R1) / 2 * T - 7 * T, false); gr.rotation.x = -Math.PI / 2; world.add(gr); }
  // ---- beyond it: faceted hills (a coarse grid lifted by smooth noise, flat shaded), the same grass texel size
  const X0 = (C0 - 12) * T, X1 = (C1 - 12) * T, Z0 = (R0 - 7) * T, Z1 = (R1 - 7) * T;
  const hAt = (x, z) => { const dx = Math.max(0, X0 + 6 - x, x - X1 + 6), dz = Math.max(0, Z0 + 6 - z, z - Z1 + 6), d = Math.hypot(dx, dz); if (d <= 0) return -0.02;
    const n = 0.5 + 0.25 * Math.sin(x * 0.031 + z * 0.017) + 0.25 * Math.sin(z * 0.043 - x * 0.012 + 1.7); return Math.pow(clamp(d / 60), 1.4) * (10 + 30 * n) - 0.02; };
  { const geo = new THREE.PlaneGeometry(900, 900, 90, 90); geo.rotateX(-Math.PI / 2); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setY(i, hAt(pa.getX(i), pa.getZ(i))); geo.computeVertexNormals();
    const t = grassTex(); t.repeat.set(900 / 19.2, 900 / 19.2); const m = lam("#ffffff", { map: t }); world.add(mesh(geo, m, 0, -0.03, 0, false)); }
  // a few faceted pebbles along the road edges
  { const r = rng(9), pm = [std("#a2a7b2"), std("#8a8f9a"), std("#b8a07a")]; for (let k = 0; k < 70; k++) { const d = r() * LEN, q = pathAt(d), sd = r() > 0.5 ? 1 : -1, off = sd * (RW / 2 + 0.15); const x = q.p.x + q.dz * off, z = q.p.z - q.dx * off; if (onRoad(x + q.dz * sd * 0.6, z - q.dx * sd * 0.6)) continue;
      const s = 0.14 + r() * 0.16, m = mesh(new THREE.DodecahedronGeometry(s, 0), pm[k % 3], x, s * 0.4, z); m.scale.set(1.3, 0.7, 1); m.rotation.y = r() * 3; world.add(m); } }

  // ---- the cave where the monsters come from (left end of the road): a mound of faceted grey boulders round a dark mouth
  const CAVE = tw(-3.4, 6);
  { const g = new THREE.Group(), s1 = std("#8a8f9a"), s2 = std("#727884"), s3 = std("#a2a7b2"), dark = new THREE.MeshBasicMaterial({ color: "#14121a" }); g.position.copy(CAVE);
    const r = rng(4); for (let i = 0; i < 20; i++) { const a = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.6, R = 2.6 + r() * 2.6, s = 1.2 + r() * 1.4, z = Math.sin(a) * R, x = -Math.cos(a) * R * 0.6 - 1.6 - (Math.abs(z) < 2.6 ? s + 1.2 : 0);
      const b = mesh(new THREE.DodecahedronGeometry(s, 0), [s1, s2, s3][i % 3], x, s * 0.6 + r() * 1.6, z); b.rotation.set(r() * 3, r() * 3, 0); b.scale.y = 1.2; g.add(b); }
    const big = mesh(new THREE.DodecahedronGeometry(3.4, 0), s2, -5.4, 3.0, 0); big.scale.set(0.9, 1.1, 1.1); g.add(big);
    // the mouth: a dark opening framed by two standing boulders and a lintel stone
    for (const sd of [-1, 1]) { const b = mesh(new THREE.DodecahedronGeometry(1.3, 0), s3, -1.0, 1.5, sd * 2.5); b.scale.set(0.8, 1.6, 0.8); b.rotation.y = sd; g.add(b); }
    const lin = mesh(new THREE.DodecahedronGeometry(1.2, 0), s1, -1.1, 4.0, 0); lin.scale.set(0.9, 0.7, 2.6); g.add(lin);
    g.add(bx(1.6, 3.5, 3.3, dark, -1.6, 0, 0)); world.add(g); }

  // ---- the castle at the end of the road (its gate faces the road, west): brick walls, crenellations, two round front
  // towers with blue cone roofs, a plank gate in a dark arch, blue-and-gold banners, a wall walk the players stand on
  const CASTLE = tw(25.4, 7), GATE = tw(22.9, 7), flags = [];
  { const g = new THREE.Group(), st = stoneM2, st2 = stoneM, st3 = stoneM3, roof = std("#3d7cff"), roof2 = std("#2f66e0"), gold = std("#ffd23f", 0, { emissive: "#a07000", emissiveIntensity: 0.2 }), wood = plankM, dark = new THREE.MeshBasicMaterial({ color: "#1a1620" });
    g.position.copy(CASTLE); world.add(g);
    // the keep behind
    g.add(bx(7, 9, 9, st2, 2.4, 0, 0)); for (let i = 0; i < 5; i++) for (const sz of [-1, 1]) g.add(bx(0.9, 0.9, 0.9, st3, 0.0 + i * 1.2, 9, sz * 4.1)); for (let i = 0; i < 7; i++) g.add(bx(0.9, 0.9, 0.9, st3, -0.9, 9, -3.6 + i * 1.2));
    g.add(cyl(1.9, 1.9, 2.6, 8, st, 3.0, 9, 0)); g.add(cone(2.5, 3.4, 8, roof, 3.0, 11.6, 0)); g.add(mesh(new THREE.OctahedronGeometry(0.4), gold, 3.0, 15.2, 0));
    for (let i = 0; i < 3; i++) g.add(bx(0.12, 1.0, 0.7, std("#2a3b6a"), -1.07, 4.6 + (i % 2) * 2.2, -2.4 + i * 2.4));
    // the front wall: two halves either side of the gate, the wall walk on top, merlons on the front edge
    for (const sz of [-1, 1]) g.add(bx(2.2, 5.6, 4.4, st, -1.6, 0, sz * 3.6));
    g.add(bx(2.2, 1.4, 2.8, st, -1.6, 4.2, 0)); g.add(bx(2.6, 0.3, 12.2, st3, -1.6, 5.6, 0));
    for (let i = 0; i < 9; i++) g.add(bx(0.6, 0.8, 0.8, st3, -2.6, 5.9, -5.2 + i * 1.3));
    const arch = bx(0.3, 4.2, 2.8, dark, -2.62, 0, 0); g.add(arch);
    const door = bx(0.2, 3.6, 2.4, wood, -2.75, 0, 0); g.add(door); for (let i = 0; i < 3; i++) g.add(bx(0.24, 0.16, 2.5, std("#4a4a52"), -2.78, 0.8 + i * 1.2, 0));
    // two round front towers
    for (const sz of [-1, 1]) { const z = sz * 6.4; g.add(cyl(1.75, 1.85, 8.4, 8, st2, -1.4, 0, z)); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + TAU / 16; const mm = bx(0.7, 0.8, 0.6, st3, -1.4 + Math.cos(a) * 1.55, 8.4, z + Math.sin(a) * 1.55); mm.rotation.y = -a; g.add(mm); }
      g.add(cone(2.3, 3.2, 8, k8(roof, roof2, sz), -1.4, 8.9, z)); g.add(bx(0.14, 1.4, 0.14, std("#6f4526"), -1.4, 12.0, z));
      const fl = new THREE.Group(); fl.position.set(-1.4, 13.2, z); fl.add(bx(1.4, 0.8, 0.08, roof, 0.7, -0.4, 0)); fl.add(bx(1.42, 0.2, 0.1, gold, 0.7, -0.1, 0)); g.add(fl); flags.push(fl);
      for (let i = 0; i < 2; i++) g.add(bx(0.12, 1.0, 0.7, std("#2a3b6a"), -3.24, 4.4 + i * 1.8, z)); }
    // banners down the front wall (blue with a gold stripe and a gold diamond crest)
    for (const sz of [-1, 1]) { const b = new THREE.Group(); b.position.set(-2.78, 5.2, sz * 3.3); b.add(bx(0.08, 2.6, 1.3, roof, 0, -2.6, 0)); b.add(bx(0.1, 0.24, 1.32, gold, 0, -0.6, 0)); const cr = mesh(new THREE.OctahedronGeometry(0.32), gold, -0.06, -1.45, 0); cr.scale.x = 0.3; b.add(cr); g.add(b); }
    // sides of the castle running off
    for (const sz of [-1, 1]) g.add(bx(9, 4.8, 1.6, st2, 4.0, 0, sz * 7.4)); }
  function k8(a, b, sz) { return sz > 0 ? a : b; }
  const WALLY = 5.9;   // the top of the wall walk (players stand here), world y
  const wallSpot = (k) => CASTLE.clone().add(V(-1.4, WALLY, lerp(-4.4, 4.4, k)));

  // ---- build pads and the towers (each a group; the film shows the ones built so far)
  const T0 = {}, TW = [];
  const pad = (c, r) => { const g = new THREE.Group(), p = tw(c, r); g.position.copy(p); g.add(cyl(T * 0.5, T * 0.56, 0.16, 8, stoneM)); g.add(cyl(T * 0.4, T * 0.44, 0.18, 8, stoneM2, 0, 0.0, 0)); world.add(g); return g; };
  const flagOn = (g, x, y, z, col) => { const f = new THREE.Group(); f.position.set(x, y, z); f.add(bx(0.1, 1.2, 0.1, std("#6f4526"), 0, -1.2, 0)); f.add(bx(0.06, 0.5, 0.8, std(col), 0, -0.5, 0.4)); f.add(bx(0.07, 0.12, 0.82, std("#ffd23f"), 0, -0.25, 0.4)); g.add(f); flags.push(f); return f; };
  // Archer Tower: a round brick tower, a plank platform with posts and a railing, a blue cone roof; the archer stands at "top"
  const archer = () => { const g = new THREE.Group(), w2 = std("#7f5530"), b = std("#7cc3ff"), b2 = std("#4f9ee8");
    g.add(cyl(1.0, 1.08, 1.0, 8, stoneM)); g.add(cyl(0.8, 0.9, 2.2, 8, stoneM2, 0, 1.0, 0)); g.add(bx(0.4, 0.7, 0.1, std("#2a2630"), 0, 2.0, 0.8));
    g.add(cyl(1.25, 1.1, 0.25, 8, plankM, 0, 3.2, 0)); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(bx(0.14, 1.75, 0.14, w2, dx * 0.82, 3.45, dz * 0.82));
    for (const sd of [-1, 1]) { g.add(bx(1.8, 0.12, 0.1, w2, 0, 3.95, sd * 0.86)); g.add(bx(0.1, 0.12, 1.8, w2, sd * 0.86, 3.95, 0)); }
    g.add(cone(1.7, 1.5, 8, b, 0, 5.15, 0)); g.add(cyl(1.72, 1.72, 0.12, 8, b2, 0, 5.1, 0)); flagOn(g, 0, 7.6, 0, "#3d7cff");
    g.userData.top = V(0, 3.45, 0.2); return g; };
  // Barracks: a brick hut with a red gable roof, a plank door, a shield on the front, a flag
  const barracks = () => { const g = new THREE.Group(), r1 = std("#ff6b6b"), r2 = std("#e04e52");
    g.add(bx(2.2, 1.8, 1.9, stoneM2)); const sh = new THREE.Shape(); sh.moveTo(-1.25, 0); sh.lineTo(1.25, 0); sh.lineTo(0, 1.2); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: 2.6, bevelEnabled: false }); rg.translate(0, 0, -1.3); rg.rotateY(Math.PI / 2); const roofM = mesh(rg, r1, 0, 1.8, 0); g.add(roofM); g.add(bx(2.66, 0.12, 2.5, r2, 0, 1.74, 0));
    g.add(bx(0.7, 1.1, 0.08, plankM, 0, 0, 0.96)); const shd = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 6), std("#3d7cff"), 0.72, 1.15, 0.98); shd.rotation.x = Math.PI / 2; g.add(shd); g.add(mesh(new THREE.OctahedronGeometry(0.12), std("#ffd23f"), 0.72, 1.15, 1.04));
    g.add(bx(0.8, 0.3, 0.6, plankM, -1.4, 0, 0.6)); g.add(bx(0.3, 0.3, 0.3, std("#c8b08a"), -1.4, 0.3, 0.6)); flagOn(g, 0.5, 4.6, -0.3, "#ff6b6b"); return g; };
  // Mage Tower: a tapered purple tower on a brick base with gold trim, spikes and a glowing crystal floating on top
  // (elite: the Arcane Sanctum, taller, gold, with pillars, a big crystal and two rings of gold gems round it)
  const orbM = new THREE.MeshLambertMaterial({ color: "#e6c8ff", emissive: "#c07cff", emissiveIntensity: 1.1, flatShading: true });
  const mage = (elite) => { const g = new THREE.Group(), p1 = std("#c07cff"), p2 = std("#9a54e0"), gold = std("#ffd23f", 0, { emissive: "#a07000", emissiveIntensity: 0.2 }), hh = elite ? 1.35 : 1;
    g.add(cyl(1.05, 1.12, 0.9, 8, stoneM)); g.add(cyl(0.68, 0.84, 2.6 * hh, 8, p1, 0, 0.9, 0)); g.add(cyl(0.82, 0.82, 0.16, 8, gold, 0, 1.6, 0)); g.add(bx(0.4, 0.8, 0.1, std("#ffe9a0", 0, { emissive: "#ffd36a", emissiveIntensity: 0.4 }), 0, 2.0 * hh, 0.74));
    const top = 0.9 + 2.6 * hh; g.add(cyl(1.05, 0.8, 0.3, 8, p2, 0, top, 0)); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cone(0.18, 0.6, 4, elite ? gold : p2, dx * 0.62, top + 0.3, dz * 0.62));
    if (elite) { g.add(cyl(1.25, 1.25, 0.2, 8, gold, 0, top + 0.05, 0)); for (const sd of [-1, 1]) { g.add(cyl(0.16, 0.18, 1.2, 6, p1, sd * 1.15, 0.9, 1.15)); g.add(cyl(0.16, 0.18, 1.2, 6, p1, sd * 1.15, 0.9, -1.15)); } }
    const orb = new THREE.Group(); orb.position.set(0, top + (elite ? 1.9 : 1.3), 0); g.add(orb);
    const core = new THREE.Mesh(elite ? new THREE.OctahedronGeometry(0.75) : new THREE.IcosahedronGeometry(0.5, 0), orbM); orb.add(core);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("200,140,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); glow.scale.setScalar(elite ? 3.4 : 2.2); glow.material.opacity = 0.7; orb.add(glow);
    if (elite) for (let i = 0; i < 2; i++) { const ring = new THREE.Group(); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; ring.add(mesh(new THREE.OctahedronGeometry(0.16), gold, Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25)); } ring.rotation.x = i ? 0.5 : -0.4; orb.add(ring); orb.userData["ring" + i] = ring; }
    g.userData.orb = orb; g.userData.tip = () => orb.getWorldPosition(V(0, 0, 0)); return g; };
  // every tower spot the film uses (tile c, r on free grass beside the road), its kind, and the pad under it
  const SPOTS = { a1: [3, 4, "archer"], b1: [8, 4, "barracks"], a2: [9, 9, "archer"], m1: [13, 8, "mage"], a3: [15, 4, "archer"], b2: [15, 9, "barracks"], a4: [19, 9, "archer"], m2: [19, 5, "mage"], m2e: [19, 5, "elite"], a5: [23, 4, "archer"] };
  for (const [id, [c, r, kind]] of Object.entries(SPOTS)) { if (id !== "m2e") T0[id + "pad"] = pad(c, r); const g = kind === "archer" ? archer() : kind === "barracks" ? barracks() : mage(kind === "elite"); g.position.copy(tw(c, r, 0.34)); g.rotation.y = 0; g.visible = false; g.userData.home = g.position.clone(); world.add(g); T0[id] = g; TW.push(g); }
  const RALLY = { b1: tw(7.5, 2), b2: tw(14.5, 11) };
  const build = (ages = {}) => { for (const g of TW) g.visible = false; for (const [id, a] of Object.entries(ages)) { const g = T0[id]; if (!g || a == null || a < 0) continue; const s = popK(a); if (s <= 0.001) continue; g.visible = true; g.scale.set(s, s, s); } };

  // ---- scenery on the free tiles: faceted trees (round and pine), bushes, flowers, rocks (none on the road, pads or castle)
  const r = rng(31), leafA = std("#3fae3a"), leafB = std("#56c24a"), leafC = std("#2f9a36"), pineA = std("#2e8a46"), pineB = std("#3a9e52"), trunk = std("#8a5a32");
  const used = new Set(Object.values(SPOTS).map(([c, rr]) => c + "," + rr));
  const tree = (x, z, s = 1) => { const g = new THREE.Group(); g.position.set(x, hAt(x, z), z); g.scale.setScalar(s); g.rotation.y = r() * TAU; g.add(cyl(0.22, 0.32, 1.6, 5, trunk));
    if (r() > 0.45) { const a = mesh(new THREE.IcosahedronGeometry(1.35, 0), r() > 0.5 ? leafA : leafB, 0, 2.3, 0); a.scale.set(1, 0.85, 1); a.rotation.set(r(), r() * 3, 0); g.add(a); const b = mesh(new THREE.IcosahedronGeometry(0.9, 0), leafB, 0.3, 3.2, -0.1); b.rotation.set(r(), r() * 3, 0); g.add(b); }
    else { g.add(cone(1.5, 1.7, 6, pineA, 0, 1.3, 0)); g.add(cone(1.15, 1.5, 6, pineB, 0, 2.3, 0, 0.5)); g.add(cone(0.75, 1.3, 6, pineA, 0, 3.2, 0, 0.2)); }
    world.add(g); return g; };
  const petals = ["#ff5a6e", "#ffd23f", "#ff8fd0", "#ffffff", "#ff9a3c", "#8fd8ff"].map((c) => std(c));
  const flowers = (x, z) => { for (let i = 0; i < 4; i++) { const ox = (r() - 0.5) * 1.4, oz = (r() - 0.5) * 1.4, h = 0.25 + r() * 0.25; world.add(bx(0.06, h, 0.06, leafC, x + ox, 0, z + oz)); world.add(mesh(new THREE.OctahedronGeometry(0.13), petals[Math.floor(r() * 6)], x + ox, h + 0.06, z + oz)); } };
  const bush = (x, z) => { const s = 0.7 + r() * 0.5; const a = mesh(new THREE.IcosahedronGeometry(0.75 * s, 0), r() > 0.5 ? leafB : leafA, x, 0.4 * s, z); a.scale.y = 0.75; a.rotation.y = r() * 3; world.add(a); const b = mesh(new THREE.IcosahedronGeometry(0.45 * s, 0), leafA, x + 0.35 * s, 0.75 * s, z - 0.1); world.add(b); };
  const rock = (x, z) => { const s = 0.5 + r() * 0.7; const m = mesh(new THREE.DodecahedronGeometry(0.6 * s, 0), std(r() > 0.5 ? "#a2a7b2" : "#8a8f9a"), x, 0.3 * s, z); m.scale.set(1.2, 0.7, 1.0); m.rotation.y = r() * 3; world.add(m); };
  const CLEAR = [[-9.6, -14.5, 5], [-21.3, 3.8, 5], [5, 13, 7], [6, 12, 6], [24, 9, 6], [16, 9, 4], [-26, 6, 6], [12, -3, 5], [6, 20, 6], [5.6, 23, 5]];
  const clearAt = (x, z) => CLEAR.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr);
  for (let c = -6; c < 31; c++) for (let rr = -8; rr < 22; rr++) {
    const p = tw(c, rr); if (onRoad(p.x, p.z, 0.2) || used.has(c + "," + rr)) continue;
    if (p.distanceTo(CASTLE) < 11.5 || p.distanceTo(CAVE) < 6.5) continue;
    let near = false; for (const [cc, rrr] of Object.values(SPOTS)) if (Math.abs(cc - c) <= 1 && Math.abs(rrr - rr) <= 1) near = true; if (near) continue;
    const inMap = c >= 0 && c < 24 && rr >= 0 && rr < 14, k = r(), jx = (r() - 0.5) * T * 0.5, jz = (r() - 0.5) * T * 0.5;
    const edge = c < -2 || c > 25 || rr < -2 || rr > 15;
    if (!inMap) { if (clearAt(p.x, p.z)) continue; if (!edge) { if (k < 0.18) bush(p.x + jx, p.z + jz); else if (k < 0.4) flowers(p.x + jx, p.z + jz); else if (k < 0.47) rock(p.x + jx, p.z + jz); continue; } if (k < 0.45) tree(p.x + jx, p.z + jz, 0.9 + r() * 0.6); else if (k < 0.6) bush(p.x + jx, p.z + jz); else if (k < 0.75) flowers(p.x + jx, p.z + jz); continue; }
    if (k < 0.14 && !clearAt(p.x, p.z)) bush(p.x + jx, p.z + jz); else if (k < 0.47) flowers(p.x + jx, p.z + jz); else if (k < 0.55) rock(p.x + jx, p.z + jz);
  }
  for (let i = 0; i < 220; i++) { const a = r() * TAU, R = 75 + r() * 150, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.8; tree(x, z, 1.1 + r() * 1.0); }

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
  // magic bolts: glowing purple crystals with a soft glow (instanced cube + sprite glow pool)
  const boltM = new THREE.MeshLambertMaterial({ color: "#f0dcff", emissive: "#c07cff", emissiveIntensity: 1.4, flatShading: true }); const bolts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3), boltM, 60); bolts.count = 0; bolts.frustumCulled = false; bolts.userData.noInk = true; scene.add(bolts);
  const boltP = pool(bolts);
  const glowM = new THREE.SpriteMaterial({ map: glowTex("200,140,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const glows = Array.from({ length: 24 }, () => { const s = new THREE.Sprite(glowM); s.visible = false; scene.add(s); return s; }); let gk = 0;
  const glowP = { clear() { gk = 0; glows.forEach((s) => (s.visible = false)); }, add(p, sz = 1.6) { if (gk >= glows.length) return; const s = glows[gk++]; s.visible = true; s.position.copy(p); s.scale.setScalar(sz); } };
  // faceted debris shards, coins
  const debris = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.32), std(0xffffff, 0.6), 400); debris.count = 0; debris.frustumCulled = false; scene.add(debris); const debrisP = pool(debris); debrisP.add(V(0, -50, 0), 0, 0, 0, 1, "#ffffff"); debrisP.clear();
  const coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 8); coinGeo.rotateX(Math.PI / 2);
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
  // the stomp ring (a flat ring of tan boulders spreading out) and the frost nova (a ring of ice spikes + a pale disc)
  const ringG = new THREE.Group(); const ringM = std("#d8b47a", 0.9); for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; const b = mesh(new THREE.DodecahedronGeometry(0.36, 0), ringM, Math.cos(a), 0.2, Math.sin(a)); b.rotation.y = -a; ringG.add(b); } ringG.visible = false; scene.add(ringG);
  const setRing = (p, rad, k) => { if (k <= 0 || k >= 1) { ringG.visible = false; return; } ringG.visible = true; ringG.position.copy(p); ringG.children.forEach((b, i) => { const a = i / 28 * TAU; b.position.set(Math.cos(a) * rad, 0.2 + Math.sin(k * Math.PI) * 0.4, Math.sin(a) * rad); b.scale.setScalar(1 - k * 0.6); }); };
  const nova = new THREE.Group(); { const iceM = new THREE.MeshLambertMaterial({ color: "#c8f4ff", emissive: "#8fe8ff", emissiveIntensity: 0.35, flatShading: true });
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, h = 0.8 + (k % 3) * 0.5; const b = mesh(new THREE.ConeGeometry(0.45, h, 5), iceM, Math.cos(a), h / 2, Math.sin(a)); b.rotation.y = -a + 0.4; b.userData.h = h; nova.add(b); }
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: "#dff8ff", transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.06; disc.userData.noInk = true; nova.add(disc); nova.userData.disc = disc; nova.visible = false; scene.add(nova); }
  const setNova = (p, rad, k) => { if (k <= 0) { nova.visible = false; return; } nova.visible = true; nova.position.copy(p); const e = 1 - Math.pow(1 - clamp(k / 0.35), 3); const sink = 1 - clamp((k - 1.0) / 0.5) * 0.65; nova.children.forEach((b, i) => { if (b === nova.userData.disc) { b.scale.setScalar(rad * e); b.material.opacity = 0.55 * clamp(1.6 - k); return; } const a = i / 22 * TAU; b.position.set(Math.cos(a) * rad * e, b.userData.h / 2 * Math.min(1, e * 1.4) * sink, Math.sin(a) * rad * e); b.scale.set(1, Math.min(1, e * 1.4) * sink, 1); }); };
  // ice round a frozen monster's feet and legs: a cluster of solid pale-blue crystal shards, growing up out of the ground
  const ice = new THREE.Group(); { const m = new THREE.MeshLambertMaterial({ color: "#d4f6ff", emissive: "#8fe8ff", emissiveIntensity: 0.3, flatShading: true }), m2 = new THREE.MeshLambertMaterial({ color: "#a8e6ff", emissive: "#6fd0ff", emissiveIntensity: 0.25, flatShading: true });
    const rr = rng(77); for (let i = 0; i < 26; i++) { const a = rr() * TAU, d = 0.25 + rr() * 0.55, h = 0.25 + rr() * 0.55, w = 0.22 + rr() * 0.22; const b = mesh(new THREE.OctahedronGeometry(1, 0), i % 3 ? m : m2, Math.cos(a) * d, h / 2, Math.sin(a) * d); b.scale.set(w * 0.7, h * 0.75, w * 0.7); b.rotation.set((rr() - 0.5) * 0.5, rr() * TAU, (rr() - 0.5) * 0.5); b.userData.h = h; ice.add(b); }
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
