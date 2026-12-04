// SURGE STATION (electronics): survive on moving gadgets over the void. A subwoofer that drops the bass, a carousel of TVs
// that lose power, conveyor belts that flip direction and laptop lifts that dive. Grab batteries; three falls and you're out.
// Every platform's position is a pure function of mgTime(), so each machine moves them itself. Batteries ride on platforms.
{
  const MP_C = 14, MP_LIVES = 3;
  // a platform group: split into pieces of at most 1.2 so players on it draw in the right order
  function mpGroup(L, o) {
    const g = Object.assign({ pieces: [], x: 0, y: 0, z: 0, ghost: 0, warn: 0, dir: 1 }, o);
    const nx = Math.ceil(g.w / 1.2 - 1e-6), ny = Math.ceil(g.d / 1.2 - 1e-6), pw = g.w / nx, pd = g.d / ny;
    g.nx = nx; g.ny = ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const b = L.dynBox({ x: i * pw, y: j * pd, w: pw, d: pd, h: g.h, kind: 'mpx', g: L.mpG.length, ox: i * pw, oy: j * pd, fc: 1 | (j === ny - 1 ? 2 : 0) | (i === nx - 1 ? 4 : 0) });
      g.pieces.push(b);
    }
    L.mpG.push(g); return g;
  }
  // where every group is at time T (the same on every machine)
  function mpPlace(g, T) {
    const t = g.t, i = g.i | 0;
    let x, y, z = 0, ghost = 0, warn = 0, dir = 1;
    if (t === 'hub') { x = MP_C - 1.5; y = MP_C - 1.5; const ph = T < 8 ? -1 : (T - 8) % 7; warn = ph >= 5.3 ? 1 : 0; }
    else if (t === 'tv') {
      const a = i * Math.PI / 2 + Math.PI / 4 + T * .3; x = MP_C + Math.cos(a) * 5.2 - g.w / 2; y = MP_C + Math.sin(a) * 5.2 - g.d / 2; z = .1;
      const q = T - 12 - i * 7.5, m = q % 30; if (q >= 0) { warn = m < 1.6 ? 1 : 0; ghost = m >= 1.6 && m < 4.5 ? 1 : 0; }
    } else if (t === 'belt') {
      const a = i * Math.PI / 2 - Math.PI / 2; x = MP_C + Math.cos(a) * 9 - g.w / 2; y = MP_C + Math.sin(a) * 9 - g.d / 2;
      dir = Math.floor((T + i * 2.5) / 6) % 2 ? 1 : -1;
    } else {
      const a = i * Math.PI / 2 + Math.PI / 4; x = MP_C + Math.cos(a) * 9.3 - g.w / 2; y = MP_C + Math.sin(a) * 9.3 - g.d / 2;
      z = Math.sin(T * 1.1 + i) * .4 - .2;
      const q = T - 14 - i * 9, m = q % 36;
      if (q >= 0) { warn = m < 2 ? 1 : 0; if (m >= 2 && m < 7) z = -.2 - Math.sin((m - 2) / 5 * Math.PI) * 9; }
    }
    g.ghost = ghost; g.warn = warn; g.dir = dir;
    for (const b of g.pieces) { const nx = x + b.ox, ny = y + b.oy; b.dx = nx - b.x; b.dy = ny - b.y; b.x = nx; b.y = ny; b.z = z; b.ghost = ghost; }
    g.x = x; g.y = y; g.z = z;
  }
  const mpTop = g => g.z + g.h;
  // drawing: each piece paints its share of the gadget
  BOXDRAW.mpx = (c, s, b) => {
    const g = G.level.mpG[b.g]; if (!g) return;
    s.faces = b.fc;
    const t = b.z + b.h, T = G.t;
    if (g.t === 'tv') {
      const on = !g.ghost, fl = g.warn && (T * 14 | 0) % 2;
      isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, '#2b2640', s.faces, '#1b1530');
      c.fillStyle = !on ? 'rgba(60,60,80,.5)' : fl ? '#e8e8ff' : `hsl(${(T * 40 + b.g * 70) % 360 | 0},75%,${55 + Math.sin(T * 3 + b.g) * 8 | 0}%)`;
      c.beginPath(); pQuad(c, s.x + (b.ox < .01 ? .12 : 0), s.y + (b.oy < .01 ? .12 : 0), t + .005, s.w - (b.ox < .01 ? .12 : 0) - (s.faces & 4 ? .12 : 0), s.d - (b.oy < .01 ? .12 : 0) - (s.faces & 2 ? .12 : 0)); c.fill();
      if (on && !fl) { c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); pQuad(c, s.x + .1, s.y + .1, t + .006, s.w * .5, .12); c.fill(); }
      if (!on) { c.strokeStyle = 'rgba(200,200,230,.35)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k < 3; k++) { const yy = s.y + .2 + k * .35 + Math.random() * .1; c.moveTo(isoX(s.x + .1, yy), isoY(s.x + .1, yy, t)); c.lineTo(isoX(s.x + s.w - .1, yy), isoY(s.x + s.w - .1, yy, t)); } c.stroke(); }
    } else if (g.t === 'hub') {
      isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, '#3a3550', s.faces, '#2b2640');
      c.save(); c.beginPath(); pQuad(c, s.x, s.y, t, s.w, s.d); c.clip();
      const pulse = g.warn ? Math.abs(Math.sin(T * 14)) * .25 : Math.sin(T * 6) * .04;
      c.fillStyle = '#6c6690'; ellipse(c, MP_C, MP_C, t, 1.35 + pulse, 1.35 + pulse); c.fill();
      c.fillStyle = '#1e1740'; ellipse(c, MP_C, MP_C, t, 1.0 + pulse, 1.0 + pulse); c.fill();
      c.fillStyle = g.warn ? '#ff9a2e' : '#8a5cff'; ellipse(c, MP_C, MP_C, t, .45 + pulse * 1.5, .45 + pulse * 1.5); c.fill();
      c.restore();
    } else if (g.t === 'belt') {
      isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, '#4a4f6e', s.faces, '#2b2640');
      const along = g.w > g.d, ph = ((T * 2.6 * g.dir) % .6 + .6) % .6;
      c.fillStyle = 'rgba(255,210,63,.55)'; c.beginPath();
      if (along) { for (let u = -.6 + ph; u < s.w; u += .6) { const a = Math.max(0, u), e = Math.min(s.w, u + .2); if (e > a) pQuad(c, s.x + a, s.y + .08, t + .005, e - a, s.d - .16); } }
      else { for (let u = -.6 + ph; u < s.d; u += .6) { const a = Math.max(0, u), e = Math.min(s.d, u + .2); if (e > a) pQuad(c, s.x + .08, s.y + a, t + .005, s.w - .16, e - a); } }
      c.fill();
    } else {
      // laptop lift
      isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, g.warn ? '#ff9a2e' : '#c3c8d8', s.faces, g.warn && (T * 10 | 0) % 2 ? '#ffb070' : '#e8ecf5');
      c.fillStyle = 'rgba(60,60,90,.35)';
      for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) { c.beginPath(); pQuad(c, s.x + .15 + k * s.w / 3.3, s.y + .15 + m * s.d / 3.3, t + .005, .18, .14); c.fill(); }
    }
  };
  function mpGroupOf(p) { return p.onGround && p.ground && p.ground.g != null ? p.ground.g : -1; }
  function mpBatPos(G, e) { const g = G.level.mpG[e.pl]; return g ? [g.x + e.ox, g.y + e.oy, mpTop(g)] : [e.x, e.y, 0]; }
  function mpDanger(g, T) {
    // seconds until this group is unsafe (big = safe)
    if (g.t === 'tv') { const q = T - 12 - g.i * 7.5, m = q % 30; return q < 0 ? -q : m < 4.5 ? 0 : 30 - m; }
    if (g.t === 'lift') { const q = T - 14 - g.i * 9, m = q % 36; return q < 0 ? -q : m < 7 ? 0 : 36 - m; }
    return 99;
  }
  defMG({
    jumpAid: true, zoom: 0.85, id: 'platforms', name: 'Surge Station', store: 'electronics',
    blurb: 'Hop between moving gadgets over the void and grab every battery you can.',
    how: 'SPACE jumps · grab batteries · dodge power cuts, diving lifts and bass drops · 3 falls and you\'re out',
    dur: 70, teams: true, shove: true, events: ['lowgrav'], size: [28, 28], bg: ['#0d1b3d', '#23407a'], actLabel: 'SHOVE', scoreLabel: 'batteries',
    build(L, r) {
      L.killZ = -5; L.mpG = []; L.open = false;
      mpGroup(L, { t: 'hub', w: 3, d: 3, h: .5 });
      for (let i = 0; i < 4; i++) mpGroup(L, { t: 'tv', i, w: 2.4, d: 2.4, h: .3 });
      for (let i = 0; i < 4; i++) mpGroup(L, { t: 'belt', i, w: i % 2 ? 1.6 : 6, d: i % 2 ? 6 : 1.6, h: .4 });
      for (let i = 0; i < 4; i++) mpGroup(L, { t: 'lift', i, w: 2.2, d: 2.2, h: .3 });
      for (const g of L.mpG) mpPlace(g, 0);
      // start on the TVs, two each
      for (let k = 0; k < 8; k++) { const g = L.mpG[1 + (k % 4)], o = k < 4 ? -.5 : .5; L.spawns.push([g.x + g.w / 2 + o, g.y + g.d / 2 - o]); }
      L.lights.push([MP_C, MP_C, 1, 5]);
    },
    init(G) {
      G.s.lv = {}; G.s.bt = 1;
      for (const p of G.players) { G.s.lv[p.id] = MP_LIVES; p.z = 2; }
      G._mpT = 0;
    },
    update(G, dt) {
      const s = G.s, L = G.level, T = mgTime();
      // batteries: up to five, riding on platforms
      s.bt -= dt;
      const bats = G.ents.filter(e => e.k === 'mpb');
      if (s.bt <= 0 && bats.length < 6) {
        s.bt = .9 + R() * .7;
        const pool = L.mpG.filter((g, i) => i > 0 && mpDanger(g, T) > 4 && !g.ghost), g = pool[R.int(pool.length)] || L.mpG[0];
        const gold = R() < .14;
        addEnt({ k: 'mpb', pl: L.mpG.indexOf(g), ox: .4 + R() * (g.w - .8), oy: .4 + R() * (g.d - .8), x: g.x, y: g.y, z: mpTop(g), v: gold ? 8 : 3, sh: .25 });
      }
      for (const e of bats) {
        const g = L.mpG[e.pl], [x, y, z] = mpBatPos(G, e); e.x = x; e.y = y; e.z = z;
        if (!g || g.ghost || z < -.8) { e.dead = 1; continue; }
        for (const p of alive()) if (Math.abs(p.x - x) < .65 && Math.abs(p.y - y) < .65 && p.z > z - .4 && p.z < z + 1.3) {
          e.dead = 1; addScore(p, e.v, e.v > 3 ? 'GOLD BATTERY!' : '', e.v > 3 ? '#ffd23f' : '#7de3ff');
          if (p.local) sfx(e.v > 3 ? 'rare' : 'coin'); else sfxAt('coin', x, y, { v: .5 });
          break;
        }
      }
      if (G.ents.some(e => e.dead)) { for (const e of G.ents) if (e.dead) sparks(e.x, e.y, e.z + .4, 8, '#7de3ff'); G.ents = G.ents.filter(e => !e.dead); }
      // remote players far below (backup for a lost fall message)
      for (const p of alive()) if (p.remote && p.z < L.killZ - .5) this.onFall(G, p);
      // the end: one player or one team left
      const al = alive();
      if (G.players.length > 1 && al.length <= 1) {
        if (al[0]) { addScore(al[0], 10, 'LAST ONE STANDING!', '#ffd23f'); setPose(al[0], 'cheer', 3); confetti(al[0].x, al[0].y, 1.5, 50); }
        s.done = true;
      } else if (G.match && G.match.teams && al.length && al.every(p => p.team === al[0].team) && G.players.some(p => p.team !== al[0].team)) {
        for (const p of al) addScore(p, 6, 'TEAM SURVIVES!');
        s.done = true;
      }
      if (s.time <= dt && !s.done) for (const p of al) addScore(p, 5, 'SURVIVOR!');
    },
    tick(G, dt) {
      const L = G.level, T = mgTime(), T0 = G._mpT || 0; G._mpT = T;
      for (const g of L.mpG) mpPlace(g, T);
      // bass drop on the subwoofer: every 7 seconds from 8s
      const drop = T >= 8 && Math.floor((T - 8) / 7) !== Math.floor((T0 - 8) / 7) && T0 >= 8;
      const hub = L.mpG[0];
      if (drop) { burst(MP_C, MP_C, .6, 24, { type: 'ring', col: '#a46cff', speed: 0, up: 0, life: .6, size: 6, g: 0 }); if (G.me && dist(G.me.x, G.me.y, MP_C, MP_C) < 8) { sfx('rumble'); shake(.4); } }
      for (const p of G.players) {
        if (!(p.local || (p.bot && G.host)) || p.out || G.s.freeze) continue;
        const gi = mpGroupOf(p); if (gi < 0) continue;
        const g = L.mpG[gi];
        // conveyor belts carry you along
        if (g.t === 'belt') { if (g.w > g.d) p.x += 2.6 * g.dir * dt; else p.y += 2.6 * g.dir * dt; }
        if (g === hub && drop) {
          const a = Math.atan2(p.y - MP_C, p.x - MP_C) + (Math.random() - .5);
          p.vz = 12; p.onGround = false; p.vx += Math.cos(a) * .8; p.vy += Math.sin(a) * .8; setMood(p, 'shock', 1.2); setPose(p, 'flail', 1);
          if (p.local) sfx('boing', { p: .6 });
        }
      }
    },
    bot(G, p, dt) {
      const B = p.bot_, L = G.level, T = mgTime(), sk = B.skill, here = mpGroupOf(p);
      if (here >= 0) B.here = here;
      B.think = (B.think || 0) - dt;
      if (B.think <= 0 && p.onGround) {
        B.think = .3 + (1 - sk) * .5 + R() * .2;
        const cur = B.here != null ? L.mpG[B.here] : null, risk = cur ? mpDanger(cur, T) : 99;
        // the nearest battery, then the reachable platform that gets me closest to it
        let goal = null, gd = 1e9;
        for (const e of G.ents) if (e.k === 'mpb') { const [x, y] = mpBatPos(G, e), d = dist(p.x, p.y, x, y) / (e.v > 3 ? 1.6 : 1); if (d < gd) { gd = d; goal = e; } }
        // hop along the platforms toward it (breadth-first over gaps a jump can clear right now)
        const ok = (g, i) => !g.ghost && mpTop(g) > -.3 && (i === B.here || Math.min(mpDanger(g, T), 12) > 2.5 + sk * 2);
        const gap = (a, b) => Math.hypot(Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)), Math.max(0, a.y - (b.y + b.d), b.y - (a.y + a.d)));
        let tg = B.here == null ? 0 : B.here;
        if (B.here != null) {
          const want = goal ? goal.pl : -1, prev = new Array(L.mpG.length).fill(-2), q = [B.here]; prev[B.here] = -1;
          while (q.length && want >= 0 && prev[want] === -2) { const i = q.shift(); L.mpG.forEach((g, j) => { if (prev[j] === -2 && ok(g, j) && gap(L.mpG[i], g) < 2.8) { prev[j] = i; q.push(j); } }); }
          if (want >= 0 && prev[want] !== -2) { let j = want; while (prev[j] !== B.here && prev[j] >= 0) j = prev[j]; tg = j; }
          if (risk < 2.5 + sk * 2 && tg === B.here) {
            let bd = -1; L.mpG.forEach((g, j) => { if (j !== B.here && ok(g, j) && gap(cur, g) < 2.5) { const v = Math.min(mpDanger(g, T), 20) - gap(cur, g); if (v > bd) { bd = v; tg = j; } } });
          }
        }
        B.tg = tg; B.goal = goal ? goal.id : 0;
      }
      const g = L.mpG[B.tg != null ? B.tg : 0];
      let tx, ty;
      const goal = B.goal && G.ents.find(e => e.id === B.goal);
      if (goal && goal.pl === B.tg) { const q = mpBatPos(G, goal); tx = q[0]; ty = q[1]; }
      else { tx = g.x + g.w / 2; ty = g.y + g.d / 2; }
      // shove a rival standing near the edge of my platform now and then
      const foe = G.players.find(q => q !== p && !q.out && (!G.match || !G.match.teams || q.team !== p.team) && dist(q.x, q.y, p.x, p.y) < 1.3 && Math.abs(q.z - p.z) < .5);
      // stay on my platform (away from its edges) unless the next one is within a safe jump right now
      let leap = B.tg !== B.here;
      if (here >= 0) {
        const h = L.mpG[here], m = .45;
        if (leap) {
          const gx = clamp(p.x, g.x, g.x + g.w), gy = clamp(p.y, g.y, g.y + g.d), gp = Math.hypot(Math.max(0, g.x - (h.x + h.w), h.x - (g.x + g.w)), Math.max(0, g.y - (h.y + h.d), h.y - (g.y + g.d)));
          if (gp > 2.3 + sk * .4 || g.ghost) { leap = false; tx = clamp(gx, h.x + m, h.x + h.w - m); ty = clamp(gy, h.y + m, h.y + h.d - m); }
        } else { tx = clamp(tx, h.x + m, h.x + h.w - m); ty = clamp(ty, h.y + m, h.y + h.d - m); }
      }
      const o = botSeek(G, p, tx, ty, { arrive: leap ? 0 : .5, sprint: leap });
      if (!leap) o.jump = false;
      if (here >= 0 && L.mpG[here].t === 'belt' && B.tg === B.here) { const bg = L.mpG[here]; if (bg.w > bg.d) o.mx -= bg.dir * .5; else o.my -= bg.dir * .5; }
      if (foe && (foe._mpInv || 0) < G.t && T > 3 && R() < .001 + sk * .003) { o.act = true; o.mx = foe.x - p.x; o.my = foe.y - p.y; const m = Math.hypot(o.mx, o.my) || 1; o.mx /= m; o.my /= m; }
      return o;
    },
    onHit(G, p, q) { if ((G.match && G.match.teams && p.team === q.team && p.team >= 0) || (q._mpInv || 0) > G.t) return false; },
    onFall(G, p) {
      if (p.out) return;
      p._mpInv = G.t + 2.5;
      const lv = (G.s.lv[p.id] = Math.max(0, (G.s.lv[p.id] == null ? MP_LIVES : G.s.lv[p.id]) - 1));
      const loss = Math.min(3, Math.max(0, p.rs));
      if (loss) addScore(p, -loss, false);
      pop(p.x, p.y, 1, lv ? (loss ? `-${loss}` : 'SPLAT!') : 'OUT!', '#ff9ec6', 18);
      if (p.local) { sfx(lv ? 'miss' : 'lose'); shake(.4); }
      G.netDirty = true;
      if (!lv) { p.out = true; p.vx = p.vy = p.vz = 0; return; }
      const T = mgTime(), safe = G.level.mpG.map((g, i) => i).filter(i => { const g = G.level.mpG[i]; return g.t !== 'belt' && mpDanger(g, T) > 6 && !g.ghost; }), gi = safe.length ? safe[R.int(safe.length)] : 0, g = G.level.mpG[gi];
      setPos(p, g.x + g.w / 2 + (R() - .5) * .4, g.y + g.d / 2 + (R() - .5) * .4, mpTop(g) + 2.5); p.spawnT = 1;
      if (p.bot) { p.bot_.here = gi; p.bot_.tg = gi; p.bot_.think = .6; }
      if (p.local) G.camSnap = true;
    },
    drawFloor(G, c) {
      // a faint circuit board far below, so the void has depth
      c.strokeStyle = 'rgba(125,227,255,.12)'; c.lineWidth = 2; c.beginPath();
      for (let k = 0; k < 7; k++) { const r = 2 + k * 1.8; ellipse(c, MP_C, MP_C, -3, r, r); }
      c.stroke();
      const T = mgTime();
      c.fillStyle = 'rgba(125,227,255,.35)';
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + T * .1, r = 3 + ((T * 1.5 + k * 1.3) % 10); c.beginPath(); c.arc(isoX(MP_C + Math.cos(a) * r, MP_C + Math.sin(a) * r), isoY(MP_C + Math.cos(a) * r, MP_C + Math.sin(a) * r, -3), 2.5, 0, TAU); c.fill(); }
    },
    drawTop(G, c) {
      // warning signs over platforms about to fail
      for (const g of G.level.mpG) if (g.warn && g.t !== 'hub') floatText(c, g.t === 'tv' ? 'POWER CUT!' : 'DIVING!', g.x + g.w / 2, g.y + g.d / 2, mpTop(g) + 1.2 + Math.sin(G.t * 10) * .1, 13, '#ff9a2e');
      const hub = G.level.mpG[0]; if (hub.warn) floatText(c, 'BASS DROP!', MP_C, MP_C, 2 + Math.sin(G.t * 20) * .1, 15, '#c9a6ff');
    },
    hud(G, c) {
      const me = G.me; if (!me || !G.s.lv || G.s.phase !== 'play') return;
      const lv = G.s.lv[me.id] == null ? MP_LIVES : G.s.lv[me.id];
      c.fillStyle = 'rgba(30,23,64,.72)'; rrect(c, 18, V.H - 70, 140, 46, 12); c.fill();
      for (let i = 0; i < MP_LIVES; i++) { c.save(); c.translate(44 + i * 38, V.H - 44); c.fillStyle = i < lv ? '#ff5fa2' : 'rgba(255,255,255,.2)'; heartPath(c, 14); c.fill(); c.restore(); }
    }
  });
  ENTDRAW.mpb = (c, e) => {
    const [x0, y0, z0] = mpBatPos(G, e), b = Math.sin(G.t * 4 + e.id) * .08, x = isoX(x0, y0), y = isoY(x0, y0, z0 + .25 + b), gold = e.v > 3;
    c.fillStyle = gold ? 'rgba(255,220,90,.35)' : 'rgba(125,227,255,.3)'; c.beginPath(); c.arc(x, y - 10, 16, 0, TAU); c.fill();
    c.fillStyle = gold ? '#ffcf3a' : '#3fe0b0'; rrect(c, x - 7, y - 22, 14, 22, 3); c.fill();
    c.fillStyle = gold ? '#b07a00' : '#1e1740'; rrect(c, x - 7, y - 22, 14, 8, 3); c.fill();
    c.fillStyle = '#c9c9da'; c.fillRect(x - 3, y - 26, 6, 4);
    c.strokeStyle = 'rgba(30,23,64,.6)'; c.lineWidth = 1.5; rrect(c, x - 7, y - 22, 14, 22, 3); c.stroke();
    c.fillStyle = '#fff'; c.font = "900 10px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', x, y - 8);
  };
}
