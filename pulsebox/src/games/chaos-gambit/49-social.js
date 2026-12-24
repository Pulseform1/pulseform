  /* ---------- move ratings need everyone's OK, and moves can wait for a confirm ---------- */
  // ratings show only when the setting is on AND every other human in the match agreed before it started
  const RATE = () => !!(G && SV().rate && G.rateOK);
  function setupRate() {
    const net = G.seats.filter(o => o && o.kind === 'net').length, loc = G.seats.filter(o => o && o.kind === 'me').length;
    G.rateNeed = net; G.rateYes = 0; G.rateAsk = null; G.rateIn = null;
    if (!net && loc < 2) { G.rateOK = true; return; }
    G.rateOK = false; if (!SV().rate) return;
    if (net) { G.rateAsk = { state: 'wait' }; const g0 = G;
      // asked again until it is answered or play begins: the other side may still be loading
      const ask = () => { if (G !== g0 || !g0.rateAsk || g0.rateAsk.state !== 'wait' || g0.log.length) return; MP.send({ t: 'rateReq' }); setTimeout(ask, 2000); }; setTimeout(ask, 400); }
    else G.rateAsk = { state: 'local' };
  }
  function rateMsg(m) {
    if (m.t === 'rateReq') { if (G.over) return true; const said = G.rateSaid && G.rateSaid[m.from]; if (said != null) MP.send({ t: 'rateAns', ok: said, for: m.from }); else if (!G.log.length) G.rateIn = { from: m.from }; else MP.send({ t: 'rateAns', ok: false, for: m.from }); return true; }
    if (m.t === 'rateAns') { if (m.for !== MP.id || !G.rateAsk) return true; if (m.ok) { (G.rateBy || (G.rateBy = {}))[m.from] = 1; G.rateYes = Object.keys(G.rateBy).length; if (G.rateYes >= G.rateNeed && !G.rateOK) { G.rateOK = true; MP.send({ t: 'rateOn' }); G.rateAsk = null; note('Your opponent agreed: move ratings are on.'); rateNow(); } } else { G.rateAsk = { state: 'no' }; note('Your opponent said no to move ratings.'); } return true; }
    // everyone agreed: whoever said yes gets them too, not only the one who asked
    if (m.t === 'rateOn') { if (!G.rateOK) { G.rateOK = true; G.rateAsk = null; note(SV().rate ? 'Move ratings are on.' : 'Move ratings are allowed: turn them on with the Ratings button.'); if (RATE()) rateNow(); } return true; }
    return false;
  }
  function rateAgree(ok) {
    if (G.rateIn) { (G.rateSaid || (G.rateSaid = {}))[G.rateIn.from] = ok; MP.send({ t: 'rateAns', ok, for: G.rateIn.from }); G.rateIn = null; K.sfx(ok ? 660 : 220, .06, 'triangle', .05); return; }
    if (G.rateAsk && G.rateAsk.state === 'local') { G.rateAsk = ok ? null : { state: 'no' }; if (ok) { G.rateOK = true; rateNow(); } }
  }
  const rateModal = () => G && !G.over && (G.rateIn || (G.rateAsk && G.rateAsk.state === 'local'));
  function drawRateModal(g) {
    if (!rateModal()) return; const x = BX + 64, y = BY + SQ * 2.5, w = SQ * 8 - 128, h = 190;
    g.fillStyle = 'rgba(10,8,14,.55)'; g.fillRect(BX, BY, SQ * 8, SQ * 8); btns.push({ x: BX, y: BY, w: SQ * 8, h: SQ * 8, fn: () => {} });
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 24; card(g, x, y, w, h, { fill: PAN }); g.restore(); rr(g, x, y, w, 6, 3); g.fillStyle = '#26c2a3'; g.fill();
    icon(g, 'coach', x + 24, y + 24, 30, '#5ff0c8');
    txt(g, G.rateIn ? 'Your opponent wants move ratings' : 'Move ratings are on', x + 66, y + 40, HF(21), INK);
    txt(g, G.rateIn ? 'Live grades and an eval bar for the whole match. Allow it?' : 'Does your opponent agree to grades and an eval bar?', x + 24, y + 82, BF(16), MUT);
    button(g, G.rateIn ? 'Allow' : 'Agree', x + 24, y + 116, (w - 72) / 2, 50, () => rateAgree(true), { size: 19 });
    button(g, 'No thanks', x + 48 + (w - 72) / 2, y + 116, (w - 72) / 2, 50, () => rateAgree(false), { col: PAN3, size: 19 });
  }

  // confirm moves: the move waits on the board with a tick and a cross
  function tryMove(m) { if (SV().confirm && !(G.online && !mine(seatOf()))) { G.pmv = m; G.sel = -1; K.sfx(520, .03, 'triangle', .04); return; } doMove(m); }
  function drawPend(g) {
    const m = G.pmv; if (!m || G.over || G.anim) { if (G.pmv && (G.over || G.turn === 'c')) G.pmv = null; return; } const x = sx(m.t), y = sy(m.t), side = G.P.side;
    g.fillStyle = 'rgba(255,214,90,.35)'; g.fillRect(sx(m.f), sy(m.f), SQ, SQ); g.fillStyle = 'rgba(255,214,90,.5)'; g.fillRect(x, y, SQ, SQ);
    drawPiece(g, m.pr ? side + m.pr : m.p, x, y, 1, .65);
    const by = y < BY + SQ ? y + SQ + 6 : y - 46, bx = Math.min(Math.max(x + SQ / 2 - 50, BX + 4), BX + SQ * 8 - 104);
    // a click anywhere else on the board takes the move back
    btns.push({ x: BX, y: BY, w: SQ * 8, h: SQ * 8, fn: () => { G.pmv = null; } });
    const b2 = (x2, ok) => { const hv = mx >= x2 && mx <= x2 + 46 && my >= by && my <= by + 40; rr(g, x2, by, 46, 40, 10); g.fillStyle = ok ? (hv ? '#95c760' : '#81b64c') : (hv ? '#d65a52' : '#b8433c'); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); if (ok) { g.moveTo(x2 + 13, by + 21); g.lineTo(x2 + 21, by + 29); g.lineTo(x2 + 34, by + 12); } else { g.moveTo(x2 + 15, by + 12); g.lineTo(x2 + 31, by + 28); g.moveTo(x2 + 31, by + 12); g.lineTo(x2 + 15, by + 28); } g.stroke();
      btns.push({ x: x2, y: by, w: 46, h: 40, fn: () => { const p2 = G.pmv; G.pmv = null; if (ok && p2 && legal(G.P).some(o => uciOf(o) === uciOf(p2))) doMove(p2); } }); };
    b2(bx, true); b2(bx + 54, false);
  }

  /* ---------- the queenslayer: whoever takes a queen gets a moment, and a mark that stays with it ---------- */
  function queenSlay(A, q) {
    const x = sx(A.t) + SQ / 2, y = sy(A.t) + SQ / 2;
    G.scorch.push({ sq: q, a: 1, r: R() * TAU, perm: true }); G.cracks.push({ sq: q, a: 1, r: R() * TAU });
    G.qslay = { sq: A.t, t: 0 }; G.slayer = { sq: A.t, p: null };
    say('QUEENSLAYER!', x, y - 60, '#ff9a3a', 30);
    setTimeout(() => { if (!G) return; fireball(x, y, .5); fx({ k: 'flare', x, y: y - 10, life: .5, c: '255,170,80', s: 2.2 }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; fx({ k: 'spark', x: x + Math.cos(a) * SQ * .5, y: y + Math.sin(a) * SQ * .5, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 80, g: -30, life: .9, s: 3, c: i % 2 ? '#ff8a3a' : '#ffd23f' }); }
      sBoom(false); sBell(220, [0, 3, 7, 12], .08, .07); K.shake(6); }, 250);
  }
  function stepSlayer(dt) {
    if (G.qslay) { G.qslay.t += dt; if (G.qslay.t > 1.3) G.qslay = null; }
    const S3 = G.slayer; if (!S3) return; if (!S3.p) { if (G.anim) return; S3.p = G.P.b[S3.sq]; if (!S3.p) { G.slayer = null; return; } } if (!G.anim && G.P.b[S3.sq] !== S3.p) { G.slayer = null; return; }
    if (R() < dt * 6) fx({ k: 'spark', x: sx(S3.sq) + SQ / 2 + (R() - .5) * 30, y: sy(S3.sq) + SQ * .6, vx: (R() - .5) * 10, vy: -40 - R() * 30, g: -20, life: .7, s: 2, c: R() < .5 ? '#ff8a3a' : '#ffd23f' });
  }
  // the spin and rise right after the take
  function qslayPose(s) { const Q2 = G.qslay; if (!Q2 || Q2.sq !== s) return null; const t = Q2.t, k = Math.min(1, t / 1.1); return { rot: ease(k) * TAU, lift: Math.sin(k * Math.PI) * 26, sc: 1 + Math.sin(k * Math.PI) * .18 }; }
  // the mark: an ember glow and a little gold crown over the piece for the rest of the game
  function drawSlayer(g) {
    const S3 = G.slayer; if (!S3 || !S3.p || G.anim) return; const x = sx(S3.sq) + SQ / 2, y = sy(S3.sq) + SQ / 2;
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y + 8, 4, x, y + 8, SQ * .7); gr.addColorStop(0, 'rgba(255,120,40,' + (.22 + .08 * Math.sin(T * 5)) + ')'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fillRect(x - SQ, y - SQ, SQ * 2, SQ * 2); g.restore();
    const cy = y - SQ * .52 + Math.sin(T * 3) * 2; g.fillStyle = '#ffd23f'; g.strokeStyle = '#7a4a00'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 10, cy + 5); g.lineTo(x - 10, cy - 3); g.lineTo(x - 5, cy + 1); g.lineTo(x, cy - 6); g.lineTo(x + 5, cy + 1); g.lineTo(x + 10, cy - 3); g.lineTo(x + 10, cy + 5); g.closePath(); g.fill(); g.stroke();
  }
  // the crown follows its piece
  function slayerMove(m) { const S3 = G.slayer; if (S3 && m.f === S3.sq) { S3.sq = m.t; S3.p = null; } }
