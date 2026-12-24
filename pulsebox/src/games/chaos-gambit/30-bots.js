  /* ---------- the bots ---------- */
  // Every chess bot works the same way: the engine looks at its moves to a fixed depth (so a slow Chromebook plays exactly as
  // well as a fast PC), then the bot weighs what it noticed against its habits. How much it notices changes from move to move.
  //   see: how much weight the engine's view gets (THE strength dial, tuned by playing thousands of games against rated engines);
  //   swing: how much that varies from move to move (a big swing means the odd real blunder); noise: plain randomness (centipawns);
  //   depth, multi: how deep and how many moves the engine looks at (0 = all of them); book: chance to follow a known opening
  const LEVELS = [
    { n: 'Novice', elo: 400, see: .15, swing: 1.2, noise: 60, depth: 2, multi: 0, book: .3 },
    { n: 'Easy', elo: 800, see: .29, swing: 1.3, noise: 50, depth: 3, multi: 0, book: .6 },
    { n: 'Medium', elo: 1200, see: .55, swing: 1.2, noise: 40, depth: 4, multi: 0, book: .85 },
    { n: 'Hard', elo: 1800, see: .75, swing: 1.1, noise: 30, depth: 6, multi: 8, book: 1 },
    { n: 'Master', elo: 2500, see: 7, swing: .5, noise: 20, depth: 8, multi: 4, book: 1 },
  ];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function chessBot(P, lv) {
    const L = legal(P); if (!L.length) return null;
    const S = LEVELS[cl(lv, 0, LEVELS.length - 1)], t0 = Date.now(), think = K.bot ? 0 : 350 + R() * 900;
    let m = bookBot(P, L, S);
    if (!m) { const r = await analyse(P, { skill: 20, time: 2500, depth: S.depth, multi: Math.min(S.multi || 60, L.length), legalOnly: true }); m = pick(P, L, S, r); }
    // people take a moment to move
    const left = think - (Date.now() - t0); if (left > 0) await wait(left);
    return m;
  }
  // a known opening move, if the game so far is one (the positions are matched, so the order of moves doesn't matter)
  let BOOKPOS = null;
  function bookBot(P, L, S) {
    if (P.hist.length > 12 || P.traps.length || R() > S.book) return null;
    if (!BOOKPOS) { BOOKPOS = new Map(); for (const l of BOOK_LINES) { const Q = fromFen(START); for (const u of l.split(' ')) { const m = legal(Q).find(o => uciOf(o) === u); if (!m) break; const k = posKey(Q); if (!BOOKPOS.has(k)) BOOKPOS.set(k, []); BOOKPOS.get(k).push(u); applyMove(Q, m); } } }
    const c = BOOKPOS.get(posKey(P)); if (!c) return null;
    const u = c[Math.floor(R() * c.length)]; return L.find(m => uciOf(m) === u) || null;
  }
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(TAU * R());
  function pick(P, L, S, r) {
    const sg = P.side === 'w' ? 1 : -1, cp = {}; for (const q of r.lines || []) cp[q.u] = sg * q.cp;
    let C = L.filter(m => cp[uciOf(m)] != null); if (!C.length) return L.find(m => uciOf(m) === r.best) || L[Math.floor(R() * L.length)];
    const top = Math.max(...C.map(m => cp[uciOf(m)])), see = S.see * Math.exp(S.swing * gauss());
    let best = null, bv = -1e9;
    for (const m of C) {
      const Q = afterMove(P, m); let loss = Math.min(1000, top - cp[uciOf(m)]);
      // when winning, don't shuffle back to a position that was already on the board
      if (top > 120) { const k = Q.hist[Q.hist.length - 1]; if (P.hist.includes(k)) loss += 250; }
      const v = habit(P, m, Q) - see * loss + S.noise * gauss();
      if (v > bv) { bv = v; best = m; }
    }
    return best;
  }
  // the cheapest enemy piece that can take on square s (0 if none)
  function cheapest(Q, s, by) { let v = 0; const R2 = { b: Q.b, side: by, cas: '', ep: -1, traps: Q.traps, stuck: {} }; for (const m of pseudo(R2)) if (m.t === s) { const a = VAL[m.p[1]] || 100; if (!v || a < v) v = a; } return v; }
  // what this piece stands to lose on square s, if the other side takes it
  function risk(Q, s, me) { const p = Q.b[s]; if (!p) return 0; const a = cheapest(Q, s, other(me)); if (!a) return 0; const v = VAL[p[1]] || 0; return attacked(Q, s, me) ? Math.max(0, v - a) : v; }
  // what a move looks like at a glance, before any thinking: take things, give check, develop, castle, push in the endgame
  function habit(P, m, Q) {
    const me = P.side, ply = P.hist.length; let v = 0;
    if (m.x) v += VAL[m.x[1]] * 30; if (m.ep) v += 30; if (m.pr) v += (VAL[m.pr] - 1) * 30;
    v -= risk(Q, m.t, me) * 25;
    if (inCheck(Q, Q.side)) v += 20;
    if (m.cs) v += 50;
    if (ply < 24) { const r0 = rowOf(m.f), home = me === 'w' ? 7 : 0; if ('NB'.includes(m.p[1]) && r0 === home) v += 25; if (m.p[1] === 'P' && [27, 28, 35, 36].includes(m.t)) v += 20; if (m.p[1] === 'K' && !m.cs) v -= 40; if (m.p[1] === 'Q' && ply < 10) v -= 15; }
    const few = P.b.filter(x => x && x[1] !== 'K' && x[1] !== 'P').length <= 4, adv = q => me === 'w' ? 7 - rowOf(q) : rowOf(q);
    if (m.p[1] === 'P') v += 4 + (few ? (adv(m.t) - adv(m.f)) * (5 + adv(m.t) * 3) : 0);
    if (few && m.p[1] === 'K') { const cd = q => Math.abs(colOf(q) - 3.5) + Math.abs(rowOf(q) - 3.5); v += (cd(m.f) - cd(m.t)) * 6; }
    return v;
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
