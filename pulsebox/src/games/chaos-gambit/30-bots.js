  /* ---------- the bots ---------- */
  // chess bots: Stockfish at a skill level and a thinking time (only moves our rules allow, so traps count)
  // each level plays like a person of that strength: it looks at the engine's top few moves and picks among them,
  // with a looser choice (temp, in centipawns) and sometimes a plain slip (a random move) at the lower levels
  const LEVELS = [
    { n: 'Easy', multi: 8, time: 200, depth: 6, temp: 220, slip: .22, keep: .35 },
    { n: 'Medium', multi: 6, time: 300, depth: 8, temp: 115, slip: .09, keep: .2 },
    { n: 'Hard', multi: 4, time: 500, depth: 11, temp: 30, slip: .015, keep: .05 },
    { n: 'Master', multi: 1, time: 1000, depth: 0, temp: 0, slip: 0, keep: 0 },
  ];
  async function chessBot(P, lv) {
    const L = legal(P); if (!L.length) return null;
    const S = LEVELS[cl(lv, 0, 3)];
    // a slip: a random move, though not one that just gives away the queen
    if (R() < S.slip) { const ok = L.filter(m => !(m.p[1] === 'Q' && attacked(afterMove(P, m), m.t, other(P.side)))); return ok[Math.floor(R() * ok.length)] || L[0]; }
    const r = await analyse(P, { skill: 20, time: S.time, depth: S.depth || undefined, multi: Math.min(S.multi, L.length), legalOnly: true });
    const lines = (r.lines || []).filter(q => L.some(m => uciOf(m) === q.u)); if (!lines.length || !S.temp) return L.find(m => uciOf(m) === r.best) || L[0];
    const sg = P.side === 'w' ? 1 : -1, top = sg * lines[0].cp;
    // a mate in hand is (almost) always taken; otherwise weigh each line by how much worse it is than the best
    if (top > 9000 && R() > S.keep) return L.find(m => uciOf(m) === lines[0].u);
    const w = lines.map(q => Math.exp(-Math.min(3000, top - sg * q.cp) / S.temp)); let x = R() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lines.length; i++) { x -= w[i]; if (x <= 0) return L.find(m => uciOf(m) === lines[i].u); }
    return L.find(m => uciOf(m) === lines[0].u);
  }
  function afterMove(P, m) { const Q = clone(P); applyMove(Q, m); return Q; }
  // the chaos bot keeps the game close and messy: it hits whoever is ahead, and loves crowded squares
  const material = P => { let s = 0; for (const p of P.b) if (p) s += (p[0] === 'w' ? 1 : -1) * VAL[p[1]]; return s; };
  function movesOf(P, c) { const Q = clone(P); Q.side = c; Q.ep = -1; return legal(Q); }
  function chaosBot(P, lv) {
    const bal = material(P), tgt = bal > 0 ? 'w' : bal < 0 ? 'b' : (R() < .5 ? 'w' : 'b'), foe = other(tgt), noise = [6, 3, 1.5, .8][cl(lv, 0, 3)];
    const opts = [{ k: 'pass', v: [2.2, 1.3, .8, .5][cl(lv, 0, 3)] }];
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
