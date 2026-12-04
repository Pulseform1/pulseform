// TREASURE HUNT in the mall's forgotten basement: dig through box piles for coins and gems, follow the radar to the
// golden chest and haul it back to your drop-off while everyone tries to shove it out of your hands.
{
  const TH_W = 26, TH_H = 24, TH_DIG = 1.3, TH_DIGC = 2.1;
  const TH_TRAPS = [[7, 9, 0], [17, 13, 3], [11, 18, 6]];
  const TH_PITS = [[12, 5, 2, 1], [20, 7, 1, 2], [4, 16, 2, 1]];
  const TH_JUNK = ['OLD SOCK', 'RUBBER DUCK', 'RECEIPT', 'BROKEN TOY', 'ONE SHOE', 'EMPTY BOX'];
  const thTeams = G => !!(G.match && G.match.teams);
  const thBase = (G, p) => thTeams(G) && p.team >= 0 ? (p.team ? [22.5, 20] : [3.5, 3.5]) : [13, 11.5];
  const thBases = G => thTeams(G) ? [[3.5, 3.5, 0], [22.5, 20, 1]] : [[13, 11.5, -1]];
  const thOpen = (d, t) => ((t + d[2]) % 9) > 7;
  const thWarn = (d, t) => { const u = (t + d[2]) % 9; return u > 5.6 && u <= 7; };
  const thFoe = (G, p, q) => q !== p && !q.out && (!thTeams(G) || q.team !== p.team);
  // where the radar points: the carrier, a dropped chest, or the pile hiding it
  function thTarget(G) {
    const s = G.s;
    if (s.cc) { const p = G.players.find(q => q.id === s.cc); if (p) return [p.x, p.y, 2]; }
    if (s.cl) { const e = entById(s.cl); if (e) return [e.x, e.y, 1]; }
    if (s.cp) { const e = entById(s.cp); if (e) return [e.x, e.y, 0]; }
    return null;
  }
  function thChest(c, x, y, s = 1, open = 0) {
    c.lineWidth = 1.5; c.strokeStyle = '#5a3210';
    c.fillStyle = '#a5652a'; rrect(c, x - 13 * s, y - 14 * s, 26 * s, 14 * s, 2 * s); c.fill(); c.stroke();
    c.fillStyle = '#c07a35'; c.beginPath(); c.ellipse(x, y - 14 * s, 13 * s, 7 * s, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffd23f'; c.fillRect(x - 13 * s, y - 15 * s, 26 * s, 3 * s); c.fillRect(x - 2.5 * s, y - 17 * s, 5 * s, 9 * s);
    c.fillStyle = '#fff6a0'; c.fillRect(x - 1 * s, y - 13 * s, 2 * s, 3 * s);
  }
  ENTDRAW.tpile = (c, e) => {
    const dig = e.dg && mgTime() < e.dg ? Math.sin(G.t * 40) * 1.5 : 0;
    const v = e.v | 0, cols = ['#d9a066', '#c9915a', '#e0b27a'];
    isoBox(c, e.x - .5 + dig * .01, e.y - .45, 0, 1, .9, .5, cols[v % 3], 7);
    isoBox(c, e.x - .35, e.y - .3 + dig * .01, .5, .7, .6, .38, cols[(v + 1) % 3], 7);
    if (v % 2) isoBox(c, e.x - .2, e.y - .2, .88, .42, .42, .28, cols[(v + 2) % 3], 7);
    c.strokeStyle = 'rgba(110,60,20,.45)'; c.lineWidth = 1; c.beginPath(); pQuad(c, e.x - .1, e.y - .3, .88, .2, .6); c.stroke();
  };
  ENTDRAW.tchest = (c, e) => {
    const x = isoX(e.x, e.y), y = isoY(e.x, e.y, e.z);
    c.fillStyle = 'rgba(255,220,90,.25)'; c.beginPath(); c.arc(x, y - 10, 22 + Math.sin(G.t * 6) * 3, 0, TAU); c.fill();
    thChest(c, x, y, 1);
  };
  defMG({
    id: 'treasure', name: 'Basement Bounty', store: 'market',
    blurb: 'Dig through the junk, follow the radar, haul home the golden chest!',
    how: 'E at a box pile to dig. Carry the chest to your drop-off. E near a rival shoves them (and makes them drop it!).',
    dur: 80, teams: true, shove: false, noJump: false, events: ['blackout', 'double'],
    size: [TH_W, TH_H], bg: ['#120c1e', '#2c2240'], actLabel: 'DIG', scoreLabel: 'loot',
    build(L, r) {
      arena(L, 0, 0, TH_W, TH_H, 'concrete', '#6a6488', { stripe: '#ffd23f', wallH: 2.6 });
      for (const [x, y, w, d] of TH_PITS) L.fill(x, y, w, d, 0);
      for (const [x, y] of [[6, 5], [19, 4], [6, 13], [20, 16], [14, 20], [10, 13]]) L.box({ x: x + .2, y: y + .2, w: .6, d: .6, h: 2.6, col: '#8d8aa0', kind: 'pillar' });
      for (const [x, y, w, d] of [[2, 9, 3, 1], [22, 10, 1, 3], [15, 2, 3, 1], [3, 20, 3, 1], [16, 9, 1, 2]]) L.box({ x, y, w, d, h: 1.5, col: '#7a6a5a', kind: 'shelf', goods: ['#a88a6a', '#c9a27a', '#8a7a9a', '#6c7a99'] });
      for (const [x, y, h] of [[1, 1, 1], [2, 1, 2], [1, 2, 1], [24, 1, 1], [23, 1, 1.6], [1, 22, 1], [24, 22, 1], [24, 21, 2]]) L.box({ x, y, w: 1, d: 1, h, col: '#c9915a', kind: 'crate' });
      for (const [x, y, col] of [[9.2, 1.2, '#3d8bff'], [10.3, 1.2, '#5ccf4f'], [1.2, 13.5, '#ff9a2e'], [24.2, 6.5, '#a46cff'], [24.2, 7.6, '#3d8bff'], [8.2, 22.2, '#5ccf4f']]) L.box({ x: x - .1, y: y - .1, w: .8, d: .8, h: 1, col, kind: 'pillar' });
      L.fill(10, 9, 6, 6, 'metal');
      for (const [x, y] of [[6, 5], [19, 4], [6, 13], [20, 16], [14, 20], [10, 13], [13, 11]]) L.lights.push([x + .5, y + 1, 1, 3.4]);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L.spawns.push([13 + Math.cos(a) * 2.2, 11.5 + Math.sin(a) * 2.2]); }
    },
    init(G, r) {
      const s = G.s;
      s.dg = {}; s.cp = 0; s.cc = 0; s.cl = 0; s._pq = []; s._cd = {}; s._cpT = 2;
      if (thTeams(G)) { const n = [0, 0]; for (const p of G.players) { const t = p.team === 1 ? 1 : 0, b = thBase(G, p), j = n[t]++; setPos(p, b[0] + (j % 2) * 1.2 - .3 + (t ? -1.2 : 1.2), b[1] + (j >> 1) * 1.1 - .3 + (t ? -1.2 : 1.2)); } }
      if (G.host) for (let i = 0; i < 13; i++) this.spawnPile(G, r);
    },
    spawnPile(G, r = R) {
      const L = G.level;
      for (let k = 0; k < 40; k++) {
        const x = 1.5 + r() * (TH_W - 3), y = 1.5 + r() * (TH_H - 3);
        if (!L.at(x, y) || !L.at(x + .6, y + .6) || !L.at(x - .6, y - .6)) continue;
        if (groundAt(L, x, y, 3, .7, 4)[0] !== 0) continue;
        if (TH_TRAPS.some(d => x > d[0] - 1 && x < d[0] + 3 && y > d[1] - 1 && y < d[1] + 3)) continue;
        if (thBases(G).some(b => dist(x, y, b[0], b[1]) < 3)) continue;
        if (G.ents.some(e => e.k === 'tpile' && dist(x, y, e.x, e.y) < 2.2)) continue;
        return addEnt({ k: 'tpile', x, y, z: 0, v: (r() * 6) | 0, sh: .8 });
      }
      return null;
    },
    update(G, dt) {
      const s = G.s, t = mgTime();
      // hide the chest in a pile when there is none in play
      if (!s.cp && !s.cc && !s.cl) {
        s._cpT -= dt;
        if (s._cpT <= 0) { const piles = G.ents.filter(e => e.k === 'tpile'); if (piles.length) { const e = piles[(R() * piles.length) | 0]; s.cp = e.id; G.netDirty = true; } }
      }
      // refill dug piles
      for (let i = s._pq.length - 1; i >= 0; i--) { s._pq[i] -= dt; if (s._pq[i] <= 0) { s._pq.splice(i, 1); this.spawnPile(G); G.netDirty = true; } }
      // finish digs
      for (const id in s.dg) {
        const p = G.players.find(q => q.id == id), d = s.dg[id], e = entById(d[0]);
        if (!p || !e || p.out) { delete s.dg[id]; if (p) p.speedMul = 1; continue; }
        if (t < d[1]) { if (R() < .3) smoke(e.x, e.y, .6, 1, '#d8c4a0'); continue; }
        delete s.dg[id]; p.speedMul = 1; delEnt(e); s._pq.push(2.5 + R() * 2); G.netDirty = true;
        smoke(e.x, e.y, .4, 14, '#d8c4a0');
        const snd = n => { if (p.local) sfx(n); else sfxAt(n, e.x, e.y, { v: .6 }); };
        if (e.id === s.cp) {
          s.cp = 0; s.cc = p.id; p.hold = 'chest'; p.speedMul = .72;
          pop(e.x, e.y, 2.8, 'TREASURE!', '#ffd23f', 24); confetti(e.x, e.y, 1, 40); shake(.3); setMood(p, 'cheer', 2);
          snd('rare'); continue;
        }
        const k = R();
        if (k < .42) { addScore(p, 3, 'COINS'); burst(e.x, e.y, .8, 8, { type: 'coin', speed: 2, up: 6, life: .9, size: 4 }); snd('coin'); }
        else if (k < .64) { addScore(p, 8, 'GEM', '#7de3ff'); sparks(e.x, e.y, 1, 14, '#7de3ff'); snd('gem'); }
        else if (k < .9) { pop(e.x, e.y, 2.2, TH_JUNK[(R() * TH_JUNK.length) | 0] + '…', '#c9c2e0', 15); setMood(p, 'sad', 1.2); snd('miss'); }
        else { pop(e.x, e.y, 2.2, 'BOING! A SPRING!', '#ff9ec6', 16); kbPlayer(p, (R() - .5) * 8, (R() - .5) * 8, .7, 13); snd('boing'); }
      }
      // deliveries
      if (s.cc) {
        const p = G.players.find(q => q.id === s.cc);
        if (!p || p.out || p.hold !== 'chest') { s.cc = 0; if (p) { p.hold = null; p.speedMul = 1; } }
        else { const b = thBase(G, p); if (dist(p.x, p.y, b[0], b[1]) < 1.7) {
          s.cc = 0; p.hold = null; p.speedMul = 1; s._cpT = 2.5; G.netDirty = true;
          addScore(p, 40, 'TREASURE HOME!', '#ffd23f'); confetti(b[0], b[1], 1.5, 70); shake(.4); setMood(p, 'cheer', 2); setPose(p, 'cheer', 1.5);
          if (thTeams(G)) for (const q of G.players) if (q !== p && q.team === p.team) setMood(q, 'cheer', 1.5);
          if (p.local) sfx('win'); else sfxAt('fanfare', b[0], b[1]);
          s.dv = (s.dv || 0) + 1;
        } }
      }
    },
    tick(G, dt) {
      // trapdoors open on a shared clock (every machine flips the same floor tiles)
      const L = G.level, t = G.s.phase === 'play' ? mgTime() : 0;
      for (const d of TH_TRAPS) L.fill(d[0], d[1], 2, 2, thOpen(d, t) ? 0 : FL.metal);
      // the radar bleeps faster as you get closer
      const me = G.me, tg = thTarget(G);
      if (me && !me.out && tg && G.s.phase === 'play' && tg[2] === 0) {
        const d = dist(me.x, me.y, tg[0], tg[1]); this._bt = (this._bt || 0) - dt;
        if (d < 7 && this._bt <= 0) { this._bt = .15 + d * .12; sfx('tick', { p: 1.6 - d * .1, gap: 0 }); }
      }
    },
    action(G, p) {
      const s = G.s, t = mgTime();
      if (s.dg[p.id]) return true;
      const snd = n => { if (p.local) sfx(n); else sfxAt(n, p.x, p.y, { v: .5 }); };
      // pick up a dropped chest
      if (s.cl && !p.hold) { const e = entById(s.cl); if (e && dist(p.x, p.y, e.x, e.y) < 1.3) { delEnt(e); s.cl = 0; s.cc = p.id; p.hold = 'chest'; p.speedMul = .72; snd('gem'); pop(p.x, p.y, 2.4, 'GOT IT!', '#ffd23f', 16); G.netDirty = true; return true; } }
      // dig the nearest pile
      if (!p.hold) {
        let e = null, bd = 1.35; for (const o of G.ents) if (o.k === 'tpile') { const d = dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; e = o; } }
        if (e && !Object.values(s.dg).some(d => d[0] === e.id)) {
          const dur = e.id === s.cp ? TH_DIGC : TH_DIG; s.dg[p.id] = [e.id, r2(t + dur)]; e.dg = r2(t + dur); p.speedMul = 0; snd('chop'); setPose(p, 'push', dur); G.netDirty = true; return true;
        }
      }
      // shove a rival
      if ((s._cd[p.id] || 0) > t) return true; s._cd[p.id] = t + .8;
      let q = null, bd = 1.7;
      for (const o of G.players) {
        if (!thFoe(G, p, o)) continue;
        const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy); if (d > bd || Math.abs(o.z - p.z) > 1) continue;
        if (d > .6 && (dx * Math.cos(p.face) + dy * Math.sin(p.face)) / d < .2) continue;
        q = o; bd = d;
      }
      if (!q) { snd('swish'); return true; }
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      kbPlayer(q, Math.cos(a) * 9, Math.sin(a) * 9, .8, 5); sparks(q.x, q.y, 1, 10, '#fff'); snd('bonk');
      if (s.dg[q.id]) { const e = entById(s.dg[q.id][0]); if (e) e.dg = 0; delete s.dg[q.id]; q.speedMul = 1; pop(q.x, q.y, 2.2, 'DIG INTERRUPTED', '#ff9ec6', 14); }
      if (q.hold === 'chest') {
        q.hold = null; q.speedMul = 1; s.cc = 0;
        const L = G.level; let cx_ = q.x + Math.cos(a) * 1.2, cy_ = q.y + Math.sin(a) * 1.2;
        if (!L.at(cx_, cy_) || groundAt(L, cx_, cy_, 3, .4, 4)[0] !== 0 || TH_TRAPS.some(d => cx_ > d[0] - .5 && cx_ < d[0] + 2.5 && cy_ > d[1] - .5 && cy_ < d[1] + 2.5)) { cx_ = q.x; cy_ = q.y; }
        const e = addEnt({ k: 'tchest', x: cx_, y: cy_, z: 0, sh: .6, glow: 2 }); s.cl = e.id;
        pop(q.x, q.y, 2.6, 'DROPPED IT!', '#ff9a2e', 18); shake(.3); addScore(p, 4, 'STEAL', '#ff9ec6');
      } else pop(q.x, q.y, 2.2, 'BONK!', '#ffd23f', 14);
      setMood(p, 'grin', 1); G.netDirty = true;
      return true;
    },
    onFall(G, p) {
      const s = G.s;
      if (p.hold === 'chest') { p.hold = null; s.cc = 0; s._cpT = 1.5; pop(p.x, p.y, 1, 'THE CHEST SANK BACK INTO THE JUNK!', '#ffd23f', 15); }
      if (s.dg[p.id]) delete s.dg[p.id];
      p.speedMul = 1;
      addScore(p, -3, false); pop(p.x, p.y, 1, 'FELL! -3', '#ff9ec6', 15);
      const b = thBase(G, p); setPos(p, b[0] + (R() - .5), b[1] + (R() - .5), 4);
      G.netDirty = true;
    },
    bot(G, p, dt) {
      const B = p.bot_, s = G.s, sk = B.skill || .7, t = mgTime();
      if (s.dg[p.id]) return { mx: 0, my: 0 };
      const press = () => (B.thP = !B.thP);
      if (p.hold === 'chest') { const b = thBase(G, p); return botSeek(G, p, b[0], b[1], { sprint: true }); }
      // chase a rival carrying the chest
      if (s.cc) {
        const q = G.players.find(o => o.id === s.cc);
        if (q && thFoe(G, p, q) && dist(p.x, p.y, q.x, q.y) < 6 + sk * 8) {
          if (dist(p.x, p.y, q.x, q.y) < 1.2) { p.face = Math.atan2(q.y - p.y, q.x - p.x); return { mx: 0, my: 0, act: press() }; }
          return botSeek(G, p, q.x + q.vx * .3, q.y + q.vy * .3, { sprint: true });
        }
        // escort: block for a team mate
        if (q && !thFoe(G, p, q) && q !== p && R() < .5) return botSeek(G, p, q.x + 1, q.y + 1, { arrive: 1.5 });
      }
      if (s.cl) { const e = entById(s.cl); if (e) { if (dist(p.x, p.y, e.x, e.y) < 1.1) return { mx: 0, my: 0, act: press() }; return botSeek(G, p, e.x, e.y, { sprint: true }); } }
      // pick a pile: clever bots read the radar, the rest dig what's near
      B.thT = (B.thT || 0) - dt;
      let e = B.thE && entById(B.thE);
      if (!e || B.thT <= 0) {
        const tg = thTarget(G), radar = tg && R() < .25 + sk * .5;
        let best = 1e9; e = null;
        for (const o of G.ents) {
          if (o.k !== 'tpile' || Object.values(s.dg).some(d => d[0] === o.id)) continue;
          let sc = dist(p.x, p.y, o.x, o.y) + R() * 3;
          if (radar) sc += dist(o.x, o.y, tg[0], tg[1]) * 1.5;
          for (const q of G.players) if (q !== p && q.bot_ && q.bot_.thE === o.id) sc += 6;
          if (sc < best) { best = sc; e = o; }
        }
        B.thE = e && e.id; B.thT = 3 + R() * 2;
      }
      if (!e) return botWander(G, p, dt);
      if (dist(p.x, p.y, e.x, e.y) < 1.15) return { mx: 0, my: 0, act: press() };
      // shove a nearby rival now and then
      const foe = G.players.find(q => thFoe(G, p, q) && dist(p.x, p.y, q.x, q.y) < 1.1);
      if (foe && R() < .01 + sk * .01) { p.face = Math.atan2(foe.y - p.y, foe.x - p.x); return { mx: 0, my: 0, act: true }; }
      return botSeek(G, p, e.x, e.y, { sprint: dist(p.x, p.y, e.x, e.y) > 6 && p.stamina > .5 });
    },
    prompt(G, me) {
      const s = G.s;
      if (s.dg[me.id]) return 'Digging…';
      if (me.hold === 'chest') return 'Run it home! Follow the arrow';
      if (s.cl) { const e = entById(s.cl); if (e && dist(me.x, me.y, e.x, e.y) < 1.3) return 'Grab the chest!'; }
      for (const o of G.ents) if (o.k === 'tpile' && dist(me.x, me.y, o.x, o.y) < 1.35) return 'Dig through the boxes';
      return s.cc ? 'Shove the chest carrier!' : '';
    },
    drawFloor(G, c) {
      const t = G.s.phase === 'play' ? mgTime() : 0;
      // pools of light under the bare bulbs
      for (const l of G.level.lights) { c.fillStyle = 'rgba(255,214,120,.1)'; ellipse(c, l[0], l[1] - 1, .01, 3, 3); c.fill(); c.fillStyle = 'rgba(255,224,150,.1)'; ellipse(c, l[0], l[1] - 1, .01, 1.8, 1.8); c.fill(); }
      // hazard stripes round the pits
      c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.setLineDash([6, 6]);
      for (const [x, y, w, d] of TH_PITS) { c.beginPath(); pQuad(c, x - .1, y - .1, .02, w + .2, d + .2); c.stroke(); }
      c.setLineDash([]);
      // trapdoors
      for (const d of TH_TRAPS) {
        if (thOpen(d, t)) continue;
        const warn = thWarn(d, t) && (G.t * 8 | 0) % 2;
        c.fillStyle = warn ? '#ffd23f' : '#7a8098'; c.beginPath(); pQuad(c, d[0] + .05, d[1] + .05, .02, 1.9, 1.9); c.fill();
        c.strokeStyle = warn ? '#1e1740' : '#4a4f6e'; c.lineWidth = 2; c.beginPath(); c.moveTo(isoX(d[0] + 1, d[1] + .05), isoY(d[0] + 1, d[1] + .05, .02)); c.lineTo(isoX(d[0] + 1, d[1] + 1.95), isoY(d[0] + 1, d[1] + 1.95, .02)); c.stroke();
        c.beginPath(); pQuad(c, d[0] + .05, d[1] + .05, .02, 1.9, 1.9); c.stroke();
      }
      // drop-off zones
      for (const [x, y, tm] of thBases(G)) {
        const col = tm >= 0 ? TEAM_COLS[tm] : '#ffd23f', pulse = .5 + Math.sin(G.t * 3) * .5;
        c.fillStyle = rgba(col, .25 + pulse * .15); ellipse(c, x, y, .02, 1.6, 1.6); c.fill();
        c.strokeStyle = col; c.lineWidth = 3; c.stroke();
        floatText(c, 'DROP-OFF', x, y, .05, 12, '#fff', shade(col, -.5));
      }
    },
    drawTop(G, c) { if (G.me && !G.me.out) this.drawHeld(G, c, G.me); },
    // the local player is redrawn as a see-through ghost after drawPlayer, so their chest and dig bar go in drawTop
    drawPlayer(G, c, p) { if (p !== G.me) this.drawHeld(G, c, p); },
    drawHeld(G, c, p) {
      const s = G.s;
      if (p.hold === 'chest') { thChest(c, isoX(p.x, p.y), isoY(p.x, p.y, p.z + 1.8), .9); if (Math.random() < .2) burst(p.x, p.y, p.z + 1.8, 1, { type: 'star', col: '#fff6a0', speed: 1, up: 1, life: .5, size: 4, g: 0 }); }
      const d = s.dg && s.dg[p.id];
      if (d) {
        const e = entById(d[0]), tot = e && e.id === s.cp ? TH_DIGC : TH_DIG, f = clamp(1 - (d[1] - mgTime()) / tot, 0, 1);
        const x = isoX(p.x, p.y), y = isoY(p.x, p.y, p.z + 1.9);
        c.fillStyle = 'rgba(30,23,64,.7)'; rrect(c, x - 18, y - 4, 36, 8, 4); c.fill();
        c.fillStyle = '#ffd23f'; rrect(c, x - 17, y - 3, 34 * f, 6, 3); c.fill();
      }
    },
    hud(G, c) {
      const me = G.me, tg = thTarget(G); if (!me || me.out || G.s.phase !== 'play') return;
      const R0 = 46, cx_ = 20 + R0, cy_ = V.H - (G.touch ? 260 : 30) - R0;
      c.fillStyle = 'rgba(20,14,40,.8)'; c.beginPath(); c.arc(cx_, cy_, R0, 0, TAU); c.fill();
      c.strokeStyle = '#3fe0b0'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = 'rgba(63,224,176,.3)'; c.lineWidth = 1; c.beginPath(); c.arc(cx_, cy_, R0 * .55, 0, TAU); c.stroke();
      const sw = (G.t * 2) % TAU; c.strokeStyle = 'rgba(63,224,176,.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx_, cy_); c.lineTo(cx_ + Math.cos(sw) * R0, cy_ + Math.sin(sw) * R0); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      let label = 'NO SIGNAL', col = '#8a8fb0';
      if (me.hold === 'chest') {
        const b = thBase(G, me), [ax, ay] = toScreen(b[0], b[1]), [mx, my] = toScreen(me.x, me.y), a = Math.atan2(ay - my, ax - mx);
        col = '#ffd23f'; label = 'GO HOME!';
        this.hudArrow(c, cx_, cy_, a, R0 * .75, col);
      } else if (tg) {
        const d = dist(me.x, me.y, tg[0], tg[1]), [ax, ay] = toScreen(tg[0], tg[1]), [mx, my] = toScreen(me.x, me.y);
        const heat = clamp(1 - d / 22, 0, 1), jit = tg[2] ? 0 : (1 - heat) * .9 * Math.sin(G.t * 3.1 + Math.sin(G.t * 1.7) * 2);
        col = tg[2] === 2 ? '#ff9ec6' : `hsl(${200 - heat * 200},90%,60%)`;
        label = tg[2] === 2 ? (G.s.cc === me.id ? '' : 'STOP THEM!') : tg[2] === 1 ? 'CHEST DROPPED!' : d < 3 ? 'RED HOT!' : d < 7 ? 'HOT' : d < 13 ? 'WARM' : 'COLD';
        this.hudArrow(c, cx_, cy_, Math.atan2(ay - my, ax - mx) + jit, R0 * (.35 + heat * .45), col);
      }
      c.font = "800 12px 'Baloo 2', sans-serif"; c.fillStyle = col; c.fillText(label, cx_, cy_ + R0 + 12);
      c.fillStyle = '#fff'; c.font = "800 10px 'Baloo 2', sans-serif"; c.fillText('TREASURE RADAR', cx_, cy_ - R0 - 9);
    },
    hudArrow(c, x, y, a, len, col) {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = col; c.beginPath(); c.moveTo(len, 0); c.lineTo(len - 14, -8); c.lineTo(len - 14, -3); c.lineTo(0, -3); c.lineTo(0, 3); c.lineTo(len - 14, 3); c.lineTo(len - 14, 8); c.closePath(); c.fill();
      c.restore();
    }
  });
}
