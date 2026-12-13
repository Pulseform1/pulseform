/* ---------- 12-world: the six maps ----------
   Terrain: one heightfield per map (fine cells over the play area, coarse cells out to the horizon), vertex colours plus
   slope rock/strata/detail noise in the shader; groundY() samples the stored grid with the mesh's own triangles.
   Sky: a gradient dome shader (sun, moon, stars, cirrus) whose horizon is the fog colour; an env map is baked from it.
   Water: a camera-following grid, denser near the camera, with waves in the vertex shader (groundY knows the same waves).
   Clouds: one instanced billboard mesh (drifting, sorted, rising plumes); weather particles wrap around the camera on the GPU.
   Scenery: a shared instanced kit (box, windowed box, cylinder, sphere, cone, light, rock) so destructibles animate by matrix.
   Collisions: a hash grid of colliders (box, sphere, tapered cylinder / floating island) with a per-cell top height. */
let WORLD = null, WD = null;
const WD_CELL = 200, WD_PAD = 80;
const wdS = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function wdC(h) { return new THREE.Color(h).convertSRGBToLinear(); }
function wdCD(h) { return new THREE.Color(h); }
function wdM(x, y, z, sx, sy, sz, ry, rx, rz) { EU.set(rx || 0, ry || 0, rz || 0, 'YXZ'); QQ.setFromEuler(EU); V1.set(x, y, z); V2.set(sx, sy, sz); return new THREE.Matrix4().compose(V1, QQ, V2); }
const wdYield = () => new Promise(r => setTimeout(r));
function wdOwn(o) { if (WD) WD.disp.push(o); return o; }
const WD_GLN = `
float wdH(vec2 p){ p = mod(p, 289.); return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wdN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(wdH(i), wdH(i + vec2(1., 0.)), f.x), mix(wdH(i + vec2(0., 1.)), wdH(i + 1.), f.x), f.y); }
`;

/* ---------- merged geometry builder (non-indexed, with vertex colours and uvs) ---------- */
const WD_NI = new WeakMap();
function wdNI(g) { let n = WD_NI.get(g); if (!n) { n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); WD_NI.set(g, n); } return n; }
function wdBuild() {
  const P = [], N = [], C = [], U = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
  return {
    P, N, C, U,
    add(g0, m, col, cfn) {
      const g = wdNI(g0), p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null, gc = g.attributes.color ? g.attributes.color.array : null;
      nm.getNormalMatrix(m); const e = m.elements;
      for (let i = 0, k = 0; i < p.length; i += 3, k += 2) {
        const x = p[i], y = p[i + 1], z = p[i + 2], wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        P.push(wx, wy, wz); v.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        if (cfn) { const c = cfn(wx, wy, wz, v.y, x, y, z); C.push(c[0], c[1], c[2]); }
        else if (gc) C.push(gc[i] * col.r, gc[i + 1] * col.g, gc[i + 2] * col.b); else C.push(col.r, col.g, col.b);
        if (uv) U.push(uv[k], uv[k + 1]); else U.push(0, 0);
      }
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.computeBoundingSphere(); return g;
    },
    mesh(material, shadow) {
      if (!P.length) return null;
      const m = new THREE.Mesh(wdOwn(this.geo()), material); m.matrixAutoUpdate = false;
      if (shadow) { m.castShadow = true; m.receiveShadow = true; }
      WD.root.add(m); return m;
    },
  };
}
// jitter a geometry's vertices with noise (rocks, island undersides); returns a new non-indexed geometry
function wdRough(g, amt, seed) {
  g = wdNI(g).clone(); const p = g.attributes.position.array, h = (x, y, z) => { const s = Math.sin(x * 12.99 + y * 78.23 + z * 37.71 + seed) * 43758.55; return s - Math.floor(s) - .5; };
  for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], k = amt * h(Math.round(x * 50) / 50, Math.round(y * 50) / 50, Math.round(z * 50) / 50); p[i] += x * k; p[i + 1] += y * k * .6; p[i + 2] += z * k; }
  g.computeVertexNormals(); return g;
}

/* ---------- terrain heightfield ---------- */
function wdAxis(half, inner, N, f) {
  let nOut = Math.max(2, Math.round(N * (1 - f) / 2)); const nIn = N - 2 * nOut;
  const dOut = (half - inner) / nOut, dIn = 2 * inner / nIn, xs = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) xs[i] = i <= nOut ? -half + i * dOut : i <= nOut + nIn ? -inner + (i - nOut) * dIn : inner + (i - nOut - nIn) * dOut;
  return { half, inner, N, nIn, nOut, dIn, dOut, xs };
}
function wdIdx(A, x) {
  if (x <= -A.half) return 0; if (x >= A.half) return A.N - 1e-4;
  if (x < -A.inner) return (x + A.half) / A.dOut;
  if (x < A.inner) return A.nOut + (x + A.inner) / A.dIn;
  return Math.min(A.N - 1e-4, A.nOut + A.nIn + (x - A.inner) / A.dOut);
}
function wdTerrY(x, z) {
  const T = WD.grid; if (!T) return -1e4;
  const A = T.A, n = A.N + 1; let fx = wdIdx(A, x), fz = wdIdx(A, z); const i = fx | 0, j = fz | 0; fx -= i; fz -= j;
  const H = T.H, k = j * n + i, a = H[k], b = H[k + 1], c = H[k + n], d = H[k + n + 1];
  return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
}
function wdWave(x, z, t) {
  const A = WD.wave; if (!A) return 0;
  return A * (Math.sin(x * .019 + t * 1.05) * .45 + Math.sin(z * .016 - t * .85 + x * .006) * .35 + Math.sin((x + z) * .031 + t * 1.6) * .2);
}
// height of the solid surface: terrain, water (with its waves), or the cloud sea on Sky Islands
function groundY(x, z) {
  if (!WD || !WD.ready) return 0;
  if (WD.sea !== null) return WD.sea;
  let y = wdTerrY(x, z);
  if (WD.water !== null) { const w = WD.water + (WD.wave ? wdWave(x, z, G.t) : 0); if (w > y) y = w; }
  return y;
}
function wdTerrN(x, z, out) {
  const e = 3, a = groundY(x - e, z), b = groundY(x + e, z), c = groundY(x, z - e), d = groundY(x, z + e);
  return (out || new THREE.Vector3()).set(a - b, 2 * e, c - d).normalize();
}
const WD_TERR_V = `
#include <common>
varying vec3 vWP; varying vec3 vWN;`;
const WD_TERR_F = `
#include <common>
uniform vec3 uRock; uniform float uRockA, uRockB, uStrata, uSnowLine, uGME; uniform sampler2D uGM; varying vec3 vWP; varying vec3 vWN;` + WD_GLN;
/* natural colour from the vertices, painted ground (fields, roads, airstrips, towns) from the ground map, then slope rock, fine detail and snow */
const WD_TERR_C = `
#include <color_fragment>
{ float dist = distance(vWP, cameraPosition), ff = 1. - smoothstep(120., 1100., dist);
  float wn = wdN(vWP.xz * .011) * .5 + wdN(vWP.xz * .053) * .3 + wdN(vWP.xz * .23) * .2;
  float fn = ff > 0. ? wdN(vWP.xz * .85) * .55 + wdN(vWP.xz * 2.9) * .45 : .5;
  float slope = 1. - normalize(vWN).y;
  float rk = smoothstep(uRockA, uRockB, slope + (wn - .5) * .18);
  if (uGME > 0.) { vec2 gu = vWP.xz / (2. * uGME) + .5; if (gu.x > 0. && gu.x < 1. && gu.y > 0. && gu.y < 1.) { vec4 g = texture2D(uGM, gu); diffuseColor.rgb = mix(diffuseColor.rgb, pow(g.rgb, vec3(2.2)), g.a * (1. - rk * .8)); } }
  vec3 rc = uRock * (1. + uStrata * (sin(vWP.y * .3 + wn * 4.) * .16 + sin(vWP.y * .071 + 1.3) * .12)) * (.85 + .3 * wdN(vWP.xz * .05 + vWP.y * .08));
  diffuseColor.rgb = mix(diffuseColor.rgb, rc, rk) * (.84 + .32 * wn) * (1. + (fn - .5) * .3 * ff);
  if (uSnowLine < 9000.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .95), smoothstep(uSnowLine, uSnowLine + 120., vWP.y + wn * 120.) * (1. - rk * .7)); }`;
function wdTerrMat(o) {
  const m = wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, envMapIntensity: .6 }));
  const u = { uRock: { value: wdC(o.rock || '#6b645c') }, uRockA: { value: o.ra ?? .32 }, uRockB: { value: o.rb ?? .55 }, uStrata: { value: o.strata || 0 }, uSnowLine: { value: o.snow || 1e4 }, uGM: { value: null }, uGME: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', WD_TERR_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', WD_TERR_F).replace('#include <color_fragment>', WD_TERR_C);
  };
  m.userData.u = u; return m;
}
/* ---------- ground map: a 512² painted overlay (colour + weight) over the play area, for fields, hedges, roads, rails, airstrips, squares, craters ----------
   two canvases (opaque colour, grey weight) so edges never bleed to black; combined into one RGBA DataTexture. */
function wdGM(E, base) {
  const N = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); }, x = mk(), y = mk(), k = N / (2 * E);
  x.fillStyle = base || '#7a7a6a'; x.fillRect(0, 0, N, N); y.fillStyle = '#000'; y.fillRect(0, 0, N, N);
  const P = (vx, vz) => [(vx + E) * k, (vz + E) * k], both = f => { f(x); f(y); };
  const G = {
    E, k, x, y,
    style(col, a = 1) { x.fillStyle = x.strokeStyle = col; const v = Math.round(cl(a, 0, 1) * 255); y.fillStyle = y.strokeStyle = `rgb(${v},${v},${v})`; return G; },
    poly(pts) { both(g => { g.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill(); }); return G; },
    rect(cx, cz, hw, hd, yaw) { const c0 = Math.cos(yaw || 0), s0 = Math.sin(yaw || 0); return G.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [cx + a * hw * c0 + b * hd * s0, cz - a * hw * s0 + b * hd * c0])); },
    circ(cx, cz, rad) { const q = P(cx, cz); both(g => { g.beginPath(); g.arc(q[0], q[1], Math.max(.6, rad * k), 0, TAU); g.fill(); }); return G; },
    line(pts, w, dash) { both(g => { g.lineWidth = Math.max(.7, w * k); g.lineCap = g.lineJoin = 'round'; g.setLineDash(dash ? dash.map(v => v * k) : []); g.beginPath(); pts.forEach((p, i) => { const q = P(p.x ?? p[0], p.z ?? p[1]); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.stroke(); g.setLineDash([]); }); return G; },
    done() {
      const a = x.getImageData(0, 0, N, N).data, b = y.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4);
      for (let i = 0; i < N * N; i++) { const j = i * 4; d[j] = a[j]; d[j + 1] = a[j + 1]; d[j + 2] = a[j + 2]; d[j + 3] = b[j]; }
      const t = wdOwn(new THREE.DataTexture(d, N, N, THREE.RGBAFormat)); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
      WD.gmW = { d, N, E, k };
      if (WD.terrain) { const u = WD.terrain.material.userData.u; u.uGM.value = t; u.uGME.value = E; }
      return t;
    },
  };
  return G;
}
// painted weight (0..1) at a point: keeps trees off roads, fields and airstrips
function wdGMw(x, z) { const g = WD.gmW; if (!g) return 0; const i = Math.floor((x + g.E) * g.k), j = Math.floor((z + g.E) * g.k); if (i < 0 || j < 0 || i >= g.N || j >= g.N) return 0; return g.d[(j * g.N + i) * 4 + 3] / 255; }
// builds the grid + mesh; hf(x,z) height, cf(x,z,h,slope,out) writes a linear colour into out
function wdTerrain(hf, cf, o) {
  const N = o.N || G.q.terrain, A = wdAxis(o.half, o.inner, N, o.f || .62), n = N + 1, H = new Float32Array(n * n), xs = A.xs;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = hf(xs[i], xs[j]);
  WD.grid = { A, H };
  const pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), out = [0, 0, 0];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = xs[i], z = xs[j], h = H[k];
    const i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(N, j + 1);
    let nx = -(H[j * n + i1] - H[j * n + i0]) / (xs[i1] - xs[i0]), nz = -(H[j1 * n + i] - H[j0 * n + i]) / (xs[j1] - xs[j0]), ny = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz;
    cf(x, z, h, 1 - ny, out); col[k * 3] = out[0]; col[k * 3 + 1] = out[1]; col[k * 3 + 2] = out[2];
  }
  const idx = new Uint32Array(N * N * 6); let q = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const g = wdOwn(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, wdTerrMat(o)); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; WD.root.add(mesh); WD.terrain = mesh; return mesh;
}
// colour helpers for terrain colour functions (linear rgb)
function wdPal(o) { const r = {}; for (const k in o) r[k] = wdC(o[k]); return r; }
function wdSet(out, c, k) { out[0] = c.r * k; out[1] = c.g * k; out[2] = c.b * k; }
function wdLerp(out, a, b, t) { out[0] = a.r + (b.r - a.r) * t; out[1] = a.g + (b.g - a.g) * t; out[2] = a.b + (b.b - a.b) * t; }
function wdLerpO(out, c, t) { out[0] += (c.r - out[0]) * t; out[1] += (c.g - out[1]) * t; out[2] += (c.b - out[2]) * t; }
// distance field to a polyline, sampled on a coarse grid (bilinear); used for canyons, valleys, rivers, canals
function wdPath(pts, half, cell) {
  const n = Math.ceil(2 * half / cell) + 1, D = new Float32Array(n * n);
  const segD = (x, z) => { let best = 1e9; for (let s = 0; s < pts.length - 1; s++) { const a = pts[s], b = pts[s + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; let t = l2 ? ((x - a.x) * dx + (z - a.z) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = a.x + dx * t - x, ez = a.z + dz * t - z, d = ex * ex + ez * ez; if (d < best) best = d; } return Math.sqrt(best); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) D[j * n + i] = segD(-half + i * cell, -half + j * cell);
  const f = (x, z) => { let fx = (x + half) / cell, fz = (z + half) / cell; if (fx < 0 || fz < 0 || fx >= n - 1 || fz >= n - 1) return 1e5; const i = fx | 0, j = fz | 0; fx -= i; fz -= j; const k = j * n + i; return lp(lp(D[k], D[k + 1], fx), lp(D[k + n], D[k + n + 1], fx), fz); };
  f.exact = segD; f.pts = pts; return f;
}
// smooth a coarse list of control points into an evenly spaced polyline
function wdSpline(ctrl, step) {
  const c = new THREE.CatmullRomCurve3(ctrl.map(p => new THREE.Vector3(p[0], p[2] || 0, p[1])), false, 'centripetal');
  return c.getSpacedPoints(Math.max(4, Math.round(c.getLength() / step)));
}

/* ---------- colliders in a hash grid ---------- */
function wdKey(i, j) { return (i + 1024) * 4096 + (j + 1024); }
function wdCol(c) {
  c.on = true; c.top = c.t === 'b' ? c.y + c.hy : c.t === 's' ? c.y + c.r : c.y1 + (c.A || 0);
  const r = (c.br || 0) + WD_PAD, i0 = Math.floor((c.x - r) / WD_CELL), i1 = Math.floor((c.x + r) / WD_CELL), j0 = Math.floor((c.z - r) / WD_CELL), j1 = Math.floor((c.z + r) / WD_CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const k = wdKey(i, j); let cell = WD.hash.get(k); if (!cell) { cell = { top: -1e9, a: [] }; WD.hash.set(k, cell); }
    cell.a.push(c); if (c.top > cell.top) cell.top = c.top;
  }
  if (c.top > WD.tallest) WD.tallest = c.top;
  WD.cols.push(c); if (c.d) c.d.cols.push(c); return c;
}
function wdBox(x, y, z, hx, hy, hz, yaw, d) { return wdCol({ t: 'b', x, y, z, hx, hy, hz, cs: Math.cos(yaw || 0), sn: Math.sin(yaw || 0), br: Math.hypot(hx, hz), d }); }
function wdSph(x, y, z, r, d) { return wdCol({ t: 's', x, y, z, r, br: r, d }); }
function wdCyl(x, z, y0, y1, r0, r1, d, e, A) { return wdCol({ t: 'c', x, z, y: (y0 + y1) / 2, y0, y1, r0, r1: r1 ?? r0, e: e || 1, A: A || 0, br: Math.max(r0, r1 ?? r0), d }); }
function wdTest(c, p, r) {
  if (c.t === 'b') {
    const dx = p.x - c.x, dz = p.z - c.z, lx = dx * c.cs - dz * c.sn, lz = dx * c.sn + dz * c.cs, ly = p.y - c.y;
    const qx = cl(lx, -c.hx, c.hx), qy = cl(ly, -c.hy, c.hy), qz = cl(lz, -c.hz, c.hz), ex = lx - qx, ey = ly - qy, ez = lz - qz, d2 = ex * ex + ey * ey + ez * ez;
    if (d2 > r * r) return null;
    let nx, ny, nz, d;
    if (d2 > 1e-6) { d = Math.sqrt(d2); nx = ex / d; ny = ey / d; nz = ez / d; d = r - d; }
    else { const px = c.hx - Math.abs(lx), py = c.hy - Math.abs(ly), pz = c.hz - Math.abs(lz); nx = ny = nz = 0; if (py <= px && py <= pz) { ny = Math.sign(ly) || 1; d = py + r; } else if (px <= pz) { nx = Math.sign(lx) || 1; d = px + r; } else { nz = Math.sign(lz) || 1; d = pz + r; } }
    return { y: c.y + c.hy, n: new THREE.Vector3(nx * c.cs + nz * c.sn, ny, -nx * c.sn + nz * c.cs), d, c };
  }
  if (c.t === 's') { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, d2 = dx * dx + dy * dy + dz * dz, rr = c.r + r; if (d2 > rr * rr) return null; const d = Math.sqrt(d2) || 1; return { y: c.y + c.r, n: new THREE.Vector3(dx / d, dy / d, dz / d), d: rr - d, c }; }
  if (p.y + r < c.y0 || p.y - r > c.top) return null;
  const dx = p.x - c.x, dz = p.z - c.z, dh = Math.hypot(dx, dz);
  const k = cl((p.y - c.y0) / (c.y1 - c.y0), 0, 1), rad = c.r0 + (c.r1 - c.r0) * (c.e === 1 ? k : Math.pow(k, c.e));
  if (dh > rad + r) return null;
  const top = c.y1 + (c.A ? c.A * Math.max(0, 1 - (dh / c.r1) ** 2) : 0);
  if (p.y - r > top) return null;
  const side = rad + r - dh, up = top - (p.y - r);
  if (up < side || p.y > top) return { y: top, n: new THREE.Vector3(0, 1, 0), d: up, c };
  return { y: top, n: new THREE.Vector3(dx / (dh || 1), 0, dz / (dh || 1)), d: side, c };
}
// a sphere against everything solid: terrain/water/cloud sea, buildings, ships, islands, arches, lava bombs
function worldCollide(p, r) {
  if (!WD || !WD.ready) return null;
  const gy = groundY(p.x, p.z);
  if (p.y - r < gy) return { y: gy, n: WD.sea !== null || (WD.water !== null && gy <= WD.water + 6) ? new THREE.Vector3(0, 1, 0) : wdTerrN(p.x, p.z), d: gy - (p.y - r), ground: true };
  const cell = WD.hash.get(wdKey(Math.floor(p.x / WD_CELL), Math.floor(p.z / WD_CELL)));
  if (cell && p.y - r <= cell.top) for (const c of cell.a) { if (!c.on) continue; const h = wdTest(c, p, r); if (h) return h; }
  if (WD.bombs) for (const b of WD.bombs) if (b.on) { const dx = p.x - b.p.x, dy = p.y - b.p.y, dz = p.z - b.p.z, rr = r + b.s; if (dx * dx + dy * dy + dz * dz < rr * rr) { const d = Math.hypot(dx, dy, dz) || 1; return { y: b.p.y, n: new THREE.Vector3(dx / d, dy / d, dz / d), d: rr - d, lava: true }; } }
  return null;
}
// a projectile or blast touched the world: damage destructibles, return true if it should stop
function worldHit(p, r, dmg, fromId) {
  if (!WD || !WD.ready) return false;
  let hit = false;
  const gy = groundY(p.x, p.z);
  if (p.y - r <= gy) { hit = true; if (WD.ices) for (const d of WD.ices) if (d.st === 0 && Math.hypot(p.x - d.p.x, p.z - d.p.z) < d.r + r && Math.abs(p.y - d.p.y) < r + 6) wdDamage(d, dmg, fromId, p); }
  const cell = WD.hash.get(wdKey(Math.floor(p.x / WD_CELL), Math.floor(p.z / WD_CELL)));
  if (cell && p.y - r <= cell.top) for (const c of cell.a) {
    if (!c.on || !wdTest(c, p, r)) continue;
    hit = true; if (c.d && c.d.st === 0) wdDamage(c.d, dmg, fromId, p);
    if (r < 12) break;
  }
  return hit;
}
// distance along a ray to the first solid thing (or -1): for AI look-ahead and spawn checks
function worldProbe(p, dir, dist, r) {
  if (!WD || !WD.ready) return -1; r = r || 8; const q = WD.pq || (WD.pq = new THREE.Vector3());
  for (let s = 0; s <= dist; s += Math.max(12, r)) { q.copy(p).addScaledVector(dir, s); if (worldCollide(q, r)) return s; }
  return -1;
}

/* ---------- sky, fog, light, time of day, weather presets ---------- */
const WD_TIME = {
  dawn: { el: 8, zen: '#3f64a3', hor: '#f3bb98', sun: '#ffc9a0', sunI: 1.9, sky: '#b2c0e2', gnd: '#6e5a52', hemiI: .62, exp: .98, star: .12, night: .35, cl: '#ffe0c8', cs: '#7e819f' },
  day: { el: 58, zen: '#2c63c4', hor: '#b9d4ee', sun: '#fff4e2', sunI: 2.35, sky: '#d6e7ff', gnd: '#7a6c5c', hemiI: .72, exp: 1, star: 0, night: 0, cl: '#ffffff', cs: '#aab9cf' },
  dusk: { el: 6, zen: '#2c3170', hor: '#ff9f6c', sun: '#ff9c5e', sunI: 1.8, sky: '#8f8abd', gnd: '#5c423c', hemiI: .58, exp: 1.02, star: .25, night: .6, cl: '#ffbe92', cs: '#5d5a84' },
  night: { el: 38, zen: '#060c20', hor: '#22324f', sun: '#aac0ee', sunI: .65, sky: '#4a6694', gnd: '#1a2030', hemiI: .95, exp: 1.25, star: 1, night: 1, cl: '#5f6f94', cs: '#232c42', moon: 1 },
};
const WD_WX = {
  clear: { grey: 0, dark: 0, fog: 1, cl: .75, wind: 2, shake: .03, sunK: 1, wave: .7 },
  cloudy: { grey: .42, dark: .1, fog: .78, cl: 1.5, wind: 4, shake: .06, sunK: .6, wave: 1.1 },
  rain: { grey: .62, dark: .3, fog: .45, cl: 1.6, wind: 7, shake: .14, sunK: .38, p: 'rain', wave: 1.7 },
  storm: { grey: .78, dark: .48, fog: .36, cl: 1.9, wind: 13, shake: .32, sunK: .26, p: 'rain', bolt: 1, wave: 3.4 },
  snow: { grey: .55, dark: .08, fog: .42, cl: 1.4, wind: 4, shake: .08, sunK: .5, p: 'snow', tint: '#dde6f0' },
  blizzard: { grey: .86, dark: .12, fog: .16, cl: 1.6, wind: 16, shake: .42, sunK: .3, p: 'snow', tint: '#e2e9f1' },
  haze: { grey: .35, dark: 0, fog: .48, cl: .5, wind: 3, shake: .05, sunK: .85, tint: '#ead2a6' },
  sandstorm: { grey: .88, dark: .22, fog: .15, cl: .4, wind: 18, shake: .48, sunK: .35, p: 'sand', tint: '#c38b54' },
  fog: { grey: .78, dark: .08, fog: .13, cl: 1, wind: 1, shake: .02, sunK: .45, tint: '#c4cad0' },
  ash: { grey: .7, dark: .35, fog: .36, cl: 1.3, wind: 5, shake: .12, sunK: .42, p: 'ash', tint: '#6c625b' },
  eruption: { grey: .8, dark: .45, fog: .3, cl: 1.5, wind: 8, shake: .3, sunK: .32, p: 'ash', tint: '#7d4b3c', erupt: 1 },
};
/* per-map look: sun azimuth, horizon tint, cloud heights */
const WD_LOOK = {
  pacific: { az: 2.2, tint: null, cb: [650, 1700] },
  frozen: { az: 2.7, tint: '#dbe8f5', tk: .35, cb: [1100, 2600] },
  desert: { az: 1.9, tint: '#efd2a2', tk: .4, cb: [1700, 2900] },
  metro: { az: 2.4, tint: '#c9ccd2', tk: .2, cb: [700, 1600] },
  volcano: { az: 2.0, tint: '#b49686', tk: .35, cb: [1000, 2300] },
  sky: { az: 2.5, tint: null, cb: [150, 2700] },
};
const WD_SKY_V = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }`;
const WD_SKY_F = `uniform vec3 uZen, uHor, uSun, uSunC; uniform float uStars, uMoon, uFlash, uCirrus, uT, uLin, uHaze, uIn; uniform vec3 uInC; varying vec3 vD;` + WD_GLN + `
float wdH3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main(){
  vec3 d = normalize(vD); float y = d.y;
  vec3 col = mix(uHor, uZen, pow(clamp(y, 0., 1.), .5 + uHaze));
  float sd = max(dot(d, uSun), 0.);
  col += uSunC * (pow(sd, 5.) * .3 + pow(sd, 48.) * .45) * (1. - uMoon * .75) * smoothstep(-.25, .05, y);
  if (uCirrus > 0. && y > 0. && uLin < .5) { vec2 uv = d.xz / (y + .1) * 1.3 + uT * .003; float c = wdN(uv) * .5 + wdN(uv * 2.7) * .3 + wdN(uv * 6.3) * .2;
    c = smoothstep(.52, .86, c) * uCirrus * smoothstep(0., .3, y); col = mix(col, mix(uHor, vec3(1.), .5 - uMoon * .35) + uSunC * pow(sd, 3.) * .3, c * .55); }
  if (uStars > 0.) { vec3 q = d * 260.; float h = wdH3(floor(q)); vec3 f = fract(q) - .5; float s = step(.993, h) * smoothstep(.3, 0., length(f)) * (.6 + .4 * sin(uT * 2. + h * 90.)); col += vec3(s) * uStars * smoothstep(0., .25, y); }
  float disc = smoothstep(.99935 - uMoon * .0004, .99965 - uMoon * .0003, sd) * smoothstep(-.03, .02, y);
  col = mix(col, uMoon > .5 ? vec3(.93, .95, 1.) : vec3(1.3, 1.22, 1.05), disc * clamp(1. - uHaze * 1.9, 0., 1.));
  col = mix(col, uHor, smoothstep(.0, -.06, y));
  col += uFlash * vec3(.5, .55, .7) * (.4 + .6 * smoothstep(-.1, .4, y));
  col = mix(col, uInC, uIn * (1. - uLin));
  vec4 o = vec4(col, 1.); if (uLin > .5) o = linearToOutputTexel(vec4(pow(max(col, 0.), vec3(2.2)), 1.)); gl_FragColor = o;
}`;
function wdSkyMat(lin) {
  return wdOwn(new THREE.ShaderMaterial({ uniforms: Object.assign({}, WD.SU, { uLin: { value: lin ? 1 : 0 } }), vertexShader: WD_SKY_V, fragmentShader: WD_SKY_F, side: THREE.BackSide, depthWrite: false, fog: false }));
}
function wdSky() {
  const U = WD.SU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() },
    uStars: { value: 0 }, uMoon: { value: 0 }, uFlash: { value: 0 }, uIn: { value: 0 }, uInC: { value: new THREE.Color() }, uCirrus: { value: .5 }, uT: WD.U.uT, uHaze: { value: 0 } };
  const g = wdOwn(new THREE.SphereGeometry(1000, 32, 16));
  const m = new THREE.Mesh(g, wdSkyMat(false)); m.frustumCulled = false; m.renderOrder = -10; WD.root.add(m); WD.sky = m;
  WD.envScene = new THREE.Scene(); WD.envScene.add(new THREE.Mesh(g, wdSkyMat(true)));
}
function wdLum(c) { return c.r * .3 + c.g * .59 + c.b * .11; }
// applies WORLD.time + WORLD.weather to sky, fog, lights, clouds, water, emissives
function wdAtmos() {
  const T = WD_TIME[WD.time] || WD_TIME.day, X = WD_WX[WD.weather] || WD_WX.clear, L = WD_LOOK[WD.id] || WD_LOOK.pacific, U = WD.U, SU = WD.SU;
  const el = T.el * DEG, az = L.az + (T.moon ? 2.4 : WD.time === 'dusk' ? .9 : WD.time === 'dawn' ? -1.4 : 0);
  WD.sunDir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).normalize(); G.sunDir = WD.sunDir;
  const hor = wdCD(T.hor), zen = wdCD(T.zen), lit = wdLum(hor) / wdLum(wdCD(WD_TIME.day.hor));
  if (L.tint) hor.lerp(wdCD(L.tint).multiplyScalar(cl(lit * 1.05, .1, 1)), L.tk * (T.moon ? .3 : 1));
  const grey = new THREE.Color().setScalar(wdLum(hor));
  const wt = X.tint ? wdCD(X.tint).multiplyScalar(cl(lit * 1.1, .12, 1)) : grey.clone().multiplyScalar(1 - X.dark * .5);
  hor.lerp(wt, X.grey); zen.lerp(wt.clone().multiplyScalar(.82), X.grey * .9); if (!X.tint) { hor.multiplyScalar(1 - X.dark * .45); zen.multiplyScalar(1 - X.dark * .55); }
  SU.uHor.value.copy(hor); SU.uZen.value.copy(zen); SU.uSun.value.copy(WD.sunDir);
  SU.uSunC.value.copy(wdCD(T.sun)).multiplyScalar((X.sunK || 1) * (T.moon ? .25 : 1)); SU.uStars.value = T.star * (1 - X.grey); SU.uMoon.value = T.moon ? 1 : 0;
  SU.uCirrus.value = WD.weather === 'clear' ? .55 : WD.weather === 'cloudy' ? .8 : .3; SU.uHaze.value = X.grey * .6;
  const far = (G.q.draw * .62 + 900) * X.fog * (WD.id === 'sky' ? 1.1 : 1);
  if (!G.scene.fog) G.scene.fog = new THREE.Fog(hor.getHex(), 10, 100);
  G.scene.fog.color.copy(hor); G.scene.fog.near = far * (X.fog < .3 ? .02 : .07); G.scene.fog.far = far;
  WD.fogBase = { c: hor.clone(), n: G.scene.fog.near, f: far };
  U.uFogC.value.copy(hor); U.uFogN.value = G.scene.fog.near; U.uFogF.value = far;
  G.scene.background = null;
  G.sun.color.copy(wdCD(T.sun)); G.sun.intensity = T.sunI * (X.sunK || 1); G.sun.position.copy(WD.sunDir).multiplyScalar(900);
  G.hemi.color.copy(wdCD(T.sky)).lerp(grey, X.grey * .5); G.hemi.groundColor.copy(wdCD(T.gnd)); G.hemi.intensity = (T.hemiI * (1 - X.dark * .25) + X.grey * .2) * (WD.menuFast ? 1 : .55);
  WD.hemiBase = G.hemi.intensity;
  G.r.toneMappingExposure = T.exp * (1 - X.dark * .12);
  U.uNight.value = Math.max(T.night, X.dark * .5);
  const cl0 = wdCD(T.cl), cs0 = wdCD(T.cs), cg = cl0.clone().lerp(wt, .5).multiplyScalar(1 - X.dark * .4);
  U.uCl.value.copy(cl0).lerp(cg, X.grey); U.uCs.value.copy(cs0).lerp(cg.clone().multiplyScalar(.55), X.grey);
  U.uSun.value.copy(WD.sunDir);
  WD.wind = X.wind; WD.shakeK = X.shake; WD.bolt = !!X.bolt; WD.erupt = !!X.erupt && !!WD.craters;
  if (WD.water !== null && WD.waterMesh) { WD.wave = G.q.water === 'flat' ? 0 : (X.wave || 1) * (WD.waveK || 1); U.uAmp.value = WD.wave; const dk = Math.min(.9, T.night * .7 + X.dark * 1.1); WD.waterMesh.material.color.copy(wdC(WD.waterCol || '#0e4a6a')).lerp(wdC('#0c1a24'), dk); U.uShal.value.copy(wdC(WD.waterShal || '#2f7f86')).lerp(wdC('#0c1a24'), dk).lerp(U.uFogC.value, X.grey * .3); }
  else WD.wave = 0;
  if (WD.cloudMesh) wdCloudVis();
  wdParticles(X.p);
  if (G.r && !WD.menuFast) wdEnv();
  if (WD.onAtmos) WD.onAtmos(T, X);
}
function wdEnv() {
  if (!WD.pmrem) WD.pmrem = new THREE.PMREMGenerator(G.r);
  if (WD.envRT) WD.envRT.dispose();
  WD.envRT = WD.pmrem.fromScene(WD.envScene, .02);
  G.scene.environment = WD.envRT.texture;
}
function setTimeOfDay(t) { if (!WD || !WD_TIME[t]) return; WD.time = t; if (WORLD) WORLD.time = t; wdAtmos(); }
function setWeather(w) { if (!WD || !WD_WX[w]) return; WD.weather = w; if (WORLD) WORLD.weather = w; wdAtmos(); }

/* ---------- water ---------- */
const WD_WATER_V = `
#include <common>
uniform float uT, uAmp; varying vec3 vWP; varying float vWH;
vec3 wdWave(vec2 p){ float a = p.x * .019 + uT * 1.05, b = p.y * .016 - uT * .85 + p.x * .006, c = (p.x + p.y) * .031 + uT * 1.6;
  return uAmp * vec3(sin(a) * .45 + sin(b) * .35 + sin(c) * .2, .45 * .019 * cos(a) + .35 * .006 * cos(b) + .2 * .031 * cos(c), .35 * .016 * cos(b) + .2 * .031 * cos(c)); }`;
const WD_WATER_F = `
#include <common>
uniform float uT, uAmp, uDepE, uWkN; uniform sampler2D uDep; uniform vec3 uShal; uniform vec4 uWk[8]; varying vec3 vWP; varying float vWH;` + WD_GLN;
/* depth from a baked texture: shallow tint over reefs and beaches, a moving foam line on every shore, see-through lagoons;
   ship wakes (a churned centre line plus the two Kelvin arms) from up to 8 ships */
const WD_WATER_C = `#include <color_fragment>
{ float dep = 60.; vec2 du = vWP.xz / (2. * uDepE) + .5; if (uDepE > 0. && du.x > 0. && du.x < 1. && du.y > 0. && du.y < 1.) dep = texture2D(uDep, du).r * 60.;
  float dist = distance(vWP, cameraPosition), fd = 1. - smoothstep(1500., 5000., dist);
  diffuseColor.rgb = mix(diffuseColor.rgb, uShal, (1. - smoothstep(0., 26., dep)) * .85);
  float fn = wdN(vWP.xz * .07 + uT * .21) * .6 + wdN(vWP.xz * .29 - uT * .37) * .4;
  float foam = (1. - smoothstep(.2, 2.2 + fn * 3., dep)) * smoothstep(.3, .62, fn + .22 * sin(dep * 2.6 - uT * 1.7)) * fd;
  for (int i = 0; i < 8; i++) { if (float(i) >= uWkN) break; vec4 w = uWk[i]; vec2 d = vWP.xz - w.xy; float al = -dot(d, w.zw), la = abs(dot(d, vec2(-w.w, w.z)));
    if (al > -4. && al < 900.) { float k = exp(-al / 420.) * smoothstep(-4., 10., al);
      float c = (1. - smoothstep(3. + al * .05, 9. + al * .1, la)) * smoothstep(.25, .7, wdN(vWP.xz * .25 - w.zw * uT * 1.5) + .3) * k;
      float arm = (1. - smoothstep(1.5 + al * .015, 4. + al * .03, abs(la - al * .34))) * k * .55 * step(12., al);
      foam = max(foam, max(c, arm)); } }
  foam += smoothstep(.6, 1., vWH) * smoothstep(1.2, 3.2, uAmp) * smoothstep(.45, .75, wdN(vWP.xz * .06 + uT * .2)) * .7;
  foam = clamp(foam, 0., 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .86, .88), foam * .85);
  diffuseColor.a = max(mix(.5, diffuseColor.a, smoothstep(0., 9., dep)), foam); }`;
function wdWater(y, col, shal) {
  WD.water = y; WD.waterCol = col; if (shal) WD.waterShal = shal;
  const flat = G.q.water === 'flat', N = flat ? 16 : G.q.detail >= 2 ? 150 : 110, R = 32000, a = flat ? 1 : .04;
  const n = N + 1, pos = new Float32Array(n * n * 3), ax = new Float32Array(n);
  for (let i = 0; i < n; i++) { const u = i / N * 2 - 1; ax[i] = R * (a * u + (1 - a) * u * u * u); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 3; pos[k] = ax[i]; pos[k + 1] = 0; pos[k + 2] = ax[j]; }
  const idx = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = j * n + i; idx.push(p, p + n, p + 1, p + 1, p + n, p + n + 1); }
  const g = wdOwn(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = wdOwn(new THREE.MeshStandardMaterial({ color: wdC(col), roughness: .12, metalness: .05, transparent: true, opacity: .93, envMapIntensity: .9 }));
  const U = WD.U;
  if (!U.uDep) { U.uDep = { value: null }; U.uDepE = { value: 0 }; U.uShal = { value: wdC(WD.waterShal || '#2f7f86') }; U.uWk = { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }; U.uWkN = { value: 0 }; }
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.uniforms.uAmp = U.uAmp; s.uniforms.uDep = U.uDep; s.uniforms.uDepE = U.uDepE; s.uniforms.uShal = U.uShal; s.uniforms.uWk = U.uWk; s.uniforms.uWkN = U.uWkN;
    s.vertexShader = s.vertexShader.replace('#include <common>', WD_WATER_V)
      .replace('#include <beginnormal_vertex>', `vec3 wpos = (modelMatrix * vec4(position, 1.)).xyz; float wf = 1. - smoothstep(1300., 2600., distance(wpos.xz, cameraPosition.xz)); vec3 wv = wdWave(wpos.xz) * wf; vec3 objectNormal = normalize(vec3(-wv.y, 1., -wv.z));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += wv.x; vWP = wpos; vWH = wv.x / max(uAmp, .01);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', WD_WATER_F)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec2 q = vWP.xz * .09; float e = .35; float h0 = wdN(q + uT * .3) + wdN(q * 2.3 - uT * .4) * .5;
        float hx = wdN(q + vec2(e, 0.) + uT * .3) + wdN((q + vec2(e, 0.)) * 2.3 - uT * .4) * .5, hz = wdN(q + vec2(0., e) + uT * .3) + wdN((q + vec2(0., e)) * 2.3 - uT * .4) * .5;
        float fade = 1. - smoothstep(300., 1800., distance(vWP, cameraPosition));
        normal = normalize(normal + (viewMatrix * vec4(h0 - hx, 0., h0 - hz, 0.)).xyz * .22 * fade); }`)
      .replace('#include <color_fragment>', WD_WATER_C);
  };
  const mesh = new THREE.Mesh(g, m); mesh.position.y = y; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.receiveShadow = !!G.q.shadow;
  WD.root.add(mesh); WD.waterMesh = mesh;
}
// bakes water depth (0..60 m) over [-E, E] into a 256² texture for shore foam, shallows and see-through lagoons
function wdDepthBake(E) {
  const N = 256, d = new Uint8Array(N * N * 4), w = WD.water;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * 2 * E - E, z = (j + .5) / N * 2 * E - E, v = cl((w - wdTerrY(x, z)) / 60, 0, 1) * 255, k = (j * N + i) * 4; d[k] = d[k + 1] = d[k + 2] = v; d[k + 3] = 255; }
  const t = wdOwn(new THREE.DataTexture(d, N, N, THREE.RGBAFormat)); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  WD.U.uDep.value = t; WD.U.uDepE.value = E;
}
// ship wakes for the water shader: list of {x, z, yaw} (stern position, heading yaw: bow toward local -z)
function wdWakes(list) { const U = WD.U; list.slice(0, 8).forEach((s, i) => U.uWk.value[i].set(s.x, s.z, -Math.sin(s.yaw), -Math.cos(s.yaw))); U.uWkN.value = Math.min(8, list.length); }

/* ---------- clouds: instanced billboards (one draw call), sorted back to front, drifting and wrapping ---------- */
const WD_CLOUD_V = `
attribute vec4 iP; attribute vec4 iD; attribute vec3 iC;
uniform vec2 uDrift, uWd; uniform float uT, uW, uFogN, uFogF; uniform vec3 uSun;
varying vec2 vUv; varying float vA, vL, vH, vFog; varying vec3 vC;
void main(){
  vec3 c = iP.xyz; float s = iP.w, a = iD.x;
  if (iD.z > 0.) { float k = fract(uT * iD.z / iD.w + iD.y); c.y += k * iD.w; s *= 1. + k * 1.8; c.xz += uWd * k * iD.w * .4; a *= smoothstep(0., .1, k) * (1. - k); }
  else c.xz = mod(c.xz + uDrift + uW, 2. * uW) - uW;
  vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float ro = iD.y * 6.283, cr = cos(ro), sr = sin(ro);
  vec2 q = vec2(cr * position.x - sr * position.y, sr * position.x + cr * position.y);
  vec3 wp = c + (camR * q.x + camU * q.y) * s;
  float dist = distance(cameraPosition, c);
  vA = a * smoothstep(s * .2, s * 1.05, dist);
  vUv = position.xy + .5; vC = iC; vH = position.y + .5;
  vL = dot(normalize(camR * position.x + camU * position.y + vec3(0., .25, 0.)), uSun) * .5 + .5;
  vFog = smoothstep(uFogN, uFogF * 1.15, dist);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.);
}`;
const WD_CLOUD_F = `
uniform sampler2D map; uniform vec3 uCl, uCs, uFogC; uniform float uFlash;
varying vec2 vUv; varying float vA, vL, vH, vFog; varying vec3 vC;
void main(){
  float a = texture2D(map, vUv).a * vA; if (a < .01) discard;
  float l = clamp(vL * .7 + vH * .5 - .15, 0., 1.);
  vec3 col = mix(uCs, uCl, l) * vC + uFlash * vec3(.35, .38, .5);
  gl_FragColor = vec4(mix(col, uFogC, vFog), a);
}`;
// puffs: array of {x,y,z,s,a,rise,rh,c:[r,g,b]}
function wdClouds(puffs) {
  const n = puffs.length; if (!n) return;
  const base = new THREE.PlaneGeometry(1, 1), g = wdOwn(new THREE.InstancedBufferGeometry());
  g.index = base.index; g.setAttribute('position', base.attributes.position); g.instanceCount = n;
  const P = new Float32Array(n * 4), D = new Float32Array(n * 4), C = new Float32Array(n * 3);
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(D, 4)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(C, 3));
  const U = WD.U, m = wdOwn(new THREE.ShaderMaterial({ uniforms: { map: { value: puffTex() }, uDrift: U.uDrift, uWd: U.uWd, uT: U.uT, uW: { value: WD.S * 3 }, uFogN: U.uFogN, uFogF: U.uFogF, uSun: U.uSun, uCl: U.uCl, uCs: U.uCs, uFogC: U.uFogC, uFlash: WD.SU.uFlash },
    vertexShader: WD_CLOUD_V, fragmentShader: WD_CLOUD_F, transparent: true, depthWrite: false, fog: false }));
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; WD.root.add(mesh);
  WD.cloudMesh = mesh; WD.puffs = puffs; WD.cW = WD.S * 3; WD.cOrd = puffs.map((_, i) => i); WD.cSortT = 0;
  wdCloudWrite();
}
function wdCloudWrite() {
  const g = WD.cloudMesh.geometry, P = g.attributes.iP.array, D = g.attributes.iD.array, C = g.attributes.iC.array, ord = WD.cOrd, vis = WD.cVis || 1;
  for (let k = 0; k < ord.length; k++) { const p = WD.puffs[ord[k]], show = p.rise || p.keep || p.r < vis;
    P[k * 4] = p.x; P[k * 4 + 1] = p.y; P[k * 4 + 2] = p.z; P[k * 4 + 3] = p.s; D[k * 4] = show ? p.a : 0; D[k * 4 + 1] = p.rot; D[k * 4 + 2] = p.rise || 0; D[k * 4 + 3] = p.rh || 1;
    C[k * 3] = p.c[0]; C[k * 3 + 1] = p.c[1]; C[k * 3 + 2] = p.c[2]; }
  g.attributes.iP.needsUpdate = g.attributes.iD.needsUpdate = g.attributes.iC.needsUpdate = true;
}
// cloud cover follows the weather: each puff has a random r in 0..1 and shows when r < cover
function wdCloudVis() { const X = WD_WX[WD.weather] || WD_WX.clear; WD.cVis = cl(X.cl / 1.9, .2, 1) * (WD.cloudMul || 1); wdCloudWrite(); }
function wdCloudPos(p, out) {
  if (p.rise) return out.set(p.x, p.y + p.rh * .5, p.z);
  const W = WD.cW, d = WD.U.uDrift.value, m = (v, o) => { v = (v + o + W) % (2 * W); if (v < 0) v += 2 * W; return v - W; };
  return out.set(m(p.x, d.x), p.y, m(p.z, d.y));
}
function wdCloudStep(dt, cam) {
  const U = WD.U; U.uDrift.value.x += WD.wdx * (3 + WD.wind * .6) * dt; U.uDrift.value.y += WD.wdz * (3 + WD.wind * .6) * dt;
  // flying inside a cloud bank pulls the fog in
  let k = 0; const q = V3, vis = WD.cVis || 1;
  for (const p of WD.puffs) { if (p.rise || (!p.keep && p.r >= vis) || p.a < .5) continue; if (Math.abs(cam.y - p.y) > p.s) continue; wdCloudPos(p, q); const d = q.distanceTo(cam), s = p.s * .55; if (d < s) k = Math.max(k, 1 - d / s); }
  WD.inCloud = damp(WD.inCloud || 0, Math.min(1, k * 1.6), 4, dt);
  WD.cSortT -= dt;
  if (WD.cSortT <= 0) {
    WD.cSortT = .3; const dist = WD.cDist || (WD.cDist = new Float32Array(WD.puffs.length));
    WD.puffs.forEach((p, i) => { wdCloudPos(p, q); dist[i] = q.distanceToSquared(cam); });
    WD.cOrd.sort((a, b) => dist[b] - dist[a]); wdCloudWrite();
  }
}
// cloud field: clusters of puffs + a few huge banks, heights from the map look
function wdCloudField(r, o = {}) {
  const L = WD_LOOK[WD.id], S = WD.S, out = [], nCl = Math.round(G.q.clouds * (o.mul || 1) * (WD.menu ? .7 : 1));
  const push = (x, y, z, s, a, extra) => out.push(Object.assign({ x, y, z, s, a, rot: r(), r: r(), c: [1, 1, 1] }, extra || {}));
  for (let i = 0; i < nCl; i++) {
    const cx = r.r(-S * 2.9, S * 2.9), cz = r.r(-S * 2.9, S * 2.9), cy = r.r(L.cb[0], L.cb[1]), n = r.i(4, 9), sp = r.r(180, 480), big = r.r(.8, 1.4), rv = r();
    for (let j = 0; j < n; j++) push(cx + r.r(-sp, sp), cy + r.r(-20, 90) * big, cz + r.r(-sp * .6, sp * .6), r.r(150, 330) * big, r.r(.55, .9), { r: rv });
  }
  const nb = o.banks ?? 4;
  for (let b = 0; b < nb; b++) {
    const ang = r() * TAU, rad = r.r(.3, 1) * S, cx = Math.cos(ang) * rad, cz = Math.sin(ang) * rad, cy = r.r(L.cb[0] + 100, L.cb[0] + 600), np = Math.round((G.q.detail >= 2 ? 34 : 20) * (WD.menu ? .6 : 1));
    for (let j = 0; j < np; j++) push(cx + r.r(-900, 900), cy + r.r(-80, 200), cz + r.r(-500, 500), r.r(260, 460), r.r(.6, .85), { r: b / nb * .6 });
  }
  return out;
}

/* ---------- weather particles: GPU-wrapped box around the camera ---------- */
const WD_PART_V = `
attribute vec4 a; uniform vec3 uCam, uVel; uniform float uT, uBox, uSize, uPx, uLen, uSway; varying float vA;
void main(){
  vec3 p = a.xyz * uBox + uVel * uT * (.75 + .5 * a.w) + vec3(sin(uT * 1.3 + a.w * 40.), 0., cos(uT * 1.1 + a.w * 30.)) * uSway;
  vec3 l = mod(p - uCam, uBox) - uBox * .5; vec3 wp = uCam + l - normalize(uVel) * uLen * position.x;
  vA = 1. - smoothstep(uBox * .28, uBox * .5, length(l));
  vec4 mv = viewMatrix * vec4(wp, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uSize * uPx / -mv.z, 1., 22.);
}`;
const WD_PART_F = `uniform vec3 uCol; uniform float uOp, uPts; varying float vA;
void main(){ float a = vA * uOp; if (uPts > .5) a *= 1. - smoothstep(.2, .5, length(gl_PointCoord - .5)); gl_FragColor = vec4(uCol, a); }`;
function wdParticles(kind) {
  if (WD.partKind === kind && WD.part) return;
  if (WD.part) { WD.root.remove(WD.part); WD.part.geometry.dispose(); WD.part.material.dispose(); WD.part = null; }
  WD.partKind = kind; if (!kind || WD.menu) return;
  const lines = kind === 'rain', n = Math.round(G.q.parts * (lines ? 6 : 4.5)), r = rng(77);
  const A = new Float32Array(n * (lines ? 8 : 4)), Pp = new Float32Array(n * (lines ? 6 : 3));
  for (let i = 0; i < n; i++) { const v = [r(), r(), r(), r()]; for (let e = 0; e < (lines ? 2 : 1); e++) { const k = lines ? i * 2 + e : i; A.set(v, k * 4); Pp[k * 3] = e; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 4));
  const cfg = { rain: { box: 120, vel: [-3, -70, -2], size: 0, len: 4, sway: 0, col: '#b8c4d4', op: .42 }, snow: { box: 150, vel: [3, -7, 2], size: .55, len: 0, sway: 3, col: '#ffffff', op: .85 },
    sand: { box: 130, vel: [38, -3, 14], size: .9, len: 0, sway: 4, col: '#d2a46c', op: .6 }, ash: { box: 160, vel: [5, -5, 3], size: 1.2, len: 0, sway: 3, col: '#4a4542', op: .75 } }[kind];
  if (WD.weather === 'blizzard') { cfg.vel = [26, -10, 12]; cfg.op = .95; }
  const U = WD.U, m = new THREE.ShaderMaterial({ uniforms: { uCam: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(...cfg.vel) }, uT: U.uT, uBox: { value: cfg.box }, uSize: { value: cfg.size }, uPx: U.uPx, uLen: { value: cfg.len }, uSway: { value: cfg.sway },
    uCol: { value: wdCD(cfg.col) }, uOp: { value: cfg.op }, uPts: { value: lines ? 0 : 1 } }, vertexShader: WD_PART_V, fragmentShader: WD_PART_F, transparent: true, depthWrite: false, fog: false });
  const o = lines ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; WD.root.add(o); WD.part = o;
  const T = WD_TIME[WD.time]; m.uniforms.uCol.value.multiplyScalar(T.moon ? (kind === 'snow' ? .7 : .4) : WD.time === 'day' ? 1 : .8);
}

/* ---------- lightning ---------- */
function wdBoltMake() {
  const n = 40, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 18), 3));
  const m = new THREE.MeshBasicMaterial({ color: 0xe8efff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const o = new THREE.Mesh(wdOwn(g), wdOwn(m)); o.frustumCulled = false; o.visible = false; o.renderOrder = 8; WD.root.add(o); WD.boltMesh = o;
}
function wdStrike(cam) {
  if (!WD.boltMesh) wdBoltMake();
  const a = R() * TAU, d = rr(500, 3200), x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d, top = Math.max(cam.y + 300, (WD_LOOK[WD.id].cb[0] || 900) + 300), bot = groundY(x, z);
  const pts = []; let px = x, pz = z; const segs = 22;
  for (let i = 0; i <= segs; i++) { const y = lp(top, bot, i / segs); pts.push(new THREE.Vector3(px, y, pz)); px += rr(-40, 40); pz += rr(-40, 40); }
  const arr = WD.boltMesh.geometry.attributes.position.array; arr.fill(0); let k = 0; const toCam = V1, side = V2, dir = V3;
  const quad = (a, b, w) => { dir.subVectors(b, a); toCam.subVectors(cam, a); side.crossVectors(dir, toCam).normalize().multiplyScalar(w);
    const v = [a.x - side.x, a.y - side.y, a.z - side.z, a.x + side.x, a.y + side.y, a.z + side.z, b.x + side.x, b.y + side.y, b.z + side.z, a.x - side.x, a.y - side.y, a.z - side.z, b.x + side.x, b.y + side.y, b.z + side.z, b.x - side.x, b.y - side.y, b.z - side.z];
    if (k + 18 <= arr.length) { arr.set(v, k); k += 18; } };
  for (let i = 0; i < segs; i++) quad(pts[i], pts[i + 1], 3.5);
  let b0 = pts[ri(4, 10)].clone(); for (let i = 0; i < 8; i++) { const b1 = b0.clone().add(new THREE.Vector3(rr(-60, 60), -rr(50, 110), rr(-60, 60))); quad(b0, b1, 2); b0 = b1; }
  WD.boltMesh.geometry.attributes.position.needsUpdate = true; WD.boltMesh.geometry.computeBoundingSphere();
  WD.boltT = .35; WD.flash = 1; if (WORLD) WORLD.lightning = G.t;
  WD.thunder.push({ t: G.t + Math.hypot(x - cam.x, z - cam.z) / 340, dist: Math.hypot(x - cam.x, z - cam.z) });
}
function wdWeatherStep(dt, cam) {
  if (WD.part) { WD.part.material.uniforms.uCam.value.copy(cam); }
  if (WD.bolt && !WD.menu) { WD.nextBolt = (WD.nextBolt ?? 4) - dt; if (WD.nextBolt <= 0) { WD.nextBolt = rr(3, 10); wdStrike(cam); } }
  if (WD.boltMesh && WD.boltMesh.visible !== (WD.boltT > 0)) WD.boltMesh.visible = WD.boltT > 0;
  if (WD.boltT > 0) { WD.boltT -= dt; WD.boltMesh.material.opacity = R() < .3 ? .25 : 1; }
  WD.flash = Math.max(0, (WD.flash || 0) - dt * 3.5); const fl = WD.flash > 0 ? WD.flash * (R() < .25 ? .3 : 1) : 0;
  WD.SU.uFlash.value = fl * .8; G.hemi.intensity = WD.hemiBase + fl * 2.2;
  for (let i = WD.thunder.length - 1; i >= 0; i--) if (G.t >= WD.thunder[i].t) { if (typeof SFX === 'function') SFX('thunder', { dist: WD.thunder[i].dist }); WD.thunder.splice(i, 1); }
  // in-cloud fog
  const f = G.scene.fog, b = WD.fogBase; if (f && b) { const k = WD.inCloud || 0; f.far = lp(b.f, 260, k); f.near = lp(b.n, 5, k); f.color.copy(b.c).lerp(WD.U.uCl.value, k * .8); WD.U.uFogF.value = f.far; WD.U.uFogN.value = f.near; WD.U.uFogC.value.copy(f.color); WD.SU.uIn.value = k * .92; WD.SU.uInC.value.copy(f.color); }
}
let WD_WV = null;
// a small wind gust vector (m/s) for turbulence and camera shake; shared vector, copy it if you keep it
function windAt(p) {
  if (!WD_WV) WD_WV = new THREE.Vector3(); if (!WD) return WD_WV.set(0, 0, 0);
  const t = G.t, w = WD.wind || 0, g = Math.sin(t * .7 + p.x * .002) * .6 + Math.sin(t * 1.9 + p.z * .003) * .3 + Math.sin(t * 4.3 + (p.x + p.z) * .01) * .15;
  return WD_WV.set(WD.wdx * w * (.7 + .5 * g), w * .22 * Math.sin(t * 2.3 + p.x * .004 + p.z * .002), WD.wdz * w * (.7 + .5 * g));
}
function weatherShake() {
  if (!WD) return 0; const t = G.t;
  return cl((WD.shakeK || 0) * (.65 + .35 * Math.sin(t * 1.7) * Math.sin(t * .63)) + (WD.flash || 0) * .25 + (WD.inCloud || 0) * .18, 0, 1);
}

/* ---------- the scenery kit: shared instanced primitives (bottom-origin unit shapes) ----------
   box/cyl/cone/sph: weathered plain surfaces; win: old masonry walls with sash windows (blackout at night, a few lit);
   roof: a gable prism (ridge along local z) with tile courses; rock: rubble, chunks and ice floes. */
const WD_KITS = ['box', 'win', 'roof', 'cyl', 'cone', 'sph', 'rock'];
const WD_KSHADOW = { box: 1, win: 1, roof: 1 };
let WD_KG = null;
function wdKitGeo() {
  if (WD_KG) return WD_KG;
  const rock = new THREE.IcosahedronGeometry(1, 0); { const p = rock.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const k = .8 + .4 * Math.abs(Math.sin(p[i] * 7.1 + p[i + 1] * 3.3 + p[i + 2] * 5.7)); p[i] *= k; p[i + 1] *= k * .8; p[i + 2] *= k; } rock.computeVertexNormals(); }
  const roof = new THREE.BufferGeometry(), A = [-.5, 0, -.5], B = [.5, 0, -.5], C = [.5, 0, .5], D = [-.5, 0, .5], E = [0, 1, -.5], F = [0, 1, .5];
  roof.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...D, ...F, ...A, ...F, ...E, ...B, ...E, ...F, ...B, ...F, ...C, ...A, ...E, ...B, ...D, ...C, ...F], 3)); roof.computeVertexNormals();
  WD_KG = { box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1).translate(0, .5, 0), sph: new THREE.SphereGeometry(1, 14, 9),
    cone: new THREE.CylinderGeometry(0, 1, 1, 12, 1).translate(0, .5, 0), rock, roof };
  WD_KG.win = WD_KG.box; return WD_KG;
}
/* world position for instanced or plain meshes, for the weathering noise */
const WD_WP_V = `
#ifdef USE_INSTANCING
vWPk = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
vWPk = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif`;
const WD_WEATHER = `{ float wq = wdN(vWPk.xz * .13 + vWPk.y * .21) * .55 + wdN(vWPk.xy * .7 + vWPk.z * .53) * .45; diffuseColor.rgb *= .8 + .3 * wq; }`;
const WD_WIN_V = `
#include <common>
varying vec3 vWL; varying vec3 vWNo; varying float vWS; varying vec3 vWPk;`;
const WD_WIN_F = `
#include <common>
uniform float uNight; varying vec3 vWL; varying vec3 vWNo; varying float vWS; varying vec3 vWPk;` + WD_GLN;
const WD_WIN_C = `
#include <emissivemap_fragment>
{ float wall = step(abs(vWNo.y), .5); float u = abs(vWNo.x) > .5 ? vWL.z : vWL.x;
  vec2 g = vec2(u / 3.1, (vWL.y - .6) / 3.3); vec2 cell = floor(g), f = fract(g);
  vec2 fw = fwidth(g); float aa = clamp(1.6 - max(fw.x, fw.y) * 2.4, 0., 1.);
  float win = wall * step(2.6, vWL.y) * mix(.3, step(.31, f.x) * step(f.x, .69) * step(.3, f.y) * step(f.y, .8), aa);
  float sill = wall * step(2.6, vWL.y) * step(.27, f.x) * step(f.x, .73) * step(.24, f.y) * step(f.y, .3) * aa;
  float h = fract(sin(dot(cell + vWS * 97.3, vec2(12.9898, 78.233))) * 43758.5453);
  float br = wall * aa * step(.88, fract(vWL.y * 4.)) * .07;
  ${WD_WEATHER}
  diffuseColor.rgb *= 1. - br - (1. - smoothstep(0., 2.5, vWL.y)) * .18 * wall;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.25 + .05, sill);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.025, .03, .035) + diffuseColor.rgb * .08, win * .9);
  roughnessFactor = mix(roughnessFactor, .25, win); metalnessFactor = mix(metalnessFactor, .3, win);
  totalEmissiveRadiance += win * step(.9, h) * mix(.4, 1., aa) * uNight * vec3(1., .66, .32) * (.5 + .8 * fract(h * 7.31)); }`;
function wdKitMats() {
  const U = WD.U, wv = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vWPk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WD_WP_V);
  const wf = (s, extra) => s.replace('#include <common>', '#include <common>\nvarying vec3 vWPk;' + WD_GLN).replace('#include <color_fragment>', '#include <color_fragment>\n' + WD_WEATHER + (extra || ''));
  const std = wdOwn(new THREE.MeshStandardMaterial({ roughness: .85, metalness: .06 }));
  std.onBeforeCompile = s => { s.vertexShader = wv(s.vertexShader); s.fragmentShader = wf(s.fragmentShader); };
  const win = wdOwn(new THREE.MeshStandardMaterial({ roughness: .9, metalness: .02 })); win.extensions = { derivatives: true };
  win.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', WD_WIN_V).replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vWL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vWS = fract(instanceMatrix[3].x * .0131 + instanceMatrix[3].z * .0173);
#else
vWL = position; vWS = 0.;
#endif
vWNo = normal;` + WD_WP_V);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', WD_WIN_F).replace('#include <emissivemap_fragment>', WD_WIN_C);
  };
  /* roof tiles: courses down the slope, a darker ridge line, per-instance moss/soot variation */
  const roof = wdOwn(new THREE.MeshStandardMaterial({ roughness: .8, metalness: .02 })); roof.extensions = { derivatives: true };
  roof.onBeforeCompile = s => {
    s.vertexShader = wv(s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRL;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vRL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
#else
vRL = position;
#endif`));
    s.fragmentShader = wf(s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRL;'), `
{ float c = fract(vRL.y * 2.6); float fw = fwidth(vRL.y * 2.6); float aa = clamp(1. - fw * 2., 0., 1.);
  diffuseColor.rgb *= 1. - smoothstep(.75, .95, c) * .22 * aa; diffuseColor.rgb *= .92 + .16 * wdN(vec2(vWPk.x + vWPk.z, vWPk.y) * 1.7); }`);
  };
  const rock = wdOwn(new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, flatShading: true }));
  return { box: std, cyl: std, sph: std, cone: std, win, roof, rock };
}
// add one instance; col is a hex string or a linear Color; d (optional) is the destructible it belongs to
function wdKit(k, m, col, d) {
  const c = typeof col === 'string' ? wdC(col) : col, a = WD.kit[k]; a.push({ m, c }); const i = a.length - 1;
  if (d) d.parts.push({ k, i, m0: m.clone(), c: c.clone() });
  return i;
}
const WD_CHUNKS = 72;
function wdKitFinal() {
  const geo = wdKitGeo(), mats = wdKitMats();
  WD.chunk0 = WD.kit.rock.length; for (let i = 0; i < WD_CHUNKS; i++) WD.kit.rock.push({ m: new THREE.Matrix4().makeScale(0, 0, 0), c: new THREE.Color(1, 1, 1) });
  for (const k of WD_KITS) {
    const a = WD.kit[k]; if (!a.length) continue;
    const im = new THREE.InstancedMesh(geo[k], mats[k], a.length); im.frustumCulled = false;
    a.forEach((e, i) => { im.setMatrixAt(i, e.m); im.setColorAt(i, e.c); });
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.castShadow = !!WD_KSHADOW[k]; im.receiveShadow = true;
    WD.root.add(im); WD.km[k] = im;
  }
  WD.ch = [];
  for (let i = 0; i < WD_CHUNKS; i++) WD.ch.push({ i: WD.chunk0 + i, p: new THREE.Vector3(), v: new THREE.Vector3(), ax: new THREE.Vector3(1, 0, 0), w: 0, ang: 0, s: 0, live: false });
  WD.chN = 0;
}
// merged static scenery (piers, hulls, rails, walls, sandbags...): one weathered vertex-coloured material per world
function wdStaticMat() {
  if (WD.stMat) return WD.stMat;
  const m = wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .08 }));
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPk;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + WD_WP_V);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPk;' + WD_GLN).replace('#include <color_fragment>', '#include <color_fragment>\n' + WD_WEATHER); };
  return (WD.stMat = m);
}
// rotating parts (windmill sails, radar arrays): m = base * rot(axis, t*w) * local
function wdSpin(k, i, base, local, ax, w, d) { WD.spin.push({ k, i, base, local, ax: ax.clone().normalize(), w, d }); }

/* ---------- glowing point lights (night windows, lamps, aviation lights, lava glow): one Points draw ---------- */
function wdLight(x, y, z, col, s, blink, d) { WD.lp.push({ x, y, z, c: wdCD(col), s, b: blink || 0 }); if (d) (d.lights || (d.lights = [])).push(WD.lp.length - 1); return WD.lp.length - 1; }
const WD_LP_V = `attribute vec3 color; attribute vec2 sb; uniform float uPx, uNight, uT, uFogN, uFogF; varying vec3 vC; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
  float bl = sb.y > 0. ? step(.55, fract(uT * .8 + sb.y)) : 1.;
  vA = bl * (sb.y > 0. ? max(uNight, .45) : sb.y < 0. ? max(uNight, .6) : uNight) * (1. - smoothstep(uFogN, uFogF, -mv.z));
  gl_PointSize = clamp(sb.x * uPx / -mv.z, 0., 120.); vC = color; }`;
const WD_LP_F = `uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ float a = texture2D(map, gl_PointCoord).a * vA; if (a < .01) discard; gl_FragColor = vec4(vC, a); }`;
function wdLightsFinal() {
  const n = WD.lp.length; if (!n) return;
  const P = new Float32Array(n * 3), C = new Float32Array(n * 3), SB = new Float32Array(n * 2);
  WD.lp.forEach((l, i) => { P.set([l.x, l.y, l.z], i * 3); C.set([l.c.r, l.c.g, l.c.b], i * 3); SB[i * 2] = l.s; SB[i * 2 + 1] = l.b; });
  const g = wdOwn(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('sb', new THREE.BufferAttribute(SB, 2));
  const U = WD.U, m = wdOwn(new THREE.ShaderMaterial({ uniforms: { map: { value: glowTex() }, uPx: U.uPx, uNight: U.uNight, uT: U.uT, uFogN: U.uFogN, uFogF: U.uFogF }, vertexShader: WD_LP_V, fragmentShader: WD_LP_F,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; WD.root.add(o); WD.lpMesh = o;
}

/* ---------- destructibles ---------- */
const WD_ANIM = { bld: [3.4, .88, .3], prop: [1.1, .95, .5], tank: [.7, .6, .3], dome: [1.6, .5, .6], topple: [2.4, .08, 1.42], fall: [2.2, 0, .35], ship: [3, .9, .25] };
function wdDest(kind, x, y, z, h, r, hp, o) {
  const a = R() * TAU, d = Object.assign({ i: WD.dest.length, kind, p: new THREE.Vector3(x, y, z), h, r, hp, max: hp, parts: [], cols: [], st: 0, t: 0, col: 0x8a8580, anim: 'bld', ax: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)) }, o || {});
  WD.dest.push(d); return d;
}
function wdDamage(d, dmg, from, p) {
  if (d.st) return; d.hp -= dmg;
  if (d.kind === 'ice') { d.u.uCrack.value = cl(1 - d.hp / d.max, 0, 1) * .9 + .05; }
  if (d.hp <= 0) wdBreak(d, from);
  else if (!d.smoke && d.hp < d.max * .5 && d.kind !== 'ice') { d.smoke = 1; WD.smoking.push(d); }
}
function wdHide(d) { if (d.lights && WD.lpMesh) { const a = WD.lpMesh.geometry.attributes.sb; for (const i of d.lights) a.array[i * 2] = 0; a.needsUpdate = true; } }
function wdBreak(d, from) {
  if (d.st) return; d.st = 1; d.t = 0; d.hp = 0; d.fxT = 0;
  const top = new THREE.Vector3(d.p.x, d.p.y + d.h * .65, d.p.z), base = d.p.clone();
  for (const c of d.cols) c.on = false;
  wdHide(d);
  const hasFx = typeof fxDust === 'function';
  if (d.kind === 'ice') { wdIceBreak(d); }
  else {
    if (d.rub !== false && d.h > 12 && d.kind !== 'arch') wdBox(d.p.x, d.p.y + d.h * .08, d.p.z, d.r * .8, d.h * .08 + 2, d.r * .8, 0);
    const nc = d.mesh ? 0 : cl(Math.round(d.h / 10), 2, 16);
    for (let i = 0; i < nc; i++) wdChunk(V1.set(d.p.x + rr(-d.r, d.r) * .6, d.p.y + d.h * rr(.4, .95), d.p.z + rr(-d.r, d.r) * .6), V2.set(rr(-1, 1) * (10 + d.r * .5), rr(0, 18), rr(-1, 1) * (10 + d.r * .5)), cl(d.r * rr(.2, .45), 2, 30), d.parts[0] ? d.parts[0].c : wdC('#777'));
    if (d.mesh) { d.mesh.visible = false; for (const p of d.pts) { wdChunk(p, V2.set(rr(-6, 6), rr(-2, 6), rr(-6, 6)), d.cr * rr(.7, 1.3), d.mcol); if (hasFx && R() < .5) fxDust(p, d.cr * 3); } }
    if (hasFx) { fxDust(base, d.r * 1.8 + 10); if (typeof fxDebris === 'function') fxDebris(top, cl(Math.round(d.h / 6), 6, 24), d.col); if (typeof fxSmoke === 'function') fxSmoke(top, d.r + 10, true); }
    if (d.boom && typeof fxExplosion === 'function') { fxExplosion(top, Math.max(18, d.r * 2.5), 0xff8a3a); if (typeof fxShockRing === 'function') fxShockRing(top, d.r * 4, 0xffb060); }
    if (d.boom) for (const p of d.parts) { const im = WD.km[p.k]; im.setColorAt(p.i, V3.set(p.c.r * .25, p.c.g * .22, p.c.b * .2)); im.instanceColor.needsUpdate = true; }
  }
  if (typeof SFX === 'function') SFX(d.boom ? 'bigExplode' : 'crumble', { pos: top });
  const me = typeof PLAY !== 'undefined' && PLAY && PLAY.me ? PLAY.me.id : null;
  if (from != null && from === me && typeof stat === 'function') stat('destroyed', 1);
  WD.breaking.push(d); WD.smoking.push(d); d.smokeUntil = G.t + 25;
  if (WORLD && typeof WORLD.onDestroy === 'function') WORLD.onDestroy(d.i, from);
}
// destroy by index (for online sync): worldBreak(i, fromId)
function worldBreak(i, from) { const d = WD && WD.dest[i]; if (d && !d.st) wdBreak(d, from); }
function wdDestStep(dt, cam) {
  const mA = WD.mA || (WD.mA = new THREE.Matrix4()), mB = WD.mB || (WD.mB = new THREE.Matrix4()), dirty = WD.dirty;
  for (let n = WD.breaking.length - 1; n >= 0; n--) {
    const d = WD.breaking[n]; d.t += dt;
    if (d.kind === 'ice') { wdIceStep(d, dt); if (d.t > 6) WD.breaking.splice(n, 1); continue; }
    if (d.mesh) { WD.breaking.splice(n, 1); continue; }
    const A = WD_ANIM[d.anim] || WD_ANIM.bld, k = Math.min(1, d.t / A[0]), e = k * k;
    const sink = d.h * A[1] * e + (d.anim === 'fall' ? d.fall * Math.min(1, e * 1.4) : 0), ang = A[2] * (d.anim === 'topple' ? e * e : e);
    mA.makeTranslation(-d.p.x, -d.p.y - sink, -d.p.z); mB.makeRotationAxis(d.ax, ang); mA.premultiply(mB); mB.makeTranslation(d.p.x, d.p.y, d.p.z); mA.premultiply(mB);
    for (const p of d.parts) { mB.multiplyMatrices(mA, p.m0); WD.km[p.k].setMatrixAt(p.i, mB); dirty.add(p.k); }
    d.fxT -= dt; if (d.fxT <= 0 && k < 1) { d.fxT = .35; if (typeof fxDust === 'function' && cam.distanceToSquared(d.p) < 9e6) fxDust(V1.set(d.p.x + rr(-d.r, d.r), d.p.y + 2, d.p.z + rr(-d.r, d.r)), d.r + 8); }
    if (k >= 1) { d.st = 2; WD.breaking.splice(n, 1); for (const p of d.parts) { if (d.boom) continue; const im = WD.km[p.k]; im.setColorAt(p.i, V3.copy(p.c).multiplyScalar(.5)); im.instanceColor.needsUpdate = true; } }
  }
  // chunks
  for (const c of WD.ch) {
    if (!c.live) continue;
    c.v.y -= 28 * dt; c.p.addScaledVector(c.v, dt); c.ang += c.w * dt;
    const g = groundY(c.p.x, c.p.z);
    if (WD.sea !== null && c.p.y < WD.sea + 5) { c.live = false; mA.makeScale(0, 0, 0); WD.km.rock.setMatrixAt(c.i, mA); dirty.add('rock'); continue; }
    if (c.p.y - c.s * .4 < g) { c.p.y = g + c.s * .3; if (WD.water !== null && g <= WD.water + 1) c.p.y = g - c.s * .5; c.live = false; }
    QQ.setFromAxisAngle(c.ax, c.ang); mA.compose(c.p, QQ, V1.set(c.s, c.s * .8, c.s)); WD.km.rock.setMatrixAt(c.i, mA); dirty.add('rock');
  }
  // spinners
  const t = G.t;
  for (const s of WD.spin) { if (s.d && s.d.st) continue; mA.makeRotationAxis(s.ax, t * s.w); mB.multiplyMatrices(s.base, mA).multiply(s.local); WD.km[s.k].setMatrixAt(s.i, mB); dirty.add(s.k); }
  for (const k of dirty) WD.km[k].instanceMatrix.needsUpdate = true; dirty.clear();
  // smoke from damaged and fallen things near the camera
  WD.smokeT -= dt;
  if (WD.smokeT <= 0 && WD.smoking.length && typeof fxSmoke === 'function') {
    WD.smokeT = .3; WD.smokeI = (WD.smokeI + 1) % WD.smoking.length; const d = WD.smoking[WD.smokeI];
    if (d.st && G.t > d.smokeUntil) WD.smoking.splice(WD.smokeI, 1);
    else if (cam.distanceToSquared(d.p) < 1.2e7) fxSmoke(V1.set(d.p.x, d.p.y + (d.st ? d.h * .2 : d.h * .9), d.p.z), d.r * .6 + 8, true);
  }
}
function wdChunk(p, v, s, col) {
  const c = WD.ch[WD.chN++ % WD.ch.length]; c.p.copy(p); c.v.copy(v); c.s = s; c.live = true; c.ang = R() * 6; c.w = rr(-3, 3); c.ax.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).normalize();
  WD.km.rock.setColorAt(c.i, col); WD.km.rock.instanceColor.needsUpdate = true;
}

/* ---------- custom destructible meshes: arches (tube along a curve) ---------- */
function wdArchGeo(p0, p1, rise, tube) {
  const mid = p0.clone().lerp(p1, .5); mid.y = Math.max(p0.y, p1.y) + rise;
  const q0 = p0.clone().lerp(mid, .5), q1 = p1.clone().lerp(mid, .5); q0.y = mid.y - rise * .12; q1.y = mid.y - rise * .12;
  const curve = new THREE.CatmullRomCurve3([p0, q0, mid, q1, p1]);
  const g = new THREE.TubeGeometry(curve, 24, tube, 8, false);
  const pos = g.attributes.position.array; for (let i = 0; i < pos.length; i += 3) { const k = Math.sin(pos[i] * .21 + pos[i + 2] * .17) * Math.sin(pos[i + 1] * .3) * tube * .18; pos[i] += k; pos[i + 1] += k * .5; pos[i + 2] -= k; }
  g.computeVertexNormals(); return { g, curve };
}
// a rock arch (or natural bridge) from p0 to p1; destructible unless o.solid
function wdArch(p0, p1, rise, tube, col, o = {}) {
  const { g, curve } = wdArchGeo(p0, p1, rise, tube), c = wdC(col);
  const m = new THREE.Mesh(wdOwn(g), WD.archMat || (WD.archMat = wdOwn(new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0, flatShading: true }))));
  const cg = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < cg.length; i += 3) { const v = .85 + .25 * Math.sin(g.attributes.position.array[i + 1] * .35); cg[i] = c.r * v; cg[i + 1] = c.g * v; cg[i + 2] = c.b * v; }
  g.setAttribute('color', new THREE.BufferAttribute(cg, 3)); m.material.vertexColors = true;
  m.castShadow = m.receiveShadow = true; WD.root.add(m);
  const len = curve.getLength(), n = Math.max(4, Math.ceil(len / (tube * 1.4))), pts = curve.getSpacedPoints(n);
  const d = o.solid ? null : wdDest('arch', (p0.x + p1.x) / 2, Math.min(p0.y, p1.y), (p0.z + p1.z) / 2, rise, len / 2, o.hp || 900, { mesh: m, pts, cr: tube * .8, mcol: c, col: new THREE.Color(col).getHex() });
  for (const p of pts) wdSph(p.x, p.y, p.z, tube * 1.05, d);
  return { mesh: m, curve, pts, top: pts[Math.floor(pts.length / 2)], d };
}

/* ---------- frozen lakes: ice sheets that crack and break into floes ---------- */
let WD_CRACK = null;
function wdCrackTex() {
  if (WD_CRACK) return WD_CRACK;
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rng(31); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const v = Math.round(lp(20, 250, i / 70)); x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = r.r(1, 2.5); let px = r.r(20, 236), py = r.r(20, 236), a = r() * TAU; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 8; s++) { a += r.r(-.8, .8); px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); } x.stroke(); }
  WD_CRACK = new THREE.CanvasTexture(c); WD_CRACK.wrapS = WD_CRACK.wrapT = THREE.RepeatWrapping; return WD_CRACK;
}
function wdIce(x, y, z, rad) {
  const u = { uCrack: { value: .02 }, uCrk: { value: wdCrackTex() }, uC: { value: new THREE.Vector3(x, z, rad) } };
  const m = wdOwn(new THREE.MeshStandardMaterial({ color: wdC('#9fcbe4'), roughness: .22, metalness: .05, envMapIntensity: 1.1 }));
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCrack; uniform sampler2D uCrk; uniform vec3 uC; varying vec3 vWP;' + WD_GLN)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 uv = (vWP.xz - uC.xy) / (uC.z * 2.) + .5; float cr = texture2D(uCrk, uv * 1.7).r; float n = wdN(vWP.xz * .03) * .6 + wdN(vWP.xz * .15) * .4;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .95, 1.), smoothstep(.6, .85, n) * .55) * (.85 + .2 * n);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .08, .12), step(.03, cr) * step(cr, uCrack)); }`); };
  const g = wdOwn(new THREE.CircleGeometry(rad, 48).rotateX(-PI / 2)), mesh = new THREE.Mesh(g, m); mesh.position.set(x, y + .4, z); mesh.receiveShadow = true; WD.root.add(mesh);
  const wm = new THREE.Mesh(g, WD.lakeWater || (WD.lakeWater = wdOwn(new THREE.MeshStandardMaterial({ color: wdC('#0d2733'), roughness: .05, metalness: .1 })))); wm.position.set(x, y + .1, z); wm.visible = false; WD.root.add(wm);
  const d = wdDest('ice', x, y, z, 2, rad, 260 + rad * .6, { mesh, water: wm, u, col: 0xdfefff, rub: false });
  (WD.ices || (WD.ices = [])).push(d); return d;
}
function wdIceBreak(d) {
  d.mesh.visible = false; d.water.visible = true; const c = wdC('#e8f4fb'); d.floes = [];
  for (let i = 0; i < 16; i++) { const a = R() * TAU, rad = Math.sqrt(R()) * d.r * .85; const ch = WD.ch[WD.chN++ % WD.ch.length]; ch.live = false; ch.p.set(d.p.x + Math.cos(a) * rad, d.p.y, d.p.z + Math.sin(a) * rad); ch.s = rr(10, 26) * Math.min(1, d.r / 200);
    ch.ax.set(rr(-1, 1), 0, rr(-1, 1)).normalize(); ch.ang = 0; ch.w = rr(.05, .25); WD.km.rock.setColorAt(ch.i, c); d.floes.push(ch); }
  WD.km.rock.instanceColor.needsUpdate = true;
  if (typeof fxDust === 'function') { for (let i = 0; i < 4; i++) fxDust(V1.set(d.p.x + rr(-d.r, d.r) * .5, d.p.y + 2, d.p.z + rr(-d.r, d.r) * .5), 40); }
}
function wdIceStep(d, dt) {
  const m = WD.mA;
  for (const ch of d.floes) { const k = Math.min(1, d.t / 3); QQ.setFromAxisAngle(ch.ax, ch.w * k * 1.2); m.compose(V1.set(ch.p.x, ch.p.y - k * ch.s * .1, ch.p.z), QQ, V2.set(ch.s, ch.s * .12, ch.s * .8)); WD.km.rock.setMatrixAt(ch.i, m); }
  WD.km.rock.instanceMatrix.needsUpdate = true;
}

/* ---------- the maps ---------- */
const WD_MAPS = {};
// deck markings for the carriers
function wdDeckTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#3b4046'; x.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .08})`; x.fillRect(Math.random() * 128, Math.random() * 512, 6, 2); }
  x.strokeStyle = '#e8e8e0'; x.lineWidth = 2; x.setLineDash([10, 8]); x.strokeRect(6, 6, 116, 500);
  x.strokeStyle = '#f2c230'; x.lineWidth = 2.5; x.setLineDash([16, 10]); x.beginPath(); x.moveTo(30, 500); x.lineTo(70, 120); x.stroke();
  x.setLineDash([]); x.strokeStyle = '#e8e8e0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(14, 500); x.lineTo(52, 130); x.moveTo(48, 500); x.lineTo(90, 130); x.stroke();
  x.strokeStyle = '#f2c230'; x.beginPath(); x.moveTo(60, 20); x.lineTo(56, 150); x.moveTo(85, 20); x.lineTo(92, 150); x.stroke();
  x.fillStyle = '#e8e8e0'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.save(); x.translate(64, 470); x.fillText('07', 0, 0); x.restore();
  x.strokeStyle = 'rgba(255,255,255,.5)'; x.strokeRect(84, 300, 30, 40); x.strokeRect(84, 360, 30, 40);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return wdOwn(t);
}
// a ship: hull extruded from a deck outline (bow toward local -z), deck, superstructure and props from the kit
function wdShip(hb, db, x, z, yaw, kind, r) {
  const big = kind === 'carrier';
  const outline = big ? [[-30, -160], [34, -160], [38, -40], [36, 60], [26, 130], [10, 165], [-10, 165], [-24, 120], [-44, 40], [-46, -20], [-34, -120]]
    : [[-9, -75], [9, -75], [10, 20], [6, 55], [0, 80], [-6, 55], [-10, 20]];
  const sh = new THREE.Shape(outline.map(p => new THREE.Vector2(p[0], p[1]))), depth = big ? 30 : 17, top = big ? 22 : 9;
  const hull = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }).rotateX(-PI / 2).translate(0, top - depth, 0);
  const base = wdM(x, 0, z, 1, 1, 1, yaw), hc = wdC(big ? '#5a636c' : '#69737c'), wl = wdC('#7a2a24');
  hb.add(hull, base, hc, (wx, wy) => wy < 1.5 ? [wl.r, wl.g, wl.b] : [hc.r, hc.g, hc.b]);
  if (big) {
    const dg = new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, top + .15, 0), uv = dg.attributes.uv.array;
    for (let i = 0; i < uv.length; i += 2) { uv[i] = (uv[i] + 46) / 84; uv[i + 1] = (uv[i + 1] + 160) / 325; }
    db.add(dg, base, new THREE.Color(1, 1, 1));
  }
  const L = (lx, ly, lz, sx, sy, sz, ry) => wdLoc(x, 0, z, yaw, lx, ly, lz, sx, sy, sz, ry);
  const P = (lx, lz) => wdLocP(x, z, yaw, lx, lz);
  wdBox(x, top / 2 - 4, z, big ? 40 : 10, top / 2 + 4, big ? 162 : 78, yaw);
  if (big) {
    const [ix, iz] = P(28, -20), d = wdDest('bld', ix, top, iz, 46, 22, 520, { col: 0x7a838c });
    wdKit('win', L(28, top, -20, 13, 18, 40), '#7c858e', d); wdKit('win', L(28, top + 18, -26, 10, 10, 24), '#858e97', d);
    wdKit('cyl', L(28, top + 28, -26, 1.2, 16, 1.2), '#6d757d', d); wdKit('box', L(28, top + 28, -12, 6, 2, 6), '#4b5056', d);
    wdBox(ix, top + 14, iz, 7, 14, 21, yaw, d);
    const ri = wdKit('box', L(28, top + 44, -26, 1, 1, 1), '#c8ccd0', d); wdSpin('box', ri, L(28, top + 44, -26, 1, 1, 1), wdM(0, 0, 0, 12, 1.6, 2.2), V1.set(0, 1, 0), 1.6, d);
    { const q = P(28, -26); wdLight(q[0], top + 47, q[1], '#ff3030', 9, .3, d); }
    for (let i = 0; i < 7; i++) {
      const lx = r.r(-28, 22), lz = r.r(-140, 120); if (lx > 14 && lz > -50 && lz < 20) continue;
      const [px, pz] = P(lx, lz), tank = i % 3 === 0, dd = wdDest(tank ? 'tank' : 'prop', px, top, pz, 4, 4, tank ? 50 : 35, { anim: tank ? 'tank' : 'prop', boom: tank, col: 0x9a8a60 });
      if (tank) { wdKit('box', L(lx, top, lz, 4, 1.5, 7), '#d8c040', dd); wdKit('cyl', L(lx, top + 1.5, lz, 1.6, 4.5, 1.6, 0), '#c8c8c8', dd); }
      else { wdKit('box', L(lx, top, lz, r.r(3, 6), r.r(2, 4), r.r(4, 8), r() * 3), i % 2 ? '#6f7a52' : '#8a6a40', dd); }
      wdBox(px, top + 2.5, pz, 4, 2.5, 5, yaw, dd);
    }
    for (let i = 0; i < 8; i++) { const [lx, lz] = [i % 2 ? 36 : -44, -130 + i * 34]; const p = P(lx, lz); wdLight(p[0], top + 1, p[1], i % 2 ? '#40ff70' : '#ff4040', 5, 0); }
  } else {
    const [sx, sz] = P(0, 5), d = wdDest('bld', sx, top, sz, 26, 10, 260, { col: 0x78828c });
    wdKit('win', L(0, top, 5, 12, 9, 26), '#8a939c', d); wdKit('win', L(0, top + 9, 0, 8, 7, 14), '#949ca4', d); wdKit('cyl', L(0, top + 16, 0, .9, 14, .9), '#6d757d', d);
    const ri = wdKit('box', L(0, top + 29, 0, 1, 1, 1), '#c8ccd0', d); wdSpin('box', ri, L(0, top + 29, 0, 1, 1, 1), wdM(0, 0, 0, 7, 1, 1.4), V1.set(0, 1, 0), 2.2, d);
    wdBox(sx, top + 8, sz, 6, 8, 13, yaw, d);
    for (const lz of [-45, 45]) { const [tx, tz] = P(0, lz), t = wdDest('prop', tx, top, tz, 6, 5, 70, { anim: 'prop' }); wdKit('cyl', L(0, top, lz, 3.4, 3, 3.4), '#7d868f', t); wdKit('box', L(0, top + 1.8, lz - (lz < 0 ? 6 : -6), .6, .6, 9), '#555b61', t); wdBox(tx, top + 2, tz, 4, 2.5, 4, yaw, t); }
    const p = P(0, 0); wdLight(p[0], top + 31, p[1], '#ffffff', 6, .7);
  }
}
// rock pillar (static) into a builder, with a collider
function wdStack(b, x, z, rad, h, y0, col, seed) {
  const g = wdRough(new THREE.CylinderGeometry(rad * .7, rad, h, 9, 5).translate(0, h / 2, 0), .28, seed);
  const c = wdC(col), top = wdC('#4f7a3a'); b.add(g, wdM(x, y0, z, 1, 1, 1, seed), c, (wx, wy, wz, ny) => ny > .7 && wy > y0 + h * .9 ? [top.r, top.g, top.b] : [c.r * (.8 + .2 * Math.sin(wy * .4)), c.g * (.8 + .2 * Math.sin(wy * .4)), c.b]);
  wdCyl(x, z, y0, y0 + h, rad, rad * .75);
}

/* Pacific Storm: ocean, island chains, a carrier group, sea stacks and arches, a lighthouse */
WD_MAPS.pacific = {
  async build(r, n, prog) {
    const S = WD.S, isl = [];
    const add = (x, z, rad, h, cliff) => isl.push({ x, z, r: rad, h, cliff: !!cliff, k: isl.length * 3.7 });
    add(-950, 750, 720, 430); add(1300, -1150, 320, 115, 1);
    for (let i = 0; i < 5; i++) { const t = i / 4; add(lp(-2250, -450, t) + r.r(-120, 120), lp(-1450, -2250, t) + r.r(-120, 120), r.r(170, 330), r.r(60, 260), i === 2); }
    for (let i = 0; i < 5; i++) { const t = i / 4; add(lp(1750, 2250, t) + r.r(-100, 100), lp(250, 2050, t) + r.r(-100, 100), r.r(160, 320), r.r(50, 230), i === 3); }
    for (let i = 0; i < 4; i++) add(300 + r.r(-300, 300), 1850 + r.r(-200, 200), r.r(80, 150), r.r(12, 35));
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r.r(-.2, .2), d = r.r(3500, 6200); add(Math.cos(a) * d, Math.sin(a) * d, r.r(500, 1300), r.r(250, 800)); }
    WD.isl = isl;
    const hf = (x, z) => {
      let h = -46 + 16 * n.fbm(x / 1500, z / 1500, 3);
      for (const I of isl) {
        const dx = x - I.x, dz = z - I.z; if (Math.abs(dx) > I.r * 1.75 || Math.abs(dz) > I.r * 1.75) continue;
        const d = Math.sqrt(dx * dx + dz * dz) / (I.r * (1 + .22 * n(x / 380 + I.k, z / 380))); if (d > 1.45) continue;
        const base = lp(-30, 2.2, wdS(1.42, 1, d));
        let v;
        if (I.cliff) v = d < 1.02 ? Math.max(base, lp(base, I.h * (.82 + .3 * n.ridge(x / 500 + I.k, z / 500, 3)), wdS(1.02, .9, d))) : base;
        else v = base + I.h * Math.pow(wdS(.96, .12, d), 1.3) * (.6 + .6 * n.ridge(x / 700 + I.k, z / 700, 4));
        if (v > h) h = v;
      }
      return h;
    };
    const P = wdPal({ deep: '#1d4656', sh: '#3d8a8c', wet: '#b9a57c', sand: '#e4d2a0', grass: '#4f8d2c', jung: '#245a1f', hi: '#4a5a3a', rock: '#5d5246' }), t = [0, 0, 0];
    const cf = (x, z, h, sl, o) => {
      if (h < -3) wdLerp(o, P.deep, P.sh, wdS(-38, -3, h));
      else if (h < 4.5) wdLerp(o, P.wet, P.sand, wdS(-1, 2.5, h));
      else { wdLerp(o, P.grass, P.jung, cl(.5 + n(x / 260, z / 260) * 1.2, 0, 1)); wdLerpO(o, P.sand, 1 - wdS(4.5, 12, h)); wdLerpO(o, P.hi, wdS(220, 420, h)); }
      wdLerpO(o, P.rock, wdS(.28, .5, sl));
    };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#5d5246', ra: .4, rb: .62, strata: .5 });
    prog(.3); await wdYield();
    wdWater(0, '#08405f'); WD.waveK = 1.3;
    // palms
    const palms = [];
    for (const I of isl.slice(0, 16)) palms.push(...wdScatter(r, Math.round(I.r * I.r / 330 * G.q.trees), I.r * 1.1, (x, z, y, sl) => y > 3 && y < 90 && sl < .3 && n(x / 120, z / 120) > -.25, I.x, I.z));
    wdTrees('palm', palms.map(p => [p[0], p[1], p[2], r.r(1.3, 2)]), r);
    prog(.45); await wdYield();
    // ships
    const hb = wdBuild(), db = wdBuild(), rb = wdBuild();
    const C1 = { x: 420, z: 120, yaw: .55 }; WD.carrier = C1;
    wdShip(hb, db, C1.x, C1.z, C1.yaw, 'carrier', r);
    const esc = [[-210, -120], [230, 60], [-40, 520], [120, -560]];
    WD.escorts = esc.map(([lx, lz], i) => { const [ex, ez] = wdLocP(C1.x, C1.z, C1.yaw, lx, lz); wdShip(hb, db, ex, ez, C1.yaw + (i - 1.5) * .08, 'escort', r); return { x: ex, z: ez }; });
    const C2 = { x: -1750, z: -350, yaw: -1.1 }; wdShip(hb, db, C2.x, C2.z, C2.yaw, 'carrier', r);
    { const [ex, ez] = wdLocP(C2.x, C2.z, C2.yaw, 200, 80); wdShip(hb, db, ex, ez, C2.yaw, 'escort', r); }
    hb.mesh(wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3 })), true);
    db.mesh(wdOwn(new THREE.MeshStandardMaterial({ map: wdDeckTex(), roughness: .85, metalness: .1 })), false).receiveShadow = true;
    // sea stacks slalom line and two sea arches
    WD.stacks = [];
    for (let i = 0; i < 8; i++) { const x = -1000 + i * 250, z = -1500 + (i % 2 ? 110 : -110) + r.r(-20, 20); if (wdTerrY(x, z) > -8) continue; const rad = r.r(16, 26), h = r.r(70, 150); wdStack(rb, x, z, rad, h + 40, -40, '#6a5d50', i); WD.stacks.push({ x, z, h }); }
    WD.arches = [];
    for (const [ax, az, ang] of [[1200, -1900, 1.37], [-250, -1150, -.6]]) { const dx = Math.cos(ang) * 110, dz = Math.sin(ang) * 110; WD.arches.push(wdArch(new THREE.Vector3(ax - dx, -14, az - dz), new THREE.Vector3(ax + dx, -14, az + dz), 130, 16, '#6e6052')); WD.arches[WD.arches.length - 1].c = { x: ax, z: az, ang }; }
    rb.mesh(wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true })), true);
    // lighthouse on the cliff island's seaward edge
    { const I = isl[1]; let lx = I.x, lz = I.z; for (let d = 0; d < I.r * 1.2; d += 10) { const x = I.x + d * .7, z = I.z - d * .7; if (groundY(x, z) < 60) break; lx = x; lz = z; }
      const y = groundY(lx, lz), d = wdDest('tower', lx, y, lz, 52, 8, 320, { anim: 'topple', col: 0xeeeeee }); WD.light = { x: lx, y: y + 46, z: lz };
      for (let i = 0; i < 6; i++) wdKit('cyl', wdM(lx, y + i * 7, lz, 7 - i * .35, 7, 7 - i * .35), i % 2 ? '#c8302a' : '#f2f0ea', d);
      wdKit('cyl', wdM(lx, y + 42, lz, 6.5, 1.2, 6.5), '#2b2f33', d); wdKit('lit', wdM(lx, y + 43.2, lz, 6, 4.5, 6), '#fff2c0', d); wdKit('dome', wdM(lx, y + 47.7, lz, 4.8, 4, 4.8), '#c8302a', d);
      wdCyl(lx, lz, y, y + 52, 7.5, 5, d); wdLight(lx, y + 46, lz, '#ffe6a0', 40, 0, d);
      const hd = wdDest('bld', lx - 22, groundY(lx - 22, lz + 10), lz + 10, 10, 9, 120, { col: 0xddd8cc }); const hy = groundY(lx - 22, lz + 10) - 2;
      wdKit('win', wdM(lx - 22, hy, lz + 10, 16, 9, 11), '#ece6d8', hd); wdKit('cone', wdM(lx - 22, hy + 9, lz + 10, 10, 6, 7.5, PI / 4), '#a5402e', hd); wdBox(lx - 22, hy + 6, lz + 10, 8, 7, 6, 0, hd);
      const bg = new THREE.BufferGeometry(), pos = [], col = [];
      for (const s of [1, -1]) { const cg = wdNI(new THREE.ConeGeometry(26, 420, 14, 1, true)), p = cg.attributes.position.array; for (let i = 0; i < p.length; i += 3) { pos.push(p[i + 1] * s + 210 * s, p[i], p[i + 2]); const k = p[i + 1] > 0 ? 1 : 0; col.push(k * .5, k * .45, k * .3); } }
      bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const beam = new THREE.Mesh(wdOwn(bg), wdOwn(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true })));
      beam.position.set(lx, y + 45, lz); beam.renderOrder = 4; WD.root.add(beam);
      WD.anim.push(() => { beam.visible = WD.U.uNight.value > .25 && !d.st; beam.rotation.y = G.t * .9; });
    }
    prog(.65); await wdYield();
  },
  gates(r) {
    const C = WD.carrier, I = WD.isl, st = WD.stacks, ar = WD.arches;
    const [cx, cz] = wdLocP(C.x, C.z, C.yaw, 0, 260), [dx, dz] = wdLocP(C.x, C.z, C.yaw, 0, -300);
    const race = [
      { x: cx, z: cz, y: 70 }, { x: dx, z: dz, y: 60 }, { x: -150, z: -700, h: 70 }, { x: ar[1].c.x, z: ar[1].c.z, y: 50 }, { x: -1200, z: -1250, h: 80 },
      { x: -1900, z: -900, h: 90 }, { x: -2350, z: 0, h: 140 }, { x: -1950, z: 1300, h: 140 }, { x: -950, z: 1900, h: 160 }, { x: 200, z: 1500, h: 90 },
      { x: 1200, z: 1300, h: 110 }, { x: 1600, z: 700, h: 80 }, { x: 2000, z: -300, h: 120 }, { x: 1750, z: -1350, h: 90 }, { x: ar[0].c.x, z: ar[0].c.z, y: 50 }, { x: 450, z: -1650, h: 70 },
    ];
    const course = [{ x: I[1].x - 500, z: I[1].z + 300, h: 60 }];
    const sr = st.slice().reverse(); for (let i = 0; i < sr.length - 1; i++) course.push({ x: (sr[i].x + sr[i + 1].x) / 2, z: -1500 + (i % 2 ? 70 : -70), h: 42 });
    { const a = ar[1].c, px = -Math.sin(a.ang), pz = Math.cos(a.ang); course.push({ x: a.x - px * 280, z: a.z - pz * 280, h: 48 }, { x: a.x, z: a.z, y: 50 }, { x: a.x + px * 280, z: a.z + pz * 280, h: 45 }); }
    for (const [lx, lz] of [[-110, -350], [-110, -100], [110, 150], [0, 340], [-90, 640]]) { const [x, z] = wdLocP(C.x, C.z, C.yaw, lx, lz); course.push({ x, z, h: 34 }); }
    course.push({ x: -150, z: 1350, h: 60 }, { x: -700, z: 1700, h: 90 }, { x: -1400, z: 1450, h: 80 }, { x: -1700, z: 800, h: 60 });
    return { race, course };
  },
};

// flats: [{x,z,r,y}] blend terrain to a flat pad (station, outposts, observatory)
function wdFlat(h, x, z, flats) { for (const f of flats) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > f.r * 1.7 || Math.abs(dz) > f.r * 1.7) continue; const d = Math.sqrt(dx * dx + dz * dz); h = lp(f.y, h, wdS(f.r, f.r * 1.65, d)); } return h; }
function wdEdge(x, z, S) { return wdS(S * 1.05, S * 1.55, Math.max(Math.abs(x), Math.abs(z))); }
// a generic outpost / station building block: windowed box raised on legs, roof unit; returns the destructible
function wdHut(x, z, y, w, h, dp, yaw, col, o = {}) {
  const d = wdDest(o.kind || 'bld', x, y, z, h + (o.legs || 0), Math.max(w, dp) / 2, o.hp || 90 + w * dp * .08, { col: new THREE.Color(col).getHex(), anim: o.anim || 'bld' });
  const ly = y + (o.legs || 0);
  if (o.legs) for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) wdKit('cyl', wdLoc(x, y - 2, z, yaw, lx * w * .4, 0, lz * dp * .4, .6, o.legs + 2, .6), '#4a4f55', d);
  wdKit('win', wdLoc(x, ly, z, yaw, 0, 0, 0, w, h, dp), col, d);
  if (o.roof) wdKit('box', wdLoc(x, ly + h, z, yaw, w * .2, 0, 0, w * .25, 2.5, dp * .3), '#5d6166', d);
  wdBox(x, ly + h / 2 - (o.legs || 0) / 2, z, w / 2, h / 2 + (o.legs || 0) / 2, dp / 2, yaw, d);
  return d;
}
function wdTank(x, z, y, rad, h, col) {
  const d = wdDest('tank', x, y, z, h + rad * .5, rad, 70 + rad * 4, { anim: 'tank', boom: true, col: 0xc8c0b0 });
  wdKit('cyl', wdM(x, y, z, rad, h, rad), col, d); wdKit('dome', wdM(x, y + h, z, rad, rad * .45, rad), col, d);
  wdCyl(x, z, y - 2, y + h + rad * .45, rad, rad, d); return d;
}
function wdMast(x, z, y, h, col, blink) {
  const d = wdDest('tower', x, y, z, h, 3, 90, { anim: 'topple', col: 0x999999 });
  wdKit('cyl', wdM(x, y, z, 1.4, h, 1.4), col || '#b8bcc0', d); for (let i = 1; i < 4; i++) wdKit('box', wdM(x, y + h * i / 4, z, 6, .6, .6), '#9a9ea2', d);
  wdLight(x, y + h + 1, z, '#ff2a2a', 10, blink ?? .4, d); wdCyl(x, z, y, y + h, 2.5, 2.5, d); return d;
}
function wdDish(x, z, y, s, col) {
  const d = wdDest('dome', x, y, z, s * 2.2, s, 120 + s * 5, { anim: 'dome', col: 0xdddddd });
  wdKit('box', wdM(x, y, z, s * .6, s * 1.2, s * .6), '#7c8288', d);
  const i = wdKit('dome', wdM(x, y + s * 1.3, z, s, s * .35, s, 0, -1.1), col || '#e8eaec', d);
  wdSpin('dome', i, wdM(x, y + s * 1.3, z, 1, 1, 1), wdM(0, 0, 0, s, s * .35, s, 0, -1.1), V1.set(0, 1, 0), .35, d);
  wdSph(x, y + s * 1.2, z, s * 1.05, d); return d;
}

/* Frozen Frontier: ridged snowy ranges, a long valley with frozen lakes, a gorge with an ice arch, a research station */
WD_MAPS.frozen = {
  async build(r, n, prog) {
    const S = WD.S;
    const main = wdSpline([[-3400, -700], [-2600, -650], [-1800, -450], [-900, -150], [0, 250], [900, 100], [1500, 300], [2200, 650], [3000, 800], [3700, 900]], 60);
    const side = wdSpline([[0, 250], [150, 1000], [300, 1800], [200, 3000]], 60), south = wdSpline([[-900, -150], [-700, -1100], [-1100, -2000], [-1300, -3200]], 60);
    const north = wdSpline([[300, 1800], [1100, 2050], [1900, 1550], [2300, 950], [2200, 650]], 60);
    const dM = wdPath(main, S * 3, 60), dS = wdPath(side, S * 3, 60), dSo = wdPath(south, S * 3, 60), dN = wdPath(north, S * 3, 60);
    WD.main = main; WD.north = north; WD.side = side;
    const vf = (x, z) => 70 + 25 * n(x / 900, z / 900);
    const gorge = x => wdS(950, 1250, x) * (1 - wdS(2300, 2700, x));
    const hraw = (x, z) => {
      const r1 = n.ridge(x / 1300 + 3, z / 1300, 5); let m = 1550 * Math.pow(r1, 2.7) + 120 * n.fbm(x / 500, z / 500, 3) + 650 * wdEdge(x, z, S);
      const g = gorge(x), wM = lp(380, 115, g), dv = Math.min(dM(x, z) / wM, dS(x, z) / 300, dSo(x, z) / 320, dN(x, z) / 280), f = vf(x, z);
      m = Math.max(m, g * 560 * (1 - wdS(1.2, 3.5, dM(x, z) / wM)));
      return lp(f, Math.max(m, f), g > .5 && dM(x, z) / wM < 1.6 ? Math.min(wdS(.85, 1.2, dM(x, z) / wM), wdS(.55, 1.6, dN(x, z) / 280)) : wdS(.55, 1.6, dv));
    };
    const lakes = [[-1750, -470, 260], [-450, 20, 300], [600, 220, 230], [230, 1500, 240], [-820, -900, 200]].map(([x, z, rad]) => { let best = null; for (const p of main.concat(side, south)) { const d = Math.hypot(p.x - x, p.z - z); if (!best || d < best.d) best = { d, p }; } return { x: best.p.x, z: best.p.z, r: rad, y: vf(best.p.x, best.p.z) - 3 }; });
    WD.lakes = lakes;
    // research station on a shelf by the west valley, radar domes on a nearby summit
    const st = { x: -1350, z: -820 }; st.y = vf(st.x, st.z) + 30;
    let pk = { h: -1 }; for (let i = 0; i < 400; i++) { const x = -1700 + r.r(-500, 500), z = -1450 + r.r(-450, 450), h = hraw(x, z); if (h > pk.h && h < 1150) pk = { x, z, h }; }
    WD.st = st; WD.pk = pk;
    const flats = [{ x: st.x, z: st.z, r: 230, y: st.y }, { x: pk.x, z: pk.z, r: 110, y: pk.h - 15 }];
    const hf = (x, z) => { let h = wdFlat(hraw(x, z), x, z, flats); for (const L of lakes) { const d = Math.hypot(x - L.x, z - L.z); if (d < L.r * 1.6) h = lp(L.y, h, wdS(L.r * .95, L.r * 1.55, d)); } return h; };
    const P = wdPal({ snow: '#eef3f8', vs: '#d8e3ee', tun: '#7d847c', blue: '#c3d4e4' });
    const cf = (x, z, h, sl, o) => { wdLerp(o, P.vs, P.snow, wdS(120, 500, h)); if (h < 160 && n(x / 200, z / 200) > .35) wdLerpO(o, P.tun, .55); wdLerpO(o, P.blue, wdS(.15, .35, sl) * .5); };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#4f555e', ra: .34, rb: .6, strata: .12 });
    prog(.3); await wdYield();
    for (const L of lakes) wdIce(L.x, L.y, L.z, L.r);
    // pine forests
    const pines = wdScatter(r, Math.round(16000 * G.q.trees), S * 1.15, (x, z, y, sl) => y > 90 && y < 780 && sl < .42 && n.fbm(x / 600, z / 600, 2) > -.05 && !lakes.some(L => Math.hypot(x - L.x, z - L.z) < L.r * 1.1) && Math.hypot(x - st.x, z - st.z) > 260);
    wdTrees('pine', pines.slice(0, Math.round(2400 * G.q.trees)).map(p => [p[0], p[1], p[2], r.r(1, 1.9)]), r);
    prog(.45); await wdYield();
    // station
    const y = st.y, red = '#c8442e', wh = '#e6e8ea', or = '#e08a2a';
    wdHut(st.x, st.z, y, 62, 12, 24, .3, wh, { legs: 4, roof: 1, hp: 300 });
    [[-60, 40, red], [55, 45, or], [-10, -60, red], [70, -40, wh]].forEach(([dx, dz, c], i) => { const [px, pz] = wdLocP(st.x, st.z, .3, dx, dz); wdHut(px, pz, y, 30, 9, 14, .3 + (i % 2) * 1.57, c, { legs: 3, roof: 1 }); });
    { const [hx, hz] = wdLocP(st.x, st.z, .3, -110, -40), d = wdDest('bld', hx, y, hz, 18, 22, 260, { col: 0x8e969e }); wdKit('box', wdLoc(hx, y, hz, .3, 0, 0, 0, 30, 9, 40), '#8e969e', d); wdKit('cyl', wdLoc(hx, y + 9, hz, .3, 0, 0, -20, 15, 40, 9, 0, PI / 2), '#a3abb3', d); wdBox(hx, y + 9, hz, 15, 9, 20, .3, d); }
    for (let i = 0; i < 3; i++) { const [tx, tz] = wdLocP(st.x, st.z, .3, 110 + i * 22, 70); wdTank(tx, tz, y, 8, 12, '#d7dadd'); }
    { const [mx, mz] = wdLocP(st.x, st.z, .3, 20, 110); wdMast(mx, mz, y, 80); const [dx, dz] = wdLocP(st.x, st.z, .3, -80, 100); wdDish(dx, dz, y, 12); }
    for (let i = 0; i < 14; i++) { const [lx, lz] = wdLocP(st.x, st.z, .3, -90 + i * 14, i % 2 ? 30 : -30); wdLight(lx, y + 14, lz, '#ffd9a0', 9, 0); }
    // radar domes on the summit
    for (let i = 0; i < 3; i++) { const a = i * 2.1, x = pk.x + Math.cos(a) * 55, z = pk.z + Math.sin(a) * 55, gy = groundY(x, z) - 1, s = 16 + i * 3;
      const d = wdDest('dome', x, gy, z, s * 2.6, s, 220, { col: 0xeeeeee }); wdKit('cyl', wdM(x, gy, z, s * .8, s * .9, s * .8), '#9aa0a6', d); wdKit('sph', wdM(x, gy + s * 1.6, z, s, s, s), '#f2f4f6', d); wdSph(x, gy + s * 1.6, z, s, d); wdCyl(x, z, gy, gy + s, s * .8, s * .8, d); wdLight(x, gy + s * 2.7, z, '#ff3030', 12, .2 + i * .3, d); }
    // ice arch across the gorge
    { let best = main[0]; for (const p of main) if (Math.abs(p.x - 1850) < Math.abs(best.x - 1850)) best = p; const i = main.indexOf(best), dir = main[i + 1].clone().sub(main[i - 1]).setY(0).normalize(), perp = V1.set(-dir.z, 0, dir.x);
      const f = vf(best.x, best.z), p0 = best.clone().addScaledVector(perp, 175), p1 = best.clone().addScaledVector(perp, -175); p0.y = f + 120; p1.y = f + 120;
      WD.iceArch = wdArch(p0, p1, 55, 17, '#bfe2f0', { hp: 700 }); WD.iceArch.c = { x: best.x, z: best.z, y: f, i }; }
    prog(.65); await wdYield();
  },
  gates() {
    const L = WD.lakes, st = WD.st, m = WD.main, A = WD.iceArch.c;
    const loopPts = m.filter(p => p.x >= -150 && p.x <= 2150).concat(WD.north.slice().reverse(), WD.side.filter(p => p.z < 1800).reverse()), race = []; let lr = null;
    for (const p of loopPts) { if (lr && p.distanceTo(lr) < 470) continue; race.push({ x: p.x, z: p.z, h: 70 }); lr = p; }
    if (race.length > 18) race.length = 18;
    const course = []; let last = null;
    for (const p of m) { if (p.x < -2000 || p.x > 2500) continue; if (last && p.distanceTo(last) < (p.x > 900 ? 190 : 260)) continue; course.push({ x: p.x, z: p.z, h: 45 }); last = p; }
    let k = 0; for (let i = 0; i < course.length; i++) if (Math.abs(course[i].x - A.x) < Math.abs(course[k].x - A.x)) k = i; course[k] = { x: A.x, z: A.z, y: A.y + 50 };
    return { race, course: course.slice(0, 30) };
  },
};

/* Desert Fury: dunes, a deep winding canyon with a natural bridge, mesas and arches, outposts, a dry riverbed, wind turbines */
WD_MAPS.desert = {
  async build(r, n, prog) {
    const S = WD.S;
    const can = wdSpline([[-3600, -2200], [-2300, -1500], [-1700, -1100], [-1200, -350], [-450, -150], [250, -850], [950, -650], [1450, 150], [1250, 1000], [1900, 1700], [2700, 2000], [3600, 2400]], 50);
    const riv = wdSpline([[-3600, 1500], [-2000, 1000], [-1300, 1300], [-600, 1750], [300, 1300], [900, 2200], [1300, 3600]], 60);
    const dC = wdPath(can, S * 3, 50), dR = wdPath(riv, S * 3, 60); WD.can = can;
    const mesas = []; for (const [x, z, rad, h] of [[-1900, 600, 260, 330], [800, 1700, 210, 290], [-500, -1900, 190, 270], [2000, -1500, 300, 360], [2200, -300, 170, 250], [-2300, -300, 200, 300], [-200, 600, 150, 230], [400, -2300, 230, 300], [-1500, 2200, 220, 280]]) if (dC.exact(x, z) > rad + 380) mesas.push({ x, z, r: rad, h });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = r.r(3600, 6500); mesas.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.r(400, 900), h: r.r(300, 650) }); }
    WD.mesas = mesas;
    const outs = [{ x: -1450, z: 250 }, { x: 650, z: 650 }, { x: 1750, z: -950 }, { x: -2100, z: -2000 }];
    const hraw = (x, z) => {
      const dc = dC(x, z), dr = dR(x, z), w = n(x / 900, z / 900) * 2.5, u = x * .8 + z * .6;
      let dune = 38 * Math.pow(1 - Math.abs(Math.sin(u * .0095 + w)), 2.2) + 14 * Math.pow(1 - Math.abs(Math.sin(x * .021 - z * .012 + w * 1.7)), 3);
      dune *= wdS(50, 220, dr);
      let h = 55 + 110 * n.fbm(x / 2400, z / 2400, 3) + dune;
      const P = 265 + 25 * n.fbm(x / 800, z / 800, 3), pm = 1 - wdS(660, 840, dc + 110 * n(x / 400, z / 400));
      h = lp(h, P, pm);
      const cw = 110 + 35 * n(x / 600 + 5, z / 600), fl = 18 + 6 * n(x / 300, z / 300);
      if (dc < cw + 250) { const s = (dc - cw) / 240 * 3, fs = Math.floor(cl(s, 0, 2.999)), kt = s <= 0 ? 0 : s >= 3 ? 1 : (fs + wdS(.3, 1, s - fs)) / 3; h = lp(fl, h, kt); }
      h -= 9 * (1 - wdS(30, 75, dr));
      for (const M of mesas) { const dx = x - M.x, dz = z - M.z; if (Math.abs(dx) > M.r * 1.4 || Math.abs(dz) > M.r * 1.4) continue; const d = Math.sqrt(dx * dx + dz * dz) + 30 * n(x / 120, z / 120); h = Math.max(h, lp(h, M.h + 50 + 12 * n(x / 300, z / 300), wdS(M.r + 30, M.r - 15, d))); }
      return h + wdEdge(x, z, S) * (380 + 400 * n.ridge(x / 900, z / 900, 4));
    };
    outs.forEach(o => { o.y = hraw(o.x, o.z); });
    const hf = (x, z) => wdFlat(hraw(x, z), x, z, outs.map(o => ({ x: o.x, z: o.z, r: 160, y: o.y })));
    const P = wdPal({ sand: '#c98a45', crest: '#dba25e', top: '#b97a45', bed: '#cfb084', floor: '#a86c40' });
    const cf = (x, z, h, sl, o) => { wdLerp(o, P.sand, P.crest, cl(.5 + n(x / 140, z / 140), 0, 1)); wdLerpO(o, P.top, wdS(200, 250, h) * .8); const dr = dR(x, z); wdLerpO(o, P.bed, 1 - wdS(40, 90, dr)); if (dC(x, z) < 130 && h < 60) wdLerpO(o, P.floor, .7); };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#a85a34', ra: .1, rb: .3, strata: .8 });
    prog(.3); await wdYield();
    // natural bridge across the canyon + two free-standing arches
    { let k = 0; for (let i = 0; i < can.length; i++) if (Math.hypot(can[i].x + 450, can[i].z + 150) < Math.hypot(can[k].x + 450, can[k].z + 150)) k = i;
      const p = can[k], dir = can[k + 1].clone().sub(can[k - 1]).setY(0).normalize(), perp = V1.set(-dir.z, 0, dir.x), f = wdTerrY(p.x, p.z);
      const p0 = p.clone().addScaledVector(perp, 190), p1 = p.clone().addScaledVector(perp, -190); p0.y = p1.y = f + 125;
      WD.bridge = wdArch(p0, p1, 45, 20, '#b8693e', { hp: 1100 }); WD.bridge.c = { x: p.x, z: p.z, y: f, k }; }
    WD.arches = [];
    for (const M of mesas.slice(0, 3)) { const a = r() * TAU, cx = M.x + Math.cos(a) * (M.r + 320), cz = M.z + Math.sin(a) * (M.r + 320), ang = a + PI / 2, dx = Math.cos(ang) * 85, dz = Math.sin(ang) * 85;
      if (dC.exact(cx, cz) < 300) continue;
      const A = wdArch(new THREE.Vector3(cx - dx, wdTerrY(cx - dx, cz - dz) - 10, cz - dz), new THREE.Vector3(cx + dx, wdTerrY(cx + dx, cz + dz) - 10, cz + dz), 120, 16, '#bf7445'); A.c = { x: cx, z: cz, y: wdTerrY(cx, cz) }; WD.arches.push(A); }
    // outposts: walls, huts, fuel tanks, mast, dish
    for (const [oi, o] of outs.entries()) {
      const yaw = r() * 3, y = o.y;
      for (let s = 0; s < 4; s++) { const a = yaw + s * PI / 2, [wx, wz] = wdLocP(o.x, o.z, a, 0, -95); const d = wdDest('prop', wx, y, wz, 6, 40, 160, { anim: 'prop', col: 0xb89a70 }); wdKit('box', wdM(wx, y - 1, wz, 150, 7, 4, a), '#b49670', d); wdBox(wx, y + 2.5, wz, 75, 4, 2.5, a, d); }
      for (let i = 0; i < 4; i++) { const [hx, hz] = wdLocP(o.x, o.z, yaw, -50 + (i % 2) * 70, -40 + (i >> 1) * 55); wdHut(hx, hz, y, r.r(18, 30), r.r(7, 12), r.r(12, 18), yaw, r.pick(['#c9b08a', '#a89878', '#d4c4a0']), { roof: 1 }); }
      for (let i = 0; i < 3; i++) { const [tx, tz] = wdLocP(o.x, o.z, yaw, 40 + i * 20, 45); wdTank(tx, tz, y, 7, 10 + i * 2, '#d8d2c4'); }
      const [mx, mz] = wdLocP(o.x, o.z, yaw, -70, 50); wdMast(mx, mz, y, 60);
      if (oi % 2 === 0) { const [dx, dz] = wdLocP(o.x, o.z, yaw, 0, 60); wdDish(dx, dz, y, 10); }
      for (let i = 0; i < 6; i++) { const [lx, lz] = wdLocP(o.x, o.z, yaw, -80 + i * 32, 0); wdLight(lx, y + 8, lz, '#ffcf8a', 8, 0); }
    }
    WD.outs = outs;
    // wind turbines along a dune ridge
    WD.turb = [];
    for (let i = 0; i < 9; i++) {
      const x = -2500 + i * 230, z = 2350 + Math.sin(i) * 60, y = groundY(x, z) - 1, yaw = 2.2, d = wdDest('tower', x, y, z, 95, 4, 260, { anim: 'topple', col: 0xe8e8e8 });
      wdKit('cyl', wdM(x, y, z, 2.6, 88, 2.6), '#eceeef', d); wdKit('box', wdLoc(x, y + 86, z, yaw, 0, 0, -2, 4, 4, 9), '#e2e4e6', d);
      const hub = wdLoc(x, y + 88, z, yaw, 0, 0, -6.8, 1, 1, 1);
      for (let b = 0; b < 3; b++) { const bi = wdKit('box', hub.clone(), '#f4f5f6', d); wdSpin('box', bi, hub, wdM(0, 0, 0, 2.2, 42, .6, 0, 0, b * TAU / 3), V1.set(0, 0, 1), 1.1 + i * .05, d); }
      wdCyl(x, z, y, y + 92, 3, 3, d); wdLight(x, y + 92, z, '#ff3030', 7, .5 + i * .07, d); WD.turb.push({ x, z, y });
    }
    // dead shrubs
    wdTrees('shrub', wdScatter(r, Math.round(3000 * G.q.trees), S * 1.1, (x, z, y, sl) => y < 200 && sl < .2 && n(x / 300, z / 300) > .2).slice(0, 700).map(p => [p[0], p[1] - 1, p[2], r.r(.35, .6)]), r);
    prog(.65); await wdYield();
  },
  gates() {
    const c = WD.can, B = WD.bridge.c, M = WD.mesas, O = WD.outs, T = WD.turb, A = WD.arches;
    const race = [{ x: B.x, z: B.z, y: B.y + 60 }, { x: 250, z: -850, h: 60 }, { x: 950, z: -650, h: 60 }, { x: O[2].x, z: O[2].z, h: 90 }, { x: 2200, z: -300, h: 380 }, { x: 1450, z: 150, h: 70 },
      { x: O[1].x, z: O[1].z, h: 80 }, { x: M[1].x - 350, z: M[1].z, h: 90 }, { x: T[8].x, z: T[8].z - 200, h: 110 }, { x: T[4].x, z: T[4].z - 120, h: 60 }, { x: T[0].x, z: T[0].z - 200, h: 110 },
      { x: -2000, z: 1000, h: 40 }, { x: O[0].x, z: O[0].z, h: 80 }, { x: M[0].x + 420, z: M[0].z - 300, h: 150 }, { x: -1200, z: -350, h: 60 }];
    if (A[0]) race.splice(13, 0, { x: A[0].c.x, z: A[0].c.z, y: A[0].c.y + 45 });
    const course = []; let last = null;
    for (const p of c) { if (Math.abs(p.x) > 2300 || Math.abs(p.z) > 2300) continue; if (last && p.distanceTo(last) < 230) continue; course.push({ x: p.x, z: p.z, h: 50 }); last = p; }
    let k = 0; for (let i = 0; i < course.length; i++) if (Math.hypot(course[i].x - B.x, course[i].z - B.z) < Math.hypot(course[k].x - B.x, course[k].z - B.z)) k = i; course[k] = { x: B.x, z: B.z, y: B.y + 55 };
    return { race, course: course.slice(0, 30) };
  },
};

/* Metro Ruins: a grid city of destructible towers, sky bridges, a central spire, elevated highways and a canal */
function wdCityTex() {
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 256; return c; };
  const a = mk(), x = a.getContext('2d'), road = 27, sw = 5;
  x.fillStyle = '#34373c'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#65686c'; x.fillRect(road, road, 256 - 2 * road, 256 - 2 * road);
  x.fillStyle = '#4b4f53'; x.fillRect(road + sw, road + sw, 256 - 2 * (road + sw), 256 - 2 * (road + sw));
  for (let i = 0; i < 300; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},${Math.random() * .06})`; x.fillRect(road + sw + Math.random() * 180, road + sw + Math.random() * 180, 8 + Math.random() * 30, 4 + Math.random() * 20); }
  x.fillStyle = '#d8b440'; for (let i = 0; i < 256; i += 22) { x.fillRect(i, 0, 11, 1.5); x.fillRect(i, 254.5, 11, 1.5); x.fillRect(0, i, 1.5, 11); x.fillRect(254.5, i, 1.5, 11); }
  x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 256; i += 26) { x.fillRect(i, 13, 12, 1); x.fillRect(i, 242, 12, 1); x.fillRect(13, i, 1, 12); x.fillRect(242, i, 1, 12); }
  const e = mk(), y = e.getContext('2d'); y.fillStyle = '#000'; y.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (const [px, py] of [[road + 2, 32 + i * 64], [254 - road, 32 + i * 64], [32 + i * 64, road + 2], [32 + i * 64, 254 - road]]) { const g = y.createRadialGradient(px, py, 0, px, py, 14); g.addColorStop(0, 'rgba(255,200,120,.9)'); g.addColorStop(1, 'rgba(255,170,80,0)'); y.fillStyle = g; y.fillRect(px - 14, py - 14, 28, 28); }
  y.fillStyle = 'rgba(255,220,140,.25)'; for (let i = 0; i < 256; i += 22) { y.fillRect(i, 0, 11, 1.5); y.fillRect(0, i, 1.5, 11); }
  const t1 = wdOwn(new THREE.CanvasTexture(a)), t2 = wdOwn(new THREE.CanvasTexture(e));
  for (const t of [t1, t2]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; }
  return [t1, t2];
}
WD_MAPS.metro = {
  async build(r, n, prog) {
    const S = WD.S, B = 170, E = 11 * B, C0 = 4 * B, C1 = 5 * B;
    const hf = (x, z) => {
      const ch = Math.max(Math.abs(x), Math.abs(z));
      let h = wdS(E, E + 700, ch) * (230 + 480 * n.ridge(x / 900, z / 900, 4)) + wdEdge(x, z, S) * 500;
      const cd = Math.max(C0 - x, x - C1); if (cd < 160) h = Math.min(h, lp(-14, h, wdS(0, ch > E ? 160 : 6, cd)));
      return h;
    };
    const P = wdPal({ city: '#55585c', grass: '#5a7a44', dry: '#7d7a5a' });
    const cf = (x, z, h, sl, o) => { if (h < 1 && Math.max(Math.abs(x), Math.abs(z)) < E + 5) wdSet(o, P.city, 1); else wdLerp(o, P.grass, P.dry, cl(.5 + n(x / 400, z / 400), 0, 1)); };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#6f6d68', ra: .35, rb: .6, strata: .3 });
    wdWater(-4, '#1d4250'); WD.waveK = .35;
    // street planes (two, either side of the canal)
    const [tm, te] = wdCityTex(), pm = wdOwn(new THREE.MeshStandardMaterial({ map: tm, emissiveMap: te, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    for (const [x0, x1] of [[-E, C0], [C1, E]]) {
      const g = new THREE.PlaneGeometry(x1 - x0, 2 * E, 1, 1).rotateX(-PI / 2).translate((x0 + x1) / 2, 0, 0), p = g.attributes.position.array, uv = g.attributes.uv.array;
      for (let i = 0, k = 0; i < p.length; i += 3, k += 2) { uv[k] = p[i] / B; uv[k + 1] = -p[i + 2] / B; }
      const m = new THREE.Mesh(wdOwn(g), pm); m.receiveShadow = true; WD.root.add(m);
    }
    WD.onAtmos = () => { pm.emissiveIntensity = WD.U.uNight.value * .9; };
    prog(.3); await wdYield();
    // buildings
    const pal = ['#76808c', '#5d6c80', '#8f8c84', '#4d5a69', '#9c978b', '#667575', '#414d5c', '#7d8995', '#8b8275', '#6e5f55'].map(wdC), tall = {}, sb = wdBuild();
    const bld = (x, z, w, d, h, yaw) => {
      const col = r.pick(pal), dd = wdDest('bld', x, 0, z, h, Math.max(w, d) / 2, 140 + h * 1.6, { col: col.getHex() }), set = h > 90 && r() < .45;
      if (h > 140 && r() < .22) { const rad = Math.min(w, d) / 2; wdKit('wcyl', wdM(x, 0, z, rad, h, rad), col, dd); wdKit('cone', wdM(x, h, z, rad * .9, rad * .8, rad * .9), '#5a6470', dd); wdCyl(x, z, 0, h + rad * .5, rad, rad, dd); wdLight(x, h + rad * .8 + 1, z, '#ff2a2a', 14, r(), dd); return dd; }
      const h1 = set ? h * .72 : h; wdKit('win', wdM(x, 0, z, w, h1, d, yaw), col, dd); wdBox(x, h1 / 2, z, w / 2, h1 / 2, d / 2, yaw, dd);
      if (set) { const c2 = col.clone().multiplyScalar(1.12); wdKit('win', wdM(x, h1, z, w * .7, h - h1, d * .7, yaw), c2, dd); wdBox(x, (h1 + h) / 2, z, w * .35, (h - h1) / 2, d * .35, yaw, dd); }
      wdKit('box', wdM(x + w * .15, h, z - d * .1, w * .3, 3 + r() * 4, d * .3, yaw), '#5a5e63', dd);
      if (h > 200) { wdKit('cyl', wdM(x, h, z, 1, 30, 1), '#a0a4a8', dd); wdLight(x, h + 31, z, '#ff2a2a', 14, r(), dd); }
      if (h > 120) wdLight(x, h + 4, z, '#cfe4ff', 18, 0, dd);
      return dd;
    };
    for (let i = -11; i < 11; i++) for (let j = -11; j < 11; j++) {
      if (i === 4 || ((i === -1 || i === 0) && (j === -1 || j === 0))) continue;
      const x0 = i * B + 18, z0 = j * B + 18, L = B - 36, cx = x0 + L / 2, cz = z0 + L / 2, rad = Math.hypot(cx, cz);
      const hb = 38 + 440 * Math.exp(-rad / 650), k = r();
      if (k < .4) { const w = r.r(70, 118), h = hb * r.r(.6, 1.45) * (r() < .08 ? 1.5 : 1); tall[i + ',' + j] = { x: cx, z: cz, w, h, d: bld(cx, cz, w, w * r.r(.75, 1), Math.max(30, h), 0) }; }
      else if (k < .75) { const sp = r.r(.4, .6); for (const [a, b] of [[0, sp], [sp, 1]]) { const w = L * (b - a) - 8, x = x0 + L * (a + b) / 2; bld(x, cz + r.r(-8, 8), w, L * r.r(.6, .95), Math.max(22, hb * r.r(.35, 1.05)), 0); } }
      else for (let q = 0; q < 4; q++) { const x = x0 + L * (.25 + (q % 2) * .5), z = z0 + L * (.25 + (q >> 1) * .5); bld(x, z, L * .42, L * .42, Math.max(16, hb * r.r(.2, .7)), 0); }
      if (r() < .25 && rad > 600) sb.add(wdKitGeo().box, wdM(cx, 0, cz, L * .9, 1, L * .9), wdC('#4d6a3c'));
    }
    // sky bridges between neighbouring towers (across the north-south streets)
    WD.bridges = [];
    for (const key in tall) {
      const [i, j] = key.split(',').map(Number), a = tall[key], b = tall[(i + 1) + ',' + j];
      if (!b || a.h < 150 || b.h < 150 || WD.bridges.length > 24) continue;
      const y = Math.min(a.h, b.h) * r.r(.4, .62), x0 = a.x + a.w / 2, x1 = b.x - b.w / 2, z = (a.z + b.z) / 2, dd = wdDest('bld', (x0 + x1) / 2, y, z, 9, (x1 - x0) / 2, 160, { anim: 'fall', fall: y, col: 0x9fb0c0, rub: false });
      wdKit('win', wdM((x0 + x1) / 2, y, z, x1 - x0, 9, 12), '#9fb0c0', dd); wdBox((x0 + x1) / 2, y + 4.5, z, (x1 - x0) / 2, 4.5, 6, 0, dd);
      for (let s = 0; s < 3; s++) wdLight(lp(x0, x1, (s + .5) / 3), y + 4.5, z + 6.5, '#9fd8ff', 7, 0, dd);
      WD.bridges.push({ x: (x0 + x1) / 2, y, z });
    }
    prog(.5); await wdYield();
    // the spire
    { let y = 0; for (const [rad, h, col] of [[34, 110, '#7f8a96'], [26, 200, '#93a0ad'], [18, 210, '#a9b6c2'], [11, 160, '#c4ccd4']]) { wdKit('win', wdM(0, y, 0, rad * 1.6, h, rad * 1.6, PI / 4), col); wdKit('cyl', wdM(0, y, 0, rad, h, rad), col); wdKit('lit', wdM(0, y + h - 3, 0, rad * 1.25, 2.5, rad * 1.25), '#7fe0ff'); wdLight(0, y + h, 0, '#7fe0ff', rad * 3, 0); y += h; }
      wdKit('cone', wdM(0, y, 0, 6, 140, 6), '#d8dee4'); wdLight(0, y + 142, 0, '#ff3030', 30, .1); wdCyl(0, 0, 0, y + 140, 46, 5); WD.spire = y + 140; }
    // elevated highways (east-west at z = -510, north-south at x = -850) and canal bridges
    const hw = wdBuild(), hc = wdC('#8a8d90'), hy = 26;
    for (const ax of [0, 1]) {
      for (let s = -2800; s < 2800; s += 70) {
        const x = ax ? -850 : s + 35, z = ax ? s + 35 : -510, gy = Math.max(0, wdTerrY(x, z));
        if (gy > hy - 2) continue;
        hw.add(wdKitGeo().box, wdM(x, hy, z, ax ? 26 : 70.5, 3, ax ? 70.5 : 26), hc); hw.add(wdKitGeo().box, wdM(x, hy + 3, z + (ax ? 0 : 12.5), ax ? 1 : 70.5, 1.2, ax ? 70.5 : 1), wdC('#6a6d70')); hw.add(wdKitGeo().box, wdM(x + (ax ? 12.5 : 0), hy + 3, z, ax ? 1 : 70.5, 1.2, ax ? 70.5 : 1), wdC('#6a6d70'));
        if (Math.round(s / 70) % 2 === 0) hw.add(wdKitGeo().cyl, wdM(x, gy - 2, z, 3, hy - gy + 2, 3), hc);
        if (Math.round(s / 70) % 2 === 0) wdLight(x + (ax ? 11 : 0), hy + 8, z + (ax ? 0 : 11), '#ffc070', 10, 0);
      }
      for (let s = -2800; s < 2800; s += 350) { const x = ax ? -850 : s + 175, z = ax ? s + 175 : -510; wdBox(x, hy + 1.5, z, ax ? 13 : 175, 2.5, ax ? 175 : 13, 0); }
    }
    for (let j = -11; j <= 11; j++) { hw.add(wdKitGeo().box, wdM((C0 + C1) / 2, -2, j * B, B + 4, 2.5, 26), hc); wdBox((C0 + C1) / 2, -1, j * B, B / 2 + 2, 1.5, 13, 0); }
    hw.mesh(wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })), true);
    sb.mesh(wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })), false);
    // street lamps along a few avenues
    for (let k = -10; k <= 10; k += 2) for (let s = -E; s < E; s += 85) { wdLight(s, 7, k * B + 12, '#ffcf8a', 7, 0); wdLight(k * B + 12, 7, s, '#ffcf8a', 7, 0); }
    // trees in the parks and on the hills
    wdTrees('tree', wdScatter(r, Math.round(5000 * G.q.trees), S * 1.3, (x, z, y, sl) => y > 4 && sl < .4 && n(x / 300, z / 300) > 0).slice(0, 900).map(p => [p[0], p[1], p[2], r.r(1, 1.6)]), r);
    WD.cityE = E; prog(.65); await wdYield();
  },
  gates() {
    const B = 170, br = WD.bridges.filter(b => Math.abs(b.x) < 1400).sort((a, b) => a.z - b.z);
    const race = [{ x: 765, z: 1500, y: 60 }, { x: 765, z: 600, y: 60 }, { x: 765, z: -300, y: 70 }, { x: 765, z: -1200, y: 60 }, { x: 600, z: -1530, y: 90 }, { x: -200, z: -1530, y: 90 }, { x: -1020, z: -1530, y: 100 },
      { x: -1360, z: -1100, y: 120 }, { x: -1360, z: -200, y: 140 }, { x: -1360, z: 700, y: 120 }, { x: -1100, z: 1360, y: 110 }, { x: -300, z: 1360, y: 130 }, { x: 400, z: 1530, y: 100 }];
    const course = [{ x: -1360, z: -1700, y: 60 }, { x: -1020, z: -1700, y: 50 }, { x: -680, z: -1700, y: 60 }, { x: -340, z: -1700, y: 50 }, { x: 0, z: -1700, y: 60 }, { x: 340, z: -1700, y: 55 }];
    for (let z = -1360; z <= 1360; z += 340) course.push({ x: 340, z, y: z % 680 ? 48 : 70 });
    for (const b of br) if (Math.abs(b.x - 340) < 60) course.push({ x: 340, z: b.z, y: Math.max(30, b.y * .5) });
    course.sort((a, b) => (a.z === -1700 && b.z === -1700) ? a.x - b.x : a.z - b.z);
    course.push({ x: 200, z: 1700, y: 80 }, { x: -170, z: 1360, y: 60 }, { x: -340, z: 850, y: 50 }, { x: -340, z: 340, y: 45 }, { x: -125, z: 0, y: 160 }, { x: 0, z: -125, y: 220 }, { x: 125, z: 0, y: 280 }, { x: 0, z: 125, y: 340 }, { x: -125, z: 0, y: 400 });
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .4,
};

/* Volcanic Island: three volcanoes with glowing craters, lava rivers to the sea, black rock, ash plumes, an observatory */
const WD_LAVA_V = `varying vec2 vUv; varying float vFog; uniform float uFogN, uFogF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vFog = smoothstep(uFogN, uFogF, -mv.z); gl_Position = projectionMatrix * mv; }`;
const WD_LAVA_F = `uniform float uT, uNight; uniform vec3 uFogC; varying vec2 vUv; varying float vFog;` + WD_GLN + `
void main(){ vec2 q = vec2(vUv.x * 3., vUv.y - uT * .25); float n = wdN(q * 2.) * .55 + wdN(q * 5.3 + 7.) * .3 + wdN(q * 11. - uT * .4) * .15;
  float edge = smoothstep(0., .25, vUv.x) * smoothstep(1., .75, vUv.x);
  float hot = smoothstep(.35, .75, n) * (.55 + .45 * edge);
  vec3 col = mix(vec3(.16, .05, .03), vec3(1., .36, .06), hot); col = mix(col, vec3(1., .85, .45), smoothstep(.7, .95, n) * edge);
  col *= 1.1 + .5 * uNight; gl_FragColor = vec4(mix(col, uFogC, vFog * .85), 1.); }`;
function wdLavaMat() {
  const U = WD.U; return WD.lavaMat || (WD.lavaMat = wdOwn(new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uNight: U.uNight, uFogC: U.uFogC, uFogN: U.uFogN, uFogF: U.uFogF }, vertexShader: WD_LAVA_V, fragmentShader: WD_LAVA_F, fog: false })));
}
WD_MAPS.volcano = {
  async build(r, n, prog) {
    const S = WD.S;
    const V = [{ x: -500, z: -350, H: 1050, R: 1150, cr: 190, cd: 150 }, { x: 950, z: 700, H: 720, R: 800, cr: 140, cd: 105 }, { x: 650, z: -1250, H: 520, R: 620, cr: 110, cd: 80 }];
    const h0 = (x, z) => {
      const d0 = Math.hypot(x + 100, z) / (2050 * (1 + .18 * n(x / 900, z / 900)));
      let h = lp(-95, 28, wdS(1.1, .9, d0)) + 70 * n.fbm(x / 600, z / 600, 3) * wdS(1, .6, d0);
      for (const v of V) { const dx = x - v.x, dz = z - v.z, d = Math.sqrt(dx * dx + dz * dz); if (d > v.R) continue;
        const a = Math.atan2(dz, dx), g = n(a * 3 + v.x, d / 140); let c = v.H * Math.pow(1 - d / v.R, 1.45) * (.9 + .14 * g);
        if (d < v.cr * 1.5) c = lp(c, v.H + 20, wdS(v.cr * 1.5, v.cr, d)); if (d < v.cr) c = v.H + 20 - v.cd * (1 - (d / v.cr) ** 2);
        h = Math.max(h, c + 5); }
      return h;
    };
    // lava rivers: walk downhill from crater rims
    const rivers = [];
    for (const [vi, a0] of [[0, .4], [0, 2.6], [0, 4.4], [1, 1.2], [1, 3.6], [2, 5.5]]) {
      const v = V[vi], pts = []; let x = v.x + Math.cos(a0) * v.cr * 1.05, z = v.z + Math.sin(a0) * v.cr * 1.05, dx = Math.cos(a0), dz = Math.sin(a0);
      for (let s = 0; s < 220; s++) { pts.push(new THREE.Vector3(x, 0, z)); const h = h0(x, z); if (h < -2) break; const e = 12, gx = h0(x + e, z) - h0(x - e, z), gz = h0(x, z + e) - h0(x, z - e), gl = Math.hypot(gx, gz) || 1;
        dx = lp(dx, -gx / gl, .35); dz = lp(dz, -gz / gl, .35); const l = Math.hypot(dx, dz); dx /= l; dz /= l; const w = n(s * .15, vi * 9 + a0) * .5; x += (dx - dz * w) * 28; z += (dz + dx * w) * 28; }
      if (pts.length > 8) rivers.push(pts);
    }
    const fields = rivers.map(p => wdPath(p, S * 1.6, 40));
    const obs = { x: 120, z: -900 }; obs.y = h0(obs.x, obs.z); WD.obs = obs;
    const hf = (x, z) => { let h = h0(x, z); let dl = 1e5; for (const f of fields) { const d = f(x, z); if (d < dl) dl = d; } if (dl < 60) h -= 8 * (1 - wdS(14, 50, dl)); return wdFlat(h, x, z, [{ x: obs.x, z: obs.z, r: 80, y: obs.y }]); };
    const P = wdPal({ black: '#2a2624', ash: '#5a524b', veg: '#3a5c29', sand: '#2e2b29', rim: '#6b3523', deep: '#13262e' });
    const cf = (x, z, h, sl, o) => { if (h < -2) wdLerp(o, P.deep, P.sand, wdS(-60, -2, h)); else { wdLerp(o, P.black, P.ash, wdS(250, 700, h) * .8); if (h < 260 && h > 6) wdLerpO(o, P.veg, cl((n(x / 350, z / 350) + .1) * 2.5, 0, 1) * wdS(260, 120, h)); wdLerpO(o, P.sand, wdS(10, 2, h));
      for (const v of V) { const d = Math.hypot(x - v.x, z - v.z); if (d < v.cr * 1.8) wdLerpO(o, P.rim, wdS(v.cr * 1.8, v.cr, d) * .8); } } };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#201c1b', ra: .38, rb: .62, strata: .4 });
    wdWater(0, '#0f3a4c');
    prog(.3); await wdYield();
    // lava ribbons + crater lakes, with glow lights
    const lb = wdBuild();
    for (const pts of rivers) {
      const P2 = [], U2 = []; let v = 0;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, w = 13 + Math.min(i, 30) * .25;
        const nx = -dz / l * w, nz = dx / l * w; P2.push([p.x + nx, wdTerrY(p.x + nx * .3, p.z + nz * .3) + 1.2, p.z + nz, p.x - nx, wdTerrY(p.x - nx * .3, p.z - nz * .3) + 1.2, p.z - nz]); if (i) v += Math.hypot(p.x - o.x, p.z - o.z) / 60; U2.push(v); if (i % 4 === 0) wdLight(p.x, P2[i][1] + 6, p.z, '#ff6a20', 70, -1); }
      const pos = [], uv = [];
      for (let i = 0; i < P2.length - 1; i++) { const a = P2[i], b = P2[i + 1]; const quad = [[a[0], a[1], a[2], 0, U2[i]], [b[0], b[1], b[2], 0, U2[i + 1]], [a[3], a[4], a[5], 1, U2[i]], [a[3], a[4], a[5], 1, U2[i]], [b[0], b[1], b[2], 0, U2[i + 1]], [b[3], b[4], b[5], 1, U2[i + 1]]]; for (const q of quad) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); lb.add(g, new THREE.Matrix4(), new THREE.Color(1, 1, 1));
    }
    WD.craters = V.map(v => ({ x: v.x, y: v.H + 20 - v.cd + 4, z: v.z, r: v.cr }));
    for (const c of WD.craters) { const g = new THREE.CircleGeometry(c.r * .75, 32).rotateX(-PI / 2), uv = g.attributes.uv.array, p = g.attributes.position.array; for (let i = 0, k = 0; i < p.length; i += 3, k += 2) { const d = Math.hypot(p[i], p[i + 2]) / (c.r * .75); uv[k] = .5 + d * .5; uv[k + 1] = Math.atan2(p[i + 2], p[i]) * 2; } lb.add(g, wdM(c.x, c.y, c.z, 1, 1, 1), new THREE.Color(1, 1, 1)); wdLight(c.x, c.y + 30, c.z, '#ff7a30', c.r * 3.5, -1); }
    const lm = lb.mesh(wdLavaMat(), false); WD.lavaMesh = lm;
    WD.rivers = rivers;
    // observatory on the saddle
    { const { x, z, y } = obs, d = wdDest('dome', x, y, z, 34, 20, 420, { col: 0xeeeeee }); wdKit('cyl', wdM(x, y - 2, z, 18, 16, 18), '#d8d8d4', d); wdKit('dome', wdM(x, y + 14, z, 17, 17, 17), '#f0f0ee', d); wdKit('box', wdM(x, y + 22, z + 8, 4, 10, 12, 0, -.6), '#2a2e33', d);
      wdSph(x, y + 14, z, 18, d); wdCyl(x, z, y - 2, y + 14, 18, 18, d); wdHut(x + 38, z + 10, y, 26, 8, 14, .4, '#cfcac0', { roof: 1 }); wdMast(x - 30, z - 25, y, 45); wdLight(x, y + 32, z, '#ff3030', 10, .2); }
    // coastal lava-rock arch and jungle
    WD.arch = wdArch(new THREE.Vector3(-2050, -12, 450), new THREE.Vector3(-1930, -12, 620), 85, 16, '#2f2a28'); WD.arch.c = { x: -1990, z: 535 };
    wdTrees('tree', wdScatter(r, Math.round(9000 * G.q.trees), S, (x, z, y, sl) => y > 8 && y < 240 && sl < .35 && n(x / 350, z / 350) > .05).slice(0, 1400).map(p => [p[0], p[1], p[2], r.r(1, 1.6)]), r);
    // eruption bombs: a small pool of glowing rocks
    WD.bombs = []; const bm = new THREE.InstancedMesh(wdKitGeo().rock, wdOwn(new THREE.MeshBasicMaterial({ color: 0xff7a2a })), 24); bm.frustumCulled = false;
    for (let i = 0; i < 24; i++) { WD.bombs.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: 6, on: false }); bm.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    WD.root.add(bm); let bt = 0;
    WD.anim.push((dt, cam) => {
      if (WD.erupt) { bt -= dt; if (bt <= 0) { bt = .25; const b = WD.bombs.find(q => !q.on); if (b) { const c = r.pick(WD.craters); b.on = true; b.s = rr(5, 11); b.p.set(c.x + rr(-30, 30), c.y + 20, c.z + rr(-30, 30)); b.v.set(rr(-90, 90), rr(130, 230), rr(-90, 90)); } } }
      for (let i = 0; i < 24; i++) { const b = WD.bombs[i]; if (!b.on) continue; b.v.y -= 30 * dt; b.p.addScaledVector(b.v, dt);
        if (b.p.y < groundY(b.p.x, b.p.z)) { b.on = false; bm.setMatrixAt(i, M4.makeScale(0, 0, 0)); if (cam.distanceToSquared(b.p) < 9e6) { if (typeof fxExplosion === 'function') fxExplosion(b.p, b.s * 3, 0xff7a30); else if (typeof fxDust === 'function') fxDust(b.p, 30); } continue; }
        bm.setMatrixAt(i, M4.makeScale(b.s, b.s, b.s).setPosition(b.p)); }
      bm.instanceMatrix.needsUpdate = true;
    });
    prog(.65); await wdYield();
  },
  clouds(r) {
    const out = wdCloudField(r, { banks: 3 });
    for (const c of WD.craters) for (let i = 0; i < (G.q.detail >= 2 ? 26 : 14); i++) out.push({ x: c.x + rr(-40, 40), y: c.y, z: c.z + rr(-40, 40), s: r.r(110, 200) * (c.r / 150), a: .85, rot: r(), rise: r.r(18, 30), rh: r.r(700, 1100), keep: true, r: 0, c: [.42, .39, .37] });
    return out;
  },
  gates() {
    const O = WD.obs, A = WD.arch.c, rv = WD.rivers;
    const race = [{ x: 0, z: -1900, h: 80 }, { x: O.x, z: O.z + 160, h: 70 }, { x: -800, z: -1500, h: 90 }, { x: -1700, z: -900, h: 70 }, { x: -2050, z: 0, h: 60 }, { x: A.x, z: A.z, y: 42 }, { x: -1500, z: 1300, h: 80 },
      { x: -600, z: 1500, h: 90 }, { x: 150, z: 600, h: 120 }, { x: 900, z: 1700, h: 90 }, { x: 1900, z: 1000, h: 80 }, { x: 1900, z: -200, h: 70 }, { x: 1500, z: -1300, h: 80 }, { x: 900, z: -1950, h: 70 }];
    const ends = rv.map((p, i) => ({ i, d: Math.hypot(p[p.length - 1].x - A.x, p[p.length - 1].z - A.z) })).sort((a, b) => a.d - b.d);
    const course = [], path = rv[ends[0].i], step = Math.max(1, Math.round(path.length / 14));
    for (let i = 2; i < path.length; i += step) course.push({ x: path[i].x, z: path[i].z, h: 40 });
    course.push({ x: A.x + 300, z: A.z - 200, h: 50 }, { x: A.x, z: A.z, y: 40 }, { x: A.x + 100, z: A.z + 350, h: 50 });
    const p2 = rv[ends[1].i].slice().reverse(); for (let i = 0; i < p2.length - 4; i += Math.max(1, Math.round(p2.length / 10))) course.push({ x: p2[i].x, z: p2[i].z, h: 45 });
    return { race, course: course.slice(0, 30) };
  },
};

/* Sky Islands: floating islands (grass tops, rocky undersides), waterfalls, arches, ruins, a cloud sea far below */
const WD_FALL_V = `varying vec2 vUv; varying float vFog; uniform float uFogN, uFogF; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vFog = smoothstep(uFogN, uFogF, -mv.z); gl_Position = projectionMatrix * mv; }`;
const WD_FALL_F = `uniform float uT; uniform vec3 uFogC, uCl; varying vec2 vUv; varying float vFog;` + WD_GLN + `
void main(){ float n = wdN(vec2(vUv.x * 9., vUv.y * 2.5 - uT * 1.6)) * .6 + wdN(vec2(vUv.x * 23., vUv.y * 6. - uT * 2.6)) * .4;
  float a = (.55 + .45 * n) * smoothstep(0., .12, vUv.x) * smoothstep(1., .88, vUv.x) * (1. - smoothstep(.65, 1., vUv.y)) * smoothstep(0., .02, vUv.y);
  vec3 col = mix(vec3(.55, .75, .9), vec3(1.), smoothstep(.45, .8, n)) * mix(vec3(.45), vec3(1.), dot(uCl, vec3(.33)));
  gl_FragColor = vec4(mix(col, uFogC, vFog), a * .85); }`;
const WD_SEA_V = `varying vec3 vWP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vWP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const WD_SEA_F = `uniform float uT, uFogN, uFogF; uniform vec3 uFogC, uCl, uCs, uSun; varying vec3 vWP;` + WD_GLN + `
void main(){ vec2 q = vWP.xz * .0011 + uT * vec2(.004, .002); float n = wdN(q) * .5 + wdN(q * 2.7 + 3.) * .3 + wdN(q * 7.1 - uT * .01) * .2;
  float d = distance(vWP, cameraPosition); vec3 col = mix(uCs, uCl, smoothstep(.3, .75, n) * .8 + .2) * (.85 + .25 * max(uSun.y, 0.));
  gl_FragColor = vec4(mix(col, uFogC, smoothstep(uFogN, uFogF * 1.1, d) * .9 + .1), 1.); }`;
function wdIslandGeo(R, A, D, seed) {
  const segs = 30, rings = 5, dn = 8, pos = [], col = [], h = (a, k) => Math.sin(a * 3 + seed) * .5 + Math.sin(a * 7 + seed * 2.3) * .3 + Math.sin(a * 13 + k * 3 + seed) * .2;
  const grass = wdC('#5c9a3c'), grass2 = wdC('#477f30'), dirt = wdC('#7a5a3a'), rock = wdC('#7c6a58'), rock2 = wdC('#5b4d42');
  const top = []; for (let k = 0; k <= rings; k++) { const row = []; for (let s = 0; s < segs; s++) { const a = s / segs * TAU, rr0 = R * k / rings * (1 + .1 * h(a, 0) * (k / rings)), y = A * (1 - (k / rings) ** 2) + 3 * h(a * 2, k) * (k > 0 && k < rings ? 1 : 0); row.push([Math.cos(a) * rr0, y, Math.sin(a) * rr0]); } top.push(row); }
  const und = [top[rings]]; for (let k = 1; k <= dn; k++) { const t = k / dn, row = []; for (let s = 0; s < segs; s++) { const a = s / segs * TAU, rr0 = R * Math.pow(1 - t, .75) * (1 + .1 * h(a, 0) + .12 * h(a * 1.7, k) * (1 - t)); row.push([Math.cos(a) * rr0, -4 - t * D + 6 * h(a * 3, k), Math.sin(a) * rr0]); } und.push(row); }
  const quadRing = (A0, B0, cfn) => { for (let s = 0; s < segs; s++) { const s1 = (s + 1) % segs, a = A0[s], b = A0[s1], c = B0[s], d = B0[s1]; for (const v of [a, c, b, b, c, d]) { pos.push(...v); const cc = cfn(v); col.push(cc.r, cc.g, cc.b); } } };
  for (let k = 0; k < rings; k++) quadRing(top[k], top[k + 1], v => (Math.sin(v[0] * .07 + v[2] * .05 + seed) > .2 ? grass2 : grass));
  quadRing(und[0].map(v => [v[0], v[1], v[2]]), und[0].map(v => [v[0] * 1.01, v[1] - 5, v[2] * 1.01]), () => dirt);
  const und2 = [und[0].map(v => [v[0] * 1.01, v[1] - 5, v[2] * 1.01])].concat(und.slice(1));
  for (let k = 0; k < dn; k++) quadRing(und2[k], und2[k + 1], v => (Math.sin(v[1] * .25) > 0 ? rock : rock2));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
}
WD_MAPS.sky = {
  async build(r, n, prog) {
    const S = WD.S; WD.sea = 0; WD.grid = null;
    const isl = [{ x: 0, z: 0, R: 470, T: 900 }];
    for (let tries = 0; tries < 900 && isl.length < 40; tries++) {
      const x = r.r(-S * .98, S * .98), z = r.r(-S * .98, S * .98), R = r.r(90, 300), T = r.r(320, 2100);
      if (isl.every(o => Math.hypot(o.x - x, o.z - z) > (o.R + R) * 1.15 + 150 || Math.abs(o.T - T) > Math.max(o.R, R) * 1.9 + 200)) isl.push({ x, z, R, T });
    }
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + r.r(-.15, .15), d = r.r(S * 1.25, S * 2.6); isl.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, R: r.r(250, 650), T: r.r(400, 2600), far: true }); }
    isl.forEach((I, i) => { I.A = I.R * r.r(.05, .12); I.D = I.R * r.r(1.1, 1.7); I.i = i; });
    WD.isl = isl;
    const ib = wdBuild();
    for (const I of isl) { ib.add(wdIslandGeo(I.R, I.A, I.D, I.i * 1.37), wdM(I.x, I.T, I.z, 1, 1, 1), new THREE.Color(1, 1, 1)); wdCyl(I.x, I.z, I.T - I.D - 4, I.T, 0, I.R * 1.06, null, .75, I.A + 3); }
    ib.mesh(wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, flatShading: true })), true);
    // cloud sea floor
    const sg = wdOwn(new THREE.PlaneGeometry(70000, 70000, 1, 1).rotateX(-PI / 2)), U = WD.U;
    const sea = new THREE.Mesh(sg, wdOwn(new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uFogN: U.uFogN, uFogF: U.uFogF, uFogC: U.uFogC, uCl: U.uCl, uCs: U.uCs, uSun: U.uSun }, vertexShader: WD_SEA_V, fragmentShader: WD_SEA_F, fog: false })));
    sea.frustumCulled = false; WD.root.add(sea); WD.seaMesh = sea;
    prog(.3); await wdYield();
    // trees, ruins, waterfalls, arches, floating rocks
    const topY = (I, x, z) => I.T + I.A * (1 - (Math.hypot(x - I.x, z - I.z) / I.R) ** 2);
    const trees = [];
    for (const I of isl) { if (I.far) continue; const nT = Math.round(I.R * I.R / 1500 * G.q.trees); for (let k = 0; k < nT; k++) { const a = r() * TAU, d = Math.sqrt(r()) * I.R * .82, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d; if (n(x / 90, z / 90) < -.1) continue; trees.push([x, topY(I, x, z) - 1, z, r.r(1.1, 2)]); } }
    wdTrees('tree', trees, r);
    WD.ruins = [];
    for (const I of isl.filter(o => !o.far && o.R > 180).slice(0, 7)) {
      const n0 = 8, rad = I.R * .32, cx = I.x + I.R * .2, cz = I.z - I.R * .15;
      for (let k = 0; k < n0; k++) { if (r() < .2) continue; const a = k / n0 * TAU, x = cx + Math.cos(a) * rad, z = cz + Math.sin(a) * rad, y = topY(I, x, z) - 1, h = r.r(18, 34), d = wdDest('col', x, y, z, h, 3, 90, { anim: 'topple', col: 0xe6e0d0 });
        wdKit('cyl', wdM(x, y, z, 2.8, h, 2.8), '#e6e0d0', d); wdKit('box', wdM(x, y + h, z, 7, 2, 7), '#d8d0bf', d); wdCyl(x, z, y, y + h + 2, 3.5, 3.5, d); }
      WD.ruins.push({ x: cx, z: cz, y: topY(I, cx, cz) });
    }
    const fb = wdBuild(); WD.falls = [];
    for (const I of isl.filter(o => !o.far).slice(1, 14)) {
      const a = r() * TAU, w = r.r(16, 34), L = Math.min(I.T - 40, r.r(380, 700)), x0 = I.x + Math.cos(a) * I.R * .97, z0 = I.z + Math.sin(a) * I.R * .97, ox = Math.cos(a), oz = Math.sin(a), px = -oz * w / 2, pz = ox * w / 2;
      const pos = [], uv = []; const segs = 14;
      for (let s = 0; s < segs; s++) { const t0 = s / segs, t1 = (s + 1) / segs, f = t => [x0 + ox * (Math.sqrt(t) * 40 + 4), I.T + 1 - t * L, z0 + oz * (Math.sqrt(t) * 40 + 4)], p0 = f(t0), p1 = f(t1);
        const q = [[p0[0] - px, p0[1], p0[2] - pz, 0, t0], [p0[0] + px, p0[1], p0[2] + pz, 1, t0], [p1[0] - px, p1[1], p1[2] - pz, 0, t1], [p0[0] + px, p0[1], p0[2] + pz, 1, t0], [p1[0] + px, p1[1], p1[2] + pz, 1, t1], [p1[0] - px, p1[1], p1[2] - pz, 0, t1]];
        for (const v of q) { pos.push(v[0], v[1], v[2]); uv.push(v[3], v[4] * L / 120); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); fb.add(g, new THREE.Matrix4(), new THREE.Color(1, 1, 1));
      const sg2 = new THREE.CircleGeometry(w * .9, 10).rotateX(-PI / 2); fb.add(sg2, wdM(x0 - ox * w, I.T + I.A * .1 + .8, z0 - oz * w, 1, 1, 1), new THREE.Color(1, 1, 1));
      WD.falls.push({ x: x0 + ox * 34, z: z0 + oz * 34, y: I.T - L * .35, I });
    }
    const fm = new THREE.Mesh(wdOwn(fb.geo()), wdOwn(new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uFogC: U.uFogC, uFogN: U.uFogN, uFogF: U.uFogF, uCl: U.uCl }, vertexShader: WD_FALL_V, fragmentShader: WD_FALL_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })));
    fm.renderOrder = 3; WD.root.add(fm);
    WD.arches = [];
    const near = isl.filter(o => !o.far);
    for (let i = 0; i < near.length && WD.arches.length < 6; i++) for (let j = i + 1; j < near.length && WD.arches.length < 6; j++) {
      const A = near[i], B = near[j], d = Math.hypot(A.x - B.x, A.z - B.z), gap = d - A.R - B.R; if (gap < 120 || gap > 420 || Math.abs(A.T - B.T) > 220) continue;
      const ux = (B.x - A.x) / d, uz = (B.z - A.z) / d, p0 = new THREE.Vector3(A.x + ux * A.R * .82, A.T - 6, A.z + uz * A.R * .82), p1 = new THREE.Vector3(B.x - ux * B.R * .82, B.T - 6, B.z - uz * B.R * .82);
      const ar = wdArch(p0, p1, 70 + gap * .15, 15, '#7d6b58', { hp: 800 }); ar.c = { x: (p0.x + p1.x) / 2, z: (p0.z + p1.z) / 2, y: ar.top.y - 15 - 70 }; WD.arches.push(ar);
    }
    for (let i = 0; i < 160; i++) { const x = r.r(-S, S), z = r.r(-S, S), y = r.r(250, 2200), s = r.r(5, 24), pp = V1.set(x, y, z); if (!wdClear(pp, s * 2 + 20)) continue; wdKit('rock', wdM(x, y, z, s, s * .8, s, r() * 6, r(), r()), '#6f6052'); if (s > 9) wdSph(x, y, z, s * .85); }
    prog(.65); await wdYield();
  },
  clouds(r) {
    const out = wdCloudField(r, { banks: 5, mul: 1.1 });
    for (let i = 0; i < (G.q.detail >= 2 ? 160 : 70); i++) { const s = r.r(250, 520); out.push({ x: r.r(-WD.S * 2.5, WD.S * 2.5), y: s * .5, z: r.r(-WD.S * 2.5, WD.S * 2.5), s, a: .8, rot: r(), r: 0, keep: true, c: [1, 1, 1] }); }
    for (const f of WD.falls) for (let k = 0; k < 4; k++) out.push({ x: f.x + rr(-20, 20), y: f.I.T - Math.min(f.I.T - 40, 600) + rr(0, 80), z: f.z + rr(-20, 20), s: r.r(60, 110), a: .55, rot: r(), rise: 6, rh: 120, keep: true, r: 0, c: [1, 1, 1] });
    return out;
  },
  gates(r) {
    const near = WD.isl.filter(o => !o.far), race = [];
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, rad = WD.S * (.55 + .12 * Math.sin(a * 3)); race.push({ x: Math.sin(a) * rad, z: Math.cos(a) * rad, y: 760 + 300 * Math.sin(a * 2 + 1) }); }
    for (const A of WD.arches) { const a = Math.atan2(A.c.x, A.c.z), rad = Math.hypot(A.c.x, A.c.z); if (rad < WD.S * .3 || A.c.y > 1350) continue; let best = 0; race.forEach((g, i) => { if (Math.abs(Math.atan2(g.x, g.z) - a) < Math.abs(Math.atan2(race[best].x, race[best].z) - a)) best = i; }); race[best] = { x: A.c.x, z: A.c.z, y: A.c.y, arch: 1 }; }
    const pts = WD.arches.map(a => ({ x: a.c.x, z: a.c.z, y: a.c.y })).concat(WD.falls.map(f => ({ x: f.x, z: f.z, y: f.y })), WD.ruins.map(q => ({ x: q.x, z: q.z, y: q.y + 60 })));
    const course = []; let cur = pts.shift(); while (cur && course.length < 26) { course.push(cur); let bi = -1, bd = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.x - cur.x, p.z - cur.z) + Math.abs(p.y - cur.y) * 1.6; if (d < bd) { bd = d; bi = i; } }); cur = bi >= 0 ? pts.splice(bi, 1)[0] : null; }
    return { race, course };
  },
  spawnR: .38,
};

/* ---------- build, step, dispose ---------- */
function wdNew(map, o) {
  const L = WD_LOOK[map.id] || WD_LOOK.pacific, wa = L.az + 2.2;
  return { id: map.id, map, o, menu: !!o.menu, S: map.size / 2, root: null, disp: [], grid: null, water: null, wave: 0, waveK: 1, sea: null, ready: false, tallest: 0,
    cols: [], hash: new Map(), dest: [], breaking: [], smoking: [], smokeT: 0, smokeI: 0, kit: Object.fromEntries(WD_KITS.map(k => [k, []])), km: {}, spin: [], lp: [], ch: [], dirty: new Set(),
    trees: [], thunder: [], sunDir: new THREE.Vector3(0, 1, 0), wdx: Math.cos(wa), wdz: Math.sin(wa), wind: 2, anim: [],
    U: { uT: { value: 0 }, uFogC: { value: new THREE.Color() }, uFogN: { value: 1 }, uFogF: { value: 1e4 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 },
      uCl: { value: new THREE.Color(1, 1, 1) }, uCs: { value: new THREE.Color(.7, .7, .8) }, uDrift: { value: new THREE.Vector2() }, uWd: { value: new THREE.Vector2(Math.cos(wa), Math.sin(wa)) }, uPx: { value: 800 }, uAmp: { value: 0 } } };
}
async function buildWorld(mapId, o = {}) {
  disposeWorld();
  const map = MAPBY[mapId] || MAPS[0], seed = o.seed ?? 1, t0 = performance.now();
  const prog = k => { try { if (o.onProg) o.onProg(k); } catch (e) { /* ignore */ } };
  WD = wdNew(map, o); const W = WD;
  W.root = new THREE.Group(); W.root.name = 'world'; G.scene.add(W.root);
  W.time = WD_TIME[o.time] ? o.time : 'day'; W.weather = WD_WX[o.weather] ? o.weather : 'clear';
  const r = rng(hash32(map.id + ':' + seed)), n = noise2(hash32(map.id) + seed * 7919), B = WD_MAPS[map.id];
  wdSky(); prog(.05); await wdYield(); if (WD !== W) return WORLD;
  W.ready = true;
  await B.build(r, n, prog); if (WD !== W) return WORLD;
  wdKitFinal(); wdLightsFinal(); prog(.75); await wdYield(); if (WD !== W) return WORLD;
  W.cloudQ = G.q.clouds; wdClouds(B.clouds ? B.clouds(r) : wdCloudField(r));
  const gates = B.gates(r); W.rawGates = gates;
  const world = { id: map.id, map, size: map.size, ceil: map.ceil, time: W.time, weather: W.weather, water: W.water, seed, dest: W.dest, lightning: -99, tallest: 0,
    spawns: [], zones: [], raceGates: [], courseGates: [] };
  world.raceGates = wdGateFix(gates.race, true, 45);
  world.courseGates = o.menu ? [] : wdGateFix(gates.course, false, 32);
  world.spawns = wdSpawns(B.spawnR || .36); world.zones = wdZones(B.zoneR || .27);
  prog(.9); await wdYield(); if (WD !== W) return WORLD;
  wdAtmos(); world.tallest = W.tallest; WORLD = world; world.buildMs = W.buildMs = Math.round(performance.now() - t0);
  stepWorld(0, G.cam.position);
  if (typeof VIEW !== 'undefined' && VIEW === 'world') { window.SB_WD = W; window.__gy = groundY; window.__wc = worldCollide; window.__wh = worldHit; window.__bw = buildWorld; window.__dw = disposeWorld; window.__wq = worldQuality; window.__wp = worldProbe; }
  prog(1); return WORLD;
}
function disposeWorld() {
  if (!WD) { WORLD = null; return; }
  const W = WD; WD = null; WORLD = null; W.ready = false;
  if (W.root) { G.scene.remove(W.root); W.root.traverse(o => { if (o.isInstancedMesh) o.dispose && o.dispose(); if (o.geometry && !Object.values(WD_KG || {}).includes(o.geometry)) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); }
  for (const x of W.disp) if (x && x.dispose) x.dispose();
  if (W.envRT) W.envRT.dispose(); if (W.pmrem) W.pmrem.dispose();
  G.scene.environment = null;
}
function stepWorld(dt, cam) {
  const W = WD; if (!W || !W.ready || !W.cloudMesh) return;
  W.U.uT.value = G.t;
  if (G.r) W.U.uPx.value = G.r.domElement.height / (2 * Math.tan(G.cam.fov * DEG / 2));
  W.sky.position.copy(cam); W.sky.updateMatrixWorld();
  if (W.waterMesh) W.waterMesh.position.set(Math.round(cam.x / 25) * 25, W.water, Math.round(cam.z / 25) * 25);
  if (W.seaMesh) W.seaMesh.position.set(Math.round(cam.x / 50) * 50, W.sea, Math.round(cam.z / 50) * 50);
  wdCloudStep(dt, cam); wdWeatherStep(dt, cam); wdDestStep(dt, cam);
  for (const f of W.anim) f(dt, cam);
  if (G.q.shadow) sunFollow(cam);
}
// re-applies quality-dependent parts (called by setQuality)
function worldQuality() {
  const W = WD; if (!W || !W.ready) return;
  for (const t of W.trees) t.im.count = Math.min(t.n, Math.round(t.n * G.q.trees / t.q));
  W.cloudMul = cl(G.q.clouds / (W.cloudQ || 1), .2, 1);
  if (W.waterMesh) { const y = W.water, c = W.waterCol; W.root.remove(W.waterMesh); W.waterMesh = null; wdWater(y, c); }
  W.partKind = null; wdAtmos();
}

/* ---------- gates, spawns, zones ---------- */
function wdClear(p, r) { return !worldCollide(p, r); }
function wdGateOk(q, rad) { return q.y - rad * .6 >= groundY(q.x, q.z) && !worldCollide(q, rad * .8); }
function wdGateFree(p, rad) {
  let k = 0; while (k++ < 200 && p.y - rad * .6 < groundY(p.x, p.z)) p.y += 10;
  if (wdGateOk(p, rad)) return;
  const q = new THREE.Vector3();
  for (let ring = 1; ring <= 14; ring++) for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, d = ring * 30; for (const dy of [0, ring * 12, -ring * 8]) { q.set(p.x + Math.cos(a) * d, p.y + dy, p.z + Math.sin(a) * d); if (wdGateOk(q, rad)) { p.copy(q); return; } } }
  k = 0; while (k++ < 150 && !wdGateOk(p, rad)) p.y += 10;
}
function wdGateFix(pts, loop, rad) {
  const out = pts.map(q => new THREE.Vector3(q.x, q.y ?? (groundY(q.x, q.z) + (q.h ?? 120)), q.z)), q = new THREE.Vector3();
  for (const p of out) wdGateFree(p, rad);
  const segs = loop ? out.length : out.length - 1;
  for (let it = 0; it < 30; it++) {
    let moved = false;
    for (let i = 0; i < segs; i++) {
      const a = out[i], b = out[(i + 1) % out.length], n = Math.ceil(a.distanceTo(b) / 15);
      for (let s = 1; s < n; s++) { q.lerpVectors(a, b, s / n); if (!wdClear(q, 12)) { a.y += 12; b.y += 12; moved = true; break; } }
    }
    if (!moved) break;
  }
  for (const p of out) wdGateFree(p, rad);
  return out.map((p, i) => {
    const nx = loop ? out[(i + 1) % out.length] : out[Math.min(i + 1, out.length - 1)], pv = out[Math.max(0, i - 1)];
    const d = i === out.length - 1 && !loop ? V1.subVectors(p, pv) : V1.subVectors(nx, p);
    return { p, yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), r: rad };
  });
}
function wdSpawns(rk) {
  const out = [], n = 16, R0 = WD.S * 2 * rk, dir = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + .1, rad = R0 * (i % 2 ? 1 : .82), x = Math.sin(a) * rad, z = Math.cos(a) * rad, yaw = Math.atan2(x, z);
    const p = new THREE.Vector3(x, Math.max(500 + (i % 4) * 120, groundY(x, z) + 320), z); dir.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    let k = 0; while (k++ < 60 && (!wdClear(p, 70) || worldProbe(p, dir, 500, 30) >= 0)) p.y += 40;
    out.push({ p, yaw });
  }
  return out;
}
function wdZones(rk) {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 5 * TAU + .6, rad = i === 5 ? WD.S * .12 : WD.S * 2 * rk, x = Math.sin(a) * rad, z = Math.cos(a) * rad;
    const p = new THREE.Vector3(x, groundY(x, z) + 260, z); let k = 0; while (k++ < 60 && !wdClear(p, 140)) p.y += 30;
    out.push(p);
  }
  return out;
}
// shared tree / palm geometry (vertex coloured, merged once)
let WD_TREEG = {};
function wdTreeGeo(kind) {
  if (WD_TREEG[kind]) return WD_TREEG[kind];
  const bl = wdBuild();
  const trunk = wdC('#5b4330');
  if (kind === 'palm') {
    let x = 0; for (let i = 0; i < 3; i++) { const nx = x + .6 + i * .35; bl.add(new THREE.CylinderGeometry(.4 - i * .06, .5 - i * .06, 5.1, 5, 1, true), wdM((x + nx) / 2, i * 5 + 2.55, 0, 1, 1, 1, 0, 0, -Math.atan2(nx - x, 5)), trunk); x = nx; }
    const leaf = wdC('#3f7f2e'); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; bl.add(new THREE.CylinderGeometry(.05, 1.3, 7.5, 3, 1, true).translate(0, 3.75, 0).scale(1, 1, .3), wdM(x, 15, 0, 1, 1, 1, a, 0, 0).multiply(wdM(0, 0, 0, 1, 1, 1, 0, 1.15 + (i % 2) * .3, 0)), leaf); }
  } else if (kind === 'pine') {
    bl.add(new THREE.CylinderGeometry(.35, .5, 4, 5, 1, true).translate(0, 2, 0), new THREE.Matrix4(), trunk);
    const g = wdC('#1d3b2b'), sn = wdC('#e3edf3');
    for (let i = 0; i < 3; i++) bl.add(new THREE.ConeGeometry(4.2 - i * 1.1, 6 - i, 7, 1, true).translate(0, 3 + i * 3.6 + (6 - i) / 2, 0), new THREE.Matrix4(), g, (x, y, z, ny) => { const k = cl((ny - .55) * 3, 0, 1) * (y > 6 ? .75 : .4); return [lp(g.r, sn.r, k), lp(g.g, sn.g, k), lp(g.b, sn.b, k)]; });
  } else {
    bl.add(new THREE.CylinderGeometry(.5, .8, 6, 5, 1).translate(0, 3, 0), new THREE.Matrix4(), trunk);
    const g = wdC(kind === 'shrub' ? '#857c48' : '#3d7a35'); bl.add(new THREE.IcosahedronGeometry(4.6, 0).scale(1, .85, 1).translate(0, 9, 0), new THREE.Matrix4(), g); bl.add(new THREE.IcosahedronGeometry(3.2, 0).translate(2.2, 7.5, 1.5), new THREE.Matrix4(), g);
  }
  WD_TREEG[kind] = bl.geo(); return WD_TREEG[kind];
}
// instanced trees: list of [x,y,z,scale]; sway in the wind
function wdTrees(kind, list, r) {
  if (!list.length) return null;
  const m = wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, flatShading: kind !== 'palm' })), U = WD.U;
  m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float ph = instanceMatrix[3].x * .05 + instanceMatrix[3].z * .07; transformed.x += sin(uT * 1.4 + ph) * position.y * position.y * .0025; transformed.z += cos(uT * 1.1 + ph) * position.y * position.y * .0015;
#endif`); };
  const im = new THREE.InstancedMesh(wdTreeGeo(kind), m, list.length), c = new THREE.Color();
  list.forEach((t, i) => { im.setMatrixAt(i, wdM(t[0], t[1] - .5, t[2], t[3], t[3] * r.r(.85, 1.15), t[3], r() * TAU)); c.setRGB(r.r(.8, 1.1), r.r(.85, 1.1), r.r(.8, 1)); im.setColorAt(i, c); });
  im.frustumCulled = false; im.castShadow = true; im.receiveShadow = true; WD.root.add(im);
  WD.trees.push({ im, n: list.length, q: G.q.trees }); return im;
}
// scatter helper: tries n candidates inside the square [-h,h], keeps those that pass ok(x,z,y,slope)
function wdScatter(r, n, h, ok, cx = 0, cz = 0) {
  const out = [], nv = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const x = cx + r.r(-h, h), z = cz + r.r(-h, h), y = groundY(x, z); wdTerrN(x, z, nv); if (ok(x, z, y, 1 - nv.y)) out.push([x, y, z]); }
  return out;
}
// a world matrix for a part placed in a local frame (position + yaw)
function wdLoc(bx, by, bz, yaw, x, y, z, sx, sy, sz, ry, rx, rz) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return wdM(bx + x * c + z * s, by + y, bz - x * s + z * c, sx, sy, sz, yaw + (ry || 0), rx, rz);
}
function wdLocP(bx, bz, yaw, x, z) { const c = Math.cos(yaw), s = Math.sin(yaw); return [bx + x * c + z * s, bz - x * s + z * c]; }
