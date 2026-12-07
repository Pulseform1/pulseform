// Input: keyboard and a touch joystick, turned into one move vector plus jump / act / sprint buttons.
// Movement is screen-relative: up on the keyboard walks up the screen.
const KEYS = {};
const IN = { mx: 0, my: 0, jump: false, act: false, sprint: false, jumpP: false, actP: false, stick: null, tbtn: {} };
addEventListener('keydown', e => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (!KEYS[e.code]) bus.emit('key', e.code, e);
  KEYS[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && G.screen === 'game') e.preventDefault();
  AU.init();
});
addEventListener('keyup', e => { KEYS[e.code] = false; });
// mouse play: hold the left button on the floor to walk toward the pointer, right-click to jump.
// Mouse players also get the on-screen JUMP / GRAB / RUN buttons; pressing a movement key hides them again.
const MS = { down: false, x: 0, y: 0 };
function showCtl() { $('#touch').hidden = !(G.screen === 'game' && (G.touch || G.mouse)); }
function setMouseMode(on) { if (G.touch) on = false; if (!!G.mouse === on) return; G.mouse = on; document.body.classList.toggle('mouse', on); showCtl(); }
addEventListener('keydown', e => { if (G.mouse && /^(Key[WASD]|Arrow)/.test(e.code) && G.screen === 'game') setMouseMode(false); });
cv.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || G.screen !== 'game' || G.paused) return;
  AU.init(); const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur();
  setMouseMode(true); MS.x = e.clientX; MS.y = e.clientY;
  if (e.button === 0) MS.down = true; else if (e.button === 2) IN.tbtn.jump = true;
  e.preventDefault();
});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { MS.x = e.clientX; MS.y = e.clientY; } });
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') return; if (e.button === 0) MS.down = false; else if (e.button === 2) IN.tbtn.jump = false; });
addEventListener('blur', () => { MS.down = false; });
cv.addEventListener('contextmenu', e => { if (G.screen === 'game') e.preventDefault(); });
addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });
function readInput() {
  let sx = 0, sy = 0;
  if (KEYS.KeyA || KEYS.ArrowLeft) sx -= 1; if (KEYS.KeyD || KEYS.ArrowRight) sx += 1;
  if (KEYS.KeyW || KEYS.ArrowUp) sy -= 1; if (KEYS.KeyS || KEYS.ArrowDown) sy += 1;
  if (IN.stick) { sx = IN.stick.x; sy = IN.stick.y; }
  // screen direction -> world direction
  let wx = (sx + sy) / Math.SQRT2, wy = (sy - sx) / Math.SQRT2;
  const m = Math.hypot(wx, wy); if (m > 1) { wx /= m; wy /= m; }
  IN.mouseRun = false;
  // mouse: walk toward the pointer while the left button is held; far away means run
  if (MS.down && !m && G.me && G.screen === 'game') {
    const me = G.me, ps = toScreen(me.x, me.y, me.z), dx = MS.x - ps[0], dy = MS.y - ps[1], d = Math.hypot(dx, dy);
    if (d > 12) {
      const f = fromScreen(MS.x, MS.y + me.z * ZPX * V.k / V.dpr), fx = f[0] - me.x, fy = f[1] - me.y, fm = Math.hypot(fx, fy) || 1, sp = Math.min(1, d / 50);
      wx = fx / fm * sp; wy = fy / fm * sp; IN.mouseRun = d > Math.min(V.W, V.H) * .3;
    }
  }
  IN.mx = wx; IN.my = wy;
  const j = !!(KEYS.Space || IN.tbtn.jump), a = !!(KEYS.KeyE || KEYS.Enter || KEYS.KeyF || IN.tbtn.act);
  IN.jumpP = j && !IN.jump; IN.actP = a && !IN.act;
  IN.jump = j; IN.act = a;
  IN.sprint = !!(KEYS.ShiftLeft || KEYS.ShiftRight || IN.tbtn.sprint || IN.mouseRun);
}
// touch: a floating joystick on the left half, buttons on the right
function setupTouch() {
  const t = $('#touch'), st = $('#stick'), kn = $('#knob');
  let id = null, ox = 0, oy = 0;
  const R0 = 52;
  const showStick = (x, y) => { st.style.left = (x - 60) + 'px'; st.style.top = (y - 60) + 'px'; st.classList.add('on'); };
  addEventListener('touchstart', e => {
    if (!G.touch) { setMouseMode(false); G.touch = true; document.body.classList.add('touch'); }
    AU.init();
    if (G.screen !== 'game' || t.hidden) return;
    for (const tc of e.changedTouches) {
      if (tc.target.closest && (tc.target.closest('.tb') || tc.target.closest('#ui button') || tc.target.closest('.hbtn'))) continue;
      if (id === null && tc.clientX < innerWidth * .55) { id = tc.identifier; ox = tc.clientX; oy = tc.clientY; showStick(ox, oy); IN.stick = { x: 0, y: 0 }; }
    }
  }, { passive: true });
  addEventListener('touchmove', e => {
    for (const tc of e.changedTouches) if (tc.identifier === id) {
      let dx = tc.clientX - ox, dy = tc.clientY - oy; const m = Math.hypot(dx, dy);
      if (m > R0) { ox += dx * (1 - R0 / m) * .5; oy += dy * (1 - R0 / m) * .5; dx = tc.clientX - ox; dy = tc.clientY - oy; showStick(ox, oy); }
      const mm = Math.hypot(dx, dy), k = mm > R0 ? R0 / mm : 1;
      kn.style.transform = `translate(${dx * k}px,${dy * k}px)`;
      IN.stick = { x: clamp(dx / R0, -1, 1), y: clamp(dy / R0, -1, 1) };
      IN.tbtn.sprint = IN.tbtn.sprintLock || mm > R0 * 1.15 ? IN.tbtn.sprint : IN.tbtn.sprint;
    }
    if (G.screen === 'game') e.preventDefault();
  }, { passive: false });
  const end = e => { for (const tc of e.changedTouches) if (tc.identifier === id) { id = null; IN.stick = null; kn.style.transform = ''; st.classList.remove('on'); } };
  addEventListener('touchend', end); addEventListener('touchcancel', end);
  for (const b of $$('.tb')) {
    const k = b.dataset.k;
    const down = e => { e.preventDefault(); e.stopPropagation(); AU.init(); if (k === 'sprint') { IN.tbtn.sprintLock = !IN.tbtn.sprintLock; IN.tbtn.sprint = IN.tbtn.sprintLock; b.classList.toggle('lock', IN.tbtn.sprintLock); } else IN.tbtn[k] = true; b.classList.add('down'); };
    const up = e => { if (k !== 'sprint') IN.tbtn[k] = false; b.classList.remove('down'); };
    b.tabIndex = -1;
    b.addEventListener('touchstart', down, { passive: false });
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
    b.addEventListener('mousedown', e => { if (e.button === 0) down(e); });
    b.addEventListener('mouseup', up); b.addEventListener('mouseleave', up);
  }
}
