/* Color Chaos: pick the right colour, fast. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const MS = t => Math.round(t * 1000 / 60);
  /* four game colours, far apart in brightness as well as hue, each with its own shape for colour-blind players */
  const COL = ['#ff3048', '#2f7bff', '#ffd93d', '#36f07a'], NAME = ['RED', 'BLUE', 'YELLOW', 'GREEN'];
  function shape(c, k, x, y, r, col) {
    c.beginPath();
    if (k === 0) c.arc(x, y, r * .8, 0, Math.PI * 2);
    else if (k === 1) D().rr(c, x - r * .72, y - r * .72, r * 1.44, r * 1.44, r * .18);
    else if (k === 2) { c.moveTo(x, y - r * .9); c.lineTo(x + r * .9, y + r * .68); c.lineTo(x - r * .9, y + r * .68); c.closePath(); }
    else { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
    c.fillStyle = col; c.fill();
  }
  const hsl = (h, s, l) => 'hsl(' + ((h % 360 + 360) % 360).toFixed(1) + ',' + s.toFixed(1) + '%,' + l.toFixed(1) + '%)';
  const fade = (c, a, fn) => { c.globalAlpha = Math.max(0, Math.min(1, a)); fn(); c.globalAlpha = 1; };

  PW.games.color = {
    id: 'color', name: 'Color Chaos', icon: '🎨', tagline: 'Quick eyes, quick fingers!',
    variants: {
      stroop: { name: 'Ink Spot', kind: 'score', limit: 30, max: 9500,
        how: { goal: 'A colour word appears, painted in a colour. Tap the button for the colour of the INK, not the word it spells. Tricky!',
          controls: 'Tap or click one of the four colour buttons. Each button also shows its colour name.',
          scoring: 'A right answer is worth 10 points plus a streak bonus of 2 points for every right answer in a row (up to +20). A wrong answer costs 15 points and resets your streak. Highest score wins.',
          length: '30 seconds.', ends: 'When the 30 seconds are up.' } },
      odd: { name: 'Odd One Out', kind: 'score', limit: 50, max: 33000,
        how: { goal: 'All the tiles look the same colour except one, which is a tiny bit lighter or darker. Find it! The grid gets bigger and the difference smaller every time.',
          controls: 'Tap or click the tile that is different.',
          scoring: 'Each odd tile you find is worth 100 points, plus up to 50 bonus points for finding it quickly. A wrong tap takes 2 seconds off your clock. Highest score wins.',
          length: '40 seconds of clock (wrong taps make it shorter).', ends: 'When your clock runs out.' } },
      match: { name: 'Perfect Match', kind: 'time', limit: 75, min: 5000,
        how: { goal: 'A target colour sits at the top. Find the exact same colour among the six swatches below. Twenty rounds, and the swatches get more alike as you go.',
          controls: 'Tap or click the swatch that matches the target exactly.',
          scoring: 'Your total time for all 20 rounds. A wrong swatch adds a 1.00 s penalty. Lowest time wins.', length: 'About 20 to 35 seconds.', ends: 'After the 20th match.' } },
      sort: { name: 'Color Sorter', kind: 'score', limit: 45, max: 4000,
        how: { goal: 'Coloured balls fall from the sky. Send each one into the bin of the same colour before it hits the ground. Every colour has its own shape, too.',
          controls: 'Tap a bin to send the lowest ball into it, or drag a ball onto a bin.',
          scoring: 'Each ball in the right bin is worth 10 points, up to 10 more the higher it still is, plus 2 points for every right ball in a row (up to +20). A ball in the wrong bin, or one that hits the ground, costs a heart and resets your streak. Highest score wins.',
          length: 'Up to 45 seconds.', ends: 'When you lose all 3 hearts or when the 45 seconds are up.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };

      if (vid === 'stroop') {
        const END = 30 * 60, BTN = [[60, 610], [510, 610], [60, 795], [510, 795]], BW = 430, BH = 165;
        let word = 0, ink = 1, lock = 0, pts = 0, streak = 0, right = 0, wrong = 0, best = 0, fb = 0, fbOk = true, fbBtn = -1;
        const next = () => { const w = rng.int(0, 3); let k = w; if (!rng.chance(.2)) k = (w + rng.int(1, 3)) % 4; word = w; ink = k; lock = 6; };
        next(); lock = 0;
        g.step = inp => {
          if (g.done) return; g.t++; if (lock) lock--; if (fb) fb--;
          if (inp.tap && !lock) { let b = -1; for (let i = 0; i < 4; i++) if (inp.x >= BTN[i][0] && inp.x <= BTN[i][0] + BW && inp.y >= BTN[i][1] && inp.y <= BTN[i][1] + BH) b = i;
            if (b >= 0) { fb = 18; fbBtn = b;
              if (b === ink) { streak++; best = Math.max(best, streak); right++; pts += 10 + 2 * Math.min(streak, 10); fbOk = true; ev.push({ t: streak % 5 === 0 ? 'good' : 'score', x: BTN[b][0] + BW / 2, y: BTN[b][1] + BH / 2 }); }
              else { streak = 0; wrong++; pts -= 15; fbOk = false; ev.push({ t: 'bad' }); }
              next(); } }
          if (g.t >= END) g.done = true;
          g.score = Math.max(0, pts); g.stats = { right, wrong, streak: best };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#1a1236', '#0a0c18', 'rgba(255,217,61,.12)');
          d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(END - g.t), streak > 1 ? 'Streak ×' + streak : '');
          d.text(c, 'Tap the colour of the INK', 500, 142, 34, C.muted, 'center', 800);
          d.box(c, 90, 185, 820, 370, 40, '#0b0e1c', 'rgba(255,255,255,.14)', 4);
          const k = 1 - lock / 6;
          c.save(); c.translate(500, 372); c.scale(.7 + .3 * k, .7 + .3 * k); c.globalAlpha = k;
          const size = NAME[word].length > 4 ? 170 : 200; c.font = '900 ' + size + 'px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.lineWidth = 8; c.strokeStyle = 'rgba(255,255,255,.12)'; c.strokeText(NAME[word], 0, 0); c.fillStyle = COL[ink]; c.fillText(NAME[word], 0, 0); c.restore();
          BTN.forEach(([x, y], i) => { const hot = fb && fbBtn === i, s = hot ? .96 : 1;
            c.save(); c.translate(x + BW / 2, y + BH / 2); c.scale(s, s);
            const gr = c.createLinearGradient(0, -BH / 2, 0, BH / 2); gr.addColorStop(0, d.shade(COL[i], .2)); gr.addColorStop(1, d.shade(COL[i], -.25));
            d.box(c, -BW / 2, -BH / 2, BW, BH, 32, gr, hot ? (fbOk ? '#fff' : C.red) : 'rgba(0,0,0,.3)', hot ? 8 : 4);
            if (i >= 2) d.text(c, NAME[i], 0, 4, 58, '#14203a', 'center', 900); else d.title(c, NAME[i], 0, 4, 58, '#fff'); c.restore(); });
          if (fb && !fbOk) fade(c, fb / 18, () => d.title(c, '−15', 500, 520, 70, C.red));
        };
      } else if (vid === 'odd') {
        const B = 800, BX = 100, BY = 150;
        let left = 40 * 60, L = 0, n = 2, odd = 0, h = 0, s = 60, l = 50, dl = 0, diff = 20, pt = 0, pts = 0, found = 0, wrong = 0, pen = 0, lastBonus = 0;
        const level = () => { n = Math.min(8, 2 + (L >> 1)); h = rng.int(0, 359); s = rng.int(50, 85); l = rng.int(38, 62); dl = (rng.chance(.5) ? 1 : -1) * diff; odd = rng.int(0, n * n - 1); pt = 0; };
        level();
        g.step = inp => {
          if (g.done) return; g.t++; pt++; left--; if (pen) pen--;
          if (inp.tap && pt > 10) { const cs = B / n, x = Math.floor((inp.x - BX) / cs), y = Math.floor((inp.y - BY) / cs);
            if (x >= 0 && y >= 0 && x < n && y < n) {
              if (y * n + x === odd) { lastBonus = Math.max(0, 50 - Math.floor(pt / 6)); pts += 100 + lastBonus; found++; L++; diff = Math.max(3, diff * .88); ev.push({ t: 'good', x: BX + (x + .5) * cs, y: BY + (y + .5) * cs }); level(); }
              else { left -= 120; wrong++; pen = 30; ev.push({ t: 'bad' }); } } }
          if (left <= 0) { left = 0; g.done = true; }
          g.score = pts; g.stats = { found, wrong };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, cs = B / n, pop = Math.min(1, pt / 10);
          d.bg(c, '#151a2e', '#0a0c18', 'rgba(255,255,255,.06)');
          d.hud(c, pts.toLocaleString('en-US'), d.timeLeft(left), 'Level ' + (L + 1));
          d.box(c, BX - 14, BY - 14, B + 28, B + 28, 30, 'rgba(255,255,255,.04)', 'rgba(255,255,255,.08)', 3);
          const base = hsl(h, s, l), other = hsl(h, s, l + dl), gap = Math.max(6, cs * .07);
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const w = (cs - gap * 2) * (.6 + .4 * pop), o = (cs - w) / 2;
            d.box(c, BX + x * cs + o, BY + y * cs + o, w, w, Math.min(26, w * .18), y * n + x === odd ? other : base); }
          if (pen) fade(c, pen / 30, () => d.title(c, '−2s', 500, 560, 110, C.red));
          else if (pt < 30 && found) fade(c, 1 - pt / 30, () => d.text(c, '+' + (100 + lastBonus), 500, 128, 34, C.lime, 'center', 900));
        };
      } else if (vid === 'match') {
        const SPOTS = [[230, 560], [500, 560], [770, 560], [230, 820], [500, 820], [770, 820]], R = 112, ROUNDS = 20;
        let round = 0, pt = 0, pen = 0, flash = 0, wrong = 0, th = 0, ts = 0, tl = 0, right = 0;
        const opts = Array.from({ length: 6 }, () => ({ h: 0, s: 0, l: 0, off: 0 }));
        const level = () => {
          th = rng.int(0, 359); ts = rng.int(55, 90); tl = rng.int(40, 62);
          const k = round / (ROUNDS - 1), dh = 36 - 22 * k, dlum = 15 - 8 * k; right = rng.int(0, 5);
          for (let i = 0; i < 6; i++) { const o = opts[i]; o.off = 0;
            if (i === right) { o.h = th; o.s = ts; o.l = tl; continue; }
            let a, b, tries = 0;
            do { a = rng.range(-1, 1); b = rng.range(-1, 1); tries++; } while ((a * a + b * b < .35 || opts.some((q, j) => j < i && j !== right && Math.abs(q.h - th - a * dh) < dh * .25 && Math.abs(q.l - tl - b * dlum) < dlum * .25)) && tries < 30);
            o.h = th + a * dh; o.s = ts; o.l = P.clamp(tl + b * dlum, 18, 82); }
          pt = 0;
        };
        level();
        g.step = inp => {
          if (g.done) return; g.t++; pt++; if (flash) flash--;
          if (inp.tap && pt > 10) { let hit = -1; for (let i = 0; i < 6; i++) if (P.dist(inp.x, inp.y, SPOTS[i][0], SPOTS[i][1]) < R + 10) hit = i;
            if (hit >= 0 && !opts[hit].off) {
              if (hit === right) { round++; ev.push({ t: round === ROUNDS ? 'good' : 'pop', x: SPOTS[hit][0], y: SPOTS[hit][1] }); if (round >= ROUNDS) g.done = true; else level(); }
              else { opts[hit].off = 1; pen += 60; wrong++; flash = 30; ev.push({ t: 'bad' }); } } }
          g.score = MS(g.t + pen); g.stats = { rounds: round, wrong };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, pop = Math.min(1, pt / 10);
          d.bg(c, '#1c1530', '#0a0c18', 'rgba(255,46,136,.14)');
          d.hud(c, 'Round ' + Math.min(ROUNDS, round + 1) + '/' + ROUNDS, d.clock(g.score), wrong ? wrong + ' wrong' : '');
          d.box(c, 300, 130, 400, 260, 40, 'rgba(255,255,255,.06)', 'rgba(255,255,255,.1)', 3);
          d.text(c, 'TARGET', 500, 160, 26, C.muted, 'center', 800);
          d.glow(c, 'rgba(255,255,255,.4)', 30, () => d.circle(c, 500, 275, 92, hsl(th, ts, tl), '#fff', 8));
          d.text(c, 'Find the same colour', 500, 425, 30, C.white, 'center', 700);
          SPOTS.forEach(([x, y], i) => { const o = opts[i], r = R * (.5 + .5 * pop);
            if (o.off) { d.circle(c, x, y, r * .8, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.12)', 3); d.text(c, '✕', x, y, 70, 'rgba(255,77,94,.6)', 'center', 900); return; }
            d.circle(c, x, y, r, hsl(o.h, o.s, o.l), 'rgba(255,255,255,.85)', 6); });
          if (flash) fade(c, flash / 30, () => d.title(c, '+1.00s', 500, 690, 60, C.red));
        };
      } else {   /* sort */
        const END = 45 * 60, FLOOR = 790, BINX = [20, 265, 510, 755], BW = 225, balls = [];
        for (let at = 50; at < END - 40;) { balls.push({ at, c: rng.int(0, 3), x: rng.int(150, 850), y: 70, v: 2.4 + at / 900, st: 0, bin: -1, ft: 0 }); at += Math.max(14, Math.round(64 - at / 40)) + rng.int(0, 12); }
        let pts = 0, streak = 0, best = 0, lives = 3, good = 0, bad = 0, first = 0, drag = -1, dx = 0, dy = 0, shakeBin = -1, sbt = 0;
        const send = (b, bin) => { b.st = 2; b.bin = bin; b.ft = 0; b.sx = b.x; b.sy = b.y;
          if (bin === b.c) { streak++; best = Math.max(best, streak); good++; const hb = Math.max(0, Math.floor(10 * (FLOOR - 40 - b.y) / (FLOOR - 110))); pts += 10 + 2 * Math.min(streak, 10) + hb; ev.push({ t: streak % 10 === 0 ? 'good' : 'score', x: BINX[bin] + BW / 2, y: FLOOR + 40 }); }
          else { b.wrong = 1; streak = 0; bad++; lives--; shakeBin = bin; sbt = 20; ev.push({ t: 'bad' }); } };
        g.step = inp => {
          if (g.done) return; g.t++; if (sbt) sbt--;
          let low = null;
          for (let i = first; i < balls.length; i++) { const b = balls[i]; if (b.at > g.t) break;
            if (b.st === 0 && b.at === g.t) b.st = 1;
            if (b.st === 1) { b.y += b.v; if (b.y >= FLOOR - 40) { b.st = 3; b.ft = 0; streak = 0; lives--; bad++; ev.push({ t: 'crash', x: b.x, y: FLOOR - 30 }); } else if (!low || b.y > low.y) low = b; }
            else if (b.st >= 2) b.ft++; }
          while (first < balls.length && balls[first].st >= 2 && balls[first].ft > 30) first++;
          if (inp.tap) { drag = -1;
            for (let i = first; i < balls.length; i++) { const b = balls[i]; if (b.at > g.t) break; if (b.st === 1 && P.dist(inp.x, inp.y, b.x, b.y) < 70) drag = i; }
            if (drag < 0 && inp.y >= FLOOR - 20) { for (let k = 0; k < 4; k++) if (inp.x >= BINX[k] && inp.x <= BINX[k] + BW && low) { send(low, k); break; } }
            dx = inp.x; dy = inp.y; }
          if (inp.rel && drag >= 0) { const b = balls[drag]; if (b.st === 1 && inp.y >= FLOOR - 120) for (let k = 0; k < 4; k++) if (inp.x >= BINX[k] && inp.x <= BINX[k] + BW) { send(b, k); break; } drag = -1; }
          if (inp.down) { dx = inp.x; dy = inp.y; }
          if (lives <= 0 || g.t >= END) { lives = Math.max(0, lives); g.done = true; }
          g.score = pts; g.stats = { good, bad, streak: best };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#10213a', '#0a0c18', 'rgba(41,224,255,.14)');
          d.hud(c, pts.toLocaleString('en-US'), d.timeLeft(END - g.t), streak > 1 ? 'Streak ×' + streak : '');
          for (let j = 0; j < 3; j++) { c.beginPath(); const X = 330 + j * 46, Y = 59, r = 18; c.moveTo(X, Y + r * .85); c.bezierCurveTo(X - r * 1.3, Y - r * .1, X - r * .6, Y - r * 1.1, X, Y - r * .4); c.bezierCurveTo(X + r * .6, Y - r * 1.1, X + r * 1.3, Y - r * .1, X, Y + r * .85); c.fillStyle = j < lives ? C.pink : 'rgba(255,255,255,.15)'; c.fill(); }
          c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, FLOOR - 4, 1000, 4);
          BINX.forEach((x, k) => { const sh = sbt && shakeBin === k ? Math.sin(fx.t * 60) * 8 : 0, X = x + sh;
            const gr = c.createLinearGradient(0, FLOOR, 0, 990); gr.addColorStop(0, d.shade(COL[k], .1)); gr.addColorStop(1, d.shade(COL[k], -.45));
            d.box(c, X, FLOOR + 6, BW, 180, 30, gr, 'rgba(255,255,255,.25)', 4);
            d.box(c, X + 18, FLOOR + 18, BW - 36, 16, 8, 'rgba(0,0,0,.25)');
            shape(c, k, X + BW / 2, FLOOR + 105, 46, 'rgba(255,255,255,.85)'); });
          for (let i = first; i < balls.length; i++) { const b = balls[i]; if (b.at > g.t) break;
            let x = b.x, y = b.y, r = 46, a = 1;
            if (b.st === 2) { const k = Math.min(1, b.ft / 12), tx = BINX[b.bin] + BW / 2, ty = FLOOR + 60; x = b.sx + (tx - b.sx) * k; y = b.sy + (ty - b.sy) * k - Math.sin(k * Math.PI) * 120; r = 46 * (1 - .5 * k); a = b.ft > 14 ? Math.max(0, 1 - (b.ft - 14) / 10) : 1; }
            else if (b.st === 3) { a = Math.max(0, 1 - b.ft / 20); r = 46 * (1 + b.ft / 20); }
            if (a <= 0) continue;
            fade(c, a, () => { if (drag === i) { c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 6; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(x, y); c.lineTo(dx, dy); c.stroke(); c.setLineDash([]); }
              d.orb(c, x, y, r, COL[b.c]); shape(c, b.c, x, y, r * .42, 'rgba(255,255,255,.8)'); if (b.wrong) d.text(c, '✕', x, y, r * 1.4, C.red, 'center', 900); }); }
          if (g.t < 70) fade(c, (70 - g.t) / 30, () => d.title(c, 'Sort by colour!', 500, 430, 84, C.lime));
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
