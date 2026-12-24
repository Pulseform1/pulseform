
  /* ================= input and the kit hooks ================= */
  const keys = new Set(), mouse = { x: W2, y: H2, down: false };
  let lastTouch = true, wheelT = 0;   // phones only: always the touch controls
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
        else { // just holding the fire button: the gun picks the most dangerous zombie it can see and stays on it
          const me = pl.car || pl, rng = lockRange(WBY[pl.weapon]) || 760, best = lockOk(GS.held, me, rng) ? GS.held : pickTarget(me, rng, pl.aim);
          setLock(best); inp.aimA = best ? aimAng(best, me) : pl.aim; inp.fire = true; } }
      else inp.aimA = pl.car && !t.R ? pl.aim : (inp.stick ? inp.stick.a : pl.aim);
      inp.brake = inp.brake || !!t.brake;
    } else {
      const [wx, wy] = toWorld(mouse.x, mouse.y); pl.aimX = wx; pl.aimY = wy; inp.fire = mouse.down;
      GS.lock = null; mouseAssist(pl);
    }
    return inp;
  }
  // LOCK-ON
  //  - holding fire (phone) picks the most dangerous zombie in sight: close ones first, bosses and ones already coming
  //    for you count extra, and ones in front of you beat ones behind, so the gun doesn't whip around
  //  - the lock sticks while the target lives and is in range; losing sight of it behind something only drops it after half a second
  //  - when it dies the next one is picked at once, preferring whoever is nearest where you were already aiming
  //  - dragging the aim stick toward someone else switches to them (the stick still steers: the aim is pulled, not snapped)
  //  - mouse: the person nearest the cursor
  //  - staying locked tightens the spread over half a second, and rockets lead a moving target
  function lockOk(p, me, rng) {
    if (!p || p.dead || !GS.peds.includes(p) || hyp(p.x - me.x, p.y - me.y) > rng * 1.1) return false;
    if (los(me.x, me.y, p.x, p.y)) { GS.lockSeen = K.t; return true; }
    return K.t - (GS.lockSeen || 0) < .5;
  }
  function threat(p, me, a) {
    const dx = p.x - me.x, dy = p.y - me.y, d = hyp(dx, dy);
    let s = d * (1 + Math.abs(angD(a, Math.atan2(dy, dx))) * .35);
    if (p.boss) s *= .75; if (p.aggro) s *= .8; if (d < 90) s *= .5;
    return s;
  }
  function pickTarget(me, rng, a) {
    let best = null, bs = Infinity;
    pedsNear(me.x, me.y, rng, p => { if (p.dead || hyp(p.x - me.x, p.y - me.y) >= rng) return; const s = threat(p, me, a); if (s < bs && los(me.x, me.y, p.x, p.y)) { bs = s; best = p; } });
    return best;
  }
  // where to point at a target: straight at it, or ahead of it for a rocket
  function aimAt(p, me) {
    let x = p.x, y = p.y;
    if (p._lt !== undefined && K.t > p._lt + .001) { const k = .25, iv = 1 / (K.t - p._lt); p._vx = (p._vx || 0) * (1 - k) + (p.x - p._lx) * iv * k; p._vy = (p._vy || 0) * (1 - k) + (p.y - p._ly) * iv * k; }
    if (K.t !== p._lt) { p._lx = p.x; p._ly = p.y; p._lt = K.t; }
    if (WBY[GS.pl.weapon].kind === 'rocket' && p._vx !== undefined) { const v = hyp(p._vx, p._vy), c = v > 420 ? 420 / v : 1, t = hyp(x - me.x, y - me.y) / 950 * .9; x += p._vx * c * t; y += p._vy * c * t; }
    return [x, y];
  }
  const aimAng = (p, me) => { const [x, y] = aimAt(p, me); return Math.atan2(y - me.y, x - me.x); };
  function setLock(p) {
    if (p !== GS.held) { if (p && !K.bot) SFX('click'); GS.lockAt = K.t; GS.lockSeen = K.t; if (p && GS.held && GS.held.dead) GS.lockFrom = GS.held; }
    GS.held = p; GS.lock = p; GS.lockUse = K.t;
    if (p) { const me = GS.pl.car || GS.pl, [x, y] = aimAt(p, me); GS.pl.aimX = x; GS.pl.aimY = y; }
  }
  const lockRange = w => w.kind === 'throw' || w.kind === 'flame' ? 0 : Math.min(w.range, 1100);
  function mouseAssist(pl) {
    if (!X || pl.dead) return;
    const me = pl.car || pl, rng = lockRange(WBY[pl.weapon]); if (!rng) { GS.held = null; return; }
    const h = GS.held; if (lockOk(h, me, rng)) { const sp = toScreen(h.x, h.y, 26); if (sp && hyp(sp[0] - mouse.x, sp[1] - mouse.y) < 130) { setLock(h); return; } }
    let best = null, bs = 80;
    pedsNear(me.x, me.y, rng, p => {
      if (p.dead) return; const sp = toScreen(p.x, p.y, 26); if (!sp) return;
      const d = hyp(sp[0] - mouse.x, sp[1] - mouse.y) - (p.boss ? 40 : 20);
      if (d < bs && los(me.x, me.y, p.x, p.y)) { bs = d; best = p; }
    });
    if (!best && mouse.down) { const a = Math.atan2(pl.aimY - me.y, pl.aimX - me.x); let ba = .2; pedsNear(me.x, me.y, rng, p => { const d = Math.abs(angD(a, Math.atan2(p.y - me.y, p.x - me.x))); if (d < ba && los(me.x, me.y, p.x, p.y)) { ba = d; best = p; } }); }
    setLock(best);
  }
  // touch: the same lock-on, from the right stick's direction
  const pull = (a, p, me) => a + angD(a, aimAng(p, me)) * .6;
  function assist(a) {
    const me = GS.pl.car || GS.pl, rng = lockRange(WBY[GS.pl.weapon]) || 760, h = GS.held;
    if (lockOk(h, me, rng) && Math.abs(angD(a, Math.atan2(h.y - me.y, h.x - me.x))) < .38) { setLock(h); return pull(a, h, me); }
    let best = null, bs = .3;
    pedsNear(me.x, me.y, rng, p => { if (p.dead) return; const d = Math.abs(angD(a, Math.atan2(p.y - me.y, p.x - me.x))) + hyp(p.x - me.x, p.y - me.y) / rng * .08 - (p.boss ? .04 : 0); if (d < bs && los(me.x, me.y, p.x, p.y)) { bs = d; best = p; } });
    setLock(best);
    if (best) return pull(a, best, me);
    GS.pl.aimX = me.x + Math.cos(a) * 300; GS.pl.aimY = me.y + Math.sin(a) * 300; return a;
  }

  /* ---------- engine, tires, siren and the other loops: see 78-audio.js (auLoops) ---------- */
  const sounds = dt => auLoops(dt);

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
    // leaving a run from the pause menu still counts it (stats, records, XP for time) before the save reloads
    if (GS && GS.real && !GS.metaDone) { const b = K.bot; K.bot = false; try { metaRunEnd(); } catch (e) {} K.bot = b; }
    loadSave(); buildMenu(); seaGate(); newRun(); bootGfx();   // seaGate: a new real-life season goes in only here, between runs (73-season.js)
    if (X) { X.cam.yaw = -Math.PI / 2; X.cam.x = GS.cam.x; X.cam.y = GS.cam.y; X.cam.dist = 470; }
    GS.touch = lastTouch; GS.tin = { L: null, R: null, brake: null }; GS.zoomBase = lastTouch ? 1.3 : 1.15; GS.cam.z = GS.zoomBase;
    keys.clear(); mouse.down = false; GS.fdt = 0;
    if (K.bot) { const pl = GS.pl; for (const w of WEAPONS) pl.ammo[w.id] = Infinity; pl.weapon = 'smg'; pl.hp = pl.max = 1e9; }
    const mb = document.getElementById('bMute'); if (mb) mb.style.display = K.bot ? '' : 'none';
    const tc = document.getElementById('tCoins'); if (tc && tc.parentElement) tc.parentElement.style.display = 'none';   // this game has no kit coins
  };
  GAME.update = dt => {
    if (DH.on) { try { if (DHP.on) { const t0 = performance.now(); dhStep(dt); DHP.step += performance.now() - t0; DHP.n++; } else dhStep(dt); dhUiFrame(); } catch (e) { console.error('[DH]', e); } return; }   /* Dead Highway runs instead of the town */
    if (HQ.on) { hqCoreStep(dt); if (typeof hqWorldStep === 'function') hqWorldStep(dt); return; }   /* HQ: the headquarters runs instead of the town */
    if (!GS || GS.ended) return;
    if (K.bot && menuCover()) return;   // the title demo waits while a full-screen menu covers it
    const inp = K.bot ? botInput(dt) : readInput();
    const sdt = dt * GS.slow; GS.fdt = Math.min(.1, (GS.fdt || 0) + sdt);   // summed until a frame is drawn (the 3D effects step by it)
    stepWorld(sdt, inp); sounds(dt); if (X) stepCam3(dt);
    if (GS.wasted) {
      GS.wasted += dt;
      if (GS.wasted > 2.6) {
        GS.ended = true;
        if (K.bot) { K.over(); return; }
        metaRunEnd(); if (GS.mis) { GS.mis = null; }
        S.best = Math.max(S.best, GS.mayhem); S.runs++; S.bk[GS.mode] = Math.max(S.bk[GS.mode] || 0, GS.kills); persist();
        K.score = GS.mayhem;
        if (GS.mode === 'zombie') { const z = GS.z; S.zbest = Math.max(S.zbest || 0, z.cleared); persist(); K.over({ title: 'EATEN ALIVE', text: `Survived ${z.cleared} wave${z.cleared === 1 ? '' : 's'} (best ${S.zbest}) · +${money(GS.cashRun)}`, label: 'Mayhem' }); auStop(); return; }
        K.over({ title: 'WASTED', text: `${GS.stats.heads} headshots · ${GS.stats.cars} cars wrecked · +${money(GS.cashRun)}`, label: 'Mayhem' });
        auStop();
      }
    }
  };
  GAME.bot = () => {};
  let covEls = null;
  function menuCover() {
    if (!covEls || covEls.length < 3) covEls = ['wcMeta', 'wcShop', 'wcWheel'].map(i => document.getElementById(i)).filter(Boolean);
    for (const e of covEls) if (!e.hidden) return true; return false;
  }
  let lastDraw = 0;
  GAME.draw = g => {
    btns = [];
    const now = performance.now(), rdt = Math.min(.1, (now - (lastDraw || now)) / 1000);   // time since the last drawn 3D frame
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
    if (!GS) return;
    if (gfx !== 2) {
      const v = K.view; g.fillStyle = '#2b6f9e'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      txt(g, gfx === 3 ? 'Could not load the 3D engine. Check your connection and reload.' : 'Building the city...', W2, H2, HF(gfx === 3 ? 26 : 34), '#ffffff', 'center', 6);
      return;
    }
    if (DH.on) { try { if (DHP.on) { const t0 = performance.now(); dhRender(rdt); DHP.rend += performance.now() - t0; } else dhRender(rdt); } catch (e) { console.error('[DH] render', e); } lastDraw = now; return; }   /* Dead Highway */
    if (HQ.on) { if (typeof hqWorldRender === 'function') hqWorldRender(rdt); lastDraw = now; return; }   /* HQ */
    // Behind a full-screen menu (shop, missions, garage, rewards, settings, the wheel) or the pause screen the town
    // is hidden or frozen: it is drawn once and then left alone, and the title demo waits. The title and game-over
    // backdrops run at 30 fps. Saves battery and heat with no visible change.
    const cover = menuCover(), still = cover || K.state === 'paused';
    if (still && X.still) { /* the last frame stays on screen */ }
    else if ((K.state === 'title' || K.state === 'over') && LOAD.done && !X.cap30 && (X.bg = (X.bg || 0) + 1) % 2) { /* every other frame */ }
    else { render3(rdt); lastDraw = now; if (!LOAD.done) LOAD.frames++; GS.fdt = 0; }
    X.still = still;
    drawOverlay(g);
    if (!K.bot) drawHud(g);
  };
  GAME.down = (x, y, e) => {
    if (DH.on) return;   /* Dead Highway: its own screens take the touches */
    if (HQ.on) { if (typeof hqPointer === 'function') hqPointer('down', x, y, e); return; }   /* HQ */
    hov = [x, y]; K.audio && K.audio(); if (!GS || K.bot) return;
    for (let i = btns.length - 1; i >= 0; i--) { const b = btns[i]; if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { b.f(); return; } }
    const touch = true;   // phones only: every press is a touch (finger or stylus); there are no mouse controls
    if (touch) {
      const L = touchLayout(), id = e.pointerId, hit = p => hyp(x - p[0], y - p[1]) < p[2] + 10;
      const press = k => { GS.tap = { k, t0: K.t }; };
      if (carBtnOn() && hit(L.car)) { press('car'); enterExit(); return; }
      // the aim pad is the only fixed area: a touch anywhere else on the screen is the move stick, starting where you touch
      const s = { id, sx: x, sy: y, x, y };
      if (hyp(x - L.homeR[0], y - L.homeR[1]) < L.R * 1.45 && !GS.tin.R) GS.tin.R = s; else GS.tin.L = s;
      return;
    }
    if (!e || e.button === 0) mouse.down = true;
    mouse.x = x; mouse.y = y;
  };
  GAME.move = (x, y, e) => {
    if (DH.on) return;   /* Dead Highway: its own screens take the touches */
    if (HQ.on) { if (typeof hqPointer === 'function') hqPointer('move', x, y, e); return; }   /* HQ */
    hov = [x, y]; if (!GS) return;
    if (e) { for (const k of ['L', 'R']) { const s = GS.tin[k]; if (s && s.id === e.pointerId) { s.x = x; s.y = y; } } return; }
    mouse.x = x; mouse.y = y;
  };
  GAME.up = (x, y, e) => {
    if (DH.on) return;   /* Dead Highway: its own screens take the touches */
    if (HQ.on) { if (typeof hqPointer === 'function') hqPointer('up', x, y, e); return; }   /* HQ */
    if (!GS) return;
    if (e) { for (const k of ['L', 'R']) { const s = GS.tin[k]; if (s && s.id === e.pointerId) GS.tin[k] = null; } if (GS.tin.brake === e.pointerId) GS.tin.brake = null; return; }
    mouse.down = false;
  };
  GAME.key = () => {};   // phones only: no keyboard controls (you pick your gun before the match, Shop > Equip, and keep it)
  GAME.esc = () => false;
  // the pause button: a dark charcoal square with a thick dark edge and white bars, clear of the notch (drawHud leaves
  // room for it: PAUSE px, 10 px from the left and 8 px from the top of the safe area)
  { const si = s => `max(env(safe-area-inset-${s}, 0px), var(--safe-area-inset-${s}, 0px))`, st = document.createElement('style');
    st.textContent = `#hPause{top:calc(8px + ${si('top')});left:calc(10px + ${si('left')});width:${PAUSE}px;height:${PAUSE}px;border-radius:12px;background:rgba(20,22,28,.82);border:3px solid #0b0c10;box-shadow:inset 0 0 0 2px rgba(255,255,255,.9),0 3px 0 rgba(0,0,0,.35)}#hPause::before{width:12px;height:16px;border-left-width:5px;border-right-width:5px}#hPause:active{transform:translateY(2px)}`;
    document.head.appendChild(st); }

  /* ---------- the page behaves like an app: no zoom, scrolling, pull-to-refresh, selection or long-press menus ---------- */
  // (the kit already turns off touch panning and text selection on the body; this covers the rest, on the web too)
  {
    const st = document.createElement('style');
    st.textContent = 'html,body{overscroll-behavior:none;-webkit-touch-callout:none;-webkit-text-size-adjust:100%;text-size-adjust:100%}canvas{touch-action:none;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}img{-webkit-user-drag:none;-webkit-touch-callout:none}input,textarea,[contenteditable]{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}';
    document.head.appendChild(st);
    const vp = document.querySelector('meta[name=viewport]'); if (vp && !/user-scalable/.test(vp.content)) vp.content += ',maximum-scale=1,user-scalable=no';
    // tablets get the phone layout: the page is laid out phone-wide (about 690 tall upright, the height the phone
    // layout is made for) and the browser scales it up to fill the screen
    // (a touch screen whose short side is 700+ CSS pixels; phones and desktops keep their own width)
    if (vp && (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width, screen.height) >= 700) { const k = Math.min(screen.width, screen.height) / Math.max(screen.width, screen.height); vp.content = 'width=' + Math.max(430, Math.min(600, Math.floor(690 * k))) + ',viewport-fit=cover,user-scalable=no'; }
    const edit = t => !!(t && t.closest && t.closest('input,textarea,select,[contenteditable]'));
    for (const ev of ['gesturestart', 'gesturechange']) addEventListener(ev, e => e.preventDefault(), { passive: false });   // Safari's pinch
    addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable && !edit(e.target)) e.preventDefault(); }, { passive: false });   // two-finger zoom (two thumbs in a match still work: the game reads pointer events)
    addEventListener('dblclick', e => { if (!edit(e.target)) e.preventDefault(); });
    addEventListener('selectstart', e => { if (!edit(e.target)) e.preventDefault(); });
    addEventListener('dragstart', e => { if (!edit(e.target)) e.preventDefault(); });
    addEventListener('contextmenu', e => { if (e.target && e.target.tagName === 'CANVAS' || (lastTouch && !edit(e.target))) e.preventDefault(); });
  }

  /* ---------- portrait only ---------- */
  // The app is locked upright by Android and iOS. In a phone's web browser, turning the phone sideways covers the game
  // with "turn your phone upright" and pauses a match; turning it back lets you play on.
  if (!window.Capacitor) {
    const st = document.createElement('style');
    st.textContent = `#wcTurn{position:fixed;inset:0;z-index:2147483646;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#141a2c;color:#f2f0ea;text-align:center;
font:400 28px/1.15 'Lilita One','Arial Black',sans-serif}#wcTurn small{font:700 15px Nunito,system-ui,sans-serif;color:#c9cbd6}#wcTurn svg{width:64px;animation:wcTurnR 1.6s ease-in-out infinite}
@keyframes wcTurnR{0%,25%{transform:rotate(90deg)}60%,100%{transform:rotate(0)}}@media (orientation:landscape){#wcTurn{display:flex}}`;
    document.head.appendChild(st);
    const el = document.createElement('div'); el.id = 'wcTurn';
    el.innerHTML = '<svg viewBox="0 0 40 64"><rect x="3" y="3" width="34" height="58" rx="7" fill="#2a3048" stroke="#f2f0ea" stroke-width="4"/><circle cx="20" cy="53" r="3" fill="#f2f0ea"/></svg>Turn your phone upright<small>Dead End Blvd plays in portrait</small>';
    document.body.appendChild(el);
    const side = () => innerWidth > innerHeight;
    const check = () => { if (side() && window.WRECK) WRECK.pause(); };
    addEventListener('resize', check); addEventListener('orientationchange', check);
  }

  /* ---------- crash recovery ---------- */
  // The kit keeps its loop going when one frame throws. Here: any error from the game saves first and is logged; only
  // when the game itself is broken (every frame failing for a second, or no frame drawn for 4 s after an error) does a
  // small "Something went wrong" panel come up, whose CONTINUE reloads the page to the menu with the save intact.
  // Errors from elsewhere (browser extensions, other pages' scripts) are ignored.
  const CRASH = { n: 0, logged: 0, upBad: 0, drBad: 0, okT: performance.now(), visT: performance.now(), shown: false, test: '' };
  const pageUrl = () => location.href.split(/[?#]/)[0];
  function saveNow() { try { if (S && !K.bot) persist(); } catch (e) {} }
  function gameErr(e, where) {
    CRASH.n++; if (CRASH.logged++ < 5) console.error('[Dead End Blvd] ' + where + ':', e);
    if (CRASH.n === 1 || CRASH.n % 60 === 0) saveNow();
  }
  function loopErr(e, where) { gameErr(e, where); if (CRASH.upBad > 60 || CRASH.drBad > 60) showCrash(); }
  addEventListener('error', e => { const f = (e.filename || '').split(/[?#]/)[0]; if (!f || f !== pageUrl() || !e.error) return; gameErr(e.error, 'error'); });   // only errors thrown by this page's own code
  addEventListener('unhandledrejection', e => { const st = e.reason && e.reason.stack || ''; if (st.includes(pageUrl())) gameErr(e.reason, 'promise'); });   // logged and saved, never shown
  document.addEventListener('visibilitychange', () => { CRASH.visT = performance.now(); });
  setInterval(() => { const now = performance.now(); if (!CRASH.shown && CRASH.n > 0 && document.visibilityState === 'visible' && now - CRASH.visT > 4000 && now - CRASH.okT > 4000) showCrash(); }, 1000);
  function showCrash() {
    if (CRASH.shown) return; CRASH.shown = true; saveNow();
    try { auStop(); } catch (e) {}
    const st = document.createElement('style');
    st.textContent = "#wcCrash{position:fixed;inset:0;z-index:2147483600;display:grid;place-items:center;padding:16px;background:rgba(8,8,12,.72);font-family:'Lilita One','Arial Black',sans-serif;touch-action:none}#wcCrash .cc{width:min(340px,100%);background:#1c1f27;border:4px solid #0b0c10;border-radius:20px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.12),0 10px 0 rgba(0,0,0,.4);padding:22px 20px 20px;text-align:center;color:#fff}#wcCrash h2{margin:0 0 6px;font-weight:400;font-size:28px;color:#ff4d4d;-webkit-text-stroke:1px #0b0c10;letter-spacing:.02em}#wcCrash p{margin:0 0 18px;font:800 15px Nunito,system-ui,sans-serif;color:#e8ecf2}#wcCrash button{font:400 24px 'Lilita One','Arial Black',sans-serif;color:#14161c;background:#ffd23f;border:4px solid #0b0c10;border-radius:16px;padding:10px 34px;box-shadow:0 5px 0 #0b0c10;cursor:pointer}#wcCrash button:active{transform:translateY(3px);box-shadow:0 2px 0 #0b0c10}";
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'wcCrash'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-label', 'Something went wrong');
    d.innerHTML = '<div class="cc"><h2>SOMETHING WENT WRONG</h2><p>Sorry about that. Your progress is saved.</p><button type="button" id="wcCrashGo">CONTINUE</button></div>';
    document.body.appendChild(d);
    document.getElementById('wcCrashGo').onclick = () => { saveNow(); try { location.reload(); } catch (e) {} };
  }
  // the game's two per-frame hooks, guarded: a failing frame is logged (and saved once); a run of them shows the panel
  { const up = GAME.update, dr = GAME.draw;
    GAME.update = dt => { try { if (CRASH.test === 'update' || CRASH.test === 'once') { if (CRASH.test === 'once') CRASH.test = ''; throw new Error('test crash'); } up(dt); CRASH.upBad = 0; } catch (e) { CRASH.upBad++; loopErr(e, 'update'); } };
    GAME.draw = g => { try { if (CRASH.test === 'draw') throw new Error('test crash (draw)'); dr(g); CRASH.drBad = 0; CRASH.okT = performance.now(); } catch (e) { CRASH.drBad++; loopErr(e, 'draw'); } };
  }
  perfWrap();
  // a finger let go while the match was paused, or taken by the phone (a call, a swipe in from the edge, the app going
  // to the background), never reaches GAME.up: let it go anyway, so the stick or the fire button is not left held down
  const letGo = e => { if (GS && GS.tin && (e.type === 'pointercancel' || K.state !== 'play')) GAME.up(0, 0, e); };
  addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo);
  const dropTouches = () => { if (GS && GS.tin) GS.tin = { L: null, R: null, brake: null }; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) dropTouches(); });
  addEventListener('blur', () => { keys.clear(); mouse.down = false; dropTouches(); });

  GAME.test = { perf: () => perfStats(), perfReset: () => perfReset(), perfOn: () => { PERF.on = true; }, sfx: (n, o) => SFX(n, o), gfxQ: q => gfxQuality(q), junk: () => city.dec && city.dec.junk, junkShot: (a, b, c, d, e, f) => junkShot(a, b, c, d, e, f), gun: (id, x, y, me) => gunShot(id, x === undefined ? GS.pl.x : x, y === undefined ? GS.pl.y : y, me !== false), au: () => ({ live: AU.live, st: AU.ctx ? AU.ctx.state : 'none', loops: !!auL, rpm: auL ? Math.round(auL.rpm) : 0 }), X: () => X, spawnCop: foot => spawnCop(foot), gfx: () => gfx, GS: () => GS, S: () => S, city: () => city, newRun, explode, spawnLaw, makeBoss, enterExit, switchWeapon, makeCar, makePerson, killPerson, hurt, addHeat, startRampage, respray, stepWorld, useItem, hurtPlayer, damageCar, driveCar, carHitsPeople, onKill, callRide, shopOpen: t => openShopUI(t), wheelOpen: () => openWheel(), wheelSpin: () => spinWheel(), toWorld, give: n => { S.cash += n; persist(); }, layout: () => { const L = touchLayout(), v = K.view, f = p => [(p[0] - v.x0) / (v.x1 - v.x0) * innerWidth, (p[1] - v.y0) / (v.y1 - v.y0) * innerHeight]; return { car: f(L.car), brake: f(L.brake), ride: f(L.ride), item: f(L.item), fire: f(L.homeR) }; }, firePos: () => { const L = touchLayout(), v = K.view; return [(L.homeR[0] - v.x0) / (v.x1 - v.x0) * innerWidth, (L.homeR[1] - v.y0) / (v.y1 - v.y0) * innerHeight]; } };
  // the Death Wheel: force the next slice, roll the prize picker without the UI, read where the wheel stopped
  GAME.test.bossAt = (w, dx, dy) => { const pl = GS.pl, b = makeBoss(w, pl.x + dx, pl.y + dy); b.sp = 0; b.abT = 1e9; b.cd = 1e9; GS.peds.push(b); return b.name; };
  GAME.test.wheel = { force: i => { wheelForce = i; }, pick: () => pickSlice(), list: () => WHEEL.map((q, i) => ({ i, k: q.k, t: q.t, w: q.w, id: q.id, mid: WSPAN[i][0], half: WSPAN[i][1] })), rot: () => wheelRot, ready: () => { S.wheel = ''; }, open: () => openWheel() };
  GAME.test.meta = () => ({ addXP, track, chRoll, achCheck, misStart, misAvail, misDef, ALLMISS, loadDistrict, metaRunEnd, raceTracks, CLOUD, MONET, ACH, COSM, DISTS, CARS, VEHX, levelOf, fest, applyRide, playerLook, notify, grant, stepTime, setSub: v => { SUB = v; }, queue: v => { QUEUED = v; }, race: v => { RACE_PICK = v; } });
  // crash tests: crash('update' | 'draw') breaks every frame, crash('once') throws in one frame only
  GAME.test.crash = k => { CRASH.test = k || ''; }; GAME.test.crashInfo = () => ({ n: CRASH.n, shown: CRASH.shown, upBad: CRASH.upBad, drBad: CRASH.drBad });
  GAME.test.hudCash = () => ({ ...hudCash });
  // the legendary quest guns: run the check now (as a menu tap), read a gun's quest progress
  GAME.test.h3s = () => ({ dead: H3.dead, q: H3.q.length, n: H3.url.size, ok: g3Ok(), fail: G3.fail, gfx });
  GAME.test.h3 = id => { const c = id.startsWith('car:') ? h3CarMake(id.slice(4)) : o3Make(id); return c ? c.toDataURL() : null; };   // tests: one home-screen 3D picture
  GAME.test.kill = p => killPerson(p, { how: 'shot', a: 0, src: GS.pl, force: 100 });   // tests: kill one
  GAME.test.scr = (x, y, z) => toScreen(x, y, z || 0);   // tests: a world point on screen
  GAME.test.quest = { check: () => asMenu(() => questCheck()), val: id => questV(WBY[id]), list: () => WEAPONS.filter(w => w.quest).map(w => ({ id: w.id, name: w.name, t: w.quest.t, n: w.quest.n, v: questV(w) })) };
  GAME.test.sea = seaTestHooks();
  // WRECK: the outside's handle on the game (the app shell calls save() and pause() when the app goes to the background)
  window.WRECK = { give: n => { if (S) { S.cash = Math.max(S.cash, 0) + n; } }, cash: () => S ? S.cash : 0, ready: () => !!S,
    save: saveNow, pause: () => { if (K.state === 'play' && !K.bot) { const b = document.getElementById('hPause'); if (b) b.click(); } } };
  /* HQ */ // test hooks for the headquarters (92-hq-core.js): drive it from Playwright. gems() and land() are for tests only
  window.WRECK.hq = { open: () => hqOpen(true), close: () => hqClose(false, true), busy: () => hqTransBusy(), state: () => S && JSON.parse(JSON.stringify(hqS())), gems: n => hqGemAdd(n, 'test'), on: hqOn,
    land: l => { const h = hqS(); h.land = Math.max(1, Math.min(HQ_LAND.length, l | 0)); HQK.ver++; hqSave(); hqEvent('expand', { l: h.land }); return h.land; },
    buy: (id, n) => hqBuy(id, n), place: o => hqPlace(o), valid: (o, opts) => hqValid(o, opts), store: u => hqStore(u), items: () => HQ_ITEMS.length, prestige: () => hqPrestige(),
    missions: f => hqMissions(f), intro: () => hqIntro(),
    get api() { return { hqUpgrade, hqUpInfo, hqFortStage, hqDefReward, hqDefCool, hqDefWeek, hqFortItems, hqS, hqSave, hqOn, hqEvent, hqItem, hqItems, hqGems, hqGemAdd, hqGemSpend, hqPrice, hqSell, hqSellPrice, hqLocked, hqCanBuy, hqBuy, hqOwned, hqStored, hqPlacedN, hqLand, hqLandHalf, hqExpandInfo, hqExpand,
      hqFoot, hqValid, hqPlace, hqMove, hqStore, hqRecolor, hqObj, hqBaseY, hqSnap, hqPrestige, hqMissions, hqClaim, hqIntro, hqIntroCaches, hqIntroPick, hqIntroNext, hqResidents, hqResidentPool,
      hqCapacity, hqFacilities, hqSet, hqTownName, hqTitle, hqStats, hqTrack, hqSeason, hqOpen, hqClose, hqDriveOut, hqFix, hqEarn, hqRescue, hqGive, hqTrophies }; },
    city: { gem: d => GS && GS.hqc ? !!hqGemSpawn(d === undefined ? true : d) : null, surv: (id, d = 120) => { if (!GS || !GS.hqc) return null; const me = GS.pl.car || GS.pl; GS.hqc.sv = { s: HQ_RESBY[id] || HQ_RES[0], x: me.x + d, y: me.y, a: 0, ph: 0 }; return !!GS.hqc.sv; },
      grab: () => { if (!GS) return 0; const me = GS.pl.car || GS.pl; let n = 0; for (const p of GS.pickups) if (p.k === 'mat') { p.x = me.x; p.y = me.y; p.t = 1; n += p.gem || p.v; } return n; },
      caches: () => GS ? GS.pickups.filter(p => p.k === 'mat').map(p => ({ gem: p.gem, d: Math.round(Math.hypot(p.x - GS.pl.x, p.y - GS.pl.y)) })) : [],
      run: () => GS && { mode: GS.mode, sub: GS.sub, dist: GS.dist, hp: GS.pl.max, ride: S.ride, got: GS.hqc && GS.hqc.got, sv: GS.hqc && GS.hqc.sv && GS.hqc.sv.s.id, want: GS.hqc && GS.hqc.want && GS.hqc.want.id } } };
/* HQ */ // the closing of this IIFE moved to 99-close.js, so the headquarters parts (91-96) share this scope
