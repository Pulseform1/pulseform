/* ---------- 30-fx: explosions, smoke, debris, sparks, dust, shock rings, contrails ----------
   Everything is pooled and capped by G.q.parts and costs a fixed handful of draw calls:
     glow   additive camera-facing quads drawn in the shader (soft blobs, flashes, shock rings, velocity-stretched sparks)
     fire   additive puffTex quads (fireballs, burning debris)
     smoke  alpha-blended puffTex quads (smoke, dust)
     debris one InstancedMesh of chunky low-poly pieces that tumble, fall and bounce
     trails one ribbon mesh holding every contrail (camera-facing strips, fading with age)
   Particles are simulated on the CPU in flat typed arrays; living ones are packed to the front each frame. */
const FX = { ready: false, t: 0, sys: {}, deb: null, tr: null, qk: 1, col: null, v: null };
const FX_SHARE = { glow: .4, fire: .2, smoke: .32 };
const FX_MAX = { glow: 640, fire: 320, smoke: 480, deb: 110 };
const FX_FOG_PARS = `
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
const FX_FOG_V = `
#ifdef USE_FOG
varying float vFd;
#endif`;
// instanced camera-facing quads; kind (iS.z): 0 soft blob, 1 ring, 2 velocity streak, 3 hot flash, 4 textured puff
const FX_VS = FX_FOG_V + `
attribute vec3 iP; attribute vec4 iC; attribute vec4 iS; attribute vec3 iV;
varying vec2 vUv; varying vec4 vC; varying float vK; varying float vShade;
void main() {
  vUv = uv; vC = iC; vK = iS.z; vShade = position.y + .5;
  vec4 mv = modelViewMatrix * vec4(iP, 1.0);
  vec2 c = position.xy * iS.x;
  if (iS.z > 1.5 && iS.z < 2.5) {
    vec2 d = (modelViewMatrix * vec4(iV, 0.0)).xy; float l = length(d);
    vec2 ax = l > 1e-4 ? d / l : vec2(1.0, 0.0);
    float st = 1.0 + l * iS.w / max(iS.x, .01);
    c = ax * position.x * iS.x * st + vec2(-ax.y, ax.x) * position.y * iS.x;
  } else {
    float cs = cos(iS.y), sn = sin(iS.y); c = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  }
  mv.xy += c;
  gl_Position = projectionMatrix * mv;
#ifdef USE_FOG
  vFd = -mv.z;
#endif
}`;
const FX_FS = FX_FOG_PARS + `
uniform sampler2D map; uniform float uAdd;
varying vec2 vUv; varying vec4 vC; varying float vK; varying float vShade;
void main() {
  vec2 q = vUv * 2.0 - 1.0; float d = length(q); float a;
  vec3 col = vC.rgb;
  if (vK < .5) { a = exp(-d * d * 5.0) * (1.0 - smoothstep(.9, 1.0, d)); col = mix(col, vec3(1.0), exp(-d * d * 30.0) * .6); }
  else if (vK < 1.5) { float r = (d - .78) / .1; a = exp(-r * r) * (1.0 - smoothstep(.95, 1.0, d)); }
  else if (vK < 2.5) { a = exp(-d * d * 4.0); col = mix(col, vec3(1.0), exp(-d * d * 18.0) * .7); }
  else if (vK < 3.5) { a = exp(-d * d * 3.0); col = mix(col, vec3(1.0), exp(-d * d * 10.0)); }
  else { vec4 t = texture2D(map, vUv); a = t.a * 1.6; if (uAdd < .5) col *= .72 + .38 * vShade; }
  a *= vC.a;
  float f = fxFog();
  if (uAdd > .5) { a *= 1.0 - f; } else { col = mix(col, fogColor0(), f); }
  if (a < .004) discard;
  gl_FragColor = vec4(col, a);
}`;
function fxFogFix(fs) {
  return fs.replace('fogColor0()', '\n#ifdef USE_FOG\nfogColor\n#else\nvec3(0.0)\n#endif\n');
}
function fxMakeSys(name, cap, add, tex) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const ia = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
  const iP = ia(3), iC = ia(4), iS = ia(4), iV = ia(3);
  geo.setAttribute('iP', iP); geo.setAttribute('iC', iC); geo.setAttribute('iS', iS); geo.setAttribute('iV', iV);
  geo.instanceCount = 0;
  const m = new THREE.ShaderMaterial({
    uniforms: Object.assign({ map: { value: tex || null }, uAdd: { value: add ? 1 : 0 } }, THREE.UniformsLib.fog),
    vertexShader: FX_VS, fragmentShader: fxFogFix(FX_FS), transparent: true, depthWrite: false, fog: true,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = add ? 6 : 5; mesh.name = 'fx-' + name;
  const F = n => new Float32Array(cap * n);
  return { name, cap, lim: cap, n: 0, cur: 0, mesh, geo, iP, iC, iS, iV, add,
    p: F(3), v: F(3), c: F(3), age: F(1), life: F(1), s0: F(1), s1: F(1), a0: F(1), rot: F(1), vr: F(1), drag: F(1), grav: F(1), kind: F(1), st: F(1), on: new Uint8Array(cap) };
}
// find a free slot (or reuse the oldest-looking one when the pool is full)
function fxSlot(S) {
  for (let k = 0; k < S.lim; k++) { const i = (S.cur + k) % S.lim; if (!S.on[i]) { S.cur = (i + 1) % S.lim; return i; } }
  const i = S.cur; S.cur = (S.cur + 1) % S.lim; return i;
}
function fxAdd(S, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, o) {
  if (!S) return -1;
  const i = fxSlot(S), i3 = i * 3;
  S.p[i3] = x; S.p[i3 + 1] = y; S.p[i3 + 2] = z; S.v[i3] = vx; S.v[i3 + 1] = vy; S.v[i3 + 2] = vz;
  S.c[i3] = r; S.c[i3 + 1] = g; S.c[i3 + 2] = b; S.a0[i] = a;
  S.age[i] = o && o.delay ? -o.delay : 0; S.life[i] = Math.max(.02, life); S.s0[i] = s0; S.s1[i] = s1;
  S.rot[i] = R() * TAU; S.vr[i] = o && o.vr !== undefined ? o.vr : rr(-1, 1);
  S.drag[i] = o && o.drag !== undefined ? o.drag : 1; S.grav[i] = o && o.grav !== undefined ? o.grav : 0;
  S.kind[i] = o && o.kind !== undefined ? o.kind : (S.name === 'glow' ? 0 : 4); S.st[i] = o && o.st || 0; S.on[i] = 1;
  return i;
}
function fxStepSys(S, dt) {
  let n = 0; const P = S.iP.array, C = S.iC.array, Z = S.iS.array, VV = S.iV.array;
  for (let i = 0; i < S.lim; i++) {
    if (!S.on[i]) continue;
    S.age[i] += dt; const age = S.age[i];
    if (age >= S.life[i]) { S.on[i] = 0; continue; }
    if (age < 0) continue;
    const i3 = i * 3, dr = Math.exp(-S.drag[i] * dt);
    S.v[i3] *= dr; S.v[i3 + 1] = S.v[i3 + 1] * dr - S.grav[i] * dt; S.v[i3 + 2] *= dr;
    S.p[i3] += S.v[i3] * dt; S.p[i3 + 1] += S.v[i3 + 1] * dt; S.p[i3 + 2] += S.v[i3 + 2] * dt;
    S.rot[i] += S.vr[i] * dt;
    const t = age / S.life[i], k = S.kind[i];
    let a = S.a0[i], sz, r = S.c[i3], g = S.c[i3 + 1], b = S.c[i3 + 2];
    if (S.name === 'glow') {
      if (k === 1) { const e = 1 - (1 - t) * (1 - t) * (1 - t); sz = lp(S.s0[i], S.s1[i], e); a *= (1 - t) * (1 - t); }
      else if (k === 3) { sz = lp(S.s0[i], S.s1[i], Math.sqrt(t)); a *= (1 - t) * (1 - t) * (1 - t); }
      else { sz = lp(S.s0[i], S.s1[i], t); a *= 1 - t * t; }
    } else if (S.name === 'fire') {
      const e = 1 - (1 - t) * (1 - t); sz = lp(S.s0[i], S.s1[i], e);
      // white-hot → base colour → deep ember
      const h = cl(1 - t * 6, 0, 1) * .4, em = cl((t - .4) / .6, 0, 1);
      r = lp(lp(r, 1, h), r * .55, em); g = lp(lp(g, .95, h), g * .25, em); b = lp(lp(b, .7, h), b * .2, em);
      a *= (1 - t) * (1 - t * .5);
    } else {
      sz = lp(S.s0[i], S.s1[i], 1 - (1 - t) * (1 - t) * .6 - .4 * (1 - t)); a *= cl(age * 5, 0, 1) * (1 - t) * (1 - t * .3);
    }
    const n3 = n * 3, n4 = n * 4;
    P[n3] = S.p[i3]; P[n3 + 1] = S.p[i3 + 1]; P[n3 + 2] = S.p[i3 + 2];
    VV[n3] = S.v[i3]; VV[n3 + 1] = S.v[i3 + 1]; VV[n3 + 2] = S.v[i3 + 2];
    C[n4] = r; C[n4 + 1] = g; C[n4 + 2] = b; C[n4 + 3] = a;
    Z[n4] = sz; Z[n4 + 1] = S.rot[i]; Z[n4 + 2] = k; Z[n4 + 3] = S.st[i];
    n++;
  }
  S.n = n; S.geo.instanceCount = n;
  if (n) { for (const at of [S.iP, S.iC, S.iS, S.iV]) { at.updateRange.offset = 0; at.updateRange.count = n * at.itemSize; at.needsUpdate = true; } }
  S.mesh.visible = n > 0;
}
/* ---------- debris: one InstancedMesh ---------- */
function fxMakeDebris(cap) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position;
  // squash and skew it into a chunky shard
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 1.25 + y * .3, y * .45, z * .8 + x * .2); }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .7, metalness: .35, flatShading: true });
  const mesh = new THREE.InstancedMesh(g, m, cap); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
  mesh.setColorAt(0, new THREE.Color(1, 1, 1)); mesh.name = 'fx-debris';
  const F = n => new Float32Array(cap * n);
  return { cap, lim: cap, cur: 0, mesh, p: F(3), v: F(3), ax: F(3), q: F(4), w: F(1), age: F(1), life: F(1), s: F(1), c: F(3), burn: F(1), on: new Uint8Array(cap), emitT: F(1) };
}
function fxStepDebris(D, dt) {
  const m = D.mesh, q = QQ, ax = V1, sc = V2, pos = V3; let n = 0; const gy = typeof groundY === 'function';
  const col = FX.col;
  for (let i = 0; i < D.lim; i++) {
    if (!D.on[i]) continue;
    D.age[i] += dt; if (D.age[i] >= D.life[i]) { D.on[i] = 0; continue; }
    const i3 = i * 3, i4 = i * 4;
    const dr = Math.exp(-.35 * dt);
    D.v[i3] *= dr; D.v[i3 + 1] = D.v[i3 + 1] * dr - 14 * dt; D.v[i3 + 2] *= dr;
    D.p[i3] += D.v[i3] * dt; D.p[i3 + 1] += D.v[i3 + 1] * dt; D.p[i3 + 2] += D.v[i3 + 2] * dt;
    if (gy) { const y0 = groundY(D.p[i3], D.p[i3 + 2]) + D.s[i] * .4; if (D.p[i3 + 1] < y0) { D.p[i3 + 1] = y0; D.v[i3 + 1] = Math.abs(D.v[i3 + 1]) * .3; D.v[i3] *= .5; D.v[i3 + 2] *= .5; D.w[i] *= .6; D.burn[i] *= .5; } }
    ax.set(D.ax[i3], D.ax[i3 + 1], D.ax[i3 + 2]); QQ2.setFromAxisAngle(ax, D.w[i] * dt);
    q.set(D.q[i4], D.q[i4 + 1], D.q[i4 + 2], D.q[i4 + 3]).premultiply(QQ2);
    D.q[i4] = q.x; D.q[i4 + 1] = q.y; D.q[i4 + 2] = q.z; D.q[i4 + 3] = q.w;
    const rem = D.life[i] - D.age[i], s = D.s[i] * cl(rem / .5, 0, 1);
    pos.set(D.p[i3], D.p[i3 + 1], D.p[i3 + 2]); sc.set(s, s, s); M4.compose(pos, q, sc);
    m.setMatrixAt(n, M4); col.setRGB(D.c[i3], D.c[i3 + 1], D.c[i3 + 2]); m.setColorAt(n, col);
    // burning pieces leave little fire + smoke trails
    if (D.burn[i] > 0) {
      D.emitT[i] -= dt;
      if (D.emitT[i] <= 0) {
        D.emitT[i] = .045 / FX.qk + R() * .03;
        const k = D.burn[i] * cl(rem / D.life[i] * 1.5, 0, 1);
        if (k > .1) {
          fxAdd(FX.sys.fire, pos.x, pos.y, pos.z, 0, 0, 0, .35 + R() * .2, s * 1.4, s * 2.6, 1, .5, .15, .8 * k, { drag: 2 });
          fxAdd(FX.sys.smoke, pos.x, pos.y, pos.z, rr(-1, 1), 1.5, rr(-1, 1), 1.1 + R() * .6, s * 1.4, s * 4.5, .18, .18, .2, .5 * k, { drag: .6, grav: -1 });
        }
      }
    }
    n++;
  }
  m.count = n; m.visible = n > 0;
  if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
/* ---------- contrail ribbons: one mesh for every trail ---------- */
const FX_TN = 96, FX_TMAX = 48;
const FX_TK = {
  vapour: { k: 0, life: 2.3, a: .42, grow: 2.6 }, color: { k: 1, life: 2.0, a: .8, grow: 1.6 }, twin: { k: 2, life: 2.0, a: .9, grow: 1.25 },
  sparkle: { k: 3, life: 1.8, a: .75, grow: 1.4 }, rainbow: { k: 4, life: 2.2, a: .85, grow: 1.5 }, vortex: { k: 0, life: 1.0, a: .5, grow: 2 },
};
const FX_TR_VS = FX_FOG_V + `
attribute vec4 aC; attribute vec3 aT;
varying vec4 vC; varying vec3 vT;
void main() { vC = aC; vT = aT; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
#ifdef USE_FOG
  vFd = -mv.z;
#endif
}`;
const FX_TR_FS = FX_FOG_PARS + `
uniform float uT;
varying vec4 vC; varying vec3 vT;
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float v = vT.y * 2.0 - 1.0, k = vT.z, a = vC.a; vec3 col = vC.rgb;
  if (k < .5) { a *= exp(-v * v * 2.6) * (1.0 - v * v); }
  else if (k < 1.5) { a *= exp(-v * v * 3.0); col = mix(col, vec3(1.0), exp(-v * v * 30.0) * .35); }
  else if (k < 2.5) { float b = abs(abs(v) - .62) / .2; a *= exp(-b * b * 2.0); col = mix(col, vec3(1.0), exp(-b * b * 9.0) * .4); }
  else if (k < 3.5) { a *= exp(-v * v * 3.0) * .55; float g = h21(vec2(floor(vT.x * 1.5), floor(v * 3.0) + floor(uT * 9.0))); if (g > .78) { a = min(1.0, a * 3.5 + .35 * vC.a); col = mix(col, vec3(1.0), .6); } }
  else { a *= exp(-v * v * 2.4); col = mix(col, vec3(1.0), exp(-v * v * 25.0) * .3); }
  float f = fxFog(); a *= 1.0 - f * .85;
#ifdef USE_FOG
  col = mix(col, fogColor, f * .6);
#endif
  if (a < .004) discard;
  gl_FragColor = vec4(col, a);
}`;
function fxMakeTrails() {
  const nv = FX_TMAX * FX_TN * 2, geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const col = new THREE.BufferAttribute(new Float32Array(nv * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const tt = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('aC', col); geo.setAttribute('aT', tt);
  const idx = new Uint16Array(FX_TMAX * (FX_TN - 1) * 6); let o = 0;
  for (let s = 0; s < FX_TMAX; s++) for (let i = 0; i < FX_TN - 1; i++) { const a = (s * FX_TN + i) * 2; idx[o++] = a; idx[o++] = a + 1; idx[o++] = a + 2; idx[o++] = a + 1; idx[o++] = a + 3; idx[o++] = a + 2; }
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setDrawRange(0, 0);
  const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 } }, THREE.UniformsLib.fog), vertexShader: FX_TR_VS, fragmentShader: FX_TR_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.name = 'fx-trails';
  const slots = [];
  for (let s = 0; s < FX_TMAX; s++) slots.push({ used: false, gen: 0, kind: 'vapour', K: FX_TK.vapour, col: new THREE.Color(1, 1, 1), w: 1, rainbow: false,
    px: new Float32Array(FX_TN), py: new Float32Array(FX_TN), pz: new Float32Array(FX_TN), tb: new Float32Array(FX_TN), gap: new Uint8Array(FX_TN), d: new Float32Array(FX_TN),
    head: 0, n: 0, lastT: 0, dying: false, pushT: 0, on: false, sparkT: 0 });
  return { mesh, geo, pos, col, tt, slots, hi: 0 };
}
function fxCol(c, out) {
  out = out || FX.col;
  if (c === undefined || c === null) return out.setRGB(1, .8, .5);
  if (c === 'rainbow') return out.setHSL(R(), 1, .6);
  if (c.isColor) return out.copy(c);
  return out.set(c);
}
function trailMake(kind, color, width) {
  if (!FX.ready) initFx();
  const T = FX.tr; let s = T.slots.findIndex(x => !x.used);
  if (s < 0) { let best = -1, bt = 1e9; T.slots.forEach((x, i) => { if (x.dying && x.pushT < bt) { bt = x.pushT; best = i; } }); s = best; }
  if (s < 0) return null;
  const S = T.slots[s]; S.used = true; S.gen++; S.kind = FX_TK[kind] ? kind : 'vapour'; S.K = FX_TK[S.kind]; S.rainbow = color === 'rainbow' || kind === 'rainbow';
  fxCol(color === 'rainbow' ? '#ffffff' : (color || '#ffffff'), S.col); S.w = width || 1; S.n = 0; S.head = 0; S.dying = false; S.pushT = FX.t; S.on = false; S.lastT = 0;
  return { s, gen: S.gen, kind: S.kind, color, width: S.w };
}
// a point every frame while flying; on=false leaves a gap (the ribbon fades out and starts again later)
function trailPush(h, p, on = true) {
  if (!h || !p || !FX.ready) return;
  let S = FX.tr.slots[h.s];
  if (S.gen !== h.gen) { const nh = trailMake(h.kind, h.color, h.width); if (!nh) return; h.s = nh.s; h.gen = nh.gen; S = FX.tr.slots[h.s]; }
  S.pushT = FX.t; S.dying = false;
  const N = FX_TN;
  const add = (x, y, z, gap) => { S.head = (S.head + 1) % N; const i = S.head; S.px[i] = x; S.py[i] = y; S.pz[i] = z; S.tb[i] = FX.t; S.gap[i] = gap ? 1 : 0; S.n = Math.min(N, S.n + 1); S.lastT = FX.t; };
  const i = S.head;
  if (!on) {
    if (S.on && S.n) { add(S.px[i], S.py[i], S.pz[i], 1); add(p.x, p.y, p.z, 1); }
    else if (S.n && S.gap[i]) { S.px[i] = p.x; S.py[i] = p.y; S.pz[i] = p.z; S.tb[i] = FX.t; }
    S.on = false; return;
  }
  if (!S.on || !S.n) { if (S.n && !S.gap[i]) add(p.x, p.y, p.z, 1); add(p.x, p.y, p.z, 1); add(p.x, p.y, p.z, 0); S.on = true; return; }
  // a new point every ~3 m or 1/30 s; otherwise the head point follows the jet so the ribbon stays smooth
  const j = (S.head - 1 + N) % N, dx = p.x - S.px[j], dy = p.y - S.py[j], dz = p.z - S.pz[j];
  if (dx * dx + dy * dy + dz * dz > 9 || FX.t - S.tb[j] > 1 / 30) add(p.x, p.y, p.z, 0);
  else { S.px[i] = p.x; S.py[i] = p.y; S.pz[i] = p.z; }
  if (S.kind === 'sparkle' && FX.sys.glow) {
    S.sparkT -= 1 / 60;
    if (S.sparkT <= 0) { S.sparkT = .03 / FX.qk; const c = S.col; fxAdd(FX.sys.glow, p.x + rr(-1, 1) * S.w, p.y + rr(-1, 1) * S.w, p.z + rr(-1, 1) * S.w, rr(-3, 3), rr(-3, 3), rr(-3, 3), .5 + R() * .5, S.w * .9, .1, lp(c.r, 1, .4), lp(c.g, 1, .4), lp(c.b, 1, .4), .9, { drag: 1.5 }); }
  }
}
function trailKill(h) { if (!h || !FX.ready) return; const S = FX.tr.slots[h.s]; if (S && S.gen === h.gen) { S.dying = true; S.on = false; } }
function fxStepTrails() {
  const T = FX.tr, cam = G.cam.position, N = FX_TN, P = T.pos.array, C = T.col.array, A = T.tt.array, tmp = FX.col2;
  let hi = 0;
  for (let s = 0; s < FX_TMAX; s++) {
    const S = T.slots[s]; if (!S.used) continue;
    // forget points older than the trail's life
    while (S.n > 0) { const o = (S.head - S.n + 1 + N) % N; if (FX.t - S.tb[o] > S.K.life) S.n--; else break; }
    if (S.dying && S.n === 0) { S.used = false; continue; }
    if (!S.dying && FX.t - S.pushT > 20) { S.dying = true; }
    hi = s + 1;
    const base = s * N * 2; let px = 0, py = 0, pz = 0, sx = 0, sy = 1, sz = 0, dist = 0;
    for (let k = 0; k < N; k++) {
      const v = (base + k * 2) * 3, c = (base + k * 2) * 4;
      if (k >= S.n) {
        // collapse unused points onto the last one (invisible, zero-area)
        for (let e = 0; e < 2; e++) { P[v + e * 3] = px; P[v + e * 3 + 1] = py; P[v + e * 3 + 2] = pz; C[c + e * 4 + 3] = 0; }
        continue;
      }
      const i = (S.head - k + N) % N, ip = (S.head - Math.max(0, k - 1) + N) % N, inx = (S.head - Math.min(S.n - 1, k + 1) + N) % N;
      const x = S.px[i], y = S.py[i], z = S.pz[i];
      if (k > 0) { const ddx = x - px, ddy = y - py, ddz = z - pz; dist += Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz); }
      px = x; py = y; pz = z;
      const tx = S.px[ip] - S.px[inx], ty = S.py[ip] - S.py[inx], tz = S.pz[ip] - S.pz[inx];
      const cx = cam.x - x, cy = cam.y - y, cz = cam.z - z, cd = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1;
      let nx = ty * cz - tz * cy, ny = tz * cx - tx * cz, nz = tx * cy - ty * cx; const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl > 1e-5) { sx = nx / nl; sy = ny / nl; sz = nz / nl; }
      const age = (FX.t - S.tb[i]) / S.K.life, hw = S.w * .5 * (1 + (S.K.grow - 1) * Math.sqrt(cl(age, 0, 1)));
      let a = S.gap[i] ? 0 : S.K.a * (1 - age) * (1 - age * .4);
      a *= cl((cd - 3) / 12, 0, 1);
      if (k === 0) a *= .4;
      let r = S.col.r, g = S.col.g, b = S.col.b;
      if (S.rainbow) { tmp.setHSL(((S.tb[i] * .55) % 1 + 1) % 1, 1, .6); r = tmp.r; g = tmp.g; b = tmp.b; }
      for (let e = 0; e < 2; e++) {
        const sg = e ? -1 : 1;
        P[v + e * 3] = x + sx * hw * sg; P[v + e * 3 + 1] = y + sy * hw * sg; P[v + e * 3 + 2] = z + sz * hw * sg;
        C[c + e * 4] = r; C[c + e * 4 + 1] = g; C[c + e * 4 + 2] = b; C[c + e * 4 + 3] = a;
        A[v + e * 3] = dist / Math.max(.3, S.w); A[v + e * 3 + 1] = e; A[v + e * 3 + 2] = S.K.k;
      }
    }
  }
  T.hi = hi;
  T.geo.setDrawRange(0, hi * (N - 1) * 6);
  if (hi) {
    for (const [at, n] of [[T.pos, 3], [T.col, 4], [T.tt, 3]]) { at.updateRange.offset = 0; at.updateRange.count = hi * N * 2 * n; at.needsUpdate = true; }
  }
  T.mesh.visible = hi > 0; T.mesh.material.uniforms.uT.value = FX.t;
}
/* ---------- public ---------- */
function initFx() {
  if (FX.ready) { fxAttach(); return; }
  FX.col = new THREE.Color(); FX.col2 = new THREE.Color(); FX.v = new THREE.Vector3(); FX.rv = new THREE.Vector3();
  FX.sys.glow = fxMakeSys('glow', FX_MAX.glow, true, null);
  FX.sys.fire = fxMakeSys('fire', FX_MAX.fire, true, puffTex());
  FX.sys.smoke = fxMakeSys('smoke', FX_MAX.smoke, false, puffTex());
  FX.deb = fxMakeDebris(FX_MAX.deb);
  FX.tr = fxMakeTrails();
  FX.ready = true; fxQuality(); fxAttach();
}
function fxAttach() {
  if (!G.scene) return;
  for (const m of [FX.sys.glow.mesh, FX.sys.fire.mesh, FX.sys.smoke.mesh, FX.deb.mesh, FX.tr.mesh]) if (m.parent !== G.scene) G.scene.add(m);
}
function fxQuality() {
  if (!FX.ready) return;
  const parts = (G.q && G.q.parts) || 450; FX.qk = cl(parts / 800, .3, 1.6);
  for (const k in FX_SHARE) { const S = FX.sys[k]; S.lim = Math.max(16, Math.min(S.cap, Math.round(parts * FX_SHARE[k]))); for (let i = S.lim; i < S.cap; i++) S.on[i] = 0; S.cur = 0; }
  FX.deb.lim = Math.max(12, Math.min(FX.deb.cap, Math.round(parts * .09))); for (let i = FX.deb.lim; i < FX.deb.cap; i++) FX.deb.on[i] = 0;
}
function stepFx(dt) {
  if (!FX.ready) return;
  FX.t += dt; fxAttach();
  fxStepSys(FX.sys.glow, dt); fxStepSys(FX.sys.fire, dt); fxStepSys(FX.sys.smoke, dt);
  fxStepDebris(FX.deb, dt); fxStepTrails();
}
// how many particles to spawn for a nominal count, scaled by quality
const fxN = n => Math.max(1, Math.round(n * FX.qk));
// random unit vector into V4
function fxRnd() { const u = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - u * u); return FX.rv.set(s * Math.cos(a), u, s * Math.sin(a)); }
// size in metres (a jet bursting ≈ 20, a dart ≈ 9); col tints the sparks and ring
function fxExplosion(p, size = 10, col) {
  if (!FX.ready) return;
  const s = Math.max(.15, size / 10), c = fxCol(col || '#ffb347', FX.col2).clone();
  fxFlash(p, 16 * s, '#fff0c0');
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .6, 8 * s, 24 * s, 1, .5, .18, .55, { kind: 3 });
  const nf = fxN(14 * Math.min(2, s + .3));
  for (let i = 0; i < nf; i++) {
    const d = fxRnd(), sp = rr(4, 16) * s, off = rr(.5, 3) * s;
    fxAdd(FX.sys.fire, p.x + d.x * off, p.y + d.y * off, p.z + d.z * off, d.x * sp, d.y * sp + 2 * s, d.z * sp, rr(.55, 1.1) * Math.sqrt(s + .2), rr(3, 5) * s, rr(8, 13) * s,
      1, rr(.4, .58), .12, .62, { drag: 2.4, grav: -2, delay: R() * .12 });
  }
  const ns = fxN(10 * Math.min(2, s + .3));
  for (let i = 0; i < ns; i++) {
    const d = fxRnd(), sp = rr(2, 8) * s, off = rr(1, 4) * s, gr = rr(.24, .36);
    fxAdd(FX.sys.smoke, p.x + d.x * off, p.y + d.y * off, p.z + d.z * off, d.x * sp, d.y * sp + 3 * s, d.z * sp, rr(2.2, 3.6) * Math.sqrt(s + .3), rr(4, 6) * s, rr(13, 20) * s,
      gr, gr * .97, gr * .95, .5, { drag: 1.3, grav: -1.5, delay: .2 + R() * .3, vr: rr(-.4, .4) });
  }
  fxBurst(p, Math.round(26 * Math.min(2, s + .3)), c, 55 * Math.sqrt(s));
  fxShockRing(p, 22 * s, c);
  if (s > .5) fxDebris(p, Math.round(6 * Math.min(2, s)), '#4a4f58', null);
}
function fxBurst(p, n = 12, col, speed = 40) {
  if (!FX.ready) return;
  const c = fxCol(col || '#ffcf6b', FX.col2), r = c.r, g = c.g, b = c.b; n = fxN(n);
  for (let i = 0; i < n; i++) {
    const d = fxRnd(), sp = speed * rr(.35, 1);
    fxAdd(FX.sys.glow, p.x, p.y, p.z, d.x * sp, d.y * sp, d.z * sp, rr(.35, .85), rr(.5, .9) * Math.max(.6, speed / 40), .1, lp(r, 1, .35), lp(g, 1, .35), lp(b, 1, .35), 1, { kind: 2, st: .045, drag: 2.2, grav: 9 });
  }
}
function fxDebris(p, n = 6, col, vel) {
  if (!FX.ready) return;
  const D = FX.deb, c = fxCol(col || '#555b66', FX.col2); n = fxN(n);
  for (let k = 0; k < n; k++) {
    let i = -1; for (let j = 0; j < D.lim; j++) { const q = (D.cur + j) % D.lim; if (!D.on[q]) { i = q; break; } }
    if (i < 0) i = D.cur; D.cur = (i + 1) % D.lim;
    const i3 = i * 3, i4 = i * 4, d = fxRnd(), sp = rr(8, 26);
    D.p[i3] = p.x + d.x; D.p[i3 + 1] = p.y + d.y; D.p[i3 + 2] = p.z + d.z;
    D.v[i3] = d.x * sp + (vel ? vel.x * .6 : 0); D.v[i3 + 1] = d.y * sp + 6 + (vel ? vel.y * .6 : 0); D.v[i3 + 2] = d.z * sp + (vel ? vel.z * .6 : 0);
    const a = fxRnd(); D.ax[i3] = a.x; D.ax[i3 + 1] = a.y; D.ax[i3 + 2] = a.z; D.w[i] = rr(3, 10);
    QQ.setFromAxisAngle(a, R() * TAU); D.q[i4] = QQ.x; D.q[i4 + 1] = QQ.y; D.q[i4 + 2] = QQ.z; D.q[i4 + 3] = QQ.w;
    D.age[i] = 0; D.life[i] = rr(2.5, 4.5); D.s[i] = rr(.5, 1.4);
    const sh = rr(.7, 1.15), hot = R() < .25;
    D.c[i3] = hot ? 1 : c.r * sh; D.c[i3 + 1] = hot ? .55 : c.g * sh; D.c[i3 + 2] = hot ? .2 : c.b * sh;
    D.burn[i] = R() < .55 ? rr(.5, 1) : 0; D.emitT[i] = R() * .05; D.on[i] = 1;
  }
}
// size in metres: roughly how big the puff grows
function fxSmoke(p, size = 4, dark) {
  if (!FX.ready) return;
  const g = dark ? rr(.14, .24) : rr(.75, .88), s = size / 4.5;
  fxAdd(FX.sys.smoke, p.x + rr(-.3, .3) * s, p.y + rr(-.3, .3) * s, p.z + rr(-.3, .3) * s, rr(-1, 1) * s, rr(.5, 2) * s, rr(-1, 1) * s, rr(1.4, 2.4) * Math.min(2, Math.sqrt(s)), 1.3 * s, rr(4, 6) * s,
    g, g, g * 1.06, dark ? .55 : .45, { drag: .8, grav: -1.2, vr: rr(-.5, .5) });
}
// size in metres: the radius of the dust cloud
function fxDust(p, size = 5) {
  if (!FX.ready) return;
  const n = fxN(7); size = size / 5;
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, sp = rr(4, 10) * size, g = rr(.62, .74);
    fxAdd(FX.sys.smoke, p.x + Math.cos(a) * size, p.y + .5 * size, p.z + Math.sin(a) * size, Math.cos(a) * sp, rr(1, 3) * size, Math.sin(a) * sp, rr(1.6, 2.8), 2 * size, rr(6, 9) * size,
      g, g * .87, g * .68, .5, { drag: 1.6, grav: -.3, vr: rr(-.3, .3) });
  }
}
function fxShockRing(p, size = 10, col) {
  if (!FX.ready) return;
  const c = fxCol(col || '#cfe8ff', FX.col2);
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .55, size * .15, size, lp(c.r, 1, .3), lp(c.g, 1, .3), lp(c.b, 1, .3), .9, { kind: 1, vr: 0, drag: 0 });
}
function fxFlash(p, size = 6, col) {
  if (!FX.ready) return;
  const c = fxCol(col || '#fff4d6', FX.col2);
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .18, size, size * 1.2, c.r, c.g, c.b, .8, { kind: 3, vr: 0, drag: 0 });
}
