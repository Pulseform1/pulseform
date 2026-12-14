/* ---------- boot and the frame loop ---------- */
// championship skins: one exclusive skin for every championship (each 100 levels)
const CHAMP_THEMES = ['gold', 'prism', 'solar', 'void', 'storm', 'crystal', 'amethyst', 'fire', 'ice', 'rose', 'neon', 'cyber'];
function fillSkins() {
  SKINS.forEach(s => { SKINBY[s.id] = s; });
  for (let k = 1; k <= 80; k++) SKINBY['cs' + k] = { id: 'cs' + k, name: (k === 80 ? 'Deadeye Crown' : `Champion ${ROMAN(k)}`), theme: CHAMP_THEMES[(k - 1) % CHAMP_THEMES.length], price: 0, r: 5, champ: k };
}
const LOOP = { last: 0, fpsT: 0, frames: 0, fps: 0, hudT: 0, playT: 0, errs: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, Math.max(0, (now - (LOOP.last || now)) / 1000)); LOOP.last = now;
  try {
    G.t += dt;
    if (PLAY && !UI.cur) { if (PLAY.state !== 'paused') stepPlay(dt); if (PLAY && PLAY.state !== 'end') LOOP.playT += dt; }
    else menuStep(dt);
    for (let i = 0; i < G.dyn.length; i++) { const o = G.dyn[i]; o.userData.step && o.userData.step(o, G.t, dt); }
    stepFx3(PLAY ? dt * PLAY.slow : dt); stepWeather(dt); stepOverlay(dt);
    if (!UI.cur || UI.cur === 'res' || FX2.pops.length) drawOverlay(); else if (LOOP.ovClear !== UI.cur) { drawOverlay(); LOOP.ovClear = UI.cur; }
  } catch (e) { LOOP.errs++; if (LOOP.errs < 5) console.error(e); }
  // drawing, then the HUD and the autosave, each guarded on its own: one bad frame in one part must never stop the others (a render error used to skip saving)
  try { G.r.render(G.scene, G.cam); } catch (e) { LOOP.errs++; if (LOOP.errs < 5) console.error(e); }
  try {
    LOOP.hudT -= dt; if (LOOP.hudT <= 0 && PLAY) { LOOP.hudT = .1; hudUpdate(); }
    LOOP.frames++; LOOP.fpsT += dt; if (LOOP.fpsT >= .5) { LOOP.fps = Math.round(LOOP.frames / LOOP.fpsT); LOOP.frames = 0; LOOP.fpsT = 0; const f = $('hFps'); if (f) f.textContent = S.set.fps ? LOOP.fps + ' fps' : ''; }
    // autosave: soon after anything changes, and every 20 s of play
    if (saveT > 0) { saveT += dt; if (saveT > .6) save(); }
    if (LOOP.playT > 20) { S.st.playMs += Math.round(LOOP.playT * 1000); LOOP.playT = 0; save(); }
  } catch (e) { LOOP.errs++; if (LOOP.errs < 5) console.error(e); }
}
async function boot() {
  const bar = $('bootBar'), tip = $('bootTip'), prog = k => { if (bar) bar.style.width = Math.round(k * 100) + '%'; };
  const tips = ['Calibrating optics…', 'Charging blasters…', 'Waking the zombies…', 'Seeding 8,000 levels…'];
  let ti = 0; const tipT = setInterval(() => { if (tip) tip.textContent = tips[++ti % tips.length]; }, 900);
  try {
    loadSave(); fillSkins(); rollChallenges('daily'); rollChallenges('weekly'); prog(.15);
    for (const k of ['bl', 'sc', 'tr', 'sk', 'ch', 'av', 'bn']) if (!S.owned[k].includes(S.eq[k])) S.eq[k] = S.owned[k][0];
    await loadThree(prog); prog(.7);
    V1 = new THREE.Vector3(); V2 = new THREE.Vector3(); V3 = new THREE.Vector3(); QQ = new THREE.Quaternion();
    $('ui').innerHTML = '<div id="scr" class="panel scr"></div><div id="hud" class="hud" style="display:none"></div><div id="modal" class="modal"></div><div id="toasts"></div>';
    document.body.classList.toggle('touch', TOUCH);
    initGfx(); initFx3(); bindPlayInput(); bindUI(); prog(.9);
    go('home'); music('menu');
    prog(1); clearInterval(tipT);
    setTimeout(() => { const b = $('boot'); if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 600); } }, 250);
    if (saveRecovered) toast('Save restored from backup', 'The main copy was damaged; your backup was loaded.', '#ffb020');
    requestAnimationFrame(frame);
    addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (PLAY && PLAY.state === 'aim') pauseGame(); if (AU.ctx) AU.ctx.suspend(); } else if (AU.ctx) AU.ctx.resume(); });
    addEventListener('pagehide', () => save());
  } catch (e) {
    clearInterval(tipT); console.error(e);
    if (tip) tip.innerHTML = 'Could not start: ' + esc(e.message || e) + '<br><button onclick="location.reload()">Try again</button>';
  }
}
// hooks for the automated tests (read-only views plus a few shortcuts)
window.DE = { look: () => ({ mood: LOOK.mood && LOOK.mood.id, v: LOOK.v, terrain: LOOK.terrain, marks: LOOK.marks, clouds: LOOK.clouds }),
  get S() { return S; }, get PLAY() { return PLAY; }, get UI() { return UI; }, get MENU() { return MENU; }, G, level, genLevel, validateLevel, ACH, BLASTERS, LEVEL_MAX, ACT,
  play: n => playCampaign(n), mode: (id, o) => runMode(id, o), go, save, loadSave, fps: () => LOOP.fps, errs: () => LOOP.errs,
  aimAt(p) { const P = PLAY, c = G.cam.position, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); },
  skipIntro() { if (PLAY && PLAY.state === 'intro') { PLAY.introT = 9; } },
  targetPos(i = 0) { const o = PLAY.objs.filter(o => o.alive && o.active && !o.t.friendly && !o.t.immune)[i]; return o ? o.hits[o.aim || 0].o.getWorldPosition(new THREE.Vector3()) : null; },
  fire() { beginHold('test', 0, 0); IN.holdT = 1; endHold(); },
  step(dt) { if (PLAY) { stepPlay(dt); stepFx3(dt); for (const o of G.dyn) o.userData.step && o.userData.step(o, G.t, dt); } },
  puzzleLevel, MODE_INFO, SCREENS, get IN() { return IN; }, get MENU() { return MENU; },
};
boot();
