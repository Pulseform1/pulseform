
  /* ================= gore ================= */
  // Blood that has landed, bodies that have been lying still a while and limbs that came to rest are painted into a
  // half-resolution stain layer (512px chunks, the 90 most recently touched kept), so the streets stay bloody for free.
  const SC = 512, stains = new Map();
  function stainChunk(cx, cy, make) {
    const key = cx + ',' + cy; let c = stains.get(key);
    if (c) { stains.delete(key); stains.set(key, c); return c; }
    if (!make) return null;
    c = document.createElement('canvas'); c.width = c.height = SC / 2; c.g = c.getContext('2d');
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
  const BLOOD = ['#9e0b0f', '#b3121a', '#860a0d', '#c4161e'];
  // an irregular splat: a main blob, satellite drops and streaks thrown in direction a
  function splatShape(g, x, y, s, a, seed) {
    const r = mulberry(seed || (x * 7 + y * 13) | 0);
    g.fillStyle = BLOOD[Math.floor(r() * 4)];
    g.beginPath(); for (let k = 0; k <= 10; k++) { const t = k / 10 * TAU, rad = s * (.7 + r() * .5); g.lineTo(x + Math.cos(t) * rad, y + Math.sin(t) * rad); } g.fill();
    for (let k = 0; k < 6 + s / 3; k++) { const t = a === undefined ? r() * TAU : a + (r() - .5) * 1.4, d = s * (1 + r() * 1.8), rad = 1 + r() * s * .28; g.beginPath(); g.arc(x + Math.cos(t) * d, y + Math.sin(t) * d, rad, 0, TAU); g.fill(); }
    if (a !== undefined) { g.lineCap = 'round'; for (let k = 0; k < 3; k++) { const t = a + (r() - .5) * .6, d = s * (1.5 + r() * 2.5); g.lineWidth = 1 + r() * s * .25; g.strokeStyle = g.fillStyle; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); g.stroke(); } }
    g.fillStyle = 'rgba(255,90,90,.18)'; g.beginPath(); g.arc(x - s * .2, y - s * .2, s * .35, 0, TAU); g.fill();
  }
  function splat(x, y, s, a) { if (!onMap(x, y)) return; if (a !== undefined && s >= 4) sprayWall(x, y, s, a); const seed = (R() * 1e9) | 0; stamp(x, y, s * 4.5, g => splatShape(g, x, y, s, a, seed)); if (s >= 6) markBlood(x, y, s * 1.1); }
  // where the big blood is on the ground (x, y, r triples), so walking through it gives you bloody shoes
  function markBlood(x, y, r) { const b = GS.bloodAt; if (!b) return; b.push(x, y, r); if (b.length > 900) b.splice(0, 3); }
  function inBlood(x, y) {
    const b = GS.bloodAt; for (let i = b.length - 3; i >= 0; i -= 3) { const dx = x - b[i], dy = y - b[i + 1]; if (dx * dx + dy * dy < b[i + 2] * b[i + 2]) return true; }
    for (const p of GS.pools) if (hyp(x - p.x, y - p.y) < p.r * 1.1) return true; return false;
  }
  // bloody footprints: step in blood and the next dozen steps leave prints that fade out after a few seconds
  const PRINT_T = 8;
  function stepPrints(dt) {
    const pl = GS.pl;
    for (let i = GS.prints.length - 1; i >= 0; i--) if ((GS.prints[i].t += dt) > PRINT_T) GS.prints.splice(i, 1);
    if (pl.dead || pl.car || pl.fpx === undefined) { pl.fpx = pl.x; pl.fpy = pl.y; return; }
    const dx = pl.x - pl.fpx, dy = pl.y - pl.fpy, d = hyp(dx, dy); pl.fpx = pl.x; pl.fpy = pl.y;
    if (d <= 0 || d > 60) return;
    if (inBlood(pl.x, pl.y)) pl.bloody = 1;
    if (!(pl.bloody > 0)) return;
    if ((pl.stepD = (pl.stepD || 0) + d) < 25) return;
    pl.stepD = 0; pl.foot = pl.foot === 1 ? -1 : 1;
    const a = Math.atan2(dy, dx), o = 5 * pl.foot;
    GS.prints.push({ x: pl.x - Math.sin(a) * o, y: pl.y + Math.cos(a) * o, a, f: pl.foot, s: Math.max(.25, pl.bloody), t: 0 });
    if (GS.prints.length > 160) GS.prints.shift();
    pl.bloody -= 1 / 12;
  }
  const onMap = (x, y) => tileAt(x, y) !== WATER;

  const GORE0 = { bodies: 140, gibs: 220, drops: 700 }, goreCap = () => (X && X.q && X.q.gore) || GORE0;   // set by the graphics quality (74-world3.js)
  // flying blood drops (z = height above the ground)
  function bleed(x, y, n, a, sp, up = 1) {
    if (!GS.drops) return; const lim = goreCap().drops - GS.drops.length; n = Math.min(n, lim); if (n <= 0) return;
    for (let k = 0; k < n; k++) {
      const t = a === undefined ? R() * TAU : a + (R() - .5) * 1.1, s = sp * (.25 + R() * .9);
      GS.drops.push({ x, y, z: 4 + R() * 8, vx: Math.cos(t) * s * .7, vy: Math.sin(t) * s * .7, vz: (30 + R() * 110) * up, r: 1.5 + R() * 2.6 });
    }
  }
  // a neck or limb pumping blood for a while
  function spurt(x, y, a, t, host) { GS.spurts.push({ x, y, a, t, T: t, host }); }
  function pool(x, y, max) { if (onMap(x, y) && GS.pools.length < 60) GS.pools.push({ x, y, r: 3, max, seed: (R() * 1e9) | 0 }); }

  /* ---------- body parts ---------- */
  // look = { skin, hair, shirt, pants, cap, helmet, band }
  function gib(x, y, k, look, a, sp, z = 10) {
    while (GS.gibs.length > goreCap().gibs) stampGib(GS.gibs.shift());
    const t = a === undefined ? R() * TAU : a + (R() - .5) * 1.2, s = sp * (.3 + R() * .5);
    GS.gibs.push({ x, y, z, k, look, vx: Math.cos(t) * s, vy: Math.sin(t) * s, vz: 90 + R() * 170, rot: R() * TAU, vr: (R() - .5) * 18, t: 0, still: 0, col: k === 'chunk' ? pick(['#b8343b', '#d65a5f', '#8f1d24', '#e07a7a']) : null, s: k === 'chunk' ? 3 + R() * 4 : 1 });
  }
  function drawGibShape(g, o) {
    const L = o.look;
    g.save(); g.translate(o.x, o.y); g.rotate(o.rot); g.lineCap = 'round';
    if (o.k === 'head') {
      g.fillStyle = '#7d0c10'; g.beginPath(); g.arc(-6, 0, 4, 0, TAU); g.fill();
      g.fillStyle = L.skin; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); g.strokeStyle = '#1f2229'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = L.helmet || L.cap || L.hair; g.beginPath(); g.arc(1.5, 0, 6.2, -Math.PI / 2, Math.PI / 2); g.fill();
      g.fillStyle = '#c4161e'; g.beginPath(); g.arc(-6.5, 0, 2.6, 0, TAU); g.fill(); g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(-6.5, 0, 1.1, 0, TAU); g.fill();
    } else if (o.k === 'arm' || o.k === 'leg') {
      const len = o.k === 'arm' ? 13 : 16, w = o.k === 'arm' ? 5.5 : 7;
      g.strokeStyle = '#1f2229'; g.lineWidth = w + 3; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke();
      g.strokeStyle = o.k === 'arm' ? L.shirt : L.pants; g.lineWidth = w; g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2 - 3, 0); g.stroke();
      g.fillStyle = o.k === 'arm' ? L.skin : '#2a2a2e'; g.beginPath(); g.arc(len / 2, 0, w * .55, 0, TAU); g.fill();
      g.fillStyle = '#c4161e'; g.beginPath(); g.arc(-len / 2, 0, w * .55, 0, TAU); g.fill(); g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(-len / 2 - 1, 0, 1.4, 0, TAU); g.fill();
    } else if (o.k === 'torso') {
      g.fillStyle = '#1f2229'; rrect(g, -10, -8, 20, 16, 5); g.fill(); g.fillStyle = L.shirt; rrect(g, -9, -7, 18, 14, 4); g.fill();
      g.fillStyle = '#b8161c'; g.beginPath(); g.ellipse(-8, 0, 5, 7, 0, 0, TAU); g.fill(); g.fillStyle = '#e07a7a'; g.beginPath(); g.arc(-8, -2, 2, 0, TAU); g.arc(-7, 3, 1.6, 0, TAU); g.fill();
    } else if (o.k === 'bone') {
      g.strokeStyle = '#f3ead8'; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#f3ead8'; for (const s of [-6, 6]) { g.beginPath(); g.arc(s, -1.5, 2, 0, TAU); g.arc(s, 1.5, 2, 0, TAU); g.fill(); }
    } else {
      g.fillStyle = o.col; g.beginPath(); g.ellipse(0, 0, o.s, o.s * .75, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(80,0,0,.6)'; g.lineWidth = 1; g.stroke();
    }
    g.restore();
  }
  function stampGib(o) { stamp(o.x, o.y, 20, g => drawGibShape(g, o)); }

  /* ---------- corpses ---------- */
  // pose: splayed limb angles; miss: parts that came off; flat: run over at speed; burnt: charred by fire or blast
  function corpse(p, how, a, push) {
    const miss = {}, pose = [rr(-.5, .5), rr(-.5, .5), rr(-.4, .4), rr(-.4, .4)];
    const c = { x: p.x, y: p.y, a: a + Math.PI / 2 + rr(-.5, .5), look: p.look, miss, pose, vx: Math.cos(a) * push, vy: Math.sin(a) * push, t: 0, flat: how === 'flat', burnt: how === 'burn', cop: p.kind && KINDS[p.kind].law };
    GS.corpses.push(c);
    while (GS.corpses.length > goreCap().bodies) {   // too many bodies: the one farthest from the camera is painted into the ground
      let fi = 0, fd = -1; for (let i = 0; i < GS.corpses.length; i++) { const q = GS.corpses[i], d = hyp(q.x - GS.cam.x, q.y - GS.cam.y); if (d > fd) { fd = d; fi = i; } }
      stampCorpse(GS.corpses.splice(fi, 1)[0]);
    }
    return c;
  }
  function stampCorpse(c) { stamp(c.x, c.y, 40, g => drawCorpseShape(g, c)); }
  const stump = (g, x, y, r) => { g.fillStyle = '#c4161e'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(x, y, r * .35, 0, TAU); g.fill(); };
  function drawCorpseShape(g, c) {
    const L = c.look, burnt = c.burnt, dk = burnt ? '#1c1714' : '#1f2229', sk = burnt ? '#3a2a22' : L.skin, sh = burnt ? '#2a2420' : L.shirt, pa = burnt ? '#231e1b' : L.pants;
    g.save(); g.translate(c.x, c.y); g.rotate(c.a); if (c.flat) g.scale(1.55, 1.2); g.lineCap = 'round';
    const limb = (x0, y0, ang, len, w, col, end, gone) => {
      const x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
      if (gone) { stump(g, x0, y0, w * .6); return; }
      g.strokeStyle = dk; g.lineWidth = w + 3; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.fillStyle = end; g.beginPath(); g.arc(x1, y1, w * .55, 0, TAU); g.fill();
    };
    // legs (down = +y), arms out to the sides, head at -y
    limb(-4, 7, Math.PI / 2 + .25 + c.pose[2], 17, 7, pa, burnt ? dk : '#2a2a2e', c.miss.legL);
    limb(4, 7, Math.PI / 2 - .25 + c.pose[3], 17, 7, pa, burnt ? dk : '#2a2a2e', c.miss.legR);
    limb(-9, -7, Math.PI * .85 + c.pose[0], 15, 5.5, sh, sk, c.miss.armL);
    limb(9, -7, Math.PI * .15 + c.pose[1], 15, 5.5, sh, sk, c.miss.armR);
    g.fillStyle = dk; rrect(g, -11, -12, 22, 22, 7); g.fill(); g.fillStyle = sh; rrect(g, -9.5, -10.5, 19, 19, 6); g.fill();
    if (L.band && !burnt) { g.fillStyle = L.band; g.fillRect(-9, -3, 18, 4); }
    if (c.cop && !burnt) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(-4, -5, 2, 0, TAU); g.fill(); }
    if (c.miss.head) { stump(g, 0, -12, 5); }
    else {
      g.fillStyle = dk; g.beginPath(); g.arc(0, -18, 8, 0, TAU); g.fill(); g.fillStyle = sk; g.beginPath(); g.arc(0, -18, 6.6, 0, TAU); g.fill();
      if (!burnt) { g.fillStyle = L.helmet || L.cap || L.hair; g.beginPath(); g.arc(0, -19.5, 6.4, Math.PI, TAU); g.fill(); g.strokeStyle = '#1f2229'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-3, -17); g.lineTo(-1, -15); g.moveTo(-1, -17); g.lineTo(-3, -15); g.moveTo(1, -17); g.lineTo(3, -15); g.moveTo(3, -17); g.lineTo(1, -15); g.stroke(); }
    }
    if (c.flat && !burnt) { g.fillStyle = 'rgba(160,15,20,.55)'; g.beginPath(); g.ellipse(0, 0, 14, 22, 0, 0, TAU); g.fill(); }
    g.restore();
  }

  /* ---------- deaths: how a person comes apart ---------- */
  // how: shot | head | blast (shotgun) | boom (explosion) | flat (car at speed) | hit (car, slower) | burn
  function goreDeath(p, how, a, force) {
    const L = p.look, x = p.x, y = p.y;
    if (how === 'boom') {
      // burst into pieces
      const n = p.boss ? 3 : 1;   // a boss leaves a lot more of itself behind
      for (let r = 0; r < n; r++) {
        for (const k of ['head', 'arm', 'arm', 'leg', 'leg', 'torso']) if (r === 0 || k !== 'head') gib(x, y, k, L, undefined, 260 + force * .4, 14);
        for (let q = 0; q < 10; q++) gib(x, y, q < 3 ? 'bone' : 'chunk', L, undefined, 300 + force * .3, 12);
      }
      bleed(x, y, 70 * n, undefined, 420, 1.4); splat(x, y, 26 * (p.boss ? 1.8 : 1)); for (let q = 0; q < 5 * n; q++) splat(x + rr(-60, 60) * n, y + rr(-60, 60) * n, rr(6, 14));
      GS.stats.limbs += 5; return;
    }
    const c = corpse(p, how, a, how === 'flat' ? force * .25 : how === 'hit' ? force * .7 : how === 'blast' ? 180 : 60);
    if (how === 'head') {
      c.miss.head = true; gib(x, y, 'head', L, a, 220 + force * .3, 16);
      for (let q = 0; q < 4; q++) gib(x, y, 'chunk', L, a, 260, 14);
      bleed(x, y, 30, a, 380, 1.2); splat(x + Math.cos(a) * 30, y + Math.sin(a) * 30, 12, a);
      spurt(x, y, a + Math.PI, 1.6, c); GS.stats.heads++;
    } else if (how === 'blast') {
      const parts = ['armL', 'armR', 'legL', 'legR', 'head'].sort(() => R() - .5).slice(0, 1 + Math.floor(R() * 3));
      for (const k of parts) { c.miss[k] = true; gib(x, y, k === 'head' ? 'head' : k.slice(0, 3), L, a, 260, 12); GS.stats.limbs++; if (k === 'head') GS.stats.heads++; }
      for (let q = 0; q < 6; q++) gib(x, y, 'chunk', L, a, 300, 10);
      bleed(x, y, 45, a, 420, 1); splat(x + Math.cos(a) * 26, y + Math.sin(a) * 26, 14, a); spurt(x, y, a + Math.PI, 1.1, c);
    } else if (how === 'flat') {
      bleed(x, y, 40, a, force * .6, .6); GS.stats.splats++;
      markBlood(x, y, 22); markBlood(x + Math.cos(a) * 50, y + Math.sin(a) * 50, 14);
      stamp(x, y, 120, g => { g.fillStyle = BLOOD[1]; g.globalAlpha = .9; g.lineCap = 'round'; g.lineWidth = 16; g.strokeStyle = BLOOD[0]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 90, y + Math.sin(a) * 90); g.stroke(); g.globalAlpha = 1; splatShape(g, x, y, 18, a, (x * 3 + y) | 0); });
      if (R() < .5) { const k = pick(['armL', 'armR', 'legL', 'legR']); c.miss[k] = true; gib(x, y, k.slice(0, 3), L, a, force * .5, 8); }
      for (let q = 0; q < 5; q++) gib(x, y, 'chunk', L, a, force * .5, 6);
    } else if (how === 'hit') {
      bleed(x, y, 18, a, force * .5, 1); splat(x, y, 8, a);
    } else if (how === 'burn') {
      for (let q = 0; q < 6; q++) GS.smoke.push({ x: x + rr(-8, 8), y: y + rr(-8, 8), r: 8, t: -q * .15, T: 1.6, dark: true });
    } else {
      bleed(x, y, 16, a, 260, 1); splat(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 8, a);
    }
    pool(c.x + c.vx * .15, c.y + c.vy * .15, how === 'burn' ? 0 : how === 'head' || how === 'blast' ? 30 : 22);
  }

  /* ---------- stepping and drawing the gore ---------- */
  function stepGore(dt) {
    stepPrints(dt);
    const g = 900;
    for (let i = GS.drops.length - 1; i >= 0; i--) {
      const d = GS.drops[i], ox = d.x, oy = d.y; d.vz -= g * dt; d.z += d.vz * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.z > 1 && tileAt(d.x, d.y) === BLD && tileAt(ox, oy) !== BLD) { wallHit(ox, oy, d.x, d.y, d.z, d.r * 1.6); GS.drops.splice(i, 1); continue; }   // it hit a wall: it sticks there
      if (d.z <= 0) { if (onMap(d.x, d.y)) { const x = d.x, y = d.y, r = d.r; stamp(x, y, 8, gg => { gg.fillStyle = BLOOD[(x | 0) & 3]; gg.beginPath(); gg.ellipse(x, y, r * 1.5, r * 1.1, Math.atan2(d.vy, d.vx), 0, TAU); gg.fill(); }); } GS.drops.splice(i, 1); }
    }
    for (let i = GS.spurts.length - 1; i >= 0; i--) {
      const s = GS.spurts[i]; s.t -= dt; if (s.host) { s.x = s.host.x; s.y = s.host.y; }
      const k = s.t / s.T; if (R() < .9) bleed(s.x, s.y, 2, s.a + Math.sin(K.t * 9) * .4, 160 * k + 40, .8);
      if (s.t <= 0) GS.spurts.splice(i, 1);
    }
    for (let i = GS.gibs.length - 1; i >= 0; i--) {
      const o = GS.gibs[i]; o.t += dt;
      // a part at rest stays where it fell (in 3D) until it is old or far away, then it is painted into the ground
      if (o.still > .6) { if (o.t > 45 || hyp(o.x - GS.cam.x, o.y - GS.cam.y) > 1700) { if (onMap(o.x, o.y)) stampGib(o); GS.gibs.splice(i, 1); } continue; }
      o.vz -= g * dt; o.z += o.vz * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
      if (solidT(tileAt(o.x, o.y))) { o.x -= o.vx * dt; o.y -= o.vy * dt; o.vx *= -.4; o.vy *= -.4; }
      if (o.z <= 0) { o.z = 0; if (o.vz < -60) { o.vz *= -.35; if (o.k !== 'chunk' && R() < .7) splat(o.x, o.y, 3 + R() * 3); } else o.vz = 0; o.vx *= Math.pow(.02, dt); o.vy *= Math.pow(.02, dt); o.vr *= Math.pow(.05, dt); }
      if (o.z > 0 && R() < .5 && o.k !== 'bone') bleed(o.x, o.y, 1, undefined, 30, .2);
      if (o.z === 0 && hyp(o.vx, o.vy) < 8) o.still += dt;
      if (o.t > 8) o.still = 1;
    }
    for (const c of GS.corpses) { if (c.t < 2) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(.03, dt); c.vy *= Math.pow(.03, dt); if (collideCircle(c, 10)) { c.vx *= -.3; c.vy *= -.3; } } }
    for (let i = GS.pools.length - 1; i >= 0; i--) { const p = GS.pools[i]; p.r += dt * 9 * (1 - p.r / (p.max + 1)); if (p.r > p.max * .97 || p.max === 0) { if (p.max) { stamp(p.x, p.y, p.max * 1.5, g => poolShape(g, p)); markBlood(p.x, p.y, p.max * 1.05); } GS.pools.splice(i, 1); } }
    for (let i = GS.smoke.length - 1; i >= 0; i--) { const s = GS.smoke[i]; s.t += dt; s.x += 8 * dt; s.r += 14 * dt; if (s.t > s.T) GS.smoke.splice(i, 1); }
    // corpses far from the camera are painted into the ground
    if (GS.corpses.length > 30) for (let i = GS.corpses.length - 1; i >= 0; i--) { const c = GS.corpses[i]; if (c.t >= 2 && hyp(c.x - GS.cam.x, c.y - GS.cam.y) > 1500) { stampCorpse(c); GS.corpses.splice(i, 1); } }
  }
  function poolShape(g, p) {
    const r = mulberry(p.seed); g.fillStyle = '#7d0a0d'; g.beginPath();
    for (let k = 0; k <= 12; k++) { const t = k / 12 * TAU, rad = p.r * (.75 + r() * .4); g.lineTo(p.x + Math.cos(t) * rad * 1.25, p.y + Math.sin(t) * rad); } g.fill();
    g.fillStyle = 'rgba(255,120,120,.16)'; g.beginPath(); g.ellipse(p.x - p.r * .3, p.y - p.r * .3, p.r * .4, p.r * .25, 0, 0, TAU); g.fill();
  }
