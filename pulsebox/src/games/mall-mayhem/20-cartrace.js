// CART KART RALLY (market): everyone drives a shopping cart round a looping supermarket track.
// Each machine drives its own cart (the engine's walking is switched off with ctrlMul = 0 and the cart physics run in tick()).
// The host checks checkpoints in order (no shortcuts), counts laps and gives points.
{
  // the track's centre line: a closed loop of straight segments, starting at the start/finish line
  const CR_PTS = [[14, 5], [28, 5], [28, 24], [20, 24], [20, 13], [12, 13], [12, 24], [5, 24], [5, 5]];
  const CR_N = CR_PTS.length, CR_HW = 2.25, CR_LAPS = 3, CR_FIN = [40, 30, 24, 19, 15, 12, 10, 8];
  const CR_SEG = [];
  let CR_LEN = 0;
  for (let i = 0; i < CR_N; i++) {
    const a = CR_PTS[i], b = CR_PTS[(i + 1) % CR_N], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    CR_SEG.push({ ax: a[0], ay: a[1], dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, l, s0: CR_LEN });
    CR_LEN += l;
  }
  const crP = { s: 0, seg: 0, d: 0, x: 0, y: 0 };
  // nearest point of the centre line
  function crProj(x, y) {
    let bd = 1e9;
    for (let i = 0; i < CR_N; i++) {
      const g = CR_SEG[i], t = clamp((x - g.ax) * g.dx + (y - g.ay) * g.dy, 0, g.l), px = g.ax + g.dx * t, py = g.ay + g.dy * t, d = Math.hypot(x - px, y - py);
      if (d < bd - 1e-6) { bd = d; crP.s = g.s0 + t; crP.seg = i; crP.d = d; crP.x = px; crP.y = py; }
    }
    return crP;
  }
  const crQ = [0, 0, 0, 0];
  // the centre-line point (and its direction) at arc length s
  function crPoint(s) {
    s = ((s % CR_LEN) + CR_LEN) % CR_LEN;
    for (let i = CR_N - 1; i >= 0; i--) { const g = CR_SEG[i]; if (s >= g.s0) { const t = s - g.s0; crQ[0] = g.ax + g.dx * t; crQ[1] = g.ay + g.dy * t; crQ[2] = g.dx; crQ[3] = g.dy; return crQ; } }
    return crQ;
  }
  const crCol = p => G.match && G.match.teams && p.team >= 0 ? TEAM_COLS[p.team] : p.col;
  // race progress for the live position (laps, checkpoint, distance)
  function crProg(G, p) {
    const st = G.s.pr && G.s.pr[p.id]; if (!st) return 0;
    if (st.f) return 1e6 - st.f;
    const pr = crProj(p.x, p.y);
    let s = pr.s; if (pr.seg !== st.k && pr.seg !== (st.k + 1) % CR_N) s = CR_SEG[st.k].s0;
    if (st.k === CR_N - 1 && pr.seg === 0) s += CR_LEN;
    return st.l * CR_LEN + s;
  }
  // a cart drawn around a player: the faces toward the camera hide the legs, the far ones are left open
  const crC = [];
  function crDrawCart(c, p) {
    const col = crCol(p), h = p.face, ca = Math.cos(h), sa = Math.sin(h), z = p.z;
    const P = (u, v, zz, i) => { const x = p.x + ca * u - sa * v, y = p.y + sa * u + ca * v; crC[i] = isoX(x, y); crC[i + 1] = isoY(x, y, z + zz); };
    // wheels
    c.fillStyle = '#2b2640';
    for (let k = 0; k < 4; k++) { P(k & 1 ? .4 : -.4, k & 2 ? .3 : -.3, .07, 0); c.beginPath(); c.arc(crC[0], crC[1], 3, 0, TAU); c.fill(); }
    // basket corners: bottom (0..3) and rim (4..7)
    const U = [.5, .5, -.5, -.5], Vv = [-.34, .34, .34, -.34];
    for (let k = 0; k < 4; k++) { P(U[k] * .86, Vv[k] * .86, .2, k * 2); P(U[k] * 1.06, Vv[k] * 1.06, .82, 8 + k * 2); }
    // sides: front (+u), right (+v), back (-u), left (-v); a side is visible when its normal points at the camera (+x +y)
    const nrm = [[ca, sa], [-sa, ca], [-ca, -sa], [sa, -ca]], sides = [[0, 1], [1, 2], [2, 3], [3, 0]];
    for (let k = 0; k < 4; k++) {
      if (nrm[k][0] + nrm[k][1] <= 0) continue;
      const [a, b] = sides[k];
      c.fillStyle = rgba(col, .78); c.beginPath(); c.moveTo(crC[a * 2], crC[a * 2 + 1]); c.lineTo(crC[b * 2], crC[b * 2 + 1]); c.lineTo(crC[8 + b * 2], crC[9 + b * 2]); c.lineTo(crC[8 + a * 2], crC[9 + a * 2]); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1;
      c.beginPath(); for (let t = 1; t < 4; t++) { const f = t / 4; c.moveTo(lerp(crC[a * 2], crC[b * 2], f), lerp(crC[a * 2 + 1], crC[b * 2 + 1], f)); c.lineTo(lerp(crC[8 + a * 2], crC[8 + b * 2], f), lerp(crC[9 + a * 2], crC[9 + b * 2], f)); } c.stroke();
    }
    // rim
    c.strokeStyle = shade(col, -.35); c.lineWidth = 2.2; c.beginPath();
    for (let k = 0; k < 4; k++) c[k ? 'lineTo' : 'moveTo'](crC[8 + k * 2], crC[9 + k * 2]); c.closePath(); c.stroke();
    // push handle at the back
    P(-.68, -.38, 1.05, 0); P(-.68, .38, 1.05, 2); P(-.53, -.36, .82, 4); P(-.53, .36, .82, 6);
    c.strokeStyle = '#4a4f6e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(crC[0], crC[1]); c.lineTo(crC[4], crC[5]); c.moveTo(crC[2], crC[3]); c.lineTo(crC[6], crC[7]); c.stroke();
    c.strokeStyle = PAL.yellow; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(crC[0], crC[1]); c.lineTo(crC[2], crC[3]); c.stroke();
    // exhaust glow while boosting
    if (p._boost > 0 || p._turbo) { P(-.75, 0, .5, 0); c.fillStyle = p._boost > 0 ? 'rgba(255,210,63,.9)' : 'rgba(120,220,255,.8)'; c.beginPath(); c.arc(crC[0], crC[1], 4 + Math.random() * 3, 0, TAU); c.fill(); }
  }
  // one frame of cart driving for a cart this machine controls (own player, or a bot on the host)
  function crDrive(G, p, dt) {
    p.ctrlMul = 0; p.noJump = true;
    if (p._ch == null) p._ch = 0;
    if (G.s.freeze || p.out) { p.vx = p.vy = 0; p.face = p._ch; return; }
    const L = G.level, inp = p.input, m = Math.hypot(inp.mx, inp.my), sk = p.bot ? p.bot_.skill : 1;
    p._spin = Math.max(0, (p._spin || 0) - dt); p._boost = Math.max(0, (p._boost || 0) - dt);
    // floor things: spilled soda spins you out, arrows give a boost
    if (p.onGround && p._spin <= 0) for (const s of L.crSpill) if (dist(p.x, p.y, s[0], s[1]) < s[2] + .15) {
      p._spin = .9; setPose(p, 'flail', 1); setMood(p, 'dizzy', 1.4);
      if (p.local) { sfx('splash'); sfx('wobble'); shake(.25); }
      burst(p.x, p.y, .1, 8, { col: s[3], speed: 3, up: 3, life: .5, size: 3 });
    }
    if (p.onGround) for (const b of L.crPad) if (Math.abs(p.x - b[0]) < .85 && Math.abs(p.y - b[1]) < .85) {
      if (p._boost < .5 && p.local) { sfx('whoosh'); sfx('go', { gap: .2 }); }
      p._boost = .95;
    }
    const h = p._ch, ca = Math.cos(h), sa = Math.sin(h);
    let f = p.vx * ca + p.vy * sa, l = -p.vx * sa + p.vy * ca;
    const sp0 = Math.hypot(p.vx, p.vy);
    p._turbo = inp.sprint && p.stamina > .05 && m > .1 && p._spin <= 0;
    let max = 8.3 * (p.bot ? .84 + .16 * sk : 1) * (p._turbo ? 1.3 : 1);
    if (p._boost > 0) max = 13;
    if (p._spin > 0) { p._ch += dt * 11 * Math.min(1, p._spin); f = damp(f, 0, 1.2, dt); }
    else if (m > .1 && p.stun <= 0) {
      const diff = ang(Math.atan2(inp.my, inp.mx) - h), turn = 3.4 * (p._turbo ? .85 : 1);
      p._ch += clamp(diff, -turn * dt, turn * dt);
      const tf = max * clamp(Math.cos(diff) * 1.35, -.35, 1) * Math.min(1, m * 1.2);
      f = f < tf ? Math.min(tf, f + (p._boost > 0 ? 30 : 9.5) * dt) : damp(f, tf, 2.6, dt);
    } else f = damp(f, 0, 1.4, dt);
    l = damp(l, 0, p._spin > 0 ? .6 : !p.onGround ? .4 : G.slip ? 1.6 : 7, dt);
    const h2 = p._ch, c2 = Math.cos(h2), s2 = Math.sin(h2);
    p.vx = f * c2 - l * s2; p.vy = f * s2 + l * c2;
    p.face = h2;
    // bumping into other carts: each machine pushes its own cart away (the other side does the same)
    for (const q of G.players) {
      if (q === p || q.out || Math.abs(q.z - p.z) > 1) continue;
      const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy);
      if (d > .95 || d < 1e-4) continue;
      const nx = dx / d, ny = dy / d, cl = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      p.x += nx * (.95 - d) * .5; p.y += ny * (.95 - d) * .5;
      if (cl > 0) {
        p.vx += nx * (cl * .75 + 1.5); p.vy += ny * (cl * .75 + 1.5);
        if (cl > 4 && (!p._bumpT || G.t - p._bumpT > .4)) { p._bumpT = G.t; sparks((p.x + q.x) / 2, (p.y + q.y) / 2, .6, 8, '#fff'); if (p.local) { sfx('crash', { v: .6 }); shake(.25); setMood(p, 'angry', .8); } else if (!q.local) sfxAt('bonk', p.x, p.y, { v: .4 }); }
      }
    }
    // slamming into a shelf
    const sp1 = Math.hypot(p.vx, p.vy);
    if (p._lastSp - sp1 > 4.5 && p.local) { sfx('bonk'); shake(.2); sparks(p.x + Math.cos(h2) * .6, p.y + Math.sin(h2) * .6, .5, 6); }
    p._lastSp = sp0;
    if ((p._boost > 0 || p._turbo) && Math.random() < .6) burst(p.x - c2 * .8, p.y - s2 * .8, .3, 1, { type: 'smoke', col: p._boost > 0 ? ['#ffd23f', '#ff9a2e'] : '#bfefff', speed: .5, up: .6, life: .4, size: 4, g: -.1 });
  }
  defMG({
    id: 'cartrace', name: 'Cart Kart Rally', store: 'market',
    blurb: 'Three laps round the supermarket in a shopping cart. Mind the spills!',
    how: 'Steer with the stick or WASD · SHIFT turbo · arrows boost · finish first',
    dur: 80, teams: true, shove: false, noJump: true, events: ['slippery', 'balls'], size: [33, 29], bg: ['#1f4f5c', '#2d7f7a'], actLabel: 'HONK', scoreLabel: 'race points',
    build(L, r) {
      const W = L.w, H = L.h, on = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (crProj(x + .5, y + .5).d <= CR_HW) on[x + y * W] = 1;
      L.fill(0, 0, W, H, 'marble');
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on[x + y * W]) L.fill(x, y, 1, 1, 'tile');
      // shelves line every edge of the track (merged into runs along x)
      const wall = (x, y) => { if (on[x + y * W]) return 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < W && b < H && on[a + b * W]) return 1; } return 0; };
      const goods = [['#ff5fa2', '#ffd23f', '#3fe0b0'], ['#3d8bff', '#ffffff', '#ff9a2e'], ['#5ccf4f', '#ffd23f', '#a46cff'], ['#ff9a2e', '#fff1d6', '#3d8bff']];
      const fridge = ['#e8f4ff', '#d4ecff'];
      for (let y = 0; y < H; y++) {
        let x = 0;
        while (x < W) {
          if (!wall(x, y)) { x++; continue; }
          let e = x; while (e < W && wall(e, y)) e++;
          const k = r.int(5);
          if (k === 4) L.box({ x, y, w: e - x, d: 1, h: .75, kind: 'fridge', col: r.pick(fridge) });
          else L.box({ x, y, w: e - x, d: 1, h: .8, kind: 'shelf', col: r.pick(['#c96b3c', '#8a5cff', '#22b8c8', '#e07a5f']), goods: r.pick(goods) });
          x = e;
        }
      }
      // decorations in the infield: stacks of crates and a sign
      L.box({ x: 15, y: 9.2, w: 3, d: 1, h: 1.1, kind: 'sign', col: PAL.pink, text: 'FRESH!', noShadow: 1 });
      L.box({ x: 24, y: 9, w: 1, d: 1, h: .7, kind: 'crate' }); L.box({ x: 24, y: 10, w: 1, d: 1, h: .7, kind: 'crate' }); L.box({ x: 23, y: 10, w: 1, d: 1, h: 1.2, kind: 'plant' });
      L.box({ x: 8, y: 16, w: 1, d: 1, h: .7, kind: 'crate' }); L.box({ x: 8, y: 18, w: 1, d: 1, h: 1.2, kind: 'plant' });
      L.box({ x: 15.5, y: 19, w: 1, d: 1, h: 1.2, kind: 'plant' });
      // boost arrows and soda spills along the line (seeded, the same everywhere)
      L.crPad = []; L.crSpill = [];
      const padS = [8, 33, 52, 67, 86, 100], spillS = [20, 40, 60, 75, 93];
      for (const s of padS) { const q = crPoint(s + r.range(-2, 2)), o = r.range(-1.2, 1.2); L.crPad.push([q[0] - q[3] * o, q[1] + q[2] * o, Math.atan2(q[3], q[2])]); }
      const sodas = ['#8a4b2a', '#7ad94e', '#ff9a2e', '#c35fd6'];
      for (const s of spillS) { const q = crPoint(s + r.range(-2, 2)), o = r.pick([-1.1, 0, 1.1]); L.crSpill.push([q[0] - q[3] * o, q[1] + q[2] * o, r.range(.55, .75), r.pick(sodas)]); }
      // starting grid behind the line, two by two
      for (let i = 0; i < 8; i++) L.spawns.push([12.6 - (i >> 1) * 1.5, i & 1 ? 6.1 : 3.9]);
      L.lights.push([16, 9.5, 1, 4]);
    },
    init(G) {
      G.s.pr = {}; G.s.fin = 0; G.s.cdn = 0;
      for (const p of G.players) { G.s.pr[p.id] = { k: CR_N - 1, l: -1, f: 0 }; p.ctrlMul = 0; p.noJump = true; p._ch = 0; p.face = 0; p._spin = 0; p._boost = 0; p._lastSp = 0; p.bot_.lane = (R() - .5) * 2.2; }
    },
    update(G, dt) {
      const s = G.s;
      for (const p of G.players) {
        const st = s.pr[p.id]; if (!st || st.f || p.out) continue;
        const pr = crProj(p.x, p.y), nx = (st.k + 1) % CR_N;
        if (pr.seg !== nx) continue;
        st.k = nx; G.netDirty = true;
        if (nx !== 0) { addScore(p, 2, false); continue; }
        st.l++;
        if (st.l <= 0) continue;
        if (st.l >= CR_LAPS) {
          st.f = ++s.fin; addScore(p, 10 + CR_FIN[st.f - 1], st.f === 1 ? 'WINNER!' : 'FINISH');
          setMood(p, 'cheer', 3); setPose(p, 'cheer', 2.5); confetti(p.x, p.y, 1.2, 40);
          if (p.local) sfx('win'); else sfxAt('fanfare', p.x, p.y);
          if (st.f === 1 && s.time > 15) { s.time = 15; s.cdn = 1; }
        } else { addScore(p, 10, st.l === CR_LAPS - 1 ? 'FINAL LAP!' : 'LAP'); if (p.local) sfx('ding'); }
      }
      if (G.players.every(p => p.out || (s.pr[p.id] && s.pr[p.id].f))) s.done = true;
    },
    tick(G, dt) {
      for (const p of G.players) {
        if (p.local || (p.bot && G.host)) crDrive(G, p, dt);
        // E honks the cart's horn (just for fun, and to warn the cart in front)
        if (p.local && p.input.actP && G.s.phase === 'play') { sfx('horn'); pop(p.x, p.y, 2.2, 'HONK!', '#fff', 14); setMood(p, 'grin', .8); }
        // no walking legs in a cart: hands on the rim instead
        p.anim.walk = 0; p.anim.phase = 0;
        if (!p.anim.pose || p.anim.pose === 'walk' || p.anim.pose === 'push') { p.anim.pose = 'push'; p.anim.poseT = .05; }
      }
      // finish banner when the first cart is home
      if (G.s.cdn && !G._crCdn) { G._crCdn = 1; banner('FIRST CART HOME!', '15 seconds left for everyone else', '#ffd23f'); }
      if (!G.s.cdn) G._crCdn = 0;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill, pr = crProj(p.x, p.y), sp = Math.hypot(p.vx, p.vy);
      const look = 2.6 + sp * .32;
      let lane = B.lane;
      // steer round soda spills a little ahead
      for (const s of G.level.crSpill) {
        const ps = crProj(s[0], s[1]); let ds = ps.s - pr.s; if (ds < 0) ds += CR_LEN;
        if (ds > 0 && ds < 7 && R() < .6 + sk * .4) {
          const q = crPoint(ps.s), off = (s[0] - q[0]) * -q[3] + (s[1] - q[1]) * q[2];
          if (Math.abs(off - lane) < 1.1) lane = off > 0 ? off - 1.5 : off + 1.5;
        }
      }
      lane = clamp(lane, -1.4, 1.4);
      crProj(p.x, p.y);
      const q = crPoint(crP.s + look), tx = q[0] - q[3] * lane, ty = q[1] + q[2] * lane;
      let mx = tx - p.x, my = ty - p.y; const d = Math.hypot(mx, my) || 1; mx /= d; my /= d;
      const w = Math.sin(G.t * 2.3 + p.id) * (1 - sk) * .35, cw = Math.cos(w), sw = Math.sin(w);
      // turbo on the straights
      const g = CR_SEG[crP.seg], left = g.s0 + g.l - crP.s;
      const sprint = left > 7 && Math.abs(ang(Math.atan2(my, mx) - p.face)) < .3 && p.stamina > .35 && R() < .4 + sk * .6;
      // a nudge onto a free lane now and then
      if (R() < dt * .3) B.lane = clamp(B.lane + (R() - .5) * 1.4, -1.3, 1.3);
      return { mx: mx * cw - my * sw, my: mx * sw + my * cw, sprint, jump: false, act: false };
    },
    onFall(G, p) {
      const st = G.s.pr[p.id], g = CR_SEG[st ? st.k : 0];
      const q = crPoint(g.s0 + Math.min(2, g.l / 2));
      setPos(p, q[0], q[1], 1.5); p._ch = Math.atan2(q[3], q[2]);
    },
    drawFloor(G, c) {
      const L = G.level;
      // start / finish line: a checker strip across the track
      for (let j = 0; j < 9; j++) for (let i = 0; i < 2; i++) { c.fillStyle = (i + j) % 2 ? '#1e1740' : '#ffffff'; c.beginPath(); pQuad(c, 14 + i * .35, 2.75 + j * .5, .01, .35, .5); c.fill(); }
      // boost arrows
      const ph = (G.t * 2.5) % 1;
      for (const b of L.crPad) {
        c.save(); c.translate(isoX(b[0], b[1]), isoY(b[0], b[1], .01)); c.transform(1, .5, -1, .5, 0, 0);
        c.rotate(b[2]);
        c.fillStyle = 'rgba(255,154,46,.55)'; rrect(c, -20, -20, 40, 40, 6); c.fill();
        for (let k = 0; k < 3; k++) { const o = -14 + ((k / 3 + ph) % 1) * 28; c.fillStyle = k === 0 ? '#fff6a0' : '#ffd23f'; c.beginPath(); c.moveTo(o + 8, 0); c.lineTo(o - 4, -12); c.lineTo(o - 9, -12); c.lineTo(o + 3, 0); c.lineTo(o - 9, 12); c.lineTo(o - 4, 12); c.closePath(); c.fill(); }
        c.restore();
      }
      // soda spills
      for (const s of L.crSpill) {
        c.fillStyle = rgba(s[3], .85); ellipse(c, s[0], s[1], .01, s[2], s[2] * .8); c.fill();
        c.fillStyle = rgba(s[3], .7); ellipse(c, s[0] + s[2] * .7, s[1] - s[2] * .3, .01, s[2] * .35, s[2] * .3); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)'; ellipse(c, s[0] - s[2] * .25, s[1] - s[2] * .2, .01, s[2] * .3, s[2] * .12); c.fill();
      }
      // painted arrows at the corners so you always know the way
      c.fillStyle = 'rgba(30,23,64,.16)';
      for (let i = 1; i < CR_N; i++) {
        const g = CR_SEG[i], x = g.ax + g.dx * 3, y = g.ay + g.dy * 3;
        c.beginPath(); const a = [[1, 0], [-.6, -.7], [-.25, 0], [-.6, .7]];
        a.forEach(([u, v], k) => { const px = x + g.dx * u - g.dy * v, py = y + g.dy * u + g.dx * v; c[k ? 'lineTo' : 'moveTo'](isoX(px, py), isoY(px, py, .01)); }); c.closePath(); c.fill();
      }
    },
    drawPlayer(G, c, p) { crDrawCart(c, p); },
    hud(G, c) {
      const me = G.me; if (!me || G.s.phase !== 'play' && G.s.phase !== 'count') return;
      const st = G.s.pr && G.s.pr[me.id]; if (!st) return;
      // your place
      const prog = G.players.map(p => [crProg(G, p), p]).sort((a, b) => b[0] - a[0]);
      const place = prog.findIndex(a => a[1] === me) + 1, ord = ['st', 'nd', 'rd'][place - 1] || 'th';
      const x = 18, y = V.H - 118;
      c.fillStyle = 'rgba(30,23,64,.72)'; rrect(c, x, y, 150, 92, 14); c.fill();
      c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff';
      c.font = "900 40px 'Lilita One', sans-serif"; c.fillText(st.f ? st.f : place, x + 12, y + 46);
      const w0 = c.measureText(String(st.f || place)).width;
      c.font = "900 18px 'Lilita One', sans-serif"; c.fillText(ord + (st.f ? ' DONE' : ''), x + 14 + w0, y + 30);
      c.font = "800 15px 'Baloo 2', sans-serif"; c.fillStyle = '#ffd23f';
      c.fillText(st.f ? 'FINISHED!' : `LAP ${clamp(st.l + 1, 1, CR_LAPS)} / ${CR_LAPS}`, x + 14, y + 66);
      // turbo meter
      c.fillStyle = 'rgba(255,255,255,.2)'; rrect(c, x + 14, y + 74, 122, 8, 4); c.fill();
      c.fillStyle = me.stamina > .3 ? '#7de3ff' : '#ff9a2e'; rrect(c, x + 14, y + 74, Math.max(8, 122 * me.stamina), 8, 4); c.fill();
      // wrong way warning
      const pr = crProj(me.x, me.y), g = CR_SEG[pr.seg], sp = Math.hypot(me.vx, me.vy);
      if (!st.f && sp > 2 && (me.vx * g.dx + me.vy * g.dy) / sp < -.6 && (G.t % .6) < .4) {
        c.textAlign = 'center'; c.font = "900 34px 'Lilita One', sans-serif"; c.lineWidth = 6; c.strokeStyle = PAL.ink; c.strokeText('WRONG WAY!', V.W / 2, V.H * .32); c.fillStyle = '#ff9a2e'; c.fillText('WRONG WAY!', V.W / 2, V.H * .32);
      }
    },
    prompt() { return ''; }
  });
}
