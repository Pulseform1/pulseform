
  /* ================= drawing the world and the HUD ================= */
  let btns = [], hov = null;
  const btn = (x, y, w, h, f) => { btns.push({ x, y, w, h, f }); return hov && hov[0] >= x && hov[0] <= x + w && hov[1] >= y && hov[1] <= y + h; };
  const W2 = 640, H2 = 360;
  const toWorld = (x, y) => [GS.cam.x + (x - W2) / GS.cam.z, GS.cam.y + (y - H2) / GS.cam.z];

  function drawWorld(g) {
    const z = GS.cam.z, v = { x0: GS.cam.x + (K.view.x0 - W2) / z, x1: GS.cam.x + (K.view.x1 - W2) / z, y0: GS.cam.y + (K.view.y0 - H2) / z, y1: GS.cam.y + (K.view.y1 - H2) / z };
    GS.view = v;
    g.save(); g.translate(W2, H2); g.scale(z, z); g.translate(-GS.cam.x, -GS.cam.y);
    drawGround(g, v); drawStains(g, v);
    for (const p of city.props) if (inV(p.x, p.y, v, 40)) drawProp(g, p);
    // shop markers and skulls on the ground
    for (const s of city.shops) if (inV(s.x, s.y, v, 80)) {
      const col = SHOPS[s.kind].col, pulse = 1 + Math.sin(K.t * 4) * .08;
      g.strokeStyle = col; g.lineWidth = 5; g.globalAlpha = .9; g.beginPath(); g.arc(s.x, s.y, (s.kind === 'spray' ? 46 : 28) * pulse, 0, TAU); g.stroke(); g.globalAlpha = .25; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
      txt(g, s.kind === 'gun' ? '$' : '✦', s.x, s.y + 1, HF(22), '#fff', 'center', 4);
    }
    for (const s of city.skulls) if (s.done !== GS && inV(s.x, s.y, v, 40)) drawSkull(g, s.x, s.y - 6 + Math.sin(K.t * 3) * 4, 15, S.rampages[s.rp.id] ? .55 : 1);
    for (const p of GS.pickups) if (inV(p.x, p.y, v, 30)) drawPickup(g, p);
    drawGoreLow(g, v);
    for (const p of GS.peds) if (!p.dead && inV(p.x, p.y, v, 30)) drawPerson(g, p, p.state === 'fight' ? p.gun : null);
    const pl = GS.pl; if (!pl.dead && !pl.car) drawPerson(g, pl, pl.weapon);
    for (const c of GS.cars) if (inV(c.x, c.y, v, 60)) drawCar(g, c);
    drawProjectiles(g); drawGoreHigh(g, v);
    drawTrees(g, v); drawBuildings(g, v, GS.cam.x, GS.cam.y);
    drawEffects(g, GS.fdt || 0);
    drawHeli(g);
    // aim line for the mouse
    if (!pl.dead && !GS.touch && !K.bot) { const src = pl.car || pl; g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(src.x, src.y); g.lineTo(src.x + Math.cos(pl.aim) * 120, src.y + Math.sin(pl.aim) * 120); g.stroke(); g.setLineDash([]); }
    for (const p of GS.pops) { g.globalAlpha = Math.min(1, (1.2 - p.t) * 3); txt(g, p.s, p.x, p.y, HF(p.big ? 22 : 17), p.c, 'center', 4); g.globalAlpha = 1; }
    g.restore();
  }
  function drawSkull(g, x, y, s, a) {
    g.globalAlpha = a; g.fillStyle = 'rgba(255,60,60,.3)'; g.beginPath(); g.arc(x, y, s * 1.8, 0, TAU); g.fill();
    g.fillStyle = '#f3ead8'; g.beginPath(); g.arc(x, y - s * .15, s, 0, TAU); g.fill(); rrect(g, x - s * .55, y + s * .4, s * 1.1, s * .6, 3); g.fill();
    g.fillStyle = '#1f2229'; g.beginPath(); g.arc(x - s * .38, y - s * .1, s * .28, 0, TAU); g.arc(x + s * .38, y - s * .1, s * .28, 0, TAU); g.fill(); g.fillRect(x - s * .3, y + s * .55, 2, s * .4); g.fillRect(x + s * .25, y + s * .55, 2, s * .4);
    g.globalAlpha = 1;
  }
  function drawPickup(g, p) {
    const y = p.y + Math.sin(K.t * 4 + p.x) * 3;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(p.x, p.y + 10, 12, 5, 0, 0, TAU); g.fill();
    if (p.k === 'cash') { g.fillStyle = '#1f2229'; rrect(g, p.x - 12, y - 8, 24, 16, 3); g.fill(); g.fillStyle = '#5fbf3f'; rrect(g, p.x - 10, y - 6, 20, 12, 2); g.fill(); txt(g, '$', p.x, y + 1, HF(12), '#e9ffd8'); }
    else if (p.k === 'health') { g.fillStyle = '#fff'; rrect(g, p.x - 13, y - 13, 26, 26, 6); g.fill(); g.fillStyle = '#e0453a'; g.fillRect(p.x - 3, y - 9, 6, 18); g.fillRect(p.x - 9, y - 3, 18, 6); }
    else if (p.k === 'armor') { g.fillStyle = '#1f2229'; g.beginPath(); g.moveTo(p.x, y - 14); g.lineTo(p.x + 12, y - 8); g.lineTo(p.x + 10, y + 6); g.lineTo(p.x, y + 14); g.lineTo(p.x - 10, y + 6); g.lineTo(p.x - 12, y - 8); g.closePath(); g.fill(); g.fillStyle = '#4da3ff'; g.save(); g.translate(p.x, y); g.scale(.8, .8); g.translate(-p.x, -y); g.fill(); g.restore(); }
    else { g.fillStyle = '#1f2229'; rrect(g, p.x - 14, y - 10, 28, 20, 4); g.fill(); g.fillStyle = '#6b7a3a'; rrect(g, p.x - 12, y - 8, 24, 16, 3); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(p.x - 8, y - 2, 16, 4); }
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
    g.imageSmoothingEnabled = false; g.drawImage(miniMap(), cx - me.x * s, cy - me.y * s, MW * 3.6, MH * 3.6); g.imageSmoothingEnabled = true;
    const dot = (x, y, c, rad = 4) => { const dx = (x - me.x) * s, dy = (y - me.y) * s, d = hyp(dx, dy), k = d > r - 8 ? (r - 8) / d : 1; g.fillStyle = c; g.beginPath(); g.arc(cx + dx * k, cy + dy * k, rad, 0, TAU); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 1.5; g.stroke(); };
    for (const sh of city.shops) dot(sh.x, sh.y, SHOPS[sh.kind].col, 6);
    for (const sk of city.skulls) if (sk.done !== GS && !S.rampages[sk.rp.id]) dot(sk.x, sk.y, '#f3ead8', 4);
    const blink = Math.floor(K.t * 6) % 2;
    for (const p of GS.peds) if (KINDS[p.kind].law && !p.dead) dot(p.x, p.y, blink ? '#3a8bff' : '#ff3a3a', 3);
    for (const c of GS.cars) if (c.ai === 'police') dot(c.x, c.y, blink ? '#ff3a3a' : '#3a8bff', 4.5);
    if (GS.heli) dot(GS.heli.x, GS.heli.y, '#ffd23f', 5);
    if (GS.ramp) { /* nothing extra */ }
    g.restore();
    g.strokeStyle = '#14161c'; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r - 3, 0, TAU); g.stroke();
    g.save(); g.translate(cx, cy); g.rotate((GS.pl.car ? GS.pl.car.a : GS.pl.aim)); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 2; g.stroke(); g.restore();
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
    for (let k = 0; k < 5; k++) { const on = k < GS.stars, fl = on && !GS.seen && Math.floor(K.t * 3) % 2; star(g, -20 - (4 - k) * 40, 20, 16, on ? (fl ? '#fff5c0' : '#ffd23f') : 'rgba(40,44,54,.65)'); }
    const w = WBY[pl.weapon], am = pl.ammo[w.id], unl = GS.ramp && GS.ramp.rp.w === w.id;
    g.fillStyle = 'rgba(20,22,28,.75)'; rrect(g, -196, 46, 196, 62, 12); g.fill();
    gunIcon(g, w.id, -150, 77, 1.4, '#ffffff');
    txt(g, w.name.toUpperCase(), -14, 62, HF(15), '#cfd5df', 'right', 0);
    txt(g, unl || am === Infinity ? '∞' : '' + (am || 0), -14, 88, HF(26), am === 0 && !unl ? '#ff6a5a' : '#ffffff', 'right', 4);
    if (!GS.touch) { const ks = WEAPONS.map((q, i) => pl.ammo[q.id] !== undefined || (GS.ramp && GS.ramp.rp.w === q.id) ? i + 1 : '').filter(Boolean).join(' '); txt(g, 'keys ' + ks, -98, 122, BF(12), 'rgba(255,255,255,.6)', 'center', 3); }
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
    if (!pl.car && !pl.dead && !GS.touch) { for (const c of GS.cars) if (!c.dead && hyp(c.x - pl.x, c.y - pl.y) < c.d.len / 2 + 36) { txt(g, 'E: ' + (c.driver || c.crew ? 'steal' : 'get in'), W2, B - 70, HF(20), '#ffffff', 'center', 5); break; } }
    if (GS.hurtT > 0) { GS.hurtT -= 1 / 60; g.fillStyle = 'rgba(200,0,0,' + GS.hurtT * .35 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    if (GS.touch) drawTouch(g);
    if (GS.shop) drawShop(g);
    if (GS.wasted) { const k = Math.min(1, GS.wasted / .8); g.fillStyle = 'rgba(60,0,0,' + k * .45 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); g.save(); g.translate(W2, H2); g.scale(1 + (1 - k) * .6, 1 + (1 - k) * .6); g.globalAlpha = k; txt(g, 'WASTED', 0, 0, HF(110), '#d8231e', 'center', 12); g.restore(); }
  }

  /* ---------- touch controls ---------- */
  function touchLayout() { const v = K.view; return { car: [v.x1 - 100, v.y1 - 370, 56], swap: [v.x1 - 250, v.y1 - 400, 50], brake: [v.x1 - 390, v.y1 - 96, 52], homeL: [v.x0 + 200, v.y1 - 190], homeR: [v.x1 - 200, v.y1 - 190], R: 100 }; }
  function drawTouch(g) {
    const t = GS.tin, L = touchLayout(), SR = L.R;
    const stick = (s, home, col) => { const [hx, hy] = s ? [s.sx, s.sy] : home; g.globalAlpha = s ? .5 : .28; g.fillStyle = '#14161c'; g.beginPath(); g.arc(hx, hy, SR, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); const kx = s ? hx + cl(s.x - s.sx, -SR, SR) : hx, ky = s ? hy + cl(s.y - s.sy, -SR, SR) : hy; g.globalAlpha = s ? .85 : .45; g.fillStyle = col; g.beginPath(); g.arc(kx, ky, 42, 0, TAU); g.fill(); g.globalAlpha = 1; };
    stick(t.L, L.homeL, '#ffffff'); stick(t.R, L.homeR, '#ff6a5a');
    if (!t.R) txt(g, 'AIM + FIRE', L.homeR[0], L.homeR[1] + SR + 24, HF(20), 'rgba(255,255,255,.7)', 'center', 4);
    const pl = GS.pl, nearCar = pl.car || GS.cars.some(c => !c.dead && hyp(c.x - pl.x, c.y - pl.y) < c.d.len / 2 + 36);
    const round = (p, label, on, hot) => { g.globalAlpha = .85; g.fillStyle = on ? '#ffd23f' : hot ? '#ff4d4d' : 'rgba(20,22,28,.75)'; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.globalAlpha = 1; txt(g, label, p[0], p[1] + 1, HF(24), on ? '#14161c' : '#fff', 'center', 4); };
    round(L.car, pl.car ? 'EXIT' : 'CAR', false, nearCar && !pl.car);
    g.globalAlpha = .85; g.fillStyle = 'rgba(20,22,28,.75)'; g.beginPath(); g.arc(L.swap[0], L.swap[1], L.swap[2], 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.globalAlpha = 1; gunIcon(g, pl.weapon, L.swap[0], L.swap[1], 1.2, '#ffffff');
    if (pl.car) round(L.brake, 'BRAKE', t.brake);
  }

  /* ---------- the gun shop ---------- */
  function drawShop(g) {
    const v = K.view; g.fillStyle = 'rgba(10,12,16,.7)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); btn(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0, () => {});
    const w = 1000, h = 560, x = W2 - w / 2, y = H2 - h / 2;
    g.fillStyle = '#23262f'; rrect(g, x, y, w, h, 22); g.fill(); g.strokeStyle = '#ff4d4d'; g.lineWidth = 5; g.stroke();
    txt(g, 'GUN SHOP', x + 34, y + 40, HF(40), '#ff4d4d', 'left', 6); txt(g, money(S.cash), x + w - 34, y + 40, HF(34), '#7ad957', 'right', 6);
    WEAPONS.forEach((wp, i) => {
      const cx = x + 30 + (i % 4) * 238, cy = y + 86 + Math.floor(i / 4) * 196, cw = 222, ch = 180, own = S.owned.includes(wp.id);
      const cost = own ? wp.ammoCost : wp.price, can = S.cash >= cost && (own ? cost > 0 : true), on = btn(cx, cy, cw, ch, () => { if (own && !wp.ammoCost) return; buy(wp); });
      g.fillStyle = on && can ? '#3a404e' : '#2e333e'; rrect(g, cx, cy, cw, ch, 16); g.fill(); if (own) { g.strokeStyle = '#7ad957'; g.lineWidth = 3; g.stroke(); }
      g.fillStyle = '#f3ead8'; rrect(g, cx + 14, cy + 14, cw - 28, 70, 12); g.fill(); gunIcon(g, wp.id, cx + cw / 2, cy + 49, 1.8);
      txt(g, wp.name.toUpperCase(), cx + cw / 2, cy + 104, HF(20), '#fff', 'center', 4);
      const ammo = GS.pl.ammo[wp.id];
      txt(g, own ? (wp.ammo === Infinity ? 'Unlimited ammo' : 'Ammo: ' + (ammo || 0)) : wp.kind === 'throw' ? 'Throw and boom' : wp.kind === 'flame' ? 'Sets people alight' : wp.kind === 'rocket' ? 'Blows up cars' : 'Damage ' + Math.round(wp.dmg * (wp.pellets || 1) / (wp.rate * 3)), cx + cw / 2, cy + 128, BF(14), '#cfd5df');
      if (own && !wp.ammoCost) txt(g, 'OWNED', cx + cw / 2, cy + 156, HF(20), '#7ad957');
      else { g.fillStyle = can ? (own ? '#4a90e2' : '#5fbf3f') : '#596170'; rrect(g, cx + 22, cy + 140, cw - 44, 32, 10); g.fill(); txt(g, (own ? '+' + wp.ammoBuy + ' AMMO  ' : 'BUY  ') + money(cost), cx + cw / 2, cy + 157, HF(17), '#fff', 'center', 3); }
    });
    const on = btn(x + w / 2 - 90, y + h - 56, 180, 44, () => { GS.shop = null; });
    g.fillStyle = on ? '#e05a4a' : '#d8574a'; rrect(g, x + w / 2 - 90, y + h - 56, 180, 44, 12); g.fill(); txt(g, 'CLOSE (Esc)', x + w / 2, y + h - 33, HF(20), '#fff', 'center', 3);
  }
