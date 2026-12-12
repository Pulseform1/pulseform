// LAST SWIPE: Fruit Frenzy itself, run the way fruit-frenzy.js runs it, so every fruit on screen flies, slows, splits and
// scores by the game's rules. Units are the game's: a 1280 x 720 world, y down, seconds. (GAME.update / slice / bomb)
//   gravity 980; a fruit launched from y = 790 at vy -930..-1110 (a banana x.97). FREEZE: everything that flies moves at
//   .4 speed (pd = dt * .4) for 5 s; the clock (timeL -= dt) does not slow. FRENZY: 5 s of fruit streaming in from the
//   sides every .13 s (no gold), no waves. DOUBLE: 7 s of x2. The blade: its points live .19 s; a move slices when it is
//   faster than 260 px/s and passes within r + 8 of a launched item. Every slice +1 (x2), a golden fruit +4 more (x2);
//   a swipe whose slices come within .28 s of each other is one swipe, and 3+ of them pay the combo bonus (+n, x2) when
//   that .28 s runs out. A bomb in Frenzy mode: -min(score, 10), the swipe ends and the blade is stunned for .6 s.
//   Halves: vx = vx * .4 + side * (120..200) across the cut, vy = min(vy * .3, 0) - 140, spin side * (1.5..4).
export const GW = 1280, GH = 720, GRAV = 980;
export const R = { melon: 62, orange: 50, apple: 48, lemon: 43, kiwi: 43, straw: 42, peach: 48, plum: 42, coco: 52, freeze: 50, frenzy: 50, double: 50, bomb: 40 };
export const BANS = ["freeze", "frenzy", "double"];
const NINE = ["melon", "orange", "apple", "lemon", "kiwi", "straw", "peach", "plum", "coco"];
const hsh = (a, b = 0, c = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const kindOf = (n) => (n === "bomb" ? "bomb" : BANS.includes(n) ? "ban" : "fruit");
const segD = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(ax + dx * t - px, ay + dy * t - py); };
// a launch that peaks at (ax, ay) at time at (unfrozen): { n, t, x, y: 790, vx, vy }
export const peak = (n, at, ax, ay, vx = 0, o = {}) => { const h = 790 - ay, vy = -Math.sqrt(2 * GRAV * h), tu = -vy / GRAV; return { n, t: at - tu, x: ax - vx * tu, y: 790, vx, vy, ...o }; };
// a Catmull-Rom path through [t, x, y] keys
const crPath = (K) => (t) => { if (t <= K[0][0]) return [K[0][1], K[0][2]]; const n = K.length - 1; if (t >= K[n][0]) return [K[n][1], K[n][2]];
  let i = 0; while (i < n - 1 && t > K[i + 1][0]) i++; const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(n, i + 2)], u = (t - p1[0]) / (p2[0] - p1[0]), u2 = u * u, u3 = u2 * u;
  const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3); return [f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])]; };

// o: { T, t0 (start, may be < 0), score0, timeL0 (the clock at t = 0, or null), eff0: { freeze, frenzy, double },
//      items: [{ n, gold, t, x, y, vx, vy, a, va }], swipes: [{ keys: [[t, x, y] | [t, { at: i, dx, dy }]] }], streamSeed }
export function makeRun(o) {
  const dt = 1 / 240, t0 = o.t0 ?? 0, N = Math.ceil((o.T - t0) / dt) + 2;
  let paths = [], out = null;
  for (let pass = 0; pass < 4; pass++) {
    // resolve the swipes' keys against where the items are (last pass's positions)
    paths = (o.swipes || []).map((s) => { const K = s.keys.map(([t, p, y]) => { if (typeof p === "object") { const q = out ? out.posAt(p.at, t) : null; return [t, (q ? q[0] : 640) + (p.dx || 0), (q ? q[1] : 360) + (p.dy || 0)]; } return [t, p, y]; }); return { ...s, K, f: crPath(K), a: K[0][0], b: K[K.length - 1][0] }; });
    out = sim(o, paths, dt, t0, N);
  }
  return out;
}

function sim(o, paths, dt, t0, N) {
  const items = (o.items || []).map((it, i) => ({ i, kind: kindOf(it.n), r: R[it.n], a: it.a ?? hsh(i, 3) * 6.28, va: it.va ?? (hsh(i, 4) - 0.5) * 7, ...it, vy: kindOf(it.n) === "ban" && !it.raw ? it.vy * 0.97 : it.vy }));
  const P = items.map(() => ({ x: new Float32Array(N), y: new Float32Array(N), a: new Float32Array(N), on: new Uint8Array(N) }));
  const st = items.map((it) => ({ x: it.x, y: it.y, vx: it.vx, vy: it.vy, a: it.a, live: false, gone: false }));
  const eff = { freeze: 0, frenzy: 0, double: 0, ...(o.eff0 || {}) }, EFF = { freeze: new Float32Array(N), frenzy: new Float32Array(N), double: new Float32Array(N) };
  let score = o.score0 || 0, swipeHits = 0, swipeT = 0, stun = 0, streamT = 0, sn = 0, lastPt = null, lastSwipe = -1, comboAt = null;
  const slices = [], combos = [], bombs = [], scoreEv = [], halves = [], pops = [], bans = [];
  const SC = new Float32Array(N); const TL = new Float32Array(N);
  let timeL = o.timeL0 != null ? o.timeL0 - t0 : null;
  for (let k = 0; k < N; k++) {
    const t = t0 + k * dt;
    // the frenzy stream (deterministic: the film's own seeded draw of the game's random ranges)
    if (eff.frenzy > 0 && (streamT -= dt) <= 0) { streamT = 0.13; const s = (o.streamSeed || 1) * 1000 + sn++, sd = hsh(s, 1) < 0.5 ? -1 : 1, n = NINE[Math.floor(hsh(s, 2) * 9)];
      const it = { i: items.length, n, kind: "fruit", r: R[n], t, x: sd < 0 ? -50 : GW + 50, y: 330 + hsh(s, 3) * 290, vx: -sd * (480 + hsh(s, 4) * 240), vy: -(520 + hsh(s, 5) * 240), a: hsh(s, 6) * 6.28, va: (hsh(s, 7) - 0.5) * 7, stream: true };
      items.push(it); P.push({ x: new Float32Array(N), y: new Float32Array(N), a: new Float32Array(N), on: new Uint8Array(N) }); st.push({ x: it.x, y: it.y, vx: it.vx, vy: it.vy, a: it.a, live: true, gone: false }); }
    const tf = eff.freeze > 0 ? 0.4 : 1, pd = dt * tf;
    for (const key in eff) { EFF[key][k] = eff[key]; eff[key] = Math.max(0, eff[key] - dt); }
    stun = Math.max(0, stun - dt);
    if (timeL != null) { TL[k] = timeL; timeL = Math.max(0, timeL - dt); }
    // fly
    items.forEach((it, i) => { const s = st[i]; if (s.gone) return; if (!s.live && t >= it.t) s.live = true; if (!s.live) return;
      s.vy += GRAV * pd; s.x += s.vx * pd; s.y += s.vy * pd; s.a += it.va * pd; if (s.vy > 0 && s.y > GH + 80) s.gone = true;
      const p = P[i]; p.x[k] = s.x; p.y[k] = s.y; p.a[k] = s.a; p.on[k] = 1; });
    // the blade
    const sw = paths.findIndex((p) => t >= p.a && t <= p.b);
    if (sw >= 0) { const [bx, by] = paths[sw].f(t);
      if (sw !== lastSwipe) { lastPt = null; lastSwipe = sw; }
      if (lastPt && stun <= 0) { const [px, py] = lastPt, len = Math.hypot(bx - px, by - py);
        if (len >= 0.5 && len / dt > 260) for (let i = 0; i < items.length; i++) { const it = items[i], s = st[i]; if (!s.live || s.gone || s.y > GH + 30) continue;
          if (segD(s.x, s.y, px, py, bx, by) < it.r + 8) {
            s.gone = true; P[i].on[k] = 0; const ang = Math.atan2(by - py, bx - px);
            if (it.kind === "bomb") { const lost = Math.min(score, 10); score -= lost; bombs.push({ t, i, x: s.x, y: s.y, lost }); pops.push({ t, x: s.x, y: s.y - 40, text: "-10", c: "#ff4a4a", px: 50 }); swipeHits = 0; swipeT = 0; stun = 0.6; scoreEv.push({ t, score }); break; }
            const mul = eff.double > 0 ? 2 : 1; score += mul; swipeHits++; swipeT = 0.28;
            const sl = { t, i, n: it.n, gold: !!it.gold, kind: it.kind, x: s.x, y: s.y, vx: s.vx, vy: s.vy, ang, hits: swipeHits, mul }; slices.push(sl);
            if (it.gold) { score += 4 * mul; pops.push({ t, x: s.x, y: s.y - 50, text: "+" + 4 * mul, c: "#ffe36e", px: 34 }); }
            if (it.kind === "ban") { eff[it.n] = it.n === "double" ? 7 : 5; if (it.n === "frenzy") streamT = 0; bans.push({ t, bt: it.n, x: s.x, y: s.y }); }
            scoreEv.push({ t, score });
            for (const side of [-1, 1]) { const fa = ang + (side < 0 ? Math.PI : 0), h = hsh(i, side + 5, t);
              halves.push({ t, i, n: it.n, gold: !!it.gold, side, x: s.x, y: s.y, vx: s.vx * 0.4 + Math.cos(ang + Math.PI / 2) * side * (120 + h * 80), vy: Math.min(s.vy * 0.3, 0) - 140, a: fa, va: side * (1.5 + hsh(i, side + 7) * 2.5), ang }); }
          } } }
      lastPt = [bx, by]; }
    // a swipe's combo pays out when its .28 s runs out
    if (swipeT > 0 && (swipeT -= dt) <= 0) { if (swipeHits >= 3) { const mul = eff.double > 0 ? 2 : 1, l = lastPt || [640, 360]; score += swipeHits * mul; combos.push({ t, n: swipeHits, bonus: swipeHits * mul, x: l[0], y: l[1] }); pops.push({ t, x: l[0], y: l[1] - 60, text: "+" + swipeHits * mul, c: "#ffe36e", px: 34 }); scoreEv.push({ t, score }); } swipeHits = 0; }
    SC[k] = score;
  }
  // the halves fly on their own clock (freeze slows them too): precompute their path with the same pd
  const effAt = (A, t) => A[Math.max(0, Math.min(N - 1, Math.round((t - t0) / dt)))];
  for (const h of halves) { const k0 = Math.round((h.t - t0) / dt), n = Math.min(N - k0, Math.round(3 / dt)); h.X = new Float32Array(n); h.Y = new Float32Array(n); h.A = new Float32Array(n); let x = h.x, y = h.y, vx = h.vx, vy = h.vy, a = h.a;
    for (let j = 0; j < n; j++) { const pd = dt * (EFF.freeze[k0 + j] > 0 ? 0.4 : 1); vy += GRAV * pd; x += vx * pd; y += vy * pd; a += h.va * pd; h.X[j] = x; h.Y[j] = y; h.A[j] = a; } h.k0 = k0; }
  const kAt = (t) => Math.max(0, Math.min(N - 1, Math.round((t - t0) / dt)));
  const posAt = (i, t) => { const p = P[i], k = kAt(t); if (!p) return null; if (p.on[k]) return [p.x[k], p.y[k]];
    // not on screen (yet / any more): extrapolate the flight anyway (for aiming swipes at it)
    const it = items[i], tt = t - it.t; return tt < 0 ? [it.x, it.y] : [it.x + it.vx * tt, it.y + it.vy * tt + GRAV * tt * tt / 2]; };
  const state = (t) => { const k = kAt(t);
    const live = []; items.forEach((it, i) => { if (P[i].on[k]) live.push({ ...it, x: P[i].x[k], y: P[i].y[k], a: P[i].a[k] }); });
    const hv = []; for (const h of halves) { const j = k - h.k0; if (j < 0 || j >= h.X.length || h.Y[j] > GH + 140) continue; hv.push({ ...h, x: h.X[j], y: h.Y[j], a: h.A[j], age: t - h.t }); }
    const swipe = paths.map((p) => { if (t < p.a || t > p.b + 0.19) return null; const pts = []; const ta = Math.max(p.a, t - 0.19), tb = Math.min(t, p.b); for (let u = ta; u <= tb + 1e-6; u += 1 / 120) pts.push([...p.f(u), t - u]); return pts.length > 1 ? pts : null; }).filter(Boolean);
    return { t, items: live, halves: hv, swipe, score: SC[k], timeL: o.timeL0 != null ? TL[k] : null, eff: { freeze: EFF.freeze[k], frenzy: EFF.frenzy[k], double: EFF.double[k] },
      combo: [...combos].reverse().find((c) => t >= c.t && t < c.t + 1.3) || null }; };
  return { o, items, slices, combos, bombs, bans, pops, halves, scoreEv, state, posAt, paths, scoreAt: (t) => SC[kAt(t)], effAt: (key, t) => effAt(EFF[key], t) };
}
