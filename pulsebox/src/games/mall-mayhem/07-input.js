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
addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });
function readInput() {
  let sx = 0, sy = 0;
  if (KEYS.KeyA || KEYS.ArrowLeft) sx -= 1; if (KEYS.KeyD || KEYS.ArrowRight) sx += 1;
  if (KEYS.KeyW || KEYS.ArrowUp) sy -= 1; if (KEYS.KeyS || KEYS.ArrowDown) sy += 1;
  if (IN.stick) { sx = IN.stick.x; sy = IN.stick.y; }
  // screen direction -> world direction
  let wx = (sx + sy) / Math.SQRT2, wy = (sy - sx) / Math.SQRT2;
  const m = Math.hypot(wx, wy); if (m > 1) { wx /= m; wy /= m; }
  IN.mx = wx; IN.my = wy;
  const j = !!(KEYS.Space || IN.tbtn.jump), a = !!(KEYS.KeyE || KEYS.Enter || KEYS.KeyF || IN.tbtn.act);
  IN.jumpP = j && !IN.jump; IN.actP = a && !IN.act;
  IN.jump = j; IN.act = a;
  IN.sprint = !!(KEYS.ShiftLeft || KEYS.ShiftRight || IN.tbtn.sprint);
}
// touch: a floating joystick on the left half, buttons on the right
function setupTouch() {
  const t = $('#touch'), st = $('#stick'), kn = $('#knob');
  let id = null, ox = 0, oy = 0;
  const R0 = 52;
  const showStick = (x, y) => { st.style.left = (x - 60) + 'px'; st.style.top = (y - 60) + 'px'; st.classList.add('on'); };
  addEventListener('touchstart', e => {
    if (!G.touch) { G.touch = true; document.body.classList.add('touch'); }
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
    b.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); if (k === 'sprint') { IN.tbtn.sprintLock = !IN.tbtn.sprintLock; IN.tbtn.sprint = IN.tbtn.sprintLock; b.classList.toggle('lock', IN.tbtn.sprintLock); } else IN.tbtn[k] = true; b.classList.add('down'); }, { passive: false });
    const up = e => { if (k !== 'sprint') IN.tbtn[k] = false; b.classList.remove('down'); };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  }
}
