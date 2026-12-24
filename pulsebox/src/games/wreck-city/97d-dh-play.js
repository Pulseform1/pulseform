  /* ================= DEAD HIGHWAY: driving and fighting =================
     A level: an intro, then its waves one after another with a break between (repairs, the shop, the builder, then
     Continue), then the completion screen. The fortress rolls forward by itself; only you steer it
     (it never moves sideways on its own). The dead walk out of the road ahead (some from behind), climb on and claw at the hull;
     the equipment does the fighting. Everything is in the fortress's frame: z grows toward the back, the road slides by. */
  const DH_MAXZ = 60;   // most zombies walking at once (the rest wait their turn)
  function dhRunStart(L) {
    const d = dhS(); L = Math.max(1, Math.min(d.best + 1, Math.floor(L || d.cur)));
    d.repN = 0; dhUcOn(L);   // repair prices reset; a fresh small truck, built up by upgrade cards (97o)
    const lv = dhLevel(L), st = dhStat();
    DH.bfx = { fire: 1, spd: 1 }; DH.run = { L, lv, wi: -1, wave: null, F: { x: 0, vx: 0, tx: 0, hp: Math.max(1, st.hp * d.hpK), max: st.hp, sh: st.sh, shMax: st.sh, shT: 0, shHit: 0, hitT: 0 }, st, spd: 0, dist: 0, zs: [], obs: [], shots: [], drones: [], kills: 0, gears: 0, gAcc: 0,
      t: 0, ph: 'intro', phT: 2.6, left: 0, spT: 0, obsT: 40, auto: false, manT: 0, mines: [], mineT: 1, reds: 0, boss: null, bossN: 0, escaped: 0, cleared: 0, dmgTaken: 0 };
    dhRoamInit(DH.run); dhRegRunStart(DH.run); dhCraftRunStart(DH.run); dhUcRun(DH.run);
    dhWorldRunEnv(lv.env, L); d.envs[lv.env.id] = 1; d.cur = L; d.st.runs++; DH.ph = 'run'; DH.pause = false; DHW.camSnap = false;
    dhAchCheck(); dhSave(); dhEngine(true); dhBossPre(DH.run); return DH.run;
  }
  function dhRunAbandon() { const r = DH.run; if (!r) return; dhHpKeep(); dhRunSaveStats(); DH.run = null; DH.ph = 'garage'; DH.pause = false; dhEngine(false); dhUcOff(); }
  // the fortress's condition goes into the save (a destroyed one comes back at full)
  function dhHpKeep() { const r = DH.run, d = dhS(); if (!r || !d) return; d.hpK = r.ph === 'dead' || r.F.hp <= 0 ? .4 : Math.max(.01, Math.min(1, r.F.hp / r.F.max)); }
  function dhRunSaveStats() { dhAchCheck(); dhSave(); }
  // the next wave (from the break panel's Continue, or its countdown)
  function dhWaveGo() {
    const r = DH.run; if (!r || (r.ph !== 'break' && r.ph !== 'intro')) return false;
    r.wi++; const w = r.wave = r.lv.waves[r.wi]; r.left = w.n; r.spT = 1.2; r.ph = 'wave'; r.reds = 0; r.waveT = 0;
    if (w.boss) { r.bossSpawn = 6; }
    dhSfx(w.chal || w.boss ? 'alarm' : 'wave'); if (typeof dhuWaveBanner === 'function') dhuWaveBanner(r); return true;
  }

  /* ---------- the zombies ---------- */
  const DH_LOOK = { walk: 'zombie', run: 'runner', big: 'brute', armor: 'zombie', tank: 'brute', red: 'zombie', gem: 'zombie' };
  function dhZMake(kind, x, z, o) {
    const r = DH.run, k = DH_ZK[kind], p = makePerson(DH_LOOK[kind] || 'zombie', x * 20, z * 20);
    const look = Object.assign({}, p.look); if (kind === 'armor') { look.helmet = '#8a9099'; look.shirt = '#7f8894'; } if (kind === 'tank') { look.shirt = '#3a4a3a'; look.pants = '#2a3028'; }
    if (kind === 'red') { Object.assign(look, { skin: '#ff5a4a', shirt: '#5a0d12', pants: '#330a0d' }); p.redz = 1; }
    if (kind === 'gem') Object.assign(look, { skin: k.skin, shirt: k.shirt, pants: k.pants });
    p.look = look; p.kind = 'zombie';
    const sc = kind === 'big' ? 1.7 : kind === 'tank' ? 1.45 : 1, hp = k.hp * r.lv.hpMul * dhRoamK('zhp');
    const z0 = { p, kind, x, z, a: Math.PI / 2, ph: Math.random() * 6, hp, max: hp, spd: k.spd * r.lv.spdMul * rr(.9, 1.1), r: k.r * sc * .55, sc, dps: k.dps * r.lv.dmgMul * dhRoamK('zdmg'), arm: (k.arm || 0) * Math.sqrt(r.lv.hpMul), gear: k.gear, fl: 0, die: 0, cling: null, red: kind === 'red', gem: kind === 'gem', boss: null, pushX: 0, pushZ: 0 };
    if (o) Object.assign(z0, o); r.zs.push(z0); return z0;
  }
  function dhSpawnOne() {
    const r = DH.run, F = DHW.fort, w = r.wave; if (!F) return;
    let kind = dhPickKind(r.lv, w);
    // a glowing red one now and then (one at a time, never past today's limit); a Red Night has a few
    const redWant = w.chal && w.chal.red ? r.reds < w.chal.red && Math.random() < .2 : Math.random() < 1 / 140;
    if (redWant && redzCan() && !r.zs.some(z => z.red && !z.die)) { kind = 'red'; r.reds++; }
    // a glowing gem zombie now and then (one at a time): it drops a Red Gem
    else if (!(w.chal && w.chal.mix) && Math.random() < 1 / 32 && !r.zs.some(z => z.gem && !z.die)) kind = 'gem';
    else if (dhGoldWant(r, w)) kind = 'gold';
    const behind = w.chal && w.chal.behind ? Math.random() < .7 : Math.random() < .06 && r.L >= 4;
    const side = Math.random() < .25;
    let x = rr(-DH_RW + 2, DH_RW - 2), z = F.minZ - rr(65, 105);
    if (behind) { z = F.maxZ + rr(12, 26); kind = kind === 'red' || kind === 'gem' ? kind : 'run'; }
    else if (side) { x = (Math.random() < .5 ? -1 : 1) * rr(DH_RW - 6, DH_RW - 2); z = F.minZ - rr(30, 60); }
    const zz = dhZMake(kind, x, z); if (kind === 'gold') dhGoldLook(zz);
  }
  function dhBossSpawn() { return dhBossSpawn2(); }
  function dhBossSpawnOld() {
    const r = DH.run, F = DHW.fort, b = r.wave.boss, lap = Math.floor((r.L / 10 - 1) / DH_BOSS.length);
    const z = dhZMake('big', 0, F.minZ - 95), hp = 420 * r.lv.hpMul * (1 + r.L / 40) * (1 + lap * .5);
    Object.assign(z.p.look, { skin: b.skin, shirt: b.shirt, pants: b.pants }); if (b.crown) z.p.look.helmet = '#e8b830';
    Object.assign(z, { boss: b, hp, max: hp, sc: b.big ? 3.6 : 3.1, r: 2.2, spd: 4.2 * r.lv.spdMul, dps: 22 * r.lv.dmgMul, gear: 0, arm: 2 * r.lv.hpMul });
    r.boss = z; dhSfx('boss'); DHW.shake = 1.2; if (typeof dhuBoss === 'function') dhuBoss(z);
  }
  // the nearest point on the fortress (its rectangle, in the frame where the fortress sits at F.x)
  function dhHullPt(x, z) { const F = DHW.fort, fx = DH.run.F.x; return [cl(x, fx - F.half, fx + F.half), cl(z, F.minZ, F.maxZ)]; }
  function dhZStep(dt) {
    const r = DH.run, F = DHW.fort, fx = r.F.x, sp = r.spd;
    for (let i = r.zs.length - 1; i >= 0; i--) {
      const z = r.zs[i];
      if (z.die) { z.die += dt; z.z += sp * dt * (z.boss ? .6 : 1); if (z.die > (z.boss ? 1.8 : .55)) r.zs.splice(i, 1); continue; }
      z.fl = Math.max(0, z.fl - dt);
      if (z.boss) { z.cling = null; dhBossMove(z, dt); continue; }
      if (z.cling) {   // holding on: rides along, claws at the hull
        z.x = fx + z.cling[0]; z.z = z.cling[1]; z.ph += dt * 6;
        z.a = Math.atan2(cl(z.z, F.minZ, F.maxZ) - z.z || (z.z > (F.minZ + F.maxZ) / 2 ? -1 : 1) * .01, (z.x > fx ? -1 : 1));
        dhHullHit(z.dps * dt, z);
        const hu = r.st.hu, onSide = Math.abs(z.cling[0]) >= F.half - .6, onRear = z.cling[1] >= F.maxZ - .6;
        if (onSide && hu.sDps > 0) { dhHurt(z, hu.sDps * dt, 'wire'); if (Math.random() < dt * 5) dhSparks(z.x, 1.2, z.z, 1, '#ff6a5a'); }
        if (onRear && hu.rDps > 0) { dhHurt(z, hu.rDps * dt, 'wire'); if (Math.random() < dt * 5) dhSparks(z.x, 1.2, z.z, 1, '#ff6a5a'); }
        if (!z.die && onSide && !z.boss && hu.sKnock > 0 && Math.random() < hu.sKnock * dt) { z.cling = null; z.pushX += (z.x > fx ? 1 : -1) * 26; z.pushZ += 4; z.stunT = .8; dhSparks(z.x, 1.4, z.z, 6, '#9ad8ff'); dhSfx('zap', .35); }
        continue;
      }
      const [hx, hz] = dhHullPt(z.x, z.z); let dx = hx - z.x, dz = hz - z.z; const dd = Math.hypot(dx, dz) || 1;
      // knockback from a pulse wears off
      z.x += z.pushX * dt; z.z += z.pushZ * dt; z.pushX *= Math.pow(.02, dt); z.pushZ *= Math.pow(.02, dt);
      if (dd < z.r + .25) {
        // the plow meets it first: a ram that sends the small ones flying
        if (hz === F.minZ && z.z <= F.minZ + .2 && !z.boss) {
          const ram = r.st.ram * (1 + sp / 20);
          dhSfx('ram', .7); r.F.hitT = .1; if (z.hp <= ram) { dhKill(z, 'ram'); dhS().st.rams++; continue; } dhHurt(z, ram, 'ram'); z.pushZ -= 6;
          if (r.st.hu.fKnock && !z.die) { z.pushX += (z.x >= fx ? 1 : -1) * 30; z.pushZ -= 4; z.stunT = .6; z.x += (z.x >= fx ? 1 : -1) * .6; continue; }
        }
        z.cling = [z.x - fx, z.z]; z.a = Math.atan2(dz, dx); continue;
      }
      let spd = z.spd; if (z.slowT > 0) { z.slowT -= dt; spd *= 1 - z.slowK; }
      if (z.stunT > 0) { z.stunT -= dt; spd = 0; }
      if (r.st.hu.sSlow > 0 && dd < 4 && Math.abs(hx - fx) >= F.half - .01) spd *= 1 - r.st.hu.sSlow;
      dx /= dd; dz /= dd; z.x += dx * spd * dt; z.z += dz * spd * dt + sp * dt; z.a = Math.atan2(dz, dx); z.ph += z.spd * dt * .9 / Math.sqrt(z.sc);
      z.x = cl(z.x, -DH_RW + .6, DH_RW - .6);
      // left behind for good: gone (no gears)
      if (z.z > F.maxZ + 40) { r.zs.splice(i, 1); r.escaped++; }
    }
  }
  function dhHurt(z, dmg, how) {
    if (z.die || !(dmg > 0)) return; if (z.boss) { dmg = dhBossDmg(z, dmg); if (!(dmg > 0)) return; if (dmg > z.max * .004 && (z.flT || 0) < DHW.t) { z.flinchI = Math.min(2.4, .8 + dmg / z.max * 60); z.flT = DHW.t + .3; } } dmg *= dhUcDmg(); dmg = Math.max(dmg * .25, dmg - z.arm);
    z.hp -= dmg; z.fl = .12; if (z.hp <= 0) dhKill(z, how);
  }
  function dhKill(z, how) {
    if (z.die) return; const r = DH.run, d = dhS(); z.die = .001; z.cling = null;
    r.kills++; d.st.kills++; dhUcKill(z);
    dhPuff(z.x, .3, z.z, z.boss ? 18 : 5, '#b8a88a', z.boss ? 1.4 : .5);
    let g = z.gear * r.lv.gearMul * (1 + r.st.gear) * dhRoamK('gear') * DH_GK;
    if (z.boss) { g = Math.round(60 * DH_GK * Math.pow(r.L, .8) * dhBossDown(z)); d.st.bosses++; DHW.shake = 1.6; dhSfx('boom'); dhBuzz(60); for (let i = 0; i < 4; i++) dhRing(z.x, z.z, 8 + i * 4, '#ffd040', .6 + i * .15); if (typeof dhuBoss === 'function') dhuBoss(null); r.boss = null; }
    r.gAcc += g; const n = Math.floor(r.gAcc); r.gAcc -= n;
    if (n > 0) { dhGearAdd(n); r.gears += n; dhGearFly(z.x, 1.5 * z.sc, z.z, n); }
    if (z.gold && !z.goldPaid) { z.goldPaid = 1; dhGoldPay(z); }
    if (z.gem && !z.gemPaid) { z.gemPaid = 1; const got = typeof hqGemAdd === 'function' ? hqGemAdd(1, 'gemz') : 0; d.st.gemz = (d.st.gemz || 0) + 1;
      for (let i = 0; i < 20; i++) dhFx('gem', z.x, 1.6, z.z, rr(-6, 6), rr(4, 10), rr(-6, 6), rr(.6, 1), .22, .05, i & 1 ? '#ff4d9a' : '#ffb8e8', 14); dhRing(z.x, z.z, 6, '#ff4dd2', .6); dhRing(z.x, z.z, 10, '#ff9ae0', .8);
      try { redzSfx(); } catch (e) {} if (typeof dhuGemPop === 'function') dhuGemPop(z, got); }
    if (z.red) { const got = redzPay(z.p, 'dh'); for (let i = 0; i < 24; i++) dhFx('fire', z.x, 1.4, z.z, rr(-6, 6), rr(3, 9), rr(-6, 6), rr(.5, .9), .25, .05, i & 1 ? '#ff3a22' : '#ff9a8a', 6); dhRing(z.x, z.z, 6, '#ff3a22', .6); if (typeof dhuRedGem === 'function') dhuRedGem(z, got); }
  }
  // gears fly from where it fell to the cab, and count up on arrival
  function dhGearFly(x, y, z, n) {
    const F = DHW.fort, r = DH.run, k = Math.min(3, n);
    for (let i = 0; i < k; i++) {
      const o = dhFx('gear', x, y, z, rr(-3, 3), rr(6, 9), rr(-3, 3), 3, 1.2, 1, '#ffffff'); if (!o) break; o.n = i === k - 1 ? n : 0; o.sx = 8;
      o.fol = (p, dt) => { p.t2 = (p.t2 || 0) + dt; if (p.t2 < .25) { p.vy -= 20 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt + (DH.run ? DH.run.spd * dt : 0); return true; }
        const tx = (DH.run ? DH.run.F.x : 0), ty = F.top + 1, tz = 2, dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, dd = Math.hypot(dx, dy, dz), v = 22 + p.t2 * 40;
        if (dd < 1 || p.t2 > 2) { if (p.n) { if (typeof dhuGearPop === 'function') dhuGearPop(p.n); dhSfx('gear'); } return false; }
        p.x += dx / dd * v * dt; p.y += dy / dd * v * dt; p.z += dz / dd * v * dt; return true; };
    }
  }
  // damage to the fortress: the shield takes it first, then armour softens what is left
  function dhHullHit(dmg, src) {
    const r = DH.run, F = r.F; if (r.ph === 'dead' || r.ph === 'done') return;
    if (F.sh > 0) { const a = Math.min(F.sh, dmg); F.sh -= a; dmg -= a; F.shHit = 1; }
    F.shT = 2.5; dmg = dhUcHit(dmg); if (!(dmg > 0)) return;
    dmg *= (1 - r.st.red) * dhRoamK('hurt'); F.hp -= dmg; r.dmgTaken += dmg; F.hitT = Math.max(F.hitT, Math.min(.3, dmg * .05));
    if ((F.sndT = (F.sndT || 0) - 1) <= 0) { F.sndT = 8; dhSfx('hit', .6); }
    if (F.hp <= 0) dhFortDown();
  }
  function dhFortDown() {
    const r = DH.run; if (r.ph === 'dead') return; if (dhUcRevive(r)) return; r.F.hp = 0; r.ph = 'dead'; r.phT = 2.4; dhS().st.fails++; dhS().hpK = .4; /* towed home a wreck: the next try starts badly hurt unless repaired */
    const F = DHW.fort; for (let i = 0; i < 8; i++) setTimeout(() => { if (!DH.run) return; const x = r.F.x + rr(-F.half, F.half), z = rr(F.minZ, F.maxZ); dhFire(x, F.yd, z, 0, 4, 0, 1.6); dhPuff(x, F.yd, z, 4, '#3a3a3e', 1); dhSfx('boom', .6); }, i * 180);
    DHW.shake = 2; dhBuzz(80); dhSfx('crash'); dhSave();
  }

  /* ---------- mines from the Mine Dropper: they lie in the road and go off under a zombie ---------- */
  function dhMineStep(dt) {
    const r = DH.run, F = DHW.fort, hu = r.st.hu;
    if (hu.mine > 0 && (r.ph === 'wave') && (r.mineT -= dt * hu.mine) <= 0) { r.mineT = 1; r.mines.push({ x: r.F.x + rr(-F.half * .6, F.half * .6), z: F.maxZ + .8, t: 0 }); dhSfx('place', .3); }
    for (let i = r.mines.length - 1; i >= 0; i--) {
      const m = r.mines[i]; m.t += dt; m.z += r.spd * dt;
      let boom = m.t > 9; for (const z of r.zs) if (!z.die && Math.hypot(z.x - m.x, z.z - m.z) < 1.6 + z.r) { boom = true; break; }
      if (boom) { r.mines.splice(i, 1); if (m.t > 9) continue; for (const z of r.zs) { if (z.die) continue; const d = Math.hypot(z.x - m.x, z.z - m.z); if (d < 4.5) dhHurt(z, hu.mineDmg * (1 - d / 9), 'boom'); }
        for (let j = 0; j < 8; j++) dhFire(m.x, .5, m.z, rr(-4, 4), rr(2, 6), rr(-4, 4), .7); dhRing(m.x, m.z, 4.5, '#ffb040', .35); dhSfx('boom', .4); continue; }
      const o = dhFx('ball', m.x, .25, m.z, 0, 0, 0, .001, .7, .7, (m.t * 4 | 0) & 1 ? '#e83a2a' : '#3a3d44'); if (o) o.once = 1;
    }
  }

  /* ---------- wrecks in the road ---------- */
  function dhObsStep(dt) {
    const r = DH.run, F = DHW.fort, fx = r.F.x;
    if (r.ph === 'wave' || r.ph === 'break' || r.ph === 'intro') { r.obsT -= r.spd * dt; if (r.obsT <= 0) { r.obsT = rr(45, 110) / Math.min(2, 1 + r.L * .01);
      const k = Math.random() < .12 ? 'bus' : Math.random() < .35 ? 'barrier' : Math.random() < .5 ? 'carB' : 'car', w = k === 'bus' ? 1.3 : k === 'barrier' ? .7 : 1, l = k === 'bus' ? 5 : k === 'barrier' ? 1.8 : 2.1;
      const o = { k, x: rr(-DH_RW + 3, DH_RW - 3), z: F.minZ - 140, ry: k === 'barrier' ? Math.PI / 2 + rr(-.3, .3) : rr(-.4, .4) + (Math.random() < .5 ? Math.PI : 0), w: k === 'barrier' ? 1.8 : w, l: k === 'barrier' ? .7 : l, c: (cc => cc[Math.floor(Math.random() * cc.length)])((DHW.zone && DHW.zone.A && DHW.zone.A.carCols) || ['#6a6f76']), hit: false };
      if (k === 'barrier') o.c = '#b9b4a8'; r.obs.push(o); } }
    for (let i = r.obs.length - 1; i >= 0; i--) {
      const o = r.obs[i]; o.z += r.spd * dt;
      if (o.fly) { o.t = (o.t || 0) + dt; o.vy -= 30 * dt; o.y = Math.max(0, (o.y || 0) + o.vy * dt); o.x += o.vx * dt; o.z += o.vz * dt; o.tilt += o.vr * dt; o.roll += o.vr * .7 * dt; if (o.t > 2.5) r.obs.splice(i, 1); continue; }
      if (!o.hit && o.z + o.l > F.minZ && o.z - o.l < F.maxZ && Math.abs(o.x - fx) < F.half + o.w) {
        o.hit = true; o.fly = true; o.vy = 9 + Math.random() * 5; o.vx = (o.x > fx ? 1 : -1) * rr(6, 12); o.vz = -r.spd * .3; o.tilt = 0; o.roll = 0; o.vr = rr(-6, 6);
        const e = dhS().exp, dmg = ({ car: 7, carB: 6, bus: 16, barrier: 4 })[o.k] * Math.sqrt(r.lv.dmgMul) * (1 - Math.min(.6, e.front * .12)) * (1 + r.F.max * .004);
        dhHullHit(dmg, null); DHW.shake = Math.max(DHW.shake || 0, .9); dhSparks(o.x, 1.5, o.z, 14); dhPuff(o.x, .5, o.z, 5, '#8a8478', .7); dhSfx('crash'); dhBuzz(40);
      }
      if (o.z > F.maxZ + 60) r.obs.splice(i, 1);
    }
  }
  /* ---------- the equipment at work ---------- */
  function dhTargets(x, z, rng, pred) {
    const r = DH.run; let best = null, bd = 1e9;
    for (const q of r.zs) { if (q.die || q.z < -170) continue; const d = Math.hypot(q.x - x, q.z - z); if (d > rng + q.r) continue; const s = pred ? pred(q, d) : d - (q.cling ? 8 : 0); if (s < bd) { bd = s; best = q; } }
    return best;
  }
  function dhEqStep(dt) {
    const r = DH.run, F = DHW.fort, fx = r.F.x, fighting = r.ph === 'wave' || r.ph === 'intro'; let bi = 0;
    for (const H of F.heads) {
      const q = H.q, lv = H.it.lv, X0 = fx + H.x, Z0 = H.z, Y0 = H.y; H.firing = false; H.aim = undefined;
      H.cd = (H.cd || Math.random()) - dt * dhRoamK('fire') * (H.pk || 1) * DH.bfx.fire * dhUcRate();
      if (q.k === 'repair') { if (r.F.hp < r.F.max && r.ph !== 'dead') { r.F.hp = Math.min(r.F.max, r.F.hp + dhQStat(q, 'hps', lv) * dt); H.firing = true; if (Math.random() < dt * 6) dhSparks(X0, Y0 + .3, Z0, 2, '#ffb030'); } continue; }
      if (!fighting || !['bolt', 'flame', 'pulse', 'rocket', 'drone', 'mortar', 'arc', 'beam', 'storm'].includes(q.k)) continue;
      const rng = q.rng * (1 + .05 * (lv - 1)) * (H.pr || 1) * dhUcRng();
      if (q.k === 'bolt') {
        const t = dhTargets(X0, Z0, rng); if (!t) continue; H.aim = Math.atan2(-(t.x - X0), -(t.z - Z0)); H.firing = true;
        if (H.cd > 0) continue; H.cd = 1 / dhQStat(q, 'rate', lv);
        if (q.multi) { const dm = dhQStat(q, 'dmg', lv), C = r.zs.filter(z2 => !z2.die && Math.hypot(z2.x - X0, z2.z - Z0) < rng + z2.r).sort((a, b) => Math.hypot(a.x - X0, a.z - Z0) - Math.hypot(b.x - X0, b.z - Z0)).slice(0, q.multi + (lv >= 3 ? 1 : 0) + (lv >= 5 ? 1 : 0));
          const [mx, my, mz] = H.tw || [X0, Y0, Z0]; dhMuzzle(H, 1.3);
          for (const c of C) { const d2 = Math.hypot(c.x - mx, c.z - mz) || 1, o = dhFx('bolt', mx, my, mz, (c.x - mx) / d2 * 80, (.9 - my) / d2 * 80, (c.z - mz) / d2 * 80, d2 / 80, .7, .7, '#ffd890'); if (o) o.world = 0; dhHurt(c, dm, 'shot'); }
          dhSfx('shot', .7); continue; }
        const dmg = dhQStat(q, 'dmg', lv), [mx, my, mz] = H.tw || [X0, Y0, Z0], d = Math.hypot(t.x - mx, t.z - mz) || 1, ty = .9 * t.sc, sp = 90;
        const o = dhFx('bolt', mx, my, mz, (t.x - mx) / d * sp, (ty - my) / d * sp, (t.z - mz) / d * sp, d / sp, 1, 1, q.id === 'bolt' || q.id === 'harpoon' ? '#d8d0bc' : '#ffe27a'); if (o) o.world = 0;
        dhMuzzle(H, q.dmg >= 40 ? 1.6 : q.rate > 5 ? .7 : 1);
        dhHurt(t, dmg, 'shot');
        if (q.pierce) { let n = q.pierce - 1 + (lv >= 4 ? 1 : 0); const ux = (t.x - X0) / d, uz = (t.z - Z0) / d; for (const z2 of r.zs) { if (n <= 0) break; if (z2 === t || z2.die) continue; const px = z2.x - X0, pz = z2.z - Z0, along = px * ux + pz * uz, off = Math.abs(px * uz - pz * ux); if (along > d && along < d + 10 && off < 1.2) { dhHurt(z2, dmg * .7, 'shot'); n--; } } }
        dhSfx(q.id === 'bolt' ? 'bolt' : 'shot', q.rate > 6 ? .35 : .8);
      } else if (q.k === 'flame') {
        const ft = dhTargets(X0, Z0, rng + 2); if (ft) H.aim = Math.atan2(-(ft.x - X0), -(ft.z - Z0));
        const dir = H.g ? H.yaw : (H.aim !== undefined ? H.aim : H.ry0), fxv = -Math.sin(dir), fzv = -Math.cos(dir); let any = false;
        for (const z2 of r.zs) { if (z2.die) continue; const px = z2.x - X0, pz = z2.z - Z0, d = Math.hypot(px, pz); if (d > rng + z2.r || d < .1) continue; if ((px * fxv + pz * fzv) / d < .82) continue; dhHurt(z2, dhQStat(q, 'dps', lv) * dt, 'burn'); if (q.slow) { z2.slowT = 1.5; z2.slowK = Math.max(z2.slowK || 0, Math.min(.8, q.slow * (1 + .1 * (lv - 1)))); } any = true; }
        if (any && q.frost) { H.firing = true; for (let i = 0; i < 2; i++) dhFx('puff', X0 + fxv * 1.6, Y0, Z0 + fzv * 1.6, fxv * rng * 1.3 + rr(-2, 2), rr(0, 1.5), fzv * rng * 1.3 + rr(-2, 2) + r.spd * .5, .7, .35, 1.1, '#cfefff', -.3); if (H.cd <= 0) { H.cd = .3; dhSfx('flame', .3); } }
        else if (any) { H.firing = true; const tip = 2.4; for (let i = 0; i < (q.dps > 60 ? 3 : 2); i++) dhFire(X0 + fxv * tip, Y0, Z0 + fzv * tip, fxv * rng * 1.6 + rr(-2, 2), rr(0, 2), fzv * rng * 1.6 + rr(-2, 2) + r.spd * .5, q.dps > 60 ? .9 : q.w > 1 ? .75 : .5); if (H.cd <= 0) { H.cd = .25; dhSfx('flame', .6); } }
      } else if (q.k === 'pulse') {
        if (H.cd > 0) continue; const t = dhTargets(X0, Z0, rng); if (!t) continue; H.cd = 1 / dhQStat(q, 'rate', lv); const dmg = dhQStat(q, 'dmg', lv);
        for (const z2 of r.zs) { if (z2.die) continue; const px = z2.x - X0, pz = z2.z - Z0, d = Math.hypot(px, pz); if (d > rng) continue; dhHurt(z2, dmg * (1 - d / rng * .4), 'pulse'); if (!z2.boss) { z2.cling = null; z2.pushX += px / (d || 1) * 22; z2.pushZ += pz / (d || 1) * 22; } }
        dhRing(X0, Z0, rng, '#9ad0ff', .45); dhRing(X0, Z0, rng * .6, '#ffffff', .3); dhSfx('pulse'); DHW.shake = Math.max(DHW.shake || 0, .3);
      } else if (q.k === 'rocket' || q.k === 'mortar') {
        if (H.cd > 0) continue; const t = q.k === 'mortar' ? dhTargets(X0, Z0, rng, (z2, d) => -d - (z2.cling ? -100 : 0)) : dhTargets(X0, Z0, rng); if (!t) continue;
        H.aim = Math.atan2(-(t.x - X0), -(t.z - Z0)); H.firing = true; H.cd = 1 / dhQStat(q, 'rate', lv); dhMuzzle(H, q.k === 'mortar' ? 1.8 : 1.2, true);
        const T = q.k === 'mortar' ? 1.1 : Math.hypot(t.x - X0, t.z - Z0) / 34 + .15;
        r.shots.push({ k: q.k, x: X0, y: Y0 + .6, z: Z0, t: 0, T, tg: t, tx: t.x, tz: t.z + (q.k === 'mortar' ? r.spd * T : 0), sx: X0, sz: Z0, sy: Y0 + .6, dmg: dhQStat(q, 'dmg', lv), rad: q.rad * (1 + .06 * (lv - 1)) });
        dhSfx(q.k === 'mortar' ? 'pulse' : 'rocket', .5);
      } else if (q.k === 'arc') {
        if (H.cd > 0) continue; let t = dhTargets(X0, Z0, rng); if (!t) continue; H.cd = 1 / dhQStat(q, 'rate', lv); const dmg = dhQStat(q, 'dmg', lv);
        const pts = [[X0, Y0, Z0]], hit = new Set(); let n = q.chain + Math.floor((lv - 1) / 2);
        while (t && n-- > 0) { hit.add(t); pts.push([t.x, 1.2 * t.sc, t.z]); dhHurt(t, dmg, 'zap'); let nb = null, nd = 7; for (const z2 of r.zs) { if (z2.die || hit.has(z2)) continue; const d = Math.hypot(z2.x - t.x, z2.z - t.z); if (d < nd) { nd = d; nb = z2; } } t = nb; }
        dhZap(pts, .2); dhSfx('zap');
      } else if (q.k === 'beam') {
        const t = dhTargets(X0, Z0, rng, (z2, d) => -z2.hp); if (!t) continue; H.aim = Math.atan2(-(t.x - X0), -(t.z - Z0)); H.firing = true;
        dhHurt(t, dhQStat(q, 'dps', lv) * dt, 'burn'); const B = DHW.beams[bi++]; if (B) { const tx = t.x, ty = 1.2 * t.sc, tz = t.z, d = Math.hypot(tx - X0, ty - Y0, tz - Z0); B.visible = true; B.position.set(X0, Y0, Z0); B.lookAt(tx, ty, tz); B.scale.set(.25 + Math.sin(DHW.t * 30) * .05, .25, d); }
        if (Math.random() < dt * 20) dhFire(t.x, 1, t.z, 0, 3, 0, .5, '#fff2a0'); if (H.cd <= 0) { H.cd = .3; dhSfx('flame', .4); }
      } else if (q.k === 'storm') {
        if (H.cd > 0) continue; const C = r.zs.filter(z2 => !z2.die && Math.hypot(z2.x - X0, z2.z - Z0) < rng); if (!C.length) continue; H.cd = 1 / dhQStat(q, 'rate', lv); H.firing = true;
        const t = C[Math.floor(Math.random() * C.length)], dmg = dhQStat(q, 'dmg', lv); dhZap([[t.x + rr(-3, 3), 30, t.z], [t.x + rr(-1, 1), 15, t.z], [t.x, .2, t.z]], .22);
        for (const z2 of r.zs) if (!z2.die && Math.hypot(z2.x - t.x, z2.z - t.z) < 2.6) dhHurt(z2, dmg, 'zap'); dhRing(t.x, t.z, 3, '#bfe8ff', .3); dhSfx('zap', .8);
      } else if (q.k === 'drone') {
        const n = q.n2 + Math.floor((lv - 1) / 2); H.drones = H.drones || []; while (H.drones.length < n) H.drones.push({ x: X0, y: Y0 + 1, z: Z0, cd: Math.random(), t: null, o: null });
        for (const D of H.drones) {
          if (!D.t || D.t.die) D.t = dhTargets(X0, Z0, rng);
          const tx = D.t ? D.t.x + Math.sin(DHW.t * 3 + D.cd) * 2 : X0 + Math.sin(DHW.t * 2 + D.cd * 5) * 1.5, ty = D.t ? 4 : Y0 + 1.5, tz = D.t ? D.t.z + 3 : Z0 + Math.cos(DHW.t * 2 + D.cd * 5) * 1.5;
          D.x += (tx - D.x) * Math.min(1, dt * 3); D.y += (ty - D.y) * Math.min(1, dt * 3); D.z += (tz - D.z) * Math.min(1, dt * 3) + (D.t ? r.spd * dt * .5 : 0);
          const o = dhFx('drone', D.x, D.y, D.z, 0, 0, 0, 1, 1, 1, '#ffffff'); if (o) { o.once = 1; o.sx = 0; o.r = 0; }
          D.cd -= dt * dhRoamK('fire'); if (D.t && D.cd <= 0 && Math.hypot(D.t.x - D.x, D.t.z - D.z) < 9) { D.cd = 1 / dhQStat(q, 'rate', lv); dhHurt(D.t, dhQStat(q, 'dmg', lv), 'shot'); const d = Math.hypot(D.t.x - D.x, 1 - D.y, D.t.z - D.z) || 1; dhFx('bolt', D.x, D.y, D.z, (D.t.x - D.x) / d * 70, (1 - D.y) / d * 70, (D.t.z - D.z) / d * 70, d / 70, 1, 1, '#9bff5a'); dhSfx('shot', .25); }
        }
      }
    }
    for (; bi < DHW.beams.length; bi++) DHW.beams[bi].visible = false;
    // rockets and mortar kettles in the air
    for (let i = r.shots.length - 1; i >= 0; i--) {
      const s = r.shots[i]; s.t += dt; const k = Math.min(1, s.t / s.T);
      if (s.k === 'rocket' && s.tg && !s.tg.die) { s.tx = s.tg.x; s.tz = s.tg.z; }
      const px = s.x, pz = s.z, py = s.y; s.x = s.sx + (s.tx - s.sx) * k; s.z = s.sz + (s.tz - s.sz) * k; s.y = s.sy + (1 - s.sy) * k + (s.k === 'mortar' ? Math.sin(k * Math.PI) * 14 : Math.sin(k * Math.PI) * 2);
      const o = dhFx(s.k === 'mortar' ? 'ball' : 'rock', s.x, s.y, s.z, (s.x - px) / dt, (s.y - py) / dt, (s.z - pz) / dt, .001, 1, 1, s.k === 'mortar' ? '#4a4d52' : '#6a7a5a'); if (o) o.once = 1;
      if (Math.random() < .7) dhFx('puff', s.x, s.y, s.z, 0, .5, r.spd * .3, .5, .2, .6, '#d8d4cc', -.5);
      if (k >= 1) { r.shots.splice(i, 1); for (const z2 of r.zs) { if (z2.die) continue; const d = Math.hypot(z2.x - s.x, z2.z - s.z); if (d < s.rad) dhHurt(z2, s.dmg * (1 - d / s.rad * .5), 'boom'); }
        for (let j = 0; j < 8; j++) dhFire(s.x, .6, s.z, rr(-5, 5), rr(2, 6), rr(-5, 5), .8); if (s.k === 'rocket') for (let j = 0; j < 10; j++) dhFx('spark', s.x, 1, s.z, rr(-8, 8), rr(4, 10), rr(-8, 8), .6, .2, .1, ['#ff5a8a', '#5ad0ff', '#ffe05a', '#8aff5a'][j % 4], 12);
        dhRing(s.x, s.z, s.rad, '#ffb040', .35); dhSfx('boom', .5); }
    }
  }

  /* ---------- a frame of a level ---------- */
  function dhStep(dt) {
    if (!DH.on) return; DH.t += dt; const r = DH.run;
    if (!r || DH.pause || !DHW.fort) { if (DHW.on && !r) DHW.dist += 0; return; }
    dt = Math.min(dt, .05); r.t += dt; const F = r.F, d = dhS();
    // speed: up to cruising, down when the level is over or the fortress is down
    const pull = r.ro && r.ro.pull, cruise = r.st.spd * (r.ph === 'dead' ? 0 : r.ph === 'done' ? .35 : dhRoamSpd(r)) * DH.bfx.spd; r.spd += (cruise - r.spd) * Math.min(1, dt * (r.ph === 'dead' ? 1.2 : pull ? 2.5 : .7));
    r.dist += r.spd * dt; d.st.dist = Math.min(1e15, d.st.dist + r.spd * dt); d.st.time += dt; dhOdoStep(dt);
    // steering
    const lim = Math.max(1, DH_RW - DHW.fort.half - 1.2);
    if (r.manT > 0) r.manT -= dt;
    F.tx = cl(F.tx, -lim, lim); const want = cl((F.tx - F.x) * 2.4, -9, 9), slip = r.ro && r.ro.slip > 0; F.vx += (want - F.vx) * Math.min(1, dt * (slip ? .7 : 5)); if (slip) F.vx += Math.sin(r.t * 2.3) * dt * 6; F.x = cl(F.x + F.vx * dt, -lim, lim);
    // shield and self-repair
    if (F.shMax > 0) { F.shT -= dt; if (F.shT <= 0) F.sh = Math.min(F.shMax, F.sh + r.st.sr * dt); } F.shHit = Math.max(0, F.shHit - dt * 3); F.hitT = Math.max(0, F.hitT - dt);
    if (r.ph !== 'dead' && r.ph !== 'done') F.hp = Math.min(F.max, F.hp + r.st.rep * dt);
    // phases
    if (r.ph === 'intro') { r.phT -= dt; if (r.phT <= 0) { r.ph = 'break'; dhWaveGo(); } }
    else if (r.ph === 'wave') {
      r.waveT += dt; r.spT -= dt;
      const alive = r.zs.reduce((n, z) => n + (z.die ? 0 : 1), 0);
      if (r.left > 0 && r.spT <= 0 && alive < DH_MAXZ) { r.spT = 1 / r.wave.rate * rr(.6, 1.4); const burst = Math.min(r.left, Math.random() < .3 ? 3 : 1); for (let i = 0; i < burst; i++) { dhSpawnOne(); r.left--; } }
      if (r.bossSpawn !== undefined && r.bossSpawn !== null) { r.bossSpawn -= dt; if (r.bossSpawn <= 0) { r.bossSpawn = null; dhBossSpawn(); } }
      if (r.left <= 0 && alive === 0 && r.bossSpawn == null && !r.boss) dhWaveClear();
    }
    else if (r.ph === 'done' || r.ph === 'dead') { r.phT -= dt; if (r.phT <= 0 && !r.shown) { r.shown = true; if (typeof dhuEnd === 'function') dhuEnd(r); } }
    dhZStep(dt); dhBossStep(dt); dhObsStep(dt); dhEqStep(dt); dhMineStep(dt); dhRoamStep(dt); dhEngineTick(r); dhUcSim(dt);
  }
  function dhWaveClear() {
    const r = DH.run, d = dhS(); r.cleared++; d.st.waves++; if (r.wi < r.lv.nW - 1) dhUcXp(r.xpT * .04); if (r.wave.chal) d.st.chal++; dhHpKeep();
    if (r.wi >= r.lv.nW - 1) { r.ph = 'done'; r.phT = 1.6; r.res = dhLevelDone(r.L, r); dhSfx('level'); dhBuzz(40); if (r.res.mile) setTimeout(() => dhSfx('mile'), 900); }
    else { r.ph = 'break'; { const hk = dhCrewK('heal'); if (hk > 0 && r.F.hp < r.F.max) r.F.hp = Math.min(r.F.max, r.F.hp + r.F.max * hk); } dhSfx('clear'); dhAchCheck(); dhSave(); if (typeof dhuBreak === 'function') dhuBreak(r); }
  }
  // player steering: a target x across the road (the UI's drag); the fortress stays in that lane until you move it again
  function dhSteer(x) { const r = DH.run; if (!r) return; r.F.tx = x; r.manT = 2.5; }
  function dhSteerBy(dx) { const r = DH.run; if (!r) return; dhSteer(r.F.tx + dx); }

  /* ---------- the engine: a low diesel throb and the wind, under the fortress's own volume ---------- */
  const DHE = { on: false };
  function dhEngine(on) {
    try {
      if (!on) { if (DHE.on) { const t = AU.ctx.currentTime; DHE.g.gain.setTargetAtTime(0, t, .3); const nodes = DHE.n; setTimeout(() => { for (const n of nodes) try { n.stop(); } catch (e) {} }, 1500); } DHE.on = false; return; }
      if (DHE.on) return; const out = dhOut(); if (!out) return; const c = AU.ctx, t = c.currentTime;
      const g = c.createGain(); g.gain.value = 0; g.connect(out); g.gain.setTargetAtTime(.5, t, .5);
      const o1 = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), eg = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; o1.frequency.value = 42; o2.frequency.value = 21.3; lp.type = 'lowpass'; lp.frequency.value = 220; eg.gain.value = .09;
      lfo.frequency.value = 11; lg.gain.value = .04; lfo.connect(lg); lg.connect(eg.gain);
      const o3 = c.createOscillator(), g3 = c.createGain(); o3.type = 'triangle'; o3.frequency.value = 63.5; g3.gain.value = .35; o3.connect(g3); g3.connect(lp);   // a third, slightly off-beat cylinder: a fuller, lumpier idle
      o1.connect(lp); o2.connect(lp); lp.connect(eg); eg.connect(g);
      const ws = c.createBufferSource(); ws.buffer = AU.brown || AU.white; ws.loop = true; const wf = c.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 500; wf.Q.value = .5; const wg = c.createGain(); wg.gain.value = .05; ws.connect(wf); wf.connect(wg); wg.connect(g);
      const rs = c.createBufferSource(); rs.buffer = AU.white; rs.loop = true; const rf = c.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2400; rf.Q.value = 3; const rg = c.createGain(); rg.gain.value = 0; rs.connect(rf); rf.connect(rg); rg.connect(g);
      for (const n of [o1, o2, o3, lfo, ws, rs]) n.start(t);
      Object.assign(DHE, { on: true, g, o1, o2, o3, lp, lfo, wg, wf, rg, n: [o1, o2, o3, lfo, ws, rs] });
    } catch (e) { DHE.on = false; }
  }
  function dhEngineTick(r) {
    if (!DHE.on) { if (DH.run && !DH.pause) dhEngine(true); return; }
    try { const t = AU.ctx.currentTime, k = r.spd / 12, hurt = r.F.hp / r.F.max;
      DHE.o1.frequency.setTargetAtTime(38 + k * 22, t, .2); DHE.o2.frequency.setTargetAtTime(19 + k * 11, t, .2); if (DHE.o3) DHE.o3.frequency.setTargetAtTime(57 + k * 33, t, .2); DHE.lp.frequency.setTargetAtTime(160 + k * 180, t, .2); DHE.lfo.frequency.setTargetAtTime(6 + k * 8, t, .2);
      DHE.wg.gain.setTargetAtTime(.02 + k * .05, t, .3); DHE.wf.frequency.setTargetAtTime(300 + k * 500, t, .3);
      DHE.rg.gain.setTargetAtTime((.006 + (1 - hurt) * .025) * k * (Math.random() < .3 ? 2 : 1), t, .05);   // the rattle: louder as the hull takes damage
      DHE.g.gain.setTargetAtTime(DH.pause ? 0 : .5, t, .2);
    } catch (e) {}
  }
