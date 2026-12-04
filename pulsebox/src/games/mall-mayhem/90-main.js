// The main loop and boot. Runs last so every minigame file has registered itself first.
let lastT = 0, perf = { n: 0, sum: 0, t: 0, worst: 0 };
function localInput(p) {
  const o = p.input;
  if (G.paused && !G.online) { o.mx = o.my = 0; o.jump = o.act = o.sprint = o.jumpP = o.actP = false; return; }
  o.mx = IN.mx; o.my = IN.my; o.jump = IN.jump; o.act = IN.act; o.sprint = IN.sprint; o.jumpP = IN.jumpP; o.actP = IN.actP;
}
function simulate(dt) {
  const inGame = G.screen === 'game';
  for (const p of G.players) {
    if (p.local) { if (!inGame) continue; localInput(p); stepPlayer(p, dt); applyConveyor(p, dt); }
    else if (p.bot && G.host) {
      const useMg = G.mg && G.mg.bot && !G.roam && G.s.phase === 'play';
      const inp = useMg ? G.mg.bot(G, p, dt) : botWander(G, p, dt);
      applyBotInput(p, inp || {}); stepPlayer(p, dt); applyConveyor(p, dt);
    } else if (p.remote || (p.bot && !G.host)) stepRemote(p, dt);
  }
  if (!inGame) return;
  if (G.host) {
    if (G.mg) roundUpdate(dt);
    if (G.roam) roamUpdate(dt);
    if (G.mg && !G.roam) eventEntsUpdate(dt);
    matchUpdate(dt);
  } else {
    netEntLerp(dt);
    eventsTick(dt, null);
    if (G.roam) roamUpdate(dt);
  }
  if (G.mg && G.s.phase === 'play') {
    G.mgT = (G.mgT || 0) + dt;
    if (!G.host && G.s.time != null) { const want = G.mg.dur - G.s.time, d = want - G.mgT; G.mgT += Math.abs(d) > .6 ? d : d * .1; }
  }
  if (G.mg && G.mg.tick) G.mg.tick(G, dt);
  // spectating: follow someone still in when you're out
  if (G.me && G.me.out && (!G.spectate || G.spectate.out)) nextSpectate();
  if (G.me && !G.me.out) G.spectate = null;
}
function frame(ts) {
  requestAnimationFrame(frame);
  const t = ts / 1000; let dt = lastT ? t - lastT : 1 / 60; lastT = t;
  if (dt > .1) dt = .1;
  G.dt = dt; G.t += dt; G.frame++;
  readInput();
  const sims = G.paused && !G.online ? 0 : dt > 1 / 30 ? 2 : 1;
  for (let i = 0; i < sims; i++) simulate(dt / sims);
  if (G.screen !== 'game' && G.level && !G.camFocus) { const a = G.menuCam ? (G.menuCam.a += dt * .03) : 0; G.camFixed = [MALL.w * .42 + Math.cos(a) * 18, MALL.h * .5 + Math.sin(a) * 10]; }
  updateFx(dt); updateCamera(dt);
  G.cam.shake = Math.max(0, G.cam.shake - dt * 2.5);
  const t0 = performance.now();
  drawScene();
  autoQuality(performance.now() - t0, dt);
  hudUpdate(dt);
  netTick(dt);
}
// Auto graphics: if frames run slow for a few seconds, drop the pixel ratio and the extras.
function autoQuality(drawMs, dt) {
  if (S.set.quality !== 'auto' || G.screen !== 'game') { perf.n = perf.sum = 0; return; }
  perf.n++; perf.sum += dt; perf.t += dt;
  if (perf.t < 4) return;
  const avg = perf.sum / perf.n; perf.n = perf.sum = perf.t = 0;
  const q = G.quality;
  if (avg > 1 / 40 && q !== 'low') { G.autoQ = q === 'high' ? 'medium' : 'low'; G.quality = G.autoQ; resize(); }
}
function boot() {
  S = load();
  AU.vol.mus = S.set.mus; AU.vol.sfx = S.set.sfx;
  G.autoQ = (navigator.hardwareConcurrency || 4) <= 4 || /CrOS/.test(navigator.userAgent) ? 'medium' : 'high';
  G.quality = S.set.quality === 'auto' ? G.autoQ : S.set.quality;
  resize(); addEventListener('resize', resize);
  setupTouch();
  if ('ontouchstart' in window && matchMedia('(pointer: coarse)').matches) { G.touch = true; document.body.classList.add('touch'); }
  rollChallenges();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (G.screen === 'game' && !G.online && !G.paused) togglePause(true); } });
  addEventListener('pagehide', save);
  const bb = $('#bootBar'); if (bb) bb.style.width = '100%';
  setTimeout(() => { const b = $('#boot'); if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 500); } }, 250);
  setScreen('menu');
  requestAnimationFrame(frame);
  // test hook for the automated checks (tools/test-mall-mayhem.mjs); harmless for players
  window.__mm = { G, S: () => S, bus, MGS, MG_LIST, startMatch, loadRound, setScreen, EVENTS, startEvent, NET };
}
boot();
