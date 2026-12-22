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
    if (q.k === 'shard') { q.rot += q.vr / 60; const c = sprite(q.p), sw = 40, sh = 80, cx = (q.i % 4) * sw, cy = Math.floor(q.i / 4) * sh; g.save(); g.globalAlpha = a; g.translate(q.x, q.y); g.rotate(q.rot); g.drawImage(c, cx, cy, sw, sh, -SQ / 8, -SQ / 4, SQ / 4, SQ / 2); g.restore(); return true; }
    if (q.k === 'blob') { g.globalAlpha = a; g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s, 0, TAU); g.fill(); return true; }
    if (q.k === 'spark') { g.globalAlpha = a; g.strokeStyle = q.c; g.lineWidth = 2.5; g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * .04, q.y - q.vy * .04); g.stroke(); return true; }
    return false;
  }
  function sparkle(x, y, col, n = 22) { for (let i = 0; i < n; i++) { const a = R() * TAU, v = 120 + R() * 260; fx({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 200, life: .5 + R() * .3, c: col }); } }
  // the floating pieces behind the menu
  const DRIFT = []; for (let i = 0; i < 14; i++) DRIFT.push({ p: 'wb'[i % 2] + 'KQRBNP'[i % 6], x: R() * 1280, y: R() * 720, v: 12 + R() * 22, r: R() * TAU, vr: (R() - .5) * .4, s: .5 + R() * .7 });
  function drawDrift(g, dt) { for (const d of DRIFT) { d.y -= d.v * dt; d.r += d.vr * dt; if (d.y < -80) { d.y = 800; d.x = R() * 1280; } g.save(); g.globalAlpha = .1; g.translate(d.x, d.y); g.rotate(d.r); g.drawImage(sprite(d.p), -40 * d.s, -40 * d.s, 80 * d.s, 80 * d.s); g.restore(); } g.globalAlpha = 1; }
