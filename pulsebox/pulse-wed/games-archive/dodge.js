/* Traffic Dodge: four ways to stay out of trouble. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const COLS = ['#ff4d5e', '#8b5cff', '#ff2e88', '#f4f6fb', '#ff8a3d', '#4d7cff', '#b06bff'];

  /* ---------- drawing helpers (browser only) ---------- */
  function carUp(c, d, x, y, w, h, col, truck) {   /* a top-down car facing up, centred on x, y */
    d.box(c, x - w / 2 + 7, y - h / 2 + 12, w, h, w * .3, 'rgba(0,0,0,.35)');
    c.fillStyle = '#14161f';
    for (const sx of [-1, 1]) for (const sy of truck ? [-.36, .3, .4] : [-.3, .3]) d.box(c, x + sx * w / 2 - 7, y + sy * h - 15, 14, 30, 5, '#14161f');
    if (truck) {
      d.box(c, x - w / 2, y - h / 2, w, h * .28, w * .25, col, 'rgba(0,0,0,.4)', 3);
      d.box(c, x - w * .36, y - h / 2 + h * .06, w * .72, h * .1, 8, 'rgba(20,30,60,.85)');
      const tg = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); tg.addColorStop(0, '#9aa3c0'); tg.addColorStop(.5, '#eef1fa'); tg.addColorStop(1, '#9aa3c0');
      d.box(c, x - w / 2 - 2, y - h / 2 + h * .3, w + 4, h * .7, 10, tg, 'rgba(0,0,0,.4)', 3);
      d.box(c, x - w * .3, y - h / 2 + h * .42, w * .6, h * .46, 8, d.shade(col, .3));
      d.circle(c, x - w * .3, y - h / 2 + 6, 6, '#fff7c2'); d.circle(c, x + w * .3, y - h / 2 + 6, 6, '#fff7c2');
      return;
    }
    const gr = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    gr.addColorStop(0, d.shade(col, -.35)); gr.addColorStop(.3, col); gr.addColorStop(.5, d.shade(col, .3)); gr.addColorStop(.7, col); gr.addColorStop(1, d.shade(col, -.35));
    d.box(c, x - w / 2, y - h / 2, w, h, w * .32, gr, 'rgba(0,0,0,.45)', 3);
    d.box(c, x - w * .36, y - h * .27, w * .72, h * .18, 9, 'rgba(18,28,60,.9)');
    d.box(c, x - w * .33, y + h * .2, w * .66, h * .12, 8, 'rgba(18,28,60,.8)');
    d.box(c, x - w * .3, y - h * .07, w * .6, h * .25, 10, d.shade(col, .12));
    d.circle(c, x - w * .3, y - h / 2 + 7, 6, '#fff7c2'); d.circle(c, x + w * .3, y - h / 2 + 7, 6, '#fff7c2');
    d.box(c, x - w * .4, y + h / 2 - 7, 14, 5, 2, '#ff3b4f'); d.box(c, x + w * .4 - 14, y + h / 2 - 7, 14, 5, 2, '#ff3b4f');
  }
  function hearts(n, of) { let s = ''; for (let i = 0; i < of; i++) s += i < n ? '♥' : '♡'; return s; }
  function coin(c, d, x, y, r, t) {
    const sq = Math.abs(Math.cos(t * 4 + x * .01)) * .7 + .3;
    c.save(); c.translate(x, y); c.scale(sq, 1);
    d.glow(c, '#ffd23f', 18, () => d.orb(c, 0, 0, r, '#ffc61a'));
    d.text(c, '★', 0, 1, r * 1.1, 'rgba(140,80,0,.7)', 'center', 900); c.restore();
  }

  PW.games.dodge = {
    id: 'dodge', name: 'Traffic Dodge', icon: '🚗', tagline: 'Keep out of the way!',
    variants: {
      lanes: { name: 'Highway Hop', kind: 'score', limit: 62, max: 6500,
        how: { goal: 'Speed down a three-lane highway and hop between lanes to miss the slower cars and trucks. The road gets faster and faster.',
          controls: 'Tap the left or right half of the screen to change lane that way, or press the Left / Right arrow keys.',
          scoring: 'Your score is how many metres you drive. A crash costs one of your 3 hearts and slows you right down, so you lose distance too.',
          length: 'Up to 60 seconds.', ends: 'When the 60 seconds are up, or when you have crashed 3 times.' } },
      meteor: { name: 'Meteor Storm', kind: 'score', limit: 62, max: 5000,
        how: { goal: 'Fly your little rocket around space and stay clear of the tumbling meteors. More and faster meteors arrive as time goes on.',
          controls: 'Hold anywhere and drag: the rocket moves the same way your finger moves, so you can keep your thumb away from it. Arrow keys also fly it.',
          scoring: '10 points for every second you survive, plus a 25 point near-miss bonus for every meteor that whizzes past close without hitting you.',
          length: 'Up to 60 seconds.', ends: 'When the 60 seconds are up, or when meteors have hit you 3 times.' } },
      coins: { name: 'Coin Cruise', kind: 'score', limit: 47, max: 27000,
        how: { goal: 'Steer along a five-lane road, weaving through traffic and grabbing the trail of gold coins.',
          controls: 'Hold and slide your finger left or right: the car follows your finger across the road. Left / Right arrow keys also steer.',
          scoring: 'Each coin is worth 10 points times your combo. Every 10 coins in a row raises the combo (up to x5). Missing a coin or crashing resets the combo, and a crash slows you down.',
          length: '45 seconds.', ends: 'When the 45 seconds are up.' } },
      cave: { name: 'Cave Copter', kind: 'score', limit: 77, max: 5500,
        how: { goal: 'Fly a helicopter through a winding crystal cave without touching the walls or the rock pillars. The cave gets narrower and faster.',
          controls: 'Hold anywhere (or hold Space / Up) to rise; let go to sink. The copter waits until your first touch.',
          scoring: 'Your score is how many metres you fly. Bumping a wall costs one of your 3 hearts.',
          length: 'Up to 75 seconds.', ends: 'When the 75 seconds are up, or when you have bumped 3 times.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const clamp = P.clamp;

      if (vid === 'lanes') {
        const LX = [300, 500, 700], PY = 800, END = 60 * 60;
        const rows = []; let wy = 1300, lastFree = 1, lastDouble = false;
        while (rows.length < 150) {
          let lanes;
          if (rng() < .38) { lanes = [rng.int(0, 2)]; lastDouble = false; }
          else { let f = rng.int(0, 2); if (lastDouble && Math.abs(f - lastFree) > 1) f = 1; lanes = [0, 1, 2].filter(l => l !== f); lastFree = f; lastDouble = true; }
          const cars = lanes.map(l => { const truck = rng.chance(.18); return { lane: l, len: truck ? 250 : 150, col: rng.int(0, 6), truck, hit: false }; });
          rows.push({ wy, cars });
          wy += rng.int(640, 840) + (cars.some(c => c.truck) ? 100 : 0);
        }
        let lane = 1, px = 500, v = 9, dist = 0, lives = 3, inv = 0, ri = 0, crashes = 0, lean = 0;
        g.step = inp => {
          g.t++; if (inv) inv--;
          let mv = 0; if (inp.tap) mv = inp.x < 500 ? -1 : 1; if (inp.kp & 1) mv = -1; if (inp.kp & 2) mv = 1;
          if (mv) { const nl = clamp(lane + mv, 0, 2); if (nl !== lane) { lane = nl; ev.push({ t: 'whoosh' }); } }
          const dx = clamp(LX[lane] - px, -30, 30); px += dx; lean = dx;
          const sT = 9 + 11 * Math.min(1, g.t / 3000); v = v < sT ? Math.min(sT, v + .12) : sT; dist += v;
          for (let i = ri; i < rows.length; i++) {
            const r = rows[i], sy = PY - (r.wy - dist); if (sy < -300) break;
            if (i === ri && sy - 130 > 1100) { ri++; continue; }
            for (const car of r.cars) if (!car.hit && !inv && Math.abs(sy - PY) < (car.len + 120) / 2 - 10 && Math.abs(LX[car.lane] - px) < 70) {
              car.hit = true; lives--; crashes++; inv = 90; v = 3; ev.push({ t: 'crash', x: px, y: PY - 60 }); }
          }
          if (lives <= 0 || g.t >= END) g.done = true;
          g.score = Math.floor(dist / 10); g.stats = { crashes, ticks: g.t };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          c.fillStyle = '#123a2a'; c.fillRect(0, 0, 1000, 1000);
          const gr = c.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, 'rgba(10,12,30,.6)'); gr.addColorStop(1, 'rgba(10,12,30,0)'); c.fillStyle = gr; c.fillRect(0, 0, 1000, 1000);
          const off = dist % 200;
          for (let y = -200 + off; y < 1100; y += 200) for (const s of [0, 1]) { const tx = s ? 900 : 100, k = ((Math.floor((dist - y) / 200) % 3) + 3) % 3;
            d.circle(c, tx + (k - 1) * 30 + 8, y + 10, 46, 'rgba(0,0,0,.25)'); d.circle(c, tx + (k - 1) * 30, y, 46, k ? '#1f8a4c' : '#2aa35a'); d.circle(c, tx + (k - 1) * 30 - 12, y - 14, 20, 'rgba(255,255,255,.12)'); }
          const rg = c.createLinearGradient(190, 0, 810, 0); rg.addColorStop(0, '#2a2f45'); rg.addColorStop(.5, '#363c58'); rg.addColorStop(1, '#2a2f45');
          c.fillStyle = rg; c.fillRect(190, 0, 620, 1000);
          c.fillStyle = '#f4f6fb'; c.fillRect(196, 0, 8, 1000); c.fillRect(796, 0, 8, 1000);
          const lo = dist % 120; c.fillStyle = 'rgba(244,246,251,.7)';
          for (let y = -120 + lo; y < 1000; y += 120) { c.fillRect(397, y, 6, 60); c.fillRect(597, y, 6, 60); }
          for (let i = ri; i < rows.length; i++) { const r = rows[i], sy = PY - (r.wy - dist); if (sy < -300) break;
            for (const car of r.cars) carUp(c, d, LX[car.lane], sy, car.truck ? 104 : 96, car.len, COLS[car.col], car.truck); }
          if (!(inv && Math.floor(fx.t * 10) % 2)) { c.save(); c.translate(px, PY); c.rotate(lean * .008); d.glow(c, C.lime, 30, () => carUp(c, d, 0, 0, 96, 150, '#c6ff3d')); c.restore(); }
          d.hud(c, g.score.toLocaleString('en-US') + ' m', d.timeLeft(END - g.t), '');
          d.text(c, hearts(lives, 3), 500, 57, 40, C.pink, 'center', 900);
          d.text(c, Math.round(v * 12) + ' km/h', 500, 960, 30, 'rgba(255,255,255,.75)', 'center', 800);
          if (g.t < 150) d.title(c, 'Tap left / right to change lane', 500, 470, 44, C.white);
        };
      } else if (vid === 'meteor') {
        const END = 60 * 60, M = [];
        let at = 30;
        while (at < END) {
          const k = at / END, side = rng.int(0, 3), u = rng.range(0, 1000);
          const sx = side === 0 ? u : side === 1 ? 1090 : side === 2 ? u : -90, sy = side === 0 ? -90 : side === 1 ? u : side === 2 ? 1090 : u;
          const tx = rng.range(150, 850), ty = rng.range(220, 880), sp = rng.range(3.2, 5.2) * (1 + k * .75), r = rng.int(24, 56);
          const dx = tx - sx, dy = ty - sy, dd = P.hypot(dx, dy) || 1, shape = [];
          for (let i = 0; i < 9; i++) shape.push(rng.range(.78, 1.08));
          M.push({ at, x: sx, y: sy, vx: dx / dd * sp, vy: dy / dd * sp, r, close: false, done: false, rot: rng.range(0, 6), spin: rng.range(-.05, .05), shape });
          at += Math.max(12, Math.round(rng.range(34, 54) * (1 - k * .62)));
        }
        let sx = 500, sy = 720, ax = 0, ay = 0, bx = 0, by = 0, lo = 0, si = 0, shields = 3, inv = 0, near = 0, hits = 0, nearFlash = 0, nfx = 0, nfy = 0;
        g.step = inp => {
          g.t++; if (inv) inv--; if (nearFlash) nearFlash--;
          if (inp.tap) { ax = inp.x; ay = inp.y; bx = sx; by = sy; }
          if (inp.down) { const tx = clamp(bx + (inp.x - ax) * 1.3, 40, 960), ty = clamp(by + (inp.y - ay) * 1.3, 140, 960);
            sx += clamp(tx - sx, -28, 28); sy += clamp(ty - sy, -28, 28); }
          const kx = (inp.k & 2 ? 1 : 0) - (inp.k & 1 ? 1 : 0), ky = (inp.k & 8 ? 1 : 0) - (inp.k & 4 ? 1 : 0);
          if (kx || ky) { sx = clamp(sx + kx * 9, 40, 960); sy = clamp(sy + ky * 9, 140, 960); if (inp.down) { ax = inp.x; ay = inp.y; bx = sx; by = sy; } }
          while (si < M.length && M[si].at <= g.t) si++;
          for (let j = lo; j < si; j++) { const m = M[j]; if (m.done) { if (j === lo) lo++; continue; }
            m.x += m.vx; m.y += m.vy;
            if (m.x < -160 || m.x > 1160 || m.y < -160 || m.y > 1160) { if (g.t - m.at > 30) m.done = true; continue; }
            const dd = P.dist(m.x, m.y, sx, sy);
            if (!inv && dd < m.r * .85 + 20) { m.done = true; shields--; hits++; inv = 100; m.close = false; ev.push({ t: 'boom', x: sx, y: sy }); continue; }
            if (dd < m.r + 75) { if (!inv) m.close = true; }
            else if (m.close) { m.close = false; m.near = true; near++; nearFlash = 40; nfx = sx; nfy = sy; ev.push({ t: 'score', x: sx, y: sy - 30 }); }
          }
          if (shields <= 0 || g.t >= END) g.done = true;
          g.score = Math.floor(g.t / 6) + near * 25; g.stats = { near, hits, ticks: g.t };
        };
        const stars = []; for (let i = 0; i < 90; i++) stars.push([(i * 397) % 1000, (i * 631) % 1000, 1 + (i % 3)]);
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#0d0a2e', '#05060f', 'rgba(139,92,255,.22)');
          for (const s of stars) { const y = (s[1] + fx.t * s[2] * 12) % 1000; c.globalAlpha = .3 + .25 * s[2]; d.circle(c, s[0], y, s[2] * 1.3, '#fff'); } c.globalAlpha = 1;
          for (let j = lo; j < si; j++) { const m = M[j]; if (m.done) continue;
            const sp = P.hypot(m.vx, m.vy), ux = m.vx / sp, uy = m.vy / sp;
            const tg = c.createLinearGradient(m.x, m.y, m.x - ux * m.r * 3, m.y - uy * m.r * 3); tg.addColorStop(0, 'rgba(255,140,40,.55)'); tg.addColorStop(1, 'rgba(255,60,40,0)');
            c.fillStyle = tg; c.beginPath(); c.moveTo(m.x - uy * m.r * .8, m.y + ux * m.r * .8); c.lineTo(m.x - ux * m.r * 3.2, m.y - uy * m.r * 3.2); c.lineTo(m.x + uy * m.r * .8, m.y - ux * m.r * .8); c.fill();
            c.save(); c.translate(m.x, m.y); c.rotate(m.rot + fx.t * m.spin * 60);
            const rg = c.createRadialGradient(-m.r * .3, -m.r * .3, m.r * .1, 0, 0, m.r); rg.addColorStop(0, '#c9a07a'); rg.addColorStop(1, '#5a3d2b');
            c.beginPath(); m.shape.forEach((f, i) => { const a = i / 9 * Math.PI * 2; c.lineTo(Math.cos(a) * m.r * f, Math.sin(a) * m.r * f); }); c.closePath();
            c.fillStyle = rg; c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 4; c.stroke();
            d.circle(c, m.r * .25, m.r * .2, m.r * .2, 'rgba(0,0,0,.2)'); d.circle(c, -m.r * .35, m.r * .3, m.r * .12, 'rgba(0,0,0,.2)'); d.circle(c, -m.r * .1, -m.r * .4, m.r * .15, 'rgba(0,0,0,.18)');
            c.restore(); }
          const blink = inv && Math.floor(fx.t * 10) % 2;
          if (!blink) { c.save(); c.translate(sx, sy); c.scale(1.35, 1.35);
            const fl = 18 + Math.sin(fx.t * 40) * 6; d.glow(c, C.amber, 20, () => { c.beginPath(); c.moveTo(-10, 22); c.lineTo(0, 22 + fl + 10); c.lineTo(10, 22); c.fillStyle = '#ffb020'; c.fill(); });
            c.beginPath(); c.moveTo(0, -34); c.quadraticCurveTo(22, -10, 16, 24); c.lineTo(-16, 24); c.quadraticCurveTo(-22, -10, 0, -34); c.closePath();
            const bg = c.createLinearGradient(-18, 0, 18, 0); bg.addColorStop(0, '#9aa3c0'); bg.addColorStop(.5, '#ffffff'); bg.addColorStop(1, '#9aa3c0'); c.fillStyle = bg; c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.stroke();
            c.fillStyle = C.pink; c.beginPath(); c.moveTo(-16, 8); c.lineTo(-28, 28); c.lineTo(-14, 24); c.fill(); c.beginPath(); c.moveTo(16, 8); c.lineTo(28, 28); c.lineTo(14, 24); c.fill();
            d.circle(c, 0, -6, 9, '#29e0ff', 'rgba(0,0,0,.4)', 3); c.restore(); }
          if (inv) d.circle(c, sx, sy, 48, null, 'rgba(41,224,255,.5)', 4);
          if (nearFlash) d.title(c, 'Close one! +25', nfx, nfy - 70 - (40 - nearFlash), 40, C.lime);
          d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(END - g.t), '');
          d.text(c, hearts(shields, 3), 500, 57, 40, C.cyan, 'center', 900);
          if (g.t < 150) d.title(c, 'Hold and drag to fly', 500, 470, 50, C.white);
        };
      } else if (vid === 'coins') {
        const LX = [220, 360, 500, 640, 780], PY = 800, END = 45 * 60;
        const rows = [], coins = []; let wy = 1500, pf = 2;
        while (rows.length < 110) {
          const nc = rng.pick([1, 2, 2, 3, 3]), lanes = rng.shuffle([0, 1, 2, 3, 4]).slice(0, nc), free = [0, 1, 2, 3, 4].filter(l => !lanes.includes(l));
          const ok = free.filter(l => Math.abs(l - pf) <= 2); const f = ok.length ? rng.pick(ok) : free[0];
          rows.push({ wy, cars: lanes.map(l => ({ lane: l, col: rng.int(0, 6), hit: false })), f });
          wy += rng.int(580, 760);
          pf = f;
        }
        for (let i = 0; i < rows.length; i++) { const r = rows[i];
          for (const o of [-60, 0, 60]) coins.push({ w: r.wy + o, x: LX[r.f], got: false });
          if (i + 1 < rows.length) { const n2 = rows[i + 1], a = r.wy + 130, b = n2.wy - 130, steps = Math.max(1, Math.round((b - a) / 70));
            for (let s = 0; s <= steps; s++) { const u = s / steps, e = u * u * (3 - 2 * u); coins.push({ w: a + (b - a) * u, x: LX[r.f] + (LX[n2.f] - LX[r.f]) * e, got: false }); } }
        }
        let px = 500, v = 10, dist = 0, inv = 0, ri = 0, ci = 0, pts = 0, streak = 0, got = 0, missed = 0, crashes = 0, best = 0, lean = 0;
        g.step = inp => {
          g.t++; if (inv) inv--;
          let dx = 0;
          if (inp.down) dx = clamp(inp.x - px, -18, 18);
          const kx = (inp.k & 2 ? 1 : 0) - (inp.k & 1 ? 1 : 0); if (kx) dx = kx * 13;
          px = clamp(px + dx, 170, 830); lean = dx;
          const sT = 10 + 6 * Math.min(1, g.t / 2400); v = v < sT ? Math.min(sT, v + .1) : sT; dist += v;
          for (let i = ri; i < rows.length; i++) { const r = rows[i], sy = PY - (r.wy - dist); if (sy < -300) break;
            if (i === ri && sy - 100 > 1100) { ri++; continue; }
            for (const car of r.cars) if (!car.hit && !inv && Math.abs(sy - PY) < 125 && Math.abs(LX[car.lane] - px) < 72) {
              car.hit = true; crashes++; inv = 75; v = 4; streak = 0; ev.push({ t: 'crash', x: px, y: PY - 60 }); }
          }
          for (let i = ci; i < coins.length; i++) { const o = coins[i], sy = PY - (o.w - dist); if (sy < PY - 80) break;
            if (!o.got && Math.abs(sy - PY) < 60 && Math.abs(o.x - px) < 62) { o.got = true; got++; pts += 10 * (1 + Math.min(4, Math.floor(streak / 10))); streak++; if (streak > best) best = streak;
              if (streak % 10 === 0 && streak <= 40) ev.push({ t: 'good', x: px, y: PY - 80 }); else if (got % 3 === 0) ev.push({ t: 'pop', x: o.x, y: sy }); }
            if (i === ci && sy > PY + 62) { if (!o.got) { missed++; streak = 0; } ci++; }
          }
          if (g.t >= END) g.done = true;
          g.score = pts; g.stats = { coins: got, missed, crashes, best };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          c.fillStyle = '#3a2a5a'; c.fillRect(0, 0, 1000, 1000);
          const off = dist % 160;
          for (let y = -160 + off; y < 1100; y += 160) { d.box(c, 20, y, 110, 120, 20, 'rgba(255,255,255,.05)'); d.box(c, 870, y + 40, 110, 120, 20, 'rgba(255,255,255,.05)');
            d.circle(c, 75, y + 60, 10, 'rgba(255,210,63,.35)'); d.circle(c, 925, y + 100, 10, 'rgba(41,224,255,.35)'); }
          const rg = c.createLinearGradient(150, 0, 850, 0); rg.addColorStop(0, '#262a40'); rg.addColorStop(.5, '#323856'); rg.addColorStop(1, '#262a40');
          c.fillStyle = rg; c.fillRect(150, 0, 700, 1000); c.fillStyle = C.amber; c.fillRect(146, 0, 8, 1000); c.fillRect(846, 0, 8, 1000);
          const lo = dist % 100; c.fillStyle = 'rgba(244,246,251,.5)';
          for (let y = -100 + lo; y < 1000; y += 100) for (let l = 0; l < 4; l++) c.fillRect(287 + l * 140, y, 6, 50);
          for (let i = ci; i < coins.length; i++) { const o = coins[i], sy = PY - (o.w - dist); if (sy < -60) break; if (!o.got) coin(c, d, o.x, sy, 24, fx.t); }
          for (let i = ri; i < rows.length; i++) { const r = rows[i], sy = PY - (r.wy - dist); if (sy < -300) break;
            for (const car of r.cars) carUp(c, d, LX[car.lane], sy, 92, 150, COLS[car.col]); }
          if (!(inv && Math.floor(fx.t * 10) % 2)) { c.save(); c.translate(px, PY); c.rotate(lean * .012); d.glow(c, C.amber, 30, () => carUp(c, d, 0, 0, 92, 150, '#ffd23f')); c.restore(); }
          const mult = 1 + Math.min(4, Math.floor(streak / 10));
          d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(END - g.t), '');
          d.text(c, 'x' + mult + '  ·  ' + streak + ' in a row', 500, 57, 28, mult > 1 ? C.amber : C.muted, 'center', 800);
          d.bar(c, 300, 108, 400, 14, (streak % 10) / 10 + (mult >= 5 ? 1 : 0), C.amber);
          if (g.t < 150) d.title(c, 'Slide to steer, grab the coins!', 500, 470, 46, C.white);
        };
      } else {   /* cave */
        const SEG = 25, N = 2100, top = [], bot = [], END = 75 * 60, PX = 260;
        let cc = 560, dc = 0; const ph = rng.range(0, 6);
        for (let i = 0; i < N; i++) {
          const k = Math.min(1, i / 1500), w = 470 - 235 * k + 28 * P.sin(i * .05 + ph);
          if (i > 40) { dc = clamp(dc + rng.range(-1.1, 1.1), -7, 7); const lo2 = 140 + w / 2, hi2 = 960 - w / 2;
            if ((cc + dc < lo2 && dc < 0) || (cc + dc > hi2 && dc > 0)) dc = -dc * .5; cc = clamp(cc + dc, lo2, hi2); }
          top.push(cc - w / 2); bot.push(cc + w / 2);
        }
        const wall = (arr, x) => { const f = x / SEG, i = Math.floor(f), u = f - i; return i >= N - 1 ? arr[N - 1] : arr[i] + (arr[i + 1] - arr[i]) * u; };
        const pillars = []; let px2 = 1700;
        while (px2 < N * SEG - 800) { const fromTop = rng.chance(.5), tp = wall(top, px2), bt = wall(bot, px2), gp = bt - tp;
          const len = gp * rng.range(.32, .42); pillars.push({ x: px2, y0: fromTop ? tp - 40 : bt - len, y1: fromTop ? tp + len : bt + 40, w: 56, fromTop });
          px2 += rng.int(700, 1050); }
        const gems = []; for (let x = 900; x < N * SEG - 200; x += 233) { gems.push({ x, h: rng.int(0, 5), s: rng.range(.5, 1) }); }
        let y = 560, vy = 0, dist = 0, v = 6.5, lives = 3, inv = 0, started = false, waited = 0, pi0 = 0, bumps = 0, flyT = 0;
        g.step = inp => {
          g.t++;
          const hold = inp.down || (inp.k & 20);
          if (!started) { waited++; if (hold || waited > 180) started = true; else { g.score = 0; return; } }
          flyT++; if (inv) inv--;
          vy = clamp(vy + (hold ? -.5 : .45), -8, 8.5); y += vy;
          v = 6.5 + 6.5 * Math.min(1, flyT / 3600); dist += v;
          const wx = dist + PX, tp = Math.max(wall(top, wx - 24), wall(top, wx), wall(top, wx + 24)), bt = Math.min(wall(bot, wx - 24), wall(bot, wx), wall(bot, wx + 24));
          let hit = y - 17 < tp || y + 17 > bt;
          while (pi0 < pillars.length && pillars[pi0].x + 60 < wx - 40) pi0++;
          for (let i = pi0; i < pillars.length && pillars[i].x - 60 < wx + 40; i++) { const p = pillars[i]; if (Math.abs(p.x - wx) < p.w / 2 + 28 && y + 16 > p.y0 && y - 16 < p.y1) hit = true; }
          if (inv) { y = clamp(y, tp + 22, bt - 22); }
          else if (hit) { lives--; bumps++; inv = 100; ev.push({ t: 'crash', x: PX, y }); const c2 = (wall(top, wx + 120) + wall(bot, wx + 120)) / 2; y = c2; vy = 0; }
          if (lives <= 0 || flyT >= END) g.done = true;
          g.score = Math.floor(dist / 10); g.stats = { bumps, ticks: flyT };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#0b1430', '#060914', 'rgba(41,224,255,.14)');
          for (let i = 0; i < 6; i++) { const x = ((i * 220 - dist * .3) % 1320 + 1320) % 1320 - 160; d.circle(c, x, 500 + 80 * Math.sin(i * 2.1), 120, 'rgba(139,92,255,.06)'); }
          const i0 = Math.floor(dist / SEG);
          const rock = (arr, edge) => { c.beginPath(); c.moveTo(-10, edge);
            for (let i = i0; i <= i0 + 1000 / SEG + 2 && i < N; i++) c.lineTo(i * SEG - dist, arr[i]);
            c.lineTo(1010, edge); c.closePath(); };
          const rg1 = c.createLinearGradient(0, 0, 0, 500); rg1.addColorStop(0, '#3a2780'); rg1.addColorStop(1, '#7552d0');
          rock(top, -10); c.fillStyle = rg1; c.fill(); c.strokeStyle = '#c6a8ff'; c.lineWidth = 8; c.stroke();
          const rg2 = c.createLinearGradient(0, 500, 0, 1000); rg2.addColorStop(0, '#7552d0'); rg2.addColorStop(1, '#3a2780');
          rock(bot, 1010); c.fillStyle = rg2; c.fill(); c.stroke();
          for (const gm of gems) { const sx = gm.x - dist; if (sx < -40 || sx > 1040) continue; const i = Math.floor(gm.x / SEG); const up = gm.h % 2, yy = up ? top[i] - 6 : bot[i] + 6;
            c.save(); c.translate(sx, yy); if (up) c.scale(1, -1); c.fillStyle = ['#29e0ff', '#ff2e88', '#c6ff3d'][gm.h % 3]; c.globalAlpha = .8;
            c.beginPath(); c.moveTo(-12 * gm.s, 0); c.lineTo(0, -46 * gm.s); c.lineTo(12 * gm.s, 0); c.fill(); c.restore(); }
          c.globalAlpha = 1;
          for (let i = pi0; i < pillars.length; i++) { const p = pillars[i], sx = p.x - dist; if (sx > 1060) break; if (sx < -60) continue;
            const pg = c.createLinearGradient(sx - 28, 0, sx + 28, 0); pg.addColorStop(0, '#5a3fa0'); pg.addColorStop(.5, '#8a6ae0'); pg.addColorStop(1, '#5a3fa0');
            d.box(c, sx - p.w / 2, p.y0, p.w, p.y1 - p.y0, 18, pg, '#c6a8ff', 4);
            d.glow(c, C.cyan, 16, () => d.circle(c, sx, p.fromTop ? p.y1 - 18 : p.y0 + 18, 8, C.cyan)); }
          const blink = inv && Math.floor(fx.t * 10) % 2, yy = started ? y : y + Math.sin(fx.t * 3) * 8;
          if (!blink) { c.save(); c.translate(PX, yy); c.rotate(clamp(vy * .04, -.3, .3));
            c.strokeStyle = '#ffb020'; c.lineWidth = 6; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-58, -4); c.stroke(); d.circle(c, -60, -4, 9, null, '#ffb020', 4);
            d.box(c, -18, 16, 40, 5, 3, '#ccd'); c.fillStyle = '#ccd'; c.fillRect(-10, 10, 4, 8); c.fillRect(10, 10, 4, 8);
            d.glow(c, C.amber, 18, () => d.orb(c, 0, 0, 24, '#ffb020'));
            d.box(c, 2, -12, 18, 14, 6, 'rgba(41,224,255,.9)');
            c.fillStyle = '#ccd'; c.fillRect(-2, -30, 4, 8); const rw = 48 * Math.abs(Math.cos(fx.t * 30)); d.box(c, -rw, -33, rw * 2, 5, 3, 'rgba(240,240,255,.9)');
            c.restore(); }
          d.hud(c, g.score.toLocaleString('en-US') + ' m', d.timeLeft(END - flyT), '');
          d.text(c, hearts(lives, 3), 500, 57, 40, C.pink, 'center', 900);
          if (!started) d.title(c, 'Hold to rise, let go to sink', 500, 860, 46, C.white);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
