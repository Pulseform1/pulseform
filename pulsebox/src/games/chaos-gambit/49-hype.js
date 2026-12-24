  /* ---------- the hype track: a rock loop that fades in for big moments and fades out when things calm down ---------- */
  // "JRPG Epic Rock Battle Theme #1" by hydrogene (CC0, opengameart.org), cut to a 16-bar loop
  const HYPE = { buf: null, loading: false, src: null, gain: null, quiet: 0 };
  function hypeLoad() {
    if (HYPE.buf || HYPE.loading || !K.ac || K.bot) return; HYPE.loading = true;
    fetch('../media/chaos-gambit-hype.mp4').then(r => r.arrayBuffer()).then(b => K.ac.decodeAudioData(b, d => { HYPE.buf = d; }, () => {})).catch(() => { HYPE.loading = false; });
  }
  // a big moment: v from about .3 (a check) to 1 (a brilliant move, checkmate)
  function hypeKick(v) { if (!G) return; hypeLoad(); G.hype = Math.min(1.3, Math.max(G.hype || 0, v) + v * .25); }
  function stepHype(dt) {
    const ac = K.ac; if (!ac || !K.master) return;
    const st = G && screen === 'game' && !G.over ? stakes() : 0, h = G && screen === 'game' ? Math.max(G.hype || 0, st) : 0; if (G) { G.hype = Math.max(0, h - dt * .075); G.stakes = st; }
    // the owner's clip (a knight's fork) gets the stage to itself
    const duck = forkDuck() ? 0 : 1, raw = h > 0 ? .3 * Math.min(1, h * 1.4) : 0, target = raw * duck;
    if (raw > 0 && !HYPE.src && HYPE.buf) { const s = ac.createBufferSource(), gn = ac.createGain(); s.buffer = HYPE.buf; s.loop = true; gn.gain.value = 0; s.connect(gn); gn.connect(K.master); s.start(); HYPE.src = s; HYPE.gain = gn; HYPE.t0 = ac.currentTime; }
    if (!HYPE.src) return;
    HYPE.gain.gain.setTargetAtTime(target, ac.currentTime, target > HYPE.gain.gain.value ? .25 : raw > 0 ? .15 : .9);
    HYPE.quiet = raw > 0 ? 0 : HYPE.quiet + dt; if (HYPE.quiet > 4) { try { HYPE.src.stop(); } catch (e) {} HYPE.src = null; }
  }

  /* ---------- the clock ---------- */
  // time controls: [label, minutes, increment in seconds]
  const CLOCKS = [['Off', 0, 0], ['1m', 1, 0], ['3|2', 3, 2], ['5m', 5, 0], ['10m', 10, 0]];
  function clockFor(i) { const c = CLOCKS[i | 0]; return c && c[1] ? { w: c[1] * 60, b: c[1] * 60, inc: c[2], tick: 99 } : null; }
  const fmtClock = t => { t = Math.max(0, t); if (t < 10) return t.toFixed(1); const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; };
  function stepClock(dt) {
    const C = G.clock; if (!C || G.sac || G.over || G.turn === 'c' || G.turn === 'x' || !G.log.length) return;
    const sd = G.turn; C[sd] -= dt;
    // the last ten seconds tick, and the music climbs
    if (C[sd] < 10) { const n = Math.ceil(C[sd]); if (n < C.tick) { C.tick = n; sClick(); } if (mine(sd === 'w' ? 0 : 1)) G.hype = Math.max(G.hype || 0, .75), hypeLoad(); } else C.tick = 99;
    if (C[sd] <= 0) { C[sd] = 0; const foe = other(sd), mat = G.P.b.some(p => p && p[0] === foe && p[1] !== 'K'); finish(mat ? foe : 'draw', mat ? (sd === 'w' ? 'White' : 'Black') + ' ran out of time' : 'Out of time, nothing left to mate with'); }
  }

  /* ---------- XP, levels and unlocks ---------- */
  const xpNeed = n => 100 + 40 * (n - 1);
  function lvlOf(xp) { let n = 1; while (xp >= xpNeed(n)) { xp -= xpNeed(n); n++; } return { n, into: xp, need: xpNeed(n) }; }
  // everything you can unlock: kind, id, name, level, look
  const UNL = {
    skin: [['classic', 'Classic', 1], ['neon', 'Neon', 2], ['gold', 'Gold', 4], ['lava', 'Lava', 6], ['ice', 'Ice', 8], ['shadow', 'Shadow', 10]],
    board: [['green', 'Club Green', 1, '#ebecd0', '#739552'], ['ocean', 'Ocean', 3, '#dfe9f3', '#5b88b0'], ['royal', 'Royal', 5, '#ece3f5', '#8a62b8'], ['wood', 'Walnut', 7, '#f0d9b5', '#b58863'], ['midnight', 'Midnight', 9, '#c9cde0', '#3c4566'], ['ember', 'Ember', 12, '#f4dcc4', '#a4442a']],
    trail: [['glow', 'Glow', 1], ['comet', 'Comet', 2], ['lightning', 'Lightning', 4], ['fire', 'Fire', 6], ['rainbow', 'Rainbow', 8]],
    win: [['confetti', 'Confetti', 1], ['fireworks', 'Fireworks', 5], ['crowns', 'Crown Rain', 11]],
  };
  const KINDN = { skin: 'Pieces', board: 'Board', trail: 'Move trail', win: 'Victory' };
  const EQ = () => { const s = SV(); if (!s.eq) s.eq = { skin: 'classic', board: 'green', trail: 'glow', win: 'confetti' }; if (s.xp == null) s.xp = 0; return s.eq; };
  const unlocked = (kind, id) => { const it = UNL[kind].find(o => o[0] === id); return !!it && lvlOf(SV().xp).n >= it[2]; };
  // the board's colours follow the equipped theme
  function applyTheme() { const b = UNL.board.find(o => o[0] === EQ().board) || UNL.board[0]; LIGHT = b[3]; DARK = b[4]; }
  // XP for the game just finished: playing, winning, good moves, takes
  function awardXP(win) {
    const s = SV(); EQ(); const before = lvlOf(s.xp).n; let xp = 20, why = [];
    const meSeats = [0, 1, 2].filter(i => G.seats[i] && mine(i)); if (!meSeats.length) return null;
    const meSides = meSeats.filter(i => i < 2).map(i => i ? 'b' : 'w');
    const won = (win === 'w' && meSides.includes('w')) || (win === 'b' && meSides.includes('b')) || (win === 'c' && meSeats.includes(2));
    if (won) { xp += 40; why.push('win'); } else if (win === 'draw') xp += 15;
    let good = 0, caps = 0; for (const r of G.log) if (r.m && meSides.includes(r.side)) { if (r.grade && (r.grade.k === 'brilliant' || r.grade.k === 'great')) good++; if (r.m.x || r.m.ep) caps++; }
    xp += good * 8 + caps * 2; if (good) why.push(good + ' great move' + (good > 1 ? 's' : ''));
    if (won && G.over && G.over.why === 'Checkmate') xp += 15;
    if (G.sacXP) { xp += 25 * G.sacXP; why.push('heroic sacrifice'); }
    s.xp += xp; K.persist(); const after = lvlOf(s.xp).n;
    const unl = []; for (const k in UNL) for (const it of UNL[k]) if (it[2] > before && it[2] <= after) unl.push(KINDN[k] + ': ' + it[1]);
    return { xp, up: after > before, lvl: after, unl };
  }

  /* ---------- piece skins: the classic pieces recoloured, with a glow ---------- */
  const SKINC = {
    neon: { w: ['#e6fbff', '#59e1ff'], b: ['#4a1d6a', '#ff4fd8'], gw: '#4fe3ff', gb: '#ff4fd8' },
    gold: { w: ['#fff6c2', '#e0a920', '#9a6a10'], b: ['#8a6a2a', '#3a2808'], gw: 'rgba(255,210,80,.7)', gb: 'rgba(200,150,60,.5)' },
    lava: { w: ['#fff0b0', '#ff8a2a', '#c22d0c'], b: ['#6a1808', '#160404'], gw: '#ff6a20', gb: '#ff4a10' },
    ice: { w: ['#ffffff', '#bfe9ff', '#7cc4ef'], b: ['#4f86b0', '#0e1a2a'], gw: '#a8e6ff', gb: '#7fd0ff' },
    shadow: { w: ['#e9e0ff', '#8c7bb8'], b: ['#5a3a8a', '#070410'], gw: '#9a6bff', gb: '#b06bff' },
  };
  const SKS = {};
  function skinned(p, sk) {
    const key = sk + p; if (SKS[key]) return SKS[key]; const base = sprite(p), D = SKINC[sk]; if (!D) return base;
    const t = document.createElement('canvas'); t.width = t.height = 160; const q = t.getContext('2d'), w = p[0] === 'w', cols = w ? D.w : D.b;
    q.drawImage(base, 0, 0); const gr = q.createLinearGradient(30, 10, 120, 150); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c));
    // white pieces are multiplied (outlines stay dark), black ones are screened (their colour shows)
    q.globalCompositeOperation = w ? 'multiply' : 'screen'; q.fillStyle = gr; q.fillRect(0, 0, 160, 160); q.globalCompositeOperation = 'destination-in'; q.drawImage(base, 0, 0);
    const c = document.createElement('canvas'); c.width = c.height = 160; const o = c.getContext('2d'); o.shadowColor = w ? D.gw : D.gb; o.shadowBlur = 16; o.drawImage(t, 8, 8, 144, 144); o.shadowBlur = 0; o.drawImage(t, 8, 8, 144, 144);
    // only keep it once the real piece pictures have loaded
    if (IMG[p[0] + p[1].toLowerCase()] && IMG[p[0] + p[1].toLowerCase()].complete) SKS[key] = c; return c;
  }

  /* ---------- the locker: equip what you've unlocked ---------- */
  let lockTab = 'skin';
  function drawLocker(g) {
    const mt = T - menuAt; menuStage(g, mt, true); glassPanel(g, 160, 24, 960, 672, mt, true);
    const s = SV(), eq = EQ(), L = lvlOf(s.xp);
    txt(g, 'LOCKER', 640, 70, HF(40, 900), '#f0b8ff', 'center');
    // level and the bar to the next one
    txt(g, 'Level ' + L.n, 420, 118, HF(22), INK); rr(g, 520, 108, 340, 18, 9); g.fillStyle = '#2a2530'; g.fill(); rr(g, 520, 108, Math.max(18, 340 * L.into / L.need), 18, 9); const xg = g.createLinearGradient(520, 0, 860, 0); xg.addColorStop(0, '#8a4dff'); xg.addColorStop(1, '#ffd23f'); g.fillStyle = xg; g.fill();
    txt(g, L.into + ' / ' + L.need + ' XP', 875, 118, BF(15), MUT);
    // tabs
    Object.keys(UNL).forEach((k, i) => { const on = lockTab === k; button(g, KINDN[k], 220 + i * 214, 148, 200, 44, () => { lockTab = k; K.sfx(520, .04, 'triangle', .05); }, { col: on ? '#5a3a8a' : PAN2, flat: true, size: 17, ink: on ? '#fff' : MUT }); });
    // the items
    UNL[lockTab].forEach((it, i) => {
      const x = 220 + (i % 3) * 284, y = 214 + Math.floor(i / 3) * 214, ok = L.n >= it[2], on = eq[lockTab] === it[0];
      button(g, '', x, y, 268, 198, () => { if (!ok) { K.sfx(160, .08, 'square', .05); return; } eq[lockTab] = it[0]; K.persist(); K.chime(660, [0, 7]); }, { col: on ? '#3e2a52' : PAN2, ring: on ? PUR : null, flat: true });
      g.save(); if (!ok) g.globalAlpha = .4; lockPreview(g, lockTab, it, x + 134, y + 80); g.restore();
      txt(g, it[1], x + 134, y + 160, HF(19), ok ? INK : MUT, 'center');
      txt(g, on ? 'EQUIPPED' : ok ? 'Tap to equip' : 'Unlocks at level ' + it[2], x + 134, y + 184, BF(14), on ? '#c77dff' : MUT, 'center');
      if (!ok) { g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, x + 112, y + 54, 44, 44, 10); g.fill(); icon(g, 'lock', x + 120, y + 62, 28, '#ffd23f'); }
    });
    button(g, 'BACK', 540, 640, 200, 44, () => { screen = 'menu'; }, { col: PAN3, size: 18 });
  }
  function lockPreview(g, kind, it, cx, cy) {
    if (kind === 'skin') { const sk = it[0]; for (const [p, dx] of [['wN', -66], ['bQ', 0], ['wK', 66]]) g.drawImage(sk === 'classic' ? sprite(p) : skinned(p, sk), cx + dx - 34, cy - 40, 68, 68); }
    if (kind === 'board') { for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { g.fillStyle = (r + c) % 2 ? it[4] : it[3]; g.fillRect(cx - 90 + c * 30, cy - 56 + r * 28, 30, 28); } }
    if (kind === 'trail') { const pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([cx - 100 + u * 200, cy + Math.sin(u * Math.PI) * -40 + 10]); } trailDraw(g, pts, it[0], 'w', T); drawPiece(g, 'wN', cx + 100 - SQ / 2, cy - SQ / 2 + 4, .8); }
    if (kind === 'win') { const n = it[0] === 'crowns' ? 5 : 9; for (let i = 0; i < n; i++) { const a = T * 2 + i * 2.1, x = cx + Math.cos(a) * (30 + i * 6), y = cy + Math.sin(a * 1.3) * 34; if (it[0] === 'crowns') drawPiece(g, 'wK', x - 20, y - 20, .45); else { g.fillStyle = ['#ffd23f', '#c77dff', '#81b64c', '#ff6a5a', '#5fd0ff'][i % 5]; if (it[0] === 'fireworks') { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); g.globalAlpha = .4; g.beginPath(); g.arc(x, y, 9 + 4 * Math.sin(T * 6 + i), 0, TAU); g.fill(); g.globalAlpha = 1; } else g.fillRect(x - 4, y - 2, 8, 4); } } }
  }

  /* ---------- move trails ---------- */
  function trailDraw(g, tr, kind, side, t) {
    if (tr.length < 2) return; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
    const n = tr.length, seg = (i, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(tr[i - 1][0], tr[i - 1][1]); g.lineTo(tr[i][0], tr[i][1]); g.stroke(); };
    if (kind === 'comet') for (let i = 1; i < n; i++) { const f = i / n; seg(i, 'rgba(255,150,60,' + f * .35 + ')', 6 + f * 22); seg(i, 'rgba(255,240,200,' + f * .8 + ')', 2 + f * 6); }
    else if (kind === 'lightning') { for (const [w, col] of [[8, 'rgba(90,170,255,.35)'], [2.5, 'rgba(230,245,255,.95)']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i < n; i++) { const j = i && i < n - 1 ? Math.sin(t * 60 + i * 9.1) * 7 : 0; i ? g.lineTo(tr[i][0] + j, tr[i][1] - j) : g.moveTo(tr[i][0], tr[i][1]); } g.stroke(); } }
    else if (kind === 'fire') for (let i = 1; i < n; i++) { const f = i / n, fl = 1 + Math.sin(t * 30 + i) * .25; seg(i, 'rgba(255,80,20,' + f * .4 + ')', (8 + f * 20) * fl); seg(i, 'rgba(255,200,60,' + f * .6 + ')', (3 + f * 8) * fl); }
    else if (kind === 'rainbow') for (let i = 1; i < n; i++) { const f = i / n; seg(i, 'hsla(' + ((t * 200 + i * 30) % 360) + ',90%,60%,' + f * .6 + ')', 4 + f * 16); }
    else { const wc = side === 'b' ? '120,140,255' : '255,230,160'; for (let i = 1; i < n; i++) { const f = i / n; seg(i, 'rgba(' + wc + ',' + f * .3 + ')', 3 + f * 13); } }
    g.restore();
  }
  // a few sparks off the trail, for the livelier ones
  function trailFx(kind, x, y) {
    if (kind === 'comet' && R() < .5) fx({ k: 'spark', x, y, vx: (R() - .5) * 80, vy: (R() - .5) * 80, g: 0, life: .3, s: 2, c: '#ffd9a0' });
    if (kind === 'fire' && R() < .7) fx({ k: 'spark', x: x + (R() - .5) * 16, y, vx: (R() - .5) * 30, vy: -60 - R() * 60, g: -40, life: .4, s: 2.5, c: R() < .5 ? '#ff8a3a' : '#ffd23f' });
    if (kind === 'rainbow' && R() < .4) fx({ k: 'spark', x, y, vx: (R() - .5) * 60, vy: (R() - .5) * 60, g: 0, life: .35, s: 2, c: 'hsl(' + Math.floor(R() * 360) + ',90%,65%)' });
  }

  /* ---------- victory effects ---------- */
  function victoryFx() {
    const kind = EQ().win;
    if (kind === 'fireworks') { for (let i = 0; i < 7; i++) setTimeout(() => { if (!G) return; const x = BX + SQ * (1 + R() * 6), y = BY + SQ * (1 + R() * 4), c = ['#ffd23f', '#c77dff', '#5fd0ff', '#ff6a5a', '#81b64c'][i % 5]; for (let j = 0; j < 34; j++) { const a = j / 34 * TAU, v = 140 + R() * 60; fx({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 120, life: .9, s: 3, c }); } fx({ k: 'flare', x, y, life: .3, c: '255,240,200', s: 1.4 }); sNoise(0, .25, 'lowpass', 600, .7, .25); sTone(0, 900, 300, .15, 'triangle', .03); }, i * 260); return; }
    if (kind === 'crowns') { for (let i = 0; i < 26; i++) setTimeout(() => { if (G) fx({ k: 'crown', x: BX + R() * SQ * 8, y: BY - 30, vx: (R() - .5) * 40, vy: 60 + R() * 80, g: 220, life: 2.2, s: .35 + R() * .25, rot: R() * TAU, vr: (R() - .5) * 4, p: R() < .5 ? 'wK' : 'wQ' }); }, i * 70); return; }
    for (let i = 0; i < 6; i++) setTimeout(() => burst(BX + R() * SQ * 8, BY + R() * SQ * 4, ['#8be04e', '#ffd23f', '#c77dff', '#ffffff'], 30, 300), i * 220);
  }

  /* ---------- high stakes: the music stays while the game is on a knife edge or one side is crushing ---------- */
  function stakes() {
    const P = G.P; let mat = 0; for (const p of P.b) if (p) mat += (p[0] === 'w' ? 1 : -1) * VAL[p[1]];
    let s = Math.min(1, Math.max(0, (Math.abs(mat) - 2) / 5)) * .85;
    // with the coach on, the engine's eval counts too
    const ev = G.evNow && G.evNow.cp; if (ev != null) s = Math.max(s, Math.min(1, Math.max(0, (Math.abs(ev) - 250) / 500)) * .85);
    // a hot streak: three or more strong moves in a row by one side
    if (G.streak && Math.max(G.streak.w || 0, G.streak.b || 0) >= 3) s = Math.max(s, .9);
    if (G.turn !== 'c' && inCheck(P, P.side)) s = Math.max(s, .55);
    return s;
  }
  // how loud the hype track is right now (0 to 1), and where we are in its beat (151.5 BPM)
  const HYPE_BEAT = 60 / 151.5;
  function hypeLevel() { return HYPE.gain ? Math.min(1, HYPE.gain.gain.value / .3) : 0; }
  function hypePhase() { const ac = K.ac; if (!ac || !HYPE.src) return 0; return (((ac.currentTime - (HYPE.t0 || 0)) % HYPE_BEAT) + HYPE_BEAT) % HYPE_BEAT / HYPE_BEAT; }
  let spk = 0, lastBeat = -1;
  function stepSpeakers(dt) {
    const L = hypeLevel(); spk += ((L > .08 ? 1 : 0) - spk) * Math.min(1, dt * (L > .08 ? 3 : 1.5));
    // the board gets a small bump on every beat while the music is loud
    if (HYPE.src && G && L > .3) { const n = Math.floor((K.ac.currentTime - (HYPE.t0 || 0)) / HYPE_BEAT); if (n !== lastBeat) { lastBeat = n; G.punch = { x: BX + SQ * 4, y: BY + SQ * 4, t: 0, a: .0025 * L }; } }
  }
  // a speaker cabinet: wood box, a big woofer and a tweeter, cones pumping on the beat
  function speaker(g, x, y, w, h, pump, glow) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; rr(g, x, y, w, h, 10); g.fillStyle = '#17141c'; g.fill(); g.restore();
    rr(g, x, y, w, h, 10); g.strokeStyle = '#3a3346'; g.lineWidth = 3; g.stroke();
    const cone = (cx, cy, r) => { g.fillStyle = '#0c0a10'; g.beginPath(); g.arc(cx, cy, r * 1.08, 0, TAU); g.fill();
      const rr2 = r * (1 + pump * .07), gr = g.createRadialGradient(cx - r * .2, cy - r * .2, r * .1, cx, cy, rr2); gr.addColorStop(0, '#4a4256'); gr.addColorStop(.6, '#221d2a'); gr.addColorStop(1, '#0e0c12'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr2, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(' + glow + ',' + (.35 + pump * .6) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, rr2 * .98, 0, TAU); g.stroke();
      g.fillStyle = '#5a526a'; g.beginPath(); g.arc(cx, cy, r * .28 * (1 + pump * .15), 0, TAU); g.fill(); };
    const cx = x + w / 2; cone(cx, y + h * .66, w * .4); cone(cx, y + h * .66 - w * .4 - w * .32, w * .22); cone(cx, y + h * .2, w * .16);
    g.restore && 0;
  }
  // the speakers rise from behind the board while the hype track plays
  function drawSpeakers(g) {
    if (spk < .01 || !G) return; const L = hypeLevel(), ph = hypePhase(), pump = Math.exp(-ph * 6) * L, rise = ease(spk), w = 150, h = 380, y = BY + SQ * 8 - h * rise + (1 - rise) * 40, glow = G.mode === 'chaos' ? '199,125,255' : '255,180,70';
    g.save(); g.globalAlpha = Math.min(1, spk * 1.5);
    speaker(g, BX - w * .62, y, w, h, pump, glow); speaker(g, BX + SQ * 8 - w * .38, y, w, h, pump, glow);
    // stacked second pair, smaller, on top
    if (L > .5) { const r2 = Math.min(1, (L - .5) * 3) * rise; speaker(g, BX - w * .55, y - 230 * r2, w * .8, 220, pump, glow); speaker(g, BX + SQ * 8 - w * .25, y - 230 * r2, w * .8, 220, pump, glow); }
    g.restore();
  }
  // the board pulses with the music: a glowing edge and a wash of light on each beat
  function drawHypeBoard(g) {
    const L = hypeLevel(); if (L < .05 || !G) return; const ph = hypePhase(), a = Math.exp(-ph * 5) * L, glow = G.mode === 'chaos' ? '199,125,255' : '255,180,70';
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(' + glow + ',' + a * .07 + ')'; g.fillRect(BX, BY, SQ * 8, SQ * 8); g.restore();
    g.save(); g.strokeStyle = 'rgba(' + glow + ',' + (.25 + a * .6) + ')'; g.lineWidth = 3 + a * 5; rr(g, BX - 4, BY - 4, SQ * 8 + 8, SQ * 8 + 8, 9); g.stroke(); g.restore();
    // sound waves rolling out from the speakers
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [sx2, dir] of [[BX - 20, 1], [BX + SQ * 8 + 20, -1]]) for (let i = 0; i < 3; i++) { const r = ((ph + i / 3) % 1) * 140 + 20, al = (1 - (ph + i / 3) % 1) * .25 * L; g.strokeStyle = 'rgba(' + glow + ',' + al + ')'; g.lineWidth = 3; g.beginPath(); g.arc(sx2, BY + SQ * 6, r, dir > 0 ? -1 : Math.PI - 1, dir > 0 ? 1 : Math.PI + 1); g.stroke(); }
    g.restore();
  }
