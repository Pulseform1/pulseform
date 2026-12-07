// The town of Bumbleton Bay: terrain, roads, collision (boxes and sloped decks in a spatial grid) and the district map.
// x runs west to east, z runs north to south. The warehouse is near the middle, the sea to the east.
// W.RZW: the east-west streets run west to here, so the far-west houses and Mansion Hill face a road
const W = {
  half: 300, water: -.6, cell: 16, grid: new Map(), boxes: [], decks: [], q: 0, dests: [], trees: [], chunks: new Map(),
  RX: [-240, -150, -60, 30, 120, 205], RZ: [-260, -180, -100, -10, 70, 150, 220, 285], RW: 12, RZW: -288, pondR: 19.3,
  BX: [-300, -240, -150, -60, 30, 120, 205], BZ: [-300, -260, -180, -100, -10, 70, 150, 220, 285, 300],
  spawn: { x: -16, z: 12 }, show: { x: -12, z: 16 }, dock: { x: -30, z: 30 }, board: { x: -6, z: 31 }, garage: { x: 14, z: 34 }, vspawn: { x: 12, z: 22 },
  anim: []
};
const SURF = { grass: 0, road: 1, walk: 2, sand: 3, water: 4, wood: 5, dirt: 6, pave: 7, path: 8 };
const SURF_NAME = ['grass', 'road', 'walk', 'sand', 'water', 'wood', 'dirt', 'pave', 'path'];

function terrainH(x, z) {
  let h = 0;
  // the town itself is flat, so buildings, cars and props all sit level on the ground; only the river, the pond, the
  // beach and the hills outside the town change height
  const rz = Math.abs(z + 50);
  if (x < 268) h -= 3.8 * smooth(15, 9, rz);
  const pd = Math.hypot((x + 14) * .8, z - 110);
  h -= 2.6 * smooth(20.5, 17.5, pd);
  if (x > 236) h -= (x - 236) * .045;
  const e = Math.max(-x - 288, z - 292, -z - 288, 0);
  if (e > 0) { const fade = smooth(250, 196, x); h += fade * (e * .32 + (Math.sin(x * .023) * Math.sin(z * .019) * 9 + 6) * smooth(0, 60, e)); }
  return Math.max(h, -7);
}

// spatial grid of colliders
const gkey = (ix, iz) => (ix + 512) * 2048 + (iz + 512);
function gridAdd(o, x0, x1, z0, z1) {
  const c = W.cell;
  for (let ix = Math.floor(x0 / c); ix <= Math.floor(x1 / c); ix++) for (let iz = Math.floor(z0 / c); iz <= Math.floor(z1 / c); iz++) {
    const k = gkey(ix, iz); let l = W.grid.get(k); if (!l) W.grid.set(k, l = []); l.push(o);
  }
}
function addBox(x0, x1, z0, z1, y0, y1, kind) {
  if (x0 > x1) [x0, x1] = [x1, x0]; if (z0 > z1) [z0, z1] = [z1, z0];
  const b = { t: 0, x0, x1, z0, z1, y0, y1, kind: kind || 'b', q: 0 };
  W.boxes.push(b); gridAdd(b, x0, x1, z0, z1); return b;
}
// a sloped (or flat) walkable slab along x or z: height goes from yA at a0 to yB at a1
function addDeck(axis, c, hw, a0, a1, yA, yB, th = .8, surf = 'road') {
  const d = { t: 1, axis, c, hw, a0, a1, yA, yB, th, surf, q: 0 };
  W.decks.push(d);
  if (axis === 'x') gridAdd(d, a0, a1, c - hw, c + hw); else gridAdd(d, c - hw, c + hw, a0, a1);
  return d;
}
function deckH(d, x, z) {
  const along = d.axis === 'x' ? x : z, cross = d.axis === 'x' ? z : x;
  if (Math.abs(cross - d.c) > d.hw || along < d.a0 || along > d.a1) return null;
  return lerp(d.yA, d.yB, (along - d.a0) / (d.a1 - d.a0));
}
const cellList = (x, z) => W.grid.get(gkey(Math.floor(x / W.cell), Math.floor(z / W.cell)));
// highest walkable surface under (x, z) that is not far above yRef
const GH = { surf: 0, deck: null };
function groundAt(x, z, yRef, step = .6) {
  let h = terrainH(x, z); GH.deck = null; GH.surf = -1;
  const l = cellList(x, z);
  if (l) for (const o of l) {
    if (o.t) { const dh = deckH(o, x, z); if (dh !== null && dh <= yRef + 1.1 && dh > h) { h = dh; GH.deck = o; GH.surf = SURF[o.surf]; } }
    else if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && o.y1 <= yRef + step && o.y1 > h) { h = o.y1; GH.deck = o; GH.surf = SURF.pave; }
  }
  return h;
}
function surfAt(x, z) {
  if (GH.surf >= 0) return GH.surf;
  const ix = Math.floor((x + 300) / 2), iz = Math.floor((z + 300) / 2);
  if (ix < 0 || iz < 0 || ix >= 300 || iz >= 300) return SURF.grass;
  return W.surf[iz * 300 + ix];
}
const isWater = (x, z, y) => y < W.water - .2 && terrainH(x, z) < W.water - .1;
// push a vertical cylinder (feet at y, height hgt) out of boxes. Returns the push normal and how much it moved.
const CC = { x: 0, z: 0, nx: 0, nz: 0, hit: false, box: null };
function collideCircle(x, z, r, y, hgt) {
  CC.hit = false; CC.nx = 0; CC.nz = 0; CC.box = null;
  const q = ++W.q, c = W.cell;
  for (let pass = 0; pass < 2; pass++) {
    for (let ix = Math.floor((x - r) / c); ix <= Math.floor((x + r) / c); ix++) for (let iz = Math.floor((z - r) / c); iz <= Math.floor((z + r) / c); iz++) {
      const l = W.grid.get(gkey(ix, iz)); if (!l) continue;
      for (const o of l) {
        if (o.t || (pass === 0 && o.q === q)) continue; o.q = q;
        if (y >= o.y1 - .45 || y + hgt <= o.y0) continue;
        const px = clamp(x, o.x0, o.x1), pz = clamp(z, o.z0, o.z1);
        let dx = x - px, dz = z - pz, d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 1e-5) {
          const pen = [x - o.x0, o.x1 - x, z - o.z0, o.z1 - z], m = Math.min(...pen), i = pen.indexOf(m);
          dx = i === 0 ? -1 : i === 1 ? 1 : 0; dz = i === 2 ? -1 : i === 3 ? 1 : 0;
          const push = m + r; x += dx * push; z += dz * push;
        } else { dx /= d; dz /= d; x += dx * (r - d); z += dz * (r - d); }
        CC.nx += dx; CC.nz += dz; CC.hit = true; CC.box = o;
      }
    }
  }
  const nl = Math.hypot(CC.nx, CC.nz); if (nl > 0) { CC.nx /= nl; CC.nz /= nl; }
  CC.x = x; CC.z = z;
  return CC;
}
// is the straight line from a to b blocked by a box? returns the fraction along the line (1 = clear)
function rayFrac(ax, ay, az, bx, by, bz) {
  const len = Math.hypot(bx - ax, by - ay, bz - az), n = Math.ceil(len / .8);
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = lerp(ax, bx, t), y = lerp(ay, by, t), z = lerp(az, bz, t);
    if (y < terrainH(x, z) + .3) return Math.max(0, (i - 1.5) / n);
    const l = cellList(x, z); if (!l) continue;
    for (const o of l) {
      if (o.t || o.kind === 'low') continue;
      if (o.kind === 'tree') { const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2; if (Math.abs(x - cx) < 2.3 && Math.abs(z - cz) < 2.3 && y > o.y1 - 1.6 && y < o.y1 + 2.4) return Math.max(0, (i - 1.5) / n); }
      if (x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && y > o.y0 && y < o.y1) return Math.max(0, (i - 1.5) / n);
    }
  }
  return 1;
}

// which district a point is in
function districtAt(x, z) {
  if (x > 207) return 'beach';
  if (z < -100) return x < -150 ? 'mansion' : 'downtown';
  if (z > 220) return 'industry';
  if (z < -10) { if (z < -50) return x < -150 ? 'mansion' : 'downtown'; return x < -60 ? 'homes' : x < 30 ? 'warehouse' : 'market'; }
  if (z < 70) return x < -60 ? 'homes' : x < 30 ? 'warehouse' : 'market';
  if (z < 150) return x < -60 ? 'homes' : x < 120 ? 'park' : 'homes';
  return x < -240 ? 'homes' : x < -60 ? 'build' : x < 120 ? 'park' : 'homes';
}
const onRoadX = (x, z, pad = 0) => { for (const rx of W.RX) if (Math.abs(x - rx) < W.RW / 2 + pad && z > -266 - pad && z < 291 + pad) return rx; return null; };
const onRoadZ = (x, z, pad = 0) => { for (const rz of W.RZ) if (Math.abs(z - rz) < W.RW / 2 + pad && x > W.RZW - pad && x < 211 + pad) return rz; return null; };
const inRiver = z => Math.abs(z + 50) < 15;

// a 2 m surface grid for footsteps, grass placement, slipping and the map
function buildSurfaceGrid() {
  const s = W.surf = new Uint8Array(300 * 300);
  for (let iz = 0; iz < 300; iz++) for (let ix = 0; ix < 300; ix++) {
    const x = ix * 2 - 299, z = iz * 2 - 299, h = terrainH(x, z);
    let v = SURF.grass;
    const d = districtAt(x, z);
    if (d === 'beach' && x > 222) v = SURF.sand;
    if (d === 'build' && x > -240) v = SURF.dirt;
    if (d === 'industry' || d === 'downtown') v = SURF.pave;
    if (d === 'warehouse' && z > -4) v = SURF.pave;
    if (onRoadX(x, z, 2.6) !== null || onRoadZ(x, z, 2.6) !== null) v = SURF.walk;
    if ((onRoadX(x, z) !== null || onRoadZ(x, z) !== null) && !(inRiver(z) && onRoadX(x, z) === null)) v = SURF.road;
    if (h < W.water - .05) v = SURF.water;
    s[iz * 300 + ix] = v;
  }
}
function markSurf(x0, x1, z0, z1, v) {
  for (let z = Math.max(-299, z0); z <= Math.min(299, z1); z += 2) for (let x = Math.max(-299, x0); x <= Math.min(299, x1); x += 2) {
    const ix = Math.floor((x + 300) / 2), iz = Math.floor((z + 300) / 2); W.surf[iz * 300 + ix] = v;
  }
}

// chunked builders: static geometry is merged per 100 m chunk and per material, so the camera only draws nearby chunks
const CHUNK = 100;
function chunkOf(x, z, kind) {
  const ix = Math.floor(x / CHUNK), iz = Math.floor(z / CHUNK), k = ix + ',' + iz;
  let c = W.chunks.get(k);
  if (!c) W.chunks.set(k, c = { ix, iz, cx: (ix + .5) * CHUNK, cz: (iz + .5) * CHUNK, b: {} });
  return c.b[kind] || (c.b[kind] = new Builder());
}
// add a part to the chunk at its position: kind is plain, office, home, detail, road or sign
function put(kind, geo, m, color, uv) { const e = m.elements; chunkOf(e[12], e[14], kind).add(geo, m, color, uv); }

// terrain meshes: a detailed inner square and a coarse ring of hills around it
function buildTerrain() {
  const n = 120, size = 600, g = new T.PlaneGeometry(size, size, n, n); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = new Float32Array(p.count * 3), c = new T.Color();
  const pal = { grass: new T.Color(0x8fd16a), grass2: new T.Color(0x7cc45c), sand: new T.Color(0xffe2a0), wet: new T.Color(0xd9c088), dirt: new T.Color(0xc99a62), pave: new T.Color(0xc9c4ba), bank: new T.Color(0x9cc070), park: new T.Color(0x86d86a), mans: new T.Color(0x9ad877), kerb: new T.Color(0xbab3a6) };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = terrainH(x, z); p.setY(i, h);
    const d = districtAt(x, z), nz = hash2(Math.floor(x / 6), Math.floor(z / 6));
    if (h < W.water + .4) c.copy(x > 200 ? pal.wet : pal.bank);
    else if (d === 'beach' && x > 221) c.copy(pal.sand);
    else if (d === 'build' && x > -240) c.copy(pal.dirt);
    else if (d === 'industry' || d === 'downtown') c.copy(pal.pave);
    else if (d === 'park') c.copy(pal.park);
    else if (d === 'mansion') c.copy(pal.mans);
    else c.copy(nz > .5 ? pal.grass : pal.grass2);
    if (Math.abs(x) > 296 || Math.abs(z) > 296) c.copy(pal.grass2);
    if (h >= W.water + .4 && (onRoadX(x, z, 3) !== null || onRoadZ(x, z, 3) !== null)) c.copy(pal.kerb);
    c.offsetHSL(0, 0, (nz - .5) * .04);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(cols, 3)); g.computeVertexNormals();
  const mat = M({ vc: true, rough: .95 });
  const m = new T.Mesh(g, mat); m.receiveShadow = true; G.scene.add(m);
  // outer ring
  const step = 25, R = 900, verts = [], colA = [], idx = [], cn = (2 * R) / step + 1, keep = new Int32Array(cn * cn).fill(-1);
  const outer = (x, z) => Math.abs(x) >= 300 || Math.abs(z) >= 300;
  for (let iz = 0; iz < cn; iz++) for (let ix = 0; ix < cn; ix++) {
    const x = -R + ix * step, z = -R + iz * step; keep[iz * cn + ix] = verts.length / 3;
    const xx = clamp(x, -900, 900), h = outer(x, z) ? terrainH(xx, z) : -9;
    verts.push(x, h, z);
    c.set(x > 240 ? 0xe9d39a : 0x7cc45c).offsetHSL(0, 0, (hash2(ix, iz) - .5) * .06); if (h > 30) c.lerp(pal.grass, .3);
    colA.push(c.r, c.g, c.b);
  }
  for (let iz = 0; iz < cn - 1; iz++) for (let ix = 0; ix < cn - 1; ix++) {
    const x0 = -R + ix * step, z0 = -R + iz * step;
    if (x0 >= -300 && x0 + step <= 300 && z0 >= -300 && z0 + step <= 300) continue;
    const a = keep[iz * cn + ix], b = keep[iz * cn + ix + 1], d = keep[(iz + 1) * cn + ix], e = keep[(iz + 1) * cn + ix + 1];
    idx.push(a, d, b, b, d, e);
  }
  const og = new T.BufferGeometry(); og.setAttribute('position', new T.Float32BufferAttribute(verts, 3)); og.setAttribute('color', new T.Float32BufferAttribute(colA, 3)); og.setIndex(idx); og.computeVertexNormals();
  G.scene.add(new T.Mesh(og, mat));
  // water: river and sea share one animated material
  const wm = waterMaterial(0x2b8fd6, 0x6fd6f0);
  const sea = new T.Mesh(new T.PlaneGeometry(1400, 1800, 70, 90).rotateX(-Math.PI / 2), wm); sea.position.set(236 + 700, W.water, 0); G.scene.add(sea);
  const riv = new T.Mesh(new T.PlaneGeometry(560, 30, 112, 6).rotateX(-Math.PI / 2), wm); riv.position.set(-12, W.water, -50); G.scene.add(riv);
  // the pond: a smooth oval exactly inside its stone rim (the bank drops steeply under the stones, so no jagged shoreline shows)
  const pond = new T.Mesh(new T.CircleGeometry(W.pondR, 96).rotateX(-Math.PI / 2), wm); pond.position.set(-14, W.water + .25, 110); pond.scale.set(1.25, 1, 1); G.scene.add(pond);
  G.water = [sea, riv, pond];
}

// the height of the drawn terrain mesh (5 m triangles) at a point, so flat things laid on the ground never sink into it
function meshH(x, z) {
  const c = 5, gx = (x + 300) / c, gz = (z + 300) / c, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
  if (ix < 0 || iz < 0 || ix >= 120 || iz >= 120) return terrainH(x, z);
  const h = (i, k) => terrainH(i * c - 300, k * c - 300), a = h(ix, iz), b = h(ix + 1, iz), d = h(ix, iz + 1), e = h(ix + 1, iz + 1);
  return Math.max(lerp(lerp(a, b, fx), lerp(d, e, fx), fz), fx + fz < 1 ? a + (b - a) * fx + (d - a) * fz : e + (d - e) * (1 - fx) + (b - e) * (1 - fz));
}
const roadY = (x, z) => Math.max(terrainH(x, z), meshH(x, z)) + .02;
// roads, sidewalks, markings and bridges
function buildRoads() {
  const RW = W.RW, hw = RW / 2, asph = 0x5a6078, walk = 0xc9c3b6, curb = 0xbab3a6, line = 0xffd23f, white = 0xffffff;
  const box = roundedBox(1, 1, 1, .02, 1), flat = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  // continuous ribbons (no seams between pieces) that follow the ground across their width and never dip under the terrain mesh
  const strip = (x0, z0, x1, z1, w, y, col, kind = 'road') => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(len / 2.5)), ux = (x1 - x0) / len, uz = (z1 - z0) / len, sx = uz * w / 2, sz = -ux * w / 2;
    for (let s0 = 0; s0 < n; s0 += 10) {
      const s1 = Math.min(n, s0 + 10), tm = (s0 + s1) / 2 / n, cx = lerp(x0, x1, tm), cz = lerp(z0, z1, tm), cy = roadY(cx, cz);
      const pos = [], idx = [];
      for (let i = s0; i <= s1; i++) {
        const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t);
        for (const k of [-1, 1]) { const vx = x + sx * k, vz = z + sz * k; pos.push(vx - cx, roadY(vx, vz) + y - cy, vz - cz); }
        if (i > s0) { const b = (i - s0) * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const q = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = q; } g.setIndex(idx); g.computeVertexNormals(); }
      put(kind, g, mtx(cx, cy, cz), col);
    }
  };
  // sidewalks stop at the crossing roads instead of running across them
  const gaps = (a, b, cross) => { const out = []; let c = a; for (const r of cross.filter(r => r - hw > a && r + hw < b).sort((m, n) => m - n)) { if (r - hw - c > .5) out.push([c, r - hw]); c = r + hw; } if (b - c > .5) out.push([c, b]); return out; };
  // N-S roads (skip the river; bridges cover it)
  for (const x of W.RX) {
    const segs = [[-266, -66], [-34, 291]];
    for (const [a, b] of segs) {
      strip(x, a, x, b, RW + 5.6, .025, curb);
      strip(x, a, x, b, RW, .06, asph);
      for (const [c, d] of gaps(a, b, W.RZ)) for (const s of [-1, 1]) strip(x + s * (hw + 1.3), c, x + s * (hw + 1.3), d, 2.6, .16, walk);
      for (let z = a + 4; z < b - 4; z += 8) {
        if (W.RZ.some(rz => Math.abs(z - rz) < 9)) continue;
        put('road', flat, mtx(x, roadY(x, z) + .09, z, 0, .25, 1, 3.4), line);
      }
    }
  }
  for (const z of W.RZ) {
    strip(W.RZW, z, 211, z, RW + 5.6, .025, curb);
    strip(W.RZW, z, 211, z, RW, .065, asph);
    for (const [c, d] of gaps(W.RZW, 211, W.RX)) for (const s of [-1, 1]) strip(c, z + s * (hw + 1.3), d, z + s * (hw + 1.3), 2.6, .165, walk);
    for (let x = W.RZW + 4; x < 208; x += 8) {
      if (W.RX.some(rx => Math.abs(x - rx) < 9)) continue;
      put('road', flat, mtx(x, roadY(x, z) + .095, z, Math.PI / 2, .25, 1, 3.4), line);
    }
  }
  // crosswalks
  for (const x of W.RX) for (const z of W.RZ) {
    for (const [dx, dz, rot] of [[0, -hw - 3, 0], [0, hw + 3, 0], [-hw - 3, 0, 1], [hw + 3, 0, 1]]) {
      for (let k = -2; k <= 2; k++) {
        const px = x + dx + (rot ? 0 : k * 2.2), pz = z + dz + (rot ? k * 2.2 : 0);
        put('road', flat, mtx(px, roadY(px, pz) + .1, pz, rot ? Math.PI / 2 : 0, 1.1, 1, 3.4), white);
      }
    }
  }
  // bridges: each N-S road crosses the river on a humped deck
  for (const x of W.RX) {
    addDeck('z', x, hw + 1.5, -70, -50, .05, 1.1, 1.2, 'road');
    addDeck('z', x, hw + 1.5, -50, -30, 1.1, .05, 1.2, 'road');
    for (const [a0, a1, y0, y1] of [[-70, -50, .05, 1.1], [-50, -30, 1.1, .05]]) {
      const len = a1 - a0, pitch = Math.atan2(y0 - y1, len), mz = (a0 + a1) / 2, my = (y0 + y1) / 2;
      put('plain', box, mtx(x, my - .45, mz, 0, RW + 3, .9, len + .3, pitch), 0xd9cdb5);
      put('road', flat, mtx(x, my + .06, mz, 0, RW, 1, len + .2, pitch), asph);
      for (const s of [-1, 1]) put('plain', box, mtx(x + s * (hw + 1.1), my + .55, mz, 0, .5, 1.1, len, pitch), 0xff8a1f);
    }
    for (const s of [-1, 1]) {
      addBox(x + s * (hw + .85) - .25, x + s * (hw + .85) + .25, -70, -30, -4, 1.6, 'low');
      const arch = torusGeo(9, .9, Math.PI);
      put('plain', arch, mtx(x + s * (hw + 1.1), -3.2, -50, Math.PI / 2, 1, .75, 1), 0xffffff);
    }
  }
  // the elevated highway along the south edge
  const HZ = 250, HY = 8, hww = 7.5;
  addDeck('x', HZ, hww, -232, -180, .05, HY, 1.4, 'road');
  addDeck('x', HZ, hww, -180, 150, HY, HY, 1.4, 'road');
  addDeck('x', HZ, hww, 150, 202, HY, .05, 1.4, 'road');
  W.hwy = { z: HZ, y: HY };
  for (const [a0, a1, y0, y1] of [[-232, -180, .05, HY], [-180, 150, HY, HY], [150, 202, HY, .05]]) {
    const n = Math.ceil((a1 - a0) / 30);
    for (let i = 0; i < n; i++) {
      const xa = lerp(a0, a1, i / n), xb = lerp(a0, a1, (i + 1) / n), ya = lerp(y0, y1, i / n), yb = lerp(y0, y1, (i + 1) / n), len = xb - xa, pitch = Math.atan2(yb - ya, len);
      const m = mtx((xa + xb) / 2, (ya + yb) / 2 - .7, HZ, Math.PI / 2, hww * 2 + 1, 1.4, len + .1, -pitch);
      put('plain', box, m, 0xe6dfd0);
      put('road', flat, mtx((xa + xb) / 2, (ya + yb) / 2 + .03, HZ, Math.PI / 2, hww * 2 - .4, 1, len + .1, -pitch), asph);
      for (const s of [-1, 1]) put('plain', box, mtx((xa + xb) / 2, (ya + yb) / 2 + .5, HZ + s * (hww - .2), Math.PI / 2, .45, 1, len + .1, -pitch), 0x3aa0ff);
      for (let k = 0; k < 4; k++) { const xx = lerp(xa, xb, (k + .5) / 4); put('road', flat, mtx(xx, lerp(ya, yb, (k + .5) / 4) + .06, HZ, Math.PI / 2, .25, 1, 3.4, 0, 0), line); }
    }
  }
  for (const s of [-1, 1]) addBox(-180, 150, HZ + s * (hww - .2) - .25, HZ + s * (hww - .2) + .25, HY, HY + 1.1, 'low');
  for (let x = -170; x <= 145; x += 30) {
    if (W.RX.some(rx => Math.abs(x - rx) < 10)) continue;
    put('plain', cylGeo(12), mtx(x, HY / 2 - .7, HZ, 0, 1.6, HY - .6, 1.6), 0xd8d0c0);
    addBox(x - 1.4, x + 1.4, HZ - 1.4, HZ + 1.4, -1, HY - 1.4, 'b');
  }
  strip(-246, HZ, -230, HZ, RW, .05, asph);
  // the pier: a long wooden deck into the sea
  addDeck('x', 0, 4, 222, 335, .6, .6, .6, 'wood');
}
