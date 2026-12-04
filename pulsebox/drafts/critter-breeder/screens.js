/* Critter Breeder draft: mock-ups of every screen, drawn with the real critter generator and UI kit. */
'use strict';
const lowres = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d', { willReadFrequently: true })]; };
const blit = (g, cv, x, y, s) => { g.imageSmoothingEnabled = false; g.drawImage(cv, x, y, cv.width * s, cv.height * s); };
const PICK = { // hand-picked critters for the mock-ups
  hero: () => gen(4242, { body: 'drake', eyes: 'flare', mouth: 'jagged', horn: 'bull', tail: 'flame', back: 'bat', pat: 'veins', el: 0, pal: 0, mut: 1 }),
  team: () => [gen(11, { body: 'beast', eyes: 'burn', mouth: 'fangs', horn: 'bull', tail: 'spike', back: 'spines', pat: 'stripes', el: 0, pal: 0, mut: 0 }),
    gen(12, { body: 'raptor', eyes: 'slit', mouth: 'hook', horn: 'fin', tail: 'plumes', back: 'bladewings', pat: 'plates', el: 3, pal: 9, mut: 0 }),
    gen(13, { body: 'spikeshell', eyes: 'glare', mouth: 'tusks', horn: 'lance', tail: 'club', back: 'none', pat: 'scales', el: 4, pal: 13, mut: 0 })],
  foes: () => [gen(21, { body: 'wraith', eyes: 'hollow', mouth: 'maw', horn: 'halo', tail: 'whip', back: 'flames', pat: 'runes', el: 6, pal: 18, mut: 0 }),
    gen(22, { body: 'brute', eyes: 'visor', mouth: 'stitched', horn: 'crown', tail: 'none', back: 'orbit', pat: 'veins', el: 6, pal: 19, mut: 0 }),
    gen(23, { body: 'cobra', eyes: 'six', mouth: 'fangs', horn: 'none', tail: 'stinger', back: 'bat', pat: 'stripes', el: 6, pal: 20, mut: 0 })],
};

function findTier(t, force = {}, s0 = 1) { const luck = [0, .6, 1, 1.3, 1.6, 1.9, 2.1, 2.4, 2.7][t]; for (let sd = s0; sd < s0 + 40000; sd++) { const c = gen(sd, force, luck); if (c.tier === t) return c; } return gen(s0, force); }

/* ---------- 1. the sheet ---------- */
function sheet(g) {
  const cv = g.canvas; cv.width = 1280; cv.height = 1080; const bg = g.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#1a1030'); bg.addColorStop(1, '#0c0818'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 1080);
  tx(g, 'CRITTER SHEET  -  40 RANDOM ROLLS', 640, 34, HF(20), GOLD);
  for (let i = 0; i < 40; i++) {
    const f = { body: i % 12 }; if (i % 9 === 4) f.mut = 1 + (i / 9 | 0) % 6;
    const c = gen(2000 + i * 53, f), x = (i % 8) * 160 + 80, y = Math.floor(i / 8) * 205 + 200, T = TIERS[c.tier];
    box(g, x - 72, y - 136, 144, 190, { edge: T.c, fill: '#1c1430', sh: false });
    drawCritter(g, c, x, y - 6, 3);
    tx(g, c.name, x, y + 14, BF(20), '#ffffff', 'center', 2, false);
    tx(g, T.n, x, y + 32, HF(9), tierFill(g, T, x - 60, 120), 'center', 2, false); tx(g, '1 IN ' + fmtOdds(c.odds), x, y + 47, HF(8), '#c8c0e0', 'center', 0, false);
    ico(g, ELEM[c.el].k, x - 56, y - 118, 1.5);
  }
}

/* ---------- 2. the hub map ---------- */
function bld(w, h, draw) { return crunchSmall(w, h, draw); }
const BLD = {
  tower: () => bld(52, 120, x => {
    const sg = x.createLinearGradient(8, 0, 44, 0); sg.addColorStop(0, '#9a90c0'); sg.addColorStop(.5, '#6a6090'); sg.addColorStop(1, '#3a3058'); x.fillStyle = sg; x.fillRect(9, 30, 34, 90);
    x.fillStyle = '#2a2244'; for (let y = 34; y < 120; y += 6) for (let xx = (y / 6 % 2) * 4 + 9; xx < 43; xx += 8) x.fillRect(xx, y, 1, 5); for (let y = 34; y < 120; y += 6) x.fillRect(9, y, 34, 1);
    for (const q of [7, 15, 23, 31, 39]) rr(x, q, 24, 6, 8, '#7a70a0', 0); rr(x, 6, 29, 40, 4, '#4a4070', 0);
    fp(x, [[8, 25], [26, 0], [44, 25]], '#7a3ab0'); fp(x, [[26, 0], [44, 25], [30, 25]], '#4a1a7a'); ell(x, 26, 2, 3, 3, '#7affea');
    for (const [wx, wy] of [[22, 44], [14, 62], [30, 62], [22, 82]]) { rr(x, wx, wy, 7, 10, '#1a0a20', 3); rr(x, wx + 1, wy + 2, 5, 8, '#ffd26a', 2); }
    rr(x, 19, 102, 14, 18, '#1a0a20', 6); rr(x, 21, 105, 10, 15, '#ff9a3a', 5);
    fp(x, [[34, 36], [42, 36], [42, 56], [38, 52], [34, 56]], '#c8303a'); ell(x, 38, 44, 2.2, 2.2, GOLD);
  }),
  hatch: () => bld(60, 66, x => {
    ell(x, 30, 12, 11, 11, 'rgba(168,240,255,.85)'); fp(x, [[30, 4], [35, 12], [34, 18], [30, 20], [26, 18], [25, 12]], '#fff2dc'); ell(x, 28, 10, 1.6, 2.4, '#ffffff'); ell(x, 32, 15, 1.4, 1.2, '#ff7ae0');
    rr(x, 18, 20, 24, 4, GOLD, 1);
    const bg = x.createLinearGradient(0, 22, 0, 66); bg.addColorStop(0, '#e8505a'); bg.addColorStop(1, '#7a1a2a'); x.fillStyle = bg; x.beginPath(); x.roundRect(6, 22, 44, 44, [10, 10, 2, 2]); x.fill();
    rr(x, 9, 25, 38, 8, '#2a0a14', 2); for (let i = 0; i < 6; i++) ell(x, 12 + i * 6.4, 29, 1.6, 1.6, i % 2 ? '#7affea' : GOLD);
    rr(x, 10, 36, 36, 14, GOLD, 2); for (let i = 0; i < 3; i++) { rr(x, 12 + i * 11.4, 38, 10, 10, '#fff8ec', 1); } ell(x, 17, 43, 3, 3, '#ff7a2a'); rr(x, 26, 40, 7, 6, '#b05aff', 1); fp(x, [[42, 39], [44, 43], [42, 47], [40, 43]], '#3ab8ff');
    rr(x, 12, 54, 32, 5, '#2a0a14', 2); rr(x, 50, 34, 3, 20, '#c0c8d8', 1); ell(x, 51.5, 33, 4, 4, '#ff5aa8');
  }),
  den: () => bld(56, 50, x => {
    rr(x, 12, 24, 32, 26, '#f4e4cc', 3); rr(x, 12, 40, 32, 10, '#d8c0a0', 2); rr(x, 22, 32, 12, 18, '#4a2a2a', 6); rr(x, 24, 34, 8, 16, '#ff9ac8', 4);
    x.fillStyle = '#ff6aa8'; x.beginPath(); x.ellipse(28, 24, 27, 17, 0, Math.PI, TAU); x.fill(); x.fillStyle = '#c83a7a'; x.fillRect(1, 22, 54, 4);
    for (const [a, b, r] of [[16, 15, 3], [30, 10, 3.4], [42, 17, 2.6], [24, 19, 1.8]]) ell(x, a, b, r, r, '#ffffff');
    ell(x, 41, 32, 4, 4, '#ffffff'); ell(x, 39.6, 31, 1.6, 1.6, '#ff5aa8'); ell(x, 42.4, 31, 1.6, 1.6, '#ff5aa8'); fp(x, [[38, 31.6], [44, 31.6], [41, 35]], '#ff5aa8');
  }),
  tent: () => bld(56, 50, x => {
    for (let i = 0; i < 8; i++) fp(x, [[28, 2], [4 + i * 6, 48], [10 + i * 6, 48]], i % 2 ? '#ffd23f' : '#7a3ab0');
    fp(x, [[28, 18], [20, 48], [36, 48]], '#1a0a20'); ell(x, 28, 36, 4, 4, '#3a1a4a'); sk(x, [[28, 2], [28, -4]], '#c0c8d8', 1); fp(x, [[28, -4], [36, -2], [28, 0]], '#7affea');
    ell(x, 28, 30, 5, 5, '#ffd23f'); ell(x, 28, 30, 3, 3, '#ffffff'); ell(x, 28.6, 30, 1.5, 1.5, '#1a0a20');
  }),
  market: () => bld(58, 44, x => {
    rr(x, 6, 18, 46, 26, '#8a5a3a', 1); rr(x, 6, 30, 46, 4, '#5a3a22', 0); for (let i = 0; i < 7; i++) { rr(x, 4 + i * 7.2, 8, 7.2, 10, i % 2 ? '#ffffff' : '#2ac0b0', 0); ell(x, 7.6 + i * 7.2, 18, 3.6, 2.4, i % 2 ? '#ffffff' : '#2ac0b0'); }
    rr(x, 6, 18, 2, 26, '#4a2a18'); rr(x, 50, 18, 2, 26, '#4a2a18'); for (const [a, c] of [[14, '#ffe8c8'], [21, '#a8f0ff'], [28, '#ffb4e0'], [36, '#e8ff7a']]) { ell(x, a, 26, 3, 3.8, c); }
    rr(x, 40, 22, 9, 8, '#c8a060', 1); ell(x, 44.5, 24, 2.4, 1.6, '#ffd23f');
  }),
  nest: () => bld(56, 72, x => {
    rr(x, 23, 30, 10, 42, '#6a4028', 2); rr(x, 23, 30, 4, 42, '#8a5a3a', 2); sk(x, [[28, 44], [40, 36]], '#6a4028', 3);
    for (const [a, b, r, c] of [[16, 20, 12, '#2a7a3a'], [38, 18, 13, '#2a7a3a'], [28, 10, 13, '#3a9a4a'], [22, 24, 9, '#3a9a4a'], [34, 26, 9, '#4aaa5a']]) ell(x, a, b, r, r * .82, c);
    ell(x, 28, 16, 11, 4, '#a07a4a'); ell(x, 28, 14, 9, 2.6, '#5a3a22'); for (const [a, c] of [[24, '#fff2dc'], [29, '#a8f0ff'], [33, '#ffd23f']]) ell(x, a, 12, 2.4, 3, c);
  }),
  dex: () => bld(46, 52, x => {
    rr(x, 5, 20, 36, 32, '#c8c0d8', 1); x.fillStyle = '#9a90b0'; for (let y = 24; y < 52; y += 5) x.fillRect(5, y, 36, 1);
    fp(x, [[1, 22], [23, 4], [45, 22]], '#3a5ab0'); fp(x, [[23, 4], [45, 22], [30, 22]], '#1a2a6a'); rr(x, 17, 34, 12, 18, '#2a1a3a', 5); rr(x, 19, 36, 8, 16, '#ffd26a', 4);
    rr(x, 14, 10, 18, 11, '#ffe8c8', 1); rr(x, 22.4, 10, 1.2, 11, '#8a5a3a'); sk(x, [[16, 13], [21, 13]], '#8a7a6a', .8); sk(x, [[25, 13], [30, 13]], '#8a7a6a', .8);
  }),
};
function hub(g) {
  const [cv, x] = lowres(320, 180);
  const sky = x.createLinearGradient(0, 0, 0, 110); sky.addColorStop(0, '#120a2e'); sky.addColorStop(.55, '#4a2470'); sky.addColorStop(1, '#ff8a6a'); x.fillStyle = sky; x.fillRect(0, 0, 320, 110);
  const R = mulberry(5); for (let i = 0; i < 70; i++) { x.fillStyle = i % 5 ? '#ffffff' : '#bfe8ff'; x.globalAlpha = .3 + R() * .7; x.fillRect(R() * 320 | 0, R() * 60 | 0, 1, 1); } x.globalAlpha = 1;
  ell(x, 262, 26, 13, 13, '#fff2dc'); ell(x, 258, 23, 3, 3, '#e8d8c0'); ell(x, 266, 30, 2, 2, '#e8d8c0');
  x.fillStyle = '#3a2260'; x.beginPath(); x.moveTo(0, 110); for (let i = 0; i <= 320; i += 20) x.lineTo(i, 80 + Math.sin(i * .05) * 10 + Math.sin(i * .13) * 6); x.lineTo(320, 110); x.fill();
  x.fillStyle = '#2a1848'; x.beginPath(); x.moveTo(0, 110); for (let i = 0; i <= 320; i += 14) x.lineTo(i, 94 + Math.sin(i * .09 + 1) * 6); x.lineTo(320, 110); x.fill();
  const gr = x.createLinearGradient(0, 100, 0, 180); gr.addColorStop(0, '#3a8a4a'); gr.addColorStop(1, '#1a4a2a'); x.fillStyle = gr; x.fillRect(0, 100, 320, 80);
  x.fillStyle = '#2a6a3a'; for (let i = 0; i < 260; i++) x.fillRect(R() * 320 | 0, 102 + R() * 78 | 0, 2, 1); x.fillStyle = '#5aaa5a'; for (let i = 0; i < 120; i++) x.fillRect(R() * 320 | 0, 102 + R() * 78 | 0, 1, 1);
  // paths: a plaza in the middle, roads out to each place
  x.fillStyle = '#c8b090'; x.beginPath(); x.ellipse(160, 140, 52, 16, 0, 0, TAU); x.fill(); x.fillStyle = '#a89070'; x.beginPath(); x.ellipse(160, 141, 44, 12, 0, 0, TAU); x.fill(); x.fillStyle = '#c8b090'; x.beginPath(); x.ellipse(160, 140, 36, 9, 0, 0, TAU); x.fill();
  for (const [a, b, c, d] of [[160, 132, 160, 118], [112, 140, 72, 126], [208, 140, 252, 124], [130, 148, 112, 166], [190, 148, 214, 168], [110, 138, 30, 152], [210, 138, 292, 160]]) { x.strokeStyle = '#c8b090'; x.lineWidth = 7; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  ell(x, 160, 140, 8, 3, '#5a8aff'); ell(x, 160, 139, 5, 1.6, '#a8f0ff'); // fountain
  const put = (k, cx, by) => { const s = BLD[k](); x.drawImage(s, Math.round(cx - s.width / 2), by - s.height); return s; };
  put('tower', 160, 122); put('hatch', 72, 128); put('den', 252, 126); put('nest', 26, 156); put('dex', 293, 164); put('tent', 112, 176); put('market', 214, 178);
  // lanterns
  for (const [a, b] of [[132, 128], [188, 128], [96, 150], [230, 150]]) { x.fillStyle = '#2a1a2a'; x.fillRect(a, b - 12, 1, 12); x.fillStyle = '#ffd26a'; x.fillRect(a - 1, b - 15, 3, 3); }
  blit(g, cv, 0, 0, 4);
  // lantern glow and window glow, in full resolution
  g.globalCompositeOperation = 'lighter'; for (const [a, b, r] of [[132, 114, 60], [188, 114, 60], [96, 136, 60], [230, 136, 60], [160, 30, 70], [72, 68, 90]]) { const rg = g.createRadialGradient(a * 4, b * 4, 0, a * 4, b * 4, r); rg.addColorStop(0, 'rgba(255,190,90,.35)'); rg.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = rg; g.fillRect(a * 4 - r, b * 4 - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over';
  // critters wandering the plaza
  const W = [gen(31, { body: 0, el: 1, pal: 3 }), gen(32, { body: 7, el: 0 }), gen(33, { body: 4, el: 3 }), gen(34, { body: 11, el: 2 }), gen(35, { body: 9, el: 7 })];
  [[560, 575], [760, 560], [600, 660], [1000, 640], [700, 610]].forEach(([a, b], i) => drawCritter(g, W[i], a, b, 1.75, { flip: i % 2, auraA: .2 }));
  // signs
  const sign = (s, cx, cy, c, ic) => { g.font = HF(12); const w = g.measureText(s).width + (ic ? 50 : 30); box(g, cx - w / 2, cy - 18, w, 36, { edge: c, fill: '#1a1228', sh: true }); if (ic) ico(g, ic, cx - w / 2 + 20, cy, 1.5); tx(g, s, cx + (ic ? 12 : 0), cy + 1, HF(12), '#ffffff', 'center', 0, false); };
  sign('CRITTER TOWER', 640, 470, '#7affea', 'tower'); sign('HATCH MACHINE', 288, 520, '#ff7a8a', 'coin'); sign('BREEDING DEN', 1008, 520, '#ff7ac8', 'heart'); sign('NEST', 104, 640, '#5ae07a'); sign('CRITTERDEX', 1150, 676, '#3ab8ff'); sign('APPRAISER', 448, 708, '#ffd23f', 'star'); sign('MARKET', 856, 712, '#2ac0b0');
  // a free spin bubble over the machine
  box(g, 330, 168, 132, 44, { edge: GOLD, fill: '#ff5aa8', sh: false }); tx(g, 'FREE!', 396, 191, HF(16), '#ffffff', 'center', 3); g.fillStyle = INK; g.fillRect(338, 214, 12, 8);
  // top bar
  box(g, 20, 18, 250, 58, { edge: '#ffc23a', fill: '#1a1228' }); ico(g, 'coin', 56, 47, 2.5); tx(g, '12,480', 160, 48, HF(20), '#ffe066', 'center', 3);
  box(g, 290, 18, 170, 58, { edge: '#ff7ae0', fill: '#1a1228' }); ico(g, 'shard', 326, 47, 2.5); tx(g, '7', 400, 48, HF(20), '#ffb4f0', 'center', 3);
  box(g, 960, 18, 300, 58, { edge: '#7affea', fill: '#1a1228' }); ico(g, 'tower', 996, 47, 2.5); tx(g, 'BEST FLOOR', 1100, 38, HF(10), '#9ad8d0', 'center', 0, false); tx(g, '23', 1100, 60, HF(18), '#ffffff', 'center', 3); tx(g, '/100', 1180, 60, HF(12), '#9ad8d0', 'center', 0, false);
}

/* ---------- 3. the hatch machine (slots) ---------- */
function room(g, c1, c2) {
  const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, c1); bg.addColorStop(1, c2); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
  g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 520; y += 48) for (let x = (y / 48 % 2) * 48; x < 1280; x += 96) g.fillRect(x, y, 48, 48);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 520, 1280, 200); g.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < 1280; x += 64) g.fillRect(x, 520, 4, 200); g.fillRect(0, 520, 1280, 4);
}
function reelSym(g, kind, i, cx, cy, a = 1) {
  g.globalAlpha = a;
  if (kind === 0) { ico(g, ELEM[i].k, cx, cy - 8, 4); tx(g, ELEM[i].n.toUpperCase(), cx, cy + 42, HF(10), ELEM[i].c, 'center', 2, false); }
  else if (kind === 1) { const T = TIERS[i]; fp(g, [[cx, cy - 30], [cx + 26, cy - 10], [cx, cy + 14], [cx - 26, cy - 10]], T.c); fp(g, [[cx, cy - 30], [cx + 26, cy - 10], [cx, cy - 4]], shade(T.c, .4)); fp(g, [[cx - 26, cy - 10], [cx, cy + 14], [cx, cy - 4]], shade(T.c, -.35)); g.fillStyle = 'rgba(0,0,0,0)'; tx(g, T.n, cx, cy + 42, HF(10), T.c, 'center', 2, false); }
  else { const B = [['star', 'SHINY'], ['up', 'STATS+'], ['plus', 'PART+'], ['dna', 'MUTATE']][i]; ico(g, B[0], cx, cy - 8, 4); tx(g, B[1], cx, cy + 42, HF(10), '#ffffff', 'center', 2, false); }
  g.globalAlpha = 1;
}
function hatch(g) {
  room(g, '#2a0e3a', '#12061e');
  rays(g, 640, 300, '#ff9ae8', 18, 900, .2, .06);
  // marquee
  box(g, 380, 22, 520, 80, { edge: GOLD, fill: '#c8304a' }); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#7affea' : '#fff2a8'; g.fillRect(394 + i * 32, 30, 10, 10); g.fillRect(394 + i * 32, 84, 10, 10); }
  tx(g, 'HATCH-O-MATIC', 640, 64, HF(28), '#ffffff', 'center', 4);
  // the machine body
  box(g, 330, 120, 620, 420, { edge: '#ff5a7a', fill: '#9a1a3a' });
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(340, 130, 600, 60);
  // reels window
  box(g, 370, 180, 540, 230, { edge: GOLD, fill: '#1a0a14', sh: false });
  const stop = [0, 3, null];
  for (let r = 0; r < 3; r++) {
    const cx = 460 + r * 180, x0 = cx - 78; g.fillStyle = '#fff8ec'; g.fillRect(x0, 194, 156, 202); const sh = g.createLinearGradient(0, 194, 0, 396); sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(.25, 'rgba(0,0,0,0)'); sh.addColorStop(.75, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
    g.save(); g.beginPath(); g.rect(x0, 194, 156, 202); g.clip();
    if (stop[r] != null) { const n = r === 0 ? 8 : 7; reelSym(g, r, (stop[r] + n - 1) % n, cx, 214, .35); reelSym(g, r, stop[r], cx, 290); reelSym(g, r, (stop[r] + 1) % n, cx, 366, .35); }
    else { const B = ['star', 'up', 'plus', 'dna']; for (let k = 0; k < 4; k++) { g.globalAlpha = .55; g.drawImage(icon(B[k]), cx - 32, 150 + k * 70, 64, 150); } g.globalAlpha = 1; g.fillStyle = 'rgba(255,248,236,.5)'; for (let y = 194; y < 396; y += 8) g.fillRect(x0, y, 156, 4); }
    g.fillStyle = sh; g.fillRect(x0, 194, 156, 202); g.restore();
    if (r < 2) { g.fillStyle = INK; g.fillRect(x0 + 156, 194, 12, 202); }
  }
  // the payline and the near-miss glow on the last reel
  g.fillStyle = GOLD; fp(g, [[372, 280], [386, 290], [372, 300]], GOLD); fp(g, [[908, 280], [894, 290], [908, 300]], GOLD); g.globalAlpha = .5; g.fillRect(380, 289, 520, 3); g.globalAlpha = 1;
  g.strokeStyle = '#ff7ae0'; g.lineWidth = 6; g.strokeRect(737, 189, 166, 212); tx(g, '!!', 820, 168, HF(22), '#ff7ae0', 'center', 4);
  // panel under the reels
  box(g, 380, 430, 520, 90, { edge: '#5a1a2a', fill: '#2a0a14', sh: false }); tx(g, 'FIRE + EPIC ...', 640, 460, HF(16), '#ffe066', 'center', 3); tx(g, 'one more match for a JACKPOT!', 640, 494, BF(22), '#ffb4f0', 'center', 3);
  // lever
  g.fillStyle = INK; g.fillRect(950, 260, 40, 40); g.fillStyle = '#c0c8d8'; g.fillRect(958, 160, 16, 120); g.fillStyle = '#e8ecf4'; g.fillRect(958, 160, 5, 120); ell(g, 966, 150, 28, 28, INK); ell(g, 966, 150, 24, 24, '#ff5aa8'); ell(g, 958, 142, 8, 8, '#ffd0ec');
  // egg on top in a dome
  const eg = crunchSmall(32, 40, x => { fp(x, [[16, 2], [26, 14], [28, 26], [24, 35], [16, 38], [8, 35], [4, 26], [6, 14]], '#fff2dc'); ell(x, 11, 14, 2.4, 4, '#ffffff'); ell(x, 20, 24, 3, 2, '#ffb4e0'); ell(x, 12, 29, 2, 1.6, '#a8f0ff'); ell(x, 22, 13, 1.6, 1.4, '#ffd23f'); });
  // left: odds; right: bonus table and pity
  box(g, 24, 112, 284, 448, { edge: '#7a5ac0', fill: '#1a1228' }); tx(g, 'ODDS PER PULL', 166, 142, HF(13), '#ffffff', 'center', 3);
  tierChances().forEach((p, i) => { const T = TIERS[i], y = 170 + i * 42, f = tierFill(g, T, 46, 140); g.fillStyle = f; g.fillRect(46, y, 12, 12); tx(g, T.n, 68, y + 7, HF(10), f, 'left', 0, false); tx(g, '1 IN ' + fmtOdds(1 / p), 288, y + 26, HF(9), i >= 5 ? '#ffffff' : '#c8c0e0', 'right', 0, false); if (i < 8) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(46, y + 36, 242, 2); } });
  box(g, 980, 330, 270, 200, { edge: '#ff7ae0', fill: '#1a1228' }); tx(g, 'EPIC OR BETTER', 1115, 362, HF(11), '#ffb4f0', 'center', 0, false); tx(g, 'GUARANTEED IN', 1115, 384, HF(11), '#ffb4f0', 'center', 0, false); tx(g, '7', 1115, 430, HF(40), '#ffffff', 'center', 4);
  for (let i = 0; i < 10; i++) { g.fillStyle = i < 7 ? '#3a2050' : '#ff7ae0'; g.fillRect(1004 + i * 23, 476, 19, 24); }
  // pull button and coins
  btn(g, 470, 580, 340, 92, '', '#ff5aa8'); tx(g, 'PULL!', 600, 624, HF(30), '#ffffff', 'center', 4); ico(g, 'coin', 712, 624, 2.5); tx(g, '100', 762, 626, HF(18), '#ffe066', 'center', 3);
  box(g, 30, 580, 250, 58, { edge: '#ffc23a', fill: '#1a1228' }); ico(g, 'coin', 66, 609, 2.5); tx(g, '12,380', 170, 610, HF(18), '#ffe066', 'center', 3);
  for (let i = 0; i < 14; i++) spark(g, 340 + (i * 97) % 600, 130 + (i * 53) % 60, 4, i % 2 ? '#fff2a8' : '#7affea');
}

/* ---------- 4. the rarity reveal ---------- */
function reveal(g, c = PICK.hero()) {
  const T = TIERS[c.tier], top = c.tier >= 6;
  const bg = g.createRadialGradient(640, 340, 20, 640, 340, 760); bg.addColorStop(0, top ? '#3a0a14' : shade(T.c, -.35)); bg.addColorStop(.5, top ? '#12040c' : '#2a1030'); bg.addColorStop(1, '#05020a'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
  if (top) { stars(g, 140, 4, 720, ['#ffffff', '#7affea', '#ffd23f', '#ff7ae0']); (T.grad || [T.c]).forEach((col, i) => rays(g, 640, 360, col, 9, 1100, .3 + i * .7, .2)); }
  else { rays(g, 640, 360, T.c, 22, 1000, .3, .22); } rays(g, 640, 360, '#ffffff', 11, 700, .1, .1);
  if (c.tier >= 8) { const R2 = mulberry(4); for (let i = 0; i < 9; i++) { const y = R2() * 720 | 0, h = 6 + R2() * 22 | 0, dx = (R2() - .5) * 60 | 0; g.drawImage(g.canvas, 0, y, 1280, h, dx, y, 1280, h); g.fillStyle = T.grad[i % T.grad.length]; g.globalAlpha = .25; g.fillRect(0, y, 1280, 2); g.globalAlpha = 1; } g.strokeStyle = '#ffffff'; g.lineWidth = 4; for (const [a, b] of [[[640, 360], [420, 120]], [[640, 360], [930, 90]], [[640, 360], [1110, 560]], [[640, 360], [190, 600]]]) { const R3 = mulberry(a[0] + b[0]); g.beginPath(); g.moveTo(...a); for (let k = 1; k <= 6; k++) g.lineTo(a[0] + (b[0] - a[0]) * k / 6 + (R3() - .5) * 40, a[1] + (b[1] - a[1]) * k / 6 + (R3() - .5) * 40); g.stroke(); } }
  const rg = g.createRadialGradient(640, 380, 10, 640, 380, 260); rg.addColorStop(0, 'rgba(255,240,200,.55)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = rg; g.fillRect(380, 120, 520, 520);
  // egg shell pieces flying
  const R = mulberry(9); for (let i = 0; i < 9; i++) { const a = R() * TAU, d = 240 + R() * 120; g.save(); g.translate(640 + Math.cos(a) * d, 380 + Math.sin(a) * d * .6); g.rotate(R() * 3); fp(g, [[-22, 14], [-6, -18], [4, -4], [14, -20], [24, 14]], INK); fp(g, [[-16, 10], [-6, -10], [4, 2], [14, -12], [18, 10]], '#fff2dc'); g.fillStyle = '#ffb4e0'; g.fillRect(-2, 2, 8, 6); g.restore(); }
  for (let i = 0; i < 26; i++) spark(g, 120 + R() * 1040, 100 + R() * 540, R() < .3 ? 8 : 4, R() < .5 ? T.c : '#ffffff');
  // banner
  g.save(); g.translate(640, 70); g.rotate(-.03); box(g, -360, -44, 720, 88, { edge: T.c, fill: top ? '#0a0410' : shade(T.c, -.55) }); tx(g, T.n + '!', 0, 4, HF(46), tierFill(g, T, -330, 660), 'center', 6); g.restore();
  drawCritter(g, c, 640, 520, 7.5, { auraA: .5 });
  // the odds
  g.font = HF(20); const ow = Math.max(370, g.measureText('ONLY 1 IN ' + fmtOdds(c.odds)).width + 60); box(g, 640 - ow / 2, 548, ow, 64, { edge: top ? T.c : '#ffffff', fill: '#14081e' }); tx(g, 'ONLY 1 IN ' + fmtOdds(c.odds), 640, 582, HF(20), top ? tierFill(g, T, 640 - ow / 2, ow) : '#ffffff', 'center', 3);
  tx(g, c.name.toUpperCase(), 640, 140, HF(26), '#ffffff', 'center', 5);
  // part chips
  const parts = [['body', BODY], ['horn', HORN], ['back', BACK], ['tail', TAIL], ['pat', PAT]]; parts.forEach(([k, L], i) => { const P = L[c[k]], mx = Math.max(...L.map(q => q.w)), od = Math.round(mx / P.w), x = 70, y = 200 + i * 78;
    box(g, x, y, 300, 60, { edge: od >= 8 ? '#b05aff' : od >= 3 ? '#3ab8ff' : '#7a6a9a', fill: '#1a1228' }); tx(g, SLOTN[k].toUpperCase(), x + 18, y + 20, HF(10), '#9a8ac0', 'left', 0, false); tx(g, P.n, x + 18, y + 42, BF(22), '#ffffff', 'left', 0, false); tx(g, '1/' + od, x + 282, y + 31, HF(12), od >= 8 ? '#d0a0ff' : '#9ad8ff', 'right', 0, false); });
  // buttons
  btn(g, 920, 230, 300, 80, 'KEEP', '#4ac05a'); btn(g, 920, 340, 300, 80, 'APPRAISE', '#ffb43a'); btn(g, 920, 450, 300, 80, '', '#7a6a9a'); tx(g, 'SELL', 1010, 492, HF(18), '#ffffff', 'center', 3); ico(g, 'coin', 1092, 490, 2); tx(g, '850', 1150, 492, HF(16), '#ffe066', 'center', 3);
  ico(g, ELEM[c.el].k, 640, 620 + 46, 3); tx(g, ELEM[c.el].n.toUpperCase() + ' TYPE', 640, 700, HF(12), ELEM[c.el].c, 'center', 3);
}

/* ---------- 5. the breeding den (roulette) ---------- */
function wheel(g, cx, cy, r, ang, o = {}) {
  const segs = [['MOM', '#3a8aff', .45], ['DAD', '#ff8a2a', .45], ['MUT', '#b05aff', .1]];
  g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, r + 8, 0, TAU); g.fill();
  const draw = (a0, alpha) => { g.globalAlpha = alpha; let a = a0; for (let rep = 0; rep < 2; rep++) for (const [n, c, f] of segs) { const da = f * Math.PI; g.fillStyle = c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a, a + da * .5); g.closePath(); g.fill();
    if (alpha === 1 && f > .2) { g.save(); g.translate(cx + Math.cos(a + da / 2) * r * .62, cy + Math.sin(a + da / 2) * r * .62); tx(g, n, 0, 0, HF(10), '#ffffff', 'center', 2, false); g.restore(); } a += da; } g.globalAlpha = 1; };
  if (o.spin) { for (let k = 4; k >= 1; k--) draw(ang - k * .12, .25); } draw(ang, 1);
  g.strokeStyle = INK; g.lineWidth = 4; for (let i = 0; i < 6; i++) { } ell(g, cx, cy, 14, 14, INK); ell(g, cx, cy, 9, 9, GOLD);
  fp(g, [[cx - 16, cy - r - 22], [cx + 16, cy - r - 22], [cx, cy - r + 6]], INK); fp(g, [[cx - 10, cy - r - 18], [cx + 10, cy - r - 18], [cx, cy - r]], '#ffffff');
}
function breed(g) {
  room(g, '#3a1238', '#140818');
  g.fillStyle = 'rgba(255,120,200,.08)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(640, 250, 120 + i * 60, 0, TAU); g.fill(); }
  const mom = gen(51, { body: 'cobra', el: 1, pal: 3, horn: 'fin', tail: 'fishfin', eyes: 'slit', mouth: 'fangs', back: 'spines', pat: 'scales', mut: 0 }), dad = gen(52, { body: 'drake', el: 0, pal: 0, horn: 'bull', tail: 'flame', eyes: 'glare', mouth: 'maw', back: 'bat', pat: 'veins', mut: 0 });
  for (const [c, x, lab, col] of [[mom, 70, 'MOM', '#3a8aff'], [dad, 930, 'DAD', '#ff8a2a']]) { box(g, x, 40, 280, 300, { edge: col, fill: '#1a1228' }); tierTag(g, c.tier, x + 140, 58); drawCritter(g, c, x + 140, 280, 4, { flip: x > 600 }); tx(g, c.name, x + 140, 312, BF(26), '#ffffff', 'center', 3); tx(g, lab, x + 140, 20, HF(16), col, 'center', 4); }
  // the egg in the middle, with hearts and a DNA swirl
  const eg = crunchSmall(40, 50, x => { fp(x, [[20, 2], [32, 16], [35, 32], [30, 44], [20, 48], [10, 44], [5, 32], [8, 16]], '#fff2dc'); fp(x, [[20, 2], [32, 16], [35, 32], [20, 30]], '#ffe0f0'); ell(x, 13, 16, 2.6, 5, '#ffffff'); ell(x, 24, 30, 4, 3, '#ff9ac8'); ell(x, 14, 36, 3, 2.4, '#a8f0ff'); sk(x, [[12, 22], [17, 27], [14, 31]], '#5a3a4a', 1); });
  const rg = g.createRadialGradient(640, 200, 10, 640, 200, 180); rg.addColorStop(0, 'rgba(255,180,230,.6)'); rg.addColorStop(1, 'rgba(255,180,230,0)'); g.fillStyle = rg; g.fillRect(460, 20, 360, 360);
  blit(g, eg, 560, 90, 4);
  for (const [a, b, s] of [[480, 120, 3], [790, 150, 2.5], [520, 290, 2], [760, 300, 3], [640, 60, 2]]) ico(g, 'heart', a, b, s);
  g.strokeStyle = '#3a8aff'; g.lineWidth = 6; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(360, 190); g.lineTo(540, 190); g.stroke(); g.strokeStyle = '#ff8a2a'; g.beginPath(); g.moveTo(920, 190); g.lineTo(740, 190); g.stroke(); g.setLineDash([]);
  // the wheels
  box(g, 40, 380, 1200, 250, { edge: '#ff7ac8', fill: '#1e0c22' });
  const W = [['BODY', .3, 'DAD', 0], ['HEAD', 2.2, 'MUTATE!', 0], ['TAIL', 4.2, 'MOM', 0], ['PATTERN', 1.1, null, 1], ['COLOURS', 5.6, null, 1], ['ELEMENT', 0, 'LOCKED', 2]];
  W.forEach(([n, a, res, st], i) => { const cx = 140 + i * 200, cy = 500; wheel(g, cx, cy, 70, a, { spin: st === 1 }); tx(g, n, cx, 600, HF(12), '#ffd0ec', 'center', 3);
    if (res) { const c = res === 'MOM' ? '#3a8aff' : res === 'DAD' ? '#ff8a2a' : res === 'LOCKED' ? GOLD : '#b05aff'; g.font = HF(11); const w = g.measureText(res).width + 22; notch(g, cx - w / 2 - 3, 397, w + 6, 30, 4, INK); notch(g, cx - w / 2, 400, w, 24, 3, c); tx(g, res, cx, 413, HF(11), res === 'LOCKED' ? INK : '#ffffff', 'center', 0, false); }
    if (st === 2) { g.fillStyle = 'rgba(12,8,22,.55)'; g.beginPath(); g.arc(cx, cy, 70, 0, TAU); g.fill(); ico(g, 'lock', cx, cy, 3.5); } });
  spark(g, 340, 470, 6, '#e0b0ff'); spark(g, 360, 520, 4, '#ffffff');
  btn(g, 360, 650, 260, 56, '', '#b05aff'); ico(g, 'shard', 402, 678, 2); tx(g, 'LOCK A WHEEL', 512, 680, HF(12), '#ffffff', 'center', 3);
  btn(g, 660, 650, 260, 56, '', '#ff5aa8'); tx(g, 'BREED', 760, 680, HF(16), '#ffffff', 'center', 3); ico(g, 'coin', 846, 678, 2); tx(g, '250', 886, 680, HF(12), '#ffe066', 'center', 3);
}

/* ---------- 6. the appraiser ---------- */
function owlSprite() {
  return crunchSmall(80, 96, x => {
    // body and robe
    const rb = x.createLinearGradient(0, 40, 0, 96); rb.addColorStop(0, '#6a3ab0'); rb.addColorStop(1, '#2a1250'); fp(x, [[18, 48], [62, 48], [74, 96], [6, 96]], rb); fp(x, [[34, 52], [46, 52], [44, 96], [36, 96]], '#ffd23f');
    for (const [a, b] of [[20, 70], [58, 64], [30, 86], [52, 84]]) { ell(x, a, b, 1.6, 1.6, '#ffe066'); }
    ell(x, 40, 40, 25, 24, '#a07a5a'); ell(x, 40, 46, 17, 14, '#e8d0b0'); for (let i = 0; i < 5; i++) sk(x, [[31 + i * 4.5, 48], [33 + i * 4.5, 51], [35 + i * 4.5, 48]], '#b09070', 1);
    fp(x, [[18, 26], [14, 8], [28, 20]], '#7a5a3a'); fp(x, [[62, 26], [66, 8], [52, 20]], '#7a5a3a');
    ell(x, 30, 32, 10, 10, '#f4e4cc'); ell(x, 51, 32, 10, 10, '#f4e4cc');
    ell(x, 30, 33, 5, 6, '#ffb43a'); ell(x, 30, 34, 3, 4, '#14081e'); ell(x, 31.5, 31.6, 1.4, 1.4, '#ffffff');
    ell(x, 51, 33, 7.5, 8, '#ffb43a'); ell(x, 51, 34, 4.6, 5.6, '#14081e'); ell(x, 53, 31, 2, 2, '#ffffff');
    x.strokeStyle = '#ffd23f'; x.lineWidth = 2.2; x.beginPath(); x.arc(51, 33, 11, 0, TAU); x.stroke(); sk(x, [[61, 38], [66, 58]], '#ffd23f', 1);
    sk(x, [[20, 22], [36, 27]], '#4a3020', 2.4); sk(x, [[60, 22], [45, 26]], '#4a3020', 2.4);
    fp(x, [[37, 40], [44, 40], [40.5, 48]], '#ffb43a');
    // wing holding a magnifying glass
    ell(x, 66, 64, 8, 12, '#8a6040', -.4); sk(x, [[70, 64], [76, 52]], '#8a5a3a', 2.6); x.strokeStyle = '#ffd23f'; x.lineWidth = 2; x.beginPath(); x.arc(76, 45, 6.5, 0, TAU); x.stroke(); ell(x, 76, 45, 5, 5, 'rgba(190,240,255,.85)');
    // hat
    fp(x, [[20, 18], [60, 18], [52, 14], [44, -2], [36, 2], [28, 14]], '#3a1a6a'); rr(x, 16, 16, 48, 5, '#2a1050', 2); rr(x, 28, 12, 26, 4, '#ffd23f', 1);
  });
}
function appraise(g) {
  room(g, '#2a1440', '#0e0618');
  for (let i = 0; i < 20; i++) { g.fillStyle = i % 2 ? 'rgba(255,210,63,.08)' : 'rgba(122,58,176,.14)'; g.beginPath(); g.moveTo(640, -40); g.lineTo(i * 70 - 40, 520); g.lineTo(i * 70 + 30, 520); g.fill(); }
  const rg = g.createRadialGradient(250, 420, 10, 250, 420, 320); rg.addColorStop(0, 'rgba(255,200,120,.3)'); rg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = rg; g.fillRect(0, 100, 600, 620);
  const owl = owlSprite(); blit(g, owl, 60, 186, 5); // owl 400x480
  g.fillStyle = '#4a2a1a'; g.fillRect(30, 640, 520, 80); g.fillStyle = '#6a4028'; g.fillRect(30, 640, 520, 12); g.fillStyle = INK; g.fillRect(30, 636, 520, 4);
  tx(g, 'OLD OCULUS', 290, 690, HF(16), GOLD, 'center', 3);
  // speech bubble
  box(g, 360, 30, 500, 150, { edge: '#ffffff', fill: '#fff8ec' }); fp(g, [[420, 184], [460, 184], [380, 230]], INK); fp(g, [[426, 178], [454, 178], [392, 218]], '#fff8ec');
  tx(g, '"Hoo! Bull horns AND bat', 610, 72, BF(26), INK, 'center', 0, false); tx(g, 'wings on a fire drake? And', 610, 106, BF(26), INK, 'center', 0, false); tx(g, 'those veins... terrifying!"', 610, 140, BF(26), INK, 'center', 0, false);
  // the appraisal card
  const c = PICK.hero(), T = TIERS[c.tier];
  box(g, 880, 30, 370, 660, { edge: T.c, fill: '#1a1228' });
  g.fillStyle = shade(T.c, -.6); g.fillRect(892, 42, 346, 230); rays(g, 1065, 170, T.c, 14, 260, .5, .2);
  drawCritter(g, c, 1065, 262, 4.4);
  tierTag(g, c.tier, 1065, 52);
  tx(g, c.name, 1065, 300, BF(32), '#ffffff', 'center', 4);
  tx(g, ELEM[c.el].n.toUpperCase() + ' ' + BODY[c.body].n.toUpperCase(), 1065, 334, HF(11), ELEM[c.el].c, 'center', 2, false);
  // stars: 8 of 10
  for (let i = 0; i < 10; i++) { const x = 914 + (i % 5) * 38 + (i >= 5 ? 0 : 0) + (i >= 5 ? 112 : 0) - (i >= 5 ? 112 : 0), row = i < 5 ? 0 : 1; ico(g, i < 8 ? 'star' : 'stare', 912 + (i % 5) * 34 + row * 0 + (row ? 0 : 0), 368 + row * 36, 2); }
  g.save(); g.translate(1170, 386); g.rotate(-.08); box(g, -52, -32, 104, 64, { edge: GOLD, fill: '#c8304a', sh: false }); tx(g, '8/10', 0, 2, HF(22), '#ffffff', 'center', 3); g.restore();
  const sc = ['#5ae07a', '#ff7a2a', '#3ab8ff', '#ffe23a']; ['HP', 'ATK', 'DEF', 'SPD'].forEach((n, i) => statBar(g, 906, 432 + i * 36, 320, c.stats[i], 140, sc[i], n));
  tx(g, 'MOVES', 906, 590, HF(11), '#9a8ac0', 'left', 0, false); c.abil.forEach((a, i) => { box(g, 906 + i * 162, 606, 150, 40, { edge: ELEM[c.el].c, fill: '#241a3a', sh: false }); tx(g, a, 981 + i * 162, 627, BF(20), '#ffffff', 'center', 0, false); });
  tx(g, 'WORTH', 906, 670, HF(11), '#9a8ac0', 'left', 0, false); ico(g, 'coin', 1004, 668, 1.6); tx(g, '850', 1050, 670, HF(13), '#ffe066', 'center', 2, false); tx(g, '1 IN ' + fmtOdds(c.odds), 1232, 670, HF(11), T.c, 'right', 2, false);
  // the notes under the bubble
  box(g, 560, 250, 290, 370, { edge: '#a08a60', fill: '#f4e8cc' });
  tx(g, 'NOTES', 705, 282, HF(14), '#5a3a22', 'center', 0, false);
  [['Drake body', '+1', '#2a8a3a'], ['Bull horns', '+1', '#2a8a3a'], ['Bat wings', '+2', '#2a8a3a'], ['Fire match', '+1', '#2a8a3a'], ['Magma veins', '+1', '#2a8a3a'], ['Low speed', '-1', '#b03a3a'], ['Great stats', '+2', '#2a8a3a']].forEach(([n, v, c2], i) => { tx(g, n, 584, 320 + i * 40, BF(22), '#3a2414', 'left', 0, false); tx(g, v, 826, 320 + i * 40, HF(14), c2, 'right', 0, false); g.fillStyle = 'rgba(90,58,34,.25)'; g.fillRect(584, 338 + i * 40, 242, 2); });
}

/* ---------- 7. the tower battle ---------- */
function battle(g) {
  const bg = g.createLinearGradient(0, 0, 0, 720); bg.addColorStop(0, '#1a1430'); bg.addColorStop(1, '#0a0814'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720);
  // stone walls
  g.fillStyle = '#2a2444'; for (let y = 0; y < 440; y += 32) for (let x = (y / 32 % 2) * 48 - 48; x < 1280; x += 96) { g.fillRect(x + 2, y + 2, 92, 28); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 1280, 440);
  for (const a of [120, 640, 1160]) { g.fillStyle = '#7a1a3a'; g.fillRect(a - 40, 60, 80, 170); fp(g, [[a - 40, 230], [a + 40, 230], [a, 260]], '#7a1a3a'); g.fillStyle = GOLD; g.fillRect(a - 40, 60, 80, 8); ico(g, 'tower', a, 140, 3); }
  for (const a of [380, 900]) { g.fillStyle = '#3a2a1a'; g.fillRect(a - 6, 220, 12, 40); fp(g, [[a - 14, 220], [a, 180], [a + 14, 220]], '#ff9a2a'); fp(g, [[a - 7, 220], [a, 196], [a + 7, 220]], '#fff2a8'); const rg = g.createRadialGradient(a, 205, 5, a, 205, 140); rg.addColorStop(0, 'rgba(255,160,60,.35)'); rg.addColorStop(1, 'rgba(255,160,60,0)'); g.fillStyle = rg; g.fillRect(a - 140, 65, 280, 280); }
  const fl = g.createLinearGradient(0, 440, 0, 720); fl.addColorStop(0, '#3a3058'); fl.addColorStop(1, '#16122a'); g.fillStyle = fl; g.fillRect(0, 440, 1280, 280); g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = -400; x < 1700; x += 120) { g.beginPath(); g.moveTo(640 + (x - 640) * .35, 440); g.lineTo(x, 720); g.lineTo(x + 4, 720); g.lineTo(640 + (x - 640) * .35 + 2, 440); g.fill(); } g.fillRect(0, 440, 1280, 4);
  // floor banner
  box(g, 500, 16, 280, 62, { edge: '#7affea', fill: '#1a1228' }); tx(g, 'FLOOR 24', 640, 48, HF(22), '#ffffff', 'center', 3);
  const team = PICK.team(), foes = PICK.foes(), P = [[420, 560], [210, 470], [230, 665]], F = [[860, 560], [1070, 470], [1050, 665]];
  const hpbar = (c, x, y, f, col) => { notch(g, x - 64, y - 4, 128, 24, 3, INK); g.fillStyle = '#2a2040'; g.fillRect(x - 60, y, 120, 16); g.fillStyle = col; g.fillRect(x - 60, y, Math.round(120 * f / 4) * 4, 16); g.fillStyle = shade(col, .4); g.fillRect(x - 60, y, Math.round(120 * f / 4) * 4, 4); ico(g, ELEM[c.el].k, x - 80, y + 8, 1.5); };
  team.forEach((c, i) => { drawCritter(g, c, P[i][0], P[i][1], 3); hpbar(c, P[i][0], P[i][1] - 160, [.8, .55, .95][i], '#5ae07a'); });
  foes.forEach((c, i) => { drawCritter(g, c, F[i][0], F[i][1], 3, { flip: true, auraA: i === 0 ? .55 : .3 }); hpbar(c, F[i][0], F[i][1] - 160, [.6, .25, .9][i], '#ff5a7a'); });
  // an attack: a storm beam from the avian into the golem, a big hit
  const [ax, ay] = [P[0][0] + 60, P[0][1] - 70], [bx, by] = [F[0][0] - 20, F[0][1] - 70];
  g.globalCompositeOperation = 'lighter'; for (const [w, c] of [[36, 'rgba(255,226,58,.35)'], [18, 'rgba(255,240,150,.8)'], [6, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); for (let i = 1; i < 10; i++) g.lineTo(ax + (bx - ax) * i / 10, ay + (by - ay) * i / 10 + (i % 2 ? -14 : 14)); g.lineTo(bx, by); g.stroke(); } g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; spark(g, bx + Math.cos(a) * (40 + i % 3 * 20), by + Math.sin(a) * (40 + i % 3 * 20), i % 3 ? 4 : 8, i % 2 ? '#ffe23a' : '#ffffff'); }
  g.save(); g.translate(bx + 10, by - 110); g.rotate(.08); tx(g, '-148', 0, 0, HF(40), '#ffe23a', 'center', 6); g.restore();
  g.save(); g.translate(bx - 20, by - 160); g.rotate(-.1); box(g, -110, -26, 220, 52, { edge: '#ffffff', fill: '#ff5aa8', sh: false }); tx(g, 'SUPER HIT!', 0, 2, HF(18), '#ffffff', 'center', 3); g.restore();
  // turn bar and special buttons
  box(g, 20, 16, 300, 62, { edge: '#5ae07a', fill: '#1a1228' }); tx(g, 'YOUR TEAM', 170, 48, HF(14), '#5ae07a', 'center', 3);
  box(g, 960, 16, 300, 62, { edge: '#ff5a7a', fill: '#1a1228' }); tx(g, 'SHADOW PACK', 1110, 48, HF(14), '#ff9aaa', 'center', 3);
  team.forEach((c, i) => { const x = 450 + i * 130, y = 604; const ready = i !== 2; notch(g, x - 4, y - 4, 120, 108, 8, INK); notch(g, x, y, 112, 100, 4, ready ? ELEM[c.el].c : '#4a4060'); g.fillStyle = '#1a1228'; g.fillRect(x + 6, y + 6, 100, 66); const sp = critterSprite(c); g.imageSmoothingEnabled = false; g.drawImage(sp, x + 16, y + 2, 80, 80);
    g.fillStyle = INK; g.fillRect(x + 6, y + 76, 100, 16); g.fillStyle = ready ? '#ffffff' : '#8a80a0'; g.fillRect(x + 8, y + 78, ready ? 96 : 50, 12); if (ready) tx(g, 'TAP!', x + 56, y - 18, HF(12), '#ffffff', 'center', 3); });
  btn(g, 1130, 640, 120, 56, 'x2', '#3a8aff'); btn(g, 30, 640, 140, 56, 'AUTO', '#4ac05a');
}
const SCENES = { sheet, hub, hatch, reveal, breed, appraise, battle };
(async () => { await document.fonts.load('16px "Press Start 2P"'); await document.fonts.load('bold 16px "Pixelify Sans"');
  const g = document.getElementById('cv').getContext('2d'); const s = new URLSearchParams(location.search).get('s') || 'sheet'; g.canvas.width = 1280; g.canvas.height = 720; g.imageSmoothingEnabled = false; SCENES[s](g); window.DONE = true; })();

/* ---------- the tier ladder: one critter of every tier, with its real odds ---------- */
function tiers(g) {
  const bg = g.createLinearGradient(0, 0, 1280, 0); bg.addColorStop(0, '#120c20'); bg.addColorStop(1, '#2a0a1a'); g.fillStyle = bg; g.fillRect(0, 0, 1280, 720); stars(g, 90, 8, 720);
  tx(g, 'NINE TIERS  -  EACH 10x RARER', 640, 40, HF(20), '#ffffff', 'center', 4);
  const bodies = ['ooze', 'beetle', 'stalker', 'raptor', 'drake', 'cobra', 'wraith', 'brute', 'drake'], muts = [0, 0, 0, 0, 0, 4, 2, 6, 5], els = [0, 2, 1, 3, 0, 4, 5, 6, 0];
  for (let t = 0; t < 9; t++) { const c = findTier(t, { body: bodies[t], mut: muts[t], el: els[t] }, 300 + t * 7), T = TIERS[t], x = 16 + t * 140, h = 360 + t * 26, y = 690 - h;
    box(g, x, y, 128, h, { edge: T.c, fill: t >= 6 ? '#0a0410' : '#1a1228', sh: false }); if (T.grad) { g.save(); g.globalAlpha = .25; g.fillStyle = tierFill(g, T, x, 128); g.fillRect(x + 6, y + 6, 116, h - 12); g.restore(); }
    if (t >= 4) rays(g, x + 64, y + 120, T.grad ? T.grad[0] : T.c, 10, 100, t, .25);
    drawCritter(g, c, x + 64, y + 176, 2.5, { auraA: .25 + t * .05 });
    g.font = HF(10); tx(g, T.n, x + 64, y + 204, HF(t === 8 ? 9 : 10), tierFill(g, T, x + 4, 120), 'center', 2, false);
    tx(g, t ? '1 IN' : 'ALMOST', x + 64, y + 230, HF(9), '#c8c0e0', 'center', 0, false); tx(g, t ? fmtOdds(T.at) : 'ALL', x + 64, y + 250, HF(t >= 7 ? 9 : 11), '#ffffff', 'center', 2, false);
    tx(g, c.name, x + 64, y + 282, BF(18), '#ffffff', 'center', 2, false); }
}
function reveal2(g) { reveal(g, findTier(8, { body: 'drake', mut: 5, back: 'bat', horn: 'crown' }, 900)); }
Object.assign(SCENES, { tiers, reveal2 });

/* ---------- the store cover (600x600): the name on top, a Primordial bursting from its egg, the odds ---------- */
function cover(g) {
  const cv = g.canvas; cv.width = cv.height = 600; g.imageSmoothingEnabled = false;
  const T = TIERS[8], bg = g.createRadialGradient(300, 340, 10, 300, 340, 460); bg.addColorStop(0, '#5a1a6a'); bg.addColorStop(.45, '#1e0a2e'); bg.addColorStop(1, '#06030c'); g.fillStyle = bg; g.fillRect(0, 0, 600, 600);
  stars(g, 60, 12, 600, ['#ffffff', '#7affea', '#ffd23f', '#ff7ae0']);
  T.grad.forEach((col, i) => rays(g, 300, 350, col, 8, 560, .2 + i * .78, .16)); rays(g, 300, 350, '#ffffff', 12, 380, .05, .12);
  const hg = g.createRadialGradient(300, 330, 5, 300, 330, 190); hg.addColorStop(0, 'rgba(255,240,210,.75)'); hg.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = hg; g.fillRect(100, 130, 400, 400);
  // two of the team flanking, lit from the middle
  const L = gen(61, { body: 'beast', eyes: 'burn', mouth: 'fangs', horn: 'bull', tail: 'spike', back: 'spines', pat: 'stripes', el: 0, pal: 0, mut: 0 }), Rr = gen(62, { body: 'cobra', eyes: 'slit', mouth: 'fangs', horn: 'crystal', tail: 'stinger', back: 'bat', pat: 'scales', el: 5, pal: 17, mut: 0 });
  drawCritter(g, L, 98, 516, 3); drawCritter(g, Rr, 504, 516, 3, { flip: true });
  // the egg shell below, the Primordial bursting out of it
  const hero = findTier(8, { body: 'drake', mut: 5, back: 'bat', horn: 'crown' }, 900);
  drawCritter(g, hero, 300, 486, 5.4, { auraA: .55 });
  const shell = crunchSmall(64, 26, x => { fp(x, [[2, 4], [10, 0], [16, 7], [24, 1], [32, 8], [40, 1], [48, 7], [56, 0], [62, 4], [58, 18], [48, 25], [16, 25], [6, 18]], '#fff2dc'); fp(x, [[6, 16], [58, 16], [48, 25], [16, 25]], '#e8d8c0'); ell(x, 20, 14, 4, 3, '#ff9ac8'); ell(x, 44, 12, 3, 2.4, '#7affea'); });
  g.drawImage(shell, 300 - 112, 470, 224, 91);
  const R = mulberry(17); for (let i = 0; i < 7; i++) { const a = -Math.PI * (.15 + R() * .7), d = 170 + R() * 60; g.save(); g.translate(300 + Math.cos(a) * d, 360 + Math.sin(a) * d * .7); g.rotate(R() * 3); fp(g, [[-14, 9], [-4, -12], [3, -3], [9, -13], [15, 9]], INK); fp(g, [[-10, 6], [-4, -6], [3, 2], [9, -7], [11, 6]], '#fff2dc'); g.restore(); }
  for (let i = 0; i < 22; i++) spark(g, 40 + R() * 520, 150 + R() * 400, R() < .3 ? 6 : 3, T.grad[i % 6]);
  // the name
  tx(g, 'CRITTER', 300, 52, HF(54), '#ffd23f', 'center', 7); tx(g, 'BREEDER', 300, 118, HF(54), tierFill(g, T, 90, 420), 'center', 7);
  // the tier and the odds
  g.save(); g.translate(300, 186); g.rotate(-.04); box(g, -172, -26, 344, 52, { edge: '#ff3a3a', fill: '#0a0410' }); tx(g, 'PRIMORDIAL!', 0, 2, HF(26), tierFill(g, T, -150, 300), 'center', 4); g.restore();
  g.save(); g.translate(300, 568); box(g, -200, -20, 400, 40, { edge: '#ffffff', fill: '#0a0410' }); tx(g, '1 IN ' + fmtOdds(hero.odds), 0, 2, HF(18), '#ffffff', 'center', 3); g.restore();
}
Object.assign(SCENES, { cover });
