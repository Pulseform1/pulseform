// The player: walking, swimming, diving, breath and stamina, and the first and third person cameras.
import * as THREE from 'three';
import { clamp, damp, sat, smooth, lerp } from '../../shared/rng.js';
import { gearStats } from '../../shared/data/items.js';
const UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
const EYE = 1.62, SWIM_EYE = 1.32;
export class Player {
  constructor(G) {
    this.G = G; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.body = 0; this.eye = EYE; this.state = 'ground'; this.grounded = true; this.hp = 100; this.breath = 45; this.breathMax = 45; this.stam = 100; this.rest = 0; this.view = G.settings.view || 'first'; this.dist = 3.5; this.shoulder = .5; this.bob = 0; this.bobK = 0; this.stride = 0; this.wet = 0; this.depth = 0; this.boat = null; this.lock = 0; this.surface = 'ground'; this.air = 0; this.tp = 0; this.camPos = new THREE.Vector3(); this.kick = 0; this.shake = 0; this.fall = 0; this.headUnder = false; this.look = null; this.hands = {};
    this.fwd = new THREE.Vector3(0, 0, -1); this.tilt = 0; this.swimK = 0; this.lean = 0;
  }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  setBody(c) { this.char?.root.removeFromParent(); this.char = c; this.G.R.scene.add(c.root); c.play('idle', 0); }
  teleport(x, y, z, yaw) { this.pos.set(x, y ?? this.G.collide.floor(x, z, 200).y, z); this.vel.set(0, 0, 0); if (yaw !== undefined) this.yaw = this.body = yaw; this.state = 'ground'; this.air = 0; }
  forward(out = this.fwd) { const c = Math.cos(this.pitch); return out.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  update(dt) {
    const G = this.G, I = G.input, st = gearStats(G.state), free = !this.lock && !this.dead; const [lx, ly] = I.look(dt); if (!this.dead) { this.yaw -= lx * this.lookK(); this.pitch = clamp(this.pitch - ly * this.lookK(), -1.48, 1.48); } if (I.hit('camera') && I.enabled) this.setView(this.view === 'first' ? 'third' : 'first'); if (I.wheel && this.view === 'third' && !G.fishing?.busy) this.dist = clamp(this.dist + I.wheel * .35, 1.8, 7);
    this.breathMax = st.breath; this.wet = Math.max(0, this.wet - dt / 90 * (G.wx.rain > .2 ? 0 : 1)); if (G.wx.rain > .25 && !this.indoors) this.wet = Math.min(1, this.wet + dt * .06);
    if (this.boat) this.inBoat(dt, I); else this.move(dt, I, st, free);
    const water = this.water = G.water(this.pos.x, this.pos.z), eyeY = this.boat ? this.pos.y + 1 : this.pos.y + this.eye - .06; const under = eyeY < G.water(this.pos.x, this.pos.z) - .02; this.depth = Math.max(0, water - eyeY);
    if (under !== this.headUnder) { this.headUnder = under; G.bus.emit(under ? 'dive' : 'surface', this.breath / this.breathMax); if (!under) G.R.post.tu.uDrops.value = .9; }
    if (under && !this.dead) { this.breath -= dt * (this.effort > .6 ? 1.35 : 1); if (this.breath <= 0) { this.breath = 0; this.hurt(14 * dt, 'breath'); } } else this.breath = Math.min(this.breathMax, this.breath + dt * this.breathMax * .42);
    if (!this.dead && this.hp < 100 && G.t - (this.hurtAt || -99) > 7) this.hp = Math.min(100, this.hp + dt * 2.2);
    G.R.post.tu.uDrops.value = Math.max(0, G.R.post.tu.uDrops.value - dt * .32); this.camera(dt, I); this.animate(dt);
  }
  lookK() { return this.G.fishing?.reeling ? .45 : 1; }
  move(dt, I, st, free) {
    const G = this.G, p = this.pos, u = this.vel; let [mx, mz] = free ? I.move() : [0, 0]; const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw); const water = G.water(p.x, p.z), feet = water - p.y; const wasSwim = this.state === 'swim'; const moving = Math.hypot(mx, mz) > .08;
    if (!wasSwim && feet > 1.30) { this.state = 'swim'; if (u.y < -3.5 || this.air > .35) { G.bus.emit('splash', Math.min(1, -u.y / 9 + .3), p.clone()); G.R.ripples.add(p.x, p.z, .9, -.10, .9); u.y *= .35; } } else if (wasSwim && feet < 1.12 && p.y - G.world.height(p.x, p.z) < .08) { this.state = 'ground'; }
    const want = I.is('sprint') && free && moving && this.stam > 0 && !this.tired; if (want) { this.stam = Math.max(0, this.stam - dt * (this.state === 'swim' ? 11 : 13) / st.stamina); this.rest = 0; if (this.stam === 0) this.tired = true; } else { this.rest += dt; if (this.rest > .7) this.stam = Math.min(100, this.stam + dt * 24); if (this.stam > 25) this.tired = false; } this.effort = damp(this.effort || 0, want ? 1 : 0, 3, dt);
    if (this.state === 'swim') {
      this.air = 0; const surfY = water - SWIM_EYE + .15, deep = surfY - p.y, up = I.is('jump') && free, dn = I.is('dive') && free; const sp = (deep > .5 ? 2.0 : 1.85) * (want ? 1.55 : 1) * st.swim; const pitch = deep > .35 || dn || this.pitch < -.45 ? this.pitch : 0, cp = Math.cos(pitch), f = -mz; v.set((-sy * cp * f + cy * mx) * sp, Math.sin(pitch) * f * sp, (-cy * cp * f - sy * mx) * sp); if (up) v.y += 1.7 * st.swim; if (dn) v.y -= 1.7 * st.swim;
      const atTop = deep < .5 && !dn && !(pitch < 0 && f > .2); if (atTop) { v.y = clamp((surfY - p.y) * 5, -2.2, 2.6); if (up && deep < .15 && !this.hop) { this.hop = .5; u.y = 2.6; G.bus.emit('splash', .15, p.clone()); } } else if (!moving && !up && !dn) v.y += .10; if (this.hop > 0) this.hop -= dt;
      const k = 1 - Math.exp(-dt * 3.4); u.x += (v.x - u.x) * k; u.z += (v.z - u.z) * k; u.y += (v.y - u.y) * (1 - Math.exp(-dt * (atTop ? 7 : 3.4))); if (p.y > surfY + .02 && !(this.hop > .2)) u.y = Math.min(u.y, 0) - 6 * dt; if (atTop && Math.abs(deep) < .3 && !(this.hop > .1)) p.y += (surfY - p.y) * (1 - Math.exp(-dt * 6));
      p.addScaledVector(u, dt); const r = G.collide.person(p, .34, 1.5, 1.01); const g = G.world.height(p.x, p.z) + .04; if (p.y < g) { p.y = g; if (u.y < 0) u.y = 0; } this.grounded = false; this.swimPitch = damp(this.swimPitch || 0, moving ? Math.atan2(u.y, Math.max(.3, this.speed)) : 0, 4, dt);
      this.stroke = (this.stroke || 0) + dt * (moving ? .62 + this.effort * .3 : .2); if (this.stroke > 1) { this.stroke -= 1; if (moving) G.bus.emit('stroke', deep < .4); } if (deep < .6) { this.rip = (this.rip || 0) + dt * (1 + this.speed * 2); if (this.rip > .16) { this.rip = 0; G.R.ripples.add(p.x - sy * .2, p.z - cy * .2, .42, -.004 - .006 * this.speed, .03 + .05 * this.speed); } }
      this.wet = 1; if (!r.ground) this.surface = 'water';
    } else {
      const slow = 1 - .5 * sat(feet / 1.1), sp = (want ? 5.7 : G.held?.slow ? 2.3 : 3.35) * slow * st.walk; v.set((-sy * -mz + cy * mx) * sp, 0, (-cy * -mz - sy * mx) * sp); const k = 1 - Math.exp(-dt * (this.grounded ? 13 : 2.2)); u.x += (v.x - u.x) * k; u.z += (v.z - u.z) * k;
      // steep ground slides you back
      if (this.grounded && this.surface === 'ground') { const h = G.world.height(p.x, p.z), nx = G.world.height(p.x + u.x * dt * 6, p.z + u.z * dt * 6) - h, run = this.speed * dt * 6; if (run > .01 && nx / run > 1.15) { const s = sat((nx / run - 1.15) * 2.5); u.x *= 1 - s; u.z *= 1 - s; } }
      if (free && I.hit('jump') && this.grounded) { u.y = 4.7; this.grounded = false; this.jumped = .1; this.char?.shot('jump_start', { speed: 2.2, fade: .06, out: .3 }); G.bus.emit('jump'); } u.y -= 13.2 * dt; if (feet > .6) u.y *= 1 - 2 * dt; const oy = p.y; p.addScaledVector(u, dt); const vy = u.y, r = G.collide.person(p, .3, 1.72, u.y);
      if (this.jumped > 0) this.jumped -= dt; if (r.ground && !(this.jumped > 0)) { if (!this.grounded && this.air > .25) { G.bus.emit('land', Math.min(1, -vy / 9), this.stepOn()); this.kick = Math.min(.16, -vy * .014); if (vy < -14) this.hurt((-vy - 14) * 7, 'fall'); } u.y = 0; this.grounded = true; this.air = 0; this.surface = r.surface; } else { this.air += dt; if (this.air > .09) this.grounded = false; if (oy - p.y > -.001 && this.air < .12 && !this.jumped) { const h = G.collide.floor(p.x, p.z, p.y + .1); if (p.y - h.y < .34) { p.y = h.y; u.y = 0; this.grounded = true; this.surface = h.surface; } } }
      if (this.grounded && this.speed > .5) { this.stride += this.speed * dt; const L = this.speed > 4.6 ? 1.42 : this.speed > 2.5 ? 1.06 : .72; if (this.stride > L) { this.stride = 0; const s = this.stepOn(); G.bus.emit('step', s, this.speed); if (feet > .06) { G.R.ripples.add(p.x, p.z, .3, -.018, .25); } } } else if (this.speed < .3) this.stride = .4; if (feet > .3) this.wet = Math.max(this.wet, sat(feet / 1.2));
    }
    const R = Math.hypot(p.x, p.z); if (R > 5300) { const k = (R - 5300) * .02; u.x -= p.x / R * k; u.z -= p.z / R * k; }
    if (this.view === 'first' || G.held?.aim) this.body = this.yaw; else if (moving) { const t = Math.atan2(-u.x, -u.z); let d = t - this.body; d = Math.atan2(Math.sin(d), Math.cos(d)); this.body += d * (1 - Math.exp(-dt * 11)); }
  }
  stepOn() { const G = this.G, p = this.pos; if (G.water(p.x, p.z) - p.y > .05) return 'water'; if (this.surface === 'wood' || this.surface === 'rock') return this.surface; const g = G.world.ground(p.x, p.z, p.y, G.world.slope(p.x, p.z)); return g.rock > .45 ? 'rock' : g.jungle > .4 ? 'grass' : 'sand'; }
  inBoat(dt, I) { const b = this.boat, s = b.seat(); this.pos.copy(s.pos); this.vel.copy(b.vel); this.state = 'boat'; this.grounded = true; this.stam = Math.min(100, this.stam + dt * 6 * (b.effort > .7 ? 0 : 1)); const d = b.yaw - (this.boatYaw ?? b.yaw); this.boatYaw = b.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)); this.body = b.yaw + Math.PI; }
  hurt(n, why) { if (this.dead) return; this.hp -= n; this.hurtAt = this.G.t; this.shake = Math.max(this.shake, Math.min(.5, n * .02)); this.G.bus.emit('hurt', n, why); if (this.hp <= 0) { this.hp = 0; this.dead = true; this.G.bus.emit('blackout', why); } }
  setView(m) { this.view = m; this.G.settings.view = m; this.G.bus.emit('view', m); }
  camera(dt, I) {
    const G = this.G, cam = G.R.camera, p = this.pos, third = this.view === 'third'; const eye = this.boat ? 1.0 : this.state === 'swim' ? SWIM_EYE : EYE; this.eye = damp(this.eye, eye, 7, dt); this.kick = damp(this.kick, 0, 9, dt); this.shake = damp(this.shake, 0, 5, dt); this.bobK = damp(this.bobK, this.grounded && !this.boat && this.speed > .6 ? sat(this.speed / 5) : 0, 7, dt); this.bob += dt * (4.4 + this.speed * 1.25); const amp = this.bobK * (G.settings.bob ?? 1); const f = this.forward(); const sx = Math.cos(this.bob) * .018 * amp, sy = -Math.abs(Math.sin(this.bob)) * .035 * amp;
    v.set(p.x, p.y + this.eye - this.kick + sy, p.z); if (this.boat) { const s = this.boat.seat(); v.copy(s.pos).addScaledVector(s.up, 1.0); } this.tp = damp(this.tp, third ? 1 : 0, 9, dt); if (this.tp < .02 && !third) this.tp = 0;
    const roll = (this.boat ? this.boat.roll * .35 * (G.settings.sway ?? 1) : 0) + (this.state === 'swim' ? Math.sin(G.t * .8) * .012 * (G.settings.sway ?? 1) : 0) + (Math.random() - .5) * this.shake * .06; e.set(this.pitch + (Math.random() - .5) * this.shake * .05, this.yaw, roll, 'YXZ'); cam.quaternion.setFromEuler(e);
    if (this.tp > 0) {
      const pv = w.set(p.x, p.y + (this.state === 'swim' ? SWIM_EYE + .12 : 1.5) - this.kick, p.z); if (this.boat) pv.copy(this.boat.seat().pos).add(v.clone().set(0, 1.35, 0)); const D = this.boat ? this.dist * 1.55 + .8 : this.dist, rt = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), off = this.boat ? 0 : this.shoulder * Math.min(1, D / 3); pv.addScaledVector(rt, off * this.tp); const back = f.clone().negate(); const hit = this.boat ? Math.min(D, G.collide.ray(pv, back, D, .25)) : G.collide.ray(pv, back, D, .18); this.cd = hit < (this.cd ?? D) ? hit : damp(this.cd ?? D, hit, 5, dt); const t = pv.clone().addScaledVector(back, this.cd * this.tp);
      const wl = G.water(t.x, t.z); if (!this.headUnder) t.y = Math.max(t.y, wl + .28); else if (this.depth > .25) t.y = Math.min(t.y, wl - .22); v.lerp(t, this.tp >= .98 ? 1 : smooth(0, 1, this.tp)); }
    else v.x += Math.cos(this.yaw) * sx, v.z -= Math.sin(this.yaw) * sx;
    cam.position.copy(v); const fov = (G.settings.fov || 68) + this.effort * 4 * (this.boat ? 0 : 1) + (G.fishing?.zoom || 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = damp(cam.fov, fov, 6, dt); cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); this.camPos.copy(v);
  }
  animate(dt) {
    const c = this.char; if (!c) return; const G = this.G, third = this.tp > .35; c.root.visible = third || !!this.boat || this.state !== 'swim' || this.headUnder || G.held?.model != null; c.hidden = this.tp < .5; c.lod(this.camPos.distanceTo(this.pos) > 9 ? 1 : 0); c.soak.value = this.wet; const s = this.speed, r = c.root;
    this.swimK = damp(this.swimK, this.state === 'swim' ? 1 : 0, 6, dt);
    if (this.boat) { const t = this.boat.seat(); r.position.copy(t.pos).addScaledVector(t.up, -.47); r.quaternion.copy(this.boat.quat); c.play(this.boat.oars ? 'sit' : 'sit', .3); }
    else { e.set(0, this.body + Math.PI, 0, 'YXZ'); r.quaternion.setFromEuler(e); r.position.copy(this.pos); if (this.view === 'first' && this.tp < .1) { const b = this.state === 'swim' ? .05 : .13; r.position.x += Math.sin(this.body) * b; r.position.z += Math.cos(this.body) * b; }
      if (this.state === 'swim') { const go = s > .55 || Math.abs(this.vel.y) > .8; c.play(go ? 'swim' : 'tread', .35, go ? .8 + s * .22 : 1); this.tilt = damp(this.tilt, go ? clamp(this.swimPitch || 0, -1.2, 1.2) : 0, 4, dt); const lift = go ? G.SWIM_LIFT ?? 0 : 0; r.position.y += lift; if (Math.abs(this.tilt) > .02) { v.set(0, .95, 0); r.position.y += v.y; q.setFromAxisAngle(w.set(1, 0, 0), -this.tilt); r.quaternion.multiply(q); v.applyQuaternion(r.quaternion); r.position.sub(v); } }
      else if (!this.grounded && this.air > .16) c.play('jump_loop', .18); else if (s < .25) c.play(this.idleClip || 'idle', .25); else if (s < 2.5) c.play(G.held?.carry ? 'carry_walk' : 'walk', .22, s / 1.45); else if (s < 4.7) c.play('jog', .22, s / 3.3); else c.play('sprint', .2, s / 5.6); }
    c.look.on = this.tp > .5 && !this.boat; if (c.look.on) { let d = this.yaw - this.body; d = Math.atan2(Math.sin(d), Math.cos(d)); c.look.yaw = Math.abs(d) > 2.2 ? 0 : damp(c.look.yaw, d, 8, dt); c.look.pitch = damp(c.look.pitch, -this.pitch * .8, 8, dt); } c.update(dt); r.updateMatrixWorld(true);
    if (this.boat?.oars && !this.boat.motor) this.boat.gripOars(c, this); G.held?.pose?.(c, this, dt);
  }
}
