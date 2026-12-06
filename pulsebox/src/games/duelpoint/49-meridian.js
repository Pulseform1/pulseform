  /* ---------- 49 kit: MERIDIAN (Lifeline) ----------
     A field-medic robot. Her side lives longer with her around; alone, she can still patch herself up.
       C Gem Wall: a wall of gem ice rises where you aim (across your view; the other click along it), lifting whoever
         stands there onto it. Its GEM.n chunks stand on their own: each takes GEM.hp from any gun and breaks alone, leaving
         a gap to walk through. It stands GEM.T s.
       Q Slow Orb: thrown with gravity; where it lands gem ice spreads (GEM.slowR) for 10 s and slows rivals on it.
       E Repair Beam: the left click heals the teammate nearest your aim (within 18 m, in sight) 10 a second for 6 s (60);
         the right click heals her at 7 a second. It breaks past 22 m or if she falls. Free each round; back 35 s after use.
       X Second Wind (7 points): the nearest fallen teammate within 25 m is brought back where they fell, with 60 health and
         their sidearm. With none to bring back, she arms a FAILSAFE on herself for 20 s: the next hit that would down her
         leaves her at 60 health instead.
     Online: the ability goes out as a message as every other does; a pack taken is told to the others ('mp'), and healing
     is worked out on the device that runs the fighter healed (its health travels with its snapshots). */
  const MER = { pack: { heal: 30, r: 1.3, T: 20 }, link: { T: 6, k: .4, self: .3, reach: 30, keep: 34 }, mend: { T: 6, rate: 10, self: 7, reach: 18, keep: 22 }, wind: { reach: 25, hp: 60, safe: 20 } };
  const merFinite = v => typeof v === 'number' && isFinite(v);
  // the teammate nearest the crosshair (within reach and in sight), else the nearest in reach and in sight, else nobody
  function merTarget(f, reach) {
    const d = viewDir(f.yaw, f.pitch), ey = eyeY(f); let best = null, ba = .45, near = null, nd = reach;
    for (const v of M.fs) {
      if (v === f || v.team !== f.team || !v.alive || v.gone) continue;
      const vx = v.x - f.x, vy = eyeY(v) - .3 - ey, vz = v.z - f.z, L = Math.hypot(vx, vy, vz); if (L > reach || L < .1) continue;
      if (los(f.x, ey, f.z, v.x, eyeY(v) - .3, v.z, false) < L - .5) continue;
      const a = Math.acos(cl((vx * d[0] + vy * d[1] + vz * d[2]) / L, -1, 1)); if (a < ba) { ba = a; best = v; }
      if (L < nd) { nd = L; near = v; }
    }
    return best || near;
  }
  // the fallen teammate nearest her, within reach
  function merFallen(f) { let best = null, bd = MER.wind.reach; for (const v of M.fs) { if (v === f || v.team !== f.team || v.alive || v.gone) continue; const d = Math.hypot(v.x - f.x, v.z - f.z); if (d < bd) { bd = d; best = v; } } return best; }
  // where it goes, on the caster's device
  function meridianAim(f, key, d, S, alt) {
    if (key === 'meridianq') { const e = eyeY(f), sp = alt ? 7 : 13, up = alt ? 2 : 3; return { x: f.x + d[0] * .5, y: e - .1 + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp + f.vx * .4, vy: d[1] * sp + up, vz: d[2] * sp + f.vz * .4 }; }   // Slow Orb: a throw
    if (key === 'meridianc') { const dd = Math.max(1.6, Math.min(S.dist, GEM.reach) - .5); let hx = d[0], hz = d[2]; const L = Math.hypot(hx, hz) || 1; hx /= L; hz /= L; const across = Math.abs(hx) > Math.abs(hz) ? 1 : 0;   // Gem Wall: across your view (the other click: along it)
      return { x: r2(f.x + hx * dd), z: r2(f.z + hz * dd), ax: alt ? 1 - across : across }; }
    if (key === 'meridiane') { if (alt) return { t: f.key }; const v = merTarget(f, MER.mend.reach); return v ? { t: v.key } : null; }   // Repair Beam: left click a teammate, right click herself
    if (key === 'meridianx') { const v = merFallen(f); return v ? { t: v.key } : { self: 1 }; }
    return undefined;
  }
  // the ability itself, the same on every device (what comes over the network is checked first)
  function meridianApply(f, key, d) {
    const K2 = M.kit, who = d && typeof d.t === 'string' ? M.byKey[d.t] : null;
    if (key === 'meridianc') {
      if (![d.x, d.z].every(merFinite)) return false; M.walls = M.walls.filter(w => !(w.gem && w.by === f)); const ax = d.ax ? 1 : 0, y = hAt(d.x, d.z), cw = GEM.len / GEM.n, base = typeof d.id === 'string' ? d.id.slice(0, 40) : f.key + ':gw:' + Math.round(M.time * 100);
      for (let i = 0; i < GEM.n; i++) { const o = (i - (GEM.n - 1) / 2) * cw, cx = d.x + (ax ? 0 : o), cz = d.z + (ax ? o : 0), hx = ax ? GEM.thick / 2 : cw / 2, hz = ax ? cw / 2 : GEM.thick / 2;
        const w = { x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, y: Math.min(y, hAt(cx, cz)), h: GEM.h, t: GEM.T, grow: 0, gem: true, hp: GEM.hp, max: GEM.hp, by: f, id: base + ':' + i, k: i }; M.walls.push(w); }
      GEMW = M.walls.filter(w => w.gem); emit('gemWall', d, f); return true; }
    if (key === 'meridianq') {
      if (![d.x, d.y, d.z, d.vx, d.vy, d.vz].every(merFinite) || Math.hypot(d.vx, d.vy, d.vz) > 40) return false;
      K2.lobs.push({ k: key, x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, t: 0, by: f, bounce: 0, id: typeof d.id === 'string' ? d.id.slice(0, 48) : f.key + ':mp:' + Math.round(M.time * 100) }); return true;
    }
    if (key === 'meridianLink') {
      if (!who || who.team !== f.team || !who.alive) return false; const self = who === f;
      who.linkT = MER.link.T; who.linkK = self ? MER.link.self : MER.link.k; who.linkBy = f; emit('merLink', f, who);
      if (f === me()) say(self ? 'LINKED: YOURSELF' : 'LINKED: ' + who.name.toUpperCase(), OPS.meridian.col); else if (who === me()) say('LINKED BY ' + f.name.toUpperCase() + ': LESS DAMAGE', OPS.meridian.col);
      return true;
    }
    if (key === 'meridiane') {
      if (!who || who.team !== f.team || !who.alive) return false; const self = who === f;
      who.mendT = MER.mend.T; who.mendR = self ? MER.mend.self : MER.mend.rate; who.mendBy = f; emit('merMend', f, who);
      if (f === me()) say(self ? 'REPAIRING YOURSELF' : 'REPAIRING ' + who.name.toUpperCase(), OPS.meridian.col); else if (who === me()) say(f.name.toUpperCase() + ' IS REPAIRING YOU', OPS.meridian.col);
      return true;
    }
    if (key === 'meridianx') {
      if (d && d.self) { f.fsafe = MER.wind.safe; emit('merSafe', f); if (f === me()) say('FAILSAFE ARMED', OPS.meridian.col); return true; }
      if (!who || who.team !== f.team || who.alive || who.gone || M.phase !== 'live') return false;
      reviveFighter(who, f); return true;
    }
    return false;
  }
  // back up where they fell, with 60 health and their sidearm (what they carried fell when they did)
  function reviveFighter(v, by) {
    v.alive = true; v.hp = MER.wind.hp; v.sh = 0; v.vx = v.vz = v.vy = 0; v.y = hAt(v.x, v.z); v.respawn = 0;
    v.rdy = null; v.chan = null; v.burst = null; v.reloadT = 0; v.scoped = 0; v.linkT = 0; v.mendT = 0; v.fsafe = 0;
    if (!v.guns[2]) { v.guns[2] = 'pip'; giveAmmo(v, 'pip'); } v.slot = v.guns[1] ? 1 : 2;
    if (v === me()) { M.deathInfo = null; say('SECOND WIND: BACK IN THE FIGHT', OPS.meridian.col); } else if (by === me()) say('SECOND WIND: ' + v.name.toUpperCase() + ' IS BACK', OPS.meridian.col);
    emit('revive', v, by);
  }
  // a lobbed Mend Pack comes down: it waits there for a while
  function meridianLand(B, x, z) { const F = { x, z, y: hAt(x, z), r: GEM.slowR, t: GEM.slowT, T: GEM.slowT, by: B.by, ice: true }; M.kit.fields.push(F); emit('iceField', F); }   // the Slow Orb lands: gem ice spreads
  const GEM = { n: 4, len: 8.4, thick: 1.1, h: 2.4, hp: 450, T: 30, reach: 14, slowR: 5, slowT: 10 };
  // someone took a pack (here, or a message saying so)
  function takePack(P, v, fromNet) {
    const K2 = M.kit, i = K2.packs.indexOf(P); if (i < 0) return; K2.packs.splice(i, 1);
    if (v && v.alive) { v.hp = Math.min(100, v.hp + MER.pack.heal); emit('packTaken', P, v); if (v === me()) say('+' + MER.pack.heal + ' HEALTH', OPS.meridian.col); }
    if (!fromNet) net({ t: 'mp', id: P.id, f: v ? v.key : '' });
  }
  // damage while linked; and the failsafe, which keeps her up once (40-sim's applyDamage asks these)
  const linkCut = v => v.linkT > 0 ? 1 - (v.linkK || 0) : 1;
  function failsafe(v) { if (!(v.fsafe > 0)) return false; v.fsafe = 0; v.hp = MER.wind.hp; v.sh = 0; emit('merReboot', v); if (v === me()) say('FAILSAFE: REBOOTED', OPS.meridian.col); return true; }
  function stepMeridian(dt) {
    const K2 = M.kit;
    // packs: the first of her side over one takes it (each device for its own fighters)
    for (let i = K2.packs.length - 1; i >= 0; i--) { const P = K2.packs[i]; P.t -= dt; if (P.t <= 0) { K2.packs.splice(i, 1); continue; }
      for (const v of M.fs) if (!v.net && v.alive && P.by && v.team === P.by.team && v.hp < 100 && Math.hypot(v.x - P.x, v.z - P.z) < MER.pack.r && Math.abs(v.y - P.y) < 1.6) { takePack(P, v, false); break; } }
    for (const v of M.fs) {
      if (v.fsafe > 0) v.fsafe = Math.max(0, v.fsafe - dt);
      if (v.linkT > 0) { const B = v.linkBy; v.linkT -= dt; if (!v.alive || !B || !B.alive || Math.hypot(v.x - B.x, v.z - B.z) > MER.link.keep) { v.linkT = 0; emit('merLinkEnd', v); } }
      if (v.mendT > 0) { const B = v.mendBy; v.mendT -= dt;
        if (!v.alive || !B || !B.alive || Math.hypot(v.x - B.x, v.z - B.z) > MER.mend.keep) { v.mendT = 0; emit('merMendEnd', v); }
        else if (!v.net && v.hp < 100) v.hp = Math.min(100, v.hp + v.mendR * dt); }
    }
  }
  // bots: heal who needs it, link the one in a fight, bring the fallen back
  function meridianBot(f, B, P, side, sees, engaged, fresh, near, dE, e, dt, last, roll) {
    const mates = M.fs.filter(v => v.team === f.team && v.alive && !v.gone), hurt = mates.filter(v => v.hp < 70 && Math.hypot(v.x - f.x, v.z - f.z) < 16).sort((a, b) => a.hp - b.hp)[0];
    // C: a pack at the feet of the one most hurt, when the shooting stops
    if (f.ab.c && engaged && e && f.hp < 60 && R() < dt * 1.5) { const dx = e.x - f.x, dz = e.z - f.z, L = Math.hypot(dx, dz) || 1, x = f.x + dx / L * 2.5, z = f.z + dz / L * 2.5; botCast(f, 'c', { x, z, ax: Math.abs(dx) > Math.abs(dz) ? 1 : 0 }); }   // C: a wall between her and the rival when it goes badly
    // E: repair the one most hurt in reach, or herself
    if (f.ab.e && hurt && R() < dt * 2) { const v = hurt === f || Math.hypot(hurt.x - f.x, hurt.z - f.z) > MER.mend.reach ? f : hurt; botCast(f, 'e', { t: v.key }); }
    // Q: link a teammate in a fight (or herself in one she is losing)
    if (f.ab.q && last && !sees && dE > 5 && dE < 18 && roll) { const tx = last.x, tz = last.z, dx = tx - f.x, dz = tz - f.z, dd = Math.hypot(dx, dz), T = cl(dd / 10, .35, 1), y0 = eyeY(f) - .1, ty = hAt(tx, tz) + .1;   // Q: a Slow Orb where a rival was heard
      botCast(f, 'q', { x: f.x, y: y0, z: f.z, vx: dx / T, vy: (ty - y0 + LOB_G / 2 * T * T) / T, vz: dz / T }); }
  }
  function meridianUlt(f, B, P, side, sees, engaged, fresh, near, dE, e, dt) {
    const v = merFallen(f); if (v && !engaged && R() < dt * 2) botCast(f, 'x', { t: v.key });
    else if (engaged && f.hp < 45 && R() < dt * 3) botCast(f, 'x', { self: 1 });
  }
