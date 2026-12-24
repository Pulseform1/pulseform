/* Basketball Blitz: pull back and let go to shoot hoops, with real (deterministic) ball physics. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const BR = 30, GRAV = .5, FLOOR = 930, RIM_R = 7, RIM_HALF = 58, SUB = 4, KV = .085, VMAX = 36, MINPULL = 30;
  const fmt = n => Math.round(n).toLocaleString('en-US');

  PW.games.hoops = {
    id: 'hoops', name: 'Basketball Blitz', icon: '🏀', tagline: 'Swish, swish, SWISH!',
    variants: {
      blitz: { name: '45-Second Blitz', kind: 'score', limit: 48, max: 450,
        how: { goal: 'Sink as many baskets as you can from your spot in 45 seconds.',
          controls: 'Press anywhere, pull back away from the hoop like a slingshot, and let go to shoot. Pull further for a harder shot. A faint guide shows the start of your shot while you pull.',
          scoring: 'A basket is worth 2 points, or 3 if it is a clean swish that touches nothing but net. Make 3 in a row and you are ON FIRE: every basket counts double until you miss. Highest score wins.',
          length: '45 seconds.', ends: 'When the 45 seconds are up (a ball already in the air still counts if it goes in before the buzzer).' } },
      moving: { name: 'Moving Hoop', kind: 'score', limit: 48, max: 450,
        how: { goal: 'The hoop slides from side to side and keeps getting faster. Time your shots to sink as many as you can in 45 seconds.',
          controls: 'Press anywhere, pull back away from the hoop like a slingshot, and let go to shoot. Pull further for a harder shot. A faint guide shows the start of your shot while you pull.',
          scoring: 'A basket is worth 2 points, or 3 for a clean swish. Make 3 in a row and you are ON FIRE: every basket counts double until you miss. Highest score wins.',
          length: '45 seconds.', ends: 'When the 45 seconds are up.' } },
      world: { name: 'Around the World', kind: 'time', limit: 120, min: 6000,
        how: { goal: 'Score one basket from each of the 7 numbered spots, in order, as fast as you can. Some spots are close, some are deep, some are up on a step.',
          controls: 'Press anywhere, pull back away from the hoop like a slingshot, and let go to shoot. Pull further for a harder shot. A faint guide shows the start of your shot while you pull.',
          scoring: 'Your time to score from all 7 spots. Lowest time wins. A miss does not cost points, only the time it takes to shoot again.',
          length: 'About 30 to 60 seconds.', ends: 'When you score from the 7th spot (or after 2 minutes, which counts as not finished).' } },
      wind: { name: 'Windy Deep Shots', kind: 'score', limit: 48, max: 400,
        how: { goal: 'Three balls sit at a close, a middle and a deep spot. The wind changes after every shot, so watch the flag and pick your shot. Deeper shots score more.',
          controls: 'Press on or near a ball to pick it up, pull back away from the hoop like a slingshot, and let go to shoot. The faint guide does not include the wind!',
          scoring: 'A basket from the close spot scores 2, the middle spot 3 and the deep spot 5. A clean swish adds 1 more. Highest score wins.',
          length: '45 seconds.', ends: 'When the 45 seconds are up.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const T = 45 * 60;
      /* hoop */
      const hoop = { x: 790, y: 400, baseX: 790 };
      /* moving hoop motion: two sines with seeded phases, same amplitude and speed for everyone */
      const mph1 = rng.range(0, 6.28), mph2 = rng.range(0, 6.28);
      let mphase = 0;
      /* ball */
      const ball = { x: 0, y: 0, vx: 0, vy: 0, fly: false, age: 0, touched: false, scored: false, floor: 0 };
      let spotX = 200, spotY = FLOOR - BR, pulling = false, px0 = 0, py0 = 0, ballSel = 0;
      let pts = 0, makes = 0, shots = 0, swishes = 0, streak = 0, bestStreak = 0, lastScoreT = -999, lastSwish = false, lastPts = 0, flashT = -999, flashTxt = '', flashCol = '#fff';
      /* variant set-up */
      let spots = null, spotIdx = 0, racks = null, winds = null, wind = 0;
      if (vid === 'blitz') { spotX = rng.int(170, 260); }
      else if (vid === 'moving') { spotX = 180; hoop.baseX = 640; }
      else if (vid === 'world') {
        /* 7 distance bands, each jittered; some on a step; visited in a shuffled order */
        const bands = [600, 520, 450, 380, 310, 240, 160];
        const steps = rng.shuffle([0, 0, 0, 0, 1, 1, 2]);
        spots = rng.shuffle(bands.map((x, i) => ({ x: x + rng.int(-8, 8), h: steps[i] * 90 })));
        spotX = spots[0].x; spotY = FLOOR - spots[0].h - BR;
      } else if (vid === 'wind') {
        racks = [{ x: 560, v: 2 }, { x: 380, v: 3 }, { x: 160, v: 5 }];
        winds = Array.from({ length: 120 }, () => { const m = rng.range(.02, .09); return rng.chance(.5) ? m : -m; });
        wind = winds[0]; spotX = racks[0].x; ballSel = 0;
      }
      const resetBall = () => { ball.fly = false; ball.x = spotX; ball.y = spotY; ball.vx = ball.vy = 0; ball.age = 0; ball.touched = false; ball.scored = false; ball.floor = 0; };
      resetBall(); g.ball = ball;

      const bounce = (cx, cy, rad, rest) => {   /* ball against a fixed circle (rim end or board point) */
        const dx = ball.x - cx, dy = ball.y - cy, dd = dx * dx + dy * dy, min = BR + rad;
        if (dd >= min * min || dd === 0) return false;
        const d = Math.sqrt(dd), nx = dx / d, ny = dy / d; ball.x = cx + nx * min; ball.y = cy + ny * min;
        const vn = ball.vx * nx + ball.vy * ny; if (vn < 0) { ball.vx -= (1 + rest) * vn * nx; ball.vy -= (1 + rest) * vn * ny; ball.vx *= .96; ball.vy *= .96; }
        return true;
      };
      const endShot = () => {
        if (!ball.scored) { if (streak >= 3) { flashT = g.t; flashTxt = 'Fire out!'; flashCol = '#ff4d5e'; } streak = 0; }
        if (vid === 'wind') { wind = winds[Math.min(winds.length - 1, shots)]; }
        resetBall();
      };
      const score = () => {
        ball.scored = true; makes++; streak++; bestStreak = Math.max(bestStreak, streak); lastScoreT = g.t; lastSwish = !ball.touched; if (lastSwish) swishes++;
        let v;
        if (vid === 'world') { v = 0; spotIdx++; flashTxt = spotIdx >= 7 ? 'AROUND THE WORLD!' : (lastSwish ? 'Swish! ' : 'Nice! ') + (7 - spotIdx) + ' to go'; }
        else if (vid === 'wind') { v = racks[ballSel].v + (lastSwish ? 1 : 0); flashTxt = (lastSwish ? 'SWISH! ' : '') + '+' + v; }
        else { v = (lastSwish ? 3 : 2) * (streak > 3 ? 2 : 1); flashTxt = (lastSwish ? 'SWISH! ' : '') + '+' + v + (streak === 3 ? '  ON FIRE!' : ''); }
        pts += v; lastPts = v; flashT = g.t; flashCol = lastSwish ? '#c6ff3d' : '#ffd23f';
        ev.push({ t: lastSwish ? 'good' : 'score', x: hoop.x, y: hoop.y + 40 });
        if (vid === 'world' && spotIdx >= 7) g.done = true;
      };

      g.step = inp => {
        if (g.done) return;
        g.t++;
        /* hoop movement */
        if (vid === 'moving') { mphase += .014 + .016 * g.t / T; hoop.x = hoop.baseX + 170 * (.65 * P.sin(mphase + mph1) + .35 * P.sin(mphase * 1.7 + mph2)); }
        else hoop.x = hoop.baseX;
        /* aiming */
        if (!ball.fly) {
          if (inp.tap) { pulling = true; px0 = inp.x; py0 = inp.y;
            if (vid === 'wind') { let bi = 0, bd = 1e9; for (let i = 0; i < 3; i++) { const dd = Math.abs(inp.x - racks[i].x); if (dd < bd) { bd = dd; bi = i; } } ballSel = bi; spotX = racks[bi].x; ball.x = spotX; } }
          if (pulling && inp.rel) { pulling = false;
            let vx = (px0 - inp.x) * KV, vy = (py0 - inp.y) * KV; const m = Math.sqrt(vx * vx + vy * vy);
            if (m * (1 / KV) >= MINPULL) { if (m > VMAX) { vx *= VMAX / m; vy *= VMAX / m; }
              ball.vx = vx; ball.vy = vy; ball.fly = true; ball.age = 0; shots++; ev.push({ t: 'whoosh' }); } }
          if (!inp.down) pulling = false;
        } else pulling = false;
        /* flight */
        if (ball.fly) {
          ball.age++;
          const rimL = hoop.x - RIM_HALF, rimR = hoop.x + RIM_HALF, bx = hoop.x + RIM_HALF + 16, bTop = hoop.y - 170, bBot = hoop.y + 25;
          for (let s = 0; s < SUB; s++) {
            ball.vy += GRAV / SUB; if (vid === 'wind') ball.vx += wind / SUB;
            const oy = ball.y; ball.x += ball.vx / SUB; ball.y += ball.vy / SUB;
            /* through the hoop, moving down, between the rim ends */
            if (!ball.scored && ball.vy > 0 && oy < hoop.y && ball.y >= hoop.y && ball.x > rimL && ball.x < rimR) score();
            /* rim ends */
            if (bounce(rimL, hoop.y, RIM_R, .55) || bounce(rimR, hoop.y, RIM_R, .55)) { if (!ball.touched || ball.age % 6 === 0) ev.push({ t: 'hit', x: ball.x, y: ball.y }); ball.touched = true; }
            /* backboard: a capsule from (bx, bTop) to (bx, bBot) */
            const cy = P.clamp(ball.y, bTop, bBot);
            if (bounce(bx, cy, 7, .6)) { if (!ball.touched) ev.push({ t: 'hit', x: ball.x, y: ball.y }); ball.touched = true; }
            /* step block (around the world) is drawn only; floor */
            if (ball.y > FLOOR - BR) { ball.y = FLOOR - BR; ball.vy = -ball.vy * .55; ball.vx *= .8; ball.floor++; }
          }
          const gone = ball.x < -100 || ball.x > 1100 || ball.floor >= 1 || ball.age > 300 || (ball.scored && ball.y > hoop.y + 140);
          if (gone) endShot();
        }
        if (vid !== 'world' && g.t >= T && !ball.fly) g.done = true;
        if (vid !== 'world' && g.t >= T + 90) g.done = true;   /* buzzer-beater grace */
        if (vid === 'world') { if (!g.done && spots[spotIdx]) { spotX = spots[spotIdx].x; spotY = FLOOR - spots[spotIdx].h - BR; if (!ball.fly) { ball.x = spotX; ball.y = spotY; } } g.score = Math.round(g.t * 1000 / 60); }
        else g.score = pts;
        g.stats = { makes, shots, swishes, bestStreak };
      };

      g.draw = (c, fx) => { const d = D(), C = d.C;
        d.bg(c, '#3a1d5c', '#0b1020', 'rgba(255,176,32,.2)');
        /* crowd dots */
        for (let i = 0; i < 40; i++) { const x = (i * 97) % 1000, y = 160 + (i * 53) % 140; d.circle(c, x, y + Math.sin(fx.t * 3 + i) * (g.t - lastScoreT < 60 ? 6 : 1), 10, ['rgba(255,46,136,.25)', 'rgba(41,224,255,.25)', 'rgba(198,255,61,.22)'][i % 3]); }
        /* floor */
        const fg = c.createLinearGradient(0, FLOOR, 0, 1000); fg.addColorStop(0, '#c98a4b'); fg.addColorStop(1, '#7a4a22'); c.fillStyle = fg; c.fillRect(0, FLOOR, 1000, 70);
        c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(0, FLOOR, 1000, 4);
        /* spots / racks */
        if (vid === 'world') spots.forEach((s, i) => { const done = i < spotIdx, cur = i === spotIdx;
          if (s.h) { d.box(c, s.x - 42, FLOOR - s.h, 84, s.h + 6, 10, '#4a5578', 'rgba(255,255,255,.15)', 3); }
          const ty = FLOOR - s.h + (s.h ? 30 : 36);
          d.text(c, done ? '✓' : String(i + 1), s.x, ty, 30, done ? C.green : cur ? C.lime : C.muted, 'center', 900); });
        if (vid === 'wind') racks.forEach((r, i) => { d.text(c, r.v + ' pts', r.x, FLOOR + 36, 28, i === ballSel ? C.lime : C.muted, 'center', 900);
          if (ball.fly ? true : i !== ballSel) { c.globalAlpha = (ball.fly && i === ballSel) ? .25 : .9; d.orb(c, r.x, FLOOR - BR, BR, '#ff8a1f'); c.globalAlpha = 1; } });
        if (vid === 'blitz' || vid === 'moving') { c.fillStyle = 'rgba(198,255,61,.5)'; c.beginPath(); c.ellipse(spotX, FLOOR + 6, 50, 10, 0, 0, 7); c.fill(); }
        /* hoop: pole, backboard, net, rim */
        const hx = hoop.x, hy = hoop.y, bx = hx + RIM_HALF + 16;
        d.box(c, bx + 6, hy - 60, 18, FLOOR - hy + 60, 6, '#4a5578');
        d.box(c, bx - 6, hy - 180, 20, 210, 6, 'rgba(244,246,251,.92)', '#29e0ff', 3);
        d.box(c, bx - 12, hy - 110, 8, 70, 3, '#ff4d5e');
        const since = g.t - lastScoreT, sw = since < 40 ? Math.sin(since * .5) * (1 - since / 40) : 0;
        c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.beginPath();
        const netB = 95 + (since < 15 ? 20 * (1 - since / 15) : 0);
        for (let i = 0; i <= 6; i++) { const t0 = i / 6, x0 = hx - RIM_HALF + t0 * 2 * RIM_HALF, x1 = hx - 30 + t0 * 60 + sw * 14; c.moveTo(x0, hy); c.lineTo(x1, hy + netB); }
        for (let j = 1; j <= 3; j++) { const k = j / 3, half = RIM_HALF - (RIM_HALF - 30) * k; c.moveTo(hx - half + sw * 14 * k, hy + netB * k); c.lineTo(hx + half + sw * 14 * k, hy + netB * k); }
        c.stroke();
        c.strokeStyle = '#ff6a1f'; c.lineWidth = 9; c.beginPath(); c.moveTo(hx - RIM_HALF, hy); c.lineTo(hx + RIM_HALF + 10, hy); c.stroke();
        /* aim guide: the first part of the path, no wind */
        if (pulling && !ball.fly) {
          let vx = (px0 - g.aimX) * KV, vy = (py0 - g.aimY) * KV; const m = Math.sqrt(vx * vx + vy * vy);
          if (m > VMAX) { vx *= VMAX / m; vy *= VMAX / m; }
          if (m / KV >= MINPULL) { let x = ball.x, y = ball.y;
            for (let i = 1; i <= 24; i++) { vy += GRAV; x += vx; y += vy; if (i % 2 === 0) d.circle(c, x, y, 10 - i * .25, 'rgba(255,255,255,' + (.75 - i * .026) + ')'); }
            d.bar(c, ball.x - 60, ball.y + 46, 120, 12, Math.min(1, m / VMAX), m >= VMAX ? C.red : C.lime); }
        }
        /* ball (with shadow and spin) */
        c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(ball.x, FLOOR + 4, BR * (1 - Math.min(.6, (FLOOR - ball.y) / 1400)), 8, 0, 0, 7); c.fill();
        const onFire = streak >= 3 && vid !== 'world' && vid !== 'wind';
        const drawBall = () => { d.orb(c, ball.x, ball.y, BR, '#ff8a1f'); c.save(); c.translate(ball.x, ball.y); c.rotate(ball.fly ? ball.age * ball.vx * .01 : 0);
          c.strokeStyle = 'rgba(60,20,0,.7)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-BR, 0); c.lineTo(BR, 0); c.moveTo(0, -BR); c.lineTo(0, BR); c.stroke(); c.beginPath(); c.arc(-BR * 1.3, 0, BR * .95, -.7, .7); c.stroke(); c.beginPath(); c.arc(BR * 1.3, 0, BR * .95, Math.PI - .7, Math.PI + .7); c.stroke(); c.restore(); };
        if (onFire) d.glow(c, '#ff6a1f', 40, drawBall); else drawBall();
        /* front of the rim over the ball when it is dropping through */
        if (ball.fly && ball.y > hy - 30 && ball.y < hy + 100 && ball.x > hx - RIM_HALF - 20 && ball.x < hx + RIM_HALF + 20) { c.strokeStyle = '#ff6a1f'; c.lineWidth = 9; c.beginPath(); c.moveTo(hx - RIM_HALF, hy); c.lineTo(hx + RIM_HALF, hy); c.stroke(); }
        /* wind flag */
        if (vid === 'wind') { const s = wind / .09, dir = Math.sign(wind) || 1;
          d.box(c, 330, 120, 340, 70, 20, 'rgba(10,12,18,.55)', 'rgba(255,255,255,.08)', 2);
          d.text(c, 'WIND', 390, 155, 26, C.muted, 'center', 900);
          c.save(); c.translate(560, 155); c.scale(dir, 1); const len = 40 + 70 * Math.abs(s);
          d.glow(c, C.cyan, 16, () => { c.beginPath(); c.moveTo(-len / 2, -9); c.lineTo(len / 2 - 14, -9); c.lineTo(len / 2 - 14, -20); c.lineTo(len / 2 + 10, 0); c.lineTo(len / 2 - 14, 20); c.lineTo(len / 2 - 14, 9); c.lineTo(-len / 2, 9); c.closePath(); c.fillStyle = C.cyan; c.fill(); });
          c.restore(); d.text(c, Math.round(Math.abs(s) * 10) + '', 650, 155, 26, C.white, 'center', 900); }
        if (onFire) d.text(c, '🔥 ON FIRE x2', 500, 150, 40, C.amber, 'center', 900);
        /* feedback */
        const ft = g.t - flashT; if (ft < 60) { c.globalAlpha = Math.max(0, 1 - ft / 60); d.title(c, flashTxt, 500, 500 - ft, 64, flashCol); c.globalAlpha = 1; }
        if (!ball.fly && !pulling && g.t < 200) d.text(c, 'Pull back and let go to shoot', 500, 600, 34, 'rgba(255,255,255,.6)');
        if (vid === 'world') d.hud(c, 'Spot ' + Math.min(7, spotIdx + 1) + '/7', d.clock(g.score), shots + ' shots');
        else d.hud(c, fmt(pts) + ' pts', d.timeLeft(T - g.t), makes + '/' + shots);
      };
      /* the draw needs the pointer position while pulling; remember it (visual only, not used by the simulation) */
      const step0 = g.step; g.step = inp => { g.aimX = inp.x; g.aimY = inp.y; step0(inp); };
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
