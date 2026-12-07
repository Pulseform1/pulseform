// THE FLOOR IS LAVA (furniture): the showroom floor is lava. Hop between sofas, beds and tables while they sink one by one.
// Furniture pieces are 1x1 dynamic boxes so they can sink; their height is a pure function of mgTime(), the same on every machine.
// Touching the lava is a fall (killZ just under the surface), so remote players report it themselves and the host marks them out.
{
  const LV_DUR = 60, LV_WARN = 2.4, LV_SINK = .42;
  // custom drawing: a furniture piece drawn only above the lava, with a hot glow when it is about to sink
  BOXDRAW.lvf = (c, s, b) => {
    const top = b.z + b.h; if (top <= .01) return;
    const oz = b.z, oh = b.h, ox = b.x;
    s.faces = b.fc; s.i = b.pi; s.j = b.pj; s.nx = b.pnx; s.ny = b.pny;
    if (b.warn) { const j = Math.sin(G.t * 40 + b.fi) * .04; b.x += j; s.x += j; }
    b.z = Math.max(0, oz); b.h = top - b.z;
    const ft = b.ft;
    if (ft === 'table') {
      const t = b.z + b.h;
      if (b.h > .2) {
        c.fillStyle = shade(b.col, -.45);
        const legs = [[b.pi === 0, b.pj === b.pny - 1, .12, .88], [b.pi === b.pnx - 1, b.pj === b.pny - 1, .88, .88], [b.pi === b.pnx - 1, b.pj === 0, .88, .12]];
        for (const [a, d, u, v] of legs) if (a && d) { const x = s.x + u * s.w, y = s.y + v * s.d; c.fillRect(isoX(x, y) - 2, isoY(x, y, t), 4, (b.h - .1) * ZPX); }
      }
      isoBox(c, s.x, s.y, Math.max(b.z, t - .14), s.w, s.d, Math.min(.14, b.h), b.col, s.faces, shade(b.col, .15));
    } else if (ft === 'raft') {
      isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, b.col, s.faces, '#fff6e6');
      c.fillStyle = b.col; c.beginPath(); pQuad(c, s.x + .1, s.y + .35, b.z + b.h + .005, s.w - .2, .3); c.fill();
    } else (BOXDRAW[ft] || BOXDRAW.plain)(c, s, b);
    if (b.warn) {
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = .25 + Math.sin(G.t * 18) * .15;
      isoBox(c, s.x, s.y, b.z, s.w, s.d, b.h, '#ff7a1f', s.faces, null, false);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (oz < 0) { c.strokeStyle = 'rgba(255,230,120,.9)'; c.lineWidth = 2.5; c.beginPath(); pQuad(c, s.x, s.y, .01, s.w, s.d); c.stroke(); }
    b.z = oz; b.h = oh; b.x = ox;
  };
  // furniture recipes: footprint, height, look
  const LV_KINDS = [
    { ft: 'sofa', w: 2, d: 1, h: .75, cols: ['#e07a5f', '#3d8bff', '#3fd18c', '#a46cff'] },
    { ft: 'mattress', w: 2, d: 3, h: .55, bounce: 1, cols: ['#ff9ec6', '#9fd8ff', '#fff1a8'], bed: 1 },
    { ft: 'table', w: 2, d: 2, h: .85, cols: ['#c98a4b', '#b0703a', '#d9a066'] },
    { ft: 'sofa', w: 1, d: 1, h: .7, cols: ['#ff9a2e', '#22b8c8', '#ff5fa2'] },
    { ft: 'shelf', w: 1, d: 2, h: 1.25, cols: ['#8a5cff', '#c96b3c'] },
    { ft: 'crate', w: 1, d: 1, h: .5, cols: ['#d9a066'] },
    { ft: 'table', w: 2, d: 1, h: .5, cols: ['#6c4a8f', '#3a6f8f'] },
    { ft: 'mattress', w: 3, d: 2, h: .55, bounce: 1, cols: ['#b6ef3a', '#ffd23f'], bed: 1 }
  ];
  function lvAddFurn(L, x, y, k, col, r) {
    const f = { x, y, w: k.w, d: k.d, h: k.h, ft: k.ft, pieces: [], t0: 1e9, never: 0, raft: 0 };
    for (let i = 0; i < k.w; i++) for (let j = 0; j < k.d; j++) {
      const b = L.dynBox({ x: x + i, y: y + j, w: 1, d: 1, h: k.h, kind: 'lvf', ft: k.ft, col, fi: L.lvF.length, pi: i, pj: j, pnx: k.w, pny: k.d, fc: 1 | (j === k.d - 1 ? 2 : 0) | (i === k.w - 1 ? 4 : 0), pillow: k.bed, warn: 0 });
      if (k.bounce) b.bounce = k.bounce;
      if (k.ft === 'shelf') b.goods = PRODUCT_COLS;
      f.pieces.push(b);
    }
    L.lvF.push(f); return f;
  }
  // which furniture a point is over (or -1)
  function lvFurnAt(L, x, y) { for (let i = 0; i < L.lvF.length; i++) { const f = L.lvF[i], b = f.pieces[0]; if (x > b.x - .05 && x < b.x + f.w + .05 && y > b.y - .05 && y < b.y + f.d + .05) return i; } return -1; }
  function lvSafe(f, T) { return f.never ? 99 : f.t0 - T; }
  defMG({
    jumpAid: true, zoom: 0.9, id: 'lava', name: 'The Floor Is Lava', store: 'furniture',
    blurb: 'The showroom floor is molten! Hop between sofas, beds and tables as they sink.',
    how: 'Jump with SPACE · glowing furniture sinks soon · E shoves · last one standing wins',
    dur: LV_DUR, teams: true, shove: true, events: ['lowgrav'], size: [26, 26], bg: ['#3a0f1e', '#7a2a12'], actLabel: 'SHOVE', scoreLabel: 'seconds survived',
    build(L, r) {
      arena(L, 1, 1, 24, 24, 0, '#8a4b3c', { wallH: 1.6, lowH: .4, stripe: '#ffb34d' });
      for (const b of L.boxes) b.ghost = 1;
      L.killZ = -.3; L.lvF = [];
      // a 6x6 grid of furniture, one piece per cell, a short hop apart
      for (let gy = 0; gy < 6; gy++) for (let gx = 0; gx < 6; gx++) {
        const k = r.pick(LV_KINDS), x0 = 1 + gx * 4, y0 = 1 + gy * 4;
        const x = Math.round(x0 + 2 - k.w / 2 + r.range(-.5, .5)), y = Math.round(y0 + 2 - k.d / 2 + r.range(-.5, .5));
        lvAddFurn(L, clamp(x, 1, 25 - k.w), clamp(y, 1, 25 - k.d), k, r.pick(k.cols), r);
      }
      // sinking order: outside first, then inward; the three nearest the middle never sink
      const cx_ = 13, cy_ = 13;
      const order = L.lvF.map((f, i) => [i, Math.hypot(f.x + f.w / 2 - cx_, f.y + f.d / 2 - cy_) + r.range(0, 3.5)]).sort((a, b) => b[1] - a[1]);
      const sinkers = order.length - 2, span = LV_DUR - 12;
      order.forEach(([i], k) => { if (k >= sinkers) L.lvF[i].never = 1; else L.lvF[i].t0 = 6 + k * span / (sinkers - 1); });
      // two inflatable pool rafts rise late on and drift round the edge
      for (let i = 0; i < 2; i++) { const f = lvAddFurn(L, 2, 2, { ft: 'raft', w: 2, d: 1, h: .3 }, i ? '#ff5fa2' : '#3fe0b0', r); f.never = 1; f.raft = 1; f.ph = i * Math.PI; }
      // spawn on the furniture nearest the middle
      const near = order.slice().reverse().filter(([i]) => !L.lvF[i].raft);
      for (let i = 0; i < 8; i++) { const f = L.lvF[near[i % near.length][0]]; L.spawns.push([f.x + f.w / 2 + (i >= near.length ? .3 : 0), f.y + f.d / 2]); }
      L.lights.push([13, 13, 1, 6]);
    },
    init(G) {
      G.s.sec = 0; G.s.glob = 3; G._lvSeen = new Map();
      for (const p of G.players) { p.z = 2.5; p._lvHit = null; }
    },
    update(G, dt) {
      const s = G.s, L = G.level, T = mgTime();
      // survival points every second
      s.sec += dt;
      if (s.sec >= 1) { s.sec -= 1; for (const p of alive()) addScore(p, 1, false); }
      // remote players under the surface (backup for a lost fall message)
      for (const p of alive()) if (p.remote && p.z < L.killZ + .02) this.onFall(G, p);
      // lava globs: they arc out of the lava and splash down on someone
      s.glob -= dt;
      if (s.glob <= 0 && T > 4) {
        s.glob = Math.max(1, 3.6 - T * .05);
        const al = alive(), tg = al[R.int(al.length)];
        if (tg) { const a = R() * TAU, tx = tg.x + (R() - .5) * 1.6, ty = tg.y + (R() - .5) * 1.6; addEnt({ k: 'lvg', x: tx + Math.cos(a) * 9, y: ty + Math.sin(a) * 9, z: 0, sx: tx + Math.cos(a) * 9, sy: ty + Math.sin(a) * 9, tx, ty, t: 0, T: 1.5, sh: .5 }); sfxAt('sizzle', tx, ty); }
      }
      for (const e of G.ents) {
        if (e.k !== 'lvg') continue;
        e.t += dt; const k = Math.min(1, e.t / e.T);
        e.x = lerp(e.sx, e.tx, k); e.y = lerp(e.sy, e.ty, k); e.z = Math.sin(k * Math.PI) * 6;
        if (k >= 1) {
          e.dead = 1;
          const [gz] = groundAt(L, e.tx, e.ty, 3, .2, 4);
          for (const p of alive()) { const d = dist(p.x, p.y, e.tx, e.ty); if (d < 1.35 && p.z < Math.max(0, gz) + 1.6) { const a = d > .05 ? Math.atan2(p.y - e.ty, p.x - e.tx) : R() * TAU; kbPlayer(p, Math.cos(a) * 8.5, Math.sin(a) * 8.5, .6, 7); p._lvHit = null; } }
          sfxAt('crash', e.tx, e.ty, { v: .6 });
        }
      }
      if (G.ents.some(e => e.dead)) G.ents = G.ents.filter(e => !e.dead);
      // the end: one player (or one team) left
      const al = alive();
      if (G.players.length > 1 && al.length <= 1) {
        if (al[0]) { addScore(al[0], 15, 'LAST ONE STANDING!', '#ffd23f'); setMood(al[0], 'cheer', 3); setPose(al[0], 'cheer', 3); confetti(al[0].x, al[0].y, 1.5, 50); }
        s.done = true;
      } else if (G.match && G.match.teams && al.length && al.every(p => p.team === al[0].team) && G.players.some(p => p.team !== al[0].team)) {
        for (const p of al) { addScore(p, 8, 'TEAM SURVIVES!'); setPose(p, 'cheer', 3); }
        s.done = true;
      }
      if (s.time <= dt && !s.done) for (const p of al) addScore(p, 8, 'SURVIVOR!');
    },
    tick(G, dt) {
      const L = G.level, T = mgTime();
      for (const f of L.lvF) {
        if (f.raft) {
          const a = f.ph + T * .2, nx = 13 + Math.cos(a) * 10 - f.w / 2, ny = 13 + Math.sin(a) * 10 - f.d / 2, z = T < 30 ? -1 : Math.min(0, -1 + (T - 30) * .5);
          for (const b of f.pieces) { const tx = nx + b.pi, ty = ny + b.pj; b.dx = tx - b.x; b.dy = ty - b.y; b.x = tx; b.y = ty; b.z = z; }
          continue;
        }
        if (f.never) continue;
        const warn = T >= f.t0 && T < f.t0 + LV_WARN ? 1 : 0, z = T < f.t0 + LV_WARN ? 0 : -(T - f.t0 - LV_WARN) * LV_SINK;
        for (const b of f.pieces) { b.warn = warn; b.z = z; }
        if (warn && Math.random() < .3) { const b = f.pieces[(Math.random() * f.pieces.length) | 0]; burst(b.x + Math.random(), b.y + 1, .05, 1, { type: 'smoke', col: '#ffb070', speed: .3, up: 1.5, life: .6, size: 4, g: -.1 }); }
        if (z < 0 && z > -f.h - .2 && Math.random() < .35) { const b = f.pieces[(Math.random() * f.pieces.length) | 0]; burst(b.x + Math.random(), b.y + Math.random(), .05, 1, { col: ['#ffd23f', '#ff7a1f'], speed: 1.2, up: 3, life: .5, size: 2.5 }); }
        if (warn && !f._snd && G.me && !G.me.out && dist(G.me.x, G.me.y, f.x + f.w / 2, f.y + f.d / 2) < 5) { f._snd = 1; sfx('alarm', { v: .5 }); }
      }
      // splashes where globs land (every machine sees the glob vanish)
      const seen = G._lvSeen || (G._lvSeen = new Map());
      for (const e of G.ents) if (e.k === 'lvg') seen.set(e.id, e);
      for (const [id, e] of seen) if (!G.ents.includes(e)) { seen.delete(id); burst(e.tx, e.ty, .4, 18, { col: ['#ffd23f', '#ff7a1f', '#e8431c'], speed: 4, up: 6, life: .7, size: 3.5 }); if (G.me && dist(G.me.x, G.me.y, e.tx, e.ty) < 6) shake(.25); }
    },
    bot(G, p, dt) {
      const B = p.bot_, L = G.level, T = mgTime(), sk = B.skill;
      B.think = (B.think || 0) - dt;
      const cur = p.onGround && p.ground && p.ground.fi != null ? p.ground.fi : -1;
      if (cur >= 0) B.cur = cur;
      // danger from a glob about to land near me
      let glob = null; for (const e of G.ents) if (e.k === 'lvg' && e.t > e.T * .35 && dist(e.tx, e.ty, p.x, p.y) < 1.8) glob = e;
      if (B.think <= 0 || glob) {
        B.think = .35 + (1 - sk) * .6 + R() * .2;
        const here = B.cur != null ? L.lvF[B.cur] : null;
        const safeHere = here ? lvSafe(here, T) : -1;
        if (here && safeHere > 1.5 + 2 * sk && !glob) {
          B.tf = B.cur;
          // stay put, wander on top, or go bully someone close by
          const foe = G.players.find(q => q !== p && !q.out && (!G.match || !G.match.teams || q.team !== p.team) && dist(q.x, q.y, p.x, p.y) < 2.2 && Math.abs(q.z - p.z) < .6);
          if (foe && R() < .6 + sk * .4) { B.tx = foe.x; B.ty = foe.y; B.foe = foe.id; }
          else { B.foe = 0; B.tx = here.x + .5 + R() * (here.w - 1); B.ty = here.y + .5 + R() * (here.d - 1); if (here.raft) { B.tx = here.pieces[0].x + 1; B.ty = here.pieces[0].y + .5; } }
        } else {
          // move to the safest furniture within a jump
          let best = -1, bs = -1e9;
          L.lvF.forEach((f, i) => {
            if (i === B.cur) return;
            const b0 = f.pieces[0], cx_ = clamp(p.x, b0.x + .4, b0.x + f.w - .4), cy_ = clamp(p.y, b0.y + .4, b0.y + f.d - .4), d = dist(p.x, p.y, cx_, cy_);
            if (d > 4.2 || b0.z + f.h < .15) return;
            const v = Math.min(lvSafe(f, T), 20) - d * 1.4 - (f.h > 1 ? 2 : 0) - (f.raft ? 3 : 0) + R() * (1 - sk) * 4;
            if (v > bs) { bs = v; best = i; }
          });
          if (best >= 0) { B.tf = best; const f = L.lvF[best], b0 = f.pieces[0]; B.tx = clamp(p.x, b0.x + .5, b0.x + f.w - .5) * .4 + (b0.x + f.w / 2) * .6; B.ty = clamp(p.y, b0.y + .5, b0.y + f.d - .5) * .4 + (b0.y + f.d / 2) * .6; B.foe = 0; }
        }
      }
      // track a moving raft
      if (B.tf != null && L.lvF[B.tf] && L.lvF[B.tf].raft && B.cur !== B.tf) { const b0 = L.lvF[B.tf].pieces[0]; B.tx = b0.x + 1; B.ty = b0.y + .5; }
      const foe = B.foe ? G.players.find(q => q.id === B.foe && !q.out) : null;
      if (foe) { B.tx = foe.x; B.ty = foe.y; }
      const d = dist(p.x, p.y, B.tx, B.ty);
      const o = botSeek(G, p, B.tx, B.ty, { arrive: B.tf === B.cur ? .8 : 0, sprint: B.tf !== B.cur && d > 1.5 });
      // only jump when the target is another piece of furniture (botSeek hops at edges)
      if (B.tf === B.cur && !foe) o.jump = false;
      if (d < .25) { o.mx = o.my = 0; }
      o.act = !!(foe && d < 1.2 && R() < .12 * sk + .03);
      return o;
    },
    onHit(G, p, q) {
      if (G.match && G.match.teams && p.team === q.team && p.team >= 0) return false;
      q._lvHit = { id: p.id, t: G.t };
    },
    onFall(G, p) {
      if (p.out) return;
      p.out = true; p.vx = p.vy = p.vz = 0;
      smoke(p.x, p.y, 0, 16, '#ffb070'); burst(p.x, p.y, .1, 20, { col: ['#ffd23f', '#ff7a1f'], speed: 3, up: 6, life: .7, size: 3 });
      pop(p.x, p.y, 1.5, 'TOASTED!', '#ff9a2e', 18);
      if (p.local) { sfx('sizzle'); sfx('lose'); shake(.5); } else sfxAt('sizzle', p.x, p.y);
      const h = p._lvHit;
      if (h && G.t - h.t < 3) { const q = G.players.find(x => x.id === h.id); if (q && !q.out && q !== p) { addScore(q, 5, 'PUSHED IN!', '#ff9a2e'); setMood(q, 'grin', 1.5); } }
      G.netDirty = true;
    },
    drawFloor(G, c) {
      // the lava sea: three colours, each one path
      const L = G.level, t = G.t, col = FLOORS.lava.col, paths = this._lvp || (this._lvp = { '#ffd23f': [], '#ff7a1f': [], '#e8431c': [] });
      for (const k in paths) paths[k].length = 0;
      for (let y = 1; y < 25; y++) for (let x = 1; x < 25; x++) paths[col(x * .7, y * .7, t * .6)].push(x, y);
      for (const k in paths) { const a = paths[k]; c.fillStyle = k; c.beginPath(); for (let i = 0; i < a.length; i += 2) pQuad(c, a[i], a[i + 1], 0, 1.02, 1.02); c.fill(); }
      // bubbles popping on the surface
      for (let i = 0; i < 14; i++) {
        const ph = t * .7 + i * .37, k = ph % 1, x = 1.5 + tileHash(i, Math.floor(ph)) * 23, y = 1.5 + tileHash(Math.floor(ph), i) * 23;
        c.fillStyle = `rgba(255,240,160,${.7 * (1 - k)})`; ellipse(c, x, y, .02, .12 + k * .35, .1 + k * .3); c.fill();
      }
      // a crust edge where the lava meets the showroom walls
      c.strokeStyle = 'rgba(80,20,10,.6)'; c.lineWidth = 3; c.beginPath(); pQuad(c, 1, 1, 0, 24, 24); c.stroke();
    },
    drawTop(G, c) {
      // landing markers for lava globs
      for (const e of G.ents) {
        if (e.k !== 'lvg') continue;
        const [gz] = groundAt(G.level, e.tx, e.ty, 3, .2, 4), z = Math.max(0, gz) + .02, k = clamp(e.t / e.T, 0, 1);
        c.strokeStyle = `rgba(255,${(200 - k * 150) | 0},60,.9)`; c.lineWidth = 2.5; c.setLineDash([6, 5]); ellipse(c, e.tx, e.ty, z, 1.3, 1.3); c.stroke(); c.setLineDash([]);
        c.fillStyle = `rgba(255,120,30,${.15 + k * .3})`; ellipse(c, e.tx, e.ty, z, 1.3 * k, 1.3 * k); c.fill();
      }
    },
    hud(G, c) {
      if (G.s.phase !== 'play') return;
      const n = alive().length;
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillStyle = 'rgba(30,23,64,.7)'; rrect(c, 18, V.H - 70, 168, 46, 12); c.fill();
      c.fillStyle = '#ffd23f'; c.font = "900 22px 'Lilita One', sans-serif"; c.fillText(`${n} STILL STANDING`, 30, V.H - 39);
    }
  });
  ENTDRAW.lvg = (c, e) => {
    const x = isoX(e.x, e.y), y = isoY(e.x, e.y, e.z + .35), r = 9 + Math.sin(G.t * 20) * 1.5;
    c.fillStyle = 'rgba(255,150,40,.35)'; c.beginPath(); c.arc(x, y, r * 1.8, 0, TAU); c.fill();
    c.fillStyle = '#ff7a1f'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x - 2, y - 3, r * .5, 0, TAU); c.fill();
    if (Math.random() < .5) burst(e.x, e.y, e.z + .3, 1, { col: '#ffb040', speed: .5, up: 0, life: .35, size: 3, g: .3 });
  };
}
