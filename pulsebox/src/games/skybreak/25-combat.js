/* ---------- combat: cannon, missiles, lock-on, damage, drones breaking up, respawns ----------
   Only armed aircraft fire. The cannon fires short yellow-white tracer streaks (pooled, drawn with two InstancedMeshes: a hot
   core and a soft glow). Holding the trigger heats the barrels; at full heat the cannon pauses for a moment. Missiles need a
   lock (keep a target near the nose); unlocked missiles fly straight. Missiles turn at a limited rate, so a hard break turn or a
   boost can shake one off. Everything that is hit is a fictional unmanned drone or another player's aircraft in an online
   practice match; it bursts into sparks, smoke and parts. Internal names (bolt = cannon round, dart = missile) are kept.
   Online, the pilot (or bot owner) of the aircraft that is hit decides its damage: a shooter sends 'dmg' to the owner. */
const BOLT_MAX = 700, DART_MAX = 48;
const CB = { wrecks: [], bolts: [], darts: [], core: null, halo: null, dartSpr: [], col: null };
if (typeof window !== "undefined") window.SB_CB = CB;
const COL_ME = '#ffb235', COL_FOE = '#ff6a38', COL_TEAM = ['#ffd24a', '#ff7444'];
/* rounds fly a little slower than real shells so you can follow them; every one is a tracer */
const BOLT_SPD = 720, BOLT_LEN = 30;
function initCombat() {
  if (CB.core) { G.scene.add(CB.core); G.scene.add(CB.halo); return; }
  const g = new THREE.CylinderGeometry(.2, .2, 1, 5, 1, true).rotateX(PI / 2), gh = new THREE.CylinderGeometry(.75, .75, 1, 6, 1, true).rotateX(PI / 2);
  const m1 = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false }), m2 = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false, toneMapped: false, fog: false });
  CB.core = new THREE.InstancedMesh(g, m1, BOLT_MAX); CB.halo = new THREE.InstancedMesh(gh, m2, BOLT_MAX);
  for (const m of [CB.core, CB.halo]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; /* allocate the colour buffer at full size: three r128's setColorAt sizes it from .count, which is 0 here (black tracers) */ m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BOLT_MAX * 3).fill(1), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; G.scene.add(m); }
  for (let i = 0; i < BOLT_MAX; i++) CB.bolts.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), prev: new THREE.Vector3(), life: 0, trav: 0, owner: null, dmg: 0, col: new THREE.Color(), vis: false });
  const st = glowTex();
  for (let i = 0; i < DART_MAX; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
    s.scale.set(9, 9, 1); s.visible = false; G.scene.add(s);
    CB.darts.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), tgt: null, owner: null, life: 0, age: 0, spr: s, trail: null, col: '#fff', vis: false });
  }
}
function combatClear() {
  for (const b of CB.bolts) b.on = false;
  for (const d of CB.darts) { d.on = false; d.spr.visible = false; if (d.trail && typeof trailKill === 'function') trailKill(d.trail); d.trail = null; }
  if (CB.core) { CB.core.count = 0; CB.halo.count = 0; }
  if (typeof FX !== 'undefined' && FX.later) { FX.later.length = 0; if (FX.streams) FX.streams.length = 0; }
  for (const w of CB.wrecks) wreckKill(w); CB.wrecks.length = 0;
}
const isFoe = (a, b) => a !== b && !(a.drone && b.drone) && (a.team < 0 || a.team !== b.team) && !(PLAY && PLAY.coop && !a.drone && !b.drone);
function boltColor(c) { if (PLAY.modeDef.team) return COL_TEAM[c.team] || COL_FOE; return c.me || (PLAY.coop && !c.drone) ? COL_ME : COL_FOE; }
function fireBolt(c, vis) {
  const b = CB.bolts.find(x => !x.on); if (!b) return;
  c.gunSide = (c.gunSide + 1) % 2;
  /* rounds leave from the wing roots (alternating sides) a little below the pilot, and the guns are harmonised: both streams
     meet about 450 m ahead on the aim line. So from the cockpit or the chase camera you see glowing lines converging on the
     crosshair instead of rounds flying straight away from your eye (seen end-on, they are invisible) */
  const span = (c.jet.look && c.jet.look.span) || 11, side = (c.gunSide % 2 ? 1 : -1) * Math.max(1.4, span * .2);
  b.p.copy(c.pos).addScaledVector(c.right, side).addScaledVector(c.up, -.7).addScaledVector(c.fwd, 3);
  // direction: the nose, plus aim help toward a target near the crosshair, plus a hair of spread
  const dir = V1.copy(c.fwd);
  const help = c.me ? (S.set.aimAssist ? 1 : .35) : c.bot ? DIFFS[c.diff].aim : 0;
  if (help > 0 && !vis) {
    const t = c.me ? assistTarget(c, .07) : c.botTgt;
    if (t && t.alive) {
      const d = c.pos.distanceTo(t.pos), tt = d / (BOLT_SPD + c.spd);
      V2.copy(t.vel).multiplyScalar(tt * (c.bot ? DIFFS[c.diff].lead : 1)).add(t.pos).sub(b.p).normalize();
      const ang = dir.angleTo(V2), lim = c.me ? .07 : d < 700 ? .17 : .12;
      if (ang < lim) dir.lerp(V2, help).normalize();
    }
  }
  V2.copy(c.pos).addScaledVector(dir, 450).sub(b.p); dir.copy(V2.normalize());
  const spread = c.bot ? (1 - DIFFS[c.diff].aim) * .035 + .004 : .004;
  dir.x += (R() - .5) * spread; dir.y += (R() - .5) * spread; dir.z += (R() - .5) * spread; dir.normalize();
  b.v.copy(dir).multiplyScalar(BOLT_SPD + c.spd); b.prev.copy(b.p); b.life = 1.75; b.trav = 0; b.owner = c; b.dmg = c.spec.gunDmg; b.col.set(boltColor(c)); b.on = true; b.vis = !!vis;
  if (c.me) { stat('shots', 1); if (PLAY.stats) PLAY.stats.shots++; }
  if (typeof SFX === 'function') SFX(c.me ? 'gun' : 'gunEnemy', c.me ? { vol: .55 } : { pos: c.pos, vol: .7 });
  if (typeof fxFlash === 'function' && (c.me || R() < .3)) fxFlash(b.p, c.me ? 1.2 : 1.6, '#ffd890');
}
// the enemy closest to the crosshair inside a cone (aim help and lock-on)
function assistTarget(c, cone, range = 1500) {
  let best = null, bs = 1e9;
  for (const t of PLAY.crafts) {
    if (!t.alive || !isFoe(c, t)) continue;
    V3.copy(t.pos).sub(c.pos); const d = V3.length(); if (d > range || d < 5) continue;
    const a = V3.multiplyScalar(1 / d).angleTo(c.fwd); if (a > cone) continue;
    const s = a * 1.6 + d / range * .3; if (s < bs) { bs = s; best = t; }
  }
  return best;
}
function weaponsStep(c, dt) {
  const k = c.ctl, sp = c.spec;
  c.heat = Math.max(0, c.heat - (k.fire && c.overheat <= 0 ? 0 : .42) * dt);
  if (c.overheat > 0) { c.overheat -= dt; if (c.overheat <= 0) { c.overheat = 0; c.heat = .55; } }
  const canFire = !PLAY.noGuns && PLAY.state === 'play' && c.alive && c.armed !== false && !c.ground;
  if (k.fire && canFire && c.overheat <= 0) {
    c.gunT -= dt;
    while (c.gunT <= 0) { fireBolt(c); c.gunT += 1 / sp.gunRate; c.heat += sp.gunHeat / sp.gunRate * 1.15; }
    if (c.heat >= 1) { c.heat = 1; c.overheat = 1.7; if (c.me && typeof SFX === 'function') SFX('overheat'); }
  } else c.gunT = Math.max(c.gunT, 0);
  // darts: reload one at a time
  if (c.darts < sp.darts) { c.dartRel = (c.dartRel || 0) + dt; if (c.dartRel >= sp.dartReload) { c.dartRel = 0; c.darts++; } } else c.dartRel = 0;
  c.dartT -= dt;
  if (k.mslEdge && canFire && !PLAY.noDarts && c.darts > 0 && c.dartT <= 0) launchDart(c, c.lock.locked ? c.lock.tgt : null);
  k.mslEdge = false;
}
// lock-on: keep an enemy near the nose to lock it; stealth jets take longer
function lockStep(c, dt) {
  if (PLAY.noDarts || !c.alive || c.armed === false || c.ground) { c.lock.tgt = null; c.lock.k = 0; c.lock.locked = false; return; }
  const t = assistTarget(c, .38, 2600);
  if (t !== c.lock.tgt) { c.lock.tgt = t; c.lock.k = 0; c.lock.locked = false; if (c.me && t && typeof SFX === 'function') SFX('lock'); }
  if (!t) return;
  const lt = c.spec.lockTime * (t.spec.stealth ? 1.4 : 1) * (c.bot ? 1.3 - (DIFFS[c.diff] || DIFFS.normal).dart * .3 : 1);
  const was = c.lock.locked;
  c.lock.k = Math.min(1, c.lock.k + dt / lt); c.lock.locked = c.lock.k >= 1;
  if (c.lock.locked) t.lockedBy++;
  if (c.me && c.lock.locked && !was && typeof SFX === 'function') SFX('locked');
}
function launchDart(c, tgt, vis) {
  const d = CB.darts.find(x => !x.on); if (!d) return;
  c.darts--; c.dartT = .55;
  d.p.copy(c.pos).addScaledVector(c.up, -1.6).addScaledVector(c.fwd, c.jet.look.len * .3);
  d.v.copy(c.fwd).multiplyScalar(c.spd + 25); d.tgt = tgt; d.owner = c; d.life = 12; d.age = 0; d.on = true; d.vis = !!vis; d.burn = DART_BURN;
  d.col = '#ffb054';
  d.spr.material.color.set('#ffc27a'); d.spr.visible = true; d.spr.position.copy(d.p);
  /* a white smoke trail behind the motor flame */
  d.trail = typeof trailMake === 'function' ? trailMake('color', '#e6e8ea', 1.3) : null;
  d.dmg = c.spec.dartDmg;
  if (c.me) { stat('darts', 1); if (PLAY.stats) PLAY.stats.darts++; }
  if (typeof SFX === 'function') SFX(c.me ? 'dart' : 'dartEnemy', c.me ? {} : { pos: c.pos });
  if (!vis && PLAY.online && typeof netDart === 'function' && (c.me || c.bot && NET.isHost)) netDart(c, tgt);
  if (tgt && tgt.me && !c.drone && typeof radio === 'function' && R() < .3) radio(c.name, 'Fox two!');
}
function stepBolts(dt) {
  let n = 0;
  const core = CB.core, halo = CB.halo;
  for (const b of CB.bolts) {
    if (!b.on) continue;
    b.prev.copy(b.p); b.p.addScaledVector(b.v, dt); b.life -= dt; b.trav += BOLT_SPD * dt;
    if (b.life <= 0) { b.on = false; continue; }
    // jets: closest approach of this frame's segment to each jet
    let hit = null;
    if (b.owner) for (const t of PLAY.crafts) {
      if (!t.alive || !isFoe(b.owner, t)) continue;
      V1.copy(b.p).sub(b.prev); const L2 = V1.lengthSq(); V2.copy(t.pos).sub(b.prev);
      const u = L2 > 0 ? cl(V2.dot(V1) / L2, 0, 1) : 0; V3.copy(b.prev).addScaledVector(V1, u);
      if (V3.distanceToSquared(t.pos) < t.rad * t.rad) { hit = t; b.p.copy(V3); break; }
    }
    if (hit) {
      b.on = false;
      if (!b.vis) damage(hit, b.dmg, b.owner, 'bolt');
      if (typeof fxBurst === 'function') fxBurst(b.p, 9, '#ffc070', 38);
      continue;
    }
    // scenery
    const gy = typeof groundY === 'function' ? groundY(b.p.x, b.p.z) : -1e9;
    if (b.p.y < gy + .5 || (typeof worldHit === 'function' && (!WORLD.tallest || b.p.y < WORLD.tallest + 5) && worldHit(b.p, 1.5, b.vis ? 0 : b.dmg, b.owner ? b.owner.id : 0))) {
      b.on = false;
      if (typeof fxBurst === 'function') fxBurst(b.p, 4, '#ffcf8a', 25);
      if (b.p.y < gy + 2 && WORLD.water !== null && WORLD.water !== undefined && b.p.y < WORLD.water + 2 && typeof fxSmoke === 'function' && R() < .3) fxSmoke(b.p, 4, false);
      continue;
    }
    if (n < BOLT_MAX) {
      /* the streak trails behind the round (never longer than the distance flown, so it can't poke back through the
         cockpit), and it thickens with distance so far tracers stay a few pixels wide */
      const L = Math.min(BOLT_LEN, b.trav), w = Math.max(1, G.cam.position.distanceTo(b.p) / 48);
      V1.copy(b.v).normalize(); QQ.setFromUnitVectors(V2.set(0, 0, 1), V1);
      V3.copy(b.p).addScaledVector(V1, -L / 2);
      M4.compose(V3, QQ, V4.set(w, w, L)); core.setMatrixAt(n, M4);
      M4.compose(V3, QQ, V4.set(w, w, L * 1.15)); halo.setMatrixAt(n, M4);
      core.setColorAt(n, tint(b.col)); halo.setColorAt(n, b.col); n++;
    }
  }
  core.count = n; halo.count = n;
  if (n) { core.instanceMatrix.needsUpdate = true; halo.instanceMatrix.needsUpdate = true; if (core.instanceColor) core.instanceColor.needsUpdate = true; if (halo.instanceColor) halo.instanceColor.needsUpdate = true; }
}
/* flying parts from explosions are dangerous while they fly: an aircraft that runs into one takes damage (bigger pieces hurt
   more) and can be brought down by it. Parts stop being dangerous once they hit the ground. Only aircraft this client owns
   are checked (online, every client checks its own). */
function shrapnelStep() {
  if (typeof FX === 'undefined' || !FX.deb || !PLAY || PLAY.state !== 'play') return;
  const D = FX.deb;
  for (let i = 0; i < D.lim; i++) {
    if (!D.on[i] || !D.hz[i] || D.age[i] < .06) continue;
    const i3 = i * 3, x = D.p[i3], y = D.p[i3 + 1], z = D.p[i3 + 2];
    for (const t of PLAY.crafts) {
      if (!t.alive || t.invT > 0 || (PLAY.online && t.owner !== NET.id) || G.t - (t.debT || -9) < .3) continue;
      const r = t.rad * .75 + D.s[i] * 1.5, dx = t.pos.x - x, dy = t.pos.y - y, dz = t.pos.z - z;
      if (dx * dx + dy * dy + dz * dz > r * r) continue;
      D.hz[i] = 0; D.age[i] = D.life[i] - .05;
      V1.set(x, y, z); if (typeof fxBurst === 'function') fxBurst(V1, 14, '#ffd08a', 45);
      if (typeof SFX === 'function' && t.me) SFX('hullHit', { vol: .9 });
      t.crashWhy = 'hit by flying debris';
      t.debT = G.t; damage(t, Math.min(18, 5 + D.s[i] * 6), null, 'debris');
      if (t.alive) t.crashWhy = '';
      break;
    }
  }
}
// the core of a bolt is its colour pushed toward white
const TINT = new Map();
function tint(col) { const k = col.getHex(); let t = TINT.get(k); if (!t) { t = col.clone().lerp(new THREE.Color('#ffffff'), .3); TINT.set(k, t); } return t; }
/* guided darts fly like real missiles: a short motor burn up to top speed, then a coast that bleeds speed (faster when
   turning hard). They can only pull so many g, so the faster they go the wider they turn. Boosting straight away can make a
   dart run out of energy and fall behind, but only from far enough away and with enough boost; up close you also need a
   well-timed hard break so it overshoots. */
const DART_BURN = 3.2, DART_TOP = 560, DART_THRUST = 115, DART_DRAG = 26, DART_G = 900, DART_MIN = 170;
function stepDarts(dt) {
  for (const d of CB.darts) {
    if (!d.on) continue;
    d.age += dt; d.life -= dt;
    const t = d.tgt; let sp = d.v.length();
    /* motor, then coast */
    if (d.burn > 0) { d.burn -= dt; sp = Math.min(DART_TOP, sp + DART_THRUST * dt); } else sp = Math.max(0, sp - DART_DRAG * dt * (1 + Math.max(0, sp - 300) / 300));
    if (t && t.alive && d.age > .25) {
      t.incoming++;
      const dist = d.p.distanceTo(t.pos);
      /* lead the target (proportional-navigation feel), stronger for better shooters */
      V1.copy(t.vel).multiplyScalar(Math.min(1.6, dist / Math.max(sp, 1)) * .9).add(t.pos).sub(d.p).normalize();
      V2.copy(d.v).normalize(); const ang = V2.angleTo(V1);
      const gK = d.owner && d.owner.bot ? .78 + DIFFS[d.owner.diff].dart * .22 : 1;
      const maxTurn = DART_G * gK / Math.max(sp, 120) * dt, turn = Math.min(ang, maxTurn);
      if (ang > 1e-4) V2.lerp(V1, Math.min(1, turn / ang)).normalize();
      /* pulling g costs energy */
      sp = Math.max(0, sp - (turn / Math.max(dt, 1e-4)) * sp * .055 * dt);
      d.v.copy(V2).multiplyScalar(sp);
      /* proximity fuse: closest approach during this frame, so fast darts can't skip past a jet between frames */
      { V3.copy(d.p).sub(t.pos); V4.copy(d.v).sub(t.vel); const vv = V4.lengthSq(), tc = vv > 0 ? cl(-V3.dot(V4) / vv, 0, dt) : 0;
        if (V3.addScaledVector(V4, tc).length() < 18) { dartBoom(d, t); continue; } }
      /* out of energy, or overshot and pointing away: it goes ballistic */
      if ((sp < DART_MIN && d.burn <= 0) || (ang > 1.9 && d.age > 1.2)) {
        if (t.me && !d.vis) { if (typeof bigMsg === 'function') bigMsg('MISSILE EVADED', sp < DART_MIN ? 'It ran out of energy' : 'It overshot', 1.2); if (typeof stat === 'function') stat('evades', 1); }
        d.tgt = null;
      }
    } else {
      d.v.multiplyScalar(sp / Math.max(d.v.length(), 1));
      if (d.burn <= 0) d.v.y -= 9.8 * dt;
    }
    if (sp < 60 && d.burn <= 0) d.life = Math.min(d.life, .4);
    d.p.addScaledVector(d.v, dt);
    d.spr.position.copy(d.p); d.spr.scale.setScalar(d.burn > 0 ? 4.5 + Math.sin(d.age * 40) * 1 : 1.5);
    if (d.trail && typeof trailPush === 'function') trailPush(d.trail, d.p, true);
    const gy = typeof groundY === 'function' ? groundY(d.p.x, d.p.z) : -1e9;
    let hitWorld = d.p.y < gy + 1;
    if (!hitWorld && typeof worldHit === 'function' && (!WORLD.tallest || d.p.y < WORLD.tallest + 5)) hitWorld = worldHit(d.p, 3, d.vis ? 0 : 40, d.owner ? d.owner.id : 0);
    // unguided darts also burst near any enemy jet
    if (!hitWorld && !d.tgt && d.owner && d.age > .3) for (const c of PLAY.crafts) if (c.alive && isFoe(d.owner, c) && c.pos.distanceToSquared(d.p) < 196) { dartBoom(d, c); break; }
    if (!d.on) continue;
    if (hitWorld || d.life <= 0) { dartEnd(d, hitWorld); }
  }
}
function dartBoom(d, t) {
  if (!d.vis) { damage(t, d.dmg, d.owner, 'dart'); if (d.owner && d.owner.me) { stat('dartHits', 1); if (PLAY.stats) PLAY.stats.dartHits++; } }
  dartEnd(d, true);
}
function dartEnd(d, boom) {
  d.on = false; d.spr.visible = false;
  if (d.trail && typeof trailKill === 'function') trailKill(d.trail); d.trail = null;
  if (boom) {
    if (typeof fxExplosion === 'function') fxExplosion(d.p, 13, '#ffb347');
    else if (typeof fxFlash === 'function') fxFlash(d.p, 8, '#ffd9a0');
    if (typeof fxBurst === 'function') fxBurst(d.p, 20, '#ffcf8a', 60);
    if (typeof SFX === 'function') SFX('explode', { pos: d.p, vol: .7 });
    const me = PLAY.me; if (me && me.alive && me.pos.distanceTo(d.p) < 220) shake(.5);
  }
}
/* ---------- damage, takedowns and respawns ---------- */
function damage(t, amt, by, kind) {
  if (!t.alive || t.invT > 0 || PLAY.state !== 'play') return;
  // online: whoever owns the jet decides; the shooter only reports
  if (by && by.me) { stat('hits', 1); PLAY.stats.hits++; }
  if (PLAY.online && t.owner !== NET.id) { if (typeof netDamage === 'function') netDamage(t, amt, by, kind); if (by && by.me) hitMark(t, false); return; }
  applyDamage(t, amt, by, kind);
}
function applyDamage(t, amt, by, kind) {
  if (!t.alive || t.invT > 0) return;
  if (t.me && PLAY.godMode) amt = 0;
  if (t.me && PLAY.tutorial) amt *= .2;
  t.dmgT = 0; if (by) { t.hitBy = t.hitBy.filter(h => h.c !== by && G.t - h.t < 10); t.hitBy.push({ c: by, t: G.t }); }
  t.hp -= amt;
  if (t.me) { shake(kind === 'dart' ? .7 : kind === 'debris' ? .5 : .12); PLAY.dmgFlash = Math.min(1, (PLAY.dmgFlash || 0) + (kind === 'dart' ? .6 : kind === 'debris' ? .35 : .12)); if (typeof SFX === 'function') SFX('hullHit', { vol: .6 }); }
  if (by && by.me) hitMark(t, false);
  if (t.hp <= 0) killCraft(t, by, kind);
}
function hitMark(t, kill) { PLAY.hitT = G.t; PLAY.hitKill = kill; if (typeof SFX === 'function' && !kill) SFX('hit', { vol: .35 }); }
function killCraft(v, by, kind) {
  if (!v.alive) return;
  v.alive = false; v.hp = 0; v.deaths++; v.streak = 0; v.wreckT = 2.6; v.wreckPos = v.pos.clone(); v.wreckVel = v.vel.clone(); v.wreckSpin = (R() - .5) * 4;
  v.respawnT = PLAY.respawnDelay ?? 3.5; v.lock.tgt = null; v.lock.k = 0;
  /* non-graphic break-up: a flash, a shower of sparks, smoke and a few tumbling parts */
  const col = (v.jet.look && v.jet.look.col && v.jet.look.col[0]) || '#9aa3ab';
  /* at (or just above) the surface it's an impact: a splash and a fireball on the water, or a fireball and dust on land.
     In the air the aircraft blows apart and its burning wreck falls until it hits the ground or the sea */
  const gy = typeof groundY === 'function' && WORLD ? groundY(v.pos.x, v.pos.z) : -1e9, wl = WORLD && WORLD.water !== null && WORLD.water !== undefined ? WORLD.water : null;
  const wet = wl !== null && gy <= wl + .6, surf = wet ? wl : gy, big = v.drone && v.dk === 'd0' ? 20 : 26;
  if (v.pos.y - surf < 25 && typeof fxSurfaceImpact === 'function') { fxSurfaceImpact(V1.set(v.pos.x, Math.max(surf, v.pos.y - 2), v.pos.z), big * 1.25, wet ? wl : null); v.wreckT = 0; if (v.obj) v.obj.visible = false; }
  else {
    if (typeof fxBigBoom === 'function') fxBigBoom(v.pos, v.vel, col, big);
    else if (typeof fxFlash === 'function') fxFlash(v.pos, 14, '#ffe2b0');
    wreckSpawn(v);
  }
  if (typeof SFX === 'function') { SFX('bigExplode', { pos: v.pos }); setTimeout(() => { if (PLAY) SFX('explode', { pos: v.wreckPos || v.pos, vol: .6 }); }, 280); }
  const me = PLAY.me; if (me && me.alive && me !== v) { const dd = me.pos.distanceTo(v.pos); if (dd < 1500) shake(Math.min(1.6, 1.7 - dd / 950)); }
  const crash = !by || by === v;
  if (by && by !== v) {
    by.kills++; by.streak++; by.score += PLAY.killScore ?? 100; if (by.me) { stat('kills', 1); statMax('bestStreak', by.streak); hitMark(v, true); if (typeof SFX === 'function') SFX('hit', { vol: .8, rate: .7 }); }
    if (PLAY.modeDef.team && by.team >= 0) PLAY.teams[by.team] += 1;
    for (const h of v.hitBy) if (h.c !== by && G.t - h.t < 10 && h.c.alive !== undefined) { h.c.assists++; h.c.score += 50; }
  } else if (v.me) stat('crashes', 1);
  if (v.me) { if (typeof alarmStop === 'function') alarmStop(); }
  const verb = kind === 'dart' ? 'hit with a missile' : v.drone ? 'took down' : 'scored on';
  if (typeof killFeed === 'function') killFeed(crash ? `<b style="color:${nameCol(v)}">${esc(v.name)}</b> ${kind === 'bounds' ? 'left the area' : esc(v.crashWhy || 'crashed')}` : `<b style="color:${nameCol(by)}">${esc(by.name)}</b> <span class="kf-v">${verb}</span> <b style="color:${nameCol(v)}">${esc(v.name)}</b>`);
  if (by && by.me) { if (v.drone) stat('drones', 1); if (typeof radio === 'function' && R() < .3) radio('Range control', pick(['Target down. Nice shooting.', 'Good hit, drone is down.', 'Splash one target drone.', 'Clean shot.'])); }
  v.crashWhy = '';
  if (PLAY.md.onKill) PLAY.md.onKill(v, by);
  if (PLAY.online && typeof netKill === 'function' && v.owner === NET.id) netKill(v, by, kind);
}
const nameCol = c => !c ? '#fff' : PLAY.modeDef.team ? (c.team === 1 ? '#ff8f7a' : '#8fc3ff') : c.me ? '#f2b544' : '#d7dde3';
/* the burning wreck of a destroyed aircraft: its own (cheap) model, so it keeps falling after the pilot respawns. It tumbles,
   streams fire and smoke, and explodes when it reaches the ground or the sea */
function wreckSpawn(v) {
  if (typeof makeJet !== 'function' || CB.wrecks.length >= 8) { if (v.obj) v.obj.visible = false; v.wreckT = 0; return; }
  let o = null; try { o = makeJet(v.jet.id, v.look, 2); } catch (e) { o = null; }
  if (o) { o.position.copy(v.pos); o.quaternion.copy(v.q); G.scene.add(o); if (o.userData.setFx) try { o.userData.setFx({ thr: 0, boost: false, t: G.t, bank: 0, dmg: 1, gear: 0 }); } catch (e) { /* no fx */ } }
  CB.wrecks.push({ obj: o, p: v.pos.clone(), v: v.vel.clone().multiplyScalar(.55).add(V1.set(rr(-8, 8), rr(0, 10), rr(-8, 8))), q: v.q.clone(), ax: new THREE.Vector3(rr(-1, 1), rr(-.4, .4), rr(-1, 1)).normalize(), w: rr(1.2, 3), t: 0, e: 0, size: v.drone ? 8 : 11 });
  if (v.obj) v.obj.visible = false; v.wreckT = 0;
}
function wreckKill(w) { if (w.obj) { G.scene.remove(w.obj); if (typeof disposeJet === 'function') disposeJet(w.obj); w.obj = null; } }
function stepWrecks(dt) {
  for (let i = CB.wrecks.length - 1; i >= 0; i--) {
    const w = CB.wrecks[i]; w.t += dt;
    w.v.y -= 9.8 * dt; w.v.multiplyScalar(Math.exp(-.12 * dt)); w.p.addScaledVector(w.v, dt);
    QQ.setFromAxisAngle(w.ax, w.w * dt); w.q.premultiply(QQ);
    if (w.obj) { w.obj.position.copy(w.p); w.obj.quaternion.copy(w.q); }
    w.e -= dt; if (w.e <= 0 && typeof fxWreckTrail === 'function') { w.e = .045; fxWreckTrail(w.p, w.size); }
    const gy = typeof groundY === 'function' && WORLD ? groundY(w.p.x, w.p.z) : -1e9, wl = WORLD && WORLD.water !== null && WORLD.water !== undefined ? WORLD.water : null, wet = wl !== null && gy <= wl + .6;
    /* the surface first (the sea counts as solid for scenery collisions, which would turn a splash into a land impact) */
    const surf = wet ? wl : gy, down = w.p.y <= surf + 1, hitObj = !down && w.p.y > surf + 3 && typeof worldCollide === 'function' && w.t > .3 && worldCollide(w.p, 3);
    if (down || hitObj || w.t > 40) {
      if (w.t <= 40 && typeof fxSurfaceImpact === 'function') fxSurfaceImpact(V1.set(w.p.x, hitObj ? w.p.y : surf, w.p.z), w.size * 3, down && wet ? wl : null);
      const me = PLAY && PLAY.me; if (me && me.alive && me.pos.distanceTo(w.p) < 900) shake(.5);
      wreckKill(w); CB.wrecks.splice(i, 1);
    }
  }
}
// keeps a destroyed jet falling and smoking for a moment, then hides it
function wreckStep(c, dt) {
  if (c.wreckT <= 0) return;
  c.wreckT -= dt; c.wreckVel.y -= 30 * dt; c.pos.addScaledVector(c.wreckVel, dt);
  QQ.setFromAxisAngle(V1.set(0, 0, 1), c.wreckSpin * dt); c.q.multiply(QQ);
  if (c.obj) { c.obj.position.copy(c.pos); c.obj.quaternion.copy(c.q); }
  if (typeof fxSmoke === 'function' && R() < .6) fxSmoke(c.pos, 6, true);
  const gy = typeof groundY === 'function' ? groundY(c.pos.x, c.pos.z) : -1e9;
  if (c.pos.y < gy + 1 || c.wreckT <= 0) { c.wreckT = 0; if (c.obj) c.obj.visible = false; if (c.pos.y < gy + 2) { if (typeof fxBurst === 'function') fxBurst(c.pos, 16, '#ffcf8a', 40); if (typeof fxDust === 'function') fxDust(c.pos, 20); if (typeof fxSmoke === 'function') fxSmoke(c.pos, 9, true); } }
}
function respawnCraft(c) {
  const sp = (PLAY.md.spawnFor && PLAY.md.spawnFor(c)) || pickSpawn(c);
  c.alive = true; c.hp = c.spec.hp; c.darts = c.spec.darts; c.boost = c.spec.boostCap; c.heat = 0; c.overheat = 0; c.invT = 2.5; c.hitBy = []; c.flightT = 0; c.dmgT = 9;
  placeCraft(c, sp); if (c.prevPos) c.prevPos.copy(c.pos);
  if (c.obj) c.obj.visible = !(c.me && CAM.mode === 'cockpit');
  if (c.me) { if (typeof SFX === 'function') SFX('respawn'); CAM.off.set(0, 8, 40); camApplyMode(); }
}
// a spawn point away from enemies (and near teammates in team modes)
function pickSpawn(c) {
  const sps = WORLD.spawns; let best = sps[0], bs = -1e9;
  for (const sp of sps) {
    let s = R() * 300, minE = 1e9;
    for (const o of PLAY.crafts) { if (o === c || !o.alive) continue; const d = o.pos.distanceTo(sp.p); if (isFoe(c, o)) minE = Math.min(minE, d); else if (PLAY.modeDef.team) s -= d * .1; }
    s += Math.min(minE, 3000);
    if (s > bs) { bs = s; best = sp; }
  }
  return best;
}
