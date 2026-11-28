/* ---------- main renderer, scene switching, adaptive resolution, hub backdrop ---------- */

const SC = { cur: null, all: {}, t: 0, last: 0, needs: true, fpsAcc: 0, fpsN: 0, frameLog: null, overlay: null };
function initMain() {
  const canvas = $('#gl');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  r.outputEncoding = THREE.sRGBEncoding;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.1;
  r.setClearColor(0x0d0a1c, 1);
  GFX.r = r;
  GFX.maxDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  GFX.dpr = GFX.maxDpr;
  window.addEventListener('resize', onResize);
  onResize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); toast('Graphics were reset. Reloading the view…'); });
  requestAnimationFrame(loop);
}
function onResize() {
  GFX.w = window.innerWidth; GFX.h = window.innerHeight;
  GFX.r.setPixelRatio(GFX.dpr);
  GFX.r.setSize(GFX.w, GFX.h, false);
  for (const k in SC.all) if (SC.all[k].resize) SC.all[k].resize(GFX.w, GFX.h);
  SC.needs = true;
}
function setScene(name) {
  const nx = SC.all[name];
  if (SC.cur === nx) return;
  if (SC.cur && SC.cur.exit) SC.cur.exit();
  SC.cur = nx;
  /* only the hub may run below three-quarter resolution */
  if (nx !== SC.all.hub && GFX.dpr < 0.75) { GFX.dpr = 0.75; onResize(); }
  if (nx && nx.enter) nx.enter();
  if (nx && nx.resize) nx.resize(GFX.w, GFX.h);
  SC.needs = true;
}
function loop(now) {
  requestAnimationFrame(loop);
  const ms = now - (SC.last || now);
  SC.last = now;
  /* full-screen overlays (the wheel, the Hall of Fame, the forge) hide the 3D scene, so it rests while they are open */
  if (document.hidden || SC.manual || document.getElementById('wheelfx') || document.getElementById('hallfx') || document.getElementById('forgefx')) return;
  frame(Math.min(0.05, ms / 1000), ms);
}
function frame(dt, ms) {
  SC.t += dt;
  const cur = SC.cur, live = cur && (cur.live || SC.needs) || SC.overlay;
  if (!live) return;
  const w0 = performance.now();
  if (cur && cur.update) cur.update(dt, SC.t);
  const r = GFX.r;
  if (cur && (cur.live || SC.needs)) r.render(cur.scene, cur.camera);
  if (SC.overlay) SC.overlay.draw(dt, SC.t);
  SC.needs = false;
  if (SC.frameLog) SC.frameLog.push([ms, performance.now() - w0]);
  if (!SC.manual) adaptRes(ms, cur && cur.live);
}
/* drop the resolution when frames are slow (school Chromebooks), raise it again when there is headroom */
function adaptRes(ms, live) {
  if (!live || ms <= 0 || ms > 200) return;
  SC.fpsAcc += ms; SC.fpsN++;
  if (SC.fpsN < 90) return;
  const avg = SC.fpsAcc / SC.fpsN;
  SC.fpsAcc = 0; SC.fpsN = 0;
  GFX.frameMs = avg;
  let d = GFX.dpr;
  /* the hub's lair is only a backdrop behind the menus, so on a slow machine it may drop further than a pack opening */
  const lo = SC.cur && SC.cur === SC.all.hub ? 0.5 : 0.75;
  if (avg > 30 && d > lo) d = Math.max(lo, d - 0.25);
  else if (avg < 18 && d < GFX.maxDpr) d = Math.min(GFX.maxDpr, d + 0.25);
  if (d < 0.75 && !(SC.cur && SC.cur === SC.all.hub)) d = 0.75;
  if (d !== GFX.dpr) { GFX.dpr = d; onResize(); }
}
function gradientTexture(stops, h) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = h || 256;
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, cv.height);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  x.fillStyle = g; x.fillRect(0, 0, 4, cv.height);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding;
  return t;
}
function starField(n, rad, size, colors) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = rad * (0.7 + Math.random() * 0.3);
    pos[i * 3] = Math.cos(a) * s * rr; pos[i * 3 + 1] = Math.abs(u) * rr * 0.8 + 2; pos[i * 3 + 2] = Math.sin(a) * s * rr;
    const c = lin(colors[i % colors.length]);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size, map: dotTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }));
}
let CARD_BACK_TEX = null;
function cardBackTexture() {
  if (CARD_BACK_TEX) return CARD_BACK_TEX;
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 358;
  drawCardBack(cv.getContext('2d'), 256);
  CARD_BACK_TEX = new THREE.CanvasTexture(cv); CARD_BACK_TEX.encoding = THREE.sRGBEncoding; CARD_BACK_TEX.anisotropy = 4;
  return CARD_BACK_TEX;
}
