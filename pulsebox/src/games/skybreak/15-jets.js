/* ---------- 15-jets: jet models, paint, engine glow, cockpits ----------
   makeJet(id, look, lod) builds a jet procedurally from its JETS[].look recipe. Every part is generated as flat triangle
   arrays, then merged per material into a few meshes that are cached per jet + paint + lod and shared by every copy:
     lod 0/1: paint (canvas texture, control surfaces + swing wings animate through morph targets), trim (vertex colours),
              canopy glass, glow (one additive shader mesh: flames, nozzle glow, nav lights, underglow, halo)  = 4 draw calls
     lod 2:   one vertex-coloured body + the glow mesh = 2 draw calls
   Extra meshes only while needed: shield bubble (on hits), lightning aura (that cosmetic).
   Jets face −Z, +X is the right wing, +Y up. Sizes in metres from look.len / look.span. */
const JT = { geo: new Map(), tex: new Map(), mat: new Map(), thumbs: new Map(), env: null, envTex: null, glowMat: null, shieldGeo: null, ck: new Map(), q: null, m: null, v: null };
const JT_NOSE = { round: .2, sharp: .25, needle: .3, blunt: .15, facet: .26 };
const JT_LIGHT = { red: [1, .16, .12], green: [.2, 1, .35], white: [1, 1, 1] };
// a few hand-made differences so jets that share a recipe still read differently in silhouette
const JT_VAR = {
  j1: { dihedral: -4, finH: 1.15 }, j3: { sweep: 4, spine: 1 }, j4: { finCant: 6, finH: .95, tipCrop: .5 }, j5: { lerx: 1, finCant: 22, sweep: -3 },
  j6: { vCant: 58, tipChord: 1.3, finH: .9 }, j9: { finCant: 38, dihedral: 4 }, j10: { tipPods: 1, dihedral: 2 }, j12: { sweep: 14, vCant: 26, chine: 1.6, finH: 1.35 },
  j13: { finH: 1.2, spine: 1 }, j14: { finCant: 14, sweep: 6 }, j18: { finH: 1.1, spine: 1 }, j19: { finCant: 35, dihedral: 6 }, j20: { finCant: 42, sweep: 5 },
  j21: { sweep: -4 }, j22: { finCant: 10, sweep: 10, finH: .85 }, j23: { finCant: 18, lerx: 1 }, j0: { tipPods: 1 }, j2: { ventral: 1 }, j8: { ventral: 1, lerx: 1 }, j16: { finCant: 8 },
};
// fog helpers for the shader materials (same maths as three.js fog)
const JT_FOG_PARS = `
#ifdef USE_FOG
uniform vec3 fogColor; varying float vFd;
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear; uniform float fogFar;
#endif
#endif
float fxFog() {
#ifdef USE_FOG
#ifdef FOG_EXP2
  return 1.0 - exp(-fogDensity * fogDensity * vFd * vFd);
#else
  return smoothstep(fogNear, fogFar, vFd);
#endif
#else
  return 0.0;
#endif
}`;
const JT_FOG_V = `
#ifdef USE_FOG
varying float vFd;
#endif`;
function jtC(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
function jtArr(c) { return [c.r, c.g, c.b]; }
/* ---------- geometry helpers: a "part" is { p: [xyz...], n: [xyz...], role, c: [r,g,b], mv: [motions], mirror } ---------- */
function jtFromGeo(geo, mtx, role, c, o) {
  if (mtx) geo.applyMatrix4(mtx);
  let g = geo.index ? geo.toNonIndexed() : geo;
  if (o && o.flat) g.computeVertexNormals(); else if (!g.attributes.normal) g.computeVertexNormals();
  const pt = { p: Array.from(g.attributes.position.array), n: Array.from(g.attributes.normal.array), role, c: c || [1, 1, 1], mv: [], mirror: !!(o && o.mirror) };
  geo.dispose(); if (g !== geo) g.dispose();
  return pt;
}
function jtMtx(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ')), new THREE.Vector3(sx, sy, sz));
}
// transform a part (positions, normals, motion hinges) by a Matrix4
function jtXf(pt, m) {
  const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m);
  for (let i = 0; i < pt.p.length; i += 3) {
    v.set(pt.p[i], pt.p[i + 1], pt.p[i + 2]).applyMatrix4(m); pt.p[i] = v.x; pt.p[i + 1] = v.y; pt.p[i + 2] = v.z;
    v.set(pt.n[i], pt.n[i + 1], pt.n[i + 2]).applyMatrix3(nm).normalize(); pt.n[i] = v.x; pt.n[i + 1] = v.y; pt.n[i + 2] = v.z;
  }
  for (const mv of pt.mv) { mv.P = new THREE.Vector3(...mv.P).applyMatrix4(m).toArray(); mv.A = new THREE.Vector3(...mv.A).transformDirection(m).toArray(); }
  return pt;
}
// a thin slab from a planform polygon [[x,z]...] (x outward, z aft): bevelled edges, thickness t(x,z), flat shaded
function jtSlab(poly, tfn, role, c, edge = .3, inset = .16) {
  let P = poly.map(q => [q[0], q[1]]);
  let a2 = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a2 += p[0] * q[1] - q[0] * p[1]; }
  if (a2 > 0) P.reverse();
  const n = P.length, I = [];
  // inset each vertex along the bisector of the two inward edge normals (polygon is clockwise in x-z, so inward = left normal... checked below)
  const cx = P.reduce((s, p) => s + p[0], 0) / n, cz = P.reduce((s, p) => s + p[1], 0) / n;
  const nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; };
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[i], c2 = P[(i + 1) % n];
    let n1 = nrm(a, b), n2 = nrm(b, c2);
    let bx = n1[0] + n2[0], bz = n1[1] + n2[1]; const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
    const cosh = Math.max(.35, bx * n1[0] + bz * n1[1]);
    let d = inset / cosh;
    I.push([b[0] + bx * d, b[1] + bz * d]);
  }
  // make sure the inset went inward (it is inward when the inner ring is smaller)
  const area = Q => { let s = 0; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; s += p[0] * q[1] - q[0] * p[1]; } return Math.abs(s); };
  if (area(I) > area(P)) for (let i = 0; i < n; i++) { I[i][0] = 2 * P[i][0] - I[i][0]; I[i][1] = 2 * P[i][1] - I[i][1]; }
  const pos = [], tri = (A, B, C, ex, ey, ez) => {
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * ex + ny * ey + nz * ez < 0) pos.push(...A, ...C, ...B); else pos.push(...A, ...B, ...C);
  };
  const T = (q, k, s) => [q[0], s * tfn(q[0], q[1]) * k * .5, q[1]];
  const contour = I.map(q => new THREE.Vector2(q[0], q[1]));
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  for (const f of faces) { tri(T(I[f[0]], 1, 1), T(I[f[1]], 1, 1), T(I[f[2]], 1, 1), 0, 1, 0); tri(T(I[f[0]], 1, -1), T(I[f[1]], 1, -1), T(I[f[2]], 1, -1), 0, -1, 0); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, o1 = P[i], o2 = P[j], i1 = I[i], i2 = I[j];
    const ex = o2[1] - o1[1], ez = -(o2[0] - o1[0]);
    // outward direction for this edge: away from the inner ring
    const mx = (o1[0] + o2[0]) / 2 - (i1[0] + i2[0]) / 2, mz = (o1[1] + o2[1]) / 2 - (i1[1] + i2[1]) / 2;
    const sg = ex * mx + ez * mz >= 0 ? 1 : -1;
    for (const s of [1, -1]) { tri(T(o1, edge, s), T(o2, edge, s), T(i2, 1, s), mx, s * .6, mz); tri(T(o1, edge, s), T(i2, 1, s), T(i1, 1, s), mx, s * .6, mz); }
    tri(T(o1, edge, 1), T(o1, edge, -1), T(o2, edge, -1), ex * sg, 0, ez * sg); tri(T(o1, edge, 1), T(o2, edge, -1), T(o2, edge, 1), ex * sg, 0, ez * sg);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return jtFromGeo(g, null, role, c);
}
/* ---------- dimensions shared by every lod (also the paint texture's mapping) ---------- */
function jtDims(jet) {
  const k = jet.look, L = k.len, S = k.span, E = k.eng || 1, v = Object.assign({ sweep: 0, finH: 1, finCant: 0, dihedral: 0, spine: 0, ventral: 0, lerx: 0, chine: 1, tipPods: 0, tipChord: 1, tipCrop: 1 }, JT_VAR[jet.id] || {});
  const fw = k.wing === 'flyingwing';
  const W = L * (fw ? .085 : E === 1 ? .056 : E === 2 ? .076 : .086) * (k.nose === 'blunt' ? 1.1 : 1);
  const H = L * (fw ? .06 : .056) * (k.nose === 'blunt' ? 1.08 : 1);
  const noz = L * .065, zTail = L / 2 - noz, sn = JT_NOSE[k.nose] || .22;
  const finH = Math.max(1.3, L * (k.tail === 'single' ? .2 : k.tail === 'v' ? .15 : .16) * v.finH);
  const ringR = k.wing === 'ring' ? S / 2 * .93 : 0;
  const X = Math.max(S / 2, ringR) + .6, Y0 = -H * 2.6 - (ringR ? ringR : 0), Y1 = H * 1.6 + finH + (ringR ? ringR : 0);
  return { jet, k, L, S, E, v, W, H, noz, zTail, sn, finH, ringR, fw, dom: { z0: -L / 2 - .4, dz: L + .8, x: X, y0: Y0, dy: Y1 - Y0 } };
}
// fuselage cross-section at station s (0 nose → 1 tail)
function jtProf(D, s) {
  const k = D.k, sn = D.sn, W = D.W, H = D.H, E = D.E;
  let f = 1;
  if (s < sn) {
    const t = s / sn;
    f = k.nose === 'round' ? Math.sqrt(1 - (1 - t) * (1 - t)) : k.nose === 'blunt' ? Math.pow(1 - Math.pow(1 - t, 2.6), .5) : k.nose === 'needle' ? Math.pow(t, 1.1) : k.nose === 'facet' ? t : 1 - (1 - t) * (1 - t);
  }
  const mid = sm(cl((s - sn) / (.38 - sn), 0, 1)), tail = sm(cl((s - .7) / .3, 0, 1));
  const wn = s < sn ? f * .74 : lp(.74, 1, mid);
  let w = W * wn * lp(1, E === 1 ? .55 : .93, tail);
  let ht = H * (s < sn ? f * .8 : lp(.8, 1, mid)) * lp(1, .62, tail);
  let hb = H * .82 * (s < sn ? f * .85 : lp(.85, 1, mid)) * lp(1, .72, tail);
  // dorsal spine behind the canopy
  const sp = Math.exp(-Math.pow((s - .46) / .16, 2)) * (.18 + .22 * D.v.spine);
  ht += H * sp;
  const yc = (s < sn ? -H * .28 * (1 - s / sn) * (1 - s / sn) : 0) + H * .12 * tail;
  const n = k.nose === 'facet' ? 1.25 : lp(k.nose === 'blunt' ? 2.6 : 2.2, E > 1 ? 3 : 2.4, tail);
  const chine = (k.nose === 'facet' || k.nose === 'sharp' || k.nose === 'needle' ? .22 : .06) * D.v.chine * (1 - sm(cl((s - .2) / .45, 0, 1)));
  return { w, ht, hb, yc, n, chine };
}
function jtFuselage(D, M, K) {
  const L = D.L, pos = [], idx = [], rings = [];
  const st = []; for (let i = 0; i <= K; i++) { const u = i / K; st.push(Math.pow(u, 1.35)); }
  for (const s of st) {
    const pr = jtProf(D, s), z = -L / 2 + s * (D.zTail + L / 2), ring = [];
    for (let j = 0; j < M; j++) {
      const a = (j / M) * TAU + (D.k.nose === 'facet' ? PI / M : 0), cx = Math.cos(a), cy = Math.sin(a), e = 2 / pr.n;
      let x = pr.w * Math.sign(cx) * Math.pow(Math.abs(cx), e) * (1 + pr.chine * Math.pow(1 - Math.abs(cy), 6));
      const y = pr.yc + (cy > 0 ? pr.ht : pr.hb) * Math.sign(cy) * Math.pow(Math.abs(cy), e);
      ring.push(pos.length / 3); pos.push(x, y, z);
    }
    rings.push(ring);
  }
  const tc = pos.length / 3; pos.push(0, jtProf(D, 1).yc, D.zTail);
  const tri = (a, b, c) => idx.push(a, b, c);
  for (let i = 0; i < K; i++) for (let j = 0; j < M; j++) { const a = rings[i][j], b = rings[i][(j + 1) % M], c = rings[i + 1][j], d = rings[i + 1][(j + 1) % M]; tri(a, c, b); tri(b, c, d); }
  for (let j = 0; j < M; j++) tri(rings[K][j], tc, rings[K][(j + 1) % M]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // orient: outward normals
  g.computeVertexNormals();
  const n0 = g.attributes.normal; const mid = rings[Math.floor(K / 2)][0];
  if (n0.getX(mid) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  return jtFromGeo(g, null, 'main', null, { flat: D.k.nose === 'facet' });
}
// wing planforms (right side) → { poly, te: [[x,z],[x,z]] trailing-edge line for ailerons, ref, tip, pyl }
function jtPlanform(D, x0) {
  const L = D.L, S = D.S, semi = S / 2, b = semi - x0, w = D.k.wing, v = D.v, tan = d => Math.tan(d * DEG);
  const teZ = D.zTail - L * .03;
  let poly, te, tip;
  if (w === 'straight') { const le0 = -.07 * L, cr = .27 * L, ct = .16 * L, leT = le0 + b * tan(4 + v.sweep); poly = [[x0, le0], [semi, leT], [semi, leT + ct], [x0, le0 + cr]]; te = [[x0, le0 + cr], [semi, leT + ct]]; tip = [semi, leT + ct * .5]; }
  else if (w === 'swept') { const le0 = -.13 * L, cr = .34 * L, ct = .11 * L, leT = le0 + b * tan(38 + v.sweep); poly = [[x0, le0], [semi, leT], [semi, leT + ct], [x0, le0 + cr]]; te = [[x0, le0 + cr], [semi, leT + ct]]; tip = [semi, leT + ct * .5]; }
  else if (w === 'delta') { const le0 = -.2 * L - v.sweep * .01 * L, ct = .08 * L * v.tipChord * v.tipCrop + .02 * L; poly = [[x0, le0], [semi, teZ - ct], [semi, teZ], [x0, teZ]]; te = [[x0, teZ], [semi, teZ]]; tip = [semi, teZ - ct * .5]; }
  else if (w === 'cranked') { poly = [[x0 * .9, -.34 * L], [x0 + .22 * b, -.06 * L], [semi, .19 * L], [semi, .28 * L], [x0, teZ]]; te = [[x0, teZ], [semi, .28 * L]]; tip = [semi, .235 * L]; }
  else if (w === 'forward') { const tl = -.06 * L - v.sweep * .005 * L; poly = [[x0, -.2 * L], [x0 + .16 * b, .03 * L], [semi, tl], [semi, tl + .13 * L], [x0, teZ - .02 * L]]; te = [[x0 + .1 * b, lp(teZ - .02 * L, tl + .13 * L, .1)], [semi, tl + .13 * L]]; tip = [semi, tl + .065 * L]; }
  else if (w === 'stealth') { const tz = .12 * L + v.sweep * .01 * L; poly = [[x0, -.34 * L], [semi, tz], [semi, tz + .08 * L * v.tipChord], [x0 + .46 * b, tz - .01 * L], [x0, teZ + .02 * L]]; te = [[x0 + .46 * b, tz - .01 * L], [semi, tz + .08 * L * v.tipChord]]; tip = [semi, tz + .04 * L]; }
  else if (w === 'flyingwing') { poly = [[x0, -.44 * L], [semi, .16 * L], [semi, .3 * L], [x0 + .64 * b, .15 * L], [x0 + .34 * b, .36 * L], [x0, .2 * L]]; te = [[x0 + .64 * b, .15 * L], [semi, .3 * L]]; tip = [semi, .23 * L]; }
  else { const le0 = -.1 * L, cr = .3 * L, ct = .14 * L, leT = le0 + b * tan(18); poly = [[x0, le0], [semi, leT], [semi, leT + ct], [x0, le0 + cr]]; te = [[x0, le0 + cr], [semi, leT + ct]]; tip = [semi, leT + ct * .5]; }
  const at = f => [lp(te[0][0], te[1][0], f), lp(te[0][1], te[1][1], f)];
  // roundel spot and pylon spot: 60 % / 42 % of the exposed span, mid chord
  const midZ = x => { let zs = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; if ((p[0] - x) * (q[0] - x) <= 0 && p[0] !== q[0]) zs.push(lp(p[1], q[1], (x - p[0]) / (q[0] - p[0]))); } return zs.length ? (Math.min(...zs) + Math.max(...zs)) / 2 : 0; };
  const rx = x0 + .6 * b, px = x0 + .42 * b;
  return { poly, te, at, tip, ref: [rx, midZ(rx)], pyl: [px, midZ(px)] };
}
/* ---------- the model builder ---------- */
function jtBuild(jet, lod) {
  const D = jtDims(jet), k = D.k, L = D.L, S = D.S, E = D.E, v = D.v, parts = [];
  const M = lod === 0 ? 28 : lod === 1 ? 16 : 8, K = lod === 0 ? 34 : lod === 1 ? 22 : 10;
  const Mf = k.nose === 'facet' ? (lod === 2 ? 6 : 8) : M;
  const add = p => { parts.push(p); return p; };
  const TRIM = jtArr(jtC('#3a3f47')), DARK = jtArr(jtC('#15171b')), NOZ = jtArr(jtC('#5a5f66')), WHITE = jtArr(jtC('#e9edf2'));
  const stOf = z => (z + L / 2) / (D.zTail + L / 2);
  const info = { D, lights: [], nozzles: [], guns: [], pylons: [], tips: [] };
  // fuselage
  add(jtFuselage(D, Mf, K));
  // canopy (teardrop hemisphere) + frame
  const cs0 = D.sn + .02, czc = -L / 2 + (cs0 + .1) * (D.zTail + L / 2), cpr = jtProf(D, stOf(czc));
  const crx = Math.max(.42, cpr.w * .62), cry = Math.max(.5, L * .045) * (D.fw ? .8 : 1), crz = L * .1;
  const cy0 = cpr.yc + cpr.ht * .78;
  {
    const g = new THREE.SphereGeometry(1, lod === 2 ? 8 : M, lod === 2 ? 4 : Math.max(6, M / 2.5), 0, TAU, 0, PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let z = p.getZ(i); if (z > 0) z *= 1.7; p.setXYZ(i, p.getX(i) * crx, p.getY(i) * cry, z * crz); }
    g.computeVertexNormals(); add(jtFromGeo(g, jtMtx(0, cy0, czc), 'glass'));
    if (lod < 2) {
      for (const [zf, sc] of [[-.5, .87], [.35, .94]]) {
        const tg = new THREE.TorusGeometry(1, .05, 4, lod === 0 ? 16 : 10, PI);
        add(jtFromGeo(tg, jtMtx(0, cy0, czc + zf * crz, 0, 0, 0, crx * sc + .02, cry * sc + .02, 1.5), 'trim', DARK));
      }
    }
  }
  info.eyeY = cy0 + cry * .55; info.eyeZ = czc - crz * .15;
  // wings
  const wz = D.k.wing === 'flyingwing' ? 0 : -.02 * L, wpr = jtProf(D, stOf(wz)), x0 = Math.max(.3, wpr.w * .82);
  const wy = { straight: -.45, swept: -.1, delta: -.15, cranked: -.05, forward: -.2, stealth: 0, flyingwing: 0, gull: -.5, swing: .35, ring: 0 }[k.wing] * D.H;
  const dih = ({ straight: 5, swept: -2, delta: 0, cranked: -2, forward: 3, stealth: 0, flyingwing: 2, gull: 0, swing: 0, ring: 0 }[k.wing] || 0) + v.dihedral;
  let tipLocal = null;
  const wingSlab = (poly, x0w, semi, troot, role = 'main') => jtSlab(poly, (x) => troot * (1 - .62 * cl((x - x0w) / Math.max(.1, semi - x0w), 0, 1)), role, null, .3, Math.min(.18, troot * .8));
  if (k.wing === 'ring') {
    const R0 = D.ringR, ch = .24 * L, th = .16, zr = .16 * L, prof = [];
    const N = 10; for (let i = 0; i <= N; i++) { const a = i / N * TAU; prof.push(new THREE.Vector2(R0 + Math.sin(a) * th * (Math.cos(a) > 0 ? 1 : .6), -Math.cos(a) * ch * .5)); }
    const g = new THREE.LatheGeometry(prof, lod === 0 ? 40 : lod === 1 ? 28 : 14);
    add(jtFromGeo(g, jtMtx(0, 0, zr, -PI / 2, 0, 0), 'main'));
    for (const ang of [PI / 4, -PI / 4]) {
      const sl = wingSlab([[0, zr - ch * .45], [R0 + .1, zr - ch * .2], [R0 + .1, zr + ch * .4], [0, zr + ch * .5]], 0, R0, .22);
      jtXf(sl, jtMtx(0, 0, 0, 0, 0, ang)); sl.mirror = true; add(sl);
    }
    // small forward strakes
    const st = wingSlab([[x0 * .8, -.28 * L], [x0 + .9, -.02 * L], [x0 + .9, .06 * L], [x0 * .8, .06 * L]], x0, x0 + .9, .14); jtXf(st, jtMtx(0, wy, 0)); st.mirror = true; add(st);
    tipLocal = [R0 + .12, 0, zr]; info.ref = [R0 * .7, zr]; info.pyl = [x0 + .4, -.02 * L];
  } else if (k.wing === 'gull') {
    const semi = S / 2, b = semi - x0, xg = x0 + .36 * b, gd = 17, go = 9, sw = Math.tan(18 * DEG);
    const le = x => -.1 * L + (x - x0) * sw, ch = x => lp(.3 * L, .14 * L, (x - x0) / b);
    const inner = wingSlab([[x0, le(x0)], [xg, le(xg)], [xg, le(xg) + ch(xg)], [x0, le(x0) + ch(x0)]], x0, semi, .3);
    const mIn = new THREE.Matrix4().makeTranslation(x0, wy, 0).multiply(new THREE.Matrix4().makeRotationZ(-gd * DEG)).multiply(new THREE.Matrix4().makeTranslation(-x0, 0, 0));
    jtXf(inner, mIn); inner.mirror = true; add(inner);
    const brk = new THREE.Vector3(xg, 0, 0).applyMatrix4(mIn);
    const outer = wingSlab([[xg, le(xg)], [semi, le(semi)], [semi, le(semi) + ch(semi)], [xg, le(xg) + ch(xg)]], x0, semi, .3);
    const mOut = new THREE.Matrix4().makeTranslation(brk.x, brk.y, 0).multiply(new THREE.Matrix4().makeRotationZ(go * DEG)).multiply(new THREE.Matrix4().makeTranslation(-xg, 0, 0));
    jtXf(outer, mOut); outer.mirror = true; add(outer);
    // ailerons on the outer panel
    const a0 = lp(xg, semi, .3), a1 = lp(xg, semi, .92), ail = wingSlab([[a0, le(a0) + ch(a0)], [a1, le(a1) + ch(a1)], [a1, le(a1) + ch(a1) + .06 * L], [a0, le(a0) + ch(a0) + .06 * L]], x0, semi, .3 * .45);
    ail.mv.push({ key: 'bank', P: [a0, 0, le(a0) + ch(a0)], A: [a1 - a0, 0, (le(a1) + ch(a1)) - (le(a0) + ch(a0))], ang: -.32, mode: 'anti' });
    jtXf(ail, mOut); ail.mirror = true; add(ail);
    tipLocal = new THREE.Vector3(semi, 0, le(semi) + ch(semi) * .5).applyMatrix4(mOut).toArray();
    info.ref = [lp(xg, semi, .55), le(lp(xg, semi, .55)) + ch(lp(xg, semi, .55)) * .5]; info.pyl = [lp(x0, xg, .7), le(xg) + ch(xg) * .4];
  } else if (k.wing === 'swing') {
    const semi = S / 2, b = semi - x0, xp = x0 + .14 * b, zp = .06 * L;
    const glove = wingSlab([[x0 * .9, -.22 * L], [x0 + .2 * b, -.02 * L], [x0 + .2 * b, .25 * L], [x0, .31 * L]], x0, x0 + .2 * b, .32);
    jtXf(glove, jtMtx(0, wy, 0)); glove.mirror = true; add(glove);
    const outer = wingSlab([[xp - .04 * b, zp - .1 * L], [semi, zp - .04 * L], [semi, zp + .05 * L], [xp - .04 * b, zp + .1 * L]], xp, semi, .26);
    for (let i = 1; i <= 3; i++) outer.mv.push({ key: 's' + i, P: [xp, 0, zp], A: [0, 1, 0], ang: -50 * DEG * i / 3, mode: 'sym' });
    jtXf(outer, jtMtx(0, wy - .05, 0)); outer.mirror = true; add(outer);
    tipLocal = [xp + (semi - xp) * Math.cos(25 * DEG), wy, zp + (semi - xp) * Math.sin(25 * DEG)]; info.ref = [lp(xp, semi, .6), zp]; info.pyl = [x0 + .1 * b, .1 * L]; info.swing = true;
  } else {
    const pf = jtPlanform(D, x0), semi = S / 2;
    const troot = Math.max(.24, .05 * Math.abs(pf.poly[pf.poly.length - 1][1] - pf.poly[0][1]));
    const mW = new THREE.Matrix4().makeTranslation(0, wy, 0).multiply(new THREE.Matrix4().makeTranslation(x0, 0, 0)).multiply(new THREE.Matrix4().makeRotationZ(dih * DEG)).multiply(new THREE.Matrix4().makeTranslation(-x0, 0, 0));
    const wing = wingSlab(pf.poly, x0, semi, troot); jtXf(wing, mW); wing.mirror = true; add(wing);
    // ailerons / elevons along the outer trailing edge
    const f0 = k.wing === 'delta' ? .12 : k.wing === 'flyingwing' ? .05 : k.wing === 'stealth' ? .1 : .5, f1 = k.wing === 'delta' ? .9 : .94;
    const a = pf.at(f0), b2 = pf.at(f1), ca = .055 * L, tE = troot * .38;
    const ail = wingSlab([[a[0], a[1]], [b2[0], b2[1]], [b2[0], b2[1] + ca], [a[0], a[1] + ca]], x0, semi, tE);
    ail.mv.push({ key: 'bank', P: [a[0], 0, a[1]], A: [b2[0] - a[0], 0, b2[1] - a[1]], ang: -.32, mode: 'anti' });
    jtXf(ail, mW); ail.mirror = true; add(ail);
    tipLocal = new THREE.Vector3(pf.tip[0], 0, pf.tip[1]).applyMatrix4(mW).toArray(); info.ref = pf.ref; info.pyl = pf.pyl;
    // flying wing: a thick blended centre body
    if (D.fw) { const bx = S * .2, cb = jtSlab([[0, -.47 * L], [bx, -.06 * L], [bx, .26 * L], [x0 * .6, .36 * L], [0, .36 * L]], x => .95 * D.H * 2 * (1 - .6 * x / bx), 'main', null, .45, .4); jtXf(cb, jtMtx(0, wy, 0)); cb.mirror = true; add(cb); }
    // leading-edge root extensions
    if (v.lerx && k.wing !== 'cranked') { const lx = jtSlab([[x0 * .85, -.3 * L], [x0 + .55, -.08 * L], [x0 + .55, .02 * L], [x0 * .85, .02 * L]], () => .16, 'main'); jtXf(lx, jtMtx(0, wy, 0)); lx.mirror = true; add(lx); }
    // tip pods (trainer, gunship)
    if (v.tipPods && lod < 2) { const pg = new THREE.CylinderGeometry(.22, .22, L * .2, 10); const tp = jtFromGeo(pg, jtMtx(tipLocal[0] + .1, tipLocal[1], tipLocal[2] - L * .02, PI / 2, 0, 0), 'acc'); tp.mirror = true; add(tp); tipLocal[0] += .32; }
  }
  info.tips = [[-tipLocal[0], tipLocal[1], tipLocal[2]], [tipLocal[0], tipLocal[1], tipLocal[2]]];
  // tails
  const finSlab = (h, cr) => { const sw = Math.tan(46 * DEG), ct = cr * .42; return [[0, 0], [h, h * sw], [h, h * sw + ct], [0, cr]]; };
  const tailZ = D.zTail - .01 * L, tpr = jtProf(D, .9);
  if (k.tail === 'single') {
    const cr = .24 * L, h = D.finH, z0 = tailZ - cr - .02 * L;
    const fin = jtSlab(finSlab(h, cr), x => .22 * (1 - .6 * x / h), 'acc', null, .3, .12); jtXf(fin, jtMtx(0, tpr.yc + tpr.ht * .8, z0, 0, 0, PI / 2)); add(fin);
    const rh0 = h * .12, rh1 = h * .85, sw = Math.tan(46 * DEG), ct = cr * .42, te = y => lp(cr, h * sw + ct, y / h);
    const rud = jtSlab([[rh0, te(rh0)], [rh1, te(rh1)], [rh1, te(rh1) + .05 * L], [rh0, te(rh0) + .05 * L]], () => .1, 'acc', null, .5, .04);
    rud.mv.push({ key: 'bank', P: [rh0, 0, te(rh0)], A: [rh1 - rh0, 0, te(rh1) - te(rh0)], ang: .22, mode: 'anti' });
    jtXf(rud, jtMtx(0, tpr.yc + tpr.ht * .8, z0, 0, 0, PI / 2)); add(rud);
    info.finTop = [0, tpr.yc + tpr.ht * .8 + h, z0 + h * sw + ct * .5];
  } else if (k.tail === 'twin' || k.tail === 'v') {
    const isV = k.tail === 'v', cant = v.vCant || ((isV ? 44 : 16) + v.finCant * (isV ? .15 : 1)), cr = (isV ? .22 : .2) * L, h = D.finH, z0 = tailZ - cr - .015 * L;
    const xf = Math.max(.35, tpr.w * (isV ? .55 : .82)), yf = tpr.yc + tpr.ht * (isV ? .55 : .5);
    const mF = jtMtx(xf, yf, z0, 0, 0, PI / 2 - cant * DEG);
    const fin = jtSlab(finSlab(h, cr), x => .2 * (1 - .6 * x / h), 'acc', null, .3, .1); jtXf(fin, mF); fin.mirror = true; add(fin);
    const sw = Math.tan(46 * DEG), ct = cr * .42, te = y => lp(cr, h * sw + ct, y / h), rh0 = h * .12, rh1 = h * .85;
    const rud = jtSlab([[rh0, te(rh0)], [rh1, te(rh1)], [rh1, te(rh1) + .045 * L], [rh0, te(rh0) + .045 * L]], () => .09, 'acc', null, .5, .04);
    rud.mv.push({ key: 'bank', P: [rh0, 0, te(rh0)], A: [rh1 - rh0, 0, te(rh1) - te(rh0)], ang: isV ? -.26 : .2, mode: 'anti' });
    jtXf(rud, mF); rud.mirror = true; add(rud);
    info.finTop = new THREE.Vector3(h, 0, h * sw + ct * .5).applyMatrix4(mF).toArray();
  }
  if (v.ventral && lod < 2) { const vf = jtSlab([[0, 0], [D.H * 1.1, .05 * L], [D.H * 1.1, .12 * L], [0, .14 * L]], () => .1, 'main', null, .3, .06); jtXf(vf, jtMtx(tpr.w * .6, tpr.yc - tpr.hb * .6, tailZ - .16 * L, 0, 0, -PI / 2 - .35)); vf.mirror = true; add(vf); }
  // horizontal stabilisers (tailerons)
  const noStab = ['delta', 'stealth', 'flyingwing', 'ring'].includes(k.wing) || k.tail === 'v' || k.tail === 'none';
  if (!noStab) {
    const xs = Math.max(.3, tpr.w * .7), ss = S * (k.wing === 'straight' ? .2 : .19), cr = .17 * L, ct = .07 * L, sw = Math.tan(40 * DEG), z0 = tailZ - cr + .03 * L, ys = tpr.yc - D.H * .05;
    const stab = jtSlab([[xs, z0], [xs + ss, z0 + ss * sw], [xs + ss, z0 + ss * sw + ct], [xs, z0 + cr]], x => .18 * (1 - .55 * (x - xs) / ss), 'main', null, .3, .1);
    stab.mv.push({ key: 'bank', P: [xs, 0, z0 + cr * .4], A: [1, 0, 0], ang: -.2, mode: 'anti' });
    jtXf(stab, jtMtx(0, ys, 0)); stab.mirror = true; add(stab);
  }
  // canards
  if (k.canard) {
    const zc = -L / 2 + (D.sn + .17) * (D.zTail + L / 2), cpr2 = jtProf(D, stOf(zc)), xc = cpr2.w * .8, sp = S * .14, cr = .13 * L;
    const can = jtSlab([[xc, zc - cr * .5], [xc + sp, zc + cr * .2], [xc + sp, zc + cr * .42], [xc, zc + cr * .5]], x => .14 * (1 - .5 * (x - xc) / sp), 'main', null, .3, .08);
    can.mv.push({ key: 'bank', P: [xc, 0, zc], A: [1, 0, 0], ang: .18, mode: 'anti' });
    jtXf(can, jtMtx(0, cpr2.yc + D.H * .25, 0, 0, 0, 4 * DEG)); can.mirror = true; add(can);
  }
  // intakes
  {
    const zi0 = -L / 2 + (D.sn + .14) * (D.zTail + L / 2), il = .26 * L, zic = zi0 + il / 2, ip = jtProf(D, stOf(zic));
    const shear = (g, k2) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getY(i) * k2); g.computeVertexNormals(); return g; };
    if (k.intake === 'side') {
      const iw = D.W * .5, ih = D.H * 1.15, xi = ip.w + iw * .3, yi = ip.yc - D.H * .12;
      add(jtFromGeo(shear(new THREE.BoxGeometry(iw, ih, il), .45), jtMtx(xi, yi, zic), 'main', null, { mirror: true }));
      add(jtFromGeo(new THREE.BoxGeometry(iw * .78, ih * .8, .08), jtMtx(xi + .02, yi, zic - il / 2 + .02 + ih * .0, 0, 0, 0), 'trim', DARK, { mirror: true }));
    } else if (k.intake === 'chin') {
      const iw = D.W * 1.25, ih = D.H * .75, yi = ip.yc - ip.hb - ih * .25;
      add(jtFromGeo(shear(new THREE.BoxGeometry(iw, ih, il), -.5), jtMtx(0, yi, zic), 'main'));
      add(jtFromGeo(new THREE.BoxGeometry(iw * .82, ih * .7, .08), jtMtx(0, yi, zic - il / 2 - ih * .12), 'trim', DARK));
    } else if (k.intake === 'top') {
      const twin = E > 1, iw = D.W * (twin ? .55 : .8), ih = D.H * .62, yi = ip.yc + ip.ht * .82, xi = twin ? ip.w * .48 : 0;
      add(jtFromGeo(shear(new THREE.BoxGeometry(iw, ih, il * .9), .6), jtMtx(xi, yi, zic + il * .1), 'main', null, { mirror: twin }));
      add(jtFromGeo(new THREE.BoxGeometry(iw * .8, ih * .6, .08), jtMtx(xi, yi + ih * .05, zic - il * .35 + ih * .3), 'trim', DARK, { mirror: twin }));
    }
  }
  // engines / nozzles
  {
    const rN = L * (E === 1 ? .045 : E === 2 ? .034 : .03), tp = jtProf(D, 1);
    const xs = E === 1 ? [0] : E === 2 ? [-tp.w * .5, tp.w * .5] : [-tp.w * .62, 0, tp.w * .62];
    const seg = lod === 0 ? 18 : lod === 1 ? 12 : 8;
    xs.forEach((x, i) => {
      const y = tp.yc + (E === 3 && i === 1 ? D.H * .32 : 0), zc = D.zTail + D.noz / 2;
      const prof = [new THREE.Vector2(rN * .82, D.noz * .5), new THREE.Vector2(rN * .98, D.noz * .5), new THREE.Vector2(rN * 1.08, -D.noz * .5), new THREE.Vector2(rN * .9, -D.noz * .5)];
      add(jtFromGeo(new THREE.LatheGeometry(prof.concat([prof[0]]), seg), jtMtx(x, y, zc, PI / 2, 0, 0), 'trim', NOZ));
      if (lod < 2) add(jtFromGeo(new THREE.CircleGeometry(rN * .84, seg), jtMtx(x, y, zc - D.noz * .1, 0, 0, 0), 'trim', DARK));
      info.nozzles.push([x, y, D.zTail + D.noz]); info.nozR = rN;
    });
  }
  // details: pitot, gun ports, pylons with darts, antenna
  const zn = -L / 2, nTip = jtProf(D, .002);
  if (k.nose === 'needle' && lod < 2) add(jtFromGeo(new THREE.CylinderGeometry(.025, .05, L * .07, 6), jtMtx(0, nTip.yc, zn - L * .03, PI / 2, 0, 0), 'trim', TRIM));
  const gz = -L / 2 + (D.sn + .06) * (D.zTail + L / 2), gp = jtProf(D, stOf(gz));
  info.guns.push([-gp.w * .85, gp.yc - D.H * .1, gz - .2], [gp.w * .85, gp.yc - D.H * .1, gz - .2]);
  if ((jet.guns || 2) > 2) info.guns.push([0, gp.yc - gp.hb - .1, gz - .5]);
  if (lod < 2) for (const g of info.guns) add(jtFromGeo(new THREE.CylinderGeometry(.06, .06, .5, 6), jtMtx(g[0], g[1], g[2] + .25, PI / 2, 0, 0), 'trim', DARK));
  const py = info.pyl || [S * .25, 0];
  const pylY = (k.wing === 'ring' ? wy : wy) - .25;
  info.pylons = [[-py[0], pylY - .3, py[1]], [py[0], pylY - .3, py[1]]];
  if (lod === 0) {
    const dl = Math.min(3.2, L * .2);
    const pyl = jtFromGeo(new THREE.BoxGeometry(.12, .3, dl * .5), jtMtx(py[0], pylY, py[1]), 'trim', TRIM); pyl.mirror = true; add(pyl);
    const body = jtFromGeo(new THREE.CylinderGeometry(.13, .13, dl, 10), jtMtx(py[0], pylY - .3, py[1], PI / 2, 0, 0), 'trim', WHITE); body.mirror = true; add(body);
    const nose = jtFromGeo(new THREE.ConeGeometry(.13, .4, 10), jtMtx(py[0], pylY - .3, py[1] - dl / 2 - .2, -PI / 2, 0, 0), 'acc'); nose.mirror = true; add(nose);
    const fins = jtFromGeo(new THREE.BoxGeometry(.5, .5, .25), jtMtx(py[0], pylY - .3, py[1] + dl / 2 - .2, 0, 0, PI / 4), 'trim', TRIM); fins.mirror = true; add(fins);
    add(jtFromGeo(new THREE.BoxGeometry(.04, .45, .3), jtMtx(0, jtProf(D, .55).ht + .2, -L / 2 + .55 * (D.zTail + L / 2), -.3, 0, 0), 'trim', TRIM));
  }
  // lights
  const tl = info.tips;
  info.lights.push({ p: [tl[0][0] - .12, tl[0][1], tl[0][2]], c: JT_LIGHT.red, k: 3 }, { p: [tl[1][0] + .12, tl[1][1], tl[1][2]], c: JT_LIGHT.green, k: 3 });
  const ft = info.finTop || [0, info.eyeY + .3, D.zTail - .1 * L];
  info.lights.push({ p: [ft[0], ft[1] + .12, ft[2]], c: JT_LIGHT.white, k: 4 }, { p: [0, -D.H * 1.1 - .1, 0], c: JT_LIGHT.white, k: 4 });
  info.belly = -D.H * 1.1;
  return { parts, info, D };
}
/* ---------- merging parts into geometry (with paint UVs and morph targets) ---------- */
function jtMirrorPart(pt) {
  const p = pt.p.slice(), n = pt.n.slice();
  for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; n[i] = -n[i]; }
  for (let i = 0; i < p.length; i += 9) for (let e = 0; e < 3; e++) { let t = p[i + 3 + e]; p[i + 3 + e] = p[i + 6 + e]; p[i + 6 + e] = t; t = n[i + 3 + e]; n[i + 3 + e] = n[i + 6 + e]; n[i + 6 + e] = t; }
  const mv = pt.mv.map(m => ({ key: m.key, P: [-m.P[0], m.P[1], m.P[2]], A: [m.A[0], -m.A[1], -m.A[2]], ang: m.mode === 'anti' ? -m.ang : m.ang, mode: m.mode }));
  return { p, n, role: pt.role, c: pt.c, mv, mirror: false };
}
function jtMerge(parts, o) {
  const list = []; for (const p of parts) { list.push(p); if (p.mirror) list.push(jtMirrorPart(p)); }
  let nv = 0; for (const p of list) nv += p.p.length / 3;
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), col = o.colors ? new Float32Array(nv * 3) : null, uv = o.uv ? new Float32Array(nv * 2) : null;
  const keys = o.morph ? o.morph : [], morph = keys.map(() => new Float32Array(nv * 3));
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), ax = new THREE.Vector3();
  let off = 0;
  for (const pt of list) {
    const n = pt.p.length / 3;
    pos.set(pt.p, off * 3); nrm.set(pt.n, off * 3);
    if (col) { const c = o.colors(pt); for (let i = 0; i < n; i++) col.set(c, (off + i) * 3); }
    for (const m of pt.mv) {
      const ki = keys.indexOf(m.key); if (ki < 0) { if (o.bake && o.bake[m.key]) { /* bake a fixed amount of this motion into the positions */ ax.set(...m.A).normalize(); q.setFromAxisAngle(ax, m.ang * o.bake[m.key]); for (let i = 0; i < n; i++) { const j = (off + i) * 3; v.set(pos[j] - m.P[0], pos[j + 1] - m.P[1], pos[j + 2] - m.P[2]).applyQuaternion(q); pos[j] = v.x + m.P[0]; pos[j + 1] = v.y + m.P[1]; pos[j + 2] = v.z + m.P[2]; } } continue; }
      ax.set(...m.A).normalize(); q.setFromAxisAngle(ax, m.ang); const arr = morph[ki];
      for (let i = 0; i < n; i++) { const j = (off + i) * 3; v.set(pt.p[i * 3] - m.P[0], pt.p[i * 3 + 1] - m.P[1], pt.p[i * 3 + 2] - m.P[2]).applyQuaternion(q); arr[j] += v.x + m.P[0] - pt.p[i * 3]; arr[j + 1] += v.y + m.P[1] - pt.p[i * 3 + 1]; arr[j + 2] += v.z + m.P[2] - pt.p[i * 3 + 2]; }
    }
    if (uv) {
      const d = o.uv;
      for (let t = 0; t < n; t += 3) {
        const a = (off + t) * 3;
        // which projection: from the stored (outward) normals of the triangle
        const fx = nrm[a] + nrm[a + 3] + nrm[a + 6], fy = nrm[a + 1] + nrm[a + 4] + nrm[a + 7], fz = nrm[a + 2] + nrm[a + 5] + nrm[a + 8], fl = Math.hypot(fx, fy, fz) || 1;
        const top = Math.abs(fy / fl) > .72, right = fx >= 0;
        for (let e = 0; e < 3; e++) {
          const j = a + e * 3, w = (off + t + e) * 2;
          uv[w] = (pos[j + 2] - d.z0) / d.dz;
          uv[w + 1] = top ? .4 + .6 * (pos[j] + d.x) / (2 * d.x) : (right ? .2 : 0) + .19 * cl((pos[j + 1] - d.y0) / d.dy, 0, 1);
        }
      }
    }
    off += n;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (morph.length) { g.morphAttributes.position = morph.map(a => new THREE.BufferAttribute(a, 3)); g.morphTargetsRelative = true; }
  g.computeBoundingSphere(); if (morph.length) g.boundingSphere.radius *= 1.1;
  return g;
}
/* ---------- the glow mesh: flames, nozzle glow, nav lights, underglow, halo (one additive draw call) ---------- */
const JT_GLOW_VS = JT_FOG_V + `
uniform float uThr, uBoost, uT, uFx, uPh;
attribute vec3 aDir; attribute vec2 aUv; attribute float aK; attribute vec3 aCol;
varying vec2 vUv; varying float vK, vA, vRim; varying vec3 vCol;
void main() {
  vUv = aUv; vK = aK; vCol = aCol; vA = 1.0; vRim = 1.0;
  vec4 mv;
  if (aK < 1.5) {
    float t = aUv.y, r = length(aDir), fl = 1.0 + .07 * sin(uT * 47.0 + uPh * 6.0 + aUv.x * 6.283) + .05 * sin(uT * 31.0 + uPh);
    float len = r * (1.4 + 5.0 * uThr + 7.5 * uBoost) * fl * (aK > .5 ? .5 : 1.0);
    float rad = pow(max(0.0, 1.0 - t), .62) * (aK > .5 ? .62 : 1.0) * (1.0 + .3 * uBoost * sin(t * 3.1416));
    vec3 p = position + aDir * rad + vec3(0.0, 0.0, t * len);
    mv = modelViewMatrix * vec4(p, 1.0);
    vec3 nv = normalize(normalMatrix * aDir); vRim = abs(dot(nv, normalize(-mv.xyz)));
    vA = pow(1.0 - t, 1.5) * (.18 + .62 * uThr + .55 * uBoost);
  } else if (aK < 4.5) {
    mv = modelViewMatrix * vec4(position, 1.0);
    float sz = aDir.z;
    if (aK < 2.5) { sz *= .75 + .55 * uThr + .7 * uBoost; vA = .3 + .35 * uThr + .3 * uBoost; }
    else { sz *= max(1.0, -mv.z / 140.0); if (aK > 3.5) vA = step(fract(uT * .9 + uPh), .07); }
    mv.xy += aDir.xy * sz;
  } else {
    if ((aK < 5.5 && abs(uFx - 1.0) > .1) || (aK > 5.5 && abs(uFx - 2.0) > .1)) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    mv = modelViewMatrix * vec4(position + aDir, 1.0);
    vA = aK < 5.5 ? .55 + .2 * sin(uT * 3.0 + uPh) : .8 + .2 * sin(uT * 2.0);
  }
  gl_Position = projectionMatrix * mv;
#ifdef USE_FOG
  vFd = -mv.z;
#endif
}`;
const JT_GLOW_FS = JT_FOG_PARS + `
uniform vec3 uCol; uniform float uBoost, uT;
varying vec2 vUv; varying float vK, vA, vRim; varying vec3 vCol;
void main() {
  vec3 col; float a = vA;
  if (vK < 1.5) {
    float t = vUv.y;
    if (vK < .5) { col = mix(uCol, vec3(1.0), pow(1.0 - t, 4.0) * .45); a *= smoothstep(.0, .55, vRim) * .85; a *= 1.0 + uBoost * .9 * pow(.5 + .5 * cos(t * 28.0 - uT * 6.0), 6.0); }
    else { col = mix(vec3(1.0), uCol, t * .8) * 1.3; a *= smoothstep(.0, .4, vRim); }
  } else {
    vec2 q = vUv * 2.0 - 1.0; float d = length(q);
    if (vK < 2.5) { a *= exp(-d * d * 5.0); col = mix(uCol, vec3(1.0), exp(-d * d * 30.0) * .8); }
    else if (vK < 4.5) { a *= exp(-d * d * 6.0); col = mix(vCol, vec3(1.0), exp(-d * d * 30.0) * .8); }
    else if (vK < 5.5) { a *= pow(max(0.0, 1.0 - d), 1.6) * .8; col = uCol; }
    else { float r = (d - .78) / .07; a *= exp(-r * r) + .25 * exp(-r * r * .08) * step(d, 1.0); col = vec3(1.0, .86, .45); }
  }
  a *= 1.0 - fxFog();
  if (a < .003) discard;
  gl_FragColor = vec4(col, a);
}`;
function jtGlowGeo(info, D, lod) {
  const P = [], Dd = [], U = [], Kk = [], C = [], I = [];
  const vtx = (p, d, uv, k, c) => { P.push(...p); Dd.push(...d); U.push(...uv); Kk.push(k); C.push(...(c || [1, 1, 1])); return Kk.length - 1; };
  const r = info.nozR, segs = lod === 0 ? 14 : lod === 1 ? 10 : 6, ts = lod === 2 ? [0, .3, 1] : [0, .12, .3, .55, 1];
  for (const nz of info.nozzles) {
    for (const kind of lod === 2 ? [0] : [0, 1]) {
      const base = Kk.length;
      for (let ti = 0; ti < ts.length; ti++) for (let j = 0; j <= segs; j++) { const a = j / segs * TAU; vtx(nz, [Math.cos(a) * r * .92, Math.sin(a) * r * .92, 0], [j / segs, ts[ti]], kind); }
      for (let ti = 0; ti < ts.length - 1; ti++) for (let j = 0; j < segs; j++) { const a = base + ti * (segs + 1) + j, b = a + segs + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const q = (p, s, k, c) => { const b = Kk.length; vtx(p, [-1, -1, s], [0, 0], k, c); vtx(p, [1, -1, s], [1, 0], k, c); vtx(p, [1, 1, s], [1, 1], k, c); vtx(p, [-1, 1, s], [0, 1], k, c); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    q([nz[0], nz[1], nz[2] + .05], r * 1.3, 2);
    info._q = q;
  }
  const q = info._q;
  for (const l of info.lights) q(l.p, lod === 2 ? .55 : .38, l.k, l.c);
  const flat = (c, sx, sz, k, rot) => { const b = Kk.length; for (const [u, w] of [[0, 0], [1, 0], [1, 1], [0, 1]]) vtx(c, rot ? [(u * 2 - 1) * sx, (w * 2 - 1) * sz, 0] : [(u * 2 - 1) * sx, 0, (w * 2 - 1) * sz], [u, w], k); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  flat([0, info.belly - .45, 0], D.S * .42, D.L * .5, 5);
  flat([0, info.eyeY + 1.5, info.eyeZ + .3], 1.8, 1.8, 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aDir', new THREE.Float32BufferAttribute(Dd, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(Kk, 1)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, D.L * .2), Math.max(D.L, D.S) * 1.2);
  delete info._q;
  return g;
}
function jtGlowMat() {
  if (!JT.glowMat) JT.glowMat = new THREE.ShaderMaterial({
    uniforms: Object.assign({ uThr: { value: .5 }, uBoost: { value: 0 }, uT: { value: 0 }, uFx: { value: 0 }, uPh: { value: 0 }, uCol: { value: new THREE.Color('#5cc8ff') } }, THREE.UniformsLib.fog),
    vertexShader: JT_GLOW_VS, fragmentShader: JT_GLOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true, side: THREE.DoubleSide,
  });
  const m = JT.glowMat.clone(); m.uniforms.uCol.value = new THREE.Color('#5cc8ff'); m.uniforms.uPh.value = R() * 10; return m;
}
/* ---------- paint: a 256² canvas texture per jet + paint (top view on the upper 60 %, right and left side views below) ---------- */
function jtEnv() {
  if (JT.env) return JT.env;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#3d6fb0'); g.addColorStop(.38, '#a9cdf0'); g.addColorStop(.5, '#f4f7fb'); g.addColorStop(.53, '#8c8577'); g.addColorStop(1, '#2e2b27');
  x.fillStyle = g; x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.arc(70, 28, 9, 0, TAU); x.fill();
  for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse(R() * 256, 40 + R() * 18, 18 + R() * 20, 4 + R() * 4, 0, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.encoding = THREE.sRGBEncoding; JT.envTex = t;
  try { const pm = new THREE.PMREMGenerator(G.r); JT.env = pm.fromEquirectangular(t).texture; pm.dispose(); } catch (e) { JT.env = t; }
  return JT.env;
}
function jtPaintCols(jet, paint) {
  const kd = paint.kind, c = paint.c || [];
  if (kd === 'factory') return [jet.look.col[0], jet.look.col[1]];
  if (kd === 'camo') return [c[0], c[2]];
  if (kd === 'nebula') return [c[0], c[1]];
  return [c[0] || '#888888', c[1] || c[0] || '#444444'];
}
function jtPaintTex(jet, paint, info, D) {
  const key = jet.id + '|' + paint.id; if (JT.tex.has(key)) return JT.tex.get(key);
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'), d = D.dom, r = rng(hash32(key));
  const kd = paint.kind, pc = paint.c || [], [c0, c1] = jtPaintCols(jet, paint);
  // world → canvas: top region rows 0..154 (v 1 → .4), right side 156..205, left side 207..255
  const TX = z => (z - d.z0) / d.dz * N, TY = xx => (1 - (.4 + .6 * (xx + d.x) / (2 * d.x))) * N;
  const SY = (y, left) => (1 - ((left ? 0 : .2) + .19 * (y - d.y0) / d.dy)) * N;
  const pxm = N / d.dz;
  x.fillStyle = c0; x.fillRect(0, 0, N, N);
  const blob = (cx, cy, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rx, ry, r() * PI, 0, TAU); x.fill(); };
  if (kd === 'camo') { for (let i = 0; i < 70; i++) { const cx = r() * N, cy = r() * N; for (let j = 0; j < 3; j++) blob(cx + r.r(-8, 8), cy + r.r(-8, 8), r.r(6, 16), r.r(4, 10), pc[1 + (i % 2)]); } }
  else if (kd === 'solid') { x.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < N; i += 4) x.fillRect(0, i, N, 1); }
  else if (kd === 'stripe') { x.fillStyle = pc[1]; const y0 = TY(0); x.fillRect(0, y0 - 10, N, 7); x.fillRect(0, y0 + 3, N, 7); for (const l of [0, 1]) { const sy = SY(D.H * .1, l); x.fillRect(0, sy - 6, N, 4); } }
  else if (kd === 'splinter') { for (let i = 0; i < 90; i++) { x.fillStyle = pc[i % 3]; x.beginPath(); const cx = r() * N, cy = r() * N; x.moveTo(cx, cy); for (let j = 0; j < 3; j++) x.lineTo(cx + r.r(-30, 30), cy + r.r(-14, 14)); x.fill(); } }
  else if (kd === 'fade') { const g = x.createLinearGradient(0, 0, N, 0); g.addColorStop(0, pc[0]); g.addColorStop(1, pc[1]); x.fillStyle = g; x.fillRect(0, 0, N, N); }
  else if (kd === 'checker') { const s = Math.max(6, Math.round(pxm * 1.2)); for (let i = 0; i < N / s; i++) for (let j = 0; j < N / s; j++) if ((i + j) % 2) { x.fillStyle = pc[1]; x.fillRect(i * s, j * s, s, s); } }
  else if (kd === 'tiger') { x.fillStyle = pc[1]; for (let i = 0; i < 26; i++) { const cx = r() * N; x.beginPath(); x.moveTo(cx - 3, 0); for (let yy = 0; yy <= N; yy += 16) x.lineTo(cx + Math.sin(yy * .05 + i) * 8 + r.r(-3, 3), yy); for (let yy = N; yy >= 0; yy -= 16) x.lineTo(cx + 6 + Math.sin(yy * .05 + i) * 8 + r.r(-5, 5) * (1 - Math.abs(yy / N - .5)), yy); x.fill(); } }
  else if (kd === 'digital') { const s = 4; for (let i = 0; i < N / s; i++) for (let j = 0; j < N / s; j++) { const v = r(); if (v < .3) { x.fillStyle = pc[v < .15 ? 1 : 2]; x.fillRect(i * s, j * s, s * (1 + (v < .05)), s); } } }
  else if (kd === 'carbon') { for (let i = 0; i < N; i += 4) for (let j = 0; j < N; j += 4) { x.fillStyle = ((i + j) / 4) % 2 ? pc[1] : pc[0]; x.fillRect(i, j, 4, 2); x.fillStyle = ((i + j) / 4) % 2 ? pc[0] : pc[1]; x.fillRect(i, j + 2, 4, 2); } }
  else if (kd === 'chrome') { const g = x.createLinearGradient(0, 0, 0, N); g.addColorStop(0, pc[0]); g.addColorStop(.5, pc[1]); g.addColorStop(1, pc[0]); x.fillStyle = g; x.fillRect(0, 0, N, N); }
  else if (kd === 'nebula') {
    x.fillStyle = pc[0]; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 26; i++) { const cx = r() * N, cy = r() * N, rad = r.r(14, 50), g = x.createRadialGradient(cx, cy, 0, cx, cy, rad), col = new THREE.Color(pc[1 + (i % (pc.length - 1))]); g.addColorStop(0, `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},.45)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, N, N); }
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${r.r(.3, 1)})`; x.fillRect(r() * N, r() * N, 1, 1); }
  }
  // accents for factory/solid/stripe: fin flash, wingtip bands, cheat line
  if (kd === 'factory' || kd === 'solid' || kd === 'stripe') {
    x.fillStyle = c1;
    if (D.k.tail !== 'none') for (const l of [0, 1]) { const yTop = SY(D.H * 1.15, l); x.fillRect(TX(D.zTail - .32 * D.L), l ? 207 : 156, N, yTop - (l ? 207 : 156)); }
    if (kd === 'factory') {
      if (!D.ringR) for (const s of [-1, 1]) { const y0 = TY(s * D.S * .5), y1 = TY(s * D.S * .41); x.fillRect(0, Math.min(y0, y1), N, Math.abs(y1 - y0)); }
      x.fillRect(0, 0, TX(-D.L / 2 + D.L * .03), N);
    }
  }
  if (kd === 'shark') {
    for (const l of [0, 1]) {
      const zx = TX(-D.L / 2 + D.L * .03), zy = SY(-D.H * .2, l), w = pxm * D.L * Math.max(.13, D.sn * .75), h = SY(-D.H * .85, l) - zy;
      x.save(); x.translate(zx, zy);
      x.fillStyle = '#b0121b'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(w * .55, -h * .15, w, -h * .25); x.quadraticCurveTo(w * .7, h * .5, w * .35, h); x.quadraticCurveTo(w * .08, h * .6, 0, 0); x.fill();
      x.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) { const t0 = .08 + i * .14, tx2 = w * t0, ty2 = -h * .12 * t0 - h * .02; x.beginPath(); x.moveTo(tx2, ty2); x.lineTo(tx2 + w * .06, ty2 + h * .38 * (1 - t0 * .5)); x.lineTo(tx2 + w * .12, ty2); x.fill(); }
      for (let i = 0; i < 4; i++) { const t0 = .12 + i * .14, tx2 = w * t0, ty2 = h * (.3 + t0 * .8); x.beginPath(); x.moveTo(tx2, ty2); x.lineTo(tx2 + w * .06, ty2 - h * .3); x.lineTo(tx2 + w * .12, ty2 + h * .05); x.fill(); }
      x.restore();
      const ex = zx + w * 1.05, ey = SY(D.H * .25, l), er = Math.max(2.5, pxm * D.H * .22);
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, er * 1.4, er, 0, 0, TAU); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(ex - er * .3, ey, er * .6, 0, TAU); x.fill();
    }
  }
  // anti-glare panel ahead of the canopy
  x.fillStyle = 'rgba(20,22,26,.65)'; const ag0 = TX(-D.L / 2 + D.L * D.sn * .45), ag1 = TX(info.eyeZ - D.L * .05);
  x.beginPath(); x.moveTo(ag0, TY(0)); x.lineTo(ag1, TY(-D.W * .5)); x.lineTo(ag1, TY(D.W * .5)); x.fill();
  // panel lines
  x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 1;
  for (let z = -D.L / 2 + D.L * .1; z < D.L / 2; z += D.L * r.r(.07, .11)) { const px = TX(z) | 0; x.beginPath(); x.moveTo(px + .5, TY(D.W * 1.05)); x.lineTo(px + .5, TY(-D.W * 1.05)); x.stroke(); for (const l of [0, 1]) { x.beginPath(); x.moveTo(px + .5, SY(D.H * .9, l)); x.lineTo(px + .5, SY(-D.H * .8, l)); x.stroke(); } }
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, TY(s * D.W * .45) | 0); x.lineTo(N, TY(s * D.W * .45) | 0); x.stroke(); }
  x.strokeStyle = 'rgba(255,255,255,.08)';
  for (const s of [-1, 1]) for (let f = .3; f < 1; f += .22) { const yy = TY(s * D.S / 2 * f) | 0; x.beginPath(); x.moveTo(TX(-D.L * .25), yy + .5); x.lineTo(TX(D.L * .4), yy + .5); x.stroke(); }
  // roundels on the wings
  const ref = info.ref || [D.S * .3, 0], rr0 = Math.max(3, pxm * .5);
  const rc = kd === 'factory' ? c1 : pc[1] || '#ffffff';
  for (const s of [-1, 1]) {
    const cx = TX(ref[1]), cy = TY(s * ref[0]);
    const ry2 = rr0 * (.6 * N / (2 * d.x)) / pxm, el = (k2, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(cx, cy, rr0 * k2, ry2 * k2, 0, 0, TAU); x.fill(); };
    el(1.25, 'rgba(255,255,255,.85)'); el(1, rc); el(.38, 'rgba(255,255,255,.9)');
  }
  // the jet number on the nose (mirrored on the right side so it reads correctly)
  const num = String(JETS.indexOf(jet) + 1).padStart(2, '0');
  x.font = `bold ${Math.max(9, Math.round(pxm * D.H * 1.1))}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const l of [0, 1]) {
    x.save(); x.translate(TX(-D.L / 2 + D.L * (D.sn + .15)), SY(-D.H * .2, l)); if (!l) x.scale(-1, 1);
    x.fillStyle = kd === 'nebula' || kd === 'carbon' || kd === 'solid' && new THREE.Color(c0).getHSL({}).l < .3 ? 'rgba(255,255,255,.75)' : 'rgba(20,20,24,.7)'; x.fillText(num, 0, 0); x.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  JT.tex.set(key, t); return t;
}
function jtPaintMat(jet, paint, info, D) {
  const key = jet.id + '|' + paint.id; if (JT.mat.has(key)) return JT.mat.get(key);
  const kd = paint.kind, map = jtPaintTex(jet, paint, info, D), env = jtEnv();
  const o = { map, roughness: .42, metalness: .28, envMap: env, envMapIntensity: .55, morphTargets: true };
  if (kd === 'chrome') Object.assign(o, { roughness: .12, metalness: 1, envMapIntensity: 1.25 });
  if (kd === 'carbon') Object.assign(o, { roughness: .3, metalness: .45, envMapIntensity: .8 });
  if (kd === 'camo' || kd === 'digital' || kd === 'splinter') Object.assign(o, { roughness: .62, metalness: .1, envMapIntensity: .35 });
  if (kd === 'nebula') Object.assign(o, { emissive: new THREE.Color(1, 1, 1), emissiveMap: map, emissiveIntensity: .25, roughness: .3 });
  const m = new THREE.MeshStandardMaterial(o); JT.mat.set(key, m); return m;
}
function jtShared(key, make) { let m = JT.mat.get(key); if (!m) { m = make(); JT.mat.set(key, m); } return m; }
/* ---------- makeJet ---------- */
function jtGeoSet(jet, lod, paint) {
  const key = jet.id + '|' + lod + (lod === 2 ? '|' + paint.id : '');
  let set = JT.geo.get(key); if (set) return set;
  const { parts, info, D } = jtBuild(jet, lod);
  if (lod === 2) {
    const [c0, c1] = jtPaintCols(jet, paint), m0 = jtArr(jtC(c0)), m1 = jtArr(jtC(c1)), gl = jtArr(jtC(jet.look.wing === 'stealth' ? '#5a4720' : '#1c2c3d'));
    const body = jtMerge(parts, { colors: pt => pt.role === 'main' ? m0 : pt.role === 'acc' ? m1 : pt.role === 'glass' ? gl : pt.c, bake: { s1: 0, s2: .5, s3: .5 } });
    set = { info, D, body, glow: jtGlowGeo(info, D, 2) };
  } else {
    const paintParts = parts.filter(p => p.role === 'main' || p.role === 'acc'), keys = ['bank'];
    if (info.swing) keys.push('s1', 's2', 's3');
    set = { info, D, paint: jtMerge(paintParts, { uv: D.dom, morph: keys }), trim: jtMerge(parts.filter(p => p.role === 'trim'), { colors: pt => pt.c }),
      glass: jtMerge(parts.filter(p => p.role === 'glass'), {}), glow: jtGlowGeo(info, D, lod), keys };
  }
  JT.geo.set(key, set); return set;
}
function makeJet(jetId, look, lod = 1) {
  const jet = JETBY[jetId] || JETS[0]; look = look || {}; lod = cl(lod | 0, 0, 2);
  const paint = COSBY.paint[look.paint] || PAINTS[0], eng = COSBY.engine[look.engine] || ENGINES[0], fx = COSBY.fx[look.fx] || EFFECTS[0];
  const set = jtGeoSet(jet, lod, paint), info = set.info, D = set.D, grp = new THREE.Group(); grp.name = 'jet-' + jet.id;
  const sh = !!(G.q && G.q.shadow) && lod < 2;
  let paintMesh = null;
  if (lod === 2) {
    const m = jtShared('lod2', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
    const b = new THREE.Mesh(set.body, m); grp.add(b);
  } else {
    paintMesh = new THREE.Mesh(set.paint, jtPaintMat(jet, paint, info, D)); paintMesh.castShadow = sh; paintMesh.receiveShadow = sh; grp.add(paintMesh);
    const trim = new THREE.Mesh(set.trim, jtShared('trim', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .6, envMap: jtEnv(), envMapIntensity: .6 }))); trim.castShadow = sh; grp.add(trim);
    const gk = jet.look.wing === 'stealth' ? 'glassGold' : 'glass';
    grp.add(new THREE.Mesh(set.glass, jtShared(gk, () => new THREE.MeshStandardMaterial({ color: jtC(gk === 'glass' ? '#22384f' : '#6a5320'), roughness: .05, metalness: .9, envMap: jtEnv(), envMapIntensity: 1.6 }))));
  }
  const gm = jtGlowMat(), glow = new THREE.Mesh(set.glow, gm); glow.renderOrder = 7; grp.add(glow);
  if (eng.c !== 'rainbow') gm.uniforms.uCol.value.set(eng.c);
  gm.uniforms.uFx.value = fx.kind === 'glow' ? 1 : fx.kind === 'halo' ? 2 : 0;
  const V = a => new THREE.Vector3(a[0], a[1], a[2]);
  const ud = grp.userData;
  Object.assign(ud, { jet: jet.id, lod, len: D.L, span: D.S, nozzles: info.nozzles.map(V), tips: info.tips.map(V), guns: info.guns.map(V), pylons: info.pylons.map(V), eyeY: info.eyeY, eyeZ: info.eyeZ,
    look: { paint: paint.id, engine: eng.id, trail: look.trail, cockpit: look.cockpit, fx: fx.id }, fxKind: fx.kind, engCol: eng.c, _glow: glow, _paint: paintMesh, _keys: set.keys || [],
    _st: { lt: -1, bank: 0, sweep: 0, boost: 0, wasBoost: false, smT: 0, shield: null, tr: null, lit: null, litT: 0, spawned: false, sparkT: 0 } });
  ud.setFx = s => jtSetFx(grp, s || {});
  return grp;
}
const JT_SHIELD_VS = `varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const JT_SHIELD_FS = `uniform vec3 uCol; uniform float uA, uT; varying vec3 vN; varying vec3 vV;
void main() { float f = pow(1.0 - abs(dot(vN, vV)), 2.2); float h = .6 + .4 * sin(vN.y * 40.0 + uT * 8.0) * sin(vN.x * 40.0 - uT * 5.0); gl_FragColor = vec4(uCol * (1.0 + h * .5), (f * .9 + .07) * uA); }`;
function jtSetFx(grp, s) {
  const ud = grp.userData, st = ud._st, gm = ud._glow.material, u = gm.uniforms, t = s.t !== undefined ? s.t : G.t;
  const dt = st.lt < 0 ? 0 : cl(t - st.lt, 0, .1); st.lt = t;
  const thr = cl(s.thr !== undefined ? s.thr : .5, 0, 1), boost = !!s.boost;
  st.boost = damp(st.boost, boost ? 1 : 0, boost ? 10 : 4, dt || .016);
  u.uThr.value = thr; u.uBoost.value = st.boost; u.uT.value = t;
  if (ud.engCol === 'rainbow') u.uCol.value.setHSL((t * .25) % 1, 1, .6);
  st.bank = damp(st.bank, cl(s.bank || 0, -1, 1), 9, dt || .016);
  const pm = ud._paint;
  if (pm && pm.morphTargetInfluences) {
    pm.morphTargetInfluences[0] = st.bank;
    if (ud._keys.length > 1) {
      const sp = s.spd, target = cl(sp === undefined ? thr * .75 + st.boost * .4 - .1 : sp <= 1.5 ? (sp - .55) / .35 : (sp - 110) / 90, 0, 1);
      st.sweep = damp(st.sweep, target, 1.5, dt || .016);
      const f = st.sweep * 3, i = Math.min(2, Math.floor(f)), fr = f - i;
      pm.morphTargetInfluences[1] = i === 0 ? fr : i === 1 ? 1 - fr : 0;
      pm.morphTargetInfluences[2] = i === 1 ? fr : i === 2 ? 1 - fr : 0;
      pm.morphTargetInfluences[3] = i === 2 ? fr : 0;
    }
  }
  const needWorld = (s.dmg > .5) || ud.fxKind === 'vortex' || ud.fxKind === 'sparks' || ud.fxKind === 'ring' || ud.fxKind === 'lightning';
  if (needWorld && dt > 0 && grp.parent) grp.updateWorldMatrix(true, false);
  const W = p => (JT.w || (JT.w = new THREE.Vector3())).copy(p).applyMatrix4(grp.matrixWorld);
  const fxOk = typeof FX !== 'undefined' && FX.ready && dt > 0 && grp.parent;
  // damage smoke, darker and faster as damage grows; small fires near the end
  const dmg = s.dmg || 0;
  if (fxOk && dmg > .5) {
    st.smT -= dt;
    if (st.smT <= 0) {
      const k = (dmg - .5) * 2; st.smT = lp(.16, .05, k) / Math.max(.4, FX.qk);
      const src = R() < .6 ? ud.nozzles[Math.floor(R() * ud.nozzles.length)] : (JT.w2 || (JT.w2 = new THREE.Vector3())).set(ud.tips[R() < .5 ? 0 : 1].x * .4, 0, ud.len * .05);
      const p = W(src); fxSmoke(p, 3 + 3 * k, k > .3);
      if (dmg > .8 && R() < .5) fxAdd(FX.sys.fire, p.x, p.y, p.z, 0, 0, 0, .3, 1, 2.2, 1, .5, .15, .8, { drag: 1 });
    }
  }
  // shield bubble (made on the first hit)
  const hit = Math.max(s.shieldHit || 0, s.inv ? .3 + .2 * Math.sin(t * 9) : 0);
  if (hit > .01 && !st.shield) {
    if (!JT.shieldGeo) JT.shieldGeo = new THREE.SphereGeometry(1, 24, 16);
    const m = new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color('#5fd2ff') }, uA: { value: 0 }, uT: { value: 0 } }, vertexShader: JT_SHIELD_VS, fragmentShader: JT_SHIELD_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    st.shield = new THREE.Mesh(JT.shieldGeo, m); st.shield.scale.set(Math.max(ud.span * .58, ud.len * .3), ud.len * .22, ud.len * .6); st.shield.renderOrder = 8; grp.add(st.shield);
  }
  if (st.shield) { st.shield.visible = hit > .01; st.shield.material.uniforms.uA.value = hit * (.4 + .6 * cl(s.shield !== undefined ? s.shield : 1, 0, 1)); st.shield.material.uniforms.uT.value = t; }
  // cosmetic effects
  const fk = ud.fxKind, rising = boost && !st.wasBoost; st.wasBoost = boost;
  if (fxOk) {
    if (fk === 'vortex') {
      if (!st.tr) st.tr = [trailMake('vortex', '#ffffff', .35), trailMake('vortex', '#ffffff', .35)];
      const on = Math.abs(st.bank) > .3 || st.boost > .5;
      st.tr.forEach((h, i) => trailPush(h, W(ud.tips[i]), on));
    } else if ((fk === 'sparks' || fk === 'ring') && (rising || !st.spawned)) {
      const c = ud.engCol === 'rainbow' ? 'rainbow' : ud.engCol;
      for (const n of ud.nozzles) { const p = W(n); if (fk === 'sparks') fxBurst(p, 14, c, 28); else { fxShockRing(p, ud.span * 1.3, c); fxFlash(p, ud.span * .5, c); } }
    } else if (fk === 'lightning') {
      st.litT -= dt;
      if (st.litT <= 0) { st.litT = .06; jtLightning(grp, st); }
      if (R() < dt * 1.2) fxBurst(W((JT.w2 || (JT.w2 = new THREE.Vector3())).set(rr(-.5, .5) * ud.span, rr(-1, 1), rr(-.5, .5) * ud.len)), 6, '#a8e6ff', 14);
    }
    st.spawned = true;
  }
}
// lightning aura: jagged arcs rebuilt ~16 times a second as thin crossed quads (visible from any side)
function jtLightning(grp, st) {
  const ud = grp.userData, NQ = 4 * 6 * 2;
  if (!st.lit) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NQ * 6 * 3), 3));
    st.lit = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    st.lit.frustumCulled = false; st.lit.renderOrder = 8; grp.add(st.lit);
  }
  const p = st.lit.geometry.attributes.position.array; let o = 0;
  const on = R() < .8; st.lit.visible = on;
  const quad = (ax, ay, az, bx, by, bz, ox, oy, oz) => { for (const [x, y, z] of [[ax - ox, ay - oy, az - oz], [bx - ox, by - oy, bz - oz], [bx + ox, by + oy, bz + oz], [ax - ox, ay - oy, az - oz], [bx + ox, by + oy, bz + oz], [ax + ox, ay + oy, az + oz]]) { p[o++] = x; p[o++] = y; p[o++] = z; } };
  for (let b = 0; b < 4 && on; b++) {
    let x = rr(-.5, .5) * ud.span, y = rr(-.5, 1.2), z = rr(-.45, .45) * ud.len; const w = rr(.12, .22);
    for (let s = 0; s < 6; s++) { const nx = x + rr(-1.4, 1.4), ny = y + rr(-.9, .9), nz = z + rr(-1.4, 1.4); quad(x, y, z, nx, ny, nz, 0, w, 0); quad(x, y, z, nx, ny, nz, w, 0, 0); x = nx; y = ny; z = nz; }
  }
  while (o < p.length) p[o++] = 0;
  st.lit.geometry.attributes.position.needsUpdate = true;
}
function disposeJet(g) {
  if (!g) return;
  if (g.parent) g.parent.remove(g);
  const ud = g.userData, st = ud && ud._st;
  if (st) {
    if (st.tr) st.tr.forEach(trailKill);
    if (st.shield) st.shield.material.dispose();
    if (st.lit) { st.lit.geometry.dispose(); st.lit.material.dispose(); }
    st.tr = null; st.shield = null; st.lit = null;
  }
  if (ud && ud._glow) ud._glow.material.dispose();
  if (ud) ud.setFx = () => {};
}
/* ---------- menu thumbnails: rendered once with the main renderer into a small render target ---------- */
function jetThumb(jetId, look) {
  look = look || {}; const key = jetId + '|' + (look.paint || 'p0') + '|' + (look.engine || 'e0');
  if (JT.thumbs.has(key)) return JT.thumbs.get(key);
  const Wd = 320, Ht = 180, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht;
  let url = '';
  try {
    if (!G.r) throw new Error('no renderer');
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, Wd / Ht, .5, 400);
    sc.add(new THREE.HemisphereLight(0xdfeaff, 0x40464f, .9)); const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(4, 8, 3); sc.add(dl);
    const j = makeJet(jetId, look, 0); sc.add(j); j.userData.setFx({ thr: .6, t: 1, bank: 0 });
    const L = j.userData.len, Sp = j.userData.span, d = Math.max(L, Sp) * 1.5;
    cam.position.set(d * .62, d * .42, -d * .62); cam.lookAt(0, -L * .03, L * .04);
    const rt = new THREE.WebGLRenderTarget(Wd, Ht, { samples: 4 }); rt.texture.encoding = THREE.sRGBEncoding;
    const prevRT = G.r.getRenderTarget(), prevC = G.r.getClearColor(new THREE.Color()), prevA = G.r.getClearAlpha();
    G.r.setRenderTarget(rt); G.r.setClearColor(0x000000, 0); G.r.clear(); G.r.render(sc, cam);
    const px = new Uint8Array(Wd * Ht * 4); G.r.readRenderTargetPixels(rt, 0, 0, Wd, Ht, px);
    G.r.setRenderTarget(prevRT); G.r.setClearColor(prevC, prevA);
    const x = cv.getContext('2d'), im = x.createImageData(Wd, Ht);
    for (let y = 0; y < Ht; y++) im.data.set(px.subarray((Ht - 1 - y) * Wd * 4, (Ht - y) * Wd * 4), y * Wd * 4);
    x.putImageData(im, 0, 0); url = cv.toDataURL('image/png');
    disposeJet(j); rt.dispose();
  } catch (e) {
    // fallback: a clean top-view silhouette
    const jet = JETBY[jetId] || JETS[0], D = jtDims(jet), x = cv.getContext('2d'), s = Math.min(Wd / (D.S + 2), Ht / (D.L + 2)) * .9;
    x.translate(Wd / 2, Ht / 2); x.scale(s, s); x.fillStyle = jet.look.col[0]; x.strokeStyle = jet.look.col[1]; x.lineWidth = 2 / s;
    x.beginPath(); x.ellipse(0, 0, D.W * 1.2, D.L / 2, 0, 0, TAU); x.fill();
    const pf = jtPlanform(D, D.W * .8); x.beginPath(); pf.poly.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); pf.poly.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](-p[0], p[1])); x.closePath(); x.fill(); x.stroke();
    url = cv.toDataURL('image/png');
  }
  JT.thumbs.set(key, url); return url;
}
/* ---------- the first-person cockpit (attached to the camera) ----------
   Static parts (dash, glareshield, canopy posts, sills, bezels) are one vertex-coloured mesh; the three screens are one mesh
   sharing one CanvasTexture (redrawn ≤ 15 times a second); the attitude ball, throttle lever and HUD combiner animate every frame. */
const JT_HUD_FS = `
uniform vec3 uCol; uniform float uPitch, uRoll, uHead, uLock, uWarn, uT, uBoost;
varying vec2 vUv;
float ln(float d, float w) { return exp(-d * d / (w * w)); }
void main() {
  vec2 p = (vUv - .5) * vec2(.3, .22); float D = .86, a = 0.0;
  float cr = cos(uRoll), sr = -sin(uRoll); vec2 q = vec2(p.x * cr + p.y * sr, -p.x * sr + p.y * cr);
  float e = atan(q.y, D) + uPitch, step10 = .174533, k = floor(e / step10 + .5), dd = (e - k * step10) * D, ax = abs(q.x);
  if (abs(k) < .5) a += ln(dd, .0016) * step(.012, ax) * step(ax, .13);
  else { float dash = k < 0.0 ? step(.5, fract(ax * 90.0)) : 1.0; a += ln(dd, .0013) * step(.022, ax) * step(ax, .06) * dash;
         a += ln(ax - .06, .0013) * step(0.0, -sign(k) * (dd)) * step(abs(dd), .006); }
  // boresight
  float bx = abs(p.x), by = p.y;
  a += ln(by + min(bx, .012) * .9 - .0, .0008) * step(bx, .02) * step(.004, bx);
  a += ln(length(p) - .0025, .0008);
  // heading tape
  float hy = p.y - .092; float hd = (p.x * 2.0 + uHead) / .087266; float hf = abs(fract(hd + .5) - .5);
  a += ln(hy, .002) * 0.0 + step(abs(hy), .006) * ln(hf * .087266 / 2.0, .0007) * step(abs(p.x), .11);
  a += ln(abs(p.x), .001) * step(abs(p.y - .082), .004);
  // bank arc
  float r = length(p - vec2(0.0, .02)), ang = atan(p.x, -(p.y - .02));
  a += ln(r - .085, .0008) * step(abs(ang), .7);
  // lock circle
  a += ln(length(p) - lp_unused(uLock), .001) * step(.02, uLock);
  // boost chevrons
  a += step(.05, uBoost) * ln(abs(p.y + .07) - abs(p.x) * .4 - .0, .0012) * step(abs(p.x), .04) * (.5 + .5 * sin(uT * 12.0));
  float wb = uWarn * (.5 + .5 * sign(sin(uT * 18.0)));
  vec3 col = mix(uCol, vec3(1.0, .25, .2), wb);
  float edge = step(abs(p.x), .148) * step(abs(p.y), .108);
  gl_FragColor = vec4(mix(col, vec3(1.0), clamp(a - 1.0, 0.0, .5)), clamp(a, 0.0, 1.0) * edge * .95 + .05 * edge);
}`.replace('lp_unused(uLock)', '(.08 - .06 * uLock)');
function jtCkCanvas(ck, s) {
  const u = ck.userData, x = u.ctx, C = u.colGlow, warn = s.warn || '', t = s.t !== undefined ? s.t : performance.now() / 1000, blink = Math.floor(t * 4) % 2 === 0;
  x.clearRect(0, 0, 512, 192); x.font = 'bold 15px Arial, sans-serif'; x.textBaseline = 'middle';
  // left MFD: speed tape, altitude, throttle, boost, hull/shield
  x.fillStyle = '#05080c'; x.fillRect(0, 0, 200, 160);
  x.strokeStyle = C; x.fillStyle = C; x.lineWidth = 2; x.strokeRect(2, 2, 196, 156);
  const spd = Math.round(s.spd || 0), alt = Math.round(s.alt || 0);
  x.textAlign = 'left'; x.fillText('SPD', 10, 16); x.font = 'bold 26px Arial, sans-serif'; x.fillText(String(spd), 10, 40);
  x.font = 'bold 15px Arial, sans-serif'; x.textAlign = 'right'; x.fillText('ALT', 190, 16); x.font = 'bold 26px Arial, sans-serif'; x.fillText(String(alt), 190, 40);
  x.globalAlpha = .45; for (let i = -3; i <= 3; i++) { const v = (Math.floor(spd / 10) + i) * 10, y = 40 - (v - spd) * 1.6 + 46; if (y > 60 && y < 100) { x.fillRect(10, y, 10, 1.5); } } x.globalAlpha = 1;
  const bar = (bx, by, w, h, k, col, lbl) => { x.strokeStyle = col; x.lineWidth = 1.5; x.strokeRect(bx, by, w, h); x.fillStyle = col; x.fillRect(bx + 2, by + 2 + (h - 4) * (1 - k), w - 4, (h - 4) * k); x.font = 'bold 11px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(lbl, bx + w / 2, by + h + 9); };
  bar(14, 66, 16, 70, cl(s.thr || 0, 0, 1), C, 'THR');
  bar(40, 66, 16, 70, cl(s.boost || 0, 0, 1), '#ffd23f', 'BST');
  bar(66, 66, 16, 70, cl(s.heat || 0, 0, 1), (s.heat || 0) > .8 ? '#ff5a4a' : '#ff9a2e', 'HEAT');
  bar(146, 66, 16, 70, cl(s.hp !== undefined ? s.hp : 1, 0, 1), (s.hp || 0) < .3 ? '#ff4b4b' : '#45ff8a', 'HULL');
  bar(170, 66, 16, 70, cl(s.sh || 0, 0, 1), '#5fd2ff', 'SHLD');
  // darts
  const dm = s.dartsMax || 0; x.fillStyle = C; for (let i = 0; i < dm; i++) { x.globalAlpha = i < (s.darts || 0) ? 1 : .2; x.fillRect(96 + (i % 4) * 11, 76 + Math.floor(i / 4) * 30, 6, 22); } x.globalAlpha = 1;
  x.font = 'bold 11px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('DARTS', 115, 145);
  // radar
  const rx = 200, ry = 0; x.fillStyle = '#05080c'; x.fillRect(rx, ry, 160, 160);
  x.save(); x.beginPath(); x.rect(rx, ry, 160, 160); x.clip();
  x.strokeStyle = C; x.globalAlpha = .35; x.lineWidth = 1; for (const rad of [26, 52, 76]) { x.beginPath(); x.arc(rx + 80, ry + 80, rad, 0, TAU); x.stroke(); }
  x.beginPath(); x.moveTo(rx + 80, ry + 4); x.lineTo(rx + 80, ry + 156); x.moveTo(rx + 4, ry + 80); x.lineTo(rx + 156, ry + 80); x.stroke();
  const sw = t * 2.4; x.globalAlpha = .5; const gr = x.createRadialGradient(rx + 80, ry + 80, 0, rx + 80, ry + 80, 78);
  x.fillStyle = C; x.beginPath(); x.moveTo(rx + 80, ry + 80); x.arc(rx + 80, ry + 80, 78, sw - .5, sw); x.closePath(); x.globalAlpha = .18; x.fill(); x.globalAlpha = 1;
  const cts = s.contacts || jtContacts(s);
  for (const c of cts) { const px = rx + 80 + c.x * 76, py = ry + 80 + c.y * 76; x.fillStyle = c.col; x.beginPath(); x.arc(px, py, c.big ? 4.5 : 3.2, 0, TAU); x.fill(); if (c.lock) { x.strokeStyle = '#ff4b4b'; x.strokeRect(px - 6, py - 6, 12, 12); } }
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(rx + 80, ry + 74); x.lineTo(rx + 85, ry + 86); x.lineTo(rx + 75, ry + 86); x.fill();
  x.restore(); x.strokeStyle = C; x.lineWidth = 2; x.strokeRect(rx + 2, ry + 2, 156, 156);
  // annunciator: four warning lights + heading
  const ax0 = 362; x.fillStyle = '#05080c'; x.fillRect(ax0, 0, 150, 160);
  const lights = [['LOCK', 'lock', '#ffb02e'], ['MSL', 'missile', '#ff3b3b'], ['PULL UP', 'ground', '#ff3b3b'], ['DMG', 'damage', '#ff7a2e'], ['STALL', 'stall', '#ffd23f'], ['HEAT', 'heat', '#ff9a2e']];
  lights.forEach(([lbl, kk, col], i) => {
    const on = (warn === kk || (kk === 'heat' && (s.heat || 0) > .85) || (kk === 'damage' && (s.hp !== undefined && s.hp < .25))) && blink;
    const bx = ax0 + 6 + (i % 2) * 72, by = 6 + Math.floor(i / 2) * 40;
    x.fillStyle = on ? col : '#1b1f25'; x.fillRect(bx, by, 66, 32); x.strokeStyle = on ? '#fff' : '#39414b'; x.lineWidth = 1.5; x.strokeRect(bx, by, 66, 32);
    x.fillStyle = on ? '#111' : '#5a636e'; x.font = 'bold 13px Arial, sans-serif'; x.textAlign = 'center'; x.fillText(lbl, bx + 33, by + 17);
  });
  x.fillStyle = C; x.font = 'bold 18px Arial, sans-serif'; x.textAlign = 'center';
  const hdg = Math.round((((-(s.heading || 0)) / DEG) % 360 + 360) % 360);
  x.fillText('HDG ' + String(hdg).padStart(3, '0'), ax0 + 75, 142);
  u.tex.needsUpdate = true;
}
// radar contacts from the match, relative to the player (x right, y down = behind), range 2.5 km
function jtContacts(s) {
  const out = []; if (typeof PLAY === 'undefined' || !PLAY || !PLAY.me || !PLAY.crafts) return out;
  const me = PLAY.me, h = s.heading || 0, ch = Math.cos(h), shh = Math.sin(h), RNG = 2500;
  for (const c of PLAY.crafts) {
    if (c === me || !c.alive || !c.pos) continue;
    const dx = c.pos.x - me.pos.x, dz = c.pos.z - me.pos.z, f = -dx * shh - dz * ch, rgt = dx * ch - dz * shh, d = Math.hypot(f, rgt);
    const k = d > RNG ? RNG / d : 1;
    out.push({ x: rgt / RNG * k, y: -f / RNG * k, col: me.team >= 0 && c.team === me.team ? '#5fb4ff' : '#ff4b4b', lock: me.lock && me.lock.tgt === c, big: d < RNG * .2 });
  }
  return out;
}
function makeCockpit(cockpitId) {
  const def = COSBY.cockpit[cockpitId] || COCKPITS[0], grp = new THREE.Group(); grp.name = 'cockpit';
  const body = jtArr(jtC(def.c[0])), dark = jtArr(jtC(new THREE.Color(def.c[0]).multiplyScalar(.55).getStyle())), black = jtArr(jtC('#0b0d10')), glowC = def.c[1];
  const parts = [], box = (w, h, d, x, y, z, rx, ry, rz, c) => parts.push(jtFromGeo(new THREE.BoxGeometry(w, h, d), jtMtx(x, y, z, rx || 0, ry || 0, rz || 0), 'trim', c || body));
  // dash face (tilted toward the eye), glareshield lip, side consoles, sills
  box(1.9, .3, .06, 0, -.47, -.77, -.32, 0, 0, body);
  box(1.7, .035, .2, 0, -.305, -.83, 0, 0, 0, dark);
  box(.1, .08, .7, -.98, -.42, -.62, 0, 0, 0, dark); box(.1, .08, .7, .98, -.42, -.62, 0, 0, 0, dark);
  // screen bezels
  for (const [w, x0] of [[.27, -.38], [.22, .3], [.21, .58]]) box(w, .22, .02, x0, -.446, -.752, -.32, 0, 0, black);
  // canopy bow posts leaning back out of view, plus the arch
  for (const s of [-1, 1]) { const a = new THREE.Vector3(s * .86, -.31, -.88), b = new THREE.Vector3(s * .66, .62, -.58), m = a.clone().add(b).multiplyScalar(.5), d = b.clone().sub(a), len = d.length();
    const g = new THREE.BoxGeometry(.03, len, .04); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)); g.translate(m.x, m.y, m.z); parts.push(jtFromGeo(g, null, 'trim', dark)); }
  box(1.4, .04, .05, 0, .62, -.58, 0, 0, 0, dark);
  // HUD combiner frame
  box(.33, .014, .03, 0, -.285, -.86, 0, 0, 0, black); box(.012, .22, .012, -.158, -.18, -.865, 0, 0, 0, black); box(.012, .22, .012, .158, -.18, -.865, 0, 0, 0, black);
  // bezel around the attitude ball and screen bezels
  parts.push(jtFromGeo(new THREE.TorusGeometry(.064, .01, 6, 24), jtMtx(0, -.425, -.712, -.32, 0, 0), 'trim', black));
  // throttle slot
  box(.03, .16, .02, -.64, -.43, -.735, -.32, 0, 0, black);
  const stat = new THREE.Mesh(jtMerge(parts, { colors: p => p.c }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .15 }));
  grp.add(stat);
  // screens: one canvas, three planes
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 192; const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const scr = [], plane = (w, h, x, y, z, u0, u1) => { const g = new THREE.PlaneGeometry(w, h); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, lp(u0, u1, uv.getX(i)) / 512); uv.setY(i, lp(32, 192, uv.getY(i)) / 192); } g.rotateX(-.32); g.translate(x, y, z); scr.push(g.toNonIndexed()); };
  plane(.25, .2, -.38, -.44, -.735, 0, 200); plane(.2, .2, .3, -.44, -.735, 200, 360); plane(.19, .2, .58, -.44, -.735, 362, 512);
  const sg = new THREE.BufferGeometry(); const cat = (n) => { const arrs = scr.map(g => g.attributes[n].array); const out = new Float32Array(arrs.reduce((s, a) => s + a.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
  sg.setAttribute('position', new THREE.BufferAttribute(cat('position'), 3)); sg.setAttribute('uv', new THREE.BufferAttribute(cat('uv'), 2));
  grp.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
  // attitude ball
  const bc = document.createElement('canvas'); bc.width = 256; bc.height = 128; const bx = bc.getContext('2d');
  bx.fillStyle = '#2f86d8'; bx.fillRect(0, 0, 256, 64); bx.fillStyle = '#6b4424'; bx.fillRect(0, 64, 256, 64); bx.fillStyle = '#fff'; bx.fillRect(0, 62, 256, 4);
  bx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 1; i < 6; i++) { const dy = i * 64 / 9; bx.fillRect(0, 64 - dy, 256, 1); bx.fillRect(0, 64 + dy, 256, 1); }
  for (let i = 0; i < 12; i++) { bx.fillRect(i * 256 / 12, 0, 1, 128); }
  const bt = new THREE.CanvasTexture(bc); bt.encoding = THREE.sRGBEncoding;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.058, 24, 16), new THREE.MeshBasicMaterial({ map: bt, toneMapped: false })); ball.position.set(0, -.425, -.7); ball.rotation.order = 'ZXY'; grp.add(ball);
  // the aircraft symbol over the ball
  const sym = new THREE.Mesh(new THREE.BoxGeometry(.07, .005, .005), new THREE.MeshBasicMaterial({ color: '#ffd23f', toneMapped: false })); sym.position.set(0, -.425, -.64); grp.add(sym);
  // throttle lever
  const lever = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .05), new THREE.MeshStandardMaterial({ color: jtC('#7d848d'), roughness: .5, metalness: .5 })); grp.add(lever);
  // HUD combiner
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(.3, .22), new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(glowC) }, uPitch: { value: 0 }, uRoll: { value: 0 }, uHead: { value: 0 }, uLock: { value: 0 }, uWarn: { value: 0 }, uT: { value: 0 }, uBoost: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: JT_HUD_FS,
    transparent: true, depthWrite: false, toneMapped: false }));
  hud.position.set(0, -.17, -.86); hud.renderOrder = 9; grp.add(hud);
  grp.traverse(o => { o.frustumCulled = false; });
  Object.assign(grp.userData, { def, ctx: cv.getContext('2d'), tex, ball, lever, hud, colGlow: glowC, nextT: 0 });
  jtCkCanvas(grp, { t: 0 });
  return grp;
}
function updateCockpit(ck, s) {
  if (!ck || !s) return;
  const u = ck.userData, t = s.t !== undefined ? s.t : performance.now() / 1000;
  u.ball.rotation.set((s.pitch || 0) - .55, -(s.heading || 0), -(s.roll || 0));
  const thr = cl(s.thr || 0, 0, 1); u.lever.position.set(-.64, -.5 + thr * .13, -.72 + thr * .04);
  const h = u.hud.material.uniforms; h.uPitch.value = s.pitch || 0; h.uRoll.value = s.roll || 0; h.uHead.value = s.heading || 0; h.uLock.value = cl(s.lock || 0, 0, 1); h.uT.value = t;
  h.uWarn.value = s.warn === 'missile' || s.warn === 'ground' ? 1 : 0; h.uBoost.value = s.boosting ? 1 : 0;
  if (t >= u.nextT || t < u.nextT - 1) { u.nextT = t + 1 / 15; jtCkCanvas(ck, s); }
}
