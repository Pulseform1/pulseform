  /* ---------- drawing: the engine. X holds the renderer and everything shared; U the numbers every shader reads ----------
     The land, the light, borders and the Murk are painted by the graphics card from small textures, so a whole world is a few draw calls. */
  const loadScript = u => new Promise((res, rej) => { const s = document.createElement('script'); s.src = u; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  let X = null, T3 = null;
  const V2 = (x, y) => new T3.Vector2(x, y), V3 = (x, y, z) => new T3.Vector3(x, y, z), V4 = (x, y, z, w) => new T3.Vector4(x, y, z, w), hexC = s => { const c = parseInt(s.slice(1), 16); return [(c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; };
  // colours are picked as they look on screen and squared for the light sums (a cheap, close stand-in for linear light)
  const lin = s => { const c = hexC(s); return V3(c[0] * c[0], c[1] * c[1], c[2] * c[2]); };
  /* how much to draw. px: at most this many million dots on screen, dpr: at most this many for each page pixel; ppu: pixels of baked land for each unit; seg: ground squares for each unit, near / middle / far */
  const QUAL = [
    { n: 'Low', dpr: 1, px: .56, ppu: 13, seg: [6, 4, 2.6], shadow: 0, det: 0, tree: .5, murk: 1, aa: false },
    { n: 'Smooth', dpr: 1.4, px: .80, ppu: 17, seg: [8, 5, 3.4], shadow: 0, det: 1, tree: .75, murk: 1, aa: false },
    { n: 'Balanced', dpr: 1.6, px: 1.75, ppu: 22, seg: [10, 6, 4], shadow: 1024, det: 1, tree: 1, murk: 2, aa: true },
    { n: 'Full', dpr: 2, px: 3.4, ppu: 28, seg: [13, 8, 5], shadow: 2048, det: 2, tree: 1, murk: 3, aa: true },
  ];
  let U = null;
  function initGL() {
    T3 = window.THREE; const cv = document.createElement('canvas'); cv.id = 'hwgl'; cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none;image-rendering:auto'; const k = $('cv'); k.parentNode.insertBefore(cv, k); k.style.display = 'none';
    const want = PREF.q >= 0 ? PREF.q : guessQ(), r = new T3.WebGLRenderer({ canvas: cv, antialias: QUAL[want].aa, powerPreference: 'high-performance', alpha: false, stencil: false }); if (!r.capabilities.isWebGL2) throw new Error('webgl2'); const gl = r.getContext(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    r.autoClear = false; r.setClearColor(0x0b0e22, 1); r.outputEncoding = T3.LinearEncoding; r.toneMapping = T3.NoToneMapping; r.info.autoReset = false;
    X = { r, gl, cv, q: want, scene: new T3.Scene(), cam: new T3.PerspectiveCamera(30, 1, .5, 260), over: new T3.Scene(), w: 0, h: 0, pr: 1, dirtySh: true, tick: 0 };
    X.scene.autoUpdate = false; X.each = []; X.fs = new T3.Scene(); X.fsc = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); X.fsq = new T3.Mesh(g, null); X.fsq.frustumCulled = false; X.fs.add(X.fsq); }
    const u = v => ({ value: v }); U = { uT: u(0), uNight: u(0), uSunD: u(V3(.5, .7, .4)), uSunC: u(V3(1, 1, 1)), uSkyC: u(V3(.3, .4, .5)), uGndC: u(V3(.2, .18, .15)), uLamp: u(1), uRect: u(V4(0, 0, 1, 1)), uMap: u(V2(1, 1)), uZoom: u(0), uSeed: u(1), uShM: u(new T3.Matrix4()), uShPx: u(1 / 1024), uCam: u(V3(0, 0, 0)), uHaze: u(V3(.1, .1, .2)), uExp: u(1),
      tH: u(null), tN: u(null), tA: u(null), tW: u(null), tHex: u(null), tFlow: u(null), tUse: u(null), tVis: u(null), tLit: u(null), tSunV: u(null), tNoise: u(null), tDet: u(null), tOwn: u(null), tPaint: u(null), tSh: u(null), tMat: u(null), uGrid: u(0), uWash: u(0), uHover: u(V4(-99, -99, 0, 0)), uSel: u(V4(0, 0, .42, 0)), uSelC: u(V3(1.2, 1, .55)) };
    addEventListener('resize', sizeGL); sizeGL(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); X.lost = true; }); cv.addEventListener('webglcontextrestored', () => { location.reload(); });
  }
  // a first guess from the machine; the game then measures itself and steps down if it has to
  function guessQ() { const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4, cros = /CrOS/.test(navigator.userAgent), touch = matchMedia('(pointer:coarse)').matches; if (cros) return cores >= 8 ? 2 : 1; if (touch) return cores >= 8 ? 2 : 1; return cores >= 8 && mem >= 8 ? 3 : 2; }
  function sizeGL() { if (!X) return; const w = Math.max(80, innerWidth), h = Math.max(60, innerHeight), Q = QUAL[X.q]; X.pr = Math.min(Q.dpr, window.devicePixelRatio || 1, Math.sqrt(Q.px * 1e6 / (w * h))) * (X.scale || 1); X.r.setPixelRatio(X.pr); X.r.setSize(w, h, false); X.w = w; X.h = h; X.cam.aspect = w / h; X.cam.updateProjectionMatrix(); X.moved = true; if (typeof sizeLabels === 'function') sizeLabels(); }
  const target = (w, h, o = {}) => { const t = new T3.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), Object.assign({ minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, wrapS: T3.ClampToEdgeWrapping, wrapT: T3.ClampToEdgeWrapping, format: T3.RGBAFormat, type: T3.UnsignedByteType, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }, o)); return t; };
  // fills a texture (or the part of it in rect: x, y, w, h in pixels) with one shader
  function pass(mat, rt, rect) { const r = X.r, old = r.getRenderTarget(); if (rect) { rt.scissorTest = true; rt.scissor.set(rect[0], rect[1], rect[2], rect[3]); } else rt.scissorTest = false; X.fsq.material = mat; r.setRenderTarget(rt); r.render(X.fs, X.fsc); r.setRenderTarget(old); rt.scissorTest = false; }
  const shader = (vs, fs, uni = {}, o = {}) => new T3.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: Object.assign({}, U, uni), defines: QUAL[X.q].shadow ? { SHADOW: 1 } : {} }, o));
  const FSV = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  const bake = (fs, uni) => shader(FSV, GL_HEX + GL_NOISE + fs, uni, { depthTest: false, depthWrite: false });

  /* ---------- pieces of shader every part shares ---------- */
  const GL_HEX = `
    uniform vec4 uRect; uniform vec2 uMap; uniform float uT, uNight, uSeed;
    const float SQ3 = 1.7320508;
    vec2 wuv(vec2 p) { return (p - uRect.xy) * uRect.zw; }
    ivec2 hexAt(vec2 p) { float q = p.x * SQ3 / 3. - p.y / 3., r = p.y * 2. / 3., s = -q - r; vec3 R = floor(vec3(q, s, r) + .5), d = abs(R - vec3(q, s, r)); if (d.x > d.y && d.x > d.z) R.x = -R.y - R.z; else if (d.y <= d.z) R.z = -R.x - R.y; int z = int(R.z); return ivec2(int(R.x) + ((z - (z & 1)) >> 1), z); }
    vec2 hexMid(ivec2 h) { return vec2(SQ3 * (float(h.x) + .5 * float(h.y & 1)), 1.5 * float(h.y)); }
    ivec2 hexBy(ivec2 h, int d) { int o = h.y & 1; return h + (d == 0 ? ivec2(1, 0) : d == 1 ? ivec2(o, -1) : d == 2 ? ivec2(o - 1, -1) : d == 3 ? ivec2(-1, 0) : d == 4 ? ivec2(o - 1, 1) : ivec2(o, 1)); }
    bool onMap(ivec2 h) { return h.x >= 0 && h.y >= 0 && h.x < int(uMap.x) && h.y < int(uMap.y); }
    vec4 hexTex(sampler2D t, ivec2 h) { return onMap(h) ? texelFetch(t, h, 0) : vec4(0.); }
    vec2 dirOf(int d) { return d == 0 ? vec2(1., 0.) : d == 1 ? vec2(.5, -.8660254) : d == 2 ? vec2(-.5, -.8660254) : d == 3 ? vec2(-1., 0.) : d == 4 ? vec2(-.5, .8660254) : vec2(.5, .8660254); }
  `;
  const GL_NOISE = `
    uint hsh(ivec2 p) { uint n = uint(p.x) * 374761393u + uint(p.y) * 668265263u + uint(uSeed) * 1274126177u; n = (n ^ (n >> 13u)) * 1274126177u; return n ^ (n >> 16u); }
    float rnd(ivec2 p) { return float(hsh(p)) / 4294967295.; }
    float gd(ivec2 i, vec2 f) { uint h = hsh(i); float a = float(h & 1023u) * .00613592315; return dot(vec2(cos(a), sin(a)), f); }
    // smooth noise, about -1 to 1
    float gn(vec2 p) { vec2 f0 = floor(p), f = p - f0, u = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 i = ivec2(f0); return 1.55 * mix(mix(gd(i, f), gd(i + ivec2(1, 0), f - vec2(1., 0.)), u.x), mix(gd(i + ivec2(0, 1), f - vec2(0., 1.)), gd(i + ivec2(1, 1), f - vec2(1., 1.)), u.x), u.y); }
    const mat2 RT = mat2(1.6, 1.2, -1.2, 1.6);
    float fbm(vec2 p, int o) { float s = 0., a = .5; for (int i = 0; i < o; i++) { s += gn(p) * a; a *= .5; p = RT * p + 17.3; } return s; }
    float ridge(vec2 p, int o) { float s = 0., a = .55, w = 1.; for (int i = 0; i < o; i++) { float r = 1. - abs(gn(p)); r *= r; s += r * a * w; w = clamp(r * 1.5, 0., 1.); a *= .5; p = RT * p + 5.7; } return s; }
  `;
  /* light, haze and the last step to the screen, the same for land, towns, trees and people */
  const GL_LIGHT = `
    precision highp sampler2DShadow; precision highp sampler2DArray;
    uniform vec3 uSunD, uSunC, uSkyC, uGndC, uCam, uHaze; uniform float uLamp, uZoom, uShPx, uExp; uniform mat4 uShM;
    uniform sampler2D tVis, tLit, tSunV, tNoise;
#ifdef SHADOW
    uniform sampler2DShadow tSh;
    float shadowAt(vec3 P, vec3 N) {
      vec4 s = uShM * vec4(P + N * .018, 1.); vec3 c = s.xyz * .5 + .5; if (c.x < .01 || c.y < .01 || c.x > .99 || c.y > .99 || c.z > 1.) return 1.; c.z -= .0016;
      float o = uShPx * .9; float v = texture(tSh, c + vec3(-o, -o, 0.)) + texture(tSh, c + vec3(o, -o, 0.)) + texture(tSh, c + vec3(-o, o, 0.)) + texture(tSh, c + vec3(o, o, 0.)); return v * .25;
    }
#else
    float shadowAt(vec3 P, vec3 N) { return 1.; }
#endif
    // slow clouds you never see, only their shade
    float cloudAt(vec2 p) { float c = texture2D(tNoise, p * .011 + vec2(uT * .0011, uT * .0004)).b; return 1. - .34 * smoothstep(.52, .74, c) * (1. - uNight); }
    float sunAt(vec3 P, vec3 N) { return shadowAt(P, N) * texture2D(tSunV, wuv(P.xz)).r * cloudAt(P.xz); }
    vec3 lampAt(vec2 p) { vec3 l = texture2D(tLit, wuv(p)).rgb; return l * l * uLamp; }
    vec3 lit(vec3 alb, vec3 P, vec3 N, float ao, float sun) {
      float d = max(dot(N, uSunD), 0.), wrap = max(dot(N, uSunD) * .5 + .5, 0.); vec3 c = uSunC * d * sun + mix(uGndC, uSkyC, N.y * .5 + .5) * ao + (uSkyC + uSunC * .10) * wrap * .30 * ao; c += lampAt(P.xz) * (.35 + .65 * max(N.y, 0.)) * (.4 + .6 * ao); return alb * c;
    }
    // land you have seen but cannot see now goes quiet and blue, like something remembered
    vec3 recall(vec3 c, float vis) { float g = dot(c, vec3(.3, .55, .15)); return mix(mix(vec3(g), c, .5) * vec3(.46, .52, .68) * mix(1., .75, uNight), c, vis); }
    vec3 finish(vec3 c, vec3 P) { float d = length(P - uCam); c = mix(c, uHaze, clamp((d - 26.) * .0052, 0., .3)); c *= uExp; vec3 x = max(vec3(0.), c - .002); return (x * (6.2 * x + .5)) / (x * (6.2 * x + 1.7) + .06); }
  `;

  /* ---------- the camera: looks at a point on the ground, further away means more from above ---------- */
  const CAM = { x: 0, z: 0, d: 16, tx: 0, tz: 0, td: 16, min: 5.2, max: 46, fly: null, tilt: 0, yaw: 0, shake: 0, sx: 0, sz: 0 };
  const tiltAt = d => lp(.72, 1.12, ss(5, 34, d));
  function camStep(dt) {
    if (CAM.fly) { const f = CAM.fly; f.k = Math.min(1, f.k + dt / f.s); const e = f.k < .5 ? 4 * f.k * f.k * f.k : 1 - Math.pow(-2 * f.k + 2, 3) / 2; CAM.tx = CAM.x = lp(f.x0, f.x1, e); CAM.tz = CAM.z = lp(f.z0, f.z1, e); CAM.td = CAM.d = lp(f.d0, f.d1, e) + (f.hop || 0) * Math.sin(Math.PI * e); if (f.k >= 1) CAM.fly = null; X.moved = true; }
    const mx = (MW - .5) * SQ3, mz = (MH - 1) * 1.5; CAM.tx = cl(CAM.tx, 0, mx); CAM.tz = cl(CAM.tz, 0, mz); CAM.td = cl(CAM.td, CAM.min, CAM.max); const k = 1 - Math.exp(-dt * 13), a = CAM.tx - CAM.x, b = CAM.tz - CAM.z, c = CAM.td - CAM.d; if (Math.abs(a) + Math.abs(b) + Math.abs(c) > .0015) { CAM.x += a * k; CAM.z += b * k; CAM.d += c * k; X.moved = true; }
    const t = tiltAt(CAM.d) + CAM.tilt, y = Math.max(0, groundY(CAM.x, CAM.z)) * .5, C = X.cam; CAM.shake = Math.max(0, CAM.shake - dt * 2.2); const sh = CAM.shake * CAM.shake * .16, qx = sh ? Math.sin(U.uT.value * 61) * sh : 0, qz = sh ? Math.cos(U.uT.value * 53) * sh : 0; const cy = Math.cos(CAM.yaw), sy = Math.sin(CAM.yaw), h = Math.cos(t) * CAM.d;
    C.position.set(CAM.x + sy * h + qx, y + Math.sin(t) * CAM.d, CAM.z + cy * h + qz); C.lookAt(CAM.x + qx, y, CAM.z + qz); C.near = Math.max(.4, CAM.d * .25); C.far = CAM.d * 3.4 + 30; C.updateProjectionMatrix(); C.updateMatrixWorld(true); U.uCam.value.copy(C.position); U.uZoom.value = ss(9, 34, CAM.d);
  }
  function flyTo(t, d, s = .7, hop = 0) { flyXZ(hexX(t), hexZ(t), d, s, hop); }
  function flyXZ(x, z, d, s = .7, hop = 0) { CAM.fly = { x0: CAM.x, z0: CAM.z, d0: CAM.d, x1: x, z1: z, d1: d || CAM.d, k: 0, s: PREF.calm ? .01 : s, hop }; }
  function jumpTo(t, d) { CAM.fly = null; CAM.x = CAM.tx = hexX(t); CAM.z = CAM.tz = hexZ(t); if (d) CAM.d = CAM.td = d; X.moved = true; }
  // the ground under a point of the screen: { x, z, t } (t: hex or -1)
  function pick(sx, sy) {
    const C = X.cam, v = V3(sx / X.w * 2 - 1, 1 - sy / X.h * 2, .5).unproject(C).sub(C.position).normalize(), o = C.position; if (v.y > -.02) return null; let y = 0, x = 0, z = 0; for (let i = 0; i < 7; i++) { const k = (y - o.y) / v.y; x = o.x + v.x * k; z = o.z + v.z * k; y = lp(y, Math.max(0, groundY(x, z)), .7); } return { x, z, t: hexAt(x, z) };
  }
  const PV = { x: 0, y: 0, z: 0 };
  // where a point of the world is on the screen, in page pixels
  function toScreen(x, y, z) { const e = X.vpm.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; PV.x = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * .5 + .5) * X.w; PV.y = (.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * .5) * X.h; PV.z = w; return PV; }

  /* ---------- the hour of the day: every turn moves the sun. tod 0 morning .. 1 dusk; night 0..1 ---------- */
  const SKY = { tod: .2, tt: .2, night: 0, tn: 0, dirty: true };
  const HOURS = [
    // [when, sun colour, strength, sky, ground, haze, height of the sun, exposure]
    [0, '#ffd2a0', 1.75, '#7f9fd0', '#5c5347', '#7f97bd', .50, 1.0], [.18, '#ffe9c4', 2.1, '#86a8d8', '#665f4e', '#93abc9', .74, 1.0], [.5, '#fff4dc', 2.25, '#8db0df', '#6b6956', '#9bb5d3', .95, 1.0], [.78, '#ffd394', 2.1, '#8496c8', '#69594a', '#b3a196', .62, 1.0], [1, '#ff8d4e', 1.95, '#6f75b4', '#5c463f', '#a27690', .34, 1.03],
  ];
  function skyStep(dt) {
    const S1 = SKY, k = 1 - Math.exp(-dt * 1.6), a = S1.tt - S1.tod, b = S1.tn - S1.night; if (Math.abs(a) > .0005 || Math.abs(b) > .0005) { S1.tod += Math.abs(a) < .001 ? a : a * k; S1.night += Math.abs(b) < .001 ? b : b * k; S1.dirty = true; } if (!S1.dirty) return false; S1.dirty = false;
    const t = cl(S1.tod, 0, 1); let i = 0; while (i < HOURS.length - 2 && t > HOURS[i + 1][0]) i++; const A = HOURS[i], B = HOURS[i + 1], f = sm((t - A[0]) / (B[0] - A[0])), mixC = (p, q) => lin(p).lerp(lin(q), f), n = sm(S1.night), sun = mixC(A[1], B[1]).multiplyScalar(lp(A[2], B[2], f)), sky = mixC(A[3], B[3]).multiplyScalar(.98), gnd = mixC(A[4], B[4]).multiplyScalar(.8), hz = mixC(A[5], B[5]).multiplyScalar(.9);
    sun.lerp(lin('#7f9dff').multiplyScalar(.62), n); sky.lerp(lin('#3a4a94').multiplyScalar(.80), n); gnd.lerp(lin('#262a54').multiplyScalar(.6), n); hz.lerp(lin('#20285a').multiplyScalar(.6), n); U.uSunC.value.copy(sun); U.uSkyC.value.copy(sky); U.uGndC.value.copy(gnd); U.uHaze.value.copy(hz); U.uNight.value = n; U.uExp.value = lp(lp(A[7], B[7], f) * .66, .95, n);
    // the sun crosses from the right to the left; the moon stands high on the other side
    const az = lp(.25, 2.75, t), el = lp(lp(A[6], B[6], f), .95, n), a2 = lp(az, .7, n); U.uSunD.value.set(Math.cos(a2) * Math.cos(el), Math.sin(el), (-.12 - .3 * Math.sin(a2)) * Math.cos(el)).normalize(); U.uLamp.value = lp(.55 * ss(.8, 1, t) + .16, 1, n) * 3.2; return true;
  }

  /* ---------- shadows of towns, trees and people. A second scene holds a plain twin of everything that throws one ---------- */
  function shadowInit() {
    const n = QUAL[X.q].shadow, gl = X.gl; if (X.sh) { X.sh.depthTexture.dispose(); X.sh.dispose(); X.sh = null; } X.shs = X.shs || new T3.Scene(); X.shs.autoUpdate = false; X.shc = X.shc || new T3.OrthographicCamera(-1, 1, 1, -1, .1, 60); if (!n) { U.tSh.value = null; return; }
    const d = new T3.DepthTexture(n, n, T3.UnsignedIntType); d.minFilter = d.magFilter = T3.LinearFilter; X.sh = target(n, n, { depthBuffer: true, minFilter: T3.NearestFilter, magFilter: T3.NearestFilter }); X.sh.depthTexture = d; X.r.setRenderTarget(X.sh); X.r.clear(); X.r.setRenderTarget(null);
    gl.bindTexture(gl.TEXTURE_2D, X.r.properties.get(d).__webglTexture); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); X.r.resetState(); U.tSh.value = d; U.uShPx.value = 1 / n; X.dirtySh = true;
  }
  function shadowPass() {
    if (!X.sh) return; const C = X.shc, L = U.uSunD.value, pts = []; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1], [.5, .5]]) { const q = pick(a * X.w, b * X.h); if (q) pts.push(V3(q.x, 0, q.z)); } if (pts.length < 4) return; const cx = sum(pts.map(p => p.x)) / pts.length, cz = sum(pts.map(p => p.z)) / pts.length; C.position.set(cx + L.x * 30, L.y * 30, cz + L.z * 30); C.up.set(0, 0, -1); C.lookAt(cx, 0, cz); C.updateMatrixWorld(true); C.matrixWorldInverse.copy(C.matrixWorld).invert();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) for (const h of [0, 1.1]) { const q = V3(p.x, h, p.z).applyMatrix4(C.matrixWorldInverse); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } const n = X.sh.width, m = .5, px = (x1 - x0 + 2 * m) / n, py = (y1 - y0 + 2 * m) / n; C.left = Math.floor((x0 - m) / px) * px; C.right = C.left + px * n; C.bottom = Math.floor((y0 - m) / py) * py; C.top = C.bottom + py * n; C.near = 1; C.far = 60; C.updateProjectionMatrix();
    U.uShM.value.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); const r = X.r; r.setRenderTarget(X.sh); r.clear(true, true, false); r.render(X.shs, C); r.setRenderTarget(null); X.dirtySh = false;
  }

  /* ---------- one frame of the world ---------- */
  function drawWorld(dt) {
    if (!X || X.lost || !LD.gm) return; const r = X.r, C = X.cam; r.info.reset(); U.uT.value += dt; const saw = seeStep(dt), baked = bakeSome(), sky = skyStep(dt); if (sky || baked) { sunPass(); X.dirtySh = true; } camStep(dt); if (!X.vpm) X.vpm = new T3.Matrix4(); C.matrixWorldInverse.copy(C.matrixWorld).invert(); X.vpm.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse);
    if (X.moved || saw || baked) { cullLand(); if (X.moved) X.dirtySh = true; } if (PL.mat) { placeStep(X.eager); X.eager = false; if (X.moved || TR.dirty) treesPack(); } for (const f of X.each) f(dt); if (X.skip) { X.moved0 = X.moved; X.moved = false; return; } if (X.dirtySh) shadowPass(); r.setRenderTarget(null); r.setViewport(0, 0, X.w, X.h); r.clear(true, true, false); r.render(X.scene, C); X.moved0 = X.moved; X.moved = false;
  }
