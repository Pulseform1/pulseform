/* Speed Circuit: a top-down driving engine with four driving challenges. */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const MS = t => Math.round(t * 1000 / 60);
  const HOW_DRIVE = 'Hold your finger where you want to go: the car drives towards it (holding is the gas, letting go brakes). Or use the arrow keys: Up to drive, Down to brake / reverse, Left / Right to steer.';

  /* ---------- drawing helpers (browser only) ---------- */
  function car(c, d, x, y, a, col, s = 1) {   /* top-down car, nose along +x of its heading */
    c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
    d.box(c, -40, -18, 92, 48, 16, 'rgba(0,0,0,.35)');
    for (const wx of [-34, 14]) for (const wy of [-28, 18]) d.box(c, wx, wy, 22, 10, 4, '#14161f');
    const gr = c.createLinearGradient(0, -24, 0, 24); gr.addColorStop(0, d.shade(col, -.35)); gr.addColorStop(.3, col); gr.addColorStop(.5, d.shade(col, .3)); gr.addColorStop(.7, col); gr.addColorStop(1, d.shade(col, -.35));
    d.box(c, -46, -24, 92, 48, 16, gr, 'rgba(0,0,0,.5)', 3);
    d.box(c, 6, -18, 17, 36, 7, 'rgba(18,28,60,.9)');
    d.box(c, -36, -16, 11, 32, 6, 'rgba(18,28,60,.8)');
    d.box(c, -22, -17, 26, 34, 8, d.shade(col, .14));
    d.circle(c, 41, -15, 5, '#fff7c2'); d.circle(c, 41, 15, 5, '#fff7c2');
    d.box(c, -47, -19, 5, 10, 2, '#ff3b4f'); d.box(c, -47, 9, 5, 10, 2, '#ff3b4f');
    c.restore();
  }
  function arrowTo(c, d, cx, cy, tx, ty, col, label) {   /* an arrow at the screen edge pointing to an off-screen target (screen coords) */
    const dx = tx - cx, dy = ty - cy; if (Math.abs(dx) < 440 && Math.abs(dy) < 380) return;
    const a = Math.atan2(dy, dx), k = Math.min(410 / Math.abs(Math.cos(a) || 1e-6), 360 / Math.abs(Math.sin(a) || 1e-6)), x = 500 + Math.cos(a) * k, y = 540 + Math.sin(a) * k;
    c.save(); c.translate(x, y); c.rotate(a); d.glow(c, col, 20, () => { c.beginPath(); c.moveTo(34, 0); c.lineTo(-18, -26); c.lineTo(-8, 0); c.lineTo(-18, 26); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 4; c.stroke(); }); c.restore();
    if (label) d.text(c, label, x - Math.cos(a) * 60, y - Math.sin(a) * 60, 26, col, 'center', 900);
  }

  PW.games.race = {
    id: 'race', name: 'Speed Circuit', icon: '🏎️', tagline: 'Four driving challenges!',
    variants: {
      circuit: { name: 'Grand Prix', kind: 'time', limit: 90, min: 14000,
        how: { goal: 'Race two laps around a twisty circuit as fast as you can. Drive through the glowing checkpoints in order; cutting across the grass does not count and slows you down.',
          controls: HOW_DRIVE, scoring: 'Your time for two laps. Lowest wins.', length: 'About 25 to 40 seconds.', ends: 'When you cross the finish line at the end of lap 2.' } },
      park: { name: 'Perfect Parking', kind: 'time', limit: 90, min: 6000,
        how: { goal: 'Park neatly in four glowing parking spaces, one after another, without bumping the other cars or the cones.',
          controls: 'Hold your finger where you want the car to go and it drives there, slowing down as it gets close; hold behind the car to reverse. Let go to stop. Arrow keys also work (Up drive, Down reverse, Left / Right steer).',
          scoring: 'Your total time. Lowest wins. A car is parked when it sits still, straight and inside the lines for a moment. Every bump adds 1 second; a perfectly centred park takes 0.5 seconds off.',
          length: 'About 25 to 45 seconds.', ends: 'When the fourth car is parked.' } },
      deliver: { name: 'Delivery Dash', kind: 'score', limit: 62, max: 6000,
        how: { goal: 'Race around town picking up parcels and dropping them off at the houses. Follow the arrow to the next stop.',
          controls: HOW_DRIVE, scoring: 'Each delivery scores 100 points, plus a speed bonus of up to 100 points for dropping it off quickly after the pick-up. Highest score wins.',
          length: '60 seconds.', ends: 'When the 60 seconds are up.' } },
      rally: { name: 'Dirt Rally', kind: 'time', limit: 90, min: 9000,
        how: { goal: 'Slide your rally car across a dusty field and drive through all 16 numbered gates in order. The car drifts on the dirt, so turn early! Rocks block the way and mud slows you down.',
          controls: HOW_DRIVE, scoring: 'Your time to pass all 16 gates. Lowest wins.', length: 'About 25 to 40 seconds.', ends: 'When you drive through gate 16.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const clamp = P.clamp, PI = P.PI, TAU = P.TAU;
      const norm = a => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; };
      const mkCar = (x, y, a) => ({ x, y, a, vx: 0, vy: 0, vf: 0, vl: 0, slow: 1 });
      /* one step of driving; wx, wy = the finger in world units */
      const drive = (c, inp, wx, wy, o) => {
        const ca = P.cos(c.a), sa = P.sin(c.a);
        let vf = c.vx * ca + c.vy * sa, vl = -c.vx * sa + c.vy * ca, gas = 0, steer = 0;
        if (inp.down) { const dx = wx - c.x, dy = wy - c.y, dd = P.hypot(dx, dy);
          if (dd > o.dead) { const diff = norm(P.atan2(dy, dx) - c.a), k = o.arrive ? clamp((dd - o.dead) / 150, .12, 1) : 1;
            if (o.rev && (diff > 2.05 || diff < -2.05)) { gas = -k; steer = -clamp(norm(diff - PI) * 2.5, -1, 1); }
            else { gas = k; steer = clamp(diff * 2.5, -1, 1); } } }
        const kx = (inp.k & 2 ? 1 : 0) - (inp.k & 1 ? 1 : 0); if (kx) steer = kx;
        if (inp.k & 4) gas = 1; if (inp.k & 8) gas = -1;
        const cap = o.maxV * c.slow;
        if (gas > 0) { const tg = cap * gas; vf = vf < tg ? Math.min(tg, vf + o.acc * (vf < 0 ? 2.5 : 1)) : Math.max(tg, vf - o.acc * 1.5); }
        else if (gas < 0) { const tg = cap * .45 * gas; vf = vf > tg ? Math.max(tg, vf - o.acc * (vf > 0 ? 2.5 : 1)) : Math.min(tg, vf + o.acc * 1.5); }
        else vf *= o.coast;
        if (vf > cap) vf = Math.max(cap, vf * .95);
        vl *= 1 - o.grip;
        c.a = norm(c.a + steer * o.turn * clamp(vf / 3, -1, 1) * (o.hi ? 1 - o.hi * Math.abs(vf) / o.maxV : 1));
        c.vx = ca * vf - sa * vl; c.vy = sa * vf + ca * vl; c.x += c.vx; c.y += c.vy; c.vf = vf; c.vl = vl;
      };
      /* push a circle (centre cx, cy, radius r) out of a rectangle; returns the push or null */
      const pushRect = (cx, cy, r, x, y, w, h) => {
        const nx = clamp(cx, x, x + w), ny = clamp(cy, y, y + h), dx = cx - nx, dy = cy - ny, d2 = dx * dx + dy * dy;
        if (d2 >= r * r) return null;
        if (d2 > 1e-6) { const dd = Math.sqrt(d2); return [dx / dd * (r - dd), dy / dd * (r - dd)]; }
        const l = cx - x, rr = x + w - cx, t = cy - y, b = y + h - cy, m = Math.min(l, rr, t, b);   /* centre inside: leave by the nearest side */
        return m === l ? [-(l + r), 0] : m === rr ? [rr + r, 0] : m === t ? [0, -(t + r)] : [0, b + r];
      };
      const pushCircle = (cx, cy, r, ox, oy, or) => { const dx = cx - ox, dy = cy - oy, d2 = dx * dx + dy * dy, R = r + or; if (d2 >= R * R) return null; const dd = Math.sqrt(d2) || 1; return [dx / dd * (R - dd), dy / dd * (R - dd)]; };
      /* apply a push to the car: move it and kill the speed going into the obstacle */
      const bump = (c, p, keep) => { c.x += p[0]; c.y += p[1]; const pl = P.hypot(p[0], p[1]) || 1, nx = p[0] / pl, ny = p[1] / pl, into = c.vx * nx + c.vy * ny;
        if (into < 0) { c.vx -= into * nx * (1 + keep); c.vy -= into * ny * (1 + keep); } c.vx *= .8; c.vy *= .8; return -into; };
      const cam = { x: 0, y: 0 };
      const follow = (c, k) => { cam.x += (c.x + c.vx * 14 - cam.x) * k; cam.y += (c.y + c.vy * 14 - cam.y) * k; };
      const fingerW = inp => [cam.x + inp.x - 500, cam.y + inp.y - 540];   /* the view is centred on (500, 540) */

      if (vid === 'circuit') {
        const N = 120, HW = 105, CX = 1600, CY = 1500, R = 1000;
        let pts = null;
        for (let tries = 0; tries < 40 && !pts; tries++) {
          const A = [rng.range(.08, .2), rng.range(.06, .14), rng.range(.03, .1), rng.range(.01, .05)], s = A[0] + A[1] + A[2] + A[3], f = .4 / s;
          const ph = A.map(() => rng.range(0, TAU)), q = [];
          for (let i = 0; i < N; i++) { const th = i / N * TAU; let r = 1; for (let h = 0; h < 4; h++) r += A[h] * f * P.cos((h + 2) * th + ph[h]); r *= R; q.push([CX + r * P.cos(th) * 1.3, CY + r * P.sin(th)]); }
          let ok = true;
          for (let i = 0; i < N && ok; i++) for (let j = i + 14; j < N && ok; j++) { if (N - (j - i) < 14) continue; if (P.dist(q[i][0], q[i][1], q[j][0], q[j][1]) < 2 * HW + 120) ok = false; }
          if (ok || tries === 39) pts = q;
        }
        const CPN = 8, cpIdx = []; for (let k = 0; k < CPN; k++) cpIdx.push(k * N / CPN);
        const s0 = pts[N - 3], s1 = pts[N - 2], c = mkCar(s0[0], s0[1], P.atan2(s1[1] - s0[1], s1[0] - s0[0]));
        cam.x = c.x; cam.y = c.y;
        const O = { maxV: 13, acc: .22, grip: .22, turn: .075, hi: .45, coast: .975, dead: 40, arrive: false, rev: false };
        let near = N - 3, off = 0, next = 1, lap = 0, offT = 0, lapT = [], flash = 0;
        const segD = (i, x, y) => { const a = pts[(i + N) % N], b = pts[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return P.dist(x, y, a[0] + dx * u, a[1] + dy * u); };
        g.step = inp => {
          g.t++; if (flash) flash--;
          const [wx, wy] = fingerW(inp); drive(c, inp, wx, wy, O);
          let bd = 1e18; for (let i = 0; i < N; i++) { const dx = pts[i][0] - c.x, dy = pts[i][1] - c.y, d2 = dx * dx + dy * dy; if (d2 < bd) { bd = d2; near = i; } }
          off = Math.min(segD(near - 1, c.x, c.y), segD(near, c.x, c.y));
          c.slow = off > HW ? .42 : 1; if (off > HW) offT++;
          const ci = cpIdx[next], fwd = (near - ci + N) % N;
          if (fwd <= 4 && off < HW * 1.6) {
            if (next === 0) { lap++; lapT.push(g.t); flash = 60; if (lap >= 2) { g.done = true; ev.push({ t: 'good', x: 500, y: 500 }); } else ev.push({ t: 'go' }); next = 1; }
            else { next = (next + 1) % CPN; ev.push({ t: 'tick' }); }
          }
          follow(c, .14);
          g.score = MS(g.t); g.stats = { lap1: lapT[0] ? MS(lapT[0]) : 0, offTrack: MS(offT) };
        };
        g.draw = (cx, fx) => { const d = D(), C = d.C;
          cx.fillStyle = '#1f7a3a'; cx.fillRect(0, 0, 1000, 1000);
          cx.save(); cx.translate(500 - cam.x, 540 - cam.y);
          const x0 = Math.floor((cam.x - 600) / 120) * 120; for (let x = x0; x < cam.x + 600; x += 120) { cx.fillStyle = (x / 120) % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)'; cx.fillRect(x, cam.y - 600, 60, 1200); }
          const path = () => { cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); };
          cx.lineJoin = 'round'; path(); cx.strokeStyle = '#f4f6fb'; cx.lineWidth = 2 * HW + 26; cx.stroke();
          cx.setLineDash([36, 36]); cx.strokeStyle = '#ff4d5e'; cx.stroke(); cx.setLineDash([]);
          cx.strokeStyle = '#3a3f55'; cx.lineWidth = 2 * HW; cx.stroke();
          cx.setLineDash([40, 50]); cx.strokeStyle = 'rgba(255,255,255,.25)'; cx.lineWidth = 6; cx.stroke(); cx.setLineDash([]);
          const gate = (i, col, w) => { const p = pts[i], q = pts[(i + 1) % N], a = Math.atan2(q[1] - p[1], q[0] - p[0]); cx.save(); cx.translate(p[0], p[1]); cx.rotate(a); return a; };
          gate(0); for (let k = -HW; k < HW; k += 21) for (let j = 0; j < 2; j++) { cx.fillStyle = ((k + HW) / 21 + j) % 2 ? '#0a0c12' : '#fff'; cx.fillRect(j * 18 - 18, k, 18, 21); } cx.restore();
          if (!g.done) { gate(cpIdx[next]); const pul = .5 + .3 * Math.sin(fx.t * 6); d.glow(cx, C.lime, 30, () => { cx.fillStyle = `rgba(198,255,61,${pul})`; cx.fillRect(-8, -HW, 16, 2 * HW); }); cx.restore(); }
          car(cx, d, c.x, c.y, c.a, '#ff2e88', .8);
          cx.restore();
          const ms = 150, minX = Math.min(...pts.map(p => p[0])), minY = Math.min(...pts.map(p => p[1])), maxX = Math.max(...pts.map(p => p[0])), maxY = Math.max(...pts.map(p => p[1])), sc = ms / Math.max(maxX - minX, maxY - minY);
          d.box(cx, 820, 110, 165, 165, 18, 'rgba(10,12,18,.6)'); cx.beginPath(); pts.forEach((p, i) => { const x = 828 + (p[0] - minX) * sc, y = 118 + (p[1] - minY) * sc; i ? cx.lineTo(x, y) : cx.moveTo(x, y); }); cx.closePath(); cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = 5; cx.stroke();
          d.circle(cx, 828 + (c.x - minX) * sc, 118 + (c.y - minY) * sc, 7, C.pink, '#fff', 2);
          d.hud(cx, 'Lap ' + Math.min(2, lap + 1) + '/2', d.clock(g.score), Math.round(Math.max(0, c.vf) * 18) + ' km/h');
          if (off > HW && !g.done) d.title(cx, 'Off track!', 500, 860, 52, C.amber);
          if (flash && lap === 1) d.title(cx, 'Lap 2 — final lap!', 500, 300, 60, C.lime);
          if (g.t < 150) d.title(cx, 'Hold where you want to drive', 500, 300, 46, C.white);
        };
      } else if (vid === 'park') {
        const SW = 115, X0 = 40, ROW = [{ y0: 110, y1: 280 }, { y0: 720, y1: 890 }], T = 4;
        const spot = (r, i) => ({ r, i, x: X0 + i * SW + SW / 2, y: (ROW[r].y0 + ROW[r].y1) / 2 });
        const targets = []; let r0 = rng.int(0, 1), last = -9;
        for (let k = 0; k < T; k++) { const r = (r0 + k) % 2; let i, tries = 0; do { i = rng.int(0, 7); tries++; } while ((Math.abs(i - last) < 2 || targets.some(t => t.r === r && t.i === i)) && tries < 50); last = i; targets.push(spot(r, i)); }
        const parked = [];
        for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { if (targets.some(t => t.r === r && t.i === i)) continue;
          const nb = targets.some(t => t.r === r && Math.abs(t.i - i) === 1); if (nb || rng.chance(.7)) { const s = spot(r, i); parked.push({ x: s.x - 25, y: s.y - 46, w: 50, h: 92, col: rng.int(0, 5), flip: rng.chance(.5) }); } }
        const cones = []; for (let k = 0; k < 40 && cones.length < 3; k++) { const x = rng.int(260, 820), y = rng.int(420, 580); if (cones.every(o => P.dist(o.x, o.y, x, y) > 200)) cones.push({ x, y }); }
        const c = mkCar(110, 500, 0);
        const O = { maxV: 6.5, acc: .2, grip: .5, turn: .075, coast: .88, dead: 26, arrive: true, rev: true };
        let k = 0, hold = 0, bumps = 0, perfect = 0, pen = 0, cd = 0, msg = 0, msgTxt = '', aim = 0;
        g.step = inp => {
          g.t++; if (cd) cd--; if (msg) msg--;
          drive(c, inp, inp.x, inp.y, O);
          const ca = P.cos(c.a), sa = P.sin(c.a); let hit = 0;
          for (const s of [-22, 22]) { const cx = c.x + ca * s, cy = c.y + sa * s;
            for (const o of parked) { const p = pushRect(cx, cy, 22, o.x, o.y, o.w, o.h); if (p) hit = Math.max(hit, bump(c, p, .3)); }
            for (const o of cones) { const p = pushCircle(cx, cy, 22, o.x, o.y, 16); if (p) hit = Math.max(hit, bump(c, p, .3)); }
            const cx2 = c.x + ca * s, cy2 = c.y + sa * s;
            if (cx2 < 32) hit = Math.max(hit, bump(c, [32 - cx2, 0], .3)); if (cx2 > 968) hit = Math.max(hit, bump(c, [968 - cx2, 0], .3));
            if (cy2 < 122) hit = Math.max(hit, bump(c, [0, 122 - cy2], .3)); if (cy2 > 968) hit = Math.max(hit, bump(c, [0, 968 - cy2], .3)); }
          if (hit > .6 && !cd) { bumps++; pen += 60; cd = 40; ev.push({ t: 'bad', x: c.x, y: c.y }); }
          if (k < T) { const tg = targets[k], dx = Math.abs(c.x - tg.x), dy = Math.abs(c.y - tg.y), e = Math.min(Math.abs(norm(c.a - PI / 2)), Math.abs(norm(c.a + PI / 2)));
            aim = dx < 20 && dy < 34 && e < .22 ? 1 : 0;
            if (aim && Math.abs(c.vf) < .5) hold++; else hold = 0;
            if (hold >= 20) { const pf = dx < 7 && dy < 14 && e < .08; if (pf) { perfect++; pen -= 30; } msgTxt = pf ? 'Perfect!' : 'Parked!'; msg = 50; ev.push({ t: pf ? 'good' : 'score', x: tg.x, y: tg.y }); k++; hold = 0; if (k >= T) g.done = true; } }
          g.score = Math.max(0, MS(g.t + pen)); g.stats = { bumps, perfect };
        };
        const PC = ['#29e0ff', '#ffb020', '#8b5cff', '#3dff8b', '#f4f6fb', '#ff8a3d'];
        g.draw = (cx, fx) => { const d = D(), C = d.C;
          d.bg(cx, '#232842', '#181c30', 'rgba(41,224,255,.08)');
          cx.fillStyle = '#2c3150'; cx.fillRect(20, 104, 960, 880);
          for (let r = 0; r < 2; r++) { cx.strokeStyle = 'rgba(244,246,251,.85)'; cx.lineWidth = 6; cx.beginPath();
            for (let i = 0; i <= 8; i++) { const x = X0 + i * SW; cx.moveTo(x, ROW[r].y0); cx.lineTo(x, ROW[r].y1); } cx.stroke();
            cx.fillStyle = 'rgba(244,246,251,.85)'; cx.fillRect(X0, r ? ROW[r].y1 - 3 : ROW[r].y0, 8 * SW, 6); }
          cx.setLineDash([30, 30]); cx.strokeStyle = 'rgba(255,210,63,.5)'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(40, 500); cx.lineTo(960, 500); cx.stroke(); cx.setLineDash([]);
          if (k < T) { const tg = targets[k], pul = .35 + .25 * Math.sin(fx.t * 5);
            d.glow(cx, aim ? C.green : C.lime, 30, () => d.box(cx, tg.x - SW / 2 + 8, tg.y - 77, SW - 16, 154, 12, `rgba(198,255,61,${aim ? .45 : pul * .5})`, aim ? C.green : C.lime, 5));
            d.text(cx, 'P', tg.x, tg.y, 70, 'rgba(10,12,18,.35)', 'center', 900);
            if (hold) d.bar(cx, tg.x - 45, tg.r ? tg.y - 110 : tg.y + 95, 90, 14, hold / 20, C.green); }
          for (const o of parked) car(cx, d, o.x + 25, o.y + 46, o.flip ? PI / 2 : -PI / 2, PC[o.col], 1);
          for (const o of cones) { d.circle(cx, o.x + 4, o.y + 5, 18, 'rgba(0,0,0,.3)'); d.circle(cx, o.x, o.y, 18, '#ff8a3d', 'rgba(0,0,0,.4)', 3); d.circle(cx, o.x, o.y, 10, '#fff'); d.circle(cx, o.x, o.y, 5, '#ff8a3d'); }
          car(cx, d, c.x, c.y, c.a, '#ff2e88', 1);
          d.hud(cx, 'Space ' + Math.min(T, k + 1) + '/' + T, d.clock(g.score), bumps ? bumps + ' bump' + (bumps > 1 ? 's' : '') : '');
          if (msg) d.title(cx, msgTxt, 500, 500, 80, msgTxt === 'Perfect!' ? C.amber : C.green);
          if (cd > 20) d.title(cx, '+1s', c.x, c.y - 70, 50, C.red);
          if (g.t < 150) d.title(cx, 'Hold where you want to park', 500, 600, 44, C.white);
        };
      } else if (vid === 'deliver') {
        const NB = 5, PITCH = 520, RD = 180, BS = PITCH - RD, W = NB * PITCH + RD, END = 60 * 60, IN = 26;
        const blocks = []; for (let i = 0; i < NB; i++) for (let j = 0; j < NB; j++) { const x = RD + i * PITCH, y = RD + j * PITCH; blocks.push({ x: x + IN, y: y + IN, w: BS - 2 * IN, h: BS - 2 * IN, park: rng.chance(.2), col: rng.int(0, 4), i, j }); }
        const spotOf = b => { const s = rng.int(0, 3), cx = b.x + b.w / 2, cy = b.y + b.h / 2, o = b.w / 2 + IN + 62;
          return s === 0 ? { x: cx, y: cy - o, a: 0 } : s === 1 ? { x: cx, y: cy + o, a: 1 } : s === 2 ? { x: cx - o, y: cy, a: 2 } : { x: cx + o, y: cy, a: 3 }; };
        const stops = []; let px = 1130, py = 1130;
        while (stops.length < 50) { let s = null; for (let k = 0; k < 60; k++) { const b = rng.pick(blocks), q = spotOf(b), m = Math.abs(q.x - px) + Math.abs(q.y - py); if (m >= 650 && m <= 1300) { s = q; break; } }
          if (!s) s = spotOf(rng.pick(blocks)); stops.push(s); px = s.x; py = s.y; }
        const c = mkCar(2 * PITCH + RD / 2, 2 * PITCH + RD / 2, -PI / 2); cam.x = c.x; cam.y = c.y;
        const O = { maxV: 10.5, acc: .26, grip: .45, turn: .09, coast: .95, dead: 40, arrive: false, rev: false };
        let si = 0, carrying = false, since = 0, pts = 0, n = 0, bumps = 0, cd = 0, msg = 0, msgTxt = '', bonusSum = 0;
        g.step = inp => {
          g.t++; if (cd) cd--; if (msg) msg--; if (carrying) since++;
          const [wx, wy] = fingerW(inp); drive(c, inp, wx, wy, O);
          let hit = 0;
          for (const b of blocks) { if (Math.abs(b.x + b.w / 2 - c.x) > b.w / 2 + 40 || Math.abs(b.y + b.h / 2 - c.y) > b.h / 2 + 40) continue; const p = pushRect(c.x, c.y, 26, b.x, b.y, b.w, b.h); if (p) hit = Math.max(hit, bump(c, p, .2)); }
          if (c.x < 26) hit = Math.max(hit, bump(c, [26 - c.x, 0], .2)); if (c.x > W - 26) hit = Math.max(hit, bump(c, [W - 26 - c.x, 0], .2));
          if (c.y < 26) hit = Math.max(hit, bump(c, [0, 26 - c.y], .2)); if (c.y > W - 26) hit = Math.max(hit, bump(c, [0, W - 26 - c.y], .2));
          if (hit > 2 && !cd) { bumps++; cd = 30; ev.push({ t: 'hit', x: 500, y: 540 }); }
          const s = stops[si];
          if (P.dist(c.x, c.y, s.x, s.y) < 80) {
            if (!carrying) { carrying = true; since = 0; ev.push({ t: 'pop', x: 500, y: 540 }); msgTxt = 'Got it!'; msg = 40; }
            else { const bonus = Math.max(0, 100 - Math.floor(since / 6)); pts += 100 + bonus; bonusSum += bonus; n++; carrying = false; ev.push({ t: 'good', x: 500, y: 540 }); msgTxt = '+' + (100 + bonus); msg = 50; }
            si++;
          }
          follow(c, .14);
          if (g.t >= END) g.done = true;
          g.score = pts; g.stats = { deliveries: n, bonus: bonusSum, bumps };
        };
        const HC = ['#ff4d5e', '#29e0ff', '#ffb020', '#8b5cff', '#ff2e88'];
        g.draw = (cx, fx) => { const d = D(), C = d.C;
          cx.fillStyle = '#3a3f55'; cx.fillRect(0, 0, 1000, 1000);
          cx.save(); cx.translate(500 - cam.x, 540 - cam.y);
          cx.fillStyle = '#1f6a3a'; cx.fillRect(-600, -600, W + 1200, 600); cx.fillRect(-600, W, W + 1200, 600); cx.fillRect(-600, 0, 600, W); cx.fillRect(W, 0, 600, W);
          cx.setLineDash([34, 34]); cx.strokeStyle = 'rgba(255,210,63,.55)'; cx.lineWidth = 5; cx.beginPath();
          for (let i = 0; i <= NB; i++) { const m = i * PITCH + RD / 2; cx.moveTo(m, 0); cx.lineTo(m, W); cx.moveTo(0, m); cx.lineTo(W, m); } cx.stroke(); cx.setLineDash([]);
          for (const b of blocks) { if (Math.abs(b.x + b.w / 2 - cam.x) > 800 || Math.abs(b.y + b.h / 2 - cam.y) > 800) continue;
            d.box(cx, b.x - IN + 6, b.y - IN + 6, b.w + 2 * IN - 12, b.h + 2 * IN - 12, 22, '#8a93b2');
            if (b.park) { d.box(cx, b.x, b.y, b.w, b.h, 30, '#2aa35a'); d.circle(cx, b.x + b.w / 2, b.y + b.h / 2, 60, '#29b6ff', '#bfefff', 6);
              for (const [ox, oy] of [[.2, .2], [.8, .25], [.25, .8], [.78, .78]]) { d.circle(cx, b.x + b.w * ox + 6, b.y + b.h * oy + 8, 34, 'rgba(0,0,0,.25)'); d.circle(cx, b.x + b.w * ox, b.y + b.h * oy, 34, '#1f8a4c'); d.circle(cx, b.x + b.w * ox - 10, b.y + b.h * oy - 10, 14, 'rgba(255,255,255,.15)'); } }
            else { const col = HC[b.col]; d.box(cx, b.x + 10, b.y + 14, b.w, b.h, 20, 'rgba(0,0,0,.3)');
              const gr = cx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h); gr.addColorStop(0, d.shade(col, .1)); gr.addColorStop(1, d.shade(col, -.4)); d.box(cx, b.x, b.y, b.w, b.h, 20, gr, 'rgba(0,0,0,.4)', 4);
              d.box(cx, b.x + 30, b.y + 30, b.w - 60, b.h - 60, 14, d.shade(col, -.2));
              for (let q = 0; q < 4; q++) d.box(cx, b.x + 50 + (q % 2) * (b.w - 150), b.y + 50 + Math.floor(q / 2) * (b.h - 150), 50, 50, 8, 'rgba(255,240,180,.55)'); } }
          const s = stops[si];
          if (s) { const pul = 1 + .12 * Math.sin(fx.t * 6), col = carrying ? C.lime : C.amber;
            d.glow(cx, col, 40, () => d.circle(cx, s.x, s.y, 70 * pul, carrying ? 'rgba(198,255,61,.3)' : 'rgba(255,176,32,.3)', col, 6));
            d.text(cx, carrying ? '🏠' : '📦', s.x, s.y + 4, 64); }
          car(cx, d, c.x, c.y, c.a, '#f4f6fb', .8);
          if (carrying) { cx.save(); cx.translate(c.x, c.y); cx.rotate(c.a); d.box(cx, -18, -14, 26, 28, 4, '#c98a4a', 'rgba(0,0,0,.4)', 3); cx.restore(); }
          cx.restore();
          if (s) arrowTo(cx, d, cam.x, cam.y, s.x, s.y, carrying ? C.lime : C.amber, '');
          d.hud(cx, g.score.toLocaleString('en-US'), d.timeLeft(END - g.t), (carrying ? 'Deliver! +' + Math.max(0, 100 - Math.floor(since / 6)) : 'Pick up the parcel') );
          d.text(cx, '📦 ' + n, 70, 140, 34, C.white, 'left', 900);
          const ms = 150, sc = ms / W; d.box(cx, 830, 110, 160, 160, 16, 'rgba(10,12,18,.6)');
          for (const b of blocks) d.box(cx, 835 + b.x * sc, 115 + b.y * sc, b.w * sc, b.h * sc, 3, 'rgba(255,255,255,.18)');
          if (s) d.circle(cx, 835 + s.x * sc, 115 + s.y * sc, 6, carrying ? C.lime : C.amber); d.circle(cx, 835 + c.x * sc, 115 + c.y * sc, 5, '#fff');
          if (msg) d.title(cx, msgTxt, 500, 380, 64, msgTxt === 'Got it!' ? C.amber : C.lime);
          if (g.t < 150) d.title(cx, 'Hold where you want to drive', 500, 300, 46, C.white);
        };
      } else {   /* rally */
        const WD = 3200, NG = 16, gates = [];
        let px = 1600, py = 2900, h = -PI / 2;
        for (let i = 0; i < NG; i++) { let ok = null;
          for (let k = 0; k < 80 && !ok; k++) { const turn = k < 60 ? rng.range(-1.35, 1.35) : rng.range(-PI, PI), nh = h + turn, dd = rng.int(600, 880), nx = px + dd * P.cos(nh), ny = py + dd * P.sin(nh);
            if (nx < 320 || nx > WD - 320 || ny < 320 || ny > WD - 320) continue;
            if (gates.some(q => P.dist(q.x, q.y, nx, ny) < 480) || (i > 0 && P.dist(1600, 2900, nx, ny) < 400)) continue;
            ok = { x: nx, y: ny, a: nh }; }
          if (!ok) { const nh = P.atan2(1600 - py, 1600 - px); ok = { x: px + 600 * P.cos(nh), y: py + 600 * P.sin(nh), a: nh }; }
          gates.push(ok); px = ok.x; py = ok.y; h = ok.a; }
        const segs = [[1600, 2900, gates[0].x, gates[0].y]]; for (let i = 1; i < NG; i++) segs.push([gates[i - 1].x, gates[i - 1].y, gates[i].x, gates[i].y]);
        const segDist = (x, y) => { let m = 1e9; for (const s of segs) { const dx = s[2] - s[0], dy = s[3] - s[1], u = clamp(((x - s[0]) * dx + (y - s[1]) * dy) / (dx * dx + dy * dy), 0, 1); m = Math.min(m, P.dist(x, y, s[0] + dx * u, s[1] + dy * u)); } return m; };
        const rocks = [], muds = [];
        for (let k = 0; k < 400 && rocks.length < 55; k++) { const x = rng.int(80, WD - 80), y = rng.int(80, WD - 80), r = rng.int(26, 46); if (segDist(x, y) > 150 + r && gates.every(q => P.dist(q.x, q.y, x, y) > 200) && P.dist(x, y, 1600, 2900) > 200) rocks.push({ x, y, r }); }
        for (let k = 0; k < 300 && muds.length < 16; k++) { const x = rng.int(150, WD - 150), y = rng.int(150, WD - 150), r = rng.int(70, 120); if (segDist(x, y) > 70 + r * .5 && P.dist(x, y, 1600, 2900) > 250) muds.push({ x, y, r }); }
        const c = mkCar(1600, 2900, -PI / 2); cam.x = c.x; cam.y = c.y;
        const O = { maxV: 12.5, acc: .25, grip: .075, turn: .072, coast: .985, dead: 40, arrive: false, rev: false };
        let gi = 0, bumps = 0, cd = 0, inMud = false, mudT = 0, flash = 0;
        g.step = inp => {
          g.t++; if (cd) cd--; if (flash) flash--;
          inMud = false; for (const m of muds) if (P.dist(c.x, c.y, m.x, m.y) < m.r) { inMud = true; break; }
          c.slow = inMud ? .42 : 1; if (inMud) mudT++;
          const [wx, wy] = fingerW(inp); drive(c, inp, wx, wy, O);
          let hit = 0;
          for (const r of rocks) { if (Math.abs(r.x - c.x) > 90 || Math.abs(r.y - c.y) > 90) continue; const p = pushCircle(c.x, c.y, 26, r.x, r.y, r.r); if (p) hit = Math.max(hit, bump(c, p, .3)); }
          if (c.x < 40) hit = Math.max(hit, bump(c, [40 - c.x, 0], .3)); if (c.x > WD - 40) hit = Math.max(hit, bump(c, [WD - 40 - c.x, 0], .3));
          if (c.y < 40) hit = Math.max(hit, bump(c, [0, 40 - c.y], .3)); if (c.y > WD - 40) hit = Math.max(hit, bump(c, [0, WD - 40 - c.y], .3));
          if (hit > 2 && !cd) { bumps++; cd = 30; ev.push({ t: 'crash', x: 500, y: 540 }); }
          const q = gates[gi]; if (P.dist(c.x, c.y, q.x, q.y) < 105) { gi++; flash = 30; ev.push({ t: gi >= NG ? 'good' : 'tick', x: 500, y: 540 }); if (gi >= NG) g.done = true; }
          follow(c, .14);
          g.score = MS(g.t); g.stats = { bumps, mud: MS(mudT) };
        };
        const skids = []; let lastSk = -1;
        g.draw = (cx, fx) => { const d = D(), C = d.C;
          if (g.t !== lastSk) { lastSk = g.t; if (Math.abs(c.vl) > 2.2) { const ca = Math.cos(c.a), sa = Math.sin(c.a); skids.push([c.x - ca * 26 - sa * 14, c.y - sa * 26 + ca * 14, c.x - ca * 26 + sa * 14, c.y - sa * 26 - ca * 14, g.t]); if (skids.length > 400) skids.shift(); } }
          cx.fillStyle = '#b07a4a'; cx.fillRect(0, 0, 1000, 1000);
          cx.save(); cx.translate(500 - cam.x, 540 - cam.y);
          const gx0 = Math.floor((cam.x - 600) / 200) * 200, gy0 = Math.floor((cam.y - 640) / 200) * 200;
          for (let x = gx0; x < cam.x + 600; x += 200) for (let y = gy0; y < cam.y + 600; y += 200) { const hsh = ((x * 73856093) ^ (y * 19349663)) >>> 0; cx.fillStyle = hsh % 3 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; cx.beginPath(); cx.ellipse(x + hsh % 120, y + (hsh >> 8) % 120, 40 + hsh % 50, 22 + hsh % 20, (hsh % 7) * .5, 0, 7); cx.fill(); }
          cx.strokeStyle = '#6b4128'; cx.lineWidth = 24; cx.strokeRect(-12, -12, WD + 24, WD + 24); cx.strokeStyle = '#ffd23f'; cx.lineWidth = 6; cx.setLineDash([30, 30]); cx.strokeRect(-12, -12, WD + 24, WD + 24); cx.setLineDash([]);
          for (const m of muds) { if (Math.abs(m.x - cam.x) > 700 || Math.abs(m.y - cam.y) > 700) continue; cx.fillStyle = '#5a3a22'; cx.beginPath(); cx.ellipse(m.x, m.y, m.r, m.r * .8, 0, 0, 7); cx.fill(); cx.fillStyle = 'rgba(255,255,255,.08)'; cx.beginPath(); cx.ellipse(m.x - m.r * .3, m.y - m.r * .25, m.r * .3, m.r * .15, 0, 0, 7); cx.fill(); }
          cx.strokeStyle = 'rgba(60,35,20,.35)'; cx.lineWidth = 7; cx.lineCap = 'round'; cx.beginPath(); for (const s of skids) { cx.moveTo(s[0], s[1]); cx.lineTo(s[0] + .01, s[1] + .01); cx.moveTo(s[2], s[3]); cx.lineTo(s[2] + .01, s[3] + .01); } cx.stroke();
          for (const r of rocks) { if (Math.abs(r.x - cam.x) > 700 || Math.abs(r.y - cam.y) > 700) continue; d.circle(cx, r.x + 6, r.y + 8, r.r, 'rgba(0,0,0,.3)'); d.orb(cx, r.x, r.y, r.r, '#8a8fa8'); }
          gates.forEach((q, i) => { if (i < gi - 1 || Math.abs(q.x - cam.x) > 800 || Math.abs(q.y - cam.y) > 800) return; const nx = -Math.sin(q.a), ny = Math.cos(q.a), cur = i === gi, done = i < gi, col = done ? '#8a93b2' : cur ? C.lime : C.pink;
            if (cur) d.glow(cx, C.lime, 30, () => { cx.strokeStyle = `rgba(198,255,61,${.5 + .3 * Math.sin(fx.t * 6)})`; cx.lineWidth = 10; cx.setLineDash([20, 16]); cx.beginPath(); cx.moveTo(q.x - nx * 105, q.y - ny * 105); cx.lineTo(q.x + nx * 105, q.y + ny * 105); cx.stroke(); cx.setLineDash([]); });
            for (const sgn of [-1, 1]) { d.circle(cx, q.x + nx * 112 * sgn + 5, q.y + ny * 112 * sgn + 6, 16, 'rgba(0,0,0,.3)'); d.orb(cx, q.x + nx * 112 * sgn, q.y + ny * 112 * sgn, 16, col); }
            d.title(cx, String(i + 1), q.x, q.y, cur ? 60 : 44, col); });
          car(cx, d, c.x, c.y, c.a, '#29e0ff', .8);
          cx.restore();
          if (gi < NG) arrowTo(cx, d, cam.x, cam.y, gates[gi].x, gates[gi].y, C.lime, String(gi + 1));
          d.hud(cx, 'Gate ' + Math.min(NG, gi + 1) + '/' + NG, d.clock(g.score), inMud ? 'Mud!' : '');
          const ms = 150, sc = ms / WD; d.box(cx, 830, 110, 160, 160, 16, 'rgba(10,12,18,.6)');
          gates.forEach((q, i) => { if (i >= gi) d.circle(cx, 835 + q.x * sc, 115 + q.y * sc, i === gi ? 6 : 3.5, i === gi ? C.lime : C.pink); }); d.circle(cx, 835 + c.x * sc, 115 + c.y * sc, 5, '#fff');
          if (g.t < 150) d.title(cx, 'Hold where you want to drive', 500, 300, 46, C.white);
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
