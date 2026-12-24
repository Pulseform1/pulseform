  /* ---------- the game ---------- */
  // seats: 0 White, 1 Black, 2 Chaos. kind: 'me' (played on this device), 'bot', 'net' (someone online)
  const SEATC = ['#f4f1e8', '#2c2a33', '#c77dff'], SEATN = ['White', 'Black', 'Chaos'];
  const SV = () => K.save.cg || (K.save.cg = { wins: 0, played: 0, rate: false, mode: 'chaos', seats: [{ kind: 'me', lv: 1 }, { kind: 'bot', lv: 1 }, { kind: 'bot', lv: 1 }] });
  let screen = 'menu', G = null, T = 0, mx = -1, my = -1, btns = [], hover = null;
  function newGame(mode, seats, online, clk) {
    G = { scorch: [], cracks: [], trail: [], jolt: null, land: null, hold: 0, ifr: null, ghosts: [], fork: null, prom: null, wall: null, wave: null, punch: null, threat: null, evHist: [0], drop: null, snap: null, banner: null, mode, seats, online: !!online, P: fromFen(START), turn: 'w', n: 0, log: [], sel: -1, tool: null, shoveFrom: -1, anim: null, over: null, busy: false, wait: 0, ev: {}, last: null, promo: null, msg: '', msgT: 0, caps: { w: [], b: [] }, lastGrade: null, std: true, chk: null, mate: null, mateDone: null, cheer: null, turnaround: null, sweep: null, lead: 0, lastTurn: 'w', sac: null, sacPend: null };
    G.P.hist.push(posKey(G.P));
    setupRate(); G.pmv = null; G.slayer = null; G.qslay = null;
    G.clock = clockFor(clk != null ? clk : SV().clock); G.hype = 0; G.xpRes = null; applyTheme(); hypeLoad(); setTimeout(danceLoad, 2500);
    flip = seats[1].kind === 'me' && seats[0].kind !== 'me';
    screen = 'game'; FX.length = 0;
    if (RATE()) rateNow();
    K.chime(523, [0, 4, 7, 12]);
  }
  const seatOf = () => G.turn === 'c' ? 2 : G.turn === 'w' ? 0 : 1;
  const mine = s => G.seats[s].kind === 'me';
  // the host runs bots (offline, this device is always the host)
  const runsBots = () => !G.online || MP.isHost();
  function note(s) { G.msg = s; G.msgT = 3; }

  /* moves and chaos actions: the same code for everyone (online, each device plays them in the same order) */
  function doMove(m, remote) {
    if (G.over || G.turn === 'c') return;
    G.pmv = null; slayerMove(m);
    const P = G.P, before = clone(P), L = legal(P), san = sanOf(P, m, L), side = P.side;
    if (!remote && G.online) MP.send({ t: 'mv', u: uciOf(m), n: G.n, ck: G.clock ? G.clock[P.side] : undefined });
    if (G.clock) { G.clock[P.side] += G.clock.inc; G.clock.tick = 99; }
    G.n++;
    for (const c of G.cracks) c.a -= .1; G.cracks = G.cracks.filter(c => c.a > 0); if (G.mode !== 'chaos') { for (const c of G.scorch) if (!c.perm) c.a -= .1; G.scorch = G.scorch.filter(c => c.a > 0); }
    if (m.x || m.ep) { G.caps[side].push(m.x || other(side) + 'P'); }
    const ev = applyMove(P, m);
    G.anim = moveAnim(m, side, inCheck(P, P.side)); G.threat = null; G.prom = null;
    // a knight's fork dance keeps going to the music while that knight is still on its square
    { const F = G.fork, pc = F && P.b[F.sq];
      // and when it takes one of the pieces it forked, it carries on dancing on its new square for 6 more seconds
      if (F && F.music && m.f === F.sq && F.ts.includes(m.t) && P.b[m.t] === F.p) { F.sq = m.t; F.won = true; F.ts = []; setTimeout(() => moment(85, 'FORK CASHED IN', '#ff7ad9'), 0);
        // it came out ahead (took something bigger than itself, or can't be taken back): the champion's celebration, until the other side moves
        if (m.x && (VAL[m.x[1]] > VAL[F.p[1]] || risk(P, m.t, side) === 0)) { F.champ = { t: 0, trophy: m.x, v: VAL[m.x[1]], intro: false }; F.nb = 1e9; }
        else F.nb = Math.floor(Math.max(0, F.t) / F.bt) + Math.ceil((6 + G.anim.d) / F.bt); }
      else if (F && F.champ && side !== F.c) endChamp();
      else if (F && F.music && pc && pc === F.p) F.ts = F.ts.filter(q => P.b[q] && P.b[q][0] !== F.c); else { if (F && F.music) stopGood(); G.fork = null; } } sWhoosh(G.anim.d, .04);
    G.last = { f: m.f, t: m.t };
    earlyFork(m, side);
    const rec = { san, side, m, ply: G.log.length, before, grade: null };
    G.log.push(rec); openingCheck();
    { const cx0 = sx(m.t) + SQ / 2, cy0 = sy(m.t) + SQ / 2, dir = Math.sign(sx(m.t) - sx(m.f)) || 1, chk0 = inCheck(P, P.side) && legal(P).length; if (m.x && VAL[m.x[1]] >= 3) cine(cx0, cy0, VAL[m.x[1]] >= 5 ? 1 : .7, dir); else if (chk0) cine(cx0, cy0, .55, dir); else if (m.pr) cine(cx0, cy0, .8, dir); }
    if (m.x) { const v = VAL[m.x[1]]; if (v >= 9) moment(90, 'QUEENSLAYER', '#ff9a3a'); else if (v === 5) moment(45, 'ROOK DOWN', '#ff8a5a'); else if (v === 3) moment(22, 'PIECE DOWN', '#ffb08a'); }
    if (m.pr) moment(55, 'PROMOTION', '#ffd23f'); if (inCheck(P, P.side) && legal(P).length) moment(20, 'CHECK!', '#ff6a5a');
    // sounds and sparks
    const cx = sx(m.t) + SQ / 2, cy = sy(m.t) + SQ / 2;
    if (inCheck(P, P.side) && legal(P).length) hypeKick(.4); if ((m.x && VAL[m.x[1]] >= 5)) hypeKick(.6);
    checkTurnaround();
    if (isRookSac(P, m, side)) sacCheck(rec);
    G.chk = inCheck(P, P.side) && legal(P).length ? { sq: kingSq(P, P.side), from: checkers(P), t: 0, on: 0 } : null;
    if (ev.glued) { setTimeout(() => { say('STUCK!', cx, cy - 20, '#6ee06e', 22); burst(cx, cy, ['#6ee06e', '#3aa04a'], 20, 140); K.sfx(120, .3, 'sine', .1, -30); }, 220); }
    if (RATE()) gradeMove(rec);
    G.sel = -1;
    if (endCheck()) return;
    if (G.mode === 'chaos' && side === 'b') startChaos(); else G.turn = P.side;
    G.wait = 0;
  }
  function startChaos() {
    G.turn = 'c';
    for (const sc of G.scorch) if (!sc.perm) sc.a -= .25; G.scorch = G.scorch.filter(sc => sc.a > 0); for (const c of G.cracks) c.a -= .34; G.cracks = G.cracks.filter(c => c.a > 0);
    const ev = chaosTick(G.P);
    for (const bl of ev.blasts) {
      const x = sx(bl.sq) + SQ / 2, y = sy(bl.sq) + SQ / 2;
      if (bl.dud) { say('DUD!', x, y, '#a0a0a0', 26); K.sfx(200, .2, 'triangle', .06, -100); continue; }
      boom2(x, y, bl.sq); for (const q of blastOf(bl.sq)) G.scorch.push({ sq: q, a: 1, r: R() * TAU }); for (const [q, p] of bl.gone) { G.caps[p[0] === 'w' ? 'b' : 'w'].push(p); shatter(p, q); }
      if (bl.gone.length) say('+' + bl.gone.reduce((s, g2) => s + VAL[g2[1][1]], 0) + ' CHAOS', x, y - 40, '#c77dff', 24);
    }
    G.chaosBlasts = ev.blasts.length; if (ev.blasts.some(b2 => !b2.dud)) hypeKick(.5);
    { const show = () => { if (G && G.turn === 'c') banner('CHAOS TURN', PUR, mine(2) ? 'Pick a tool: bomb, glue, snare or shove' : G.seats[2].name + ' is up to something…'); }; if (ev.blasts.some(b2 => !b2.dud)) setTimeout(show, 1100); else show(); }
    if (endCheck()) return;
    G.wait = 0;
  }
  function doChaosAct(a, remote) {
    if (G.over || G.turn !== 'c') return;
    if (!remote && G.online) MP.send({ t: 'cx', a, n: G.n });
    G.n++;
    const ev = doChaos(G.P, a);
    const x = a.sq != null ? sx(a.sq) + SQ / 2 : 0, y = a.sq != null ? sy(a.sq) + SQ / 2 : 0;
    if (a.k === 'bomb') { G.drop = { sq: a.sq, t: 0 }; K.sfx(600, .35, 'sine', .06, -500); setTimeout(() => { if (!G) return; burst(x, y, ['#ff8a3a', '#ffd23f'], 14, 140); dust(x, y - 20, 'rgba(60,50,40,.5)'); K.sfx(120, .15, 'square', .1, -40); say('BOMB SET', x, y - 34, '#ff8a3a', 18); }, 350); }
    if (a.k === 'glue') { splat(x, y); K.sfx(150, .25, 'sine', .1, -40); }
    if (a.k === 'snare') { G.snap = { sq: a.sq, t: 0 }; K.sfx(900, .05, 'square', .08); K.sfx(600, .08, 'square', .06, 0, .05); sparkle(x, y, '#ffd23f', 14); }
    if (a.k === 'shove') { G.anim = { p: G.P.b[a.to], f: a.sq, t: a.to, k: 0 }; K.noise(.15, .12, 1200); say('SHOVE!', sx(a.to) + SQ / 2, sy(a.to), '#5fd0ff', 20); for (let i = 0; i < 12; i++) fx({ k: 'spark', x: sx(a.sq) + SQ / 2 + (R() - .5) * 40, y: sy(a.sq) + SQ / 2 + (R() - .5) * 40, vx: (sx(a.to) - sx(a.sq)) * 6, vy: (sy(a.to) - sy(a.sq)) * 6, life: .3, c: '#5fd0ff' }); if (ev.glued) say('STUCK!', sx(a.to) + SQ / 2, sy(a.to) + 20, '#6ee06e', 20); }
    if (a.k === 'pass') say('Chaos waits…', BX + SQ * 4, BY + SQ * 4, '#c77dff', 22);
    G.log.push({ san: a.k === 'pass' ? '—' : TOOLS[a.k].n + (a.sq != null ? ' ' + sqName(a.k === 'shove' ? a.to : a.sq) : ''), side: 'c', chaos: a.k });
    G.tool = null; G.shoveFrom = -1;
    G.turn = 'w';
    if (RATE()) rateNow();
    endCheck(); G.wait = 0;
  }
  // is it over? mate, a draw, or Chaos's 40 points
  function endCheck() {
    const P = G.P;
    if (G.mode === 'chaos' && P.cx.score >= CHAOS_WIN) return finish('c', 'Chaos scored ' + CHAOS_WIN + ' points');
    if (G.turn === 'c') return false;
    const st = status(P);
    if (!st) return false;
    if (st === 'mate') return finish(other(P.side), 'Checkmate');
    const why = { stalemate: 'Stalemate', '50': '50 moves without a capture', material: 'Not enough pieces to mate', repeat: 'The same position three times' }[st];
    return finish(G.mode === 'chaos' ? 'c' : 'draw', why);
  }
  function finish(win, why) {
    // a replayed checkmate: the animation, none of the scoring
    if (G.reel) { G.over = { win, why, t: 0 }; G.turn = 'x'; if (why === 'Checkmate') { const lose = other(win), P = G.P; G.mate = { sq: kingSq(P, lose), p: lose + 'K', from: checkers(P), t: 0, ev: 0 }; G.chk = null; hypeKick(1.1); } return true; }
    if (why === 'Checkmate') moment(120, 'CHECKMATE', '#ffd23f');
    G.over = { win, why, t: 0 }; G.turn = 'x'; if (G.fork && G.fork.music) stopGood(); G.fork = null;
    if (why === 'Checkmate') { const lose = other(win), P = G.P; G.mate = { sq: kingSq(P, lose), p: lose + 'K', from: checkers(P), t: 0, ev: 0 }; G.chk = null; }
    G.pend = [why === 'Checkmate' ? 'CHECKMATE' : win === 'c' ? 'CHAOS WINS' : win === 'draw' ? 'DRAW' : 'GAME OVER', win === 'c' ? PUR : why === 'Checkmate' ? '#ffd23f' : INK];
    const s = SV(); s.played++;
    const myWin = (win === 'w' && mine(0)) || (win === 'b' && mine(1)) || (win === 'c' && G.mode === 'chaos' && mine(2));
    const humanLost = !myWin && win !== 'draw' && [0, 1, 2].some(i => G.seats[i] && mine(i));
    if (myWin) { s.wins++; K.score = s.wins; setTimeout(() => { if (G) { victoryFx(); fanfare(); } }, G.mate ? 1900 : 0); }
    else if (humanLost) setTimeout(() => { if (G) sadTrombone(); }, G.mate ? 2200 : 300);
    else K.sfx(160, .6, 'triangle', .08, -60);
    G.xpRes = awardXP(win); if (why === 'Checkmate') hypeKick(1.1);
    K.persist();
    try { if (myWin && window.parent !== window) window.parent.postMessage({ pbx: 'score', score: s.wins }, location.origin); } catch (e) {}
    return true;
  }

  /* the ratings: every position is analysed as it comes up; a move is graded once both sides of it are known */
  const EV = {};
  function evKey(P) { return toFen(P).split(' ').slice(0, 4).join(' ') + '|' + P.traps.map(t => t.k[0] + t.sq).join(',') + '|' + Object.keys(P.stuck).join(','); }
  function evalOf(P) { const k = evKey(P); if (!EV[k]) EV[k] = analyse(P, { depth: 10, time: 1600, multi: 3, legalOnly: true }).then(r => (EV[k].v = r, r)); return EV[k]; }
  // the played move's score, searched from the position before it (only that move)
  const MV = {};
  function moveEval(P, u) { const k = evKey(P) + u; if (!MV[k]) MV[k] = analyse(P, { depth: 10, time: 1600, moves: [u] }); return MV[k]; }
  // book: the game started from the normal position, and every move so far follows a known opening line
  function bookMove(rec) { if (rec.ply > 15 || !G.std) return false; const L = G.log.slice(0, rec.ply + 1); if (L.some(r => !r.m)) return false; return inBook(L.slice(0, rec.ply).map(r => uciOf(r.m)), uciOf(rec.m)); }
  function rateNow() { if (!G || G.over) return; const P = clone(G.P); evalOf(P).then(r => { if (G && toFen(G.P) === toFen(P)) G.evNow = r; }); }
  async function gradeMove(rec) {
    const after = clone(G.P), b = await evalOf(rec.before), u = uciOf(rec.m), inTop = b.lines && b.lines.some(q => q.u === u);
    // not one of the engine's top lines: score it from the same position with the same search, so the two numbers compare fairly
    const a = inTop ? await evalOf(after) : await moveEval(rec.before, u); evalOf(after).then(r => { if (G && G.log[G.log.length - 1] === rec) G.evNow = r; });
    if (!G || !G.log.includes(rec)) return;
    CHAOSY = rec.before.traps.length > 0 || rec.before.cx.score > 0; hangPos = after; rec.grade = grade(b, a, rec.side, rec.m, rec.ply, bookMove(rec)); hangPos = null;
    rec.best = b.best && b.best !== uciOf(rec.m) && rec.grade.k !== 'book' ? b.best : null;
    if (rec.best) { const m2 = legal(rec.before).find(o => uciOf(o) === rec.best); rec.bestSan = m2 ? sanOf(rec.before, m2) : rec.best; }
    { G.streak = G.streak || {}; const good = ['brilliant', 'great', 'best', 'excellent', 'book'].includes(rec.grade.k); G.streak[rec.side] = good ? (G.streak[rec.side] || 0) + 1 : 0; if (G.streak[rec.side] === 3) say('ON FIRE!', sx(rec.m.t) + SQ / 2, sy(rec.m.t) - 30, '#ff8a3a', 26); }
    G.lastGrade = { rec, t: 0 }; G.evNow = a;
    if (rec.grade.k === 'brilliant') moment(95, 'BRILLIANT!', '#26c2a3', rec); else if (rec.grade.k === 'great') moment(70, 'GREAT MOVE', '#5c8bb0', rec);
    const gx = sx(rec.m.t) + SQ / 2, gy = sy(rec.m.t) + SQ / 2;
    if (['blunder', 'mistake'].includes(rec.grade.k)) { K.sfx(140, .2, 'sawtooth', .05, -30); if (rec.grade.k === 'blunder') { K.shake(4); sparkle(gx, gy, '#ca3431', 16); G.cracks.push({ sq: rec.m.t, a: 1, r: R() * TAU }); } }
    if (['brilliant', 'great', 'best'].includes(rec.grade.k)) { if (rec.grade.k !== 'best' && G.log[G.log.length - 1] === rec) hypeKick(1); sparkle(gx, gy, CLS[rec.grade.k].c, rec.grade.k === 'best' ? 10 : 26); if (rec.grade.k === 'brilliant' || rec.grade.k === 'great') rays(gx, gy, CLS[rec.grade.k].c); }
    G.evHist.push(a.cp);
  }
  function accuracy(side) { const L = G.log.filter(r => r.side === side && r.grade); if (!L.length) return null; return Math.round(L.reduce((s, r) => s + r.grade.acc, 0) / L.length); }
  function toggleRate() { if (G && !G.rateOK) { note(G.rateAsk && G.rateAsk.state === 'wait' ? 'Waiting for your opponent to allow move ratings.' : 'Move ratings need your opponent to agree before the match.'); return; } const s = SV(); s.rate = !s.rate; K.persist(); if (s.rate && G) { rateNow(); for (const r of G.log) if (r.m && !r.grade) gradeMoveOld(r); } }
  // grade moves played while ratings were off (from the positions kept with them)
  async function gradeMoveOld(rec) { const i = G.log.indexOf(rec), next = G.log.slice(i + 1).find(r => r.before); const after = next ? next.before : clone(G.P); const b = await evalOf(rec.before), a = await evalOf(after); if (!G || !G.log.includes(rec)) return; CHAOSY = rec.before.traps.length > 0 || rec.before.cx.score > 0; hangPos = after; rec.grade = grade(b, a, rec.side, rec.m, rec.ply, bookMove(rec)); hangPos = null; }

  /* whoever's turn it is: bots think (on the host), people click */
  function think(dt) {
    if (!G || G.over || G.anim || G.busy || G.sac || G.sacPend) return;
    const s = seatOf(), seat = G.seats[s]; G.wait += dt;
    if (seat.kind !== 'bot' || !runsBots() || G.wait < .5) return;
    // let a knight's fork dance land before the bot answers
    if (G.fork && G.fork.music && (G.fork.t < G.fork.bt * 4 || (G.fork.champ && G.fork.champ.t < 3.5))) return;
    G.busy = true;
    const P = clone(G.P), n = G.n, g0 = G;
    if (G.turn === 'c') { setTimeout(() => { g0.busy = false; if (G !== g0 || G.n !== n || G.turn !== 'c') return; doChaosAct(chaosBot(G.P, seat.lv)); }, 700); return; }
    chessBot(P, seat.lv).then(m => { g0.busy = false; if (G !== g0 || G.n !== n || G.over || !m) return; const mv = legal(G.P).find(o => uciOf(o) === uciOf(m)); if (mv) doMove(mv); });
  }
  // a click on the board
  function boardClick(s) {
    if (!G || G.over || s < 0 || G.sac || G.reel || rateModal()) return;
    if (G.pmv) { G.pmv = null; }
    const st = seatOf(); if (!mine(st)) return;
    const P = G.P;
    if (G.turn === 'c') {
      if (!G.tool) return;
      if (G.tool === 'shove') {
        const T2 = chaosTargets(P, 'shove');
        if (G.shoveFrom >= 0) { const a = T2.find(o => o.sq === G.shoveFrom && o.to === s); if (a) return doChaosAct(a); }
        G.shoveFrom = T2.some(o => o.sq === s) ? s : -1; return;
      }
      const T2 = chaosTargets(P, G.tool).map(x => x.sq != null ? x.sq : x); if (T2.includes(s)) doChaosAct({ k: G.tool, sq: s }); return;
    }
    const L = legal(P);
    if (G.sel >= 0) {
      const ms = L.filter(m => m.f === G.sel && m.t === s);
      if (ms.length > 1) { G.promo = { f: G.sel, t: s }; return; }
      if (ms.length === 1) return tryMove(ms[0]);
    }
    G.sel = P.b[s] && P.b[s][0] === P.side ? s : -1;
    if (G.sel >= 0 && P.stuck[s]) { note('That piece is glued for ' + P.stuck[s] + ' more turn' + (P.stuck[s] > 1 ? 's' : '') + '!'); G.sel = -1; }
    if (G.sel >= 0) sClick();
  }
