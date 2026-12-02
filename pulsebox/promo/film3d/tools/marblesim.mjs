// MARBLE RACE physics: a real rigid-body simulation (Rapier) of 8 glass marbles on the course in src/sets/marbletrack.js.
//   node tools/marblesim.mjs search 1 200        run seeds 1..200, print a one-line summary of each race and a drama score
//   node tools/marblesim.mjs run 37 [out.json]   run one seed and save every frame (30 fps) + every collision, for the film
// Nothing is scripted: who wins, who falls out and every bump is the physics. The film's commentary is written after,
// from what happened in the chosen race.
import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import { writeFileSync } from "node:fs";
import { buildCourse, channelMesh, funnelMesh, FUN, PL, R, G, progressOn } from "../src/sets/marbletrack.js";

export const NAMES = ["Hyperlane", "Neon Drop", "Block Blast", "Orbit Hop", "Cart Rush", "Sky Ace", "Pocket Bowl", "The Hollow"];
const DT = 1 / 480, FPS = 30, GATE_T = 1.0, MAX_T = 75;

await RAPIER.init();

// seeded randomness, so a seed always replays the same race
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

export function simulate(seed, { record = false } = {}) {
  const rnd = rng(seed * 7919 + 13), C = buildCourse();
  const world = new RAPIER.World({ x: 0, y: -G, z: 0 });
  world.integrationParameters.dt = DT;
  world.integrationParameters.numSolverIterations = 8;
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const matOf = new Map();   // collider handle -> material name (for the sound: wood / acrylic / brass / marble)
  const add = (desc, mat, body = fixed) => { desc.setRestitution(mat === "acrylic" ? 0.35 : mat === "brass" ? 0.45 : 0.28).setFriction(mat === "acrylic" ? 0.12 : mat === "brass" ? 0.06 : mat === "plywood" ? 0.15 : 0.45).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min); const c = world.createCollider(desc, body); matOf.set(c.handle, mat); return c; };
  let gateBody = null;
  for (const p of C.parts) {
    if (p.kind === "channel") { const m = channelMesh(p); add(RAPIER.ColliderDesc.trimesh(m.pos, m.idx), p.mat); }
    else if (p.kind === "funnel") { const m = funnelMesh(); add(RAPIER.ColliderDesc.trimesh(m.pos, m.idx), "acrylic"); }
    else if (p.kind === "box") {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...p.rot));
      const d = RAPIER.ColliderDesc.cuboid(p.h.x, p.h.y, p.h.z).setTranslation(p.c.x, p.c.y, p.c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w });
      if (p.kinematic) { gateBody = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.c.x, p.c.y, p.c.z)); d.setTranslation(0, 0, 0); add(d, p.mat, gateBody); }
      else add(d, p.mat);
    } else if (p.kind === "peg") {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
      add(RAPIER.ColliderDesc.cylinder(p.hl, p.r).setTranslation(p.c.x, p.c.y, p.c.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w }), "brass");
    } else if (p.kind === "post") add(RAPIER.ColliderDesc.cylinder(p.hl, p.r).setTranslation(p.c.x, p.c.y, p.c.z), "wood");
  }
  // the marbles: which marble starts in which slot is part of the seed
  const order = [...Array(8).keys()]; for (let i = 7; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const M = [];
  order.forEach((who, slot) => {
    const p = C.slots[slot].clone().add(new THREE.Vector3((rnd() - 0.5) * 0.12, 0, (rnd() - 0.5) * 0.3));
    const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setCcdEnabled(true).setLinearDamping(0.22).setAngularDamping(0.25)
      .setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6))));
    const c = world.createCollider(RAPIER.ColliderDesc.ball(R).setDensity(2.5).setRestitution(0.72).setFriction(0.32).setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(0), b);
    matOf.set(c.handle, "marble");
    M.push({ who, slot, b, c, sec: 0, prog: 0, best: 0, hint: -1, fin: null, out: null, slow: 0, maxSpeed: 0, secT: {} });
  });
  const byCollider = new Map(M.map((m, i) => [m.c.handle, i]));
  const eq = new RAPIER.EventQueue(true);

  // where each section starts on the overall "distance raced" scale
  const secLen = C.sections.map((s) => (s.ch ? s.ch.path.L : s.id === "funnel" ? 45 : 40));
  const secOff = secLen.map((_, i) => secLen.slice(0, i).reduce((a, b) => a + b, 0)), total = secOff[secOff.length - 1] + secLen[secLen.length - 1];
  const inSec = (k, p) => {
    const s = C.sections[k]; if (!s) return null;
    if (s.id === "funnel") { const r = Math.hypot(p.x - FUN.c.x, p.z - FUN.c.z); return r < FUN.R + 0.5 && p.y < FUN.c.y + 5 && p.y > FUN.c.y - 17 ? Math.max(0, Math.min(1, 1 - (r - FUN.rh) / (FUN.R - FUN.rh) * 0.85 + (p.y < FUN.c.y - FUN.depth ? 0.15 : 0))) * secLen[k] : null; }
    if (s.id === "plinko") return Math.abs(p.z) < 2 && Math.abs(p.x) < 16 && p.y < PL.yTop + 1 && p.y > PL.yBot - 3 ? ((PL.yTop + 1 - p.y) / (PL.yTop - PL.yBot + 4)) * secLen[k] : null;
    const q = progressOn(s.ch, p); return q.d < Math.max(5, s.ch.frames[q.i].hw + 3) ? q.s : null;
  };

  const frames = [], hits = [], pose = [], nSteps = Math.ceil(MAX_T / DT);
  let t = 0, leaderLog = [], doneAt = null;
  const gate0 = C.gate.c.clone();
  for (let step = 0; step < nSteps; step++) {
    t = step * DT;
    if (gateBody) { const k = Math.min(1, Math.max(0, (t - GATE_T) / 0.18)); gateBody.setNextKinematicTranslation({ x: gate0.x, y: gate0.y + k * k * 5, z: gate0.z }); }
    world.step(eq);
    eq.drainContactForceEvents((e) => {
      const f = e.totalForceMagnitude(), imp = f * DT; if (imp < 2) return;
      const a = byCollider.get(e.collider1()), b = byCollider.get(e.collider2());
      if (a !== undefined && b !== undefined) hits.push([+(t.toFixed(4)), a, b, +imp.toFixed(1), "marble"]);
      else { const i = a ?? b, other = a !== undefined ? e.collider2() : e.collider1(); hits.push([+(t.toFixed(4)), i, -1, +imp.toFixed(1), matOf.get(other) || "wood"]); }
    });
    // race bookkeeping
    for (const m of M) {
      if (m.fin !== null || m.out) continue;
      const p = m.b.translation(), P = new THREE.Vector3(p.x, p.y, p.z), v = m.b.linvel(), sp = Math.hypot(v.x, v.y, v.z);
      m.maxSpeed = Math.max(m.maxSpeed, sp);
      // advance through sections (never backwards)
      for (let k = m.sec + 1; k <= Math.min(m.sec + 2, C.sections.length - 1); k++) if (inSec(k, P) !== null) { m.sec = k; m.secT[C.sections[k].id] = t; }
      const pr = inSec(m.sec, P); if (pr !== null) m.prog = Math.max(m.prog, secOff[m.sec] + pr);
      if (C.sections[m.sec].id === "final" && P.z > C.finishZ) m.fin = t;
      // OUT: the red plinko slots, the jump, or off the course anywhere
      if (P.y < 104 && P.y > 96 && P.z > 3 && Math.abs(P.x) < 18) m.out = { t, where: "plinko" };
      else if (P.y < 54 && P.y > 40 && P.x < -4 && P.x > -29 && P.z < -14 && P.z > -35) m.out = { t, where: "jump" };
      else if (P.y < 40 && !m.out) m.out = { t, where: `fell:${C.sections[m.sec].id}` };
      if (t > GATE_T + 1 && sp < 3) m.slow += DT; else m.slow = 0;
      if (m.slow > 4) m.out = { t, where: `stuck:${C.sections[m.sec].id}` };
    }
    if (record && step % Math.round(1 / DT / 120) === 0)   // 120 fps poses, for smooth slow motion: [x y z qx qy qz qw] x 8, flat
      pose.push(M.flatMap((m) => { const p = m.b.translation(), q = m.b.rotation(); return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4)]; }));
    if (step % Math.round(1 / DT / FPS) === 0) {
      const live = M.map((m, i) => [i, m]).filter(([, m]) => !m.out);
      const lead = live.length ? live.reduce((a, b) => ((b[1].fin ?? 1e9) < (a[1].fin ?? 1e9) || (a[1].fin === null && b[1].fin === null && b[1].prog > a[1].prog) ? b : a))[0] : -1;
      leaderLog.push(lead);
      if (record) frames.push(M.map((m) => { const p = m.b.translation(), q = m.b.rotation(), v = m.b.linvel();
        let touch = null; world.contactPairsWith(m.c, (o) => { const mt = matOf.get(o.handle); if (mt !== "marble" && !touch) touch = mt; });
        return [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +q.w.toFixed(4), +Math.hypot(v.x, v.y, v.z).toFixed(1), touch, +m.prog.toFixed(1), m.sec]; }));
    }
    if (doneAt === null && M.every((m) => m.fin !== null || m.out)) doneAt = t;
    if (doneAt !== null && t > doneAt + 3) break;
  }
  // summary
  const finished = M.map((m, i) => ({ i, name: NAMES[m.who], fin: m.fin })).filter((m) => m.fin !== null).sort((a, b) => a.fin - b.fin);
  if (process.env.WHERE) M.forEach((m) => { if (m.out) { const p = m.b.translation(); m.out.where += `(${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)})`; } });
  const outs = M.map((m, i) => ({ i, name: NAMES[m.who], ...m.out })).filter((m) => m.where);
  let changes = 0; for (let k = 1; k < leaderLog.length; k++) if (leaderLog[k] !== leaderLog[k - 1] && leaderLog[k] >= 0 && leaderLog[k - 1] >= 0) changes++;
  // the leader at each section start
  const leadAt = (frac) => leaderLog[Math.floor(leaderLog.length * frac)];
  const margin = finished.length > 1 ? finished[1].fin - finished[0].fin : 9;
  const stuck = outs.some((o) => /stuck/.test(o.where)), fell = outs.filter((o) => /fell/.test(o.where)).length;
  const lastLeadChange = (() => { for (let k = leaderLog.length - 1; k > 0; k--) if (leaderLog[k] !== leaderLog[k - 1]) return k / FPS; return 0; })();
  const winT = finished[0]?.fin ?? 99;
  let score = changes * 0.6 + (margin < 0.05 ? 6 : margin < 0.15 ? 4 : margin < 0.4 ? 2 : 0) + (outs.length >= 2 && outs.length <= 4 ? 3 : 0)
    + (winT - lastLeadChange < 4 ? 3 : 0) - (stuck ? 50 : 0) - fell * 4 - (winT > 45 ? 5 : 0);
  const res = { seed, order: order.map((w) => NAMES[w]), winT: +winT.toFixed(2), finished: finished.map((f) => `${f.name}@${f.fin.toFixed(2)}`), outs: outs.map((o) => `${o.name}:${o.where}@${o.t.toFixed(1)}`),
    changes, margin: +margin.toFixed(3), lastLeadChange: +lastLeadChange.toFixed(2), score: +score.toFixed(1),
    secT: M.map((m) => ({ name: NAMES[m.who], ...Object.fromEntries(Object.entries(m.secT).map(([k, v]) => [k, +v.toFixed(2)])), maxSpeed: Math.round(m.maxSpeed) })) };
  if (record) Object.assign(res, { fps: FPS, poseFps: 120, gateT: GATE_T, names: M.map((m) => NAMES[m.who]), fin: M.map((m) => m.fin), out: M.map((m) => m.out), frames, pose, hits, leaderLog, total });
  return res;
}

const [mode, a, b] = process.argv.slice(2);
if (mode === "search") {
  const res = [];
  for (let s = +a; s <= +b; s++) { const r = simulate(s); res.push(r); console.log(JSON.stringify({ seed: r.seed, score: r.score, winT: r.winT, changes: r.changes, margin: r.margin, last: r.lastLeadChange, fin: r.finished.slice(0, 3), outs: r.outs })); }
  res.sort((x, y) => y.score - x.score); console.log("BEST", res.slice(0, 8).map((r) => `${r.seed}:${r.score}`).join(" "));
} else if (mode === "run") {
  const r = simulate(+a, { record: true }); writeFileSync(b || `public/films/marble-race/sim.json`, JSON.stringify(r));
  const { frames, hits, leaderLog, pose, ...brief } = r; console.log(JSON.stringify(brief, null, 1).slice(0, 4000)); console.log("frames", frames.length, "hits", hits.length);
} else if (mode === "probe") {   // one seed, the section times of every marble (for tuning the course)
  const r = simulate(+a); console.log(JSON.stringify(r, null, 1));
}
