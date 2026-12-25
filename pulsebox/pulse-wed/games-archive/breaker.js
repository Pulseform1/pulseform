/* Block Breaker: paddle and ball brick breaking, four ways. The ball moves in small sub-steps so it never skips a brick. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const COLS = 10, CW = 92, X0 = 40, RH = 38, TOP = 110, BR = 13, PY = 890, PH = 24, PW0 = 170;
  const ROWCOL = ['#ff4d5e', '#ff8a1f', '#ffd23f', '#3dff8b', '#29e0ff', '#8b5cff', '#ff2e88'];
  const MS = t => Math.round(t * 1000 / 60), fmt = n => Math.round(n).toLocaleString('en-US');
  /* cell values: 0 empty, 1 brick, 2 tough brick, 3 cracked tough brick, 4 star brick (multiball) */

  PW.games.breaker = {
    id: 'breaker', name: 'Block Breaker', icon: '🧱', tagline: 'Smash every last brick!',
    variants: {
      classic: { name: 'Score Attack', kind: 'score', limit: 61, max: 60000,
        how: { goal: 'Smash as many bricks as you can in 60 seconds. Clear a whole wall and a fresh one appears. The ball keeps getting faster!',
          controls: 'Drag your finger or mouse left and right to move the paddle (or use the Left / Right arrow keys). Tap or press Space to launch the ball. Where the ball hits the paddle sets its angle.',
          scoring: 'A brick is worth 50 points and a silver brick 100 (it takes two hits). Each extra brick before the ball comes back to the paddle adds 10 more. Clearing a wall is worth 500. Losing the ball costs 200 points. Highest score wins.',
          length: '60 seconds.', ends: 'When the 60 seconds are up.' } },
      clear: { name: 'Clear the Board', kind: 'time', limit: 180, min: 9000,
        how: { goal: 'Clear all 36 bricks as fast as you can. There are no lives to lose, so everyone can finish.',
          controls: 'Drag your finger or mouse left and right to move the paddle (or use the Left / Right arrow keys). Tap or press Space to launch the ball. Where the ball hits the paddle sets its angle.',
          scoring: 'Your time to clear the board. Lowest time wins. Losing the ball adds a 3.00 s penalty.',
          length: 'About 40 to 80 seconds.', ends: 'When the last brick is gone (or after 3 minutes, which counts as not finished).' } },
      multi: { name: 'Multiball Mania', kind: 'score', limit: 61, max: 90000,
        how: { goal: 'Gold star bricks burst into an extra ball. Keep as many balls bouncing as you can: the more balls in play, the more every brick is worth.',
          controls: 'Drag your finger or mouse left and right to move the paddle (or use the Left / Right arrow keys). Tap or press Space to launch the ball.',
          scoring: 'A brick is worth 40 points for every ball in play (silver bricks double). Clearing a wall is worth 500. Losing your very last ball costs 150 points; losing an extra ball costs nothing. Highest score wins.',
          length: '60 seconds.', ends: 'When the 60 seconds are up.' } },
      wall: { name: 'Falling Wall', kind: 'score', limit: 61, max: 40000,
        how: { goal: 'The brick wall keeps creeping down and new rows keep appearing at the top. Smash it back before it reaches the red line!',
          controls: 'Drag your finger or mouse left and right to move the paddle (or use the Left / Right arrow keys). Tap or press Space to launch the ball.',
          scoring: 'A brick is worth 50 points and a silver brick 100. Each extra brick before the ball comes back to the paddle adds 10 more. Every row that crosses the red line is crushed and costs 300 points. Losing the ball costs 200. Highest score wins.',
          length: '60 seconds.', ends: 'When the 60 seconds are up.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const T = 60 * 60;
      let rows = [], y0 = 160;
      /* a symmetric layout with exactly n bricks (n even), `tough` of them silver and `stars` gold */
      const layout = (nr, n, tough, stars) => {
        const half = []; for (let r = 0; r < nr; r++) for (let c = 0; c < 5; c++) half.push(r * 5 + c);
        const pick = rng.shuffle(half).slice(0, n / 2), kinds = rng.shuffle(pick.map((_, i) => i < tough / 2 ? 2 : i < (tough + stars) / 2 ? 4 : 1));
        const out = []; for (let r = 0; r < nr; r++) out.push(new Int8Array(COLS));
        pick.forEach((h, i) => { const r = Math.floor(h / 5), c = h % 5; out[r][c] = kinds[i]; out[r][9 - c] = kinds[i]; });
        return out;
      };
      const wallRow = () => { const row = new Int8Array(COLS), cells = rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 6); cells.forEach((c, i) => row[c] = i < 1 ? 2 : 1); return row; };
      const newBoard = () => {
        if (vid === 'classic') rows = layout(6, 44, 8, 0);
        else if (vid === 'clear') rows = layout(6, 36, 0, 0);
        else if (vid === 'multi') rows = layout(7, 50, 10, 8);
        else { rows = []; for (let i = 0; i < 5; i++) rows.push(wallRow()); }
        y0 = vid === 'wall' ? 130 : vid === 'multi' ? 220 : 250;
      };
      newBoard();
      let left = 0; const countLeft = () => { let n = 0; for (const r of rows) for (let c = 0; c < COLS; c++) if (r[c]) n++; return n; };
      left = countLeft();

      let px = 500, lastX = -1, pw = PW0;
      const balls = []; for (let i = 0; i < 6; i++) balls.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, stuck: false, since: 0 });
      let pts = 0, bricks = 0, lost = 0, pen = 0, combo = 0, bestCombo = 0, boards = 0, crushed = 0, serves = 0, pause = 0, msgT = -999, msg = '', msgCol = '#fff', paddleHit = -99;
      const live = () => { let n = 0; for (const b of balls) if (b.on) n++; return n; };
      const serve = () => { for (const b of balls) b.on = false; const b = balls[0]; b.on = true; b.stuck = true; b.since = 0; b.x = px; b.y = PY - BR; combo = 0; };
      serve();
      const say = (s, col) => { msg = s; msgCol = col; msgT = g.t; };
      const speed = () => vid === 'clear' ? 9.5 + 3.5 * Math.min(1, g.t / 3600) : vid === 'classic' ? 9 + 6 * g.t / T : 9 + 4 * g.t / T;

      const breakCell = (r, c, b) => {
        const v = rows[r][c], cx = X0 + c * CW + CW / 2, cy = y0 + r * RH + RH / 2;
        if (v === 2) { rows[r][c] = 3; ev.push({ t: 'hit', x: cx, y: cy }); return; }
        rows[r][c] = 0; left--; bricks++; combo++; bestCombo = Math.max(bestCombo, combo);
        let val;
        if (vid === 'multi') val = 40 * live() * (v === 3 ? 2 : 1);
        else val = (v === 3 ? 100 : 50) + 10 * Math.min(combo - 1, 15);
        pts += val;
        if (v === 4) { const nb = balls.find(q => !q.on);
          if (nb) { const s = Math.sqrt(b.vx * b.vx + b.vy * b.vy), a = (bricks % 2 ? .5 : -.5); nb.on = true; nb.stuck = false; nb.x = cx; nb.y = cy;
            nb.vx = s * P.sin(a); nb.vy = s * P.cos(a); ev.push({ t: 'good', x: cx, y: cy }); say('MULTIBALL!', '#ffd23f'); } else ev.push({ t: 'pop', x: cx, y: cy }); }
        else ev.push({ t: bricks % 3 === 0 ? 'pop' : 'score', x: cx, y: cy });
      };
      /* the ball against the bricks: find the nearest overlapping brick, reflect off its closest face */
      const hitBricks = b => {
        const r0 = Math.floor((b.y - BR - y0) / RH), r1 = Math.floor((b.y + BR - y0) / RH), c0 = Math.floor((b.x - BR - X0) / CW), c1 = Math.floor((b.x + BR - X0) / CW);
        let br = -1, bc = -1, bd = 1e9;
        for (let r = Math.max(0, r0); r <= Math.min(rows.length - 1, r1); r++) for (let c = Math.max(0, c0); c <= Math.min(COLS - 1, c1); c++) {
          if (!rows[r][c]) continue; const L = X0 + c * CW, Tt = y0 + r * RH, qx = P.clamp(b.x, L, L + CW), qy = P.clamp(b.y, Tt, Tt + RH), dd = (b.x - qx) * (b.x - qx) + (b.y - qy) * (b.y - qy);
          if (dd < BR * BR && dd < bd) { bd = dd; br = r; bc = c; } }
        if (br < 0) return;
        const L = X0 + bc * CW, Tt = y0 + br * RH, qx = P.clamp(b.x, L, L + CW), qy = P.clamp(b.y, Tt, Tt + RH), dx = b.x - qx, dy = b.y - qy;
        if (dx === 0 && dy === 0) { /* centre inside (the wall moved onto it): push out downward */ b.vy = Math.abs(b.vy); b.y = Tt + RH + BR; }
        else if (Math.abs(dx) > Math.abs(dy)) { b.vx = dx > 0 ? Math.abs(b.vx) : -Math.abs(b.vx); b.x = qx + (dx > 0 ? BR : -BR); }
        else { b.vy = dy > 0 ? Math.abs(b.vy) : -Math.abs(b.vy); b.y = qy + (dy > 0 ? BR : -BR); }
        breakCell(br, bc, b);
      };
      const moveBall = (b, spd) => {
        const m = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1; b.vx *= spd / m; b.vy *= spd / m;
        if (Math.abs(b.vy) < spd * .25) { b.vy = (b.vy < 0 ? -1 : 1) * spd * .25; b.vx = (b.vx < 0 ? -1 : 1) * Math.sqrt(spd * spd - b.vy * b.vy); }
        const n = Math.ceil(spd / 4);
        for (let i = 0; i < n; i++) {
          b.x += b.vx / n; b.y += b.vy / n;
          if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx); } else if (b.x > 1000 - BR) { b.x = 1000 - BR; b.vx = -Math.abs(b.vx); }
          if (b.y < TOP + BR) { b.y = TOP + BR; b.vy = Math.abs(b.vy); }
          hitBricks(b);
          if (b.vy > 0 && b.y + BR >= PY && b.y - BR <= PY + PH && b.x >= px - pw / 2 - BR && b.x <= px + pw / 2 + BR) {
            const off = P.clamp((b.x - px) / (pw / 2 + BR), -1, 1), a = off * 1.05; b.vx = spd * P.sin(a); b.vy = -spd * P.cos(a); b.y = PY - BR;
            combo = 0; paddleHit = g.t; ev.push({ t: 'hit', x: b.x, y: PY }); }
          if (b.y > 1000 + BR) { b.on = false; return; }
        }
      };

      g.step = inp => {
        if (g.done) return;
        g.t++;
        /* paddle */
        let target = px;
        if (inp.down || inp.x !== lastX) target = inp.x; else if (inp.k & 1) target = px - 20; else if (inp.k & 2) target = px + 20;
        lastX = inp.x;
        px += P.clamp(target - px, -48, 48); px = P.clamp(px, pw / 2, 1000 - pw / 2);
        if (pause) { pause--; if (!pause) serve(); }
        else {
          const spd = speed();
          for (const b of balls) { if (!b.on) continue;
            if (b.stuck) { b.x = px; b.y = PY - BR; b.since++;
              if (inp.tap || (inp.kp & 16) || b.since > 75) { b.stuck = false; serves++; const a = serves % 2 ? .38 : -.38; b.vx = spd * P.sin(a); b.vy = -spd * P.cos(a); ev.push({ t: 'whoosh' }); }
              continue; }
            moveBall(b, spd);
            if (!b.on && live() === 0) {
              lost++;
              if (vid === 'clear') { pen += 180; say('+3.00s', '#ff4d5e'); }
              else if (vid === 'multi') { pts -= 150; say('-150', '#ff4d5e'); }
              else { pts -= 200; say('-200', '#ff4d5e'); }
              ev.push({ t: 'bad' }); serve();
            }
          }
          /* the falling wall */
          if (vid === 'wall') {
            y0 += .12 + .22 * g.t / T;
            while (y0 > TOP + 6) { rows.unshift(wallRow()); y0 -= RH; left = countLeft(); }
            while (rows.length && !rows[rows.length - 1].some(v => v)) rows.pop();
            if (rows.length && y0 + rows.length * RH > 740) { const r = rows.pop(); let n = 0; for (let c = 0; c < COLS; c++) if (r[c]) n++; left -= n; crushed++; pts -= 300; ev.push({ t: 'crash', x: 500, y: 740 }); say('CRUSHED! -300', '#ff4d5e'); }
          }
          if (vid !== 'wall' && left <= 0) {
            if (vid === 'clear') { g.done = true; ev.push({ t: 'good', x: 500, y: 400 }); }
            else { pts += 500; boards++; say('WALL CLEARED! +500', '#c6ff3d'); ev.push({ t: 'good', x: 500, y: 400 }); newBoard(); left = countLeft(); for (const b of balls) b.on = false; pause = 50; }
          }
        }
        if (vid !== 'clear' && g.t >= T) g.done = true;
        g.score = vid === 'clear' ? MS(g.t + pen) : Math.max(0, pts);
        g.stats = { bricks, lost, boards, crushed, bestCombo };
      };

      g.draw = (c, fx) => { const d = D(), C = d.C;
        d.bg(c, vid === 'wall' ? '#2a1030' : vid === 'multi' ? '#102a3a' : '#141a44', '#070a14', vid === 'wall' ? 'rgba(255,77,94,.18)' : 'rgba(41,224,255,.18)');
        if (vid === 'wall') { c.setLineDash([24, 16]); c.strokeStyle = 'rgba(255,77,94,' + (.5 + .3 * Math.sin(fx.t * 6)) + ')'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 740); c.lineTo(1000, 740); c.stroke(); c.setLineDash([]); }
        /* bricks */
        for (let r = 0; r < rows.length; r++) { const y = y0 + r * RH; if (y + RH < TOP - 4) continue;
          for (let k = 0; k < COLS; k++) { const v = rows[r][k]; if (!v) continue; const x = X0 + k * CW;
            const base = v === 2 || v === 3 ? '#b8c2dc' : v === 4 ? '#ffd23f' : ROWCOL[(r + (vid === 'wall' ? Math.round((y0 - 130) / RH) * 0 : 0)) % ROWCOL.length];
            const gr = c.createLinearGradient(0, y + 3, 0, y + RH - 3); gr.addColorStop(0, d.shade(base, .35)); gr.addColorStop(1, d.shade(base, -.25));
            const one = () => d.box(c, x + 3, y + 3, CW - 6, RH - 6, 9, gr, 'rgba(0,0,0,.25)', 2);
            if (v === 4) d.glow(c, '#ffd23f', 18, one); else one();
            c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(x + 12, y + 8, CW - 24, 4);
            if (v === 4) d.star(c, x + CW / 2, y + RH / 2 + 1, 12, '#fff6c8', fx.t * 2);
            if (v === 2 || v === 3) { d.circle(c, x + 12, y + RH / 2, 3, '#6a7490'); d.circle(c, x + CW - 12, y + RH / 2, 3, '#6a7490'); }
            if (v === 3) { c.strokeStyle = 'rgba(30,30,50,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 30, y + 6); c.lineTo(x + 44, y + 20); c.lineTo(x + 38, y + 32); c.moveTo(x + 44, y + 20); c.lineTo(x + 60, y + 16); c.stroke(); } } }
        /* paddle */
        const glowP = g.t - paddleHit < 8 ? 40 : 20;
        d.glow(c, C.cyan, glowP, () => { const gr = c.createLinearGradient(0, PY, 0, PY + PH); gr.addColorStop(0, '#bff6ff'); gr.addColorStop(1, '#1a9cc0'); d.box(c, px - pw / 2, PY, pw, PH, PH / 2, gr); });
        d.box(c, px - pw / 2 + 14, PY + 4, pw - 28, 5, 3, 'rgba(255,255,255,.6)');
        /* balls with a short trail */
        for (const b of balls) { if (!b.on) continue;
          if (!b.stuck) for (let i = 4; i >= 1; i--) { c.globalAlpha = .12 * (5 - i); d.circle(c, b.x - b.vx * i * .9, b.y - b.vy * i * .9, BR * (1 - i * .12), C.lime); }
          c.globalAlpha = 1; d.glow(c, C.lime, 24, () => d.orb(c, b.x, b.y, BR, '#e8ffb0')); }
        if (balls[0].on && balls[0].stuck && !pause) d.text(c, 'Tap to launch', 500, 820, 34, 'rgba(255,255,255,.7)');
        const ft = g.t - msgT; if (ft < 70) { c.globalAlpha = Math.max(0, 1 - ft / 70); d.title(c, msg, 500, 560 - ft * .6, 64, msgCol); c.globalAlpha = 1; }
        const sub = vid === 'multi' ? live() + ' ball' + (live() === 1 ? '' : 's') : vid === 'clear' ? left + ' bricks left' : combo > 1 ? 'Combo ' + combo : '';
        if (vid === 'clear') d.hud(c, left + ' left', d.clock(g.score), lost ? lost + ' lost' : '');
        else d.hud(c, fmt(g.score), d.timeLeft(T - g.t), sub);
      };
      g.balls = balls; g.board = () => ({ rows, y0, px, pw });
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
