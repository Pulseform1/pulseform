  /* ---------- the match: modes, missions, input, the HUD and the menus (drawn on the kit's 2D canvas, over the 3D view) ---------- */
  let wpnOpen = false, spawnOpen = false, misMap = 'rust', onMap = 'rust', scr = 'menu', panel = 'home', zones = [], toasts = [], paused = false, locked = false, mini = null, miniT = 0, mx = 640, my = 360, acc = 0, lastDraw = 0, onMode = 'free', onMis = 0;
  const keys = {};
  const TC = { on: false, mid: -1, x0: 0, y0: 0, kx: 0, ky: 0, f: 0, s: 0, lid: -1, lx: 0, ly: 0, fire: 0, alt: 0, jump: 0, down: 0, btn: {} };
  const MISSIONS = [
    { n: 'Wrecking 101', d: 'Flatten the old harbour warehouse, straight ahead by the water.', tg: 'warehouse', need: .6, time: 150, pay: 300 },
    { n: 'Timber', d: 'Bring down the radio tower on the hill to the north.', tg: 'tower', need: .55, time: 180, pay: 400 },
    { n: 'Fire Sale', d: 'Blow up the fuel tanks on Depot Island, across the bridge.', tg: 'depot', need: .7, time: 220, pay: 600 },
    { n: 'Bridge Out', d: 'Cut the bridge to Depot Island.', tg: 'bridge', need: .45, time: 220, pay: 700 },
    { n: 'Harbour Raid', d: 'Wreck both cargo ships in the harbour.', tg: 'ships', need: .5, time: 260, pay: 900 },
    { n: 'Dam Buster', d: 'Break the dam on the north shore and let the water out.', tg: 'dam', need: .35, time: 260, pay: 1000 },
    { n: 'Skyline', d: 'Bring down the tallest tower in town.', tg: 'skyline', need: .6, time: 260, pay: 1200 },
    { n: 'Total Loss', d: 'Destroy 25,000 blocks, anywhere, any way.', count: 25000, time: 200, pay: 1500 },
    { n: 'Smokestack', d: 'Bring down the factory chimney on the west side.', tg: 'chimney', need: .5, time: 160, pay: 800 },
    { n: 'Fuel Stop', d: 'Blow up the filling station by the factory.', tg: 'gas', need: .45, time: 160, pay: 900 },
    { n: 'Crane Drop', d: 'Topple the tower crane at the building site downtown.', tg: 'crane', need: .45, time: 200, pay: 1300 },
    { n: 'Timber Mill', d: 'Flatten the red sawmill and its water tower.', tg: 'mill', need: .55, time: 200, pay: 900, map: 'frost' },
    { n: 'Lift Closed', d: 'Bring down the ski lift up the mountain.', tg: 'lift', need: .4, time: 220, pay: 1100, map: 'frost' },
    { n: 'Wind Down', d: 'Topple the three wind turbines up on the mountain.', tg: 'turbines', need: .4, time: 240, pay: 1300, map: 'frost' },
    { n: 'Rock Crusher', d: 'Wreck the crusher plant and its silos on the rim of the pit.', tg: 'crusher', need: .5, time: 220, pay: 1100, map: 'sun' },
    { n: 'Last Train', d: 'Drop the train off the wooden trestle over the canyon.', tg: 'trestle', need: .4, time: 200, pay: 1000, map: 'sun' },
    { n: 'Digger Down', d: 'Wreck the giant bucket-wheel digger in the pit.', tg: 'excavator', need: .5, time: 220, pay: 1300, map: 'sun' },
    { n: 'Oil Fire', d: 'Bring down both oil derricks on the east flats.', tg: 'derricks', need: .45, time: 200, pay: 1100, map: 'sun' },
    { n: 'Big Wheel', d: 'Bring down the big wheel by the south shore.', tg: 'wheel', need: .45, time: 200, pay: 1200 },
    { n: 'Lights Out', d: 'Topple the striped lighthouse on the west coast.', tg: 'lighthouse', need: .5, time: 180, pay: 1000 },
  ];
  function toast(s) { toasts.push({ s, t: 3.2 }); if (toasts.length > 4) toasts.shift(); }
  function loadSave() { if (K.save.bf) { const o = K.save.bf; Object.assign(SV, o); SV.own = Object.assign({ rifle: 1 }, o.own || {}); SV.stars = o.stars || {}; SV.up = o.up || {}; } }
  function saveNow() { K.save.bf = SV; K.save.best = Math.max(K.save.best || 0, SV.best || 0); K.persist(); }
  const dayNow = () => Math.floor(Date.now() / 864e5);
  function buildMini() {
    if (!mini) { mini = document.createElement('canvas'); mini.width = mini.height = 128; } const g = mini.getContext('2d'), im = g.createImageData(128, 128), d = im.data, cols = MAT.map(m => m ? [parseInt(m.col.slice(1, 3), 16), parseInt(m.col.slice(3, 5), 16), parseInt(m.col.slice(5, 7), 16)] : null);
    for (let pz = 0; pz < 128; pz++) for (let px = 0; px < 128; px++) { const x = px * 9 + 4, z = pz * 9 + 4; let y = NY - 1, m = 0; for (; y >= SEAL; y--) { m = W[x + NX * (z + NZ * y)]; if (m) break; } const o = (px + pz * 128) * 4, c = m ? cols[m] : [47, 134, 184], sh = m ? .75 + Math.min(.35, y / 120) : 1; d[o] = c[0] * sh; d[o + 1] = c[1] * sh; d[o + 2] = c[2] * sh; d[o + 3] = 255; }
    g.putImageData(im, 0, 0); miniT = 6;
  }
  function startGame(cfg) { MEGAQ.length = 0;
    if (!ready) return; const mp = MAPS[cfg.map] ? cfg.map : 'rust'; cfg.map = mp; if (worldEdits > 0 || worldSeed !== 7 || worldMap !== mp || !W) { genWorld(7, mp); allDirty(); } applyEnv(mp); buildMini(); clearModels();
    newMatch(cfg); G.flood = 0; G.chk = 0; G.cnt0 = cfg.mission != null && MISSIONS[cfg.mission].tg ? LM.cnt[MISSIONS[cfg.mission].tg] : 0;
    if (cfg.mode === 'daily') { const R = mulberry(cfg.day * 7919 + 13), pool = ['rocket', 'glaunch', 'sticky', 'shotgun', 'minigun', 'charge', 'cutter', 'lance', 'mortar'], L = ['rifle']; while (L.length < 4) { const k = pool[(R() * pool.length) | 0]; if (!L.includes(k)) L.push(k); } G.load = L; const sp = [[128, 196], [110, 205], [125, 150], [95, 110], [228, 150]][(R() * 5) | 0]; ME.x = sp[0]; ME.z = sp[1]; ME.y = topAt(sp[0], sp[1], 40) + .05; }
    if (cfg.mode === 'ai') aiStart(cfg);
    scr = 'play'; paused = false; toasts.length = 0; acc = 0; for (const k in keys) keys[k] = false; IN.fire = IN.alt = 0; lockNow();
    if (cfg.mode === 'sub') { const sb = G.vehs.find(u => u.vt === 'sub'); if (sb && myRole() === 'c') { subInit(sb); enterVeh(sb); } }
    toast(cfg.mode === 'ai' ? AIK[cfg.ai.k].tip : cfg.mode === 'sub' ? (myRole() === 'c' ? 'You are the Leviathan: stay afloat until the clock runs out. Your turrets fire on their own.' : 'Sink the Leviathan out at sea: break its shield, then find its core inside the hull. V spawns vehicles.') : cfg.mode === 'hide' ? (G.roles && G.roles[myId] === 's' ? 'You are a seeker: wait, then hunt them down. They flash up every 30 s.' : 'You are hiding: find a spot before the seekers open their eyes!') : cfg.mode === 'team' ? 'Base Battle: blow up the core inside the other fort. Yours is behind you.' : cfg.mode === 'mission' || cfg.mode === 'coop' ? MISSIONS[cfg.mission].d : cfg.mode === 'daily' ? 'Daily Demolition: wreck as much as you can in 90 seconds' : cfg.mode === 'race' ? 'Wreck Race: most blocks destroyed wins' : MAPS[mp].n + ': break anything. Tab picks any weapon, V spawns vehicles, E gets in.');
  }
  // when Escape last did something (backed out of placing a plane, closed a menu): the browser can send the same press twice
  // (once as the key, once as the mouse being let go), and the second must not open the pause menu
  let escT = -1e9;
  function lockNow() { try { const p = document.getElementById('cv').requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
  const unblur = () => { if (X && X.renderer) { const cv = X.renderer.domElement; cv.style.filter = ''; cv.dataset.bl = 0; } };
  function endRound(win) { unblur();
    if (!G || G.over) return; G.over = true; G.win = win; const S = G.stat, mi = G.mission != null ? MISSIONS[G.mission] : null; let pay = Math.floor(S.cash);
    if (mi && win) { const used = (mi.time - G.left) / mi.time; G.stars = used <= .4 ? 3 : used <= .7 ? 2 : 1; pay += mi.pay; if (G.mode === 'mission') SV.stars[G.mission] = Math.max(SV.stars[G.mission] || 0, G.stars); }
    if (G.mode === 'daily') { if (!SV.daily || SV.daily.day !== G.cfg.day) { SV.daily = { day: G.cfg.day, score: S.n }; G.ranked = true; } }
    try { if (S.n > 0 && window.parent !== window) window.parent.postMessage({ pbx: 'score', score: S.n }, location.origin); } catch (e) {}
    G.pay = pay; SV.cash += pay; SV.best = Math.max(SV.best || 0, S.n); K.save.coins = (K.save.coins || 0) + Math.min(60, Math.floor(S.n / 400)); saveNow();
    FX.snd(win ? 'win' : 'no'); try { document.exitPointerLock(); } catch (e) {} for (const k in keys) keys[k] = false; IN.fire = IN.alt = 0;
  }
  function toMenu() { unblur(); if (online) { MP.leave(); online = false; } G = null; OTH = {}; scr = 'menu'; panel = 'home'; paused = false; try { document.exitPointerLock(); } catch (e) {} if (X) clearModels(); }
  function modeTick(dt) {
    if (G.over) return;
    if (G.mode === 'ai') aiTick(dt);
    if (G.mode === 'team') { G.chk -= dt; if (G.chk <= 0) { G.chk = .5; G.core = [countTarget('fortA') / LM.cnt.fortA, countTarget('fortB') / LM.cnt.fortB]; if (isAuth()) { const w = G.core[0] < .45 ? 'B' : G.core[1] < .45 ? 'A' : G.left <= .6 ? (G.core[0] >= G.core[1] ? 'A' : 'B') : ''; if (w) { netSend({ t: 'end', w }); G.wteam = w; endRound(w === myTeam()); return; } } } }
    if (G.mode === 'sub' && isAuth()) { const sb = G.vehs.find(u => u.vt === 'sub'); if (sb && sb.dead && !G.over) { G.hw = 'a'; netSend({ t: 'end', hw: 'a' }); endRound(myRole() === 'a'); return; } }
    if (G.mode === 'hide' && isAuth() && G.t > HS_WAIT && roster.length > 1 && !roster.some(r => (G.roles[r.id] || 'h') === 'h')) { G.hw = 's'; netSend({ t: 'end', hw: 's' }); endRound(myRole() === 's'); return; }
    if (G.cfg.time) { G.left -= dt; if (G.left <= 0) { G.left = 0; if (G.mode === 'team') return; if (G.mode === 'hide' || G.mode === 'sub') { if (isAuth()) { const w = G.mode === 'hide' ? 'h' : 'c'; G.hw = w; netSend({ t: 'end', hw: w }); endRound(myRole() === w); } return; } if (G.mode === 'race') { if (isAuth()) { netSend({ t: 'end' }); endRound(true); } } else endRound(G.mode === 'daily'); return; } }
    const mi = G.mission != null ? MISSIONS[G.mission] : null;
    if (mi) { G.chk -= dt; if (G.chk <= 0) { G.chk = .5; if (mi.tg) G.prog = cl((G.cnt0 - countTarget(mi.tg)) / (G.cnt0 * mi.need), 0, 1); else { let n = 0; for (const k in G.blocks) n += G.blocks[k]; G.prog = cl(n / mi.count, 0, 1); }
        if (G.prog >= 1) { if (mi.tg === 'dam') G.flood = Math.max(G.flood, .001); endRound(true); } } }
    if (G.flood > 0 && G.flood < 1) G.flood = Math.min(1, G.flood + dt / 7);
    miniT -= dt; if (miniT <= 0) buildMini();
  }
  const myTeam = () => (G && (G.cfg.seat || 0) % 2) ? 'B' : 'A';
  function readInput() {
    const v = ME.veh; IN.f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); IN.s = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); IN.jump = keys.Space ? 1 : 0; IN.sprint = !v && (keys.ShiftLeft || keys.ShiftRight) ? 1 : 0;
    IN.down = keys.ShiftLeft || keys.ControlLeft || keys.KeyC ? 1 : 0; IN.bomb = keys.Space || keys.KeyB ? 1 : 0;
    if (TC.on) { IN.f = cl(IN.f + TC.f, -1, 1); IN.s = cl(IN.s + TC.s, -1, 1); IN.jump = IN.jump || TC.jump; IN.bomb = IN.bomb || TC.jump; IN.down = IN.down || TC.down; IN.fire = TC.fire; IN.alt = TC.alt; if (!v && Math.hypot(TC.f, TC.s) > .96) IN.sprint = 1; } if (G.over || paused || spawnOpen) { IN.f = IN.s = IN.jump = IN.fire = IN.alt = IN.bomb = 0; }
  }
  function keyEvent(code, down) {
    keys[code] = down; if (!down || scr !== 'play' || !G || G.over || paused) return;
    if (G.ai && G.ai.pick) { const L = AIK[G.ai.k].picks, i = /^Digit[1-9]$/.test(code) ? +code.slice(5) - 1 : -1; if (i >= 0 && i < L.length) aiChoose(L[i]); else if (code === 'Enter' || code === 'Space') aiChoose(G.ai.vt); return; }
    if (wpnOpen) { const o = owned(), i = /^Digit[0-9]$/.test(code) ? (+code.slice(5) + 9) % 10 : code === 'Minus' ? 10 : code === 'Equal' ? 11 : -1; if (i >= 0 && i < o.length) { ME.wi = i; ME.chg = 0; openWpn(false); } else if (code === 'Tab' || code === 'KeyB') openWpn(false); return; }
    if ((code === 'Tab' || code === 'KeyB') && !ME.veh && !ME.dead) { openWpn(true); return; }
    if (spawnOpen) { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(code); if (i >= 0 && i < SPAWNC.length) spTab = i; else if (code === 'KeyV') openSpawn(false); return; }
    if (code === 'KeyE' && !ME.dead) { if (G && G.mode === 'sub' && myRole() === 'c') return; if (G && G.mode === 'ai' && ME.veh) { toast('No getting out in VS AI: fight on!'); return; } if (ME.wr) climbOut(); else if (ME.veh) { if (ME.veh.k === 'jet' && ME.veh.air) toast('Ejected!'); leaveVeh(ME.veh.air); } else { const v = nearVeh(); if (v) enterVeh(v); } }
    else if (code === 'KeyV' && canSpawn()) { openSpawn(true); return; }
    else if (code === 'KeyG') throwNade(); else if (code === 'KeyX') popStickies();
    else if (code === 'KeyQ') { ME.wi = (ME.wi + 1) % owned().length; ME.chg = 0; } else if (/^Digit[1-9]$/.test(code)) { const i = +code.slice(5) - 1; if (i < owned().length) { ME.wi = i; ME.chg = 0; } }
    else if (code === 'KeyR' && G.mode === 'sandbox') { toast('Town rebuilt'); const cfg = G.cfg; startGame(cfg); }
  }
  function mouseLook(e) { if (!locked || scr !== 'play' || paused || !G) return; const s = .0022 * (SV.sens || 1); ME.yaw -= e.movementX * s; ME.pitch = cl(ME.pitch - e.movementY * s * (SV.inv ? -1 : 1), -1.5, 1.5); }
  function bindInput() {
    document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === document.getElementById('cv'); if (!locked) { IN.fire = IN.alt = 0; if (scr === 'play' && G && !G.over && !spawnOpen && !wpnOpen && !(G.ai && G.ai.pick)) { if (PLC) { PLC = null; escT = performance.now(); toast('Placement cancelled'); } else if (performance.now() - escT > 1500) paused = true; else escT = -1e9; } } else paused = false; });
    document.addEventListener('mousemove', mouseLook);
    document.addEventListener('mousedown', e => { if (!locked || scr !== 'play') return; if (e.button === 0) IN.fire = 1; else if (e.button === 2) IN.alt = 1; });
    document.addEventListener('mouseup', e => { if (e.button === 0) IN.fire = 0; else if (e.button === 2) IN.alt = 0; });
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('wheel', e => { if (!locked || scr !== 'play' || !G || ME.veh) return; const n = owned().length; ME.wi = (ME.wi + (e.deltaY > 0 ? 1 : n - 1)) % n; ME.chg = 0; }, { passive: true });
  }
  /* ----- touch: left thumb moves, right thumb looks, round buttons for the rest ----- */
  function tcButtons() { const V = K.view, R = V.x1, B = V.y1, v = ME.veh; return [['fire', R - 110, B - 118, 58, 'FIRE'], ['alt', R - 228, B - 76, 40, v ? '2ND' : 'NADE'], ['jump', R - 206, B - 186, 40, v && v.k === 'jet' ? 'BOMB' : v && v.k === 'heli' ? 'UP' : 'JUMP'], ['use', R - 92, B - 236, 34, v ? 'OUT' : 'IN'], ['swap', R - 312, B - 150, 32, v && v.k === 'heli' ? 'DOWN' : 'SWAP'], ['x', R - 322, B - 62, 28, 'X']]; }
  function touchDown(x, y, id) {
    TC.on = true; for (const b of tcButtons()) if (Math.hypot(x - b[1], y - b[2]) < b[3] + 10) { TC.btn[id] = b[0]; const n = b[0];
      if (n === 'fire') { TC.fire = 1; TC.lx = x; TC.ly = y; } else if (n === 'alt') { if (ME.veh) TC.alt = 1; else throwNade(); } else if (n === 'jump') TC.jump = 1; else if (n === 'use') { keyEvent('KeyE', true); keys.KeyE = false; } else if (n === 'swap') { if (ME.veh && ME.veh.k === 'heli') TC.down = 1; else { keyEvent('KeyQ', true); keys.KeyQ = false; } } else popStickies(); return; }
    if (x < 640 && TC.mid < 0) { TC.mid = id; TC.x0 = TC.kx = x; TC.y0 = TC.ky = y; } else if (TC.lid < 0) { TC.lid = id; TC.lx = x; TC.ly = y; }
  }
  function touchMove(x, y, id) {
    if (id === TC.mid) { TC.kx = x; TC.ky = y; TC.s = cl((x - TC.x0) / 70, -1, 1); TC.f = cl(-(y - TC.y0) / 70, -1, 1); }
    else if (id === TC.lid || TC.btn[id] === 'fire') { const s = .0052 * (SV.sens || 1); ME.yaw -= (x - TC.lx) * s; ME.pitch = cl(ME.pitch - (y - TC.ly) * s * (SV.inv ? -1 : 1), -1.5, 1.5); TC.lx = x; TC.ly = y; }
  }
  function touchUp(id) { if (id === TC.mid) { TC.mid = -1; TC.f = TC.s = 0; } if (id === TC.lid) TC.lid = -1; const n = TC.btn[id]; if (n) { delete TC.btn[id]; if (n === 'fire') TC.fire = 0; else if (n === 'alt') TC.alt = 0; else if (n === 'jump') TC.jump = 0; else if (n === 'swap') TC.down = 0; } }
  function drawTouch(g) { g.lineWidth = 3; for (const b of tcButtons()) { const on = Object.values(TC.btn).includes(b[0]); g.fillStyle = on ? 'rgba(255,176,46,.55)' : 'rgba(10,18,28,.38)'; g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(b[1], b[2], b[3], 0, TAU); g.fill(); g.stroke(); tx(g, b[4], b[1], b[2] + 1, b[3] > 50 ? 20 : 13, '#fff'); }
    if (TC.mid >= 0) { g.fillStyle = 'rgba(10,18,28,.3)'; g.beginPath(); g.arc(TC.x0, TC.y0, 70, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(TC.x0 + cl(TC.kx - TC.x0, -70, 70), TC.y0 + cl(TC.ky - TC.y0, -70, 70), 30, 0, TAU); g.fill(); }
    btn(g, 'II', 640 - 26, K.view.y0 + 86, 52, 40, () => { paused = true; }, { size: 16 }); }
  // the damage report as a picture to keep or send: the view behind it, with the numbers on top
  function saveCard() { try { const S = G.stat; X.renderer.render(X.scene, X.camera); const c = document.createElement('canvas'); c.width = 1200; c.height = 630; const g = c.getContext('2d'), s = X.renderer.domElement, k = Math.max(1200 / s.width, 630 / s.height); g.drawImage(s, (1200 - s.width * k) / 2, (630 - s.height * k) / 2, s.width * k, s.height * k);
      const gr = g.createLinearGradient(0, 0, 760, 0); gr.addColorStop(0, 'rgba(6,12,20,.9)'); gr.addColorStop(1, 'rgba(6,12,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1200, 630); tx(g, 'BLASTFIELD', 60, 86, 58, '#fff', 'left'); tx(g, 'DAMAGE REPORT', 62, 140, 26, GAME.accent, 'left');
      [['Blocks destroyed', S.n.toLocaleString('en-US')], ['Biggest single blast', S.big.toLocaleString('en-US')], ['Biggest collapse', S.fall.toLocaleString('en-US')], ['Score', G.score.toLocaleString('en-US')]].forEach((r, i) => { tx(g, r[0], 62, 226 + i * 78, 24, '#c6d3e0', 'left', true); tx(g, r[1], 62, 262 + i * 78, 40, i === 3 ? '#ff9a3a' : '#fff', 'left'); }); tx(g, 'box.pulseform.org', 62, 590, 22, '#9fb3c8', 'left', true);
      const a = document.createElement('a'); a.download = 'blastfield-report.png'; a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); toast('Picture saved'); } catch (e) { toast('Could not save the picture'); } }
  /* ----- drawing helpers ----- */
  const FONT = "'Russo One','Arial Black',sans-serif";
  function tx(g, s, x, y, size, col, al, soft) { g.font = (soft ? '800 ' : '') + size + 'px ' + (soft ? 'Nunito,sans-serif' : FONT); g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(s, x + 1.5, y + 2); g.fillStyle = col || '#fff'; g.fillText(s, x, y); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function box2(g, x, y, w, h, a, r) { g.fillStyle = `rgba(9,16,26,${a === undefined ? .74 : a})`; rr(g, x, y, w, h, r === undefined ? 14 : r); g.fill(); }
  function bar(g, x, y, w, h, k, col) { g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, x, y, w, h, h / 2); g.fill(); if (k > 0) { g.fillStyle = col; rr(g, x, y, Math.max(h, w * cl(k, 0, 1)), h, h / 2); g.fill(); } }
  function btn(g, label, x, y, w, h, fn, o) { o = o || {}; const hot = !o.off && mx >= x && mx <= x + w && my >= y && my <= y + h; g.fillStyle = o.off ? 'rgba(40,48,60,.8)' : hot ? GAME.accent : o.sel ? 'rgba(57,208,255,.9)' : 'rgba(18,30,46,.88)'; rr(g, x, y, w, h, 12); g.fill(); g.strokeStyle = o.off ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.stroke();
    tx(g, label, x + w / 2, y + h / 2 + 1, o.size || 22, o.off ? '#7d8794' : hot || o.sel ? '#0d1520' : '#fff'); if (o.sub) tx(g, o.sub, x + w / 2, y + h - 13, 12, hot ? '#0d1520' : '#9fb3c8', 'center', true); if (!o.off) zones.push({ x, y, w, h, fn }); }
  const money = n => '$' + Math.floor(n).toLocaleString('en-US');
  const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  /* ----- the HUD ----- */
  function drawHud(g) {
    // placing a plane: a button to back out (right click or Escape do the same)
    if (PLC && !paused && !spawnOpen) btn(g, 'CANCEL', 560, 470, 160, 44, () => { PLC = null; toast('Cancelled'); }, { size: 16 });
    if (X && X.loadN) { box2(g, 450, 300, 380, 62, .82); tx(g, 'Building ' + MAPS[worldMap].n + '...  ' + Math.round((1 - dirty.size / X.loadN) * 100) + '%', 640, 331, 18, '#fff'); }
    // the kit's pause button sits in the top-left corner, so the cash panel starts to its right
    const V = K.view, v = ME.veh, S = G.stat, L = V.x0 + 22, LT = V.x0 + 14 + 62 / Math.min(innerWidth / 1280, innerHeight / 720), Rr = V.x1 - 22, T = V.y0 + 18, Bm = V.y1 - 20;
    // hit marker when your shot lands on a player, red for a headshot; a red edge when you are hit
    if (G.hm > 0) { G.hm -= 1 / 60; g.strokeStyle = G.hmH ? '#ff4a3a' : '#fff'; g.lineWidth = 3; g.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(640 + a * 8, 360 + b * 8); g.lineTo(640 + a * 17, 360 + b * 17); } g.stroke(); }
    if (G.bnc > 0) { G.bnc -= 1 / 60; tx(g, 'BOUNCED', 640, 400, 15, 'rgba(255,220,120,' + Math.min(1, G.bnc * 2) + ')'); }
    // badly hurt: red creeps in from the edges with your heartbeat, faster and closer the lower you get, and the view blurs
    { const lowH = !ME.dead && !G.over && ME.hp < 40 ? (40 - ME.hp) / 40 : 0, cv = X.renderer.domElement;
      if (lowH > 0) { const t = performance.now() / 1000, beat = Math.pow(Math.max(0, Math.sin(t * (4 + lowH * 5))), 6), r0 = 420 - lowH * 300 - beat * 40, gr = g.createRadialGradient(640, 360, Math.max(60, r0), 640, 360, 760);
        gr.addColorStop(0, 'rgba(150,0,0,0)'); gr.addColorStop(.45, 'rgba(150,0,0,' + (.18 + lowH * .3 + beat * .12) + ')'); gr.addColorStop(1, 'rgba(70,0,0,' + (.55 + lowH * .35) + ')'); g.fillStyle = gr; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
      const bl = lowH > 0 ? Math.round((lowH * (LITE ? 1.6 : 2.6)) * 4) / 4 : 0; if (cv.dataset.bl != bl) { cv.dataset.bl = bl; cv.style.filter = bl ? 'blur(' + bl + 'px) saturate(' + (1 - lowH * .5).toFixed(2) + ')' : ''; } }
    if (G.hurtT > 0) { G.hurtT -= 1 / 60; const gr = g.createRadialGradient(640, 360, 220, 640, 360, 720); gr.addColorStop(0, 'rgba(200,20,20,0)'); gr.addColorStop(1, 'rgba(200,20,20,' + (G.hurtT * .9) + ')'); g.fillStyle = gr; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); }
    if (!G.over && !paused && !ME.crash && !ME.wr) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; if (v) { g.beginPath(); g.arc(640, 360, 13, 0, TAU); g.stroke(); g.fillStyle = '#fff'; g.fillRect(639, 359, 2, 2);
        // a tank's gun can lag behind your aim or be at its limit: a small diamond shows where the shell will really go
        if (v.k === 'tank' && X && X.camera) { const bd = fwd(v.tur, v.tp), P3 = X.tv3 || (X.tv3 = new THREE.Vector3()); P3.set(v.x + bd[0] * 80, v.y + 2.25 + bd[1] * 80, v.z + bd[2] * 80).project(X.camera); if (P3.z < 1) { const sx = 640 + P3.x * 640, sy = 360 - P3.y * 360; g.strokeStyle = v.lim ? '#ffb02e' : 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(sx, sy - 7); g.lineTo(sx + 7, sy); g.lineTo(sx, sy + 7); g.lineTo(sx - 7, sy); g.closePath(); g.stroke(); }
          if (v.lim) tx(g, v.lim > 0 ? 'GUN AT FULL ELEVATION' : 'GUN AT FULL DEPRESSION', 640, 396, 12, '#ffb02e'); } } else { const sp = 6 + ME.chg * 10; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(640 + a * sp, 360 + b * sp); g.lineTo(640 + a * (sp + 8), 360 + b * (sp + 8)); } g.stroke(); g.fillStyle = '#fff'; g.fillRect(639, 359, 2, 2); } }
    // top left: cash and score
    box2(g, LT, T, 250, 76, .6); tx(g, money(SV.cash + S.cash), LT + 16, T + 22, 24, '#ffd76a', 'left'); tx(g, S.n.toLocaleString('en-US') + ' blocks', LT + 16, T + 54, 17, '#fff', 'left');
    if (G.combo > 1) { const k = cl(G.comboT / 3, 0, 1); tx(g, 'x' + (1 + (G.combo - 1) * .1).toFixed(1), LT + 270, T + 30, 30 + Math.min(14, G.combo), '#ff9a3a', 'left'); bar(g, LT + 270, T + 56, 90, 6, k, '#ff9a3a'); }
    // top centre: the job and the clock
    const mi = G.mission != null ? MISSIONS[G.mission] : null;
    if (mi) { box2(g, 440, T, 400, 62, .6); tx(g, mi.n.toUpperCase(), 640, T + 18, 17, '#fff'); bar(g, 460, T + 36, 300, 12, G.prog, '#7be36a'); tx(g, mmss(G.left), 802, T + 42, 18, G.left < 20 ? '#ff6a5a' : '#fff'); }
    else if (G.mode === 'ai') aiHud(g, T);
    else if (G.mode === 'team') { box2(g, 400, T, 480, 62, .6); const c = G.core || [1, 1], me = myTeam(); tx(g, me === 'A' ? 'YOUR CORE' : 'THEIR CORE', 420, T + 18, 13, '#39d0ff', 'left'); bar(g, 420, T + 34, 170, 14, (c[0] - .45) / .55, '#39d0ff'); tx(g, me === 'B' ? 'YOUR CORE' : 'THEIR CORE', 860, T + 18, 13, '#ff8a3a', 'right'); bar(g, 690, T + 34, 170, 14, (c[1] - .45) / .55, '#ff8a3a'); tx(g, mmss(G.left), 640, T + 32, 22, '#fff'); }
    else if (G.mode === 'sub') { const sb = G.vehs.find(u => u.vt === 'sub'), r = myRole(); if (sb) { const sh = (sb.sh === undefined ? SUBSH : sb.sh) / SUBSH, core = sb.dead ? 0 : sb.hp / vc(sb).hp, tl = 8 - (sb.turs ? sb.turs.filter(t => t.hp <= 0).length : (sb.tm || 0).toString(2).split('1').length - 1);
      box2(g, 400, T, 480, 76, .6); tx(g, r === 'c' ? 'YOU ARE THE LEVIATHAN - SURVIVE' : 'SINK THE LEVIATHAN', 420, T + 18, 15, r === 'c' ? '#5fb8ff' : '#ff6a5a', 'left'); tx(g, mmss(G.left), 860, T + 18, 20, G.left < 30 ? '#ff6a5a' : '#fff', 'right');
      tx(g, 'SHIELD', 420, T + 40, 11, '#7fd8ff', 'left'); bar(g, 480, T + 34, 380, 11, sh, '#5fd0ff'); tx(g, 'CORE', 420, T + 60, 11, '#ff8a7a', 'left'); bar(g, 480, T + 54, 250, 11, core, '#ff4a3a'); tx(g, tl + ' turrets', 860, T + 60, 11, '#c6d3e0', 'right', true);
        // shield down: everyone is told, and the attackers see the core marked through the hull
        const fl = .55 + .45 * Math.sin(G.t * 9); if (sh <= 0 && !sb.dead) tx(g, r === 'c' ? 'SHIELD DOWN - IT COMES BACK IF THEY LET UP FOR 4 S' : 'SHIELD DOWN - HIT THE CORE!', 640, T + 96, 18, 'rgba(255,214,90,' + fl + ')');
        if (X && X.camera && !sb.dead) { const V = K.view, pv = X.pv || (X.pv = new THREE.Vector3()), mark = (x, y, z, col, lab) => { pv.set(x, y, z).project(X.camera); if (pv.z > 1 || Math.abs(pv.x) > 1.05 || Math.abs(pv.y) > 1.05) return; const sx = V.x0 + (pv.x + 1) / 2 * (V.x1 - V.x0), sy = V.y0 + (1 - pv.y) / 2 * (V.y1 - V.y0); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(sx - 9, sy - 16); g.lineTo(sx, sy - 5); g.lineTo(sx + 9, sy - 16); g.stroke(); if (lab) tx(g, lab, sx, sy - 26, 11, col); };
          if (r === 'c') { for (const u of G.vehs) if (u !== sb && !u.dead && u.drv) mark(u.x, u.y + 2, u.z, '#ff5a4a', Math.round(Math.hypot(u.x - sb.x, u.z - sb.z)) + ' m'); for (const id in OTH) { const o = OTH[id]; if (Number.isFinite(o.x) && !o.v && !o.dead) mark(o.x, o.y + 2.2, o.z, '#ff9a6a', ''); } }
          else if (sh <= 0 && sb.core) { const c = vPt(sb, sb.core); mark(c[0], c[1], c[2], 'rgba(255,90,74,' + fl + ')', 'CORE'); } } } }
    else if (G.mode === 'hide') { const r = myRole(), hl = roster.filter(q => (G.roles[q.id] || 'h') === 'h').length, np = G.t < HS_WAIT ? HS_WAIT - G.t : HS_PING - ((G.t - HS_WAIT) % HS_PING);
      box2(g, 410, T, 460, 62, .6); tx(g, r === 'h' ? 'YOU ARE HIDING' : 'YOU ARE SEEKING', 430, T + 20, 17, r === 'h' ? '#5fb8ff' : '#ff6a5a', 'left'); tx(g, hl + (hl === 1 ? ' hider' : ' hiders') + ' left', 430, T + 44, 13, '#c6d3e0', 'left', true);
      tx(g, mmss(G.left), 850, T + 20, 22, G.left < 20 ? '#ff6a5a' : '#fff', 'right'); tx(g, G.t < HS_WAIT ? 'Seekers released in ' + Math.ceil(np) : 'Next ping ' + Math.ceil(np), 850, T + 44, 13, '#ffd76a', 'right', true);
      if (hsBlind()) { g.fillStyle = 'rgba(4,6,10,.96)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); tx(g, 'THE HIDERS ARE HIDING', 640, 320, 34, '#fff'); tx(g, 'Eyes closed: ' + Math.ceil(HS_WAIT - G.t), 640, 370, 24, '#ffd76a'); }
      if (hsPing()) { if (r === 'h') { const a = .5 + .5 * Math.sin(G.t * 20); tx(g, 'PINGED - THE SEEKERS SAW WHERE YOU ARE', 640, 200, 22, 'rgba(255,90,74,' + a + ')'); }
        else if (X) for (const q of roster) { if ((G.roles[q.id] || 'h') !== 'h' || q.id === myId) continue; const o = OTH[q.id]; if (!o || !Number.isFinite(o.x)) continue; const p = X.pv2 || (X.pv2 = new THREE.Vector3()); p.set(o.x, o.y + 1, o.z); const dist = Math.hypot(o.x - ME.x, o.z - ME.z); p.project(X.camera); let sx = (p.x * .5 + .5) * 1280, sy = (-p.y * .5 + .5) * 720; if (p.z > 1) { sx = 1280 - sx; sy = 700; } sx = cl(sx, 40, 1240); sy = cl(sy, 60, 680);
          const pu = 1 + .25 * Math.sin(G.t * 18); g.strokeStyle = '#ff3b2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx, sy - 18 * pu); g.lineTo(sx + 14 * pu, sy); g.lineTo(sx, sy + 18 * pu); g.lineTo(sx - 14 * pu, sy); g.closePath(); g.stroke(); tx(g, q.name.toUpperCase() + '  ' + Math.round(dist) + ' m', sx, sy - 30, 14, '#ff6a5a'); } } }
    else if (G.cfg.time) { box2(g, 560, T, 160, 48, .6); tx(g, mmss(G.left), 640, T + 25, 26, G.left < 15 ? '#ff6a5a' : '#fff'); }
    if (G.mode === 'race' || G.mode === 'free' || G.mode === 'coop' || G.mode === 'team') { const rows = roster.map(r => [r, G.blocks[r.id] || 0]).sort((a, b) => b[1] - a[1]); box2(g, L, T + 86, 230, 14 + rows.length * 24, .5); rows.forEach((q, i) => { tx(g, q[0].name, L + 14, T + 106 + i * 24, 15, q[0].col, 'left', true); tx(g, q[1].toLocaleString('en-US'), L + 216, T + 106 + i * 24, 15, '#fff', 'right', true); }); }
    // top right: the map
    if (mini) { const s = 156, x = Rr - s, y = T; g.save(); rr(g, x, y, s, s, 12); g.clip(); g.imageSmoothingEnabled = false; g.drawImage(mini, x, y, s, s); const k = s / (NX * BS);
      if (mi && mi.tg) for (const b of LM.tg[mi.tg]) { g.strokeStyle = '#ff5a3a'; g.lineWidth = 2; const p = 2 + Math.sin(G.t * 5) * 1.5; g.strokeRect(x + b[0] * BS * k - p, y + b[2] * BS * k - p, (b[3] - b[0]) * BS * k + p * 2, (b[5] - b[2]) * BS * k + p * 2); }
      for (const u of G.vehs) if (!u.dead && u !== v) { g.fillStyle = u.drv ? '#ffd76a' : '#ffffff'; g.font = '11px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(u.k[0].toUpperCase(), cl(x + u.x * k, x + 5, x + s - 5), cl(y + u.z * k, y + 5, y + s - 5)); }
      for (const id in OTH) { const o = OTH[id]; if (G.mode === 'hide' && myRole() === 's' && (G.roles[id] || 'h') === 'h' && !hsPing()) continue; g.fillStyle = G.mode === 'hide' ? ((G.roles[id] || 'h') === 'h' ? '#ff3b2a' : '#ffd76a') : o.col || '#3ec5ff'; g.beginPath(); g.arc(x + o.x * k, y + o.z * k, 4, 0, TAU); g.fill(); }
      g.translate(cl(x + ME.x * k, x + 4, x + s - 4), cl(y + ME.z * k, y + 4, y + s - 4)); g.rotate(-ME.yaw); g.fillStyle = '#39d0ff'; g.strokeStyle = '#06202c'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(0, 3); g.lineTo(-5.5, 6); g.closePath(); g.fill(); g.stroke(); g.restore(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; rr(g, x, y, s, s, 12); g.stroke(); }
    // the target, marked in the world
    if (mi && mi.tg && X && !G.over) { const b = LM.tg[mi.tg][0], p = X.pv || (X.pv = new THREE.Vector3()); p.set((b[0] + b[3]) / 2 * BS, (b[4] + 2) * BS, (b[2] + b[5]) / 2 * BS); const dist = Math.hypot(p.x - ME.x, p.z - ME.z); p.project(X.camera); if (p.z < 1 && Math.abs(p.x) < 1 && Math.abs(p.y) < 1) { const sx = V.x0 + (p.x * .5 + .5) * (V.x1 - V.x0), sy = V.y0 + (-p.y * .5 + .5) * (V.y1 - V.y0); g.save(); g.translate(sx, sy - 10); g.rotate(Math.PI / 4); g.strokeStyle = '#ff5a3a'; g.lineWidth = 3; g.strokeRect(-7, -7, 14, 14); g.restore(); tx(g, Math.round(dist) + ' m', sx, sy + 14, 14, '#fff', 'center', true); } }
    // bottom left: health, jetpack, vehicle
    box2(g, L, Bm - 64, 270, 64, .6); tx(g, 'HP', L + 14, Bm - 44, 14, '#fff', 'left'); bar(g, L + 46, Bm - 51, 206, 14, ME.hp / 100, ME.hp > 35 ? '#6fe06a' : '#ff5a4a');
    // the vehicle's durability, big and in the middle: how much more it can take before it breaks
    { const w = v || (ME.wr && G.vehs[ME.wr.id - 1]); if (w) { const k = cl(w.dead ? 0 : w.hp / vc(w).hp, 0, 1), bw = 400, bx = 640 - bw / 2, by = Bm - 30; G.durL = G.durW === w.id ? Math.max(k, (G.durL || 0) - .25 / 60) : k; G.durW = w.id;
      box2(g, bx - 12, by - 30, bw + 24, 50, .6); tx(g, vc(w).n.toUpperCase() + (w.dead ? ' - WRECKED' : ''), bx, by - 15, 13, w.dead ? '#ff6a5a' : '#fff', 'left'); tx(g, w.dead ? (ME.wr && ME.wr.burn && (G.t * 3) % 1 < .5 ? 'BURNING - PRESS E' : 'PRESS E TO CLIMB OUT') : 'DURABILITY ' + Math.ceil(k * 100) + '%', bx + bw, by - 15, 12, w.dead ? '#ffd76a' : '#9fb3c8', 'right');
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(bx, by, bw, 12); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(bx, by, bw * G.durL, 12); g.fillStyle = k > .5 ? '#6fe06a' : k > .25 ? '#ffc24a' : '#ff5a4a'; g.fillRect(bx, by, bw * k, 12); g.fillStyle = 'rgba(0,0,0,.45)'; for (let i = 1; i < 10; i++) g.fillRect(bx + bw * i / 10 - 1, by, 2, 12); } }
    const vw = v || (ME.wr && G.vehs[ME.wr.id - 1]); if (vw) { tx(g, 'IN', L + 14, Bm - 20, 13, '#ffd76a', 'left'); tx(g, vc(vw).n.toUpperCase(), L + 46, Bm - 20, 13, '#ffd76a', 'left'); } else { tx(g, 'JET', L + 14, Bm - 20, 13, '#39d0ff', 'left'); bar(g, L + 56, Bm - 26, 196, 12, ME.fuel / 2.2, '#39d0ff'); }
    // bottom right: what you are holding, or the vehicle's guns (on a touch screen it moves up under the map, out of the buttons' way)
    g.save(); if (TC.on) g.translate(0, T + 168 - (Bm - 84));
    if (!ME.wr) box2(g, Rr - 330, Bm - 84, 330, 84, .6);
    if (ME.wr) { } else if (v) { const t = { tank: vc(v).gun === 'art' ? ['Howitzer (aim high to lob)', 'Machine gun', ''] : vc(v).gun === 'flak' ? ['Twin flak guns', 'Machine gun', 'Shells burst near aircraft'] : vc(v).gun === 'mlrs' ? ['Rocket salvo (8)', 'Machine gun', ''] : ['Cannon', 'Machine gun', ''], heli: ['Gun', 'Rockets', v.vt === 'tilt' ? 'Hold W to tilt forward and fly fast' : 'Space up, Shift down'], jet: v.vt === 'swing' ? ['-', '-', 'Space: the bomb' + (v.mb > 0 ? ' (' + Math.ceil(v.mb) + ' s)' : ' (ready)')] : vc(v).civ ? ['-', '-', 'No weapons: Space/Shift do nothing'] : v.vt === 'prop' ? ['Machine guns', 'Drop a bomb', ''] : v.vt === 'gship' ? ['Side gatling', 'Heavy cannon', 'A/D turn  W/S climb'] : v.vt === 'drone' ? ['Detonate', '-', 'Booms on impact, you stay safe'] : vc(v).glide ? ['-', 'Drop the bomb' + (v.gb ? ' (used)' : ''), 'No engine: dive for speed'] : ['Cannon', 'Rockets', v.vt === 'bjet' ? 'Space: bomb carpet (' + Math.floor(v.bombs === undefined ? 30 : v.bombs) + ')' : 'Space: bombs  W: boost'], boat: vc(v).civ ? ['-', '-', 'A pleasure cruise'] : v.vt === 'sub' ? ['Lead spitter', 'Deck gun', 'Space: torpedoes'] : v.vt === 'battleship' ? ['Main guns broadside', 'Flak + secondary guns', 'Space: torpedoes'] : v.vt === 'carrier' ? ['Flak guns', 'Lead spitter (anti-air)', 'Space: launch a fighter'] : ['Deck gun', 'Torpedo', ''], car: vc(v).gun ? ['Roof gun', 'Rockets', ''] : ['Horn', '-', 'Ram walls at speed'] }[v.k]; tx(g, 'Click: ' + t[0], Rr - 314, Bm - 62, 16, '#fff', 'left'); tx(g, 'Right click: ' + t[1], Rr - 314, Bm - 40, 16, '#fff', 'left'); tx(g, t[2] ? t[2] + '   E: out' : 'E: get out', Rr - 314, Bm - 18, 13, '#9fb3c8', 'left', true);
      if (v.k === 'jet' || v.k === 'heli') { tx(g, Math.round(v.k === 'jet' ? v.sp * 3.6 : Math.hypot(v.vx, v.vz) * 3.6) + ' km/h', Rr - 16, Bm - 62, 16, '#39d0ff', 'right'); tx(g, 'ALT ' + Math.round(v.y - SEA), Rr - 16, Bm - 40, 16, '#39d0ff', 'right'); } else if (v.k === 'tank') bar(g, Rr - 110, Bm - 68, 94, 10, 1 - Math.max(0, v.cd) / vq(v, 'cd', 1.9), '#ffb02e'); else if (v.k === 'car') tx(g, Math.round(Math.abs(v.sp) * 3.6) + ' km/h', Rr - 16, Bm - 62, 16, '#39d0ff', 'right'); }
    else { const o = owned(), k = curW(), w = WPN[k]; tx(g, w.n.toUpperCase(), Rr - 16, Bm - 60, 22, '#fff', 'right'); if (TC.on) zones.push({ x: Rr - 260, y: Bm - 84, w: 250, h: 70, fn: () => openWpn(true) }); if (w.beam) bar(g, Rr - 216, Bm - 40, 200, 10, ME.heat, ME.over ? '#ff4a3a' : '#ff9a3a'); else if (w.lance) bar(g, Rr - 216, Bm - 40, 200, 10, ME.cd > 0 ? 1 - ME.cd / w.rate : ME.chg, ME.cd > 0 ? '#5a6878' : '#6ff0ff'); else if (w.rate >= 1) bar(g, Rr - 216, Bm - 40, 200, 10, 1 - Math.max(0, ME.cd) / w.rate, '#ffb02e');
      const n = o.length; for (let i = 0; i < n; i++) { const xx = Rr - 16 - (n - i) * 25; g.fillStyle = i === ME.wi % n ? GAME.accent : 'rgba(255,255,255,.25)'; rr(g, xx, Bm - 24, 21, 17, 4); g.fill(); g.font = '11px ' + FONT; g.textAlign = 'center'; g.fillStyle = i === ME.wi % n ? '#0d1520' : '#fff'; g.fillText(i + 1, xx + 10.5, Bm - 15); }
      const st = G.projs.reduce((a, p) => a + (p.own && p.k === 'sticky' && p.stuck && !p.fuse ? 1 : 0), 0); if (st) tx(g, 'X: set off ' + st, Rr - 314, Bm - 60, 14, '#ff9a3a', 'left', true); }
    g.restore();
    // prompts in the middle
    if (!G.over && !paused) { const nv = !v && !ME.dead ? nearVeh() : null; if (nv) { box2(g, 540, 440, 200, 40, .65); tx(g, 'E   ' + vc(nv).n.toUpperCase(), 640, 461, 18, '#ffd76a'); }
      if (v && v.k === 'jet') { if (FX.warn) tx(g, 'TURN BACK', 640, 250, 34, '#ff5a3a'); else if (v.air && v.pitch < -.1 && v.y - Math.max(topAt(v.x, v.z, v.y), SEA) < 30 && Math.sin(G.t * 14) > 0) tx(g, 'PULL UP', 640, 250, 34, '#ff5a3a'); else if (!v.air && v.sp < 2) tx(g, 'Hold W to take off', 640, 250, 22, '#fff'); }
      if (ME.dead && ME.crash) { tx(g, ME.crash.n.toUpperCase() + ' WRECKED', 640, 150, 40, '#ff6a5a'); tx(g, ME.crash.why, 640, 192, 18, '#ffd76a'); tx(g, ME.crash.live ? 'Still alive... hold on' : 'Respawning in ' + Math.ceil(ME.dead), 640, 222, 16, '#fff', 'center', true); }
      else if (ME.dead) { tx(g, 'KNOCKED OUT', 640, 300, 44, '#ff6a5a'); tx(g, 'Back at base in ' + Math.ceil(ME.dead), 640, 346, 18, '#fff', 'center', true); }
      for (const c of G.calls) if (c.k === 'orbital') tx(g, 'ORBITAL STRIKE IN ' + Math.max(0, c.t).toFixed(1), 640, 210, 24, '#ffd76a'); }
    toasts.forEach((q, i) => { const a = cl(q.t, 0, 1); g.globalAlpha = a; const w = Math.min(760, 40 + q.s.length * 9.6); box2(g, 640 - w / 2, V.y1 - 150 - i * 40, w, 34, .7, 10); tx(g, q.s, 640, V.y1 - 132 - i * 40, 16, '#fff', 'center', true); g.globalAlpha = 1; });
    if (!G.over && !NOHUD) drawLock(g);
    if (G.over) drawReport(g); else if (G.ai && G.ai.pick) aiPick(g); else if (wpnOpen) drawWpn(g); else if (spawnOpen) drawSpawn(g); else if (paused) drawPause(g); else if (TC.on) drawTouch(g);
  }
  function openWpn(on) { wpnOpen = on; if (on) { paused = false; try { document.exitPointerLock(); } catch (e) {} for (const k in keys) keys[k] = false; IN.fire = IN.alt = 0; } else if (!TC.on) lockNow(); }
  function drawWpn(g) { const V = K.view, th = wpnThumbs(), o = owned(), cols = 4, cw = 228, ch = 132, gx = 640 - (cols * cw + (cols - 1) * 12) / 2, rows = Math.ceil(o.length / cols), top = 360 - (rows * (ch + 12) + 70) / 2;
    g.fillStyle = 'rgba(6,12,20,.62)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); box2(g, gx - 24, top - 20, cols * cw + (cols - 1) * 12 + 48, rows * (ch + 12) + 96, .92, 18); tx(g, G.mode === 'sandbox' ? 'ALL WEAPONS' : 'WEAPONS', 640, top + 16, 26, '#fff');
    o.forEach((k, i) => { const x = gx + (i % cols) * (cw + 12), y = top + 44 + ((i / cols) | 0) * (ch + 12), on = i === ME.wi % o.length; btn(g, '', x, y, cw, ch, () => { ME.wi = i; ME.chg = 0; openWpn(false); });
      if (on) { g.strokeStyle = GAME.accent; g.lineWidth = 3; rr(g, x + 1, y + 1, cw - 2, ch - 2, 10); g.stroke(); }
      if (th[k]) g.drawImage(th[k], x + 24, y + 4, 180, 98); tx(g, WPN[k].n.toUpperCase(), x + cw / 2, y + 112, 14, on ? GAME.accent : '#fff'); tx(g, i < 9 ? String(i + 1) : i === 9 ? '0' : i === 10 ? '-' : '=', x + 16, y + 20, 14, '#9fb3c8'); });
    tx(g, TC.on ? 'Tap a weapon.' : 'Click a weapon or press its key. Tab, B or Escape closes.', 640, top + 44 + rows * (ch + 12) + 22, 13, '#9fb3c8', 'center', true); }
  // where a point in the world is on screen, or null when it is behind or off it
  const scrPt = (x, y, z) => { if (!X || !X.camera) return null; const V = K.view, p = X.pv || (X.pv = new THREE.Vector3()); p.set(x, y, z).project(X.camera); if (p.z > 1 || Math.abs(p.x) > 1.1 || Math.abs(p.y) > 1.1) return null; return [V.x0 + (p.x + 1) / 2 * (V.x1 - V.x0), V.y0 + (1 - p.y) / 2 * (V.y1 - V.y0)]; };
  // the lock: brackets closing in on the target while it builds, red when locked with the missiles left; and a warning when one is chasing you
  function drawLock(g) { const v = ME.veh, L = ME.lk;
    // the lock square: its corners appear one at a time (clockwise from the top left) in orange while locking, then the whole square flashes red once locked
    if (v && L && L.id) { const u = G.vehs[L.id - 1], s = u && scrPt(u.x, u.y + 1.2, u.z); if (s) { const on = L.on, r = 26, a = r * .55, fl = .5 + .5 * Math.sin(G.t * 18), c = on ? 'rgba(255,58,46,' + (.35 + .65 * fl) + ')' : '#ff9a1f', n = on ? 4 : L.t * 4;
      g.strokeStyle = c; g.lineWidth = on ? 3.5 : 3; g.lineCap = 'square';
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], k) => { const f = cl(n - k, 0, 1); if (f <= 0) return; const x = s[0] + sx * r, y = s[1] + sy * r, l = a * f; g.beginPath(); g.moveTo(x - sx * l, y); g.lineTo(x, y); g.lineTo(x, y - sy * l); g.stroke(); });
      if (on) { g.lineWidth = 1.5; g.strokeRect(s[0] - r, s[1] - r, r * 2, r * 2); } g.lineCap = 'butt';
      tx(g, on ? 'LOCKED  ' + L.n : L.str ? 'LOCKING - FLYING STRAIGHT' : 'LOCKING', s[0], s[1] + r + 18, 12, c); } }
    if (v && G.projs.some(p => p.tg === v.id && !p.gone)) { const a = .55 + .45 * Math.sin(G.t * 16); tx(g, 'MISSILE INCOMING - TURN HARD', 640, 250, 22, 'rgba(255,74,58,' + a + ')'); } }
  function openSpawn(on) { spawnOpen = on; if (on) { paused = false; try { document.exitPointerLock(); } catch (e) {} for (const k in keys) keys[k] = false; IN.fire = IN.alt = 0; } else lockNow(); }
  const SPAWNC = [['TANKS', ['ltank', 'tank', 'htank', 'atank', 'ftank', 'rtank']], ['HELICOPTERS', ['sheli', 'heli', 'hheli', 'tilt']], ['PLANES', ['ijet', 'jet', 'sstrike', 'ajet', 'prop', 'bjet']], ['SPECIAL', ['swing', 'gship', 'glider', 'drone', 'airliner']], ['CARS', ['car', 'truck', 'armor']], ['BOATS', ['boat', 'yacht', 'battleship', 'carrier']]];
  const SPAWND = { ltank: 'Fast, light shell', tank: 'Big cannon, drives through walls', htank: 'Slow. Huge shell, thick armour', sheli: 'Quick and small', heli: 'Gun and rockets', hheli: 'Twin rotors. Tough, big rockets',
    ijet: 'Fastest thing on the island', jet: 'Gun, rockets, bombs on Space', bjet: 'Hold Space: a carpet of 60 big bombs', car: 'Quick. Crashes through fences', truck: 'Heavier. Ploughs through walls', armor: 'Roof gun and rockets', boat: 'Placed on the nearest water',
    atank: 'Lobs huge shells a long way', ftank: 'Shreds helicopters and jets', rtank: 'Eight rockets in one go', ajet: 'Big nose gun, rockets, bombs', gship: 'Circles while you aim the side guns', sstrike: 'Wings sweep back for speed (hold W)', tilt: 'Hovers, then tilts forward to fly fast', drone: 'Fly it from safety, then blow it up', glider: 'Silent, cannot be locked, one big bomb', prop: 'Old-school guns and a bomb', airliner: 'Huge and slow. No weapons', swing: 'One giant bomb. Cannot be locked', yacht: 'Fast, fancy, no guns', battleship: 'Nine big guns, fires where you aim', carrier: 'Flight deck. Space launches a fighter' };
  // text squeezed to fit a width: a smaller size first, then two lines
  function fitTx(g, s, x, y, size, w, col, soft) { let sz = size; g.font = (soft ? '800 ' : '') + sz + 'px ' + (soft ? 'Nunito,sans-serif' : FONT); while (sz > 8 && g.measureText(s).width > w) { sz--; g.font = (soft ? '800 ' : '') + sz + 'px ' + (soft ? 'Nunito,sans-serif' : FONT); }
    if (g.measureText(s).width <= w) return tx(g, s, x, y, sz, col, 'center', soft); const wds = s.split(' '); let a = '', i = 0; while (i < wds.length && g.measureText((a + ' ' + wds[i]).trim()).width <= w) a = (a + ' ' + wds[i++]).trim(); tx(g, a, x, y - sz * .55, sz, col, 'center', soft); tx(g, wds.slice(i).join(' '), x, y + sz * .6, sz, col, 'center', soft); }
  // the spawn menu: a tab per family across the top, the vehicles as big cards with a picture, a line about each and
  // three bars (speed, armour, firepower). Number keys switch tabs; clicking a card spawns it
  const SPC = ['#8fb36a', '#5fc4ff', '#ffb04a', '#c58cff', '#ff8a6a', '#4ad0c0'], NEWV = { gship: 1, sstrike: 1, tilt: 1, drone: 1, glider: 1 };
  const BASESP = { tank: 9, car: 20, heli: 17, jet: 46, boat: 18 };
  let spTab = 0;
  function spawnPick(vt) { openSpawn(false); if (VEH[vt].b === 'jet') { if (ME.veh) toast('Get out first: planes are placed on the ground'); else startPlace(vt); } else reqSpawn(vt); }
  function drawSpawn(g) { const V = K.view, th = vehThumbs(); spTab = cl(spTab, 0, SPAWNC.length - 1);
    g.fillStyle = 'rgba(6,12,20,.68)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); box2(g, 96, 70, 1088, 610, .95, 18); tx(g, 'SPAWN A VEHICLE', 640, 104, 28, '#fff');
    // the tabs
    const TW = 1048 / SPAWNC.length; SPAWNC.forEach(([nm, list], ci) => { const x = 116 + ci * TW, y = 126, w = TW - 8, h = 46, on = ci === spTab, hot = mx >= x && mx <= x + w && my >= y && my <= y + h, c = SPC[ci % SPC.length];
      g.fillStyle = on ? c : hot ? 'rgba(255,255,255,.14)' : 'rgba(18,30,46,.9)'; rr(g, x, y, w, h, 10); g.fill(); g.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.16)'; g.lineWidth = 2; g.stroke();
      if (!on) { g.fillStyle = c; g.fillRect(x + 12, y + h - 6, w - 24, 3); }
      tx(g, nm, x + w / 2, y + 19, 15, on ? '#0d1520' : '#fff'); tx(g, list.length + ' vehicles', x + w / 2, y + 36, 11, on ? '#0d1520' : '#9fb3c8', 'center', true);
      zones.push({ x, y, w, h, fn: () => { spTab = ci; } }); });
    // the cards: three across, two down
    const [, list] = SPAWNC[spTab], col = SPC[spTab % SPC.length], CWd = 340, CH = 214;
    list.forEach((vt, i) => { const x = 116 + (i % 3) * (CWd + 14), y = 186 + Math.floor(i / 3) * (CH + 14), c = VEH[vt], hot = mx >= x && mx <= x + CWd && my >= y && my <= y + CH, lift = hot ? -3 : 0, yy = y + lift;
      g.save(); if (hot) { g.shadowColor = col; g.shadowBlur = 22; } g.fillStyle = 'rgba(16,26,40,.96)'; rr(g, x, yy, CWd, CH, 14); g.fill(); g.restore();
      g.strokeStyle = hot ? col : 'rgba(255,255,255,.14)'; g.lineWidth = hot ? 3 : 2; rr(g, x, yy, CWd, CH, 14); g.stroke();
      // the picture on a soft spotlight
      g.save(); rr(g, x + 8, yy + 8, CWd - 16, 128, 10); g.clip(); const gr = g.createRadialGradient(x + CWd / 2, yy + 70, 10, x + CWd / 2, yy + 70, 190); gr.addColorStop(0, hot ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.1)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(x + 8, yy + 8, CWd - 16, 128);
      if (th[vt]) { const sc2 = hot ? 1.05 : 1, w2 = (CWd - 16) * sc2, h2 = w2 * th[vt].height / th[vt].width; g.drawImage(th[vt], x + CWd / 2 - w2 / 2, yy + 72 - h2 / 2, w2, h2); } g.fillStyle = gr; g.globalAlpha = .35; g.fillRect(x + 8, yy + 8, CWd - 16, 128); g.globalAlpha = 1; g.restore();
      if (NEWV[vt]) { g.fillStyle = '#ffd76a'; rr(g, x + CWd - 58, yy + 14, 44, 20, 6); g.fill(); tx(g, 'NEW', x + CWd - 36, yy + 25, 11, '#0d1520'); }
      fitTx(g, c.n.toUpperCase(), x + CWd / 2, yy + 152, 17, CWd - 24, '#fff'); fitTx(g, SPAWND[vt] || '', x + CWd / 2, yy + 172, 11, CWd - 24, '#9fb3c8', true);
      // three bars: speed, armour, firepower
      const spd = (c.spd || 1) * (BASESP[c.b] || 10), stats = [['SPEED', Math.min(1, spd / 62)], ['ARMOUR', Math.min(1, c.hp / 1000)], ['FIREPOWER', c.civ ? 0 : Math.min(1, (c.dm || 1) * (c.b === 'tank' ? .75 : c.b === 'car' ? .45 : .6))]];
      stats.forEach(([lb, f], k) => { const bx = x + 14 + k * ((CWd - 28) / 3), bw = (CWd - 28) / 3 - 10; tx(g, lb, bx, yy + 191, 9, '#7f93a8', 'left', true); g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, bx, yy + 198, bw, 6, 3); g.fill(); g.fillStyle = col; rr(g, bx, yy + 198, Math.max(4, bw * f), 6, 3); g.fill(); });
      zones.push({ x, y: yy, w: CWd, h: CH, fn: () => spawnPick(vt) }); });
    tx(g, 'Click a vehicle to spawn it. Number keys 1 to ' + SPAWNC.length + ' switch tabs. V or Escape closes.', 640, 662, 13, '#9fb3c8', 'center', true);
    btn(g, 'CANCEL', 1034, 634, 132, 36, () => openSpawn(false), { size: 15 }); }
  function drawPause(g) { const V = K.view, sp = canSpawn(), h = sp ? 400 : 340; g.fillStyle = 'rgba(6,12,20,.55)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); box2(g, 440, 190, 400, h, .9); tx(g, 'PAUSED', 640, 236, 34, '#fff');
    if (sp) btn(g, 'SPAWN VEHICLE', 480, 410, 320, 50, () => openSpawn(true), { size: 18 });
    btn(g, 'RESUME', 480, 280, 320, 56, () => { paused = false; lockNow(); }); btn(g, 'GRAPHICS: ' + gfxName(), 480, 348, 320, 50, cycleGfx, { size: 16 }); btn(g, 'LEAVE', 480, sp ? 470 : 410, 320, 50, () => { if (G.stat.n > 0 && G.mode !== 'mission') { paused = false; endRound(false); } else toMenu(); }, { size: 18 });
    tx(g, online ? 'Room ' + MP.code : 'Click RESUME to take the mouse back', 640, sp ? 556 : 496, 14, '#9fb3c8', 'center', true); }
  function cycleGfx() { SV.lite = SV.lite === -1 ? 0 : SV.lite === 0 ? 2 : SV.lite === 2 ? 1 : SV.lite === 1 ? 3 : -1; saveNow(); if (X) { X.autoLow = false; applyQ(); } }
  const gfxName = () => (SV.lite === -1 ? 'AUTO · ' : '') + qMode().toUpperCase();
  function drawReport(g) {
    const V = K.view, S = G.stat, mi = G.mission != null ? MISSIONS[G.mission] : null; g.fillStyle = 'rgba(6,12,20,.6)'; g.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0); box2(g, 360, 90, 560, 566, .93, 18);
    tx(g, G.mode === 'ai' ? (G.ai.fmt === 'endless' ? (G.ai.newBest ? 'NEW BEST SCORE!' : 'GAME OVER') : G.win ? 'ALL OBJECTIVES DONE' : 'MISSION LEFT') : G.mode === 'sub' ? (G.hw === 'a' ? 'THE LEVIATHAN IS SUNK' : 'THE LEVIATHAN SURVIVED') + (G.win ? ' - YOU WIN' : '') : G.mode === 'hide' ? (G.hw === 'h' ? 'THE HIDERS GOT AWAY' : 'ALL HIDERS FOUND') + (G.win ? ' - YOU WIN' : '') : G.mode === 'team' ? (G.win ? 'YOUR TEAM WINS' : 'YOUR CORE IS GONE') : mi ? (G.win ? 'MISSION COMPLETE' : 'OUT OF TIME') : G.mode === 'race' ? 'RACE OVER' : 'DAMAGE REPORT', 640, 138, 36, (mi || G.mode === 'team') && !G.win ? '#ff6a5a' : '#ffd76a');
    if ((mi || (G.mode === 'ai' && G.ai.fmt === 'obj')) && G.win) for (let i = 0; i < 3; i++) tx(g, '★', 592 + i * 48, 188, 44, i < G.stars ? '#ffd76a' : 'rgba(255,255,255,.18)'); else if (G.mode === 'daily') tx(g, G.ranked ? 'Today\'s ranked score: ' + S.n.toLocaleString('en-US') : 'Practice run. Ranked today: ' + (SV.daily ? SV.daily.score.toLocaleString('en-US') : 0), 640, 186, 18, '#39d0ff', 'center', true);
    let y = 236; const row = (a, b, c) => { tx(g, a, 410, y, 19, '#c6d3e0', 'left', true); tx(g, b, 870, y, 22, c || '#fff', 'right'); y += 44; };
    if (G.mode === 'race' || G.mode === 'free' || G.mode === 'coop' || G.mode === 'team') { roster.map(r => [r, G.blocks[r.id] || 0]).sort((a, b) => b[1] - a[1]).forEach((q, i) => row((i + 1) + '.  ' + q[0].name, q[1].toLocaleString('en-US'), q[0].col)); y += 6; }
    else if (G.mode === 'ai') { const A = G.ai; if (A.fmt === 'endless') row('Waves reached', A.wave); row('Enemies destroyed', A.kills); row(A.fmt === 'endless' ? 'Lives used' : 'Times you went down', A.deaths); }
    else { row('Blocks destroyed', S.n.toLocaleString('en-US')); row('Biggest single blast', S.big.toLocaleString('en-US')); row('Biggest collapse', S.fall.toLocaleString('en-US')); row('Vehicles wrecked', S.veh); }
    row('Score', G.score.toLocaleString('en-US'), '#ff9a3a'); row('Cash earned', money(G.pay), '#ffd76a');
    if (online && !MP.isHost()) tx(g, 'Waiting for the host...', 640, 566, 16, '#9fb3c8', 'center', true); else btn(g, 'AGAIN', 400, 548, 230, 56, () => { const cfg = Object.assign({}, G.cfg, { seed: 7 }); if (online) { netSend({ t: 'again', cfg }); } startGame(cfg); });
    btn(g, 'MENU', 650, 548, 230, 56, toMenu); btn(g, 'SAVE PICTURE', 520, 612, 240, 34, saveCard, { size: 14 });
  }
  /* ----- menus ----- */
  function drawMenu(g) {
    const V = K.view, L = V.x0 + 70; const gr = g.createLinearGradient(V.x0, 0, V.x0 + 620, 0); gr.addColorStop(0, 'rgba(6,12,20,.82)'); gr.addColorStop(1, 'rgba(6,12,20,0)'); g.fillStyle = gr; g.fillRect(V.x0, V.y0, 620, V.y1 - V.y0);
    tx(g, 'BLASTFIELD', L, 92, 62, '#fff', 'left'); tx(g, 'Every wall breaks.', L + 4, 140, 20, GAME.accent, 'left', true); tx(g, money(SV.cash), L, 186, 26, '#ffd76a', 'left');
    // the island keeps building behind the menu; you can pick a mode straight away
    if (X && X.loadN) tx(g, 'Building the island... ' + Math.round((1 - dirty.size / X.loadN) * 100) + '%', L, V.y1 - 30, 13, '#c6d3e0', 'left', true);
    const items = [['SANDBOX', () => { panel = 'maps'; }, 'Three maps. Break anything, no clock'], ['MISSIONS', () => { panel = 'missions'; }, Object.values(SV.stars).reduce((a, b) => a + b, 0) + ' / ' + MISSIONS.length * 3 + ' stars'], ['VS AI', () => { panel = 'ai'; }, 'Dogfights and tank battles'], ['DAILY DEMOLITION', () => startGame({ mode: 'daily', seed: 7, time: 90, day: dayNow() }), SV.daily && SV.daily.day === dayNow() ? 'Today: ' + SV.daily.score.toLocaleString('en-US') : 'Same for everyone today'], ['PLAY ONLINE', () => { panel = 'online'; }, 'Up to 4 friends, room code'], ['ARMORY', () => { panel = 'armory'; }, owned().length + ' / ' + WORDER.length + ' weapons'], ['SETTINGS', () => { panel = 'settings'; }, '']];
    items.forEach((it, i) => btn(g, it[0], L, 214 + i * 64, 330, 56, it[1], { sub: it[2], sel: (panel === 'maps' && i === 0) || (panel === 'missions' && i === 1) || (panel === 'ai' && i === 2) || (panel === 'online' && i === 4) || (panel === 'armory' && i === 5) || (panel === 'settings' && i === 6) }));
    const px = Math.max(L + 380, V.x1 - 700), pw = V.x1 - 50 - px;
    if (panel === 'missions' || (panel === 'online' && onMode === 'coop')) { box2(g, px, 80, pw, 580, .84); tx(g, panel === 'online' ? 'PICK A MISSION' : 'MISSIONS', px + 24, 108, 24, '#fff', 'left'); const tw = (pw - 48 - 20) / 3;
      Object.keys(MAPS).forEach((mk, j) => btn(g, MAPS[mk].n.toUpperCase(), px + 24 + j * (tw + 10), 128, tw, 34, () => { misMap = mk; }, { size: 13, sel: misMap === mk }));
      const L = MISSIONS.map((m, i) => [m, i]).filter(q => (q[0].map || 'rust') === misMap), rh = Math.min(56, (650 - 174) / L.length);
      L.forEach(([m, i], j) => { const y = 174 + j * rh, st = SV.stars[i] || 0, open = j === 0 || SV.stars[L[j - 1][1]] || panel === 'online'; btn(g, '', px + 18, y, pw - 36, rh - 4, () => { if (panel === 'online') { onMis = i; openLobby(); } else startGame({ mode: 'mission', mission: i, seed: 7, time: m.time, map: m.map || 'rust' }); }, { off: !open });
        tx(g, (j + 1) + '. ' + m.n, px + 36, y + rh * .3, 15, open ? '#fff' : '#7d8794', 'left'); tx(g, open ? m.d : 'Finish the one before', px + 36, y + rh * .68, 11, '#9fb3c8', 'left', true); tx(g, '★'.repeat(st) + '☆'.repeat(3 - st), px + pw - 36, y + rh * .3, 15, '#ffd76a', 'right'); tx(g, money(m.pay), px + pw - 36, y + rh * .68, 12, '#ffd76a', 'right', true); }); }
    else if (panel === 'ai') aiPanel(g, px, pw);
    else if (panel === 'maps') { box2(g, px, 80, pw, 560, .84); tx(g, 'SANDBOX: PICK A MAP', px + 24, 114, 24, '#fff', 'left'); const art = { rust: 6, frost: 39, sun: 34, forts: 7, air: 4 }, art2 = { rust: 13, frost: 32, sun: 37, forts: 3, air: 10 }, CH = Math.min(106, Math.floor(452 / Object.keys(MAPS).length));
      Object.keys(MAPS).forEach((mk, i) => { const y = 136 + i * (CH + 8); btn(g, '', px + 24, y, pw - 48, CH, () => startGame({ mode: 'sandbox', seed: 7, map: mk })); const im = X && X.atlas.image, t1 = art[mk], t2 = art2[mk];
        if (im) { g.imageSmoothingEnabled = false; g.drawImage(im, (t1 % 8) * 256 + 16, (t1 >> 3) * 256 + 16, 224, 112, px + 38, y + 8, 110, CH / 2 - 10); g.drawImage(im, (t2 % 8) * 256 + 16, (t2 >> 3) * 256 + 16, 224, 112, px + 38, y + CH / 2, 110, CH / 2 - 10); g.imageSmoothingEnabled = true; }
        tx(g, MAPS[mk].n.toUpperCase(), px + 168, y + CH * .28, 22, '#fff', 'left'); tx(g, MAPS[mk].d, px + 168, y + CH * .56, 14, '#c6d3e0', 'left', true); tx(g, mk === worldMap && X && !X.loadN ? 'Ready' : 'Takes a few seconds to build', px + 168, y + CH * .82, 12, '#9fb3c8', 'left', true); }); }
    else if (panel === 'online') { box2(g, px, 80, pw, 460, .84); btn(g, 'MAP: ' + MAPS[onMap].n.toUpperCase(), px + 24, 432, pw - 48, 46, () => { const k = Object.keys(MAPS); onMap = k[(k.indexOf(onMap) + 1) % k.length]; }, { size: 16, sub: 'For Free Play, Wreck Race and Hide & Seek' }); tx(g, 'PLAY ONLINE', px + 24, 114, 26, '#fff', 'left'); const md = [['free', 'FREE PLAY', 'One shared town, no clock. Friends can join any time'], ['race', 'WRECK RACE', 'Three minutes. Most blocks wins'], ['coop', 'CO-OP MISSION', 'Do a mission together'], ['team', 'BASE BATTLE', '1v1 or 2v2 on Twin Forts. Blow up their core'], ['hide', 'HIDE & SEEK', 'Hiders hide, seekers hunt. Hiders flash up every 30 s'], ['sub', 'LEVIATHAN', 'One drives a 300 m submarine, the rest sink it']];
      md.forEach((m, i) => btn(g, m[1], px + 24, 132 + i * 50, pw - 48, 45, () => { onMode = m[0]; if (m[0] !== 'coop') openLobby(); }, { sub: m[2] })); tx(g, 'Make a room, share the 4-letter code, and start when everyone is in.', px + 24, 500, 14, '#9fb3c8', 'left', true); }
    else if (panel === 'armory') { box2(g, px, 80, pw, 580, .84); tx(g, 'ARMORY', px + 24, 114, 26, '#fff', 'left'); const cw = (pw - 48 - 20) / 3;
      WORDER.forEach((k, i) => { const w = WPN[k], x = px + 24 + (i % 3) * (cw + 10), y = 144 + ((i / 3) | 0) * 126, own = SV.own[k], can = SV.cash >= w.price; const lv = lvl(k), uc = upCost(k); btn(g, '', x, y, cw, 116, () => { if (own) { if (lv < 3 && SV.cash >= uc) { SV.cash -= uc; SV.up[k] = lv + 1; saveNow(); if (X) X.wthumbs = null; FX.snd('buy'); toast(w.n + ' is now level ' + (lv + 2)); } else if (lv < 3) FX.snd('no'); return; } if (can) { SV.cash -= w.price; SV.own[k] = 1; saveNow(); FX.snd('buy'); toast(w.n + ' unlocked'); } else FX.snd('no'); }, { off: !own && !can }); const th = X && wpnThumbs()[k], iw = cw - 8, ih = Math.round(iw * .6) > 66 ? 66 : Math.round(iw * .6); if (th) { g.save(); rr(g, x + 4, y + 4, iw, ih, 8); g.clip(); { const sh2 = Math.min(192, 320 * ih / iw); g.drawImage(th, 0, (192 - sh2) / 2, 320, sh2, x + 4, y + 4, iw, ih); } if (!own) { g.fillStyle = can ? 'rgba(10,14,20,.25)' : 'rgba(10,14,20,.55)'; g.fillRect(x + 4, y + 4, iw, ih); } g.restore(); if (!own && !can) tx(g, '🔒', x + iw - 10, y + 20, 14, '#fff'); }
        tx(g, w.n, x + 10, y + ih + 18, 14, own || can ? '#fff' : '#8c97a5', 'left'); tx(g, ['Bullets', 'Explosive', 'Laser'][w.shape], x + cw - 10, y + ih + 18, 11, ['#c6d3e0', '#ff9a3a', '#6ff0ff'][w.shape], 'right', true); tx(g, own ? (lv >= 3 ? 'MAX' : 'UPGRADE ' + money(uc)) : money(w.price), x + 10, y + ih + 38, own ? 12 : 14, own ? (lv >= 3 || SV.cash >= uc ? '#7be36a' : '#8c97a5') : '#ffd76a', 'left'); if (own) for (let q = 0; q < 3; q++) { g.fillStyle = q < lv ? '#ffd76a' : 'rgba(255,255,255,.18)'; g.fillRect(x + cw - 66 + q * 19, y + ih + 35, 14, 5); } }); tx(g, 'Upgrades: bigger blasts and harder hits, three levels each.', px + 24, 664 - 16, 13, '#9fb3c8', 'left', true); }
    else if (panel === 'settings') { box2(g, px, 80, pw, 380, .84); tx(g, 'SETTINGS', px + 24, 114, 26, '#fff', 'left'); btn(g, 'GRAPHICS: ' + gfxName(), px + 24, 150, pw - 48, 60, cycleGfx, { sub: 'Balanced suits Chromebooks: shadows on, resolution adjusts itself', size: 19 });
      tx(g, 'Mouse speed', px + 28, 258, 18, '#fff', 'left', true); btn(g, '-', px + pw - 230, 234, 56, 48, () => { SV.sens = cl(+(SV.sens - .1).toFixed(1), .3, 3); saveNow(); }); tx(g, (SV.sens || 1).toFixed(1), px + pw - 136, 258, 22, '#fff'); btn(g, '+', px + pw - 100, 234, 56, 48, () => { SV.sens = cl(+(SV.sens + .1).toFixed(1), .3, 3); saveNow(); });
      btn(g, 'FLIP UP AND DOWN: ' + (SV.inv ? 'ON' : 'OFF'), px + 24, 300, (pw - 58) / 2, 56, () => { SV.inv = SV.inv ? 0 : 1; saveNow(); }, { size: 15 }); btn(g, 'MENU MUSIC: ' + (SV.music !== 0 ? 'ON' : 'OFF'), px + 34 + (pw - 58) / 2, 300, (pw - 58) / 2, 56, () => { SV.music = SV.music !== 0 ? 0 : 1; saveNow(); }, { size: 15 }); tx(g, 'WASD move · mouse aim · E vehicles · G grenade · X sticky bombs · R rebuild (sandbox)', px + 24, 410, 13, '#9fb3c8', 'left', true); }
    else { box2(g, px, V.y1 - 250, pw, 190, .6); tx(g, 'HOW IT WORKS', px + 24, V.y1 - 220, 18, GAME.accent, 'left'); ['Everything is made of blocks. Shoot them, blast them, cut them.', 'Take out what holds a building up and the rest falls.', 'Tanks, helicopters, jets and boats are parked around town: press E.', 'Destroying things earns cash for bigger weapons.'].forEach((s, i) => tx(g, s, px + 24, V.y1 - 186 + i * 28, 15, '#fff', 'left', true)); }
  }
  function pointerDown(x, y, e) { mx = x; my = y; const touch = e && e.pointerType === 'touch'; for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) { K.sfx(520, .05, 'square', .04); z.fn(); return; } } if (wpnOpen) { openWpn(false); return; } if (spawnOpen) { openSpawn(false); return; } if (scr === 'play' && G && !G.over && !paused && !(G.ai && G.ai.pick)) { if (touch) touchDown(x, y, e.pointerId); else if (!locked) lockNow(); } }
