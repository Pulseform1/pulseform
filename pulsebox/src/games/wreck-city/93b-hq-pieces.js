  /* ================= SANDBOX HEADQUARTERS: the building pieces (MODELS-A) =================
     hqPieceModel(id, lod, c)  every HQ_ITEMS_NEW id of the construction, property, landscaping, lighting, vehicles and seasonal
                               categories (null for any other id). hqModel(id, lod, c) in 93-hq-models.js calls it.
                               Origin: centre of the footprint at its base, front +Z, size w*HQ_CELL x d*HQ_CELL, about h*HQ_CELL tall.
                               Vehicles lie along local X (their footprint's long side) with the nose to +X.
                               c picks item.cols[c]: it colours the piece's main material only.
     hqDebris(kind, seed)      the empty plot's dressing: 'crack','rubble','weeds','junk','tire','barrel','pallet','sign'
     hqGemModel(size)          a cut, glowing Red Gem about size units tall (userData.anim spins and bobs it)
     userData (see 93): glow, leaf (foliage: one shared material, hqMat('leaf'), tint its .color for the season), snow (roof
       tops), water, light { y, col, r } (units), door + open(k 0..1) for doors, gates and garage doors (a child Group named
       'door', and 'door2' on double doors), anim(t, o) eases toward o.open when o.open is given, carSlots [{ x, z, a }]
       (a = rotation.y for a car whose nose is +X; -PI/2 parks it nose to +Z).
     Walls, fences, floors, roads and paths use tiling canvas textures whose UVs come from their positions, so neighbours line up. */
  const HQPC = (() => {
    const { HB, inst, getT, K, shd, sr, XT, DRAW, C, PI, P2, T2, fnt, neonT, neonP, itemOf } = HQM3.kit;
    const SH = HQ_STORY * C, TH = .4 * C;   // a story (60 units), a wall's thickness (8)
    const gry = (v, w) => { const r = Math.round(cl(v, 0, 1) * 255), b = Math.round(cl(v - (w || 0), 0, 1) * 255); return 'rgb(' + r + ',' + r + ',' + b + ')'; };
    const specks = (g, w, h, r, n, cs, s0, s1, a0, a1) => { for (let i = 0; i < n; i++) { g.globalAlpha = a0 + r() * (a1 - a0); g.fillStyle = cs[(r() * cs.length) | 0]; const s = s0 + r() * (s1 - s0); g.fillRect(r() * w, r() * h, s, s); } g.globalAlpha = 1; };
    const crackP = (g, r, x, y, n, len, w, c) => { g.strokeStyle = c || 'rgba(30,26,22,.55)'; g.lineWidth = w || 1.2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); let a = r() * T2; for (let i = 0; i < n; i++) { a += (r() - .5) * 1.4; x += Math.cos(a) * len; y += Math.sin(a) * len; g.lineTo(x, y); if (r() < .3) { g.moveTo(x, y); } } g.stroke(); };
    const XTD = (key, w, h, su, sv, f, al, ds, sd) => { XT[key] = [w, h, (g, W, H) => f(g, W, H, sr('xt' + key)), su, sv, al, ds, sd]; };
    /* ---------- tiling textures (grey ones are tinted by the vertex colour; coloured ones are drawn in their own colours) ---------- */
    XTD('brick', 128, 64, 40, 20, (g, w, h, r) => {
      g.fillStyle = '#f2ede6'; g.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++) for (let i = -1; i < 4; i++) { const x = i * 32 + (row % 2 ? 16 : 0), y = row * 16, v = .66 + r() * .2; g.fillStyle = gry(v, .02); g.fillRect(x + 1.5, y + 1.5, 29, 13); g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(x + 1.5, y + 1.5, 29, 2.5); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 1.5, y + 12, 29, 2.5); if (r() < .18) { g.fillStyle = 'rgba(40,30,25,.25)'; g.fillRect(x + 4 + r() * 16, y + 4, 6, 5); } }
      specks(g, w, h, r, 160, ['#000', '#fff'], .6, 1.6, .04, .12);
    });
    XTD('planks', 128, 64, 40, 20, (g, w, h, r) => {
      for (let b = 0; b < 4; b++) { const y = b * 16, v = .7 + r() * .18; g.fillStyle = gry(v); g.fillRect(0, y, w, 16); g.strokeStyle = 'rgba(40,25,10,.16)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); const yy = y + 4 + k * 4 + r() * 2; g.moveTo(0, yy); for (let x = 0; x <= w; x += 16) g.lineTo(x, yy + Math.sin(x * .09 + b) * 1.2); g.stroke(); }
        g.fillStyle = 'rgba(20,12,6,.55)'; g.fillRect(0, y, w, 1.6); const j = b % 2 ? 64 : 0; g.fillRect(j, y, 1.6, 16); g.fillStyle = 'rgba(30,30,34,.7)'; g.fillRect(j + 4, y + 6, 2, 2); g.fillRect(j + 4 + (b % 2 ? -10 : 64) + 2, y + 6, 2, 2);
        if (r() < .5) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(r() * 100, y + 3, 20 + r() * 20, 9); } }
    });
    XTD('conc', 128, 192, 40, 60, (g, w, h, r) => {
      g.fillStyle = gry(.86); g.fillRect(0, 0, w, h); specks(g, w, h, r, 260, ['#000', '#fff', '#6a6458'], .8, 2.4, .04, .14);
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(60,55,45,' + (.05 + r() * .06) + ')'; g.beginPath(); g.ellipse(10 + r() * 108, 20 + r() * 150, 8 + r() * 16, 6 + r() * 12, 0, 0, T2); g.fill(); }
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 63, w, 1.4); g.fillRect(0, 127, w, 1.4);
      for (let y = 32; y < h; y += 64) for (let x = 16; x < w; x += 48) { g.fillStyle = 'rgba(40,38,34,.5)'; g.beginPath(); g.arc(x, y, 2.4, 0, T2); g.fill(); }
      const gr = g.createLinearGradient(0, h - 40, 0, h); gr.addColorStop(0, 'rgba(50,45,35,0)'); gr.addColorStop(1, 'rgba(50,45,35,.32)'); g.fillStyle = gr; g.fillRect(0, h - 40, w, 40);
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(60,50,40,.12)'; g.fillRect(8 + r() * 112, 64 + r() * 60, 2 + r() * 3, 24 + r() * 40); }
      crackP(g, r, 40, 80, 8, 7, 1.3); crackP(g, r, 96, 150, 6, 6, 1);
    });
    XTD('corr', 128, 64, 40, 20, (g, w, h, r) => {
      for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * 8, 0, i * 8 + 8, 0); gr.addColorStop(0, gry(.68)); gr.addColorStop(.5, gry(.98)); gr.addColorStop(1, gry(.62)); g.fillStyle = gr; g.fillRect(i * 8, 0, 8, h); }
      for (let i = 0; i < 4; i++) { const x = r() * 110, y = r() * 40; g.fillStyle = 'rgba(150,70,25,.4)'; g.beginPath(); g.ellipse(x, y, 6 + r() * 10, 4 + r() * 7, 0, 0, T2); g.fill(); g.fillStyle = 'rgba(130,60,20,.25)'; g.fillRect(x - 2, y, 4, 20 + r() * 20); }
      g.fillStyle = 'rgba(40,40,45,.6)'; for (let x = 4; x < w; x += 16) { g.fillRect(x, 3, 1.6, 1.6); g.fillRect(x, 60, 1.6, 1.6); }
    });
    XTD('stone', 128, 64, 40, 20, (g, w, h, r) => {
      for (let row = 0; row < 2; row++) for (let i = -1; i < 2; i++) { const x = i * 64 + (row ? 32 : 0), y = row * 32; g.fillStyle = gry(.92 + r() * .06); g.fillRect(x, y, 64, 32); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 1, y + 1, 62, 1.5); g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, y, 1, 32); g.fillRect(x, y + 31, 64, 1); }
      specks(g, w, h, r, 60, ['#000'], .8, 1.4, .03, .06);
    });
    XTD('plaster', 64, 32, 40, 20, (g, w, h, r) => { g.fillStyle = gry(.95); g.fillRect(0, 0, w, h); specks(g, w, h, r, 120, ['#000', '#fff'], 1, 2.2, .02, .05); });
    XTD('slats', 64, 64, 40, 20, (g, w, h, r) => { for (let i = 0; i < 8; i++) { const gr = g.createLinearGradient(0, i * 8, 0, i * 8 + 8); gr.addColorStop(0, gry(.98)); gr.addColorStop(.8, gry(.8)); gr.addColorStop(1, gry(.55)); g.fillStyle = gr; g.fillRect(0, i * 8, w, 8); } specks(g, w, h, r, 30, ['#8a5030'], 1, 3, .1, .3); });
    XTD('chain', 32, 32, 6, 6, (g, w, h) => { g.strokeStyle = '#e6eaef'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 16); g.lineTo(16, 0); g.lineTo(32, 16); g.lineTo(16, 32); g.closePath(); g.moveTo(-16, 16); g.lineTo(0, 32); g.moveTo(48, 16); g.lineTo(32, 32); g.stroke(); }, 1, 1);
    XTD('barb', 128, 128, 40, 30, (g, w, h, r) => { g.strokeStyle = '#d8dde4'; g.lineWidth = 2; for (const y of [16, 44, 72, 100]) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * .2 + y) * 1.5); g.stroke(); for (let x = 6; x < w; x += 22) { g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke(); } } }, 1, 1);
    // floors (top faces, 40 units a repeat)
    XTD('dirt', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#8a6a48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.fillStyle = r() < .5 ? 'rgba(70,50,30,.25)' : 'rgba(170,140,100,.2)'; g.beginPath(); g.ellipse(r() * w, r() * h, 8 + r() * 18, 6 + r() * 12, r() * 3, 0, T2); g.fill(); } specks(g, w, h, r, 300, ['#5a4028', '#b09070', '#6f5a48'], 1, 3, .3, .7); });
    XTD('gravel', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#9c968a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = .45 + r() * .45; g.fillStyle = gry(v, .04); g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 2.4, 1 + r() * 1.8, r() * 3, 0, T2); g.fill(); } });
    XTD('fconc', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#b9b5ad'; g.fillRect(0, 0, w, h); specks(g, w, h, r, 300, ['#000', '#fff'], .8, 2.2, .04, .12); g.fillStyle = 'rgba(60,55,48,.35)'; g.fillRect(0, 0, w, 1.5); g.fillRect(0, 0, 1.5, h); g.fillRect(0, 63.5, w, 1); g.fillRect(63.5, 0, 1, h); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(50,45,40,.08)'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 14, 8 + r() * 10, 0, 0, T2); g.fill(); } crackP(g, r, 30, 90, 7, 6, 1.1); });
    XTD('asph', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#4a4b50'; g.fillRect(0, 0, w, h); specks(g, w, h, r, 700, ['#2a2b30', '#6a6b70', '#7a7468'], .8, 2, .3, .7); crackP(g, r, 50, 40, 9, 7, 1.4, 'rgba(15,15,18,.7)'); });
    XTD('grass', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#5a9a40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,200,.05)' : 'rgba(0,40,0,.05)'; g.fillRect(0, i * 32, w, 32); } for (let i = 0; i < 500; i++) { g.strokeStyle = r() < .5 ? 'rgba(40,90,30,.6)' : 'rgba(140,200,90,.5)'; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 3, y - 3 - r() * 3); g.stroke(); } });
    XTD('wfloor', 128, 128, 40, 40, (g, w, h, r) => { for (let b = 0; b < 8; b++) { const y = b * 16; g.fillStyle = gry(.74 + r() * .16); g.fillRect(0, y, w, 16); g.strokeStyle = 'rgba(40,25,10,.14)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, y + 4 + k * 4); g.bezierCurveTo(40, y + 2 + k * 4, 80, y + 7 + k * 4, w, y + 4 + k * 4); g.stroke(); } g.fillStyle = 'rgba(20,12,6,.45)'; g.fillRect(0, y, w, 1.3); g.fillRect((b * 48) % 128, y, 1.3, 16); } });
    XTD('tile', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = gry(.62); g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = gry(.9 + r() * .06); g.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(i * 32 + 3, j * 32 + 3, 12, 2); } });
    XTD('marble', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = gry(.96); g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(110,110,120,.28)'; g.lineWidth = 1.4; for (let i = 0; i < 6; i++) { g.beginPath(); let x = r() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (r() - .5) * 18; y += 8 + r() * 10; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, w, 1); g.fillRect(0, 0, 1, h); g.fillRect(0, 64, w, 1); g.fillRect(64, 0, 1, h); });
    XTD('parquet', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#5a3a1e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * 32, y = j * 32, hz = (i + j) % 2; for (let k = 0; k < 3; k++) { g.fillStyle = ['#a8743f', '#b9844c', '#94622f', '#c49058'][(r() * 4) | 0]; if (hz) g.fillRect(x + 1, y + 1 + k * 10.3, 30, 9.3); else g.fillRect(x + 1 + k * 10.3, y + 1, 9.3, 30); } } g.fillStyle = '#e8c25a'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); g.fillStyle = '#fff2b0'; g.fillRect(0, 1, w, .8); g.fillRect(1, 0, .8, h); });
    XTD('shingle', 128, 128, 40, 40, (g, w, h, r) => { for (let row = 0; row < 8; row++) { const y = row * 16, o = row % 2 ? 8 : 0; for (let x = -16; x < w + 16; x += 16) { g.fillStyle = gry(.66 + r() * .22); g.fillRect(x + o, y, 15, 16); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + 14, w, 2); } specks(g, w, h, r, 200, ['#000', '#fff'], .8, 1.6, .05, .12); });
    XTD('clay', 128, 128, 40, 40, (g, w, h, r) => { for (let row = 0; row < 6; row++) { const y = row * 21.33; for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); const v = .8 + r() * .14; gr.addColorStop(0, gry(v * .7)); gr.addColorStop(.45, gry(v)); gr.addColorStop(1, gry(v * .6)); g.fillStyle = gr; g.fillRect(x, y, 16, 22); } g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 19, w, 2.4); } });
    // property (roads: 80 units a tile, top-down: canvas up = back -Z, canvas down = front +Z)
    const asphalt = (g, w, h, r) => { g.fillStyle = '#4d4e54'; g.fillRect(0, 0, w, h); specks(g, w, h, r, 1600, ['#2e2f34', '#6c6d73', '#7c766a'], .8, 2.2, .3, .7); for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(25,25,28,.25)'; g.beginPath(); g.ellipse(30 + r() * 196, 30 + r() * 196, 10 + r() * 22, 6 + r() * 12, r() * 3, 0, T2); g.fill(); } crackP(g, r, 60 + r() * 120, 60 + r() * 120, 10, 9, 1.4, 'rgba(15,15,18,.7)'); };
    const pave = (g, w, h, r) => { g.fillStyle = '#b4b0a6'; g.fillRect(0, 0, w, h); specks(g, w, h, r, 500, ['#000', '#fff'], .8, 2, .05, .12); };
    const line = (g, c, wd, f) => { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); f(g); g.stroke(); };
    const YL = '#f2c230', WL = '#ecebe4';
    const dashV = (g, x, y0, y1) => { for (let y = y0 + 8; y < y1; y += 64) g.fillRect(x - 3, y, 6, 32); }, dashH = (g, y, x0, x1) => { for (let x = x0 + 8; x < x1; x += 64) g.fillRect(x, y - 3, 32, 6); };
    XTD('rd_s', 256, 256, 80, 80, (g, w, h, r) => { asphalt(g, w, h, r); g.fillStyle = YL; dashV(g, 128, 0, 256); g.fillStyle = WL; g.fillRect(18, 0, 4, 256); g.fillRect(234, 0, 4, 256); });
    XTD('rd_c', 256, 256, 80, 80, (g, w, h, r) => { pave(g, w, h, r); g.fillStyle = '#4d4e54'; g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 256, PI, PI * 1.5); g.closePath(); g.fill(); g.save(); g.beginPath(); g.moveTo(256, 256); g.arc(256, 256, 256, PI, PI * 1.5); g.closePath(); g.clip(); asphalt(g, w, h, r); g.restore(); g.setLineDash([32, 32]); line(g, YL, 6, g => g.arc(256, 256, 128, PI, PI * 1.5)); g.setLineDash([]); line(g, WL, 4, g => g.arc(256, 256, 236, PI, PI * 1.5)); line(g, WL, 4, g => g.arc(256, 256, 20, PI, PI * 1.5)); line(g, '#6f6b62', 6, g => g.arc(256, 256, 253, PI, PI * 1.5)); });
    XTD('rd_t', 256, 256, 80, 80, (g, w, h, r) => { asphalt(g, w, h, r); g.fillStyle = YL; dashH(g, 128, 0, 256); g.fillStyle = WL; g.fillRect(0, 18, 256, 4); line(g, WL, 4, g => g.arc(0, 256, 20, PI * 1.5, 0)); line(g, WL, 4, g => g.arc(256, 256, 20, PI, PI * 1.5)); g.fillStyle = WL; g.fillRect(132, 200, 102, 6); g.fillStyle = YL; g.fillRect(125, 206, 6, 50); });
    XTD('rd_x', 256, 256, 80, 80, (g, w, h, r) => { asphalt(g, w, h, r); for (const [x, y, a] of [[0, 0, 0], [256, 0, P2], [256, 256, PI], [0, 256, PI * 1.5]]) line(g, WL, 4, g => g.arc(x, y, 20, a, a + P2)); g.fillStyle = WL; g.fillRect(132, 228, 100, 6); g.fillRect(24, 22, 100, 6); g.fillRect(22, 132, 6, 100); g.fillRect(228, 24, 6, 100); g.fillStyle = YL; for (const [x, y, ww, hh] of [[125, 236, 6, 20], [125, 0, 6, 20], [0, 125, 20, 6], [236, 125, 20, 6]]) g.fillRect(x, y, ww, hh); });
    XTD('rd_z', 256, 256, 80, 80, (g, w, h, r) => { asphalt(g, w, h, r); g.fillStyle = YL; dashV(g, 128, 0, 64); dashV(g, 128, 192, 256); g.fillStyle = WL; g.fillRect(18, 0, 4, 256); g.fillRect(234, 0, 4, 256); for (let x = 30; x < 226; x += 24) g.fillRect(x, 84, 14, 88); g.fillRect(30, 70, 196, 4); g.fillRect(30, 182, 196, 4); });
    XTD('rd_e', 256, 256, 80, 80, (g, w, h, r) => { pave(g, w, h, r); g.save(); g.beginPath(); g.rect(0, 128, 256, 128); g.arc(128, 128, 128, 0, T2); g.clip(); asphalt(g, w, h, r); g.restore(); g.fillStyle = WL; g.fillRect(18, 128, 4, 128); g.fillRect(234, 128, 4, 128); line(g, WL, 4, g => g.arc(128, 128, 108, PI, 0)); g.fillStyle = YL; dashV(g, 128, 192, 256); line(g, '#6f6b62', 6, g => g.arc(128, 128, 125, PI, 0)); });
    XTD('rd_o', 256, 256, 160, 160, (g, w, h, r) => { pave(g, w, h, r); const k = 1.6; g.save(); g.beginPath(); g.arc(128, 128, 72 * k, 0, T2); g.rect(64, 0, 128, 256); g.rect(0, 64, 256, 128); g.clip(); asphalt(g, w, h, r); g.restore(); line(g, WL, 3, g => g.arc(128, 128, 70 * k, 0, T2)); g.setLineDash([16, 14]); line(g, WL, 3, g => g.arc(128, 128, 50 * k, 0, T2)); g.setLineDash([]); line(g, WL, 3, g => g.arc(128, 128, 32 * k, 0, T2)); g.fillStyle = YL; for (const [x, y, ww, hh] of [[126, 0, 4, 40], [126, 216, 4, 40], [0, 126, 40, 4], [216, 126, 40, 4]]) g.fillRect(x, y, ww, hh); });
    XTD('sw', 128, 128, 40, 40, (g, w, h, r) => { pave(g, w, h, r); g.fillStyle = 'rgba(60,55,48,.4)'; g.fillRect(0, 0, w, 1.6); g.fillRect(0, 0, 1.6, h); g.fillRect(0, 64, w, 1.2); g.fillRect(64, 0, 1.2, h); crackP(g, r, 90, 30, 5, 6, 1); g.fillStyle = 'rgba(40,40,30,.4)'; g.beginPath(); g.ellipse(30, 96, 3, 2, 0, 0, T2); g.fill(); });
    XTD('flag', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#5a9a40'; g.fillRect(0, 0, w, h); specks(g, w, h, r, 300, ['#3a7a2a', '#8ac060'], 1, 2.5, .4, .7); const P = [[22, 24], [74, 20], [112, 60], [30, 76], [78, 96], [24, 116], [108, 112]]; P.forEach(([x, y], i) => { g.fillStyle = ['#b8b2a4', '#a8a296', '#c4bdae', '#9e988c'][i % 4]; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * T2, rr = 15 + r() * 6; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * .85); } g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fill(); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x - 6, y - 8, 10, 3); }); });
    XTD('pavbrick', 128, 128, 40, 40, (g, w, h, r) => { g.fillStyle = '#6f4a3a'; g.fillRect(0, 0, w, h); for (let y = -16; y < h + 16; y += 16) for (let x = -32; x < w + 32; x += 16) { const k = ((x + y) / 16) & 1; g.fillStyle = ['#a8583e', '#b8664a', '#9a4e36', '#c27352'][(r() * 4) | 0]; if (k) g.fillRect(x + 1, y + 1, 30, 14); else g.fillRect(x + 1, y + 1, 14, 30); } });
    XTD('drive', 256, 256, 80, 80, (g, w, h, r) => { g.fillStyle = '#bdb8ae'; g.fillRect(0, 0, w, h); specks(g, w, h, r, 900, ['#000', '#fff'], .8, 2, .04, .1); g.fillStyle = 'rgba(60,55,48,.35)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); g.fillRect(0, 127, w, 2); g.fillRect(127, 0, 2, h); g.fillStyle = 'rgba(30,28,25,.28)'; g.beginPath(); g.ellipse(128, 140, 26, 16, 0, 0, T2); g.fill(); crackP(g, r, 200, 60, 7, 8, 1.2); });
    XTD('pavers', 256, 256, 80, 80, (g, w, h, r) => { g.fillStyle = '#8a8478'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 12; x < w; x += 24) { g.fillStyle = ['#cfc6b4', '#bdb39e', '#d8cfbd', '#b0a690'][(r() * 4) | 0]; g.fillRect(x + 1, y + 1, 22, 14); } g.fillStyle = '#6f675a'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 10, h); });
    XTD('park', 256, 256, 80, 80, (g, w, h, r) => { asphalt(g, w, h, r); g.fillStyle = WL; g.fillRect(0, 0, 3, 230); g.fillRect(253, 0, 3, 230); g.fillRect(126, 0, 4, 230); g.fillRect(0, 228, 256, 3); for (const x of [64, 192]) { g.fillStyle = '#9a958c'; g.fillRect(x - 34, 20, 68, 10); } });
    XTD('park1', 128, 256, 40, 80, (g, w, h, r) => { asphalt(g, w, h, r); g.fillStyle = WL; g.fillRect(0, 0, 4, 230); g.fillRect(124, 0, 4, 230); g.fillRect(0, 228, 128, 3); }, 0, 0, 80);
    XTD('parkev', 128, 256, 40, 80, (g, w, h, r) => { asphalt(g, w, h, r); g.fillStyle = '#2f8a5a'; g.fillRect(8, 30, 112, 194); g.fillStyle = WL; g.fillRect(0, 0, 4, 230); g.fillRect(124, 0, 4, 230); g.fillRect(0, 228, 128, 3); g.fillStyle = '#f4f6f0'; g.beginPath(); g.moveTo(70, 90); g.lineTo(46, 140); g.lineTo(64, 140); g.lineTo(54, 180); g.lineTo(84, 124); g.lineTo(66, 124); g.lineTo(76, 90); g.fill(); txt(g, 'EV', 64, 204, fnt(22), '#f4f6f0'); }, 0, 0, 80);

    /* ---------- small helpers ---------- */
    const bx = (h, x0, y0, z0, x1, y1, z1, c, o) => h.b((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c, o && o.bot ? o : Object.assign({ nb: 1 }, o));
    const plate = (h, x0, y0, x1, y1, z, c, o) => h.q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, o);   // a flat card facing +Z (o.ds both sides)
    const WM = { wood: ['planks', .14, '#5b3a22'], brick: ['brick', .3, '#e8e2d6'], concrete: ['conc', .1, '#4a4f59'], metal: ['corr', .1, '#3a3e48'], stone: ['stone', .04, '#f6f1e6'], interior: ['plaster', .04, '#f4f1ea'] };
    const xs = (mat, tag) => 'x:' + WM[mat][0] + (tag ? '|' + tag : '');
    const xc = (mat, m) => shd(m, WM[mat][1]);
    const GLS = '#bfe6ff';
    // an opener: the 'door' part(s) turn or slide with open(k), and anim(t, o) eases toward o.open
    function opener(h, f) {
      h.ud.door = true; h.ud.ctl = P => ({ open: k => f(P, cl(+k || 0, 0, 1)) });
      h.anim = (P, t, o) => { if (!o || o.open === undefined || !P.door) return; const u = P.door.userData; u.k = (u.k || 0) + (cl(+o.open || 0, 0, 1) - (u.k || 0)) * .12; f(P, u.k); };
    }
    // a horizontal band along a wall (skirting, plinth, cornice) that skips the hole
    function band(h, y0, y1, dep, c, hole, o) {
      const L = -20, R = 20; if (!hole || y1 <= hole.y0 || y0 >= hole.y1) return bx(h, L, y0, -dep / 2, R, y1, dep / 2, c, o);
      if (hole.x0 > L) bx(h, L, y0, -dep / 2, hole.x0, y1, dep / 2, c, o); if (hole.x1 < R) bx(h, hole.x1, y0, -dep / 2, R, y1, dep / 2, c, o);
    }
    /* ---------- walls: one builder, material x kind ---------- */
    // the wall body with an optional hole { x0, x1, y0, y1 } (units, x across, y up)
    function wallBody(h, mat, m, H, hole) {
      const s = xs(mat), c = xc(mat, m), o = { s, nb: 1, k: 1 }, z0 = -TH / 2, z1 = TH / 2;
      if (!hole) return bx(h, -20, 0, z0, 20, H, z1, c, o);
      if (hole.x0 > -20) bx(h, -20, 0, z0, hole.x0, H, z1, c, o); if (hole.x1 < 20) bx(h, hole.x1, 0, z0, 20, H, z1, c, o);
      if (hole.y0 > 0) bx(h, hole.x0, 0, z0, hole.x1, hole.y0, z1, c, o); if (hole.y1 < H) bx(h, hole.x0, hole.y1, z0, hole.x1, H, z1, c, o);
    }
    // the material's own trim (boards, coping, rails, cornice, skirting); lite leaves out the small extras (door and window pieces)
    function wallTrim(h, mat, m, H, hole, lite) {
      const D = TH + .8, d = { d: 1 }, F = TH / 2 + .05;
      if (mat === 'wood') { band(h, H - 2.4, H, D, '#5b3a22', hole); for (const x of [-19, 19]) bx(h, x - 1, 0, -D / 2, x + 1, H, D / 2, '#5b3a22', d); if (!lite) { h.b(-14, 8, TH / 2 + .3, 9, 2.6, .6, shd(m, .25), { rz: .35, d: 1 }); h.b(14, H - 14, -TH / 2 - .3, 9, 2.6, .6, shd(m, .2), { rz: -.3, d: 1 }); } }
      else if (mat === 'brick') { band(h, H - 2.4, H, D, '#a7a29a', hole); if (!lite) { plate(h, 11, 5, 15, 7, F, '#3a2a24', d); plate(h, -17, H - 12, -12, H - 10, F, '#3a2a24', d); } }
      else if (mat === 'concrete') { if (H > 30 && !lite) { h.l([12, H - .5, 0], [13.5, H + 3, 0], .35, K.rust, d); h.l([-6, H - .5, 0], [-6.5, H + 2.2, 0], .35, K.rust, d); } band(h, 0, 1.5, D, '#6f6a62', hole, d); }
      else if (mat === 'metal') { band(h, 0, 2.4, D, '#4a4f59', hole); band(h, H - 2.4, H, D, '#4a4f59', hole); if (H > 30) { plate(h, -15.5, 10, -8.5, 19, F + .05, '#8b4a2b', d); plate(h, 13, 26, 7, 33, -F - .05, '#8b4a2b', d); } }
      else if (mat === 'stone') { band(h, 0, 4, D, shd(m, -.12), hole); if (H > 30 && !lite) { band(h, H - 4, H - 2.6, TH + .4, shd(m, -.06), hole); band(h, H - 2.6, H, D, shd(m, .06), hole); } else band(h, H - 2.4, H, D, shd(m, .06), hole); }
      else if (mat === 'interior') { band(h, 0, 3, D, '#f4f1ea', hole); if (H > 30) band(h, H - 1.6, H, TH + .6, '#f4f1ea', hole, d); }
    }
    // the window frame, glass and sill
    function winFrame(h, mat, ho, fc, glassC, o) {
      o = o || {}; const f = 1.6, D = TH + .6, d = { d: 1 };
      bx(h, ho.x0, ho.y0, -D / 2, ho.x0 + f, ho.y1, D / 2, fc); bx(h, ho.x1 - f, ho.y0, -D / 2, ho.x1, ho.y1, D / 2, fc);
      bx(h, ho.x0 + f, ho.y1 - f, -D / 2, ho.x1 - f, ho.y1, D / 2, fc); if (ho.y0 > 0) bx(h, ho.x0 + f, ho.y0, -D / 2, ho.x1 - f, ho.y0 + f, D / 2, fc);
      if (glassC) plate(h, ho.x0 + f, ho.y0 + f, ho.x1 - f, ho.y1 - f, 0, glassC, { s: 'w' });
      if (!o.nomull) { const mx = (ho.x0 + ho.x1) / 2, my = ho.y0 + (ho.y1 - ho.y0) * .55; bx(h, mx - .6, ho.y0 + f, -.7, mx + .6, ho.y1 - f, .7, fc, d); bx(h, ho.x0 + f, my - .6, -.7, ho.x1 - f, my + .6, .7, fc, d); }
      if (ho.y0 > 0 && !o.nosill) bx(h, ho.x0 - 1.4, ho.y0 - 1.6, -TH / 2 - .4, ho.x1 + 1.4, ho.y0, TH / 2 + .4, o.sill || shd(fc, -.1), d);
    }
    const doorFrame = (h, ho, fc) => { const D = TH + .6; bx(h, ho.x0 - 1.4, 0, -D / 2, ho.x0, ho.y1 + 1.4, D / 2, fc); bx(h, ho.x1, 0, -D / 2, ho.x1 + 1.4, ho.y1 + 1.4, D / 2, fc); bx(h, ho.x0, ho.y1, -D / 2, ho.x1, ho.y1 + 1.4, D / 2, fc); };
    const HOLE = { window: { x0: -10, x1: 10, y0: 22, y1: 46 }, doorway: { x0: -11, x1: 11, y0: 0, y1: 46 } };
    // a glass curtain wall: aluminium frame and tinted panes (kind plain / window / doorway / low)
    function glassWall(h, m, kind, H) {
      const fc = '#3a3e48', f = 1.4, ho = kind === 'doorway' ? HOLE.doorway : null, g = { s: 'w', k: 1 };
      bx(h, -20, 0, -TH / 2, 20, 2.4, TH / 2, fc, { k: 1 }); bx(h, -20, H - 2, -TH / 2, 20, H, TH / 2, fc, { k: 1 });
      for (const x of [-20, 20]) bx(h, x === -20 ? -20 : 20 - f / 2 - .2, 0, -TH / 2, x === -20 ? -20 + f / 2 + .2 : 20, H, TH / 2, fc);
      if (ho) { doorFrame(h, ho, fc); plate(h, -20 + f, 2.4, ho.x0 - 1.4, H - 2, 0, m, g); plate(h, ho.x1 + 1.4, 2.4, 20 - f, H - 2, 0, m, g); plate(h, ho.x0, ho.y1 + 1.4, ho.x1, H - 2, 0, m, g); return; }
      plate(h, -20 + f, 2.4, 20 - f, H - 2, 0, m, g);
      if (H > 30) { bx(h, -.7, 2.4, -TH / 2, .7, H - 2, TH / 2, fc); if (kind === 'window') { bx(h, -20, 36, -TH / 2, 20, 37.6, TH / 2, fc); bx(h, -17, 38.6, -1.2, -3, 56, 1.2, fc, { d: 1 }); plate(h, -15.6, 40, -4.4, 54.6, 1.3, shd(m, .25), { s: 'w', d: 1 }); } else bx(h, -20, 20, -TH / 2 + .6, 20, 21, TH / 2 - .6, fc, { d: 1 }); }
    }
    function wall(h, mat, m, kind) {
      const H = kind === 'low' ? C : SH;
      if (mat === 'glass') return glassWall(h, m, kind, H);
      const ho = kind === 'window' ? HOLE.window : kind === 'doorway' ? HOLE.doorway : null;
      wallBody(h, mat, m, H, ho); wallTrim(h, mat, m, H, ho, kind === 'window');
      if (kind === 'window') winFrame(h, mat, ho, WM[mat][2], GLS); else if (kind === 'doorway') doorFrame(h, ho, WM[mat][2]);
      if (kind === 'low' && mat !== 'stone') bx(h, -20, H - 1.6, -TH / 2 - .4, 20, H, TH / 2 + .4, mat === 'wood' ? '#5b3a22' : mat === 'metal' ? '#4a4f59' : mat === 'brick' ? '#a7a29a' : '#cfcac0');
    }
    const PB = {};   // id -> (h, main colour or null, item)
    for (const mat of ['wood', 'brick', 'concrete', 'metal', 'glass', 'stone', 'interior']) {
      PB['wall_' + mat] = (h, m) => wall(h, mat, m, 'plain'); PB['wallw_' + mat] = (h, m) => wall(h, mat, m, 'window');
      PB['walld_' + mat] = (h, m) => wall(h, mat, m, 'doorway'); PB['walll_' + mat] = (h, m) => wall(h, mat, m, 'low');
    }
    /* doors: a doorway wall plus a leaf (part 'door', hinged on its left edge; 'door2' hinged on the right) */
    const swing = (P, k) => { P.door.rotation.y = -k * 1.75; if (P.door2) P.door2.rotation.y = k * 1.75; };
    function leaf(h, nm, hx, W, Hd, c, style, sgn) {
      sgn = sgn || 1; h.p(nm, [hx, 0, 0]); const X = v => v * sgn, x0 = Math.min(0, X(W)), x1 = Math.max(0, X(W)), d = { d: 1 };
      bx(h, x0, 0, -1.4, x1, Hd, 1.4, style === 'wood' ? shd(c, .15) : c, { k: 1, s: style === 'wood' ? 'x:planks' : 'b' });
      if (style === 'wood') h.b(X(W / 2), Hd * .3, 1.6, W * .8, 2.4, .6, shd(c, -.15), { rz: sgn * -.9, d: 1 });
      else if (style === 'panel') { plate(h, x0 + 3, 5, x1 - 3, Hd * .45, 1.45, shd(c, -.1), d); plate(h, x0 + 3, Hd * .52, x1 - 3, Hd - 5, 1.45, shd(c, -.1), d); plate(h, x1 - 3, 5, x0 + 3, Hd * .45, -1.45, shd(c, -.1), d); }
      else if (style === 'steel') bx(h, x0 + W * .3, Hd * .62, -1.6, x1 - W * .3, Hd * .8, 1.6, '#2a3a4f', d);
      bx(h, X(W - 3.6) - .6, Hd * .46, -2.4, X(W - 3.6) + .6, Hd * .46 + 3, 2.4, style === 'panel' ? K.gold : '#c9d1da', d); h.p();
    }
    // a framed glass panel standing at z (both edges and the glass)
    const pane = (h, x0, x1, y0, y1, z, fc, gc) => { bx(h, x0, y0, z - .6, x0 + 1.4, y1, z + .6, fc); bx(h, x1 - 1.4, y0, z - .6, x1, y1, z + .6, fc); plate(h, x0 + 1.4, y0, x1 - 1.4, y1, z, gc, { s: 'w' }); };
    Object.assign(PB, {
      door_wood: (h, m) => { const ho = HOLE.doorway; wallBody(h, 'wood', '#9a6a3f', SH, ho); wallTrim(h, 'wood', '#9a6a3f', SH, ho, 1); doorFrame(h, ho, '#5b3a22'); leaf(h, 'door', ho.x0, 22, 46, m, 'wood'); opener(h, swing); },
      door_metal: (h, m) => { const ho = HOLE.doorway; wallBody(h, 'metal', m, SH, ho); wallTrim(h, 'metal', m, SH, ho, 1); doorFrame(h, ho, '#3a3e48'); leaf(h, 'door', ho.x0, 22, 46, shd(m, -.15), 'steel'); plate(h, -5, 49, 5, 52, TH / 2 + .1, '#e8b92c', { d: 1 }); opener(h, swing); },
      door_glass: (h, m) => { const ho = { x0: -16, x1: 16, y0: 0, y1: 50 }, fc = '#3a3e48'; wallBody(h, 'stone', '#e9e6df', SH, ho); wallTrim(h, 'stone', '#e9e6df', SH, ho, 1); doorFrame(h, ho, fc); pane(h, 0, 16, 0, 50, -1, fc, m);
        h.p('door', [-16, 0, 0]); pane(h, 0, 16.4, 0, 50, 1, fc, m); bx(h, 12, 18, 1.6, 13, 30, 2.4, '#c9d1da', { d: 1 }); h.p(); opener(h, (P, k) => { P.door.position.x = -16 + k * 15; }); },
      door_barn: (h, m) => { const ho = { x0: -12, x1: 12, y0: 0, y1: 44 }; wallBody(h, 'wood', '#6e4a2c', SH, ho); wallTrim(h, 'wood', '#6e4a2c', SH, ho, 1); bx(h, -20, 46, TH / 2, 20, 48, TH / 2 + 1.2, '#2a2d35');
        h.p('door', [0, 0, 0]); bx(h, -13, 0, TH / 2 + 1, 13, 46, TH / 2 + 2.6, shd(m, .12), { k: 1, s: 'x:planks' }); for (const y of [2, 40]) bx(h, -13, y, TH / 2 + 2.6, 13, y + 3, TH / 2 + 3.4, shd(m, -.2)); h.b(0, 21, TH / 2 + 3, 30, 2.6, .8, shd(m, -.2), { rz: .82 }); for (const x of [-9, 9]) bx(h, x - 1.4, 44, TH / 2 + 1.2, x + 1.4, 47, TH / 2 + 2.2, '#2a2d35', { d: 1 }); h.p(); opener(h, (P, k) => { P.door.position.x = k * 24; }); },
      door_double: (h, m) => { const ho = { x0: -15, x1: 15, y0: 0, y1: 50 }; wallBody(h, 'stone', '#e8e2d6', SH, ho); wallTrim(h, 'stone', '#e8e2d6', SH, ho, 1); doorFrame(h, ho, K.goldD); bx(h, -17, 51.4, -TH / 2 - .4, 17, 54, TH / 2 + .4, '#f6f1e6');
        leaf(h, 'door', -15, 15, 50, m, 'panel'); leaf(h, 'door2', 15, 15, 50, m, 'panel', -1); opener(h, swing); },
      door_vault: (h, m) => { const ho = { x0: -12, x1: 12, y0: 0, y1: 44 }; wallBody(h, 'concrete', '#8a8c90', SH, ho); wallTrim(h, 'concrete', '#8a8c90', SH, ho, 1); const D = TH + 1.6; bx(h, -15, 0, -D / 2, -12, 47, D / 2, '#e8b92c'); bx(h, 12, 0, -D / 2, 15, 47, D / 2, '#e8b92c'); bx(h, -15, 44, -D / 2, 15, 47, D / 2, '#e8b92c'); for (let i = 0; i < 5; i++) plate(h, -15, 3 + i * 9, -12, 6 + i * 9, D / 2 + .05, '#25272d', { d: 1 });
        h.p('door', [-12, 0, 0]); bx(h, 0, 0, -2, 24, 44, 2.4, m, { k: 1 }); h.c(12, 24, 2.6, 6, 1.4, shd(m, -.2), { ax: 'z', n: 6 }); bx(h, 11, 17, 3, 13, 31, 4.2, '#c9d1da', { d: 1 }); bx(h, 5, 23, 3, 19, 25, 4.2, '#c9d1da', { d: 1 }); for (const y of [6, 36]) bx(h, -1, y, 2.4, 4, y + 3, 3.2, '#2a2d35', { d: 1 }); h.p(); opener(h, (P, k) => { P.door.rotation.y = -k * 1.5; }); },
    });
    /* windows */
    Object.assign(PB, {
      win_boarded: (h, m) => { const ho = HOLE.window; wallBody(h, 'wood', m, SH, ho); wallTrim(h, 'wood', m, SH, ho, 1); winFrame(h, 'wood', ho, '#4a3020', null, { nomull: 1, nosill: 1 }); plate(h, ho.x0, ho.y0, ho.x1, ho.y1, -.4, '#1e1a18', { ds: 1 }); for (const [y, a] of [[26, .12], [33, -.08], [40, .16]]) h.b(0, y, TH / 2 + .6, 24, 4, .8, shd(m, .2 - a), { rz: a }); },
      win_broken: (h, m) => { const ho = HOLE.window; wallBody(h, 'brick', m, SH, ho); wallTrim(h, 'brick', m, SH, ho); winFrame(h, 'brick', ho, '#6f6a62', null, { nomull: 1 });
        for (const [a, b, c2] of [[[-8.4, 23.6], [-1, 23.6], [-8.4, 33]], [[8.4, 44.4], [2, 44.4], [8.4, 36]], [[8.4, 23.6], [4, 23.6], [8.4, 28]]]) h.tri([a[0], a[1], 0], [b[0], b[1], 0], [c2[0], c2[1], 0], GLS, { s: 'w' });
        h.b(0, 33, .2, 16, 1, .4, '#5a4a3a', { rz: .5, d: 1 }); bx(h, -8, 0, TH / 2, 2, 1, TH / 2 + 3, '#7f7a72', { d: 1 }); },
      win_big: (h, m) => { const ho = { x0: -17, x1: 17, y0: 10, y1: 52 }; wallBody(h, 'interior', '#e9e6df', SH, ho); band(h, 0, 3, TH + .8, '#d8d2c6', ho); winFrame(h, 'interior', ho, '#2b2d33', m, { nomull: 1 }); bx(h, -.6, 11.6, -.8, .6, 50.4, .8, '#2b2d33'); },
      win_arched: (h, m) => {
        const sh = () => { const s = new THREE.Shape(); s.moveTo(-20, 0); s.lineTo(20, 0); s.lineTo(20, SH); s.lineTo(-20, SH); s.closePath(); const p = new THREE.Path(); p.moveTo(-9, 18); p.lineTo(9, 18); p.lineTo(9, 38); p.absarc(0, 38, 9, 0, PI, false); p.closePath(); s.holes.push(p); return s; };
        h.ex('archwall', sh, TH, 0, 0, -TH / 2, shd(m, .04), { s: 'x:stone', k: 1 }); band(h, 0, 4, TH + .8, shd(m, -.12)); band(h, SH - 2.4, SH, TH + .8, shd(m, .06));
        plate(h, -9, 18, 9, 38, 0, GLS, { s: 'w' }); for (let i = 0; i < 6; i++) { const a0 = i / 6 * PI, a1 = (i + 1) / 6 * PI; h.tri([0, 38, 0], [Math.cos(a0) * 9, 38 + Math.sin(a0) * 9, 0], [Math.cos(a1) * 9, 38 + Math.sin(a1) * 9, 0], GLS, { s: 'w' }); }
        bx(h, -.5, 18, -.6, .5, 46.6, .6, K.goldD, { d: 1 }); bx(h, -9, 30, -.6, 9, 31, .6, K.goldD, { d: 1 }); bx(h, -11, 16.4, -TH / 2 - .6, 11, 18, TH / 2 + .6, '#f6f1e6'); bx(h, -1.7, 45, -TH / 2 - .5, 1.7, 49.4, TH / 2 + .5, '#f6f1e6', { d: 1 }); },
      win_shutter: (h, m) => { const ho = HOLE.window; wallBody(h, 'interior', '#e0d6c0', SH, ho); wallTrim(h, 'interior', '#e0d6c0', SH, ho); winFrame(h, 'interior', ho, '#f4f1ea', GLS);
        for (const s of [-1, 1]) { const x0 = s < 0 ? ho.x0 - 11 : ho.x1 + 1; bx(h, x0, ho.y0, TH / 2, x0 + 10, ho.y1, TH / 2 + 1.2, shd(m, .1), { s: 'x:slats' }); } },
    });
    /* ---------- fences and gates (2 cells x 0.3, 1.5 cells tall) ---------- */
    function fenceIn(h, mat, m, x0, x1, H) {
      const W = x1 - x0, d = { d: 1 };
      if (mat === 'wood') { const c = m, n = 7, pw = W / n; for (const y of [6, H - 9]) bx(h, x0, y, -2, x1, y + 2.4, -.6, shd(c, -.22), { k: 1 }); for (let i = 0; i < n; i++) { if (i === 4) { h.b(x0 + pw * (i + .5), 0, 0, pw - 1.2, H - 4, 1.2, shd(c, .1), { rz: .22, nb: 1 }); continue; } const ht = H - 2 - (i % 3 === 1 ? 2.5 : 0); bx(h, x0 + pw * i + .6, 0, -.6, x0 + pw * (i + 1) - .6, ht, .6, shd(c, (i % 2) * .08), { nb: 1 }); } }
      else if (mat === 'chain') { bx(h, x0, 2, -.15, x1, H - 1, .15, shd(m, .3), { s: 'x:chain', k: 1 }); h.c((x0 + x1) / 2, H - 1, 0, .9, W, shd(m, .1), { ax: 'x', n: 5, open: 1 }); bx(h, x0, 1.4, -.4, x1, 2.4, .4, shd(m, -.1), { d: 1 }); }
      else if (mat === 'barbed') { bx(h, x0, 1, -.1, x1, H, .1, shd(m, .3), { s: 'x:barb', k: 1 }); }
      else if (mat === 'industrial') { for (const y of [5, H - 8]) bx(h, x0, y, -1.8, x1, y + 2, -.4, shd(m, -.2), { k: 1 }); const n = 8, pw = W / n; for (let i = 0; i < n; i++) { const x = x0 + pw * (i + .5); bx(h, x - 1.3, 0, -.4, x + 1.3, H - 2, .6, m); h.tri([x - 1.2, H - 2, .6], [x + 1.2, H - 2, .6], [x, H + 1, .6], m); h.tri([x + 1.2, H - 2, -.4], [x - 1.2, H - 2, -.4], [x, H + 1, -.4], shd(m, -.1)); } const cx = (x0 + x1) / 2 + pw / 2; plate(h, cx - 4, H * .45, cx + 4, H * .45 + 6, .7, '#e8b92c', d); plate(h, cx - 2.6, H * .45 + 1.2, cx + 2.6, H * .45 + 4.8, .75, '#25272d', d); }
      else if (mat === 'concrete') { bx(h, x0, 0, -2, x1, H - 2, 2, shd(m, .1), { s: 'x:conc', nb: 1, k: 1 }); bx(h, x0, H - 2, -2.6, x1, H, 2.6, shd(m, -.1)); h.b((x0 + x1) / 2 + 4, 10, 2.1, 9, 5, .1, '#c43a6a', { d: 1, rz: .1 }); h.b((x0 + x1) / 2 - 2, 12, 2.15, 6, 3, .1, '#3d7fd6', { d: 1, rz: -.2 }); }
      else if (mat === 'luxury') { for (const y of [3, H - 5]) bx(h, x0, y, -.7, x1, y + 1.6, .7, m, { k: 1 }); const n = 6, pw = W / n; for (let i = 0; i < n; i++) { const x = x0 + pw * (i + .5); bx(h, x - .6, 0, -.6, x + .6, H - 1, .6, '#25272d'); h.c(x, H - 1, 0, 1.3, 3.4, m, { r2: 0, n: 4, open: 1, d: 1 }); } }
    }
    function fencePosts(h, mat, m, H) {
      const d = { k: 1 };
      for (const x of [-18.6, 18.6]) {
        if (mat === 'wood') bx(h, x - 1.4, 0, -1.4, x + 1.4, H + 1, 1.4, shd(m, -.3), d);
        else if (mat === 'chain' || mat === 'barbed') { h.c(x, 0, 0, 1.2, H + 1, mat === 'barbed' ? '#6e4a2c' : shd(m, .1), { n: 6, open: 1, k: 1 }); if (mat === 'chain') h.c(x, H + 1, 0, 1.5, 1.2, shd(m, .1), { n: 6, r2: .6, d: 1 }); }
        else if (mat === 'industrial') bx(h, x - 1.4, 0, -1.6, x + 1.4, H + 2, 1.6, shd(m, -.3), d);
        else if (mat === 'concrete') bx(h, x - 1.4, 0, -2.8, x + 1.4, H + 1, 2.8, shd(m, -.05), { s: 'x:conc', k: 1 });
        else if (mat === 'luxury') { bx(h, x - 1.4, 0, -2.8, x + 1.4, H + 2, 2.8, '#e8e2d6', { s: 'x:stone', k: 1 }); h.s(x, H + 3.4, 0, 1.6, m, { oct: 1, d: 1 }); }
      }
    }
    for (const mat of ['wood', 'chain', 'barbed', 'industrial', 'concrete', 'luxury']) {
      PB['fence_' + mat] = (h, m) => { const H = 1.5 * C - 2; fencePosts(h, mat, m, H); fenceIn(h, mat, m, -17.2, 17.2, H); };
      PB['gate_' + mat] = (h, m) => { const H = 1.6 * C - 3; fencePosts(h, mat, m, H); h.p('door', [-17.2, 0, 0]); fenceIn(h, mat, m, 0, 34.4, H); const fc = mat === 'wood' ? shd(m, -.3) : mat === 'concrete' ? '#6f7378' : mat === 'luxury' ? m : shd(m, -.2);
        bx(h, 0, 0, -.9, 1.6, H, .9, fc); bx(h, 32.8, 0, -.9, 34.4, H, .9, fc); if (mat === 'wood' || mat === 'chain') h.l([1.6, 2, 0], [32.8, H - 2, 0], .6, fc, { d: 1 }); bx(h, 31, H * .5, -1.8, 32.6, H * .5 + 3, 1.8, '#c9d1da', { d: 1 }); h.p(); opener(h, swing); };
    }
    /* ---------- floors (2x2 tiles, top at 0.05 cell) ---------- */
    const FL = { dirt: ['dirt'], gravel: ['gravel'], concrete: ['fconc'], asphalt: ['asph'], grass: ['grass'], wood: ['wfloor', .12], tile: ['tile', .04], marble: ['marble', .02], luxury: ['parquet'] };
    for (const k in FL) PB['floor_' + k] = (h, m) => {
      const [t, l] = FL[k]; bx(h, -20, 0, -20, 20, 1, 20, m ? shd(m, l || 0) : '#ffffff', { s: 'x:' + t, nb: 1, k: 1 });
      if (k === 'grass') for (const [x, z] of [[-11, 8], [9, -12], [13, 12]]) h.c(x, 1, z, 1.6, 2.6, '#4f8a34', { r2: 0, n: 4, d: 1, s: 'leaf|leaf' });
      if (k === 'dirt') { h.s(-9, .6, 6, 1.6, '#7f7a72', { sy: .5, d: 1 }); h.s(11, .6, -10, 1.1, '#6f6a62', { sy: .6, d: 1 }); }
    };
    /* ---------- roofs (2x2, sitting on the walls of the story below) ---------- */
    function slope(h, s, c, side) {
      const A = [-20, 0, 20], B = [20, 0, 20], Cc = [20, 20, -20], D = [-20, 20, -20], E = [20, 0, -20], F = [-20, 0, -20];
      h.q(A, B, Cc, D, c, { s, k: 1 }); h.q(E, F, D, Cc, side, { k: 1 }); h.q(A, F, E, B, shd(side, -.2), { k: 1 }); h.tri(B, E, Cc, side, { k: 1 }); h.tri(A, D, F, side, { k: 1 });
    }
    function gable(h, W, D, y0, H, s, c, side, ov) {
      ov = ov || 0; const x0 = -W / 2 - ov, x1 = W / 2 + ov, A = [x0, y0, D / 2 + ov], B = [x1, y0, D / 2 + ov], R1 = [x1, y0 + H, 0], R0 = [x0, y0 + H, 0], E = [x1, y0, -D / 2 - ov], F = [x0, y0, -D / 2 - ov];
      h.q(A, B, R1, R0, c, { s, k: 1 }); h.q(E, F, R0, R1, c, { s, k: 1 }); h.tri(B, E, R1, side, { k: 1 }); h.tri(A, R0, F, side, { k: 1 }); h.q(A, F, E, B, shd(side, -.2), { k: 1 });
    }
    const ridge = (h, s, c, side) => gable(h, 40, 40, 0, 20, s, c, side);
    Object.assign(PB, {
      roof_tin: (h, m) => { const t = .14; h.b(0, 3, 0, 40, 1.2, 40.6, shd(m, .1), { s: 'x:corr|snow', rx: t, k: 1 }); for (const z of [-14, 0, 14]) bx(h, -20, 0, z - 1.5, 20, 2.6 - z * t, z + 1.5, '#5b3a22', { d: 1 }); },
      roof_flat: (h, m) => { bx(h, -20, 0, -20, 20, 4, 20, '#c9c4ba', { s: 'x:fconc|snow', nb: 1, k: 1 }); bx(h, -20, 3.4, 19, 20, 4.6, 20, '#9d9890', { d: 1 }); h.c(10, 4, -8, 2.2, 4, '#8f98a6', { n: 6, d: 1 }); h.c(10, 8, -8, 3, 1, '#6a7078', { n: 6, d: 1 }); },
      roof_shingle: (h, m) => { slope(h, 'x:shingle|snow', shd(m, .1), '#8a7a66'); bx(h, -20, -1, 19.2, 20, 1.2, 20.6, '#e8e2d6', { d: 1 }); },
      roof_ridge: (h, m) => { ridge(h, 'x:shingle|snow', shd(m, .1), '#8a7a66'); h.b(0, 19, 0, 40, 2.4, 4, shd(m, -.25), { rx: PI / 4, d: 1 }); },
      roof_tile: (h, m) => { slope(h, 'x:clay|snow', shd(m, .12), '#d8c3a0'); h.c(0, 1, 19.6, 1.8, 40, shd(m, -.1), { ax: 'x', n: 6, d: 1 }); },
      roof_glass: (h, m) => { const fc = '#3a3e48'; m = m || '#bfe6ff'; bx(h, -19, 1.6, -19, 19, 2.4, 19, m, { s: 'w|snow', k: 1 }); for (const v of [-19.4, 19.4]) { bx(h, v - .6, 0, -20, v + .6, 3, 20, fc, { k: 1 }); bx(h, -20, 0, v - .6, 20, 3, v + .6, fc, { k: 1 }); } bx(h, -.6, .4, -19, .6, 3, 19, fc); bx(h, -19, .4, -.6, 19, 3, .6, fc); },
      roof_garden: (h, m) => { bx(h, -20, 0, -20, 20, 3, 20, '#9d9890', { k: 1 }); bx(h, -20, 3, -20, 20, 4.6, 20, '#ffffff', { s: 'x:grass|snow', nb: 1, k: 1 }); for (const [x, z, r] of [[-10, -8, 5], [11, 9, 4], [-12, 12, 3.4]]) h.s(x, 4 + r * .6, z, r, '#4f9a3c', { s: 'leaf|leaf', d: 1 }); for (const [x, z, c] of [[6, -10, '#ff6b8b'], [9, -6, '#ffd34d'], [2, 12, '#b07aff']]) h.s(x, 6, z, 1.3, c, { oct: 1, d: 1 }); },
    });
    /* ---------- stairs (2x4 cells, one story: you walk in at the front and climb toward the back) ---------- */
    function solidStairs(h, s, c, side, n, W, Dp, H) {
      const run = Dp / n, rise = H / n, x0 = -W / 2, x1 = W / 2;
      for (let i = 0; i < n; i++) { const zf = Dp / 2 - i * run, zb = zf - run, y0 = i * rise, y1 = y0 + rise;
        h.q([x0, y1, zf], [x1, y1, zf], [x1, y1, zb], [x0, y1, zb], c, { s, k: 1 }); h.q([x0, y0, zf], [x1, y0, zf], [x1, y1, zf], [x0, y1, zf], shd(c, -.08), { s, k: 1 });
        h.q([x1, 0, zf], [x1, 0, zb], [x1, y1, zb], [x1, y1, zf], side, { s, k: 1 }); h.q([x0, 0, zf], [x0, y1, zf], [x0, y1, zb], [x0, 0, zb], side, { s, k: 1 }); }
      h.q([x1, 0, -Dp / 2], [x0, 0, -Dp / 2], [x0, H, -Dp / 2], [x1, H, -Dp / 2], side, { s, k: 1 });
    }
    Object.assign(PB, {
      stairs_concrete: (h, m) => { solidStairs(h, 'x:conc', shd(m, .1), shd(m, -.05), 12, 40, 80, SH); h.l([19, 8, 38], [19, 64, -38], .6, '#4a4f59', { d: 1 }); },
      stairs_marble: (h, m) => { solidStairs(h, 'x:marble', m, shd(m, -.04), 12, 40, 80, SH); for (const x of [-18.5, 18.5]) h.l([x, 12, 38], [x, 68, -36], .7, K.goldD, { d: 1 }); },
      stairs_wood: (h, m) => { const n = 10, run = 80 / n, rise = SH / n; for (let i = 0; i < n; i++) bx(h, -18, (i + 1) * rise - 1.6, 40 - (i + 1) * run, 18, (i + 1) * rise, 40 - i * run, shd(m, (i % 2) * .06), { nb: 1, k: 1 }); const a = Math.atan2(SH, 80);
        for (const x of [-19, 19]) h.b(x, SH / 2 - 3, 0, 2, 7, Math.hypot(80, SH) - 6, shd(m, -.25), { rx: a, k: 1 }); h.l([19, 14, 39], [19, 70, -38], .7, shd(m, -.2), { d: 1 }); h.l([19, 0, 39], [19, 14, 39], .9, shd(m, -.25), { d: 1 }); },
      stairs_metal: (h, m) => { h.c(0, 0, 0, 2.2, SH + 8, '#4a4f59', { n: 6, open: 1, k: 1 }); const n = 9; for (let i = 0; i < n; i++) { const a = -i / n * PI * 1.6 + P2, y = (i + 1) * SH / n - 1.2; h.b(Math.cos(a) * 10, y, -Math.sin(a) * 10, 18, 1.2, 8, i % 2 ? m : shd(m, -.08), { ry: a, k: 1 }); }
        const pts = []; for (let i = 0; i <= 2; i++) { const a = -i / 2 * PI * 1.6 + P2; pts.push([Math.cos(a) * 18.5, 12 + i * SH / 2 * .9, -Math.sin(a) * 18.5]); } h.pl(pts, .5, '#3a3e48', { d: 1 }); },
    });
    /* ---------- pillars (0.6 x 0.6 cells, one story) ---------- */
    Object.assign(PB, {
      pillar_wood: (h, m) => { bx(h, -4, 0, -4, 4, SH - 2, 4, m, { k: 1 }); bx(h, -5.4, SH - 2.6, -5.4, 5.4, SH, 5.4, shd(m, -.2)); bx(h, -5, 0, -5, 5, 1.6, 5, '#4a4f59', { d: 1 }); for (const y of [12, 40]) bx(h, -4.2, y, -4.2, 4.2, y + 1.2, 4.2, shd(m, -.25), { d: 1 }); },
      pillar_brick: (h, m) => { bx(h, -5.6, 0, -5.6, 5.6, SH - 3, 5.6, shd(m, .3), { s: 'x:brick', nb: 1, k: 1 }); bx(h, -6, SH - 3, -6, 6, SH, 6, '#a7a29a'); },
      pillar_concrete: (h, m) => { bx(h, -5.4, 0, -5.4, 5.4, SH - 2, 5.4, shd(m, .1), { s: 'x:conc', nb: 1, k: 1 }); bx(h, -6, SH - 2, -6, 6, SH, 6, shd(m, -.1)); h.l([3, SH - 6, 5.5], [4.5, SH - 14, 5.5], .3, '#3a3530', { d: 1 }); },
      pillar_steel: (h, m) => { for (const z of [-5, 5]) bx(h, -6, 0, z - .8, 6, SH, z + .8, m, { k: 1 }); bx(h, -.8, 0, -4.2, .8, SH, 4.2, shd(m, -.15), { k: 1 }); bx(h, -6, 0, -6, 6, 1.4, 6, '#3a3e48', { d: 1 }); for (const y of [10, 30, 50]) for (const x of [-4, 4]) h.b(x, y, 5.9, .9, .9, .3, '#2a2d35', { d: 1 }); },
      pillar_marble: (h, m) => { bx(h, -6, 0, -6, 6, 3.4, 6, shd(m, -.06), { k: 1 }); h.c(0, 3.4, 0, 4.6, 2.4, m, { n: 10, open: 1, r2: 4.2, d: 1 }); h.c(0, 5.4, 0, 4.2, SH - 11, m, { n: 10, open: 1, k: 1, r2: 3.6 }); h.c(0, SH - 6.4, 0, 3.6, 3.2, m, { n: 10, open: 1, r2: 5.6, d: 1 }); bx(h, -6, SH - 3.2, -6, 6, SH, 6, shd(m, .05), { k: 1 }); h.c(0, SH - 7.6, 0, 3.75, 1.2, K.gold, { n: 10, open: 1, d: 1 }); },
    });
    /* ---------- balconies (2 x 1, open at the back where the wall is) ---------- */
    function rail(h, c, post, H, n, nb) {
      h.b(0, H, 9, 40, 1.4, 2, c, { k: 1, nb: 1 }); h.b(-19, H, -1, 2, 1.4, 18, c, { k: 1, nb: 1 }); h.b(19, H, -1, 2, 1.4, 18, c, { k: 1, nb: 1 });
      for (let i = 0; i <= n; i++) h.b(-19 + i * 38 / n, 3, 9, post, H - 3, post, c, { nb: 1 });
      for (const x of [-19, 19]) for (let i = 0; i < nb; i++) h.b(x, 3, 5 - i * 9, post, H - 3, post, c, { nb: 1 });
    }
    Object.assign(PB, {
      balcony_wood: (h, m) => { bx(h, -20, 0, -10, 20, 3, 10, shd(m, .1), { s: 'x:wfloor', nb: 1, k: 1 }); rail(h, shd(m, -.15), 1.4, 18, 6, 1); },
      balcony_iron: (h, m) => { bx(h, -20, 0, -10, 20, 2.4, 10, '#8a8c90', { s: 'x:conc', k: 1 }); rail(h, shd(m, -.35), .7, 17, 7, 1); },
      balcony_glass: (h, m) => { bx(h, -20, 0, -10, 20, 2.4, 10, '#e8e2d6', { s: 'x:marble', k: 1 }); bx(h, -19.4, 2.4, 8.4, 19.4, 17, 9.2, m, { s: 'w', k: 1 }); for (const x of [-19.4, 18.6]) bx(h, x, 2.4, -9, x + .8, 17, 8.4, m, { s: 'w' }); h.b(0, 17, 9, 40, 1.2, 1.4, '#dfe6ee'); h.b(-19.4, 17, 0, 1.4, 1.2, 20, '#dfe6ee'); h.b(19.4, 17, 0, 1.4, 1.2, 20, '#dfe6ee'); bx(h, -20, 1.6, 9.6, 20, 2.2, 10, '#ffe9b0', { s: 'g', d: 1 }); },
    });
    /* ---------- garage doors (3 cells wide: piers, a header and a door that rolls or lifts up) ---------- */
    function garage(h, s, c, door) {
      const z0 = -TH / 2, z1 = TH / 2; bx(h, -30, 0, z0, -24, SH, z1, c, { s, nb: 1, k: 1 }); bx(h, 24, 0, z0, 30, SH, z1, c, { s, nb: 1, k: 1 }); bx(h, -24, 48, z0, 24, SH, z1, c, { s, nb: 1, k: 1 });
      h.p('door', [0, 48, 0]); door(); h.p(); opener(h, (P, k) => { P.door.scale.y = 1 - k * .9; });
    }
    Object.assign(PB, {
      garage_roll: (h, m) => { garage(h, 'x:conc', '#a7a39b', () => { bx(h, -24, -48, -1.2, 24, 0, 1.2, shd(m, .12), { s: 'x:slats', k: 1 }); bx(h, -24, -48, -1.6, 24, -46, 1.6, '#3a3e48'); bx(h, -4, -44, 1.2, 4, -42.6, 2, '#2a2d35', { d: 1 }); h.b(12, -20, 1.3, 8, 6, .2, '#8b4a2b', { d: 1 }); }); bx(h, -24, 48, TH / 2, 24, 54, TH / 2 + 2, '#5d6672', { d: 1 }); for (const x of [-24, 24]) bx(h, x - .8, 0, -1.4, x + .8, 48, 1.4, '#4a4f59'); bx(h, -30, 0, TH / 2, 30, 2, TH / 2 + 1, '#e8b92c', { d: 1 }); },
      garage_wood: (h, m) => { garage(h, 'x:brick', '#c08a6a', () => { bx(h, -24, -48, -1.2, 24, 0, 1.2, shd(m, .12), { s: 'x:planks', k: 1 }); for (const x of [-12, 12]) { bx(h, x - 11, -47, 1.2, x + 11, -45, 1.8, shd(m, -.25)); h.b(x, -24, 1.6, 30, 2.4, .6, shd(m, -.25), { rz: x > 0 ? .9 : -.9, d: 1 }); } bx(h, -22, -10, .8, 22, -4, 1.4, '#2a3a4f', { d: 1 }); for (const x of [-22, 22]) for (const y of [-40, -16]) plate(h, x - 2, y, x + 2, y + 1.4, 1.3, '#25272d', { d: 1 }); }); bx(h, -26, 48, -TH / 2 - .4, 26, 50, TH / 2 + .4, '#e8e2d6', { d: 1 }); },
      garage_glass: (h, m) => { garage(h, 'x:stone', '#efe9de', () => { const fc = '#c9d1da'; plate(h, -23, -47, 23, -1, 0, m || '#8fd8ff', { s: 'w', k: 1 }); for (const y of [-48, -32.6, -17.3, -2]) bx(h, -24, y, -1, 24, y + 2, 1, fc); for (const x of [-24, -8.7, 6.6, 22]) bx(h, x, -46, -1, x + 2, -2, 1, fc); }); bx(h, -26, 48, TH / 2, 26, 49.4, TH / 2 + 1, '#ffe9b0', { s: 'g', d: 1 }); },
    });
    /* ---------- foundations and upper floors ---------- */
    Object.assign(PB, {
      found_concrete: (h) => { bx(h, -20, 0, -20, 20, 5, 20, '#c4bfb6', { s: 'x:conc', nb: 1, k: 1 }); bx(h, -20, 4.4, -20, 20, 5, 20, '#cfcac0', { s: 'x:fconc', nb: 1, d: 1 }); },
      found_stone: (h) => { bx(h, -20, 0, -20, 20, 4, 20, '#d6cdbd', { s: 'x:stone', nb: 1, k: 1 }); bx(h, -20, 4, -20, 20, 5, 20, '#ece6da', { s: 'x:marble', nb: 1, k: 1 }); },
      slab_wood: (h) => { bx(h, -20, 1.4, -20, 20, 4, 20, '#b0805a', { s: 'x:wfloor', nb: 1, k: 1 }); for (const x of [-14, 0, 14]) bx(h, x - 1.4, 0, -20, x + 1.4, 1.4, 20, '#5b3a22', { d: 1 }); },
      slab_concrete: (h) => { bx(h, -20, 0, -20, 20, 4, 20, '#bdb8ae', { s: 'x:fconc', k: 1 }); },
      slab_marble: (h) => { bx(h, -20, 0, -20, 20, 3, 20, '#d8d2c6', { k: 1 }); bx(h, -20, 3, -20, 20, 4, 20, '#f6f2ea', { s: 'x:marble', nb: 1, k: 1 }); bx(h, -20, 2.4, 19.6, 20, 3, 20, K.goldD, { d: 1 }); },
    });
    /* ---------- property: roads (4x4, markings connect), paths, drives and parking ---------- */
    const flat = (h, key, W, D, y, o) => bx(h, -W / 2, 0, -D / 2, W / 2, y, D / 2, '#ffffff', Object.assign({ s: 'x:' + key, nb: 1, k: 1 }, o));
    const slot = (x, z) => ({ x, z, a: -P2 });
    Object.assign(PB, {
      road_straight: h => flat(h, 'rd_s', 80, 80, 1), road_corner: h => flat(h, 'rd_c', 80, 80, 1), road_t: h => flat(h, 'rd_t', 80, 80, 1),
      road_cross: h => { flat(h, 'rd_x', 80, 80, 1); h.c(-30, 1, -30, 2.4, .2, '#3a3a40', { n: 8, d: 1 }); }, road_cross_walk: h => flat(h, 'rd_z', 80, 80, 1),
      road_end: h => { flat(h, 'rd_e', 80, 80, 1); h.b(0, 1, -32, 26, 3, 1.4, '#e84a3c', { d: 1 }); for (const x of [-12, 12]) h.b(x, 1, -32, 1.4, 6, 1.4, '#4a4f59', { d: 1 }); h.b(0, 4, -32, 26, 1.6, 1.6, '#ecebe4', { d: 1 }); },
      roundabout: (h, m, it) => { flat(h, 'rd_o', 160, 160, 1); h.c(0, 0, 0, 30, 3, '#b4b0a6', { n: 16, k: 1 }); h.c(0, 3, 0, 28, .8, '#5a9a40', { n: 16 }); h.s(0, 8, 0, 9, '#4f9a3c', { s: 'leaf|leaf' }); h.c(0, 3, 0, 1.6, 10, '#5b3a22', { n: 5, d: 1 }); h.s(0, 16, 0, 7, '#5aa848', { s: 'leaf|leaf', d: 1 });
        for (let i = 0; i < 8; i++) { const a = i / 8 * T2; h.s(Math.cos(a) * 20, 4.4, Math.sin(a) * 20, 2.4, ['#ff6b8b', '#ffd34d', '#b07aff', '#ffffff'][i % 4], { d: 1 }); } },
      sidewalk: h => { flat(h, 'sw', 40, 40, 2); bx(h, -20, 0, 18.6, 20, 2.3, 20, '#cfcac0', { d: 1 }); },
      walkway_stone: h => flat(h, 'flag', 40, 40, 1),
      walkway_brick: h => { flat(h, 'pavbrick', 40, 40, 1.4); for (const x of [-20, 18.6]) bx(h, x, 0, -20, x + 1.4, 1.8, 20, '#8a8478', { d: 1 }); },
      driveway_concrete: h => flat(h, 'drive', 80, 80, 1.2),
      driveway_pavers: h => { flat(h, 'pavers', 80, 80, 1.2); for (const x of [-40, 38.6]) bx(h, x, 0, -40, x + 1.4, 1.8, 40, '#6f675a', { d: 1 }); },
      parking_lot: h => { flat(h, 'park', 80, 80, 1); for (const x of [-20, 20]) h.b(x, 1, -33, 20, 1.6, 3, '#9a958c', { d: 1 }); h.ud.carSlots = [slot(-20, 2), slot(20, 2)]; },
      parking_space: h => { flat(h, 'park1', 40, 80, 1); h.b(0, 1, -33, 20, 1.6, 3, '#9a958c', { d: 1 }); h.ud.carSlots = [slot(0, 2)]; },
      parking_ev: h => { flat(h, 'parkev', 40, 80, 1); bx(h, -6, 0, -40, 6, 30, -34, '#e8ecef', { k: 1 }); bx(h, -4.4, 16, -34, 4.4, 26, -33.4, '#16181e'); bx(h, -3.4, 17, -33.4, 3.4, 25, -33.2, '#3dd98a', { s: 'g' }); bx(h, -6.2, 29, -40.2, 6.2, 30.4, -33.8, '#2f8a5a'); h.pl([[5, 14, -33.6], [9, 8, -30], [7, 1.2, -26]], .6, '#25272d', { n: 4, d: 1 }); h.ud.carSlots = [slot(0, 6)]; h.ud.light = { y: 22, col: '#3dd98a', r: 26 }; },
    });
    /* ---------- landscaping ---------- */
    const LF = 'leaf|leaf', BK = '#6b4a30';
    const blob = (h, x, y, z, r, c, o) => h.s(x, y, z, r, c, Object.assign({ s: LF }, o));
    const trunk = (h, x, z, r, H, c, o) => h.c(x, 0, z, r, H, c || BK, Object.assign({ n: 6, open: 1, r2: r * .7, k: 1 }, o));
    function flowers(h, pts, m, y) { pts.forEach(([x, z], i) => { const c = i % 3 === 2 ? shd(m, .35) : m; h.l([x, y, z], [x, y + 4, z], .3, '#3f7a2e', { n: 3, d: 1 }); h.s(x, y + 4.6, z, 1.7, c, { oct: 1, sy: .7 }); if (i % 2) h.s(x, y + 5.3, z, .7, '#ffe27a', { oct: 1, d: 1 }); }); }
    Object.assign(PB, {
      tree_oak: h => { trunk(h, 0, 0, 3.4, 40); h.l([0, 26, 0], [9, 38, 3], 1.2, BK, { d: 1 }); h.l([0, 30, 0], [-8, 42, -2], 1.1, BK, { d: 1 }); blob(h, 0, 54, 0, 16, '#4f9a3c', { k: 1 }); blob(h, 10, 46, 6, 10, '#5aa848'); blob(h, -10, 48, -5, 11, '#478c36'); blob(h, -4, 47, 10, 9, '#529e3e'); blob(h, 5, 50, -11, 9, '#4a9238'); blob(h, 3, 66, -3, 10, '#5fb04a'); h.c(0, 0, 0, 5, 1.2, '#5a4028', { n: 6, r2: 3.4, d: 1 }); },
      tree_pine: h => { trunk(h, 0, 0, 2.8, 24, '#5a3a24'); [[22, 18, 30], [42, 14, 26], [60, 10, 24], [76, 6, 20]].forEach(([y, r, ht], i) => h.c(0, y, 0, r, ht, i % 2 ? '#2f6a3a' : '#2a5f34', { r2: 0, n: 7, s: LF, k: i < 2 ? 1 : 0 })); },
      tree_birch: h => { trunk(h, 0, 0, 2.2, 56, '#ecebe4'); for (const [y, s] of [[10, 1], [22, -1], [34, 1], [44, -1]]) plate(h, s * 1.3 - 1, y, s * 1.3 + 1, y + 1, 1.7, '#25272d', { d: 1 }); h.l([0, 38, 0], [-7, 50, 2], .8, '#ecebe4', { d: 1 }); blob(h, 0, 74, 0, 12, '#8cc24a', { k: 1, sy: 1.3 }); blob(h, -9, 60, 5, 9, '#9bcc55', { sy: 1.2 }); blob(h, 9, 62, -4, 9, '#7db542', { sy: 1.2 }); blob(h, 3, 58, 10, 8, '#86bd4c', { sy: 1.2 }); blob(h, -3, 64, -11, 8, '#92c650', { sy: 1.2 }); },
      tree_dead: h => { trunk(h, 0, 0, 3.2, 44, '#4a3a30'); for (const [a, b, r] of [[[0, 30, 0], [14, 52, 6], 1.4], [[0, 38, 0], [-12, 60, -5], 1.2], [[0, 44, 0], [3, 72, -8], 1.2], [[9, 44, 3], [18, 50, 14], .7], [[-6, 48, -2], [-18, 52, 6], .7], [[2, 60, -4], [10, 74, -14], .6], [[0, 34, 0], [-6, 46, 14], .8]]) h.l(a, b, r, '#4a3a30'); h.s(16, 51, 7, 2, '#25272d', { sy: .9, d: 1 }); h.s(18, 53, 7.4, 1, '#25272d', { d: 1 }); },
      tree_palm: h => { const pts = [[0, 0], [2, 24], [5, 50], [7, 76], [8, 90]]; for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1]; h.c(pts[i - 1][0] - 4, pts[i - 1][1], 0, 3.2 - i * .4, Math.hypot(dx, dy) + 1, i % 2 ? '#8a6a48' : '#7a5a3a', { n: 6, open: 1, rz: -Math.atan2(dx, dy), k: 1 }); }
        for (let k = 0; k < 8; k++) { const a = k / 8 * T2 + .2, L = k % 2 ? 22 : 26; h.b(4 + Math.cos(a) * L * .45, 84 - (k % 2) * 3, Math.sin(a) * L * .45, L, .8, 7, k % 2 ? '#3f9a3a' : '#4aa845', { ry: -a, rz: -.5, s: LF, k: k < 4 }); } for (let k = 0; k < 3; k++) h.s(4 + Math.cos(k * 2) * 2.4, 86, Math.sin(k * 2) * 2.4, 1.8, '#6a4a2a', { d: 1 }); },
        for (let k = 0; k < 7; k++) { const a = k / 7 * T2; h.b(13 + Math.cos(a) * 11, 88, Math.sin(a) * 11, 24, .8, 6, k % 2 ? '#3f9a3a' : '#4aa845', { ry: -a, rz: -.35, s: LF }); } for (let k = 0; k < 3; k++) h.s(13 + Math.cos(k * 2) * 2.4, 88, Math.sin(k * 2) * 2.4, 1.8, '#6a4a2a', { d: 1 }); },
      tree_cherry: h => { trunk(h, 0, 0, 3, 34, '#4a3030'); h.l([0, 24, 0], [-10, 38, 2], 1.3, '#4a3030', { d: 1 }); h.l([0, 28, 0], [10, 40, -2], 1.3, '#4a3030', { d: 1 }); blob(h, 0, 50, 0, 15, '#ffb0c8', { k: 1 }); blob(h, -11, 42, 4, 11, '#ff9ab8'); blob(h, 11, 44, -3, 11, '#ffc4d6'); blob(h, 0, 44, 11, 9, '#ffa8c2'); blob(h, 2, 46, -11, 9, '#ffb8cc'); blob(h, 2, 62, 1, 9, '#ffbcd0'); for (let i = 0; i < 6; i++) { const a = i * 1.1; h.b(Math.cos(a) * (8 + i * 1.6), .1, Math.sin(a) * (8 + i), 2, .2, 1.6, '#ffb0c8', { ry: a, d: 1 }); } },
      tree_willow: h => { trunk(h, 0, 0, 4.4, 50, '#5a4030'); blob(h, 0, 62, 0, 27, '#7aa84a', { hemi: 1, sy: .7, k: 1 }); blob(h, 0, 72, 0, 14, '#86b452', { sy: .7 }); for (let k = 0; k < 12; k++) { const a = k / 12 * T2, r = 22 + (k % 2) * 4, L = 30 + (k % 3) * 8; h.c(Math.cos(a) * r, 64 - L, Math.sin(a) * r, 1, L, k % 2 ? '#6f9e42' : '#82b252', { r2: 4.4, n: 4, open: 1, s: LF }); } },
      bush: h => { blob(h, 0, 8, 0, 9, '#4f9a3c', { k: 1 }); blob(h, -5, 6, 4, 6, '#5aa848'); blob(h, 5, 6, -3, 6.4, '#478c36'); blob(h, 4, 5, 6, 5, '#529e3e', { d: 1 }); for (const [x, y, z] of [[3, 11, 6], [-6, 9, 6], [7, 7, 5]]) h.s(x, y, z, 1, '#d8402e', { oct: 1, d: 1 }); },
      hedge: h => { bx(h, -19, 0, -7, 19, 21, 7, '#3f8a36', { s: LF, k: 1 }); for (let i = 0; i < 4; i++) blob(h, -15 + i * 10, 21, (i % 2) * 2 - 1, 5.6, i % 2 ? '#4a9a3e' : '#3f8a36', { sy: .5, d: 1 }); bx(h, -19.4, 0, -7.4, 19.4, 3, 7.4, '#4a3424', { d: 1 }); },
      topiary: (h, m) => { h.c(0, 0, 0, 7, 8, '#c0623a', { r2: 8.6, n: 8, k: 1 }); h.c(0, 8, 0, 9, 1.4, '#a8502e', { n: 8, open: 1, d: 1 }); h.c(0, 8, 0, .8, 30, BK, { n: 4, open: 1 }); blob(h, 0, 16, 0, 7.4, '#3f8a36', { k: 1 }); blob(h, 0, 31, 0, 5.4, '#478c36'); blob(h, 0, 38.4, 0, 2.6, '#4f9a3c', { d: 1 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; h.s(Math.cos(a) * 7.6, 16 + Math.sin(i * 2) * 3, Math.sin(a) * 7.6, 1.4, m, { oct: 1, d: 1 }); } },
      flowerbed: (h, m) => { for (const z of [-9, 9]) bx(h, -19, 0, z - 1, 19, 5, z + 1, '#8a5a33'); for (const x of [-19, 19]) bx(h, x - 1, 0, -8, x + 1, 5, 8, '#8a5a33'); bx(h, -18, 0, -8, 18, 4.2, 8, '#4a3424', { k: 1 }); const P = []; for (let i = 0; i < 10; i++) P.push([-15 + i * 3.4, (i % 2 ? 3 : -3) + (i % 3 - 1)]); flowers(h, P, m, 4.2); for (let i = 0; i < 5; i++) blob(h, -14 + i * 7, 5, 0, 2.4, '#4f9a3c', { sy: .6, d: 1 }); },
      flowerpot: (h, m) => { for (const [x, z, s] of [[-5, -4, 1], [5, -3, .8], [0, 5, .9]]) { h.c(x, 0, z, 3.8 * s, 7 * s, '#c0623a', { r2: 4.6 * s, n: 7, k: 1 }); h.c(x, 7 * s - .4, z, 4.2 * s, .4, '#4a3424', { n: 7, open: 1, d: 1 }); blob(h, x, 8 * s, z, 2.8 * s, '#4f9a3c', { sy: .7 }); flowers(h, [[x - 1.6, z], [x + 1.6, z + 1], [x, z - 1.6]], m, 7 * s); } },
      rock: h => { h.s(-1, 4, -1, 1, '#8f8a82', { sx: 9, sy: 5.4, sz: 7.4, ry: .4, k: 1 }); h.s(6, 2, 5, 1, '#7f7a72', { sx: 3.4, sy: 2.4, sz: 3, d: 1 }); },
      boulder: h => { h.s(-2, 12, 0, 1, '#8f8a82', { sx: 17, sy: 14, sz: 15, ry: .7, k: 1 }); h.s(11, 6, 8, 1, '#7f7a72', { sx: 8, sy: 6.6, sz: 7, ry: .2 }); h.s(-4, 23, -2, 1, '#6f8a4a', { sx: 9, sy: 3, sz: 8, d: 1 }); },
      pond: h => { const cy = () => new THREE.CylinderGeometry(1, 1, 1, 14); h.g('pcy14', cy, M4(0, .7, 0, 0, 0, 0, 38, 1.4, 28), '#7a6a52', { k: 1, imp: 1e8 }); h.g('pcy14', cy, M4(0, 1.5, 0, 0, 0, 0, 34, .5, 24.5), '#3fa8dc', { s: 'water|water', imp: 1e8 });
        for (let i = 0; i < 11; i++) { const a = i / 11 * T2 + .2; h.s(Math.cos(a) * 36, 1.6, Math.sin(a) * 26.5, 1, i % 2 ? '#8f8a82' : '#a7a29a', { sx: 4.4, sy: 2.6, sz: 3.4, ry: a }); }
        for (const [x, z, r] of [[-12, 6, 4], [8, -8, 3.4], [16, 8, 2.8]]) { h.c(x, 1.8, z, r, .3, '#4f9a3c', { n: 7, d: 1 }); } h.s(-12, 2.6, 6, 1.4, '#ff9ab8', { oct: 1, d: 1 }); for (let i = 0; i < 4; i++) h.c(-26 + i * 2.4, 1.4, -10 + (i % 2) * 3, .6, 6 + i, '#5a8a3a', { r2: 0, n: 3, s: LF, d: 1 }); },
      fountain_small: h => { h.la(0, 0, 0, [[0, 0], [17, 0], [18, 6], [16.4, 6.4], [15.4, 2]], 12, '#c9c2b4', { k: 1 }); h.c(0, 0, 0, 15.6, 4.6, '#3fb4e6', { n: 12, s: 'water|water' }); h.c(0, 2, 0, 3, 18, '#d8d2c6', { n: 8, r2: 2 }); h.la(0, 18, 0, [[2, 0], [9, 3], [8.4, 4], [1.6, 2]], 10, '#d8d2c6'); h.c(0, 19.6, 0, 7.6, 2, '#5ac4f0', { n: 10, s: 'water|water' }); h.c(0, 20, 0, 1.4, 12, '#d8d2c6', { n: 6, r2: .8 });
        h.p('jet', [0, 32, 0]); h.c(0, -1, 0, 1.6, 6, '#bfe8ff', { r2: .2, n: 6, s: 'water|water' }); h.s(0, 5, 0, 2, '#dff4ff', { s: 'water|water', d: 1 }); h.p(); h.anim = (P, t) => { const k = 1 + Math.sin(t * 5) * .12; P.jet.scale.set(1, k, 1); }; },
      gardenbed: h => { for (const z of [-9, 9]) bx(h, -19, 0, z - 1, 19, 6, z + 1, '#8a6a48'); for (const x of [-19, 19]) bx(h, x - 1, 0, -8, x + 1, 6, 8, '#8a6a48'); bx(h, -18, 0, -8, 18, 5, 8, '#4a3424', { k: 1 }); for (let i = 0; i < 5; i++) blob(h, -14 + i * 7, 6.4, -4, 2.6, '#7cc24a', { sy: .7 }); for (let i = 0; i < 5; i++) { h.c(-14 + i * 7, 5, 4, .8, 3, '#f08a2c', { r2: .2, n: 4, rx: PI, d: 1 }); h.c(-14 + i * 7, 5, 4, .5, 3, '#4f9a3c', { r2: 0, n: 3, d: 1 }); } h.l([16, 5, 0], [16, 10, 0], .4, '#b5824f', { d: 1 }); h.s(16, 9, 1.4, 1.2, '#d8402e', { oct: 1, d: 1 }); },
      lawn_tufts: h => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 6 + (i * 7) % 12; h.c(Math.cos(a) * r, 0, Math.sin(a) * r, 2 + (i % 3), 4 + (i % 4) * 1.4, i % 2 ? '#5a9a40' : '#4a8a34', { r2: 0, n: 4, s: LF }); } for (const [x, z] of [[8, 5], [-11, -7], [3, -13]]) h.s(x, 4, z, 1, '#ffe27a', { oct: 1, d: 1 }); },
      bench_park: (h, m) => { for (const x of [-15, 15]) { h.b(x, 0, 5, 1.6, 9, 1.6, '#25272d'); h.b(x, 0, -3, 1.6, 9, 1.6, '#25272d'); h.l([x, 9, -4], [x, 21, -7], .8, '#25272d'); h.b(x, 8, 1, 1.6, 1.2, 10, '#25272d'); } for (let i = 0; i < 3; i++) h.b(0, 9, 6 - i * 3, 38, 1.2, 2.4, i % 2 ? shd(m, -.08) : m, { k: i === 1 }); for (let i = 0; i < 2; i++) h.b(0, 13 + i * 4, -5.2 - i * .9, 38, 2.4, 1, m, { rx: -.2 }); },
      picnic: (h, m) => { bx(h, -19, 14, -8, 19, 16, 8, m, { k: 1 }); for (const s of [-1, 1]) { bx(h, -19, 8, s * 14 - 3.4, 19, 9.4, s * 14 + 3.4, shd(m, -.08)); for (const x of [-13, 13]) h.l([x, 0, s * 15], [x, 15, s * 2], .8, shd(m, -.3)); } for (const x of [-13, 13]) bx(h, x - .8, 7, -15, x + .8, 8, 15, shd(m, -.3), { d: 1 }); h.c(8, 16, 0, 2.4, 3.6, '#e8402e', { n: 6, d: 1 }); plate(h, -9, 16.1, -3, 16.1, 0, '#e8e2d6', { d: 1 }); },
      birdbath: h => { h.la(0, 0, 0, [[5, 0], [5, 2], [2.4, 4], [1.8, 16], [3.4, 19]], 8, '#c9c2b4', { k: 1 }); h.la(0, 18, 0, [[2, 0], [9, 3], [9.6, 5], [8.6, 5.4], [7.8, 3.4]], 10, '#d8d2c6'); h.c(0, 20.4, 0, 8, .6, '#5ac4f0', { n: 10, s: 'water|water' }); h.s(5, 25, 0, 2, '#3d7fd6', { sz: 1.4, d: 1 }); h.s(5, 27.4, 1.6, 1.2, '#3d7fd6', { d: 1 }); h.c(5, 27.4, 3, .5, 1.2, '#ffd23f', { ax: 'z', r2: 0, n: 4, d: 1 }); },
      gazebo: (h, m) => { h.c(0, 0, 0, 38, 4, '#c9c2b4', { n: 8, k: 1 }); h.c(0, 4, 0, 37, .6, '#b5824f', { n: 8, d: 1 }); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * T2, x = Math.cos(a) * 34, z = Math.sin(a) * 34; h.c(x, 4, z, 1.6, 44, '#f4f1ea', { n: 5, open: 1 }); if (i !== 1) h.b(x * .96, 10, z * .96, 26, 1.4, 1, '#f4f1ea', { ry: -a - P2, d: 1 }); }
        h.c(0, 48, 0, 42, 2, '#f4f1ea', { n: 8 }); h.c(0, 50, 0, 42, 12, m, { r2: 0, n: 8, s: 'b|snow', k: 1 }); h.c(0, 60, 0, 1, 6, K.goldD, { n: 4, d: 1 }); h.s(0, 66, 0, 1.6, K.gold, { d: 1 }); },
      arch_vine: (h, m) => { for (const x of [-16, 16]) { bx(h, x - 1.2, 0, -9, x + 1.2, 40, -7, '#f4f1ea', { k: 1 }); bx(h, x - 1.2, 0, 7, x + 1.2, 40, 9, '#f4f1ea', { k: 1 }); for (const y of [12, 28]) bx(h, x - .6, y, -7, x + .6, y + 1, 7, '#f4f1ea', { d: 1 }); } h.t(0, 40, -8, 17.2, 1.2, '#f4f1ea', { up: 1, arc: PI, rs: 3, ts: 7 }); h.t(0, 40, 8, 17.2, 1.2, '#f4f1ea', { up: 1, arc: PI, rs: 3, ts: 7 });
        for (let i = 0; i < 7; i++) { const a = i / 6 * PI; blob(h, Math.cos(a) * 17, 40 + Math.sin(a) * 17, 0, 5, i % 2 ? '#4f9a3c' : '#5aa848'); h.s(Math.cos(a) * 17, 40 + Math.sin(a) * 17 + 2, 5, 1.5, i % 3 ? m : shd(m, .3), { oct: 1 }); h.s(Math.cos(a) * 15, 40 + Math.sin(a) * 15, -5, 1.3, m, { oct: 1, d: 1 }); } for (const x of [-16, 16]) for (const y of [10, 24]) blob(h, x, y, 0, 3.6, '#478c36', { d: 1 }); },
        for (let i = 0; i < 9; i++) { const a = i / 8 * PI; blob(h, Math.cos(a) * 17, 40 + Math.sin(a) * 17, 0, 4.4, i % 2 ? '#4f9a3c' : '#5aa848'); h.s(Math.cos(a) * 17, 40 + Math.sin(a) * 17 + 2, 4, 1.4, i % 3 ? m : shd(m, .3), { oct: 1, d: 1 }); } for (const x of [-16, 16]) for (const y of [8, 20, 30]) blob(h, x, y, 0, 3.4, '#478c36', { d: 1 }); },
      sandbox: (h, m) => { m = m || '#e84a3c'; for (const z of [-18, 18]) bx(h, -19, 0, z - 1.4, 19, 5, z + 1.4, '#b5824f'); for (const x of [-18, 18]) bx(h, x - 1.4, 0, -17, x + 1.4, 5, 17, '#a8743f'); bx(h, -17, 0, -17, 17, 3.6, 17, '#e8d39a', { k: 1 }); h.s(-6, 3.6, 4, 1, '#d8c38a', { sx: 6, sy: 2.4, sz: 5 }); h.c(7, 3.6, -6, 2.4, 4, m, { r2: 3.2, n: 8, d: 1 }); h.l([10, 4, 6], [13, 9, 9], .5, shd(m, .2), { d: 1 }); h.b(-10, 3.8, -8, 4, .6, 3, '#f2c230', { d: 1 }); },
      playground: (h, m) => { const P = '#25272d', H = 24, X0 = -30; for (const x of [X0 - 10, X0 + 10]) for (const z of [-22, -2]) h.b(x, 0, z, 2, H + 18, 2, P); bx(h, X0 - 11, H, -23, X0 + 11, H + 2, -1, '#b5824f', { k: 1 }); h.c(X0, H + 18, -12, 17, 10, m, { r2: 0, n: 4, ry: PI / 4, s: 'b|snow' });
        h.b(X0, H / 2 - 2, 16, 12, 1.4, 34, m, { rx: .68, k: 1 }); for (const x of [X0 - 6, X0 + 6]) h.b(x, H / 2 - 1, 16, 1, 3, 34, shd(m, -.15), { rx: .68, d: 1 }); for (let i = 0; i < 5; i++) h.b(X0 - 15, 3 + i * 4.6, -12, 1.4, 1, 10, '#f2c230', { d: 1 }); for (const z of [-17, -7]) h.b(X0 - 15, 0, z, 1.2, H, 1.2, '#f2c230');
        for (const x of [8, 40]) { h.l([x, 0, -38], [x, 40, -26], 1, '#3c8de8'); h.l([x, 0, -14], [x, 40, -26], 1, '#3c8de8'); } h.c(24, 40, -26, 1, 34, '#3c8de8', { ax: 'x', n: 6 });
        for (const x of [16, 32]) { h.l([x - 3, 40, -26], [x - 3, 13, -26], .3, '#8f98a6', { d: 1 }); h.l([x + 3, 40, -26], [x + 3, 13, -26], .3, '#8f98a6', { d: 1 }); h.b(x, 12, -26, 8, 1.2, 5, '#e84a3c'); }
        h.c(26, 0, 18, 12, 2, '#e8d39a', { n: 10 }); for (let k = 0; k < 4; k++) h.s(26 + Math.cos(k) * 6, 2.4, 18 + Math.sin(k * 2) * 6, 1.4, ['#e84a3c', '#3c8de8', '#f2c230', '#46b86a'][k], { oct: 1, d: 1 }); },
        h.b(-4, H / 2 - 2, -2, 28, 1.4, 12, m, { rz: -.62, k: 1 }); for (const z of [-8, 4]) h.b(-4, H / 2 - 1, z, 28, 3, 1, shd(m, -.15), { rz: -.62, d: 1 }); for (let i = 0; i < 5; i++) h.b(-26, 3 + i * 4.4, 9, 10, 1, 1.4, '#f2c230', { d: 1 }); for (const x of [-31, -21]) h.b(x, 0, 9, 1.2, H, 1.2, '#f2c230');
        for (const s of [-1, 1]) { h.l([20, 0, s * 18], [30, 36, s * 4], 1, '#3c8de8'); h.l([40, 0, s * 18], [30, 36, s * 4], 1, '#3c8de8'); } h.c(30, 36, 0, 1, 40, '#3c8de8', { ax: 'z', n: 6 }); void 0;
        for (const z of [-8, 8]) { h.l([30, 36, z - 3], [30, 12, z - 3], .3, '#8f98a6', { d: 1 }); h.l([30, 36, z + 3], [30, 12, z + 3], .3, '#8f98a6', { d: 1 }); h.b(30, 11, z, 5, 1.2, 8, '#e84a3c'); } },
    });
    /* ---------- lighting (the glow colour is the colour variant) ---------- */
    const PL = '#3a3e48', lit = (h, y, m, r) => { h.ud.light = { y, col: m, r }; }, gl = m => shd(m, .3);   // lamp glass: pale by day (glow .6), bright at night
    // a neon sign card drawn for each colour
    function neonCard(kind, hex) {
      const key = 'pcn' + kind + hex; if (DRAW[key]) return key;
      DRAW[key] = kind === 'open' ? [128, 64, (g) => { neonP(g, shd(hex, -.1), 4, g => g.rect(6, 6, 116, 52)); neonT(g, 'OPEN', 64, 34, 34, hex); }, 1] : [128, 64, (g) => { neonP(g, hex, 6, g => { g.moveTo(8, 24); g.lineTo(78, 24); g.lineTo(78, 10); g.lineTo(120, 32); g.lineTo(78, 54); g.lineTo(78, 40); g.lineTo(8, 40); g.closePath(); }); }, 1];
      return key;
    }
    Object.assign(PB, {
      streetlight: (h, m) => { const z = -7; h.c(0, 0, z, 3.4, 4, PL, { n: 6, r2: 2.6 }); h.c(0, 4, z, 1.6, 86, PL, { n: 6, open: 1, r2: 1.1, k: 1 }); h.pl([[0, 88, z], [0, 94, z + 6], [0, 94, z + 13]], .9, PL); bx(h, -4, 91, z + 10, 4, 95, z + 20, '#4a4f59'); bx(h, -3, 90.2, z + 11, 3, 91, z + 19, gl(m), { s: 'g', bot: 1 }); plate(h, -1.5, 20, 1.5, 28, z + 1.7, '#e8e2d6', { d: 1 }); lit(h, 88, m, 90); },
      streetlight2: (h, m) => { h.c(0, 0, 0, 3.6, 4, PL, { n: 6, r2: 2.8 }); h.c(0, 4, 0, 1.8, 86, PL, { n: 6, open: 1, r2: 1.2, k: 1 }); for (const s of [-1, 1]) { h.pl([[0, 88, 0], [0, 93, s * 6], [0, 93, s * 15]], .9, PL); bx(h, -4, 90, s * 15 - 5, 4, 94, s * 15 + 5, '#4a4f59'); bx(h, -3, 89.2, s * 15 - 4, 3, 90, s * 15 + 4, gl(m), { s: 'g', bot: 1 }); } lit(h, 88, m, 110); },
      lamppost: (h, m) => { h.c(0, 0, 0, 5, 6, '#25272d', { n: 8, r2: 2 }); h.c(0, 6, 0, 1.3, 50, '#25272d', { n: 6, open: 1, k: 1 }); h.t(0, 52, 0, 2.4, .6, '#25272d', { rs: 3, ts: 6, d: 1 }); h.c(0, 54, 0, 3, 1.6, '#25272d', { n: 6 }); h.c(0, 55.6, 0, 3, 8, gl(m), { r2: 4.2, n: 6, s: 'g', open: 1 }); h.c(0, 63.6, 0, 5, 3, '#25272d', { r2: 1, n: 6 }); h.s(0, 67.6, 0, 1.2, '#25272d', { oct: 1, d: 1 }); for (const a of [0, P2]) h.b(0, 8, 0, 9, 1.4, 1.4, '#25272d', { ry: a, d: 1 }); lit(h, 60, m, 60); },
      stringlights: (h, m) => { for (const x of [-37, 37]) { h.c(x, 0, 0, 1.4, 58, '#6b4a30', { n: 5, open: 1, k: 1 }); h.c(x, 0, 0, 2.6, 2, '#4a4f59', { n: 6, d: 1 }); } const N = 8, pts = []; for (let i = 0; i <= N; i++) { const u = i / N, x = -37 + u * 74; pts.push([x, 56 - Math.sin(u * PI) * 12, 0]); } h.pl(pts, .3, '#25272d', { n: 3 });
        for (let i = 1; i < N * 2; i++) { const u = i / (N * 2), x = -37 + u * 74, y = 56 - Math.sin(u * PI) * 12 - 2.2; h.s(x, y, 0, 1.5, i % 2 ? gl(m) : shd(m, .5), { s: 'g', sy: 1.3, oct: 1 }); } lit(h, 46, m, 60); },
      spotlight: (h, m) => { bx(h, -7, 0, -9, 7, 2, 5, '#4a4f59', { k: 1 }); for (const x of [-4.6, 4.6]) h.b(x, 2, -4, 1, 8, 2, '#25272d'); h.c(0, 6, -7, 4, 11, '#25272d', { n: 8, rx: .8, k: 1 }); h.c(0, 6 + 11 * Math.cos(.8), -7 + 11 * Math.sin(.8), 3.4, .5, gl(m), { n: 8, rx: .8, s: 'g' }); h.c(0, 6.4 + 11 * Math.cos(.8), -6.6 + 11 * Math.sin(.8), 3.6, 8, shd(m, -.55), { r2: 6.4, n: 8, open: 1, rx: .8, s: 'a', d: 1 }); lit(h, 10, m, 50); },
      floodtower: (h, m) => { const H = 128; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) h.l([x * 18, 0, z * 18], [x * 6, H, z * 6], .9, '#8f98a6', { k: 1 }); for (const y of [30, 70, 104]) { const r = 18 - y / H * 12; h.b(0, y, r, r * 2, .8, .8, '#8f98a6', { d: 1 }); h.b(0, y, -r, r * 2, .8, .8, '#8f98a6', { d: 1 }); h.b(r, y, 0, .8, .8, r * 2, '#8f98a6', { d: 1 }); h.b(-r, y, 0, .8, .8, r * 2, '#8f98a6', { d: 1 }); }
        bx(h, -10, H, -8, 10, H + 2, 8, '#4a4f59'); for (const x of [-7, 0, 7]) for (const y of [H + 4, H + 11]) { bx(h, x - 3.2, y - 1, -1, x + 3.2, y + 5, 5, '#25272d'); bx(h, x - 2.6, y - .4, 5, x + 2.6, y + 4.4, 5.4, gl(m), { s: 'g' }); } lit(h, H, m, 160); },
      pathlight: (h, m) => { for (const x of [-14, 0, 14]) { h.c(x, 0, 0, 3.4, .8, '#8a8478', { n: 6, d: 1 }); h.c(x, .8, 0, 1.8, 8.2, '#3a3e48', { n: 6, open: 1 }); h.c(x, 9, 0, 1.9, 2, gl(m), { n: 6, s: 'g', open: 1 }); h.c(x, 11, 0, 2.8, 1, '#3a3e48', { n: 6, r2: 1 }); } lit(h, 8, m, 26); },
      lantern: (h, m) => { const z = -6; bx(h, -1.6, 0, z - 1.6, 1.6, 36, z + 1.6, '#25272d', { k: 1 }); bx(h, -3, 0, z - 3, 3, 2, z + 3, '#3a3e48', { d: 1 }); h.pl([[0, 34, z], [0, 36, z + 6], [0, 34, z + 10]], .5, '#25272d'); h.l([0, 34, z + 10], [0, 30, z + 10], .25, '#25272d'); bx(h, -3, 22, z + 7, 3, 23, z + 13, '#25272d'); bx(h, -2.4, 23, z + 7.6, 2.4, 29, z + 12.4, gl(m), { s: 'g' }); h.c(0, 29, z + 10, 4, 3, '#25272d', { r2: .6, n: 4, ry: PI / 4 }); lit(h, 26, m, 40); },
      tiki: (h, m) => { for (const [x, z] of [[-6, -5], [6, 5]]) { h.c(x, 0, z, 1, 32, '#b5824f', { n: 5, open: 1, k: 1 }); for (const y of [8, 18, 26]) h.c(x, y, z, 1.3, .8, '#8a5a33', { n: 5, d: 1 }); h.c(x, 31, z, 2, 5, '#6b4a30', { r2: 2.6, n: 6 }); h.p('f' + x, [x, 36, z]); h.c(0, 0, 0, 2.4, 7, gl(m), { r2: 0, n: 5, s: 'g' }); h.c(0, 0, 0, 1.2, 4.6, '#fff3b0', { r2: 0, n: 4, s: 'g', d: 1 }); h.p(); } h.anim = (P, t) => { P['f-6'].scale.y = 1 + Math.sin(t * 9) * .15; P.f6.scale.y = 1 + Math.sin(t * 8 + 2) * .15; }; lit(h, 36, m, 40); },
      neon_open: (h, m) => { for (const x of [-12, 12]) bx(h, x - 1, 0, -4, x + 1, 4, 3, '#25272d'); bx(h, -18, 2, -2, 18, 20, -.6, '#1a1c22', { k: 1 }); h.tx(neonCard('open', m), 0, 11, -.4, 34, 17, { glow: 1 }); lit(h, 12, m, 30); },
      neon_arrow: (h, m) => { for (const x of [-14, 14]) { bx(h, x - .8, 0, -.8, x + .8, 8, .8, '#25272d'); bx(h, x - 1.4, 0, -4, x + 1.4, 1, 3, '#25272d', { d: 1 }); } bx(h, -19, 6, -1.6, 19, 24, -.8, '#1a1c22', { k: 1 }); h.tx(neonCard('arrow', m), 0, 15, -.6, 36, 18, { glow: 1 }); lit(h, 15, m, 30); },
      neon_palm: (h, m) => { bx(h, -7, 0, -7, 7, 3, 7, '#25272d', { k: 1 }); const tr = [[0, 3, 0], [2, 20, 0], [2.6, 38, 0], [1, 50, 0]]; h.pl(tr, 1, '#ffb23d', { s: 'g', n: 4 }); for (let k = 0; k < 6; k++) { const a = k / 6 * T2 + .3, c = Math.cos(a), s = Math.sin(a); h.pl([[1, 50, 0], [1 + c * 6, 55, s * 6], [1 + c * 9.5, 47, s * 9.5]], .9, m, { s: 'g', n: 4 }); } h.s(1, 50, 0, 2, shd(m, .4), { s: 'g', oct: 1 }); lit(h, 44, m, 44); },
      uplight: (h, m) => { h.c(0, 0, 0, 9, 1, '#8a8478', { n: 8 }); h.c(0, 1, 0, 3.4, 5, '#3a3e48', { n: 8, r2: 3, k: 1 }); h.c(0, 6, 0, 2.8, .4, gl(m), { n: 8, s: 'g' }); h.c(0, 6.4, 0, 3, 10, shd(m, -.55), { r2: 6, n: 8, open: 1, s: 'a', d: 1 }); lit(h, 8, m, 36); },
      poollight: (h, m) => { bx(h, -19, 0, -3.6, 19, 2.4, 3.6, '#e8e2d6', { k: 1 }); for (let i = 0; i < 5; i++) bx(h, -16 + i * 8 - 2, 2.4, -1.6, -16 + i * 8 + 2, 3, 1.6, gl(m), { s: 'g' }); lit(h, 2, m, 30); },
      chandelier_out: (h, m) => { const H = 78, I = '#25272d'; for (const x of [-18, 18]) { h.c(x, 0, 0, 3, 3, '#4a4f59', { n: 6 }); h.c(x, 3, 0, 1.4, H - 3, I, { n: 6, open: 1, k: 1 }); } h.c(0, H, 0, 1.4, 36, I, { ax: 'x', n: 6, k: 1 }); for (const s of [-1, 1]) h.l([s * 18, H - 12, 0], [s * 8, H, 0], .6, I, { d: 1 });
        h.l([0, H, 0], [0, 64, 0], .3, K.goldD); h.t(0, 50, 0, 12, .8, K.gold, { rs: 3, ts: 10 }); h.t(0, 58, 0, 7, .7, K.gold, { rs: 3, ts: 8, d: 1 }); h.c(0, 44, 0, 3, 20, K.gold, { r2: 1, n: 6, open: 1 }); for (let i = 0; i < 8; i++) { const a = i / 8 * T2, x = Math.cos(a) * 12, z = Math.sin(a) * 12; h.l([0, 60, 0], [x, 50, z], .35, K.gold, { n: 3, d: 1 }); h.c(x, 50.6, z, .8, 3, '#f4f1ea', { n: 4, open: 1 }); h.s(x, 55, z, 1.4, gl(m), { s: 'g', sy: 1.6, oct: 1 }); h.s(x * .9, 46, z * .9, 1, '#dff4ff', { oct: 1, sy: 2, s: 'w', d: 1 }); }
        for (let i = 0; i < 5; i++) { const a = i / 5 * T2; h.s(Math.cos(a) * 7, 61.4, Math.sin(a) * 7, 1.2, gl(m), { s: 'g', sy: 1.5, oct: 1 }); } h.s(0, 40, 0, 2, '#dff4ff', { oct: 1, sy: 1.8, s: 'w' }); lit(h, 52, m, 80); },
        h.l([0, H, 0], [0, 64, 0], .3, K.goldD); h.t(0, 50, 0, 14, .8, K.gold, { rs: 3, ts: 12 }); h.t(0, 58, 0, 8, .7, K.gold, { rs: 3, ts: 10 }); h.c(0, 44, 0, 3, 20, K.gold, { r2: 1, n: 6 }); for (let i = 0; i < 8; i++) { const a = i / 8 * T2, x = Math.cos(a) * 14, z = Math.sin(a) * 14; h.l([0, 60, 0], [x, 50, z], .35, K.gold, { d: 1 }); h.c(x, 50.6, z, .8, 3, '#f4f1ea'); h.s(x, 55, z, 1.4, m, { s: 'g', sy: 1.6 }); h.s(x * .9, 46, z * .9, 1, '#dff4ff', { oct: 1, sy: 2, s: 'w', d: 1 }); }
        for (let i = 0; i < 5; i++) { const a = i / 5 * T2; h.s(Math.cos(a) * 8, 61.4, Math.sin(a) * 8, 1.2, m, { s: 'g', sy: 1.5 }); } h.s(0, 40, 0, 2, '#dff4ff', { oct: 1, sy: 1.8, s: 'w' }); lit(h, 52, m, 80); },
    });
    /* ---------- vehicles (decorative, parked: length along X, nose to +X) ---------- */
    const GLW = '#2a3a4f', TIRE = '#16171c';
    const wheel = (h, x, z, r, w, hub) => { h.c(x, r, z, r, w, TIRE, { ax: 'z', n: 10, k: 1 }); h.c(x, r, z + Math.sign(z) * (w / 2 + .1), r * .55, .4, hub || '#b8bcc4', { ax: 'z', n: 6, d: 1 }); };
    const wheels4 = (h, xf, xb, zz, r, w, hub) => { for (const x of [xf, xb]) for (const z of [-zz, zz]) wheel(h, x, z, r, w, hub); };
    const lamps = (h, L, y, W, s) => { for (const z of [-1, 1]) { bx(h, L / 2 - .2, y, z * W * .32 - s, L / 2 + .6, y + s * .8, z * W * .32 + s, '#fff3b0', { s: 'g' }); bx(h, -L / 2 - .6, y, z * W * .36 - s * .7, -L / 2 + .2, y + s * .7, z * W * .36 + s * .7, '#d8402e'); } };
    const bumpers = (h, L, W, y) => { bx(h, L / 2, y, -W / 2, L / 2 + 1.6, y + 3, W / 2, '#2a2d35'); bx(h, -L / 2 - 1.6, y, -W / 2, -L / 2, y + 3, W / 2, '#2a2d35'); };
    // side windows: a dark band along both sides from x0 to x1
    const sideWin = (h, x0, x1, y0, y1, W, c) => { bx(h, x0, y0, -W / 2 - .3, x1, y1, W / 2 + .3, c || GLW, { s: 'b' }); };
    Object.assign(PB, {
      v_wreck: h => { const L = 56, W = 34, b = '#4a3c34', r = '#8b4a2b', S = '#24201e'; bx(h, -L / 2, 4, -W / 2, L / 2, 15, W / 2, b, { k: 1 }); bx(h, L * .18, 15, -W / 2, L / 2, 17, W / 2, b, { rz: -.08 }); bx(h, -L / 2, 15, -W / 2, -L * .32, 17, W / 2, b);
        bx(h, -L * .3, 15, -W * .42, L * .16, 22, W * .42, S); for (const x of [-L * .3, L * .14]) for (const z of [-1, 1]) bx(h, x - 1, 15, z * W * .43 - 1, x + 1, 23, z * W * .43 + 1, b); h.b(-L * .07, 22, 0, L * .5, 2, W * .9, '#3a302a', { rz: .1, rx: .05 }); for (const [x, z] of [[17, -1], [-17, 1], [17, 1], [-17, -1]]) h.c(x, 3.4, z * (W / 2 - 2), 3.6, 3, x * z > 0 ? '#3a3632' : '#5a5450', { ax: 'z', n: 6 });
        plate(h, -20, 6, -4, 12, W / 2 + .1, r, { d: 1 }); plate(h, 8, 5, 18, 10, W / 2 + .1, '#6a3420', { d: 1 }); plate(h, 4, 7, -14, 13, -W / 2 - .1, r, { d: 1 }); h.b(L * .3, 17, 0, 12, .4, 24, '#2a2420', { d: 1 }); bumpers(h, L, W, 4); h.s(-4, 26, 0, 3, '#5a5450', { s: 'd', d: 1 }); h.s(-2, 31, 2, 2.2, '#6a6460', { s: 'd', d: 1 }); },
        h.b(10, 15, 0, 18, .4, 30, r, { d: 1 }); h.b(-4, 8, W / 2 + .1, 20, 6, .2, r, { d: 1 }); h.b(-20, 10, -W / 2 - .1, 12, 4, .2, '#5a3020', { d: 1 }); h.b(L / 2 - 4, 15, 0, 8, 1, 32, '#2a2622', { rz: -.3, d: 1 }); bumpers(h, L, W, 3); h.s(-6, 26, 0, 3, '#5a5450', { s: 'd', d: 1 }); },
      v_pickup: (h, m) => { const L = 56, W = 34; bx(h, -L / 2, 6, -W / 2, L / 2, 17, W / 2, m, { k: 1 }); bx(h, -2, 17, -W * .45, 14, 28, W * .45, GLW); bx(h, -3, 27.4, -W * .47, 13, 29.4, W * .47, m); bx(h, 14, 17, -W * .45, 15, 25, W * .45, '#6f93b8', { d: 1 });
        for (const z of [-1, 1]) bx(h, -L / 2, 17, z * W / 2 - (z > 0 ? 2 : 0), -4, 21, z * W / 2 + (z < 0 ? 2 : 0), m); bx(h, -L / 2, 17, -W / 2, -L / 2 + 2, 21, W / 2, m); bx(h, -L / 2 + 2, 17, -W / 2 + 2, -4, 17.6, W / 2 - 2, '#3a2e24', { d: 1 });
        bx(h, -20, 17.6, -6, -10, 23, 4, '#8a5a33', { d: 1 }); h.c(-14, 17.6, 9, 3, 7, '#d8402e', { n: 6, d: 1 }); wheels4(h, 17, -17, W / 2 - 1.5, 6, 5); bumpers(h, L, W, 5); lamps(h, L, 12, W, 2.4); h.b(8, 10, W / 2 + .1, 10, 5, .2, '#8b4a2b', { d: 1 }); h.b(-20, 8, -W / 2 - .1, 8, 6, .2, '#8b4a2b', { d: 1 }); },
      v_bus: (h, m) => { const L = 116, W = 44; bx(h, -L / 2, 9, -W / 2, L / 2, 52, W / 2, m, { k: 1 }); bx(h, -L / 2 + 1, 52, -W / 2 + 1, L / 2 - 1, 55, W / 2 - 1, shd(m, .15)); sideWin(h, -L / 2 + 6, L / 2 - 14, 34, 45, W); bx(h, L / 2 - .3, 30, -W * .44, L / 2 + .4, 47, W * .44, GLW); for (const y of [20, 27]) bx(h, -L / 2 - .2, y, -W / 2 - .3, L / 2 + .2, y + 1.6, W / 2 + .3, '#25272d', { d: 1 });
        for (let i = 0; i < 7; i++) { const x = -L / 2 + 14 + i * 13; bx(h, x, 34, -W / 2 - .5, x + 1.4, 45, W / 2 + .5, m, { d: 1 }); } bx(h, L / 2 - 13, 9, W / 2, L / 2 - 4, 46, W / 2 + .4, '#2a2d35', { d: 1 }); h.c(L / 2 - 18, 34, -W / 2 - 2, 4, .6, '#d8402e', { ax: 'z', n: 8, d: 1 }); wheels4(h, 36, -34, W / 2 - 2, 8, 6); bumpers(h, L, W, 8); lamps(h, L, 14, W, 3); bx(h, L / 2 - 10, 55, -8, L / 2 - 6, 57, 8, '#ff8a00', { s: 'g', d: 1 }); },
      v_foodtruck: (h, m) => { const L = 96, W = 46; bx(h, -L / 2, 8, -W / 2, 26, 56, W / 2, '#f4f1ea', { k: 1 }); bx(h, 26, 8, -W / 2, L / 2, 30, W / 2, m, { k: 1 }); bx(h, 30, 30, -W * .44, L / 2 - 4, 44, W * .44, GLW); bx(h, 26, 44, -W / 2, L / 2 - 4, 47, W / 2, m); bx(h, -L / 2, 8, -W / 2 - .2, 26, 16, W / 2 + .2, m);
        bx(h, -34, 26, W / 2 - .6, 14, 44, W / 2 + .1, '#3a2e24'); bx(h, -32, 26, W / 2, 12, 28, W / 2 + 4, '#c9d1da'); for (let i = 0; i < 6; i++) h.b(-31 + i * 8, 46, W / 2 - 1, 8, 1, 10, i % 2 ? '#f4f1ea' : m, { rx: 1.1 }); h.tx('menu', -10, 51, W / 2 + .3, 28, 8); h.s(20, 60, 0, 1, '#d8402e', { sx: 8, sy: 5, sz: 5, d: 1 }); h.c(20, 56, 0, 1, 4, '#5b3a22', { n: 4, d: 1 });
        wheels4(h, 34, -30, W / 2 - 2, 7, 6); bumpers(h, L, W, 7); lamps(h, L, 16, W, 3); },
      v_rv: (h, m) => { const L = 98, W = 46; bx(h, -L / 2, 8, -W / 2, 30, 56, W / 2, '#f1ece4', { k: 1 }); bx(h, 30, 8, -W / 2, L / 2, 32, W / 2, '#f1ece4', { k: 1 }); bx(h, 18, 40, -W / 2, 42, 56, W / 2, '#f1ece4'); bx(h, 32, 32, -W * .44, L / 2 - 3, 40, W * .44, GLW); for (const y of [18, 24]) bx(h, -L / 2 - .2, y, -W / 2 - .3, L / 2 + .2, y + 3, W / 2 + .3, y === 18 ? m : shd(m, .25));
        for (const [x0, x1] of [[-40, -20], [-6, 12]]) sideWin(h, x0, x1, 34, 44, W); bx(h, -16, 9, W / 2, -8, 44, W / 2 + .4, '#c8c0b0', { d: 1 }); bx(h, -26, 56, -8, -12, 61, 8, '#d8d2c6', { d: 1 }); for (let i = 0; i < 6; i++) bx(h, -L / 2 - 1.4, 12 + i * 7, -10, -L / 2 - .4, 13 + i * 7, -6, '#8f98a6', { d: 1 }); wheels4(h, 30, -28, W / 2 - 2, 7, 6); bumpers(h, L, W, 7); lamps(h, L, 14, W, 3); },
      v_golf: (h, m) => { const L = 36, W = 26; bx(h, -L / 2, 5, -W / 2, L / 2, 12, W / 2, '#f4f1ea', { k: 1 }); bx(h, 6, 12, -W / 2, L / 2, 16, W / 2, '#f4f1ea'); bx(h, -6, 12, -W * .4, 4, 15, W * .4, '#3a2e24'); bx(h, -7, 15, -W * .4, -4, 22, W * .4, '#3a2e24'); for (const [x, z] of [[-16, -1], [-16, 1], [12, -1], [12, 1]]) bx(h, x - .6, 12, z * (W / 2 - 1.6) - .6, x + .6, 31, z * (W / 2 - 1.6) + .6, '#c9d1da');
        bx(h, -18, 31, -W / 2, 15, 33, W / 2, m, { k: 1 }); bx(h, 13, 16, -W * .44, 14, 30, W * .44, '#bfe6ff', { s: 'w', d: 1 }); bx(h, -L / 2 - 2, 8, -8, -L / 2 + 4, 22, 8, '#3a3e48', { d: 1 }); h.c(-L / 2 + 1, 22, -3, 2, 6, '#d8402e', { n: 6, d: 1 }); wheels4(h, 11, -11, W / 2 - 1, 4.4, 3); lamps(h, L, 10, W, 1.6); },
      v_bike: (h, m) => { for (const x of [-12, 12]) { h.t(x, 6.4, 0, 5.4, 1.4, TIRE, { up: 1, rs: 4, ts: 10, k: 1 }); h.c(x, 6.4, 0, 1.4, 2.4, '#b8bcc4', { ax: 'z', n: 6, d: 1 }); } h.pl([[-12, 6.4, 0], [-3, 12, 0], [9, 14, 0], [12, 6.4, 0]], .8, '#3a3e48'); h.l([9, 14, 0], [10, 22, 0], .7, '#c9d1da'); h.l([10, 22, -8], [10, 22, 8], .5, '#25272d'); for (const z of [-8, 8]) h.c(10, 22, z, .9, 3, '#25272d', { ax: 'z', n: 5, d: 1 });
        h.s(3, 17, 0, 1, m, { sx: 6, sy: 3.4, sz: 4, k: 1 }); bx(h, -9, 15, -3, -1, 17.6, 3, '#25272d'); bx(h, -4, 6, -4, 4, 13, 4, '#4a4f59'); h.c(-6, 7, 4.4, 1, 14, '#c9d1da', { ax: 'x', n: 6, d: 1 }); h.l([-16, 11, 0], [-8, 15, 0], .8, m, { d: 1 }); bx(h, 11, 19, -1.6, 13, 21.6, 1.6, '#fff3b0', { s: 'g' }); h.l([0, 6, -2], [-4, 0, -6], .4, '#25272d', { d: 1 }); },
      v_boat: (h, m) => { bx(h, -40, 6, -2, 44, 8, 2, '#4a4f59'); for (const z of [-12, 12]) bx(h, -36, 6, z - 1, 24, 8, z + 1, '#4a4f59', { d: 1 }); wheels4(h, -6, -6, 15, 5, 4); bx(h, 42, 0, -1.4, 45, 8, 1.4, '#4a4f59', { d: 1 });
        const hl = [[-44, 10, -16], [30, 10, -16], [30, 10, 16], [-44, 10, 16]], tp = [[-46, 30, -19], [28, 30, -19], [28, 30, 19], [-46, 30, 19]], nose = [50, 30, 0], keel = [42, 12, 0];
        h.q(tp[0], tp[1], hl[1], hl[0], m, { k: 1 }); h.q(tp[2], tp[3], hl[3], hl[2], m, { k: 1 }); h.q(tp[3], tp[0], hl[0], hl[3], shd(m, -.1), { k: 1 }); h.q(hl[1], hl[2], hl[3], hl[0], '#f4f1ea'); h.q(tp[1], nose, keel, hl[1], m, { k: 1 }); h.q(nose, tp[2], hl[2], keel, m, { k: 1 }); h.tri(keel, hl[2], hl[1], '#f4f1ea');
        h.q(tp[0], tp[3], tp[2], tp[1], '#f4f1ea'); h.tri(tp[1], tp[2], nose, '#f4f1ea'); bx(h, -46.2, 20, -19.2, 28, 23, 19.2, '#f4f1ea', { d: 1 }); bx(h, 4, 30, -12, 6, 38, 12, '#bfe6ff', { s: 'w' }); bx(h, -20, 30, -10, -4, 34, 10, '#c9b08a', { d: 1 }); bx(h, -52, 16, -4, -46, 36, 4, '#25272d'); bx(h, -53, 36, -5, -45, 40, 5, '#4a4f59'); },
      v_heli: (h, m) => { const o = 8; h.s(o + 4, 26, 0, 1, m, { q: 1, sx: 30, sy: 20, sz: 19, k: 1 }); h.s(o + 22, 29, 0, 1, GLW, { q: 1, sx: 14, sy: 13, sz: 14 }); h.c(o - 42, 32, 0, 5.4, 46, m, { ax: 'x', r2: 2.6, n: 8 }); h.b(o - 64, 26, 0, 8, 18, 1.6, shd(m, -.15)); h.b(o - 62, 32, 0, 4, 1.4, 18, shd(m, -.15), { d: 1 });
        for (const z of [-1, 1]) { bx(h, o - 20, 1, z * 17 - 1.4, o + 30, 3, z * 17 + 1.4, '#3a3e48'); for (const x of [o - 8, o + 18]) h.l([x, 2, z * 17], [x, 12, z * 10], .8, '#3a3e48'); } h.c(o + 2, 45, 0, 3, 5, '#3a3e48', { n: 6 }); bx(h, o - 8, 42, -7, o + 12, 47, 7, shd(m, -.2));
        h.p('rot', [o + 2, 51, 0]); for (let k = 0; k < 2; k++) h.b(0, 0, 0, 112, .8, 4.4, '#25272d', { ry: k * P2 + .3, k: 1 }); h.c(0, -.4, 0, 3, 1.6, '#3a3e48', { n: 6, d: 1 }); h.p(); h.b(o - 64, 35, 2, .6, 12, 1.4, '#25272d', { d: 1 }); h.s(o - 64, 36, 0, .9, '#ff2e2e', { s: 'g', d: 1 }); plate(h, o - 4, 20, o + 12, 27, 18.4, '#f4f1ea', { d: 1 }); },
        for (const z of [-1, 1]) { bx(h, -16, 1, z * 16 - 1.4, 30, 3, z * 16 + 1.4, '#3a3e48'); for (const x of [-6, 18]) h.l([x, 2, z * 16], [x, 12, z * 9], .8, '#3a3e48'); } h.c(4, 44, 0, 3, 5, '#3a3e48', { n: 6 }); bx(h, -6, 40, -7, 12, 45, 7, shd(m, -.2));
        h.p('rot', [4, 50, 0]); for (let k = 0; k < 4; k++) h.b(0, 0, 0, 112, .8, 4.4, '#25272d', { ry: k * P2 / 1 + PI / 4, k: 1 }); h.p(); h.b(-64, 33, 2, .6, 12, 1.4, '#25272d', { d: 1 }); h.s(-64, 34, 0, .9, '#ff2e2e', { s: 'g', d: 1 }); bx(h, -2, 20, 16.6, 12, 26, 17.4, '#f4f1ea', { d: 1 }); },
      v_monster: (h, m) => { const L = 60, W = 40; for (const x of [22, -22]) for (const z of [-1, 1]) { h.c(x, 15, z * 22, 15, 12, TIRE, { ax: 'z', n: 10, k: 1 }); h.c(x, 15, z * 28.2, 7, .6, '#b8bcc4', { ax: 'z', n: 6, d: 1 }); } for (const z of [-1, 1]) bx(h, -26, 12, z * 6 - 1.6, 26, 16, z * 6 + 1.6, '#2a2d35');
        bx(h, -L / 2, 24, -W / 2, L / 2, 36, W / 2, m, { k: 1 }); bx(h, -10, 36, -W * .44, 12, 48, W * .44, GLW); bx(h, -11, 48, -W * .46, 12, 50, W * .46, m); h.pl([[-14, 36, -W * .42], [-14, 52, -W * .42], [-14, 52, W * .42], [-14, 36, W * .42]], .9, '#c9d1da');
        for (const z of [-1, 1]) for (let k = 0; k < 4; k++) bx(h, 2 + k * 5, 26 + (k % 2) * 2, z * (W / 2 + .1) - .3, 8 + k * 5 - k, 31 + (k % 2), z * (W / 2 + .1) + .3, k % 2 ? '#ffd23f' : '#ff6a1a', { d: 1 }); bumpers(h, L, W, 24); lamps(h, L, 30, W, 2.4); for (let k = 0; k < 4; k++) bx(h, -4 + k * 4, 50, -9, -2 + k * 4, 52, 9, '#fff3b0', { s: 'g', d: 1 }); },
      v_icecream: (h, m) => { const L = 96, W = 46; bx(h, -L / 2, 8, -W / 2, 28, 54, W / 2, '#f4f1ea', { k: 1 }); bx(h, 28, 8, -W / 2, L / 2, 32, W / 2, '#f4f1ea', { k: 1 }); bx(h, 32, 32, -W * .44, L / 2 - 4, 44, W * .44, GLW); bx(h, 28, 44, -W / 2, L / 2 - 4, 46, W / 2, '#f4f1ea'); for (const y of [10, 50]) bx(h, -L / 2 - .2, y, -W / 2 - .3, 28.2, y + 4, W / 2 + .3, m);
        bx(h, -30, 24, W / 2 - .6, 10, 42, W / 2 + .1, '#3a2e24'); bx(h, -30, 23, W / 2, 10, 25, W / 2 + 3, '#c9d1da'); h.c(-4, 54, 0, 1, 17, '#e0b070', { r2: 7.6, n: 8 }); h.s(-4, 73, 0, 8.4, '#ffc8e0'); h.s(-4, 80, 0, 2, '#e0263a', { d: 1 }); h.c(-4, 54, 0, 2, 2, '#e0b070', { n: 6, d: 1 });
        h.tx('menu', -10, 18, W / 2 + .4, 20, 6); wheels4(h, 34, -30, W / 2 - 2, 7, 6); bumpers(h, L, W, 7); lamps(h, L, 16, W, 3); },
      v_limo: (h, m) => { const L = 116, W = 36; bx(h, -L / 2, 5, -W / 2, L / 2, 16, W / 2, m, { k: 1 }); bx(h, -40, 16, -W * .44, 30, 26, W * .44, GLW); bx(h, -42, 25.4, -W * .46, 30, 27.4, W * .46, m); for (let k = 0; k < 5; k++) bx(h, -32 + k * 13, 16, -W * .45 - .2, -30 + k * 13, 25.6, W * .45 + .2, m, { d: 1 });
        bx(h, 30, 16, -W * .4, 32, 24, W * .4, '#6f93b8', { d: 1 }); bx(h, -L / 2 - .1, 11, -W / 2 - .2, L / 2 + .1, 12, W / 2 + .2, '#dfe6ee', { d: 1 }); wheels4(h, 40, -40, W / 2 - 1.5, 6, 5, '#dfe6ee'); bumpers(h, L, W, 5); lamps(h, L, 10, W, 2.4); h.s(L / 2 + .4, 15, 0, 1.4, '#dfe6ee', { oct: 1, d: 1 }); },
    });
    /* ---------- seasonal ---------- */
    const BULBS = ['#ff4d4d', '#ffd23f', '#4dff7a', '#3dd9ff', '#ff7ad1'];
    Object.assign(PB, {
      s_xtree: h => { h.c(0, 0, 0, 22, 6, '#8a1a2a', { n: 8, r2: 20 }); trunk(h, 0, 0, 4, 20, '#5a3a24'); [[14, 28, 40], [40, 22, 36], [64, 16, 32], [88, 10, 26]].forEach(([y, r, ht], i) => h.c(0, y, 0, r, ht, i % 2 ? '#2a6a3a' : '#2f7a40', { r2: 0, n: 8, s: LF, k: 1 }));
        for (let i = 0; i < 22; i++) { const y = 18 + i * 4.2, r = 26 * (1 - (y - 14) / 100) + 1, a = i * 2.4; h.s(Math.cos(a) * r, y, Math.sin(a) * r, 1.8, BULBS[i % 5], { s: 'g', oct: i % 2 }); } h.s(0, 116, 0, 6, '#ffe27a', { oct: 1, sy: 1.3, s: 'g' });
        for (const [x, z, c] of [[16, 12, '#d8402e'], [-14, 14, '#3d7fd6'], [6, 20, '#46b86a']]) { bx(h, x - 4, 0, z - 4, x + 4, 7, z + 4, c, { d: 1 }); bx(h, x - .8, 0, z - 4.2, x + .8, 7.2, z + 4.2, '#ffd23f', { d: 1 }); } lit(h, 60, '#ffd27a', 80); },
      s_snowman: h => { h.s(0, 9, 0, 9.4, '#f6f9ff', { q: 1, k: 1 }); h.s(0, 23, 0, 7, '#f6f9ff', { q: 1, k: 1 }); h.s(0, 34, 0, 5, '#f6f9ff', { q: 1 }); h.c(0, 34, 5, .9, 5, '#ff8a3d', { ax: 'z', r2: 0, n: 5 }); for (const x of [-1.8, 1.8]) h.s(x, 35.6, 4.4, .7, '#16171c', { oct: 1 }); for (const y of [20, 24, 28]) h.s(0, y, 6.6, .8, '#16171c', { oct: 1, d: 1 });
        h.c(0, 38, 0, 4.6, 1, '#25272d', { n: 8 }); h.c(0, 39, 0, 3.2, 6, '#25272d', { n: 8 }); h.t(0, 29.6, 0, 5, 1.4, '#d8402e', { rs: 3, ts: 8 }); h.b(3, 22, 4, 2.6, 8, 1.2, '#d8402e', { rz: .2, d: 1 }); for (const s of [-1, 1]) h.l([s * 6, 24, 0], [s * 10.5, 31, 0], .5, '#6b4a30', { n: 3 }); },
      s_reindeer: h => { const c = '#f4efe0', W = { n: 4 }; h.l([-10, 14, 0], [10, 16, 0], 1.2, c, W); for (const [x, z] of [[-9, -4], [-9, 4], [8, -4], [8, 4]]) h.l([x, 14, 0], [x + (x > 0 ? 1 : -1), 0, z], .6, c, W); h.l([10, 16, 0], [15, 26, 0], .8, c, W); h.s(17, 27, 0, 3, c, { sx: 1.4 });
        for (const z of [-1, 1]) h.pl([[15, 29, z * 1.4], [13, 36, z * 4], [10, 39, z * 5], [16, 38, z * 6]], .4, '#c9a050', { n: 3 }); h.s(21, 27, 0, 1.2, '#ff4d4d', { s: 'g' }); h.l([-10, 14, 0], [-13, 18, 0], .5, c, W); bx(h, -13, 0, -8, 13, 1, 8, '#3a3e48', { d: 1 });
        for (let i = 0; i < 9; i++) { const u = i / 8; h.s(-10 + u * 20, 15.6 + u * 2, (i % 2 ? 1 : -1) * 1.2, .8, '#fff3c8', { s: 'g', oct: 1 }); } for (const [x, y] of [[13, 21], [16, 37], [10, 39], [-9, 7], [9, 7]]) h.s(x, y, 0, .8, '#fff3c8', { s: 'g', oct: 1 }); lit(h, 20, '#fff3c8', 30); },
        for (const z of [-1, 1]) h.pl([[15, 29, z * 1.4], [13, 36, z * 4], [10, 39, z * 5], [16, 38, z * 6]], .4, '#ffe27a', { s: G, n: 4 }); h.s(21, 27, 0, 1.2, '#ff4d4d', { s: G }); h.l([-10, 14, 0], [-13, 18, 0], .5, c, { s: G, n: 4 }); bx(h, -12, 0, -5, 12, 1, 5, '#3a3e48', { d: 1 }); lit(h, 20, '#fff3c8', 30); },
      s_gingerbread: h => { bx(h, -24, 0, -22, 24, 32, 22, '#b8743a', { k: 1 }); gable(h, 48, 44, 32, 22, 'b|snow', '#f6f9ff', '#b8743a', 3); for (const [x, c] of [[-12, '#ff4d4d'], [12, '#4dff7a']]) { bx(h, x - 5, 14, 22, x + 5, 24, 23, '#ffe9a0', { s: 'g' }); bx(h, x - 6, 13, 22.4, x + 6, 14.4, 23.4, c); } bx(h, -5, 0, 22, 5, 16, 23, '#6a3a1a');
        for (let i = 0; i < 8; i++) h.s(-21 + i * 6, 32, 23, 1.6, BULBS[i % 5], { d: 1 }); for (const x of [-26, 26]) { h.c(x, 0, 24, 1.4, 22, '#f6f9ff', { n: 6 }); h.t(x, 20, 24, 2.2, .8, '#d8402e', { up: 1, rs: 3, ts: 6, arc: PI, d: 1 }); } for (let i = 0; i < 5; i++) h.s(-14 + i * 7, 2, 25, 2.2, ['#ff7ad1', '#ffd23f', '#3dd9ff'][i % 3], { sy: .6, d: 1 }); lit(h, 18, '#ffd27a', 40); },
      s_candycane: h => { for (const [x, z, s] of [[-5, -4, 1], [6, 4, -1]]) { for (let i = 0; i < 6; i++) h.c(x, i * 5.6, z, 1.6, 5.6, i % 2 ? '#f6f9ff' : '#e0263a', { n: 6, open: 1, k: i === 0 }); h.t(x + s * 4, 33.6, z, 4, 1.6, '#e0263a', { up: 1, arc: PI, rs: 3, ts: 7, ry: s > 0 ? 0 : PI }); h.s(x + s * 8, 32, z, 1.6, '#ffe27a', { s: 'g', oct: 1 }); } for (let i = 0; i < 6; i++) h.s(-5 + (i % 2) * 11, 4 + i * 5, (i % 2) ? 5.6 : -2.4, .9, BULBS[i % 5], { s: 'g', oct: 1, d: 1 }); lit(h, 30, '#ff6a6a', 30); },
      s_iceslide: h => { bx(h, -38, 0, -16, -18, 36, 16, '#bfe6ff', { s: 'w', k: 1 }); bx(h, -38, 0, -16, -18, 36, 16, '#dff4ff', { s: 'b|snow' }); for (let i = 0; i < 6; i++) bx(h, -18, i * 6, -6, -14 + i * 0, i * 6 + 6, 6, '#e8f6ff', { d: 1 });
        h.b(8, 16, 0, 56, 3, 22, '#a8dcff', { rz: -.62, s: 'w', k: 1 }); for (const z of [-11, 11]) h.b(8, 18, z, 56, 4, 2, '#dff4ff', { rz: -.62 }); h.s(30, 2, 0, 1, '#f6f9ff', { sx: 12, sy: 3, sz: 14, d: 1 }); },
      s_pumpkins: h => { for (const [x, z, r] of [[-10, -6, 7], [8, -8, 5.4], [-4, 10, 6], [12, 8, 4.4], [-16, 12, 3.6]]) { h.s(x, r * .8, z, r, '#f08a2c', { sy: .8, q: r > 5 }); h.c(x, r * 1.5, z, .8, 3, '#4f6a2a', { n: 4, d: 1 }); } for (let i = 0; i < 5; i++) blob(h, -18 + i * 9, 1.6, (i % 2) * 6 - 3, 3, '#4f8a34', { sy: .4, d: 1 }); h.pl([[-18, 2, -16], [-6, 3, -2], [6, 2, 2], [18, 3, 16]], .4, '#4f6a2a', { n: 3, d: 1 }); },
      s_jackolantern: h => { h.s(0, 16, 0, 1, '#f08a2c', { q: 1, sx: 19, sy: 16, sz: 18, k: 1 }); h.c(0, 30, 0, 2.4, 8, '#4f6a2a', { n: 6, r2: 1.6, rz: .3 }); h.b(6, 32, 0, 10, 1, 4, '#4f8a34', { rz: -.4, d: 1 });
        for (const [a, b, c] of [[[-11, 20, 19.4], [-3, 20, 19.8], [-7, 26, 19.6]], [[3, 20, 19.8], [11, 20, 19.4], [7, 26, 19.6]], [[-2, 14, 20.2], [2, 14, 20.2], [0, 18, 20.2]]]) h.tri(a, b, c, '#ffd23f', { s: 'g' }); h.q([-12, 8, 18.6], [12, 8, 18.6], [10, 11, 19.6], [-10, 11, 19.6], '#ffd23f', { s: 'g' }); h.q([-12, 8, 18.7], [-10, 5, 18], [10, 5, 18], [12, 8, 18.7], '#ffb23d', { s: 'g', d: 1 }); lit(h, 14, '#ffb23d', 40); },
      s_scarecrow: h => { h.l([0, 0, 0], [0, 46, 0], .9, '#8a5a33'); h.l([-15, 34, 0], [15, 34, 0], .8, '#8a5a33'); bx(h, -8, 22, -3.6, 8, 36, 3.6, '#5a7a9a', { k: 1 }); for (const s of [-1, 1]) bx(h, Math.min(s * 8, s * 15), 31, -2.6, Math.max(s * 8, s * 15), 36, 2.6, '#5a7a9a'); bx(h, -6, 12, -3, 6, 22, 3, '#8a6a3a'); h.s(0, 41, 0, 5, '#e8d39a');
        h.c(0, 45, 0, 9, 1, '#c9a050', { n: 8 }); h.c(0, 46, 0, 4.6, 5, '#c9a050', { n: 8, r2: 3 }); for (const x of [-2, 2]) h.b(x, 41, 4.6, 1.4, 1.4, .4, '#25272d', { d: 1 }); for (const s of [-1, 1]) h.c(s * 15, 33.5, 0, 1.6, 4, '#e8d39a', { r2: 0, n: 4, rz: -s * P2, d: 1 }); bx(h, 2, 26, 3.6, 6, 30, 3.9, '#d8402e', { d: 1 }); h.s(10, 37, 0, 1.6, '#25272d', { d: 1 }); },
      s_hauntarch: h => { for (const x of [-34, 34]) { bx(h, x - 5, 0, -6, x + 5, 56, 6, '#5a5654', { s: 'x:stone', k: 1 }); h.s(x, 60, 0, 4.4, '#d8d0c0', { sy: 1.1 }); for (const dx of [-1.6, 1.6]) h.s(x + dx, 61, 3.8, .9, '#7dff8a', { s: 'g', oct: 1 }); } h.t(0, 56, 0, 34, 3, '#4a4644', { up: 1, arc: PI, rs: 4, ts: 9, k: 1 });
        for (const [x, y] of [[-14, 74], [12, 76], [0, 68]]) { h.s(x, y, 2, 1.6, '#16171c', { oct: 1 }); h.tri([x, y, 2], [x - 6, y + 2, 2], [x - 3, y - 1.4, 2], '#16171c', { ds: 1 }); h.tri([x, y, 2], [x + 3, y - 1.4, 2], [x + 6, y + 2, 2], '#16171c', { ds: 1 }); } for (let i = 0; i < 5; i++) { const a = (i + .5) / 5 * PI; h.l([Math.cos(a) * 34, 56 + Math.sin(a) * 34, 0], [Math.cos(a) * 34, 50 + Math.sin(a) * 34, 0], .25, '#e8e2d6', { n: 3, d: 1 }); h.s(Math.cos(a) * 34, 49 + Math.sin(a) * 34, 0, 1.4, i % 2 ? '#a65bff' : '#ff8a3d', { s: 'g', oct: 1 }); } lit(h, 50, '#a65bff', 50); },
        for (const [x, y] of [[-14, 76], [12, 80], [0, 70]]) { h.s(x, y, 2, 1.6, '#16171c'); h.b(x - 3.4, y, 2, 5, .6, 2, '#16171c', { rz: .4, d: 1 }); h.b(x + 3.4, y, 2, 5, .6, 2, '#16171c', { rz: -.4, d: 1 }); } for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * PI; h.l([Math.cos(a) * 34, 56 + Math.sin(a) * 34, 0], [Math.cos(a) * 34, 50 + Math.sin(a) * 34, 0], .25, '#e8e2d6', { d: 1 }); h.s(Math.cos(a) * 34, 49 + Math.sin(a) * 34, 0, 1.3, i % 2 ? '#a65bff' : '#ff8a3d', { s: 'g' }); } lit(h, 50, '#a65bff', 50); },
      s_leafpile: h => { for (const [x, z, r, c] of [[0, 0, 14, '#d8702e'], [-9, 7, 8, '#e8a030'], [10, -6, 8, '#b84a2a'], [6, 10, 6, '#f0c040']]) h.s(x, 0, z, r, c, { hemi: 1, sy: .5 }); for (let i = 0; i < 8; i++) { const a = i * .8; h.b(Math.cos(a) * 17, .2, Math.sin(a) * 15, 3, .3, 2, ['#d8702e', '#e8a030', '#b84a2a'][i % 3], { ry: a, d: 1 }); } h.l([12, 2, 10], [18, 18, 14], .4, '#8a6a48', { d: 1 }); },
      s_flowerarch: h => { for (const x of [-25, 25]) { h.c(x, 0, 0, 6, 4, '#c0623a', { n: 8, r2: 7, k: 1 }); h.c(x, 4, 0, 1.6, 30, '#ecebe4', { n: 6, open: 1, k: 1 }); for (const y of [10, 20, 30]) { blob(h, x, y, 0, 3.6, '#4f9a3c'); h.s(x, y + 1, 3.4, 1.6, ['#ff6b8b', '#ffd34d', '#b07aff'][y / 10 - 1], { oct: 1 }); } } h.t(0, 34, 0, 25, 1.8, '#ecebe4', { up: 1, arc: PI, rs: 4, ts: 10, k: 1 }); for (let i = 0; i < 9; i++) { const a = i / 8 * PI, x = Math.cos(a) * 25, y = 34 + Math.sin(a) * 25; blob(h, x, y, 0, 4.2, i % 2 ? '#5aa848' : '#4f9a3c'); h.s(x, y + 1, 4, 1.8, ['#ff6b8b', '#ffd34d', '#b07aff', '#ffffff', '#ff8a3d'][i % 5], { oct: 1 }); } },
      s_tulips: h => { bx(h, -40, 0, -20, 40, 2, 20, '#4a3424', { k: 1 }); const cs = ['#ff3b5c', '#ffd23f', '#ff7ad1', '#ffffff', '#b07aff']; for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const x = -33 + i * 11 + (r % 2) * 4, z = -15 + r * 10, c = cs[(r + i) % 5]; h.l([x, 2, z], [x, 9, z], .3, '#3f7a2e', { n: 3, d: 1 }); h.c(x, 8, z, 1.2, 3.4, c, { r2: 1.9, n: 4, open: 1 }); } for (let i = 0; i < 6; i++) blob(h, -30 + i * 12, 2, (i % 2) * 8 - 4, 2.6, '#4f8a34', { sy: .5, d: 1 }); },
      s_umbrella: h => { h.c(0, 0, 0, 1, 50, '#f4f1ea', { n: 4, rz: .08, k: 1 }); h.c(-4, 43, 0, 19, 8, '#e84a3c', { r2: 1, n: 8, rz: .08, k: 1 }); for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * T2; h.tri([-4 + Math.cos(a) * 19, 43.2, Math.sin(a) * 19], [-4 + Math.cos(a + .39) * 19, 43.2, Math.sin(a + .39) * 19], [-4, 51, 0], '#f4f1ea', { d: 1 }); } h.b(6, 0, 4, 16, .6, 24, '#3c8de8', { d: 1 }); h.b(6, .6, -6, 12, 4, 5, '#f2c230', { d: 1 }); },
      s_flamingo: h => { h.t(0, 3, 0, 12, 4.4, '#ff8ab8', { rs: 6, ts: 12, k: 1 }); h.pl([[10, 4, 0], [15, 12, 0], [13, 18, 0], [16, 20, 0]], 2.2, '#ff8ab8', { n: 6 }); h.s(16, 21, 0, 3.4, '#ff8ab8'); h.c(18.6, 21, 0, 1.4, 4, '#25272d', { ax: 'x', r2: .4, n: 5 }); for (const z of [-2.6, 2.6]) h.s(17, 22.4, z, .8, '#16171c', { oct: 1, d: 1 }); h.s(-12, 7, 0, 4, '#ffb0cf', { sx: .6, sy: 1.3, d: 1 }); },
      s_tikibar: h => { bx(h, -36, 0, -10, 36, 22, 0, '#a8743f', { s: 'x:planks', k: 1 }); bx(h, -38, 22, -12, 38, 25, 2, '#6b4a30'); for (const x of [-36, 36]) for (const z of [-17, 17]) h.c(x, 0, z, 1.6, 50, '#b5824f', { n: 5, open: 1 }); gable(h, 80, 38, 48, 14, 'b|snow', '#d8b060', '#c8a050', 2);
        for (let i = 0; i < 6; i++) h.s(-30 + i * 12, 46, 19, 1.4, BULBS[i % 5], { s: 'g', oct: 1 }); for (const x of [-20, 0, 20]) { h.c(x, 0, 10, 2.4, 1.4, '#25272d', { n: 6, d: 1 }); h.c(x, 1.4, 10, .5, 14, '#25272d', { n: 4, open: 1, d: 1 }); h.c(x, 15, 10, 3.6, 1.6, '#e84a3c', { n: 8 }); } for (let i = 0; i < 4; i++) h.c(-24 + i * 6, 25, -6, 1.2, 5, ['#3dd9ff', '#ffd23f', '#9bff7a', '#ff7ad1'][i], { n: 5, s: 'w', d: 1 }); lit(h, 44, '#ffb23d', 50); },
        for (let i = 0; i < 6; i++) h.s(-30 + i * 12, 46, 18, 1.4, BULBS[i % 5], { s: 'g' }); for (const x of [-20, 0, 20]) { h.c(x, 0, 22, 2.4, 1.4, '#25272d', { n: 6, d: 1 }); h.c(x, 1.4, 22, .5, 14, '#25272d', { n: 4, d: 1 }); h.c(x, 15, 22, 3.6, 1.6, '#e84a3c', { n: 8 }); } for (let i = 0; i < 4; i++) h.c(-24 + i * 6, 25, 9, 1.2, 5, ['#3dd9ff', '#ffd23f', '#9bff7a', '#ff7ad1'][i], { n: 5, s: 'w', d: 1 }); lit(h, 44, '#ffb23d', 50); },
    });
    /* ---------- the empty plot's dressing ---------- */
    DRAW.pclot = [128, 80, (g, w, h) => {
      g.fillStyle = '#e8e2d2'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(120,90,50,.25)'; g.fillRect(0, h - 14, w, 14); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(140,80,30,.22)'; g.fillRect(8 + i * 26, 0, 5, 30 + (i % 3) * 14); }
      g.fillStyle = '#c0161e'; g.fillRect(0, 0, w, 6); txt(g, 'LOT FOR SALE', w / 2, 22, fnt(17), '#c0161e'); g.fillStyle = '#25272d'; g.fillRect(10, 36, 108, 24); txt(g, 'KEEP OUT', w / 2, 48, fnt(17), '#ffd23f');
      txt(g, 'CALL 555-0199', w / 2, 70, fnt(9), '#3a3530'); g.fillStyle = '#25272d'; for (const [x, y] of [[96, 18], [30, 64], [104, 70]]) { g.beginPath(); g.arc(x, y, 2.4, 0, T2); g.fill(); }
      g.strokeStyle = 'rgba(60,200,90,.85)'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 74); g.quadraticCurveTo(30, 58, 44, 76); g.moveTo(52, 62); g.lineTo(60, 76); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(110, 0, 18, 10); g.beginPath(); g.moveTo(w, 0); g.lineTo(w - 22, 0); g.lineTo(w, 20); g.closePath(); g.globalCompositeOperation = 'destination-out'; g.fill(); g.globalCompositeOperation = 'source-over';
    }, 1];
    const DEB = {
      crack: (h, r) => { const seg = (x, z, a, n, w) => { for (let i = 0; i < n; i++) { const a2 = a + (r() - .5) * 1.1, L = 4 + r() * 5, x2 = x + Math.cos(a2) * L, z2 = z + Math.sin(a2) * L, nx = -Math.sin(a2) * w, nz = Math.cos(a2) * w;
          h.q([x - nx, .15, z - nz], [x + nx, .15, z + nz], [x2 + nx * .7, .15, z2 + nz * .7], [x2 - nx * .7, .15, z2 - nz * .7], '#24211e', { s: 'd' }); if (r() < .3 && n > 2) seg(x2, z2, a2 + (r() < .5 ? .9 : -.9), n - 2, w * .6); x = x2; z = z2; a = a2; w *= .85; } };
        seg(-14, (r() - .5) * 6, (r() - .5) * .6, 6, 1); seg(-14, (r() - .5) * 6, PI + (r() - .5) * .6, 2, .8); h.q([-6, .1, -5], [6, .1, -5], [6, .1, 5], [-6, .1, 5], '#5a5040', { s: 'd', d: 1 }); },
      rubble: (h, r) => { const cs = ['#9d9890', '#8a857c', '#b0aaa0', '#9a5a44']; for (let i = 0; i < 9; i++) { const a = r() * T2, d = r() * 10, s = 3 + r() * 5 * (1 - d / 14); h.b(Math.cos(a) * d, 0, Math.sin(a) * d, s * (1 + r()), s * (.5 + r() * .6), s, cs[i % 4], { rx: (r() - .5) * .6, ry: r() * 3, rz: (r() - .5) * .6 }); }
        h.s(0, 0, 0, 1, '#8a857c', { sx: 12, sy: 5, sz: 10, hemi: 1 }); for (let i = 0; i < 2; i++) h.l([(r() - .5) * 8, 2, (r() - .5) * 8], [(r() - .5) * 16, 10 + r() * 6, (r() - .5) * 16], .35, K.rust); },
      weeds: (h, r) => { for (let i = 0; i < 7; i++) { const a = r() * T2, d = r() * 9; h.c(Math.cos(a) * d, 0, Math.sin(a) * d, 1.6 + r() * 1.6, 4 + r() * 6, ['#6f8a3a', '#5a7a30', '#8a9a40'][i % 3], { r2: 0, n: 4, s: 'leaf|leaf', rz: (r() - .5) * .5 }); }
        h.l([2, 0, 1], [3, 14, 2], .3, '#5a7a30'); h.s(3, 14.6, 2, 1.4, '#ffd23f', { oct: 1 }); h.l([-3, 0, -2], [-4, 10, -3], .3, '#5a7a30'); h.s(-4, 10.6, -3, 1.6, '#f4f1ea', { d: 1 }); },
      junk: (h, r) => { h.t(-6, 1.8, 2, 5, 1.8, '#1e1e22', { rs: 4, ts: 9 }); h.t(-6, 5.4, 2, 5, 1.8, '#1e1e22', { rs: 4, ts: 9, d: 1 }); h.b(5, 0, -3, 12, 7, 9, '#8a6a48', { ry: r() }); h.b(2, 7, -2, 22, 1.2, 4, '#a8743f', { ry: .6, rz: .2 }); h.s(9, 3, 7, 1, '#25272d', { sx: 4, sy: 3, sz: 3.4 }); h.s(13, 2.4, 3, 1, '#3a4a3a', { sx: 3.4, sy: 2.4, sz: 3 }); h.c(-12, 0, -6, 2.4, 4, '#b54a3c', { n: 6, rz: P2 * .9, d: 1 }); h.b(-2, 0, 8, 8, 4, .6, '#5d6672', { rx: -.4, d: 1 }); },
      tire: (h, r) => { const n = 1 + ((r() * 3) | 0); for (let i = 0; i < n; i++) h.t((r() - .5) * 2, 1.9 + i * 3.6, (r() - .5) * 2, 5, 1.9, '#1e1e22', { rs: 4, ts: 10 }); h.c(0, 0, 0, 3.4, .4, '#4a4a40', { n: 6, d: 1 }); },
      barrel: (h, r) => { const c = ['#3f6e5a', '#b54a3c', '#3c5d8e', '#5d6672'][(r() * 4) | 0], tip = r() < .35; const o = tip ? { ax: 'x', n: 10 } : { n: 10 }, y = tip ? 6 : 0;
        h.c(0, y, 0, 6, 17, c, o); for (const k of [-5, 0, 5]) tip ? h.c(k, 6, 0, 6.3, 1, shd(c, -.2), { ax: 'x', n: 10, d: 1 }) : h.c(0, 8.5 + k - .5, 0, 6.3, 1, shd(c, -.2), { n: 10, d: 1 }); if (tip) h.c(0, 0, 0, 1, .2, '#2a2420', { n: 3, d: 1 }); else { h.c(2, 17, 1, 1.2, .4, '#25272d', { n: 6, d: 1 }); h.b(0, 3, 6, 6, 5, .2, K.rust, { d: 1 }); } },
      pallet: (h, r) => { const w = '#b0905f'; for (const z of [-8, 0, 8]) h.b(0, 0, z, 24, 3, 3, shd(w, -.15)); for (let i = 0; i < 5; i++) { if (i === 3 && r() < .6) { h.b(-10 + i * 5, 3.8, 0, 4, .8, 22, w, { rx: .2, ry: .2 }); continue; } h.b(-10 + i * 5, 3, 0, 4, .9, 20, shd(w, (i % 2) * .06)); } },
      sign: (h, r) => { const t = (r() - .5) * .12; for (const x of [-12, 12]) h.b(x, 0, 0, 2, x < 0 ? 30 : 24, 2, '#6b4a30', { rz: x < 0 ? t : t + .08 }); h.b(0, 14, 1.2, 36, 22, 1, '#6b4a30', { rz: t + .05 }); h.tx('pclot', 0, 25, 1.75, 34, 21, { rz: t + .05 }); h.b(14, 0, 6, 10, .8, 8, '#d8d0c0', { ry: .5, rz: .05, d: 1 }); },
    };
    const DEBK = Object.keys(DEB);
    function hqDebris(kind, seed) {
      const k = DEB[kind] ? kind : 'rubble', v = Math.abs(seed | 0) % 6;
      return inst(getT('deb:' + k + v, () => { const h = new HB(0), r = sr('deb' + k + v); DEB[k](h, r); return h.build(); }), 'debris:' + k);
    }
    /* ---------- the Red Gem ---------- */
    function gemT() {
      return getT('gem', () => {
        const h = new HB(0), N = 8, rt = .36, rg = .62, yt = .82, yg = .56, cs = ['#ff2a4a', '#d0102e', '#ff5a72', '#b00c26'];
        h.p('gem', [0, .6, 0]); const P = (r, y, i, o) => [Math.cos((i + (o || 0)) / N * T2) * r, y - .56, Math.sin((i + (o || 0)) / N * T2) * r];
        for (let i = 0; i < N; i++) {
          const t0 = P(rt, yt, i, .5), t1 = P(rt, yt, i + 1, .5), g0 = P(rg, yg, i), g1 = P(rg, yg, i + 1), tip = [0, -.56, 0];
          h.tri(t0, g1, g0, cs[i % 4], { s: 'g' }); h.tri(t0, t1, g1, cs[(i + 2) % 4], { s: 'g' }); h.tri(g0, g1, tip, cs[(i + 1) % 4], { s: 'g' }); h.tri([0, yt - .56, 0], t1, t0, i % 2 ? '#ff7a8e' : '#ff98a8', { s: 'g' });
        }
        h.s(0, 0, 0, .95, '#ff2a4a', { s: 'a', d: 1 }); h.s(.16, .2, .24, .07, '#ffffff', { oct: 1, s: 'g', sy: 2 }); h.p();
        h.anim = (P, t) => { P.gem.rotation.y = t * 1.6; P.gem.position.y = .6 + Math.sin(t * 2.4) * .08; }; return h.build();
      });
    }
    function hqGemModel(size) { const g = inst(gemT(), 'gem'), s = Math.max(.1, +size || 10); g.scale.setScalar(s); g.userData.light = { y: .6 * s, col: '#ff2a4a', r: s * 3 }; return g; }
    /* ---------- the public side ---------- */
    const CATB = { construction: 40, property: 40, landscaping: 120, lighting: 120, vehicles: 150, seasonal: 120 }, SHOW = new Set(['fountain_small', 'gazebo', 'playground', 's_xtree', 'chandelier_out', 'pond', 'roundabout', 'tree_willow', 's_gingerbread', 's_tikibar']);
    function pieceT(id, lod, c) {
      const it = itemOf(id) || {}, cols = it.cols, ci = cols && c > 0 && c < cols.length ? c : 0, m = cols ? cols[ci] : null;
      return getT('pc:' + id + ':' + lod + ':' + ci, () => { const h = new HB(lod); h.bud = SHOW.has(id) ? 200 : CATB[it.cat] || 120; PB[id](h, m, it); return h.build(); });
    }
    function hqPieceModel(id, lod, c) { return PB[id] ? inst(pieceT(id, lod ? 1 : 0, c | 0), id) : null; }
    return { hqPieceModel, hqDebris, hqGemModel, ids: () => Object.keys(PB), debris: DEBK, has: id => !!PB[id], tris: (id, lod, c) => PB[id] ? pieceT(id, lod ? 1 : 0, c | 0).tris : 0 };
  })();
  function hqPieceModel(id, lod = 0, c = 0) { return HQPC.hqPieceModel(id, lod, c); }
  function hqDebris(kind, seed = 0) { return HQPC.hqDebris(kind, seed); }
  function hqGemModel(size = 10) { return HQPC.hqGemModel(size); }
  if (/hqtest/.test(location.search)) { window.HQPIECES = HQPC; HQM3.pieces = HQPC; }
