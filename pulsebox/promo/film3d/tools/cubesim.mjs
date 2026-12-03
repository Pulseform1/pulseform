// CUBE CLASH physics: a real rigid-body simulation (Rapier) of 8 cartoon cubes on a round platform over the sea, with a
// giant sweeper bar that spins faster and faster. Jump it or get knocked off; the last cube standing wins.
//   node tools/cubesim.mjs search 1 300          run seeds, print a one-line summary of each match and a drama score
//   node tools/cubesim.mjs run 37 [out.json]     run one seed and save every frame (30 fps), 120 fps poses and every event
// Nothing is scripted: each cube decides when to jump (with its own reaction time and nerves), and every hit, knock-off
// and splash is the physics. The commentary is written afterwards, from what happened in the chosen match.
import RAPIER from "@dimforge/rapier3d-compat";
import { writeFileSync } from "node:fs";

export const NAMES = ["Hyperlane", "Neon Drop", "Block Blast", "Orbit Hop", "Cart Rush", "Sky Ace", "Pocket Bowl", "The Hollow"];
export const ARENA = {
  R: 9,            // platform radius (its top is y = 0)
  hub: 2.1,        // the motor pillar in the middle
  hubH: 2.6,
  barY: 0.5, barH: 0.3, barW: 0.3, barL: 9.6,   // sweeper: centre height, half height, half width, half length (two arms)
  cube: 0.6,       // half size of a cube
  water: -7,       // the sea
};
export const G = 22, JUMP = 10.2;
// how fast the sweeper turns (rad/s) and how far it has turned, as a function of match time
const W0 = 1.05, WA = 0.045, WMAX = 2.45, T0 = 2.5;     // still for T0 seconds (the countdown), then spins up
export const omega = (t) => (t < T0 ? 0 : Math.min(WMAX, W0 + WA * (t - T0)));
export function barAngle(t) {
  if (t < T0) return 0;
  const tc = T0 + (WMAX - W0) / WA, u = Math.min(t, tc) - T0;
  return W0 * u + 0.5 * WA * u * u + (t > tc ? WMAX * (t - tc) : 0);
}
const DT = 1 / 240, FPS = 30, MAX_T = 80;

await RAPIER.init();
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
const gauss = (r) => { let u = 0; for (let k = 0; k < 6; k++) u += r(); return (u - 3) / Math.sqrt(0.5); };
const wrap = (a) => ((a % Math.PI) + Math.PI) % Math.PI;   // the bar has two arms: an angle mod PI

export function simulate(seed, { record = false, tune = {} } = {}) {
  const rnd = rng(seed * 7919 + 101), A = ARENA;
  const world = new RAPIER.World({ x: 0, y: -G, z: 0 });
  world.integrationParameters.dt = DT;
  world.integrationParameters.numSolverIterations = 8;
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const matOf = new Map();
  const plat = world.createCollider(RAPIER.ColliderDesc.cylinder(0.6, A.R).setTranslation(0, -0.6, 0).setFriction(0.7).setRestitution(0.2), fixed); matOf.set(plat.handle, "floor");
  const hub = world.createCollider(RAPIER.ColliderDesc.cylinder(A.hubH / 2, A.hub).setTranslation(0, A.hubH / 2, 0).setFriction(0.2).setRestitution(0.5), fixed); matOf.set(hub.handle, "hub");
  const barB = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, A.barY, 0));
  const bar = world.createCollider(RAPIER.ColliderDesc.cuboid(A.barL, A.barH, A.barW).setFriction(0.25).setRestitution(0.55), barB); matOf.set(bar.handle, "bar");

  // the cubes: start spots round the ring, each with its own nerves (reaction-time spread) and favourite distance from the middle
  const order = [...Array(8).keys()]; for (let i = 7; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const C = [], sig = tune.sig ?? 0.075;
  order.forEach((who, slot) => {
    const a = (slot / 8) * Math.PI * 2 + Math.PI / 8, r = 5.6;
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(Math.cos(a) * r, A.cube + 0.02, Math.sin(a) * r)
      .setLinearDamping(0.15).setAngularDamping(0.6).setCcdEnabled(true)
      .setRotation({ x: 0, y: Math.sin((-a - Math.PI / 2) / 2), z: 0, w: Math.cos((-a - Math.PI / 2) / 2) }));
    const c = world.createCollider(RAPIER.ColliderDesc.roundCuboid(A.cube - 0.12, A.cube - 0.12, A.cube - 0.12, 0.12).setDensity(1).setFriction(0.6).setRestitution(0.35)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(0), b);
    matOf.set(c.handle, "cube");
    C.push({ who, slot, b, c, sig: sig * (0.55 + rnd() * 1.1), bold: rnd(), rPref: 3.6 + rnd() * 3.4, aDrift: (rnd() - 0.5) * 0.25,
      plan: null, armed: true, out: null, splash: null, jumps: 0, hits: 0, barHits: 0, edge: 9, grounded: true, airT: 0, wob: 0 });
  });
  const byCollider = new Map(C.map((m, i) => [m.c.handle, i]));
  const eq = new RAPIER.EventQueue(true);
  const frames = [], pose = [], hits = [], jumps = [], nSteps = Math.ceil(MAX_T / DT);
  let t = 0, doneAt = null, lastHit = new Map(), th = 0; const barLog = [];
  const alive = () => C.filter((m) => !m.out);

  for (let step = 0; step < nSteps; step++) {
    t = step * DT;
    const w = doneAt === null ? omega(t) : omega(doneAt) * Math.max(0, 1 - (t - doneAt) / 2.5);   // the bar winds down once there's a winner
    th += w * DT;
    barB.setNextKinematicRotation({ x: 0, y: Math.sin(-th / 2), z: 0, w: Math.cos(-th / 2) });   // turning +angle in the x-z plane (atan2(z,x))
    // ---- the cubes think
    for (const [i, m] of C.entries()) {
      if (m.out) continue;
      const p = m.b.translation(), v = m.b.linvel(), q = m.b.rotation();
      const r = Math.hypot(p.x, p.z), phi = Math.atan2(p.z, p.x);
      if (p.y > 0.3 && p.y < A.cube + 0.3) m.edge = Math.min(m.edge, A.R - r);
      m.grounded = p.y < A.cube + 0.12 && Math.abs(v.y) < 1.2 && r < A.R;
      m.airT = m.grounded ? 0 : m.airT + DT;
      // up vector of the cube (local +y) — is it standing up?
      const upY = 1 - 2 * (q.x * q.x + q.z * q.z);
      // when does the bar next reach me? (it sweeps +angle)
      if (w > 0) {
        const hw = (A.barW + A.cube * 1.2) / Math.max(r, 0.5);   // angular half width of "bar touching me"
        const dFront = wrap(phi - th - hw), dBack = dFront + 2 * hw;
        const tF = dFront / w, tB = dBack / w;
        if (m.prevTF !== undefined && tF > m.prevTF + 0.05) m.armed = true;   // the bar went past: get ready for the next one
        m.prevTF = tF;
        // the bar is already on me (it caught me): panic-jump, if my feet are on something
        const on = wrap(phi - th + hw) < 2 * hw;
        if (on && m.plan === null && m.grounded && upY > 0.7 && t - (m.lastJ ?? -9) > 0.35) m.plan = { at: t + 0.06 + rnd() * 0.12 * (1 + m.sig * 6) };
        if (m.plan === null && m.armed && tF < 1.2) {
          // the ideal jump: up past the bar top just before the front edge arrives
          const clear = A.barY + A.barH + 0.06, tUp = (JUMP - Math.sqrt(JUMP * JUMP - 2 * G * clear)) / G, tDown = (JUMP + Math.sqrt(JUMP * JUMP - 2 * G * clear)) / G;
          const lo = tB - tDown, hi = tF - tUp;   // jump inside [lo, hi] to clear it
          let at = hi > lo ? lo + (hi - lo) * (0.35 + 0.3 * rnd()) : hi;
          at += gauss(rnd) * m.sig * (1 + 0.035 * Math.max(0, t - T0) + 0.3 * Math.max(0, w - 2));   // nerves get worse as it goes on
          if (rnd() < (tune.freeze ?? 0.02)) at += 0.25 + rnd() * 0.3;    // a brain freeze
          m.plan = { at: t + Math.max(0, at) };
          m.armed = false;
        }
      }
      if (m.plan && t >= m.plan.at) {
        m.plan = null;
        if (m.grounded && upY > 0.7) { m.b.setLinvel({ x: v.x * 0.6, y: JUMP, z: v.z * 0.6 }, true); m.jumps++; m.lastJ = t; jumps.push([+t.toFixed(4), i]); continue; }
      }
      // walking: drift towards a favourite spot, away from the edge and from neighbours (only with feet on the floor)
      if (t > (m.nextIdea ?? 0)) { m.nextIdea = t + 2.5 + rnd() * 4; m.rPref = 3.4 + rnd() * 3.8; m.aDrift = (rnd() - 0.5) * 1.6; }   // a new idea of where to stand
      if (m.grounded && upY > 0.8) {
        const ta = phi + m.aDrift * 0.4, tr = m.rPref + Math.sin(t * 0.37 + i) * 0.8;
        let dx = Math.cos(ta) * tr - p.x, dz = Math.sin(ta) * tr - p.z;
        for (const o of C) { if (o === m || o.out) continue; const op = o.b.translation(), ex = p.x - op.x, ez = p.z - op.z, d = Math.hypot(ex, ez); if (d < 2.4 && d > 0.01) { dx += (ex / d) * (2.4 - d) * 1.6; dz += (ez / d) * (2.4 - d) * 1.6; } }
        const dl = Math.hypot(dx, dz), sp = Math.min(2.6, dl * 1.3), k = Math.min(1, DT * 26);
        if (dl > 0.05) m.b.setLinvel({ x: v.x + ((dx / dl) * sp - v.x) * k, y: v.y, z: v.z + ((dz / dl) * sp - v.z) * k }, true);
      }
      // a self-righting toy: when on the ground, it pulls itself upright and turns to watch the bar coming
      if (p.y < A.cube + 0.6 && r < A.R) {
        const av = m.b.angvel();
        // world up expressed via the cube's up vector u = R*(0,1,0)
        const ux = 2 * (q.x * q.y - q.w * q.z), uy = upY, uz = 2 * (q.y * q.z + q.w * q.x);
        const kx = -uz, kz = ux;   // u x (0,1,0): the torque that turns u back up
        const want = Math.PI - phi;   // face the incoming arm (it comes round from smaller angles)
        const fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), yaw = Math.atan2(fx, fz);
        let dy = want - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        const s = uy > 0.2 ? 1 : 0.35;
        m.b.applyTorqueImpulse({ x: (kx * 26 * s - av.x * 3) * DT, y: (dy * 6 - av.y * 1.6) * DT, z: (kz * 26 * s - av.z * 3) * DT }, true);
      }
      if (p.y < -1.2 && !m.out) m.out = { t, x: p.x, z: p.z, by: lastHit.get(i) || null };
    }
    world.step(eq);
    eq.drainContactForceEvents((e) => {
      const f = e.totalForceMagnitude(), imp = f * DT; if (imp < 0.6) return;
      const a = byCollider.get(e.collider1()), b = byCollider.get(e.collider2());
      if (a !== undefined && b !== undefined) { hits.push([+(t.toFixed(4)), a, b, +imp.toFixed(2), "cube"]); if (imp > 2) { lastHit.set(a, { t, by: b }); lastHit.set(b, { t, by: a }); } }
      else { const i = a ?? b, mat = matOf.get(a !== undefined ? e.collider2() : e.collider1()) || "floor"; hits.push([+(t.toFixed(4)), i, -1, +imp.toFixed(2), mat]);
        if (mat === "bar" && imp > 1.5) { if (!C[i].lastBar || t - C[i].lastBar > 0.4) C[i].barHits++; C[i].lastBar = t; lastHit.set(i, { t, by: "bar" }); } }
    });
    for (const m of C) { if (m.out && m.splash === null) { const p = m.b.translation(); if (p.y < A.water) { m.splash = { t, x: p.x, z: p.z }; m.b.setLinvel({ x: 0, y: -2, z: 0 }, false); m.b.setGravityScale(0, false); m.b.setLinearDamping(4); } } }
    if (record && step % (240 / 120) === 0) barLog.push(+th.toFixed(4));
    if (record && step % (240 / 120) === 0)
      pose.push(C.flatMap((m) => { const p = m.b.translation(), q = m.b.rotation(); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)]; }));
    if (step % (240 / FPS) === 0 && record)
      frames.push(C.map((m) => { const p = m.b.translation(), q = m.b.rotation(), v = m.b.linvel();
        return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4), +v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2), m.out && m.out.t <= t ? 1 : 0]; }));
    if (doneAt === null && alive().length <= 1) doneAt = t;
    if (doneAt !== null && t > doneAt + 4) break;
  }
  // ---- summary + drama score
  const outs = C.map((m, i) => ({ i, name: NAMES[m.who], ...m.out, splash: m.splash?.t, barHits: m.barHits })).filter((o) => o.t !== undefined).sort((a, b) => a.t - b.t);
  const win = C.map((m, i) => ({ i, m })).filter(({ m }) => !m.out);
  const winner = win.length === 1 ? win[0] : null;
  const ts = outs.map((o) => o.t), gaps = ts.slice(1).map((x, k) => x - ts[k]);
  const end = doneAt ?? MAX_T, duel = ts.length >= 2 ? ts[ts.length - 1] - ts[ts.length - 2] : 0;
  const knocks = outs.filter((o) => o.by && o.by.by !== "bar" && o.t - o.by.t < 3).length;   // knocked off by another cube
  let score = 0;
  if (!winner) score -= 100;
  else {
    score += end > 30 && end < 55 ? 5 : end < 65 ? 1 : -4;
    score += duel > 5 && duel < 15 ? 5 : duel > 3 ? 2 : 0;
    score += Math.min(3, knocks) * 1.5;
    score += C[winner.i].barHits >= 1 ? 3 : 0;               // the winner survived a hit
    score += C[winner.i].edge < 0.9 ? 3 : 0;                 // ...or a teeter on the edge
    score -= gaps.filter((g) => g < 0.6).length * 1.0;       // a pile of outs at once is hard to follow (one double is fine)
    score += gaps.filter((g) => g < 0.6).length === 1 ? 2 : 0;
    score -= ts[0] < 7 ? 3 : 0;                              // let us meet them first
    score -= gaps.filter((g) => g > 12).length * 2;          // long lulls
  }
  const res = { seed, score: +score.toFixed(1), end: +end.toFixed(2), duel: +duel.toFixed(2), knocks, winner: winner ? NAMES[winner.m.who] : null,
    winBarHits: winner ? C[winner.i].barHits : 0, winEdge: winner ? +C[winner.i].edge.toFixed(2) : 0,
    outs: outs.map((o) => `${o.name}@${o.t.toFixed(1)}${o.by ? (o.by.by === "bar" ? ":bar" : `:${NAMES[C[o.by.by].who]}`) : ""}`) };
  if (record) Object.assign(res, { fps: FPS, poseFps: 120, arena: ARENA, g: G, jump: JUMP, spin: { W0, WA, WMAX, T0 }, names: C.map((m) => NAMES[m.who]),
    out: C.map((m) => m.out && { t: +m.out.t.toFixed(4), x: +m.out.x.toFixed(2), z: +m.out.z.toFixed(2), by: m.out.by ? { t: +m.out.by.t.toFixed(3), by: m.out.by.by } : null }),
    splash: C.map((m) => m.splash && { t: +m.splash.t.toFixed(4), x: +m.splash.x.toFixed(2), z: +m.splash.z.toFixed(2) }),
    stats: C.map((m) => ({ jumps: m.jumps, barHits: m.barHits, edge: +m.edge.toFixed(2), sig: +m.sig.toFixed(3) })), frames, pose, bar: barLog, hits, jumps });
  return res;
}

if (process.argv[1] && process.argv[1].endsWith("cubesim.mjs")) {
  const [mode, a, b] = process.argv.slice(2);
  if (mode === "search") {
    const res = [];
    for (let s = +a; s <= +b; s++) { const r = simulate(s); res.push(r); console.log(JSON.stringify({ seed: r.seed, score: r.score, end: r.end, duel: r.duel, knocks: r.knocks, win: r.winner, wh: r.winBarHits, we: r.winEdge, outs: r.outs })); }
    res.sort((x, y) => y.score - x.score); console.log("BEST", res.slice(0, 10).map((r) => `${r.seed}:${r.score}`).join(" "));
  } else if (mode === "run") {
    const r = simulate(+a, { record: true }); writeFileSync(b || `public/films/cube-clash/sim.json`, JSON.stringify(r));
    const { frames, hits, pose, jumps, bar, ...brief } = r; console.log(JSON.stringify(brief, null, 1).slice(0, 5000)); console.log("frames", frames.length, "hits", hits.length, "jumps", jumps.length);
  }
}
