// Keyboard (remappable), and optional gamepad input. Produces held states and one-shot "pressed" edges.
export const ACTIONS = [
  ['up', 'Move up'], ['down', 'Move down'], ['left', 'Move left'], ['right', 'Move right'], ['sprint', 'Sprint'],
  ['shoot', 'Shoot (hold & release) / Jump'], ['pass', 'Pass / Call for pass'], ['lob', 'Lob pass'], ['move', 'Dribble move (contextual)'],
  ['cross', 'Crossover'], ['spin', 'Spin move'], ['steal', 'Steal'], ['stance', 'Defensive stance'], ['switch', 'Switch defender'],
  ['camera', 'Change camera'], ['pause', 'Pause'], ['help', 'Show controls'],
];
export const DEFAULT_BINDINGS = {
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'], shoot: ['Space'], pass: ['KeyE'], lob: ['KeyQ'], move: ['KeyF'], cross: ['KeyC'], spin: ['KeyX'],
  steal: ['KeyR'], stance: ['ControlLeft', 'ControlRight'], switch: ['Tab'], camera: ['KeyV'], pause: ['Escape', 'KeyP'], help: ['KeyH'],
};
const KEY_NAMES = { Space: 'Space', ShiftLeft: 'L Shift', ShiftRight: 'R Shift', ControlLeft: 'L Ctrl', ControlRight: 'R Ctrl', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Escape: 'Esc', Tab: 'Tab', AltLeft: 'L Alt', AltRight: 'R Alt', MetaLeft: 'Cmd', MetaRight: 'R Cmd', Enter: 'Enter', Backspace: 'Backspace', CapsLock: 'Caps' };
export const keyLabel = code => !code ? '—' : KEY_NAMES[code] || code.replace(/^Key|^Digit|^Numpad/, '');

export class Input {
  constructor(bindings) {
    this.setBindings(bindings);
    this.held = new Set(); this.pressed = new Set(); this.enabled = true; this.capture = null;
    this.pad = { lx: 0, ly: 0, prev: {} };
    this._down = e => {
      if (this.capture) { e.preventDefault(); const cb = this.capture; this.capture = null; cb(e.code); return; }
      const act = this.codeMap.get(e.code);
      if (!act || !this.enabled) return;
      if (this.isGameKey(e)) e.preventDefault();
      if (e.repeat) return;
      for (const a of act) { if (!this.held.has(a)) this.pressed.add(a); this.held.add(a); }
    };
    this._up = e => { const act = this.codeMap.get(e.code); if (act) for (const a of act) this.held.delete(a); };
    this._blur = () => { this.held.clear(); };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    window.addEventListener('blur', this._blur);
  }
  isGameKey(e) { return this.playing && !(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)); }
  setBindings(b) {
    this.bindings = JSON.parse(JSON.stringify(b));
    this.codeMap = new Map();
    for (const [act, codes] of Object.entries(this.bindings)) for (const c of codes) { if (!this.codeMap.has(c)) this.codeMap.set(c, []); this.codeMap.get(c).push(act); }
  }
  captureNext(cb) { this.capture = cb; }
  consume(a) { const had = this.pressed.has(a); this.pressed.delete(a); return had; }
  is(a) { return this.held.has(a); }
  clearPressed() { this.pressed.clear(); }
  // Optional controller (standard mapping): left stick move, A shoot/jump, X pass, Y lob, B dribble move / steal,
  // RB crossover, LB spin, RT sprint, LT stance, Back camera, Start pause, D-pad switch.
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = [...pads].find(p => p && p.connected);
    if (!gp) { this.pad.lx = this.pad.ly = 0; this.pad.active = false; return; }
    const dz = v => Math.abs(v) < 0.18 ? 0 : v;
    this.pad.lx = dz(gp.axes[0] || 0); this.pad.ly = dz(gp.axes[1] || 0); this.pad.active = true;
    const map = { 0: 'shoot', 2: 'pass', 3: 'lob', 1: 'bButton', 5: 'cross', 4: 'spin', 7: 'sprint', 6: 'stance', 8: 'camera', 9: 'pause', 12: 'switch', 13: 'switch' };
    for (const [i, act] of Object.entries(map)) {
      const b = gp.buttons[i]; const on = !!b && (b.pressed || b.value > 0.5);
      const was = this.pad.prev[i];
      const acts = act === 'bButton' ? ['move', 'steal'] : [act];
      for (const a of acts) { if (on) { if (!was) this.pressed.add(a); this.held.add('pad_' + a); } else this.held.delete('pad_' + a); }
      this.pad.prev[i] = on;
    }
  }
  isAny(a) { return this.held.has(a) || this.held.has('pad_' + a); }
  dispose() { window.removeEventListener('keydown', this._down); window.removeEventListener('keyup', this._up); window.removeEventListener('blur', this._blur); }
}
