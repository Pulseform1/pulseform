
  /* ================= input and the kit hooks ================= */
  const keys = new Set(), mouse = { x: W2, y: H2, down: false };
  let lastTouch = !!(window.BBAPP || matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches), wheelT = 0;   // phones start with the touch controls showing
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
      const tq = Math.max(1, (K.view.x1 - K.view.x0) / innerWidth / 2);   // stick throws measured in screen size, so a tall phone feels the same
      if (t.L) { const dx = (t.L.x - t.L.sx) / (90 * tq), dy = (t.L.y - t.L.sy) / (90 * tq), m = Math.min(1, hyp(dx, dy)); if (m > .12) { const [wx, wy] = toMap(dx / (hyp(dx, dy) || 1), dy / (hyp(dx, dy) || 1)); inp.mx = wx * m; inp.my = wy * m; inp.stick = { a: Math.atan2(wy, wx), m }; } }
      if (t.R) { const dx = t.R.x - t.R.sx, dy = t.R.y - t.R.sy, m = hyp(dx, dy); if (m > 18 * tq) { const [wx, wy] = toMap(dx, dy); let a = Math.atan2(wy, wx); a = assist(a); inp.aimA = a; inp.fire = m > 34 * tq; }
        else { // just holding the fire button: shoot the nearest zombie you can see (or straight ahead when there is none)
          const me = pl.car || pl, rng = lockRange(WBY[pl.weapon]) || 760; let best = lockOk(GS.held, me, rng) ? GS.held : null, bd = rng;
          if (!best) pedsNear(me.x, me.y, rng, p => { const d = hyp(p.x - me.x, p.y - me.y); if (!p.dead && d < bd && los(me.x, me.y, p.x, p.y)) { bd = d; best = p; } });
          setLock(best); inp.aimA = best ? Math.atan2(best.y - me.y, best.x - me.x) : pl.aim; inp.fire = true; } }
      else inp.aimA = pl.car && !t.R ? pl.aim : (inp.stick ? inp.stick.a : pl.aim);
      inp.brake = inp.brake || !!t.brake;
    } else {
      const [wx, wy] = toWorld(mouse.x, mouse.y); pl.aimX = wx; pl.aimY = wy; inp.fire = mouse.down;
      GS.lock = null; mouseAssist(pl);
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
      const d = hyp(sp[0] - mouse.x, sp[1] - mouse.y) - (p.boss ? 40 : 20);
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
    // a dead cop car still wails as it hunts you: a siren a little flat and wobbly
    const me = GS.pl.car || GS.pl, near = GS.stars > 0 && GS.cars.some(q => q.ai === 'police' && hyp(q.x - me.x, q.y - me.y) < 900);
    snd.s.frequency.setTargetAtTime((Math.floor(K.t * 2.2) % 2 ? 900 : 650) + Math.sin(K.t * 9) * 25, now, .03); snd.sg.gain.setTargetAtTime(near ? .018 : 0, now, .2);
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

  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    loadSave(); buildMenu(); newRun(); bootGfx();
    if (X) { X.cam.yaw = -Math.PI / 2; X.cam.x = GS.cam.x; X.cam.y = GS.cam.y; X.cam.dist = 470; }
    GS.touch = lastTouch; GS.tin = { L: null, R: null, brake: null }; GS.zoomBase = lastTouch ? 1.3 : 1.15; GS.cam.z = GS.zoomBase;
    keys.clear(); mouse.down = false; GS.fdt = 0;
    if (K.bot) { const pl = GS.pl; for (const w of WEAPONS) pl.ammo[w.id] = Infinity; pl.weapon = 'smg'; pl.hp = pl.max = 1e9; }
    const mb = document.getElementById('bMute'); if (mb) mb.style.display = K.bot ? '' : 'none';
    const tc = document.getElementById('tCoins'); if (tc && tc.parentElement) tc.parentElement.style.display = 'none';   // this game has no kit coins
  };
  GAME.update = dt => {
    if (!GS || GS.ended) return;
    const inp = K.bot ? botInput(dt) : readInput();
    const sdt = dt * GS.slow; GS.fdt = sdt;
    stepWorld(sdt, inp); sounds(dt); if (X) stepCam3(dt);
    if (GS.wasted) {
      GS.wasted += dt;
      if (GS.wasted > 2.6) {
        GS.ended = true;
        if (K.bot) { K.over(); return; }
        S.best = Math.max(S.best, GS.mayhem); S.runs++; S.bk[GS.mode] = Math.max(S.bk[GS.mode] || 0, GS.kills); persist();
        K.score = GS.mayhem;
        if (GS.mode === 'zombie') { const z = GS.z; S.zbest = Math.max(S.zbest || 0, z.cleared); persist(); K.over({ title: 'EATEN ALIVE', text: `Survived ${z.cleared} wave${z.cleared === 1 ? '' : 's'} (best ${S.zbest}) · +${money(GS.cashRun)}`, label: 'Mayhem' }); if (snd) { snd.eg.gain.value = 0; snd.sg.gain.value = 0; } return; }
        K.over({ title: 'WASTED', text: `${GS.stats.heads} heads off · ${GS.stats.limbs} limbs · ${GS.stats.cars} cars wrecked · +${money(GS.cashRun)}`, label: 'Mayhem' });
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
      const press = k => { GS.tap = { k, t0: K.t }; };
      if (GS.pl.car && hit(L.brake)) { GS.tin.brake = id; GS.tap = { k: 'brake', t0: K.t }; return; }
      if (!GS.pl.car && S.ride && hit(L.ride)) { press('ride'); callRide(); return; }
      if (hit(L.car)) { press('car'); enterExit(); return; }
      if (GS.mode === 'city' && (S.items.bribe || 0) > 0 && hit(L.item)) { press('item'); useItem('bribe'); return; }
      // the aim pad is the only fixed area: a touch anywhere else on the screen is the move stick, starting where you touch
      const s = { id, sx: x, sy: y, x, y };
      if (hyp(x - L.homeR[0], y - L.homeR[1]) < L.R * 1.45 && !GS.tin.R) GS.tin.R = s; else GS.tin.L = s;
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
    if (c === 'KeyJ') useItem('bribe'); if (c === 'KeyC') callRide();
    if (c === 'KeyE' || c === 'KeyF' || c === 'Enter') enterExit();
    // no changing guns mid-match: you pick your gun before the match (Shop > Equip) and keep it
  };
  GAME.esc = () => false;
  // the pause button: a dark rounded square with a white outline, like the rest of the HUD
  { const st = document.createElement('style'); st.textContent = '#hPause{width:46px;height:46px;border-radius:13px;background:rgba(16,24,40,.85);border:3px solid #fff;box-shadow:0 0 0 2px #14161c,0 0 10px rgba(90,180,255,.6)}#hPause::before{width:12px;height:16px;border-left-width:5px;border-right-width:5px}'; document.head.appendChild(st); }
  addEventListener('contextmenu', e => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  GAME.test = { X: () => X, spawnCop: foot => spawnCop(foot), gfx: () => gfx, GS: () => GS, S: () => S, city: () => city, newRun, explode, spawnLaw, makeBoss, enterExit, switchWeapon, makeCar, makePerson, killPerson, hurt, addHeat, startRampage, respray, stepWorld, useItem, callRide, shopOpen: t => openShopUI(t), wheelOpen: () => openWheel(), wheelSpin: () => spinWheel(), toWorld, give: n => { S.cash += n; persist(); }, layout: () => { const L = touchLayout(), v = K.view, f = p => [(p[0] - v.x0) / (v.x1 - v.x0) * innerWidth, (p[1] - v.y0) / (v.y1 - v.y0) * innerHeight]; return { car: f(L.car), brake: f(L.brake), ride: f(L.ride), item: f(L.item), fire: f(L.homeR) }; }, firePos: () => { const L = touchLayout(), v = K.view; return [(L.homeR[0] - v.x0) / (v.x1 - v.x0) * innerWidth, (L.homeR[1] - v.y0) / (v.y1 - v.y0) * innerHeight]; } };
  window.WRECK = { give: n => { if (S) { S.cash = Math.max(S.cash, 0) + n; } }, cash: () => S ? S.cash : 0, ready: () => !!S };
})();
