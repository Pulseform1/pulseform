  /* ---------- bigger effects: shattering pieces, dust, scorch marks, banners, arrows ---------- */
  // a taken piece breaks into 8 shards that fly off and fall
  function shatter(p, sq) {
    const x = sx(sq) + SQ / 2, y = sy(sq) + SQ / 2;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + R() * .5, v = 120 + R() * 220; fx({ k: 'shard', p, i, x: x + (i % 4 - 1.5) * SQ / 4, y: y + (Math.floor(i / 4) - .5) * SQ / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, g: 1100, life: .9 + R() * .3, rot: 0, vr: (R() - .5) * 14 }); }
    fx({ k: 'flash', x, y, life: .18, s: SQ * .9 });
  }
  // a little puff where a piece lands
  function dust(x, y, col) { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; fx({ k: 'smoke', x: x + Math.cos(a) * 14, y: y + 26 + Math.sin(a) * 5, vx: Math.cos(a) * 70, vy: Math.sin(a) * 20 - 10, life: .45, s: 5, c: col || 'rgba(255,255,255,.55)' }); } }
  // glue: drops rain down and splat
  function splat(x, y) { for (let i = 0; i < 14; i++) { const a = R() * TAU, v = 60 + R() * 160; fx({ k: 'blob', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 700, life: .7, s: 4 + R() * 5, c: R() < .5 ? '#6ee06e' : '#3aa04a' }); } }
  // a wide band across the board with big words (CHAOS TURN, CHECK)
  function banner(text, col, sub) { if (G) G.banner = { text, col, sub, t: 0 }; }
  function drawBanner(g) {
    const B = G.banner; if (!B) return; const d = 1.5; if (B.t > d) { G.banner = null; return; }
    const k = B.t < .25 ? ease(B.t / .25) : B.t > d - .3 ? 1 - ease((B.t - d + .3) / .3) : 1, cy = BY + SQ * 4, w = SQ * 8;
    g.save(); g.beginPath(); g.rect(BX, BY, w, w); g.clip();
    g.globalAlpha = k * .9; g.fillStyle = 'rgba(18,14,24,.82)'; g.fillRect(BX, cy - 50 * k, w, 100 * k);
    g.fillStyle = B.col; g.fillRect(BX, cy - 50 * k, w, 4); g.fillRect(BX, cy + 50 * k - 4, w, 4);
    g.globalAlpha = k; const off = (1 - k) * (B.t < .5 ? -300 : 300);
    g.shadowColor = B.col; g.shadowBlur = 24; txt(g, B.text, BX + w / 2 + off, cy - (B.sub ? 8 : 0), HF(46), B.col, 'center'); g.shadowBlur = 0;
    if (B.sub) txt(g, B.sub, BX + w / 2 + off, cy + 30, BF(17, 700), INK, 'center');
    g.restore(); g.globalAlpha = 1;
  }
  // an arrow between two squares (the coach shows the better move with one)
  function arrow(g, f, t, col, a) {
    const x1 = sx(f) + SQ / 2, y1 = sy(f) + SQ / 2, x2 = sx(t) + SQ / 2, y2 = sy(t) + SQ / 2, ang = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1) - 22;
    g.save(); g.globalAlpha = a; g.translate(x1, y1); g.rotate(ang); g.fillStyle = col;
    g.beginPath(); g.moveTo(0, -8); g.lineTo(L - 16, -8); g.lineTo(L - 16, -20); g.lineTo(L + 10, 0); g.lineTo(L - 16, 20); g.lineTo(L - 16, 8); g.lineTo(0, 8); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1;
  }
  // the extra effect kinds, drawn by drawFx
  function drawFx2(g, q, k, a) {
    if (drawFx5(g, q, k, a) || drawFx3(g, q, k, a) || drawFx4(g, q, k, a)) return true;
    if (q.k === 'shard') { q.rot += q.vr / 60; const c = sprite(q.p), sw = 40, sh = 80, cx = (q.i % 4) * sw, cy = Math.floor(q.i / 4) * sh; g.save(); g.globalAlpha = a; g.translate(q.x, q.y); g.rotate(q.rot); g.drawImage(c, cx, cy, sw, sh, -SQ / 8, -SQ / 4, SQ / 4, SQ / 2); g.restore(); return true; }
    if (q.k === 'blob') { g.globalAlpha = a; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s, 0, TAU); g.fill(); return true; }
    if (q.k === 'spark') { g.globalAlpha = a; g.strokeStyle = q.c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * .04, q.y - q.vy * .04); g.stroke(); return true; }
    return false;
  }
  function sparkle(x, y, col, n = 22) { for (let i = 0; i < n; i++) { const a = R() * TAU, v = 120 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 200, life: .5 + R() * .3, c: col }); } }
  // the floating pieces behind the menu
  const DRIFT = []; for (let i = 0; i < 14; i++) DRIFT.push({ p: 'wb'[i % 2] + 'KQRBNP'[i % 6], x: R() * 1280, y: R() * 720, v: 12 + R() * 22, r: R() * TAU, vr: (R() - .5) * .4, s: .5 + R() * .7 });
  function drawDrift(g, dt) { for (const d of DRIFT) { d.y -= d.v * dt; d.r += d.vr * dt; if (d.y < -80) { d.y = 800; d.x = R() * 1280; } g.save(); g.globalAlpha = .05 + d.s * .13; g.translate(d.x, d.y); g.rotate(d.r); g.drawImage(sprite(d.p), -40 * d.s, -40 * d.s, 80 * d.s, 80 * d.s); g.restore(); } g.globalAlpha = 1; }

  /* ---------- the second round of effects ---------- */
  // a fireball in stages: white core, yellow, orange, then dark red into smoke (drawn added together, so it glows)
  function fireball(x, y, s) { fx({ k: 'fire', x, y, life: .7, s }); }
  // the board around a blast jumps: pieces within two squares jolt away and settle
  function jolt(sq) { if (G) G.jolt = { sq, t: 0 }; }
  const joltOf = s => { const J = G && G.jolt; if (!J || J.t > .6) return [0, 0]; const dc = colOf(s) - colOf(J.sq), dr = rowOf(s) - rowOf(J.sq), d = Math.hypot(dc, dr); if (!d || d > 2.5) return [0, 0];
    const k = Math.sin(J.t * 28) * Math.exp(-J.t * 7) * (2.6 - d) * 5; return [(flip ? -dc : dc) / d * k, (flip ? -dr : dr) / d * k - Math.abs(k) * .6]; };
  // the new, bigger explosion
  function boom2(x, y, sq) {
    fireball(x, y, 1); fx({ k: 'ring', x, y, life: .35, s: 4, c: '#ffffff' }); fx({ k: 'ring', x, y, life: .6, s: 9, c: '#ffd23f' });
    for (let i = 0; i < 26; i++) { const a = R() * TAU, v = 160 + R() * 420; fx({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 520, life: .5 + R() * .5, c: ['#ffd23f', '#ff8a3a', '#ffffff'][i % 3] }); }
    // splinters of the board itself
    for (let i = 0; i < 14; i++) { const a = R() * TAU, v = 120 + R() * 300; fx({ k: 'chunk', x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260, g: 1100, life: .9 + R() * .4, s: 6 + R() * 9, rot: R() * TAU, vr: (R() - .5) * 18, c: R() < .5 ? LIGHT : DARK }); }
    // a smoke column that rises and spreads
    setTimeout(() => { for (let i = 0; i < 12; i++) fx({ k: 'smoke', x: x + (R() - .5) * 40, y: y + (R() - .5) * 20, vx: (R() - .5) * 30, vy: -40 - R() * 60, life: 1.6 + R() * 1.2, s: 14 + R() * 14, c: i % 3 ? '#2e2a30' : '#4a4248' }); }, 260);
    jolt(sq); K.flash('#ffd9a0', .16); K.shake(9); K.noise(.6, .4, 250); K.sfx(60, .6, 'sawtooth', .16, -30);
  }
  // a capture: everything stops for a blink, then slash marks cross the square from the side the attacker came from
  function slash(x, y, ang) { for (let i = -1; i <= 1; i++) fx({ k: 'slash', x: x + Math.cos(ang + Math.PI / 2) * i * 12, y: y + Math.sin(ang + Math.PI / 2) * i * 12, a: ang, life: .28, s: 70 - Math.abs(i) * 18 }); }
  // a column of light (promotion), a sunburst (a brilliant move)
  const beam = (x, y, c) => fx({ k: 'beam', x, y, life: 1.1, c });
  const rays = (x, y, c) => fx({ k: 'rays', x, y, life: .9, c });
  // purple wisps drifting up from the board while Chaos plots
  function wisps(dt) { if (!G || G.turn !== 'c' || R() > dt * 14) return; const e = R() * 4 | 0, t = R() * SQ * 8; fx({ k: 'wisp', x: e < 2 ? BX + t : (e === 2 ? BX : BX + SQ * 8), y: e < 2 ? (e ? BY : BY + SQ * 8) : BY + t, vx: (R() - .5) * 20, vy: -20 - R() * 30, life: 1.8, s: 3 + R() * 4 }); }
  // a lit fuse spits sparks
  function fuseSparks(dt) { if (!G) return; for (const t of G.P.traps) if (t.k === 'bomb' && R() < dt * (t.t <= 1 ? 40 : 18)) { const x = sx(t.sq) + SQ / 2 + 14, y = sy(t.sq) + SQ / 2 - 26; fx({ k: 'spark', x, y, vx: (R() - .5) * 140, vy: -60 - R() * 90, g: 300, life: .3 + R() * .2, c: R() < .5 ? '#ffd23f' : '#ff8a3a' }); } }
  // lightning from every piece giving check to the king
  function checkers(P) { const k = kingSq(P, P.side); if (k < 0) return []; const Q = { b: P.b, side: other(P.side), cas: '', ep: -1, traps: P.traps, stuck: {} }; return pseudo(Q).filter(m => m.t === k).map(m => m.f); }
  function bolt(g, x1, y1, x2, y2, seed) {
    const n = 9, pts = [[x1, y1]], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (let i = 1; i < n; i++) { const t = i / n, j = Math.sin(seed * 13.7 + i * 7.1 + T * 40) * 9 * Math.sin(t * Math.PI); pts.push([x1 + dx * t + nx * j, y1 + dy * t + ny * j]); } pts.push([x2, y2]);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    for (const [w, c] of [[9, 'rgba(255,40,30,.25)'], [4, 'rgba(255,90,70,.7)'], [1.6, 'rgba(255,240,230,.95)']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); }
    g.restore();
  }
  // the extra effect kinds (called from drawFx2 before the first round's kinds)
  function drawFx3(g, q, k, a) {
    if (q.k === 'fire') { g.save(); g.globalCompositeOperation = 'lighter'; const r = 46 + ease(k) * 150 * q.s;
      for (const [f, c0] of [[1, [255, 120, 40]], [.65, [255, 200, 80]], [.35, [255, 250, 220]]]) { const al = Math.min(1, (1 - k) * 1.4) * (k < .1 ? k / .1 : 1); const gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r * f); gr.addColorStop(0, 'rgba(' + c0 + ',' + al + ')'); gr.addColorStop(1, 'rgba(' + c0 + ',0)'); g.fillStyle = gr; g.beginPath(); g.arc(q.x, q.y, r * f, 0, TAU); g.fill(); }
      g.restore(); return true; }
    if (q.k === 'chunk') { q.rot += q.vr / 60; g.save(); g.globalAlpha = Math.min(1, a * 2); g.translate(q.x, q.y); g.rotate(q.rot); g.fillStyle = q.c; g.fillRect(-q.s / 2, -q.s / 4, q.s, q.s / 2); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(-q.s / 2, q.s / 8, q.s, q.s / 8); g.restore(); return true; }
    if (q.k === 'slash') { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(q.x, q.y); g.rotate(q.a); const L = q.s * (.4 + ease(k) * .8); const gr = g.createLinearGradient(-L, 0, L, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, -3 * a - 1); g.lineTo(L, 0); g.lineTo(0, 3 * a + 1); g.closePath(); g.fill(); g.restore(); return true; }
    if (q.k === 'beam') { g.save(); g.globalCompositeOperation = 'lighter'; const w = SQ * .7 * (k < .2 ? k / .2 : 1), gr = g.createLinearGradient(q.x - w / 2, 0, q.x + w / 2, 0); gr.addColorStop(0, 'rgba(255,220,120,0)'); gr.addColorStop(.5, 'rgba(255,240,180,' + Math.min(1, a * 1.3) + ')'); gr.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = gr; g.fillRect(q.x - w / 2, BY - 20, w, q.y - BY + SQ / 2 + 20); g.restore(); return true; }
    if (q.k === 'rays') { g.save(); g.globalCompositeOperation = 'lighter'; g.translate(q.x, q.y); g.rotate(k * 1.2); g.fillStyle = q.c; g.globalAlpha = a * .5; const r = 30 + ease(k) * 90; for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.beginPath(); g.moveTo(0, -3); g.lineTo(r, -9); g.lineTo(r, 9); g.lineTo(0, 3); g.fill(); } g.restore(); g.globalAlpha = 1; return true; }
    if (q.k === 'wisp') { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.sin(k * Math.PI) * .7; g.fillStyle = '#c77dff'; g.beginPath(); g.arc(q.x + Math.sin(q.t * 3 + q.s) * 8, q.y, q.s, 0, TAU); g.fill(); g.restore(); g.globalAlpha = 1; return true; }
    return false;
  }
  /* ---------- third round: moves that hit hard ---------- */
  // how a piece flies: it springs up fast, then slams down (the fall speeds up)
  const inOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function animPos(A) {
    const k = Math.min(1, A.k), u = inOut(k), hk = k < .55 ? ease(k / .55) : 1 - Math.pow((k - .55) / .45, 2);
    return [lp(sx(A.f), sx(A.t), u), lp(sy(A.f), sy(A.t), u) - hk * (A.h || 14), hk, k];
  }
  // how hard a move lands: heavy pieces, captures and checks hit harder
  const WEIGHT = { P: .5, N: .7, B: .7, R: .9, Q: 1.15, K: 1 };
  function moveAnim(m, side, chk) {
    const p = m.p, d = Math.hypot(colOf(m.f) - colOf(m.t), rowOf(m.f) - rowOf(m.t)), kn = m.p[1] === 'N';
    const cq = m.ep ? m.t + (side === 'w' ? 8 : -8) : m.t, cp = (m.x || m.ep) ? (m.x || other(side) + 'P') : null;
    const w = (WEIGHT[m.p[1]] || .6) + (cp ? .5 + VAL[cp[1]] / 18 : 0) + (chk ? .4 : 0);
    const A = { p, f: m.f, t: m.t, k: 0, cs: m.cs, x: !!cp, d: kn ? .24 : STY[m.p[1]].d + d * .02, h: kn ? 46 : STY[m.p[1]].h * Math.min(1.6, .6 + d * .15), w, cap: cp ? { p: cp, q: cq } : null, chk, side };
    if (m.pr) A.promo = { from: side + 'P', to: side + m.pr };
    if (m.cs) { A.d = .5; A.h = 8; }
    if (cp) { const F2 = FIN[m.p[1]] || FIN.K; Object.assign(A, { fin: m.p[1], d: F2[0], hitT: F2[1], tt: 0, vq: cq, big: VAL[cp[1]] >= 5 }); A.gun = m.p[1] === 'B' && Math.max(Math.abs(colOf(cq) - colOf(m.f)), Math.abs(rowOf(cq) - rowOf(m.f))) >= 4; A.spd = A.gun ? 1.2 : 1.5; if (A.gun) Object.assign(A, { fin: 'R', d: FIN.R[0], hitT: FIN.R[1] }); if (m.p[1] === 'B') { const dc = Math.sign(colOf(m.t) - colOf(m.f)), dr = Math.sign(rowOf(m.t) - rowOf(m.f)), c2 = colOf(m.t) + dc, r2 = rowOf(m.t) + dr; A.bh = c2 >= 0 && c2 < 8 && r2 >= 0 && r2 < 8 && !G.P.b[r2 * 8 + c2] ? r2 * 8 + c2 : m.t; } }
    return A;
  }
  // the board ripples out from where a piece lands
  const waveOf = s => { const W = G && G.wave; if (!W || W.t > .7) return 0; const d = Math.hypot(colOf(s) - colOf(W.sq), rowOf(s) - rowOf(W.sq)), fr = W.t * 13; return Math.exp(-(d - fr) * (d - fr) * 1.6) * (1 - W.t / .7) * W.w * (d < .5 ? 0 : 1); };
  // the moment a piece lands
  function impact(A) {
    const x = sx(A.t) + SQ / 2, y = sy(A.t) + SQ / 2, w = A.w;
    dust(x, y, A.fin === 'B' ? 'rgba(30,18,40,.35)' : undefined); if (A.fin !== 'B') fx({ k: 'ring', x, y: y + 22, life: .35 + w * .1, s: 2 + w * 3, c: 'rgba(255,255,255,.75)' });
    G.land = { sq: A.t, t: 0, w }; G.wave = { sq: A.t, t: 0, w: Math.min(1.4, w) }; G.punch = { x, y, t: 0, a: .004 + w * .006 };
    K.shake(1 + w * 3); if (!A.cap) sClack(.7 + w * .3); fx({ k: 'flare', x, y: y - SQ * .2, life: .26, c: FINC[A.p[1]] || '255,255,255', s: .7 + w * .3 });
    const n = A.cap ? Math.round(1 + w * 2) : 0; for (let i = 0; i < n; i++) { const a = -Math.PI * (.1 + R() * .8), v = 90 + R() * 160 * w; fx({ k: 'chunk', x: x + (R() - .5) * 30, y: y + 26, vx: Math.cos(a) * v * (R() < .5 ? 1 : -1), vy: Math.sin(a) * v, g: 1000, life: .5 + R() * .3, s: 3 + R() * 5, rot: R() * TAU, vr: (R() - .5) * 16, c: R() < .5 ? LIGHT : DARK }); }
    if (A.cap) {
      G.cheer = { side: A.side, sq: A.t, t: 0 };
      const { p, q } = A.cap, v = VAL[p[1]], qx = sx(q) + SQ / 2, qy = sy(q) + SQ / 2;
      if (A.fin !== 'B') { shatter(p, q); slash(qx, qy, Math.atan2(sy(A.t) - sy(A.f), sx(A.t) - sx(A.f))); } sCapture(v);
      G.hold = .05 + v * .006; if (v >= 5) K.flash('#ffffff', .05); jolt(q);
      const prev = G.log[G.log.length - 2]; if (prev && prev.m && (prev.m.x || prev.m.ep) && prev.m.t === A.t) say('RECAPTURE!', qx, qy - 46, '#ffd23f', 22); else if (v === 5) say('ROOK DOWN!', qx, qy - 46, '#ff8a5a', 22);
      if (p[1] === 'Q') queenSlay(A, q);
    }
    if (A.cs) castleFx(A);
    threats(A);
  }
  // after a move, lines show what the moved piece now attacks (if it is worth more, or nobody guards it)
  // what a piece that just moved now hits: the king, anything worth more than it, or anything left undefended
  function forkTargets(A) { const P = G.P, me = A.side, Q = { b: P.b, side: me, cas: '', ep: -1, traps: P.traps, stuck: {} }, mv = A.p[1];
    return pseudo(Q).filter(o => o.f === A.t && o.x && (o.x[1] === 'K' || VAL[o.x[1]] > VAL[mv] || !attacked(P, o.t, other(me)))); }
  // a dancing fork starts the moment the move is made, not when the piece lands
  function earlyFork(m, side) { if (!'NBR'.includes(m.p[1]) || m.pr) return; const all = forkTargets({ side, p: m.p, t: m.t }); if (all.length >= 2 && risk(G.P, m.t, side) === 0) startFork(m.t, all.map(o => o.t)); }
  function threats(A) {
    const all = forkTargets(A);
    if (all.length >= 2) startFork(A.t, all.map(o => o.t));
    const hit = all.filter(o => o.x[1] !== 'K').slice(0, 2);
    if (hit.length) { G.threat = { f: A.t, ts: hit.map(o => o.t), t: 0 }; K.sfx(240, .25, 'sawtooth', .035, 60, .05); }
  }
  // the red lines and crosshairs for those threats
  function drawThreats(g) {
    const H = G.threat; if (!H || H.t > 1.6 || G.anim) return; const a = Math.min(1, H.t * 5) * (H.t > 1.1 ? 1 - (H.t - 1.1) / .5 : 1), x1 = sx(H.f) + SQ / 2, y1 = sy(H.f) + SQ / 2;
    g.save();
    for (const t of H.ts) { const x2 = sx(t) + SQ / 2, y2 = sy(t) + SQ / 2, L = Math.hypot(x2 - x1, y2 - y1), gk = Math.min(1, H.t * 3);
      g.strokeStyle = 'rgba(225,40,30,' + a * .5 + ')'; g.lineWidth = 3; g.setLineDash([12, 9]); g.lineDashOffset = -T * 60; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * gk, y1 + (y2 - y1) * gk); g.stroke(); g.setLineDash([]);
      if (gk >= 1 && L) { const r = SQ * .46 + Math.sin(T * 12) * 3, c = SQ * .16; g.strokeStyle = 'rgba(225,40,30,' + a * .8 + ')'; g.lineWidth = 4;
        for (const [sx2, sy2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x2 + sx2 * r, y2 + sy2 * (r - c)); g.lineTo(x2 + sx2 * r, y2 + sy2 * r); g.lineTo(x2 + sx2 * (r - c), y2 + sy2 * r); g.stroke(); } } }
    g.restore();
  }
  // in check: the screen edges pulse red with a heartbeat
  function drawDanger(g) {
    const P = G.P; if (G.over || G.turn === 'c' || !inCheck(P, P.side)) return; const v = K.view, b = Math.pow(Math.max(0, Math.sin(T * 7.5)), 6) * .5 + .25;
    const cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, R2 = Math.hypot(v.x1 - v.x0, v.y1 - v.y0) / 2, gr = g.createRadialGradient(cx, cy, R2 * .55, cx, cy, R2);
    gr.addColorStop(0, 'rgba(200,20,20,0)'); gr.addColorStop(1, 'rgba(200,20,20,' + b * .28 + ')'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  }
  let beatT = 0;
  function heartbeat(dt) {
    const P = G.P; if (G.over || G.turn === 'c' || !inCheck(P, P.side)) { beatT = 0; return; }
    beatT -= dt; if (beatT <= 0) { beatT = 0.84; K.sfx(58, .12, 'sine', .05, -10); K.sfx(52, .1, 'sine', .04, -10, .16); }
  }
  /* ---------- capture finishers: each piece takes in its own way ---------- */
  // total time, and when the hit lands, for each attacker
  const FIN = { P: [.42, .3], N: [.66, .54], B: [.86, .62], R: [1.02, .62], Q: [.9, .56], K: [.64, .46] };
  const smoothU = t => inOut(cl(t, 0, 1));
  // where the attacker is during its finisher: position (top-left), height, size, see-through, spin
  function finPos(A) {
    const t = A.tt, fx0 = sx(A.f), fy0 = sy(A.f), tx = sx(A.t), ty = sy(A.t), at = (u, h, s = 1, a = 1, rot = 0) => ({ x: lp(fx0, tx, u), y: lp(fy0, ty, u) - h, h, s, a, rot });
    switch (A.fin) {
      // pawn: a pull back, then a quick lunge
      case 'P': return t < .14 ? at(-.14 * ease(t / .14), 0, 1, 1, -.12) : at(Math.min(1, -.14 + 1.14 * Math.pow((t - .14) / .16, 2)), Math.sin(cl((t - .14) / .16, 0, 1) * Math.PI) * 10, 1.05, 1, .1);
      // knight: a huge spinning leap, then a stomp from above
      case 'N': { const u = smoothU(t / .44), h = t < .44 ? 110 * ease(t / .44) : t < .54 ? 110 * (1 - Math.pow((t - .44) / .1, 2)) : 0, spin = Math.sign(tx - fx0 || 1) * TAU * ease(cl(t / .46, 0, 1));
        return at(u, Math.max(0, h), 1 + Math.max(0, h) / 280, 1, spin); }
      // bishop: fades into its cloak, then reappears on the target
      // bishop: vanishes into shadow, appears behind the target, then cuts through it
      case 'B': { const bx = sx(A.bh), by = sy(A.bh); if (t < .14) return at(-.04 * Math.sin(t / .14 * Math.PI), 0, 1 - t * .5, 1 - t / .14); if (t < .34) return { x: bx, y: by, h: 0, s: 1, a: 0, rot: 0 };
        if (t < .54) { const k = Math.min(1, (t - .34) / .08); return { x: bx, y: by - Math.sin(Math.min(1, (t - .34) / .2) * Math.PI) * 4, h: 0, s: 1.1 - k * .1, a: k, rot: 0 }; } const k = cl((t - .54) / .08, 0, 1), u = k * k; return { x: lp(bx, tx, u), y: lp(by, ty, u), h: 0, s: 1, a: 1, rot: 0 }; }
      // rook: holds still while it aims and fires (it kicks back), then rolls in
      case 'R': { if (t < .66) { const kick = t > .5 ? Math.exp(-(t - .5) * 18) * 10 : 0, dx = tx - fx0, dy = ty - fy0, L = Math.hypot(dx, dy) || 1; return { x: fx0 - dx / L * kick, y: fy0 - dy / L * kick, h: 0, s: 1, a: 1, rot: 0 }; } return at(smoothU((t - .66) / .3), 0); }
      // queen: rises up glowing, then dives onto the target
      case 'Q': { if (t < .4) return at(0, 70 * ease(t / .4), 1 + .2 * ease(t / .4)); const k = cl((t - .4) / .16, 0, 1), u = k * k; return at(u, 70 * (1 - u), 1.2 - .2 * u); }
      // king: a slow, heavy stride
      default: { const k = cl(t / .46, 0, 1); return at(smoothU(k), Math.sin(k * Math.PI) * 26, 1.08); }
    }
  }
  function finEvents(A, t0, t1) {
    const on = x => t0 < x && t1 >= x, P2 = [sx(A.f) + SQ / 2, sy(A.f) + SQ / 2], V = [sx(A.vq) + SQ / 2, sy(A.vq) + SQ / 2];
    if (A.fin === 'B') {
      const B2 = [sx(A.bh) + SQ / 2, sy(A.bh) + SQ / 2];
      if (on(.001)) { for (let i = 0; i < 8; i++) { const a = R() * TAU; fx({ k: 'smoke', x: P2[0] + Math.cos(a) * 12, y: P2[1] + Math.sin(a) * 12 + 10, vx: Math.cos(a) * 30, vy: -20 - R() * 30, life: .5, s: 8 + R() * 5, c: 'rgba(30,18,40,.7)' }); } K.noise(.18, .04, 2500); }
      if (on(.34)) { for (let i = 0; i < 6; i++) { const a = R() * TAU; fx({ k: 'smoke', x: B2[0] + Math.cos(a) * 10, y: B2[1] + Math.sin(a) * 10 + 10, vx: Math.cos(a) * 20, vy: -15, life: .4, s: 7, c: 'rgba(30,18,40,.6)' }); } K.sfx(1800, .05, 'sine', .03, -900); }
      if (on(.54)) { K.noise(.07, .05, 5000); fx({ k: 'streak', x: B2[0], y: B2[1], x2: sx(A.t) + SQ / 2, y2: sy(A.t) + SQ / 2, life: .24, c: '199,125,255' }); }
    }
    if (A.fin === 'R') { const M2 = A.gun ? gunMuzzle(A) : P2;
      if (A.gun) { if (on(.06)) sWhoosh(.12, .04); if (on(.22)) sClick(); if (on(.3)) { sClick(); sTone(0, 900, 600, .05, 'square', .02); } }
      else { for (const b of [0, .14, .28]) if (on(b + .001)) K.sfx(1500, .04, 'square', .04); }
      if (on(.44)) K.sfx(1900, .16, 'square', .04);
      if (on(.5)) { sGun(); dshake(M2[0] - sx(A.vq) - SQ / 2, M2[1] - sy(A.vq) - SQ / 2, 5); fx({ k: 'streak', x: M2[0], y: M2[1], x2: sx(A.vq) + SQ / 2, y2: sy(A.vq) + SQ / 2, life: .26, c: '255,215,140' }); fx({ k: 'flare', x: M2[0], y: M2[1], life: .2, c: '255,220,120', s: A.gun ? 1.9 : 1.5 }); for (let i = 0; i < 8; i++) { const a = R() * TAU; fx({ k: 'spark', x: M2[0], y: M2[1], vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, g: 200, life: .25, s: 2.5, c: '#ffd23f' }); } } }
    if (A.fin === 'N' && on(.001)) K.sfx(260, .35, 'triangle', .06, 500);
    if (A.fin === 'Q' && on(.001)) { K.sfx(380, .4, 'sine', .06, 700); rays(P2[0], P2[1], '#ffd23f'); }
    if (A.fin === 'P' && on(.14)) K.noise(.1, .06, 3500);
    if (on(A.hitT)) finHit(A);
  }
  // the moment the finisher connects
  function finHit(A) {
    const [x, y] = [sx(A.cap.q) + SQ / 2, sy(A.cap.q) + SQ / 2], v = VAL[A.cap.p[1]], fromX = A.fin === 'B' ? sx(A.bh) : sx(A.f), fromY = A.fin === 'B' ? sy(A.bh) : sy(A.f);
    dshake(x - fromX - SQ / 2 + SQ / 2, y - fromY, 'RBQ'.includes(A.fin) ? 9 + v : 4 + v * .5); if ('RBQ'.includes(A.fin)) { G.cab = .18; cine(x, y, v >= 5 ? 1 : .8, Math.sign(x - fromX - SQ / 2) || 1); fx({ k: 'core', x, y, life: .22, c: '255,255,255', s: 1.5 }); }
    if (A.fin === 'R') { fireball(x, y, .6 + v * .05); const M3 = A.gun ? gunMuzzle(A) : [sx(A.f) + SQ / 2, sy(A.f) + SQ / 2], ang = Math.atan2(y - M3[1], x - M3[0]); for (let i = 0; i < 8; i++) { const a = ang + (R() - .5) * 1.1, s2 = 220 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, g: 300, life: .45, s: 3.5, c: '#ffd080' }); }
      fx({ k: 'ring', x, y, life: .5, s: 9, c: 'rgba(255,240,210,.95)' }); for (let i = 0; i < 2; i++) fx({ k: 'smoke', x: x + (R() - .5) * 20, y, vx: (R() - .5) * 20, vy: -40 - R() * 30, life: 1, s: 12, c: '#3a3436' }); K.noise(.45, .3, 300); K.sfx(55, .5, 'sawtooth', .14, -25); K.flash('#ffd9a0', .08); }
    if (A.fin === 'B') { const ang = Math.atan2(sy(A.t) - sy(A.bh), sx(A.t) - sx(A.bh)) + Math.PI / 2; fx({ k: 'cut', x, y, a: ang, life: .42 }); fx({ k: 'streak', x: x - Math.cos(ang) * SQ * 1.25, y: y - Math.sin(ang) * SQ * 1.25, x2: x + Math.cos(ang) * SQ * 1.25, y2: y + Math.sin(ang) * SQ * 1.25, life: .3, c: '225,180,255' }); fx({ k: 'ring', x, y, life: .45, s: 7, c: 'rgba(199,125,255,.9)' }); K.flash('#e8d0ff', .07); fx({ k: 'halves', p: A.cap.p, x, y, a: ang, life: .7 }); K.sfx(2400, .06, 'sine', .04, -1800); K.noise(.05, .08, 6000); }
    if (A.fin === 'N') { fx({ k: 'ring', x, y: y + 20, life: .5, s: 7, c: 'rgba(255,255,255,.85)' }); dust(x, y); dust(x, y, 'rgba(120,100,80,.5)'); K.sfx(50, .3, 'sine', .2, -20); }
    if (A.fin === 'Q') { beam(x, y, '#ffd23f'); fx({ k: 'streak', x: sx(A.f) + SQ / 2, y: sy(A.f) + SQ / 2 - 70, x2: x, y2: y, life: .28, c: '255,215,90' }); for (let i = 0; i < 18; i++) fx({ k: 'spark', x: x + (R() - .5) * SQ * .6, y: y + (R() - .2) * SQ * .4, vx: (R() - .5) * 60, vy: -40 - R() * 90, g: -120, life: .8 + R() * .5, s: 2.5, c: R() < .5 ? '#ffe9a0' : '#ffffff' }); fx({ k: 'ring', x, y, life: .55, s: 10, c: '#ffd23f' }); K.sfx(1100, .35, 'sawtooth', .05, -900); }
    if (A.fin === 'K') { fx({ k: 'ring', x, y: y + 16, life: .55, s: 8, c: '#ffd23f' }); K.sfx(65, .35, 'sine', .18, -20); }
    if (A.fin === 'P') { for (let i = 0; i < 8; i++) { const a = R() * TAU; fx({ k: 'spark', x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, g: 300, life: .3, s: 3, c: '#fff' }); } }
    finHit2(A, x, y, v); A.hitDone = true; impact(A); A.cap = null;
  }
  // slow motion around the hit when something big is taken
  const finSlow = A => { const d = A.tt - A.hitT; if ('RBQ'.includes(A.fin) && d >= 0 && d < .035) return .12; return A.big && Math.abs(d) < .07 ? .5 : 1; };
  // drawing: the victim trembles until hit, the rook's crosshair and shot, the cloak shimmer, the queen's glow
  function drawFinUnder(g, A) {
    if (A.cap && !A.hitDone) { const k = cl(A.tt / A.hitT, 0, 1), j = k * k * 3; drawPiece(g, A.cap.p, sx(A.cap.q) + (R() - .5) * j, sy(A.cap.q) + (R() - .5) * j); }
    const C = A.vq, x = sx(C) + SQ / 2, y = sy(C) + SQ / 2;
    if (A.fin === 'R' && A.tt < .78) { const k = cl(A.tt / .44, 0, 1), r = SQ * (1.6 - ease(k) * 1.05), al = A.tt > .62 ? 1 - (A.tt - .62) / .16 : 1, lock = k >= 1;
      g.save(); g.translate(x, y); g.rotate((1 - ease(k)) * 2.4); g.strokeStyle = lock ? 'rgba(255,40,30,' + al + ')' : 'rgba(255,90,60,' + al * .85 + ')'; g.lineWidth = lock ? 4 : 3;
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(r - 12, 0); g.lineTo(r + 14, 0); g.stroke(); }
      if (lock) { g.fillStyle = 'rgba(255,40,30,' + al + ')'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); } g.restore();
      if (lock && A.tt < .62) txt(g, 'LOCKED', x, y - r - 16, HF(16), 'rgba(255,60,40,' + al + ')', 'center'); }
  }
  function drawFinOver(g, A) {
    const t = A.tt, F = finPos(A), cx = F.x + SQ / 2, cy = F.y + SQ / 2;
    if (A.fin === 'R' && t > .5 && t < .62) { const C = A.vq, x2 = sx(C) + SQ / 2, y2 = sy(C) + SQ / 2, k = (t - .5) / .12, M0 = A.gun ? gunMuzzle(A) : [sx(A.f) + SQ / 2, sy(A.f) + SQ / 2], x1 = M0[0], y1 = M0[1];
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,220,120,.95)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(lp(x1, x2, Math.max(0, k - .35)), lp(y1, y2, Math.max(0, k - .35))); g.lineTo(lp(x1, x2, k), lp(y1, y2, k)); g.stroke(); g.restore(); }
    if (A.fin === 'Q' && t < .58) { const k = Math.min(1, t / .3), gr = g.createRadialGradient(cx, cy, 4, cx, cy, SQ * .9); gr.addColorStop(0, 'rgba(255,220,100,' + .55 * k + ')'); gr.addColorStop(1, 'rgba(255,220,100,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(cx - SQ, cy - SQ, SQ * 2, SQ * 2); g.restore(); }
    if (A.fin === 'B' && t > .14 && t < .4) { const x1 = sx(A.f) + SQ / 2, y1 = sy(A.f) + SQ / 2, x2 = sx(A.bh) + SQ / 2, y2 = sy(A.bh) + SQ / 2, k = cl((t - .14) / .18, 0, 1), fade = t > .32 ? 1 - (t - .32) / .08 : 1;
      g.save(); g.strokeStyle = 'rgba(25,12,35,' + .5 * fade + ')'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(lp(x1, x2, Math.max(0, k - .4)), lp(y1, y2, Math.max(0, k - .4))); g.lineTo(lp(x1, x2, k), lp(y1, y2, k)); g.stroke(); g.restore(); }
    if (A.fin === 'R' && A.gun) drawGun(g, A, F);
    if (F.a <= 0) return;
    g.fillStyle = 'rgba(0,0,0,' + (.26 - Math.min(.16, F.h / 500)) * F.a + ')'; g.beginPath(); g.ellipse(F.x + SQ / 2, F.y + F.h + SQ * .88, SQ * (.32 - Math.min(.12, F.h / 600)), SQ * .075, 0, 0, TAU); g.fill();
    g.save(); g.translate(cx, F.y + SQ * .9); g.rotate(F.rot); drawPiece(g, A.p, -SQ / 2, -SQ * .9, F.s, F.a); g.restore();
  }
  /* ---------- finishers, turned up ---------- */
  // each piece's colour for its finisher
  const FINC = { P: '255,255,255', N: '255,236,200', B: '199,125,255', R: '255,140,50', Q: '255,210,63', K: '255,210,63' };
  // a shockwave: several rings one after another
  function quake(x, y, c, n, s) { for (let i = 0; i < n; i++) setTimeout(() => { if (G) fx({ k: 'ring', x, y, life: .45 + i * .1, s: s - i, c }); }, i * 70); }
  // the extra punch on every finisher hit
  function finHit2(A, x, y, v) {
    const c = FINC[A.fin] || FINC.K, big = v >= 5;
    if (A.fin !== 'P' && A.fin !== 'K' && A.fin !== 'B') fx({ k: 'lines', x, y, life: .2, c, n: 8 + v, s: 1 });
    fx({ k: 'core', x, y, life: .18, c, s: .7 + v * .03 });
    if (A.fin === 'R') { quake(x, y, 'rgba(255,170,70,.6)', 2, 7);
      for (let i = 0; i < 3; i++) { const a = R() * TAU, s2 = 140 + R() * 200; fx({ k: 'chunk', x, y, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2 - 200, g: 1100, life: .9, s: 5 + R() * 8, rot: R() * TAU, vr: (R() - .5) * 20, c: R() < .5 ? LIGHT : DARK }); }
      G.scorch.push({ sq: A.vq, a: 1, r: R() * TAU }); }
    if (A.fin === 'N') { quake(x, y + 20, 'rgba(255,255,255,.6)', 1, 6); G.cracks.push({ sq: A.vq, a: 1, r: R() * TAU });
      for (let i = 0; i < 3; i++) { const a = -Math.PI * (.05 + R() * .9), s2 = 120 + R() * 180; fx({ k: 'chunk', x: x + (R() - .5) * 40, y: y + 24, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, g: 1200, life: .8, s: 4 + R() * 7, rot: R() * TAU, vr: (R() - .5) * 20, c: R() < .5 ? LIGHT : DARK }); } }
    if (A.fin === 'Q') { quake(x, y, 'rgba(255,215,80,.6)', 2, 7); fx({ k: 'strike', x, y, life: .35, c, seed: R() * 99 }); K.flash('#fff6d0', .1); }
    if (A.fin === 'K') { quake(x, y + 16, 'rgba(255,215,80,.6)', 1, 6); G.cracks.push({ sq: A.vq, a: 1, r: R() * TAU }); }
    if (A.fin === 'P') { quake(x, y, 'rgba(255,255,255,.5)', 1, 4); }
  }
  // drawing the new kinds
  function drawFx4(g, q, k, a) {
    if (q.k === 'lines') { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(' + q.c + ',' + a * .45 + ')'; g.lineCap = 'round';
      for (let i = 0; i < q.n; i++) { const an = i / q.n * TAU + (i * 2.3 % 1) * .3, r0 = 34 + ease(k) * 70 + (i * 37 % 24), r1 = r0 + 20 + (i * 53 % 34) * (1 - k); g.lineWidth = 2 + (i % 3) * 1.5; g.beginPath(); g.moveTo(q.x + Math.cos(an) * r0, q.y + Math.sin(an) * r0); g.lineTo(q.x + Math.cos(an) * r1, q.y + Math.sin(an) * r1); g.stroke(); }
      g.restore(); return true; }
    if (q.k === 'core') { const r = (14 + ease(k) * 38) * q.s, gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, 'rgba(255,255,255,' + a * .4 + ')'); gr.addColorStop(.35, 'rgba(' + q.c + ',' + a * .3 + ')'); gr.addColorStop(1, 'rgba(' + q.c + ',0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(q.x - r, q.y - r, r * 2, r * 2); g.restore(); return true; }
    if (q.k === 'xglow') { const r = SQ * .45; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const [w, al] of [[18, .25], [9, .5], [3, 1]]) { g.strokeStyle = 'rgba(' + (w === 3 ? '255,240,255' : q.c) + ',' + al * a + ')'; g.lineWidth = w * (1 + (1 - k) * .5); g.beginPath(); g.moveTo(q.x - r, q.y - r); g.lineTo(q.x + r, q.y + r); g.moveTo(q.x + r, q.y - r); g.lineTo(q.x - r, q.y + r); g.stroke(); }
      g.restore(); return true; }
    if (q.k === 'streak') { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, al] of [[22, .2], [10, .45], [3, .9]]) { g.strokeStyle = 'rgba(' + q.c + ',' + al * a + ')'; g.lineWidth = w * a; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x2, q.y2); g.stroke(); } g.restore(); return true; }
    if (q.k === 'strike') { if (Math.sin(q.t * 90) < -.3) return true; const top = q.y - SQ * 2.2, n = 8; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, al, col] of [[10, .2, q.c], [5, .45, q.c], [2, .85, '255,255,255']]) { g.strokeStyle = 'rgba(' + col + ',' + al * a + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(q.x + Math.sin(q.seed) * 30, top);
        for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(q.x + Math.sin(q.seed * 3 + i * 2.1) * 26 * (1 - t), lp(top, q.y, t)); } g.stroke(); }
      g.restore(); return true; }
    return false;
  }
  // the impact frame: for a split second the board goes dark around a burst of light
  function drawImpactFrame(g) {
    const I = G.ifr; if (!I || I.t > (I.big ? .1 : .07)) return; const a = 1 - I.t / (I.big ? .1 : .07), r = SQ * (1.1 + I.t * 8);
    g.save(); g.beginPath(); g.rect(BX, BY, SQ * 8, SQ * 8); g.clip(); const gr = g.createRadialGradient(I.x, I.y, r * .3, I.x, I.y, r * 2.2);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.35, 'rgba(10,6,16,' + a * .16 + ')'); gr.addColorStop(1, 'rgba(10,6,16,' + a * .26 + ')'); g.fillStyle = gr; g.fillRect(BX, BY, SQ * 8, SQ * 8); g.restore();
  }
  // the rook's red laser sight while it aims
  function drawLaser(g, A) {
    if (A.fin !== 'R' || A.tt > .5 || (A.gun && A.tt < .14)) return; const M0 = A.gun ? gunMuzzle(A) : [sx(A.f) + SQ / 2, sy(A.f) + SQ / 2 - 8], x1 = M0[0], y1 = M0[1], x2 = sx(A.vq) + SQ / 2, y2 = sy(A.vq) + SQ / 2, k = cl(A.tt / .2, 0, 1), fl = A.tt > .44 ? (Math.sin(A.tt * 120) > 0 ? 1 : .3) : .7;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, al] of [[8, .18], [2, .9]]) { g.strokeStyle = 'rgba(255,40,30,' + al * fl + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(lp(x1, x2, k), lp(y1, y2, k)); g.stroke(); }
    g.fillStyle = 'rgba(255,60,40,' + fl + ')'; g.beginPath(); g.arc(lp(x1, x2, k), lp(y1, y2, k), 4, 0, TAU); g.fill(); g.restore();
  }
  /* ---------- fourth round: piece styles, castling, promotion, forks ---------- */
  // how each piece moves when it isn't taking anything: base time and hop height
  const STY = { P: { d: .13, h: 14 }, N: { d: .24, h: 46 }, B: { d: .15, h: 6 }, R: { d: .13, h: 0 }, Q: { d: .17, h: 16 }, K: { d: .2, h: 18 } };
  // faded copies left behind as a piece moves
  function ghost(p, x, y, c) { if (G) G.ghosts.push({ p, x, y, t: 0, c }); }
  function moveStyle(A, dt) {
    const [x, y, hk, k] = animPos(A), L = A.p[1], dir = Math.sign(sx(A.t) - sx(A.f)) || 1;
    A.gt = (A.gt || 0) + dt;
    if ((L === 'B' || L === 'Q') && A.gt > .025) { A.gt = 0; ghost(A.p, x, y, L === 'B' ? '199,125,255' : '255,210,63'); if (L === 'Q' && R() < .6) fx({ k: 'spark', x: x + SQ / 2 + (R() - .5) * 30, y: y + SQ / 2 + (R() - .5) * 30, vx: 0, vy: -40, g: 0, life: .35, s: 3, c: '#ffe680' }); }
    if (L === 'R' && k > .05 && k < .92 && R() < .5) { for (let i = 0; i < 1; i++) fx({ k: 'spark', x: x + SQ / 2 - dir * 18 + (R() - .5) * 20, y: y + SQ * .9, vx: -dir * (60 + R() * 140), vy: -60 - R() * 120, g: 600, life: .3, s: 2.5, c: R() < .5 ? '#ffb040' : '#fff0a0' }); if (R() < .4) fx({ k: 'smoke', x: x + SQ / 2, y: y + SQ * .9, vx: 0, vy: -20, life: .5, s: 6, c: 'rgba(120,110,100,.35)' }); }
    if (L === 'N' && !A.kick && k > .08) { A.kick = 1; dust(sx(A.f) + SQ / 2, sy(A.f) + SQ / 2, 'rgba(150,130,100,.4)'); K.sfx(300, .15, 'triangle', .04, 300); }
    if (L === 'P' && !A.kick && k > .05) { A.kick = 1; K.sfx(520, .04, 'triangle', .03); }
  }
  function stepGhosts(dt) { if (!G) return; for (const q of G.ghosts) q.t += dt; G.ghosts = G.ghosts.filter(q => q.t < .22); }
  function drawGhosts(g) { for (const q of G.ghosts) { const a = (1 - q.t / .22) * .35; drawPiece(g, q.p, q.x, q.y, 1, a); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(' + q.c + ',' + a * .25 + ')'; g.beginPath(); g.arc(q.x + SQ / 2, q.y + SQ / 2, SQ * .3, 0, TAU); g.fill(); g.restore(); } }
  // the squash before take-off and the stretch in the air
  function moveSquash(A) { const k = Math.min(1, A.k), pre = k < .14 ? Math.sin(k / .14 * Math.PI) * .12 : 0, st = k > .1 && k < .6 ? Math.sin((k - .1) / .5 * Math.PI) * .08 : 0; return [1 + pre - st * .5, 1 - pre + st]; }
  // castling: the rook leaps over the king
  function castleRook(g, p, from, to, A) {
    const k = cl((Math.min(1, A.k) - .12) / .76, 0, 1), u = inOut(k), h = Math.sin(k * Math.PI) * 62, x = lp(sx(from), sx(to), u), y = lp(sy(from), sy(to), u);
    g.fillStyle = 'rgba(0,0,0,' + (.25 - h / 500) + ')'; g.beginPath(); g.ellipse(x + SQ / 2, y + SQ * .88, SQ * (.32 - h / 700), SQ * .075, 0, 0, TAU); g.fill();
    g.save(); g.translate(x + SQ / 2, y - h + SQ * .9); g.rotate(Math.sign(sx(to) - sx(from)) * Math.sin(k * Math.PI) * .35); drawPiece(g, p, -SQ / 2, -SQ * .9, 1 + h / 400); g.restore();
  }
  function castleFx(A) {
    const e = rowOf(A.f) * 8, rq = A.cs === 'k' ? e + 5 : e + 3, kx = sx(A.t) + SQ / 2, ky = sy(A.t) + SQ / 2, rx = sx(rq) + SQ / 2;
    for (const [x, d] of [[kx, 0], [rx, 80]]) setTimeout(() => { if (G) { fx({ k: 'ring', x, y: ky + 18, life: .5, s: 5, c: 'rgba(255,215,80,.75)' }); dust(x, ky); } }, d);
    const x0 = Math.min(kx, rx) - SQ * .5, x1 = Math.max(kx, rx) + SQ * .5;
    for (let i = 0; i < 16; i++) fx({ k: 'chunk', x: lp(x0, x1, R()), y: ky + SQ * .4, vx: (R() - .5) * 30, vy: -120 - R() * 160, g: 500, life: .7, s: 4 + R() * 5, rot: R() * TAU, vr: (R() - .5) * 8, c: R() < .5 ? '#d8c08a' : '#b09060' });
    G.wall = { x0, x1, y: ky, t: 0 };
    say('CASTLED!', (kx + rx) / 2, ky - 50, '#ffd23f', 22); sBell(392, [0, 7, 12]); sThump(.2);
  }
  // a short golden rampart that rises and fades between king and rook
  function drawWall(g) { const W = G.wall; if (!W || W.t > .9) return; const k = W.t / .9, h = SQ * .55 * ease(Math.min(1, W.t / .2)) * (1 - Math.max(0, k - .6) / .4), a = 1 - k;
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, W.y + SQ * .45 - h, 0, W.y + SQ * .45); gr.addColorStop(0, 'rgba(255,215,80,0)'); gr.addColorStop(1, 'rgba(255,215,80,' + a * .45 + ')'); g.fillStyle = gr; g.fillRect(W.x0, W.y + SQ * .45 - h, W.x1 - W.x0, h);
    g.strokeStyle = 'rgba(255,230,140,' + a * .8 + ')'; g.lineWidth = 2; for (let x = W.x0 + 12; x < W.x1; x += 24) { g.beginPath(); g.moveTo(x, W.y + SQ * .45); g.lineTo(x, W.y + SQ * .45 - h); g.stroke(); } g.restore(); }
  // promotion: the pawn rises, spins, and turns into its new piece
  function startProm(A) { G.prom = { sq: A.t, from: A.promo.from, to: A.promo.to, t: 0, done: 0 }; sRise(.4); }
  function stepProm(dt) { const P2 = G.prom; if (!P2) return; P2.t += dt * 1.3; const x = sx(P2.sq) + SQ / 2, y = sy(P2.sq) + SQ / 2;
    if (P2.t > .2 && R() < .5) fx({ k: 'spark', x: x + (R() - .5) * 40, y: y + 20, vx: 0, vy: -120 - R() * 80, g: 0, life: .4, s: 3, c: '#ffe680' });
    if (!P2.done && P2.t >= .5) { P2.done = 1; beam(x, y, '#ffd23f'); sparkle(x, y, '#ffe680', 22); fx({ k: 'ring', x, y, life: .5, s: 6, c: 'rgba(255,215,80,.8)' }); sBell(523, [0, 4, 7, 12, 16], .06, .08); K.shake(4);
      say({ Q: 'QUEEN!', R: 'ROOK!', B: 'BISHOP!', N: 'KNIGHT!' }[P2.to[1]] || 'PROMOTED!', x, y - 54, '#ffd23f', 24); }
    if (P2.t > .8) G.prom = null; }
  function drawProm(g, P2) {
    const t = P2.t, x = sx(P2.sq), y = sy(P2.sq), rise = t < .2 ? ease(t / .2) * 26 : t < .5 ? 26 : 26 * (1 - ease((t - .5) / .3)), spin = t > .2 && t < .5 ? Math.cos((t - .2) / .3 * Math.PI * 4) : 1, p = t < .35 ? P2.from : P2.to, pop = t > .5 ? 1 + .3 * (1 - ease((t - .5) / .3)) : 1, glow = t < .5 ? Math.min(1, t / .3) : 1 - (t - .5) / .3;
    const gr = g.createRadialGradient(x + SQ / 2, y + SQ / 2 - rise, 4, x + SQ / 2, y + SQ / 2 - rise, SQ * .8); gr.addColorStop(0, 'rgba(255,225,120,' + glow * .55 + ')'); gr.addColorStop(1, 'rgba(255,225,120,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - SQ * .3, y - SQ * .3 - rise, SQ * 1.6, SQ * 1.6); g.restore();
    g.save(); g.translate(x + SQ / 2, y + SQ * .9 - rise); g.scale(Math.max(.06, Math.abs(spin)) * pop, pop); drawPiece(g, p, -SQ / 2, -SQ * .9);
    if (t > .2 && t < .55) { g.globalCompositeOperation = 'lighter'; drawPiece(g, p, -SQ / 2, -SQ * .9, 1, Math.min(1, glow) * .6); } g.restore();
  }
  // forks: the board pulses to a beat for a few bars
  const BEAT = 60 / 128;
  // a fork that dances plays one of the dance songs, and the pulse, the dance and the camera follow its beat
  function startFork(sq, ts) {
    // only a real knight fork dances: the knight hits two or more worthwhile pieces and nothing can take it
    // safe: nothing attacks it, or it's defended and only bigger pieces (or the king) attack it, so taking it loses material
    // a piece already dancing here (it started the moment the move was made, or it just cashed in its fork) keeps its dance going
    if (G.fork && G.fork.music && G.fork.sq === sq) return;
    const pc = G.P.b[sq], kn = !!pc && 'NBR'.includes(pc[1]) && risk(G.P, sq, pc[0]) === 0;
    const D = kn ? pickDance() : null, dbt = D ? 60 / D.bpm : 0;
    G.fork = kn ? { sq, ts, t: -D.first, n: -1, h: -1, bt: dbt, nb: Math.round(6.6 / dbt), music: true, c: pc[0], p: pc, song: D.id, first: D.first } : { sq, ts, t: 0, n: -1, h: -1, bt: BEAT, nb: 8 };
    if (kn) { playDance(D); moment(75, 'FORK!', '#ff7ad9'); }
    say('FORK!', sx(sq) + SQ / 2, sy(sq) - 10, '#ff7ad9', 26);
  }
  // the other music stays down under a dance song, and comes back in just before the dance ends so there is no gap
  function forkDuck() { const F = G && G.fork; if (!F || !F.music) return false; return !!F.champ || F.t < 0 || (F.nb - F.t / F.bt) * F.bt > .9; }
  function stepFork(dt) {
    const F = G.fork; if (!F) return;
    // the dancer is gone (a Chaos bomb, a shove): so is the dance
    if (F.music && !G.anim && G.P.b[F.sq] !== F.p) { G.fork = null; stopGood(); return; }
    // the dance follows the song itself, so the hops land exactly on the beats you hear
    const at = F.music ? danceTime() : null; if (at != null) F.t = at - F.first; else F.t += dt; if (F.t < 0) return; const n = Math.floor(F.t / F.bt), h = Math.floor(F.t / (F.bt / 2));
    if (F.champ) { const C = F.champ; if (!G.anim) C.t += dt;
      // the moment it lands: the title, the haul and a fanfare
      if (!C.intro && C.t > 0) { C.intro = true; const x = sx(F.sq) + SQ / 2, y = sy(F.sq) + SQ / 2; say('FORK COMPLETE!', x, y - 70, '#ffd23f', 30); say('+' + C.v, x + 40, y - 30, '#9fe870', 26); burst(x, y, ['#ffd23f', '#ff7ad9', '#7fd8ff', '#9fe870'], 40, 260); sBell(392, [0, 4, 7, 12], .07, .07); K.shake(4); }
      // a safety stop if nobody moves for a long time
      if (C.t > 45) { G.fork = null; stopGood(); return; } }
    if (n >= F.nb) { G.fork = null; stopGood(); return; }
    if (n > F.n) { F.n = n; G.punch = { x: sx(F.sq) + SQ / 2, y: sy(F.sq) + SQ / 2, t: 0, a: .0035 };
      // confetti on every bar of the champion's celebration
      if (F.champ && F.champ.t > .6 && n % 4 === 0) { const x = sx(F.sq) + SQ / 2, y = sy(F.sq); burst(x, y, ['#ffd23f', '#ff7ad9', '#7fd8ff', '#9fe870', '#ffffff'], 26, 200); }
      // the built-in beat, only when there's no music
      if (!F.music) { const v = n === 7 ? .05 : .09; K.sfx(150, .14, 'sine', v, -110); if (n % 2 === 1) K.noise(.06, .03, 1800); if (n % 4 === 0) K.sfx(n === 0 ? 110 : 98, .35, 'triangle', .04); } }
    if (h > F.h) { F.h = h; if (!F.music && h % 2 === 1) K.noise(.025, .025, 7000); }
  }
  // while a piece dances to the music, the camera pumps in and out on every beat
  function danceZoom() {
    const F = G && G.fork; if (!F || !F.music || F.t < 0) return null;
    const t = F.t, ph = (t % F.bt) / F.bt, n = Math.floor(t / F.bt), end = F.nb * F.bt, fade = Math.min(1, t / .4) * Math.min(1, Math.max(0, (end - t) / .6));
    // in hard on the beat, easing back out before the next one; every other beat hits a bit harder
    const z = (.05 + .04 * Math.exp(-ph * 6) * (n % 2 ? 1 : .7)) * fade;
    const x = sx(F.sq) + SQ / 2, y = sy(F.sq) + SQ / 2, cx = lp(x, BX + SQ * 4, .45), cy = lp(y, BY + SQ * 4, .45);
    // the champion gets the camera: it closes in and brings the piece towards the middle so its trophy is never cut off at the edge
    // if the reply is played on this device it eases back out after a moment, so the whole board is in view to move on
    const C = F.champ; if (C) { const reply = (G.turn === 'w' || G.turn === 'b' || G.turn === 'c') && mine(seatOf()) && !G.reel, out = reply ? ease(Math.min(1, Math.max(0, (C.t - 2.2) / .6))) : 0; if (out >= 1) return null;
      const k = ease(Math.min(1, C.t / .5)) * (1 - out); return [lp(cx, x, k), lp(cy, y - SQ * .3, k), 1 + z * (1 - out) + .16 * k, lp(cx, lp(x, BX + SQ * 4, .3), k), lp(cy, lp(y, BY + SQ * 4, .3), k)]; }
    return [cx, cy, 1 + z, cx, cy];
  }
  // how strongly a square glows on the current beat
  function forkGlow(s) { const F = G.fork; if (!F || F.t < 0) return 0; const ph = (F.t % F.bt) / F.bt, fade = 1 - F.t / (F.nb * F.bt), d = Math.hypot(colOf(s) - colOf(F.sq), rowOf(s) - rowOf(F.sq)), amp = Math.exp(-ph * 5) * fade;
    return (F.ts.includes(s) ? amp * 1.6 : 0) + amp * Math.exp(-Math.pow(d - ph * 9, 2) * .7) * (F.music ? 1.2 : .7) + (F.music ? amp * .35 : 0); }
  function drawForkFrame(g) { const F = G.fork; if (!F || F.t < 0) return; const ph = (F.t % F.bt) / F.bt, a = Math.exp(-ph * 5) * (1 - F.t / (F.nb * F.bt));
    g.save(); g.strokeStyle = 'rgba(255,122,217,' + a * .7 + ')'; g.lineWidth = 3 + a * 4; rr(g, BX - 3, BY - 3, SQ * 8 + 6, SQ * 8 + 6, 8); g.stroke(); g.restore(); }
  /* ---------- softer, richer shapes for smoke, blobs, rings and the light beam ---------- */
  // a soft lumpy puff in a colour, made once and reused
  const PUFF = {};
  function puff(c) {
    if (PUFF[c]) return PUFF[c]; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    x.fillStyle = c; x.fillRect(0, 0, 64, 64); x.globalCompositeOperation = 'destination-in';
    for (const [px, py, r, al] of [[32, 32, 30, .9], [22, 28, 18, .7], [42, 26, 17, .7], [36, 42, 16, .6], [24, 40, 14, .5]]) { const gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(255,255,255,' + al + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }
    return (PUFF[c] = cv);
  }
  // a shockwave: a soft glowing band with a bright leading edge
  function drawRing(g, q, k, a) {
    const r = 20 + ease(k) * 130, w = Math.max(1.5, q.s * 1.1 * (1 - k * .6)), x = q.x, y = q.y;
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(x, y, Math.max(0, r - w * 2.5), x, y, r + w); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.75, 'rgba(255,255,255,' + a * .06 + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r + w, 0, TAU); g.fill();
    g.globalAlpha = a * .2; g.strokeStyle = q.c; g.lineWidth = w * 2; g.beginPath(); g.arc(x, y, r - w * .4, 0, TAU); g.stroke();
    g.globalAlpha = a; g.lineWidth = Math.max(1.2, w * .45); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.globalAlpha = a * .5; g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r + w * .2, 0, TAU); g.stroke();
    g.restore();
  }
  // the pillar of light (promotions and the queen's strike)
  function drawBeam(g, q, k, a) {
    const x = q.x, y = q.y, top = y - SQ * 3.4, H = y - top, inA = Math.min(1, k / .12), fade = k < .6 ? 1 : 1 - (k - .6) / .4, w = SQ * (.18 + .55 * ease(Math.min(1, k / .25))) * (k > .5 ? 1 - (k - .5) * .9 : 1), sh = 1 + Math.sin(q.t * 40) * .06;
    g.save(); g.globalCompositeOperation = 'lighter';
    // the tall soft glow, fading out towards the top
    const vg = g.createLinearGradient(0, top, 0, y); vg.addColorStop(0, 'rgba(255,215,90,0)'); vg.addColorStop(.55, 'rgba(255,215,90,' + .42 * fade * inA + ')'); vg.addColorStop(1, 'rgba(255,225,120,' + .62 * fade * inA + ')');
    g.fillStyle = vg; g.beginPath(); g.moveTo(x - w * .5 * sh, top); g.lineTo(x + w * .5 * sh, top); g.lineTo(x + w * 1.1 * sh, y); g.lineTo(x - w * 1.1 * sh, y); g.fill();
    // the bright core
    const cg = g.createLinearGradient(0, top, 0, y); cg.addColorStop(0, 'rgba(255,255,255,0)'); cg.addColorStop(.5, 'rgba(255,250,220,' + .7 * fade * inA + ')'); cg.addColorStop(1, 'rgba(255,255,255,' + .95 * fade * inA + ')');
    g.fillStyle = cg; g.fillRect(x - w * .16, top, w * .32, H);
    // halos rising up the pillar
    for (let i = 0; i < 3; i++) { const u = ((q.t * 1.4 + i / 3) % 1), yy = y - u * H * .9, al = (1 - u) * .5 * fade; g.strokeStyle = 'rgba(255,235,160,' + al + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, yy, w * (1.05 - u * .4), w * .22, 0, 0, TAU); g.stroke(); }
    // light motes drifting up
    for (let i = 0; i < 10; i++) { const u = ((q.t * (.8 + (i % 4) * .2) + i * .13) % 1), mx = x + Math.sin(i * 7.3 + q.t * 3) * w * .7, my = y - u * H; g.fillStyle = 'rgba(255,245,200,' + (1 - u) * .8 * fade + ')'; g.fillRect(mx - 1.5, my - 1.5, 3, 3); }
    // the pool of light on the board
    const pg = g.createRadialGradient(x, y + SQ * .3, 0, x, y + SQ * .3, SQ * .9); pg.addColorStop(0, 'rgba(255,230,140,' + .5 * fade * inA + ')'); pg.addColorStop(1, 'rgba(255,230,140,0)');
    g.fillStyle = pg; g.save(); g.translate(x, y + SQ * .3); g.scale(1, .35); g.beginPath(); g.arc(0, 0, SQ * .9, 0, TAU); g.restore(); g.fill();
    // the first strike: a white flash
    if (k < .1) { g.fillStyle = 'rgba(255,255,255,' + (1 - k / .1) * .8 + ')'; g.fillRect(x - 3, top, 6, H); }
    g.restore();
  }
  function drawFx5(g, q, k, a) {
    if (q.k === 'ring') { drawRing(g, q, k, a); return true; }
    if (q.k === 'zap') return drawZap(g, q, k, a);
    if (q.k === 'flare') return drawFlare(g, q, k, a);
    if (q.k === 'crown') { g.save(); g.globalAlpha = Math.min(1, a * 2); g.translate(q.x, q.y); g.rotate(q.rot + q.vr * q.t); drawPiece(g, q.p, -SQ / 2, -SQ / 2, q.s); g.restore(); return true; }
    if (q.k === 'cut') { const L = SQ * 1.35 * Math.min(1, k * 7); g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.globalAlpha = a; g.strokeStyle = 'rgba(199,125,255,.6)'; g.lineWidth = 12 * a + 1; g.lineCap = 'round'; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 4 * a + .5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore(); return true; }
    if (q.k === 'halves') { for (const sd of [-1, 1]) { const d = ease(k) * 16 * sd, fall = k * k * 30; g.save(); g.globalAlpha = 1 - k; g.translate(q.x, q.y); g.rotate(q.a); g.beginPath(); g.rect(-SQ, sd < 0 ? -SQ : 0, SQ * 2, SQ); g.clip(); g.translate(0, d); g.rotate(-q.a); g.translate(0, fall); g.rotate(sd * k * .4); drawPiece(g, q.p, -SQ / 2, -SQ / 2); g.restore(); } return true; }
    if (q.k === 'beam') { drawBeam(g, q, k, a); return true; }
    if (q.k === 'smoke') { const r = q.s * (1 + k) * 1.5, rot = (q.rot = (q.rot ?? R() * TAU) + .004); g.save(); g.globalAlpha = a * .7; g.translate(q.x, q.y); g.rotate(rot + k * .6); g.drawImage(puff(q.c), -r, -r, r * 2, r * 2); g.restore(); return true; }
    if (q.k === 'blob') { const r = q.s; g.save(); g.globalAlpha = a; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, r, 0, TAU); g.fill();
      g.globalAlpha = a * .25; g.fillStyle = '#000'; g.beginPath(); g.arc(q.x + r * .2, q.y + r * .25, r * .75, 0, TAU); g.fill();
      g.globalAlpha = a * .7; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(q.x - r * .35, q.y - r * .4, r * .32, r * .18, -.6, 0, TAU); g.fill(); g.restore(); return true; }
    return false;
  }
  /* ---------- check and checkmate ---------- */
  // check: once the move lands, a red shock runs from the attacker to the king, the king flinches, and CHECK stamps down
  function stepCheck(dt) {
    const C = G.chk; if (!C || G.anim) return; C.t += dt;
    if (!C.on) { C.on = 1; const kx = sx(C.sq) + SQ / 2, ky = sy(C.sq) + SQ / 2;
      sAlarm(); K.shake(4);
      fx({ k: 'ring', x: kx, y: ky, life: .5, s: 5, c: '#ff4a3a' }); setTimeout(() => { if (G) fx({ k: 'ring', x: kx, y: ky, life: .5, s: 4, c: '#ff8a6a' }); }, 90);
      for (const q of C.from) fx({ k: 'zap', x: sx(q) + SQ / 2, y: sy(q) + SQ / 2, x2: kx, y2: ky, life: .35, seed: R() * 99 });
      for (let i = 0; i < 10; i++) { const a = R() * TAU; fx({ k: 'spark', x: kx, y: ky, vx: Math.cos(a) * 180, vy: Math.sin(a) * 180, g: 200, life: .35, s: 3, c: '#ff8a6a' }); } }
    if (C.t > 1.4) C.stamp = 0;
  }
  // the king's flinch away from the attacker
  function chkRecoil(s) { const C = G && G.chk; if (!C || !C.on || s !== C.sq || C.t > .6 || !C.from.length) return [0, 0]; const f = C.from[0], dx = colOf(s) - colOf(f), dy = rowOf(s) - rowOf(f), L = Math.hypot(dx, dy) || 1, k = Math.sin(C.t * 22) * Math.exp(-C.t * 7) * 7;
    return [(flip ? -dx : dx) / L * k, (flip ? -dy : dy) / L * k]; }
  function drawCheck(g) {
    const C = G.chk; if (!C || !C.on || C.t > 1.3) return; const x = sx(C.sq) + SQ / 2, y = sy(C.sq) - 18, k = ease(Math.min(1, C.t / .16)), sc = 1 + (1 - k) * 1.4, a = C.t > 1 ? 1 - (C.t - 1) / .3 : 1;
    g.save(); g.globalAlpha = a; g.translate(cl(x, BX + 70, BX + SQ * 8 - 70), Math.max(BY + 22, y)); g.rotate(-.08); g.scale(sc, sc);
    rr(g, -62, -19, 124, 38, 8); g.fillStyle = 'rgba(40,6,6,.82)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ff4a3a'; g.stroke();
    txt(g, 'CHECK', 0, 1, HF(24), '#ff6a5a', 'center'); g.restore();
  }
  // checkmate, in five beats: the camera pushes in on the king, energy gathers, lightning strikes, the king shatters,
  // CHECKMATE stamps down letter by letter, and the winning side's pieces jump for joy
  const MATE_END = 2.9;
  function stepMate(dt) {
    const M = G.mate; if (!M || G.anim) return; const t0 = M.t; M.t += dt; const on = x => t0 < x && M.t >= x, x = sx(M.sq) + SQ / 2, y = sy(M.sq) + SQ / 2;
    if (on(.001)) { sThump(.4); sRise(.95); }
    if (on(.3)) sThump(.32);
    // energy streaks in towards the king
    const [px, py] = mateAtk(M);
    if (M.t > .35 && M.t < .95) for (let i = 0; i < 2; i++) { const a = R() * TAU, d = SQ * (1 + R() * .8); fx({ k: 'spark', x: px + Math.cos(a) * d, y: py + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.4, vy: -Math.sin(a) * d * 2.4, g: 0, life: .4, s: 2.5, c: R() < .5 ? '#ff5a4a' : '#ffd23f' }); }
    if (on(1.0)) {
      for (let i = 0; i < 3; i++) fx({ k: 'strike', x: x + (i - 1) * 10, y, life: .4, c: i === 1 ? '255,255,255' : '255,90,70', seed: R() * 99 });
      for (let i = 0; i < 2; i++) fx({ k: 'zap', x: px, y: py, x2: x, y2: y, life: .45, seed: R() * 99 });
      K.flash('#ffffff', .3); K.shake(16); sBoom(true); sShatter();
      shatter(M.p, M.sq); for (let i = 0; i < 14; i++) { const a = R() * TAU, v = 160 + R() * 320; fx({ k: 'chunk', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 240, g: 1100, life: 1, s: 4 + R() * 7, rot: R() * TAU, vr: (R() - .5) * 20, c: M.p[0] === 'w' ? '#f4f1e8' : '#2a2a2a' }); }
      fx({ k: 'ring', x, y, life: .6, s: 8, c: '#ff5a4a' }); setTimeout(() => { if (G) fx({ k: 'ring', x, y, life: .7, s: 6, c: '#ffd23f' }); }, 90);
      fx({ k: 'flare', x, y, life: .4, c: '255,240,200', s: 2.4 });
      G.wave = { sq: M.sq, t: 0, w: 1.4 }; G.scorch.push({ sq: M.sq, a: 1, r: R() * TAU }); G.cracks.push({ sq: M.sq, a: 1, r: R() * TAU });
    }
    for (let i = 0; i < 9; i++) if (on(1.25 + i * .06)) { sThump(.16); sNoise(0, .05, 'bandpass', 1800, 2, .06); }
    if (on(1.85)) { sBell(523, [0, 4, 7, 12, 16, 19], .07, .07); }
    if (M.t > 1.85 && M.t < 2.7 && R() < .35) { const q = Math.floor(R() * 64), c = ['#ffd23f', '#c77dff', '#81b64c', '#ffffff'][Math.floor(R() * 4)]; sparkle(sx(q) + SQ / 2, sy(q) + SQ / 2, c, 6); }
    if (M.t > MATE_END) { G.mate = null; G.over.t = 0; G.pend = null; G.mateDone = M; }
  }
  // the camera: in on the king, then back out with a little overshoot when it shatters
  // where the camera looks: first the piece that gives mate, then a quick swing to the king as lightning strikes
  const mateAtk = M => { const q = M.from && M.from.length ? M.from[0] : M.sq; return [sx(q) + SQ / 2, sy(q) + SQ / 2]; };
  function mateCam(M) {
    const t = M.t, [ax, ay] = mateAtk(M), kx = sx(M.sq) + SQ / 2, ky = sy(M.sq) + SQ / 2;
    const mid = (x, y, k) => [lp(x, BX + SQ * 4, k * .8), lp(y, BY + SQ * 4, k * .8)];
    if (t < .45) { const e = ease(t / .45); return [ax, ay, 1 + .3 * e, ...mid(ax, ay, e)]; }
    if (t < .9) return [ax, ay, 1.3 + (t - .45) * .05, ...mid(ax, ay, 1)];
    if (t < 1.0) { const k = ease((t - .9) / .1), fx2 = lp(ax, kx, k), fy2 = lp(ay, ky, k); return [fx2, fy2, lp(1.32, 1.22, k), ...mid(fx2, fy2, 1)]; }
    if (t < 1.6) { const k = (t - 1) / .6, e = 1 - ease(k); return [kx, ky, 1 + .22 * e - Math.sin(k * Math.PI) * .025, ...mid(kx, ky, e)]; }
    return null;
  }
  function mateZoom() { const M = G.mate; return M ? mateCam(M) : null; }
  // the blackout: the whole screen goes dark except a spotlight on the piece giving mate (and a faint red glow on the doomed king)
  function drawMateBlackout(g) {
    const M = G.mate; if (!M) return; const t = M.t, a = t < .3 ? ease(t / .3) * .94 : t < .95 ? .94 : Math.max(0, .94 * (1 - (t - .95) / .45)); if (a <= .01) return;
    const C = mateCam(M) || [0, 0, 1], scr = (x, y) => camScr(C, x, y), [ax, ay] = scr(...mateAtk(M)), [kx, ky] = scr(sx(M.sq) + SQ / 2, sy(M.sq) + SQ / 2), r = SQ * .72 * C[2], v = K.view;
    const gr = g.createRadialGradient(ax, ay, r * .55, ax, ay, r * 1.5); gr.addColorStop(0, 'rgba(4,2,8,0)'); gr.addColorStop(1, 'rgba(4,2,8,' + a + ')');
    g.save(); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    // the beam of light from above
    g.globalCompositeOperation = 'lighter'; const bg2 = g.createLinearGradient(0, v.y0, 0, ay + r); bg2.addColorStop(0, 'rgba(255,240,200,0)'); bg2.addColorStop(1, 'rgba(255,240,200,' + .16 * a + ')');
    g.fillStyle = bg2; g.beginPath(); g.moveTo(ax - r * .3, v.y0); g.lineTo(ax + r * .3, v.y0); g.lineTo(ax + r, ay + r * .5); g.lineTo(ax - r, ay + r * .5); g.fill();
    // the king, barely visible, glowing red
    const kg = g.createRadialGradient(kx, ky, 2, kx, ky, r * .9); kg.addColorStop(0, 'rgba(255,40,30,' + .3 * a * (.6 + .4 * Math.sin(t * 12)) + ')'); kg.addColorStop(1, 'rgba(255,40,30,0)'); g.fillStyle = kg; g.fillRect(kx - r, ky - r, r * 2, r * 2);
    g.restore();
  }
  // the doomed king: shaking harder and harder, cracks spreading, a red glow pulsing; gone once it shatters
  function drawMateKing(g, M) {
    const t = M.t; if (t >= 1.0) return; const x = sx(M.sq), y = sy(M.sq), tr = Math.min(1, t / .9) * 3.5;
    g.save(); g.translate(x + SQ / 2 + (R() - .5) * tr, y + SQ * .9 + (R() - .5) * tr); drawPiece(g, M.p, -SQ / 2, -SQ * .9);
    const ck = Math.min(1, t / .9); g.strokeStyle = M.p[0] === 'w' ? 'rgba(60,30,20,.9)' : 'rgba(255,120,80,.95)'; g.lineWidth = 1.8; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { let px = (i - 2.5) * 5, py = -SQ * .55; g.beginPath(); g.moveTo(px, py); const n = Math.ceil(ck * 6); for (let j = 0; j < n; j++) { px += Math.sin(i * 3.7 + j * 2.3) * 6; py += 6.5; g.lineTo(px, py); } g.stroke(); }
    g.globalCompositeOperation = 'lighter'; drawPiece(g, M.p, -SQ / 2, -SQ * .9, 1, (.2 + .3 * Math.max(0, Math.sin(t * 14))) * ck); g.restore();
  }
  // a winning piece's joyful hop, rolling across the board in a wave
  function mateHop(s, p) { const M = G.mate; if (!M || M.t < 1.85 || !G.over || p[0] !== G.over.win) return 0; const t = M.t - 1.85 - (colOf(s) + rowOf(s)) * .035; return t > 0 && t < .9 ? Math.abs(Math.sin(t * Math.PI * 3.3)) * 12 * (1 - t / .9) : 0; }
  // the spotlight, the gathering ring and the bolts from the attackers
  function drawMate(g) {
    const M = G.mate; if (!M) return; const t = M.t, x = sx(M.sq) + SQ / 2, y = sy(M.sq) + SQ / 2, [px, py] = mateAtk(M);
    g.save(); g.beginPath(); g.rect(BX, BY, SQ * 8, SQ * 8); g.clip();
    // the attacker charges up: a ring closing in and a pulsing glow
    if (t < 1.0) { const k = Math.min(1, Math.max(0, (t - .3) / .65)); if (k > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,210,90,' + (.3 + .5 * k) + ')'; g.lineWidth = 2 + k * 3; g.beginPath(); g.arc(px, py, SQ * (1.2 - k * .75), 0, TAU); g.stroke(); const pg = g.createRadialGradient(px, py, 4, px, py, SQ * .9); pg.addColorStop(0, 'rgba(255,220,120,' + .35 * k * (.6 + .4 * Math.sin(t * 20)) + ')'); pg.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = pg; g.fillRect(px - SQ, py - SQ, SQ * 2, SQ * 2); g.restore(); } }
    if (t > .88 && t < 1.0) M.from.forEach((q, i) => bolt(g, sx(q) + SQ / 2, sy(q) + SQ / 2, x, y, i + 3));
    g.restore();
  }
  // CHECKMATE stamping down one letter at a time, fixed on screen above the board
  function drawMateText(g) {
    const M = G.mate || (G.mateDone && G.over && G.over.t < .6 ? { t: MATE_END + G.over.t } : null); if (!M || M.t < 1.25) return;
    const word = 'CHECKMATE', cx = BX + SQ * 4, cy = BY + SQ * 4, fade = M.t > MATE_END ? Math.max(0, 1 - (M.t - MATE_END) / .6) : 1;
    g.save(); g.font = HF(66, 900); g.textAlign = 'center'; g.textBaseline = 'middle'; const W = g.measureText(word).width; let px = cx - W / 2;
    // a dark band behind the letters
    g.globalAlpha = fade * Math.min(1, (M.t - 1.25) * 4) * .7; g.fillStyle = '#0c0810'; g.fillRect(BX, cy - 46, SQ * 8, 92); g.globalAlpha = 1;
    for (let i = 0; i < word.length; i++) { const ch = word[i], w = g.measureText(ch).width, lt = M.t - 1.25 - i * .06; if (lt > 0) { const k = Math.min(1, lt / .14), sc = 1 + (1 - ease(k)) * 1.6;
      g.save(); g.globalAlpha = fade * k; g.translate(px + w / 2, cy); g.scale(sc, sc); g.fillStyle = '#5a1010'; g.fillText(ch, 3, 4); const lg = g.createLinearGradient(0, -30, 0, 30); lg.addColorStop(0, '#fff1c4'); lg.addColorStop(1, i < 5 ? '#ff6a4a' : '#ffd23f'); g.fillStyle = lg; g.fillText(ch, 0, 0); g.restore(); }
      px += w; }
    g.restore();
  }
  // a short red electric zap from an attacker to the king
  function drawZap(g, q, k, a) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; bolt(g, q.x, q.y, lp(q.x, q.x2, Math.min(1, k * 4)), lp(q.y, q.y2, Math.min(1, k * 4)), q.seed); g.restore(); return true; }
  // a knight, bishop or rook that lands a fork grows two little hands and dances to the beat, waving one then the other
  function drawDanceKnight(g, p, s) {
    const F = G.fork, t = Math.max(0, F.t), ph = (t % F.bt) / F.bt, n = Math.floor(t / F.bt),
      // to the owner's new song the arms move half as fast, swapping on each bass hit (every other beat)
      slow = F.song === 'yours', bp = slow ? (t / (2 * F.bt)) % 1 : 0, side = (slow ? Math.floor(t / (2 * F.bt)) : n) % 2 ? 1 : -1, grow = ease(Math.min(1, t / .25)), last = (F.nb - .5) * F.bt, end = t > last ? Math.max(0, 1 - (t - last) / (.5 * F.bt)) : 1, k = grow * end;
    // a hop on every beat that lands right on the beat, with a squash as it hits
    const q = (ph + .55) % 1, hop = q < .55 ? Math.sin(q / .55 * Math.PI) * 18 * k : 0, sq = q >= .55 && q < .75 ? Math.sin((q - .55) / .2 * Math.PI) * .12 * k : 0, sway = side * .22 * k * Math.sin(Math.min(1, ph * 2) * Math.PI / 2), x = sx(s) + SQ / 2, y = sy(s) + SQ * .9;
    // the champion (it won material off its fork): a spotlight, a gold ring on the beat, a backflip to start
    const C = F.champ, inward = x < BX + SQ * 4 ? 1 : -1, ck = C ? ease(Math.min(1, C.t / .3)) : 0, flip = C && C.t < .6 ? ease(C.t / .6) * TAU : 0, lift = C && C.t < .6 ? Math.sin(C.t / .6 * Math.PI) * 44 : 0;
    if (C && ck > 0) { g.save(); g.globalCompositeOperation = 'lighter';
      const top = BY - 10, gr = g.createLinearGradient(0, top, 0, y); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(1, 'rgba(255,240,200,' + .22 * ck + ')');
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - SQ * .12, top); g.lineTo(x + SQ * .12, top); g.lineTo(x + SQ * .62, y); g.lineTo(x - SQ * .62, y); g.closePath(); g.fill();
      const rr2 = SQ * (.44 + .12 * Math.exp(-ph * 5)); g.strokeStyle = 'rgba(255,210,63,' + (.4 + .5 * Math.exp(-ph * 5)) * ck + ')'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y - 2, rr2, rr2 * .3, 0, 0, TAU); g.stroke(); g.restore(); }
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y - 2, SQ * .3 * (1 - hop / 60), SQ * .07, 0, 0, TAU); g.fill();
    g.save(); g.translate(x, y - hop - lift); g.translate(0, -SQ * .45); g.rotate(sway - flip); g.translate(0, SQ * .45); g.scale(1 + sq, 1 - sq);
    const fill = p[0] === 'w' ? '#f8f6ee' : '#2b2b2b', line = p[0] === 'w' ? '#2b2b2b' : '#f0f0f0', r = SQ * .14 * k;
    const hand = (hx, hy) => { if (r < .5) return; g.beginPath(); g.arc(hx, hy, r, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = 2.5; g.strokeStyle = line; g.stroke(); };
    // one hand up and waving, the other out at the side; they swap on every beat
    const wave = slow ? Math.sin(bp * TAU) * SQ * .06 : Math.sin(t * 16) * SQ * .1, pop = slow ? SQ * .14 * Math.exp(-bp * 4) : 0;
    drawPiece(g, p, -SQ / 2, -SQ * .9);
    const h1x = (C ? lp(side, -inward, ck) : side) * SQ * .52 + wave * .5, h1y = -SQ * .95 + Math.abs(wave) * .3 - pop, h2x = C ? lp(-side * SQ * .5, inward * SQ * .46, ck) : -side * SQ * .5, h2y = C ? lp(-SQ * .42, -SQ * 1.05 + Math.sin(ph * TAU) * 3, ck) : -SQ * .42;
    if (p[1] === 'R' && k > .05) {
      // the rook holds a sword up in its waving hand, swinging with it
      g.save(); g.translate(h1x, h1y); g.rotate(side * (.35 + (slow ? Math.sin(bp * TAU) * .2 - Math.exp(-bp * 4) * .25 : Math.sin(t * 16) * .25))); g.scale(k, k); drawSword(g, SQ / 115 * 1.7); g.restore();
    }
    if (p[1] === 'B' && k > .05) {
      // the bishop twirls a revolver on each finger, the two spinning opposite ways
      for (const [hx, hy, dir] of [[h1x, h1y, 1], [h2x, h2y, -1]]) { const u = SQ / 115 * 1.25 * k; g.save(); g.translate(hx, hy); g.rotate(dir * t * 14); if (dir < 0) g.scale(-1, 1); g.translate(0, -8 * u); revolverBody(g, u, 0); g.restore(); }
    }
    // the piece it won, held up like a trophy, glowing
    if (C && p[1] !== 'B' && ck > .05) { const tx = h2x, ty = h2y - SQ * .2; g.save(); g.globalCompositeOperation = 'lighter'; const tg = g.createRadialGradient(tx, ty, 2, tx, ty, SQ * .4); tg.addColorStop(0, 'rgba(255,215,90,' + .5 * ck + ')'); tg.addColorStop(1, 'rgba(255,215,90,0)'); g.fillStyle = tg; g.fillRect(tx - SQ * .4, ty - SQ * .4, SQ * .8, SQ * .8); g.restore();
      drawPiece(g, C.trophy, tx - SQ / 2, ty - SQ / 2 - 2, .56 * ck); }
    hand(h1x, h1y);
    hand(h2x, h2y);
    g.restore();
  }
  // the other side moved: the celebration ends with a puff of sparkles
  function endChamp() { const F = G.fork; if (!F) return; const x = sx(F.sq) + SQ / 2, y = sy(F.sq) + SQ / 2; sparkle(x, y - 10, '#ffd23f', 14); G.fork = null; stopGood(); }

  /* ---------- the rook's revolver (for targets 4 or more squares away) ---------- */
  function gunPose(A) {
    const F = finPos(A), t = A.tt, bx = F.x + SQ / 2, by = F.y + SQ * .45, tx = sx(A.vq) + SQ / 2, ty = sy(A.vq) + SQ / 2, ang = Math.atan2(ty - by, tx - bx);
    const grow = t < .12 ? back(t / .12) : t > .6 ? Math.max(0, 1 - (t - .6) / .06) : 1, kick = t > .5 ? Math.exp(-(t - .5) * 14) * .6 : 0, up = Math.cos(ang) < 0 ? -1 : 1;
    const px = -Math.sin(ang), py = Math.cos(ang), side = px >= 0 ? 1 : -1;
    return { bx, by, ang, grow, kick, up, hx: bx + (Math.cos(ang) * SQ * .34 + px * side * SQ * .34) * grow, hy: by + (Math.sin(ang) * SQ * .34 + py * side * SQ * .34) * grow - SQ * .04 };
  }
  // where the barrel ends, on the board
  function gunMuzzle(A) { const G2 = gunPose(A), a = G2.ang - G2.up * G2.kick, L = SQ * .41 * G2.grow; return [G2.hx + Math.cos(a) * L, G2.hy + Math.sin(a) * L]; }
  function drawGun(g, A, F) {
    const P2 = gunPose(A); if (P2.grow <= .01) return; const p = A.p, fill = p[0] === 'w' ? '#f8f6ee' : '#2b2b2b', line = p[0] === 'w' ? '#2b2b2b' : '#f0f0f0', u = SQ / 115;
    // an arm from the rook to the hand
    g.save(); g.strokeStyle = line; g.lineWidth = 3; g.beginPath(); g.moveTo(P2.bx, P2.by); g.lineTo(P2.hx, P2.hy); g.stroke(); g.restore();
    g.save(); g.translate(P2.hx, P2.hy); g.rotate(P2.ang - P2.up * P2.kick); g.scale(P2.grow, P2.grow * P2.up);
    revolverBody(g, u, A.tt > .3 && A.tt < .5 ? 1 : 0);
    // the round hand gripping it
    g.beginPath(); g.arc(-12 * u, 15 * u, SQ * .075, 0, TAU); g.fillStyle = fill; g.fill(); g.lineWidth = 2.5; g.strokeStyle = line; g.stroke();
    g.restore();
  }
  // the revolver itself, drawn with the trigger guard just below the origin and the barrel pointing along +x
  function revolverBody(g, u, cock) {
    // a steel revolver: long barrel with a sight, fluted cylinder, hammer, trigger guard, and a curved wooden grip
    const ol = '#14161a', steel = (y0, y1) => { const gr = g.createLinearGradient(0, y0 * u, 0, y1 * u); gr.addColorStop(0, '#d5dbe4'); gr.addColorStop(.45, '#7b838f'); gr.addColorStop(1, '#2c3138'); return gr; };
    g.lineJoin = 'round'; g.lineWidth = 1.3 * u; g.strokeStyle = ol;
    // the grip, behind the frame
    const wood = g.createLinearGradient(-22 * u, 0, -2 * u, 0); wood.addColorStop(0, '#5b3418'); wood.addColorStop(.6, '#9a6436'); wood.addColorStop(1, '#6e4220');
    g.beginPath(); g.moveTo(-6 * u, 3 * u); g.quadraticCurveTo(-14 * u, 12 * u, -21 * u, 24 * u); g.quadraticCurveTo(-21 * u, 30 * u, -14 * u, 30 * u); g.quadraticCurveTo(-8 * u, 29 * u, -6 * u, 22 * u); g.quadraticCurveTo(-3 * u, 12 * u, 3 * u, 5 * u); g.closePath(); g.fillStyle = wood; g.fill(); g.stroke();
    g.strokeStyle = 'rgba(40,20,8,.55)'; g.lineWidth = .8 * u; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo((-12 - k * 2) * u, (12 + k * 4) * u); g.lineTo((-7 - k * 2) * u, (10 + k * 4) * u); g.stroke(); }
    g.fillStyle = '#e8c05a'; g.beginPath(); g.arc(-12 * u, 20 * u, 1.8 * u, 0, TAU); g.fill();
    g.lineWidth = 1.3 * u; g.strokeStyle = ol;
    // the ejector rod under the barrel, then the barrel, its muzzle and front sight
    g.fillStyle = '#3a4048'; g.fillRect(10 * u, -1 * u, 24 * u, 3.5 * u); g.strokeRect(10 * u, -1 * u, 24 * u, 3.5 * u);
    rr(g, 8 * u, -7 * u, 40 * u, 7 * u, 2 * u); g.fillStyle = steel(-7, 0); g.fill(); g.stroke();
    g.fillStyle = '#1d2126'; g.fillRect(45 * u, -6 * u, 3 * u, 5 * u);
    g.beginPath(); g.moveTo(42 * u, -7 * u); g.lineTo(44 * u, -10 * u); g.lineTo(46 * u, -7 * u); g.closePath(); g.fillStyle = '#2c3138'; g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(10 * u, -6 * u, 34 * u, 1.2 * u);
    // the frame
    g.beginPath(); g.moveTo(-9 * u, -8 * u); g.lineTo(10 * u, -8 * u); g.lineTo(10 * u, 4 * u); g.lineTo(4 * u, 6 * u); g.lineTo(-6 * u, 6 * u); g.lineTo(-11 * u, 0); g.closePath(); g.fillStyle = steel(-8, 6); g.fill(); g.stroke();
    // the cylinder with flutes and a shine
    rr(g, -5 * u, -9.5 * u, 15 * u, 14 * u, 3 * u); g.fillStyle = steel(-9.5, 4.5); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(20,22,26,.6)'; g.lineWidth = u; for (const fx2 of [-1, 3, 7]) { g.beginPath(); g.moveTo(fx2 * u, -7.5 * u); g.lineTo(fx2 * u, 2.5 * u); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(-3 * u, -8.5 * u, 11 * u, 1.5 * u);
    // the hammer, cocked back once it's ready to fire
    g.save(); g.translate(-9 * u, -7 * u); g.rotate(-.5 * cock); g.beginPath(); g.moveTo(0, 0); g.lineTo(-3 * u, -6 * u); g.lineTo(-6 * u, -6.5 * u); g.lineTo(-4 * u, -3 * u); g.lineTo(-2 * u, 1 * u); g.closePath(); g.fillStyle = '#3a4048'; g.fill(); g.lineWidth = 1.1 * u; g.strokeStyle = ol; g.stroke(); g.restore();
    // trigger guard and trigger
    g.lineWidth = 1.6 * u; g.strokeStyle = '#2c3138'; g.beginPath(); g.arc(0, 8 * u, 5 * u, -.2, Math.PI + .2); g.stroke();
    g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(0, 6 * u); g.quadraticCurveTo(-2 * u, 9 * u, -1 * u, 11 * u); g.stroke();
  }
  // a short knight's sword: blade pointing up from the hand, crossguard, grip and pommel
  function drawSword(g, u) {
    const ol = '#14161a'; g.lineJoin = 'round'; g.lineWidth = 1.3 * u; g.strokeStyle = ol;
    const bl = g.createLinearGradient(-4 * u, 0, 4 * u, 0); bl.addColorStop(0, '#9aa3ae'); bl.addColorStop(.5, '#f4f7fb'); bl.addColorStop(1, '#7b838f');
    g.beginPath(); g.moveTo(-3.6 * u, -10 * u); g.lineTo(-3.6 * u, -52 * u); g.lineTo(0, -60 * u); g.lineTo(3.6 * u, -52 * u); g.lineTo(3.6 * u, -10 * u); g.closePath(); g.fillStyle = bl; g.fill(); g.stroke();
    g.strokeStyle = 'rgba(60,66,74,.6)'; g.lineWidth = .9 * u; g.beginPath(); g.moveTo(0, -12 * u); g.lineTo(0, -54 * u); g.stroke();
    g.lineWidth = 1.3 * u; g.strokeStyle = ol;
    rr(g, -12 * u, -11 * u, 24 * u, 4.5 * u, 2 * u); g.fillStyle = '#e8c05a'; g.fill(); g.stroke();
    rr(g, -2.6 * u, -7 * u, 5.2 * u, 12 * u, 1.5 * u); g.fillStyle = '#5b3418'; g.fill(); g.stroke();
    g.beginPath(); g.arc(0, 7.5 * u, 3.2 * u, 0, TAU); g.fillStyle = '#e8c05a'; g.fill(); g.stroke();
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,' + (.25 + .25 * Math.sin(T * 9)) + ')'; g.fillRect(-1.2 * u, -50 * u, 1.4 * u, 34 * u); g.restore();
  }
  // a quick four-point star of light
  function drawFlare(g, q, k, a) { const r = SQ * .45 * q.s * (1 - k * .4), w = 3 * q.s * (1 - k); g.save(); g.globalCompositeOperation = 'lighter'; g.translate(q.x, q.y); g.rotate(k * .8);
    for (const [al, lw] of [[.35, w * 3], [.95, w]]) { g.strokeStyle = 'rgba(' + q.c + ',' + al * a + ')'; g.lineWidth = Math.max(.5, lw); g.lineCap = 'round'; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.moveTo(0, -r * .7); g.lineTo(0, r * .7); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,' + a + ')'; g.beginPath(); g.arc(0, 0, 3 * q.s * (1 - k), 0, TAU); g.fill(); g.restore(); return true; }
