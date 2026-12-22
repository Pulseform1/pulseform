/* ---------- 12-world: the six modern maps ----------
   Terrain: one heightfield per map (fine cells over the play area, coarse cells out to the horizon), vertex colours plus a
   tiling 256² detail texture in the shader (patches, clumps, grain, side-on rock with strata, patchy snow, forest canopy,
   per-pixel bump); a horizon skirt carries the edge on to ~30 km and the ground fog fades to a haze colour below the horizon.
   groundY() samples the stored grid with the mesh's own triangles.
   Flats: runways, taxiways, aprons, helipads and platform decks are exact flat surfaces (groundY returns their height,
   the mesh is forced flat under them at every quality level). Approach corridors are kept below a 3-degree glide path.
   Sky: a gradient dome shader (sun, moon, stars, cirrus) whose horizon is the fog colour; an env map is baked from it.
   Water: a camera-following grid, denser near the camera, with waves in the vertex shader (groundY knows the same waves);
   mountain lakes and reservoirs are separate flat water discs that groundY also knows.
   Clouds: one instanced billboard mesh (drifting, sorted, rising plumes, storm towers); weather particles wrap around the camera.
   Scenery: a shared instanced kit (box, windowed box, glass curtain wall, cylinder, sphere, cone, roof, rock); pavements
   (runways with markings, taxiways, aprons, pads, draped road ribbons) share one 512 px atlas; lights are one Points draw (runway, approach, city).
   Collisions: a hash grid of colliders (box, sphere, tapered cylinder) with a per-cell top height. */
let WORLD = null, WD = null;
const WD_CELL = 200, WD_PAD = 80;
const wdS = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function wdC(h) { return new THREE.Color(h).convertSRGBToLinear(); }
function wdCD(h) { return new THREE.Color(h); }
function wdM(x, y, z, sx, sy, sz, ry, rx, rz) { EU.set(rx || 0, ry || 0, rz || 0, 'YXZ'); QQ.setFromEuler(EU); V1.set(x, y, z); V2.set(sx, sy, sz); return new THREE.Matrix4().compose(V1, QQ, V2); }
/* builds run one at a time; a newer request stops an older build at its next yield (it threw WD_STOP) */
let WD_GEN = 0, WD_Q = Promise.resolve(), WD_MQ = 0; const WD_STOP = { stop: 1 };
const wdYield = () => new Promise(r => setTimeout(r)).then(() => { if (WD && WD.gen && WD.gen !== WD_GEN) throw WD_STOP; });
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
  const F = WD.flats; for (let i = 0; i < F.length; i++) { const f = F[i]; if (!f.soft && Math.abs(x - f.x) < f.br && Math.abs(z - f.z) < f.br && wdInFlat(f, x, z, 0)) return f.y; }
  let y = wdTerrY(x, z);
  const L = WD.lakes; for (let i = 0; i < L.length; i++) { const l = L[i], dx = x - l.x, dz = z - l.z; if (dx * dx + dz * dz < l.R2 && y < l.y && (!l.f || l.f(x, z))) y = l.y; }
  if (WD.water !== null) { const w = WD.water + (WD.wave ? wdWave(x, z, G.t) : 0); if (w > y) y = w; }
  return y;
}
// flat surfaces: rectangles in a yawed frame (local z along the length) or circles; deck = elevated (no terrain change)
function wdInFlat(f, x, z, m) { const dx = x - f.x, dz = z - f.z; if (f.t === 'c') return dx * dx + dz * dz <= (f.r + m) * (f.r + m); const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c; return Math.abs(lx) <= f.hw + m && Math.abs(lz) <= f.hl + m; }
function wdFlatD(f, x, z) { const dx = x - f.x, dz = z - f.z; if (f.t === 'c') return Math.sqrt(dx * dx + dz * dz) - f.r; const lx = dx * f.c - dz * f.s, lz = dx * f.s + dz * f.c, ex = Math.abs(lx) - f.hw, ez = Math.abs(lz) - f.hl; return ex > 0 && ez > 0 ? Math.hypot(ex, ez) : Math.max(ex, ez); }
function wdFlatR(x, z, yaw, hw, hl, y, o) { const f = Object.assign({ t: 'r', x, z, yaw, c: Math.cos(yaw), s: Math.sin(yaw), hw, hl, y, br: Math.hypot(hw, hl) + 1, m0: 40, bd: 220 }, o || {}); WD.flats.push(f); return f; }
function wdFlatC(x, z, r, y, o) { const f = Object.assign({ t: 'c', x, z, r, y, br: r + 1, m0: 12, bd: Math.max(70, r * 1.4) }, o || {}); WD.flats.push(f); return f; }
/* applied at the end of a map's height function: approach corridors stay under a ~3 degree path, then flats blend in.
   The terrain under a flat sits .25 m below its surface (the pavement is drawn at the surface). */
function wdFlatH(h, x, z) {
  for (const f of WD.flats) {
    if (f.deck) continue;
    if (f.app) { const dx = x - f.x, dz = z - f.z, lx = dx * f.c - dz * f.s, u = Math.abs(dx * f.s + dz * f.c) - f.hl;
      if (u > -f.hl && u < f.app + 600) { const uu = Math.max(0, u), wv = 160 + uu * .2, k = wdS(wv + 350 + uu * .1, wv, Math.abs(lx)) * wdS(f.app + 600, f.app, u); if (k > 0) { const cap = f.y - 2 + uu * .042 + Math.max(0, Math.abs(lx) - wv) * .5; if (h > cap) h = lp(h, cap, k); } } }
    const d = wdFlatD(f, x, z); if (d > f.m0 + f.bd) continue;
    if (f.cut) { if (h > f.y - .25) h = lp(f.y - .25, h, wdS(f.m0, f.m0 + f.bd, d)); }
    else h = lp(f.y - .25, h, wdS(f.m0, f.m0 + f.bd, d));
  }
  return h;
}
function wdTerrN(x, z, out) {
  const e = 3, a = groundY(x - e, z), b = groundY(x + e, z), c = groundY(x, z - e), d = groundY(x, z + e);
  return (out || new THREE.Vector3()).set(a - b, 2 * e, c - d).normalize();
}
const WD_TERR_V = `
#include <common>
attribute float aF; varying vec3 vWP; varying vec3 vWN; varying float vF;`;
const WD_TERR_F = `
#include <common>
uniform vec3 uRock, uVar, uCan, uGnd; uniform float uFar; varying float vF; uniform float uRockA, uRockB, uStrata, uSnowLine, uGME, uClump, uDet, uGs; uniform sampler2D uGM, uDT; varying vec3 vWP; varying vec3 vWN;` + WD_GLN;
/* natural colour from the vertices, painted ground (fields, roads, airstrips, towns) from the ground map, then a tiling detail texture
   at three scales (large patches of drier / lusher cover, mid-scale bush clumps and hummocks, fine grain), slope rock sampled
   side-on (no stretched streaks on cliffs) with strata and cracks, patchy snow that slides off steep faces; the texture's stored
   slopes tilt the per-pixel normal (world-space bump: hummocks, ledges, rock grain) near the camera */
const WD_TERR_C = `
#include <color_fragment>
vec3 wdG = vec3(0.);
{ float dist = distance(vWP, cameraPosition), ff = 1. - smoothstep(60., 700., dist), fm = 1. - smoothstep(400., 5200., dist);
  vec3 nn = normalize(vWN), fn = normalize(cross(dFdx(vWP), dFdy(vWP))); float slope = max(1. - nn.y, (1. - abs(fn.y)) * .92);
  float wn = wdN(vWP.xz * .011) * .55 + wdN(vWP.xz * .053) * .45;
  vec4 tL = texture2D(uDT, vWP.xz * .00037 + .31), tM = texture2D(uDT, vWP.xz * .0029), tF = texture2D(uDT, vWP.xz * .027 + .5), tW = vec4(.5), tC = vec4(.5);
  float rk = smoothstep(uRockA, uRockB, slope + (wn - .5) * .1 + (tM.r - .5) * .14 + (tL.r - .5) * .06), gmA = 0.;
  vec3 c = diffuseColor.rgb;
  c *= mix(vec3(.86, .93, .9), uVar, smoothstep(.3, .72, tL.r * .6 + tM.r * .4));
  if (uGME > 0.) { vec2 gu = vWP.xz / (2. * uGME) + .5; if (gu.x > 0. && gu.x < 1. && gu.y > 0. && gu.y < 1.) { vec4 g = texture2D(uGM, gu); gmA = g.a * (1. - rk * .8); c = mix(c, pow(g.rgb, vec3(2.2)) * (.94 + .12 * tM.r), gmA); } }
  float nat = 1. - gmA;
  c *= 1. - uClump * (1. - smoothstep(.06, .28, tM.a)) * fm * nat * smoothstep(.25, .65, tL.r + (tF.r - .5) * .3);
  c *= mix(1., .8 + .4 * tF.r, ff * uDet);
  /* forest canopy: crowns from the cellular channel, a ragged edge, darker gaps; reads as dense woodland from any height */
  float fo = vF * nat * (1. - rk * .8);
  if (fo > .02) { tC = texture2D(uDT, vWP.xz * .0047 + .2); float crown = 1. - smoothstep(.04, .42, tC.a), ed = smoothstep(.2, .55, fo + (tC.r - .5) * .55 + (tM.r - .5) * .2);
    c = mix(c, uCan * (.5 + .75 * crown) * (.82 + .36 * tM.r) * (.9 + .2 * tL.r), ed); fo = ed; } else fo = 0.;
  /* rock: sampled side-on (two projections blended by the facing) only where there is rock */
  vec3 gR = vec3(0.);
  if (rk > .001) { float bx = abs(nn.x) / (abs(nn.x) + abs(nn.z) + 1e-4); vec4 tA = texture2D(uDT, vWP.xy * vec2(.0062, .011) + .13), tB = texture2D(uDT, vWP.zy * vec2(.0062, .011) + .71); tW = mix(tA, tB, bx);
    vec2 gA = (tA.gb * 2. - 1.) * uGs * vec2(.0062, .011) * 1.8, gB = (tB.gb * 2. - 1.) * uGs * vec2(.0062, .011) * 1.8; gR = vec3(gA.x, gA.y, 0.) * (1. - bx) + vec3(0., gB.y, gB.x) * bx;
    vec3 rc = uRock * (1. + uStrata * (sin(vWP.y * .3 + wn * 4. + tW.r * 2.5) * .16 + sin(vWP.y * .071 + 1.3) * .12)) * (.68 + .6 * tW.r) * (1. - .35 * (1. - smoothstep(.03, .16, tW.a)));
    c = mix(c, rc, rk); }
  c *= .86 + .28 * wn;
  float sn = 0.;
  if (uSnowLine < 9000.) { float sl = vWP.y + (wn - .5) * 200. + (tM.r - .5) * 280. + (tL.r - .5) * 160. + (tF.r - .5) * 40. * ff;
    sn = smoothstep(uSnowLine - 40., uSnowLine + 110., sl) * (1. - smoothstep(.34, .6, slope + (tM.r - .5) * .3 + (tF.r - .5) * .12));
    c = mix(c, vec3(.86, .9, .95) * (.9 + .1 * tF.r) * (.94 + .06 * tM.r), sn); }
  diffuseColor.rgb = c;
  vec2 gF = (tF.gb * 2. - 1.) * uGs * .027 * 1.1 * ff * uDet, gM = (tM.gb * 2. - 1.) * uGs * .0029 * 6. * fm;
  wdG = (vec3(gF.x + gM.x, 0., gF.y + gM.y) * nat * (1. - rk) + gR * rk * fm) * (1. - sn * .6);
  if (fo > 0.) wdG = mix(wdG, vec3(tC.g * 2. - 1., 0., tC.b * 2. - 1.) * uGs * .0047 * 5. * fm, fo); }`;
/* tiling 256² detail texture (built once): r = hummocky height (fbm + pebbles), g/b = its slope along u/v (scaled by uGs),
   a = cellular distance (bush clumps / rock cracks); every channel tiles */
let WD_DT = null, WD_DTG = 1;
function wdDetTex() {
  if (WD_DT) return WD_DT;
  const N = 256, hs = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s + 1, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, P, s) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), i0 = ((i % P) + P) % P, j0 = ((j % P) + P) % P, i1 = (i0 + 1) % P, j1 = (j0 + 1) % P;
    return lp(lp(hs(i0, j0, s), hs(i1, j0, s), u), lp(hs(i0, j1, s), hs(i1, j1, s), u), v); };
  const fbm = (x, y, P, o, s) => { let t = 0, a = 1, w = 0; for (let k = 0; k < o; k++) { const q = P << k; t += vn(x * q, y * q, q, s + k * 13) * a; w += a; a *= .5; } return t / w; };
  const wor = (x, y, C, s) => { const gx = x * C, gy = y * C, i = Math.floor(gx), j = Math.floor(gy); let d = 9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const ii = ((i + a) % C + C) % C, jj = ((j + b) % C + C) % C; d = Math.min(d, Math.hypot(i + a + hs(ii, jj, s) - gx, j + b + hs(ii, jj, s + 7) - gy)); } return d; };
  const H = new Float32Array(N * N), W = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, k = j * N + i, w2 = wor(u, v, 24, 5);
    H[k] = fbm(u, v, 4, 5, 1) * .84 + (1 - Math.min(1, w2)) * .16; W[k] = Math.min(wor(u, v, 14, 70), w2 * 1.6); }
  const norm = a => { let lo = 1e9, hi = -1e9; for (const x of a) { lo = Math.min(lo, x); hi = Math.max(hi, x); } for (let k = 0; k < a.length; k++) a[k] = (a[k] - lo) / (hi - lo || 1); };
  norm(H); norm(W);
  const gx = new Float32Array(N * N), gz = new Float32Array(N * N); let gm = 1e-6;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i; gx[k] = (H[j * N + (i + 1) % N] - H[j * N + (i + N - 1) % N]) * N / 2; gz[k] = (H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i]) * N / 2; gm = Math.max(gm, Math.abs(gx[k]), Math.abs(gz[k])); }
  const d = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { d[k * 4] = Math.round(H[k] * 255); d[k * 4 + 1] = Math.round((gx[k] / gm * .5 + .5) * 255); d[k * 4 + 2] = Math.round((gz[k] / gm * .5 + .5) * 255); d[k * 4 + 3] = Math.round(W[k] * 255); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  WD_DTG = gm;
  return (WD_DT = t);
}
/* fog for the ground and the sea: reaches further when the camera is high (the horizon skirt fills the extra distance) and fades
   toward a ground-haze colour below the horizon, so distant country never reads as a pale void */
function wdFogFrag() {
  return '#ifdef USE_FOG\nfloat wdFar = min(fogFar * (1. + .6 * clamp((cameraPosition.y - 400.) / 3000., 0., 1.)), uFar * .97); vec3 wdFogC = mix(fogColor, uGnd, smoothstep(-.02, -.35, normalize(vWP - cameraPosition).y));\n#endif\n'
    + THREE.ShaderChunk.fog_fragment.replace('smoothstep( fogNear, fogFar,', 'smoothstep( fogNear, wdFar,').replace('fogColor, fogFactor', 'wdFogC, fogFactor');
}
function wdTerrMat(o) {
  const m = wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, envMapIntensity: .6 })); m.extensions = { derivatives: true };
  const v = o.vary || [1.13, 1.05, .8];
  const u = { uRock: { value: wdC(o.rock || '#6b645c') }, uRockA: { value: o.ra ?? .32 }, uRockB: { value: o.rb ?? .55 }, uStrata: { value: o.strata || 0 }, uSnowLine: { value: o.snow || 1e4 }, uGM: { value: null }, uGME: { value: 0 },
    uDT: { value: wdDetTex() }, uCan: { value: wdC(o.canopy || '#26391f') }, uGs: { value: WD_DTG }, uVar: { value: new THREE.Vector3(v[0], v[1], v[2]) }, uClump: { value: o.clump ?? .2 }, uDet: { value: o.det ?? 1 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.uniforms.uGnd = WD.U.uGnd; s.uniforms.uFar = WD.U.uFar;
    s.vertexShader = s.vertexShader.replace('#include <common>', WD_TERR_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vF = aF;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', WD_TERR_F).replace('#include <color_fragment>', WD_TERR_C)
      .replace('#include <fog_fragment>', wdFogFrag()).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 gv = (viewMatrix * vec4(wdG, 0.)).xyz; normal = normalize(normal - (gv - dot(gv, normal) * normal)); }');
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
  const N = o.N || G.q.terrain, A = wdAxis(o.half, o.inner, N, o.f || .7), n = N + 1, H = new Float32Array(n * n), xs = A.xs;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = hf(xs[i], xs[j]);
  /* every grid vertex within ~1.6 cells of a flat sits exactly at its level, so the mesh triangles under a runway or pad are flat at any quality */
  for (const f of WD.flats) {
    if (f.deck || f.soft) continue;
    const m = 1.6 * A.dOut, i0 = Math.floor(wdIdx(A, f.x - f.br - m)), i1 = Math.ceil(wdIdx(A, f.x + f.br + m)), j0 = Math.floor(wdIdx(A, f.z - f.br - m)), j1 = Math.ceil(wdIdx(A, f.z + f.br + m));
    for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) {
      const x = xs[i], z = xs[j], c = Math.abs(x) < A.inner && Math.abs(z) < A.inner ? A.dIn : A.dOut;
      if (wdFlatD(f, x, z) <= 1.6 * c) H[j * n + i] = f.cut ? Math.min(H[j * n + i], f.y - .25) : f.y - .25;
    }
  }
  WD.grid = { A, H }; WD.exact = hf;
  const pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), out = [0, 0, 0], fo = new Float32Array(n * n);
  if (!o.forest) o.forest = () => 0; WD.forest = o.forest;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, x = xs[i], z = xs[j], h = H[k];
    const i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(N, j + 1);
    let nx = -(H[j * n + i1] - H[j * n + i0]) / (xs[i1] - xs[i0]), nz = -(H[j1 * n + i] - H[j0 * n + i]) / (xs[j1] - xs[j0]), ny = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z; nor[k * 3] = nx; nor[k * 3 + 1] = ny; nor[k * 3 + 2] = nz; if (fo) fo[k] = o.forest(x, z, h, 1 - ny);
    cf(x, z, h, 1 - ny, out); col[k * 3] = out[0]; col[k * 3 + 1] = out[1]; col[k * 3 + 2] = out[2];
  }
  const idx = new Uint32Array(N * N * 6); let q = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const g = wdOwn(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aF', new THREE.BufferAttribute(fo, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, wdTerrMat(o)); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; WD.root.add(mesh); WD.terrain = mesh;
  wdHorizon(cf, o); return mesh;
}
/* the horizon skirt: rings running out radially from every boundary vertex of the terrain grid (so the seam is exact) to ~30 km,
   carrying the edge on as lower, rolling distant country (or sea floor under the ocean) that the fog swallows; same material */
function wdHorizon(cf, o) {
  const T = WD.grid, A = T.A, N = A.N, n1 = N + 1, H = T.H, xs = A.xs, E = A.half, nz = noise2(hash32(WD.id + ':hz')), wl = WD.water ?? (o.sea ?? null);
  const rad = [0, 700, 1700, 3200, 5500, 9000, 15000, 24000], nR = rad.length, edge = [];
  for (let i = 0; i < N; i++) edge.push([xs[i], -E, H[i]]);
  for (let j = 0; j < N; j++) edge.push([E, xs[j], H[j * n1 + N]]);
  for (let i = N; i > 0; i--) edge.push([xs[i], E, H[N * n1 + i]]);
  for (let j = N; j > 0; j--) edge.push([-E, xs[j], H[j * n1]]);
  const M = edge.length, pos = new Float32Array(M * nR * 3), col = new Float32Array(M * nR * 3), fo = new Float32Array(M * nR), out = [0, 0, 0], hs = new Float32Array(M), W = 7;
  /* the edge heights smoothed along the rim, so land and sea columns blend instead of making walls; on sea maps the land runs
     on for a few km and then sinks under the ocean along a ragged far coast */
  for (let m = 0; m < M; m++) { let t = 0; for (let d = -W; d <= W; d++) t += edge[(m + d + M) % M][2]; hs[m] = t / (2 * W + 1); }
  for (let m = 0; m < M; m++) {
    const [x0, z0, h0] = edge[m], l = Math.hypot(x0, z0), dx = x0 / l, dz = z0 / l, hm = hs[m], r1 = 1200 + 3800 * cl(nz(x0 / 2600, z0 / 2600) + .5, 0, 1);
    for (let k = 0; k < nR; k++) {
      const x = x0 + dx * rad[k], z = z0 + dz * rad[k], f = wdS(0, 2600, rad[k]);
      let far = hm * (.5 + .4 * (nz.fbm(x / 7000, z / 7000, 3) + .5)) + 380 * nz.ridge(x / 3800, z / 3800, 4) * wdS(-50, 250, hm - (wl ?? 0));
      if (wl !== null) far = hm < wl + 1 ? Math.min(hm, wl - 40) : lp(far, wl - 40, wdS(r1, r1 + 2600, rad[k]));
      const h = lp(h0, far, f) - wdS(9000, 24000, rad[k]) * (wl !== null ? 0 : 120), q = (m * nR + k) * 3;
      pos[q] = x; pos[q + 1] = h; pos[q + 2] = z;
      cf(x, z, h, .08 + .1 * f, out); fo[q / 3] = o.forest(x, z, h, .1); col[q] = out[0]; col[q + 1] = out[1]; col[q + 2] = out[2];
    }
  }
  const idx = new Uint32Array(M * (nR - 1) * 6); let q = 0;
  for (let m = 0; m < M; m++) { const m2 = (m + 1) % M; for (let k = 0; k < nR - 1; k++) { const a = m * nR + k, b = m2 * nR + k; idx[q++] = a; idx[q++] = b; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = b; idx[q++] = b + 1; } }
  const g = wdOwn(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aF', new THREE.BufferAttribute(fo, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, WD.terrain.material); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; WD.root.add(mesh); WD.horizon = mesh;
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
function wdFlatAt(x, z) { for (const f of WD.flats) if (!f.soft && Math.abs(x - f.x) < f.br && Math.abs(z - f.z) < f.br && wdInFlat(f, x, z, 0)) return f; return null; }
// a sphere against everything solid: terrain/water/cloud sea, buildings, ships, islands, arches, lava bombs
function worldCollide(p, r) {
  if (!WD || !WD.ready) return null;
  const gy = groundY(p.x, p.z);
  if (p.y - r < gy) return { y: gy, n: WD.sea !== null || (WD.water !== null && gy <= WD.water + 6) || wdFlatAt(p.x, p.z) ? new THREE.Vector3(0, 1, 0) : wdTerrN(p.x, p.z), d: gy - (p.y - r), ground: true };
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
  night: { el: 38, zen: '#070c1e', hor: '#1c2740', sun: '#a8bce6', sunI: .5, sky: '#3e5680', gnd: '#161a26', hemiI: .75, exp: 1.18, star: 1, night: 1, cl: '#5c6b8e', cs: '#222a3e', moon: 1 },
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
  bay: { az: 2.3, tint: '#c9d2da', tk: .25, cb: [900, 2000], gh: '#6f7a62' },
  alps: { az: 2.6, tint: '#c8d2de', tk: .3, sunK: .9, cb: [1900, 3300], gh: '#7a8088' },
  coral: { az: 2.1, tint: null, cb: [700, 1700], gh: '#4a7a88' },
  mesa: { az: 1.9, tint: '#e6cfa4', tk: .4, cb: [2000, 3200], gh: '#a87a58' },
  sierra: { az: 2.4, tint: '#c4d0d6', tk: .25, cb: [1700, 2900], gh: '#62705e' },
  fjords: { az: 2.8, tint: '#c2ccd4', tk: .35, sunK: .85, cb: [1000, 2200], gh: '#4e6670' },
};
const WD_SKY_V = `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }`;
const WD_SKY_F = `uniform vec3 uZen, uHor, uSun, uSunC, uGnd; uniform float uStars, uMoon, uFlash, uCirrus, uT, uLin, uHaze, uIn; uniform vec3 uInC; varying vec3 vD;` + WD_GLN + `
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
  col = mix(col, uGnd, smoothstep(-.02, -.35, y));
  col += uFlash * vec3(.5, .55, .7) * (.4 + .6 * smoothstep(-.1, .4, y));
  col = mix(col, uInC, uIn * (1. - uLin));
  vec4 o = vec4(col, 1.); if (uLin > .5) o = linearToOutputTexel(vec4(pow(max(col, 0.), vec3(2.2)), 1.)); gl_FragColor = o;
}`;
function wdSkyMat(lin) {
  return wdOwn(new THREE.ShaderMaterial({ uniforms: Object.assign({}, WD.SU, { uLin: { value: lin ? 1 : 0 } }), vertexShader: WD_SKY_V, fragmentShader: WD_SKY_F, side: THREE.BackSide, depthWrite: false, fog: false }));
}
function wdSky() {
  const U = WD.SU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color() },
    uStars: { value: 0 }, uMoon: { value: 0 }, uFlash: { value: 0 }, uIn: { value: 0 }, uInC: { value: new THREE.Color() }, uCirrus: { value: .5 }, uT: WD.U.uT, uHaze: { value: 0 }, uGnd: WD.U.uGnd };
  const g = wdOwn(new THREE.SphereGeometry(1000, 32, 16));
  const m = new THREE.Mesh(g, wdSkyMat(false)); m.frustumCulled = false; m.renderOrder = -10; WD.root.add(m); WD.sky = m;
  WD.envScene = new THREE.Scene(); WD.envScene.add(new THREE.Mesh(g, wdSkyMat(true)));
}
function wdLum(c) { return c.r * .3 + c.g * .59 + c.b * .11; }
// applies WORLD.time + WORLD.weather to sky, fog, lights, clouds, water, emissives
function wdAtmos() {
  const T = WD_TIME[WD.time] || WD_TIME.day, X = WD_WX[WD.weather] || WD_WX.clear, L = WD_LOOK[WD.id] || WD_LOOK.bay, U = WD.U, SU = WD.SU;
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
  const far = (G.q.draw * .62 + 900) * X.fog * (WD.id === 'alps' || WD.id === 'mesa' ? 1.15 : 1);
  if (!G.scene.fog) G.scene.fog = new THREE.Fog(hor.getHex(), 10, 100);
  G.scene.fog.color.copy(hor); G.scene.fog.near = far * (X.fog < .3 ? .02 : .07); G.scene.fog.far = far;
  WD.fogBase = { c: hor.clone(), n: G.scene.fog.near, f: far };
  U.uFogC.value.copy(hor); U.uFogN.value = G.scene.fog.near; U.uFogF.value = far;
  U.uGnd.value.copy(hor).lerp(wdCD(L.gh || '#707868').multiplyScalar(cl(lit, .08, 1) * (1 - X.dark * .5)), .38 * (1 - X.grey * .6));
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
  if (WD.lakeMat) WD.lakeMat.color.copy(wdC(WD.lakeCol || '#1d4a5a')).lerp(wdC('#0a141c'), Math.min(.85, T.night * .7 + X.dark * 1.1));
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
uniform float uT, uAmp, uDepE, uWkN, uFar; uniform sampler2D uDep; uniform vec3 uShal, uGnd; uniform vec4 uWk[8]; varying vec3 vWP; varying float vWH;` + WD_GLN;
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
    s.uniforms.uT = U.uT; s.uniforms.uAmp = U.uAmp; s.uniforms.uDep = U.uDep; s.uniforms.uDepE = U.uDepE; s.uniforms.uShal = U.uShal; s.uniforms.uWk = U.uWk; s.uniforms.uWkN = U.uWkN; s.uniforms.uGnd = U.uGnd; s.uniforms.uFar = U.uFar;
    s.vertexShader = s.vertexShader.replace('#include <common>', WD_WATER_V)
      .replace('#include <beginnormal_vertex>', `vec3 wpos = (modelMatrix * vec4(position, 1.)).xyz; float wf = 1. - smoothstep(1300., 2600., distance(wpos.xz, cameraPosition.xz)); vec3 wv = wdWave(wpos.xz) * wf; vec3 objectNormal = normalize(vec3(-wv.y, 1., -wv.z));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += wv.x; vWP = wpos; vWH = wv.x / max(uAmp, .01);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', WD_WATER_F)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      { vec2 q = vWP.xz * .09; float e = .35; float h0 = wdN(q + uT * .3) + wdN(q * 2.3 - uT * .4) * .5;
        float hx = wdN(q + vec2(e, 0.) + uT * .3) + wdN((q + vec2(e, 0.)) * 2.3 - uT * .4) * .5, hz = wdN(q + vec2(0., e) + uT * .3) + wdN((q + vec2(0., e)) * 2.3 - uT * .4) * .5;
        float fade = 1. - smoothstep(300., 1800., distance(vWP, cameraPosition));
        normal = normalize(normal + (viewMatrix * vec4(h0 - hx, 0., h0 - hz, 0.)).xyz * .22 * fade); }`)
      .replace('#include <color_fragment>', WD_WATER_C).replace('#include <fog_fragment>', wdFogFrag());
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
  /* most strikes come out of the nearest storm tower when one is within reach, the rest anywhere around */
  let cx = cam.x, cz = cam.z, d0 = 500, d1 = 3200; if (WD.cells && WD.cells.length && R() < .65) { let best = null, bd = 9e3; for (const c of WD.cells) { const d = Math.hypot(c.x - cam.x, c.z - cam.z); if (d < bd) { bd = d; best = c; } } if (best) { cx = best.x; cz = best.z; d0 = 0; d1 = 700; } }
  const a = R() * TAU, d = rr(d0, d1), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, top = Math.max(cam.y + 300, (WD_LOOK[WD.id].cb[0] || 900) + 300), bot = groundY(x, z);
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
   box/cyl/cone/sph: lightly weathered plain surfaces; win: rendered walls with modern windows (a share lit at night);
   glass: curtain-wall towers (reflective glass, floor bands, mullions, lit offices at night);
   roof: a gable prism (ridge along local z) with tile/sheet courses; rock: boulders and falling pieces. */
const WD_KITS = ['box', 'win', 'glass', 'roof', 'cyl', 'cone', 'sph', 'rock'];
const WD_KSHADOW = { box: 1, win: 1, glass: 1, roof: 1 };
let WD_KG = null;
function wdKitGeo() {
  if (WD_KG) return WD_KG;
  const rock = new THREE.IcosahedronGeometry(1, 0); { const p = rock.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const k = .8 + .4 * Math.abs(Math.sin(p[i] * 7.1 + p[i + 1] * 3.3 + p[i + 2] * 5.7)); p[i] *= k; p[i + 1] *= k * .8; p[i + 2] *= k; } rock.computeVertexNormals(); }
  const roof = new THREE.BufferGeometry(), A = [-.5, 0, -.5], B = [.5, 0, -.5], C = [.5, 0, .5], D = [-.5, 0, .5], E = [0, 1, -.5], F = [0, 1, .5];
  roof.setAttribute('position', new THREE.Float32BufferAttribute([...A, ...D, ...F, ...A, ...F, ...E, ...B, ...E, ...F, ...B, ...F, ...C, ...A, ...E, ...B, ...D, ...C, ...F], 3)); roof.computeVertexNormals();
  WD_KG = { box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1).translate(0, .5, 0), sph: new THREE.SphereGeometry(1, 14, 9),
    cone: new THREE.CylinderGeometry(0, 1, 1, 12, 1).translate(0, .5, 0), rock, roof };
  WD_KG.win = WD_KG.glass = WD_KG.box; return WD_KG;
}
/* world position for instanced or plain meshes, for the weathering noise */
const WD_WP_V = `
#ifdef USE_INSTANCING
vWPk = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
#else
vWPk = (modelMatrix * vec4(transformed, 1.)).xyz;
#endif`;
const WD_WEATHER = `{ float wq = wdN(vWPk.xz * .13 + vWPk.y * .21) * .55 + wdN(vWPk.xy * .7 + vWPk.z * .53) * .45; diffuseColor.rgb *= .88 + .18 * wq; }`;
const WD_WIN_V = `
#include <common>
varying vec3 vWL; varying vec3 vWNo; varying float vWS; varying vec3 vWPk;`;
const WD_WIN_F = `
#include <common>
uniform float uNight; varying vec3 vWL; varying vec3 vWNo; varying float vWS; varying vec3 vWPk;` + WD_GLN;
const WD_WIN_C = `
#include <emissivemap_fragment>
{ float wall = step(abs(vWNo.y), .5); float u = abs(vWNo.x) > .5 ? vWL.z : vWL.x;
  vec2 g = vec2(u / 3.2, (vWL.y - .4) / 3.4); vec2 cell = floor(g), f = fract(g);
  vec2 fw = fwidth(g); float aa = clamp(1.6 - max(fw.x, fw.y) * 2.4, 0., 1.);
  float win = wall * step(.5, g.y) * mix(.36, step(.14, f.x) * step(f.x, .86) * step(.3, f.y) * step(f.y, .86), aa);
  float h = fract(sin(dot(cell + vWS * 97.3, vec2(12.9898, 78.233))) * 43758.5453);
  ${WD_WEATHER}
  diffuseColor.rgb *= 1. - (1. - smoothstep(0., 1.2, vWL.y)) * .2 * wall;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.05, .07, .09) + diffuseColor.rgb * .1, win * .92);
  roughnessFactor = mix(roughnessFactor, .12, win); metalnessFactor = mix(metalnessFactor, .5, win);
  totalEmissiveRadiance += win * mix(.2, step(.72, h) * (.55 + .7 * fract(h * 7.31)), aa) * uNight * mix(vec3(1., .72, .42), vec3(.85, .9, 1.), step(.9, h)) * .7; }`;
/* glass curtain wall: floors every 3.8 m (a spandrel band), mullions every 1.6 m, roof slab; offices light up in blocks at night */
const WD_GLASS_C = `
#include <emissivemap_fragment>
{ float wall = step(abs(vWNo.y), .5); float u = abs(vWNo.x) > .5 ? vWL.z : vWL.x;
  vec2 g = vec2(u / 1.6, vWL.y / 3.8); vec2 f = fract(g); vec2 fw = fwidth(g); float aa = clamp(1.4 - max(fw.x, fw.y) * 1.6, 0., 1.);
  float band = mix(.2, step(f.y, .22), aa) * wall, mull = mix(.08, step(.92, f.x), aa) * wall * (1. - band);
  vec2 blk = floor(vec2(u / 9.6, vWL.y / 3.8)); float h = fract(sin(dot(blk + vWS * 61.7, vec2(12.9898, 78.233))) * 43758.5453);
  float sky = clamp(vWL.y / 200., 0., 1.);
  ${WD_WEATHER}
  vec3 gl = diffuseColor.rgb * (.55 + .25 * sky);
  diffuseColor.rgb = mix(gl, vec3(.62, .64, .66) * (.7 + .3 * diffuseColor.rgb), band);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .13, .14), mull);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .42, .43), 1. - wall);
  roughnessFactor = wall > .5 ? mix(.06, .6, max(band, mull)) : .85; metalnessFactor = wall > .5 ? mix(.85, .2, max(band, mull)) : .05;
  float lit = mix(.1, (1. - band) * (1. - mull) * step(.55, h) * (.5 + .5 * fract(h * 5.3)), aa);
  diffuseColor.rgb *= 1. - uNight * .55 * wall;
  totalEmissiveRadiance += wall * lit * uNight * mix(vec3(1., .78, .5), vec3(.8, .88, 1.), step(.8, h)) * .6; }`;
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
  const glass = wdOwn(new THREE.MeshStandardMaterial({ roughness: .1, metalness: .8, envMapIntensity: 1.25 })); glass.extensions = { derivatives: true };
  glass.onBeforeCompile = s => {
    s.uniforms.uNight = U.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', WD_WIN_V).replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vWL = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vWS = fract(instanceMatrix[3].x * .0131 + instanceMatrix[3].z * .0173);
#else
vWL = position; vWS = 0.;
#endif
vWNo = normal;` + WD_WP_V);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', WD_WIN_F).replace('#include <emissivemap_fragment>', WD_GLASS_C);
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
  return { box: std, cyl: std, sph: std, cone: std, win, glass, roof, rock };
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
/* sb.x = size (m); sb.y: 0 steady, night only · >0 blinking obstruction light (phase), also by day · -1..0 steady, also by day
   (fires, flares) · <= -2 a fast sequenced flash (approach lights), night only, phase = -sb.y - 2 */
const WD_LP_V = `attribute vec3 color; attribute vec2 sb; uniform float uPx, uNight, uT, uFogN, uFogF; varying vec3 vC; varying float vA;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
  float bl = 1., vis = uNight;
  if (sb.y > 0.) { bl = step(.55, fract(uT * .8 + sb.y)); vis = max(uNight, .45); }
  else if (sb.y <= -2.) { bl = step(.8, fract(uT * 1.6 - (-sb.y - 2.))); }
  else if (sb.y < 0.) vis = max(uNight, .6);
  vA = bl * vis * (1. - smoothstep(uFogN, uFogF, -mv.z));
  gl_PointSize = clamp(sb.x * uPx / -mv.z, 1.3, 120.); vC = color; }`;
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
    if (d.rub !== false && d.h > 12 && d.kind !== 'arch') { const rh = d.anim === 'topple' || d.anim === 'fall' ? 3 : d.h * .08 + 2; wdBox(d.p.x, d.p.y + rh - 2, d.p.z, d.r * .8, rh, d.r * .8, 0); }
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

/* ---------- the maps: six modern-day regions (fictional places, nothing branded) ---------- */
const WD_MAPS = {};
// flats: [{x,z,r,y}] blend terrain to a flat pad (towns); wdEdge raises the terrain toward the map edge
function wdFlat(h, x, z, flats) { for (const f of flats) { const dx = x - f.x, dz = z - f.z; if (Math.abs(dx) > f.r * 1.7 || Math.abs(dz) > f.r * 1.7) continue; const d = Math.sqrt(dx * dx + dz * dz); h = lp(f.y, h, wdS(f.r, f.r * 1.65, d)); } return h; }
function wdEdge(x, z, S) { return wdS(S * 1.05, S * 1.55, Math.max(Math.abs(x), Math.abs(z))); }
const wdHex = c => new THREE.Color(c).getHex();
// smoke columns (rising cloud puffs): o.c = grey level or [r,g,b] (orange rescue smoke), o.fire adds a glow at the base
function wdPlume(x, y, z, s, o = {}) {
  (WD.plumes || (WD.plumes = [])).push({ x, y, z, s, n: o.n || 9, rh: o.rh || 650, rise: o.rise || 13, c: o.c ?? .32 });
  if (o.fire) wdLight(x, y + 3, z, '#ff7428', s * 1.3, -1);
}
function wdPlumePuffs(r) {
  const out = [];
  for (const p of WD.plumes || []) { const n = Math.max(4, Math.round(p.n * (G.q.detail >= 2 ? 1 : .65))), c = Array.isArray(p.c) ? p.c : [p.c, p.c * .97, p.c * .93];
    for (let i = 0; i < n; i++) out.push({ x: p.x + r.r(-3, 3), y: p.y, z: p.z + r.r(-3, 3), s: p.s * r.r(.8, 1.25), a: .85, rot: r(), rise: p.rise * r.r(.8, 1.2), rh: p.rh * r.r(.85, 1.15), keep: true, r: 0, c }); }
  return out;
}
/* storm towers: a few cumulonimbus columns with an anvil, only shown in a thunderstorm (cover 1), lightning strikes near them */
function wdStormCells(r, n) {
  const out = [], S = WD.S, L = WD_LOOK[WD.id]; WD.cells = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, d = r.r(.6, 1.5) * S, cx = Math.cos(a) * d, cz = Math.sin(a) * d, base = L.cb[0], top = base + r.r(2600, 3600);
    WD.cells.push({ x: cx, z: cz, y: base });
    for (let y = base; y < top; y += 210) { const k = (y - base) / (top - base), w = 380 + 260 * Math.sin(k * 2.6); for (let j = 0; j < 4; j++) out.push({ x: cx + r.r(-w, w) * .6, y: y + r.r(-40, 40), z: cz + r.r(-w, w) * .6, s: r.r(320, 520), a: .9, rot: r(), r: .93, c: [.62 + k * .35, .64 + k * .34, .7 + k * .3] }); }
    for (let j = 0; j < 16; j++) out.push({ x: cx + r.r(-1300, 1300) + 500, y: top + r.r(-80, 60), z: cz + r.r(-800, 800), s: r.r(420, 640), a: .8, rot: r(), r: .93, c: [1, 1, 1] });
  }
  return out;
}
/* ---------- static (merged, not destructible) props ---------- */
function wdSB(b, k, m, col) { b.add(wdKitGeo()[k], m, typeof col === 'string' ? wdC(col) : col); }
function wdPier(b, x, z, y, yaw, len, w) {
  wdSB(b, 'box', wdLoc(x, y, z, yaw, 0, 0, -len / 2, w, .7, len), '#7b6a55');
  for (let s = 0; s <= len; s += 8) for (const sx of [-1, 1]) wdSB(b, 'cyl', wdLoc(x, y - 9, z, yaw, sx * (w / 2 - .4), 0, -s, .35, 9.4, .35), '#4b3e31');
}
// a ship hull from an outline (bow toward local -z); returns the local placer
function wdHull(b, x, z, yaw, L, B, fb, draft, o = {}) {
  const h = L / 2, ol = o.sharp ? [[0, -h], [B * .2, -h * .82], [B * .44, -h * .5], [B * .5, -h * .1], [B * .5, h * .55], [B * .4, h * .86], [B * .22, h]] : [[0, -h], [B * .3, -h * .8], [B * .48, -h * .45], [B * .5, h * .5], [B * .44, h * .85], [B * .3, h]];
  const pts = ol.concat(ol.slice(1).reverse().map(p => [-p[0], p[1]])).map(p => new THREE.Vector2(p[0], p[1]));
  const sh = new THREE.Shape(pts), y0 = o.y || 0, base = wdM(x, y0, z, 1, 1, 1, yaw), lo = wdC(o.lo || '#24303a'), hi = wdC(o.hi || o.lo || '#24303a'), bt = wdC(o.bt || '#7a2a22'), stripe = o.st ? wdC(o.st) : null;
  /* hull bands as separate extrusions so the colours stay crisp: antifouling below the waterline, hull, an optional stripe */
  const band = (a0, a1, c) => { if (a1 - a0 > .05) b.add(new THREE.ExtrudeGeometry(sh, { depth: a1 - a0, bevelEnabled: false }).rotateX(-PI / 2).translate(0, a0, 0), base, c); };
  band(-draft, .4, bt); if (stripe) { band(.4, fb * .55, lo); band(fb * .55, fb * .7, stripe); band(fb * .7, fb, hi); } else { band(.4, fb * .5, lo); band(fb * .5, fb, hi); }
  if (o.deck !== false) b.add(new THREE.ShapeGeometry(sh).rotateX(-PI / 2).translate(0, fb + .05, 0), base, wdC(o.dc || '#6a6e70'));
  if (o.col !== false) wdBox(x, y0 + (fb - draft) / 2, z, B / 2, (fb + draft) / 2, h, yaw);
  return (lx, ly, lz, sx, sy, sz, ry, rx, rz) => wdLoc(x, y0, z, yaw, lx, ly, lz, sx, sy, sz, ry, rx, rz);
}
function wdStern(x, z, yaw, back) { const [sx, sz] = wdLocP(x, z, yaw, 0, back); return { x: sx, z: sz, yaw }; }
/* modern ships (bow toward local -z): 'container' 'cruise' 'ferry' 'tanker' 'fishing' 'yacht' 'sail' 'tug' 'cargo'; o.moored = no wake.
   Superstructures are instanced kit parts (lit windows at night); returns a wake record or null */
function wdShip(sb, x, z, yaw, kind, r, o = {}) {
  const lt = (lx, ly, lz, c, s, b) => { const [px, pz] = wdLocP(x, z, yaw, lx, lz); wdLight(px, (o.y || 0) + ly, pz, c || '#fff1d0', s || 4, b || 0); };
  if (kind === 'container') {
    const L = 230, Lp = wdHull(sb, x, z, yaw, L, 32, 13, 11, { lo: '#1f3a5a', hi: '#1f3a5a', bt: '#8a2c22', dc: '#4a4e50', y: o.y });
    const cc = ['#b3392c', '#2f6e9e', '#c9a13a', '#3f7d4a', '#d8d6d0', '#6b4a8a', '#e07a2a', '#4a5a66'];
    for (let bay = -86; bay <= 72; bay += 14) { const hgt = r.i(2, 6); for (let row = -5; row <= 5; row++) for (let t = 0; t < hgt; t++) wdSB(sb, 'box', Lp(row * 2.6, 13 + t * 2.6, bay, 2.5, 2.5, 12.6), r.pick(cc)); }
    wdKit('win', Lp(0, 13, 90, 26, 16, 12), '#e8e6df'); wdKit('win', Lp(0, 29, 90, 18, 8, 10), '#e8e6df'); wdKit('box', Lp(0, 37, 90, 34, 1, 8), '#e8e6df'); wdKit('box', Lp(0, 29, 100, 5, 14, 6), '#3a3f44');
    lt(0, 46, 90, '#ffffff', 5); lt(0, 15, -112, '#ffffff', 4); lt(15, 38, 90, '#30ff60', 3); lt(-15, 38, 90, '#ff3030', 3);
    return o.moored ? null : wdStern(x, z, yaw, L / 2);
  }
  if (kind === 'cruise') {
    const L = 260, Lp = wdHull(sb, x, z, yaw, L, 34, 14, 8, { lo: '#f2f2ee', hi: '#f2f2ee', bt: '#2a3a6a', st: '#2a4a8a', dc: '#c9c3b5', sharp: 1, y: o.y });
    for (let k = 0; k < 6; k++) wdKit('win', Lp(0, 14 + k * 3.4, 6 + k * 2, 32 - k * 1.2, 3.4, 190 - k * 14), '#f4f4f0');
    wdKit('box', Lp(0, 34.4, -20, 24, 1.2, 60), '#5b7f9a'); wdKit('box', Lp(0, 34.4, 30, 20, 4, 30), '#f4f4f0');
    wdKit('cyl', Lp(0, 34, 70, 5, 14, 7), '#f4f4f0'); wdKit('cyl', Lp(0, 47, 70, 5.2, 3, 7.2), '#1d2a52');
    for (let i = -110; i < 110; i += 18) { lt(17, 20, i, '#fff0c8', 5); lt(-17, 20, i, '#fff0c8', 5); }
    lt(0, 52, 70, '#ff3030', 4, .2);
    return o.moored ? null : wdStern(x, z, yaw, L / 2);
  }
  if (kind === 'ferry') {
    const L = 120, Lp = wdHull(sb, x, z, yaw, L, 22, 9, 5, { lo: '#f0f0ec', hi: '#f0f0ec', bt: '#2b2b2b', st: o.st || '#b8302a', y: o.y });
    wdKit('win', Lp(0, 9, 4, 20, 5, 86), '#f2f2ee'); wdKit('win', Lp(0, 14, 8, 16, 4, 60), '#f2f2ee'); wdKit('box', Lp(0, 18, -14, 12, 3, 8), '#f2f2ee'); wdKit('box', Lp(0, 18, 28, 4, 8, 6), o.st || '#b8302a');
    for (let i = -36; i < 40; i += 14) { lt(11, 12, i, '#fff0c8', 4); lt(-11, 12, i, '#fff0c8', 4); }
    return o.moored ? null : wdStern(x, z, yaw, L / 2);
  }
  if (kind === 'tanker' || kind === 'cargo') {
    const L = kind === 'tanker' ? 200 : 140, hc = kind === 'tanker' ? '#6a2620' : r.pick(['#28445a', '#3d4a3a', '#5a3a2a']), Lp = wdHull(sb, x, z, yaw, L, kind === 'tanker' ? 32 : 22, 11, 9, { lo: '#1b1d1f', hi: hc, bt: '#7a2a22', dc: kind === 'tanker' ? '#7a3a2a' : '#4a4e50', y: o.y });
    wdKit('win', Lp(0, 11, L / 2 - 16, kind === 'tanker' ? 24 : 18, 12, 14), '#e8e6df'); wdKit('box', Lp(0, 23, L / 2 - 14, 6, 8, 5), '#2c2f32');
    if (kind === 'tanker') for (let i = -70; i < 60; i += 20) wdSB(sb, 'cyl', Lp(0, 11, i, .8, 1.6, .8), '#c9c3b0'); else for (let i = -50; i < 40; i += 22) wdSB(sb, 'box', Lp(0, 11, i, 16, 1.4, 16), '#3d3934');
    lt(0, 32, L / 2 - 14, '#ffffff', 5);
    return o.moored ? null : wdStern(x, z, yaw, L / 2);
  }
  if (kind === 'fishing' || kind === 'tug') {
    const L = kind === 'tug' ? 30 : r.r(18, 28), hc = o.hc || r.pick(['#b8302a', '#2f5a8a', '#2f6a4a', '#d8d4c8']), Lp = wdHull(sb, x, z, yaw, L, L * .3, 2.6, 2, { lo: hc, hi: hc, bt: '#2a2a2a', dc: '#8a7a62', y: o.y });
    wdKit('box', Lp(0, 2.6, -L * .15, L * .22, 3, L * .2), '#f0eee6'); wdKit('box', Lp(0, 5.6, -L * .15, L * .24, .4, L * .22), hc);
    if (kind === 'fishing') { wdSB(sb, 'cyl', Lp(0, 2.6, L * .1, .18, 9, .18), '#4a4a48'); wdSB(sb, 'cyl', Lp(0, 6, L * .1, .1, 7, .1, 0, 0, 1.1), '#4a4a48'); } else wdKit('cyl', Lp(0, 5.6, 0, .9, 3, .9), '#2a2a2a');
    lt(0, 9, -L * .15, '#fff3d0', 3);
    return o.moored ? null : wdStern(x, z, yaw, L / 2);
  }
  // yacht / sailing boat
  const L = kind === 'sail' ? r.r(11, 16) : r.r(18, 34), Lp = wdHull(sb, x, z, yaw, L, L * .28, 1.8, 1.2, { lo: '#f4f4f2', hi: '#f4f4f2', bt: '#1d2a3a', st: '#1d2a3a', dc: '#b59a72', sharp: 1, y: o.y, col: L > 15 });
  if (kind === 'sail') { wdSB(sb, 'cyl', Lp(0, 1.8, -L * .08, .12, L * 1.2, .12), '#d8d8d4'); wdSB(sb, 'roof', Lp(0, 2.6, L * .1, L * .45, L * 1.05, .08, PI / 2), '#f6f4ee'); }
  else { wdKit('win', Lp(0, 1.8, L * .05, L * .2, 2.2, L * .45), '#f4f4f2'); wdKit('box', Lp(0, 4, L * .08, L * .18, 1.6, L * .3), '#f4f4f2'); }
  return o.moored ? null : wdStern(x, z, yaw, L / 2);
}

/* ---------- buildings (solid, not destructible: no city building ever falls) ---------- */
// a modern block: rendered walls with windows (or a glass curtain wall), roof slab and plant
function wdBld(x, z, y, w, d, h, yaw, col, o = {}) {
  wdKit(o.glass ? 'glass' : o.plain ? 'box' : 'win', wdLoc(x, y - 4, z, yaw, 0, 0, 0, w, h + 4, d), col);
  wdKit('box', wdLoc(x, y + h, z, yaw, 0, 0, 0, w + .5, .7, d + .5), o.rc || '#77797b');
  if (o.plant !== false && w > 14 && d > 12) { const hq = Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 43758.5453 % 1;
    wdKit('box', wdLoc(x, y + h + .7, z, yaw, w * .15, 0, -d * .1, w * .3, 2.4, d * .3), '#8a8d90');
    /* rooftop clutter: condenser units, a stair/lift housing, now and then a water tank or a roof garden */
    wdKit('box', wdLoc(x, y + h + .7, z, yaw, -w * .28, 0, d * .22, 3.2, 1.6, 2.4), '#9a9c9e'); wdKit('box', wdLoc(x, y + h + .7, z, yaw, -w * .1, 0, d * .3, 4, 3.4, 4), '#6e7174');
    if (hq < .25) wdKit('cyl', wdLoc(x, y + h + .7, z, yaw, w * .25, 0, d * .25, 2.2, 4.5, 2.2), '#7a6a5a'); else if (hq < .45) wdKit('box', wdLoc(x, y + h + .75, z, yaw, -w * .05, 0, -d * .2, w * .5, .5, d * .35), '#55703a'); }
  wdBox(x, y + h / 2 - 2, z, w / 2, h / 2 + 2, d / 2, yaw);
}
// a glass tower: o.style 0 plain, 1 setbacks, 2 tapered crown + spire, 3 twin slabs; red obstruction lights on top
function wdTower(x, z, y, w, d, h, yaw, col, o = {}) {
  const st = o.style || 0;
  if (st === 1) { wdKit('glass', wdLoc(x, y - 4, z, yaw, 0, 0, 0, w, h * .55 + 4, d), col); wdKit('glass', wdLoc(x, y + h * .55, z, yaw, 0, 0, 0, w * .78, h * .3, d * .78), col); wdKit('glass', wdLoc(x, y + h * .85, z, yaw, 0, 0, 0, w * .56, h * .15, d * .56), col); }
  else if (st === 2) { wdKit('glass', wdLoc(x, y - 4, z, yaw, 0, 0, 0, w, h * .88 + 4, d), col); wdKit('box', wdLoc(x, y + h * .88, z, yaw, 0, 0, 0, w * .7, h * .06, d * .7), '#c8ccd0'); wdKit('cone', wdLoc(x, y + h * .94, z, yaw, 0, 0, 0, 1, h * .18, 1), '#c8ccd0'); }
  else if (st === 3) { for (const s of [-1, 1]) wdKit('glass', wdLoc(x, y - 4, z, yaw, s * w * .27, 0, 0, w * .44, h * (s > 0 ? 1 : .86) + 4, d), col); wdKit('box', wdLoc(x, y + h * .4, z, yaw, 0, 0, 0, w * .2, 6, d * .6), '#c8ccd0'); }
  else { wdKit('glass', wdLoc(x, y - 4, z, yaw, 0, 0, 0, w, h + 4, d), col); wdKit('box', wdLoc(x, y + h, z, yaw, 0, 0, 0, w * .62, 4, d * .62), '#7a7d80'); }
  if (st !== 2 && st !== 3) wdKit('box', wdLoc(x, y + h, z, yaw, 0, 0, 0, w + .3, .8, d + .3), '#5e6164');
  const top = h + (st === 2 ? h * .12 : 4), hq = Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * 43758.5453 % 1;
  /* crowns: a rooftop helipad on some plain towers, antenna masts on others */
  if (st === 0 && hq < .3) { wdKit('cyl', wdLoc(x, y + h + 4, z, yaw, 0, 0, 0, Math.min(w, d) * .3, .6, Math.min(w, d) * .3), '#3e4246'); wdKit('cyl', wdLoc(x, y + h + 4.1, z, yaw, 0, 0, 0, Math.min(w, d) * .22, .6, Math.min(w, d) * .22), '#d8b030'); }
  else if (st !== 2 && hq < .7) { wdKit('cyl', wdLoc(x, y + h, z, yaw, w * .2, 0, 0, .5, 22, .5), '#b8bcc0'); wdKit('cyl', wdLoc(x, y + h, z, yaw, -w * .2, 0, d * .15, .4, 14, .4), '#b8bcc0'); }
  wdLight(x, y + top + 1, z, '#ff2a1a', 7, .3 + R() * .2);
  /* colliders follow each visible block, so the upper tiers and crowns have no invisible margin */
  if (st === 1) { wdBox(x, y + h * .275 - 2, z, w / 2, h * .275 + 2, d / 2, yaw); wdBox(x, y + h * .7, z, w * .39, h * .15, d * .39, yaw); wdBox(x, y + h * .925, z, w * .28, h * .075, d * .28, yaw); }
  else if (st === 2) { wdBox(x, y + h * .44 - 2, z, w / 2, h * .44 + 2, d / 2, yaw); wdBox(x, y + h * .91, z, w * .35, h * .03, d * .35, yaw); wdCyl(x, z, y + h * .94, y + top, 2, 1); }
  else if (st === 3) { for (const s of [-1, 1]) { const hh = h * (s > 0 ? 1 : .86), q = wdLocP(x, z, yaw, s * w * .27, 0); wdBox(q[0], y + hh / 2 - 2, q[1], w * .22, hh / 2 + 2, d / 2, yaw); } const q = wdLocP(x, z, yaw, 0, 0); wdBox(q[0], y + h * .4 + 3, q[1], w * .1, 3, d * .3, yaw); }
  else wdBox(x, y + h / 2 - 2, z, w / 2, h / 2 + 2, d / 2, yaw);
  return top;
}
// a family house: walls with windows, a pitched roof (ridge along the long side)
function wdHouse(x, z, y, w, d, h, yaw, wc, rc, o = {}) {
  if (d > w) { yaw += PI / 2; const t = w; w = d; d = t; }
  const rh = o.flat ? 0 : d * .5 * (o.pitch || .8);
  wdKit(o.plain ? 'box' : 'win', wdLoc(x, y - 3, z, yaw, 0, 0, 0, w, h + 3, d), wc);
  if (rh) wdKit('roof', wdLoc(x, y + h, z, yaw, 0, 0, 0, d * 1.12, rh, w * 1.06, PI / 2), rc); else wdKit('box', wdLoc(x, y + h, z, yaw, 0, 0, 0, w + .4, .5, d + .4), rc);
  wdBox(x, y + (h + rh * .5) / 2 - 1, z, w / 2, (h + rh * .5) / 2 + 1, d / 2, yaw);
}
// a hangar: walls, low arched roof, big sliding doors facing local -z (o.open: a dark open door with an aircraft inside)
function wdHangar(x, z, y, yaw, w, d, h, col, o = {}) {
  const ah = w * .1;
  wdKit('box', wdLoc(x, y - 2, z, yaw, 0, 0, 0, w, h + 2, d), col);
  wdKit('cyl', wdLoc(x, y + h - ah * .02, z, yaw, 0, 0, -d / 2, w / 2, d, ah, 0, PI / 2), o.rc || '#8e9499');
  wdKit('box', wdLoc(x, y - .5, z, yaw, 0, 0, -d / 2 - .2, w * .92, h * .86 + .5, .5), o.open ? '#16181a' : '#a9b0b6');
  if (!o.open) for (let i = 1; i < 6; i++) wdKit('box', wdLoc(x, y, z, yaw, -w * .46 + i * w * .92 / 6, 0, -d / 2 - .5, .3, h * .86, .3), '#7d858c');
  wdKit('box', wdLoc(x, y + h * .86, z, yaw, 0, 0, -d / 2 - .3, w * .96, h * .14, .6), o.band || '#2f5f8f');
  wdBox(x, y + (h + ah) / 2 - 1, z, w / 2, (h + ah) / 2 + 1, d / 2, yaw);
  for (const s of [-1, 1]) { const [lx, lz] = wdLocP(x, z, yaw, s * w * .48, -d / 2 - 1); wdLight(lx, y + h * .8, lz, '#ffe2b0', 9, 0); }
}
// fuel / water tank (scenery that can be knocked over; it crumples, no fireball)
function wdTankF(x, z, y, rad, h, col) {
  const d = wdDest('tank', x, y, z, h + rad * .2, rad, 80 + rad * 5, { anim: 'tank', col: wdHex(col) });
  wdKit('cyl', wdM(x, y - 2, z, rad, h + 2, rad), col, d); wdKit('cone', wdM(x, y + h, z, rad * 1.02, rad * .2, rad * 1.02), col, d);
  wdCyl(x, z, y - 2, y + h + rad * .2, rad, rad, d); return d;
}
// a tall lattice mast (radio / TV / weather): four legs, braces, red lights
function wdLattice(x, z, y, h, col, o = {}) {
  const d = wdDest('tower', x, y, z, h, 6, o.hp || 200, { anim: 'topple', col: wdHex(col) }), b = o.base || 9, lean = Math.atan2(b * .4, h);
  for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wdKit('box', wdM(x + a * b / 2, y - 1, z + c * b / 2, .55, h + 1, .55, 0, -c * lean, a * lean), col, d);
  for (let yy = 12; yy < h - 4; yy += 13) { const bw = b / 2 * (1 - yy / h * .8); for (const s of [-1, 1]) { wdKit('box', wdM(x, y + yy, z + s * bw, bw * 2, .35, .35), col, d); wdKit('box', wdM(x + s * bw, y + yy, z, .35, .35, bw * 2), col, d); } }
  if (o.dish) { wdKit('cyl', wdM(x + 1.5, y + h * .7, z, 2.2, .6, 2.2, 0, PI / 2), '#e8e8e6', d); }
  wdLight(x, y + h + 1, z, '#ff3a2a', 8, .45, d); wdLight(x, y + h * .5, z, '#ff3a2a', 6, .7, d);
  wdCyl(x, z, y, y + h, b * .55, b * .15, d); return d;
}
// an airport surveillance radar: a rotating antenna on a short tower (destructible)
function wdRadar(x, z, y, h, col) {
  const d = wdDest('tower', x, y, z, h + 6, 6, 160, { anim: 'topple', col: wdHex(col || '#d8dadc') });
  wdKit('box', wdM(x, y - 1, z, 4, h + 1, 4), col || '#d8dadc', d); wdKit('cyl', wdM(x, y + h, z, 1.6, 1.4, 1.6), '#55595c', d);
  const base = wdM(x, y + h + 1.6, z, 1, 1, 1), i = wdKit('box', base.clone(), '#eceeee', d);
  wdSpin('box', i, base, wdM(0, 0, 0, 14, 3.6, .6, 0, .25, 0), V1.set(0, 1, 0), 1.2, d);
  wdLight(x, y + h + 5, z, '#ff3a2a', 6, .2, d);
  wdBox(x, y + h / 2, z, 3, h / 2 + 4, 3, 0, d); return d;
}
// a white radome on a tower
function wdDome(x, z, y, h, rad) {
  const d = wdDest('dome', x, y, z, h + rad, rad, 220, { anim: 'dome', col: 0xeeeeee });
  wdKit('box', wdM(x, y - 1, z, rad * 1.4, h + 1, rad * 1.4), '#c8c6c0', d); wdKit('sph', wdM(x, y + h + rad * .3, z, rad, rad, rad), '#f2f2f0', d);
  wdSph(x, y + h + rad * .3, z, rad, d); wdBox(x, y + h / 2, z, rad * .7, h / 2, rad * .7, 0, d); return d;
}
// a wind turbine: tower, nacelle into the wind, three turning blades
function wdTurbine(x, z, y, h, yaw) {
  const d = wdDest('tower', x, y, z, h + 40, 4, 220, { anim: 'topple', col: 0xeeeeee });
  wdKit('cyl', wdM(x, y - 2, z, 2.2, h + 2, 2.2), '#eef0f0', d); wdKit('cone', wdM(x, y + h * .6, z, 2.3, h * .4, 2.3), '#eef0f0', d);
  wdKit('box', wdLoc(x, y + h - 1.5, z, yaw, 0, 0, 2, 3.4, 3.4, 10), '#eef0f0', d);
  const hub = wdLoc(x, y + h, z, yaw, 0, 0, -3.6, 1, 1, 1);
  wdKit('sph', hub.clone().multiply(wdM(0, 0, 0, 1.8, 1.8, 2.4)), '#eef0f0', d);
  for (let b = 0; b < 3; b++) { const bi = wdKit('box', hub.clone(), '#f4f6f6', d); wdSpin('box', bi, hub, wdM(0, 0, 0, 2.2, 38, .5, 0, 0, b * TAU / 3), V1.set(0, 0, 1), .9 + R() * .3, d); }
  wdLight(x, y + h + 2.2, z, '#ff2a1a', 8, .1 + R() * .05, d);
  wdCyl(x, z, y, y + h, 3, 2, d); return d;
}
// a lighthouse with a bright lantern
function wdLighthouse(x, z, y, h, bands) {
  for (let i = 0; i < 4; i++) wdKit('cyl', wdM(x, y - 2 + i * h / 4, z, 4.4 - i * .35, h / 4 + .1, 4.4 - i * .35), bands && i % 2 ? bands : '#f2f0ea');
  wdKit('cyl', wdM(x, y + h - 1, z, 3.8, 1, 3.8), '#2b2f33'); wdKit('cyl', wdM(x, y + h, z, 2.8, 3.4, 2.8), '#d8e4e8'); wdKit('cone', wdM(x, y + h + 3.4, z, 3.2, 2.6, 3.2), '#b02a22');
  wdCyl(x, z, y - 2, y + h + 6, 4.6, 3.4); wdLight(x, y + h + 1.8, z, '#fff2c0', 48, 0); wdLight(x, y + h + 1.8, z, '#fff6d8', 14, .5);
}
// a parked airliner-shaped prop (no markings): len = fuselage length, o.eng 2|4, o.tail colour, o.stripe colour, o.prop turboprop
function wdAirliner(x, z, y, yaw, len, o = {}) {
  const r = len * .052, cy = y + (o.prop ? 1.2 : 1.9) + r, span = len * (o.prop ? 1.05 : .95), ch = len * .13, L = (lx, ly, lz, sx, sy, sz, ry, rx, rz) => wdLoc(x, 0, z, yaw, lx, ly, lz, sx, sy, sz, ry, rx, rz);
  const body = o.body || '#f2f3f4', tail = o.tail || '#2c5a9a';
  wdKit('cyl', L(0, cy, -len * .38, r, len * .74, r, 0, PI / 2), body); wdKit('sph', L(0, cy, -len * .38, r, r, r * 1.9), body);
  wdKit('cone', L(0, cy + r * .25, len * .36, r * .95, len * .16, r * .7, 0, PI / 2), body);
  wdKit('box', L(0, cy + r * .5, -len * .45, r * 1.1, r * .3, r * .5), '#1a2026');
  if (o.stripe) for (const s of [-1, 1]) wdKit('box', L(s * r * .98, cy - r * .1, -len * .02, .08, r * .3, len * .62), o.stripe);
  const sw = o.prop ? 0 : .5, wz = -len * .02;
  for (const s of [-1, 1]) {
    wdKit('box', L(s * span * .25, cy - r * .55, wz, span * .5, len * .012, ch, -s * sw * .55), body);
    wdKit('box', L(s * span * .1, cy + r * .4, len * .43, span * .17, len * .008, ch * .45, -s * sw * .5), body);
    const ne = o.eng === 4 ? [.22, .38] : [o.prop ? .2 : .3];
    for (const k of ne) { const ex = s * span * k, ez = wz - ch * .25 + (o.prop ? -ch * .3 : Math.abs(ex) * Math.tan(sw * .55) * .9);
      if (o.prop) { wdKit('cyl', L(ex, cy - r * .3, ez - len * .05, r * .32, len * .12, r * .32, 0, PI / 2), body); wdKit('box', L(ex, cy - r * .3, ez - len * .055, len * .11, len * .11, .08), '#2a2a2a'); }
      else wdKit('cyl', L(ex, cy - r * 1.15, ez - len * .04, r * .45, len * .1, r * .45, 0, PI / 2), o.engc || '#d8dadc'); }
  }
  wdKit('box', L(0, cy + r * .6, len * .42, len * .012, len * .14, ch * .75, 0, .5), tail);
  for (const lz of [-len * .3, wz + ch * .2]) for (const s of (lz < -len * .2 ? [0] : [-1, 1])) wdKit('box', L(s * r * 1.2, y, lz, .5, cy - r - y + .3, .6), '#2a2a2a');
  wdBox(x, cy, z, r * 1.1, r * 1.1, len * .5, yaw); { const [wx, wz2] = wdLocP(x, z, yaw, 0, wz); wdBox(wx, cy - r * .5, wz2, span / 2, .8, ch / 2, yaw); }
  const [nx, nz] = wdLocP(x, z, yaw, span / 2, wz), [mx, mz] = wdLocP(x, z, yaw, -span / 2, wz); wdLight(nx, cy, nz, '#30ff50', 3, 0); wdLight(mx, cy, mz, '#ff3030', 3, 0);
}
// a lit sign / billboard on legs (destructible: it topples)
function wdSign(x, z, y, yaw, w, h, col) {
  const d = wdDest('prop', x, y, z, h + 8, w / 2, 70, { anim: 'topple', col: wdHex(col) });
  for (const s of [-1, 1]) wdKit('box', wdLoc(x, y - 1, z, yaw, s * w * .3, 0, 0, .6, 9, .6), '#5a5e62', d);
  wdKit('box', wdLoc(x, y + 8, z, yaw, 0, 0, 0, w, h, .6), col, d); wdKit('box', wdLoc(x, y + 8 + h * .3, z, yaw, 0, 0, -.35, w * .8, h * .25, .1), '#f4f2ea', d);
  wdBox(x, y + 8 + h / 2, z, w / 2, h / 2, .6, yaw, d); wdLight(x, y + 7.5, z, '#fff2d0', 6, 0, d); return d;
}
// a stack of shipping containers / crates (destructible: it slumps)
function wdCrates(x, z, y, yaw, n, r) {
  const cc = ['#b3392c', '#2f6e9e', '#c9a13a', '#3f7d4a', '#8a8f94', '#e07a2a'], d = wdDest('prop', x, y, z, n * 2.6, 7, 60 + n * 20, { anim: 'prop', col: 0x8a6a4a });
  for (let i = 0; i < n; i++) wdKit('box', wdLoc(x, y + Math.floor(i / 2) * 2.6, z, yaw, (i % 2) * 2.7 - 1.35, 0, 0, 2.5, 2.55, 12), r.pick(cc), d);
  wdBox(x, y + Math.ceil(n / 2) * 1.3, z, 2.7, Math.ceil(n / 2) * 1.3, 6, yaw, d); return d;
}
// a container gantry crane on a quay (static), boom over the water toward local -z
function wdCrane(sb, x, z, y, yaw, col) {
  const L = (lx, ly, lz, sx, sy, sz, ry, rx, rz) => wdLoc(x, y, z, yaw, lx, ly, lz, sx, sy, sz, ry, rx, rz);
  for (const a of [-1, 1]) for (const b of [-1, 1]) wdSB(sb, 'box', L(a * 9, 0, b * 9, 1.6, 44, 1.6), col);
  for (const a of [-1, 1]) wdSB(sb, 'box', L(a * 9, 44, 0, 2, 3, 22), col);
  wdSB(sb, 'box', L(0, 47, -16, 20, 3, 80), col); wdSB(sb, 'box', L(0, 50, 14, 12, 6, 10), '#e8e6e0');
  wdSB(sb, 'box', L(0, 50, 18, 3, 22, 3), col); { const [bx, bz] = wdLocP(x, z, yaw, 0, -16); wdBox(bx, y + 48, bz, 10, 3, 40, yaw); }
  for (const a of [-1, 1]) { const [px, pz] = wdLocP(x, z, yaw, a * 9, 0); wdBox(px, y + 22, pz, 1.2, 22, 10, yaw); }
  const [tx, tz] = wdLocP(x, z, yaw, 0, -54); wdLight(tx, y + 50, tz, '#ff3020', 5, .6); const [bx, bz] = wdLocP(x, z, yaw, 0, 18); wdLight(bx, y + 73, bz, '#ff3020', 5, .1);
}
// a suspension bridge from A to B (x,z pairs) with the deck at height dh, towers at fraction t0/t1 along it, height th above the deck
function wdBridge(sb, A, B, dh, th, o = {}) {
  const dx = B[0] - A[0], dz = B[1] - A[1], len = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz), col = o.col || '#b5442e', W = o.w || 30;
  const P = t => [A[0] + dx * t, A[1] + dz * t], L = (t, lx, ly, sx, sy, sz, ry, rx, rz) => { const [px, pz] = P(t); return wdLoc(px, 0, pz, yaw, lx, ly, 0, sx, sy, sz, ry, rx, rz); };
  // deck (with approach ramps down to the shore height), deck lights
  const ga = o.ya ?? dh, gb = o.yb ?? dh, rampA = o.rampA || 0, rampB = o.rampB || 0, dy = t => t < rampA ? lp(ga, dh, t / rampA) : t > 1 - rampB ? lp(dh, gb, (t - 1 + rampB) / rampB) : dh;
  const nseg = 40, T0 = th ? (o.t0 ?? .22) : 2, T1 = th ? (o.t1 ?? .78) : -1;
  for (let i = 0; i < nseg; i++) {
    const t0 = i / nseg, t1 = (i + 1) / nseg, y0 = dy(t0), y1 = dy(t1), sl = Math.atan2(y1 - y0, len / nseg), [cx, cz] = P((t0 + t1) / 2);
    wdSB(sb, 'box', wdLoc(cx, (y0 + y1) / 2 - 3.5, cz, yaw, 0, 0, 0, W, 3.5, len / nseg + .5, 0, -sl), '#55585b'); wdSB(sb, 'box', wdLoc(cx, (y0 + y1) / 2, cz, yaw, 0, 0, 0, W - 2, .25, len / nseg + .5, 0, -sl), '#3a3c3e');
    for (const s of [-1, 1]) wdSB(sb, 'box', wdLoc(cx, (y0 + y1) / 2, cz, yaw, s * (W / 2 - .5), 0, 0, .6, 1.2, len / nseg + .5, 0, -sl), col);
    wdBox(cx, (y0 + y1) / 2 - 2, cz, W / 2, 2.6, len / nseg / 2 + .5, yaw);
    if (i % 2 === 0) for (const s of [-1, 1]) { const [lx, lz] = wdLocP(cx, cz, yaw, s * (W / 2 - 1), 0); wdLight(lx, (y0 + y1) / 2 + 9, lz, '#ffd59a', 9, 0); }
    // piers under the ramps / approaches
    if (i % 3 === 1 && (t1 < T0 - .02 || t0 > T1 + .02) && !(o.free && t1 > o.free[0] && t0 < o.free[1])) { const g = Math.min(wdTerrY(cx, cz), o.water ?? 1e9) - 12, top = (y0 + y1) / 2 - 3.5; if (top - g > 4) { wdSB(sb, 'box', wdLoc(cx, g, cz, yaw, 0, 0, 0, W * .6, top - g, 6), '#8e8f8c'); wdBox(cx, (g + top) / 2, cz, W * .3, (top - g) / 2, 3, yaw); } }
  }
  if (!th) return { yaw, len };
  const t0 = o.t0 ?? .22, t1 = o.t1 ?? .78, tops = [t0, t1];
  for (const t of tops) {
    const g = Math.min(wdTerrY(...P(t)), o.water ?? 1e9) - 14, H = dh + th - g;
    for (const s of [-1, 1]) { wdSB(sb, 'box', L(t, s * (W / 2 + 3), g, 5, H, 8), col); const [px, pz] = wdLocP(...P(t), yaw, s * (W / 2 + 3), 0); wdBox(px, g + H / 2, pz, 3, H / 2, 4.5, yaw); wdLight(px, dh + th + 1, pz, '#ff2a1a', 9, .2 + s * .05); }
    for (const yy of [dh - 8, dh + th * .45, dh + th * .8, dh + th - 2]) wdSB(sb, 'box', L(t, 0, yy, W + 10, yy > dh ? 5 : 8, 6), col);
    const [px, pz] = P(t); wdBox(px, dh + th * .45 + 2.5, pz, W / 2 + 5, 2.5, 3, yaw); wdBox(px, dh + th - .5, pz, W / 2 + 5, 2.5, 3, yaw);
  }
  // main cables: tower to tower (sagging) and tower to the anchorages, with vertical hangers and a string of lights
  const ct = dh + th - 1, sag = th * .9, cy = t => t < t0 ? lp(dy(0) + 4, ct, t / t0) - Math.sin(t / t0 * PI) * 8 : t > t1 ? lp(ct, dy(1) + 4, (t - t1) / (1 - t1)) - Math.sin((t - t1) / (1 - t1) * PI) * 8 : ct - sag * (1 - ((t - (t0 + t1) / 2) / ((t1 - t0) / 2)) ** 2) + 2;
  const nc = 70;
  for (const s of [-1, 1]) for (let i = 0; i < nc; i++) {
    const ta = i / nc, tb = (i + 1) / nc, ya = cy(ta), yb = cy(tb), [ax, az] = wdLocP(...P(ta), yaw, s * (W / 2 + 3), 0), [bx, bz] = wdLocP(...P(tb), yaw, s * (W / 2 + 3), 0), l = Math.hypot(bx - ax, yb - ya, bz - az);
    const m = new THREE.Matrix4().lookAt(V1.set(ax, ya, az), V2.set(bx, yb, bz), V3.set(0, 1, 0)); m.multiply(wdM(0, 0, 0, .9, l, .9, 0, -PI / 2)); m.setPosition(ax, ya, az);
    wdSB(sb, 'cyl', m, '#9a9da0');
    const hy = dy(ta), ty = ya;
    if (ty - hy > 3 && i % 1 === 0) wdSB(sb, 'box', wdLoc(ax, hy, az, yaw, 0, 0, 0, .35, ty - hy, .35), '#7c7f82');
    if (i % 2 === 0) wdLight(ax, ya + 1, az, '#fff4dc', 6, 0);
  }
  return { yaw, len, t0, t1 };
}
// a football stadium: oval stands (seen from inside), a roof ring, the pitch, floodlights
function wdStadium(sb, x, z, y, a, b, yaw, col) {
  const m = wdLoc(x, y, z, yaw, 0, 0, 0, 1, 1, 1), H = 34;
  const outer = new THREE.CylinderGeometry(1, 1, H, 40, 1, true).translate(0, H / 2 - 4, 0).scale(a, 1, b); sb.add(outer, m, wdC(col || '#d8d8d4'));
  const st = new THREE.CylinderGeometry(.97, .62, H - 6, 40, 1, true).translate(0, (H - 6) / 2, 0).scale(-a, 1, b); st.computeVertexNormals(); sb.add(st, m, wdC('#7a8794'));
  const ring = new THREE.RingGeometry(.8, 1, 40, 1).rotateX(-PI / 2).translate(0, H - 4, 0).scale(a * 1.02, 1, b * 1.02); sb.add(ring, m, wdC('#eceeee'));
  const pitch = new THREE.PlaneGeometry(a * 1.1, b * 1.1).rotateX(-PI / 2).translate(0, .4, 0); sb.add(pitch, m, wdC('#3f7a34'));
  for (const s of [-1, 1]) sb.add(new THREE.PlaneGeometry(a * .9, .6).rotateX(-PI / 2).translate(0, .45, s * b * .45), m, wdC('#e8efe6'));
  sb.add(new THREE.PlaneGeometry(.6, b * .9).rotateX(-PI / 2).translate(0, .45, 0), m, wdC('#e8efe6'));
  /* the stands are a ring of boxes around the oval, so the bowl and the pitch stay open */
  for (let i = 0; i < 24; i++) { const th = i / 24 * TAU, ex = Math.cos(th), ez = Math.sin(th), rad = Math.hypot(a * ex, b * ez), q = wdLocP(x, z, yaw, a * ex * .85, b * ez * .85); wdBox(q[0], y + H / 2 - 4, q[1], PI * rad / 24 * 1.15, H / 2, rad * .16, yaw + Math.atan2(-b * ex, -a * ez)); }
  WD.stadium = { x, z, y, a, b };
  for (const [sa, sb2] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const [px, pz] = wdLocP(x, z, yaw, sa * a * .8, sb2 * b * .8); wdKit('box', wdM(px, y, pz, 1.4, H + 18, 1.4), '#9aa0a4'); wdLight(px, y + H + 18, pz, '#f4f8ff', 40, 0); }
}

/* ---------- pavements: runways, taxiways, aprons, stands, helipads, roads; one 512 px atlas, one draw ----------
   atlas columns (64 px = 45 m wide): 0-3 runway ends (threshold at the bottom row, numbers upright for the landing pilot),
   4 runway middle, 5 (32 px) taxiway, 5b (32 px) road; right 128 px: helipad, apron concrete, stand, plain asphalt */
const WD_AT = { end: c => [c * 64, 0, c * 64 + 64, 512], mid: [256, 0, 320, 512], taxi: [320, 0, 352, 512], road: [352, 0, 384, 512], pad: [384, 0, 512, 128], apron: [384, 128, 512, 256], stand: [384, 256, 512, 384], asph: [384, 384, 512, 512] };
// runway designator for heading yaw (compass heading = -yaw, north = -z)
function wdRwNum(yaw, suf) { let n = Math.round(((((-yaw / DEG) % 360) + 360) % 360) / 10); if (n === 0) n = 36; return String(n).padStart(2, '0') + (suf || ''); }
function wdAtlas(ends) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rng(911);
  const asph = (x0, y0, w, h, base) => { x.fillStyle = base; x.fillRect(x0, y0, w, h); for (let i = 0; i < w * h / 6; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.05)'; x.fillRect(x0 + r() * w, y0 + r() * h, 1, 1); } };
  const wh = 'rgba(238,240,240,.95)', ye = 'rgba(232,186,40,.95)';
  // runway ends
  for (let k = 0; k < 4; k++) {
    const x0 = k * 64; asph(x0, 0, 64, 512, '#3c3e41');
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(15,15,16,.22)'; x.fillRect(x0 + 20 + r() * 24, 230 + r() * 200, 2 + r() * 3, 10 + r() * 40); }
    x.fillStyle = wh; x.fillRect(x0 + 1, 0, 1.6, 512); x.fillRect(x0 + 61.4, 0, 1.6, 512);
    for (let i = 0; i < 6; i++) { x.fillRect(x0 + 5 + i * 4, 462, 2.4, 44); x.fillRect(x0 + 37 + i * 4, 462, 2.4, 44); }
    x.fillRect(x0 + 2, 508, 60, 2);
    const t = (ends[k] || '') + '', num = t.slice(0, 2), suf = t.slice(2);
    x.save(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = 'bold 30px Arial, Helvetica, sans-serif'; x.fillStyle = wh;
    x.translate(x0 + 32, 0); x.scale(.82, 1);
    if (suf) { x.fillText(suf, 0, 452); x.fillText(num, 0, 416); } else x.fillText(num, 0, 446);
    x.restore();
    for (let i = 0; i < 3; i++) { x.fillRect(x0 + 10 + i * 4, 276, 2.4, 32); x.fillRect(x0 + 50 - i * 4, 276, 2.4, 32); }
    x.fillRect(x0 + 13, 20, 8, 64); x.fillRect(x0 + 43, 20, 8, 64);
    for (let y = 0; y < 380; y += 85.33) if (y + 51 < 380) x.fillRect(x0 + 31, y + 10, 2, 51);
  }
  asph(256, 0, 64, 512, '#3d3f42'); x.fillStyle = wh; x.fillRect(257, 0, 1.6, 512); x.fillRect(317.4, 0, 1.6, 512);
  for (let y = 0; y < 512; y += 85.33) x.fillRect(287, y + 17, 2, 51);
  x.fillStyle = 'rgba(15,15,16,.12)'; for (let i = 0; i < 12; i++) x.fillRect(276 + r() * 24, r() * 500, 2, 20 + r() * 30);
  asph(320, 0, 32, 512, '#45474a'); x.fillStyle = ye; x.fillRect(335.3, 0, 1.4, 512); x.fillRect(321, 0, .8, 512); x.fillRect(322.6, 0, .8, 512); x.fillRect(349.4, 0, .8, 512); x.fillRect(350.8, 0, .8, 512);
  asph(352, 0, 32, 512, '#3a3c3f'); x.fillStyle = wh; x.fillRect(353, 0, 1, 512); x.fillRect(382, 0, 1, 512); for (let y = 0; y < 512; y += 32) x.fillRect(367.4, y, 1.2, 16);
  // helipad: concrete square, white edge, yellow circle, white H
  x.fillStyle = '#767879'; x.fillRect(384, 0, 128, 128); x.fillStyle = '#4b4e50'; x.fillRect(390, 6, 116, 116);
  x.strokeStyle = wh; x.lineWidth = 3; x.strokeRect(392, 8, 112, 112); x.strokeStyle = ye; x.lineWidth = 5; x.beginPath(); x.arc(448, 64, 44, 0, TAU); x.stroke();
  x.fillStyle = wh; x.fillRect(430, 40, 9, 48); x.fillRect(457, 40, 9, 48); x.fillRect(430, 60, 36, 8);
  // apron concrete: slabs
  x.fillStyle = '#6e706d'; x.fillRect(384, 128, 128, 128); for (let i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; x.fillRect(384 + r() * 128, 128 + r() * 128, 1, 1); }
  x.fillStyle = 'rgba(60,60,58,.35)'; for (let i = 0; i <= 128; i += 16) { x.fillRect(384 + i, 128, .8, 128); x.fillRect(384, 128 + i, 128, .8); }
  for (let i = 0; i < 3; i++) { x.fillStyle = 'rgba(40,38,34,.08)'; x.beginPath(); x.arc(400 + r() * 96, 144 + r() * 96, 2 + r() * 5, 0, TAU); x.fill(); }
  // stand: concrete, yellow lead-in line and stop bar, a box
  x.drawImage(c, 384, 128, 128, 128, 384, 256, 128, 128); x.fillStyle = ye; x.fillRect(447, 262, 2, 118); x.fillRect(436, 270, 24, 2.4); x.strokeStyle = 'rgba(232,186,40,.8)'; x.lineWidth = 1.4; x.strokeRect(392, 264, 112, 112);
  x.fillStyle = 'rgba(200,40,30,.7)'; x.fillRect(392, 376, 112, 1.6);
  asph(384, 384, 128, 128, '#3f4144');
  const t = wdOwn(new THREE.CanvasTexture(c)); t.anisotropy = 8; t.encoding = THREE.sRGBEncoding; return t;
}
function wdPaveMat(tex) {
  return wdOwn(new THREE.MeshStandardMaterial({ map: tex, roughness: .88, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, envMapIntensity: .5 }));
}
// a quad covering the local rect [x0,x1]x[z0,z1] of frame f (x, z, yaw, y), atlas rect a; canvas top = local -z; rot flips it 180 degrees
function wdPv(f, x0, z0, x1, z1, a, dy, rot) {
  const P = WD.pvP, U = WD.pvU, N = WD.pvN, y = f.y + (dy || 0), e = .6, u0 = (a[0] + e) / 512, u1 = (a[2] - e) / 512, vt = 1 - (a[1] + e) / 512, vb = 1 - (a[3] - e) / 512;
  const q = (lx, lz, ux, vz) => { const [wx, wz] = wdLocP(f.x, f.z, f.yaw, lx, lz); P.push(wx, y, wz); N.push(0, 1, 0); U.push(rot ? u0 + u1 - ux : ux, rot ? vt + vb - vz : vz); };
  const A = [x0, z0, u0, vt], B = [x1, z0, u1, vt], C = [x1, z1, u1, vb], D = [x0, z1, u0, vb];
  for (const v of [A, D, C, A, C, B]) q(v[0], v[1], v[2], v[3]);
}
// a strip from local z0 to z1 at lateral x0..x1, tiled every `tile` metres with atlas rect a
function wdPvStrip(f, x0, x1, z0, z1, a, tile, dy, rot) { const n = Math.max(1, Math.round((z1 - z0) / tile)), st = (z1 - z0) / n; for (let i = 0; i < n; i++) wdPv(f, x0, z0 + i * st, x1, z0 + (i + 1) * st, a, dy, rot); }
// a taxiway / road segment between two world points (y = surface)
function wdPvSeg(ax, az, bx, bz, y, w, a, dy, tile) {
  const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 1) return; const yaw = Math.atan2(-dx, -dz);
  wdPvStrip({ x: (ax + bx) / 2, z: (az + bz) / 2, yaw, y }, -w / 2, w / 2, -l / 2 - w * .1, l / 2 + w * .1, a, tile || (a === WD_AT.taxi ? 368 : 368), dy);
}
// a rectangle of tiles (apron concrete etc.), tile size ts metres
function wdPvArea(f, x0, x1, z0, z1, a, ts, dy) { const nx = Math.max(1, Math.round((x1 - x0) / ts)), nz = Math.max(1, Math.round((z1 - z0) / ts)), sx = (x1 - x0) / nx, sz = (z1 - z0) / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) wdPv(f, x0 + i * sx, z0 + j * sz, x0 + (i + 1) * sx, z0 + (j + 1) * sz, a, dy); }
/* a paved road ribbon draped on the terrain mesh (same atlas and draw as the airport pavements: edge lines, dashed centre line);
   pts = world [x,z] points or {x,z}; skips water, runways/pads and anything o.skip(x, z) rejects (bridges, canyons) */
function wdRoad(pts, w, o = {}) {
  const P = WD.pvP, U = WD.pvU, N = WD.pvN, a = WD_AT.road, e = .6, u0 = (a[0] + e) / 512, u1 = (a[2] - e) / 512, lift = o.lift ?? .4, wl = (WD.water ?? -1e9) + .8, S = [];
  const X = q => q.x ?? q[0], Z = q => q.z ?? q[1];
  for (let i = 0; i < pts.length - 1; i++) { const ax = X(pts[i]), az = Z(pts[i]), bx = X(pts[i + 1]), bz = Z(pts[i + 1]), k = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 16)); for (let j = 0; j < k; j++) S.push([lp(ax, bx, j / k), lp(az, bz, j / k)]); }
  S.push([X(pts[pts.length - 1]), Z(pts[pts.length - 1])]);
  const vy = f => 1 - (a[1] + e + (a[3] - a[1] - 2 * e) * f) / 512, L = 16 * w;
  const tri = (A, B, C) => { if ((B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]) < 0) { const t = B; B = C; C = t; } for (const q of [A, B, C]) { P.push(q[0], q[1], q[2]); N.push(0, 1, 0); U.push(q[3], q[4]); } };
  let v = 0, prev = null;
  for (let i = 0; i < S.length; i++) {
    const [x, z] = S[i], A = S[Math.max(0, i - 1)], B = S[Math.min(S.length - 1, i + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l * w / 2, nz = (B[0] - A[0]) / l * w / 2;
    const lx = x - nx, lz = z - nz, rx = x + nx, rz = z + nz, yl = wdMeshY(lx, lz), yr = wdMeshY(rx, rz);
    const ok = yl > wl && yr > wl && !wdFlatAt(x, z) && !wdFlatAt(lx, lz) && !wdFlatAt(rx, rz) && !(o.skip && o.skip(x, z));
    if (!ok) { prev = null; continue; }
    if (prev) { const d = Math.hypot(x - prev.x, z - prev.z) / L; let v0 = v, v1 = v + d; if (v1 > 1) { v0 = 0; v1 = d; } v = v1;
      const pl = [prev.lx, prev.yl, prev.lz, u0, vy(v0)], pr = [prev.rx, prev.yr, prev.rz, u1, vy(v0)], cl0 = [lx, yl + lift, lz, u0, vy(v1)], cr = [rx, yr + lift, rz, u1, vy(v1)];
      tri(pl, pr, cr); tri(pl, cr, cl0); }
    prev = { x, z, lx, lz, rx, rz, yl: yl + lift, yr: yr + lift };
  }
}
function wdPaveFinal() {
  if (!WD.pvP.length) return;
  const g = wdOwn(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(WD.pvP, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(WD.pvN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(WD.pvU, 2)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, wdPaveMat(wdAtlas(WD.rwEnds))); m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = -1; WD.root.add(m); WD.pave = m;
}

/* ---------- airports ----------
   wdAirportPlan(o) runs before the terrain (it registers the flat ground and the approach corridors), wdAirportBuild(ap, r)
   after it. o = { id, name, x, z, yaw, L, W, y, s (apron side: +1 = local +x), kind: 'intl'|'regional'|'strip'|'base',
   suf (designator suffix), rw2: { off, dz, L } second parallel runway on the far side, al/az apron length/centre, ad apron depth } */
function wdAirportPlan(o) {
  const s = o.s || 1, W = o.W || (o.kind === 'strip' ? 30 : 45), kind = o.kind || 'regional', tx = o.tx ?? W / 2 + (kind === 'intl' ? 170 : kind === 'strip' ? 70 : 120);
  const ad = o.ad ?? (kind === 'intl' ? 200 : kind === 'strip' ? 90 : 140), al = o.al ?? Math.min(o.L * .55, kind === 'intl' ? 1000 : 700), az = o.az ?? 0, bz = o.bz ?? (kind === 'intl' ? 260 : 180);
  const ap = Object.assign({}, o, { s, W, kind, tx, ad, al, az, bz, F: { x: o.x, z: o.z, yaw: o.yaw, y: o.y } });
  const xa = -s * (W / 2 + 80 + (o.rw2 ? o.rw2.off + W : 0)), xb = s * (tx + 12 + ad + bz), cx = (xa + xb) / 2, [fx, fz] = wdLocP(o.x, o.z, o.yaw, cx, 0);
  const hl = Math.max(o.L / 2, Math.abs(az) + al / 2) + 140;
  ap.flat = wdFlatR(fx, fz, o.yaw, Math.abs(xb - xa) / 2, hl, o.y, { m0: 30, bd: o.bd ?? 320 });
  wdFlatR(o.x, o.z, o.yaw, W / 2, o.L / 2, o.y, { app: o.app ?? 3400, m0: 0, bd: 0 });
  if (o.rw2) { const [rx, rz] = wdLocP(o.x, o.z, o.yaw, -s * o.rw2.off, o.rw2.dz || 0); ap.r2 = { x: rx, z: rz, L: o.rw2.L || o.L }; wdFlatR(rx, rz, o.yaw, W / 2, ap.r2.L / 2, o.y, { app: o.app ?? 3400, m0: 0, bd: 0 }); }
  WD.ap.push(ap); return ap;
}
// local helpers in the runway frame
function wdApL(ap, lx, lz) { return wdLocP(ap.x, ap.z, ap.yaw, lx, lz); }
function wdRunway(ap, cx, cz, L, W, sufA, sufB, lights) {
  const f = { x: cx, z: cz, yaw: ap.yaw, y: ap.y }, ea = WD.rwEnds.length, eb = ea + 1;
  WD.rwEnds.push(wdRwNum(ap.yaw, sufA), wdRwNum(ap.yaw + PI, sufB));
  const E = 360 * Math.min(1, L / 1500);
  wdPv(f, -W / 2, L / 2 - E, W / 2, L / 2, WD_AT.end(ea), .25, false);
  wdPv(f, -W / 2, -L / 2, W / 2, -L / 2 + E, WD_AT.end(eb), .25, true);
  if (L - 2 * E > 10) wdPvStrip(f, -W / 2, W / 2, -L / 2 + E, L / 2 - E, WD_AT.mid, 360, .25);
  // edge, threshold and end lights; centreline lights on big runways; approach lights with sequenced flashers; PAPI
  const lt = (lx, lz, c, sz, b, y) => { const [wx, wz] = wdLocP(cx, cz, ap.yaw, lx, lz); wdLight(wx, (y ?? ap.y) + .6, wz, c, sz, b || 0); };
  for (let z = -L / 2; z <= L / 2 + .1; z += 60) for (const sx of [-1, 1]) lt(sx * (W / 2 + 1.5), z, Math.abs(z) > L / 2 - 600 ? '#ffe9a8' : '#fff6e4', 6);
  for (const e of [-1, 1]) { for (let x = -W / 2; x <= W / 2; x += 4) { lt(x, e * (L / 2 + 2), '#2cff6a', 5); lt(x, e * (L / 2 - 2), '#ff3324', 4); } }
  if (lights >= 2) for (let z = -L / 2 + 30; z < L / 2; z += 30) lt(0, z, '#f4f8ff', 3);
  if (lights >= 1) for (const e of [-1, 1]) {
    const len = lights >= 2 ? 900 : 420;
    for (let d = 30, k = 0; d <= len; d += 30, k++) {
      const lz = e * (L / 2 + d), [wx, wz] = wdLocP(cx, cz, ap.yaw, 0, lz), gy = Math.max(groundY(wx, wz), WD.water ?? -1e9) + 1.5;
      for (let i = -2; i <= 2; i++) lt(i * 1.2, lz, '#fff6e8', 4.5, 0, gy);
      lt(0, lz, '#ffffff', 9, -(2 + (len - d) / len * .6), gy + .5);
      if (d === 300) for (let i = -12; i <= 12; i++) if (Math.abs(i) > 2) lt(i * 1.3, lz, '#fff6e8', 4.5, 0, gy);
    }
    for (let i = 0; i < 4; i++) lt(-e * (W / 2 + 15 + i * 9), e * (L / 2 - 300), i < 2 ? '#ff4030' : '#ffffff', 5);
  }
  // windsock near each threshold
  for (const e of [-1, 1]) { const [wx, wz] = wdLocP(cx, cz, ap.yaw, (W / 2 + 60) * (ap.s || 1), e * (L / 2 - 250)); wdKit('cyl', wdM(wx, ap.y - .2, wz, .12, 6, .12), '#d8d8d8'); wdKit('cone', wdLoc(wx, ap.y + 5.4, wz, Math.atan2(-WD.wdx, -WD.wdz) + PI, 0, 0, 0, .7, 4, .7, 0, PI / 2), '#ff7a1a'); }
  const name = ap.name + ' ' + WD.rwEnds[ea] + '/' + WD.rwEnds[eb], [ax, az] = wdLocP(cx, cz, ap.yaw, 0, L / 2 - 80), [bx, bz] = wdLocP(cx, cz, ap.yaw, 0, -L / 2 + 80);
  const rw = { id: ap.id + (WD.runways.filter(q => q.ap === ap.id).length ? '-2' : ''), ap: ap.id, name, p: new THREE.Vector3(cx, ap.y, cz), yaw: ap.yaw, len: L, w: W,
    ends: [{ id: WD.rwEnds[ea], p: new THREE.Vector3(ax, ap.y, az), yaw: ap.yaw }, { id: WD.rwEnds[eb], p: new THREE.Vector3(bx, ap.y, bz), yaw: ap.yaw + PI }] };
  WD.runways.push(rw); return rw;
}
function wdAirportBuild(ap, r, o = {}) {
  const s = ap.s, W = ap.W, L = ap.L, y = ap.y, F = ap.F, yaw = ap.yaw, kind = ap.kind, big = kind === 'intl';
  const sufA = ap.rw2 ? (s > 0 ? 'R' : 'L') : '', sufB = ap.rw2 ? (s > 0 ? 'L' : 'R') : '';
  wdRunway(ap, ap.x, ap.z, L, W, sufA, sufB, big ? 2 : kind === 'strip' ? 0 : 1);
  if (ap.r2) wdRunway(ap, ap.r2.x, ap.r2.z, ap.r2.L, W, sufB, sufA, big ? 2 : 1);
  // taxiways: parallel, end and exit connectors (also across to the second runway), blue edge lights
  const tw = kind === 'strip' ? 15 : 23, T = WD_AT.taxi, tL = (lx0, lz0, lx1, lz1) => { const [ax, az] = wdApL(ap, lx0, lz0), [bx, bz] = wdApL(ap, lx1, lz1); wdPvSeg(ax, az, bx, bz, y, tw, T, .15);
    const l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / 50); for (let i = 0; i <= n; i++) for (const sd of [-1, 1]) { const t = i / Math.max(1, n), px = lp(ax, bx, t), pz = lp(az, bz, t), dx = (bz - az) / (l || 1), dz = -(bx - ax) / (l || 1); wdLight(px + dx * sd * (tw / 2 + 1), y + .5, pz + dz * sd * (tw / 2 + 1), '#3a6bff', 3.5, 0); } };
  const zA = -L / 2 + 20, zB = L / 2 - 20;
  tL(s * ap.tx, zA, s * ap.tx, zB);
  const exits = kind === 'strip' ? [zA, zB] : [zA, -L * .2, L * .2, zB];
  for (const ez of exits) tL(s * (W / 2 - 2), ez, s * ap.tx, ez);
  if (ap.r2) { const xo = -s * ap.rw2.off; for (const ez of [ap.rw2.dz - ap.r2.L / 2 + 20, ap.rw2.dz + ap.r2.L / 2 - 20, ap.rw2.dz]) tL(xo + s * (W / 2 - 2), ez, -s * (W / 2 + 2), ez); }
  // apron (concrete) with stands, hangars, terminal, tower, fuel farm, car park
  const xA0 = s * (ap.tx + tw / 2), xA1 = s * (ap.tx + tw / 2 + ap.ad), za0 = ap.az - ap.al / 2, za1 = ap.az + ap.al / 2;
  wdPvArea(F, Math.min(xA0, xA1), Math.max(xA0, xA1), za0, za1, WD_AT.apron, 48, .08);
  const bx0 = s * (ap.tx + tw / 2 + ap.ad + 10);
  const stY = yaw - s * PI / 2, hgY = yaw + s * PI / 2;
  const liveries = [['#2c5a9a', '#2c5a9a'], ['#b8302a', '#b8302a'], ['#1f6b5a', '#c9a13a'], ['#4a3a8a', '#4a3a8a'], ['#e07a2a', '#2f3a4a'], ['#0f3a6a', '#c8202a'], ['#6a6e72', '#2a8acb']];
  const nTerm = big ? .62 : kind === 'strip' ? .3 : .5, tz0 = za0 + 20, tz1 = za0 + ap.al * nTerm;
  // terminal: glass hall with a long curved roof (strip: a small office); stands with aircraft in front
  if (kind !== 'base') {
    const td = big ? 70 : kind === 'strip' ? 18 : 34, th = big ? 22 : kind === 'strip' ? 6 : 12, [tcx, tcz] = wdApL(ap, bx0 + s * td / 2, (tz0 + tz1) / 2), tl = tz1 - tz0;
    if (kind === 'strip') wdBld(tcx, tcz, y, td, Math.min(tl, 40), th, yaw, '#e6e2d8', { rc: '#6d6f72' });
    else { wdKit('glass', wdLoc(tcx, y - 3, tcz, yaw, 0, 0, 0, td, th + 3, tl), big ? '#7f9cb4' : '#8aa4b4'); wdKit('cyl', wdLoc(tcx, y + th - .5, tcz, yaw, 0, 0, -tl / 2 - 1, td * .56, tl + 2, th * .3, 0, PI / 2), '#d6d8da'); wdBox(tcx, y + th / 2, tcz, td / 2, th / 2 + 2, tl / 2, yaw); }
    const sp = big ? 78 : kind === 'strip' ? 44 : 56, n = Math.floor((tz1 - tz0 - 10) / sp);
    for (let i = 0; i < n; i++) {
      const lz = tz0 + sp * (i + .5) + 5, len = big ? r.pick([38, 40, 44, 58, 62]) : kind === 'strip' ? r.pick([14, 16, 20]) : r.pick([26, 28, 32, 36]), [px, pz] = wdApL(ap, bx0 - s * (len * .55 + 8), lz);
      const sf = { x: wdApL(ap, bx0 - s * 34, lz)[0], z: wdApL(ap, bx0 - s * 34, lz)[1], yaw: stY, y }; wdPv(sf, -sp * .45, -34, sp * .45, 34, WD_AT.stand, .12);
      if (r() < (big ? .85 : .7)) { const lv = r.pick(liveries); wdAirliner(px, pz, y, stY, len, { eng: len > 55 ? 4 : 2, tail: lv[0], stripe: lv[1], prop: kind !== 'intl' && len < 30 }); }
      if (big) { const [jx, jz] = wdApL(ap, bx0 - s * 12, lz - 6); wdKit('box', wdLoc(jx, y + 4, jz, yaw, 0, 0, 0, 24, 3.4, 3.6), '#c9ccce'); const [qx, qz] = wdApL(ap, bx0 - s * 20, lz - 6); wdKit('box', wdM(qx, y, qz, 1, 4, 1), '#5a5e62'); }
    }
    // car park and access road behind the terminal
    const [cx2, cz2] = wdApL(ap, bx0 + s * (td + 40), (tz0 + tz1) / 2); wdPvArea({ x: cx2, z: cz2, yaw, y }, -30, 30, -tl * .4, tl * .4, WD_AT.asph, 60, .1);
    const cc = ['#d8d8d8', '#2a2a2c', '#8a9096', '#9a2a24', '#2a4a7a', '#e6e6e2', '#4a5058'];
    for (let i = 0; i < (big ? 120 : 40); i++) { const [qx, qz] = wdLocP(cx2, cz2, yaw, r.r(-26, 26), r.r(-tl * .38, tl * .38)); WD.cars.push([qx, y, qz, yaw + (r() < .5 ? 0 : PI), r.pick(cc)]); }
    ap.road = wdApL(ap, bx0 + s * (td + 80), (tz0 + tz1) / 2);
  }
  // hangars along the rest of the apron, doors facing the runway; a parking spot in front of each
  const nh = o.hangars ?? (big ? 4 : kind === 'strip' ? 2 : 3), hw = big ? 80 : kind === 'base' ? 60 : kind === 'strip' ? 30 : 46, hd = big ? 70 : kind === 'base' ? 55 : kind === 'strip' ? 24 : 40, hh = big ? 24 : kind === 'strip' ? 8 : 15;
  const hz0 = kind === 'base' ? za0 + 30 : tz1 + 30;
  for (let i = 0; i < nh; i++) {
    const lz = hz0 + hw * .55 + i * (hw + 14); if (lz + hw / 2 > za1 + 40) break;
    const [hx, hz] = wdApL(ap, bx0 + s * hd / 2, lz), open = i % 2 === 0;
    wdHangar(hx, hz, y, hgY, hw, hd, hh, r.pick(['#d3d7da', '#c9ced2', '#b9c1c7', '#dcdcd6']), { open, band: r.pick(['#2f5f8f', '#3a6a4a', '#8a2a24', '#4a4f55']) });
    const [px, pz] = wdApL(ap, bx0 - s * (hd * .2 + 32), lz); WD.hangars.push({ p: new THREE.Vector3(px, y, pz), yaw: hgY, ap: ap.id });
    if (open && kind !== 'strip') { const [ix, iz] = wdApL(ap, bx0 + s * hd * .45, lz); wdAirliner(ix, iz, y, hgY, Math.min(hw * .45, 32), { tail: '#6a6e72', prop: kind !== 'intl' }); }
  }
  // military-style base: hardened shelters along a loop, a radome
  if (kind === 'base') {
    for (let i = 0; i < 6; i++) { const lz = ap.az + ap.al / 2 + 120 + i * 90; if (lz > L / 2 - 60) break; const [hx, hz] = wdApL(ap, s * (ap.tx + 90), lz); wdKit('cyl', wdLoc(hx, y - 1, hz, hgY, 0, 0, -20, 14, 40, 9, 0, PI / 2), '#a89a84'); wdKit('box', wdLoc(hx, y - 1, hz, hgY, 0, 0, -20.2, 20, 8.5, .6), '#5c5a54'); wdBox(hx, y + 4, hz, 14, 5, 20, hgY); const [sx, sz] = wdApL(ap, s * (ap.tx + 50), lz); wdPvSeg(sx, sz, ...wdApL(ap, s * ap.tx, lz), y, 16, WD_AT.taxi, .15); }
  }
  // control tower near the start of the apron, beacon on top
  { const [cx, cz] = wdApL(ap, bx0 + s * 30, za0 - 60), th = big ? 70 : kind === 'strip' ? 0 : 34;
    if (th) { wdKit('cyl', wdM(cx, y - 2, cz, 4.5, th + 2, 4.5), '#d8d8d4'); wdKit('cyl', wdM(cx, y + th, cz, 9, 2, 9), '#c9ccce'); wdKit('cyl', wdM(cx, y + th + 2, cz, 8.6, 5, 8.6), '#28353c'); wdKit('cyl', wdM(cx, y + th + 7, cz, 9.6, 1.4, 9.6), '#c9ccce');
      wdKit('cyl', wdM(cx, y + th + 8.4, cz, .3, 8, .3), '#8a8c8e'); wdCyl(cx, cz, y - 2, y + th + 8.4, 9.6, 9.6); wdLight(cx, y + th + 16.5, cz, '#2cff6a', 14, .05); wdLight(cx, y + th + 16.5, cz, '#ffffff', 14, .55);
      for (let a = 0; a < TAU; a += TAU / 10) wdLight(cx + Math.cos(a) * 8.8, y + th + 4.4, cz + Math.sin(a) * 8.8, '#a8ffd0', 3.5, 0); WD.ctower = { x: cx, z: cz, y: y + th }; }
    else { wdBld(cx, cz, y, 10, 8, 5, yaw, '#e6e2d8', { rc: '#5e6164' }); wdKit('box', wdM(cx, y + 5.7, cz, 5, 3, 5), '#3a4a52'); } }
  // airport radar, fuel farm, fire station, apron flood masts, helipad
  if (kind !== 'strip') { const [rx, rz] = wdApL(ap, -s * (W / 2 + (ap.rw2 ? ap.rw2.off + W + 60 : 140)), L * .18); wdRadar(rx, rz, y, 14, '#dcdedf'); }
  { const n = big ? 6 : kind === 'strip' ? 2 : 4; for (let i = 0; i < n; i++) { const [fx, fz] = wdApL(ap, bx0 + s * (40 + (i % 2) * 30), za1 + 70 + Math.floor(i / 2) * 30); wdTankF(fx, fz, y, kind === 'strip' ? 5 : 9, kind === 'strip' ? 5 : 10, '#eceae4'); } }
  if (kind !== 'strip') { const [fx, fz] = wdApL(ap, s * (ap.tx + 60), -L * .02); wdHangar(fx, fz, y, hgY, 34, 22, 9, '#c8c8c2', { band: '#b8302a' }); }
  for (let i = 0; i < (big ? 6 : 3); i++) { const lz = lp(za0 + 40, za1 - 40, (i + .5) / (big ? 6 : 3)), [mx, mz] = wdApL(ap, s * (ap.tx + tw / 2 + ap.ad * .5), lz); wdKit('box', wdM(mx, y, mz, .9, 28, .9), '#8a8e92'); wdLight(mx, y + 28, mz, '#ffe0a8', 42, 0); }
  { const [px, pz] = wdApL(ap, s * (ap.tx + tw / 2 + ap.ad - 26), za1 - 26); wdPad(px, pz, y, 18, { onFlat: true, kind: 'airport' }); }
  if (!ap.road) ap.road = wdApL(ap, bx0 + s * 120, za0 + 60);
  WD.airfields.push(ap);
  return ap;
}
// a helipad (or a painted landing spot): flat, marked, lit; o.deck = elevated (a platform), o.onFlat = inside an existing flat
function wdPad(x, z, y, r, o = {}) {
  if (!o.onFlat && !o.planned) wdFlatC(x, z, r + 4, y, { deck: !!o.deck });
  const f = { x, z, yaw: o.yaw || 0, y }; wdPv(f, -r, -r, r, r, WD_AT.pad, o.deck ? .05 : .2);
  if (o.planned && !o.deck) { let lo = y; for (let a = 0; a < TAU; a += TAU / 8) lo = Math.min(lo, wdTerrY(x + Math.cos(a) * (r + 4), z + Math.sin(a) * (r + 4))); if (y - lo > .6) { wdKit('cyl', wdM(x, lo - 3, z, r + 4, y - lo + 3 - .02, r + 4), '#8e8f8c'); wdCyl(x, z, lo - 3, y, r + 4, r + 4); } }
  for (let a = 0; a < TAU; a += TAU / 12) wdLight(x + Math.cos(a) * (r + 1), y + .5, z + Math.sin(a) * (r + 1), '#ffd84a', 3.5, 0);
  const p = { p: new THREE.Vector3(x, y, z), r, kind: o.kind || 'pad' }; WD.pads.push(p); return p;
}
// plan a pad before the terrain is built (the flat shapes the height function)
/* the pad sits at the highest ground under it (so the terrain never pokes through), on a concrete plinth where the ground falls away;
   the terrain around it is only ever cut down to it */
function wdPadPlan(x, z, r, y, hb, sr) {
  hb = hb || WD.hBase;
  const ring = (cx, cz, R) => { let lo = 1e9, hi = -1e9; for (let a = 0; a < TAU; a += TAU / 12) for (const k of [0, .5, 1]) { const v = hb(cx + Math.cos(a) * R * k, cz + Math.sin(a) * R * k); if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };
  /* on rough ground, look around (up to sr metres) for the spot that is flattest over about one terrain cell around the pad */
  if (hb && sr) { let best = null; for (let d = 0; d <= sr; d += 30) for (let a = 0; a < TAU; a += d ? 30 / d : TAU) { const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, [lo, hi] = ring(cx, cz, r + 120), sc = hi - lo + d * .03 + (ring(cx, cz, r + 4)[0] < (WD.water ?? -1e9) + 1.5 ? 1e4 : 0); if (!best || sc < best[0]) best = [sc, cx, cz]; } x = best[1]; z = best[2]; y = -1e9; }
  if (!hb) return wdFlatC(x, z, r + 4, y, { m0: 16, bd: Math.max(60, r * 2), cut: true });
  const [lo, hi] = ring(x, z, r + 120), [, hi0] = ring(x, z, r + 4);
  /* gentle ground: a proper levelled pad (cut and fill); steep ground: the pad sits on a plinth at the highest point and the slope above is cut back */
  if (hi - lo < 45 && y < hi0 + 1) return wdFlatC(x, z, r + 4, Math.max(y, (lo + hi) / 2), { m0: r + 24, bd: 140 });
  const [lo0] = ring(x, z, r + 4);
  return wdFlatC(x, z, r + 4, Math.max(y, lo0 + .3), { m0: 16, bd: Math.max(70, r * 2.5), cut: true });
}
// the flattest spot (by the map's base height) within sr metres of (x, z), judged over radius R
function wdFlatSpot(x, z, R, sr) {
  const hb = WD.hBase; let best = null;
  for (let d = 0; d <= sr; d += 30) for (let a = 0; a < TAU; a += d ? 30 / d : TAU) { const cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d; let lo = 1e9, hi = -1e9; for (let b = 0; b < TAU; b += TAU / 10) for (const k of [0, .6, 1]) { const v = hb(cx + Math.cos(b) * R * k, cz + Math.sin(b) * R * k); lo = Math.min(lo, v); hi = Math.max(hi, v); } const sc = hi - lo + d * .03 + (lo < (WD.water ?? -1e9) + 1.5 ? 1e4 : 0); if (!best || sc < best[0]) best = [sc, cx, cz, lo]; }
  return [best[1], best[2], best[3]];
}
// plans every rescue site of a map before the terrain: villages and huts move to the flattest ground nearby (a cut terrace),
// the landing pad goes on the flattest spot near q.lp (q.py fixes its height: canyon floors, lake shores; no search at sea)
function wdRescuePlan(resc) {
  for (const q of resc) {
    if (q.k === 'village' || q.k === 'hut') { const sp = wdFlatSpot(q.p[0], q.p[1], q.k === 'village' ? 70 : 20, 240); q.p = [sp[0], sp[1]]; wdFlatC(q.p[0], q.p[1], q.k === 'village' ? 60 : 14, sp[2] + 1, { m0: 10, bd: 80, soft: true, cut: true }); if (!q.lp0) q.lp = [q.p[0] + (q.lp[0] - q.p[0]) * .8, q.p[1] + (q.lp[1] - q.p[1]) * .8]; }
    if (!q.lp) continue;
    const sea = q.k === 'boat' || q.k === 'ship', y = q.py ?? Math.max(WD.hBase(q.lp[0], q.lp[1]), (WD.water ?? -1e9) + 2.6);
    const pf = wdPadPlan(q.lp[0], q.lp[1], 14, y, null, sea || q.py !== undefined ? 0 : 220); q.lp = [pf.x, pf.z];
  }
}
/* rescue sites: kind 'hiker' (ridge or glacier), 'boat' (at sea), 'village' (remote), 'ship' (aground), 'hut' (mountain hut).
   A marked landing spot (lp, flat) is near the site p; orange smoke and a blinking flare mark it. */
function wdRescue(kind, name, p, lp0, r, o = {}) {
  const y = groundY(p[0], p[1]), sy = o.y ?? y, ly = groundY(lp0[0], lp0[1]);
  const lpad = o.pad || wdPad(lp0[0], lp0[1], ly, 14, { planned: true, kind: 'rescue' });
  const R0 = o.rad || 70, sb = o.sb;
  if (kind === 'hiker') { wdKit('cone', wdM(p[0], sy, p[1], 1.8, 1.6, 1.4, r() * 3), '#ff6a1a'); wdKit('cone', wdM(p[0] + 4, sy, p[1] + 2, 1.5, 1.4, 1.2, r() * 3), '#ffb21a'); for (let i = 0; i < 3; i++) { wdKit('cyl', wdM(p[0] - 3 + i * 1.4, sy, p[1] - 3, .25, 1.4, .25), r.pick(['#d8402a', '#2a6ad8', '#e8c02a'])); wdKit('sph', wdM(p[0] - 3 + i * 1.4, sy + 1.6, p[1] - 3, .22, .22, .22), '#e2b48a'); } }
  else if (kind === 'hut') { wdHouse(p[0], p[1], sy, 12, 8, 4.5, r() * 3, '#8a5a3a', '#5a2e24', { pitch: 1.2 }); wdKit('box', wdM(p[0] + 8, sy, p[1] + 4, .3, 6, .3), '#5a5e62'); }
  else if (kind === 'village') { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * .5, d = r.r(25, 60), x = p[0] + Math.cos(a) * d, z = p[1] + Math.sin(a) * d; wdHouse(x, z, groundY(x, z), r.r(8, 12), r.r(6, 8), r.r(4, 5.5), a, o.wc || r.pick(['#e8e2d4', '#d8c8a8', '#c8b898']), o.rc || r.pick(['#6a4a3a', '#5a5e62', '#8a3a2a']), { pitch: 1 }); } }
  else if (kind === 'boat' && WD.water === null) { for (let i = 0; i < 2; i++) { const x = p[0] + i * 7, z = p[1] + i * 3; wdKit('cyl', wdM(x, sy - .4, z, 1.8, .9, 3.6, r() * 3), '#ff6a1a'); for (let k = 0; k < 2; k++) { wdKit('cyl', wdM(x - .5 + k, sy + .4, z, .25, 1, .25), '#2a6ad8'); wdKit('sph', wdM(x - .5 + k, sy + 1.6, z, .22, .22, .22), '#e2b48a'); } } }
  else if (kind === 'boat') { wdShip(sb, p[0], p[1], r() * TAU, 'fishing', r, { moored: true, hc: '#e8e4da' }); wdKit('cyl', wdM(p[0] + 9, (WD.water || 0) - .3, p[1] + 6, 2.2, .9, 2.2), '#ff6a1a'); }
  else if (kind === 'ship') { const yaw = o.yaw ?? r() * TAU, L = wdHull(sb, p[0], p[1], yaw, 120, 18, 9, 6, { lo: '#2a2a2a', hi: '#3a4a5a', y: (WD.water || 0) - 2.5 }); wdKit('win', L(0, 9, 44, 16, 10, 14, 0, 0, .06), '#e8e6df'); wdKit('box', L(0, 19, 46, 5, 7, 5), '#2a2e32'); for (let i = -40; i < 30; i += 20) wdKit('box', L(0, 9, i, 12, 3, 12), '#5a4a3a'); }
  const sx = kind === 'ship' || kind === 'boat' && WD.water !== null ? p[0] : p[0] + 6, sz = kind === 'ship' || kind === 'boat' && WD.water !== null ? p[1] : p[1] + 6, smY = kind === 'ship' ? sy + 22 : kind === 'boat' ? (WD.water ?? sy) + 3 : sy + 1;
  wdPlume(sx, smY, sz, 9, { n: 8, rh: 230, rise: 7, c: [1, .45, .12] });
  wdLight(sx, smY + 1, sz, '#ff4a1a', 9, .15);
  const res = { p: new THREE.Vector3(p[0], sy, p[1]), kind, name, r: R0, pad: lpad.p.clone(), padR: lpad.r };
  WD.rescues.push(res); return res;
}
// a mountain lake / reservoir: a flat water disc at level y over its basin (groundY returns the surface inside R)
function wdLakeMat(col) {
  if (WD.lakeMat) return WD.lakeMat;
  const m = WD.lakeMat = wdOwn(new THREE.MeshStandardMaterial({ color: wdC(col || '#1d4a5a'), roughness: .08, metalness: .1, envMapIntensity: 1 })), U = WD.U;
  m.onBeforeCompile = s => { s.uniforms.uT = U.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec3 vWP;' + WD_GLN).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
    { vec2 q = vWP.xz * .11; float e = .35; float h0 = wdN(q + uT * .2) + wdN(q * 2.3 - uT * .3) * .5;
      float hx = wdN(q + vec2(e, 0.) + uT * .2) + wdN((q + vec2(e, 0.)) * 2.3 - uT * .3) * .5, hz = wdN(q + vec2(0., e) + uT * .2) + wdN((q + vec2(0., e)) * 2.3 - uT * .3) * .5;
      normal = normalize(normal + (viewMatrix * vec4(h0 - hx, 0., h0 - hz, 0.)).xyz * .16 * (1. - smoothstep(300., 1500., distance(vWP, cameraPosition)))); }`); };
  WD.lakeCol = col || '#1d4a5a'; return m;
}
function wdLake(x, z, R, y, col) {
  WD.lakes.push({ x, z, R, R2: R * R, y });
  const g = wdOwn(new THREE.CircleGeometry(R, 64).rotateX(-PI / 2)), mesh = new THREE.Mesh(g, wdLakeMat(col)); mesh.position.set(x, y, z); mesh.receiveShadow = !!G.q.shadow; mesh.renderOrder = 1; WD.root.add(mesh);
}
// parked cars (cheap boxes, merged)
function wdCarsFinal(sb) { for (const [x, y, z, yaw, c] of WD.cars) { wdSB(sb, 'box', wdLoc(x, y, z, yaw, 0, 0, 0, 1.9, 1.1, 4.4), c); wdSB(sb, 'box', wdLoc(x, y + 1.1, z, yaw, 0, 0, .3, 1.7, .55, 2.2), '#1e2328'); } }
// street lights along a polyline of world points, every `step` metres (night only)
function wdStreetLights(pts, step, col, off) {
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], ax = a[0] ?? a.x, az = a[1] ?? a.z, bx = b[0] ?? b.x, bz = b[1] ?? b.z, l = Math.hypot(bx - ax, bz - az);
    for (; acc < l; acc += step) { const t = acc / l, x = lp(ax, bx, t), z = lp(az, bz, t), nx = (bz - az) / l, nz = -(bx - ax) / l; for (const sd of off ? [-1, 1] : [0]) { const px = x + nx * sd * off, pz = z + nz * sd * off; wdLight(px, Math.max(wdTerrY(px, pz), WD.water ?? -1e9) + 10, pz, col || '#ffc982', 11, 0); } }
    acc -= l; }
}

/* ---------- towns and cities ----------
   o = { x, z, yaw, R (towers inside), R2 (mid-rise), R3 (houses), blk, st (street width), hmax, ok(x,z) → bool, gm, r, wc: wall colours, rc: roof colours,
   blvd: boulevard width along local z through the centre, lights } → { towers: [{x,z,h,w}], blvd } */
function wdCity(o) {
  const r = o.r, blk = o.blk || 120, st = o.st || 24, R3 = o.R3 || o.R2 * 1.5, n = Math.ceil(R3 / blk), towers = [], gm = o.gm, bv = o.blvd || 0;
  const glassC = ['#6f8aa0', '#5a7388', '#7c95a4', '#8a9aa2', '#4f6678', '#86929a', '#6a7f8c', '#9aa6ab', '#7a8a7c', '#8b7f6c'];
  const wc = o.wc || ['#d8d4cc', '#c8c2b6', '#e6e2da', '#b8b2a8', '#cfc6b4', '#d6d0c2', '#a8a49c'], rc = o.rc || ['#5a5e62', '#6a4a3a', '#7a5a48', '#4a4e52', '#8a6a52'];
  const L = (lx, lz) => wdLocP(o.x, o.z, o.yaw, lx, lz), lights = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    let lx = i * blk, lz = j * blk; if (bv) lx += Math.sign(i) * bv / 2;
    const [cx, cz] = L(lx, lz), d = Math.hypot(lx, lz) * (1 + .22 * (r() - .5)); if (d > R3) continue;
    if (!o.ok(cx, cz, blk * .5)) continue;
    const y0 = Math.min(wdTerrY(cx - 30, cz - 30), wdTerrY(cx + 30, cz + 30), wdTerrY(cx - 30, cz + 30), wdTerrY(cx + 30, cz - 30));
    const bw = blk - st;
    if (gm) { gm.style(o.road || '#3a3c3e', .92).rect(cx, cz, blk / 2 + 2, blk / 2 + 2, o.yaw); if (d < o.R2) gm.style(o.pave || '#727472', .85).rect(cx, cz, bw / 2 + 2, bw / 2 + 2, o.yaw); else gm.style(o.yard || '#65764a', .75).rect(cx, cz, bw / 2 + 1, bw / 2 + 1, o.yaw); }
    if (d < o.R) {
      if (r() < .12) { if (gm) gm.style('#4f7a3a', .9).rect(cx, cz, bw / 2 - 4, bw / 2 - 4, o.yaw); WD.parks.push([cx, y0, cz, bw]); continue; }
      const k = 1 - d / o.R, h = 50 + o.hmax * Math.pow(k, 1.25) * r.r(.55, 1.05), tw = r.r(32, Math.min(56, bw * .8)), td = r.r(30, Math.min(56, bw * .8));
      const top = wdTower(cx, cz, y0, tw, td, h, o.yaw + (r() < .15 ? r.r(-.3, .3) : 0), r.pick(glassC), { style: r.pick([0, 0, 1, 1, 2, 3]) });
      towers.push({ x: cx, z: cz, y: y0, h: top, w: Math.max(tw, td) });
      if (bw - tw > 30) wdBld(...L(lx + (tw / 2 + (bw - tw) / 4) * (r() < .5 ? 1 : -1), lz), y0, (bw - tw) / 2 - 4, bw * .8, r.r(14, 30), o.yaw, r.pick(wc), {});
      lights.push([cx, cz]);
    } else if (d < o.R2) {
      const nb = r.i(2, 4);
      for (let b = 0; b < nb; b++) { const qx = (b % 2 ? 1 : -1) * bw * .25, qz = (b < 2 ? -1 : 1) * bw * .25, [bx, bz] = L(lx + qx, lz + qz), h = r.r(12, 48) * (1.2 - d / o.R2 * .6);
        if (r() < .3 && d < o.R * 1.4) wdBld(bx, bz, y0, bw * .45, bw * .45, h * 1.4, o.yaw, r.pick(glassC), { glass: true }); else wdBld(bx, bz, y0, bw * .46, bw * .44, h, o.yaw, r.pick(wc), {}); }
      if (r() < .4) lights.push([cx, cz]);
    } else {
      /* houses in rows facing the four streets around the block, back gardens in the middle */
      const per = r() < .5 ? 2 : 3, e = bw / 2 - 9;
      for (let sd = 0; sd < 4; sd++) for (let k = 0; k < per; k++) { if (r() < .14) continue; const t = ((k + .5) / per - .5) * bw * .86, q = sd === 0 ? [t, -e] : sd === 1 ? [e, t] : sd === 2 ? [-t, e] : [-e, -t];
        const [hx, hz] = L(lx + q[0], lz + q[1]), yh = wdTerrY(hx, hz); if (yh < (WD.water ?? -1e9) + 2) continue;
        const hw2 = r.r(11, 15), hd = r.r(8, 10.5); wdHouse(hx, hz, yh, sd % 2 ? hd : hw2, sd % 2 ? hw2 : hd, r.r(5, 7.5), o.yaw, r.pick(wc), r.pick(rc), { pitch: r.r(.6, .9) }); }
      for (let t = 0; t < 4; t++) { const [tx, tz] = L(lx + r.r(-.45, .45) * bw, lz + r.r(-.45, .45) * bw); WD.cityTrees.push([tx, wdTerrY(tx, tz), tz, r.r(.6, 1)]); }
      if (r() < .25) lights.push([cx, cz]);
    }
  }
  if (gm && bv) gm.style('#3a3c3e', .95).line([L(0, -o.R2), L(0, o.R2)], bv * .9);
  for (const [x, z] of lights) for (const [a, b] of [[-1, -1], [1, 1]]) { const [qx, qz] = wdLocP(x, z, o.yaw, a * blk / 2, b * blk / 2); wdLight(qx, wdTerrY(qx, qz) + 9, qz, '#ffc27a', 12, 0); }
  if (bv) for (let lz = -o.R2; lz < o.R2; lz += 45) for (const s of [-1, 1]) { const [qx, qz] = L(s * bv * .42, lz); if (wdTerrY(qx, qz) > (WD.water ?? -1e9) + 1) wdLight(qx, wdTerrY(qx, qz) + 10, qz, '#ffd29a', 12, 0); }
  return { towers, blvd: bv };
}
// trees along a list [x,y,z,s] filtered off pavements and water
function wdTreeList(list, kind, rt) { return wdTrees(kind, list.filter(t => wdGMw(t[0], t[2]) < .35 && !wdFlatAt(t[0], t[2]) && t[1] > (WD.water ?? -1e9) + 1.5), rt); }
// a quick check: point is clear of flats (with margin)
function wdOffFlat(x, z, m) { for (const f of WD.flats) if (wdInFlat(f, x, z, m || 0)) return false; return true; }
// coastline / rim helper: n points where the height function crosses level lv along rays from (cx, cz)
function wdRim(hf, cx, cz, lv, r0, r1, n) { const out = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; let lo = r0, hi = r1; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (hf(cx + Math.cos(a) * m, cz + Math.sin(a) * m) > lv) lo = m; else hi = m; } out.push({ a, x: cx + Math.cos(a) * lo, z: cz + Math.sin(a) * lo, d: lo }); } return out; }
// carve a valley / canyon / fjord along a path field P (wdPath with y per point): floor at P.y, walls rising `bank` m per m beyond w0, blending out by w1
function wdCarve(h, P, x, z, w0, w1, bank) { const d = P(x, z); if (d >= w1) return h; const t = P.y(x, z) + Math.max(0, d - w0) * bank; return t < h ? lp(t, h, wdS(w0, w1, d)) : h; }
// a river / stream ribbon along a polyline (world [x,z] points) at heights from yf(x,z), width w (shares the lake material, not solid)
function wdRiver(pts, w, yf) {
  const P = [], N = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], ax = a.x ?? a[0], az = a.z ?? a[1], bx = b.x ?? b[0], bz = b.z ?? b[1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * w / 2, nz = (bx - ax) / l * w / 2, ya = yf(ax, az), yb = yf(bx, bz);
    for (const v of [[ax - nx, ya, az - nz], [ax + nx, ya, az + nz], [bx + nx, yb, bz + nz], [ax - nx, ya, az - nz], [bx + nx, yb, bz + nz], [bx - nx, yb, bz - nz]]) { P.push(...v); N.push(0, 1, 0); } }
  const g = wdOwn(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, wdLakeMat()); m.renderOrder = 1; m.matrixAutoUpdate = false; WD.root.add(m); return m;
}
// a lake basin: a bowl below the surface inside R and a rim at least 8 m above it just outside, so the flat water disc never hangs in the air
function wdBasin(h, x, z, L) { const t = Math.hypot(x - L.x, z - L.z) / L.R, t1 = 1 + Math.max(.12, 175 / L.R), t2 = t1 + 260 / L.R; if (t < 1) return L.y - (L.d || 24) * (1 - t * t) - .5; if (t < t1) return Math.max(h, L.y + 6); if (t < t2) return Math.max(h, lp(L.y + 6, h, wdS(t1, t2, t))); return h; }
// a small-town street grid on the ground map, with street lights at the crossings
function wdStreets(gm, x, z, rx, rz, yaw, sx, sz, y) {
  gm.style('#45474a', .85); const L = (a, b) => wdLocP(x, z, yaw, a, b);
  for (let a = -rx; a <= rx + 1; a += sx) gm.line([L(a, -rz), L(a, rz)], 7);
  for (let b = -rz; b <= rz + 1; b += sz) gm.line([L(-rx, b), L(rx, b)], 7);
  for (let a = -rx; a <= rx + 1; a += sx) for (let b = -rz; b <= rz + 1; b += sz) { const [px, pz] = L(a, b), gy = y ?? wdTerrY(px, pz); if (gy > (WD.water ?? -1e9) + 1) wdLight(px, gy + 8, pz, '#ffc27a', 10, 0); }
}
// a stepped canyon: ledges every `st` metres of height with near-vertical walls between them
function wdCarveStep(h, P, x, z, w0, w1, bank, st) { const d = P(x, z); if (d >= w1) return h; const v = Math.max(0, d - w0) * bank, k = Math.floor(v / st), f = v / st - k, t = P.y(x, z) + (k + Math.pow(f, 5)) * st; return t < h ? lp(t, h, wdS(w0 + (w1 - w0) * .55, w1, d)) : h; }

/* Bay City International: a modern coastal city on a bay. Glass towers downtown along a boulevard, a red suspension bridge over the
   bay mouth, a container port with gantry cranes, a cruise terminal, a stadium, highways; a two-runway international airport on
   reclaimed land; golden hills and a mountain range to the north, an island with a lighthouse offshore */
WD_MAPS.bay = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('bay-trees'));
    const zc = x => 1500 + 260 * Math.sin(x / 1100 + .4) + 120 * n(x / 500, 3.1), BX = 700, BZ = -100, BRX = 1300, BRZ = 900, CX = z => 400 + 70 * Math.sin(z / 300);
    const isl = { x: -1800, z: 2650, r: 260 };
    WD.zc = zc; WD.bayC = { x: BX, z: BZ };
    // land and water: ocean to the south, the bay, the channel joining them
    const sea = (x, z) => {
      const dO = z - zc(x), eb = Math.hypot((x - BX) / BRX, (z - BZ) / BRZ) * (1 + .05 * n(x / 400, z / 400)), dB = (eb - 1) * 900, dC = z > 250 ? Math.abs(x - CX(z)) - 270 : 1e4;
      return Math.max(wdS(-40, 140, dO), wdS(40, -160, dB), wdS(40, -120, dC));
    };
    const hBase = (x, z) => {
      const vk = 1 - .88 * Math.exp(-(((x - 2150 - (z + 1000) * .12) / 1000) ** 2)) * wdS(1200, -400, z);
      const lf = wdS(0, 1100, (Math.hypot((x - BX) / BRX, (z - BZ) / BRZ) - 1) * 900);
      const hills = 30 + 26 * n.fbm(x / 900, z / 900, 3) + wdS(-200, -2600, z) * (340 + 260 * n.ridge(x / 1300, z / 1300, 4)) * vk * (.25 + .75 * lf) + wdS(-1800, -3200, x) * 220 * (.5 + n.fbm(x / 700, z / 700, 2));
      const city = Math.exp(-(((x + 700) / 1100) ** 2 + ((z - 600) / 900) ** 2)) * .75;
      let h = lp(hills, 12 + 10 * n(x / 400, z / 400), city) + wdEdge(x, z, S) * 600 * wdS(150, -1100, z - zc(x));
      const w = sea(x, z); h = lp(h, -24 - 10 * wdS(0, 900, Math.max(z - zc(x), 0)), w);
      const di = Math.hypot(x - isl.x, z - isl.z); if (di < isl.r * 1.6) h = Math.max(h, lp(-20, 70 * (1 - di / isl.r) + 6, wdS(isl.r * 1.5, isl.r * .8, di)));
      return h;
    };
    WD.hBase = hBase;
    // the airport: two parallel runways running north-south on land reclaimed from the bay's east shore
    const ap = wdAirportPlan({ id: 'bay-intl', name: 'Bay City International', x: 2450, z: 150, yaw: -.08, L: 2600, y: 4, s: 1, kind: 'intl', rw2: { off: 420, dz: 250, L: 2200 }, al: 1150, az: -120, app: 3400 });
    // harbour flats (container terminal on the bay's north shore; a cruise pier downtown), pads
    const port = { x: 450, z: -990, yaw: 0, hw: 520, hl: 110 }; wdFlatR(port.x, port.z, 0, port.hw, port.hl, 3, { m0: 10, bd: 380 });
    const hosp = { x: -1250, z: 150 }; wdPadPlan(hosp.x, hosp.z, 16, Math.max(6, hBase(hosp.x, hosp.z)));
    const stad = { x: -1650, z: -150 }; stad.y = Math.max(6, hBase(stad.x, stad.z)); wdFlatC(stad.x, stad.z, 150, stad.y, { m0: 10, bd: 140 });
    const resc = [
      { k: 'boat', name: 'Fishing boat adrift off Gull Island', p: [-1250, 2950], lp: [isl.x + 60, isl.z - 40] },
      { k: 'ship', name: 'Freighter aground on Point Reyes Shoal', p: [-2780, 1950], lp: [-2600, 1180] },
      { k: 'hiker', name: 'Hikers on Summit Ridge', p: [-1150, -2620], lp: [-1050, -2520] },
      { k: 'village', name: 'Cut-off hamlet in Mill Valley', p: [-2650, -1700], lp: [-2520, -1580] },
      { k: 'hut', name: 'Ranger hut on Eagle Peak', p: [1500, -2800], lp: [1600, -2700] },
    ];
    wdRescuePlan(resc);
    const hf = (x, z) => wdFlatH(hBase(x, z), x, z);
    const P = wdPal({ deep: '#0f3a4e', mid: '#2a6a76', sand: '#b8a882', wet: '#8f8266', grass: '#5f6e34', gold: '#8e7c44', dry: '#7e6c44', scrub: '#3e4e28', park: '#46682e', rock: '#6a6058', snowr: '#d8dde2' });
    const cf = (x, z, h, sl, o) => {
      if (h < -2) { wdLerp(o, P.deep, P.mid, wdS(-30, -3, h)); return; }
      if (h < 2.6) { wdLerp(o, P.wet, P.sand, wdS(-1, 2, h)); return; }
      wdLerp(o, P.grass, P.gold, cl(.5 + n(x / 500, z / 500) * 1.4, 0, 1)); wdLerpO(o, P.scrub, cl(n(x / 160, z / 160) * 1.6, 0, .7) * wdS(30, 120, h)); wdLerpO(o, P.dry, wdS(300, 600, h) * .5);
    };
    const fw = (x, z, h, sl) => h > 25 && h < 520 && sea(x, z) < .05 ? cl((n(x / 140, z / 140) + .02) * 3.2, 0, 1) * cl((n(x / 330 + 4, z / 330) + .05) * 3, 0, 1) * wdS(.5, .32, sl) * wdS(520, 420, h) : 0;
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#7a6e62', ra: .34, rb: .58, strata: .2, snow: 1250, forest: fw, canopy: '#2e3c20' });
    prog(.3); await wdYield();
    wdWater(0, '#0d4258', '#2f8a8c'); WD.waveK = 1; wdDepthBake(S * 1.3);
    const gm = wdGM(S * 1.15, '#8a9a4e');
    const sb = wdBuild();
    wdAirportBuild(ap, r);
    // highways: the coast road, the bay ring road to the airport, the bridge road through downtown
    const hw = [[[-3300, -900], [-2200, -900], [-1200, -700], [-300, -1250], [1100, -1350], [2000, -1400], [2900, -1500], [3600, -1500]],
      [[-1000, -2400], [-1000, -800], [-950, 200], [-700, 900], [-300, 1000], [-30, 1000]], [[830, 1000], [1300, 950], [1900, 1150], [2600, 1250], [ap.road[0], ap.road[1]]],
      [[-3300, 900], [-2400, 1000], [-1600, 1150], [-700, 900]], [[2900, -1500], [2950, -700], [ap.road[0], ap.road[1]]]].map(l => wdSpline(l, 40));
    gm.style('#5a5a54', .8); for (const l of hw) gm.line(l, 34);
    for (const l of hw) wdRoad(l, 20);
    for (const l of hw) wdStreetLights(l, 60, '#ffb866', 16);
    // airport grass and service roads
    gm.style('#5e7034', .6).rect(ap.flat.x, ap.flat.z, ap.flat.hw - 20, ap.flat.hl - 40, ap.yaw);
    prog(.4); await wdYield();
    // the suspension bridge over the bay mouth
    const BR = wdBridge(sb, [-260, 1000], [1080, 1000], 68, 150, { t0: .26, t1: .74, rampA: .14, rampB: .14, ya: hBase(-260, 1000) + 1, yb: hBase(1080, 1000) + 1, col: '#b8432c', water: 0, w: 30 });
    WD.bridge = { A: [-260, 1000], B: [1080, 1000], y: 68, BR };
    // downtown: towers along a wide boulevard, mid-rise around, suburbs climbing the hills
    const ok = (x, z, m) => { const h = wdTerrY(x, z); if (h < 3 || h > 260) return false; if (Math.abs(wdTerrY(x + 40, z) - wdTerrY(x - 40, z)) > 26 || Math.abs(wdTerrY(x, z + 40) - wdTerrY(x, z - 40)) > 26) return false; if (!wdOffFlat(x, z, 80)) return false; if (Math.abs(z - 1000) < 90 && x > -600 && x < 1400) return false; return sea(x, z) < .05; };
    const city = wdCity({ x: -720, z: 560, yaw: .12, R: 620, R2: 1300, R3: 2300, blk: 118, st: 26, hmax: 300, blvd: 96, ok, gm, r });
    WD.towers = city.towers;
    const north = wdCity({ x: 800, z: -1900, yaw: -.05, R: 0, R2: 500, R3: 1150, blk: 110, st: 24, hmax: 0, ok, gm, r });
    void north;
    prog(.55); await wdYield();
    // container port: quay, cranes, stacks, a ship alongside; a cruise ship downtown; ferries and sailboats in the bay
    { const qz = port.z + port.hl; wdSB(sb, 'box', wdM(port.x, -14, qz - 4, port.hw * 2, 17, 8), '#8e8f8a');
      for (let i = 0; i < 6; i++) wdCrane(sb, port.x - 380 + i * 150, qz - 25, 3, PI, r.pick(['#2f6aa8', '#c8402a']));
      for (let i = 0; i < 26; i++) wdCrates(port.x + r.r(-480, 480), port.z + r.r(-80, 30), 3, r() < .5 ? 0 : PI / 2, r.i(2, 8), r);
      gm.style('#9a9b97', .9).rect(port.x, port.z, port.hw, port.hl, 0);
      wdShip(sb, port.x - 60, qz + 22, PI / 2, 'container', r, { moored: true });
      wdPad(port.x + port.hw - 40, port.z - 40, 3, 15, { onFlat: true, kind: 'heliport' }); }
    const wakes = [];
    { const px = -300, pz = 420; wdSB(sb, 'box', wdLoc(px, -10, pz, .1, 0, 0, 0, 40, 13, 300), '#8e8f8a'); wdBox(px, -3, pz, 20, 6.5, 150, .1); wdShip(sb, px + 50, pz, .1 + PI, 'cruise', r, { moored: true });
      for (let i = 0; i < 6; i++) wdLight(px + Math.sin(.1) * (i * 56 - 140), 9, pz - 140 + i * 56, '#ffcf8a', 8, 0); }
    wakes.push(wdShip(sb, 420, 1400, PI + .05, 'container', r));
    wakes.push(wdShip(sb, 800, -400, 1.9, 'ferry', r)); wakes.push(wdShip(sb, -300, 2300, -.6, 'tanker', r));
    for (let i = 0; i < 14; i++) { const x = BX + r.r(-900, 900), z = BZ + r.r(-600, 600); if (wdTerrY(x, z) < -8 && wdOffFlat(x, z, 120)) wakes.push(wdShip(sb, x, z, r() * TAU, r() < .6 ? 'sail' : 'yacht', r)); }
    for (let i = 0; i < 8; i++) { const x = r.r(-2500, 2500), z = zc(x) + r.r(300, 1600); if (wdTerrY(x, z) < -10) wakes.push(wdShip(sb, x, z, r() * TAU, r.pick(['fishing', 'yacht', 'sail']), r)); }
    wdWakes(wakes.slice(0, 3).filter(Boolean));
    // stadium, hospital with a helipad, a TV mast on the hills, wind on the ridge, the lighthouse island
    wdStadium(sb, stad.x, stad.z, stad.y, 125, 95, .12, '#dcdcd6');
    { const y = groundY(hosp.x, hosp.z); wdBld(hosp.x + 60, hosp.z, y, 50, 70, 26, .12, '#e6e6e2', {}); wdPad(hosp.x, hosp.z, y, 16, { planned: true, kind: 'hospital' }); }
    wdLattice(-400, -2250, wdTerrY(-400, -2250), 160, '#c8ccd0', { base: 14, hp: 400 }); wdLattice(-200, -2350, wdTerrY(-200, -2350), 120, '#c8402a', { base: 10, dish: 1 });
    for (let i = 0; i < 7; i++) { const x = 1900 + i * 160, z = -2650 + i * 40, y = wdTerrY(x, z); if (y > 200) wdTurbine(x, z, y, 80, Math.atan2(-WD.wdx, -WD.wdz)); }
    { const y = wdTerrY(isl.x - 120, isl.z + 80); wdLighthouse(isl.x - 120, isl.z + 80, Math.max(y, 4), 26, '#b8302a'); wdHouse(isl.x - 90, isl.z + 60, Math.max(4, wdTerrY(isl.x - 90, isl.z + 60)), 12, 8, 4, .4, '#eeeeea', '#b8302a', {}); }
    // billboards along the highway near the airport
    for (const [x, z, yw] of [[1500, -1380, PI], [600, -1330, PI], [-600, -760, PI + .3], [2700, 1220, 0]]) wdSign(x, z + 30, wdTerrY(x, z + 30), yw, 22, 9, r.pick(['#2a5a9a', '#c8402a', '#2a7a4a']));
    // rescue sites (the freighter sits on a rocky shoal)
    for (let i = 0; i < 14; i++) wdKit('rock', wdM(-2780 + r.r(-90, 90), -3, 1950 + r.r(-90, 90), r.r(8, 18), r.r(6, 12), r.r(8, 18), r() * 3), '#4a4640');
    for (const q of resc) wdRescue(q.k, q.name, q.p, q.lp, r, { sb, yaw: 1.2 });
    prog(.62); await wdYield();
    gm.done();
    // trees: parks and street trees, oaks on the hills, pines up high
    const ct = WD.cityTrees.slice(0, Math.round(1600 * G.q.trees + 200));
    for (const [px, py, pz, bw] of WD.parks) for (let i = 0; i < 10; i++) ct.push([px + rt.r(-bw / 2, bw / 2), py, pz + rt.r(-bw / 2, bw / 2), rt.r(.8, 1.2)]);
    const okH = (x, z, y, sl) => y > 25 && y < 900 && sl < .45 && n(x / 300, z / 300) > .05 && wdGMw(x, z) < .3;
    const hillT = wdScatter(rt, Math.round(9000 * G.q.trees), S * 1.1, okH).map(p => [p[0], p[1], p[2], rt.r(.9, 1.5)]);
    /* oak copses in the folds of the golden hills, singles between them */
    const oaks = wdClump(rt, hillT.filter(t => fw(t[0], t[2], t[1], .2) > .5).slice(0, Math.round(260 * G.q.trees + 40)), 9, 46, (x, z, y, sl) => wdGMw(x, z) < .3 && fw(x, z, y, sl) > .3).map(p => [p[0], p[1], p[2], rt.r(.8, 1.4)]);
    wdTreeList(ct.concat(oaks, hillT.filter(t => t[1] < 450).slice(-Math.round(700 * G.q.trees + 100))), 'tree', rt);
    wdTreeList(hillT.filter(t => t[1] >= 380).slice(0, Math.round(900 * G.q.trees + 100)), 'fir', rt);
    wdCarsFinal(sb);
    sb.mesh(wdStaticMat(), true);
    prog(.7); await wdYield();
  },
  clouds(r) { return wdCloudField(r, { banks: 4 }).concat(wdStormCells(r, 3)); },
  gates() {
    const ap = WD.ap[0], e = WD.runways[0], L = (lx, lz) => wdLocP(-720, 560, .12, lx, lz), R = (t, h) => { const [x, z] = wdLocP(e.p.x, e.p.z, e.yaw, 0, t * e.len * .5); return { x, z, y: e.p.y + h }; };
    const race = [{ x: 400, z: 1000, y: 150 }, { x: 900, z: 300, h: 120 }, { x: 1700, z: -700, h: 110 }, { x: ap.x - 150, z: -1700, h: 160 }, { x: 2900, z: -800, h: 110 }, { x: 3100, z: 600, h: 110 },
      { x: 2200, z: 1900, h: 90 }, { x: 900, z: 1900, h: 70 }, { x: 400, z: 1500, h: 60 }, { x: -600, z: 1900, h: 70 }, { x: -1700, z: 1600, h: 120 }, { x: -2100, z: 600, h: 200 },
      { x: -1800, z: -700, h: 160 }, { x: -800, z: -1500, h: 160 }, { x: 200, z: -700, h: 90 }, { x: -200, z: 300, h: 220 }];
    /* course: a low pass up the airport runway, west along the container quay, down the downtown boulevard between the towers,
       out along the coast and back in under the suspension bridge into the bay */
    const course = [{ x: e.p.x + 150, z: 2300, y: 90 }, R(.7, 40), R(.25, 25), R(-.25, 25), R(-.7, 40), { x: 2000, z: -1400, y: 90 }, { x: 1300, z: -850, y: 45 },
      { x: 800, z: -840, y: 30 }, { x: 300, z: -840, y: 30 }, { x: -150, z: -820, y: 34 }, { x: -650, z: -500, y: 70 }];
    for (let k = -3; k <= 4; k++) { const [x, z] = L(0, k * 130); course.push({ x, z, y: 55 }); }
    course.push({ x: -950, z: 1450, y: 50 }, { x: -1500, z: 1800, y: 40 }, { x: -900, z: 2200, y: 40 }, { x: 0, z: 1900, y: 40 }, { x: 410, z: 1450, y: 32 }, { x: 400, z: 1000, y: 30 }, { x: 420, z: 550, y: 34 });
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .4,
};

/* Snowpeak Alps: a deep U-shaped valley between snow-covered peaks; an alpine airport on the valley floor, a ski town with
   gondolas and runs, a glacier spilling from a northern cirque into a turquoise lake, a side valley with a farming hamlet,
   a summit observatory, forests of fir on the lower slopes */
WD_MAPS.alps = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('alps-trees')), FL = 620;
    const main = wdSpline([[-6000, -260, FL], [-3200, -250, FL], [-1900, -240, FL], [-200, -40, FL], [1400, 180, FL + 10], [2600, 120, FL + 30], [4200, -300, FL + 120], [6500, -400, FL + 300]], 60), PV = wdPath(main, S * 2.2, 60);
    const side = wdSpline([[-1250, -120, FL], [-1350, 700, FL + 140], [-1550, 1500, FL + 360], [-1750, 2300, FL + 560], [-1900, 3000, FL + 900]], 50), PS = wdPath(side, S * 1.6, 50);
    const glac = wdSpline([[700, -2900, 2150], [760, -2300, 1850], [820, -1700, 1550], [880, -1250, 1280]], 50), PG = wdPath(glac, S * 1.6, 50);
    const lake = { x: 900, z: -950, R: 300, y: 1180 };
    WD.main = main; WD.side = side; WD.glac = glac; WD.lake = lake;
    const hBase = (x, z) => {
      const dv = PV(x, z), rid = n.ridge(x / 1500, z / 1500, 5), peaks = 900 + 1500 * rid * rid + 260 * n.fbm(x / 600, z / 600, 3);
      let h = FL + 14 * n(x / 300, z / 300) + wdS(380, 1900, dv) * peaks + wdS(1500, 3200, dv) * 300 + wdEdge(x, z, S) * 500 * wdS(400, 1400, dv);
      h = wdCarve(h, PS, x, z, 120, 900, .55);
      h = wdCarve(h, PG, x, z, 160, 800, .7);
      h = wdBasin(h, x, z, lake);
      return h;
    };
    WD.hBase = hBase;
    // airport on the valley floor, runway along the valley
    const ra = Math.atan2(-40 - -240, -200 - -1900), ay = FL + 2;
    const ap = wdAirportPlan({ id: 'alps', name: 'Snowpeak Valley', x: -1050, z: -140, yaw: -PI / 2 - ra, L: 1700, y: ay, s: -1, kind: 'regional', al: 640, az: 60, ad: 120, app: 3300 });
    const town = { x: 1500, z: 520 }, tf = wdFlatC(town.x, town.z, 260, FL + 12, { m0: 30, bd: 260 });
    const hosp = { x: 1840, z: 640 }; wdPadPlan(hosp.x, hosp.z, 15, FL + 12);
    const base = { x: 1450, z: -480 }; { const pf = wdPadPlan(base.x, base.z, 15, hBase(base.x, base.z), null, 200); base.x = pf.x; base.z = pf.z; }
    const obs = { x: -2300, z: 1250 }; obs.y = hBase(obs.x, obs.z); { const pf = wdPadPlan(obs.x, obs.z, 20, obs.y, null, 200); obs.x = pf.x; obs.z = pf.z; }
    const resc = [
      { k: 'hiker', name: 'Climbers on the Weisshorn ridge', p: [2350, -1450], lp: [2420, -1350] },
      { k: 'hut', name: 'Snowed-in hut on Col du Loup', p: [-800, -1850], lp: [-720, -1760] },
      { k: 'village', name: 'Cut-off hamlet in Val Serra', p: [-1700, 2180], lp: [-1560, 2050] },
      { k: 'hiker', name: 'Rope team on the Grand Glacier', p: [760, -2250], lp: [830, -2150] },
      { k: 'village', name: 'Avalanche-hit farm above Brennalp', p: [2900, 1050], lp: [2780, 950] },
    ];
    wdRescuePlan(resc);
    const hf = (x, z) => wdBasin(wdFlatH(hBase(x, z), x, z), x, z, lake);
    const P = wdPal({ mead: '#4f6a2e', mead2: '#667a36', forest: '#2c4426', scree: '#6e6a64', ice: '#cfe0ea', ice2: '#9fc0d4', rock: '#5c5856' });
    const cf = (x, z, h, sl, o) => {
      wdLerp(o, P.mead, P.mead2, cl(.5 + n(x / 300, z / 300), 0, 1)); wdLerpO(o, P.forest, cl(n(x / 220, z / 220) * 1.5 + .4, 0, 1) * wdS(700, 900, h) * wdS(1800, 1500, h));
      wdLerpO(o, P.scree, wdS(1600, 2000, h) * .7);
      const dg = PG(x, z); if (dg < 260 && h > 1250) wdLerp(o, P.ice, P.ice2, cl(.5 + n(x / 40, z / 90) * 1.2, 0, 1));
    };
    const fw = (x, z, h, sl) => wdS(FL + 15, FL + 70, h) * wdS(1650, 1450, h) * cl((n(x / 250, z / 250) + .12) * 2.4, 0, 1) * wdS(.62, .46, sl) * wdS(240, 320, PG(x, z));
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#5d5955', ra: .36, rb: .58, strata: .25, snow: 1700, forest: fw, canopy: '#1f3322', vary: [1.06, 1.08, .86] });
    prog(.3); await wdYield();
    wdLake(lake.x, lake.z, lake.R * 1.02, lake.y, '#2f7f8a');
    const gm = wdGM(S * 1.15, '#4f6a2e'), sb = wdBuild();
    wdAirportBuild(ap, r);
    gm.style('#556b30', .5).rect(ap.flat.x, ap.flat.z, ap.flat.hw - 20, ap.flat.hl - 40, ap.yaw);
    // the valley road and river, the pass road up the side valley
    const road = main.filter(p => Math.abs(p.x) < S * 1.25).map(p => [p.x, p.z + 170]);
    gm.style('#5a5c50', .8).line(road, 16); wdRoad(road, 10); wdStreetLights(road.filter(p => Math.abs(p[0] - town.x) < 700), 50, '#ffc27a', 10);
    const sroad = side.map(p => [p.x + 60, p.z]); gm.style('#5a5a50', .8).line(sroad, 11); wdRoad(sroad, 7);
    wdRiver(main.filter(p => Math.abs(p.x) < S * 1.3).map(p => [p.x, p.z - 160]), 22, (x, z) => wdTerrY(x, z) + .6);
    prog(.42); await wdYield();
    // the ski town: chalets, hotels, a church, the gondola station; lit streets
    const wc = ['#e8e0d0', '#d8c8a8', '#efe8dc', '#c8a878'], rc = ['#4a3a32', '#5a4a3e', '#3e3e40', '#6a4a3a'];
    for (let i = 0; i < 110; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 420, x = town.x + Math.cos(a) * d * 1.4, z = town.z + Math.sin(a) * d * .7, y = wdTerrY(x, z); const f = wdFlatAt(x, z); if (Math.abs(wdTerrY(x + 15, z) - y) > 6 || f && f !== tf || Math.hypot(x - hosp.x, z - hosp.z) < 45 || !wdOffFlat(x, z, 0) && !f) continue;
      if (d < 160 && r() < .35) wdBld(x, z, y, r.r(22, 34), r.r(14, 20), r.r(12, 18), .1 + (r() < .5 ? 0 : PI / 2), r.pick(wc), { rc: '#4a3a32' });
      else wdHouse(x, z, y, r.r(11, 16), r.r(9, 12), r.r(6, 9), r() * .4 + (r() < .5 ? 0 : PI / 2), r.pick(wc), r.pick(rc), { pitch: 1.1 }); }
    { const y = FL + 12, x = town.x - 80, z = town.z + 60; wdHouse(x, z, y, 24, 12, 10, .1, '#efe8dc', '#3e3e40', { pitch: 1.3 }); wdKit('box', wdM(x - 16, y - 2, z, 6, 30, 6, .1), '#efe8dc'); wdKit('cone', wdM(x - 16, y + 28, z, 4.6, 14, 4.6, .1 + PI / 4), '#3e3e40'); wdBox(x - 16, y + 18, z, 3, 20, 3, .1); }
    gm.style('#4a4c4e', .85); for (let k = -2; k <= 2; k++) { gm.line([[town.x - 380, town.z + k * 70], [town.x + 380, town.z + k * 70]], 7); gm.line([[town.x + k * 110, town.z - 220], [town.x + k * 110, town.z + 220]], 7); }
    for (let k = -2; k <= 2; k++) for (let j = -3; j <= 3; j++) wdLight(town.x + j * 110, FL + 20, town.z + k * 70, '#ffc27a', 10, 0);
    { const y = groundY(hosp.x, hosp.z); wdBld(hosp.x + 45, hosp.z, y, 40, 30, 14, 0, '#eeeeea', {}); wdPad(hosp.x, hosp.z, y, 15, { planned: true, kind: 'hospital' }); }
    { const y = groundY(base.x, base.z); wdHangar(base.x + 40, base.z, y, PI / 2, 30, 22, 9, '#d8d8d2', { band: '#b8302a' }); wdPad(base.x, base.z, y, 15, { planned: true, kind: 'rescue base' }); }
    // gondolas from the town up the south slope, the ski runs below them
    const lifts = [[[1300, 780], [1150, 1900]], [[1700, 790], [2150, 1750]], [[1950, -60], [2300, -1200]]];
    WD.lifts = [];
    for (const [a, b] of lifts) {
      const ya = wdTerrY(a[0], a[1]), yb = wdTerrY(b[0], b[1]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), np = Math.ceil(l / 220);
      wdBld(a[0], a[1], ya, 20, 14, 8, yaw, '#8a8e92', { plain: true }); wdBld(b[0], b[1], yb, 18, 12, 7, yaw, '#8a8e92', { plain: true });
      const pts = []; for (let i = 0; i <= np; i++) { const t = i / np, x = lp(a[0], b[0], t), z = lp(a[1], b[1], t), y = Math.max(wdTerrY(x, z) + 22, lp(ya, yb, t) + 10); pts.push([x, y, z]); if (i && i < np) { wdKit('box', wdLoc(x, wdTerrY(x, z) - 2, z, yaw, 0, 0, 0, 1.6, y - wdTerrY(x, z) + 3, 1.6), '#7a7e82'); wdKit('box', wdLoc(x, y, z, yaw, 0, 0, 0, 10, .8, 1), '#7a7e82'); wdLight(x, y + 1, z, '#ff3a2a', 5, .3 + i * .07); } }
      for (const sd of [-4, 4]) for (let i = 0; i < pts.length - 1; i++) { const [ax, ay2, az] = pts[i], [bx, by, bz] = pts[i + 1], [ox, oz] = wdLocP(0, 0, yaw, sd, 0), L2 = Math.hypot(bx - ax, by - ay2, bz - az);
        const m = new THREE.Matrix4().lookAt(V1.set(ax + ox, ay2, az + oz), V2.set(bx + ox, by, bz + oz), V3.set(0, 1, 0)); m.multiply(wdM(0, 0, 0, .12, L2, .12, 0, -PI / 2)); m.setPosition(ax + ox, ay2, az + oz); wdSB(sb, 'cyl', m, '#2a2c2e');
        const [cx, cy2, cz] = [lp(ax, bx, .5) + ox, lp(ay2, by, .5) - 3.4, lp(az, bz, .5) + oz]; wdKit('box', wdM(cx, cy2, cz, 2.2, 2.4, 2.6, yaw), sd > 0 ? '#c8302a' : '#e8e8e4'); }
      gm.style('#d6dcdf', .55).line(pts.map(p => [p[0] + 70, p[2] + 30]), 34).line(pts.map(p => [p[0] - 60, p[2] - 20]), 28);
      WD.lifts.push(pts);
    }
    prog(.52); await wdYield();
    // the observatory on its summit, radio masts, a dam-like weir at the lake outlet, avalanche fences
    { const g = (dx, dz) => wdTerrY(obs.x + dx, obs.z + dz) - 1; wdDome(obs.x + 45, obs.z, g(45, 0), 10, 9); wdDome(obs.x + 45, obs.z + 32, g(45, 32), 6, 6); wdBld(obs.x + 20, obs.z - 38, g(20, -38), 26, 14, 8, 0, '#d8d8d2', {}); wdPad(obs.x, obs.z, groundY(obs.x, obs.z), 20, { planned: true, kind: 'observatory' }); }
    wdLattice(-200, 900, wdTerrY(-200, 900), 70, '#c8ccd0', { base: 7 }); wdLattice(2600, -700, wdTerrY(2600, -700), 60, '#c8402a', { base: 6, dish: 1 });
    for (let i = 0; i < 4; i++) { const x = 2400 + i * 90, z = 600 + i * 30, y = wdTerrY(x, z); wdSB(sb, 'box', wdLoc(x, y, z, .4, 0, 0, 0, 40, 4, .4, 0, .3), '#5a4a3a'); }
    for (const q of resc) wdRescue(q.k, q.name, q.p, q.lp, r, { sb, wc: '#d8c8a8', rc: '#4a3a32' });
    gm.done();
    // forests: firs on the lower slopes, snow-dusted pines higher up, birch near the river
    const ok = (x, z, y, sl) => y > FL + 6 && sl < .48 && wdGMw(x, z) < .3 && !wdFlatAt(x, z) && PG(x, z) > 260;
    const lo = wdScatter(rt, Math.round(26000 * G.q.trees), S * 1.15, (x, z, y, sl) => ok(x, z, y, sl) && y < 1450 && n(x / 250, z / 250) > -.35);
    const loF = wdClump(rt, lo.filter(p => fw(p[0], p[2], p[1], .2) > .55).slice(0, Math.round(440 * G.q.trees + 50)), 9, 50, (x, z, y, sl) => ok(x, z, y, sl) && fw(x, z, y, sl) > .35);
    wdTreeList(loF.concat(lo.slice(-Math.round(900 * G.q.trees + 100))).map(p => [p[0], p[1], p[2], rt.r(1.1, 1.8)]), 'fir', rt);
    const hi = wdScatter(rt, Math.round(12000 * G.q.trees), S * 1.15, (x, z, y, sl) => ok(x, z, y, sl) && y >= 1350 && y < 1900 && n(x / 200, z / 200) > 0);
    wdTreeList(wdClump(rt, hi.slice(0, Math.round(220 * G.q.trees + 30)), 7, 40, (x, z, y, sl) => ok(x, z, y, sl) && y >= 1300 && y < 1950).concat(hi.slice(-Math.round(400 * G.q.trees + 40))).map(p => [p[0], p[1], p[2], rt.r(1, 1.5)]), 'pine', rt);
    wdTreeList(wdScatter(rt, 3000, S * 1.1, (x, z, y, sl) => ok(x, z, y, sl) && PV(x, z) < 400 && y < FL + 40).slice(0, 360).map(p => [p[0], p[1], p[2], rt.r(.7, 1)]), 'birch', rt);
    wdCarsFinal(sb); sb.mesh(wdStaticMat(), true);
    prog(.7); await wdYield();
  },
  clouds(r) { return wdCloudField(r, { banks: 5 }).concat(wdStormCells(r, 2)); },
  gates() {
    const M = WD.main, G2 = WD.glac, Sd = WD.side, e = WD.runways[0];
    const at = (pts, x) => { let b = pts[0]; for (const p of pts) if (Math.abs(p.x - x) < Math.abs(b.x - x)) b = p; return b; };
    const race = [];
    for (const x of [-2600, -1700, -800, 100, 1000, 1900, 2800]) { const p = at(M, x); race.push({ x: p.x, z: p.z, h: 90 }); }
    race.push({ x: 3000, z: 900, h: 260 }, { x: 2200, z: 1900, h: 300 }, { x: 900, z: 2300, h: 300 }, { x: -500, z: 1500, h: 260 }, { x: -1500, z: 900, h: 140 }, { x: -2500, z: 1500, h: 300 }, { x: -3000, z: 300, h: 200 });
    /* course: down the glacier, over the lake, along the valley past the town, a low pass down the runway, then up the side valley */
    const course = [];
    for (const p of G2) if (course.length < 6 && p.z > -2700) course.push({ x: p.x, z: p.z, h: 60 });
    course.push({ x: WD.lake.x, z: WD.lake.z, y: WD.lake.y + 30 }, { x: 1100, z: -400, h: 60 });
    for (const x of [1600, 900, 300]) { const p = at(M, x); course.push({ x: p.x, z: p.z - 60, h: 45 }); }
    for (const t of [.6, .2, -.2, -.6]) { const [x, z] = wdLocP(e.p.x, e.p.z, e.yaw, 0, t * e.len * .5); course.push({ x, z, y: e.p.y + 28 }); }
    const sv = Sd.filter((p, i) => i % 4 === 2 && p.z < 2600); for (const p of sv.slice(0, 8)) course.push({ x: p.x, z: p.z, h: 70 });
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .38,
};

/* Coral Islands: a green volcanic main island with a resort airstrip on its southern plain and a port town on the north shore,
   atolls with turquoise lagoons and overwater villas, a reef lighthouse, a cruise ship and ferries, sailing yachts, open ocean */
WD_MAPS.coral = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('coral-trees'));
    const M = { x: 0, z: -200, rx: 1800, rz: 1150 }, peak = { x: -450, z: -650, h: 470 };
    const atolls = [{ x: 2350, z: 1250, R: 620, w: 70, k: 1.3 }, { x: -2300, z: 1500, R: 420, w: 55, k: 4.1 }, { x: 600, z: 2500, R: 300, w: 45, k: 7.7 }];
    const highs = [{ x: -2450, z: -1700, r: 650, h: 330, k: 2.2 }, { x: 2400, z: -1750, r: 520, h: 210, k: 5.5 }];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r.r(-.2, .2), d = r.r(4200, 6500); highs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.r(500, 1100), h: r.r(200, 600), k: i * 1.7 }); }
    const cays = [{ x: -900, z: 2100, r: 70 }, { x: 1500, z: -2600, r: 60 }, { x: -1300, z: -2700, r: 80 }, { x: 3000, z: -300, r: 55 }, { x: -3100, z: 300, r: 65 }];
    WD.atolls = atolls; WD.highs = highs; WD.cays = cays; WD.M = M; WD.peak = peak;
    const ringW = (A, x, z) => A.w * (.75 + .55 * n(x / 260 + A.k, z / 260));
    const hBase = (x, z) => {
      let h = -55 + 14 * n.fbm(x / 1500, z / 1500, 3);
      { const d = Math.hypot((x - M.x) / M.rx, (z - M.z) / M.rz) * (1 + .12 * n(x / 700, z / 700)), dp = Math.hypot(x - peak.x, z - peak.z);
        let v = lp(-45, 4, wdS(1.25, .98, d)) + 22 * wdS(.95, .7, d) * (.5 + n(x / 300, z / 300)) + peak.h * Math.pow(wdS(1150, 60, dp), 1.6) * (.7 + .45 * n.ridge(x / 600, z / 600, 4));
        if (d < 1.05 && d > .8) v = lp(v, Math.max(v, -2), wdS(1.05, .95, d)); h = Math.max(h, v); }
      for (const A of atolls) {
        const dx = x - A.x, dz = z - A.z; if (Math.abs(dx) > A.R + 500 || Math.abs(dz) > A.R + 500) continue;
        const d = Math.sqrt(dx * dx + dz * dz), w = ringW(A, x, z), e = Math.abs(d - A.R) / w;
        let v = d < A.R ? lp(-9 + 2 * n(x / 90, z / 90), -2.5, wdS(1.9, .7, e)) : lp(-50, -2.5, wdS(5, 1.1, e));
        const gap = n(x / 230 + A.k * 3, z / 230);
        if (e < 1.05 && gap > -.18) v = Math.max(v, lp(-1, 2.4 + 3 * wdS(.9, .15, e) * wdS(-.18, .1, gap), wdS(1.05, .8, e)));
        if (v > h) h = v;
      }
      for (const C of cays) { const d = Math.hypot(x - C.x, z - C.z); if (d < C.r * 4) h = Math.max(h, lp(-30, 3.2, wdS(C.r * 3.5, C.r * .7, d))); }
      for (const I of highs) {
        const dx = x - I.x, dz = z - I.z; if (Math.abs(dx) > I.r * 1.75 || Math.abs(dz) > I.r * 1.75) continue;
        const d = Math.sqrt(dx * dx + dz * dz) / (I.r * (1 + .22 * n(x / 380 + I.k, z / 380))); if (d > 1.5) continue;
        const v = lp(-40, 2, wdS(1.45, 1, d)) + I.h * Math.pow(wdS(.97, .1, d), 1.4) * (.6 + .55 * n.ridge(x / 700 + I.k, z / 700, 4));
        if (v > h) h = v;
      }
      return h;
    };
    WD.hBase = hBase;
    // resort airstrip on the southern coastal plain (both ends out over the lagoon edge), runway east-west
    const ap = wdAirportPlan({ id: 'coral', name: 'Coral Islands', x: 250, z: 640, yaw: -PI / 2 + .06, L: 1900, y: 3.2, s: -1, kind: 'regional', al: 600, az: -120, ad: 130, bz: 150, app: 3300, bd: 260 });
    const port = { x: 150, z: -1390 }; wdFlatR(port.x, port.z, 0, 260, 60, 2.6, { m0: 10, bd: 220 });
    const resc = [
      { k: 'boat', name: 'Divers adrift off Turtle Cay', p: [-650, 2350], lp: [cays[0].x, cays[0].z] },
      { k: 'ship', name: 'Freighter on Serpent Reef', p: [2350 + 700, 1250 + 200], lp: [2350 + 590, 1250 - 120], yaw: .9 },
      { k: 'hiker', name: 'Hikers on Mount Pele ridge', p: [-650, -800], lp: [-560, -780] },
      { k: 'village', name: 'Storm-cut village on Isla Verde', p: [-2350, -1500], lp: [-2250, -1380] },
      { k: 'hut', name: 'Reef station on Lighthouse Atoll', p: [-2300 + 380, 1500 - 140], lp: [-2300 + 410, 1500 - 40] },
    ];
    wdRescuePlan(resc);
    const hf = (x, z) => wdFlatH(hBase(x, z), x, z);
    const P = wdPal({ deep: '#0b3550', mid: '#1b6a7a', lag: '#cfe2cf', wet: '#c8bb92', sand: '#e6dcb8', grass: '#4f7e2c', jung: '#2a5220', hi: '#3e5830', rock: '#5a5046' });
    const cf = (x, z, h, sl, o) => {
      if (h < -3) { wdLerp(o, P.deep, P.mid, wdS(-46, -14, h)); wdLerpO(o, P.lag, wdS(-14, -3, h)); }
      else if (h < 3.4) wdLerp(o, P.wet, P.sand, wdS(-1, 2.2, h));
      else { wdLerp(o, P.grass, P.jung, cl(.5 + n(x / 240, z / 240) * 1.3, 0, 1)); wdLerpO(o, P.sand, 1 - wdS(3.4, 5.5 + 2 * n(x / 60, z / 60), h)); wdLerpO(o, P.hi, wdS(260, 420, h)); }
      wdLerpO(o, P.rock, wdS(.3, .55, sl));
    };
    const fw = (x, z, h, sl) => h > 22 && h < 470 ? cl((n(x / 300, z / 300) + .25) * 2.2, 0, 1) * wdS(.62, .46, sl) * wdS(22, 45, h) : 0;
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#5d5246', ra: .42, rb: .64, strata: .3, forest: fw, canopy: '#24461e', vary: [1.06, 1.1, .82] });
    prog(.3); await wdYield();
    wdWater(0, '#0b4a66', '#25b0a8'); WD.waveK = 1.1; wdDepthBake(S * 1.35);
    const gm = wdGM(S * 1.15, '#e6dcb4'), sb = wdBuild();
    wdAirportBuild(ap, r);
    gm.style('#5a8a34', .5).rect(ap.flat.x, ap.flat.z, ap.flat.hw - 20, ap.flat.hl - 40, ap.yaw);
    // the ring road, the port town on the north shore, beach resorts
    const ring = []; for (let a = 0; a <= TAU + .01; a += .08) { const x = M.x + Math.cos(a) * M.rx * .82, z = M.z + Math.sin(a) * M.rz * .82; ring.push([x, z]); }
    gm.style('#8a8a76', .8).line(ring, 13); wdRoad(ring, 8); wdStreetLights(ring, 70, '#ffc27a', 0);
    const town = { x: 150, z: -1150 }, wc = ['#f4f0e6', '#f0e0c8', '#e8d8b8', '#f4e8d8', '#d8e8e4', '#f0d8c8'], rc = ['#b8502a', '#a8402a', '#c86a3a', '#5a7a8a'];
    for (let i = 0; i < 140; i++) { const a = r.r(PI * .95, TAU * 1.02), d = r.r(60, 520), x = town.x + Math.cos(a) * d * 1.3, z = town.z + Math.sin(a) * d * .6 + 120, y = wdTerrY(x, z); if (y < 3 || !wdOffFlat(x, z, 20) || Math.abs(wdTerrY(x + 12, z) - y) > 5) continue;
      if (r() < .15) wdBld(x, z, y, r.r(16, 26), r.r(12, 18), r.r(8, 14), r.r(-.2, .2), r.pick(wc), { rc: '#d8d4cc' }); else wdHouse(x, z, y, r.r(9, 13), r.r(7, 10), r.r(4, 7), r.r(-.3, .3), r.pick(wc), r.pick(rc), { pitch: .7 }); }
    wdStreets(gm, town.x, town.z - 60, 480, 200, 0, 120, 100);
    { const qz = port.z - 60; wdSB(sb, 'box', wdM(port.x, -12, qz + 4, 520, 14.6, 8), '#a8a69e'); wdShip(sb, port.x + 30, qz - 28, PI / 2, 'cruise', r, { moored: true }); wdShip(sb, port.x - 210, qz - 18, -PI / 2, 'ferry', r, { moored: true, st: '#2a6aa8' });
      for (let i = 0; i < 10; i++) wdCrates(port.x + r.r(-220, 220), port.z + r.r(-30, 40), 2.6, r() < .5 ? 0 : PI / 2, r.i(1, 4), r);
      wdLighthouse(port.x + 240, qz + 12, 2.6, 16, '#b8302a'); }
    const resorts = [[-1350, 250], [1500, 300], [-1650, -200], [1750, -500]];
    for (const [x0, z0] of resorts) for (let i = 0; i < 5; i++) { const x = x0 + r.r(-160, 160), z = z0 + r.r(-90, 90), y = wdTerrY(x, z); if (y < 3.5 || !wdOffFlat(x, z, 30)) continue; wdBld(x, z, y, r.r(30, 50), r.r(14, 18), r.r(10, 22), Math.atan2(x - M.x, z - M.z), r.pick(['#f6f4ee', '#f2ece0', '#eef4f4']), {}); wdLight(x, y + 4, z, '#ffd890', 10, 0); }
    prog(.45); await wdYield();
    // overwater villas in the big lagoon, a seaplane dock
    { const A = atolls[0]; for (let k = 0; k < 3; k++) { const a0 = 2.6 + k * .35, sx = A.x + Math.cos(a0) * (A.R - 60), sz = A.z + Math.sin(a0) * (A.R - 60), ang = Math.atan2(A.z - sz, A.x - sx), yaw = Math.atan2(-Math.cos(ang), -Math.sin(ang));
        wdPier(sb, sx, sz, 1.8, yaw, 160, 4); for (let i = 1; i < 8; i++) for (const sd of [-1, 1]) { const [vx, vz] = wdLocP(sx, sz, yaw, sd * 14, -i * 20); wdSB(sb, 'box', wdM(vx, 1.8, vz, 9, .6, 9, yaw), '#8a6a4a'); wdHouse(vx, vz, 2.4, 8, 7, 3.2, yaw, '#e8dcc0', '#8a6a3a', { pitch: .9, plain: true }); for (const c of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) wdSB(sb, 'cyl', wdM(vx + c[0], -6, vz + c[1], .3, 8, .3), '#5a4a3a'); wdLight(vx, 4, vz, '#ffcf8a', 5, 0); } } }
    // ships and boats, the reef lighthouse
    const wakes = [wdShip(sb, -1400, -2400, 2.2, 'cruise', r), wdShip(sb, 1900, 2900, -1.2, 'container', r), wdShip(sb, 500, -2100, .4, 'ferry', r, { st: '#2a6aa8' })];
    for (let i = 0; i < 22; i++) { const x = r.r(-3200, 3200), z = r.r(-3200, 3200); if (wdTerrY(x, z) < -6 && wdOffFlat(x, z, 200)) wakes.push(wdShip(sb, x, z, r() * TAU, r.pick(['sail', 'sail', 'yacht', 'fishing']), r)); }
    wdWakes(wakes.slice(0, 3).filter(Boolean));
    { const A = atolls[1], lx = A.x + 330, lz = A.z - 250, y = Math.max(2, wdTerrY(lx, lz)); wdLighthouse(lx, lz, y, 30, '#2a2a2a'); WD.lighthouse = { x: lx, z: lz }; }
    // radio mast and a weather radar dome on the peak, a wind farm on the eastern headland
    wdLattice(peak.x + 120, peak.z + 60, wdTerrY(peak.x + 120, peak.z + 60), 70, '#c8ccd0', { base: 7 }); wdDome(peak.x - 40, peak.z - 90, wdTerrY(peak.x - 40, peak.z - 90), 8, 8);
    for (let i = 0; i < 5; i++) { const x = 1550 + i * 70, z = -900 + i * 120, y = wdTerrY(x, z); if (y > 10) wdTurbine(x, z, y, 70, Math.atan2(-WD.wdx, -WD.wdz)); }
    for (const q of resc) wdRescue(q.k, q.name, q.p, q.lp, r, { sb, yaw: q.yaw, wc: '#f0e0c8', rc: '#b8502a' });
    gm.done();
    // jungle, palms on every beach, a few on the cays
    const palms = [];
    for (const A of atolls) palms.push(...wdScatter(rt, Math.round(A.R * 8 * G.q.trees), A.R * 1.15, (x, z, y) => y > 2.4 && y < 40, A.x, A.z));
    for (const C of cays) palms.push(...wdScatter(rt, Math.round(26 * G.q.trees), C.r, (x, z, y) => y > 2, C.x, C.z));
    palms.push(...wdScatter(rt, Math.round(9000 * G.q.trees), S, (x, z, y, sl) => y > 2.5 && y < 26 && sl < .3));
    wdTreeList(palms.slice(0, Math.round(2400 * G.q.trees + 200)).map(p => [p[0], p[1], p[2], rt.r(1.1, 1.8)]), 'palm', rt);
    const jungle = wdScatter(rt, Math.round(16000 * G.q.trees), S * 1.1, (x, z, y, sl) => y > 22 && y < 460 && sl < .5 && n(x / 300, z / 300) > -.3);
    wdTreeList(wdClump(rt, jungle.filter(p => fw(p[0], p[2], p[1], .2) > .5).slice(0, Math.round(300 * G.q.trees + 40)), 8, 40, (x, z, y, sl) => wdGMw(x, z) < .3 && fw(x, z, y, sl) > .3).concat(jungle.slice(-Math.round(900 * G.q.trees + 100))).map(p => [p[0], p[1], p[2], rt.r(1.2, 1.9)]), 'tree', rt);
    wdCarsFinal(sb); sb.mesh(wdStaticMat(), true);
    prog(.7); await wdYield();
  },
  clouds(r) { return wdCloudField(r, { banks: 3 }).concat(wdStormCells(r, 3)); },
  gates() {
    const A = WD.atolls, H = WD.highs, M = WD.M, e = WD.runways[0], race = [];
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = M.x + Math.cos(a) * 2300, z = M.z + Math.sin(a) * 1750; race.push({ x, z, h: 70 + 30 * Math.sin(a * 3) }); }
    /* course: round the lighthouse atoll, low over the villas, a pass along the airstrip, through the port, over the volcano saddle */
    const course = [{ x: A[1].x - 500, z: A[1].z + 300, h: 40 }, { x: A[1].x, z: A[1].z + 380, h: 30 }, { x: A[1].x + 380, z: A[1].z, h: 30 }, { x: A[1].x, z: A[1].z - 380, h: 30 }, { x: -1300, z: 1000, h: 40 }];
    for (const t of [.7, .25, -.25, -.7]) { const [x, z] = wdLocP(e.p.x, e.p.z, e.yaw, 0, t * e.len * .5); course.push({ x, z, y: e.p.y + 26 }); }
    course.push({ x: A[0].x - 500, z: A[0].z - 300, h: 30 }, { x: A[0].x - 250, z: A[0].z, h: 22 }, { x: A[0].x, z: A[0].z + 250, h: 22 }, { x: A[0].x + 250, z: A[0].z, h: 22 }, { x: 2600, z: -400, h: 40 }, { x: 1800, z: -1500, h: 40 },
      { x: 700, z: -1500, h: 50 }, { x: 150, z: -1500, h: 40 }, { x: -500, z: -1500, h: 40 }, { x: -1200, z: -1000, h: 120 }, { x: WD.peak.x + 500, z: WD.peak.z + 300, h: 80 }, { x: WD.peak.x, z: WD.peak.z + 600, h: 60 }, { x: -1500, z: 200, h: 60 }, { x: H[0].x + 700, z: H[0].z + 400, h: 60 });
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .42,
};

/* Red Mesa: a red desert of flat-topped mesas and buttes cut by a winding canyon with a river at the bottom; a desert air base
   with two runways, hangars, shelters and radar; a highway with a steel bridge over the canyon, a small highway town, a solar farm,
   observatory domes on a mesa top */
WD_MAPS.mesa = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('mesa-trees')), B0 = 420;
    const can = wdSpline([[4600, -3400, B0 - 175], [3000, -2200, B0 - 170], [1900, -1500, B0 - 168], [1300, -400, B0 - 165], [500, 300, B0 - 162], [-300, 900, B0 - 160], [-900, 2000, B0 - 156], [-2100, 2700, B0 - 152], [-4600, 3600, B0 - 150]], 40);
    const PC = wdPath(can, S * 1.8, 40);
    const ap0 = { x: -1500, z: -1150, yaw: .5 };
    const corr = (x, z) => { const dx = x - ap0.x, dz = z - ap0.z, c = Math.cos(ap0.yaw), s = Math.sin(ap0.yaw); return Math.abs(dx * c - dz * s); };
    const mesas = [];
    for (let i = 0; i < 60 && mesas.length < 16; i++) { const x = r.r(-S * 1.15, S * 1.15), z = r.r(-S * 1.15, S * 1.15), rad = r.r(180, 520); if (corr(x, z) < 900 + rad || PC(x, z) < rad + 250 || Math.hypot(x - 1700, z - 1500) < 900 + rad || mesas.some(m => Math.hypot(m.x - x, m.z - z) < m.r + rad + 200)) continue; mesas.push({ x, z, r: rad, H: r.r(140, 330), k: r() * 9 }); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = r.r(4800, 7000); mesas.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: r.r(600, 1200), H: r.r(250, 500), k: i }); }
    /* buttes: small steep remnants scattered between the big mesas */
    for (let i = 0; i < 80 && mesas.length < 32; i++) { const x = r.r(-S * 1.1, S * 1.1), z = r.r(-S * 1.1, S * 1.1), rad = r.r(110, 210); if (corr(x, z) < 700 + rad || PC(x, z) < rad + 200 || Math.hypot(x - 1700, z - 1500) < 700 + rad || mesas.some(m => Math.hypot(m.x - x, m.z - z) < m.r + rad + 150)) continue; mesas.push({ x, z, r: rad, H: r.r(60, 170), k: 20 + i, b: 1 }); }
    /* dry washes draining into the canyon, a white playa (dry lake), a dune field in the north-east */
    const washes = [[[-1000, -3700], [-500, -3000], [300, -2700], [1000, -2300], [1600, -1700], [1900, -1450]], [[3700, -300], [3100, -600], [2600, -500], [2200, -1000], [1700, -1200]],
      [[-3700, 1500], [-2900, 1200], [-2200, 1500], [-1500, 1300], [-1000, 1750], [-700, 1700]], [[-3300, -2300], [-2900, -1500], [-3100, -900], [-2700, -500]]].map(w => wdSpline(w, 70));
    const PW = washes.map(w => wdPath(w, S * 1.25, 50)), playa = { x: -3150, z: -350, R: 430 }, dune = { x: 3150, z: 2900, R: 1350 };
    WD.mesas = mesas; WD.can = can; WD.washes = washes; WD.playa = playa;
    const duneH = (x, z) => { const k = wdS(dune.R, dune.R * .55, Math.hypot(x - dune.x, z - dune.z)); if (k <= 0) return 0; const u = (x * .82 + z * .57) / 300 + 2.2 * n(x / 650, z / 650) + .5 * n(x / 230, z / 230), f = u - Math.floor(u), rdg = f < .68 ? f / .68 : (1 - f) / .32, seg = cl(.55 + 1.3 * n(x / 260 + 7, z / 260), 0, 1); return k * (6 + 16 * seg) * rdg * rdg * (3 - 2 * rdg); };
    WD.duneH = duneH;
    const hBase = (x, z) => {
      let h = B0 + 22 * n.fbm(x / 1400, z / 1400, 3) + 8 * n(x / 200, z / 200) + 10 * n.ridge(x / 520, z / 520, 2) - 5 + duneH(x, z);
      { const dp = Math.hypot(x - playa.x, z - playa.z) / (playa.R * (1 + .15 * n(x / 300, z / 300))); if (dp < 1.6) h = lp(B0 - 4, h, wdS(.85, 1.6, dp)); }
      for (const P of PW) { const d = P(x, z) + 14 * n(x / 90, z / 90); if (d < 110) h -= 7 * wdS(110, 14, d) + 2 * wdS(30, 6, d); }
      for (const m of mesas) { const dx = x - m.x, dz = z - m.z; if (Math.abs(dx) > m.r * 1.7 || Math.abs(dz) > m.r * 1.7) continue;
        const d = Math.sqrt(dx * dx + dz * dz) / (m.r * (1 + (m.b ? .26 : .18) * n(x / (m.b ? 120 : 260) + m.k, z / (m.b ? 120 : 260)))); if (d > 1.6) continue;
        const v = B0 + Math.max(m.H * wdS(1.14, .9, d), m.H * .24 * wdS(1.6, 1.08, d)) + 6 * n(x / 90, z / 90); if (v > h) h = v; }
      h = wdCarveStep(h, PC, x, z, 60, 520, 1.1, 38);
      return h;
    };
    WD.hBase = hBase;
    const ap = wdAirportPlan({ id: 'mesa-afb', name: 'Red Mesa Air Base', x: ap0.x, z: ap0.z, yaw: ap0.yaw, L: 2700, y: B0 + 2, s: 1, kind: 'base', rw2: { off: 330, dz: -150, L: 2300 }, al: 900, az: -300, ad: 170, bz: 200, app: 3400 });
    const town = { x: 1700, z: 1500 }; wdFlatC(town.x, town.z, 360, B0 + 4, { m0: 40, bd: 300 });
    const clinic = { x: 1950, z: 1700 }; wdPadPlan(clinic.x, clinic.z, 15, B0 + 4);
    const big = mesas.slice().filter(m => Math.hypot(m.x, m.z) < S).sort((a, b) => b.r - a.r)[0];
    const obs = { x: big.x, z: big.z }; obs.y = hBase(obs.x, obs.z); wdPadPlan(obs.x + 60, obs.z, 18, hBase(obs.x + 60, obs.z));
    const cp = t => can[Math.round(t * (can.length - 1))];
    const sand = cp(.62), gully = cp(.36);
    const m2 = mesas[1] || big;
    const resc = [
      { k: 'boat', name: 'Rafters stranded in Red Canyon', p: [sand.x, sand.z], lp: [sand.x + 40, sand.z + 10], y: sand.y + 1, py: sand.y + 1 },
      { k: 'hiker', name: 'Climbers on Thunder Mesa', p: [m2.x + 30, m2.z - 20], lp: [m2.x - 40, m2.z + 30] },
      { k: 'village', name: 'Cut-off settlement at Dry Wells', p: [2700, -2500], lp: [2580, -2380] },
      { k: 'hut', name: 'Ranger station at Coyote Rim', p: [gully.x + 300, gully.z + 260], lp: [gully.x + 380, gully.z + 300] },
      { k: 'hiker', name: 'Hikers lost in Black Gully', p: [gully.x, gully.z], lp: [gully.x - 30, gully.z + 20], y: gully.y + 1, py: gully.y + 1 },
    ];
    wdRescuePlan(resc);
    const hf = (x, z) => wdFlatH(hBase(x, z), x, z);
    const P = wdPal({ sand: '#94562e', sand2: '#a2683c', pale: '#ae8456', scrub: '#6a5c34', rock: '#7a3a22', floor: '#9a7048', dark: '#4e3224', playa: '#d2c2a2', wash: '#b89468', dune: '#c47a3c', varn: '#5e3a26' });
    const cf = (x, z, h, sl, o) => {
      wdLerp(o, P.sand, P.sand2, cl(.5 + n(x / 400, z / 400) * 1.3, 0, 1)); wdLerpO(o, P.pale, cl(n(x / 900, z / 900), 0, 1) * .6); wdLerpO(o, P.scrub, cl(n(x / 120, z / 120) * 1.4 - .2, 0, .45));
      wdLerpO(o, P.varn, cl(n(x / 1300 + 5, z / 1300) * 2 - .3, 0, .45));
      if (h < B0 - 60) wdLerpO(o, P.floor, .7); if (h > B0 + 120) wdLerpO(o, P.dark, cl(n(x / 150, z / 150), 0, .4));
      const dk = wdS(dune.R, dune.R * .6, Math.hypot(x - dune.x, z - dune.z)); if (dk > 0) wdLerpO(o, P.dune, dk * (.55 + .3 * cl(duneH(x, z) / 20, 0, 1)));
      let dw = 1e9; for (const Q of PW) dw = Math.min(dw, Q(x, z)); if (dw < 140) { wdLerpO(o, P.scrub, wdS(140, 50, dw) * .5); wdLerpO(o, P.wash, wdS(50, 12, dw) * .8); }
      const dp = Math.hypot(x - playa.x, z - playa.z) / playa.R; if (dp < 1.3) wdLerpO(o, P.playa, wdS(1.25, .8, dp));
    };
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#86442a', ra: .3, rb: .5, strata: 1, vary: [1.1, .98, .86], clump: .3 });
    prog(.3); await wdYield();
    const gm = wdGM(S * 1.15, '#a8683e'), sb = wdBuild();
    wdRiver(can.filter(p => Math.abs(p.x) < S * 1.4 && Math.abs(p.z) < S * 1.4), 26, (x, z) => PC.y(x, z) + .7);
    wdAirportBuild(ap, r, { hangars: 6 });
    gm.style('#9a7a52', .5).rect(ap.flat.x, ap.flat.z, ap.flat.hw - 20, ap.flat.hl - 40, ap.yaw);
    // the highway (with a steel deck bridge over the canyon) and the road to the base, trucks, power lines
    const hw = wdSpline([[-4500, 400], [-2400, 700], [-800, 1250], [600, 1450], [1700, 1500], [2800, 1700], [4500, 2100]], 60).map(p => [p.x, p.z]);
    let cross = null; for (let i = 1; i < hw.length; i++) if (PC(hw[i][0], hw[i][1]) < 45) { cross = i; break; }
    gm.style('#8a6a4a', .8).line(hw, 28); wdRoad(hw, 17, { skip: (x, z) => PC(x, z) < 150 });
    const br = ap.road, bro = wdSpline([[br[0], br[1]], [-1000, 200], [-800, 1250]], 30); gm.style('#8a6a4a', .8).line(bro, 18); wdRoad(bro, 10);
    if (cross) { const a = hw[Math.max(0, cross - 9)], b = hw[Math.min(hw.length - 1, cross + 9)]; WD.hwBridge = wdBridge(sb, a, b, B0 + 8, 0, { w: 26, col: '#7a7e82', ya: hBase(a[0], a[1]) + 1, yb: hBase(b[0], b[1]) + 1, rampA: .05, rampB: .05, free: [.3, .7] }); WD.hwBridge.A = a; WD.hwBridge.B = b;
      for (let k = 0; k < 2; k++) { const t = .2 + k * .6, [x, z] = [lp(a[0], b[0], t), lp(a[1], b[1], t)], g = PC.y(x, z) - 2; wdSB(sb, 'box', wdLoc(x, g, z, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])), 0, 0, 0, 14, B0 + 4 - g, 10), '#8a8e90'); wdBox(x, (g + B0 + 4) / 2, z, 7, (B0 + 4 - g) / 2, 5, 0); } }
    for (let i = 0; i < hw.length - 1; i += 14) { const [x, z] = hw[i], [x2, z2] = hw[i + 1], yaw = Math.atan2(-(x2 - x), -(z2 - z)); if (PC(x, z) < 200 || r() < .4) continue; const sd = r() < .5 ? 5 : -5, [tx, tz] = wdLocP(x, z, yaw, sd, 0), y = wdTerrY(tx, tz);
      wdKit('box', wdLoc(tx, y + 1, tz, yaw + (sd < 0 ? PI : 0), 0, 0, 0, 2.6, 3.4, 12), r.pick(['#e8e6e0', '#c8302a', '#2a5a9a', '#d8d4c8'])); wdKit('box', wdLoc(tx, y + 1, tz, yaw + (sd < 0 ? PI : 0), 0, 0, -7.4, 2.5, 3, 3), r.pick(['#2a2c2e', '#8a2a24', '#e8e8e4'])); { const [lx, lz] = wdLocP(tx, tz, yaw + (sd < 0 ? PI : 0), 0, -9); wdLight(lx, y + 2.2, lz, '#fff4d8', 3, 0); } }
    for (let i = 4; i < hw.length; i += 9) { const [x, z] = hw[i], [x2, z2] = hw[Math.min(hw.length - 1, i + 1)], yaw = Math.atan2(-(x2 - x), -(z2 - z)), [px, pz] = wdLocP(x, z, yaw, 40, 0); if (PC(px, pz) < 300) continue; const y = wdTerrY(px, pz); wdKit('box', wdM(px, y - 1, pz, .8, 24, .8, yaw), '#6a6e72'); wdKit('box', wdM(px, y + 21, pz, 12, .6, .6, yaw), '#6a6e72'); }
    prog(.45); await wdYield();
    // the highway town: a gas station, motel, diner signs, houses, a water tower
    { const y = B0 + 4, ty = .15; wdBld(town.x - 60, town.z - 70, y, 34, 16, 6, ty, '#e8dcc4', {}); wdKit('box', wdLoc(town.x - 60, y + 5, town.z - 40, ty, 0, 0, 0, 30, .8, 18), '#d8d8d4'); for (const s of [-1, 1]) wdKit('box', wdLoc(town.x - 60, y, town.z - 40, ty, s * 10, 0, 0, .6, 5, .6), '#c8c8c4'); wdLight(town.x - 60, y + 4.5, town.z - 40, '#f4f8ff', 18, 0);
      wdSign(town.x - 90, town.z - 10, y, ty, 10, 6, '#c8302a'); wdSign(town.x + 120, town.z - 30, y, ty, 14, 7, '#2a6a9a'); wdSign(town.x - 300, town.z - 40, y, ty, 18, 7, '#e8a82a');
      for (let i = 0; i < 6; i++) wdBld(town.x + 30 + i * 18, town.z - 80, y, 16, 12, 5, ty, '#e0c8a0', { rc: '#8a5a3a' });
      for (let i = 0; i < 46; i++) { const a = r() * TAU, d = r.r(110, 330), x = town.x + Math.cos(a) * d, z = town.z + Math.sin(a) * d + 60; if (Math.hypot(x - clinic.x, z - clinic.z) < 40) continue; wdHouse(x, z, y, r.r(11, 15), r.r(8, 11), r.r(3.6, 4.6), ty + (r() < .5 ? 0 : PI / 2), r.pick(['#e8d8b8', '#d8c0a0', '#f0e8d8', '#c8b090']), r.pick(['#8a5a3a', '#6a6a66', '#a86a4a']), { pitch: .45 }); }
      wdTankF(town.x + 200, town.z + 200, y, 7, 5, '#d8d4cc'); wdKit('box', wdM(town.x + 200, y + 5, town.z + 200, 1, 18, 1), '#8a8e90');
      wdStreets(gm, town.x, town.z + 60, 330, 260, .15, 110, 90, y);
      for (let i = 0; i < 18; i++) wdLight(town.x - 250 + i * 30, y + 8, town.z - 105, '#ffc27a', 11, 0);
      { const py = groundY(clinic.x, clinic.z); wdBld(clinic.x + 40, clinic.z, py, 30, 20, 7, ty, '#f0f0ec', {}); wdPad(clinic.x, clinic.z, py, 15, { planned: true, kind: 'clinic' }); } }
    // the solar farm
    { const sp = []; const sx = 2500, sz = 400; for (let i = 0; i < 26; i++) for (let j = 0; j < 6; j++) { const x = sx + j * 70 - 175, z = sz + i * 14 - 180, y = wdTerrY(x, z); sp.push([x, y, z]); }
      const pb = wdBuild(); for (const [x, y, z] of sp) { wdSB(pb, 'box', wdM(x, y + 1.2, z, 60, .25, 5, 0, -.45), '#1c2a3e'); wdSB(pb, 'box', wdM(x, y, z, 58, 1.4, .3), '#8a8e92'); }
      pb.mesh(wdOwn(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .6, envMapIntensity: 1.2 })), true);
      gm.style('#8a7a5a', .6).rect(sx, sz, 230, 200, 0); wdBld(sx - 260, sz, wdTerrY(sx - 260, sz), 20, 12, 5, 0, '#d8d8d4', { plain: true }); }
    // observatory domes on the biggest mesa, radio masts
    { wdDome(obs.x - 40, obs.z - 30, obs.y, 8, 11); wdDome(obs.x - 20, obs.z + 50, obs.y, 5, 7); wdBld(obs.x - 80, obs.z + 10, obs.y, 24, 12, 6, 0, '#e8e4dc', {}); wdPad(obs.x + 60, obs.z, groundY(obs.x + 60, obs.z), 18, { planned: true, kind: 'observatory' }); }
    wdLattice(600, -2200, wdTerrY(600, -2200), 120, '#c8402a', { base: 10, dish: 1 }); wdLattice(-2800, 2000, wdTerrY(-2800, 2000), 90, '#c8ccd0', { base: 8 });
    wdDome(ap.x + 900, ap.z - 400, groundY(ap.x + 900, ap.z - 400), 12, 9);
    for (const q of resc) wdRescue(q.k, q.name, q.p, q.lp, r, { sb, y: q.y, wc: '#d8b88a', rc: '#8a5a3a' });
    // washes and the playa on the ground map, dirt tracks out to the ranches and the settlement, boulders, talus and hoodoos
    for (const w of washes) { gm.style('#c6a678', .5).line(w, 34); gm.style('#d4b88c', .55).line(w, 12); }
    gm.style('#dccfb2', .55).circ(playa.x, playa.z, playa.R * .85);
    const trk = [[[town.x, town.z], [2300, 300], [2700, -900], [2700, -2500]], [[town.x - 300, town.z - 100], [-200, 2300], [-1200, 3300]], [[-800, 1250], [-2000, 1900], [-3300, 2200]], [[-2600, 700], [-3000, 0], [playa.x, playa.z]]];
    for (const t of trk) { const sp = wdSpline(t, 40).filter(p => PC(p.x, p.z) > 120 && wdTerrY(p.x, p.z) < B0 + 45); gm.style('#b88e62', .55).line(sp, 9); }
    { const rr = rng(hash32('mesa-rocks')), rockC = ['#7a4630', '#8a5236', '#6a3c2a', '#94603e'];
      for (const m of mesas) { if (Math.abs(m.x) > S * 1.2 || Math.abs(m.z) > S * 1.2) continue; const k = m.b ? 8 : 18;
        for (let i = 0; i < k; i++) { const a = rr() * TAU, d = m.r * rr.r(1.12, 1.5), x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (!wdOffFlat(x, z, 30) || PC(x, z) < 90) continue; const y = wdTerrY(x, z), sc = rr.r(3, m.b ? 8 : 14); wdKit('rock', wdM(x, y - sc * .3, z, sc * rr.r(.8, 1.4), sc, sc * rr.r(.8, 1.4), rr() * TAU), rr.pick(rockC)); } }
      for (let g = 0; g < 60; g++) { const x = rr.r(-S * 1.1, S * 1.1), z = rr.r(-S * 1.1, S * 1.1); if (!wdOffFlat(x, z, 60) || PC(x, z) < 120 || wdGMw(x, z) > .4) continue; const tall = g < 16;
        for (let i = 0; i < (tall ? 4 : 6); i++) { const px = x + rr.r(-30, 30), pz = z + rr.r(-30, 30), y = wdTerrY(px, pz);
          if (tall) { const hh = rr.r(14, 34), rad = rr.r(3, 5.5); wdKit('rock', wdM(px, y - 2, pz, rad, hh * .62, rad, rr() * TAU), rr.pick(rockC)); wdKit('rock', wdM(px, y + hh * .5, pz, rad * 1.5, rad * 1.1, rad * 1.5, rr() * TAU), '#5e3424'); wdCyl(px, pz, y - 2, y + hh * .55, rad * .9, rad * .9); }
          else { const sc = rr.r(2, 7); wdKit('rock', wdM(px, y - sc * .3, pz, sc * 1.2, sc * .8, sc, rr() * TAU), rr.pick(rockC)); } } } }
    gm.done();
    // desert plants: scattered cactus and scrub, thick brush and cottonwoods along the washes
    const cac = wdScatter(rt, Math.round(9000 * G.q.trees), S * 1.15, (x, z, y, sl) => sl < .25 && wdGMw(x, z) < .3 && !wdFlatAt(x, z) && y < B0 + 60 && y > B0 - 40);
    wdTreeList(cac.slice(0, Math.round(900 * G.q.trees + 100)).map(p => [p[0], p[1], p[2], rt.r(.7, 1.2)]), 'cactus', rt);
    const okW = (x, z, y, sl) => sl < .35 && !wdFlatAt(x, z) && wdGMw(x, z) < .6 && y > B0 - 40;
    const wc0 = []; for (const w of washes) for (let i = 0; i < w.length; i += 1) wc0.push([w[i].x + rt.r(-25, 25), 0, w[i].z + rt.r(-25, 25)]);
    const brush = wdClump(rt, wc0, Math.round(5 * G.q.trees + 2), 45, okW);
    wdTreeList(cac.slice(1000, 1000 + Math.round(1400 * G.q.trees + 100)).concat(brush, wdClump(rt, cac.slice(3000, 3000 + Math.round(160 * G.q.trees + 20)), 6, 30, okW)).map(p => [p[0], p[1], p[2], rt.r(.35, .7)]), 'shrub', rt);
    wdTreeList(can.filter((p, i) => i % 3 === 0).map(p => { const a = rt() * TAU, d = rt.r(25, 50); return [p.x + Math.cos(a) * d, PC.y(p.x, p.z), p.z + Math.sin(a) * d, rt.r(.7, 1.1)]; })
      .concat(wdClump(rt, wc0.filter((p, i) => i % 3 === 0), 3, 22, okW).map(p => [p[0], p[1], p[2], rt.r(.6, .95)])), 'tree', rt);
    wdCarsFinal(sb); sb.mesh(wdStaticMat(), true);
    prog(.7); await wdYield();
  },
  clouds(r) { return wdCloudField(r, { banks: 2, mul: .7 }).concat(wdStormCells(r, 3)); },
  gates() {
    const C = WD.can, M = WD.mesas, e = WD.runways[0], race = [];
    const inner = M.filter(m => Math.hypot(m.x, m.z) < WD.S * 1.1);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, x = Math.cos(a) * 2600, z = Math.sin(a) * 2400; race.push({ x, z, h: 160 }); }
    /* course: down the canyon (under the highway bridge), out over the solar farm, between two mesas, a low pass over the air base */
    const course = [], seg = C.filter(p => Math.abs(p.x) < 3300 && Math.abs(p.z) < 3300);
    for (let i = 0; i < seg.length; i += Math.max(1, Math.floor(seg.length / 14))) course.push({ x: seg[i].x, z: seg[i].z, y: seg[i].y + 32 });
    if (WD.hwBridge) { const a = WD.hwBridge.A, b = WD.hwBridge.B; let bi = 0, bd = 1e9; course.forEach((g, i) => { const d = Math.hypot(g.x - (a[0] + b[0]) / 2, g.z - (a[1] + b[1]) / 2); if (d < bd) { bd = d; bi = i; } }); const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; let k = 0, best = 1e9; C.forEach((p, i) => { const d = Math.hypot(p.x - mx, p.z - mz); if (d < best) { best = d; k = i; } }); course.splice(bi, 1, { x: C[k].x, z: C[k].z, y: C[k].y + 28 }); }
    course.push({ x: 2500, z: 0, h: 60 }, { x: 2500, z: 600, h: 40 });
    if (inner.length > 1) { const a = inner[0], b = inner[1]; course.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, h: 60 }); }
    for (const t of [-.7, -.25, .25, .7]) { const [x, z] = wdLocP(e.p.x, e.p.z, e.yaw, 0, t * e.len * .5); course.push({ x, z, y: e.p.y + 28 }); }
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .4,
};

/* Sierra Lakes: granite ranges and pine forest; a broad valley with a regional airport and a small town; a side valley closed by
   a concrete arch dam with a long reservoir behind it; alpine lakes in high cirques, a wind farm on the southern ridge,
   a fire lookout on a summit */
WD_MAPS.sierra = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('sierra-trees')), FL = 800, LY = 1060;
    const main = wdSpline([[-6000, 1700, FL + 70], [-3500, 1450, FL + 50], [-1500, 1250, FL + 25], [400, 1120, FL], [2200, 1250, FL - 10], [4000, 1500, FL - 25], [6500, 1800, FL - 50]], 60), PV = wdPath(main, S * 2.2, 60);
    const trib = wdSpline([[-1250, 1250, FL + 20], [-1050, 500, FL + 90], [-950, -300, 960], [-1300, -1150, LY - 70], [-1900, -1900, LY - 66], [-2600, -2700, LY - 62], [-3400, -3600, LY - 40]], 50), PT = wdPath(trib, S * 1.8, 50);
    const di = trib.findIndex(p => p.z < -300), D = trib[Math.max(0, di)], Dn = trib[Math.max(0, di - 3)], du = { x: Dn.x - D.x, z: Dn.z - D.z }; { const l = Math.hypot(du.x, du.z); du.x /= l; du.z /= l; }
    const res = trib.slice(di), PR = wdPath(res, S * 1.8, 50);
    const tarns = [{ x: 1500, z: -1650, R: 230, y: 0 }, { x: -2450, z: -450, R: 200, y: 0 }];
    WD.main = main; WD.trib = trib; WD.dam = { x: D.x, z: D.z, u: du };
    const hBase0 = (x, z) => {
      const rid = n.ridge(x / 1400, z / 1400, 5), dv = PV(x, z);
      let h = 1150 + 1150 * rid * rid + 220 * n.fbm(x / 500, z / 500, 3);
      h = lp(FL + 10 * n(x / 300, z / 300) + Math.max(0, dv - 450) * .35, h, wdS(450, 1700, dv)) + wdEdge(x, z, S) * 400 * wdS(500, 1500, dv);
      h = wdCarve(h, PT, x, z, 150, 900, .55);
      return h;
    };
    for (const t of tarns) t.y = hBase0(t.x, t.z) - 8;
    const hBase = (x, z) => { let h = hBase0(x, z); for (const t of tarns) h = wdBasin(h, x, z, t); return h; };
    WD.hBase = hBase;
    const ra = Math.atan2(1250 - 1120, 2200 - 400), ap = wdAirportPlan({ id: 'sierra', name: 'Sierra Lakes Regional', x: 600, z: 1135, yaw: -PI / 2 - ra, L: 1800, y: FL + 2, s: 1, kind: 'regional', al: 640, az: 120, app: 3400 });
    const town = { x: 2600, z: 1330 }, tf = wdFlatC(town.x, town.z, 320, FL - 4, { m0: 30, bd: 260 });
    const hosp = { x: 2900, z: 1150 }; wdPadPlan(hosp.x, hosp.z, 15, FL - 4);
    const look = { x: 2400, z: -1150 }; look.y = hBase(look.x, look.z); { const pf = wdPadPlan(look.x + 40, look.z, 14, look.y, null, 160); look.px = pf.x; look.pz = pf.z; }
    const rp = res[Math.round(res.length * .35)], shore = { x: rp.x + 330, z: rp.z - 120 };
    const resc = [
      { k: 'boat', name: 'Capsized boat on Granite Reservoir', p: [rp.x, rp.z], lp: [shore.x, shore.z], py: LY + 2 },
      { k: 'hiker', name: 'Climbers on Half Dome ridge', p: [1100, -650], lp: [1180, -560] },
      { k: 'hut', name: 'Hut at Tarn Lake', p: [tarns[0].x + 260, tarns[0].z + 60], lp: [tarns[0].x + 290, tarns[0].z + 160] },
      { k: 'village', name: 'Cut-off ranch in Pine Hollow', p: [-2900, 2500], lp: [-2780, 2380] },
      { k: 'hiker', name: 'Hikers above Bridal Falls', p: [3100, -350], lp: [3170, -250] },
    ];
    wdRescuePlan(resc);
    const hf = (x, z) => { let h = wdFlatH(hBase(x, z), x, z); for (const t of tarns) h = wdBasin(h, x, z, t); return h; };
    const P = wdPal({ mead: '#55702e', mead2: '#6a7a38', forest: '#2a4224', gran: '#8a8680', dry: '#7a7048' });
    const cf = (x, z, h, sl, o) => { wdLerp(o, P.mead, P.mead2, cl(.5 + n(x / 300, z / 300), 0, 1)); wdLerpO(o, P.forest, cl(n(x / 260, z / 260) * 1.4 + .5, 0, 1) * wdS(FL + 20, FL + 120, h) * wdS(2100, 1800, h)); wdLerpO(o, P.gran, wdS(1900, 2300, h) * .8); wdLerpO(o, P.dry, cl(n(x / 700, z / 700), 0, .5) * wdS(FL + 200, FL, h)); };
    const fw = (x, z, h, sl) => wdS(FL + 15, FL + 70, h) * wdS(2050, 1850, h) * cl((n(x / 260, z / 260) + .18) * 2.3, 0, 1) * wdS(.6, .45, sl);
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#8c8882', ra: .3, rb: .5, strata: .15, snow: 2250, forest: fw, canopy: '#203424', vary: [1.1, 1.05, .82] });
    prog(.3); await wdYield();
    // the reservoir (a water ribbon along the flooded valley, ending at the dam), the tarns, the river below the dam and in the valley
    { const pts = res.filter(p => Math.abs(p.x) < S * 1.5 && Math.abs(p.z) < S * 1.5); wdRiver([[D.x + du.x * 6, D.z + du.z * 6], ...pts.map(p => [p.x, p.z])], 1040, () => LY);
      WD.lakes.push({ x: D.x, z: D.z, R: 6000, R2: 36e6, y: LY, f: (x, z) => PR(x, z) < 520 && (x - D.x) * du.x + (z - D.z) * du.z < 0 }); WD.reservoir = { x: rp.x, z: rp.z, y: LY }; }
    for (const t of tarns) wdLake(t.x, t.z, t.R * 1.02, t.y, '#24505c');
    wdRiver(trib.slice(0, di).map(p => [p.x, p.z]), 18, (x, z) => wdTerrY(x, z) + .7); wdRiver(main.filter(p => Math.abs(p.x) < S * 1.3).map(p => [p.x, p.z + 170]), 24, (x, z) => wdTerrY(x, z) + .7);
    const gm = wdGM(S * 1.15, '#55702e'), sb = wdBuild();
    wdAirportBuild(ap, r);
    gm.style('#5a7030', .5).rect(ap.flat.x, ap.flat.z, ap.flat.hw - 20, ap.flat.hl - 40, ap.yaw);
    // the arch dam: curved concrete wall, crest road with lights, spillway
    { const W2 = 300, yaw = Math.atan2(-du.x, -du.z), base = wdTerrY(D.x + du.x * 40, D.z + du.z * 40) - 4;
      for (let i = -10; i <= 10; i++) { const t = i / 10, lx = t * W2, lz = (1 - t * t) * 45, [x, z] = wdLocP(D.x, D.z, yaw, lx, lz), g = Math.min(base, wdTerrY(x, z)) - 4, tk = lp(14, 6, Math.abs(t));
        wdSB(sb, 'box', wdLoc(x, g, z, yaw, 0, 0, 0, W2 / 10 + 2, LY + 8 - g, tk, -t * .6), '#b8b6ae'); wdBox(x, (g + LY + 8) / 2, z, W2 / 20 + 1, (LY + 8 - g) / 2, tk / 2, yaw - t * .6); if (i % 2 === 0) wdLight(x, LY + 14, z, '#ffd8a0', 10, 0); }
      const [sx, sz] = wdLocP(D.x, D.z, yaw, 0, -30); wdSB(sb, 'box', wdLoc(sx, base, sz, yaw, 0, 0, 0, 40, LY - base - 20, 50, 0, -.5), '#d8e4e8'); wdPlume(sx, base + 6, sz, 14, { n: 6, rh: 90, rise: 5, c: .9 });
      wdBld(...wdLocP(D.x, D.z, yaw, W2 + 40, 20), LY + 8, 18, 12, 6, yaw, '#c8c4ba', {}); WD.damY = LY + 8; }
    // town, roads, the wind farm, the lookout, a lodge on the reservoir
    const road = main.filter(p => Math.abs(p.x) < S * 1.25).map(p => [p.x, p.z - 150]); gm.style('#5a5c50', .8).line(road, 16); wdRoad(road, 10); wdStreetLights(road.filter(p => Math.abs(p[0] - town.x) < 600), 50, '#ffc27a', 0);
    gm.style('#4a4a48', .85).line(trib.slice(0, di + 1).map(p => [p.x + 90, p.z]), 9);
    for (let i = 0; i < 120; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 330, x = town.x + Math.cos(a) * d * 1.3, z = town.z + Math.sin(a) * d * .8, y = wdTerrY(x, z), f = wdFlatAt(x, z); if (f && f !== tf || Math.hypot(x - hosp.x, z - hosp.z) < 45 || Math.abs(wdTerrY(x + 14, z) - y) > 5) continue;
      if (d < 120 && r() < .4) wdBld(x, z, y, r.r(18, 30), r.r(14, 20), r.r(8, 14), .07, r.pick(['#d8d0c0', '#c8b8a0', '#e8e4dc']), { rc: '#5a5048' }); else wdHouse(x, z, y, r.r(11, 15), r.r(9, 12), r.r(5, 7), .07 + (r() < .5 ? 0 : PI / 2), r.pick(['#d8c8a8', '#a88a6a', '#e8e0d0', '#8a7a62']), r.pick(['#4a4a48', '#5a3e32', '#3e4a52']), { pitch: .9 }); }
    wdStreets(gm, town.x, town.z, 420, 260, .07, 105, 87, FL - 4);
    { const y = groundY(hosp.x, hosp.z); wdBld(hosp.x + 45, hosp.z, y, 40, 28, 12, .07, '#eeeeea', {}); wdPad(hosp.x, hosp.z, y, 15, { planned: true, kind: 'hospital' }); }
    for (let i = 0; i < 9; i++) { const x = -400 + i * 260, z = 2600 + 160 * Math.sin(i * .9), y = wdTerrY(x, z); if (y > FL + 150) wdTurbine(x, z, y, 85, Math.atan2(-WD.wdx, -WD.wdz)); }
    { const x = look.x, z = look.z, y = look.y; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wdKit('box', wdM(x + a * 2.5, y - 1, z + b * 2.5, .5, 21, .5), '#6a5a4a'); wdHouse(x, z, y + 20, 7, 7, 3.4, 0, '#8a6a4a', '#4a3a32', { pitch: .6 }); wdLight(x, y + 23, z, '#ffd890', 6, 0); wdPad(look.px, look.pz, groundY(look.px, look.pz), 14, { planned: true, kind: 'lookout' }); }
    { const x = shore.x - 120, z = shore.z - 160, y = wdTerrY(x, z); if (y > LY + 2) wdHouse(x, z, y, 26, 14, 9, .5, '#8a6a4a', '#3e3e40', { pitch: 1 }); }
    for (let i = 0; i < 5; i++) { const x = rp.x + r.r(-300, 300), z = rp.z + r.r(-300, 300); if (PR(x, z) < 300) wdShip(sb, x, z, r() * TAU, 'sail', r, { y: LY, moored: true }); }
    wdLattice(-200, -1700, wdTerrY(-200, -1700), 80, '#c8402a', { base: 8, dish: 1 });
    for (const q of resc) wdRescue(q.k, q.name, q.p, q.lp, r, { sb, y: q.k === 'boat' ? LY : undefined, wc: '#a88a6a', rc: '#4a3a32' });
    prog(.5); await wdYield();
    gm.done();
    const ok = (x, z, y, sl) => y > FL + 4 && sl < .5 && wdGMw(x, z) < .3 && !wdFlatAt(x, z) && groundY(x, z) <= wdTerrY(x, z) + .1;
    const lo = wdScatter(rt, Math.round(30000 * G.q.trees), S * 1.15, (x, z, y, sl) => ok(x, z, y, sl) && y < 1950 && n(x / 260, z / 260) > -.4);
    const loF = wdClump(rt, lo.filter(p => fw(p[0], p[2], p[1], .2) > .55).slice(0, Math.round(500 * G.q.trees + 60)), 9, 52, (x, z, y, sl) => ok(x, z, y, sl) && fw(x, z, y, sl) > .35);
    wdTreeList(loF.concat(lo.slice(-Math.round(1000 * G.q.trees + 100))).map(p => [p[0], p[1], p[2], rt.r(1.1, 2)]), 'fir', rt);
    wdTreeList(lo.slice(4000, 4000 + Math.round(900 * G.q.trees + 100)).filter(p => p[1] < 1400).map(p => [p[0], p[1], p[2], rt.r(.9, 1.3)]), 'tree', rt);
    wdCarsFinal(sb); sb.mesh(wdStaticMat(), true);
    prog(.7); await wdYield();
  },
  clouds(r) { return wdCloudField(r, { banks: 4 }).concat(wdStormCells(r, 3)); },
  gates() {
    const M = WD.main, T = WD.trib, e = WD.runways[0], Dm = WD.dam, race = [];
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, x = 400 + Math.cos(a) * 2600, z = -200 + Math.sin(a) * 2300; race.push({ x, z, h: 220 }); }
    /* course: a low pass along the runway, up the side valley, over the dam crest, along the reservoir, then over the tarn and the lookout */
    const course = [];
    for (const t of [.7, .25, -.25, -.7]) { const [x, z] = wdLocP(e.p.x, e.p.z, e.yaw, 0, t * e.len * .5); course.push({ x, z, y: e.p.y + 26 }); }
    course.reverse();
    const di = T.findIndex(p => p.z < -300); T.forEach((p, i) => { if (i % 5 === 2 && course.length < 22 && Math.abs(p.x) < 3200 && Math.abs(p.z) < 3200) course.push({ x: p.x, z: p.z, y: i < di - 2 ? p.y + 45 : WD.damY + 30 }); });
    course.push({ x: -800, z: -2400, h: 300 }, { x: 600, z: -2000, h: 200 }, { x: 1500, z: -1650, h: 60 }, { x: 2400, z: -1150, h: 80 });
    void Dm; void M;
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .38,
};

/* Northern Fjords: a snowy plateau cut by deep fjords with sheer walls and waterfalls; a low coastal strip (strandflat) with a
   regional airport, a fishing village with red boathouses, a cable-stayed bridge over the fjord mouth, a ferry and fishing boats,
   skerries with a lighthouse, an offshore platform with a helideck out at sea */
WD_MAPS.fjords = {
  async build(r, n, prog) {
    const S = WD.S, rt = rng(hash32('fjord-trees'));
    const cx = z => -2350 + 130 * Math.sin(z / 900) + 60 * n(z / 300, 1.7);
    const F1 = wdSpline([[-4200, -1350, -120], [-2400, -1250, -110], [-1200, -1150, -140], [0, -950, -150], [1100, -1300, -150], [2200, -700, -140], [3300, -350, -120], [4200, 100, -100]], 40);
    const F2 = wdSpline([[-4200, 2050, -100], [-2400, 1950, -100], [-1300, 2200, -120], [-300, 2000, -120], [500, 2450, -90], [900, 2650, -50], [1150, 2800, 18], [1500, 2900, 60]], 40);
    const P1 = wdPath(F1, S * 1.7, 40), P2 = wdPath(F2, S * 1.7, 40);
    const plat = { x: -3150, z: -2350, y: 32 }, skerries = [[-2800, -450, 70], [-2900, 600, 50], [-2700, 1250, 60], [-3100, 150, 40], [-2650, -2000, 55]];
    WD.F1 = F1; WD.F2 = F2; WD.cx = cx;
    /* fjord walls wander (no ruler-straight extrusions) and rise at ~65 degrees so they span several terrain cells: rock faces, not saw teeth */
    const wob = (P, k) => { const f = (x, z) => P(x, z) + 55 * n(x / 230 + k, z / 230); f.y = P.y; return f; }, P1w = wob(P1, 3.3), P2w = wob(P2, 7.1);
    const tarns = [{ x: -200, z: 900, R: 190 }, { x: 1900, z: 800, R: 210 }, { x: 2700, z: 300, R: 160 }];
    const hTop = (x, z) => {
      const dc = x - cx(z), pl = 600 + 300 * n.fbm(x / 1600, z / 1600, 4) + 160 * n.ridge(x / 700, z / 700, 3) + 70 * n.ridge(x / 240, z / 240, 3) + wdS(-1000, 2500, x) * 240;
      const c0 = 820 + 330 * n(z / 700, 4.2) + 120 * n(z / 180, x / 180), cw = 380 + 200 * (n(z / 500, 9.1) + .5), de = dc + 60 * n(x / 170, z / 170);
      let h = dc < 0 ? lp(-60, 3, wdS(-300, -10, dc)) : de < c0 ? 6 + 14 * wdS(0, c0, dc) + 10 * n(x / 200, z / 200) : lp(20 + 14 * n(x / 200, z / 200), pl, Math.pow(wdS(c0, c0 + cw, de), .85) * (1 - .12 * wdS(.25, .6, wdS(c0, c0 + cw, de)) * wdS(1, .7, wdS(c0, c0 + cw, de))));
      for (const [sx, sz, sr] of skerries) { const d = Math.hypot(x - sx, z - sz); if (d < sr * 2.5) h = Math.max(h, lp(-40, 14 + 6 * n(x / 30, z / 30), wdS(sr * 2.2, sr * .6, d))); }
      return h + wdEdge(x, z, S) * 300 * wdS(-2000, 0, x);
    };
    for (const t of tarns) { t.y = hTop(t.x, t.z) - 6; t.d = 16; }
    const hBase = (x, z) => {
      let h = hTop(x, z);
      for (const t of tarns) if (Math.abs(x - t.x) < t.R * 3.4 && Math.abs(z - t.z) < t.R * 3.4) h = wdBasin(h, x, z, t);
      h = wdCarve(h, P1w, x, z, 170, 640, 2.5); h = wdCarve(h, P2w, x, z, 150, 600, 2.5);
      return h;
    };
    WD.hBase = hBase;
    const ap = wdAirportPlan({ id: 'fjords', name: 'Fjordvik Coast', x: -2060, z: 380, yaw: .02, L: 1500, y: 9, s: 1, kind: 'regional', al: 520, az: 120, ad: 110, bz: 130, app: 3300, bd: 260 });
    const vil = { x: -1550, z: -700 }, vf = wdFlatC(vil.x, vil.z, 200, 7, { m0: 20, bd: 200 });
    const resc = [
      { k: 'ship', name: 'Trawler on Haaskjer skerry', p: [skerries[0][0] - 120, skerries[0][1] - 60], lp: [skerries[0][0], skerries[0][1]], yaw: .7 },
      { k: 'boat', name: 'Life raft near the Nordgard platform', p: [plat.x + 420, plat.z + 300], lp: null },
      { k: 'hiker', name: 'Skiers stranded on Blafjell plateau', p: [900, 400], lp: [980, 480] },
      { k: 'hut', name: 'Storm-bound hut at Trollvatn', p: [2300, 1300], lp: [2380, 1390] },
      { k: 'village', name: 'Cut-off village at Indre Fjord', p: [1180, 2810], lp: [1040, 2730] },
    ];
    wdRescuePlan(resc);
    const hf = (x, z) => wdFlatH(hBase(x, z), x, z);
    const P = wdPal({ deep: '#0e2a38', mid: '#24525a', rocky: '#5a5e58', heath: '#5a6a3a', moss: '#4a5a32', tundra: '#7a7a5a', sand: '#9a9480' });
    const cf = (x, z, h, sl, o) => { if (h < -2) { wdLerp(o, P.deep, P.mid, wdS(-60, -4, h)); return; } if (h < 3) { wdSet(o, P.sand, 1); return; } wdLerp(o, P.heath, P.moss, cl(.5 + n(x / 250, z / 250) * 1.3, 0, 1)); wdLerpO(o, P.tundra, wdS(500, 800, h) * .7); wdLerpO(o, P.rocky, cl(n(x / 120, z / 120), 0, .5)); };
    const fw = (x, z, h, sl) => h > 10 && h < 440 ? cl((n(x / 220, z / 220) + .05) * 2.6, 0, 1) * wdS(.55, .4, sl) * wdS(440, 360, h) * wdS(10, 30, h) : 0;
    wdTerrain(hf, cf, { half: S * 3, inner: S * 1.2, rock: '#5a5856', ra: .3, rb: .5, strata: .3, snow: 930, vary: [1.1, 1.04, .86], clump: .2, forest: fw, canopy: '#2c3e24' });
    prog(.3); await wdYield();
    for (const t of tarns) wdLake(t.x, t.z, t.R * 1.02, t.y, '#1f4f5e');
    wdWater(0, '#123e50', '#2f6a6e'); WD.waveK = 1.2; wdDepthBake(S * 1.3);
    const gm = wdGM(S * 1.15, '#5a6a3a'), sb = wdBuild();
    wdAirportBuild(ap, r);
    gm.style('#5e6e3a', .5).rect(ap.flat.x, ap.flat.z, ap.flat.hw - 20, ap.flat.hl - 40, ap.yaw);
    // the coast road (over the bridge), the fishing village, boathouses, quay
    const road = []; for (let z = -3400; z <= 3400; z += 100) road.push([cx(z) + 790 + 40 * Math.sin(z / 500), z]);
    const brA = [-1620, -1530], brB = [-1700, -760];
    gm.style('#5a5c50', .8).line(road.filter(p => p[1] < brA[1] || p[1] > brB[1]), 15); wdRoad(road, 9, { skip: (x, z) => z > brA[1] - 10 && z < brB[1] + 10 }); wdStreetLights(road.filter(p => Math.abs(p[1] - 380) < 1500 && (p[1] < brA[1] - 50 || p[1] > brB[1] + 50)), 60, '#ffc27a', 0);
    WD.bridge = wdBridge(sb, brA, brB, 52, 0, { w: 18, col: '#9aa0a4', ya: hBase(...brA) + 1, yb: hBase(...brB) + 1, rampA: .12, rampB: .12, free: [.22, .78] });
    { const yaw = WD.bridge.yaw, L = WD.bridge.len, P0 = t => [lp(brA[0], brB[0], t), lp(brA[1], brB[1], t)];
      for (const t of [.28, .72]) { const [x, z] = P0(t), g = -20, H = 52 + 95; for (const sd of [-1, 1]) { wdSB(sb, 'box', wdLoc(x, g, z, yaw, sd * 12, 0, 0, 4, H - g, 5, 0, 0, -sd * .07), '#c8ccd0'); const [px, pz] = wdLocP(x, z, yaw, sd * 12, 0); wdBox(px, (g + H) / 2, pz, 2.5, (H - g) / 2, 3, yaw); wdLight(px, H + 1, pz, '#ff2a1a', 9, .25); }
        wdSB(sb, 'box', wdLoc(x, 40, z, yaw, 0, 0, 0, 28, 4, 5), '#c8ccd0');
        for (let k = 1; k <= 8; k++) for (const sd of [-1, 1]) for (const dir of [-1, 1]) { const tz = dir * k * L * .028, [ax, az] = wdLocP(x, z, yaw, sd * 10, 0), [bx, bz] = wdLocP(x, z, yaw, sd * 9, tz), ay = H - 4 - k * 3, by = 52 + 1, l2 = Math.hypot(bx - ax, by - ay, bz - az);
          const m = new THREE.Matrix4().lookAt(V1.set(ax, ay, az), V2.set(bx, by, bz), V3.set(0, 1, 0)); m.multiply(wdM(0, 0, 0, .25, l2, .25, 0, -PI / 2)); m.setPosition(ax, ay, az); wdSB(sb, 'cyl', m, '#e8eaec'); } } }
    const wc = ['#9a2a22', '#b8302a', '#e8e4da', '#d8b03a', '#8a2a24', '#f0ece4'], rc = ['#2a2c2e', '#3a3c3e', '#4a3a32'];
    for (let i = 0; i < 70; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 190, x = vil.x + Math.cos(a) * d, z = vil.z + Math.sin(a) * d, f = wdFlatAt(x, z); if (f !== vf) continue; wdHouse(x, z, 7, r.r(9, 13), r.r(7, 9), r.r(5, 7), r.r(-.2, .2) + (r() < .5 ? 0 : PI / 2), r.pick(wc), r.pick(rc), { pitch: 1.1 }); }
    for (let i = 0; i < 9; i++) { const x = vil.x - 160 + i * 30, z = vil.z - 262; wdSB(sb, 'box', wdM(x, -6, z - 10, 12, 13, 26), '#4a4440'); wdHouse(x, z - 6, 7, 10, 14, 5, 0, '#9a2a22', '#2a2c2e', { pitch: 1 }); }
    for (let i = 0; i < 8; i++) wdShip(sb, vil.x - 160 + i * 34, vil.z - 330 - r.r(0, 30), PI + r.r(-.2, .2), 'fishing', r, { moored: true });
    wdStreets(gm, vil.x, vil.z, 180, 180, .1, 90, 90, 7);
    // ships in the fjord, the ferry quay, waterfalls on the fjord walls
    const wakes = [wdShip(sb, 300, -1020, -PI / 2 - .2, 'ferry', r, { st: '#2a5a8a' }), wdShip(sb, -3200, -1300, -1.6, 'tanker', r), wdShip(sb, 1600, -1100, 1.2, 'cruise', r), wdShip(sb, -1000, 2120, -PI / 2, 'fishing', r)];
    wdWakes(wakes.filter(Boolean));
    for (const [x, z] of [[-300, -720], [1800, -950], [-700, 2330]]) { const top = wdTerrY(x, z); let bx = x, bz = z; for (let k = 0; k < 40; k++) { const t = wdTerrY(bx, bz); if (t < 6) break; const gx = wdTerrY(bx + 8, bz) - wdTerrY(bx - 8, bz), gz = wdTerrY(bx, bz + 8) - wdTerrY(bx, bz - 8), gl = Math.hypot(gx, gz) || 1; bx -= gx / gl * 8; bz -= gz / gl * 8; }
      const h = top - 2, yaw = Math.atan2(bx - x, bz - z); wdSB(sb, 'box', wdLoc((x + bx) / 2, 0, (z + bz) / 2, yaw, 0, 0, 0, 14, h, 2, 0, -Math.atan2(Math.hypot(bx - x, bz - z), h)), '#eef4f6'); wdPlume(bx, 2, bz, 18, { n: 6, rh: 80, rise: 4, c: .95 }); }
    // the offshore platform: legs, deck, modules, derrick, flare boom, helideck (a deck flat)
    { const { x, z, y } = plat, L = (lx, ly, lz, sx, sy, sz) => wdM(x + lx, ly, z + lz, sx, sy, sz);
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) wdKit('cyl', L(a * 22, -60, b * 22, 3.2, y + 60, 3.2), '#d8c83a');
      wdKit('box', L(0, y, 0, 70, 4, 60), '#6a6e72'); wdBox(x, y + 2, z, 35, 2, 30, 0); wdKit('win', L(-14, y + 4, -12, 30, 14, 26), '#e8e8e4'); wdBox(x - 14, y + 11, z - 12, 15, 7, 13, 0);
      wdKit('box', L(16, y + 4, -16, 22, 8, 18), '#c8a83a'); wdLattice(x + 18, z + 16, y + 4, 46, '#d8d8d4', { base: 8, hp: 300 });
      wdKit('box', wdLoc(x - 35, y + 8, z + 20, -PI / 4, 0, 0, -30, 1.4, 1.4, 60, 0, -.35), '#8a8e92'); wdPlume(x - 35 - 42, y + 32, z + 20 + 42, 6, { n: 5, rh: 120, rise: 6, c: .35, fire: true }); wdLight(x - 77, y + 30, z + 62, '#ffb050', 22, -1);
      const hy = y + 18; wdKit('box', L(22, y + 4, 22, 30, hy - y - 4, 30), '#5a5e62'); wdFlatR(x + 22, z + 22, 0, 15, 15, hy, { deck: true }); WD.platPad = wdPad(x + 22, z + 22, hy, 13, { onFlat: true, deck: true, kind: 'platform' }); wdBox(x + 22, (y + hy) / 2 + 2, z + 22, 15, (hy - y - 4) / 2, 15, 0);
      for (let i = 0; i < 12; i++) wdLight(x + r.r(-34, 34), y + r.r(5, 20), z + r.r(-28, 28), '#fff0c8', 6, 0); wdLight(x + 18, y + 52, z + 16, '#ff2a1a', 9, .4); WD.plat = plat; }
    // lighthouse on the outer skerry, radio masts on the plateau, a weather radar
    { const [sx, sz] = skerries[2]; wdLighthouse(sx, sz, Math.max(4, wdTerrY(sx, sz)), 20, '#b8302a'); }
    wdLattice(-600, 600, wdTerrY(-600, 600), 90, '#c8402a', { base: 8, dish: 1 }); wdDome(1500, 1700, wdTerrY(1500, 1700), 8, 9);
    for (const q of resc) wdRescue(q.k, q.name, q.p, q.lp || [plat.x + 22, plat.z + 22], r, { sb, yaw: q.yaw, pad: q.lp ? null : WD.platPad, wc: '#9a2a22', rc: '#2a2c2e' });
    prog(.5); await wdYield();
    gm.done();
    const ok = (x, z, y, sl) => y > 10 && sl < .5 && wdGMw(x, z) < .3 && !wdFlatAt(x, z);
    const birch = wdScatter(rt, Math.round(16000 * G.q.trees), S * 1.15, (x, z, y, sl) => ok(x, z, y, sl) && fw(x, z, y, sl) > .45);
    const okB = (x, z, y, sl) => ok(x, z, y, sl) && fw(x, z, y, sl) > .3;
    wdTreeList(wdClump(rt, birch.slice(0, Math.round(280 * G.q.trees + 40)), 8, 40, okB).concat(birch.slice(600, 600 + Math.round(700 * G.q.trees + 80))).map(p => [p[0], p[1], p[2], rt.r(.7, 1.1)]), 'birch', rt);
    wdTreeList(wdClump(rt, birch.slice(2000, 2000 + Math.round(260 * G.q.trees + 30)), 8, 40, okB).map(p => [p[0], p[1], p[2], rt.r(.9, 1.4)]), 'fir', rt);
    wdCarsFinal(sb); sb.mesh(wdStaticMat(), true);
    prog(.7); await wdYield();
  },
  clouds(r) { return wdCloudField(r, { banks: 5 }).concat(wdStormCells(r, 2)); },
  gates() {
    const F1 = WD.F1, F2 = WD.F2, e = WD.runways[0], b = WD.bridge, race = [];
    for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, x = -300 + Math.cos(a) * 2900, z = 200 + Math.sin(a) * 2500; race.push({ x, z, h: 160 }); }
    /* course: in from the sea under the bridge, deep along the fjord between the walls, over the plateau, down the second fjord, a pass along the runway */
    const course = [{ x: -2700, z: -1270, y: 30 }, { x: -2100, z: -1210, y: 28 }];
    const mid = F1.filter(p => p.x > -1500 && p.x < 2600); for (let i = 0; i < mid.length; i += Math.max(1, Math.floor(mid.length / 10))) course.push({ x: mid[i].x, z: mid[i].z, y: 60 });
    course.push({ x: 2600, z: 500, h: 120 }, { x: 1400, z: 1700, h: 120 });
    const f2 = F2.filter(p => p.x > -1800 && p.x < 800).reverse(); for (let i = 0; i < f2.length; i += Math.max(1, Math.floor(f2.length / 6))) course.push({ x: f2[i].x, z: f2[i].z, y: 55 });
    for (const t of [.6, .2, -.2, -.6]) { const [x, z] = wdLocP(e.p.x, e.p.z, e.yaw, 0, t * e.len * .5); course.push({ x, z, y: e.p.y + 26 }); }
    void b;
    return { race, course: course.slice(0, 30) };
  },
  spawnR: .4,
};
/* ---------- build, step, dispose ---------- */
function wdNew(map, o) {
  const L = WD_LOOK[map.id] || WD_LOOK.bay, wa = L.az + 2.2;
  return { id: map.id, map, o, menu: !!o.menu, S: map.size / 2, root: null, disp: [], grid: null, water: null, wave: 0, waveK: 1, sea: null, ready: false, tallest: 0,
    cols: [], hash: new Map(), flats: [], lakes: [], runways: [], pads: [], rescues: [], hangars: [], ap: [], airfields: [], rwEnds: [], pvP: [], pvU: [], pvN: [], cars: [], parks: [], cityTrees: [], cells: [], dest: [], breaking: [], smoking: [], smokeT: 0, smokeI: 0, kit: Object.fromEntries(WD_KITS.map(k => [k, []])), km: {}, spin: [], lp: [], ch: [], dirty: new Set(),
    trees: [], thunder: [], sunDir: new THREE.Vector3(0, 1, 0), wdx: Math.cos(wa), wdz: Math.sin(wa), wind: 2, anim: [],
    U: { uT: { value: 0 }, uFogC: { value: new THREE.Color() }, uFogN: { value: 1 }, uFogF: { value: 1e4 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uNight: { value: 0 },
      uCl: { value: new THREE.Color(1, 1, 1) }, uCs: { value: new THREE.Color(.7, .7, .8) }, uDrift: { value: new THREE.Vector2() }, uWd: { value: new THREE.Vector2(Math.cos(wa), Math.sin(wa)) }, uPx: { value: 800 }, uAmp: { value: 0 }, uGnd: { value: new THREE.Color() }, uFar: { value: 1e4 } } };
}
function buildWorld(mapId, o = {}) {
  /* a menu fly-by never replaces a match world that is queued or building */
  if (o.menu && WD_MQ) return Promise.resolve(null);
  const gen = ++WD_GEN; if (!o.menu) WD_MQ++;
  const run = WD_Q.then(() => gen !== WD_GEN ? null : wdBuildWorld(mapId, o, gen)).catch(e => { if (e !== WD_STOP) throw e; if (WD && WD.gen === gen) disposeWorld(); return null; }).finally(() => { if (!o.menu) WD_MQ--; });
  WD_Q = run.catch(() => {}); return run;
}
async function wdBuildWorld(mapId, o, gen) {
  disposeWorld();
  const map = MAPBY[mapId] && WD_MAPS[MAPBY[mapId].id] ? MAPBY[mapId] : MAPS[0], seed = o.seed ?? 1, t0 = performance.now();
  const prog = k => { try { if (o.onProg) o.onProg(k); } catch (e) { /* ignore */ } };
  WD = wdNew(map, o); const W = WD; W.gen = gen;
  W.root = new THREE.Group(); W.root.name = 'world'; G.scene.add(W.root);
  W.time = WD_TIME[o.time] ? o.time : 'day'; W.weather = WD_WX[o.weather] ? o.weather : 'clear';
  const r = rng(hash32(map.id + ':' + seed)), n = noise2(hash32(map.id) + seed * 7919), B = WD_MAPS[map.id];
  wdSky(); prog(.05); await wdYield(); if (WD !== W) return WORLD;
  W.ready = true;
  await B.build(r, n, prog); if (WD !== W) return WORLD;
  wdPaveFinal(); wdKitFinal(); wdLightsFinal(); prog(.75); await wdYield(); if (WD !== W) return WORLD;
  W.cloudQ = G.q.clouds; wdClouds((B.clouds ? B.clouds(r) : wdCloudField(r)).concat(wdPlumePuffs(r)));
  const gates = B.gates(r); W.rawGates = gates;
  const world = { id: map.id, map, size: map.size, ceil: map.ceil, time: W.time, weather: W.weather, water: W.water, seed, dest: W.dest, lightning: -99, tallest: 0,
    spawns: [], zones: [], raceGates: [], courseGates: [], runways: W.runways, pads: W.pads, rescues: W.rescues, hangars: W.hangars, lakes: W.lakes.map(l => ({ p: new THREE.Vector3(l.x, l.y, l.z), r: l.R })) };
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
  W.U.uT.value = G.t; W.U.uFar.value = G.cam.far;
  if (G.r) W.U.uPx.value = G.r.domElement.height / (2 * Math.tan(G.cam.fov * DEG / 2));
  W.sky.position.copy(cam); W.sky.updateMatrixWorld();
  if (W.waterMesh) W.waterMesh.position.set(Math.round(cam.x / 25) * 25, W.water, Math.round(cam.z / 25) * 25);
  wdCloudStep(dt, cam); wdWeatherStep(dt, cam); wdDestStep(dt, cam);
  for (const f of W.anim) f(dt, cam);
  if (G.q.shadow) sunFollow(cam);
}
// re-applies quality-dependent parts (called by setQuality)
function worldQuality() {
  const W = WD; if (!W || !W.ready) return;
  for (const t of W.trees) t.im.count = Math.min(t.n, Math.round(t.n * G.q.trees / t.q));
  W.cloudMul = cl(G.q.clouds / (W.cloudQ || 1), .2, 1);
  if (W.waterMesh) { const y = W.water, c = W.waterCol, old = W.waterMesh; W.root.remove(old); if (old.geometry) old.geometry.dispose(); W.waterMesh = null; wdWater(y, c); W.waterMesh.renderOrder = old.renderOrder; }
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
  } else if (kind === 'pine' || kind === 'fir') {
    bl.add(new THREE.CylinderGeometry(.35, .5, 4, 4, 1, true).translate(0, 2, 0), new THREE.Matrix4(), trunk);
    const g = wdC(kind === 'fir' ? '#2a4a30' : '#1d3b2b'), sn = kind === 'fir' ? wdC('#3d5e3a') : wdC('#e3edf3');
    for (let i = 0; i < 3; i++) bl.add(new THREE.ConeGeometry(4.2 - i * 1.1, 6 - i, 5, 1, true).translate(0, 3 + i * 3.6 + (6 - i) / 2, 0), new THREE.Matrix4(), g, (x, y, z, ny) => { const k = cl((ny - .55) * 3, 0, 1) * (y > 6 ? .75 : .4); return [lp(g.r, sn.r, k), lp(g.g, sn.g, k), lp(g.b, sn.b, k)]; });
  } else if (kind === 'cactus') {
    const g = wdC('#5d7340'); bl.add(new THREE.CylinderGeometry(.55, .65, 7, 6).translate(0, 3.5, 0), new THREE.Matrix4(), g);
    for (const s of [-1, 1]) { bl.add(new THREE.CylinderGeometry(.35, .35, 2, 5).rotateZ(PI / 2).translate(s * 1.1, 3 + s * .6, 0), new THREE.Matrix4(), g); bl.add(new THREE.CylinderGeometry(.35, .4, 2.6, 5).translate(s * 2, 4.4 + s * .6, 0), new THREE.Matrix4(), g); }
  } else {
    bl.add(new THREE.CylinderGeometry(.5, .8, 6, 4, 1, true).translate(0, 3, 0), new THREE.Matrix4(), trunk);
    const g = wdC(kind === 'shrub' ? '#857c48' : kind === 'birch' ? '#6a8f3e' : '#3d7a35'); bl.add(new THREE.IcosahedronGeometry(4.6, 0).scale(1, .85, 1).translate(0, 9, 0), new THREE.Matrix4(), g); bl.add(new THREE.OctahedronGeometry(3.4, 0).translate(2.2, 7.5, 1.5), new THREE.Matrix4(), g);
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
// clustered placement: up to k tries within rad of each centre that pass ok(x,z,y,slope) (copses and forests read as such from the air)
function wdClump(rt, centres, k, rad, ok) {
  const out = [], nv = new THREE.Vector3();
  for (const c of centres) for (let i = 0; i < k; i++) { const a = rt() * TAU, d = rad * Math.sqrt(rt()), x = c[0] + Math.cos(a) * d, z = c[2] + Math.sin(a) * d, y = groundY(x, z); wdTerrN(x, z, nv); if (ok(x, z, y, 1 - nv.y)) out.push([x, y, z]); }
  return out;
}
// a world matrix for a part placed in a local frame (position + yaw)
function wdLoc(bx, by, bz, yaw, x, y, z, sx, sy, sz, ry, rx, rz) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return wdM(bx + x * c + z * s, by + y, bz - x * s + z * c, sx, sy, sz, yaw + (ry || 0), rx, rz);
}
function wdLocP(bx, bz, yaw, x, z) { const c = Math.cos(yaw), s = Math.sin(yaw); return [bx + x * c + z * s, bz - x * s + z * c]; }
