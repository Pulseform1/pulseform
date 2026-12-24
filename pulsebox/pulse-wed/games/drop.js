/* Precision Drop: four ways to land things exactly where they belong. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const press = inp => inp.tap || (inp.kp & 16);
  function crate(c, x, y, s, col) {   /* a cartoon crate centred at x, y */
    const d = D(); d.box(c, x - s / 2, y - s / 2, s, s, 10, col, 'rgba(0,0,0,.45)', 4);
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - s / 2 + 8, y - s / 2 + 8); c.lineTo(x + s / 2 - 8, y + s / 2 - 8); c.moveTo(x + s / 2 - 8, y - s / 2 + 8); c.lineTo(x - s / 2 + 8, y + s / 2 - 8); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; d.rr(c, x - s / 2 + 6, y - s / 2 + 5, s - 12, s * .14, 4); c.fill();
  }
  function bullseye(c, x, y, rs, flat) {   /* rings on the ground, squashed for perspective */
    const cols = ['#ff2e88', '#f4f6fb', '#ff2e88', '#f4f6fb', '#ffd23f'];
    for (let i = 0; i < rs.length; i++) { c.beginPath(); c.ellipse(x, y, rs[i], rs[i] * flat, 0, 0, Math.PI * 2); c.fillStyle = i === rs.length - 1 ? '#ffd23f' : cols[i % 2 ? 1 : 0]; c.fill(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke(); }
  }
  function windsock(c, x, y, w, t) {
    const d = D(); c.strokeStyle = '#d8deef'; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 90); c.stroke();
    const len = 30 + Math.min(1, Math.abs(w)) * 70, s = w < 0 ? -1 : 1;
    for (let i = 0; i < 4; i++) { const x0 = x + s * len * i / 4, x1 = x + s * len * (i + 1) / 4, wob = Math.sin(t * 8 + i) * 3 * (1 + Math.abs(w));
      c.fillStyle = i % 2 ? '#f4f6fb' : '#ff4d5e'; c.beginPath(); c.moveTo(x0, y - 14 + i * 2 + wob); c.lineTo(x1, y - 12 + (i + 1) * 2 + wob); c.lineTo(x1, y + 12 - (i + 1) * 2 + wob); c.lineTo(x0, y + 14 - i * 2 + wob); c.closePath(); c.fill(); }
    if (Math.abs(w) < .05) d.text(c, 'calm', x, y + 110, 22, d.C.muted, 'center', 700);
  }

  PW.games.drop = {
    id: 'drop', name: 'Precision Drop', icon: '🎯', tagline: 'Land it right on the spot!',
    variants: {
      crane: { name: 'Bullseye Crane', kind: 'score', limit: 75, max: 1500,
        how: { goal: 'A crane carries a crate back and forth. Drop it so it lands on the bullseye. The crate keeps a little of the crane\'s swing, and later drops have wind, so you have to aim ahead!',
          controls: 'Tap or click anywhere (or press Space) to drop the crate. If you wait too long it drops by itself.',
          scoring: 'Up to 100 points per crate, more the closer it lands to the middle. Hitting the yellow centre is a BULLSEYE worth 150. A crate that drops by itself because you waited too long scores 0. Ten crates. Highest score wins.',
          length: 'About 40 seconds.', ends: 'After the tenth crate lands.' } },
      courier: { name: 'Sky Courier', kind: 'score', limit: 80, max: 1500,
        how: { goal: 'Fly the helicopter and drop parcels onto a boat that sails back and forth below. The parcel takes almost a second to fall, so drop it where the boat is going to be!',
          controls: 'Hold and drag left or right to fly; let go to drop the parcel. Keyboard: Left / Right arrows to fly, Space to drop.',
          scoring: 'A parcel that lands on the deck scores 50 to 100 points, more the closer to the middle of the boat. Dead centre is a PERFECT worth 150. A splash in the water scores 0. Ten parcels. Highest score wins.',
          length: 'About 40 to 60 seconds.', ends: 'After the tenth parcel. A parcel drops by itself after 6 seconds, and then scores 0.' } },
      chute: { name: 'Sky Diver', kind: 'score', limit: 60, max: 3000,
        how: { goal: 'Steer your parachute through changing winds and land on the target pad. Flare just before touchdown for a soft landing. Three jumps.',
          controls: 'Hold the left or right side of the screen to steer that way. Hold the middle to flare (slow your fall) - your flare only lasts about 1.5 seconds per jump. Keyboard: Left / Right to steer, Down or Space to flare.',
          scoring: 'Each landing scores up to 600 for accuracy (closer to the centre of the pad is better) plus up to 400 for a soft touchdown. Steering makes you sink faster. Highest total wins.',
          length: 'About 40 seconds.', ends: 'After the third landing.' } },
      pegs: { name: 'Peg Drop', kind: 'score', limit: 90, max: 3000,
        how: { goal: 'Pick where to drop each ball. It bounces down through the pegs and lands in a slot. Aim for the high-value slots, especially the golden x3 slot, which moves after every ball. The bounces always follow the same rules, so learn the board!',
          controls: 'Hold and drag along the top to aim, then let go to drop. Keyboard: Left / Right arrows to aim, Space to drop.',
          scoring: 'Each ball scores the number on the slot it lands in, three times as much in the golden slot. Ten balls. Highest total wins.',
          length: 'About 40 to 70 seconds.', ends: 'After the tenth ball lands. Each ball drops by itself after 6 seconds.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      let msg = '', msgT = 0, msgCol = '#c6ff3d';
      const say = (s, col, n = 50) => { msg = s; msgCol = col; msgT = n; };
      const drawMsg = (c, y = 330) => { if (msgT > 0) { const d = D(), k = 1 + Math.max(0, msgT - 40) * .03; c.save(); c.translate(500, y); c.scale(k, k); d.title(c, msg, 0, 0, 76, msgCol); c.restore(); } };

      if (vid === 'crane') {
        const N = 10, GY = 860, RAIL = 140, HANG = 250, S = 74;
        const tx = Array.from({ length: N }, () => rng.int(220, 780));
        const mag = [0, 0, .012, .012, .024, .024, .024, .036, .036, .036], wind = mag.map(m => m * (rng.chance(.5) ? 1 : -1));
        const dirs = tx.map(() => rng.chance(.5) ? 1 : -1), starts = tx.map(() => rng.int(150, 850));
        let i = 0, late = false, state = 'aim', tau = 0, x = 500, dir = 1, cx = 0, cy = 0, vx = 0, vy = 0, showT = 0, total = 0, bulls = 0, last = 0, lastD = 0;
        const spd = k => 3 + k * .45;
        const spawn = () => { x = starts[i]; dir = dirs[i]; tau = 0; state = 'aim'; };
        spawn();
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          if (state === 'aim') {
            tau++; x += dir * spd(i); if (x > 900) { x = 900; dir = -1; } if (x < 100) { x = 100; dir = 1; }
            if ((tau > 10 && press(inp)) || tau >= 300) { late = tau >= 300; state = 'fall'; cx = x; cy = HANG; vx = dir * spd(i) * .3; vy = 0; ev.push({ t: 'whoosh' }); }
          } else if (state === 'fall') {
            vy += .45; vx += wind[i]; cx += vx; cy += vy;
            if (cy + S / 2 >= GY) { cy = GY - S / 2; const d0 = Math.abs(cx - tx[i]); lastD = d0;
              if (late) { last = 0; say('Too slow!', '#ff4d5e'); ev.push({ t: 'bad', x: cx, y: GY }); }
              else if (d0 <= 9) { last = 150; bulls++; say('BULLSEYE!', '#ffd23f'); ev.push({ t: 'good', x: cx, y: GY }); }
              else { last = Math.max(0, Math.round(100 * (1 - d0 / 160))); say(last >= 75 ? 'Great!' : last >= 40 ? 'Good' : last > 0 ? 'Close…' : 'Missed', last > 0 ? '#29e0ff' : '#ff4d5e'); ev.push({ t: last > 0 ? 'pop' : 'bad', x: cx, y: GY }); }
              total += last; state = 'show'; showT = 55; }
          } else if (state === 'show') { if (--showT <= 0) { i++; if (i >= N) g.done = true; else spawn(); } }
          g.score = total; g.stats = { bulls, crates: Math.min(N, i + (state === 'show' ? 1 : 0)) };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, k = Math.min(i, N - 1);
          d.bg(c, '#163a5a', '#0b1020', 'rgba(41,224,255,.2)');
          const gr = c.createLinearGradient(0, GY - 40, 0, 1000); gr.addColorStop(0, '#2c6b3f'); gr.addColorStop(1, '#173322'); c.fillStyle = gr; c.fillRect(0, GY - 30, 1000, 1000);
          bullseye(c, tx[k], GY, [160, 120, 80, 40, 9], .22);
          /* rail and trolley */
          c.fillStyle = '#ffb020'; c.fillRect(40, RAIL - 12, 920, 24); c.fillStyle = 'rgba(0,0,0,.3)'; for (let q = 40; q < 960; q += 40) c.fillRect(q, RAIL - 12, 18, 24);
          const trx = state === 'aim' ? x : cx;
          d.box(c, trx - 50, RAIL - 30, 100, 44, 12, '#3a4468', '#ffb020', 4);
          if (state === 'aim') { c.strokeStyle = '#d8deef'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, RAIL + 14); c.lineTo(x, HANG - S / 2); c.stroke(); crate(c, x, HANG, S, '#d98a3a');
            c.strokeStyle = 'rgba(255,255,255,.12)'; c.setLineDash([8, 12]); c.lineWidth = 3; c.beginPath(); c.moveTo(x, HANG + S / 2 + 6); c.lineTo(x, GY - 10); c.stroke(); c.setLineDash([]);
            const kk = Math.min(1, tau / 300); d.bar(c, 350, 965, 300, 12, 1 - kk, kk > .75 ? C.red : C.cyan); }
          else crate(c, cx, cy, S, '#d98a3a');
          if (state === 'show') d.title(c, '+' + last, cx, GY - 110, 52, C.white);
          windsock(c, 900, 230, wind[k] / .036, fx.t);
          d.hud(c, total.toLocaleString('en-US'), 'Crate ' + Math.min(N, i + 1) + '/' + N, bulls ? bulls + ' bullseye' + (bulls > 1 ? 's' : '') : '');
          drawMsg(c, 400);
        };
      } else if (vid === 'courier') {
        const N = 10, HY = 170, DECK = 840, HALF = 75;
        /* the boat's route: stretches of different speeds, built from the seed but with the same difficulty curve */
        const segs = []; let tt = 0; while (tt < 80 * 60) { const dur = rng.int(50, 130), m = 2.2 + 4.6 * Math.min(1, tt / 2700) * rng.range(.75, 1); segs.push({ end: tt + dur, v: m * (rng.chance(.5) ? 1 : -1) }); tt += dur; }
        let late = false, seg = 0, bx = rng.int(300, 700), bv = 0, flip = 1, hx = 500, i = 0, state = 'aim', tau = 0, px = 0, py = 0, pvy = 0, showT = 0, total = 0, perfect = 0, splashes = 0, last = 0, lastX = 0;
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          while (seg < segs.length - 1 && g.t >= segs[seg].end) seg++;
          bv += (segs[seg].v * flip - bv) * .04; bx += bv;
          if (bx > 880) { bx = 880; flip = -flip; bv = -Math.abs(bv); } if (bx < 120) { bx = 120; flip = -flip; bv = Math.abs(bv); }
          if (inp.down) hx += P.clamp(inp.x - hx, -16, 16);
          if (inp.k & 1) hx -= 10; if (inp.k & 2) hx += 10; hx = P.clamp(hx, 60, 940);
          if (state === 'aim') {
            tau++;
            if ((tau > 10 && (inp.rel || (inp.kp & 16))) || tau >= 360) { late = tau >= 360; state = 'fall'; px = hx; py = HY + 60; pvy = 0; ev.push({ t: 'whoosh' }); }
          } else if (state === 'fall') {
            pvy += .4; py += pvy;
            if (py + 25 >= DECK) { const dx = px - bx, a = Math.abs(dx); lastX = dx;
              if (a <= HALF + 10 && !late) { if (a <= 6) { last = 150; perfect++; say('PERFECT!', '#c6ff3d'); ev.push({ t: 'good', x: px, y: DECK }); }
                else { last = 50 + Math.round(50 * (1 - Math.min(a, HALF) / HALF)); say(last >= 85 ? 'Great!' : 'Delivered', '#29e0ff'); ev.push({ t: 'pop', x: px, y: DECK }); }
                state = 'show'; }
              else { last = 0; splashes++; say(late ? 'Too slow!' : 'Splash!', '#ff4d5e'); ev.push({ t: 'bad', x: px, y: DECK + 30 }); state = 'sink'; }
              total += last; showT = 50; }
          } else if (state === 'show' || state === 'sink') { if (state === 'sink') { py += 2; } if (--showT <= 0) { i++; if (i >= N) g.done = true; else { state = 'aim'; tau = 0; } } }
          g.score = total; g.stats = { perfect, splashes, parcels: Math.min(N, i + (state === 'show' || state === 'sink' ? 1 : 0)) };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C;
          d.bg(c, '#ff7a59', '#3a1d5c', 'rgba(255,210,63,.25)');
          d.circle(c, 780, 300, 90, 'rgba(255,220,120,.55)');
          /* sea */
          const sg = c.createLinearGradient(0, 820, 0, 1000); sg.addColorStop(0, '#1c6fb0'); sg.addColorStop(1, '#0b2a55'); c.fillStyle = sg; c.fillRect(0, 850, 1000, 150);
          c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 4; c.beginPath(); for (let x = 0; x <= 1000; x += 20) { const y = 852 + Math.sin(x * .03 + fx.t * 3) * 6; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
          /* boat */
          const bob = Math.sin(fx.t * 2.5) * 3;
          c.save(); c.translate(bx, DECK + bob);
          c.fillStyle = '#ff4d5e'; c.beginPath(); c.moveTo(-HALF - 25, 0); c.lineTo(HALF + 25, 0); c.lineTo(HALF - 5, 45); c.lineTo(-HALF + 5, 45); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4; c.stroke();
          c.fillStyle = '#f4f6fb'; c.fillRect(-HALF - 25, 8, 2 * HALF + 50, 8);
          d.box(c, -HALF, -10, 2 * HALF, 12, 5, '#c78a4e'); c.fillStyle = '#ffd23f'; c.fillRect(-6, -10, 12, 12);
          d.box(c, HALF - 50, -60, 46, 50, 8, '#f4f6fb', 'rgba(0,0,0,.3)', 3); d.circle(c, HALF - 27, -40, 9, '#29e0ff');
          c.restore();
          /* parcel */
          if (state === 'fall' || state === 'show' || state === 'sink') { const sx = state === 'show' ? bx + lastX : px; crate(c, sx, state === 'show' ? DECK - 35 + bob : py, 50, '#d98a3a'); }
          if (state === 'show') d.title(c, '+' + last, bx, DECK - 120, 50, C.white);
          /* helicopter */
          c.save(); c.translate(hx, HY);
          c.strokeStyle = '#d8deef'; c.lineWidth = 6; c.beginPath(); const rw = 110 * Math.abs(Math.cos(fx.t * 30)); c.moveTo(-rw, -52); c.lineTo(rw, -52); c.stroke(); c.fillStyle = '#3a4468'; c.fillRect(-4, -52, 8, 16);
          c.fillStyle = '#29a8ff'; c.fillRect(30, -12, 80, 14); d.circle(c, 112, -6, 14, '#29a8ff');
          d.glow(c, 'rgba(41,224,255,.6)', 20, () => { c.beginPath(); c.ellipse(0, 0, 60, 40, 0, 0, Math.PI * 2); c.fillStyle = '#29e0ff'; c.fill(); });
          c.beginPath(); c.ellipse(-18, -6, 26, 20, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill();
          c.strokeStyle = '#3a4468'; c.lineWidth = 6; c.beginPath(); c.moveTo(-45, 48); c.lineTo(45, 48); c.moveTo(-25, 36); c.lineTo(-25, 48); c.moveTo(25, 36); c.lineTo(25, 48); c.stroke();
          if (state === 'aim') crate(c, 0, 75, 50, '#d98a3a');
          c.restore();
          if (state === 'aim') { c.strokeStyle = 'rgba(255,255,255,.18)'; c.setLineDash([8, 12]); c.lineWidth = 3; c.beginPath(); c.moveTo(hx, HY + 105); c.lineTo(hx, DECK - 20); c.stroke(); c.setLineDash([]);
            const kk = Math.min(1, tau / 360); d.bar(c, 350, 965, 300, 12, 1 - kk, kk > .75 ? C.red : C.lime); }
          d.hud(c, total.toLocaleString('en-US'), 'Parcel ' + Math.min(N, i + 1) + '/' + N, i === 0 && state === 'aim' ? 'drag, let go to drop' : '');
          drawMsg(c, 420);
        };
      } else if (vid === 'chute') {
        const N = 3, ALT0 = 1500, FLARE = 90, pool = [-1.5, -.9, -.4, .4, .9, 1.5];
        const jumps = Array.from({ length: N }, () => { const pad = rng.int(230, 770), dist = rng.int(240, 320); let sx = pad + (rng.chance(.5) ? dist : -dist); if (sx > 920 || sx < 80) sx = pad * 2 - sx;
          return { pad, sx, winds: rng.shuffle(pool).slice(0, 5) }; });
        let j = 0, x = 0, alt = 0, u = 0, vy = 2.5, energy = FLARE, state = 'fly', showT = 0, total = 0, la = 0, ls = 0, steerNow = 0, flaring = false, bulls = 0;
        const windAt = a => { const w = jumps[j].winds, f = P.clamp(a / 300 - .5, 0, 3.999), k = Math.floor(f), r = f - k; return w[k] + (w[k + 1] - w[k]) * r; };
        const start = () => { x = jumps[j].sx; alt = ALT0; u = 0; vy = 2.5; energy = FLARE; state = 'fly'; };
        start();
        g.step = inp => {
          g.t++; if (msgT) msgT--;
          if (state === 'fly') {
            let s = 0, fl = false;
            if (inp.down) { if (inp.x < 333) s = -1; else if (inp.x > 667) s = 1; else fl = true; }
            if (inp.k & 1) s = -1; if (inp.k & 2) s = 1; if (inp.k & 24) fl = true;
            flaring = fl && energy > 0; if (flaring) energy--; steerNow = s;
            u = P.clamp((u + s * .07) * .985, -2.6, 2.6);
            const vt = flaring ? .9 : s ? 3.1 : 2.5; vy += (vt - vy) * .06;
            x = P.clamp(x + u + windAt(alt), 20, 980); alt -= vy;
            if (alt <= 0) { alt = 0; const dd = Math.abs(x - jumps[j].pad);
              la = dd <= 8 ? 600 : Math.max(0, Math.round(600 * (1 - dd / 200))); ls = Math.round(P.clamp((2.7 - vy) / 1.7, 0, 1) * 400); if (dd <= 8) bulls++;
              total += la + ls; state = 'land'; showT = 90;
              say(la + ls >= 850 ? 'SUPERB!' : la + ls >= 600 ? 'Nice landing!' : la + ls >= 300 ? 'Landed' : 'Bumpy…', la + ls >= 600 ? '#c6ff3d' : '#29e0ff', 80);
              ev.push({ t: la + ls >= 600 ? 'good' : 'hit', x, y: 900 }); }
          } else if (state === 'land') { if (--showT <= 0) { j++; if (j >= N) g.done = true; else start(); } }
          g.score = total; g.stats = { jumps: Math.min(N, j + (state === 'land' ? 1 : 0)), bulls };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, J = jumps[Math.min(j, N - 1)];
          const groundY = Math.max(900, 380 + alt * .6), dy = groundY - alt * .6;
          d.bg(c, '#2a7fd0', '#a8d8ff', 'rgba(255,255,255,.2)');
          /* wind bands as clouds with arrows */
          for (let k = 0; k < 5; k++) { const a = 150 + k * 300, y = groundY - a * .6; if (y < 80 || y > 1050) continue; const w = J.winds[k];
            c.fillStyle = 'rgba(255,255,255,.55)'; for (let q = 0; q < 3; q++) { const cx0 = ((q * 370 + k * 190 + fx.t * w * 40) % 1200 + 1200) % 1200 - 100; c.beginPath(); c.ellipse(cx0, y, 80, 26, 0, 0, Math.PI * 2); c.ellipse(cx0 + 50, y - 16, 50, 24, 0, 0, Math.PI * 2); c.fill(); }
            d.text(c, (w < 0 ? '◀ ' : '') + Math.abs(w).toFixed(1) + (w > 0 ? ' ▶' : ''), 70, y, 26, 'rgba(10,20,60,.7)', 'center', 800); }
          /* ground and pad */
          if (groundY < 1000) { c.fillStyle = '#3aa655'; c.fillRect(0, groundY, 1000, 1000 - groundY); c.fillStyle = '#2d8a45'; c.fillRect(0, groundY, 1000, 10);
            bullseye(c, J.pad, groundY + 6, [250, 170, 90, 40, 8], .12); }
          /* diver */
          if (state === 'fly' || state === 'land') { const lean = state === 'fly' ? u * .12 : 0, py = state === 'land' ? groundY - 50 : dy - 50;
            c.save(); c.translate(x, py); c.rotate(lean);
            c.strokeStyle = 'rgba(40,40,60,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-70, -80); c.lineTo(0, 0); c.moveTo(70, -80); c.lineTo(0, 0); c.moveTo(0, -95); c.lineTo(0, 0); c.stroke();
            const cw = flaring ? 92 : 80; c.beginPath(); c.moveTo(-cw, -78); c.quadraticCurveTo(0, -150, cw, -78); c.quadraticCurveTo(0, -100, -cw, -78); c.closePath();
            const gr = c.createLinearGradient(-cw, 0, cw, 0); gr.addColorStop(0, '#ff2e88'); gr.addColorStop(.5, '#ffd23f'); gr.addColorStop(1, '#8b5cff'); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 3; c.stroke();
            d.circle(c, 0, 8, 16, '#ffcf9e', 'rgba(0,0,0,.3)', 3); d.box(c, -13, 22, 26, 36, 10, '#29e0ff'); c.restore(); }
          windsock(c, 900, 150, windAt(alt) / 1.5, fx.t);
          /* controls strip */
          if (state === 'fly') { const zs = [['◀ steer', steerNow < 0], ['flare', flaring], ['steer ▶', steerNow > 0]];
            zs.forEach(([s, on], q) => { d.box(c, 20 + q * 330, 945, 300, 44, 16, on ? 'rgba(198,255,61,.35)' : 'rgba(10,12,18,.35)', 'rgba(255,255,255,.2)', 2); d.text(c, s, 170 + q * 330, 968, 24, C.white); });
            d.bar(c, 395, 925, 210, 10, energy / FLARE, C.lime); }
          d.hud(c, total.toLocaleString('en-US'), Math.round(alt) + ' m', 'Jump ' + Math.min(N, j + 1) + '/' + N);
          if (state === 'land') { d.title(c, '+' + (la + ls), 500, 500, 64, C.white); d.title(c, 'aim ' + la + '  ·  soft ' + ls, 500, 570, 36, C.white); }
          drawMsg(c, 420);
        };
      } else {   /* pegs */
        const N = 10, R = 16, PR = 14, TOP = 175, SLOT = 800, BOT = 950;
        const pegs = [];
        for (let r = 0; r < 4; r++) { const off = r % 2 ? 60 : 0; for (let x = 80 + off; x <= 920; x += 120) pegs.push({ x: x + rng.int(-10, 10), y: 340 + r * 115 + rng.int(-6, 6) }); }
        const divs = []; for (let k = 0; k <= 9; k++) divs.push(50 + k * 100);
        for (let k = 1; k < 9; k++) pegs.push({ x: divs[k], y: SLOT });
        const values = rng.shuffle([5, 10, 20, 40, 100, 40, 20, 10, 5]), golds = Array.from({ length: N }, () => rng.int(0, 8));
        let i = 0, state = 'aim', tau = 0, ax = rng.int(300, 700), bx = 0, by = 0, vx = 0, vy = 0, life = 0, slow = 0, total = 0, last = 0, lastSlot = -1, showT = 0, hitCd = 0, jackpots = 0;
        g.step = inp => {
          g.t++; if (msgT) msgT--; if (hitCd) hitCd--;
          if (state === 'aim') {
            tau++;
            if (inp.down) ax = P.clamp(inp.x, 70, 930);
            if (inp.k & 1) ax = Math.max(70, ax - 6); if (inp.k & 2) ax = Math.min(930, ax + 6);
            if ((tau > 8 && (inp.rel || (inp.kp & 16))) || tau >= 360) { state = 'fall'; bx = ax; by = TOP; vx = 0; vy = 0; life = 0; slow = 0; ev.push({ t: 'whoosh' }); }
          } else if (state === 'fall') {
            life++; vy += .3; vx *= .998; bx += vx; by += vy;
            for (let q = 0; q < pegs.length; q++) { const p = pegs[q], dx = bx - p.x, dy = by - p.y, dd = dx * dx + dy * dy, m = R + PR;
              if (dd < m * m) { const di = Math.sqrt(dd) || 1, nx = dx / di, ny = dy / di; bx = p.x + nx * m; by = p.y + ny * m; const vn = vx * nx + vy * ny;
                if (vn < 0) { const tx = vx - vn * nx, ty = vy - vn * ny; vx = tx * .94 - .25 * vn * nx; vy = ty * .94 - .25 * vn * ny; if (!hitCd && vn < -1.5) { ev.push({ t: 'tick' }); hitCd = 8; } } } }
            if (bx < 30 + R) { bx = 30 + R; vx = Math.abs(vx) * .6; } if (bx > 970 - R) { bx = 970 - R; vx = -Math.abs(vx) * .6; }
            if (by > SLOT) for (let k = 1; k < 9; k++) { const dx = bx - divs[k]; if (Math.abs(dx) < R + 4) { bx = divs[k] + (dx < 0 ? -1 : 1) * (R + 4); vx = -vx * .5; } }
            if (vx * vx + vy * vy < .02) slow++; else slow = 0;
            if (slow > 30) { vx += (life % 2 ? .4 : -.4); slow = 0; }   /* never let a ball rest on a peg */
            if (by >= BOT - R || life > 900) { by = BOT - R; const s = P.clamp(Math.floor((bx - 50) / 100), 0, 8); lastSlot = s; last = values[s] * (golds[i] === s ? 3 : 1); total += last;
              if (golds[i] === s) { jackpots++; say('GOLDEN x3!', '#ffd23f'); ev.push({ t: 'good', x: bx, y: by }); } else { say('+' + last, last >= 40 ? '#c6ff3d' : '#29e0ff', 40); ev.push({ t: last >= 40 ? 'score' : 'pop', x: bx, y: by }); }
              state = 'show'; showT = 45; }
          } else if (state === 'show') { if (--showT <= 0) { i++; if (i >= N) g.done = true; else { state = 'aim'; tau = 0; } } }
          g.score = total; g.stats = { balls: Math.min(N, i + (state === 'show' ? 1 : 0)), jackpots };
        };
        g.draw = (c, fx) => {
          const d = D(), C = d.C, gi = golds[Math.min(i, N - 1)];
          d.bg(c, '#2b1250', '#0b1020', 'rgba(139,92,255,.3)');
          d.box(c, 30, 130, 940, 830, 30, 'rgba(255,255,255,.03)', 'rgba(255,255,255,.1)', 3);
          for (let k = 0; k < 9; k++) { const x = 50 + k * 100, gold = k === gi, hot = state === 'show' && k === lastSlot;
            d.box(c, x + 6, SLOT + 6, 88, BOT - SLOT - 6, 12, gold ? 'rgba(255,210,63,.35)' : hot ? 'rgba(198,255,61,.3)' : 'rgba(255,255,255,.06)');
            d.text(c, String(values[k]), x + 50, 895, values[k] >= 100 ? 36 : 34, gold ? '#ffd23f' : values[k] >= 40 ? C.lime : C.white, 'center', 900);
            if (gold) d.text(c, 'x3', x + 50, 845, 26, '#ffd23f', 'center', 900); }
          c.fillStyle = '#5a6488'; for (let k = 1; k < 9; k++) c.fillRect(divs[k] - 4, SLOT, 8, BOT - SLOT);
          for (const p of pegs) d.glow(c, 'rgba(41,224,255,.6)', 12, () => d.orb(c, p.x, p.y, PR, C.cyan));
          if (state === 'aim') { const kk = Math.min(1, tau / 360);
            c.strokeStyle = 'rgba(255,255,255,.2)'; c.setLineDash([6, 10]); c.lineWidth = 3; c.beginPath(); c.moveTo(ax, TOP + R); c.lineTo(ax, 280); c.stroke(); c.setLineDash([]);
            d.text(c, '◀', ax - 50, TOP, 30, 'rgba(255,255,255,.4)'); d.text(c, '▶', ax + 50, TOP, 30, 'rgba(255,255,255,.4)');
            d.glow(c, C.pink, 25, () => d.orb(c, ax, TOP, R, C.pink)); d.bar(c, 350, 975, 300, 10, 1 - kk, kk > .75 ? C.red : C.pink); }
          else d.glow(c, C.pink, 25, () => d.orb(c, bx, by, R, C.pink));
          d.hud(c, total.toLocaleString('en-US'), 'Ball ' + Math.min(N, i + 1) + '/' + N, jackpots ? jackpots + ' golden' : '');
          drawMsg(c, 640);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
