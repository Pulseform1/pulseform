// Wreck Lab: ties the world, Bolt, the equipment engine, the economy, progression and the interface together.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { World, GROUP, ROOM } from './world.js';
import { Bolt } from './bolt.js';
import { Gadgets } from './gadgets.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import * as Save from './save.js';
import { ITEMS, ITEM, CATEGORIES, RARITIES } from './data/items.js';
import { COSMETIC, COSMETIC_TYPES, PRESTIGE_SKINS } from './data/cosmetics.js';
import { LABS, LAB } from './data/labs.js';
import { COMBOS } from './data/combos.js';
import { ACHIEVEMENTS, CHALLENGE_POOL, CHALLENGE_REWARD, xpForLevel, levelReward, MAX_LEVEL, MAX_PRESTIGE } from './data/progress.js';

const baseEnv = () => ({ gravity: null, floorRest: null, floorFric: null, floorColor: null, timeScale: 1, wind: [0, 0, 0], vortex: 0, lift: 0, magCeiling: 0, boots: false, boltScale: 1, colorRay: false, dance: false, frost: false,
  attractor: 0, attractorAt: null, sparks: false, liquid: null, dark: 0, flash: 0, fog: 0, tint: null, push: null, melt: false, theme: null, light: null, fogColor: null, flip: 0, pixel: false, distort: 0, disco: false, space: false,
  coinMult: 1, fan: null, zones: [], belts: [] });
function autoQuality() { const small = Math.min(innerWidth, innerHeight) < 500, cores = navigator.hardwareConcurrency || 4; return small || cores <= 4 ? 'low' : cores >= 8 ? 'high' : 'medium'; }
const dayIndex = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const seeded = n => () => (n = (n * 9301 + 49297) % 233280) / 233280;

export class Game {
  constructor(canvas, root) {
    this.canvas = canvas; this.save = Save.load(); const s = this.save;
    if (!['low', 'medium', 'high'].includes(s.settings.quality)) s.settings.quality = autoQuality();
    this.audio = new Audio(s.settings);
    this.world = new World(canvas, s.settings.quality);
    this.world.setLab(s.labs.includes(s.lab) ? s.lab : LABS[0].id);
    this.bolt = new Bolt(this.world, { look: s.look, pos: [0, 0.05, 0] });
    this.gadgets = new Gadgets(this); this.gadgets.bindFeatureContacts();
    this.env = baseEnv(); this.boltEnv = { inLiquid: p => this.world.inTank(p) };
    this.fatigue = new Map(); this.coinFrac = new Map(); this.impactCool = 0; this.timers = { combo: 0, ach: 0, chal: 0, save: 0 }; this.paused = false;
    this.stats = s.stats;
    this.ensureChallenges();
    this.ui = new UI(this, root);
    this.bindInput(canvas);
    addEventListener('resize', () => this.world.resize());
    document.addEventListener('visibilitychange', () => { if (document.hidden) Save.persist(this.save, true); });
    this.last = performance.now();
    requestAnimationFrame(t => this.loop(t));
  }
  static get data() { return { ITEMS, COSMETIC, LABS, COMBOS }; }
  persist(now) { Save.persist(this.save, now); }
  maxActive() { return Math.min(10, 4 + Math.floor(this.save.level / 30)); }

  // ---------- stats, coins, xp ----------
  stat(name, n = 1) { this.stats[name] = (this.stats[name] || 0) + n; }
  statMax(name, v) { if (v > (this.stats[name] || 0)) this.stats[name] = v; }
  getStat(stat) {
    const s = this.save;
    if (stat === 'level') return this.stats.levelMax || s.level; if (stat === 'combos') return Object.keys(s.combos).length; if (stat === 'itemsOwned') return s.items.length;
    if (stat === 'uniqueUsed') return s.usedItems.length; if (stat === 'cosmeticsOwned') return Math.max(0, s.cosmetics.length - 7); if (stat === 'labsOwned') return s.labs.length;
    if (stat === 'playMinutes') return Math.floor((this.stats.playSeconds || 0) / 60); if (stat === 'prestige') return s.prestige;
    if (stat.startsWith('catComplete:')) { const c = stat.split(':')[1]; return ITEMS.filter(i => i.cat === c).every(i => s.items.includes(i.id)) ? 1 : 0; }
    return Math.floor(this.stats[stat] || 0);
  }
  coinMult() { return (1 + 0.1 * this.save.prestige) * this.env.coinMult; }
  // rewards shrink when the same thing is done over and over, and recover after a while
  reward(source, amount, pos, label) {
    const f = this.fatigue.get(source) || 0; this.fatigue.set(source, f + 1);
    const value = amount * Math.max(0.12, 1 / (1 + f * 0.12)) * this.coinMult() + (this.coinFrac.get(source) || 0);
    const whole = Math.floor(value); this.coinFrac.set(source, value - whole);
    if (whole > 0) this.addCoins(whole, pos, label);
  }
  addCoins(n, pos, label, xpMult = 1) {
    const s = this.save; s.coins += n; this.stat('coinsEarned', n); if (xpMult) this.addXP(n * xpMult); // bonus payouts (xpMult 0) give coins only, so they can't snowball into levels
    if (pos) this.ui.coinPop(this.toScreen(pos), n, label); this.audio.play('coin', { pitch: 1 + Math.min(0.5, n / 60) }); this.persist();
  }
  labBonus(label, n, pos) { this.reward('lab:' + label, n, pos, label); }
  addXP(x) {
    const s = this.save; if (s.level >= MAX_LEVEL) { s.xp = Math.min(s.xp + x, xpForLevel(MAX_LEVEL)); return; }
    s.xp += x; let ups = 0;
    while (s.level < MAX_LEVEL && s.xp >= xpForLevel(s.level)) { s.xp -= xpForLevel(s.level); s.level++; ups++; const bonus = levelReward(s.level); s.coins += bonus; this.statMax('levelMax', s.level + s.prestige * MAX_LEVEL); }
    if (ups) { this.audio.play('levelup'); this.audio.buzz([30, 40, 30]); this.ui.levelUp(s.level, this.unlocksAt(s.level, ups)); this.persist(true); }
  }
  unlocksAt(level, span) { return ITEMS.filter(i => i.level > level - span && i.level <= level).map(i => i.name).concat(LABS.filter(l => l.level > level - span && l.level <= level).map(l => l.name + ' (lab)')); }
  prestige() {
    const s = this.save; if (s.level < MAX_LEVEL || s.prestige >= MAX_PRESTIGE) return false;
    s.prestige++; s.level = 1; s.xp = 0; const skin = PRESTIGE_SKINS[s.prestige - 1]; if (!s.cosmetics.includes(skin.id)) s.cosmetics.push(skin.id);
    this.audio.play('fanfare'); this.persist(true); return skin;
  }

  // ---------- buying and equipping ----------
  canAfford(price, level) { return this.save.coins >= price && this.save.level + this.save.prestige * MAX_LEVEL >= level; }
  spend(price) { if (this.save.coins < price) return false; this.save.coins -= price; return true; }
  buyItem(id) {
    const it = ITEM[id], s = this.save; if (!it || s.items.includes(id)) return 'owned'; if (!this.canAfford(it.price, it.level)) return 'cant';
    if (!this.spend(it.price)) return 'cant'; s.items.push(id); this.audio.play('buy'); this.persist(true); return 'ok';
  }
  buyCosmetic(id) {
    const c = COSMETIC[id], s = this.save; if (!c || s.cosmetics.includes(id)) return 'owned'; if (c.prestige || !this.canAfford(c.price, c.level)) return 'cant';
    if (!this.spend(c.price)) return 'cant'; s.cosmetics.push(id); this.audio.play('buy'); this.persist(true); return 'ok';
  }
  buyLab(id) {
    const L = LAB[id], s = this.save; if (!L || s.labs.includes(id)) return 'owned'; if (!this.canAfford(L.price, L.level)) return 'cant';
    if (!this.spend(L.price)) return 'cant'; s.labs.push(id); this.audio.play('buy'); this.persist(true); return 'ok';
  }
  equip(id) {
    const c = COSMETIC[id], s = this.save; if (!c || !s.cosmetics.includes(id)) return;
    const slot = COSMETIC_TYPES.find(t => t.type === c.type).slot; s.look[slot] = id; this.bolt.setLook(s.look);
    this.track('cosmetic', id); this.audio.play('ui'); this.audio.play('beep', { mood: 'happy' }); this.bolt.setMood('happy', 1.2); this.persist();
  }
  setLab(id) {
    if (!this.save.labs.includes(id)) return; this.releaseGrab(); this.gadgets.clear(); this.save.lab = id;
    this.world.setLab(id); this.gadgets.bindFeatureContacts(); this.resetBolt();
    this.audio.stopLoop(this.ambient); this.ambient = LAB[id].ambient; this.audio.loop(this.ambient, { vol: 0.08 });
    this.track('lab', id); this.persist();
  }
  resetLab() { this.releaseGrab(); this.gadgets.clear(); this.resetBolt(); this.audio.play('whoosh'); }
  resetBolt() { for (const b of this.bolt.parts) { b.velocity.set(0, 0, 0); b.angularVelocity.set(0, 0, 0); } const p = this.bolt.torso.position, dx = -p.x, dy = 1.5 * this.bolt.scale - p.y + 0.4, dz = -p.z; for (const b of this.bolt.parts) { b.position.x += dx; b.position.y += dy; b.position.z += dz; } }
  useItem(id) {
    const it = ITEM[id], s = this.save; if (!it || !s.items.includes(id)) return;
    this.audio.unlock(); const res = this.gadgets.use(it);
    if (res === 'full') { this.ui.toast(`Up to ${this.maxActive()} gadgets can run at once. Switch one off first.`); this.audio.play('error'); return res; }
    if (res !== 'off') { this.stat('itemsUsed'); this.track('item', id); if (res === 'on') this.sfx(id);
      if (!s.usedItems.includes(id)) { s.usedItems.push(id); const bonus = Math.round(40 + Math.sqrt(it.price) * 2); this.addCoins(bonus, this.bolt.head.position, 'NEW!'); }
      this.bolt.setMood('excited', 1); this.audio.play('beep', { mood: 'excited' }); }
    this.persist(); return res;
  }
  sfx(itemId, opt) { const it = ITEM[itemId]; if (!it) return; const cat = CATEGORIES.find(c => c.id === it.cat); this.audio.play(cat.sound, opt); this.audio.buzz(10); }

  // ---------- journal, achievements, challenges ----------
  checkCombos() {
    const present = this.gadgets.present(), cats = new Set([...present].map(id => ITEM[id] && ITEM[id].cat).filter(Boolean)), s = this.save;
    for (const c of COMBOS) {
      if (s.combos[c.id]) continue;
      if (c.need.every(n => Array.isArray(n) ? n.some(x => present.has(x)) : n.startsWith('cat:') ? cats.has(n.slice(4)) : present.has(n))) { // an array means 'any one of these'
        s.combos[c.id] = Date.now(); this.stat('combos'); if (c.hidden) this.stat('hiddenCombos');
        this.audio.play('discover'); this.audio.buzz([20, 30, 60]); const tp = this.bolt.head.position;
        this.world.burst(tp.x, tp.y + 0.5, tp.z, ['#ffd23f', '#ff4f8b', '#3ec7ff', '#7cff6b'], 40, { speed: 7, size: 0.13 });
        this.addCoins(Math.round(c.reward * this.coinMult()), tp, 'DISCOVERY', 1.5); this.ui.discover(c); this.persist(true);
      }
    }
  }
  checkAchievements() {
    const s = this.save;
    for (const a of ACHIEVEMENTS) if (!s.achievements[a.id] && this.getStat(a.stat) >= a.target) { s.achievements[a.id] = Date.now(); this.addCoins(a.reward, null, null, 0); this.ui.achievement(a); this.audio.play('fanfare'); this.persist(true); }
  }
  ensureChallenges() {
    const s = this.save, day = dayIndex(), week = Math.floor((day + 3) / 7);
    if (!s.challenges) s.challenges = {};
    const make = (kind, seed) => {
      const rnd = seeded(seed * 7 + (kind === 'weekly' ? 99 : 1)), pool = CHALLENGE_POOL.filter(c =>
        (!c.needsCombos || Object.keys(s.combos).length < COMBOS.length - 10) && (!c.needsHidden || COMBOS.some(x => x.hidden && !s.combos[x.id])) && (!c.needsItem || s.items.includes(c.needsItem)) && (!c.needsLabs || s.labs.length > 1));
      const picked = []; while (picked.length < 3 && pool.length) picked.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
      return picked.map(c => ({ id: c.id, target: c[kind === 'daily' ? 'd' : 'w'], base: c.stat ? this.getStat(c.stat) : 0, set: [], done: false }));
    };
    if (s.challenges.day !== day) { s.challenges.day = day; s.challenges.daily = make('daily', day); }
    if (s.challenges.week !== week) { s.challenges.week = week; s.challenges.weekly = make('weekly', week); }
  }
  challengeProgress(ch) { const def = CHALLENGE_POOL.find(c => c.id === ch.id); if (!def) return 0; return def.distinct ? ch.set.length : this.getStat(def.stat) - ch.base; }
  track(kind, id) { const s = this.save; for (const list of [s.challenges.daily, s.challenges.weekly]) for (const ch of list || []) { const def = CHALLENGE_POOL.find(c => c.id === ch.id); if (def && def.distinct === kind && !ch.set.includes(id)) ch.set.push(id); } }
  checkChallenges() {
    this.ensureChallenges(); const s = this.save;
    for (const [kind, list] of [['daily', s.challenges.daily], ['weekly', s.challenges.weekly]]) for (const ch of list || []) if (!ch.done && this.challengeProgress(ch) >= ch.target) {
      ch.done = true; this.stat('challengesDone'); this.addCoins(CHALLENGE_REWARD[kind], null, null, 0); this.ui.toast(`${kind === 'daily' ? 'Daily' : 'Weekly'} challenge done! +${CHALLENGE_REWARD[kind]} coins`, 'gold'); this.audio.play('fanfare'); this.persist(true);
    }
  }

  // ---------- input: grab, drag, rotate and toss anything ----------
  toScreen(p) { const v = new THREE.Vector3(p.x, p.y, p.z).project(this.world.camera), r = this.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }
  bindInput(canvas) {
    this.ray = new THREE.Raycaster(); this.pointers = new Map();
    this.mouseBody = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, collisionResponse: false }); this.world.physics.addBody(this.mouseBody);
    const ndc = e => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); this.audio.unlock(); if (this.ambient == null) { this.ambient = LAB[this.save.lab].ambient; this.audio.loop(this.ambient, { vol: 0.08 }); }
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pointers.size === 2 && this.grab) { const pts = [...this.pointers.values()]; this.grab.twist = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x); return; }
      if (this.grab) return;
      this.ray.setFromCamera(ndc(e), this.world.camera);
      const targets = [...this.bolt.meshes, ...this.world.objects.map(o => o.mesh), ...this.gadgets.creatures.flatMap(c => c.bolt ? c.bolt.meshes : c.mesh ? [c.mesh] : [])];
      const hit = this.ray.intersectObjects(targets, true)[0]; if (!hit) return;
      let o = hit.object, body = null; while (o && !body) { body = o.userData.body || (o.userData.obj && o.userData.obj.body) || null; if (!body) for (const c of this.gadgets.creatures) if (c.mesh === o) body = c.body; o = o.parent; }
      if (!body) return;
      const wp = hit.point, local = body.quaternion.inverse().vmult(new CANNON.Vec3(wp.x - body.position.x, wp.y - body.position.y, wp.z - body.position.z));
      this.mouseBody.position.set(wp.x, wp.y, wp.z);
      const c = new CANNON.PointToPointConstraint(body, local, this.mouseBody, new CANNON.Vec3(0, 0, 0)); c.equations.forEach(q => q.maxForce = 400 * Math.max(1, body.mass));
      this.world.physics.addConstraint(c);
      const bolt = body.userData && body.userData.bolt;
      this.grab = { c, body, bolt, plane: new THREE.Plane(new THREE.Vector3(0, 0, 1), -wp.z), hist: [], id: e.pointerId };
      if (bolt) { bolt.held = true; bolt.setMood('excited', 0.6); if (bolt === this.bolt) this.audio.play('beep', { mood: 'excited' }); }
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      const prev = this.pointers.get(e.pointerId); if (prev) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (!this.grab) return;
      if (this.pointers.size === 2 && this.grab.twist != null) { const pts = [...this.pointers.values()], a = Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x); this.grab.body.angularVelocity.z = -(a - this.grab.twist) * 30; this.grab.twist = a; return; }
      if (e.pointerId !== this.grab.id) return;
      this.ray.setFromCamera(ndc(e), this.world.camera); const p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(this.grab.plane, p)) return;
      p.x = THREE.MathUtils.clamp(p.x, -ROOM.x + 0.5, ROOM.x - 0.5); p.y = THREE.MathUtils.clamp(p.y, 0.3, ROOM.h - 0.5);
      this.mouseBody.position.set(p.x, p.y, p.z); this.grab.hist.push({ t: performance.now(), p: p.clone() }); if (this.grab.hist.length > 6) this.grab.hist.shift();
    });
    const up = e => { this.pointers.delete(e.pointerId); if (this.grab && e.pointerId === this.grab.id) this.releaseGrab(true); else if (this.grab) this.grab.twist = null; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (this.grab) { e.preventDefault(); this.grab.body.angularVelocity.z += e.deltaY * 0.02; } }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
  }
  releaseGrab(toss) {
    const g = this.grab; if (!g) return; this.grab = null; this.world.physics.removeConstraint(g.c);
    if (g.bolt) g.bolt.held = false;
    if (toss && g.hist.length >= 2) {
      const a = g.hist[0], b = g.hist[g.hist.length - 1], dt = Math.max(0.016, (b.t - a.t) / 1000), v = b.p.clone().sub(a.p).divideScalar(dt); if (v.length() > 28) v.setLength(28);
      const fresh = performance.now() - b.t < 120;
      if (fresh) { const targets = g.bolt ? g.bolt.parts : [g.body]; for (const t of targets) { t.velocity.x = v.x; t.velocity.y = v.y; t.velocity.z = v.z * 0.3; } }
      if (g.bolt === this.bolt && fresh && v.length() > 5) { this.stat('tosses'); this.statMax('maxSpeed', v.length()); this.reward('toss', Math.min(15, 2 + v.length() * 0.6), this.bolt.torso.position, 'TOSS'); this.audio.play('yelp'); this.bolt.setMood('scared', 1); }
    }
  }

  // ---------- the lab's rules this frame ----------
  computeEnv() { const e = baseEnv(); for (const id of this.gadgets.order) { const r = this.gadgets.active.get(id); r && r.env && r.env(e); } return e; }
  applyEnv(e, dt) {
    const w = this.world, L = w.lab;
    const g = e.gravity || [0, -9.82 * (w.labGravity || 1), 0]; w.physics.gravity.set(...g);
    w.floorMat.restitution = e.floorRest ?? w.floorBase.rest; w.floorMat.friction = e.floorFric ?? w.floorBase.fric;
    w.floorMesh.material.color.set(e.floorColor || '#ffffff');
    const light = new THREE.Color(e.light || e.tint || L.light); w.hemi.color.lerp(light, Math.min(1, dt * 3)); w.sun.color.lerp(light, Math.min(1, dt * 3));
    const exposure = 1.05 * (1 - e.dark * 0.55) + e.flash * 1.6; w.renderer.toneMappingExposure += (exposure - w.renderer.toneMappingExposure) * Math.min(1, dt * (e.flash ? 30 : 4));
    const fogC = new THREE.Color(e.space ? '#05060f' : e.fogColor || L.fog); w.scene.background.lerp(fogC, Math.min(1, dt * 3)); w.scene.fog.color.copy(w.scene.background); w.scene.fog.near = e.fog ? 8 : 22; w.scene.fog.far = e.fog ? 22 : 48;
    w.flip += ((e.flip || 0) - w.flip) * Math.min(1, dt * 2); if (Math.abs(w.flip) < 0.001) w.flip = 0;
    w.distort += ((e.distort || 0) - w.distort) * Math.min(1, dt * 2);
    const px = e.pixel ? 0.22 : 1; if (px !== w.pixel) { w.pixel = px; this.canvas.style.imageRendering = e.pixel ? 'pixelated' : ''; w.resize(); }
    this.timeScale = e.timeScale; this.bolt.dance = e.dance ? 1 : 0; this.bolt.frost = e.frost ? 1 : 0;
    if (Math.abs(e.boltScale - this.bolt.scale) > 0.01) { this.releaseGrab(); this.bolt.rebuild(e.boltScale); const p = this.bolt.torso.position; w.burst(p.x, p.y, p.z, ['#ffffff', '#b46bff', '#3ec7ff'], 24, { speed: 4 }); this.audio.play('warp'); }
    if (e.sparks && Math.random() < dt * 20) { const tp = this.bolt.parts[Math.floor(Math.random() * 10)].position; w.particle({ x: tp.x, y: tp.y, z: tp.z, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 3, life: 0.3, size: 0.05, color: '#ffe066', g: 0.2 }); }
    this.boltEnv.colorRay = e.colorRay; this.boltEnv.noBalance = !!e.magCeiling || e.vortex > 0 || e.attractor > 0;
  }

  // ---------- main loop ----------
  loop(now) {
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000)); this.last = now;
    if (!this.paused) this.update(dt);
    this.world.render(); requestAnimationFrame(t => this.loop(t));
  }
  update(dt) {
    const w = this.world, s = this.save; this.env = this.computeEnv(); this.applyEnv(this.env, dt);
    const sim = dt * this.timeScale, steps = Math.max(1, Math.ceil(sim / (1 / 60) - 0.001)), h = sim / steps;
    for (let i = 0; i < steps; i++) {
      for (const id of this.gadgets.order) { const r = this.gadgets.active.get(id); r && r.update && r.update(h); }
      this.gadgets.applyForces(this.env, h);
      this.bolt.update(h, this.boltEnv);
      for (const b of this.bolt.parts) (b._pv || (b._pv = new CANNON.Vec3())).copy(b.velocity);
      w.physics.step(h); w.time += h;
      this.scanImpacts(h);
      const q = this.gadgets.queue; this.gadgets.queue = []; q.forEach(f => f());
    }
    this.gadgets.updateFeatures(dt);
    w.syncObjects(sim); w.updateParticles(sim); this.bolt.syncMeshes();
    const tp = this.bolt.torso.position; w.updateCamera(dt, tp);
    this.statMax('maxHeight', Math.max(0, tp.y - 1.45 * this.bolt.scale));
    if (!isFinite(tp.x + tp.y + tp.z + this.bolt.torso.quaternion.w)) { this.releaseGrab(); this.bolt.rebuild(this.bolt.scale); } else if (Math.abs(tp.x) > 30 || Math.abs(tp.z) > 30 || tp.y < -10) this.resetBolt();
    this.stat('playSeconds', dt); if (this.env.gravity && !this.env.gravity[0] && !this.env.gravity[1] && !this.env.gravity[2]) this.stat('zeroGSeconds', dt);
    for (const [k, v] of this.fatigue) { const n = v * Math.exp(-dt / 18); if (n < 0.05) this.fatigue.delete(k); else this.fatigue.set(k, n); }
    this.impactCool -= dt;
    if ((this.timers.combo -= dt) < 0) { this.timers.combo = 0.5; this.checkCombos(); }
    if ((this.timers.ach -= dt) < 0) { this.timers.ach = 1; this.checkAchievements(); this.checkChallenges(); }
    if ((this.timers.save -= dt) < 0) { this.timers.save = 10; this.persist(); }
    this.ui.update(dt);
  }
  // hard bonks pay coins, make sparks and knock Bolt silly
  scanImpacts(h) {
    // impact strength = how sharply a touching part's velocity changed this step (the solver has already resolved
    // the contact, so the contact's own relative velocity reads near zero by now)
    let best = 0, at = null, other = null; const g = this.world.physics.gravity;
    if (this.grab && this.grab.bolt) return;
    for (const c of this.world.physics.contacts) {
      const a = c.bi.userData && c.bi.userData.bolt === this.bolt, b = c.bj.userData && c.bj.userData.bolt === this.bolt; if (a === b) continue;
      const part = a ? c.bi : c.bj, pv = part._pv; if (!pv) continue;
      const v = Math.hypot(part.velocity.x - pv.x - g.x * h, part.velocity.y - pv.y - g.y * h, part.velocity.z - pv.z - g.z * h);
      if (v > best) { best = v; at = part; other = a ? c.bj : c.bi; }
    }
    if (best < 3.5 || this.impactCool > 0 || !at) return;
    this.impactCool = 0.14; this.stat('impacts'); const p = at.position, strong = best > 12;
    if (strong) { this.stat('bigImpacts'); this.world.shake = Math.min(1.2, best / 18); this.audio.buzz(40); }
    this.reward('impact', Math.min(18, (best - 3) * 1.1), p, strong ? 'CRASH!' : null);
    this.audio.play('impact', { strength: best / 15 }); if (best > 9) this.audio.play('yelp');
    this.world.burst(p.x, p.y, p.z, ['#ffe066', '#ffb02e', '#ffffff', '#cfd8dc'], Math.min(24, Math.round(best)), { speed: best * 0.35, size: 0.07, life: 0.5 });
    if (best > 8) { this.bolt.knock(best); this.bolt.setMood(best > 14 ? 'dizzy' : 'hurt', best > 14 ? 2.2 : 1); }
  }
}
