  /* ===== drawing ===== */
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
  function txt(g, s, x, y, font, col, align = 'center', ow = 0, oc = 'rgba(20,24,32,.85)') {
    g.font = font; g.textAlign = align; g.textBaseline = 'middle';
    if (ow) { g.lineJoin = 'round'; g.lineWidth = ow; g.strokeStyle = oc; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
  }
  function pill(g, x, y, w, h, fill, edge) { rr(g, x, y, w, h, h / 2); g.fillStyle = fill; g.fill(); if (edge) { g.lineWidth = 3; g.strokeStyle = edge; g.stroke(); } }
  function coinIcon(g, x, y, r) {
    g.fillStyle = '#c98a12'; g.beginPath(); g.arc(x, y + 1.5, r, 0, TAU); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = '#e0a81c'; g.beginPath(); g.moveTo(x - r * .55, y + r * .35); g.lineTo(x - r * .55, y - r * .25); g.lineTo(x - r * .25, y + r * .05); g.lineTo(x, y - r * .4); g.lineTo(x + r * .25, y + r * .05); g.lineTo(x + r * .55, y - r * .25); g.lineTo(x + r * .55, y + r * .35); g.closePath(); g.fill();
  }
  function medalIcon(g, x, y, r) {
    g.fillStyle = '#d8452e'; g.beginPath(); g.moveTo(x - r * .6, y - r * 1.5); g.lineTo(x - r * .1, y - r * .4); g.lineTo(x + r * .1, y - r * .4); g.lineTo(x + r * .6, y - r * 1.5); g.closePath(); g.fill();
    g.fillStyle = '#4aa3ff'; g.fillRect(x - r * .15, y - r * 1.5, r * .3, r * 1.1);
    g.fillStyle = '#a86e10'; g.beginPath(); g.arc(x, y + 1.5, r * .8, 0, TAU); g.fill(); g.fillStyle = '#ffcf3a'; g.beginPath(); g.arc(x, y, r * .8, 0, TAU); g.fill();
    g.fillStyle = '#fff3b0'; star(g, x, y, r * .45, r * .2);
  }
  function star(g, x, y, ro, ri) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }

  /* ---------- the floor layer: painted once per battle; blood and scorch marks are stamped onto it ---------- */
  function paintFloor() {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), Z = B.zone, rnd = mulberry(B.o.map * 31 + 7);
    g.fillStyle = Z.wall; g.fillRect(0, 0, W, H);
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
      const x = cx * CELL, y = TOP + cy * CELL;
      if (B.grid[cy * GW + cx] === 1) { g.fillStyle = (cx + cy) % 2 ? Z.floor : Z.floor2; g.fillRect(x, y, CELL, CELL); }
    }
    // walls: plain slabs with a faint seam every few cells
    g.strokeStyle = 'rgba(0,0,0,.045)'; g.lineWidth = 2;
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) if (B.grid[cy * GW + cx] !== 1 && cx % 4 === 0 && cy % 3 === 0) { g.strokeRect(cx * CELL + 3, TOP + cy * CELL + 3, CELL * 4 - 6, CELL * 3 - 6); }
    // floor grime
    for (let i = 0; i < 90; i++) { const cx = Math.floor(rnd() * GW), cy = Math.floor(rnd() * GH); if (B.grid[cy * GW + cx] !== 1) continue; g.fillStyle = `rgba(80,70,60,${.03 + rnd() * .05})`; g.beginPath(); g.ellipse(cx * CELL + rnd() * CELL, TOP + cy * CELL + rnd() * CELL, 4 + rnd() * 14, 3 + rnd() * 8, rnd() * 3, 0, TAU); g.fill(); }
    // thick outlines where floor meets wall
    g.strokeStyle = Z.edge; g.lineWidth = 5; g.lineCap = 'square'; g.beginPath();
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
      if (B.grid[cy * GW + cx] !== 1) continue; const x = cx * CELL, y = TOP + cy * CELL;
      const f = (i, j) => i < 0 ? B.grid[cy * GW] === 1 && j === cy : i >= GW ? !!B.ent[j] && j === cy : j < 0 || j >= GH ? false : B.grid[j * GW + i] === 1;
      if (!f(cx, cy - 1)) { g.moveTo(x, y); g.lineTo(x + CELL, y); }
      if (!f(cx, cy + 1)) { g.moveTo(x, y + CELL); g.lineTo(x + CELL, y + CELL); }
      if (!f(cx - 1, cy)) { g.moveTo(x, y); g.lineTo(x, y + CELL); }
      if (!f(cx + 1, cy)) { g.moveTo(x + CELL, y); g.lineTo(x + CELL, y + CELL); }
    }
    g.stroke();
    // a soft shadow under the walls along the top edge of each hall
    for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) if (B.grid[cy * GW + cx] === 1 && cy > 0 && B.grid[(cy - 1) * GW + cx] !== 1) { const gr = g.createLinearGradient(0, TOP + cy * CELL, 0, TOP + cy * CELL + 12); gr.addColorStop(0, 'rgba(0,0,0,.13)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx * CELL, TOP + cy * CELL + 2, CELL, 12); }
    // the base gate on the left: hazard stripes
    for (let cy = 0; cy < GH; cy++) if (B.grid[cy * GW] === 1) { for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#2a2f3a' : '#ffcc33'; g.fillRect(0, TOP + cy * CELL + k * 10, 10, 10); } }
    // the way in on the right: darkness
    for (const [a, b] of B.bands) { const gr = g.createLinearGradient(W - 160, 0, W, 0); gr.addColorStop(0, 'rgba(30,40,30,0)'); gr.addColorStop(1, 'rgba(30,40,30,.35)'); g.fillStyle = gr; g.fillRect(W - 160, TOP + a * CELL, 160, (b - a + 1) * CELL); }
    B.floorCv = c; B.floorG = g;
  }
  function blood(x, y, n, big) {
    if (!B || !B.floorG || K.bot && B.decals.length > 300) return; const g = B.floorG;
    for (let i = 0; i < n; i++) { const a = R() * TAU, d = R() * (big ? 26 : 12), r = (big ? 5 : 3) + R() * (big ? 9 : 5); g.fillStyle = R() < .5 ? 'rgba(140,20,24,.55)' : 'rgba(110,150,60,.45)'; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r, r * (.5 + R() * .5), a, 0, TAU); g.fill(); }
  }
  function scorch(x, y, r) { if (!B || !B.floorG) return; const g = B.floorG, gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(30,26,22,.35)'); gr.addColorStop(1, 'rgba(30,26,22,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function puff(x, y, col, n) { K.burst(x, y, col, n, 160, { life: .4, size: 6, gravity: 0 }); }

  /* ---------- zombie sprites, drawn once per type, angle (16 steps) and hit flash ---------- */
  const ZSPR = {};
  function zSprite(type, dir, flash) {
    const key = type + dir + (flash ? 'f' : ''); if (ZSPR[key]) return ZSPR[key];
    const d = ZOMBIES[type], r = d.r, S2 = Math.ceil(r * 2 + 16), c = document.createElement('canvas'); c.width = c.height = S2 * 2;
    const g = c.getContext('2d'); g.scale(2, 2); g.translate(S2 / 2, S2 / 2); g.rotate(dir / 16 * TAU);
    const body = flash ? '#ffffff' : d.col, dark = flash ? '#e8e8e8' : d.dark;
    // arms reaching forward (the sprite faces +x before the turn)
    g.fillStyle = dark; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(r * .75, s * r * .62, r * .55, r * .26, s * -.25, 0, TAU); g.fill(); }
    g.fillStyle = dark; g.beginPath(); g.arc(0, 0, r + 1.6, 0, TAU); g.fill();
    g.fillStyle = body; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.arc(-r * .25, -r * .3, r * .5, 0, TAU); g.fill();
    if (d.helm) { g.fillStyle = flash ? '#fff' : '#6d7480'; g.beginPath(); g.arc(-r * .15, 0, r * .92, Math.PI * .55, Math.PI * 1.45); g.closePath(); g.fill(); g.fillStyle = '#9aa2ae'; g.fillRect(-r * .2, -r * .8, r * .2, r * 1.6); }
    if (type === 'boomer') { g.fillStyle = 'rgba(120,130,30,.6)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.3) * r * .55, Math.sin(i * 1.3) * r * .55, r * .18, 0, TAU); g.fill(); } }
    if (type === 'spitter') { g.fillStyle = '#c3f06a'; g.beginPath(); g.arc(r * .7, 0, r * .28, 0, TAU); g.fill(); }
    if (d.boss) { g.fillStyle = flash ? '#fff' : '#2b4a28'; for (let i = 0; i < 7; i++) { const a = Math.PI * .6 + i * .3; g.beginPath(); g.moveTo(Math.cos(a) * r * .9, Math.sin(a) * r * .9); g.lineTo(Math.cos(a + .1) * r * 1.25, Math.sin(a + .1) * r * 1.25); g.lineTo(Math.cos(a + .2) * r * .9, Math.sin(a + .2) * r * .9); g.fill(); } }
    // eyes
    const ey = d.eye || '#14181f', es = Math.max(1.6, r * .17);
    for (const s of [-1, 1]) { g.fillStyle = ey; g.beginPath(); g.ellipse(r * .42, s * r * .3, es, es * 1.25, 0, 0, TAU); g.fill(); }
    if (d.boss || type === 'brute') { g.strokeStyle = '#14181f'; g.lineWidth = 2; g.beginPath(); g.moveTo(r * .2, -r * .55); g.lineTo(r * .55, -r * .25); g.moveTo(r * .2, r * .55); g.lineTo(r * .55, r * .25); g.stroke(); }
    return (ZSPR[key] = { c, s: S2 });
  }
  function drawZombies(g) {
    for (const z of B.zs) {
      if (z.dead) continue;
      const a = Math.atan2(z.vy, z.vx || -1e-3), dir = ((Math.round(a / TAU * 16) % 16) + 16) % 16, sp = zSprite(z.t, dir, z.hitT > 0);
      const bob = Math.sin(z.ph) * .8;
      g.drawImage(sp.c, z.x - sp.s / 2, z.y - sp.s / 2 + bob, sp.s, sp.s);
      if ((z.t === 'brute' || z.t === 'boss' || z.t === 'armored') && z.hp < z.max) { const w = z.r * 2; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(z.x - w / 2, z.y - z.r - 9, w, 4); g.fillStyle = z.t === 'boss' ? '#ff3b30' : '#ff8a3a'; g.fillRect(z.x - w / 2, z.y - z.r - 9, w * cl(z.hp / z.max, 0, 1), 4); }
    }
    if (B.freezeT > 0) { g.fillStyle = `rgba(160,220,255,${.12 * Math.min(1, B.freezeT)})`; g.fillRect(0, TOP, W, GH * CELL); }
  }

  /* ---------- soldiers ---------- */
  function drawGun(g, kind, s) {
    g.fillStyle = '#23262d';
    if (kind === 'knife') { g.fillStyle = '#cfd6df'; g.beginPath(); g.moveTo(10 * s, -2 * s); g.lineTo(26 * s, 0); g.lineTo(10 * s, 3 * s); g.fill(); g.fillStyle = '#5a3a22'; g.fillRect(4 * s, -2.5 * s, 7 * s, 5 * s); }
    else if (kind === 'rifle') { g.fillRect(4 * s, -3 * s, 22 * s, 5 * s); g.fillRect(8 * s, 1 * s, 4 * s, 5 * s); g.fillStyle = '#5a3a22'; g.fillRect(-2 * s, -3 * s, 8 * s, 5 * s); }
    else if (kind === 'shotgun') { g.fillRect(4 * s, -3.5 * s, 20 * s, 7 * s); g.fillStyle = '#7a4a28'; g.fillRect(10 * s, -4 * s, 7 * s, 8 * s); }
    else if (kind === 'flamer') { g.fillRect(4 * s, -3 * s, 18 * s, 6 * s); g.fillStyle = '#d8452e'; g.beginPath(); g.arc(-6 * s, 0, 6 * s, 0, TAU); g.fill(); g.fillStyle = '#ffb03a'; g.fillRect(20 * s, -2 * s, 4 * s, 4 * s); }
    else if (kind === 'sniper') { g.fillRect(2 * s, -2.5 * s, 32 * s, 4 * s); g.fillRect(10 * s, -6 * s, 8 * s, 3 * s); g.fillStyle = '#5f7a3a'; g.fillRect(-2 * s, -3 * s, 9 * s, 6 * s); }
    else if (kind === 'launcher') { g.fillRect(2 * s, -5 * s, 22 * s, 10 * s); g.fillStyle = '#8a6ad8'; g.fillRect(16 * s, -6 * s, 4 * s, 12 * s); }
    else if (kind === 'tesla') { g.fillRect(4 * s, -3 * s, 16 * s, 6 * s); g.fillStyle = '#7af0ff'; g.beginPath(); g.arc(22 * s, 0, 4.5 * s, 0, TAU); g.fill(); g.strokeStyle = '#2ec4d6'; g.lineWidth = 1.5 * s; g.strokeRect(8 * s, -4 * s, 8 * s, 8 * s); }
    else if (kind === 'minigun') { for (const o of [-3, 0, 3]) g.fillRect(6 * s, (o - 1.2) * s, 22 * s, 2.4 * s); g.fillStyle = '#3a3f4a'; g.fillRect(2 * s, -6 * s, 10 * s, 12 * s); }
  }
  function drawSoldier(g, d, x, y, ang, o = {}) {
    const s = o.s || 1;
    g.save(); g.translate(x, y);
    if (d.tank) {
      g.rotate(o.hull ?? Math.PI); g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, -24 * s, -18 * s, 50 * s, 40 * s, 6 * s); g.fill();
      g.fillStyle = '#3a3f2a'; rr(g, -24 * s, -21 * s, 48 * s, 9 * s, 4 * s); g.fill(); rr(g, -24 * s, 12 * s, 48 * s, 9 * s, 4 * s); g.fill();
      g.fillStyle = '#6a6c4a'; for (let i = 0; i < 6; i++) { g.fillRect((-20 + i * 8) * s, -20 * s, 3 * s, 7 * s); g.fillRect((-20 + i * 8) * s, 13 * s, 3 * s, 7 * s); }
      g.fillStyle = o.flash ? '#fff' : d.body; rr(g, -20 * s, -13 * s, 40 * s, 26 * s, 5 * s); g.fill(); g.strokeStyle = '#7d6f3e'; g.lineWidth = 2 * s; g.stroke();
      g.rotate(ang - (o.hull ?? Math.PI));
      g.fillStyle = '#4a4630'; g.fillRect((6 - (o.recoil || 0) * 5) * s, -3.5 * s, 28 * s, 7 * s);
      g.fillStyle = o.flash ? '#fff' : '#dcca8c'; g.beginPath(); g.arc(0, 0, 11 * s, 0, TAU); g.fill(); g.strokeStyle = '#7d6f3e'; g.stroke();
      g.fillStyle = '#4a4630'; g.beginPath(); g.arc(-3 * s, -3 * s, 3 * s, 0, TAU); g.fill();
      g.restore(); return;
    }
    g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(2 * s, 4 * s, 15 * s, 13 * s, 0, 0, TAU); g.fill();
    g.rotate(ang);
    const rec = (o.recoil || 0) * 3 * s, sw = o.swing ? Math.sin(o.swing * Math.PI) * .9 : 0;
    g.save(); g.translate(-rec, 0); if (d.gun === 'knife') g.rotate(-sw); drawGun(g, d.gun, s);
    if (o.muzzle && d.gun !== 'knife' && d.gun !== 'flamer') { g.fillStyle = '#ffe680'; g.beginPath(); g.moveTo((d.gun === 'sniper' ? 34 : 26) * s, 0); g.lineTo((d.gun === 'sniper' ? 44 : 36) * s, -5 * s); g.lineTo((d.gun === 'sniper' ? 48 : 40) * s, 0); g.lineTo((d.gun === 'sniper' ? 44 : 36) * s, 5 * s); g.fill(); }
    g.restore();
    // shoulders and arms, then the bald head
    g.fillStyle = '#20242c'; g.beginPath(); g.arc(0, 0, 13.5 * s, 0, TAU); g.fill();
    g.fillStyle = o.flash ? '#ffffff' : d.body; g.beginPath(); g.ellipse(0, 0, 11 * s, 12.5 * s, 0, 0, TAU); g.fill();
    g.fillStyle = '#f2c9a0'; g.beginPath(); g.arc(9 * s, -5 * s, 3.2 * s, 0, TAU); g.arc(10 * s, 5 * s, 3.2 * s, 0, TAU); g.fill();
    g.fillStyle = '#20242c'; g.beginPath(); g.arc(0, 0, 8.6 * s, 0, TAU); g.fill();
    g.fillStyle = o.flash ? '#fff' : '#f2c9a0'; g.beginPath(); g.arc(0, 0, 7.4 * s, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(-2 * s, -2.5 * s, 3 * s, 0, TAU); g.fill();
    g.fillStyle = '#20242c'; g.fillRect(3 * s, -3.4 * s, 2.2 * s, 2.4 * s); g.fillRect(3 * s, 1.2 * s, 2.2 * s, 2.4 * s);
    g.restore();
  }
  function drawUnits(g) {
    for (const u of B.units) {
      if (B.selU === u) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.setLineDash([8, 6]); g.lineWidth = 2; g.beginPath(); g.arc(u.x, u.y, u.d.range, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,.07)'; g.fill(); }
      drawSoldier(g, u.d, u.x, u.y, u.ang, { flash: u.flash > 0, recoil: u.recoil, swing: u.swing, muzzle: u.recoil > .7 });
      if (u.lv > 1) for (let i = 0; i < u.lv - 1; i++) { g.fillStyle = '#ffd23f'; g.strokeStyle = '#7a5a10'; g.lineWidth = 1.5; const x = u.x - (u.lv - 2) * 5 + i * 10, y = u.y + u.r + 6; g.beginPath(); g.moveTo(x - 4, y - 2); g.lineTo(x, y + 2); g.lineTo(x + 4, y - 2); g.lineTo(x + 4, y + 1); g.lineTo(x, y + 5); g.lineTo(x - 4, y + 1); g.closePath(); g.fill(); g.stroke(); }
      if (u.hp < u.max) { const w = 30; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(u.x - w / 2, u.y - u.r - 10, w, 5); g.fillStyle = u.hp / u.max > .5 ? '#5fd35a' : u.hp / u.max > .25 ? '#ffc23a' : '#ff4a3a'; g.fillRect(u.x - w / 2, u.y - u.r - 10, w * cl(u.hp / u.max, 0, 1), 5); }
    }
    for (const b of B.bars) {
      const [x, y] = cellC(b.cx, b.cy), k = b.hp / b.max;
      g.fillStyle = '#6b4526'; rr(g, x - 19, y - 19, 38, 38, 5); g.fill();
      g.fillStyle = k > .5 ? '#b07a45' : k > .25 ? '#9a6a3c' : '#80562f'; for (let i = 0; i < 3; i++) { rr(g, x - 17, y - 16 + i * 11, 34, 9, 3); g.fill(); }
      g.strokeStyle = '#5a3a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 15, y - 15); g.lineTo(x + 15, y + 15); g.moveTo(x + 15, y - 15); g.lineTo(x - 15, y + 15); g.stroke();
      g.fillStyle = '#8a8f99'; for (const [a, c] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) { g.beginPath(); g.arc(x + a, y + c, 2, 0, TAU); g.fill(); }
      if (k < 1) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x - 16, y - 26, 32, 4); g.fillStyle = '#ffb03a'; g.fillRect(x - 16, y - 26, 32 * k, 4); }
    }
  }

  /* ---------- effects ---------- */
  function drawFx(g) {
    for (const d of B.decals) { g.globalAlpha = Math.max(0, 1 - d.t / 1.4) * .85; g.fillStyle = d.col; g.beginPath(); g.ellipse(d.x, d.y, d.r * 1.1, d.r * .8, d.rot, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    for (const f of B.fx) {
      const k = f.t / f.T;
      if (f.k === 'boom') {
        g.globalAlpha = 1 - k; g.fillStyle = f.col; g.beginPath(); g.arc(f.x, f.y, f.r * (.4 + .7 * Math.min(1, k * 2)), 0, TAU); g.fill();
        g.fillStyle = '#fff5c8'; g.globalAlpha = Math.max(0, 1 - k * 3); g.beginPath(); g.arc(f.x, f.y, f.r * .5, 0, TAU); g.fill();
        g.globalAlpha = (1 - k) * .5; g.fillStyle = '#4a4440'; g.beginPath(); g.arc(f.x + 8, f.y - 6 - k * 20, f.r * .45 * (1 + k), 0, TAU); g.fill(); g.globalAlpha = 1;
      } else if (f.k === 'fire') { g.globalAlpha = 1 - k; g.fillStyle = k < .3 ? '#fff1a0' : k < .6 ? '#ffa62a' : '#e0452a'; g.beginPath(); g.arc(f.x, f.y, 4 + k * 10, 0, TAU); g.fill(); g.globalAlpha = 1; }
      else if (f.k === 'zap') { g.strokeStyle = '#bff8ff'; g.lineWidth = 3 * (1 - k) + 1; g.shadowColor = '#2ec4d6'; g.shadowBlur = 10; g.beginPath(); f.pts.forEach(([x, y], i) => { const jx = i && i < f.pts.length - 1 ? (R() - .5) * 8 : 0; i ? g.lineTo(x + jx, y + jx) : g.moveTo(x, y); }); g.stroke(); g.shadowBlur = 0; }
      else if (f.k === 'slash') { g.strokeStyle = `rgba(255,255,255,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 34, f.a - .9, f.a + .9); g.stroke(); }
      else if (f.k === 'goo') { g.globalAlpha = 1 - k; g.fillStyle = '#b6e85a'; g.beginPath(); g.arc(f.x, f.y, 10 + k * 10, 0, TAU); g.fill(); g.globalAlpha = 1; }
      else if (f.k === 'lvl') { g.globalAlpha = 1 - k; g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, 16 + k * 30, 0, TAU); g.stroke(); txt(g, 'LEVEL UP', f.x, f.y - 30 - k * 20, HF(18), '#ffd23f', 'center', 4); g.globalAlpha = 1; }
      else if (f.k === 'down') { g.globalAlpha = 1 - k; drawSoldier(g, f.d, f.x, f.y, Math.PI / 2 + k, { s: 1 - k * .3 }); g.globalAlpha = 1; }
      else if (f.k === 'jet') { const x = f.x + 500 - k * 1100, y = f.y - 200 + k * 100; g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(x - 30, y); g.lineTo(x + 30, y - 10); g.lineTo(x + 30, y + 10); g.fill(); g.fillStyle = '#5a6270'; g.beginPath(); g.moveTo(x - 40, y - 60); g.lineTo(x + 20, y - 80); g.lineTo(x + 20, y - 40); g.fill(); }
    }
    for (const s of B.shells) {
      const k = s.t / s.T, x = lp(s.x0, s.x1, k), y = lp(s.y0, s.y1, k) - (s.tank ? 0 : Math.sin(k * Math.PI) * (s.air ? 0 : 60));
      if (s.air) { const ay = lp(s.y0, s.y1, k); g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(s.x1, s.y1, 14 * k, 0, TAU); g.fill(); g.fillStyle = '#3a3f4a'; g.beginPath(); g.ellipse(x, ay, 8, 4, Math.atan2(s.y1 - s.y0, s.x1 - s.x0), 0, TAU); g.fill(); continue; }
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.arc(lp(s.x0, s.x1, k), lp(s.y0, s.y1, k), 4, 0, TAU); g.fill();
      g.fillStyle = s.tank ? '#ffcf5a' : s.gren ? '#3e5a2e' : '#7a5ad8'; g.beginPath(); g.arc(x, y, s.tank ? 4 : 6, 0, TAU); g.fill();
    }
    for (const s of B.spits) { const k = s.t / s.T; if (!B.units.includes(s.u)) continue; const x = lp(s.x0, s.u.x, k), y = lp(s.y0, s.u.y, k) - Math.sin(k * Math.PI) * 30; g.fillStyle = '#a6e04a'; g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    g.lineCap = 'round';
    for (const t of B.tr) { g.globalAlpha = 1 - t.t / .07; g.strokeStyle = t.col; g.lineWidth = t.w; g.beginPath(); g.moveTo(t.x0, t.y0); g.lineTo(t.x1, t.y1); g.stroke(); }
    g.globalAlpha = 1;
    // cash popping off kills
    for (const p of B.pops) { g.globalAlpha = p.t > .5 ? 1 - (p.t - .5) / .3 : 1; const s = p.big ? 20 : 15; coinIcon(g, p.x - (p.s.length * s * .28) - 2, p.y, s * .42); txt(g, p.s, p.x + 4, p.y, HF(s), '#fff6d0', 'center', 4); }
    g.globalAlpha = 1;
    if (B.crate) {
      const c = B.crate, fall = Math.min(1, c.t / .8), y = c.y - (1 - fall) * 120, pulse = 1 + Math.sin(B.t * 8) * .06;
      if (fall < 1) { g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(c.x - 14, y - 10); g.lineTo(c.x - 22, y - 40); g.moveTo(c.x + 14, y - 10); g.lineTo(c.x + 22, y - 40); g.stroke(); g.fillStyle = '#ff6a3a'; g.beginPath(); g.arc(c.x, y - 40, 26, Math.PI, 0); g.fill(); }
      else { g.globalAlpha = .35 + .2 * Math.sin(B.t * 6); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(c.x, y, 30 * pulse, 0, TAU); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = '#7a5a2e'; rr(g, c.x - 16 * pulse, y - 14 * pulse, 32 * pulse, 28 * pulse, 4); g.fill(); g.fillStyle = '#b7894a'; rr(g, c.x - 13 * pulse, y - 11 * pulse, 26 * pulse, 22 * pulse, 3); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(c.x - 2.5, y - 9, 5, 18); g.fillRect(c.x - 9, y - 2.5, 18, 5);
      if (c.t > 10) { g.globalAlpha = .5 + .5 * Math.sin(B.t * 20); txt(g, '!', c.x + 22, y - 18, HF(20), '#ff4a3a', 'center', 4); g.globalAlpha = 1; }
    }
  }
