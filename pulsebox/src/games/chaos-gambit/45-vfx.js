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
    if (drawFx3(g, q, k, a) || drawFx4(g, q, k, a)) return true;
    if (q.k === 'shard') { q.rot += q.vr / 60; const c = sprite(q.p), sw = 40, sh = 80, cx = (q.i % 4) * sw, cy = Math.floor(q.i / 4) * sh; g.save(); g.globalAlpha = a; g.translate(q.x, q.y); g.rotate(q.rot); g.drawImage(c, cx, cy, sw, sh, -SQ / 8, -SQ / 4, SQ / 4, SQ / 2); g.restore(); return true; }
    if (q.k === 'blob') { g.globalAlpha = a; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s, 0, TAU); g.fill(); return true; }
    if (q.k === 'spark') { g.globalAlpha = a; g.strokeStyle = q.c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * .04, q.y - q.vy * .04); g.stroke(); return true; }
    return false;
  }
  function sparkle(x, y, col, n = 22) { for (let i = 0; i < n; i++) { const a = R() * TAU, v = 120 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 200, life: .5 + R() * .3, c: col }); } }
  // the floating pieces behind the menu
  const DRIFT = []; for (let i = 0; i < 14; i++) DRIFT.push({ p: 'wb'[i % 2] + 'KQRBNP'[i % 6], x: R() * 1280, y: R() * 720, v: 12 + R() * 22, r: R() * TAU, vr: (R() - .5) * .4, s: .5 + R() * .7 });
  function drawDrift(g, dt) { for (const d of DRIFT) { d.y -= d.v * dt; d.r += d.vr * dt; if (d.y < -80) { d.y = 800; d.x = R() * 1280; } g.save(); g.globalAlpha = .1; g.translate(d.x, d.y); g.rotate(d.r); g.drawImage(sprite(d.p), -40 * d.s, -40 * d.s, 80 * d.s, 80 * d.s); g.restore(); } g.globalAlpha = 1; }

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
    jolt(sq); K.flash('#ffd9a0', .35); K.shake(16); K.noise(.6, .4, 250); K.sfx(60, .6, 'sawtooth', .16, -30);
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
    const p = m.pr ? side + m.pr : m.p, d = Math.hypot(colOf(m.f) - colOf(m.t), rowOf(m.f) - rowOf(m.t)), kn = m.p[1] === 'N';
    const cq = m.ep ? m.t + (side === 'w' ? 8 : -8) : m.t, cp = (m.x || m.ep) ? (m.x || other(side) + 'P') : null;
    const w = (WEIGHT[m.p[1]] || .6) + (cp ? .5 + VAL[cp[1]] / 18 : 0) + (chk ? .4 : 0);
    const A = { p, f: m.f, t: m.t, k: 0, cs: m.cs, x: !!cp, d: kn ? .3 : .19 + d * .028, h: kn ? 46 : Math.min(40, 10 + d * 5), w, cap: cp ? { p: cp, q: cq } : null, chk, side };
    if (cp) { const F2 = FIN[m.p[1]] || FIN.K; Object.assign(A, { fin: m.p[1], d: F2[0], hitT: F2[1], tt: 0, vq: cq, big: VAL[cp[1]] >= 5 }); }
    return A;
  }
  // the board ripples out from where a piece lands
  const waveOf = s => { const W = G && G.wave; if (!W || W.t > .7) return 0; const d = Math.hypot(colOf(s) - colOf(W.sq), rowOf(s) - rowOf(W.sq)), fr = W.t * 13; return Math.exp(-(d - fr) * (d - fr) * 1.6) * (1 - W.t / .7) * W.w * (d < .5 ? 0 : 1); };
  // the moment a piece lands
  function impact(A) {
    const x = sx(A.t) + SQ / 2, y = sy(A.t) + SQ / 2, w = A.w;
    dust(x, y); fx({ k: 'ring', x, y: y + 22, life: .35 + w * .1, s: 2 + w * 3, c: 'rgba(255,255,255,.75)' });
    G.land = { sq: A.t, t: 0, w }; G.wave = { sq: A.t, t: 0, w: Math.min(1.4, w) }; G.punch = { x, y, t: 0, a: .008 + w * .012 };
    K.shake(2 + w * 6); K.sfx(95 - w * 25, .2, 'sine', .1 + w * .06, -45); K.noise(.07, .06 + w * .07, 500);
    const n = Math.round(3 + w * 5); for (let i = 0; i < n; i++) { const a = -Math.PI * (.1 + R() * .8), v = 90 + R() * 160 * w; fx({ k: 'chunk', x: x + (R() - .5) * 30, y: y + 26, vx: Math.cos(a) * v * (R() < .5 ? 1 : -1), vy: Math.sin(a) * v, g: 1000, life: .5 + R() * .3, s: 3 + R() * 5, rot: R() * TAU, vr: (R() - .5) * 16, c: R() < .5 ? LIGHT : DARK }); }
    if (A.cap) {
      const { p, q } = A.cap, v = VAL[p[1]], qx = sx(q) + SQ / 2, qy = sy(q) + SQ / 2;
      shatter(p, q); slash(qx, qy, Math.atan2(sy(A.t) - sy(A.f), sx(A.t) - sx(A.f))); K.noise(.14, .14, 2000);
      G.hold = .09 + v * .013; if (v >= 3) K.flash('#ffffff', .1 + v * .015); jolt(q);
      const prev = G.log[G.log.length - 2]; if (prev && prev.m && (prev.m.x || prev.m.ep) && prev.m.t === A.t) say('RECAPTURE!', qx, qy - 46, '#ffd23f', 22); else if (v >= 5) say(v >= 9 ? 'QUEEN DOWN!' : 'ROOK DOWN!', qx, qy - 46, '#ff8a5a', 22);
    }
    threats(A);
  }
  // after a move, lines show what the moved piece now attacks (if it is worth more, or nobody guards it)
  function threats(A) {
    const P = G.P, me = A.side, Q = { b: P.b, side: me, cas: '', ep: -1, traps: P.traps, stuck: {} }, mv = A.p[1];
    const hit = pseudo(Q).filter(o => o.f === A.t && o.x && o.x[1] !== 'K' && (VAL[o.x[1]] > VAL[mv] || !attacked(P, o.t, other(me)))).slice(0, 2);
    if (hit.length) { G.threat = { f: A.t, ts: hit.map(o => o.t), t: 0 }; K.sfx(240, .25, 'sawtooth', .035, 60, .05); }
  }
  // the red lines and crosshairs for those threats
  function drawThreats(g) {
    const H = G.threat; if (!H || H.t > 1.6 || G.anim) return; const a = Math.min(1, H.t * 5) * (H.t > 1.1 ? 1 - (H.t - 1.1) / .5 : 1), x1 = sx(H.f) + SQ / 2, y1 = sy(H.f) + SQ / 2;
    g.save();
    for (const t of H.ts) { const x2 = sx(t) + SQ / 2, y2 = sy(t) + SQ / 2, L = Math.hypot(x2 - x1, y2 - y1), gk = Math.min(1, H.t * 3);
      g.strokeStyle = 'rgba(225,40,30,' + a * .8 + ')'; g.lineWidth = 5; g.setLineDash([12, 9]); g.lineDashOffset = -T * 60; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + (x2 - x1) * gk, y1 + (y2 - y1) * gk); g.stroke(); g.setLineDash([]);
      if (gk >= 1 && L) { const r = SQ * .46 + Math.sin(T * 12) * 3, c = SQ * .16; g.strokeStyle = 'rgba(225,40,30,' + a + ')'; g.lineWidth = 5;
        for (const [sx2, sy2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x2 + sx2 * r, y2 + sy2 * (r - c)); g.lineTo(x2 + sx2 * r, y2 + sy2 * r); g.lineTo(x2 + sx2 * (r - c), y2 + sy2 * r); g.stroke(); } } }
    g.restore();
  }
  // in check: the screen edges pulse red with a heartbeat
  function drawDanger(g) {
    const P = G.P; if (G.over || G.turn === 'c' || !inCheck(P, P.side)) return; const v = K.view, b = Math.pow(Math.max(0, Math.sin(T * 7.5)), 6) * .5 + .25;
    const cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, R2 = Math.hypot(v.x1 - v.x0, v.y1 - v.y0) / 2, gr = g.createRadialGradient(cx, cy, R2 * .55, cx, cy, R2);
    gr.addColorStop(0, 'rgba(200,20,20,0)'); gr.addColorStop(1, 'rgba(200,20,20,' + b * .55 + ')'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
  }
  let beatT = 0;
  function heartbeat(dt) {
    const P = G.P; if (G.over || G.turn === 'c' || !inCheck(P, P.side)) { beatT = 0; return; }
    beatT -= dt; if (beatT <= 0) { beatT = 0.84; K.sfx(58, .12, 'sine', .09, -10); K.sfx(52, .1, 'sine', .07, -10, .16); }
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
      case 'B': { if (t < .2) return at(0, 0, 1 + t * .4, 1 - t / .2); if (t < .56) return at(smoothU((t - .2) / .36), 0, 1, 0); const k = cl((t - .56) / .08, 0, 1); return at(1, 0, 1.4 - k * .4, k); }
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
      if (on(.001)) { for (let i = 0; i < 16; i++) { const a = R() * TAU; fx({ k: 'smoke', x: P2[0] + Math.cos(a) * 18, y: P2[1] + Math.sin(a) * 18, vx: Math.cos(a) * 60, vy: -30 - R() * 50, life: .8, s: 10 + R() * 8, c: 'rgba(110,50,160,.65)' }); } K.sfx(900, .3, 'sine', .05, -700); }
      if (t1 > .2 && t1 < .56 && R() < .7) { const u = smoothU((t1 - .2) / .36); fx({ k: 'spark', x: lp(P2[0], V[0], u) + (R() - .5) * 14, y: lp(P2[1], V[1], u) + (R() - .5) * 14, vx: 0, vy: -30, g: 0, life: .35, s: 3, c: '#c77dff' }); }
      if (on(.56)) { sparkle(V[0], V[1], '#c77dff', 18); fx({ k: 'ring', x: V[0], y: V[1], life: .35, s: 5, c: '#c77dff' }); K.sfx(1300, .12, 'triangle', .06, -500); }
    }
    if (A.fin === 'R') { for (const b of [0, .14, .28]) if (on(b + .001)) K.sfx(1500, .04, 'square', .04); if (on(.44)) K.sfx(1900, .16, 'square', .05);
      if (on(.5)) { K.noise(.12, .16, 1400); K.sfx(130, .2, 'sawtooth', .1, -70); fx({ k: 'spark', x: P2[0], y: P2[1], vx: 0, vy: 0, g: 0, life: .15, s: 14, c: '#ffd23f' }); } }
    if (A.fin === 'N' && on(.001)) K.sfx(260, .35, 'triangle', .06, 500);
    if (A.fin === 'Q' && on(.001)) { K.sfx(380, .4, 'sine', .06, 700); rays(P2[0], P2[1], '#ffd23f'); }
    if (A.fin === 'P' && on(.14)) K.noise(.1, .06, 3500);
    if (on(A.hitT)) finHit(A);
  }
  // the moment the finisher connects
  function finHit(A) {
    const [x, y] = [sx(A.cap.q) + SQ / 2, sy(A.cap.q) + SQ / 2], v = VAL[A.cap.p[1]];
    if (A.fin === 'R') { fireball(x, y, .55 + v * .05); for (let i = 0; i < 16; i++) { const a = R() * TAU, s2 = 150 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, g: 300, life: .5, s: 3, c: '#ffb040' }); }
      for (let i = 0; i < 6; i++) fx({ k: 'smoke', x: x + (R() - .5) * 30, y, vx: (R() - .5) * 30, vy: -40 - R() * 40, life: 1.2, s: 12, c: '#3a3436' }); K.noise(.45, .3, 300); K.sfx(55, .5, 'sawtooth', .14, -25); K.flash('#ffd9a0', .25); }
    if (A.fin === 'B') { slash(x, y, Math.PI / 4); slash(x, y, -Math.PI / 4); fx({ k: 'ring', x, y, life: .4, s: 6, c: '#c77dff' }); K.sfx(700, .18, 'sawtooth', .05, -500); }
    if (A.fin === 'N') { fx({ k: 'ring', x, y: y + 20, life: .5, s: 7, c: 'rgba(255,255,255,.85)' }); dust(x, y); dust(x, y, 'rgba(120,100,80,.5)'); K.sfx(50, .3, 'sine', .2, -20); }
    if (A.fin === 'Q') { beam(x, y, '#ffd23f'); sparkle(x, y, '#ffe680', 26); fx({ k: 'ring', x, y, life: .5, s: 7, c: '#ffd23f' }); K.sfx(1100, .35, 'sawtooth', .05, -900); K.flash('#fff3c0', .2); }
    if (A.fin === 'K') { fx({ k: 'ring', x, y: y + 16, life: .55, s: 8, c: '#ffd23f' }); K.sfx(65, .35, 'sine', .18, -20); }
    if (A.fin === 'P') { for (let i = 0; i < 8; i++) { const a = R() * TAU; fx({ k: 'spark', x, y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, g: 300, life: .3, s: 3, c: '#fff' }); } }
    finHit2(A, x, y, v); A.hitDone = true; impact(A); A.cap = null;
  }
  // slow motion around the hit when something big is taken
  const finSlow = A => A.big && Math.abs(A.tt - A.hitT) < .1 ? .3 : 1;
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
    if (A.fin === 'R' && t > .5 && t < .62) { const C = A.vq, x2 = sx(C) + SQ / 2, y2 = sy(C) + SQ / 2, k = (t - .5) / .12, x1 = sx(A.f) + SQ / 2, y1 = sy(A.f) + SQ / 2;
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,220,120,.95)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(lp(x1, x2, Math.max(0, k - .35)), lp(y1, y2, Math.max(0, k - .35))); g.lineTo(lp(x1, x2, k), lp(y1, y2, k)); g.stroke(); g.restore(); }
    if (A.fin === 'Q' && t < .58) { const k = Math.min(1, t / .3), gr = g.createRadialGradient(cx, cy, 4, cx, cy, SQ * .9); gr.addColorStop(0, 'rgba(255,220,100,' + .55 * k + ')'); gr.addColorStop(1, 'rgba(255,220,100,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(cx - SQ, cy - SQ, SQ * 2, SQ * 2); g.restore(); }
    if (A.fin === 'B' && t > .2 && t < .56) { const s = finPos(A); g.save(); g.globalAlpha = .18 + Math.sin(T * 40) * .08; drawPiece(g, A.p, s.x + Math.sin(T * 50) * 3, s.y, 1.02); g.restore(); }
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
    G.ifr = { x, y, t: 0, c, big };
    fx({ k: 'lines', x, y, life: .32 + (big ? .15 : 0), c, n: 22 + v * 2, s: 1 });
    fx({ k: 'core', x, y, life: .22, c, s: 1 + v * .06 });
    K.shake(8 + v * 1.6);
    if (A.fin === 'R') { quake(x, y, 'rgba(255,170,70,.9)', 3, 9); setTimeout(() => { if (!G) return; for (let i = 0; i < 3; i++) fireball(x + (R() - .5) * SQ * 1.2, y + (R() - .5) * SQ * 1.2, .3 + R() * .2); K.noise(.3, .2, 400); }, 140);
      for (let i = 0; i < 12; i++) { const a = R() * TAU, s2 = 200 + R() * 320; fx({ k: 'chunk', x, y, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2 - 200, g: 1100, life: .9, s: 5 + R() * 8, rot: R() * TAU, vr: (R() - .5) * 20, c: R() < .5 ? LIGHT : DARK }); }
      G.scorch.push({ sq: A.vq, a: 1, r: R() * TAU }); }
    if (A.fin === 'B') { fx({ k: 'xglow', x, y, life: .9, c }); quake(x, y, 'rgba(199,125,255,.9)', 2, 7);
      const fx0 = sx(A.f) + SQ / 2, fy0 = sy(A.f) + SQ / 2; fx({ k: 'streak', x: fx0, y: fy0, x2: x, y2: y, life: .45, c });
      for (let i = 0; i < 18; i++) { const a = R() * TAU, s2 = 120 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, g: 0, life: .6, s: 4, c: R() < .5 ? '#c77dff' : '#f0d8ff' }); } }
    if (A.fin === 'N') { quake(x, y + 20, 'rgba(255,255,255,.9)', 3, 8); G.cracks.push({ sq: A.vq, a: 1, r: R() * TAU });
      for (let i = 0; i < 14; i++) { const a = -Math.PI * (.05 + R() * .9), s2 = 160 + R() * 260; fx({ k: 'chunk', x: x + (R() - .5) * 40, y: y + 24, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, g: 1200, life: .8, s: 4 + R() * 7, rot: R() * TAU, vr: (R() - .5) * 20, c: R() < .5 ? LIGHT : DARK }); } }
    if (A.fin === 'Q') { quake(x, y, 'rgba(255,215,80,.95)', 4, 9); for (let i = 0; i < 3; i++) setTimeout(() => { if (G) fx({ k: 'strike', x: x + (i - 1) * 18 * R(), y, life: .35, c, seed: R() * 99 }); }, i * 60);
      K.flash('#fff6d0', .35); setTimeout(() => { if (G) sparkle(x, y, '#ffffff', 20); }, 120); }
    if (A.fin === 'K') { quake(x, y + 16, 'rgba(255,215,80,.9)', 3, 9); G.cracks.push({ sq: A.vq, a: 1, r: R() * TAU }); }
    if (A.fin === 'P') { quake(x, y, 'rgba(255,255,255,.85)', 2, 5); }
  }
  // drawing the new kinds
  function drawFx4(g, q, k, a) {
    if (q.k === 'lines') { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(' + q.c + ',' + a * .9 + ')'; g.lineCap = 'round';
      for (let i = 0; i < q.n; i++) { const an = i / q.n * TAU + (i * 2.3 % 1) * .3, r0 = 30 + ease(k) * 120 + (i * 37 % 40), r1 = r0 + 40 + (i * 53 % 70) * (1 - k); g.lineWidth = 2 + (i % 3) * 1.5; g.beginPath(); g.moveTo(q.x + Math.cos(an) * r0, q.y + Math.sin(an) * r0); g.lineTo(q.x + Math.cos(an) * r1, q.y + Math.sin(an) * r1); g.stroke(); }
      g.restore(); return true; }
    if (q.k === 'core') { const r = (20 + ease(k) * 70) * q.s, gr = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r); gr.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gr.addColorStop(.4, 'rgba(' + q.c + ',' + a * .8 + ')'); gr.addColorStop(1, 'rgba(' + q.c + ',0)');
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(q.x - r, q.y - r, r * 2, r * 2); g.restore(); return true; }
    if (q.k === 'xglow') { const r = SQ * .75; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const [w, al] of [[18, .25], [9, .5], [3, 1]]) { g.strokeStyle = 'rgba(' + (w === 3 ? '255,240,255' : q.c) + ',' + al * a + ')'; g.lineWidth = w * (1 + (1 - k) * .5); g.beginPath(); g.moveTo(q.x - r, q.y - r); g.lineTo(q.x + r, q.y + r); g.moveTo(q.x + r, q.y - r); g.lineTo(q.x - r, q.y + r); g.stroke(); }
      g.restore(); return true; }
    if (q.k === 'streak') { g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, al] of [[22, .2], [10, .45], [3, .9]]) { g.strokeStyle = 'rgba(' + q.c + ',' + al * a + ')'; g.lineWidth = w * a; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x2, q.y2); g.stroke(); } g.restore(); return true; }
    if (q.k === 'strike') { if (Math.sin(q.t * 90) < -.3) return true; const top = BY - 20, n = 10; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, al, col] of [[16, .3, q.c], [7, .6, q.c], [2.5, 1, '255,255,255']]) { g.strokeStyle = 'rgba(' + col + ',' + al * a + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(q.x + Math.sin(q.seed) * 30, top);
        for (let i = 1; i <= n; i++) { const t = i / n; g.lineTo(q.x + Math.sin(q.seed * 3 + i * 2.1) * 26 * (1 - t), lp(top, q.y, t)); } g.stroke(); }
      g.restore(); return true; }
    return false;
  }
  // the impact frame: for a split second the board goes dark around a burst of light
  function drawImpactFrame(g) {
    const I = G.ifr; if (!I || I.t > (I.big ? .16 : .1)) return; const a = 1 - I.t / (I.big ? .16 : .1), r = SQ * (1.1 + I.t * 8);
    g.save(); g.beginPath(); g.rect(BX, BY, SQ * 8, SQ * 8); g.clip(); const gr = g.createRadialGradient(I.x, I.y, r * .3, I.x, I.y, r * 2.2);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.35, 'rgba(10,6,16,' + a * .55 + ')'); gr.addColorStop(1, 'rgba(10,6,16,' + a * .8 + ')'); g.fillStyle = gr; g.fillRect(BX, BY, SQ * 8, SQ * 8); g.restore();
  }
  // the rook's red laser sight while it aims
  function drawLaser(g, A) {
    if (A.fin !== 'R' || A.tt > .5) return; const x1 = sx(A.f) + SQ / 2, y1 = sy(A.f) + SQ / 2 - 8, x2 = sx(A.vq) + SQ / 2, y2 = sy(A.vq) + SQ / 2, k = cl(A.tt / .2, 0, 1), fl = A.tt > .44 ? (Math.sin(A.tt * 120) > 0 ? 1 : .3) : .7;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [w, al] of [[8, .18], [2, .9]]) { g.strokeStyle = 'rgba(255,40,30,' + al * fl + ')'; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(lp(x1, x2, k), lp(y1, y2, k)); g.stroke(); }
    g.fillStyle = 'rgba(255,60,40,' + fl + ')'; g.beginPath(); g.arc(lp(x1, x2, k), lp(y1, y2, k), 4, 0, TAU); g.fill(); g.restore();
  }
