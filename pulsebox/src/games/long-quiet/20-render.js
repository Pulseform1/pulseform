/* ---------- the low-poly world ----------
   One merged mesh per chunk for everything that never changes (ground detail, trees, fences, cars, furniture, the back
   walls of buildings), flat colours baked into the vertices. Each building keeps three small meshes of its own so it can
   open up when you walk in: the walls between you and the camera drop to knee height, the inside walls too, and the roof
   fades away. The camera looks from the south-east, so "front" walls are the south and east ones. */
const WALL_H = 2.7, KNEE = .45;
const G = { scene: null, cam: null, ren: null, chunks: new Map(), queue: [], zoom: 15, night: 0, T: null, built: 0, buildMs: 0 };
const MAT = {};
function mats() {
  // (lit per corner, not per pixel: far cheaper on a Chromebook; the flashlight is a pool of light laid on the ground)
  MAT.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  MAT.roof = new THREE.MeshLambertMaterial({ vertexColors: true });
  MAT.ground = [];
}
// geometry builder: flat-coloured boxes, wedges and pyramids pushed into plain arrays, turned into one BufferGeometry
function Geo() { return { p: [], n: [], c: [], i: [] }; }
const _col = new THREE.Color();
function quad(g, a, b, c, d, nx, ny, nz, col, k = 1) { const o = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); for (let q = 0; q < 4; q++) g.n.push(nx, ny, nz); _col.setHex(col); for (let q = 0; q < 4; q++) g.c.push(_col.r * k, _col.g * k, _col.b * k); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
function box(g, x, y, z, w, h, d, col, top) { const X = x + w, Y = y + h, Zz = z + d;
  quad(g, [x, Y, z], [x, Y, Zz], [X, Y, Zz], [X, Y, z], 0, 1, 0, top == null ? col : top);
  quad(g, [x, y, Zz], [X, y, Zz], [X, Y, Zz], [x, Y, Zz], 0, 0, 1, col, .86); quad(g, [X, y, Zz], [X, y, z], [X, Y, z], [X, Y, Zz], 1, 0, 0, col, .74);
  quad(g, [X, y, z], [x, y, z], [x, Y, z], [X, Y, z], 0, 0, -1, col, .62); quad(g, [x, y, z], [x, y, Zz], [x, Y, Zz], [x, Y, z], -1, 0, 0, col, .68); }
function pyramid(g, x, y, z, r, h, col) { const t = [x, y + h, z], P = [[x - r, y, z - r], [x - r, y, z + r], [x + r, y, z + r], [x + r, y, z - r]], N = [[-1, .5, 0], [0, .5, 1], [1, .5, 0], [0, .5, -1]], K = [.7, .9, .78, .6];
  for (let q = 0; q < 4; q++) { const o = g.p.length / 3, a = P[q], b = P[(q + 1) % 4]; g.p.push(...a, ...b, ...t); for (let k = 0; k < 3; k++) g.n.push(...N[q]); _col.setHex(col); for (let k = 0; k < 3; k++) g.c.push(_col.r * K[q], _col.g * K[q], _col.b * K[q]); g.i.push(o, o + 1, o + 2); } }
// a pitched roof over a rectangle, its ridge along the longer side
function gable(g, x, y, z, w, d, h, col) { const e = .4, x0 = x - e, x1 = x + w + e, z0 = z - e, z1 = z + d + e;
  if (w >= d) { const zm = (z0 + z1) / 2; quad(g, [x0, y, z1], [x1, y, z1], [x1, y + h, zm], [x0, y + h, zm], 0, .7, .7, col, .95); quad(g, [x1, y, z0], [x0, y, z0], [x0, y + h, zm], [x1, y + h, zm], 0, .7, -.7, col, .62);
    for (const [X, nx, k] of [[x1, 1, .8], [x0, -1, .7]]) { const o = g.p.length / 3; g.p.push(X, y, z0, X, y, z1, X, y + h, zm); for (let q = 0; q < 3; q++) g.n.push(nx, 0, 0); _col.setHex(col); for (let q = 0; q < 3; q++) g.c.push(_col.r * k, _col.g * k, _col.b * k); g.i.push(o, o + 1, o + 2, o, o + 2, o + 1); } }
  else { const xm = (x0 + x1) / 2; quad(g, [x1, y, z1], [x1, y, z0], [xm, y + h, z0], [xm, y + h, z1], .7, .7, 0, col, .8); quad(g, [x0, y, z0], [x0, y, z1], [xm, y + h, z1], [xm, y + h, z0], -.7, .7, 0, col, .66);
    for (const [Zz, nz, k] of [[z1, 1, .9], [z0, -1, .6]]) { const o = g.p.length / 3; g.p.push(x0, y, Zz, x1, y, Zz, xm, y + h, Zz); for (let q = 0; q < 3; q++) g.n.push(0, 0, nz); _col.setHex(col); for (let q = 0; q < 3; q++) g.c.push(_col.r * k, _col.g * k, _col.b * k); g.i.push(o, o + 1, o + 2, o, o + 2, o + 1); } } }
function mesh(g, mat) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); b.setIndex(g.i); const m = new THREE.Mesh(b, mat); m.matrixAutoUpdate = false; return m; }
// a wall along one side of a rectangle, with an optional doorway and windows cut as darker panes
function wallRun(g, x, z, len, v, h, col, door, coll, win) {
  const t = .22, seg = (a, b) => { if (b - a < .05) return; if (v) box(g, x - t / 2, 0, z + a, t, h, b - a, col); else box(g, x + a, 0, z - t / 2, b - a, h, t, col); if (coll) coll.push(v ? [x - t / 2, z + a, x + t / 2, z + b] : [x + a, z - t / 2, x + b, z + t / 2]); };
  if (door != null) { seg(0, door); seg(door + 1.3, len); if (v) box(g, x - t / 2, 2.15, z + door, t, h - 2.15, 1.3, col); else box(g, x + door, 2.15, z - t / 2, 1.3, h - 2.15, t, col); } else seg(0, len);
  if (win) for (let a = 1.6; a < len - 2.2; a += 3.4) { if (door != null && a > door - 1.6 && a < door + 1.8) continue; for (let f = 0; f * WALL_H < h - 1; f++) { const y = 1 + f * WALL_H; if (v) box(g, x - t / 2 - .03, y, z + a, t + .06, 1.1, 1.3, win); else box(g, x + a, y, z - t / 2 - .03, 1.3, 1.1, t + .06, win); } }
}
const TILE = { grass: '#7fb25c', grass2: '#76a955', woods: '#4f8a4c', road: '#5a5d66', line: '#8f9096', walk: '#b9b4a8', pave: '#a8a39a', conc: '#9a958c', field: ['#c9b06a', '#8fae4f', '#a88a52'], water: '#4a8fc7', water2: '#5a9fd4', dirt: '#a8946a' };
// the ground of a chunk: one pixel a tile, kept crisp (roads, pavements, fields, water)
function groundTex(P) {
  const cv = document.createElement('canvas'); cv.width = cv.height = CH; const x = cv.getContext('2d'), zn = P.zone, T = G.T;
  const base = zn === Z.DOWN ? TILE.pave : zn === Z.IND ? TILE.conc : zn === Z.WOODS ? TILE.woods : zn === Z.LAKE ? TILE.water : zn === Z.TRAIL ? TILE.dirt : TILE.grass; x.fillStyle = base; x.fillRect(0, 0, CH, CH);
  for (let i = 0; i < CH; i++) for (let j = 0; j < CH; j++) { const wx = P.x0 + i, wz = P.z0 + j, h = hash(wx, wz, 3); if (zn === Z.LAKE) { if (T.zone(wx, wz) !== Z.LAKE) { x.fillStyle = TILE.grass; x.fillRect(i, j, 1, 1); } else if (h < .12) { x.fillStyle = TILE.water2; x.fillRect(i, j, 1, 1); } }
    else if (P.field && zn === Z.FARM) { x.fillStyle = (P.field === 2 ? j : i) % 3 === 0 ? TILE.dirt : TILE.field[P.field - 1]; x.fillRect(i, j, 1, 1); } else if (h < .1 && (zn === Z.SUB || zn === Z.FARM || zn === Z.WOODS)) { x.fillStyle = zn === Z.WOODS ? '#467f45' : TILE.grass2; x.fillRect(i, j, 1, 1); } }
  const urban = zn === Z.DOWN || zn === Z.SUB || zn === Z.IND || zn === Z.TRAIL;
  if (urban) { x.fillStyle = TILE.walk; if (P.rW) x.fillRect(0, 0, 6, CH); if (P.rE) x.fillRect(CH - 6, 0, 6, CH); if (P.rN) x.fillRect(0, 0, CH, 6); if (P.rS) x.fillRect(0, CH - 6, CH, 6); }
  x.fillStyle = TILE.road; if (P.rW) x.fillRect(0, 0, 4, CH); if (P.rE) x.fillRect(CH - 4, 0, 4, CH); if (P.rN) x.fillRect(0, 0, CH, 4); if (P.rS) x.fillRect(0, CH - 4, CH, 4);
  // (the centre line of a road lies on the chunk's edge: a dashed row of it here)
  x.fillStyle = TILE.line; for (let k = 1; k < CH; k += 4) { if (P.rW) x.fillRect(0, k, 1, 2); if (P.rN) x.fillRect(k, 0, 2, 1); }
  const tx = new THREE.CanvasTexture(cv); tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; return tx;
}
const CARC = [0xb8433a, 0x3a6ab8, 0xe8e2d0, 0x3f4650, 0x5a9a6a, 0xd8a83a];
function buildChunk(cx, cz) {
  const t0 = performance.now(), P = chunkPlan(G.T, cx, cz), g = Geo(), grp = new THREE.Group(), C = { P, grp, b: [], coll: [], key: cx + ',' + cz };
  // ground
  const gt = groundTex(P), gm = new THREE.Mesh(GEO_GROUND, new THREE.MeshLambertMaterial({ map: gt })); gm.position.set(P.x0 + CH / 2, 0, P.z0 + CH / 2); gm.rotation.x = -Math.PI / 2; gm.updateMatrix(); gm.matrixAutoUpdate = false; grp.add(gm); C.gt = gt; C.gm = gm;
  for (const t of P.trees) { const [x, z, s] = t; box(g, x - .18 * s, 0, z - .18 * s, .36 * s, 1.2 * s, .36 * s, 0x6a4a30); pyramid(g, x, 1 * s, z, 1.5 * s, 2 * s, 0x3f8a48); pyramid(g, x, 2 * s, z, 1.1 * s, 1.9 * s, 0x4a9a52); C.coll.push([x - .3, z - .3, x + .3, z + .3]); }
  for (const c of P.cars) { const [x, z, rot, hh] = c, col = CARC[Math.floor(hh * CARC.length)], L = rot ? 1.9 : 4.3, W = rot ? 4.3 : 1.9; box(g, x - L / 2, .35, z - W / 2, L, .65, W, col); box(g, x - L * .28, 1, z - W * .28, L * .56, .55, W * .56, 0x2a3038, col);
    for (const [a, b] of [[-.36, -.5], [.36, -.5], [-.36, .5], [.36, .5]]) box(g, x + (rot ? b * .98 : a * L) - .3, 0, z + (rot ? a * W : b * .98) - .3, .6, .6, .6, 0x1c1c20); C.coll.push([x - L / 2, z - W / 2, x + L / 2, z + W / 2]); }
  for (const f of P.fences) { const [x, z, w, d] = f, col = 0xd8d2c0; for (let a = 0; a < w; a += 2) { box(g, x + a, 0, z, .12, .9, .12, col); box(g, x + a, 0, z + d, .12, .9, .12, col); } box(g, x, .55, z, w, .1, .08, col); box(g, x, .55, z + d, w, .1, .08, col);
    for (let a = 0; a < d; a += 2) { box(g, x, 0, z + a, .12, .9, .12, col); box(g, x + w, 0, z + a, .12, .9, .12, col); } box(g, x, .55, z, .08, .1, d, col); box(g, x + w, .55, z, .08, .1, d, col); }
  for (const B of P.b) {
    const H = B.floors * WALL_H, win = 0x3a4a5a, back = g, front = Geo(), inner = Geo(), roof = Geo(), coll = [], x = B.x, z = B.z, w = B.w, d = B.d, fc = B.face;
    box(g, x, 0, z, w, .06, d, B.kind === 'warehouse' || B.kind === 'barn' ? 0x8a857c : 0xb89a70);   // the floor
    wallRun(back, x, z, w, false, H, B.wall, fc === 0 ? B.door : null, coll, win); wallRun(back, x, z, d, true, H, B.wall, fc === 3 ? B.door : null, coll, win);
    wallRun(front, x, z + d, w, false, H, B.wall, fc === 2 ? B.door : null, coll, win); wallRun(front, x + w, z, d, true, H, B.wall, fc === 1 ? B.door : null, coll, win);
    for (const W of B.walls) wallRun(inner, x + W.x, z + W.z, W.len, W.v, WALL_H, 0xe8e2d6, W.door, coll, null);
    for (const f of B.furn) { box(g, x + f.x, .06, z + f.z, f.w, f.h, f.d, f.col); coll.push([x + f.x, z + f.z, x + f.x + f.w, z + f.z + f.d]); }
    if (B.gable) gable(roof, x, H, z, w, d, Math.min(w, d) * .38, B.roof); else { box(roof, x - .2, H, z - .2, w + .4, .35, d + .4, B.roof); box(roof, x + w * .3, H + .35, z + d * .3, 1.6, .7, 1.6, 0x8a8f96); }
    const fm = mesh(front, MAT.solid), im = mesh(inner, MAT.solid), rm = mesh(roof, MAT.roof); grp.add(fm, im, rm);
    C.b.push({ B, front: fm, inner: im, roof: rm, open: 0, coll });
  }
  if (g.p.length) grp.add(mesh(g, MAT.solid));
  G.scene.add(grp); G.chunks.set(C.key, C); G.built++; G.buildMs = performance.now() - t0; return C;
}
function dropChunk(C) { G.scene.remove(C.grp); C.grp.traverse(o => { if (o.geometry && o.geometry !== GEO_GROUND) o.geometry.dispose(); }); C.gt.dispose(); C.gm.material.dispose(); for (const b of C.b) if (b.roofMat) b.roofMat.dispose(); G.chunks.delete(C.key); }
let GEO_GROUND = null;
// a building opens when you are inside it: front and inside walls sink to knee height, the roof fades
function openBuildings(px, pz, dt) {
  let inside = null;
  for (const C of G.chunks.values()) for (const b of C.b) { const B = b.B, on = px > B.x && px < B.x + B.w && pz > B.z && pz < B.z + B.d; if (on) inside = b; const to = on ? 1 : 0; if (b.open === to) continue;
    b.open = cl(b.open + (to ? dt : -dt) * 4, 0, 1); const k = lp(1, KNEE / (B.floors * WALL_H), b.open), ki = lp(1, KNEE / WALL_H, b.open);
    b.front.matrix.makeScale(1, k, 1); b.inner.matrix.makeScale(1, ki, 1);
    if (!b.roofMat) { b.roofMat = MAT.roof.clone(); b.roofMat.transparent = true; b.roof.material = b.roofMat; } b.roofMat.opacity = 1 - b.open; b.roof.visible = b.open < .98; if (b.open === 0) { b.roof.material = MAT.roof; b.roofMat.dispose(); b.roofMat = null; } }
  return inside;
}
// a low-poly person: blocky legs, body, arms and head. Zombies hold their arms out and lurch.
function person(o) {
  const grp = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c }), part = (w, h, d, c, x, y, z) => { const p = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m(c)); b.position.y = -h / 2; p.add(b); p.position.set(x, y, z); grp.add(p); return p; };
  const U = { legL: part(.2, .8, .22, o.legs, -.13, .8, 0), legR: part(.2, .8, .22, o.legs, .13, .8, 0), body: part(.5, .7, .3, o.shirt, 0, 1.5, 0), armL: part(.16, .66, .18, o.zombie ? o.skin : o.shirt, -.34, 1.46, 0), armR: part(.16, .66, .18, o.zombie ? o.skin : o.shirt, .34, 1.46, 0), head: part(.36, .36, .36, o.skin, 0, 1.9, 0), zombie: !!o.zombie, ph: Math.random() * 6 };
  const hair = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .4), m(o.hair)); hair.position.y = -.02; U.head.add(hair);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(.42, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .28, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .07; grp.add(sh);
  grp.userData = U; return grp;
}
function animPerson(grp, speed, t) { const U = grp.userData, a = Math.sin(t * (U.zombie ? 5 : 9) + U.ph) * Math.min(1, speed / 2) * (U.zombie ? .5 : .8);
  U.legL.rotation.x = a; U.legR.rotation.x = -a; if (U.zombie) { U.armL.rotation.x = -1.35 + a * .2; U.armR.rotation.x = -1.2 - a * .2; U.body.rotation.x = .18; U.head.rotation.z = .2 + Math.sin(t * 2 + U.ph) * .1; } else { U.armL.rotation.x = -a; U.armR.rotation.x = a; } }
function initRender(canvas) {
  G.ren = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); G.ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  G.scene = new THREE.Scene(); G.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400); GEO_GROUND = new THREE.PlaneGeometry(CH, CH); mats();
  G.hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f7a, .75); G.sun = new THREE.DirectionalLight(0xfff2d8, .7); G.sun.position.set(-.5, 1, .3); G.scene.add(G.hemi, G.sun);
  // the flashlight: a lamp just ahead of you (it lights the walls, furniture and people near it) and a soft beam on the ground
  G.torch = new THREE.PointLight(0xfff0c8, 0, 13, 1.4); G.scene.add(G.torch);
  { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 120, 2, 32, 70, 110); gr.addColorStop(0, 'rgba(255,240,200,.75)'); gr.addColorStop(.5, 'rgba(255,240,200,.32)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(32, 126); x.lineTo(0, 0); x.lineTo(64, 0); x.closePath(); x.fill();
    const geo = new THREE.PlaneGeometry(9, 15); geo.translate(0, 7.5, 0); geo.rotateX(-Math.PI / 2); G.beam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); G.beam.position.y = .09; G.beam.visible = false; G.scene.add(G.beam); }
  // weak machine: when frames run slow the picture is drawn smaller and stretched (down to 60%), and back up when there is room
  G.scale = 1; G.tune = fps => { const was = G.scale; if (fps < 38 && G.scale > .6) G.scale = Math.max(.6, G.scale - .1); else if (fps > 56 && G.scale < 1) G.scale = Math.min(1, G.scale + .05); if (G.scale !== was) { G.ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5) * G.scale); G.fit(); } };
  const fit = () => { const w = innerWidth, h = innerHeight, a = w / h; G.ren.setSize(w, h, false); G.cam.left = -G.zoom * a; G.cam.right = G.zoom * a; G.cam.top = G.zoom; G.cam.bottom = -G.zoom; G.cam.updateProjectionMatrix(); }; addEventListener('resize', fit); G.fit = fit; fit();
}
// day (0) to night (1): the sky and the light, and the flashlight coming on
function setNight(k) { G.night = k; const sky = new THREE.Color(0xbfdcf2).lerp(new THREE.Color(0x070b16), k); G.scene.background = sky; G.hemi.intensity = lp(.75, .2, k); G.hemi.color.set(k > .5 ? 0x5a70a8 : 0xffffff); G.sun.intensity = lp(.7, .04, k); G.torch.intensity = k > .4 ? 1.5 : 0; G.beam.visible = k > .4; }
