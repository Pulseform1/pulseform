// LAST AXE: the game itself, run the way axe-spin.js runs it, so every log on screen spins, slows, sticks and breaks
// exactly by the game's rules. Angles are the game's (canvas radians: 0 = right, PI/2 = down, clockwise on screen); the
// axe always lands at the bottom of the log, at local angle PI/2 - rot. Times are game seconds.
//   spin patterns (spin()): 0 steady, 1 swaying, 2 stops and turns back every 2.2 s, 3 surges. Speed: min(4.2, 1.6 +
//   stage * .14), x1.15 on a boss log (every 5th stage). Axes per stage: min(11, 5 + floor(stage / 2) (+ 2 on a boss)),
//   already in the log: min(4, floor(stage / 2)) (3 on a boss). Hit within HALF (.17) of an axe: over. Within HALF + .1:
//   a CLOSE CALL (+1, "CLOSE CALL x2!" from the second on). Every stick +1 point and +.12 focus; an apple within .3 of
//   the landing is sliced (+.4 focus, coins). FOCUS: holding for .14 s or more slows the log to .3 (eased at 12/s) while
//   the meter drains .55 a second. Emptying the log: +2 (+5 on a boss log) and it breaks into eight chunks.
export const HALF = 0.17, TW = 6.283;
export const angDiff = (a, b) => { let d = (a - b) % TW; if (d > 3.1416) d -= TW; if (d < -3.1416) d += TW; return d; };
export const norm = (a) => ((a % TW) + TW) % TW;
export const spinFn = (pattern, omega) => (t) => pattern === 0 ? omega : pattern === 1 ? omega * 1.4 * Math.sin(t * 1.3) : pattern === 2 ? omega * (Math.floor(t / 2.2) % 2 ? -1 : 1) * Math.min(1, (t % 2.2) * 2) : omega * (1 + 0.85 * Math.sin(t * 2.2));
export const omegaOf = (stage, dir = 1) => Math.min(4.2, 1.6 + stage * 0.14) * dir * (stage % 5 === 0 ? 1.15 : 1);
export const axesFor = (stage) => Math.min(11, 5 + Math.floor(stage / 2) + (stage % 5 === 0 ? 2 : 0));
export const FL = 0.22;   // the film's flight time for a thrown axe (the game's is ~0.1 s: too quick to see)

// o: { stage, pattern, dir, tt0, rot0, T, pre: [a], apples: [{ a, gold }], throws: [{ t } | { a, after }], hold: [[t0, t1]],
//      focus0, closeN0, score0 }
export function makeRun(o) {
  const dt = 1 / 240, n = Math.ceil(o.T / dt) + 4, spin = spinFn(o.pattern, omegaOf(o.stage, o.dir ?? 1)), boss = o.stage % 5 === 0;
  const ROT = new Float64Array(n), SLOW = new Float32Array(n), FOC = new Float32Array(n);
  const holds = (o.hold || []).map((h) => h.slice());
  const at = (A, t) => { const f = Math.max(0, Math.min(n - 1.001, t / dt)), i = Math.floor(f), u = f - i; return A[i] + (A[i + 1] - A[i]) * u; };
  const rotAt = (t) => at(ROT, t), slowAt = (t) => at(SLOW, t), local = (t) => norm(Math.PI / 2 - rotAt(t));
  let evs = [];
  // a few passes: the log's speed depends on the focus (it only slows while there is some), the focus on when axes stick
  for (let pass = 0; pass < 4; pass++) {
    let rot = o.rot0 || 0, tt = o.tt0 || 0, slow = 1, f = o.focus0 ?? 1, j = 0;
    const gains = evs.map((e) => [e.hit, 0.12 + 0.4 * (e.nApples || 0)]);
    for (let k = 0; k < n; k++) { const t = k * dt; while (j < gains.length && gains[j][0] <= t) { f = Math.min(1, f + gains[j][1]); j++; }
      const held = holds.some(([a, b]) => t >= a + 0.14 && t < b), focusing = held && f > 0;
      ROT[k] = rot; SLOW[k] = slow; FOC[k] = f;
      if (focusing) f = Math.max(0, f - dt * 0.55);
      slow += ((focusing ? 0.3 : 1) - slow) * Math.min(1, dt * 12); tt += dt * slow; rot += spin(tt) * dt * slow; }
    // resolve the throws: a fixed hit time, or the first moment after `after` that the bottom of the log comes to angle a
    evs = []; let last = -1;
    for (const th of o.throws || []) { let hit = th.t;
      if (hit == null) { const t0 = Math.max(th.after ?? 0, last + 0.1); for (let k = Math.ceil(t0 / dt); k < n - 1; k++) { const d0 = angDiff(local(k * dt), th.a), d1 = angDiff(local((k + 1) * dt), th.a); if (Math.abs(d0) < 0.3 && (d0 === 0 || Math.sign(d0) !== Math.sign(d1))) { hit = k * dt + dt * Math.abs(d0) / (Math.abs(d0 - d1) || 1); break; } }
        if (hit == null) { console.warn("last-axe: no landing for", th); hit = t0; } }
      const e = { ...th, hit, rel: hit - (th.fl ?? FL), a: local(hit) }; evs.push(e); last = hit;
      // letting go throws: a hold that's still on at the release ends there
      if (th.release) for (const h of holds) if (e.rel > h[0] && e.rel < h[1] + 0.5) h[1] = e.rel; }
    // which apples each throw slices (for the focus it gives back)
    const cut = new Set(); for (const e of evs) { e.nApples = 0; for (const [i, p] of (o.apples || []).entries()) if (!cut.has(i) && Math.abs(angDiff(e.a, p.a)) < 0.3) { cut.add(i); e.nApples++; } }
  }
  const holding = (t) => holds.some(([a, b]) => t >= a + 0.14 && t < b);
  // play them out
  const stuck = (o.pre || []).map((a) => ({ a, hit: -1e9, pre: true })), apples = (o.apples || []).map((p) => ({ ...p, cut: 1e9 }));
  let closeN = o.closeN0 || 0, score = o.score0 || 0;
  for (const e of evs) { const gap = Math.min(9, ...stuck.map((b) => Math.abs(angDiff(e.a, b.a))));
    if (gap < HALF) console.warn("last-axe: this throw would hit an axe", e, gap);
    e.gap = gap; e.close = gap < HALF + 0.1; if (e.close) e.closeN = ++closeN; e.points = 1 + (e.close ? 1 : 0); score += e.points; e.score = score;
    e.apples = []; for (const p of apples) if (p.cut > e.hit && Math.abs(angDiff(e.a, p.a)) < 0.3) { p.cut = e.hit; e.apples.push(p); }
    stuck.push({ a: e.a, hit: e.hit, ev: e }); }
  const left0 = o.left0 ?? axesFor(o.stage), clearAt = left0 - (o.thrown0 || 0) - evs.length === 0 && evs.length ? evs[evs.length - 1].hit : 1e9;
  if (clearAt < 1e9) { score += boss ? 5 : 2; evs[evs.length - 1].clearBonus = boss ? 5 : 2; evs[evs.length - 1].score = score; }
  const state = (t) => {
    const s = stuck.filter((b) => b.hit <= t), fly = evs.find((e) => t >= e.rel && t < e.hit) || null;
    const thrown = (o.thrown0 || 0) + evs.filter((e) => e.rel <= t).length, lastHit = [...evs].reverse().find((e) => e.hit <= t) || null;
    return { t, rot: rotAt(t), slow: slowAt(t), stuck: s, fly, flyU: fly ? (t - fly.rel) / (fly.hit - fly.rel) : 0, apples: apples.filter((p) => p.cut > t), cutApples: apples.filter((p) => p.cut <= t),
      focus: at(FOC, t), left: left0 - thrown, holding: holds.some(([a, b]) => t >= a && t < b), holds, cleared: t >= clearAt ? t - clearAt : -1, lastHit, boss, stage: o.stage,
      closeN: evs.filter((e) => e.close && e.hit <= t).length + (o.closeN0 || 0), score: lastHit ? lastHit.score : o.score0 || 0 };
  };
  return { evs, state, rotAt, slowAt, local, clearAt, boss, stage: o.stage, o };
}
