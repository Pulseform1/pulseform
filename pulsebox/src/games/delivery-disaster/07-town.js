// Town builder: every district's buildings, landmarks, trees, props and delivery destinations.
const PAL = {
  house: ['#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff', '#ffadad', '#fff1e6', '#d8f3dc', '#ffe5ec', '#cde7ff'],
  roof: ['#e76f51', '#2a9d8f', '#e9a03b', '#f4845f', '#6d6875', '#457b9d', '#c8553d', '#7b5cff', '#3d405b'],
  tower: ['#9bd0ff', '#b8f2e6', '#ffd6e0', '#c3b1e1', '#fef3c7', '#a7c7e7', '#f1c0e8', '#cfbaf0', '#90dbf4', '#ffcfa8'],
  shop: ['#ff9f80', '#ffd166', '#06d6a0', '#7fc8f8', '#f78fb3', '#c5a3ff', '#ffb4a2', '#9ee493'],
  door: ['#7b5cff', '#ff6fae', '#22c3b4', '#3aa0ff', '#ff8a1f', '#e63946', '#2b2d42', '#6a994e']
};
const BX = new T.BoxGeometry(1, 1, 1), FLAT = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const PRISM = (() => { const g = new T.CylinderGeometry(1, 1, 1, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).translate(0, .5, 0).scale(1, 1 / 1.5, 1 / 1.732).toNonIndexed(); g.computeVertexNormals(); return g; })();
const rb = (w, h, d, r = .3) => { const q = v => Math.max(.2, Math.round(v * 4) / 4); return roundedBox(q(w), q(h), q(d), r, 1); };
// local-to-world helpers for a building facing direction ry (local +z is its front)
// Level a building site: sit on the highest ground under the footprint, with a plinth down to the lowest.
function siteBase(cx, cz, ry, w, d, col = 0xcbc2b0) {
  const c = Math.cos(ry), s = Math.sin(ry), g = (x, z) => Math.max(terrainH(x, z), meshH(x, z));
  let hi = g(cx, cz), lo = hi;
  for (const a of [-.5, -.25, 0, .25, .5]) for (const b of [-.5, -.25, 0, .25, .5]) { const lx = a * w, lz = b * d, h = g(cx + lx * c + lz * s, cz - lx * s + lz * c); hi = Math.max(hi, h); lo = Math.min(lo, h); }
  if (hi - lo > .12) put('plain', BX, mtx(cx, (hi + lo - .8) / 2, cz, ry, w + .7, hi - lo + .8, d + .7), col);
  return hi;
}
function frame(cx, cz, ry, base) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return {
    cx, cz, ry, base,
    x: (lx, lz) => cx + lx * c + lz * s, z: (lx, lz) => cz - lx * s + lz * c,
    m(lx, ly, lz, sx = 1, sy = 1, sz = 1, rx = 0, rot = 0) { return mtx(this.x(lx, lz), base + ly, this.z(lx, lz), ry + rot, sx, sy, sz, rx); },
    box(lx0, lx1, lz0, lz1, y0, y1, kind) {
      const xs = [this.x(lx0, lz0), this.x(lx1, lz1)], zs = [this.z(lx0, lz0), this.z(lx1, lz1)];
      return addBox(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), base + y0, base + y1, kind);
    }
  };
}
const SIGNS = { n: 0, canvas: null, ctx: null, tex: null };
function signSlot(text, bg, fg) {
  if (!SIGNS.canvas) { SIGNS.canvas = document.createElement('canvas'); SIGNS.canvas.width = 1024; SIGNS.canvas.height = 1024; SIGNS.ctx = SIGNS.canvas.getContext('2d'); }
  const i = SIGNS.n++ % 64, cx = (i % 4) * 256, cy = Math.floor(i / 4) * 64, g = SIGNS.ctx;
  g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(cx + 2, cy + 2, 252, 60, 18) : g.rect(cx + 2, cy + 2, 252, 60); g.fill();
  g.fillStyle = fg; g.font = '600 30px Fredoka, Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 30; while (g.measureText(text).width > 230 && fs > 14) { fs -= 2; g.font = `600 ${fs}px Fredoka, Trebuchet MS, sans-serif`; }
  g.fillText(text, cx + 128, cy + 33);
  const geo = new T.PlaneGeometry(1, 1), uv = geo.attributes.uv;
  const u0 = cx / 1024, u1 = (cx + 256) / 1024, v1 = 1 - cy / 1024, v0 = 1 - (cy + 64) / 1024;
  uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
  return geo;
}
// destinations: a door with an address and a customer name
const DROPR = rng(99);
function customerName() { return `${NAME_A[Math.floor(DROPR() * NAME_A.length)]} ${NAME_B[Math.floor(DROPR() * NAME_B.length)]}${NAME_C[Math.floor(DROPR() * NAME_C.length)]}`; }
function addressFor(x, z) {
  let bx = 1e9, ix = 0, bz = 1e9, iz = 0;
  W.RX.forEach((rx, i) => { if (Math.abs(x - rx) < bx) { bx = Math.abs(x - rx); ix = i; } });
  W.RZ.forEach((rz, i) => { if (Math.abs(z - rz) < bz) { bz = Math.abs(z - rz); iz = i; } });
  if (bx < bz) return `${Math.max(1, Math.round((z + 300) / 3)) * 2 + (x > W.RX[ix] ? 1 : 0)} ${STREETS_X[ix]}`;
  return `${Math.max(1, Math.round((x + 300) / 3)) * 2 + (z > W.RZ[iz] ? 1 : 0)} ${STREETS_Z[iz]}`;
}
function addDest(f, lx, lz, place, kind, extra) {
  const x = f.x(lx, lz), z = f.z(lx, lz);
  const d = Object.assign({ id: W.dests.length, x, z, y: groundAt(x, z, f.base + 4), yaw: f.ry, place, addr: addressFor(x, z), who: customerName(), dist: districtAt(x, z), kind: kind || 'door' }, extra || {});
  W.dests.push(d); return d;
}
// open ground kept free of trees: the jump ramps in Sunny Park and where they land
const TREE_FREE = [[44, 102, 164, 176], [44, 102, 194, 206]];
function tree(x, z, type, s, col) {
  const y = terrainH(x, z);
  if (y < W.water + .2 || TREE_FREE.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])) return;
  W.trees.push({ x, z, y, type, s: s || rand(.85, 1.25), c: col });
  if (type !== 3) addBox(x - .45, x + .45, z - .45, z + .45, y - 1, y + 4 * (s || 1), 'tree');
}
const blockList = [];
function forBlocks(fn) {
  for (let i = 0; i < W.BX.length; i++) for (let j = 0; j < W.BZ.length - 1; j++) {
    const x0 = W.BX[i], x1 = i + 1 < W.BX.length ? W.BX[i + 1] : 300, z0 = W.BZ[j], z1 = W.BZ[j + 1];
    fn({ x0: x0 + (i === 0 ? 4 : 9), x1: x1 - (x1 === 300 ? 4 : 9), z0: z0 + (j === 0 ? 4 : 9), z1: z1 - (z1 === 300 ? 4 : 9), cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 });
  }
}

// ---------- houses ----------
function house(cx, cz, ry, r) {
  const w = 9 + r() * 4, d = 8 + r() * 3, floors = r() < .45 ? 2 : 1, h = floors * 3.4 + .5, rh = 2.4 + r() * 1.2;
  const base = siteBase(cx, cz, ry, w + .4, d + .4), f = frame(cx, cz, ry, base), hm = houseStart();
  const col = PAL.house[Math.floor(r() * PAL.house.length)], roof = PAL.roof[Math.floor(r() * PAL.roof.length)], door = PAL.door[Math.floor(r() * PAL.door.length)];
  put('plain', BX, f.m(0, -.5, 0, w + .4, 1.4, d + .4), 0xd9d2c4);
  put('home', rb(w, h, d, .45), f.m(0, h / 2, 0), col, { tw: 2.7, th: 3.4, y0: base + .3 });
  put('plain', PRISM, f.m(0, h - .05, 0, w + 1.1, rh, d + 1.3), roof);
  if (r() < .6) put('plain', BX, f.m(w * .28, h + rh * .45, -d * .15, .9, 2.4, .9), 0xb5654a);
  put('plain', rb(1.5, 2.4, .35, .14), f.m(0, 1.4, d / 2), door);
  put('detail', sphereGeo(6), f.m(.45, 1.35, d / 2 + .2, .09, .09, .09), 0xffd23f);
  put('plain', BX, f.m(0, .15, d / 2 + .7, 2.6, .3, 1.4), 0xe8e1d3);
  put('plain', BX, f.m(0, h - .3, d / 2 + .6, 3, .25, 1.6, -.25), roof);
  const hb = f.box(-w / 2, w / 2, -d / 2, d / 2, -2, h + rh * .7);
  houseEnd(hm, { cx, cz, ry, w, d, h, rh, base, col, roof, door, box: hb });
  return { f, w, d, h, base };
}
function homeLot(cx, cz, ry, r, frontDist) {
  const hs = house(cx, cz, ry, r), f = hs.f;
  const fz = hs.d / 2 + frontDist;
  const path = 0xe6dccb;
  put('road', FLAT, f.m(0, .07, hs.d / 2 + frontDist / 2 + .6, 1.6, 1, frontDist), path);
  // picket fence along the front with a gap for the path
  const fenceCol = r() < .7 ? 0xffffff : 0xf3d9b1;
  for (const s of [-1, 1]) {
    const a = 1.4, b = 9.5, len = b - a, mid = s * (a + b) / 2;
    put('detail', BX, f.m(mid, .55, fz, len, .12, .1), fenceCol);
    put('detail', BX, f.m(mid, .9, fz, len, .12, .1), fenceCol);
    for (let k = 0; k <= 6; k++) put('detail', BX, f.m(s * (a + k * len / 6), .6, fz, .16, 1.2, .16), fenceCol);
    f.box(Math.min(s * a, s * b), Math.max(s * a, s * b), fz - .15, fz + .15, -.5, 1.1, 'low');
  }
  // mailbox
  put('detail', BX, f.m(2.2, .55, fz + .6, .12, 1.1, .12), 0x6b5a4a);
  put('detail', BX, f.m(2.2, 1.2, fz + .6, .45, .38, .7), PAL.door[Math.floor(r() * 8)]);
  if (r() < .8) tree(f.x(-6 + r() * 2, hs.d / 2 + 2.5), f.z(-6 + r() * 2, hs.d / 2 + 2.5), r() < .25 ? 4 : 0, .8 + r() * .4);
  if (r() < .5) tree(f.x(6, -hs.d / 2 - 3), f.z(6, -hs.d / 2 - 3), r() < .3 ? 1 : 0);
  for (let k = 0; k < 3; k++) if (r() < .6) tree(f.x(-hs.w / 2 - .8 + k * .9, hs.d / 2 + .9), f.z(-hs.w / 2 - .8 + k * .9, hs.d / 2 + .9), 3, .5 + r() * .3);
  addDest(f, 0, hs.d / 2 + 2.6, 'House', 'door');
}
function homesBlock(b, r) {
  const sides = [];
  const W2 = b.x1 - b.x0, D2 = b.z1 - b.z0;
  for (let x = b.x0 + 11; x <= b.x1 - 11; x += 21) { sides.push([x, b.z0 + 8, Math.PI]); if (D2 > 44) sides.push([x, b.z1 - 8, 0]); }
  if (W2 > 70 && D2 > 80) for (let z = b.z0 + 34; z <= b.z1 - 34; z += 21) { sides.push([b.x0 + 8, z, -Math.PI / 2]); sides.push([b.x1 - 8, z, Math.PI / 2]); }
  for (const [x, z, ry] of sides) homeLot(x, z, ry, r, 4.2);
  // backyard trees
  for (let k = 0; k < (W2 * D2) / 500; k++) tree(rand(b.x0 + 18, b.x1 - 18), rand(b.z0 + 20, b.z1 - 20), r() < .3 ? 1 : 0);
}

// ---------- shops and restaurants ----------
const ROOFPROPS = ['donut', 'cone', 'cup', 'pizza', 'burger', 'none'];
function roofProp(f, kind, y) {
  if (kind === 'donut') { put('plain', torusGeo(1.6, .75), f.m(0, y + 2.4, 0, 1, 1, 1, 0), 0xf3a6c8); put('plain', torusGeo(1.6, .82, Math.PI), f.m(0, y + 2.4, .06, 1.01, 1.01, 1.01, Math.PI), 0xc98b56); }
  if (kind === 'cone') { put('plain', coneGeo(12), f.m(0, y + 1.6, 0, 1.2, 3.2, 1.2, Math.PI), 0xe8b06a); put('plain', sphereGeo(10), f.m(0, y + 3.6, 0, 1.4, 1.2, 1.4), 0xffc6de); put('plain', sphereGeo(10), f.m(0, y + 4.6, 0, 1.05, 1, 1.05), 0x9be7c4); put('plain', sphereGeo(8), f.m(0, y + 5.5, 0, .35, .35, .35), 0xe63946); }
  if (kind === 'cup') { put('plain', cylGeo(14, 1.25), f.m(0, y + 1.5, 0, 1.4, 2.6, 1.4), 0xffffff); put('plain', torusGeo(.7, .2), f.m(1.6, y + 1.6, 0, 1, 1, 1, 0, Math.PI / 2), 0xffffff); put('plain', cylGeo(14), f.m(0, y + 2.75, 0, 1.6, .15, 1.6), 0x6b3e26); }
  if (kind === 'pizza') { put('plain', coneGeo(3), f.m(0, y + 2.2, 0, 2.6, .5, 1.8, Math.PI / 2), 0xffc94a); put('plain', sphereGeo(6), f.m(.4, y + 2.6, .2, .4, .2, .4), 0xd94b2b); put('plain', sphereGeo(6), f.m(-.6, y + 2.3, -.1, .35, .2, .35), 0xd94b2b); }
  if (kind === 'burger') { put('plain', sphereGeo(12), f.m(0, y + 2.6, 0, 2, 1.1, 2), 0xe0a050); put('plain', cylGeo(14), f.m(0, y + 1.9, 0, 2.05, .45, 2.05), 0x6b3e26); put('plain', cylGeo(14), f.m(0, y + 2.2, 0, 2.15, .15, 2.15), 0x6ab04c); put('plain', cylGeo(14), f.m(0, y + 1.5, 0, 1.95, .45, 1.95), 0xe0a050); }
}
function shop(cx, cz, ry, r, name, w) {
  const d = 12 + r() * 3, floors = 1 + Math.floor(r() * 3), h = 4.4 + (floors - 1) * 3.3, base = siteBase(cx, cz, ry, w, d), f = frame(cx, cz, ry, base);
  const col = PAL.shop[Math.floor(r() * PAL.shop.length)], aw = PAL.door[Math.floor(r() * 8)];
  put('plain', rb(w, 4.6, d, .3), f.m(0, 2.3, 0), col);
  if (floors > 1) put('home', rb(w - .3, h - 4.4, d - .3, .4), f.m(0, 4.4 + (h - 4.4) / 2, 0), new T.Color(col).lerp(new T.Color(0xffffff), .35).getHex(), { tw: 3, th: 3.3, y0: base + 4.4 });
  put('plain', rb(w * .62, 2.6, .3, .12), f.m(-w * .12, 1.7, d / 2), 0x5e86c9);
  put('plain', rb(1.6, 2.8, .4, .12), f.m(w * .33, 1.5, d / 2), 0x3d405b);
  const n = 7;
  for (let i = 0; i < n; i++) put('plain', BX, f.m(-w / 2 + (i + .5) * w / n, 3.6, d / 2 + 1, w / n + .05, .25, 2.2, .35), i % 2 ? 0xffffff : aw);
  const sg = signSlot(name, '#fffaf0', '#1d2347');
  put('sign', sg, f.m(0, 4.35, d / 2 + .27, Math.min(w - 1, 8), 1.6, 1));
  put('plain', BX, f.m(0, h + .2, 0, w + .4, .5, d + .4), 0xf3ede0);
  roofProp(f, ROOFPROPS[Math.floor(r() * ROOFPROPS.length)], h);
  f.box(-w / 2, w / 2, -d / 2, d / 2, -2, h + .5);
  // sidewalk tables
  if (r() < .5) for (const s of [-1, 1]) {
    const lx = s * w * .32, lz = d / 2 + 4.2;
    put('detail', cylGeo(10), f.m(lx, .75, lz, .6, .06, .6), 0xffffff); put('detail', BX, f.m(lx, .37, lz, .08, .75, .08), 0x777777);
    put('detail', coneGeo(10), f.m(lx, 2.4, lz, 1.5, .6, 1.5), aw); put('detail', BX, f.m(lx, 1.5, lz, .05, 1.8, .05), 0xffffff);
  }
  addDest(f, w * .33, d / 2 + 2.4, name, 'shop');
}
function marketBlock(b, r) {
  let i = Math.floor(r() * 16);
  const row = (z, ry) => { for (let x = b.x0 + 2; x < b.x1 - 10;) { const w = 14 + r() * 6; if (x + w > b.x1) break; shop(x + w / 2, z, ry, r, SHOP_NAMES[i++ % SHOP_NAMES.length], w); x += w + 2; } };
  if (b.z1 - b.z0 < 34) { row((b.z0 + b.z1) / 2, b.cz < -30 ? Math.PI : 0); return; }
  row(b.z0 + 8, Math.PI); row(b.z1 - 8, 0);
  for (let k = 0; k < 6; k++) tree(rand(b.x0 + 6, b.x1 - 6), rand(b.z0 + 20, b.z1 - 20), 0, .8);
}

// ---------- downtown towers ----------
function tower(cx, cz, w, d, h, r, name) {
  const base = siteBase(cx, cz, 0, w + .6, d + .6), f = frame(cx, cz, 0, base), col = PAL.tower[Math.floor(r() * PAL.tower.length)];
  const round = r() < .25;
  if (round) put('office', cylGeo(20), f.m(0, h / 2, 0, w / 2, h, w / 2), col, { tw: 3.4, th: 3.6, y0: base + 4 });
  else put('office', rb(w, h, d, 1.4), f.m(0, h / 2, 0), col, { tw: 3.4, th: 3.6, y0: base + 4 });
  put('plain', round ? cylGeo(20) : rb(w + .6, 4.4, d + .6, 1.2), round ? f.m(0, 2.2, 0, w / 2 + .3, 4.4, w / 2 + .3) : f.m(0, 2.2, 0), 0x4a5a8a);
  const tiers = r() < .6 ? 1 + Math.floor(r() * 2) : 0;
  let top = h;
  for (let t = 0; t < tiers; t++) { const s = .72 - t * .18, th = h * .12; put('office', rb(w * s, th, d * s, 1), f.m(0, top + th / 2, 0), new T.Color(col).offsetHSL(0, 0, .06).getHex(), { tw: 3.4, th: 3.6, y0: base }); top += th; }
  const crown = r();
  if (crown < .3) put('plain', sphereGeo(14), f.m(0, top, 0, w * .3, w * .3, w * .3), 0xffd23f);
  else if (crown < .6) { put('plain', BX, f.m(0, top + 4, 0, .3, 8, .3), 0xdddddd); put('plain', sphereGeo(6), f.m(0, top + 8, 0, .4, .4, .4), 0xff6fae); }
  else { put('plain', cylGeo(12), f.m(w * .2, top + 1.5, d * .2, 1.6, 3, 1.6), 0xb08a60); put('plain', rb(3, 1.2, 2, .3), f.m(-w * .2, top + .6, -d * .1), 0xcfd6e6); }
  // entrance canopy facing the nearest road
  const fz = d / 2;
  put('plain', rb(6, .4, 3, .15), f.m(0, 4.6, fz + 1.4), 0xffffff);
  f.box(-w / 2, w / 2, -d / 2, d / 2, -2, top);
  addDest(f, 0, fz + 2.6, name, 'tower');
}
const TOWER_NAMES = ['Sky Biscuit Tower', 'Glimmer Plaza', 'Tall Order Tower', 'Upward Heights', 'The Big Noodle', 'Cloudscraper One', 'Bumble Bank', 'Paperclip Partners', 'Starboard Suites', 'Lofty Labs', 'Sunbeam Center', 'Zigzag Tower', 'Ribbon Building', 'The Pencil', 'Gumdrop Offices', 'Tiptop Tower'];
function downtownBlock(b, r) {
  const W2 = b.x1 - b.x0, D2 = b.z1 - b.z0, nx = W2 > 60 ? 2 : 1, nz = D2 > 50 ? 2 : 1;
  const centre = 1 - Math.min(1, Math.hypot(b.cx + 20, b.cz + 180) / 180);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (r() < .12) { plaza(b.x0 + (i + .5) * W2 / nx, b.z0 + (j + .5) * D2 / nz); continue; }
    const w = Math.min(W2 / nx - 8, 16 + r() * 10), d = Math.min(D2 / nz - 8, 16 + r() * 10);
    const h = 26 + r() * 30 + centre * 45;
    tower(b.x0 + (i + .5) * W2 / nx, b.z0 + (j + .5) * D2 / nz + (j === nz - 1 ? 2 : -2), w, d, h, r, TOWER_NAMES[Math.floor(r() * TOWER_NAMES.length)]);
  }
}
function plaza(x, z) {
  const y = terrainH(x, z);
  put('road', FLAT, mtx(x, y + .07, z, 0, 22, 1, 22), 0xe6d8c0);
  put('plain', cylGeo(18), mtx(x, y + .4, z, 0, 4, .8, 4), 0xdcd3c3);
  put('plain', cylGeo(12), mtx(x, y + 1.4, z, 0, .5, 2, .5), 0xdcd3c3);
  addBox(x - 4, x + 4, z - 4, z + 4, y - 1, y + .8, 'low');
  W.anim.push({ t: 'fountain', x, y: y + 2.6, z });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; tree(x + Math.cos(a) * 8, z + Math.sin(a) * 8, 0, .7); }
}

// ---------- mansions ----------
const MANSION_NAMES = ['Gilded Gables', 'Velvet Manor', 'Chateau Chonk', 'Pinnacle Palace', 'Marble Mews', 'Swanky Acres', 'Lavish Lodge', 'Fancypants Hall'];
let mansionN = 0;
function mansion(cx, cz, ry, r) {
  const base = siteBase(cx, cz, ry, 30, 22), f = frame(cx, cz, ry, base), col = ['#fff1e6', '#ffe5ec', '#e8e3ff', '#fffbd6', '#e3fff4'][Math.floor(r() * 5)];
  const w = 24, d = 14, h = 8.5;
  put('plain', rb(w + 6, 4, d + 8, .3), f.m(0, -1.6, 0), 0xe9e1d0);
  put('home', rb(w, h, d, .5), f.m(0, h / 2 + .4, 0), col, { tw: 3.2, th: 4.2, y0: base });
  for (const s of [-1, 1]) put('home', rb(8, h + 3, 10, .5), f.m(s * (w / 2 + 2), (h + 3) / 2 + .4, -1), col, { tw: 3.2, th: 4.2, y0: base });
  for (const s of [-1, 1]) put('plain', coneGeo(12), f.m(s * (w / 2 + 2), h + 3 + 2.6, -1, 4.6, 4.2, 4.6), 0x6d5acf);
  put('plain', sphereGeo(16), f.m(0, h + .4, -1, 5, 4, 5), 0x9fd8ff);
  for (let k = -1.5; k <= 1.5; k++) put('plain', cylGeo(12), f.m(k * 2.6, 3.4, d / 2 + 2.2, .5, 6, .5), 0xffffff);
  put('plain', PRISM, f.m(0, 6.4, d / 2 + 2.2, 10, 2, 2.6), 0xffffff);
  put('plain', rb(2.4, 3.4, .4), f.m(0, 2.1, d / 2 + .1), 0x7a4a2a);
  put('plain', rb(10, .4, 4, .1), f.m(0, .55, d / 2 + 2.3), 0xf3ede0);
  // fountain, hedges and a pool
  put('plain', cylGeo(18), f.m(0, .5, d / 2 + 11, 3.5, 1, 3.5), 0xdcd3c3); put('plain', sphereGeo(10), f.m(0, 2, d / 2 + 11, .8, 1.4, .8), 0xffffff);
  W.anim.push({ t: 'fountain', x: f.x(0, d / 2 + 11), y: base + 3, z: f.z(0, d / 2 + 11) });
  for (const s of [-1, 1]) { put('plain', rb(16, 1.6, 1.4, .6), f.m(s * 13, .8, d / 2 + 16), 0x4f9b4a); f.box(s * 5, s * 21, d / 2 + 15.3, d / 2 + 16.7, -1, 1.6, 'low'); }
  for (const s of [-1, 1]) { put('plain', rb(1.6, 3, 1.6, .3), f.m(s * 4.5, 1.5, d / 2 + 16), 0xffffff); put('plain', sphereGeo(8), f.m(s * 4.5, 3.3, d / 2 + 16, .6, .6, .6), 0xffd23f); }
  put('plain', rb(12, .3, 7, .3), f.m(0, .1, -d / 2 - 7), 0xbfe9ff);
  const pool = new T.Mesh(new T.PlaneGeometry(11, 6).rotateX(-Math.PI / 2), G.water[0].material); pool.position.set(f.x(0, -d / 2 - 7), base + .32, f.z(0, -d / 2 - 7)); pool.rotation.y = ry; G.scene.add(pool);
  for (let k = 0; k < 6; k++) tree(f.x(rand(-16, 16), rand(d / 2 + 4, d / 2 + 13)) + (k % 2 ? 9 : -9), f.z(rand(-16, 16), d / 2 + 6), 3, .9);
  for (let k = 0; k < 4; k++) tree(f.x(-18 + k * 12, -d / 2 - 14), f.z(-18 + k * 12, -d / 2 - 14), k % 2 ? 1 : 4);
  f.box(-w / 2 - 6, w / 2 + 6, -d / 2 - 1, d / 2, -3, h + 3);
  addDest(f, 0, d / 2 + 4.4, MANSION_NAMES[mansionN++ % MANSION_NAMES.length], 'mansion');
}
function mansionBlock(b, r) {
  const W2 = b.x1 - b.x0, D2 = b.z1 - b.z0;
  if (W2 < 40 || D2 < 50) { for (let k = 0; k < 10; k++) tree(rand(b.x0, b.x1), rand(b.z0, b.z1), r() < .5 ? 1 : 0); return; }
  if (D2 > 70) { mansion(b.cx, b.z0 + 24, Math.PI, r); if (W2 > 60) mansion(b.cx, b.z1 - 22, 0, r); }
  else mansion(b.cx, b.cz, b.cz < -180 ? Math.PI : 0, r);
  for (let k = 0; k < 12; k++) tree(rand(b.x0 + 2, b.x1 - 2), rand(b.z0 + 2, b.z1 - 2) , r() < .5 ? 1 : 0);
}

// ---------- warehouse HQ (the spawn) ----------
function warehouseHQ() {
  const base = 0, f = frame(-24, 50, Math.PI, base);
  put('road', FLAT, mtx(-15, .06, 28, 0, 70, 1, 60), 0xa6a29a);
  for (let i = 0; i < 6; i++) put('road', FLAT, mtx(2 + i * 4, .08, 16, 0, .2, 1, 6), 0xffffff);
  // the main shed with a curved roof
  put('plain', rb(44, 10, 22, .6), mtx(-24, 5, 50), 0xff8a1f);
  put('plain', cylGeo(24, 1), mtx(-24, 9.6, 50, 0, 4, 44.4, 11.4, 0, Math.PI / 2), 0xdfe6f0);
  for (let i = 0; i < 9; i++) put('plain', torusGeo(11.4, .25, Math.PI), mtx(-45 + i * 5.25, 9.7, 50, Math.PI / 2, 1, .36, 1), 0xff8a1f);
  put('plain', rb(44.6, .8, 22.6, .3), mtx(-24, 9.8, 50), 0xffffff);
  for (let i = 0; i < 8; i++) put('plain', rb(3.2, 1.6, .3, .2), mtx(-42 + i * 5.2, 7.2, 38.9), 0x9fd8ff);
  for (let i = 0; i < 3; i++) { put('plain', rb(8, 6.5, .4, .2), mtx(-38 + i * 14, 3.3, 38.9), 0xdfe3ea); for (let k = 0; k < 6; k++) put('plain', BX, mtx(-38 + i * 14, .8 + k, 38.7, 0, 7.6, .08, .1), 0xb9bfcc); }
  addBox(-46, -2, 39, 61, -1, 14);
  // loading dock pad where packages appear
  put('plain', rb(10, .3, 7, .15), mtx(W.dock.x, .15, W.dock.z), 0xffd23f);
  for (let k = 0; k < 5; k++) put('road', FLAT, mtx(W.dock.x - 4 + k * 2, .32, W.dock.z, Math.PI / 4, .5, 1, 9), 0x1d2347);
  put('plain', rb(10, 1, 2.2, .3), mtx(W.dock.x, .5, W.dock.z + 5), 0x5a6078);
  for (let k = 0; k < 8; k++) put('detail', cylGeo(10), mtx(W.dock.x - 4.4 + k * 1.25, 1.05, W.dock.z + 5, 0, .28, 1.9, .28, 0, Math.PI / 2), 0xb9bfcc);
  addBox(W.dock.x - 5, W.dock.x + 5, W.dock.z + 4, W.dock.z + 6, -1, 1, 'low');
  // the job board kiosk
  const bx = W.board.x, bz = W.board.z;
  put('plain', rb(4.2, 3, .5, .2), mtx(bx, 2.5, bz), 0x22c3b4); put('plain', BX, mtx(bx - 1.6, .7, bz, 0, .3, 1.4, .3), 0x1d2347); put('plain', BX, mtx(bx + 1.6, .7, bz, 0, .3, 1.4, .3), 0x1d2347);
  put('sign', signSlot('JOB BOARD', '#ffd23f', '#1d2347'), mtx(bx, 4.4, bz + .05, 0, 4, 1, 1));
  for (let k = 0; k < 6; k++) put('detail', BX, mtx(bx - 1.4 + (k % 3) * 1.4, 2.1 + Math.floor(k / 3) * 1, bz - .28, 0, 1.1, .7, .05), [0xffffff, 0xfff1a8, 0xffc6de][k % 3]);
  addBox(bx - 2.1, bx + 2.1, bz - .4, bz + .4, -1, 4, 'b');
  // garage
  put('plain', rb(16, 7, 14, .5), mtx(14, 3.5, 50), 0x3aa0ff);
  put('plain', rb(10, 5.4, .4, .2), mtx(14, 2.8, 42.9), 0xdfe3ea);
  put('sign', signSlot('GARAGE', '#1d2347', '#ffffff'), mtx(14, 6.2, 42.85, 0, 6, 1.5, 1));
  addBox(6, 22, 43, 57, -1, 7.5);
  put('plain', rb(7, .2, 7, .1), mtx(W.garage.x, .12, W.garage.z), 0x3aa0ff);
  // stacked crates, pallets and a parked forklift
  for (let k = 0; k < 7; k++) { const x = -48 + (k % 3) * 1.4, z = 18 + Math.floor(k / 3) * 1.4; put('plain', rb(1.3, 1.3, 1.3, .12), mtx(x, .65 + (k > 5 ? 1.3 : 0), z, k * .3), 0xc9915a); }
  addBox(-49, -44, 17, 22, -1, 2.6, 'low');
  put('plain', rb(2, 1.4, 3, .3), mtx(-40, 1.1, 14), 0xffd23f); put('plain', BX, mtx(-40, 2.6, 15.3, 0, 1.8, 3, .15), 0x1d2347); put('plain', BX, mtx(-40, .3, 16.6, 0, 1.2, .1, 1.6), 0x777777);
  addBox(-41.2, -38.8, 12.5, 17.5, -1, 2.5, 'low');
  // the company sign on the roof uses its own texture so it can show the player's company name
  const st = canvasTex(512, 128, () => {});
  W.coSign = { tex: st, draw() { const c = st.image, g = c.getContext('2d'); g.clearRect(0, 0, 512, 128); g.fillStyle = '#fffaf0'; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 504, 120, 30) : g.rect(4, 4, 504, 120); g.fill(); g.fillStyle = '#ff8a1f'; g.font = '700 60px Fredoka, Trebuchet MS, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 60; const txt = (S.co || COMPANY_DEFAULT).toUpperCase(); while (g.measureText(txt).width > 470 && fs > 24) { fs -= 4; g.font = `700 ${fs}px Fredoka, sans-serif`; } g.fillText(txt, 256, 66); st.needsUpdate = true; } };
  W.coSign.draw();
  const sm = new T.Mesh(new T.PlaneGeometry(22, 5.5), new T.MeshBasicMaterial({ map: st, transparent: true, fog: true }));
  sm.position.set(-24, 18, 38.6); sm.rotation.y = 0; G.scene.add(sm);
  put('plain', BX, mtx(-32, 15.5, 39, 0, .4, 3, .4), 0x1d2347); put('plain', BX, mtx(-16, 15.5, 39, 0, .4, 3, .4), 0x1d2347);
  // fence with gaps
  for (const [x0, x1, z0, z1] of [[-53, -40, -2, -1.6], [-28, 24, -2, -1.6], [-53, -52.6, -2, 62], [23.6, 24, -2, 30]]) { put('detail', BX, mtx((x0 + x1) / 2, .7, (z0 + z1) / 2, 0, x1 - x0, 1.4, z1 - z0), 0x9aa4b8); addBox(x0, x1, z0, z1, -1, 1.4, 'low'); }
  markSurf(-52, 22, -2, 62, SURF.pave);
}

// ---------- construction site ----------
function constructionSite() {
  const ox = -120, oz = 180, base = terrainH(ox, oz);
  // the dirt lot stops at the sidewalks instead of covering the roads that cross it
  for (const [x0, x1] of [[-231.4, -158.6], [-141.4, -68.6]]) put('road', FLAT, mtx((x0 + x1) / 2, terrainH((x0 + x1) / 2, 185) + .06, 185, 0, x1 - x0, 1, 211.4 - 158.6), 0xc99a62);
  // an unfinished building: walkable floors linked by ramps, delivery spot on top
  const fl = [0, 4.5, 9, 13.5], rampZ = [0, oz + 6.5, oz + 2.5];
  const slab = (x0, x1, z0, z1, y) => { put('plain', rb(x1 - x0, .5, z1 - z0, .1), mtx((x0 + x1) / 2, y, (z0 + z1) / 2), 0xb9b4aa); addBox(x0, x1, z0, z1, y - .5, y + .25, 'b'); };
  for (let i = 1; i < fl.length; i++) {
    const y = base + fl[i], hz = rampZ[i - 1];
    if (!hz) { slab(ox - 13, ox + 13, oz - 10, oz + 10, y); continue; }
    slab(ox - 13, ox + 13, oz - 10, hz - 1.5, y); slab(ox - 13, ox + 13, hz + 1.5, oz + 10, y);
    slab(ox - 13, ox - 12, hz - 1.5, hz + 1.5, y); slab(ox + 6, ox + 13, hz - 1.5, hz + 1.5, y);
  }
  for (const sx of [-12, -4, 4, 12]) for (const sz of [-9, 9]) { put('plain', BX, mtx(ox + sx, base + 7, oz + sz, 0, .8, 14, .8), 0x9aa0aa); addBox(ox + sx - .4, ox + sx + .4, oz + sz - .4, oz + sz + .4, base - 1, base + 13.5, 'b'); }
  // ramps: ground to floor 1 outside the east side, then floor to floor inside, each through a gap in the slab above
  addDeck('z', ox + 16.5, 2, oz - 26, oz - 6, base + .05, base + fl[1] + .25, .6, 'wood');
  put('plain', rb(4, .4, 20.5, .1), mtx(ox + 16.5, base + 2.3, oz - 16, 0, 1, 1, 1, Math.atan2(-(fl[1] + .25), 20)), 0xe0a050);
  slab(ox + 12.5, ox + 18.5, oz - 6, oz - 3, base + fl[1]);
  for (let i = 1; i < 3; i++) {
    const x0 = ox - 12, x1 = ox + 6, rz = rampZ[i], y0 = base + fl[i] + .25, y1 = base + fl[i + 1] + .25;
    addDeck('x', rz, 1.5, x0, x1, i % 2 ? y0 : y1, i % 2 ? y1 : y0, .5, 'wood');
    put('plain', rb(18.5, .3, 3, .1), mtx((x0 + x1) / 2, (y0 + y1) / 2, rz, 0, 1, 1, 1, 0, Math.atan2(i % 2 ? (y1 - y0) : (y0 - y1), 18)), 0xe0a050);
  }
  for (let k = 0; k < 14; k++) put('detail', BX, mtx(ox - 13 + k * 2, base + fl[3] + .8, oz - 10, 0, .12, 1.2, .12), 0xffd23f);
  put('detail', BX, mtx(ox, base + fl[3] + 1.3, oz - 10, 0, 26, .12, .12), 0xffd23f);
  addDest(frame(ox, oz, 0, base + fl[3] + .25), 6, -3, 'Rooftop crew', 'roof', { y: base + fl[3] + .25, special: 'Rooftop drop: carry it up the ramps to the top floor' });
  // tower crane (its jib turns, see W.anim)
  const cx = ox - 22, cz = oz - 6, cb = terrainH(cx, cz);
  for (let k = 0; k < 9; k++) put('plain', BX, mtx(cx, cb + 2 + k * 3.4, cz, 0, 1.6, 3.2, 1.6), k % 2 ? 0xffd23f : 0xf0b400);
  addBox(cx - 1, cx + 1, cz - 1, cz + 1, cb - 1, cb + 31, 'b');
  W.anim.push({ t: 'crane', x: cx, y: cb + 31, z: cz });
  // dirt jumps for vehicles
  for (const [x, z, ax, len, hgt] of [[-205, 160, 'x', 14, 2.6], [-180, 210, 'x', 12, 2.2], [-90, 205, 'z', 12, 2.4]]) {
    const y = terrainH(x, z);
    if (ax === 'x') { addDeck('x', z, 3, x - len, x, y + .05, y + hgt, 1, 'dirt'); put('plain', rb(len + .5, .6, 6, .2), mtx(x - len / 2, y + hgt / 2 - .1, z, 0, 1, 1, 1, 0, Math.atan2(hgt, len)), 0xb07a46); }
    else { addDeck('z', x, 3, z - len, z, y + .05, y + hgt, 1, 'dirt'); put('plain', rb(6, .6, len + .5, .2), mtx(x, y + hgt / 2 - .1, z - len / 2, 0, 1, 1, 1, -Math.atan2(hgt, len)), 0xb07a46); }
  }
  // site office, cones, barriers, pipes, porta-loo, cement mixer
  const of = frame(-76, 166, -Math.PI / 2, terrainH(-76, 166));
  put('plain', rb(10, 3, 4, .4), of.m(0, 1.7, 0), 0xf0f0f0); put('plain', rb(10.2, .3, 4.2, .1), of.m(0, 3.3, 0), 0x3aa0ff); put('plain', rb(1.2, 2.2, .2), of.m(2, 1.3, 2), 0x3aa0ff);
  of.box(-5, 5, -2, 2, -1, 3.4); addDest(of, 2, 3.8, 'Site Office', 'door');
  for (let k = 0; k < 24; k++) { const x = rand(-235, -70), z = rand(160, 215), y = terrainH(x, z); if ((Math.abs(x - ox) < 16 && Math.abs(z - oz) < 13) || onRoadX(x, z, 4) !== null || onRoadZ(x, z, 4) !== null) continue; put('detail', coneGeo(10), mtx(x, y + .4, z, 0, .3, .8, .3), 0xff8a1f); }
  for (let k = 0; k < 5; k++) { put('plain', cylGeo(12), mtx(-225 + k * 1.3, terrainH(-225, 200) + .6 + (k > 2 ? 1.1 : 0), 200, 0, .6, 6, .6, 0, Math.PI / 2), 0x8a8f9a); }
  addBox(-229, -217, 197, 203, -1, 2.2, 'low');
  put('plain', rb(1.4, 2.4, 1.4, .3), mtx(-95, terrainH(-95, 160) + 1.2, 160), 0x22c3b4); addBox(-95.7, -94.3, 159.3, 160.7, -1, 2.4, 'b');
  const mx = -192, mz = 172, my = terrainH(mx, mz);
  put('plain', rb(3, 1.6, 7, .4), mtx(mx, my + 1.2, mz), 0xffd23f); put('plain', rb(2.8, 2.2, 2.4, .5), mtx(mx, my + 1.8, mz - 3.6), 0xffd23f);
  for (const [dx, dz] of [[-1.5, -2.5], [1.5, -2.5], [-1.5, 2.5], [1.5, 2.5]]) put('plain', cylGeo(12), mtx(mx + dx, my + .6, mz + dz, 0, .6, .5, .6, 0, Math.PI / 2), 0x1d2347);
  addBox(mx - 1.6, mx + 1.6, mz - 5, mz + 3.6, my - 1, my + 3, 'b');
  W.anim.push({ t: 'mixer', x: mx, y: my + 2.4, z: mz + 1.4 });
  for (const [x0, x1, z0, z1] of [[-231, -170, 159.4, 159.9], [-130, -69, 159.4, 159.9]]) { put('detail', BX, mtx((x0 + x1) / 2, .9 + terrainH((x0 + x1) / 2, z0), (z0 + z1) / 2, 0, x1 - x0, 1.8, .1), 0xa8b0bc); addBox(x0, x1, z0, z1, -1, 1.9, 'low'); }
}

// ---------- park and playground ----------
function park() {
  // pond footbridge, benches, gazebo, playground, sports field
  addDeck('x', 110, 1.6, -42, 14, .3, .3, .4, 'wood');
  put('plain', rb(56, .35, 3.2, .1), mtx(-14, .18, 110), 0xc98b56);
  for (const s of [-1, 1]) put('detail', BX, mtx(-14, .8, 110 + s * 1.5, 0, 56, .1, .1), 0x8a5a3a);
  for (let x = -38; x <= 10; x += 8) for (const s of [-1, 1]) put('plain', cylGeo(8), mtx(x, -.9, 110 + s * 1.4, 0, .16, 2.2, .16), 0x8a5a3a);
  // a smooth rim of rounded stones around the pond, with reeds and lily pads
  { const pr = W.pondR, rr = rng(1107), stone = [0x9a9a92, 0xb3b0a6, 0x86847c, 0xa8a196];
    for (let k = 0; k < 150; k++) {
      const a = k / 150 * TAU, x = -14 + Math.cos(a) * pr * 1.25, z = 110 + Math.sin(a) * pr;
      if (Math.abs(z - 110) < 2.4) continue;
      const s = .75 + rr() * .45; put('plain', sphereGeo(8), mtx(x + (rr() - .5) * .4, .05, z + (rr() - .5) * .4, rr() * 6, s * 1.3, s * .55, s), stone[k % 4]);
    }
    for (let k = 0; k < 26; k++) {
      const a = rr() * TAU, f = .86 + rr() * .06, x = -14 + Math.cos(a) * pr * 1.25 * f, z = 110 + Math.sin(a) * pr * f;
      if (Math.abs(z - 110) < 4) continue;
      for (let j = 0; j < 5; j++) { const h = 1.1 + rr() * .9, ox = (rr() - .5) * 1.4, oz = (rr() - .5) * 1.4; put('detail', cylGeo(5), mtx(x + ox, W.water + h / 2, z + oz, 0, .05, h, .05, (rr() - .5) * .3, (rr() - .5) * .3), 0x5d8f3a); if (j < 2) put('detail', capsuleGeo(.07, .28, 6), mtx(x + ox, W.water + h + .1, z + oz), 0x7a4a2a); }
    }
    for (let k = 0; k < 18; k++) {
      const a = rr() * TAU, f = .3 + rr() * .55, x = -14 + Math.cos(a) * pr * 1.25 * f, z = 110 + Math.sin(a) * pr * f;
      if (Math.abs(z - 110) < 3) continue;
      put('detail', cylGeo(14), mtx(x, W.water + .27, z, rr() * 6, .5 + rr() * .4, .02, .5 + rr() * .4), 0x4f9e3a);
      if (k % 4 === 0) put('detail', sphereGeo(8), mtx(x + .15, W.water + .34, z, 0, .14, .1, .14), 0xffc6de);
    }
  }
  W.anim.push({ t: 'ducks', x: -14, z: 110 });
  const pathC = 0xf0e0b8;
  for (const [x, z, w, d] of [[-14, 78, 70, 4], [75, 110, 4, 66], [-14, 185, 4, 52.8], [75, 185, 66, 4]]) put('road', FLAT, mtx(x, terrainH(x, z) + .06, z, 0, w, 1, d), pathC);
  // playground (north-east park block)
  const px = 75, pz = 105;
  put('road', FLAT, mtx(px, .07, pz, 0, 34, 1, 26), 0xffe4a8);
  // treehouse with a ramp: a special delivery spot
  const tx = px + 10, tz = pz - 6;
  for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { put('plain', cylGeo(10), mtx(tx + dx, 1.8, tz + dz, 0, .25, 3.6, .25), 0x8a5a3a); addBox(tx + dx - .25, tx + dx + .25, tz + dz - .25, tz + dz + .25, -1, 3.6, 'b'); }
  put('plain', rb(5, .4, 5, .1), mtx(tx, 3.6, tz), 0xc98b56); addBox(tx - 2.5, tx + 2.5, tz - 2.5, tz + 2.5, 3.2, 3.8, 'b');
  put('plain', rb(5, 2.2, 5, .5), mtx(tx, 5, tz + .2, 0, 1, 1, .1), 0xff6fae);
  put('plain', PRISM, mtx(tx, 5.4, tz, 0, 6, 2, 6), 0x7b5cff);
  addDeck('x', tz, 1, tx - 12, tx - 2.5, .05, 3.8, .3, 'wood');
  put('plain', rb(9.6, .3, 2, .1), mtx(tx - 7.25, 1.9, tz, 0, 1, 1, 1, 0, Math.atan2(3.75, 9.5)), 0xffd23f);
  addDest(frame(tx, tz, 0, 3.8), 0, 0, 'Treehouse Club', 'tree', { y: 3.8, special: 'Treehouse drop: climb the ramp to the club deck' });
  // slide
  put('plain', rb(1.4, .3, 7, .1), mtx(px - 8, 1.8, pz + 2, 0, 1, 1, 1, .5), 0x3aa0ff);
  put('plain', rb(1.6, 3.4, 1.6, .2), mtx(px - 8, 1.7, pz - 2), 0xffd23f); addBox(px - 8.8, px - 7.2, pz - 2.8, pz - 1.2, -1, 3.4, 'b');
  // swings, seesaw, merry-go-round (animated)
  put('plain', BX, mtx(px - 1, 3, pz + 8, 0, 8, .3, .3), 0xff6fae);
  for (const s of [-1, 1]) for (const k of [-1, 1]) put('plain', BX, mtx(px - 1 + s * 4, 1.5, pz + 8 + k * .8, 0, .25, 3.2, .25, k * .25), 0xff6fae);
  W.anim.push({ t: 'swings', x: px - 1, y: 3, z: pz + 8 });
  W.anim.push({ t: 'seesaw', x: px + 4, y: .6, z: pz + 2 });
  W.anim.push({ t: 'merry', x: px - 10, y: .3, z: pz + 9 });
  put('plain', rb(6, .4, 6, .1), mtx(px + 9, .2, pz + 8), 0xffe4a8);
  // gazebo / bandstand (south-east block)
  const gx = 75, gz = 185;
  put('plain', cylGeo(8), mtx(gx, .4, gz, 0, 6, .8, 6), 0xffffff);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; put('plain', cylGeo(8), mtx(gx + Math.cos(a) * 5.4, 2.6, gz + Math.sin(a) * 5.4, 0, .2, 3.8, .2), 0xffffff); }
  put('plain', coneGeo(8), mtx(gx, 5.6, gz, 0, 6.8, 2.6, 6.8), 0x22c3b4);
  addBox(gx - 5.5, gx + 5.5, gz - 5.5, gz + 5.5, -1, .8, 'b');
  addDest(frame(gx, gz, 0, .8), 0, 0, 'Bandstand', 'door', { y: .8 });
  // sports field (south-west block)
  put('road', FLAT, mtx(-14, .07, 185, 0, 56, 1, 40), 0x6fc95a);
  for (const [x, z, w, d] of [[-14, 165.5, 56, .3], [-14, 204.5, 56, .3], [-41.8, 185, .3, 40], [13.8, 185, .3, 40], [-14, 185, .3, 40]]) put('road', FLAT, mtx(x, .09, z, 0, w, 1, d), 0xffffff);
  for (const s of [-1, 1]) { put('plain', BX, mtx(-14 + s * 27, 1.2, 185, 0, .2, 2.4, 6), 0xffffff); put('plain', BX, mtx(-14 + s * 27, 2.4, 185, 0, .2, .2, 6), 0xffffff); }
  put('plain', rb(30, 2.4, 4, .4), mtx(-14, 1.2, 212), 0x3aa0ff); addBox(-29, 1, 210, 214, -1, 2.4, 'b');
  // ice cream cart
  put('plain', rb(2.4, 1.4, 1.4, .3), mtx(40, 1.1, 80), 0xffc6de); put('plain', coneGeo(10), mtx(40, 3, 80, 0, 1.8, .8, 1.8), 0xff6fae); put('plain', BX, mtx(40, 2.1, 80, 0, .08, 1.6, .08), 0xffffff);
  addBox(38.8, 41.2, 79.3, 80.7, -1, 1.8, 'b'); addDest(frame(40, 80, Math.PI, 0), 0, 2.6, 'Ice Cream Cart', 'door');
  // benches and lots of trees
  for (let k = 0; k < 60; k++) {
    const x = rand(-52, 112), z = rand(78, 212);
    if (Math.abs(z - 110) < 30 && Math.abs(x + 14) < 34) continue;
    if (Math.abs(x - 75) < 20 && Math.abs(z - 105) < 16) continue;
    if (Math.abs(x + 14) < 30 && Math.abs(z - 185) < 22) continue;
    if (Math.abs(x - 75) < 8 && Math.abs(z - 185) < 8) continue;
    if (onRoadX(x, z, 4) !== null || onRoadZ(x, z, 4) !== null) continue;
    tree(x, z, k % 7 === 0 ? 4 : k % 5 === 0 ? 1 : 0, rand(.9, 1.4));
  }
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, x = -14 + Math.cos(a) * 34, z = 110 + Math.sin(a) * 24; if (onRoadX(x, z, 3) !== null) continue; bench(x, z, -a + Math.PI / 2); }
}
function bench(x, z, ry) {
  const y = terrainH(x, z);
  put('detail', rb(2, .15, .6, .05), mtx(x, y + .55, z, ry), 0xc98b56);
  put('detail', rb(2, .5, .12, .05), mtx(x + Math.sin(ry) * -.3, y + .85, z + Math.cos(ry) * -.3, ry), 0xc98b56);
  put('detail', BX, mtx(x, y + .25, z, ry, 1.8, .5, .5), 0x3d405b);
}

// ---------- beach and boardwalk ----------
function beach() {
  addDeck('z', 217, 4.5, -262, 290, .55, .55, .6, 'wood');
  put('plain', rb(9, .55, 552, .1), mtx(217, .28, 14), 0xd9a066);
  for (let z = -260; z < 290; z += 2.2) put('road', FLAT, mtx(217, .57, z, 0, 9, 1, .08), 0xb07a46);
  markSurf(213, 221, -262, 290, SURF.wood);
  // the pier
  put('plain', rb(113, .5, 8, .1), mtx(278.5, .35, 0), 0xd9a066);
  for (let x = 226; x < 335; x += 7) for (const s of [-1, 1]) put('plain', cylGeo(8), mtx(x, -1.5, s * 3.6, 0, .3, 4.2, .3), 0x8a5a3a);
  for (const s of [-1, 1]) { put('detail', BX, mtx(278.5, 1.4, s * 3.9, 0, 113, .12, .12), 0xffffff); addBox(222, 335, s * 3.9 - .2, s * 3.9 + .2, 0, 1.6, 'low'); }
  const bf = frame(330, 0, -Math.PI / 2, .6);
  put('plain', rb(5, 3, 5, .4), bf.m(0, 1.5, 0), 0x22c3b4); put('plain', PRISM, bf.m(0, 3, 0, 6, 1.6, 6), 0xffffff);
  bf.box(-2.5, 2.5, -2.5, 2.5, -1, 4); addDest(bf, 0, 3.8, "Pier's End Bait Shop", 'pier', { y: .6, special: 'Pier drop: the very end of the pier' });
  W.anim.push({ t: 'ferris', x: 244, y: 0, z: -130 });
  addBox(240, 248, -132, -128, -1, 3, 'b');
  W.anim.push({ t: 'carousel', x: 240, y: 0, z: -90 });
  addBox(234, 246, -96, -84, -1, 4.5, 'b');
  // beach huts, lifeguard towers, umbrellas, palms, boats
  const hutCols = ['#ff6fae', '#22c3b4', '#ffd23f', '#3aa0ff', '#ff8a1f', '#7b5cff'];
  let hi = 0;
  for (let z = -240; z < 280; z += 26) {
    if (Math.abs(z) < 12 || Math.abs(z + 130) < 22 || Math.abs(z + 90) < 14) continue;
    const y = terrainH(226, z), f = frame(226, z, -Math.PI / 2, y);
    put('plain', rb(3.6, 3, 3.4, .4), f.m(0, 1.5, 0), 0xffffff);
    for (let k = 0; k < 4; k++) put('plain', rb(.85, 2.9, 3.45, .1), f.m(-1.3 + k * .87, 1.5, 0), k % 2 ? hutCols[hi % 6] : 0xffffff);
    put('plain', PRISM, f.m(0, 3, 0, 4.2, 1.5, 4), hutCols[hi % 6]);
    f.box(-1.8, 1.8, -1.7, 1.7, -1, 4);
    if (hi % 2 === 0) addDest(f, 0, -2.6, ['Sunny Shack', 'Seashell Hut', 'Flip Flop Stop', 'Towel Tower', 'Crab Cabin', 'Tide Pod Hut', 'Shell Yeah', 'Wave Hello'][hi / 2 % 8 | 0], 'door');
    hi++;
  }
  for (const z of [60, 160, -200]) {
    const x = 246, y = terrainH(x, z);
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) put('plain', BX, mtx(x + dx, y + 1.4, z + dz, 0, .25, 3, .25), 0xffffff);
    put('plain', rb(3.2, .3, 3.2, .1), mtx(x, y + 2.9, z), 0xf0533a); put('plain', rb(3, 1.6, 3, .3), mtx(x, y + 3.8, z, 0, 1, 1, .9), 0xffffff); put('plain', coneGeo(4), mtx(x, y + 5.2, z, Math.PI / 4, 2.6, 1, 2.6), 0xf0533a);
    addBox(x - 1.6, x + 1.6, z - 1.6, z + 1.6, y + 2.7, y + 3.05, 'b');
    addDeck('x', z, .9, x - 9, x - 1.6, y + .1, y + 3.05, .3, 'wood');
    put('plain', rb(7.6, .25, 1.8, .1), mtx(x - 5.3, y + 1.6, z, 0, 1, 1, 1, 0, Math.atan2(2.95, 7.4)), 0xffffff);
    addDest(frame(x, z, 0, y + 3.05), 0, 0, 'Lifeguard Tower', 'tower', { y: y + 3.05, special: 'Tower drop: climb the ramp to the lookout' });
  }
  for (let k = 0; k < 40; k++) {
    const x = rand(226, 250), z = rand(-255, 285);
    if (Math.abs(z) < 8 || Math.abs(z + 130) < 25 || Math.abs(z + 90) < 16) continue;
    if (k % 3 === 0) { const y = terrainH(x, z), c = pick(['#ff6fae', '#ffd23f', '#22c3b4', '#3aa0ff', '#ff8a1f']); put('detail', BX, mtx(x, y + 1.2, z, 0, .08, 2.4, .08), 0xffffff); put('detail', coneGeo(8), mtx(x, y + 2.5, z, 0, 1.8, .7, 1.8), c); put('detail', FLAT, mtx(x + 1, y + .04, z, rand(0, 3), 1, 1, 1.9), c); }
    else tree(x, z, 2, rand(.9, 1.3));
  }
  for (let k = 0; k < 6; k++) W.anim.push({ t: 'boat', x: rand(280, 380), z: rand(-220, 240), ph: rand(0, TAU), c: pick([0xffffff, 0xff6fae, 0xffd23f, 0x3aa0ff]) });
  for (let k = 0; k < 8; k++) { const x = rand(228, 248), z = rand(-240, 270), y = terrainH(x, z); put('detail', sphereGeo(8), mtx(x, y + .2, z, 0, .8, .5, .8), 0xf3d28a); put('detail', coneGeo(4), mtx(x, y + .7, z, 0, .4, .6, .4), 0xf3d28a); }
  // volleyball net
  put('plain', BX, mtx(236, 1.2, 30, 0, .15, 2.4, .15), 0xffffff); put('plain', BX, mtx(236, 1.2, 40, 0, .15, 2.4, .15), 0xffffff); put('detail', BX, mtx(236, 2, 35, 0, .05, .8, 10), 0xffffff);
}

// ---------- gearworks (industry under the highway) ----------
function industryBlock(b, r) {
  const W2 = b.x1 - b.x0;
  for (let x = b.x0 + 4; x < b.x1 - 16; x += 30 + r() * 10) {
    const w = 18 + r() * 8, d = 22, cx = x + w / 2, cz = b.z0 + 13, y = terrainH(cx, cz), f = frame(cx, cz, Math.PI, y), kind = r();
    if (b.x0 > 110 && x === b.x0 + 4) { gasStation(cx + 4, cz + 4); continue; }
    put('plain', rb(w, 9, d, .6), f.m(0, 4.5, 0), pick([0xbfc8d8, 0xd8c8b0, 0xa8c8c0, 0xe0c0a8]));
    put('plain', rb(w + .4, .6, d + .4, .2), f.m(0, 9.2, 0), 0x5a6078);
    put('plain', rb(6, 5, .3, .2), f.m(0, 2.6, d / 2), 0xdfe3ea);
    if (kind < .5) { put('plain', cylGeo(12), f.m(w * .3, 13, -4, 1.1, 9, 1.1), 0xc8553d); W.anim.push({ t: 'smoke', x: f.x(w * .3, -4), y: y + 18, z: f.z(w * .3, -4) }); }
    f.box(-w / 2, w / 2, -d / 2, d / 2, -1, 9.5);
    addDest(f, 0, d / 2 + 2.6, ['Gizmo Works', 'Sprocket Supply', 'Widget Mill', 'Cog & Co', 'Bolt Bros', 'Rivet Works'][Math.floor(r() * 6)], 'door');
  }
  for (let k = 0; k < 6; k++) { const x = rand(b.x0 + 4, b.x1 - 4), z = b.z1 - rand(4, 10), y = terrainH(x, z); if (onRoadX(x, z, 4) !== null || Math.abs(z - 250) < 9) continue; const c = pick([0xff6fae, 0x22c3b4, 0x3aa0ff, 0xffd23f, 0xff8a1f]); put('plain', rb(6, 2.6, 2.6, .15), mtx(x, y + 1.3, z), c); addBox(x - 3, x + 3, z - 1.3, z + 1.3, y - 1, y + 2.6, 'b'); }
}
function gasStation(x, z) {
  const y = terrainH(x, z);
  put('road', FLAT, mtx(x, y + .07, z, 0, 26, 1, 20), 0xd6d0c4);
  put('plain', rb(18, .8, 10, .3), mtx(x, y + 5, z + 2), 0xffffff); put('plain', rb(18.2, .4, 10.2, .2), mtx(x, y + 4.5, z + 2), 0x22c3b4);
  for (const s of [-1, 1]) { put('plain', BX, mtx(x + s * 7, y + 2.4, z + 2, 0, .4, 4.8, .4), 0xffffff); addBox(x + s * 7 - .3, x + s * 7 + .3, z + 1.7, z + 2.3, y - 1, y + 5, 'b'); }
  for (const s of [-1, 1]) { put('plain', rb(.9, 1.6, .7, .2), mtx(x + s * 3, y + .8, z + 2), 0xff8a1f); addBox(x + s * 3 - .45, x + s * 3 + .45, z + 1.65, z + 2.35, y - 1, y + 1.6, 'b'); }
  put('plain', rb(8, 3.6, 6, .5), mtx(x, y + 1.8, z - 8), 0xfff1e6); addBox(x - 4, x + 4, z - 11, z - 5, y - 1, y + 3.6);
  put('sign', signSlot('FUEL & FIZZ', '#22c3b4', '#ffffff'), mtx(x, y + 5.1, z + 7.05, 0, 8, 1.5, 1));
  addDest(frame(x, z - 8, 0, y), 0, 4.6, 'Fuel & Fizz', 'shop');
}

// all districts
function buildTown() {
  const r = rng(424242);
  forBlocks(b => {
    const dist = districtAt(b.cx, b.cz);
    if (b.cz < -260 || b.cz > 290) { for (let k = 0; k < (b.x1 - b.x0) / 9; k++) tree(rand(b.x0, b.x1), rand(b.z0, b.z1), r() < .6 ? 1 : 0, rand(1, 1.5)); return; }
    if (b.cx > 205) return;
    if (b.cz > -100 && b.cz < -10) {
      const nb = Object.assign({}, b, { z1: -67 }), sb = Object.assign({}, b, { z0: -33 });
      for (const k of [nb, sb]) {
        const d2 = districtAt(k.cx, (k.z0 + k.z1) / 2);
        k.cz = (k.z0 + k.z1) / 2;
        if (d2 === 'homes' || d2 === 'mansion') homesRow(k, r); else if (d2 === 'warehouse') { for (let i = 0; i < 6; i++) tree(rand(k.x0, k.x1), rand(k.z0, k.z1), 0); } else marketBlock(k, r);
      }
      return;
    }
    if (dist === 'homes') homesBlock(b, r);
    else if (dist === 'market') marketBlock(b, r);
    else if (dist === 'downtown') downtownBlock(b, r);
    else if (dist === 'mansion') mansionBlock(b, r);
    else if (dist === 'industry') industryBlock(b, r);
  });
  warehouseHQ(); constructionSite(); park(); beach();
  // street lamps and hydrants along every road
  for (const x of W.RX) for (let z = -255; z < 285; z += 32) { if (inRiver(z) || W.RZ.some(rz => Math.abs(z - rz) < 10)) continue; lamp(x + 8.2, z); if ((z / 32 | 0) % 3 === 0) hydrant(x - 8, z + 6); }
  for (const z of W.RZ) for (let x = W.RZW + 9; x < 205; x += 32) { if (W.RX.some(rx => Math.abs(x - rx) < 10)) continue; lamp(x, z - 8.2); }
  for (let k = 0; k < 140; k++) { const x = rand(-298, -246), z = rand(-298, 298); if ((districtAt(x, z) === 'homes' && hash2(x | 0, z | 0) < .5) || onRoadZ(x, z, 5) !== null) continue; tree(x, z, r() < .5 ? 1 : 0, rand(1, 1.6)); }
  for (let k = 0; k < 80; k++) { const x = rand(-240, 200), z = rand(-298, -268); tree(x, z, r() < .6 ? 1 : 0, rand(1.1, 1.7)); }
  for (let k = 0; k < 60; k++) { const x = rand(-240, 200), z = rand(-66, -34); if (Math.abs(z + 50) < 11 || onRoadX(x, z, 4) !== null) continue; tree(x, z, k % 4 ? 0 : 4, rand(.8, 1.2)); }
  addBox(-306, -300, -320, 320, -20, 60, 'wall'); addBox(-320, 360, -306, -300, -20, 60, 'wall'); addBox(-320, 360, 300, 306, -20, 60, 'wall'); addBox(360, 366, -320, 320, -20, 60, 'wall');
}
function homesRow(k, r) { for (let x = k.x0 + 11; x <= k.x1 - 11; x += 21) homeLot(x, (k.z0 + k.z1) / 2, k.z1 < -50 ? Math.PI : 0, r, 3); }
function lamp(x, z) {
  const y = terrainH(x, z), pm = propStart(x, z);
  (W.lamps = W.lamps || []).push({ x, y, z });
  put('detail', cylGeo(8), mtx(x, y + 2.6, z, 0, .12, 5.2, .12), 0x3d405b);
  put('detail', sphereGeo(8), mtx(x, y + 5.3, z, 0, .45, .45, .45), 0xfff4c2);
  propEnd(pm, 'lamp', x, y, z, addBox(x - .18, x + .18, z - .18, z + .18, y - 1, y + 5, 'pole'));
}
function hydrant(x, z) {
  const y = terrainH(x, z), pm = propStart(x, z);
  put('detail', capsuleGeo(.25, .4, 8), mtx(x, y + .5, z), 0xf0533a); put('detail', BX, mtx(x, y + .55, z, 0, .6, .14, .14), 0xf0533a);
  propEnd(pm, 'hydrant', x, y, z, addBox(x - .25, x + .25, z - .25, z + .25, y - 1, y + .8, 'pole'));
}

// trees: instanced trunks and canopies (canopies sway in the wind)
function buildTrees() {
  const types = [
    { trunk: [cylGeo(6, .7), .32, 3], canopy: [[0, 4.4, 0, 2.3], [.9, 3.6, .5, 1.6], [-.8, 3.8, -.4, 1.5]], cols: [0x5cbf4a, 0x6fd35a, 0x4daa45, 0x7bd66a] },
    { trunk: [cylGeo(6, .7), .3, 2], canopy: 'pine', cols: [0x3f9a4f, 0x2f8a4a, 0x4aa85a] },
    { trunk: 'palm', canopy: 'palm', cols: [0x46b35a, 0x5cc46a] },
    { trunk: null, canopy: [[0, .7, 0, 1], [.6, .5, .3, .7], [-.5, .5, -.2, .75]], cols: [0x4daa45, 0x5cbf4a, 0x2f8a4a] },
    { trunk: [cylGeo(7, .7), .3, 3], canopy: [[0, 4.4, 0, 2.2], [.9, 3.7, .5, 1.5], [-.8, 3.8, -.4, 1.5]], cols: [0xffb3d1, 0xffc6de, 0xff9fc4, 0xffd27a] }
  ];
  const trunkMat = M({ color: 0x9a6b45 }), leafMat = M({ color: 0xffffff, hook: swayHook(.06, -2), key: 'sway1' });
  const canopyGeo = t => {
    if (t.canopy === 'pine') return mergeParts([[coneGeo(9), mtx(0, 3, 0, 0, 2.2, 2.6, 2.2), 0xffffff], [coneGeo(9), mtx(0, 4.6, 0, 0, 1.7, 2.2, 1.7), 0xffffff], [coneGeo(9), mtx(0, 6, 0, 0, 1.15, 1.8, 1.15), 0xffffff]]);
    if (t.canopy === 'palm') { const p = []; for (let i = 0; i < 7; i++) p.push([sphereGeo(6), mtx(Math.cos(i / 7 * TAU) * 1.6, 6.2, Math.sin(i / 7 * TAU) * 1.6, -i / 7 * TAU, 2.2, .18, .7, 0, -.35), 0xffffff]); p.push([sphereGeo(8), mtx(0, 6.3, 0, 0, .6, .5, .6), 0x8a5a3a]); return mergeParts(p); }
    return mergeParts(t.canopy.map(([x, y, z, s]) => [sphereGeo(8), mtx(x, y, z, 0, s, s * .9, s), 0xffffff]));
  };
  const palmTrunk = mergeParts(Array.from({ length: 6 }, (_, i) => [cylGeo(7, .85), mtx(Math.sin(i * .25) * .5 * i * .25, .55 + i * 1.05, 0, 0, .28 - i * .02, 1.1, .28 - i * .02, 0, -.08), 0xffffff]));
  G.treeMeshes = [];
  const order = W.trees.map((t, i) => [hash2(i, 77), t]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
  types.forEach((ty, ti) => {
    const list = order.filter(t => t.type === ti); if (!list.length) return;
    const meshes = [];
    if (ty.trunk) { const g = ty.trunk === 'palm' ? palmTrunk : ty.trunk[0]; const tm = new T.InstancedMesh(g, trunkMat, list.length); meshes.push([tm, 'trunk']); }
    const cm = new T.InstancedMesh(canopyGeo(ty), leafMat, list.length); meshes.push([cm, 'canopy']);
    list.forEach((t, i) => {
      const s = t.s, yaw = hash2(i, ti) * TAU;
      for (const [m, kind] of meshes) {
        if (kind === 'trunk' && ty.trunk !== 'palm') tmpM.compose(tmpV.set(t.x, t.y + ty.trunk[2] * s / 2, t.z), tmpQ.setFromAxisAngle(UP, yaw), tmpV2.set(ty.trunk[1] * s, ty.trunk[2] * s, ty.trunk[1] * s));
        else tmpM.compose(tmpV.set(t.x, t.y, t.z), tmpQ.setFromAxisAngle(UP, yaw), tmpV2.set(s, s, s));
        m.setMatrixAt(i, tmpM);
        if (kind === 'canopy') m.setColorAt(i, tmpC.set(t.c || ty.cols[i % ty.cols.length]));
      }
    });
    for (const [m] of meshes) { m.castShadow = true; m.receiveShadow = false; m.userData.total = list.length; G.scene.add(m); G.treeMeshes.push(m); }
  });
  const apply = q => { for (const m of G.treeMeshes) m.count = Math.max(1, Math.floor(m.userData.total * q.trees)); };
  apply(G.quality); bus.on('quality', apply);
}

// finalize: one mesh per chunk per material
function buildChunks() {
  const office = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = 'rgba(80,130,200,1)'; g.fillRect(6, 8, 52, 46); const gr = g.createLinearGradient(6, 8, 58, 54); gr.addColorStop(0, '#bfe3ff'); gr.addColorStop(.5, '#6fa8e8'); gr.addColorStop(1, '#4a7cc4'); g.fillStyle = gr; g.fillRect(8, 10, 48, 42); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(12, 14, 8, 30); }, true);
  const home = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = '#ffffff'; g.fillRect(16, 14, 32, 36); g.fillStyle = '#8fc6f0'; g.fillRect(20, 18, 11, 13); g.fillRect(33, 18, 11, 13); g.fillRect(20, 33, 11, 13); g.fillRect(33, 33, 11, 13); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(22, 19, 3, 10); }, true);
  const mats = {
    plain: M({ vc: true }), detail: M({ vc: true }), road: M({ vc: true, rough: .9, po: 1 }),
    office: M({ vc: true, map: office, hook: facadeHook, key: 'facade', rough: .35 }), home: M({ vc: true, map: home, hook: facadeHook, key: 'facade' }),
    sign: M({ map: (SIGNS.tex = new T.CanvasTexture(SIGNS.canvas)), transparent: true, emissiveMap: SIGNS.tex })
  };
  G.signMat = mats.sign;
  G.chunkMeshes = [];
  for (const c of W.chunks.values()) for (const k in c.b) {
    if (c.b[k].empty) continue;
    if (k === 'plain' || k === 'home' || k === 'office') c.b[k].ao();
    const mesh = new T.Mesh(c.b[k].build(), mats[k]);
    mesh.castShadow = k === 'plain' || k === 'office' || k === 'home';
    mesh.receiveShadow = k !== 'sign';
    mesh.userData = { kind: k, cx: c.cx, cz: c.cz }; c.b[k].mesh = mesh;
    mesh.matrixAutoUpdate = false; mesh.updateMatrix();
    G.scene.add(mesh); G.chunkMeshes.push(mesh);
  }
  W.chunks.clear();
}
function updateChunkLOD() {
  const p = G.camera.position, det = G.quality.detail + 60;
  for (const m of G.chunkMeshes) if (m.userData.kind === 'detail' || m.userData.kind === 'sign') m.visible = Math.hypot(p.x - m.userData.cx, p.z - m.userData.cz) < det;
}
