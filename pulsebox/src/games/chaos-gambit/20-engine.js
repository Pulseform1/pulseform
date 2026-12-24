  /* ---------- the engine: Stockfish in a background worker ---------- */
  // One worker does everything (grading and the bots), one request at a time. It is loaded from the CDN on first use;
  // if it can't load (offline, blocked), the game falls back to a small search of its own.
  const SFURL = 'https://cdnjs.cloudflare.com/ajax/libs/stockfish.js/10.0.2/stockfish.js';
  const SF = { w: null, state: 'off', q: [], cur: null, lines: [] };
  function sfBoot() {
    if (SF.state !== 'off') return;
    SF.state = 'loading';
    try {
      const blob = new Blob(["importScripts('" + SFURL + "');"], { type: 'application/javascript' });
      SF.w = new Worker(URL.createObjectURL(blob));
      SF.w.onmessage = e => sfLine(String(e.data));
      SF.w.onerror = () => sfFail();
      SF.w.postMessage('uci'); SF.w.postMessage('setoption name Hash value 16'); SF.w.postMessage('isready');
      SF.boot = setTimeout(() => { if (SF.state === 'loading') sfFail(); }, 25000);
    } catch (e) { sfFail(); }
  }
  function sfFail() { SF.state = 'failed'; try { SF.w && SF.w.terminate(); } catch (e) {} SF.w = null; const q = SF.q.splice(0); if (SF.cur) q.unshift(SF.cur); SF.cur = null; for (const r of q) r.res(local(r)); }
  function sfLine(l) {
    if (l === 'readyok' && SF.state === 'loading') { SF.state = 'ready'; clearTimeout(SF.boot); sfNext(); return; }
    const r = SF.cur; if (!r) return;
    if (l.startsWith('info') && l.includes(' pv ')) {
      const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1], cp = l.match(/ score cp (-?\d+)/), mt = l.match(/ score mate (-?\d+)/), pv = l.split(' pv ')[1].split(' ');
      const sgn = r.side === 'w' ? 1 : -1, v = mt ? { mate: +mt[1] * sgn, cp: (+mt[1] > 0 ? 1 : -1) * sgn * (10000 - Math.abs(+mt[1])) } : { cp: +cp[1] * sgn };
      r.lines[mp - 1] = Object.assign(v, { pv: pv[0] });
    }
    if (l.startsWith('bestmove')) {
      clearTimeout(r.to); SF.cur = null;
      const best = l.split(' ')[1], a = r.lines[0] || { cp: 0 };
      r.res({ cp: a.cp, mate: a.mate, best: best && best !== '(none)' ? best : null, second: r.lines[1] ? r.lines[1].cp : null, lines: r.lines.filter(Boolean).map(q => ({ u: q.pv, cp: q.cp })) });
      sfNext();
    }
  }
  function sfNext() {
    if (SF.state !== 'ready' || SF.cur || !SF.q.length) return;
    const r = SF.cur = SF.q.shift(); r.lines = [];
    const w = SF.w;
    w.postMessage('setoption name Skill Level value ' + (r.skill == null ? 20 : r.skill));
    w.postMessage('setoption name MultiPV value ' + (r.multi || 1));
    w.postMessage('position fen ' + r.fen);
    w.postMessage('go ' + (r.depth ? 'depth ' + r.depth + ' ' : '') + 'movetime ' + (r.time || 600) + (r.moves ? ' searchmoves ' + r.moves.join(' ') : ''));
    r.to = setTimeout(() => { try { w.postMessage('stop'); } catch (e) {} }, (r.time || 600) + 3000);
  }
  // ask about a position. o: { P (our position), depth, time, skill, multi, legalOnly } -> Promise<{ cp (White's view), mate, best (uci), second }>
  function analyse(P, o = {}) {
    return new Promise(res => {
      const L = legal(P); if (!L.length) { res({ cp: inCheck(P, P.side) ? (P.side === 'w' ? -10000 : 10000) : 0, best: null, over: true }); return; }
      const r = Object.assign({ fen: toFen(P), side: P.side, res, P: clone(P) }, o);
      // with traps on the board, only the moves our rules allow
      if (o.legalOnly && !o.moves) r.moves = L.map(uciOf);
      if (SF.state === 'failed') { res(local(r)); return; }
      SF.q.push(r); sfBoot(); sfNext();
    });
  }
  // the fallback: a short alpha-beta search of our own (material and a little piece placement)
  const PST = { P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50] };
  function evalLocal(P) { let s = 0; for (let q = 0; q < 64; q++) { const p = P.b[q]; if (!p) continue; const w = p[0] === 'w', i = w ? q : (7 - rowOf(q)) * 8 + colOf(q), t = PST[p[1]] ? PST[p[1]][i] : 0; s += (w ? 1 : -1) * (VAL[p[1]] * 100 + t); } return s; }
  function search(P, d, a, b) {
    const L = legal(P); if (!L.length) return inCheck(P, P.side) ? -9000 - d : 0;
    if (!d) return (P.side === 'w' ? 1 : -1) * evalLocal(P);
    L.sort((x, y) => (y.x ? VAL[y.x[1]] : 0) - (x.x ? VAL[x.x[1]] : 0));
    for (const m of L) { const Q = { b: P.b.slice(), side: P.side, cas: P.cas, ep: P.ep, traps: P.traps, stuck: P.stuck }; playRaw(Q, m); Q.side = other(P.side); Q.ep = m.dbl ? (m.f + m.t) / 2 : -1; const v = -search(Q, d - 1, -b, -a); if (v > a) a = v; if (a >= b) break; }
    return a;
  }
  function local(r) {
    const P = r.P, L = legal(P).filter(m => !r.moves || r.moves.includes(uciOf(m))), sgn = P.side === 'w' ? 1 : -1, d = r.skill != null && r.skill < 6 ? 1 : 2; const lines = []; let best = null, bv = -1e9, second = -1e9;
    for (const m of L) { const Q = { b: P.b.slice(), side: P.side, cas: P.cas, ep: P.ep, traps: P.traps, stuck: P.stuck }; playRaw(Q, m); Q.side = other(P.side); let v = -search(Q, d, -1e9, 1e9) + R() * (r.skill != null && r.skill < 10 ? 60 : 8); lines.push({ u: uciOf(m), cp: Math.round(v * sgn) }); if (v > bv) { second = bv; bv = v; best = m; } else if (v > second) second = v; }
    return { cp: Math.round(bv * sgn), best: best ? uciOf(best) : null, second: second > -1e8 ? Math.round(second * sgn) : null, lines: lines.sort((x, y) => sgn * (y.cp - x.cp)), local: true };
  }

  /* ---------- grading a move (like a coach) ---------- */
  const CLS = {
    brilliant: { n: 'Brilliant', g: '!!', c: '#26c2a3', say: 'brilliant!' }, great: { n: 'Great', g: '!', c: '#5c8bb0', say: 'a great move' }, best: { n: 'Best', g: '★', c: '#81b64c', say: 'the best move' },
    excellent: { n: 'Excellent', g: '👍', c: '#96bc4b', say: 'an excellent move' }, good: { n: 'Good', g: '✓', c: '#97af8b', say: 'a good move' }, book: { n: 'Book', g: '📖', c: '#a88865', say: 'a book move' },
    inaccuracy: { n: 'Inaccuracy', g: '?!', c: '#f7c045', say: 'an inaccuracy' }, mistake: { n: 'Mistake', g: '?', c: '#e58f2a', say: 'a mistake' }, blunder: { n: 'Blunder', g: '??', c: '#ca3431', say: 'a blunder' },
  };
  const winPct = cp => { cp = cl(cp, -1500, 1500); return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1); };
  const accOf = drop => cl(103.1668 * Math.exp(-0.04354 * drop) - 3.1669, 0, 100);
  // b: the analysis before the move, a: after; side: who moved; m: the move
  function grade(b, a, side, m, ply, book) {
    // the played move's own line from the same search, when it was one of the top lines (fairer than a second search)
    const u = uciOf(m), hit = b.lines && b.lines.find(q => q.u === u), acp = hit ? hit.cp : a.cp;
    const sg = side === 'w' ? 1 : -1, wb = winPct(sg * b.cp), wa = winPct(sg * acp), drop = Math.max(0, wb - wa); let k;
    const top = b.lines && b.lines[0] ? b.lines[0].cp : b.cp;
    if (book && !CHAOSY && drop < 12) k = 'book';
    else if ((b.best && u === b.best) || (hit && sg * (top - hit.cp) <= 8)) k = 'best';
    else if (drop < 2) k = 'excellent'; else if (drop < 5) k = 'good'; else if (drop < 10) k = 'inaccuracy'; else if (drop < 20) k = 'mistake'; else k = 'blunder';
    // near-equal positions: short searches are least sure there, so go one step easier
    const DOWN = { blunder: 'mistake', mistake: 'inaccuracy', inaccuracy: 'good' };
    if (DOWN[k] && wb > 35 && wb < 65 && wa > 30 && drop < 25) k = DOWN[k];
    // a checkmate is simply the best
    if (a.over && sg * a.cp > 0) return { k: 'best', drop: 0, acc: 100 };
    // a sacrifice that still keeps the edge: brilliant; the only good move in a tight spot: great
    if ((k === 'best' || k === 'excellent') && m.p[1] !== 'P' && wa >= 50 && wb < 97 && !m.x && hangs(m)) k = 'brilliant';
    else if (k === 'best' && b.second != null && wb - winPct(sg * b.second) >= 15 && wa >= 40) k = 'great';
    return { k, drop, acc: ['book', 'best', 'brilliant', 'great'].includes(k) ? 100 : accOf(drop) };
  }
  // does the piece that moved stand where the other side can take it for free?
  let hangPos = null, CHAOSY = false;
  function hangs(m) { const P = hangPos; if (!P) return false; return VAL[m.p[1]] >= 3 && attacked(P, m.t, P.side) && !attacked(P, m.t, other(P.side)); }
