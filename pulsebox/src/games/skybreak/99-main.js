/* ---------- boot and the frame loop ----------
   Debug views for building parts in isolation (no menus): ?view=world&map=bay&time=day&weather=storm (orbiting camera,
   arrow keys/drag to move), ?view=jets (every aircraft in a row), ?view=cockpit. */
const QS = new URLSearchParams(location.search), VIEW = QS.get('view') || '';
const LOOP = { last: 0, fpsT: 0, frames: 0, fps: 0, errs: 0, playT: 0, dbg: null };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, Math.max(0, (now - (LOOP.last || now)) / 1000)); LOOP.last = now;
  try {
    G.t += dt;
    if (LOOP.dbg) LOOP.dbg(dt);
    else if (typeof PLAY !== 'undefined' && PLAY && typeof stepMatch === 'function') { stepMatch(dt); perfStep(dt); }
    else if (typeof menuStep === 'function') menuStep(dt);
    if (typeof netLobbyStep === 'function' && !(typeof PLAY !== 'undefined' && PLAY)) netLobbyStep(dt);
    if (typeof WORLD !== 'undefined' && WORLD && typeof stepWorld === 'function') stepWorld(dt, G.cam.position);
    if (typeof stepFx === 'function') stepFx(dt);
    if (typeof PLAY !== 'undefined' && PLAY && typeof hudStep === 'function') hudStep(dt);
    const ui = typeof UI !== 'undefined' ? UI : null;
    if (ui && ui.scene && ui.cam) G.r.render(ui.scene, ui.cam); else G.r.render(G.scene, G.cam);
    LOOP.frames++; LOOP.fpsT += dt; if (LOOP.fpsT >= .5) { LOOP.fps = Math.round(LOOP.frames / LOOP.fpsT); LOOP.frames = 0; LOOP.fpsT = 0; }
    if (saveT > 0) { saveT += dt; if (saveT > .6) save(); }
  } catch (e) { LOOP.errs++; if (LOOP.errs < 6) console.error(e); }
}
// debug view: a world with a free orbit camera
async function debugWorld() {
  await buildWorld(QS.get('map') || 'bay', { time: QS.get('time') || 'day', weather: QS.get('weather') || 'clear', seed: +(QS.get('seed') || 1) });
  const cam = { yaw: 0, pitch: -.15, d: 0, x: 0, y: +(QS.get('y') || 600), z: 0 }, keys = {};
  addEventListener('keydown', e => { keys[e.code] = true; }); addEventListener('keyup', e => { keys[e.code] = false; });
  let drag = null; addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { drag = null; });
  addEventListener('pointermove', e => { if (!drag) return; cam.yaw -= (e.clientX - drag[0]) * .005; cam.pitch = cl(cam.pitch - (e.clientY - drag[1]) * .005, -1.5, 1.5); drag = [e.clientX, e.clientY]; });
  window.SB_CAM = cam;
  LOOP.dbg = dt => {
    const sp = keys.ShiftLeft ? 900 : 250, f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    cam.x += (-Math.sin(cam.yaw) * f + Math.cos(cam.yaw) * s) * sp * dt; cam.z += (-Math.cos(cam.yaw) * f - Math.sin(cam.yaw) * s) * sp * dt; cam.y += ((keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0)) * sp * dt;
    if (QS.get('orbit')) { cam.yaw += dt * .08; cam.x = Math.sin(cam.yaw) * 1800; cam.z = Math.cos(cam.yaw) * 1800; }
    G.cam.position.set(cam.x, cam.y, cam.z); G.cam.rotation.set(cam.pitch, cam.yaw, 0, 'YXZ'); sunFollow(G.cam.position);
  };
}
async function debugJets() {
  G.scene.background = new THREE.Color('#8fb4d8'); G.sunDir = new THREE.Vector3(.4, .8, .3).normalize(); G.sun.position.copy(G.sunDir).multiplyScalar(500);
  const row = JETS.map((j, i) => { const g = makeJet(j.id, { paint: QS.get('paint') || 'p0', engine: QS.get('engine') || 'e0', trail: 't0', cockpit: 'c0', fx: 'f0' }, +(QS.get('lod') || 0)); g.position.set((i % 6) * 28 - 70, 0, Math.floor(i / 6) * 34 - 50); g.rotation.y = +(QS.get('ry') || 2.4); G.scene.add(g); return g; });
  window.SB_JETS = row; let t = 0;
  LOOP.dbg = dt => { t += dt; row.forEach(g => g.userData.setFx && g.userData.setFx({ thr: .5 + .5 * Math.sin(t), boost: Math.sin(t) > .6, t, bank: Math.sin(t * .7), dmg: +(QS.get('dmg') || 0), spd: 150 + 100 * Math.sin(t), g: 1 + 3 * Math.max(0, Math.sin(t * .7)), ground: false, gear: .5 + .5 * Math.sin(t * .4), hover: .5 + .5 * Math.sin(t * .3), vec: Math.sin(t) })); G.cam.position.set(+(QS.get('cx') || 0), +(QS.get('cy') || 60), +(QS.get('cz') || 120)); G.cam.lookAt(0, 0, 0); };
}
async function debugCockpit() {
  await buildWorld(QS.get('map') || 'bay', { time: 'day', weather: 'clear', seed: 1 });
  const ck = makeCockpit(QS.get('ck') || 'c0', QS.get('jet') || 'j0'); G.cam.add(ck); G.cam.position.set(0, 700, 0); let t = 0;
  LOOP.dbg = dt => { t += dt; G.cam.rotation.set(Math.sin(t * .3) * .2, t * .1, Math.sin(t * .5) * .4, 'YXZ'); updateCockpit(ck, { spd: 160 + 40 * Math.sin(t), alt: 700, thr: .7, boost: .5 + .5 * Math.sin(t), hp: .8, heading: t * .1, gear: 1, vs: Math.sin(t) * 3, aoa: .1, flaps: .5, hover: 0, pitch: Math.sin(t * .3) * .2, roll: Math.sin(t * .5) * .4, warn: Math.sin(t) > .7 ? 'lock' : '', heat: .3, darts: 3, dartsMax: 4, lock: .5, t }); };
}
async function boot() {
  const bar = $('bootBar'), tip = $('bootTip'), prog = k => { if (bar) bar.style.width = Math.round(k * 100) + '%'; };
  const tips = ['Fuelling up…', 'Checking the weather…', 'Clearing the runway…', 'Pre-flight checks…'];
  let ti = 0; const tipT = setInterval(() => { if (tip) tip.textContent = tips[++ti % tips.length]; }, 900);
  try {
    loadSave(); prog(.1);
    await loadThree(prog); prog(.55);
    $('ui').innerHTML = '';
    initGfx(); if (typeof initFx === 'function') initFx(); prog(.65);
    if (VIEW === 'world') await debugWorld();
    else if (VIEW === 'jets') await debugJets();
    else if (VIEW === 'cockpit') await debugCockpit();
    else { if (typeof initInput === 'function') initInput(); if (typeof initUI === 'function') await initUI(k => prog(.65 + k * .35)); }
    prog(1); clearInterval(tipT);
    setTimeout(() => { const b = $('boot'); if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 600); } }, 200);
    if (saveRecovered && typeof toast === 'function') toast('Save restored from backup', 'The main copy was damaged; your backup was loaded.', '#ffb238');
    requestAnimationFrame(frame);
    addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (typeof PLAY !== 'undefined' && PLAY && !PLAY.online && typeof pauseMatch === 'function') pauseMatch(true); if (typeof AU !== 'undefined' && AU.ctx) AU.ctx.suspend(); } else if (typeof AU !== 'undefined' && AU.ctx) AU.ctx.resume(); });
    addEventListener('pagehide', () => save());
    window.SB_READY = true;
  } catch (e) {
    clearInterval(tipT); console.error(e);
    if (tip) tip.innerHTML = 'Could not start: ' + esc(e.message || e) + '<br><button onclick="location.reload()">Try again</button>';
  }
}
// hooks for the automated tests
window.SB = { get S() { return S; }, get PLAY() { return typeof PLAY !== 'undefined' ? PLAY : null; }, get WORLD() { return typeof WORLD !== 'undefined' ? WORLD : null; }, G, JETS, MAPS, MODES, fps: () => LOOP.fps, errs: () => LOOP.errs, save, loadSave,
  start: c => startMatch(c), quit: s => quitMatch(s), GW, MD, gmRwLocal, gmSurf, gmApproach, gmVapp, gmThr: gmThrFor, gmSpawnDrone, get JETBY() { return JETBY; }, get COS() { return COS; }, xpFor: l => xpFor(l), pause: on => pauseMatch(on), rematch: () => rematch(), get IN() { return IN; }, get TOUCH_IN() { return TOUCH_IN; }, get NET() { return NET; }, get CAM() { return CAM; },
  step(dt, n = 1) { for (let i = 0; i < n; i++) { G.t += dt; stepMatch(dt); if (typeof stepFx === 'function') stepFx(dt); } }, setQuality: q => setQuality(q), gy: (x, z) => groundY(x, z), dart: (c, t) => launchDart(c, t), darts: () => CB.darts, wc: (p, r) => worldCollide(p, r), net: { host: c => netHost(c), join: c => netJoin(c), quick: m => netQuick(m), start: () => netStart(), leave: () => netLeave(), set: c => netSetLobby(c), ready: o => netReady(o) } };
boot();
