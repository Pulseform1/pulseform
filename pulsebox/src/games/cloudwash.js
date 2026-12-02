/* Cloudwash: a pressure-washing business. Take jobs from the board, from a garden gnome on a mossy patio up to whole
   houses and a mansion, and blast every bit of grime off. Grime comes in kinds: dust and mud come off with anything,
   moss and rust need a tighter, stronger jet, and graffiti needs soap first. Each job lists its parts (roof, walls,
   windows...) and ticks them off as they come clean. Get paid, buy better nozzles and washers, hire help, and grow
   the business. */
const GAME = {
  id: 'cloudwash', title: 'Cloudwash', tagline: 'Blast the grime. Grow the business.',
  font: 'Fredoka One', accent: '#5ad8ff', accent2: '#ffd23f', bg: '#0e2238', noHud: true, noSkins: true, scoreLabel: 'Earnings ($)',
  how: [
    'Pick a job from the board. Hold to spray (mouse, finger, or Space while you aim). The jet cleans where it hits.',
    'Nozzles (keys 1-6): wide ones are gentle and cover lots; narrow ones are strong. Tough grime (moss, rust) needs a strong jet.',
    'Graffiti and the worst stains need SOAP first: soap them, then rinse with any nozzle. Each part ticks off when it is clean.',
    'Finish at 95% or more to get paid (100% and fast pays a bonus). Buy better washers, nozzles and help between jobs.',
  ],
  skins: [{ name: 'Classic', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, R = Math.random;
  const money = v => '$' + Math.round(v).toLocaleString('en-US');
  const SX = 40, SY = 104, SW = 1200, SH = 500, CELL = 4, GW = SW / CELL, GH = SH / CELL;   // the work area and its grime grid
  const DIRT = { dust: { h: .15, c: [150, 130, 100], a: .55, n: 'dust' }, mud: { h: .4, c: [110, 80, 50], a: .85, n: 'mud' }, grime: { h: .6, c: [70, 66, 60], a: .8, n: 'grime' }, oil: { h: 1, c: [40, 36, 40], a: .85, n: 'oil' }, moss: { h: 1.15, c: [70, 110, 40], a: .9, n: 'moss' }, rust: { h: 1.7, c: [150, 70, 30], a: .85, n: 'rust' }, paint: { h: 3.2, c: [220, 60, 160], a: .95, n: 'graffiti' } };
  const NOZ = [
    { k: 'n40', n: '40° FAN', p: .7, r: 46, col: '#ffffff', cost: 0 },
    { k: 'n25', n: '25° FAN', p: 1.1, r: 33, col: '#5cf28a', cost: 0 },
    { k: 'n15', n: '15° JET', p: 1.6, r: 23, col: '#ffd23f', cost: 250 },
    { k: 'turbo', n: 'TURBO', p: 2.3, r: 27, col: '#ff7a3a', cost: 1500 },
    { k: 'n0', n: '0° NEEDLE', p: 3.2, r: 11, col: '#ff4d6d', cost: 700 },
    { k: 'soap', n: 'SOAP', p: 0, r: 52, col: '#c88aff', cost: 400, soap: true },
  ];
  const GUNS = [{ k: 'classic', n: 'Classic', cost: 0, c: ['#ffd23f', '#e8b020'] }, { k: 'chrome', n: 'Chrome', cost: 600, c: ['#f4f8ff', '#8a96a8'] }, { k: 'neon', n: 'Neon', cost: 1500, c: ['#ff3fa8', '#9a2cff'], glow: '#ff5ac8' },
    { k: 'gold', n: 'Solid Gold', cost: 8000, c: ['#fff2a0', '#d89a1a'], glow: '#ffd23f' }, { k: 'cosmic', n: 'Cosmic', cost: 15000, c: ['#3a2a8a', '#0a0a2a'], glow: '#8a7aff', stars: 1 }];
  const FX = [{ k: 'crystal', n: 'Crystal water', cost: 0, d: 'clear and bright' }, { k: 'rainbow', n: 'Rainbow jet', cost: 2000, d: 'every colour at once' }, { k: 'glitter', n: 'Glitter mist', cost: 3500, d: 'sparkles where it lands' },
    { k: 'bubbles', n: 'Bubble party', cost: 5000, d: 'bubbles everywhere' }, { k: 'lava', n: 'Lava hose', cost: 12000, d: 'molten orange (it is still water)' }];
  const PSI = [{ n: 'Starter washer', m: 1, cost: 0 }, { n: 'Pro washer', m: 1.3, cost: 1200 }, { n: 'Industrial washer', m: 1.65, cost: 6000 }, { n: 'Hydro-blaster 9000', m: 2.1, cost: 20000 }];
  const BIZ = [
    { k: 'helper', n: 'Hire an assistant', max: 2, cost: [2500, 12000], d: 'Cleans on his own while you work' },
    { k: 'ads', n: 'Marketing', max: 3, cost: [800, 4000, 15000], d: 'Clients pay 15% more' },
    { k: 'tank', n: 'Bigger pump', max: 2, cost: [1500, 9000], d: 'Every nozzle covers more' },
  ];
  /* ---------- the jobs: the clean picture, the parts, and what grime is on each ---------- */
  // each part: [name, x, y, w, h, dirt, coverage]; drawn by the job's art function in work-area coordinates (0..1200 x 0..500)
  const JOBS = [
    { n: 'Garden Gnome & Patio', pay: 120, par: 45, rep: 0, art: 'patio', parts: [['Patio', 140, 300, 920, 190, 'mud', .9], ['Gnome', 520, 120, 160, 190, 'dust', .95]] },
    { n: 'Driveway', pay: 260, par: 60, rep: 1, art: 'drive', parts: [['Driveway', 60, 180, 1080, 300, 'grime', 1], ['Oil stains', 380, 300, 400, 120, 'oil', .7], ['Kerb', 60, 440, 1080, 40, 'mud', 1]] },
    { n: 'Picket Fence', pay: 380, par: 60, rep: 2, art: 'fence', parts: [['Fence', 40, 120, 1120, 330, 'grime', .95], ['Gate', 520, 110, 160, 350, 'moss', .9]] },
    { n: 'Backyard Deck', pay: 600, par: 75, rep: 3, art: 'deck', parts: [['Deck', 80, 250, 1040, 200, 'moss', .95], ['Steps', 420, 420, 360, 80, 'mud', 1], ['Railings', 80, 120, 1040, 130, 'grime', .8]] },
    { n: 'Family Car', pay: 750, par: 70, rep: 4, art: 'car', parts: [['Body', 150, 170, 900, 230, 'mud', 1], ['Windows', 330, 110, 520, 100, 'dust', .9], ['Wheels', 230, 340, 740, 140, 'grime', .8]] },
    { n: 'Skate Park Ramp', pay: 1300, par: 90, rep: 5, art: 'skate', parts: [['Ramp', 60, 150, 1080, 330, 'grime', .95], ['Graffiti', 330, 220, 540, 170, 'paint', .8]] },
    { n: 'Playground', pay: 1600, par: 90, rep: 6, art: 'play', parts: [['Slide', 120, 110, 420, 360, 'moss', .9], ['Swings', 640, 90, 480, 380, 'rust', .7], ['Ground', 40, 440, 1120, 60, 'mud', 1]] },
    { n: 'Food Truck', pay: 2400, par: 95, rep: 7, art: 'truck', parts: [['Truck', 100, 120, 1000, 300, 'grime', 1], ['Serving hatch', 420, 160, 360, 120, 'oil', .8], ['Wheels', 220, 360, 760, 120, 'mud', .9]] },
    { n: 'Bungalow', pay: 4200, par: 130, rep: 8, art: 'bungalow', parts: [['Roof', 120, 60, 960, 160, 'moss', .95], ['Walls', 160, 210, 880, 270, 'grime', .9], ['Windows', 230, 260, 740, 110, 'dust', .9], ['Garage door', 760, 300, 250, 180, 'rust', .7], ['Graffiti', 220, 380, 260, 90, 'paint', .8]] },
    { n: 'Town Fountain', pay: 5600, par: 120, rep: 10, art: 'fountain', parts: [['Statue', 500, 40, 200, 280, 'moss', .95], ['Basin', 220, 300, 760, 180, 'rust', .7], ['Plaza', 40, 450, 1120, 50, 'grime', 1]] },
    { n: 'Two-Story House', pay: 9000, par: 170, rep: 12, art: 'house2', parts: [['Roof', 220, 20, 760, 120, 'moss', .95], ['Upstairs', 240, 130, 720, 160, 'grime', .9], ['Downstairs', 240, 290, 720, 190, 'grime', .9], ['Windows', 300, 160, 600, 220, 'dust', .7], ['Porch', 470, 360, 260, 120, 'rust', .8], ['Graffiti', 760, 400, 180, 70, 'paint', .8]] },
    { n: 'Hilltop Mansion', pay: 18000, par: 220, rep: 14, art: 'mansion', parts: [['Roofs', 60, 20, 1080, 140, 'moss', .95], ['Facade', 80, 140, 1040, 340, 'grime', .95], ['Columns', 420, 150, 360, 330, 'rust', .7], ['Windows', 120, 180, 960, 200, 'dust', .7], ['Graffiti', 120, 400, 220, 70, 'paint', .8], ['Fountain', 880, 400, 200, 80, 'moss', .9]] },
  ];
  /* ---------- state ---------- */
  let style = { gun: 'classic', fx: 'crystal' }, ownStyle = { classic: 1, crystal: 1 }, shopTab = 'gear', shines = [], glints = [];
  let mode = 'board', J = null, sel = 0, cash = 150, earned = 0, rep = 0, own = { n40: 1, n25: 1 }, psi = 0, biz = {}, noz = 1, t = 0, aim = { x: 640, y: 360 }, spraying = false, keySpray = false;
  let grid = null, hard = null, soapT = null, part = null, totals = null, start = 0, jt = 0, drops = [], msgs = [], done = {}, res = null, partDone = null, helper = null, botT = 0, hiss = 0, img = null, gctx = null, gcan = null, art = null, tough = 0;
  let GRAIN = null, gfull = null, dirt = null, g0 = null, scan = null, sctx = null, simg = null;
  let wet = null, wimg = null, wcan = null, wctx = null, tint = null, solid = null, artSh = null, runs = [], mist = [], bubbles = [], pres = 0, last = null;   // (the washing's look: wet sheen, dirty runoff, mist, soap bubbles, the pump's pressure)
  const SV = () => { const s = K.save; if (!s.cw2) s.cw2 = { cash: 150, earned: 0, rep: 0, own: { n40: 1, n25: 1 }, psi: 0, biz: {}, done: {} }; return s.cw2; };
  const save = () => { Object.assign(SV(), { cash, earned, rep, own, psi, biz, done, style, ownStyle }); K.persist(); };
  const lv = k => biz[k] || 0, say = (s, c = '#fff') => { msgs.push({ s, c, t: 0 }); if (msgs.length > 3) msgs.shift(); };
  /* ---------- building a job: the picture, then the grime over it ---------- */
  function startJob(i) {
    J = JOBS[i]; sel = i; mode = 'job'; jt = 0; drops = []; msgs = []; res = null; tough = 0;
    art = document.createElement('canvas'); art.width = SW; art.height = SH; const ag = art.getContext('2d'); drawArt(ag, J.art);
    const px = ag.getImageData(0, 0, SW, SH).data;
    grid = new Float32Array(GW * GH); hard = new Float32Array(GW * GH); soapT = new Float32Array(GW * GH); part = new Int8Array(GW * GH).fill(-1);
    gcan = document.createElement('canvas'); gcan.width = GW; gcan.height = GH; gctx = gcan.getContext('2d'); img = gctx.createImageData(GW, GH);
    scan = document.createElement('canvas'); scan.width = GW; scan.height = GH; sctx = scan.getContext('2d'); simg = sctx.createImageData(GW, GH);
    // the grime is painted for real, kind by kind, on the object only (not the sky); the grid keeps how much is left of it,
    // and which part each spot belongs to (the last part whose own grime is there)
    dirt = document.createElement('canvas'); dirt.width = SW; dirt.height = SH; const dg = dirt.getContext('2d');
    const tmp = document.createElement('canvas'); tmp.width = SW; tmp.height = SH; const tg = tmp.getContext('2d'), sm = document.createElement('canvas'); sm.width = GW; sm.height = GH; const smg = sm.getContext('2d', { willReadFrequently: true });
    const A = J.parts.map((P, k) => { tg.clearRect(0, 0, SW, SH); tg.save(); tg.beginPath(); tg.rect(P[1], P[2], P[3], P[4]); tg.clip(); paintDirt(tg, P[5], P[1], P[2], P[3], P[4], P[6], i * 97 + k * 13 + 1); tg.restore();
      if (P[5] === 'dust') { const mk = document.createElement('canvas'); mk.width = SW; mk.height = SH; const mg = mk.getContext('2d'); mg.filter = 'blur(14px)'; mg.fillStyle = '#000'; mg.fillRect(P[1] + 10, P[2] + 10, P[3] - 20, P[4] - 20); tg.globalCompositeOperation = 'destination-in'; tg.drawImage(mk, 0, 0); }   // (a haze fades out at its edges)
      tg.globalCompositeOperation = 'destination-in'; tg.drawImage(art, 0, 0); tg.globalCompositeOperation = 'source-over'; dg.drawImage(tmp, 0, 0);
      smg.clearRect(0, 0, GW, GH); smg.drawImage(tmp, 0, 0, GW, GH); return smg.getImageData(0, 0, GW, GH).data; });
    smg.clearRect(0, 0, GW, GH); smg.drawImage(dirt, 0, 0, GW, GH); const all = smg.getImageData(0, 0, GW, GH).data; g0 = new Float32Array(GW * GH);
    for (let i2 = 0; i2 < GW * GH; i2++) { let pi = -1; for (let k = 0; k < A.length; k++) if (A[k][i2 * 4 + 3] > 24) pi = k; const a = all[i2 * 4 + 3] / 255; if (pi < 0 || a < .1) continue;
      grid[i2] = g0[i2] = Math.min(1, a * 1.1); hard[i2] = DIRT[J.parts[pi][5]].h * (.85 + R() * .3); part[i2] = pi; }
    totals = J.parts.map((_, k) => { let n = 0; for (let i2 = 0; i2 < part.length; i2++) if (part[i2] === k) n++; return n; }); partDone = J.parts.map(() => false);
    for (let i2 = 0; i2 < grid.length; i2++) paintCell(i2);
    tint = new Float32Array(GW * GH); solid = new Uint8Array(GW * GH); wet = new Float32Array(GW * GH);
    for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) { const i2 = gy * GW + gx, x = gx * CELL + 2, y = gy * CELL + 2; tint[i2] = .78 + noise(x * .11, y * .13) * .2 + R() * .12; solid[i2] = px[(y * SW + x) * 4 + 3] > 200 ? 1 : 0; }
    for (let i2 = 0; i2 < grid.length; i2++) paintCell(i2);
    wcan = document.createElement('canvas'); wcan.width = GW; wcan.height = GH; wctx = wcan.getContext('2d'); wimg = wctx.createImageData(GW, GH);
    artSh = document.createElement('canvas'); artSh.width = SW + 80; artSh.height = SH + 80; { const sg = artSh.getContext('2d'); sg.shadowColor = 'rgba(10,40,70,.35)'; sg.shadowBlur = 24; sg.shadowOffsetY = 12; sg.drawImage(art, 40, 40); }
    runs = []; mist = []; bubbles = []; pres = 0; last = null;
    gctx.putImageData(img, 0, 0); start = remaining();
    helper = lv('helper') ? { x: 300, y: 300, tx: 300, ty: 300, t: 0 } : null;
    K.sfx(300, .2, 'triangle', .05, 300);
  }
  function noise(x, y) { return (Math.sin(x * 1.7 + Math.sin(y * 1.3)) + Math.sin(y * 2.1 + Math.cos(x * .9)) + 2) / 4 * 1.6; }
  function paintCell(i2) {
    const o = i2 * 4, v = grid[i2]; if (v <= 0 || part[i2] < 0) { img.data[o + 3] = 0; simg.data[o + 3] = 0; return; }
    const left = g0[i2] ? v / g0[i2] : 0; img.data[o] = img.data[o + 1] = img.data[o + 2] = 255; img.data[o + 3] = Math.round(255 * Math.min(1, Math.pow(left, .7) * 1.12));
    simg.data[o] = 246; simg.data[o + 1] = 240; simg.data[o + 2] = 255; simg.data[o + 3] = soapT[i2] > 0 ? Math.round(200 * Math.min(1, soapT[i2] / 2) * Math.min(1, left * 2)) : 0;
  }
  // each kind of grime painted as itself: mud splats, grime washes and drips, oil stains with a sheen, moss on the tops,
  // rust bleeding down, dust as a haze, graffiti as tags with drips (seeded, so a job looks the same each time)
  function paintDirt(g, kind, x, y, w, h, cov, seed) {
    let sd = seed * 7919 + 1; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, area = w * h / 1e5;
    const blob = (cx, cy, rad, c, a) => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rad); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(.7, rgba(c, a * .7)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rad, 0, TAU); g.fill(); };
    const splat = (cx, cy, rad, c, a) => { g.fillStyle = rgba(c, a); g.beginPath(); for (let k = 0; k <= 14; k++) { const t2 = k / 14 * TAU, rr2 = rad * (.7 + r() * .5); g.lineTo(cx + Math.cos(t2) * rr2, cy + Math.sin(t2) * rr2); } g.fill(); for (let k = 0; k < 8; k++) { const t2 = r() * TAU, d = rad * (1.2 + r() * 1.3); g.beginPath(); g.arc(cx + Math.cos(t2) * d, cy + Math.sin(t2) * d, rad * (.06 + r() * .14), 0, TAU); g.fill(); } };
    const streak = (sx, sy, len, wd, c, a) => { const gr = g.createLinearGradient(0, sy, 0, sy + len); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(sx - wd / 2, sy); g.lineTo(sx + wd / 2, sy); g.lineTo(sx + wd * .15, sy + len); g.lineTo(sx - wd * .15, sy + len); g.fill(); };
    const speck = (n, c, a, s0, s1) => { g.fillStyle = rgba(c, a); for (let k = 0; k < n; k++) { g.beginPath(); g.arc(x + r() * w, y + r() * h, s0 + r() * (s1 - s0), 0, TAU); g.fill(); } };
    if (kind === 'dust') { for (let k = 0; k < 70 * area + 14; k++) blob(x + r() * w, y + r() * h, 26 + r() * 60, [156, 134, 104], .3 * cov); speck(500 * area + 60, [120, 100, 75], .5, .6, 1.8); }
    else if (kind === 'mud') { const band = g.createLinearGradient(0, y + h * .45, 0, y + h); band.addColorStop(0, 'rgba(110,80,50,0)'); band.addColorStop(1, `rgba(100,72,44,${.85 * cov})`); g.fillStyle = band; g.fillRect(x, y, w, h); for (let k = 0; k < 26 * area * cov + 8; k++) { const yy = y + h * (1 - Math.pow(r(), 1.6)); splat(x + r() * w, yy, 12 + r() * 30, [96 + r() * 30 | 0, 68 + r() * 18 | 0, 40], .82); } speck(220 * area, [80, 56, 34], .7, 1, 3); }
    else if (kind === 'grime') { g.fillStyle = rgba([78, 72, 64], .36 * cov); g.fillRect(x, y, w, h); for (let k = 0; k < 24 * area + 6; k++) blob(x + r() * w, y + r() * h, 40 + r() * 90, [60, 56, 50], .24); for (let k = 0; k < 40 * area + 8; k++) streak(x + r() * w, y + r() * h * .5, h * (.25 + r() * .6), 3 + r() * 8, [55, 50, 44], .42); speck(300 * area, [40, 38, 34], .45, .6, 2); }
    else if (kind === 'oil') { for (let k = 0; k < 4 + 6 * area; k++) { const cx = x + w * (.15 + r() * .7), cy = y + h * (.2 + r() * .6), rx = 40 + r() * 90, ry = rx * (.45 + r() * .3); g.save(); g.translate(cx, cy); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, 'rgba(20,18,22,.95)'); gr.addColorStop(.75, 'rgba(34,30,36,.85)'); gr.addColorStop(1, 'rgba(34,30,36,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
        for (const [c, f] of [['rgba(120,60,200,.25)', .78], ['rgba(40,160,180,.22)', .7], ['rgba(200,170,40,.18)', .62]]) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.arc(-rx * .1, -rx * .1, rx * f, 0, TAU); g.stroke(); } g.restore(); } }
    else if (kind === 'moss') { for (let k = 0; k < 60 * area * cov + 14; k++) { const cx = x + r() * w, cy = y + h * Math.pow(r(), 1.8), rad = 8 + r() * 22, c = [60 + r() * 30 | 0, 100 + r() * 40 | 0, 34 + r() * 16 | 0]; for (let q = 0; q < 6; q++) blob(cx + (r() - .5) * rad * 2, cy + (r() - .5) * rad, rad * (.5 + r() * .6), c, .85); g.fillStyle = 'rgba(150,200,90,.6)'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(cx + (r() - .5) * rad * 1.6, cy - rad * .3 + (r() - .5) * rad * .6, 2 + r() * 3, 0, TAU); g.fill(); } }
      g.fillStyle = rgba([70, 110, 44], .35 * cov); g.fillRect(x, y, w, h * .35); }
    else if (kind === 'rust') { for (let k = 0; k < 14 * area * cov + 6; k++) { const cx = x + r() * w, cy = y + r() * h * .7, rad = 10 + r() * 26; splat(cx, cy, rad, [150 + r() * 30 | 0, 70 + r() * 20 | 0, 28], .8); for (let q = 0; q < 3; q++) streak(cx + (r() - .5) * rad, cy, h * (.2 + r() * .5), 4 + r() * 7, [160, 76, 30], .7); } speck(160 * area, [120, 50, 20], .7, 1, 2.5); }
    else if (kind === 'paint') { const words = ['ZAP', 'WOW', 'YO!', 'KRZ', 'BAM', 'OKO', 'ZIG'], cols = ['#ff3fa8', '#3fd8ff', '#ffe03a', '#8a5cff', '#5cff8a'];
      g.fillStyle = 'rgba(40,30,40,.25)'; for (let k = 0; k < 120 * area; k++) { g.beginPath(); g.arc(x + r() * w, y + r() * h, .8 + r() * 1.6, 0, TAU); g.fill(); }
      const n = Math.max(1, Math.round(w / 220)); for (let k = 0; k < n; k++) { const wd = words[(seed + k) % words.length], c = cols[(seed + k * 2) % cols.length], fs = Math.min(h * .78, w / n * .42), cx = x + w * (k + .5) / n, cy = y + h * .5;
        g.save(); g.translate(cx, cy); g.rotate((r() - .5) * .25); g.font = `${fs}px "Fredoka One", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
        g.strokeStyle = '#1a1420'; g.lineWidth = fs * .16; g.strokeText(wd, 0, 0); g.fillStyle = c; g.fillText(wd, 0, 0); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillText(wd, -fs * .04, -fs * .05);
        g.fillStyle = c; for (let q = 0; q < 7; q++) { const dx = (r() - .5) * fs * 1.6, dl = fs * (.2 + r() * .45); g.fillRect(dx, fs * .3, fs * .05, dl); g.beginPath(); g.arc(dx + fs * .025, fs * .3 + dl, fs * .045, 0, TAU); g.fill(); } g.restore(); } }
  }
  const remaining = () => { let s = 0; for (let i2 = 0; i2 < grid.length; i2++) s += grid[i2]; return s; };
  const pct = () => start ? cl(1 - remaining() / start, 0, 1) : 1;
  function partPct(k) { let a = 0, n = 0; for (let i2 = 0; i2 < part.length; i2++) if (part[i2] === k) { n++; if (grid[i2] <= .04) a++; } return n ? a / n : 1; }
  /* ---------- spraying ---------- */
  function spray(x, y, N, dt, power) {
    const wx = x - SX, wy = y - SY, r = N.r * (1 + lv('tank') * .15), gx0 = Math.max(0, Math.floor((wx - r) / CELL)), gx1 = Math.min(GW - 1, Math.ceil((wx + r) / CELL)), gy0 = Math.max(0, Math.floor((wy - r) / CELL)), gy1 = Math.min(GH - 1, Math.ceil((wy + r) / CELL));
    let cleaned = 0, blocked = 0;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const i2 = gy * GW + gx, dd = Math.hypot(gx * CELL + 2 - wx, gy * CELL + 2 - wy); if (dd > r) continue;
      if (wet && solid[i2] && !N.soap) wet[i2] = Math.min(1, wet[i2] + dt * 6);
      if (grid[i2] <= 0) continue;
      const fall = Math.sqrt(1 - dd / r);
      if (N.soap) { soapT[i2] = 12; paintCell(i2); continue; }
      const h = hard[i2] * (soapT[i2] > 0 ? .3 : 1), rate = (power - h) * 5.5 * fall;
      if (rate <= 0) { blocked++; continue; }
      const before = grid[i2]; grid[i2] = Math.max(0, grid[i2] - rate * dt); cleaned += before - grid[i2]; paintCell(i2);
      if (before > .2 && grid[i2] <= .2 && runs.length < 70 && R() < .08) { const D2 = DIRT[J.parts[part[i2]][5]].c; runs.push({ x: SX + gx * CELL, y: SY + gy * CELL, y0: SY + gy * CELL, v: 30 + R() * 40, t: 0, c: `rgba(${D2[0] * .8 | 0},${D2[1] * .8 | 0},${D2[2] * .8 | 0},` }); }
    }
    return { cleaned, blocked };
  }
  function checkParts() {
    J.parts.forEach((P, k) => { if (!partDone[k] && partPct(k) >= .985) { partDone[k] = true; for (let i2 = 0; i2 < part.length; i2++) if (part[i2] === k) { grid[i2] = 0; paintCell(i2); } say(P[0] + ' clean! ✓', '#5cf28a'); shines.push({ x: SX + P[1], y: SY + P[2], w: P[3], h: P[4], t: 0 }); for (let q = 0; q < 14; q++) glints.push({ x: SX + P[1] + R() * P[3], y: SY + P[2] + R() * P[4], t: -R() * .8, s: 6 + R() * 10 }); K.chime(659, [0, 4, 7]); K.burst(SX + P[1] + P[3] / 2, SY + P[2] + P[4] / 2, ['#fff', '#5ad8ff', '#ffd23f'], 30, 380, { life: .7 }); } });
    if (partDone.every(Boolean) && mode === 'job') finish(true);
  }
  function finish(auto) {
    const p = pct(); if (!auto && p < .95) { say('Get it to 95% first', '#ff8a8a'); return; }
    const fast = jt < J.par, perfect = p >= .999, repeat = done[sel], base = J.pay * (repeat ? .6 : 1) * (1 + lv('ads') * .15);
    const pay = Math.round(base * (perfect ? 1 : p) + (perfect && fast ? base * .3 : 0)), stars = 1 + (perfect ? 1 : 0) + (perfect && fast ? 1 : 0);
    cash += pay; earned += pay; if (!repeat) rep += stars; else rep += perfect ? 1 : 0; done[sel] = Math.max(done[sel] || 0, stars); res = { pay, stars, fast, perfect, repeat }; mode = 'result'; save();
    K.chime(523, [0, 4, 7, 12, 16]); K.burst(640, 300, ['#5ad8ff', '#ffd23f', '#fff'], 70, 560); K.shake(5);
  }
  /* ---------- input ---------- */
  const btn = {}, inR = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  GAME.down = (x, y) => { K.audio && K.audio(); for (const k in btn) if (inR(btn[k], x, y)) return press(k); if (mode === 'job') { aim.x = x; aim.y = y; spraying = true; } };
  GAME.move = (x, y) => { aim.x = x; aim.y = y; };
  GAME.up = () => { spraying = false; };
  GAME.key = (c, d) => {
    if (mode === 'job') { if (c === 'Space') keySpray = d; if (!d) return; const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 }[c]; if (n != null) pickNoz(n); if (c === 'Enter') finish(false); return; }
    if (d && c === 'Enter') { if (mode === 'result') press('board'); else if (mode === 'board') press('go'); }
  };
  function pickNoz(i) { if (!own[NOZ[i].k]) { say(NOZ[i].n + ' not owned yet: buy it at the shop', '#ff8a8a'); return; } noz = i; K.sfx(600, .05, 'square', .05); }
  function press(k) {
    if (k.startsWith('job')) { const i = +k.slice(3); if (rep < JOBS[i].rep) { say(`Needs ${JOBS[i].rep}★ reputation`, '#ff8a8a'); return; } sel = i; K.sfx(600, .05, 'triangle', .05); return; }
    if (k === 'go') { if (rep < JOBS[sel].rep) return; return startJob(sel); }
    if (k.startsWith('nz')) { const i = +k.slice(2); if (mode === 'job') return pickNoz(i); const N = NOZ[i]; if (own[N.k]) return; if (cash < N.cost) { say('Not enough cash', '#ff8a8a'); return; } cash -= N.cost; own[N.k] = 1; K.chime(660, [0, 4, 7]); save(); return; }
    if (k === 'psi') { const P = PSI[psi + 1]; if (!P) return; if (cash < P.cost) { say('Not enough cash', '#ff8a8a'); return; } cash -= P.cost; psi++; K.chime(660, [0, 4, 7]); save(); return; }
    if (k.startsWith('bz')) { const B = BIZ[+k.slice(2)], l = lv(B.k); if (l >= B.max) return; if (cash < B.cost[l]) { say('Not enough cash', '#ff8a8a'); return; } cash -= B.cost[l]; biz[B.k] = l + 1; K.chime(660, [0, 4, 7]); save(); return; }
    if (k === 'tabgear' || k === 'tabstyle') { shopTab = k.slice(3); K.sfx(600, .05, 'triangle', .05); return; }
    if (k.startsWith('sg') || k.startsWith('sf')) { const L = k.startsWith('sg') ? GUNS : FX, it = L[+k.slice(2)], slot = k.startsWith('sg') ? 'gun' : 'fx';
      if (!ownStyle[it.k]) { if (cash < it.cost) { say('Not enough cash', '#ff8a8a'); return; } cash -= it.cost; ownStyle[it.k] = 1; K.chime(784, [0, 4, 7, 12]); K.burst(1030, 300, ['#ffd23f', '#5ad8ff', '#fff'], 30, 300); }
      style[slot] = it.k; save(); K.sfx(700, .06, 'triangle', .05); return; }
    if (k === 'finish') return finish(false);
    if (k === 'quit') { mode = 'board'; J = null; return; }
    if (k === 'board') { mode = 'board'; J = null; if (Object.keys(done).length >= JOBS.length && !SV().ended) { SV().ended = 1; save(); K.score = Math.round(earned); K.over({ title: 'Cloudwash empire!', text: `Every client is sparkling. Earned ${money(earned)}.` }); } return; }
    if (k === 'retire') { K.score = Math.round(earned); K.over({ title: 'Sold the business', text: `Earned ${money(earned)} · ${rep}★ reputation` }); return; }
  }
  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    const S = SV(); cash = S.cash; earned = S.earned || 0; rep = S.rep || 0; own = { ...S.own }; psi = S.psi || 0; biz = { ...(S.biz || {}) }; done = { ...(S.done || {}) }; style = { gun: 'classic', fx: 'crystal', ...(S.style || {}) }; ownStyle = { classic: 1, crystal: 1, ...(S.ownStyle || {}) }; mode = 'board'; J = null; msgs = []; noz = 1;
    sel = Math.max(0, JOBS.findIndex((j, i) => !done[i] && rep >= j.rep)); if (sel < 0) sel = 0;
    if (K.bot) { own = { n40: 1, n25: 1, n15: 1, turbo: 1, n0: 1, soap: 1 }; psi = 2; startJob([8, 4, 5, 11, 10][Math.floor(R() * 5)]); }
  };
  GAME.update = dt => {
    t += dt; for (const m of msgs) m.t += dt; msgs = msgs.filter(m => m.t < 2.6);
    if (mode !== 'job') return;
    jt += dt;
    for (let i2 = 0; i2 < soapT.length; i2++) if (soapT[i2] > 0) { soapT[i2] -= dt; if (soapT[i2] <= 0) paintCell(i2); }
    const N = NOZ[noz], on = (spraying || keySpray) && aim.y > SY - 10 && aim.y < SY + SH + 10, power = N.p * PSI[psi].m;
    pres = cl(pres + (on ? dt * 7 : -dt * 9), 0, 1);
    if (on) {
      const rr0 = N.r * (1 + lv('tank') * .15), from = last || aim, dist = Math.hypot(aim.x - from.x, aim.y - from.y), steps = Math.max(1, Math.min(12, Math.ceil(dist / (rr0 * .45)))); let r = { cleaned: 0, blocked: 0 };
      for (let k = 1; k <= steps; k++) { const q = spray(lp(from.x, aim.x, k / steps), lp(from.y, aim.y, k / steps), N, dt * (.35 + .65 * pres) / steps, power); r.cleaned += q.cleaned; r.blocked = Math.max(r.blocked, q.blocked); }
      last = { x: aim.x, y: aim.y };
      if (style.fx === 'glitter' && !N.soap) for (let k = 0; k < 2; k++) glints.push({ x: aim.x + (R() - .5) * rr0 * 2, y: aim.y + (R() - .5) * rr0 * 1.4, t: 0, s: 4 + R() * 6, small: 1 });
      if (style.fx === 'bubbles' && bubbles.length < 220) for (let k = 0; k < 2; k++) bubbles.push({ x: aim.x + (R() - .5) * rr0 * 2, y: aim.y + (R() - .5) * rr0 * 1.4, r: 3 + R() * 9, t: 0, life: 1 + R() * 1.6 });
      for (let k = 0; k < (N.soap ? 1 : 3 + psi); k++) { const a = R() * TAU, sp = (N.soap ? 40 : 120 + N.p * 60) * (.4 + R() * .6); mist.push({ x: aim.x + Math.cos(a) * rr0 * .5, y: aim.y + Math.sin(a) * rr0 * .35, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * .6 - 40, t: 0, s: 6 + R() * 12, h: R() * 360 }); }
      if (N.soap && bubbles.length < 160) for (let k = 0; k < 3; k++) bubbles.push({ x: aim.x + (R() - .5) * rr0 * 1.6, y: aim.y + (R() - .5) * rr0 * 1.2, r: 3 + R() * 7, t: 0, life: 1.5 + R() * 2 });
      if (r.blocked > 6 && r.cleaned < .02) { tough += dt; if (tough > .6) { tough = -2; say(N.soap ? '' : 'Too tough for this nozzle! Try a stronger one, or SOAP first.', '#ffb36a'); } }
      if ((hiss -= dt) <= 0) { hiss = .09; K.noise(.11, .025, N.soap ? 1600 : 3000 + N.p * 400); }
      for (let k = 0; k < 3; k++) drops.push({ x: aim.x + (R() - .5) * N.r, y: aim.y + (R() - .5) * N.r * .6, vx: (R() - .5) * 220, vy: -R() * 180, t: 0, c: N.soap ? '#e8d8ff' : r.cleaned > .01 ? '#8a7a5a' : '#dff4ff' });
    } else last = null;
    for (const m of mist) { m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt; m.vx *= .94; m.vy = m.vy * .94 + 30 * dt; m.s += dt * 40; } mist = mist.filter(m => m.t < .55); if (mist.length > 220) mist.splice(0, mist.length - 220);
    for (const b of bubbles) { b.t += dt; b.y += 6 * dt; } bubbles = bubbles.filter(b => b.t < b.life);
    for (const q of shines) q.t += dt; shines = shines.filter(q => q.t < 1.1); for (const q of glints) q.t += dt; glints = glints.filter(q => q.t < 1); if (glints.length > 160) glints.splice(0, glints.length - 160);
    for (const u2 of runs) { u2.t += dt; u2.y += u2.v * dt; u2.v *= .995; } runs = runs.filter(u2 => u2.t < 2.4 && u2.y < SY + SH);
    // the wet sheen dries off
    if (wet) { const d = wimg.data; for (let i2 = 0; i2 < wet.length; i2++) { if (wet[i2] > 0) wet[i2] = Math.max(0, wet[i2] - dt * .28); const o = i2 * 4, w = wet[i2]; d[o] = 18; d[o + 1] = 40; d[o + 2] = 70; d[o + 3] = w * 70; } wctx.putImageData(wimg, 0, 0); }
    if (helper) {   // the assistant: walks to the dirtiest spot near him and works on it with a 25° fan
      helper.t -= dt; if (helper.t <= 0) { helper.t = 2.5; let best = null, bv = 0; for (let k = 0; k < 40; k++) { const i2 = Math.floor(R() * grid.length); if (grid[i2] > bv && hard[i2] < 1.2 * PSI[psi].m) { bv = grid[i2]; best = i2; } } if (best != null) { helper.tx = SX + (best % GW) * CELL; helper.ty = SY + Math.floor(best / GW) * CELL; } }
      helper.x += (helper.tx - helper.x) * Math.min(1, dt * 2); helper.y += (helper.ty - helper.y) * Math.min(1, dt * 2);
      spray(helper.x, helper.y, NOZ[1], dt * (.35 + lv('helper') * .25), NOZ[1].p * PSI[psi].m);
    }
    for (const d of drops) { d.t += dt; d.vy += 600 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } drops = drops.filter(d => d.t < .6); if (drops.length > 300) drops.splice(0, drops.length - 300);
    gctx.putImageData(img, 0, 0);
    if (Math.floor(jt * 4) !== Math.floor((jt - dt) * 4)) checkParts();
  };
  // the attract demo: picks a sensible nozzle for whatever is in front of it and sweeps the dirt
  GAME.bot = dt => {
    if (mode === 'result') { if ((botT -= dt) <= 0) startJob([8, 4, 5, 11, 10][Math.floor(R() * 5)]); return; }
    if (mode !== 'job') return;
    if ((botT -= dt) <= 0) {
      botT = .5; let best = -1, bv = 0;
      for (let k = 0; k < 120; k++) { const i2 = Math.floor(R() * grid.length); if (grid[i2] > bv) { bv = grid[i2]; best = i2; } }
      if (best < 0) { for (let i2 = 0; i2 < grid.length; i2++) if (grid[i2] > 0) { best = i2; break; } }
      if (best < 0) { finish(true); botT = 3; return; }
      const h = hard[best]; noz = h > 2.5 ? (soapT[best] > 0 ? 3 : 5) : h > 1.3 ? 3 : h > .6 ? 2 : 1;
      GAME.bot.tx = SX + (best % GW) * CELL; GAME.bot.ty = SY + Math.floor(best / GW) * CELL;
    }
    const tx2 = GAME.bot.tx || 640, ty2 = GAME.bot.ty || 360; aim.x += (tx2 + Math.sin(t * 9) * 30 - aim.x) * Math.min(1, dt * 5); aim.y += (ty2 + Math.cos(t * 7) * 20 - aim.y) * Math.min(1, dt * 5); spraying = true;
    if (pct() > .985) { mode === 'job' && finish(true); botT = 3; }
  };
  /* ---------- drawing ---------- */
  function tx(g, s, x, y, font, c, al = 'center', st) { g.font = font; g.textAlign = al; g.textBaseline = 'middle'; if (st) { g.lineWidth = st; g.strokeStyle = 'rgba(0,0,0,.5)'; g.strokeText(s, x, y); } g.fillStyle = c; g.fillText(s, x, y); }
  const F = (px, w = 800) => `${w} ${px}px Nunito, sans-serif`, D = px => `${px}px "Fredoka One", sans-serif`;
  function rr(g, x, y, w, h, r, fill, stroke, lw = 2) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
  function button(g, k, x, y, w, h, label, col, sub, tc = '#0e2238') { btn[k] = { x, y, w, h }; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(x, y + 5, w, h, 14); g.fill(); rr(g, x, y, w, h, 14, col); tx(g, label, x + w / 2, y + h / 2 + (sub ? -9 : 1), D(h > 64 ? 26 : 19), tc); if (sub) tx(g, sub, x + w / 2, y + h / 2 + 15, F(12), tc); }
  // the clean pictures: everything drawn here gets grime on it (anything with alpha), sky and grass are drawn separately
  function drawArt(g, k) {
    const box = (x, y, w, h, c, r = 4) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); if (typeof c !== 'string' || c.startsWith('rgba')) return; const sh = g.createLinearGradient(0, y, 0, y + h); sh.addColorStop(0, 'rgba(255,255,255,.2)'); sh.addColorStop(.25, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = sh; g.fill(); g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 1.5; g.stroke(); },
      circ = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); const hl = g.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r); hl.addColorStop(0, 'rgba(255,255,255,.3)'); hl.addColorStop(.6, 'rgba(255,255,255,0)'); hl.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = hl; g.fill(); };
    const lines = (x, y, w, h, step, a = .08, vert = false) => { g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = 2; g.beginPath(); if (vert) for (let xx = x + step; xx < x + w; xx += step) { g.moveTo(xx, y); g.lineTo(xx, y + h); } else for (let yy = y + step; yy < y + h; yy += step) { g.moveTo(x, yy); g.lineTo(x + w, yy); } g.stroke(); };
    const grain = (x, y, w, h, n = 6) => { g.strokeStyle = 'rgba(90,50,20,.18)'; g.lineWidth = 1.2; for (let k = 0; k < n; k++) { const yy = y + h * (k + .5) / n; g.beginPath(); g.moveTo(x + 4, yy); g.bezierCurveTo(x + w * .3, yy + 2, x + w * .6, yy - 2, x + w - 4, yy + 1); g.stroke(); } };
    const win = (x, y, w, h) => { box(x - 6, y - 6, w + 12, h + 12, '#f2f2f2', 3); const gl = g.createLinearGradient(x, y, x + w, y + h); gl.addColorStop(0, '#bfe6fa'); gl.addColorStop(.5, '#7cc2e8'); gl.addColorStop(1, '#5aa6d4'); g.fillStyle = gl; g.fillRect(x, y, w, h);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.moveTo(x + w * .1, y + h); g.lineTo(x + w * .45, y); g.lineTo(x + w * .6, y); g.lineTo(x + w * .25, y + h); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(x + w * .55, y + h); g.lineTo(x + w * .85, y); g.lineTo(x + w * .92, y); g.lineTo(x + w * .62, y + h); g.fill(); g.restore();
      g.fillStyle = '#f2f2f2'; g.fillRect(x + w / 2 - 3, y, 6, h); g.fillRect(x, y + h / 2 - 3, w, 6); box(x - 12, y + h + 4, w + 24, 10, '#e6e2da', 2); };
    const roof = (x0, x1, yb, yt, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x0, yb); g.lineTo((x0 + x1) / 2, yt); g.lineTo(x1, yb); g.fill(); g.save(); g.clip(); const sh = g.createLinearGradient(0, yt, 0, yb); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(0,0,0,.12)'); g.fillStyle = sh; g.fillRect(x0, yt, x1 - x0, yb - yt);
      g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2; let row = 0; for (let y = yt + 14; y < yb; y += 14, row++) { const k2 = (y - yt) / (yb - yt), hw = (x1 - x0) / 2 * k2; g.beginPath(); g.moveTo((x0 + x1) / 2 - hw, y); g.lineTo((x0 + x1) / 2 + hw, y); g.stroke(); g.lineWidth = 1.2; g.beginPath(); for (let xx = x0 + (row % 2) * 16; xx < x1; xx += 32) { g.moveTo(xx, y - 14); g.lineTo(xx, y); } g.stroke(); g.lineWidth = 2; }
      g.restore(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 6; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 + 10, yb - 4); g.lineTo((x0 + x1) / 2, yt + 2); g.lineTo(x1 - 10, yb - 4); g.stroke(); };
    if (k === 'patio') { for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) box(150 + c * 102, 300 + r * 47, 98, 43, ['#d8c8b0', '#cdbca2', '#e2d4bf'][(r + c) % 3], 3); for (let c = 0; c < 9; c++) for (let r2 = 0; r2 < 4; r2++) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(156 + c * 102, 306 + r2 * 47, 30, 4); } box(560, 260, 80, 50, '#3a8a3a', 20); box(570, 190, 60, 80, '#3a6ad8', 10); circ(600, 175, 26, '#f2d0b0'); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(574, 182); g.quadraticCurveTo(600, 240, 626, 182); g.fill(); g.fillStyle = '#e8343a'; g.beginPath(); g.moveTo(570, 162); g.lineTo(600, 100); g.lineTo(630, 162); g.fill(); circ(588, 170, 3, '#1a1a1a'); circ(612, 170, 3, '#1a1a1a'); circ(600, 180, 6, '#e8a080'); }
    if (k === 'drive') { box(60, 180, 1080, 300, '#c8c4bc', 6); g.fillStyle = 'rgba(0,0,0,.04)'; for (let q = 0; q < 900; q++) g.fillRect(60 + (q * 97 % 1080), 180 + (q * 61 % 300), 2, 2); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(300, 200); g.lineTo(330, 260); g.lineTo(320, 320); g.moveTo(870, 400); g.lineTo(900, 350); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 3; for (let x = 200; x < 1140; x += 180) { g.beginPath(); g.moveTo(x, 180); g.lineTo(x, 480); g.stroke(); } box(60, 440, 1080, 40, '#9a968e', 2); }
    if (k === 'fence') { for (let x = 50; x < 1150; x += 56) { if (x > 510 && x < 690) continue; box(x, 140, 40, 300, '#f4f0e8', 4); g.strokeStyle = 'rgba(120,100,70,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 12, 150); g.lineTo(x + 14, 430); g.moveTo(x + 27, 150); g.lineTo(x + 25, 430); g.stroke(); g.fillStyle = '#f4f0e8'; g.beginPath(); g.moveTo(x, 142); g.lineTo(x + 20, 118); g.lineTo(x + 40, 142); g.fill(); } box(40, 210, 1120, 22, '#ece6d8', 2); box(40, 360, 1120, 22, '#ece6d8', 2); box(520, 120, 160, 330, '#f8f4ec', 6); g.strokeStyle = '#d8d0c0'; g.lineWidth = 6; g.beginPath(); g.moveTo(530, 130); g.lineTo(670, 440); g.stroke(); circ(660, 290, 7, '#c8a040'); }
    if (k === 'deck') { for (let i = 0; i < 9; i++) { box(80, 260 + i * 20, 1040, 17, ['#c8905a', '#be8650', '#d29a64'][i % 3], 2); grain(80, 260 + i * 20, 1040, 17, 2); for (let x = 140 + (i % 2) * 90; x < 1120; x += 180) { g.fillStyle = 'rgba(60,40,20,.5)'; g.fillRect(x, 266 + i * 20, 3, 3); } } for (let x = 90; x < 1120; x += 70) box(x, 130, 14, 130, '#b07a48', 2); box(80, 120, 1040, 18, '#c08a58', 3); box(80, 196, 1040, 12, '#c08a58', 2); for (let i = 0; i < 3; i++) box(420 + i * 30, 430 + i * 22, 360 - i * 60, 22, '#c08a58', 2); }
    if (k === 'car') { box(150, 230, 900, 150, '#d8343a', 40); g.fillStyle = '#d8343a'; g.beginPath(); g.moveTo(320, 232); g.lineTo(400, 120); g.lineTo(800, 120); g.lineTo(880, 232); g.fill(); box(410, 132, 180, 92, '#8ad0f0', 6); box(610, 132, 180, 92, '#8ad0f0', 6); for (const wx of [330, 870]) { circ(wx, 390, 72, '#2a2a2a'); circ(wx, 390, 40, '#c8c8d0'); circ(wx, 390, 12, '#5a5a62'); } box(1010, 270, 40, 30, '#ffd23f', 8); box(150, 280, 34, 26, '#ff7a3a', 8); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(600, 132); g.lineTo(600, 370); g.moveTo(400, 236); g.lineTo(400, 360); g.moveTo(800, 236); g.lineTo(800, 360); g.stroke(); box(540, 262, 40, 8, '#b8b8c0', 3); box(740, 262, 40, 8, '#b8b8c0', 3); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(190, 250, 820, 6); box(140, 350, 120, 22, '#9a9aa2', 8); box(940, 350, 120, 22, '#9a9aa2', 8); }
    if (k === 'skate') { g.fillStyle = '#b8b8c0'; g.beginPath(); g.moveTo(60, 480); g.lineTo(60, 170); g.quadraticCurveTo(160, 470, 400, 470); g.lineTo(800, 470); g.quadraticCurveTo(1040, 470, 1140, 170); g.lineTo(1140, 480); g.fill(); box(40, 150, 60, 20, '#8a8a92', 2); box(1100, 150, 60, 20, '#8a8a92', 2); box(400, 455, 400, 25, '#a8a8b0', 2); g.strokeStyle = '#d8dce4'; g.lineWidth = 8; g.beginPath(); g.moveTo(40, 168); g.lineTo(104, 168); g.moveTo(1096, 168); g.lineTo(1160, 168); g.stroke(); lines(60, 180, 1080, 300, 120, .06, true); for (let x = 340; x < 860; x += 40) box(x, 230 + Math.sin(x) * 10, 30, 30, 'rgba(184,184,192,1)', 2); box(330, 220, 540, 170, '#b8b8c0', 8); }
    if (k === 'play') { box(140, 120, 26, 340, '#3a8ad8', 4); box(240, 120, 26, 340, '#3a8ad8', 4); box(130, 120, 150, 24, '#ffd23f', 6); g.strokeStyle = '#ff5a3a'; g.lineWidth = 34; g.lineCap = 'round'; g.beginPath(); g.moveTo(270, 150); g.quadraticCurveTo(420, 260, 520, 440); g.stroke(); g.lineCap = 'butt'; g.strokeStyle = '#8a8a92'; g.lineWidth = 12; g.beginPath(); g.moveTo(660, 460); g.lineTo(720, 100); g.lineTo(1040, 100); g.lineTo(1100, 460); g.stroke(); g.lineWidth = 4; for (const sx of [800, 960]) { g.beginPath(); g.moveTo(sx - 20, 104); g.lineTo(sx - 20, 330); g.moveTo(sx + 20, 104); g.lineTo(sx + 20, 330); g.stroke(); box(sx - 34, 328, 68, 14, '#5a3a2a', 3); } box(40, 450, 1120, 50, '#c8a878', 2); }
    if (k === 'truck') { box(100, 140, 760, 260, '#f2f2f2', 16); box(860, 200, 240, 200, '#ffd23f', 18); box(900, 220, 150, 90, '#8ad0f0', 8); box(420, 170, 360, 110, '#3a3a42', 6); box(400, 280, 400, 16, '#c8c8d0', 2); box(130, 300, 280, 40, '#ff5a7a', 6); for (const wx of [280, 940]) { circ(wx, 410, 62, '#2a2a2a'); circ(wx, 410, 30, '#c8c8d0'); } box(100, 120, 760, 26, '#ff5a7a', 8); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff5a7a'; g.beginPath(); g.moveTo(400 + i * 44, 140); g.lineTo(444 + i * 44, 140); g.lineTo(436 + i * 44, 168); g.lineTo(408 + i * 44, 168); g.fill(); } box(140, 180, 220, 90, '#2a2a32', 8); g.fillStyle = '#ffd23f'; g.font = '28px "Fredoka One", sans-serif'; g.textAlign = 'center'; g.fillText('TACOS', 250, 215); g.fillStyle = '#f2f2f2'; g.font = '16px Nunito, sans-serif'; g.fillText('fresh · fast · tasty', 250, 248); }
    if (k === 'fountain') { box(40, 450, 1120, 50, '#c8c0b0', 2); g.fillStyle = '#b8b4ac'; g.beginPath(); g.ellipse(600, 400, 380, 80, 0, 0, TAU); g.fill(); box(220, 330, 760, 80, '#c8c4bc', 20); box(550, 200, 100, 140, '#bab6ae', 10); circ(600, 150, 48, '#c8c4bc'); box(560, 80, 80, 90, '#c8c4bc', 30); circ(600, 60, 28, '#c8c4bc'); box(520, 170, 160, 30, '#bab6ae', 8); lines(220, 330, 760, 80, 40, .1); lines(220, 330, 760, 80, 95, .1, true); lines(40, 450, 1120, 50, 80, .1, true); }
    if (k === 'bungalow') { box(160, 200, 880, 280, '#f0e2c8', 4); lines(160, 200, 880, 280, 16, .07); roof(110, 1090, 210, 50, '#a8483a'); win(240, 260, 140, 100); win(440, 260, 140, 100); box(600, 280, 110, 200, '#7a4a2a', 6); circ(690, 380, 6, '#ffd23f'); box(770, 300, 230, 180, '#d8d4cc', 6); g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 3; for (let y = 330; y < 480; y += 30) { g.beginPath(); g.moveTo(770, y); g.lineTo(1000, y); g.stroke(); } box(820, 110, 60, 80, '#8a5a4a', 3); }
    if (k === 'house2') { box(240, 130, 720, 350, '#d8e6f2', 4); lines(240, 130, 720, 350, 14, .07); roof(200, 1000, 140, 10, '#5a5a6a'); box(240, 280, 720, 12, '#c8d6e2', 1); for (const [x, y] of [[300, 170], [470, 170], [640, 170], [810, 170], [300, 330], [810, 330]]) win(x, y, 100, 80); box(470, 360, 260, 30, '#f2f2f2', 4); box(560, 330, 80, 150, '#3a6a8a', 6); for (const x of [480, 700]) box(x, 380, 16, 100, '#f2f2f2', 3); box(470, 470, 260, 14, '#c8c8c8', 2); box(840, 40, 50, 80, '#8a5a4a', 3); }
    if (k === 'mansion') { box(80, 150, 1040, 330, '#f2ead8', 4); for (let yy = 160; yy < 480; yy += 20) for (let xx = 80 + ((yy / 20) % 2) * 30; xx < 1120; xx += 60) { g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1.5; g.strokeRect(xx, yy, 60, 20); } roof(60, 420, 160, 30, '#4a5a6a'); roof(780, 1140, 160, 30, '#4a5a6a'); roof(380, 820, 150, 20, '#4a5a6a'); for (let i = 0; i < 4; i++) { box(440 + i * 100, 160, 34, 320, '#fbf6ea', 4); box(432 + i * 100, 156, 50, 16, '#e8e0cc', 2); } for (const [x, y] of [[130, 190], [260, 190], [130, 300], [260, 300], [860, 190], [990, 190], [860, 300], [990, 300]]) win(x, y, 80, 80); box(565, 330, 70, 150, '#6a3a2a', 8); g.fillStyle = '#c8c4bc'; g.beginPath(); g.ellipse(980, 455, 100, 26, 0, 0, TAU); g.fill(); box(965, 400, 30, 50, '#bab6ae', 6); }
  }
  const THUMB = {};
  function jobThumb(i) { if (THUMB[i]) return THUMB[i]; const big = document.createElement('canvas'); big.width = SW; big.height = SH; drawArt(big.getContext('2d'), JOBS[i].art); const c = document.createElement('canvas'); c.width = 320; c.height = 124; const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(big, 0, 0, 320, 133); return THUMB[i] = c; }
  function scenery(g, k) {
    const v = K.view, gr = g.createLinearGradient(0, v.y0, 0, 620); gr.addColorStop(0, '#3f9ef0'); gr.addColorStop(.55, '#8fd0ff'); gr.addColorStop(1, '#e6f6ff'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    { const sg = g.createRadialGradient(1080, 150, 10, 1080, 150, 200); sg.addColorStop(0, 'rgba(255,250,215,1)'); sg.addColorStop(.18, 'rgba(255,240,180,.9)'); sg.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = sg; g.fillRect(860, -60, 440, 420); }
    const hill = (yb, amp, f, ph, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(v.x0, SY + SH); for (let x = v.x0; x <= v.x1; x += 20) g.lineTo(x, yb - amp * (.5 + .5 * Math.sin(x * f + ph))); g.lineTo(v.x1, SY + SH); g.fill(); };
    hill(SY + SH - 150, 70, .004, 1, '#9fd6b4'); hill(SY + SH - 90, 50, .007, 3, '#7cc492');
    for (let i = 0; i < 5; i++) { const x = ((i * 330 + t * (8 + i * 2)) % 1600) - 160, y = 60 + (i % 3) * 34, s = .8 + (i % 2) * .4; g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(x, y, 24 * s, 0, TAU); g.arc(x + 30 * s, y - 12 * s, 32 * s, 0, TAU); g.arc(x + 64 * s, y, 26 * s, 0, TAU); g.arc(x + 32 * s, y + 6 * s, 26 * s, 0, TAU); g.fill(); g.fillStyle = 'rgba(160,200,235,.35)'; g.fillRect(x - 20 * s, y + 10 * s, 104 * s, 8 * s); }
    for (let i = 0; i < 9; i++) { const bx = (i * 157 + 40) % 1300, by = SY + SH - 34, s2 = 26 + (i * 13 % 20); if (i % 3 === 0) { g.fillStyle = '#7a5a3a'; g.fillRect(bx - 5, by - s2 * 2.4, 10, s2 * 2.4); g.fillStyle = '#4f9a4a'; g.beginPath(); g.arc(bx, by - s2 * 2.6, s2 * 1.2, 0, TAU); g.arc(bx - s2 * .8, by - s2 * 2.1, s2 * .9, 0, TAU); g.arc(bx + s2 * .8, by - s2 * 2.1, s2 * .9, 0, TAU); g.fill(); } else { g.fillStyle = '#5aae4c'; g.beginPath(); g.arc(bx, by, s2, Math.PI, 0); g.arc(bx + s2 * .9, by, s2 * .7, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(bx - s2 * .3, by - s2 * .5, s2 * .35, 0, TAU); g.fill(); } }
    const lg = g.createLinearGradient(0, SY + SH - 30, 0, v.y1); lg.addColorStop(0, '#6cc858'); lg.addColorStop(1, '#3f9a36'); g.fillStyle = lg; g.fillRect(v.x0, SY + SH - 30, v.x1 - v.x0, v.y1 - (SY + SH - 30)); g.fillStyle = '#58b446'; for (let x = v.x0; x < v.x1; x += 14) { g.beginPath(); g.moveTo(x, SY + SH - 30); g.lineTo(x + 4, SY + SH - 40 - (x * 7 % 9)); g.lineTo(x + 8, SY + SH - 30); g.fill(); }
  }
  function drawJob(g) {
    scenery(g); g.drawImage(artSh || art, artSh ? SX - 40 : SX, artSh ? SY - 40 : SY);
    g.save(); g.imageSmoothingEnabled = true; if (wcan) g.drawImage(wcan, SX, SY, SW, SH);
    if (!GRAIN) { const c = document.createElement('canvas'); c.width = c.height = 128; const cg = c.getContext('2d'), id = cg.createImageData(128, 128); for (let i = 0; i < 128 * 128; i++) { const v = R(); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v < .5 ? 0 : 255; id.data[i * 4 + 3] = (Math.abs(v - .5) * 2) * 70; } cg.putImageData(id, 0, 0); GRAIN = g.createPattern(c, 'repeat'); gfull = document.createElement('canvas'); gfull.width = SW; gfull.height = SH; }
    { const fg = gfull.getContext('2d'); fg.globalCompositeOperation = 'copy'; fg.drawImage(dirt, 0, 0); fg.globalCompositeOperation = 'destination-in'; fg.imageSmoothingEnabled = true; fg.drawImage(gcan, 0, 0, SW, SH); fg.globalCompositeOperation = 'source-atop'; fg.globalAlpha = .6; fg.fillStyle = GRAIN; fg.fillRect(0, 0, SW, SH); fg.globalAlpha = 1; fg.globalCompositeOperation = 'source-over'; g.drawImage(gfull, SX, SY); }
    sctx.putImageData(simg, 0, 0); g.drawImage(scan, SX, SY, SW, SH);
    g.restore();
    for (const q of shines) { g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); const k = q.t / 1.1, sx = q.x - 200 + (q.w + 400) * k, sg = g.createLinearGradient(sx - 90, q.y, sx + 90, q.y + q.h * .3); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, `rgba(255,255,255,${.55 * (1 - k * .5)})`); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(q.x, q.y, q.w, q.h); g.restore(); }
    for (const q of glints) { if (q.t < 0) continue; const a = Math.sin(Math.min(1, q.t) * Math.PI), s2 = q.s * a; g.save(); g.translate(q.x, q.y); g.rotate(q.t * 2); g.fillStyle = q.small ? `hsla(${(q.x * 3) % 360},100%,85%,${a})` : `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(0, -s2); g.lineTo(s2 * .22, -s2 * .22); g.lineTo(s2, 0); g.lineTo(s2 * .22, s2 * .22); g.lineTo(0, s2); g.lineTo(-s2 * .22, s2 * .22); g.lineTo(-s2, 0); g.lineTo(-s2 * .22, -s2 * .22); g.fill(); g.restore(); }
    // dirty water running down from what you just cleaned, and soap suds
    for (const u2 of runs) { const a = Math.min(1, (2.4 - u2.t) * 1.2); g.strokeStyle = u2.c + (.55 * a) + ')'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(u2.x, Math.max(u2.y0, u2.y - 40)); g.lineTo(u2.x, u2.y); g.stroke(); g.fillStyle = u2.c + (.7 * a) + ')'; g.beginPath(); g.arc(u2.x, u2.y, 2.6, 0, TAU); g.fill(); } g.lineCap = 'butt';
    for (const b of bubbles) { const a = Math.min(1, (b.life - b.t) * 1.5); g.strokeStyle = `rgba(255,255,255,${.85 * a})`; g.fillStyle = `rgba(230,215,255,${.35 * a})`; g.lineWidth = 1.4; g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = `rgba(255,255,255,${.9 * a})`; g.beginPath(); g.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .25, 0, TAU); g.fill(); }
    // the assistant
    if (helper) { g.fillStyle = '#ff9a3a'; g.beginPath(); g.arc(helper.x, helper.y - 6, 10, 0, TAU); g.fill(); g.strokeStyle = 'rgba(190,232,255,.7)'; g.lineWidth = 3; g.beginPath(); g.arc(helper.x, helper.y, 18 + Math.sin(t * 20) * 3, 0, TAU); g.stroke(); }
    // the jet, from the washer at the bottom
    const N = NOZ[noz], on = spraying || keySpray;
    const ox = 640 + (aim.x - 640) * .3, oy = 606, a = Math.atan2(aim.y - oy, aim.x - ox), tipX = ox + Math.cos(a) * 150, tipY = oy + Math.sin(a) * 150, rr0 = N.r * (1 + lv('tank') * .15);
    if (on && pres > .05) {
      const nx = -Math.sin(a), ny = Math.cos(a), needle = N.r < 15, w0 = 3 + psi * .6, w1 = needle ? 5 + psi : rr0 * (N.soap ? 1.3 : .95 + psi * .05) * pres;
      if (psi >= 2 && !N.soap) { g.save(); g.shadowColor = style.fx === 'lava' ? '#ff7a2a' : '#bfe8ff'; g.shadowBlur = 8 + psi * 4; g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 4; g.beginPath(); g.moveTo(tipX, tipY); g.lineTo(aim.x, aim.y); g.stroke(); g.restore(); }
      const fx = style.fx, hu = (t * 120) % 360, jetC = (a1, a2) => fx === 'lava' ? [`rgba(255,200,90,${a1})`, `rgba(255,90,30,${a2})`] : fx === 'rainbow' ? [`hsla(${hu},100%,80%,${a1})`, `hsla(${(hu + 180) % 360},100%,65%,${a2})`] : null;
      const jg = g.createLinearGradient(tipX, tipY, aim.x, aim.y); jg.addColorStop(0, N.soap ? 'rgba(240,225,255,.95)' : 'rgba(245,252,255,.95)'); jg.addColorStop(1, N.soap ? 'rgba(220,200,255,.35)' : 'rgba(200,235,255,.3)');; { const jc = !N.soap && jetC(.95, .4 + psi * .08); if (jc) { jg.addColorStop(0, jc[0]); jg.addColorStop(1, jc[1]); } if (fx === 'rainbow' && !N.soap) for (let q = 1; q < 6; q++) jg.addColorStop(q / 6, `hsla(${(hu + q * 60) % 360},100%,72%,.8)`); }
      g.fillStyle = jg; g.beginPath(); g.moveTo(tipX + nx * w0, tipY + ny * w0); g.lineTo(aim.x + nx * w1, aim.y + ny * w1); g.lineTo(aim.x - nx * w1, aim.y - ny * w1); g.lineTo(tipX - nx * w0, tipY - ny * w0); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.4; for (let k = 0; k < (needle ? 1 : 5); k++) { const f = needle ? 0 : (((k * 37 + Math.floor(t * 40) * 13) % 100) / 50 - 1) * .9; g.beginPath(); g.moveTo(tipX + nx * w0 * f, tipY + ny * w0 * f); g.lineTo(aim.x + nx * w1 * f, aim.y + ny * w1 * f); g.stroke(); }
      if (needle) { g.save(); g.shadowColor = '#bfe8ff'; g.shadowBlur = 10; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(tipX, tipY); g.lineTo(aim.x, aim.y); g.stroke(); g.restore(); }
      const sp = g.createRadialGradient(aim.x, aim.y, 0, aim.x, aim.y, rr0 * 1.15); sp.addColorStop(0, N.soap ? 'rgba(245,235,255,.55)' : 'rgba(255,255,255,.55)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sp; g.beginPath(); g.ellipse(aim.x, aim.y, rr0 * 1.15, rr0 * .85, 0, 0, TAU); g.fill();
    }
    for (const m of mist) { const al = (1 - m.t / .55) * .45; g.fillStyle = N.soap ? `rgba(240,230,255,${al})` : style.fx === 'rainbow' ? `hsla(${m.h},100%,75%,${al})` : style.fx === 'lava' ? `rgba(255,${150 + (m.h % 80) | 0},70,${al})` : `rgba(235,248,255,${al})`; g.beginPath(); g.arc(m.x, m.y, m.s * .5, 0, TAU); g.fill(); }
    for (const d of drops) { g.globalAlpha = 1 - d.t / .6; g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, 2.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.setLineDash([6, 6]); g.lineDashOffset = -t * 30; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(aim.x, aim.y, rr0, 0, TAU); g.stroke(); g.setLineDash([]);
    // the hose up from the washer, the gun, the wand and its nozzle
    g.strokeStyle = '#1e2430'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.moveTo(640, 720); g.quadraticCurveTo(ox - 60, 720, ox - Math.cos(a) * 10, oy - Math.sin(a) * 10); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.stroke();
    g.save(); g.translate(ox, oy); g.rotate(a);
    g.fillStyle = '#c9ced6'; g.fillRect(30, -4, 112, 8); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(30, -4, 112, 2);
    { const G2 = GUNS.find(q => q.k === style.gun) || GUNS[0], bg = g.createLinearGradient(0, -14, 0, 14); bg.addColorStop(0, G2.c[0]); bg.addColorStop(1, G2.c[1]); g.save(); if (G2.glow) { g.shadowColor = G2.glow; g.shadowBlur = 14 + 4 * Math.sin(t * 4); } g.fillStyle = bg; g.beginPath(); g.roundRect(-30, -14, 66, 28, 8); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-24, -11, 54, 3); if (G2.stars) for (let q = 0; q < 6; q++) { g.fillStyle = `rgba(255,255,255,${.5 + .5 * Math.sin(t * 5 + q)})`; g.fillRect(-24 + q * 10, -6 + (q * 7 % 12), 2, 2); } }
    g.fillStyle = '#1e2430'; g.beginPath(); g.roundRect(-24, 10, 18, 34, 6); g.fill(); g.fillRect(4, 12, 6, 14);
    g.fillStyle = N.col; g.beginPath(); g.roundRect(138, -7, 18, 14, 4); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.stroke();
    g.restore(); g.lineCap = 'butt';
    // top bar: job, progress, parts
    { const pg = g.createLinearGradient(0, 12, 0, 94); pg.addColorStop(0, 'rgba(20,52,84,.92)'); pg.addColorStop(1, 'rgba(8,24,42,.92)'); rr(g, 20, 12, 1240, 82, 14, pg, 'rgba(120,210,255,.35)', 1.5); }
    tx(g, J.n.toUpperCase(), 76, 36, D(22), '#fff', 'left'); tx(g, `${money(J.pay * (done[sel] ? .6 : 1) * (1 + lv('ads') * .15))} · par ${J.par}s · ${Math.floor(jt)}s`, 76, 66, F(15), jt < J.par ? '#5cf28a' : '#ffb36a', 'left');
    const p = pct(); rr(g, 380, 26, 300, 26, 13, 'rgba(255,255,255,.15)'); if (p > .02) { rr(g, 380, 26, 300 * p, 26, 13, p >= .95 ? '#5cf28a' : '#5ad8ff'); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(386, 29, Math.max(0, 300 * p - 12), 7, 4); g.fill(); } tx(g, Math.floor(p * 100) + '% clean', 530, 40, D(18), '#0e2238');
    J.parts.forEach((P, k) => { const x = 700 + (k % 3) * 186, y = 30 + Math.floor(k / 3) * 30, q = partDone[k] ? 1 : partPct(k); tx(g, (partDone[k] ? '✓ ' : '') + P[0], x, y, F(14), partDone[k] ? '#5cf28a' : '#fff', 'left'); rr(g, x + 110, y - 5, 64, 10, 5, 'rgba(255,255,255,.15)'); rr(g, x + 110, y - 5, 64 * q, 10, 5, partDone[k] ? '#5cf28a' : '#' + ['5ad8ff', 'ffd23f', 'ff9a3a', 'c88aff', 'ff7aa8', '8ae8ff'][k]); });
    tx(g, 'Grime here: ' + [...new Set(J.parts.map(P => DIRT[P[5]].n))].join(', '), 380, 74, F(13), '#9fd0f0', 'left');
    // bottom bar: nozzles
    { const pg = g.createLinearGradient(0, 626, 0, 712); pg.addColorStop(0, 'rgba(20,52,84,.94)'); pg.addColorStop(1, 'rgba(8,24,42,.94)'); rr(g, 20, 626, 1240, 86, 14, pg, 'rgba(120,210,255,.35)', 1.5); }
    NOZ.forEach((Nz, i) => { const b = { x: 34 + i * 136, y: 636, w: 126, h: 66 }, has = own[Nz.k], on2 = noz === i; btn['nz' + i] = b; rr(g, b.x, b.y, b.w, b.h, 12, on2 ? 'rgba(90,216,255,.35)' : 'rgba(255,255,255,.06)', on2 ? '#5ad8ff' : has ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.06)', on2 ? 3 : 2); g.globalAlpha = has ? 1 : .35; tx(g, Nz.n, b.x + b.w / 2, b.y + 22, D(16), Nz.col); tx(g, Nz.soap ? 'softens stains' : `power ${(Nz.p * PSI[psi].m).toFixed(1)}`, b.x + b.w / 2, b.y + 46, F(12), '#cfe8ff'); tx(g, String(i + 1), b.x + 12, b.y + 12, F(11), 'rgba(255,255,255,.5)'); g.globalAlpha = 1; });
    button(g, 'finish', 870, 638, 210, 62, p >= .95 ? 'FINISH & GET PAID' : `${Math.ceil(95 - p * 100)}% TO GO`, p >= .95 ? '#5cf28a' : 'rgba(255,255,255,.15)', 'Enter', p >= .95 ? '#0e2238' : '#cfe8ff');
    button(g, 'quit', 1096, 638, 150, 62, 'LEAVE', 'rgba(255,255,255,.15)', 'no pay', '#fff');
  }
  function drawBoard(g) {
    const v = K.view, gr = g.createLinearGradient(0, v.y0, 0, v.y1); gr.addColorStop(0, '#16406a'); gr.addColorStop(1, '#0a1828'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    for (let i = 0; i < 18; i++) { const bx = (i * 173 % 1280), by = 720 - ((t * (14 + i % 5 * 6) + i * 97) % 820), br = 6 + (i * 7 % 18); g.strokeStyle = 'rgba(140,220,255,.16)'; g.lineWidth = 2; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(bx - br * .35, by - br * .35, br * .22, 0, TAU); g.fill(); }
    tx(g, 'CLOUDWASH', 80, 40, D(40), '#5ad8ff', 'left'); tx(g, 'PRESSURE WASHING CO.', 82, 74, D(16), '#ffd23f', 'left');
    tx(g, money(cash), 1240, 40, D(32), '#5cf28a', 'right'); tx(g, `${rep}★ reputation · earned ${money(earned)}`, 1240, 72, F(15), '#cfe8ff', 'right');
    JOBS.forEach((Jb, i) => { const x = 40 + (i % 4) * 190, y = 96 + Math.floor(i / 4) * 140, open = rep >= Jb.rep, b = { x, y, w: 180, h: 128 }, on = sel === i; btn['job' + i] = b;
      if (on) { g.save(); g.shadowColor = '#5ad8ff'; g.shadowBlur = 18 + 6 * Math.sin(t * 3); rr(g, x, y, 180, 128, 14, '#1f4a6e'); g.restore(); }
      const cg = g.createLinearGradient(0, y, 0, y + 128); cg.addColorStop(0, on ? '#245a84' : open ? '#1a4468' : '#10263c'); cg.addColorStop(1, on ? '#163e60' : open ? '#12324f' : '#0c1e30'); rr(g, x, y, 180, 128, 14, cg, on ? '#5ad8ff' : open ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.06)', on ? 3 : 2);
      tx(g, Jb.n, x + 90, y + 18, D(Jb.n.length > 15 ? 14 : 16), open ? '#fff' : '#5a7a9a');
      const th = jobThumb(i); g.save(); g.beginPath(); g.roundRect(x + 10, y + 32, 160, 62, 8); g.clip(); const sk = g.createLinearGradient(0, y + 32, 0, y + 94); sk.addColorStop(0, '#8fd0ff'); sk.addColorStop(1, '#d8f0ff'); g.fillStyle = sk; g.fillRect(x + 10, y + 32, 160, 62); g.fillStyle = '#6cc858'; g.fillRect(x + 10, y + 86, 160, 8); g.globalAlpha = open ? 1 : .35; g.drawImage(th, x + 10, y + 32, 160, 62); g.globalAlpha = 1; g.restore();
      if (!open) { g.fillStyle = 'rgba(8,20,36,.55)'; g.beginPath(); g.roundRect(x + 10, y + 32, 160, 62, 8); g.fill(); g.strokeStyle = '#9fb8d0'; g.lineWidth = 3; g.beginPath(); g.arc(x + 90, y + 56, 7, Math.PI, 0); g.stroke(); rr(g, x + 80, y + 56, 20, 16, 3, '#9fb8d0'); }
      tx(g, open ? money(Jb.pay * (done[i] ? .6 : 1) * (1 + lv('ads') * .15)) : `needs ${Jb.rep}★`, x + 14, y + 111, D(18), open ? '#5cf28a' : '#5a7a9a', 'left');
      tx(g, done[i] ? '★'.repeat(done[i]) + '☆'.repeat(3 - done[i]) : open ? 'NEW' : '', x + 166, y + 111, D(15), done[i] ? '#ffd23f' : '#5ad8ff', 'right'); });
    // the shop
    rr(g, 820, 96, 420, 500, 16, 'rgba(0,0,0,.3)', 'rgba(255,255,255,.12)', 2);
    for (const [k2, lab, x2] of [['gear', 'GEAR & BUSINESS', 834], ['style', 'STYLE ✨', 1032]]) { const b2 = { x: x2, y: 104, w: 194, h: 32 }, on = shopTab === k2; btn['tab' + k2] = b2; rr(g, b2.x, b2.y, b2.w, b2.h, 10, on ? '#ffd23f' : 'rgba(255,255,255,.06)', on ? null : 'rgba(255,255,255,.15)', 2); tx(g, lab, b2.x + b2.w / 2, b2.y + 17, D(16), on ? '#0e2238' : '#ffd23f'); }
    if (shopTab === 'style') drawStyle(g); else {
    const nx = PSI[psi + 1]; const pb = { x: 834, y: 140, w: 392, h: 50 }; btn.psi = pb; rr(g, pb.x, pb.y, pb.w, pb.h, 10, 'rgba(255,255,255,.06)', nx && cash >= nx.cost ? '#ffd23f' : 'rgba(255,255,255,.12)', 2); tx(g, nx ? 'Upgrade: ' + nx.n : PSI[psi].n + ' (best)', pb.x + 12, pb.y + 17, D(15), '#fff', 'left'); tx(g, `power ×${PSI[psi].m}${nx ? ' → ×' + nx.m : ''}`, pb.x + 12, pb.y + 36, F(12), '#9fd0f0', 'left'); tx(g, nx ? money(nx.cost) : 'MAX', pb.x + pb.w - 12, pb.y + 25, D(17), nx ? (cash >= nx.cost ? '#ffd23f' : '#ff8a8a') : '#5cf28a', 'right');
    NOZ.forEach((N, i) => { if (!N.cost) return; const b = { x: 834 + ((i - 2) % 2) * 198, y: 200 + Math.floor((i - 2) / 2) * 56, w: 192, h: 50 }; btn['nz' + i] = b; const has = own[N.k]; rr(g, b.x, b.y, b.w, b.h, 10, has ? 'rgba(92,242,138,.12)' : 'rgba(255,255,255,.06)', !has && cash >= N.cost ? '#ffd23f' : 'rgba(255,255,255,.12)', 2); tx(g, N.n, b.x + 10, b.y + 17, D(14), N.col, 'left'); tx(g, has ? 'OWNED' : money(N.cost), b.x + 10, b.y + 36, F(12), has ? '#5cf28a' : cash >= N.cost ? '#ffd23f' : '#ff8a8a', 'left'); tx(g, N.soap ? 'for graffiti' : 'power ' + N.p, b.x + b.w - 10, b.y + 25, F(11), '#9fd0f0', 'right'); });
    BIZ.forEach((B, i) => { const l = lv(B.k), max = l >= B.max, c = max ? 0 : B.cost[l], b = { x: 834, y: 320 + i * 58, w: 392, h: 52 }; btn['bz' + i] = b; rr(g, b.x, b.y, b.w, b.h, 10, max ? 'rgba(92,242,138,.12)' : 'rgba(255,255,255,.06)', !max && cash >= c ? '#ffd23f' : 'rgba(255,255,255,.12)', 2); tx(g, B.n, b.x + 12, b.y + 18, D(15), '#fff', 'left'); tx(g, B.d, b.x + 12, b.y + 37, F(12), '#9fd0f0', 'left'); tx(g, max ? 'MAX' : money(c), b.x + b.w - 12, b.y + 26, D(17), max ? '#5cf28a' : cash >= c ? '#ffd23f' : '#ff8a8a', 'right'); });
    tx(g, 'Tip: moss and rust need 15° or stronger. Graffiti: SOAP, then rinse.', 1030, 512, F(13), '#9fd0f0'); }
    const Jb = JOBS[sel];
    button(g, 'go', 40, 520, 560, 88, rep >= Jb.rep ? `START: ${Jb.n.toUpperCase()}` : `NEEDS ${Jb.rep}★`, rep >= Jb.rep ? '#5ad8ff' : 'rgba(255,255,255,.15)', rep >= Jb.rep ? `${Jb.parts.length} parts · par ${Jb.par}s` : 'Earn stars on smaller jobs', rep >= Jb.rep ? '#0e2238' : '#cfe8ff');
    if (rep >= Jb.rep) { g.save(); g.beginPath(); g.roundRect(40, 520, 560, 88, 14); g.clip(); const k = (t * .4) % 1.6 - .3, shx = 40 + k * 560, sg = g.createLinearGradient(shx - 60, 0, shx + 60, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(40, 520, 560, 88); g.restore(); }
    button(g, 'retire', 620, 534, 180, 60, 'SELL UP', 'rgba(255,255,255,.15)', 'end the game', '#fff');
    tx(g, 'Every new client earns 1-3★: get it all clean, and fast.', 420, 632, F(14), '#cfe8ff');
  }
  function drawStyle(g) {
    tx(g, 'SPRAY GUN', 846, 156, D(15), '#cfe8ff', 'left');
    GUNS.forEach((G2, i) => { const b = { x: 834 + (i % 3) * 132, y: 168 + Math.floor(i / 3) * 70, w: 126, h: 62 }, has = ownStyle[G2.k], on = style.gun === G2.k; btn['sg' + i] = b;
      rr(g, b.x, b.y, b.w, b.h, 10, on ? 'rgba(255,210,63,.18)' : 'rgba(255,255,255,.06)', on ? '#ffd23f' : !has && cash >= G2.cost ? '#5cf28a' : 'rgba(255,255,255,.12)', on ? 3 : 2);
      const sg = g.createLinearGradient(0, b.y + 10, 0, b.y + 30); sg.addColorStop(0, G2.c[0]); sg.addColorStop(1, G2.c[1]); g.save(); if (G2.glow) { g.shadowColor = G2.glow; g.shadowBlur = 10; } rr(g, b.x + 12, b.y + 12, 40, 18, 5, sg); g.restore(); rr(g, b.x + 16, b.y + 28, 9, 14, 3, '#1e2430'); rr(g, b.x + 50, b.y + 18, 18, 5, 2, '#c9ced6');
      tx(g, G2.n, b.x + 120, b.y + 20, D(14), '#fff', 'right'); tx(g, on ? 'ON' : has ? 'owned' : money(G2.cost), b.x + 120, b.y + 44, F(13), on ? '#ffd23f' : has ? '#5cf28a' : cash >= G2.cost ? '#5cf28a' : '#ff8a8a', 'right'); });
    tx(g, 'WATER', 846, 318, D(15), '#cfe8ff', 'left');
    FX.forEach((F2, i) => { const b = { x: 834 + (i % 2) * 198, y: 330 + Math.floor(i / 2) * 58, w: 192, h: 52 }, has = ownStyle[F2.k], on = style.fx === F2.k; btn['sf' + i] = b;
      rr(g, b.x, b.y, b.w, b.h, 10, on ? 'rgba(90,216,255,.18)' : 'rgba(255,255,255,.06)', on ? '#5ad8ff' : !has && cash >= F2.cost ? '#5cf28a' : 'rgba(255,255,255,.12)', on ? 3 : 2);
      const sw = g.createLinearGradient(b.x + 10, 0, b.x + 44, 0); if (F2.k === 'rainbow') for (let q = 0; q <= 6; q++) sw.addColorStop(q / 6, `hsl(${(t * 60 + q * 60) % 360},100%,70%)`); else if (F2.k === 'lava') { sw.addColorStop(0, '#ffd86a'); sw.addColorStop(1, '#ff4a1a'); } else if (F2.k === 'glitter') { sw.addColorStop(0, '#fff'); sw.addColorStop(1, '#ffd23f'); } else if (F2.k === 'bubbles') { sw.addColorStop(0, '#e8d8ff'); sw.addColorStop(1, '#bfe8ff'); } else { sw.addColorStop(0, '#ffffff'); sw.addColorStop(1, '#8ad0f0'); }
      g.fillStyle = sw; g.beginPath(); g.moveTo(b.x + 10, b.y + 26); g.lineTo(b.x + 44, b.y + 12); g.lineTo(b.x + 44, b.y + 40); g.closePath(); g.fill();
      tx(g, F2.n, b.x + 52, b.y + 17, D(14), '#fff', 'left'); tx(g, on ? 'ON' : has ? F2.d : money(F2.cost), b.x + 52, b.y + 38, F(12), on ? '#5ad8ff' : has ? '#9fd0f0' : cash >= F2.cost ? '#5cf28a' : '#ff8a8a', 'left'); });
    tx(g, 'Looks only: it is all still water. Tap one you own to wear it.', 1030, 512, F(13), '#9fd0f0');
  }
  function drawResult(g) {
    drawJob(g); g.fillStyle = 'rgba(8,20,36,.75)'; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
    const r = res; rr(g, 340, 140, 600, 420, 22, '#12304e', '#5cf28a', 4);
    tx(g, r.perfect ? 'SPOTLESS!' : 'JOB DONE', 640, 210, D(64), r.perfect ? '#5cf28a' : '#5ad8ff', 'center', 6);
    tx(g, '★'.repeat(r.stars) + '☆'.repeat(3 - r.stars), 640, 286, D(52), '#ffd23f');
    tx(g, `${r.perfect ? '✓' : '✗'} 100% clean   ${r.perfect && r.fast ? '✓' : '✗'} under par`, 640, 340, F(18), '#cfe8ff');
    tx(g, '+' + money(r.pay), 640, 400, D(50), '#5cf28a'); if (r.repeat) tx(g, 'Repeat client: 60% pay', 640, 440, F(14), '#9fd0f0');
    button(g, 'board', 470, 470, 340, 72, 'BACK TO THE BOARD', '#5ad8ff');
  }
  GAME.draw = g => {
    for (const k in btn) delete btn[k];
    if (mode === 'board') drawBoard(g); else if (mode === 'job') drawJob(g); else if (mode === 'result') drawResult(g);
    msgs.forEach((m, i) => { if (!m.s) return; g.globalAlpha = Math.min(1, (2.6 - m.t) * 2); rr(g, 340, 104 + i * 36, 600, 32, 10, 'rgba(10,30,50,.85)'); tx(g, m.s, 640, 120 + i * 36, D(17), m.c); g.globalAlpha = 1; });
  };
  GAME.pose = () => { own = { n40: 1, n25: 1, n15: 1, turbo: 1, n0: 1, soap: 1 }; psi = 2; startJob(8); noz = 3; aim = { x: 520, y: 200 }; spraying = true; for (let i = 0; i < 200; i++) { const x = 160 + (i % 20) * 22, y = 120 + Math.floor(i / 20) * 14; spray(x, y, NOZ[3], .5, 6); } for (let i = 0; i < 40; i++) GAME.update(1 / 60); };
  GAME.test = { st: () => ({ mode, job: J && J.n, pct: J && +pct().toFixed(3), parts: J && J.parts.map((P, k) => [P[0], +partPct(k).toFixed(2), partDone[k]]), cash, rep, earned, own, psi, biz, res, noz, jt: +jt.toFixed(1) }), press, startJob, aimAt: (x, y, on) => { aim.x = x; aim.y = y; spraying = on; }, setCash: v => { cash = v; }, setRep: v => { rep = v; } };
})();
