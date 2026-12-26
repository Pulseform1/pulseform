// The diver: walking inside the boat, dropping through the pool, swimming with a tank of air, and steering the boat. First and third person.
import * as THREE from 'three';
import { clamp, damp, sat, smooth, lerp } from '../../shared/rng.js'; import { POOL } from '../boat/lantern.js';
const v = new THREE.Vector3(), w = new THREE.Vector3(), u = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), RAD = .34;
const EYE = 1.62;
export class Player {
  constructor(G) {
    this.G = G; this.pos = new THREE.Vector3(); this.lp = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.body = 0; this.state = 'deck'; this.view = G.settings.view || 'first'; this.tp = 0; this.dist = 3.1; this.cd = 3; this.air = 1; this.breath = 1; this.hp = 100; this.camPos = new THREE.Vector3(); this.lock = 0; this.shake = 0; this.bob = 0; this.bobK = 0; this.stride = 0; this.effort = 0; this.eye = EYE; this.lag = new THREE.Vector2(); this.kickT = 0; this.tilt = 0; this.fwd = new THREE.Vector3(0, 0, 1); this.squeeze = 0; this.zoom = 1; this.fovK = 1; this.still = 1; this.breathT = 0; this.depth = 0; this.walk = 0; }
  // aboard: anywhere inside the boat, in the dry
  get aboard() { return this.state !== 'swim' && !(this.state === 'climb' && this.seq?.out && this.seq.t < this.seq.wet); }
  get speed() { return this.vel.length(); }
  setBody(c) { this.char?.root.removeFromParent(); this.char = c; this.G.R.scene.add(c.root); c.play('idle', 0); }
  forward(out = this.fwd) { const c = Math.cos(this.pitch); out.set(Math.sin(this.yaw) * c, Math.sin(this.pitch), Math.cos(this.yaw) * c); return this.state === 'swim' ? out : out.applyQuaternion(this.G.sub.quat); }
  // yaw: 0 looks along +Z. Aboard it is measured in the boat's frame, outside in the world's
  putDeck(x, z, yaw = 0) { this.lp.set(x, 0, z); this.vel.set(0, 0, 0); this.yaw = this.body = yaw; this.pitch = 0; this.state = 'deck'; this.seq = null; this.G.sub.world(this.lp, this.pos); this.eye = EYE; this.camOnce = true; }
  putSwim(x, y, z, yaw = 0, pitch = 0) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = this.body = yaw; this.pitch = pitch; this.state = 'swim'; this.seq = null; this.camOnce = true; }
  update(dt) {
    const G = this.G, I = G.input, st = G.stats(), [lx, ly] = I.look(dt), k = 1 / Math.pow(this.zoom, .85); if (!this.dead && this.lock < 2) { this.yaw -= lx * k; this.pitch = clamp(this.pitch - ly * k, -1.5, 1.5); if (this.state === 'helm') this.yaw = clamp(this.yaw, -2.2, 2.2); } this.lag.x = damp(this.lag.x, clamp(lx / Math.max(dt, .004) * .02, -.09, .09), 7, dt); this.lag.y = damp(this.lag.y, clamp(ly / Math.max(dt, .004) * .02, -.07, .07), 7, dt);
    if (I.hit('view') && I.enabled && !G.photo.up) this.setView(this.view === 'first' ? 'third' : 'first'); if (I.wheel && this.view === 'third' && !G.photo.up && this.state !== 'deck') this.dist = clamp(this.dist + I.wheel * .35, 1.8, 7);
    const was = this.state; if (this.state === 'deck') this.deck(dt, I); else if (this.state === 'helm') this.helm(dt, I); else if (this.state === 'climb') this.script(dt); else this.swim(dt, I, st); if (this.state !== was) this.changed = true;
    this.camera(dt); this.breathe(dt, st); this.depth = Math.max(0, -this.camPos.y); this.animate(dt);
  }
  // ---- aboard
  deck(dt, I) {
    const G = this.G, p = this.lp, S = G.sub, free = !this.lock && !this.dead; let [mx, mz] = free ? I.move() : [0, 0]; const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), run = I.is('sprint') && free, sp = run ? 3.3 : 2.05; v.set((sy * -mz - cy * mx) * sp, 0, (cy * -mz + sy * mx) * sp); const k = 1 - Math.exp(-dt * 12); this.vel.x += (v.x - this.vel.x) * k; this.vel.z += (v.z - this.vel.z) * k; this.vel.y = this.fall ? this.vel.y - 9.8 * dt : 0; p.addScaledVector(this.vel, dt);
    const r = S.in.person(p, .26, 1.72, this.vel.y), over = Math.abs(p.x) < POOL.x && Math.abs(p.z) < POOL.z; this.fall = !r.ground && p.y > -9 && (over || p.y > .02); if (!over) { p.x = clamp(p.x, -1.62, 1.62); p.z = clamp(p.z, -6.2, 8.1); if (p.y < .02 && !this.fall) p.y = 0; } if (r.ground) this.fall = false; if (p.y < -.55) { G.sub.world(v.set(clamp(p.x, -.4, .4), -1.55, clamp(p.z, -.5, .9)), this.pos); return this.enter(.55); }
    this.sp = Math.hypot(this.vel.x, this.vel.z); if (r.ground && this.sp > .4) { this.stride += this.sp * dt; if (this.stride > (this.sp > 2.6 ? 1.15 : .74)) { this.stride = 0; G.bus.emit('step', 'metal', this.sp); } } S.world(p, this.pos);
    if (this.view === 'first' || true) this.body = this.yaw; this.effort = 0; this.still = 1;
  }
  // the seat behind the yoke
  helm(dt) { const G = this.G, S = G.sub, s = S.at.seat?.p || v.set(0, .5, 7.32); this.lp.set(s.x, 0, s.z); S.world(this.lp, this.pos); this.vel.copy(S.vel); this.sp = 0; this.body = 0; }
  sit() { const G = this.G; if (G.held) G.held.stow(); this.state = 'helm'; this.yaw = 0; this.pitch = -.04; G.sub.pilot = true; G.bus.emit('helm', true); }
  stand() { const G = this.G; this.state = 'deck'; G.sub.pilot = false; this.lp.set(-.55, 0, 6.75); this.lp.x = -.48; this.yaw = this.body = Math.PI * .98; this.pitch = 0; G.bus.emit('helm', false); }
  // ---- through the pool
  drop() { const a = this.lp.clone(); this.state = 'climb'; this.seq = { t: 0, dur: 1.15, wet: .62, out: false, a, b: new THREE.Vector3(0, -1.9, .15), y0: this.yaw }; this.char?.shot('jump_start', { speed: 1.6, fade: .1 }); }
  climb() { if (this.state !== 'swim') return; const G = this.G; this.state = 'climb'; const y = this.yaw - G.sub.yaw; this.seq = { t: 0, dur: 1.9, wet: .45, out: true, a: G.sub.local(this.pos).add(v.set(0, -1.2, 0)).clone(), b: new THREE.Vector3(0, 0, -1.78), y0: Math.atan2(Math.sin(y), Math.cos(y)) }; this.char?.shot('climb_out', { speed: 1.1, fade: .15 }); G.bus.emit('climb'); G.photo.lower(); }
  script(dt) {
    const s = this.seq, G = this.G, S = G.sub; s.t += dt; const t = Math.min(1, s.t / s.dur), over = s.out ? t < .72 : t > .28; if (s.out) { const k = smooth(0, .3, t), up = smooth(.12, .74, t), f = smooth(.62, 1, t); this.lp.set(lerp(s.a.x, 0, k), lerp(s.a.y, .28 * (1 - f), up), lerp(lerp(s.a.z, -.75, k), s.b.z, f)); this.yaw = lerp(s.y0, Math.PI, smooth(0, .5, t)); this.pitch = damp(this.pitch, .05, 3, dt); } else { const k = smooth(0, .34, t), f = Math.max(0, t - .3) / .7; this.lp.set(lerp(s.a.x, s.b.x, k), .22 * Math.sin(k * 3.14) - f * f * 1.95, lerp(s.a.z, s.b.z, k)); }
    S.world(this.lp, this.pos); this.body = this.yaw; const wet = this.lp.y < POOL.y - .3; if (!s.out && wet && !s.splash) { s.splash = true; G.bus.emit('splash', 1); G.fx.burst(this.pos, 40); } if (s.out && !wet && !s.splash) { s.splash = true; G.bus.emit('emerge'); }
    if (t >= 1) { this.seq = null; if (s.out) { this.state = 'deck'; this.vel.set(0, 0, 0); this.lp.y = 0; G.bus.emit('aboard'); } else { this.pos.y += 1.15; this.enter(0); } }
  }
  enter(k) { const G = this.G; this.state = 'swim'; this.yaw = this.body = this.yaw + G.sub.yaw; this.vel.set(0, -1.1 - k, 0).add(G.sub.vel); if (k) { G.bus.emit('splash', k); G.fx.burst(this.pos, 30); } this.eyeS = .5; G.state.stats.dives++; G.bus.emit('dive'); }
  // ---- outside
  swim(dt, I, st) {
    const G = this.G, p = this.pos, V = this.vel, free = !this.lock && !this.dead; let [mx, mz] = free ? I.move() : [0, 0]; const up = free && I.is('up'), dn = free && I.is('down'), aim = G.photo.up, sprint = free && I.is('sprint') && (mx || mz || up || dn) && !aim, scoot = sprint && st.scooter; this.scoot = damp(this.scoot || 0, scoot ? 1 : 0, 4, dt); this.effort = damp(this.effort, sprint ? (scoot ? .35 : 1) : (mx || mz) ? .35 : 0, 2.5, dt);
    const sp = (aim ? 1.3 : 2.5) * st.swim * (scoot ? 2.9 : sprint ? 1.6 : 1), sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), cp = Math.cos(this.pitch), f = -mz; v.set((sy * cp * f - cy * mx) * sp, Math.sin(this.pitch) * f * sp + ((up ? 1 : 0) - (dn ? 1 : 0)) * sp * .72, (cy * cp * f + sy * mx) * sp); const l = v.length(); if (l > sp) v.multiplyScalar(sp / l);
    // the sea moves too: a slow drift everywhere, a hard shove near the ceiling and at the edge of the known world
    const F = G.flow; v.x += F.x * .16; v.z += F.z * .16; if (p.y > -4.2) { const k = smooth(-4.2, -1.2, p.y); v.y -= k * 5; if (k > .5 && !(this.toldUp > G.clock)) { this.toldUp = G.clock + 25; G.bus.emit('ceiling'); } } const out = G.world.outside(p.x, p.z); if (out > 0) { w.set(330 - p.x, 0, 20 - p.z).normalize(); v.addScaledVector(w, Math.min(8, out * 700)); if (!(this.toldOut > G.clock)) { this.toldOut = G.clock + 25; G.bus.emit('edge'); } }
    const k = 1 - Math.exp(-dt * (l > .1 ? 2.3 : 1.5)); V.x += (v.x - V.x) * k; V.y += (v.y - V.y) * k; V.z += (v.z - V.z) * k; const old = u.copy(p); p.addScaledVector(V, dt); this.collide(p, V); G.state.stats.swum += old.distanceTo(p); this.still = damp(this.still, 1 - sat(V.length() / 2.4 + Math.abs(this.lag.x) * 6 + Math.abs(this.lag.y) * 6), 5, dt);
    this.kickT += dt * (.35 + V.length() * .42); if (this.kickT > 1) { this.kickT -= 1; if (l > .4) G.bus.emit('stroke', this.effort); } this.sp = V.length();
    // back through the floor: swim up into the shaft and the ladder does the rest
    const L = G.sub.local(p, w); this.under = Math.abs(L.x) < 1.5 && Math.abs(L.z) < 1.9 && L.y < -.5 && L.y > -3.6; if (Math.abs(L.x) < POOL.x + .1 && Math.abs(L.z) < POOL.z + .1 && L.y > -1.35 && L.y < .4 && (V.y > .25 || up || L.y > -.8) && free) this.climb();
    if (this.view === 'first' || aim) this.body = this.yaw; else if (this.sp > .3) { const t = Math.atan2(V.x, V.z); let d = t - this.body; d = Math.atan2(Math.sin(d), Math.cos(d)); this.body += d * (1 - Math.exp(-dt * 5)); }
  }
  collide(p, V) {
    const G = this.G, W = G.world, h = W.height(p.x, p.z) + RAD; if (p.y < h) { const N = W.normal(p.x, p.z, .5, this.nn ||= [0, 1, 0]), d = h - p.y; if (N[1] > .5) p.y = h; else { p.x += N[0] * d * N[1] * 1.6; p.z += N[2] * d * N[1] * 1.6; p.y += d * .25; } const c = V.x * N[0] + V.y * N[1] + V.z * N[2]; if (c < 0) { V.x -= N[0] * c; V.y -= N[1] * c; V.z -= N[2] * c; if (c < -1.4) G.fx.silt(p.x, h - RAD, p.z, 5); } }
    G.flora.solids(p.x, p.z, RAD, (x, y, z, R, H, kind) => { const cy = clamp(p.y, y, y + H), dx = p.x - x, dy = p.y - cy, dz = p.z - z, d = Math.hypot(dx, dy, dz), m = R * (/crag|landrock/.test(kind) ? .82 : .8) + RAD; if (d < m && d > 1e-3) { const g = (m - d) / d; p.x += dx * g; p.y += dy * g; p.z += dz * g; } });
    for (const o of G.collide.near(p.x, p.z, RAD)) { const d = G.collide.ball(o, p.x, p.y, p.z, RAD, n); if (d > 0) { p.addScaledVector(n, d); const c = V.dot(n); if (c < 0) V.addScaledVector(n, -c); } }
    const S = G.sub, L = S.local(p, w); if (Math.abs(L.x) < 4 && Math.abs(L.z) < 11 && L.y > -4 && L.y < 7) { let hit = false; for (const o of S.out.near(L.x, L.z, RAD)) { const d = S.out.ball(o, L.x, L.y, L.z, RAD, n); if (d > 0) { L.addScaledVector(n, d); hit = true; q.copy(S.quat); v.copy(n).applyQuaternion(q); const c = V.dot(v); if (c < 0) V.addScaledVector(v, -c); } } if (hit) S.world(L, p); }
  }
  // ---- air, pressure
  breathe(dt, st) {
    const G = this.G; if (this.aboard) { if (this.air < 1) { const a = this.air; this.air = Math.min(1, this.air + dt / 5); if (!this.filling && a < .97) { this.filling = true; G.bus.emit('filling'); } if (this.air === 1 && this.filling) { this.filling = false; G.bus.emit('filled'); } } this.breath = 1; this.squeeze = damp(this.squeeze, 0, 3, dt); this.hp = Math.min(100, this.hp + dt * 12); this.warn = 0; return; }
    if (this.dead || G.demo) return; const D = this.depth, over = Math.max(0, D - st.suit), use = (.6 + D / 50) * (.75 + this.effort * .9) * (1 + over * .05); this.use = use; if (this.air > 0) { this.air = Math.max(0, this.air - dt * use / st.air); if (this.air === 0) G.bus.emit('airout'); } else { this.breath = Math.max(0, this.breath - dt / st.breath * (1 + this.effort * .5)); if (this.breath === 0) this.blackout('air'); }
    const left = this.air * st.air / Math.max(.3, use), lv = this.air === 0 ? 3 : left < 25 || this.air < .08 ? 2 : left < 60 || this.air < .25 ? 1 : 0; if (lv > (this.warn || 0)) G.bus.emit('lowair', lv); this.warn = lv; this.left = left;
    // breathing out: bubbles, and the sound of the regulator
    this.breathT += dt * (this.effort > .6 ? 1.5 : 1); const cyc = 4.4; if (this.breathT > cyc) { this.breathT -= cyc; this.inn = false; if (this.air > 0) G.bus.emit('breath', 'out', this.effort); this.bub = 1.1; } else if (this.breathT > cyc * .62 && !this.inn) { this.inn = true; if (this.air > 0) G.bus.emit('breath', 'in', this.effort); } if (this.bub > 0 && this.air > 0) { this.bub -= dt; this.bubA = (this.bubA || 0) + dt * 16; while (this.bubA > 1) { this.bubA -= 1; this.forward(v); w.copy(this.camPos).addScaledVector(v, this.tp > .5 ? -this.cd + .25 : .16); w.y -= .16; G.fx.bubble(w.x + (Math.random() - .5) * .16, w.y, w.z + (Math.random() - .5) * .16, .010 + Math.random() * .022); } }
    const want = over > 0 ? sat(.25 + over / 25) : 0; this.squeeze = damp(this.squeeze, want, 1.5, dt); if (over > 0) { if (!(this.toldDeep > G.clock)) { this.toldDeep = G.clock + 12; G.bus.emit('toodeep', st.suit); } if (over > 8) { this.hp -= dt * (over - 8) * .55; if (this.hp <= 0) this.blackout('depth'); } } else this.hp = Math.min(100, this.hp + dt * 3);
  }
  blackout(why) { if (this.dead) return; this.dead = true; this.G.state.stats.blackouts++; this.G.bus.emit('blackout', why); }
  setView(m) { this.view = m; this.G.settings.view = m; this.G.bus.emit('view', m); }
  // ---- eyes
  camera(dt) {
    const G = this.G, cam = G.R.camera, S = G.sub, aim = G.photo.up, swim = this.state === 'swim', helm = this.state === 'helm', third = this.view === 'third' && !aim && (swim || helm); this.tp = this.camOnce ? (third ? 1 : 0) : damp(this.tp, third ? 1 : 0, 8, dt); if (this.tp < .02 && !third) this.tp = 0; this.shake = damp(this.shake, 0, 4, dt); const sway = G.settings.sway ?? 1;
    this.bobK = damp(this.bobK, this.state === 'deck' && this.sp > .4 ? sat(this.sp / 3) : 0, 7, dt); this.bob += dt * (3.6 + (this.sp || 0) * 1.7); const rx = (Math.random() - .5) * this.shake * .05, ry = (Math.random() - .5) * this.shake * .05; const f = this.forward();
    if (swim) { const t = G.clock; q.setFromEuler(e.set(this.pitch + ry + Math.sin(t * .7) * .005 * sway, this.yaw + Math.PI + rx, (Math.sin(t * .53) * .012 - this.lag.x * .3) * sway, 'YXZ')); v.copy(this.pos).addScaledVector(f, .10); v.y += .14 + Math.sin(t * .9) * .018 * sway; }
    else { this.eye = damp(this.eye, helm ? 1.30 : EYE, 7, dt); const bobY = -Math.abs(Math.sin(this.bob)) * .028 * this.bobK * (G.settings.bob ?? 1); if (helm) w.copy(S.at.eye_helm?.p || w.set(0, 1.3, 7.48)); else w.set(this.lp.x, this.lp.y + this.eye + bobY, this.lp.z); S.world(w, v); q.copy(S.quat).multiply(q2.setFromEuler(e.set(this.pitch + ry, this.yaw + Math.PI + rx, 0, 'YXZ'))); }
    if (this.tp > 0) { const D = helm ? 17 + this.dist * 2 : this.dist; w.copy(helm ? S.pos : this.pos); w.y += helm ? 2.2 : .42; u.copy(f).negate(); if (swim) w.add(n.set(-Math.cos(this.yaw), 0, Math.sin(this.yaw)).multiplyScalar(.42)); const hit = Math.min(D, this.ray(w, u, D)); this.cd = hit < this.cd ? hit : damp(this.cd, hit, 4, dt); if (this.camOnce) this.cd = hit; w.addScaledVector(u, this.cd); w.y = Math.max(w.y, G.world.height(w.x, w.z) + .3); w.y = Math.min(w.y, -.6); v.lerp(w, this.tp > .98 ? 1 : smooth(0, 1, this.tp)); }
    this.camOnce = false; cam.position.copy(v); cam.quaternion.copy(q); this.camPos.copy(v); const base = G.settings.fov || 68, z = this.zoom, fov = 2 * Math.atan(Math.tan(base * Math.PI / 360) / z) * 180 / Math.PI + (this.effort > .8 && !aim ? 5 : 0) + this.scoot * 7 || base; const nf = this.fovOnce ? fov : damp(cam.fov, fov, aim ? 14 : 5, dt); if (Math.abs(nf - cam.fov) > .02) { cam.fov = nf; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    const L = S.local(v, w); G.camIn = S.dry(L); G.camL = L.clone();
  }
  // how far one can see from a towards d before something solid is in the way
  ray(a, d, max, r = .2) { const G = this.G; let t = G.collide.ray(a, d, max, r); const S = G.sub; if (this.state === 'helm') return t; for (let s = .3; s < t; s += .2) { const L = S.local(n.copy(a).addScaledVector(d, s), n); if (Math.abs(L.x) < 3 && Math.abs(L.z) < 10 && L.y > -3 && L.y < 6) { const m = new THREE.Vector3(); for (const o of S.out.near(L.x, L.z, r)) if (S.out.ball(o, L.x, L.y, L.z, r, m) > 0) return Math.max(.2, s - .2); } } return t; }
  // ---- body
  animate(dt) {
    const c = this.char; if (!c) return; const G = this.G, S = G.sub, third = this.tp > .35, swim = this.state === 'swim', r = c.root, H = G.held, s = this.sp || 0; c.inside(this.aboard ? 1 : 0); c.root.visible = !this.hideBody && !(G.photo.up && !third) && (third || this.state !== 'climb'); c.hidden = this.tp < .5; c.fp.value = this.tp < .5 ? 1 : 0; c.lod(this.camPos.distanceTo(this.pos) > 8 || G.R.q.lamps < 3 ? 1 : 0); c.dress(swim || this.state === 'climb', this.tp > .5 && swim, swim && G.state.gear.fins > 0 || swim);
    if (this.state === 'helm') { S.world(v.set(0, 0, 7.05), r.position); r.quaternion.copy(S.quat); c.play('drive', .25); }
    else if (!swim) { r.position.copy(this.pos); r.quaternion.copy(S.quat).multiply(q2.setFromEuler(e.set(0, this.body, 0, 'YXZ'))); if (s < .25) c.play('idle', .25); else if (s < 2.5) c.play('walk', .2, s / 1.45); else c.play('jog', .2, s / 3.1); }
    else { const go = s > .45, aim = H?.camUp; c.play(this.scoot > .4 && c.act.dive_scoot ? 'dive_scoot' : aim ? (go ? 'dive_cam_kick' : 'dive_cam') : go ? 'dive_kick' : 'dive_hover', .4, go && this.scoot < .4 ? .55 + s * .24 : 1); const pt = this.view === 'first' || G.photo.up ? this.pitch : go ? Math.asin(clamp(this.vel.y / Math.max(.2, s), -1, 1)) : 0; this.tilt = damp(this.tilt, clamp(pt, -1.35, 1.35), 4, dt); q.setFromEuler(e.set(-this.tilt, this.body, clamp(-this.lag.x * 1.5, -.3, .3), 'YXZ')); r.quaternion.copy(q); r.position.copy(this.pos); if (c.act.dive_kick) { v.set(0, 0, 0); } else { v.set(0, -.95, 0).applyQuaternion(q); r.position.add(v); } }
    c.look.on = false; c.update(dt); if (this.tp < .5) { const f = this.fwd, k = swim ? .19 : .13; w.copy(f).multiplyScalar(-k); if (swim) w.y -= .07; else { w.y = 0; } c.wear(this.camPos, w, !swim); } else r.updateMatrixWorld(true); H?.pose(c, this, dt);
  }
}
