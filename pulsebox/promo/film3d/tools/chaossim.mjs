// CUBE CHAOS physics: the Cube Clash arena turned up to eleven. 16 cartoon cubes on a round platform made of ring tiles
// over the sea. Hazards stack up on a timer: the spinning sweeper bar, then BALL RAIN (giant bouncy beach balls drop
// from the sky and get swatted around by the bar), then the FLOOR starts falling away tile by tile, then a MEGA BALL,
// then SUDDEN DEATH (bar at full speed, the floor drops fast). Last cube standing wins.
//   node tools/chaossim.mjs search 1 300        run seeds, print a one-line summary of each match and a drama score
//   node tools/chaossim.mjs run 37 [out.json]   run one seed and save every pose (120 fps) and every event
// Nothing is scripted: each cube decides where to stand, when to jump the bar, when to run off a flashing tile and when
// to leap a gap, with its own reaction time and nerves. Every hit, knock-off and splash is the physics.
import RAPIER from "@dimforge/rapier3d-compat";
import { writeFileSync } from "node:fs";

export const NAMES = ["Cart Rush", "Hyperlane", "Neon Drop", "Block Blast", "Orbit Hop", "Sky Ace", "Pocket Bowl", "The Hollow",
  "Pizza Empire", "Tank Trouble", "Cluck Launch", "Fruit Frenzy", "Heist Crew", "Flop Hoops", "Tiny Kingdom", "Sea Battle"];
// the floor: rings of tiles (inner radius, outer radius, how many tiles round); alternate rings are staggered half a tile
export const RINGS = [[2.15, 3.75, 8], [3.75, 5.35, 12], [5.35, 6.95, 16], [6.95, 8.55, 20], [8.55, 10.15, 26]];
export const ARENA = {
  R: 10.15, hub: 2.1, hubH: 2.6, tileT: 0.7,
  barY: 0.5, barH: 0.3, barW: 0.3, barL: 10.6,
  cube: 0.6, water: -7, ball: +(process.env.BALL ?? 1.3), mega: 2.6,
};
export const G = 22, JUMP = 10.2;
// the schedule (sim seconds)
export const PHASE = { bar: 2.5, balls: 10, floor: 18, mega: 28, sudden: 35 };
const W0 = +(process.env.W0 ?? 0.85), WA = +(process.env.WA ?? 0.02), WMAX = +(process.env.WMAX ?? 1.75), WSUD = 2.6;
export const omega = (t) => (t < PHASE.bar ? 0 : t < PHASE.sudden ? Math.min(WMAX, W0 + WA * (t - PHASE.bar)) : Math.min(WSUD, Math.min(WMAX, W0 + WA * (t - PHASE.bar)) + (t - PHASE.sudden) * 0.4));
const DT = 1 / 240, MAX_T = 90;

await RAPIER.init();
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
const gauss = (r) => { let u = 0; for (let k = 0; k < 6; k++) u += r(); return (u - 3) / Math.sqrt(0.5); };
const wrap = (a) => ((a % Math.PI) + Math.PI) % Math.PI;   // the bar has two arms: an angle mod PI
const TAU = Math.PI * 2;

// tiles, in order ring by ring; each knows its ring, angle span and centre
export const TILES = (() => {
  const T = [];
  RINGS.forEach(([r0, r1, n], ri) => { const da = TAU / n, off = ri % 2 ? da / 2 : 0;
    for (let k = 0; k < n; k++) { const a0 = off + k * da, a1 = a0 + da, am = (a0 + a1) / 2, rm = (r0 + r1) / 2; T.push({ ri, k, r0, r1, a0, a1, x: Math.cos(am) * rm, z: Math.sin(am) * rm }); } });
  return T;
})();
const ringStart = RINGS.reduce((acc, r, i) => (acc.push(i ? acc[i - 1] + RINGS[i - 1][2] : 0), acc), []);
export function tileAt(x, z) {
  const r = Math.hypot(x, z); const ri = RINGS.findIndex(([r0, r1]) => r >= r0 && r < r1); if (ri < 0) return -1;
  const [, , n] = RINGS[ri], da = TAU / n, off = ri % 2 ? da / 2 : 0; let a = Math.atan2(z, x) - off; a = ((a % TAU) + TAU) % TAU;
  return ringStart[ri] + Math.min(n - 1, Math.floor(a / da));
}
function sectorPoints(t, gap = 0.03) {   // a convex hull of the tile (inner arc, outer arc), top at y=0
  const pts = [], n = 6, a0 = t.a0 + gap / t.r0, a1 = t.a1 - gap / t.r0;
  for (const r of [t.r0 + gap, t.r1 - gap]) for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; for (const y of [0, -ARENA.tileT]) pts.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  return new Float32Array(pts);
}

export function simulate(seed, { record = false } = {}) {
  const rnd = rng(seed * 7919 + 101), A = ARENA;
  const world = new RAPIER.World({ x: 0, y: -G, z: 0 });
  world.integrationParameters.dt = DT;
  world.integrationParameters.numSolverIterations = 8;
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const matOf = new Map();
  const hub = world.createCollider(RAPIER.ColliderDesc.cylinder((A.hubH - A.water) / 2, A.hub).setTranslation(0, (A.hubH + A.water) / 2, 0).setFriction(0.2).setRestitution(0.5), fixed); matOf.set(hub.handle, "hub");
  const tiles = TILES.map((t, i) => { const c = world.createCollider(RAPIER.ColliderDesc.convexHull(sectorPoints(t)).setFriction(0.7).setRestitution(0.2), fixed); matOf.set(c.handle, "floor"); return { ...t, i, c, warn: null, fall: null }; });
  const barB = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, A.barY, 0));
  const bar = world.createCollider(RAPIER.ColliderDesc.cuboid(A.barL, A.barH, A.barW).setFriction(0.25).setRestitution(0.55), barB); matOf.set(bar.handle, "bar");
  const solid = (k) => k >= 0 && tiles[k].fall === null;
  const safe = (k) => k >= 0 && tiles[k].fall === null && tiles[k].warn === null;

  // the cubes
  const NC = NAMES.length, order = [...Array(NC).keys()]; for (let i = NC - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const C = [];
  order.forEach((who, slot) => {
    const a = (slot / NC) * TAU + TAU / 32, r = slot % 2 ? 7.6 : 5.0;
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(Math.cos(a) * r, A.cube + 0.02, Math.sin(a) * r)
      .setLinearDamping(0.15).setAngularDamping(0.6).setCcdEnabled(true)
      .setRotation({ x: 0, y: Math.sin((-a - Math.PI / 2) / 2), z: 0, w: Math.cos((-a - Math.PI / 2) / 2) }));
    const c = world.createCollider(RAPIER.ColliderDesc.roundCuboid(A.cube - 0.12, A.cube - 0.12, A.cube - 0.12, 0.12).setDensity(1).setFriction(0.6).setRestitution(0.35)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(0), b);
    matOf.set(c.handle, "cube");
    C.push({ who, slot, b, c, sig: +(process.env.SIG ?? 0.035) * (0.55 + rnd() * 1.1), brave: rnd(), tgt: null, plan: null, armed: true, out: null, splash: null,
      jumps: 0, gapJumps: 0, barHits: 0, ballHits: 0, edge: 9, grounded: true, upY: 1 });
  });
  const byCollider = new Map(C.map((m, i) => [m.c.handle, i]));

  // balls (beach balls + the mega ball)
  const balls = [], ballOf = new Map();
  function dropBall(t, mega = false) {
    const live = C.filter((m) => !m.out); const aim = live.length ? live[Math.floor(rnd() * live.length)].b.translation() : { x: 0, z: 0 };
    let x = aim.x + (rnd() - 0.5) * 3, z = aim.z + (rnd() - 0.5) * 3; const r = Math.hypot(x, z), lim = A.R - (mega ? 3.5 : 1.6);
    if (r > lim) { x *= lim / r; z *= lim / r; } if (Math.hypot(x, z) < A.hub + (mega ? 2.6 : 1.3)) { const a = Math.atan2(z, x); x = Math.cos(a) * (A.hub + (mega ? 2.8 : 1.6)); z = Math.sin(a) * (A.hub + (mega ? 2.8 : 1.6)); }
    const rad = mega ? A.mega : A.ball;
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, mega ? 24 : 15 + rnd() * 3, z).setLinvel((rnd() - 0.5) * 2, -6, (rnd() - 0.5) * 2)
      .setAngvel({ x: rnd() * 4 - 2, y: rnd() * 4 - 2, z: rnd() * 4 - 2 }).setLinearDamping(0.05).setAngularDamping(0.3).setCcdEnabled(true));
    const c = world.createCollider(RAPIER.ColliderDesc.ball(rad).setDensity(mega ? 0.7 : +(process.env.BD ?? 0.45)).setRestitution(mega ? 0.5 : 0.85).setFriction(0.5)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(0), b);
    const B = { k: balls.length, mega, rad, b, c, t0: t, aimX: x, aimZ: z, pose: [], splash: null, gone: false };
    balls.push(B); ballOf.set(c.handle, B.k); matOf.set(c.handle, mega ? "mega" : "ball");
  }

  const eq = new RAPIER.EventQueue(true);
  const pose = [], hits = [], jumps = [], gaps = [], nSteps = Math.ceil(MAX_T / DT), barLog = [];
  let t = 0, doneAt = null, th = 0, nextBall = PHASE.balls, nextTile = PHASE.floor, megaDone = false;
  const lastHit = new Map(), alive = () => C.filter((m) => !m.out);

  for (let step = 0; step < nSteps; step++) {
    t = step * DT;
    const w = doneAt === null ? omega(t) : omega(doneAt) * Math.max(0, 1 - (t - doneAt) / 0.3);
    th += w * DT;
    barB.setNextKinematicRotation({ x: 0, y: Math.sin(-th / 2), z: 0, w: Math.cos(-th / 2) });

    // ---- hazards
    if (doneAt === null) {
      if (t >= nextBall && t < PHASE.floor + 4) { if (balls.filter((B) => !B.gone && !B.mega).length < 4) dropBall(t); nextBall = t + 1.4 + rnd() * 1.1; }
      if (!megaDone && t >= PHASE.mega) { dropBall(t, true); megaDone = true; }
      if (t >= nextTile) {
        // warn a tile: near cubes, not a lonely island tile; later on, faster
        const cand = tiles.filter((x) => x.fall === null && x.warn === null);
        if (cand.length > 3) {
          const live = alive(); const near = (x) => Math.min(...live.map((m) => { const p = m.b.translation(); return Math.hypot(p.x - x.x, p.z - x.z); }));
          const pick = cand.map((x) => ({ x, s: -near(x) * (0.6 + rnd()) + rnd() * 3 })).sort((a, b) => b.s - a.s)[0].x;
          pick.warn = t;
        }
        const rate = t < PHASE.sudden ? +(process.env.TR ?? 0.5) - 0.012 * (t - PHASE.floor) : 0.18;
        nextTile = t + Math.max(0.16, rate) * (0.7 + rnd() * 0.6);
      }
      for (const x of tiles) if (x.warn !== null && x.fall === null && t >= x.warn + 1.35) { x.fall = t; world.removeCollider(x.c, true); }
    }

    // ---- the cubes think
    for (const [i, m] of C.entries()) {
      if (m.out) continue;
      const p = m.b.translation(), v = m.b.linvel(), q = m.b.rotation();
      const r = Math.hypot(p.x, p.z), phi = Math.atan2(p.z, p.x), here = tileAt(p.x, p.z);
      if (p.y > 0.3 && p.y < A.cube + 0.3) m.edge = Math.min(m.edge, A.R - r);
      m.grounded = p.y < A.cube + 0.12 && p.y > 0.2 && Math.abs(v.y) < 1.2 && solid(here);
      const upY = 1 - 2 * (q.x * q.x + q.z * q.z); m.upY = upY;
      // jumping the bar
      if (w > 0) {
        const hw = (A.barW + A.cube * 1.2) / Math.max(r, 0.5), dFront = wrap(phi - th - hw), dBack = dFront + 2 * hw, tF = dFront / w, tB = dBack / w;
        if (m.prevTF !== undefined && tF > m.prevTF + 0.05) m.armed = true;
        m.prevTF = tF;
        const on = wrap(phi - th + hw) < 2 * hw;
        if (on && m.plan === null && m.grounded && upY > 0.7 && t - (m.lastJ ?? -9) > 0.35) m.plan = { at: t + 0.06 + rnd() * 0.12 * (1 + m.sig * 6) };
        if (m.plan === null && m.armed && tF < 1.2) {
          const clear = A.barY + A.barH + 0.06, tUp = (JUMP - Math.sqrt(JUMP * JUMP - 2 * G * clear)) / G, tDown = (JUMP + Math.sqrt(JUMP * JUMP - 2 * G * clear)) / G;
          const lo = tB - tDown, hi = tF - tUp; let at = hi > lo ? lo + (hi - lo) * (0.35 + 0.3 * rnd()) : hi;
          const busy = (t > PHASE.balls ? 0.1 : 0) + (t > PHASE.floor ? 0.15 : 0) + (t > PHASE.sudden ? 0.35 : 0);   // more to think about = worse timing
          at += gauss(rnd) * m.sig * (1 + +(process.env.NG ?? 0.008) * Math.max(0, t - PHASE.bar) + busy + 0.3 * Math.max(0, w - 2));
          if (rnd() < +(process.env.FZ ?? 0.008)) at += 0.25 + rnd() * 0.3;
          m.plan = { at: t + Math.max(0, at) }; m.armed = false;
        }
      }
      if (m.plan && t >= m.plan.at) {
        m.plan = null;
        if (m.grounded && upY > 0.7) { m.b.setLinvel({ x: v.x * 0.6, y: JUMP, z: v.z * 0.6 }, true); m.jumps++; m.lastJ = t; jumps.push([+t.toFixed(4), i, 0]); continue; }
      }
      // where to stand: a safe tile, away from the edge, the crowd and the balls; run if the tile under me is flashing
      const tooBad = m.tgt === null || !safe(m.tgt) || t > m.nextIdea;
      const danger = here >= 0 && tiles[here].warn !== null;
      if (tooBad || (danger && m.tgt === here)) {
        m.nextIdea = t + 2.2 + rnd() * 3.5;
        const live = alive(); let best = null, bs = -1e9;
        for (let k = 0; k < tiles.length; k++) { if (!safe(k)) continue; const x = tiles[k], d = Math.hypot(x.x - p.x, x.z - p.z); if (d > (danger ? 4 : 6)) continue;
          let s = -d * (danger ? 1.2 : 0.35) - x.ri * 0.25 * (1 - m.brave) + rnd() * 1.4;
          for (const o of live) { if (o === m) continue; const op = o.b.translation(), e = Math.hypot(op.x - x.x, op.z - x.z); if (e < 2) s -= (2 - e) * 0.8; }
          // count missing / flashing neighbours: risky
          for (const [dx, dz] of [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]]) if (!safe(tileAt(x.x + dx, x.z + dz))) s -= 0.6;
          if (s > bs) { bs = s; best = k; } }
        m.tgt = best ?? here;
      }
      if (m.grounded && upY > 0.8 && m.tgt !== null && m.tgt >= 0) {
        const T = tiles[m.tgt]; let dx = T.x - p.x, dz = T.z - p.z;
        for (const o of C) { if (o === m || o.out) continue; const op = o.b.translation(), ex = p.x - op.x, ez = p.z - op.z, d = Math.hypot(ex, ez); if (d < 2.0 && d > 0.01) { dx += (ex / d) * (2.0 - d) * 1.2; dz += (ez / d) * (2.0 - d) * 1.2; } }
        for (const B of balls) { if (B.gone) continue; const bp = B.b.translation(), ex = p.x - bp.x, ez = p.z - bp.z, d = Math.hypot(ex, ez), R0 = B.rad + 2.2;
          if (d < R0 && d > 0.01 && bp.y < 8) { dx += (ex / d) * (R0 - d) * 2.2; dz += (ez / d) * (R0 - d) * 2.2; } }
        const dl = Math.hypot(dx, dz), sp = Math.min(danger ? 4.2 : 2.8, dl * 1.4), k = Math.min(1, DT * 26);
        if (dl > 0.05) {
          const ux = dx / dl, uz = dz / dl;
          // a hole right ahead and solid floor beyond it: leap the gap (nerves can make it short)
          const ahead = tileAt(p.x + ux * 1.0, p.z + uz * 1.0), beyond = tileAt(p.x + ux * 2.6, p.z + uz * 2.6), rr = Math.hypot(p.x + ux, p.z + uz);
          if (rr < A.R && rr > A.hub && !solid(ahead) && solid(beyond) && t - (m.lastJ ?? -9) > 0.5) {
            const f = 3.2 * (1 + gauss(rnd) * m.sig * 1.6);
            m.b.setLinvel({ x: ux * f, y: JUMP * 0.92, z: uz * f }, true); m.jumps++; m.gapJumps++; m.lastJ = t; jumps.push([+t.toFixed(4), i, 1]); gaps.push([+t.toFixed(4), i]); continue;
          }
          if (rr < A.R && !solid(ahead) && !danger) { m.tgt = null; }   // a hole and no way over: think again
          else m.b.setLinvel({ x: v.x + (ux * sp - v.x) * k, y: v.y, z: v.z + (uz * sp - v.z) * k }, true);
        }
      }
      // self-righting + face the incoming bar arm
      if (p.y < A.cube + 0.6 && p.y > 0 && r < A.R) {
        const av = m.b.angvel(), ux = 2 * (q.x * q.y - q.w * q.z), uz = 2 * (q.y * q.z + q.w * q.x), kx = -uz, kz = ux, want = Math.PI - phi;
        const fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), yaw = Math.atan2(fx, fz);
        let dy = want - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const s = upY > 0.2 ? 1 : 0.35;
        m.b.applyTorqueImpulse({ x: (kx * 26 * s - av.x * 3) * DT, y: (dy * 6 - av.y * 1.6) * DT, z: (kz * 26 * s - av.z * 3) * DT }, true);
      }
      if (p.y < -1.2 && !m.out) { const lh = lastHit.get(i); m.out = { t, x: p.x, z: p.z, r, hole: r < A.R - 0.2, by: lh && t - lh.t < 3 ? lh : null }; }
    }
    world.step(eq);
    eq.drainContactForceEvents((e) => {
      const imp = e.totalForceMagnitude() * DT; if (imp < 0.6) return;
      const h1 = e.collider1(), h2 = e.collider2(), a = byCollider.get(h1), b = byCollider.get(h2);
      if (a !== undefined && b !== undefined) { hits.push([+t.toFixed(4), a, b, +imp.toFixed(2), "cube"]); if (imp > 2) { lastHit.set(a, { t, by: b }); lastHit.set(b, { t, by: a }); } return; }
      const i = a ?? b; const other = a !== undefined ? h2 : h1, mat = matOf.get(other) || "floor";
      if (i === undefined) { const k = ballOf.get(h1) ?? ballOf.get(h2); if (k !== undefined) { const o = ballOf.has(h1) ? h2 : h1; hits.push([+t.toFixed(4), -1, k, +imp.toFixed(2), "ball-" + (matOf.get(o) || "x")]); } return; }
      hits.push([+t.toFixed(4), i, mat === "ball" || mat === "mega" ? ballOf.get(other) : -1, +imp.toFixed(2), mat]);
      if (mat === "bar" && imp > 1.5) { if (!C[i].lastBar || t - C[i].lastBar > 0.4) C[i].barHits++; C[i].lastBar = t; lastHit.set(i, { t, by: "bar" }); }
      if ((mat === "ball" || mat === "mega") && imp > 1.2) { if (!C[i].lastBall || t - C[i].lastBall > 0.4) C[i].ballHits++; C[i].lastBall = t; lastHit.set(i, { t, by: mat, k: ballOf.get(other) }); }
    });
    for (const m of C) if (m.out && m.splash === null) { const p = m.b.translation(); if (p.y < A.water) { m.splash = { t, x: p.x, z: p.z }; m.b.setLinvel({ x: 0, y: -2, z: 0 }, false); m.b.setGravityScale(0, false); m.b.setLinearDamping(4); } }
    for (const B of balls) if (!B.gone) { const p = B.b.translation(); if (p.y < A.water - B.rad * 0.3) { B.splash = { t, x: p.x, z: p.z }; B.gone = true; world.removeRigidBody(B.b); } }
    if (record && step % 2 === 0) {
      barLog.push(+th.toFixed(4));
      pose.push(C.flatMap((m) => { const p = m.b.translation(), q = m.b.rotation(); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)]; }));
      for (const B of balls) if (!B.gone) { const p = B.b.translation(), q = B.b.rotation(); B.pose.push(+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)); }
    }
    if (doneAt === null && alive().length <= 1) doneAt = t;
    if (doneAt !== null && t > doneAt + 4) break;
  }

  // ---- summary + drama score
  const outs = C.map((m, i) => ({ i, name: NAMES[m.who], ...m.out })).filter((o) => o.t !== undefined).sort((a, b) => a.t - b.t);
  const winI = C.findIndex((m) => !m.out), winner = winI >= 0 && outs.length === NC - 1 ? winI : -1;
  const ts = outs.map((o) => o.t), gp = ts.slice(1).map((x, k) => x - ts[k]);
  const end = doneAt ?? MAX_T, duel = ts.length >= 2 ? ts[ts.length - 1] - ts[ts.length - 2] : 0;
  const cause = (o) => (o.by ? (typeof o.by.by === "number" ? "cube" : o.by.by) : o.hole ? "hole" : "edge");
  // the biggest pile-up: most outs within 1.2 s
  let pile = 0, pileT = 0; for (let k = 0; k < ts.length; k++) { const n = ts.filter((x) => x >= ts[k] && x < ts[k] + 1.2).length; if (n > pile) { pile = n; pileT = ts[k]; } }
  const megaOuts = outs.filter((o) => o.by && o.by.by === "mega").length, ballOuts = outs.filter((o) => o.by && o.by.by === "ball").length;
  const holeOuts = outs.filter((o) => o.hole).length;
  const cartRank = outs.findIndex((o) => o.name === "Cart Rush");
  let score = 0;
  if (winner < 0) score -= 100;
  else {
    const W = C[winner];
    score += end > 38 && end < 52 ? 5 : end < 60 ? 1 : -5;
    score += duel > 4 && duel < 12 ? 4 : duel > 2.5 ? 1 : 0;
    score += Math.min(3, megaOuts) * 2;
    score += Math.min(3, ballOuts) * 1;
    score += Math.min(4, holeOuts) * 0.8;
    score += pile >= 3 ? 3 : 0;
    score += W.gapJumps >= 1 ? 2 : 0;
    score += W.barHits + W.ballHits >= 1 ? 2 : 0;
    score += W.edge < 0.9 ? 1.5 : 0;
    score += cartRank === 0 || cartRank === 1 ? 3 : cartRank >= NC - 3 ? 3 : 0;   // the returning champ: out first (!) or makes the final
    score -= ts[0] < 5 ? 3 : 0;
    score -= gp.filter((g) => g > 7).length * 2;            // lulls
    score -= ts.filter((x) => x < PHASE.balls).length > 6 ? 3 : 0;   // keep cubes for the later hazards
    score -= ts.filter((x) => x > PHASE.floor).length < 5 ? 3 : 0;
  }
  const res = { seed, score: +score.toFixed(1), end: +end.toFixed(2), duel: +duel.toFixed(2), pile, pileT: +pileT.toFixed(1), megaOuts, ballOuts, holeOuts,
    winner: winner >= 0 ? NAMES[C[winner].who] : null, cartRank, winGap: winner >= 0 ? C[winner].gapJumps : 0,
    outs: outs.map((o) => `${o.name}@${o.t.toFixed(1)}:${cause(o)}`) };
  if (record) Object.assign(res, { poseFps: 120, arena: ARENA, rings: RINGS, phase: PHASE, g: G, jump: JUMP, names: C.map((m) => NAMES[m.who]),
    out: C.map((m) => m.out && { t: +m.out.t.toFixed(4), x: +m.out.x.toFixed(2), z: +m.out.z.toFixed(2), hole: m.out.hole, cause: cause(m.out), by: m.out.by ? { t: +m.out.by.t.toFixed(3), by: m.out.by.by, k: m.out.by.k } : null }),
    splash: C.map((m) => m.splash && { t: +m.splash.t.toFixed(4), x: +m.splash.x.toFixed(2), z: +m.splash.z.toFixed(2) }),
    stats: C.map((m) => ({ jumps: m.jumps, gapJumps: m.gapJumps, barHits: m.barHits, ballHits: m.ballHits, edge: +m.edge.toFixed(2) })),
    tiles: tiles.map((x) => [x.warn === null ? null : +x.warn.toFixed(4), x.fall === null ? null : +x.fall.toFixed(4)]),
    balls: balls.map((B) => ({ t0: +B.t0.toFixed(4), f0: Math.round(B.t0 * 120), mega: B.mega, rad: B.rad, splash: B.splash && { t: +B.splash.t.toFixed(4), x: +B.splash.x.toFixed(2), z: +B.splash.z.toFixed(2) }, pose: B.pose })),
    pose, bar: barLog, hits, jumps, gaps });
  return res;
}

if (process.argv[1] && process.argv[1].endsWith("chaossim.mjs")) {
  const [mode, a, b] = process.argv.slice(2);
  if (mode === "search") {
    const res = [];
    for (let s = +a; s <= +b; s++) { const r = simulate(s); res.push(r); const { outs, ...o } = r; console.log(JSON.stringify(o), outs.join(" ")); }
    res.sort((x, y) => y.score - x.score); console.log("BEST", res.slice(0, 12).map((r) => `${r.seed}:${r.score}`).join(" "));
  } else if (mode === "run") {
    const r = simulate(+a, { record: true }); writeFileSync(b || `public/films/cube-chaos/sim.json`, JSON.stringify(r));
    const { pose, hits, jumps, bar, balls, tiles, ...brief } = r; console.log(JSON.stringify(brief, null, 1).slice(0, 6000)); console.log("hits", hits.length, "jumps", jumps.length, "balls", balls.length, "tilesFallen", tiles.filter((x) => x[1] !== null).length);
  }
}
