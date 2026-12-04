  /* ===== every screen ===== */
  const hot = (x, y, w, h, fn) => btns.push({ x, y, w, h, fn });
  function button(g, x, y, w, h, label, c, fn, o = {}) { btn(g, x, y, w, h, label, o.off ? '#4a4060' : c, o); if (fn) hot(x, y, w, h + 8, o.off ? () => { K.sfx(150, .08, 'square', .04); if (o.why) say(o.why, '#ff8a8a'); } : fn); }
  // the top bar: coins, shards, luck, best floor; a back button off the town
  function topBar(g, title) {
    box(g, 70, 14, 230, 54, { edge: '#ffc23a', fill: '#1a1228' }); ico(g, 'coin', 102, 41, 2.2); tx(g, fmtOdds(S.coins), 200, 42, HF(17), '#ffe066', 'center', 3);
    box(g, 316, 14, 130, 54, { edge: '#ff7ae0', fill: '#1a1228' }); ico(g, 'shard', 346, 41, 2.2); tx(g, String(S.shards), 400, 42, HF(17), '#ffb4f0', 'center', 3);
    if (S.pot && S.pot.n > 0) { box(g, 462, 14, 230, 54, { edge: '#7affea', fill: '#0e2a2a' }); ico(g, 'clover', 490, 41, 2.2); tx(g, 'LUCK x' + S.pot.m, 590, 34, HF(13), '#7affea', 'center', 2); tx(g, S.pot.n + ' hatches', 590, 54, BF(17), '#c8fff4', 'center', 0, false); }
    if (title) { tx(g, title, 1000, 42, HF(20), '#ffffff', 'center', 4); }
    if (mode !== 'town') button(g, 1150, 14, 110, 54, 'BACK', '#6a5a9a', () => go('town'), { font: HF(14) });
    else { box(g, 1010, 14, 250, 54, { edge: '#7affea', fill: '#1a1228' }); ico(g, 'tower', 1040, 41, 2.2); tx(g, 'BEST FLOOR', 1150, 30, HF(9), '#9ad8d0', 'center', 0, false); tx(g, String(S.best), 1150, 52, HF(16), '#ffffff', 'center', 3); }
  }
  // a small critter card: sprite, name, tier, level
  function miniCard(g, c, x, y, w, h, fn, o = {}) {
    const T = TIERS[c.tier]; box(g, x, y, w, h, { edge: o.sel ? '#ffffff' : T.c, fill: o.dim ? '#120c1e' : '#1a1228', sh: false }); if (T.grad) { g.save(); g.globalAlpha = .18; g.fillStyle = tierFill(g, T, x, w); g.fillRect(x + 6, y + 6, w - 12, h - 12); g.restore(); }
    const s = Math.min(w / 56, (h - 40) / 50); drawCritter(g, c, x + w / 2, y + h - 34, s, { auraA: .18 + c.tier * .04, eyeGlow: c.tier >= 4 });
    tx(g, c.name, x + w / 2, y + h - 22, BF(Math.min(18, w / 7)), '#ffffff', 'center', 2, false); tx(g, T.n, x + w / 2, y + h - 8, HF(Math.min(8, w / 16)), tierFill(g, T, x, w), 'center', 0, false);
    if (c.lv > 1) tx(g, 'L' + c.lv, x + 12, y + 18, HF(9), '#ffe066', 'left', 2, false); ico(g, ELEM[c.el].k, x + w - 16, y + 18, 1.2);
    if (fn) hot(x, y, w, h, fn);
  }
  // pick a critter from the nest (for breeding, appraising): a grid over the screen
  function drawPicker(g) {
    if (!picker) return; g.fillStyle = 'rgba(6,3,12,.86)'; g.fillRect(0, 0, 1280, 720); hot(0, 0, 1280, 720, () => {});
    tx(g, picker.title, 640, 50, HF(20), '#ffffff', 'center', 4);
    const list = sorted(), per = 18, pg = Math.min(picker.pg || 0, Math.max(0, Math.ceil(list.length / per) - 1));
    list.slice(pg * per, pg * per + per).forEach((r, i) => { const c = crit(r), x = 70 + (i % 6) * 192, y = 92 + Math.floor(i / 6) * 196; miniCard(g, c, x, y, 176, 184, () => { const f = picker.fn; picker = null; f(r.id); }); });
    if (!list.length) tx(g, 'No critters yet: hatch some first!', 640, 360, BF(28), '#c8c0e0', 'center', 2, false);
    if (pg > 0) button(g, 20, 650, 140, 54, '<', '#6a5a9a', () => { picker.pg = pg - 1; });
    if ((pg + 1) * per < list.length) button(g, 1120, 650, 140, 54, '>', '#6a5a9a', () => { picker.pg = pg + 1; });
    button(g, 540, 654, 200, 54, 'CANCEL', '#6a5a9a', () => { picker = null; }, { font: HF(14) });
  }
  const sorted = () => S.crits.slice().sort((a, b) => crit(b).odds - crit(a).odds || b.lv - a.lv);
  function drawMsgs(g) { msgs.forEach((m, i) => { const a = Math.min(1, (3.4 - m.t) * 2); if (a <= 0) return; g.globalAlpha = a; g.font = BF(22); const w = Math.min(1100, g.measureText(m.s).width + 50), y = 110 + i * 50; box(g, 640 - w / 2, y - 20, w, 42, { edge: m.c, fill: '#140e22', sh: false }); tx(g, m.s, 640, y + 1, BF(22), m.c, 'center', 0, false); g.globalAlpha = 1; }); }

  /* ---------- the town ---------- */
  let TOWN = null;
  function townArt() {
    const [cv, x] = lowres(320, 180);
    const sky = x.createLinearGradient(0, 0, 0, 110); sky.addColorStop(0, '#120a2e'); sky.addColorStop(.55, '#4a2470'); sky.addColorStop(1, '#ff8a6a'); x.fillStyle = sky; x.fillRect(0, 0, 320, 110);
    const Rr = mulberry(5); for (let i = 0; i < 70; i++) { x.fillStyle = i % 5 ? '#ffffff' : '#bfe8ff'; x.globalAlpha = .3 + Rr() * .7; x.fillRect(Rr() * 320 | 0, Rr() * 60 | 0, 1, 1); } x.globalAlpha = 1;
    ell(x, 262, 26, 13, 13, '#fff2dc'); ell(x, 258, 23, 3, 3, '#e8d8c0'); ell(x, 266, 30, 2, 2, '#e8d8c0');
    x.fillStyle = '#3a2260'; x.beginPath(); x.moveTo(0, 110); for (let i = 0; i <= 320; i += 20) x.lineTo(i, 80 + Math.sin(i * .05) * 10 + Math.sin(i * .13) * 6); x.lineTo(320, 110); x.fill();
    x.fillStyle = '#2a1848'; x.beginPath(); x.moveTo(0, 110); for (let i = 0; i <= 320; i += 14) x.lineTo(i, 94 + Math.sin(i * .09 + 1) * 6); x.lineTo(320, 110); x.fill();
    const gr = x.createLinearGradient(0, 100, 0, 180); gr.addColorStop(0, '#3a8a4a'); gr.addColorStop(1, '#1a4a2a'); x.fillStyle = gr; x.fillRect(0, 100, 320, 80);
    x.fillStyle = '#2a6a3a'; for (let i = 0; i < 260; i++) x.fillRect(Rr() * 320 | 0, 102 + Rr() * 78 | 0, 2, 1); x.fillStyle = '#5aaa5a'; for (let i = 0; i < 120; i++) x.fillRect(Rr() * 320 | 0, 102 + Rr() * 78 | 0, 1, 1);
    x.fillStyle = '#c8b090'; x.beginPath(); x.ellipse(160, 140, 52, 16, 0, 0, TAU); x.fill(); x.fillStyle = '#a89070'; x.beginPath(); x.ellipse(160, 141, 44, 12, 0, 0, TAU); x.fill(); x.fillStyle = '#c8b090'; x.beginPath(); x.ellipse(160, 140, 36, 9, 0, 0, TAU); x.fill();
    for (const [a, b, c, d] of [[160, 132, 160, 118], [112, 140, 72, 126], [208, 140, 252, 124], [130, 148, 112, 166], [190, 148, 214, 168], [110, 138, 30, 152], [210, 138, 292, 160]]) { x.strokeStyle = '#c8b090'; x.lineWidth = 7; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    ell(x, 160, 140, 8, 3, '#5a8aff'); ell(x, 160, 139, 5, 1.6, '#a8f0ff');
    const put = (k, cx, by) => { const s = BLD[k](); x.drawImage(s, Math.round(cx - s.width / 2), by - s.height); };
    put('tower', 160, 122); put('hatch', 72, 128); put('den', 252, 126); put('nest', 26, 156); put('dex', 293, 164); put('tent', 112, 176); put('market', 214, 178);
    for (const [a, b] of [[132, 128], [188, 128], [96, 150], [230, 150]]) { x.fillStyle = '#2a1a2a'; x.fillRect(a, b - 12, 1, 12); x.fillStyle = '#ffd26a'; x.fillRect(a - 1, b - 15, 3, 3); }
    return cv;
  }
  const PLACES = [['tower', 'CRITTER TOWER', 560, 20, 160, 470, '#7affea', 'tower', 640, 470], ['hatch', 'HATCH MACHINE', 170, 250, 236, 270, '#ff7a8a', 'coin', 288, 520], ['breed', 'BREEDING DEN', 890, 310, 230, 210, '#ff7ac8', 'heart', 1008, 520],
    ['nest', 'NEST', 0, 330, 210, 300, '#5ae07a', null, 104, 640], ['dex', 'CRITTERDEX', 1080, 440, 200, 220, '#3ab8ff', null, 1150, 676], ['appraise', 'APPRAISER', 340, 500, 220, 200, '#ffd23f', 'star', 448, 708], ['market', 'MARKET', 740, 540, 230, 170, '#2ac0b0', null, 856, 712]];
  function drawTown(g) {
    if (!TOWN) TOWN = townArt(); blit(g, TOWN, 0, 0, 4);
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [a, b, r] of [[132, 114, 60], [188, 114, 60], [96, 136, 60], [230, 136, 60]]) { const rg = g.createRadialGradient(a * 4, b * 4, 0, a * 4, b * 4, r); rg.addColorStop(0, 'rgba(255,190,90,.35)'); rg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = rg; g.fillRect(a * 4 - r, b * 4 - r, r * 2, r * 2); } g.restore();
    // your team wanders the plaza
    S.team.map(id => crit(rec(id))).filter(Boolean).forEach((c, i) => { const ph = t * .35 + i * 2.1, x = 640 + Math.sin(ph) * (110 + i * 40), y = 585 + i * 22 + Math.cos(ph * 1.3) * 10; drawCritter(g, c, x, y, 1.8, { flip: Math.cos(ph) < 0, auraA: .2 }); });
    for (const [k, n, x, y, w, h, c, ic, sx, sy] of PLACES) { hot(x, y, w, h, () => go(k)); g.font = HF(12); const sw = g.measureText(n).width + (ic ? 50 : 30), bob = k === 'hatch' && freeLeft() > 0 ? Math.round(Math.sin(t * 6) * 2) * 2 : 0; box(g, sx - sw / 2, sy - 18 + bob, sw, 36, { edge: c, fill: '#1a1228' }); if (ic) ico(g, ic, sx - sw / 2 + 20, sy + bob, 1.5); tx(g, n, sx + (ic ? 12 : 0), sy + 1 + bob, HF(12), '#ffffff', 'center', 0, false); hot(sx - sw / 2, sy - 18, sw, 36, () => go(k)); }
    if (freeLeft() > 0) { const b = Math.round(Math.sin(t * 5) * 3) * 2; box(g, 322, 160 + b, 148, 46, { edge: GOLD, fill: '#ff5aa8', sh: false }); tx(g, 'FREE x' + S.free, 396, 184 + b, HF(15), '#ffffff', 'center', 3); }
    if (S.daily !== today() && S.best >= 1) { const b = Math.round(Math.sin(t * 4) * 3) * 2; box(g, 704, 92 + b, 180, 46, { edge: '#ffffff', fill: '#c8304a', sh: false }); tx(g, 'DAILY BOSS!', 794, 116 + b, HF(12), '#ffffff', 'center', 3); }
    topBar(g);
  }

  /* ---------- the hatch machine ---------- */
  function reelSym(g, i, cx, cy, a = 1) { const s = SYM[i], ik = { egg: 'egg', coin: 'coin', clover: 'clover', shard: 'shard', star: 'star' }[s.k]; g.globalAlpha = a; ico(g, ik, cx, cy - 10, 4.4); tx(g, s.n, cx, cy + 40, HF(10), s.k === 'clover' ? '#5ae07a' : s.k === 'star' ? GOLD : s.k === 'shard' ? '#ff9ae8' : s.k === 'coin' ? '#ffc23a' : '#e8e0d0', 'center', 2, false); g.globalAlpha = 1; }
  function drawHatch(g) {
    room(g, '#2a0e3a', '#12061e'); rays(g, 640, 300, '#ff9ae8', 18, 900, t * .05, .06);
    box(g, 380, 76, 520, 70, { edge: GOLD, fill: '#c8304a' }); for (let i = 0; i < 16; i++) { g.fillStyle = (i + Math.floor(t * 6)) % 2 ? '#7affea' : '#fff2a8'; g.fillRect(394 + i * 32, 82, 10, 8); g.fillRect(394 + i * 32, 132, 10, 8); }
    tx(g, 'HATCH-O-MATIC', 640, 112, HF(26), '#ffffff', 'center', 4);
    box(g, 330, 160, 620, 400, { edge: '#ff5a7a', fill: '#9a1a3a' });
    box(g, 370, 186, 540, 230, { edge: GOLD, fill: '#1a0a14', sh: false });
    for (let r = 0; r < 3; r++) { const cx = 460 + r * 180, x0 = cx - 78; g.fillStyle = '#fff8ec'; g.fillRect(x0, 200, 156, 202); g.save(); g.beginPath(); g.rect(x0, 200, 156, 202); g.clip();
      const pos = HS.reels[r], base = Math.floor(pos), fr = pos - base, n = SYM.length; for (let k = -1; k <= 2; k++) { const idx = ((base + k) % n + n) % n, yy = 300 + (k - fr) * 104; reelSym(g, idx, cx, yy, k === 0 && !fr ? 1 : .5); }
      if (!HS.stop[r] && HS.spin) { g.fillStyle = 'rgba(255,248,236,.45)'; for (let y = 200; y < 402; y += 8) g.fillRect(x0, y, 156, 4); }
      const sh = g.createLinearGradient(0, 200, 0, 402); sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(.28, 'rgba(0,0,0,0)'); sh.addColorStop(.72, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = sh; g.fillRect(x0, 200, 156, 202); g.restore();
      if (r < 2) { g.fillStyle = INK; g.fillRect(x0 + 156, 200, 12, 202); } }
    fp(g, [[372, 290], [386, 300], [372, 310]], GOLD); fp(g, [[908, 290], [894, 300], [908, 310]], GOLD);
    if (HS.spin && HS.near && HS.stop[1] && !HS.stop[2]) { g.strokeStyle = Math.floor(t * 10) % 2 ? '#ff7ae0' : '#ffffff'; g.lineWidth = 6; g.strokeRect(737, 195, 166, 212); tx(g, '!!', 820, 172, HF(22), '#ff7ae0', 'center', 4); }
    box(g, 380, 432, 520, 108, { edge: '#5a1a2a', fill: '#2a0a14', sh: false });
    if (HS.spin) tx(g, 'SPINNING...', 640, 486, HF(18), '#ffe066', 'center', 3);
    else if (HS.msg) tx(g, HS.msg, 640, 486, HF(HS.msg.length > 28 ? 12 : 16), '#7affea', 'center', 3);
    else { tx(g, 'CLOVER = LUCK   STAR x3 = x100', 640, 470, HF(11), '#ffd0ec', 'center', 2, false); tx(g, 'COINS & SHARDS are yours to keep', 640, 500, BF(20), '#ffb4f0', 'center', 2, false); }
    // lever
    const lv = HS.spin ? Math.min(1, HS.t * 6) : 0; g.fillStyle = INK; g.fillRect(950, 300, 40, 40); g.fillStyle = '#c0c8d8'; g.fillRect(958, 200 + lv * 90, 16, 120 - lv * 90); ell(g, 966, 190 + lv * 90, 28, 28, INK); ell(g, 966, 190 + lv * 90, 24, 24, '#ff5aa8'); ell(g, 958, 182 + lv * 90, 8, 8, '#ffd0ec'); hot(930, 150, 80, 200, pull);
    // odds, luck, pity
    box(g, 24, 86, 284, 474, { edge: '#7a5ac0', fill: '#1a1228' }); tx(g, 'ODDS PER PULL', 166, 114, HF(12), '#ffffff', 'center', 3);
    TC.forEach((p, i) => { const T = TIERS[i], y = 138 + i * 46, f = tierFill(g, T, 46, 140); g.fillStyle = f; g.fillRect(46, y, 12, 12); tx(g, T.n, 68, y + 7, HF(10), f, 'left', 0, false); tx(g, '1 IN ' + fmtOdds(1 / p), 288, y + 27, HF(9), i >= 5 ? '#ffffff' : '#c8c0e0', 'right', 0, false); });
    box(g, 980, 160, 270, 160, { edge: '#7affea', fill: '#0e1e22' }); tx(g, 'YOUR LUCK', 1115, 190, HF(12), '#7affea', 'center', 2); tx(g, 'x' + potM(), 1115, 244, HF(40), '#ffffff', 'center', 5); tx(g, S.pot ? S.pot.n + ' hatches left' : 'buy brews at the Market', 1115, 296, BF(19), '#c8fff4', 'center', 0, false);
    box(g, 980, 340, 270, 200, { edge: '#ff7ae0', fill: '#1a1228' }); tx(g, 'EPIC OR BETTER', 1115, 372, HF(11), '#ffb4f0', 'center', 0, false); tx(g, 'GUARANTEED IN', 1115, 394, HF(11), '#ffb4f0', 'center', 0, false); tx(g, String(Math.max(1, 30 - S.pity)), 1115, 442, HF(40), '#ffffff', 'center', 4);
    for (let i = 0; i < 10; i++) { g.fillStyle = i < Math.floor(S.pity / 3) ? '#ff7ae0' : '#3a2050'; g.fillRect(1004 + i * 23, 488, 19, 24); }
    const free = freeLeft() > 0; btn(g, 470, 594, 340, 92, '', free ? '#5ae07a' : '#ff5aa8'); hot(470, 594, 340, 100, pull);
    if (free) tx(g, 'FREE PULL!', 640, 640, HF(26), '#ffffff', 'center', 4); else { tx(g, 'PULL!', 600, 640, HF(30), '#ffffff', 'center', 4); ico(g, 'coin', 712, 640, 2.5); tx(g, String(PULL), 762, 642, HF(18), '#ffe066', 'center', 3); }
    if (!HS.spin) for (let i = 0; i < 10; i++) spark(g, 340 + (i * 97 + t * 40) % 600, 168 + (i * 53) % 30, 4, i % 2 ? '#fff2a8' : '#7affea');
    topBar(g, 'HATCH');
  }
  let TC = null;

  /* ---------- the reveal: build-up, then the critter ---------- */
  function egg(g, x, y, s, cr, col, sh) {
    const e = crunchSmall(32, 40, q => { fp(q, [[16, 2], [26, 14], [28, 26], [24, 35], [16, 38], [8, 35], [4, 26], [6, 14]], '#fff2dc'); fp(q, [[16, 2], [26, 14], [28, 26], [16, 24]], '#ffe8d0'); ell(q, 11, 14, 2.4, 4, '#ffffff'); ell(q, 20, 24, 3, 2, '#ffb4e0'); ell(q, 12, 29, 2, 1.6, '#a8f0ff'); ell(q, 22, 13, 1.6, 1.4, '#ffd23f'); });
    g.save(); g.translate(x + sh, y); g.imageSmoothingEnabled = false; g.drawImage(e, -16 * s, -40 * s, 32 * s, 40 * s);
    g.strokeStyle = INK; g.lineWidth = s; for (let k = 0; k < cr; k++) { const Rr = mulberry(k + 3); let px = (Rr() - .5) * 16 * s, py = -20 * s - Rr() * 10 * s; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 4; j++) { px += (Rr() - .5) * 8 * s; py += (Rr() - .3) * 6 * s; g.lineTo(px, py); } g.stroke(); g.strokeStyle = col; g.lineWidth = s * .5; g.stroke(); g.strokeStyle = INK; g.lineWidth = s; }
    g.restore();
  }
  function drawReveal(g) {
    if (!REV) return; const r = rec(REV.id); if (!r) { REV = null; return; } const c = crit(r), T = TIERS[c.tier], top = c.tier >= 6;
    if (!REV.shown) {
      // the build-up: darker, louder and longer the rarer it is; the egg glows its tier's colour
      const f = REV.t / REV.d, dark = Math.min(1, c.tier / 6);
      g.fillStyle = lp(0, 1, dark) > .5 ? '#05020a' : '#1e0c2a'; g.fillRect(0, 0, 1280, 720); if (c.tier >= 5) stars(g, 140, 4, 720, ['#ffffff', '#7affea', '#ffd23f', '#ff7ae0']);
      const col = c.tier >= 1 && f > .25 ? (T.grad ? T.grad[Math.floor(t * 8) % T.grad.length] : T.c) : '#ffffff';
      if (f > .3) rays(g, 640, 380, col, 8 + c.tier * 2, 400 + f * 600, t * (.3 + c.tier * .1), .08 + f * .2);
      const rg = g.createRadialGradient(640, 380, 10, 640, 380, 140 + f * 200); rg.addColorStop(0, col + 'aa'); rg.addColorStop(1, col + '00'); g.fillStyle = rg; g.fillRect(0, 0, 1280, 720);
      if (c.tier >= 6) for (let i = 0; i < 12; i++) { const a = t * (1 + c.tier * .2) + i * TAU / 12, d = 260 - f * 160; spark(g, 640 + Math.cos(a) * d, 380 + Math.sin(a) * d * .6, 6, T.grad[i % T.grad.length]); }
      if (c.tier >= 8 && f > .6) { for (let i = 0; i < 6; i++) { const y = (Math.sin(t * 37 + i * 9) * .5 + .5) * 720 | 0, h = 6 + i * 3; g.drawImage(g.canvas, 0, y, 1280, h, (Math.sin(t * 50 + i) * 40) | 0, y, 1280, h); } }
      const sh = Math.sin(t * (30 + c.tier * 6)) * (2 + f * c.tier * 2.4); egg(g, 640, 520, 7, REV.cracks, col, sh);
      if (c.tier >= 4) tx(g, c.tier >= 6 ? '...!!!' : '...!', 640, 150, HF(30), col, 'center', 5);
      if (REV.mult > 1) tx(g, 'LUCK x' + fmtOdds(REV.mult), 640, 660, HF(16), '#7affea', 'center', 3);
      if (REV.t > .4) hot(0, 0, 1280, 720, () => { if (c.tier < 4) REV.t = REV.d; });   // a tap skips the small ones, never the big ones
      return;
    }
    const k = REV.t - REV.st, flash = Math.max(0, 1 - k * 3);
    const bg = g.createRadialGradient(640, 340, 20, 640, 340, 760); bg.addColorStop(0, top ? '#3a0a14' : shade(T.c, -.35)); bg.addColorStop(.5, top ? '#12040c' : '#2a1030'); bg.addColorStop(1, '#05020a'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
    if (top) { stars(g, 140, 4, 720, ['#ffffff', '#7affea', '#ffd23f', '#ff7ae0']); (T.grad || [T.c]).forEach((col, i) => rays(g, 640, 360, col, 9, 1100, t * .15 + i * .7, .2)); } else rays(g, 640, 360, T.c, 22, 1000, t * .12, .22);
    rays(g, 640, 360, '#ffffff', 11, 700, -t * .08, .1);
    const rg = g.createRadialGradient(640, 380, 10, 640, 380, 260); rg.addColorStop(0, 'rgba(255,240,200,.5)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(380, 120, 520, 520);
    const Rr = mulberry(9); for (let i = 0; i < 9; i++) { const a = Rr() * TAU, d = (140 + Rr() * 120) * Math.min(1, .5 + k * 2) + 100; g.save(); g.translate(640 + Math.cos(a) * d, 380 + Math.sin(a) * d * .6 + k * 30); g.rotate(Rr() * 3 + k * 2); fp(g, [[-22, 14], [-6, -18], [4, -4], [14, -20], [24, 14]], INK); fp(g, [[-16, 10], [-6, -10], [4, 2], [14, -12], [18, 10]], '#fff2dc'); g.restore(); }
    for (let i = 0; i < 26; i++) spark(g, 120 + Rr() * 1040, 100 + Rr() * 540, Rr() < .3 ? 8 : 4, Rr() < .5 ? (T.grad ? T.grad[i % T.grad.length] : T.c) : '#ffffff');
    const pop = Math.min(1, k * 4), sc = 7.5 * (pop < 1 ? .6 + pop * .5 : 1 + Math.sin(Math.min(1, k * 3) * Math.PI) * .04);
    drawCritter(g, c, 640, 520, sc, { auraA: .3 + c.tier * .04 });
    g.save(); g.translate(640, 70); g.rotate(-.03); const bs = Math.min(1, k * 5); g.scale(bs, bs); box(g, -360, -44, 720, 88, { edge: T.c, fill: top ? '#0a0410' : shade(T.c, -.55) }); tx(g, T.n + '!', 0, 4, HF(46), tierFill(g, T, -330, 660), 'center', 6); g.restore();
    tx(g, c.name.toUpperCase(), 640, 140, HF(26), '#ffffff', 'center', 5);
    // the odds count up
    const shown = c.odds <= 1 ? 1 : Math.round(Math.exp(Math.log(c.odds) * Math.min(1, k / 1.1))); g.font = HF(20); const ow = Math.max(370, g.measureText('ONLY 1 IN ' + fmtOdds(c.odds)).width + 60);
    box(g, 640 - ow / 2, 548, ow, 64, { edge: top ? T.c : '#ffffff', fill: '#14081e' }); tx(g, c.odds <= 1 ? 'A COMMON FIND' : 'ONLY 1 IN ' + fmtOdds(shown), 640, 582, HF(20), top ? tierFill(g, T, 640 - ow / 2, ow) : '#ffffff', 'center', 3);
    const parts = [['body', BODY], ['horn', HORN], ['back', BACK], ['tail', TAIL], ['eyes', EYES]]; parts.forEach(([kk, L], i) => { const P = L[c[kk]], mx = Math.max(...L.map(q => q.w)), od = Math.round(mx / P.w), x = 60, y = 196 + i * 78, a = Math.min(1, Math.max(0, k * 4 - i * .4));
      g.globalAlpha = a; box(g, x - (1 - a) * 80, y, 300, 60, { edge: od >= 8 ? '#b05aff' : od >= 3 ? '#3ab8ff' : '#7a6a9a', fill: '#1a1228' }); tx(g, SLOTN[kk].toUpperCase(), x + 18 - (1 - a) * 80, y + 20, HF(10), '#9a8ac0', 'left', 0, false); tx(g, P.n, x + 18 - (1 - a) * 80, y + 42, BF(22), '#ffffff', 'left', 0, false); tx(g, '1/' + od, x + 282 - (1 - a) * 80, y + 31, HF(12), od >= 8 ? '#d0a0ff' : '#9ad8ff', 'right', 0, false); g.globalAlpha = 1; });
    ico(g, ELEM[c.el].k, 640, 650, 2.6); tx(g, ELEM[c.el].n.toUpperCase() + ' TYPE' + (c.mut ? '  -  ' + MUT[c.mut].n.toUpperCase() : ''), 640, 690, HF(12), ELEM[c.el].c, 'center', 3);
    if (k > .5) { const from = REV.from, more = REVQ.length > 0;
      button(g, 930, 200, 300, 80, more ? 'NEXT EGG' : from === 'hatch' ? 'AGAIN!' : from === 'breed' ? 'BREED AGAIN' : 'DONE', '#4ac05a', () => { revealDone(from === 'breed' ? 'breed' : from === 'hatch' ? 'hatch' : 'town'); if (from === 'hatch' && !more) pull(); });
      button(g, 930, 310, 300, 80, 'APPRAISE', '#ffb43a', () => { const id = REV.id; revealDone(mode); openAppraise(id); });
      button(g, 930, 420, 300, 80, '', '#7a6a9a', () => { const id = REV.id; revealDone(from === 'breed' ? 'breed' : 'hatch'); sellRec(rec(id)); }); tx(g, 'SELL', 1020, 462, HF(18), '#ffffff', 'center', 3); ico(g, 'coin', 1102, 460, 2); tx(g, fmtOdds(price(c)), 1170, 462, HF(c.tier >= 6 ? 11 : 15), '#ffe066', 'center', 3);
      button(g, 930, 530, 300, 64, 'TO TOWN', '#5a4a8a', () => revealDone('town'), { font: HF(14) }); }
    if (flash) { g.fillStyle = `rgba(255,255,255,${flash})`; g.fillRect(0, 0, 1280, 720); }
  }

  /* ---------- the nest: your collection and team ---------- */
  function drawNest(g) {
    room(g, '#16222a', '#080c12'); topBar(g, 'NEST');
    tx(g, 'YOUR TEAM', 166, 104, HF(14), '#5ae07a', 'center', 3);
    S.team.forEach((id, i) => { const c = crit(rec(id)), x = 40 + i * 0, y = 124 + i * 182; if (c) miniCard(g, c, 40, y, 252, 168, () => { slotSel = i; }, { sel: slotSel === i }); else { box(g, 40, y, 252, 168, { edge: slotSel === i ? '#ffffff' : '#3a4a5a', fill: '#101a22', sh: false }); tx(g, 'EMPTY', 166, y + 84, HF(14), '#5a6a7a', 'center', 0, false); hot(40, y, 252, 168, () => { slotSel = i; }); } });
    tx(g, 'tap a slot, then a critter', 166, 688, BF(18), '#8aa0b0', 'center', 0, false);
    const list = sorted(), per = 15, pages = Math.max(1, Math.ceil(list.length / per)); nestPg = Math.min(nestPg, pages - 1);
    tx(g, S.crits.length + ' CRITTERS', 790, 104, HF(14), '#ffffff', 'center', 3);
    list.slice(nestPg * per, nestPg * per + per).forEach((r, i) => { const c = crit(r), x = 330 + (i % 5) * 186, y = 124 + Math.floor(i / 5) * 186; miniCard(g, c, x, y, 174, 174, () => { detail = r.id; }, { sel: S.team.includes(r.id) }); });
    if (!list.length) { tx(g, 'No critters yet!', 790, 340, HF(18), '#c8c0e0', 'center', 3); button(g, 650, 390, 280, 70, 'HATCH ONE', '#ff5aa8', () => go('hatch')); }
    if (pages > 1) { if (nestPg > 0) button(g, 330, 680, 100, 30, '<', '#4a5a7a', () => { nestPg--; }, { font: HF(12) }); tx(g, (nestPg + 1) + '/' + pages, 790, 696, HF(12), '#8aa0b0', 'center', 0, false); if (nestPg < pages - 1) button(g, 1160, 680, 100, 30, '>', '#4a5a7a', () => { nestPg++; }, { font: HF(12) }); }
    if (detail) { const r = rec(detail); if (!r) { detail = 0; return; } const c = crit(r), T = TIERS[c.tier];
      g.fillStyle = 'rgba(4,2,10,.8)'; g.fillRect(0, 0, 1280, 720); hot(0, 0, 1280, 720, () => { detail = 0; });
      box(g, 240, 70, 800, 590, { edge: T.c, fill: '#160e24' }); hot(240, 70, 800, 590, () => {});
      g.fillStyle = T.grad ? tierFill(g, T, 252, 380) : shade(T.c, -.6); g.globalAlpha = .4; g.fillRect(252, 82, 380, 340); g.globalAlpha = 1; rays(g, 442, 260, T.c, 12, 260, t * .2, .14);
      drawCritter(g, c, 442, 410, 6.2, { auraA: .35 }); tierTag(g, c.tier, 442, 94);
      tx(g, c.name, 442, 460, BF(38), '#ffffff', 'center', 4); tx(g, 'ONLY 1 IN ' + fmtOdds(c.odds), 442, 500, HF(13), tierFill(g, T, 252, 380), 'center', 2);
      tx(g, 'LEVEL ' + c.lv + '   ' + ELEM[c.el].n.toUpperCase() + ' ' + BODY[c.body].n.toUpperCase(), 442, 532, HF(11), ELEM[c.el].c, 'center', 2, false);
      g.fillStyle = INK; g.fillRect(292, 552, 300, 14); g.fillStyle = '#5ae07a'; g.fillRect(294, 554, 296 * Math.min(1, r.xp / XPN(r.lv)), 10); tx(g, 'XP', 270, 559, HF(9), '#5ae07a', 'center', 0, false);
      const m = lvMul(c.lv), sc = ['#5ae07a', '#ff7a2a', '#3ab8ff', '#ffe23a']; ['HP', 'ATK', 'DEF', 'SPD'].forEach((n, i) => statBar(g, 670, 110 + i * 40, 340, Math.round(c.stats[i] * (i < 3 ? m : 1)), 200, sc[i], n));
      tx(g, 'MOVE: ' + (c.abil[0] || 'Strike').toUpperCase(), 840, 290, HF(11), '#c8c0e0', 'center', 0, false);
      button(g, 680, 320, 330, 66, 'TEAM SLOT ' + (slotSel + 1), '#4ac05a', () => { const o = S.team.indexOf(r.id); if (o >= 0) S.team[o] = S.team[slotSel]; S.team[slotSel] = r.id; detail = 0; K.chime(660, [0, 7]); save(); }, { font: HF(15) });
      button(g, 680, 410, 330, 66, 'APPRAISE', '#ffb43a', () => { detail = 0; openAppraise(r.id); }, { font: HF(15) });
      const onTeam = S.team.includes(r.id); button(g, 680, 500, 330, 66, '', '#7a6a9a', onTeam ? null : () => { detail = 0; sellRec(r); }, { off: onTeam, why: 'Take it off your team first' }); tx(g, 'SELL', 770, 535, HF(15), '#ffffff', 'center', 3); ico(g, 'coin', 850, 533, 2); tx(g, fmtOdds(price(c)), 930, 535, HF(13), '#ffe066', 'center', 3);
      button(g, 680, 590, 330, 50, 'CLOSE', '#4a4060', () => { detail = 0; }, { font: HF(13) }); }
  }

  /* ---------- the breeding den ---------- */
  function wheel(g, cx, cy, r, ang, res, lock, spinning) {
    const segs = [['MOM', '#3a8aff', .44], ['DAD', '#ff8a2a', .44], ['MUT', '#b05aff', .12]];
    g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, r + 7, 0, TAU); g.fill();
    const draw = (a0, alpha) => { g.globalAlpha = alpha; let a = a0; for (let rep = 0; rep < 2; rep++) for (const [n, c, f] of segs) { const da = f * Math.PI; g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da * .5); g.closePath(); g.fill();
      if (alpha === 1 && f > .2) { tx(g, n, cx + Math.cos(a + da / 2) * r * .62, cy + Math.sin(a + da / 2) * r * .62, HF(8), '#ffffff', 'center', 2, false); } a += da; } g.globalAlpha = 1; };
    if (spinning) for (let k = 3; k >= 1; k--) draw(ang - k * .14, .25); draw(ang, 1);
    ell(g, cx, cy, 12, 12, INK); ell(g, cx, cy, 8, 8, GOLD);
    fp(g, [[cx - 14, cy - r - 20], [cx + 14, cy - r - 20], [cx, cy - r + 6]], INK); fp(g, [[cx - 9, cy - r - 16], [cx + 9, cy - r - 16], [cx, cy - r]], '#ffffff');
    if (lock) { g.fillStyle = 'rgba(12,8,22,.6)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); ico(g, 'lock', cx, cy - 8, 3); tx(g, lock, cx, cy + 38, HF(10), lock === 'MOM' ? '#7ab8ff' : '#ffb06a', 'center', 2); }
    if (res) { const c = res === 'MOM' ? '#3a8aff' : res === 'DAD' ? '#ff8a2a' : '#b05aff'; g.font = HF(10); const w = g.measureText(res).width + 20; notch(g, cx - w / 2 - 3, cy + r + 10, w + 6, 28, 4, INK); notch(g, cx - w / 2, cy + r + 13, w, 22, 3, c); tx(g, res === 'MUTATE' ? 'MUTATE!' : res, cx, cy + r + 25, HF(10), '#ffffff', 'center', 0, false); }
  }
  function drawBreed(g) {
    room(g, '#3a1238', '#140818'); g.fillStyle = 'rgba(255,120,200,.07)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(640, 250, 110 + i * 60, 0, TAU); g.fill(); }
    topBar(g, 'BREEDING DEN');
    const A = crit(rec(BR.a)), Bc = crit(rec(BR.b));
    for (const [c, x, lab, col, side] of [[A, 60, 'MOM', '#3a8aff', 'a'], [Bc, 940, 'DAD', '#ff8a2a', 'b']]) {
      tx(g, lab, x + 140, 98, HF(16), col, 'center', 4);
      if (c) miniCard(g, c, x, 116, 280, 250, BR.phase === 'pick' ? () => { picker = { title: 'CHOOSE ' + lab, fn: id => { BR[side] = id; } }; } : null, { sel: false });
      else { box(g, x, 116, 280, 250, { edge: col, fill: '#1a1228' }); tx(g, '+', x + 140, 220, HF(60), col, 'center', 5); tx(g, 'TAP TO CHOOSE', x + 140, 320, HF(11), '#ffffff', 'center', 2, false); hot(x, 116, 280, 250, () => { picker = { title: 'CHOOSE ' + lab, fn: id => { BR[side] = id; } }; }); } }
    // the egg
    const glow = g.createRadialGradient(640, 230, 10, 640, 230, 170); glow.addColorStop(0, 'rgba(255,180,230,.55)'); glow.addColorStop(1, 'rgba(255,180,230,0)'); g.fillStyle = glow; g.fillRect(460, 60, 360, 340);
    egg(g, 640, 360, 6, BR.phase === 'spin' ? Math.floor(BR.t * 2) : 0, '#ff9ac8', BR.phase === 'spin' ? Math.sin(t * 40) * 4 : 0);
    for (const [a, b, s] of [[500, 160, 3], [780, 190, 2.5], [540, 330, 2], [740, 330, 3]]) ico(g, 'heart', a, b + Math.sin(t * 3 + a) * 6, s);
    box(g, 30, 420, 1220, 214, { edge: '#ff7ac8', fill: '#1e0c22' });
    WHEELS.forEach(([k, n], i) => { const cx = 106 + i * 152, cy = 516, w = BR.wh && BR.phase === 'spin' ? BR.wh[i] : null;
      let ang = w ? w.ang : -Math.PI / 2 + i * .3; if (w && w.done) ang = -Math.PI / 2 - ({ MOM: .22, DAD: .66, MUTATE: .94 }[w.res]) * Math.PI;
      wheel(g, cx, cy, 52, ang, w && w.done ? w.res : null, BR.phase === 'pick' ? BR.lock[k] : null, w && !w.done); tx(g, n, cx, 452, HF(9), '#ffd0ec', 'center', 2, false);
      if (BR.phase === 'pick') hot(cx - 60, cy - 70, 120, 130, () => cycleLock(k)); });
    const locks = Object.keys(BR.lock).length;
    if (BR.phase === 'pick') { tx(g, 'TAP A WHEEL TO LOCK IT TO MOM OR DAD (1 SHARD EACH)', 640, 610, HF(10), '#ffd0ec', 'center', 2, false);
      button(g, 420, 646, 440, 60, '', '#ff5aa8', breed); tx(g, 'BREED', 560, 678, HF(20), '#ffffff', 'center', 3); ico(g, 'coin', 664, 676, 2); tx(g, String(BREED), 712, 678, HF(13), '#ffe066', 'center', 3); if (locks) { ico(g, 'shard', 770, 676, 2); tx(g, String(locks), 806, 678, HF(13), '#ffb4f0', 'center', 3); } }
  }

  /* ---------- the appraiser ---------- */
  let OWL = null;
  function drawAppraise(g) {
    room(g, '#2a1440', '#0e0618');
    for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? 'rgba(255,210,63,.08)' : 'rgba(122,58,176,.14)'; g.beginPath(); g.moveTo(640, -40); g.lineTo(i * 70 - 40, 520); g.lineTo(i * 70 + 30, 520); g.fill(); }
    const rg = g.createRadialGradient(250, 420, 10, 250, 420, 320); rg.addColorStop(0, 'rgba(255,200,120,.3)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = rg; g.fillRect(0, 100, 600, 620);
    if (!OWL) OWL = owlSprite(); const bob = Math.round(Math.sin(t * 2) * 2) * 2; blit(g, OWL, 60, 196 + bob, 5);
    g.fillStyle = '#4a2a1a'; g.fillRect(30, 640, 520, 80); g.fillStyle = '#6a4028'; g.fillRect(30, 640, 520, 12); g.fillStyle = INK; g.fillRect(30, 636, 520, 4); tx(g, 'OLD OCULUS', 290, 690, HF(16), GOLD, 'center', 3);
    topBar(g, '');
    if (!AP) { box(g, 360, 90, 500, 130, { edge: '#ffffff', fill: '#fff8ec' }); tx(g, '"Hoo! Show me a critter and', 610, 136, BF(26), INK, 'center', 0, false); tx(g, 'I shall rate it out of ten."', 610, 172, BF(26), INK, 'center', 0, false);
      button(g, 700, 300, 420, 90, 'CHOOSE A CRITTER', '#ffb43a', () => { picker = { title: 'WHO SHALL I APPRAISE?', fn: id => openAppraise(id) }; }, { font: HF(16) });
      tx(g, S.apFree > 0 ? S.apFree + ' FREE APPRAISALS LEFT' : 'COSTS 25 COINS', 910, 430, HF(12), '#ffe066', 'center', 3); return; }
    const r = rec(AP.id); if (!r) { AP = null; return; } const c = crit(r), T = TIERS[c.tier], res = AP.res, k = AP.t;
    box(g, 360, 90, 500, 130, { edge: '#ffffff', fill: '#fff8ec' }); fp(g, [[420, 224], [460, 224], [380, 270]], INK); fp(g, [[426, 218], [454, 218], [392, 258]], '#fff8ec');
    const words = k < 1.6 ? '"Hmm... let me look closely..."' : res.quote; const lines = []; let cur = ''; for (const w of words.split(' ')) { if ((cur + ' ' + w).length > 27) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } lines.push(cur);
    lines.slice(0, 3).forEach((l, i) => tx(g, l, 610, 124 + i * 34 + (3 - Math.min(3, lines.length)) * 17, BF(25), INK, 'center', 0, false));
    // the card
    box(g, 880, 84, 370, 610, { edge: T.c, fill: '#1a1228' });
    g.fillStyle = T.grad ? tierFill(g, T, 892, 346) : shade(T.c, -.6); g.globalAlpha = T.grad ? .35 : 1; g.fillRect(892, 96, 346, 210); g.globalAlpha = 1; rays(g, 1065, 210, T.c, 14, 260, t * .2, .2);
    drawCritter(g, c, 1065, 296, 4); tierTag(g, c.tier, 1065, 104);
    tx(g, c.name, 1065, 330, BF(32), '#ffffff', 'center', 4); tx(g, ELEM[c.el].n.toUpperCase() + ' ' + BODY[c.body].n.toUpperCase() + '  L' + c.lv, 1065, 362, HF(10), ELEM[c.el].c, 'center', 2, false);
    // stars appear one by one
    const shownStars = k < 1.6 ? 0 : Math.min(res.stars, Math.floor((k - 1.6) * 6) + 1);
    for (let i = 0; i < 10; i++) ico(g, i < shownStars ? 'star' : 'stare', 912 + (i % 5) * 34, 396 + Math.floor(i / 5) * 34, 2);
    if (shownStars === res.stars && k > 1.6) { g.save(); g.translate(1170, 412); g.rotate(-.08); const s2 = Math.min(1, (k - 1.6 - res.stars / 6) * 5); if (s2 > 0) { g.scale(s2, s2); box(g, -54, -32, 108, 64, { edge: GOLD, fill: res.stars >= 8 ? '#c8304a' : res.stars >= 5 ? '#3a6a3a' : '#4a4060', sh: false }); tx(g, res.stars + '/10', 0, 2, HF(20), '#ffffff', 'center', 3); } g.restore(); }
    const sc = ['#5ae07a', '#ff7a2a', '#3ab8ff', '#ffe23a'], m = lvMul(c.lv); ['HP', 'ATK', 'DEF', 'SPD'].forEach((n, i) => statBar(g, 906, 458 + i * 36, 320, Math.round(c.stats[i] * (i < 3 ? m : 1)), 200, sc[i], n));
    tx(g, 'WORTH', 906, 616, HF(10), '#9a8ac0', 'left', 0, false); ico(g, 'coin', 990, 614, 1.6); tx(g, fmtOdds(price(c)), 1030, 616, HF(11), '#ffe066', 'left', 2, false);
    tx(g, '1 IN ' + fmtOdds(c.odds), 1232, 650, HF(10), tierFill(g, T, 1000, 232), 'right', 2, false);
    // the notes
    box(g, 560, 290, 300, 390, { edge: '#a08a60', fill: '#f4e8cc' }); tx(g, 'NOTES', 710, 318, HF(14), '#5a3a22', 'center', 0, false);
    res.notes.forEach(([n, v], i) => { if (k < .3 + i * .2) return; const y = 352 + i * 44; tx(g, n.length > 22 ? n.slice(0, 21) + '.' : n, 580, y, BF(20), '#3a2414', 'left', 0, false); tx(g, (v >= 0 ? '+' : '') + v, 842, y, HF(11), v >= 0 ? '#2a8a3a' : '#b03a3a', 'right', 0, false); g.fillStyle = 'rgba(90,58,34,.25)'; g.fillRect(580, y + 18, 262, 2); });
    button(g, 900, 640, 160, 44, 'ANOTHER', '#ffb43a', () => { AP = null; picker = { title: 'WHO SHALL I APPRAISE?', fn: id => openAppraise(id) }; }, { font: HF(11) });
    button(g, 1076, 640, 160, 44, 'DONE', '#5a4a8a', () => { AP = null; go('town'); }, { font: HF(12) });
  }

  /* ---------- the tower ---------- */
  function drawTower(g) {
    const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#0e1a2a'); bg.addColorStop(1, '#06080e'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720); stars(g, 80, 21, 400);
    topBar(g, 'CRITTER TOWER');
    // the floors as a climbing column
    const f0 = S.floor; for (let k = -2; k <= 4; k++) { const f = f0 + k; if (f < 1 || f > 100) continue; const y = 470 - k * 74, boss = f % 10 === 0, done = f < f0, cur = f === f0;
      box(g, 470, y - 30, 340, 62, { edge: cur ? '#ffffff' : boss ? '#ff5a7a' : done ? '#3a6a4a' : '#3a4a6a', fill: cur ? '#1e3a4a' : '#121a26', sh: false });
      tx(g, (boss ? 'BOSS ' : 'FLOOR ') + f, 500, y + 2, HF(cur ? 16 : 13), done ? '#5ae07a' : boss ? '#ff9aaa' : '#ffffff', 'left', 2, false);
      tx(g, done ? 'CLEAR' : boss ? '+' + (2 + f / 10) + ' SHARDS' : '+' + (60 + f * 15), 790, y + 2, HF(10), done ? '#5ae07a' : '#ffe066', 'right', 0, false); if (!done && !boss) ico(g, 'coin', 790 - g.measureText('+' + (60 + f * 15)).width - 18, y + 1, 1.3); }
    // the next fight's foes
    const F = foesFor(f0); box(g, 860, 100, 380, 300, { edge: F.boss ? '#ff5a7a' : '#5a6a8a', fill: '#121a26' }); tx(g, F.boss ? 'BOSS FLOOR!' : 'NEXT UP', 1050, 130, HF(13), F.boss ? '#ff9aaa' : '#c8d0e0', 'center', 2);
    F.list.forEach((c, i) => drawCritter(g, c, 940 + i * 110, 300 + (i === 0 && F.boss ? 40 : 0), F.boss && !i ? 2.6 : 1.9, { flip: true, auraA: .2 }));
    tx(g, 'POWER ' + Math.round(F.list.reduce((a, c) => a + c.stats.reduce((p, q) => p + q, 0), 0) * F.pw), 1050, 372, HF(11), '#ff9aaa', 'center', 2, false);
    // your team
    const team = S.team.map(id => crit(rec(id))).filter(Boolean); box(g, 40, 100, 380, 300, { edge: '#5ae07a', fill: '#121a26' }); tx(g, 'YOUR TEAM', 230, 130, HF(13), '#5ae07a', 'center', 2);
    team.forEach((c, i) => drawCritter(g, c, 120 + i * 110, 300, 1.9, { auraA: .2 }));
    tx(g, 'POWER ' + Math.round(team.reduce((a, c) => a + c.stats.reduce((p, q) => p + q, 0) * lvMul(c.lv), 0)), 230, 372, HF(11), '#9affb0', 'center', 2, false);
    if (!team.length) tx(g, 'Empty! Set a team in the Nest', 230, 250, BF(22), '#c8c0e0', 'center', 0, false);
    button(g, 40, 430, 380, 80, 'FIGHT FLOOR ' + f0, '#ff5aa8', () => startBattle(f0), { font: HF(17) });
    if (f0 > 1) button(g, 40, 530, 380, 60, 'REPLAY FLOOR ' + (f0 - 1), '#4a5a7a', () => startBattle(f0 - 1), { font: HF(12) });
    const dd = S.daily === today(); button(g, 860, 430, 380, 80, dd ? 'DAILY BOSS: BEATEN' : 'DAILY BOSS', dd ? '#4a4060' : '#c8304a', dd ? null : () => startBattle(Math.max(8, S.best + 3), true), { font: HF(16), off: dd, why: 'Come back tomorrow for a new boss' });
    tx(g, 'Win: a guaranteed EPIC+ egg + 3 shards', 1050, 538, BF(19), '#ffb0c0', 'center', 0, false);
    button(g, 40, 620, 380, 60, 'SET TEAM (NEST)', '#4a7a5a', () => go('nest'), { font: HF(12) });
  }

  /* ---------- the battle ---------- */
  // effects are drawn on quarter-size layers (one layer pixel = 4 screen pixels): glowing ones in LFX, smoke and dust in DK
  function fxLayer() { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; return cv.getContext('2d', { willReadFrequently: true }); }
  const LFX = fxLayer(), DK = fxLayer(), BL = lowres(320, 180)[1];
  function fxComposite(g, L, bloom = .85) {
    for (const Q of [DK, L]) { const im = Q.getImageData(0, 0, 320, 180), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 90 ? 0 : 255; Q.putImageData(im, 0, 0); }
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(DK.canvas, 0, 0, 1280, 720); g.drawImage(L.canvas, 0, 0, 1280, 720);
    g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true;
    for (const [b, a] of [[2, .7], [7, .55]]) { BL.clearRect(0, 0, 320, 180); BL.filter = `blur(${b}px)`; BL.drawImage(L.canvas, 0, 0); BL.filter = 'none'; g.globalAlpha = bloom * a; g.drawImage(BL.canvas, 0, 0, 1280, 720); }
    g.restore(); DK.clearRect(0, 0, 320, 180); L.clearRect(0, 0, 320, 180);
  }
  const ECOL = { fire: ['#ff3a10', '#ff9a1a', '#ffe066', '#ffffff'], tide: ['#1a7ad0', '#5ad0ff', '#e8ffff', '#ffffff'], leaf: ['#1a6a1a', '#5ae03a', '#d8ff7a', '#ffffff'], storm: ['#8a8aff', '#ffe23a', '#fff8c8', '#ffffff'], stone: ['#7a4a1a', '#e0903a', '#ffd8a0', '#ffffff'], frost: ['#3a8ad0', '#a8f0ff', '#e8ffff', '#ffffff'], shadow: ['#5a1a8a', '#b05aff', '#ff7ae0', '#ffffff'], light: ['#c8a030', '#ffe066', '#fff6c8', '#ffffff'] };
  function drawFx(L, f) {
    const p = Math.min(1, Math.max(0, (f.t - (f.delay || 0)) / f.d)); if (f.t < (f.delay || 0)) return; const Rr = mulberry(f.seed), x = f.x / 4, y = f.y / 4, col = ECOL[f.el] || ECOL.light;
    if (f.k === 'orb') { const xx = lp(x, f.x1 / 4, p), yy = lp(y, f.y1 / 4, p) - Math.sin(p * Math.PI) * 6; for (let i = 0; i < 6; i++) CIR(L, lp(xx, x, i * .06), lp(yy, y, i * .06), 3 - i * .4, col[i < 2 ? 2 : 1]); CIR(L, xx, yy, 1.4, '#ffffff'); return; }
    if (f.k === 'hit') { const r = 4 + p * 8; if (p < .7) { starShape(L, x, y, r * (1 - p * .6), r * .4, 6, col[1], f.seed, Rr); starShape(L, x, y, r * .55 * (1 - p), r * .25, 6, '#ffffff', f.seed); } ring(L, x, y, 3 + p * 12, 1, col[1], .6); debris(L, Rr, x, y, 8, [col[1], col[2]], p * 16, 4); return; }
    // the signature hits: f.x, f.y is the target's feet
    const ty = y - 18 * (f.s || 3) / 3, e = f.el;
    if (e === 'fire') { if (p < .3) fireball(L, Rr, f.x0 / 4, f.y0 / 4, lp(f.x0 / 4, x, p / .3), lp(f.y0 / 4, ty, p / .3)); else { const q = (p - .3) / .7; if (q < .75) explode(L, Rr, x, ty, 6 + q * 14, col, { smoke: '#3a1a14' }); else smoke(DK, Rr, x, ty - 4, 7, 10, '#2a1410'); } }
    else if (e === 'storm') { if (p < .6 && Math.floor(f.t * 30) % 3) bolt(L, Rr, x + (Rr() - .5) * 10, 0, x, ty, col[1], 3, 3.4); if (p > .15 && p < .8) explode(L, Rr, x, ty, 5 + p * 6, col); }
    else if (e === 'tide') { const h = 52 * Math.sin(Math.min(1, p * 1.2) * Math.PI); if (h > 2) geyser(L, Rr, x, y, h); }
    else if (e === 'leaf') { if (p < .85) { L.save(); L.translate(x, y); L.scale(1, Math.min(1, p * 4)); L.translate(-x, -y); vines(L, Rr, x, y, 1); L.restore(); } }
    else if (e === 'stone') { if (p < .3) { const yy = lp(-20, y - 20, p / .3); fp(L, [[x - 12, yy], [x - 14, yy - 14], [x - 4, yy - 24], [x + 10, yy - 22], [x + 15, yy - 10], [x + 10, yy + 2]], '#6a5040'); } else if (p < .9) boulder(L, Rr, x, y); }
    else if (e === 'frost') { const h = 42 * Math.min(1, p * 4) * (p > .75 ? (1 - p) * 4 : 1); if (h > 2) iceSpikes(L, Rr, x, y, 7, h); }
    else if (e === 'shadow') { if (p < .7) { smoke(DK, Rr, x, ty, 10, 14, '#22082e'); rend(L, x, ty, Math.min(1, p * 4), col[1], col[2]); starShape(L, x, ty, 8, 3, 5, col[2], .2); } }
    else if (e === 'light') { const w = 10 * Math.sin(Math.min(1, p * 1.1) * Math.PI); if (w > .8) pillar(L, Rr, Math.round(x), y, w); }
  }
  function drawUnit(g, u) {
    if (!u.alive) return; let ox = 0, oy = 0; if (u.act && u.act.tgt) { const k = u.act.t / u.act.d, a = k < .4 ? k / .4 : 1 - (k - .4) / .6; ox = (u.act.tgt.x - u.x) * .32 * a; oy = (u.act.tgt.y - u.y) * .2 * a; }
    const bob = Math.round(Math.sin(t * 3 + u.i * 2) * 1.5) * 2, x = u.x + ox, y = u.y + oy;
    if (u.flash > 0) drawCritter(g, u.c, x, y, u.s, { flip: !!u.side, solid: '#ffffff' }); else { g.save(); g.translate(0, bob); drawCritter(g, u.c, x, y - bob, u.s, { flip: !!u.side, auraA: u.boss ? .5 : .25 }); g.restore(); }
    // health bar
    const bw = u.boss ? 200 : 128, by = y - 52 * u.s; notch(g, x - bw / 2, by - 4, bw, 24, 3, INK); g.fillStyle = '#2a2040'; g.fillRect(x - bw / 2 + 4, by, bw - 8, 16);
    g.fillStyle = '#ffffff'; g.fillRect(x - bw / 2 + 4, by, Math.round((bw - 8) * u.show / u.max / 4) * 4, 16); g.fillStyle = u.side ? '#ff5a7a' : '#5ae07a'; g.fillRect(x - bw / 2 + 4, by, Math.round((bw - 8) * u.hp / u.max / 4) * 4, 16);
    ico(g, ELEM[u.c.el].k, x - bw / 2 - 16, by + 8, 1.5); if (u.boss) tx(g, 'BOSS', x, by - 18, HF(12), '#ff9aaa', 'center', 3);
    if (u.side) { g.fillStyle = INK; g.fillRect(x - bw / 2 + 4, by + 18, bw - 8, 6); g.fillStyle = '#ff9ae8'; g.fillRect(x - bw / 2 + 4, by + 18, (bw - 8) * u.sp, 6); }
  }
  function drawBattle(g) {
    if (!B) return; g.save(); const sh = B.cut ? 0 : 0; arena(g);
    box(g, 520, 16, 240, 56, { edge: B.daily ? '#ff5a7a' : '#7affea', fill: '#1a1228' }); tx(g, B.daily ? 'DAILY BOSS' : (B.f % 10 === 0 ? 'BOSS ' : 'FLOOR ') + B.f, 640, 45, HF(17), '#ffffff', 'center', 3);
    const all = [...B.team, ...B.foes].sort((a, b) => a.y - b.y); all.forEach(u => drawUnit(g, u));
    for (const b of B.bits) { g.globalAlpha = Math.min(1, (b.m - b.l) * 3); g.fillStyle = b.c; g.fillRect(Math.round(b.x / 4) * 4, Math.round(b.y / 4) * 4, b.s, b.s); } g.globalAlpha = 1;
    if (B.fx.length) { for (const f of B.fx) drawFx(LFX, f); fxComposite(g, LFX); }
    for (const p of B.pops) { const k = p.t, y = p.y - k * 60 + (k < .15 ? (1 - k / .15) * 20 : 0), a = Math.min(1, (1.1 - k) * 3); g.globalAlpha = a; if (p.stamp) stamp(g, p.s, p.x, y, -.08, HF(p.sz * .7), '#ffffff', '#ffffff', '#7a1aa0'); else dmg(g, p.s, p.x, y, p.sz, p.c, 0); g.globalAlpha = 1; }
    if (B.combo >= 3) dmg(g, 'x' + B.combo + ' COMBO', 1110, 104, 18, '#ffb43a', -.04);
    // your cards: they glow when a special is ready; tap one to fire it
    B.team.forEach((u, i) => { const x = 450 + i * 130, y = 604, ready = u.alive && u.sp >= 1; notch(g, x - 4, y - 4, 120, 108, 8, INK); notch(g, x, y, 112, 100, 4, ready ? (Math.floor(t * 8) % 2 ? '#ffffff' : ELEM[u.c.el].c) : u.alive ? '#4a4060' : '#2a2030'); g.fillStyle = '#140e22'; g.fillRect(x + 6, y + 6, 100, 66);
      g.imageSmoothingEnabled = false; g.globalAlpha = u.alive ? 1 : .3; g.drawImage(critterSprite(u.c), x + 16, y + 2, 80, 80); g.globalAlpha = 1;
      g.fillStyle = INK; g.fillRect(x + 6, y + 76, 100, 16); g.fillStyle = ready ? '#ffffff' : ELEM[u.c.el].c; g.fillRect(x + 8, y + 78, 96 * u.sp, 12); if (ready) tx(g, 'TAP!', x + 56, y - 18, HF(12), '#ffffff', 'center', 3);
      if (!B.over) hot(x - 4, y - 30, 120, 140, () => special(u)); });
    button(g, 1130, 640, 120, 56, 'x' + B.spd, '#3a8aff', () => { B.spd = B.spd === 1 ? 2 : 1; }); button(g, 30, 640, 140, 56, 'AUTO', B.auto ? '#4ac05a' : '#4a4060', () => { B.auto = !B.auto; });
    if (B.intro > 0) { const a = Math.min(1, B.intro * 2); g.globalAlpha = a; stamp(g, B.daily ? 'DAILY BOSS!' : B.f % 10 === 0 ? 'BOSS FIGHT!' : 'FIGHT!', 640, 330, -.05, HF(30), '#ffffff', '#ffffff', B.f % 10 === 0 || B.daily ? '#c8304a' : '#3a6aff'); g.globalAlpha = 1; }
    if (B.cut) drawCut(g, B.cut);
    if (B.over) drawOver(g);
    g.restore();
  }
  // the special-move cut-in
  function drawCut(g, cu) {
    const u = cu.u, k = cu.t / cu.d, ek = ELEM[u.c.el].k, col = ECOL[ek], foe = u.side === 1, slide = k < .15 ? (1 - k / .15) : k > .85 ? -(k - .85) / .15 : 0;
    g.fillStyle = 'rgba(6,4,20,.55)'; g.fillRect(0, 0, 1280, 720);
    g.save(); g.translate(slide * 1300 * (foe ? -1 : 1), 0); const band = foe ? [[0, 230], [1280, 330], [1280, 520], [0, 420]] : [[0, 290], [1280, 170], [1280, 430], [0, 550]];
    g.save(); g.beginPath(); band.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.clip();
    const bg = g.createLinearGradient(0, 200, 0, 560); bg.addColorStop(0, shade(col[0], -.3)); bg.addColorStop(.5, shade(col[0], -.75)); bg.addColorStop(1, shade(col[0], -.3)); g.fillStyle = bg; g.fillRect(0, 150, 1280, 420);
    const Rr = mulberry(Math.floor(t * 20)); for (let i = 0; i < 50; i++) { const x = Rr() * 1400 - 60, y = 170 + Rr() * 380, len = 80 + Rr() * 260; g.fillStyle = i % 4 ? 'rgba(255,255,255,.16)' : col[1]; g.save(); g.translate(x, y); g.rotate(foe ? .078 : -.093); g.fillRect(0, 0, len, i % 5 ? 3 : 6); g.restore(); }
    const px = foe ? 1000 : 280; g.globalAlpha = .45; drawCritter(g, u.c, px + 24, 730, 12.5, { solid: col[1], aura: false, eyeGlow: false, flip: foe }); g.globalAlpha = 1; drawCritter(g, u.c, px, 726, 12, { aura: false, flip: foe });
    g.restore();
    const e1 = foe ? [[0, 222], [1280, 322], [1280, 332], [0, 232]] : [[0, 282], [1280, 162], [1280, 172], [0, 292]], e2 = foe ? [[0, 418], [1280, 518], [1280, 528], [0, 428]] : [[0, 548], [1280, 428], [1280, 438], [0, 558]];
    fp(g, e1, col[1]); fp(g, e2, col[1]);
    g.save(); g.translate(foe ? 400 : 890, foe ? 370 : 340); g.rotate(foe ? .078 : -.093); tx(g, foe ? 'ENEMY SPECIAL' : 'SPECIAL MOVE', 0, -66, HF(13), col[1], 'center', 3);
    const words = cu.name.split(' '); if (words.length > 1 && cu.name.length > 10) { tx(g, words[0], 0, -6, HF(44), '#ffffff', 'center', 6); tx(g, words.slice(1).join(' '), 0, 56, HF(44), col[1], 'center', 6); } else tx(g, cu.name, 0, 20, HF(46), '#ffffff', 'center', 6);
    g.restore(); g.restore();
    g.fillStyle = '#000'; g.fillRect(0, 0, 1280, 50); g.fillRect(0, 670, 1280, 50);
  }
  function drawOver(g) {
    const o = B.over, a = Math.min(1, o.t * 3); g.globalAlpha = a; g.fillStyle = 'rgba(4,2,10,.72)'; g.fillRect(0, 0, 1280, 720); g.globalAlpha = 1; if (o.t < .3) return;
    if (o.win) { rays(g, 640, 250, '#ffd23f', 16, 700, t * .2, .12); stamp(g, B.daily ? 'BOSS DOWN!' : 'VICTORY!', 640, 150, -.04, HF(40), '#ffe066', GOLD, '#7a3a08');
      const rows = []; if (o.coins) rows.push(['coin', '+' + fmtOdds(o.coins) + ' COINS', '#ffe066']); if (o.shards) rows.push(['shard', '+' + o.shards + ' SHARDS', '#ffb4f0']); if (o.pot) rows.push(['clover', 'LUCK x' + o.pot[0] + ' BREW!', '#7affea']); if (o.egg) rows.push(['egg', 'EPIC+ EGG!', '#d8a0ff']); rows.push(['up', '+' + o.xp + ' XP', '#5ae07a']);
      rows.forEach(([ic, s, c], i) => { box(g, 440, 230 + i * 62, 400, 52, { edge: c, fill: '#160e24', sh: false }); ico(g, ic, 480, 256 + i * 62, 2); tx(g, s, 660, 257 + i * 62, HF(15), c, 'center', 2); });
      if (o.ups.length) tx(g, 'LEVEL UP: ' + o.ups.join(', '), 640, 250 + rows.length * 62, BF(22), '#9affb0', 'center', 2);
      if (o.t > .8) { if (o.egg) button(g, 440, 600, 400, 76, 'OPEN THE EGG!', '#b05aff', () => { B = null; hatch(1, 1, 3); }); else { button(g, 300, 600, 330, 76, B.daily ? 'TOWER' : 'NEXT FLOOR', '#ff5aa8', () => B.daily ? (B = null, go('tower')) : startBattle(S.floor), { font: HF(17) }); button(g, 650, 600, 330, 76, 'TOWN', '#5a4a8a', () => { B = null; go('town'); }, { font: HF(17) }); } } }
    else { stamp(g, 'DEFEATED', 640, 200, .03, HF(40), '#ffffff', '#ff5a7a', '#3a0a1a'); tx(g, 'Hatch, breed and level up stronger critters!', 640, 300, BF(28), '#ffd0d8', 'center', 3); tx(g, '+' + o.xp + ' XP' + (o.ups.length ? '   LEVEL UP: ' + o.ups.join(', ') : ''), 640, 350, HF(14), '#9affb0', 'center', 2);
      if (o.t > .8) { button(g, 300, 420, 330, 76, 'RETRY', '#ff5aa8', () => startBattle(B.f, B.daily), { font: HF(17) }); button(g, 650, 420, 330, 76, 'HATCH', '#5ae07a', () => { B = null; go('hatch'); }, { font: HF(17) }); } }
  }

  /* ---------- the market ---------- */
  function drawMarket(g) {
    room(g, '#0e2a2a', '#061212'); topBar(g, 'MARKET');
    tx(g, 'LUCK BREWS', 640, 120, HF(22), '#7affea', 'center', 4); tx(g, 'Luck makes rare parts more likely. It lasts a number of hatches.', 640, 160, BF(24), '#c8fff4', 'center', 2, false);
    POTS.forEach((p, i) => { const x = 90 + i * 380, y = 200, c = ['#5ae07a', '#3ab8ff', '#b05aff'][i]; box(g, x, y, 340, 420, { edge: c, fill: '#0e1c1e' });
      const bob = Math.sin(t * 2 + i) * 6; ell(g, x + 170, y + 150 + bob, 60, 64, INK); ell(g, x + 170, y + 150 + bob, 54, 58, shade(c, -.2)); ell(g, x + 152, y + 128 + bob, 14, 18, 'rgba(255,255,255,.5)'); g.fillStyle = INK; g.fillRect(x + 150, y + 70 + bob, 40, 34); g.fillStyle = '#c8a070'; g.fillRect(x + 154, y + 72 + bob, 32, 26);
      tx(g, 'x' + p.m, x + 170, y + 156 + bob, HF(26), '#ffffff', 'center', 4);
      tx(g, p.n, x + 170, y + 256, HF(16), c, 'center', 3); tx(g, 'LUCK x' + p.m + ' for ' + p.hatches + ' hatches', x + 170, y + 292, BF(22), '#ffffff', 'center', 0, false);
      button(g, x + 40, y + 330, 260, 66, '', c, () => buyPot(p)); ico(g, p.coins ? 'coin' : 'shard', x + 110, y + 364, 2.4); tx(g, String(p.coins || p.shards), x + 200, y + 366, HF(18), '#ffffff', 'center', 3); });
  }

  /* ---------- the critterdex ---------- */
  function drawDex(g) {
    room(g, '#101a3a', '#060a18'); topBar(g, 'CRITTERDEX');
    const seen = Object.keys(S.seen).length; tx(g, seen + ' / 96 FOUND', 640, 104, HF(16), '#7ab8ff', 'center', 3); tx(g, 'Find a body in all 8 elements for +5 shards', 640, 136, BF(22), '#a8c8ff', 'center', 0, false);
    ELEM.forEach((e, j) => ico(g, e.k, 236 + j * 120, 172, 2));
    BODY.forEach((b, i) => { const y = 196 + i * 42; tx(g, b.n, 170, y + 20, BF(19), S.dexDone[i] ? '#ffe066' : '#c8d0f0', 'right', 0, false);
      ELEM.forEach((e, j) => { const x = 236 + j * 120, on = S.seen[i + '-' + j]; notch(g, x - 50, y + 2, 100, 36, 4, on ? shade(e.c, -.55) : '#141a2a'); if (on) { const c = DEXC[i + '-' + j] || (DEXC[i + '-' + j] = gen(i * 97 + j * 13 + 3, { body: i, el: j, mut: 0 })); g.save(); g.beginPath(); g.rect(x - 50, y + 2, 100, 36); g.clip(); drawCritter(g, c, x, y + 52, .9, { aura: false, eyeGlow: false }); g.restore(); } else tx(g, '?', x, y + 21, HF(12), '#2a3a5a', 'center', 0, false); }); });
  }
  const DEXC = {};
