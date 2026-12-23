  /* ---------- the rook's last stand: a cutscene for a smart rook sacrifice ---------- */
  // A rook sacrifice is a rook move that leaves it to be taken at a real loss (en prise, or given for a smaller piece).
  // It only counts if the engine rates the move good or better, so a blunder never gets the cutscene.
  const SAC_LINES = ['Protect the King.', 'Remember me.', 'For the King!', 'Go on without me.', 'This is my final move.', 'Finish what I started.'];
  async function sacCheck(rec) {
    if (!G) return; const g0 = G; G.sacPend = { t: 0 };
    try {
      const after = clone(G.P), b = await evalOf(rec.before), u = uciOf(rec.m), inTop = b.lines && b.lines.some(q => q.u === u);
      const a = inTop ? await evalOf(after) : await moveEval(rec.before, u);
      if (G !== g0 || !G.log.includes(rec) || G.over) return;
      CHAOSY = rec.before.traps.length > 0 || rec.before.cx.score > 0; hangPos = after; const gr = grade(b, a, rec.side, rec.m, rec.ply, false); hangPos = null;
      if (['brilliant', 'great', 'best', 'excellent', 'good'].includes(gr.k)) startSac(rec);
    } finally { if (G === g0) G.sacPend = null; }
  }
  // is this rook move a sacrifice? (checked right after the move)
  function isRookSac(P, m, side) { return m.p[1] === 'R' && !m.cs && !(m.x && VAL[m.x[1]] >= 5) && legal(P).length > 0 && risk(P, m.t, side) >= 2; }
  function startSac(rec) {
    moment(100, 'HEROIC SACRIFICE', '#ffd23f', rec);
    G.sac = { sq: rec.m.t, side: rec.side, t: 0, line: SAC_LINES[Math.floor(R() * SAC_LINES.length)], ev: 0 };
    G.sacXP = (G.sacXP || 0) + (mine(rec.side === 'w' ? 0 : 1) ? 1 : 0);
  }
  const SAC_END = 3.8;
  function stepSac(dt) {
    if (G.sacPend) { G.sacPend.t += dt; if (G.sacPend.t > 7) G.sacPend = null; }
    const S2 = G.sac; if (!S2) return; const t0 = S2.t; S2.t += dt; const on = x => t0 < x && S2.t >= x, x = sx(S2.sq) + SQ / 2, y = sy(S2.sq) + SQ / 2;
    // a low choir swells (D minor), then resolves (F major) on the stamp
    if (on(.001)) { for (const f of [146.8, 174.6, 220, 293.7]) { sTone(0, f, 0, 2.6, 'sine', .05, .8); sTone(0, f * 2, 0, 2.6, 'triangle', .012, 1); } sThump(.3); }
    if (on(1.1) || on(1.9)) sThump(.22);
    if (S2.t > .4 && S2.t < 2.8 && R() < .6) fx({ k: 'spark', x: x + (R() - .5) * SQ * .9, y: y + SQ * .3, vx: (R() - .5) * 20, vy: -50 - R() * 70, g: -20, life: .9, s: 2.5, c: R() < .5 ? '#ffd23f' : '#ffb070' });
    if (on(2.8)) { for (const f of [174.6, 220, 261.6, 349.2]) { sTone(0, f, 0, 1.6, 'sine', .06, .02); sTone(0, f * 2, 0, 1.2, 'triangle', .02, .02); } sBoom(false); K.flash('#fff3c8', .25); K.shake(8); sparkle(x, y, '#ffd23f', 28); fx({ k: 'ring', x, y, life: .7, s: 7, c: '#ffd23f' }); fx({ k: 'flare', x, y, life: .45, c: '255,230,150', s: 2 }); }
    if (S2.t > SAC_END) { G.sac = null; hypeKick(.9); }
  }
  // the camera: in on the rook and back out
  function sacZoom() { const S2 = G && G.sac; if (!S2) return null; const t = S2.t, x = sx(S2.sq) + SQ / 2, y = sy(S2.sq) + SQ / 2, z = t < .5 ? ease(t / .5) * .4 : t < 3.1 ? .4 + (t - .5) * .02 : .45 * (1 - ease(Math.min(1, (t - 3.1) / .6))), k = Math.min(1, z / .4);
    // the rook is panned towards the middle of the board as the camera closes in, so it never hides under the film bars
    return [x, y, 1 + z, lp(x, BX + SQ * 4, k * .85), lp(y, BY + SQ * 4 - 10, k * .85)]; }
  // the hero rook glows and rises a little
  const sacLift = s => { const S2 = G && G.sac; if (!S2 || S2.sq !== s) return 0; const t = S2.t; return t < 3.1 ? ease(Math.min(1, t / .8)) * 9 + Math.sin(t * 3) * 1.5 : 9 * (1 - (t - 3.1) / .7); };
  function drawSacAura(g) { const S2 = G.sac; if (!S2) return; const x = sx(S2.sq) + SQ / 2, y = sy(S2.sq) + SQ / 2, a = Math.min(1, S2.t / .6) * (S2.t > 3.1 ? Math.max(0, 1 - (S2.t - 3.1) / .7) : 1);
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 4, x, y, SQ * 1.1); gr.addColorStop(0, 'rgba(255,215,120,' + .45 * a + ')'); gr.addColorStop(1, 'rgba(255,215,120,0)'); g.fillStyle = gr; g.fillRect(x - SQ * 1.2, y - SQ * 1.2, SQ * 2.4, SQ * 2.4);
    g.strokeStyle = 'rgba(255,230,150,' + .6 * a + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - SQ * .62 - sacLift(S2.sq), SQ * .24, SQ * .07, 0, 0, TAU); g.stroke(); g.restore(); }
  // film bars, darkness with a spotlight, and the captions
  function drawSacScreen(g) {
    const S2 = G.sac; if (!S2) return; const t = S2.t, v = K.view, C = sacZoom() || [0, 0, 1], scr = (px, py) => camScr(C, px, py), [ax, ay] = scr(sx(S2.sq) + SQ / 2, sy(S2.sq) + SQ / 2);
    const inn = t < .4 ? ease(t / .4) : t > 3.2 ? Math.max(0, 1 - (t - 3.2) / .5) : 1, r = SQ * .8 * C[2];
    const gr = g.createRadialGradient(ax, ay, r * .5, ax, ay, r * 1.7); gr.addColorStop(0, 'rgba(6,4,10,0)'); gr.addColorStop(1, 'rgba(6,4,10,' + .85 * inn + ')'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const bh = 82 * inn; g.fillStyle = '#000'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, bh); g.fillRect(v.x0, v.y1 - bh, v.x1 - v.x0, bh);
    // the title and the lines, typed out in the bottom bar
    const type = (s, t0, cps) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));
    if (t > .5 && t < 3.3) { const a = Math.min(1, (t - .5) * 3) * (t > 3.0 ? Math.max(0, 1 - (t - 3.0) / .3) : 1); g.save(); g.globalAlpha = a;
      txt(g, 'THE ROOK', 640, v.y1 - bh + 26, HF(18, 900), '#ffd23f', 'center');
      txt(g, '"' + type(t < 1.7 ? 'My time has come.' : S2.line, t < 1.7 ? .6 : 1.75, 26) + '"', 640, v.y1 - bh + 56, BF(24, 700), '#f5f1e6', 'center'); g.restore(); }
    // the stamp
    if (t > 2.8 && t < 3.6) { const k = Math.min(1, (t - 2.8) / .14), sc = 1 + (1 - ease(k)) * 1.6, a = t > 3.3 ? Math.max(0, 1 - (t - 3.3) / .3) : 1; g.save(); g.globalAlpha = a; g.translate(640, v.y0 + bh + 60); g.scale(sc, sc); g.font = HF(52, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a2a00'; g.fillText('HEROIC SACRIFICE', 3, 4); const lg = g.createLinearGradient(0, -26, 0, 26); lg.addColorStop(0, '#fff3c4'); lg.addColorStop(1, '#ffb020'); g.fillStyle = lg; g.fillText('HEROIC SACRIFICE', 0, 0); g.restore(); }
  }
  // where a board point lands on screen under a camera [focus x, focus y, scale, screen x, screen y]
  const camScr = (C, x, y) => [(C[3] != null ? C[3] : C[0]) + (x - C[0]) * C[2], (C[4] != null ? C[4] : C[1]) + (y - C[1]) * C[2]];
