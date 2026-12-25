/* Tower Stack: four ways to build the tallest tower. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const HUE0 = [190, 280, 330, 40, 120];
  /* a shiny block centred at sx (screen), top-left at sy */
  function block(c, sx, sy, w, h, hue, glow) {
    const d = D(); if (w <= 0) return;
    const gr = c.createLinearGradient(0, sy, 0, sy + h);
    gr.addColorStop(0, `hsl(${hue},95%,72%)`); gr.addColorStop(.5, `hsl(${hue},85%,58%)`); gr.addColorStop(1, `hsl(${hue},80%,38%)`);
    const draw = () => d.box(c, sx - w / 2, sy, w, h, Math.min(12, w / 3, h / 3), gr, 'rgba(0,0,0,.35)', 3);
    if (glow) d.glow(c, `hsl(${hue},100%,65%)`, glow, draw); else draw();
    c.fillStyle = 'rgba(255,255,255,.28)'; d.rr(c, sx - w / 2 + 6, sy + 5, Math.max(0, w - 12), Math.max(2, h * .18), 4); c.fill();
  }
  const hueOf = (i, base) => (base + i * 29) % 360;
  function sky(c, height) {   /* the sky darkens and fills with stars as the tower grows */
    const d = D(), k = Math.min(1, height / 60);
    const top = `hsl(${250 - 30 * k},60%,${18 - 9 * k}%)`, bot = `hsl(${220 - 10 * k},55%,${12 - 5 * k}%)`;
    d.bg(c, top, bot, 'rgba(41,224,255,.16)');
    if (k > .05) { c.fillStyle = `rgba(255,255,255,${.5 * k})`; for (let i = 0; i < 40; i++) { const x = (i * 263) % 1000, y = (i * 571) % 900 + 50; c.fillRect(x, y, 3, 3); } }
  }
  const press = inp => inp.tap || (inp.kp & 16);

  PW.games.stack = {
    id: 'stack', name: 'Tower Stack', icon: '🏗️', tagline: 'Build it tall, build it straight!',
    variants: {
      classic: { name: 'Sky Stack', kind: 'score', limit: 90, max: 40000,
        how: { goal: 'A block slides back and forth above your tower. Drop it so it lands right on top. Any part that hangs over the edge is sliced off, so your blocks get thinner. Stack as high as you can!',
          controls: 'Tap or click anywhere (or press Space) to drop the sliding block.',
          scoring: '100 points for every floor and 50 extra for a PERFECT drop (lined up exactly). Three perfect drops in a row make your block grow wider again. Highest score wins.',
          length: 'Usually 30 to 90 seconds.', ends: 'When a block misses the tower completely, or after 90 seconds.' } },
      rush: { name: 'Rush Hour Tower', kind: 'score', limit: 80, max: 50000,
        how: { goal: 'Build as many floors as you can before the clock runs out. Blocks never get sliced here: a block sticks if at least half of it lands on the tower, otherwise it falls and you try again.',
          controls: 'Tap or click anywhere (or press Space) to drop the sliding block.',
          scoring: '100 points per floor and 50 extra for a PERFECT drop. A perfect drop also adds 0.5 s to your clock; a block that falls off costs 3 s. Highest score wins.',
          length: 'About 45 seconds, a little more or less depending on your drops.', ends: 'When the clock reaches zero.' } },
      precision: { name: 'Perfect Ten', kind: 'score', limit: 75, max: 15000,
        how: { goal: 'Ten drops, ten chances. Each block moves in its own tricky way and faster every time. Line each one up exactly over the block below.',
          controls: 'Tap or click anywhere (or press Space) to drop the block. Wait too long (the bar at the bottom runs out) and it drops by itself and scores 0.',
          scoring: 'Up to 1,000 points per drop: the closer to dead centre, the more you get. A PERFECT drop also earns a streak bonus of 100 for every perfect drop in a row before it. Missing the tower scores 0. Highest score wins.',
          length: 'About 40 seconds.', ends: 'After the tenth drop.' } },
      crane: { name: 'Crane Swing', kind: 'score', limit: 90, max: 20000,
        how: { goal: 'A crane swings a block on a rope. Let go at the right moment so it lands on your tower. Keep the tower straight: if it leans too far it topples over!',
          controls: 'Tap or click anywhere (or press Space) to let go of the block.',
          scoring: '100 points per floor and 100 extra for a PERFECT landing right in the middle. The swing gets wider and faster as you climb. Highest score wins.',
          length: 'Usually 30 to 90 seconds.', ends: 'When you have dropped 3 blocks off the tower, when the tower topples, or after 90 seconds.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const baseHue = rng.pick(HUE0);
      let msg = '', msgT = 0;
      const say = (s, n = 45) => { msg = s; msgT = n; };
      const drawMsg = (c, col) => { if (msgT > 0) { const d = D(), k = 1 + Math.max(0, msgT - 35) * .03; c.save(); c.translate(500, 300); c.scale(k, k); d.title(c, msg, 0, 0, 80, col || d.C.lime); c.restore(); } };
      let camV = 0, camX = 0;   /* drawing only */

      if (vid === 'classic' || vid === 'rush') {
        const rush = vid === 'rush', H = rush ? 50 : 56, W0 = rush ? 240 : 420, LIM = rush ? 78 * 60 : 90 * 60;
        const tower = [{ x: 500, w: W0 }], chips = [];
        let cx = 500, cw = W0, dir = 1, spd = 5, lock = 0, perfect = 0, streak = 0, best = 0, misses = 0, state = 'move', fall = null, left = 45 * 60;
        const spawn = () => { const top = tower[tower.length - 1], c0 = rush ? top.x : 500, n = tower.length - 1;
          dir = rng.chance(.5) ? 1 : -1; cx = c0 - dir * ((rush ? 360 : 410) + rng.int(0, 40));
          spd = rush ? Math.min(15, 6 + n * .15) : Math.min(13, 4.5 + n * .17); lock = 8; };
        spawn();
        g.step = inp => {
          g.t++; if (lock) lock--; if (msgT) msgT--;
          for (let i = chips.length - 1; i >= 0; i--) { const ch = chips[i]; ch.vy -= .7; ch.y += ch.vy; ch.x += ch.vx; if (ch.y < ch.y0 - 1500) chips.splice(i, 1); }
          if (state === 'move') {
            const top = tower[tower.length - 1], c0 = rush ? top.x : 500, R = rush ? 380 : 430;
            cx += dir * spd; if (cx > c0 + R) { cx = c0 + R; dir = -1; } if (cx < c0 - R) { cx = c0 - R; dir = 1; }
            if (rush) { left--; if (left <= 0) { left = 0; g.done = true; } }
            if (!lock && press(inp) && !g.done) {
              const off = cx - top.x, y = tower.length * H;
              if (Math.abs(off) <= (rush ? 8 : 6)) {
                streak++; perfect++; best = Math.max(best, streak);
                const nw = rush ? W0 : Math.min(W0, cw + (streak >= 3 ? 16 : 0)); tower.push({ x: top.x, w: nw }); cw = nw;
                if (rush) left += 30;
                say(streak >= 3 && !rush ? 'PERFECT x' + streak : 'PERFECT!'); ev.push({ t: 'good', x: 500, y: 500 });
              } else if (rush) {
                streak = 0;
                if (Math.abs(off) <= W0 * .5) { tower.push({ x: cx, w: W0 }); ev.push({ t: 'pop', x: 500, y: 520 }); }
                else { misses++; left = Math.max(0, left - 180); chips.push({ x: cx, w: W0, y: y + H, y0: y, vy: 2, vx: P.sign(off) * 3 }); say('-3s', 40); ev.push({ t: 'bad' }); if (left <= 0) g.done = true; }
              } else {
                const l = Math.max(cx - cw / 2, top.x - top.w / 2), r = Math.min(cx + cw / 2, top.x + top.w / 2);
                streak = 0;
                if (r - l <= 0) { state = 'fall'; fall = { x: cx, w: cw, y: y + H, vy: 0, n: 70 }; misses++; ev.push({ t: 'crash' }); say('MISS!', 70); }
                else {
                  if (off > 0) chips.push({ x: (r + cx + cw / 2) / 2, w: cx + cw / 2 - r, y: y + H, y0: y, vy: 1, vx: 2 });
                  else chips.push({ x: (cx - cw / 2 + l) / 2, w: l - (cx - cw / 2), y: y + H, y0: y, vy: 1, vx: -2 });
                  if (chips.length > 6) chips.shift();
                  tower.push({ x: (l + r) / 2, w: r - l }); cw = r - l; ev.push({ t: 'pop', x: 500, y: 520 });
                }
              }
              if (state === 'move') spawn();
            }
          } else if (state === 'fall') { fall.vy -= .8; fall.y += fall.vy; if (--fall.n <= 0) g.done = true; }
          if (g.t >= LIM) g.done = true;
          const floors = tower.length - 1;
          g.score = floors * 100 + perfect * 50; g.stats = { floors, perfect, best, misses };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, n = tower.length - 1, top = tower[n];
          camV += (Math.max(0, n * H - 380) - camV) * .12; camX += ((rush ? top.x - 500 : 0) - camX) * .1;
          const sy = wy => 900 - (wy - camV), sx = wx => wx - camX;
          sky(c, n);
          if (camV < 200) { const gy = sy(0); const gr = c.createLinearGradient(0, gy, 0, 1000); gr.addColorStop(0, '#2a3358'); gr.addColorStop(1, '#141a30'); c.fillStyle = gr; c.fillRect(0, gy, 1000, 1000 - gy); }
          const from = Math.max(0, Math.floor((camV - 200) / H));
          for (let i = from; i <= n; i++) { const b = tower[i], y = sy((i + 1) * H); if (y > 1000) continue; block(c, sx(b.x), y, b.w, H, i ? hueOf(i, baseHue) : 230); }
          for (const ch of chips) block(c, sx(ch.x), sy(ch.y), ch.w, H, hueOf(n + 1, baseHue));
          if (state === 'move' && !g.done) block(c, sx(cx), sy((n + 2) * H), cw, H, hueOf(n + 1, baseHue), 25);
          if (state === 'move' && !g.done) { c.strokeStyle = 'rgba(255,255,255,.18)'; c.setLineDash([10, 12]); c.lineWidth = 3; c.beginPath(); c.moveTo(sx(top.x - top.w / 2), sy((n + 1) * H) - 2); c.lineTo(sx(top.x - top.w / 2), 120); c.moveTo(sx(top.x + top.w / 2), sy((n + 1) * H) - 2); c.lineTo(sx(top.x + top.w / 2), 120); c.stroke(); c.setLineDash([]); }
          if (fall) block(c, sx(fall.x), sy(fall.y), fall.w, H, hueOf(n + 1, baseHue));
          if (rush) d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(left), n + ' floors');
          else d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(LIM - g.t), n + ' floors' + (streak > 1 ? '  ·  streak ' + streak : ''));
          drawMsg(c, msg[0] === '-' || msg === 'MISS!' ? C.red : C.lime);
          if (g.t < 120 && n === 0) d.text(c, 'Tap to drop!', 500, 380, 44, C.white);
        };
      } else if (vid === 'precision') {
        const H = 60, W = 300, N = 10, tower = [{ x: 500 }];
        let i = 0, late = false, cx = 500, dir = 1, tau = 0, state = 'move', by = 0, vy = 0, showT = 0, pts = 0, streak = 0, perfect = 0, last = null, total = 0, missed = 0;
        const dirs = Array.from({ length: N }, () => rng.chance(.5) ? 1 : -1), starts = Array.from({ length: N }, () => rng.int(0, 200));
        const spdOf = k => 5 + k * .8, A = 370;
        const spawn = () => { const top = tower[tower.length - 1]; dir = dirs[i]; cx = top.x - dir * (A - starts[i]); tau = 0; state = 'move'; };
        spawn();
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          const top = tower[tower.length - 1];
          if (state === 'move') {
            tau++; const u = (cx - top.x) / A, type = i % 3, s = spdOf(i);
            const v = type === 0 ? s : type === 1 ? s * (.3 + .9 * (1 - u * u)) : s * (.35 + 1.1 * u * u);
            cx += dir * v; if (cx > top.x + A) { cx = top.x + A; dir = -1; } if (cx < top.x - A) { cx = top.x - A; dir = 1; }
            if ((tau > 8 && press(inp)) || tau >= 330) { late = tau >= 330; state = 'fall'; by = tower.length * H + 240; vy = 0; ev.push({ t: 'whoosh' }); }
          } else if (state === 'fall') {
            vy -= 1.3; by += vy;
            if (by <= tower.length * H) {
              const dd = Math.abs(cx - top.x);
              if (dd < W * .5 && !late) {
                let p;
                if (dd <= 6) { p = 1000 + 100 * streak; streak++; perfect++; say('PERFECT!'); ev.push({ t: 'good', x: 500, y: 500 }); }
                else { p = Math.max(0, Math.round(1000 * (1 - dd / 130))); streak = 0; say(p >= 800 ? 'GREAT' : p >= 500 ? 'GOOD' : 'OK', 40); ev.push({ t: 'pop', x: 500, y: 600 }); }
                tower.push({ x: cx }); total += p; last = p;
              } else { streak = 0; missed++; last = 0; say(late ? 'TOO SLOW' : 'MISS', 45); ev.push({ t: 'bad' }); state = 'off'; showT = 50; }
              if (state === 'fall') { state = 'show'; showT = 45; }
            }
          } else if (state === 'off') { vy -= 1.3; by += vy; if (--showT <= 0) { i++; if (i >= N) g.done = true; else spawn(); } }
          else if (state === 'show') { if (--showT <= 0) { i++; if (i >= N) g.done = true; else spawn(); } }
          g.score = total; g.stats = { perfect, missed, drops: Math.min(N, i + (state === 'show' || state === 'off' ? 1 : 0)) };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, n = tower.length - 1, top = tower[n];
          camV += (Math.max(0, n * H - 300) - camV) * .12;
          const sy = wy => 880 - (wy - camV);
          d.bg(c, '#24104a', '#0b1020', 'rgba(255,46,136,.18)');
          const gy = sy(0); c.fillStyle = '#1b2240'; c.fillRect(0, gy, 1000, 1000 - gy);
          for (let k = 0; k <= n; k++) block(c, tower[k].x, sy((k + 1) * H), W, H, k ? hueOf(k, baseHue) : 230);
          /* target guide */
          c.strokeStyle = 'rgba(198,255,61,.35)'; c.lineWidth = 3; c.setLineDash([8, 10]); c.beginPath(); c.moveTo(top.x, sy((n + 1) * H) - 4); c.lineTo(top.x, 130); c.stroke(); c.setLineDash([]);
          if (state === 'move') block(c, cx, sy((n + 1) * H + 240 + H), W, H, hueOf(n + 1, baseHue), 30);
          else if (state === 'fall' || state === 'off') block(c, cx, sy(by + H), W, H, hueOf(n + 1, baseHue), 20);
          if (state === 'move') { const k = Math.min(1, tau / 330); d.bar(c, 300, 960, 400, 14, 1 - k, k > .75 ? C.red : C.cyan); }
          d.hud(c, total.toLocaleString('en-US'), 'Drop ' + Math.min(N, i + 1) + '/' + N, streak > 1 ? 'streak ' + streak : (['steady', 'fast middle', 'fast edges'][i % 3]));
          drawMsg(c, msg === 'MISS' || msg === 'TOO SLOW' ? C.red : msg === 'PERFECT!' ? C.lime : C.cyan);
          if (msgT > 0 && last != null) d.title(c, '+' + last, 500, 380, 50, C.white);
        };
      } else {   /* crane */
        const H = 70, W = 170, BW = 300, L = 300, tower = [{ x: 500, w: BW }];
        let state = 'swing', tau = 0, phi = 0, psi = 0, bx = 0, by = 0, vx = 0, vy = 0, lives = 3, perfect = 0, lock = 0, tipT = 0, lean = 0, fallSide = 0, tilt = 0;
        const n0 = () => tower.length - 1;
        const amp = () => Math.min(.85, .3 + n0() * .025), om = () => Math.min(.075, .04 + n0() * .0015), drift = () => Math.min(150, n0() * 10);
        const hookY = () => tower.length * H + 560;
        const hook = () => 500 + drift() * P.sin(tau * .012 + psi);
        const spawn = () => { tau = 0; phi = rng.range(0, P.TAU); psi = rng.range(0, P.TAU); state = 'swing'; lock = 12; };
        const theta = () => amp() * P.sin(om() * tau + phi);
        const comLean = () => {   /* checks every level: the blocks above must rest over the block below */
          let sum = 0, cnt = 0, worst = 0;
          for (let j = tower.length - 1; j >= 1; j--) { sum += tower[j].x; cnt++; const b = tower[j - 1], o = (sum / cnt - b.x) / (b.w / 2); if (Math.abs(o) > Math.abs(worst)) worst = o; }
          return worst;
        };
        spawn();
        g.step = inp => {
          g.t++; if (msgT) msgT--; if (lock) lock--;
          if (state === 'swing') {
            tau++;
            if (!lock && press(inp)) {
              const th = theta(), dth = amp() * om() * P.cos(om() * tau + phi), hx = hook();
              const dhx = drift() * .012 * P.cos(tau * .012 + psi);
              bx = hx + L * P.sin(th); by = hookY() - L * P.cos(th) - H / 2; vx = L * P.cos(th) * dth + dhx; vy = L * P.sin(th) * dth; state = 'drop'; ev.push({ t: 'whoosh' });
            }
          } else if (state === 'drop') {
            vy -= .5; bx += vx; by += vy; vx *= .995;
            const top = tower[tower.length - 1], ty = tower.length * H;
            if (by - H / 2 <= ty && by - H / 2 - vy > ty - 1) {
              const dx = bx - top.x;
              if (Math.abs(dx) <= top.w / 2) {
                tower.push({ x: bx, w: W }); by = ty + H / 2;
                lean = comLean();
                if (Math.abs(lean) > 1) { state = 'topple'; tipT = 0; fallSide = P.sign(lean); ev.push({ t: 'crash' }); say('TOPPLED!', 90); }
                else { if (Math.abs(dx) <= 8) { perfect++; say('PERFECT!'); ev.push({ t: 'good', x: 500, y: 450 }); } else { ev.push({ t: 'pop', x: 500, y: 450 }); if (Math.abs(lean) > .7) say('Wobbly!', 40); } state = 'land'; lock = 25; }
              } else if (Math.abs(dx) < (top.w + W) / 2) { state = 'tumble'; fallSide = P.sign(dx); vx = fallSide * 3; tipT = 0; lives--; ev.push({ t: 'bad' }); say('Oops!', 50); }
            }
            if (state === 'drop' && by < ty - 700) { lives--; state = 'tumble'; tipT = 30; fallSide = P.sign(vx) || 1; ev.push({ t: 'bad' }); say('Missed!', 50); }
          } else if (state === 'tumble') {
            tipT++; vy -= .6; by += vy; bx += vx;
            if (tipT > 60) { if (lives <= 0) g.done = true; else spawn(); }
          } else if (state === 'land') { if (--lock <= 0) spawn(); }
          else if (state === 'topple') { tipT++; if (tipT > 90) g.done = true; }
          tilt = state === 'topple' ? Math.min(1.3, tilt + .0004 * tipT) : 0;
          if (g.t >= 90 * 60) g.done = true;
          const floors = tower.length - 1 - (state === 'topple' ? 1 : 0);
          g.score = floors * 100 + perfect * 100; g.stats = { floors, perfect, lives };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, n = tower.length - 1;
          camV += (Math.max(0, n * H - 250) - camV) * .1;
          const sy = wy => 900 - (wy - camV);
          sky(c, n * 1.4);
          const gy = sy(0); if (gy < 1000) { c.fillStyle = '#23304a'; c.fillRect(0, gy, 1000, 1000 - gy); }
          /* the tower leans with its centre of mass */
          const lv = state === 'topple' ? fallSide * tilt : lean * .05;
          c.save(); c.translate(500, gy); c.rotate(lv); c.translate(-500, -gy);
          for (let k = 0; k <= n; k++) { const b = tower[k], y = sy((k + 1) * H); if (y > 1100 || y < -100) continue; block(c, b.x, y, b.w, H, k ? hueOf(k, baseHue) : 215); }
          c.restore();
          /* crane: rail, trolley, rope */
          const hy = sy(hookY()), hx = state === 'swing' ? hook() : 500;
          c.fillStyle = '#ffb020'; c.fillRect(0, hy - 34, 1000, 22); c.fillStyle = 'rgba(0,0,0,.3)'; for (let x = 0; x < 1000; x += 40) c.fillRect(x, hy - 34, 18, 22);
          d.box(c, hx - 40, hy - 40, 80, 40, 10, '#3a4468', '#ffb020', 3);
          if (state === 'swing') { const th = theta(), ex = hx + L * Math.sin(th), ey = hy + L * Math.cos(th);
            c.strokeStyle = '#d8deef'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(ex, ey); c.stroke(); d.circle(c, ex, ey, 9, '#ffb020');
            c.save(); c.translate(ex, ey); c.rotate(-th); block(c, 0, 4, W, H, hueOf(n + 1, baseHue), 20); c.restore(); }
          else if (state === 'drop' || state === 'tumble') { c.save(); c.translate(bx, sy(by)); if (state === 'tumble') c.rotate(fallSide * tipT * .06); block(c, 0, -H / 2, W, H, hueOf(n + 1, baseHue)); c.restore(); }
          d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(90 * 60 - g.t), (n - (state === 'topple' ? 1 : 0)) + ' floors');
          for (let k = 0; k < 3; k++) d.circle(c, 440 + k * 60, 130, 16, k < lives ? C.pink : 'rgba(255,255,255,.12)', 'rgba(0,0,0,.4)', 3);
          /* lean meter */
          d.box(c, 350, 955, 300, 20, 10, 'rgba(255,255,255,.1)'); const lm = Math.max(-1, Math.min(1, lean)); d.circle(c, 500 + lm * 140, 965, 14, Math.abs(lm) > .7 ? C.red : Math.abs(lm) > .4 ? C.amber : C.green);
          d.text(c, 'lean', 500, 930, 22, C.muted, 'center', 700);
          drawMsg(c, msg === 'PERFECT!' ? C.lime : msg === 'Wobbly!' ? C.amber : C.red);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
