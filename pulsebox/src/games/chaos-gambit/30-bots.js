  /* ---------- the bots ---------- */
  // chess bots: Stockfish at a skill level and a thinking time (only moves our rules allow, so traps count)
  // Novice to Medium think like people: a quick look at each move with human habits and human blind spots.
  // Hard and Master use the engine (Hard picks loosely among its top lines).
  //   see: chance to notice a piece left hanging; save: chance to notice its own attacked piece; mate1: to spot a mate in one;
  //   guard: to check that a move doesn't allow a mate in one; noise: randomness (centipawns); wild: chance of a careless random move
  const LEVELS = [
    { n: 'Novice', elo: 400, human: 1, see: .3, save: .25, mate1: .4, guard: 0, noise: 90, wild: .12, checks: 60 },
    { n: 'Easy', elo: 800, human: 1, see: .6, save: .55, mate1: .7, guard: .25, noise: 55, wild: .05, checks: 40 },
    { n: 'Medium', elo: 1200, human: 1, see: .85, save: .8, mate1: .95, guard: .7, noise: 30, wild: .015, checks: 25 },
    { n: 'Hard', elo: 1800, multi: 4, time: 500, depth: 10, temp: 60, slip: .03, keep: .1 },
    { n: 'Master', elo: 2500, multi: 1, time: 1000, depth: 0, temp: 0, slip: 0, keep: 0 },
  ];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function chessBot(P, lv) {
    const L = legal(P); if (!L.length) return null;
    const S = LEVELS[cl(lv, 0, LEVELS.length - 1)];
    // people take a moment to move
    if (S.human) { await wait(K.bot ? 0 : 350 + R() * 900); return humanMove(P, L, S); }
    if (R() < S.slip) { const ok = L.filter(m => !(m.p[1] === 'Q' && attacked(afterMove(P, m), m.t, other(P.side)))); return ok[Math.floor(R() * ok.length)] || L[0]; }
    const r = await analyse(P, { skill: 20, time: S.time, depth: S.depth || undefined, multi: Math.min(S.multi, L.length), legalOnly: true });
    const lines = (r.lines || []).filter(q => L.some(m => uciOf(m) === q.u)); if (!lines.length || !S.temp) return L.find(m => uciOf(m) === r.best) || L[0];
    const sg = P.side === 'w' ? 1 : -1, top = sg * lines[0].cp;
    if (top > 9000 && R() > S.keep) return L.find(m => uciOf(m) === lines[0].u);
    const w = lines.map(q => Math.exp(-Math.min(3000, top - sg * q.cp) / S.temp)); let x = R() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lines.length; i++) { x -= w[i]; if (x <= 0) return L.find(m => uciOf(m) === lines[i].u); }
    return L.find(m => uciOf(m) === lines[0].u);
  }
  // the cheapest enemy piece that can take on square s (0 if none)
  function cheapest(Q, s, by) { let v = 0; const R2 = { b: Q.b, side: by, cas: '', ep: -1, traps: Q.traps, stuck: {} }; for (const m of pseudo(R2)) if (m.t === s) { const a = VAL[m.p[1]] || 100; if (!v || a < v) v = a; } return v; }
  // what this piece stands to lose on square s, if the other side takes it
  function risk(Q, s, me) { const p = Q.b[s]; if (!p) return 0; const a = cheapest(Q, s, other(me)); if (!a) return 0; const v = VAL[p[1]] || 0; return attacked(Q, s, me) ? Math.max(0, v - a) : v; }
  function humanMove(P, L, S) {
    const me = P.side, ply = P.hist ? P.hist.length : 20;
    if (R() < S.wild) return L[Math.floor(R() * L.length)];
    // what of ours is hanging right now (if we notice)
    const hang = {}; for (let s = 0; s < 64; s++) if (P.b[s] && P.b[s][0] === me && P.b[s][1] !== 'K') { const r2 = risk(P, s, me); if (r2 > 0 && R() < S.save) hang[s] = r2; }
    const scored = L.map(m => {
      const Q = afterMove(P, m), L2 = legal(Q); let v = 0;
      if (!L2.length && inCheck(Q, Q.side)) v += R() < S.mate1 ? 10000 : 0;
      if (m.x) v += VAL[m.x[1]] * 100; if (m.ep) v += 100; if (m.pr) v += (VAL[m.pr] - 1) * 100;
      // does the moved piece now hang? (only if we look)
      if (R() < S.see) v -= risk(Q, m.t, me) * 100;
      // rescuing a piece that was hanging
      if (hang[m.f]) v += hang[m.f] * 90;
      // habits: checks are tempting, develop early, castle, take the centre, don't wander with the king
      if (inCheck(Q, Q.side)) v += S.checks;
      if (m.cs) v += 70;
      if (ply < 24) { const r0 = rowOf(m.f), home = me === 'w' ? 7 : 0; if ('NB'.includes(m.p[1]) && r0 === home) v += 30; if (m.p[1] === 'P' && [27, 28, 35, 36].includes(m.t)) v += 25; if (m.p[1] === 'K' && !m.cs) v -= 45; if (m.p[1] === 'Q' && ply < 10) v -= 15; }
      // endgames: push pawns towards promotion and bring the king forward
      const few = P.b.filter(x => x && x[1] !== 'K' && x[1] !== 'P').length <= 4, adv = q => me === 'w' ? 7 - rowOf(q) : rowOf(q);
      if (m.p[1] === 'P') v += 4 + (few ? (adv(m.t) - adv(m.f)) * (6 + adv(m.t) * 4) : 0);
      if (few && m.p[1] === 'K') { const cd = q => Math.abs(colOf(q) - 3.5) + Math.abs(rowOf(q) - 3.5); v += (cd(m.f) - cd(m.t)) * 8; }
      return { m, Q, L2, v: v + (R() - .5) * 2 * S.noise };
    }).sort((a, b) => b.v - a.v);
    // a quick safety look at the favourite few: does this let them mate me at once?
    for (const o of scored.slice(0, 5)) { if (R() >= S.guard) return o.m; const bad = o.L2.some(m2 => { const Q2 = afterMove(o.Q, m2); return inCheck(Q2, Q2.side) && !legal(Q2).length; }); if (!bad) return o.m; }
    return scored[0].m;
  }
  function afterMove(P, m) { const Q = clone(P); applyMove(Q, m); return Q; }
  // the chaos bot keeps the game close and messy: it hits whoever is ahead, and loves crowded squares
  const material = P => { let s = 0; for (const p of P.b) if (p) s += (p[0] === 'w' ? 1 : -1) * VAL[p[1]]; return s; };
  function movesOf(P, c) { const Q = clone(P); Q.side = c; Q.ep = -1; return legal(Q); }
  function chaosBot(P, lv) {
    const bal = material(P), tgt = bal > 0 ? 'w' : bal < 0 ? 'b' : (R() < .5 ? 'w' : 'b'), foe = other(tgt), noise = [8, 6, 3, 1.5, .8][cl(lv, 0, 4)];
    const opts = [{ k: 'pass', v: [2.8, 2.2, 1.3, .8, .5][cl(lv, 0, 4)] }];
    const tm = movesOf(P, tgt), landCount = {}; for (const m of tm) landCount[m.t] = (landCount[m.t] || 0) + (m.x ? 2 : 1);
    const tk = kingSq(P, tgt), nearK = s => Math.max(Math.abs(colOf(s) - colOf(tk)), Math.abs(rowOf(s) - rowOf(tk))) <= 1;
    for (const s of chaosTargets(P, 'bomb')) { let v = 0; for (const q of blastOf(s)) { const p = P.b[q]; if (p && p[1] !== 'K') v += (p[0] === tgt ? 1 : -.6) * VAL[p[1]]; } if (v > 0) opts.push({ k: 'bomb', sq: s, v: v * 1.4 }); }
    for (const s of chaosTargets(P, 'glue')) { const n = landCount[s] || 0; if (n) opts.push({ k: 'glue', sq: s, v: n * .7 + (nearK(s) ? 1 : 0) }); }
    for (const s of chaosTargets(P, 'snare').map(x => x.sq != null ? x.sq : x)) { const v = (nearK(s) ? 2.2 : 0) + (landCount[s] || 0) * .4; if (v > .5) opts.push({ k: 'snare', sq: s, v }); }
    for (const a of chaosTargets(P, 'shove')) { const p = P.b[a.sq]; if (p[0] !== tgt) continue; const Q = clone(P); doChaos(Q, a, true); const hang = attacked(Q, a.to, foe) && !attacked(Q, a.to, tgt); opts.push({ k: 'shove', sq: a.sq, to: a.to, v: hang ? VAL[p[1]] * 1.1 : .3 }); }
    for (const o of opts) o.v += R() * noise;
    opts.sort((a, b) => b.v - a.v);
    const o = opts[0]; delete o.v; return o;
  }
