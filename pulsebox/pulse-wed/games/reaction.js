/* Reaction Rush: four ways to test how fast you are. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const MS = t => Math.round(t * 1000 / 60);
  PW.games.reaction = {
    id: 'reaction', name: 'Reaction Rush', icon: '⚡', tagline: 'How fast are your fingers?',
    variants: {
      classic: { name: 'Lightning Reflex', kind: 'time', limit: 75, min: 5 * 110,
        how: { goal: 'Tap the moment the circle turns green. Five rounds; your five reaction times are added up.', controls: 'Tap or click anywhere (or press Space) when the circle turns green.',
          scoring: 'Your total reaction time over 5 rounds. Lowest total wins. Tapping before it turns green adds a 1.00 s penalty to that round.', length: 'About 20 seconds.', ends: 'After the fifth round.' } },
      choice: { name: 'Left or Right', kind: 'time', limit: 90, min: 20 * 150,
        how: { goal: 'An arrow flashes up pointing left or right. Tap that side of the screen as fast as you can, 20 times.', controls: 'Tap the left or right half of the screen, or press the Left / Right arrow keys.',
          scoring: 'Your total time over 20 arrows. Lowest total wins. A wrong side adds a 0.50 s penalty.', length: 'About 20 to 40 seconds.', ends: 'After the 20th arrow.' } },
      gonogo: { name: 'Star Snap', kind: 'score', limit: 40, max: 40 * 400,
        how: { goal: 'Stars and bombs pop up all over the screen. Snap the stars, leave the bombs alone.', controls: 'Tap or click a star before it disappears.',
          scoring: 'A star is worth 100 points, plus up to 100 more the faster you tap it. Tapping a bomb loses 250 points. Highest score wins.', length: '40 seconds.', ends: 'When the 40 seconds are up.' } },
      sequence: { name: 'Number Dash', kind: 'time', limit: 120, min: 3 * 12 * 120,
        how: { goal: 'Numbers 1 to 12 are scattered around. Tap them in order, 1, 2, 3... Three boards in a row.', controls: 'Tap or click each number in order.',
          scoring: 'Your total time for all three boards. Lowest wins. A wrong number adds a 1.00 s penalty.', length: 'About 30 to 60 seconds.', ends: 'When the third board is cleared.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      if (vid === 'classic') {
        const waits = [0, 1, 2, 3, 4].map(() => rng.int(80, 230));   /* 1.3 to 3.8 s before green */
        let round = 0, phase = 'wait', since = 0, total = 0, last = null, fastest = 1e9, flash = 0;
        g.step = inp => {
          g.t++; since++; if (flash) flash--;
          const press = inp.tap || (inp.kp & 16);
          if (phase === 'wait') {
            if (press) { total += 60; last = { early: true }; flash = 40; ev.push({ t: 'bad' }); since = 0; phase = 'rest'; }
            else if (since >= waits[round]) { phase = 'go'; since = 0; ev.push({ t: 'go' }); }
          } else if (phase === 'go') {
            if (press) { total += since; fastest = Math.min(fastest, since); last = { ms: MS(since) }; ev.push({ t: 'good', x: 500, y: 500 }); flash = 40; since = 0; phase = 'rest'; }
          } else if (phase === 'rest' && since >= 45) { round++; since = 0; if (round >= 5) { g.done = true; } else phase = 'wait'; }
          g.score = MS(total + (phase === 'go' ? since : 0)); g.stats.fastest = fastest < 1e9 ? MS(fastest) : 9999;
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, phase === 'go' ? '#0d3a22' : '#1a1440', '#0b1020', phase === 'go' ? 'rgba(61,255,139,.35)' : 'rgba(139,92,255,.25)');
          d.hud(c, 'Round ' + Math.min(5, round + 1) + '/5', d.clock(g.score));
          const pulse = 1 + Math.sin(fx.t * 6) * .03, r = 230 * (phase === 'go' ? 1.08 : pulse);
          d.glow(c, phase === 'go' ? C.green : phase === 'wait' ? C.red : C.violet, 60, () => d.orb(c, 500, 520, r, phase === 'go' ? C.green : phase === 'wait' ? C.red : C.violet));
          d.title(c, phase === 'go' ? 'TAP!' : phase === 'wait' ? 'Wait…' : last && last.early ? 'Too soon!' : (last ? last.ms + ' ms' : ''), 500, 520, phase === 'go' ? 130 : 84);
          if (phase === 'wait') d.text(c, 'Tap when it turns green', 500, 860, 34, C.muted, 'center', 700);
        };
      } else if (vid === 'choice') {
        const dirs = Array.from({ length: 20 }, () => rng.int(0, 1)), gaps = dirs.map(() => rng.int(30, 75));
        let i = 0, phase = 'gap', since = 0, total = 0, fastest = 1e9, mark = 0, wrong = 0;
        g.step = inp => {
          g.t++; since++; if (mark) mark--;
          let side = -1; if (inp.tap) side = inp.x < 500 ? 0 : 1; if (inp.kp & 1) side = 0; if (inp.kp & 2) side = 1;
          if (phase === 'gap') { if (since >= gaps[i]) { phase = 'show'; since = 0; } }
          else if (side >= 0) {
            if (side === dirs[i]) { total += since; fastest = Math.min(fastest, since); ev.push({ t: 'good', x: side ? 750 : 250, y: 520 }); i++; mark = 14; since = 0; phase = 'gap'; if (i >= 20) g.done = true; }
            else { total += 30; wrong++; ev.push({ t: 'bad' }); mark = -14; }
          }
          g.score = MS(total + (phase === 'show' ? since : 0)); g.stats.fastest = fastest < 1e9 ? MS(fastest) : 9999;
        };
        g.draw = (c, fx) => { const d = D(), C = d.C; d.bg(c, '#12204a', '#0b1020', 'rgba(41,224,255,.22)');
          d.hud(c, Math.min(20, i + (phase === 'show' ? 1 : 0)) + '/20', d.clock(g.score), wrong ? wrong + ' wrong' : '');
          for (const s of [0, 1]) d.box(c, s ? 515 : 35, 130, 450, 820, 40, 'rgba(255,255,255,' + (phase === 'show' && dirs[i] === s ? .08 : .03) + ')', 'rgba(255,255,255,.08)', 3);
          if (phase === 'show' && i < 20) { const s = dirs[i], x = 500 + (s ? 1 : -1) * 20 * Math.sin(fx.t * 18);
            c.save(); c.translate(x, 540); if (!s) c.scale(-1, 1); d.glow(c, C.cyan, 50, () => { c.beginPath(); c.moveTo(-180, -70); c.lineTo(40, -70); c.lineTo(40, -150); c.lineTo(200, 0); c.lineTo(40, 150); c.lineTo(40, 70); c.lineTo(-180, 70); c.closePath(); c.fillStyle = C.cyan; c.fill(); }); c.restore(); }
          else d.text(c, '•  •  •', 500, 540, 80, C.muted);
          if (mark < 0) d.title(c, '+0.50s', 500, 860, 60, C.red);
        };
      } else if (vid === 'gonogo') {
        /* every item: when it appears, where, how long it stays, star or bomb */
        const items = []; let at = 40;
        while (at < 40 * 60 - 30) { const life = Math.max(34, 72 - Math.floor(at / 60)); items.push({ at, x: rng.int(110, 890), y: rng.int(200, 900), life, bomb: rng.chance(.3), r: rng.int(62, 80), hit: 0 }); at += rng.int(16, 34); }
        let pts = 0, stars = 0, bombs = 0, fastest = 1e9;
        g.step = inp => {
          g.t++;
          if (inp.tap) { let best = null;
            for (const it of items) if (!it.hit && g.t >= it.at && g.t < it.at + it.life && P.dist(inp.x, inp.y, it.x, it.y) < it.r + 12) best = it;
            if (best) { best.hit = g.t; const age = g.t - best.at;
              if (best.bomb) { pts -= 250; bombs++; ev.push({ t: 'boom', x: best.x, y: best.y }); }
              else { pts += 100 + Math.max(0, Math.round(100 * (1 - age / best.life))); stars++; fastest = Math.min(fastest, age); ev.push({ t: 'pop', x: best.x, y: best.y }); } } }
          if (g.t >= 40 * 60) g.done = true;
          g.score = Math.max(0, pts); g.stats = { stars, bombs, fastest: fastest < 1e9 ? MS(fastest) : 9999 };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C; d.bg(c, '#2a1240', '#0b1020', 'rgba(255,46,136,.2)');
          d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(40 * 60 - g.t), stars + ' ★');
          for (const it of items) { const age = g.t - it.at; if (age < 0 || age >= it.life || it.hit) continue;
            const k = Math.min(1, age / 8) * (age > it.life - 8 ? (it.life - age) / 8 : 1), r = it.r * k;
            if (it.bomb) { d.orb(c, it.x, it.y, r, '#3a3f55'); c.strokeStyle = C.amber; c.lineWidth = 6; c.beginPath(); c.moveTo(it.x + r * .5, it.y - r * .8); c.quadraticCurveTo(it.x + r, it.y - r * 1.3, it.x + r * .8, it.y - r * 1.5); c.stroke(); d.circle(c, it.x + r * .8, it.y - r * 1.5, 8 + 4 * Math.sin(fx.t * 30), C.amber); }
            else d.glow(c, C.amber, 30, () => d.star(c, it.x, it.y, r * 1.1, '#ffd23f', fx.t * 2)); }
        };
      } else {   /* sequence */
        const boards = [0, 1, 2].map(() => { const pts = []; let tries = 0;
          while (pts.length < 12 && tries++ < 4000) { const x = rng.int(100, 900), y = rng.int(190, 910); if (pts.every(p => P.dist(p.x, p.y, x, y) > 150)) pts.push({ x, y }); }
          while (pts.length < 12) pts.push({ x: 100 + (pts.length % 4) * 260, y: 230 + Math.floor(pts.length / 4) * 300 });
          return pts; });
        let b = 0, n = 0, total = 0, pen = 0, flash = 0;
        g.step = inp => {
          g.t++; total++; if (flash) flash--;
          if (inp.tap && b < 3) { const pts = boards[b]; let hit = -1;
            for (let j = n; j < 12; j++) if (P.dist(inp.x, inp.y, pts[j].x, pts[j].y) < 66) hit = j;
            if (hit === n) { ev.push({ t: 'pop', x: pts[n].x, y: pts[n].y }); n++; if (n >= 12) { b++; n = 0; ev.push({ t: 'good', x: 500, y: 500 }); if (b >= 3) g.done = true; } }
            else if (hit > n) { pen += 60; flash = 20; ev.push({ t: 'bad' }); } }
          g.score = MS(total + pen);
        };
        g.draw = (c, fx) => { const d = D(), C = d.C; d.bg(c, '#0f2a3a', '#0b1020', 'rgba(41,224,255,.2)');
          d.hud(c, 'Board ' + Math.min(3, b + 1) + '/3', d.clock(g.score), 'Next: ' + (b < 3 ? n + 1 : '✓'));
          if (b < 3) boards[b].forEach((p, j) => { if (j < n) return; const next = j === n;
            d.orb(c, p.x, p.y, next ? 62 + 4 * Math.sin(fx.t * 8) : 58, next ? C.lime : C.violet); d.text(c, String(j + 1), p.x, p.y + 2, 52, next ? C.ink : C.white, 'center', 900); });
          if (flash) d.title(c, '+1.00s', 500, 940, 56, C.red);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
