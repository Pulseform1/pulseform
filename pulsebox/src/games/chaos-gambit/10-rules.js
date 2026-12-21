  /* ---------- the rules ---------- */
  // Squares 0..63, a8 = 0, h8 = 7, a1 = 56, h1 = 63 (row 0 is the top as White sees it). A piece is a 2-letter string:
  // colour ('w'/'b') and kind ('P','N','B','R','Q','K').
  // The chaos layer sits on top of normal chess:
  //   traps: [{ k: 'bomb' | 'glue' | 'snare', sq, t }]   bomb: chaos turns left until it blows; snare: rounds left
  //   stuck: { sq: turns }   a piece held by glue can't move for that many of its own turns (it still attacks)
  // A snare square is a wall: nothing may move onto it or through it, and it blocks lines of attack too.
  const CHAOS_WIN = 40, FILES = 'abcdefgh', VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
  const rowOf = s => s >> 3, colOf = s => s & 7, sqName = s => FILES[colOf(s)] + (8 - rowOf(s)), sqOf = n => (8 - +n[1]) * 8 + FILES.indexOf(n[0]);
  const other = c => c === 'w' ? 'b' : 'w';
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  function fromFen(fen) {
    const [pl, side, cas, ep, hm, fm] = fen.split(' '), b = Array(64).fill(null); let s = 0;
    for (const ch of pl) { if (ch === '/') continue; if (/\d/.test(ch)) { s += +ch; continue; } b[s++] = (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase(); }
    return { b, side, cas: cas === '-' ? '' : cas, ep: ep === '-' ? -1 : sqOf(ep), hm: +hm || 0, fm: +fm || 1, traps: [], stuck: {}, hist: [], cx: { score: 0, cd: { bomb: 0, glue: 0, snare: 0, shove: 0 } }, round: 1 };
  }
  // the position as standard chess sees it (the traps are not part of it)
  function toFen(P) {
    let s = '';
    for (let r = 0; r < 8; r++) { let e = 0; for (let c = 0; c < 8; c++) { const p = P.b[r * 8 + c]; if (!p) { e++; continue; } if (e) { s += e; e = 0; } s += p[0] === 'w' ? p[1] : p[1].toLowerCase(); } if (e) s += e; if (r < 7) s += '/'; }
    return s + ' ' + P.side + ' ' + (P.cas || '-') + ' ' + (P.ep >= 0 ? sqName(P.ep) : '-') + ' ' + P.hm + ' ' + P.fm;
  }
  const clone = P => ({ b: P.b.slice(), side: P.side, cas: P.cas, ep: P.ep, hm: P.hm, fm: P.fm, traps: P.traps.map(t => Object.assign({}, t)), stuck: Object.assign({}, P.stuck), hist: P.hist.slice(), cx: { score: P.cx.score, cd: Object.assign({}, P.cx.cd) }, round: P.round });
  const snareAt = (P, s) => P.traps.some(t => t.k === 'snare' && t.sq === s);
  const trapAt = (P, s) => P.traps.find(t => t.sq === s);
  const kingSq = (P, c) => P.b.indexOf(c + 'K');
  const DN = [[-1, -2], [1, -2], [-2, -1], [2, -1], [-2, 1], [2, 1], [-1, 2], [1, 2]], DK = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
  const DB = [[-1, -1], [1, -1], [-1, 1], [1, 1]], DR = [[0, -1], [-1, 0], [1, 0], [0, 1]];
  const at = (c, r) => c >= 0 && c < 8 && r >= 0 && r < 8 ? r * 8 + c : -1;
  // is square s attacked by colour by? (snares block lines)
  function attacked(P, s, by) {
    const c0 = colOf(s), r0 = rowOf(s), b = P.b;
    const pr = by === 'w' ? r0 + 1 : r0 - 1; for (const dc of [-1, 1]) { const q = at(c0 + dc, pr); if (q >= 0 && b[q] === by + 'P') return true; }
    for (const [dc, dr] of DN) { const q = at(c0 + dc, r0 + dr); if (q >= 0 && b[q] === by + 'N') return true; }
    for (const [dc, dr] of DK) { const q = at(c0 + dc, r0 + dr); if (q >= 0 && b[q] === by + 'K') return true; }
    for (const [D, kinds] of [[DB, 'BQ'], [DR, 'RQ']]) for (const [dc, dr] of D) { let c = c0 + dc, r = r0 + dr; while (c >= 0 && c < 8 && r >= 0 && r < 8) { const q = r * 8 + c; if (snareAt(P, q)) break; const p = b[q]; if (p) { if (p[0] === by && kinds.includes(p[1])) return true; break; } c += dc; r += dr; } }
    return false;
  }
  const inCheck = (P, c) => { const k = kingSq(P, c); return k >= 0 && attacked(P, k, other(c)); };
  // every move the side to move could make, before checking king safety. A move: { f, t, p (piece), x (captured), pr, ep, cs }
  function pseudo(P) {
    const out = [], b = P.b, me = P.side, add = (f, t, o) => out.push(Object.assign({ f, t, p: b[f], x: b[t] }, o));
    const land = q => q >= 0 && !snareAt(P, q) && (!b[q] || b[q][0] !== me);
    for (let f = 0; f < 64; f++) {
      const p = b[f]; if (!p || p[0] !== me || P.stuck[f]) continue;
      const c0 = colOf(f), r0 = rowOf(f), k = p[1];
      if (k === 'P') {
        const dir = me === 'w' ? -1 : 1, last = me === 'w' ? 0 : 7, home = me === 'w' ? 6 : 1, one = at(c0, r0 + dir);
        const push = (t, o) => { if (rowOf(t) === last) for (const pr of 'QRBN') add(f, t, Object.assign({ pr }, o)); else add(f, t, o); };
        if (one >= 0 && !b[one] && !snareAt(P, one)) { push(one); const two = at(c0, r0 + dir * 2); if (r0 === home && !b[two] && !snareAt(P, two)) add(f, two, { dbl: 1 }); }
        for (const dc of [-1, 1]) { const q = at(c0 + dc, r0 + dir); if (q < 0 || snareAt(P, q)) continue; if (b[q] && b[q][0] !== me) push(q); else if (q === P.ep && !b[q]) add(f, q, { ep: 1, x: other(me) + 'P' }); }
      } else if (k === 'N' || k === 'K') {
        for (const [dc, dr] of k === 'N' ? DN : DK) { const q = at(c0 + dc, r0 + dr); if (land(q)) add(f, q); }
        if (k === 'K') {
          const rank = me === 'w' ? 7 : 0, ks = me === 'w' ? 'K' : 'k', qs = me === 'w' ? 'Q' : 'q', e = rank * 8;
          if (f === e + 4 && !inCheck(P, me)) {
            const free = s => !b[s] && !snareAt(P, s), safe = s => !attacked(P, s, other(me));
            if (P.cas.includes(ks) && b[e + 7] === me + 'R' && !P.stuck[e + 7] && free(e + 5) && free(e + 6) && safe(e + 5) && safe(e + 6)) add(f, e + 6, { cs: 'k' });
            if (P.cas.includes(qs) && b[e] === me + 'R' && !P.stuck[e] && free(e + 1) && free(e + 2) && free(e + 3) && safe(e + 3) && safe(e + 2)) add(f, e + 2, { cs: 'q' });
          }
        }
      } else {
        const D = k === 'B' ? DB : k === 'R' ? DR : DB.concat(DR);
        for (const [dc, dr] of D) { let c = c0 + dc, r = r0 + dr; while (c >= 0 && c < 8 && r >= 0 && r < 8) { const q = r * 8 + c; if (snareAt(P, q)) break; if (b[q]) { if (b[q][0] !== me) add(f, q); break; } add(f, q); c += dc; r += dr; } }
      }
    }
    return out;
  }
  // play a move on the board only (no chaos side effects): used for legality and by the engines
  function playRaw(P, m) {
    const b = P.b, me = P.side;
    b[m.t] = m.pr ? me + m.pr : b[m.f]; b[m.f] = null;
    if (m.ep) b[m.t + (me === 'w' ? 8 : -8)] = null;
    if (m.cs) { const e = rowOf(m.f) * 8; if (m.cs === 'k') { b[e + 5] = b[e + 7]; b[e + 7] = null; } else { b[e + 3] = b[e]; b[e] = null; } }
  }
  function legal(P) { return pseudo(P).filter(m => { const Q = { b: P.b.slice(), side: P.side, traps: P.traps }; playRaw(Q, m); return !inCheck(Q, P.side); }); }
  const uciOf = m => sqName(m.f) + sqName(m.t) + (m.pr ? m.pr.toLowerCase() : '');
  // the move in chess notation (Nf3, exd5, O-O, e8=Q+ ...)
  function sanOf(P, m, L) {
    let s;
    if (m.cs) s = m.cs === 'k' ? 'O-O' : 'O-O-O';
    else { const k = m.p[1], cap = m.x || m.ep;
      if (k === 'P') s = (cap ? FILES[colOf(m.f)] + 'x' : '') + sqName(m.t) + (m.pr ? '=' + m.pr : '');
      else { const amb = (L || legal(P)).filter(o => o.p === m.p && o.t === m.t && o.f !== m.f); let d = ''; if (amb.length) { if (!amb.some(o => colOf(o.f) === colOf(m.f))) d = FILES[colOf(m.f)]; else if (!amb.some(o => rowOf(o.f) === rowOf(m.f))) d = String(8 - rowOf(m.f)); else d = sqName(m.f); } s = k + d + (cap ? 'x' : '') + sqName(m.t); } }
    const Q = clone(P); applyMove(Q, m); const n = legal(Q).length;
    return s + (inCheck(Q, Q.side) ? (n ? '+' : '#') : '');
  }
  // play a move for real: castling rights, en passant, glue, the clock, whose turn
  function applyMove(P, m) {
    const me = P.side, b = P.b, ev = { glued: false };
    const moving = b[m.f];
    // a glued piece leaves the list when it is captured; one that moves carries nothing (it couldn't move)
    if (m.x || m.ep) delete P.stuck[m.ep ? m.t + (me === 'w' ? 8 : -8) : m.t];
    playRaw(P, m);
    if (m.cs) { const e = rowOf(m.f) * 8; if (m.cs === 'k' && P.stuck[e + 7]) { P.stuck[e + 5] = P.stuck[e + 7]; delete P.stuck[e + 7]; } }
    // castling rights go when a king or rook moves or a rook is taken
    const kill = s => { const map = { 56: 'Q', 63: 'K', 0: 'q', 7: 'k' }; if (map[s]) P.cas = P.cas.replace(map[s], ''); };
    if (moving[1] === 'K') P.cas = P.cas.replace(me === 'w' ? /[KQ]/g : /[kq]/g, '');
    kill(m.f); kill(m.t);
    P.ep = m.dbl ? (m.f + m.t) / 2 : -1;
    P.hm = moving[1] === 'P' || m.x || m.ep ? 0 : P.hm + 1;
    // glue: a piece (not a king) that lands on glue is held for 2 of its own turns, and the glue is used up
    const g = P.traps.findIndex(t => t.k === 'glue' && t.sq === m.t);
    if (g >= 0 && b[m.t][1] !== 'K') { P.stuck[m.t] = 3; P.traps.splice(g, 1); ev.glued = true; P.cx.score += 2; }
    // a turn passes for this side's glued pieces
    for (const s in P.stuck) if (b[s] && b[s][0] === me) { if (--P.stuck[s] <= 0) delete P.stuck[s]; } else if (!b[s]) delete P.stuck[s];
    if (me === 'b') P.fm++;
    P.side = other(me);
    P.hist.push(posKey(P));
    return ev;
  }
  const posKey = P => toFen(P).split(' ').slice(0, 4).join(' ');
  // the game is over? 'mate' (the side to move lost), 'stalemate', '50', 'material', 'repeat', or null
  function status(P) {
    const L = legal(P);
    if (!L.length) return inCheck(P, P.side) ? 'mate' : 'stalemate';
    if (P.hm >= 100) return '50';
    const left = P.b.filter(p => p && p[1] !== 'K'); if (!left.length || (left.length === 1 && 'NB'.includes(left[0][1]))) return 'material';
    const k = posKey(P); if (P.hist.filter(h => h === k).length >= 3) return 'repeat';
    return null;
  }

  /* ---------- the chaos tools ---------- */
  // Chaos acts after Black's move (so White is the side to move). Every tool has a cooldown in rounds.
  //   bomb: on an empty square, blows up when its fuse runs out (2 chaos turns), taking every piece but a king on that
  //         square and the four next to it. Only one bomb at a time.
  //   glue: on an empty square; up to 2 on the board.     snare: on an empty square; a wall for 3 rounds.
  //   shove: push any piece but a king one square into an empty square (pawns never onto the first or last rank).
  // Nothing chaos does may leave Black (the side that just moved) in check, so the position stays legal chess.
  const TOOLS = {
    bomb: { n: 'Bomb', d: 'Blows up in 2 turns: a + shape of squares. Kings survive.', cd: 4, col: '#ff8a3a' },
    glue: { n: 'Glue', d: 'The next piece to land here is stuck for 2 turns.', cd: 1, col: '#6ee06e' },
    snare: { n: 'Snare', d: 'A wall on one square for 3 rounds. Blocks moves and attacks.', cd: 2, col: '#ffd23f' },
    shove: { n: 'Shove', d: 'Push a piece (not a king) one square.', cd: 2, col: '#5fd0ff' },
  };
  const blastOf = s => [s, at(colOf(s) - 1, rowOf(s)), at(colOf(s) + 1, rowOf(s)), at(colOf(s), rowOf(s) - 1), at(colOf(s), rowOf(s) + 1)].filter(q => q >= 0);
  // the squares a tool may be used on (for shove: { from: [to...] })
  function chaosTargets(P, k) {
    if (P.cx.cd[k] > 0) return [];
    const empty = []; for (let s = 0; s < 64; s++) if (!P.b[s] && !trapAt(P, s) && s !== P.ep) empty.push(s);
    if (k === 'bomb') return P.traps.some(t => t.k === 'bomb') ? [] : empty;
    if (k === 'glue') return P.traps.filter(t => t.k === 'glue').length >= 2 ? [] : empty;
    if (k === 'snare') return empty.filter(s => chaosOk(P, { k: 'snare', sq: s }));
    if (k === 'shove') { const out = []; for (let s = 0; s < 64; s++) { const p = P.b[s]; if (!p || p[1] === 'K') continue; for (const [dc, dr] of DR) { const q = at(colOf(s) + dc, rowOf(s) + dr); if (q < 0 || P.b[q] || trapAt(P, q)) continue; if (p[1] === 'P' && (rowOf(q) === 0 || rowOf(q) === 7)) continue; const a = { k: 'shove', sq: s, to: q }; if (chaosOk(P, a)) out.push(a); } } return out; }
    return [];
  }
  // would this action leave the side that just moved in check?
  function chaosOk(P, a) { const Q = clone(P); doChaos(Q, a, true); return !inCheck(Q, other(Q.side)); }
  // do a chaos action (dry: just change the board, no score or cooldown)
  function doChaos(P, a, dry) {
    const ev = {};
    if (a.k === 'bomb') P.traps.push({ k: 'bomb', sq: a.sq, t: 2 });
    if (a.k === 'glue') P.traps.push({ k: 'glue', sq: a.sq });
    if (a.k === 'snare') P.traps.push({ k: 'snare', sq: a.sq, t: 3 });
    if (a.k === 'shove') { P.b[a.to] = P.b[a.sq]; P.b[a.sq] = null; if (P.stuck[a.sq]) { P.stuck[a.to] = P.stuck[a.sq]; delete P.stuck[a.sq]; } fixRights(P); const g = P.traps.findIndex(t => t.k === 'glue' && t.sq === a.to); if (g >= 0 && P.b[a.to][1] !== 'K') { P.stuck[a.to] = 2; P.traps.splice(g, 1); ev.glued = true; } }
    if (!dry && a.k !== 'pass') { P.cx.cd[a.k] = TOOLS[a.k].cd + 1; if (a.k === 'shove') P.cx.score += 1; if (ev.glued) P.cx.score += 2; }
    return ev;
  }
  // a king or rook that was moved or blown up can't castle any more; a pawn shoved away kills en passant
  function fixRights(P) {
    const need = { K: [60, 63, 'wK', 'wR'], Q: [60, 56, 'wK', 'wR'], k: [4, 7, 'bK', 'bR'], q: [4, 0, 'bK', 'bR'] };
    P.cas = [...P.cas].filter(ch => { const [ks, rs, kp, rp] = need[ch]; return P.b[ks] === kp && P.b[rs] === rp; }).join('');
    if (P.ep >= 0) { const pawn = P.ep + (P.side === 'w' ? 8 : -8); if (P.b[pawn] !== other(P.side) + 'P' || P.b[P.ep]) P.ep = -1; }
  }
  // the start of a chaos turn: fuses burn, bombs go off, snares wear out, cooldowns tick. Returns what blew up.
  function chaosTick(P) {
    const ev = { blasts: [] };
    for (const k in P.cx.cd) if (P.cx.cd[k] > 0) P.cx.cd[k]--;
    for (const t of P.traps.slice()) {
      if (t.k === 'snare' && --t.t <= 0) P.traps.splice(P.traps.indexOf(t), 1);
      if (t.k === 'bomb' && --t.t <= 0) {
        P.traps.splice(P.traps.indexOf(t), 1);
        const Q = clone(P), gone = []; for (const q of blastOf(t.sq)) { const p = Q.b[q]; if (p && p[1] !== 'K') { gone.push([q, p]); Q.b[q] = null; delete Q.stuck[q]; } Q.traps = Q.traps.filter(o => o.sq !== q); }
        fixRights(Q);
        // a blast that would leave Black in check (or both kings) is a dud
        if (inCheck(Q, other(Q.side))) { ev.blasts.push({ sq: t.sq, dud: true, gone: [] }); continue; }
        P.b = Q.b; P.stuck = Q.stuck; P.traps = Q.traps; P.cas = Q.cas; P.ep = Q.ep;
        for (const [, p] of gone) P.cx.score += VAL[p[1]];
        if (gone.length) P.hm = 0;
        ev.blasts.push({ sq: t.sq, gone });
      }
    }
    P.round++;
    return ev;
  }
