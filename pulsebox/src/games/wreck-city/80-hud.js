
  /* ================= drawing the world and the HUD ================= */
  let btns = [], hov = null;
  const btn = (x, y, w, h, f) => { btns.push({ x, y, w, h, f }); return hov && hov[0] >= x && hov[0] <= x + w && hov[1] >= y && hov[1] <= y + h; };
  const W2 = 640, H2 = 360;
  // the point on the ground under a point of the screen (at gun height, so the aim ring sits under the cursor)
  const toWorld = (x, y) => (X && screenToGround(x, y, 22)) || [GS.pl.aimX, GS.pl.aimY];
  // score pop-ups float up from where they happened
  function drawOverlay(g) {
    // zombie mode: a dark, sickly green edge to the screen
    if (GS.mode === 'zombie') { const v = K.view, cx = (v.x0 + v.x1) / 2, cy = (v.y0 + v.y1) / 2, r = Math.hypot(v.x1 - v.x0, v.y1 - v.y0) / 2;
      const gr = g.createRadialGradient(cx, cy, r * .3, cx, cy, r); gr.addColorStop(0, 'rgba(20,40,28,.12)'); gr.addColorStop(1, 'rgba(6,14,10,.72)'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    // the aim lock: a red ring on whoever the shots will hit
    const lk = GS.lock; if (lk && !lk.dead && !GS.pl.dead && !GS.shop) { const sp = toScreen(lk.x, lk.y, 26); if (sp) { const r = 22 + Math.sin(K.t * 10) * 2; g.strokeStyle = '#14161c'; g.lineWidth = 6; g.beginPath(); g.arc(sp[0], sp[1], r, 0, TAU); g.stroke(); g.strokeStyle = '#ff4d4d'; g.lineWidth = 3; g.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.moveTo(sp[0] + Math.cos(a) * (r - 6), sp[1] + Math.sin(a) * (r - 6)); g.lineTo(sp[0] + Math.cos(a) * (r + 8), sp[1] + Math.sin(a) * (r + 8)); g.stroke(); } } }
    for (const p of GS.pops) {
      if (p.y0 === undefined) p.y0 = p.y;
      const s = toScreen(p.x, p.y0, 52 + p.t * 70); if (!s) continue;
      g.globalAlpha = Math.min(1, (1.2 - p.t) * 3); txt(g, p.s, s[0], s[1], HF(p.big ? 25 : 19), p.c, 'center', 5); g.globalAlpha = 1;
    }
  }


  /* ---------- the minimap ---------- */
  let mini = null;
  function miniMap() {
    if (mini) return mini; mini = document.createElement('canvas'); mini.width = MW; mini.height = MH; const g = mini.getContext('2d'), img = g.createImageData(MW, MH);
    const C = { [WATER]: [40, 110, 160], [ROAD]: [70, 74, 84], [WALK]: [150, 150, 150], [GRASS]: [90, 160, 80], [BLD]: [200, 196, 186], [PLAZA]: [190, 170, 130], [LOT]: [100, 104, 112], [GAS]: [150, 150, 158] };
    for (let i = 0; i < MW * MH; i++) { const c = C[tiles[i]]; img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return mini;
  }
  function drawRadar(g, cx, cy, r) {
    const me = GS.pl.car || GS.pl, s = 3.6 / T;   // 3.6 px per tile
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = '#1b1e25'; g.fill(); g.clip();
    // turned so that straight ahead of the camera is up
    const rot = -Math.PI / 2 - (X ? X.cam.yaw : -Math.PI / 2), cs = Math.cos(rot), sn = Math.sin(rot);
    g.save(); g.translate(cx, cy); g.rotate(rot); g.imageSmoothingEnabled = false; g.drawImage(miniMap(), -me.x * s, -me.y * s, MW * 3.6, MH * 3.6); g.imageSmoothingEnabled = true; g.restore();
    const dot = (x, y, c, rad = 4) => { const ux = (x - me.x) * s, uy = (y - me.y) * s, dx = ux * cs - uy * sn, dy = ux * sn + uy * cs, d = hyp(dx, dy), k = d > r - 8 ? (r - 8) / d : 1; g.fillStyle = c; g.beginPath(); g.arc(cx + dx * k, cy + dy * k, rad, 0, TAU); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 1.5; g.stroke(); };
    for (const sh of city.shops) dot(sh.x, sh.y, SHOPS[sh.kind].col, 6);
    for (const sk of city.skulls) if (sk.done !== GS && !S.rampages[sk.rp.id]) dot(sk.x, sk.y, '#f3ead8', 4);
    const blink = Math.floor(K.t * 6) % 2;
    for (const p of GS.peds) if (KINDS[p.kind].law && !p.dead) dot(p.x, p.y, blink ? '#3a8bff' : '#ff3a3a', 3);
    if (GS.mode === 'zombie') for (const p of GS.peds) if (!p.dead) dot(p.x, p.y, p.kind === 'brute' ? '#ff7a2a' : '#7dff5a', p.kind === 'brute' ? 4 : 2.5);
    for (const c of GS.cars) if (c.ai === 'police') dot(c.x, c.y, blink ? '#ff3a3a' : '#3a8bff', 4.5);
    if (GS.heli) dot(GS.heli.x, GS.heli.y, '#ffd23f', 5);
    if (GS.ramp) { /* nothing extra */ }
    g.restore();
    g.strokeStyle = '#14161c'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r - 3, 0, TAU); g.stroke();
    g.save(); g.translate(cx, cy); g.rotate((GS.pl.car ? GS.pl.car.a : GS.pl.aim) + rot); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 2; g.stroke(); g.restore();
  }

  /* ---------- HUD ---------- */
  function star(g, x, y, r, fill) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 3; g.stroke(); }
  function gunIcon(g, id, x, y, s, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col || '#1f2229';
    const box = (a, b, c, d) => g.fillRect(a, b, c, d);
    if (id === 'pistol') { box(-12, -6, 24, 7); box(-10, 0, 7, 10); }
    else if (id === 'smg') { box(-16, -6, 30, 8); box(-4, 1, 6, 11); box(-14, 1, 5, 8); }
    else if (id === 'shotgun') { box(-22, -5, 44, 6); box(-22, 0, 14, 7); box(0, 1, 12, 4); }
    else if (id === 'rifle') { box(-22, -5, 44, 7); box(-20, 1, 10, 8); box(2, 1, 5, 10); box(10, -8, 8, 3); }
    else if (id === 'grenade') { g.beginPath(); g.arc(0, 2, 10, 0, TAU); g.fill(); box(-4, -12, 8, 6); }
    else if (id === 'flamer') { box(-18, -5, 36, 8); g.beginPath(); g.arc(-12, 6, 7, 0, TAU); g.fill(); box(14, -7, 6, 12); }
    else if (id === 'rocket') { box(-24, -6, 46, 11); box(-6, 4, 6, 9); g.beginPath(); g.moveTo(22, -8); g.lineTo(30, 0); g.lineTo(22, 7); g.fill(); }
    else if (id === 'minigun') { box(-22, -8, 40, 16); box(16, -6, 10, 3); box(16, -1, 10, 3); box(16, 4, 10, 3); }
    else if (id === 'revolver') { box(-8, -6, 26, 6); g.beginPath(); g.arc(-4, 2, 6, 0, TAU); g.fill(); box(-16, -4, 8, 6); box(-17, 1, 7, 12); }
    else if (id === 'autoshot') { box(-22, -6, 44, 8); box(-22, 1, 12, 8); box(-2, 1, 8, 12); box(4, 1, 16, 4); }
    else if (id === 'goldsmg') { for (const o of [-7, 7]) { box(-14 + o * .4, -6 + o, 26, 6); box(-4 + o * .4, o, 5, 9); } }
    else if (id === 'sniper') { box(-28, -3, 58, 5); box(-28, 1, 14, 8); box(-6, -10, 18, 5); box(-2, 2, 5, 8); }
    else if (id === 'launcher') { box(-20, -8, 32, 14); box(10, -6, 14, 10); box(-8, 5, 6, 9); box(-20, 4, 8, 7); }
    else if (id === 'laser') { box(-24, -6, 40, 10); box(16, -3, 14, 4); box(-6, 3, 6, 10); box(-12, -11, 16, 4); }
    else if (id === 'gibray') { g.beginPath(); g.arc(14, -1, 9, 0, TAU); g.fill(); box(-20, -6, 34, 10); box(-8, 3, 6, 10); box(22, -3, 6, 4); }
    g.restore();
  }
  function bar(g, x, y, w, h, k, col) { g.fillStyle = '#14161c'; rrect(g, x - 3, y - 3, w + 6, h + 6, 6); g.fill(); g.fillStyle = '#3a3f4c'; rrect(g, x, y, w, h, 4); g.fill(); if (k > 0) { g.fillStyle = col; rrect(g, x, y, Math.max(8, w * Math.min(1, k)), h, 4); g.fill(); } }
  function drawHud(g) {
    const v = K.view, u = GS.touch ? 1.55 : 1, pad = Math.max(62, 64 * (v.y1 - v.y0) / innerHeight), L = v.x0 + 16, Rt = v.x1 - 16, Tp = v.y0 + 14, B = v.y1 - 14, pl = GS.pl;
    // top left: health, armor, cash, car (to the right of the kit's pause button)
    g.save(); g.translate(L + pad, Tp); g.scale(u, u);
    bar(g, 0, 4, 210, 16, pl.hp / pl.max, pl.hp < 30 && Math.floor(K.t * 5) % 2 ? '#ff9a9a' : '#e0453a');
    if (pl.armor > 0) bar(g, 0, 28, 210, 10, pl.armor / 100, '#4da3ff');
    const cy = pl.armor > 0 ? 58 : 48; txt(g, money(S.cash), 0, cy, HF(30), '#7ad957', 'left', 6);
    if (pl.car) { const c = pl.car; txt(g, c.d.name.toUpperCase(), 0, cy + 30, HF(16), '#ffffff', 'left', 4); bar(g, 110, cy + 24, 100, 10, c.hp / c.max, c.hp < c.max * .3 ? '#ff8a3d' : '#cfd5df'); }
    g.restore();
    // top right: stars and the weapon
    g.save(); g.translate(Rt, Tp); g.scale(u, u);
    if (GS.mode === 'zombie') { const z = GS.z; txt(g, z.wave ? 'WAVE ' + z.wave : 'GET READY', -2, 16, HF(30), '#9be15d', 'right', 6); txt(g, z.breakT > 0 ? (z.wave ? 'Next wave in ' : 'First wave in ') + Math.ceil(z.breakT) + 's' : (GS.peds.length + z.left) + ' zombies left', -2, 40, BF(15), '#ffffff', 'right', 4); }
    else     for (let k = 0; k < 5; k++) { const on = k < GS.stars, fl = on && !GS.seen && Math.floor(K.t * 3) % 2; star(g, -20 - (4 - k) * 40, 20, 16, on ? (fl ? '#fff5c0' : '#ffd23f') : 'rgba(40,44,54,.65)'); }
    const w = WBY[pl.weapon], am = pl.ammo[w.id], unl = GS.ramp && GS.ramp.rp.w === w.id;
    g.fillStyle = 'rgba(20,22,28,.75)'; rrect(g, -196, 46, 196, 62, 12); g.fill();
    gunIcon(g, w.id, -150, 77, 1.4, '#ffffff');
    txt(g, w.name.toUpperCase(), -14, 62, HF(15), '#cfd5df', 'right', 0);
    txt(g, unl || am === Infinity ? '∞' : '' + (am || 0), -14, 88, HF(26), am === 0 && !unl ? '#ff6a5a' : '#ffffff', 'right', 4);
    if (!GS.touch && haveGuns().length > 1) { const ks = haveGuns().length; txt(g, 'keys 1-' + Math.min(ks, 9) + (ks > 9 ? ', 0' : '') + (ks > 10 ? ', Q/wheel' : ''), -98, 122, BF(12), 'rgba(255,255,255,.6)', 'center', 3); }
    g.restore();
    // top centre: mayhem, combo, rampage
    g.save(); g.translate(W2, Tp); g.scale(u, u);
    txt(g, fmt(GS.mayhem), 0, 22, HF(38), '#ffffff', 'center', 7); txt(g, 'MAYHEM', 0, 50, HF(13), '#ffd23f', 'center', 4);
    if (GS.combo >= 2) { const k = GS.comboT / 3.2; txt(g, 'x' + Math.min(GS.combo, 10), 70, 22, HF(30), '#ffd23f', 'left', 6); bar(g, -60, 62, 120, 6, k, '#ffd23f'); }
    if (GS.ramp) { const r = GS.ramp; txt(g, 'RAMPAGE  ' + r.n + '/' + r.rp.n + '  ·  ' + Math.ceil(r.t) + 's', 0, 88, HF(22), '#ff4d4d', 'center', 5); }
    g.restore();
    // banner and message
    if (GS.banner) { const b = GS.banner, a = b.t < .15 ? b.t / .15 : b.t > 2.2 ? (2.6 - b.t) / .4 : 1, sc = (b.t < .15 ? 1.4 - b.t / .15 * .4 : 1) * u; g.save(); g.globalAlpha = a; g.translate(W2, Tp + (b.small ? 190 : 156) * u); g.scale(sc, sc); g.font = HF(b.small ? 34 : 40); const bw = g.measureText(b.s).width, fit = Math.min(1, (v.x1 - v.x0 - 40) / (bw * sc)); g.scale(fit, fit); txt(g, b.s, 0, 0, HF(b.small ? 34 : 40), b.c, 'center', 8); g.restore(); }
    if (GS.msgT > 0) { g.save(); g.translate(W2, B - (GS.touch ? 250 : 120)); g.scale(u, u); g.globalAlpha = Math.min(1, GS.msgT * 2); g.font = BF(20); const tw = g.measureText(GS.msg).width + 36; g.fillStyle = 'rgba(20,22,28,.85)'; rrect(g, -tw / 2, -20, tw, 40, 20); g.fill(); txt(g, GS.msg, 0, 1, BF(20), '#fff'); g.restore(); }
    // radar: bottom left with a mouse, top left (under the cash) on touch
    if (GS.touch) drawRadar(g, L + pad + 50 * u, Tp + 150 * u, 48 * u); else drawRadar(g, L + 96, B - 96, 92);
    // getting in a car: a hint
    if (!pl.car && !pl.dead && !GS.touch) { for (const c of GS.cars) if (!c.dead && hyp(c.x - pl.x, c.y - pl.y) < carReach(c)) { txt(g, 'E: ' + (c.driver || c.crew ? 'steal the ' : 'drive the ') + c.d.name, W2, B - 70, HF(20), '#ffffff', 'center', 5); break; } }
    if (GS.hurtT > 0) { GS.hurtT -= 1 / 60; g.fillStyle = 'rgba(200,0,0,' + GS.hurtT * .35 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    if (!GS.touch && !pl.dead && !GS.shop) { const bx = Rt - 150, by = B - 52, on = btn(bx, by, 150, 44, () => openShop()); g.fillStyle = on ? '#ff6a5a' : '#e0453a'; rrect(g, bx, by, 150, 44, 12); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 3; g.stroke(); txt(g, 'SHOP  (B)', bx + 75, by + 23, HF(20), '#fff', 'center', 4); }
    if (GS.touch) drawTouch(g);
    if (GS.shop) drawShop(g);
    if (GS.wasted) { const k = Math.min(1, GS.wasted / .8); g.fillStyle = 'rgba(60,0,0,' + k * .45 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); g.save(); g.translate(W2, H2); g.scale(1 + (1 - k) * .6, 1 + (1 - k) * .6); g.globalAlpha = k; txt(g, 'WASTED', 0, 0, HF(110), '#d8231e', 'center', 12); g.restore(); }
  }

  /* ---------- touch controls ---------- */
  function touchLayout() { const v = K.view; return { shop: [v.x1 - 100, v.y1 - 500, 44], car: [v.x1 - 100, v.y1 - 370, 56], swap: [v.x1 - 250, v.y1 - 400, 50], brake: [v.x1 - 390, v.y1 - 96, 52], homeL: [v.x0 + 200, v.y1 - 190], homeR: [v.x1 - 200, v.y1 - 190], R: 100 }; }
  function drawTouch(g) {
    const t = GS.tin, L = touchLayout(), SR = L.R;
    const stick = (s, home, col) => { const [hx, hy] = s ? [s.sx, s.sy] : home; g.globalAlpha = s ? .5 : .28; g.fillStyle = '#14161c'; g.beginPath(); g.arc(hx, hy, SR, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); const kx = s ? hx + cl(s.x - s.sx, -SR, SR) : hx, ky = s ? hy + cl(s.y - s.sy, -SR, SR) : hy; g.globalAlpha = s ? .85 : .45; g.fillStyle = col; g.beginPath(); g.arc(kx, ky, 42, 0, TAU); g.fill(); g.globalAlpha = 1; };
    stick(t.L, L.homeL, '#ffffff'); stick(t.R, L.homeR, '#ff6a5a');
    if (!t.R) txt(g, 'AIM + FIRE', L.homeR[0], L.homeR[1] + SR + 24, HF(20), 'rgba(255,255,255,.7)', 'center', 4);
    const pl = GS.pl, nearCar = pl.car || GS.cars.some(c => !c.dead && hyp(c.x - pl.x, c.y - pl.y) < carReach(c));
    const round = (p, label, on, hot) => { g.globalAlpha = .85; g.fillStyle = on ? '#ffd23f' : hot ? '#ff4d4d' : 'rgba(20,22,28,.75)'; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.globalAlpha = 1; txt(g, label, p[0], p[1] + 1, HF(24), on ? '#14161c' : '#fff', 'center', 4); };
    round(L.car, pl.car ? 'EXIT' : 'CAR', false, nearCar && !pl.car);
    g.globalAlpha = .9; g.fillStyle = '#e0453a'; g.beginPath(); g.arc(L.shop[0], L.shop[1], L.shop[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.globalAlpha = 1; txt(g, 'SHOP', L.shop[0], L.shop[1] + 1, HF(20), '#fff', 'center', 4);
    g.globalAlpha = .85; g.fillStyle = 'rgba(20,22,28,.75)'; g.beginPath(); g.arc(L.swap[0], L.swap[1], L.swap[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.globalAlpha = 1; gunIcon(g, pl.weapon, L.swap[0], L.swap[1], 1.2, '#ffffff');
    if (pl.car) round(L.brake, 'BRAKE', t.brake);
  }

  /* ---------- the shop: guns, gear, cars, upgrades ---------- */
  function shopIcon(g, ic, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); const f = (c) => g.fillStyle = c, box = (a, b, c, d) => g.fillRect(a, b, c, d);
    if (ic === 'aid') { f('#ffffff'); rrect(g, -18, -14, 36, 28, 6); g.fill(); f('#e0453a'); box(-4, -10, 8, 20); box(-10, -4, 20, 8); }
    else if (ic === 'armor') { f('#3d7fd6'); g.beginPath(); g.moveTo(-16, -14); g.lineTo(-6, -16); g.lineTo(0, -10); g.lineTo(6, -16); g.lineTo(16, -14); g.lineTo(14, 16); g.lineTo(-14, 16); g.closePath(); g.fill(); f('#2a5aa0'); box(-10, 0, 20, 4); }
    else if (ic === 'ammo') { f('#6b5a2a'); box(-20, -6, 40, 22); f('#d8b45a'); for (let k = 0; k < 5; k++) { box(-16 + k * 7, -16, 5, 12); } f('#b8823a'); for (let k = 0; k < 5; k++) box(-16 + k * 7, -18, 5, 4); }
    else if (ic === 'nade') gunIcon(g, 'grenade', 0, 0, 1.1, '#3e5a2e');
    else if (ic === 'star') star(g, 0, 0, 16, '#ffd23f');
    else if (ic === 'bomb') { f('#30343d'); g.beginPath(); g.ellipse(0, 2, 8, 16, 0, 0, TAU); g.fill(); box(-8, -20, 16, 5); f('#ff4d4d'); box(-8, 8, 16, 3); }
    else if (ic === 'wrench') { f('#8a8f99'); g.save(); g.rotate(-.7); box(-3, -14, 6, 26); g.beginPath(); g.arc(0, -16, 8, 0, TAU); g.fill(); f('#f3ead8'); box(-3, -24, 6, 8); g.restore(); }
    g.restore();
  }
  function carIcon(g, type, x, y, s) {
    const d = CARS[type]; g.save(); g.translate(x, y); g.scale(s, s); const L = d.len * .9, Wd = d.wid * .9;
    g.fillStyle = '#14161c'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(a * L * .3 - 5, b * Wd / 2 - (b > 0 ? 1 : 4), 10, 5);
    g.fillStyle = d.cols[0]; rrect(g, -L / 2, -Wd / 2, L, Wd, 6); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(40,70,100,.85)'; rrect(g, -L * .08, -Wd / 2 + 4, L * .3, Wd - 8, 3); g.fill();
    if (d.cop) { g.fillStyle = '#ff3a3a'; g.fillRect(-2, -Wd / 2 + 3, 4, Wd / 2 - 3); g.fillStyle = '#3a8bff'; g.fillRect(-2, 0, 4, Wd / 2 - 3); }
    if (d.stripe) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-L / 2 + 2, -2, L - 4, 4); }
    g.restore();
  }
  function drawShop(g) {
    const v = K.view, sh = GS.shop, tab = sh.tab || 'guns'; g.fillStyle = 'rgba(10,12,16,.7)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); btn(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0, () => {});
    const w = 1000, h = 640, x = W2 - w / 2, y = Math.max(v.y0 + 4, H2 - h / 2);
    g.fillStyle = '#23262f'; rrect(g, x, y, w, h, 22); g.fill(); g.strokeStyle = '#ff4d4d'; g.lineWidth = 5; g.stroke();
    txt(g, 'SHOP', x + 34, y + 38, HF(40), '#ff4d4d', 'left', 6); txt(g, money(S.cash), x + w - 34, y + 38, HF(34), '#7ad957', 'right', 6);
    SHOP_TABS.forEach(([id, name], i) => { const tx = x + 170 + i * 158, on = btn(tx, y + 16, 148, 44, () => { sh.tab = id; K.sfx(800, .04, 'square', .03); }), cur = id === tab;
      g.fillStyle = cur ? '#ff4d4d' : on ? '#3a404e' : '#2e333e'; rrect(g, tx, y + 16, 148, 44, 12); g.fill(); txt(g, name, tx + 74, y + 39, HF(20), cur ? '#fff' : '#cfd5df', 'center', 3); });
    const card = (cx, cy, cw, ch, can, own) => { g.fillStyle = '#2e333e'; rrect(g, cx, cy, cw, ch, 16); g.fill(); if (own) { g.strokeStyle = '#7ad957'; g.lineWidth = 3; g.stroke(); } };
    const priceBtn = (cx, cy, cw, label, can, col) => { g.fillStyle = can ? col || '#5fbf3f' : '#596170'; rrect(g, cx, cy, cw, 30, 9); g.fill(); txt(g, label, cx + cw / 2, cy + 16, HF(16), '#fff', 'center', 3); };
    if (tab === 'guns') {
      WEAPONS.forEach((wp, i) => {
        const cx = x + 26 + (i % 5) * 190, cy = y + 76 + Math.floor(i / 5) * 162, cw = 178, ch = 150, own = S.owned.includes(wp.id);
        const cost = own ? wp.ammoCost : wp.price, can = S.cash >= cost && (own ? cost > 0 : true); btn(cx, cy, cw, ch, () => { if (own && !wp.ammoCost) return; buy(wp); });
        card(cx, cy, cw, ch, can, own);
        g.fillStyle = wp.price >= 15000 ? '#ffe9a8' : '#f3ead8'; rrect(g, cx + 10, cy + 10, cw - 20, 50, 10); g.fill(); gunIcon(g, wp.id, cx + cw / 2, cy + 35, 1.3);
        g.font = HF(17); const nm = wp.name.toUpperCase(), nf = Math.min(17, 17 * (cw - 16) / g.measureText(nm).width); txt(g, nm, cx + cw / 2, cy + 76, HF(nf), '#fff', 'center', 4);
        const ammo = GS.pl.ammo[wp.id];
        txt(g, own ? (wp.ammo === Infinity ? 'Unlimited ammo' : 'Ammo: ' + (ammo || 0)) : wp.kind === 'throw' ? 'Throw and boom' : wp.kind === 'flame' ? 'Sets people alight' : wp.kind === 'rocket' ? (wp.shell ? 'Rapid explosive shells' : 'Blows up cars') : wp.gore === 'boom' ? 'Pops people like balloons' : wp.pierce > 2 ? 'Pierces ' + (wp.pierce > 9 ? 'everyone' : wp.pierce + ' people') : wp.head > .5 ? 'Headshot machine' : 'Damage ' + Math.round(wp.dmg * (wp.pellets || 1) / (wp.rate * 3)), cx + cw / 2, cy + 98, BF(12), '#cfd5df');
        if (own && !wp.ammoCost) txt(g, 'OWNED', cx + cw / 2, cy + 128, HF(18), '#7ad957');
        else priceBtn(cx + 12, cy + 112, cw - 24, (own ? '+' + wp.ammoBuy + ' AMMO ' : 'BUY ') + money(cost), can, own ? '#4a90e2' : null);
      });
    } else {
      const items = tab === 'gear' ? GEAR.map(q => ({ name: q.name, text: q.city && GS.mode === 'zombie' ? 'City mode only' : q.text, price: gearPrice(q), icon: (cx, cy) => shopIcon(g, q.ic, cx, cy, 1.3), go: () => buyGear(q), off: q.city && GS.mode === 'zombie' }))
        : tab === 'cars' ? CAR_BUY.map(q => ({ name: CARS[q.id].name, text: 'Top speed ' + Math.round(CARS[q.id].maxV / 6.5) + '  ·  Armor ' + CARS[q.id].hp, price: q.price, icon: (cx, cy) => carIcon(g, q.id, cx, cy, 1.15), go: () => buyCar(q), label: 'DELIVER ' }))
        : UPGRADES.map(q => { const lv = S.up[q.id] || 0, max = lv >= q.prices.length; return { name: q.name, text: q.text, price: max ? 0 : q.prices[lv], max, lv, n: q.prices.length, icon: (cx, cy) => { for (let k = 0; k < q.prices.length; k++) { g.fillStyle = k < lv ? '#ffd23f' : '#4a505e'; g.beginPath(); g.arc(cx + (k - (q.prices.length - 1) / 2) * 30, cy, 11, 0, TAU); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 3; g.stroke(); } }, go: () => buyUp(q), own: max }; });
      items.forEach((it, i) => {
        const cx = x + 30 + (i % 4) * 238, cy = y + 80 + Math.floor(i / 4) * 236, cw = 222, ch = 220, can = !it.off && !it.max && S.cash >= it.price;
        btn(cx, cy, cw, ch, it.go); card(cx, cy, cw, ch, can, it.own);
        g.fillStyle = '#f3ead8'; rrect(g, cx + 14, cy + 14, cw - 28, 74, 12); g.fill(); it.icon(cx + cw / 2, cy + 51);
        txt(g, it.name.toUpperCase(), cx + cw / 2, cy + 110, HF(21), '#fff', 'center', 4);
        txt(g, it.text, cx + cw / 2, cy + 138, BF(13), '#cfd5df');
        if (it.n) txt(g, 'Level ' + it.lv + ' / ' + it.n, cx + cw / 2, cy + 158, BF(12), '#ffd23f');
        if (it.max) txt(g, 'MAXED', cx + cw / 2, cy + 190, HF(20), '#7ad957');
        else priceBtn(cx + 18, cy + 174, cw - 36, (it.off ? '' : it.label || 'BUY ') + (it.off ? 'NOT HERE' : money(it.price)), can);
      });
      if (tab === 'up') txt(g, 'Upgrades are yours for good, in every run and both modes.', W2, y + h - 78, BF(15), '#cfd5df');
    }
    const on = btn(x + w / 2 - 90, y + h - 54, 180, 42, () => { GS.shop = null; });
    g.fillStyle = on ? '#e05a4a' : '#d8574a'; rrect(g, x + w / 2 - 90, y + h - 54, 180, 42, 12); g.fill(); txt(g, 'CLOSE (Esc)', x + w / 2, y + h - 33, HF(20), '#fff', 'center', 3);
  }

