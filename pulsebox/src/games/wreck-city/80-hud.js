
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
    const lk = GS.lock; if (lk && !lk.dead && !GS.pl.dead) { const sp = toScreen(lk.x, lk.y, 26); if (sp) { const r = 22 + Math.sin(K.t * 10) * 2; g.strokeStyle = '#14161c'; g.lineWidth = 6; g.beginPath(); g.arc(sp[0], sp[1], r, 0, TAU); g.stroke(); g.strokeStyle = '#ff4d4d'; g.lineWidth = 3; g.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; g.beginPath(); g.moveTo(sp[0] + Math.cos(a) * (r - 6), sp[1] + Math.sin(a) * (r - 6)); g.lineTo(sp[0] + Math.cos(a) * (r + 8), sp[1] + Math.sin(a) * (r + 8)); g.stroke(); } } }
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
    else if (id === 'dualpist') { for (const o of [-6, 6]) { box(-12 + o * .5, -6 + o, 22, 6); box(-10 + o * .5, o, 6, 9); } }
    else if (id === 'nailgun') { box(-14, -8, 26, 12); box(12, -4, 8, 4); box(-6, 4, 7, 10); box(-14, 4, 6, 6); }
    else if (id === 'dbarrel') { box(-24, -7, 46, 4); box(-24, -2, 46, 4); box(-24, 1, 14, 8); box(-2, 2, 4, 6); }
    else if (id === 'crossbow') { box(-20, -3, 40, 5); box(10, -14, 4, 28); box(-20, 1, 10, 7); g.fillRect(-20, -1, 34, 1.5); }
    else if (id === 'lmg') { box(-26, -6, 52, 8); box(-24, 1, 12, 8); box(-4, 1, 12, 9); box(18, 2, 2, 10); box(24, 2, 2, 10); }
    else if (id === 'dragon') { box(-22, -5, 44, 6); box(-22, 0, 14, 7); box(0, 1, 12, 4); g.beginPath(); g.moveTo(22, -7); g.lineTo(32, -2); g.lineTo(22, 3); g.fill(); }
    else if (id === 'drum') { box(-18, -6, 40, 7); box(-18, 0, 10, 8); g.beginPath(); g.arc(4, 7, 8, 0, TAU); g.fill(); }
    else if (id === 'tesla') { box(-20, -6, 30, 10); g.beginPath(); g.arc(14, -1, 7, 0, TAU); g.fill(); box(20, -2, 10, 3); box(-6, 3, 6, 10); box(-14, -12, 3, 6); box(-6, -12, 3, 6); }
    else if (id === 'boomrifle') { box(-26, -5, 46, 7); box(18, -7, 8, 11); box(-24, 1, 10, 8); box(-2, 1, 6, 10); }
    else if (id === 'flak') { box(-22, -8, 34, 14); box(10, -10, 16, 18); box(-8, 5, 6, 9); }
    else if (id === 'cluster') { box(-24, -7, 44, 13); box(-6, 5, 6, 9); for (const o of [-4, 0, 4]) { g.beginPath(); g.arc(24, o, 3, 0, TAU); g.fill(); } }
    else if (id === 'railgun') { box(-30, -4, 62, 5); box(-30, 0, 12, 9); box(-14, -9, 34, 3); box(-14, 3, 34, 3); box(-4, 5, 5, 8); }
    else if (id === 'plasma') { box(-22, -7, 36, 12); g.beginPath(); g.arc(18, -1, 6, 0, TAU); g.fill(); box(-6, 4, 6, 10); box(-18, -11, 14, 4); }
    else if (id === 'nuke') { box(-24, -8, 34, 15); box(-6, 6, 6, 9); g.beginPath(); g.moveTo(10, -9); g.quadraticCurveTo(32, 0, 10, 9); g.fill(); }
    else if (id === 'blackhole') { box(-20, -6, 28, 11); box(-8, 4, 6, 10); g.beginPath(); g.arc(16, -1, 11, 0, TAU); g.fill(); }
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
    // kills this match (resets every run), gold once it beats your personal best
    { const rb = GS.kRec && GS.kBest > 0; txt(g, '' + GS.kills, -74, 22, HF(38), rb ? '#ffd23f' : '#ff5a5a', 'right', 7); txt(g, rb ? 'KILLS · BEST!' : 'KILLS', -74, 50, HF(13), rb ? '#ffd23f' : '#ff9a9a', 'right', 4); }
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
    // items you carry (bought in the shop): keys on desktop, buttons on touch
    if (!GS.touch && !pl.dead) { let ix = Rt; const it = ITEMS.filter(q => q.id !== 'bribe' || GS.mode === 'city').map(q => [q.key, q.name, S.items[q.id] || 0, q.ic]); if (S.ride) it.push(['C', 'Ride', GS.rideCd > 0 ? Math.ceil(GS.rideCd) + 's' : 'ready', 'car']);
      for (let k = it.length - 1; k >= 0; k--) { const [key, nm, n, ic] = it[k], w = 128; ix -= w + 8; g.globalAlpha = n === 0 ? .45 : 1; g.fillStyle = 'rgba(20,22,28,.8)'; rrect(g, ix, B - 50, w, 42, 11); g.fill(); g.fillStyle = '#ffd23f'; rrect(g, ix + 6, B - 44, 30, 30, 8); g.fill(); txt(g, key, ix + 21, B - 28, HF(18), '#14161c'); txt(g, nm, ix + 44, B - 36, BF(12), '#cfd5df', 'left'); txt(g, '' + (typeof n === 'number' ? 'x' + n : n), ix + 44, B - 20, HF(16), '#fff', 'left'); g.globalAlpha = 1; } }
    if (GS.touch) drawTouch(g);
    if (GS.wasted) { const k = Math.min(1, GS.wasted / .8); g.fillStyle = 'rgba(60,0,0,' + k * .45 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); g.save(); g.translate(W2, H2); g.scale(1 + (1 - k) * .6, 1 + (1 - k) * .6); g.globalAlpha = k; txt(g, 'WASTED', 0, 0, HF(110), '#d8231e', 'center', 12); g.restore(); }
  }

  /* ---------- touch controls ---------- */
  function touchLayout() { const v = K.view; return { med: [v.x1 - 100, v.y1 - 500, 40], strike: [v.x1 - 196, v.y1 - 520, 40], ride: [v.x0 + 90, v.y1 - 390, 40], car: [v.x1 - 100, v.y1 - 370, 56], swap: [v.x1 - 250, v.y1 - 400, 50], brake: [v.x1 - 390, v.y1 - 96, 52], homeL: [v.x0 + 200, v.y1 - 190], homeR: [v.x1 - 200, v.y1 - 190], R: 100 }; }
  function drawTouch(g) {
    const t = GS.tin, L = touchLayout(), SR = L.R;
    const stick = (s, home, col) => { const [hx, hy] = s ? [s.sx, s.sy] : home; g.globalAlpha = s ? .5 : .28; g.fillStyle = '#14161c'; g.beginPath(); g.arc(hx, hy, SR, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); const kx = s ? hx + cl(s.x - s.sx, -SR, SR) : hx, ky = s ? hy + cl(s.y - s.sy, -SR, SR) : hy; g.globalAlpha = s ? .85 : .45; g.fillStyle = col; g.beginPath(); g.arc(kx, ky, 42, 0, TAU); g.fill(); g.globalAlpha = 1; };
    stick(t.L, L.homeL, '#ffffff'); stick(t.R, L.homeR, '#ff6a5a');
    if (!t.R) txt(g, 'AIM + FIRE', L.homeR[0], L.homeR[1] + SR + 24, HF(20), 'rgba(255,255,255,.7)', 'center', 4);
    const pl = GS.pl, nearCar = pl.car || GS.cars.some(c => !c.dead && hyp(c.x - pl.x, c.y - pl.y) < carReach(c));
    const round = (p, label, on, hot) => { g.globalAlpha = .85; g.fillStyle = on ? '#ffd23f' : hot ? '#ff4d4d' : 'rgba(20,22,28,.75)'; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.globalAlpha = 1; txt(g, label, p[0], p[1] + 1, HF(24), on ? '#14161c' : '#fff', 'center', 4); };
    round(L.car, pl.car ? 'EXIT' : 'CAR', false, nearCar && !pl.car);
    const small = (p, label, n, col) => { g.globalAlpha = n ? .9 : .4; g.fillStyle = col; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; txt(g, label, p[0], p[1] - 4, HF(15), '#fff', 'center', 3); txt(g, '' + n, p[0], p[1] + 15, HF(13), '#ffd23f', 'center', 3); };
    small(L.med, 'MED', 'x' + (S.items.med || 0), '#c0392b'); small(L.strike, 'BOMB', 'x' + (S.items.strike || 0), '#6b4fa0'); if (S.ride) small(L.ride, 'RIDE', GS.rideCd > 0 ? Math.ceil(GS.rideCd) + 's' : 'GO', '#2c64c9');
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


