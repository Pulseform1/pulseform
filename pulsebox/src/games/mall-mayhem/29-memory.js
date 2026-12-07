// MEMORY CHALLENGE in the electronics store: the TV wall flashes a sequence of coloured symbols, then everyone must stand on
// the matching floor pads in order. At each buzzer every other pad drops away. Sequences grow every wave.
{
  const MM_COL = ['#ff5fa2', '#3d8bff', '#ffd23f', '#3fe0b0', '#a46cff', '#ff9a2e', '#22c3d8', '#b6ef3a', '#f0533a'];
  const MM_SYM = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond', 'cross', 'moon', 'bolt'];
  const MM_ON = .62, MM_GAP = .24, MM_DROP = 1.15, MM_X = 3, MM_Y = 3;
  const mmPad = (x, y) => { const gx = Math.floor((x - MM_X) / 3), gy = Math.floor((y - MM_Y) / 3); return gx < 0 || gy < 0 || gx > 2 || gy > 2 ? -1 : gx + gy * 3; };
  const mmCen = i => [MM_X + (i % 3) * 3 + 1.5, MM_Y + ((i / 3) | 0) * 3 + 1.5];
  const mmStep = w => Math.max(1.7, 2.9 - w * .3);
  // the pad currently flashing during the show, or -1
  function mmLit(s, t) {
    if (s.mp !== 'show') return -1;
    const k = (t - s.t0) / (MM_ON + MM_GAP), i = Math.floor(k);
    return i >= 0 && i < s.sq.length && k - i < MM_ON / (MM_ON + MM_GAP) ? s.sq[i] : -1;
  }
  // a symbol in a unit box centred on 0,0 (radius about 1)
  function mmSym(c, k) {
    c.beginPath();
    switch (MM_SYM[k]) {
      case 'circle': c.arc(0, 0, .8, 0, TAU); break;
      case 'square': c.rect(-.7, -.7, 1.4, 1.4); break;
      case 'triangle': c.moveTo(0, -.85); c.lineTo(.8, .65); c.lineTo(-.8, .65); c.closePath(); break;
      case 'star': starPath(c, 0, 0, .95, .42, 5); break;
      case 'heart': c.save(); c.scale(.06, .06); c.translate(0, 2); heartPath(c, 15); c.restore(); break;
      case 'diamond': c.moveTo(0, -.95); c.lineTo(.65, 0); c.lineTo(0, .95); c.lineTo(-.65, 0); c.closePath(); break;
      case 'cross': { const a = .27, b = .85; [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); break; }
      case 'moon': c.arc(0, 0, .85, .6, TAU - .6); c.arc(.45, 0, .62, TAU - 1.1, 1.1, true); c.closePath(); break;
      case 'bolt': c.moveTo(.2, -.95); c.lineTo(-.55, .1); c.lineTo(-.05, .1); c.lineTo(-.25, .95); c.lineTo(.55, -.15); c.lineTo(.05, -.15); c.closePath(); break;
    }
  }
  function mmIcon(c, k, x, y, r, glow, lw = 2.4) {
    c.save(); c.translate(x, y); c.scale(r, r);
    mmSym(c, k); c.fillStyle = MM_COL[k]; c.fill('nonzero');
    c.lineWidth = lw / r; c.strokeStyle = glow ? '#fff' : PAL.ink; c.stroke();
    c.restore();
  }
  defMG({
    id: 'memory', name: 'Screen Scene Memory', store: 'electronics',
    blurb: 'Watch the screens, remember the order, stand on the right pads… or drop!',
    how: 'Memorise the flashing symbols. Then stand on each pad in order before the buzzer.',
    dur: 80, teams: false, shove: true, noJump: true, events: [],
    size: [15, 15], bg: ['#0c1a33', '#1d3f6a'], actLabel: 'SHOVE', scoreLabel: 'points',
    build(L) {
      arena(L, MM_X, MM_Y, 9, 9, 'tile', '#d8e2ee', { stripe: '#3d8bff', wallH: 1.6 });
      // the TV wall
      L.box({ x: MM_X, y: MM_Y - 1.2, w: 9, d: .8, h: 4.6, col: '#2a3550', kind: 'plain', hidden: 1 });
      L.box({ x: MM_X - .6, y: MM_Y + 9.4, w: .5, d: .5, h: 1, col: '#ccc', kind: 'plant' });
      L.box({ x: MM_X + 9.4, y: MM_Y - .6, w: .5, d: .5, h: 1, col: '#ccc', kind: 'plant' });
      L.fill(0, 0, 15, 15, 0); L.fill(MM_X, MM_Y, 9, 9, 'tile');
      L.killZ = -5;
      for (let i = 0; i < 8; i++) L.spawns.push([MM_X + 2 + (i % 4) * 1.7, MM_Y + 3.5 + (i >> 2) * 2]);
    },
    init(G, r) {
      const s = G.s;
      s.w = 0; s.mp = 'rest'; s.t0 = 1.2; s.sq = []; s.si = 0; s.dl = 0; s.safe = -1; s.du = 0; s._ok = {};
    },
    update(G, dt) {
      const s = G.s, t = mgTime();
      if (s.mp === 'rest' && t >= s.t0) {
        s.w++; const n = 2 + s.w, sq = [];
        for (let i = 0; i < n; i++) { let k; do { k = (R() * 9) | 0; } while (k === sq[i - 1]); sq.push(k); }
        s.sq = sq; s.mp = 'show'; s.t0 = r2(t + .3); s.si = 0; s._ok = {}; for (const p of G.players) s._ok[p.id] = 1;
        G.netDirty = true;
      } else if (s.mp === 'show' && t >= s.t0 + s.sq.length * (MM_ON + MM_GAP) + .35) {
        s.mp = 'go'; s.si = 0; s.dl = r2(t + mmStep(s.w) + .4); G.netDirty = true;
      } else if (s.mp === 'go' && t >= s.dl) {
        const want = s.sq[s.si];
        for (const p of G.players) {
          if (p.out) continue;
          const pad = p.z > -.5 ? mmPad(p.x, p.y) : -1;
          if (pad === want) { addScore(p, 3 + s.w, false); pop(p.x, p.y, 2.3, '+' + (3 + s.w), '#3fe0b0', 15); setMood(p, 'happy', .8); }
          else { s._ok[p.id] = 0; if (p.rs > 0) addScore(p, -Math.min(2, p.rs), false); pop(p.x, p.y, 2.3, 'WRONG!', '#ff9ec6', 15); setMood(p, 'shock', 1.5); }
        }
        s.mp = 'drop'; s.safe = want; s.du = r2(t + MM_DROP); G.netDirty = true;
      } else if (s.mp === 'drop' && t >= s.du) {
        s.si++; s.safe = -1;
        if (s.si < s.sq.length) { s.mp = 'go'; s.dl = r2(t + mmStep(s.w)); }
        else {
          for (const p of G.players) if (s._ok[p.id] && !p.out) { addScore(p, 5, 'PERFECT WAVE', '#ffd23f'); confetti(p.x, p.y, 1.5, 15); setMood(p, 'cheer', 1.5); setPose(p, 'cheer', 1); }
          s.mp = 'rest'; s.t0 = r2(t + 1.4);
        }
        G.netDirty = true;
      }
    },
    tick(G, dt) {
      const s = G.s, L = G.level, t = mgTime();
      if (!s.sq) return;
      // the floor drops under every pad but the right one, on every machine
      const dropping = s.mp === 'drop' && t < s.du;
      for (let i = 0; i < 9; i++) { const [cx_, cy_] = mmCen(i); L.fill(cx_ - 1.5, cy_ - 1.5, 3, 3, dropping && i !== s.safe ? 0 : FL.tile); }
      // sounds for the show and the buzzer
      const lit = mmLit(s, t), K = this._k || (this._k = { lit: -1, mp: '', si: -1 });
      if (lit !== K.lit && lit >= 0) { sfx('note', { f: 330 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12, 14][lit] / 12), gap: 0 }); burst(mmCen(lit)[0], mmCen(lit)[1], .2, 10, { type: 'spark', col: MM_COL[lit], speed: 3, up: 4, life: .5, size: 2.5 }); }
      if (s.mp !== K.mp) {
        if (s.mp === 'go' && K.mp === 'show') sfx('go');
        if (s.mp === 'drop') { sfx('buzz'); shake(.25); const [cx_, cy_] = mmCen(s.safe); confetti(cx_, cy_, .5, 12); }
        if (s.mp === 'show') sfx('ding');
      }
      if (s.mp === 'go' && s.dl - t < 1.2 && ((s.dl - t) * 4 | 0) !== K.tk) { K.tk = (s.dl - t) * 4 | 0; sfx('tick', { gap: 0 }); }
      K.lit = lit; K.mp = s.mp; K.si = s.si;
    },
    bot(G, p, dt) {
      const B = p.bot_, s = G.s, t = mgTime(), sk = B.skill || .7;
      if (s.mp !== 'go') { B.mmK = -1; if (s.mp === 'show' || s.mp === 'rest') return botSeek(G, p, MM_X + 4.5 + Math.sin(p.id) * 1.5, MM_Y + 4.5 + Math.cos(p.id) * 1.5, { arrive: 1.5, sprint: false }); return { mx: 0, my: 0 }; }
      const key = s.w * 100 + s.si;
      if (B.mmK !== key) {
        B.mmK = key; B.mmD = t + .25 + R() * (1.1 - sk * .7);
        const pc = clamp(.98 - (1 - sk) * .45 - s.si * .045 - s.w * .035, .3, .98);
        const want = s.sq[s.si];
        if (R() < pc) B.mmP = want;
        else { const gx = want % 3, gy = (want / 3) | 0, a = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [gx + dx, gy + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < 3 && y < 3); const q = a[(R() * a.length) | 0]; B.mmP = q[0] + q[1] * 3; }
        B.mmOx = (R() - .5) * 1.6; B.mmOy = (R() - .5) * 1.6;
      }
      if (t < B.mmD) return { mx: 0, my: 0 };
      const [cx_, cy_] = mmCen(B.mmP), tx = cx_ + B.mmOx, ty = cy_ + B.mmOy;
      const near = G.players.find(q => q !== p && !q.out && dist(p.x, p.y, q.x, q.y) < 1);
      const o = botSeek(G, p, tx, ty, { arrive: .8, sprint: dist(p.x, p.y, tx, ty) > 2.5 });
      if (near && mmPad(p.x, p.y) === B.mmP && R() < .006 + sk * .006) { p.face = Math.atan2(near.y - p.y, near.x - p.x); o.act = true; }
      return o;
    },
    onFall(G, p) {
      const s = G.s, k = s.safe >= 0 ? s.safe : 4, [cx_, cy_] = mmCen(k);
      setPos(p, cx_ + (R() - .5), cy_ + (R() - .5), 3.5);
      p.stats.falls++;
    },
    prompt() { return ''; },
    drawFloor(G, c) {
      const s = G.s, t = mgTime(), lit = mmLit(s, t), dropping = s.mp === 'drop' && t < s.du;
      for (let i = 0; i < 9; i++) {
        if (dropping && i !== s.safe) continue;
        const [cx_, cy_] = mmCen(i), on = i === lit, safe = dropping && i === s.safe;
        c.fillStyle = on ? MM_COL[i] : safe ? shade(MM_COL[i], .25) : shade(MM_COL[i], -.3);
        c.beginPath(); pQuad(c, cx_ - 1.42, cy_ - 1.42, .01, 2.84, 2.84); c.fill();
        c.strokeStyle = on || safe ? '#fff' : shade(MM_COL[i], -.2); c.lineWidth = on || safe ? 4 : 2; c.stroke();
        c.save(); c.transform(IW, IH, -IW, IH, isoX(cx_, cy_), isoY(cx_, cy_, .02));
        c.globalAlpha = on || safe ? 1 : .55; mmIcon(c, i, 0, 0, .95, on || safe, .09); c.globalAlpha = 1;
        c.restore();
      }
      // the TV wall: three screens (drawn here, behind everything; the low arena wall covers its foot)
      isoBox(c, MM_X - .2, MM_Y - 1.2, 0, 9.4, .8, 4.6, '#2a3550', 7);
      for (let k = 0; k < 4; k++) { c.fillStyle = MM_COL[(k * 2 + ((G.t * 2) | 0)) % 9]; c.beginPath(); c.arc(isoX(MM_X + .4 + k * 2.8, MM_Y - .4), isoY(MM_X + .4 + k * 2.8, MM_Y - .4, 4.45), 2.5, 0, TAU); c.fill(); }
      const z0 = 1.65, x0 = MM_X + .15, y0 = MM_Y - .4;
      for (let k = 0; k < 3; k++) {
        const u0 = k * 3 + .15, u1 = k * 3 + 2.85;
        c.fillStyle = '#0a0f1e'; faceRect(c, 'y', x0, y0, z0, u0, 0, u1, 3); c.fill();
        c.strokeStyle = '#5a6a90'; c.lineWidth = 2; c.stroke();
      }
      c.save();
      c.transform(IW, IH, 0, -ZPX, isoX(x0, y0), isoY(x0, y0, z0));
      c.scale(1, -1);
      const T = (txt, u, v, sz, col) => { c.font = `900 ${sz}px 'Lilita One', 'Baloo 2', sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.save(); c.translate(u, v); c.scale(1 / 40, 1 / 40); c.fillText(txt, 0, 0); c.restore(); };
      if (lit >= 0) { mmIcon(c, lit, 4.5, -1.5, 1.15, true, .08); c.globalAlpha = .5; mmIcon(c, lit, 1.5, -1.5, .7, true, .08); mmIcon(c, lit, 7.5, -1.5, .7, true, .08); c.globalAlpha = 1; }
      else if (s.mp === 'go' || s.mp === 'drop') {
        T(s.mp === 'drop' ? 'DROP!' : 'GO!', 4.5, -2.1, 34, s.mp === 'drop' ? '#ff9ec6' : '#3fe0b0');
        T(`STEP ${s.si + 1}/${s.sq.length}`, 4.5, -.95, 22, '#fff');
        if (s.mp === 'drop' && s.safe >= 0) { mmIcon(c, s.safe, 1.5, -1.5, .8, true, .08); mmIcon(c, s.safe, 7.5, -1.5, .8, true, .08); }
        else { T('?', 1.5, -1.5, 60, '#3d8bff'); T('?', 7.5, -1.5, 60, '#3d8bff'); }
      } else if (s.mp === 'show') { T('WATCH!', 4.5, -1.5, 34, '#ffd23f'); }
      else { T(s.w ? 'NEXT WAVE' : 'GET READY', 4.5, -1.8, 26, '#ffd23f'); T(`WAVE ${s.w + 1}`, 4.5, -.9, 22, '#fff'); }
      c.restore();
    },
    hud(G, c) {
      const s = G.s, t = mgTime(); if (G.s.phase !== 'play' || !s.sq) return;
      const n = s.sq.length, sz = 30, gap = 6, w = n * (sz + gap) - gap, x0 = (V.W - w) / 2, y0 = 96;
      c.fillStyle = 'rgba(12,20,45,.78)'; rrect(c, x0 - 14, y0 - 22, w + 28, sz + 50, 14); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "800 13px 'Baloo 2', sans-serif";
      const msg = s.mp === 'show' ? `WAVE ${s.w} · WATCH THE SCREENS!` : s.mp === 'go' ? `STEP ${s.si + 1} OF ${n} · GET ON THE PAD!` : s.mp === 'drop' ? 'DROP!' : 'NEXT WAVE…';
      c.fillStyle = s.mp === 'go' ? '#3fe0b0' : s.mp === 'drop' ? '#ff9ec6' : '#ffd23f'; c.fillText(msg, V.W / 2, y0 - 10);
      const lit = mmLit(s, t), shown = s.mp === 'show' ? Math.floor((t - s.t0) / (MM_ON + MM_GAP)) : n;
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (sz + gap) + sz / 2, y = y0 + sz / 2 + 4;
        c.fillStyle = i === s.si && (s.mp === 'go' || s.mp === 'drop') ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.08)'; rrect(c, x - sz / 2, y - sz / 2, sz, sz, 7); c.fill();
        const reveal = s.mp === 'show' ? lit >= 0 && i === shown : s.mp === 'go' ? i < s.si : s.mp === 'drop' ? i <= s.si : true;
        if (reveal) mmIcon(c, s.sq[i], x, y, 10, false);
        else { c.fillStyle = 'rgba(255,255,255,.5)'; c.font = "900 16px 'Baloo 2', sans-serif"; c.fillText('?', x, y + 1); }
      }
      if (s.mp === 'go') { const f = clamp((s.dl - t) / mmStep(s.w), 0, 1); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x0, y0 + sz + 12, w, 5); c.fillStyle = f < .35 ? '#ff9ec6' : '#3fe0b0'; c.fillRect(x0, y0 + sz + 12, w * f, 5); }
    }
  });
}
