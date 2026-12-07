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
    if (c.lv > 1) tx(g, 'L' + c.lv, x + 12, y + 18, HF(9), '#ffe066', 'left', 2, false); if (c.gen) tx(g, 'G' + c.gen, x + 12, y + 36, HF(8), '#ff9ac8', 'left', 2, false); ico(g, ELEM[c.el].k, x + w - 16, y + 18, 1.2);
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
  // the main menu: the town at dusk, alive (clouds drifting, fireflies, the fountain sparkling, your team wandering), a pin
  // over every building, and a dock along the bottom with every place, what is waiting there, and a badge when it wants you
  const DOCK = [['tower', 'TOWER', 'tower', '#7affea'], ['hatch', 'HATCH', 'hatch', '#ff7a8a'], ['breed', 'BREEDING', 'den', '#ff7ac8'], ['nest', 'NEST', 'nest', '#5ae07a'],
    ['appraise', 'APPRAISER', 'tent', '#ffd23f'], ['market', 'MARKET', 'market', '#2ac0b0'], ['dex', 'CRITTERDEX', 'dex', '#3ab8ff']];
  const BSPR = {};
  function placeInfo(k) {
    if (k === 'tower') return { s: 'FLOOR ' + S.floor + (twistOf(S.floor) ? ' · ' + twistOf(S.floor).n : ''), badge: S.daily !== today() && S.best >= 1 ? 'BOSS!' : S.floor % 5 === 0 ? 'PERK' : '' };
    if (k === 'hatch') return { s: luckyLeft() > 0 ? 'LUCKY HOUR!' : 'LUCK x' + fmtOdds(luckNow()), badge: freeLeft() > 0 ? 'FREE x' + S.free : '' };
    if (k === 'breed') return { s: Object.keys(S.recipes || {}).length + '/' + (RECIPES.length + 1) + ' RECIPES', badge: S.crits.length >= 2 && S.coins >= BREED ? '' : '' };
    if (k === 'nest') return { s: S.crits.length + ' CRITTERS', badge: S.team.filter(Boolean).length < 3 && S.crits.length >= 3 ? 'TEAM!' : '' };
    if (k === 'appraise') return { s: S.apFree > 0 ? S.apFree + ' FREE' : '25 COINS', badge: S.apFree > 0 ? 'FREE' : '' };
    if (k === 'market') return { s: S.pot && S.pot.n > 0 ? 'LUCK x' + S.pot.m + ' ON' : '5 BREWS', badge: '' };
    if (k === 'dex') return { s: Object.keys(S.seen).length + ' / 96 FOUND', badge: '' };
    return { s: '', badge: '' };
  }
  function drawTown(g) {
    if (!TOWN) TOWN = townArt(); blit(g, TOWN, 0, 0, 4);
    // clouds drifting across the dusk sky
    g.save(); g.globalAlpha = .22; g.fillStyle = '#ffd8f0'; for (let i = 0; i < 5; i++) { const x = ((t * (8 + i * 3) + i * 300) % 1600) - 160, y = 60 + i * 34; for (const [dx, dy, w, h] of [[0, 0, 120, 20], [24, -12, 72, 16], [60, 6, 96, 16]]) g.fillRect(Math.round((x + dx) / 4) * 4, y + dy, w, h); } g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; for (const [a, b, r] of [[132, 114, 60], [188, 114, 60], [96, 136, 60], [230, 136, 60]]) { const fl = .85 + .15 * Math.sin(t * 9 + a), rg = g.createRadialGradient(a * 4, b * 4, 0, a * 4, b * 4, r * fl); rg.addColorStop(0, 'rgba(255,190,90,.38)'); rg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = rg; g.fillRect(a * 4 - r, b * 4 - r, r * 2, r * 2); }
      // fireflies, and the fountain's sparkle
      for (let i = 0; i < 18; i++) { const x = 640 + Math.sin(t * .3 + i * 2.1) * 560 * ((i % 5) / 5 + .2), y = 470 + Math.cos(t * .4 + i * 1.3) * 90, a = .5 + .5 * Math.sin(t * 3 + i); g.fillStyle = `rgba(255,240,140,${.55 * a})`; g.fillRect(Math.round(x / 4) * 4, Math.round(y / 4) * 4, 4, 4); }
      for (let i = 0; i < 6; i++) { const k = (t * .9 + i / 6) % 1; g.fillStyle = `rgba(180,240,255,${.8 * (1 - k)})`; g.fillRect(640 + Math.sin(i * 2.4) * 18 * k - 2, 556 - Math.sin(k * Math.PI) * 26, 4, 4); }
    g.restore();
    // your team wanders the plaza
    S.team.map(id => crit(rec(id))).filter(Boolean).forEach((c, i) => { const ph = t * .35 + i * 2.1, x = 640 + Math.sin(ph) * (110 + i * 40), y = 560 + i * 16 + Math.cos(ph * 1.3) * 8; drawCritter(g, c, x, y, 1.8, { flip: Math.cos(ph) < 0, auraA: .2 }); });
    // a pin over each building (tap the building or its pin)
    for (const [k, n, x, y, w, h, c, ic, sx, sy] of PLACES) { hot(x, y, w, h, () => go(k)); const I = placeInfo(k), bob = Math.round(Math.sin(t * 3 + sx) * 2) * 2, py = Math.min(sy - 40, 560);
      g.font = HF(10); const sw = g.measureText(n).width + 28; box(g, sx - sw / 2, py - 16 + bob, sw, 30, { edge: c, fill: 'rgba(20,12,36,.92)', sh: false }); tx(g, n, sx, py + bob, HF(10), '#ffffff', 'center', 0, false);
      fp(g, [[sx - 7, py + 14 + bob], [sx + 7, py + 14 + bob], [sx, py + 22 + bob]], c); hot(sx - sw / 2, py - 16, sw, 30, () => go(k));
      if (I.badge) { const bw = g.measureText(I.badge).width + 20, b2 = Math.round(Math.sin(t * 6) * 2) * 2; box(g, sx + sw / 2 - 14, py - 34 + b2, bw, 26, { edge: '#ffffff', fill: '#ff3a6a', sh: false }); tx(g, I.badge, sx + sw / 2 - 14 + bw / 2, py - 20 + b2, HF(8), '#ffffff', 'center', 0, false); } }
    // the dock
    g.fillStyle = 'rgba(10,6,20,.78)'; g.fillRect(0, 606, 1280, 114); g.fillStyle = '#ff7ac8'; g.fillRect(0, 606, 1280, 4);
    const fit = (str, f0, mw, mk) => { let z = f0; g.font = mk(z); while (z > 9 && g.measureText(str).width > mw) g.font = mk(--z); return z; };
    DOCK.forEach(([k, n, b, c], i) => { const w = 170, x = 10 + i * 174, y = 618, I = placeInfo(k), lift = Math.sin(t * 2 + i) * 1.5;
      box(g, x, y + lift, w, 92, { edge: c, fill: '#1a1228', sh: false }); const sp = BSPR[b] || (BSPR[b] = BLD[b]()), sc = Math.min(52 / sp.height, 60 / sp.width) * 1.0;
      g.imageSmoothingEnabled = false; g.drawImage(sp, x + 10, y + lift + 80 - sp.height * sc, sp.width * sc, sp.height * sc);
      const cx2 = x + 66 + (w - 70) / 2, mw = w - 76; tx(g, n, cx2, y + 30 + lift, HF(fit(n, 11, mw, HF)), c, 'center', 2, false); const parts = I.s.split(' · '); parts.forEach((q, j) => tx(g, q, cx2, y + (parts.length > 1 ? 54 + j * 20 : 62) + lift, BF(fit(q, 18, mw, BF)), j ? '#c8a8ff' : '#e8e0ff', 'center', 0, false));
      if (I.badge) { g.font = HF(8); const bw = g.measureText(I.badge).width + 16; box(g, x + w - bw + 6, y - 12 + lift, bw, 24, { edge: '#ffffff', fill: '#ff3a6a', sh: false }); tx(g, I.badge, x + w - bw / 2 + 6, y + lift, HF(8), '#ffffff', 'center', 0, false); }
      hot(x, y, w, 92, () => go(k)); });
    topBar(g);
  }

  /* ---------- the hatch machine ---------- */
  const SYMI = { egg: 'egg', coin: 'coin', clover: 'clover', shard: 'shard', star: 'star', crown: 'crown', wild: 'wild' };
  const RAINBOW = ['#ff3a3a', '#ffb43a', '#ffe23a', '#5ae07a', '#3ab8ff', '#b05aff'];
  // one symbol tile on a reel: a coloured plate, a big icon, its name; o.blur stretches it while the reel flies
  function reelTile(g, i, cx, cy, o = {}) {
    const s = SYM[i], w = 126, h = 90; g.save(); g.globalAlpha = o.a == null ? 1 : o.a;
    if (o.blur) { g.translate(cx, cy); g.scale(1, 1 + o.blur); g.translate(-cx, -cy); }
    notch(g, cx - w / 2 - 3, cy - h / 2 - 3, w + 6, h + 6, 6, INK); notch(g, cx - w / 2, cy - h / 2, w, h, 4, s.k === 'wild' ? RAINBOW[Math.floor(t * 8 + cx) % 6] : s.c);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(cx - w / 2 + 4, cy - h / 2 + 4, w - 8, 6); g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(cx - w / 2 + 4, cy + h / 2 - 12, w - 8, 8);
    if (o.glow) { g.strokeStyle = Math.floor(t * 10) % 2 ? '#ffffff' : GOLD; g.lineWidth = 6; g.strokeRect(cx - w / 2 - 6, cy - h / 2 - 6, w + 12, h + 12); }
    ico(g, SYMI[s.k], cx, cy - 10 + (o.glow ? Math.round(Math.sin(t * 12) * 2) * 2 : 0), 4); tx(g, s.n, cx, cy + 31, HF(10), INK, 'center', 0, false);
    g.restore();
  }
  function bulbs(g, x0, y0, x1, y1, n, phase, cols) { for (let i = 0; i < n; i++) { const f = i / (n - 1), x = lp(x0, x1, f), y = lp(y0, y1, f), on = (i + phase) % 3 === 0; ell(g, x, y, 7, 7, INK); ell(g, x, y, 5, 5, on ? cols[i % cols.length] : shade(cols[i % cols.length], -.65)); if (on) ell(g, x - 1.5, y - 1.5, 1.6, 1.6, '#ffffff'); } }
  function drawHatch(g) {
    const W = HS.win, big = W && W.t < 3 ? W.big : 0, gold = HS.spin || HS.hatchIn > 0 ? HS.gold : goldenNext(), L = luckNow();
    // the room: dark velvet, light beams, the machine spotlit
    const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, big >= 2 ? '#3a0a3a' : '#20082e'); bg.addColorStop(1, '#0a0410'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(255,120,220,.05)' : 'rgba(120,220,255,.05)'; g.beginPath(); g.moveTo(640 + Math.sin(t * .4 + i) * 60, -20); g.lineTo(i * 160 - 40, 720); g.lineTo(i * 160 + 50, 720); g.fill(); }
    if (big) { (big >= 3 ? RAINBOW : [GOLD, '#ffffff']).forEach((c, i) => rays(g, 640, 300, c, 10, 1000, t * .6 + i * .5, .1)); }
    const sp = g.createRadialGradient(640, 330, 40, 640, 330, 420); sp.addColorStop(0, 'rgba(255,220,240,.16)'); sp.addColorStop(1, 'rgba(255,220,240,0)'); g.fillStyle = sp; g.fillRect(200, 0, 880, 720);
    // the dome on top, with the egg glowing your luck
    const lc = L >= 100 ? RAINBOW[Math.floor(t * 6) % 6] : L >= 25 ? GOLD : L >= 5 ? '#7affea' : L >= 2 ? '#5ae07a' : '#ffffff';
    const dg = g.createRadialGradient(640, 120, 5, 640, 120, 120); dg.addColorStop(0, lc + 'cc'); dg.addColorStop(1, lc + '00'); g.fillStyle = dg; g.fillRect(500, 0, 280, 240);
    ell(g, 640, 118, 74, 70, INK); ell(g, 640, 118, 68, 64, 'rgba(160,230,255,.22)');
    egg(g, 640, 172, 3.2, 0, '#fff', HS.spin ? Math.sin(t * 50) * 3 : 0);
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(612, 92, 12, 26, -.5, 0, TAU); g.fill();
    // the cabinet: chrome rim, candy body, gold trim, columns of lights
    const ch = g.createLinearGradient(318, 0, 962, 0); ch.addColorStop(0, '#7a7a9a'); ch.addColorStop(.15, '#f0f0ff'); ch.addColorStop(.5, '#9a9ab8'); ch.addColorStop(.85, '#f0f0ff'); ch.addColorStop(1, '#6a6a8a');
    notch(g, 310, 176, 660, 432, 16, INK); notch(g, 316, 182, 648, 420, 12, ch);
    const bd = g.createLinearGradient(0, 190, 0, 600); bd.addColorStop(0, gold ? '#e8a020' : '#e8305a'); bd.addColorStop(1, gold ? '#7a4a08' : '#6a0a2a'); notch(g, 330, 196, 620, 392, 10, bd);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(340, 200, 600, 26);
    const ph = big ? Math.floor(t * 24) : HS.spin ? Math.floor(t * 14) : Math.floor(t * 4), bc = big >= 3 ? RAINBOW : gold ? [GOLD, '#ffffff'] : [GOLD, '#7affea', '#ff9ae8'];
    bulbs(g, 344, 240, 344, 580, 10, ph, bc); bulbs(g, 936, 240, 936, 580, 10, ph + 1, bc);
    // the marquee
    box(g, 420, 186, 440, 56, { edge: GOLD, fill: gold ? '#7a4a08' : '#3a0a1a', sh: false }); bulbs(g, 432, 182, 848, 182, 15, ph, bc);
    tx(g, gold ? 'GOLDEN SPIN!' : 'HATCH-O-MATIC', 640, 216, HF(gold ? 22 : 24), gold ? (Math.floor(t * 6) % 2 ? GOLD : '#ffffff') : '#ffffff', 'center', 4);
    // the reels
    notch(g, 362, 254, 556, 222, 8, INK); const rg = g.createLinearGradient(0, 258, 0, 470); rg.addColorStop(0, '#2a1a2a'); rg.addColorStop(.5, '#fff8ec'); rg.addColorStop(1, '#2a1a2a');
    const n = SYM.length, landed = !HS.spin && HS.res, winSym = W && W.triple;
    HS.reels.forEach((r, i) => { const cx = 460 + i * 180, x0 = cx - 82; g.fillStyle = gold ? '#fff0c8' : '#fbf4ea'; g.fillRect(x0, 260, 164, 210); g.save(); g.beginPath(); g.rect(x0, 260, 164, 210); g.clip();
      const base = Math.floor(r.pos), fr = r.pos - base, fast = !r.stop && r.v > 8;
      for (let k = -1; k <= 2; k++) { const idx = ((base + k) % n + n) % n, yy = 365 + (k - fr) * 104, center = Math.abs(yy - 365) < 8 && !HS.spin;
        reelTile(g, idx, cx, yy, { a: Math.abs(yy - 365) < 52 ? 1 : .55, blur: fast ? .35 : 0, glow: center && landed && W && (W.lines.length && (winSym ? true : ['clover', 'crown', 'coin', 'shard', 'wild'].includes(SYM[idx].k))) }); }
      if (fast) { g.fillStyle = 'rgba(255,255,255,.35)'; for (let y = 260; y < 470; y += 10) g.fillRect(x0, y + (t * 900 % 10), 164, 3); }
      const sh = g.createLinearGradient(0, 260, 0, 470); sh.addColorStop(0, 'rgba(10,0,10,.75)'); sh.addColorStop(.26, 'rgba(0,0,0,0)'); sh.addColorStop(.74, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(10,0,10,.75)'); g.fillStyle = sh; g.fillRect(x0, 260, 164, 210);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x0 + 10, 262, 18, 206); g.restore(); if (i < 2) { g.fillStyle = INK; g.fillRect(x0 + 164, 260, 16, 210); } });
    // the near miss: the last reel throbs
    if (HS.spin && HS.near && HS.reels[1].land && !HS.reels[2].land) { const pulse = .5 + Math.sin(t * 16) * .5; g.strokeStyle = `rgba(255,90,170,${.5 + pulse * .5})`; g.lineWidth = 8; g.strokeRect(730, 252, 180, 226); tx(g, '!!', 944, 300 + pulse * 4, HF(26), '#ff7ae0', 'center', 4); }
    g.fillStyle = W && W.lines.length && !HS.spin ? (Math.floor(t * 8) % 2 ? '#ffffff' : GOLD) : 'rgba(255,210,63,.45)'; g.fillRect(366, 363, 548, 4); fp(g, [[352, 352], [372, 365], [352, 378]], GOLD); fp(g, [[928, 352], [908, 365], [928, 378]], GOLD);
    // the message window
    notch(g, 378, 488, 524, 64, 6, INK); notch(g, 382, 492, 516, 56, 4, '#14060e');
    if (HS.spin) tx(g, HS.near && HS.reels[1].land ? 'COME ON...!' : 'SPINNING...', 640, 521, HF(17), '#ffe066', 'center', 3);
    else if (W && W.lines.length) { const s2 = W.lines.join('  '); tx(g, s2, 640, 521, HF(s2.length > 36 ? 10 : s2.length > 26 ? 12 : 15), big >= 2 ? RAINBOW[Math.floor(t * 8) % 6] : '#7affea', 'center', 3); }
    else if (W) tx(g, 'NO MATCH... THE EGG HATCHES!', 640, 521, HF(12), '#c8b0c8', 'center', 2);
    else tx(g, 'WILD = ANY   3 CROWNS = LEGENDARY!', 640, 521, HF(11), '#ffd0ec', 'center', 2, false);
    // the coin tray
    notch(g, 450, 566, 380, 46, 6, INK); const tg = g.createLinearGradient(0, 570, 0, 612); tg.addColorStop(0, '#1a0a14'); tg.addColorStop(1, '#5a4a5a'); notch(g, 454, 570, 372, 38, 4, tg);
    // the lever: pulled down, then springing back
    const lk = HS.spin ? (HS.lever < .15 ? HS.lever / .15 : Math.max(0, 1 - (HS.lever - .15) / .3)) : 0, ky = 250 + lk * 150;
    notch(g, 968, 380, 40, 60, 6, INK); g.fillStyle = '#9a9ab8'; g.fillRect(972, 384, 32, 52); g.fillStyle = INK; g.fillRect(982, ky, 14, 410 - ky); g.fillStyle = '#e8ecf4'; g.fillRect(984, ky, 6, 410 - ky);
    ell(g, 989, ky - 6, 30, 30, INK); ell(g, 989, ky - 6, 25, 25, '#ff3a6a'); ell(g, 981, ky - 14, 8, 8, '#ffd0dc'); hot(950, 200, 80, 260, () => pull());
    // left: what pays (or the odds)
    box(g, 16, 86, 286, 470, { edge: '#7a5ac0', fill: '#160e26' });
    const tab = HS.tab || 'pays'; [['pays', 'PAYS'], ['odds', 'ODDS']].forEach(([k, n2], i) => { const x = 28 + i * 136; notch(g, x, 98, 128, 38, 4, tab === k ? '#7a5ac0' : '#2a2040'); tx(g, n2, x + 64, 118, HF(12), tab === k ? '#ffffff' : '#8a80a0', 'center', 0, false); hot(x, 98, 128, 38, () => { HS.tab = k; }); });
    if (tab === 'pays') [['wild', 'LUCK x500', RAINBOW[Math.floor(t * 6) % 6]], ['star', 'LUCK x100', GOLD], ['crown', 'LEGENDARY+', '#ffb43a'], ['clover', 'LUCK x25', '#5ae07a'], ['coin', (600 * BETS[bet]) + ' COINS', '#ffe066'], ['shard', '6 SHARDS', '#ff9ae8'], ['egg', 'TWIN EGGS', '#fff2dc']].forEach(([k, s2, c], i) => {
      const y = 166 + i * 50; for (let j = 0; j < 3; j++) ico(g, SYMI[k], 44 + j * 30, y, 1.6); tx(g, s2, 288, y + 1, HF(10), c, 'right', 0, false); });
    if (tab === 'pays') { tx(g, 'ONE CLOVER: LUCK x2', 160, 524, HF(8), '#9affb0', 'center', 0, false); tx(g, 'ONE CROWN: RARE+ EGG', 160, 542, HF(8), '#ffd8a0', 'center', 0, false); }
    else TC.forEach((p, i) => { const T = TIERS[i], y = 152 + i * 44, f = tierFill(g, T, 40, 140); g.fillStyle = f; g.fillRect(36, y, 12, 12); tx(g, T.n, 58, y + 7, HF(10), f, 'left', 0, false); tx(g, '1 IN ' + fmtOdds(1 / p), 290, y + 26, HF(9), i >= 5 ? '#ffffff' : '#c8c0e0', 'right', 0, false); });
    // right: your luck, piece by piece, and the hot streak
    box(g, 1010, 86, 256, 290, { edge: '#7affea', fill: '#0c1c20' }); tx(g, 'YOUR LUCK', 1138, 112, HF(12), '#7affea', 'center', 2);
    tx(g, 'x' + fmtOdds(L), 1138, 158, HF(L >= 1000 ? 24 : 34), lc, 'center', 5);
    luckParts().forEach(([n2, m], i) => { const y = 200 + i * 29, on = m > 1; tx(g, n2, 1030, y, HF(9), on ? '#c8fff4' : '#4a6a6a', 'left', 0, false); tx(g, 'x' + m, 1246, y, HF(11), on ? '#ffffff' : '#4a6a6a', 'right', 0, false);
      if (n2 === 'LUCKY HOUR' && on) { const s2 = Math.ceil(luckyLeft()); tx(g, Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'), 1190, y, HF(9), '#7affea', 'right', 0, false); } });
    box(g, 1010, 392, 256, 164, { edge: '#ff7a3a', fill: '#1e0c0a' }); const hot2 = Math.min(30, S.pity); tx(g, 'HOT STREAK', 1138, 418, HF(12), '#ffb07a', 'center', 2);
    notch(g, 1028, 438, 220, 30, 4, INK); const fl = g.createLinearGradient(1032, 0, 1244, 0); fl.addColorStop(0, '#ffe23a'); fl.addColorStop(.5, '#ff7a1a'); fl.addColorStop(1, '#e8203a'); g.fillStyle = fl; g.fillRect(1032, 442, 212 * hot2 / 30, 22);
    for (const [m, at] of [['x1.5', 5], ['x2', 10], ['x3', 20]]) { const x = 1032 + 212 * at / 30; g.fillStyle = INK; g.fillRect(x - 1, 438, 3, 30); tx(g, m, x, 482, HF(8), S.pity >= at ? '#ffe066' : '#6a4a3a', 'center', 0, false); }
    if (hot2 >= 5) for (let i = 0; i < 5; i++) { const x = 1032 + (212 * hot2 / 30) * (i + .5) / 5; fp(g, [[x - 6, 442], [x, 430 - Math.sin(t * 10 + i) * 6], [x + 6, 442]], i % 2 ? '#ffe23a' : '#ff7a1a'); }
    tx(g, 'EPIC+ GUARANTEED IN ' + Math.max(1, 30 - S.pity), 1138, 512, HF(9), '#ffd0b0', 'center', 0, false); tx(g, gold ? 'THIS SPIN IS GOLDEN!' : 'GOLDEN SPIN IN ' + (9 - S.pulls % 10 + 1), 1138, 536, HF(9), GOLD, 'center', 0, false);
    // the bet, PULL and x5
    const free = freeLeft() > 0;
    BETS.forEach((b, i) => { const x = 40 + i * 92, on = bet === i; notch(g, x - 3, 597, 86, 74, 6, INK); notch(g, x, 600, 80, 68, 4, on ? GOLD : '#3a2a4a'); tx(g, 'x' + b, x + 40, 624, HF(16), on ? INK : '#c8b0d8', 'center', 0, false); tx(g, fmtOdds(PULL * b), x + 40, 652, HF(8), on ? '#5a3a08' : '#8a7a9a', 'center', 0, false); hot(x, 600, 80, 68, () => { if (HS.spin) return; bet = i; K.sfx(600 + i * 200, .06, 'square', .05); }); });
    tx(g, 'BET', 168, 588, HF(9), '#c8b0d8', 'center', 0, false);
    const busy = HS.spin || HS.hatchIn > 0, pc = free ? '#5ae07a' : '#ff3a8a';
    btn(g, 470, 622, 340, 82, '', busy ? '#5a3a5a' : pc); hot(470, 622, 340, 90, () => pull());
    if (free) tx(g, 'FREE PULL!', 640, 664, HF(24), '#ffffff', 'center', 4); else { tx(g, 'PULL!', 596, 664, HF(28), '#ffffff', 'center', 4); ico(g, 'coin', 700, 664, 2.2); tx(g, fmtOdds(PULL * BETS[bet]), 760, 666, HF(13), '#ffe066', 'center', 3); }
    btn(g, 840, 630, 150, 74, '', busy ? '#5a3a5a' : '#b05aff'); hot(840, 630, 150, 80, () => pull(null, 5)); tx(g, 'x5 PULL', 915, 655, HF(13), '#ffffff', 'center', 3); tx(g, fmtOdds(PULL * BETS[bet] * 5), 915, 682, HF(9), '#ffe066', 'center', 2, false);
    if (luckyLeft() > 0) { const s2 = Math.ceil(luckyLeft()); box(g, 470, 4, 340, 40, { edge: '#7affea', fill: '#0e3a3a', sh: false }); tx(g, 'LUCKY HOUR x2   ' + Math.floor(s2 / 60) + ':' + String(s2 % 60).padStart(2, '0'), 640, 25, HF(12), Math.floor(t * 3) % 2 ? '#7affea' : '#ffffff', 'center', 2); }
    // the big win stamp
    if (big >= 2) { const k = W.t, s3 = Math.min(1, k * 5) * (1 + Math.sin(k * 10) * .04); g.save(); g.translate(640, 330); g.rotate(-.06); g.scale(s3, s3); const s4 = W.triple === 'wild' ? 'MEGA WILD!' : W.triple === 'star' ? 'SUPER JACKPOT!' : W.triple === 'crown' ? 'ROYAL FLUSH!' : 'JACKPOT!';
      g.font = HF(40); const w = g.measureText(s4).width + 60; box(g, -w / 2, -42, w, 84, { edge: '#ffffff', fill: big >= 3 ? '#7a0a5a' : '#c8304a' }); tx(g, s4, 0, 4, HF(40), big >= 3 ? RAINBOW[Math.floor(t * 10) % 6] : GOLD, 'center', 6); g.restore(); }
    drawUP(g); topBar(g, 'HATCH');
  }
  function drawUP(g) { for (const p of UP) { const a = Math.min(1, (p.m - p.l) * 3); g.globalAlpha = a; if (p.k === 'coin') { const w = Math.abs(Math.cos(p.l * 9)) * 9 + 3; g.fillStyle = INK; g.fillRect(Math.round(p.x - w / 2) - 2, Math.round(p.y) - 9, w + 4, 18); g.fillStyle = '#ffc23a'; g.fillRect(Math.round(p.x - w / 2), Math.round(p.y) - 7, w, 14); g.fillStyle = '#fff2a8'; g.fillRect(Math.round(p.x - w / 2), Math.round(p.y) - 7, Math.max(2, w / 3), 14); } else { g.fillStyle = p.c; g.fillRect(Math.round(p.x / 4) * 4, Math.round(p.y / 4) * 4, 8, 8); } } g.globalAlpha = 1; }
  // a multi-hatch: the eggs crack one after another, the rarest last
  function drawMulti(g) {
    if (!MS) return; const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#20082e'); bg.addColorStop(1, '#08040e'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720); stars(g, 80, 9, 720);
    const n = MS.ids.length, per = Math.min(5, n), rows = Math.ceil(n / per), cw = 220, ch = rows > 1 ? 210 : 330;
    tx(g, 'x' + n + ' HATCH!', 640, 100, HF(30), '#ffffff', 'center', 5);
    MS.ids.forEach((id, i) => { const c = crit(rec(id)); if (!c) return; const T = TIERS[c.tier], col = i % per, row = Math.floor(i / per), x = 640 - per * cw / 2 + col * cw + 8, y = 150 + row * (ch + 14), open = i < MS.opened;
      if (!open) { const near = MS.t > .5 + i * .42 - .25; box(g, x, y, cw - 16, ch, { edge: '#4a3a6a', fill: '#160e24', sh: false }); egg(g, x + (cw - 16) / 2, y + ch / 2 + 70, 4, near ? 2 : 0, near ? T.c : '#ffffff', near ? Math.sin(t * 50) * 3 : Math.sin(t * 3 + i) * 2); return; }
      if (c.tier >= 3) rays(g, x + (cw - 16) / 2, y + ch / 2, T.grad ? T.grad[0] : T.c, 10, 200, t * .4 + i, .2);
      miniCard(g, c, x, y, cw - 16, ch, null); if (c.tier >= 3) tierTag(g, c.tier, x + (cw - 16) / 2, y - 12, 'center', 9); tx(g, '1 IN ' + fmtOdds(c.odds), x + (cw - 16) / 2, y + ch + 14, HF(9), tierFill(g, T, x, cw), 'center', 2, false); });
    if (MS.opened >= n && MS.t > n * .42 + .9) { const best = MS.ids[n - 1], bc = crit(rec(best));
      button(g, 250, 640, 300, 64, bc.tier >= 3 ? 'SEE ' + TIERS[bc.tier].n : 'SEE THE BEST', '#ffb43a', () => { multiDone('hatch'); REVQ.push({ id: best, from: 'hatch' }); startReveal(); }, { font: HF(13) });
      button(g, 570, 640, 260, 64, 'AGAIN x5', '#b05aff', () => { multiDone('hatch'); pull(null, 5); }, { font: HF(15) }); button(g, 850, 640, 180, 64, 'DONE', '#5a4a8a', () => multiDone('hatch'), { font: HF(15) }); }
    else if (MS.t > .6) hot(0, 0, 1280, 720, () => { MS.t = Math.max(MS.t, (MS.opened + .99) * .42 + .08); });
    drawUP(g); topBar(g, '');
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
  function wheel(g, cx, cy, r, ang, res, lock, spinning, act, sup) {
    const mp = sup ? .3 : .1, segs = [['MOM', '#3a8aff', (1 - mp) / 2], ['DAD', '#ff8a2a', (1 - mp) / 2], ['MUT', '#b05aff', mp]];
    if (act) { const gl = g.createRadialGradient(cx, cy, r * .6, cx, cy, r * 1.6); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); }
    g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, r + 7, 0, TAU); g.fill();
    const draw = (a0, alpha) => { g.globalAlpha = alpha; let a = a0; for (let rep = 0; rep < 2; rep++) for (const [n, c, f] of segs) { const da = f * Math.PI; g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da * .5); g.closePath(); g.fill();
      if (alpha === 1 && f > .2 && r > 40) tx(g, n, cx + Math.cos(a + da / 2) * r * .62, cy + Math.sin(a + da / 2) * r * .62, HF(8), '#ffffff', 'center', 2, false); a += da; } g.globalAlpha = 1; };
    if (spinning) for (let k = 3; k >= 1; k--) draw(ang - k * .16, .22); draw(ang, 1);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ell(g, cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3), 2.4, 2.4, (i + Math.floor(t * 8)) % 4 === 0 && act ? '#ffffff' : '#6a5a7a'); }
    ell(g, cx, cy, 12, 12, INK); ell(g, cx, cy, 8, 8, GOLD);
    fp(g, [[cx - 14, cy - r - 20], [cx + 14, cy - r - 20], [cx, cy - r + 6]], INK); fp(g, [[cx - 9, cy - r - 16], [cx + 9, cy - r - 16], [cx, cy - r]], act ? GOLD : '#ffffff');
    if (lock) { g.fillStyle = 'rgba(12,8,22,.6)'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); ico(g, 'lock', cx, cy - 8, 3); tx(g, lock, cx, cy + 30, HF(10), lock === 'MOM' ? '#7ab8ff' : '#ffb06a', 'center', 2); }
    if (res) { const c = res === 'MOM' ? '#3a8aff' : res === 'DAD' ? '#ff8a2a' : '#b05aff'; g.font = HF(10); const s2 = res === 'MUTATE' ? 'MUTATE!' : res, w = g.measureText(s2).width + 20; notch(g, cx - w / 2 - 3, cy + r + 10, w + 6, 28, 4, INK); notch(g, cx - w / 2, cy + r + 13, w, 22, 3, c); tx(g, s2, cx, cy + r + 25, HF(10), '#ffffff', 'center', 0, false); }
  }
  // where a result sits on the wheel: the pointer is at the top
  const restAng = (res, sup) => { const mp = sup ? .3 : .1, h = (1 - mp) / 2, mid = res === 'MOM' ? h / 2 : res === 'DAD' ? h + h / 2 : 2 * h + mp / 2; return -Math.PI / 2 - mid * Math.PI; };
  // the recipe book: which elements to pair; what each makes shows once you have bred it
  function drawRecipeBook(g) {
    g.fillStyle = 'rgba(6,2,12,.86)'; g.fillRect(0, 0, 1280, 720); hot(0, 0, 1280, 720, () => {}); box(g, 200, 70, 880, 580, { edge: '#ff9ac8', fill: '#1e0c22' });
    tx(g, 'RECIPE BOOK', 640, 110, HF(20), '#ffd0ec', 'center', 4); tx(g, 'Pair parents of these elements: the baby may carry a special mutation.', 640, 150, BF(22), '#e8d0f0', 'center', 0, false);
    const all = RECIPES.map(r => ({ a: r[0], b: r[1], m: r[2], k: r[3] })).concat([{ a: null, b: null, m: 'void', k: 'ANCIENT BLOOD' }]);
    all.forEach((r, i) => { const x = 236 + (i % 2) * 420, y = 186 + Math.floor(i / 2) * 104, known = S.recipes && S.recipes[r.k], M2 = MUT[MUI(r.m)]; box(g, x, y, 390, 88, { edge: known ? M2.c : '#4a3a5a', fill: '#160a1a', sh: false });
      if (r.a) { ico(g, r.a, x + 34, y + 30, 2); tx(g, '+', x + 66, y + 31, HF(14), '#ffffff', 'center', 2, false); ico(g, r.b, x + 98, y + 30, 2); } else tx(g, 'GEN 5+ x2', x + 66, y + 31, HF(10), '#ff9ac8', 'center', 0, false);
      tx(g, known ? r.k : '???', x + 140, y + 26, HF(12), known ? M2.c : '#8a7aaa', 'left', 0, false); tx(g, known ? M2.n + ' mutation' : 'Breed it to find out', x + 140, y + 58, BF(20), known ? '#ffffff' : '#8a7aaa', 'left', 0, false); });
    button(g, 540, 590, 200, 56, 'CLOSE', '#6a5a9a', () => { BR.book = false; }, { font: HF(13) });
  }
  function drawBreed(g) {
    const spin = BR.phase === 'spin', A = crit(rec(BR.a)), Bc = crit(rec(BR.b));
    const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, BR.mutT > 0 ? '#4a1060' : '#3a1238'); bg.addColorStop(1, '#120614'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = 'rgba(255,120,200,.06)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(640, 240, 90 + i * 56 + (spin ? (t * 60) % 56 : 0), 0, TAU); g.fill(); }
    topBar(g, 'BREEDING DEN');
    for (const [c, x, lab, col, side] of [[A, 40, 'MOM', '#3a8aff', 'a'], [Bc, 980, 'DAD', '#ff8a2a', 'b']]) {
      tx(g, lab, x + 130, 96, HF(16), col, 'center', 4);
      if (c) { miniCard(g, c, x, 114, 260, 236, spin ? null : () => { picker = { title: 'CHOOSE ' + lab, fn: id => { BR[side] = id; } }; }); tx(g, '1 IN ' + fmtOdds(c.odds), x + 130, 368, HF(9), tierFill(g, TIERS[c.tier], x, 260), 'center', 2, false); }
      else { box(g, x, 114, 260, 236, { edge: col, fill: '#1a1228' }); tx(g, '+', x + 130, 210, HF(60), col, 'center', 5); tx(g, 'TAP TO CHOOSE', x + 130, 310, HF(11), '#ffffff', 'center', 2, false); hot(x, 114, 260, 236, () => { picker = { title: 'CHOOSE ' + lab, fn: id => { BR[side] = id; } }; }); } }
    // hearts drift from both parents to the middle while the wheels spin
    if (spin) for (let i = 0; i < 8; i++) { const f = (t * .6 + i / 8) % 1, sd = i % 2, x = lp(sd ? 960 : 320, 640, f), y = 230 + Math.sin(f * Math.PI * 2 + i) * 30 - Math.sin(f * Math.PI) * 60; g.globalAlpha = Math.sin(f * Math.PI); ico(g, 'heart', x, y, 2.2); g.globalAlpha = 1; }
    // the middle: an egg, then the baby assembling
    const gl = g.createRadialGradient(640, 250, 10, 640, 250, 200); gl.addColorStop(0, BR.mutT > 0 ? 'rgba(190,120,255,.7)' : 'rgba(255,180,230,.5)'); gl.addColorStop(1, 'rgba(255,180,230,0)'); g.fillStyle = gl; g.fillRect(420, 40, 440, 420);
    const baby = spin ? babyNow() : null;
    if (baby) { const sc = 4.4 + (BR.mutT > 0 ? Math.sin(t * 40) * .15 : 0); if (BR.mutT > 0) rays(g, 640, 250, '#b05aff', 14, 300, t * 2, .3);
      drawCritter(g, baby.c, 640, 380, sc, baby.colours ? { auraA: .3 } : { solid: '#4a3a66', aura: false, eyeGlow: false });
      if (!baby.colours) tx(g, '?', 640, 250, HF(40), '#8a7aaa', 'center', 4);
      if (BR.mutT > 0) stamp(g, 'MUTATION!', 640, 120, -.06, HF(26), '#ffffff', '#ffffff', '#7a1aa0'); }
    else egg(g, 640, 380, 5.5, 0, '#ff9ac8', Math.sin(t * 2.4) * 2);
    // the forecast
    const fc = !spin && forecast();
    if (fc) { box(g, 430, 394, 420, 64, { edge: '#ff9ac8', fill: '#1e0c22', sh: false }); tx(g, 'BEATS BOTH PARENTS: ' + Math.round(fc.beat * 100) + '%', 640, 414, HF(11), fc.beat > .3 ? '#9affb0' : '#ffd0ec', 'center', 0, false); tx(g, 'DREAM BABY: 1 IN ' + fmtOdds(fc.dream), 640, 440, HF(10), '#ffe066', 'center', 0, false); }
    else if (!spin) tx(g, 'CHOOSE A MOM AND A DAD', 640, 426, HF(13), '#ffd0ec', 'center', 3);
    // a recipe these two can make, and the generation the baby will be
    if (!spin && A && Bc && BR.a !== BR.b) { const rc = recipeOf(A, Bc), gn = Math.max(A.gen || 0, Bc.gen || 0) + 1;
      if (rc) { const known = S.recipes && S.recipes[rc.k], M2 = MUT[rc.mut], w = 420; box(g, 640 - w / 2, 80, w, 50, { edge: M2.c || GOLD, fill: '#240a2a', sh: false }); ico(g, 'dna', 640 - w / 2 + 26, 105, 1.6); tx(g, 'RECIPE: ' + (known ? rc.k : '???') + '  ·  ' + Math.round(rc.chance * 100) + '% ' + M2.n.toUpperCase(), 652, 106, HF(10), M2.c || GOLD, 'center', 0, false); }
      tx(g, 'BABY: GENERATION ' + gn + (gn > 1 ? '  (+' + Math.min(30, gn * 3) + '% POWER)' : ''), 640, rc ? 146 : 100, HF(9), '#ffb0e0', 'center', 2, false); }
    // the wheels
    box(g, 26, 466, 1228, 168, { edge: '#ff7ac8', fill: '#1e0c22' });
    WHEELS.forEach(([k, n], i) => { const cx = 102 + i * 154, cy = 556, w = spin && BR.wh ? BR.wh[i] : null, act = w && !w.done && (i === 0 || BR.wh[i - 1].done);
      const ang = w ? (w.done ? restAng(w.res, BR.sup) : w.ang) : -Math.PI / 2 + i * .4 + t * .2;
      g.save(); if (act) { g.translate(cx, cy); g.scale(1.12, 1.12); g.translate(-cx, -cy); } wheel(g, cx, cy, 46, ang, w && w.done ? w.res : null, !spin ? BR.lock[k] : null, w && !w.done, act, BR.sup); g.restore();
      tx(g, n, cx, 484, HF(9), act ? '#ffffff' : '#ffd0ec', 'center', 2, false);
      if (!spin) hot(cx - 60, cy - 70, 120, 130, () => cycleLock(k)); });
    if (!spin) {
      tx(g, 'TAP A WHEEL TO LOCK IT TO MOM OR DAD (1 SHARD)', 640, 622, HF(9), '#ffd0ec', 'center', 2, false);
      const tw2 = BR.twin; notch(g, 26, 642, 200, 66, 6, INK); notch(g, 30, 646, 192, 58, 4, tw2 ? '#ff7ac8' : '#3a2050'); tx(g, (tw2 ? 'ON: ' : '') + 'TWIN EGG', 126, 666, HF(11), '#ffffff', 'center', 2, false); tx(g, 'TWO BABIES  ' + TWIN + ' SHARDS', 126, 690, HF(7), tw2 ? '#ffe0ff' : '#a08ab0', 'center', 0, false); hot(30, 646, 192, 58, () => { BR.twin = !BR.twin; K.sfx(tw2 ? 400 : 800, .08, 'square', .05); });
      button(g, 1056, 644, 198, 64, 'RECIPES', '#8a4ac8', () => { BR.book = true; }, { font: HF(12) });
      const su = BR.sup; notch(g, 236, 642, 300, 66, 6, INK); notch(g, 240, 646, 292, 58, 4, su ? '#b05aff' : '#3a2050'); tx(g, (su ? 'ON: ' : '') + 'SUPER BREED', 386, 666, HF(12), '#ffffff', 'center', 2, false); tx(g, 'MUTATIONS x3   ' + SUPER + ' SHARDS', 386, 690, HF(8), su ? '#ffe0ff' : '#a08ab0', 'center', 0, false); hot(240, 646, 292, 58, () => { BR.sup = !BR.sup; K.sfx(su ? 400 : 800, .08, 'square', .05); });
      const locks = Object.keys(BR.lock).length + (BR.sup ? SUPER : 0) + (BR.twin ? TWIN : 0); btn(g, 548, 644, 496, 64, '', '#ff3a8a'); hot(548, 644, 496, 72, breed); tx(g, 'BREED!', 690, 677, HF(22), '#ffffff', 'center', 4); ico(g, 'coin', 830, 676, 2); tx(g, String(BREED), 880, 678, HF(13), '#ffe066', 'center', 3); if (locks) { ico(g, 'shard', 944, 676, 2); tx(g, String(locks), 984, 678, HF(13), '#ffb4f0', 'center', 3); } }
    drawUP(g);
    if (BR.book) drawRecipeBook(g);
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
    // the tower's shaft behind the floors: stone walls with torches that flicker
    g.fillStyle = '#141c2a'; g.fillRect(450, 76, 380, 644); g.fillStyle = '#1c2638'; for (let y = 76; y < 720; y += 28) for (let x = 450 + ((y / 28) % 2) * 24; x < 830; x += 48) g.fillRect(x, y, 44, 24);
    for (const [x, y] of [[462, 200], [818, 200], [462, 470], [818, 470]]) { const fl = .7 + .3 * Math.sin(t * 11 + x + y), rg = g.createRadialGradient(x, y, 2, x, y, 70 * fl); rg.addColorStop(0, 'rgba(255,170,70,.45)'); rg.addColorStop(1, 'rgba(255,170,70,0)'); g.fillStyle = rg; g.fillRect(x - 70, y - 70, 140, 140); g.fillStyle = '#ffb04a'; g.fillRect(x - 4, y - 8 - fl * 4, 8, 10 + fl * 4); }
    topBar(g, 'CRITTER TOWER');
    // the floors as a climbing column: each shows its twist, a perk star every 5th, the boss every 10th
    const f0 = S.floor; for (let k = -2; k <= 4; k++) { const f = f0 + k; if (f < 1 || f > 100) continue; const y = 500 - k * 70, boss = f % 10 === 0, done = f < f0, cur = f === f0, tw = twistOf(f), pk = f % 5 === 0;
      const lift = cur ? Math.sin(t * 3) * 3 : 0; box(g, 466, y - 30 + lift, 348, 60, { edge: cur ? '#ffffff' : boss ? '#ff5a7a' : done ? '#3a6a4a' : tw ? shade(tw.col, -.35) : '#3a4a6a', fill: cur ? '#1e3a4a' : '#121a26', sh: false });
      tx(g, (boss ? 'BOSS ' : 'FLOOR ') + f, 488, y - 8 + lift, HF(cur ? 14 : 12), done ? '#5ae07a' : boss ? '#ff9aaa' : '#ffffff', 'left', 2, false);
      if (tw && !done) { ico(g, tw.ic, 496, y + 14 + lift, 1.1); tx(g, tw.n, 510, y + 15 + lift, HF(8), tw.col, 'left', 0, false); } else if (done) tx(g, 'CLEAR', 488, y + 15 + lift, HF(8), '#5ae07a', 'left', 0, false);
      const rw = boss ? '+' + (2 + f / 10) + ' SHARDS' : '+' + Math.round((60 + f * 15) * (tw && tw.k === 'gold' ? 2 : 1)); if (!done) { tx(g, rw, 796, y - 6 + lift, HF(10), '#ffe066', 'right', 0, false); if (!boss) ico(g, 'coin', 796 - g.measureText(rw).width - 14, y - 7 + lift, 1.1); }
      if (pk && !done) { ico(g, 'star', 760, y + 15 + lift, 1.2); tx(g, 'PERK', 796, y + 16 + lift, HF(8), GOLD, 'right', 0, false); }
      if (cur) { g.fillStyle = '#ffffff'; fp(g, [[452, y - 10 + lift], [462, y + lift], [452, y + 10 + lift]], '#ffffff'); fp(g, [[828, y - 10 + lift], [818, y + lift], [828, y + 10 + lift]], '#ffffff'); } }
    // the next fight's foes, and what its twist does
    const F = foesFor(f0), tw = F.tw; box(g, 860, 100, 380, 300, { edge: F.boss ? '#ff5a7a' : tw ? tw.col : '#5a6a8a', fill: '#121a26' }); tx(g, F.boss ? 'BOSS FLOOR!' : 'NEXT UP', 1050, 128, HF(13), F.boss ? '#ff9aaa' : '#c8d0e0', 'center', 2);
    const n = F.list.length, sc = n === 1 ? 3 : n > 3 ? 1.35 : F.boss ? 1.9 : 1.9; F.list.forEach((c, i) => { const x = n === 1 ? 1050 : 1050 + (i - (n - 1) / 2) * (n > 3 ? 70 : 110); drawCritter(g, c, x, (n > 3 ? 280 + (i % 2) * 26 : 300) + (i === 0 && F.boss ? 40 : 0), F.boss && !i ? 2.6 : sc, { flip: true, auraA: .2 }); });
    if (tw) { box(g, 876, 328, 348, 56, { edge: tw.col, fill: '#160e22', sh: false }); ico(g, tw.ic, 906, 356, 1.6); tx(g, tw.n, 934, 345, HF(10), tw.col, 'left', 0, false); tx(g, tw.d, 934, 369, BF(18), '#e8e0ff', 'left', 0, false); }
    else tx(g, 'POWER ' + Math.round(F.list.reduce((a, c) => a + c.stats.reduce((p, q) => p + q, 0), 0) * F.pw), 1050, 372, HF(11), '#ff9aaa', 'center', 2, false);
    // your team
    const team = S.team.map(id => crit(rec(id))).filter(Boolean); box(g, 40, 100, 380, 300, { edge: '#5ae07a', fill: '#121a26' }); tx(g, 'YOUR TEAM', 230, 128, HF(13), '#5ae07a', 'center', 2);
    team.forEach((c, i) => drawCritter(g, c, 120 + i * 110, 300, 1.9, { auraA: .2 }));
    tx(g, 'POWER ' + Math.round(team.reduce((a, c) => a + c.stats.reduce((p, q) => p + q, 0) * lvMul(c.lv), 0)), 230, 372, HF(11), '#9affb0', 'center', 2, false);
    if (!team.length) tx(g, 'Empty! Set a team in the Nest', 230, 250, BF(22), '#c8c0e0', 'center', 0, false);
    button(g, 40, 420, 380, 80, 'FIGHT FLOOR ' + f0, '#ff5aa8', () => startBattle(f0), { font: HF(17) });
    if (f0 > 1) button(g, 40, 516, 185, 56, 'REPLAY ' + (f0 - 1), '#4a5a7a', () => startBattle(f0 - 1), { font: HF(11) });
    button(g, f0 > 1 ? 235 : 40, 516, f0 > 1 ? 185 : 380, 56, 'SET TEAM', '#4a7a5a', () => go('nest'), { font: HF(11) });
    // perks you have
    box(g, 40, 590, 380, 112, { edge: GOLD, fill: '#1a1424' }); tx(g, 'TOWER PERKS', 230, 612, HF(10), GOLD, 'center', 2, false);
    const have = PERKS.filter(p => perk(p.k)); if (!have.length) tx(g, 'Clear every 5th floor to pick one', 230, 656, BF(20), '#c8b8e8', 'center', 0, false);
    else have.forEach((p, i) => { const x = 74 + (i % 4) * 88, y = 650 + Math.floor(i / 4) * 34; ico(g, p.ic, x, y, 1.5); tx(g, 'x' + perk(p.k), x + 30, y + 1, HF(10), '#ffffff', 'left', 0, false); });
    const dd = S.daily === today(); button(g, 860, 420, 380, 80, dd ? 'DAILY BOSS: BEATEN' : 'DAILY BOSS', dd ? '#4a4060' : '#c8304a', dd ? null : () => startBattle(Math.max(8, S.best + 3), true), { font: HF(16), off: dd, why: 'Come back tomorrow for a new boss' });
    tx(g, 'Win: a guaranteed EPIC+ egg + 3 shards', 1050, 526, BF(19), '#ffb0c0', 'center', 0, false);
    // the next milestones
    const nP = Math.ceil((f0) / 5) * 5, nB = Math.ceil(f0 / 10) * 10; box(g, 860, 560, 380, 142, { edge: '#5a6a8a', fill: '#121a26' }); tx(g, 'COMING UP', 1050, 582, HF(10), '#c8d0e0', 'center', 2, false);
    for (const [ic, lab, f, c] of [['star', 'PERK PICK', nP, GOLD], ['crown', 'BOSS + BREW', nB, '#ff9aaa']]) { const i2 = ic === 'star' ? 0 : 1, y = 618 + i2 * 44; ico(g, ic, 892, y, 1.6); tx(g, lab, 916, y + 1, HF(10), c, 'left', 0, false); tx(g, 'FLOOR ' + f + (f === f0 ? ' (NEXT!)' : ''), 1220, y + 1, HF(10), '#ffffff', 'right', 0, false); }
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
    if (B.tw) { g.font = HF(10); const w = g.measureText(B.tw.n).width + 60; box(g, 640 - w / 2, 78, w, 36, { edge: B.tw.col, fill: '#120a1e', sh: false }); ico(g, B.tw.ic, 640 - w / 2 + 20, 96, 1.4); tx(g, B.tw.n, 652, 97, HF(10), B.tw.col, 'center', 0, false); }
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
    if (B.intro > 0) { const a = Math.min(1, B.intro * 2); g.globalAlpha = a; stamp(g, B.daily ? 'DAILY BOSS!' : B.f % 10 === 0 ? 'BOSS FIGHT!' : 'FIGHT!', 640, 330, -.05, HF(30), '#ffffff', '#ffffff', B.f % 10 === 0 || B.daily ? '#c8304a' : '#3a6aff'); if (B.tw) tx(g, B.tw.n + ': ' + B.tw.d, 640, 400, HF(13), B.tw.col, 'center', 3); g.globalAlpha = 1; }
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
  // a treasure chest on the victory screen: it rattles until you tap it, then bursts open with what was inside
  function drawChest(g, o) {
    const C = o.chest, x = 1060, y = 450, open = C.open; if (open) C.t = (C.t || 0) + 1 / 60;
    const sh = open ? 0 : Math.round(Math.sin(t * 22) * (Math.sin(t * 2.3) > .4 ? 3 : 0)), gl = g.createRadialGradient(x, y - 20, 4, x, y - 20, 150); gl.addColorStop(0, open ? 'rgba(255,230,140,.55)' : 'rgba(255,200,90,.3)'); gl.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = gl; g.fillRect(x - 150, y - 170, 300, 300);
    if (open) rays(g, x, y - 30, C.c, 12, 220, t * .8, .22);
    g.save(); g.translate(x + sh, y); notch(g, -84, -40, 168, 86, 8, INK); notch(g, -80, -36, 160, 78, 6, '#8a4a1a'); g.fillStyle = '#6a3410'; for (let i = 0; i < 4; i++) g.fillRect(-76, -28 + i * 18, 152, 4);
    g.fillStyle = GOLD; g.fillRect(-80, -36, 12, 78); g.fillRect(68, -36, 12, 78); g.fillRect(-12, -22, 24, 26); g.fillStyle = INK; g.fillRect(-4, -14, 8, 10);
    if (open) { notch(g, -84, -104, 168, 34, 6, INK); notch(g, -80, -100, 160, 26, 4, '#a05a20'); g.fillStyle = GOLD; g.fillRect(-80, -100, 12, 26); g.fillRect(68, -100, 12, 26);
      const k = Math.min(1, C.t * 2.5); ico(g, C.ic, 0, -70 - k * 60, 3.2); }
    else { notch(g, -84, -66, 168, 34, 8, INK); notch(g, -80, -62, 160, 26, 4, '#a05a20'); g.fillStyle = GOLD; g.fillRect(-80, -62, 12, 26); g.fillRect(68, -62, 12, 26); }
    g.restore();
    if (open) tx(g, C.n + '!', x, y + 76, HF(14), C.c, 'center', 3); else { tx(g, 'TREASURE CHEST', x, y - 120, HF(12), GOLD, 'center', 3); tx(g, 'TAP TO OPEN', x, y + 76, HF(12), Math.floor(t * 3) % 2 ? '#ffffff' : GOLD, 'center', 3); hot(x - 100, y - 110, 200, 190, openChest); }
  }
  // every 5th floor: three perks to choose from, one to keep for good
  function drawPerkPick(g, o) {
    g.fillStyle = 'rgba(4,2,10,.8)'; g.fillRect(0, 0, 1280, 720); stamp(g, 'CHOOSE A PERK', 640, 140, -.03, HF(30), '#ffe066', GOLD, '#5a2a08'); tx(g, 'It lasts for every tower fight from now on. Perks stack.', 640, 200, BF(24), '#e8e0ff', 'center', 2, false);
    o.perks.forEach((k, i) => { const P = PERKS.find(q => q.k === k), x = 150 + i * 340, y = 250, bob = Math.sin(t * 3 + i) * 4, lv = perk(k);
      box(g, x, y + bob, 300, 300, { edge: GOLD, fill: '#1a1228' }); const gl = g.createRadialGradient(x + 150, y + 100 + bob, 4, x + 150, y + 100 + bob, 90); gl.addColorStop(0, 'rgba(255,220,120,.35)'); gl.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = gl; g.fillRect(x, y + bob, 300, 200);
      ico(g, P.ic, x + 150, y + 100 + bob, 4); tx(g, P.n, x + 150, y + 190 + bob, HF(15), '#ffffff', 'center', 3); tx(g, P.d, x + 150, y + 228 + bob, BF(22), '#ffe8a8', 'center', 0, false); if (lv) tx(g, 'YOU HAVE x' + lv, x + 150, y + 262 + bob, HF(9), '#9affb0', 'center', 0, false);
      hot(x, y, 300, 300, () => takePerk(k)); });
  }
  function drawOver(g) {
    const o = B.over, a = Math.min(1, o.t * 3); g.globalAlpha = a; g.fillStyle = 'rgba(4,2,10,.72)'; g.fillRect(0, 0, 1280, 720); g.globalAlpha = 1; if (o.t < .3) return;
    if (o.win) { rays(g, 640, 250, '#ffd23f', 16, 700, t * .2, .12); stamp(g, B.daily ? 'BOSS DOWN!' : 'VICTORY!', 640, 150, -.04, HF(40), '#ffe066', GOLD, '#7a3a08');
      const rows = []; if (o.coins) rows.push(['coin', '+' + fmtOdds(o.coins) + ' COINS', '#ffe066']); if (o.shards) rows.push(['shard', '+' + o.shards + ' SHARDS', '#ffb4f0']); if (o.pot) rows.push(['clover', 'LUCK x' + o.pot[0] + ' BREW!', '#7affea']); if (o.egg) rows.push(['egg', 'EPIC+ EGG!', '#d8a0ff']); rows.push(['up', '+' + o.xp + ' XP', '#5ae07a']);
      rows.forEach(([ic, s, c], i) => { box(g, 440, 230 + i * 62, 400, 52, { edge: c, fill: '#160e24', sh: false }); ico(g, ic, 480, 256 + i * 62, 2); tx(g, s, 660, 257 + i * 62, HF(15), c, 'center', 2); });
      if (o.ups.length) tx(g, 'LEVEL UP: ' + o.ups.join(', '), 640, 250 + rows.length * 62, BF(22), '#9affb0', 'center', 2);
      if (o.took) { const P = PERKS.find(q => q.k === o.took); tx(g, 'PERK: ' + P.n + ' (x' + perk(P.k) + ')', 640, 280 + rows.length * 62, HF(12), '#ffe066', 'center', 2); }
      if (o.chest) drawChest(g, o);
      if (o.perks && o.t > .8) { drawPerkPick(g, o); return; }
      if (o.chest && !o.chest.open) return;
      if (o.t > .8) { if (o.egg || o.eggT) button(g, 440, 600, 400, 76, 'OPEN THE EGG!', '#b05aff', () => { const tr = o.egg ? 3 : o.eggT; B = null; hatch(1, 1, tr); }); else { button(g, 300, 600, 330, 76, B.daily ? 'TOWER' : 'NEXT FLOOR', '#ff5aa8', () => B.daily ? (B = null, go('tower')) : startBattle(S.floor), { font: HF(17) }); button(g, 650, 600, 330, 76, 'TOWN', '#5a4a8a', () => { B = null; go('town'); }, { font: HF(17) }); } } }
    else { stamp(g, 'DEFEATED', 640, 200, .03, HF(40), '#ffffff', '#ff5a7a', '#3a0a1a'); tx(g, 'Hatch, breed and level up stronger critters!', 640, 300, BF(28), '#ffd0d8', 'center', 3); tx(g, '+' + o.xp + ' XP' + (o.ups.length ? '   LEVEL UP: ' + o.ups.join(', ') : ''), 640, 350, HF(14), '#9affb0', 'center', 2);
      if (o.t > .8) { button(g, 300, 420, 330, 76, 'RETRY', '#ff5aa8', () => startBattle(B.f, B.daily), { font: HF(17) }); button(g, 650, 420, 330, 76, 'HATCH', '#5ae07a', () => { B = null; go('hatch'); }, { font: HF(17) }); } }
  }

  /* ---------- the market ---------- */
  function drawMarket(g) {
    room(g, '#0e2a2a', '#061212'); topBar(g, 'MARKET');
    tx(g, 'LUCK BREWS', 640, 120, HF(22), '#7affea', 'center', 4); tx(g, 'Luck makes rare parts more likely. It lasts a number of hatches.', 640, 160, BF(24), '#c8fff4', 'center', 2, false);
    POTS.forEach((p, i) => { const x = 40 + i * 244, y = 200, W = 220, cx = x + W / 2, c = ['#5ae07a', '#3ab8ff', '#b05aff', '#ff5aa8', '#ffb43a'][i]; box(g, x, y, W, 420, { edge: c, fill: '#0e1c1e' });
      const bob = Math.sin(t * 2 + i) * 6, sz = i >= 3 ? 1.12 : 1; ell(g, cx, y + 150 + bob, 60 * sz, 64 * sz, INK); ell(g, cx, y + 150 + bob, 54 * sz, 58 * sz, shade(c, -.2)); ell(g, cx - 18, y + 128 + bob, 14, 18, 'rgba(255,255,255,.5)'); g.fillStyle = INK; g.fillRect(cx - 20, y + 70 + bob, 40, 34); g.fillStyle = '#c8a070'; g.fillRect(cx - 16, y + 72 + bob, 32, 26);
      if (i >= 3) for (let k = 0; k < 5; k++) { const a2 = t * 1.3 + k * 1.26, r2 = 74 + Math.sin(t * 3 + k) * 6, on = (Math.sin(t * 5 + k * 2) + 1) / 2; g.globalAlpha = on; g.fillStyle = k % 2 ? '#ffffff' : c; g.fillRect(cx + Math.cos(a2) * r2 - 3, y + 150 + bob + Math.sin(a2) * r2 - 3, 6, 6); g.globalAlpha = 1; }
      tx(g, 'x' + p.m, cx, y + 156 + bob, HF(p.m >= 1000 ? 20 : 24), '#ffffff', 'center', 4);
      tx(g, p.n, cx, y + 252, HF(13), c, 'center', 3); tx(g, 'LUCK x' + p.m, cx, y + 284, BF(22), '#ffffff', 'center', 0, false); tx(g, 'for ' + p.hatches + ' hatch' + (p.hatches > 1 ? 'es' : ''), cx, y + 308, BF(20), '#c8fff4', 'center', 0, false);
      button(g, x + 24, y + 330, W - 48, 66, '', c, () => buyPot(p)); ico(g, p.coins ? 'coin' : 'shard', x + 70, y + 364, 2.2); tx(g, String(p.coins || p.shards), x + 140, y + 366, HF(16), '#ffffff', 'center', 3); });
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
