  /* ---------- the kit hooks, the start-up, and hooks for the tests ---------- */
  let booted = false, FRZ = false, NOHUD = false;
  function boot() { if (booted) return; booted = true; loadSave(); bindInput(); netSetup(); }
  (async () => { try { if (typeof document === 'undefined') return; await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'); boot(); initGfx(); genWorld(7); allDirty(); buildMini(); ready = true; } catch (e) { console.error(e); failed = true; } })();
  // Smooth drawing: the world moves in fixed steps of 1/60 s, but the screen may draw at other moments (a slow frame on a
  // Chromebook, a 120 Hz screen). Each vehicle and the player are drawn part-way between their last two steps, then put
  // back exactly where the simulation has them, so nothing in the game itself changes.
  const IP = new WeakMap(); let ipA = 1, ipMe = null, IPOFF = false;
  const angD = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  function ipSnap() { if (!G) return; for (const v of G.vehs) { let q = IP.get(v); if (!q) IP.set(v, q = {}); q.x = v.x; q.y = v.y; q.z = v.z; q.yaw = v.yaw; q.pitch = v.pitch; q.roll = v.roll; } ipMe = [ME.x, ME.y, ME.z]; }
  function ipIn() {
    if (IPOFF || !G || scr !== 'play' || (paused && !online)) return null;
    const a = ipA, keep = [];
    for (const v of G.vehs) { const q = IP.get(v); if (!q || v.dead || !Number.isFinite(q.x)) continue;
      // a jump (respawn, teleport) is drawn where it lands
      if (Math.abs(v.x - q.x) + Math.abs(v.y - q.y) + Math.abs(v.z - q.z) > 30) continue;
      keep.push([v, v.x, v.y, v.z, v.yaw, v.pitch, v.roll]);
      v.x = q.x + (v.x - q.x) * a; v.y = q.y + (v.y - q.y) * a; v.z = q.z + (v.z - q.z) * a;
      for (const k of ['yaw', 'pitch', 'roll']) if (Number.isFinite(v[k]) && Number.isFinite(q[k])) v[k] = q[k] + angD(q[k], v[k]) * a; }
    let me = null; if (ipMe && !ME.veh && Math.abs(ME.x - ipMe[0]) + Math.abs(ME.y - ipMe[1]) + Math.abs(ME.z - ipMe[2]) < 6) { me = [ME.x, ME.y, ME.z]; ME.x = ipMe[0] + (ME.x - ipMe[0]) * a; ME.y = ipMe[1] + (ME.y - ipMe[1]) * a; ME.z = ipMe[2] + (ME.z - ipMe[2]) * a; }
    return { keep, me };
  }
  function ipOut(k) { if (!k) return; for (const [v, x, y, z, yaw, pitch, roll] of k.keep) { v.x = x; v.y = y; v.z = z; v.yaw = yaw; v.pitch = pitch; v.roll = roll; } if (k.me) { ME.x = k.me[0]; ME.y = k.me[1]; ME.z = k.me[2]; } }
  GAME.reset = () => { boot(); MP.hide(); if (online) { MP.leave(); online = false; } G = null; OTH = {}; scr = 'menu'; panel = 'home'; paused = false; if (X) clearModels(); if (!K.bot && /[?&]room=/.test(location.search)) openLobby(); };
  GAME.update = dt => {
    for (const q of toasts) q.t -= dt; if (toasts.length && toasts[0].t <= 0) toasts.shift();
    if (scr !== 'play' || !G || !ready || FRZ) return; if (paused && !online) return;
    acc += Math.min(dt, .1); let n = 0; while (acc >= 1 / 60 && n++ < 4) { ipSnap(); readInput(); simTick(1 / 60); acc -= 1 / 60; } if (n > 4) acc = 0;
    ipA = cl(acc * 60, 0, 1);
    modeTick(dt); netFrame(dt);
  };
  GAME.draw = g => {
    const now = performance.now(), dt = Math.min(.1, (now - (lastDraw || now)) / 1000), V = K.view; lastDraw = now;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); zones.length = 0;
    if (!ready) { g.fillStyle = '#0d1520'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); tx(g, failed ? 'Could not load the 3D engine. Check your connection and reload.' : 'LOADING', 640, 360, failed ? 22 : 34, '#fff'); return; }
    { const mb = document.getElementById('bMute'); if (mb) mb.style.display = K.state === 'play' && scr === 'play' ? 'none' : ''; }
    const ipK = FRZ ? null : ipIn(); renderFrame(FRZ ? 0 : dt); ipOut(ipK); { const vg = g.createRadialGradient(640, 360, 330, 640, 360, 820); vg.addColorStop(0, 'rgba(20,14,8,0)'); vg.addColorStop(1, 'rgba(20,14,8,.38)'); g.fillStyle = vg; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
    if (NOHUD === 3) { const gr = g.createLinearGradient(0, V.y0, 0, V.y0 + 470); gr.addColorStop(0, 'rgba(12,8,4,.88)'); gr.addColorStop(1, 'rgba(12,8,4,0)'); g.fillStyle = gr; g.fillRect(V.x0, V.y0, V.x1 - V.x0, 470);
      g.font = "178px 'Russo One','Arial Black',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; const ty = V.y0 + 190, fg = g.createLinearGradient(0, ty - 80, 0, ty + 80); fg.addColorStop(0, '#fff6dc'); fg.addColorStop(.55, '#ffd27a'); fg.addColorStop(1, '#ff8a1e');
      g.lineJoin = 'round'; g.lineWidth = 22; g.strokeStyle = '#140b04'; g.strokeText('BLASTFIELD', 640, ty); g.fillStyle = fg; g.fillText('BLASTFIELD', 640, ty); g.font = "800 46px Nunito,sans-serif"; g.fillStyle = '#ffe2a8'; g.fillText('E V E R Y   W A L L   B R E A K S', 640, V.y0 + 318); }
    if (NOHUD === 2) { const gr = g.createLinearGradient(0, V.y1 - 300, 0, V.y1); gr.addColorStop(0, 'rgba(6,12,20,0)'); gr.addColorStop(1, 'rgba(6,12,20,.78)'); g.fillStyle = gr; g.fillRect(V.x0, V.y1 - 300, V.x1 - V.x0, 300); tx(g, 'BLASTFIELD', V.x0 + 56, V.y1 - 112, 96, '#fff', 'left'); tx(g, 'Every wall breaks.', V.x0 + 62, V.y1 - 46, 30, GAME.accent, 'left', true); }
    if (K.bot || NOHUD) return;
    if (scr === 'play' && G) drawHud(g); else drawMenu(g);
    if (isTouch() && innerHeight > innerWidth) { g.fillStyle = 'rgba(9,16,26,.96)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); zones.length = 0; zones.push({ x: V.x0, y: V.y0, w: V.x1 - V.x0, h: V.y1 - V.y0, fn: () => {} }); tx(g, 'TURN YOUR PHONE SIDEWAYS', 640, 330, 46, '#fff'); tx(g, 'Blastfield needs both thumbs', 640, 392, 26, '#9fb3c8', 'center', true); }
  };
  GAME.down = (x, y, e) => { if (!e || e.pointerType !== 'touch') pointerDown(x, y, e); };
  GAME.move = (x, y, e) => { if (!e || e.pointerType !== 'touch') { mx = x; my = y; } };
  GAME.up = () => {};
  { const toW = t => { const V = K.view; return [V.x0 + t.clientX / innerWidth * (V.x1 - V.x0), V.y0 + t.clientY / innerHeight * (V.y1 - V.y0)]; };
    const each = (e, fn) => { if (K.state !== 'play') return; e.preventDefault(); for (const t of e.changedTouches) { const [x, y] = toW(t); fn(x, y, t.identifier); } };
    const cv0 = document.getElementById('cv');
    cv0.addEventListener('touchstart', e => { if (K.audio) K.audio(); each(e, (x, y, id) => { mx = x; my = y; pointerDown(x, y, { pointerType: 'touch', pointerId: id }); }); }, { passive: false });
    cv0.addEventListener('touchmove', e => each(e, (x, y, id) => { if (scr === 'play') touchMove(x, y, id); }), { passive: false });
    for (const ev of ['touchend', 'touchcancel']) cv0.addEventListener(ev, e => each(e, (x, y, id) => touchUp(id)), { passive: false });
    for (const ev of ['gesturestart', 'gesturechange']) addEventListener(ev, e => e.preventDefault(), { passive: false }); }
  GAME.key = keyEvent;
  document.addEventListener('keydown', e => { if (e.code === 'Tab' && scr === 'play') e.preventDefault(); }, true);
  GAME.esc = () => { if (performance.now() - escT < 1500) { escT = -1e9; return true; } const r = escInner(); if (r && locked) escT = performance.now(); return r; };
  // in full screen, ask the browser to hand Escape to the game (holding it still leaves full screen), so backing out of a menu does not drop out of full screen
  document.addEventListener('fullscreenchange', () => { try { const kb = navigator.keyboard; if (!kb) return; if (document.fullscreenElement) { const p = kb.lock(['Escape']); if (p && p.catch) p.catch(() => {}); } else kb.unlock(); } catch (e) {} });
  const escInner = () => { if (G && G.ai && G.ai.pick && scr === 'play' && !G.over) return true; if (PLC) { PLC = null; toast('Placement cancelled'); return true; } if (wpnOpen) { openWpn(false); return true; } if (spawnOpen) { openSpawn(false); return true; } if (scr === 'play' && G && !G.over) { paused = !paused; if (!paused) lockNow(); else { try { document.exitPointerLock(); } catch (e) {} } return true; } if (scr === 'menu' && panel !== 'home') { panel = 'home'; return true; } return false; };
  GAME.bot = () => {};
  GAME.test = { dbg: () => ({ scr, over: G && G.over, spawnOpen, wpnOpen, locked, ai: !!(G && G.ai) }), get paused() { return paused; }, aiChoose: vt => aiChoose(vt), escT: () => escT, esc: () => GAME.esc(), modeTick: dt => modeTick(dt), hurtVeh: (v, d) => hurtVeh(v, d), aiNext: () => aiNext(), get AI() { return G && G.ai; }, heliHits: (...a) => heliHits(...a), skyClear: (...a) => skyClear(...a), spawnSpot: (k, vt) => spawnSpot(k, vt), solidAt: (a, b, c) => solidAt(a, b, c), vCarve: (v, x, y, z, r) => FX.vehCarve(v, x, y, z, r), get fly2() { return X && X.fly2; }, getB: (x, y, z) => getB(x, y, z), ramDims: v => ramDims(v), vBoxes: v => vBoxes(v), get VEHS() { return VEH; }, startPlace, get PLC() { return PLC; }, get W() { return W; }, setMode: m => { onMode = m; netSetup(); }, myRole: () => myRole(), hsPing: () => hsPing(), hsBlind: () => hsBlind(), get OTH() { return OTH; }, vehThumbs: () => vehThumbs(), vKick: (...a) => vKick(...a), tumble: (...a) => tumble(...a), ramBox: (...a) => ramBox(...a), vmass: v => vmass(v), ramDims: v => ramDims(v), topAt: (a, b, c) => topAt(a, b, c), get SUBn() { return SUB.size; }, armHit: (...a) => armHit(...a), blastK: (v, r) => blastK(v, r), VEH, partHit: (v, x, y, z, a) => partHit(v, x, y, z, a), killVeh: v => killVeh(v), modeTick: dt => modeTick(dt), get LMtg() { return LM.tg; }, ray: (a, b, c, d, e, f, m) => ray(a, b, c, d, e, f, m), eye: () => eye(), get G() { return G; }, get X() { return X; }, get ready() { return ready; }, get scr() { return scr; }, get LM() { return LM; }, ME, IN, SV, WPN, MISSIONS, keys, startGame, hostEdit, simTick, readInput, renderFrame, enterVeh, leaveVeh, endRound, toMenu, worldHash, countTarget, topAt, keyEvent,
    get dirty() { return dirty.size; }, get lite() { return LITE; }, setLite: v => { SV.lite = v ? 1 : 0; applyQ(); }, setQ: n => { SV.lite = n; applyQ(); }, qMode: () => qMode(), get pr() { return X.pr; }, unpause: () => { paused = false; }, lobby: () => openLobby(), get map() { return worldMap; }, applyEnv: m => applyEnv(m), reqSpawn: (k, at) => reqSpawn(k, at), openSpawn: v => openSpawn(v), get spawnOpen() { return spawnOpen; }, FX, thumbs: () => vehThumbs(), wthumbs: () => wpnThumbs(), panel: v => { panel = v; }, mode: m => { onMode = m; }, roster: () => roster, submit: e => submit(e), oth: () => OTH, freeze: v => { FRZ = v; }, hud: v => { NOHUD = v === 2 || v === 3 ? v : !v; }, TC, touchDown, touchMove, touchUp, lvl, saveCard, tap: l => { for (const z of zones) if (z.label === l) z.fn(); }, get cam() { return X && X.camera; }, ip: on => { IPOFF = !on; } };
})();
