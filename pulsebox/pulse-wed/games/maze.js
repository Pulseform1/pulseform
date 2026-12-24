/* Speed Maze: race through perfect mazes built fresh from the seed (always one way through). */
(function (G) {
  const PW = G.PW, D = () => PW.D;
  const MS = t => Math.round(t * 1000 / 60);
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], PC = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];   /* 0 up, 1 right, 2 down, 3 left; bit d = open */
  const KEYS = [[1, 3], [2, 1], [4, 0], [8, 2]], DBIT = [4, 2, 8, 1];

  /* a perfect maze by depth-first carving: every cell joined, exactly one path between any two */
  function maze(rng, W, H) {
    const c = new Uint8Array(W * H), seen = new Uint8Array(W * H), st = [rng.int(0, W * H - 1)], nb = [];
    seen[st[0]] = 1;
    while (st.length) {
      const i = st[st.length - 1], x = i % W, y = (i / W) | 0; nb.length = 0;
      for (let d = 0; d < 4; d++) { const nx = x + DX[d], ny = y + DY[d]; if (nx >= 0 && ny >= 0 && nx < W && ny < H && !seen[ny * W + nx]) nb.push(d); }
      if (!nb.length) { st.pop(); continue; }
      const d = nb[rng.int(0, nb.length - 1)], j = (y + DY[d]) * W + x + DX[d];
      c[i] |= 1 << d; c[j] |= 1 << ((d + 2) & 3); seen[j] = 1; st.push(j);
    }
    return { W, H, c };
  }
  function bfs(M, s) {
    const n = M.W * M.H, dist = new Int16Array(n).fill(-1), q = new Int16Array(n); let h = 0, t = 0; dist[s] = 0; q[t++] = s;
    while (h < t) { const i = q[h++], x = i % M.W, y = (i / M.W) | 0;
      for (let d = 0; d < 4; d++) if (M.c[i] >> d & 1) { const j = (y + DY[d]) * M.W + x + DX[d]; if (dist[j] < 0) { dist[j] = dist[i] + 1; q[t++] = j; } } }
    return dist;
  }
  /* the cell whose path distance from the start is closest to T (dead ends preferred): equal effort on every seed */
  function farCell(M, dist, T, skip) {
    let best = -1, bd = 1e9;
    for (let i = 0; i < M.W * M.H; i++) { if (dist[i] <= 0 || (skip && skip(i))) continue; const e = Math.abs(dist[i] - T) + (PC[M.c[i]] === 1 ? 0 : 2); if (e < bd) { bd = e; best = i; } }
    return best;
  }
  function fit(W, H, top = 118) { const cs = Math.floor(Math.min(950 / W, (978 - top) / H)); return { cs, ox: Math.round((1000 - W * cs) / 2), oy: Math.round(top + (978 - top - H * cs) / 2), camX: 0, camY: 0 }; }

  /* the runner: moves cell to cell in SPD steps, keeps running along corridors, turns at bends, stops at junctions */
  function mover(SPD) {
    const m = { M: null, x: 0, y: 0, dir: -1, face: 1, prog: 0, want: -1, hold: -1, tgt: -1, SPD, moves: 0 };
    m.load = (M, s) => { m.M = M; m.x = s % M.W; m.y = (s / M.W) | 0; m.dir = -1; m.prog = 0; m.want = -1; m.tgt = -1; };
    m.idx = () => m.y * m.M.W + m.x;
    m.fx = () => m.x + (m.dir >= 0 ? DX[m.dir] * m.prog / m.SPD : 0);
    m.fy = () => m.y + (m.dir >= 0 ? DY[m.dir] * m.prog / m.SPD : 0);
    const follow = (cell, back) => { if (cell >> m.dir & 1) return m.dir; for (let d = 0; d < 4; d++) if (d !== back && (cell >> d & 1)) return d; return -1; };
    function toward(cell, back) {
      const W = m.M.W, dx = m.tgt % W - m.x, dy = ((m.tgt / W) | 0) - m.y;
      const h = dx > 0 ? 1 : dx < 0 ? 3 : -1, v = dy > 0 ? 2 : dy < 0 ? 0 : -1, a = Math.abs(dx) >= Math.abs(dy) ? h : v, b = a === h ? v : h;
      if (a >= 0 && a !== back && (cell >> a & 1)) return a;
      if (b >= 0 && b !== back && (cell >> b & 1)) return b;
      return -2;
    }
    m.decide = () => {
      const i = m.idx(), cell = m.M.c[i], back = m.dir >= 0 ? (m.dir + 2) & 3 : -1, n = PC[cell];
      let nd = -1;
      if (m.want >= 0 && (cell >> m.want & 1)) { nd = m.want; m.want = -1; m.tgt = -1; }
      else if (m.hold >= 0 && m.hold !== back && (cell >> m.hold & 1)) nd = m.hold;
      else if (m.tgt >= 0) {
        if (i === m.tgt) m.tgt = -1;
        else { nd = toward(cell, back);
          if (nd === -2) { if (m.dir >= 0 && n <= 2) nd = follow(cell, back); else if (m.dir < 0 && n === 1) { nd = 0; while (!(cell >> nd & 1)) nd++; } else nd = -1; }
          if (nd < 0) m.tgt = -1; }
      } else if (m.dir >= 0 && n <= 2) nd = follow(cell, back);
      if (nd < 0) { m.dir = -1; m.want = -1; } else { m.dir = nd; m.face = nd; }
      m.prog = 0;
    };
    m.reverse = () => {
      if (m.dir < 0) return; const d = (m.dir + 2) & 3;
      if (m.prog > 0) { m.x += DX[m.dir]; m.y += DY[m.dir]; m.prog = m.SPD - m.prog; }
      m.dir = d; m.face = d;
    };
    m.setWant = d => { m.tgt = -1; if (m.dir >= 0 && d === ((m.dir + 2) & 3)) { m.reverse(); m.want = -1; } else { m.want = d; if (m.dir < 0) m.decide(); } };
    /* one step; returns the cell just arrived in, or -1 */
    m.step = () => {
      if (m.dir < 0) m.decide();
      if (m.dir < 0) return -1;
      if (++m.prog >= m.SPD) { m.x += DX[m.dir]; m.y += DY[m.dir]; m.prog = 0; m.moves++; return m.idx(); }
      return -1;
    };
    return m;
  }
  /* touch + keys: swipe/drag to steer (hold to keep that way at junctions), tap a cell to head toward it, arrows */
  function controls(m, getL) {
    const s = { ox: 0, oy: 0, px: 0, py: 0, swiped: false, fh: -1, kh: -1 };
    function tapAt(x, y) {
      const L = getL(), M = m.M, cx = Math.floor((x - L.ox + L.camX) / L.cs), cy = Math.floor((y - L.oy + L.camY) / L.cs);
      if (cx < 0 || cy < 0 || cx >= M.W || cy >= M.H) return;
      const c = cy * M.W + cx; if (c === m.idx() && m.dir < 0) return;
      m.want = -1; m.tgt = c;
      if (m.dir >= 0) { const dx = cx - m.fx(), dy = cy - m.fy(), a = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0); if (a === ((m.dir + 2) & 3)) m.reverse(); }
    }
    return inp => {
      if (inp.tap) { s.ox = s.px = inp.x; s.oy = s.py = inp.y; s.swiped = false; }
      if (inp.down) { const dx = inp.x - s.ox, dy = inp.y - s.oy;
        if (Math.abs(dx) >= 34 || Math.abs(dy) >= 34) { const d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
          if (d !== s.fh) m.setWant(d); s.fh = d; s.swiped = true; s.ox = inp.x; s.oy = inp.y; } }
      if (inp.rel) { s.fh = -1; if (!s.swiped) tapAt(s.px, s.py); }
      for (let j = 0; j < 4; j++) if (inp.kp & KEYS[j][0]) { m.setWant(KEYS[j][1]); s.kh = KEYS[j][1]; }
      if (s.kh >= 0 && !(inp.k & DBIT[s.kh])) s.kh = -1;
      m.hold = s.fh >= 0 ? s.fh : s.kh;
    };
  }

  /* ---------- drawing ---------- */
  function floor(c, L, M, col) { const d = D(); d.box(c, L.ox - 14, L.oy - 14, M.W * L.cs + 28, M.H * L.cs + 28, 26, col, 'rgba(255,255,255,.08)', 3); }
  function walls(c, M, L, x0, y0, x1, y1, col, glowCol, filter) {
    const cs = L.cs; c.beginPath();
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * M.W + x; if (filter && !filter(i)) continue;
      const cell = M.c[i], X = L.ox + x * cs - L.camX, Y = L.oy + y * cs - L.camY;
      if (!(cell & 1)) { c.moveTo(X, Y); c.lineTo(X + cs, Y); }
      if (!(cell & 8)) { c.moveTo(X, Y); c.lineTo(X, Y + cs); }
      if (!(cell & 2) && (x === M.W - 1 || filter)) { c.moveTo(X + cs, Y); c.lineTo(X + cs, Y + cs); }
      if (!(cell & 4) && (y === M.H - 1 || filter)) { c.moveTo(X, Y + cs); c.lineTo(X + cs, Y + cs); } }
    c.lineCap = 'round'; c.lineJoin = 'round';
    if (glowCol) { c.strokeStyle = glowCol; c.lineWidth = Math.max(8, cs * .32); c.stroke(); }
    c.strokeStyle = col; c.lineWidth = Math.max(4, cs * .13); c.stroke();
  }
  const cx = (L, x) => L.ox + (x + .5) * L.cs - L.camX, cy = (L, y) => L.oy + (y + .5) * L.cs - L.camY;
  function player(c, X, Y, r, face, t) {
    const d = D(), C = d.C;
    d.glow(c, C.lime, 30, () => d.orb(c, X, Y, r, C.lime));
    for (const k of [-1, 1]) { const ex = X + k * r * .3 + DX[face] * r * .25, ey = Y - r * .1 + DY[face] * r * .22;
      d.circle(c, ex, ey, r * .21, '#fff'); d.circle(c, ex + DX[face] * r * .08, ey + DY[face] * r * .08, r * .11, C.ink); }
  }
  function portal(c, X, Y, r, t, locked) {
    const d = D(), C = d.C, col = locked ? '#6b7290' : C.pink;
    d.glow(c, col, locked ? 10 : 40, () => d.circle(c, X, Y, r, locked ? '#2a2f45' : 'rgba(255,46,136,.35)'));
    c.save(); c.translate(X, Y);
    for (let k = 0; k < 3; k++) { c.rotate(t * (locked ? .3 : 2.2) * (k % 2 ? -1 : 1)); c.strokeStyle = k === 1 ? (locked ? '#8a93b2' : C.amber) : col; c.lineWidth = Math.max(3, r * .14);
      c.beginPath(); c.arc(0, 0, r * (1 - k * .27), 0, Math.PI * 1.4); c.stroke(); }
    c.restore();
    if (locked) { d.box(c, X - r * .4, Y - r * .1, r * .8, r * .62, r * .12, C.amber); c.strokeStyle = C.amber; c.lineWidth = r * .14; c.beginPath(); c.arc(X, Y - r * .12, r * .25, Math.PI, 0); c.stroke(); }
    else d.circle(c, X, Y, r * .3 + Math.sin(t * 6) * r * .05, '#fff');
  }
  function key(c, X, Y, r, t) {
    const d = D(), C = d.C, b = Math.sin(t * 4 + X) * r * .12;
    c.save(); c.translate(X, Y + b); c.rotate(-.6);
    d.glow(c, C.amber, 24, () => { c.strokeStyle = '#ffd23f'; c.lineWidth = r * .26; c.beginPath(); c.arc(-r * .45, 0, r * .34, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffd23f'; c.fillRect(-r * .15, -r * .12, r * 1.0, r * .24); c.fillRect(r * .5, 0, r * .16, r * .38); c.fillRect(r * .72, 0, r * .14, r * .3); });
    c.restore();
  }
  function gem(c, X, Y, r, col) {
    c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X + r * .8, Y); c.lineTo(X, Y + r); c.lineTo(X - r * .8, Y); c.closePath();
    c.fillStyle = col; c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X + r * .35, Y - r * .1); c.lineTo(X, Y + r * .1); c.lineTo(X - r * .35, Y - r * .1); c.closePath(); c.fill();
  }

  PW.games.maze = {
    id: 'maze', name: 'Speed Maze', icon: '🌀', tagline: 'Find the way out, fast!',
    variants: {
      escape: { name: 'Maze Escape', kind: 'time', limit: 90, min: 9000,
        how: { goal: 'Run from the start to the glowing pink portal. Three mazes in a row, each one bigger than the last.',
          controls: 'Swipe or drag in a direction to run that way; you keep running along a corridor and turn at bends by yourself, and stop where paths split. Keep your finger down after a swipe to take that turn at the next split. You can also tap a spot to head toward it, or use the arrow keys / WASD.',
          scoring: 'Your total time for all three mazes. Lowest time wins.', length: 'About 20 to 40 seconds.', ends: 'When you reach the portal in the third maze.' } },
      keys: { name: 'Key Hunt', kind: 'time', limit: 90, min: 6000,
        how: { goal: 'Three golden keys are hidden around the maze. Grab all three, then run to the portal, which unlocks once you have every key.',
          controls: 'Swipe or drag in a direction to run that way; you keep running along corridors and stop where paths split. Hold your finger down after a swipe to take that turn at the next split. You can also tap a spot to head toward it, or use the arrow keys / WASD.',
          scoring: 'Your time from the start until you step into the unlocked portal. Lowest time wins. Plan a smart route!', length: 'About 20 to 40 seconds.', ends: 'When you enter the portal holding all three keys.' } },
      dark: { name: 'Lights Out', kind: 'time', limit: 110, min: 4000,
        how: { goal: 'The maze is dark: you can only see a little way around you. Find your way to the portal, whose glow you can always see.',
          controls: 'Swipe or drag in a direction to run that way; you keep running along corridors and stop where paths split. Hold your finger down after a swipe to take that turn at the next split. You can also tap a spot to head toward it, or use the arrow keys / WASD.',
          scoring: 'Your time to reach the portal. Lowest time wins. Walls you have passed stay faintly on your map.', length: 'About 30 to 60 seconds.', ends: 'When you reach the portal.' } },
      gems: { name: 'Gem Rush', kind: 'score', limit: 60, max: 3000,
        how: { goal: 'A huge maze full of gems. Run around and grab as many as you can before the time runs out. Big stars are worth extra.',
          controls: 'Swipe or drag in a direction to run that way; you keep running along corridors and stop where paths split. Hold your finger down after a swipe to take that turn at the next split. You can also tap a spot to head toward it, or use the arrow keys / WASD.',
          scoring: 'Each gem is worth 10 points and each big star 50 points. Highest score wins.', length: '60 seconds.', ends: 'When the 60 seconds are up.' } },
    },
    make(vid, rng, P) {
      const ev = [], g = { done: false, score: 0, stats: {}, events: ev, t: 0 };
      const corner = (W, H) => rng.pick([0, W - 1, (H - 1) * W, W * H - 1]);

      if (vid === 'escape' || vid === 'dark') {
        const dark = vid === 'dark', sizes = dark ? [[15, 13]] : [[11, 9], [13, 11], [15, 13]];
        const levels = sizes.map(([W, H]) => { const T = Math.round(W * H * (dark ? .38 : .36)); let l = null;
          for (let tr = 0; tr < 8 && (!l || Math.abs(l.best - T) > 3); tr++) { const M = maze(rng, W, H), s = corner(W, H), dist = bfs(M, s), e = farCell(M, dist, T);
            if (!l || Math.abs(dist[e] - T) < Math.abs(l.best - T)) l = { M, s, e, L: fit(W, H), best: dist[e] }; }
          return l; });
        const m = mover(dark ? 6 : 5), ctl = controls(m, () => levels[lv].L);
        let lv = 0, banner = 0, seen = new Uint8Array(levels[0].M.W * levels[0].M.H);
        m.load(levels[0].M, levels[0].s); seen[levels[0].s] = 1;
        g.stats = { moves: 0, shortest: levels.reduce((a, l) => a + l.best, 0) };
        g.step = inp => {
          if (g.done) return; g.t++; if (banner) banner--;
          ctl(inp);
          const a = m.step();
          if (a >= 0) { seen[a] = 1;
            if (a === levels[lv].e) { lv++; ev.push({ t: 'good', x: 500, y: 500 });
              if (lv >= levels.length) { g.done = true; } else { m.load(levels[lv].M, levels[lv].s); banner = 70; } }
            else m.decide(); }
          g.score = MS(g.t); g.stats.moves = m.moves;
        };
        g.draw = (c, fx) => { const d = D(), C = d.C, l = levels[Math.min(lv, levels.length - 1)], M = l.M, L = l.L;
          d.bg(c, dark ? '#0a0c1e' : '#10183a', '#070a16', dark ? 'rgba(255,46,136,.12)' : 'rgba(41,224,255,.18)');
          floor(c, L, M, dark ? '#0c0f1f' : '#141b38');
          const px = cx(L, m.fx()), py = cy(L, m.fy());
          if (!dark) { walls(c, M, L, 0, 0, M.W - 1, M.H - 1, '#7fe9ff', 'rgba(41,224,255,.18)');
            d.circle(c, cx(L, l.s % M.W), cy(L, (l.s / M.W) | 0), L.cs * .28, 'rgba(198,255,61,.18)'); }
          else { walls(c, M, L, 0, 0, M.W - 1, M.H - 1, '#b18cff', 'rgba(139,92,255,.25)');
            const R = L.cs * 2.1, gr = c.createRadialGradient(px, py, R * .45, px, py, R);
            gr.addColorStop(0, 'rgba(6,7,16,0)'); gr.addColorStop(1, 'rgba(6,7,16,1)'); c.fillStyle = gr; c.fillRect(L.ox - 16, L.oy - 16, M.W * L.cs + 32, M.H * L.cs + 32);
            c.globalAlpha = .28; walls(c, M, L, 0, 0, M.W - 1, M.H - 1, '#b18cff', null, i => seen[i]); c.globalAlpha = 1;
            for (let i = 0; i < seen.length; i++) if (seen[i]) d.circle(c, cx(L, i % M.W), cy(L, (i / M.W) | 0), L.cs * .07, 'rgba(198,255,61,.35)'); }
          portal(c, cx(L, l.e % M.W), cy(L, (l.e / M.W) | 0), L.cs * .4, fx.t, false);
          player(c, px, py, L.cs * .34, m.face, fx.t);
          d.hud(c, dark ? 'Lights Out' : 'Maze ' + Math.min(lv + 1, levels.length) + '/' + levels.length, d.clock(g.score));
          if (banner > 0 || g.t < 50) { c.globalAlpha = Math.min(1, (banner || 50 - g.t) / 25); d.title(c, dark ? 'Find the portal!' : 'Maze ' + (lv + 1), 500, 520, 96, C.lime); c.globalAlpha = 1; }
        };
      } else if (vid === 'keys') {
        const W = 13, H = 11, M = maze(rng, W, H), s = corner(W, H), dS = bfs(M, s), N = W * H, T = 100;
        let dead = []; for (let i = 0; i < N; i++) if (i !== s && PC[M.c[i]] === 1 && dS[i] >= 6) dead.push(i);
        if (dead.length < 4) { dead = []; for (let i = 0; i < N; i++) if (dS[i] >= 6) dead.push(i); }
        const far = []; let mx = 0; for (let i = 0; i < N; i++) mx = Math.max(mx, dS[i]); for (let i = 0; i < N; i++) if (dS[i] >= mx * .5) far.push(i);
        const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
        let best = null, bd = 1e9;
        for (let tr = 0; tr < 40; tr++) {
          const ks = rng.shuffle(dead).slice(0, 3), e = rng.pick(far); if (ks.includes(e)) continue;
          const dk = ks.map(k => bfs(M, k)); let tour = 1e9;
          for (const p of perms) tour = Math.min(tour, dS[ks[p[0]]] + dk[p[0]][ks[p[1]]] + dk[p[1]][ks[p[2]]] + dk[p[2]][e]);
          if (Math.abs(tour - T) < bd) { bd = Math.abs(tour - T); best = { ks, e, tour }; }
        }
        const L = fit(W, H), m = mover(5), ctl = controls(m, () => L), got = [0, 0, 0];
        let have = 0, flash = 0; m.load(M, s);
        g.stats = { moves: 0, keys: 0, shortest: best.tour };
        g.step = inp => {
          if (g.done) return; g.t++; if (flash) flash--;
          ctl(inp);
          const a = m.step();
          if (a >= 0) {
            const k = best.ks.indexOf(a);
            if (k >= 0 && !got[k]) { got[k] = 1; have++; flash = 40; ev.push({ t: have === 3 ? 'good' : 'pop', x: cx(L, a % W), y: cy(L, (a / W) | 0) }); }
            if (a === best.e && have === 3) { g.done = true; ev.push({ t: 'good', x: 500, y: 500 }); } else m.decide();
          }
          g.score = MS(g.t); g.stats.moves = m.moves; g.stats.keys = have;
        };
        g.draw = (c, fx) => { const d = D(), C = d.C;
          d.bg(c, '#1c1438', '#0a0c18', 'rgba(255,176,32,.14)'); floor(c, L, M, '#191a36');
          walls(c, M, L, 0, 0, W - 1, H - 1, '#ffcf6b', 'rgba(255,176,32,.16)');
          portal(c, cx(L, best.e % W), cy(L, (best.e / W) | 0), L.cs * .4, fx.t, have < 3);
          best.ks.forEach((k, j) => { if (!got[j]) key(c, cx(L, k % W), cy(L, (k / W) | 0), L.cs * .36, fx.t); });
          player(c, cx(L, m.fx()), cy(L, m.fy()), L.cs * .34, m.face, fx.t);
          d.hud(c, 'Keys ' + have + '/3', d.clock(g.score), have === 3 ? 'Portal open!' : '');
          for (let j = 0; j < 3; j++) { c.globalAlpha = j < have ? 1 : .25; key(c, 330 + j * 60, 57, 22, 0); } c.globalAlpha = 1;
          if (g.t < 60) { c.globalAlpha = Math.min(1, (60 - g.t) / 25); d.title(c, 'Grab 3 keys!', 500, 520, 90, C.amber); c.globalAlpha = 1; }
          else if (flash && have === 3) { c.globalAlpha = flash / 40; d.title(c, 'Portal open!', 500, 520, 90, C.pink); c.globalAlpha = 1; }
        };
      } else {   /* gems */
        const W = 21, H = 21, N = W * H, M = maze(rng, W, H), s = (H >> 1) * W + (W >> 1), items = new Uint8Array(N), END = 60 * 60;
        const order = rng.shuffle(Array.from({ length: N }, (_, i) => i).filter(i => i !== s));
        for (let j = 0; j < 260; j++) items[order[j]] = 1;
        for (let j = 260; j < 268; j++) items[order[j]] = 2;
        const L = { cs: 100, ox: 20, oy: 110, camX: 0, camY: 0, vw: 960, vh: 870 };
        const m = mover(6);
        const cam = () => { L.camX = P.clamp(m.fx() * L.cs + L.cs / 2 - L.vw / 2, 0, W * L.cs - L.vw); L.camY = P.clamp(m.fy() * L.cs + L.cs / 2 - L.vh / 2, 0, H * L.cs - L.vh); return L; };
        const ctl = controls(m, cam);
        let pts = 0, gems = 0, stars = 0, left = 268; m.load(M, s);
        g.step = inp => {
          if (g.done) return; g.t++;
          ctl(inp);
          const a = m.step();
          if (a >= 0) {
            if (items[a]) { const star = items[a] === 2; items[a] = 0; left--; pts += star ? 50 : 10; if (star) { stars++; ev.push({ t: 'good', x: 500, y: 540 }); } else { gems++; if (gems % 3 === 0) ev.push({ t: 'pop' }); } }
            m.decide();
          }
          if (g.t >= END) g.done = true;
          g.score = pts; g.stats = { gems, stars, moves: m.moves };
        };
        g.draw = (c, fx) => { const d = D(), C = d.C; cam();
          d.bg(c, '#0e1a33', '#070b16', 'rgba(61,255,139,.12)');
          c.save(); d.rr(c, L.ox, L.oy, L.vw, L.vh, 24); c.fillStyle = '#111a30'; c.fill(); c.clip();
          const x0 = Math.max(0, Math.floor(L.camX / L.cs)), y0 = Math.max(0, Math.floor(L.camY / L.cs)), x1 = Math.min(W - 1, Math.floor((L.camX + L.vw) / L.cs)), y1 = Math.min(H - 1, Math.floor((L.camY + L.vh) / L.cs));
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if ((x + y) & 1) { c.fillStyle = 'rgba(255,255,255,.025)'; c.fillRect(L.ox + x * L.cs - L.camX, L.oy + y * L.cs - L.camY, L.cs, L.cs); }
          walls(c, M, L, x0, y0, x1, y1, '#6dffb0', 'rgba(61,255,139,.15)');
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const it = items[y * W + x]; if (!it) continue; const X = cx(L, x), Y = cy(L, y);
            if (it === 2) d.glow(c, C.amber, 24, () => d.star(c, X, Y, 32, '#ffd23f', fx.t * 1.5 + x));
            else gem(c, X, Y + Math.sin(fx.t * 3 + x + y) * 3, 15, (x * 7 + y * 3) % 3 === 0 ? C.pink : (x + y) % 2 ? C.cyan : C.violet); }
          player(c, cx(L, m.fx()), cy(L, m.fy()), 34, m.face, fx.t);
          c.restore();
          d.hud(c, pts.toLocaleString('en-US'), d.timeLeft(END - g.t), left + ' left');
          if (g.t < 60) { c.globalAlpha = Math.min(1, (60 - g.t) / 25); d.title(c, 'Grab the gems!', 500, 540, 90, C.lime); c.globalAlpha = 1; }
        };
      }
      return g;
    },
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
