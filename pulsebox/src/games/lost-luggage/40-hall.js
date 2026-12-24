  /* ---------- the hall at three in the morning ----------
     One painting, 1600 by 900, kept as a picture and laid behind everything; the planes, rain, stars, lamps and the
     flapping board are drawn live on top. */
  let HALL = {};
  function hallPic(mode) {
    if (HALL[mode]) return HALL[mode]; const c = mk(1600, 900), g = c.getContext('2d'), was = G; G = g; const R = rng(9);
    const wall = g.createLinearGradient(0, 0, 0, 900); wall.addColorStop(0, '#163c4b'); wall.addColorStop(.7, '#225c69'); wall.addColorStop(1, '#17404d'); g.fillStyle = wall; g.fillRect(0, 0, 1600, 900);
    // the great window
    g.save(); g.beginPath(); g.moveTo(90, 640); g.lineTo(90, 250); g.quadraticCurveTo(90, 60, 500, 60); g.lineTo(900, 60); g.quadraticCurveTo(1090, 60, 1090, 250); g.lineTo(1090, 640); g.closePath(); g.clip();
    const dawn = mode === 'dawn', sky = g.createLinearGradient(0, 60, 0, 640); if (dawn) { sky.addColorStop(0, '#3f6f8f'); sky.addColorStop(.5, '#e39a86'); sky.addColorStop(1, '#ffd08a'); } else { sky.addColorStop(0, '#0b1c33'); sky.addColorStop(.6, '#1d3f5e'); sky.addColorStop(1, '#3b6576'); } g.fillStyle = sky; g.fillRect(0, 0, 1200, 700);
    if (!dawn) { E(760, 170, 90, 90, 'rgba(255,240,205,.07)'); E(760, 170, 62, 62, 'rgba(255,240,205,.10)'); E(760, 170, 42, 42, '#fbeed3'); E(748, 160, 9, 7, '#e8d7b2'); E(775, 182, 12, 9, '#e8d7b2'); }
    else { E(640, 520, 120, 120, 'rgba(255,240,205,.25)'); E(640, 520, 64, 64, '#fff2cf'); }
    const cl1 = dawn ? 'rgba(255,214,190,.6)' : 'rgba(90,130,160,.35)'; for (let i = 0; i < 9; i++) { const x = R() * 1100, y = 130 + R() * 230, w = 90 + R() * 160; E(x, y, w, 12 + R() * 12, cl1); E(x + w * .3, y - 12, w * .5, 13, cl1); }
    P('M60 560Q220 470 380 530T700 510 1120 540V660H60Z', dawn ? '#8a7f95' : '#16314a'); P('M60 590Q300 540 560 580T1120 570V660H60Z', dawn ? '#6d6a84' : '#122a40');
    // control tower
    P('M930 610L940 380h34L984 610Z', dawn ? '#5c5a76' : '#0e2337'); P('M912 340h90l-14 44h-62Z', dawn ? '#5c5a76' : '#0e2337'); B(957, 356, 70, 13, 2, dawn ? '#ffe2ac' : '#ffcf7a'); L('M957 338V300', dawn ? '#5c5a76' : '#0e2337', 4);
    B(590, 632, 1100, 50, 0, dawn ? '#6a6a78' : '#1b3242'); for (let i = 0; i < 12; i++) B(120 + i * 90, 630, 40, 4, 1, 'rgba(251,238,211,.5)'); g.restore();
    // window bars
    G.strokeStyle = '#0f2c38'; G.lineWidth = 16; g.beginPath(); g.moveTo(90, 640); g.lineTo(90, 250); g.quadraticCurveTo(90, 60, 500, 60); g.lineTo(900, 60); g.quadraticCurveTo(1090, 60, 1090, 250); g.lineTo(1090, 640); g.stroke(); for (const x of [290, 490, 690, 890]) L(`M${x} 66V640`, '#0f2c38', 9); L('M90 300H1090', '#0f2c38', 9); B(590, 650, 1040, 24, 3, '#0f2c38'); B(590, 642, 1040, 7, 2, '#3f8a8c');
    // the wall on the right: board, posters, a door
    B(1350, 220, 400, 250, 8, '#0c222c'); B(1350, 220, 380, 232, 5, '#132f3b'); B(1350, 84, 60, 40, 0, '#0c222c');
    for (const [x, c1, c2, s] of [[1200, C.coral, '#fbeed3', 'LUMEN'], [1500, C.sea, '#fbeed3', 'CINDER BAY']]) { B(x, 500, 130, 180, 3, '#0f2c38'); B(x, 497, 120, 170, 2, c1); E(x, 470, 34, 34, C.amber); P(`M${x - 60} 520q30 -34 60 0t60 -6v56h-120Z`, s === 'LUMEN' ? '#7a3f4a' : '#1f5566'); X(s, x, 566, 16, c2); }
    B(1350, 540, 120, 260, 4, '#0f2c38'); B(1350, 545, 106, 250, 3, '#8a4a34'); E(1390, 550, 6, 6, '#e8c35a'); B(1350, 460, 78, 24, 2, C.paper); X('STAFF ONLY', 1350, 461, 12, C.rust);
    // floor, benches, a sleeping suitcase
    const fl = g.createLinearGradient(0, 660, 0, 900); fl.addColorStop(0, '#2c6470'); fl.addColorStop(1, '#143a46'); g.fillStyle = fl; g.fillRect(0, 662, 1600, 240); for (let i = 0; i < 14; i++) P(`M${i * 130 - 60} 662L${i * 200 - 560} 900h90L${i * 130 - 4} 662Z`, 'rgba(255,238,205,.045)');
    for (const x of [700, 930]) { B(x, 690, 190, 14, 4, C.rust); B(x, 655, 190, 40, 6, '#a34a38'); for (const d of [-80, 80]) B(x + d, 715, 8, 40, 2, '#0f2c38'); }
    for (const [x, y, n] of [[1040, 700, 'case#d6a23f'], [1100, 712, 'pack#6fa36b']]) g.drawImage(pic(n, 96), x - 48, y - 48);
    // hanging lamps
    for (const x of [200, 620, 1040, 1540]) { L(`M${x} 0V120`, '#0c222c', 4); P(`M${x - 44} 150q0 -40 44 -40t44 40Z`, '#0c222c'); if (mode !== 'dark') E(x, 151, 40, 8, '#ffe2a6'); }
    // the lamps' light is painted in once: drawing it live costs a slow computer more than anything else here
    if (mode !== 'dark') { g.globalCompositeOperation = 'screen'; for (const lx of [200, 620, 1040, 1540]) { const q = g.createRadialGradient(lx, 150, 10, lx, 330, 330); q.addColorStop(0, 'rgba(255,190,96,.27)'); q.addColorStop(1, 'rgba(255,190,96,0)'); g.fillStyle = q; g.fillRect(lx - 340, 0, 680, 700); } g.globalCompositeOperation = 'source-over'; }
    // floor tiles in perspective, and the window lying in the polished floor
    for (let r0 = 1; r0 < 8; r0++) L(`M0 ${662 + r0 * r0 * 4 + r0 * 4}H1600`, 'rgba(8,24,32,.2)', 1.6);
    g.save(); g.beginPath(); g.rect(0, 664, 1600, 236); g.clip(); g.globalAlpha = dawn ? .26 : .2; g.translate(0, 664 + 168); g.scale(1, -1); g.drawImage(c, 90, 300, 1000, 340, 90, 0, 1000, 168); g.restore();
    const sh = g.createLinearGradient(0, 664, 0, 900); sh.addColorStop(0, 'rgba(20,58,70,0)'); sh.addColorStop(1, 'rgba(14,40,52,.6)'); g.fillStyle = sh; g.fillRect(0, 664, 1600, 236);
    // light falling through the window across the floor
    g.globalCompositeOperation = 'screen'; for (const x of [150, 350, 550, 750, 940]) { const q = g.createLinearGradient(0, 650, 0, 900); q.addColorStop(0, dawn ? 'rgba(255,200,150,.24)' : 'rgba(150,200,230,.12)'); q.addColorStop(1, 'rgba(150,200,230,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, 652); g.lineTo(x + 130, 652); g.lineTo(x + 330, 900); g.lineTo(x + 150, 900); g.closePath(); g.fill(); } g.globalCompositeOperation = 'source-over';
    // travellers on the far side of the hall, waiting
    const walker0 = (x, s, c, bag, f) => { g.save(); g.translate(x, 658); g.scale(s * f, s); E(0, 0, 26, 5, 'rgba(4,10,20,.35)'); L('M-6 -40L-9 -2M6 -40L9 -2', mix(c, '#05080f', .35), 9); B(0, -66, 34, 56, 14, c); E(0, -106, 13, 14, mix(c, '#e6b48f', .4)); P('M-13 -110q2 -16 13 -16t13 14q-14 -6 -26 2Z', mix(c, '#05080f', .5)); L('M14 -70L30 -40', c, 8); if (bag) { B(42, -26, 30, 42, 5, bag); L('M42 -48V-60M34 -60h16', '#2a2a30', 3); E(34, -3, 3.6, 3.6, '#111'); E(50, -3, 3.6, 3.6, '#111'); } L('M-14 -88q-4 18 2 32', mix(c, '#ffe2a6', .3), 2.4); g.restore(); };
    walker0(196, .92, '#33566a', '#a8506b', 1); walker0(292, .84, '#3d4a6a', null, -1); walker0(450, .9, '#5a4a62', '#d6a23f', -1); walker0(520, .78, '#2f5a5a', null, 1); walker0(1000, .92, '#4a3f58', '#4b86a8', -1);
    // plants in big pots by the window
    for (const x of [120, 1060]) { B(x, 640, 70, 58, 10, '#8a4a34'); B(x, 614, 80, 12, 4, '#a5683c'); for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .3, ex = Math.cos(a) * 80, ey = Math.sin(a) * 84; P(`M${x} 610Q${x + ex * .2 - 14} ${610 + ey * .6} ${x + ex} ${610 + ey}Q${x + ex * .6 + 14} ${610 + ey * .5} ${x} 610Z`, i % 2 ? '#3f7a52' : '#5a9a5c'); } }
    // a hanging sign over the desk
    L('M1260 0V40M1440 0V40', '#0c222c', 3); B(1350, 60, 232, 44, 8, '#0c222c'); B(1350, 60, 222, 36, 6, '#173a46'); X('DESK 9  ·  LOST & FOUND', 1350, 61, 17, '#ffcf7a'); g.globalCompositeOperation = 'screen'; const sg = g.createRadialGradient(1350, 60, 4, 1350, 60, 170); sg.addColorStop(0, 'rgba(255,190,96,.26)'); sg.addColorStop(1, 'rgba(255,190,96,0)'); g.fillStyle = sg; g.fillRect(1180, 0, 340, 230); g.globalCompositeOperation = 'source-over';
    const v = g.createRadialGradient(560, 420, 200, 700, 460, 1000); v.addColorStop(0, 'rgba(8,16,30,0)'); v.addColorStop(1, 'rgba(8,14,28,.62)'); g.fillStyle = v; g.fillRect(0, 0, 1600, 900); if (mode === 'dark') { g.fillStyle = 'rgba(5,10,24,.62)'; g.fillRect(0, 0, 1600, 900); }
    paint(g, 1600, 900, .42); G = was; return HALL[mode] = c;
  }
  /* a layer that is painted once at the screen's own size and then only copied, until its key changes */
  const KEPT = {}; function kept(g, name, key, w, h, fn, y) { let c = KEPT[name]; if (!c || c.width !== w || c.height !== h) { c = KEPT[name] = mk(w, h); c.key = ''; } const q = c.getContext('2d', name === 'hall' ? { alpha: false } : undefined); if (c.key !== key) { c.key = key; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.save(); fn(q); q.restore(); } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, y || 0); g.restore(); }
  const FLAPS = [['HB 107', 'LUMEN', 'ON TIME'], ['HB 109', 'PORT SABLE', 'ON TIME'], ['HB 112', 'CINDER BAY', 'BOARDING'], ['HB 118', 'PORT SABLE', 'DELAYED'], ['HB 121', 'SANDPIPER', 'LANDED']];
  const STARS = (() => { const R = rng(4); return Array.from({ length: 46 }, () => [110 + R() * 960, 80 + R() * 300, .8 + R() * 1.5, R() * 9]); })();
  const RAIN = Array.from({ length: 70 }, (_, i) => [(i * 137) % 1000 + 95, (i * 83) % 560, .7 + (i % 5) * .13]);
  /* the hall, filling a box on the page. fx: which part of the painting to keep in view when the box is narrow */
  function hall(g, x, y, w, h, t, o) {
    o = o || {}; const mode = o.dark ? 'dark' : o.dawn ? 'dawn' : 'night', s = Math.max(w / 1600, h / 900), sw = w / s, sh = h / s, sx = cl((o.fx || 460) - sw / 2, 0, 1600 - sw), sy = cl((o.fy || 480) - sh / 2, 0, 900 - sh);
    g.save(); const k = g.getTransform().a, W1 = g.canvas.width, H1 = g.canvas.height; kept(g, 'hall', [mode, W1, H1, sx | 0, sy | 0].join(), W1, H1, q => { q.imageSmoothingQuality = 'high'; q.setTransform(k * s, 0, 0, k * s, -sx * s * k, -sy * s * k); q.drawImage(hallPic(mode), 0, 0); }); g.translate(x, y); g.scale(s, s); g.translate(-sx, -sy); const was = G; G = g;
    g.save(); g.beginPath(); g.rect(98, 68, 984, 566); g.clip();
    if (mode !== 'dawn') for (const [a, b, r, p] of STARS) { g.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * .7 + p)); E(a, b, r, r, '#fff6dc'); } g.globalAlpha = 1;
    // a plane taxiing, and one landing now and then
    const px = (t * 26) % 1700 - 260; g.save(); g.translate(px, 596); g.globalAlpha = .95; P('M-90 6q60 -16 150 -10 26 4 30 14 0 10 -30 10H-60q-30 -4 -30 -14Z', '#cfdcd8'); P('M-90 6l-16 -38h20l28 34Z', C.coral); P('M0 14L-46 34h30L30 16Z', '#9fb3b3'); for (let i = 0; i < 9; i++) E(-30 + i * 11, 4, 2.6, 2.6, '#ffcf7a'); if (Math.sin(t * 5) > .4) E(-96, -32, 3.4, 3.4, '#ff9a7a'); g.restore();
    const lt = (t % 34) / 9; if (lt < 1) { const lx = lp(1150, 200, lt), ly = lp(110, 560, lt * lt * .9); const q = g.createLinearGradient(lx, ly, lx - 320, ly + 120); q.addColorStop(0, 'rgba(255,240,200,.4)'); q.addColorStop(1, 'rgba(255,240,200,0)'); P(`M${lx} ${ly}l-330 60 20 110Z`, q); E(lx, ly, 6, 6, '#fff6dc'); P(`M${lx} ${ly}l52 -10 8 5 -40 12Z`, '#24405a'); }
    for (let i = 0; i < 11; i++) { g.globalAlpha = .4 + .6 * Math.max(0, Math.sin(t * 2.4 - i * .55)); E(130 + i * 94, 648 - 34, 4, 4, i % 2 ? '#8fd0d0' : C.amber); } g.globalAlpha = 1;
    if (o.rain) { G.strokeStyle = 'rgba(190,220,230,.32)'; G.lineWidth = 2; g.beginPath(); for (const [a, b, v] of RAIN) { const ry = (b + t * 620 * v) % 600 + 50; g.moveTo(a, ry); g.lineTo(a - 5, ry + 22); } g.stroke(); }
    g.restore();
    if (mode !== 'dark') { FLAPS.forEach((f, i) => { const ry = 138 + i * 41; B(1350, ry, 364, 32, 3, '#0c222c'); const fl = (t * .22 + i * .37) % 5 < .02; X(fl ? '######' : f[0], 1212, ry + 1, 17, '#f6e6c4'); X(fl ? '##########' : f[1], 1330, ry + 1, 17, '#f6e6c4'); X(f[2], 1470, ry + 1, 15, f[2] === 'DELAYED' ? C.coral : C.amber); }); }
    g.globalCompositeOperation = 'screen'; for (let i = 0; i < 26; i++) { const lx = [200, 620, 1040, 1540][i % 4], y = 190 + ((t * (9 + i % 5 * 3) + i * 71) % 420), x = lx + Math.sin(t * .15 + i * 2.4) * 140; g.globalAlpha = .55 * Math.sin(Math.PI * (y - 190) / 420); E(x, y, 1.8, 1.8, '#ffe2a6'); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    G = was; g.restore();
  }
  // the counter in front, with the desk lamp. w is the width to cover, y its top edge
  function counter(g, x, y, w, h, t, o) {
    const was = G; G = g; g.save(); g.beginPath(); g.rect(x, y - 8, w, h + 8); g.clip(); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#9a6040'); q.addColorStop(.16, '#7a4a33'); q.addColorStop(1, '#4a2a22'); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = '#c98a5a'; g.fillRect(x, y - 6, w, 10); g.fillStyle = '#e8c36a'; g.fillRect(x, y + 4, w, 3); g.fillStyle = 'rgba(255,250,220,.5)'; g.fillRect(x, y + 4, w, 1); g.fillStyle = 'rgba(30,14,14,.35)'; g.fillRect(x, y + 4, w, 5);
    for (let i = 0; i < 7; i++) L(`M${x} ${y + 24 + i * h / 6}q${w * .25} ${i % 2 ? 9 : -7} ${w * .5} 0t${w * .5} 0`, 'rgba(40,18,14,.22)', 2.4); g.restore(); G = was;
  }
