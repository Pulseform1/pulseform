  /* ---------- the bots ---------- */
  // chess bots: Stockfish at a skill level and a thinking time (only moves our rules allow, so traps count)
  const LEVELS = [{ n: 'Easy', skill: 1, time: 250 }, { n: 'Medium', skill: 7, time: 450 }, { n: 'Hard', skill: 14, time: 800 }, { n: 'Master', skill: 20, time: 1300 }];
  async function chessBot(P, lv) {
    const L = legal(P); if (!L.length) return null;
    const S = LEVELS[cl(lv, 0, 3)], r = await analyse(P, { skill: S.skill, time: S.time, legalOnly: true });
    return L.find(m => uciOf(m) === r.best) || L[Math.floor(R() * L.length)];
  }
  // the chaos bot keeps the game close and messy: it hits whoever is ahead, and loves crowded squares
  const material = P => { let s = 0; for (const p of P.b) if (p) s += (p[0] === 'w' ? 1 : -1) * VAL[p[1]]; return s; };
  function movesOf(P, c) { const Q = clone(P); Q.side = c; Q.ep = -1; return legal(Q); }
  function chaosBot(P, lv) {
    const bal = material(P), tgt = bal > 0 ? 'w' : bal < 0 ? 'b' : (R() < .5 ? 'w' : 'b'), foe = other(tgt), noise = [6, 3, 1.5, .8][cl(lv, 0, 3)];
    const opts = [{ k: 'pass', v: .5 }];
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
