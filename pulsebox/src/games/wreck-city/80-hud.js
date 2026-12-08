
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
  // gun art: each gun is drawn from coloured parts, back to front. r = rounded box [x, y, w, h, colour, radius],
  // c = circle [x, y, r, colour], p = polygon [points, colour], l = line [x0, y0, x1, y1, colour, width], o = outline box.
  // Colour codes: M dark metal, m bright steel, B black, W wood, G gold, O olive, R red; anything else is a hex colour.
  const GMAT = { M: '#3f4552', m: '#a3acbb', B: '#25282f', W: '#8f5c2c', G: '#e8b923', O: '#5b6b3e', R: '#c9372c' };
  const GART = {
    pistol: [['r', -10, -1, 7, 12, 'B', 2], ['o', -4, 1, 6, 5], ['r', -12, -7, 25, 7, 'm', 1.5], ['l', 2, -6, 2, -1.5, '#6c7585', 1], ['l', 5, -6, 5, -1.5, '#6c7585', 1], ['r', 10, -9, 2, 2, 'B', .5]],
    smg: [['r', -23, -5, 9, 4, 'M', 1], ['r', -13, 1, 6, 10, 'B', 1.5], ['r', -3, 1, 6, 13, 'B', 1], ['r', -15, -7, 28, 9, 'M', 2], ['r', 12, -5, 7, 3, 'B', .5], ['r', -9, -10, 4, 3, 'B', .5]],
    shotgun: [['p', [-27, -2, -12, -5, -12, 3, -26, 8], 'W'], ['r', -12, -6, 13, 9, 'M', 1.5], ['o', -9, 2, 6, 5], ['r', 0, -6, 25, 4, 'm', 1], ['r', 3, -2, 14, 5, 'W', 1.5], ['l', 6, -1, 6, 2.5, '#5e3a18', 1], ['l', 10, -1, 10, 2.5, '#5e3a18', 1]],
    rifle: [['p', [-27, -4, -14, -5, -14, 3, -27, 7], 'B'], ['p', [-2, 3, 4, 3, 7, 14, 1, 15], 'B'], ['r', -12, 2, 5, 9, 'B', 1.5], ['r', -14, -6, 24, 9, 'O', 1.5], ['r', 9, -6, 11, 8, 'O', 1.5], ['r', 19, -4, 9, 3, 'B', .5], ['r', -7, -10, 12, 3, 'B', 1]],
    grenade: [['c', 0, 3, 10, 'O'], ['l', -9, 3, 9, 3, '#3d4a28', 1.4], ['l', 0, -6, 0, 12, '#3d4a28', 1.4], ['r', -4, -11, 8, 6, 'm', 1], ['p', [3, -10, 10, -7, 9, 5, 6, 5], 'm'], ['c', -7, -12, 3, 'none']],
    flamer: [['r', -6, 2, 5, 10, 'B', 1.5], ['c', -13, 6, 7, 'R'], ['l', -19, 3, -7, 3, '#ff8a7a', 1], ['r', -19, -6, 33, 9, 'M', 2], ['r', 13, -5, 9, 7, 'B', 1], ['c', 24, -1.5, 2.6, '#ff8a3d'], ['r', -10, -9, 12, 3, 'B', 1]],
    rocket: [['r', -6, 4, 6, 9, 'B', 1], ['r', -25, -6, 45, 11, 'O', 4], ['r', -21, -7, 3, 13, 'B', .5], ['r', 11, -7, 3, 13, 'B', .5], ['p', [20, -8, 32, -.5, 20, 7], 'R'], ['r', -4, -11, 9, 4, 'B', 1]],
    minigun: [['r', -25, 4, 11, 9, 'O', 1], ['r', -21, -9, 27, 17, 'M', 3], ['r', -15, -13, 14, 4, 'B', 1.5], ['r', 5, -8, 23, 3, 'm', 1], ['r', 5, -3, 23, 3, 'm', 1], ['r', 5, 2, 23, 3, 'm', 1], ['r', 17, -9, 3, 15, 'B', .5]],
    revolver: [['p', [-13, 0, -5, 0, -6, 13, -15, 12], 'W'], ['r', -11, -7, 15, 9, 'm', 1.5], ['c', -3, -1, 6, 'M'], ['c', -3, -1, 2, 'B'], ['r', 3, -7, 19, 5, 'm', 1], ['r', -14, -10, 4, 4, 'B', 1], ['o', -6, 2, 6, 5]],
    autoshot: [['r', -25, -5, 11, 7, 'B', 1.5], ['r', -12, 2, 5, 9, 'B', 1.5], ['c', 0, 8, 6.5, 'B'], ['c', 0, 8, 2.4, 'M'], ['r', -14, -7, 23, 10, 'M', 2], ['r', 7, -2, 14, 4, 'M', 1], ['r', 8, -6, 15, 3, 'B', .5]],
    goldsmg: [['r', -1, -6, 4, 8, '#b8901a', .5], ['r', -10, -12, 25, 7, 'G', 2], ['r', -7, 3, 4, 10, '#b8901a', .5], ['r', -13, 3, 5, 8, 'B', 1.5], ['r', -16, -3, 25, 7, 'G', 2], ['r', 8, -2, 5, 3, 'B', .5]],
    sniper: [['p', [-31, -3, -16, -4, -16, 4, -28, 8], '#4a5a40'], ['r', -6, 3, 5, 7, 'B', .5], ['r', -14, 3, 5, 8, 'B', 1.5], ['r', -16, -4, 19, 7, '#3b4a3a', 1.5], ['r', 2, -3, 29, 3, 'B', .5], ['l', 18, 0, 14, 9, '#25282f', 1.4], ['l', 18, 0, 22, 9, '#25282f', 1.4], ['r', -11, -11, 21, 5, 'B', 2.5], ['c', 10, -8.5, 2.2, '#5ff4ff']],
    launcher: [['r', -25, -4, 15, 6, 'B', 1.5], ['r', -8, 5, 6, 9, 'B', 1.5], ['r', 5, -6, 19, 10, 'B', 2], ['r', -11, -9, 17, 17, '#5b6b3e', 3], ['c', -6, -3, 2.4, 'B'], ['c', 1, -3, 2.4, 'B'], ['c', -6, 3, 2.4, 'B'], ['c', 1, 3, 2.4, 'B']],
    laser: [['r', -7, 3, 6, 10, '#8a93a3', 1.5], ['r', -25, -7, 39, 11, '#e8f6ff', 4], ['r', -21, -3, 31, 2, '#5ff4ff', 1], ['r', 13, -4, 14, 5, 'm', 1], ['c', 28, -1.5, 3, '#5ff4ff'], ['r', -13, -11, 17, 4, '#8a93a3', 1]],
    gibray: [['r', -8, 4, 6, 10, 'B', 1.5], ['r', -21, -6, 33, 11, '#5a2a6a', 3], ['l', -16, -6, -16, 5, '#e066ff', 1.2], ['l', -11, -6, -11, 5, '#e066ff', 1.2], ['r', 20, -7, 9, 2.4, 'm', 1], ['r', 20, 3, 9, 2.4, 'm', 1], ['c', 14, -1, 9, '#e066ff'], ['c', 14, -1, 4, '#ffd6ff']],
    dualpist: [['r', -5, 0, 6, 9, 'B', 1.5], ['r', -8, -7, 22, 6, '#8a93a3', 1.5], ['r', -12, 6, 6, 10, 'B', 1.5], ['r', -15, -1, 22, 6, 'm', 1.5], ['l', -2, 0, -2, 4, '#6c7585', 1]],
    nailgun: [['r', -16, 3, 7, 8, 'm', .5], ['r', -7, 3, 7, 11, 'B', 2], ['r', -9, 13, 12, 4, '#3a6fa8', 1], ['r', -15, -9, 27, 13, '#e0a020', 3], ['l', -11, -5, 6, -5, '#a86f10', 1.2], ['r', 11, -5, 10, 5, 'B', 1]],
    dbarrel: [['p', [-29, -2, -12, -5, -12, 4, -27, 9], 'W'], ['o', -10, 2, 6, 5], ['r', -12, -7, 36, 4, 'm', 1], ['r', -12, -3, 36, 4, 'M', 1], ['r', -3, 1, 13, 4, 'W', 1.5], ['c', 24, -5, 1.4, 'B'], ['c', 24, -1, 1.4, 'B']],
    crossbow: [['r', -9, 2, 5, 9, 'W', 1.5], ['r', -23, -3, 36, 6, 'W', 2], ['l', 11, -14, -4, 0, '#e8e2c8', 1], ['l', 11, 14, -4, 0, '#e8e2c8', 1], ['p', [9, -16, 13, -16, 16, 0, 13, 16, 9, 16, 12, 0], 'B'], ['r', -6, -1.3, 30, 2.6, '#c8a06a', 1], ['p', [23, -3.4, 30, 0, 23, 3.4], 'm']],
    lmg: [['p', [-29, -4, -16, -5, -16, 4, -29, 7], '#3d4232'], ['r', -9, 4, 12, 9, 'O', 1], ['r', -13, 3, 5, 9, 'B', 1.5], ['r', -16, -7, 25, 11, '#3d4232', 2], ['r', 8, -6, 15, 7, 'M', 1], ['c', 12, -2.5, 1.2, 'B'], ['c', 16, -2.5, 1.2, 'B'], ['c', 20, -2.5, 1.2, 'B'], ['r', 22, -4, 9, 3, 'B', .5], ['l', 22, 0, 19, 10, '#25282f', 1.4], ['l', 22, 0, 26, 10, '#25282f', 1.4], ['r', -10, -11, 12, 3, 'B', 1]],
    dragon: [['p', [-27, -2, -12, -5, -12, 3, -26, 8], 'W'], ['r', -12, -6, 13, 9, '#b0402a', 1.5], ['o', -9, 2, 6, 5], ['r', 0, -6, 25, 4, 'm', 1], ['r', 3, -2, 14, 5, 'W', 1.5], ['p', [25, -8, 34, -4, 26, -2, 31, 1, 25, 0], '#ff8a3d'], ['c', -6, -2, 1.8, '#ffd23f']],
    drum: [['r', -25, -4, 11, 6, 'W', 1.5], ['r', -14, 2, 5, 9, 'W', 1.5], ['r', -15, -7, 27, 9, 'M', 2], ['r', 11, -5, 11, 4, 'B', .5], ['l', 14, -5, 14, -1, '#5a6170', 1], ['l', 17, -5, 17, -1, '#5a6170', 1], ['c', 2, 7, 8, '#6b4b2a'], ['c', 2, 7, 3, 'M']],
    tesla: [['r', -7, 4, 6, 10, 'B', 1.5], ['r', -15, -12, 3, 7, 'm', .5], ['r', -7, -12, 3, 7, 'm', .5], ['c', -13.5, -12, 2.2, '#8fe3ff'], ['c', -5.5, -12, 2.2, '#8fe3ff'], ['r', -21, -6, 28, 11, '#3a6fa8', 3], ['r', 19, -5, 10, 2.2, 'm', 1], ['r', 19, 2, 10, 2.2, 'm', 1], ['c', 13, -1, 7, '#8fe3ff'], ['c', 13, -1, 3, '#ffffff']],
    boomrifle: [['p', [-28, -4, -16, -5, -16, 4, -27, 8], '#7a3a2a'], ['r', -5, 3, 6, 9, 'B', .5], ['r', -13, 2, 5, 9, 'B', 1.5], ['r', -16, -6, 31, 9, '#7a3a2a', 2], ['r', 14, -4, 9, 4, 'B', .5], ['r', 21, -6, 7, 8, '#ffb347', 1], ['r', -9, -10, 12, 4, 'B', 1.5], ['c', 3, -8, 1.6, '#ffb347']],
    flak: [['c', -13, 8, 6, 'B'], ['r', -8, 5, 6, 9, 'B', 1.5], ['r', -23, -8, 31, 14, '#55603a', 3], ['l', -18, -8, -18, 6, '#3d4528', 1.4], ['r', 8, -10, 18, 18, 'M', 3], ['c', 22, -1, 5, 'B'], ['c', 22, -1, 2, '#ffd23f']],
    cluster: [['r', -6, 5, 6, 9, 'B', 1], ['r', -25, -7, 41, 13, '#6a2f3a', 4], ['r', -20, -8, 3, 15, 'B', .5], ['c', 19, -4, 3.6, 'R'], ['c', 19, 3, 3.6, 'R'], ['c', 25, -.5, 3.6, 'R'], ['r', -4, -11, 9, 4, 'B', 1]],
    railgun: [['p', [-33, -3, -16, -5, -16, 5, -31, 8], 'B'], ['r', -5, 5, 5, 8, 'B', 1.5], ['r', -16, -5, 45, 8, 'm', 1], ['r', -12, -2.2, 40, 2.4, '#7dff6a', 1], ['r', -14, -9, 39, 3, '#2e3a44', 1], ['r', -14, 3, 39, 3, '#2e3a44', 1], ['c', 30, -1, 2.2, '#7dff6a']],
    plasma: [['r', -7, 4, 6, 10, 'B', 1.5], ['r', -19, -11, 15, 4, 'B', 1], ['r', -23, -7, 37, 12, '#5a2a6a', 4], ['l', -15, -7, -15, 5, '#ff4dd2', 1.2], ['l', -10, -7, -10, 5, '#ff4dd2', 1.2], ['l', -5, -7, -5, 5, '#ff4dd2', 1.2], ['c', 18, -1, 6, '#ff4dd2'], ['c', 18, -1, 2.4, '#ffe0f6']],
    nuke: [['r', -6, 6, 6, 9, 'B', 1], ['r', -25, -8, 36, 15, '#d8c23a', 4], ['l', -21, -8, -25, 0, '#25282f', 2], ['l', -15, -8, -21, 7, '#25282f', 2], ['l', 4, -8, -2, 7, '#25282f', 2], ['p', [10, -9, 22, -6, 32, 0, 22, 6, 10, 8], '#e8e2c8'], ['c', -7, -.5, 4.6, 'B'], ['c', -7, -.5, 1.6, '#d8c23a']],
    blackhole: [['r', -8, 4, 6, 10, 'B', 1.5], ['r', -21, -6, 29, 11, '#1c1030', 3], ['c', -15, -1, 1.6, '#b13cff'], ['c', -10, -1, 1.6, '#b13cff'], ['c', 16, -1, 11, '#b13cff'], ['c', 16, -1, 8, '#14081f'], ['c', 13, -4, 1.4, '#e9d4ff']],
  };
  function gunIcon(g, id, x, y, s, col) {
    const parts = GART[id]; if (!parts) return;
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    const C = k => GMAT[k] || k, OL = '#14161c', lw = 1.5;
    for (const q of parts) {
      const t = q[0];
      if (t === 'r') { const [, a, b, w, h, c, r] = q; rrect(g, a, b, w, h, Math.min(r || 0, w / 2, h / 2)); g.fillStyle = C(c); g.fill(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke();
        g.fillStyle = 'rgba(255,255,255,.28)'; rrect(g, a + .8, b + .8, Math.max(0, w - 1.6), Math.max(.6, Math.min(2, h * .28)), Math.min(1, r || 0)); g.fill(); }
      else if (t === 'c') { const [, a, b, r, c] = q; g.beginPath(); g.arc(a, b, r, 0, TAU); if (c !== 'none') { g.fillStyle = C(c); g.fill(); } g.lineWidth = lw; g.strokeStyle = OL; g.stroke();
        if (c !== 'none' && r > 2.5) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.1; g.beginPath(); g.arc(a, b, r * .62, Math.PI * 1.1, Math.PI * 1.55); g.stroke(); } }
      else if (t === 'p') { const pts = q[1]; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = C(q[2]); g.fill(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); }
      else if (t === 'l') { if (!q[6]) continue; g.strokeStyle = C(q[5]); g.lineWidth = q[6]; g.beginPath(); g.moveTo(q[1], q[2]); g.lineTo(q[3], q[4]); g.stroke(); }
      else if (t === 'o') { rrect(g, q[1], q[2], q[3], q[4], 2); g.lineWidth = 1.4; g.strokeStyle = OL; g.stroke(); }
    }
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


