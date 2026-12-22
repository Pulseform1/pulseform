/* ---------- Canyon Run: practise flying through very narrow slot canyons ----------
   A winding slot canyon is built into the chosen map for the match: two thick rock ridges with layered walls, a sandy floor,
   pinch points and rock arches to fly under. Checkpoint rings run down the slot (the Obstacle Course rules: time, missed-ring
   penalties, medals). It is practice: no lives; hitting a wall, the floor or an arch breaks the aircraft up and you restart at
   the last ring; climbing out over the rim puts you back at the last ring with a 3 s penalty.
   Widths (variant): narrow 45 m, tight 32 m, razor 24 m between the walls (fighters span 10-14 m). */
const CY_W = { narrow: 45, tight: 32, razor: 24 }, CY_DEPTH = 120, CY_TOP = 130, CY_STEP = 12;
/* the centre line in local space: a straight entry, then S-bends; the narrower the slot, the gentler the bends */
function cyPath(seed, width) {
  const r = rng(seed), pts = [], minR = 240 + (60 - width) * 6;
  let x = 0, z = 0, h = 0, k = 0;
  const seg = (len, turn) => { const n = Math.max(1, Math.round(len / CY_STEP)); for (let i = 0; i < n; i++) { h += turn / n; x += -Math.sin(h) * CY_STEP; z += -Math.cos(h) * CY_STEP; pts.push({ x, z, h, k: k++ }); } };
  pts.push({ x, z, h, k: k++ });
  seg(480, 0);
  let dir = r() < .5 ? 1 : -1;
  for (let i = 0; i < 9; i++) {
    const ang = (.45 + r() * .55) * dir, len = Math.max(minR * Math.abs(ang), 160);
    seg(len, ang); seg(120 + r() * 220, 0); dir = r() < .75 ? -dir : dir;
  }
  seg(300, 0);
  return pts;
}
/* finds a spot for the canyon on the current map: inside the map, away from airports, over ground that is as flat as
   possible, and clear of scenery (city blocks, bridges...) */
function cyPlace(P, pts, width) {
  const W = WORLD, S = W.size - 400, r = rng(P.cfg.seed + 7);
  let best = null;
  for (let t = 0; t < 70; t++) {
    const cx = (r() - .5) * S * 1.2, cz = (r() - .5) * S * 1.2, yaw = r() * TAU, cs = Math.cos(yaw), sn = Math.sin(yaw);
    let mx = 0, mz = 0; for (const p of pts) { mx += p.x; mz += p.z; } mx /= pts.length; mz /= pts.length;
    const tf = p => ({ x: cx + (p.x - mx) * cs - (p.z - mz) * sn, z: cz + (p.x - mx) * sn + (p.z - mz) * cs });
    let lo = 1e9, hi = -1e9, ok = true;
    for (let i = 0; i < pts.length && ok; i += 3) {
      const q = tf(pts[i]); if (Math.abs(q.x) > S || Math.abs(q.z) > S) { ok = false; break; }
      for (const rw of GW.rw) if (Math.hypot(q.x - rw.p.x, q.z - rw.p.z) < rw.len * .5 + 700) { ok = false; break; }
      for (const off of [0, width / 2 + CY_TOP * .6, -(width / 2 + CY_TOP * .6)]) { const nx = -Math.cos(pts[i].h - yaw), nz = Math.sin(pts[i].h - yaw); const y = groundY(q.x + nx * off, q.z + nz * off); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    }
    if (!ok) continue;
    const base = hi + 3;
    // scenery check along the slot (buildings, bridges, masts)
    if (typeof worldCollide === 'function') for (let i = 0; i < pts.length && ok; i += 4) { const q = tf(pts[i]); for (const dy of [10, 50, 100]) if (worldCollide(V1.set(q.x, base + dy, q.z), width * .6)) { ok = false; break; } }
    if (!ok) continue;
    const score = (hi - lo) + Math.hypot(cx, cz) * .02;
    if (!best || score < best.score) best = { score, tf, yaw, base, lo };
  }
  if (!best) { const yaw = 0; best = { tf: p => ({ x: p.x, z: p.z }), yaw, base: Math.max(W.water || 0, groundY(0, 0)) + 200, lo: 0 }; }
  return best;
}
/* builds the canyon meshes and the collision samples */
function cyBuild(P) {
  const width = CY_W[P.cfg.variant] || CY_W.narrow, pts = cyPath(P.cfg.seed || 1, width), pl = cyPlace(P, pts, width);
  const floor = pl.base, rim = floor + CY_DEPTH, bot = Math.min(pl.lo, floor) - 30, r = rng((P.cfg.seed || 1) + 3);
  const desert = /mesa|desert|canyon/.test(P.map), sea = typeof WORLD.water === 'number' && pl.lo <= WORLD.water + .5;
  // samples: world position, direction, half-width (with pinch points)
  const pinch = []; for (let i = 0; i < 5; i++) pinch.push(60 + Math.floor(r() * (pts.length - 120)));
  const S = pts.map((p, i) => {
    const q = pl.tf(p), h = p.h - pl.yaw, /* tf rotates positions by +yaw, which turns headings by -yaw */ dx = -Math.sin(h), dz = -Math.cos(h);
    let k = 1; for (const c of pinch) k = Math.min(k, 1 - .22 * Math.exp(-(((i - c) / 7) ** 2)));
    const wob = Math.sin(i * .21 + r() * .2) * .05;
    return { x: q.x, z: q.z, dx, dz, nx: dz, nz: -dx, hw: width / 2 * (k + wob), i };
  });
  // arches: rock bridges between the walls; fly under them
  const arches = []; for (let a = 0; a < 4; a++) { const i = Math.floor((a + 1) * pts.length / 5 + (r() - .5) * 30); arches.push({ i: cl(i, 50, pts.length - 40), y0: floor + CY_DEPTH * rr(.55, .72), th: 9 }); }
  // geometry: each side is a thick ridge: the inner wall (rough, layered), a wide top and an outer slope
  const pos = [], col = [], idx = [], C = new THREE.Color();
  const rock = desert ? ['#a5502f', '#c0683d', '#8f4428', '#d08a55', '#b25a35'] : sea ? ['#6f6a63', '#837d74', '#5d5953', '#958e83'] : ['#7d7468', '#958a7b', '#6a6259', '#a39885'];
  const band = y => { const b = Math.floor((y - floor) / 6 + 100); return rock[(b * 7 + (b >> 2)) % rock.length]; };
  const vtx = (x, y, z, c) => { pos.push(x, y, z); C.set(c); const s = .82 + R() * .26; col.push(C.r * s, C.g * s, C.b * s); return pos.length / 3 - 1; };
  for (const side of [-1, 1]) {
    // rows across the ridge: from the floor up the inner wall, across the top, down the outer slope
    const rows = [];
    const nr = 30; for (let j = 0; j <= nr; j++) rows.push({ o: 0, y: bot + (rim - bot) * (j / nr), wall: true });
    rows.push({ o: 18, y: rim + 4 }, { o: CY_TOP * .5, y: rim + 8 }, { o: CY_TOP, y: rim - 6 }, { o: CY_TOP + 90, y: bot });
    const grid = [];
    for (let i = 0; i < S.length; i++) {
      const s = S[i], row = [];
      for (let j = 0; j < rows.length; j++) {
        const R0 = rows[j], jit = R0.wall && R0.y > floor + 2 && R0.y < rim - 2 ? Math.max(0, (Math.sin(j * 1.7) > .3 ? 1.1 : .2) + (Math.sin(i * .9 + j * 2.1) * .5 + Math.sin(i * .37 - j * 1.3) * .5) * 1.2 + (r() - .5) * 1.1) * Math.min(1.4, s.hw / 14) : 0; /* the rock only ever recesses: what you see is never closer than the collision wall */
        const off = side * (s.hw + R0.o + jit + (R0.wall ? 0 : 0)), y = R0.y + (R0.wall ? 0 : Math.sin(i * .3 + j) * 3);
        const c = R0.wall ? band(y) : (j === rows.length - 1 ? rock[0] : desert ? '#c98a55' : '#8b8475');
        row.push(vtx(s.x + s.nx * off, y, s.z + s.nz * off, c));
      }
      grid.push(row);
    }
    for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < rows.length - 1; j++) {
      const a = grid[i][j], b = grid[i + 1][j], c = grid[i + 1][j + 1], d = grid[i][j + 1];
      if (side > 0) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c);
    }
  }
  // the floor: sand with a darker dry streambed down the middle
  const f0 = pos.length / 3;
  for (let i = 0; i < S.length; i++) { const s = S[i]; for (const k of [-1.15, -.25, .25, 1.15]) vtx(s.x + s.nx * s.hw * k, floor, s.z + s.nz * s.hw * k, Math.abs(k) < .5 ? (desert ? '#b07a4c' : '#7a7468') : (desert ? '#d2a06a' : '#9c9486')); }
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 3; j++) { const a = f0 + i * 4 + j, b = a + 4; idx.push(a, a + 1, b + 1, a, b + 1, b); }
  // arches: a thick slab of rock with a curved underside spanning the slot
  for (const A of arches) {
    const s = S[A.i], n0 = pos.length / 3, span = s.hw + 8, seg = 10;
    for (let u = 0; u <= seg; u++) {
      const t = u / seg * 2 - 1, under = A.y0 + (1 - t * t) * 10, ox = s.nx * span * t, oz = s.nz * span * t;
      for (const along of [-A.th, A.th]) { const ax = s.dx * along, az = s.dz * along; vtx(s.x + ox + ax, under, s.z + oz + az, band(under)); vtx(s.x + ox + ax, rim + 6, s.z + oz + az, band(rim)); }
    }
    for (let u = 0; u < seg; u++) { const a = n0 + u * 4, b = a + 4; idx.push(a, b, b + 1, a, b + 1, a + 1, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2, a, a + 2, b + 2, a, b + 2, b, a + 1, b + 1, b + 3, a + 1, b + 3, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, flatShading: true, side: THREE.DoubleSide }));
  m.castShadow = !!G.q.shadow; m.receiveShadow = true; G.scene.add(m); P.objs.push(m);
  P.cy = { S, arches, floor, rim, width, idx: 0 };
  return P.cy;
}
// where the craft is relative to the slot: nearest sample, sideways offset and the distance along it
function cyLocal(cy, p, hint) {
  const S = cy.S; let bi = hint | 0, bd = 1e18;
  for (let i = Math.max(0, bi - 8); i < Math.min(S.length, bi + 40); i++) { const s = S[i], d = (p.x - s.x) ** 2 + (p.z - s.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  if (bd > 400 * 400) for (let i = 0; i < S.length; i += 2) { const s = S[i], d = (p.x - s.x) ** 2 + (p.z - s.z) ** 2; if (d < bd) { bd = d; bi = i; } }
  const s = S[bi], lat = (p.x - s.x) * s.nx + (p.z - s.z) * s.nz, along = (p.x - s.x) * s.dx + (p.z - s.z) * s.dz;
  return { i: bi, s, lat, along, d: Math.sqrt(bd) };
}
MD.canyon = Object.assign({}, MD.course, {
  setup(P) {
    const cy = cyBuild(P), S = cy.S, mid = cy.floor + CY_DEPTH * .42;
    // rings every ~250 m down the slot (not inside an arch)
    const list = [];
    for (let i = 45; i < S.length - 8; i += 21) { if (cy.arches.some(a => Math.abs(a.i - i) < 4)) continue; list.push({ p: new THREE.Vector3(S[i].x, mid, S[i].z), r: Math.max(9, S[i].hw * .82), i }); }
    P.objs = P.objs || [];
    makeGates(P, list.map(g => ({ p: g.p, r: g.r })), false);
    // makeGates lifts rings over the real ground; here the slot floor is the ground, so put them back at mid-depth
    P.gates.forEach((g, k) => { const s = S[list[k].i]; g.p.y = mid; g.m.position.y = mid; g.si = list[k].i; g.n = new THREE.Vector3(s.dx, 0, s.dz); g.m.lookAt(V1.copy(g.p).add(g.n)); });
    const s0 = S[4], yaw = Math.atan2(-s0.dx, -s0.dz);
    P.courseStart = { p: new THREE.Vector3(s0.x, mid, s0.z), yaw };
    placeCraft(P.me, P.courseStart); P.me.placed = true; P.me.gate = 0; P.me.prevPos = P.me.pos.clone(); P.me.cyI = 4;
    cySlow(P.me);
    let len = 0; for (let i = 1; i < S.length; i++) len += Math.hypot(S[i].x - S[i - 1].x, S[i].z - S[i - 1].z);
    const par = len / (cy.width < 30 ? 120 : cy.width < 40 ? 135 : 150);
    P.course = { time: 0, pen: 0, done: false, par, medals: { gold: par * 1.05, silver: par * 1.3, bronze: par * 1.6 }, medal: '', len };
    P.respawnDelay = 1.2; P.endText = (P.cfg.variant || 'narrow').toUpperCase() + ' · ' + Math.round(cy.width) + ' m wide · ' + P.gates.length + ' rings';
    gatesPaint(P, 0);
    if (typeof bigMsg === 'function') bigMsg('CANYON RUN', Math.round(cy.width) + ' m between the walls · stay low, stay in the slot', 3);
  },
  step(P, dt) {
    MD.course.step(P, dt);
    const c = P.me, cy = P.cy; if (!c || !c.alive || !cy || P.state !== 'play' || (P.course && P.course.done)) return;
    if (c.flightT < .15) cySlow(c);
    const L = cyLocal(cy, c.pos, c.cyI); c.cyI = L.i;
    const half = (c.jet.look && c.jet.look.span || 11) * .38, past = L.i >= cy.S.length - 2 && L.along > 0;
    if (past) return;
    // out over the rim (or way off the line): back to the last ring, 3 s penalty
    if (c.pos.y > cy.rim + 12 || L.d > L.s.hw + CY_TOP) { P.course.pen += 3; if (typeof bigMsg === 'function') bigMsg('STAY IN THE CANYON', 'Back to the last ring · +3 s', 1.6); const sp = MD.canyon.spawnFor(c); placeCraft(c, sp); c.prevPos.copy(c.pos); cySlow(c); c.cyI = 0; return; }
    let why = '';
    if (c.pos.y < cy.floor + 1.5) why = 'hit the canyon floor';
    else if (Math.abs(L.lat) > L.s.hw - half && c.pos.y < cy.rim + 2) why = 'clipped the canyon wall';
    else for (const a of cy.arches) { const s = cy.S[a.i], al = (c.pos.x - s.x) * s.dx + (c.pos.z - s.z) * s.dz, lt = (c.pos.x - s.x) * s.nx + (c.pos.z - s.z) * s.nz; if (Math.abs(al) < a.th + 2 && c.pos.y > a.y0 + (1 - Math.min(1, (lt / (s.hw + 8)) ** 2)) * 10 - 2 && c.pos.y < cy.rim + 6) { why = 'hit a rock arch'; break; } }
    if (why) { crashCraft(c, why); return; }
    // a warning when the wall is close
    P.cyWarn = Math.abs(L.lat) > (L.s.hw - half) * .75;
  },
  /* the chase camera sits ~30 m behind: in a slot this narrow it would end up inside the rock on bends, so keep it in the slot */
  camFix(cam, c) {
    const cy = PLAY && PLAY.cy; if (!cy || cam.y > cy.rim) return;
    const L = cyLocal(cy, cam, c.cyI), lim = L.s.hw - 3;
    if (Math.abs(L.lat) > lim) { const k = Math.sign(L.lat) * (Math.abs(L.lat) - lim); cam.x -= L.s.nx * k; cam.z -= L.s.nz * k; }
    if (cam.y < cy.floor + 3) cam.y = cy.floor + 3;
  },
  spawnFor(c) { const sp = gateRespawn(c), P = PLAY; if (sp && P && P.cy) sp.p.y = P.cy.floor + CY_DEPTH * .42; c.cyI = 0; return sp; },
  extra: c => PLAY.course ? fmtTime(PLAY.course.time + PLAY.course.pen) : '',
});
// start each run at a speed you can actually steer at in a slot this narrow
function cySlow(c) { const v = Math.min(c.spd, c.spec.vmin * 2.1 + 25); c.spd = v; c.vel.copy(c.fwd).multiplyScalar(v); c.thr = Math.min(c.thr, .55); }
if (typeof window !== 'undefined') window.SB_CY = { cyLocal };
