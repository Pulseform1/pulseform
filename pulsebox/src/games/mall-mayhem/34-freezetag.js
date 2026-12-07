// FREEZE FRAME (cinema lobby): glowing taggers freeze runners with a touch. Free runners thaw frozen ones by standing
// next to them for a second. Roles swap every 30 s or after a wipe-out (in Team Battle the teams take turns tagging).
{
  const FZ_THAW = 1, FZ_ROT = 30, FZT = { half: 0, show: 0 };
  const fzTeams = () => !!(G.match && G.match.teams);
  const isIt = p => p.tag === 'it';
  function fzRunners() { return G.players.filter(p => !p.out && !isIt(p)); }
  function fzCanThaw(r, f) { return !isIt(r) && !r.frozen && !r.out && r !== f && (!fzTeams() || r.team === f.team); }
  // pick taggers for a new tag round (host)
  function fzRoles(G, half) {
    const s = G.s, ps = G.players.filter(p => !p.out);
    let it;
    if (fzTeams()) { const t = (s.ft + half - 1) % 2; it = ps.filter(p => p.team === t); if (!it.length) it = [R.pick(ps)]; }
    else {
      const n = clamp(Math.floor(ps.length / 4), 1, 2);
      const pool = R.shuffle(ps.filter(p => !s._was.includes(p.id)));
      it = pool.slice(0, n); if (it.length < n) it = it.concat(R.shuffle(ps.filter(p => !it.includes(p))).slice(0, n - it.length));
      s._was = it.map(p => p.id);
    }
    // taggers wait in the middle while the runners scatter
    let ti = 0, ri = 0;
    const runN = ps.length - it.length, a0 = R() * TAU;
    for (const p of G.players) {
      p.frozen = false; p.tag = it.includes(p) ? 'it' : ''; p.hold = null;
      p.speedMul = isIt(p) ? 0 : 1;
      if (p.out) continue;
      if (isIt(p)) { const a = ti++ / it.length * TAU; setPos(p, 12 + Math.cos(a) * .9, 10.5 + Math.sin(a) * .9); }
      else {
        let x = 12, y = 10.5;
        for (let k = 0; k < 8; k++) { const a = a0 + (ri + k * .37) / Math.max(1, runN) * TAU, rr = 6.5 - k * .4; x = 12 + Math.cos(a) * rr * 1.2; y = 10.5 + Math.sin(a) * rr; if (fzFree(x, y)) break; }
        ri++; setPos(p, x, y);
      }
      s.im[p.id] = 1;
    }
    s.th = {}; s.half = half; s.rt = +mgTime().toFixed(2); s.rel = +(mgTime() + 2.5).toFixed(2);
    G.netDirty = true;
  }
  function fzWipe(G) {
    for (const p of G.players) if (isIt(p) && !p.out) addScore(p, 5, 'ALL FROZEN!', '#7de3ff');
    shake(.3);
    if (G.s.time > 4) fzRoles(G, G.s.half + 1); else G.s.done = true;
  }
  // ---- grid flow fields for the bots ----
  let fzNav = null;
  function fzGrid(L) {
    const g = new Uint8Array(L.w * L.h);
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      let b = !L.at(x + .5, y + .5);
      if (!b) for (const bx of L.grid[x + y * L.w]) if (bx.solid && bx.z < 1 && bx.z + bx.h > .5 && bx.x < x + .7 && bx.x + bx.w > x + .3 && bx.y < y + .7 && bx.y + bx.d > y + .3) { b = true; break; }
      g[x + y * L.w] = b ? 1 : 0;
    }
    return g;
  }
  const fzFree = (x, y) => { const L = G.level, tx = Math.floor(x), ty = Math.floor(y); return tx > 0 && ty > 0 && tx < L.w - 1 && ty < L.h - 1 && !fzNav[tx + ty * L.w]; };
  function fzFlow(L, tx, ty) {
    const n = L.w * L.h, d = new Int16Array(n).fill(-1), q = new Int32Array(n);
    let h = 0, t = 0; const s = clamp(Math.floor(tx), 0, L.w - 1) + clamp(Math.floor(ty), 0, L.h - 1) * L.w;
    d[s] = 0; q[t++] = s;
    while (h < t) { const i = q[h++], x = i % L.w, y = (i / L.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h) continue; const j = nx + ny * L.w; if (d[j] >= 0 || fzNav[j]) continue; d[j] = d[i] + 1; q[t++] = j; } }
    return d;
  }
  // if a bot hasn't got anywhere for a while, wiggle free
  function fzStuck(G, p) {
    const B = p.bot_;
    if (B._ut > G.t) return { mx: Math.cos(B._ua), my: Math.sin(B._ua), jump: R() < .08 };
    if (!B._st || G.t - B._st > 1.2) { const moved = B._st ? dist(p.x, p.y, B._sx, B._sy) : 9; B._st = G.t; B._sx = p.x; B._sy = p.y; if (moved < .35 && Math.hypot(p.input.mx, p.input.my) > .3 && !p.frozen) { B._ut = G.t + .5 + R() * .4; B._ua = R() * TAU; B._ff = null; } }
    return null;
  }
  function fzGo(G, p, tx, ty, o) {
    const B = p.bot_, L = G.level, key = Math.floor(tx) + Math.floor(ty) * L.w;
    if (dist(p.x, p.y, tx, ty) < 2) return botSeek(G, p, tx, ty, o);
    if (B._fk !== key || !B._ff || G.t - B._ft > 1.2) { B._fk = key; B._ff = fzFlow(L, tx, ty); B._ft = G.t; }
    const f = B._ff, px = Math.floor(p.x), py = Math.floor(p.y);
    let bx = tx, by = ty, bd = f[px + py * L.w] >= 0 ? f[px + py * L.w] : 1e9;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      const nx = px + dx, ny = py + dy; if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h) continue;
      const v = f[nx + ny * L.w]; if (v < 0) continue;
      if (dx && dy && (fzNav[px + dx + py * L.w] || fzNav[px + (py + dy) * L.w])) continue;
      if (v < bd) { bd = v; bx = nx + .5; by = ny + .5; }
    }
    return botSeek(G, p, bx, by, Object.assign({ noHop: true }, o));
  }
  defMG({
    id: 'freezetag', name: 'Freeze Frame', store: 'cinema',
    blurb: 'The movie is paused and so are you, if the glowing ones catch you.',
    how: 'Glowing taggers freeze runners with a touch. Runners: stay free and stand by frozen friends to thaw them. Roles swap every 30 s or when everyone is frozen!',
    dur: 60, teams: true, shove: true, events: ['blackout', 'slippery', 'lowgrav'],
    size: [24, 22], bg: ['#1a0d22', '#5a1a3a'], actLabel: 'DASH', scoreLabel: 'points',
    build(L, r) {
      arena(L, 1, 1, 22, 20, 'cinema', '#3a1830', { stripe: '#ffd23f', wallH: 2.2 });
      L.fill(10, 1, 4, 20, 'red'); L.fill(1, 9, 22, 3, 'red');
      // posters and the screen-door signs on the back walls
      L.box({ x: 3, y: 1.02, w: 4, d: .3, z: .5, h: 1.4, col: '#ffd23f', kind: 'sign', text: 'NOW SHOWING', solid: 0, noShadow: 1 });
      L.box({ x: 15.5, y: 1.02, w: 5, d: .3, z: .5, h: 1.4, col: '#ff5fa2', kind: 'sign', text: 'FREEZE FRAME', solid: 0, noShadow: 1 });
      L.box({ x: 1.02, y: 14, w: .3, d: 4, z: .5, h: 1.4, col: '#3fe0b0', kind: 'sign', text: 'SCREEN 3', solid: 0, noShadow: 1 });
      // popcorn stand and ticket booth
      L.box({ x: 4, y: 4, w: 3, d: 1, h: 1.1, col: '#e2585a', kind: 'counter', top: '#fff6e6' });
      L.box({ x: 4.2, y: 4.1, w: 1, d: .8, z: 1.1, h: 1, col: '#ffd23f', kind: 'glass' });
      L.box({ x: 17, y: 15, w: 1, d: 3, h: 1.1, col: '#8a5cff', kind: 'counter', top: '#fff6e6' });
      L.box({ x: 17.1, y: 16.2, w: .8, d: .9, z: 1.1, h: 1, col: '#ffd23f', kind: 'glass' });
      // seat rows
      for (const y of [15, 17]) L.box({ x: 3, y, w: 5, d: .9, h: .9, col: '#b0283f', kind: 'sofa' });
      for (const x of [16, 18.5]) L.box({ x, y: 3.5, w: .9, d: 4, h: .9, col: '#b0283f', kind: 'sofa', back: 'y' });
      // velvet rope lines (jump them!) and pillars
      L.box({ x: 8, y: 6.5, w: .2, d: 2.5, h: .75, col: '#ffd23f', kind: 'rail' });
      L.box({ x: 15.8, y: 13, w: .2, d: 2.5, h: .75, col: '#ffd23f', kind: 'rail' });
      L.box({ x: 9, y: 16, w: 3, d: .2, h: .75, col: '#ffd23f', kind: 'rail' });
      L.box({ x: 13, y: 6, w: 3, d: .2, h: .75, col: '#ffd23f', kind: 'rail' });
      for (const [x, y] of [[8, 13], [16, 9]]) L.box({ x, y, w: 1, d: 1, h: 2.2, col: '#d8b45a', kind: 'pillar' });
      ringSpawns(L, 12, 10.5, 3.2, 8);
      fzNav = fzGrid(finishLevel(L));
    },
    init(G, r) {
      G.s.im = {}; G.s.th = {}; G.s.half = 0; G.s.ft = r.int(2); G.s._was = []; FZT.half = 0;
      if (G.host) fzRoles(G, 1);
    },
    update(G, dt) {
      const s = G.s;
      if (!s.half) fzRoles(G, 1);
      else if (mgTime() - s.rt >= FZ_ROT && s.time > 6) fzRoles(G, s.half + 1);
      if (s.rel && mgTime() >= s.rel) { s.rel = 0; for (const p of G.players) if (isIt(p)) p.speedMul = fzTeams() ? .9 : 1.02; G.netDirty = true; }
      for (const k in s.im) { s.im[k] = Math.max(0, s.im[k] - dt); if (!s.im[k]) delete s.im[k]; }
      const pl = alive(), its = pl.filter(isIt), runs = pl.filter(p => !isIt(p));
      // freezing
      for (const t of its) {
        if (s.rel || t.frozen || t.stun > 0 || (t._cd || 0) > G.t) continue;
        for (const r of runs) if (!r.frozen && !s.im[r.id] && Math.abs(r.z - t.z) < 1.3 && dist(t.x, t.y, r.x, r.y) < .82) { fzFreeze(G, t, r); break; }
      }
      // thawing
      for (const f of runs) {
        if (!f.frozen) continue;
        const near = runs.some(r => fzCanThaw(r, f) && dist(r.x, r.y, f.x, f.y) < 1.25);
        let v = (s.th[f.id] || 0) + (near ? dt / FZ_THAW : -dt * .5);
        if (v >= 1) {
          f.frozen = false; delete s.th[f.id]; s.im[f.id] = 2;
          const r = runs.filter(r => fzCanThaw(r, f)).sort((a, b) => dist(a.x, a.y, f.x, f.y) - dist(b.x, b.y, f.x, f.y))[0];
          if (r) { addScore(r, 3, 'RESCUE', '#7de3ff'); if (r.bot) setMood(r, 'cheer', 1); }
          if (f.bot) setMood(f, 'happy', 1);
          s.thw = { id: f.id, t: +mgTime().toFixed(2) };
          G.netDirty = true; continue;
        }
        if (v <= 0) delete s.th[f.id]; else s.th[f.id] = +v.toFixed(2);
      }
      // runners earn a point every 2 seconds they stay free
      for (const r of runs) if (!r.frozen) { r._sv = (r._sv || 0) + dt; if (r._sv >= 2) { r._sv -= 2; addScore(r, 1, false); } }
      if (runs.length && runs.every(r => r.frozen)) fzWipe(G);
    },
    tick(G, dt) {
      const s = G.s, me = G.me;
      if (s.half && s.half !== FZT.half) { FZT.half = s.half; FZT.show = 2.2; if (me) { sfx(isIt(me) ? 'alarm' : 'whoosh'); if (s.half > 1) flash('#7de3ff', .3); } }
      FZT.show = Math.max(0, (FZT.show || 0) - dt);
      if (s.fz && s.fz.t !== FZT.fz) { FZT.fz = s.fz.t; const p = G.players.find(q => q.id === s.fz.id); if (p) { burst(p.x, p.y, 1, 14, { type: 'spark', col: '#bff0ff', speed: 4, up: 4, life: .5, size: 2.4 }); if (p.local) { sfx('freeze'); shake(.25); setMood(p, 'shock', 2); } else sfxAt('freeze', p.x, p.y, { v: .6 }); } }
      if (s.thw && s.thw.t !== FZT.thw) { FZT.thw = s.thw.t; const p = G.players.find(q => q.id === s.thw.id); if (p) { burst(p.x, p.y, 1, 12, { type: 'drop', col: '#9fe0ff', speed: 3, up: 3, life: .6, size: 2.5 }); if (p.local) { sfx('thaw'); setMood(p, 'cheer', 1); } else sfxAt('thaw', p.x, p.y, { v: .6 }); } }
      // the glow trail of taggers
      if (G.quality !== 'low') for (const p of G.players) if (isIt(p) && !p.out && Math.random() < .25) burst(p.x, p.y, .3 + Math.random(), 1, { type: 'star', col: ['#ff9a2e', '#ffd23f', '#ff5fa2'], speed: .4, up: .6, life: .5, size: 3, g: 0 });
    },
    onHit(G, p, q) {
      // a tagger's dash freezes; runners can knock taggers back a little; runners don't shove each other
      if (isIt(p) && !isIt(q)) { if (!q.frozen && !G.s.im[q.id] && !G.s.rel) fzFreeze(G, p, q); return false; }
      if (!isIt(p) && isIt(q)) { kbPlayer(q, Math.cos(p.face) * 7, Math.sin(p.face) * 7, .45, 3); sparks(q.x, q.y, 1, 8, '#fff'); return false; }
      return false;
    },
    bot(G, p, dt) {
      const B = p.bot_, sk = B.skill || .7, s = G.s;
      if (p.frozen) return { mx: 0, my: 0 };
      const un = fzStuck(G, p); if (un) return un;
      if (isIt(p)) {
        B.think -= dt;
        if (B.think <= 0 || !B.tgt) {
          B.think = .5 + (1 - sk) * .6; let bd = 1e9; B.tgt = 0;
          for (const r of fzRunners()) { if (r.frozen) continue; let d = dist(p.x, p.y, r.x, r.y) + (s.im[r.id] ? 6 : 0); for (const o of G.players) if (o !== p && isIt(o) && o.bot_.tgt === r.id && dist(o.x, o.y, r.x, r.y) < d) d += 3; if (d < bd) { bd = d; B.tgt = r.id; } }
        }
        const r = G.players.find(q => q.id === B.tgt);
        if (!r || r.frozen) { B.tgt = 0; return botWander(G, p, dt); }
        const d = dist(p.x, p.y, r.x, r.y), lead = clamp(d / 8, 0, .5) * sk;
        const o = fzGo(G, p, r.x + r.vx * lead, r.y + r.vy * lead, {});
        o.sprint = d < 6 || p.stamina > .7;
        if (d < 1.9 && d > .9 && p.shoveCd <= 0 && R() < .05 + sk * .15) o.act = true;
        return o;
      }
      // runner: thaw friends when it's safe, else run from the nearest tagger
      let tg = null, td = 1e9;
      for (const q of G.players) if (isIt(q) && !q.out) { const d = dist(p.x, p.y, q.x, q.y); if (d < td) { td = d; tg = q; } }
      const danger = 4 + sk * 3;
      if (td > danger) {
        let f = null, fd = 1e9;
        for (const q of G.players) if (q.frozen && fzCanThaw(p, q)) { const d = dist(p.x, p.y, q.x, q.y); if (d < fd) { fd = d; f = q; } }
        if (f) { if (fd < .9) return { mx: 0, my: 0 }; return fzGo(G, p, f.x, f.y, { arrive: .6 }); }
      }
      if (!tg) return botWander(G, p, dt);
      B.think -= dt;
      if (B.think <= 0 || !B.fx || dist(p.x, p.y, B.fx, B.fy) < .8) {
        B.think = .3 + (1 - sk) * .5; let bs = -1e9;
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * TAU, rr = 2.5 + (i % 2) * 1.5, x = p.x + Math.cos(a) * rr, y = p.y + Math.sin(a) * rr;
          if (!fzFree(x, y) || !fzFree(p.x + Math.cos(a) * 1, p.y + Math.sin(a) * 1)) continue;
          let sc = 0; for (const q of G.players) if (isIt(q) && !q.out) sc += -6 / Math.max(.5, dist(x, y, q.x, q.y));
          sc -= Math.abs(x - 12) * .1 + Math.abs(y - 10.5) * .1 + R() * .3;
          if (sc > bs) { bs = sc; B.fx = x; B.fy = y; }
        }
        if (bs === -1e9) { B.fx = 12; B.fy = 10.5; }
      }
      const o = botSeek(G, p, B.fx, B.fy, {});
      o.sprint = td < 5;
      if (td < 1.6 && p.shoveCd <= 0 && R() < sk * .25) { const a = Math.atan2(tg.y - p.y, tg.x - p.x); o.mx = Math.cos(a); o.my = Math.sin(a); o.act = true; }
      return o;
    },
    prompt(G, me) {
      if (me.frozen) return '';
      return isIt(me) ? 'Dash-tag a runner' : 'Dash to knock a tagger back';
    },
    drawFloor(G, c) {
      const s = G.s;
      for (const p of G.players) {
        if (p.out) continue;
        if (isIt(p)) { const k = .5 + Math.sin(G.t * 8 + p.id) * .5; c.fillStyle = `rgba(255,154,46,${.25 + k * .2})`; ellipse(c, p.x, p.y, Math.max(0, p.z * 0), .9 + k * .15, .9 + k * .15); c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5; c.stroke(); }
        const th = s.th && s.th[p.id];
        if (p.frozen) { c.strokeStyle = 'rgba(160,230,255,.5)'; c.lineWidth = 2; c.setLineDash([5, 5]); ellipse(c, p.x, p.y, .02, 1.25, 1.25); c.stroke(); c.setLineDash([]); }
        if (th) { c.strokeStyle = '#7de3ff'; c.lineWidth = 5; c.beginPath(); c.ellipse(isoX(p.x, p.y), isoY(p.x, p.y, .02), 1.25 * IW * 1.41, 1.25 * IH * 1.41, 0, -Math.PI / 2, -Math.PI / 2 + TAU * th); c.stroke(); }
      }
    },
    drawPlayer(G, c, p) {
      const s = G.s, x = isoX(p.x, p.y);
      if (isIt(p)) {
        const y = isoY(p.x, p.y, p.z + 2.15) + Math.sin(G.t * 6) * 2;
        c.fillStyle = '#ff9a2e'; c.strokeStyle = PAL.ink; c.lineWidth = 1.5; rrect(c, x - 11, y - 8, 22, 14, 6); c.fill(); c.stroke();
        c.font = "900 10px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('IT', x, y - 1);
      } else if (s.im && s.im[p.id] && !p.frozen) {
        c.globalAlpha = .35 + Math.sin(G.t * 20) * .15; c.strokeStyle = '#bff0ff'; c.lineWidth = 2; c.beginPath(); c.arc(x, isoY(p.x, p.y, p.z + .8), 24, 0, TAU); c.stroke(); c.globalAlpha = 1;
      }
    },
    hud(G, c) {
      const s = G.s, me = G.me; if (s.phase !== 'play' || !s.half) return;
      const runs = fzRunners(), free = runs.filter(p => !p.frozen).length;
      const x = V.W / 2, y = V.H - 104;
      const txt = s.rel ? `Taggers released in ${Math.max(1, Math.ceil(s.rel - mgTime()))}…` : `Tag round ${s.half} · runners free ${free}/${runs.length} · swap in ${Math.max(0, Math.ceil(Math.min(s.time, FZ_ROT - (mgTime() - s.rt))))}`;
      c.font = "800 13px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(txt).width + 24; c.fillStyle = 'rgba(30,23,64,.65)'; rrect(c, x - w / 2, y - 12, w, 24, 12); c.fill(); c.fillStyle = '#fff'; c.fillText(txt, x, y);
      if (FZT.show > 0 && me) {
        const a = Math.min(1, FZT.show), it = isIt(me);
        c.globalAlpha = a; c.font = "900 40px 'Lilita One', 'Baloo 2', sans-serif"; c.lineWidth = 8; c.strokeStyle = PAL.ink;
        const t1 = it ? "YOU'RE IT!" : 'RUN!', t2 = it ? 'Touch runners to freeze them' : 'Dodge the glowing taggers, thaw frozen friends';
        c.strokeText(t1, x, V.H * .36); c.fillStyle = it ? '#ff9a2e' : '#7de3ff'; c.fillText(t1, x, V.H * .36);
        c.font = "800 16px 'Baloo 2', sans-serif"; c.lineWidth = 5; c.strokeText(t2, x, V.H * .36 + 34); c.fillStyle = '#fff'; c.fillText(t2, x, V.H * .36 + 34); c.globalAlpha = 1;
      }
    }
  });
  function fzFreeze(G, t, r) {
    r.frozen = true; r.vx = r.vy = 0; t._cd = G.t + .5;
    addScore(t, 3, 'FROZEN!', '#7de3ff');
    if (t.bot) { setMood(t, 'grin', 1); setPose(t, 'cheer', .5); t.bot_.tgt = 0; }
    if (r.bot) setMood(r, 'shock', 3);
    G.s.fz = { id: r.id, t: +mgTime().toFixed(2) + R() * .001 };
    G.netDirty = true;
  }
}
