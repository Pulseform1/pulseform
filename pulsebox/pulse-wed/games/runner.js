/* Platform Panic: four platforming challenges. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const MS = t => Math.round(t * 1000 / 60);

  /* ---------- drawing helpers (browser only) ---------- */
  function hero(c, d, x, y, w, h, col, vy, t, flip) {   /* a cute block buddy, x,y = top-left */
    const sq = Math.max(-.25, Math.min(.25, vy * .018)), sw = w * (1 - sq * .6), sh = h * (1 + sq);
    c.save(); c.translate(x + w / 2, y + h / 2); if (flip) c.scale(1, -1);
    d.box(c, -sw / 2 + 4, -sh / 2 + 6, sw, sh, 14, 'rgba(0,0,0,.3)');
    const gr = c.createLinearGradient(0, -sh / 2, 0, sh / 2); gr.addColorStop(0, d.shade(col, .35)); gr.addColorStop(1, d.shade(col, -.25));
    d.box(c, -sw / 2, -sh / 2, sw, sh, 14, gr, 'rgba(0,0,0,.45)', 3);
    const blink = (t % 3) < .12;
    for (const ex of [-.05, .3]) { d.circle(c, sw * ex, -sh * .12, 8, '#fff'); if (!blink) d.circle(c, sw * ex + 2.5, -sh * .12, 4.5, '#0a0c12'); else { c.fillStyle = '#0a0c12'; c.fillRect(sw * ex - 7, -sh * .12, 14, 3); } }
    d.box(c, sw * .02, sh * .12, sw * .26, 5, 3, 'rgba(10,12,18,.7)');
    d.circle(c, -sw * .28, sh * .06, 5, 'rgba(255,90,140,.45)');
    c.restore();
  }
  function grassBlock(c, d, x, y, w, h, top, body) {
    const gr = c.createLinearGradient(0, y, 0, y + Math.min(h, 400)); gr.addColorStop(0, body); gr.addColorStop(1, d.shade(body, -.5));
    d.box(c, x, y, w, h, 14, gr, 'rgba(0,0,0,.35)', 3);
    d.box(c, x - 3, y - 4, w + 6, 22, 11, top); d.box(c, x + 6, y - 1, w - 12, 6, 3, 'rgba(255,255,255,.3)');
  }
  function spikes(c, d, x, y, w, h, down) {
    const n = Math.max(1, Math.round(w / 40)), tw = w / n;
    c.beginPath();
    for (let i = 0; i < n; i++) { const bx = x + i * tw; if (!down) { c.moveTo(bx, y + h); c.lineTo(bx + tw / 2, y); c.lineTo(bx + tw, y + h); } else { c.moveTo(bx, y); c.lineTo(bx + tw / 2, y + h); c.lineTo(bx + tw, y); } }
    const gr = c.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, '#c9d1ea'); gr.addColorStop(.5, '#ffffff'); gr.addColorStop(1, '#9aa3c0');
    c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3; c.stroke();
  }
  function flagPole(c, d, x, y, col, t, chk) {
    c.fillStyle = '#e8ebf2'; c.fillRect(x - 3, y - 150, 6, 150); d.circle(c, x, y - 152, 7, '#ffd23f');
    c.beginPath(); c.moveTo(x + 3, y - 146); for (let i = 0; i <= 8; i++) c.lineTo(x + 3 + i * 9, y - 146 + Math.sin(t * 6 + i * .7) * 4); for (let i = 8; i >= 0; i--) c.lineTo(x + 3 + i * 9, y - 100 + Math.sin(t * 6 + i * .7) * 4); c.closePath();
    c.fillStyle = col; c.fill();
    if (chk) { c.fillStyle = '#0a0c12'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) c.fillRect(x + 3 + i * 18, y - 146 + j * 23 + Math.sin(t * 6 + i) * 3, 18, 23); }
  }
  function hills(c, d, camX, base, cols) {
    cols.forEach((col, k) => { const par = .15 + k * .2, amp = 60 + k * 30; c.fillStyle = col; c.beginPath(); c.moveTo(0, 1000);
      for (let x = 0; x <= 1000; x += 25) { const wx = x + camX * par; c.lineTo(x, base + k * 70 - amp * (.5 + .5 * Math.sin(wx * .004 + k * 2)) - 30 * Math.sin(wx * .011 + k)); }
      c.lineTo(1000, 1000); c.fill(); });
  }

  PW.games.runner = {
    id: 'runner', name: 'Platform Panic', icon: '🏃', tagline: 'Jump, flip and climb to the flag!',
    variants: {
      dash: { name: 'Flag Dash', kind: 'time', limit: 75, min: 13000,
        how: { goal: 'Your runner dashes to the right by itself. Jump over gaps and spikes and up onto blocks to reach the finish flag as fast as you can.',
          controls: 'Tap anywhere (or press Space / Up) to jump. Hold longer for a higher jump.',
          scoring: 'Your time to the flag. Lowest wins. You speed up while you keep running; bumping into a block stops you. Falling or touching spikes sends you back to the last checkpoint flag and adds 1 second.',
          length: 'About 20 to 30 seconds.', ends: 'When you reach the finish flag.' } },
      islands: { name: 'Sky Islands', kind: 'time', limit: 90, min: 8000,
        how: { goal: 'Run across floating islands high in the sky. Use your double jump to cross wide gaps and reach the higher islands, and grab the stars on the way.',
          controls: 'Tap anywhere (or press Space / Up) to jump, and tap again in mid-air for a double jump.',
          scoring: 'Your time to the finish flag, minus 0.5 seconds for every star you collect. Lowest wins. Falling or touching thorns puts you back at the start of your last island and adds 1.5 seconds.',
          length: 'About 30 to 40 seconds.', ends: 'When you reach the finish flag on the last island.' } },
      flip: { name: 'Gravity Flip', kind: 'score', limit: 62, max: 5000,
        how: { goal: 'Race along a corridor where you can run on the floor or the ceiling. Flip gravity to dodge the holes and spikes. You keep getting faster.',
          controls: 'Tap anywhere (or press Space / Up) to flip gravity while you are standing on the floor or the ceiling.',
          scoring: 'Your score is how many metres you run. Falling into a hole or hitting spikes costs one of your 3 hearts and slows you down.',
          length: 'Up to 60 seconds.', ends: 'When the 60 seconds are up, or when you have crashed 3 times.' } },
      climb: { name: 'Sky Climb', kind: 'time', limit: 90, min: 12000,
        how: { goal: 'Bounce up and up from platform to platform to reach the rainbow finish line in the clouds. Springs launch you extra high; clouds puff away after one bounce; blue platforms slide.',
          controls: 'Hold and move your finger left or right to steer (the climber moves towards your finger), or use the Left / Right arrow keys. Bouncing is automatic.',
          scoring: 'Your time to reach the top. Lowest wins. Falling off the bottom sends you back to the last golden checkpoint and adds 1.5 seconds.',
          length: 'About 30 to 45 seconds.', ends: 'When you reach the finish line.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const clamp = P.clamp;
      const over = (a, s) => a.x < s.x + s.w && a.x + a.w > s.x && a.y < s.y + s.h && a.y + a.h > s.y;

      if (vid === 'dash' || vid === 'islands') {
        const isl = vid === 'islands', solids = [], hazards = [], cps = [], stars = [];
        let flagX = 0, GY = 800;
        if (!isl) {
          const ground = (a, b) => solids.push({ x: a, y: GY, w: b - a, h: 400, kind: 'ground' });
          const feats = rng.shuffle(['gap', 'gap', 'gap', 'gap', 'gap', 'spike', 'spike', 'spike', 'spike', 'spike', 'step', 'step', 'step', 'step', 'pit', 'pit', 'pit', 'stair', 'stair', 'stair']);
          let cur = 600, gx = -400;
          feats.forEach((f, i) => {
            const run = rng.int(260, 420);
            if (i > 0 && i % 4 === 0) cps.push(cur + Math.round(run / 2) - 22);
            cur += run;
            if (f === 'gap') { const w = rng.int(110, 180); ground(gx, cur); cur += w; gx = cur; }
            else if (f === 'spike') { const n = rng.int(1, 3); hazards.push({ x: cur, y: GY - 38, w: n * 40, h: 38 }); cur += n * 40; }
            else if (f === 'step') { const h = rng.int(70, 120), L = rng.int(240, 460); solids.push({ x: cur, y: GY - h, w: L, h, kind: 'block' }); cur += L; }
            else if (f === 'pit') { const w = rng.int(420, 520), pw = 140; ground(gx, cur); solids.push({ x: cur + (w - pw) / 2, y: GY - rng.int(40, 90), w: pw, h: 34, kind: 'float' }); cur += w; gx = cur; }
            else { const h1 = rng.int(60, 80), h2 = h1 + rng.int(60, 80); solids.push({ x: cur, y: GY - h1, w: 200, h: h1, kind: 'block' }); solids.push({ x: cur + 200, y: GY - h2, w: 230, h: h2, kind: 'block' }); cur += 430; }
          });
          cur += 450; flagX = cur; ground(gx, cur + 1200);
        } else {
          let x = -300, y = 760, w = 1000;
          solids.push({ x, y, w, h: 60, kind: 'isle' }); x += w;
          for (let i = 0; i < 22; i++) {
            const ny = clamp(y + rng.int(-160, 190), 430, 860), dy = ny - y;
            const gap = dy < -100 ? rng.int(150, 240) : dy < 0 ? rng.int(170, 300) : rng.int(190, 340);
            stars.push({ x: x + gap / 2, y: y - rng.int(95, 125), got: false });
            if (i % 2 === 1) stars.push({ x: x + rng.int(150, 250), y: y - rng.int(235, 265), got: false });
            x += gap; y = ny; w = i === 21 ? 700 : rng.int(280, 600);
            solids.push({ x, y, w, h: 60, kind: 'isle' });
            if (w > 430 && i < 21 && rng.chance(.55)) { const tw = rng.pick([40, 80]); hazards.push({ x: x + Math.round(w * .6), y: y - 36, w: tw, h: 36 }); }
            x += w;
          }
          flagX = x - 250;
        }
        const pl = { x: isl ? 100 : 200, y: (isl ? 760 : GY) - 56, w: 44, h: 56 };
        let vx = isl ? 8.5 : 0, vy = 0, ground = false, coy = 0, buf = 0, jumps = 0, pen = 0, deaths = 0, bonks = 0, cpX = pl.x, freeze = 0, got = 0, lastIsle = solids[0], hitCd = 0, msg = 0;
        const hz = { x: 0, y: 0, w: 0, h: 0 };
        g.step = inp => {
          g.t++; if (hitCd) hitCd--; if (msg) msg--;
          if (freeze) { freeze--; g.score = Math.max(0, MS(g.t + pen) - got * 500); return; }
          const hold = inp.down || (inp.k & 20), press = inp.tap || (inp.kp & 20);
          if (press) buf = 8; else if (buf) buf--;
          if (ground) { coy = 6; jumps = 0; } else if (coy) coy--;
          if (buf && coy) { vy = isl ? -15 : -16.5; buf = 0; coy = 0; ground = false; jumps = 1; ev.push({ t: 'jump' }); }
          else if (isl && buf && !ground && !coy && jumps < 2) { vy = -13.5; buf = 0; jumps = 2; ev.push({ t: 'jump', x: pl.x + 22, y: pl.y + 56 }); }
          vy = Math.min(vy + (isl ? .85 : (hold && vy < 0 ? .75 : 1.5)), isl ? 20 : 22);
          if (isl) vx = 8.5; else vx = vx < 7 ? Math.min(7, vx + .35) : Math.min(11, vx + .05);
          pl.x += vx;
          for (const s of solids) { if (s.x > pl.x + 60 || s.x + s.w < pl.x - 20) continue;
            if (over(pl, s)) { if (pl.y + pl.h - s.y <= 14 && vy >= 0) { pl.y = s.y - pl.h; }
              else { pl.x = s.x - pl.w; if (vx > 3 && !hitCd) { ev.push({ t: 'hit', x: pl.x + 44, y: pl.y + 28 }); bonks++; hitCd = 20; } vx = 0; } } }
          pl.y += vy; ground = false;
          for (const s of solids) { if (s.x > pl.x + 60 || s.x + s.w < pl.x - 20) continue;
            if (over(pl, s)) { if (vy > 0) { pl.y = s.y - pl.h; vy = 0; ground = true; if (isl && s !== lastIsle) { lastIsle = s; cpX = s.x + 30; } } else if (vy < 0) { pl.y = s.y + s.h; vy = 0; } } }
          let dead = pl.y > 1060;
          for (const h of hazards) { if (h.x > pl.x + 60) break; hz.x = h.x + 8; hz.y = h.y + 10; hz.w = h.w - 16; hz.h = h.h - 10; if (over(pl, hz)) dead = true; }
          if (isl) for (const s of stars) if (!s.got && P.dist(s.x, s.y, pl.x + 22, pl.y + 28) < 48) { s.got = true; got++; ev.push({ t: 'score', x: s.x, y: s.y }); }
          if (!isl) for (const c of cps) if (pl.x > c && cpX < c) { cpX = c; msg = 50; ev.push({ t: 'good', x: c, y: GY - 100 }); }
          if (dead) { deaths++; pen += isl ? 90 : 60; freeze = 30; ev.push({ t: 'bad', x: pl.x, y: Math.min(950, pl.y) });
            pl.x = cpX; vy = 0; vx = isl ? 8.5 : 0; buf = 0; coy = 0;
            if (isl) pl.y = lastIsle.y - pl.h; else pl.y = GY - pl.h; ground = true; }
          if (pl.x >= flagX) { g.done = true; ev.push({ t: 'good', x: flagX, y: pl.y }); }
          g.score = Math.max(0, MS(g.t + pen) - got * 500); g.stats = { deaths, bonks, stars: got };
        };
        const total = flagX - pl.x;
        g.draw = (c, fx) => { const d = D(), C = d.C;
          const camX = pl.x - 260;
          if (isl) d.bg(c, '#3a6ee0', '#a8d8ff', 'rgba(255,255,255,.25)'); else d.bg(c, '#2b1e66', '#ff7aa8', 'rgba(255,210,63,.25)');
          if (isl) { for (let i = 0; i < 7; i++) { const x = ((i * 260 - camX * .25) % 1820 + 1820) % 1820 - 300, y = 160 + (i * 137) % 600;
              c.fillStyle = 'rgba(255,255,255,.35)'; for (const [ox, oy, r] of [[0, 0, 50], [45, -20, 60], [95, 0, 45], [45, 15, 50]]) { c.beginPath(); c.arc(x + ox, y + oy, r, 0, 7); c.fill(); } } }
          else { d.circle(c, 760, 300, 110, 'rgba(255,220,120,.5)'); hills(c, d, camX, 720, ['#4b2a8a', '#3a2070', '#28164f']); }
          c.save(); c.translate(-camX, 0);
          for (const s of solids) { if (s.x > camX + 1050 || s.x + s.w < camX - 50) continue;
            if (isl) { grassBlock(c, d, s.x, s.y, s.w, s.h, '#5fe36a', '#8a5a3a');
              c.fillStyle = '#6b4128'; c.beginPath(); c.moveTo(s.x + 10, s.y + s.h - 4); c.lineTo(s.x + s.w / 2, s.y + s.h + 90 + (s.w % 60)); c.lineTo(s.x + s.w - 10, s.y + s.h - 4); c.fill(); }
            else if (s.kind === 'ground') grassBlock(c, d, s.x, s.y, s.w, s.h, '#c6ff3d', '#6b3fa0');
            else if (s.kind === 'float') grassBlock(c, d, s.x, s.y, s.w, s.h, '#29e0ff', '#4a6fe0');
            else { grassBlock(c, d, s.x, s.y, s.w, s.h, '#ffb020', '#d0703a'); c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 3; for (let by = s.y + 40; by < s.y + s.h; by += 36) { c.beginPath(); c.moveTo(s.x + 6, by); c.lineTo(s.x + s.w - 6, by); c.stroke(); } } }
          for (const h of hazards) { if (h.x > camX + 1050 || h.x + h.w < camX - 50) continue; if (isl) { d.circle(c, h.x + h.w / 2, h.y + 30, h.w * .55, '#2e8a3e'); } spikes(c, d, h.x, h.y, h.w, h.h); }
          for (const cp of cps) if (cp > camX - 100 && cp < camX + 1100) flagPole(c, d, cp + 22, GY, cpX >= cp ? C.green : '#8a93b2', fx.t);
          if (flagX < camX + 1100) { flagPole(c, d, flagX + 20, isl ? solids[solids.length - 1].y : GY, '#fff', fx.t, true); }
          for (const s of stars) if (!s.got && s.x > camX - 60 && s.x < camX + 1060) d.glow(c, '#ffd23f', 24, () => d.star(c, s.x, s.y + Math.sin(fx.t * 4 + s.x) * 5, 26, '#ffd23f', fx.t));
          if (!(freeze && Math.floor(fx.t * 12) % 2)) hero(c, d, pl.x, pl.y, pl.w, pl.h, isl ? '#ff2e88' : '#c6ff3d', vy, fx.t);
          c.restore();
          d.hud(c, isl ? '★ ' + got : (deaths ? deaths + ' falls' : 'Go!'), d.clock(g.score), '');
          d.bar(c, 300, 48, 400, 18, (pl.x - (isl ? 100 : 200)) / total, isl ? C.pink : C.lime);
          if (msg) d.title(c, 'Checkpoint!', 500, 200, 56, C.green);
          if (freeze) d.title(c, isl ? '+1.5s' : '+1s', 500, 300, 70, C.red);
          if (g.t < 120) d.title(c, isl ? 'Tap to jump, tap again to double jump' : 'Tap to jump, hold to jump higher', 500, 220, 40, C.white);
        };
      } else if (vid === 'flip') {
        const FL = 820, CE = 260, H = 50, END = 60 * 60;
        const floor = [], ceil = [];   /* segments {a, b, t: 0 solid, 1 hole, 2 spikes} */
        const add = (arr, a, b, t) => arr.push({ a, b, t });
        add(floor, -500, 900, 0); add(ceil, -500, 900, 0);
        let x = 900;
        while (x < 52000) {
          const L = rng.int(560, 700); add(floor, x, x + L, 0); add(ceil, x, x + L, 0); x += L;
          const Z = rng.int(450, 1000), safeFloor = rng.chance(.5), hz = safeFloor ? ceil : floor, sf = safeFloor ? floor : ceil;
          add(sf, x, x + Z, 0);
          let z = x, end = x + Z;
          while (z < end) { const kind = rng.chance(.5) ? 1 : 2, w = Math.min(end - z, kind === 1 ? rng.int(160, 300) : rng.int(80, 200)); add(hz, z, z + w, kind); z += w;
            if (z < end) { const sw = Math.min(end - z, rng.int(60, 160)); add(hz, z, z + sw, 0); z += sw; } }
          x = end;
        }
        add(floor, x, x + 5000, 0); add(ceil, x, x + 5000, 0);
        let px = 100, py = FL - H, vy = 0, gd = 1, ground = true, v = 8, lives = 3, inv = 0, buf = 0, fi = 0, ci = 0, crashes = 0, flips = 0, flipT = 0;
        const segAt = (arr, i, xx) => { while (i < arr.length - 1 && arr[i].b <= xx) i++; return i; };
        const solidUnder = (arr, i, a, b) => { for (let j = i; j < arr.length && arr[j].a < b; j++) if (arr[j].b > a && arr[j].t !== 1) return true; return false; };
        const spikeTouch = (arr, i, a, b) => { for (let j = i; j < arr.length && arr[j].a < b; j++) if (arr[j].b > a && arr[j].t === 2) return true; return false; };
        g.step = inp => {
          g.t++; if (inv) inv--; if (flipT) flipT--;
          const press = inp.tap || (inp.kp & 20);
          if (press) buf = 8; else if (buf) buf--;
          if (buf && ground) { gd = -gd; ground = false; buf = 0; flips++; flipT = 12; ev.push({ t: 'whoosh' }); }
          v = Math.min(8 + 6 * Math.min(1, g.t / 3000), v + .08); px += v;
          fi = segAt(floor, fi, px - 40); ci = segAt(ceil, ci, px - 40);
          const pb = py + H, pt = py; vy = clamp(vy + 1.5 * gd, -26, 26); py += vy; ground = false;
          if (gd > 0 && py + H >= FL && pb <= FL + 3 && (inv || solidUnder(floor, fi, px + 4, px + 40))) { py = FL - H; vy = 0; ground = true; }
          if (gd < 0 && py <= CE && pt >= CE - 3 && (inv || solidUnder(ceil, ci, px + 4, px + 40))) { py = CE; vy = 0; ground = true; }
          let crash = py > 1040 || py + H < -40;
          if (!inv && ((py + H > FL - 30 && py + H <= FL + 4 && spikeTouch(floor, fi, px + 10, px + 34)) || (py < CE + 30 && py >= CE - 4 && spikeTouch(ceil, ci, px + 10, px + 34)))) crash = true;
          if (crash && !inv) { lives--; crashes++; inv = 100; v = 7; ev.push({ t: 'crash', x: 260, y: clamp(py, 300, 800) });
            if (gd > 0) py = FL - H; else py = CE; vy = 0; ground = true; }
          else if (crash) { if (gd > 0) py = FL - H; else py = CE; vy = 0; ground = true; }
          if (lives <= 0 || g.t >= END) g.done = true;
          g.score = Math.floor(px / 10); g.stats = { crashes, flips };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, camX = px - 240;
          d.bg(c, '#160f3a', '#0b0a1e', 'rgba(255,46,136,.2)');
          for (let i = 0; i < 14; i++) { const xx = ((i * 140 - camX * .4) % 1960 + 1960) % 1960 - 200; c.fillStyle = 'rgba(139,92,255,.12)'; c.fillRect(xx, 320, 60, 440); }
          c.save(); c.translate(-camX, 0);
          const lane = (arr, y0, y1, up) => { for (const s of arr) { if (s.b < camX - 20 || s.a > camX + 1020) continue; if (s.t === 1) continue;
            const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, up ? '#1d1550' : '#5b3fd0'); gr.addColorStop(1, up ? '#5b3fd0' : '#1d1550');
            c.fillStyle = gr; c.fillRect(s.a, y0, s.b - s.a, y1 - y0);
            c.fillStyle = C.cyan; c.fillRect(s.a, up ? y1 - 6 : y0, s.b - s.a, 6);
            if (s.t === 2) spikes(c, d, s.a + 2, up ? y1 : y0 - 36, s.b - s.a - 4, 36, up); } };
          lane(floor, FL, 1000, false); lane(ceil, 0, CE, true);
          for (const s of floor) if (s.t === 1 && s.b > camX && s.a < camX + 1000) { d.glow(c, C.pink, 20, () => { c.fillStyle = 'rgba(255,46,136,.5)'; c.fillRect(s.a, 990, s.b - s.a, 10); }); }
          for (const s of ceil) if (s.t === 1 && s.b > camX && s.a < camX + 1000) { d.glow(c, C.pink, 20, () => { c.fillStyle = 'rgba(255,46,136,.5)'; c.fillRect(s.a, 0, s.b - s.a, 10); }); }
          if (!(inv && Math.floor(fx.t * 12) % 2)) hero(c, d, px, py, 44, H, '#29e0ff', vy * gd, fx.t, gd < 0);
          c.restore();
          d.hud(c, g.score.toLocaleString('en-US') + ' m', d.timeLeft(END - g.t), '');
          d.text(c, '♥'.repeat(Math.max(0, lives)) + '♡'.repeat(3 - Math.max(0, lives)), 500, 57, 40, C.pink, 'center', 900);
          if (g.t < 150) d.title(c, 'Tap to flip gravity!', 500, 540, 56, C.white);
        };
      } else {   /* climb */
        const GOAL = 9000, BASE = 940, plats = [{ x: 0, y: BASE, w: 1000, k: 'base' }];
        let y = BASE, nextCp = 2000, px0 = 435;
        while (y > BASE - GOAL - 700) {
          y -= rng.int(120, 185);
          if (BASE - y >= nextCp && BASE - y < GOAL - 300) { plats.push({ x: 350, y, w: 300, k: 'cp' }); px0 = 435; nextCp += 2000; continue; }
          const r = rng(), w = 130, near = (lo2, hi2) => rng.int(Math.max(lo2, px0 - 400), Math.min(hi2, px0 + 400));
          if (r < .08) plats.push({ x: px0 = near(30, 840), y, w, k: 'spring' });
          else if (r < .3) { const amp = rng.int(80, 190); plats.push({ x: px0 = near(30 + amp, 840 - amp), y, w, k: 'move', amp, sp: rng.range(.02, .035), ph: rng.range(0, 6) }); }
          else plats.push({ x: px0 = near(30, 840), y, w, k: 'plain' });
          if (rng.chance(.3)) plats.push({ x: rng.int(30, 840), y: y + rng.int(45, 75), w: 120, k: 'cloud', gone: false });
        }
        plats.sort((a, b) => b.y - a.y);
        const pxAt = p => p.k === 'move' ? p.x + p.amp * P.sin(g.t * p.sp + p.ph) : p.x;
        const TOP = BASE - GOAL;
        let px = 500, py = BASE, vx = 0, vy = -21, camY = 0, lo = 0, pen = 0, falls = 0, cp = plats[0], freeze = 0, best = 0, msg = 0;
        g.step = inp => {
          g.t++; if (msg) msg--;
          if (freeze) { freeze--; g.score = MS(g.t + pen); return; }
          const kx = (inp.k & 2 ? 1 : 0) - (inp.k & 1 ? 1 : 0);
          if (kx) vx = clamp(vx + kx * 1.4, -12, 12); else if (inp.down) vx = clamp((inp.x - px) * .22, -14, 14); else vx *= .85;
          px = clamp(px + vx, 25, 975);
          const prev = py; vy = Math.min(vy + .75, 20); py += vy;
          if (vy > 0) {
            while (lo < plats.length - 1 && plats[lo].y > camY + 1300) lo++;
            for (let i = lo; i < plats.length; i++) { const p = plats[i]; if (p.y < prev - 2) break; if (p.gone || p.y > py) continue;
              const x0 = pxAt(p); if (prev <= p.y && px > x0 - 18 && px < x0 + p.w + 18) {
                py = p.y; vy = p.k === 'spring' ? -32 : -21; ev.push({ t: p.k === 'spring' ? 'whoosh' : 'jump' });
                if (p.k === 'cloud') { p.gone = true; ev.push({ t: 'pop', x: x0 + p.w / 2, y: p.y - camY }); }
                if (p.k === 'cp' && p !== cp) { cp = p; msg = 50; ev.push({ t: 'good', x: 500, y: p.y - camY - 60 }); }
                break; } }
          }
          camY = Math.min(camY, py - 480);
          best = Math.max(best, BASE - py);
          if (py > camY + 1080) { falls++; pen += 90; freeze = 30; ev.push({ t: 'bad' }); px = cp.x + cp.w / 2; py = cp.y; vy = -21; vx = 0; camY = cp.y - 600; lo = 0; }
          if (py <= TOP) { g.done = true; ev.push({ t: 'good', x: px, y: py - camY }); }
          g.score = MS(g.t + pen); g.stats = { falls };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, h = clamp((BASE - camY - 500) / GOAL, 0, 1);
          const lerpC = (a, b, u) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); let o = 0; for (const s of [16, 8, 0]) o |= Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * u) << s; return '#' + (o | 1 << 24).toString(16).slice(1); };
          d.bg(c, lerpC('#3b7be8', '#130a3a', h), lerpC('#9fd4ff', '#3a1f7a', h), 'rgba(255,255,255,.15)');
          if (h > .3) for (let i = 0; i < 60; i++) { c.globalAlpha = (h - .3) * 1.2 * (.4 + (i % 3) * .2); d.circle(c, (i * 397) % 1000, ((i * 631) - camY * .05) % 1000, 2 + i % 2, '#fff'); } c.globalAlpha = 1;
          for (let i = 0; i < 6; i++) { const yy = ((i * 230 - camY * .3) % 1380 + 1380) % 1380 - 200, xx = (i * 347) % 900;
            c.fillStyle = 'rgba(255,255,255,' + (.16 - h * .12) + ')'; for (const [ox, oy, r] of [[0, 0, 40], [40, -15, 50], [85, 0, 38]]) { c.beginPath(); c.arc(xx + ox, yy + oy, r, 0, 7); c.fill(); } }
          c.save(); c.translate(0, -camY);
          if (TOP > camY - 100 && TOP < camY + 1100) { const cols = ['#ff4d5e', '#ffb020', '#ffd23f', '#3dff8b', '#29e0ff', '#8b5cff']; cols.forEach((col, i) => { c.fillStyle = col; c.fillRect(0, TOP - 36 + i * 6, 1000, 6); }); d.title(c, 'FINISH', 500, TOP - 80, 70, C.white); }
          for (let i = lo; i < plats.length; i++) { const p = plats[i]; if (p.y < camY - 60) break; if (p.y > camY + 1060 || p.gone) continue; const x0 = pxAt(p);
            if (p.k === 'cloud') { c.beginPath(); for (const [ox, r] of [[18, 18], [45, 24], [75, 22], [100, 17]]) { c.moveTo(x0 + ox + r, p.y + 6); c.arc(x0 + ox, p.y + 6, r, 0, 7); } c.fillStyle = '#ffffff'; c.strokeStyle = '#ff9ad0'; c.lineWidth = 6; c.stroke(); c.fill(); d.circle(c, x0 + 38, p.y + 4, 3, '#0a0c12'); d.circle(c, x0 + 58, p.y + 4, 3, '#0a0c12'); continue; }
            const col = p.k === 'cp' ? '#ffd23f' : p.k === 'move' ? '#29e0ff' : p.k === 'base' ? '#3dbb5a' : '#3dff8b';
            const gr = c.createLinearGradient(0, p.y, 0, p.y + 26); gr.addColorStop(0, d.shade(col, .3)); gr.addColorStop(1, d.shade(col, -.35));
            d.box(c, x0 + 4, p.y + 8, p.w, 24, 12, 'rgba(0,0,0,.25)'); d.box(c, x0, p.y, p.w, 24, 12, gr, 'rgba(0,0,0,.35)', 3);
            if (p.k === 'move') { d.text(c, '◀ ▶', x0 + p.w / 2, p.y + 12, 18, 'rgba(10,12,18,.6)'); }
            if (p.k === 'spring') { c.strokeStyle = '#ff4d5e'; c.lineWidth = 5; c.beginPath(); for (let k = 0; k < 5; k++) { c.lineTo(x0 + p.w / 2 + (k % 2 ? 12 : -12), p.y - k * 6); } c.stroke(); d.box(c, x0 + p.w / 2 - 20, p.y - 32, 40, 8, 4, '#ff4d5e'); }
            if (p.k === 'cp') flagPole(c, d, x0 + p.w - 30, p.y, cp === p ? C.green : '#8a93b2', fx.t); }
          if (!(freeze && Math.floor(fx.t * 12) % 2)) hero(c, d, px - 25, py - 50, 50, 50, '#c6ff3d', -vy * .7, fx.t);
          c.restore();
          d.hud(c, Math.floor(clamp((BASE - py) / GOAL, 0, 1) * 100) + '%', d.clock(g.score), Math.round((BASE - py) / 10) + ' m');
          d.box(c, 950, 130, 22, 820, 11, 'rgba(255,255,255,.12)'); const f = clamp((BASE - py) / GOAL, 0, 1); d.box(c, 950, 130 + 820 * (1 - f), 22, 820 * f, 11, C.lime);
          if (msg) d.title(c, 'Checkpoint!', 500, 200, 56, C.amber);
          if (freeze) d.title(c, '+1.5s', 500, 300, 70, C.red);
          if (g.t < 150) d.title(c, 'Hold and slide to steer', 500, 820, 48, C.white);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
