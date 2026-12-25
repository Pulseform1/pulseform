/* Memory Master: four ways to train your memory. Every "watch" phase is timed in steps, so a replay is exact. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const MS = t => Math.round(t * 1000 / 60);

  /* shapes (so colours are never the only clue) */
  function shape(c, k, x, y, r, col, line = 'rgba(0,0,0,.35)') {
    c.beginPath();
    if (k === 0) c.arc(x, y, r * .85, 0, Math.PI * 2);
    else if (k === 1) { c.moveTo(x, y - r); c.lineTo(x + r * .95, y + r * .72); c.lineTo(x - r * .95, y + r * .72); c.closePath(); }
    else if (k === 2) D().rr(c, x - r * .75, y - r * .75, r * 1.5, r * 1.5, r * .2);
    else if (k === 3) { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
    else if (k === 4) { c.moveTo(x, y + r * .85); c.bezierCurveTo(x - r * 1.3, y - r * .1, x - r * .6, y - r * 1.1, x, y - r * .4); c.bezierCurveTo(x + r * .6, y - r * 1.1, x + r * 1.3, y - r * .1, x, y + r * .85); c.closePath(); }
    else if (k === 5) { c.moveTo(x, y - r); c.lineTo(x + r * .75, y); c.lineTo(x, y + r); c.lineTo(x - r * .75, y); c.closePath(); }
    else if (k === 6) { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.lineTo(x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9); } c.closePath(); }
    else if (k === 7) { const a = r * .32, b = r * .9; c.moveTo(x - a, y - b); c.lineTo(x + a, y - b); c.lineTo(x + a, y - a); c.lineTo(x + b, y - a); c.lineTo(x + b, y + a); c.lineTo(x + a, y + a); c.lineTo(x + a, y + b); c.lineTo(x - a, y + b); c.lineTo(x - a, y + a); c.lineTo(x - b, y + a); c.lineTo(x - b, y - a); c.lineTo(x - a, y - a); c.closePath(); }
    else if (k === 8) { c.arc(x, y, r * .88, 0, Math.PI * 2); c.moveTo(x + r * .42, y); c.arc(x, y, r * .42, 0, Math.PI * 2, true); }
    else { c.moveTo(x + r * .2, y - r); c.lineTo(x - r * .6, y + r * .12); c.lineTo(x - r * .02, y + r * .12); c.lineTo(x - r * .25, y + r); c.lineTo(x + r * .62, y - r * .18); c.lineTo(x + r * .05, y - r * .18); c.closePath(); }
    c.fillStyle = col; c.fill('evenodd'); if (line) { c.strokeStyle = line; c.lineWidth = Math.max(2, r * .08); c.lineJoin = 'round'; c.stroke(); }
  }
  const SYM = ['#29e0ff', '#ff2e88', '#ffb020', '#c6ff3d', '#ff4d5e', '#8b5cff', '#f4f6fb', '#ff8a3d', '#3dff8b', '#6fa8ff'];
  const fade = (c, a, fn) => { c.globalAlpha = Math.max(0, Math.min(1, a)); fn(); c.globalAlpha = 1; };

  PW.games.memory = {
    id: 'memory', name: 'Memory Master', icon: '🧠', tagline: 'How much can you remember?',
    variants: {
      simon: { name: 'Copy Cat', kind: 'score', limit: 90, max: 5000,
        how: { goal: 'Four pads light up in a sequence. Watch, then repeat it. Each round the sequence gets one step longer and a little faster.',
          controls: 'Tap or click the pads in the same order. On a keyboard, the arrow keys press the top, right, bottom and left pads.',
          scoring: 'Each correct press is worth 10 points, and finishing a round adds 20 points for every step in it. Highest score wins.',
          length: 'Up to 90 seconds.', ends: 'After your first wrong press, if you wait more than 5 seconds to press, or when the 90 seconds are up.' } },
      grid: { name: 'Flash Grid', kind: 'score', limit: 75, max: 6000,
        how: { goal: 'Some tiles of the grid flash for a moment. Remember them and tap every one once they go dark. Each time you get them all, one more tile flashes and the grid grows.',
          controls: 'Tap or click the tiles that flashed, in any order.',
          scoring: 'Each right tile is worth 10 points, and a full board adds 10 points per tile. A wrong tile costs a heart and makes the next board one tile easier. Highest score wins.',
          length: 'Up to 75 seconds.', ends: 'When you lose all 3 hearts or when the 75 seconds are up.' } },
      pairs: { name: 'Card Pairs', kind: 'time', limit: 90, min: 4000,
        how: { goal: 'All 20 cards are shown face up for two seconds, then turned over. Flip two at a time to find all 10 matching pairs.',
          controls: 'Tap or click a card to flip it. Tap another card to flip a mismatched pair back straight away.',
          scoring: 'Your time to find every pair, plus 1 second for every mismatched pair you turn over. Lowest time wins.',
          length: 'About 20 to 40 seconds.', ends: 'When the last pair is found.' } },
      chimp: { name: 'Number Recall', kind: 'score', limit: 75, max: 19000,
        how: { goal: 'Numbers appear on the board for a short time, then turn into blank tiles. Tap the tiles in order, 1, 2, 3... Each round adds one more number.',
          controls: 'Tap or click the tiles. Tapping 1 early hides the other numbers straight away, so only do it when you are ready!',
          scoring: 'Each right tile is worth 10 points and a finished round adds 10 points per number. A wrong tile is a strike. Highest score wins.',
          length: 'Up to 75 seconds.', ends: 'After 3 strikes or when the 75 seconds are up.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };

      if (vid === 'simon') {
        const END = 90 * 60, seq = Array.from({ length: 80 }, () => rng.int(0, 3));
        const PADS = [[500, 300], [760, 560], [500, 820], [240, 560]], R = 150, COL = ['#29e0ff', '#ff2e88', '#ffb020', '#3dff8b'], SH = [0, 1, 2, 3], KB = [4, 2, 8, 1];
        let n = 1, phase = 'show', pt = 0, pos = 0, lit = -1, litT = 0, pts = 0, best = 0, wrong = -1;
        const ON = () => Math.max(13, 32 - n * 2), GAP = () => Math.max(7, 14 - n);
        const showing = () => { if (phase !== 'show') return -1; const k = pt - 30, s = ON() + GAP(); if (k < 0) return -1; const i = Math.floor(k / s); return i < n && k % s < ON() ? seq[i] : -1; };
        g.step = inp => {
          if (g.done) return; g.t++; pt++; if (litT) litT--;
          let pad = -1;
          if (inp.tap) for (let i = 0; i < 4; i++) if (P.dist(inp.x, inp.y, PADS[i][0], PADS[i][1]) < R + 24) pad = i;
          for (let i = 0; i < 4; i++) if (inp.kp & KB[i]) pad = i;
          if (phase === 'show') { const k = pt - 30, s = ON() + GAP();
            if (k >= 0) { const i = Math.floor(k / s); if (i >= n) { phase = 'input'; pt = 0; pos = 0; } else if (k % s === 0) ev.push({ t: 'tick' }); } }
          else if (phase === 'input') {
            if (pad >= 0) { lit = pad; litT = 12;
              if (pad === seq[pos]) { pos++; pts += 10; ev.push({ t: 'score', x: PADS[pad][0], y: PADS[pad][1] }); pt = 0;
                if (pos === n) { pts += 20 * n; best = n; phase = 'rest'; ev.push({ t: 'good' }); } }
              else { wrong = pad; phase = 'over'; pt = 0; ev.push({ t: 'bad' }); } }
            else if (pt >= 300) { wrong = -1; phase = 'over'; pt = 0; ev.push({ t: 'bad' }); }
          } else if (phase === 'rest') { if (pt >= 45) { n++; phase = 'show'; pt = 0; } }
          else if (phase === 'over') { if (pt >= 80) g.done = true; }
          if (g.t >= END) g.done = true;
          g.score = pts; g.stats = { rounds: best };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, on = showing();
          d.bg(c, '#151238', '#0a0c18', 'rgba(139,92,255,.22)');
          d.hud(c, pts.toLocaleString('en-US'), d.timeLeft(END - g.t), 'Length ' + n);
          PADS.forEach(([x, y], i) => { const hot = on === i || (litT && lit === i) || (phase === 'over' && pt % 20 < 12 && i === seq[pos]);
            const r = R * (hot ? 1.06 : 1);
            if (hot) d.glow(c, COL[i], 70, () => d.orb(c, x, y, r, COL[i])); else d.orb(c, x, y, r, d.shade(COL[i], -.55));
            shape(c, SH[i], x, y, 58, hot ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.4)', null);
            if (phase === 'over' && wrong === i) d.title(c, '✕', x, y, 120, C.red); });
          d.circle(c, 500, 560, 92, 'rgba(10,12,18,.8)', 'rgba(255,255,255,.12)', 3);
          const msg = phase === 'show' ? 'Watch' : phase === 'input' ? pos + ' / ' + n : phase === 'rest' ? 'Yes!' : 'Oops';
          d.text(c, msg, 500, 560, phase === 'input' ? 40 : 36, phase === 'over' ? C.red : phase === 'rest' ? C.lime : C.white, 'center', 900);
          if (phase === 'input' && pt > 180) d.text(c, 'Hurry!', 500, 610, 24, C.amber, 'center', 800);
        };
      } else if (vid === 'grid') {
        const END = 75 * 60, B = 800, BX = 100, BY = 150, tg = new Uint8Array(36), fd = new Uint8Array(36);
        let K = 3, n = 3, lives = 3, phase = 'pre', pt = 0, got = 0, pts = 0, rounds = 0, maxK = 0, wrongCell = -1;
        const level = () => { n = K <= 3 ? 3 : K <= 5 ? 4 : K <= 8 ? 5 : 6; tg.fill(0); fd.fill(0); got = 0; wrongCell = -1;
          for (let j = 0; j < K;) { const i = rng.int(0, n * n - 1); if (!tg[i]) { tg[i] = 1; j++; } } phase = 'pre'; pt = 0; };
        level();
        const SHOW = () => 48 + 5 * K;
        g.step = inp => {
          if (g.done) return; g.t++; pt++;
          if (phase === 'pre') { if (pt >= 30) { phase = 'show'; pt = 0; ev.push({ t: 'whoosh' }); } }
          else if (phase === 'show') { if (pt >= SHOW()) { phase = 'input'; pt = 0; } }
          else if (phase === 'input') {
            if (inp.tap) { const cs = B / n, x = Math.floor((inp.x - BX) / cs), y = Math.floor((inp.y - BY) / cs);
              if (x >= 0 && y >= 0 && x < n && y < n) { const i = y * n + x, X = BX + (x + .5) * cs, Y = BY + (y + .5) * cs;
                if (tg[i] && !fd[i]) { fd[i] = 1; got++; pts += 10; ev.push({ t: 'pop', x: X, y: Y });
                  if (got === K) { pts += 10 * K; rounds++; maxK = Math.max(maxK, K); phase = 'win'; pt = 0; ev.push({ t: 'good' }); } }
                else if (!tg[i]) { wrongCell = i; lives--; phase = 'fail'; pt = 0; ev.push({ t: 'bad' }); } } } }
          else if (phase === 'win') { if (pt >= 35) { K = Math.min(18, K + 1); level(); } }
          else if (phase === 'fail') { if (pt >= 75) { if (lives <= 0) g.done = true; else { K = Math.max(3, K - 1); level(); } } }
          if (g.t >= END) g.done = true;
          g.score = pts; g.stats = { rounds, best: maxK };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, cs = B / n;
          d.bg(c, '#0f2438', '#0a0c18', 'rgba(41,224,255,.2)');
          d.hud(c, pts.toLocaleString('en-US'), d.timeLeft(END - g.t), K + ' tiles');
          for (let j = 0; j < 3; j++) shape(c, 4, 330 + j * 46, 59, 18, j < lives ? C.pink : 'rgba(255,255,255,.15)', null);
          d.box(c, BX - 16, BY - 16, B + 32, B + 32, 30, 'rgba(255,255,255,.04)', 'rgba(255,255,255,.08)', 3);
          const pop = phase === 'pre' ? Math.min(1, pt / 12) : 1;
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, X = BX + x * cs + 7, Y = BY + y * cs + 7, w = (cs - 14) * pop, o = (cs - 14 - w) / 2;
            const show = phase === 'show' && tg[i], reveal = (phase === 'fail' || phase === 'win') && tg[i];
            let fill = '#1f2a4a';
            if (show) fill = C.cyan; else if (fd[i]) fill = C.lime; else if (reveal) fill = phase === 'fail' ? 'rgba(41,224,255,.45)' : C.lime;
            if (show) d.glow(c, C.cyan, 30, () => d.box(c, X + o, Y + o, w, w, 18, fill)); else d.box(c, X + o, Y + o, w, w, 18, fill, 'rgba(255,255,255,.06)', 2);
            if (fd[i]) shape(c, 3, X + w / 2, Y + w / 2, w * .22, 'rgba(10,12,18,.55)', null);
            if (wrongCell === i && phase === 'fail') { d.box(c, X, Y, cs - 14, cs - 14, 18, C.red); d.title(c, '✕', X + w / 2, Y + w / 2, cs * .5, C.white); } }
          const msg = phase === 'show' ? 'Remember!' : phase === 'input' ? 'Tap the tiles: ' + got + ' / ' + K : phase === 'win' ? 'Perfect!' : phase === 'fail' ? 'Oops!' : 'Get ready…';
          d.text(c, msg, 500, 128 + 0 * fx.t, 30, phase === 'fail' ? C.red : phase === 'win' ? C.lime : C.muted, 'center', 800);
        };
      } else if (vid === 'pairs') {
        const COLS = 4, ROWS = 5, CW = 195, CH = 150, GX = 20, GY = 20, X0 = 500 - (COLS * CW + (COLS - 1) * GX) / 2, Y0 = 128, PREV = 120;
        const sym = rng.shuffle([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9]);
        const st = new Uint8Array(20), at = new Int32Array(20).fill(-99);   /* 0 down, 1 up, 2 matched; at = tick it last turned */
        let a = -1, b = -1, closeAt = 0, pairs = 0, miss = 0, pen = 0, flips = 0, flash = 0;
        const shut = () => { st[a] = 0; st[b] = 0; at[a] = at[b] = g.t; a = b = -1; };
        g.step = inp => {
          if (g.done) return; g.t++; if (flash) flash--;
          if (g.t === PREV) { ev.push({ t: 'whoosh' }); for (let i = 0; i < 20; i++) at[i] = g.t; }
          if (b >= 0 && g.t >= closeAt) shut();
          if (inp.tap && g.t > PREV) {
            const x = Math.floor((inp.x - X0 + GX / 2) / (CW + GX)), y = Math.floor((inp.y - Y0 + GY / 2) / (CH + GY));
            if (x >= 0 && y >= 0 && x < COLS && y < ROWS) { const i = y * COLS + x;
              if (b >= 0) shut();
              if (st[i] === 0) { st[i] = 1; at[i] = g.t; flips++;
                if (a < 0) { a = i; ev.push({ t: 'tick' }); }
                else if (sym[a] === sym[i]) { st[a] = st[i] = 2; at[a] = at[i] = g.t; pairs++; const cx = X0 + x * (CW + GX) + CW / 2, cy = Y0 + y * (CH + GY) + CH / 2; ev.push({ t: pairs === 10 ? 'good' : 'pop', x: cx, y: cy }); a = -1;
                  if (pairs === 10) g.done = true; }
                else { b = i; closeAt = g.t + 45; miss++; pen += 60; flash = 40; ev.push({ t: 'bad' }); } } } }
          g.score = MS(g.t + pen); g.stats = { pairs, misses: miss, flips };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#24123c', '#0a0c18', 'rgba(255,46,136,.18)');
          d.hud(c, 'Pairs ' + pairs + '/10', d.clock(g.score), miss ? miss + ' miss' + (miss > 1 ? 'es' : '') : '');
          for (let i = 0; i < 20; i++) { const x = X0 + (i % COLS) * (CW + GX), y = Y0 + Math.floor(i / COLS) * (CH + GY);
            const up = g.t < PREV || st[i] > 0, k = Math.min(1, (g.t - at[i]) / 8), sx = Math.abs(1 - 2 * Math.min(1, k)) || .02;   /* flip: shrink to 0 then grow */
            const face = k < .5 ? !up : up, w = CW * (k < 1 ? sx : 1);
            c.save(); c.translate(x + CW / 2, y + CH / 2);
            if (face) { const m = st[i] === 2;
              d.box(c, -w / 2, -CH / 2, w, CH, 20, m ? 'rgba(255,255,255,.1)' : '#f4f6fb', m ? 'rgba(198,255,61,.5)' : null, 3);
              c.scale(Math.max(.02, w / CW), 1); fade(c, m ? .45 : 1, () => shape(c, sym[i], 0, 0, 50, SYM[sym[i]], 'rgba(0,0,0,.45)')); }
            else { const gr = c.createLinearGradient(0, -CH / 2, 0, CH / 2); gr.addColorStop(0, '#8b5cff'); gr.addColorStop(1, '#5a2fd0');
              d.box(c, -w / 2, -CH / 2, w, CH, 20, gr, 'rgba(255,255,255,.18)', 3); c.scale(Math.max(.02, w / CW), 1); d.text(c, '?', 0, 4, 64, 'rgba(255,255,255,.35)', 'center', 900); }
            c.restore(); }
          if (g.t < PREV) { d.box(c, 300, 920, 400, 56, 28, 'rgba(10,12,18,.8)'); d.bar(c, 320, 940, 360, 16, 1 - g.t / PREV, C.amber); }
          if (flash) fade(c, flash / 40, () => d.title(c, '+1.00s', 500, 950, 50, C.red));
        };
      } else {   /* chimp */
        const END = 75 * 60, COLS = 6, ROWS = 5, CS = 140, X0 = 80, Y0 = 170;
        let N = 4, phase = 'pre', pt = 0, cells = [], next = 0, strikes = 0, pts = 0, rounds = 0, best = 0, wrongCell = -1;
        const level = () => { cells = rng.shuffle(Array.from({ length: COLS * ROWS }, (_, i) => i)).slice(0, N); next = 0; phase = 'pre'; pt = 0; wrongCell = -1; };
        level();
        const SHOW = () => 40 + 14 * N;
        g.step = inp => {
          if (g.done) return; g.t++; pt++;
          if (phase === 'pre') { if (pt >= 25) { phase = 'show'; pt = 0; ev.push({ t: 'whoosh' }); } }
          else if (phase === 'show' || phase === 'input') {
            if (phase === 'show' && pt >= SHOW()) { phase = 'input'; pt = 0; }
            if (inp.tap) { const x = Math.floor((inp.x - X0) / CS), y = Math.floor((inp.y - Y0) / CS);
              if (x >= 0 && y >= 0 && x < COLS && y < ROWS) { const j = cells.indexOf(y * COLS + x);
                if (j >= 0 && j >= next) {
                  if (j === next) { next++; pts += 10; if (phase === 'show') { phase = 'input'; pt = 0; } ev.push({ t: 'pop', x: X0 + (x + .5) * CS, y: Y0 + (y + .5) * CS });
                    if (next === N) { pts += 10 * N; rounds++; best = Math.max(best, N); phase = 'win'; pt = 0; ev.push({ t: 'good' }); } }
                  else { wrongCell = y * COLS + x; strikes++; phase = 'fail'; pt = 0; ev.push({ t: 'bad' }); } } } } }
          else if (phase === 'win') { if (pt >= 35) { N = Math.min(COLS * ROWS, N + 1); level(); } }
          else if (phase === 'fail') { if (pt >= 80) { if (strikes >= 3) g.done = true; else level(); } }
          if (g.t >= END) g.done = true;
          g.score = pts; g.stats = { rounds, best, strikes };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#122a2a', '#0a0c18', 'rgba(61,255,139,.16)');
          d.hud(c, pts.toLocaleString('en-US'), d.timeLeft(END - g.t), N + ' numbers');
          for (let j = 0; j < 3; j++) d.text(c, '✕', 320 + j * 40, 58, 34, j < strikes ? C.red : 'rgba(255,255,255,.15)', 'center', 900);
          d.box(c, X0 - 14, Y0 - 14, COLS * CS + 28, ROWS * CS + 28, 28, 'rgba(255,255,255,.035)', 'rgba(255,255,255,.07)', 3);
          if (phase !== 'pre') cells.forEach((cell, j) => { if (j < next) return; const X = X0 + (cell % COLS) * CS + 8, Y = Y0 + Math.floor(cell / COLS) * CS + 8, w = CS - 16;
            const open = phase === 'show' || phase === 'fail' || phase === 'win';
            if (wrongCell === cell) d.box(c, X, Y, w, w, 22, C.red);
            else d.box(c, X, Y, w, w, 22, open ? '#1d3b5a' : '#e9eefc', open ? 'rgba(41,224,255,.6)' : null, 4);
            if (open) d.text(c, String(j + 1), X + w / 2, Y + w / 2 + 3, 70, phase === 'fail' && j === next ? C.lime : C.white, 'center', 900); });
          if (phase === 'show') d.bar(c, 300, 912, 400, 18, 1 - pt / SHOW(), C.lime);
          const msg = phase === 'show' ? 'Remember the order!' : phase === 'input' ? 'Tap ' + (next + 1) + ' next' : phase === 'win' ? 'Brilliant!' : phase === 'fail' ? 'Oops! Try again' : 'Get ready…';
          d.text(c, msg, 500, 128, 30, phase === 'fail' ? C.red : phase === 'win' ? C.lime : C.muted, 'center', 800);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
