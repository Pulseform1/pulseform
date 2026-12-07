// HIDE-AND-SEEK in a clothing store. Seekers (tag 'it') count with a blindfold while hiders dive into racks and booths.
// Who is hidden where is synced in G.s.hid (player id -> rack id), so hidden players vanish on every screen.
{
  const HS_HEAD = 10, HS_ITCH = 10, HS_EJECT = 15;
  const HS_GARM = ['#ff5fa2', '#3fe0b0', '#ffd23f', '#3d8bff', '#a46cff', '#ff9a2e', '#ffffff', '#22c3d8', '#5ccf4f'];
  const hsMan = makePlayer({ name: '', look: {} });
  const hsHid = (G, p) => !!(G.s.hid && G.s.hid[p.id]);
  const hsIt = p => p.tag === 'it';
  const hsRack = (G, p, r = 1.35) => { let b = null, bd = r; for (const e of G.ents) if (e.k === 'hsr') { const d = dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; b = e; } } return b; };
  // how much a rack wiggles right now (every machine works this out the same way from synced fields)
  function hsWig(e, t) {
    if (e.o) { const el = t - e.t0; if (el > HS_ITCH) return .6 + .4 * Math.sin(t * 22); return Math.sin(t * 1.6 + e.id * 1.7) > .9 ? Math.sin(t * 18) * .5 : 0; }
    return Math.sin(t * .9 + e.id * 3.1) > .96 ? Math.sin(t * 16) * .4 : 0;
  }
  ENTDRAW.hsr = (c, e) => {
    const t = mgTime(), w = hsWig(e, t), x = isoX(e.x, e.y), y = isoY(e.x, e.y, 0);
    if (e.b) {
      // a changing booth: frame, back walls and a curtain that twitches
      isoBox(c, e.x - .6, e.y - .6, 0, 1.2, .12, 2.1, '#f3e2c7', 7);
      isoBox(c, e.x - .6, e.y - .6, 0, .12, 1.2, 2.1, '#f3e2c7', 7);
      isoBox(c, e.x - .6, e.y - .6, 2.1, 1.2, 1.2, .12, '#22b8c8', 7);
      const cc = HS_GARM[e.id % 4 + 3];
      for (const side of ['y', 'x']) {
        const fx = side === 'y' ? e.x - .6 : e.x + .6, fy = side === 'y' ? e.y + .6 : e.y - .6;
        for (let k = 0; k < 4; k++) {
          const sw = w * (k % 2 ? 1 : -1) * .06;
          c.fillStyle = k % 2 ? cc : shade(cc, -.2); faceRect(c, side, fx, fy, 0, k * .3 + sw, .28, k * .3 + .3 + sw, 2.08); c.fill();
        }
      }
      if (e.o && t - e.t0 > HS_ITCH) { c.fillStyle = '#3a2f4a'; c.beginPath(); c.ellipse(x - 6, y + 4, 5, 2.4, 0, 0, TAU); c.ellipse(x + 6, y + 4, 5, 2.4, 0, 0, TAU); c.fill(); }
      floatText(c, 'FITTING', e.x, e.y, 2.5, 9, '#fff', '#137a86');
      return;
    }
    // a round clothes rack
    c.fillStyle = '#9aa0b8'; c.beginPath(); c.ellipse(x, y, 16, 8, 0, 0, TAU); c.fill();
    const top = isoY(e.x, e.y, 1.45);
    c.strokeStyle = '#8a8fb0'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, top); c.stroke();
    const n = 9, rx = 23, ry = 11.5;
    const drawG = front => {
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + .2, sn = Math.sin(a); if ((sn > 0) !== front) continue;
        const gx = x + Math.cos(a) * rx + w * 4 * Math.sin(i * 2.3 + t * 25), gy = top + sn * ry;
        const col = HS_GARM[(i + e.id * 3) % HS_GARM.length], len = 26 + ((i * 7 + e.id) % 3) * 5;
        c.fillStyle = front ? col : shade(col, -.25); rrect(c, gx - 7, gy, 14, len, 4); c.fill();
        c.strokeStyle = 'rgba(30,23,64,.35)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(gx - 5, gy + 3, 3, len - 8);
      }
    };
    drawG(false);
    c.strokeStyle = '#c9cde0'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, top, rx, ry, 0, 0, TAU); c.stroke();
    drawG(true);
    if (e.cd > t) floatText(c, 'ACHOO', e.x, e.y, 2.1, 9, '#c9c2e0');
  };
  ENTDRAW.hsm = (c, e) => {
    const d = hsMan; d.x = e.x; d.y = e.y; d.z = 0; d.col = '#efe6d6'; d.look = { skin: e.sk | 0, outfit: e.o, hat: 'h_none', acc: 'a_none' }; d.face = e.f;
    d.anim.pose = e.ps; d.anim.walk = 0; d.anim.phase = 0; d.anim.mood = 'happy'; d.onGround = true; d.anim.spin = 0; d.anim.squash = 0;
    isoCyl(c, e.x, e.y, 0, .3, .08, '#c9c2e0');
    drawChar(c, d);
  };
  function hsFind(G, seeker, h, how) {
    const s = G.s, t = mgTime(), rid = s.hid[h.id];
    if (rid) { const e = entById(rid); if (e) { e.o = 0; e.cd = t + 2; } delete s.hid[h.id]; }
    h.tag = 'it'; h.speedMul = 0; (G.s._nw = G.s._nw || {})[h.id] = mgTime() + 4;
    const a = Math.atan2(h.y - seeker.y, h.x - seeker.x);
    kbPlayer(h, Math.cos(a) * 5, Math.sin(a) * 5, .6, 6);
    addScore(seeker, 12, how, '#ff9a2e');
    pop(h.x, h.y, 2.6, 'FOUND!', '#ff9a2e', 22); confetti(h.x, h.y, 1.5, 22); shake(.2);
    setMood(seeker, 'grin', 1.5); setMood(h, 'shock', 1.5);
    if (h.local || seeker.local) sfx('tag'); else sfxAt('tag', h.x, h.y);
    s.fd = (s.fd || 0) + 1;
    G.netDirty = true;
    if (!G.players.some(q => !q.out && !hsIt(q))) { s.done = true; for (const q of G.players) if (hsIt(q) && q.id !== h.id && !q.out) addScore(q, 5, 'ALL FOUND'); }
  }
  function hsHide(G, p, e) {
    const t = mgTime();
    G.s.hid[p.id] = e.id; e.o = p.id; e.t0 = t;
    setPos(p, e.x, e.y, 0); p.speedMul = 0;
    smoke(e.x, e.y, .8, 6, '#ffffff');
    if (p.local) sfx('swish'); else sfxAt('swish', e.x, e.y, { v: .4 });
    G.netDirty = true;
  }
  function hsLeave(G, p, eject) {
    const s = G.s, e = entById(s.hid[p.id]); delete s.hid[p.id]; p.speedMul = 1;
    if (e) { e.o = 0; e.cd = mgTime() + (eject ? 4 : 2.5); setPos(p, e.x + .95, e.y + .2, 0); if (eject) { pop(e.x, e.y, 2.4, 'ACHOO!', '#c9c2e0', 18); kbPlayer(p, 4, 1, .5, 6); } }
    if (p.local) sfx(eject ? 'pop' : 'swish');
    G.netDirty = true;
  }
  defMG({
    id: 'hideseek', name: 'Hide & Chic', store: 'clothing',
    blurb: 'Dive into the racks! The seekers are counting…',
    how: 'Hiders: E near a rack or booth to hide (stay too long and you sneeze!). Seekers: touch hiders or press E to search racks.',
    dur: 75, teams: false, shove: false, noJump: true, events: ['blackout'],
    size: [24, 20], bg: ['#2a1e3c', '#6a4a7a'], actLabel: 'HIDE', scoreLabel: 'points',
    build(L, r) {
      arena(L, 0, 0, 24, 20, 'wood', '#f3e2c7', { stripe: '#3fe0b0', wallH: 2.4 });
      L.fill(9, 7, 6, 6, 'carpet');
      // shelves that block the view
      for (const [x, y, w, d] of [[4, 6, 3, 1], [17, 6, 3, 1], [4, 14, 3, 1], [17, 14, 3, 1], [11, 3, 2, 1], [11, 17, 2, 1]]) L.box({ x, y, w, d, h: 1.6, col: '#c99a6a', kind: 'shelf', goods: HS_GARM });
      L.box({ x: 11.5, y: 9.5, w: 1, d: 1, h: .5, col: '#ff5fa2', kind: 'plain' });
      L.box({ x: .5, y: 18.5, w: 1, d: 1, h: 1, col: '#ccc', kind: 'plant' });
      L.box({ x: 22.5, y: .5, w: 1, d: 1, h: 1, col: '#ccc', kind: 'plant' });
      L.hsR = [[3, 3, 0], [8, 2.5, 0], [15.5, 2.5, 0], [21, 4, 0], [2.5, 10, 0], [8, 9, 0], [16, 11, 0], [21.5, 10, 0], [7.5, 16.5, 0], [14.5, 15.5, 0], [20.5, 17, 0], [3, 17, 0], [12, 7, 0], [11, 13, 0], [1.2, 6.5, 1], [5.5, 1.2, 1], [18.5, 1.2, 1], [22.8, 14.5, 1]];
      L.hsM = [];
      for (let i = 0; i < 7; i++) L.hsM.push([2 + r() * 20, 2 + r() * 16, r() * TAU, r.pick(['o_tee', 'o_suit', 'o_overalls', 'o_hoodie', 'o_track']), r.pick([null, 'cheer', 'flex', 'up']), r.pick([0, 1, 2, 3, 5])]);
      L.spawns.push([12, 9.8], [11, 11], [13, 11], [10, 9], [14, 9], [12, 12], [9.5, 11.5], [14.5, 11.5]);
    },
    init(G, r) {
      const L = G.level;
      for (const [x, y, b] of L.hsR) addEnt({ k: 'hsr', x, y, z: 0, b, o: 0, t0: 0, cd: 0, sh: b ? 0 : .7 });
      for (const [x, y, f, o, ps, sk] of L.hsM) addEnt({ k: 'hsm', x, y, z: 0, f, o, ps, sk, sh: .4 });
      G.s.hid = {}; G.s.fd = 0; G.s._acc = 0;
      const ns = G.players.length > 5 ? 2 : 1, order = r.shuffle(G.players.slice());
      order.forEach((p, i) => { p.tag = i < ns ? 'it' : ''; p.speedMul = i < ns ? 0 : 1; p._hsF = 0; });
      G.s.ns = ns;
    },
    update(G, dt) {
      const s = G.s, t = mgTime();
      if (t >= HS_HEAD && !s.go) { s.go = 1; for (const p of G.players) if (hsIt(p)) p.speedMul = 1; G.netDirty = true; }
      for (const p of G.players) if (hsIt(p) && t < HS_HEAD) p.speedMul = 0;
      // freshly found hiders count to four before they can seek
      for (const id in s._nw || {}) if (t > s._nw[id]) { const p = G.players.find(q => q.id == id); if (p) p.speedMul = 1; delete s._nw[id]; G.netDirty = true; }
      // hiders earn points for every moment they stay free
      s._acc += dt;
      if (s._acc >= 2) { s._acc -= 2; for (const p of G.players) if (!p.out && !hsIt(p)) addScore(p, 1, false); }
      // itchy racks throw their hider out
      for (const e of G.ents) if (e.k === 'hsr' && e.o && t - e.t0 > HS_EJECT) { const p = G.players.find(q => q.id === e.o); if (p) hsLeave(G, p, true); else e.o = 0; }
      if (t < HS_HEAD) return;
      // seekers tag anyone they touch
      for (const sk of G.players) if (hsIt(sk) && !sk.out && sk.stun <= 0 && sk.speedMul > 0) for (const h of G.players) if (!h.out && !hsIt(h) && !hsHid(G, h) && dist(sk.x, sk.y, h.x, h.y) < .85 && Math.abs(sk.z - h.z) < 1) hsFind(G, sk, h, 'TAGGED');
    },
    action(G, p) {
      const s = G.s, t = mgTime();
      if (hsIt(p)) {
        if (t < HS_HEAD || p.speedMul === 0) return true;
        if ((s._cd = s._cd || {})[p.id] > t) return true;
        const e = hsRack(G, p, 1.45); if (!e) return true;
        s._cd[p.id] = t + .9;
        if (e.o) { const h = G.players.find(q => q.id === e.o); if (h) hsFind(G, p, h, 'FOUND'); else e.o = 0; }
        else { pop(e.x, e.y, 2.2, 'empty…', '#c9c2e0', 13); if (p.local) sfx('miss'); setMood(p, 'angry', .8); G.netDirty = true; }
        return true;
      }
      if (hsHid(G, p)) { hsLeave(G, p, false); return true; }
      const e = hsRack(G, p);
      if (e && !e.o && !(e.cd > t)) hsHide(G, p, e);
      return true;
    },
    bot(G, p, dt) {
      const B = p.bot_, s = G.s, t = mgTime(), sk = B.skill || .7;
      const seekers = G.players.filter(q => hsIt(q) && !q.out), hiders = G.players.filter(q => !hsIt(q) && !q.out);
      if (hsIt(p)) {
        if (t < HS_HEAD || p.speedMul === 0) return { mx: 0, my: 0 };
        B.hsS = B.hsS || {};
        // chase anyone in the open
        let tgt = null, bd = 6 + sk * 4;
        for (const h of hiders) if (!hsHid(G, h)) { const d = dist(p.x, p.y, h.x, h.y); if (d < bd) { bd = d; tgt = h; } }
        if (tgt) return botSeek(G, p, tgt.x + tgt.vx * .25, tgt.y + tgt.vy * .25, { sprint: true });
        B.hsT = (B.hsT || 0) - dt;
        let e = B.hsE && entById(B.hsE);
        if (!e || B.hsT <= 0) {
          let best = -1e9; e = null;
          for (const r of G.ents) {
            if (r.k !== 'hsr' || (B.hsS[r.id] || -99) > t - 14) continue;
            const d = dist(p.x, p.y, r.x, r.y);
            let sc = -d + R() * 4 + (d < 7 && Math.abs(hsWig(r, t)) > .2 ? 5 : 0) + (r.o && d < 4 ? sk * 1.5 : 0);
            for (const q of seekers) if (q !== p && q.bot_.hsE === r.id) sc -= 6;
            if (sc > best) { best = sc; e = r; }
          }
          B.hsE = e && e.id; B.hsT = 2.5;
        }
        if (!e) return botWander(G, p, dt);
        if (B.hsW > t) return { mx: 0, my: 0 };
        if (dist(p.x, p.y, e.x, e.y) < 1.25) { B.hsS[e.id] = t; B.hsE = 0; B.hsT = 0; B.hsW = t + .4 + R() * .8 * (1.3 - sk); return { mx: 0, my: 0, act: R() < .25 + sk * .45 }; }
        return botSeek(G, p, e.x, e.y, { sprint: dist(p.x, p.y, e.x, e.y) > 5 });
      }
      // hiding
      const near = seekers.reduce((m, q) => Math.min(m, dist(p.x, p.y, q.x, q.y)), 99);
      if (hsHid(G, p)) {
        const e = entById(s.hid[p.id]), el = e ? t - e.t0 : 0;
        B.hsLv = B.hsLv || (HS_ITCH - 3 + sk * 4 + R() * 2);
        if (el > B.hsLv && near > 3.5) { B.hsE = 0; B.hsP = !B.hsP; if (B.hsP) B.hsLv = 0; return { mx: 0, my: 0, act: B.hsP }; }
        return { mx: 0, my: 0 };
      }
      let e = B.hsE && entById(B.hsE);
      if (!e || e.o || e.cd > t) {
        let best = -1e9; e = null;
        for (const r of G.ents) {
          if (r.k !== 'hsr' || r.o || r.cd > t) continue;
          const d = dist(p.x, p.y, r.x, r.y), ds = seekers.reduce((m, q) => Math.min(m, dist(r.x, r.y, q.x, q.y)), 99);
          const sc = Math.min(ds, 12) - d * .5 + R() * 3 - (G.players.some(q => q !== p && q.bot_ && q.bot_.hsE === r.id) ? 8 : 0);
          if (sc > best) { best = sc; e = r; }
        }
        B.hsE = e && e.id;
      }
      if (!e) return botWander(G, p, dt);
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < 1.1) { B.hsP = !B.hsP; return { mx: 0, my: 0, act: B.hsP }; }
      // a seeker right on top of us: run the other way first
      if (near < 2.2 && t > HS_HEAD) { const q = seekers.find(q => dist(p.x, p.y, q.x, q.y) === near); return botSeek(G, p, p.x + (p.x - q.x) * 3 + (e.x - p.x) * .3, p.y + (p.y - q.y) * 3 + (e.y - p.y) * .3, { sprint: true }); }
      return botSeek(G, p, e.x, e.y, { sprint: near < 6 });
    },
    onHit() { return false; },
    prompt(G, me) {
      const t = mgTime();
      if (hsIt(me)) { if (t < HS_HEAD) return ''; const e = hsRack(G, me, 1.45); return e ? 'Search this ' + (e.b ? 'booth' : 'rack') : 'Find the hiders!'; }
      if (hsHid(G, me)) return 'Sneak out';
      const e = hsRack(G, me);
      return e ? (e.o ? 'Taken!' : e.cd > t ? 'Too dusty…' : 'Hide here') : 'Find a rack or booth to hide in';
    },
    drawFloor(G, c) {
      // hidden players are not drawn at all on other screens (body, name, light): drawScene skips 'out' players, so mark
      // them out only while this frame is drawn; hud(), which runs at the end of drawScene, puts it back
      const hid = G.s.hid || {};
      for (const p of G.players) if (hid[p.id] && p !== G.me && !p._hsF) { p._hsF = 1; p._hsO = p.out; p.out = true; }
      // seekers sweep a torch beam in front of them
      for (const p of G.players) {
        if (!hsIt(p) || p.out || mgTime() < HS_HEAD) continue;
        const a = p.face, x0 = p.x, y0 = p.y;
        c.fillStyle = 'rgba(255,240,150,.22)'; c.beginPath(); c.moveTo(isoX(x0, y0), isoY(x0, y0, .02));
        for (let k = -4; k <= 4; k++) { const b = a + k * .09; c.lineTo(isoX(x0 + Math.cos(b) * 3.6, y0 + Math.sin(b) * 3.6), isoY(x0 + Math.cos(b) * 3.6, y0 + Math.sin(b) * 3.6, .02)); }
        c.closePath(); c.fill();
        c.strokeStyle = '#ff9a2e'; c.lineWidth = 2.5; c.setLineDash([6, 5]); ellipse(c, p.x, p.y, .02, .6, .6); c.stroke(); c.setLineDash([]);
      }
    },
    drawPlayer(G, c, p) {
      const t = mgTime();
      if (hsIt(p)) {
        const x = isoX(p.x, p.y), y = isoY(p.x, p.y, p.z);
        if ((t < HS_HEAD || p.speedMul === 0) && G.s.phase === 'play' || G.s.phase === 'count') { c.fillStyle = '#1e1740'; rrect(c, x - 15, y - 62, 30, 8, 3); c.fill(); floatText(c, 'counting…', p.x, p.y, p.z + 2.0, 10, '#ffd23f'); }
        else { c.fillStyle = '#ff9a2e'; c.beginPath(); c.moveTo(x - 9, y - 70); c.lineTo(x + 9, y - 70); c.lineTo(x, y - 84); c.closePath(); c.fill(); }
      }
      if (p === G.me && hsHid(G, p)) {
        const e = entById(G.s.hid[p.id]); if (e && ENTDRAW.hsr) { c.globalAlpha = .7; ENTDRAW.hsr(c, e); c.globalAlpha = 1; }
      }
    },
    hud(G, c) {
      // undo the drawing trick from tick()
      for (const p of G.players) if (p._hsF) { p.out = p._hsO; p._hsF = 0; }
      const me = G.me, t = mgTime(), s = G.s; if (!me || s.phase !== 'play') return;
      if (hsIt(me) && t < HS_HEAD) {
        c.fillStyle = '#0e081e'; c.fillRect(0, 0, V.W, V.H);
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd23f';
        c.font = "900 64px 'Lilita One', 'Baloo 2', sans-serif"; c.fillText(Math.ceil(HS_HEAD - t), V.W / 2, V.H / 2 - 10);
        c.font = "800 22px 'Baloo 2', sans-serif"; c.fillStyle = '#fff'; c.fillText("You're a SEEKER. No peeking! Counting…", V.W / 2, V.H / 2 + 40);
        return;
      }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "800 16px 'Baloo 2', sans-serif";
      const left = G.players.filter(q => !q.out && !hsIt(q)).length;
      const msg = hsIt(me) ? `SEEKING · ${left} hider${left === 1 ? '' : 's'} left` : t < HS_HEAD ? `HIDE! Seekers come in ${Math.ceil(HS_HEAD - t)}` : `HIDING · ${left} still hidden`;
      c.fillStyle = 'rgba(30,23,64,.75)'; rrect(c, V.W / 2 - 130, 92, 260, 28, 14); c.fill();
      c.fillStyle = hsIt(me) ? '#ff9a2e' : '#3fe0b0'; c.fillText(msg, V.W / 2, 106);
      if (hsHid(G, me)) {
        const e = entById(s.hid[me.id]); if (!e) return;
        const f = clamp((t - e.t0) / HS_EJECT, 0, 1), w = 200, x = V.W / 2 - w / 2, y = 128;
        c.fillStyle = 'rgba(30,23,64,.75)'; rrect(c, x - 4, y - 4, w + 8, 18, 9); c.fill();
        c.fillStyle = f > HS_ITCH / HS_EJECT ? (G.frame >> 3) % 2 ? '#ff9a2e' : '#ffd23f' : '#3fe0b0'; rrect(c, x, y, Math.max(8, w * f), 10, 5); c.fill();
        c.fillStyle = '#fff'; c.font = "800 12px 'Baloo 2', sans-serif"; c.fillText(f > HS_ITCH / HS_EJECT ? 'ITCHY! The rack is wiggling…' : 'dusty in here…', V.W / 2, y + 26);
      }
    },
    end(G) {
      // whoever is still hidden when the clock runs out survives
      if (!G.s.done) for (const p of G.players) if (!p.out && !hsIt(p)) { addScore(p, 8, 'SURVIVOR', '#3fe0b0'); confetti(p.x, p.y, 1.5, 15); }
      return rankRound();
    }
  });
}
