// SHOWROOM SCRAMBLE (furniture): a long obstacle course over the void. Bouncy beds, sofa stairs, a conveyor rug under
// swinging lamps, sliding coffee tables, narrow bookshelf beams and trampolines to the finish. Falls respawn at your checkpoint.
// Lamps and sliding tables move from mgTime() on every machine; each machine knocks its own player (and the host its bots).
{
  // checkpoints: respawn point and the box you must reach [x0, y0, x1, y1]
  const OB_CP = [
    { x: 3.5, y: 4.5, r: [0, 0, 0, 0] },
    { x: 22.2, y: 4.5, r: [20.5, 2, 24, 7] },
    { x: 35.5, y: 10, r: [33, 8, 38, 12.5] },
    { x: 22, y: 15.5, r: [20, 13, 24, 18] },
    { x: 4.2, y: 15.5, r: [1, 13, 8.5, 18] },
    { x: 21, y: 26.5, r: [19, 24, 23, 29] },
    { x: 36, y: 26.5, r: [34, 24, 39, 29] }
  ];
  const OB_FIN = [40, 30, 24, 19, 15, 12, 10, 8], OB_LAST = OB_CP.length - 1;
  // the sliding coffee tables over the second gap
  const OB_PLAT = [[18.2, 0], [14.6, 2.1], [11, 4.2]];
  // swinging lamps: x, centre y, swing, phase
  const OB_LAMP = [[31.5, 15.5, 2.2, 0], [28.5, 15.5, 2.2, 2.1], [25.5, 15.5, 2.2, 4.2], [12.2, 25.5, 1.8, 1]];
  // the route bots follow; 'p0'.. waits for and rides a sliding table; index of the first waypoint after each checkpoint
  const OB_WP = [[7.4, 4.5], [10.75, 4.5], [14.75, 3.45], [17.9, 5.55], [21.5, 4.5], [24.7, 4.5], [26.2, 4.5], [27.7, 4.5], [29.2, 4.5], [31.5, 4.5], [35.5, 5], [35.5, 10.5], [35, 15.5],
    [33, 15.5, 'L'], [24, 15.5, 'L'], [20.6, 15.5], ['p0'], ['p1'], ['p2'], [7.5, 15.5], [3.6, 15.5], [3.6, 21], [3.6, 26.5], [6.3, 26.5], [9.6, 26.5], [11, 25.5, 'L'], [13.5, 25.5, 'L'], [15, 27], [18, 27],
    [20.5, 26.5], [23.4, 26.75], [25.25, 26.75], [29.25, 26.25], [33, 26.5], [37.5, 26.5]];
  const OB_CPWP = [0, 5, 12, 16, 21, 30, 34];
  const obLampPos = (l, T) => [l[0], l[1] + Math.sin(T * 1.6 + l[3]) * l[2], Math.cos(T * 1.6 + l[3])];
  BOXDRAW.oblamp = (c, s, b) => {
    const x = b.x + .5, y = b.y + .5, px = isoX(x, b.py), py = isoY(x, b.py, 5), lx = isoX(x, y), ly = isoY(x, y, 1.35);
    c.strokeStyle = '#4a4f6e'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, py); c.lineTo(lx, ly); c.stroke();
    // shade, bulb and glow
    c.fillStyle = 'rgba(255,230,140,.3)'; c.beginPath(); c.ellipse(lx, ly + 40, 30, 15, 0, 0, TAU); c.fill();
    c.fillStyle = b.col; c.beginPath(); c.moveTo(lx - 9, ly - 4); c.lineTo(lx + 9, ly - 4); c.lineTo(lx + 24, ly + 26); c.lineTo(lx - 24, ly + 26); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(30,23,64,.6)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = shade(b.col, -.25); c.fillRect(lx - 24, ly + 22, 48, 4);
    c.fillStyle = '#fff6c0'; c.beginPath(); c.ellipse(lx, ly + 28, 11, 5, 0, 0, TAU); c.fill();
  };
  function obInLamps(G, p, dt) {
    const T = mgTime();
    p._lampT = Math.max(0, (p._lampT || 0) - dt);
    if (p._lampT > 0 || p.out || p.z > 1.3) return;
    for (const l of OB_LAMP) {
      const [x, y, v] = obLampPos(l, T);
      if (Math.abs(p.x - x) < .75 && Math.abs(p.y - y) < .75) {
        p._lampT = 1;
        knock(p, (l[1] > 20 ? 0 : 3), Math.sign(v || 1) * 7.5, .6, 5);
        sparks(x, y, .9, 10, '#fff6c0');
        if (p.local) { sfx('crash', { v: .5 }); pop(x, y, 2, 'BONK!', '#ffd23f', 16); }
        return;
      }
    }
  }
  defMG({
    jumpAid: true, zoom: 0.8, id: 'obstacle', name: 'Showroom Scramble', store: 'furniture',
    blurb: 'Race the furniture obstacle course: bouncy beds, swinging lamps and a long drop.',
    how: 'SPACE jumps · beds bounce you high · dodge the lamps · falls send you to your checkpoint',
    dur: 75, teams: true, shove: true, events: ['lowgrav'], size: [40, 31], bg: ['#2b1f4f', '#6b4a8f'], actLabel: 'SHOVE', scoreLabel: 'course points',
    build(L, r) {
      L.killZ = -5;
      // lane A: start, beds over the void, sofa stairs up to a table
      L.fill(1, 2, 7, 5, 'red'); L.fill(20, 2, 13, 5, 'wood');
      L.box({ x: 9.5, y: 3.25, w: 2.5, d: 2.5, h: .5, kind: 'mattress', col: '#ff9ec6', bounce: 1.1, pillow: 1 });
      L.box({ x: 13.5, y: 2.2, w: 2.5, d: 2.5, h: .5, kind: 'mattress', col: '#9fd8ff', bounce: 1.1, pillow: 1 });
      L.box({ x: 16.8, y: 4.3, w: 2.2, d: 2.5, h: .5, kind: 'mattress', col: '#fff1a8', bounce: 1.1, pillow: 1 });
      const sofa = ['#e07a5f', '#3d8bff', '#3fd18c', '#a46cff'];
      for (let i = 0; i < 4; i++) L.box({ x: 24 + i * 1.5, y: 2, w: 1.5, d: 5, h: .55 * (i + 1), kind: 'plain', col: sofa[i], top: shade(sofa[i], .3) });
      L.box({ x: 30, y: 2, w: 3, d: 5, h: 2.2, kind: 'plain', col: '#b0703a', top: '#d9a066' });
      // turn: down to lane B
      L.fill(33, 2, 5, 16, 'wood');
      // lane B: the conveyor rug under swinging lamps, then sliding tables over a gap
      L.fill(24, 13, 9, 5, 'carpet'); L.fill(20, 13, 4, 5, 'wood'); L.fill(1, 13, 7.5, 5, 'wood');
      L.obRug = [24, 13, 33, 18];
      OB_PLAT.forEach(([x], i) => L.dynBox({ x: x - 1.1, y: 14.4, w: 2.2, d: 2.2, h: .35, z: -.05, kind: 'plain', col: ['#ffb020', '#22c3d8', '#ff5fa2'][i], top: '#fff1d6', obi: i }));
      // turn 2, then lane C: bookshelf beams, trampolines and the finish
      L.fill(1, 18, 5, 11, 'wood'); L.fill(19, 24, 4, 5, 'wood'); L.fill(32, 24, 7, 5, 'gold');
      L.box({ x: 6, y: 26, w: 4, d: 1, h: .8, kind: 'shelf', col: '#8a5cff' });
      L.box({ x: 10, y: 25, w: 4.5, d: 1, h: .8, kind: 'shelf', col: '#c96b3c' });
      L.box({ x: 14.5, y: 26.5, w: 4.5, d: 1, h: .8, kind: 'shelf', col: '#22b8c8' });
      L.box({ x: 24, y: 25.5, w: 2.5, d: 2.5, h: .5, kind: 'mattress', col: '#b6ef3a', bounce: 1.25, pillow: 1 });
      L.box({ x: 28, y: 25, w: 2.5, d: 2.5, h: .5, kind: 'mattress', col: '#ffd23f', bounce: 1.25, pillow: 1 });
      // finish arch
      L.box({ x: 34, y: 23.6, w: .4, d: .4, h: 2.6, kind: 'pillar', col: '#ffd23f' });
      L.box({ x: 34, y: 29, w: .4, d: .4, h: 2.6, kind: 'pillar', col: '#ffd23f' });
      L.box({ x: 34, y: 23.6, w: .4, d: 5.8, z: 2.6, h: .7, kind: 'sign', col: PAL.pink, text: 'FINISH', textSide: 'x', noShadow: 1 });
      // lamps (no physics, drawn in depth order)
      OB_LAMP.forEach((l, i) => L.dynBox({ x: l[0] - .5, y: l[1] - .5, w: 1, d: 1, h: 1, solid: 0, ghost: 1, kind: 'oblamp', col: ['#ff9a2e', '#3fe0b0', '#ff5fa2', '#ffd23f'][i], py: l[1], li: i }));
      // decor along the start
      L.box({ x: 1.2, y: 2.2, w: 1, d: 1, h: 1.2, kind: 'plant' });
      for (let i = 0; i < 8; i++) L.spawns.push([2.6 + (i >> 1) * 1.2, i & 1 ? 5.6 : 3.4]);
    },
    init(G) {
      G.s.cp = {}; G.s.fin = 0; G.s.fo = {};
      for (const p of G.players) { G.s.cp[p.id] = 0; p.bot_.wp = 0; p.bot_.wait = 0; if (p.bot && G.host) p.speedMul = .8 + .2 * p.bot_.skill; }
    },
    update(G, dt) {
      const s = G.s;
      for (const p of alive()) {
        const c = s.cp[p.id] || 0; if (c >= OB_LAST) continue;
        const n = OB_CP[c + 1], rr = n.r;
        if (p.x < rr[0] || p.x > rr[2] || p.y < rr[1] || p.y > rr[3] || p.z < -.5) continue;
        s.cp[p.id] = c + 1; G.netDirty = true;
        if (c + 1 === OB_LAST) {
          const pl = ++s.fin; s.fo[p.id] = pl;
          addScore(p, 5 + OB_FIN[pl - 1], pl === 1 ? 'WINNER!' : 'FINISHED!', '#ffd23f');
          setMood(p, 'cheer', 4); setPose(p, 'cheer', 3); confetti(p.x, p.y, 1.5, 50);
          if (p.local) sfx('win'); else sfxAt('fanfare', p.x, p.y);
          if (pl === 1 && s.time > 20) { s.time = 20; s.hurry = 1; }
        } else {
          addScore(p, 5, 'CHECKPOINT');
          if (p.local) sfx('ding'); else sfxAt('ding', p.x, p.y, { v: .4 });
          burst(n.x, n.y, .3, 14, { type: 'star', col: ['#ffd23f', '#fff'], speed: 2.5, up: 4, life: .7, size: 4 });
        }
      }
      if (G.players.every(p => p.out || (s.cp[p.id] || 0) >= OB_LAST)) s.done = true;
    },
    tick(G, dt) {
      const L = G.level, T = mgTime();
      // sliding tables
      for (const b of L.dyn) {
        if (b.obi != null) { const ny = 15.5 + Math.sin(T * 1.25 + OB_PLAT[b.obi][1]) * 2.2 - 1.1; b.dy = ny - b.y; b.dx = 0; b.y = ny; }
        else if (b.li != null) { const [, y] = obLampPos(OB_LAMP[b.li], T); b.y = y - .5; }
      }
      // the rug pulls you back, the lamps knock you about: each machine handles the players it simulates
      const rug = L.obRug;
      for (const p of G.players) {
        if (!(p.local || (p.bot && G.host)) || p.out || G.s.freeze) continue;
        if (p.onGround && !p.ground && p.x > rug[0] && p.x < rug[2] && p.y > rug[1] && p.y < rug[3]) p.x += 3.3 * dt;
        obInLamps(G, p, dt);
      }
      if (G.s.hurry && !G._obH) { G._obH = 1; banner('WE HAVE A WINNER!', '20 seconds to cross the line', '#ffd23f'); }
      if (!G.s.hurry) G._obH = 0;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill, L = G.level, T = mgTime();
      if (B.wp >= OB_WP.length) return { mx: 0, my: 0 };
      const w = OB_WP[B.wp];
      // riding the sliding tables: wait until the next one lines up, then hop
      if (typeof w[0] === 'string') {
        const i = +w[0][1], pl = L.dyn.find(b => b.obi === i), cx_ = pl.x + 1.1, cy_ = pl.y + 1.1;
        if (p.onGround && p.ground === pl) { B.wp++; B.wait = 0; return { mx: 0, my: 0 }; }
        const tol = .55 + (1 - sk) * 1.2;
        if (p.onGround && p.ground && p.ground.obi != null && Math.abs(cy_ - p.y) > tol) return { mx: 0, my: 0 };
        if (p.onGround && Math.abs(cy_ - p.y) > tol && B.wait < 6) { B.wait += dt; const o = botSeek(G, p, p.x, cy_, {}); o.mx *= .15; o.my *= .5; o.jump = false; o.sprint = false; return o; }
        const o = botSeek(G, p, cx_, cy_, { sprint: false });
        if (p.onGround && dist(p.x, p.y, cx_, cy_) < 3.4) o.jump = true;
        return o;
      }
      // walking the route
      const tx = w[0], ty = w[1];
      if (dist(p.x, p.y, tx, ty) < (w[2] === 'L' ? 1 : .7)) { B.wp++; return botSeek(G, p, tx, ty, {}); }
      // under the lamps: wait for a gap
      if (w[2] === 'L' && (B.lampOk = R() < .02 ? R() < .75 + sk * .25 : B.lampOk !== false)) {
        for (const l of OB_LAMP) {
          const [lx, ly, v] = obLampPos(l, T), dir = Math.sign(tx - p.x), ahead = (lx - p.x) * dir, off = ly - l[1];
          if (ahead > -.2 && ahead < 1.7 && (Math.abs(off) < 1.1 || (Math.abs(off) < 1.8 && off * v < 0))) { const o = botSeek(G, p, p.x - dir, l[1], {}); o.mx *= .05; o.my *= .4; o.jump = false; o.sprint = false; return o; }
        }
      }
      const o = botSeek(G, p, tx, ty, { sprint: dist(p.x, p.y, tx, ty) > 2.5 || w[2] === 'L' });
      // on the beams take it slow
      if (p.x > 5.5 && p.x < 19 && p.y > 24) { o.mx *= .7; o.my *= .7; o.sprint = false; }
      if (o.jump && !p.onGround) o.jump = false;
      return o;
    },
    onHit(G, p, q) { if (G.match && G.match.teams && p.team === q.team && p.team >= 0) return false; },
    onFall(G, p) {
      const c = G.s.cp[p.id] || 0, cp = OB_CP[c];
      setPos(p, cp.x, cp.y, 1.2); p.spawnT = 1;
      if (p.bot) { p.bot_.wp = OB_CPWP[c]; p.bot_.wait = 0; }
      if (p.local) { sfx('whoosh'); G.camSnap = true; } else sfxAt('whoosh', cp.x, cp.y, { v: .4 });
      smoke(cp.x, cp.y, 0, 10);
    },
    drawFloor(G, c) {
      const L = G.level, t = G.t;
      // conveyor rug stripes sliding backwards
      const rug = L.obRug, ph = (t * 3.3) % 1.5;
      c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath();
      for (let x = rug[0] + ph; x < rug[2] - .4; x += 1.5) pQuad(c, x, rug[1] + .15, .01, .4, rug[3] - rug[1] - .3);
      c.fill();
      c.fillStyle = 'rgba(255,210,63,.8)';
      for (let x = rug[0] + 1 + ph; x < rug[2]; x += 3) { c.beginPath(); const y = (rug[1] + rug[3]) / 2; c.moveTo(isoX(x + .6, y), isoY(x + .6, y, .01)); c.lineTo(isoX(x, y - .5), isoY(x, y - .5, .01)); c.lineTo(isoX(x, y + .5), isoY(x, y + .5, .01)); c.closePath(); c.fill(); }
      // start and finish lines, and checkpoint flags on the floor
      for (let j = 0; j < 10; j++) { c.fillStyle = j % 2 ? '#1e1740' : '#fff'; c.beginPath(); pQuad(c, 7.4, 2 + j * .5, .01, .3, .5); c.fill(); c.fillStyle = j % 2 ? '#fff' : '#1e1740'; c.beginPath(); pQuad(c, 34.2, 24 + j * .5, .01, .3, .5); c.fill(); }
      const me = G.me, mc = me && G.s.cp ? G.s.cp[me.id] || 0 : 0;
      for (let i = 1; i < OB_LAST; i++) { const cp = OB_CP[i]; c.strokeStyle = i <= mc ? 'rgba(63,224,176,.9)' : 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.setLineDash([8, 6]); ellipse(c, cp.x, cp.y, .01, .9, .9); c.stroke(); c.setLineDash([]); }
    },
    drawTop(G, c) {
      // a flag over each checkpoint (green once you have it)
      const me = G.me, mc = me && G.s.cp ? G.s.cp[me.id] || 0 : 0;
      for (let i = 1; i < OB_LAST; i++) {
        const cp = OB_CP[i], x = isoX(cp.x, cp.y), y = isoY(cp.x, cp.y, 0);
        c.strokeStyle = '#4a4f6e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 62); c.stroke();
        c.fillStyle = i <= mc ? '#3fe0b0' : '#ffd23f'; c.beginPath(); c.moveTo(x, y - 62); c.lineTo(x + 20 + Math.sin(G.t * 5 + i) * 2, y - 55); c.lineTo(x, y - 48); c.closePath(); c.fill();
      }
    },
    hud(G, c) {
      const me = G.me; if (!me || !G.s.cp || G.s.phase !== 'play') return;
      const cp = G.s.cp[me.id] || 0, fo = G.s.fo && G.s.fo[me.id];
      c.fillStyle = 'rgba(30,23,64,.72)'; rrect(c, 18, V.H - 84, 210, 60, 12); c.fill();
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillStyle = '#fff'; c.font = "900 20px 'Lilita One', sans-serif"; c.fillText(fo ? `FINISHED #${fo}!` : `CHECKPOINT ${cp} / ${OB_LAST - 1}`, 30, V.H - 56);
      for (let i = 0; i < OB_LAST; i++) { c.fillStyle = i < cp ? '#3fe0b0' : 'rgba(255,255,255,.25)'; rrect(c, 30 + i * 30, V.H - 44, 26, 8, 4); c.fill(); }
    }
  });
}
