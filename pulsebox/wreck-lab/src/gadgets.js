// The equipment engine: turns item data (data/items.js) into things in the lab.
// Each switched-on item is a "runtime" with optional env(e) (changes to the lab's rules), update(dt) and dispose().
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { GROUP, ROOM, TANK, mat as wmat } from './world.js';
import { buildModel, M, addMesh as add, RoundedBoxGeometry } from './models.js';
import { Bolt } from './bolt.js';
import { ITEM, CATEGORIES } from './data/items.js';
import { SKINS, HATS } from './data/cosmetics.js';

const V = (x, y, z) => new CANNON.Vec3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const FLOOR_SLOTS = [-3.4, -5.6, 2.4, -1.6, -6.8, 1.0];
const WALL_SLOTS = [[-7.35, 2.6, -1], [-7.35, 5.4, 1], [7.35, 5.6, -0.5], [-7.35, 4.0, -2.6], [7.35, 3.2, 3]];

export class Gadgets {
  constructor(game) { this.game = game; this.world = game.world; this.active = new Map(); this.order = []; this.queue = []; this.floorUsed = new Map(); this.wallUsed = new Map(); this.creatures = []; }
  get bolt() { return this.game.bolt; }
  isOn(id) { return this.active.has(id); }
  // tapping an item: props drop in, everything else switches on/off
  use(item) {
    if (item.kind === 'prop') { this.spawnProps(item.p, item.id); return 'spawned'; }
    if (this.active.has(item.id)) { this.off(item.id); return 'off'; }
    if (this.active.size >= this.game.maxActive()) return 'full';
    const rt = this.make(item.kind, item.p, item.id); rt.item = item; this.active.set(item.id, rt); this.order.push(item.id); return 'on';
  }
  off(id) { const rt = this.active.get(id); if (!rt) return; rt.dispose && rt.dispose(); this.active.delete(id); this.order = this.order.filter(x => x !== id); this.freeSlots(id); }
  clear() { for (const id of [...this.active.keys()]) this.off(id); this.world.clearObjects(); for (const c of [...this.creatures]) this.removeCreature(c); }
  // which items count as "present" for the journal: switched on, or props still lying around
  present() { const s = new Set(this.active.keys()); for (const o of this.world.objects) if (o.itemId) s.add(o.itemId); return s; }
  floorSlot(id) { for (const x of FLOOR_SLOTS) if (![...this.floorUsed.values()].includes(x)) { this.floorUsed.set(id + Math.random(), x); this._lastFloor = id; return x; } return rnd(-6, 2); }
  wallSlot(id) { for (const w of WALL_SLOTS) if (![...this.wallUsed.values()].includes(w)) { this.wallUsed.set(id + Math.random(), w); return w; } return pick(WALL_SLOTS); }
  freeSlots(id) { for (const m of [this.floorUsed, this.wallUsed]) for (const k of [...m.keys()]) if (k.startsWith(id)) m.delete(k); }

  // ---------- props ----------
  makeBody(p, pos, group = GROUP.PROP) {
    const S = p.size, h = Array.isArray(S) ? S : [S, S, S], w = this.world;
    const b = new CANNON.Body({ mass: p.mass ?? 0.5, material: w.material(p.fric ?? 0.4, Math.min(0.98, p.rest ?? 0.3)), collisionFilterGroup: group, collisionFilterMask: GROUP.WORLD | GROUP.BOLT | GROUP.PROP | GROUP.CREATURE, linearDamping: 0.02, angularDamping: 0.05 });
    if (p.shape === 'sphere') b.addShape(new CANNON.Sphere(S));
    else if (p.shape === 'cyl') b.addShape(new CANNON.Cylinder(S, S, (p.len || S) * 2, 14));
    else b.addShape(new CANNON.Box(V(h[0], h[1], h[2])));
    b.position.set(...pos); return b;
  }
  spawnProp(p, pos, itemId, extra = {}) {
    const body = this.makeBody(p, pos), mesh = buildModel(p);
    const o = this.world.addObject({ body, mesh, itemId, p, buoy: p.buoy || 0, life: p.life ?? extra.life, keep: !p.life && !extra.life, ...extra });
    body.userData = { obj: o };
    body.addEventListener('collide', e => this.onPropHit(o, e));
    this.game.stat('spawned', 1);
    return o;
  }
  spawnProps(p, itemId) {
    const n = p.count || 1, bx = this.bolt.torso.position.x;
    if (p.pins) { const x0 = THREE.MathUtils.clamp(bx + 3, -5, 2.5); [[0, 0], [1, -0.35], [1, 0.35], [2, -0.7], [2, 0], [2, 0.7]].slice(0, n).forEach(([r, z]) => this.spawnProp(p, [x0 + r * 0.55, p.len + 0.05, z], itemId)); this.game.sfx(itemId); return; }
    for (let i = 0; i < n; i++) {
      const x = THREE.MathUtils.clamp(bx + rnd(-2.5, 2.5), -7, 3.2), y = p.drop ? rnd(6.5, 8.5) : rnd(4, 6.5);
      const o = this.spawnProp(p, [x, y + i * 0.3, rnd(-1.5, 1.5)], itemId);
      if (p.roll) { o.body.position.set(-6.5, p.size + 0.05, rnd(-1, 1)); o.body.quaternion.setFromEuler(Math.PI / 2, 0, 0); o.body.velocity.set(p.roll, 0, 0); o.body.angularVelocity.set(0, 0, -p.roll / p.size); }
      else o.body.angularVelocity.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3));
    }
    this.game.sfx(itemId);
  }
  onPropHit(o, e) {
    const v = Math.abs(e.contact.getImpactVelocityAlongNormal()), other = e.body, isBolt = other.userData && other.userData.bolt === this.bolt;
    if (v > 2 && o.p.squeak) this.game.audio.play('squeak', { vol: Math.min(1, v / 8) });
    if (v > 3 && !o.p.squeak) this.game.audio.play(o.p.rest > 0.7 ? 'boing' : 'thud', { vol: Math.min(1, v / 12), pitch: 1.4 - Math.min(0.8, o.body.mass) });
    if (isBolt && v > 2.5) this.queue.push(() => this.game.reward(o.itemId, Math.min(8, v * 0.6), o.body.position, 'hit'));
    if (o.p.pops && (isBolt || v > 1.5)) this.queue.push(() => { this.world.burst(o.body.position.x, o.body.position.y, o.body.position.z, ['#ffffff', '#bdf4ff'], 6, { speed: 2, size: 0.06, ball: true }); this.game.audio.play('pop', { vol: 0.4, pitch: 1.6 }); this.world.removeObject(o); });
    if (o.p.burstOn && v > 1) this.queue.push(() => this.splat(o));
    if (o.p.paint && isBolt) this.queue.push(() => { this.bolt.setMood('surprised', 0.5); this.world.burst(o.body.position.x, o.body.position.y, o.body.position.z, [o.p.colors[0], '#ffffff'], 10, { speed: 3, size: 0.08 }); this.world.removeObject(o); });
  }
  splat(o) {
    if (!this.world.objects.includes(o)) return; const p = o.body.position, c = o.p.burstOn === 'water' ? ['#3ec7ff', '#bdf4ff', '#ffffff'] : ['#ffffff', '#e8f6ff'];
    this.world.burst(p.x, p.y, p.z, c, 18, { speed: 4, size: 0.1, ball: true }); this.game.audio.play('splash', { vol: 0.5 }); this.world.removeObject(o);
  }

  // ---------- runtimes ----------
  make(kind, p, id) {
    switch (kind) {
      case 'field': return this.field(p, id);
      case 'weather': return this.weather(p, id);
      case 'launcher': return this.launcher(p, id);
      case 'fixture': return this.fixture(p, id);
      case 'liquid': return this.liquid(p, id);
      case 'creature': return this.creature(p, id);
      case 'theme': return this.theme(p, id);
      case 'prop': { const before = new Set(this.world.objects); this.spawnProps(p, id); const mine = this.world.objects.filter(o => !before.has(o)); mine.forEach(o => o.keep = true); return { dispose: () => mine.forEach(o => this.world.removeObject(o)) }; }
      case 'combo': { const parts = p.parts.map((q, i) => this.make(q.kind, q.p, id + '#' + i)); return { parts, env: e => { parts.forEach(r => r.env && r.env(e)); if (p.coinMult) e.coinMult *= p.coinMult; }, update: dt => parts.forEach(r => r.update && r.update(dt)), dispose: () => { parts.forEach(r => r.dispose && r.dispose()); this.freeSlots(id); } }; }
    }
    return {};
  }
  field(p, id) {
    const r = { t: 0 };
    if (p.gravityFlip) { const list = [[0, -9.8, 0], [0, 9.8, 0], [9.8, -1, 0], [-9.8, -1, 0], [0, -2, 0]]; r.g = list[0]; r.update = dt => { r.t += dt; if (r.t > p.gravityFlip) { r.t = 0; r.g = pick(list.filter(x => x !== r.g)); this.game.audio.play('warp'); } }; }
    if (p.holograms) { r.holos = []; for (let i = 0; i < p.holograms; i++) { const grp = new THREE.Group(); this.world.scene.add(grp); r.holos.push(grp); } r.update = dt => this.updateHolos(r.holos); r.dispose = () => r.holos.forEach(h => this.world.scene.remove(h)); }
    if (p.mystery) { const saved = { ...this.bolt.look }; this.bolt.setLook({ ...saved, skin: pick(SKINS).id, hat: pick(HATS).id }); r.update = dt => { r.t += dt; if (r.t > 4) { r.t = 0; this.bolt.setLook({ ...this.bolt.look, skin: pick(SKINS).id, hat: pick(HATS).id }); this.game.audio.play('sparkle'); const tp = this.bolt.torso.position; this.world.burst(tp.x, tp.y, tp.z, ['#ff4f8b', '#ffe02e', '#3ec7ff'], 20); } }; r.dispose = () => this.bolt.setLook(saved); }
    r.env = e => {
      if (p.gravity) e.gravity = p.gravity; if (r.g) e.gravity = r.g;
      if (p.floorRest != null) e.floorRest = p.floorRest; if (p.floorFric != null) e.floorFric = p.floorFric; if (p.floorColor) e.floorColor = p.floorColor;
      if (p.timeScale) e.timeScale *= p.timeScale; if (p.magCeiling) e.magCeiling = p.magCeiling; if (p.vortex) e.vortex += p.vortex; if (p.boots) e.boots = true;
      if (p.boltScale) e.boltScale = p.boltScale; if (p.colorRay) e.colorRay = true; if (p.dance) e.dance = true; if (p.boltFrost) e.frost = true;
      if (p.attractor) { e.attractor = p.attractor; } if (p.sparks) e.sparks = true;
    };
    return r;
  }
  updateHolos(holos) {
    const b = this.bolt; holos.forEach((h, i) => {
      if (h.children.length !== b.meshes.length) { h.clear(); for (const m of b.meshes) { const kept = []; m.traverse(x => { kept.push([x, x.userData]); x.userData = {}; }); const c = m.clone(true); kept.forEach(([x, u]) => { x.userData = u; }); c.traverse(x => { if (x.isMesh) { x.material = new THREE.MeshBasicMaterial({ color: ['#3ef0ff', '#ff80ff', '#7cff6b'][i % 3], transparent: true, opacity: 0.35, depthWrite: false }); x.castShadow = false; } }); h.add(c); } }
      const off = (i - (holos.length - 1) / 2) * 2.2 + (i >= (holos.length - 1) / 2 ? 2.2 : 0);
      b.meshes.forEach((m, k) => { const c = h.children[k]; c.position.copy(m.position); c.position.x += off; c.position.y += Math.sin(this.world.time * 2 + i) * 0.1; c.quaternion.copy(m.quaternion); });
    });
  }
  weather(p, id) {
    const w = this.world, r = { t: 0, flash: 0 };
    if (p.sound) this.game.audio.loop(p.sound, { vol: 0.12 });
    const rate = { rain: 120, snow: 50, leaves: 10, sand: 90, wind: 25, steam: 14, fog: 6, rainbow: 90, confetti: 60, melt: 40, gold: 45, galaxy: 50 }[p.particles] || 40;
    r.update = dt => {
      r.t += dt; const n = Math.round(rate * dt * (w.qname === 'low' ? 0.5 : 1) + Math.random()), gp = w.physics.gravity;
      for (let i = 0; i < n; i++) {
        const x = rnd(-ROOM.x, ROOM.x), z = rnd(-ROOM.z, ROOM.z), top = ROOM.h - 0.2;
        switch (p.particles) {
          case 'rain': w.particle({ x, y: top, z, vy: -14, life: 0.7, size: 0.04, color: '#9fd8ff', g: 0.4, drag: 0 }); break;
          case 'rainbow': w.particle({ x, y: top, z, vy: -10, life: 0.9, size: 0.06, color: `hsl(${(r.t * 90 + x * 20) % 360},90%,60%)`, g: 0.3, drag: 0 }); break;
          case 'snow': case 'melt': w.particle({ x, y: top, z, vx: 0.5, vy: -1.2, life: 6, size: 0.08, color: '#ffffff', g: 0, drag: 0.2, ball: true }); break;
          case 'leaves': w.particle({ x, y: top, z, vx: rnd(-0.5, 1), vy: -0.8, life: 9, size: 0.14, color: pick(['#e67e22', '#d35400', '#f1c40f', '#a0522d']), g: 0.02, drag: 0.5 }); break;
          case 'sand': w.particle({ x: -ROOM.x, y: rnd(0.2, 6), z, vx: rnd(8, 12), vy: rnd(-0.5, 0.5), life: 1.6, size: 0.05, color: pick(['#e8c08a', '#d4a86a']), g: 0, drag: 0 }); break;
          case 'wind': w.particle({ x: ROOM.x, y: rnd(0.3, 7), z, vx: -16, life: 1, size: 0.05, color: '#ffffff', g: 0, drag: 0 }); break;
          case 'steam': w.particle({ x: rnd(-6, 3), y: 0.2, z, vy: rnd(1, 2), life: 3, size: 0.4, grow: 2, color: '#ffffff', g: 0, drag: 0.3, ball: true }); break;
          case 'fog': w.particle({ x, y: rnd(0.2, 1.5), z, vx: rnd(-0.3, 0.3), life: 5, size: 0.8, grow: 1.5, color: '#e8eef2', g: 0, drag: 0.1, ball: true }); break;
          case 'confetti': case 'gold': w.particle({ x, y: top, z, vx: rnd(-1, 1), vy: -1.5, life: 5, size: 0.1, color: p.particles === 'gold' ? pick(['#ffd23f', '#fff3a6', '#e0a100']) : pick(['#ff4f8b', '#3ec7ff', '#ffe02e', '#7cff6b', '#b46bff']), g: 0.1, drag: 0.5 }); break;
          case 'galaxy': { const a = rnd(0, 7), rr = rnd(1, 6); w.particle({ x: Math.cos(a) * rr, y: rnd(1, 7), z: Math.sin(a) * rr * 0.5, vx: -Math.sin(a) * 2, vz: Math.cos(a) * 1, life: 2, size: 0.07, color: pick(['#a05aff', '#ff80ff', '#80fff0', '#ffffff']), g: 0, drag: 0, ball: true }); break; }
        }
      }
      if (p.thunder) { r.flash -= dt; if (Math.random() < dt * 0.25) { r.flash = 0.25; this.game.audio.play('thunder'); w.shake = Math.max(w.shake, 0.6); if (Math.random() < 0.5) { const tp = this.bolt.torso; tp.velocity.y += 5; w.burst(tp.position.x, tp.position.y + 1, tp.position.z, ['#ffe066', '#ffffff'], 16, { speed: 5, size: 0.06 }); this.bolt.setMood('dizzy', 1.5); this.game.reward(id, 10, tp.position, 'zap'); } } }
      if (p.coinRain && Math.random() < dt * 1.2) this.game.reward(id, 4, this.bolt.head.position, 'gold');
    };
    r.env = e => { if (p.wind) { const gust = p.gust ? 0.6 + Math.sin(r.t * 1.7) * 0.4 : 1; e.wind[0] += p.wind[0] * gust; e.wind[1] += p.wind[1] * gust; e.wind[2] += p.wind[2] * gust; } if (p.vortex) e.vortex += p.vortex; if (p.lift) e.lift += p.lift;
      if (p.dark) e.dark = Math.max(e.dark, p.dark); if (p.thunder && r.flash > 0) e.flash = 1; if (p.fog) e.fog = p.fog; if (p.tint) e.tint = p.tint; if (p.push) e.push = p.push; if (p.particles === 'melt') e.melt = true; };
    r.dispose = () => { if (p.sound) this.game.audio.stopLoop(p.sound); };
    return r;
  }
  // a wall cannon that aims at Bolt and fires
  launcher(p, id) {
    const w = this.world, r = { t: 0.3 }, [x, y, z] = p.drop || p.rain ? [rnd(-5, 2), ROOM.h - 0.4, 0] : this.wallSlot(id), g = new THREE.Group(), side = x < 0 ? 1 : -1;
    if (!p.rain) {
      const c1 = M(ITEM[id]?.p?.proj?.colors?.[0] || '#ff8c1a'), c2 = M('#455a64', { metal: 0.6, rough: 0.35 });
      add(g, new THREE.CylinderGeometry(0.35, 0.35, 0.5, 18), c2, [0, 0, 0], [0, 0, Math.PI / 2]);
      r.barrel = new THREE.Group(); g.add(r.barrel); add(r.barrel, new THREE.CylinderGeometry(0.2, 0.28, 1.1, 16), c1, [0, 0.55, 0]); add(r.barrel, new THREE.TorusGeometry(0.22, 0.05, 8, 16), c2, [0, 1.1, 0], [Math.PI / 2, 0, 0]);
      g.position.set(x, y, z); w.scene.add(g);
    }
    r.update = dt => {
      r.t -= dt; const tp = this.bolt.torso.position, from = new THREE.Vector3(x, y, z), dir = new THREE.Vector3(tp.x - x, tp.y - y, tp.z - z).normalize();
      if (r.barrel) { r.barrel.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); r.barrel.scale.y = 1 - Math.max(0, r.kick || 0) * 0.3; r.kick = (r.kick || 0) - dt * 4; }
      if (r.t > 0) return; r.t = p.rate * rnd(0.8, 1.2); r.kick = 1;
      const muzzle = from.clone().addScaledVector(dir, 1.2);
      if (p.burst) { // particle cannons push Bolt instead of throwing objects
        const cols = p.burst === 'rainbow' ? [`hsl(${(w.time * 200) % 360},90%,60%)`] : ['#ff4f8b', '#3ec7ff', '#ffe02e', '#7cff6b', '#b46bff'];
        for (let i = 0; i < (p.beam ? 3 : 30); i++) w.particle({ x: muzzle.x, y: muzzle.y, z: muzzle.z, vx: dir.x * rnd(8, 14) + rnd(-2, 2), vy: dir.y * rnd(8, 14) + rnd(-2, 2), vz: dir.z * rnd(8, 14) + rnd(-1, 1), life: p.beam ? 0.6 : 1.2, size: p.beam ? 0.12 : 0.1, color: pick(cols), g: 0.2, drag: 1 });
        if (muzzle.distanceTo(tp) < 12) { for (const b of this.bolt.parts) { b.velocity.x += dir.x * p.push * 0.25; b.velocity.y += dir.y * p.push * 0.25 + 0.2; } this.game.reward(id, p.beam ? 0.4 : 4, tp, 'blast'); }
        this.game.sfx(id, { vol: p.beam ? 0.2 : 1 }); return;
      }
      const proj = p.proj;
      const pos = p.rain ? [rnd(-7, 3.4), ROOM.h - 0.3, rnd(-3, 3)] : p.drop ? [x + rnd(-1, 1), y - 0.3, rnd(-1, 1)] : [muzzle.x, muzzle.y, muzzle.z];
      const o = this.spawnProp(proj, pos, id);
      if (!p.drop && !p.rain) { const sp = p.speed * rnd(0.9, 1.1), spr = p.spread || 0.1; o.body.velocity.set(dir.x * sp + rnd(-spr, spr) * 3, dir.y * sp + 2 + rnd(-spr, spr) * 3, dir.z * sp + rnd(-spr, spr) * 2);
        if (proj.shape === 'cyl') o.body.quaternion.setFromVectors(V(0, 1, 0), V(dir.x, dir.y, dir.z)); this.game.sfx(id, { vol: 0.6 }); }
    };
    r.dispose = () => w.scene.remove(g);
    return r;
  }
  liquid(p, id) {
    const w = this.world, r = { t: 0 };
    // only one liquid at a time: switching a new one on turns the old one off
    for (const [oid, rt] of this.active) if (rt.isLiquid) this.off(oid);
    r.isLiquid = true; w.showTank(true); w.liquidMat.color.set(p.color); w.liquidMat.opacity = p.opacity; this.game.audio.play('splash');
    r.update = dt => {
      r.t += dt;
      if (p.rainbow || p.cycle) w.liquidMat.color.setHSL((r.t * (p.rainbow ? 0.25 : 0.06)) % 1, 0.8, 0.55);
      const pos = w.liquid.geometry.attributes.position, base = w.liquidBase;
      if (p.waves || p.wobble) { for (let i = 0; i < pos.count; i++) if (base[i * 3 + 1] > 0.4) pos.array[i * 3 + 1] = base[i * 3 + 1] + Math.sin(base[i * 3] * (p.waves ? 2 : 5) + r.t * (p.waves ? 2.5 : 9)) * (p.waves ? 0.06 : 0.025); pos.needsUpdate = true; }
      if ((p.bubbles || p.fizz) && Math.random() < dt * (p.fizz ? 30 : 10)) w.particle({ x: rnd(TANK.x0 + 0.2, TANK.x1 - 0.2), y: 0.2, z: rnd(TANK.z0 + 0.2, TANK.z1 - 0.2), vy: rnd(1, 2), g: 0, life: 1.2, size: 0.07, color: '#ffffff', ball: true, drag: 0 });
      if (p.foam && Math.random() < dt * 6) w.particle({ x: rnd(TANK.x0, TANK.x1), y: TANK.fill, z: rnd(TANK.z0, TANK.z1), vy: 0.3, g: 0, life: 2, size: 0.2, grow: 1, color: '#ffffff', ball: true, drag: 1 });
      if (p.fountain && Math.random() < dt * 25) w.particle({ x: (TANK.x0 + TANK.x1) / 2, y: TANK.fill, z: 0, vx: rnd(-1.5, 1.5), vy: rnd(5, 7), vz: rnd(-1, 1), life: 1.2, size: 0.08, color: p.fountain, ball: true, drag: 0 });
    };
    r.env = e => { e.liquid = p; };
    r.dispose = () => { if (![...this.active.values()].some(x => x !== r && x.isLiquid)) w.showTank(false); w.liquid.geometry.attributes.position.array.set(w.liquidBase); w.liquid.geometry.attributes.position.needsUpdate = true; };
    return r;
  }
  theme(p, id) {
    const r = { t: 0 };
    r.update = dt => { r.t += dt; };
    r.env = e => { e.theme = p.look || e.theme; if (p.light) e.light = p.light; if (p.fog) e.fogColor = p.fog; if (p.floorFric != null) e.floorFric = p.floorFric; if (p.cycle) e.light = `hsl(${(r.t * 40) % 360},80%,70%)`;
      if (p.flip) e.flip = 1; if (p.pixel) e.pixel = true; if (p.distort) e.distort = 1; if (p.look === 'disco') { e.light = `hsl(${(r.t * 160) % 360},90%,65%)`; e.disco = true; } if (p.look === 'space' || p.look === 'moon') e.space = true; if (p.look === 'carnival') e.light = `hsl(${(r.t * 60) % 360},70%,75%)`; };
    if (p.look === 'disco') { const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: '#e0e6ea', metalness: 1, roughness: 0.1, flatShading: true })); ball.position.set(0, ROOM.h - 1.2, 0); this.world.scene.add(ball); r.ball = ball;
      const u = r.update; r.update = dt => { u(dt); ball.rotation.y += dt; if (Math.random() < dt * 30) this.world.particle({ x: rnd(-7, 7), y: rnd(0.5, 8), z: rnd(-4, 3), life: 0.3, size: 0.12, color: `hsl(${Math.random() * 360},90%,70%)`, g: 0, drag: 0 }); }; r.dispose = () => this.world.scene.remove(ball); }
    if (p.look === 'frozen' || p.look === 'tropical' || p.look === 'moon' || p.look === 'factory') { const g = new THREE.Group(); this.world.scene.add(g); r.dispose = () => this.world.scene.remove(g);
      if (p.look === 'frozen') for (let i = 0; i < 8; i++) add(g, new THREE.ConeGeometry(0.2, 1, 6), M('#e0f6ff', { opacity: 0.85 }), [rnd(-7, 3), 0.5, rnd(-4, -2)]);
      if (p.look === 'tropical') for (const x of [-6.8, 3]) { add(g, new THREE.CylinderGeometry(0.12, 0.18, 4, 8), M('#8a5a30'), [x, 2, -3.8]); for (let i = 0; i < 6; i++) add(g, new THREE.BoxGeometry(1.6, 0.05, 0.4), M('#3fae5a'), [x + Math.cos(i) * 0.6, 4, -3.8 + Math.sin(i) * 0.3], [0, i, -0.4]); }
      if (p.look === 'moon') for (let i = 0; i < 6; i++) add(g, new THREE.TorusGeometry(0.5 + Math.random() * 0.4, 0.12, 6, 16), M('#9a9da8'), [rnd(-7, 3), 0.02, rnd(-4, 2)], [Math.PI / 2, 0, 0]);
      if (p.look === 'factory') for (let i = 0; i < 3; i++) add(g, new THREE.CylinderGeometry(0.6, 0.6, 0.2, 6), M('#ffd23f', { metal: 0.6 }), [-6 + i * 1.5, 7, -4.2], [Math.PI / 2, 0, 0]); }
    return r;
  }
  // ---------- machines ----------
  fixture(p, id) {
    const w = this.world, g = new THREE.Group(), r = { t: 0, bodies: [], g }; w.scene.add(g);
    const item = ITEM[id.split('#')[0]], col = (p.colors || item?.p?.colors || ['#ff8c1a', '#455a64']);
    const A = M(col[0], { rough: 0.35 }), B = M(col[1] || '#455a64', { metal: 0.5, rough: 0.35 });
    const body = (shapes, pos, o = {}) => { const b = new CANNON.Body({ mass: 0, type: o.kin ? CANNON.Body.KINEMATIC : CANNON.Body.STATIC, material: w.material(o.fric ?? 0.5, o.rest ?? 0.6), collisionFilterGroup: GROUP.WORLD, collisionFilterMask: GROUP.BOLT | GROUP.PROP | GROUP.CREATURE });
      for (const [s, off, q] of shapes) b.addShape(s, off, q); b.position.set(...pos); w.physics.addBody(b); r.bodies.push(b); b.userData = { fixture: r }; return b; };
    const onHit = (b, fn) => b.addEventListener('collide', e => { const o = e.body; if (o.mass > 0) this.queue.push(() => fn(o, e)); });
    const isBolt = o => o.userData && o.userData.bolt === this.bolt;
    const launchUp = (o, power, dir = [0, 1, 0]) => { const bolt = o.userData && o.userData.bolt, targets = bolt ? bolt.parts : [o]; for (const t of targets) { t.velocity.x = dir[0] * power + t.velocity.x * 0.3; t.velocity.y = dir[1] * power; t.velocity.z = dir[2] * power * 0.5 + t.velocity.z * 0.3; } };
    const x = FLOOR_SLOTS.length ? this.floorSlot(id) : 0;
    const kick = (o, pts, label) => { if (isBolt(o)) { this.game.reward(id.split('#')[0], pts, o.position, label); this.bolt.setMood('excited', 1); } };
    r.dispose = () => { w.scene.remove(g); r.bodies.forEach(b => w.physics.removeBody(b)); r.extra && r.extra(); this.freeSlots(id); };
    switch (p.type) {
      case 'spring': case 'trampoline': {
        const tramp = p.type === 'trampoline', top = tramp ? 0.7 : 0.45;
        if (tramp) { for (const [dx, dz] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) add(g, new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), B, [dx, 0.35, dz]); add(g, new THREE.TorusGeometry(1.1, 0.07, 8, 28), B, [0, 0.7, 0], [Math.PI / 2, 0, 0]); r.pad = add(g, new THREE.CylinderGeometry(1.05, 1.05, 0.04, 28), M('#263238'), [0, 0.7, 0]); }
        else { r.coil = add(g, new THREE.TorusKnotGeometry(0.35, 0.06, 64, 8, 1, 6), B, [0, 0.22, 0], [Math.PI / 2, 0, 0]); r.pad = add(g, new RoundedBoxGeometry(1.3, 0.14, 1.3, 3, 0.05), A, [0, 0.45, 0]); add(g, new THREE.BoxGeometry(1.3, 0.08, 1.3), B, [0, 0.04, 0]); }
        g.position.set(x, 0, 0);
        const b = body([[tramp ? new CANNON.Cylinder(1.05, 1.05, 0.1, 16) : new CANNON.Box(V(0.65, 0.08, 0.65))]], [x, top, 0]);
        onHit(b, o => { if (o.position.y > top) { launchUp(o, p.power); r.squash = 1; this.game.audio.play('spring'); kick(o, 6, 'boing'); } });
        r.update = dt => { r.squash = Math.max(0, (r.squash || 0) - dt * 3); r.pad.position.y = top - Math.sin(r.squash * Math.PI) * 0.15; if (r.coil) r.coil.scale.z = 1 - r.squash * 0.5; };
        break; }
      case 'hammer': { // an inflatable hammer swinging on a pivot
        const px = -2.2, py = 5.4; r.pivot = new THREE.Group(); g.add(r.pivot); r.pivot.position.set(px, py, 0);
        add(r.pivot, new THREE.CylinderGeometry(0.12, 0.12, 3.4, 10), B, [0, -1.7, 0]); add(r.pivot, new THREE.CylinderGeometry(0.55, 0.55, 1.4, 18), A, [0, -3.6, 0], [Math.PI / 2, 0, 0]); add(r.pivot, new THREE.CylinderGeometry(0.58, 0.58, 0.2, 18), M(col[1]), [0, -3.6, 0.6], [Math.PI / 2, 0, 0]);
        add(g, new THREE.BoxGeometry(0.4, 0.4, 0.4), B, [px, py, 0]);
        const b = body([[new CANNON.Cylinder(0.55, 0.55, 1.4, 12), V(0, -3.6, 0), new CANNON.Quaternion().setFromEuler(Math.PI / 2, 0, 0)]], [px, py, 0], { kin: true, rest: 0.9 });
        onHit(b, o => { if (isBolt(o)) { this.game.audio.play('boing'); kick(o, 8, 'bonk'); } });
        r.update = dt => { r.t += dt; const a = Math.sin(r.t * 1.8) * 1.15, av = Math.cos(r.t * 1.8) * 1.15 * 1.8; r.pivot.rotation.z = a; b.quaternion.setFromEuler(0, 0, a); b.angularVelocity.set(0, 0, av); };
        break; }
      case 'sling': { // two posts and a stretchy band that flings whatever touches it
        add(g, new THREE.CylinderGeometry(0.1, 0.12, 2, 8), B, [0, 1, -0.9]); add(g, new THREE.CylinderGeometry(0.1, 0.12, 2, 8), B, [0, 1, 0.9]); r.band = add(g, new THREE.BoxGeometry(0.08, 0.15, 1.8), A, [0, 1.6, 0]);
        g.position.set(x, 0, 0); const b = body([[new CANNON.Box(V(0.1, 0.5, 0.9))]], [x, 1.4, 0]);
        onHit(b, o => { const s = Math.sign(o.position.x - x) || 1; launchUp(o, p.power, [s * 0.75, 0.66, 0]); r.twang = 1; this.game.audio.play('spring', { pitch: 1.3 }); kick(o, 8, 'fling'); });
        r.update = dt => { r.twang = Math.max(0, (r.twang || 0) - dt * 2); r.band.position.x = Math.sin(r.twang * 30) * r.twang * 0.3; };
        break; }
      case 'obstacles': {
        const shapes = [[-5.6, 0.6, 1.2, 1.2, 1.2], [-3.6, 0.45, 0.9, 0.9, 2.2], [2.6, 0.7, 1.4, 1.4, 1.4], [-6.8, 1.2, 0.6, 2.4, 0.6]];
        shapes.forEach(([sx, sy, w2, h2, d2], i) => { add(g, new RoundedBoxGeometry(w2, h2, d2, 4, 0.2), M(col[i % col.length], { rough: 0.2 }), [sx, sy, -2.5 + (i % 2) * 0.5]); body([[new CANNON.Box(V(w2 / 2, h2 / 2, d2 / 2))]], [sx, sy, -2.5 + (i % 2) * 0.5], { rest: 1 }); });
        break; }
      case 'fan': {
        const [wx, wy] = [-7.2, 1.9]; g.position.set(wx, wy, 0); add(g, new THREE.TorusGeometry(1.3, 0.12, 10, 32), B, [0, 0, 0], [0, Math.PI / 2, 0]); add(g, new THREE.CylinderGeometry(0.25, 0.25, 0.5, 12), B, [0, 0, 0], [0, 0, Math.PI / 2]);
        r.blades = new THREE.Group(); g.add(r.blades);
        for (let i = 0; i < 4; i++) { const geo = new THREE.BoxGeometry(0.06, 1.1, 0.35); geo.translate(0, 0.55, 0); add(r.blades, geo, A, [0.2, 0, 0], [i * Math.PI / 2, 0, 0]); }
        r.update = dt => { r.blades.rotation.x += dt * 25; if (Math.random() < dt * 25) w.particle({ x: wx + 0.5, y: wy + rnd(-1, 1), z: rnd(-1, 1), vx: 14, life: 0.7, size: 0.04, color: '#ffffff', g: 0, drag: 0 }); };
        r.env = e => { e.fan = { x: wx, y: wy, power: p.power }; };
        break; }
      case 'turntable': {
        r.top = add(g, new THREE.CylinderGeometry(1.6, 1.6, 0.25, 32), A, [0, 0, 0]); for (let i = 0; i < 6; i++) add(r.top, new THREE.BoxGeometry(0.15, 0.02, 1.4), B, [Math.cos(i) * 0.8, 0.13, Math.sin(i) * 0.8], [0, -i, 0]);
        add(g, new THREE.CylinderGeometry(1.7, 1.7, 0.12, 32), B, [0, -0.06, 0]); g.position.set(x, 0.13, 0);
        const b = body([[new CANNON.Cylinder(1.6, 1.6, 0.25, 20)]], [x, 0.13, 0], { kin: true, fric: 1, rest: 0.2 }); b.angularVelocity.set(0, p.speed || 2, 0);
        r.update = dt => { r.top.quaternion.copy(b.quaternion); };
        break; }
      case 'conveyor': {
        const len = 5, x0 = Math.min(x, 1.5) - 1; const tex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const q = c.getContext('2d'); q.fillStyle = col[0]; q.fillRect(0, 0, 64, 16); q.fillStyle = col[1]; for (let i = 0; i < 64; i += 16) q.fillRect(i, 0, 6, 16); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.repeat.set(len, 1); return t; })();
        r.tex = tex; add(g, new THREE.BoxGeometry(len, 0.3, 1.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), [0, 0.15, 0]); for (const dz of [-0.85, 0.85]) add(g, new THREE.BoxGeometry(len + 0.2, 0.4, 0.1), B, [0, 0.2, dz]);
        g.position.set(x0, 0, -1); body([[new CANNON.Box(V(len / 2, 0.15, 0.8))]], [x0, 0.15, -1], { fric: 0.9, rest: 0.1 });
        r.belt = { x0: x0 - len / 2, x1: x0 + len / 2, z0: -1.8, z1: -0.2, top: 0.3, speed: p.speed || 4 };
        r.update = dt => { tex.offset.x -= dt * r.belt.speed / 1; };
        r.env = e => { e.belts.push(r.belt); };
        break; }
      case 'grabber': { // a claw that swoops down, grabs Bolt, lifts him and lets go
        r.claw = new THREE.Group(); g.add(r.claw); add(r.claw, new THREE.BoxGeometry(0.6, 0.3, 0.6), A, [0, 0, 0]); for (let i = 0; i < 3; i++) { const f = add(r.claw, new THREE.BoxGeometry(0.08, 0.6, 0.08), B, [0, -0.35, 0]); f.position.set(Math.cos(i * 2.1) * 0.25, -0.35, Math.sin(i * 2.1) * 0.25); f.rotation.set(Math.sin(i * 2.1) * 0.4, 0, -Math.cos(i * 2.1) * 0.4); }
        r.cable = add(g, new THREE.CylinderGeometry(0.03, 0.03, 1, 6), B); add(g, new THREE.BoxGeometry(16, 0.2, 0.3), B, [0, ROOM.h - 0.15, 0]);
        r.pos = new THREE.Vector3(-5, ROOM.h - 1, 0); r.phase = 'seek'; r.anchor = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC }); w.physics.addBody(r.anchor);
        r.update = dt => {
          r.t += dt; const tp = this.bolt.torso.position;
          if (r.phase === 'seek') { r.pos.x += THREE.MathUtils.clamp(tp.x - r.pos.x, -dt * 4, dt * 4); r.pos.y = Math.min(ROOM.h - 1, r.pos.y + dt * 3); if (Math.abs(tp.x - r.pos.x) < 0.2 && r.t > 2) r.phase = 'down'; }
          else if (r.phase === 'down') { r.pos.y -= dt * 4; r.pos.x += (tp.x - r.pos.x) * dt * 3; if (r.pos.distanceTo(new THREE.Vector3(tp.x, tp.y + 0.8, tp.z)) < 0.9 || r.pos.y < 1) { if (r.pos.y >= 1) { r.grip = new CANNON.PointToPointConstraint(this.bolt.head, V(0, 0.3, 0), r.anchor, V(0, -0.3, 0)); w.physics.addConstraint(r.grip); this.game.audio.play('clank'); this.bolt.setMood('scared', 2); } r.phase = 'up'; r.t = 0; } }
          else if (r.phase === 'up') { r.pos.y = Math.min(ROOM.h - 1.2, r.pos.y + dt * 2.5); r.pos.x += Math.sin(r.t) * dt * 2; if (r.t > 3) { if (r.grip) { w.physics.removeConstraint(r.grip); r.grip = null; this.game.reward(id.split('#')[0], 15, tp, 'drop'); this.game.audio.play('whoosh'); } r.phase = 'seek'; r.t = 0; } }
          r.anchor.position.set(r.pos.x, r.pos.y, 0); r.claw.position.copy(r.pos); const len = ROOM.h - 0.2 - r.pos.y; r.cable.scale.y = Math.max(0.01, len); r.cable.position.set(r.pos.x, r.pos.y + len / 2, 0);
        };
        r.extra = () => { if (r.grip) w.physics.removeConstraint(r.grip); w.physics.removeBody(r.anchor); };
        break; }
      case 'glove': { // spring-loaded boxing glove that punches across the room
        const gx = -7.2, gy = 1.7; r.arm = new THREE.Group(); g.add(r.arm); add(g, new THREE.BoxGeometry(0.6, 0.8, 0.8), B, [gx, gy, 0]);
        r.spring = add(r.arm, new THREE.TorusKnotGeometry(0.15, 0.04, 48, 6, 1, 8), B, [0, 0, 0], [0, Math.PI / 2, 0]); r.glove = add(r.arm, new THREE.SphereGeometry(0.45, 18, 14), A, [0, 0, 0], null, [1.1, 1, 1]); add(r.glove, new THREE.SphereGeometry(0.2, 10, 8), A, [0.1, 0.2, 0.35]);
        const b = body([[new CANNON.Sphere(0.48)]], [gx + 0.6, gy, 0], { kin: true, rest: 0.8 });
        onHit(b, o => { if (r.ext > 0.1 && r.dir > 0) { launchUp(o, p.power, [0.85, 0.5, 0]); this.game.audio.play('impact', { strength: 1 }); w.shake = 0.5; kick(o, 10, 'punch'); } });
        r.ext = 0; r.dir = 0; r.t = 1.5;
        r.update = dt => { r.t -= dt; if (r.t < 0) { r.dir = 1; r.t = 2.5; } const prev = r.ext; r.ext = THREE.MathUtils.clamp(r.ext + dt * (r.dir > 0 ? 12 : -2), 0, 1); if (r.ext >= 1) r.dir = -1; const reach = 0.6 + r.ext * 4.5;
          b.position.set(gx + reach, gy, 0); b.velocity.set((r.ext - prev) / dt * 4.5, 0, 0); r.arm.position.set(gx, gy, 0); r.glove.position.x = reach; r.spring.position.x = reach / 2; r.spring.scale.set(1, 1, reach * 2.5); };
        break; }
      case 'brush': {
        r.roll = new THREE.Group(); g.add(r.roll); add(r.roll, new THREE.CylinderGeometry(0.2, 0.2, 2.4, 12), B, [0, 0, 0], [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 40; i++) { const a = (i % 8) / 8 * Math.PI * 2, z = -1.1 + Math.floor(i / 8) * 0.55; add(r.roll, new THREE.CylinderGeometry(0.04, 0.02, 0.6, 5), A, [Math.cos(a) * 0.45, Math.sin(a) * 0.45, z], [0, 0, a - Math.PI / 2]); }
        add(g, new THREE.BoxGeometry(0.3, 1, 0.3), B, [0, -0.3, -1.35]); add(g, new THREE.BoxGeometry(0.3, 1, 0.3), B, [0, -0.3, 1.35]); g.position.set(x, 0.75, 0);
        const b = body([[new CANNON.Cylinder(0.75, 0.75, 2.4, 12), undefined, new CANNON.Quaternion().setFromEuler(Math.PI / 2, 0, 0)]], [x, 0.75, 0], { kin: true, fric: 1, rest: 0.3 }); b.angularVelocity.set(0, 0, p.speed || 9);
        onHit(b, o => { if (isBolt(o) && Math.random() < 0.3) kick(o, 2, 'scrub'); });
        r.update = dt => { r.spin = (r.spin || 0) + dt * (p.speed || 9); r.roll.rotation.z = r.spin; };
        break; }
      case 'bumper': case 'pinball': {
        const spots = p.type === 'pinball' ? [[-5.5, 1.2], [-3, 2.8], [-0.5, 1.4], [2, 3.2], [-6.2, 4.5], [-1.8, 5.2]] : [[x, 0.9]];
        r.heads = spots.map(([bx, by]) => { const m = new THREE.Group(); g.add(m); m.position.set(bx, by, 0); add(m, new THREE.CylinderGeometry(0.65, 0.65, 0.5, 24), A, [0, 0, 0], [Math.PI / 2, 0, 0]); add(m, new THREE.TorusGeometry(0.65, 0.1, 8, 24), M(col[1] || '#ffe02e', { emissive: col[1] || '#ffe02e', ei: 0.4 }));
          if (p.type !== 'pinball') add(g, new THREE.CylinderGeometry(0.12, 0.12, by, 8), M('#455a64'), [bx, by / 2, -0.1]);
          const b = body([[new CANNON.Sphere(0.65)]], [bx, by, 0], { rest: 1 }); onHit(b, o => { const d = o.position.vsub(b.position); d.normalize(); const bolt = o.userData && o.userData.bolt; for (const t of bolt ? bolt.parts : [o]) { t.velocity.x = d.x * (p.power || 12); t.velocity.y = d.y * (p.power || 12) + 3; } m.userData.flash = 1; this.game.audio.play('boing', { pitch: 1.5 }); kick(o, 7, 'bump'); }); return m; });
        if (p.type === 'pinball') { r.flips = [-1, 1].map(s => { const f = new THREE.Group(); g.add(f); f.position.set(-1.8 + s * 1.6, 0.4, 0); add(f, new RoundedBoxGeometry(1.6, 0.25, 0.6, 2, 0.1), A, [-s * 0.8, 0, 0]);
          const b = body([[new CANNON.Box(V(0.8, 0.13, 0.3)), V(-s * 0.8, 0, 0)]], [-1.8 + s * 1.6, 0.4, 0], { kin: true, rest: 0.6 }); return { f, b, s, a: 0 }; }); }
        r.update = dt => { r.t += dt; r.heads.forEach(m => { m.userData.flash = Math.max(0, (m.userData.flash || 0) - dt * 4); m.scale.setScalar(1 + m.userData.flash * 0.25); });
          (r.flips || []).forEach(F => { const up = (r.t + (F.s > 0 ? 0.6 : 0)) % 1.6 < 0.25, target = up ? F.s * 0.6 : -F.s * 0.35, prev = F.a; F.a += (target - F.a) * Math.min(1, dt * 18); F.b.quaternion.setFromEuler(0, 0, F.a); F.b.angularVelocity.set(0, 0, (F.a - prev) / dt); F.f.rotation.z = F.a; }); };
        break; }
      case 'juggler': {
        add(g, new RoundedBoxGeometry(1.2, 1.4, 0.8, 3, 0.1), A, [0, 0.7, 0]); for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.25, 0.15, 0.3, 12), B, [s * 0.45, 1.5, 0]); add(g, new THREE.SphereGeometry(0.15, 10, 8), M('#7cff6b', { emissive: '#7cff6b', ei: 1 }), [0, 1.2, 0.41]);
        g.position.set(x, 0, 0); body([[new CANNON.Box(V(0.6, 0.7, 0.4))]], [x, 0.7, 0]);
        r.balls = []; r.side = 1;
        r.update = dt => { r.t += dt; r.balls = r.balls.filter(o => w.objects.includes(o)); if (r.balls.length < 3 && r.t > 0.7) { r.t = 0; const o = this.spawnProp({ shape: 'sphere', size: 0.18, mass: 0.1, rest: 0.6, model: 'ball', colors: [pick(['#ff4f4f', '#3ec7ff', '#ffe02e'])] }, [x + r.side * 0.45, 1.8, 0], id.split('#')[0]); o.keep = true; r.balls.push(o); }
          for (const o of r.balls) { const bp = o.body.position; if (bp.y < 1.75 && Math.abs(bp.x - x) < 0.8 && o.body.velocity.y <= 0) { r.side *= -1; o.body.position.set(x + r.side * 0.45, 1.8, 0); o.body.velocity.set(-r.side * 1.9, 7.5, rnd(-0.2, 0.2)); this.game.audio.play('pop', { vol: 0.3, pitch: 1.4 }); } } };
        r.extra = () => r.balls.forEach(o => w.removeObject(o));
        break; }
      case 'mover': case 'floatplat': {
        const fl = p.type === 'floatplat'; add(g, new RoundedBoxGeometry(2.4, 0.3, 1.4, 3, 0.08), A, [0, 0, 0]); add(g, new THREE.BoxGeometry(2.2, 0.06, 1.2), B, [0, -0.17, 0]); if (fl) for (const s of [-1, 1]) add(g, new THREE.ConeGeometry(0.15, 0.3, 10), M('#00e5ff', { emissive: '#00e5ff', ei: 2 }), [s * 0.9, -0.3, 0], [Math.PI, 0, 0]);
        const b = body([[new CANNON.Box(V(1.2, 0.15, 0.7))]], [x, 1.2, 0], { kin: true, fric: 0.9, rest: 0.2 });
        r.update = dt => { r.t += dt; const nx = fl ? x : -2 + Math.sin(r.t * 0.8) * 4, ny = fl ? 2.6 + Math.sin(r.t * 0.7) * 2.2 : 1.3; b.velocity.set((nx - b.position.x) / dt, (ny - b.position.y) / dt, 0); b.position.set(nx, ny, 0); g.position.copy(b.position); };
        break; }
      case 'gpad': {
        add(g, new THREE.CylinderGeometry(1, 1, 0.1, 28), A, [0, 0.05, 0]); r.ring = add(g, new THREE.TorusGeometry(1, 0.06, 8, 28), M('#e0b0ff', { emissive: '#b46bff', ei: 1.5 }), [0, 0.1, 0], [Math.PI / 2, 0, 0]);
        r.col = add(g, new THREE.CylinderGeometry(1, 1, ROOM.h, 24, 1, true), M('#b46bff', { opacity: 0.1, side: THREE.DoubleSide, emissive: '#b46bff', ei: 0.4 }), [0, ROOM.h / 2, 0]); g.position.set(x, 0, 0);
        r.update = dt => { r.t += dt; r.ring.position.y = 0.1 + (r.t * 3 % ROOM.h); };
        r.env = e => e.zones.push({ x, z: 0, r: 1, lift: 2.2 });
        break; }
      case 'bubblefield': {
        const cx = p.type ? -4 : -4; r.bubbles = [];
        for (let i = 0; i < 14; i++) { const m = add(g, new THREE.SphereGeometry(rnd(0.15, 0.4), 14, 10), M('#bdf4ff', { opacity: 0.35, rough: 0.05, emissive: '#bdf4ff', ei: 0.2 }), [cx + rnd(-2, 2), rnd(0.5, 7), rnd(-2, 2)]); m.userData.p = Math.random() * 6; r.bubbles.push(m); }
        r.update = dt => { r.t += dt; r.bubbles.forEach(m => { m.position.y += Math.sin(r.t + m.userData.p) * dt * 0.3; m.position.x += Math.cos(r.t * 0.7 + m.userData.p) * dt * 0.2; }); };
        r.env = e => e.zones.push({ x: cx, z: 0, r: 2.4, lift: 1.08 });
        break; }
      case 'clouds': {
        r.clouds = [[-4.5, 3], [-0.5, 4.6], [-5.6, 6.2]].map(([cx, cy], i) => { const c = new THREE.Group(); g.add(c); for (let k = 0; k < 6; k++) add(c, new THREE.SphereGeometry(rnd(0.45, 0.7), 14, 10), M(i % 2 ? '#ffffff' : '#f2f6fb', { rough: 1 }), [rnd(-0.9, 0.9), rnd(-0.1, 0.25), rnd(-0.4, 0.4)]);
          const b = body([[new CANNON.Box(V(1.2, 0.3, 0.6))]], [cx, cy, 0], { kin: true, fric: 0.9, rest: 0.4 }); return { c, b, cx, cy, ph: i * 2 }; });
        r.update = dt => { r.t += dt; r.clouds.forEach(C => { const nx = C.cx + Math.sin(r.t * 0.4 + C.ph) * 1.3, ny = C.cy + Math.sin(r.t * 0.9 + C.ph) * 0.2; C.b.velocity.set((nx - C.b.position.x) / dt, (ny - C.b.position.y) / dt, 0); C.b.position.set(nx, ny, 0); C.c.position.copy(C.b.position); }); };
        break; }
      case 'portals': {
        const spots = [[[-6, 1.5, 0], [2.6, 5.5, 0]], [[-6, 6, 0], [-1.5, 1.4, -2]], [[2.8, 1.5, -1.5], [-3.5, 7, 0]]].slice(0, p.pairs || 1);
        r.pairs = spots.map((pair, i) => pair.map((pos, k) => { const m = new THREE.Group(); g.add(m); m.position.set(...pos); const c = ['#3ec7ff', '#ff8c1a', '#7cff6b', '#ff4f8b', '#b46bff', '#ffe02e'][i * 2 + k];
          add(m, new THREE.TorusGeometry(0.85, 0.12, 10, 32), M(c, { emissive: c, ei: 1.5 })); m.userData.disc = add(m, new THREE.CircleGeometry(0.8, 32), M(c, { opacity: 0.45, emissive: c, ei: 0.8, side: THREE.DoubleSide })); return { m, pos: new CANNON.Vec3(...pos) }; }));
        r.cool = new WeakMap();
        r.update = dt => { r.t += dt; for (const pair of r.pairs) pair.forEach(P => { P.m.userData.disc.rotation.z += dt * 3; P.m.scale.setScalar(1 + Math.sin(r.t * 4) * 0.04); });
          const bodies = [...w.objects.map(o => o.body), ...this.bolt.parts.slice(0, 1), ...this.creatures.map(c => c.body).filter(Boolean)];
          for (const b of bodies) { if ((r.cool.get(b) || 0) > w.time) continue; for (const [A2, B2] of r.pairs) for (const [from, to] of [[A2, B2], [B2, A2]]) if (b.position.distanceTo(from.pos) < 0.75) {
            const shift = to.pos.vsub(b.position); const bolt = b.userData && b.userData.bolt; for (const t of bolt ? bolt.parts : [b]) { t.position.vadd(shift, t.position); r.cool.set(t, w.time + 0.8); }
            r.cool.set(b, w.time + 0.8); w.burst(to.pos.x, to.pos.y, to.pos.z, ['#ffffff', '#3ec7ff'], 12, { speed: 3, size: 0.07 }); this.game.audio.play('zap', { vol: 0.5 }); if (bolt) this.game.reward(id.split('#')[0], 9, to.pos, 'warp'); } } };
        break; }
      case 'hoverboard': {
        const b = new CANNON.Body({ mass: 1.2, material: w.material(0.9, 0.2), collisionFilterGroup: GROUP.PROP, collisionFilterMask: GROUP.WORLD | GROUP.BOLT | GROUP.PROP | GROUP.CREATURE, angularDamping: 0.9, linearDamping: 0.3 });
        b.addShape(new CANNON.Box(V(0.85, 0.08, 0.32))); b.position.set(x, 1.2, 0); w.physics.addBody(b); r.board = b; r.bodies.push(b);
        add(g, new RoundedBoxGeometry(1.7, 0.14, 0.64, 3, 0.07), A); add(g, new THREE.BoxGeometry(1.4, 0.02, 0.5), B, [0, 0.08, 0]); for (const s of [-1, 1]) add(g, new THREE.CylinderGeometry(0.12, 0.08, 0.06, 12), M('#00e5ff', { emissive: '#00e5ff', ei: 2 }), [s * 0.55, -0.09, 0]);
        r.update = dt => { r.t += dt; const bp = b.position, gy = w.physics.gravity.y, target = 1.1 + Math.sin(r.t) * 0.15;
          if (gy < -1) b.force.y += b.mass * -gy * 1.0 + (target - bp.y) * 30 - b.velocity.y * 6; b.force.x += Math.sin(r.t * 0.5) * 6;
          const up = b.quaternion.vmult(V(0, 1, 0)), ax = up.cross(V(0, 1, 0)); b.torque.vadd(ax.scale(8), b.torque);
          g.position.copy(bp); g.quaternion.copy(b.quaternion); if (Math.random() < dt * 20) w.particle({ x: bp.x + rnd(-0.6, 0.6), y: bp.y - 0.15, z: bp.z, vy: -2, life: 0.3, size: 0.05, color: '#00e5ff', g: 0, drag: 0 }); };
        break; }
      case 'sun': { const s = add(g, new THREE.SphereGeometry(0.7, 24, 16), M('#ffd23f', { emissive: '#ff9f1c', ei: 2 }), [0, 4.5, 0]); const glow = add(g, new THREE.SphereGeometry(1, 20, 14), M('#ffd23f', { opacity: 0.2, emissive: '#ffd23f', ei: 1 }), [0, 4.5, 0]); glow.castShadow = false;
        body([[new CANNON.Sphere(0.7)]], [0, 4.5, 0], { rest: 0.9 }); r.update = dt => { glow.scale.setScalar(1 + Math.sin(w.time * 3) * 0.08); s.rotation.y += dt; }; r.env = e => { e.attractorAt = [0, 4.5, 0]; }; break; }
      case 'island': { const isl = new THREE.Group(); g.add(isl); add(isl, new THREE.ConeGeometry(1.6, 1.5, 9), M('#8a6a4a', { rough: 1 }), [0, -0.75, 0], [Math.PI, 0, 0]); add(isl, new THREE.CylinderGeometry(1.65, 1.6, 0.25, 9), M('#5cb345'), [0, 0.1, 0]);
        add(isl, new THREE.CylinderGeometry(0.1, 0.14, 1.2, 6), M('#6b4a2a'), [0.5, 0.8, 0]); add(isl, new THREE.SphereGeometry(0.55, 12, 10), M('#3fae5a'), [0.5, 1.5, 0]);
        const b = body([[new CANNON.Cylinder(1.6, 1.6, 0.4, 9)]], [-3, 4, 0], { kin: true, fric: 0.9, rest: 0.2 }); r.update = dt => { r.t += dt; const ny = 4 + Math.sin(r.t * 0.8) * 0.4; b.velocity.set(0, (ny - b.position.y) / dt, 0); b.position.y = ny; isl.position.set(-3, ny, 0); }; break; }
      case 'magnet': { const m = new THREE.Group(); g.add(m); m.position.set(0, 7.6, 0); add(m, new THREE.TorusGeometry(0.8, 0.28, 10, 24, Math.PI), M('#e53935', { metal: 0.5 }), [0, 0, 0], [0, 0, Math.PI]);
        for (const s of [-1, 1]) add(m, new THREE.BoxGeometry(0.56, 0.4, 0.56), M('#cfd8dc', { metal: 0.8 }), [s * 0.8, 0.15, 0]); r.update = dt => { if (Math.random() < dt * 20) w.particle({ x: rnd(-1, 1), y: 7, z: rnd(-1, 1), vx: rnd(-2, 2), vy: rnd(-3, 0), life: 0.4, size: 0.05, color: '#ffe066', g: 0, drag: 0 }); }; r.env = e => { e.attractorAt = [0, 7.2, 0]; }; break; }
    }
    return r;
  }
  // ---------- creatures ----------
  creature(p, id) {
    const r = { list: [] }, n = p.count || 1;
    for (let i = 0; i < n; i++) r.list.push(this.spawnCreature(p, id, i));
    r.update = dt => r.list.forEach(c => c.alive && this.updateCreature(c, dt));
    r.dispose = () => r.list.forEach(c => this.removeCreature(c));
    return r;
  }
  spawnCreature(p, id, i) {
    const w = this.world, c = { type: p.type, p, id: id.split('#')[0], t: Math.random() * 5, i, alive: true, cool: 0 };
    if (p.type === 'clone') { const look = { ...this.bolt.look, skin: pick(SKINS.filter(s => !s.prestige)).id }; c.bolt = new Bolt(w, { scale: 0.6, clone: true, look, pos: [rnd(-5, 1), 0.2, rnd(-1.5, 1.5)] }); c.bolt.dance = p.dance ? 1 : 0; this.creatures.push(c); return c; }
    const col = p.colors || ['#ff8c1a', '#ffffff'], A = M(col[0], { rough: 0.4 }), B = M(col[1] || '#ffffff', { rough: 0.4 }), K = M('#111111'), g = new THREE.Group();
    const size = { fish: 0.22, crab: 0.25, octopus: 0.6, frog: 0.25, dino: 0.4, penguin: 0.3, butterfly: 0.12, minibot: 0.18, ufo: 0.7 }[p.type] || 0.25;
    switch (p.type) {
      case 'fish': add(g, new THREE.SphereGeometry(size, 14, 10), A, [0, 0, 0], null, [1.5, 1, 0.8]); add(g, new THREE.ConeGeometry(size * 0.8, size, 4), B, [-size * 1.6, 0, 0], [0, 0, Math.PI / 2]); add(g, new THREE.SphereGeometry(size * 0.2, 6, 5), K, [size * 1, size * 0.3, size * 0.5]); break;
      case 'crab': add(g, new THREE.SphereGeometry(size, 14, 10), A, [0, 0, 0], null, [1.4, 0.7, 1]); for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(size * 0.4, 8, 6), A, [s * size * 1.5, size * 0.2, size * 0.5]); add(g, new THREE.CylinderGeometry(0.02, 0.02, size * 0.6, 4), B, [s * size * 0.3, size * 0.8, size * 0.4]); add(g, new THREE.SphereGeometry(size * 0.15, 6, 5), B, [s * size * 0.3, size * 1.1, size * 0.4]); } break;
      case 'octopus': add(g, new THREE.SphereGeometry(size, 18, 14), A, [0, size * 0.3, 0], null, [1, 1.2, 1]); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, t = add(g, new THREE.CapsuleGeometry(size * 0.12, size * 1.2, 4, 6), B, [Math.cos(a) * size * 0.6, -size * 0.7, Math.sin(a) * size * 0.6]); t.userData.leg = a; }
        for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(size * 0.18, 8, 6), M('#ffffff', { emissive: '#ffd23f', ei: 0.5 }), [s * size * 0.35, size * 0.5, size * 0.85]); break;
      case 'frog': add(g, new THREE.SphereGeometry(size, 14, 10), A, [0, 0, 0], null, [1.2, 0.8, 1]); for (const s of [-1, 1]) { add(g, new THREE.SphereGeometry(size * 0.35, 10, 8), A, [size * 0.4, size * 0.6, s * size * 0.45]); add(g, new THREE.SphereGeometry(size * 0.18, 8, 6), K, [size * 0.6, size * 0.7, s * size * 0.45]); } add(g, new THREE.SphereGeometry(size * 0.6, 10, 8), B, [size * 0.4, -size * 0.2, 0], null, [1, 0.6, 1]); break;
      case 'dino': add(g, new THREE.SphereGeometry(size, 14, 10), A, [0, 0, 0], null, [1.3, 1, 0.9]); add(g, new THREE.SphereGeometry(size * 0.6, 12, 10), A, [size * 1.1, size * 0.7, 0]); add(g, new THREE.ConeGeometry(size * 0.35, size * 1.2, 8), A, [-size * 1.3, -size * 0.1, 0], [0, 0, Math.PI / 2]);
        for (let k = 0; k < 4; k++) add(g, new THREE.ConeGeometry(size * 0.12, size * 0.3, 4), B, [-size * 0.6 + k * size * 0.4, size * 0.95, 0]); add(g, new THREE.SphereGeometry(size * 0.1, 6, 5), K, [size * 1.4, size * 0.85, size * 0.3]); break;
      case 'penguin': add(g, new THREE.CapsuleGeometry(size * 0.8, size, 4, 12), A); add(g, new THREE.SphereGeometry(size * 0.6, 12, 10), B, [0, 0, size * 0.35], null, [1, 1.3, 0.6]); add(g, new THREE.ConeGeometry(size * 0.15, size * 0.4, 6), M('#ff8c1a'), [0, size * 0.6, size * 0.75], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(size * 0.1, 6, 5), M('#ffffff'), [s * size * 0.25, size * 0.8, size * 0.6]); break;
      case 'butterfly': c.wings = [-1, 1].map(s => { const wm = add(g, new THREE.CircleGeometry(size * 1.4, 6), M(pick(col), { side: THREE.DoubleSide }), [0, 0, 0]); wm.userData.s = s; return wm; }); add(g, new THREE.CapsuleGeometry(size * 0.15, size * 1.2, 3, 6), K, [0, 0, 0], [0, 0, Math.PI / 2]); break;
      case 'minibot': add(g, new RoundedBoxGeometry(size * 2, size * 1.6, size * 2, 2, size * 0.3), A); add(g, new THREE.BoxGeometry(size * 1.2, size * 0.5, 0.02), M('#000000'), [0, size * 0.2, size]); add(g, new THREE.SphereGeometry(size * 0.2, 6, 5), M(col[1], { emissive: col[1], ei: 2 }), [0, size * 1.1, 0]); break;
      case 'ufo': add(g, new THREE.SphereGeometry(size, 20, 10), B, [0, 0, 0], null, [1.6, 0.35, 1.6]); add(g, new THREE.SphereGeometry(size * 0.55, 16, 10, 0, 7, 0, 1.6), M(col[0], { opacity: 0.6, emissive: col[0], ei: 0.4 }), [0, size * 0.15, 0]);
        add(g, new THREE.SphereGeometry(size * 0.2, 8, 6), M('#7cff6b', { emissive: '#7cff6b', ei: 0.6 }), [0, size * 0.3, 0]); c.beam = add(g, new THREE.ConeGeometry(size * 1.1, 6, 20, 1, true), M('#c8ffb0', { opacity: 0.18, emissive: '#7cff6b', ei: 0.6, side: THREE.DoubleSide }), [0, -3, 0]); c.beam.castShadow = false; break;
    }
    const b = new CANNON.Body({ mass: p.type === 'ufo' ? 4 : p.type === 'octopus' ? 1.5 : p.type === 'butterfly' ? 0.02 : 0.3, material: w.material(0.6, 0.4), collisionFilterGroup: GROUP.CREATURE, collisionFilterMask: GROUP.WORLD | GROUP.BOLT | GROUP.PROP | GROUP.CREATURE, linearDamping: 0.2, angularDamping: 0.9, fixedRotation: p.type !== 'minibot' });
    b.addShape(new CANNON.Sphere(size)); b.position.set(rnd(-6, 2), p.type === 'ufo' ? 7 : p.type === 'fish' || p.type === 'butterfly' ? rnd(2, 6) : size + 0.5, rnd(-2, 2));
    if (p.type === 'ufo') b.collisionFilterMask = GROUP.WORLD;
    b.userData = { creature: c }; w.physics.addBody(b); w.scene.add(g); g.traverse(m => { if (m.isMesh) m.castShadow = w.q.shadows; });
    b.addEventListener('collide', e => { if (e.body.userData && e.body.userData.bolt === this.bolt && c.cool <= 0) { c.cool = 0.8; this.queue.push(() => { this.game.reward(c.id, 3, b.position, 'critter'); this.game.sfx(c.id, { vol: 0.5 }); }); } });
    Object.assign(c, { body: b, mesh: g, size }); this.creatures.push(c); return c;
  }
  removeCreature(c) {
    if (!c.alive) return; c.alive = false; this.creatures = this.creatures.filter(x => x !== c);
    if (c.bolt) { c.bolt.destroy(); return; }
    if (c.grip) this.world.physics.removeConstraint(c.grip);
    this.world.physics.removeBody(c.body); this.world.scene.remove(c.mesh);
  }
  updateCreature(c, dt) {
    if (c.bolt) { c.bolt.dance = this.game.env.dance || c.p.dance ? 1 : 0; c.bolt.update(dt, this.game.boltEnv); return; }
    const b = c.body, w = this.world, tp = this.bolt.torso.position, gv = w.physics.gravity, t = (c.t += dt), to = tp.vsub(b.position); c.cool -= dt;
    const hover = () => b.force.vadd(gv.scale(-b.mass), b.force), steer = (tx, ty, tz, k) => { b.force.x += ((tx - b.position.x) * k - b.velocity.x * k * 0.4) * b.mass; b.force.y += ((ty - b.position.y) * k - b.velocity.y * k * 0.4) * b.mass; b.force.z += ((tz - b.position.z) * k - b.velocity.z * k * 0.4) * b.mass; };
    const onFloor = b.position.y < c.size + 0.08;
    switch (c.type) {
      case 'fish': { hover(); const a = t * 0.9 + c.i * 0.8, rr = 1.6 + (c.i % 3) * 0.4; steer(tp.x + Math.cos(a) * rr, tp.y + Math.sin(t * 1.3 + c.i) * 0.6, tp.z + Math.sin(a) * rr * 0.7, 6); break; }
      case 'butterfly': { hover(); const a = t * 1.3 + c.i; steer(tp.x + Math.cos(a) * 1.4 + Math.sin(t * 5) * 0.3, tp.y + 1 + Math.sin(t * 3 + c.i) * 0.8, tp.z + Math.sin(a) * 1.0, 5); c.wings.forEach(wm => wm.rotation.y = wm.userData.s * (0.3 + Math.abs(Math.sin(t * 18)) * 1.1)); break; }
      case 'octopus': { hover(); steer(tp.x + 1.4, tp.y + 1.2 + Math.sin(t) * 0.3, tp.z, 4); c.mesh.children.forEach(m => { if (m.userData.leg != null) m.rotation.z = Math.sin(t * 4 + m.userData.leg) * 0.4; });
        if (!c.grip && c.cool < -3 && to.length() < 2.4) { c.grip = new CANNON.PointToPointConstraint(this.bolt.farmR, V(0, -0.3, 0), b, V(0, -0.5, 0)); w.physics.addConstraint(c.grip); c.cool = 0; this.bolt.setMood('surprised', 1.5); this.game.audio.play('bloop'); }
        if (c.grip) { b.force.y += Math.sin(t * 10) * 30; if (c.cool < -2) { w.physics.removeConstraint(c.grip); c.grip = null; this.game.reward(c.id, 10, tp, 'tickle'); c.cool = -0.5; } } break; }
      case 'crab': case 'dino': case 'minibot': { if (onFloor) { const dir = to.clone(); dir.y = 0; const d = dir.length(); dir.normalize(); const sp = c.type === 'crab' ? 1.6 : c.type === 'dino' ? 2.2 : 3;
          const side = c.type === 'crab' ? Math.sin(t * 2) * 1.5 : 0; b.velocity.x += ((dir.x * sp + -dir.z * side) - b.velocity.x) * dt * 4; b.velocity.z += ((dir.z * sp + dir.x * side) - b.velocity.z) * dt * 4;
          if (d < 1 && c.cool <= 0 && c.type === 'dino') { b.velocity.y = 4; c.cool = 1.5; } if (c.type === 'minibot' && Math.random() < dt * 0.5) b.velocity.y = 3; }
        c.mesh.rotation.y = Math.atan2(-to.z, to.x) * (c.type === 'crab' ? 0 : 1); break; }
      case 'frog': if (onFloor && c.cool <= -1 - (c.i % 3) * 0.3) { c.cool = 0; const dir = to.clone(); dir.y = 0; dir.normalize(); const away = to.length() < 1.5 ? -1 : 1; b.velocity.set(dir.x * 3 * away + rnd(-1, 1), rnd(5, 7.5), dir.z * 2 * away + rnd(-1, 1)); this.game.audio.play('chirp', { pitch: 0.6 }); } c.mesh.rotation.y = Math.atan2(-to.z, to.x); break;
      case 'penguin': if (onFloor) { c.dir = c.dir || (Math.random() < 0.5 ? -1 : 1); if (Math.abs(b.position.x) > 6.5 || b.position.x > 3) c.dir = b.position.x > 0 ? -1 : 1; b.velocity.x += (c.dir * 4 - b.velocity.x) * dt * 2; c.mesh.rotation.z = -c.dir * 1.2; c.mesh.rotation.y = 0; } break;
      case 'ufo': { hover(); steer(tp.x + Math.sin(t * 0.6) * 0.6, 7, 0, 3); const above = Math.abs(tp.x - b.position.x) < 1.2; c.beamOn = above && (t % 8) < 4;
        c.beam.visible = c.beamOn; if (c.beamOn) { for (const part of this.bolt.parts) part.force.y += part.mass * -gv.y * 1.25; if (Math.random() < dt * 2) this.game.reward(c.id, 2, tp, 'beam'); } c.mesh.rotation.y += dt * 2; break; }
    }
    c.mesh.position.copy(b.position);
  }
  // ---------- forces every physics step ----------
  applyForces(env, dt) {
    const w = this.world, gv = w.physics.gravity, bolt = this.bolt;
    const bodies = [...w.objects.map(o => ({ b: o.body, buoy: o.buoy })), ...bolt.parts.map(b => ({ b, bolt: true })), ...this.creatures.filter(c => c.body).map(c => ({ b: c.body })), ...this.creatures.filter(c => c.bolt).flatMap(c => c.bolt.parts.map(b => ({ b })))];
    const liq = env.liquid, wind = env.wind, windOn = wind[0] || wind[1] || wind[2];
    for (const { b, buoy, bolt: isBolt } of bodies) {
      const p = b.position, m = b.mass;
      if (buoy) b.force.vadd(gv.scale(-m * buoy), b.force);
      if (windOn) { const k = 0.35 + 0.6 / (0.5 + m); b.force.x += wind[0] * k * m * 0.25; b.force.y += wind[1] * k * m * 0.25; b.force.z += wind[2] * k * m * 0.25; }
      if (env.push) b.force.y += env.push[1] * m * 0.3;
      if (env.lift) b.force.y += env.lift * m * 0.5;
      if (env.fan) { const dx = p.x - env.fan.x, dy = p.y - env.fan.y; if (dx > 0 && dx < 10 && Math.abs(dy) < 1.8 && Math.abs(p.z) < 2.5) b.force.x += env.fan.power * (1 - dx / 10) * (0.4 + 0.6 / (0.5 + m)) * m * 0.6; }
      if (env.vortex) { const rx = p.x - 0, rz = p.z, d = Math.hypot(rx, rz) + 0.5, f = env.vortex * Math.min(1, 6 / d) * m * 0.35; b.force.x += (-rz / d - rx / d * 0.35) * f; b.force.z += (rx / d - rz / d * 0.35) * f; b.force.y += f * 0.3; }
      if (env.attractor) { const c = env.attractorAt || [0, 4.5, 0], dx = c[0] - p.x, dy = c[1] - p.y, dz = c[2] - p.z, d = Math.hypot(dx, dy, dz) + 0.6, f = env.attractor * m / (1 + d * 0.25);
        b.force.x += dx / d * f + (env.attractorAt ? 0 : -dz / d * f * 0.6); b.force.y += dy / d * f; b.force.z += dz / d * f + (env.attractorAt ? 0 : dx / d * f * 0.6); }
      if (env.zones.length) for (const z of env.zones) if (Math.hypot(p.x - z.x, p.z - z.z) < z.r) b.force.vadd(gv.scale(-m * z.lift), b.force);
      if (env.belts.length) for (const bt of env.belts) if (p.x > bt.x0 && p.x < bt.x1 && p.z > bt.z0 && p.z < bt.z1 && p.y < bt.top + 0.7) b.velocity.x += (bt.speed - b.velocity.x) * Math.min(1, dt * 5);
      if (isBolt && env.magCeiling) b.force.y += m * (env.magCeiling + Math.max(0, -gv.y));
      if (isBolt && env.boots && (b === bolt.shinL || b === bolt.shinR)) b.force.y += m * Math.max(0, -gv.y) * 3.2;
      if (liq && w.inTank(p)) { const depth = Math.min(1, (2.0 - p.y) / 0.6); b.force.vadd(gv.scale(-m * liq.buoy * depth), b.force); b.force.vadd(b.velocity.scale(-m * liq.drag), b.force);
        if (liq.waves) b.force.x += Math.sin(w.time * 2.5 + p.x) * m * 4; if (liq.fizz) b.force.y += m * 2; if (!b._wet) { b._wet = true; if (b.velocity.y < -3) { w.burst(p.x, 1.8, p.z, [liq.color, '#ffffff'], 14, { speed: 3, size: 0.09, ball: true }); this.game.audio.play('splash', { vol: 0.6 }); } } }
      else b._wet = false;
    }
  }
  // lab features from labs.js (hoop, bell, bumper wall, zones, pads ...)
  updateFeatures(dt) {
    const w = this.world, bolt = this.bolt, tp = bolt.torso.position;
    for (const f of w.features) {
      if (f.type === 'hoop') { f.cool -= dt; const things = [{ p: tp, v: bolt.torso.velocity, bolt: true }, ...w.objects.map(o => ({ p: o.body.position, v: o.body.velocity }))];
        for (const th of things) if (f.cool <= 0 && th.v.y < 0 && Math.abs(th.p.y - f.y) < 0.25 && Math.hypot(th.p.x - f.x, th.p.z - f.z) < f.r) { f.cool = 1; this.game.labBonus('SWISH!', th.bolt ? 40 : 15, th.p); w.burst(f.x, f.y, f.z, ['#ff7a1a', '#ffffff'], 16); } }
      if (f.type === 'zone' || f.type === 'vent') { const lift = f.lift; for (const b of bolt.parts) if (Math.hypot(b.position.x - f.x, b.position.z - f.z) < f.r) b.force.y += b.mass * -w.physics.gravity.y * (f.type === 'vent' && b.position.y < 4 ? lift : f.type === 'zone' ? lift : 0);
        if (f.type === 'vent' && Math.random() < dt * 12) w.particle({ x: f.x + rnd(-0.5, 0.5), y: 0.2, z: f.z + rnd(-0.5, 0.5), vy: 3, g: 0, life: 1.4, size: 0.1, color: '#ffffff', ball: true, drag: 0 }); }
      if (f.type === 'belt') for (const b of [...bolt.parts, ...w.objects.map(o => o.body)]) { const p = b.position; if (p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1 && p.y < 0.8) b.velocity.x += (f.speed - b.velocity.x) * Math.min(1, dt * 4); }
      if (f.type === 'tele') { f.cool -= dt; if (f.cool <= 0) for (const [a, b] of [[f.a, f.b], [f.b, f.a]]) if (Math.hypot(tp.x - a[0], tp.z - a[1]) < 0.7 && tp.y < 2) { const dx = b[0] - tp.x, dz = b[1] - tp.z; for (const part of bolt.parts) { part.position.x += dx; part.position.z += dz; part.position.y += 1.5; } f.cool = 2; this.game.labBonus('ZAP!', 20, tp); this.game.audio.play('zap'); break; } }
      if (f.meshes && f.type === 'bumper') f.meshes.forEach(m => m.scale.setScalar(Math.max(1, m.scale.x - dt * 2)));
    }
  }
  bindFeatureContacts() { // contact-based features need listeners on their bodies (rebuilt when the lab changes)
    for (const f of this.world.features) {
      const bodies = f.bodies && f.type === 'bumper' ? f.bodies : f.body ? [f.body] : [];
      bodies.forEach((body, i) => body.addEventListener('collide', e => { const o = e.body, bolt = o.userData && o.userData.bolt; if (!bolt || bolt !== this.bolt) return;
        this.queue.push(() => {
          if (f.type === 'bumper') { const d = o.position.vsub(body.position); d.normalize(); for (const t of bolt.parts) { t.velocity.x = d.x * f.power; t.velocity.y = d.y * f.power + 2; } f.meshes[i].scale.setScalar(1.3); this.game.audio.play('boing', { pitch: 1.6 }); this.game.labBonus('BUMP!', 12, o.position); }
          else if (f.type === 'bell') { if (!f.cool || f.cool < this.world.time) { f.cool = this.world.time + 0.6; this.game.audio.play('fanfare', { vol: 0.5 }); f.mesh.rotation.z = 0.4; this.game.labBonus('DING!', 25, o.position); } }
          else if (f.type === 'target') { if (!f.cool || f.cool < this.world.time) { f.cool = this.world.time + 0.5; this.game.audio.play('clank'); this.game.labBonus('CLANG!', 15, o.position); } }
          else if (f.type === 'pad') { if (o.position.y > body.position.y) { for (const t of bolt.parts) t.velocity.y = f.power; this.game.audio.play(f.sound); this.game.labBonus('POP!', 12, o.position); } }
        }); }));
    }
  }
}
export { CATEGORIES };
