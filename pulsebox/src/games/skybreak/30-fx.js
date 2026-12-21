/* ---------- 30-fx: explosions, smoke, debris, sparks, dust, splashes, shock rings, contrails, display smoke, vapour, flares ----------
   Everything is pooled and capped by G.q.parts and costs a fixed handful of draw calls:
     glow   additive camera-facing quads drawn in the shader (soft blobs, flashes, shock rings, velocity-stretched sparks)
     fire   additive puffTex quads (fireballs, burning debris)
     smoke  alpha-blended puffTex quads, lit by the sun with a fake sphere normal (smoke, dust, spray, vapour, flak puffs)
     debris one InstancedMesh of chunky low-poly pieces that tumble, fall, bounce, trail smoke and splash into the sea
     trails one ribbon mesh holding every ribbon (wingtip vapour, coloured display smoke, long high-altitude contrails)
   Particles are simulated on the CPU in flat typed arrays; living ones are packed to the front each frame.
   Smoke drifts with the wind (FX.wind). Spawns marked low priority are skipped when a pool is nearly full or far away,
   so busy fights degrade gracefully instead of recycling fresh explosions.
   fxCrafts() (run from stepFx) adds the per-aircraft realism the game does not ask for explicitly: thick contrails from every
   engine at altitude, burning wrecks, dust/spray on low passes. Wing vapour, vapour cones and heat shimmer live on the aircraft
   model itself (15-jets air mesh); its setFx calls fxVapourBoom (burner lit at speed), fxDownwash (hovering), fxFlareSalvo, fxPyro.
   One extra hemisphere light (off on Low) gives a brief warm light flash for nearby blasts. Test hook: window.SB_FX. */
const FX = { later: [], streams: [], ready: false, t: 0, sys: {}, deb: null, tr: null, qk: 1, col: null, v: null, wind: null, flash: 0, light: null, play: null, own: [], burns: [], flares: [], ctAlt: 1200, mapK: '' };
const FX_SHARE = { glow: .3, fire: .2, smoke: .42 };
const FX_MAX = { glow: 640, fire: 320, smoke: 600, deb: 140 };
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
varying vec2 vUv; varying vec4 vC; varying float vK; varying vec2 vR;
void main() {
  vUv = uv; vC = iC; vK = iS.z;
  vec4 mv = modelViewMatrix * vec4(iP, 1.0);
  vec2 c = position.xy * iS.x;
  float cs = cos(iS.y), sn = sin(iS.y); vR = vec2(cs, sn);
  if (iS.z > 1.5 && iS.z < 2.5) {
    vec2 d = (modelViewMatrix * vec4(iV, 0.0)).xy; float l = length(d);
    vec2 ax = l > 1e-4 ? d / l : vec2(1.0, 0.0);
    float st = 1.0 + l * iS.w / max(iS.x, .01);
    c = ax * position.x * iS.x * st + vec2(-ax.y, ax.x) * position.y * iS.x;
  } else {
    c = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
  }
  mv.xy += c;
  gl_Position = projectionMatrix * mv;
#ifdef USE_FOG
  vFd = -mv.z;
#endif
}`;
const FX_FS = FX_FOG_PARS + `
uniform sampler2D map; uniform float uAdd; uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uAmb;
varying vec2 vUv; varying vec4 vC; varying float vK; varying vec2 vR;
void main() {
  vec2 q = vUv * 2.0 - 1.0; float d = length(q); float a;
  vec3 col = vC.rgb;
  if (vK < .5) { a = exp(-d * d * 5.0) * (1.0 - smoothstep(.9, 1.0, d)); col = mix(col, vec3(1.0), exp(-d * d * 30.0) * .6); }
  else if (vK < 1.5) { float r = (d - .78) / .1; a = exp(-r * r) * (1.0 - smoothstep(.95, 1.0, d)); }
  else if (vK < 2.5) { a = exp(-d * d * 4.0); col = mix(col, vec3(1.0), exp(-d * d * 18.0) * .7); }
  else if (vK < 3.5) { a = exp(-d * d * 3.0); col = mix(col, vec3(1.0), exp(-d * d * 10.0)); }
  else {
    vec4 t = texture2D(map, vUv); a = t.a * 1.6;
    if (uAdd < .5) {
      /* a fake sphere normal in view space, lit by the sun: puffs get a bright side and a shadowed side */
      vec2 qv = vec2(q.x * vR.x - q.y * vR.y, q.x * vR.y + q.y * vR.x);
      vec3 n = normalize(vec3(qv * 1.1, sqrt(max(0.0, 1.0 - dot(qv, qv))) + .35));
      float l = max(0.0, dot(n, uSun)) * (.55 + t.a * .6);
      col = col * pow(uAmb + uSunC * l, vec3(.4545));   /* light in linear space, colours stay as authored */
    } else { a *= smoothstep(1.0, .55, d); }
  }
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
    uniforms: Object.assign({ map: { value: tex || null }, uAdd: { value: add ? 1 : 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunC: { value: new THREE.Color(.75, .72, .66) }, uAmb: { value: new THREE.Color(.5, .52, .56) } }, THREE.UniformsLib.fog),
    vertexShader: FX_VS, fragmentShader: fxFogFix(FX_FS), transparent: true, depthWrite: false, fog: true,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = add ? 6 : 5; mesh.name = 'fx-' + name;
  const F = n => new Float32Array(cap * n);
  return { name, cap, lim: cap, n: 0, live: 0, cur: 0, mesh, geo, iP, iC, iS, iV, add,
    p: F(3), v: F(3), c: F(3), age: F(1), life: F(1), s0: F(1), s1: F(1), a0: F(1), rot: F(1), vr: F(1), drag: F(1), grav: F(1), kind: F(1), st: F(1), wk: F(1), on: new Uint8Array(cap) };
}
// find a free slot (or reuse the oldest-looking one when the pool is full)
function fxSlot(S) {
  for (let k = 0; k < S.lim; k++) { const i = (S.cur + k) % S.lim; if (!S.on[i]) { S.cur = (i + 1) % S.lim; return i; } }
  const i = S.cur; S.cur = (S.cur + 1) % S.lim; return i;
}
// o: { delay, vr, drag, grav, kind, st, wk (0..1 how much the wind carries it; smoke defaults to 1), low (skip when busy) }
function fxAdd(S, x, y, z, vx, vy, vz, life, s0, s1, r, g, b, a, o) {
  if (!S) return -1;
  if (o && o.low && S.live > S.lim * .78) return -1;
  const i = fxSlot(S), i3 = i * 3;
  if (!S.on[i]) S.live++;
  S.p[i3] = x; S.p[i3 + 1] = y; S.p[i3 + 2] = z; S.v[i3] = vx; S.v[i3 + 1] = vy; S.v[i3 + 2] = vz;
  S.c[i3] = r; S.c[i3 + 1] = g; S.c[i3 + 2] = b; S.a0[i] = a;
  S.age[i] = o && o.delay ? -o.delay : 0; S.life[i] = Math.max(.02, life); S.s0[i] = s0; S.s1[i] = s1;
  S.rot[i] = R() * TAU; S.vr[i] = o && o.vr !== undefined ? o.vr : rr(-1, 1);
  S.drag[i] = o && o.drag !== undefined ? o.drag : 1; S.grav[i] = o && o.grav !== undefined ? o.grav : 0;
  S.kind[i] = o && o.kind !== undefined ? o.kind : (S.name === 'glow' ? 0 : 4); S.st[i] = o && o.st || 0;
  S.wk[i] = o && o.wk !== undefined ? o.wk : (S.name === 'smoke' ? 1 : 0); S.on[i] = 1;
  return i;
}
function fxStepSys(S, dt) {
  let n = 0; const P = S.iP.array, C = S.iC.array, Z = S.iS.array, VV = S.iV.array, W = FX.wind, wx = W.x * dt, wy = W.y * dt, wz = W.z * dt;
  for (let i = 0; i < S.lim; i++) {
    if (!S.on[i]) continue;
    S.age[i] += dt; const age = S.age[i];
    if (age >= S.life[i]) { S.on[i] = 0; continue; }
    if (age < 0) continue;
    const i3 = i * 3, dr = Math.exp(-S.drag[i] * dt);
    S.v[i3] *= dr; S.v[i3 + 1] = S.v[i3 + 1] * dr - S.grav[i] * dt; S.v[i3 + 2] *= dr;
    const wk = S.wk[i] * (age < 2 ? age * .5 : 1);
    S.p[i3] += S.v[i3] * dt + wx * wk; S.p[i3 + 1] += S.v[i3 + 1] * dt + wy * wk; S.p[i3 + 2] += S.v[i3 + 2] * dt + wz * wk;
    S.rot[i] += S.vr[i] * dt;
    const t = age / S.life[i], k = S.kind[i];
    let a = S.a0[i], sz, r = S.c[i3], g = S.c[i3 + 1], b = S.c[i3 + 2];
    if (S.name === 'glow') {
      if (k === 1) { const e = 1 - (1 - t) * (1 - t) * (1 - t); sz = lp(S.s0[i], S.s1[i], e); a *= (1 - t) * (1 - t); }
      else if (k === 3) { sz = lp(S.s0[i], S.s1[i], Math.sqrt(t)); a *= (1 - t) * (1 - t) * (1 - t); }
      else { sz = lp(S.s0[i], S.s1[i], t); a *= 1 - t * t; }
    } else if (S.name === 'fire') {
      const e = 1 - (1 - t) * (1 - t); sz = lp(S.s0[i], S.s1[i], e);
      // white-hot → base colour → deep ember, then gone (the smoke that follows takes over)
      const h = cl(1 - t * 5, 0, 1) * .55, em = cl((t - .3) / .55, 0, 1);
      r = lp(lp(r, 1, h), r * .5, em); g = lp(lp(g, .92, h), g * .18, em); b = lp(lp(b, .7, h), b * .1, em);
      a *= (1 - t) * (1 - t * .6);
    } else {
      // smoke: a quick puff-out, then slow growth; fades in fast and out slowly
      const e = 1 - (1 - t) * (1 - t) * (1 - t);
      sz = lp(S.s0[i], S.s1[i], e * .75 + Math.sqrt(t) * .25); a *= cl(age / Math.min(.17, S.life[i] * .2), 0, 1) * (1 - t) * (1 - t * .2);
    }
    const n3 = n * 3, n4 = n * 4;
    P[n3] = S.p[i3]; P[n3 + 1] = S.p[i3 + 1]; P[n3 + 2] = S.p[i3 + 2];
    VV[n3] = S.v[i3]; VV[n3 + 1] = S.v[i3 + 1]; VV[n3 + 2] = S.v[i3 + 2];
    C[n4] = r; C[n4 + 1] = g; C[n4 + 2] = b; C[n4 + 3] = a;
    Z[n4] = sz; Z[n4 + 1] = S.rot[i]; Z[n4 + 2] = k; Z[n4 + 3] = S.st[i];
    n++;
  }
  S.n = n; S.live = n; S.geo.instanceCount = n;
  if (n) { for (const at of [S.iP, S.iC, S.iS, S.iV]) { at.updateRange.offset = 0; at.updateRange.count = n * at.itemSize; at.needsUpdate = true; } }
  S.mesh.visible = n > 0;
}
/* ---------- debris: one InstancedMesh ---------- */
function fxMakeDebris(cap) {
  const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position;
  // squash and skew it into a chunky shard (a torn panel more than a rock)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * 1.35 + y * .3, y * .28, z * .85 + x * .25); }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .62, metalness: .45, flatShading: true });
  const mesh = new THREE.InstancedMesh(g, m, cap); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0;
  /* full-size colour buffer (setColorAt would size it from .count, which is 0 here, and every piece would draw black) */
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.name = 'fx-debris';
  const F = n => new Float32Array(cap * n);
  return { cap, lim: cap, cur: 0, mesh, p: F(3), v: F(3), ax: F(3), q: F(4), w: F(1), age: F(1), life: F(1), s: F(1), c: F(3), burn: F(1), on: new Uint8Array(cap), emitT: F(1), hz: new Uint8Array(cap) };
}
function fxWater() { return typeof WORLD !== 'undefined' && WORLD && WORLD.water !== null && WORLD.water !== undefined ? WORLD.water : null; }
function fxStepDebris(D, dt) {
  const m = D.mesh, q = QQ, ax = V1, sc = V2, pos = V3; let n = 0; const gy = typeof groundY === 'function', wl = fxWater();
  const col = FX.col;
  for (let i = 0; i < D.lim; i++) {
    if (!D.on[i]) continue;
    D.age[i] += dt; if (D.age[i] >= D.life[i]) { D.on[i] = 0; continue; }
    const i3 = i * 3, i4 = i * 4;
    const dr = Math.exp(-.3 * dt);
    D.v[i3] *= dr; D.v[i3 + 1] = D.v[i3 + 1] * dr - 9.8 * dt; D.v[i3 + 2] *= dr;
    D.p[i3] += D.v[i3] * dt; D.p[i3 + 1] += D.v[i3 + 1] * dt; D.p[i3 + 2] += D.v[i3 + 2] * dt;
    if (gy) {
      const g0 = groundY(D.p[i3], D.p[i3 + 2]), y0 = g0 + D.s[i] * .3;
      if (D.p[i3 + 1] < y0) {
        // into the sea: a splash and the piece sinks; on land it bounces and smoulders
        if (wl !== null && g0 <= wl + .6) { if (D.v[i3 + 1] < -4) fxSplash(V4.set(D.p[i3], wl, D.p[i3 + 2]), D.s[i] * 2.2, true); D.on[i] = 0; continue; }
        D.p[i3 + 1] = y0; if (D.v[i3 + 1] < -6 && D.s[i] > .7) fxDust(V4.set(D.p[i3], g0, D.p[i3 + 2]), 2 + D.s[i] * 2, true);
        D.hz[i] = 0; D.v[i3 + 1] = Math.abs(D.v[i3 + 1]) * .28; D.v[i3] *= .45; D.v[i3 + 2] *= .45; D.w[i] *= .5; D.burn[i] *= .6;
      }
    }
    ax.set(D.ax[i3], D.ax[i3 + 1], D.ax[i3 + 2]); QQ2.setFromAxisAngle(ax, D.w[i] * dt);
    q.set(D.q[i4], D.q[i4 + 1], D.q[i4 + 2], D.q[i4 + 3]).premultiply(QQ2);
    D.q[i4] = q.x; D.q[i4 + 1] = q.y; D.q[i4 + 2] = q.z; D.q[i4 + 3] = q.w;
    const rem = D.life[i] - D.age[i], s = D.s[i] * cl(rem / .5, 0, 1);
    pos.set(D.p[i3], D.p[i3 + 1], D.p[i3 + 2]); sc.set(s, s, s); M4.compose(pos, q, sc);
    // hot pieces cool from orange to char
    const heat = D.burn[i] > 0 ? cl(1 - D.age[i] * .8, 0, 1) * .6 : 0;
    m.setMatrixAt(n, M4); col.setRGB(lp(D.c[i3], 1.6, heat), lp(D.c[i3 + 1], .55, heat), lp(D.c[i3 + 2], .15, heat)); m.setColorAt(n, col);
    // burning pieces leave a flame and a long dark smoke trail
    if (D.burn[i] > 0) {
      D.emitT[i] -= dt;
      if (D.emitT[i] <= 0) {
        D.emitT[i] = .05 / FX.qk + R() * .03;
        const k = D.burn[i] * cl(rem / D.life[i] * 1.5, 0, 1);
        if (k > .1) {
          fxAdd(FX.sys.fire, pos.x, pos.y, pos.z, 0, 0, 0, .28 + R() * .18, s * 1.6, s * 2.8, 1, .48, .14, .85 * k, { drag: 2 });
          const gr = rr(.15, .24);
          fxAdd(FX.sys.smoke, pos.x, pos.y, pos.z, rr(-1, 1), 1, rr(-1, 1), rr(1.8, 2.8), s * 1.6, s * 6.5, gr, gr, gr * 1.05, .62 * k, { drag: .7, grav: -.8, vr: rr(-.3, .3), low: 1 });
        }
      }
    }
    n++;
  }
  m.count = n; m.visible = n > 0;
  if (n) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}
/* ---------- ribbons: one mesh for every trail ----------
   per kind: k shader look, life (s), a alpha, grow (width multiplier at the end of its life), gap (s between stored points),
   fade (s to fade in at the head; real contrails form a little behind the engines) */
const FX_TN = 96, FX_TMAX = 80;
const FX_TK = {
  vapour: { k: 0, life: 1.6, a: .34, grow: 2.4, gap: 1 / 30 }, color: { k: 1, life: 2.0, a: .8, grow: 1.6, gap: 1 / 30 }, twin: { k: 2, life: 4.2, a: .85, grow: 4, gap: 1 / 20, wide: 3 },
  sparkle: { k: 3, life: 1.8, a: .75, grow: 1.4, gap: 1 / 30 }, rainbow: { k: 4, life: 2.2, a: .85, grow: 1.5, gap: 1 / 30 }, vortex: { k: 0, life: 1.0, a: .5, grow: 2, gap: 1 / 30 },
  contrail: { k: 5, life: 13, a: .8, grow: 9, gap: .11, fade: .3 },
  smoke: { k: 6, life: 4.5, a: .82, grow: 5, gap: 1 / 20, wide: 2.2 }, team: { k: 6, life: 4.5, a: .82, grow: 5, gap: 1 / 20, wide: 2.2 },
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
uniform float uT; uniform vec3 uSunC;
varying vec4 vC; varying vec3 vT;
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  float v = vT.y * 2.0 - 1.0, k = vT.z, a = vC.a; vec3 col = vC.rgb;
  if (k < .5) { a *= exp(-v * v * 2.6) * (1.0 - v * v); }
  else if (k < 1.5) { a *= exp(-v * v * 3.0); col = mix(col, vec3(1.0), exp(-v * v * 30.0) * .35); }
  else if (k < 2.5) {
    /* tricolour display smoke: red, white and the trail colour side by side, billowing */
    float br = .7 + .3 * sin(vT.x * 1.3 + v * 3.0) * sin(vT.x * .51 - 2.0);
    a *= exp(-v * v * 1.6) * (1.0 - v * v) * br;
    col = v < -.33 ? vec3(.85, .2, .16) : v < .33 ? vec3(.97) : col;
    col *= uSunC * .75 + .3;
  }
  else if (k < 3.5) { a *= exp(-v * v * 3.0) * .55; float g = h21(vec2(floor(vT.x * 1.5), floor(v * 3.0) + floor(uT * 9.0))); if (g > .78) { a = min(1.0, a * 3.5 + .35 * vC.a); col = mix(col, vec3(1.0), .6); } }
  else if (k < 4.5) { a *= exp(-v * v * 2.4); col = mix(col, vec3(1.0), exp(-v * v * 25.0) * .3); }
  else if (k > 5.5) {
    /* display smoke: thick, lumpy, lit by the sun; it spreads and thins out downstream */
    float br = .62 + .38 * sin(vT.x * 1.1 + v * 2.5) * sin(vT.x * .43 + 1.7) + .12 * sin(vT.x * 3.7 - v * 5.0);
    a *= exp(-v * v * 1.8) * (1.0 - v * v) * br;
    col = col * (uSunC * (.7 + .25 * v) + .32);
  } else {
    /* contrail: soft billowy edges that break up as it spreads, sunlit on one side */
    float br = .75 + .25 * sin(vT.x * .9 + v * 2.0) * sin(vT.x * .37 - 1.3);
    a *= exp(-v * v * 2.2) * (1.0 - v * v) * br;
    col = col * (uSunC * (.8 + .25 * v) + .25);
  }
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
  const m = new THREE.ShaderMaterial({ uniforms: Object.assign({ uT: { value: 0 }, uSunC: { value: new THREE.Color(1, 1, 1) } }, THREE.UniformsLib.fog), vertexShader: FX_TR_VS, fragmentShader: FX_TR_FS,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.name = 'fx-trails';
  const slots = [];
  for (let s = 0; s < FX_TMAX; s++) slots.push({ used: false, gen: 0, kind: 'vapour', K: FX_TK.vapour, col: new THREE.Color(1, 1, 1), w: 1, rainbow: false,
    px: new Float32Array(FX_TN), py: new Float32Array(FX_TN), pz: new Float32Array(FX_TN), tb: new Float32Array(FX_TN), gap: new Uint8Array(FX_TN), d: new Float32Array(FX_TN),
    head: 0, n: 0, lastT: 0, dying: false, pushT: 0, on: false, sparkT: 0, onT: 0 });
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
  const S = T.slots[s]; S.used = true; S.gen++; S.kind = FX_TK[kind] ? kind : 'vapour'; S.K = FX_TK[S.kind]; S.rainbow = color === 'rainbow' || kind === 'rainbow'; S.team = kind === 'team' || color === 'team';
  fxCol(color === 'rainbow' || color === 'team' ? '#ffffff' : (color || '#ffffff'), S.col); S.w = Math.max(width || 1, S.K.wide || 0); S.n = 0; S.head = 0; S.dying = false; S.pushT = FX.t; S.on = false; S.lastT = 0; S.onT = FX.t;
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
  if (!S.on || !S.n) { if (S.n && !S.gap[i]) add(p.x, p.y, p.z, 1); add(p.x, p.y, p.z, 1); add(p.x, p.y, p.z, 0); S.on = true; S.onT = FX.t; return; }
  // a new point every ~3 m (short trails) or every K.gap seconds; otherwise the head point follows the jet so the ribbon stays smooth
  const j = (S.head - 1 + N) % N, dx = p.x - S.px[j], dy = p.y - S.py[j], dz = p.z - S.pz[j];
  if ((S.K.gap < .05 && dx * dx + dy * dy + dz * dz > 9) || FX.t - S.tb[j] > S.K.gap) add(p.x, p.y, p.z, 0);
  else { S.px[i] = p.x; S.py[i] = p.y; S.pz[i] = p.z; S.tb[i] = FX.t; }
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
    const base = s * N * 2, K = S.K, fade = K.fade || 0; let px = 0, py = 0, pz = 0, sx = 0, sy = 1, sz = 0, dist = 0;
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
      const ageS = FX.t - S.tb[i], age = ageS / K.life, hw = S.w * .5 * (1 + (K.grow - 1) * Math.sqrt(cl(age, 0, 1)));
      let a = S.gap[i] ? 0 : K.a * (1 - age) * (1 - age * .4);
      a *= cl((cd - 3) / 12, 0, 1);
      if (fade) a *= cl(ageS / fade, 0, 1) * cl((S.tb[i] - S.onT) / .6, 0, 1); else if (k === 0) a *= .4;
      let r = S.col.r, g = S.col.g, b = S.col.b;
      if (S.rainbow) { tmp.setHSL(((S.tb[i] * .55) % 1 + 1) % 1, 1, .6); r = tmp.r; g = tmp.g; b = tmp.b; }
      else if (S.team) { const tc = FX_TEAM[Math.floor(S.tb[i] * .7) % 3]; r = tc[0]; g = tc[1]; b = tc[2]; }
      for (let e = 0; e < 2; e++) {
        const sg = e ? -1 : 1;
        P[v + e * 3] = x + sx * hw * sg; P[v + e * 3 + 1] = y + sy * hw * sg; P[v + e * 3 + 2] = z + sz * hw * sg;
        C[c + e * 4] = r; C[c + e * 4 + 1] = g; C[c + e * 4 + 2] = b; C[c + e * 4 + 3] = a;
        A[v + e * 3] = dist / Math.max(.3, S.w); A[v + e * 3 + 1] = e; A[v + e * 3 + 2] = K.k;
      }
      // old contrail points drift with the wind
      if (fade) { const w = FX.wind, d = FX.dt * .6; S.px[i] += w.x * d; S.py[i] += w.y * d; S.pz[i] += w.z * d; }
    }
  }
  T.hi = hi;
  T.geo.setDrawRange(0, hi * (N - 1) * 6);
  if (hi) {
    for (const [at, n] of [[T.pos, 3], [T.col, 4], [T.tt, 3]]) { at.updateRange.offset = 0; at.updateRange.count = hi * N * 2 * n; at.needsUpdate = true; }
  }
  T.mesh.visible = hi > 0; T.mesh.material.uniforms.uT.value = FX.t;
}
// display-team smoke colours (linear): red, white, blue
const FX_TEAM = [[.69, .04, .025], [.9, .91, .93], [.025, .07, .48]];
/* ---------- public ---------- */
function initFx() {
  if (FX.ready) { fxAttach(); return; }
  FX.col = new THREE.Color(); FX.col2 = new THREE.Color(); FX.v = new THREE.Vector3(); FX.rv = new THREE.Vector3(); FX.wind = new THREE.Vector3(); FX.v2 = new THREE.Vector3(); FX.v3 = new THREE.Vector3(); FX.dt = 1 / 60;
  FX.sys.glow = fxMakeSys('glow', FX_MAX.glow, true, null);
  FX.sys.fire = fxMakeSys('fire', FX_MAX.fire, true, puffTex());
  FX.sys.smoke = fxMakeSys('smoke', FX_MAX.smoke, false, puffTex());
  FX.deb = fxMakeDebris(FX_MAX.deb);
  FX.tr = fxMakeTrails();
  // a warm fill light for blast flashes: a hemisphere light costs a few shader instructions and no shadows
  FX.light = new THREE.HemisphereLight(0xffb066, 0xff7a30, 0); FX.light.name = 'fx-flash';
  FX.ready = true; fxQuality(); fxAttach();
  if (typeof window !== 'undefined') window.SB_FX = { FX, fxExplosion, fxBigBoom, fxSurfaceImpact, fxFlak, fxSplash, fxSmoke, fxDust, fxDebris, fxBurst, fxShockRing, fxFlash, fxVapourBoom, fxDownwash, fxFlareSalvo, fxPyro, trailMake, trailPush, trailKill, makeJet, disposeJet, jetThumb, kill: (v, by) => typeof killCraft === 'function' && killCraft(v, by || null, 'gun') };
}
function fxAttach() {
  if (!G.scene) return;
  for (const m of [FX.sys.glow.mesh, FX.sys.fire.mesh, FX.sys.smoke.mesh, FX.deb.mesh, FX.tr.mesh, FX.light]) if (m.parent !== G.scene) G.scene.add(m);
}
function fxQuality() {
  if (!FX.ready) return;
  const parts = (G.q && G.q.parts) || 450; FX.qk = cl(parts / 800, .3, 1.6);
  for (const k in FX_SHARE) { const S = FX.sys[k]; S.lim = Math.max(16, Math.min(S.cap, Math.round(parts * FX_SHARE[k]))); for (let i = S.lim; i < S.cap; i++) S.on[i] = 0; S.cur = 0; }
  FX.deb.lim = Math.max(12, Math.min(FX.deb.cap, Math.round(parts * .09))); for (let i = FX.deb.lim; i < FX.deb.cap; i++) FX.deb.on[i] = 0;
  // the blast light is off on Low (one less light in every lit shader)
  FX.lowQ = !G.q || G.q === QUALITY.low; FX.light.visible = !FX.lowQ; FX.light.intensity = 0;
}
// per world: base wind (seeded), the altitude where contrails form, ground kind for low-pass dust
function fxWorld() {
  const W = typeof WORLD !== 'undefined' ? WORLD : null; FX.world = W; FX.burns.length = 0;
  if (!W) return;
  const r = rng((W.seed || 1) * 7 + 3), a = r.r(0, TAU), wx = String(W.weather || ''), sp = /storm|sand|blizzard/.test(wx) ? 9 : /rain|snow|cloud/.test(wx) ? 5 : 3;
  FX.baseWind = [Math.cos(a) * sp, Math.sin(a) * sp];
  const id = String(W.id || ''), mp = W.map || {};
  FX.ctAlt = Math.max(800, (W.ceil || 3200) * (/frozen|arctic|snow|ice|norw|alp|polar|fjord/.test(id) ? .28 : .38));
  FX.mapK = /desert|sand|afric|dune|mesa/.test(id) ? 'sand' : /frozen|snow|arctic|ice|norw|winter|alps|fjord/.test(id) ? 'snow' : /volcan|ash/.test(id) ? 'ash' : 'dirt';
  if (mp.ground) FX.mapK = mp.ground;
}
function stepFx(dt) {
  if (!FX.ready) return;
  FX.t += dt; FX.dt = dt; fxAttach();
  if (FX.later.length) { for (let i = FX.later.length - 1; i >= 0; i--) { const L = FX.later[i]; if ((L.t -= dt) <= 0) { FX.later.splice(i, 1); try { L.f(); } catch (e) { console.error(e); } } } }
  const W = typeof WORLD !== 'undefined' ? WORLD : null;
  if (W !== FX.world) fxWorld();
  // wind: the world's gusts plus a steady seeded breeze
  const bw = FX.baseWind || [2, 1]; FX.wind.set(bw[0], .4, bw[1]);
  if (W && typeof windAt === 'function') { const w = windAt(G.cam.position); if (w) FX.wind.add(w); }
  fxLights(dt);
  fxCrafts(dt); fxStepBurns(dt); fxStepFlares(dt);
  fxStepSys(FX.sys.glow, dt); fxStepSys(FX.sys.fire, dt); fxStepSys(FX.sys.smoke, dt);
  fxStepDebris(FX.deb, dt); fxStepTrails(); if (FX.streams.length) fxStepStreams(dt);
}
// sun direction/colour into the smoke and contrail shaders; the blast light decays
function fxLights(dt) {
  const u = FX.sys.smoke.mesh.material.uniforms, sd = G.sunDir;
  if (sd) { u.uSun.value.copy(sd).transformDirection(G.cam.matrixWorldInverse); }
  else u.uSun.value.set(0, 1, 0).transformDirection(G.cam.matrixWorldInverse);
  if (G.sun) {
    const k = cl(G.sun.intensity / 1.6, .15, 1.2); u.uSunC.value.copy(G.sun.color).multiplyScalar(.62 * k);
    FX.tr.mesh.material.uniforms.uSunC.value.copy(G.sun.color).multiplyScalar(.5 + .5 * k);
  }
  if (G.hemi) { u.uAmb.value.copy(G.hemi.color).multiplyScalar(cl(G.hemi.intensity, .05, 1.2) * .6 + .25); }
  FX.flash = Math.max(0, FX.flash * Math.exp(-dt * 9) - dt * .05);
  if (FX.light) FX.light.intensity = FX.lowQ ? 0 : Math.min(2.2, FX.flash);
}
// a flash of warm light scaled by size and distance to the camera
function fxLightFlash(p, size) {
  if (!G.cam) return; const d = G.cam.position.distanceTo(p);
  FX.flash = Math.min(2.5, FX.flash + size * .09 / (1 + (d / (60 + size * 6)) ** 2));
}
// how many particles to spawn for a nominal count, scaled by quality
const fxN = n => Math.max(1, Math.round(n * FX.qk));
// random unit vector into V4
function fxRnd() { const u = R() * 2 - 1, a = R() * TAU, s = Math.sqrt(1 - u * u); return FX.rv.set(s * Math.cos(a), u, s * Math.sin(a)); }
function fxCamD2(p) { const c = G.cam.position, x = p.x - c.x, y = p.y - c.y, z = p.z - c.z; return x * x + y * y + z * z; }
// size in metres (a jet bursting ≈ 20, a dart ≈ 9); col tints the sparks
function fxExplosion(p, size = 10, col) {
  if (!FX.ready) return;
  const s = Math.max(.15, size / 10), m = Math.min(2.2, s + .3), c = fxCol(col || '#ffb347', FX.col2).clone();
  const far = fxCamD2(p) > 2.5e7;
  // the blast: a white-hot flash, a hot core and a quick ring of light
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .14, 14 * s, 30 * s, 1, .93, .78, 1, { kind: 3, vr: 0, drag: 0 });
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .5, 9 * s, 18 * s, 1, .52, .16, .75, { kind: 3 });
  fxLightFlash(p, size);
  // fireball: puffs thrown out fast that stop quickly, white-hot to orange to ember in under a second
  const nf = fxN(15 * m);
  for (let i = 0; i < nf; i++) {
    const d = fxRnd(), sp = rr(5, 20) * s, off = rr(.3, 2.5) * s;
    fxAdd(FX.sys.fire, p.x + d.x * off, p.y + d.y * off, p.z + d.z * off, d.x * sp, d.y * sp + 2 * s, d.z * sp, rr(.4, .9) * Math.sqrt(s + .2), rr(3, 5) * s, rr(7, 12) * s,
      1, rr(.38, .55), .1, .75, { drag: 3.2, grav: -3, delay: R() * .1 });
  }
  // then rolling black smoke where the fire was: it rises, billows out and drifts downwind for several seconds
  if (!far) {
    const ns = fxN(11 * m);
    for (let i = 0; i < ns; i++) {
      const d = fxRnd(), sp = rr(3, 11) * s, off = rr(.5, 3) * s, gr = rr(.17, .27) + (i % 4 === 0 ? .1 : 0);
      fxAdd(FX.sys.smoke, p.x + d.x * off, p.y + d.y * off, p.z + d.z * off, d.x * sp, d.y * sp + 2.5 * s, d.z * sp, rr(3.5, 6) * Math.sqrt(s + .3), rr(4, 6) * s, rr(15, 24) * s,
        gr * 1.06, gr, gr * .9, .8, { drag: 1.4, grav: -1.6, delay: .1 + R() * .3, vr: rr(-.25, .25) });
    }
  } else fxAdd(FX.sys.smoke, p.x, p.y, p.z, 0, 3, 0, 4, 6 * s, 22 * s, .2, .2, .2, .8, { drag: 1, delay: .15 });
  // secondary pops in big blasts
  if (s > 1.2 && !far) for (let i = 0; i < 3; i++) { const d = fxRnd(), off = rr(3, 7) * s; fxAdd(FX.sys.fire, p.x + d.x * off, p.y + d.y * off, p.z + d.z * off, 0, 3, 0, .45, 2 * s, 6 * s, 1, .5, .12, .8, { drag: 2, delay: .15 + R() * .35 }); }
  // sparks and hot fragments
  FX.col.setRGB(1, .62, .25).lerp(c, .35);
  fxBurst(p, Math.round(26 * m), FX.col, 60 * Math.sqrt(s));
  // a faint condensation shock ring
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .35, size * .3, size * 2.2, 1, .97, .92, .28, { kind: 1, vr: 0, drag: 0 });
  if (s > .5 && !far) fxDebris(p, Math.round(5 * Math.min(2, s)), '#3c4046', null);
  // close to the surface: a splash on the sea or a ring of dust on land
  if (typeof groundY === 'function' && typeof WORLD !== 'undefined' && WORLD) {
    const gy = groundY(p.x, p.z), h = p.y - gy, wl = fxWater();
    if (h < size * 1.4) {
      if (wl !== null && gy <= wl + .6) fxSplash(V4.set(p.x, wl, p.z), size * .9);
      else { fxDust(V4.set(p.x, gy, p.z), size * 1.3); if (h < 8 && FX.burns.length < 5) FX.burns.push({ x: p.x, y: gy + 1, z: p.z, t: 0, life: rr(10, 18), s: Math.min(2, s), e: 0 }); }
    }
  }
}
/* fxBigBoom(p, vel, col, size): an aircraft blowing apart, staged over ~3 s. size 26 = a fighter (fireball ~150 m across).
   1 a blinding flash that lights the area  2 a cluster of fireballs blooming out from the centre  3 two shock rings
   4 sparks  5 burning wreckage: comets of fire and smoke that arc out and fall (FX.streams) plus big flying parts that can
   hit aircraft (hz)  6 secondary blasts along the old flight path  7 a rising smoke column that spreads into a mushroom cap.
   Everything reuses the pooled particles (nothing to download) and scales with the graphics quality. */
function fxBigBoom(p, vel, col, size = 26) {
  if (!FX.ready || !p) return;
  const c = p.clone(), v = vel ? vel.clone().multiplyScalar(.35) : new THREE.Vector3(), S = size * 10, k = S / 150;
  // 1 flash
  fxAdd(FX.sys.glow, c.x, c.y, c.z, 0, 0, 0, .18, S * .4, S * 1.2, 1, .95, .85, 1, { kind: 3, vr: 0, drag: 0 });
  fxAdd(FX.sys.glow, c.x, c.y, c.z, 0, 0, 0, 1.4, S * .35, S * 1.1, 1, .55, .18, .85, { kind: 3, vr: 0, drag: 0 });
  fxLightFlash(c, S * 1.4);
  // 2 fireballs: a big core, then five more blooming around it
  fxExplosion(c, S * .5, '#ffb347');
  for (let i = 0; i < 5; i++) { const d = fxRnd(), at = c.clone().addScaledVector(d, S * rr(.15, .3)); FX.later.push({ t: .04 + i * .06, f: () => fxExplosion(at, S * rr(.22, .32), '#ff9a3c') }); }
  // an expanding shell of fire puffs
  const nf = fxN(40);
  for (let i = 0; i < nf; i++) { const d = fxRnd(), sp = S * rr(.45, .85); fxAdd(FX.sys.fire, c.x, c.y, c.z, d.x * sp + v.x, d.y * sp + v.y, d.z * sp + v.z, rr(1, 1.7), S * .07, S * rr(.16, .24), 1, rr(.5, .68), .16, .9, { drag: 2.4, grav: -2.5, delay: R() * .12 }); }
  // 3 a faint condensation flash from the blast wave (real ones are only visible in humid air)
  fxAdd(FX.sys.glow, c.x, c.y, c.z, 0, 0, 0, .35, S * .3, S * 2.2, 1, 1, 1, .16, { kind: 1, vr: 0, drag: 0 });
  // 4 sparks
  FX.col.setRGB(1, .72, .32); fxBurst(c, 60, FX.col, 60 + S * .9);
  FX.later.push({ t: .2, f: () => { FX.col.setRGB(1, .6, .25); fxBurst(c, 30, FX.col, 40 + S * .6); } });
  // 5 burning wreckage
  fxDebris(c, 14, col || '#7a8088', v, { speed: 3.2, big: 2.2, hz: 1 });
  fxDebris(c, 10, '#2b2d30', v, { speed: 2.4, big: 1.5, hz: 1 });
  const ns = Math.max(3, fxN(8));
  for (let i = 0; i < ns; i++) { const d = fxRnd(); d.y = Math.abs(d.y) * .8 + .2; d.normalize(); const sp = rr(45, 90) * Math.sqrt(k + .2); FX.streams.push({ p: c.clone(), v: d.multiplyScalar(sp).add(v), t: 0, life: rr(1.6, 2.8), e: 0, s: S * rr(.035, .05) }); }
  // 6 secondary blasts along the old flight path
  for (let i = 1; i <= 2; i++) { const t = .3 + i * .25 + R() * .1, at = c.clone().addScaledVector(v, t).add(V4.set(rr(-1, 1), rr(-.5, 1), rr(-1, 1)).multiplyScalar(S * .3)); FX.later.push({ t, f: () => { fxExplosion(at, S * rr(.12, .18), '#ff8f3a'); fxLightFlash(at, S * .3); } }); }
  /* glowing fireball cores (additive), added last so the spark showers never recycle their slots: white-hot, then
     orange, then a deep red-orange glow that lingers */
  fxAdd(FX.sys.glow, c.x, c.y, c.z, 0, 0, 0, .55, S * .12, S * .5, 1, .9, .62, 1, { kind: 3, vr: 0, drag: 0 });
  fxAdd(FX.sys.glow, c.x, c.y, c.z, 0, 0, 0, 1.3, S * .2, S * .7, 1, .58, .16, .95, { kind: 3, vr: 0, drag: 0, delay: .05 });
  fxAdd(FX.sys.glow, c.x, c.y + S * .05, c.z, 0, 2, 0, 2.2, S * .3, S * .8, 1, .35, .08, .6, { kind: 3, vr: 0, drag: 0, delay: .2 });
  /* 7 the smoke: the fireball rolls into a thick, oily black cloud lit orange from inside at first, which billows out,
     rises a little and drifts downwind for ~10 s (no tall column: a jet is not a bomb) */
  for (let i = 0; i < fxN(12); i++) { const d = fxRnd(), off = S * rr(.05, .3), t = .25 + R() * .5; FX.later.push({ t, f: () => { const g = rr(.1, .17), hot = R() < .35; fxAdd(FX.sys.smoke, c.x + d.x * off + v.x * t, c.y + d.y * off * .6 + v.y * t, c.z + d.z * off + v.z * t, d.x * S * .04, 2 + S * .015, d.z * S * .04, rr(8, 12), S * rr(.18, .26), S * rr(.42, .6), hot ? g * 1.9 : g, hot ? g * 1.15 : g * .97, g * .9, .85, { drag: .9, grav: -.35, vr: rr(-.15, .15) }); } }); }
}
/* a falling wreck: burning fuel and thick smoke streaming behind it */
function fxWreckTrail(p, size = 10) {
  if (!FX.ready) return;
  const s = size / 10;
  fxAdd(FX.sys.fire, p.x + rr(-1, 1) * s, p.y + rr(-1, 1) * s, p.z + rr(-1, 1) * s, 0, 1, 0, rr(.35, .6), 3 * s, 7 * s, 1, rr(.42, .55), .12, .9, { drag: 1, low: 1 });
  const g = rr(.1, .16);
  if ((FX.wtk = (FX.wtk || 0) + 1) % 2 === 0) fxAdd(FX.sys.smoke, p.x, p.y, p.z, rr(-1, 1), 1.5, rr(-1, 1), rr(3, 4.5), 5 * s, rr(16, 22) * s, g, g * .97, g * .93, .8, { drag: .8, grav: -.5, vr: rr(-.2, .2), low: 1 }); /* every other call, short-lived and skipped when the pool is busy: a long trail must not crowd out the splash it ends in */
}
/* fxSurfaceImpact(p, size, water): an aircraft (or its wreck) hitting the surface at speed.
   Water: a tall white column of spray, a wide crown, a ring on the surface, steam, then the fuel goes up in a fireball
   sitting on the water and a burning slick smokes for a while. Land: a fireball, a ring of dust and dirt thrown up,
   bouncing parts and a burning crash site. */
function fxSurfaceImpact(p, size = 30, water = null) {
  if (!FX.ready || !p) return;
  const s = size / 30;
  if (water !== null) {
    const at = new THREE.Vector3(p.x, water, p.z);
    fxSplash(at, 22 * s);
    FX.later.push({ t: .12, f: () => fxSplash(at, 15 * s) });
    // the main plume: a tall white column of water thrown straight up, falling back as spray
    for (let i = 0; i < fxN(26); i++) { const a = R() * TAU, r = rr(0, 6) * s, up = rr(50, 95) * Math.sqrt(s), g = rr(.95, 1); fxAdd(FX.sys.smoke, at.x + Math.cos(a) * r, at.y + 1, at.z + Math.sin(a) * r, Math.cos(a) * rr(1, 6) * s, up, Math.sin(a) * rr(1, 6) * s, rr(4.5, 6), 8 * s, rr(24, 34) * s, g, g, g * 1.02, .95, { drag: .15, grav: 15, vr: rr(-.3, .3), delay: R() * .08 }); }
    // a second, wider crown of spray
    for (let i = 0; i < fxN(18); i++) { const a = R() * TAU, out = rr(16, 34) * s, up = rr(22, 40) * Math.sqrt(s), g = rr(.92, 1); fxAdd(FX.sys.smoke, at.x + Math.cos(a) * 4 * s, at.y + .5, at.z + Math.sin(a) * 4 * s, Math.cos(a) * out, up, Math.sin(a) * out, rr(3, 4.2), 6 * s, rr(18, 26) * s, g, g, g, .9, { drag: .3, grav: 14, vr: rr(-.3, .3) }); }
    fxAdd(FX.sys.glow, at.x, at.y + .3, at.z, 0, 0, 0, 1.4, 6 * s, 90 * s, .9, .95, 1, .4, { kind: 1, vr: 0, drag: 0 });
    // the fuel explodes on the surface a moment later, under the falling spray, then steam and a smoking slick
    FX.later.push({ t: .18, f: () => { fxExplosion(new THREE.Vector3(at.x, at.y + 6 * s, at.z), 34 * s, '#ffa040'); fxLightFlash(at, 60 * s); if (typeof SFX === 'function') SFX('bigExplode', { pos: at }); } });
    for (let i = 0; i < 6; i++) FX.later.push({ t: .5 + i * .2, f: () => fxAdd(FX.sys.smoke, at.x + rr(-8, 8) * s, at.y + 3, at.z + rr(-8, 8) * s, rr(-1, 1), 3, rr(-1, 1), rr(4, 6), 8 * s, 30 * s, .9, .91, .93, .5, { drag: .8, grav: -.8 }) });
    if (FX.burns.length < 6) FX.burns.push({ x: at.x, y: at.y + .5, z: at.z, t: 0, life: rr(10, 16), s: Math.min(2, s * 1.4), e: 0 });
    if (typeof SFX === 'function') SFX('splash', { pos: at, vol: 1 });
  } else {
    fxExplosion(p, 40 * s, '#ffa040'); fxLightFlash(p, 70 * s);
    fxDust(p, 45 * s); FX.later.push({ t: .2, f: () => fxDust(p, 30 * s) });
    fxDebris(p, 10, '#2b2d30', new THREE.Vector3(0, 14, 0), { speed: 1.6, big: 1.4 });
    if (FX.burns.length < 6) FX.burns.push({ x: p.x, y: p.y + 1, z: p.z, t: 0, life: rr(12, 20), s: Math.min(2.2, s * 1.6), e: 0 });
    if (typeof SFX === 'function') SFX('bigExplode', { pos: p });
  }
}
/* burning wreckage comets: fall under gravity, shedding fire and smoke puffs */
function fxStepStreams(dt) {
  const L = FX.streams;
  for (let i = L.length - 1; i >= 0; i--) {
    const q = L[i]; q.t += dt; if (q.t > q.life) { L.splice(i, 1); continue; }
    q.v.y -= 9.8 * dt; q.v.multiplyScalar(Math.exp(-.5 * dt)); q.p.addScaledVector(q.v, dt);
    if (typeof groundY === 'function' && q.p.y < groundY(q.p.x, q.p.z)) { fxDust(q.p, q.s * 2, true); L.splice(i, 1); continue; }
    q.e -= dt; if (q.e > 0) continue; q.e = .05;
    const f = 1 - q.t / q.life;
    fxAdd(FX.sys.fire, q.p.x, q.p.y, q.p.z, 0, 1, 0, .45, q.s * f, q.s * 1.8 * f, 1, .5, .14, .9, { drag: 1, low: 1 });
    fxAdd(FX.sys.smoke, q.p.x, q.p.y, q.p.z, 0, 1.2, 0, rr(2.5, 4), q.s * .8, q.s * 3, .2, .19, .18, .6, { drag: .8, grav: -.5, low: 1 });
  }
}
function fxBurst(p, n = 12, col, speed = 40) {
  if (!FX.ready) return;
  const c = fxCol(col || '#ffcf6b', FX.col2), r = c.r, g = c.g, b = c.b; n = fxN(n);
  for (let i = 0; i < n; i++) {
    const d = fxRnd(), sp = speed * rr(.35, 1);
    fxAdd(FX.sys.glow, p.x, p.y, p.z, d.x * sp, d.y * sp, d.z * sp, rr(.35, 1), rr(.45, .85) * Math.max(.6, speed / 40), .1, lp(r, 1, .35), lp(g, 1, .35), lp(b, 1, .35), 1, { kind: 2, st: .05, drag: 1.8, grav: 9.8 });
  }
}
/* o (optional) = { speed: multiplier, big: size multiplier, hz: true → the piece can hit aircraft while it flies (25-combat shrapnelStep) } */
function fxDebris(p, n = 6, col, vel, o) {
  if (!FX.ready) return;
  const D = FX.deb, c = fxCol(col || '#555b66', FX.col2); n = fxN(n);
  for (let k = 0; k < n; k++) {
    let i = -1; for (let j = 0; j < D.lim; j++) { const q = (D.cur + j) % D.lim; if (!D.on[q]) { i = q; break; } }
    if (i < 0) i = D.cur; D.cur = (i + 1) % D.lim;
    const i3 = i * 3, i4 = i * 4, d = fxRnd(), sp = rr(10, 32) * ((o && o.speed) || 1);
    D.p[i3] = p.x + d.x; D.p[i3 + 1] = p.y + d.y; D.p[i3 + 2] = p.z + d.z;
    D.v[i3] = d.x * sp + (vel ? vel.x * .55 : 0); D.v[i3 + 1] = d.y * sp + 7 + (vel ? vel.y * .55 : 0); D.v[i3 + 2] = d.z * sp + (vel ? vel.z * .55 : 0);
    const a = fxRnd(); D.ax[i3] = a.x; D.ax[i3 + 1] = a.y; D.ax[i3 + 2] = a.z; D.w[i] = rr(3, 12);
    QQ.setFromAxisAngle(a, R() * TAU); D.q[i4] = QQ.x; D.q[i4 + 1] = QQ.y; D.q[i4 + 2] = QQ.z; D.q[i4 + 3] = QQ.w;
    D.age[i] = 0; D.life[i] = rr(3, 6); D.s[i] = (k < 2 ? rr(1, 1.7) : rr(.35, 1.1)) * ((o && o.big) || 1); D.hz[i] = o && o.hz && D.s[i] > .5 ? 1 : 0;
    // pieces are mostly painted panels, some scorched dark
    const sh = rr(.6, 1.1), dark = R() < .35;
    D.c[i3] = dark ? .12 : c.r * sh; D.c[i3 + 1] = dark ? .11 : c.g * sh; D.c[i3 + 2] = dark ? .1 : c.b * sh;
    D.burn[i] = R() < .6 ? rr(.5, 1) : 0; D.emitT[i] = R() * .05; D.on[i] = 1;
  }
}
// size in metres: roughly how big the puff grows. dark smoke (damage, wrecks, fires) is thick, lingers and drifts downwind
function fxSmoke(p, size = 4, dark) {
  if (!FX.ready) return;
  const s = size / 4.5;
  if (dark) {
    const g = rr(.15, .26);
    fxAdd(FX.sys.smoke, p.x + rr(-.3, .3) * s, p.y + rr(-.3, .3) * s, p.z + rr(-.3, .3) * s, rr(-1, 1) * s, rr(.8, 2.2) * s, rr(-1, 1) * s, rr(3, 5) * Math.min(1.6, Math.sqrt(s)), 1.2 * s, rr(5, 8) * s,
      g, g * .98, g * .96, .7, { drag: .9, grav: -1, vr: rr(-.3, .3), low: 1 });
  } else {
    const g = rr(.72, .86);
    fxAdd(FX.sys.smoke, p.x + rr(-.3, .3) * s, p.y + rr(-.3, .3) * s, p.z + rr(-.3, .3) * s, rr(-1, 1) * s, rr(.5, 2) * s, rr(-1, 1) * s, rr(1.4, 2.4) * Math.min(2, Math.sqrt(s)), 1.3 * s, rr(4, 6) * s,
      g, g, g * 1.04, .42, { drag: .8, grav: -1.2, vr: rr(-.5, .5), low: 1 });
  }
}
// dust colour for the current map
function fxDustCol() { const k = FX.mapK; return k === 'sand' ? [.78, .66, .47] : k === 'snow' ? [.92, .94, .98] : k === 'ash' ? [.3, .28, .27] : [.55, .5, .42]; }
// size in metres: the radius of the dust cloud. Over the sea this becomes spray.
function fxDust(p, size = 5, small) {
  if (!FX.ready) return;
  const wl = fxWater();
  if (wl !== null && p.y <= wl + 1 && typeof groundY === 'function' && groundY(p.x, p.z) <= wl + .6) { fxSplash(p, size * .5, true); return; }
  const n = small ? 2 : fxN(7); size = size / 5;
  const dc = fxDustCol();
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, sp = rr(4, 11) * size, g = rr(.88, 1.06);
    fxAdd(FX.sys.smoke, p.x + Math.cos(a) * size, p.y + .5 * size, p.z + Math.sin(a) * size, Math.cos(a) * sp, rr(1, 3.5) * size, Math.sin(a) * sp, rr(2, 3.5), 2 * size, rr(6, 10) * size,
      dc[0] * g, dc[1] * g, dc[2] * g, .55, { drag: 1.6, grav: -.25, vr: rr(-.3, .3), low: small ? 1 : 0 });
  }
}
// water splash: a white column of spray that rises and falls back, a ring on the water and drifting mist
function fxSplash(p, size = 6, small) {
  if (!FX.ready) return;
  const s = Math.max(.2, size / 6), n = small ? 3 : fxN(14 * Math.min(2, s + .3));
  for (let i = 0; i < n; i++) {
    // a central column plus a wider, lower crown of spray
    const crown = i % 3 === 0, a = R() * TAU, out = (crown ? rr(5, 10) : rr(.5, 3)) * s, up = (crown ? rr(8, 16) : rr(20, 40)) * Math.sqrt(s), g = rr(.92, 1);
    fxAdd(FX.sys.smoke, p.x + Math.cos(a) * s, p.y + .3, p.z + Math.sin(a) * s, Math.cos(a) * out, up, Math.sin(a) * out, rr(1.6, 2.6) * Math.sqrt(s + .3), 2.2 * s, rr(7, 11) * s,
      g, g, g, .9, { drag: .7, grav: 15, vr: rr(-.4, .4), wk: .3, low: small ? 1 : 0 });
  }
  if (!small) {
    for (let i = 0; i < 2; i++) fxAdd(FX.sys.smoke, p.x + rr(-3, 3) * s, p.y + 2 * s, p.z + rr(-3, 3) * s, 0, 1.5, 0, 4 * Math.sqrt(s + .3), 5 * s, 20 * s, .95, .96, .98, .45, { drag: 1, delay: .5 + i * .3, low: 1 });
    fxAdd(FX.sys.glow, p.x, p.y + .4, p.z, 0, 0, 0, .9, size * .3, size * 2.5, .85, .92, 1, .35, { kind: 1, vr: 0, drag: 0 });
    if (typeof SFX === 'function' && fxCamD2(p) < 1e6) SFX('splash', { pos: p, vol: Math.min(1, s * .6) });
  }
}
function fxShockRing(p, size = 10, col) {
  if (!FX.ready) return;
  const c = fxCol(col || '#cfe8ff', FX.col2);
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .5, size * .15, size, lp(c.r, 1, .4), lp(c.g, 1, .4), lp(c.b, 1, .4), .6, { kind: 1, vr: 0, drag: 0 });
}
function fxFlash(p, size = 6, col) {
  if (!FX.ready) return;
  const c = fxCol(col || '#fff4d6', FX.col2);
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .18, size, size * 1.2, c.r, c.g, c.b, .8, { kind: 3, vr: 0, drag: 0 });
}
// fxFlak(p, size = 10): a WWII-style anti-aircraft burst. A sharp flash, a few fragments and a black puff that slowly
// grows and drifts downwind for ~8 s. size in metres like fxExplosion: 10 ≈ an 88 mm shell (the puff grows to ~25-30 m).
// Values of 3 or less are read as a multiplier (1 = the same as 10). 6-10 particles, far bursts fewer; cheap for ambient use.
function fxFlak(p, size = 10) {
  if (!FX.ready || !p) return;
  const sz = +size || 10, s = cl(sz > 3 ? sz / 10 : sz, .3, 3), d2 = fxCamD2(p), far = d2 > 6e6;
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .09, 5 * s, 11 * s, 1, .85, .55, 1, { kind: 3, vr: 0, drag: 0 });
  fxAdd(FX.sys.fire, p.x, p.y, p.z, 0, 0, 0, .22, 2.5 * s, 5 * s, 1, .5, .15, .8, { drag: 0, low: 1 });
  if (!far) { for (let i = 0; i < 4; i++) { const d = fxRnd(), sp = rr(35, 70) * s; fxAdd(FX.sys.glow, p.x, p.y, p.z, d.x * sp, d.y * sp, d.z * sp, rr(.2, .4), .5 * s, .1, 1, .7, .35, .9, { kind: 2, st: .04, drag: 2, grav: 9.8, low: 1 }); } }
  const n = far ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const d = fxRnd(), off = i ? rr(.8, 2.2) * s : 0, g = rr(.1, .17);
    fxAdd(FX.sys.smoke, p.x + d.x * off, p.y + d.y * off, p.z + d.z * off, d.x * 4 * s, d.y * 3 * s, d.z * 4 * s, rr(7, 10), (i ? 5 : 8) * s, (i ? rr(22, 28) : rr(30, 36)) * s,
      g, g * .97, g * .95, .85, { drag: 1.2, grav: -.15, vr: rr(-.15, .15), delay: .03, low: i > 1 ? 1 : 0 });
  }
  if (d2 < 4e4) fxLightFlash(p, 6 * s);
  if (typeof SFX === 'function' && d2 < 9e6) SFX('flak', { pos: p, vol: Math.min(1, .8 * s) });
}
// burning wreckage on the ground: a fire and a tall column of black smoke leaning downwind
function fxStepBurns(dt) {
  const B = FX.burns;
  for (let i = B.length - 1; i >= 0; i--) {
    const b = B[i]; b.t += dt; if (b.t > b.life) { B.splice(i, 1); continue; }
    const k = 1 - b.t / b.life; b.e -= dt;
    if (b.e > 0) continue;
    b.e = (.12 + (1 - k) * .2) / FX.qk;
    V4.set(b.x, b.y, b.z);
    if (fxCamD2(V4) > 9e6) continue;
    if (k > .3) fxAdd(FX.sys.fire, b.x + rr(-2, 2) * b.s, b.y + R() * 2, b.z + rr(-2, 2) * b.s, 0, rr(3, 6), 0, rr(.4, .7), 2.5 * b.s, 5 * b.s, 1, .45, .12, .7 * k, { drag: 1, low: 1 });
    const g = rr(.14, .22);
    fxAdd(FX.sys.smoke, b.x + rr(-2, 2) * b.s, b.y + 2, b.z + rr(-2, 2) * b.s, 0, rr(5, 8), 0, rr(5, 7), 3 * b.s, rr(16, 24) * b.s, g, g, g, .65 * Math.sqrt(k), { drag: .5, grav: -.6, vr: rr(-.2, .2), wk: 1.6, low: 1 });
  }
}
/* ---------- per-aircraft realism: contrails, wrecks, low-pass dust ---------- */
function fxOwnKill() { for (const h of FX.own) trailKill(h); FX.own.length = 0; }
function fxCrafts(dt) {
  const P = typeof PLAY !== 'undefined' ? PLAY : null;
  if (P !== FX.play) { fxOwnKill(); FX.play = P; FX.burns.length = 0; }
  if (!P || !P.crafts || P.paused || !G.cam) return;
  const cam = G.cam.position, wl = fxWater(), hasGy = typeof groundY === 'function', q = FX.qk, low = FX.lowQ, sm = FX.sys.smoke;
  const nz = FX.v2;
  for (const c of P.crafts) {
    if (!c.obj || !c.pos) continue;
    const dx = c.pos.x - cam.x, dy = c.pos.y - cam.y, dz = c.pos.z - cam.z, d2 = dx * dx + dy * dy + dz * dz;
    const ud = c.obj.userData || {}, len = (c.jet && c.jet.look && c.jet.look.len) || 14;
    // high-altitude contrails: thick white ribbons from every engine (up to four) that spread and drift; none from piston props
    const nzs = ud.nozzles || [], eng = (c.jet && c.jet.eng) || 'ab', ne = eng === 'prop' ? 0 : Math.min(4, nzs.length || 1);
    if (!c.fxCt) c.fxCt = [];
    const want = c.alive && c.pos.y > FX.ctAlt && d2 < 4.8e7 && !c.ground;
    for (let i = 0; i < ne; i++) {
      const n = nzs.length ? nzs[Math.floor(i * nzs.length / ne)] : null;
      if (n) nz.copy(n); else nz.set(0, 0, len * .5);
      nz.z += 2; nz.applyQuaternion(c.q).add(c.pos);
      if (want && !c.fxCt[i]) { c.fxCt[i] = trailMake('contrail', '#ffffff', (ne > 2 ? 1.8 : 2.4) + len * .05); if (c.fxCt[i]) FX.own.push(c.fxCt[i]); }
      if (c.fxCt[i]) trailPush(c.fxCt[i], nz, want);
    }
    if (!c.alive) {
      // a falling wreck burns and pours black smoke
      if (c.wreckT > 0 && c.obj.visible && d2 < 1.2e7) {
        fxAdd(FX.sys.fire, c.pos.x + rr(-1, 1), c.pos.y + rr(-1, 1), c.pos.z + rr(-1, 1), c.vel.x * .3, c.vel.y * .3, c.vel.z * .3, rr(.25, .45), 2.5, 5, 1, .45, .12, .8, { drag: 2, low: 1 });
        if (R() < .5 * q + .2) { const g = rr(.13, .2); fxAdd(sm, c.pos.x, c.pos.y, c.pos.z, c.vel.x * .1, 2, c.vel.z * .1, rr(4, 6), 3, rr(12, 18), g, g, g, .8, { drag: .8, grav: -.5, low: 1 }); }
      }
      continue;
    }
    if (d2 > 6.4e6) continue;
    // low passes: a rooster tail of dust or sea spray behind the jet
    const agl = c.agl !== undefined ? c.agl : (hasGy ? c.pos.y - groundY(c.pos.x, c.pos.z) : 999);
    if (agl < 45 && c.spd > 90 && hasGy && d2 < 4e6 && !c.ground) {
      const k = (1 - agl / 45) * cl((c.spd - 90) / 100, 0, 1);
      c.fxDustT = (c.fxDustT || 0) - dt * k * q * (low ? 6 : 14);
      if (c.fxDustT <= 0) {
        c.fxDustT = 1;
        const bx = c.pos.x - c.fwd.x * len, bz = c.pos.z - c.fwd.z * len, gy = groundY(bx, bz), water = wl !== null && gy <= wl + .6;
        if (water) { const g = rr(.86, .96); fxAdd(sm, bx + rr(-3, 3), gy + .5, bz + rr(-3, 3), c.vel.x * .25 + rr(-3, 3), rr(4, 9), c.vel.z * .25 + rr(-3, 3), rr(1.2, 2), 3, rr(9, 14), g, g, g * 1.03, .5 * k, { drag: 1.5, grav: 4, low: 1 }); }
        else { const dc = fxDustCol(), g = rr(.9, 1.05); fxAdd(sm, bx + rr(-3, 3), gy + 1, bz + rr(-3, 3), c.vel.x * .2 + rr(-4, 4), rr(2, 5), c.vel.z * .2 + rr(-4, 4), rr(2.2, 3.5), 4, rr(14, 22), dc[0] * g, dc[1] * g, dc[2] * g, .55 * k, { drag: 1.3, grav: -.3, low: 1 }); }
      }
    }
  }
}
/* ---------- aircraft effects called from 15-jets setFx ---------- */
// lighting the afterburner at speed: a ring of condensation bursts around the aircraft, perpendicular to its flight path
function fxVapourBoom(p, dir, size = 15) {
  if (!FX.ready || !p) return;
  const d = FX.v3.copy(dir).normalize(), a = Math.abs(d.y) < .9 ? V4.set(0, 1, 0) : V4.set(1, 0, 0), u = a.clone().cross(d).normalize(), w = d.clone().cross(u);
  const n = fxN(18), r0 = size * .32, sp = size * 1.6;
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU, cx = Math.cos(t), cy = Math.sin(t), ox = u.x * cx + w.x * cy, oy = u.y * cx + w.y * cy, oz = u.z * cx + w.z * cy, g = rr(.93, 1);
    fxAdd(FX.sys.smoke, p.x + ox * r0, p.y + oy * r0, p.z + oz * r0, ox * sp, oy * sp, oz * sp, rr(.45, .7), size * .22, size * .6, g, g, g * 1.02, .7, { drag: 3.5, wk: 0, vr: 0, low: 1 });
  }
  fxAdd(FX.sys.glow, p.x, p.y, p.z, 0, 0, 0, .35, size * .4, size * 2.2, 1, 1, 1, .14, { kind: 1, vr: 0, drag: 0 });
}
// downwash under a hovering aircraft: dust (or spray over water) rolling outward along the ground
function fxDownwash(p, size = 10, k = 1) {
  if (!FX.ready || !p || k <= .02) return;
  const wl = fxWater(), water = wl !== null && p.y <= wl + .7, dc = water ? [.93, .95, .97] : fxDustCol(), n = Math.max(1, Math.round(3 * k * FX.qk));
  for (let i = 0; i < n; i++) {
    const a = R() * TAU, sp = rr(8, 16) * (.5 + k), g = rr(.9, 1.05), r0 = size * rr(.2, .5);
    fxAdd(FX.sys.smoke, p.x + Math.cos(a) * r0, p.y + .6, p.z + Math.sin(a) * r0, Math.cos(a) * sp, rr(.5, 2), Math.sin(a) * sp, rr(1.2, 2), size * .25, size * rr(.7, 1.1), dc[0] * g, dc[1] * g, dc[2] * g, .45 * Math.min(1, k + .2), { drag: 1.4, grav: water ? 3 : -.2, low: 1 });
  }
}
// airshow decoy flares: bright magnesium balls arcing down, each pouring white smoke
function fxFlareSalvo(p, vel, n = 8) {
  if (!FX.ready || !p) return;
  for (let i = 0; i < n && FX.flares.length < 32; i++) {
    const side = i % 2 ? 1 : -1, s = rr(14, 26);
    FX.flares.push({ x: p.x, y: p.y, z: p.z, vx: (vel ? vel.x : 0) + side * s * rr(.6, 1) + rr(-4, 4), vy: (vel ? vel.y : 0) + rr(-6, 6), vz: (vel ? vel.z : 0) + rr(-6, 6), t: 0, life: rr(2.4, 3.6), e: R() * .03, d: i * .06 });
  }
}
function fxStepFlares(dt) {
  const F = FX.flares;
  for (let i = F.length - 1; i >= 0; i--) {
    const f = F[i]; if (f.d > 0) { f.d -= dt; continue; }
    f.t += dt; if (f.t > f.life) { F.splice(i, 1); continue; }
    const dr = Math.exp(-1.6 * dt); f.vx *= dr; f.vy = f.vy * dr - 9.8 * dt; f.vz *= dr; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    const k = 1 - f.t / f.life;
    fxAdd(FX.sys.glow, f.x, f.y, f.z, 0, 0, 0, .06, 2.6 * k + .6, 1.8 * k + .4, 1, .95, .8, .95, { kind: 3, vr: 0, drag: 0 });
    f.e -= dt; if (f.e <= 0) { f.e = .045 / FX.qk; const g = rr(.9, 1); fxAdd(FX.sys.smoke, f.x, f.y, f.z, rr(-.5, .5), rr(0, 1), rr(-.5, .5), rr(2.5, 4), 1, rr(5, 8), g, g, g, .5 * k, { drag: .6, grav: -.2, low: 1 }); }
  }
}
// wingtip pyrotechnics for night displays: golden sparks falling away from the tips
function fxPyro(p, n = 2) {
  if (!FX.ready || !p) return;
  for (let i = 0; i < fxN(n); i++) fxAdd(FX.sys.glow, p.x + rr(-.3, .3), p.y, p.z + rr(-.3, .3), rr(-4, 4), rr(-2, 3), rr(-4, 4), rr(.6, 1.3), rr(.5, .9), .1, 1, rr(.7, .85), rr(.3, .45), 1, { kind: 2, st: .05, drag: 1.2, grav: 6, low: 1 });
}
