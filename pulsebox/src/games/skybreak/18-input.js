/* ---------- input: keyboard, mouse, gamepad, touch ----------
   Three schemes (S.set.control): 'kb' keyboard only (direct stick on keys), 'kbm' keyboard + mouse (mouse aim: the mouse
   points where you want to go and the aircraft flies there; keys still pitch/roll), 'touch' (65-hud draws a stick, a throttle
   slider and buttons and writes TOUCH_IN). A gamepad works with any scheme. Keybinds: S.set.keys[action] = [code, code].
   On the ground: throttle rolls the aircraft, yaw (or roll) steers the nosewheel, brake stops it; G gear, H hover mode. */
const IN = { pitch: 0, roll: 0, yaw: 0, thrIn: 0, fire: false, msl: false, mslEdge: false, boost: false, brake: false, gearEdge: false, hoverEdge: false, cam: false, camEdge: false, back: false, scores: false, target: false, targetEdge: false,
  mdx: 0, mdy: 0, mouseFire: false, mouseMsl: false, locked: false, pad: null, padSeen: false, keys: {}, any: 0, aimMode: false };
const TOUCH_IN = { sx: 0, sy: 0, yaw: 0, thr: -1, fire: false, msl: false, boost: false, brake: false, gear: false, hover: false, active: false };
let KEYMAP = {};
function inputRebind() { KEYMAP = {}; for (const a in S.set.keys) for (const c of S.set.keys[a]) if (c) (KEYMAP[c] = KEYMAP[c] || []).push(a); }
const act = a => { const ks = S.set.keys[a]; return !!ks && (IN.keys[ks[0]] || IN.keys[ks[1]]); };
// keys that the game owns while flying (so the page doesn't scroll on Space/arrows or tab away on Tab)
function initInput() {
  inputRebind();
  addEventListener('keydown', e => {
    if (UIBIND()) return;
    const tag = (e.target && e.target.tagName) || ''; if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    IN.keys[e.code] = true; IN.any = G.t;
    const acts = KEYMAP[e.code] || [];
    if (typeof PLAY !== 'undefined' && PLAY && (acts.length || /^(Space|Tab|Arrow)/.test(e.code))) e.preventDefault();
    if (!e.repeat && acts.length && S.set.control === 'touch' && HAS_FINE) toKeyboard();
    if (e.repeat) return;
    if (acts.includes('missile')) IN.mslEdge = true;
    if (acts.includes('camera')) IN.camEdge = true;
    if (acts.includes('target')) IN.targetEdge = true;
    if (acts.includes('gear')) IN.gearEdge = true;
    if (acts.includes('hover')) IN.hoverEdge = true;
    if (acts.includes('pause') && typeof PLAY !== 'undefined' && PLAY && typeof pauseMatch === 'function' && !document.querySelector('#modal.on')) pauseMatch(!PLAY.paused);
  });
  addEventListener('keyup', e => { IN.keys[e.code] = false; });
  addEventListener('blur', () => { IN.keys = {}; IN.mouseFire = false; });
  const cv = $('gl');
  addEventListener('mousedown', e => {
    if (!PLAY || PLAY.paused || e.target !== cv && e.target !== document.body && e.target.id !== 'hudc' && !(e.target.closest && e.target.closest('#hudWrap'))) return;
    if (S.set.control === 'kbm' && !IN.locked && cv.requestPointerLock && !IS_TOUCH_EVENT) { try { cv.requestPointerLock(); } catch (er) {} }
    if (e.button === 0) IN.mouseFire = true; if (e.button === 2) { IN.mouseMsl = true; IN.mslEdge = true; }
  });
  addEventListener('mouseup', e => { if (e.button === 0) IN.mouseFire = false; if (e.button === 2) IN.mouseMsl = false; });
  addEventListener('contextmenu', e => { if (PLAY) e.preventDefault(); });
  addEventListener('mousemove', e => { if (!PLAY || S.set.control !== 'kbm') return; if (IN.locked) { IN.mdx += e.movementX; IN.mdy += e.movementY; } });
  addEventListener('wheel', e => { if (PLAY && !PLAY.paused) { IN.thrWheel = cl((IN.thrWheel || 0) - Math.sign(e.deltaY) * .08, -1, 1); } }, { passive: true });
  document.addEventListener('pointerlockchange', () => { IN.locked = document.pointerLockElement === cv; if (!IN.locked && PLAY && !PLAY.paused && PLAY.state !== 'end' && S.set.control === 'kbm' && !PLAY.tutorial && typeof pauseMatch === 'function' && G.t - (IN.lockAsk || 0) > .5) pauseMatch(true); });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { IS_TOUCH_EVENT = true; if (S.set.control !== 'touch' && typeof PLAY !== 'undefined' && PLAY && (e.target.id === 'gl' || e.target.id === 'hudc' || (e.target.closest && e.target.closest('#hudWrap')))) { S.set.control = 'touch'; S.seen.touchSwitch = 1; saveSoon(); if (typeof hudControls === 'function') hudControls(); } } else if (e.pointerType === 'mouse') IS_TOUCH_EVENT = false; }, true);
  addEventListener('gamepadconnected', () => { IN.padSeen = true; if (typeof toast === 'function') toast('Controller connected', 'Left stick flies, right stick yaws, RT cannon, A missile, LT/RB boost, LB brakes, D-pad left gear, right hover.'); });
}
let IS_TOUCH_EVENT = false;
function toKeyboard() {
  S.set.control = 'kbm'; IS_TOUCH_EVENT = false; saveSoon();
  if (typeof HD !== 'undefined') HD.touchSeen = false;
  if (typeof hudControls === 'function') hudControls();
  if (typeof toast === 'function') toast('Keyboard controls on', 'Click the view to steer with the mouse. Change this any time in Settings, Controls.');
}
// true while 60-ui is waiting for a key to rebind (it sets window flag through UI.binding)
const UIBIND = () => typeof UI !== 'undefined' && UI && UI.binding;
function requestAim() { const cv = $('gl'); if (S.set.control === 'kbm' && !IN.locked && cv.requestPointerLock) { IN.lockAsk = G.t; try { cv.requestPointerLock(); } catch (e) {} } }
function releaseAim() { if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) {} }
const DZ = (v, d = .12) => Math.abs(v) < d ? 0 : (v - Math.sign(v) * d) / (1 - d);
// reads every device into IN once a frame (called by 20-flight before the player's jet moves)
function readInput(dt) {
  const ks = S.set.keySens, inv = S.set.invert ? -1 : 1;
  const kp = (act('pitchUp') ? 1 : 0) - (act('pitchDown') ? 1 : 0), kr = (act('rollRight') ? 1 : 0) - (act('rollLeft') ? 1 : 0), ky = (act('yawRight') ? 1 : 0) - (act('yawLeft') ? 1 : 0);
  // keyboard: smooth the digital keys into an analogue stick so small taps make small corrections
  IN.kp = damp(IN.kp || 0, kp, kp ? 5 * ks : 9, dt); IN.kr = damp(IN.kr || 0, kr, kr ? 6 * ks : 10, dt); IN.ky = damp(IN.ky || 0, ky, 6, dt);
  let pitch = IN.kp * inv, roll = IN.kr, yaw = IN.ky, thrIn = (act('throttleUp') ? 1 : 0) - (act('throttleDown') ? 1 : 0);
  let fire = act('fire') || IN.mouseFire, boost = act('boost'), msl = act('missile') || IN.mouseMsl, brake = act('brake');
  IN.back = act('lookBack'); IN.scores = act('scores');
  // gamepad
  const pads = navigator.getGamepads ? navigator.getGamepads() : [], gp = pads && [...pads].find(p => p && p.connected);
  if (gp) {
    IN.padSeen = true; const ax = gp.axes, b = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > .4);
    const lx = DZ(ax[0] || 0), ly = DZ(ax[1] || 0), rx = DZ(ax[2] || 0);
    if (lx || ly || rx) { roll = lx; pitch = ly * inv; yaw = rx; IN.padAct = G.t; }
    if (b(7)) fire = true; if (b(6) || b(5)) boost = true; if (b(4)) brake = true;
    if (b(14)) { if (!IN.padL) IN.gearEdge = true; IN.padL = true; } else IN.padL = false;
    if (b(15)) { if (!IN.padR) IN.hoverEdge = true; IN.padR = true; } else IN.padR = false;
    if (b(0)) { if (!IN.padA) IN.mslEdge = true; IN.padA = true; msl = true; } else IN.padA = false;
    if (b(3)) { if (!IN.padY) IN.camEdge = true; IN.padY = true; } else IN.padY = false;
    if (b(9)) { if (!IN.padSt && PLAY && typeof pauseMatch === 'function') pauseMatch(!PLAY.paused); IN.padSt = true; } else IN.padSt = false;
    if (b(12)) thrIn = 1; if (b(13)) thrIn = -1; if (b(2)) IN.back = true;
    if (b(1)) { if (!IN.padB) IN.targetEdge = true; IN.padB = true; } else IN.padB = false;
  }
  // touch
  if (TOUCH_IN.active) {
    const ts = S.set.touchSens; pitch = cl(TOUCH_IN.sy * ts * inv, -1, 1); roll = cl(TOUCH_IN.sx * ts, -1, 1); yaw = TOUCH_IN.yaw || 0;
    if (TOUCH_IN.fire) fire = true; if (TOUCH_IN.boost) boost = true; if (TOUCH_IN.brake) brake = true;
    if (TOUCH_IN.gear && !IN.tGear) IN.gearEdge = true; IN.tGear = TOUCH_IN.gear;
    if (TOUCH_IN.hover && !IN.tHover) IN.hoverEdge = true; IN.tHover = TOUCH_IN.hover;
    if (TOUCH_IN.msl && !IN.tMsl) IN.mslEdge = true; IN.tMsl = TOUCH_IN.msl; if (TOUCH_IN.msl) msl = true;
  }
  IN.pitch = cl(pitch, -1, 1); IN.roll = cl(roll, -1, 1); IN.yaw = cl(yaw, -1, 1); IN.thrIn = thrIn; IN.fire = fire; IN.boost = boost; IN.msl = msl; IN.brake = brake;
  // mouse aim is on in keyboard+mouse mode unless the keys are steering right now
  IN.aimMode = S.set.control === 'kbm' && !(gp && G.t - (IN.padAct || -9) < 2);
}
// edge-triggered presses are consumed once per frame
function inputEndFrame() { IN.mslEdge = false; IN.camEdge = false; IN.targetEdge = false; IN.gearEdge = false; IN.hoverEdge = false; IN.mdx = 0; IN.mdy = 0; IN.thrWheel = 0; }
