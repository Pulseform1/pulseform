/* Target Pop: four cartoon popping games (balloons, ring boards, pop-up critters, colour chains). */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const COLS = ['#ff4d5e', '#ffb020', '#3dff8b', '#29e0ff', '#8b5cff', '#ff2e88'];
  const fmt = n => Math.round(n).toLocaleString('en-US');

  /* ---------- drawing helpers (visual only) ---------- */
  function balloon(c, x, y, r, col, gold, t) {
    const d = D();
    c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y + r * 1.22);
    for (let i = 1; i <= 6; i++) c.lineTo(x + Math.sin(t * 3 + i) * 7, y + r * 1.22 + i * 16); c.stroke();
    c.beginPath(); c.moveTo(x - 9, y + r * 1.28); c.lineTo(x + 9, y + r * 1.28); c.lineTo(x, y + r * 1.12); c.closePath(); c.fillStyle = d.shade(col, -.25); c.fill();
    const gr = c.createRadialGradient(x - r * .35, y - r * .45, r * .1, x, y, r * 1.25);
    gr.addColorStop(0, '#fff'); gr.addColorStop(.22, col); gr.addColorStop(1, d.shade(col, -.5));
    const body = () => { c.beginPath(); c.ellipse(x, y, r, r * 1.2, 0, 0, Math.PI * 2); c.fillStyle = gr; c.fill(); };
    if (gold) d.glow(c, '#ffd23f', 40, body); else body();
    c.beginPath(); c.ellipse(x - r * .38, y - r * .5, r * .16, r * .3, -.5, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill();
    if (gold) d.star(c, x, y + 4, r * .42, '#fff6c8', t * 2);
  }
  function floaters(c, list, now) {
    const d = D();
    for (const p of list) { const age = now - p.t; if (age < 0 || age > 45) continue;
      c.globalAlpha = Math.max(0, 1 - age / 45); d.title(c, p.s, p.x, p.y - age * 1.6, p.big ? 58 : 44, p.col); c.globalAlpha = 1; }
  }
  const addFloat = (list, x, y, s, col, t, big) => { list.push({ x, y, s, col, t, big }); if (list.length > 10) list.shift(); };

  PW.games.target = {
    id: 'target', name: 'Target Pop', icon: '🎈', tagline: 'Pop, pop, POP!',
    variants: {
      balloons: { name: 'Balloon Bonanza', kind: 'score', limit: 32, max: 24000,
        how: { goal: 'A hundred balloons float up the screen. Pop as many as you can before they drift away, and grab the shiny golden ones.',
          controls: 'Tap or click a balloon to pop it.',
          scoring: 'A balloon is worth 100 points and a golden balloon 300. Every pop in a row without tapping empty sky raises your combo bonus, up to double points. Tapping empty sky resets the combo. Highest score wins.',
          length: '30 seconds.', ends: 'When the 30 seconds are up.' } },
      bullseye: { name: 'Bullseye Boards', kind: 'score', limit: 70, max: 1500,
        how: { goal: 'Ring boards glide across the screen one at a time. You get 15 sticky-star throws: tap the board as close to the centre as you can.',
          controls: 'Tap or click on a board while it glides past (or press Space to throw at the middle of the screen). One tap is one throw.',
          scoring: 'The gold bullseye scores 100, then the rings score 50, 30, 20 and 10. Missing the board, or letting it glide away, scores 0. The boards get faster each throw. Highest score wins.',
          length: 'About 40 to 60 seconds.', ends: 'After your 15th throw.' } },
      moles: { name: 'Critter Pop-Up', kind: 'score', limit: 42, max: 18000,
        how: { goal: 'Cheeky moles pop out of nine holes. Bop them before they hide again, but leave the sleepy bunnies alone.',
          controls: 'Tap or click a mole while it is out of its hole.',
          scoring: 'A mole is worth 100 points plus up to 50 more if you are quick. A golden mole is worth 300. Waking a sleepy bunny loses 200 points. Highest score wins.',
          length: '40 seconds.', ends: 'When the 40 seconds are up.' } },
      chain: { name: 'Colour Chain', kind: 'score', limit: 47, max: 90000,
        how: { goal: 'Bubbles of four colours bounce around. Pop them in the colour order shown at the top to build a chain and a big multiplier.',
          controls: 'Tap or click a bubble to pop it.',
          scoring: 'Each right bubble scores 50 points times your multiplier. Every 4 right pops in a row raises the multiplier by one, up to x8. Popping the wrong colour resets the multiplier to x1. Highest score wins.',
          length: '45 seconds.', ends: 'When the 45 seconds are up.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 }, fl = [];

      if (vid === 'balloons') {
        const T = 30 * 60, N = 100, goldIdx = rng.shuffle(Array.from({ length: N }, (_, i) => i)).slice(0, 10);
        const bl = [];
        for (let i = 0; i < N; i++) { const gold = goldIdx.indexOf(i) >= 0, at = 10 + i * 17 + rng.int(-5, 5);
          const ramp = 1 + .55 * at / T;
          bl.push({ at, x0: rng.int(110, 890), v: rng.range(2.6, 4.2) * ramp * (gold ? 1.3 : 1), amp: rng.range(12, 55), w: rng.range(.02, .05), ph: rng.range(0, 6.28),
            col: rng.int(0, 5), gold, r: gold ? 50 : rng.int(54, 66), hit: 0 }); }
        const pos = (b, t) => { const age = t - b.at; return [P.clamp(b.x0 + b.amp * P.sin(age * b.w + b.ph), 60, 940), 1090 - b.v * age]; };
        let pts = 0, combo = 0, pops = 0, golds = 0, misses = 0, best = 0;
        g.step = inp => {
          g.t++;
          if (inp.tap) { let hit = null, hx = 0, hy = 0;
            for (const b of bl) { if (b.hit || g.t < b.at) continue; const [x, y] = pos(b, g.t); if (y < -150) continue;
              const dx = (inp.x - x) / b.r, dy = (inp.y - y) / (b.r * 1.2); if (dx * dx + dy * dy <= 1.3) { hit = b; hx = x; hy = y; } }
            if (hit) { hit.hit = g.t; combo++; best = Math.max(best, combo); const v = Math.round((hit.gold ? 300 : 100) * (1 + Math.min(combo - 1, 10) / 10));
              pts += v; pops++; if (hit.gold) golds++;
              ev.push({ t: hit.gold ? 'good' : 'pop', x: hx, y: hy }); addFloat(fl, hx, hy, '+' + v, hit.gold ? '#ffd23f' : '#fff', g.t, hit.gold); }
            else { if (combo >= 3) ev.push({ t: 'bad' }); combo = 0; misses++; } }
          if (g.t >= T) g.done = true;
          g.score = pts; g.stats = { pops, golds, misses, bestCombo: best };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#3a7bd5', '#1a2a6c', 'rgba(255,255,255,.18)');
          c.fillStyle = 'rgba(255,255,255,.12)';
          for (let i = 0; i < 5; i++) { const cx = (i * 260 + fx.t * 12) % 1300 - 150, cy = 180 + i * 150; c.beginPath(); c.arc(cx, cy, 50, 0, 7); c.arc(cx + 55, cy - 20, 60, 0, 7); c.arc(cx + 115, cy, 45, 0, 7); c.fill(); }
          for (const b of bl) { if (b.hit || g.t < b.at) continue; const [x, y] = pos(b, g.t); if (y < -200) continue; balloon(c, x, y, b.r, COLS[b.col], b.gold, fx.t + b.at); }
          floaters(c, fl, g.t);
          d.hud(c, fmt(pts), d.timeLeft(T - g.t), combo >= 2 ? 'Combo x' + (1 + Math.min(combo - 1, 10) / 10).toFixed(1) : pops + ' popped');
        };

      } else if (vid === 'bullseye') {
        const SHOTS = 15, R = 120, RINGS = [.14, .34, .56, .78, 1], VAL = [100, 50, 30, 20, 10];
        const boards = Array.from({ length: SHOTS }, (_, i) => ({ dir: rng.chance(.5) ? 1 : -1, yc: rng.int(330, 760), amp: rng.int(30, 130), fq: rng.range(.6, 1.8), ph: rng.range(0, 6.28), D: 220 - i * 9 }));
        let shot = 0, phase = 'gap', since = 0, pts = 0, bulls = 0, last = null, marks = [], hitX = 0, hitY = 0;
        const bpos = (b, age) => { const u = age / b.D, x = b.dir > 0 ? -R + u * (1000 + 2 * R) : 1000 + R - u * (1000 + 2 * R); return [x, b.yc + b.amp * P.sin(u * b.fq * P.TAU + b.ph)]; };
        g.step = inp => {
          g.t++; since++;
          if (phase === 'gap') { if (since >= 45) { phase = 'fly'; since = 0; marks = []; ev.push({ t: 'whoosh' }); } }
          else if (phase === 'fly') { const b = boards[shot], [x, y] = bpos(b, since);
            let tx = -1, ty = -1; if (inp.tap) { tx = inp.x; ty = inp.y; } else if (inp.kp & 16) { tx = 500; ty = 545; }
            if (tx >= 0) { const dd = P.dist(tx, ty, x, y); let ring = -1; for (let i = 0; i < 5; i++) if (dd <= RINGS[i] * R) { ring = i; break; }
              const v = ring >= 0 ? VAL[ring] : 0; pts += v; if (ring === 0) bulls++;
              hitX = x; hitY = y; last = { v, x: tx, y: ty, ring, t: g.t }; marks.push({ dx: tx - x, dy: ty - y });
              ev.push({ t: ring === 0 ? 'good' : ring >= 0 ? 'hit' : 'bad', x: tx, y: ty });
              addFloat(fl, tx, ty - 40, ring === 0 ? 'BULLSEYE!' : ring >= 0 ? '+' + v : 'Miss', ring === 0 ? '#ffd23f' : ring >= 0 ? '#fff' : '#ff4d5e', g.t, ring === 0);
              phase = 'stuck'; since = 0; }
            else if (since >= b.D) { last = { v: 0, ring: -1, t: g.t }; addFloat(fl, 500, 540, 'Too slow!', '#ff4d5e', g.t, true); ev.push({ t: 'bad' }); shot++; phase = 'gap'; since = 0; if (shot >= SHOTS) g.done = true; } }
          else if (phase === 'stuck' && since >= 30) { shot++; phase = 'gap'; since = 0; if (shot >= SHOTS) g.done = true; }
          if (g.t >= 70 * 60) g.done = true;
          g.score = pts; g.stats = { bulls, shots: shot };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#123d2a', '#0b1020', 'rgba(61,255,139,.18)');
          c.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 6; i++) c.fillRect(0, 250 + i * 110, 1000, 2);
          if (shot < SHOTS && phase !== 'gap') { const b = boards[shot]; const [x, y] = phase === 'fly' ? bpos(b, since) : [hitX, hitY];
            const wob = phase === 'stuck' ? Math.sin(since * .8) * 8 * (1 - since / 30) : 0;
            c.save(); c.translate(x, y); c.rotate(wob * .01);
            d.glow(c, 'rgba(0,0,0,.6)', 30, () => d.circle(c, 0, 0, R + 8, '#5a3a1e'));
            const cols = ['#ffd23f', '#ff4d5e', '#f4f6fb', '#29e0ff', '#f4f6fb'];
            for (let i = 4; i >= 0; i--) d.circle(c, 0, 0, RINGS[i] * R, cols[i], 'rgba(0,0,0,.25)', 3);
            d.circle(c, -R * .3, -R * .35, R * .18, 'rgba(255,255,255,.18)');
            for (const m of marks) d.star(c, m.dx, m.dy, 18, '#c6ff3d', 0);
            c.restore(); }
          if (phase === 'gap' && shot < SHOTS) d.text(c, 'Throw ' + (shot + 1) + ' of ' + SHOTS, 500, 540, 48, 'rgba(255,255,255,.5)');
          floaters(c, fl, g.t);
          for (let i = 0; i < SHOTS; i++) d.circle(c, 500 - (SHOTS - 1) * 22 + i * 44, 950, 13, i < shot ? 'rgba(255,255,255,.15)' : C.lime);
          d.hud(c, fmt(pts), (SHOTS - shot) + ' left', bulls ? bulls + ' bullseye' + (bulls > 1 ? 's' : '') : '');
        };

      } else if (vid === 'moles') {
        const T = 40 * 60, HX = [220, 500, 780], HY = [380, 620, 860];
        const items = [], free = new Array(9).fill(0); let at = 40;
        while (at < T - 50) { const k = at / T, life = Math.round(88 - 40 * k) + rng.int(-6, 6);
          const opts = []; for (let h = 0; h < 9; h++) if (free[h] <= at) opts.push(h);
          if (opts.length) { const h = rng.pick(opts), r = rng(), type = r < .25 ? 'bunny' : r < .33 ? 'gold' : 'mole';
            items.push({ at, h, life, type, hit: 0 }); free[h] = at + life + 12; }
          at += Math.round(38 - 20 * k) + rng.int(-4, 4); }
        let pts = 0, moles = 0, bunnies = 0, golds = 0, fastest = 1e9;
        const rise = it => { const a = g.t - it.at; if (a < 0 || a >= it.life) return 0; if (it.hit) return Math.max(0, 1 - (g.t - it.hit) / 10); return Math.min(1, a / 8, (it.life - a) / 8); };
        g.step = inp => {
          g.t++;
          if (inp.tap) { let best = null;
            for (const it of items) { if (it.hit || g.t < it.at || g.t >= it.at + it.life) continue; const x = HX[it.h % 3], y = HY[Math.floor(it.h / 3)];
              if (Math.abs(inp.x - x) < 115 && inp.y > y - 170 && inp.y < y + 45) best = it; }
            if (best) { best.hit = g.t; const x = HX[best.h % 3], y = HY[Math.floor(best.h / 3)] - 60, age = g.t - best.at;
              if (best.type === 'bunny') { pts -= 200; bunnies++; ev.push({ t: 'bad', x, y }); addFloat(fl, x, y - 40, '-200', '#ff4d5e', g.t, true); }
              else { const v = best.type === 'gold' ? 300 : 100 + Math.max(0, Math.round(50 * (1 - age / best.life))); pts += v; if (best.type === 'gold') golds++; else moles++;
                fastest = Math.min(fastest, age); ev.push({ t: best.type === 'gold' ? 'good' : 'pop', x, y }); addFloat(fl, x, y - 40, '+' + v, best.type === 'gold' ? '#ffd23f' : '#fff', g.t, best.type === 'gold'); } } }
          if (g.t >= T) g.done = true;
          g.score = Math.max(0, pts); g.stats = { moles, golds, bunnies, fastest: fastest < 1e9 ? Math.round(fastest * 1000 / 60) : 9999 };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#2f6b2a', '#123015', 'rgba(198,255,61,.18)');
          for (let h = 0; h < 9; h++) { const x = HX[h % 3], y = HY[Math.floor(h / 3)];
            c.beginPath(); c.ellipse(x, y + 10, 120, 40, 0, 0, Math.PI * 2); c.fillStyle = '#5b3a1a'; c.fill();
            c.beginPath(); c.ellipse(x, y, 100, 30, 0, 0, Math.PI * 2); c.fillStyle = '#1a0f06'; c.fill(); }
          for (const it of items) { const k = rise(it); if (k <= 0) continue; const x = HX[it.h % 3], y = HY[Math.floor(it.h / 3)];
            c.save(); c.beginPath(); c.rect(x - 130, y - 260, 260, 260); c.clip();
            const top = y + 20 - 150 * k, bonk = it.hit && it.type !== 'bunny';
            if (it.type === 'bunny') {
              c.fillStyle = '#f4f6fb'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 28, top - 20, 18, 52, s * .15, 0, 7); c.fill(); c.fillStyle = '#ffb3c7'; c.beginPath(); c.ellipse(x + s * 28, top - 18, 8, 36, s * .15, 0, 7); c.fill(); c.fillStyle = '#f4f6fb'; }
              d.orb(c, x, top + 70, 72, '#f4f6fb');
              c.strokeStyle = '#333'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 24, top + 58, 12, .2, Math.PI - .2); c.stroke(); }
              d.circle(c, x, top + 82, 8, '#ff8fb0'); d.text(c, 'z', x + 70, top + 10 - Math.sin(fx.t * 3) * 6, 34, C.cyan); d.text(c, 'z', x + 96, top - 22 - Math.sin(fx.t * 3 + 1) * 6, 26, C.cyan);
            } else {
              const col = it.type === 'gold' ? '#ffd23f' : '#9a6a3e';
              const body = () => d.orb(c, x, top + 70, 72, col);
              if (it.type === 'gold') d.glow(c, '#ffd23f', 40, body); else body();
              c.beginPath(); c.ellipse(x, top + 95, 40, 30, 0, 0, 7); c.fillStyle = d.shade(col, .45); c.fill();
              d.circle(c, x, top + 78, 13, '#ff6b8a');
              if (bonk) { c.strokeStyle = '#222'; c.lineWidth = 5; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 26 - 9, top + 44); c.lineTo(x + s * 26 + 9, top + 60); c.moveTo(x + s * 26 + 9, top + 44); c.lineTo(x + s * 26 - 9, top + 60); c.stroke(); }
                d.star(c, x - 50, top - 5, 16, '#ffd23f', fx.t * 6); d.star(c, x + 50, top - 5, 16, '#ffd23f', -fx.t * 6); }
              else for (const s of [-1, 1]) { d.circle(c, x + s * 26, top + 52, 12, '#fff'); d.circle(c, x + s * 26 + 2, top + 54, 6, '#111'); }
            }
            c.restore();
            c.beginPath(); c.ellipse(x, y + 22, 112, 24, 0, 0, Math.PI); c.fillStyle = '#6b4520'; c.fill(); }
          floaters(c, fl, g.t);
          d.hud(c, fmt(g.score), d.timeLeft(T - g.t), moles + golds + ' bopped');
        };

      } else {   /* chain */
        const T = 45 * 60, R = 58, PAL = ['#ff4d5e', '#ffd23f', '#3dff8b', '#29e0ff'], NAMES = ['RED', 'YELLOW', 'GREEN', 'BLUE'];
        const order = rng.shuffle([0, 1, 2, 3]);
        const bub = [];
        const place = b => { b.x = rng.int(90, 910); b.y = rng.int(200, 920); const a = rng.range(0, P.TAU), s = rng.range(2.2, 3.6); b.vx = P.cos(a) * s; b.vy = P.sin(a) * s; };
        for (let i = 0; i < 12; i++) { const b = { col: i % 4, wait: 0, born: 0 }; place(b); bub.push(b); }
        let pts = 0, chain = 0, idx = 0, pops = 0, wrong = 0, best = 0, flash = 0;
        const mult = () => Math.min(8, 1 + Math.floor(chain / 4));
        g.step = inp => {
          g.t++; if (flash) flash--;
          const sp = 1 + .6 * g.t / T;
          for (const b of bub) {
            if (b.wait) { if (--b.wait === 0) { place(b); b.born = g.t; } continue; }
            b.x += b.vx * sp; b.y += b.vy * sp;
            if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx); } else if (b.x > 1000 - R) { b.x = 1000 - R; b.vx = -Math.abs(b.vx); }
            if (b.y < 175 + R) { b.y = 175 + R; b.vy = Math.abs(b.vy); } else if (b.y > 1000 - R) { b.y = 1000 - R; b.vy = -Math.abs(b.vy); }
          }
          if (inp.tap) { let hit = null, bd = 1e9;
            for (const b of bub) { if (b.wait) continue; const dd = P.dist(inp.x, inp.y, b.x, b.y); if (dd < R + 14 && dd < bd) { bd = dd; hit = b; } }
            if (hit) { const want = order[idx % 4];
              if (hit.col === want) { const v = 50 * mult(); pts += v; chain++; idx++; pops++; best = Math.max(best, chain);
                ev.push({ t: chain % 4 === 0 && mult() <= 8 && chain <= 28 ? 'good' : 'pop', x: hit.x, y: hit.y }); addFloat(fl, hit.x, hit.y, '+' + v, PAL[hit.col], g.t, mult() >= 4); }
              else { wrong++; if (chain) ev.push({ t: 'bad', x: hit.x, y: hit.y }); chain = 0; flash = 30; addFloat(fl, hit.x, hit.y, 'Wrong colour!', '#ff4d5e', g.t, false); }
              hit.wait = 18; hit.px = hit.x; hit.py = hit.y; } }
          if (g.t >= T) g.done = true;
          g.score = pts; g.stats = { pops, wrong, bestChain: best };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#1d1150', '#0b1020', flash ? 'rgba(255,77,94,.3)' : 'rgba(139,92,255,.28)');
          /* the order strip */
          d.box(c, 120, 108, 760, 60, 30, 'rgba(10,12,18,.55)', 'rgba(255,255,255,.08)', 2);
          for (let i = 0; i < 6; i++) { const col = order[(idx + i) % 4], x = 170 + i * 110, r = i === 0 ? 24 + 3 * Math.sin(fx.t * 8) : 17;
            if (i === 0) d.glow(c, PAL[col], 25, () => d.orb(c, x, 138, r, PAL[col])); else { c.globalAlpha = 1 - i * .12; d.orb(c, x, 138, r, PAL[col]); c.globalAlpha = 1; }
            if (i < 5) d.text(c, '›', x + 55, 136, 34, C.muted); }
          d.text(c, 'x' + mult(), 840, 138, 34, mult() > 1 ? C.lime : C.muted, 'center', 900);
          for (const b of bub) { if (b.wait) continue; const k = Math.min(1, (g.t - b.born) / 12), r = R * (b.born ? k : 1);
            const wob = 1 + .04 * Math.sin(fx.t * 5 + b.x * .01);
            c.save(); c.translate(b.x, b.y); c.scale(wob, 2 - wob);
            const want = order[idx % 4] === b.col;
            const draw1 = () => { const gr = c.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.3, PAL[b.col]); gr.addColorStop(1, d.shade(PAL[b.col], -.4));
              d.circle(c, 0, 0, r, gr, 'rgba(255,255,255,.5)', 3); };
            if (want) d.glow(c, PAL[b.col], 22, draw1); else draw1();
            c.beginPath(); c.ellipse(-r * .35, -r * .4, r * .18, r * .1, -.6, 0, 7); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
            c.restore(); }
          floaters(c, fl, g.t);
          d.hud(c, fmt(pts), d.timeLeft(T - g.t), 'Next: ' + NAMES[order[idx % 4]]);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
