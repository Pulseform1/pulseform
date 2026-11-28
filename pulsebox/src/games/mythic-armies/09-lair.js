/* ---------- the hub backdrop: a dragon's lair on a floating rock. Layered cliffs with glowing rune veins and a crumbling
   underside of roots and stalactites, a gold hoard with a resting dragon that now and then lifts its head and blinks, the
   player's best pulls orbiting with foil glints, a featured card in a beam of light, clouds, far islands, embers,
   fireflies, stars and the odd shooting star. Built to stay cheap: merged geometry, instancing, one particle system
   moved entirely in its shader, and the scene only draws while the hub is on screen. ---------- */
const LAIR_T = { value: 0 };
/* a merged, vertex-coloured mesh from [geometry, colour] pairs (any geometry, indexed or not) */
function mergeColored(list) {
  let n = 0;
  const gs = list.map(([g, c]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, c]; });
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const [q, c] of gs) {
    const p = q.attributes.position.array, cc = lin(c);
    pos.set(p, o);
    for (let i = 0; i < p.length; i += 3) { col[o + i] = cc.r; col[o + i + 1] = cc.g; col[o + i + 2] = cc.b; }
    o += p.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}
/* the floating rock: rings of a wobbly profile that steps in at every stratum, so the cliff reads as layered ledges, and
   tapers to a broken point underneath. surf(a, t) gives the surface radius at angle a and depth fraction t */
function rockGeo(o) {
  const R = rng(o.seed), segs = o.segs, rings = o.rings, H = [];
  for (let k = 0; k < 6; k++) H.push([[1, 2, 3, 5, 7, 11][k], R() * 6.283, [0.09, 0.07, 0.05, 0.035, 0.025, 0.02][k] * (0.6 + R() * 0.8)]);
  const wob = (a, t) => { let s = 1; for (let i = 0; i < H.length; i++) s += H[i][2] * Math.sin(H[i][0] * a + H[i][1] + t * (i + 1) * 2.1); return s; };
  const bands = o.bands || 5;
  const prof = t => { const base = Math.pow(Math.max(0, 1 - t), 0.85) * (1 - 0.3 * t), step = 1 - o.ledge * ((t * bands) % 1); return o.rad * Math.max(0.015, base * step); };
  const surf = (a, t) => prof(t) * wob(a, t);
  const P = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, row = [];
    for (let j = 0; j < segs; j++) {
      const a = j / segs * Math.PI * 2, r = i === rings ? 0 : surf(a, t);
      const y = i === 0 ? 0 : -o.depth * t + Math.sin(a * 3 + i) * o.depth * 0.015 - (i === rings ? o.depth * 0.08 : 0);
      row.push([Math.cos(a) * r + (i === rings ? o.tipX || 0 : 0), y, Math.sin(a) * r]);
    }
    P.push(row);
  }
  const pos = [], col = [], tri = (a, b, c, cc) => { pos.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) col.push(cc.r, cc.g, cc.b); };
  const cols = o.cols.map(lin), top = lin(o.top), rim = lin(o.rim || o.top);
  for (let i = 0; i < rings; i++) {
    const t = (i + 0.5) / rings, band = Math.floor(t * bands), base = cols[band % cols.length], dark = Math.min(0.7, t * 0.75);
    for (let j = 0; j < segs; j++) {
      const j2 = (j + 1) % segs, a = P[i][j], b = P[i][j2], c = P[i + 1][j], d = P[i + 1][j2];
      const cc = new THREE.Color().copy(i === 0 ? rim : base).multiplyScalar((1 - dark) * (0.88 + R() * 0.24));
      tri(a, c, b, cc); tri(b, c, d, cc);
    }
  }
  const ctr = [0, o.dome || 0.04, 0];
  for (let j = 0; j < segs; j++) { const cc = new THREE.Color().copy(top).multiplyScalar(0.9 + R() * 0.2); tri(ctr, P[0][j], P[0][(j + 1) % segs], cc); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); g.computeBoundingSphere();
  return { geo: g, surf, depth: o.depth, bands };
}
/* glowing rune veins: zigzag ribbons just proud of the cliff face along the strata, with short cracks running down */
function veinGeo(rk, R, n, w) {
  const pos = [], col = [];
  const put = (pts, wd, c) => { const cc = lin(c); for (let i = 0; i < pts.length - 1; i++) { const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1], up = wd / 2; const q = [[ax, ay - up, az], [bx, by - up, bz], [bx, by + up, bz], [ax, ay + up, az]]; pos.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); for (let k = 0; k < 6; k++) col.push(cc.r, cc.g, cc.b); } };
  const at = (a, t, k) => { const r = rk.surf(a, t) * (k || 1.035); return [Math.cos(a) * r, -rk.depth * t, Math.sin(a) * r]; };
  for (let v = 0; v < n; v++) {
    const band = 1 + Math.floor(R() * (rk.bands - 2)), t0 = (band + 0.12 + R() * 0.25) / rk.bands, a0 = R() * Math.PI * 2, len = 0.5 + R() * 0.9, steps = 9;
    const c = R() < 0.75 ? '#ff9a3a' : '#ffd26a', pts = [];
    for (let s = 0; s <= steps; s++) pts.push(at(a0 + len * s / steps, t0 + (s % 2 ? 0.018 : -0.012) + (R() - 0.5) * 0.01));
    put(pts, w, c);
    for (let b = 0; b < 2; b++) { const as = a0 + len * (0.2 + R() * 0.6), down = []; for (let s = 0; s < 4; s++) down.push(at(as + (R() - 0.5) * 0.06, t0 + s * 0.035)); put(down.map(p => [p[0], p[1], p[2]]), w * 0.7, c); }
    /* a rune glyph: a small diamond with a bar through it */
    const ga = a0 + len * 0.5, gt = t0 + 0.05, g0 = at(ga, gt - 0.03), g1 = at(ga + 0.05, gt), g2 = at(ga, gt + 0.03), g3 = at(ga - 0.05, gt);
    put([g0, g1, g2, g3, g0], w * 0.8, '#ffe08a');
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
/* one vertex-coloured kit made into meshes: the lit parts on a material of choice, the glowing parts on MAT.glow */
/* the lair is lit per vertex (Lambert): with flat faces it keeps the faceted look and costs far less per pixel */
let LAIR_LAM = null;
function lairLam() { return LAIR_LAM || (LAIR_LAM = new THREE.MeshLambertMaterial({ vertexColors: true })); }
function kitGroup(build, litMat) {
  const K = new Kit(); build(K);
  const def = kitToDef(K), g = new THREE.Group();
  for (const p of def.parts) for (const k in p.geos) { if (k === 'l') p.geos[k].computeVertexNormals(); g.add(new THREE.Mesh(p.geos[k], k === 'l' ? (litMat || lairLam()) : k === 'g' ? MAT.glow : MAT.add)); }
  return g;
}
/* a cylinder from a to b, for bones and claws */
function kitBone(K, part, col, a, b, r, kind) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP_V, d.normalize());
  K.add(part, 'cyl', col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, L, r], q, kind);
}
function kitHorn(K, part, col, a, b, r) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP_V, d.normalize());
  K.add(part, 'cone', col, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, L, r], q);
}
/* the dragon: an original crimson hoard-keeper lying curled on the gold. Facing +x; the neck and head are their own groups
   so the head can lift, and each eye is its own mesh so it can blink */
function buildLairDragon() {
  const SC1 = '#6a1a22', SC2 = '#521419', SC3 = '#7e2428', BEL = '#b88038', HORN = '#e8d8b4', SPINE = '#2a0810', MEM = '#4e0c18';
  const D = { root: new THREE.Group() };
  const body = kitGroup(K => {
    K.add('root', 'sph', SC1, [0, 0.95, 0], [2.3, 1.0, 1.3]);
    K.add('root', 'sph', SC3, [0.85, 1.08, 0.05], [1.25, 1.05, 1.12]);
    K.add('root', 'sph', BEL, [0.25, 0.68, 0.3], [2.0, 0.55, 0.85]);
    K.add('root', 'sph', SC2, [-0.8, 0.85, 0.42], [1.05, 0.92, 0.72]);
    K.add('root', 'sph', SC2, [-0.6, 0.45, 0.78], [0.72, 0.42, 0.45]);
    K.add('root', 'sph', SC1, [-0.25, 0.36, 0.98], [0.55, 0.24, 0.34]);
    for (let k = 0; k < 3; k++) kitHorn(K, 'root', HORN, [-0.05, 0.22, 0.88 + k * 0.1], [0.12, 0.16, 0.9 + k * 0.1], 0.05);
    /* front legs, the near one stretched out over the coins */
    K.add('root', 'sph', SC1, [0.98, 0.62, 0.62], [0.5, 0.75, 0.44], [0, 0, 0.35]);
    K.add('root', 'sph', SC2, [1.3, 0.2, 0.86], [0.75, 0.3, 0.32], [0, 0, -0.35]);
    K.add('root', 'sph', SC1, [1.68, 0.02, 0.95], [0.42, 0.2, 0.36]);
    for (let k = -1; k <= 1; k++) kitHorn(K, 'root', HORN, [1.82, 0.02, 0.95 + k * 0.11], [2.0, -0.08, 0.95 + k * 0.13], 0.055);
    K.add('root', 'sph', SC2, [1.1, 0.45, -0.5], [0.6, 0.6, 0.42]);
    K.add('root', 'sph', SC2, [1.45, 0.12, -0.42], [0.6, 0.26, 0.3], [0, 0, -0.3]);
    /* back spines */
    for (let k = 0; k < 9; k++) { const x = 1.35 - k * 0.32, y = 0.95 + 0.52 * Math.sqrt(Math.max(0.05, 1 - Math.pow(x / 1.45, 2))) + (x > 0.4 ? 0.1 : 0); kitHorn(K, 'root', SPINE, [x, y - 0.12, 0], [x - 0.16, y + 0.3 - Math.abs(k - 3) * 0.02, 0], 0.13); }
    /* the tail curls round the front of the hoard */
    const tail = new THREE.CatmullRomCurve3([[-1.1, 0.8, 0], [-1.85, 0.45, 0.35], [-2.15, 0.1, 1.2], [-1.6, -0.12, 2.0], [-0.5, -0.22, 2.3], [0.55, -0.28, 2.15], [1.15, -0.3, 1.8]].map(p => new THREE.Vector3(p[0], p[1], p[2])));
    const N = 30;
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = tail.getPoint(u), r = 0.4 * (1 - u) + 0.07;
      K.add('root', 'sphl', SC1, [p.x, p.y, p.z], [r * 2.1, r * 1.8, r * 2.1]);
      if (i % 4 === 0 && i < N - 1) { const tg = tail.getTangent(u); kitHorn(K, 'root', SPINE, [p.x, p.y + r * 0.7, p.z], [p.x - tg.x * r * 0.6, p.y + r * 0.7 + r * 0.8, p.z - tg.z * r * 0.6], r * 0.45); }
    }
    const e = tail.getPoint(1), tg = tail.getTangent(1);
    K.add('root', 'cone4', SPINE, [e.x + tg.x * 0.2, e.y + 0.05, e.z + tg.z * 0.2], [0.34, 0.42, 0.1], new THREE.Quaternion().setFromUnitVectors(UP_V, tg.clone().normalize()));
  });
  /* folded wings: a membrane of scalloped panels between three finger bones, the far one mirrored behind the back */
  const wingMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const wings = [];
  for (const sd of [1, -1]) {
    const z = v => [v[0], v[1], v[2] * sd];
    const S = z([0.6, 1.5, 0.42]), W = z([-0.4, 2.05, 0.62]), F = [z([-1.6, 1.95, 0.78]), z([-1.9, 1.35, 0.86]), z([-1.3, 0.95, 0.8])], B = z([-0.15, 1.15, 0.66]), C = z([-0.9, 1.5, 0.8]);
    const ring = [S, W, F[0]];
    const scal = (a, b) => [(a[0] + b[0]) / 2 * 0.72 + C[0] * 0.28, (a[1] + b[1]) / 2 * 0.72 + C[1] * 0.28, (a[2] + b[2]) / 2];
    ring.push(scal(F[0], F[1]), F[1], scal(F[1], F[2]), F[2], scal(F[2], B), B);
    const pos = [];
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; pos.push(...C, ...a, ...b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const cm = lin(sd > 0 ? MEM : '#34060e'), ce = lin(sd > 0 ? '#a8283a' : '#5a1020'), cc = []; for (let i = 0; i < pos.length / 3; i++) { const q = i % 3 ? ce : cm; cc.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    const wg = new THREE.Group(); wg.add(new THREE.Mesh(g, wingMat));
    wg.add(kitGroup(K => { kitBone(K, 'root', SC1, S, W, 0.12); for (const f of F) kitBone(K, 'root', SC2, W, f, 0.06); kitHorn(K, 'root', HORN, W, [W[0] + 0.12, W[1] + 0.3, W[2]], 0.08); }));
    wings.push(wg); D.root.add(wg);
  }
  /* neck and head: the neck turns toward the viewer, pitch lifts it; the head stays roughly level */
  const yaw = new THREE.Group(); yaw.position.set(1.3, 1.3, 0.12); yaw.rotation.y = -0.8;
  const pitch = new THREE.Group(); yaw.add(pitch);
  pitch.add(kitGroup(K => {
    for (let k = 0; k <= 7; k++) { const x = k * 0.19, r = 0.44 - k * 0.022, hy = Math.sin(k / 7 * Math.PI) * 0.22; K.add('root', 'sph', k % 2 ? SC1 : SC3, [x, hy, 0], [r * 2, r * 1.9, r * 1.9]); if (k > 0) kitHorn(K, 'root', SPINE, [x, hy + r * 0.85, 0], [x - 0.12, hy + r * 0.85 + 0.24, 0], 0.09); }
    K.add('root', 'sph', BEL, [0.75, -0.2, 0], [1.4, 0.32, 0.5]);
  }));
  const head = new THREE.Group(); head.position.set(1.5, 0.02, 0); pitch.add(head);
  head.add(kitGroup(K => {
    K.add('root', 'sph', SC3, [0.2, 0.06, 0], [0.8, 0.55, 0.62]);
    K.add('root', 'sph', SC1, [0.66, 0.0, 0], [0.78, 0.34, 0.42]);
    K.add('root', 'sph', SC2, [0.95, 0.02, 0], [0.32, 0.26, 0.34]);
    K.add('root', 'sph', BEL, [0.55, -0.18, 0], [0.8, 0.18, 0.36]);
    for (const s of [1, -1]) {
      K.add('root', 'sph', SPINE, [0.42, 0.22, 0.19 * s], [0.38, 0.12, 0.13]);
      kitHorn(K, 'root', HORN, [0.05, 0.25, 0.2 * s], [-0.55, 0.62, 0.32 * s], 0.13);
      kitHorn(K, 'root', HORN, [0.0, 0.1, 0.26 * s], [-0.42, 0.18, 0.46 * s], 0.08);
      kitHorn(K, 'root', SC2, [0.15, -0.05, 0.27 * s], [-0.15, -0.12, 0.45 * s], 0.09);
      for (let k = 0; k < 3; k++) kitHorn(K, 'root', '#fff6e0', [0.72 + k * 0.1, -0.1, 0.16 * s], [0.74 + k * 0.1, -0.2, 0.16 * s], 0.035);
      K.add('root', 'sph', '#ffb030', [1.05, 0.08, 0.09 * s], [0.06, 0.05, 0.05], null, 'g');
    }
  }));
  const eyes = [];
  for (const s of [1, -1]) {
    const e = kitGroup(K => { K.add('root', 'sph', '#ffb22a', [0, 0, 0], [0.16, 0.11, 0.1], null, 'g'); K.add('root', 'box', '#1a0400', [0.02, 0, 0.035 * s], [0.025, 0.1, 0.04]); });
    e.position.set(0.48, 0.14, 0.27 * s); head.add(e); eyes.push(e);
  }
  const glowT = dotTexture();
  const eyeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xff9a2a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  eyeGlow.scale.set(1.1, 0.6, 1); eyeGlow.position.set(0.5, 0.14, 0); head.add(eyeGlow);
  D.root.add(body, yaw);
  Object.assign(D, { body, wings, yaw, pitch, head, eyes, eyeGlow, lift: 0, liftT: 0, nextLift: 6 + Math.random() * 5, blinkT: 0, nextBlink: 2 + Math.random() * 3 });
  return D;
}
/* a soft puffy cloud on a canvas */
function cloudTexture() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
  const x = cv.getContext('2d'), R = rng(77);
  for (let i = 0; i < 26; i++) {
    const px = 40 + R() * 176, py = 50 + R() * 40 - Math.sin((px - 40) / 176 * Math.PI) * 18, r = 18 + R() * 30;
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.6, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return t;
}
/* a vertical streak that fades at both ends and the sides, for god rays and the shooting star */
function streakTexture(horizontal) {
  const cv = document.createElement('canvas'); cv.width = horizontal ? 128 : 32; cv.height = horizontal ? 16 : 128;
  const x = cv.getContext('2d'), img = x.createImageData(cv.width, cv.height);
  for (let j = 0; j < cv.height; j++) for (let i = 0; i < cv.width; i++) {
    const u = i / (cv.width - 1), v = j / (cv.height - 1), along = horizontal ? u : v, across = horizontal ? v : u;
    const a = Math.exp(-Math.pow((across - 0.5) * 4.2, 2)) * (horizontal ? Math.pow(along, 2.2) : Math.sin(along * Math.PI) * (1 - along * 0.5));
    const k = (j * cv.width + i) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = 255; img.data[k + 3] = Math.round(a * 255);
  }
  x.putImageData(img, 0, 0);
  return new THREE.CanvasTexture(cv);
}
/* a card face with its art (the same framing as the featured card) */
function lairCardCanvas(id, a, img, pop, W) {
  const H = Math.round(W * 1.4), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), c = CARD[id], k = W / 300;
  const g = x.createLinearGradient(0, 0, W, H), fc = c.r === TOP ? ['#ffe08a', TOP_COL, '#6a0e1e'] : [lt(RAR[c.r].col, 0.4), RAR[c.r].col, dk(RAR[c.r].col, 0.3)];
  fc.forEach((cc, i) => g.addColorStop(i / 2, cc)); x.fillStyle = g; rrp(x, 0, 0, W, H, 20 * k); x.fill();
  const m = 14 * k, iw = W - 2 * m, ih = H - 2 * m;
  x.save(); rrp(x, m, m, iw, ih, 12 * k); x.clip(); if (img && img.width) x.drawImage(img, m, m, iw, ih); x.restore();
  if (pop && pop.width) { const s2 = a.ps || 1.12, X = m + iw * a.ax / 100, Y = m + ih * a.ay / 100; x.save(); x.translate(X, Y); x.scale(s2, s2); x.translate(-X, -Y); x.drawImage(pop, m, m, iw, ih); x.restore(); }
  return cv;
}
function lairLoadArt(id, cb) {
  artURL(id).then(a => {
    const img = new Image(), pop = a.pop ? new Image() : null;
    let left = pop ? 2 : 1;
    const done = () => { if (!--left) cb(a, img, pop); };
    img.onload = done; img.onerror = done; img.src = a.bg;
    if (pop) { pop.onload = done; pop.onerror = done; pop.src = a.pop; }
  });
}
/* a card material with a band of foil light running across it */
function glintMaterial(map, ph, k) {
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = LAIR_T; sh.uniforms.uPh = { value: ph }; sh.uniforms.uK = { value: k || 0.75 };
    sh.fragmentShader = 'uniform float uT;\nuniform float uPh;\nuniform float uK;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', [
      '#include <dithering_fragment>',
      '  float gb = fract(vUv.x * 0.55 + vUv.y * 0.75 - uT * 0.13 + uPh);',
      '  float gl = pow(max(0.0, 1.0 - abs(gb - 0.5) * 9.0), 3.0);',
      '  vec3 rb = 0.5 + 0.5 * cos(6.2831 * (vUv.y + uT * 0.05 + vec3(0.0, 0.33, 0.67)));',
      '  gl_FragColor.rgb += gl * mix(vec3(1.0, 0.96, 0.85), rb, 0.35) * uK;'].join('\n'));
  };
  return m;
}
/* every moving speck in the scene in one draw: embers off the hoard, fireflies, glowing drips from the stalactites,
   sparkles rising in the light beam and the burst when the featured card is tapped. The shader moves them all */
function lairParticles(spec) {
  const n = spec.length, pos = new Float32Array(n * 3), P = new Float32Array(n * 4), C = new Float32Array(n * 3), Sz = new Float32Array(n);
  spec.forEach((s, i) => { pos.set(s.p, i * 3); P.set([s.ty, s.sp, s.ph, s.am], i * 4); const c = lin(s.c); C.set([c.r, c.g, c.b], i * 3); Sz[i] = s.s; });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aP', new THREE.BufferAttribute(P, 4));
  g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aS', new THREE.BufferAttribute(Sz, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 20);
  const U = { uT: { value: 0 }, uBurst: { value: -99 }, uBurstO: { value: new THREE.Vector3() }, uPx: { value: 400 } };
  const m = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: [
      'attribute vec4 aP; attribute vec3 aC; attribute float aS;',
      'uniform float uT; uniform float uBurst; uniform vec3 uBurstO; uniform float uPx;',
      'varying vec3 vC; varying float vA;',
      'void main() {',
      '  vec3 p = position; float ty = aP.x, sp = aP.y, ph = aP.z, am = aP.w, a = 1.0;',
      '  if (ty < 0.5) { float h = fract(uT * sp + ph); p += vec3(sin(uT * 1.3 + ph * 7.0) * am, h * 3.2, cos(uT * 1.1 + ph * 5.0) * am); a = sin(h * 3.1416); }',
      '  else if (ty < 1.5) { p += vec3(sin(uT * 0.5 * sp + ph * 6.0) * am, sin(uT * 0.8 * sp + ph * 2.0) * am * 0.4, cos(uT * 0.45 * sp + ph * 3.0) * am); a = 0.25 + 0.75 * pow(0.5 + 0.5 * sin(uT * 2.0 * sp + ph * 9.0), 3.0); }',
      '  else if (ty < 2.5) { float h = fract(uT * sp + ph); p.y -= h * h * 2.4; a = (1.0 - h) * smoothstep(0.0, 0.08, h); }',
      '  else if (ty < 3.5) { float h = fract(uT * sp + ph); float an = ph * 6.283 + uT * 0.8; p += vec3(cos(an) * am, h * 3.0, sin(an) * am); a = sin(h * 3.1416); }',
      '  else if (ty < 4.5) { float k = uT - uBurst; p = uBurstO + position * k * 2.4 - vec3(0.0, k * k * 1.1, 0.0); a = k < 0.0 ? 0.0 : clamp(1.0 - k / 1.1, 0.0, 1.0); }',
      '  else { float w = sin(uT * sp + ph * 6.283); a = pow(max(0.0, w), 14.0); }',
      '  vC = aC; vA = a;',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  gl_PointSize = a > 0.0 ? aS * uPx / -mv.z : 0.0;',
      '}'].join('\n'),
    fragmentShader: [
      'varying vec3 vC; varying float vA;',
      'void main() { float d = length(gl_PointCoord - 0.5); float g = smoothstep(0.5, 0.0, d); g *= g; gl_FragColor = vec4(vC * g * vA * 1.7, 1.0); }'].join('\n')
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return { pts, U };
}
function makeHubScene() {
  const scene = new THREE.Scene();
  scene.background = lairSky(['#070616', '#16123e', '#3a2460', '#7a3a58']);
  scene.fog = new THREE.Fog(0x1a1240, 16, 46);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  const hemi = new THREE.HemisphereLight(0xc8b8ff, 0x3a1a20, 0.85); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe0b0, 1.25); key.position.set(-5, 9, 7); scene.add(key);
  const rim = new THREE.DirectionalLight(0x8af0ff, 1.0); rim.position.set(6, 3, -7); scene.add(rim);
  const world = new THREE.Group(); scene.add(world);
  const isle = new THREE.Group(); world.add(isle);
  const R = rng(4242);
  /* the cliff, its veins, and the underside */
  const rk = rockGeo({ seed: 11, rad: 3.15, depth: 4.4, segs: 30, rings: 15, ledge: 0.12, bands: 5, cols: ['#3e3150', '#2f2540', '#4a3a5c', '#2a2038', '#40324e'], top: '#3a2e3c', rim: '#3a3442', dome: 0.06 });
  isle.add(new THREE.Mesh(rk.geo, lairLam()));
  const veinMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  isle.add(new THREE.Mesh(veinGeo(rk, R, 16, 0.07), veinMat));
  const tips = [], under = [];
  for (let i = 0; i < 26; i++) {
    const a = R() * Math.PI * 2, t = 0.35 + R() * 0.55, r = rk.surf(a, t) * 0.82, y = -rk.depth * t, len = 0.5 + R() * 1.1 * (1 - t * 0.5);
    const cg = new THREE.ConeGeometry(0.14 + R() * 0.12, len, 5); cg.rotateX(Math.PI); cg.translate(Math.cos(a) * r, y - len / 2, Math.sin(a) * r);
    under.push([cg, R() < 0.5 ? '#2a1e34' : '#3a2a44']);
    if (tips.length < 14) tips.push([Math.cos(a) * r, y - len, Math.sin(a) * r]);
  }
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2 + R() * 0.4, r0 = rk.surf(a, 0.06) * 0.98, sw = (R() - 0.5) * 0.9, drop = 0.6 + R() * 0.9;
    const pts = [[r0, -0.2], [r0 * 1.05, -0.7], [r0 * 1.0 + sw * 0.3, -0.7 - drop * 0.5], [r0 * 0.92 + sw, -0.6 - drop]].map(([rr, y], k) => new THREE.Vector3(Math.cos(a + k * 0.05 * sw) * rr, y, Math.sin(a + k * 0.05 * sw) * rr));
    under.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.055 - (i % 3) * 0.01, 5), i % 2 ? '#4a3020' : '#3a2418']);
  }
  const ug = mergeColored(under); ug.computeVertexNormals(); isle.add(new THREE.Mesh(ug, lairLam()));
  /* glowing crystal clusters growing out of the cliff ledges, in one instanced draw, each with a soft halo */
  const xM = new THREE.Matrix4(), xQ = new THREE.Quaternion(), xV = new THREE.Vector3(), XC = ['#7ae8ff', '#c88aff', '#ff9ad8', '#8affc8'], NX = 22, xtal = [];
  const crystals = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), NX);
  for (let i = 0; i < NX; i++) {
    const cl = Math.floor(i / 3), a = cl * 2.27 + (i % 3) * 0.09, t = ((cl % 4) + 1.05) / rk.bands, r = rk.surf(a, t) * 1.0, y = -rk.depth * t + 0.02;
    const tilt = new THREE.Euler((i % 3 - 1) * 0.45, a, -0.5 - (i % 3) * 0.15);
    xV.set(Math.cos(a) * r, y + 0.12, Math.sin(a) * r); xQ.setFromEuler(tilt);
    crystals.setMatrixAt(i, xM.compose(xV, xQ, new THREE.Vector3(0.7, 2.2 + (i % 3) * 0.8, 0.7).multiplyScalar(0.8 + (i % 2) * 0.35)));
    crystals.setColorAt(i, lin(XC[cl % XC.length]));
    if (i % 3 === 0) xtal.push([xV.x * 1.04, xV.y + 0.15, xV.z * 1.04, XC[cl % XC.length]]);
  }
  isle.add(crystals);
  /* the hoard: a mound of faceted gold, coins spilling over it, gems and two chests */
  const goldM = new THREE.MeshPhongMaterial({ color: 0xb8780e, specular: 0x9a7030, shininess: 28, flatShading: true, emissive: 0x2a1200 });
  const mg = new THREE.SphereGeometry(1, 26, 9, 0, Math.PI * 2, 0, Math.PI / 2), mp = mg.attributes.position;
  for (let i = 0; i < mp.count; i++) { const y = mp.getY(i); if (y > 0.02) { const k = 1 + (Math.sin(mp.getX(i) * 9.1) * Math.cos(mp.getZ(i) * 7.3) + Math.sin((mp.getX(i) + mp.getZ(i)) * 13.7)) * 0.07; mp.setY(i, y * k); mp.setX(i, mp.getX(i) * (1 + (k - 1) * 0.4)); } }
  mg.computeVertexNormals();
  const mound = new THREE.Mesh(mg, new THREE.MeshLambertMaterial({ color: 0xa8640a, emissive: 0x4a1e00 })); mound.scale.set(2.2, 0.8, 1.9); mound.position.y = 0.02; isle.add(mound);
  const coinGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.03, 7, 1), NC = 200;
  const coins = new THREE.InstancedMesh(coinGeo, new THREE.MeshPhongMaterial({ color: 0xc07c0a, specular: 0xffd890, shininess: 60, emissive: 0x3a1800 }), NC);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < NC; i++) {
    const ph = R() * Math.PI * 2, u = i < 160 ? Math.sqrt(R()) * 1.02 : 1.02 + R() * 0.35, y = u < 1 ? 0.8 * Math.sqrt(1 - u * u) : 0.03;
    V.set(Math.cos(ph) * u * 2.2, y + 0.02, Math.sin(ph) * u * 1.9); E.set((R() - 0.5) * 1.3, R() * 3, (R() - 0.5) * 1.3); Q.setFromEuler(E);
    coins.setMatrixAt(i, M4.compose(V, Q, S1));
  }
  isle.add(coins);
  const GEMC = ['#ff3a6a', '#3ad8ff', '#7aff6a', '#c87aff', '#ffd23a', '#ff8a2a'], NG = 28;
  const gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshPhongMaterial({ specular: 0xffffff, shininess: 120, flatShading: true, emissive: 0x201020 }), NG);
  for (let i = 0; i < NG; i++) {
    const ph = R() * Math.PI * 2, u = Math.sqrt(R()) * 1.05, y = u < 1 ? 0.8 * Math.sqrt(1 - u * u) : 0.05;
    V.set(Math.cos(ph) * u * 2.2, y + 0.06, Math.sin(ph) * u * 1.9); E.set(R(), R(), R()); Q.setFromEuler(E);
    gems.setMatrixAt(i, M4.compose(V, Q, new THREE.Vector3(1, 1.4, 1).multiplyScalar(0.8 + R() * 0.7))); gems.setColorAt(i, lin(GEMC[i % GEMC.length]));
  }
  isle.add(gems);
  const chests = kitGroup(K => {
    const chest = (x, z, ry, open) => {
      const Qy = a => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, a || 0)), rot = (px, pz) => [x + px * Math.cos(ry) + pz * Math.sin(ry), z - px * Math.sin(ry) + pz * Math.cos(ry)];
      const at = (px, y, pz) => { const [a, b] = rot(px, pz); return [a, y, b]; };
      K.add('root', 'box', '#6a3418', at(0, 0.24, 0), [0.78, 0.46, 0.52], Qy());
      for (const bx of [-0.3, 0, 0.3]) K.add('root', 'box', '#f2c046', at(bx, 0.24, 0), [0.07, 0.48, 0.54], Qy());
      if (open) {
        K.add('root', 'box', '#ffe08a', at(0, 0.47, 0), [0.7, 0.04, 0.44], Qy(), 'g');
        K.add('root', 'box', '#5a2c14', at(0, 0.72, -0.3), [0.78, 0.5, 0.06], new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, ry, 0)));
      } else {
        K.add('root', 'cyl', '#7a3c1c', at(0, 0.47, 0), [0.52, 0.78, 0.5], new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, Math.PI / 2)));
        K.add('root', 'box', '#f2c046', at(0, 0.42, 0.27), [0.12, 0.14, 0.04], Qy());
      }
    };
    chest(-1.75, 1.05, 0.5, true); chest(1.95, -0.55, -0.6, false);
  });
  isle.add(chests);
  /* the hoard's warm light comes from a low directional fill rather than a point light, which costs every lit pixel */
  const goldFill = new THREE.DirectionalLight(0xff9a40, 0.55); goldFill.position.set(0.5, -1, 3); scene.add(goldFill);
  const glowT = dotTexture();
  const sprite = (col, sx, sy, p, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.set(sx, sy, 1); s.position.set(p[0], p[1], p[2]); return s; };
  const hoardGlow = sprite(0xff9a30, 5.6, 2.4, [0, 0.8, 0.4], 0.34); isle.add(hoardGlow);
  const xGlows = xtal.map(([x0, y0, z0, c]) => { const s = sprite(new THREE.Color(c).getHex(), 1.3, 1.3, [x0, y0, z0], 0.5); isle.add(s); return s; });
  isle.add(sprite(0xffe08a, 1.6, 1.0, [-1.75, 0.6, 1.05], 0.7));
  /* the dragon on the gold */
  const DR = buildLairDragon(); DR.root.position.set(0.35, 0.5, -0.65); DR.root.rotation.y = 0.12; isle.add(DR.root);
  /* the fire banked in its chest glows through the scales with every breath */
  const chestGlow = sprite(0xff6a1a, 2.2, 1.5, [0.9, 0.85, 0.7], 0.4); DR.root.add(chestGlow);
  /* the featured card in a shaft of light */
  const FX = -1.55, FY = 2.85, FZ = 1.55;
  const beamM = new THREE.ShaderMaterial({
    uniforms: { uT: LAIR_T, uC: { value: new THREE.Color(0xffe6a8) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; varying float vF; void main() { vUv = uv; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = max(0.0, dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec2 vUv; varying float vF; void main() { float a = smoothstep(0.0, 0.22, vUv.y) * (0.35 + 0.65 * (1.0 - vUv.y)) * pow(vF, 1.6); a *= 0.8 + 0.2 * sin(uT * 1.7 + vUv.x * 25.0); gl_FragColor = vec4(uC * a * 0.42, 1.0); }'
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.05, 6.2, 18, 1, true), beamM); beam.position.set(FX, FY + 1.6, FZ); world.add(beam);
  const rayT = streakTexture(false), rays = new THREE.Group(); rays.position.set(FX, FY + 1.3, FZ);
  const rayM = new THREE.MeshBasicMaterial({ map: rayT, color: 0xffe6b0, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.28 + (i % 2) * 0.14, 6), rayM); const a = i / 4 * Math.PI; p.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); p.rotation.set(0, -a, (i % 2 ? 1 : -1) * 0.1); rays.add(p); }
  world.add(rays);
  const backMat = new THREE.MeshBasicMaterial({ map: cardBackTexture(), transparent: true, toneMapped: false });
  const featMat = glintMaterial(cardBackTexture(), 0.3, 0.4);
  const feat = new THREE.Group();
  const featFront = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.61), featMat);
  const featBack = new THREE.Mesh(featFront.geometry, backMat); featBack.rotation.y = Math.PI;
  const featGlow = sprite(0xffd070, 3.0, 3.4, [0, 0, -0.06], 0.55);
  feat.add(featGlow, featFront, featBack); feat.position.set(FX, FY, FZ); feat.visible = false; world.add(feat);
  /* the showcase: the player's best pulls (or card backs) slowly orbiting */
  const orbit = new THREE.Group(); world.add(orbit);
  const cardGeo = new THREE.PlaneGeometry(0.66, 0.92), cards = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Group(), fm = glintMaterial(cardBackTexture(), i * 0.17), f = new THREE.Mesh(cardGeo, fm), b = new THREE.Mesh(cardGeo, backMat); b.rotation.y = Math.PI;
    const halo = sprite(0xffd890, 1.25, 1.55, [0, 0, -0.04], 0.28); m.add(halo, f, b); m.userData = { a: i / 6 * Math.PI * 2, y: 1.6 + (i % 3) * 0.45, fm, id: null }; orbit.add(m); cards.push(m);
  }
  /* far islands and the sky (the sea of clouds below is painted into the sky backdrop, so it costs nothing per frame) */
  const cq = [];
  for (let i = 0; i < 3; i++) { const w = 6 + i * 1.5, p = new THREE.PlaneGeometry(w, w * 0.4); p.translate((i - 1) * 3.2, -5.2 - (i % 2) * 0.6, -0.5 - i * 0.8); cq.push(p); }
  const clouds = new THREE.Mesh(mergeUV(cq), new THREE.MeshBasicMaterial({ map: cloudTexture(), color: 0x6a5a9e, transparent: true, opacity: 0.42, depthWrite: false }));
  world.add(clouds);
  const mini = rockGeo({ seed: 5, rad: 1, depth: 1.7, segs: 10, rings: 5, ledge: 0.1, bands: 3, cols: ['#4a3c58', '#3a2e48', '#56466a'], top: '#4a6a3a', rim: '#5a7a46', dome: 0.15 });
  const MINI = [[-11, 3, -14, 1], [-7, 6.5, -22, 1.2], [7, 7.5, -26, 1.1], [-13, -2.5, -6, 0.8], [3, -3.5, -16, 0.7], [-15, 1, -20, 0.9]];
  const minis = new THREE.InstancedMesh(mini.geo, lairLam(), MINI.length); world.add(minis);
  const stars = starField(650, 34, 0.2, ['#ffffff', '#fff2c0', '#c8e0ff', '#ffc8f0']); scene.add(stars);
  const bigStars = starField(70, 32, 0.5, ['#ffffff', '#ffe8b0', '#b8d8ff']); scene.add(bigStars);
  const shoot = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.06), new THREE.MeshBasicMaterial({ map: streakTexture(true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false }));
  shoot.visible = false; scene.add(shoot);
  /* the particles */
  const spec = [];
  for (let i = 0; i < 70; i++) { const a = R() * 6.283, u = Math.sqrt(R()) * 1.7; spec.push({ ty: 0, p: [Math.cos(a) * u, 0.4, Math.sin(a) * u * 0.9], sp: 0.07 + R() * 0.1, ph: R(), am: 0.25 + R() * 0.3, c: R() < 0.6 ? '#ff8a2a' : '#ffd060', s: 0.06 + R() * 0.05 }); }
  for (let i = 0; i < 32; i++) { const a = R() * 6.283, u = 3.6 + R() * 2.4; spec.push({ ty: 1, p: [Math.cos(a) * u, -1.5 + R() * 4.5, Math.sin(a) * u], sp: 0.6 + R() * 0.8, ph: R() * 6, am: 0.4 + R() * 0.6, c: R() < 0.5 ? '#b8ff7a' : '#7affe0', s: 0.08 + R() * 0.05 }); }
  for (const t of tips) spec.push({ ty: 2, p: t, sp: 0.18 + R() * 0.25, ph: R(), am: 0, c: R() < 0.7 ? '#ffb050' : '#ffe08a', s: 0.07 });
  for (let i = 0; i < 36; i++) { const a = R() * 6.283, u = Math.sqrt(R()) * 0.98; spec.push({ ty: 5, p: [Math.cos(a) * u * 2.2, 0.8 * Math.sqrt(1 - u * u) + 0.08, Math.sin(a) * u * 1.9], sp: 0.6 + R() * 1.2, ph: R(), am: 0, c: R() < 0.7 ? '#fff6d0' : '#ffd060', s: 0.22 + R() * 0.12 }); }
  for (let i = 0; i < 40; i++) spec.push({ ty: 3, p: [FX, 0.9, FZ], sp: 0.1 + R() * 0.15, ph: R(), am: 0.15 + R() * 0.75, c: R() < 0.5 ? '#fff2c0' : '#ffd070', s: 0.045 + R() * 0.04 });
  for (let i = 0; i < 40; i++) { V.set(R() - 0.5, R() - 0.3, R() - 0.5).normalize().multiplyScalar(0.4 + R() * 0.9); spec.push({ ty: 4, p: [V.x, V.y, V.z], sp: 0, ph: 0, am: 0, c: ['#ffffff', '#ffe08a', '#ffb0f0', '#9ae8ff'][i % 4], s: 0.1 + R() * 0.08 }); }
  const PS = lairParticles(spec); world.add(PS.pts);
  const H = { scene, camera, live: true, world, cards, featId: null, hemi, key, bg0: scene.background, DR };
  /* a shop theme recolours the sky and the light on the island */
  H.theme = c => { if (H.bgT && H.bgT !== H.bg0) H.bgT.dispose(); if (c) { H.bgT = lairSky([dk(c.b, 0.4), c.b, mix(c.b, c.a, 0.45), mix(c.a, '#ffffff', 0.15)]); scene.background = H.bgT; hemi.color.set(mix(c.a, '#ffffff', 0.5)); key.color.set(mix(c.a, '#fff0d0', 0.6)); } else { scene.background = H.bg0; hemi.color.set(0xc8b8ff); key.color.set(0xffe0b0); H.bgT = null; } SC.needs = true; };
  const showLoad = { busy: false, q: [] };
  const pumpShow = () => {
    if (showLoad.busy || !showLoad.q.length) return;
    showLoad.busy = true;
    const [m, id] = showLoad.q.shift();
    lairLoadArt(id, (a, img, pop) => {
      if (m.userData.id === id) { const t = new THREE.CanvasTexture(lairCardCanvas(id, a, img, pop, 150)); t.encoding = THREE.sRGBEncoding; const old = m.userData.fm.map; m.userData.fm.map = t; m.userData.fm.needsUpdate = true; if (old && old !== CARD_BACK_TEX) old.dispose(); SC.needs = true; }
      showLoad.busy = false; setTimeout(pumpShow, 120);
    });
  };
  /* the showcase holds the best distinct dragons the player owns, rarest first; card backs fill the rest */
  H.setShowcase = () => {
    if (!S || !S.cards) return;
    const seen = new Set(), list = S.cards.map(c => CARD[c.id]).filter(Boolean).sort((a, b) => rRank(b.r) - rRank(a.r) || (b.base || 0) - (a.base || 0)).filter(c => !seen.has(c.id) && seen.add(c.id)).map(c => c.id);
    const pick = list.filter(id => id !== H.featId).slice(0, cards.length), key2 = pick.join(',');
    if (key2 === H.showKey) return;
    H.showKey = key2;
    cards.forEach((m, i) => {
      const id = pick[i] || null;
      if (m.userData.id === id) return;
      m.userData.id = id;
      if (!id) { if (m.userData.fm.map !== CARD_BACK_TEX) { m.userData.fm.map = cardBackTexture(); m.userData.fm.needsUpdate = true; } return; }
      showLoad.q.push([m, id]);
    });
    setTimeout(pumpShow, 1500);
  };
  H.setFeatured = id => {
    if (H.featId !== id) {
      H.featId = id;
      lairLoadArt(id, (a, img, pop) => {
        if (H.featId !== id) return;
        if (featMat.map && featMat.map !== CARD_BACK_TEX) featMat.map.dispose();
        featMat.map = new THREE.CanvasTexture(lairCardCanvas(id, a, img, pop, 300)); featMat.map.encoding = THREE.sRGBEncoding; featMat.needsUpdate = true;
        featGlow.material.color.set(RAR[CARD[id].r].col);
        feat.visible = true; SC.needs = true;
      });
    }
    H.setShowcase();
  };
  /* tapping the featured card (or a showcase card) throws a burst of sparkles off it */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  window.addEventListener('pointerdown', e => {
    if (typeof UI === 'undefined' || UI.screen !== 'hub' || SC.cur !== H || !e.target || (e.target.closest && e.target.closest('button,a,input,select,textarea,.panel,.modal,#top,.wheelbtn,.hubrow,.tiles'))) return;
    ndc.set(e.clientX / GFX.w * 2 - 1, -(e.clientY / GFX.h) * 2 + 1); ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects([featFront, featBack].concat(cards.map(m => m.children[1])), false)[0];
    if (!hit) return;
    const o = hit.object === featFront || hit.object === featBack ? feat : hit.object.parent;
    world.worldToLocal(o.getWorldPosition(PS.U.uBurstO.value));
    PS.U.uBurst.value = PS.U.uT.value; H.pop = 1;
    if (typeof SFX !== 'undefined' && SFX.chime) SFX.chime(3);
  }, { passive: true });
  H.resize = (w, h) => {
    const portrait = h > w * 1.05, short = h < 520;
    camera.aspect = w / h;
    camera.fov = portrait ? 50 : 40;
    H.dist = portrait ? 14 : short ? 13.5 : 13;
    world.scale.setScalar(portrait ? 0.45 : 1);
    /* the island sits where the hub leaves room: left of the buttons on wide screens, top right beside the logo in portrait */
    const tx = portrait ? w * 0.62 : w * (w > 900 ? 0.33 : 0.3), ty = portrait ? h * 0.14 : h * (short ? 0.55 : 0.5);
    camera.setViewOffset(w, h, w / 2 - tx, h / 2 - ty, w, h);
    camera.updateProjectionMatrix();
    PS.U.uPx.value = h * GFX.dpr / (2 * Math.tan(camera.fov * Math.PI / 360)) * world.scale.x;
    H.portrait = portrait;
  };
  let shootAt = 4, shootT = -1;
  const sv = new THREE.Vector3(), sd = new THREE.Vector3();
  H.update = (dt, t) => {
    const rm = REDUCED, k = rm ? 0.25 : 1;
    LAIR_T.value += dt * k; PS.U.uT.value = LAIR_T.value; const T = LAIR_T.value;
    const drift = rm ? 0 : 1;
    camera.position.set(Math.sin(t * 0.07) * 1.3 * drift, 3.3 + Math.sin(t * 0.05) * 0.35 * drift, H.dist);
    camera.lookAt(0, 0.35, 0);
    isle.rotation.y = Math.sin(t * 0.04) * 0.28 * drift - 0.08;
    world.position.y = Math.sin(t * 0.6) * 0.06 * drift;
    veinMat.opacity = 0.7 + 0.3 * Math.sin(T * 1.6);
    hoardGlow.material.opacity = 0.3 + 0.07 * Math.sin(T * 2.3);
    chestGlow.material.opacity = 0.28 + 0.2 * (0.5 + 0.5 * Math.sin(T * 1.2)) + 0.25 * DR.lift;
    for (let i = 0; i < xGlows.length; i++) xGlows[i].material.opacity = 0.35 + 0.2 * Math.sin(T * 1.4 + i * 1.9);
    /* the dragon breathes, now and then lifts its head to look out, and blinks */
    const D = DR;
    D.body.scale.y = 1 + 0.018 * Math.sin(T * 1.2);
    if (!rm) {
      D.nextLift -= dt;
      if (D.nextLift <= 0 && !D.liftT) D.liftT = 0.0001;
      if (D.liftT) { D.liftT += dt; const lt2 = D.liftT; D.lift = lt2 < 2 ? smooth01(lt2 / 2) : lt2 < 6 ? 1 : lt2 < 8.2 ? 1 - smooth01((lt2 - 6) / 2.2) : 0; if (lt2 >= 8.2) { D.liftT = 0; D.nextLift = 9 + Math.random() * 9; } }
      D.nextBlink -= dt;
      if (D.nextBlink <= 0) { D.blinkT = 0.18; D.nextBlink = (D.lift > 0.5 ? 1.4 : 2.5) + Math.random() * 3.5; }
    }
    if (D.blinkT > 0) D.blinkT -= dt;
    const L = D.lift, bl = D.blinkT > 0 ? 0.12 : 1;
    D.pitch.rotation.z = -0.42 + 0.95 * L + Math.sin(T * 1.2) * 0.02;
    D.head.rotation.z = 0.38 - 0.85 * L;
    D.head.rotation.y = Math.sin(T * 0.4) * 0.08 + 0.35 * L;
    D.yaw.rotation.y = -0.8 + 0.25 * L;
    for (const e of D.eyes) e.scale.y = bl;
    D.eyeGlow.material.opacity = (0.35 + 0.45 * L) * bl;
    D.wings[0].rotation.z = 0.06 * L; D.wings[1].rotation.z = 0.06 * L;
    /* the showcase orbits, bobbing, and the featured card turns in its light */
    cards.forEach((m, i) => {
      const a = m.userData.a + T * 0.22;
      m.position.set(Math.cos(a) * 3.75, m.userData.y + Math.sin(T * 1.3 + i) * 0.16, Math.sin(a) * 3.75);
      m.rotation.set(0.12 * Math.sin(T + i), -a + Math.PI / 2 + Math.sin(T * 0.5 + i) * 0.5, 0.08);
    });
    feat.rotation.y = Math.sin(T * 0.5) * 0.55; feat.position.y = FY + Math.sin(T * 1.2) * 0.08;
    if (H.pop) { H.pop = Math.max(0, H.pop - dt * 2.5); feat.scale.setScalar(1 + 0.12 * Math.sin(H.pop * Math.PI)); }
    rays.rotation.y = T * 0.12;
    clouds.position.x = Math.sin(T * 0.05) * 0.8;
    for (let i = 0; i < MINI.length; i++) { const [x, y, z, s] = MINI[i]; V.set(x, y + Math.sin(T * 0.5 + i * 1.7) * 0.25, z); E.set(0, T * 0.03 + i, 0); Q.setFromEuler(E); minis.setMatrixAt(i, M4.compose(V, Q, S1.set(s, s, s))); }
    minis.instanceMatrix.needsUpdate = true; S1.set(1, 1, 1);
    stars.rotation.y = T * 0.008; bigStars.rotation.y = T * 0.008; bigStars.material.opacity = 0.75 + 0.25 * Math.sin(T * 1.7);
    /* the odd shooting star */
    if (!rm) {
      if (shootT < 0 && t > shootAt) { shootT = 0; sv.set(-14 + Math.random() * 22, 9 + Math.random() * 5, -22); sd.set(-1, -0.45 - Math.random() * 0.3, 0).normalize(); shoot.rotation.z = Math.atan2(sd.y, sd.x) + Math.PI; }
      if (shootT >= 0) {
        shootT += dt; const f = shootT / 0.9;
        shoot.visible = f < 1; shoot.position.copy(sv).addScaledVector(sd, f * 16); shoot.scale.set(4.5 * Math.sin(Math.min(1, f) * Math.PI) + 0.01, 1, 1);
        if (f >= 1) { shootT = -1; shootAt = t + 5 + Math.random() * 9; }
      }
    }
  };
  return H;
}
/* the sky backdrop: the gradient with a sea of soft clouds along the bottom */
function lairSky(stops) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const R = rng(99);
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 26; i++) {
    const px = R() * 300 - 22, py = 196 + layer * 18 + R() * 18, r = 14 + R() * 26 + layer * 6;
    const cg = x.createRadialGradient(px, py, 0, px, py, r); const a = 0.1 + layer * 0.04;
    cg.addColorStop(0, `rgba(${150 - layer * 20},${110 - layer * 15},${190 - layer * 15},${a})`); cg.addColorStop(1, 'rgba(150,110,190,0)');
    x.fillStyle = cg; x.fillRect(px - r, py - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return t;
}
function smooth01(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
/* plane geometries merged into one, keeping their uvs */
function mergeUV(list) {
  let n = 0; const qs = list.map(g => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return q; });
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0, u = 0;
  for (const q of qs) { pos.set(q.attributes.position.array, o); uv.set(q.attributes.uv.array, u); o += q.attributes.position.array.length; u += q.attributes.uv.array.length; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeBoundingSphere();
  return g;
}
