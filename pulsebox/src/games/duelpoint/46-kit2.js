  /* ---------- 46 kit, second part: every operative's C, and VANTA ----------
     VEX     C Gloom: a lobbed orb that bursts into dark; rivals caught see only 5 m for 3.5 s.
     IRIS    C Watcher: an eye fixed where you aim (up to 22 m); for 20 s it marks rivals who walk into its view.
     BASTION C Ward Beacon: set at your feet, it stays and pulses shield into teammates near it (48).
     NOVA    C Propulsion: straight up, high enough for a ledge.
     WRAITH  C Tether: an anchor at your feet; the key again steps you back to it (free), any time that round.
     TALON   C Shock Bolt: bounces once, then bursts for up to 45 within 3.5 m.
     EMBER   C Flashpoint: a flash that flies ahead and bends round the corner, left (left click) or right (right click).
     AXIOM   C Slow Field: a lobbed canister that waits where it lands; a rival near it opens a 5 m slowing field (48).
     VANTA (Duelist)
             C Phase Front: a wall of light rolls 14 m out ahead along the nearest straight line, stopping bullets and sight
               (anyone can walk through it); it holds 5 s where it stops.
             Q Sunder: an instant bolt down the aim (a head it meets in the open: dead); it goes on through walls, Exposing (25% more damage taken, 4 s).
             E Overcharge: for 12 s, a rival you kill leaves a charge where they fell; shoot it within 3 s for a ward that
               stops the next hit (20 s). Comes back after two kills.
             X Duel Field: a beam; the first rival it meets is sealed in a dome with you for up to 12 s: nobody else sees
               in, shoots in or gets in, and neither of you gets out, until one of you falls.
     Lobbed things share one flight (gravity 14, the same as a firebomb), so the aiming arc the preview draws is the path. */
  const LOB_G = 14;
  function kitAim2(f, key, d, S, alt) {
    const e = eyeY(f), lob = (sp, up) => ({ x: f.x + d[0] * .5, y: e - .1 + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp + f.vx * .4, vy: d[1] * sp + up, vz: d[2] * sp + f.vz * .4 });
    if (key.startsWith('tessel')) return tesselAim(f, key, d, S, alt);   // (47: Tessel)
    if (key.startsWith('meridian')) return meridianAim(f, key, d, S, alt);   // (49: Prime Meridian)
    if (key === 'vexc') { const L = Math.hypot(d[0], d[1], d[2]) || 1; return { x: f.x, y: e - .15, z: f.z, dx: d[0] / L, dy: d[1] / L, dz: d[2] / L }; }   // Gloom: straight along the view, through everything
    if (key === 'talonc') { const q = finite(f.drawQ) ? f.drawQ : 1, sp = lp(10, 30, q); return { x: f.x + d[0] * .5, y: e - .1 + d[1] * .5, z: f.z + d[2] * .5, vx: d[0] * sp, vy: d[1] * sp + lp(2, .6, q), vz: d[2] * sp, g: lp(16, 4, q), b: drawB('c', q) }; }   // Shock Dart: drawn like the Recon Dart, up to 1 bounce
    if (key === 'axiomc') return lob(alt ? 8 : 14, 3);
    if (key === 'irisc') return lob(alt ? 8 : 15, alt ? 2 : 3);   // Watcher: thrown on an arc (the other click: a short lob)
    if (key === 'bastionc') return lob(alt ? 4 : 7.5, alt ? 2 : 3.2);   // Ward Beacon: thrown, a short underhand arc (the other click: a shorter one)
    if (key === 'wraithc') return { x: f.x, y: f.y, z: f.z };
    if (key === 'novac' || key === 'vantae') return {};
    if (key === 'emberc') {   // ahead (as far as is open, up to 5 m), then round the corner (up to 4 m)
      const fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw), side = alt ? 1 : -1, sx = Math.cos(f.yaw) * side, sz = -Math.sin(f.yaw) * side;
      const a = Math.max(1, Math.min(5, los(f.x, e, f.z, f.x + fx * 5, e, f.z + fz * 5) - .4)), ax = f.x + fx * a, az = f.z + fz * a, b = Math.max(.5, Math.min(4, los(ax, e, az, ax + sx * 4, e, az + sz * 4) - .4));
      return { ax, az, x: ax + sx * b, y: e + .3, z: az + sz * b }; }
    if (key === 'vantac') { const fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw); return { x: f.x + fx * 1.2, z: f.z + fz * 1.2, dx: fx, dz: fz }; }   // Phase Front: it rolls the way you aim, at any angle
    if (key === 'vantaq') return { x: f.x + d[0] * .6, y: e + d[1] * .6, z: f.z + d[2] * .6, dx: d[0], dy: d[1], dz: d[2] };
    if (key === 'vantax') { const Z = duelZone(f, d); return { t: Z.t ? Z.t.key : '', px: r2(Z.p[0]), py: r2(Z.p[1]), pz: r2(Z.p[2]), fail: !Z.t }; }   // (nobody in the circle: it is not spent)
    return undefined;
  }
  /* Duel Field: you point at a spot (where your aim meets the world, up to 40 m, brought down to the floor) and a circle of
     DUEL_R metres opens there; the rival standing nearest its middle is taken into the dome with you. */
  const DUEL_R = 5;
  function duelZone(f, d) {
    const S = castShot(f, d), o = [f.x, eyeY(f), f.z], L = Math.min(40, S.dist || 40), px = o[0] + d[0] * L, pz = o[2] + d[2] * L, p = [px, hAt(px, pz), pz];
    let t = null, bd = DUEL_R; for (const v of M.fs) { if (!v.alive || v.team === f.team || v.duel || !duelOk(f, v)) continue; const dd = Math.hypot(v.x - p[0], v.z - p[2]); if (dd < bd && Math.abs(v.y - p[1]) < 3) { bd = dd; t = v; } }
    return { t, p };
  }
  // (kept for the bots: the rival straight down the aim)
  function duelTarget(f, d) {
    const S = castShot(f, d); if (S.hit && S.dist <= 40 && !S.hit.f.duel) return S.hit.f;
    let best = null, bd = .045; const o = [f.x, eyeY(f), f.z];
    for (const v of M.fs) { if (!v.alive || v.team === f.team || v.duel || !duelOk(f, v)) continue; const dx = v.x - o[0], dy = v.y + 1.1 - o[1], dz = v.z - o[2], L = Math.hypot(dx, dy, dz); if (L > 40) continue;
      const a = Math.acos(cl((dx * d[0] + dy * d[1] + dz * d[2]) / L, -1, 1)); if (a < bd && los(o[0], o[1], o[2], v.x, v.y + 1.1, v.z) >= L - .4) { best = v; bd = a; } }
    return best;
  }
  // in a Duel Field? only its other half counts (for sight, shots and harm)
  const duelOk = (a, b) => !a || !b || a === b || (a.duel ? a.duel.id : 0) === (b.duel ? b.duel.id : 0);
  function kitApply2(f, key, d) {
    const K2 = M.kit;
    if (key.startsWith('tessel')) return tesselApply(f, key, d);   // (47: Tessel)
    if (key === 'vexc') { let dx = d.dx, dy = d.dy, dz = d.dz; if (![dx, dy, dz].every(finite)) { dx = d.vx; dy = d.vy; dz = d.vz; } const L = Math.hypot(dx, dy, dz); if (![d.x, d.y, d.z].every(finite) || !(L > 0)) return false;
      const G2 = { x: d.x, y: d.y, z: d.z, dx: dx / L, dy: dy / L, dz: dz / L, s: 0, by: f, hit: {} }; K2.shades.push(G2); emit('shadeGo', G2); return true; }
    if (key === 'talonc' || key === 'axiomc') { if (![d.x, d.y, d.z, d.vx, d.vy, d.vz].every(finite) || Math.hypot(d.vx, d.vy, d.vz) > 40) return false; if (key === 'talonc') emit('bowShot', f, 'c'); K2.lobs.push({ k: key, x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, t: 0, by: f, g: key === 'talonc' && finite(d.g) ? cl(d.g, 2, 20) : 0, rb: key === 'talonc' ? .7 : .45, bounce: key === 'talonc' ? (d.b != null ? cl(d.b | 0, 0, 1) : 1) : 0, id: typeof d.id === 'string' ? d.id.slice(0, 48) : kitId(f, 'c') }); return true; }
    if (key === 'irisc') { if (![d.x, d.y, d.z].every(finite)) return false; const thrown = [d.vx, d.vy, d.vz].every(finite);
      K2.eyes = K2.eyes.filter(W => W.by !== f); const W = { id: kitId(f, 'c') + ':' + (K2.eyeN = (K2.eyeN || 0) + 1), x: d.x, y: d.y, z: d.z, vx: thrown ? d.vx : 0, vy: thrown ? d.vy : 0, vz: thrown ? d.vz : 0, t: 0, fly: thrown, mode: thrown ? null : 'hover', ty: d.y, yaw: finite(d.yaw) ? d.yaw : f.yaw, pings: 0, next: .15, fade: 0, by: f, seen: 0 };
      if (thrown) W.yaw = yawTo(0, 0, d.vx, d.vz); K2.eyes.push(W); if (!thrown) emit('eyeLand', W); return true; }   // (a bot sets one hovering where it stands)
    if (key === 'bastionc') { if ([d.vx, d.vy, d.vz].every(finite) && [d.x, d.y, d.z].every(finite) && Math.hypot(d.vx, d.vy, d.vz) < 20) { K2.lobs.push({ k: key, x: d.x, y: d.y, z: d.z, vx: d.vx, vy: d.vy, vz: d.vz, t: 0, by: f, bounce: 0, id: typeof d.id === 'string' ? d.id.slice(0, 48) : kitId(f, 'c') }); return true; } return placeBeacon(f, d); }   // (thrown; a bot's is set where it stands: 48)
    // (Propulsion: high enough to land on a shipping container, 3 m)
    if (key === 'novac') {   // Propulsion: 13 m/s up. A second within 3 s of the first (in the air, or off a box the first put her on) lifts her
      // no higher than the first could from where it started, and one cast in the air no higher than one from the floor below: two in a row never clear a wall
      if (!f.net) { const chain = f.updAt != null && f.updAt <= M.time && M.time - f.updAt < 3, base = chain ? f.updFrom : f.ground ? f.y : groundAt(f.x, f.z, f.y);
        if (!chain) f.updFrom = base; f.updAt = M.time; const need = base + 13 * 13 / (2 * GRAV) - f.y;
        if (f.ground && !chain) f.vy = 13; else if (need > 0) f.vy = Math.max(f.vy, Math.sqrt(2 * GRAV * need)); f.ground = false; }
      emit('updraft', f); return true; }
    if (key === 'wraithc') {
      if (d.back) { const T = f.tether; f.tether = null; if (T) { const from = [f.x, f.z]; if (!f.net) { f.x = T.x; f.z = T.z; f.y = T.y; f.vx = f.vz = f.vy = 0; } f.tpAt = M.time; emit('tetherBack', f, from, [T.x, T.z]); } return true; }
      if (![d.x, d.z].every(finite)) return false; f.tether = { x: d.x, z: d.z, y: groundAt(d.x, d.z, (finite(d.y) ? d.y : 0) + .1), hp: TETHER_HP, hitT: 0 }; emit('tetherSet', f); return true; }
    if (key === 'emberc') { const fl = { x: d.x, y: d.y, z: d.z, t: .55, by: f }; M.flares.push(fl); emit('flare', fl); emit('curveFlash', f, d); return true; }
    if (key === 'vantac') {   // the wall: a thin slab across the way it rolls, 6 m wide and 3 m tall
      let dx = d.dx, dz = d.dz; if (![dx, dz].every(finite)) { dx = d.ax ? d.dir : 0; dz = d.ax ? 0 : d.dir; } const L = Math.hypot(dx, dz); if (!(L > 0) || ![d.x, d.z].every(finite)) return false; dx /= L; dz /= L;
      const w = { x0: 0, x1: 0, z0: 0, z1: 0, t: 99, grow: 0, soft: true, front: { x: d.x, z: d.z, y: hAt(d.x, d.z) > 2 ? 0 : hAt(d.x, d.z), dx, dz, s: 0, hold: 0, by: f } }; placeFront(w); M.walls.push(w); emit('front', w); return true; }
    if (key === 'vantaq') { if (![d.x, d.y, d.z, d.dx, d.dy, d.dz].every(finite)) return false; const B = { x: d.x, y: d.y, z: d.z, dx: d.dx, dy: d.dy, dz: d.dz, s: 0, by: f, hit: {} }; K2.nulls.push(B); emit('nullGo', B); return true; }   // Sunder: a warped shield of light flying through walls; rivals it passes are nullified
    if (key === 'vantae') { f.over = OVER.T; f.ward = OVER.T; emit('overcharge', f); return true; }   // Overcharge: a shield at once, and a 12 s meter
    if (key === 'vantax') {
      const v = d.t && M.byKey[d.t]; emit('duelZone', f, d);
      if (v && v.alive && f.alive && !v.duel && !f.duel && (d.px == null || Math.hypot(v.x - d.px, v.z - d.pz) < DUEL_R + 3)) { const mx = (f.x + v.x) / 2, mz = (f.z + v.z) / 2, r = Math.max(7.5, Math.hypot(f.x - v.x, f.z - v.z) / 2 + 3), D = { id: f.key + '>' + v.key + ':' + M.round, x: mx, z: mz, r, until: M.time + 12, a: f, b: v };
        D.by = f; f.duel = v.duel = D; f.scoped = v.scoped = 0; emit('duelStart', D); }
      else if (f === me()) say('THE BEAM MET NOBODY', DIM);
      return true; }
    return false;
  }
  /* Sunder, all at once: the bolt runs 35 m down the aim in an instant. The first rival it meets in the open takes it
     (a head: dead; the body 45, the legs 30) and is Exposed; it goes on through walls, and every rival it passes there is
     Exposed (no harm through a wall). Each device does this for its own fighters, as with every ability's harm. */
  function sunderNow(f, d) {
    const L0 = .6, o = [d.x - d.dx * L0, d.y - d.dy * L0, d.z - d.dz * L0], dir = [d.dx, d.dy, d.dz];
    let wall = rayGrid(o[0], o[1], o[2], dir[0], dir[1], dir[2], 40); for (const w of M.walls) { if (w.soft) continue; const t = rayBox(o, dir, [w.x0, 0, w.z0], [w.x1, 3 * w.grow, w.z1]); if (t > 0 && t < wall) wall = t; }
    let first = null, fd = wall; for (const v of M.fs) { if (!enemyOf(f, v) || !duelOk(f, v)) continue; const hb = hitboxes(v), th = raySphere(o, dir, hb.head, hb.hr), tb = rayFrame(o, dir, hb, hb.body), ta = rayFrame(o, dir, hb, hb.arms), tbody = tb > 0 && (ta <= 0 || tb <= ta) ? tb : ta, near = th > 0 && (tbody <= 0 || th <= tbody) ? th : tbody;
      if (near > 0 && near < fd) { fd = near; first = { v, head: near === th, leg: near === tb && o[1] + dir[1] * tb < hb.leg }; } }
    for (const v of localFs()) { if (!enemyOf(f, v) || !duelOk(f, v)) continue; let on = first && first.v === v;
      if (!on) for (const hy of [eyeY(v) - .1, v.y + 1, v.y + .4]) { const px = v.x - o[0], py = hy - o[1], pz = v.z - o[2], along = px * dir[0] + py * dir[1] + pz * dir[2]; if (along < 0 || along > 35) continue; if (Math.hypot(px - dir[0] * along, py - dir[1] * along, pz - dir[2] * along) < .7) { on = true; break; } }
      if (!on) continue; v.exposed = 4; emit('sundered', v, { by: f }); if (v === me()) say('EXPOSED', WARN);
      if (first && first.v === v) applyDamage(v, first.head ? 200 : first.leg ? 30 : 45, f, first.head, 'sunder', first.leg); }
  }
  /* Iris's Watcher: a big eye thrown on an arc. On a wall it sticks there, looking out; anywhere else (the floor, a box,
     the ceiling, or nothing in 3 s) it hovers about head high, turning slowly. It pings at once: every rival it can see
     is shown for EYE_SHOW s; then twice more, EYE_GAP s apart, and after the third it fades away. One hit puts it out. */
  const EYE_GAP = 3, EYE_SHOW = 1, EYE_PINGS = 3, EYE_FADE = 1.8;
  function irisEye(f) { return M && M.kit ? M.kit.eyes.find(W => W.by === f && !W.down) : null; }
  // what the eye can see: on a wall, everything in front of it; hovering, all the way round
  function eyePing(W) { let n = 0;
    for (const v of M.fs) { if (!v.alive || !enemyOf(W.by, v) || !duelOk(W.by, v)) continue; const dd = Math.hypot(v.x - W.x, v.z - W.z); if (dd > 30 || (W.mode === 'wall' && Math.abs(angDiff(yawTo(W.x, W.z, v.x, v.z), W.yaw)) > 1.45)) continue;
      if (los(W.x, W.y, W.z, v.x, eyeY(v) - .1, v.z) < Math.hypot(dd, eyeY(v) - .1 - W.y) - .4) continue; v.reveal = Math.max(v.reveal, EYE_SHOW); v.shownAt = M.time; n++; }
    W.seen = n; emit('eyeSpot', W); }
  function breakEye(W, fromNet) { const K2 = M.kit; if (!K2 || W.down) return; W.down = true; K2.eyes = K2.eyes.filter(q => q !== W); emit('eyeDown', W); if (!fromNet) net({ t: 'ed', id: W.id }); }
  /* Phase Front: a tall face FRONT.half each side of its line and a wing at each end swept back 45° toward Vanta. It rolls
     the way she aimed; x0..z1 hold the box round all of it */
  const FRONT = { half: 3, wing: 2.4, h: 7, len: 14, v: 2.6 };
  function frontSegs(F) { const cx = F.x + F.dx * F.s, cz = F.z + F.dz * F.s, px = -F.dz, pz = F.dx, h = FRONT.half, c = Math.SQRT1_2 * FRONT.wing;
    const ax = cx - px * h, az = cz - pz * h, bx = cx + px * h, bz = cz + pz * h;
    return [[ax, az, bx, bz], [bx, bz, bx + px * c - F.dx * c, bz + pz * c - F.dz * c], [ax, az, ax - px * c - F.dx * c, az - pz * c - F.dz * c]]; }
  const placeFront = w => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const sg of frontSegs(w.front)) { x0 = Math.min(x0, sg[0], sg[2]); x1 = Math.max(x1, sg[0], sg[2]); z0 = Math.min(z0, sg[1], sg[3]); z1 = Math.max(z1, sg[1], sg[3]); } w.x0 = x0; w.x1 = x1; w.z0 = z0; w.z1 = z1; };
  // Overcharge's charge, shot: the shooter's own device decides, and tells the others
  function hexShot(f, S) {
    const K2 = M.kit; if (!K2 || !K2.hexes.length) return false;
    for (const h of K2.hexes) { const mine = h.by === f; if (!mine && !enemyOf(h.by, f)) continue; const t = raySphere(S.o, S.d, [h.x, h.y, h.z], .42); if (t > 0 && t < S.dist + .3) { if (mine) takeHex(f, h, false); else dropHex(h, false); return true; } }   // (her own shot takes it; a rival's shot breaks it)
    return false;
  }
  function takeHex(f, h, fromNet) { const K2 = M.kit; K2.hexes = K2.hexes.filter(q => q !== h); f.over = OVER.T; f.ward = OVER.T; emit('wardOn', f, h); if (!fromNet) net({ t: 'hx', id: h.id, f: f.key }); }   // the shield back, the meter full again
  function dropHex(h, fromNet) { const K2 = M.kit; if (!K2.hexes.includes(h)) return; K2.hexes = K2.hexes.filter(q => q !== h); emit('hexGone', h); if (!fromNet) net({ t: 'hd', id: h.id }); }
  /* Overcharge: OVER.T s of meter; the shield takes one gunshot and breaks (the meter runs on, another colour); a kill
     while the meter runs drops a medallion; Vanta's shot into it brings the shield back and fills the meter again */
  const OVER = { T: 12, medal: 6 };
  // Sunder: a warped shield of light NULLB.v m/s, NULLB.len m, NULLB.r wide each side, through anything; rivals it passes cannot use abilities for NULL_T s
  const NULLB = { v: 18, len: 30, r: 1.8 };
  function nullify(v) { v.null = Math.max(v.null || 0, NULL_T); v.nullAt = M.time; if (v.rdy) unready(v); emit('nullified', v); }
  on('kill', (v, by) => {
    if (!M || !by || !v || by === v || by.op !== 'vanta' || by.team === v.team || M.mode === 'demo') return; const K2 = M.kit || (M.kit = freshKit());
    if (by.over > 0) { const id = v.key + ':' + M.round + ':' + Math.round(M.time * 10), a = (Math.abs(Math.sin(v.x * 12.9898 + v.z * 78.233 + M.round)) * 43758.5453) % TAU; const h = { id, x: v.x, y: v.y + 1.25, z: v.z, vx: Math.cos(a) * 2.6, vy: 3.4, vz: Math.sin(a) * 2.6, t: OVER.medal, by }; K2.hexes.push(h); emit('hex', h); }   // (it pops out of them a random way)
    if ((by.ab.e | 0) < 1 && !by.net) { by.eK = (by.eK | 0) + 1; if (by.eK >= OPS.vanta.e.kills) { by.ab.e = 1; by.eK = 0; emit('abBack', by, 'e'); } }
  });
  function stepKits2(dt) {
    const K2 = M.kit;
    for (const f of M.fs) {
      for (const k of ['murk', 'exposed', 'ward', 'over', 'slowF']) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt);
      // signatures that come back with time
      const E = OPS[f.op] && OPS[f.op].e; if (E && E.rech && (f.ab.e | 0) < (E.max || 1) && M.phase === 'live' && !f.net && !(f.op === 'tessel' && tesselDorm(f, 'e'))) {   // (a Lightline set and not yet fired is still in use)
        f.eT = (f.eT || 0) + dt; if (f.eT >= E.rech) { f.ab.e = (f.ab.e | 0) + 1; f.eT = 0; emit('abBack', f, 'e'); } }   // (one charge at a time, up to the most it holds)
    }
    // the lobbed ones: Gloom, Shock Bolt (one bounce), Slow Field
    for (const B of K2.lobs) {
      B.t += dt; B.vy -= (B.g || LOB_G) * dt; const sp = Math.hypot(B.vx, B.vy, B.vz) || 1, step = sp * dt, dx = B.vx / sp, dy = B.vy / sp, dz = B.vz / sp, hit = rayGrid(B.x, B.y, B.z, dx, dy, dz, step + .05);
      if (hit < step + .05 || B.t > 3) {
        B.x += dx * Math.max(0, hit - .08); B.y += dy * Math.max(0, hit - .08); B.z += dz * Math.max(0, hit - .08);
        if (B.bounce > 0 && B.t <= 3) { B.bounce--; const n = rayN, dot = B.vx * n[0] + B.vy * n[1] + B.vz * n[2]; const rb = B.rb || .45; B.vx = (B.vx - 2 * dot * n[0]) * rb; B.vy = (B.vy - 2 * dot * n[1]) * rb; B.vz = (B.vz - 2 * dot * n[2]) * rb; emit('lobBounce', B); continue; }
        B.done = true; lobLand(B);
      } else { B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; }
    }
    K2.lobs = K2.lobs.filter(B => !B.done);
    // Gloom: a wide shadow that flies straight on through walls and floors; every rival it passes over sees only 5 m for a while
    for (const G2 of K2.shades) { const s0 = G2.s; G2.s = Math.min(SHADE.len, G2.s + SHADE.v * dt); const steps = Math.max(1, Math.ceil((G2.s - s0) / .5));
      for (let n = 1; n <= steps; n++) { const s = s0 + (G2.s - s0) * n / steps, px = G2.x + G2.dx * s, py = G2.y + G2.dy * s, pz = G2.z + G2.dz * s;
        for (const v of localFs()) { if (!enemyOf(G2.by, v) || G2.hit[v.key]) continue; const cy = cl(py, v.y + .2, eyeY(v)); if (Math.hypot(v.x - px, cy - py, v.z - pz) > SHADE.r) continue;
          G2.hit[v.key] = 1; v.murk = Math.max(v.murk || 0, SHADE.T); emit('shaded', v, G2); if (v === me()) say('GLOOMED', WARN); } }
      if (G2.s >= SHADE.len) G2.done = true; }
    K2.shades = K2.shades.filter(G2 => !G2.done);
    for (const G2 of K2.glooms) G2.t -= dt; K2.glooms = K2.glooms.filter(G2 => G2.t > 0);
    // Slow Field: everyone the other side inside it, slowed while there
    for (const F of K2.fields) { F.t -= dt; for (const v of localFs()) if (enemyOf(F.by, v) && Math.hypot(v.x - F.x, v.z - F.z) < F.r && Math.abs(v.y - F.y) < 2) { if (!(v.slowF > 0) && v === me()) say('SLOWED', WARN); v.slowF = .2; } }
    K2.fields = K2.fields.filter(F => F.t > 0);
    // Watcher: flies, lands (a wall: stuck; anything else: it hovers), then pings three times and fades
    for (const W of K2.eyes) {
      W.t += dt;
      if (W.fly) {
        W.vy -= LOB_G * dt; const sp = Math.hypot(W.vx, W.vy, W.vz) || 1, step = sp * dt, dx = W.vx / sp, dy = W.vy / sp, dz = W.vz / sp, hit = rayGrid(W.x, W.y, W.z, dx, dy, dz, step + .05);
        if (hit < step + .05) { const back = Math.max(0, hit - .1); W.x += dx * back; W.y += dy * back; W.z += dz * back; const n = rayN; W.fly = false; W.next = .15;
          if (Math.abs(n[1]) < .5) { W.mode = 'wall'; W.yaw = yawTo(0, 0, n[0], n[2]); W.x += n[0] * .32; W.z += n[2] * .32; W.ty = W.y; }   // stuck on the wall (its back against it), looking out
          else { W.mode = 'hover'; const up = rayGrid(W.x, W.y + .05, W.z, 0, 1, 0, 2.2); W.ty = n[1] > 0 ? W.y + Math.max(.3, Math.min(1.5, up - .5)) : W.y - .55; }
          emit('eyeLand', W); }
        else if (W.t > 3) { W.fly = false; W.mode = 'hover'; W.ty = W.y; W.next = .15; emit('eyeLand', W); }
        else { W.x += W.vx * dt; W.y += W.vy * dt; W.z += W.vz * dt; }
        continue;
      }
      if (W.mode === 'hover') { W.y += (W.ty - W.y) * Math.min(1, dt * 4); W.yaw += dt * .8; }   // (rising to its height, turning slowly to look round)
      if (W.pings < EYE_PINGS) { if ((W.next -= dt) <= 0) { eyePing(W); W.pings++; W.next = EYE_GAP; } }
      else if ((W.fade += dt) >= EYE_FADE) { W.down = true; emit('eyeGone', W); }
    }
    K2.eyes = K2.eyes.filter(W => !W.down);
    // (Ward Beacon: 48)
    // Phase Front: rolls out 14 m, through walls and all, then holds
    for (const w of M.walls) { const F = w.front; if (!F) continue;
      // rivals just ahead of it (within its width, up to 5 m in front) stay shown to Vanta's side through it
      { const cx = F.x + F.dx * F.s, cz = F.z + F.dz * F.s; for (const q of M.fs) { if (!q.alive || q.team === F.by.team) continue; const rx = q.x - cx, rz = q.z - cz, ahead = rx * F.dx + rz * F.dz, side = Math.abs(rx * -F.dz + rz * F.dx); if (ahead > -.3 && ahead < 5 && side < FRONT.half + .3) q.reveal = Math.max(q.reveal || 0, .25); } }
      if (F.s < FRONT.len && !F.stop) { F.s = Math.min(FRONT.len, F.s + dt * FRONT.v); placeFront(w); }   // (it rolls through walls)
      else { F.hold += dt; if (F.hold >= 5) w.t = 0; } }
    // Sunder: flies 40 m/s for 35 m through anything; rivals it passes are Exposed
    for (const B of K2.sunders) if ((B.t -= dt) <= 0) B.done = true;   // (the bolt is instant: this is only how long it shows)
    K2.sunders = K2.sunders.filter(B => !B.done);
    for (const h of K2.hexes) { h.t -= dt; if (h.vy != null && !h.rest) { h.vy -= 9 * dt; const nx = h.x + h.vx * dt, nz = h.z + h.vz * dt, ny = h.y + h.vy * dt; if (solidAt(nx, nz, ny - .3)) { h.vx = h.vz = 0; } else { h.x = nx; h.z = nz; } h.y = ny; const g0 = hAt(h.x, h.z) + .9; if (h.vy < 0 && h.y <= g0) { h.y = g0; h.rest = true; } } }   // (the medallion pops out, falls and floats there)
    K2.hexes = K2.hexes.filter(h => h.t > 0);
    for (const f of M.fs) { if (f.over > 0 && f.ward > f.over) f.ward = f.over; if (!(f.over > 0) && f.op === 'vanta') f.ward = 0; }   // (the shield ends with the meter)
    for (const B of K2.nulls) { const s0 = B.s; B.s = Math.min(NULLB.len, B.s + NULLB.v * dt); const steps = Math.max(1, Math.ceil((B.s - s0) / .5));
      for (let n = 1; n <= steps; n++) { const s = s0 + (B.s - s0) * n / steps, px = B.x + B.dx * s, py = B.y + B.dy * s, pz = B.z + B.dz * s;
        for (const v of localFs()) { if (!enemyOf(B.by, v) || B.hit[v.key]) continue; const cy = cl(py, v.y + .2, eyeY(v)); if (Math.hypot(v.x - px, cy - py, v.z - pz) > NULLB.r) continue; B.hit[v.key] = 1; nullify(v); } }
      if (B.s >= NULLB.len) B.done = true; }
    K2.nulls = K2.nulls.filter(B => !B.done);
    for (const q of M.fs) { const D = q.duel; if (D && D.by && q.alive && enemyOf(D.by, q)) { if (!(q.null > 0)) q.nullAt = M.time; q.null = Math.max(q.null || 0, .25); } }   // Duel Field: the rival in it is nullified while it lasts
    // a bot with Overcharge takes its charge a moment after the kill
    for (const h of K2.hexes) if (h.by.bot && !h.by.net && h.t < 2.5 && h.by.alive) { takeHex(h.by, h, false); break; }
    // Duel Field: kept inside; over when one falls, leaves, or the time runs out
    for (const f of M.fs) { const D = f.duel; if (!D) continue; const o = D.a === f ? D.b : D.a;
      if (!f.alive || !o || !o.alive || o.gone || f.gone || o.duel !== D || M.phase !== 'live') { f.duel = null; if (o && o.duel === D) o.duel = null; emit('duelEnd', D, f.alive ? f : o && o.alive ? o : null); continue; }
      if (!f.net) { const dx = f.x - D.x, dz = f.z - D.z, L = Math.hypot(dx, dz), R2 = D.r - RAD; if (L > R2) { const k = R2 / L, nx = D.x + dx * k, nz = D.z + dz * k; if (!blocked(nx, nz, f.y)) { f.x = nx; f.z = nz; } f.vx *= .3; f.vz *= .3; } } }
    stepTessel(dt);   // (47: Lightlines, Lull, Glasshouse)
    stepMeridian(dt);   // (49: packs, links, repair beams, failsafes)
  }
  /* Wraith's Tether: a small cursed box set at her feet. Rivals see it, and TETHER_HP bullets break it. The C key again,
     within TETHER_R of it, steps her back to it (further than that: TOO FAR, and nothing is spent) */
  const TETHER_R = 30, TETHER_HP = 3;
  function hurtTether(q, fromNet) { const T = q.tether; if (!T) return; T.hp--; T.hitT = .2; emit('tetherHit', q, T); if (T.hp <= 0) { q.tether = null; emit('tetherDown', q, T); if (q === me()) say('TETHER BROKEN', WARN); } if (!fromNet) net({ t: 'th', o: q.key }); }
  SHOT_PROPS.push(f => { const out = []; for (const q of M.fs) if (q.tether && q.team !== f.team) { const T = q.tether; out.push({ c: [T.x, T.y + .32, T.z], r: .34, hit: () => hurtTether(q, false) }); } return out; });
  // where a lobbed thing lands
  const SHADE = { v: 16, len: 32, r: 2.2, T: 3 };   // Gloom: speed (m/s), how far, how wide (each side of its line), how long it lasts
  function lobLand(B) {
    const K2 = M.kit, x = B.x, z = B.z, y = hAt(x, z);
    if (B.k.startsWith('tessel')) { tesselLand(B, x, z); return; }   // (47: Bloom and Lull)
    if (B.k === 'meridianc') { meridianLand(B, x, z); return; }   // (49: a Mend Pack)
    if (B.k === 'vexc') { const G2 = { x, y: Math.max(y, B.y), z, t: 4.5, by: B.by }; K2.glooms.push(G2); emit('gloomPop', G2);
      for (const v of localFs()) { if (!enemyOf(B.by, v)) continue; const d = Math.hypot(v.x - x, v.z - z); if (d > 7 || los(x, G2.y + .4, z, v.x, eyeY(v), v.z, false) < Math.hypot(d, eyeY(v) - G2.y - .4) - .4) continue; v.murk = 4.5; if (v === me()) say('GLOOM', OPS.vex.col); } }
    if (B.k === 'talonc') { emit('shockPop', { x, y: B.y, z, by: B.by });
      for (const v of localFs()) { if (!enemyOf(B.by, v)) continue; const d = Math.hypot(v.x - x, v.y + .9 - B.y, v.z - z); if (d > 3.5 || los(x, B.y + .2, z, v.x, v.y + .9, v.z, false) < d - .5) continue; applyDamage(v, Math.round(36 * cl(1.25 - d / 3.5, .3, 1)), B.by, false, 'shockbolt'); } }
    if (B.k === 'axiomc') placeCan(B, x, y, z);   // (48: it waits where it lands)
    if (B.k === 'bastionc') placeBeacon(B.by, { x, z, id: B.id });   // (48: the Ward Beacon stands where it lands)
  }
