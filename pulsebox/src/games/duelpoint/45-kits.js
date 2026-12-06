  /* ---------- 45 kits: the five newer operatives' abilities ----------
     NOVA (Striker)    Q Surge: 3.5 s of speed, and sprays settle twice as fast.  E Shockwave: a blast where you aim that
                       dazes whoever it catches (slow, shaky aim) and stings for 15.
     WRAITH (Phantom)  Q Shroud: 5 s nearly invisible beyond 5 m, silent feet; firing ends it.  E Ghost Step: fake
                       footsteps then a burst of fake gunfire where you aim, which rivals (and bots) hear as real.
     TALON (Tracker)   Q Recon Dart: a dart that sticks where it lands and pulses twice, revealing rivals in its sight.
                       E Snare: a trap on the floor where you aim; the first rival over it is leashed to it (48).
     EMBER (Pyre)      Q Ignite: a lobbed firebomb that leaves a burning pool (30 a second) for 5 s.  E Heat Haze: a
                       line of amber haze across your view that blocks sight for 10 s.
     AXIOM (Engineer)  Q Sentry: a turret that guards a 90 degree arc, locks on, then fires (48).
                       E Tripwire: a wire across a doorway; a rival who crosses it sets off a burst (48).
     The things they leave in the world live in M.kit and are stepped by stepKits. Like damage, every effect on a fighter
     is worked out on that fighter's own device: a trap or mine that goes off there tells the others, so all screens agree. */
  const KIT_N = { fires: [], darts: [], bombs: [], waves: [], mines: [], snares: [], sentries: [], lures: [], locks: [], bolts: [], lobs: [], decoys: [], glooms: [], fields: [], eyes: [], beacons: [], sunders: [], hexes: [], lines: [], lenses: [], houses: [], devs: [], wires: [], cans: [], packs: [], balls: [], zaps: [], shades: [], fwalls: [], magma: [], blobs: [], nulls: [], flowers: [] };
  const freshKit = () => Object.assign(Object.fromEntries(Object.keys(KIT_N).map(k => [k, []])), { held: {} });   // (held: a picked-up sentry's health, for when it goes down again)
  const enemyOf = (a, b) => a.team !== b.team;
  const kitId = (f, k) => f.key + ':' + k + ':' + M.round;
  // where an ability goes, worked out on the caster's device; returns the data every device applies
  function kitAim(f, key, d, S, alt) {
    const e = eyeY(f), reach = (max, back = .6) => Math.max(1, Math.min(S.hit ? max : S.dist, max) - back);
    if (key === 'novae') { const sp = alt ? 13 : 24; return { x: f.x + d[0] * .5, y: e - .1 + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp + f.vx * .3, vy: d[1] * sp + (alt ? 2.2 : 2.8), vz: d[2] * sp + f.vz * .3 }; }   // Shockwave: a ball thrown along the view (the other click: a short lob)
    if (key === 'wraithe') { const L = Math.hypot(d[0], d[2]) || 1; return { x: f.x, z: f.z, dx: d[0] / L, dz: d[2] / L }; }   // Mirage: it runs the way you look
    if (key === 'talonq') { const q = finite(f.drawQ) ? f.drawQ : 1, sp = lp(14, 46, q); return { x: f.x + d[0] * .5, y: e + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp, vy: d[1] * sp + lp(1.5, .5, q), vz: d[2] * sp, g: lp(16, 2.5, q), b: drawB('q', q) }; }   // drawn: faster, flatter and bouncier the longer the pull
    if (key === 'talonx') return bowPath(f, d);
    if (key === 'talone') { const dd = Math.min(reach(SNARE.reach, .4), SNARE.reach); return { x: f.x - Math.sin(f.yaw) * dd, z: f.z - Math.cos(f.yaw) * dd }; }
    if (key === 'emberq') { const sp = alt ? 8.5 : 15; return { x: f.x + d[0] * .5, y: e - .1 + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp + f.vx * .4, vy: d[1] * sp + (alt ? 2.2 : 3), vz: d[2] * sp + f.vz * .4 }; }   // the other click: a short underhand lob
    if (key === 'embere') return { x: f.x - Math.sin(f.yaw) * .9, z: f.z - Math.cos(f.yaw) * .9, a: f.yaw };   // Firewall: it starts just ahead and runs out along your view
    if (key === 'axiomq') { const fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw), dd = walkLine(f.x, f.z, f.x + fx * 1.4, f.z + fz * 1.4) ? 1.4 : .6; return { x: f.x + fx * dd, z: f.z + fz * dd, yaw: f.yaw }; }
    if (key === 'axiome') return wireAim(f, d, S);   // (48: across the doorway you look at, or nowhere)
    // the ultimates
    if (key === 'vexx') { const dd = Math.max(2, Math.min(S.hit ? S.dist : S.dist, 30) - .8); let x = f.x + d[0] * dd, z = f.z + d[2] * dd; const [ci, cj] = nearestNav(x, z); x = (ci + .5) * CS; z = (cj + .5) * CS; return { x, z }; }
    if (key === 'emberx') { const sp = alt ? 9.5 : 17; return { x: f.x + d[0] * .5, y: e - .1 + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp + f.vx * .4, vy: d[1] * sp + (alt ? 2.5 : 3.5), vz: d[2] * sp + f.vz * .4 }; }
    if (key === 'axiomx') return { x: f.x, z: f.z };
    const r = kitAim2(f, key, d, S, alt); return r === undefined ? {} : r;   // (46: the C abilities and Vanta)
  }
  // Shockwave's circles: biggest first. A shock: rivals inside, in sight of its middle, are dazed and stung
  const ZAP_R = [4.5, 3.6, 2.8], ZAP_DMG = 12;
  function zapShock(Z) {
    Z.shot = true; Z.after = 0;
    for (const v of localFs()) { if (!v.alive || !enemyOf(Z.by, v) || Math.hypot(v.x - Z.x, v.z - Z.z) > Z.r || Math.abs(v.y - Z.y) > 2.2) continue;
      if (los(Z.x, Z.y + .5, Z.z, v.x, v.y + 1, v.z, false) < Math.hypot(v.x - Z.x, v.y + .5 - Z.y, v.z - Z.z) - .4) continue;
      v.daze = Math.max(v.daze, 2); applyDamage(v, ZAP_DMG, Z.by, false, 'shockwave'); if (v === me()) say('SHOCKED', WARN); }
    emit('zapShock', Z);
  }
  /* Talon's ult bow: the shot goes along the aim through up to BOW_WALLS walls (the outline while drawing shows where), and
     everyone of the other side within BOW_R of that line is hit for BOW_DMG */
  const BOW_SHOTS = 3, BOW_WALLS = 4, BOW_R = .9, BOW_DMG = 150, BOW_L = 90;
  function bowPath(f, d) {
    const o = [f.x, eyeY(f) - .05, f.z]; let s = 0, walls = 0, inside = false, L = BOW_L;
    while (s < BOW_L) { s += .25; const x = o[0] + d[0] * s, y = o[1] + d[1] * s, z = o[2] + d[2] * s, solid = y < 0 || solidAt(x, z, y - .05);
      if (solid && !inside) { walls++; if (walls > BOW_WALLS) { L = s; break; } } inside = solid; }
    return { x: o[0], y: o[1], z: o[2], dx: d[0], dy: d[1], dz: d[2], L };
  }
  function bowBlast(f, d) {
    const K2 = M.kit, o = [d.x, d.y, d.z], dir = [d.dx, d.dy, d.dz]; K2.bolts.push({ a: o, b: [o[0] + dir[0] * d.L, o[1] + dir[1] * d.L, o[2] + dir[2] * d.L], t: .7, by: f, big: true }); emit('bowBlast', f, o, dir, d.L);
    for (const v of localFs()) { if (!enemyOf(f, v)) continue;
      for (const hy of [eyeY(v) - .05, v.y + 1.05, v.y + .5]) { const px = v.x - o[0], py = hy - o[1], pz = v.z - o[2], along = px * dir[0] + py * dir[1] + pz * dir[2]; if (along < 0 || along > d.L) continue;
        if (Math.hypot(px - dir[0] * along, py - dir[1] * along, pz - dir[2] * along) < BOW_R) { applyDamage(v, BOW_DMG, f, false, 'piercer'); break; } } }
  }
  /* Ember. Firewall: a sheet of flame FWALL.len long; Inferno's eruption: MAGMA. All his fire (not the flash) heals him a
     little each quarter second he stands in it */
  // how far a point is from a Firewall's line of flame
  function fwallDist(W, x, z) { let b = 1e9; const P = W.pts; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[i + 1] || (W.grow && W.hx != null ? [W.hx, W.hz] : a), ux = c[0] - a[0], uz = c[1] - a[1], L2 = ux * ux + uz * uz, t = L2 ? cl(((x - a[0]) * ux + (z - a[1]) * uz) / L2, 0, 1) : 0; b = Math.min(b, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t)); } return b; }
  const FWALL = { len: 14, thick: .75, T: 9, dmg: 3, v: 15, turn: 2.8, seg: .6, cloud: 2.2 }, MAGMA = { wait: .55, n: 6, r: 7, up: 7, fly: .9, pr: 1.7, pt: 5 }, EMBER_HEAL = 3;
  function emberHeal(v) { if (v.op !== 'ember' || !v.alive || v.hp >= 100) return; v.hp = Math.min(100, v.hp + EMBER_HEAL); v.healFx = M.time; }
  /* Axiom's Lockdown: R is how far the bubble reaches, wind the count, T how long a rival stays hacked */
  const HACK = { R: 30, wind: 10, T: 7 }, NULL_T = 4.5;   // (NULL_T: how long Vanta's Sunder nullifies)
  function hackFighter(v) { v.hack = HACK.T; v.hackAt = M.time; v.scoped = 0; v.burst = null; if (v.rdy) unready(v); if (v.slot === 1 && !v.net) switchTo(v, v.guns[2] ? 2 : 3); emit('hacked', v); }
  // the ability itself, the same on every device
  function kitApply(f, key, d) {
    const K2 = M.kit || (M.kit = freshKit());
    if (key === 'novaq') { f.surge = 3.5; return true; }
    if (key === 'novae') { if (![d.x, d.y, d.z, d.vx, d.vy, d.vz].every(Number.isFinite)) return false; const B = { x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, t: 0, n: 0, by: f }; K2.balls.push(B); emit('ballThrow', B); return true; }
    if (key === 'wraithq') { f.cloak = 3.4; return true; }
    if (key === 'wraithe') { const D = { id: kitId(f, 'e') + ':' + Math.round(M.time * 10), x: d.x + d.dx * .8, z: d.z + d.dz * .8, dx: d.dx, dz: d.dz, t: 4, T: 4, by: f, seen: {}, walkT: 0 }; D.y = hAt(D.x, D.z); K2.decoys.push(D); emit('decoy', D); return true; }
    if (key === 'talonq') { if (![d.x, d.y, d.z, d.vx, d.vy, d.vz].every(finite)) return false; K2.darts.push({ x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, g: finite(d.g) ? cl(d.g, 1, 20) : 4, b: cl(d.b | 0, 0, 2), stuck: -1, pulses: 0, by: f }); emit('bowShot', f, 'q'); return true; }
    if (key === 'talone') return placeSnare(f, d);   // (48)
    if (key === 'emberq') { K2.bombs.push({ x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, t: 0, by: f }); return true; }
    if (key === 'embere') { if (![d.x, d.z, d.a].every(finite)) return false; const y = hAt(d.x, d.z) > 2 ? 0 : hAt(d.x, d.z);
      const W = { x: d.x, z: d.z, y, pts: [[d.x, d.z]], h: d.a, s: 0, grow: true, cs: 0, t: FWALL.T, T: FWALL.T, by: f, tick: 0, ver: 0 }; K2.fwalls.push(W); emit('fwall', W); return true; }   // Firewall: a line of flame that runs out ahead and bends as you turn (walk and shoot through it, not see through it)
    if (key === 'axiomq') return placeSentry(f, d);   // (48)
    if (key === 'axiome') return placeWire(f, d);   // (48)
    // the ultimates
    if (key === 'vexx') { if (![d.x, d.z].every(Number.isFinite)) return false; const y = hAt(d.x, d.z); f.veil = { t: VEIL_T, T: VEIL_T, x: d.x, y, z: d.z, fx: f.x, fy: f.y, fz: f.z }; f.rdy = null; f.scoped = 0; f.reloadT = 0;
      if (!f.net) { f.x = d.x; f.y = y; f.z = d.z; f.vx = f.vy = f.vz = 0; } emit('veilStart', f, f.veil); if (f === me()) say('NIGHTWALK', OPS.vex.col); return true; }
    if (key === 'irisx') { for (const q of M.fs) if (enemyOf(f, q)) q.reveal = Math.max(q.reveal, 6); for (const q of M.fs) if (enemyOf(f, q)) q.seenUlt = true; if (f === me()) say('ALLSIGHT', OPS.iris.col); return true; }   // (the rivals: YOU ARE SEEN, flashing red until it wears off: 92-hud)
    if (key === 'bastionx') { f.hp = 100; f.sh = Math.max(f.sh, 50); f.guard = 8; if (f === me()) say('BULWARK', OPS.bastion.col); return true; }
    if (key === 'novax') { f.surge = 10; f.od = 10; if (f === me()) say('OVERDRIVE', OPS.nova.col); return true; }
    if (key === 'wraithx') { f.cloak = 8; f.phase = 8; if (f === me()) say('PHASE', OPS.wraith.col); return true; }
    if (key === 'talonx') { if (![d.x, d.y, d.z, d.dx, d.dy, d.dz, d.L].every(finite)) return false;
      if (!f.bot && !f.ultBow) f.ultBow = { left: BOW_SHOTS, until: M.time + 12 }; if (f.ultBow) { f.ultBow.left--; if (f.ultBow.left <= 0) f.ultBow = null; else if (!f.net) f.rdy = 'x'; }   // (three shots; the bow stays up for the next)
      bowBlast(f, d); return true; }
    if (key === 'emberx') { K2.bombs.push({ x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, t: 0, by: f, big: true }); return true; }
    if (key.startsWith('meridian')) return meridianApply(f, key, d);   // (49: Meridian)
    if (key.endsWith('c') || key.startsWith('vanta') || key.startsWith('tessel')) return kitApply2(f, key, d);
    if (key === 'axiomx') { if (![d.x, d.z].every(finite)) return false; K2.locks.push({ x: d.x, z: d.z, y: hAt(d.x, d.z), t: HACK.wind, T: HACK.wind, R: HACK.R, by: f, sec: Math.ceil(HACK.wind) }); if (me().team !== f.team && Math.hypot(me().x - d.x, me().z - d.z) < HACK.R + 6) say('LOCKDOWN INCOMING', WARN); return true; }
    return false;
  }
  // Mirage popped by whoever shot it (or a bot that fell for it): they are blinded and marked; decided where they are run
  function decoyPop(D, v, fromNet) { if (!D || D.popped) return; D.popped = true; D.t = 0; emit('decoyPop', D, v);
    if (v && !v.net) { v.flash = Math.max(v.flash, 1.8); v.reveal = Math.max(v.reveal, 2.5); v.mirageT = M.time + 1.8; if (v === me()) M.say = null; }   // (no message: the flash says it, and it wipes what was on the screen)
    if (!fromNet) net({ t: 'dk', id: D.id, v: v ? v.key : '' }); }
  // a shot at the copy: a box the size of a fighter where it stands
  function decoyShot(f, S) { const K2 = M.kit; if (!K2 || !K2.decoys.length) return false;
    for (const D of K2.decoys) { if (D.popped || !enemyOf(D.by, f)) continue; const t = rayBox(S.o, S.d, [D.x - .32, D.y, D.z - .32], [D.x + .32, D.y + 1.85, D.z + .32]); if (t > 0 && t < S.dist) { decoyPop(D, f, false); return true; } }
    return false; }
  // the fighters this device is in charge of
  const localFs = () => M.fs.filter(v => !v.net && v.alive);
  // a trap set off (a Snare, a Tripwire, a Slow Field canister): on the victim's device first, then on every other device by message
  function kitTrip(id, vKey, fromNet) {
    const K2 = M.kit; if (!K2 || typeof id !== 'string') return;
    if (lockTrip(id, M.byKey[vKey] || null) && !fromNet) net({ t: 'kx', id, v: vKey });   // (48)
  }
  // a shot or blast against a sentry, decided by the shooter's device
  // (and a Ward Beacon, which also takes a few shots)
  function hurtSentry(s, dmg, fromNet) {
    const K2 = M.kit, bk = !!K2 && K2.beacons.includes(s); if (!K2 || !(bk || K2.sentries.includes(s)) || !(dmg > 0)) return; s.hp -= dmg; s.flash = .12; emit(bk ? 'beaconHit' : 'sentryHit', s);
    if (s.hp <= 0) { if (bk) { K2.beacons = K2.beacons.filter(q => q !== s); emit('beaconDown', s); } else { K2.sentries = K2.sentries.filter(q => q !== s); emit('sentryDown', s); } }
    if (!fromNet) net({ t: 'kd', id: s.id, d: dmg });
  }
  // the sentries rivals' shots can hit: a small box on its legs
  function sentryBoxes(f) { return M.kit ? M.kit.sentries.filter(s => enemyOf(s.by, f)).map(s => ({ s, mn: [s.x - .28, s.y, s.z - .28], mx: [s.x + .28, s.y + .95, s.z + .28] })) : []; }
  function stepKits(dt) {
    const K2 = M.kit || (M.kit = freshKit());
    for (const f of M.fs) for (const k of ['surge', 'cloak', 'daze', 'snare', 'guard', 'od', 'phase', 'lock', 'blinkLock', 'hack', 'null']) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt);
    stepKits2(dt);   // (46: the C abilities and Vanta)
    // Nightwalk: a second gathering the dark, then out of it at the far end
    // Blink: the wind-up, then there; Nightwalk: the veil runs out and Vex is really there
    for (const f of M.fs) { const B = f.blink; if (!B) continue; if (!f.alive) { f.blink = null; continue; } if ((B.t -= dt) > 0) continue; f.blink = null; const from = [f.x, f.z];
      if (!f.net) { f.x = B.x; f.y = B.y; f.z = B.z; f.vx = f.vz = 0; f.vy = 0; } f.blinkLock = BLINK_LOCK; emit('blinkEnd', f, from, [B.x, B.y, B.z]); }
    for (const f of M.fs) { const V = f.veil; if (!V) continue; if (!f.alive) { f.veil = null; continue; } if ((V.t -= dt) > 0) continue; f.veil = null; emit('veilDone', f); }
    for (const f of M.fs) if (f.chan && (f.chan.t -= dt) <= 0) { const c = f.chan; f.chan = null; if (!f.alive) continue; const from = [f.x, f.z];
      if (!f.net) { f.x = c.x; f.z = c.z; f.y = hAt(c.x, c.z); f.vx = f.vz = f.vy = 0; } emit('nightwalk', f, from, [c.x, c.z]); }
    for (const f of M.fs) if (f.ultBow && (M.time > f.ultBow.until || !f.alive)) { f.ultBow = null; if (f.rdy === 'x') f.rdy = null; f.draw = null; }   // (the ult bow lasts 12 s from its first shot)
    // Piercer: three bolts along the aim, a second apart, straight through walls
    for (const f of M.fs) { const V = f.volley; if (!V) continue; if (!f.alive) { f.volley = null; continue; } if ((V.t -= dt) > 0) continue;
      V.n--; V.t = 1; if (V.n <= 0) f.volley = null;
      const d = viewDir(f.yaw, f.pitch), o = [f.x, eyeY(f), f.z], L = 90; K2.bolts.push({ a: o, b: [o[0] + d[0] * L, o[1] + d[1] * L, o[2] + d[2] * L], t: .5, by: f }); emit('bolt', f, o, d);
      if (!f.net) for (const v of M.fs) { if (!v.alive || !enemyOf(f, v)) continue;
        for (const hy of [eyeY(v) - .05, v.y + 1.05, v.y + .5]) { const px = v.x - o[0], py = hy - o[1], pz = v.z - o[2], along = px * d[0] + py * d[1] + pz * d[2]; if (along < 0 || along > L) continue;
          const cx = px - d[0] * along, cy = py - d[1] * along, cz = pz - d[2] * along; if (Math.hypot(cx, cy, cz) < .55) { damage(v, 75, f, false, 'piercer'); break; } } } }
    K2.bolts = K2.bolts.filter(B => (B.t -= dt) > 0);
    // Lockdown: a short wind-up, then every rival in range is held
    // Lockdown: a 10 s count with a wave out to the edge each second; at nought a great wave, and every rival inside is
    // hacked for HACK.T s: no main gun, no abilities. The device is gone with it
    for (const L of K2.locks) { L.t -= dt; const sec = Math.ceil(L.t); if (sec < L.sec && L.t > 0) { L.sec = sec; emit('hackWave', L); } if (L.t > 0) continue;
      for (const v of localFs()) { if (!enemyOf(L.by, v) || Math.hypot(v.x - L.x, v.z - L.z) > L.R || Math.abs(v.y - L.y) > 8) continue; hackFighter(v); }
      L.done = true; emit('lockPop', L);
    }
    K2.locks = K2.locks.filter(L => !L.done);
    // Shockwave: a short fuse, then a blast
    for (const w of K2.waves) if ((w.t -= dt) <= 0) {
      for (const v of localFs()) { if (!enemyOf(w.by, v)) continue; const d = Math.hypot(v.x - w.x, v.y + 1 - w.y, v.z - w.z); if (d > 4.5 || los(w.x, w.y, w.z, v.x, eyeY(v) - .2, v.z, false) < d - .4) continue; v.daze = 2.5; applyDamage(v, 15, w.by, false, 'shockwave'); if (v === me()) say('DAZED', WARN); }
      emit('wavePop', w);
    }
    K2.waves = K2.waves.filter(w => w.t > 0);
    // Shockwave: an electric ball that bounces three times. Each surface it hits leaves a live circle on the ground below
    // (each smaller than the last); a circle lets its shock go when the ball hits the next surface, and the third, with the
    // ball gone, a moment after it lands. The same steps on every device; a shock is felt on the victim's own device.
    for (const B of K2.balls) {
      B.t += dt; B.vy -= LOB_G * dt; const sp = Math.hypot(B.vx, B.vy, B.vz) || 1, step = sp * dt, dx = B.vx / sp, dy = B.vy / sp, dz = B.vz / sp, hit = rayGrid(B.x, B.y, B.z, dx, dy, dz, step + .05);
      if (hit < step + .05 || B.t > 5) {
        B.x += dx * Math.max(0, hit - .1); B.y += dy * Math.max(0, hit - .1); B.z += dz * Math.max(0, hit - .1);
        const prev = K2.zaps.find(Z => Z.ball === B && !Z.shot); if (prev) zapShock(prev);
        const Z = { x: B.x, z: B.z, y: groundAt(B.x, B.z, B.y + .1), r: ZAP_R[Math.min(2, B.n)], t: 0, k: B.n, ball: B, by: B.by, shot: false, after: 0 }; K2.zaps.push(Z); B.n++; emit('ballHit', B, Z);
        if (B.n >= 3 || B.t > 5) { B.done = true; Z.fuse = .45; continue; }
        const n = rayN, dot = B.vx * n[0] + B.vy * n[1] + B.vz * n[2]; B.vx = (B.vx - 2 * dot * n[0]) * .72; B.vy = (B.vy - 2 * dot * n[1]) * .72; B.vz = (B.vz - 2 * dot * n[2]) * .72;
        if (n[1] > .5) B.vy = Math.max(B.vy, 4.2);   // (off the floor it always hops up again, so every bounce is a clear one)
      } else { B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; }
    }
    K2.balls = K2.balls.filter(B => !B.done);
    for (const Z of K2.zaps) { Z.t += dt; if (!Z.shot && ((Z.fuse != null && (Z.fuse -= dt) <= 0) || Z.t > 6)) zapShock(Z); if (Z.shot) Z.after += dt; }
    K2.zaps = K2.zaps.filter(Z => !Z.shot || Z.after < .7);
    // Mirage: the copy runs on (stopping at a wall), and a rival bot that has it in view for a moment takes it for real and fires on it
    for (const D of K2.decoys) { D.t -= dt; if (D.popped) continue; const nx = D.x + D.dx * SPD * .95 * dt, nz = D.z + D.dz * SPD * .95 * dt;
      if (!blocked(nx, nz, D.y) && Math.abs(hAt(nx, nz) - D.y) < STEP + .05) { D.x = nx; D.z = nz; D.y = hAt(nx, nz); D.walkT += dt * SPD; D.moving = true; } else D.moving = false;
      for (const v of localFs()) { if (!v.bot || !enemyOf(D.by, v) || !duelOk(D.by, v)) continue; const dd = Math.hypot(D.x - v.x, D.z - v.z); if (dd > 28 || Math.abs(angDiff(yawTo(v.x, v.z, D.x, D.z), v.yaw)) > 1.1 || !canSeePt(v, D.x, D.y + 1.3, D.z)) { D.seen[v.key] = 0; continue; }
        v.bot.last = { x: D.x, z: D.z, t: M.time }; D.seen[v.key] = (D.seen[v.key] || 0) + dt; if (D.seen[v.key] > .5) { decoyPop(D, v, false); break; } } }
    K2.decoys = K2.decoys.filter(D => D.t > 0 && !D.popped);
    // (Ghost Step's lures, from before Mirage: none are made now)
    for (const L of K2.lures) { L.t -= dt; L.step -= dt; L.loud = Math.max(0, L.loud - dt); const firing = L.t < 2;
      if (L.step <= 0) { L.step = firing ? .11 : .34; L.loud = .3; emit(firing ? 'lureShot' : 'lureStep', L); if (firing) L.shots++; if (firing && L.shots % 4 === 0) L.step = .55; } }
    K2.lures = K2.lures.filter(L => L.t > 0);
    // Recon Dart: flies, sticks, pulses twice
    for (const D of K2.darts) {
      if (D.stuck < 0) {
        D.vy -= (D.g || 4) * dt; const sp = Math.hypot(D.vx, D.vy, D.vz), step = sp * dt, dx = D.vx / sp, dy = D.vy / sp, dz = D.vz / sp, hit = rayGrid(D.x, D.y, D.z, dx, dy, dz, step + .05);
        if (hit < step + .05 && D.b > 0) { D.b--; const back = Math.max(0, hit - .06), n = rayN, dot = D.vx * n[0] + D.vy * n[1] + D.vz * n[2]; D.x += dx * back; D.y += dy * back; D.z += dz * back; D.vx = (D.vx - 2 * dot * n[0]) * .75; D.vy = (D.vy - 2 * dot * n[1]) * .75; D.vz = (D.vz - 2 * dot * n[2]) * .75; emit('dartBounce', D); }   // (a drawn dart: off the wall and on)
        else if (hit < step + .05) { D.x += dx * Math.max(0, hit - .05); D.y += dy * Math.max(0, hit - .05); D.z += dz * Math.max(0, hit - .05); D.stuck = 0; D.n = [rayN[0], rayN[1], rayN[2]]; emit('dartStick', D); }
        else { D.x += D.vx * dt; D.y += D.vy * dt; D.z += D.vz * dt; if (D.y < -5) D.stuck = 99; }
      } else {
        D.stuck += dt;
        if ((D.pulses === 0 && D.stuck > .35) || (D.pulses === 1 && D.stuck > 2.1)) {
          D.pulses++; emit('dartPulse', D);
          for (const v of M.fs) if (v.alive && enemyOf(D.by, v)) { const d = Math.hypot(v.x - D.x, v.z - D.z); if (d < 14 && los(D.x, D.y, D.z, v.x, eyeY(v) - .1, v.z) >= Math.hypot(d, eyeY(v) - D.y) - .5) { v.reveal = Math.max(v.reveal, 1.8); if (v === me()) say('YOU ARE REVEALED', WARN); } }
        }
      }
    }
    K2.darts = K2.darts.filter(D => D.stuck < 3.2);
    // Ignite: the firebomb arcs, and where it lands it burns
    for (const B of K2.bombs) {
      B.t += dt; B.vy -= 14 * dt; const sp = Math.hypot(B.vx, B.vy, B.vz) || 1, step = sp * dt, dx = B.vx / sp, dy = B.vy / sp, dz = B.vz / sp, hit = rayGrid(B.x, B.y, B.z, dx, dy, dz, step + .05);
      if (hit < step + .05 || B.t > 3) { const x = B.x + dx * Math.max(0, hit - .1), z = B.z + dz * Math.max(0, hit - .1), y = hAt(x, z); B.done = true; const fire = B.big ? { x, z, y, r: 5.5, t: 8, T: 8, by: B.by, tick: 0, big: true } : { x, z, y, r: 3.2, t: 5, T: 5, by: B.by, tick: 0 }; K2.fires.push(fire); if (B.big) K2.magma.push({ x, y, z, t: MAGMA.wait, by: B.by }); emit('fireStart', fire); }
      else { B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; }
    }
    K2.bombs = K2.bombs.filter(B => !B.done);
    // Inferno: a moment after it lands, magma bursts out of the middle and throws six gobs that each start a small fire
    for (const G2 of K2.magma) if ((G2.t -= dt) <= 0) { G2.done = true; emit('magma', G2); const a0 = (Math.abs(Math.sin(G2.x * 12.9898 + G2.z * 78.233)) * TAU) % TAU;
      for (let i = 0; i < MAGMA.n; i++) { const a = a0 + i * TAU / MAGMA.n, r = MAGMA.r + (i % 2) * 1.2, T = MAGMA.fly; K2.blobs.push({ x: G2.x, y: G2.y + .4, z: G2.z, vx: Math.cos(a) * r / T, vy: MAGMA.up, vz: Math.sin(a) * r / T, t: 0, by: G2.by }); } }
    K2.magma = K2.magma.filter(G2 => !G2.done);
    for (const B of K2.blobs) { B.t += dt; B.vy -= (2 * MAGMA.up / MAGMA.fly) * dt; const nx = B.x + B.vx * dt, nz = B.z + B.vz * dt, ny = B.y + B.vy * dt;
      if (solidAt(nx, nz, ny - .05)) { B.vx = B.vz = 0; } else { B.x = nx; B.z = nz; } B.y = ny;   // (a wall stops it going on; it falls there)
      const g0 = hAt(B.x, B.z); if ((B.vy < 0 && B.y <= g0 + .05) || B.t > 2.5) { B.done = true; const F = { x: B.x, z: B.z, y: g0, r: MAGMA.pr, t: MAGMA.pt, T: MAGMA.pt, by: B.by, tick: 0, big: true, small: true }; K2.fires.push(F); emit('fireStart', F); } }
    K2.blobs = K2.blobs.filter(B => !B.done);
    // Firewall: it burns rivals who walk through it and heals Ember standing in it
    for (const W of K2.fwalls) {
      W.t -= dt;
      if (W.grow) {   // the head runs on at FWALL.v, turning toward where Ember looks (at most FWALL.turn rad/s), until it is long enough or meets a wall
        const by = W.by; if (by && by.alive) W.h += cl(angDiff(by.yaw, W.h), -FWALL.turn * dt, FWALL.turn * dt);
        const L0 = W.pts[W.pts.length - 1], st = Math.min(FWALL.v * dt, FWALL.len - W.s), nx = W.hx == null ? L0[0] : W.hx, nz = W.hz == null ? L0[1] : W.hz, hx = nx - Math.sin(W.h) * st, hz = nz - Math.cos(W.h) * st;
        if (st <= 1e-4 || blocked(hx, hz, W.y + .3)) W.grow = false;
        else { W.s += st; W.hx = hx; W.hz = hz; if (Math.hypot(hx - L0[0], hz - L0[1]) >= FWALL.seg || W.s >= FWALL.len) { W.pts.push([hx, hz]); W.ver++; }
          if (W.s - W.cs >= FWALL.cloud || W.cs === 0) { W.cs = W.s; const sm = { x: hx, z: hz, y: hAt(hx, hz) > 2 ? 0 : hAt(hx, hz), r: 0, R: 1.6, t: W.t, T: W.t, heat: 1, fire: 1 }; M.smokes.push(sm); emit('smoke', sm); } }
        if (!W.grow && W.hx != null) { const L1 = W.pts[W.pts.length - 1]; if (L1[0] !== W.hx || L1[1] !== W.hz) { W.pts.push([W.hx, W.hz]); W.ver++; } } }
      W.tick -= dt; if (W.tick > 1e-6) continue; W.tick += .25;
      for (const v of localFs()) { if (Math.abs(v.y - W.y) > 2.5 || fwallDist(W, v.x, v.z) > FWALL.thick) continue;
        if (v === W.by) emberHeal(v); else if (enemyOf(W.by, v)) { applyDamage(v, FWALL.dmg, W.by, false, 'firewall'); if (v === me()) say('BURNING', WARN); } } }
    K2.fwalls = K2.fwalls.filter(W => W.t > 0);
    for (const F of K2.fires) {
      F.t -= dt; F.tick -= dt; if (F.tick > 1e-6) continue; F.tick += .25;
      for (const v of localFs()) if (v === F.by && Math.hypot(v.x - F.x, v.z - F.z) < F.r && Math.abs(v.y - F.y) < 1.6) emberHeal(v);   // Ember's own fire heals him
      for (const v of localFs()) if (enemyOf(F.by, v) && Math.hypot(v.x - F.x, v.z - F.z) < F.r && Math.abs(v.y - F.y) < 1.6) { applyDamage(v, F.big ? 10 : 10.5, F.by, false, F.big ? 'inferno' : 'ignite'); if (v.bot) v.bot.hitBy = { x: F.x, z: F.z, t: M.time }; }
    }
    K2.fires = K2.fires.filter(F => F.t > 0);
    stepLock(dt);   // (48: Sentry, Tripwire, Slow Field canisters, Snare, Ward Beacon)
  }
