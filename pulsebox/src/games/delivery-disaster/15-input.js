// Input: keyboard + mouse (pointer lock), and touch (virtual joystick, drag-to-look, buttons) for iPads and phones.
const IN = {
  keys: new Set(), edge: new Set(), move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, stick: { x: 0, y: 0, id: null, ox: 0, oy: 0 }, lookId: null, lx: 0, ly: 0,
  touchSprint: false, touchLook: false, drag: false,
  down(c) { return this.keys.has(c); },
  pressed(c) { if (!this.edge.has(c)) return false; this.edge.delete(c); return true; },
  consumeLook() { const l = { x: this.look.x, y: this.look.y }; this.look.x = this.look.y = 0; return l; },
  endFrame() { this.edge.clear(); },
  press(c) { if (!this.keys.has(c)) this.edge.add(c); this.keys.add(c); },
  release(c) { this.keys.delete(c); },
  reset() { this.keys.clear(); this.edge.clear(); this.stick.x = this.stick.y = 0; this.move.x = this.move.y = 0; this.touchSprint = false; }
};
function inputFrame() {
  const k = IN.keys;
  let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
  let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
  if (IN.stick.id !== null) { x = IN.stick.x; y = IN.stick.y; }
  IN.move.x = x; IN.move.y = y;
}
// the letter typed also counts (other keyboard layouts), and Enter works as E
function keyAlias(e) {
  if (e.code === 'Enter' || e.code === 'NumpadEnter') return 'KeyE';
  if (e.key && e.key.length === 1 && /[a-z]/i.test(e.key)) return 'Key' + e.key.toUpperCase();
  return null;
}
function initInput() {
  const typing = e => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
  addEventListener('keydown', e => {
    if (typing(e)) return;
    audioInit();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    IN.press(e.code);
    const alt = keyAlias(e);
    if (alt && alt !== e.code) IN.press(alt);
    bus.emit('key', e.code);
  });
  addEventListener('keyup', e => { IN.release(e.code); const alt = keyAlias(e); if (alt) IN.release(alt); });
  addEventListener('blur', () => IN.reset());
  const cv = $('#gl');
  cv.addEventListener('mousedown', e => {
    audioInit();
    if (!G.playing || G.paused || IS_TOUCH) return;
    if (document.pointerLockElement !== cv && cv.requestPointerLock) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (err) {} }
    IN.drag = true;
    // left click shoots, right click aims with a gun or punches with fists (read as Mouse0 / Mouse2)
    IN.press('Mouse' + e.button);
  });
  addEventListener('mouseup', e => { IN.drag = false; IN.release('Mouse' + e.button); });
  addEventListener('mousemove', e => {
    if (!G.playing || G.paused) return;
    if (document.pointerLockElement === cv || IN.drag) { IN.look.x += e.movementX || 0; IN.look.y += e.movementY || 0; }
  });
  cv.addEventListener('wheel', e => { if (G.playing) { CAM.zoom = clamp(CAM.zoom * (e.deltaY > 0 ? 1.08 : .92), .6, 1.8); e.preventDefault(); } }, { passive: false });
  document.addEventListener('pointerlockchange', () => { IN.locked = document.pointerLockElement === cv; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  // touch
  const zone = $('#tStickZone'), stick = $('#tStick'), knob = stick.querySelector('i'), look = $('#tLook');
  const R = 56;
  zone.addEventListener('touchstart', e => {
    audioInit(); e.preventDefault();
    const t = e.changedTouches[0]; if (IN.stick.id !== null) return;
    IN.stick.id = t.identifier; const r = stick.getBoundingClientRect();
    IN.stick.ox = r.left + r.width / 2; IN.stick.oy = r.top + r.height / 2;
    moveStick(t);
  }, { passive: false });
  const moveStick = t => {
    let dx = t.clientX - IN.stick.ox, dy = t.clientY - IN.stick.oy; const l = Math.hypot(dx, dy);
    if (l > R) { dx *= R / l; dy *= R / l; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const nx = dx / R, ny = -dy / R, m = Math.hypot(nx, ny);
    IN.stick.x = m < .12 ? 0 : nx; IN.stick.y = m < .12 ? 0 : ny;
  };
  const endStick = e => { for (const t of e.changedTouches) if (t.identifier === IN.stick.id) { IN.stick.id = null; IN.stick.x = IN.stick.y = 0; knob.style.transform = ''; } };
  zone.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === IN.stick.id) moveStick(t); }, { passive: false });
  zone.addEventListener('touchend', endStick); zone.addEventListener('touchcancel', endStick);
  look.addEventListener('touchstart', e => { audioInit(); e.preventDefault(); const t = e.changedTouches[0]; if (IN.lookId === null) { IN.lookId = t.identifier; IN.lx = t.clientX; IN.ly = t.clientY; IN.touchLook = true; } }, { passive: false });
  look.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === IN.lookId) { IN.look.x += (t.clientX - IN.lx) * 2.2; IN.look.y += (t.clientY - IN.ly) * 2.2; IN.lx = t.clientX; IN.ly = t.clientY; } }, { passive: false });
  const endLook = e => { for (const t of e.changedTouches) if (t.identifier === IN.lookId) IN.lookId = null; };
  look.addEventListener('touchend', endLook); look.addEventListener('touchcancel', endLook);
  for (const b of $$('#tBtns .tb')) {
    const code = b.dataset.k;
    const on = e => { e.preventDefault(); e.stopPropagation(); audioInit(); IN.press(code); if (code === 'ShiftLeft') IN.touchSprint = true; b.classList.add('on'); bus.emit('key', code); };
    const off = e => { e.preventDefault(); IN.release(code); if (code === 'ShiftLeft') IN.touchSprint = false; b.classList.remove('on'); };
    b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('touchcancel', off, { passive: false });
    b.addEventListener('mousedown', on); b.addEventListener('mouseup', off); b.addEventListener('mouseleave', off);
  }
  if (IS_TOUCH) document.body.classList.add('touch');
}
