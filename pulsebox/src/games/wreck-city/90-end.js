
  /* ================= input and the kit hooks ================= */
  const keys = new Set(), mouse = { x: W2, y: H2, down: false };
  let lastTouch = false, wheelT = 0;
  const kd = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
  function readInput() {
    const pl = GS.pl, t = GS.tin, inp = { mx: 0, my: 0, thr: 0, steer: 0, brake: false, fire: false };
    // screen directions (up = where the camera looks) turned into map directions
    const yaw = X ? X.cam.yaw : -Math.PI / 2, F = [Math.cos(yaw), Math.sin(yaw)], Rv = [-F[1], F[0]];
    const toMap = (dx, dy) => [dx * Rv[0] - dy * F[0], dx * Rv[1] - dy * F[1]];
    const kx = kd('KeyD', 'ArrowRight') - kd('KeyA', 'ArrowLeft'), ky = kd('KeyS', 'ArrowDown') - kd('KeyW', 'ArrowUp');
    [inp.mx, inp.my] = toMap(kx, ky);
    inp.thr = kd('KeyW', 'ArrowUp') - kd('KeyS', 'ArrowDown'); inp.steer = kx; inp.brake = keys.has('Space');
    if (GS.touch) {
      if (t.L) { const dx = (t.L.x - t.L.sx) / 90, dy = (t.L.y - t.L.sy) / 90, m = Math.min(1, hyp(dx, dy)); if (m > .12) { const [wx, wy] = toMap(dx / (hyp(dx, dy) || 1), dy / (hyp(dx, dy) || 1)); inp.mx = wx * m; inp.my = wy * m; inp.stick = { a: Math.atan2(wy, wx), m }; } }
      if (t.R) { const dx = t.R.x - t.R.sx, dy = t.R.y - t.R.sy, m = hyp(dx, dy); if (m > 18) { const [wx, wy] = toMap(dx, dy); let a = Math.atan2(wy, wx); a = assist(a); inp.aimA = a; inp.fire = m > 34; } else inp.aimA = pl.aim; }
      else inp.aimA = pl.car && !t.R ? pl.aim : (inp.stick ? inp.stick.a : pl.aim);
      inp.brake = inp.brake || !!t.brake;
    } else {
      const [wx, wy] = toWorld(mouse.x, mouse.y); pl.aimX = wx; pl.aimY = wy; inp.fire = mouse.down;
      // pointing at the helicopter aims at it (it flies high above the street)
      const h = GS.heli; GS.lock = null;
      if (h && !h.dead && X && (() => { const hs = toScreen(h.x, h.y, 190 + h.z * .45); return hs && hyp(hs[0] - mouse.x, hs[1] - mouse.y) < 80; })()) { pl.aimX = h.x; pl.aimY = h.y - h.z * .25; }
      else mouseAssist(pl);
    }
    return inp;
  }
  // mouse aim: the cursor locks onto the person nearest to it (on screen) when one is close, so shots land
  // lock-on: the gun grabs the person nearest the cursor (or the stick's direction) and stays on them while
  // they are alive, in range and in sight, until you point well away; firing with nobody near the cursor locks
  // onto whoever is closest to the line you are aiming along
  function lockOk(p, me, rng) { return p && !p.dead && GS.peds.includes(p) && hyp(p.x - me.x, p.y - me.y) < rng && los(me.x, me.y, p.x, p.y); }
  function setLock(p) { if (p && p !== GS.held && !K.bot) K.sfx(1500, .05, 'square', .025); GS.held = p; GS.lock = p; if (p) { GS.pl.aimX = p.x; GS.pl.aimY = p.y; } }
  const lockRange = w => w.kind === 'throw' || w.kind === 'flame' ? 0 : Math.min(w.range, 1100);
  function mouseAssist(pl) {
    if (!X || pl.dead) return;
    const me = pl.car || pl, rng = lockRange(WBY[pl.weapon]); if (!rng) { GS.held = null; return; }
    const h = GS.held; if (lockOk(h, me, rng)) { const sp = toScreen(h.x, h.y, 26); if (sp && hyp(sp[0] - mouse.x, sp[1] - mouse.y) < 240) { setLock(h); return; } }
    let best = null, bs = 140;
    pedsNear(me.x, me.y, rng, p => {
      if (p.dead) return; const sp = toScreen(p.x, p.y, 26); if (!sp) return;
      const d = hyp(sp[0] - mouse.x, sp[1] - mouse.y) - (KINDS[p.kind].law || p.hostile || KINDS[p.kind].zombie ? 20 : 0);
      if (d < bs && los(me.x, me.y, p.x, p.y)) { bs = d; best = p; }
    });
    if (!best && mouse.down) { const a = Math.atan2(pl.aimY - me.y, pl.aimX - me.x); let ba = .4; pedsNear(me.x, me.y, rng, p => { const d = Math.abs(angD(a, Math.atan2(p.y - me.y, p.x - me.x))); if (d < ba && los(me.x, me.y, p.x, p.y)) { ba = d; best = p; } }); }
    setLock(best);
  }
  // touch: the same lock-on, from the right stick's direction
  function assist(a) {
    const me = GS.pl.car || GS.pl, rng = lockRange(WBY[GS.pl.weapon]) || 760, h = GS.held;
    if (lockOk(h, me, rng) && Math.abs(angD(a, Math.atan2(h.y - me.y, h.x - me.x))) < .8) { setLock(h); return Math.atan2(h.y - me.y, h.x - me.x); }
    let best = null, bs = .55;
    pedsNear(me.x, me.y, rng, p => { const d = Math.abs(angD(a, Math.atan2(p.y - me.y, p.x - me.x))); if (d < bs && los(me.x, me.y, p.x, p.y)) { bs = d; best = p; } });
    setLock(best);
    if (best) return Math.atan2(best.y - me.y, best.x - me.x);
    GS.pl.aimX = me.x + Math.cos(a) * 300; GS.pl.aimY = me.y + Math.sin(a) * 300; return a;
  }

  /* ---------- engine and siren sounds ---------- */
  let snd = null;
  function sounds(dt) {
    if (!K.ac || K.bot) { if (snd) { snd.eg.gain.value = 0; snd.sg.gain.value = 0; } return; }
    if (!snd) {
      const ac = K.ac, e = ac.createOscillator(), f = ac.createBiquadFilter(), eg = ac.createGain(), s = ac.createOscillator(), sg = ac.createGain();
      e.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 520; eg.gain.value = 0; e.connect(f); f.connect(eg); eg.connect(K.master); e.start();
      s.type = 'triangle'; sg.gain.value = 0; s.connect(sg); sg.connect(K.master); s.start(); snd = { e, eg, s, sg };
    }
    const c = GS.pl.car, now = K.ac.currentTime;
    if (c && !GS.pl.dead) { const k = Math.abs(c.v) / c.d.maxV; snd.e.frequency.setTargetAtTime(38 + k * 120 + (keys.has('KeyW') ? 10 : 0), now, .05); snd.eg.gain.setTargetAtTime(.03 + k * .03, now, .1); }
    else snd.eg.gain.setTargetAtTime(0, now, .1);
    const me = GS.pl.car || GS.pl, near = GS.stars > 0 && GS.cars.some(q => q.ai === 'police' && hyp(q.x - me.x, q.y - me.y) < 900);
    snd.s.frequency.setTargetAtTime(Math.floor(K.t * 2.2) % 2 ? 960 : 700, now, .03); snd.sg.gain.setTargetAtTime(near ? .018 : 0, now, .2);
  }

  /* ---------- the title-screen demo: a bot on a rampage ---------- */
  function botInput(dt) {
    const pl = GS.pl, b = GS.bot || (GS.bot = { tx: pl.x, ty: pl.y, t: 0, swap: 4 }), inp = { mx: 0, my: 0, thr: 0, steer: 0, brake: false, fire: false };
    b.t -= dt; b.swap -= dt;
    if (b.t <= 0 || hyp(b.tx - pl.x, b.ty - pl.y) < 30) { b.t = rr(3, 6); for (let k = 0; k < 10; k++) { const a = R() * TAU, d = rr(150, 420), x = pl.x + Math.cos(a) * d, y = pl.y + Math.sin(a) * d; if (walkable(tileAt(x, y)) || tileAt(x, y) === ROAD) { b.tx = x; b.ty = y; break; } } }
    if (b.swap <= 0) { b.swap = rr(4, 7); pl.weapon = pick(['smg', 'shotgun', 'rifle', 'flamer', 'rocket', 'minigun', 'grenade']); }
    const d = hyp(b.tx - pl.x, b.ty - pl.y); inp.mx = (b.tx - pl.x) / d; inp.my = (b.ty - pl.y) / d;
    let best = null, bd = pl.weapon === 'flamer' ? 260 : pl.weapon === 'shotgun' ? 320 : 430;
    pedsNear(pl.x, pl.y, bd, p => { const q = hyp(p.x - pl.x, p.y - pl.y); if (q < bd && los(pl.x, pl.y, p.x, p.y)) { bd = q; best = p; } });
    if (best) { pl.aimX = best.x; pl.aimY = best.y; inp.fire = (pl.weapon === 'rocket' || pl.weapon === 'grenade') ? bd > 140 && R() < .5 : true; if (pl.weapon !== 'minigun') inp.mx *= .3, inp.my *= .3; }
    else { pl.aimX = pl.x + inp.mx * 100; pl.aimY = pl.y + inp.my * 100; }
    return inp;
  }

  /* ---------- the mode buttons: City or Zombies, on the title and game-over screens ---------- */
  let modeBtns = false;
  function modeButtons() {
    if (modeBtns) return; const play = document.getElementById('bPlay'), again = document.getElementById('bAgain'); if (!play || !again) return; modeBtns = true;
    const start = play.onclick;
    const css = 'background:linear-gradient(#7ad957,#3f9a2a);color:#fff;margin-top:10px';
    play.textContent = 'Play City'; play.onclick = () => { MODE = 'city'; start(); };
    play.insertAdjacentHTML('afterend', `<button class="big" id="bZombie" style="${css}">Zombie Mode</button><div class="row"><button id="bShopT">Shop</button></div>`);
    document.getElementById('bZombie').onclick = () => { MODE = 'zombie'; start(); };
    document.getElementById('bShopT').onclick = () => { start(); openShop('guns'); };
    again.insertAdjacentHTML('afterend', `<button class="big" id="bOther" style="${css}"></button>`);
    const other = document.getElementById('bOther'); other.onclick = () => { MODE = MODE === 'zombie' ? 'city' : 'zombie'; start(); };
    again.onclick = () => start();
    const label = () => { other.textContent = MODE === 'zombie' ? 'Play City' : 'Zombie Mode'; again.textContent = MODE === 'zombie' ? 'Zombies again' : 'Play again'; };
    new MutationObserver(label).observe(document.getElementById('sOver'), { attributes: true }); label();
  }

  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    loadSave(); modeButtons(); newRun(); bootGfx();
    if (X) { X.cam.yaw = -Math.PI / 2; X.cam.x = GS.cam.x; X.cam.y = GS.cam.y; X.cam.dist = 470; }
    GS.touch = lastTouch; GS.tin = { L: null, R: null, brake: null }; GS.zoomBase = lastTouch ? 1.3 : 1.15; GS.cam.z = GS.zoomBase;
    keys.clear(); mouse.down = false; GS.fdt = 0;
    if (K.bot) { const pl = GS.pl; for (const w of WEAPONS) pl.ammo[w.id] = Infinity; pl.weapon = 'smg'; pl.hp = pl.max = 1e9; }
    const mb = document.getElementById('bMute'); if (mb) mb.style.display = K.bot ? '' : 'none';
    const tc = document.getElementById('tCoins'); if (tc && tc.parentElement) tc.parentElement.style.display = 'none';   // this game has no kit coins
  };
  GAME.update = dt => {
    if (!GS || GS.shop || GS.ended) return;
    const inp = K.bot ? botInput(dt) : readInput();
    const sdt = dt * GS.slow; GS.fdt = sdt;
    stepWorld(sdt, inp); sounds(dt); if (X) stepCam3(dt);
    if (GS.wasted) {
      GS.wasted += dt;
      if (GS.wasted > 2.6) {
        GS.ended = true;
        if (K.bot) { K.over(); return; }
        S.best = Math.max(S.best, GS.mayhem); S.runs++; persist();
        K.score = GS.mayhem;
        if (GS.mode === 'zombie') { const z = GS.z; S.zbest = Math.max(S.zbest || 0, z.cleared); persist(); K.over({ title: 'EATEN ALIVE', text: `Survived ${z.cleared} wave${z.cleared === 1 ? '' : 's'} (best ${S.zbest}) · ${GS.kills} zombies killed · +${money(GS.cashRun)}`, label: 'Mayhem' }); if (snd) { snd.eg.gain.value = 0; snd.sg.gain.value = 0; } return; }
        K.over({ title: 'WASTED', text: `${GS.kills} kills · ${GS.stats.heads} heads off · ${GS.stats.limbs} limbs · ${GS.stats.cars} cars wrecked · +${money(GS.cashRun)}`, label: 'Mayhem' });
        if (snd) { snd.eg.gain.value = 0; snd.sg.gain.value = 0; }
      }
    }
  };
  GAME.bot = () => {};
  let lastDraw = 0;
  GAME.draw = g => {
    btns = [];
    const now = performance.now(), rdt = Math.min(.1, (now - (lastDraw || now)) / 1000); lastDraw = now;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
    if (!GS) return;
    if (gfx !== 2) {
      const v = K.view; g.fillStyle = '#2b6f9e'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      txt(g, gfx === 3 ? 'Could not load the 3D engine. Check your connection and reload.' : 'Building the city...', W2, H2, HF(gfx === 3 ? 26 : 34), '#ffffff', 'center', 6);
      return;
    }
    render3(rdt);
    drawOverlay(g);
    if (!K.bot) drawHud(g);
    GS.fdt = 0;
  };
  GAME.down = (x, y, e) => {
    hov = [x, y]; K.audio && K.audio(); if (!GS || K.bot) return;
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.f(); return; } }
    const touch = e && e.pointerType === 'touch';
    if (touch !== lastTouch) { lastTouch = touch; GS.touch = touch; GS.zoomBase = touch ? 1.3 : 1.15; }
    if (touch) {
      const L = touchLayout(), id = e.pointerId, hit = p => hyp(x - p[0], y - p[1]) < p[2] + 10;
      if (hit(L.shop)) { openShop(); return; }
      if (hit(L.car)) { enterExit(); return; }
      if (hit(L.swap)) { switchWeapon(1); return; }
      if (GS.pl.car && hit(L.brake)) { GS.tin.brake = id; return; }
      const s = { id, sx: x, sy: y, x, y };
      if (x < W2) GS.tin.L = s; else GS.tin.R = s;
      return;
    }
    if (!e || e.button === 0) mouse.down = true;
    mouse.x = x; mouse.y = y;
  };
  GAME.move = (x, y, e) => {
    hov = [x, y]; if (!GS) return;
    if (e && e.pointerType === 'touch') { for (const k of ['L', 'R']) { const s = GS.tin[k]; if (s && s.id === e.pointerId) { s.x = x; s.y = y; } } return; }
    mouse.x = x; mouse.y = y;
  };
  GAME.up = (x, y, e) => {
    if (!GS) return;
    if (e && e.pointerType === 'touch') { for (const k of ['L', 'R']) { const s = GS.tin[k]; if (s && s.id === e.pointerId) GS.tin[k] = null; } if (GS.tin.brake === e.pointerId) GS.tin.brake = null; return; }
    mouse.down = false;
  };
  GAME.key = (c, d) => {
    if (d) keys.add(c); else keys.delete(c);
    if (!d || !GS || K.bot) return;
    if (GS.shop) { if (c === 'Enter' || c === 'KeyB') GS.shop = null; const t = /^Digit([1-4])$/.exec(c); if (t) GS.shop.tab = SHOP_TABS[+t[1] - 1][0]; return; }
    if (c === 'KeyB') { openShop(); return; }
    if (c === 'KeyE' || c === 'KeyF' || c === 'Enter') enterExit();
    const n = /^Digit([0-9])$/.exec(c); if (n) switchWeapon(0, (+n[1] + 9) % 10);   // 1-9, 0: your guns in order
    if (c === 'KeyQ') switchWeapon(-1); if (c === 'Tab') switchWeapon(1);
  };
  GAME.esc = () => { if (GS && GS.shop) { GS.shop = null; return true; } return false; };
  addEventListener('wheel', e => { if (K.state !== 'play' || !GS || K.bot || GS.shop) return; const now = performance.now(); if (now - wheelT < 120) return; wheelT = now; switchWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  addEventListener('contextmenu', e => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  GAME.test = { X: () => X, gfx: () => gfx, GS: () => GS, S: () => S, city: () => city, newRun, explode, spawnCop, enterExit, switchWeapon, makeCar, makePerson, killPerson, hurt, addHeat, startRampage, respray, buy, stepWorld, toWorld, give: n => { S.cash += n; persist(); } };
  window.WRECK = { give: n => { if (S) { S.cash = Math.max(S.cash, 0) + n; } }, cash: () => S ? S.cash : 0, ready: () => !!S };
})();
