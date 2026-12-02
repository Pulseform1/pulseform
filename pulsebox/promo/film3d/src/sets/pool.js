// NO BOTTOM: a public indoor pool at midnight, and what's under its deep end. Built on Poly Haven's CC0 tile, concrete
// and leaf textures and HDRIs (an indoor pool for the reflections at night, an abandoned tiled room by day) with
// three.js's reflecting / refracting water; the hall, the basin, the ladders, the lamps, the rope reel and the endless
// square shaft below the deep end are built here. One hall, two times: tonight (full, the pool lights glowing in the
// water) and thirty years later (drained, the roof fallen in, leaves, sun through the holes; only the shaft still
// holds water: one black square).
import * as THREE from "three";
import { Water } from "three/addons/objects/Water2.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { V, clamp, lerp, model, pbr, tex, hdri, noiseCanvas, canvas, ctex, glowTex, beam, rng } from "./kit.js";

export const PW = 10, PL = 25, WATER_Y = -0.15, DEEP_Y = -3.6;      // the pool: 10 m wide (x), 25 m long (z); the deep end is at -z
export const SH = { x0: -2, x1: 2, z0: -PL / 2, z1: -PL / 2 + 4, bottom: -260 };   // the shaft under the deep end
const HX = 9.5, HZ = 18, HH = 8;   // the hall

function normalCanvas(size, scale, seed, amp = 2.2) {   // a tiling normal map from value noise (for the water)
  const hc = noiseCanvas(size, scale, seed, 4), hd = hc.getContext("2d").getImageData(0, 0, size, size).data, c = canvas(size, size), g = c.getContext("2d"), img = g.createImageData(size, size);
  const H = (x, y) => hd[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const dx = (H(x + 1, y) - H(x - 1, y)) * amp, dy = (H(x, y + 1) - H(x, y - 1)) * amp, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0); const t = ctex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// a box face in world units (so the tiles keep their size), as its own mesh
function slab(w, h, mat, rep = 1) { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / rep, uv.getY(i) * h / rep); g.setAttribute("uv1", g.attributes.uv); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }
// painted letters on tiles (black, a little worn)
function paint(text, w, h, px = 200, color = "#101418") {
  const c = canvas(1024, Math.round(1024 * h / w)), g = c.getContext("2d"); g.fillStyle = color; g.font = `900 ${px}px Inter, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 512, c.height / 2);
  g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.5})`; g.fillRect(Math.random() * 1024, Math.random() * c.height, 2 + Math.random() * 8, 2 + Math.random() * 5); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: ctex(c), transparent: true, roughness: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 2; return m;
}

export async function createPool(renderer) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.02, 600);
  const fog = new THREE.FogExp2(0x000000, 0.0); scene.fog = fog;
  const [nightH, dayH] = await Promise.all([hdri(renderer, scene, "indoor_pool_2k.hdr"), hdri(renderer, scene, "abandoned_tiled_room_1k.hdr")]);
  const R = rng(9);

  // ---- materials (tonight, and the drained ruin)
  // pool tiles, made here: 12.5 cm glazed squares in pale aqua-white, grout lines pressed in (the scanned wall tiles are
  // striped, which shimmers at a distance); and the same tiles thirty years on: stained, cracked, grimy
  function tileSet(aged) {
    const N = 1024, T = 128, G = 7, c = canvas(N, N), g = c.getContext("2d"), rc = canvas(N, N), rg = rc.getContext("2d"), hc = canvas(N, N), hg = hc.getContext("2d");
    g.fillStyle = aged ? "#7a7a74" : "#b9c7c9"; g.fillRect(0, 0, N, N); rg.fillStyle = "#e0e0e0"; rg.fillRect(0, 0, N, N); hg.fillStyle = "#000"; hg.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += T) for (let x = 0; x < N; x += T) {
      const v = (Math.random() - 0.5) * (aged ? 22 : 10), base = aged ? [206, 206, 198] : [232, 242, 244];
      g.fillStyle = `rgb(${base[0] + v},${base[1] + v},${base[2] + v * 0.6})`; g.fillRect(x + G / 2, y + G / 2, T - G, T - G);
      const sh = g.createLinearGradient(x, y, x + T, y + T); sh.addColorStop(0, "rgba(255,255,255,.10)"); sh.addColorStop(1, "rgba(0,0,0,.05)"); g.fillStyle = sh; g.fillRect(x + G / 2, y + G / 2, T - G, T - G);
      rg.fillStyle = aged ? "#9a9a9a" : "#262626"; rg.fillRect(x + G / 2, y + G / 2, T - G, T - G);
      hg.fillStyle = "#fff"; hg.fillRect(x + G / 2 + 2, y + G / 2 + 2, T - G - 4, T - G - 4);
    }
    if (aged) { const nz = noiseCanvas(256, 6, 41, 5); g.globalCompositeOperation = "multiply"; g.globalAlpha = 0.35; g.drawImage(nz, 0, 0, N, N); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(40,34,26,${0.3 + Math.random() * 0.3})`; g.lineWidth = 1.5; g.beginPath(); let x = Math.random() * N, y = Math.random() * N; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (Math.random() - 0.5) * 120; y += (Math.random() - 0.5) * 120; g.lineTo(x, y); } g.stroke(); }
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(70,60,40,${Math.random() * 0.12})`; g.fillRect(Math.random() * N, Math.random() * N, 4 + Math.random() * 20, 60 + Math.random() * 300); } }
    // normal map from the height (grout pressed in, tile edges rounded)
    const hd = hg.getImageData(0, 0, N, N).data, nc = canvas(N, N), ng = nc.getContext("2d"), id = ng.createImageData(N, N), H = (x, y) => hd[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = (H(x + 2, y) - H(x - 2, y)) * 1.4, dy = (H(x, y + 2) - H(x, y - 2)) * 1.4, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4; id.data[i] = (-dx / l * 0.5 + 0.5) * 255; id.data[i + 1] = (dy / l * 0.5 + 0.5) * 255; id.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; id.data[i + 3] = 255; }
    ng.putImageData(id, 0, 0);
    const wrap = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    return new THREE.MeshStandardMaterial({ map: wrap(ctex(c)), roughnessMap: wrap(ctex(rc, false)), normalMap: wrap(ctex(nc, false)), roughness: 1, envMapIntensity: aged ? 0.5 : 0.9 });
  }
  const poolTile = tileSet(false);
  const deckTile = pbr("long_white_tiles", [1, 1], { color: 0xe6e6e2, roughness: 0.3, envMapIntensity: 0.8 });
  const wallM = pbr("concrete_wall_008", [1, 1], { color: 0xc4c8cc, roughness: 0.85, envMapIntensity: 0.35 });
  const ruinTile = tileSet(true);
  const ruinDeck = pbr("worn_tile_floor", [1, 1], { roughness: 0.85 });
  const ruinWall = pbr("concrete_wall_008", [1, 1], { roughness: 0.95 });
  // tile size: the texture is ~1 m of tiles
  [deckTile, wallM, ruinDeck, ruinWall].forEach((m) => { m.map.repeat.set(1, 1); });
  const darkTile = new THREE.MeshStandardMaterial({ color: 0x0e2a48, roughness: 0.3 });   // lane-line tiles

  // ---- the hall: deck, walls, ceiling, big windows down the east side
  const hall = new THREE.Group(); scene.add(hall);
  const deck = new THREE.Group(); hall.add(deck);
  { // deck around the pool (four strips)
    const strips = [[-(PW / 2 + (HX - PW / 2) / 2), 0, HX - PW / 2, HZ * 2], [PW / 2 + (HX - PW / 2) / 2, 0, HX - PW / 2, HZ * 2], [0, -(PL / 2 + (HZ - PL / 2) / 2), PW, HZ - PL / 2], [0, PL / 2 + (HZ - PL / 2) / 2, PW, HZ - PL / 2]];
    strips.forEach(([x, z, w, d]) => { const m = slab(w, d, deckTile, 1.2); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.userData.mat = "deck"; deck.add(m); });
  }
  const walls = new THREE.Group(); hall.add(walls);
  [[0, HH / 2, -HZ, 0, HX * 2], [0, HH / 2, HZ, Math.PI, HX * 2], [-HX, HH / 2, 0, Math.PI / 2, HZ * 2]].forEach(([x, y, z, ry, w]) => { const m = slab(w, HH, wallM, 2.5); m.position.set(x, y, z); m.rotation.y = ry; m.userData.mat = "wall"; walls.add(m); });
  // east wall: windows (dark glass in a steel grid), wall below them
  const east = new THREE.Group(); east.position.set(HX, 0, 0); east.rotation.y = -Math.PI / 2; hall.add(east);
  { const low = slab(HZ * 2, 1.2, wallM, 2.5); low.position.y = 0.6; low.userData.mat = "wall"; east.add(low); const top = slab(HZ * 2, 1.0, wallM, 2.5); top.position.y = HH - 0.5; top.userData.mat = "wall"; east.add(top);
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0x0a1018, roughness: 0.06, metalness: 0.0, transmission: 0.0, envMapIntensity: 1.2, transparent: true, opacity: 0.9 });
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(HZ * 2, HH - 2.2), glassM); glass.position.y = 1.2 + (HH - 2.2) / 2; glass.userData.glass = true; east.add(glass);
    const mullM = new THREE.MeshStandardMaterial({ color: 0x2a2e34, roughness: 0.5, metalness: 0.6 });
    for (let x = -HZ; x <= HZ; x += 2.4) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, HH - 2.2, 0.14), mullM); b.position.set(x, 1.2 + (HH - 2.2) / 2, 0.05); east.add(b); }
    for (const y of [1.2, 3.6, 6.0, HH - 1.0]) { const b = new THREE.Mesh(new THREE.BoxGeometry(HZ * 2, 0.1, 0.14), mullM); b.position.set(0, y, 0.05); east.add(b); } }
  // ceiling: steel trusses over concrete, and its ruined twin with holes punched through
  const ceil = slab(HX * 2, HZ * 2, wallM, 3); ceil.rotation.x = Math.PI / 2; ceil.position.y = HH; ceil.userData.mat = "wall"; hall.add(ceil);
  const holes = [[-4.5, -3, 3.2, 4.5], [4, 4, 2.6, 3.5], [-5, 11, 2.2, 2.6]];   // none over the deep end: no sunbeam haze across the black square
  const ruinCeil = (() => { const s = new THREE.Shape(); s.moveTo(-HX, -HZ); s.lineTo(HX, -HZ); s.lineTo(HX, HZ); s.lineTo(-HX, HZ); s.lineTo(-HX, -HZ);
    holes.forEach(([x, z, w, d]) => { const p = new THREE.Path(); for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2, r = 1 + Math.sin(i * 2.7) * 0.18; const px = x + Math.cos(a) * w / 2 * r, pz = z + Math.sin(a) * d / 2 * r; i ? p.lineTo(px, pz) : p.moveTo(px, pz); } s.holes.push(p); });
    const g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); g.setAttribute("uv1", g.attributes.uv);
    const m = new THREE.Mesh(g, ruinWall); m.position.y = HH; m.receiveShadow = true; m.castShadow = true; return m; })(); ruinCeil.visible = false; hall.add(ruinCeil);
  const trussM = new THREE.MeshStandardMaterial({ color: 0x3a3e44, roughness: 0.6, metalness: 0.5 });
  for (let z = -HZ + 2; z < HZ; z += 4) { const b = new THREE.Mesh(new THREE.BoxGeometry(HX * 2, 0.5, 0.25), trussM); b.position.set(0, HH - 0.3, z); b.castShadow = true; hall.add(b); }

  // ---- the basin: walls and floor (shallow end 1.2 m, sloping to 3.6 m), lane lines, the gutter
  const basin = new THREE.Group(); hall.add(basin);
  const bslab = (w, h, x, y, z, rx, ry) => { const m = slab(w, h, poolTile, 1.0); m.position.set(x, y, z); m.rotation.set(rx, ry, 0, "YXZ"); m.userData.mat = "pool"; basin.add(m); return m; };
  const SHALLOW_Y = -1.2, SL0 = 2, SL1 = -6;   // the slope from z=2 (shallow) to z=-6 (deep)
  // floor: shallow part, slope, deep part (minus the shaft opening)
  bslab(PW, PL / 2 - SL0, 0, SHALLOW_Y, (PL / 2 + SL0) / 2, -Math.PI / 2, 0);
  { const len = Math.hypot(SL0 - SL1, SHALLOW_Y - DEEP_Y), ang = Math.atan2(SHALLOW_Y - DEEP_Y, SL0 - SL1); const m = bslab(PW, len, 0, (SHALLOW_Y + DEEP_Y) / 2, (SL0 + SL1) / 2, -Math.PI / 2 + ang, 0); void m; }
  bslab(PW, SH.z1 - SL1 > 0 ? 0.01 : SL1 - SH.z1, 0, DEEP_Y, (SL1 + SH.z1) / 2, -Math.PI / 2, 0);
  bslab(SH.x0 + PW / 2, SH.z1 - SH.z0, (-PW / 2 + SH.x0) / 2, DEEP_Y, (SH.z0 + SH.z1) / 2, -Math.PI / 2, 0);
  bslab(PW / 2 - SH.x1, SH.z1 - SH.z0, (PW / 2 + SH.x1) / 2, DEEP_Y, (SH.z0 + SH.z1) / 2, -Math.PI / 2, 0);
  // side walls (they follow the floor: build each as a shape)
  for (const sd of [-1, 1]) {
    const s = new THREE.Shape(); s.moveTo(-PL / 2, 0); s.lineTo(PL / 2, 0); s.lineTo(PL / 2, SHALLOW_Y); s.lineTo(SL0, SHALLOW_Y); s.lineTo(SL1, DEEP_Y); s.lineTo(-PL / 2, DEEP_Y); s.lineTo(-PL / 2, 0);
    const g = new THREE.ShapeGeometry(s); g.setAttribute("uv1", g.attributes.uv); const m = new THREE.Mesh(g, poolTile); m.rotation.y = sd < 0 ? Math.PI / 2 : -Math.PI / 2; m.position.x = sd * PW / 2; if (sd > 0) m.scale.x = -1; m.receiveShadow = true; m.userData.mat = "pool"; m.material.side = THREE.DoubleSide; basin.add(m);
  }
  bslab(PW, -SHALLOW_Y, 0, SHALLOW_Y / 2, PL / 2, 0, Math.PI);       // shallow end wall
  bslab(PW, -DEEP_Y, 0, DEEP_Y / 2, -PL / 2, 0, 0);                   // deep end wall
  // the shaft: four walls, all the way down
  const shaft = new THREE.Group(); hall.add(shaft);
  const SD = DEEP_Y - SH.bottom, SW = SH.x1 - SH.x0, SDz = SH.z1 - SH.z0;
  const shw = (w, x, z, ry) => { const m = slab(w, SD, poolTile, 1.0); m.position.set(x, DEEP_Y - SD / 2, z); m.rotation.y = ry; m.userData.mat = "pool"; shaft.add(m); return m; };
  shw(SW, 0, SH.z0, 0); shw(SW, 0, SH.z1, Math.PI); shw(SDz, SH.x0, (SH.z0 + SH.z1) / 2, Math.PI / 2); shw(SDz, SH.x1, (SH.z0 + SH.z1) / 2, -Math.PI / 2);
  // lane lines: dark stripes down the floor, T-ends at the walls; in the shaft they turn and run straight down each wall
  const lanes = new THREE.Group(); hall.add(lanes);
  for (const x of [-3.75, -1.25, 1.25, 3.75]) { const z0 = x > SH.x0 - 0.3 && x < SH.x1 + 0.3 ? SH.z1 + 0.25 : -PL / 2 + 1.5, z1 = PL / 2 - 1.5;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, z1 - z0), darkTile); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, (z0 + z1) / 2); lanes.add(m); m.userData.follow = true;
    const tb = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.25), darkTile); tb.rotation.x = -Math.PI / 2; tb.position.set(x, 0, z1); lanes.add(tb); tb.userData.follow = true; }
  lanes.children.forEach((m) => { const z = m.position.z, y = z > SL0 ? SHALLOW_Y : z < SL1 ? DEEP_Y : lerp(DEEP_Y, SHALLOW_Y, (z - SL1) / (SL0 - SL1)); m.position.y = y + 0.006; });
  for (const [x, z, ry] of [[0, SH.z0 + 0.004, 0], [0, SH.z1 - 0.004, Math.PI], [SH.x0 + 0.004, (SH.z0 + SH.z1) / 2, Math.PI / 2], [SH.x1 - 0.004, (SH.z0 + SH.z1) / 2, -Math.PI / 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.25, SD), darkTile); m.position.set(x, DEEP_Y - SD / 2, z); m.rotation.y = ry; lanes.add(m); }
  // the coping (rounded edge stone) and a gutter
  const copeM = new THREE.MeshStandardMaterial({ color: 0xd8d4ca, roughness: 0.5 });
  for (const [x, z, w, d] of [[0, -PL / 2 - 0.15, PW + 0.6, 0.3], [0, PL / 2 + 0.15, PW + 0.6, 0.3], [-PW / 2 - 0.15, 0, 0.3, PL], [PW / 2 + 0.15, 0, 0.3, PL]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), copeM); m.position.set(x, 0.01, z); m.receiveShadow = true; m.castShadow = true; m.userData.mat = "cope"; hall.add(m); }

  // ---- markings painted on the deck edge and down the shaft
  const marks = new THREE.Group(); hall.add(marks);
  [["4 FT", 0, PL / 2 + 0.55], ["12 FT", 0, -PL / 2 - 0.55], ["NO DIVING", -3.2, PL / 2 + 0.55]].forEach(([t, x, z]) => { const m = paint(t, 1.4, 0.4, 220, "#1a3a8a"); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); if (z < 0) m.rotation.z = Math.PI; marks.add(m); });
  const depthMarks = [];
  [[10, -3.0], [20, -6.1], [30, -9.1], [40, -12.2], [50, -15.2], [100, -30.5], [200, -61], [300, -91.4], [400, -122]].forEach(([ft, y]) => { if (y > DEEP_Y) return; const m = paint(`${ft} FT`, 1.2, 0.4, 230); m.position.set(0.95, y, SH.z0 + 0.012); marks.add(m); depthMarks.push(m); });
  const halfway = paint("HALFWAY", 3.2, 0.8, 250, "#0a0c10"); halfway.position.set(SH.x0 + 0.012, -100, (SH.z0 + SH.z1) / 2); halfway.rotation.y = Math.PI / 2; marks.add(halfway);

  // ---- the ladders: chrome rails at the deck (shallow and deep), and the one inset in the shaft wall, going down
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 1, roughness: 0.12, envMapIntensity: 1.4 });
  function poolLadder(x, z, rz) {   // two rails curving over the coping and down into the water, three steps
    const g = new THREE.Group(); for (const sx of [-0.28, 0.28]) { const c = new THREE.CatmullRomCurve3([V(sx, -1.4, 0.12), V(sx, 0.1, 0.12), V(sx, 0.75, 0.05), V(sx, 0.9, -0.25), V(sx, 0.7, -0.55), V(sx, 0.02, -0.6)]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.024, 12), chrome); m.castShadow = true; g.add(m); }
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.12), chrome); s.position.set(0, -0.3 - i * 0.32, 0.1); g.add(s); }
    g.position.set(x, 0, z); g.rotation.y = rz; hall.add(g); return g; }
  poolLadder(PW / 2 - 0.7, -PL / 2 + 0.03, 0); poolLadder(-PW / 2 + 0.7, PL / 2 - 0.03, Math.PI);
  const shaftLadder = new THREE.Group(); hall.add(shaftLadder);
  { const LX = -0.9, top = -12, bot = SH.bottom + 5;
    for (const sx of [-0.25, 0.25]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, top - bot, 10), chrome); m.position.set(LX + sx, (top + bot) / 2, SH.z0 + 0.12); shaftLadder.add(m); }
    const rungG = new THREE.CylinderGeometry(0.016, 0.016, 0.5, 8); rungG.rotateZ(Math.PI / 2); const n = Math.floor((top - bot) / 0.3);
    const rungs = new THREE.InstancedMesh(rungG, chrome, n); const m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { m4.makeTranslation(LX, top - i * 0.3, SH.z0 + 0.12); rungs.setMatrixAt(i, m4); } shaftLadder.add(rungs);
    for (let y = top; y > bot; y -= 2.4) for (const sx of [-0.25, 0.25]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.12), chrome); b.position.set(LX + sx, y, SH.z0 + 0.06); shaftLadder.add(b); } }
  const LADDER = { x: -0.9, z: SH.z0 + 0.12 };

  // ---- the pool lights: tonight, a ring near the surface; down the shaft, round lamps every 8 m (they come on later)
  const lampHousing = new THREE.CylinderGeometry(0.16, 0.16, 0.04, 32); lampHousing.rotateX(Math.PI / 2);
  const lensM = (c) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: c, emissiveIntensity: 0, roughness: 0.2 });
  const surfLamps = []; for (const z of [-9, -3, 3, 9]) for (const sd of [-1, 1]) { const m = new THREE.Mesh(lampHousing, lensM(0xbfeaff)); m.position.set(sd * (PW / 2 - 0.022), -0.85, z); m.rotation.y = sd * Math.PI / 2; hall.add(m);
    const l = new THREE.PointLight(0x9fe2ff, 0, 9, 1.6); l.position.set(sd * (PW / 2 - 0.4), -0.8, z); hall.add(l); surfLamps.push({ m, l }); }
  const shaftLamps = []; for (let k = 0; k < 26; k++) { const y = -30 - k * 8, wall = k % 2, m = new THREE.Mesh(lampHousing, lensM(0xd8f0ff));
    if (wall) { m.position.set(SH.x1 - 0.022, y, (SH.z0 + SH.z1) / 2 + 0.8); m.rotation.y = -Math.PI / 2; } else { m.position.set(SH.x0 + 0.022, y - 4, (SH.z0 + SH.z1) / 2 - 0.8); m.rotation.y = Math.PI / 2; }
    hall.add(m); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex("200,235,255"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.scale.setScalar(1.6); glow.position.copy(m.position); glow.userData.noAO = true; hall.add(glow);
    shaftLamps.push({ m, glow, y: m.position.y }); }
  const shaftLights = Array.from({ length: 5 }, () => { const l = new THREE.PointLight(0xc8ecff, 0, 9, 1.8); hall.add(l); return l; });

  // ---- handprints: hundreds, between 60 and 140 m down, every one with its fingers pointing down
  const hpC = canvas(256, 320); { const g = hpC.getContext("2d"); g.fillStyle = "rgba(18,22,20,.85)";
    g.beginPath(); g.roundRect(70, 40, 116, 120, 40); g.fill();   // the palm (fingers point down the canvas)
    [[82, 0.08, 92], [110, 0.02, 108], [138, -0.02, 104], [164, -0.1, 84]].forEach(([x, a, len]) => { g.save(); g.translate(x, 140); g.rotate(a); g.beginPath(); g.roundRect(-11, 0, 22, len, 11); g.fill(); g.restore(); });
    g.save(); g.translate(72, 110); g.rotate(0.9); g.beginPath(); g.roundRect(-12, 0, 24, 74, 12); g.fill(); g.restore();   // thumb
    g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.55})`; g.fillRect(Math.random() * 256, Math.random() * 320, 3, 3); } }
  const hpM = new THREE.MeshStandardMaterial({ map: ctex(hpC), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
  const hands = new THREE.Group(); hall.add(hands);
  for (let i = 0; i < 640; i++) { const y = i < 520 ? -101 - R() * 26 : -58 - R() * 85, w = Math.floor(R() * 4), m = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.24), hpM);
    const u = R(); if (w === 0) m.position.set(lerp(SH.x0 + 0.2, SH.x1 - 0.2, u), y, SH.z0 + 0.008); else if (w === 1) { m.position.set(lerp(SH.x0 + 0.2, SH.x1 - 0.2, u), y, SH.z1 - 0.008); m.rotation.y = Math.PI; } else if (w === 2) { m.position.set(SH.x0 + 0.008, y, lerp(SH.z0 + 0.2, SH.z1 - 0.2, u)); m.rotation.y = Math.PI / 2; } else { m.position.set(SH.x1 - 0.008, y, lerp(SH.z0 + 0.2, SH.z1 - 0.2, u)); m.rotation.y = -Math.PI / 2; }
    m.rotateZ((R() - 0.5) * 0.5); m.scale.setScalar(0.85 + R() * 0.35); if (R() < 0.5) m.scale.x *= -1; hands.add(m); }

  // ---- the rope: off the reel on the deep-end deck, over the edge and down the shaft; the knot on a ladder rung
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xc8b88a, roughness: 0.9 });
  const ropeTex = (() => { const c = canvas(64, 256), g = c.getContext("2d"); g.fillStyle = "#c8b88a"; g.fillRect(0, 0, 64, 256); g.strokeStyle = "rgba(70,55,30,.6)"; g.lineWidth = 6; for (let y = -64; y < 320; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.stroke(); } const t = ctex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  ropeM.map = ropeTex;
  const reel = new THREE.Group(); hall.add(reel); reel.position.set(0.9, 0, -PL / 2 - 1.2);
  { const frameM = new THREE.MeshStandardMaterial({ color: 0x8a1a1a, roughness: 0.5, metalness: 0.4 });
    for (const sx of [-0.32, 0.32]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.05), frameM); l.position.set(sx, 0.37, 0); l.castShadow = true; reel.add(l); const f = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.6), frameM); f.position.set(sx, 0.03, 0); reel.add(f); }
    const spool = new THREE.Group(); spool.position.y = 0.62; reel.add(spool); reel.userData.spool = spool;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.5, 32), ropeM.clone()); core.material.map = ropeTex.clone(); core.material.map.repeat.set(6, 1); core.rotation.z = Math.PI / 2; core.castShadow = true; spool.add(core); reel.userData.core = core;
    for (const sx of [-0.27, 0.27]) { const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 32), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.4, metalness: 0.7 })); fl.rotation.z = Math.PI / 2; fl.position.x = sx; spool.add(fl); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 16), chrome); hub.rotation.z = Math.PI / 2; spool.add(hub); }
  let ropeMesh = null;
  function setRope(pts, r = 0.011) { if (ropeMesh) { hall.remove(ropeMesh); ropeMesh.geometry.dispose(); } const c = new THREE.CatmullRomCurve3(pts); const len = c.getLength(); ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(c, Math.min(800, Math.max(30, Math.round(len * 6))), r, 8), ropeM); ropeM.map.repeat.set(1, len * 4); ropeMesh.castShadow = true; hall.add(ropeMesh); return ropeMesh; }
  // the knot: a fat little turk's-head on the rung, the rope's end hanging off it
  const knot = new THREE.Group(); { const kc = new THREE.TorusKnotGeometry(0.035, 0.012, 96, 10, 2, 3); const k = new THREE.Mesh(kc, ropeM); knot.add(k); const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, 0), V(0.02, -0.12, 0.02), V(0.05, -0.3, 0.0)]), 20, 0.011, 8), ropeM); knot.add(tail); }
  knot.position.set(LADDER.x + 0.12, -124.0, LADDER.z); hall.add(knot);

  // ---- props on the deck: chairs, a bench, the wet-floor sign, a clock, an extinguisher; lamps
  const [sign, chair, bench, hlamp, wlamp, clock, ext] = await Promise.all(["WetFloorSign_01", "plastic_monobloc_chair_01", "painted_wooden_bench", "hanging_industrial_lamp", "industrial_wall_lamp", "vintage_telephone_wall_clock", "korean_fire_extinguisher_01"].map((m) => model(m)));
  const props = new THREE.Group(); hall.add(props);
  sign.position.set(-PW / 2 - 1.2, 0, -PL / 2 + 3); sign.rotation.y = 0.5; props.add(sign);
  for (let i = 0; i < 6; i++) { const c = chair.clone(); c.position.set(PW / 2 + 2.3, 0, -8 + i * 2.4); c.rotation.y = -Math.PI / 2 + (R() - 0.5) * 0.3; props.add(c); }
  const b1 = bench.clone(); b1.position.set(-HX + 0.5, 0, 4); b1.rotation.y = Math.PI / 2; props.add(b1); const b2 = bench.clone(); b2.position.set(-HX + 0.5, 0, -4); b2.rotation.y = Math.PI / 2; props.add(b2);
  clock.position.set(0, 4.2, -HZ + 0.02); clock.scale.setScalar(2); props.add(clock); ext.position.set(-HX + 0.2, 0, -10); ext.rotation.y = Math.PI / 2; props.add(ext);
  const lamps = []; for (const z of [-10, 0, 10]) for (const x of [-4, 4]) { const l = hlamp.clone(); l.position.set(x, HH - 0.2, z); props.add(l); lamps.push(l); }
  const wl = []; for (const z of [-12, -4, 4, 12]) { const l = wlamp.clone(); l.position.set(-HX + 0.02, 3.2, z); l.rotation.y = Math.PI / 2; props.add(l); const p = new THREE.PointLight(0xffd8a8, 0, 10, 1.8); p.position.set(-HX + 0.4, 3.0, z); hall.add(p); wl.push(p); }
  // the exit sign over the doors (north wall), its green glow
  const exitC = canvas(512, 192), eg = exitC.getContext("2d"); eg.fillStyle = "#06240e"; eg.fillRect(0, 0, 512, 192); eg.fillStyle = "#3dff7a"; eg.font = "900 120px Inter, sans-serif"; eg.textAlign = "center"; eg.textBaseline = "middle"; eg.fillText("EXIT", 256, 100);
  const exitS = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: ctex(exitC), toneMapped: false })); exitS.position.set(-5, 3.2, HZ - 0.03); exitS.rotation.y = Math.PI; hall.add(exitS);
  const exitL = new THREE.PointLight(0x3dff7a, 2, 6, 2); exitL.position.set(-5, 3.0, HZ - 0.4); hall.add(exitL);
  const doors = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.3, 0.1), new THREE.MeshStandardMaterial({ color: 0x3a4048, roughness: 0.5, metalness: 0.6 })); doors.position.set(-5, 1.15, HZ - 0.05); hall.add(doors);

  // ---- the water (tonight): reflections and refraction, gently moving; the underside seen from below; the shaft's black water (later)
  const nm0 = normalCanvas(256, 10, 3), nm1 = normalCanvas(256, 22, 7);
  const water = new Water(new THREE.PlaneGeometry(PW, PL), { color: 0x9ee4ff, scale: 3, flowDirection: new THREE.Vector2(0.3, 1), textureWidth: 768, textureHeight: 1366, normalMap0: nm0, normalMap1: nm1, reflectivity: 0.06, flowSpeed: 0.01 });
  water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; water.userData.noAO = true; scene.add(water);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(PW + 0.2, PL + 0.2, 1, 1), new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, nm: { value: nm1 }, glow: { value: new THREE.Color(0x7ad8ff) }, k: { value: 1 } }, side: THREE.BackSide, transparent: true, depthWrite: false,
    vertexShader: "varying vec2 vUv; varying vec3 vW; void main() { vUv = uv; vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }",
    fragmentShader: `uniform float time, k; uniform sampler2D nm; uniform vec3 glow; varying vec2 vUv; varying vec3 vW;
      void main() { vec3 n = texture2D(nm, vUv * vec2(3.0, 7.5) + vec2(time * 0.02, time * 0.03)).xyz * 2.0 - 1.0; vec3 n2 = texture2D(nm, vUv * vec2(5.0, 12.0) - vec2(time * 0.03, -time * 0.01)).xyz * 2.0 - 1.0;
        vec3 V = normalize(cameraPosition - vW); float up = clamp(-V.y, 0.0, 1.0); float win = smoothstep(0.55, 0.8, up);   // Snell's window: bright overhead, a mirror toward the edges
        float rip = 0.5 + 0.5 * (n.x + n2.y); vec3 c = mix(glow * 0.12, glow * (0.5 + rip * 0.6), win);
        gl_FragColor = vec4(c * k, 0.92); }` }));
  under.rotation.x = -Math.PI / 2; under.position.y = WATER_Y - 0.002; under.userData.noAO = true; under.visible = false; scene.add(under);
  const blackWater = new THREE.Mesh(new THREE.PlaneGeometry(SW, SDz, 64, 64), new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.035, metalness: 0.0, clearcoat: 0, envMapIntensity: 0.05, normalMap: nm1, normalScale: new THREE.Vector2(0.06, 0.06) }));
  blackWater.rotation.x = -Math.PI / 2; blackWater.position.set(0, DEEP_Y - 0.02, (SH.z0 + SH.z1) / 2); blackWater.visible = false; scene.add(blackWater);
  { const p = blackWater.geometry.attributes.position; blackWater.userData.base = Float32Array.from(p.array); }

  // ---- underwater: drifting specks, light shafts from the surface lamps
  const NP = 1600, pp = new Float32Array(NP * 3), pSeed = Array.from({ length: NP }, () => [R(), R(), R()]);
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const specks = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.02, map: glowTex("200,230,240"), color: 0x9ac8d0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); specks.frustumCulled = false; specks.userData.noAO = true; scene.add(specks);
  // bubbles (spheres, instanced), driven by the shots
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, metalness: 0, transmission: 0.95, thickness: 0.002, ior: 1.0, transparent: true, opacity: 0.55, envMapIntensity: 2 }), 220); bub.frustumCulled = false; bub.userData.noAO = true; scene.add(bub);
  // her dive light: a narrow cone, and the beam through the water
  const dive = new THREE.SpotLight(0xf4fbff, 0, 30, 0.32, 0.45, 1.3); dive.castShadow = true; dive.shadow.mapSize.set(1024, 1024); dive.shadow.bias = -0.0005; scene.add(dive, dive.target);
  const diveBeam = beam(0xcfefff, 9, 1.6, 0.12); scene.add(diveBeam);
  // the shine of the "surface below": a bright rippling sheet far down the shaft
  const lowSurf = new THREE.Mesh(new THREE.PlaneGeometry(SW, SDz), new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, nm: { value: nm0 }, k: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time, k; uniform sampler2D nm; varying vec2 vUv; void main() { vec3 n = texture2D(nm, vUv * 2.0 + vec2(time * 0.04, time * 0.02)).xyz * 2.0 - 1.0; vec3 n2 = texture2D(nm, vUv * 3.7 - vec2(time * 0.03, time * 0.05)).xyz * 2.0 - 1.0;
      float r = 0.5 + 0.5 * (n.x * 0.6 + n2.y * 0.6); float e = smoothstep(0.0, 0.12, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y)));
      vec3 c = mix(vec3(0.55, 0.85, 1.0), vec3(1.0, 0.98, 0.9), r) * (1.6 + r) * k; gl_FragColor = vec4(c, (0.85 + 0.15 * e)); }` }));
  lowSurf.rotation.x = -Math.PI / 2; lowSurf.position.set(0, -215, (SH.z0 + SH.z1) / 2); lowSurf.userData.noAO = true; scene.add(lowSurf);
  const lowGlow = new THREE.PointLight(0xd0f0ff, 0, 60, 1.2); lowGlow.position.set(0, -212, (SH.z0 + SH.z1) / 2); scene.add(lowGlow);

  // ---- the ruin: leaves drifted on the dry tiles, debris, sun through the holes in the roof, dust in the beams
  const ruin = new THREE.Group(); ruin.visible = false; scene.add(ruin);
  const leafC = canvas(512, 128), lg = leafC.getContext("2d");   // four leaf shapes, autumn colours
  ["#8a5a2a", "#a8742e", "#6a4a2a", "#b08a3a"].forEach((col, i) => { lg.save(); lg.translate(64 + i * 128, 64); lg.fillStyle = col; lg.beginPath(); lg.moveTo(0, -56); lg.bezierCurveTo(40, -30, 44, 20, 0, 58); lg.bezierCurveTo(-44, 20, -40, -30, 0, -56); lg.fill();
    lg.strokeStyle = "rgba(40,24,10,.6)"; lg.lineWidth = 3; lg.beginPath(); lg.moveTo(0, -50); lg.lineTo(0, 56); lg.stroke(); for (let k = -3; k <= 3; k++) { lg.beginPath(); lg.moveTo(0, k * 12); lg.lineTo(k % 2 ? 24 : -24, k * 12 - 14); lg.stroke(); } lg.restore(); });
  const leafM = new THREE.MeshStandardMaterial({ map: ctex(leafC), alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
  const leafG = new THREE.PlaneGeometry(0.11, 0.11); leafG.rotateX(-Math.PI / 2);
  const NL = 2600, leaves = new THREE.InstancedMesh(leafG, leafM, NL); leaves.receiveShadow = true; ruin.add(leaves);
  { const uvA = new Float32Array(NL); const lm4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(1, 1, 1);
    const floorY = (x, z) => (Math.abs(x) < PW / 2 && Math.abs(z) < PL / 2) ? (z > SL0 ? SHALLOW_Y : z < SL1 ? DEEP_Y : lerp(DEEP_Y, SHALLOW_Y, (z - SL1) / (SL0 - SL1))) : 0;
    let n = 0; while (n < NL) { const cl = holes[n % 3], spread = n < 1800 ? 3.5 : 9; const x = clamp(cl[0] + 1.5 + (R() + R() - 1) * spread, -HX + 0.2, HX - 0.2), z = clamp(cl[1] + (R() + R() - 1) * spread, -HZ + 0.2, HZ - 0.2);
      if (z < SH.z1 + 0.05 && z > SH.z0 - 0.05 && x > SH.x0 - 0.05 && x < SH.x1 + 0.05) continue; if (Math.abs(Math.abs(x) - PW / 2) < 0.08 || Math.abs(Math.abs(z) - PL / 2) < 0.08) continue;
      q.setFromEuler(new THREE.Euler((R() - 0.5) * 0.5, R() * 6.3, (R() - 0.5) * 0.5)); const s0 = 0.7 + R() * 0.8; sc.set(s0, s0, s0); lm4.compose(V(x, floorY(x, z) + 0.01 + R() * 0.02, z), q, sc); leaves.setMatrixAt(n, lm4); n++; }
    leaves.computeBoundingSphere(); }
  // each leaf picks one of the four shapes: offset the UVs per instance
  leafM.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = vec2((vMapUv.x + floor(mod(float(gl_InstanceID) * 7.31, 4.0))) * 0.25, vMapUv.y);\n#endif"); };
  const debM = new THREE.MeshStandardMaterial({ color: 0x8a8682, roughness: 0.95 });
  for (let i = 0; i < 60; i++) { const g = new THREE.DodecahedronGeometry(0.05 + R() * 0.25, 0); const m = new THREE.Mesh(g, i % 3 ? debM : ruinWall); const hx = holes[i % 3]; m.position.set(hx[0] + (R() - 0.5) * 3, 0, hx[1] + (R() - 0.5) * 3); const inPool = Math.abs(m.position.x) < PW / 2 && Math.abs(m.position.z) < PL / 2; m.position.y = inPool ? (m.position.z < SL1 ? DEEP_Y : m.position.z > SL0 ? SHALLOW_Y : lerp(DEEP_Y, SHALLOW_Y, (m.position.z - SL1) / (SL0 - SL1))) + 0.04 : 0.05; if (inPool && m.position.z < SH.z1 && m.position.x > SH.x0 && m.position.x < SH.x1) continue; m.rotation.set(R() * 3, R() * 3, R() * 3); m.castShadow = m.receiveShadow = true; ruin.add(m); }
  const sun = new THREE.DirectionalLight(0xfff0d8, 0); sun.position.set(-6, 30, -4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 22, bottom: -22, near: 1, far: 80 }); sun.shadow.bias = -0.0004; scene.add(sun, sun.target);
  const sunBeams = holes.map(([x, z, w, d]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(w, d) * 0.42, Math.max(w, d) * 0.5, 14, 24, 1, true), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: "varying float vy; varying vec3 vN, vV; void main() { vy = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float k; varying float vy; varying vec3 vN, vV; void main() { float f = pow(abs(dot(vN, vV)), 2.0); gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * f * (0.25 + 0.75 * vy) * k, 1.0); }" }));
    b.position.set(x + 2.0, HH - 7, z + 1.3); b.rotation.set(-0.19, 0, 0.27); b.userData.noAO = true; ruin.add(b); return b; });
  const ND = 900, dp = new Float32Array(ND * 3), dSeed = Array.from({ length: ND }, () => [R(), R(), R()]); const dGeo = new THREE.BufferGeometry(); dGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dGeo, new THREE.PointsMaterial({ size: 0.018, map: glowTex("255,240,220"), color: 0xfff0d8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 })); dust.frustumCulled = false; dust.userData.noAO = true; ruin.add(dust);
  // grime: a water line and streaks down the dry pool walls
  // the missing poster: on the west wall by the deep end (its photo is drawn by the film)
  const posterC = canvas(768, 1024); const posterT = ctex(posterC);
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.83, 10, 10), new THREE.MeshStandardMaterial({ map: posterT, roughness: 0.8, transparent: true, alphaTest: 0.4 }));
  { const p = poster.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * 0.008 + Math.cos(p.getY(i) * 6) * 0.006 + Math.max(0, p.getY(i) - 0.3) * 0.06); poster.geometry.computeVertexNormals(); }
  poster.position.set(-HX + 0.02, 1.65, -PL / 2 - 1.4); poster.rotation.y = Math.PI / 2; poster.rotation.z = 0.04; poster.receiveShadow = true; ruin.add(poster);
  // wet prints on the dry deck: the film reveals them one by one
  const wetA = canvas(256, 320); { const src = hpC.getContext("2d").getImageData(0, 0, 256, 320).data, g = wetA.getContext("2d"), d = g.createImageData(256, 320); for (let i = 0; i < src.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = src[i + 3]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
  const wetM = new THREE.MeshPhysicalMaterial({ color: 0x0a0806, roughness: 0.32, clearcoat: 0, clearcoatRoughness: 0.15, transparent: true, opacity: 0.85, alphaMap: ctex(wetA, false), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, envMapIntensity: 0.45 });
  const prints = []; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.3), wetM.clone()); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); prints.push(m); }

  // ---- lights for tonight: the pool lamps glowing in the water, dim wall lamps, moonlight through the windows
  const moon = new THREE.DirectionalLight(0x8aa8e0, 0); moon.position.set(30, 18, 8); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 90 }); scene.add(moon);
  const hemi = new THREE.HemisphereLight(0x8aa0b8, 0x203040, 0); scene.add(hemi);
  const glowWater = new THREE.RectAreaLight(0x6ad0ff, 0, PW, PL); glowWater.position.set(0, WATER_Y + 0.05, 0); glowWater.lookAt(0, 10, 0); scene.add(glowWater);   // the lit water lighting the hall from below

  const tmpV = V(0, 0, 0), m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), skyCol = new THREE.Color(0xdfe6ea);   // an overcast sky through the holes
  const mats = { pool: [poolTile, ruinTile], deck: [deckTile, ruinDeck], wall: [wallM, ruinWall] };
  let era = "night";
  function setEra(e) { if (e === era) return; era = e; const k = e === "ruin" ? 1 : 0;
    hall.traverse((o) => { if (o.isMesh && o.userData.mat && mats[o.userData.mat]) o.material = mats[o.userData.mat][k]; });
    lanes.visible = !k; ceil.visible = !k; ruinCeil.visible = !!k; ruin.visible = !!k; lamps.forEach((l) => (l.visible = true)); }

  return {
    scene, camera, water, under, blackWater, reel, setRope, knot, LADDER, shaftLamps, shaftLights, depthMarks, halfway, hands, lowSurf, lowGlow, poster, posterC, posterT, prints, dive, diveBeam, bub, specks, surfLamps, sun, moon, sunBeams, exitL, wl, holes, setEra,
    bloom: { strength: 0.5, radius: 0.55, threshold: 0.82 },
    post: { ao: { intensity: 1, radius: 0.5 }, grade: { grain: 0.03, ca: 0.5, warm: 0.12 } },
    exposure: 1.0,
    // era: "night" (tonight: full, lit) | "ruin" (thirty years on, by day). lampsOn: how many shaft lamps (from the top of the lit run) are on
    update(t, opts = {}) {
      this._last = opts; const { era: e = "night", lampsOn = 0, lampFrom = 0, dive: dv = 0, surf = 0, poolLamps = 1, ripple = 0 } = opts;
      setEra(e);
      const camY = camera.position.y, inShaft = camera.position.x > SH.x0 - 0.2 && camera.position.x < SH.x1 + 0.2 && camera.position.z > SH.z0 - 0.2 && camera.position.z < SH.z1 + 0.2;
      const underwater = e === "night" ? camY < WATER_Y : camY < DEEP_Y - 0.02 && inShaft;
      const depthK = Math.exp(-Math.max(0, WATER_Y - camY) / 7);   // daylight-from-nowhere fades fast with depth: down there it's only her lamp and the pool lights
      if (e === "night") { nightH.apply(scene, underwater ? 0.1 * depthK : 0.16, underwater ? 0 : 0.12, 0.03); moon.intensity = 0.5; hemi.intensity = 0.06; sun.intensity = 0; } else { dayH.apply(scene, 0.75, 0, 0.02); scene.background = skyCol; moon.intensity = 0; hemi.intensity = 0.35; sun.intensity = 3.2; }
      // fog: none in the air at night (a little haze by day); underwater a deep teal that closes in fast
      if (underwater) { const deep = clamp((-camY - 4) / 40); fog.color.setRGB(lerp(0.02, 0.003, deep), lerp(0.09, 0.01, deep), lerp(0.11, 0.015, deep)); fog.density = lerp(0.075, 0.11, deep); }
      else if (e === "ruin") { fog.color.set(0x9a948a); fog.density = 0.012; } else { fog.color.set(0x05080c); fog.density = 0.006; }
      water.visible = e === "night" && !underwater; under.visible = e === "night" && underwater && camY > -40; under.material.uniforms.time.value = t;
      blackWater.visible = e === "ruin" && !underwater;
      surfLamps.forEach(({ m, l }) => { m.material.emissiveIntensity = e === "night" ? 6 * poolLamps : 0; l.intensity = e === "night" ? 7 * poolLamps : 0; });
      glowWater.intensity = e === "night" && !underwater ? 1.6 * poolLamps : 0;
      wl.forEach((p) => (p.intensity = e === "night" ? 1.2 : 0)); exitL.intensity = e === "night" ? 2 : 0;
      // the shaft lamps: which are on (from index lampFrom, lampsOn of them); the five nearest the camera are real lights
      shaftLamps.forEach((s, i) => { const on = e === "night" && i >= lampFrom && i < lampFrom + lampsOn ? 1 : 0; s.m.material.emissiveIntensity = on * 8; s.glow.material.opacity = on * 0.9; s.on = on; });
      const near = shaftLamps.filter((s) => s.on).sort((a, b) => Math.abs(a.y - camY) - Math.abs(b.y - camY)).slice(0, 5);
      shaftLights.forEach((l, i) => { const s = near[i]; if (s) { l.position.copy(s.m.position).add(V(s.m.position.x > 0 ? -0.5 : 0.5, 0, 0)); l.intensity = 5; } else l.intensity = 0; });
      // her light
      dive.intensity = dv * 45; diveBeam.visible = dv > 0 && underwater; diveBeam.material.uniforms.k.value = 0.05 * dv;
      lowSurf.material.uniforms.time.value = t; lowSurf.material.uniforms.k.value = surf; lowSurf.visible = surf > 0; lowGlow.intensity = surf * 500;
      // specks drift around the camera underwater
      specks.visible = underwater; if (underwater) { pSeed.forEach((s, i) => { pp[i * 3] = camera.position.x + (((s[0] * 8 + t * 0.03) % 8) - 4); pp[i * 3 + 1] = camera.position.y + (((s[1] * 8 + t * 0.05) % 8) - 4); pp[i * 3 + 2] = camera.position.z + (((s[2] * 8 - t * 0.02) % 8) - 4); }); pGeo.attributes.position.needsUpdate = true; }
      // the black water: a slow swell, or rings spreading (ripple: 0..1 progress, from its middle)
      if (blackWater.visible) { const p = blackWater.geometry.attributes.position, b0 = blackWater.userData.base; for (let i = 0; i < p.count; i++) { const x = b0[i * 3], y = b0[i * 3 + 1], r = Math.hypot(x, y); const ring = ripple > 0 ? Math.sin(r * 9 - ripple * 30) * 0.012 * Math.exp(-Math.abs(r - ripple * 3.2) * 2.5) * (1 - ripple * 0.5) : 0; p.setZ(i, ring + Math.sin(x * 2 + t * 0.6) * Math.cos(y * 2.3 - t * 0.4) * 0.003); } p.needsUpdate = true; blackWater.geometry.computeVertexNormals(); }
      sunBeams.forEach((b) => (b.material.uniforms.k.value = e === "ruin" ? 0.16 : 0));
      if (e === "ruin") { dSeed.forEach((s, i) => { const h = holes[i % 3]; dp[i * 3] = h[0] + 2 * ((s[0] * 7 + t * 0.02) % 1 - 0.5) * 2 + 1.2; dp[i * 3 + 1] = DEEP_Y + ((s[1] * 11 + t * 0.03) % 11); dp[i * 3 + 2] = h[1] + 2 * ((s[2] * 5 - t * 0.015) % 1 - 0.5) * 2; }); dGeo.attributes.position.needsUpdate = true; }
      for (const l of [sun, moon, hemi, glowWater, dive, lowGlow, exitL, ...wl, ...shaftLights, ...surfLamps.map((x) => x.l)]) l.visible = l.intensity > 0;   // lights that are off cost nothing
    },
    // bubbles: a list of [position, radius]
    bubbles(list) { bub.count = Math.min(220, list.length); list.slice(0, 220).forEach(([p, r], i) => { m4.compose(p, q0, V(r, r * 0.85, r)); bub.setMatrixAt(i, m4); }); bub.instanceMatrix.needsUpdate = true; },
  };
}
