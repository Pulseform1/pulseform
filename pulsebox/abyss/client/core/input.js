// One set of actions, fed by keyboard and mouse, touch, or a controller. The game only ever reads actions.
export const DEFAULT_KEYS = { forward: ['KeyW', 'ArrowUp'], back: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space'], dive: ['KeyC', 'ControlLeft'], sprint: ['ShiftLeft', 'ShiftRight'], interact: ['KeyE'], inventory: ['KeyI', 'Tab'], map: ['KeyM'], journal: ['KeyJ'], light: ['KeyF'], camera: ['KeyV'], rod: ['KeyR', 'Digit1'], menu: ['Escape', 'KeyP'], hud: ['KeyH'] };
export const ACTION_NAMES = { forward: 'Forward', back: 'Back', left: 'Left', right: 'Right', jump: 'Jump / swim up', dive: 'Dive / swim down', sprint: 'Sprint', interact: 'Interact', inventory: 'Bag', map: 'Map', journal: 'Journal', light: 'Flashlight', camera: 'Switch view', rod: 'Fishing rod', menu: 'Pause', hud: 'Hide display' };
export const keyName = c => c.replace(/^Key|^Digit/, '').replace('ArrowUp', '↑').replace('ArrowDown', '↓').replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ControlLeft', 'Ctrl').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'Right Shift').replace('Escape', 'Esc');
export class Input {
  constructor(canvas, settings, bus) {
    this.c = canvas; this.s = settings; this.bus = bus; this.held = new Set(); this.pressed = new Set(); this.released = new Set(); this.mx = 0; this.my = 0; this.lx = 0; this.ly = 0; this.wheel = 0; this.mode = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys'; this.enabled = false; this.touch = { x: 0, y: 0 }; this.locked = false; this.axes = [0, 0, 0, 0]; this.padPrev = {}; this.padHits = new Set(); this.padRaw = [];
    this.keyOf = {}; this.rebind(); const add = (t, e, f, o) => t.addEventListener(e, f, o);
    add(window, 'keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)) return; const a = this.keyOf[e.code]; if (a) { if (a === 'menu' || this.enabled || a === 'inventory' || a === 'map' || a === 'journal') e.preventDefault(); this.setMode('keys'); if (!e.repeat) this.down(a); } });
    add(window, 'keyup', e => { const a = this.keyOf[e.code]; if (a) this.up(a); });
    add(window, 'blur', () => { for (const a of [...this.held]) this.up(a); });
    add(canvas, 'mousedown', e => { if (this.mode === 'touch' && e.sourceCapabilities?.firesTouchEvents) return; this.setMode('keys'); if (!this.enabled) return; if (!this.locked) { this.lock(); if (!this.freeLook) return; } this.down(e.button === 2 ? 'alt' : 'use'); });
    add(window, 'mouseup', e => this.up(e.button === 2 ? 'alt' : 'use')); add(canvas, 'contextmenu', e => e.preventDefault());
    add(window, 'mousemove', e => { if (!this.enabled) return; if (this.locked || (this.freeLook && e.buttons)) { const k = Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400 ? 0 : 1; this.mx += e.movementX * k; this.my += e.movementY * k; } });
    add(canvas, 'wheel', e => { if (this.enabled) { this.wheel += Math.sign(e.deltaY); e.preventDefault(); } }, { passive: false });
    add(document, 'pointerlockchange', () => { const l = document.pointerLockElement === canvas; if (this.locked && !l && this.enabled) this.bus.emit('unlocked'); this.locked = l; }); add(document, 'pointerlockerror', () => { this.freeLook = true; });
  }
  rebind() { this.keyOf = {}; const k = { ...DEFAULT_KEYS, ...(this.s.keys || {}) }; for (const a in k) for (const c of k[a]) this.keyOf[c] = a; }
  label(a) { if (this.mode === 'touch') return ''; if (this.mode === 'pad') return { interact: 'X', jump: 'A', dive: 'B', use: 'RT', rod: 'Y', light: 'LB', camera: 'R3', inventory: '▣' }[a] || ''; if (a === 'use') return 'Click'; const k = (this.s.keys?.[a] || DEFAULT_KEYS[a] || [''])[0]; return keyName(k); }
  setMode(m) { if (m !== this.mode) { this.mode = m; document.body.dataset.input = m; this.bus.emit('inputmode', m); } }
  lock() { if (this.mode !== 'keys' || this.locked) return; try { const p = this.c.requestPointerLock({ unadjustedMovement: true }); p?.catch?.(() => { try { this.c.requestPointerLock()?.catch?.(() => { this.freeLook = true; }); } catch (e) { this.freeLook = true; } }); } catch (e) { this.freeLook = true; } }
  unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  enable(on) { this.enabled = on; if (!on) { for (const a of [...this.held]) this.up(a); this.mx = this.my = 0; this.touch.x = this.touch.y = 0; } }
  down(a) { if (!this.held.has(a)) { this.held.add(a); this.pressed.add(a); } } up(a) { if (this.held.delete(a)) this.released.add(a); }
  is(a) { return this.enabled && this.held.has(a); } hit(a) { return this.pressed.has(a); } let_(a) { return this.released.has(a); }
  poll(dt) {   // controller
    const p = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected && g.mapping === 'standard'); if (!p) { this.axes = [0, 0, 0, 0]; return; } const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84; this.axes = p.axes.slice(0, 4).map(dz); if (this.axes.some(v => v) || p.buttons.some(b => b.pressed)) this.setMode('pad');
    const map = { 0: 'jump', 1: 'dive', 2: 'interact', 3: 'rod', 4: 'light', 5: 'sprint', 7: 'use', 6: 'alt', 8: 'inventory', 9: 'menu', 10: 'sprint', 11: 'camera', 12: 'map', 13: 'journal' }; p.buttons.forEach((b, i) => { if (b.pressed && !(this.padRaw[i] > .3)) this.padHits.add(i); }); this.padRaw = p.buttons.map(b => b.value || (b.pressed ? 1 : 0)); for (const i in map) { const on = !!p.buttons[i]?.pressed; if (on && !this.padPrev[i]) this.down(map[i]); if (!on && this.padPrev[i]) this.up(map[i]); this.padPrev[i] = on; }
  }
  move() { if (!this.enabled) return [0, 0]; let x = this.touch.x + this.axes[0], y = this.touch.y + this.axes[1]; if (this.held.has('left')) x--; if (this.held.has('right')) x++; if (this.held.has('forward')) y--; if (this.held.has('back')) y++; const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; }
  look(dt) { const s = (this.s.sens ?? 1) * .0021, inv = this.s.invertY ? -1 : 1; const o = [(this.mx + this.lx) * s + this.axes[2] * dt * 2.7 * (this.s.sens ?? 1), ((this.my + this.ly) * s + this.axes[3] * dt * 1.9 * (this.s.sens ?? 1)) * inv]; this.mx = this.my = this.lx = this.ly = 0; return this.enabled ? o : [0, 0]; }
  padHit(i) { return this.padHits.has(i); }
  end() { this.pressed.clear(); this.released.clear(); this.padHits.clear(); this.wheel = 0; }
}
