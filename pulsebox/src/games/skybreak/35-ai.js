/* ---------- AI: unmanned drones and rival racers ----------
   An AI picks a wanted direction every frame and the shared steering (aimSteer in 20-flight) flies it there, so it obeys
   exactly the same flight model as players (always airborne: drones never land). Priorities: don't hit the ground or
   scenery > stay inside the map > dodge missiles > the mode's objective (race gates, drone patrol lines) > engage (lead
   pursuit, fire when lined up, missiles when locked; target drones (passive) never engage) > wander.
   Difficulty (DIFFS) sets aim, reaction time, turn strength, dodging and missile use; the persona (PERSONAS) sets how
   aggressive, how far they like to engage from, whether they show off, break off when damaged, or stick to teammates. */
const AIV = { a: null, b: null, c: null, esc: null };
function aiInit() { AIV.a = new THREE.Vector3(); AIV.b = new THREE.Vector3(); AIV.c = new THREE.Vector3(); AIV.d = new THREE.Vector3(); }
function brainOf(c) {
  if (!c.brain) c.brain = { mode: 'fight', t: 0, tgt: null, retgt: 0, jinkT: 0, jink: new THREE.Vector3(), flairT: rr(8, 20), flair: 0, flairDir: 1, ext: 0, wander: new THREE.Vector3(rr(-1, 1), 0, rr(-1, 1)).normalize(), wT: 0, err: new THREE.Vector3(), errT: 0, lastHp: c.hp, avoid: 0 };
  return c.brain;
}
function aiStep(c, dt) {
  const B = brainOf(c), D = DIFFS[c.diff] || DIFFS.normal, P = c.persona || PERSONAS[0], k = c.ctl;
  B.t += dt; k.fire = false; k.boost = false; k.mslEdge = false; k.thr = .85;
  if (!c.alive) return;
  const want = AIV.a.copy(c.fwd);
  let agg = 1, mode = '';
  // 1. ground and scenery ahead
  AIV.esc = null;
  const danger = aiDanger(c);
  if (danger && AIV.esc) {
    /* solid scenery ahead (towers, arches, floating islands): turn away from its surface instead of only climbing */
    B.avoid = .8; const n = AIV.esc;
    want.copy(c.fwd).addScaledVector(n, -Math.min(0, c.fwd.dot(n)) * 1.6).addScaledVector(n, .9);
    if ((c.agl ?? 500) < 120) want.y = Math.max(want.y, .3);
    want.normalize(); k.thr = .85; mode = 'avoid';
  } else if (danger) {
    B.avoid = PLAY.noGuns ? .2 : .8;
    want.copy(c.fwd); want.y = Math.max(want.y, .2) + danger; want.normalize();
    if (danger > .8) { want.set(c.fwd.x * .3, 1, c.fwd.z * .3).normalize(); }
    k.thr = 1; mode = 'avoid';
  } else if (B.avoid > 0) { B.avoid -= dt; want.copy(c.fwd); want.y = Math.max(want.y, .15); want.normalize(); mode = 'avoid'; }
  // 2. map edges and ceiling
  const W = WORLD, r = Math.hypot(c.pos.x, c.pos.z);
  if (!mode && (r > W.size * .9 || c.pos.y > W.ceil - 150)) {
    want.set(-c.pos.x, 0, -c.pos.z).normalize(); want.y = c.pos.y > W.ceil - 150 ? -.4 : (c.agl ?? 500) < 300 ? .25 : 0; want.normalize(); mode = 'edge';
  }
  // 3. incoming missiles: break hard across the missile's path, boost
  if (!mode && c.incoming > 0 && R() < D.dodge * dt * 6) { B.jinkT = 1.2 + R(); B.jink.copy(c.right).multiplyScalar(R() < .5 ? -1 : 1).addScaledVector(c.up, rr(-.3, .6)).normalize(); }
  if (!mode && B.jinkT > 0) { B.jinkT -= dt; want.copy(B.jink); k.boost = true; k.thr = 1; mode = 'jink'; }
  // being shot from behind makes careful bots jink too
  if (!mode && c.dmgT < .3 && c.hp < B.lastHp && R() < D.dodge * .35) { B.jinkT = .8 + R() * .6; B.jink.copy(c.right).multiplyScalar(R() < .5 ? -1 : 1).addScaledVector(c.up, rr(-.2, .5)).normalize(); }
  B.lastHp = c.hp;
  // 4. mode objectives
  if (!mode && PLAY.md.botGoal) { B.goalThr = undefined; B.goalBoost = undefined; const g = PLAY.md.botGoal(c, AIV.b); if (g) { want.copy(g); mode = 'goal'; k.thr = B.goalThr ?? 1; if (PLAY.noGuns) { k.boost = B.goalBoost ?? (c.boost > c.spec.boostCap * .35 && want.angleTo(c.fwd) < .25); } } }
  // 5. fight
  if (!c.passive && (mode === '' || mode === 'goal' && !PLAY.noGuns)) {
    B.retgt -= dt;
    if (B.retgt <= 0 || !B.tgt || !B.tgt.alive) { B.tgt = aiPickTarget(c, P); B.retgt = rr(1.5, 3.5) + D.react; }
    const t = B.tgt;
    // damaged and cautious: break off and extend for a while
    if (t && c.hp < c.spec.hp * .35 && R() < P.cow * dt * 2 && B.ext <= 0) B.ext = rr(4, 7);
    if (B.ext > 0 && !mode) { B.ext -= dt; want.copy(c.pos).sub(t ? t.pos : AIV.c.set(0, c.pos.y, 0)).setY(0).normalize(); want.y = B.extUp ?? .1; want.normalize(); k.boost = c.boost > 1; k.thr = 1; mode = 'extend'; }
    if (t && mode !== 'extend' && (mode === '' || c.pos.distanceTo(t.pos) < 700)) {
      const d = c.pos.distanceTo(t.pos), tt = d / (900 + c.spd);
      const aimP = AIV.c.copy(t.vel).multiplyScalar(tt * D.lead).add(t.pos);
      // aim wobble: worse bots wander around the lead point
      B.errT -= dt; if (B.errT <= 0) { B.errT = rr(.4, 1.1); B.err.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar((1 - D.aim) * 60 + 4); }
      aimP.add(B.err);
      want.copy(aimP).sub(c.pos).normalize();
      const off = want.angleTo(c.fwd);
      // stay at the persona's favourite range: too close behind a slow target, ease off the throttle
      V4.copy(t.pos).sub(c.pos).normalize(); const behind = V4.dot(t.fwd) > .3;
      k.thr = d < P.keep * .5 && behind ? .45 : d > P.keep * 1.6 ? 1 : .85;
      if (d > 1500 && c.boost > c.spec.boostCap * .5) k.boost = true;
      if (!PLAY.noGuns && c.armed !== false && c.spec.gunRate > 0 && PLAY.state === 'play' && d < 1150 && off < .1 + (1 - D.aim) * .08 && B.t > D.react) k.fire = true;
      // a turning circle that goes nowhere: break off, extend, then come back for a head-on pass
      if (d < 800 && off > .32) B.stale = (B.stale || 0) + dt; else B.stale = Math.max(0, (B.stale || 0) - dt * 2);
      if (B.stale > 4 + P.agg * 4 && B.ext <= 0) { B.stale = 0; B.ext = rr(2.5, 4); B.extUp = rr(-.05, .25); }
      if (c.lock.locked && c.darts > 0 && R() < D.dart * dt * .9) k.mslEdge = true;
      agg = .85 + P.agg * .25;
      mode = 'fight';
    }
  }
  // 6. show off between fights (loops and rolls), else wander around the middle of the map
  if (mode === '' ) {
    B.flairT -= dt;
    if (B.flairT <= 0 && P.flair > 0) { B.flair = R() < .5 ? 2.4 : 1.1; B.flairDir = R() < .5 ? 1 : -1; B.flairT = rr(6, 14) / P.flair; }
    if (B.flair > 0 && (c.agl ?? 999) > 400) { B.flair -= dt; k.pitch = B.flair > 1.2 ? 1 : 0; k.roll = B.flair <= 1.2 ? B.flairDir : 0; k.yaw = 0; c.botTgt = null; return; }
    B.wT -= dt; if (B.wT <= 0) { B.wT = rr(5, 10); B.wander.set(rr(-.6, .6) * W.size - c.pos.x, 0, rr(-.6, .6) * W.size - c.pos.z).normalize(); }
    want.copy(B.wander); want.y = cl((lp(500, 1100, .5) + (WORLD.water ?? 0) - c.pos.y) / 1500, -.3, .3); want.normalize();
    k.thr = .75;
  }
  c.botTgt = B.tgt; B.mode = mode || 'wander';
  // keep some height in a fight so bots don't skim the ground
  if (mode === 'fight' && (c.agl ?? 999) < 180) { want.y = Math.max(want.y, .25); want.normalize(); }
  // fights drift upward in turning circles: lean them back down toward the scenery
  else if ((mode === 'fight' || mode === 'extend') && (c.agl ?? 0) > 900) { want.y -= cl((c.agl - 900) / 2500, 0, .3); want.normalize(); }
  aimSteer(c, want, k, agg * (c.diff === 'easy' ? .8 : 1));
  if (c.diff === 'easy') { k.pitch *= .85; k.roll *= .85; }
}
// how urgently the bot must climb: looks ahead along its path for ground and solid scenery
const AI_TT = [.6, 1.3, 2.4, 3.6], AI_TT_LOW = [.4, .9, 1.6];
function aiDanger(c) {
  if (!WORLD) return 0;
  const v = c.vel, sp = Math.max(60, c.spd);
  let worst = 0;
  /* racing lines run low through canyons and arches: in gun-free modes bots hug the scenery much more closely */
  const low = !!(PLAY && PLAY.noGuns);
  for (const tt of (low ? AI_TT_LOW : AI_TT)) {
    const p = AIV.d.copy(c.pos).addScaledVector(v, tt);
    const gy = groundY(p.x, p.z), clear = p.y - gy, need = low ? 14 + tt * 9 : 45 + sp * .35 + tt * 25;
    if (clear < need) worst = Math.max(worst, cl((need - clear) / need, .1, 1) * (1.4 - tt * .25));
    if (typeof worldCollide === 'function' && tt < 2.5 && p.y < (WORLD.tallest || 0) + 60) {
      const h = worldCollide(p, low ? 10 + sp * .03 : 30 + sp * .08);
      if (h && !h.ground && h.n) { worst = Math.max(worst, .9); AIV.esc = h.n; }
    }
  }
  return worst;
}
function aiPickTarget(c, P) {
  let best = null, bs = 1e9;
  for (const t of PLAY.crafts) {
    if (!t.alive || !isFoe(c, t)) continue;
    const d = c.pos.distanceTo(t.pos); V4.copy(t.pos).sub(c.pos).normalize();
    let s = d + V4.angleTo(c.fwd) * 600 * (1 - P.agg * .5);
    if (P.id === 'ace') s -= t.score * 2;
    if (P.id === 'hunter' && t.me) s -= 600;
    if (P.id === 'wingman' && PLAY.modeDef.team) { for (const m of PLAY.crafts) if (m !== c && m.team === c.team && m.alive && t.botTgt === m) s -= 900; }
    if (t.invT > 0) s += 800;
    // spread the bots out: a target others already chase is a little less attractive
    for (const o of PLAY.crafts) if (o !== c && o.bot && o.botTgt === t) s += 250;
    if (s < bs) { bs = s; best = t; }
  }
  return best;
}
