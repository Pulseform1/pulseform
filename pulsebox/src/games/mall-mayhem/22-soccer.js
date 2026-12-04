// BEACH BALL BLITZ (toys): soccer with a giant bouncy beach ball. The host simulates the ball; everyone kicks it by running
// into it or pressing E. Teams defend a goal each; in free-for-all any goal counts for whoever touched the ball last.
{
  const SC_W = 28, SC_H = 20, SC_X0 = 2, SC_X1 = 26, SC_Y0 = 2, SC_Y1 = 18, SC_GY0 = 6.6, SC_GY1 = 13.4, SC_CX = 14, SC_CY = 10, SC_R = .7;
  const scTeams = G => !!(G.match && G.match.teams);
  // where a player lines up for kick-off
  function scSpot(G, p) {
    if (scTeams(G) && p.team >= 0) {
      const mates = G.players.filter(q => q.team === p.team), k = mates.indexOf(p), n = mates.length;
      const row = k % 2, y = SC_CY + (n > 1 ? (k - (n - 1) / 2) * (9 / Math.max(1, n - 1)) * .9 : 0);
      return [p.team === 0 ? 10 - row * 3.5 : 18 + row * 3.5, clamp(y, 4, 16)];
    }
    const i = G.players.indexOf(p), n = G.players.length, a = i / n * TAU + .4;
    return [SC_CX + Math.cos(a) * 5.5, SC_CY + Math.sin(a) * 4.5];
  }
  // the goal a player shoots at: teams attack the other side, in free-for-all the nearer goal to the ball
  function scGoalFor(G, p, ball) {
    if (scTeams(G) && p.team >= 0) return p.team === 0 ? [SC_X1 + 1, SC_CY] : [SC_X0 - 1, SC_CY];
    return ball.x > SC_CX ? [SC_X1 + 1, SC_CY] : [SC_X0 - 1, SC_CY];
  }
  function scBall(G) { return G.ents.find(e => e.k === 'sb'); }
  function scNewBall(G, z = 5) {
    for (const e of G.ents.filter(e => e.k === 'sb')) delEnt(e);
    const a = R() * TAU, b = addEnt({ k: 'sb', x: SC_CX, y: SC_CY, z, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 1.2, vz: 0, r: SC_R, sh: .75, last: 0, spin: 0 });
    b._b = { x: b.x, y: b.y, z, vx: b.vx, vy: b.vy, vz: 0, r: SC_R, hh: SC_R * 2, onGround: false };
    b._prev = 0; return b;
  }
  function scTouch(G, b, p) { if (b.last !== p.id) { b._prev = b.last; b.last = p.id; } b._lt = G.t; }
  defMG({
    id: 'soccer', name: 'Beach Ball Blitz', store: 'toys',
    blurb: 'A giant beach ball, two goals and zero rules about being gentle.',
    how: 'Run into the ball to dribble · E kicks hard · SPACE for headers · score goals!',
    dur: 75, teams: true, shove: true, events: ['lowgrav', 'slippery'], size: [SC_W, SC_H], bg: ['#1d3f6e', '#3b7bd1'], actLabel: 'KICK', scoreLabel: 'goal points',
    build(L, r, G) {
      const tm = !!(G.match && G.match.teams);
      L.fill(SC_X0, SC_Y0, SC_X1 - SC_X0, SC_Y1 - SC_Y0, 'grass');
      L.fill(0, 7, 2, 6, 'rubber'); L.fill(SC_X1, 7, 2, 6, 'rubber');
      const wc = '#ffd23f', st = '#ff5fa2';
      // far walls tall, near walls low, with gaps at the goal mouths
      L.box({ x: SC_X0, y: SC_Y0 - .4, w: SC_X1 - SC_X0, d: .4, h: 1.5, col: wc, kind: 'wall', stripe: st });
      L.box({ x: SC_X0 - .4, y: SC_Y0 - .4, w: .4, d: 7 - SC_Y0 + .4, h: 1.5, col: wc, kind: 'wall', stripe: st });
      L.box({ x: SC_X0 - .4, y: 13, w: .4, d: SC_Y1 - 13 + .4, h: 1.5, col: wc, kind: 'wall', stripe: st });
      L.box({ x: SC_X0 - .4, y: SC_Y1, w: SC_X1 - SC_X0 + .8, d: .4, h: .5, col: wc, kind: 'wall' });
      L.box({ x: SC_X1, y: SC_Y0 - .4, w: .4, d: 7 - SC_Y0 + .4, h: .5, col: wc, kind: 'wall' });
      L.box({ x: SC_X1, y: 13, w: .4, d: SC_Y1 - 13 + .4, h: .5, col: wc, kind: 'wall' });
      // goals: see-through nets with a coloured frame
      for (const side of [0, 1]) {
        const col = tm ? TEAM_COLS[side] : side ? PAL.purple : PAL.mint, x0 = side ? SC_X1 : 0, back = side ? SC_X1 + 1.6 : 0;
        L.box({ x: back, y: 6.6, w: .4, d: 6.8, h: 2, kind: 'glass', col });
        L.box({ x: x0, y: 6.6, w: 2, d: .4, h: 2, kind: 'glass', col });
        L.box({ x: x0, y: 13, w: 2, d: .4, h: 2, kind: 'glass', col });
        L.box({ x: side ? SC_X1 : SC_X0 - .3, y: 6.6, w: .3, d: 6.8, z: 1.75, h: .25, kind: 'plain', col, noShadow: 1 });
      }
      // invisible tops so the ball never rests on a wall or a net
      for (const b of L.boxes.slice()) if (b.kind === 'wall' || b.kind === 'glass') L.box({ x: b.x, y: b.y, w: b.w, d: b.d, z: b.z + b.h, h: 6, hidden: 1, noCeil: 1 });
      // toys piled behind the far wall for colour
      for (let i = 0; i < 6; i++) L.box({ x: 4 + i * 3.6, y: 0, w: 1.2, d: 1.2, h: .6 + r() * .6, kind: 'ball', col: r.pick(['#ff9ec6', '#9fd8ff', '#fff1a8', '#c9a6ff']) });
      for (let i = 0; i < 8; i++) L.spawns.push([SC_CX + Math.cos(i / 8 * TAU) * 5, SC_CY + Math.sin(i / 8 * TAU) * 4]);
      L.scTeam = tm;
    },
    init(G) {
      G.s.gn = 0; G.s.cel = 0; G.s.ko = 0; G.s.gl = null; G.s.ts = [0, 0];
      for (const p of G.players) { const [x, y] = scSpot(G, p); p.x = x; p.y = y; p.face = Math.atan2(SC_CY - y, SC_CX - x); }
      if (G.host) scNewBall(G, 3);
      G._scGn = 0;
    },
    update(G, dt) {
      const s = G.s, L = G.level;
      let b = scBall(G); if (!b) b = scNewBall(G);
      const o = b._b;
      // celebration, then everyone back for kick-off
      if (s.cel > 0) {
        s.cel -= dt;
        if (s.cel <= 0) { s.cel = 0; for (const p of G.players) { if (p.out) continue; const [x, y] = scSpot(G, p); setPos(p, x, y, 0); p.face = Math.atan2(SC_CY - y, SC_CX - x); } scNewBall(G, 4); s.freeze = true; s.ko = .9; G.netDirty = true; }
      }
      if (s.ko > 0) { s.ko -= dt; if (s.ko <= 0) { s.ko = 0; s.freeze = false; sfx('go', { v: .6 }); } }
      // ball physics
      moveBody(L, o, dt, { bounce: .8, ballBounce: .72 });
      if (o.onGround) { const f = Math.exp(-.9 * dt); o.vx *= f; o.vy *= f; } else { const f = Math.exp(-.12 * dt); o.vx *= f; o.vy *= f; }
      // rounded corners: the ball rolls back out of them
      const cxn = o.x < SC_X0 + 1.8 ? 1 : o.x > SC_X1 - 1.8 ? -1 : 0, cyn = o.y < SC_Y0 + 1.8 ? 1 : o.y > SC_Y1 - 1.8 ? -1 : 0;
      if (cxn && cyn && o.z < 1) { o.vx += cxn * 9 * dt; o.vy += cyn * 9 * dt; }
      const spd = Math.hypot(o.vx, o.vy); if (spd > 22) { o.vx *= 22 / spd; o.vy *= 22 / spd; }
      if (o.landed > 4) sfxAt('boing', o.x, o.y, { v: .4, p: 1.3 });
      // players bump and dribble it
      if (!s.cel && !s.ko) for (const p of alive()) {
        const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), dz = o.z - p.z;
        if (d > p.r + SC_R + .05 || dz > 1.35 || dz < -1.3 || d < 1e-4) continue;
        const nx = dx / d, ny = dy / d, rel = (p.vx - o.vx) * nx + (p.vy - o.vy) * ny;
        o.x = p.x + nx * (p.r + SC_R + .06); o.y = p.y + ny * (p.r + SC_R + .06);
        if (rel > -.5) { const k = Math.max(0, rel) * 1.15 + 2; o.vx += nx * k; o.vy += ny * k; o.vz = Math.max(o.vz, dz > .5 ? 5 + Math.max(0, p.vz) * .5 : 1.2 + Math.max(0, rel) * .15); }
        if (dz > .6 && p.vz > 2) { o.vz = Math.max(o.vz, 7); o.vx += Math.cos(p.face) * 3; o.vy += Math.sin(p.face) * 3; if (b.last !== p.id || G.t - (b._lt || 0) > .4) pop(o.x, o.y, o.z + 1.5, 'HEADER!', '#fff', 14); }
        if (G.t - (b._lt || 0) > .25 || b.last !== p.id) sfxAt('boing', o.x, o.y, { v: .35, p: 1.1 + R() * .3 });
        scTouch(G, b, p);
      }
      b.x = o.x; b.y = o.y; b.z = o.z; b.vx = o.vx; b.vy = o.vy; b.vz = o.vz; b.spin += Math.hypot(o.vx, o.vy) * dt * .7;
      // goal?
      if (!s.cel && o.y > SC_GY0 + .1 && o.y < SC_GY1 - .1 && o.z < 1.6 && (o.x < SC_X0 - SC_R * .9 || o.x > SC_X1 + SC_R * .9)) {
        const side = o.x < SC_CX ? 0 : 1, sc = G.players.find(p => p.id === b.last), as = G.players.find(p => p.id === b._prev);
        let who = sc, own = false;
        if (scTeams(G)) {
          const team = 1 - side; s.ts[team]++;
          if (!sc || sc.team !== team) {
            own = !!sc; if (sc) addScore(sc, -3, false);
            who = nearestPlayer(o.x, o.y, p => p.team === team) || G.players.find(p => p.team === team);
          }
        }
        if (who) {
          addScore(who, 10, own ? 'OWN GOAL!' : 'GOAL!', '#ffd23f'); setMood(who, 'cheer', 3); setPose(who, 'cheer', 2.5);
          if (!own && as && as !== who && (!scTeams(G) || as.team === who.team)) addScore(as, 4, 'ASSIST');
        }
        if (sc && own) { setMood(sc, 'shock', 2.5); }
        s.gn++; s.cel = 2.6; s.gl = { n: who ? who.name : '', c: who ? (scTeams(G) ? TEAM_COLS[who.team] : who.col) : '#fff', own: own ? 1 : 0, x: side ? SC_X1 + 1 : SC_X0 - 1 };
        G.netDirty = true;
      }
    },
    tick(G, dt) {
      // goal celebration on every machine
      if ((G.s.gn || 0) !== (G._scGn || 0)) {
        G._scGn = G.s.gn;
        const gl = G.s.gl; if (gl) { for (let i = 0; i < 3; i++) confetti(gl.x, SC_CY + (i - 1) * 1.5, 1.5, 30); sfx('cheer'); sfx('horn'); shake(.45); flash(gl.c, .25); }
      }
      if (!G.host) { const b = scBall(G); if (b) b.spin = (b.spin || 0) + Math.hypot(b.vx || 0, b.vy || 0) * dt * .7; }
    },
    action(G, p) {
      const b = scBall(G); if (!b || G.s.cel) return false;
      const o = b._b, d = dist(p.x, p.y, o.x, o.y), dz = o.z - p.z;
      if (d > SC_R + 1.3 || dz > 1.6 || dz < -1.2) return false;
      let a;
      if (p.bot) { const g = scGoalFor(G, p, o); a = Math.atan2(g[1] - o.y, g[0] - o.x) + (R() - .5) * (1 - p.bot_.skill) * .7; }
      else { const ab = Math.atan2(o.y - p.y, o.x - p.x), df = ang(ab - p.face); a = p.face + df * .3; }
      const pw = 15 + (p.bot ? p.bot_.skill * 2 - 1 : 0);
      o.vx = Math.cos(a) * pw; o.vy = Math.sin(a) * pw; o.vz = 5.5;
      o.x = p.x + Math.cos(a) * (p.r + SC_R + .1); o.y = p.y + Math.sin(a) * (p.r + SC_R + .1);
      scTouch(G, b, p); setPose(p, 'push', .35);
      sparks(o.x, o.y, o.z + .7, 10, '#fff'); pop(o.x, o.y, o.z + 1.8, 'KICK!', '#fff', 13);
      if (p.local) { sfx('pop'); sfx('boing', { p: .8 }); shake(.15); } else sfxAt('boing', o.x, o.y, { p: .8 });
      return true;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill, b = scBall(G);
      if (!b || G.s.cel) return botWander(G, p, dt);
      const o = b._b, lead = .15 + sk * .25, bx = o.x + o.vx * lead, by = o.y + o.vy * lead;
      const g = scGoalFor(G, p, o);
      // team mode: the teammate nearest our own goal keeps it while the ball is in our half
      if (scTeams(G) && p.team >= 0) {
        const own = p.team === 0 ? SC_X0 : SC_X1, mates = G.players.filter(q => q.team === p.team && !q.out);
        const keeper = mates.length > 3 ? mates.reduce((a, q) => Math.abs(q.x - own) < Math.abs(a.x - own) ? q : a) : null;
        const inHalf = p.team === 0 ? o.x < SC_CX + 2 : o.x > SC_CX - 2;
        if (keeper === p && !(inHalf && dist(p.x, p.y, o.x, o.y) < 3.5)) {
          const kx = own + (p.team === 0 ? 1.6 : -1.6), ky = clamp(SC_CY + (o.y - SC_CY) * .4, SC_GY0 + .4, SC_GY1 - .4);
          return botSeek(G, p, kx, ky, { arrive: .8, sprint: true });
        }
      }
      // only the two nearest chase the ball; the rest spread out ahead of it, ready for a pass or a rebound
      const rivals = G.players.filter(q => !q.out && q !== p && (!scTeams(G) || q.team === p.team));
      const myD = dist(p.x, p.y, o.x, o.y), closer = rivals.filter(q => dist(q.x, q.y, o.x, o.y) < myD).length;
      if (closer >= 2 && myD > 2.5) {
        const sg = p.id % 2 ? 1 : -1, fx = o.x + (g[0] - o.x) * .45, fy = clamp(o.y + (g[1] - o.y) * .45 + sg * (2.5 + (p.id % 3)), SC_Y0 + 1, SC_Y1 - 1);
        return botSeek(G, p, clamp(fx, SC_X0 + 1, SC_X1 - 1), fy, { arrive: 1.2 });
      }
      const ux0 = g[0] - bx, uy0 = g[1] - by, ul = Math.hypot(ux0, uy0) || 1, ux = ux0 / ul, uy = uy0 / ul;
      const rx = p.x - bx, ry = p.y - by, along = rx * ux + ry * uy, side = -rx * uy + ry * ux;
      const d = Math.hypot(rx, ry);
      let tx, ty, act = false;
      if (along < -.2 && Math.abs(side) < .9 + sk * .2) {
        // lined up behind the ball: charge through it
        tx = bx + ux * 1.5; ty = by + uy * 1.5;
        act = d < SC_R + 1.2 && R() < .08 + sk * .15;
      } else {
        // get round behind the ball without pushing it the wrong way
        const bk = SC_R + 1.1, px = bx - ux * bk, py = by - uy * bk;
        if (along > -.4 && d < 2.6) { const sg = side >= 0 ? 1 : -1; tx = px - uy * sg * 1.6; ty = py + ux * sg * 1.6; }
        else { tx = px; ty = py; }
        if (d < SC_R + 1.1 && along < .35 && R() < .05 + .1 * sk) act = true;
      }
      tx = clamp(tx, SC_X0 + .4, SC_X1 - .4); ty = clamp(ty, SC_Y0 + .4, SC_Y1 - .4);
      const out = botSeek(G, p, tx, ty, { sprint: d > 3 || along < -.2 });
      out.jump = o.z > .9 && d < 2 && o.vz < 0 && R() < sk * .1;
      out.act = act;
      return out;
    },
    onHit(G, p, q) { if (scTeams(G) && p.team === q.team && p.team >= 0) return false; },
    drawFloor(G, c) {
      // pitch markings
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.beginPath();
      pQuad(c, SC_X0 + .15, SC_Y0 + .15, .01, SC_X1 - SC_X0 - .3, SC_Y1 - SC_Y0 - .3);
      c.moveTo(isoX(SC_CX, SC_Y0 + .15), isoY(SC_CX, SC_Y0 + .15)); c.lineTo(isoX(SC_CX, SC_Y1 - .15), isoY(SC_CX, SC_Y1 - .15));
      pQuad(c, SC_X0 + .15, 5, .01, 3.5, 10); pQuad(c, SC_X1 - 3.65, 5, .01, 3.5, 10); c.stroke();
      ellipse(c, SC_CX, SC_CY, .01, 2.6, 2.6); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.18)';
      for (const [x, y] of [[SC_X0, SC_Y0], [SC_X1, SC_Y0], [SC_X0, SC_Y1], [SC_X1, SC_Y1]]) { c.beginPath(); pQuad(c, Math.min(x, x === SC_X0 ? x : x - 1.8), Math.min(y, y === SC_Y0 ? y : y - 1.8), .01, 1.8, 1.8); c.fill(); }
      c.fillStyle = '#fff'; ellipse(c, SC_CX, SC_CY, .01, .15, .15); c.fill();
      // team colours on each half
      if (G.level.scTeam) for (const t of [0, 1]) { c.fillStyle = rgba(TEAM_COLS[t], .12); c.beginPath(); pQuad(c, t ? SC_CX : SC_X0, SC_Y0, .01, SC_CX - SC_X0, SC_Y1 - SC_Y0); c.fill(); }
    },
    drawTop(G, c) {
      // a marker under the ball when it flies high
      const b = scBall(G); if (!b || b.z < 1.5) return;
      c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; ellipse(c, b.x, b.y, .02, .5, .5); c.stroke();
    },
    hud(G, c) {
      const s = G.s;
      if (scTeams(G) && s.ts) {
        const x = 92, y = 104;
        c.fillStyle = 'rgba(30,23,64,.75)'; rrect(c, x - 70, y - 22, 140, 38, 12); c.fill();
        c.font = "900 26px 'Lilita One', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = TEAM_COLS[0]; c.fillText(s.ts[0], x - 36, y - 2); c.fillStyle = TEAM_COLS[1]; c.fillText(s.ts[1], x + 36, y - 2); c.fillStyle = '#fff'; c.fillText(':', x, y - 4);
      }
      if (s.cel > 0 && s.gl) {
        const k = clamp((2.6 - s.cel) * 4, 0, 1), sz = 70 * (.6 + .4 * k) + Math.sin(G.t * 12) * 3;
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
        c.font = `900 ${sz | 0}px 'Lilita One', sans-serif`; c.lineWidth = 10; c.strokeStyle = PAL.ink; c.strokeText(s.gl.own ? 'OWN GOAL!' : 'GOAL!', V.W / 2, V.H * .3); c.fillStyle = s.gl.c; c.fillText(s.gl.own ? 'OWN GOAL!' : 'GOAL!', V.W / 2, V.H * .3);
        if (s.gl.n) { c.font = "800 22px 'Baloo 2', sans-serif"; c.lineWidth = 6; c.strokeText(s.gl.own ? `${s.gl.n}'s team gets the point` : `${s.gl.n} scores!`, V.W / 2, V.H * .3 + 52); c.fillStyle = '#fff'; c.fillText(s.gl.own ? `${s.gl.n}'s team gets the point` : `${s.gl.n} scores!`, V.W / 2, V.H * .3 + 52); }
      }
    },
    prompt(G, me) { const b = scBall(G); return b && dist(me.x, me.y, b.x, b.y) < SC_R + 1.3 ? 'Kick!' : ''; }
  });
  ENTDRAW.sb = (c, e) => {
    const [sx, sy, pr] = isoBall(c, e.x, e.y, e.z, e.r || SC_R, '#ffffff');
    const sp = e.spin || 0, cols = ['#ff5fa2', '#3d8bff', '#ffd23f', '#3fe0b0'];
    for (let i = 0; i < 4; i++) {
      const a = sp + i * TAU / 4, w = Math.cos(a);
      if (w < -.2) continue;
      c.fillStyle = cols[i]; c.beginPath(); c.ellipse(sx + Math.sin(a) * pr * .55, sy, Math.max(1, pr * .32 * Math.max(.15, w)), pr * .92, 0, 0, TAU); c.fill();
    }
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(sx, sy - pr * .82, pr * .2, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(sx - pr * .35, sy - pr * .4, pr * .22, pr * .14, -.6, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,23,64,.45)'; c.lineWidth = 1.5; c.beginPath(); c.arc(sx, sy, pr, 0, TAU); c.stroke();
  };
}
