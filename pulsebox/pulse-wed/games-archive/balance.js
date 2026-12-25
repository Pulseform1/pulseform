/* Balance Challenge: four ways to keep things from falling over. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  PW.games.balance = {
    id: 'balance', name: 'Balance Challenge', icon: '⚖️', tagline: 'Steady... steady...!',
    variants: {
      pole: { name: 'Pole Balancer', kind: 'score', limit: 90, max: 1900,
        how: { goal: 'Keep the pole standing up on your hand for as long as you can. Move your hand under the pole to catch it as it tips. Gusts of wind push it, and it gets twitchier the longer you last.',
          controls: 'Hold and drag left or right to move your hand. Keyboard: Left / Right arrows.',
          scoring: '10 points for every second the pole stays up, doubled while you keep it almost perfectly straight (the green zone). Highest score wins.',
          length: 'Until the pole falls, at most 90 seconds.', ends: 'When the pole falls over, or after 90 seconds.' } },
      plate: { name: 'Marble Plate', kind: 'score', limit: 65, max: 16000,
        how: { goal: 'Tilt the round plate to roll your marbles onto the gems, without letting any marble roll off the edge. More marbles join over time and the plate slowly shrinks.',
          controls: 'Hold your finger or mouse on the plate: the plate tilts towards it, more the further you are from the middle. Let go to level it. Keyboard: arrow keys tilt the plate.',
          scoring: '100 points per gem collected, plus 10 points for every second you last. A marble that rolls off costs one of your 3 hearts. Highest score wins.',
          length: '60 seconds, unless you run out of hearts.', ends: 'After 60 seconds, or when you have lost 3 marbles.' } },
      rope: { name: 'Tightrope', kind: 'score', limit: 90, max: 2500,
        how: { goal: 'Your acrobat walks along a tightrope, faster and faster. Wind and wobbles make them lean. Tap the opposite side to push them back upright and walk as far as you can.',
          controls: 'Tap the left half of the screen to push left, the right half to push right. Keyboard: Left / Right arrows.',
          scoring: '10 points for every metre walked. Highest score wins.',
          length: 'Until you fall, at most 90 seconds.', ends: 'When the acrobat leans too far and falls off, or after 90 seconds.' } },
      plates: { name: 'Spinning Plates', kind: 'score', limit: 90, max: 25000,
        how: { goal: 'Keep the plates spinning on their poles! Every plate slows down; tap it to spin it up again before it stops and falls. More plates join, and they slow down faster as time goes on.',
          controls: 'Tap or click a plate (or anywhere on its pole) to spin it.',
          scoring: 'Each spinning plate earns 10 points per second. Tapping a plate when its ring is low (red) earns a 50 point NICE bonus. Tap too early, while it is still spinning fast (green), and it wobbles and loses speed instead. Highest score wins.',
          length: 'Until 3 plates have fallen, at most 90 seconds.', ends: 'When the third plate falls, or after 90 seconds.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      let msg = '', msgT = 0, msgCol = '#c6ff3d';
      const say = (s, col, n = 45) => { msg = s; msgCol = col; msgT = n; };
      const drawMsg = (c, y = 300) => { if (msgT > 0) { const d = D(), k = 1 + Math.max(0, msgT - 35) * .03; c.save(); c.translate(500, y); c.scale(k, k); d.title(c, msg, 0, 0, 72, msgCol); c.restore(); } };
      const secs = t => (t / 60).toFixed(1) + 's';

      if (vid === 'pole') {
        const HY = 860, LEN = 400, LIM = 90 * 60, GR = .8;
        const s = g.s = { hx: 500, fx: 500, hv: 0, th: rng.range(.01, .03) * (rng.chance(.5) ? 1 : -1), w: 0, fell: 0, pts: 0, green: 0, gust: 0 };
        const gusts = []; { let t = 150; while (t < LIM) { gusts.push({ at: t, sgn: rng.chance(.5) ? 1 : -1, m: rng.range(.7, 1) }); t += rng.int(130, 230); } }
        let gi = 0;
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          if (s.fell) { s.fell++; s.w += .004 * P.sign(s.th); s.th += s.w; if (s.fell > 50) g.done = true; return; }
          const prev = s.hx;
          if (inp.down) s.fx = P.clamp(inp.x, 80, 920);
          if (inp.k & 1) s.fx = Math.max(80, s.fx - 14); if (inp.k & 2) s.fx = Math.min(920, s.fx + 14);
          s.hx = P.clamp(s.hx + (s.fx - s.hx) * .25, 80, 920);   /* the hand glides after your finger */
          const v = s.hx - prev, a = P.clamp(v - s.hv, -20, 20); s.hv = v;
          const k = .0006 + g.t * .00000024;
          let gust = 0; while (gi < gusts.length && g.t >= gusts[gi].at + 24) gi++;
          if (gi < gusts.length && g.t >= gusts[gi].at) { gust = gusts[gi].sgn * gusts[gi].m * (.00009 + g.t * .00000004); if (g.t === gusts[gi].at) ev.push({ t: 'whoosh' }); }
          s.gust = gust;
          s.w += k * (P.sin(s.th) - a / GR * P.cos(s.th)) + gust; s.w *= .996; s.th += s.w;
          s.pts += 1; if (Math.abs(s.th) < .12) { s.pts++; s.green++; }
          if (Math.abs(s.th) > 1.25) { s.fell = 1; ev.push({ t: 'crash', x: s.hx + LEN * P.sin(s.th), y: HY - LEN * P.cos(s.th) }); say('It fell!', '#ff4d5e', 60); }
          if (g.t > 0 && g.t % 600 === 0) { ev.push({ t: 'score' }); say(g.t / 60 + ' s!', '#c6ff3d', 40); }
          if (g.t >= LIM) g.done = true;
          g.score = Math.floor(s.pts / 6); g.stats = { secs: Math.floor(g.t / 60), green: Math.floor(s.green / 60) };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C;
          d.bg(c, '#123a3a', '#0b1020', 'rgba(61,255,139,.18)');
          c.fillStyle = '#1b2742'; c.fillRect(0, HY + 40, 1000, 200);
          /* green zone fan */
          c.fillStyle = 'rgba(61,255,139,.08)'; c.beginPath(); c.moveTo(s.hx, HY); c.arc(s.hx, HY, LEN + 40, -Math.PI / 2 - .12, -Math.PI / 2 + .12); c.closePath(); c.fill();
          const tx = s.hx + LEN * Math.sin(s.th), ty = HY - LEN * Math.cos(s.th), ok = Math.abs(s.th) < .12;
          c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 26; c.beginPath(); c.moveTo(s.hx, HY); c.lineTo(tx, ty); c.stroke();
          const gr = c.createLinearGradient(s.hx, HY, tx, ty); gr.addColorStop(0, '#ffb020'); gr.addColorStop(1, '#ff2e88'); c.strokeStyle = gr; c.lineWidth = 18; c.beginPath(); c.moveTo(s.hx, HY); c.lineTo(tx, ty); c.stroke(); c.lineCap = 'butt';
          d.glow(c, ok ? C.green : C.amber, 30, () => d.orb(c, tx, ty, 30, ok ? C.green : C.amber));
          /* hand */
          d.box(c, s.hx - 60, HY - 6, 120, 44, 20, '#ffcf9e', 'rgba(0,0,0,.35)', 4); d.box(c, s.hx - 26, HY + 30, 52, 80, 16, '#29a8ff', 'rgba(0,0,0,.3)', 3);
          if (s.gust) { const dir = s.gust > 0 ? 1 : -1; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 5; for (let q = 0; q < 4; q++) { const y = 260 + q * 70, x0 = 500 - dir * 400 + dir * ((fx.t * 900 + q * 160) % 800); c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + dir * 90, y); c.stroke(); } }
          d.hud(c, g.score.toLocaleString('en-US'), secs(g.t), ok ? 'x2 straight!' : 'keep it straight');
          drawMsg(c, 220);
          if (g.t < 150) d.text(c, 'Drag to move your hand', 500, 960, 32, C.muted, 'center', 700);
        };
      } else if (vid === 'plate') {
        const CX = 500, CY = 565, BR = 30, GEM = 24, LIM = 60 * 60, FACT = [1, .82, 1.15, .92], COLS = ['#ff2e88', '#29e0ff', '#c6ff3d', '#ffb020'];
        const s = g.s = { tx: 0, ty: 0, R: 380, balls: [], lives: 3, gems: 0, gx: 0, gy: 0, gl: 0, falls: [], wx: 0, wy: 0 };
        const wobs = []; { let t = 0; while (t < LIM + 200) { const a = rng.range(0, P.TAU); wobs.push({ at: t, x: P.cos(a), y: P.sin(a) }); t += rng.int(80, 160); } }
        let wi = 0;
        const addBall = i => s.balls.push({ x: CX + (i % 2 ? 1 : -1) * 6 * i, y: CY - 4 * i, vx: 0, vy: 0, f: FACT[i], col: COLS[i], on: 1, resp: 0 });
        const gem = () => { const R = s.R * .72, a = rng.range(0, P.TAU), r = R * Math.sqrt(rng.range(.15, 1)); s.gx = CX + r * P.cos(a); s.gy = CY + r * P.sin(a); s.gl = 420; };
        addBall(0); gem();
        let surv = 0;
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          s.R = 380 - 110 * Math.min(1, g.t / LIM);
          let gx = 0, gy = 0;
          if (inp.down) { gx = (inp.x - CX) / 300; gy = (inp.y - CY) / 300; const m = Math.sqrt(gx * gx + gy * gy); if (m > 1) { gx /= m; gy /= m; } }
          if (inp.k & 1) gx = -1; if (inp.k & 2) gx = 1; if (inp.k & 4) gy = -1; if (inp.k & 8) gy = 1;
          /* the plate wobbles by itself, a little more as time goes on */
          while (wi < wobs.length - 1 && g.t >= wobs[wi + 1].at) wi++;
          const wm = .12 + .18 * Math.min(1, g.t / LIM); s.wx += (wobs[wi].x * wm - s.wx) * .03; s.wy += (wobs[wi].y * wm - s.wy) * .03;
          s.tx += (gx + s.wx - s.tx) * .12; s.ty += (gy + s.wy - s.ty) * .12;
          if (g.t === 15 * 60 || g.t === 30 * 60 || g.t === 45 * 60) { addBall(s.balls.length); say('New marble!', '#29e0ff'); ev.push({ t: 'go' }); }
          const B = s.balls;
          for (const b of B) {
            if (!b.on) { if (b.resp > 0 && --b.resp === 0 && s.lives > 0) { b.on = 1; b.x = CX; b.y = CY; b.vx = 0; b.vy = 0; } continue; }
            b.vx = (b.vx + s.tx * .3 * b.f) * .988; b.vy = (b.vy + s.ty * .3 * b.f) * .988; b.x += b.vx; b.y += b.vy;
          }
          for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (!a.on || !b.on) continue;
            const dx = b.x - a.x, dy = b.y - a.y, dd = dx * dx + dy * dy; if (dd >= 4 * BR * BR || dd === 0) continue;
            const di = Math.sqrt(dd), nx = dx / di, ny = dy / di, o = (2 * BR - di) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
            const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { a.vx += rv * nx * .9; a.vy += rv * ny * .9; b.vx -= rv * nx * .9; b.vy -= rv * ny * .9; ev.push({ t: 'hit' }); } }
          for (const b of B) {
            if (!b.on) continue;
            if (P.dist(b.x, b.y, CX, CY) > s.R) { b.on = 0; s.lives--; b.resp = s.lives > 0 ? 70 : 0; s.falls.push({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, col: b.col, t: 0 }); if (s.falls.length > 4) s.falls.shift(); ev.push({ t: 'bad', x: b.x, y: b.y }); say(s.lives > 0 ? 'Oops!' : 'Game over', '#ff4d5e'); continue; }
            if (P.dist(b.x, b.y, s.gx, s.gy) < BR + GEM) { s.gems++; ev.push({ t: 'pop', x: s.gx, y: s.gy }); gem(); }
          }
          for (const f of s.falls) f.t++;
          if (--s.gl <= 0) gem();
          if (s.lives > 0) surv++;
          if (g.t >= LIM || s.lives <= 0) g.done = true;
          g.score = s.gems * 100 + Math.floor(surv / 6); g.stats = { gems: s.gems, lives: s.lives };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, R = s.R;
          d.bg(c, '#1a1440', '#0b1020', 'rgba(139,92,255,.25)');
          /* the plate, shaded towards the tilt */
          c.save(); c.translate(CX, CY);
          d.glow(c, 'rgba(41,224,255,.35)', 40, () => d.circle(c, 0, 0, R + 14, '#2a3150'));
          const gr = c.createRadialGradient(-s.tx * R * .6, -s.ty * R * .6, 20, 0, 0, R * 1.2); gr.addColorStop(0, '#5a6aa8'); gr.addColorStop(1, '#232a4a'); d.circle(c, 0, 0, R, gr, 'rgba(255,255,255,.25)', 4);
          c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 3; for (let r = 60; r < R; r += 60) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); }
          const tm = Math.sqrt(s.tx * s.tx + s.ty * s.ty); if (tm > .05) { c.strokeStyle = 'rgba(198,255,61,.5)'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(s.tx * 120, s.ty * 120); c.stroke(); c.lineCap = 'butt'; d.circle(c, s.tx * 120, s.ty * 120, 10, 'rgba(198,255,61,.7)'); }
          c.restore();
          /* gem */
          const gp = 1 + Math.sin(fx.t * 6) * .08, fade = s.gl < 90 ? .4 + .6 * Math.abs(Math.sin(fx.t * 10)) : 1;
          c.globalAlpha = fade; d.glow(c, '#ffd23f', 30, () => { c.save(); c.translate(s.gx, s.gy); c.rotate(Math.PI / 4); d.box(c, -GEM * gp * .75, -GEM * gp * .75, GEM * gp * 1.5, GEM * gp * 1.5, 6, '#ffd23f', 'rgba(0,0,0,.35)', 3); c.restore(); }); c.globalAlpha = 1;
          for (const f of s.falls) { if (f.t > 40) continue; const k = 1 - f.t / 40; c.globalAlpha = k; d.orb(c, f.x + f.vx * f.t, f.y + f.vy * f.t, BR * (.4 + .6 * k), f.col); c.globalAlpha = 1; }
          for (const b of s.balls) if (b.on) { d.circle(c, b.x + 6, b.y + 8, BR, 'rgba(0,0,0,.3)'); d.orb(c, b.x, b.y, BR, b.col); }
          d.hud(c, g.score.toLocaleString('en-US'), d.timeLeft(LIM - g.t), s.gems + ' gems');
          for (let k = 0; k < 3; k++) d.circle(c, 440 + k * 60, 130, 16, k < s.lives ? C.pink : 'rgba(255,255,255,.12)', 'rgba(0,0,0,.4)', 3);
          drawMsg(c, 200);
          if (g.t < 150) d.text(c, 'Hold where you want the marbles to roll', 500, 975, 30, C.muted, 'center', 700);
        };
      } else if (vid === 'rope') {
        const LIM = 90 * 60, PUSH = .011;
        const s = g.s = { th: rng.range(.006, .012) * (rng.chance(.5) ? 1 : -1), w: 0, dist: 0, wind: 0, wt: 0, fell: 0, taps: 0, push: 0 };
        const winds = []; { let t = 60; while (t < LIM) { const m = rng.range(.35, 1) * (rng.chance(.5) ? 1 : -1); winds.push({ at: t, m }); t += rng.int(90, 180); } }
        let wi = 0;
        g.step = inp => {
          g.t++; if (msgT) msgT--; if (s.push) s.push -= P.sign(s.push);
          if (s.fell) { s.fell++; s.w += .003 * P.sign(s.th); s.th += s.w; if (s.fell > 70) g.done = true; return; }
          while (wi < winds.length - 1 && g.t >= winds[wi + 1].at) wi++;
          s.wt = winds[wi].m * (.00010 + g.t * .00000005); s.wind += (s.wt - s.wind) * .02;
          let p = 0; if (inp.tap) p = inp.x < 500 ? -1 : 1; if (inp.kp & 1) p = -1; if (inp.kp & 2) p = 1;
          if (p) { s.w += p * PUSH; s.taps++; s.push = p * 10; ev.push({ t: 'tick' }); }
          const k = .0009 + g.t * .00000025;
          s.w += k * P.sin(s.th) + s.wind; s.w *= .997; s.th += s.w;
          s.dist += 1.6 + g.t * .0006;
          if (Math.abs(s.th) > .85) { s.fell = 1; ev.push({ t: 'crash' }); say('Whoops!', '#ff4d5e', 70); }
          if (Math.floor(s.dist / 2500) > Math.floor((s.dist - 1.6 - g.t * .0006) / 2500)) { ev.push({ t: 'score' }); say(Math.floor(s.dist / 100) + ' m!', '#c6ff3d', 40); }
          if (g.t >= LIM) g.done = true;
          g.score = Math.floor(s.dist / 10); g.stats = { taps: s.taps, metres: Math.floor(s.dist / 100) };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, RY = 640;
          d.bg(c, '#2a1650', '#120a24', 'rgba(255,46,136,.2)');
          /* city lights far below, scrolling slowly */
          for (let q = 0; q < 14; q++) { const w = 70 + (q * 37) % 60, h = 120 + (q * 53) % 160, x = ((q * 97 - s.dist * .15) % 1100 + 1100) % 1100 - 80; c.fillStyle = '#1d1440'; c.fillRect(x, 1000 - h, w, h); c.fillStyle = 'rgba(255,210,63,.35)'; for (let yy = 1000 - h + 14; yy < 990; yy += 26) for (let xx = x + 10; xx < x + w - 10; xx += 20) if ((xx * 7 + yy * 3 + q) % 5 < 2) c.fillRect(xx, yy, 8, 10); }
          /* rope and posts passing by */
          c.strokeStyle = '#e8d3a8'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, RY); c.lineTo(1000, RY); c.stroke();
          for (let q = -1; q < 3; q++) { const x = ((q * 600 - s.dist * .5) % 1200 + 1200) % 1200 - 100; c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, RY - 6); c.lineTo(x, RY + 6); c.stroke(); }
          /* the acrobat, pivoting at the feet */
          const th = s.th, step = Math.sin(s.dist * .05);
          c.save(); c.translate(500, RY); c.rotate(th);
          c.strokeStyle = '#3a4468'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-14 + step * 10, -70); c.moveTo(0, 0); c.lineTo(14 - step * 10, -70); c.stroke();
          d.box(c, -30, -170, 60, 105, 24, '#ff2e88', 'rgba(0,0,0,.35)', 4);
          d.circle(c, 0, -205, 32, '#ffcf9e', 'rgba(0,0,0,.35)', 4); d.circle(c, -10, -210, 4, C.ink); d.circle(c, 10, -210, 4, C.ink);
          c.beginPath(); c.arc(0, -198, 12, .2, Math.PI - .2); c.strokeStyle = C.ink; c.lineWidth = 3; c.stroke();
          /* balance pole, nudged by taps */
          const pv = s.push * .012;
          c.save(); c.translate(0, -140); c.rotate(pv); c.strokeStyle = '#ffb020'; c.lineWidth = 9; c.beginPath(); c.moveTo(-260, 18); c.quadraticCurveTo(0, -10, 260, 18); c.stroke(); d.circle(c, -260, 18, 14, C.amber); d.circle(c, 260, 18, 14, C.amber); c.restore();
          c.lineCap = 'butt'; c.restore();
          /* lean meter */
          const lm = P.clamp(th / .85, -1, 1); d.box(c, 300, 900, 400, 26, 13, 'rgba(255,255,255,.1)'); d.box(c, 470, 900, 60, 26, 13, 'rgba(61,255,139,.25)');
          d.circle(c, 500 + lm * 185, 913, 17, Math.abs(lm) > .65 ? C.red : Math.abs(lm) > .35 ? C.amber : C.green, 'rgba(0,0,0,.4)', 3);
          /* wind */
          if (Math.abs(s.wind) > .00004) { const dir = s.wind > 0 ? 1 : -1, n = Math.min(5, 1 + Math.floor(Math.abs(s.wind) / .00006)); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4;
            for (let q = 0; q < n; q++) { const y = 200 + q * 60, x0 = 500 - dir * 450 + dir * ((fx.t * 700 + q * 210) % 900); c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + dir * 70, y); c.stroke(); } }
          d.text(c, '◀ tap', 120, 960, 30, 'rgba(255,255,255,.35)'); d.text(c, 'tap ▶', 880, 960, 30, 'rgba(255,255,255,.35)');
          d.hud(c, g.score.toLocaleString('en-US'), secs(g.t), (s.dist / 100).toFixed(1) + ' m');
          drawMsg(c, 220);
        };
      } else {   /* plates */
        const LIM = 90 * 60, XS = [100, 260, 420, 580, 740, 900], PY = 430;
        const base = rng.shuffle([1 / 300, 1 / 340, 1 / 380, 1 / 420, 1 / 460, 1 / 500]), odd = rng.chance(.5), order = (odd ? [1, 3, 5] : [0, 2, 4]).concat(rng.shuffle(odd ? [0, 2, 4] : [1, 3, 5]));
        const s = g.s = { pl: XS.map((x, i) => ({ x, d: base[i], s: 1, on: 0, fell: 0, wob: 0, resp: 0, hue: [330, 190, 80, 40, 270, 150][i] })), falls: 0, acc: 0, bonus: 0, nice: 0, early: 0 };
        for (let k = 0; k < 3; k++) s.pl[order[k]].on = 1;
        s.pl.forEach((p, i) => { p.s = .75 + i * .04; });
        let added = 3;
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          if ((g.t === 600 || g.t === 1200 || g.t === 1800) && added < 6) { const p = s.pl[order[added++]]; p.on = 1; p.s = 1; say('New plate!', '#29e0ff'); ev.push({ t: 'go', x: p.x, y: PY }); }
          const f = 1 + g.t / 2400;
          if (inp.tap) { let best = null, bd = 1e9;
            for (const p of s.pl) { if (!p.on || p.fell) continue; const dx = Math.abs(inp.x - p.x); if (dx < 78 && inp.y > 180 && dx < bd) { bd = dx; best = p; } }
            if (best) { if (best.s > .65) { best.s -= .2; best.wob = 30; s.early++; ev.push({ t: 'bad', x: best.x, y: PY }); }
              else { if (best.s <= .3) { s.bonus += 50; s.nice++; say('NICE!', '#c6ff3d', 30); ev.push({ t: 'good', x: best.x, y: PY }); } else ev.push({ t: 'pop', x: best.x, y: PY }); best.s = 1; } } }
          let up = 0;
          for (const p of s.pl) {
            if (p.wob) p.wob--;
            if (!p.on) continue;
            if (p.fell) { p.fell++; if (p.fell > 180 && s.falls < 3) { p.fell = 0; p.s = 1; } continue; }
            p.s -= p.d * f; up++;
            if (p.s <= 0) { p.s = 0; p.fell = 1; s.falls++; ev.push({ t: 'crash', x: p.x, y: PY }); say(s.falls >= 3 ? 'Smash!' : 'Crash!', '#ff4d5e', 50); }
          }
          s.acc += up;
          if (g.t >= LIM || s.falls >= 3) g.done = true;
          g.score = Math.floor(s.acc / 6) + s.bonus; g.stats = { nice: s.nice, early: s.early, falls: s.falls };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C;
          d.bg(c, '#3a1238', '#0b1020', 'rgba(255,176,32,.18)');
          /* stage */
          const sg = c.createLinearGradient(0, 860, 0, 1000); sg.addColorStop(0, '#6a3b2a'); sg.addColorStop(1, '#2a160f'); c.fillStyle = sg; c.fillRect(0, 870, 1000, 130);
          for (const p of s.pl) {
            c.fillStyle = p.on ? '#c9cfe6' : 'rgba(201,207,230,.18)'; c.fillRect(p.x - 5, PY, 10, 870 - PY); d.box(c, p.x - 30, 860, 60, 16, 6, p.on ? '#8a93b2' : 'rgba(138,147,178,.2)');
            if (!p.on) continue;
            if (p.fell) { const t = p.fell; if (t < 40) { const y = PY + t * t * .35; c.save(); c.translate(p.x + t * 2, Math.min(y, 860)); c.rotate(t * .2); c.beginPath(); c.ellipse(0, 0, 70, 18, 0, 0, Math.PI * 2); c.fillStyle = `hsl(${p.hue},85%,60%)`; c.fill(); c.restore(); }
              else { c.fillStyle = `hsl(${p.hue},70%,50%)`; for (let q = 0; q < 5; q++) c.fillRect(p.x - 60 + q * 28 + (q % 2) * 6, 852 - (q % 3) * 4, 18, 8); if (s.falls < 3) d.text(c, 'back in ' + Math.ceil((180 - t) / 60), p.x, 800, 24, C.muted, 'center', 700); }
              continue; }
            const low = p.s < .35, wob = (low ? (.35 - p.s) * 1.1 : 0) + (p.wob ? p.wob / 30 * .25 : 0), ang = Math.sin(fx.t * 14 + p.x) * wob;
            c.save(); c.translate(p.x, PY); c.rotate(ang);
            c.beginPath(); c.ellipse(0, -6, 74, 20, 0, 0, Math.PI * 2); const gr = c.createLinearGradient(-74, 0, 74, 0); gr.addColorStop(0, `hsl(${p.hue},90%,70%)`); gr.addColorStop(1, `hsl(${p.hue},80%,45%)`); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.stroke();
            c.beginPath(); c.ellipse(0, -8, 38, 9, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
            const sp = fx.t * (4 + p.s * 26); for (let q = 0; q < 3; q++) { const a = sp + q * 2.094; c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(Math.cos(a) * 56, -6 + Math.sin(a) * 13, 7, 4, 0, 0, Math.PI * 2); c.fill(); }
            c.restore();
            /* spin ring */
            const rc = p.s > .65 ? C.green : p.s > .3 ? C.amber : C.red;
            c.lineWidth = 12; c.strokeStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.arc(p.x, PY - 120, 38, 0, Math.PI * 2); c.stroke();
            c.strokeStyle = rc; c.beginPath(); c.arc(p.x, PY - 120, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.s); c.stroke();
            if (low) d.text(c, 'TAP!', p.x, PY - 120, 24, C.white, 'center', 900);
          }
          d.hud(c, g.score.toLocaleString('en-US'), secs(g.t), 'Crashes ' + s.falls + '/3');
          drawMsg(c, 200);
          if (g.t < 180) d.text(c, 'Tap a plate when its ring turns red', 500, 960, 32, C.white, 'center', 700);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
