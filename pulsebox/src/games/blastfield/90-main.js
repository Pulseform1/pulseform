  /* ---------- the kit hooks, the start-up, and hooks for the tests ---------- */
  let booted = false, FRZ = false, NOHUD = false;
  function boot() { if (booted) return; booted = true; loadSave(); bindInput(); netSetup(); }
  (async () => { try { if (typeof document === 'undefined') return; await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'); boot(); initGfx(); genWorld(7); allDirty(); buildMini(); ready = true; } catch (e) { console.error(e); failed = true; } })();
  GAME.reset = () => { boot(); MP.hide(); if (online) { MP.leave(); online = false; } G = null; OTH = {}; scr = 'menu'; panel = 'home'; paused = false; if (X) clearModels(); if (!K.bot && /[?&]room=/.test(location.search)) openLobby(); };
  GAME.update = dt => {
    for (const q of toasts) q.t -= dt; if (toasts.length && toasts[0].t <= 0) toasts.shift();
    if (scr !== 'play' || !G || !ready || FRZ) return; if (paused && !online) return;
    acc += Math.min(dt, .1); let n = 0; while (acc >= 1 / 60 && n++ < 4) { readInput(); simTick(1 / 60); acc -= 1 / 60; } if (n > 4) acc = 0;
    modeTick(dt); netFrame(dt);
  };
  GAME.draw = g => {
    const now = performance.now(), dt = Math.min(.1, (now - (lastDraw || now)) / 1000), V = K.view; lastDraw = now;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); zones.length = 0;
    if (!ready) { g.fillStyle = '#0d1520'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); tx(g, failed ? 'Could not load the 3D engine. Check your connection and reload.' : 'LOADING', 640, 360, failed ? 22 : 34, '#fff'); return; }
    renderFrame(FRZ ? 0 : dt); { const vg = g.createRadialGradient(640, 360, 330, 640, 360, 820); vg.addColorStop(0, 'rgba(20,14,8,0)'); vg.addColorStop(1, 'rgba(20,14,8,.38)'); g.fillStyle = vg; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
    if (NOHUD === 2) { const gr = g.createLinearGradient(0, V.y1 - 300, 0, V.y1); gr.addColorStop(0, 'rgba(6,12,20,0)'); gr.addColorStop(1, 'rgba(6,12,20,.78)'); g.fillStyle = gr; g.fillRect(V.x0, V.y1 - 300, V.x1 - V.x0, 300); tx(g, 'BLASTFIELD', V.x0 + 56, V.y1 - 112, 96, '#fff', 'left'); tx(g, 'Every wall breaks.', V.x0 + 62, V.y1 - 46, 30, GAME.accent, 'left', true); }
    if (K.bot || NOHUD) return;
    if (scr === 'play' && G) drawHud(g); else drawMenu(g);
  };
  GAME.down = (x, y, e) => pointerDown(x, y, e);
  GAME.move = (x, y, e) => { if (e && e.pointerType === 'touch' && scr === 'play') touchMove(x, y, e.pointerId); else { mx = x; my = y; } };
  GAME.up = (x, y, e) => { if (e && e.pointerType === 'touch') touchUp(e.pointerId); };
  GAME.key = keyEvent;
  GAME.esc = () => { if (spawnOpen) { openSpawn(false); return true; } if (scr === 'play' && G && !G.over) { paused = !paused; if (!paused) lockNow(); return true; } if (scr === 'menu' && panel !== 'home') { panel = 'home'; return true; } return false; };
  GAME.bot = () => {};
  GAME.test = { get G() { return G; }, get X() { return X; }, get ready() { return ready; }, get scr() { return scr; }, get LM() { return LM; }, ME, IN, SV, WPN, MISSIONS, keys, startGame, hostEdit, simTick, readInput, renderFrame, enterVeh, leaveVeh, endRound, toMenu, worldHash, countTarget, topAt, keyEvent,
    get dirty() { return dirty.size; }, get lite() { return LITE; }, setLite: v => { SV.lite = v ? 1 : 0; applyQ(); }, setQ: n => { SV.lite = n; applyQ(); }, qMode: () => qMode(), get pr() { return X.pr; }, unpause: () => { paused = false; }, lobby: () => openLobby(), get map() { return worldMap; }, applyEnv: m => applyEnv(m), reqSpawn: k => reqSpawn(k), openSpawn: v => openSpawn(v), get spawnOpen() { return spawnOpen; }, thumbs: () => vehThumbs(), mode: m => { onMode = m; }, roster: () => roster, submit: e => submit(e), oth: () => OTH, freeze: v => { FRZ = v; }, hud: v => { NOHUD = v === 2 ? 2 : !v; }, TC, touchDown, touchMove, touchUp, lvl, saveCard, tap: l => { for (const z of zones) if (z.label === l) z.fn(); } };
})();
