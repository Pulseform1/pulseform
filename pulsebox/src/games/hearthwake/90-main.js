  /* ---------- start-up, the main loop, keeping itself fast, and hooks for the tests ---------- */
  const PREF = { q: -1, autoq: -1, calm: false, guide: true, vol: .75, mus: .5, grid: false, follow: true, auto: true };
  // whose eyes the world is drawn through
  const VIEW = () => S.o.human >= 0 ? S.o.human : 0;
  let ready = false, failed = '', lastF = 0;
  GAME.reset = () => {}; GAME.update = () => {}; GAME.bot = () => {}; GAME.key = () => {}; GAME.esc = () => true; GAME.onPause = () => {};
  const TEST = GAME.test = { hold: false };
  /* Watching its own speed: if frames keep coming slowly the picture gets a little softer, and after that simpler.
     Only frames where nothing big was being built count. */
  const PACE = { sum: 0, n: 0, slow: 0, idle: 0, skip: 0 };
  function paceStep(ms, busyF) {
    if (document.hidden || ms > 400 || busyF) return; PACE.sum += ms; if (++PACE.n < 80) return; const a = PACE.sum / PACE.n; PACE.sum = PACE.n = 0; PACE.avg = a; if (a < 36) { PACE.slow = 0; return; } if (++PACE.slow < 2) return; PACE.slow = 0; const s = X.scale || 1; if (s > .72) { X.scale = Math.max(.7, s - .15); sizeGL(); } else if (X.q > 0 && PREF.q < 0) PACE.down = true;
  }
  // everything one frame does, apart from deciding whether to draw it
  function step1(dt, now) { if (UI.title) titleStep(dt); playStep(dt); laterStep(dt); inputStep(dt); drawWorld(dt); if (!X.skip) leadDraw(dt); drawLabels(dt); const v = CAM.x + CAM.z * 7 + CAM.d * 3; if (UI.miniB !== v && !UI.title && me() >= 0) { UI.miniB = v; miniView(); } musicStep(); newsStep(now); }
  function frame() {
    const now = performance.now(), ms = now - (lastF || now), dt = Math.min(.1, ms / 1000); if (!ready || TEST.hold || !S || X.lost) { lastF = now; return; }
    // nothing moving and nobody touching: every second frame is enough for water and flames
    const still = !X.moved && !PLAY.on && !CAM.fly && !FX.p.length && now - (UI.act || 0) > 2500 && !UI.title && LEADS.on < 0; if ((still || (LEADS.on >= 0 && X.q < 3)) && (PACE.skip ^= 1)) return; lastF = now; step1(dt, now); if (!still && LEADS.on < 0) paceStep(ms, performance.now() - now > 120 || UI.busy);
    if (PACE.down && !UI.busy && !PLAY.on && !UI.ovOn && !UI.sel) { PACE.down = false; PREF.autoq = X.q - 1; savePref(); setQual(X.q - 1); }
  }
  // for tests: n frames of game time at once, and only the last one is drawn
  TEST.step = (n = 1, dt = 1 / 30) => { for (let i = 0; i < n; i++) { X.skip = TEST.nodraw || i < n - 1; step1(dt, performance.now()); } X.skip = false; };
  let newsT = 0; function newsStep(now) { if (now - newsT < 300) return; newsT = now; if (UI.note.length && PARTS.news) drawNews(); if (UI.title || !S || me() < 0) return; if (!UI.busy && !PLAY.on) { guideTick(); warmThumbs(); } }
  // for tests: one leader with a set face, drawn at once
  TEST.leadShot = (f, mood, talk, zoom) => { LEADS.on = f; LEADS.shown = -1; for (let i = 0; i < 2; i++) leadDraw(.016); LEADS.in = 1; const u = LEADS.u; X.r.clear(); LEADS.fix = { mood, talk, zoom }; leadDraw(.016); LEADS.fix = null; };
  GAME.draw = () => frame();
  // drawn once before anything else, so there is never an empty page
  const splash = h => part('splash', 'title dk', `<div class="lft"><h1 class="logo">Hearthwake</h1>${h}</div>`);
  async function boot() {
    const tm = TEST.times = {}, t0 = performance.now(), mark = k => { tm[k] = Math.round(performance.now() - t0); };
    try {
      const q = new URLSearchParams(location.search); loadPref(); if (q.get('q')) PREF.q = +q.get('q'); else if (PREF.q < 0 && PREF.autoq >= 0) PACE.start = PREF.autoq; domInit(); inputInit0(); splash('<p style="font-size:18px">Lighting the lamps…</p>'); await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'); const own = PREF.q; if (PREF.q < 0 && PACE.start >= 0) PREF.q = PACE.start; mark('three'); initGL(); PREF.q = own; shadowInit(); matSheet(); mark('sheet'); treesInit(); armyInit(); fxInit(); labelsInit(); mark('models'); X.each.push(dt => { VUM = vuStep(dt); fxStep(dt); }); inputInit(); if (TEST.stop || q.get('stop')) { part('splash', '', null); return; } await new Promise(r => setTimeout(r, 30)); showTitle('main'); part('splash', '', null); mark('title');
    } catch (e) { console.error(e); failed = String(e && e.message || e); if (HW) splash(`<p style="font-size:17px;max-width:440px">${failed === 'webgl2' ? 'This game needs WebGL 2, and this browser does not have it switched on. A newer browser will do it.' : 'Something went wrong while starting. Check your connection and load the page again.'}</p><button class="b g" onclick="location.reload()">Try again</button>`); }
  }
  // the kit starts its own things on Space, so keys on the title stay with this page
  function inputInit0() { for (const k of ['pointermove', 'pointerdown', 'wheel', 'keydown']) addEventListener(k, () => { UI.act = performance.now(); }, { passive: true, capture: true }); const keep = () => { if (ready && S && me() >= 0 && !UI.title && !UI.busy && !S.over && !TEST.stop) saveGame('now'); }; addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { lastF = 0; if (document.hidden) keep(); }); }
  const booting = typeof document === 'undefined' ? null : boot();
  Object.defineProperties(TEST, Object.getOwnPropertyDescriptors({ get S() { return S; }, get X() { return X; }, get U() { return U; }, get EV() { return EV; }, set EV(v) { EV = v; }, get VUM() { return VUM; }, LD, CAM, SKY, UI, PLAY, PREF, PACE, LB, PARTS, ACT, VU, NEW, LEADS, SN, SFX, voice, musicStep, musicMood, soundInit, booting, newGame, initLand, placeInit, PL, TR, touchTile, B, within, hexDist, hexX, hexZ, WARDS, IMPS, IMPI, WONS, RES, NATW, ARMY, ARMK, AR, FX, FACS, UNITS, armyBegin, armyEnd, squad, fxStep, rawY, hexC, burst, drawWorld, jumpTo, flyTo, passTurn, startTurn, seeAll, paintOwners, paintTiles, shadowInit, enterWorld, enterPlay, startGame, showTitle, setQual, selectUnit, selectCity, todo, nextThing, endTurn, playAll, refresh, tapTile, toScreen, groundY, openTalk, leadGeo, openStars, openTrad, openRealm, openWins, openLog, openTale, openDawn, openEnd, openMenu, closeOv, packGame, loadGame, attack, takeEvents, POPS, LATER, spawn, declare, vuSync, ME, me, citiesOf, unitsOf, growTiles, settleFamily, bestWork, think, thumb, thumbs: () => THUMB, sfx, frame, tileTip, tipFor, showTip, oddsTip, preview, foes, legacy, GIFTS, TALES, go() { ready = true; } }));
})();
