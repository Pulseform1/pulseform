
  /* ================= hit and death effects ================= */
  // Mild, stylized cartoon blood, never graphic. Settings > Blood Effects (S.set.blood):
  //   'low' (the default): small red cartoon droplets on hits that vanish as they land, now and then a small red
  //     splat on a road or sidewalk, and a small mark under a fallen body. Every mark shrinks away within seconds.
  //   'off': no blood at all. Hits and knock-downs give small grey cartoon dust puffs only.
  // Nothing is ever painted into the ground for good, nobody comes apart, and fallen bodies stay where they fall, whole and
  // in 3D (only the farthest are cleared past the graphics quality's body limit: 160 on Low, 260 on Medium, 400 on High).
  // Hard caps keep the lists short, so blood never piles up and phones stay smooth.
  // The stain layer (512px chunks, half resolution, the 90 most recently touched kept) now only holds tyre marks.
  const SC = 512, stains = new Map();
  function stainChunk(cx, cy, make) {
    const key = cx + ',' + cy; let c = stains.get(key);
    if (c) { stains.delete(key); stains.set(key, c); return c; }
    if (!make) return null;
    c = document.createElement('canvas'); c.width = c.height = SC / 2; c.g = c.getContext('2d', { willReadFrequently: true });
    stains.set(key, c); if (stains.size > 90) stains.delete(stains.keys().next().value);
    return c;
  }
  // paint something into every stain chunk that the box around (x, y, r) touches
  function stamp(x, y, r, f) {
    for (let cy = Math.floor((y - r) / SC); cy <= Math.floor((y + r) / SC); cy++) for (let cx = Math.floor((x - r) / SC); cx <= Math.floor((x + r) / SC); cx++) {
      const c = stainChunk(md(cx, WPX / SC), md(cy, WPY / SC), true), g = c.g;   // shared by every copy of the map
      g.setTransform(.5, 0, 0, .5, -cx * SC / 2, -cy * SC / 2); f(g); c.dirty = true;
    }
  }
  const onMap = (x, y) => tileAt(x, y) !== WATER;
  const bloodLow = () => !(S && S.set && S.set.blood === 'off');

  const GORE0 = { bodies: 260, drops: 700 }, goreCap = () => (X && X.q && X.q.gore) || GORE0;   // set by the graphics quality (74-world3.js)
  const DROPS_MAX = 100, POOLS_MAX = 24, PUFFS_MAX = 50, MARK_T = 4.5, STAIN_P = .2;
  const stainable = (x, y) => { const t = tileAt(x, y); return t === ROAD || t === WALK || t === PLAZA; };
  // a small grey cartoon dust puff where something got hit (rides the smoke list: it rises, grows and fades)
  function puff(x, y, n = 1, s = 1) {
    for (let k = 0; k < n && GS.smoke.length < PUFFS_MAX; k++) GS.smoke.push({ x: x + rr(-6, 6) * s, y: y + rr(-6, 6) * s, r: (3 + R() * 3) * s, t: -k * .05, T: .32 + R() * .12, dust: true });
  }
  // a hit: (Low) a few small red cartoon droplets that vanish when they land; (Off) grey dust puffs instead
  function bleed(x, y, n, a, sp, up = 1) {
    if (!GS.drops) return;
    if (!bloodLow()) { puff(x, y, n >= 30 ? 3 : n >= 12 ? 2 : 1); return; }
    n = Math.min(Math.ceil(n / 4), 8, Math.min(goreCap().drops, DROPS_MAX) - GS.drops.length); if (n <= 0) return;
    for (let k = 0; k < n; k++) {
      const t = a === undefined ? R() * TAU : a + (R() - .5) * 1.1, s = Math.min(sp, 260) * (.2 + R() * .5);
      GS.drops.push({ x, y, z: 6 + R() * 8, vx: Math.cos(t) * s * .6, vy: Math.sin(t) * s * .6, vz: (55 + R() * 85) * up, r: 1.6 + R() * 1.5 });
    }
  }
  // Low only: a small red mark on a road or sidewalk (under a fallen body, or now and then where drops land); it grows a
  // little, stays a moment, then shrinks away. Capped, so marks never pile up.
  function pool(x, y, max, T = MARK_T) { if (bloodLow() && max > 0 && stainable(x, y) && GS.pools.length < POOLS_MAX) GS.pools.push({ x, y, r: 1.5, max: Math.min(max, 13), t: 0, T }); }
  // a hit mark: an occasional small splat beside the target
  function splat(x, y, s) { if (R() < .5) pool(x, y, Math.min(s * 1.6, 8), 3); }

  /* ---------- fallen bodies ---------- */
  // a body topples over (or, run over at speed, is knocked down already lying there, a little squashed; burnt by fire
  // or a blast, charred) and stays there, in 3D, for the rest of the run (past the body limit, the one farthest from the
  // camera is cleared: the bodies round you and the fight always stay). A body that has stopped sliding never moves
  // again, so the 3D view works out its parts once and reuses them (77-actors.js)
  function corpse(p, how, a, push) {
    const pose = [rr(-.5, .5), rr(-.5, .5), rr(-.4, .4), rr(-.4, .4)];
    const c = { x: p.x, y: p.y, a: a + Math.PI / 2 + rr(-.5, .5), look: p.look, miss: {}, pose, vx: Math.cos(a) * push, vy: Math.sin(a) * push, t: 0, age: 0, fade: 0, big: p.boss || (p.kind && KINDS[p.kind].big) || p.big ? bigOf(p) : 1, flat: how === 'flat', burnt: how === 'burn', cop: p.kind && KINDS[p.kind].law };
    GS.corpses.push(c);
    // the graphics quality's limit (160 on Low up to 400 on High); on Auto, a phone already struggling at its lowest
    // sharpness keeps the Low number
    const cap = X && X.auto && (X.cap30 || X.dyn <= X.minDyn) ? Math.min(goreCap().bodies, 160) : goreCap().bodies;
    // too many bodies: the one farthest from the camera goes (two at most per new body, so a lowered limit is reached a
    // little at a time instead of clearing a whole street at once)
    for (let n = 0; n < 2 && GS.corpses.length > cap; n++) {
      let fi = 0, fd = -1; for (let i = 0; i < GS.corpses.length; i++) { const q = GS.corpses[i], d = hyp(q.x - GS.cam.x, q.y - GS.cam.y); if (d > fd) { fd = d; fi = i; } }
      GS.corpses.splice(fi, 1);
    }
    return c;
  }

  /* ---------- deaths ---------- */
  // how: shot | head | blast (shotgun) | boom (explosion) | flat (car at speed) | hit (car, slower) | burn
  // The kill stats keep counting the same way (headshots, blast kills), so challenges and achievements are unchanged.
  function goreDeath(p, how, a, force) {
    const x = p.x, y = p.y;
    if (how === 'head') GS.stats.heads++;
    else if (how === 'blast') { const n = 1 + Math.floor(R() * 3); GS.stats.limbs += n; if (R() < n / 5) GS.stats.heads++; }
    else if (how === 'boom') GS.stats.limbs += 5;
    else if (how === 'flat') GS.stats.splats++;
    if (how === 'boom') {
      // thrown by the blast, charred, in a cloud of dark smoke
      corpse(p, 'burn', a, 220 + force * .2);
      for (let q = 0; q < (p.boss ? 6 : 3); q++) GS.smoke.push({ x: x + rr(-10, 10), y: y + rr(-10, 10), r: 9, t: -q * .08, T: 1.2, dark: true });
      puff(x, y, 3, 1.6); return;
    }
    const c = corpse(p, how, a, how === 'flat' ? force * .25 : how === 'hit' ? force * .7 : how === 'blast' ? 180 : 60);
    if (how === 'burn') { for (let q = 0; q < 6; q++) GS.smoke.push({ x: x + rr(-8, 8), y: y + rr(-8, 8), r: 8, t: -q * .15, T: 1.6, dark: true }); return; }
    bleed(x, y, how === 'blast' || how === 'flat' ? 30 : how === 'head' ? 20 : 12, a, 260, 1);
    pool(c.x + c.vx * .15, c.y + c.vy * .15, how === 'blast' ? 13 : 11);
  }

  /* ---------- stepping ---------- */
  function stepGore(dt) {
    if (GS.prints.length) GS.prints.length = 0;
    if (GS.spurts.length) GS.spurts.length = 0;
    if (GS.gibs.length) GS.gibs.length = 0;
    const g = 900;
    for (let i = GS.drops.length - 1; i >= 0; i--) {
      const d = GS.drops[i]; d.vz -= g * dt; d.z += d.vz * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.z <= 0 || tileAt(d.x, d.y) === BLD) { if (d.z <= 0 && R() < STAIN_P) pool(d.x, d.y, 3.5 + d.r * 1.6, 2.5); GS.drops.splice(i, 1); }   // gone when it lands; now and then a tiny splat that soon fades
    }
    for (let i = GS.corpses.length - 1; i >= 0; i--) {
      const c = GS.corpses[i]; c.age = (c.age || 0) + dt;
      if (c.goT !== undefined && (c.goT -= dt) <= 0) { for (let q = 0; q < 5 && GS.smoke.length < PUFFS_MAX; q++) GS.smoke.push({ x: c.x + rr(-14, 14), y: c.y + rr(-14, 14), r: 8 + R() * 5, t: -q * .06, T: .9 + R() * .4, dust: true }); GS.corpses.splice(i, 1); continue; }
      if (c.t < 2) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(.03, dt); c.vy *= Math.pow(.03, dt); if (collideCircle(c, 10)) { c.vx *= -.3; c.vy *= -.3; } }
    }
    for (let i = GS.pools.length - 1; i >= 0; i--) {
      const p = GS.pools[i]; p.t += dt;
      if (p.t < (p.T || MARK_T)) p.r += dt * 12 * (1 - p.r / (p.max + 1)); else p.r -= dt * p.max / 1.2;
      if (p.r <= .3) GS.pools.splice(i, 1);
    }
    for (let i = GS.smoke.length - 1; i >= 0; i--) { const s = GS.smoke[i]; s.t += dt; s.x += 8 * dt; s.r += (s.dust ? 22 : 14) * dt; if (s.t > s.T) GS.smoke.splice(i, 1); }
  }
