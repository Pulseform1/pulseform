  /* ---------- start-up, the kit's hooks, and hooks for the tests ---------- */
  const PREF = { q: -1, calm: false, guide: true, vol: .8, mus: .6 };
  const VIEW = () => S.o.human >= 0 ? S.o.human : 0;
  let ready = false, failed = '';
  GAME.reset = () => {}; GAME.update = () => {}; GAME.bot = () => {}; GAME.key = () => {};
  let lastF = 0; GAME.draw = () => { const now = performance.now(), dt = Math.min(.1, (now - (lastF || now)) / 1000); lastF = now; if (ready && !TEST.hold) drawWorld(dt); };
  const TEST = GAME.test = { hold: false };
  async function boot() {
    try { const q = new URLSearchParams(location.search); if (q.get('q')) PREF.q = +q.get('q'); await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'); initGL(); shadowInit(); matSheet(); treesInit(); armyInit(); fxInit(); ready = false; }
    catch (e) { console.error(e); failed = String(e && e.message || e); }
  }
  const booting = typeof document === 'undefined' ? null : boot();
  Object.defineProperties(TEST, Object.getOwnPropertyDescriptors({ get S() { return S; }, get X() { return X; }, LD, CAM, SKY, get U() { return U; }, booting, newGame, initLand, placeInit, PL, TR, touchTile, B, within, hexDist, hexX, hexZ, WARDS, IMPS, IMPI, WONS, RES, NATW, ARMY, ARMK, AR, FX, FACS, UNITS, armyBegin, armyEnd, squad, fxStep, rawY, hexC, burst, drawWorld, jumpTo, flyTo, passTurn, startTurn, get EV() { return EV; }, set EV(v) { EV = v; }, seeAll, paintOwners, paintTiles, shadowInit, go() { ready = true; } }));
})();
