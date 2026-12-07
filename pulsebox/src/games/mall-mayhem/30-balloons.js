// BALLOON BONANZA (toy store): balloons drift across at three heights. Walk, jump or bounce into them, or poke with E.
// Gold balloons are worth a fortune, green stink balloons stun everyone in the cloud. Team balloons pay extra to their team.
{
  const BL_COLS = ['#ff5fa2', '#3d8bff', '#ffd23f', '#a46cff', '#ff9a2e', '#22c3d8'];
  const BL_TIER = [[.55, .95, 1], [1.9, 2.5, 2], [3.4, 4.1, 3]];
  const blTeams = () => !!(G.match && G.match.teams);
  // value a player gets for a balloon
  function blValue(e, p) {
    if (e.v === 'g') return 8;
    if (e.v === 's') return -1;
    let n = BL_TIER[e.tr][2];
    if (e.tm != null && e.tm >= 0 && p.team === e.tm) n += 2;
    return n;
  }
  function blSpawn(G, gold, stink) {
    const L = G.level, side = R.int(4), sp = gold ? 2.6 + R() * .8 : 1 + R() * 1.1;
    let x, y, vx = 0, vy = 0;
    const u = 2 + R() * (L.w - 4);
    if (side === 0) { x = -1; y = u; vx = sp; } else if (side === 1) { x = L.w + 1; y = u; vx = -sp; } else if (side === 2) { x = u; y = -1; vy = sp; } else { x = u; y = L.h + 1; vy = -sp; }
    vx += (R() - .5) * .5; vy += (R() - .5) * .5;
    const tr = gold ? 1 + R.int(2) : stink ? R.int(2) : R() < .42 ? 0 : R() < .62 ? 1 : 2;
    const z0 = BL_TIER[tr][0] + R() * (BL_TIER[tr][1] - BL_TIER[tr][0]);
    const e = addEnt({ k: 'bl_b', x, y, z: z0, vx, vy, z0, tr, c: R.int(BL_COLS.length), v: gold ? 'g' : stink ? 's' : 'n', tm: -1, ph: R() * 6, sh: .28, pp: 0 });
    if (!gold && !stink && blTeams() && R() < .34) e.tm = R.int(2);
    return e;
  }
  function blPop(G, e, p, poke) {
    e.pp = .4; e.by = p ? p.id : 0; e.vx = e.vy = 0; G.netDirty = true;
    if (!p) return;
    if (e.v === 's') {
      addEnt({ k: 'bl_gas', x: e.x, y: e.y, z: Math.max(0, e.z - 1), t: 2.6, sh: 0 });
      addScore(p, -1, false);
      pop(e.x, e.y, e.z + .8, 'PEE-YEW!', '#9be05a', 17);
      return;
    }
    const n = blValue(e, p);
    const chain = G.s._lt && G.s._lt[p.id] && mgTime() - G.s._lt[p.id] < 1.2;
    (G.s._lt || (G.s._lt = {}))[p.id] = mgTime();
    addScore(p, n + (chain ? 1 : 0), e.v === 'g' ? 'GOLD!' : chain ? 'COMBO' : poke ? '' : '', e.v === 'g' ? '#ffcf3a' : null);
    if (e.v === 'g') { shake(.25); confetti(e.x, e.y, e.z, 30); }
    if (p.bot || p.local) setPose(p, e.v === 'g' ? 'cheer' : 'up', .5);
    if (p.bot || p.local) setMood(p, e.v === 'g' ? 'cheer' : 'grin', .8);
  }
  function blInBody(e, p, reach) {
    const d = dist(e.x, e.y, p.x, p.y);
    return d < reach && e.z > p.z - .25 && e.z < p.z + (reach > 1 ? 2.6 : 1.85);
  }
  defMG({
    id: 'balloons', name: 'Balloon Bonanza', store: 'toys',
    blurb: 'The toy store let go of every balloon at once. Pop pop pop!',
    how: 'Run, jump or bounce into balloons, or poke them with E. High ones pay more. Gold = 8! Avoid green stink balloons.',
    dur: 60, teams: true, shove: true, events: ['lowgrav', 'double', 'slippery'],
    size: [22, 22], bg: ['#5a2a8c', '#ff8fc8'], actLabel: 'POP', scoreLabel: 'points',
    build(L, r) {
      arena(L, 1, 1, 21, 21, 'check', '#ffc4e1', { stripe: '#8a5cff', wallH: 2 });
      // trampolines: walk on, jump to bounce sky-high
      const tramp = [[4, 4], [15, 4], [4, 15], [15, 15]];
      tramp.forEach(([x, y], i) => L.box({ x, y, w: 3, d: 3, h: .45, kind: 'mattress', col: ['#3fe0b0', '#ff9a2e', '#3d8bff', '#ff5fa2'][i], bounce: 1.42, noShadow: 1 }));
      // toy block steps
      const blk = ['#ffd23f', '#3d8bff', '#ff5fa2', '#3fd18c'];
      [[10, 3], [10, 18], [3, 10.5], [18, 10.5]].forEach(([x, y], i) => { L.box({ x, y, w: 2, d: 1, h: 1, col: blk[i], kind: 'crate' }); L.box({ x: x + 1, y, w: 1, d: 1, z: 1, h: 1, col: blk[(i + 1) % 4], kind: 'crate' }); });
      // a teddy-bear display in the middle, low enough to hop on
      L.box({ x: 10, y: 10, w: 2, d: 2, h: .6, col: '#c98bff', kind: 'counter', top: '#fff1fa' });
      L.box({ x: 7, y: .62, w: 9, d: .3, z: 2.1, h: 1, col: '#ff5fa2', kind: 'sign', text: 'BALLOON BONANZA', solid: 0, noShadow: 1 });
      ringSpawns(L, 11.5, 11.5, 4.2, 8);
    },
    init(G) {
      G.s._nx = 0; G.s._ng = 9; G.s._ns = 5;
      if (G.host) for (let i = 0; i < 9; i++) { const e = blSpawn(G, false, false), k = 3 + R() * 9; e.x += e.vx * k; e.y += e.vy * k; }
    },
    update(G, dt) {
      const s = G.s, L = G.level, storm = s.time < 15;
      s._nx -= dt; s._ng -= dt; s._ns -= dt;
      const live = G.ents.filter(e => e.k === 'bl_b' && !e.pp).length, want = 10 + G.players.length * 1.5 + (storm ? 6 : 0);
      if (s._nx <= 0 && live < want) { s._nx = storm ? .14 : .26; blSpawn(G, false, false); }
      if (s._ng <= 0) { s._ng = 9 + R() * 5; blSpawn(G, true, false); sfx('rare', { v: .5 }); }
      if (s._ns <= 0) { s._ns = 3.5 + R() * 3; blSpawn(G, false, true); }
      const pl = alive();
      for (const e of G.ents) {
        if (e.k === 'bl_gas') {
          e.t -= dt; if (e.t <= 0) { e.dead = 1; continue; }
          for (const p of pl) if (dist(p.x, p.y, e.x, e.y) < 1.7 && p.z < e.z + 2.2 && !(p._gasT > G.t)) { p._gasT = G.t + 1.6; kbPlayer(p, (p.x - e.x) * 2, (p.y - e.y) * 2, 1.3, 2.5); if (p.bot) setMood(p, 'dizzy', 1.4); }
          continue;
        }
        if (e.k !== 'bl_b') continue;
        if (e.pp) { e.pp -= dt; if (e.pp <= 0) e.dead = 1; continue; }
        e.ph += dt;
        const wob = e.v === 'g' ? 1.6 : .5;
        e.x += (e.vx + Math.sin(e.ph * 1.3) * wob * (e.vy ? 1 : 0)) * dt; e.y += (e.vy + Math.sin(e.ph * 1.3) * wob * (e.vx ? 1 : 0)) * dt;
        e.z = e.z0 + Math.sin(e.ph * 2.1) * (e.v === 'g' ? .5 : .18);
        if (e.x < -2 || e.y < -2 || e.x > L.w + 2 || e.y > L.h + 2) { e.dead = 1; continue; }
        for (const p of pl) if (!p.frozen && blInBody(e, p, .6)) { blPop(G, e, p, false); break; }
      }
      if (G.ents.some(e => e.dead)) { G.ents = G.ents.filter(e => !e.dead); G.netDirty = true; }
    },
    tick(G, dt) {
      for (const e of G.ents) if (e.k === 'bl_b' && e.pp && !e._fx) {
        e._fx = 1;
        const col = e.v === 'g' ? '#ffcf3a' : e.v === 's' ? '#8fd14f' : e.tm >= 0 ? TEAM_COLS[e.tm] : BL_COLS[e.c];
        burst(e.x, e.y, e.z, 14, { type: 'confetti', col: [col, '#fff', col], speed: 3, up: 3, life: .7, size: 4, g: .4 });
        if (e.v === 's') smoke(e.x, e.y, e.z - .3, 14, '#a6e06a');
        const me = G.me, mine = me && e.by === me.id;
        if (mine) { sfx(e.v === 's' ? 'buzz' : 'pop', { p: e.v === 'g' ? .8 : 1 + e.tr * .15 }); if (e.v === 'g') sfx('rare'); }
        else sfxAt('pop', e.x, e.y, { v: .6 });
      }
    },
    action(G, p) {
      if ((p._pk || 0) > G.t) return true;
      let best = null, bd = 9;
      for (const e of G.ents) if (e.k === 'bl_b' && !e.pp && blInBody(e, p, 1.55)) { const d = dist(e.x, e.y, p.x + Math.cos(p.face) * .6, p.y + Math.sin(p.face) * .6); if (d < bd) { bd = d; best = e; } }
      if (!best) return false;
      p._pk = G.t + .3;
      if (p.bot) setPose(p, 'up', .35);
      blPop(G, best, p, true);
      return true;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill || .7;
      B.think -= dt;
      if (B.think <= 0 || !B.tgt || !entById(B.tgt) || entById(B.tgt).pp) {
        B.think = .25 + (1 - sk) * .5; B.tgt = 0; let bv = 0;
        for (const e of G.ents) {
          if (e.k !== 'bl_b' || e.pp || e.v === 's') continue;
          if (e.x < 1.5 || e.y < 1.5 || e.x > G.level.w - .5 || e.y > G.level.h - .5) continue;
          const d = dist(p.x, p.y, e.x, e.y);
          if (e.tr === 2 && (sk < .5 || !blTramp(G, e.x, e.y, 3.5))) continue;
          let rival = 0; for (const q of G.players) if (q !== p && dist(q.x, q.y, e.x, e.y) < d - .5) rival++;
          const v = blValue(e, p) * (e.tr === 2 ? .8 : 1) / (d + 2.5) / (1 + rival * .6);
          if (v > bv) { bv = v; B.tgt = e.id; }
        }
      }
      // sneaky: poke a stink balloon next to a rival
      for (const e of G.ents) if (e.k === 'bl_b' && e.v === 's' && !e.pp && blInBody(e, p, 1.5) && dist(e.x, e.y, p.x, p.y) > 1.1 && R() < sk * .3) {
        if (G.players.some(q => q !== p && !(blTeams() && q.team === p.team) && dist(q.x, q.y, e.x, e.y) < 1.4)) return { mx: 0, my: 0, act: true };
      }
      const e = B.tgt && entById(B.tgt);
      if (!e) return botWander(G, p, dt);
      const d = dist(p.x, p.y, e.x, e.y), lead = clamp(d / 5.5, 0, 1.2);
      let tx = e.x + e.vx * lead, ty = e.y + e.vy * lead;
      // high balloons: go bounce on the nearest trampoline under their path
      if (e.tr === 2 && p.z < 1.2) {
        const mb = blTramp(G, tx, ty, 4);
        if (mb) { tx = mb.x + 1.5; ty = mb.y + 1.5; }
      }
      // keep clear of stink balloons at body height
      for (const s of G.ents) if (s.k === 'bl_b' && s.v === 's' && !s.pp && dist(s.x, s.y, p.x, p.y) < 1.8 && s.z < p.z + 2.2 && s.z > p.z - .4) { tx = p.x + (p.x - s.x) * 3; ty = p.y + (p.y - s.y) * 3; }
      const o = botSeek(G, p, tx, ty, { arrive: .6 });
      const hd = dist(p.x, p.y, e.x, e.y);
      if (hd < 1.6 && e.z > p.z + 1.2 && p.onGround && R() < .4 + sk * .5) o.jump = true;
      if (dist(p.x, p.y, tx, ty) < 1.6 && p.onGround && e.tr === 2) o.jump = true;
      if (hd < 1.4 && R() < .15 + sk * .4) o.act = true;
      return o;
    },
    prompt(G, me) {
      for (const e of G.ents) if (e.k === 'bl_b' && !e.pp && blInBody(e, me, 1.55)) return e.v === 's' ? 'Poke the stink balloon (careful!)' : 'Poke the balloon';
      return '';
    },
    drawPlayer(G, c, p) {
      if (G.s.phase !== 'play') return;
      // a little pin in hand
      if (p.anim.pose === 'up') { const x = isoX(p.x, p.y), y = isoY(p.x, p.y, p.z + 2.05); c.strokeStyle = '#c9d1ea'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 9); c.stroke(); c.fillStyle = PAL.red; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); }
    },
    hud(G, c) {
      if (G.s.phase !== 'play') return;
      const W = V.W, H = V.H, x0 = W - 178, y0 = H - 128;
      c.fillStyle = 'rgba(30,23,64,.62)'; rrect(c, x0, y0, 166, 112, 12); c.fill();
      c.font = "800 12px 'Baloo 2', sans-serif"; c.textAlign = 'left'; c.textBaseline = 'middle';
      const row = (i, col, txt, kind) => { const y = y0 + 16 + i * 20; blIcon(c, x0 + 18, y, 7, col, kind); c.fillStyle = '#fff'; c.fillText(txt, x0 + 34, y + 1); };
      row(0, '#ff5fa2', 'Low 1 · Jump 2 · High 3', 'n');
      row(1, '#ffcf3a', 'Gold balloon 8!', 'g');
      row(2, '#8fd14f', 'Stink: stuns, -1', 's');
      if (blTeams()) row(3, TEAM_COLS[G.me ? Math.max(0, G.me.team) : 0], 'Your team colour +2', 'n');
      else row(3, '#fff', 'Pop 2 fast: +1 combo', 'n');
      if (G.s.time < 15) { c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.font = "900 13px 'Baloo 2', sans-serif"; c.fillText('BALLOON STORM!', x0 + 83, y0 + 98); }
    }
  });
  function blTramp(G, x, y, md) { let mb = null; for (const b of G.level.boxes) if (b.bounce) { const d = dist(b.x + 1.5, b.y + 1.5, x, y); if (d < md) { md = d; mb = b; } } return mb; }
  function blIcon(c, x, y, r, col, kind) {
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * .85, r, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(30,23,64,.5)'; c.lineWidth = 1; c.stroke();
    if (kind === 's') { c.fillStyle = PAL.ink; c.fillRect(x - 3, y - 2, 1.6, 1.6); c.fillRect(x + 1.5, y - 2, 1.6, 1.6); }
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - r * .3, y - r * .35, r * .25, 0, TAU); c.fill();
  }
  ENTDRAW.bl_b = (c, e) => {
    if (e.pp) return;
    const x = isoX(e.x, e.y), y = isoY(e.x, e.y, e.z), gold = e.v === 'g', stink = e.v === 's';
    const col = gold ? '#ffcf3a' : stink ? '#8fd14f' : e.tm >= 0 ? TEAM_COLS[e.tm] : BL_COLS[e.c];
    const r = gold ? 20 : 16 + e.tr * 2, sw = Math.sin(G.t * 3 + e.id) * 3;
    // string
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y + r * 1.15);
    c.quadraticCurveTo(x + sw, y + r * 1.15 + 12, x - sw * .6, y + r * 1.15 + 24); c.stroke();
    if (gold) { c.fillStyle = 'rgba(255,220,90,.28)'; c.beginPath(); c.arc(x, y, r * 1.8 + Math.sin(G.t * 6) * 3, 0, TAU); c.fill(); }
    c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r * .86, r * 1.08, 0, 0, TAU); c.fill();
    c.strokeStyle = shade(col, -.35); c.lineWidth = 1.5; c.stroke();
    c.fillStyle = shade(col, -.2); c.beginPath(); c.moveTo(x - 3, y + r * 1.18); c.lineTo(x + 3, y + r * 1.18); c.lineTo(x, y + r * 1.02); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(x - r * .32, y - r * .42, r * .2, r * .32, -.4, 0, TAU); c.fill();
    if (stink) {
      c.fillStyle = PAL.ink; c.beginPath(); c.arc(x - 4, y - 2, 1.8, 0, TAU); c.arc(x + 4, y - 2, 1.8, 0, TAU); c.fill();
      c.strokeStyle = PAL.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y + 6, 4, Math.PI + .3, -.3); c.stroke();
      c.strokeStyle = 'rgba(150,200,80,.8)'; c.lineWidth = 2; c.beginPath();
      for (let k = -1; k <= 1; k++) { const sx = x + k * 8, sy = y - r - 4 - ((G.t * 14 + k * 5) % 10); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 3, sy - 3, sx, sy - 6); }
      c.stroke();
    } else if (gold) {
      c.fillStyle = '#fff6c0'; starPath(c, x, y + 1, 6, 2.6, 5); c.fill();
      if (Math.random() < .25) burst(e.x, e.y, e.z, 1, { type: 'star', col: '#fff6a0', speed: 1.2, up: .5, life: .5, size: 3.5, g: 0 });
    } else if (e.tm >= 0) { c.fillStyle = '#fff'; starPath(c, x, y + 1, 5, 2.2, 5); c.fill(); }
    else if (e.tr) { c.fillStyle = 'rgba(255,255,255,.9)'; c.font = "900 10px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e.tr + 1, x + 1, y + 2); }
  };
  ENTDRAW.bl_gas = (c, e) => {
    const a = clamp(e.t / 1.2, 0, 1) * .55;
    c.fillStyle = `rgba(150,210,80,${a})`;
    for (let k = 0; k < 6; k++) { const an = k / 6 * TAU + G.t * .8; c.beginPath(); c.arc(isoX(e.x + Math.cos(an) * .9, e.y + Math.sin(an) * .9), isoY(e.x + Math.cos(an) * .9, e.y + Math.sin(an) * .9, e.z + .6 + Math.sin(G.t * 3 + k) * .2), 16, 0, TAU); c.fill(); }
    c.fillStyle = `rgba(190,240,110,${a})`; c.beginPath(); c.arc(isoX(e.x, e.y), isoY(e.x, e.y, e.z + 1), 20, 0, TAU); c.fill();
  };
}
