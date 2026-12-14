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
/* while the map builds, heights come from the exact height function, so what gets placed (and so the destructible list)
   never depends on the terrain mesh resolution of the quality setting; afterwards from the mesh grid */
function wdTerrY(x, z) { return WD.exact ? WD.exact(x, z) : wdMeshY(x, z); }
function wdMeshY(x, z) {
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
  WD.grid = { A, H }; WD.exact = hf;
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
  const n = Math.ceil(2 * half / cell) + 1, D = new Float32Array(n * n), Y = new Float32Array(n * n); let ny = 0;
  const segD = (x, z) => { let best = 1e9; for (let s = 0; s < pts.length - 1; s++) { const a = pts[s], b = pts[s + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz; let t = l2 ? ((x - a.x) * dx + (z - a.z) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = a.x + dx * t - x, ez = a.z + dz * t - z, d = ex * ex + ez * ez; if (d < best) { best = d; ny = a.y + (b.y - a.y) * t; } } return Math.sqrt(best); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { D[j * n + i] = segD(-half + i * cell, -half + j * cell); Y[j * n + i] = ny; }
  const bil = (A, x, z, far) => { let fx = (x + half) / cell, fz = (z + half) / cell; if (fx < 0 || fz < 0 || fx >= n - 1 || fz >= n - 1) return far; const i = fx | 0, j = fz | 0; fx -= i; fz -= j; const k = j * n + i; return lp(lp(A[k], A[k + 1], fx), lp(A[k + n], A[k + n + 1], fx), fz); };
  const f = (x, z) => bil(D, x, z, 1e5);
  f.y = (x, z) => bil(Y, x, z, 0); f.exact = segD; f.pts = pts; return f;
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
  dawn: { el: 8, zen: '#46689e', hor: '#e9b896', sun: '#ffc79a', sunI: 1.9, sky: '#b0bcd6', gnd: '#6a5a50', hemiI: .62, exp: .98, star: .12, night: .35, cl: '#ffdcc0', cs: '#7d7f98' },
  day: { el: 52, zen: '#3767ad', hor: '#c2d2e0', sun: '#fff0dc', sunI: 2.3, sky: '#d2e0f2', gnd: '#77695a', hemiI: .72, exp: 1, star: 0, night: 0, cl: '#ffffff', cs: '#a9b5c6' },
  dusk: { el: 6, zen: '#2e3368', hor: '#f0965e', sun: '#ff9858', sunI: 1.8, sky: '#8c86b0', gnd: '#5a4238', hemiI: .58, exp: 1.02, star: .25, night: .6, cl: '#ffb98a', cs: '#5c5880' },
  night: { el: 38, zen: '#070c1e', hor: '#212d46', sun: '#a8bce6', sunI: .6, sky: '#46608c', gnd: '#1a1f2c', hemiI: .95, exp: 1.25, star: 1, night: 1, cl: '#5c6b8e', cs: '#222a3e', moon: 1 },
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
  frozen: { az: 2.7, tint: '#c4ccd6', tk: .3, sunK: .62, cb: [900, 2200] },
  desert: { az: 1.9, tint: '#e8cf9e', tk: .45, cb: [1700, 2900] },
  metro: { az: 2.4, tint: '#bdb3a4', tk: .45, cb: [800, 1700] },
  volcano: { az: 2.0, tint: '#c8c0a6', tk: .25, cb: [900, 2100] },
  sky: { az: 2.5, tint: '#c6cfd0', tk: .3, cb: [1050, 2200] },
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
  G.sun.color.copy(wdCD(T.sun)); G.sun.intensity = T.sunI * (X.sunK || 1) * (L.sunK || 1); G.sun.position.copy(WD.sunDir).multiplyScalar(900);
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
  if (WD.beams) { U.uBeam.value = cl((U.uNight.value - .55) / .4, 0, 1) * (1 - X.grey * .4); WD.beams.visible = U.uBeam.value > 0; }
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
    if (al > -4. && al < 360.) { float k = exp(-al / 95.) * smoothstep(-4., 10., al);
      float c = (1. - smoothstep(2. + al * .018, 4.5 + al * .035, la)) * smoothstep(.05, .55, wdN(vWP.xz * .3 - w.zw * uT * 1.5) + .25) * k;
      float arm = (1. - smoothstep(.8 + al * .005, 2. + al * .011, abs(la - al * .34))) * exp(-al / 120.) * .3 * step(14., al) * smoothstep(.2, .6, wdN(vWP.xz * .2 + uT * .3));
      foam = max(foam, max(c, arm)); } }
  foam += smoothstep(.6, 1., vWH) * smoothstep(1.2, 3.2, uAmp) * smoothstep(.45, .75, wdN(vWP.xz * .06 + uT * .2)) * .7;
  foam = clamp(foam, 0., 1.);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.82, .86, .88), foam * .85);
  diffuseColor.a = max(mix(.5, diffuseColor.a, smoothstep(0., 9., dep)), foam); }`;
function wdWater(y, col, shal, rk = 1) {
  WD.water = y; WD.waterCol = col; if (shal) WD.waterShal = shal;
  const flat = G.q.water === 'flat', N = flat ? 16 : Math.round((G.q.detail >= 2 ? 150 : 110) * rk), R = 32000, a = flat ? 1 : .04;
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
  const m = wdOwn(new THREE.MeshStandardMaterial({ color: wdC('#7f9cb0'), roughness: .5, metalness: .05, envMapIntensity: .7 }));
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

/* ---------- the maps: six WWII-era theatres (fictional, unoccupied, no markings) ---------- */
const WD_MAPS = {};
// flats: [{x,z,r,y}] blend terrain to a flat pad (villages, forts); wdEdge raises the terrain toward the map edge
function wdFlat(h, x, z, flats) { for (const f of flats) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > f.r * 1.7 || Math.abs(dz) > f.r * 1.7) continue; const d = Math.sqrt(dx * dx + dz * dz); h = lp(f.y, h, wdS(f.r, f.r * 1.65, d)); } return h; }
function wdEdge(x, z, S) { return wdS(S * 1.05, S * 1.55, Math.max(Math.abs(x), Math.abs(z))); }
const wdHex = c => new THREE.Color(c).getHex();
// smoke columns over fires and wrecks (rising cloud puffs) with a fire glow at the base
function wdPlume(x, y, z, s, o = {}) {
  (WD.plumes || (WD.plumes = [])).push({ x, y, z, s, n: o.n || 9, rh: o.rh || 650, rise: o.rise || 13, c: o.c ?? .32 });
  if (o.fire !== false) wdLight(x, y + 3, z, '#ff7428', s * 1.3, -1);
}
function wdPlumePuffs(r) {
  const out = [];
  for (const p of WD.plumes || []) { const n = Math.max(4, Math.round(p.n * (G.q.detail >= 2 ? 1 : .65))); for (let i = 0; i < n; i++) out.push({ x: p.x + r.r(-5, 5), y: p.y, z: p.z + r.r(-5, 5), s: p.s * r.r(.8, 1.25), a: .82, rot: r(), rise: p.rise * r.r(.8, 1.2), rh: p.rh * r.r(.85, 1.15), keep: true, r: 0, c: [p.c, p.c * .97, p.c * .93] }); }
  return out;
}
/* searchlight beams: one additive mesh, each cone sweeps on its own in the vertex shader; shown at night and dusk */
const WD_BEAM_V = `attribute vec4 bp; uniform float uT; varying float vA, vD;
void main(){ float ph = bp.w, az = ph * 6.283 + sin(uT * .11 + ph * 9.) * 1.2 + uT * .045, el = 1.08 + .3 * sin(uT * .16 + ph * 5.);
  vec3 dir = vec3(cos(el) * sin(az), sin(el), cos(el) * cos(az)), side = normalize(cross(dir, vec3(0., 1., 0.))), up = cross(side, dir);
  vec3 wp = bp.xyz + dir * position.y + side * position.x + up * position.z; vA = 1. - position.y / 2400.;
  vec4 mv = viewMatrix * vec4(wp, 1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
const WD_BEAM_F = `uniform float uVis, uFogF; varying float vA, vD; void main(){ float a = uVis * vA * vA * .2 * (1. - smoothstep(uFogF * .45, uFogF * 1.1, vD)); gl_FragColor = vec4(.86, .9, 1., a); }`;
function wdBeams(list) {
  if (!list.length) return;
  const pos = [], bp = [], seg = 9, L = 2400;
  for (const b of list) for (let s = 0; s < seg; s++) {
    const a0 = s / seg * TAU, a1 = (s + 1) / seg * TAU, q = (a, rad, y) => [Math.cos(a) * rad, y, Math.sin(a) * rad];
    for (const v of [q(a0, 1.4, 0), q(a0, 70, L), q(a1, 1.4, 0), q(a1, 1.4, 0), q(a0, 70, L), q(a1, 70, L)]) { pos.push(...v); bp.push(b.x, b.y, b.z, b.ph); }
  }
  const g = wdOwn(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('bp', new THREE.Float32BufferAttribute(bp, 4));
  const U = WD.U; U.uBeam = U.uBeam || { value: 0 };
  const m = new THREE.Mesh(g, wdOwn(new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uVis: U.uBeam, uFogF: U.uFogF }, vertexShader: WD_BEAM_V, fragmentShader: WD_BEAM_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })));
  m.frustumCulled = false; m.renderOrder = 4; WD.root.add(m); WD.beams = m;
  for (const b of list) wdLight(b.x, b.y + 1, b.z, '#e8f0ff', 9, 0);
}
/* distant flak bursts around the camera (30-fx draws them when it has fxFlak) */
function wdFlakStep(dt, cam) {
  if (typeof fxFlak !== 'function' || !WD.flakK) return;
  const q = WD.flakQ || (WD.flakQ = []);
  for (let i = q.length - 1; i >= 0; i--) if (G.t >= q[i].t) { try { fxFlak(q[i].p, q[i].s); } catch (e) { WD.flakK = 0; } q.splice(i, 1); }
  WD.flakT = (WD.flakT ?? 3) - dt; if (WD.flakT > 0) return;
  WD.flakT = rr(3, 7) / WD.flakK;
  const a = R() * TAU, d = rr(1000, 2600), x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d, y = Math.max(groundY(x, z) + 380, cam.y + rr(-120, 520));
  for (let i = 0, n = ri(3, 6); i < n; i++) q.push({ t: G.t + i * rr(.12, .45), p: new THREE.Vector3(x + rr(-140, 140), y + rr(-60, 110), z + rr(-140, 140)), s: rr(8, 14) });
}

/* ---------- buildings and props (all destructible unless noted) ---------- */
// a house: masonry walls with sash windows, a gable roof with the ridge along the long side; o.shell = bombed-out (no roof, scorched), o.flat = flat roof
function wdHouse(x, z, y, w, d, h, yaw, wc, rc, o = {}) {
  if (d > w) { yaw += PI / 2; const t = w; w = d; d = t; }
  const sh = !!o.shell, rh = o.flat || sh ? 0 : d * .5 * (o.pitch || 1), dd = wdDest('bld', x, y, z, h + rh * .6, Math.max(w, d) / 2, o.hp || 50 + w * d * .05 + h * 2, { col: wdHex(wc) });
  wdKit(o.plain ? 'box' : 'win', wdLoc(x, y - 4, z, yaw, 0, 0, 0, w, h + 4, d), wc, dd);
  if (o.plain) wdKit('box', wdLoc(x, y - .5, z, yaw, w * .2, 0, -d / 2 - .05, 1.4, 2.6, .3), '#2a2220', dd);
  if (rh) wdKit('roof', wdLoc(x, y + h, z, yaw, 0, 0, 0, d * 1.1, rh, w * 1.04, PI / 2), rc, dd);
  else if (!sh) wdKit('box', wdLoc(x, y + h, z, yaw, 0, 0, 0, w + .6, .7, d + .6), rc, dd);
  if (sh) { wdKit('box', wdLoc(x, y + h - .2, z, yaw, w * .3, 0, 0, w * .35, 2.2, d * .9, .1, 0, .25), wc, dd); }
  if (rh && o.chim && w > 8) wdKit('box', wdLoc(x, y + h, z, yaw, w * .32, 0, d * .14, 1.1, rh * .85 + 1.6, 1.2), '#6b4d40', dd);
  wdBox(x, y + (h + rh * .5) / 2 - 1, z, w / 2, (h + rh * .5) / 2 + 1, d / 2, yaw, dd);
  return dd;
}
// a church: nave with roof, apse, transept, and a west tower with a spire (the tower is its own destructible)
function wdChurch(x, z, y, yaw, s, wc, rc, spc) {
  const L = 32 * s, W = 13 * s, H = 12 * s, d = wdDest('bld', x, y, z, H + W * .6, L / 2, 420 * s, { col: wdHex(wc) });
  wdKit('win', wdLoc(x, y - 3, z, yaw, 0, 0, 0, L, H + 3, W), wc, d); wdKit('roof', wdLoc(x, y + H, z, yaw, 0, 0, 0, W * 1.1, W * .72, L * 1.02, PI / 2), rc, d);
  wdKit('cyl', wdLoc(x, y - 3, z, yaw, L / 2, 0, 0, W * .46, H * .85 + 3, W * .46), wc, d); wdKit('cone', wdLoc(x, y + H * .85, z, yaw, L / 2, 0, 0, W * .5, W * .42, W * .5), rc, d);
  wdKit('win', wdLoc(x, y - 3, z, yaw, L * .16, 0, 0, W * .9, H * .95 + 3, W * 2.1), wc, d); wdKit('roof', wdLoc(x, y + H * .95, z, yaw, L * .16, 0, 0, W * .96, W * .66, W * 2.16), rc, d);
  wdBox(x, y + H * .6, z, L / 2 + W * .3, H * .6 + W * .25, W / 2, yaw, d); { const [ax, az] = wdLocP(x, z, yaw, L * .16, 0); wdBox(ax, y + H * .6, az, W * .45, H * .6, W * 1.05, yaw, d); }
  const [tx, tz] = wdLocP(x, z, yaw, -L / 2 - 4 * s, 0), TH = 27 * s, SH = 25 * s, t = wdDest('tower', tx, y, tz, TH + SH, 5 * s, 300 * s, { anim: 'topple', col: wdHex(wc) });
  wdKit('box', wdLoc(tx, y - 3, tz, yaw, 0, 0, 0, 8.5 * s, TH + 3, 8.5 * s), wc, t); wdKit('box', wdLoc(tx, y + TH * .72, tz, yaw, 0, 0, 0, 8.7 * s, 2.2 * s, 8.7 * s), '#2a2826', t);
  wdKit('box', wdLoc(tx, y + TH, tz, yaw, 0, 0, 0, 9.4 * s, 1.1 * s, 9.4 * s), wc, t); wdKit('cone', wdM(tx, y + TH + 1.1 * s, tz, 5.6 * s, SH, 5.6 * s, yaw + PI / 4), spc || rc, t);
  wdBox(tx, y + TH / 2, tz, 4.4 * s, TH / 2, 4.4 * s, yaw, t); wdCyl(tx, tz, y + TH, y + TH + SH, 5.2 * s, .6, t);
  return { d, t, x: tx, z: tz, top: y + TH + SH };
}
// a hangar: walls with a dark door and an arched (half-cylinder) roof
function wdHangar(x, z, y, yaw, w, d, h, col, rc) {
  const ah = w * .3, dd = wdDest('bld', x, y, z, h + ah, Math.max(w, d) / 2, 160 + w * d * .04, { col: wdHex(col) });
  wdKit('box', wdLoc(x, y - 2, z, yaw, 0, 0, 0, w, h + 2, d), col, dd);
  wdKit('cyl', wdLoc(x, y + h, z, yaw, 0, 0, -d / 2, w / 2, d, ah, 0, PI / 2), rc || col, dd);
  wdKit('box', wdLoc(x, y - 1, z, yaw, 0, 0, -d / 2 - .1, w * .78, h * .92 + 1, .4), '#1d1e1f', dd);
  wdBox(x, y + (h + ah * .6) / 2, z, w / 2, (h + ah * .6) / 2, d / 2, yaw, dd);
  return dd;
}
// a Quonset hut: a half-cylinder on the ground
function wdQuonset(x, z, y, yaw, R0, L, col) {
  const dd = wdDest('bld', x, y, z, R0, Math.max(R0, L / 2), 60 + L * 2, { col: wdHex(col) });
  wdKit('cyl', wdLoc(x, y - .3, z, yaw, 0, 0, -L / 2, R0, L, R0 * .95, 0, PI / 2), col, dd);
  wdKit('box', wdLoc(x, y - .3, z, yaw, 0, 0, -L / 2 - .05, R0 * .55, R0 * .7, .3), '#2a2b2c', dd);
  wdBox(x, y + R0 * .4, z, R0 * .9, R0 * .45, L / 2, yaw, dd); return dd;
}
// a fuel or oil tank with a low conical roof (explodes)
function wdTank(x, z, y, rad, h, col) {
  const d = wdDest('tank', x, y, z, h + rad * .25, rad, 70 + rad * 4, { anim: 'tank', boom: true, col: 0x8a8678 });
  wdKit('cyl', wdM(x, y - 2, z, rad, h + 2, rad), col, d); wdKit('cone', wdM(x, y + h, z, rad * 1.02, rad * .28, rad * 1.02), col, d);
  wdCyl(x, z, y - 2, y + h + rad * .25, rad, rad, d); return d;
}
// a water tower: four legs, a tank and a cone roof
function wdWTower(x, z, y, h, col, rc) {
  const d = wdDest('tower', x, y, z, h + 11, 6, 150, { anim: 'topple', col: wdHex(col) });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wdKit('box', wdM(x + a * 3.6, y - 1, z + b * 3.6, .7, h + 1, .7, 0, b * .05, -a * .05), '#3f3c38', d);
  wdKit('box', wdM(x, y + h * .45, z, 7.6, .4, .4), '#3f3c38', d); wdKit('box', wdM(x, y + h * .45, z, .4, .4, 7.6), '#3f3c38', d);
  wdKit('cyl', wdM(x, y + h, z, 5.6, 7, 5.6), col, d); wdKit('cone', wdM(x, y + h + 7, z, 6, 3.4, 6), rc || col, d);
  wdCyl(x, z, y, y + h + 10, 6, 6, d); return d;
}
// a brick factory chimney
function wdChimney(x, z, y, r0, h, col) {
  const d = wdDest('tower', x, y, z, h, r0, 120 + h * 2, { anim: 'topple', col: wdHex(col) });
  wdKit('cyl', wdM(x, y - 2, z, r0 * 1.25, 8, r0 * 1.25), col, d); wdKit('cyl', wdM(x, y, z, r0, h, r0), col, d); wdKit('cyl', wdM(x, y + h - 3, z, r0 * 1.14, 3, r0 * 1.14), '#2b2420', d);
  wdCyl(x, z, y, y + h, r0 + .6, r0 + .6, d); return d;
}
// a tall lattice mast (radio or early-warning radar): four leaning legs, braces, cross-arms at the top
function wdLattice(x, z, y, h, col, o = {}) {
  const d = wdDest('tower', x, y, z, h, 6, o.hp || 200, { anim: 'topple', col: wdHex(col) }), b = o.base || 9, lean = Math.atan2(b * .4, h);
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wdKit('box', wdM(x + a * b / 2, y - 1, z + c * b / 2, .55, h + 1, .55, 0, -c * lean, a * lean), col, d);
  for (let yy = 12; yy < h - 4; yy += 13) { const bw = b / 2 * (1 - yy / h * .8); for (const s of [-1, 1]) { wdKit('box', wdM(x, y + yy, z + s * bw, bw * 2, .35, .35), col, d); wdKit('box', wdM(x + s * bw, y + yy, z, .35, .35, bw * 2), col, d); } }
  if (o.arms) for (let k = 0; k < 3; k++) wdKit('box', wdM(x, y + h * (.55 + k * .18), z, o.arms, .5, 1.2), col, d);
  wdLight(x, y + h + 1, z, '#ff3a2a', 8, .45, d);
  wdCyl(x, z, y, y + h, b * .55, b * .15, d); return d;
}
// a tower windmill with four sails turning into the wind
function wdWindmill(x, z, y, yaw, col) {
  const d = wdDest('tower', x, y, z, 30, 6, 160, { anim: 'topple', col: wdHex(col || '#d8d2c4') });
  wdKit('cyl', wdM(x, y - 2, z, 4.6, 17, 4.6), col || '#d8d2c4', d); wdKit('cone', wdM(x, y + 15, z, 5, 6, 5), '#4a3a30', d);
  wdKit('box', wdLoc(x, y + 1.5, z, yaw, 0, 0, -4.4, 1.6, 2.6, .4), '#2b2622', d);
  const hub = wdLoc(x, y + 16.5, z, yaw, 0, 0, -5.4, 1, 1, 1);
  for (let b = 0; b < 4; b++) { const bi = wdKit('box', hub.clone(), '#e2dccd', d); wdSpin('box', bi, hub, wdM(0, 0, 0, 2.6, 13, .25, 0, 0, b * PI / 2), V1.set(0, 0, 1), .55 + R() * .2, d); }
  wdCyl(x, z, y, y + 21, 5, 5, d); return d;
}
// a barrage balloon on its cable (shot down, it falls with the cable)
function wdBalloon(x, z, gy, alt, col) {
  const y = gy + alt, yaw = Math.atan2(-WD.wdx, -WD.wdz), d = wdDest('prop', x, y - 6, z, 14, 10, 45, { anim: 'fall', fall: alt - 6, col: 0xa8ac9e, rub: false });
  wdKit('sph', wdLoc(x, y, z, yaw, 0, 0, 0, 5.6, 5.6, 13), col || '#a9ad9f', d);
  for (const a of [0, 2.1, -2.1]) wdKit('sph', wdLoc(x, y, z, yaw, Math.sin(a) * 4.2, Math.cos(a) * 4.2, 10, 1, 2.6, 4.5, 0, 0, -a), col || '#a9ad9f', d);
  wdKit('cyl', wdM(x, gy, z, .2, alt - 4, .2), '#2c2c2c', d);
  wdKit('box', wdM(x, gy - .5, z, 2.6, 2.4, 5), '#4c5240', d);
  wdSph(x, y, z, 10, d); return d;
}
// a concrete bunker with a firing slit (and an optional gun barrel)
function wdBunker(x, z, y, yaw, w, dp, h, col, gun) {
  const dd = wdDest('bld', x, y, z, h, Math.max(w, dp) / 2, 140 + w * dp, { col: wdHex(col) });
  wdKit('box', wdLoc(x, y - 3, z, yaw, 0, 0, 0, w, h + 3, dp), col, dd); wdKit('box', wdLoc(x, y + h, z, yaw, 0, 0, -dp * .05, w * 1.12, .9, dp * 1.15), col, dd);
  wdKit('box', wdLoc(x, y + h * .42, z, yaw, 0, 0, -dp / 2 - .05, w * .62, h * .2, .3), '#0e0f10', dd);
  if (gun) wdKit('cyl', wdLoc(x, y + h * .5, z, yaw, 0, 0, -dp / 2 + 1, gun * .05, gun, gun * .05, 0, -PI / 2), '#33352f', dd);
  wdBox(x, y + h / 2, z, w / 2, h / 2 + .5, dp / 2, yaw, dd); return dd;
}
// a round concrete pillbox
function wdPillbox(x, z, y, col) {
  const d = wdDest('bld', x, y, z, 3, 4, 90, { col: wdHex(col) });
  wdKit('cyl', wdM(x, y - 2, z, 4, 4.6, 4), col, d); wdKit('cyl', wdM(x, y + 1.2, z, 4.06, .45, 4.06), '#121314', d); wdKit('cyl', wdM(x, y + 2.6, z, 4.5, .6, 4.5), col, d);
  wdCyl(x, z, y - 2, y + 3.2, 4.4, 4.4, d); return d;
}
// a burned-out vehicle hulk: 'tank' or 'truck'
function wdHulk(x, z, y, yaw, kind, r) {
  const c = r.pick(['#2c2824', '#3a322a', '#463b30']), d = wdDest('prop', x, y, z, 3, 4, 50, { anim: 'prop', col: 0x2c2824 });
  if (kind === 'tank') { wdKit('box', wdLoc(x, y - .4, z, yaw, 0, 0, 0, 3.5, 2.1, 6.6), c, d); wdKit('box', wdLoc(x, y + 1.7, z, yaw, 0, 0, .4, 2.3, 1.1, 2.9, r.r(-.6, .6)), c, d); wdKit('cyl', wdLoc(x, y + 2.2, z, yaw, 0, 0, -.8, .13, 4.2, .13, r.r(-.6, .6), -PI / 2 + .1), c, d); }
  else { wdKit('box', wdLoc(x, y - .3, z, yaw, 0, 0, -2.6, 2.3, 2.6, 2), c, d); wdKit('box', wdLoc(x, y - .1, z, yaw, 0, 0, 1.2, 2.4, 1.3, 5, 0, .05, .15), c, d); }
  wdBox(x, y + 1, z, 2, 1.5, 3.4, yaw, d); return d;
}
// a parked, unmarked piston aircraft (fuselage, wing, tailplane, fin)
function wdPlane(x, z, y, yaw, col, d) {
  wdKit('cyl', wdLoc(x, y + 1.6, z, yaw, 0, 0, -4.6, .62, 9.6, .62, 0, PI / 2), col, d); wdKit('cone', wdLoc(x, y + 1.6, z, yaw, 0, 0, 5, .62, 2.6, .62, 0, PI / 2), col, d);
  wdKit('box', wdLoc(x, y + 1.25, z, yaw, 0, 0, -1.6, 12, .22, 2.2), col, d); wdKit('box', wdLoc(x, y + 1.7, z, yaw, 0, 0, 6.6, 4.2, .15, 1.2), col, d); wdKit('box', wdLoc(x, y + 1.7, z, yaw, 0, 0, 6.8, .15, 1.9, 1.3), col, d);
}
/* ---------- static (merged, not destructible) props ---------- */
function wdSB(b, k, m, col) { b.add(wdKitGeo()[k], m, typeof col === 'string' ? wdC(col) : col); }
function wdPier(b, x, z, y, yaw, len, w) {
  wdSB(b, 'box', wdLoc(x, y, z, yaw, 0, 0, -len / 2, w, .7, len), '#6d5a45');
  for (let s = 0; s <= len; s += 7) for (const sx of [-1, 1]) wdSB(b, 'cyl', wdLoc(x, y - 9, z, yaw, sx * (w / 2 - .4), 0, -s, .35, 9.4, .35), '#4b3e31');
}
// sandbag / earth revetment: a U of low walls open toward local -z
function wdRevet(b, x, z, y, yaw, w, d, col) {
  wdSB(b, 'box', wdLoc(x, y - 1, z, yaw, 0, 0, d / 2, w, 3.4, 3), col); for (const s of [-1, 1]) wdSB(b, 'box', wdLoc(x, y - 1, z, yaw, s * w / 2, 0, 0, 3, 3.2, d), col);
}
// a ship hull from an outline (bow toward local -z): boot-topping, two-tone grey, deck; returns the local placer
function wdHull(b, x, z, yaw, L, B, fb, draft, o = {}) {
  const h = L / 2, ol = o.sharp ? [[0, -h], [B * .2, -h * .82], [B * .44, -h * .5], [B * .5, -h * .1], [B * .5, h * .55], [B * .4, h * .86], [B * .22, h]] : [[0, -h], [B * .3, -h * .8], [B * .48, -h * .45], [B * .5, h * .5], [B * .44, h * .85], [B * .3, h]];
  const pts = ol.concat(ol.slice(1).reverse().map(p => [-p[0], p[1]])).map(p => new THREE.Vector2(p[0], p[1]));
  const sh = new THREE.Shape(pts), dep = fb + draft, hull = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false }).rotateX(-PI / 2).translate(0, -draft, 0);
  const base = wdM(x, 0, z, 1, 1, 1, yaw), lo = wdC(o.lo || '#3e4954'), hi = wdC(o.hi || '#7b858c'), bt = wdC('#1d1f21'), red = wdC('#5b2a24');
  b.add(hull, base, hi, (wx, wy) => { const c = wy < .3 ? red : wy < 1.4 ? bt : wy < fb * .55 ? lo : hi; return [c.r, c.g, c.b]; });
  if (o.deck !== false) b.add(new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, fb + .05, 0), base, wdC(o.dc || '#55595b'));
  wdBox(x, (fb - draft) / 2, z, B / 2, (fb + draft) / 2, h, yaw);
  return (lx, ly, lz, sx, sy, sz, ry, rx, rz) => wdLoc(x, 0, z, yaw, lx, ly, lz, sx, sy, sz, ry, rx, rz);
}
// a gun turret with barrels (part of destructible d)
function wdTurret(L, d, lx, y, lz, s, nb, col, back) {
  const f = back ? -1 : 1; wdKit('box', L(lx, y, lz, 7 * s, 3 * s, 9 * s), col, d); wdKit('cyl', L(lx, y - 1, lz, 4.2 * s, 1.2 * s, 4.2 * s), col, d);
  for (let i = 0; i < nb; i++) wdKit('cyl', L(lx + (i - (nb - 1) / 2) * 1.8 * s, y + 1.5 * s, lz - f * 3 * s, .32 * s, 11 * s, .32 * s, 0, -f * PI / 2 + f * .05), '#4a5056', d);
}
function wdStern(x, z, yaw, back) { const [sx, sz] = wdLocP(x, z, yaw, 0, back); return { x: sx, z: sz, yaw, cx: x, cz: z }; }
/* ships: 'carrier', 'battleship', 'destroyer', 'cargo', 'lcraft' (beached landing craft); bow toward local -z */
function wdShip(sb, db, x, z, yaw, kind, r) {
  const grey = '#7d878e', dk = '#5d666d';
  if (kind === 'carrier') {
    const L = wdHull(sb, x, z, yaw, 250, 28, 14, 8, { deck: false }), FD = 21;
    wdSB(sb, 'box', L(0, 14, 6, 27, FD - 14, 196), '#6f7980');
    const dg = new THREE.PlaneGeometry(34, 262).rotateX(-PI / 2).translate(0, FD + .2, 0); db.add(dg, wdM(x, 0, z, 1, 1, 1, yaw), new THREE.Color(1, 1, 1));
    wdBox(x, (FD - 8) / 2, z, 17, (FD + 8) / 2, 131, yaw);
    const [ix, iz] = wdLocP(x, z, yaw, 15, -10), d = wdDest('bld', ix, FD, iz, 34, 18, 520, { anim: 'ship', col: wdHex(grey) });
    wdKit('box', L(15, FD, -10, 7, 12, 34), grey, d); wdKit('box', L(15, FD + 12, -14, 6, 6, 20), grey, d); wdKit('box', L(15, FD + 18, -16, 5, 3, 10), dk, d);
    wdKit('box', L(15, FD + 12, 2, 6, 10, 9, 0, -.08), '#555d63', d); wdKit('box', L(15, FD + 22, 3.5, 6.4, 1, 9.4), '#2a2c2e', d);
    wdKit('cyl', L(15, FD + 21, -16, .6, 14, .6), '#6a7278', d); const ri = wdKit('box', L(15, FD + 33, -16, 1, 1, 1), '#9aa0a4', d); wdSpin('box', ri, L(15, FD + 33, -16, 1, 1, 1), wdM(0, 0, 0, 7, 2.4, .5), V1.set(0, 1, 0), 1.3, d);
    wdBox(ix, FD + 12, iz, 4.5, 12, 17, yaw, d);
    const pd = wdDest('prop', x, FD, z, 3, 60, 260, { anim: 'prop', col: 0x6c7a80 }), pc = r.pick(['#5e6e78', '#6b7550', '#55606a']);
    for (let i = 0; i < 9; i++) wdPlane(...wdLocP(x, z, yaw, (i % 3 - 1) * 9.5, 70 + Math.floor(i / 3) * 16), FD + .2, yaw, pc, pd);
    { const [lx, lz] = wdLocP(x, z, yaw, 15, -16); wdLight(lx, FD + 35, lz, '#ff3030', 7, .3, d); }
    return wdStern(x, z, yaw, 128);
  }
  if (kind === 'battleship') {
    const L = wdHull(sb, x, z, yaw, 230, 32, 10, 9, { sharp: 1, dc: '#7a6a52' }), [sx, sz] = wdLocP(x, z, yaw, 0, -6), d = wdDest('bld', sx, 10, sz, 46, 30, 700, { anim: 'ship', col: wdHex(grey) });
    wdKit('box', L(0, 10, -8, 18, 7, 48), grey, d); wdKit('box', L(0, 17, -16, 12, 7, 20), grey, d); wdKit('box', L(0, 24, -20, 8, 9, 10), grey, d); wdKit('box', L(0, 33, -21, 6, 3, 6), dk, d);
    wdKit('cyl', L(0, 36, -21, .7, 16, .7), dk, d); wdKit('box', L(0, 44, -21, 10, .5, .5), dk, d);
    for (const lz of [2, 18]) wdKit('cyl', L(0, 17, lz, 3.4, 13, 3.4), '#6a7379', d);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) wdKit('box', L(s * 11.5, 10, -24 + i * 13, 3.2, 2.4, 3.6), dk, d);
    wdBox(sx, 26, sz, 9, 16, 26, yaw, d);
    for (const [lz, y, back] of [[-70, 10, 0], [-50, 13, 0], [54, 13, 1], [74, 10, 1]]) { const [tx, tz] = wdLocP(x, z, yaw, 0, lz), t = wdDest('prop', tx, y, tz, 5, 7, 160, { anim: 'prop', col: wdHex(grey) }); wdTurret(L, t, 0, y, lz, 1.25, 3, grey, back); wdBox(tx, y + 2, tz, 6, 2.5, 6, yaw, t); }
    return wdStern(x, z, yaw, 112);
  }
  if (kind === 'destroyer') {
    const L = wdHull(sb, x, z, yaw, 108, 11, 5, 3.5, { sharp: 1 }), [sx, sz] = wdLocP(x, z, yaw, 0, -6), d = wdDest('bld', sx, 5, sz, 16, 10, 220, { anim: 'ship', col: wdHex(grey) });
    wdKit('box', L(0, 5, -16, 7, 6, 12), grey, d); wdKit('box', L(0, 11, -18, 5, 3, 6), dk, d); wdKit('cyl', L(0, 11, -12, .4, 13, .4), dk, d);
    for (const lz of [-4, 8]) wdKit('cyl', L(0, 5, lz, 1.7, 8, 1.9), '#687076', d);
    wdKit('box', L(0, 5, 20, 3, 1.6, 9), dk, d);
    wdBox(sx, 9, sz, 4, 5, 22, yaw, d);
    for (const [lz, back] of [[-36, 0], [-28, 0], [32, 1], [42, 1]]) wdTurret(L, d, 0, 5, lz, .55, 1, grey, back);
    return wdStern(x, z, yaw, 53);
  }
  if (kind === 'cargo') {
    const hc = r.pick(['#6f6a62', '#5d6166', '#73685a']), L = wdHull(sb, x, z, yaw, 134, 17, 8, 6, { lo: '#3a3734', hi: hc, dc: '#5e5245' }), d = wdDest('bld', x, 8, z, 14, 20, 300, { anim: 'ship', col: wdHex(hc) });
    wdKit('box', L(0, 8, 4, 14, 6, 18), '#d8d2c2', d); wdKit('box', L(0, 14, 0, 10, 3.5, 8), '#d8d2c2', d); wdKit('cyl', L(0, 14, 9, 2, 8, 2), '#2b2b2b', d);
    wdKit('box', L(0, 8, -60, 14, 3, 12), hc, d); wdKit('box', L(0, 8, 58, 14, 4, 16), hc, d);
    for (const lz of [-40, -24, 26, 42]) { wdKit('box', L(0, 8, lz, 9, 1.2, 10), '#3d3934', d); }
    for (const lz of [-32, 34]) { wdKit('cyl', L(0, 8, lz, .45, 14, .45), '#3d3934', d); wdKit('cyl', L(0, 12, lz, .22, 12, .22, 0, (lz < 0 ? 1 : -1) * 1.1), '#3d3934', d); }
    wdBox(x, 15, z, 7, 7, 10, yaw, d);
    return wdStern(x, z, yaw, 66);
  }
  /* beached landing craft hulk: box hull, lowered ramp */
  const c = r.pick(['#4a4f45', '#55584c', '#3f443d']), y = groundY(x, z) - .8, d = wdDest('prop', x, y, z, 3, 6, 60, { anim: 'prop', col: wdHex(c) }), tilt = r.r(-.12, .12);
  wdKit('box', wdLoc(x, y, z, yaw, 0, 0, 0, 3.4, 2.2, 11, 0, .04, tilt), c, d); wdKit('box', wdLoc(x, y, z, yaw, 0, 0, -6, 3.2, .3, 2.6, 0, .5, tilt), c, d);
  wdKit('box', wdLoc(x, y + 2.2, z, yaw, 0, 0, 4.4, 2, 1.2, 1.6), '#2f322d', d); wdBox(x, y + 1, z, 1.8, 1.6, 5.6, yaw, d); return null;
}
// planked wooden flight deck with markings (no numbers or insignia)
function wdDeckTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'), r = rng(5);
  x.fillStyle = '#6f6150'; x.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 128; i += 2) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,240,210'},${r() * .07})`; x.fillRect(i, 0, 2, 512); }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${r() * .09})`; x.fillRect(r() * 128, r() * 512, 2, 4 + r() * 18); }
  x.fillStyle = 'rgba(30,25,20,.35)'; for (let k = 0; k < 6; k++) x.fillRect(r.r(30, 90), r.r(20, 490), r.r(6, 14), r.r(10, 30));
  x.strokeStyle = 'rgba(235,232,220,.85)'; x.lineWidth = 1.6; x.setLineDash([9, 7]); x.beginPath(); x.moveTo(64, 10); x.lineTo(64, 500); x.stroke();
  x.setLineDash([]); x.lineWidth = 1.2; x.strokeRect(4, 4, 120, 504);
  x.strokeStyle = 'rgba(60,55,50,.9)'; x.lineWidth = 1.5; for (const y of [120, 250, 380]) x.strokeRect(46, y, 36, 34);
  x.fillStyle = 'rgba(235,232,220,.8)'; for (let i = 0; i < 6; i++) x.fillRect(8 + i * 19.5, 470, 10, 26);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return wdOwn(t);
}
// common ground-map painters
function wdFields(gm, r, n, ok, o = {}) {
  /* patchwork: jittered grid of fields, each a slightly rotated quad of its own crop colour, hedgerows drawn as dark lines */
  const E = gm.E * (o.k || .95), cell = o.cell || 150, cols = o.cols || ['#7f9a4e', '#6c8a3f', '#a19a5c', '#b8a868', '#5e7d38', '#8a8048', '#94a35a', '#6e6a3e'], hedges = [];
  const ang = o.ang || .3, ca = Math.cos(ang), sa = Math.sin(ang);
  for (let i = -E; i < E; i += cell) for (let j = -E; j < E; j += cell) {
    const w = cell * r.r(.8, 1.35), d = cell * r.r(.7, 1.1), cx = (i + w / 2) * ca + (j + d / 2) * sa, cz = -(i + w / 2) * sa + (j + d / 2) * ca;
    if (!ok(cx, cz)) continue; const yaw = ang + r.r(-.12, .12), col = r.pick(cols);
    gm.style(col, o.a || .72).rect(cx, cz, w / 2, d / 2, yaw);
    hedges.push([cx, cz, w / 2, d / 2, yaw]);
  }
  gm.style(o.hedge || '#3b4a26', o.ha || .85);
  for (const [cx, cz, hw, hd, yaw] of hedges) { const c0 = Math.cos(yaw), s0 = Math.sin(yaw), P = (a, b) => [cx + a * hw * c0 + b * hd * s0, cz - a * hw * s0 + b * hd * c0]; gm.line([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), P(-1, -1)], o.hw || 5); }
  return hedges;
}
function wdLane(r, a, b, wig) { const pts = [], n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 160)); for (let i = 0; i <= n; i++) { const t = i / n; pts.push([lp(a[0], b[0], t) + (i && i < n ? r.r(-wig, wig) : 0), lp(a[1], b[1], t) + (i && i < n ? r.r(-wig, wig) : 0)]); } return pts; }

/* Pacific Fleet: open ocean, a carrier task force and a convoy under way, coral atolls with lagoons, an island base with piers,
   Quonset huts, a seaplane ramp and a coral airstrip, jungle-covered high islands */
WD_MAPS.pacific = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('pacific-trees'));
    const atolls = [{ x: -1000, z: 850, R: 640, w: 62, k: 1.3, base: 0 }, { x: 1450, z: -1350, R: 400, w: 52, k: 4.1 }, { x: -1950, z: -1500, R: 300, w: 44, k: 7.7 }];
    const highs = [{ x: 1950, z: 950, r: 520, h: 410, k: 2.2 }, { x: -2350, z: -150, r: 400, h: 260, k: 5.5 }, { x: 250, z: -2250, r: 330, h: 190, k: 8.1 }, { x: -300, z: 2250, r: 250, h: 140, k: 3.3 }];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r.r(-.2, .2), d = r.r(3600, 6200); highs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.r(500, 1200), h: r.r(250, 700), k: i * 1.7 }); }
    const cays = []; for (let i = 0; i < 7; i++) cays.push({ x: r.r(-2200, 2200), z: r.r(-2200, 2200), r: r.r(40, 90) });
    const A0 = atolls[0], strip = { x: A0.x + A0.R, z: A0.z, yaw: 0, hw: 40, hl: 470 };
    WD.atolls = atolls; WD.highs = highs; WD.strip = strip;
    const ringW = (A, x, z) => { const ang = Math.atan2(z - A.z, x - A.x); let w = A.w * (.75 + .55 * n(x / 260 + A.k, z / 260)); if (A.base === 0) w *= 1 + 3 * Math.exp(-(ang * ang) / .06); return w; };
    const hf = (x, z) => {
      let h = -50 + 14 * n.fbm(x / 1500, z / 1500, 3);
      for (const A of atolls) {
        const dx = x - A.x, dz = z - A.z; if (Math.abs(dx) > A.R + 500 || Math.abs(dz) > A.R + 500) continue;
        const d = Math.sqrt(dx * dx + dz * dz), w = ringW(A, x, z), e = Math.abs(d - A.R) / w;
        let v = d < A.R ? lp(-9 + 2 * n(x / 90, z / 90), -2.5, wdS(1.9, .7, e)) : lp(-50, -2.5, wdS(5, 1.1, e));
        const gap = n(x / 230 + A.k * 3, z / 230) + (A.base === 0 && Math.abs(Math.atan2(dz, dx)) < .5 ? 1 : 0);
        if (e < 1.05 && gap > -.18) v = Math.max(v, lp(-1, 2.2 + 3.4 * wdS(.9, .15, e) * wdS(-.18, .1, gap), wdS(1.05, .8, e)));
        if (v > h) h = v;
      }
      for (const C of cays) { const d = Math.hypot(x - C.x, z - C.z); if (d < C.r * 4) h = Math.max(h, lp(-30, 3.2, wdS(C.r * 3.5, C.r * .7, d))); }
      for (const I of highs) {
        const dx = x - I.x, dz = z - I.z; if (Math.abs(dx) > I.r * 1.75 || Math.abs(dz) > I.r * 1.75) continue;
        const d = Math.sqrt(dx * dx + dz * dz) / (I.r * (1 + .22 * n(x / 380 + I.k, z / 380))); if (d > 1.5) continue;
        const v = lp(-40, 2, wdS(1.45, 1, d)) + I.h * Math.pow(wdS(.97, .1, d), 1.4) * (.6 + .55 * n.ridge(x / 700 + I.k, z / 700, 4));
        if (v > h) h = v;
      }
      { const dx = x - strip.x, dz = z - strip.z, ex = Math.abs(dx) - strip.hw, ez = Math.abs(dz) - strip.hl, o = Math.max(ex, ez); if (o < 60) h = lp(2.6, Math.max(h, -1), wdS(0, 60, o)); }
      return h;
    };
    const P = wdPal({ deep: '#103d52', mid: '#1f6676', lag: '#d8cea5', wet: '#bdb08a', sand: '#e8ddb6', grass: '#5a8a33', jung: '#2c5a22', hi: '#4a5c38', rock: '#5d5246' });
    const cf = (x, z, h, sl, o) => {
      if (h < -3) { wdLerp(o, P.deep, P.mid, wdS(-46, -14, h)); wdLerpO(o, P.lag, wdS(-14, -3, h)); }
      else if (h < 3.4) wdLerp(o, P.wet, P.sand, wdS(-1, 2.2, h));
      else { wdLerp(o, P.grass, P.jung, cl(.5 + n(x / 240, z / 240) * 1.3, 0, 1)); wdLerpO(o, P.sand, 1 - wdS(3.4, 5.2 + 2 * n(x / 60, z / 60), h)); wdLerpO(o, P.hi, wdS(240, 420, h)); }
      wdLerpO(o, P.rock, wdS(.3, .55, sl));
    };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#5d5246', ra: .42, rb: .64, strata: .4 });
    prog(.3); await wdYield();
    wdWater(0, '#0b4560', '#29a39c'); WD.waveK = 1.2; wdDepthBake(S * 1.35);
    // ground map: coral airstrip, taxiway, base roads and pads
    const gm = wdGM(S * 1.1, '#e6dcb4');
    gm.style('#d9d4c4', .95).rect(strip.x, strip.z, strip.hw - 6, strip.hl - 10, 0);
    gm.style('#b8b2a2', .6).line([[strip.x, strip.z - strip.hl + 30], [strip.x, strip.z + strip.hl - 30]], 1.2, [14, 12]);
    gm.style('#cfc9b6', .9).line([[strip.x - 30, strip.z - 300], [strip.x - 70, strip.z - 300], [strip.x - 90, strip.z + 120]], 18);
    const bx = strip.x - 140, bz = strip.z; WD.base = { x: bx, z: bz };
    gm.style('#cbc4ae', .85).rect(strip.x - 70, strip.z, 26, 70, 0).rect(bx + 15, bz + 95, 40, 90, 0).rect(strip.x + 75, strip.z - 40, 40, 100, 0);
    gm.style('#cfc9b6', .8).line([[strip.x - 60, strip.z - 330], [strip.x - 60, strip.z + 200], [bx, bz + 200]], 9);
    gm.done();
    // palms (not on the strip, roads or pads)
    const palms = [];
    for (const A of atolls) palms.push(...wdScatter(rt, Math.round(A.R * 9 * G.q.trees), A.R * 1.15, (x, z, y, sl) => y > 2.4 && y < 40 && wdGMw(x, z) < .2, A.x, A.z));
    for (const C of cays) palms.push(...wdScatter(rt, Math.round(30 * G.q.trees), C.r, (x, z, y) => y > 2, C.x, C.z));
    for (const I of highs.slice(0, 4)) palms.push(...wdScatter(rt, Math.round(I.r * I.r / 300 * G.q.trees), I.r * 1.1, (x, z, y, sl) => y > 3 && y < 160 && sl < .35 && n(x / 120, z / 120) > -.3, I.x, I.z));
    wdTrees('palm', palms.slice(0, Math.round(1450 * G.q.trees)).map(p => [p[0], p[1], p[2], rt.r(1.1, 1.8)]), rt);
    prog(.45); await wdYield();
    // the fleet
    const sb = wdBuild(), db = wdBuild(), wakes = [], ok = (x, z, rad) => { for (let a = 0; a < TAU; a += .8) if (wdTerrY(x + Math.cos(a) * rad, z + Math.sin(a) * rad) > -14) return false; return wdTerrY(x, z) < -14; };
    const C = { x: 420, z: 120, yaw: .55 }; WD.carrier = C;
    const put = (lx, lz, kind, dy) => { const [x, z] = wdLocP(C.x, C.z, C.yaw, lx, lz); if (!ok(x, z, 80)) return null; const w = wdShip(sb, db, x, z, C.yaw + (dy || 0), kind, r); if (w) wakes.push(w); return { x, z }; };
    put(0, 0, 'carrier');
    WD.fleet = [put(-330, -160, 'battleship'), put(320, 260, 'battleship', .02), put(-60, -560, 'destroyer'), put(-480, 380, 'destroyer', -.03), put(460, -420, 'destroyer', .04), put(140, 640, 'destroyer')].filter(Boolean);
    const cv = { x: -300, z: -950, yaw: -.25 }; WD.convoy = []; WD.cv = cv;
    for (let i = 0; i < 4; i++) for (const col of [-1, 1]) { if (i === 3 && col > 0) continue; const [x, z] = wdLocP(cv.x, cv.z, cv.yaw, col * 120, -i * 320 + 300); if (!ok(x, z, 70)) continue; const w = wdShip(sb, db, x, z, cv.yaw, 'cargo', r); wakes.push(w); WD.convoy.push({ x, z }); }
    for (const lx of [-280, 280]) { const [x, z] = wdLocP(cv.x, cv.z, cv.yaw, lx, -200); if (ok(x, z, 60)) wakes.push(wdShip(sb, db, x, z, cv.yaw + (lx < 0 ? .05 : -.05), 'destroyer', r)); }
    wdWakes(wakes.filter(w => w).sort((a, b) => Math.hypot(a.x - C.x, a.z - C.z) - Math.hypot(b.x - C.x, b.z - C.z)));
    WD.wakes = wakes.filter(w => w);
    // island base: Quonset huts, hangars, piers into the lagoon, seaplane ramp, tank farm, water tower, radio masts, revetments
    { const y = 2.6, hutC = ['#6c7058', '#767a62', '#5f6450'], sx = strip.x, sz = strip.z;
      for (let i = 0; i < 10; i++) wdQuonset(i % 2 ? sx - 118 : sx - 150, sz + 30 + Math.floor(i / 2) * 30, y, PI / 2 + r.r(-.03, .03), 5.5, 22, r.pick(hutC));
      wdHangar(sx - 70, sz - 40, y, -PI / 2, 46, 40, 9, '#767a6c', '#6a6e62'); wdHangar(sx - 70, sz + 40, y, -PI / 2, 46, 40, 9, '#6f7366', '#62665a');
      for (let i = 0; i < 4; i++) wdTank(sx + 62 + (i % 2) * 22, sz - 90 + Math.floor(i / 2) * 22, y, 8, 9, '#8d8a7c');
      wdWTower(sx + 70, sz + 60, y, 18, '#7a7468', '#5c574e');
      wdLattice(sx + 100, sz + 140, y, 62, '#5a5a56', { base: 6 }); wdLattice(sx + 85, sz - 170, y, 48, '#5a5a56', { base: 5 });
      for (let i = 0; i < 5; i++) wdRevet(sb, sx - 64, sz - 120 - i * 46, y, -PI / 2, 26, 22, '#b9ae8c');
      const pd = wdDest('prop', sx - 64, y, sz - 210, 3, 110, 200, { anim: 'prop', col: 0x60685a });
      for (let i = 0; i < 4; i++) wdPlane(sx - 64, sz - 120 - i * 46, y, -PI / 2, '#5c6656', pd);
      for (let i = 0; i < 3; i++) wdPier(sb, sx - 175, sz + 20 + i * 60, 1.6, PI / 2, 100 + i * 25, 6);
      wdSB(sb, 'box', wdLoc(sx - 190, -3, sz - 60, PI / 2, 0, 0, 0, 20, 4.6, 46, 0, .1), '#9a978e');
      wdHangar(sx - 150, sz - 60, y, PI / 2, 30, 26, 8, '#7a7e70', '#6e7266');
      for (let i = 0; i < 36; i++) wdSB(sb, 'cyl', wdM(sx + 40 + r.r(-12, 12), y, sz - 120 + r.r(-14, 14), .45, 1.3, .45), r.pick(['#5a5f48', '#6d5a3a', '#4f5652']));
      wdBeams([{ x: sx - 100, y: 3, z: sz + 180, ph: .1 }, { x: sx + 50, y: 3, z: sz + 420, ph: .55 }]);
      for (let i = 0; i < 8; i++) wdLight(sx - 130 + r.r(-20, 20), y + 6, sz + r.r(20, 160), '#ffcf8a', 5, 0);
    }
    // a lighthouse on the outer reef of the second atoll
    { const A = atolls[1]; let lx = A.x, lz = A.z + A.R; for (let a = 0; a < TAU; a += .05) { const x = A.x + Math.cos(a) * A.R, z = A.z + Math.sin(a) * A.R; if (wdTerrY(x, z) > 2) { lx = x; lz = z; break; } }
      const y = Math.max(1, wdTerrY(lx, lz)), d = wdDest('tower', lx, y, lz, 34, 5, 260, { anim: 'topple', col: 0xeeeeee });
      wdKit('cyl', wdM(lx, y - 2, lz, 4.2, 30, 4.2), '#ece8de', d); wdKit('cyl', wdM(lx, y + 28, lz, 3.2, 4, 3.2), '#2b2f33', d); wdKit('cone', wdM(lx, y + 32, lz, 3.6, 3, 3.6), '#8c2f28', d);
      wdCyl(lx, lz, y, y + 35, 4.6, 3.6, d); wdLight(lx, y + 30, lz, '#ffe6a0', 34, 0, d); WD.light = { x: lx, z: lz };
    }
    sb.mesh(wdStaticMat(), false); db.mesh(wdOwn(new THREE.MeshStandardMaterial({ map: wdDeckTex(), roughness: .9, metalness: 0 })), false).receiveShadow = true;
    WD.flakK = .7;
    prog(.65); await wdYield();
  },
  gates() {
    const C = WD.carrier, A = WD.atolls, H = WD.highs, st = WD.strip, cv = WD.convoy, L = (lx, lz) => wdLocP(C.x, C.z, C.yaw, lx, lz);
    const [ax, az] = L(-160, 420), [bx, bz] = L(-170, -380), [ex, ez] = L(160, -620);
    const race = [{ x: ax, z: az, h: 45 }, { x: bx, z: bz, h: 45 }, { x: ex, z: ez, h: 45 }, { x: 700, z: -1250, h: 45 }, { x: A[1].x, z: A[1].z, h: 40 }, { x: 2050, z: -400, h: 60 },
      { x: H[0].x + 80, z: H[0].z - 640, h: 50 }, { x: 1200, z: 1500, h: 45 }, { x: 300, z: 2000, h: 50 }, { x: H[3].x + 330, z: H[3].z - 200, h: 45 },
      { x: st.x + 140, z: st.z + 600, h: 40 }, { x: st.x + 20, z: st.z + 200, h: 34 }, { x: st.x + 20, z: st.z - 260, h: 34 }, { x: A[0].x, z: A[0].z - 200, h: 40 },
      { x: -1700, z: -400, h: 45 }, { x: A[2].x, z: A[2].z, h: 40 }, { x: -700, z: -1500, h: 45 }];
    const course = [];
    { const K = WD.cv; for (let i = 3; i >= 0; i--) { const [x, z] = wdLocP(K.x, K.z, K.yaw, i % 2 ? 45 : -45, -i * 320 + 300 + 160); course.push({ x, z, h: 30 }); } }
    for (const [lx, lz] of [[-140, -500], [120, -330], [-120, -120], [120, 120], [-120, 330], [140, 520]]) { const [x, z] = L(lx, lz); course.push({ x, z, h: 30 }); }
    course.push({ x: A[0].x + 300, z: A[0].z - 500, h: 40 }, { x: A[0].x + 100, z: A[0].z - 200, h: 30 }, { x: A[0].x - 100, z: A[0].z + 150, h: 30 }, { x: A[0].x + 250, z: A[0].z + 400, h: 30 });
    course.push({ x: st.x, z: st.z + 350, h: 28 }, { x: st.x, z: st.z, h: 26 }, { x: st.x, z: st.z - 350, h: 28 }, { x: st.x - 300, z: st.z - 700, h: 40 });
    return { race, course: course.slice(0, 30) };
  },
};

/* Winter Front: snowy pine hills, a frozen river with breakable ice lakes, stone villages with steep roofs and churches,
   a railway with a stopped steam train and a timber trestle, a trench line with log bunkers, a fuel depot */
function wdTrain(x, z, y, yaw, cars, r) {
  const L = (lx, ly, lz, sx, sy, sz, ry, rx, rz) => wdLoc(x, y, z, yaw, lx, ly, lz, sx, sy, sz, ry, rx, rz);
  const d = wdDest('prop', x, y, z, 5, 9, 160, { anim: 'prop', boom: true, col: 0x232526 }), bk = '#1f2122';
  wdKit('cyl', L(0, 2.9, -10, 1.5, 9, 1.5, 0, PI / 2), bk, d); wdKit('cyl', L(0, 2.9, -10.4, 1.6, .6, 1.6, 0, PI / 2), '#3a3c3d', d); wdKit('cyl', L(0, 4.2, -8.6, .45, 1.9, .45), bk, d); wdKit('cyl', L(0, 4.2, -5, .7, .9, .7), '#3a3c3d', d);
  wdKit('box', L(0, .5, -4, 2.8, 1.2, 14), '#3b1f1a', d); wdKit('box', L(0, 1.6, 1.8, 3, 3.6, 3.6), bk, d); wdKit('box', L(0, 5.2, 1.8, 3.3, .3, 4), '#2b2d2e', d);
  wdKit('box', L(0, .6, 6.6, 2.9, 3, 5.4), bk, d); wdBox(x, y + 2.5, z, 1.8, 2.6, 9, yaw, d);
  { const [sx, sz] = wdLocP(x, z, yaw, 0, -8.6); wdPlume(sx, y + 6, sz, 14, { n: 6, rh: 220, rise: 7, c: .72, fire: false }); }
  for (let i = 0; i < cars; i++) {
    const lz = 15 + i * 13.5, [cx, cz] = wdLocP(x, z, yaw, 0, lz), flat = i % 3 === 2, c = r.pick(['#5a3a2c', '#4e3b30', '#5c5650', '#4a4c44']), cd = wdDest('prop', cx, y, cz, 4, 7, 70, { anim: 'prop', col: wdHex(c) });
    wdKit('box', L(0, .7, lz, 2.9, .5, 12.6), '#2a2622', cd);
    if (flat) { wdKit('box', L(0, 1.2, lz - 2.5, 2.4, 1.8, 4.5), '#5b6048', cd); wdKit('box', L(0, 1.2, lz + 3, 2.4, 1.4, 4.5), '#6b6650', cd); }
    else { wdKit('box', L(0, 1.2, lz, 2.9, 3, 12.4), c, cd); wdKit('roof', L(0, 4.2, lz, 3, .45, 12.4), '#3b3a38', cd); }
    wdBox(cx, y + 2.3, cz, 1.6, 2.2, 6.4, yaw, cd);
  }
  return d;
}
WD_MAPS.frozen = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('frozen-trees')), H = 3600;
    const river = wdSpline([[-3600, -500], [-2500, -300], [-1600, -520], [-800, -180], [0, 80], [800, -120], [1600, 180], [2500, 60], [3600, 260]], 50);
    const side = wdSpline([[0, 80], [180, 700], [120, 1500], [350, 2400], [300, 3600]], 60);
    const RY = 96, rail = wdSpline([[-3600, -60, RY], [-2500, 160, RY], [-1600, -10, RY], [-800, 320, RY], [0, 440, RY], [800, 260, RY], [1600, 560, RY], [2500, 480, RY], [3600, 700, RY]], 60);
    const dR = wdPath(river, H, 60), dS = wdPath(side, H, 60), dL = wdPath(rail, H, 60);
    WD.river = river; WD.side = side; WD.rail = rail;
    const vf = (x, z) => 52 + 14 * n(x / 900, z / 900), wR = 390;
    const near = (pts, x) => { let b = pts[0]; for (const p of pts) if (Math.abs(p.x - x) < Math.abs(b.x - x)) b = p; return b; };
    const perpAt = (pts, p, k) => { const i = pts.indexOf(p), a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); return [p.x - dz / l * k, p.z + dx / l * k]; };
    const vil = [[-1900, -240], [500, -240], [2050, 210]].map(([vx, off]) => { const p = near(river, vx), [x, z] = perpAt(river, p, off); return { x, z, y: vf(x, z) + 3 }; });
    const lakes = [[-1650, 0, 230], [700, 0, 210], [140, 1500, 200]].map(([lx, lz, rad]) => { const pts = lz ? side : river; let b = pts[0]; for (const p of pts) if (Math.hypot(p.x - lx, p.z - lz) < Math.hypot(b.x - lx, b.z - lz)) b = p; return { x: b.x, z: b.z, r: rad, y: vf(b.x, b.z) - 3 }; });
    WD.vil = vil; WD.lakes = lakes;
    const hraw = (x, z) => {
      const hills = 400 * Math.pow(n.ridge(x / 1150 + 3, z / 1150, 4), 2.3) + 70 * n.fbm(x / 500, z / 500, 3) + 750 * wdEdge(x, z, S), f = vf(x, z), dr = dR(x, z);
      let h = lp(f, f + Math.max(0, hills), wdS(.5, 1.6, Math.min(dr / wR, dS(x, z) / 240)));
      h -= 4 * (1 - wdS(16, 38, dr));
      return h;
    };
    const flats = vil.map(v => ({ x: v.x, z: v.z, r: 170, y: v.y }));
    const hf = (x, z) => {
      let h = wdFlat(hraw(x, z), x, z, flats);
      for (const L of lakes) { const d = Math.hypot(x - L.x, z - L.z); if (d < L.r * 1.6) h = lp(L.y, h, wdS(L.r * .95, L.r * 1.55, d)); }
      const dl = dL(x, z); if (dl < 55) { if (h > RY) h = lp(RY, h, wdS(9, 55, dl)); else if (RY - h < 30) h = lp(RY - .4, h, wdS(9, 42, dl)); }
      return h;
    };
    const P = wdPal({ snow: '#9ea7b1', vs: '#8f99a4', tun: '#6f7468', blue: '#b3c1cf', ice: '#b7c9d6' });
    const cf = (x, z, h, sl, o) => { wdLerp(o, P.vs, P.snow, wdS(80, 420, h)); if (h > 70) wdLerpO(o, P.tun, wdS(.12, .5, n(x / 180, z / 180) + .3 * n(x / 60, z / 60)) * .55); wdLerpO(o, P.blue, wdS(.12, .35, sl) * .5); };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#565c63', ra: .36, rb: .62, strata: .15 }); WD.terrain.material.envMapIntensity = .28;
    prog(.3); await wdYield();
    for (const L of lakes) wdIce(L.x, L.y, L.z, L.r);
    // trestle spans: where the line is well above the ground
    const spans = []; let cur = null;
    for (const p of rail) { const g = wdTerrY(p.x, p.z); if (RY - g > 12 && Math.abs(p.x) < S * 1.3) { if (!cur) spans.push(cur = []); cur.push({ p, g }); } else cur = null; }
    WD.spans = spans;
    // ground map: frozen river, roads, railway ballast, village lanes, snowy field fences, trenches
    const gm = wdGM(S * 1.2, '#9ea7b1');
    gm.style('#8a9fae', .85).line(river, 40); gm.style('#a2b0bb', .5).line(river, 64);
    gm.style('#8ea3b3', .8); for (const L of lakes) gm.circ(L.x, L.z, L.r);
    const roadPts = river.filter((p, i) => i % 3 === 0).map(p => { const [x, z] = perpAt(river, p, -150); return [x, z]; });
    gm.style('#a29a8e', .55).line(roadPts, 8);
    gm.style('#59524b', .9).line(rail.filter(p => !spans.some(s => s.some(q => q.p === p))), 6);
    for (const v of vil) { gm.style('#b2aa9e', .6).circ(v.x, v.z, 34); for (let a = 0; a < 3; a++) { const an = a * 2.1 + r.r(-.3, .3); gm.line([[v.x, v.z], [v.x + Math.cos(an) * 190, v.z + Math.sin(an) * 190]], 7); } }
    wdFields(gm, r, n, (x, z) => vil.some(v => { const d = Math.hypot(x - v.x, z - v.z); return d > 190 && d < 520; }) && dR(x, z) > 60 && hraw(x, z) < 140, { cols: ['#9ea6af', '#959ea8', '#a3aab2', '#8f98a2'], hedge: '#6b6a62', ha: .45, hw: 3, cell: 120, a: .5 });
    const TX = -600, trench = []; for (let z = -1400, k = 0; z <= 1100; z += 45, k++) trench.push([TX + (k % 2 ? 22 : -22) + 60 * n(z / 500, 3), z]);
    gm.style('#a8aeb4', .7).line(trench, 11); gm.style('#3f3a35', .9).line(trench, 4.5);
    for (let i = 0; i < 40; i++) gm.style('#8e8a84', .45).circ(TX - r.r(150, 600), r.r(-1300, 1000), r.r(4, 10));
    const DEP = [vil[1].x - 300, vil[1].z + (vil[1].z > 0 ? 150 : -150)]; gm.style('#9a9288', .6).rect(DEP[0], DEP[1], 70, 50, 0);
    gm.done();
    WD.trench = trench;
    // pine forests
    const pines = wdScatter(rt, Math.round(15000 * G.q.trees), S * 1.15, (x, z, y, sl) => y > 70 && y < 700 && sl < .45 && n.fbm(x / 600, z / 600, 2) > .08 && wdGMw(x, z) < .12 && dL(x, z) > 30 && !lakes.some(L => Math.hypot(x - L.x, z - L.z) < L.r * 1.15));
    wdTrees('pine', pines.slice(0, Math.round(2800 * G.q.trees)).map(p => [p[0], p[1], p[2], rt.r(1, 1.9)]), rt);
    prog(.45); await wdYield();
    const sb = wdBuild();
    // villages: church, stone houses with steep snowy roofs, barns
    WD.churches = [];
    for (const [vi, v] of vil.entries()) {
      const yaw = r() * TAU, ch = wdChurch(v.x, v.z, v.y, yaw, .9 + vi * .08, '#a9a397', '#5e5650', '#4b4d52'); WD.churches.push(ch);
      for (let i = 0; i < 26; i++) {
        const a = r() * TAU, d = r.r(48, 165), x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d; if (Math.hypot(x - ch.x, z - ch.z) < 18) continue;
        const shell = vi === 0 && r() < .3, w = r.r(9, 15), dp = r.r(8, 11), h = r.r(6, 10.5), y = groundY(x, z);
        wdHouse(x, z, y, w, dp, h, a + PI / 2 + r.r(-.2, .2), r.pick(['#9c968a', '#d6d1c4', '#b8b0a2', '#8a7a68']), r.pick(['#e2e6ea', '#d8dde2', '#cdd2d8']), { pitch: 1.35, shell, chim: G.q.detail > 0 });
        if (shell && r() < .5) wdPlume(x, y + h * .5, z, 12, { n: 7, rh: 520 });
      }
      for (let i = 0; i < 4; i++) { const a = r() * TAU, d = r.r(180, 230), x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d; wdHouse(x, z, groundY(x, z), 22, 12, 7, a, '#6e5a46', '#d9dee3', { pitch: 1.1 }); }
      for (let i = 0; i < 6; i++) { const a = r() * TAU, d = r.r(30, 150); wdLight(v.x + Math.cos(a) * d, v.y + 4, v.z + Math.sin(a) * d, '#ffc070', 6, 0); }
    }
    // the railway: trestles over the low spans, a station, a stopped train
    for (const sp of spans) {
      const n0 = sp.length, mid = sp[n0 >> 1], d = wdDest('bld', mid.p.x, RY, mid.p.z, 6, n0 * 30 + 20, 300 + n0 * 60, { anim: 'fall', fall: RY - mid.g, col: 0x5a4a3a, rub: false });
      for (let i = 0; i < n0; i++) {
        const p = sp[i].p, q = rail[Math.min(rail.length - 1, rail.indexOf(p) + 1)], yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)), seg = Math.hypot(q.x - p.x, q.z - p.z);
        wdKit('box', wdLoc(p.x, RY - 1.6, p.z, yaw, 0, 0, -seg / 2, 5, 1.6, seg + 1), '#4a3c30', d);
        for (let k = 0; k < seg; k += 10) { const [bx2, bz2] = wdLocP(p.x, p.z, yaw, 0, -k), g = wdTerrY(bx2, bz2) - 2, hh = RY - 1.6 - g;
          for (const s of [-1, 1]) wdKit('box', wdLoc(bx2, g, bz2, yaw, s * 2.6, 0, 0, .6, hh, .6, 0, 0, -s * .12), '#5a4838', d);
          for (let yy = 8; yy < hh - 2; yy += 9) wdKit('box', wdLoc(bx2, g + yy, bz2, yaw, 0, 0, 0, 6 + (hh - yy) * .24, .35, .4), '#5a4838', d); }
        const [cx, cz] = wdLocP(p.x, p.z, yaw, 0, -seg / 2); wdBox(cx, (RY + mid.g) / 2, cz, 3.2, (RY - mid.g) / 2, seg / 2 + 1, yaw, d);
      }
    }
    { let best = rail[0]; for (const p of rail) if (Math.hypot(p.x - vil[2].x, p.z - vil[2].z) < Math.hypot(best.x - vil[2].x, best.z - vil[2].z)) best = p;
      const i = rail.indexOf(best), a = rail[i - 1], b = rail[i + 1], yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)), [sx, sz] = wdLocP(best.x, best.z, yaw, 14, 0);
      wdHouse(sx, sz, RY, 30, 10, 7, yaw + PI / 2, '#8f7a64', '#cfd5da', { pitch: .8 }); wdWTower(...wdLocP(best.x, best.z, yaw, 14, 40), RY, 14, '#5b4a3c', '#3e3a36');
      const t = rail[Math.max(2, i - 3)], t2 = rail[Math.max(1, i - 4)], ty = Math.atan2(-(t.x - t2.x), -(t.z - t2.z)); WD.train = { x: t.x, z: t.z };
      wdTrain(t.x, t.z, RY, ty, 9, r);
    }
    for (let i = 0; i < rail.length - 1; i += 1) { const p = rail[i]; if (Math.abs(p.x) > S * 1.3 || spans.some(s => s.some(q => q.p === p))) continue; const q = rail[i + 1], yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z)), seg = Math.hypot(q.x - p.x, q.z - p.z); for (const s of [-1, 1]) wdSB(sb, 'box', wdLoc(p.x, RY - .2, p.z, yaw, s * .75, 0, -seg / 2, .14, .35, seg), '#3a3633'); }
    // trench line: log bunkers, a searchlight pair, burning wrecks behind the line
    for (let i = 0; i < trench.length; i += 6) { const [x, z] = trench[i], y = groundY(x, z); if (y < 58 && dR(x, z) < 40) continue; wdBunker(x + 8, z, y - 1, PI / 2, 7, 6, 2.6, '#5a4a3a', 0); wdSB(sb, 'box', wdLoc(x + 8, y + 1.3, z, PI / 2, 0, 0, 0, 8.2, .8, 7.2), '#4a3b2d'); }
    wdBeams([{ x: TX + 300, y: groundY(TX + 300, 700) + 2, z: 700, ph: .2 }, { x: TX + 320, y: groundY(TX + 320, -900) + 2, z: -900, ph: .7 }]);
    for (let i = 0; i < 3; i++) { const x = TX - r.r(200, 500), z = r.r(-900, 700), y = groundY(x, z); wdHulk(x, z, y, r() * TAU, 'tank', r); wdPlume(x, y + 2, z, 13, { n: 7, rh: 600 }); }
    // fuel depot by the middle village
    { const [fx, fz] = DEP, y = groundY(fx, fz);
      for (let i = 0; i < 4; i++) wdTank(fx - 40 + i * 26, fz - 15, groundY(fx - 40 + i * 26, fz - 15), 9, 8, '#6e7064');
      for (let i = 0; i < 50; i++) wdSB(sb, 'cyl', wdM(fx + r.r(-40, 40), y, fz + 22 + r.r(-8, 8), .45, 1.3, .45), r.pick(['#4c5240', '#5a4a36', '#3d4240']));
      wdHouse(fx + 50, fz + 30, groundY(fx + 50, fz + 30), 18, 10, 5, 0, '#6b5d4c', '#d6dbe0', { pitch: .7 }); WD.depot = { x: fx, z: fz }; }
    sb.mesh(wdStaticMat(), false);
    WD.flakK = .6;
    prog(.65); await wdYield();
  },
  gates() {
    const rv = WD.river, rl = WD.rail, RY = 96, race = [];
    let last = null; for (const p of rv) { if (p.x < -1750 || p.x > 1900) continue; if (last && p.distanceTo(last) < 470) continue; race.push({ x: p.x, z: p.z, h: 45 }); last = p; }
    last = null; for (const p of rl.slice().reverse()) { if (p.x > 1900 || p.x < -1750) continue; if (last && p.distanceTo(last) < 520) continue; race.push({ x: p.x, z: p.z, y: RY + 58 }); last = p; }
    const course = []; last = null;
    for (const p of rv) { if (p.x < -2100 || p.x > 60) continue; if (last && p.distanceTo(last) < 200) continue; course.push({ x: p.x, z: p.z, h: 36 }); last = p; }
    last = null; for (const p of WD.side) { if (p.z < 250 || p.z > 1700) continue; if (last && p.distanceTo(last) < 210) continue; course.push({ x: p.x, z: p.z, h: 38 }); last = p; }
    return { race: race.slice(0, 18), course: course.slice(0, 30) };
  },
};

/* Desert Front: dunes, rocky mesas and a deep wadi canyon with a steel road bridge, a walled desert fort, an oasis with palms,
   a dirt airfield (hangars, tents, fuel drums, windsock, revetments, control tower, water tower), tank traps, burned-out hulks */
WD_MAPS.desert = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('desert-trees'));
    const can = wdSpline([[-3600, -2200], [-2300, -1500], [-1700, -1100], [-1200, -350], [-450, -150], [250, -850], [950, -650], [1450, 150], [1250, 1000], [1900, 1700], [2700, 2000], [3600, 2400]], 50);
    const riv = wdSpline([[-3600, 1500], [-2000, 1000], [-1300, 1300], [-600, 1750], [300, 1300], [900, 2200], [1300, 3600]], 60);
    const dC = wdPath(can, S * 1.6, 50), dR = wdPath(riv, S * 1.6, 60); WD.can = can;
    const mesas = []; for (const [x, z, rad, h] of [[-1900, 1700, 240, 300], [800, 1750, 200, 280], [-500, -1900, 190, 270], [2300, -300, 170, 250], [-2300, -300, 200, 300], [-300, 600, 140, 220], [400, -2300, 230, 300], [-1500, 2400, 220, 280]]) if (dC.exact(x, z) > rad + 380) mesas.push({ x, z, r: rad, h });
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = r.r(3600, 6500); mesas.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.r(400, 900), h: r.r(300, 650) }); }
    WD.mesas = mesas;
    const fort = { x: -1450, z: 300 }, oasis = { x: -150, z: 1520 }, af = { x: 1850, z: -1100, yaw: 1.2, hw: 130, hl: 720 };
    { let b = riv[0]; for (const p of riv) if (Math.hypot(p.x - oasis.x, p.z - oasis.z) < Math.hypot(b.x - oasis.x, b.z - oasis.z)) b = p; oasis.x = b.x; oasis.z = b.z; }
    const hraw = (x, z) => {
      const dc = dC(x, z), dr = dR(x, z), w = n(x / 900, z / 900) * 2.5, u = x * .8 + z * .6;
      let dune = 36 * Math.pow(1 - Math.abs(Math.sin(u * .0095 + w)), 2.2) + 13 * Math.pow(1 - Math.abs(Math.sin(x * .021 - z * .012 + w * 1.7)), 3);
      dune *= wdS(50, 220, dr);
      let h = 55 + 105 * n.fbm(x / 2400, z / 2400, 3) + dune;
      const P0 = 262 + 22 * n.fbm(x / 800, z / 800, 3), pm = 1 - wdS(640, 820, dc + 110 * n(x / 400, z / 400));
      h = lp(h, P0, pm);
      const cw = 105 + 30 * n(x / 600 + 5, z / 600), fl = 18 + 6 * n(x / 300, z / 300);
      if (dc < cw + 250) { const s = (dc - cw) / 240 * 3, fs = Math.floor(cl(s, 0, 2.999)), kt = s <= 0 ? 0 : s >= 3 ? 1 : (fs + wdS(.3, 1, s - fs)) / 3; h = lp(fl, h, kt); }
      h -= 9 * (1 - wdS(30, 75, dr));
      for (const M of mesas) { const dx = x - M.x, dz = z - M.z; if (Math.abs(dx) > M.r * 1.4 || Math.abs(dz) > M.r * 1.4) continue; const d = Math.sqrt(dx * dx + dz * dz) + 30 * n(x / 120, z / 120); h = Math.max(h, lp(h, M.h + 50 + 12 * n(x / 300, z / 300), wdS(M.r + 30, M.r - 15, d))); }
      return h + wdEdge(x, z, S) * (380 + 400 * n.ridge(x / 900, z / 900, 4));
    };
    fort.y = hraw(fort.x, fort.z); oasis.y = hraw(oasis.x, oasis.z) - 3; af.y = hraw(af.x, af.z);
    const afd = (x, z) => { const dx = x - af.x, dz = z - af.z, c = Math.cos(af.yaw), s = Math.sin(af.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.max(Math.abs(lx) - af.hw, Math.abs(lz) - af.hl); };
    const hf = (x, z) => {
      let h = wdFlat(hraw(x, z), x, z, [{ x: fort.x, z: fort.z, r: 160, y: fort.y }]);
      const od = Math.hypot(x - oasis.x, z - oasis.z); if (od < 260) h = lp(oasis.y + 2.5, h, wdS(90, 250, od)); if (od < 85) h = lp(oasis.y - 3, oasis.y + 2.5, wdS(55, 85, od));
      const ad = afd(x, z); if (ad < 160) h = lp(af.y, h, wdS(0, 160, ad));
      return h;
    };
    const P = wdPal({ sand: '#c9944f', crest: '#ddb070', top: '#ad7e4c', bed: '#cdb38a', floor: '#a8754a', rockt: '#8a6a4c' });
    const cf = (x, z, h, sl, o) => { wdLerp(o, P.sand, P.crest, cl(.5 + n(x / 140, z / 140), 0, 1)); wdLerpO(o, P.top, wdS(200, 250, h) * .8); wdLerpO(o, P.rockt, cl(n(x / 90, z / 90) * 2, 0, 1) * wdS(220, 260, h) * .6); wdLerpO(o, P.bed, 1 - wdS(40, 90, dR(x, z))); if (dC(x, z) < 130 && h < 60) wdLerpO(o, P.floor, .7); };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#9c5e3a', ra: .12, rb: .32, strata: .8 });
    prog(.3); await wdYield();
    // a steel girder road bridge across the canyon (where the old natural bridge stood)
    let B;
    { let k = 0; for (let i = 0; i < can.length; i++) if (Math.hypot(can[i].x + 450, can[i].z + 150) < Math.hypot(can[k].x + 450, can[k].z + 150)) k = i;
      const p = can[k], dir = can[k + 1].clone().sub(can[k - 1]).setY(0).normalize(), yaw = Math.atan2(-dir.x, -dir.z) + PI / 2, f = wdTerrY(p.x, p.z), span = 520, top = Math.max(wdTerrY(p.x - dir.z * 260, p.z + dir.x * 260), wdTerrY(p.x + dir.z * 260, p.z - dir.x * 260));
      const d = wdDest('bld', p.x, top, p.z, 12, span / 2, 1300, { anim: 'fall', fall: top - f, col: 0x5c5248, rub: false });
      wdKit('box', wdLoc(p.x, top - 3, p.z, yaw, 0, 0, 0, 9, 3, span), '#5d5348', d);
      for (const s of [-1, 1]) { wdKit('box', wdLoc(p.x, top, p.z, yaw, s * 4.4, 0, 0, .5, 6, span), '#4a4440', d); for (let q = -span / 2; q <= span / 2; q += 24) wdKit('box', wdLoc(p.x, top, p.z, yaw, s * 4.4, 3, q, .4, 8.4, .4, 0, (q / 24 % 2 ? .78 : -.78), 0), '#4a4440', d); }
      for (const q of [-130, 0, 130]) { const [px2, pz2] = wdLocP(p.x, p.z, yaw, 0, q), g = wdTerrY(px2, pz2) - 2; wdKit('box', wdLoc(px2, g, pz2, yaw, 0, 0, 0, 7, top - 3 - g, 5), '#6f6050', d); wdBox(px2, (top + g) / 2, pz2, 3.6, (top - g) / 2, 2.6, yaw, d); }
      wdBox(p.x, top - 1, p.z, 5, 4, span / 2, yaw, d);
      B = WD.bridge = { x: p.x, z: p.z, y: f, top, yaw };
    }
    // ground map: airstrip, taxiway, dispersal, roads/tracks, fort courtyard, oasis gardens, AA pits
    const gm = wdGM(S * 1.1, '#cfa262');
    gm.style('#d2b88e', .9).rect(af.x, af.z, 34, af.hl - 30, af.yaw); gm.style('#bba27a', .5).rect(af.x, af.z, 48, af.hl - 10, af.yaw);
    { const [tx, tz] = wdLocP(af.x, af.z, af.yaw, 85, 0); gm.style('#c9ae84', .8).rect(tx, tz, 14, af.hl - 120, af.yaw); }
    const track = [[fort.x - 900, fort.z - 300], [fort.x, fort.z], [-900, -150], [B.x, B.z], [B.x + 450, B.z - 350], [700, -1150], [af.x - 500, af.z - 50], [af.x, af.z]];
    gm.style('#b7976a', .65).line(track, 9); gm.style('#b7976a', .55).line([[fort.x, fort.z], [-900, 900], [oasis.x, oasis.z], [700, 1200]], 7);
    gm.style('#c8b08a', .9).rect(fort.x, fort.z, 70, 70, 0);
    gm.style('#5b7a3a', .85).circ(oasis.x, oasis.z, 170); gm.style('#6e8a45', .8); for (let i = 0; i < 12; i++) gm.rect(oasis.x + r.r(-150, 150), oasis.z + r.r(-150, 150), r.r(15, 35), r.r(10, 25), r.r(0, 3));
    for (let i = 0; i < 30; i++) gm.style('#8a6e4c', .4).circ(B.x + r.r(-900, 900), B.z + r.r(-600, 600), r.r(4, 9));
    gm.done();
    // the fort: walls, corner towers with merlons, a gatehouse, barracks, a water tower
    { const y = fort.y, hw = 70, wc = '#c9ad84', wc2 = '#b89a70';
      for (let s = 0; s < 4; s++) { const a = s * PI / 2; for (const k of [-1, 1]) { if (s === 0 && k === 1) continue; const [wx, wz] = wdLocP(fort.x, fort.z, a, k * hw / 2, -hw), d = wdDest('bld', wx, y, wz, 9, hw / 2, 260, { col: wdHex(wc) });
        wdKit('box', wdLoc(wx, y - 3, wz, a, 0, 0, 0, hw - 4, 12, 3), wc, d); for (let m = -hw / 2 + 4; m < hw / 2 - 2; m += 5) wdKit('box', wdLoc(wx, y + 9, wz, a, m, 0, 0, 2.2, 1.4, 3), wc, d); wdBox(wx, y + 4.5, wz, hw / 2 - 2, 5, 1.6, a, d); } }
      { const [gx, gz] = wdLocP(fort.x, fort.z, 0, hw / 2, -hw), d = wdDest('bld', gx, y, gz, 14, 12, 320, { col: wdHex(wc2) }); wdKit('box', wdLoc(gx, y - 3, gz, 0, 0, 0, 0, 22, 17, 12), wc2, d); wdKit('box', wdLoc(gx, y - 1, gz, 0, 0, 0, -6.1, 6, 8, .4), '#2a2220', d); wdBox(gx, y + 7, gz, 11, 7.5, 6, 0, d); }
      for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const tx = fort.x + cx * hw, tz = fort.z + cz * hw, d = wdDest('tower', tx, y, tz, 16, 7, 300, { col: wdHex(wc2) });
        wdKit('box', wdM(tx, y - 3, tz, 13, 19, 13), wc2, d); for (let m = 0; m < 4; m++) for (const o of [-4.5, 0, 4.5]) { const a = m * PI / 2, [mx, mz] = wdLocP(tx, tz, a, o, -6); wdKit('box', wdM(mx, y + 16, mz, 2.2, 1.6, 1.4, a), wc2, d); } wdBox(tx, y + 8, tz, 6.5, 8.5, 6.5, 0, d); }
      for (let i = 0; i < 6; i++) wdHouse(fort.x - 45 + (i % 3) * 38, fort.z - 30 + Math.floor(i / 3) * 52, y, 26, 11, 5.5, 0, r.pick(['#c4a77e', '#d1b58b', '#bb9c72']), '#a88c66', { flat: 1, plain: 1 });
      wdWTower(fort.x + 50, fort.z + 45, y, 15, '#8a8070', '#6a6050');
      wdLight(fort.x, y + 18, fort.z - hw, '#ffc070', 9, 0); for (let i = 0; i < 6; i++) wdLight(fort.x + r.r(-50, 50), y + 6, fort.z + r.r(-50, 50), '#ffc070', 5, 0);
      for (let i = 0; i < 8; i++) { const tx = fort.x - 140 + (i % 4) * 16, tz = fort.z - 40 + Math.floor(i / 4) * 22, d = wdDest('prop', tx, y, tz, 3, 4, 30, { anim: 'prop', col: 0x9a8a68 }); wdKit('roof', wdM(tx, groundY(tx, tz) - .2, tz, 5, 3, 7), '#9d8c66', d); }
      WD.fort = fort;
    }
    // the oasis: pond, palms, mud-brick houses
    { const pm = new THREE.Mesh(wdOwn(new THREE.CircleGeometry(80, 40).rotateX(-PI / 2)), wdOwn(new THREE.MeshStandardMaterial({ color: wdC('#2f5d60'), roughness: .08, metalness: .2, envMapIntensity: 1.2 })));
      pm.position.set(oasis.x, oasis.y + .3, oasis.z); pm.receiveShadow = true; WD.root.add(pm);
      for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r.r(120, 230), x = oasis.x + Math.cos(a) * d, z = oasis.z + Math.sin(a) * d; wdHouse(x, z, groundY(x, z), r.r(8, 14), r.r(7, 10), r.r(4, 6.5), a, r.pick(['#c09a6c', '#b48c60', '#cdaa7c']), '#a08060', { flat: 1, plain: 1 }); }
      for (let i = 0; i < 5; i++) wdLight(oasis.x + r.r(-150, 150), oasis.y + 6, oasis.z + r.r(-150, 150), '#ffc070', 5, 0);
      WD.oasis = oasis;
    }
    const sb = wdBuild();
    // the airfield
    { const y = af.y, L = (lx, lz) => wdLocP(af.x, af.z, af.yaw, lx, lz), hy = af.yaw - PI / 2;
      for (let i = 0; i < 3; i++) { const [hx, hz] = L(-100, -260 + i * 120); wdHangar(hx, hz, y, af.yaw + PI / 2, 48, 42, 10, '#a89270', '#948062'); }
      { const [tx, tz] = L(-95, 140), d = wdDest('tower', tx, y, tz, 15, 6, 220, { anim: 'topple', col: 0xb8a684 }); wdKit('box', wdM(tx, y - 2, tz, 8, 12, 8, af.yaw), '#c2ae8a', d); wdKit('box', wdM(tx, y + 10, tz, 6.5, 3.4, 6.5, af.yaw), '#3a3e40', d); wdKit('box', wdM(tx, y + 13.4, tz, 7.6, .5, 7.6, af.yaw), '#7a6a52', d); wdBox(tx, y + 7, tz, 4, 7.5, 4, af.yaw, d); wdLight(tx, y + 15, tz, '#ff3a2a', 8, .4, d); }
      for (let i = 0; i < 3; i++) { const [tx, tz] = L(-140, 260 + i * 24); wdTank(tx, tz, y, 8, 7, '#8f8670'); }
      for (let i = 0; i < 14; i++) { const [tx, tz] = L(-150 - (i % 2) * 16, -420 + Math.floor(i / 2) * 20), d = wdDest('prop', tx, y, tz, 3, 4, 30, { anim: 'prop', col: 0x9a8a68 }); wdKit('roof', wdM(tx, y - .2, tz, 5, 3, 7, af.yaw), r.pick(['#9d8c66', '#8f8060']), d); }
      for (let k = 0; k < 4; k++) { const [cx, cz] = L(-120, 340 + k * 40); for (let i = 0; i < 40; i++) wdSB(sb, 'cyl', wdM(cx + r.r(-10, 10), y, cz + r.r(-10, 10), .45, 1.3, .45), r.pick(['#5c5a44', '#6b5a3c', '#4f5248', '#7a6a4a'])); }
      const pd = wdDest('prop', af.x, y, af.z, 3, 300, 260, { anim: 'prop', col: 0x9a8c70 });
      for (let i = 0; i < 6; i++) { const [rx2, rz2] = L(75, -360 + i * 140); wdRevet(sb, rx2, rz2, y, af.yaw + PI / 2, 26, 22, '#b39a72'); wdPlane(rx2, rz2, y, af.yaw + PI / 2, r.pick(['#b49d78', '#a89270', '#8e8a6a']), pd); }
      { const [wx, wz] = L(-60, -620), d = wdDest('prop', wx, y, wz, 9, 2, 25, { anim: 'topple', col: 0xcc6a20 }); wdKit('cyl', wdM(wx, y, wz, .15, 9, .15), '#d8d8d0', d); wdCyl(wx, wz, y, y + 10, 1.6, 1, d); wdKit('cone', wdM(wx, y + 8.4, wz, .7, 4, .7, Math.atan2(WD.wdx, WD.wdz), PI / 2 - .2), '#e0782a', d); }
      { const [wx, wz] = L(-150, 120); wdWTower(wx, wz, y, 16, '#857a68', '#655a4a'); }
      for (let i = 0; i < 4; i++) { const [ax, az] = L(i % 2 ? 160 : -200, -560 + i * 360); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; wdSB(sb, 'box', wdM(ax + Math.cos(a) * 7, y - .5, az + Math.sin(a) * 7, 5.6, 1.6, 1.6, -a + PI / 2), '#b9a07a'); } }
      for (let i = 0; i < 10; i++) { const [lx, lz] = L(0, -680 + i * 151); wdLight(lx, y + 1, lz, '#ffd090', 5, 0); }
      wdBeams([{ x: L(-200, 0)[0], y: y + 2, z: L(-200, 0)[1], ph: .3 }, { x: fort.x + 80, y: fort.y + 2, z: fort.z + 90, ph: .8 }]);
      WD.af = af;
    }
    // tank traps across the western approach, burned-out hulks along the track, smoke from a few
    for (let i = 0; i < 26; i++) { const x = fort.x - 420 + Math.sin(i * .35) * 30, z = fort.z - 420 + i * 30, y = groundY(x, z); for (const o of [0, 9]) wdSB(sb, 'cone', wdM(x + o, y - .5, z + o * .3, 1.6, 2.4, 1.6, i), '#a8a294'); }
    WD.hulks = [];
    for (let i = 0; i < 12; i++) { const s = track[1 + (i % (track.length - 2))], t = track[2 + (i % (track.length - 2))], k = r(), x = lp(s[0], t[0], k) + r.r(-40, 40), z = lp(s[1], t[1], k) + r.r(-40, 40), y = groundY(x, z); if (dC(x, z) < 200) continue; wdHulk(x, z, y, r() * TAU, i % 3 ? 'tank' : 'truck', r); WD.hulks.push({ x, z }); if (i % 4 === 0) wdPlume(x, y + 2, z, 12, { n: 7, rh: 560 }); }
    sb.mesh(wdStaticMat(), false);
    wdTrees('palm', wdScatter(rt, Math.round(420 * G.q.trees + 60), 230, (x, z, y) => Math.hypot(x - oasis.x, z - oasis.z) > 88, oasis.x, oasis.z).map(p => [p[0], p[1], p[2], rt.r(1.1, 1.7)]), rt);
    wdTrees('shrub', wdScatter(rt, Math.round(3000 * G.q.trees), S * 1.1, (x, z, y, sl) => y < 200 && sl < .2 && n(x / 300, z / 300) > .2 && wdGMw(x, z) < .2).slice(0, 700).map(p => [p[0], p[1] - 1, p[2], rt.r(.35, .6)]), rt);
    WD.flakK = .45;
    prog(.65); await wdYield();
  },
  gates() {
    const c = WD.can, B = WD.bridge, M = WD.mesas, af = WD.af, F = WD.fort, O = WD.oasis, L = (lx, lz) => wdLocP(af.x, af.z, af.yaw, lx, lz);
    const [a0x, a0z] = L(0, -560), [a1x, a1z] = L(0, 560);
    const race = [{ x: B.x, z: B.z, y: B.y + 70 }, { x: 250, z: -850, h: 60 }, { x: 950, z: -650, h: 60 }, { x: a1x, z: a1z, h: 36 }, { x: a0x, z: a0z, h: 36 }, { x: 2350, z: -650, h: 70 }, { x: 1450, z: 150, h: 60 },
      { x: 1250, z: 1000, h: 60 }, { x: 700, z: 1300, h: 45 }, { x: O.x, z: O.z, h: 40 }, { x: -900, z: 1500, h: 45 }, { x: -1700, z: 900, h: 50 }, { x: F.x, z: F.z, h: 45 }, { x: -1200, z: -350, h: 60 }];
    const course = []; let last = null;
    for (const p of c) { if (Math.abs(p.x) > 2300 || Math.abs(p.z) > 2300) continue; if (last && p.distanceTo(last) < 230) continue; course.push({ x: p.x, z: p.z, h: 48 }); last = p; }
    let k = 0; for (let i = 0; i < course.length; i++) if (Math.hypot(course[i].x - B.x, course[i].z - B.z) < Math.hypot(course[k].x - B.x, course[k].z - B.z)) k = i; course[k] = { x: B.x, z: B.z, y: B.y + 65 };
    return { race, course: course.slice(0, 30) };
  },
};

/* Bombed City: an old European city on a river: dense brick and stone houses with tiled roofs, a cathedral with twin spires,
   a town square, stone arch bridges, a rail yard and station, a factory district with chimneys and gasometers,
   bombed-out shells, rubble, craters, smoke columns, searchlights and barrage balloons */
WD_MAPS.metro = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('metro-trees')), CE = 1750;
    const rv = wdSpline([[-3600, 500], [-2300, 400], [-1400, 80], [-600, 140], [150, -30], [900, 170], [1650, 60], [2500, -240], [3600, -200]], 40);
    const dRv = wdPath(rv, 3800, 40); WD.river = rv;
    const zR = x => { for (let i = 0; i < rv.length - 1; i++) if (x <= rv[i + 1].x) { const a = rv[i], b = rv[i + 1]; return lp(a.z, b.z, cl((x - a.x) / (b.x - a.x || 1), 0, 1)); } return rv[rv.length - 1].z; };
    const RW = 50;
    const hf = (x, z) => {
      const ch = Math.max(Math.abs(x), Math.abs(z)), d = dRv(x, z), city = ch < CE + 200;
      let h = wdS(CE, CE + 900, ch) * (120 + 300 * n.ridge(x / 900, z / 900, 4)) + wdEdge(x, z, S) * 520 + (1 - wdS(CE, CE + 300, ch)) * 1.5 * n(x / 300, z / 300);
      if (d < 140) h = lp(-10, h, city ? wdS(RW - 4, RW + 1, d) : wdS(RW - 10, RW + 60, d));
      return h;
    };
    const P = wdPal({ city: '#666a48', grass: '#61773f', dry: '#7d7a52', mud: '#5a5040' });
    const cf = (x, z, h, sl, o) => { const ch = Math.max(Math.abs(x), Math.abs(z)); if (h < -4) wdSet(o, P.mud, 1); else if (ch < CE + 40) wdSet(o, P.city, 1); else wdLerp(o, P.grass, P.dry, cl(.5 + n(x / 400, z / 400), 0, 1)); };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#6d6a62', ra: .35, rb: .6, strata: .2 });
    wdWater(-3, '#26403e', '#3b5a50', .6); WD.waveK = .25; wdDepthBake(S * 1.2);
    prog(.25); await wdYield();
    // the plan: cathedral and square, parks, rail yard, factory district, then city blocks on two rotated grids (one per bank)
    const cath = { x: -260, z: -420, yaw: .18 }, sq = { x: -420, z: -400 }, parks = [{ x: -950, z: 650, r: 150 }, { x: 420, z: -900, r: 130 }, { x: -1300, z: -900, r: 120 }];
    const yard = { x0: 250, x1: 1450, z0: zR(850) + 330, z1: zR(850) + 560 }, FX = 1080;
    WD.cath = cath; WD.sq = sq; WD.yard = yard;
    const gm = wdGM(S * 1.05, '#6f6a62');
    wdFields(gm, r, n, (x, z) => Math.max(Math.abs(x), Math.abs(z)) > CE + 80 && dRv(x, z) > 90, { cell: 160, a: .7 });
    gm.style('#4e4a44', .9).line(rv, RW * 2 + 6);
    const blocks = [];
    for (const [ang, side] of [[.18, -1], [-.12, 1]]) {
      const G0 = 106, ca = Math.cos(ang), sa = Math.sin(ang);
      for (let i = -19; i <= 19; i++) for (let j = -19; j <= 19; j++) {
        const lx = i * G0, lz = j * G0, cx = lx * ca + lz * sa, cz = -lx * sa + lz * ca, dc = Math.hypot(cx - cath.x * .3, cz - cath.z * .3);
        if (Math.abs(cx) > CE - 70 || Math.abs(cz) > CE - 70 || Math.sign(cz - zR(cx)) !== side || dRv(cx, cz) < 105) continue;
        if (Math.hypot(cx - cath.x, cz - cath.z) < 95 || Math.abs(cx - sq.x) < 95 && Math.abs(cz - sq.z) < 80 || parks.some(p => Math.hypot(cx - p.x, cz - p.z) < p.r)) continue;
        if (cx > yard.x0 - 40 && cx < yard.x1 + 40 && cz > yard.z0 - 50 && cz < yard.z1 + 50 || cx > FX - 40) continue;
        if (dc > 1000 && r() > 1 - (dc - 1000) / 900) continue;
        blocks.push({ x: cx, z: cz, yaw: ang, w: G0 - 18, d: G0 - 18, core: dc < 750 });
      }
    }
    for (const b of blocks) gm.style(b.core ? '#5e5952' : '#6a655a', .85).rect(b.x, b.z, b.w / 2 + 10, b.d / 2 + 10, b.yaw);
    for (const b of blocks) gm.style(b.core ? '#58524a' : '#56653f', b.core ? .85 : .75).rect(b.x, b.z, b.w / 2 - 4, b.d / 2 - 4, b.yaw);
    for (const p of parks) { gm.style('#5c7840', .9).circ(p.x, p.z, p.r - 10); gm.style('#9a9284', .6).line([[p.x - p.r * .8, p.z], [p.x + p.r * .8, p.z]], 4).line([[p.x, p.z - p.r * .8], [p.x, p.z + p.r * .8]], 4); }
    gm.style('#8e8678', .95).rect(sq.x, sq.z, 70, 55, cath.yaw);
    gm.style('#4a443c', .9).rect((yard.x0 + yard.x1) / 2, (yard.z0 + yard.z1) / 2, (yard.x1 - yard.x0) / 2, (yard.z1 - yard.z0) / 2, 0);
    gm.style('#2e2a26', .7); for (let k = 0; k < 14; k++) gm.line([[yard.x0 - 40, yard.z0 + 12 + k * 15], [yard.x1 + 40, yard.z0 + 12 + k * 15]], 1.6);
    const railW = [[-CE - 900, yard.z0 + 100 - 200], [-1300, yard.z0 + 60], [yard.x0 - 40, yard.z0 + 100]], railE = [[yard.x1 + 40, yard.z0 + 100], [1750, zR(1750) + 200], [1800, zR(1800) - 300], [1500, -1300], [1500, -CE - 900]];
    gm.style('#3c3630', .9).line(railW, 7).line(railE, 7);
    gm.style('#4a4a42', .85).rect(1400, -450, 330, 900, 0);
    const bomb = (x, z) => n(x / 380 + 9, z / 380) * 1.4 + (Math.hypot(x - 1300, z + 300) < 600 ? .3 : 0);
    const craters = [];
    for (let i = 0; i < 160; i++) { const x = r.r(-CE, CE), z = r.r(-CE, CE); if (bomb(x, z) > .15 && dRv(x, z) > 60) { const s = r.r(5, 13); gm.style('#4a3e32', .75).circ(x, z, s); gm.style('#2a241e', .8).circ(x, z, s * .55); craters.push([x, z, s]); } }
    prog(.35); await wdYield();
    // houses: terraces along each block's perimeter (core) or a few detached houses (outskirts)
    const walls = ['#9b8f7e', '#b6a991', '#8c6b55', '#7f5545', '#c2b59c', '#a29887', '#8a7d6c', '#965f4a'], roofs = ['#8c4a35', '#9a5b40', '#7a4232', '#4d5056', '#5a5650', '#6a4a3c'];
    const shellC = ['#4b433c', '#57493f', '#3e3832'], rub = [];
    for (const b of blocks) {
      const sides = b.core ? [0, 1, 2, 3] : [0, 2];
      for (const s of sides) {
        const along = s % 2 ? b.d : b.w, across = s % 2 ? b.w : b.d, a = b.yaw + s * PI / 2; let t = -along / 2 + (s % 2 ? 13 : 0);
        const end = along / 2 - (s % 2 ? 13 : 0);
        while (t < end - 8) {
          const fw = Math.min(end - t, b.core ? r.r(22, 36) : r.r(12, 18)), dp = b.core ? r.r(11, 13.5) : r.r(9, 11), cx = t + fw / 2, cz = -across / 2 + dp / 2 + (b.core ? 0 : r.r(4, 14));
          t += fw + (b.core ? 0 : r.r(14, 34)); if (fw < 8) continue;
          const [hx, hz] = wdLocP(b.x, b.z, a, cx, cz), bk = bomb(hx, hz), k = r();
          if (bk > .2 && k < .12) { for (let q = 0; q < 3; q++) rub.push([hx + r.r(-6, 6), hz + r.r(-6, 6), r.r(4, 8)]); continue; }
          const shell = bk > .1 && k < .32, h = (b.core ? r.r(11, 19) : r.r(7, 11)) * (shell ? r.r(.55, .85) : 1);
          wdHouse(hx, hz, 0, fw, dp, h, a, shell ? r.pick(shellC) : r.pick(walls), r.pick(roofs), { shell, chim: G.q.detail > 0, pitch: r.r(.85, 1.2) });
          if (shell) rub.push([hx, hz, r.r(3, 6)]);
        }
      }
    }
    prog(.5); await wdYield();
    // cathedral: nave, aisles, transept, apse, twin west towers with spires, a crossing spire
    { const { x, z, yaw } = cath, L = (lx, ly, lz, sx, sy, sz, ry, rx, rz) => wdLoc(x, 0, z, yaw, lx, ly, lz, sx, sy, sz, ry, rx, rz), st = '#a59c8c', rf = '#4c5a58';
      const d = wdDest('bld', x, 0, z, 44, 50, 1500, { col: wdHex(st) });
      wdKit('win', L(0, -2, 0, 92, 34, 26), st, d); wdKit('roof', L(0, 32, 0, 28, 18, 93, PI / 2), rf, d);
      for (const s of [-1, 1]) { wdKit('win', L(0, -2, s * 18, 88, 18, 10), st, d); wdKit('box', L(0, 16, s * 18, 88, 1, 11, 0, s * .25), rf, d); }
      wdKit('win', L(18, -2, 0, 26, 34, 74), st, d); wdKit('roof', L(18, 32, 0, 27, 17, 75), rf, d);
      wdKit('cyl', L(46, -2, 0, 13, 30, 13), st, d); wdKit('cone', L(46, 28, 0, 14, 12, 14), rf, d);
      wdBox(x, 20, z, 50, 22, 23, yaw, d); { const [ax, az] = wdLocP(x, z, yaw, 18, 0); wdBox(ax, 20, az, 13, 22, 37, yaw, d); }
      WD.spires = [];
      for (const s of [-1, 1]) { const [tx, tz] = wdLocP(x, z, yaw, -54, s * 11), t = wdDest('tower', tx, 0, tz, 100, 8, 700, { anim: 'topple', col: wdHex(st) });
        wdKit('box', wdLoc(tx, -2, tz, yaw, 0, 0, 0, 15, 58, 15), st, t); wdKit('box', wdLoc(tx, 40, tz, yaw, 0, 0, 0, 15.6, 3, 15.6), '#2a2826', t); wdKit('box', wdLoc(tx, 56, tz, yaw, 0, 0, 0, 16.4, 1.6, 16.4), st, t);
        wdKit('cone', wdM(tx, 57.6, tz, 8.6, 46, 8.6, yaw + PI / 4), '#5a6260', t); wdBox(tx, 28, tz, 7.6, 29, 7.6, yaw, t); wdCyl(tx, tz, 57, 104, 8.4, .8, t); WD.spires.push({ x: tx, z: tz, top: 104 }); wdLight(tx, 105, tz, '#ff3a2a', 8, .6, t); }
      { const [tx, tz] = wdLocP(x, z, yaw, 18, 0), t = wdDest('tower', tx, 34, tz, 52, 6, 400, { anim: 'topple', col: wdHex(st) }); wdKit('box', wdM(tx, 34, tz, 12, 12, 12, yaw), st, t); wdKit('cone', wdM(tx, 46, tz, 7, 38, 7, yaw + PI / 4), '#5a6260', t); wdCyl(tx, tz, 46, 84, 7, .6, t); }
    }
    // town hall with a clock tower on the square
    { const [hx, hz] = wdLocP(sq.x, sq.z, cath.yaw, -95, 0); wdHouse(hx, hz, 0, 50, 22, 18, cath.yaw + PI / 2, '#b3a78f', '#5a4e48', { pitch: .9 });
      const t = wdDest('tower', hx, 0, hz, 58, 6, 380, { anim: 'topple', col: 0xb3a78f }); wdKit('box', wdM(hx, 17, hz, 10, 28, 10, cath.yaw), '#b3a78f', t); wdKit('box', wdM(hx, 38, hz, 10.6, 3, 10.6, cath.yaw), '#e8e0c8', t); wdKit('cone', wdM(hx, 45, hz, 6.6, 14, 6.6, cath.yaw + PI / 4), '#4d5a57', t); wdBox(hx, 30, hz, 5, 15, 5, cath.yaw, t); WD.hall = { x: hx, z: hz }; }
    // stone arch bridges (one already down), a steel rail bridge
    const sb = wdBuild(); WD.bridges = [];
    for (const [bi, bx] of [-1250, -520, 250, 960].entries()) {
      const p = rv.reduce((a, q) => Math.abs(q.x - bx) < Math.abs(a.x - bx) ? q : a, rv[0]), i = rv.indexOf(p), q0 = rv[i - 1], q1 = rv[i + 1], yaw = Math.atan2(-(q1.x - q0.x), -(q1.z - q0.z)) + PI / 2, down = bi === 2;
      const d = wdDest('bld', p.x, 7, p.z, 10, 70, 900, { anim: 'fall', fall: 9, col: 0x8a8272, rub: false }), sc = '#8d8676';
      for (const s of down ? [-1, 1] : [0]) { const len = down ? 34 : 136, off = down ? s * 51 : 0;
        wdKit('box', wdLoc(p.x, 3.6, p.z, yaw, 0, 0, off, 15, 3.4, len), sc, d); for (const sx of [-1, 1]) wdKit('box', wdLoc(p.x, 7, p.z, yaw, sx * 7.2, 0, off, .8, 1.2, len), sc, d);
        const [cx, cz] = wdLocP(p.x, p.z, yaw, 0, off); wdBox(cx, 5, cz, 7.5, 2.4, len / 2, yaw, d); }
      for (const pz of [-34, 0, 34]) { if (down && pz === 0) continue; const [px2, pz2] = wdLocP(p.x, p.z, yaw, 0, pz); wdKit('box', wdLoc(px2, -10, pz2, yaw, 0, 0, 0, 16, 14, 7), sc, d); for (const e of [-1, 1]) wdKit('cone', wdLoc(px2, -10, pz2, yaw, e * 9, 0, 0, 3.6, 13, 3.6), sc, d); wdBox(px2, -2, pz2, 9, 6, 3.6, yaw, d); }
      if (down) for (let k = 0; k < 6; k++) rub.push([p.x + r.r(-10, 10), p.z + r.r(-10, 10), r.r(4, 7)]);
      WD.bridges.push({ x: p.x, z: p.z, yaw, down });
    }
    { const p = { x: 1775, z: zR(1775) }, yaw = Math.atan2(railE[2][0] - railE[1][0], railE[2][1] - railE[1][1]), d = wdDest('bld', p.x, 10, p.z, 14, 70, 800, { anim: 'fall', fall: 12, col: 0x3e3c3a, rub: false }), c = '#45423f';
      wdKit('box', wdLoc(p.x, 8, p.z, yaw, 0, 0, 0, 9, 1.6, 150), c, d); for (const s of [-1, 1]) { wdKit('box', wdLoc(p.x, 9.6, p.z, yaw, s * 4.3, 0, 0, .5, .8, 150), c, d); wdKit('box', wdLoc(p.x, 17, p.z, yaw, s * 4.3, 0, 0, .5, .6, 120), c, d); for (let q = -72; q <= 72; q += 12) wdKit('box', wdLoc(p.x, 9.6, p.z, yaw, s * 4.3, 0, q, .4, 8.4, .4, 0, (Math.round(q / 12) % 2 ? .6 : -.6)), c, d); }
      for (const pz of [-40, 40]) { const [px2, pz2] = wdLocP(p.x, p.z, yaw, 0, pz); wdKit('box', wdLoc(px2, -10, pz2, yaw, 0, 0, 0, 10, 18, 6), '#7d776c', d); }
      wdBox(p.x, 12, p.z, 5, 5, 75, yaw, d); }
    // quay walls along the river inside the city
    for (let i = 0; i < rv.length - 1; i++) { const a = rv[i], b = rv[i + 1]; if (Math.abs(a.x) > CE) continue; const yaw = Math.atan2(-(b.x - a.x), -(b.z - a.z)), seg = Math.hypot(b.x - a.x, b.z - a.z); for (const s of [-1, 1]) wdSB(sb, 'box', wdLoc((a.x + b.x) / 2, -5, (a.z + b.z) / 2, yaw, s * (RW - .5), 0, 0, 2.2, 6.4, seg + 1), '#7d776c'); }
    // station hall, rail yard wagons, factory district
    { const sx = yard.x0 + 60, sz = yard.z0 - 25; wdHangar(sx, sz, 0, 0, 60, 140, 12, '#8a6a58', '#4e5254'); WD.station = { x: sx, z: sz };
      for (let k = 0; k < 9; k++) { const z = yard.z0 + 20 + k * 25, x0 = yard.x0 + 160 + r.r(0, 200), nC = r.i(4, 9), c = r.pick(['#5a3a2c', '#4e3b30', '#5c5650', '#4a4c44']), d = wdDest('prop', x0 + nC * 7, 0, z, 4, nC * 7, 60 + nC * 15, { anim: 'prop', col: wdHex(c) });
        for (let q = 0; q < nC; q++) { wdKit('box', wdM(x0 + q * 14, .4, z, 12.4, 3.4, 2.9), r() < .7 ? c : '#3b3a36', d); } wdBox(x0 + nC * 7, 2, z, nC * 7, 2.2, 1.6, 0, d); }
      wdWTower(yard.x1 - 30, yard.z1 + 30, 0, 18, '#5b4a3c', '#3e3a36');
    }
    WD.chims = [];
    { const brick = ['#7a4a3a', '#6e4436', '#835243'];
      for (let i = 0; i < 9; i++) { const x = 1200 + (i % 3) * 140 + r.r(-20, 20), z = -820 + Math.floor(i / 3) * 260 + r.r(-30, 30); if (dRv(x, z) < 90) continue; const w = r.r(80, 110), dp = r.r(40, 52), h = r.r(10, 14), fd = wdHouse(x, z, 0, w, dp, h, 0, r.pick(brick), '#4a4846', { flat: 1 });
        for (let k = 0; k < Math.floor(w / 13); k++) wdKit('roof', wdM(x - w / 2 + 6.5 + k * 13, h + .6, z, 13, 5, dp), k % 2 ? '#56524e' : '#6a6e70', fd); }
      for (let i = 0; i < 8; i++) { const x = 1150 + (i % 4) * 130 + r.r(-15, 15), z = -650 + Math.floor(i / 4) * 330 + r.r(-20, 20); if (dRv(x, z) < 70) continue; const h = r.r(55, 82); wdChimney(x, z, 0, r.r(2.4, 3.4), h, r.pick(brick)); WD.chims.push({ x, z, h }); if (i % 3 === 0) wdPlume(x, h, z, 16, { n: 9, rh: 700, fire: false, c: .2 }); }
      for (let i = 0; i < 3; i++) { const gx = 1300 + i * 95, gz = 260 + (i % 2) * 40; if (dRv(gx, gz) < 80) continue; const d = wdDest('tank', gx, 0, gz, 40, 32, 700, { anim: 'tank', boom: true, col: 0x5a5a52 });
        wdKit('cyl', wdM(gx, -1, gz, 30, 30 + i * 4, 30), '#5d5f58', d); wdKit('cone', wdM(gx, 29 + i * 4, gz, 30.5, 4, 30.5), '#55574f', d);
        for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; wdKit('cyl', wdM(gx + Math.cos(a) * 32, -1, gz + Math.sin(a) * 32, .7, 40, .7), '#3e3c38', d); } wdKit('cyl', wdM(gx, 38, gz, 32.5, 1, 32.5), '#3e3c38', d); wdCyl(gx, gz, -1, 34 + i * 4, 31, 31, d); }
      for (let i = 0; i < 30; i++) wdKit('rock', wdM(1250 + r.r(-60, 60), -1, -150 + r.r(-40, 40), r.r(5, 12), r.r(2, 5), r.r(5, 12), r() * 6), '#2a2826');
    }
    prog(.6); await wdYield();
    // rubble, fires and smoke columns over the bombed quarters
    rub.forEach(([x, z, s], i) => { if (G.q.detail < 2 ? i % 3 : i % 3 === 2 && s < 6) return; wdKit('rock', wdM(x, -.6, z, s, s * .45, s, rt() * 6), rt.pick(['#6f6458', '#7d7062', '#5c5248'])); });
    const hot = craters.slice().sort((a, b) => bomb(b[0], b[1]) - bomb(a[0], a[1])).slice(0, 10);
    for (const [x, z] of hot) wdPlume(x, 2, z, r.r(16, 24), { n: 10, rh: r.r(700, 1000), rise: r.r(10, 16) });
    // barrage balloons, searchlights
    WD.balloons = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, d = r.r(500, 1300), x = Math.cos(a) * d, z = Math.sin(a) * d; if (dRv(x, z) < 70) continue; wdBalloon(x, z, Math.max(0, groundY(x, z)), r.r(300, 430)); WD.balloons.push({ x, z }); }
    wdBeams([[-1100, -200], [-300, 900], [700, -1200], [1500, 900], [-1500, 1100], [200, 300]].map(([x, z], i) => ({ x, y: 1, z, ph: i * .17 })));
    for (let i = 0; i < 26; i++) { const b = r.pick(blocks); if (b) wdLight(b.x + r.r(-30, 30), r.r(6, 14), b.z + r.r(-30, 30), '#ffb060', 5, 0); }
    sb.mesh(wdStaticMat(), false);
    gm.done();
    // park trees and the countryside
    const trees = wdScatter(rt, Math.round(9000 * G.q.trees), S * 1.3, (x, z, y, sl) => { const ch = Math.max(Math.abs(x), Math.abs(z)); if (ch < CE) return parks.some(p => Math.hypot(x - p.x, z - p.z) < p.r - 15); return y > 2 && sl < .4 && wdGMw(x, z) < .5 && n(x / 300, z / 300) > .05; });
    wdTrees('tree', trees.slice(0, Math.round(800 * G.q.trees)).map(p => [p[0], p[1], p[2], rt.r(.9, 1.4)]), rt);
    WD.flakK = 1.3; WD.cityE = CE;
    prog(.68); await wdYield();
  },
  gates() {
    const rv = WD.river, C = WD.cath, sq = WD.sq, Y = WD.yard, ch = WD.chims, race = [];
    let last = null; for (const p of rv) { if (p.x < -1500 || p.x > 700) continue; if (last && p.distanceTo(last) < 440) continue; race.push({ x: p.x, z: p.z, y: 36 }); last = p; }
    race.push({ x: 950, z: Y.z0 - 140, y: 70 }, { x: (Y.x0 + Y.x1) / 2, z: (Y.z0 + Y.z1) / 2, y: 45 }, { x: Y.x1 + 150, z: Y.z1 - 60, y: 60 }, { x: 1700, z: -150, y: 110 }, { x: 1150, z: -1050, y: 100 },
      { x: 400, z: -1150, y: 70 }, { x: C.x + 60, z: C.z - 160, y: 70 }, { x: sq.x, z: sq.z, y: 55 }, { x: -1150, z: -500, y: 60 });
    const course = [];
    const [s1x, s1z] = wdLocP(C.x, C.z, C.yaw, -54, -60), [s2x, s2z] = wdLocP(C.x, C.z, C.yaw, -54, 60), [s3x, s3z] = wdLocP(C.x, C.z, C.yaw, 0, 0);
    course.push({ x: sq.x - 260, z: sq.z, y: 60 }, { x: sq.x, z: sq.z, y: 50 }, { x: s1x - 40, z: s1z, y: 75 }, { x: s3x, z: s3z, y: 125 }, { x: s2x + 60, z: s2z + 40, y: 75 }, { x: C.x + 200, z: C.z + 160, y: 50 });
    let lp0 = null; for (const p of rv) { if (p.x < C.x + 150 || p.x > 1050) continue; if (lp0 && p.distanceTo(lp0) < 200) continue; course.push({ x: p.x, z: p.z, y: 34 }); lp0 = p; }
    const cs = ch.slice().sort((a, b) => a.x - b.x || a.z - b.z); for (const c of cs.slice(0, 7)) course.push({ x: c.x + 45, z: c.z, y: 45 });
    course.push({ x: 1450, z: -1100, y: 60 }, { x: 900, z: -1300, y: 50 });
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .42,
};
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
/* Volcano Atoll: a jungle-covered volcanic island (eruptions and lava bombs), concrete bunkers and pillboxes on the slopes,
   an island airstrip with revetments, coastal gun casemates, radio masts, beached landing craft and a grounded freighter */
WD_MAPS.volcano = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('volcano-trees'));
    const V = [{ x: -500, z: -350, H: 930, R: 1100, cr: 170, cd: 130 }, { x: 950, z: 750, H: 520, R: 720, cr: 110, cd: 70 }];
    const as = { x: 900, z: -1200, yaw: .95, hw: 45, hl: 640 }; WD.as = as;
    const asd = (x, z) => { const dx = x - as.x, dz = z - as.z, c = Math.cos(as.yaw), s = Math.sin(as.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.max(Math.abs(lx) - as.hw - 70, Math.abs(lz) - as.hl); };
    const h0 = (x, z) => {
      const d0 = Math.hypot(x + 100, z) / (2050 * (1 + .18 * n(x / 900, z / 900)));
      let h = lp(-95, 26, wdS(1.1, .9, d0)) + 60 * n.fbm(x / 600, z / 600, 3) * wdS(1, .6, d0); if (d0 < .93) h = Math.max(h, lp(3, 7, wdS(.93, .8, d0)));
      for (const v of V) { const dx = x - v.x, dz = z - v.z, d = Math.sqrt(dx * dx + dz * dz); if (d > v.R) continue;
        const a = Math.atan2(dz, dx), g = n(a * 3 + v.x, d / 140); let c = v.H * Math.pow(1 - d / v.R, 1.45) * (.9 + .14 * g);
        if (d < v.cr * 1.5) c = lp(c, v.H + 20, wdS(v.cr * 1.5, v.cr, d)); if (d < v.cr) c = v.H + 20 - v.cd * (1 - (d / v.cr) ** 2);
        h = Math.max(h, c + 5); }
      const ad = asd(x, z); if (ad < 150) h = lp(14, h, wdS(0, 150, ad));
      return h;
    };
    const rivers = [];
    for (const a0 of [.4, 2.6, 4.2]) {
      const v = V[0], pts = []; let x = v.x + Math.cos(a0) * v.cr * 1.05, z = v.z + Math.sin(a0) * v.cr * 1.05, dx = Math.cos(a0), dz = Math.sin(a0);
      for (let s = 0; s < 220; s++) { pts.push(new THREE.Vector3(x, 0, z)); const h = h0(x, z); if (h < 45 || asd(x, z) < 60) break; const e = 12, gx = h0(x + e, z) - h0(x - e, z), gz = h0(x, z + e) - h0(x, z - e), gl = Math.hypot(gx, gz) || 1;
        dx = lp(dx, -gx / gl, .35); dz = lp(dz, -gz / gl, .35); const l = Math.hypot(dx, dz); dx /= l; dz /= l; const w = n(s * .15, a0 * 9) * .5; x += (dx - dz * w) * 28; z += (dz + dx * w) * 28; }
      if (pts.length > 8) rivers.push(pts);
    }
    const fields = rivers.map(p => wdPath(p, S * 1.6, 40));
    const hf = (x, z) => { let h = h0(x, z), dl = 1e5; for (const f of fields) { const d = f(x, z); if (d < dl) dl = d; } if (dl < 60) h -= 8 * (1 - wdS(14, 50, dl)); return h; };
    const P = wdPal({ black: '#2c2826', ash: '#5a524b', veg: '#3b5f27', veg2: '#2a4a1e', sand: '#8a7e66', bsand: '#3a3532', rim: '#6b3523', deep: '#103a48', shal: '#2c6a6a' });
    const cf = (x, z, h, sl, o) => {
      if (h < -2) { wdLerp(o, P.deep, P.shal, wdS(-60, -6, h)); return; }
      wdLerp(o, P.black, P.ash, wdS(300, 760, h) * .8);
      if (h > 4) wdLerpO(o, n(x / 140, z / 140) > 0 ? P.veg : P.veg2, cl((n(x / 350, z / 350) + .55) * 2.2, 0, 1) * wdS(560, 380, h));
      wdLerpO(o, n(x / 500, z / 500) > .1 ? P.bsand : P.sand, wdS(9, 2, h));
      for (const v of V) { const d = Math.hypot(x - v.x, z - v.z); if (d < v.cr * 1.8) wdLerpO(o, P.rim, wdS(v.cr * 1.8, v.cr, d) * .8); }
    };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#2a2523', ra: .38, rb: .62, strata: .35 });
    wdWater(0, '#0c3a4e', '#2a8a8a'); wdDepthBake(S * 1.2);
    prog(.3); await wdYield();
    // lava ribbons + crater lake
    const lb = wdBuild();
    for (const pts of rivers) {
      const P2 = [], U2 = []; let v = 0;
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, w = 12 + Math.min(i, 30) * .22;
        const nx = -dz / l * w, nz = dx / l * w; P2.push([p.x + nx, wdTerrY(p.x + nx * .3, p.z + nz * .3) + 1.2, p.z + nz, p.x - nx, wdTerrY(p.x - nx * .3, p.z - nz * .3) + 1.2, p.z - nz]); if (i) v += Math.hypot(p.x - o.x, p.z - o.z) / 60; U2.push(v); if (i % 5 === 0) wdLight(p.x, P2[i][1] + 6, p.z, '#ff6a20', 60, -1); }
      const pos = [], uv = [];
      for (let i = 0; i < P2.length - 1; i++) { const a = P2[i], b = P2[i + 1]; for (const q of [[a[0], a[1], a[2], 0, U2[i]], [b[0], b[1], b[2], 0, U2[i + 1]], [a[3], a[4], a[5], 1, U2[i]], [a[3], a[4], a[5], 1, U2[i]], [b[0], b[1], b[2], 0, U2[i + 1]], [b[3], b[4], b[5], 1, U2[i + 1]]]) { pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); lb.add(g, new THREE.Matrix4(), new THREE.Color(1, 1, 1));
    }
    WD.craters = [V[0]].map(v => ({ x: v.x, y: v.H + 20 - v.cd + 4, z: v.z, r: v.cr }));
    for (const c of WD.craters) { const g = new THREE.CircleGeometry(c.r * .75, 32).rotateX(-PI / 2), uv = g.attributes.uv.array, p = g.attributes.position.array; for (let i = 0, k = 0; i < p.length; i += 3, k += 2) { const d = Math.hypot(p[i], p[i + 2]) / (c.r * .75); uv[k] = .5 + d * .5; uv[k + 1] = Math.atan2(p[i + 2], p[i]) * 2; } lb.add(g, wdM(c.x, c.y, c.z, 1, 1, 1), new THREE.Color(1, 1, 1)); wdLight(c.x, c.y + 30, c.z, '#ff7a30', c.r * 3.5, -1); }
    WD.lavaMesh = lb.mesh(wdLavaMat(), false); WD.rivers = rivers;
    // ground map: airstrip (crushed coral), taxiway, dispersal loops, tracks, beach
    const gm = wdGM(S * 1.1, '#4a5a34');
    { const L = (lx, lz) => wdLocP(as.x, as.z, as.yaw, lx, lz); gm.style('#bdb7a4', .95).rect(as.x, as.z, as.hw - 8, as.hl - 30, as.yaw); gm.style('#9a9482', .55).rect(as.x, as.z, as.hw + 8, as.hl, as.yaw);
      const [tx, tz] = L(-80, 0); gm.style('#a8a290', .85).rect(tx, tz, 10, as.hl - 80, as.yaw);
      for (let i = 0; i < 26; i++) gm.style('#5d564a', .4).circ(as.x + r.r(-500, 500), as.z + r.r(-500, 500), r.r(3, 8)); }
    gm.style('#8a7a5a', .55).line([[as.x - 300, as.z + 200], [200, -700], [-300, -1300], [-900, -1500]], 7).line([[200, -700], [700, 100], [1300, 300]], 6);
    gm.done();
    const sb = wdBuild();
    // airstrip: Quonset huts, hangar, revetments with parked aircraft, fuel dump, control hut, AA pits
    { const y = 14, L = (lx, lz) => wdLocP(as.x, as.z, as.yaw, lx, lz), hy = as.yaw + PI / 2;
      for (let i = 0; i < 6; i++) { const [rx2, rz2] = L(-120, -420 + i * 120); wdRevet(sb, rx2, rz2, y, hy, 26, 22, '#6d6a50'); }
      const pd = wdDest('prop', as.x, y, as.z, 3, 300, 260, { anim: 'prop', col: 0x5c6650 }); for (let i = 0; i < 6; i++) { const [rx2, rz2] = L(-120, -420 + i * 120); wdPlane(rx2, rz2, y, hy, r.pick(['#56604c', '#4e5a4a', '#5e6450']), pd); }
      for (let i = 0; i < 8; i++) { const [qx, qz] = L(-185 - (i % 2) * 26, -150 + Math.floor(i / 2) * 34); wdQuonset(qx, qz, groundY(qx, qz), as.yaw + PI / 2, 5.5, 22, r.pick(['#5e6450', '#6a6e58'])); }
      { const [hx, hz] = L(-175, 220); wdHangar(hx, hz, y, as.yaw - PI / 2, 44, 40, 9, '#6a6e5e', '#5d6152'); }
      for (let i = 0; i < 3; i++) { const [fx, fz] = L(-200, 330 + i * 22); wdTank(fx, fz, groundY(fx, fz), 7, 7, '#707262'); }
      { const [cx, cz] = L(-110, 120); wdHouse(cx, cz, y, 12, 8, 6, as.yaw, '#7c7a68', '#5a5a4c', { flat: 1, plain: 1 }); wdLattice(cx + 20, cz + 10, y, 38, '#4e4e4a', { base: 4 }); }
      for (let i = 0; i < 4; i++) { const [ax, az] = L(i % 2 ? 90 : -250, -520 + i * 330); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; wdSB(sb, 'box', wdM(ax + Math.cos(a) * 7, groundY(ax, az) - .5, az + Math.sin(a) * 7, 5.6, 1.6, 1.6, -a + PI / 2), '#7a7258'); } }
      wdBeams([{ x: L(120, -200)[0], y: y + 1, z: L(120, -200)[1], ph: .4 }, { x: L(-260, 450)[0], y: groundY(...L(-260, 450)) + 1, z: L(-260, 450)[1], ph: .85 }]);
      for (let i = 0; i < 9; i++) { const [lx, lz] = L(0, -600 + i * 150); wdLight(lx, y + 1, lz, '#ffd090', 5, 0); }
    }
    // pillboxes along the beaches, bunkers on the slopes, gun casemates on headlands
    WD.casemates = []; const coast = [];
    for (let a = 0; a < TAU; a += .02) { let lo = 400, hi = 2600; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (h0(-100 + Math.cos(a) * m, Math.sin(a) * m) > 6) lo = m; else hi = m; } coast.push({ a, x: -100 + Math.cos(a) * lo, z: Math.sin(a) * lo, d: lo }); }
    WD.coast = coast;
    for (let i = 0; i < coast.length; i += 18) { const c = coast[i], ix = c.x - Math.cos(c.a) * 45, iz = c.z - Math.sin(c.a) * 45; if (asd(ix, iz) < 40) continue; wdPillbox(ix, iz, groundY(ix, iz), '#8a877c'); }
    for (let i = 9; i < coast.length; i += 36) { const c = coast[i], ix = c.x - Math.cos(c.a) * 120, iz = c.z - Math.sin(c.a) * 120, y = groundY(ix, iz); if (y < 10 || asd(ix, iz) < 60) continue; wdBunker(ix, iz, y - 1, Math.atan2(Math.cos(c.a), Math.sin(c.a)) + PI, 14, 10, 4.2, '#8f8b80', 12); WD.casemates.push({ x: ix, z: iz, y }); }
    for (let i = 0; i < 10; i++) { const a = r() * TAU, d = r.r(500, 900), x = V[0].x + Math.cos(a) * d, z = V[0].z + Math.sin(a) * d, y = groundY(x, z); if (y > 320 || y < 30) continue; wdBunker(x, z, y - 1.5, a + PI / 2, 9, 7, 3, '#7e7a70', 0); }
    // radio masts on the shoulder of the second cone
    WD.masts = []; for (let i = 0; i < 3; i++) { const x = V[1].x - 380 + i * 60, z = V[1].z - 250 + i * 25, y = groundY(x, z); wdLattice(x, z, y, 70 + i * 8, '#5a5a56', { base: 7 }); WD.masts.push({ x, z, y }); }
    { const x = V[1].x - 330, z = V[1].z - 200; wdHouse(x, z, groundY(x, z), 14, 8, 4, .3, '#6f6d60', '#555548', { flat: 1, plain: 1 }); }
    // beached landing craft on the south beach, a grounded freighter offshore with a smoke column
    for (let i = 0; i < 9; i++) { const c = coast[Math.round((1.35 + i * .06) / .02) % coast.length], x = c.x + Math.cos(c.a) * r.r(4, 18), z = c.z + Math.sin(c.a) * r.r(4, 18); wdShip(sb, null, x, z, Math.atan2(Math.cos(c.a), Math.sin(c.a)) + r.r(-.3, .3), 'lcraft', r); }
    { const c = coast[Math.round(4.4 / .02)], x = c.x + Math.cos(c.a) * 260, z = c.z + Math.sin(c.a) * 260; if (wdTerrY(x, z) < -8) { wdHull(sb, x, z, c.a + .6, 120, 16, 7, 6, { lo: '#3a2c24', hi: '#5a4636', dc: '#4a3c30' }); wdPlume(x, 9, z, 16, { n: 8, rh: 650 }); WD.wreck = { x, z }; } }
    sb.mesh(wdStaticMat(), false);
    // jungle and coastal palms
    wdTrees('tree', wdScatter(rt, Math.round(11000 * G.q.trees), S, (x, z, y, sl) => y > 8 && y < 480 && sl < .4 && n(x / 350, z / 350) > -.25 && wdGMw(x, z) < .3).slice(0, Math.round(1700 * G.q.trees + 250)).map(p => [p[0], p[1], p[2], rt.r(1.1, 1.8)]), rt);
    wdTrees('palm', wdScatter(rt, Math.round(5000 * G.q.trees), S, (x, z, y, sl) => y > 2.5 && y < 22 && sl < .3 && wdGMw(x, z) < .3).slice(0, 700).map(p => [p[0], p[1], p[2], rt.r(1.1, 1.7)]), rt);
    // eruption bombs: a small pool of glowing rocks
    WD.bombs = []; const bm = new THREE.InstancedMesh(wdKitGeo().rock, wdOwn(new THREE.MeshBasicMaterial({ color: 0xff7a2a })), 24); bm.frustumCulled = false;
    for (let i = 0; i < 24; i++) { WD.bombs.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), s: 6, on: false }); bm.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
    WD.root.add(bm); let bt = 0;
    WD.anim.push((dt, cam) => {
      if (!WD.erupt) { if (bm.visible) { let any = false; for (const b of WD.bombs) any = any || b.on; bm.visible = any; } if (!bm.visible) return; } else bm.visible = true;
      if (WD.erupt) { bt -= dt; if (bt <= 0) { bt = .25; const b = WD.bombs.find(q => !q.on); if (b) { const c = WD.craters[0]; b.on = true; b.s = rr(5, 11); b.p.set(c.x + rr(-30, 30), c.y + 20, c.z + rr(-30, 30)); b.v.set(rr(-90, 90), rr(130, 230), rr(-90, 90)); } } }
      for (let i = 0; i < 24; i++) { const b = WD.bombs[i]; if (!b.on) continue; b.v.y -= 30 * dt; b.p.addScaledVector(b.v, dt);
        if (b.p.y < groundY(b.p.x, b.p.z)) { b.on = false; bm.setMatrixAt(i, M4.makeScale(0, 0, 0)); if (cam.distanceToSquared(b.p) < 9e6) { if (typeof fxExplosion === 'function') fxExplosion(b.p, b.s * 3, 0xff7a30); else if (typeof fxDust === 'function') fxDust(b.p, 30); } continue; }
        bm.setMatrixAt(i, M4.makeScale(b.s, b.s, b.s).setPosition(b.p)); }
      bm.instanceMatrix.needsUpdate = true;
    });
    WD.flakK = .55;
    prog(.65); await wdYield();
  },
  clouds(r) {
    const out = wdCloudField(r, { banks: 3 });
    for (const c of WD.craters) for (let i = 0; i < (G.q.detail >= 2 ? 24 : 13); i++) out.push({ x: c.x + rr(-40, 40), y: c.y, z: c.z + rr(-40, 40), s: r.r(110, 200) * (c.r / 150), a: .85, rot: r(), rise: r.r(18, 30), rh: r.r(700, 1100), keep: true, r: 0, c: [.42, .39, .37] });
    return out;
  },
  gates() {
    const as = WD.as, co = WD.coast, rv = WD.rivers, L = (lx, lz) => wdLocP(as.x, as.z, as.yaw, lx, lz), race = [];
    for (let i = 0; i < co.length; i += 22) { const c = co[i], x = c.x + Math.cos(c.a) * 160, z = c.z + Math.sin(c.a) * 160; race.push({ x, z, h: 50, a: c.a }); }
    const [a0x, a0z] = L(0, -480), [a1x, a1z] = L(0, 480), aa = Math.atan2(as.z, as.x + 100);
    let k = 0; race.forEach((g, i) => { if (Math.abs(((g.a - aa + PI * 3) % TAU) - PI) < Math.abs(((race[k].a - aa + PI * 3) % TAU) - PI)) k = i; });
    const d0 = Math.hypot(a0x - race[(k + race.length - 1) % race.length].x, a0z - race[(k + race.length - 1) % race.length].z), d1 = Math.hypot(a1x - race[(k + race.length - 1) % race.length].x, a1z - race[(k + race.length - 1) % race.length].z);
    race.splice(k, 1, ...(d0 < d1 ? [{ x: a0x, z: a0z, h: 34 }, { x: a1x, z: a1z, h: 34 }] : [{ x: a1x, z: a1z, h: 34 }, { x: a0x, z: a0z, h: 34 }]));
    /* course: low along the shore round half the island, then down the airstrip and inland past the radio masts */
    const course = [], n0 = co.length; let k0 = 0; co.forEach((c, i) => { if (Math.hypot(c.x - a1x, c.z - a1z) < Math.hypot(co[k0].x - a1x, co[k0].z - a1z)) k0 = i; });
    for (let j = 1; j <= 15; j++) { const c = co[(k0 + n0 - j * 7) % n0]; course.push({ x: c.x + Math.cos(c.a) * 30, z: c.z + Math.sin(c.a) * 30, h: 38 }); }
    course.reverse();
    course.push(...(d0 < d1 ? [{ x: a1x, z: a1z, h: 30 }, { x: a0x, z: a0z, h: 30 }] : [{ x: a1x, z: a1z, h: 30 }, { x: a0x, z: a0z, h: 30 }]));
    WD.masts.forEach((m, i) => { if (i !== 1) course.push({ x: m.x + 45, z: m.z - 35, h: 45 }); });
    return { race: race.map(g => ({ x: g.x, z: g.z, h: g.h })).slice(0, 18), course: course.slice(0, 30) };
  },
};

/* Channel Coast: white chalk sea cliffs, a harbour town in a river valley with breakwaters and a lighthouse,
   coastal gun batteries, a radar station of tall lattice masts, barrage balloons, patchwork fields with hedgerows,
   windmills, villages and country lanes */
WD_MAPS.sky = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('channel-trees')), HX = -250;
    const zc = x => 360 + 240 * Math.sin(x / 950 + .5) + 80 * n(x / 420, 7.3) - 170 * Math.exp(-(((x - HX) / 280) ** 2));
    const riv = wdSpline([[-760, -3600], [-560, -2300], [-420, -1300], [-320, -500], [HX, zc(HX) + 80]], 50), dV = wdPath(riv, 3800, 50);
    WD.zc = zc; WD.riv = riv;
    const plat = (x, z) => 92 + 55 * n.fbm(x / 1500, z / 1500, 3) + 25 * n.ridge(x / 700, z / 700, 3) + wdS(0, 2600, -z) * 70 + wdEdge(x, z, S) * 520;
    const hf = (x, z) => {
      const dc = zc(x) - z, dv = dV(x, z), vfl = lp(2.6, 70, wdS(0, -2600, z - zc(x)));
      let h = plat(x, z);
      h = lp(vfl, h, wdS(.35, 1.4, dv / 230));
      if (dc < 50) { const hb = lp(1.8, h, wdS(4, 125, dc + 10 * n(x / 60, z / 60))); h = dc > 0 ? hb : lp(1.8, -32, wdS(0, 650, -dc)); if (dc < 0 && dv < 240) h = Math.min(h, lp(-9, 1.8, wdS(-40, -2, dc))); }
      return h;
    };
    const P = wdPal({ grass: '#6d8c45', grass2: '#58773a', down: '#86955a', shin: '#b2a88e', sand: '#cbbb98', deep: '#1f3c44', mid: '#365e60' });
    const cf = (x, z, h, sl, o) => {
      if (h < -1) { wdLerp(o, P.deep, P.mid, wdS(-30, -3, h)); wdLerpO(o, P.sand, wdS(-4, -1, h)); return; }
      if (h < 3) { wdLerp(o, P.shin, P.sand, n(x / 80, z / 80) * .5 + .5); return; }
      wdLerp(o, P.grass, P.grass2, cl(.5 + n(x / 300, z / 300), 0, 1)); wdLerpO(o, P.down, wdS(140, 220, h) * .6);
    };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#e6e3d6', ra: .3, rb: .5, strata: .25 });
    wdWater(0, '#2a4a50', '#4a6b63'); WD.waveK = .9; wdDepthBake(S * 1.3);
    prog(.3); await wdYield();
    // the plan
    const hz = zc(HX), town = { x: HX, z: hz - 180 }, vil = [{ x: -1350, z: -950 }, { x: 950, z: -1450 }], radar = { x: 1250, z: zc(1250) - 650 };
    const mills = [[-1800, -300], [-700, -1500], [300, -800], [1900, -900], [-1000, 100]].map(([x, z]) => ({ x, z }));
    const bats = [-1350, 650, 1650].map(x => ({ x, z: zc(x) - 85 }));
    const farms = []; for (let i = 0; i < 16; i++) { const x = r.r(-2100, 2100), z = r.r(-2100, 0); if (zc(x) - z < 260 || dV(x, z) < 260 || Math.hypot(x - radar.x, z - radar.z) < 350 || vil.some(v => Math.hypot(x - v.x, z - v.z) < 320)) continue; farms.push({ x, z }); }
    WD.town = town; WD.vil = vil; WD.radar = radar; WD.mills = mills; WD.bats = bats;
    const gm = wdGM(S * 1.15, '#6d8c45');
    const busy = (x, z) => zc(x) - z < 70 || dV(x, z) < 120 || Math.hypot(x - town.x, z - town.z) < 260 || vil.some(v => Math.hypot(x - v.x, z - v.z) < 150) || Math.hypot(x - radar.x, z - radar.z) < 180;
    const hedges = wdFields(gm, r, n, (x, z) => !busy(x, z), { cell: 135, ang: .22, hw: 5.5, hedge: '#33452a', a: .75 });
    const lanes = [[town.x, town.z - 60, vil[0].x, vil[0].z], [town.x, town.z - 60, vil[1].x, vil[1].z], [vil[0].x, vil[0].z, -2400, -1600], [vil[1].x, vil[1].z, radar.x, radar.z], [radar.x, radar.z, 2400, -300], [vil[0].x, vil[0].z, -900, -2400], ...farms.map(f => { const v = r.pick([town, ...vil]); return [f.x, f.z, v.x, v.z]; })];
    gm.style('#b9ae94', .7); for (const [ax, az, bx, bz] of lanes) gm.line(wdLane(r, [ax, az], [bx, bz], 70), 6);
    gm.style('#9c9a90', .85).circ(town.x, town.z, 120); for (const v of vil) gm.circ(v.x, v.z, 60);
    gm.style('#8c8a80', .8).rect(radar.x, radar.z, 150, 60, .1);
    for (const b of bats) gm.style('#8e8b80', .7).circ(b.x, b.z, 40);
    gm.done();
    const sb = wdBuild();
    // harbour: quays, breakwaters, lighthouse, moored boats, warehouses; the town climbs the valley sides
    { const qz = hz - 10, q = (x, z, w, d, yaw) => wdSB(sb, 'box', wdLoc(x, -6, z, yaw || 0, 0, 0, 0, w, 8.6, d), '#8a857a');
      q(HX, qz, 300, 14); q(HX - 150, qz + 60, 12, 120); q(HX + 150, qz + 60, 12, 120);
      const bwW = [], bwE = []; for (let a = 0; a <= 1; a += .1) { bwW.push([HX - 160 + Math.sin(a * 1.4) * 60, qz + 120 + a * 220]); bwE.push([HX + 160 - Math.sin(a * 1.4) * 40 + a * 30, qz + 120 + a * 280]); }
      for (const bw of [bwW, bwE]) for (let i = 0; i < bw.length - 1; i++) { const [ax, az] = bw[i], [bx, bz] = bw[i + 1], yaw = Math.atan2(-(bx - ax), -(bz - az)), L = Math.hypot(bx - ax, bz - az); wdSB(sb, 'box', wdLoc((ax + bx) / 2, -10, (az + bz) / 2, yaw, 0, 0, 0, 12, 14, L + 2), '#8d877b'); wdBox((ax + bx) / 2, -3, (az + bz) / 2, 6, 7, L / 2 + 1, yaw); }
      const [lx, lz] = bwE[bwE.length - 1], d = wdDest('tower', lx, 4, lz, 34, 5, 260, { anim: 'topple', col: 0xeeeeee });
      for (let i = 0; i < 4; i++) wdKit('cyl', wdM(lx, 3 + i * 7, lz, 4.2 - i * .25, 7, 4.2 - i * .25), i % 2 ? '#ece8de' : '#2c2c2c', d); wdKit('cyl', wdM(lx, 31, lz, 3.2, 3, 3.2), '#2b2f33', d); wdKit('cone', wdM(lx, 34, lz, 3.6, 3, 3.6), '#2b2f33', d);
      wdCyl(lx, lz, 3, 37, 4.6, 3.6, d); wdLight(lx, 32.5, lz, '#ffe6a0', 36, 0, d); WD.light = { x: lx, z: lz }; WD.mouth = { x: (bwW[bwW.length - 1][0] + lx) / 2, z: (bwW[bwW.length - 1][1] + lz) / 2 };
      for (let i = 0; i < 9; i++) { const bx = HX - 120 + i * 30, bz = qz + 30 + r.r(0, 40); wdHull(sb, bx, bz, PI + r.r(-.2, .2), r.r(14, 22), 4.6, 2.2, 1.4, { lo: r.pick(['#3a4a5a', '#5a3a2a', '#2f4a3a']), hi: r.pick(['#6a5a48', '#4a5a6a', '#7a6a50']), dc: '#6a5a46' }); wdSB(sb, 'cyl', wdM(bx, 2, bz, .15, 7, .15), '#3a3028'); }
      for (let i = 0; i < 5; i++) wdHouse(HX - 120 + i * 60, qz - 30, groundY(HX - 120 + i * 60, qz - 30), 40, 16, 10, 0, r.pick(['#7d6a58', '#8a7a66', '#6e5e4e']), '#4f4e4c', { pitch: .7 });
      for (let i = 0; i < 70; i++) { const a = r.r(-PI, 0), d = r.r(70, 330), x = town.x + Math.cos(a) * d * 1.2, z = town.z + Math.sin(a) * d * .8 + 60; if (zc(x) - z < 30 || Math.abs(x - HX) < 18) continue; const y = groundY(x, z); if (y < 2) continue;
        wdHouse(x, z, y, r.r(9, 15), r.r(8, 10), r.r(6, 10), r.r(-.3, .3) + (r() < .5 ? 0 : PI / 2), r.pick(['#ddd6c4', '#c9bea8', '#9c8670', '#b8a48c', '#e6e0d0']), r.pick(['#4c4f55', '#5a5650', '#7a4a38']), { pitch: r.r(.9, 1.2), chim: G.q.detail > 0 }); }
      wdChurch(town.x + 110, town.z - 150, groundY(town.x + 110, town.z - 150), .2, 1, '#bfb7a4', '#4f5257');
      for (let i = 0; i < 4; i++) { const x = HX - 100 + i * 70, z = qz - 70; wdLight(x, groundY(x, z) + 5, z, '#ffc070', 5, 0); }
    }
    // villages, farms, windmills
    for (const v of vil) { const y = groundY(v.x, v.z); wdChurch(v.x, v.z, y, r() * 3, .85, '#c2b8a2', '#5a5652');
      for (let i = 0; i < 16; i++) { const a = r() * TAU, d = r.r(40, 130), x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d; wdHouse(x, z, groundY(x, z), r.r(9, 14), r.r(7, 9), r.r(5, 7.5), a + PI / 2, r.pick(['#ddd6c4', '#b8a48c', '#9c8670', '#c9bea8']), r.pick(['#6e5a3a', '#4c4f55', '#7a4a38', '#8a7a52']), { pitch: 1.15 }); } }
    for (const f of farms) { const y = groundY(f.x, f.z), yaw = r() * 3; wdHouse(f.x, f.z, y, 13, 8, 6.5, yaw, r.pick(['#ddd6c4', '#c9bea8', '#a8927a']), r.pick(['#4c4f55', '#7a4a38', '#8a7a52']), { pitch: 1.1 }); const [bx, bz] = wdLocP(f.x, f.z, yaw, 22, 14); wdHouse(bx, bz, groundY(bx, bz), 24, 12, 6, yaw + PI / 2, '#5a4636', '#3e3a36', { pitch: .9 }); }
    for (const m of mills) wdWindmill(m.x, m.z, groundY(m.x, m.z), Math.atan2(-WD.wdx, -WD.wdz) + PI, r.pick(['#d8d2c4', '#6a4a38']));
    // coastal batteries: casemates with long guns, an observation post, searchlights
    const beams = [];
    for (const b of bats) { const y = groundY(b.x, b.z); for (const o of [-34, 0, 34]) wdBunker(b.x + o, b.z + 8, groundY(b.x + o, b.z + 8) - 1.2, PI, 13, 11, 4.6, '#8e8b80', 16);
      const t = wdDest('tower', b.x, y, b.z - 30, 12, 4, 120, { anim: 'topple', col: 0x8e8b80 }); wdKit('box', wdM(b.x, y - 1, b.z - 30, 6, 11, 6), '#8e8b80', t); wdKit('box', wdM(b.x, y + 8, b.z - 26.9, 5, 1, .2), '#121314', t); wdBox(b.x, y + 5, b.z - 30, 3, 6, 3, 0, t);
      beams.push({ x: b.x + 50, y: y + 1, z: b.z + 20, ph: b.x * .001 }); }
    // the radar station: four tall transmitter masts, two receiver masts, huts
    WD.masts = [];
    for (let i = 0; i < 4; i++) { const [x, z] = wdLocP(radar.x, radar.z, .1, -150 + i * 100, 0), y = groundY(x, z); wdLattice(x, z, y, 108, '#6a6a66', { base: 11, arms: 16, hp: 320 }); WD.masts.push({ x, z, y, h: 108 }); }
    for (let i = 0; i < 2; i++) { const [x, z] = wdLocP(radar.x, radar.z, .1, -60 + i * 120, -170), y = groundY(x, z); wdLattice(x, z, y, 66, '#6b5a48', { base: 6, hp: 180 }); }
    for (let i = 0; i < 4; i++) { const [x, z] = wdLocP(radar.x, radar.z, .1, -130 + i * 80, 60); wdQuonset(x, z, groundY(x, z), .1, 5, 20, '#5e6450'); }
    wdBunker(radar.x, radar.z - 90, groundY(radar.x, radar.z - 90) - 1, .1, 16, 10, 4, '#8a877c', 0);
    beams.push({ x: radar.x + 60, y: groundY(radar.x + 60, radar.z + 90) + 1, z: radar.z + 90, ph: .5 }, { x: town.x + 140, y: groundY(town.x + 140, town.z - 40) + 1, z: town.z - 40, ph: .9 });
    wdBeams(beams);
    // barrage balloons over the harbour and the radar station
    WD.balloons = [];
    for (let i = 0; i < 8; i++) { const c = i < 4 ? town : radar, a = i * 1.7, d = r.r(120, 300), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d * .7 + (i < 4 ? 80 : 0), gy = Math.max(0, groundY(x, z)); wdBalloon(x, z, gy, r.r(280, 420)); WD.balloons.push({ x, z }); }
    // ships offshore: a destroyer patrolling, two coasters at anchor
    { const wk = []; wk.push(wdShip(sb, null, 900, zc(900) + 900, -PI / 2 + .1, 'destroyer', r)); for (const x of [-1100, -300]) { const z = zc(x) + 700; if (wdTerrY(x, z) < -14) wk.push(wdShip(sb, null, x, z, 1.2, 'cargo', r)); } wdWakes(wk.slice(0, 1)); }
    sb.mesh(wdStaticMat(), false);
    // hedgerow trees and copses
    const ht = []; for (const [cx, cz, hw, hd, yaw] of hedges) { if (rt() > .45 * G.q.trees + .1) continue; const k = rt.r(-1, 1), side = rt() < .5, [x, z] = wdLocP(cx, cz, yaw, side ? k * hw : hw * (rt() < .5 ? -1 : 1), side ? hd * (rt() < .5 ? -1 : 1) : k * hd); ht.push([x, groundY(x, z), z, rt.r(.8, 1.3)]); }
    const cop = wdScatter(rt, Math.round(5000 * G.q.trees), S * 1.2, (x, z, y, sl) => y > 4 && n.fbm(x / 260, z / 260, 2) > .3 && !busy(x, z));
    wdTrees('tree', ht.concat(cop.slice(0, 900).map(p => [p[0], p[1], p[2], rt.r(.9, 1.4)])), rt);
    WD.flakK = 1;
    prog(.65); await wdYield();
  },
  gates() {
    const zc = WD.zc, M = WD.mouth, ms = WD.masts, mills = WD.mills, race = [];
    for (const x of [1900, 1350, 800, 250]) race.push({ x, z: zc(x) + 110, h: 42 });
    race.push({ x: M.x, z: M.z + 120, h: 40 }, { x: M.x, z: M.z - 60, h: 40 }, { x: WD.town.x, z: WD.town.z - 120, h: 70 }, { x: -450, z: -650, h: 60 });
    race.push({ x: mills[4].x + 60, z: mills[4].z - 90, h: 50 }, { x: -1800, z: zc(-1800) + 110, h: 42 }, { x: -1950, z: -700, h: 60 }, { x: mills[1].x + 70, z: mills[1].z, h: 55 },
      { x: mills[2].x - 60, z: mills[2].z - 80, h: 50 }, { x: ms[0].x - 120, z: ms[0].z - 160, h: 60 }, { x: mills[3].x - 70, z: mills[3].z + 60, h: 55 }, { x: 2200, z: zc(2200) - 200, h: 60 });
    const course = [];
    for (const m of [mills[1], mills[2]]) course.push({ x: m.x - 40, z: m.z + 50, h: 40 }, { x: m.x + 40, z: m.z - 50, h: 40 });
    ms.forEach((m, i) => course.push({ x: m.x + 50, z: m.z + (i % 2 ? 70 : -70), h: 45 }));
    course.push({ x: 300, z: -300, h: 50 }, { x: WD.town.x + 40, z: WD.town.z - 250, h: 60 }, { x: WD.town.x, z: WD.town.z, h: 50 }, { x: M.x, z: M.z - 60, h: 34 }, { x: M.x, z: M.z + 140, h: 34 });
    for (const x of [-450, -750, -1050, -1350, -1650]) course.push({ x, z: zc(x) + 70, h: 36 });
    return { race, course: course.slice(0, 30) };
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
  W.cloudQ = G.q.clouds; wdClouds((B.clouds ? B.clouds(r) : wdCloudField(r)).concat(wdPlumePuffs(r)));
  const gates = B.gates(r); W.rawGates = gates;
  const world = { id: map.id, map, size: map.size, ceil: map.ceil, time: W.time, weather: W.weather, water: W.water, seed, dest: W.dest, lightning: -99, tallest: 0,
    spawns: [], zones: [], raceGates: [], courseGates: [] };
  world.raceGates = wdGateFix(gates.race, true, 45);
  world.courseGates = o.menu ? [] : wdGateFix(gates.course, false, 32);
  world.spawns = wdSpawns(B.spawnR || .36); world.zones = wdZones(B.zoneR || .27);
  W.exact = null; prog(.9); await wdYield(); if (WD !== W) return WORLD;
  wdAtmos(); world.tallest = W.tallest; WORLD = world; world.buildMs = W.buildMs = Math.round(performance.now() - t0);
  stepWorld(0, G.cam.position);
  if (typeof VIEW !== 'undefined' && VIEW === 'world') { window.SB_WD = W; window.__gy = groundY; window.__wc = worldCollide; window.__wh = worldHit; window.__bw = buildWorld; window.__dw = disposeWorld; window.__wq = worldQuality; window.__wp = worldProbe; window.__st = setTimeOfDay; window.__sw = setWeather; }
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
  wdCloudStep(dt, cam); wdWeatherStep(dt, cam); wdDestStep(dt, cam); wdFlakStep(dt, cam);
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
    let x = 0; for (let i = 0; i < 2; i++) { const nx = x + .8 + i * .6; bl.add(new THREE.CylinderGeometry(.38 - i * .08, .5 - i * .08, 7.6, 4, 1, true), wdM((x + nx) / 2, i * 7.6 + 3.8, 0, 1, 1, 1, 0, 0, -Math.atan2(nx - x, 7.6)), trunk); x = nx; }
    const leaf = wdC('#3f7f2e'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bl.add(new THREE.ConeGeometry(1.3, 7.5, 3, 1, true).rotateX(PI).translate(0, 3.75, 0).scale(1, 1, .3), wdM(x, 15, 0, 1, 1, 1, a, 0, 0).multiply(wdM(0, 0, 0, 1, 1, 1, 0, 1.15 + (i % 2) * .3, 0)), leaf); }
  } else if (kind === 'pine') {
    bl.add(new THREE.CylinderGeometry(.35, .5, 4, 4, 1, true).translate(0, 2, 0), new THREE.Matrix4(), trunk);
    const g = wdC('#1d3b2b'), sn = wdC('#e3edf3');
    for (let i = 0; i < 3; i++) bl.add(new THREE.ConeGeometry(4.2 - i * 1.1, 6 - i, 5, 1, true).translate(0, 3 + i * 3.6 + (6 - i) / 2, 0), new THREE.Matrix4(), g, (x, y, z, ny) => { const k = cl((ny - .55) * 3, 0, 1) * (y > 6 ? .75 : .4); return [lp(g.r, sn.r, k), lp(g.g, sn.g, k), lp(g.b, sn.b, k)]; });
  } else {
    bl.add(new THREE.CylinderGeometry(.5, .8, 6, 4, 1, true).translate(0, 3, 0), new THREE.Matrix4(), trunk);
    const g = wdC(kind === 'shrub' ? '#857c48' : '#3d7a35'); bl.add(new THREE.IcosahedronGeometry(4.6, 0).scale(1, .85, 1).translate(0, 9, 0), new THREE.Matrix4(), g); bl.add(new THREE.OctahedronGeometry(3.4, 0).translate(2.2, 7.5, 1.5), new THREE.Matrix4(), g);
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
  list.forEach((t, i) => { im.setMatrixAt(i, wdM(t[0], Math.min(t[1], wdMeshY(t[0], t[2])) - .5, t[2], t[3], t[3] * r.r(.85, 1.15), t[3], r() * TAU)); c.setRGB(r.r(.8, 1.1), r.r(.85, 1.1), r.r(.8, 1)); im.setColorAt(i, c); });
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
