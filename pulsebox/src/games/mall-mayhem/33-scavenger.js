// SUPERMARKET SWEEP (market): everyone gets a shopping list. Find the items in the aisles, carry them one at a time to
// your own checkout lane. Shove a carrier to make them drop their item. Finish a list for a bonus and a fresh list.
{
  const SV_NAMES = ['Bananas', 'Milk', 'Teddy', 'Sneaker', 'TV', 'Pizza', 'Duck', 'Cheese'];
  const SV_LANE_Y = 19.6, SVT = {};
  const svTeams = () => !!(G.match && G.match.teams);
  const svKey = p => svTeams() && p.team >= 0 ? 't' + p.team : '' + p.id;
  function svLaneX(i) { return 2.6 + i * 2.9; }
  // the lanes a player may check out at
  function svLanes(p) { const out = []; G.players.forEach((q, i) => { if (q === p || (svTeams() && q.team === p.team && p.team >= 0)) out.push(i); }); return out; }
  function svMyLane(p) { let best = 0, bd = 1e9; for (const i of svLanes(p)) { const d = dist(p.x, p.y, svLaneX(i), SV_LANE_Y); if (d < bd) { bd = d; best = i; } } return best; }
  function svNeeds(G, p, t) { const k = svKey(p), l = G.s.ls[k]; if (!l) return false; const i = l.indexOf(t); return i >= 0 && !(G.s.gt[k] & (1 << i)); }
  function svHeld(p) { return p.hold ? G.ents.find(e => e.k === 'sv_it' && e.by === p.id) : null; }
  function svNewList(G, k, r) {
    const pool = [0, 1, 2, 3, 4, 5, 6, 7], l = [];
    for (let i = 0; i < 3; i++) l.push(pool.splice((r() * pool.length) | 0, 1)[0]);
    G.s.ls[k] = l; G.s.gt[k] = 0;
  }
  // walkable floor spot in the aisles
  function svSpot(G) {
    const L = G.level;
    for (let i = 0; i < 60; i++) { const x = 2 + R() * 22, y = 2.2 + R() * 13.5; const [g] = groundAt(L, x, y, 2, .45, 3); if (g === 0 && !G.ents.some(e => e.k === 'sv_it' && dist(e.x, e.y, x, y) < 1.5)) return [x, y]; }
    return [12.5, 10.5];
  }
  function svSpawnItem(G) {
    // favour items that lists want and the floor lacks
    const want = new Array(8).fill(.3);
    for (const k in G.s.ls) G.s.ls[k].forEach((t, i) => { if (!(G.s.gt[k] & (1 << i))) want[t] += 1; });
    for (const e of G.ents) if (e.k === 'sv_it') want[e.t] = Math.max(.15, want[e.t] - .8);
    let sum = want.reduce((a, b) => a + b, 0), x = R() * sum, t = 0;
    for (; t < 7; t++) { x -= want[t]; if (x <= 0) break; }
    const [sx, sy] = svSpot(G);
    addEnt({ k: 'sv_it', x: sx, y: sy, z: 0, vx: 0, vy: 0, vz: 0, t, by: 0, cd: 0, sh: .35 });
  }
  function svGrab(p, e) { e.by = p.id; p.hold = e.id; G.netDirty = true; if (p.bot) setPose(p, 'carry', .3); }
  function svDrop(p, vx, vy) {
    const e = svHeld(p); p.hold = null; if (!e) return;
    e.by = 0; e.vx = vx; e.vy = vy; e.vz = 4; e.z = p.z + 1.4; e.cd = .8; G.netDirty = true;
  }
  // ---- bot path finding on the tile grid (a flow field toward one target tile) ----
  let svNav = null;
  function svNavGrid(L) {
    const g = new Uint8Array(L.w * L.h);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      let b = !L.at(x + .5, y + .5);
      if (!b) for (const bx of L.grid[x + y * L.w]) if (bx.solid && bx.z < 1 && bx.z + bx.h > .5 && bx.x < x + .7 && bx.x + bx.w > x + .3 && bx.y < y + .7 && bx.y + bx.d > y + .3) { b = true; break; }
      g[x + y * L.w] = b ? 1 : 0;
    }
    return g;
  }
  function svFlow(L, tx, ty) {
    const n = L.w * L.h, d = new Int16Array(n).fill(-1), q = new Int32Array(n);
    let h = 0, t = 0; const s = clamp(Math.floor(tx), 0, L.w - 1) + clamp(Math.floor(ty), 0, L.h - 1) * L.w;
    d[s] = 0; q[t++] = s;
    while (h < t) { const i = q[h++], x = i % L.w, y = (i / L.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h) continue; const j = nx + ny * L.w; if (d[j] >= 0 || svNav[j]) continue; d[j] = d[i] + 1; q[t++] = j; } }
    return d;
  }
  // if a bot hasn't got anywhere for a while, wiggle free
  function svStuck(G, p) {
    const B = p.bot_;
    if (B._ut > G.t) return { mx: Math.cos(B._ua), my: Math.sin(B._ua), jump: R() < .08 };
    if (!B._st || G.t - B._st > 1.2) { const moved = B._st ? dist(p.x, p.y, B._sx, B._sy) : 9; B._st = G.t; B._sx = p.x; B._sy = p.y; if (moved < .35 && Math.hypot(p.input.mx, p.input.my) > .3 && !p.frozen) { B._ut = G.t + .5 + R() * .4; B._ua = R() * TAU; B._ff = null; } }
    return null;
  }
  function svGo(G, p, tx, ty, o) {
    const B = p.bot_, L = G.level, key = Math.floor(tx) + Math.floor(ty) * L.w;
    if (dist(p.x, p.y, tx, ty) < 2.2) return botSeek(G, p, tx, ty, o);
    if (B._fk !== key || !B._ff) { B._fk = key; B._ff = svFlow(L, tx, ty); }
    const f = B._ff, px = Math.floor(p.x), py = Math.floor(p.y);
    let bx = tx, by = ty, bd = f[px + py * L.w] >= 0 ? f[px + py * L.w] : 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h) continue;
      const v = f[nx + ny * L.w]; if (v < 0) continue;
      if (dx && dy && (svNav[px + dx + py * L.w] || svNav[px + (py + dy) * L.w])) continue;
      if (v < bd) { bd = v; bx = nx + .5; by = ny + .5; }
    }
    return botSeek(G, p, bx, by, Object.assign({ noHop: true }, o));
  }
  defMG({
    id: 'scavenger', name: 'Supermarket Sweep', store: 'market',
    blurb: 'Grab everything on your shopping list before anyone else does!',
    how: 'Walk over items on YOUR list (top right) to pick them up, carry them to your checkout lane. Shove carriers to make them drop.',
    dur: 70, teams: true, shove: true, events: ['slippery', 'carts', 'double'],
    size: [27, 22], bg: ['#1f3a5c', '#8fd0ff'], actLabel: 'GRAB', scoreLabel: 'points',
    build(L, r, G) {
      arena(L, 1, 1, 25, 20, 'tile', '#dfe9f2', { stripe: '#3d8bff', wallH: 2 });
      L.fill(1, 17, 25, 4, 'marble');
      const goods = [['#ffd23f', '#ff9a2e', '#ffffff'], ['#ffffff', '#3d8bff', '#9fd8ff'], ['#ff5fa2', '#a46cff', '#c98b4a'], ['#3fd18c', '#ffd23f', '#ff9a2e']];
      let k = 0;
      for (const y of [4.6, 8.6, 12.6]) for (const [x, w] of [[3, 8], [14, 9]]) L.box({ x, y, w, d: .9, h: 1.6, col: '#f2e6d4', kind: 'shelf', goods: goods[k++ % 4] });
      L.box({ x: 4, y: 1.05, w: 6, d: .7, h: 1.9, kind: 'fridge' });
      L.box({ x: 16, y: 1.05, w: 6, d: .7, h: 1.9, kind: 'fridge' });
      L.box({ x: 1.05, y: 6, w: .7, d: 6, h: 1.7, kind: 'shelf', col: '#f2e6d4' });
      const n = Math.max(2, G.players.length);
      for (let i = 0; i < n; i++) {
        const x = svLaneX(i);
        L.box({ x: x + .75, y: 17.4, w: .8, d: 2.2, h: .9, col: '#5a6a8c', kind: 'counter', top: '#2b2640' });
        L.box({ x: x + .8, y: 17.45, w: .7, d: .5, z: .9, h: .55, col: '#c9d1ea', kind: 'plain' });
        L.spawns.push([x, SV_LANE_Y - 4]);
      }
      L.box({ x: 9, y: 1.02, w: 8, d: .3, z: 2.05, h: .9, col: '#3d8bff', kind: 'sign', text: 'SUPERMARKET SWEEP', solid: 0, noShadow: 1 });
      svNav = svNavGrid(finishLevel(L));
    },
    init(G, r) {
      G.s.ls = {}; G.s.gt = {}; G.s.dl = {};
      if (!G.host) return;
      const keys = new Set(G.players.map(svKey));
      for (const k of keys) svNewList(G, k, R);
      for (let i = 0; i < 10 + G.players.length * 2; i++) svSpawnItem(G);
    },
    update(G, dt) {
      const L = G.level, s = G.s;
      for (const e of G.ents) {
        if (e.k !== 'sv_it') continue;
        e.cd = Math.max(0, e.cd - dt);
        if (e.by) {
          const p = G.players.find(q => q.id === e.by);
          if (!p || p.out || p.hold !== e.id) { e.by = 0; e.vz = 1; continue; }
          e.x = p.x; e.y = p.y; e.z = p.z + 1.95;
          // check out
          if (p.y > SV_LANE_Y - 1.3 && svLanes(p).some(i => Math.abs(p.x - svLaneX(i)) < .9)) {
            const k = svKey(p), l = s.ls[k], idx = l ? l.indexOf(e.t) : -1;
            p.hold = null; e.dead = 1;
            if (idx >= 0 && !(s.gt[k] & (1 << idx))) {
              s.gt[k] |= 1 << idx; addScore(p, 4, SV_NAMES[e.t].toUpperCase());
              if (s.gt[k] === 7) { addScore(p, 6, 'LIST DONE!', '#3fe0b0'); confetti(p.x, p.y, 1.5, 40); svNewList(G, k, R); s.dl[k] = (s.dl[k] || 0) + 1; if (p.bot) setMood(p, 'cheer', 1.5); }
            } else addScore(p, 1, 'impulse buy');
            s.ck = { x: +p.x.toFixed(1), id: p.id, t: +mgTime().toFixed(2) };
            if (p.bot) setPose(p, 'cheer', .6);
            G.netDirty = true;
          }
          continue;
        }
        e.r = .3; e.hh = .5;
        moveBody(L, e, dt, { bounce: .3 });
        if (e.onGround) { e.vx *= 1 - 5 * dt; e.vy *= 1 - 5 * dt; if (e.z > .3) { const [sx, sy] = svSpot(G); e.x = sx; e.y = sy; e.z = 0; smoke(sx, sy, 0, 6); } }
        if (e.cd <= 0 && e.z < .6) for (const p of alive()) if (!p.hold && p.stun <= 0 && dist(p.x, p.y, e.x, e.y) < .65 && p.z < 1 && svNeeds(G, p, e.t)) { svGrab(p, e); break; }
      }
      if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => !e.dead); G.netDirty = true; }
      const want = 10 + G.players.length * 2;
      if (G.ents.filter(e => e.k === 'sv_it').length < want) svSpawnItem(G);
    },
    tick(G, dt) {
      const ck = G.s.ck;
      if (ck && ck.t !== SVT.ck) { SVT.ck = ck.t; const me = G.me; if (SVT.ck > 0) { if (me && ck.id === me.id) sfx('coin'); else sfxAt('coin', ck.x, SV_LANE_Y, { v: .5 }); burst(ck.x, SV_LANE_Y - .5, 1.2, 8, { type: 'receipt', speed: 2, up: 4, life: 1, g: .3 }); } }
      const me = G.me;
      if (me && G.s.ls) { const k = svKey(me), g = G.s.gt[k] || 0; if (SVT.k === k && SVT.g !== g && g === 0 && SVT.g) { sfx('fanfare'); confetti(me.x, me.y, 1.5, 30); } SVT.k = k; SVT.g = g; }
    },
    action(G, p) {
      if (svHeld(p)) return false;
      if (p.hold) p.hold = null;
      let best = null, bd = 1.25;
      for (const e of G.ents) if (e.k === 'sv_it' && !e.by && e.z < 1.5) { const d = dist(p.x, p.y, e.x, e.y) - (svNeeds(G, p, e.t) ? .3 : 0); if (d < bd) { bd = d; best = e; } }
      if (!best) return false;
      svGrab(p, best); if (p.local) sfx('ui'); return true;
    },
    onHit(G, p, q) { if (q.hold) { svDrop(q, Math.cos(p.face) * 3.5, Math.sin(p.face) * 3.5); pop(q.x, q.y, 2.3, 'DROPPED IT!', '#ffd23f', 14); } },
    onFall(G, p) { if (p.hold) svDrop(p, 0, 0); respawn(p); },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill || .7, held = svHeld(p);
      const un = svStuck(G, p); if (un) return un;
      if (held) { const i = svMyLane(p); return svGo(G, p, svLaneX(i), SV_LANE_Y + .3, { arrive: .5 }); }
      B.think -= dt;
      if (B.think <= 0) {
        B.think = .4 + (1 - sk) * .6; B.tg = null;
        let bd = 1e9;
        for (const e of G.ents) if (e.k === 'sv_it' && !e.by && svNeeds(G, p, e.t) && !(B.bl === e.id && B.blT > G.t)) { let d = dist(p.x, p.y, e.x, e.y) + Math.abs(e.y - p.y) * .6; for (const q of G.players) if (q !== p && !q.hold && dist(q.x, q.y, e.x, e.y) < d * .5) d += 4; if (d < bd) { bd = d; B.tg = ['i', e.id]; } }
        // a rival carrying something we need: go and shove them
        for (const q of G.players) { if (q === p || !q.hold || (svTeams() && q.team === p.team)) continue; const e = svHeld(q); if (!e) continue; const d = dist(p.x, p.y, q.x, q.y); if (d < 4.5 && (svNeeds(G, p, e.t) || R() < sk * .25) && d * 1.5 < bd) { bd = d * 1.5; B.tg = ['p', q.id]; } }
      }
      if (B.tg && B.tg[0] === 'i') {
        const e = entById(B.tg[1]);
        if (B.since !== B.tg[1]) { B.since = B.tg[1]; B.sinceT = G.t; }
        if (G.t - B.sinceT > 7) { B.bl = B.tg[1]; B.blT = G.t + 8; B.think = 0; B.tg = null; B.since = 0; }
        else if (e && !e.by) return svGo(G, p, e.x, e.y, { arrive: .3 }); else B.think = 0;
      }
      if (B.tg && B.tg[0] === 'p') { const q = G.players.find(x => x.id === B.tg[1]); if (q && q.hold) { const o = svGo(G, p, q.x + q.vx * .2, q.y + q.vy * .2); o.act = dist(p.x, p.y, q.x, q.y) < 1.3 && p.shoveCd <= 0; o.sprint = true; return o; } B.think = 0; }
      return botWander(G, p, dt);
    },
    prompt(G, me) {
      const h = svHeld(me);
      if (h) return svNeeds(G, me, h.t) ? `Take the ${SV_NAMES[h.t]} to your checkout!` : `Check out the ${SV_NAMES[h.t]} (+1) or shove someone`;
      for (const e of G.ents) if (e.k === 'sv_it' && !e.by && dist(me.x, me.y, e.x, e.y) < 1.25) return svNeeds(G, me, e.t) ? `Grab the ${SV_NAMES[e.t]}` : `Grab the ${SV_NAMES[e.t]} (not on your list)`;
      return '';
    },
    drawFloor(G, c) {
      const n = Math.max(2, G.players.length), me = G.me, mine = me ? svLanes(me) : [];
      for (let i = 0; i < n; i++) {
        const p = G.players[i], x = svLaneX(i), col = p ? (svTeams() && p.team >= 0 ? TEAM_COLS[p.team] : p.col) : '#888', on = mine.includes(i);
        c.fillStyle = rgba(col, on ? .55 + Math.sin(G.t * 5) * .15 : .3); c.beginPath(); pQuad(c, x - .8, SV_LANE_Y - 1.3, .01, 1.6, 2.6); c.fill();
        c.strokeStyle = col; c.lineWidth = on ? 3 : 1.5; c.stroke();
        if (p) floatText(c, on && me && !me.out ? 'YOU' : (p.name || '').split(' ')[0].slice(0, 8), x, SV_LANE_Y + .2, .02, 10, '#fff', shade(col, -.5));
      }
    },
    drawTop(G, c) {
      const me = G.me; if (!me || me.out || G.s.phase !== 'play') return;
      if (svHeld(me)) {
        const i = svMyLane(me), x = svLaneX(i), y = SV_LANE_Y, b = Math.abs(Math.sin(G.t * 5)) * .3;
        c.fillStyle = '#ffd23f'; c.strokeStyle = PAL.ink; c.lineWidth = 2; const sx = isoX(x, y), sy = isoY(x, y, 1.6 + b);
        c.beginPath(); c.moveTo(sx, sy + 12); c.lineTo(sx - 10, sy); c.lineTo(sx - 4, sy); c.lineTo(sx - 4, sy - 12); c.lineTo(sx + 4, sy - 12); c.lineTo(sx + 4, sy); c.lineTo(sx + 10, sy); c.closePath(); c.fill(); c.stroke();
      }
      // rings around items on my list
      for (const e of G.ents) if (e.k === 'sv_it' && !e.by && svNeeds(G, me, e.t)) { c.strokeStyle = `rgba(255,230,90,${.6 + Math.sin(G.t * 6) * .3})`; c.lineWidth = 2.5; ellipse(c, e.x, e.y, e.z + .02, .55, .55); c.stroke(); floatText(c, '!', e.x, e.y, e.z + 1.25 + Math.sin(G.t * 5 + e.id) * .1, 14, '#ffd23f'); }
    },
    hud(G, c) {
      const me = G.me; if (!me || G.s.phase !== 'play' && G.s.phase !== 'count') return;
      const k = svKey(me), l = G.s.ls && G.s.ls[k]; if (!l) return;
      const g = G.s.gt[k] || 0, w = 150, x0 = V.W - w - 14, y0 = 74;
      c.fillStyle = '#fff8ec'; rrect(c, x0, y0, w, 152, 10); c.fill(); c.strokeStyle = PAL.ink; c.lineWidth = 2; c.stroke();
      c.strokeStyle = 'rgba(61,139,255,.25)'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(x0 + 8, y0 + 56 + i * 32); c.lineTo(x0 + w - 8, y0 + 56 + i * 32); } c.stroke();
      c.font = "900 13px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = PAL.ink;
      c.fillText(svTeams() ? 'TEAM LIST' : 'MY LIST', x0 + w / 2, y0 + 14);
      c.font = "700 10px 'Baloo 2', sans-serif"; c.fillStyle = '#6a6290'; c.fillText(`lists done: ${G.s.dl[k] || 0}`, x0 + w / 2, y0 + 30);
      c.textAlign = 'left';
      l.forEach((t, i) => {
        const y = y0 + 56 + i * 32 - 12, done = g & (1 << i);
        c.globalAlpha = done ? .45 : 1; svIcon(c, t, x0 + 24, y + 2, 11); c.globalAlpha = 1;
        c.font = "800 14px 'Baloo 2', sans-serif"; c.fillStyle = done ? '#8a86a8' : PAL.ink; c.fillText(SV_NAMES[t], x0 + 44, y + 2);
        if (done) { c.strokeStyle = '#3fae4a'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(x0 + 38, y + 2); c.lineTo(x0 + w - 12, y + 2); c.stroke(); c.beginPath(); c.moveTo(x0 + w - 30, y); c.lineTo(x0 + w - 24, y + 7); c.lineTo(x0 + w - 12, y - 8); c.stroke(); }
      });
    }
  });
  // procedural item icons, drawn around (x, y) at size s (used in the world and on the list)
  function svIcon(c, t, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s / 10, s / 10); c.lineWidth = 1.4; c.strokeStyle = PAL.ink; c.lineJoin = 'round';
    c.beginPath();
    switch (t) {
      case 0: c.fillStyle = '#ffd23f'; for (const o of [-3, 0, 3]) { c.moveTo(-6 + o, -6); c.quadraticCurveTo(-8 + o, 6, 6 + o, 7); c.quadraticCurveTo(-3 + o, 2, -3 + o, -7); c.closePath(); } c.fill(); c.stroke(); c.fillStyle = '#7a5a1a'; c.fillRect(-6, -9, 4, 3); break;
      case 1: c.fillStyle = '#ffffff'; c.moveTo(-6, -2); c.lineTo(0, -9); c.lineTo(6, -2); c.lineTo(6, 9); c.lineTo(-6, 9); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#3d8bff'; c.fillRect(-6, 1, 12, 5); c.strokeRect(-6, 1, 12, 5); break;
      case 2: c.fillStyle = '#c98b4a'; c.arc(-6, -6, 3.5, 0, TAU); c.arc(6, -6, 3.5, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(0, 4, 7, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -3, 6, 0, TAU); c.fill(); c.stroke(); c.fillStyle = PAL.ink; c.fillRect(-3, -5, 2, 2); c.fillRect(1, -5, 2, 2); c.fillStyle = '#f2d2a8'; c.beginPath(); c.arc(0, -1, 2.4, 0, TAU); c.fill(); break;
      case 3: c.fillStyle = '#ff5fa2'; c.moveTo(-9, 4); c.lineTo(-8, -5); c.lineTo(-2, -5); c.lineTo(1, 0); c.lineTo(8, 2); c.lineTo(9, 6); c.lineTo(-9, 6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-9, 5, 18, 3); c.strokeRect(-9, 5, 18, 3); break;
      case 4: c.fillStyle = '#2b2640'; c.fillRect(-9, -7, 18, 13); c.strokeRect(-9, -7, 18, 13); c.fillStyle = '#5cc8f0'; c.fillRect(-7, -5, 14, 9); c.strokeStyle = '#2b2640'; c.lineWidth = 2; c.beginPath(); c.moveTo(-3, 6); c.lineTo(-5, 9); c.moveTo(3, 6); c.lineTo(5, 9); c.stroke(); break;
      case 5: c.fillStyle = '#ffcf6a'; c.moveTo(0, 9); c.lineTo(-8, -6); c.quadraticCurveTo(0, -10, 8, -6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e8572e'; for (const [a, b] of [[-2, -3], [2, 1], [0, 5], [3, -4]]) { c.beginPath(); c.arc(a, b, 1.7, 0, TAU); c.fill(); } break;
      case 6: c.fillStyle = '#ffd23f'; c.ellipse(1, 3, 8, 5, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(-3, -4, 4.5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ff9a2e'; c.beginPath(); c.moveTo(-7, -4); c.lineTo(-11, -3); c.lineTo(-7, -2); c.fill(); c.fillStyle = PAL.ink; c.fillRect(-4, -6, 2, 2); break;
      default: c.fillStyle = '#ffcf3a'; c.moveTo(-9, 6); c.lineTo(9, 6); c.lineTo(9, -1); c.lineTo(-9, -6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e0a800'; for (const [a, b] of [[-3, 1], [3, 3], [5, -1]]) { c.beginPath(); c.arc(a, b, 1.5, 0, TAU); c.fill(); }
    }
    c.restore();
  }
  ENTDRAW.sv_it = (c, e) => {
    let x = e.x, y = e.y, z = e.z;
    if (e.by) { const p = G.players.find(q => q.id === e.by); if (p) { x = p.x; y = p.y; z = p.z + 1.95; } }
    const bob = e.by ? 0 : Math.sin(G.t * 3 + e.id) * 2;
    if (!e.by) { c.fillStyle = 'rgba(255,255,255,.5)'; ellipse(c, x, y, z + .01, .38, .38); c.fill(); }
    svIcon(c, e.t, isoX(x, y), isoY(x, y, z) - 12 + bob, 13);
  };
}
