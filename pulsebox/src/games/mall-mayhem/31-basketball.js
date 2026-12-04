// BASKET CASE (supermarket): grab fruit from the produce racks and shoot it into shopping-basket hoops.
// Stand still or jump-shoot for better aim, sink long shots for 3, hit the basket on the rolling cart for 4. Shove to steal.
{
  const BB_HOOPS = [{ x: 2.3, y: 11, z: 3, pts: 2 }, { x: 11, y: 2.3, z: 3, pts: 2 }];
  const BB_FRUIT = [['#ff8a2e', '#7a3300'], ['#4fbf4a', '#1f6e2a'], ['#ffd23f', '#c98a00'], ['#ff5fa2', '#9a2c52']];
  const BB_RACKS = [[17.5, 2], [2, 17.5], [17.5, 17.5]];
  const bbCart = t => [12.5 + Math.cos(t * .45) * 4.2, 12.5 + Math.sin(t * .45) * 4.2];
  // the three targets: two fixed hoops and the cart, at time t
  function bbTargets(t) { const c = bbCart(t); return [BB_HOOPS[0], BB_HOOPS[1], { x: c[0], y: c[1], z: 2.5, pts: 4, cart: 1 }]; }
  function bbHeld(p) { return p.hold ? G.ents.find(e => e.k === 'bb_ball' && e.by === p.id) : null; }
  function bbCount() { let n = 0; for (const e of G.ents) if (e.k === 'bb_ball') n++; return n; }
  function bbNewBall(x, y, z, fr) { return addEnt({ k: 'bb_ball', x, y, z, vx: 0, vy: 0, vz: 0, by: 0, fl: 0, fr: fr == null ? R.int(4) : fr, sh: .3, cd: 0 }); }
  function bbGrab(p, e) { e.by = p.id; e.fl = 0; p.hold = e.id; G.netDirty = true; if (p.local) sfx('ui'); if (p.bot) setPose(p, 'carry', .3); }
  function bbDrop(p, vx, vy) {
    const e = bbHeld(p); p.hold = null; if (!e) return;
    e.by = 0; e.fl = 0; e.vx = vx; e.vy = vy; e.vz = 4; e.z = p.z + 1.6; e.cd = .5; G.netDirty = true;
  }
  // pick the basket you're facing
  function bbAim(p) {
    const T = bbTargets(mgTime()); let best = null, bs = 1e9;
    for (let i = 0; i < 3; i++) {
      const h = T[i], d = dist(p.x, p.y, h.x, h.y); if (d > 11.5) continue;
      const da = Math.abs(ang(Math.atan2(h.y - p.y, h.x - p.x) - p.face)); if (da > 1.05) continue;
      const sc = da * 3 + d * .15; if (sc < bs) { bs = sc; best = i; }
    }
    return best;
  }
  function bbChance(p, i, d) {
    let c = clamp(.9 - (d - 1.6) * .085, .15, .88);
    const sp = Math.hypot(p.vx, p.vy);
    if (sp < .8) c += .06; else if (sp > 4) c -= .18;
    if (!p.onGround) c += Math.abs(p.vz) < 3.2 && p.z > .6 ? .1 : -.08;
    if (i === 2) c -= .22;
    if (d < 1.3) c -= .3;
    return clamp(c, .06, .92);
  }
  function bbShoot(G, p, e) {
    const i = bbAim(p);
    e.by = 0; p.hold = null; G.netDirty = true;
    const sx = p.x + Math.cos(p.face) * .3, sy = p.y + Math.sin(p.face) * .3, sz = p.z + 1.9;
    if (p.bot || p.local) setPose(p, 'up', .4);
    if (i == null) {
      // no basket in front: lob it forward
      e.fl = 0; e.x = sx; e.y = sy; e.z = sz; e.vx = Math.cos(p.face) * 6.5 + p.vx * .4; e.vy = Math.sin(p.face) * 6.5 + p.vy * .4; e.vz = 6; e.cd = .35;
      sfxAt('swish', p.x, p.y);
      return;
    }
    const T0 = mgTime(), h0 = bbTargets(T0)[i], d = dist(p.x, p.y, h0.x, h0.y), Tf = .55 + d * .07;
    const h = bbTargets(T0 + Tf)[i], ok = R() < bbChance(p, i, d) * (e.fr === 1 ? .9 : 1);
    const ma = R() * TAU, mo = ok ? 0 : .32 + R() * .35;
    let pts = h.pts + (d >= 5.5 && !h.cart ? 1 : 0) + (e.fr === 1 ? 1 : 0);
    Object.assign(e, { fl: 1, sx, sy, sz, tx: h.x + Math.cos(ma) * mo, ty: h.y + Math.sin(ma) * mo, tz: h.z + (ok ? 0 : .12), t0: T0, T: Tf, ar: 1 + d * .2, ok: ok ? 1 : 0, pts, own: p.id, hi: i, cd: 0, x: sx, y: sy, z: sz });
    if (p.local) sfx('whoosh'); else sfxAt('whoosh', p.x, p.y, { v: .5 });
  }
  defMG({
    id: 'basketball', name: 'Basket Case', store: 'market',
    blurb: 'Fresh produce, fresh moves. Dunk the fruit into the shopping baskets!',
    how: 'E to grab fruit, face a basket and E to shoot. Stand still or shoot at the top of a jump. Long shots 3, cart basket 4. Shove to steal!',
    dur: 60, teams: true, shove: true, events: ['lowgrav', 'double', 'slippery'],
    size: [22, 22], bg: ['#1f4a3a', '#7fd49a'], actLabel: 'SHOOT', scoreLabel: 'points',
    build(L, r) {
      arena(L, 1, 1, 21, 21, 'court', '#d8f0dc', { stripe: '#3fae4a', wallH: 2 });
      L.fill(1, 1, 21, 2, 'tile'); L.fill(1, 1, 2, 21, 'tile');
      for (const h of BB_HOOPS) {
        const wx = h.x < h.y;
        L.box({ x: wx ? 1.05 : h.x - .15, y: wx ? h.y - .15 : 1.05, w: .3, d: .3, h: 4, col: '#8a8fb0', kind: 'pillar' });
        L.box({ x: wx ? 1.4 : h.x - .9, y: wx ? h.y - .9 : 1.4, w: wx ? .15 : 1.8, d: wx ? 1.8 : .15, z: 2.8, h: 1.1, col: '#ffffff', kind: 'sign', text: 'FRESH', textCol: '#3fae4a', solid: 0, noShadow: 1 });
      }
      for (const [x, y] of BB_RACKS) L.box({ x: x - .8, y: y - .8, w: 1.6, d: 1.6, h: .75, col: '#c98b4a', kind: 'bb_rack' });
      L.box({ x: 6, y: 1.05, w: 3, d: .6, h: 1.8, kind: 'fridge', col: '#e8f4ff' });
      L.box({ x: 1.05, y: 5, w: .6, d: 3, h: 1.6, kind: 'shelf', col: '#ffd9a8' });
      L.box({ x: 1.05, y: 15, w: .6, d: 3, h: 1.6, kind: 'shelf', col: '#ffd9a8' });
      L.box({ x: 15, y: 1.05, w: 3, d: .6, h: 1.6, kind: 'shelf', col: '#ffd9a8' });
      ringSpawns(L, 11, 11, 3, 8);
    },
    init(G) {
      if (!G.host) return;
      G.s._gen = 0;
      const n = Math.max(3, Math.ceil(G.players.length * .75));
      for (let i = 0; i < n; i++) { const a = i / n * TAU; bbNewBall(11 + Math.cos(a) * 1.5, 11 + Math.sin(a) * 1.5, .3); }
      addEnt({ k: 'bb_hoop', x: BB_HOOPS[0].x, y: BB_HOOPS[0].y, z: 3, key: BB_HOOPS[0].x + BB_HOOPS[0].y + .4 });
      addEnt({ k: 'bb_hoop', x: BB_HOOPS[1].x, y: BB_HOOPS[1].y, z: 3, key: BB_HOOPS[1].x + BB_HOOPS[1].y + .4 });
      addEnt({ k: 'bb_cart', x: 12.5, y: 12.5, z: 0, sh: .7 });
    },
    update(G, dt) {
      const L = G.level, t = mgTime();
      for (const e of G.ents) {
        if (e.k !== 'bb_ball') continue;
        e.cd = Math.max(0, e.cd - dt);
        if (e.by) {
          const p = G.players.find(q => q.id === e.by);
          if (!p || p.out || p.hold !== e.id) { e.by = 0; e.vx = e.vy = 0; e.vz = 1; continue; }
          e.x = p.x; e.y = p.y; e.z = p.z + 2.05; continue;
        }
        if (e.fl) {
          const u = (t - e.t0) / e.T;
          if (u < 1) { e.x = lerp(e.sx, e.tx, u); e.y = lerp(e.sy, e.ty, u); e.z = lerp(e.sz, e.tz, u) + 4 * e.ar * u * (1 - u); continue; }
          e.fl = 0; e.x = e.tx; e.y = e.ty; e.z = e.tz;
          const p = G.players.find(q => q.id === e.own);
          if (e.ok) {
            const ra = R() * TAU; e.vx = Math.cos(ra) * 2.6; e.vy = Math.sin(ra) * 2.6; e.vz = -3; e.z = e.tz - .25; e.cd = 1.1;
            if (p) { addScore(p, e.pts, e.pts >= 4 ? 'CART!' : e.pts === 3 ? 'LONG SHOT' : 'SWISH', e.pts >= 3 ? '#3fe0b0' : null); if (p.bot) setMood(p, 'cheer', 1.2); }
            e.sw = 1;
          } else {
            const a = Math.atan2(e.y - e.ty + (R() - .5), e.x - e.tx + (R() - .5)) + Math.PI + (R() - .5) * 1.6;
            e.vx = Math.cos(a) * 3.2; e.vy = Math.sin(a) * 3.2; e.vz = 3.5; e.cd = .3; e.mi = 1;
            if (p && p.bot) setMood(p, 'sad', .8);
          }
          G.netDirty = true; continue;
        }
        e.gm = 1; e.r = .25; e.hh = .5;
        moveBody(L, e, dt, { bounce: .55, ballBounce: .55 });
        if (e.onGround) { e.vx *= 1 - 2.2 * dt; e.vy *= 1 - 2.2 * dt; }
        // walk over a ball on the ground to scoop it up
        if (e.z < .6 && e.cd <= 0) for (const p of alive()) if (!p.hold && !p.frozen && p.stun <= 0 && dist(p.x, p.y, e.x, e.y) < .6 && p.z < 1) { bbGrab(p, e); break; }
      }
    },
    tick(G, dt) {
      const c = bbCart(mgTime());
      for (const e of G.ents) {
        if (e.k === 'bb_cart') { e.x = c[0]; e.y = c[1]; e._tx = null; }
        else if (e.k === 'bb_ball') {
          // clients draw shots on their exact arc instead of gliding between snapshots
          if (!G.host && e.fl && e.T) { const u = clamp((mgTime() - e.t0) / e.T, 0, 1); e.x = lerp(e.sx, e.tx, u); e.y = lerp(e.sy, e.ty, u); e.z = lerp(e.sz, e.tz, u) + 4 * e.ar * u * (1 - u); e._tx = null; }
          if (e.sw && !e._sw) { e._sw = 1; confetti(e.x, e.y, e.z + .3, e.pts >= 3 ? 30 : 16); const me = G.me; if (me && e.own === me.id) { sfx(e.pts >= 3 ? 'gem' : 'ding'); if (e.pts >= 4) shake(.2); } else sfxAt('ding', e.x, e.y, { v: .6 }); }
          if (e.mi && !e._mi) { e._mi = 1; sfxAt('bonk', e.x, e.y, { v: .5 }); sparks(e.x, e.y, e.z, 6, '#fff'); }
          if (!e.sw) e._sw = 0; if (!e.mi) e._mi = 0;
        }
      }
      if (G.host) for (const e of G.ents) if (e.k === 'bb_ball' && !e.fl && (e.sw || e.mi) && e.cd <= 0) { e.sw = 0; e.mi = 0; }
    },
    action(G, p) {
      const held = bbHeld(p);
      if (held) { bbShoot(G, p, held); return true; }
      if (p.hold) p.hold = null;
      let best = null, bd = 1.25;
      for (const e of G.ents) if (e.k === 'bb_ball' && !e.by && !e.fl && e.z < 2.4) { const d = dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      if (best) { bbGrab(p, best); return true; }
      for (const [x, y] of BB_RACKS) if (dist(p.x, p.y, x, y) < 1.75) {
        if (bbCount() >= G.players.length + 3) { let old = null; for (const e of G.ents) if (e.k === 'bb_ball' && !e.by && !e.fl && (!old || e.cd < old.cd)) old = e; if (!old) return false; G.ents.splice(G.ents.indexOf(old), 1); }
        const e = bbNewBall(x, y, 1); bbGrab(p, e); return true;
      }
      return false;
    },
    onHit(G, p, q) { if (q.hold) { bbDrop(q, Math.cos(p.face) * 3, Math.sin(p.face) * 3); pop(q.x, q.y, 2.3, 'STOLEN!', '#ffd23f', 14); } },
    onFall(G, p) { if (p.hold) bbDrop(p, 0, 0); respawn(p); },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill || .7, held = bbHeld(p), T = bbTargets(mgTime());
      if (!held) {
        B.aim = 0;
        // steal from a rival carrier nearby
        for (const q of G.players) if (q !== p && q.hold && !(G.match && G.match.teams && q.team === p.team) && dist(p.x, p.y, q.x, q.y) < 3 && R() < .02 + sk * .03) B.chase = q.id;
        const q = B.chase && G.players.find(x => x.id === B.chase);
        if (q && q.hold && dist(p.x, p.y, q.x, q.y) < 5) { const o = botSeek(G, p, q.x, q.y); o.act = dist(p.x, p.y, q.x, q.y) < 1.3 && p.shoveCd <= 0; o.sprint = true; return o; }
        B.chase = 0;
        let best = null, bd = 1e9;
        for (const e of G.ents) if (e.k === 'bb_ball' && !e.by && !e.fl) { let d = dist(p.x, p.y, e.x, e.y); for (const o of G.players) if (o !== p && !o.hold && dist(o.x, o.y, e.x, e.y) < d * .7) d += 3; if (d < bd) { bd = d; best = [e.x, e.y]; } }
        for (const r of BB_RACKS) { const d = dist(p.x, p.y, r[0], r[1]) + 1; if (d < bd) { bd = d; best = r; } }
        const o = botSeek(G, p, best[0], best[1], { arrive: .4 });
        o.act = dist(p.x, p.y, best[0], best[1]) < 1.2 && R() < .3;
        return o;
      }
      // holding: choose a basket and a spot to shoot from
      if (B.hi == null || B.hiT < G.t) {
        B.hiT = G.t + 4; const long = R() < sk * .45;
        let bi = 0, bs = 1e9; for (let i = 0; i < 3; i++) { const d = dist(p.x, p.y, T[i].x, T[i].y) + (i === 2 ? (sk > .75 ? 0 : 6) : 0) + R() * 3; if (d < bs) { bs = d; bi = i; } }
        B.hi = bi; B.sd = bi === 2 ? 2.6 + sk : long ? 5.7 : 2.2 + sk * 1.6;
      }
      const h = T[B.hi], a = Math.atan2(p.y - h.y, p.x - h.x), d = dist(p.x, p.y, h.x, h.y);
      // keep inside the court
      const sx = clamp(h.x + Math.cos(a) * B.sd, 2.2, 21), sy = clamp(h.y + Math.sin(a) * B.sd, 2.2, 21);
      const near = dist(p.x, p.y, sx, sy) < .55 || (B.hi === 2 && d < B.sd + .6 && d > 1.6);
      if (!near && !B.aim) return botSeek(G, p, sx, sy, { arrive: .8 });
      // stop, turn to face, maybe jump, shoot
      B.aim = (B.aim || 0) + dt;
      const fx = (h.x - p.x) / (d || 1), fy = (h.y - p.y) / (d || 1);
      const o = { mx: fx * .04, my: fy * .04, jump: false, act: false };
      const wait = .25 + (1 - sk) * .45, jumpShot = sk > .65 && B.hi !== 2;
      if (B.aim > wait && jumpShot && p.onGround && !B.jumped) { o.jump = true; B.jumped = 1; }
      if (B.aim > wait && (!jumpShot || (!p.onGround && p.vz < 1.2 + (1 - sk) * 2))) { o.act = true; B.aim = 0; B.hi = null; B.jumped = 0; }
      if (B.aim > 2.5) { B.aim = 0; B.hi = null; B.jumped = 0; }
      return o;
    },
    prompt(G, me) {
      if (bbHeld(me)) { const i = bbAim(me); if (i == null) return 'Face a basket to shoot (or lob it)'; const h = bbTargets(mgTime())[i], d = dist(me.x, me.y, h.x, h.y); return `Shoot: ${Math.round(bbChance(me, i, d) * 100)}% for ${h.pts + (d >= 5.5 && !h.cart ? 1 : 0)}`; }
      for (const e of G.ents) if (e.k === 'bb_ball' && !e.by && !e.fl && dist(me.x, me.y, e.x, e.y) < 1.25) return 'Grab the fruit';
      for (const [x, y] of BB_RACKS) if (dist(me.x, me.y, x, y) < 1.75) return 'Take fruit from the rack';
      return '';
    },
    drawFloor(G, c) {
      // long-shot arcs around the two fixed baskets
      c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2.5; c.setLineDash([8, 6]);
      for (const h of BB_HOOPS) { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = (h.x < h.y ? -1.45 : .12) + i / 24 * 2.9, x = h.x + Math.cos(a) * 5.5, y = h.y + Math.sin(a) * 5.5; if (i) c.lineTo(isoX(x, y), isoY(x, y)); else c.moveTo(isoX(x, y), isoY(x, y)); } c.stroke(); }
      c.setLineDash([]);
      c.fillStyle = 'rgba(255,255,255,.18)'; for (const h of BB_HOOPS) { ellipse(c, h.x, h.y, 0, 1.6, 1.6); c.fill(); }
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; ellipse(c, 12.5, 12.5, 0, 4.2, 4.2); c.stroke();
      // aim guide for the local player
      const me = G.me;
      if (me && !me.out && bbHeld(me)) { const i = bbAim(me); if (i != null) { const h = bbTargets(mgTime())[i]; c.strokeStyle = 'rgba(255,240,120,.8)'; c.lineWidth = 2; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(isoX(me.x, me.y), isoY(me.x, me.y)); c.lineTo(isoX(h.x, h.y), isoY(h.x, h.y)); c.stroke(); c.setLineDash([]); ellipse(c, h.x, h.y, 0, .5, .5); c.stroke(); } }
    },
    hud(G, c) {
      const me = G.me; if (!me || me.out || G.s.phase !== 'play' || !bbHeld(me)) return;
      const i = bbAim(me); if (i == null) return;
      const h = bbTargets(mgTime())[i], ch = bbChance(me, i, dist(me.x, me.y, h.x, h.y)), x = V.W / 2 - 80, y = V.H - 120;
      c.fillStyle = 'rgba(30,23,64,.6)'; rrect(c, x, y, 160, 16, 8); c.fill();
      c.fillStyle = ch > .7 ? '#3fe0b0' : ch > .45 ? '#ffd23f' : '#ff9a2e'; rrect(c, x + 2, y + 2, 156 * ch, 12, 6); c.fill();
    }
  });
  function bbFruit(c, x, y, r, fr, spin) {
    const [col, dk] = BB_FRUIT[fr | 0];
    c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = dk; c.lineWidth = 1.3; c.stroke();
    c.beginPath();
    if (fr === 0) { c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.quadraticCurveTo(x + r * .7 * Math.cos(spin), y, x, y + r); }
    else if (fr === 1) { for (let k = -1; k <= 1; k++) { c.moveTo(x + k * r * .5, y - r * .9); c.quadraticCurveTo(x + k * r * .8, y, x + k * r * .5, y + r * .9); } }
    else { c.moveTo(x + 1, y - r); c.lineTo(x + 3, y - r - 4); }
    c.stroke();
    if (fr > 1) { c.fillStyle = '#3fae4a'; c.beginPath(); c.ellipse(x + 5, y - r - 2, 4, 2, -.4, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x - r * .35, y - r * .4, r * .25, 0, TAU); c.fill();
  }
  // shopping basket hoop: back rim, woven body, front rim
  function bbBasket(c, x, y, z, col) {
    const sx = isoX(x, y), sy = isoY(x, y, z), rx = 20, ry = 10;
    c.strokeStyle = shade(col, -.3); c.lineWidth = 3; c.beginPath(); c.ellipse(sx, sy, rx, ry, 0, Math.PI, TAU); c.stroke();
    c.fillStyle = rgba(col, .55); c.beginPath(); c.moveTo(sx - rx, sy); c.lineTo(sx - rx * .7, sy + 22); c.quadraticCurveTo(sx, sy + 28, sx + rx * .7, sy + 22); c.lineTo(sx + rx, sy); c.closePath(); c.fill();
    c.strokeStyle = shade(col, -.25); c.lineWidth = 1.2; c.beginPath();
    for (let k = -2; k <= 2; k++) { c.moveTo(sx + k * 8, sy + 2); c.lineTo(sx + k * 5.6, sy + 23); }
    c.moveTo(sx - rx * .85, sy + 11); c.lineTo(sx + rx * .85, sy + 11); c.stroke();
    c.strokeStyle = col; c.lineWidth = 3.5; c.beginPath(); c.ellipse(sx, sy, rx, ry, 0, 0, Math.PI); c.stroke();
  }
  ENTDRAW.bb_hoop = (c, e) => {
    const wx = e.x < e.y, ax = wx ? 1.5 : e.x, ay = wx ? e.y : 1.5;
    c.strokeStyle = '#8a8fb0'; c.lineWidth = 3; c.beginPath(); c.moveTo(isoX(ax, ay), isoY(ax, ay, 2.95)); c.lineTo(isoX(e.x, e.y), isoY(e.x, e.y, 2.95)); c.stroke();
    bbBasket(c, e.x, e.y, 3, '#f0533a');
  };
  ENTDRAW.bb_cart = (c, e) => {
    const a = mgTime() * .45 + Math.PI / 2;
    drawCart(c, e.x, e.y, 0, a, '#ffd23f');
    c.strokeStyle = '#8a8fb0'; c.lineWidth = 3; c.beginPath(); c.moveTo(isoX(e.x, e.y), isoY(e.x, e.y, .8)); c.lineTo(isoX(e.x, e.y), isoY(e.x, e.y, 2.45)); c.stroke();
    bbBasket(c, e.x, e.y, 2.5, '#3d8bff');
    floatText(c, '4', e.x, e.y, 3.35, 13, '#ffd23f');
  };
  ENTDRAW.bb_ball = (c, e) => {
    let x = e.x, y = e.y, z = e.z;
    if (e.by) { const p = G.players.find(q => q.id === e.by); if (p) { x = p.x; y = p.y; z = p.z + 2.05 - (p.anim.squash || 0) * .3; } }
    bbFruit(c, isoX(x, y), isoY(x, y, z + .25), e.fr === 1 ? 11 : 9, e.fr, G.t * 6 + e.id);
  };
  BOXDRAW.bb_rack = (c, s, b) => {
    BOXDRAW.crate(c, s, b);
    const t = b.z + b.h;
    for (let k = 0; k < 7; k++) { const u = .25 + (k % 3) * .25 + (k > 2 ? .12 : 0), v = .25 + ((k / 3) | 0) * .25; if (u > .9) continue; bbFruit(c, isoX(s.x + u * s.w, s.y + v * s.d), isoY(s.x + u * s.w, s.y + v * s.d, t) - 6 - (k > 5 ? 8 : 0), 7, k % 4, 0); }
  };
}
