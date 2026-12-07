// ARCADE HIGH-SCORE BATTLE: everyone has a cabinet. Hit E when the marker is in the zone; streaks multiply, the zone shrinks.
// Leave your cabinet to shove a rival off theirs and break their streak. Each player's game lives in G.s.ar[id] and the
// host judges every press with the shared clock (mgTime), so it works the same online.
{
  const AR_CABS = [];
  for (let i = 0; i < 4; i++) { AR_CABS.push({ x: 3 + i * 3.6, y: .2, w: 1.5, d: 1, f: 'y', px: 3.75 + i * 3.6, py: 2.25 }); AR_CABS.push({ x: .2, y: 3.4 + i * 3.1, w: 1, d: 1.5, f: 'x', px: 2.25, py: 4.15 + i * 3.1 }); }
  const AR_COLS = ['#ff5fa2', '#3fe0b0', '#ffd23f', '#3d8bff', '#a46cff', '#ff9a2e', '#22c3d8', '#b6ef3a'];
  const arTri = u => { u = ((u % 2) + 2) % 2; return 1 - Math.abs(u - 1); };
  const arMark = (st, t) => arTri(st.f + (t - st.t0) * st.v);
  const arAtPad = (p, st) => st && dist(p.x, p.y, AR_CABS[st.c].px, AR_CABS[st.c].py) < 1.15 && p.z < .6;
  const arMult = k => 1 + Math.min(4, Math.floor(k / 4));
  const AR_SEEN = {};
  function arReset(st, t, r = R) { st.k = 0; st.w = .34; st.v = .62; st.z = .25 + r() * .5; st.t0 = t; st.f = r() * 2; }
  function arNext(st, t) { st.w = Math.max(.075, st.w * .9); st.v = Math.min(1.85, st.v + .075); st.z = st.w / 2 + .04 + R() * (1 - st.w - .08); st.t0 = t; st.f = R() * 2; }
  // the timing bar, in whatever space the caller set up
  function arBar(c, st, x, y, w, h, t, col) {
    c.fillStyle = '#120c2a'; rrect(c, x - 3, y - 3, w + 6, h + 6, h * .5); c.fill();
    c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    const hot = Math.min(1, st.k / 12);
    c.fillStyle = `hsl(${140 - hot * 140},90%,55%)`; c.fillRect(x + (st.z - st.w / 2) * w, y, st.w * w, h);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x + (st.z - st.w * .075) * w, y, st.w * .15 * w, h);
    const m = arMark(st, t), locked = t < st.l;
    c.fillStyle = locked ? '#6c6690' : '#fff'; c.fillRect(x + m * w - 2, y - 4, 4, h + 8);
  }
  ENTDRAW.artok = (c, e) => {
    const x = isoX(e.x, e.y), y = isoY(e.x, e.y, .55 + Math.sin(G.t * 4 + e.id) * .12), w = Math.abs(Math.cos(G.t * 3 + e.id));
    c.fillStyle = e.x2 ? '#3fe0b0' : '#ffd23f'; c.beginPath(); c.ellipse(x, y, 10 * w + 1.5, 10, 0, 0, TAU); c.fill();
    c.strokeStyle = e.x2 ? '#138a6a' : '#b07a00'; c.lineWidth = 2; c.stroke();
    if (w > .35) { c.fillStyle = e.x2 ? '#0b4a3a' : '#8a5a00'; c.font = "900 10px 'Baloo 2', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(x, y); c.scale(w, 1); c.fillText(e.x2 ? 'x2' : '¢', 0, 1); c.restore(); }
  };
  defMG({
    id: 'arcade', name: 'High Score Hustle', store: 'arcade',
    blurb: 'Nail the timing, build a streak, and shove rivals off their machines.',
    how: 'At your cabinet press E when the marker is in the green zone. Away from it, E shoves.',
    dur: 70, teams: false, shove: false, noJump: false, events: ['slippery', 'lowgrav'],
    size: [18, 17], bg: ['#120a30', '#3a1a6a'], actLabel: 'PLAY', scoreLabel: 'points',
    build(L) {
      arena(L, 0, 0, 18, 17, 'arcade', '#4b3a9a', { stripe: '#ff5fa2', wallH: 2.4 });
      AR_CABS.forEach((cb, i) => L.box({ x: cb.x, y: cb.y, w: cb.w, d: cb.d, h: 2.1, col: ['#c2407c', '#2fae8a', '#c9a020', '#2f68c9', '#7a48c9', '#c9752a', '#1a98a8', '#8cb82c'][i], kind: 'arcade', facing: cb.f, glow: AR_COLS[i] }));
      L.box({ x: 16.6, y: .3, w: 1, d: 1, h: 1.2, col: '#8a5cff', kind: 'plant' });
      L.box({ x: 9, y: 9, w: 1.4, d: 1.4, h: .6, col: '#ff5fa2', kind: 'mattress', bounce: 1.3 });
      for (let i = 0; i < 8; i++) L.spawns.push([AR_CABS[i].px, AR_CABS[i].py]);
    },
    init(G, r) {
      G.s.ar = {};
      G.players.forEach((p, i) => { const st = { c: i % 8, k: 0, w: .34, v: .62, z: .5, t0: 0, f: 0, l: 0, m: 0, h: 0, n: 0, b: 0 }; arReset(st, 0, r); G.s.ar[p.id] = st; setPos(p, AR_CABS[i % 8].px, AR_CABS[i % 8].py); p.face = AR_CABS[i % 8].f === 'y' ? -Math.PI / 2 : Math.PI; });
      G.s._tok = 4; G.s._cd = {};
      for (const k in AR_SEEN) delete AR_SEEN[k];
    },
    update(G, dt) {
      const s = G.s, t = mgTime();
      s._tok -= dt;
      const toks = G.ents.filter(e => e.k === 'artok');
      if (s._tok <= 0 && toks.length < 3) {
        s._tok = 4 + R() * 3;
        addEnt({ k: 'artok', x: 4 + R() * 12, y: 4 + R() * 11, z: 0, x2: R() < .3 ? 1 : 0, sh: .3, glow: 1.5 });
        G.netDirty = true;
      }
      for (const e of toks) for (const p of alive()) if (dist(p.x, p.y, e.x, e.y) < .75 && p.z < 1.5) {
        delEnt(e); G.netDirty = true; sparks(e.x, e.y, .6, 10, e.x2 ? '#3fe0b0' : '#ffd23f');
        if (e.x2) { s.ar[p.id].m = t + 8; pop(p.x, p.y, 2.4, 'DOUBLE SCORE!', '#3fe0b0', 16); if (p.local) sfx('gem'); else sfxAt('gem', p.x, p.y); }
        else { addScore(p, 6, 'TOKEN'); if (!p.local) sfxAt('coin', p.x, p.y); }
        break;
      }
    },
    tick(G, dt) {
      // hit and miss feedback from the synced state, so every machine shows it
      const ar = G.s.ar; if (!ar) return;
      for (const p of G.players) {
        const st = ar[p.id]; if (!st) continue;
        const o = AR_SEEN[p.id] || (AR_SEEN[p.id] = { h: st.h, n: st.n });
        const cb = AR_CABS[st.c];
        if (st.h > o.h) { sparks(cb.px, cb.py - .3, 2.4, 8 + Math.min(st.k, 10), AR_COLS[st.c]); if (st.k % 4 === 0 && st.k) confetti(cb.px, cb.py, 2.5, 20); if (p.local) { sfx('note', { f: 440 * Math.pow(2, Math.min(st.k, 14) / 12), gap: 0 }); if (st.k % 4 === 0 && st.k) sfx('fanfare'); } }
        if (st.n > o.n) { smoke(cb.px, cb.py, 2.2, 6, '#6c6690'); if (p.local) { sfx('miss'); shake(.15); } }
        o.h = st.h; o.n = st.n;
      }
    },
    action(G, p) {
      const s = G.s, st = s.ar[p.id], t = mgTime(); if (!st) return true;
      const snd = n => { if (p.local) sfx(n); else sfxAt(n, p.x, p.y, { v: .5 }); };
      if (arAtPad(p, st)) {
        if (t < st.l) return true;
        const m = arMark(st, t), off = Math.abs(m - st.z);
        if (off <= st.w / 2 + .02) {
          st.k++; st.h++; st.b = Math.max(st.b, st.k);
          const perfect = off < st.w * .12;
          const pts = (2 + (perfect ? 2 : 0)) * arMult(st.k) * (t < st.m ? 2 : 1);
          addScore(p, pts, perfect ? 'PERFECT' : false, '#3fe0b0');
          if (st.k % 4 === 0) { pop(p.x, p.y, 3, `${st.k} STREAK!`, AR_COLS[st.c], 18); setMood(p, 'cheer', 1); }
          arNext(st, t);
        } else {
          if (st.k >= 4) pop(p.x, p.y, 2.6, 'STREAK LOST', '#ff9ec6', 15);
          else pop(p.x, p.y, 2.4, 'MISS', '#c9c2e0', 14);
          arReset(st, t); st.n++; st.l = t + .7; setMood(p, 'sad', 1);
        }
        G.netDirty = true; return true;
      }
      // away from your machine: shove whoever is in front of you
      if ((s._cd[p.id] || 0) > t) return true;
      s._cd[p.id] = t + .8;
      let q = null, bd = 1.7;
      for (const o of alive()) {
        if (o === p) continue;
        const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy); if (d > bd || Math.abs(o.z - p.z) > 1) continue;
        if (d > .6 && (dx * Math.cos(p.face) + dy * Math.sin(p.face)) / d < .2) continue;
        q = o; bd = d;
      }
      if (!q) { snd('swish'); return true; }
      const a = Math.atan2(q.y - p.y, q.x - p.x);
      kbPlayer(q, Math.cos(a) * 9, Math.sin(a) * 9, .75, 4.5);
      sparks(q.x, q.y, 1, 10, '#fff'); snd('bonk'); setMood(p, 'grin', 1);
      const qs = s.ar[q.id];
      if (qs && arAtPad(q, qs) && qs.k > 0) {
        const lost = qs.k;
        arReset(qs, t); qs.n++; qs.l = t + 1;
        pop(q.x, q.y, 2.6, 'COMBO BROKEN!', '#ff9a2e', 17);
        addScore(p, 2 + Math.min(8, lost), 'SABOTAGE', '#ff9ec6');
        shake(.25);
      } else pop(q.x, q.y, 2.2, 'BONK!', '#ffd23f', 15);
      G.netDirty = true;
      return true;
    },
    bot(G, p, dt) {
      const B = p.bot_, s = G.s, st = s.ar[p.id], t = mgTime(), sk = B.skill || .7; if (!st) return {};
      const cb = AR_CABS[st.c];
      B.arT = (B.arT || 0) - dt;
      // now and then, go and wreck the leader's streak
      if (!B.arR && B.arT <= 0) {
        B.arT = 3 + R() * 3;
        let tgt = null;
        for (const q of alive()) { const qs = s.ar[q.id]; if (q !== p && qs && qs.k >= 5 && arAtPad(q, qs) && (!tgt || qs.k > s.ar[tgt.id].k)) tgt = q; }
        if (tgt && st.k < 4 && R() < .2 + sk * .35) { B.arR = tgt.id; B.arRT = t + 5; }
        else {
          const tok = G.ents.find(e => e.k === 'artok' && dist(e.x, e.y, cb.px, cb.py) < 5 + (e.x2 ? 3 : 0));
          if (tok && st.k < 3 && R() < .6) { B.arTok = tok.id; B.arRT = t + 4; }
        }
      }
      if (B.arR) {
        const q = G.players.find(o => o.id === B.arR);
        if (!q || q.out || t > B.arRT) B.arR = 0;
        else {
          const d = dist(p.x, p.y, q.x, q.y);
          if (d < 1.1) { p.face = Math.atan2(q.y - p.y, q.x - p.x); B.arR = 0; B.arT = 2 + R() * 3; return { mx: 0, my: 0, act: true }; }
          return botSeek(G, p, q.x, q.y, { sprint: true });
        }
      }
      if (B.arTok) {
        const e = entById(B.arTok);
        if (!e || t > B.arRT) B.arTok = 0; else return botSeek(G, p, e.x, e.y, { sprint: true });
      }
      if (!arAtPad(p, st) || dist(p.x, p.y, cb.px, cb.py) > .6) { B.arAt = 0; return botSeek(G, p, cb.px, cb.py, { arrive: .8, sprint: dist(p.x, p.y, cb.px, cb.py) > 3 }); }
      p.face = cb.f === 'y' ? -Math.PI / 2 : Math.PI;
      if (t < st.l) { B.arAt = 0; return { mx: 0, my: 0 }; }
      // aim for the middle of the zone, with a human-ish timing error
      if (!B.arAt || B.arV !== st.t0) {
        const u = st.f + (t - st.t0) * st.v, n = Math.floor(u / 2) * 2;
        let nu = 1e9; for (const c of [n + st.z, n + 2 - st.z, n + 2 + st.z, n + 4 - st.z]) if (c > u + .02 && c < nu) nu = c;
        const sig = .04 + (1 - sk) * .12;
        const err = (R() + R() + R() - 1.5) * sig * 1.6;
        B.arAt = t + (nu - u) / st.v + err + (R() < .04 * (1 - sk) ? .3 : 0); B.arV = st.t0;
      }
      if (t >= B.arAt) { B.arAt = 0; B.arV = -1; return { mx: 0, my: 0, act: true }; }
      return { mx: 0, my: 0 };
    },
    prompt(G, me) {
      const st = G.s.ar && G.s.ar[me.id]; if (!st) return '';
      if (arAtPad(me, st)) return mgTime() < st.l ? 'Wait…' : 'Hit it in the zone!';
      return 'Shove a rival (your cabinet glows)';
    },
    drawFloor(G, c) {
      const ar = G.s.ar; if (!ar) return;
      for (const p of G.players) {
        const st = ar[p.id]; if (!st) continue; const cb = AR_CABS[st.c];
        const mine = p === G.me, pulse = .5 + Math.sin(G.t * 4) * .5;
        c.fillStyle = rgba(AR_COLS[st.c], mine ? .35 + pulse * .2 : .25); ellipse(c, cb.px, cb.py, .01, .85, .85); c.fill();
        c.strokeStyle = mine ? '#fff' : AR_COLS[st.c]; c.lineWidth = mine ? 3 : 2; c.stroke();
      }
    },
    drawTop(G, c) {
      const ar = G.s.ar; if (!ar) return; const t = mgTime();
      for (const p of G.players) {
        const st = ar[p.id]; if (!st) continue; const cb = AR_CABS[st.c];
        const cx_ = cb.x + cb.w / 2, cy_ = cb.y + cb.d / 2, x = isoX(cx_, cy_), y = isoY(cx_, cy_, 2.75);
        arBar(c, st, x - 34, y - 6, 68, 10, t, AR_COLS[st.c]);
        if (st.k > 0) floatText(c, st.k + (st.k >= 4 ? ' x' + arMult(st.k) : ''), cx_, cy_, 3.35, 12 + Math.min(st.k, 12) * .6, st.k >= 8 ? '#ffd23f' : '#fff');
        if (t < st.m) floatText(c, 'x2', cx_ + .8, cy_ - .8, 3.2, 11, '#3fe0b0');
      }
    },
    hud(G, c) {
      const me = G.me, st = me && G.s.ar && G.s.ar[me.id]; if (!st || G.s.phase !== 'play') return;
      const t = mgTime(), w = Math.min(420, V.W * .7), h = 22, x = (V.W - w) / 2, y = V.H - (G.touch ? 220 : 92);
      c.globalAlpha = arAtPad(me, st) ? 1 : .55;
      arBar(c, st, x, y, w, h, t, AR_COLS[st.c]);
      c.font = "800 14px 'Baloo 2', sans-serif"; c.textAlign = 'left'; c.textBaseline = 'bottom'; c.fillStyle = '#fff';
      c.fillText(`STREAK ${st.k}   x${arMult(st.k)}${t < st.m ? '  DOUBLE!' : ''}`, x, y - 8);
      c.textAlign = 'right'; c.fillText(`BEST ${st.b}`, x + w, y - 8);
      c.globalAlpha = 1;
    }
  });
}
