/* ---------- graphics: renderer, quality levels, automatic performance ----------
   QUALITY[q] is read by every part that builds things (12-world uses terrain/clouds/water/shadow, 30-fx uses particles).
   Automatic performance: while flying, the render scale moves between .55 and the level's pixel ratio to hold ~60 fps;
   if even the lowest scale stays under 40 fps the level drops one step (the player is told).
   Colour grade: a filmic WWII-theatre look (slightly desaturated, warm highlights, faintly cool shadows, lifted blacks) is
   folded into the tone mapping step, so every lit material gets it for a few ALU ops and no extra pass (Medium and up;
   Low keeps plain ACES). Screen overlays (gfxOverlay, CSS only, compositor-friendly): G-force tunnel greyout / red-out, sun glare and
   lens ghosts (off on Low and touch), rain drops on the lens/canopy (off on Low and touch). */
let THREE = null;
const QUALITY = {
  low: { name: 'Low', dpr: .8, aa: false, shadow: 0, terrain: 112, clouds: 28, parts: 220, draw: 6500, water: 'flat', trees: .35, detail: 0 },
  medium: { name: 'Medium', dpr: 1, aa: false, shadow: 0, terrain: 160, clouds: 60, parts: 450, draw: 9000, water: 'waves', trees: .65, detail: 1 },
  high: { name: 'High', dpr: 1.5, aa: true, shadow: 1024, terrain: 224, clouds: 110, parts: 800, draw: 12000, water: 'waves', trees: 1, detail: 2 },
  ultra: { name: 'Ultra', dpr: 2, aa: true, shadow: 2048, terrain: 288, clouds: 170, parts: 1300, draw: 16000, water: 'waves', trees: 1.4, detail: 3 },
};
const QORDER = ['low', 'medium', 'high', 'ultra'];
const G = { r: null, scene: null, cam: null, q: null, t: 0, scale: 1, viewW: 1, viewH: 1, sun: null, hemi: null, dyn: [], perf: { acc: 0, n: 0, lowT: 0, highT: 0, drops: 0 } };
let V1, V2, V3, V4, QQ, QQ2, M4, EU;   /* scratch objects, made once three.js has loaded */
function loadThree(onProg) {
  return new Promise((ok, fail) => {
    if (window.THREE) { THREE = window.THREE; return ok(); }
    const urls = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
    let i = 0;
    const next = () => { if (i >= urls.length) return fail(new Error('three.js could not load. Check your connection.')); const s = document.createElement('script'); s.src = urls[i++]; s.onload = () => { THREE = window.THREE; ok(); }; s.onerror = next; document.head.appendChild(s); onProg && onProg(.2 + i * .15); };
    next();
  });
}
function initGfx() {
  G.q = QUALITY[S.set.q] || QUALITY.medium;
  V1 = new THREE.Vector3(); V2 = new THREE.Vector3(); V3 = new THREE.Vector3(); V4 = new THREE.Vector3(); QQ = new THREE.Quaternion(); QQ2 = new THREE.Quaternion(); M4 = new THREE.Matrix4(); EU = new THREE.Euler();
  G.r = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: G.q.aa, powerPreference: 'high-performance', stencil: false });
  gfxGrade();
  G.r.outputEncoding = THREE.sRGBEncoding; G.r.toneMapping = THREE.ACESFilmicToneMapping; G.r.toneMappingExposure = 1.05;
  gfxGradeOn(G.q !== QUALITY.low);
  G.r.shadowMap.enabled = !!G.q.shadow; G.r.shadowMap.type = THREE.PCFSoftShadowMap;
  G.scene = new THREE.Scene();
  G.cam = new THREE.PerspectiveCamera(S.set.fov, 1, .5, G.q.draw * 1.2); G.scene.add(G.cam);
  G.hemi = new THREE.HemisphereLight(0xdfeaff, 0x55606a, .55); G.scene.add(G.hemi);
  G.sun = new THREE.DirectionalLight(0xffffff, 1.6); G.sun.castShadow = !!G.q.shadow; G.scene.add(G.sun); G.scene.add(G.sun.target);
  if (G.q.shadow) shadowSetup();
  G.scale = G.q.dpr;
  resizeGfx(); addEventListener('resize', resizeGfx);
}
function shadowSetup() { G.sun.shadow.mapSize.set(G.q.shadow, G.q.shadow); const c = G.sun.shadow.camera; c.left = -160; c.right = 160; c.top = 160; c.bottom = -160; c.near = 10; c.far = 2000; G.sun.shadow.bias = -.0005; G.sun.shadow.normalBias = .05; }
// the sun's shadow box follows the camera so nearby jets and buildings get shadows
function sunFollow(p) { if (!G.q.shadow || !G.sunDir) return; G.sun.position.copy(p).addScaledVector(G.sunDir, 900); G.sun.target.position.copy(p); }
function setQuality(q, auto) {
  if (!QUALITY[q]) return; G.qName = q; if (!auto) { S.set.q = q; saveSoon(); } G.q = QUALITY[q]; G.scale = G.q.dpr;
  G.r.shadowMap.enabled = !!G.q.shadow; G.sun.castShadow = !!G.q.shadow; gfxGradeOn(q !== 'low');
  if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; }
  if (G.q.shadow) shadowSetup();
  G.cam.far = G.q.draw * 1.2; G.cam.updateProjectionMatrix();
  G.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); });
  resizeGfx();
  if (typeof worldQuality === 'function') worldQuality();
  if (typeof fxQuality === 'function') fxQuality();
  if (auto && typeof toast === 'function') toast('Graphics lowered to ' + G.q.name, 'To keep the game smooth. Change it in Settings.');
}
function resizeGfx() {
  const w = innerWidth, h = innerHeight; G.viewW = w; G.viewH = h;
  G.r.setPixelRatio(Math.min(devicePixelRatio || 1, G.scale)); G.r.setSize(w, h, false);
  G.cam.aspect = w / h; G.cam.updateProjectionMatrix();
  const hc = $('hudc'); if (hc) { const d = Math.min(devicePixelRatio || 1, 2); hc.width = w * d; hc.height = h * d; G.hudDpr = d; }
}
// called once a frame while flying with the frame time; steers G.scale and, as a last resort, the quality level
function perfStep(dt) {
  if (!S.set.auto) return;
  const P = G.perf; P.acc += dt; P.n++;
  if (P.acc < 1) return;
  const fps = P.n / P.acc; P.acc = 0; P.n = 0; G.fpsAvg = fps;
  const maxS = Math.min(devicePixelRatio || 1, G.q.dpr);
  if (fps < 52 && G.scale > .55) { G.scale = Math.max(.55, Math.min(G.scale, maxS) - .1); resizeGfx(); P.lowT = 0; }
  else if (fps < 40) { P.lowT++; if (P.lowT >= 4) { P.lowT = 0; const i = QORDER.indexOf(G.qName || S.set.q); if (i > 0) { P.drops++; setQuality(QORDER[i - 1], true); G.scale = Math.max(.7, G.q.dpr * .8); resizeGfx(); } } }
  else if (fps > 58 && G.scale < maxS) { P.highT++; if (P.highT >= 4) { P.highT = 0; G.scale = Math.min(maxS, G.scale + .1); resizeGfx(); } }
  else { P.lowT = 0; P.highT = 0; }
}
// shared materials: one per colour/kind, so hundreds of meshes share a handful of programs
const MATS = new Map();
function mat(color, o = {}) {
  const key = color + '|' + JSON.stringify(o);
  let m = MATS.get(key); if (m) return m;
  const kind = o.kind || 'std'; const p = Object.assign({ color: new THREE.Color(color) }, o); delete p.kind;
  m = kind === 'basic' ? new THREE.MeshBasicMaterial(p) : kind === 'lambert' ? new THREE.MeshLambertMaterial(p) : new THREE.MeshStandardMaterial(Object.assign({ roughness: .75, metalness: .05 }, p));
  MATS.set(key, m); return m;
}
// a soft round glow texture, shared by sprites (engine glow, projectiles, sparks, sun)
let GLOW_TEX = null;
function glowTex() {
  if (GLOW_TEX) return GLOW_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.85)'); g.addColorStop(.6, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); GLOW_TEX = new THREE.CanvasTexture(c); return GLOW_TEX;
}
// a soft puff texture for smoke, dust and clouds
let PUFF_TEX = null;
function puffTex() {
  if (PUFF_TEX) return PUFF_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const r = rng(7);
  for (let i = 0; i < 22; i++) { const px = 64 + r.r(-26, 26), py = 64 + r.r(-22, 22), rad = r.r(18, 36), g = x.createRadialGradient(px, py, 0, px, py, rad); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
  PUFF_TEX = new THREE.CanvasTexture(c); return PUFF_TEX;
}

/* ---------- colour grade (built into the output encoding) ---------- */
// the grade lives in three.js's CustomToneMapping slot: ACES filmic first, then the WWII look. On Low the renderer uses
// plain ACES (switching the tone mapping type makes three.js pick the matching shader variant on recompile).
function gfxGrade() {
  const C = THREE.ShaderChunk; if (!C || C.__sbGrade) return;
  const k = 'vec3 CustomToneMapping( vec3 color ) { return color; }';
  if (C.tonemapping_pars_fragment.indexOf(k) < 0) return;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(k, `vec3 CustomToneMapping( vec3 color ) {
	vec3 c = ACESFilmicToneMapping( color );
	float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
	c = mix( vec3( l ), c, 0.86 );
	c *= mix( vec3( 0.96, 0.99, 1.04 ), vec3( 1.05, 1.0, 0.9 ), smoothstep( 0.02, 0.55, l ) );
	return saturate( c * 0.975 + vec3( 0.004, 0.0035, 0.003 ) );
}`);
  C.__sbGrade = true;
}
function gfxGradeOn(on) { if (!G.r) return; G.r.toneMapping = on && THREE.ShaderChunk.__sbGrade ? THREE.CustomToneMapping : THREE.ACESFilmicToneMapping; G.grade = G.r.toneMapping === THREE.CustomToneMapping; }
/* ---------- screen overlays: G effects, sun glare, rain on the lens ---------- */
const GFXO = { el: null, tun: null, red: null, grey: null, glare: null, ghosts: [], rain: null, rx: null, drops: [], rainT: 0, on: false, sunV: 0, rainK: 0 };
function gfxOverlayInit() {
  if (GFXO.el) return;
  const d = document.createElement('div'); d.id = 'gfxo';
  d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;overflow:hidden;display:none;contain:strict;';
  const lay = (css) => { const e = document.createElement('div'); e.style.cssText = 'position:absolute;pointer-events:none;opacity:0;display:none;will-change:opacity,transform;' + css; e._o = '0'; d.appendChild(e); return e; };
  // tunnel: a big radial vignette that is scaled down to close in
  GFXO.tun = lay('left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;border-radius:50%;background:radial-gradient(circle at center, rgba(0,0,0,0) 22%, rgba(8,8,10,.55) 36%, rgba(6,6,8,.96) 52%, #050506 70%);');
  GFXO.grey = lay('inset:0;background:radial-gradient(circle at center, rgba(70,70,74,.45) 0%, rgba(40,40,44,.8) 70%);');
  GFXO.red = lay('left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax 0 0 -85vmax;border-radius:50%;background:radial-gradient(circle at center, rgba(150,0,0,.25) 10%, rgba(140,0,0,.6) 35%, rgba(90,0,0,.92) 60%);');
  // sun glare: a soft warm veil centred on the sun plus a few lens ghosts along the line through the screen centre
  GFXO.glare = lay('left:0;top:0;width:90vmin;height:90vmin;margin:-45vmin 0 0 -45vmin;border-radius:50%;background:radial-gradient(circle at center, rgba(255,250,235,.85) 0%, rgba(255,236,200,.35) 12%, rgba(255,220,170,.12) 35%, rgba(255,210,160,0) 70%);');
  const gh = [[.09, 'rgba(255,200,140,.22)'], [.05, 'rgba(160,220,255,.2)'], [.14, 'rgba(255,170,120,.12)'], [.03, 'rgba(200,255,220,.25)'], [.2, 'rgba(140,180,255,.08)']];
  GFXO.ghosts = gh.map(([sz, col], i) => { const e = lay(`left:0;top:0;width:${sz * 100}vmin;height:${sz * 100}vmin;margin:${-sz * 50}vmin 0 0 ${-sz * 50}vmin;border-radius:50%;background:radial-gradient(circle at center, ${col} 0%, ${col} 55%, rgba(0,0,0,0) 72%);`); e.k = [.45, .9, 1.3, 1.6, 2.1][i]; return e; });
  // rain: a small canvas scaled up (drops are soft anyway)
  const rc = document.createElement('canvas'); rc.width = 320; rc.height = 180; rc.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;display:none;pointer-events:none;'; rc._o = '0';
  d.appendChild(rc); GFXO.rain = rc; GFXO.rx = rc.getContext('2d');
  document.body.appendChild(d); GFXO.el = d;
}
function gfxOverlayHide() { if (GFXO.el && GFXO.on) { GFXO.el.style.display = 'none'; GFXO.on = false; } }
/* opacity changes only touch the compositor; fully transparent layers are taken out of the page */
const gfxOp = (e, v) => { const t = v < .004 ? '0' : v.toFixed(3); if (e._o !== t) { if (t === '0') e.style.display = 'none'; else if (e._o === '0' || e._o === undefined) e.style.display = 'block'; e._o = t; e.style.opacity = t; } };
// o = { tunnel 0..1, red 0..1, ck bool (cockpit), spd m/s, dt }
function gfxOverlay(o) {
  if (!GFXO.el) gfxOverlayInit();
  if (!GFXO.on) { GFXO.el.style.display = 'block'; GFXO.on = true; }
  const cheap = !G.q || G.q === QUALITY.low || IS_TOUCH, dt = o.dt || 0;
  // G-force: the tunnel closes in and colour drains; negative G floods red from the edges
  /* G-force tunnel vision / red-out are switched off: players read the closing circle as the screen breaking */
  const tn = 0, rd = 0;
  gfxOp(GFXO.tun, Math.min(1, tn * 1.6)); if (tn > .004) GFXO.tun.style.transform = 'scale(' + (1.25 - tn * .7).toFixed(3) + ')';
  gfxOp(GFXO.grey, cheap ? 0 : tn * .85);
  gfxOp(GFXO.red, rd * .85); if (rd > .004) GFXO.red.style.transform = 'scale(' + (1.3 - rd * .6).toFixed(3) + ')';
  // sun glare + ghosts
  let sv = 0, sx = 0, sy = 0;
  if (!cheap && G.sunDir && G.cam) {
    const v = V4.copy(G.sunDir).multiplyScalar(5000).add(G.cam.position).project(G.cam);
    if (v.z < 1 && Math.abs(v.x) < 1.4 && Math.abs(v.y) < 1.4 && G.sunDir.y > -.02) {
      sx = v.x; sy = v.y; const r = Math.hypot(v.x, v.y);
      sv = cl(1 - r / 1.4, 0, 1); sv *= sv;
      // a rough look for terrain between the camera and the sun
      if (typeof groundY === 'function' && typeof WORLD !== 'undefined' && WORLD) { const p = G.cam.position; for (const dd of [150, 500, 1300]) { if (groundY(p.x + G.sunDir.x * dd, p.z + G.sunDir.z * dd) > p.y + G.sunDir.y * dd) { sv = 0; break; } } }
      const wx = typeof WORLD !== 'undefined' && WORLD ? String(WORLD.weather || '') : '', tm = typeof WORLD !== 'undefined' && WORLD ? WORLD.time : 'day';
      sv *= /storm|rain|fog|snow|blizzard|sand|ash|erupt/.test(wx) ? .15 : /cloud|haze/.test(wx) ? .5 : 1;
      sv *= tm === 'night' ? 0 : tm === 'dusk' || tm === 'dawn' ? 1.15 : 1;
    }
  }
  GFXO.sunV = damp(GFXO.sunV, sv, 6, dt);
  const W = G.viewW, H = G.viewH, px = (sx * .5 + .5) * W, py = (-sy * .5 + .5) * H;
  gfxOp(GFXO.glare, GFXO.sunV * (o.ck ? .75 : .6));
  if (GFXO.sunV > .004) {
    GFXO.glare.style.transform = 'translate(' + px.toFixed(0) + 'px,' + py.toFixed(0) + 'px)';
    for (const g of GFXO.ghosts) { g.style.transform = 'translate(' + (W / 2 + (W / 2 - px) * g.k).toFixed(0) + 'px,' + (H / 2 + (H / 2 - py) * g.k).toFixed(0) + 'px)'; gfxOp(g, GFXO.sunV * .9); }
  } else for (const g of GFXO.ghosts) gfxOp(g, 0);
  // rain on the lens / canopy
  const wx = typeof WORLD !== 'undefined' && WORLD ? String(WORLD.weather || '') : '';
  const rainy = !cheap && /rain|storm/.test(wx) && !(typeof WORLD !== 'undefined' && WORLD && WORLD.ceil && G.cam.position.y > WORLD.ceil * .75);
  GFXO.rainK = damp(GFXO.rainK, rainy ? (o.ck ? 1 : .6) : 0, 1.5, dt);
  gfxOp(GFXO.rain, GFXO.rainK);
  if (GFXO.rainK > .01) { GFXO.rainT -= dt; if (GFXO.rainT <= 0) { GFXO.rainT = 1 / 20; gfxRain(o.spd || 0, wx === 'storm' ? 1.6 : 1, o.ck); } }
}
function gfxRain(spd, k, ck) {
  const x = GFXO.rx, D = GFXO.drops, w = 320, h = 180, dt = 1 / 20;
  // new drops land; existing ones slide away from the centre (airflow) faster with speed, then leave
  const want = Math.round(26 * k);
  for (let i = 0; i < 3 && D.length < want; i++) if (R() < .7) D.push({ x: R() * w, y: R() * h, r: rr(1.2, 3.2), a: 0, life: rr(.6, 1.6), t: 0 });
  x.clearRect(0, 0, w, h);
  const flow = cl(spd / 250, 0, 1.4);
  for (let i = D.length - 1; i >= 0; i--) {
    const d = D[i]; d.t += dt; if (d.t > d.life) { D.splice(i, 1); continue; }
    const dx = d.x - w / 2, dy = d.y - h / 2, l = Math.hypot(dx, dy) || 1;
    const v = (ck ? 70 : 40) * flow * (.3 + l / w);
    const ox = d.x, oy = d.y;
    d.x += dx / l * v * dt; d.y += (dy / l * v + (ck ? 0 : 14)) * dt;
    const a = Math.min(1, d.t * 6) * (1 - d.t / d.life) * .55;
    // streak + bead: a lighter body with a dark rim reads as water
    x.strokeStyle = 'rgba(210,225,240,' + (a * .35).toFixed(3) + ')'; x.lineWidth = d.r * .9; x.lineCap = 'round';
    x.beginPath(); x.moveTo(ox, oy); x.lineTo(d.x, d.y); x.stroke();
    x.fillStyle = 'rgba(30,40,55,' + (a * .35).toFixed(3) + ')'; x.beginPath(); x.arc(d.x, d.y, d.r, 0, TAU); x.fill();
    x.fillStyle = 'rgba(235,242,250,' + (a * .6).toFixed(3) + ')'; x.beginPath(); x.arc(d.x - d.r * .25, d.y - d.r * .3, d.r * .55, 0, TAU); x.fill();
  }
}
if (typeof window !== 'undefined') window.SB_GFX = { grade: on => { gfxGradeOn(on); if (G.scene) G.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.needsUpdate = true; }); }); }, overlay: () => GFXO };
