
  /* ================= input and the kit hooks ================= */
  const keys = new Set(), mouse = { x: W2, y: H2, down: false };
  let lastTouch = false, wheelT = 0;
  const kd = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
  function readInput() {
    const pl = GS.pl, t = GS.tin, inp = { mx: 0, my: 0, thr: 0, steer: 0, brake: false, fire: false };
    inp.mx = kd('KeyD', 'ArrowRight') - kd('KeyA', 'ArrowLeft'); inp.my = kd('KeyS', 'ArrowDown') - kd('KeyW', 'ArrowUp');
    inp.thr = kd('KeyW', 'ArrowUp') - kd('KeyS', 'ArrowDown'); inp.steer = inp.mx; inp.brake = keys.has('Space');
    if (GS.touch) {
      if (t.L) { const dx = (t.L.x - t.L.sx) / 90, dy = (t.L.y - t.L.sy) / 90, m = Math.min(1, hyp(dx, dy)); if (m > .12) { inp.mx = dx / (hyp(dx, dy) || 1) * m; inp.my = dy / (hyp(dx, dy) || 1) * m; inp.stick = { a: Math.atan2(dy, dx), m }; } }
      if (t.R) { const dx = t.R.x - t.R.sx, dy = t.R.y - t.R.sy, m = hyp(dx, dy); if (m > 18) { let a = Math.atan2(dy, dx); a = assist(a); inp.aimA = a; inp.fire = m > 34; } else inp.aimA = pl.aim; }
      else inp.aimA = pl.car && !t.R ? pl.aim : (inp.stick ? inp.stick.a : pl.aim);
      inp.brake = inp.brake || !!t.brake;
    } else {
      const [wx, wy] = toWorld(mouse.x, mouse.y); pl.aimX = wx; pl.aimY = wy; inp.fire = mouse.down;
    }
    return inp;
  }
  // touch aim snaps to the nearest person close to where you point
  function assist(a) {
    const me = GS.pl.car || GS.pl; let best = null, bs = .3;
    pedsNear(me.x, me.y, 560, p => { const d = Math.abs(angD(a, Math.atan2(p.y - me.y, p.x - me.x))); if (d < bs && los(me.x, me.y, p.x, p.y)) { bs = d; best = p; } });
    if (best) { GS.pl.aimX = best.x; GS.pl.aimY = best.y; return Math.atan2(best.y - me.y, best.x - me.x); }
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

  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    loadSave(); newRun();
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
    stepWorld(sdt, inp); sounds(dt);
    if (GS.wasted) {
      GS.wasted += dt;
      if (GS.wasted > 2.6) {
        GS.ended = true;
        if (K.bot) { K.over(); return; }
        S.best = Math.max(S.best, GS.mayhem); S.runs++; persist();
        K.score = GS.mayhem;
        K.over({ title: 'WASTED', text: `${GS.kills} kills · ${GS.stats.heads} heads off · ${GS.stats.limbs} limbs · ${GS.stats.cars} cars wrecked · +${money(GS.cashRun)}`, label: 'Mayhem' });
        if (snd) { snd.eg.gain.value = 0; snd.sg.gain.value = 0; }
      }
    }
  };
  GAME.bot = () => {};
  GAME.draw = g => {
    btns = [];
    if (!GS) return;
    drawWorld(g);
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
    if (GS.shop) { if (c === 'Enter') GS.shop = null; return; }
    if (c === 'KeyE' || c === 'KeyF' || c === 'Enter') enterExit();
    const n = /^Digit([1-8])$/.exec(c); if (n) switchWeapon(0, WEAPONS[+n[1] - 1].id);
    if (c === 'KeyQ') switchWeapon(-1); if (c === 'Tab') switchWeapon(1);
  };
  GAME.esc = () => { if (GS && GS.shop) { GS.shop = null; return true; } return false; };
  addEventListener('wheel', e => { if (K.state !== 'play' || !GS || K.bot || GS.shop) return; const now = performance.now(); if (now - wheelT < 120) return; wheelT = now; switchWeapon(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  addEventListener('contextmenu', e => { if (e.target && e.target.tagName === 'CANVAS') e.preventDefault(); });
  addEventListener('blur', () => { keys.clear(); mouse.down = false; });

  GAME.test = { GS: () => GS, S: () => S, city: () => city, newRun, explode, spawnCop, enterExit, switchWeapon, makeCar, makePerson, killPerson, hurt, addHeat, startRampage, respray, buy, stepWorld, toWorld, give: n => { S.cash += n; persist(); } };
  window.WRECK = { give: n => { if (S) { S.cash = Math.max(S.cash, 0) + n; } }, cash: () => S ? S.cash : 0, ready: () => !!S };
})();
