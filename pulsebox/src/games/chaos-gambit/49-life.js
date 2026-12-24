  /* ---------- the music director: a track for each mood, crossfading as the game changes ---------- */
  // all CC0 from opengameart.org: "Contemplation" by joth, "Tense Bass Boost Drum Loop 140 BPM" by fupi,
  // "As fast as you can" by centurionofwar, "Pynchon" by cinameng (the hype track is separate, in 49-hype.js)
  const TRK = {
    calm: { url: 'chaos-gambit-calm.mp4', vol: .16 },
    tension: { url: 'chaos-gambit-tension.mp4', vol: .2, end: 6.875 },
    rush: { url: 'chaos-gambit-rush.mp4', vol: .2 },
    chaos: { url: 'chaos-gambit-chaostheme.mp4', vol: .15 },
  };
  function trkLoad(t) { if (t.buf || t.loading || !K.ac || K.bot) return; t.loading = true; fetch('../media/' + t.url).then(r => r.arrayBuffer()).then(b => K.ac.decodeAudioData(b, d => { t.buf = d; }, () => {})).catch(() => { t.loading = false; }); }
  // the mood right now: rush (low clock or a bare endgame) beats tension (the king under pressure) beats the base track
  function mood() {
    if (!G || screen !== 'game' || G.over) return null; const P = G.P;
    if (G.clock && G.turn !== 'c' && G.clock[G.turn] < 20 && G.log.length) return ['rush', 1];
    if (endgame()) return ['rush', .8];
    if (G.turn !== 'c' && (inCheck(P, P.side) || kingHeat(P) >= 3)) return ['tension', 1];
    if (G.mode === 'chaos') return ['chaos', G.turn === 'c' ? 1.4 : .8];
    if (G.log.length < 16) return ['calm', 1];
    return null;
  }
  // few pieces left: the endgame
  const endgame = () => G.P.b.filter(p => p && p[1] !== 'K' && p[1] !== 'P').length <= 2 && G.P.b.filter(Boolean).length <= 10;
  // how many enemy attacks land on the squares around the side to move's king
  let heatKey = '', heatVal = 0;
  function kingHeat(P) { const key = G.n + ':' + G.log.length; if (key === heatKey) return heatVal; heatKey = key; const k = kingSq(P, P.side); let n = 0; if (k >= 0) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const c = colOf(k) + dc, r = rowOf(k) + dr; if (c >= 0 && c < 8 && r >= 0 && r < 8 && attacked(P, r * 8 + c, other(P.side))) n++; } return (heatVal = n); }
  function stepMusic(dt) {
    const ac = K.ac; if (!ac || !K.master) return; const m = mood(), hype = hypeLevel(), duck = G && (forkDuck() || G.sac) ? 0 : Math.min(1, Math.max(0, 1 - (hype - .1) / .25));
    for (const k in TRK) { const t = TRK[k], raw = m && m[0] === k ? t.vol * m[1] : 0, want = raw * duck; if (raw > 0) trkLoad(t);
      if (raw > 0 && !t.src && t.buf) { const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = t.buf; s.loop = true; if (t.end) { s.loopStart = 0; s.loopEnd = t.end; } gn.gain.value = 0; s.connect(gn); gn.connect(K.master); s.start(); t.src = s; t.gain = gn; t.quiet = 0; }
      if (!t.src) continue; t.gain.gain.setTargetAtTime(want, ac.currentTime, want > t.gain.gain.value ? .45 : raw > 0 ? .15 : 1.2);
      // ducked under the dance or the hype track: it keeps playing silently, so it comes straight back when they end
      t.quiet = raw > 0 ? 0 : t.quiet + dt; if (t.quiet > 5) { try { t.src.stop(); } catch (e) {} t.src = null; } }
  }

  /* ---------- stings: a fanfare when you win, a sad trombone when you lose ---------- */
  function fanfare() { const n = [0, 4, 7, 12], b = 392; n.forEach((s, i) => { const f = b * Math.pow(2, s / 12); sTone(i * .11, f, 0, .22, 'square', .045); sTone(i * .11, f * 2, 0, .22, 'triangle', .03); });
    for (const s of [0, 4, 7, 12]) { const f = b * 2 * Math.pow(2, s / 12); sTone(.5, f, 0, .9, 'sawtooth', .018, .02); sTone(.5, f / 2, 0, .9, 'triangle', .03, .02); } sNoise(.5, .4, 'highpass', 6000, .6, .05); }
  function sadTrombone() { [[311, .45], [294, .45], [277, .45]].forEach(([f, d], i) => sTone(i * .5, f, f * .97, d, 'sawtooth', .04, .03));
    for (let i = 0; i < 6; i++) sTone(1.5 + i * .17, 262 + (i % 2 ? -6 : 6), 0, .2, 'sawtooth', .04 * (1 - i / 7), .02); }

  /* ---------- a living board ---------- */
  // pieces breathe a little, out of step with each other
  const breathe = s => 1 + .012 * Math.sin(T * 2.2 + s * .9);
  // pieces that are hanging (attacked and not safe) tremble
  let threatKey = '', threatMap = {};
  function trembleOf(s) {
    if (!G || G.over || G.anim) return 0; const key = G.n + ':' + G.log.length;
    if (key !== threatKey) { threatKey = key; threatMap = {}; const P = G.P; for (let q = 0; q < 64; q++) { const p = P.b[q]; if (p && p[1] !== 'K' && risk(P, q, p[0]) > 0) threatMap[q] = 1; } }
    return threatMap[s] ? Math.sin(T * 38 + s) * 1.1 : 0;
  }
  // after a take, the taker's nearby friends hop for joy
  function cheerHop(s, p) { const C = G.cheer; if (!C || C.t > .6 || p[0] !== C.side || s === C.sq) return 0; const d = Math.max(Math.abs(colOf(s) - colOf(C.sq)), Math.abs(rowOf(s) - rowOf(C.sq))); if (d > 2) return 0; const t = C.t - d * .06; return t > 0 && t < .45 ? Math.sin(t / .45 * Math.PI) * (7 - d * 2) : 0; }
  // after the game, the losing side's pieces slump
  const slumped = p => G.over && !G.mate && (G.over.win === 'w' || G.over.win === 'b') && p[0] !== G.over.win && p[1] !== 'K';
  // material: white minus black
  const matOf = P => { let m = 0; for (const p of P.b) if (p) m += (p[0] === 'w' ? 1 : -1) * VAL[p[1]]; return m; };
  // a turnaround: the lead flips from one side to the other
  function checkTurnaround() {
    const m = matOf(G.P), prev = G.lead || 0; G.lead = m;
    if (Math.abs(prev) >= 3 && Math.abs(m) >= 3 && Math.sign(prev) !== Math.sign(m)) { G.turnaround = { t: 0, side: m > 0 ? 'w' : 'b' }; moment(65, 'TURNAROUND', '#ffd23f'); say('TURNAROUND!', BX + SQ * 4, BY + SQ * 2, '#ffd23f', 40); hypeKick(.9); sBell(330, [0, 5, 10, 15], .05, .07); }
  }
  function stepLife(dt) {
    if (G.cheer) G.cheer.t += dt; if (G.turnaround) { G.turnaround.t += dt; if (G.turnaround.t > 1.2) G.turnaround = null; } if (G.sweep) { G.sweep.t += dt; if (G.sweep.t > 1) G.sweep = null; }
    // a light sweeps across your side when it becomes your move
    if (G.turn !== G.lastTurn) { G.lastTurn = G.turn; if ((G.turn === 'w' || G.turn === 'b') && mine(G.turn === 'w' ? 0 : 1) && G.log.length) G.sweep = { t: 0, side: G.turn }; }
    // the endgame: a slow heartbeat (not while the check heartbeat is going)
    if (!G.over && endgame() && !inCheck(G.P, G.P.side)) { G.egBeat = (G.egBeat || 0) - dt; if (G.egBeat <= 0) { G.egBeat = 1.4; sTone(0, 55, 40, .16, 'sine', .05); sTone(.18, 50, 38, .14, 'sine', .035); } }
  }
  function drawLife(g) {
    // the turnaround: the board washes in the new leader's colour
    const TA = G.turnaround; if (TA) { const a = Math.sin(Math.min(1, TA.t / 1.2) * Math.PI) * .35; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = TA.side === 'w' ? 'rgba(255,240,200,' + a + ')' : 'rgba(120,140,255,' + a + ')'; g.fillRect(BX, BY, SQ * 8, SQ * 8); g.restore(); }
    // your move: a soft band of light crosses your half of the board
    const SW = G.sweep; if (SW) { const k = SW.t, x = BX - 120 + k * (SQ * 8 + 240), y0 = BY + SQ * 4, a = Math.sin(k * Math.PI) * .2; g.save(); g.beginPath(); g.rect(BX, y0, SQ * 8, SQ * 4); g.clip(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(x - 80, 0, x + 80, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,240,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 80, y0, 160, SQ * 4); g.restore(); }
    // the endgame: the edges of the board darken
    if (!G.over && endgame()) { const cx = BX + SQ * 4, cy = BY + SQ * 4, gr = g.createRadialGradient(cx, cy, SQ * 2.6, cx, cy, SQ * 6); gr.addColorStop(0, 'rgba(10,6,14,0)'); gr.addColorStop(1, 'rgba(10,6,14,' + (.35 + .05 * Math.sin(T * 4.5)) + ')'); g.fillStyle = gr; g.fillRect(BX, BY, SQ * 8, SQ * 8); }
  }
