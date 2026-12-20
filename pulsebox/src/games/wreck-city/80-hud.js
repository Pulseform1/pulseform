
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
    // the aim lock: four corner brackets snap in around whoever the shots will hit (gold for a boss), with their health under it.
    // It fades once you stop shooting at them
    const lk = GS.lock, fade = GS.touch ? 1 - Math.max(0, (K.t - (GS.lockUse || 0) - .5) / .4) : 1;
    if (lk && !lk.dead && !GS.pl.dead && fade > 0) { const bg = bigOf(lk), sp = toScreen(lk.x, lk.y, 24 * bg); if (sp) {
      const age = K.t - (GS.lockAt || 0), cl = Math.min(1, age / .16), e = 1 - (1 - cl) * (1 - cl), col = lk.boss ? '#ffc23d' : '#ff4040';
      const r = (17 + 7 * Math.min(bg, 2.2)) * (1 + (1 - e) * 1.3) + Math.sin(K.t * 7) * 1.2, L = r * .5, sp0 = K.t * .9 + (1 - e) * 1.6;
      g.save(); g.globalAlpha = fade * (.35 + .65 * e); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [lw, c] of [[7, 'rgba(10,12,16,.85)'], [3.2, col]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath();
        for (let k = 0; k < 4; k++) { const a = sp0 + k * Math.PI / 2 + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), cx = sp[0] + ca * r, cy = sp[1] + sa * r;
          // an L at each corner: two arms running back along the square's sides
          const t1 = a + Math.PI * .75, t2 = a - Math.PI * .75; g.moveTo(cx + Math.cos(t1) * L, cy + Math.sin(t1) * L); g.lineTo(cx, cy); g.lineTo(cx + Math.cos(t2) * L, cy + Math.sin(t2) * L); }
        g.stroke(); }
      if (e >= 1) { g.fillStyle = 'rgba(10,12,16,.85)'; g.beginPath(); g.arc(sp[0], sp[1], 4, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(sp[0], sp[1], 2.2, 0, TAU); g.fill(); }
      if (lk.max && (lk.hp < lk.max || lk.boss)) { const w = lk.boss ? 54 : 34, y = sp[1] + r + 9, f = Math.max(0, lk.hp / lk.max);
        g.fillStyle = 'rgba(10,12,16,.85)'; g.fillRect(sp[0] - w / 2 - 2, y - 2, w + 4, 8); g.fillStyle = '#3a1416'; g.fillRect(sp[0] - w / 2, y, w, 4); g.fillStyle = col; g.fillRect(sp[0] - w / 2, y, w * f, 4); }
      g.restore(); } }
    // the dead police noticing you: a yellow ? fills in while they look, a red ! for a moment once they've spotted you
    if (!GS.pl.dead) for (const p of GS.peds) {
      if (p.dead || !(p.spot > .05) || !KINDS[p.kind].law) continue;
      const alert = p.spot >= .6; if (alert && !(K.t - (p.spotT || -9) < 1.4)) continue;
      const s = toScreen(p.x, p.y, 62 * bigOf(p)); if (!s) continue;
      g.globalAlpha = alert ? 1 : .35 + Math.min(1, p.spot / .6) * .65;
      txt(g, alert ? '!' : '?', s[0], s[1] - (alert ? Math.max(0, 1 - (K.t - p.spotT) * 6) * 10 : 0), HF(alert ? 30 : 24), alert ? '#ff4d4d' : '#ffd23f', 'center', 5); g.globalAlpha = 1;
    }
    for (const p of GS.pops) {
      if (p.y0 === undefined) p.y0 = p.y;
      const s = toScreen(p.x, p.y0, 52 + p.t * 70); if (!s) continue;
      g.globalAlpha = Math.min(1, (1.2 - p.t) * 3); txt(g, p.s, s[0], s[1], HF(p.big ? 25 : 19), p.c, 'center', 5); g.globalAlpha = 1;
    }
  }


  /* ---------- the minimap ---------- */
  let mini = null;
  function miniMap() {
    if (mini) return mini; const lo = document.createElement('canvas'); lo.width = MW; lo.height = MH; const g = lo.getContext('2d'), img = g.createImageData(MW, MH);
    const C = { [WATER]: TH.mini.water, [ROAD]: [70, 74, 84], [WALK]: TH.mini.walk, [GRASS]: TH.mini.grass, [BLD]: [200, 196, 186], [PLAZA]: [190, 170, 130], [LOT]: [100, 104, 112], [GAS]: [150, 150, 158] };
    for (let i = 0; i < MW * MH; i++) { const c = C[tiles[i]]; img.data[i * 4] = c[0]; img.data[i * 4 + 1] = c[1]; img.data[i * 4 + 2] = c[2]; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    // drawn up 4x once, so the radar on a sharp phone screen is crisp rather than a blur of big pixels
    mini = document.createElement('canvas'); mini.width = MW * 4; mini.height = MH * 4; const m = mini.getContext('2d'); m.imageSmoothingEnabled = false; m.drawImage(lo, 0, 0, MW * 4, MH * 4); return mini;
  }
  function drawRadar(g, cx, cy, r) {
    const me = GS.pl.car || GS.pl, sp = r / (r < 50 ? 19 : 24), s = sp / T, ds = Math.min(1, r / 62);   // about 19-24 tiles from the middle to the rim; blips shrink with a small radar
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = '#1b1e25'; g.fill(); g.clip();
    // turned so that straight ahead of the camera is up
    const rot = -Math.PI / 2 - (X ? X.cam.yaw : -Math.PI / 2), cs = Math.cos(rot), sn = Math.sin(rot);
    g.save(); g.translate(cx, cy); g.rotate(rot); const mm = miniMap(), mx = md(me.x, WPX) * s, my = md(me.y, WPY) * s; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const ox = i * MW * sp - mx, oy = j * MH * sp - my; if (ox < r * 1.5 && ox + MW * sp > -r * 1.5 && oy < r * 1.5 && oy + MH * sp > -r * 1.5) g.drawImage(mm, ox, oy, MW * sp, MH * sp); } g.restore();   // the map wraps: draw the copies round the edge too
    const dot = (x, y, c, rad = 4) => { rad *= ds; const ux = (x - me.x) * s, uy = (y - me.y) * s, dx = ux * cs - uy * sn, dy = ux * sn + uy * cs, d = hyp(dx, dy), k = d > r - 8 ? (r - 8) / d : 1; g.fillStyle = c; g.beginPath(); g.arc(cx + dx * k, cy + dy * k, rad, 0, TAU); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 1.5; g.stroke(); };
    for (const sh of city.shops) dot(sh.x, sh.y, SHOPS[sh.kind].col, 6);
    for (const p of GS.pickups) if (p.k === 'health' && (p.help || GS.pl.hp < GS.pl.max * .6)) { dot(p.x, p.y, '#ffffff', 6); const ux = (p.x - me.x) * s, uy = (p.y - me.y) * s, dx = ux * cs - uy * sn, dy = ux * sn + uy * cs, d = hyp(dx, dy), k = d > r - 8 ? (r - 8) / d : 1; g.fillStyle = '#e0453a'; g.fillRect(cx + dx * k - 1.5, cy + dy * k - 4, 3, 8); g.fillRect(cx + dx * k - 4, cy + dy * k - 1.5, 8, 3); }
    for (const sk of city.skulls) if (sk.done !== GS && !S.rampages[sk.rp.id]) dot(sk.x, sk.y, '#f3ead8', 4);
    const blink = Math.floor(K.t * 6) % 2;
    // the dead: in Zombie Town only the ones coming for you (dead cops blink red and blue); in Endless Waves all of them
    for (const c of GS.cars) if (c.ai === 'police') dot(c.x, c.y, blink ? '#ff3a3a' : '#3a8bff', 4.5);
    for (const p of GS.peds) if (!p.dead && !p.boss && (GS.mode === 'zombie' || p.aggro)) { if (KINDS[p.kind].law) dot(p.x, p.y, blink ? '#3a8bff' : '#ff3a3a', 3); else dot(p.x, p.y, p.kind === 'brute' ? '#ff7a2a' : '#7dff5a', p.kind === 'brute' ? 4 : 2.5); }
    for (const p of GS.peds) if (p.boss && !p.dead) dot(p.x, p.y, blink ? '#ff2020' : '#ffd23f', 7);
    metaRadar(dot, blink);
    g.restore();
    g.strokeStyle = '#14161c'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r + 1, 0, TAU); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r - 1, 0, TAU); g.stroke();
    g.save(); g.translate(cx, cy); g.rotate((GS.pl.car ? GS.pl.car.a : GS.pl.aim) + rot); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-6, -6); g.lineTo(-3, 0); g.lineTo(-6, 6); g.closePath(); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 2; g.stroke(); g.restore();
  }

  /* ---------- HUD ---------- */
  function star(g, x, y, r, fill) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 3; g.stroke(); }
  // gun art: realistic side views built from shaded parts (back to front), auto-fitted into the icon box.
  // r = rounded box [x, y, w, h, mat, radius]   p = polygon [[x, y, ...], mat]   c = circle [x, y, r, mat]
  // k = dark cut-out (ports, vents) [x, y, w, h]   g = n grooves [x0, y0, x1, y1, n]   l = line [x0, y0, x1, y1, col, width]
  // s = trigger guard / loop [x, y, w, h, r]   q = ring [x, y, r, col, width]
  // Materials: B polymer black, M gunmetal, K blued steel, S bright steel, W walnut, L light wood, T tan, O olive drab,
  // G gold, R red paint, C copper, Y tool yellow, N brass; '#hex' is matte paint, '*#hex' glows.
  const GMAT = { B: ['#2a2c31', 'p'], M: ['#4b5059', 'm'], K: ['#30353d', 'm'], S: ['#a9b0ba', 'm'], W: ['#7a4521', 'w'], L: ['#b07a42', 'w'], T: ['#a68a5e', 'p'],
    O: ['#5a6440', 'p'], G: ['#dcab2c', 'm'], R: ['#a8302a', 'p'], C: ['#b8703a', 'm'], Y: ['#e3b021', 'p'], N: ['#c9a04a', 'm'] };
  const pistolParts = (dx, dy, slide, frame) => [
    ['p', [-14 + dx, -1 + dy, -5 + dx, -1 + dy, -2 + dx, 13 + dy, -11 + dx, 14 + dy], frame], ['g', -11.5 + dx, 4 + dy, -5 + dx, 4 + dy, 0], ['l', -12 + dx, 6 + dy, -5 + dx, 6 + dy, 'rgba(0,0,0,.35)', .5], ['l', -11.5 + dx, 8.5 + dy, -4.5 + dx, 8.5 + dy, 'rgba(0,0,0,.35)', .5],
    ['r', -16 + dx, -3 + dy, 29 + 0, 4, frame, 1], ['s', -6 + dx, 0 + dy, 9, 5.5, 2.5], ['l', -2 + dx, 1 + dy, -1.2 + dx, 4.2 + dy, '#15171a', 1.2],
    ['r', -17 + dx, -9.5 + dy, 32, 7, slide, 1], ['k', -1 + dx, -8.6 + dy, 7, 2.6], ['g', -16 + dx, -8.5 + dy, -11 + dx, -3.5 + dy, 5],
    ['r', 12 + dx, -11 + dy, 2, 1.6, 'B', 0], ['r', -16 + dx, -11 + dy, 3.2, 1.6, 'B', 0], ['r', 15 + dx, -7.6 + dy, .8, 2.6, '#0c0d10', 0]];
  const uziParts = (dx, dy) => [
    ['p', [-3 + dx, 0 + dy, 3 + dx, 0 + dy, 4 + dx, 13 + dy, -2 + dx, 13 + dy], 'B'], ['r', -2.4 + dx, 12 + dy, 7, 2.4, 'G', .5], ['s', -9 + dx, 0 + dy, 6, 5, 2],
    ['r', -15 + dx, -7 + dy, 26, 7.5, 'G', 1], ['k', -5 + dx, -6 + dy, 7, 2.4], ['r', -12 + dx, -9 + dy, 3, 2, 'G', .5], ['r', 11 + dx, -5.8 + dy, 3, 4.6, 'G', .6],
    ['r', 14 + dx, -4.6 + dy, 6, 2.2, 'K', 0], ['r', 8 + dx, -9.4 + dy, 2, 2.4, 'K', 0], ['g', -14 + dx, -6 + dy, -10 + dx, -1.5 + dy, 4]];
  const pumpParts = (rec, flame) => [
    ['p', [-31, -3, -14, -5, -14, 2, -22, 3, -29, 8, -31, 8], 'W'], ['r', -32, -3.6, 2, 12.2, 'B', .6], ['s', -11, 1.5, 7, 4.5, 2], ['l', -8, 2, -7, 5, '#15171a', 1.1],
    ['r', -15, -6.5, 16, 8.5, rec, 1], ['k', -10, -5.4, 6, 2.6], ['l', -14, -2.5, 0, -2.5, 'rgba(255,255,255,.18)', .5],
    ['r', 0, -3.4, 24, 2.8, 'K', .8], ['r', 0, -6.5, 32, 3, 'S', .6], ['c', 31, -7.2, .8, 'S'],
    ['r', 4, -4.2, 14, 5.4, 'W', 2], ['g', 6, -3.4, 16, .6, 6], ...(flame ? [['r', 30, -7, 3.5, 4, 'K', .4]] : [])];
  const GART = {
    pistol: pistolParts(0, 0, 'K', 'B'),
    dualpist: [...pistolParts(5, -4, 'S', 'B'), ...pistolParts(-3, 3, 'K', 'B')],
    smg: [['l', -29, -4, -16, -4, 'S', 1.5], ['l', -29, 4, -16, 1, 'S', 1.5], ['r', -31, -6, 3, 12, 'B', 1],
      ['p', [-1, 1, 4, 1, 9, 14, 4, 15], 'M'], ['l', 1.5, 4, 5.5, 4, 'rgba(0,0,0,.35)', .6], ['l', 3, 9, 7, 9, 'rgba(0,0,0,.35)', .6], ['p', [-15, 1, -9, 1, -7, 12, -13, 12], 'B'], ['s', -10, 1, 7, 4.5, 2],
      ['r', -18, -7, 25, 8.5, 'M', 1], ['k', -5, -6, 6, 2.4], ['r', -14, -10, 4, 3, 'B', .6], ['r', 1, -9.4, 17, 2.4, 'M', 1],
      ['p', [7, -6.5, 18, -6, 18, 1, 7, 1.5], 'B'], ['g', 9, -5, 17, 0, 4], ['r', 18, -5, 9, 2.6, 'K', .5], ['r', 18, -9.5, 2, 4.5, 'B', 0], ['r', 27, -5.6, 2.6, 3.8, 'K', .4]],
    shotgun: pumpParts('K', false),
    dragon: [...pumpParts('R', true), ['c', -6, -2.2, 1.2, 'N'], ['p', [33.5, -8.5, 37, -10, 35.5, -6.5, 39, -5.5, 35.5, -4, 37, -1.5, 33.5, -3], '*#ff7a2a']],
    rifle: [['r', -22, -4.5, 8, 3, 'B', .6], ['p', [-31, -6, -21, -6, -20, 2, -24, 2, -31, 7], 'B'], ['g', -29, -4, -23, 1, 3],
      ['p', [-3, 3, 4, 3, 7, 15, 0, 16], 'M'], ['l', -1.5, 6, 4.8, 6, 'rgba(0,0,0,.35)', .6], ['l', -.5, 11, 6, 11, 'rgba(0,0,0,.35)', .6], ['p', [-15, 2, -9, 2, -7, 12.5, -12.5, 12.5], 'B'], ['s', -10, 2.5, 8, 4.5, 2],
      ['r', -16, -2, 20, 5, 'B', 1], ['r', -16, -7.5, 22, 6, 'M', .8], ['k', -8, -6, 6, 2.2], ['c', -1, -4.2, 1.1, 'M'],
      ['r', -15, -10, 20, 2.4, 'B', 0], ['g', -14, -10, 4, -8, 9], ['r', -14, -13, 3.5, 3, 'B', .4],
      ['r', 6, -8, 15, 7.5, 'O', 1.5], ['k', 8, -6.4, 3, 1.2], ['k', 12.5, -6.4, 3, 1.2], ['k', 17, -6.4, 3, 1.2], ['k', 8, -3.4, 3, 1.2], ['k', 12.5, -3.4, 3, 1.2], ['k', 17, -3.4, 3, 1.2],
      ['r', 21, -5, 8, 2.2, 'K', 0], ['p', [20, -5, 23, -5, 22, -12, 21, -12], 'B'], ['r', 28.5, -5.8, 3.6, 3.8, 'B', .4], ['k', 29.4, -5.2, 2, .8], ['k', 29.4, -3.6, 2, .8]],
    grenade: [['r', -4.5, -12.5, 8, 5, 'S', 1], ['c', -.5, 3, 10, 'O'], ['l', -9, -1, 8, -1, 'rgba(0,0,0,.35)', .9], ['l', -9.8, 4, 8.8, 4, 'rgba(0,0,0,.35)', .9], ['l', -7.9, 9, 6.9, 9, 'rgba(0,0,0,.35)', .9],
      ['l', -5, -5.3, -5, 11.3, 'rgba(0,0,0,.35)', .9], ['l', 0, -6.4, 0, 12.4, 'rgba(0,0,0,.35)', .9], ['l', 5, -4.7, 5, 10.7, 'rgba(0,0,0,.35)', .9], ['r', -3.5, -8.5, 6, 2.5, 'N', .6],
      ['p', [2, -12, 6, -12.5, 9.5, -8, 9, 7, 7, 8, 6.5, -6, 2, -8.5], 'S'], ['q', -8, -12, 3.4, '#b9c0ca', 1.1], ['l', -5, -11, -3.5, -10.5, '#b9c0ca', 1]],
    flamer: [['p', [-15, 1, -9, 1, -8, 12, -14, 12], 'B'], ['s', -11, 1, 6, 4.5, 2], ['r', -6, 1.5, 19, 9, 'R', 4.5], ['r', -8, 3.5, 3, 5, 'S', .6], ['l', -2, 2.5, 10, 2.5, 'rgba(255,255,255,.35)', .7], ['k', 2, 5.2, 7, 1],
      ['r', -27, -6, 33, 7.5, 'M', 1.5], ['r', -30, -5, 4, 9, 'B', 1], ['l', -20, 1, -6, 6, '#1c1e22', 1.6],
      ['r', 6, -4.8, 21, 3.6, 'S', .6], ['r', 8, -7, 14, 7.5, 'K', 1.2], ['k', 10, -5.6, 1.4, 4.6], ['k', 13.5, -5.6, 1.4, 4.6], ['k', 17, -5.6, 1.4, 4.6], ['r', 26, -5.6, 3, 5, 'K', .5], ['c', 30.5, -3, 2.3, '*#ff8a2a']],
    rocket: [['p', [-33, -6, -27, -3.5, -27, 1.5, -33, 4], 'K'], ['r', -28, -3.5, 42, 5, 'K', 1], ['r', -13, -5.2, 15, 8.4, 'W', 2], ['g', -11, -4, 0, 2, 5],
      ['p', [-15, 1.5, -11, 1.5, -10, 11, -14, 11], 'B'], ['s', -11, 1.5, 6, 4, 1.5], ['p', [2, 1.5, 6, 1.5, 6.5, 9.5, 2.5, 9.5], 'B'], ['r', -7, -11, 7, 4.5, 'B', .8], ['r', -.6, -10.5, 1, 3.5, '*#5ff4ff', .3], ['r', -6, -6.6, 2, 2, 'B', 0],
      ['r', 13, -2.6, 5, 3.2, 'O', .3], ['p', [17, -4.5, 22, -7.5, 27, -6.5, 33, -1, 27, 4.5, 22, 5.5, 17, 2.5], 'O'], ['l', 22, -7.4, 22, 5.4, 'rgba(0,0,0,.35)', .8], ['r', 32, -2.2, 3.5, 2.4, 'S', .4]],
    minigun: [['p', [-22, 6, -12, 6, -14, 16, -24, 16], 'O'], ['g', -21, 7, -14, 15, 6], ['r', -18, 4, 4, 3, 'N', .5],
      ['r', -30, -5, 6, 9, 'K', 2], ['r', -26, -9, 19, 15, 'K', 2], ['g', -24, -7, -12, 4, 5], ['s', -22, -15, 12, 7, 2.5], ['r', -10, -8, 4, 13, 'M', 1],
      ['r', -6, -7.2, 34, 2.6, 'S', 1.2], ['r', -6, -1.3, 34, 2.6, 'S', 1.2], ['r', -6, -4.6, 34, 3.2, 'K', 1.2], ['r', -6, 1.6, 34, 2.4, 'K', 1.2],
      ['r', 4, -9, 3, 14, 'M', .6], ['r', 18, -9, 3, 14, 'M', .6], ['r', 27, -8.6, 3, 13, 'M', .6]],
    revolver: [['p', [-14, 0, -7, 0, -4, 11, -8, 14, -14, 12.5], 'W'], ['g', -12.5, 3, -6.5, 11, 0], ['l', -13, 5, -6, 5, 'rgba(0,0,0,.3)', .5], ['l', -12.5, 8, -5.5, 8, 'rgba(0,0,0,.3)', .5],
      ['p', [-14, -6, -17.5, -10.5, -15.5, -11.5, -11.5, -6.5], 'K'], ['p', [-16, -7, -3, -7, -1, 1.5, -6, 2.5, -14, 1.5], 'S'], ['s', -8, 1, 6.5, 5, 2.5], ['l', -4.8, 1.5, -4, 4.5, '#15171a', 1.1],
      ['r', -7, -8, 10, 9, 'S', 1.6], ['l', -6, -5, 2, -5, 'rgba(0,0,0,.35)', .8], ['l', -6, -2, 2, -2, 'rgba(0,0,0,.35)', .8], ['c', -2, 2.5, .9, 'S'],
      ['r', 3, -9.2, 23, 1.6, 'S', .3], ['r', 2, -7.8, 24, 3.6, 'S', .4], ['r', 3, -4.2, 23, 2.6, 'S', .4], ['k', 7, -9.1, 1.5, 1.2], ['k', 12, -9.1, 1.5, 1.2], ['k', 17, -9.1, 1.5, 1.2],
      ['p', [23, -9.2, 25.5, -9.2, 25.5, -11.2], 'K'], ['r', 25.4, -7, .8, 2, '#0c0d10', 0]],
    autoshot: [['p', [-31, -5, -18, -5, -18, 3, -26, 3, -31, 6], 'B'], ['p', [-15, 2, -9, 2, -8, 12.5, -13.5, 12.5], 'B'], ['s', -11, 2, 7, 4.5, 2],
      ['c', 0, 8, 7.2, 'K'], ['q', 0, 8, 4.6, 'rgba(255,255,255,.22)', .8], ['c', 0, 8, 2.4, 'M'],
      ['r', -18, -7.5, 31, 10, 'B', 1.5], ['k', -6, -5.8, 7, 2.6], ['r', -15, -10.2, 25, 2.4, 'M', 0], ['g', -14, -10.2, 9, -8, 10],
      ['r', 13, -6, 13, 3.6, 'K', .4], ['r', 13, -2.4, 9, 2.6, 'K', .4], ['r', 25, -7.2, 6, 6, 'M', .6], ['k', 26.5, -6.4, 1.2, 4.4], ['k', 28.8, -6.4, 1.2, 4.4]],
    goldsmg: [...uziParts(5, -5), ...uziParts(-3, 3)],
    sniper: [['r', -33, -4.5, 2.4, 12.5, 'B', .6], ['p', [-31, -5, -16, -5, -14, 2, -18, 3.5, -21, 1, -25, 2.2, -26, 7.5, -31, 8], 'O'], ['r', -28, -7.5, 9, 2.6, 'O', 1],
      ['r', -16, -5.5, 16, 5, 'K', .8], ['r', -8, 0, 5, 5, 'B', .5], ['s', -14, 1.5, 6, 4, 1.8], ['p', [-15, -.5, 9, -.5, 9, 2.6, -13, 3.5], 'O'],
      ['l', -5, -2, -4, 2.5, 'S', 1.1], ['c', -4, 3, 1.3, 'S'],
      ['r', 0, -4.6, 30, 2.4, 'K', 0], ['r', 29, -5.6, 4.5, 4.4, 'M', .4], ['k', 30.2, -5, 1, 3.2], ['k', 32, -5, 1, 3.2],
      ['l', 4, 1.5, 1, 12.5, '#2c2f35', 1.4], ['l', 6, 1.5, 9, 12.5, '#2c2f35', 1.4], ['r', 3, 0, 4, 2.6, 'B', .5],
      ['r', -10, -8.8, 3, 3.4, 'B', .3], ['r', 1, -8.8, 3, 3.4, 'B', .3],
      ['r', -12, -12.6, 22, 3.6, 'K', 1.6], ['p', [-15, -13.6, -11, -13, -11, -8.8, -15, -8.2], 'K'], ['p', [7, -12.8, 13, -14.4, 13, -6.6, 7, -8.6], 'K'],
      ['r', -3, -15.6, 3.4, 3, 'M', .4], ['r', -2.6, -9.2, 3, 2, 'M', .4], ['r', 12.4, -13.8, 1.1, 6.6, '*#5ff4ff', .4]],
    launcher: [['p', [-32, -6, -21, -5, -21, 3, -26, 3, -32, 7], 'B'], ['r', -21, -6, 11, 8, 'M', 1], ['p', [-18, 2, -13, 2, -12, 12, -17, 12], 'B'], ['s', -15, 2, 6, 4, 1.8],
      ['r', -10, -9, 15, 16, 'O', 2.5], ['l', -10, -5, 5, -5, 'rgba(0,0,0,.4)', .9], ['l', -10, -1, 5, -1, 'rgba(0,0,0,.4)', .9], ['l', -10, 3, 5, 3, 'rgba(0,0,0,.4)', .9],
      ['r', 5, -9, 3, 16, 'K', .5], ['r', 8, -7, 18, 7.5, 'K', 1], ['r', 12, -7.6, 2.4, 8.8, 'M', .3], ['r', 19, -7.6, 2.4, 8.8, 'M', .3], ['r', 25.5, -7.6, 3, 8.8, 'M', .5],
      ['r', 11, .5, 4.5, 10, 'B', 1.2], ['r', -9, -11.8, 30, 2.4, 'B', 0], ['g', -8, -11.8, 20, -9.4, 12], ['r', -3, -15, 5, 3.4, 'B', .6], ['r', 1.4, -14.4, .9, 2.2, '*#ff4040', .2]],
    laser: [['p', [-12, 3, -6, 3, -5, 13, -11, 13], 'B'], ['s', -8, 3, 5, 4, 1.8], ['r', -3, 3, 6, 7, '#3a6fa8', 1], ['r', -2, 4, 1.2, 5, '*#5ff4ff', .4],
      ['p', [-30, -3, -21, -8, 9, -8, 13, -4.5, 13, 3, -26, 3.5], '#e3e8ee'], ['r', -22, -1, 30, 4, '#8b95a3', .8], ['r', -19, -5.5, 25, 1.6, '*#5ff4ff', .8], ['g', -27, -3, -22, 2.5, 3],
      ['r', 13, -5.5, 15, 5, 'S', 1], ['r', 15.5, -6.6, 2, 7.2, 'K', .4], ['r', 20.5, -6.6, 2, 7.2, 'K', .4], ['r', 25.5, -6.6, 2, 7.2, 'K', .4], ['c', 29.5, -3, 2, '*#5ff4ff'],
      ['r', -15, -12.5, 15, 3.6, 'B', 1.6], ['r', -12, -9, 2, 1.4, 'B', 0], ['r', -4, -9, 2, 1.4, 'B', 0], ['r', -.6, -12, 1, 2.6, '*#5ff4ff', .3]],
    gibray: [['p', [-12, 3, -6, 3, -5, 13, -11, 13], 'B'], ['s', -8, 3, 5, 4, 1.8], ['r', -28, -5, 8, 8, '#3c1d48', 2],
      ['r', -22, -7, 30, 10.5, '#5a2a6a', 2.5], ['r', -18, -8.4, 2.2, 13.2, 'C', .6], ['r', -13, -8.4, 2.2, 13.2, 'C', .6], ['r', -8, -8.4, 2.2, 13.2, 'C', .6], ['r', -3, -5, 9, 1.4, '*#e066ff', .5],
      ['r', 8, -4.5, 8, 6, 'K', 1], ['r', 22, -8, 9, 2.2, 'S', .8], ['r', 22, 2.2, 9, 2.2, 'S', .8], ['c', 17, -1.5, 8.4, 'M'], ['c', 17, -1.5, 6, '*#e066ff'], ['c', 17, -1.5, 2.6, '*#ffe0ff']],
    nailgun: [['p', [-20, 1, -11, 1, -16, 13, -24, 13], 'S'], ['g', -22, 3, -14, 11, 9], ['r', -9, 1, 7, 11, 'B', 2], ['r', -10.5, 11, 13, 4.5, '#2f5f9a', 1.2], ['g', -9, 12, 1, 14.5, 4],
      ['r', -16, -9.5, 28, 11.5, 'Y', 3.5], ['r', -13, -6.4, 14, 5, 'B', 1.2], ['g', -12, -5.8, 0, -1.8, 6], ['s', -5, 1.5, 6, 4, 1.6],
      ['r', 12, -6, 6, 7, 'B', 1], ['r', 18, -4.5, 9, 4, 'M', .6], ['r', 26.5, -5, 2.5, 5, 'S', .4], ['c', -12, -12.4, 1.6, 'M']],
    dbarrel: [['p', [-32, -3, -14, -6, -14, 2, -22, 3.5, -30, 9, -32, 9], 'W'], ['r', -33, -3.5, 2, 12.8, 'B', .6], ['s', -12, 2, 7, 4.5, 2], ['l', -9, 2.5, -8, 5.5, '#15171a', 1.1],
      ['r', -15, -7.5, 14, 10, 'S', 1.5], ['q', -8, -2.5, 3, 'rgba(0,0,0,.25)', .6], ['q', -8, -2.5, 1.6, 'rgba(0,0,0,.25)', .5], ['l', -14, 1, -3, -6, 'rgba(0,0,0,.15)', .5],
      ['r', -1, -7.5, 33, 3.4, 'K', .6], ['r', -1, -4, 33, 3.4, 'K', .6], ['r', -1, -8.6, 33, 1.2, 'S', 0], ['r', 1, -2.5, 15, 5, 'W', 2], ['g', 3, -1.8, 14, 2, 5],
      ['r', 31.4, -7, .8, 2.4, '#0c0d10', 0], ['r', 31.4, -3.5, .8, 2.4, '#0c0d10', 0], ['c', 31, -9, .8, 'S']],
    crossbow: [['p', [-31, -4, -17, -5, -15, 1, -19, 3, -23, 1.5, -27, 3, -27, 8, -31, 8], 'T'], ['r', -32, -4.5, 2, 12.5, 'B', .6], ['p', [-15, 0, -10, 0, -9, 10, -14, 10], 'B'], ['s', -12, 0, 5, 4, 1.6],
      ['r', -18, -4.5, 36, 4.5, 'B', 1], ['r', -16, -5.6, 30, 1.4, 'M', 0],
      ['l', 16, -14, 6, -3.2, '#e8e2c8', .7], ['l', 16, 12, 6, -1.6, '#e8e2c8', .7],
      ['p', [16, -2.5, 20, -7, 19, -12.5, 17, -15, 15, -14, 17, -12, 18, -7, 14.5, -2.5], 'B'], ['p', [16, -1, 20, 3.5, 19, 9.5, 17, 12, 15, 11, 17, 9, 18, 4, 14.5, -1], 'B'],
      ['c', 16.5, -14.6, 1.8, 'M'], ['c', 16.5, 11.8, 1.8, 'M'], ['r', 18, -3.8, 3, 3, 'B', .4],
      ['r', -2, -4.6, 26, 1.4, 'L', .4], ['p', [24, -5.6, 29, -3.9, 24, -2.2], 'S'], ['p', [-2, -6, 2, -3.9, -2, -1.8], 'R'],
      ['r', -14, -11, 13, 3.4, 'K', 1.5], ['r', -10, -7.6, 2, 2.4, 'B', 0], ['r', -5, -7.6, 2, 2.4, 'B', 0]],
    lmg: [['p', [-32, -5, -19, -5, -19, 3, -24, 3, -32, 7], 'B'], ['r', -32, -5, 2, 12, 'B', .5], ['r', -10, 3, 13, 11, 'O', 1], ['l', -10, 6, 3, 6, 'rgba(0,0,0,.3)', .8], ['r', -3, 9, 4, 3, 'K', .3],
      ['p', [-17, 2.5, -11.5, 2.5, -10, 12.5, -15.5, 12.5], 'B'], ['s', -14, 2.5, 6.5, 4.5, 2], ['r', -19, -7.5, 26, 10.5, 'M', 1.2], ['r', -16, -10.5, 18, 3.4, 'K', 1], ['k', -9, -5.5, 8, 2.4],
      ['l', -3, 2, 3, 5, '#c9a04a', 1.4], ['r', 7, -7, 14, 7, 'K', 1], ['k', 9, -5.6, 2.4, 4], ['k', 13, -5.6, 2.4, 4], ['k', 17, -5.6, 2.4, 4],
      ['r', 21, -5, 10, 2.6, 'K', 0], ['r', 30, -5.8, 3, 4.2, 'B', .4], ['p', [21, -5, 23.5, -5, 23, -10, 21.6, -10], 'B'], ['s', 4, -13, 8, 4, 1.5],
      ['l', 22, -2, 19, 11, '#2c2f35', 1.4], ['l', 22, -2, 26, 11, '#2c2f35', 1.4]],
    drum: [['p', [-33, -3, -18, -5, -18, 2, -25, 3, -31, 8, -33, 8], 'W'], ['r', -34, -3.6, 2, 12, 'B', .6], ['p', [-16, 2, -10, 2, -9, 12.5, -14.5, 12.5], 'W'], ['s', -12, 2, 6.5, 4.5, 2],
      ['r', -18, -7, 22, 9, 'K', 1.2], ['k', -10, -5.8, 6, 2.2], ['r', -15, -9.6, 3, 2.6, 'K', .3], ['c', -2, 7, 8, 'K'], ['q', -2, 7, 5.6, 'rgba(255,255,255,.2)', .8], ['c', -2, 7, 2.2, 'S'],
      ['r', 4, -6, 18, 3.8, 'K', .4], ['g', 6, -6, 21, -2.2, 10], ['r', 21.5, -6.6, 7, 5, 'K', .8], ['k', 23.5, -6.6, 1.2, 1.6], ['k', 26, -6.6, 1.2, 1.6],
      ['p', [7, -2.2, 12, -2.2, 12, 9.5, 8, 9.5], 'W'], ['g', 8, 0, 11.5, 9, 0], ['l', 8, 2, 11.8, 2, 'rgba(0,0,0,.35)', .6], ['l', 8, 5, 11.8, 5, 'rgba(0,0,0,.35)', .6], ['r', 27, -9, 1.6, 3, 'K', 0]],
    tesla: [['p', [-13, 3, -7, 3, -6, 13, -12, 13], 'B'], ['s', -9, 3, 5, 4, 1.8], ['r', -29, -5, 8, 8, '#244b78', 2],
      ['r', -23, -7, 29, 10.5, '#3a6fa8', 2.5], ['l', -23, -3, 6, -3, 'rgba(255,255,255,.2)', .6], ['k', -18, 0, 16, 1.4],
      ['r', -16, -13.5, 3.2, 7, 'S', .4], ['r', -8, -13.5, 3.2, 7, 'S', .4], ['g', -16, -12.5, -12.8, -7.5, 4], ['g', -8, -12.5, -4.8, -7.5, 4], ['c', -14.4, -14.5, 2.4, '*#8fe3ff'], ['c', -6.4, -14.5, 2.4, '*#8fe3ff'],
      ['r', 6, -6, 6, 8.5, 'K', 1], ['r', 12, -5, 10, 6.5, 'C', 1.5], ['g', 13, -5, 21, 1.5, 9], ['r', 22, -7.5, 8, 2.2, 'S', .8], ['r', 22, 1.3, 8, 2.2, 'S', .8], ['c', 27, -1.7, 3.6, '*#8fe3ff'], ['c', 27, -1.7, 1.5, '*#ffffff']],
    boomrifle: [['p', [-32, -5, -17, -5, -16, 2, -21, 3, -27, 2, -31, 8, -32, 8], 'L'], ['r', -33, -5, 2, 13, 'B', .6], ['p', [-15, 1, -9.5, 1, -8, 11.5, -13.5, 11.5], 'B'], ['s', -12, 1, 6.5, 4.5, 2],
      ['r', -2, 2, 7, 11, 'K', .8], ['r', -1, 4, 5, 6, '*#ffb347', .5], ['r', -18, -7, 30, 9, 'R', 1.2], ['r', -18, -2.4, 30, 4.4, 'K', 1], ['k', -8, -6, 7, 2.4],
      ['l', -5, -3, -4, 1, 'S', 1.1], ['c', -4, 1.4, 1.2, 'S'], ['r', -14, -11, 14, 3.4, 'K', 1.4], ['r', -.7, -10.6, 1, 2.6, '*#ffb347', .3],
      ['r', 12, -5.5, 12, 3.6, 'K', .4], ['r', 23, -7.5, 8, 7.5, 'M', 1], ['k', 25, -6.6, 1.3, 5.6], ['k', 28, -6.6, 1.3, 5.6]],
    flak: [['p', [-31, -7, -22, -7, -22, 5, -31, 8], 'O'], ['c', -12, 9, 6.5, 'K'], ['c', -12, 9, 2, 'M'], ['p', [-6, 4, 0, 4, 1, 14, -5, 14], 'B'], ['s', -3, 4, 6, 4.5, 2],
      ['r', -23, -9, 30, 14, 'O', 2.5], ['r', -23, -9, 30, 2.4, 'M', 1], ['g', -20, -5, -8, 3, 5], ['k', -5, -5.5, 8, 3],
      ['r', 7, -8, 14, 11, 'K', 1.5], ['r', 21, -6, 6, 7, 'K', .6], ['r', 26, -9, 6, 13, 'M', 1], ['k', 27.5, -7.6, 1.2, 10], ['k', 30, -7.6, 1.2, 10], ['r', -16, -14, 10, 4, 'B', 1.2], ['r', -7, -13.4, 1, 2.8, '*#ffd23f', .3]],
    cluster: [['p', [-33, -7, -27, -5, -27, 3, -33, 5], 'K'], ['r', -28, -6, 40, 9.5, '#6a2f3a', 2.5], ['r', -28, -6, 40, 2, 'K', .6], ['g', -24, -3, -14, 2.5, 4],
      ['p', [-14, 3.5, -10, 3.5, -9, 12.5, -13, 12.5], 'B'], ['s', -10, 3.5, 6, 4, 1.6], ['p', [3, 3.5, 7, 3.5, 7.5, 11.5, 3.5, 11.5], 'B'], ['r', -6, -12, 8, 5, 'B', .9], ['r', 1.4, -11.4, 1, 3.8, '*#ff4040', .3],
      ['r', 12, -7.6, 4, 12.6, 'K', .6], ['c', 20, -4.2, 3.7, 'R'], ['c', 20, 2.6, 3.7, 'R'], ['c', 26.5, -.8, 3.7, 'R'], ['c', 20, -4.2, 1.1, 'N'], ['c', 20, 2.6, 1.1, 'N'], ['c', 26.5, -.8, 1.1, 'N']],
    railgun: [['p', [-34, -3, -18, -5, -18, 4, -24, 4, -32, 8, -34, 8], 'B'], ['p', [-15, 3, -9.5, 3, -8, 13, -13.5, 13], 'B'], ['s', -12, 3, 6.5, 4.5, 2], ['r', -6, 3, 9, 6, 'K', 1], ['r', -5, 4.4, 7, 1.6, '*#7dff6a', .5],
      ['r', -18, -6, 18, 9, 'M', 1.5], ['r', -1, -2.2, 33, 2.4, '*#7dff6a', 1], ['r', -1, -7.6, 35, 4.4, 'K', 1], ['r', -1, 1.4, 35, 4, 'K', 1],
      ['k', 4, -6.8, 4, 1], ['k', 11, -6.8, 4, 1], ['k', 18, -6.8, 4, 1], ['k', 25, -6.8, 4, 1], ['r', 8, -9, 2.4, 16, 'S', .5], ['r', 20, -9, 2.4, 16, 'S', .5],
      ['r', -15, -12, 14, 3.4, 'K', 1.4], ['r', -1.8, -11.6, 1, 2.6, '*#7dff6a', .3]],
    plasma: [['p', [-13, 3, -7, 3, -6, 13, -12, 13], 'B'], ['s', -9, 3, 5, 4, 1.8], ['r', -31, -5, 9, 9, '#3c1d48', 2.5], ['r', -2, 3, 7, 8, 'K', 1], ['r', -1, 4.4, 5, 5, '*#ff4dd2', .6],
      ['r', -24, -8, 36, 12, '#5a2a6a', 3], ['r', -24, -8, 36, 2.6, 'K', 1], ['r', -17, -4.6, 2, 7.6, '*#ff4dd2', .5], ['r', -12, -4.6, 2, 7.6, '*#ff4dd2', .5], ['r', -7, -4.6, 2, 7.6, '*#ff4dd2', .5],
      ['r', -18, -13, 13, 3.6, 'K', 1.5], ['r', 12, -6, 6, 8, 'K', 1], ['r', 17, -9, 12, 3, 'S', .8], ['r', 17, 3, 12, 3, 'S', .8], ['c', 24, -1, 5, '*#ff4dd2'], ['c', 24, -1, 2, '*#ffe0f6']],
    nuke: [['p', [-34, -8, -28, -5.5, -28, 4.5, -34, 7], 'K'], ['r', -29, -5, 28, 9, 'K', 1.2], ['p', [-12, 4, -8, 4, -7, 13, -11, 13], 'B'], ['s', -8, 4, 6, 4, 1.6], ['r', -16, -11, 8, 6, 'B', .8], ['r', -9, -10.4, 1, 4.8, '*#ffd23f', .3],
      ['r', -2, -11, 20, 20, '#d8c23a', 5], ['l', 0, -11, -2, -5, '#1e1f24', 2.2], ['l', 6, -11, 0, 9, '#1e1f24', 2.2], ['l', 12, -11, 6, 9, '#1e1f24', 2.2], ['l', 18, -6, 14, 9, '#1e1f24', 2.2],
      ['p', [18, -10, 26, -8, 33, -1, 26, 6, 18, 8], '#e8e2c8'], ['c', 8, -1, 4.6, '#1e1f24'], ['p', [8, -1, 6, -5, 10, -5], '#d8c23a'], ['p', [8, -1, 4, 2, 6, 4.5], '#d8c23a'], ['p', [8, -1, 12, 2, 10, 4.5], '#d8c23a'], ['c', 8, -1, 1.2, '#1e1f24']],
    blackhole: [['p', [-13, 3, -7, 3, -6, 13, -12, 13], 'B'], ['s', -9, 3, 5, 4, 1.8], ['r', -30, -5, 8, 8, '#14081f', 2],
      ['r', -23, -7, 30, 10.5, '#1c1030', 2.5], ['r', -23, -7, 30, 2.4, 'K', 1], ['r', -18, -3.2, 2, 4.6, '*#b13cff', .5], ['r', -13, -3.2, 2, 4.6, '*#b13cff', .5], ['r', -8, -3.2, 2, 4.6, '*#b13cff', .5],
      ['r', 5, -9, 4, 16, 'K', 1], ['r', 5.6, -12.4, 2.6, 4, 'S', .5], ['r', 5.6, 6.4, 2.6, 4, 'S', .5],
      ['c', 19, -1, 11.5, '*#b13cff'], ['c', 19, -1, 9, '#0a0410'], ['q', 19, -1, 6.4, 'rgba(225,160,255,.5)', .8], ['c', 15.5, -4.5, 1.2, '*#f2e0ff']],
    // the street arsenal
    uzi: [['l', -15, -4, -25, -4, 'S', 1.3], ['l', -15, -1, -25, -1, 'S', 1.3], ['r', -27, -5.5, 2.6, 6.5, 'B', .6], ['p', [-3, 0, 3, 0, 4, 14, -2, 14], 'B'], ['r', -2.6, 12.6, 6.4, 2.2, 'M', .5], ['s', -9, 0, 6, 5, 2],
      ['r', -15, -7, 26, 7.5, 'K', 1], ['k', -5, -6, 7, 2.4], ['g', -14, -6, -10, -1.5, 4], ['r', -12, -9.4, 3, 2.4, 'B', .5], ['r', 8, -9.4, 2, 2.4, 'B', 0], ['r', 11, -5.8, 3, 4.6, 'M', .6], ['r', 14, -4.6, 7, 2.2, 'K', 0]],
    sawnoff: [['p', [-23, -3, -10, -6, -10, 2, -15, 3.5, -20, 9, -24, 8.5], 'W'], ['s', -9, 2, 6.5, 4.5, 2], ['l', -6, 2.5, -5.4, 5.5, '#15171a', 1.1],
      ['r', -11, -7.5, 12, 10, 'S', 1.5], ['q', -5, -2.5, 2.6, 'rgba(0,0,0,.25)', .6], ['r', 0, -7.5, 21, 3.4, 'K', .6], ['r', 0, -4, 21, 3.4, 'K', .6], ['r', 0, -8.6, 21, 1.2, 'S', 0],
      ['r', 1, -2.5, 11, 5, 'W', 2], ['g', 2, -1.8, 11, 2, 4], ['r', 20.4, -7, .8, 2.4, '#0c0d10', 0], ['r', 20.4, -3.5, .8, 2.4, '#0c0d10', 0]],
    carbine: [['p', [-31, -6, -20, -6, -19, 2, -24, 2, -31, 7], 'T'], ['r', -32, -6.5, 2, 13.5, 'B', .6], ['r', -20, -4.5, 6, 3, 'B', .5],
      ['p', [-3, 3, 3, 3, 5, 14, -1, 15], 'T'], ['l', -1.5, 7, 3.8, 7, 'rgba(0,0,0,.35)', .6], ['p', [-15, 2, -9, 2, -7, 12.5, -12.5, 12.5], 'T'], ['s', -10, 2.5, 8, 4.5, 2],
      ['r', -16, -2, 20, 5, 'B', 1], ['r', -16, -7.5, 22, 6, 'M', .8], ['k', -8, -6, 6, 2.2], ['r', -15, -10, 20, 2.4, 'B', 0], ['g', -14, -10, 4, -8, 9],
      ['r', -10, -14.5, 7, 4.5, 'B', 1], ['c', -6.5, -12.3, 1.1, '*#ff4040'],
      ['r', 6, -8, 16, 7.5, 'T', 1.5], ['k', 8, -6.4, 3, 1.2], ['k', 12.5, -6.4, 3, 1.2], ['k', 17, -6.4, 3, 1.2], ['r', 10, -.5, 3, 7, 'B', .8],
      ['r', 22, -5, 7, 2.2, 'K', 0], ['r', 28.5, -5.8, 3.6, 3.8, 'B', .4]],
    slug: [...pumpParts('K', false).map(q => q.map(v => v === 'W' ? 'B' : v)), ['r', -13, -10, 11, 2.6, 'B', .5], ['c', -12, -.3, 1.3, 'N'], ['c', -8.8, -.3, 1.3, 'N'], ['c', -5.6, -.3, 1.3, 'N'], ['r', 28, -9, 2, 2.4, '*#ffd23f', .3]],
    dmr: [['p', [-34, -4, -18, -5, -16, 2, -20, 3.5, -24, 1.5, -27, 3, -28, 8, -34, 8], 'W'], ['r', -35, -4.5, 2, 12.5, 'B', .6], ['p', [-15, 1.5, -10, 1.5, -9, 11.5, -14, 11.5], 'W'], ['s', -11, 1.5, 6, 4, 1.8],
      ['r', -17, -6, 20, 7, 'K', 1], ['k', -8, -5, 6, 2.2], ['r', -3, 1, 5, 7.5, 'B', .6], ['p', [3, -5.5, 22, -5, 22, 0, 3, 1], 'W'], ['g', 5, -4.5, 20, -.5, 6],
      ['r', 22, -4.4, 12, 2.4, 'K', 0], ['r', 33, -5.2, 3, 4, 'M', .4],
      ['r', -8, -9, 2.6, 3, 'B', .3], ['r', 1, -9, 2.6, 3, 'B', .3], ['r', -14, -12.4, 20, 3.4, 'K', 1.6], ['p', [-17, -13.4, -13, -12.8, -13, -8.8, -17, -8.2], 'K'], ['p', [5, -12.6, 10, -14, 10, -7, 5, -8.6], 'K'], ['r', 9.4, -13.4, 1, 6, '*#5ff4ff', .4]],
    harpoon: [['p', [-29, -4, -16, -5, -15, 2, -20, 3, -27, 6.5, -29, 6.5], '#2f5a6a'], ['p', [-15, 1, -10, 1, -9, 11, -14, 11], 'B'], ['s', -12, 1, 5.5, 4, 1.6], ['c', -4, 6, 3.4, 'N'], ['c', -4, 6, 1.2, 'K'],
      ['r', -18, -6.5, 30, 7, '#2f5a6a', 2], ['r', -18, -6.5, 30, 2, 'K', .6], ['r', 3, -7.2, 3, 8.4, 'Y', .8], ['r', 12, -6, 8, 6, 'K', 1],
      ['l', 14, -3, 33, -3, '#c8ccd4', 1.5], ['p', [32, -6.2, 38, -3, 32, .2, 33.4, -3], 'S'], ['l', 33, -6, 30, -7.5, '#a9b0ba', .8], ['l', 33, 0, 30, 1.5, '#a9b0ba', .8]],
    firerifle: [['p', [-32, -5, -19, -5, -19, 3, -24, 3, -32, 7], 'B'], ['r', -33, -5.5, 2, 13, 'B', .6], ['p', [-15, 2, -9, 2, -7, 12.5, -12.5, 12.5], 'B'], ['s', -10, 2.5, 8, 4.5, 2],
      ['r', -2, 2, 8, 9.5, 'R', 2], ['r', -1, 4.4, 6, 1.6, '*#ff8a3d', .4], ['r', -18, -7.5, 26, 9.5, 'R', 1.4], ['r', -18, -2.6, 26, 1.6, 'K', 0], ['k', -8, -6, 6, 2.2],
      ['r', -14, -11, 14, 3.4, 'K', 1.4], ['r', 8, -6.5, 14, 6.5, 'K', 1], ['k', 10, -5, 2.4, 3.6], ['k', 14, -5, 2.4, 3.6], ['k', 18, -5, 2.4, 3.6],
      ['r', 22, -5, 8, 2.6, 'K', 0], ['r', 29, -6, 3.5, 4.6, 'M', .5], ['c', 33.5, -3.7, 1.6, '*#ff8a3d']],
    stormsmg: [['l', -28, -4, -16, -4, 'S', 1.5], ['l', -28, 4, -16, 1, 'S', 1.5], ['r', -30, -6, 3, 12, 'B', 1], ['p', [-1, 1, 4, 1, 8, 14, 3, 15], '#2c4a6e'], ['p', [-15, 1, -9, 1, -7, 12, -13, 12], 'B'], ['s', -10, 1, 7, 4.5, 2],
      ['r', -18, -7, 26, 9, '#2c4a6e', 1.5], ['k', -5, -6, 6, 2.4], ['r', -14, -10, 4, 3, 'B', .6], ['r', -9, -12, 2.4, 5, 'S', .4], ['c', -7.8, -12.6, 1.7, '*#8fe3ff'],
      ['r', 8, -6, 10, 7, 'C', 1.5], ['g', 9, -6, 17, 1, 5], ['r', 18, -5, 7, 2.6, 'K', .5], ['c', 26.5, -3.7, 2.6, '*#8fe3ff'], ['c', 26.5, -3.7, 1, '*#ffffff']],
  };
  // colour helpers: mix a #rrggbb toward white (k > 0) or black (k < 0)
  function gShade(h, k) { const n = parseInt(h.slice(1), 16); let r = n >> 16, gg = n >> 8 & 255, b = n & 255; const t = k > 0 ? 255 : 0, a = Math.abs(k);
    r = Math.round(r + (t - r) * a); gg = Math.round(gg + (t - gg) * a); b = Math.round(b + (t - b) * a); return `rgb(${r},${gg},${b})`; }
  const GBOX = {};
  function gunBox(parts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    for (const q of parts) { const t = q[0]; if (t === 'r' || t === 's' || t === 'k') { add(q[1], q[2]); add(q[1] + q[3], q[2] + q[4]); } else if (t === 'c' || t === 'q') { add(q[1] - q[3], q[2] - q[3]); add(q[1] + q[3], q[2] + q[3]); }
      else if (t === 'p') for (let i = 0; i < q[1].length; i += 2) add(q[1][i], q[1][i + 1]); else if (t === 'l' || t === 'g') { add(q[1], q[2]); add(q[3], q[4]); } }
    const sc = Math.min(60 / (x1 - x0), 28 / (y1 - y0)); return [(x0 + x1) / 2, (y0 + y1) / 2, sc]; }
  function gFill(g, m, y0, y1, x0, x1, P) {
    let base, fin; if (GMAT[m]) [base, fin] = GMAT[m]; else if (m[0] === '*') { base = m.slice(1); fin = 'g'; } else { base = m; fin = 'p'; }
    if (fin === 'g') { g.save(); g.shadowColor = base; g.shadowBlur = 8; g.fillStyle = gShade(base, .35); P ? g.fill(P) : g.fill(); g.restore(); return; }
    const gr = g.createLinearGradient(0, y0, 0, y1);
    if (fin === 'm') { gr.addColorStop(0, gShade(base, .55)); gr.addColorStop(.22, gShade(base, .2)); gr.addColorStop(.3, gShade(base, .38)); gr.addColorStop(.55, base); gr.addColorStop(1, gShade(base, -.5)); }
    else { gr.addColorStop(0, gShade(base, .22)); gr.addColorStop(.45, base); gr.addColorStop(1, gShade(base, -.4)); }
    g.fillStyle = gr; P ? g.fill(P) : g.fill();
    if (fin === 'w' && P) { g.save(); g.clip(P); g.strokeStyle = gShade(base, -.45); g.globalAlpha = .55; g.lineWidth = .45;
      for (let i = 0; i < 5; i++) { const yy = y0 + (y1 - y0) * (i + .5) / 5; g.beginPath(); g.moveTo(x0, yy); g.bezierCurveTo(x0 + (x1 - x0) * .3, yy - 1.2, x0 + (x1 - x0) * .6, yy + 1.4, x1, yy - .4); g.stroke(); } g.restore(); }
  }
  function gunIcon(g, id, x, y, s) {
    const parts = GART[id]; if (!parts) return;
    const bx = GBOX[id] || (GBOX[id] = gunBox(parts)), k = s * bx[2], OL = 'rgba(8,9,12,.92)';
    g.save(); g.translate(x, y); g.scale(k, k); g.translate(-bx[0], -bx[1]); g.lineJoin = 'round'; g.lineCap = 'round';
    const lw = .75, sh = () => { g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 2.5 * k; g.shadowOffsetY = .9 * k; }, ns = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
    const C = c => GMAT[c] ? GMAT[c][0] : c[0] === '*' ? c.slice(1) : c;
    for (const q of parts) {
      const t = q[0];
      if (t === 'r') { const [, a, b, w, h, m, r] = q, rr = Math.min(r || 0, w / 2, h / 2), P = new Path2D();
        P.moveTo(a + rr, b); P.arcTo(a + w, b, a + w, b + h, rr); P.arcTo(a + w, b + h, a, b + h, rr); P.arcTo(a, b + h, a, b, rr); P.arcTo(a, b, a + w, b, rr); P.closePath();
        sh(); gFill(g, m, b, b + h, a, a + w, P); ns(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(P); }
      else if (t === 'p') { const A = q[1], P = new Path2D(); let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let i = 0; i < A.length; i += 2) { if (i) P.lineTo(A[i], A[i + 1]); else P.moveTo(A[i], A[i + 1]); y0 = Math.min(y0, A[i + 1]); y1 = Math.max(y1, A[i + 1]); x0 = Math.min(x0, A[i]); x1 = Math.max(x1, A[i]); }
        P.closePath(); sh(); gFill(g, q[2], y0, y1, x0, x1, P); ns(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(P); }
      else if (t === 'c') { const [, a, b, r, m] = q; g.beginPath(); g.arc(a, b, r, 0, TAU); sh();
        if (m[0] === '*') gFill(g, m, b - r, b + r, a - r, a + r);
        else { const base = C(m), gr = g.createRadialGradient(a - r * .35, b - r * .4, r * .1, a, b, r); gr.addColorStop(0, gShade(base, .45)); gr.addColorStop(.5, base); gr.addColorStop(1, gShade(base, -.45)); g.fillStyle = gr; g.fill(); }
        ns(); g.lineWidth = lw; g.strokeStyle = OL; g.stroke(); }
      else if (t === 'k') { const [, a, b, w, h] = q; g.fillStyle = '#0b0c0f'; rrect(g, a, b, w, h, Math.min(.5, w / 2, h / 2)); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(a, b + h - .35, w, .35); }
      else if (t === 'g') { const [, x0, y0, x1, y1, n] = q; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = .45;
        if (n) { for (let i = 0; i < n; i++) { const xx = x0 + (x1 - x0) * (i + .5) / n; g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx, y1); g.stroke(); } }
        else { g.globalAlpha = .5; for (let xx = x0; xx < x1; xx += 1.2) { g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx + 1.5, y1); g.stroke(); g.beginPath(); g.moveTo(xx + 1.5, y0); g.lineTo(xx, y1); g.stroke(); } g.globalAlpha = 1; } }
      else if (t === 'l') { g.strokeStyle = C(q[5]); g.lineWidth = q[6]; g.beginPath(); g.moveTo(q[1], q[2]); g.lineTo(q[3], q[4]); g.stroke(); }
      else if (t === 's') { const [, a, b, w, h, r] = q; rrect(g, a, b, w, h, r); g.lineWidth = 1.3; g.strokeStyle = '#1b1d21'; g.stroke(); }
      else if (t === 'q') { g.beginPath(); g.arc(q[1], q[2], q[3], 0, TAU); g.lineWidth = q[5]; g.strokeStyle = C(q[4]); g.stroke(); }
    }
    g.restore();
  }
  // The HUD's gun picture is drawn once into its own small canvas at the screen's real pixel size (and the same
  // sub-pixel offset) and then copied each frame: the same pixels, without re-filling a few dozen shaded, shadowed parts
  // 60 times a second. A new gun, size or screen scale draws it again.
  const GIC = new Map();
  function gunIconHud(g, id, x, y, s) {
    const T = g.getTransform(); if (T.b || T.c || !(T.a > 0) || T.a !== T.d || !GART[id]) { gunIcon(g, id, x, y, s); return; }
    // (sub-pixel offsets in quarter pixels, so a screen shake reuses a handful of copies instead of drawing new ones)
    const dx = Math.round((T.a * x + T.e) * 4) / 4, dy = Math.round((T.d * y + T.f) * 4) / 4, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
    const key = id + '|' + T.a.toFixed(4) + '|' + s + '|' + fx + '|' + fy;
    let e = GIC.get(key);
    if (!e) {
      if (GIC.size > 16) GIC.clear();
      const W = 2 * Math.ceil((30 * s + 14) * T.a + 12), H = 2 * Math.ceil((14 * s + 14) * T.a + 12), c = document.createElement('canvas'); c.width = W; c.height = H;
      const o = c.getContext('2d'); o.setTransform(T.a, 0, 0, T.d, W / 2 + fx, H / 2 + fy); gunIcon(o, id, 0, 0, s);
      GIC.set(key, e = { c, W, H });
    }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = 'transparent'; g.shadowBlur = 0; g.drawImage(e.c, ix - e.W / 2, iy - e.H / 2); g.restore();
  }
  function bar(g, x, y, w, h, k, col) { g.fillStyle = '#14161c'; rrect(g, x - 3, y - 3, w + 6, h + 6, 6); g.fill(); g.fillStyle = '#3a3f4c'; rrect(g, x, y, w, h, 4); g.fill(); if (k > 0) { g.fillStyle = col; rrect(g, x, y, Math.max(8, w * Math.min(1, k)), h, 4); g.fill(); } }
  // a glossy bar: dark well, coloured fill with a lighter top half
  function gbar(g, x, y, w, h, k, c1, c2) {
    g.fillStyle = '#14161c'; rrect(g, x - 3, y - 3, w + 6, h + 6, (h + 6) / 2); g.fill(); g.fillStyle = '#353a46'; rrect(g, x, y, w, h, h / 2); g.fill();
    if (k > 0) { const fw = Math.max(h, w * Math.min(1, k)), gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; rrect(g, x, y, fw, h, h / 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.28)'; rrect(g, x + 3, y + 2, Math.max(0, fw - 6), h * .32, h * .16); g.fill(); }
  }
  // a round badge: dark outline, a darker lower rim and a glossy face
  function badge(g, x, y, r, c1, c2) {
    g.fillStyle = '#14161c'; g.beginPath(); g.arc(x, y + 1, r + 3, 0, TAU); g.fill();
    g.fillStyle = c2; g.beginPath(); g.arc(x, y + 2, r, 0, TAU); g.fill();
    const gr = g.createLinearGradient(0, y - r, 0, y + r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.arc(x, y - 1, r - 1, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(x, y - r * .45, r * .62, r * .3, 0, 0, TAU); g.fill();
  }
  function heart(g, x, y, s) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.4, y - s * .1, x - s * .7, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .7, y - s * 1.1, x + s * 1.4, y - s * .1, x, y + s * .9); g.fill(); }
  // a gold coin with a $ stamped in it; k (0..1) makes it swell and flash (cash just came in)
  function coin(g, x, y, r, k) {
    g.save(); g.translate(x, y); if (k > 0) g.scale(1 + k * .35, 1 + k * .35);
    g.fillStyle = '#14161c'; g.beginPath(); g.arc(0, 1, r + 3, 0, TAU); g.fill();
    g.fillStyle = '#b07a12'; g.beginPath(); g.arc(0, 1.5, r, 0, TAU); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, r - 1, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(0, -r * .45, r * .55, r * .25, 0, 0, TAU); g.fill();
    g.strokeStyle = '#c8901a'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r * .66, 0, TAU); g.stroke();
    txt(g, '$', 0, 1, HF(r * 1.15), '#9a5f08', 'center', 0);
    if (k > 0) { g.globalAlpha = k * .55; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, r - 1, 0, TAU); g.fill(); g.globalAlpha = 1; }
    g.restore();
  }
  // a small dark charcoal panel with a thick dark edge (used sparingly: the gun chip and the score strip)
  function chip(g, x, y, w, h, r = 10) { g.fillStyle = 'rgba(20,22,28,.8)'; rrect(g, x, y, w, h, r); g.fill(); g.strokeStyle = '#0b0c10'; g.lineWidth = 3; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1.5; rrect(g, x + 2.5, y + 2.5, w - 5, h - 5, r - 2); g.stroke(); }
  // the cash shown on the HUD counts up to the real number; the coin pulses when cash comes in
  const hudCash = { v: null, to: 0, pulse: 0, t: 0 };
  function stepCash() {
    const dt = cl(K.t - hudCash.t, 0, .1); hudCash.t = K.t; const c = S.cash;
    if (hudCash.v === null || !isFinite(hudCash.v) || c < hudCash.v) hudCash.v = c;   // spent, or a new run: no counting down
    if (c > hudCash.to) hudCash.pulse = 1; hudCash.to = c;
    if (hudCash.v < c) hudCash.v = Math.min(c, hudCash.v + Math.max(dt * 40, (c - hudCash.v) * Math.min(1, dt * 7)));
    hudCash.pulse = Math.max(0, hudCash.pulse - dt * 3.5);
  }
  const PAUSE = 44;   // the kit's pause button: a PAUSE px square, 10 px from the left and 8 px from the top of the safe area (see 90-end.js)
  // The HUD keeps the middle of the screen clear: health and cash top left (beside the pause button), stars or the
  // wave and the gun top right, the score strip (kills, mayhem, combo) top centre (on a tall phone, the row below),
  // the radar small in a corner (top left under the cash on touch, bottom left with a mouse). Everything is laid out
  // in HUD units (u kit units each) from the top left of the safe area, so notches and home bars are kept clear.
  function drawHud(g) {
    const bo = GS.z && GS.z.boss, boss = bo && !bo.dead, pl = GS.pl, v = K.view, q = (v.x1 - v.x0) / innerWidth, P = isTall(), si = safeIn(), touch = GS.touch;
    const u = touch ? Math.max(1.55, .78 * q) : 1, ox = v.x0 + si.l, oy = v.y0 + si.t, WH = (v.x1 - v.x0 - si.l - si.r) / u, HH = (v.y1 - v.y0 - si.t - si.b) / u;
    const pq = q / u, m = Math.max(8, 10 * pq), pz = PAUSE * pq, blink = Math.floor(K.t * 5) % 2, R = WH - m;
    stepCash();
    g.save(); g.translate(ox, oy); g.scale(u, u);
    // ---- top left: health (and armor), cash, the car you drive
    const x0 = 10 * pq + pz + 10, c1 = 8 * pq + pz / 2, hbw = P ? 128 : 168;
    gbar(g, x0 + 10, c1 - 8, hbw, 16, pl.hp / pl.max, pl.hp < pl.max * .3 && blink ? '#ff9a9a' : '#ff4a3d', '#c42a20');
    txt(g, '' + Math.max(0, Math.ceil(Math.min(pl.hp, 9999))), x0 + 4 + hbw, c1 + 1, HF(13), '#ffffff', 'right', 3);
    badge(g, x0 + 6, c1 - 1, 13, '#ff5a4a', '#b8231a'); heart(g, x0 + 6, c1, 7);
    if (pl.armor > 0) gbar(g, x0 + 26, c1 + 13, hbw * .7, 4, pl.armor / 100, '#8fd0ff', '#2c74d0');
    const c2 = c1 + (pl.armor > 0 ? 33 : 29);
    coin(g, x0 + 6, c2, 11, hudCash.pulse); txt(g, money(hudCash.v), x0 + 24, c2 + 1, HF(22), '#ffd23f', 'left', 5);
    let leftBot = c2 + 13;
    if (pl.car) { const c = pl.car, c3 = c2 + 25; g.font = HF(12); const nw = g.measureText(c.d.name.toUpperCase()).width; txt(g, c.d.name.toUpperCase(), x0, c3, HF(12), '#ffffff', 'left', 3);
      bar(g, x0 + nw + 10, c3 - 4, 62, 7, c.hp / c.max, c.hp < c.max * .3 ? '#ff8a3d' : '#e8ecf2'); leftBot = c3 + 9; }
    // ---- top right: stars (Zombie Town) or the wave (Endless Waves), then the gun
    let rightTop;
    if (GS.mode === 'zombie') { const z = GS.z;
      txt(g, z.wave ? 'WAVE ' + z.wave : 'GET READY', R, c1 - 4, HF(22), '#ffffff', 'right', 5);
      const n = GS.peds.length + z.left, sub = z.breakT > 0 ? (z.wave ? 'Next wave in ' : 'First wave in ') + Math.ceil(z.breakT) + 's' : boss ? 'BOSS FIGHT' : n + ' zombie' + (n === 1 ? '' : 's') + ' left';
      txt(g, sub, R, c1 + 15, z.breakT <= 0 && boss ? HF(12) : BF(12), boss && z.breakT <= 0 ? '#ff6a5a' : '#e8ecf2', 'right', 3); rightTop = c1 + 27;
      // between waves: a big countdown in the middle of the screen, each number popping in
      if (z.breakT > 0 && !pl.dead) { const n = Math.ceil(z.breakT), f = z.breakT - Math.floor(z.breakT) || 1, pop = 1 + Math.max(0, f - .75) * 1.6, cx = WH / 2, cy = HH * .5;
        txt(g, z.wave ? 'NEXT WAVE IN' : 'FIRST WAVE IN', cx, cy - 58, HF(24), '#e8ecf2', 'center', 5);
        g.save(); g.translate(cx, cy + 14); g.scale(pop, pop); g.globalAlpha = Math.min(1, .35 + f);
        txt(g, '' + n, 0, 0, HF(96), n <= 1 ? '#ff5a4a' : '#9be15d', 'center', 9); g.restore(); } }
    else { for (let k = 0; k < 5; k++) { const on = k < GS.stars, fl = on && !GS.seen && Math.floor(K.t * 3) % 2; star(g, R - 11 - (4 - k) * 24, c1, 10.5, on ? (fl ? '#fff5c0' : '#ffd23f') : 'rgba(20,22,28,.5)'); } rightTop = c1 + 17; }
    { const w = WBY[pl.weapon], am = pl.ammo[w.id], unl = GS.ramp && GS.ramp.rp.w === w.id, cw = 118, ch = 36, cx = R - cw;
      chip(g, cx, rightTop, cw, ch); g.fillStyle = 'rgba(214,222,236,.28)'; rrect(g, cx + 5, rightTop + 5, 56, ch - 10, 7); g.fill(); gunIconHud(g, w.id, cx + 32, rightTop + ch / 2, .72);
      const inf = unl || am === Infinity;
      const wn = w.name.toUpperCase(); g.font = HF(11); const fs = Math.max(7, Math.min(11, 11 * (cw - 70) / g.measureText(wn).width));   // long names shrink to stay clear of the gun picture
      txt(g, wn, R - 8, rightTop + (inf ? ch / 2 + 1 : 12), HF(fs), '#ffffff', 'right', 3);
      if (!inf) txt(g, '' + (am || 0), R - 8, rightTop + 25, HF(15), am === 0 ? '#ff6a5a' : '#ffd23f', 'right', 3); }
    const rightBot = rightTop + 36;
    // ---- the radar: small, in a corner
    const rr0 = touch ? 40 : 70, rcx = touch ? m + rr0 + 2 : m + rr0 + 4, rcy = touch ? leftBot + 10 + rr0 : HH - m - rr0 - 4, radBot = touch ? rcy + rr0 + 4 : 0;
    // ---- top centre: the score strip (kills, mayhem), the combo, a rampage, the boss
    const sw = 148, cw2 = sw / 2, combo = GS.combo >= 2, wide = WH / 2 - sw / 2 - 8 > x0 + 10 + hbw && WH / 2 + sw / 2 + (combo ? 44 : 8) < R - 128;
    const cx = wide || !touch || !P ? WH / 2 : (rcx + rr0 + 8 + R) / 2, sy = wide ? m * .6 : Math.max(leftBot, rightBot) + 8;
    { const rb = GS.kRec && GS.kBest > 0, x = cx - cw2;
      chip(g, x, sy, sw, 42, 12); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, sy + 8); g.lineTo(cx, sy + 34); g.stroke();
      txt(g, '' + GS.kills, x + cw2 / 2, sy + 17, HF(21), rb ? '#ffd23f' : '#ff5a4a', 'center', 4); txt(g, rb ? 'BEST!' : 'KILLS', x + cw2 / 2, sy + 33, HF(9), rb ? '#ffd23f' : '#ffb0a8', 'center', 2);
      txt(g, fmt(GS.mayhem), cx + cw2 / 2, sy + 17, HF(21), '#ffffff', 'center', 4); txt(g, 'MAYHEM', cx + cw2 / 2, sy + 33, HF(9), '#ffd23f', 'center', 2);
      if (combo) { const k = GS.comboT / 3.2; txt(g, 'x' + Math.min(GS.combo, 10), cx + cw2 + 6, sy + 20, HF(24), '#ffd23f', 'left', 5); g.fillStyle = '#14161c'; rrect(g, x + 10, sy + 40, sw - 20, 6, 3); g.fill(); g.fillStyle = '#ffd23f'; rrect(g, x + 11.5, sy + 41.5, Math.max(3, (sw - 23) * cl(k, 0, 1)), 3, 1.5); g.fill(); } }
    let cBot = sy + 48;
    if (GS.ramp) { const r = GS.ramp; txt(g, 'RAMPAGE  ' + r.n + '/' + r.rp.n + '  ·  ' + Math.ceil(r.t) + 's', cx, cBot + 12, HF(18), '#ff4d4d', 'center', 5); cBot += 26; }
    if (boss) { const bw = Math.min(P ? 250 : 360, (R - (touch && P ? rcx + rr0 + 8 : m)) - 16); txt(g, bo.name, cx, cBot + 11, HF(17), bo.act ? '#ffd23f' : '#ffffff', 'center', 5); bar(g, cx - bw / 2, cBot + 22, bw, 11, bo.hp / bo.max, bo.flash > 0 ? '#ffffff' : '#e0302a'); cBot += 40; }
    drawRadar(g, rcx, rcy, rr0);
    g.restore();
    // the mission card (87-meta-ui.js) goes under all that, then the big banners
    const cardY = Math.max(cBot, touch && P ? radBot : 0) + 6, cardK = oy + cardY * u;
    drawMetaHud(g, u, P, cardK - (P ? 132 * u : 0) - (boss ? 130 : 78) * u - (GS.ramp ? 26 * u : 0), v.y1 - 14 - si.b, bo);
    if (GS.banner) { const b = GS.banner, a = b.t < .15 ? b.t / .15 : b.t > 2.2 ? (2.6 - b.t) / .4 : 1, sc = (b.t < .15 ? 1.4 - b.t / .15 * .4 : 1) * u;
      g.save(); g.globalAlpha = a; g.translate(ox + WH * u / 2, cardK + (metaHudH() + (b.small ? 30 : 36)) * u); g.scale(sc, sc); g.font = HF(b.small ? 30 : 36); const bw = g.measureText(b.s).width, fit = Math.min(1, (WH * u - 30) / (bw * sc)); g.scale(fit, fit); txt(g, b.s, 0, 0, HF(b.small ? 30 : 36), b.c, 'center', 8); g.restore(); }
    const B = v.y1 - 14 - si.b, Rt = v.x1 - 16 - si.r;
    if (GS.msgT > 0) { g.save(); g.translate(ox + WH * u / 2, touch ? touchLayout().msgY : B - 120); g.scale(u, u); g.globalAlpha = Math.min(1, GS.msgT * 2); g.font = BF(17); const tw = g.measureText(GS.msg).width + 32; chip(g, -tw / 2, -18, tw, 36, 18); txt(g, GS.msg, 0, 1, BF(17), '#fff'); g.restore(); }
    // getting in a car: a hint
    if (!pl.car && !pl.dead && !touch) { for (const c of GS.cars) if (!c.dead && hyp(c.x - pl.x, c.y - pl.y) < carReach(c)) { txt(g, 'E: drive the ' + c.d.name, W2, B - 70, HF(20), '#ffffff', 'center', 5); break; } }
    if (GS.hurtT > 0) { GS.hurtT -= 1 / 60; g.fillStyle = 'rgba(200,0,0,' + GS.hurtT * .35 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    // items you carry (bought in the shop): keys on desktop, buttons on touch
    if (!touch && !pl.dead) { let ix = Rt; const it = ITEMS.filter(q => q.id !== 'bribe' || GS.mode === 'city').map(q => [q.key, q.name, S.items[q.id] || 0, q.ic]); if (S.ride) it.push(['C', 'Ride', GS.rideCd > 0 ? Math.ceil(GS.rideCd) + 's' : 'ready', 'car']);
      for (let k = it.length - 1; k >= 0; k--) { const [key, nm, n] = it[k], w = 108; ix -= w + 8; g.globalAlpha = n === 0 ? .5 : 1; chip(g, ix, B - 44, w, 38, 10); g.fillStyle = '#ffd23f'; rrect(g, ix + 6, B - 38, 26, 26, 7); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 2; g.stroke(); txt(g, key, ix + 19, B - 24, HF(16), '#14161c'); txt(g, nm, ix + 40, B - 32, BF(11), '#cfd5df', 'left'); txt(g, '' + (typeof n === 'number' ? 'x' + n : n), ix + 40, B - 17, HF(14), '#fff', 'left'); g.globalAlpha = 1; } }
    if (touch) drawTouch(g);
    if (GS.wasted) { const k = Math.min(1, GS.wasted / .8); g.fillStyle = 'rgba(60,0,0,' + k * .45 + ')'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); g.save(); g.translate(W2, H2); g.scale(1 + (1 - k) * .6, 1 + (1 - k) * .6); g.globalAlpha = k; txt(g, 'WASTED', 0, 0, HF(110), '#d8231e', 'center', 12); g.restore(); }
  }

  /* ---------- touch controls ---------- */
  // the phone's notch and home bar, in kit units (read from the CSS safe-area insets)
  let safeEl = null, safeC = null, safeK = '';
  function safeIn() {
    // (read again every second too: the Android app's shell can report its insets a moment after the page starts)
    const key = innerWidth + 'x' + innerHeight + ':' + Math.floor(performance.now() / 1000); if (safeC && safeK === key) return safeC;
    if (!safeEl) { safeEl = document.createElement('div'); const e = s => `max(env(safe-area-inset-${s}, 0px), var(--safe-area-inset-${s}, 0px))`; safeEl.style.cssText = `position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:${e('top')} ${e('right')} ${e('bottom')} ${e('left')}`; document.body.appendChild(safeEl); }
    const cs = getComputedStyle(safeEl), v = K.view, q = (v.x1 - v.x0) / innerWidth, n = s => (parseFloat(s) || 0) * q;
    safeK = key; return safeC = { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
  }
  const isTall = () => innerHeight > innerWidth * 1.1;
  function touchLayout() {
    const v = K.view, s = safeIn(), x0 = v.x0 + s.l, x1 = v.x1 - s.r, y1 = v.y1 - s.b, y0 = v.y0 + s.t;
    if (isTall()) { const q = (v.x1 - v.x0) / innerWidth, c = Math.min(1.15, innerWidth / 390), u = q * c;   // u: kit units per (scaled) screen pixel
      // a big red fire button low on the right, the car button just above it, the rest in an arc to its left;
      // the framed panel across the bottom is where you drag to move (a drag anywhere else outside the buttons moves you too)
      const fx = x1 - 62 * u, fy = y1 - 120 * u, at = (deg, d, r) => { const a = deg * Math.PI / 180; return [fx + Math.cos(a) * d * u, fy - Math.sin(a) * d * u, r * u]; };
      const ph = Math.min((y1 - y0) * .44, 400 * u);
      return { homeL: [x0 + (x1 - x0) * .3, y1 - ph * .52], homeR: [fx, fy], R: 44 * u, fireR: 44 * u,
        car: at(78, 82, 25), brake: at(165, 92, 26), ride: at(165, 92, 26), item: at(122, 92, 23),
        pad: [x0 + 6 * u, y1 - ph - 8 * u, x1 - x0 - 12 * u, ph], lab: 15 * u, msgY: y1 - ph - 40 * u };
    }
    const fx = x1 - 170, fy = y1 - 170, at = (deg, d, r) => { const a = deg * Math.PI / 180; return [fx + Math.cos(a) * d, fy - Math.sin(a) * d, r]; };
    const pw = Math.min((x1 - x0) * .42, 760), ph = Math.min((y1 - y0) * .56, 560);
    return { homeL: [x0 + 16 + pw / 2, y1 - 16 - ph * .5], homeR: [fx, fy], R: 74, fireR: 74, car: at(78, 140, 42), brake: at(165, 152, 44), ride: at(165, 152, 44), item: at(122, 152, 38),
      pad: [x0 + 12, y1 - 12 - ph, pw, ph], lab: 24, msgY: y1 - 470 };
  }
  // a pointing hand with arrows: "drag here"
  function dragIcon(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
    const arrow = (dx, dy) => { g.beginPath(); g.moveTo(dx * 14, dy * 14); g.lineTo(dx * 40, dy * 40); g.stroke(); g.beginPath(); g.moveTo(dx * 46 , dy * 46); g.lineTo(dx * 36 - dy * 7, dy * 36 - dx * 7); g.lineTo(dx * 36 + dy * 7, dy * 36 + dx * 7); g.closePath(); g.fill(); };
    arrow(0, -1); arrow(-1, 0); arrow(1, 0);
    // the hand: a raised finger and a fist
    g.fillStyle = 'rgba(20,22,28,.35)'; g.beginPath(); g.moveTo(-4, 26); g.lineTo(-4, 4); g.arc(0, 4, 4, Math.PI, 0); g.lineTo(4, 18); g.lineTo(12, 18); g.quadraticCurveTo(18, 19, 18, 26); g.lineTo(18, 40); g.quadraticCurveTo(18, 52, 6, 52); g.lineTo(-4, 52); g.quadraticCurveTo(-14, 52, -16, 42); g.lineTo(-18, 32); g.quadraticCurveTo(-18, 27, -12, 28); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(4, 26); g.lineTo(4, 32); g.moveTo(11, 26); g.lineTo(11, 32); g.stroke();
    g.restore();
  }
  // a car seen from the side: body, cabin, two windows and two wheels in one dark silhouette (the windows and hubcaps in col)
  function carSide(g, x, y, r, col) {
    g.save(); g.translate(x, y + r * .06); const u = r / 38; g.scale(u, u); g.fillStyle = '#14161c';
    g.beginPath(); g.moveTo(-29, 5); g.lineTo(-29, -3); g.quadraticCurveTo(-28, -8, -22, -9); g.lineTo(-13, -10); g.lineTo(-6, -19); g.quadraticCurveTo(-4, -21, 0, -21);
    g.lineTo(9, -21); g.quadraticCurveTo(13, -21, 15, -18); g.lineTo(21, -10); g.lineTo(25, -9); g.quadraticCurveTo(29, -8, 29, -3); g.lineTo(29, 5); g.closePath(); g.fill();
    g.fillStyle = col;
    g.beginPath(); g.moveTo(-10, -10.5); g.lineTo(-4.5, -17.5); g.quadraticCurveTo(-3.5, -18.5, -1.5, -18.5); g.lineTo(2, -18.5); g.lineTo(2, -10.5); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(4.5, -10.5); g.lineTo(4.5, -18.5); g.lineTo(9, -18.5); g.quadraticCurveTo(11.5, -18.5, 12.5, -17); g.lineTo(17, -10.5); g.closePath(); g.fill();
    for (const wx of [-16, 16]) { g.fillStyle = '#14161c'; g.beginPath(); g.arc(wx, 5, 8, 0, TAU); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(wx, 5, 3.4, 0, TAU); g.fill(); }
    g.fillStyle = '#fff3b0'; g.fillRect(26, -6, 3, 3);
    g.restore();
  }
  let moveSeen = false;   // the move hint shows until the first touch to move (remembered in the save: S.tipMove)
  function drawTouch(g) {
    const t = GS.tin, L = touchLayout(), SR = L.R, k = L.lab / 24, pl = GS.pl;
    // a first-time hint: a light outline over the bottom of the screen with "drag here", until the first time you touch
    // to move (then it is gone for good). There is no fixed move stick: the stick is wherever your thumb lands, and it is
    // only drawn while you drag
    if (t.L && !moveSeen) { moveSeen = true; if (!S.tipMove) { S.tipMove = 1; persist(); } }
    if (!moveSeen && S.tipMove) moveSeen = true;
    if (!moveSeen && !pl.car) { const [px, py, pw, ph] = L.pad, rad = 26 * k * 1.6;
      g.save(); g.setLineDash([14 * k, 10 * k]); rrect(g, px, py, pw, ph, rad); g.strokeStyle = 'rgba(20,22,28,.35)'; g.lineWidth = 5 * k; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.5 * k; g.stroke(); g.restore();
      const [hx, hy] = L.homeL; dragIcon(g, hx, hy - 34 * k * 1.6, k * 1.25);
      txt(g, 'DRAG ANYWHERE HERE', hx, hy + 36 * k * 1.6, HF(19 * k * 1.3), '#ffffff', 'center', 5); txt(g, 'TO MOVE', hx, hy + 58 * k * 1.6, HF(19 * k * 1.3), '#ffffff', 'center', 5); }
    // the floating move stick, only while a thumb is down on it: a faint ring where the drag started and a knob under the thumb
    if (t.L) { const tq = Math.max(1, (K.view.x1 - K.view.x0) / innerWidth / 2), rr = 90 * tq, dx = t.L.x - t.L.sx, dy = t.L.y - t.L.sy, d = hyp(dx, dy), f = d > rr ? rr / d : 1, kx = t.L.sx + dx * f, ky = t.L.sy + dy * f;
      g.globalAlpha = .55; g.strokeStyle = '#14161c'; g.lineWidth = 7 * tq; g.beginPath(); g.arc(t.L.sx, t.L.sy, rr, 0, TAU); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 3 * tq; g.stroke();
      g.globalAlpha = .7; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(kx, ky, rr * .42, 0, TAU); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 4 * tq; g.stroke(); g.globalAlpha = 1; }
    // a phone-game button: soft shadow, dark outline, glossy face, thick white ring, a white icon; squash + flash when tapped
    const tap = GS.tap && K.t - GS.tap.t0 < .18 ? { k: GS.tap.k, t: .18 - (K.t - GS.tap.t0) } : null;
    const btn = (key, p, c1, c2, icon, count, dim, pulse) => {
      const [x, y0, r0] = p, hit = tap && tap.k === key, y = y0 + (hit ? 3 * k : 0), r = r0 * (pulse ? 1 + Math.sin(K.t * 8) * .05 : 1) * (hit ? .92 : 1);
      g.globalAlpha = dim ? .6 : 1;
      if (pulse) { g.globalAlpha = .3 + Math.sin(K.t * 8) * .12; g.fillStyle = c1; g.beginPath(); g.arc(x, y, r * 1.35, 0, TAU); g.fill(); g.globalAlpha = 1; }
      g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x, y0 + r0 * .95, r0 * .95, r0 * .3, 0, 0, TAU); g.fill();
      badge(g, x, y, r, c1, c2); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(3 * k, r * .09); g.beginPath(); g.arc(x, y - 1, r - g.lineWidth / 2, 0, TAU); g.stroke();
      icon(x, y - 1, r);
      if (hit) { g.globalAlpha = tap.t / .18 * .45; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y - 1, r, 0, TAU); g.fill(); g.globalAlpha = dim ? .6 : 1; }
      if (count !== undefined) { const bx = x + r * .74, by = y - r * .74; badge(g, bx, by, 10 * k, '#ffe36a', '#e0a81c'); txt(g, '' + count, bx, by + 1, HF(13 * k), '#14161c', 'center', 0); }
      g.globalAlpha = 1;
    };
    const W = '#ffffff', D = '#14161c';
    // FIRE: a big red button with a crosshair; hold it to shoot the nearest zombie, drag from it to aim
    { const [fx, fy] = L.homeR, fr = L.fireR, s = t.R;
      if (s) { g.globalAlpha = .45; g.fillStyle = 'rgba(16,18,24,.7)'; g.beginPath(); g.arc(fx, fy, fr * 1.7, 0, TAU); g.fill(); g.strokeStyle = W; g.lineWidth = 3 * k; g.stroke(); g.globalAlpha = 1; }
      const dx = s ? cl(s.x - s.sx, -fr * .9, fr * .9) : 0, dy = s ? cl(s.y - s.sy, -fr * .9, fr * .9) : 0;
      btn('fire', [fx + dx, fy + dy, fr], s ? '#ff8a7a' : '#ff5a4a', '#c42018', (x, y, r) => {
        g.strokeStyle = W; g.lineWidth = r * .09; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * .38, 0, TAU); g.stroke();
        for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.beginPath(); g.moveTo(x + ax * r * .16, y + ay * r * .16); g.lineTo(x + ax * r * .6, y + ay * r * .6); g.stroke(); }
        g.lineCap = 'butt'; g.fillStyle = W; g.beginPath(); g.arc(x, y, r * .06, 0, TAU); g.fill();
      }); }
    const nearCar = pl.car || GS.cars.some(c => !c.dead && hyp(c.x - pl.x, c.y - pl.y) < carReach(c));
    // car: red with a dark car on it (get in), orange with an arrow out while driving
    btn('car', L.car, pl.car ? '#ff9a3a' : '#ff5a4a', pl.car ? '#c0601a' : '#c42018', (x, y, r) => {
      carSide(g, x, y, r, pl.car ? '#ffb877' : '#ff9a8e');
      // driving: a small white badge with an arrow out of the car
      if (pl.car) { const bx = x + r * .72, by = y - r * .72, br = r * .3; badge(g, bx, by, br, '#ffffff', '#dfe4ec'); g.fillStyle = '#c0601a'; g.beginPath(); g.moveTo(bx, by - br * .62); g.lineTo(bx + br * .55, by); g.lineTo(bx + br * .2, by); g.lineTo(bx + br * .2, by + br * .55); g.lineTo(bx - br * .2, by + br * .55); g.lineTo(bx - br * .2, by); g.lineTo(bx - br * .55, by); g.closePath(); g.fill(); }
    }, undefined, !nearCar, nearCar && !pl.car);
    // no STOP (handbrake) or call-your-ride buttons: driving steers with the left stick, and your ride is parked by you at the start of a run
    const nd = S.items.bribe || 0;
    if (nd > 0 && GS.mode === 'city') btn('item', L.item, GS.stars ? '#4dd2ff' : '#5a6274', GS.stars ? '#1a7fb8' : '#262a33', (x, y, r) => {
      g.fillStyle = W; g.fillRect(x - r * .42, y - r * .16, r * .2, r * .32); g.beginPath(); g.moveTo(x - r * .22, y - r * .16); g.lineTo(x + r * .02, y - r * .38); g.lineTo(x + r * .02, y + r * .38); g.lineTo(x - r * .22, y + r * .16); g.closePath(); g.fill();
      g.strokeStyle = W; g.lineWidth = r * .08; for (let n = 1; n <= 2; n++) { g.beginPath(); g.arc(x + r * .05, y, r * .2 * n, -.7, .7); g.stroke(); }
    }, nd, !GS.stars);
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
  function carIcon(g, type, x, y, s, paint) {
    const d = CARS[type]; g.save(); g.translate(x, y); g.scale(s, s); const L = d.len * .9, Wd = d.wid * .9;
    if (d.x3) { g.scale(.9, .9); const ok = carIconX(g, type, d, paint); if (ok) { g.restore(); return; } g.scale(1 / .9, 1 / .9); }   // the big garage's own shapes (77b-cars-x.js)
    g.fillStyle = '#14161c'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(a * L * .3 - 5, b * Wd / 2 - (b > 0 ? 1 : 4), 10, 5);
    g.fillStyle = paint || d.cols[0]; rrect(g, -L / 2, -Wd / 2, L, Wd, 6); g.fill(); g.strokeStyle = '#14161c'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(40,70,100,.85)'; rrect(g, -L * .08, -Wd / 2 + 4, L * .3, Wd - 8, 3); g.fill();
    if (d.cop) { g.fillStyle = '#ff3a3a'; g.fillRect(-2, -Wd / 2 + 3, 4, Wd / 2 - 3); g.fillStyle = '#3a8bff'; g.fillRect(-2, 0, 4, Wd / 2 - 3); }
    if (d.stripe) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-L / 2 + 2, -2, L - 4, 4); }
    g.restore();
  }


