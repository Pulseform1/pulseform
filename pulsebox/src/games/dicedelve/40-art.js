  /* ---------- drawing helpers for the soft drawings that get crunched into sprites (in stage pixels) ---------- */
  const ell = (x, cx, cy, rx, ry, c, rot = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); x.fill(); };
  const rb = (x, X, Y, w, h, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
  const sk = (x, pts, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); };
  const fp = (x, pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); };
  const vg = (x, y0, y1, c, a = .35, b = -.4) => { const q = x.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, shade(c, a)); q.addColorStop(1, shade(c, b)); return q; };
  const dt2 = (x, X, Y, c, s = 1, s2) => { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), s, s2 || s); };
  function crownArt(x, cx, cy, w, gem) { fp(x, [[cx - w, cy + 2], [cx - w, cy - 4], [cx - w * .45, cy - 1], [cx, cy - 6], [cx + w * .45, cy - 1], [cx + w, cy - 4], [cx + w, cy + 2]], '#ffd23f'); dt2(x, cx - 1, cy - 2, gem || '#ff3a3a', 2); dt2(x, cx - w + 1, cy, '#7ad8ff'); dt2(x, cx + w - 2, cy, '#7ad8ff'); }
  /* ---------- the hero ---------- */
  // poses: sword angle, where the sword hand is, a lean, the shield brought forward, lying down
  const HPOSE = { run: { sw: -.5, hx: 10, hy: -21, lean: 3 }, crouch: { sw: -2.3, hx: 0, hy: -27, lean: -2, by: 3 }, kneel: { sw: -.3, hx: 10, hy: -13, lean: -1, by: 5 }, idle: { sw: -1.05, hx: 9, hy: -19 }, guard: { sw: -1.05, hx: 9, hy: -19, guard: 1 }, wind: { sw: -2.5, hx: 2, hy: -30, lean: -1 }, slash: { sw: .55, hx: 11, hy: -21, lean: 2, smear: 1 }, follow: { sw: .25, hx: 10, hy: -19, lean: 1 },
    cast: { sw: -.12, hx: 12, hy: -24, lean: 1 }, raise: { sw: -1.57, hx: 7, hy: -33 }, hurt: { sw: -.7, hx: 7, hy: -19, lean: -2 }, win: { sw: -1.57, hx: 7, hy: -35 }, dead: { sw: -1.05, hx: 9, hy: -19, down: 1 } };
  const HS = 1.25;
  let castC = '#ffffff';
  function heroArt(x, o) {
    const A = S.armor, steel = A.body ? RARC[A.body.r] : '#a8a0a0', helm = A.head ? RARC[A.head.r] : '#b8b8c8', boot = A.feet ? RARC[A.feet.r] : '#7a5a3e', cape = '#b8322a', lining = '#4a1424', tab = '#2a3a8a', gold = '#ffd23f', L = o.lean || 0, cf = o.cf || 0, dk = shade(steel, -.45), lt = shade(steel, .45);
    x.save(); x.scale(HS, HS); if (o.down) { x.translate(20, 0); x.rotate(-Math.PI / 2); }
    const lf = o.lf || 0, run = o.run, by = (o.by || 0) + (o.breath ? [0, 0, 1, 1][lf] : 0) + (run != null ? [0, -1, 0, -1][run] : 0), sw0 = o.sw + (o.breath ? [0, .04, .08, .04][lf] : 0), wind = run != null ? 4 : 0;
    // the cape: red outside, dark lining, a ragged hem that streams back when running
    x.save(); x.translate(0, by);
    fp(x, [[-3 + L, -29], [-10 + L, -24], [-16 - cf - wind, -8 - wind], [-13 - cf * .5 - wind, -4 - wind * .5], [-10, -6], [-7, -2], [-4 + L, -12], [3 + L, -26]], lining);
    fp(x, [[-1 + L, -29], [-8 + L, -23], [-13 - cf - wind, -9 - wind], [-11 - wind * .6, -5 - wind * .4], [-8, -7], [-5 + L, -14], [3 + L, -26]], cape);
    x.restore();
    // legs: thigh plates, knee cops, greaves and boots
    if (!o.bust) { const G = run != null ? [[-3, 2, 3, 0], [0, 0, 0, 1], [3, 0, -3, 2], [0, 1, 0, 0]][run] : o.by >= 3 ? [-2, 0, 2, 0] : [0, 0, 0, 0], kn = o.by >= 3 ? 3 : 0;
      for (const [lx, lift, c2] of [[2 + G[2], G[3], dk], [-5 + G[0], G[1], steel]]) { rb(x, lx, -14 + kn - lift, 4, 7 - kn, c2, 1); ell(x, lx + 2, -7 + kn - lift, 2.4, 2, lt); rb(x, lx, -7 - lift, 4, 4, c2); rb(x, lx - 1, -4 - lift, 7, 4, boot, 1); dt2(x, lx - 1, -4 - lift, shade(boot, .35), 7, 1); } }
    x.translate(0, by); o = Object.assign({}, o, { sw: sw0 });
    if (o.smear) { x.save(); x.translate(4 + L, -24); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(0, 0, 28, -2.7, .7); x.arc(0, 0, 19, .7, -2.7, true); x.closePath(); x.fill(); x.fillStyle = '#ffd8c0'; x.beginPath(); x.arc(0, 0, 21, -2.4, .6); x.arc(0, 0, 18, .6, -2.4, true); x.closePath(); x.fill(); x.restore(); }
    // hip plates and the breastplate, a blue tabard with a gold die on it, a belt
    fp(x, [[-7 + L, -15], [-8 + L, -10], [-3 + L, -10], [-2 + L, -15]], dk); fp(x, [[3 + L, -15], [3 + L, -10], [8 + L, -10], [7 + L, -15]], dk);
    const tg = x.createLinearGradient(-7, -30, 8, -12); tg.addColorStop(0, lt); tg.addColorStop(1, shade(steel, -.35)); fp(x, [[-7 + L, -29], [8 + L, -29], [7 + L, -15], [-6 + L, -15]], tg);
    rb(x, -3 + L, -27, 7, 16, tab); fp(x, [[-3 + L, -11], [4 + L, -11], [.5 + L, -8]], tab); rb(x, -1.5 + L, -24, 4, 4, '#f4ecdc'); dt2(x, -1 + L, -24, '#120a18'); dt2(x, 1 + L, -22, '#120a18'); dt2(x, L, -23, gold);
    rb(x, -7 + L, -16, 15, 2.4, '#5a3a22'); rb(x, -1 + L, -16.4, 3, 3, gold); rb(x, 5 + L, -15, 2, 3, '#7a5032');
    rb(x, -5 + L, -31, 11, 3, dk, 1);
    // shoulders: layered plates
    ell(x, 6 + L, -28, 4, 3, dk); for (const [yy, rr2, c2] of [[-28, 5.5, steel], [-27, 4.6, lt], [-26, 4, steel]]) ell(x, -4 + L, yy, rr2, rr2 * .62, c2); sk(x, [[-9 + L, -27], [1 + L, -27]], dk, .8);
    // the shield: a heater with a rim and the die emblem
    const sx = -10 + L + (o.guard ? 10 : 0), sy = -26 - (o.guard ? 2 : 0);
    fp(x, [[sx, sy], [sx + 10, sy], [sx + 10, sy + 8], [sx + 5, sy + 14], [sx, sy + 8]], lt); fp(x, [[sx + 1, sy + 1], [sx + 9, sy + 1], [sx + 9, sy + 7.6], [sx + 5, sy + 12.6], [sx + 1, sy + 7.6]], '#22306e');
    fp(x, [[sx + 1, sy + 1], [sx + 5, sy + 1], [sx + 5, sy + 12.6], [sx + 1, sy + 7.6]], '#33449a'); rb(x, sx + 3, sy + 3.5, 4.4, 4.4, gold); dt2(x, sx + 4, sy + 4.5, '#120a18'); dt2(x, sx + 6, sy + 6.5, '#120a18');
    // the great helm: crest ridge, T visor with burning eyes, breathing holes, rim; a long plume
    fp(x, [[L, -43], [-7 + L, -49], [-14 + L - cf, -44 - wind * .5], [-12 + L - cf, -41], [-6 + L, -43.5], [-1 + L, -40]], shade(cape, -.2)); fp(x, [[L, -43], [-6 + L, -48], [-11 + L - cf, -44], [-5 + L, -44], [-1 + L, -41]], cape);
    const hg = x.createLinearGradient(0, -45, 0, -29); hg.addColorStop(0, shade(helm, .45)); hg.addColorStop(1, shade(helm, -.4)); rb(x, -6 + L, -44, 14, 15, hg, 4);
    rb(x, -1 + L, -45, 4, 15, shade(helm, .55), 1); rb(x, -6 + L, -31, 14, 2.4, shade(helm, -.45), 1);
    rb(x, 0 + L, -39, 9, 2.2, '#0c0610'); rb(x, 3.5 + L, -39, 2, 6, '#0c0610'); dt2(x, 1 + L, -38.6, '#ffe23a', 2, 1); dt2(x, 6 + L, -38.6, '#ffe23a', 2, 1);
    for (const [hx2, hy2] of [[6, -34], [6, -32.5], [4.5, -33.5]]) dt2(x, hx2 + L, hy2, '#2a2030');
    // the sword arm, a gauntlet, the sword: fuller, curved guard, wrapped grip, a gem in the pommel
    sk(x, [[4 + L, -26], [o.hx + L, o.hy]], dk, 3.2); ell(x, o.hx + L, o.hy, 2.4, 2.2, lt);
    x.save(); x.translate(o.hx + L, o.hy); x.rotate(o.sw);
    rb(x, -4, -1.3, 4, 2.6, '#5a3a2a'); ell(x, -4.8, 0, 1.6, 1.6, '#ff3a5a');
    fp(x, [[.4, -4], [2.2, -3.4], [2.2, 3.4], [.4, 4], [1.2, 0]], gold);
    rb(x, 2, -1.4, 19, 2.8, '#eef4fa'); rb(x, 3, -.3, 17, .9, '#9aa8c0'); rb(x, 2, .9, 19, .6, '#c8d0dc'); fp(x, [[21, -1.4], [25, 0], [21, 1.4]], '#eef4fa');
    if (o.glow) { ell(x, 23, 0, 3.6, 3.6, o.glow); ell(x, 23, 0, 1.7, 1.7, '#ffffff'); }
    x.restore(); x.restore();
  }
  function heroPose() {
    const k = hA.k, f = Math.min(1, hA.t / hA.d); if (hA.hold) return hA.hold;
    if (k === 'dead') return hA.t < .35 ? 'kneel' : 'dead';
    if (k === 'slash') return f < .14 ? 'crouch' : f < .4 ? 'run' : f < .64 ? 'slash' : 'follow';
    if (Math.abs(hxV) > 250 && k !== 'rush' && k !== 'hurt') return 'run';
    if (k === 'rush') return f < .45 ? 'raise' : 'slash';
    if (HPOSE[k] && k !== 'idle') return k;
    return mode === 'combat' && C && C.pblk > 0 ? 'guard' : 'idle';
  }
  const heroFrame = pose => pose === 'run' ? Math.floor(t * 12) % 4 : pose === 'idle' || pose === 'guard' ? Math.floor(t * 3.2) % 4 : 0;
  function heroSprite(pose, white, sol, cfO, glowO, lfO) {
    const A = S.armor, cf = cfO != null ? cfO : Math.floor(t * 6) % 3, lf = lfO != null ? lfO : heroFrame(pose), glow = glowO != null ? glowO : pose === 'cast' ? castC : '', key = `h|${pose}|${cf}|${lf}|${white ? 1 : 0}|${sol || ''}|${glow}|${A.body ? A.body.r : -1}${A.head ? A.head.r : -1}${A.feet ? A.feet.r : -1}`;
    return sprite(key, 84, 72, x => { x.translate(38, 66); heroArt(x, Object.assign({ cf, glow, lf, breath: pose === 'idle' || pose === 'guard', run: pose === 'run' ? lf : null }, HPOSE[pose])); }, { white, solid: sol });
  }
  // a shadow under anything standing: a dithered oval
  function shadow(cx, cy, rx, ry = 2) { p.fillStyle = dp('#000000', 10); for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - y * y / (ry * ry + .3)))); p.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } }
  function drawHero(wx, wy) {
    const pose = heroPose(), sx = Math.round(wx / U), bob = 0, hop = pose === 'win' ? -Math.abs(Math.round(Math.sin(t * 9) * 2)) : hA.k === 'rush' && hA.t < 1.1 ? -Math.round(Math.sin(Math.min(1, hA.t / 1.1) * Math.PI) * 8) : 0, sy = Math.round(wy / U);
    shadow(sx, sy, 10, 2);
    if (Math.abs(hxV) > 500) for (let i = 2; i >= 1; i--) { const gh = heroSprite(pose, false, i === 1 ? '#7ad8ff' : '#3a6aa8'); p.globalAlpha = .55; p.drawImage(gh, sx - 38 - Math.round(hxV / U * .03 * i), sy - 66 + bob + hop); p.globalAlpha = 1; }
    p.drawImage(heroSprite(pose, heroHit > .12), sx - 38, sy - 66 + bob + hop);
  }
  /* ---------- the monsters ---------- */
  // how tall each kind stands, in stage pixels at normal size (for where its words and effects go)
  const TOP = { skel: 40, rat: 16, ghoul: 30, robe: 33, witch: 45, priest: 46, shroom: 33, puff: 25, brute: 37, bat: 34, imp: 35, beast: 31, golem: 37, yeti: 42, wraith: 42, shard: 34, wyrm: 41, eye: 34, knight: 45, worm: 35 };
  const mh = e => e.boss && BOSSH[e.k] ? BOSSH[e.k] * U : (TOP[e.sh] || 36) * e.sz * U;
  function monArt(x, e, fr) {
    const sh = e.sh, c = e.c, d = shade(c, -.38), boss = e.boss;
    if (sh === 'skel') { const jaw = fr % 2;
      if (boss) fp(x, [[-5, -27], [9, -27], [14 - jaw, -2], [6, 0], [-2, -3]], '#5a1a6a');
      sk(x, [[-3, -12], [-4, -6], [-5, -1]], c, 2); sk(x, [[3, -12], [4, -6], [5, -1]], c, 2); rb(x, -7, -2, 4, 2, c); rb(x, 3, -2, 4, 2, c); rb(x, -4, -15, 9, 3, c, 1); sk(x, [[0, -14], [0, -25]], c, 2);
      for (let i = 0; i < 3; i++) { const yy = -23 + i * 3; x.strokeStyle = c; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-6, yy + 1); x.quadraticCurveTo(0, yy - 1.5, 6, yy + 1); x.stroke(); }
      sk(x, [[-7, -25], [7, -25]], c, 2); sk(x, [[7, -25], [8, -18], [7, -12]], d, 2); sk(x, [[-7, -25], [-10, -19], [-14, -17]], c, 2);
      x.save(); x.translate(-14, -17); x.rotate(-2.2 + (fr % 2) * .08); rb(x, 0, -1.2, boss ? 26 : 14, 2.4, boss ? '#d8dce8' : '#a89a84'); rb(x, -1, -3, 2, 6, boss ? '#ffd23f' : '#7a5a2a'); x.restore();
      ell(x, 0, -32, 6, 6, c); rb(x, -4, -28 + jaw, 8, 3, c, 1); ell(x, -3, -32, 1.8, 2, '#120a18'); ell(x, 2.5, -32, 1.8, 2, '#120a18'); dt2(x, -3, -32, boss ? '#ff3a3a' : '#ffd23f'); dt2(x, 2, -32, boss ? '#ff3a3a' : '#ffd23f'); dt2(x, -1, -29, '#120a18');
      if (boss) crownArt(x, 0, -39, 7); }
    else if (sh === 'rat') { const one = (ox, oy, s, ph) => { x.save(); x.translate(ox, oy + ((fr + ph) % 2 ? -1 : 0)); x.scale(s, s);
        sk(x, [[6, -2], [11, -5], [13, -9]], shade(c, -.2), 1.4); ell(x, 1, -4, 7, 4.5, vg(x, -9, 0, c)); ell(x, -6, -5, 4, 3.2, shade(c, .1)); fp(x, [[-9, -6.5], [-12.5, -4], [-9, -3]], shade(c, .1)); dt2(x, -13, -5, '#ff8aa0');
        ell(x, -4, -8.5, 1.9, 1.9, shade(c, -.15)); dt2(x, -4, -9, '#ff8aa0'); dt2(x, -8, -6, '#ff3a3a'); rb(x, -4, -1, 2, 1.5, d); rb(x, 3, -1, 2, 1.5, d); x.restore(); };
      one(10, -6, .8, 1); one(0, 0, 1, 0); one(-10, 1, .85, 1); }
    else if (sh === 'ghoul') {
      sk(x, [[2, -11], [5, -6], [3, 0]], d, 3); sk(x, [[-2, -11], [-5, -6], [-4, 0]], c, 3); rb(x, -5, -13, 10, 4, '#5a4030', 1);
      x.save(); x.translate(0, -18); x.rotate(-.35); ell(x, 0, 0, 6, 8, vg(x, -8, 8, c)); x.restore();
      for (let i = 0; i < 3; i++) dt2(x, 3 + i, -23 + i * 3, shade(c, .3), 2);
      sk(x, [[2, -21], [-2, -14], [-6, -8]], d, 2); sk(x, [[-3, -22], [-9, -15], [-12, -7 + (fr % 2)]], c, 2.4); sk(x, [[-12, -7], [-15, -5]], '#e8e0cc', 1.2); sk(x, [[-12, -7], [-14, -3]], '#e8e0cc', 1.2);
      ell(x, -7, -24, 4.5, 4, c); ell(x, -9, -22, 2.2, 1.5, '#2a0a0a'); dt2(x, -10, -23, '#ffffff'); dt2(x, -9, -26, '#ffe23a', 2, 1); dt2(x, -6, -26, '#ffe23a'); }
    else if (sh === 'robe' || sh === 'witch' || sh === 'priest') {
      if (sh !== 'robe') { sk(x, [[-12, 0], [-12, -36]], '#6a4a2a', 1.8); if (sh === 'witch') { ell(x, -12, -38, 2.6, 3.6, '#ffd23f'); ell(x, -12, -37, 1.5, 2, '#ff6a2a'); } else { ell(x, -12, -38, 3, 3, '#b07aff'); dt2(x, -13, -39, '#ffffff'); } }
      fp(x, [[-1, -31], [9, 0], [-11, 0]], vg(x, -31, 0, c)); rb(x, -10, -3, 19, 1.4, '#ffd23f');
      ell(x, -1, -27, 6, 6, d); ell(x, -3, -26, 3.6, 3.1, '#0c0612'); dt2(x, -5, -27, '#ffe23a'); dt2(x, -2, -27, '#ffe23a');
      sk(x, [[-2, -20], [-8, -15]], d, 3);
      if (sh === 'robe') { ell(x, -10, -17 - (fr % 2), 2.6, 2.6, '#ffb43a'); ell(x, -10, -17 - (fr % 2), 1.3, 1.3, '#fff6c8'); }
      if (sh === 'witch') { fp(x, [[-9, -31], [7, -31], [2, -36], [4, -44 + (fr % 2)], [-3, -35]], '#2a1a2a'); rb(x, -10, -32, 17, 2, '#2a1a2a'); rb(x, -5, -34, 7, 1.2, '#ff8a3a'); }
      if (sh === 'priest') { fp(x, [[-6, -32], [4, -32], [2, -42], [-1, -46], [-4, -42]], '#e8dcc0'); rb(x, -2, -42, 1.6, 8, '#ffd23f'); rb(x, -4, -39, 5, 1.6, '#ffd23f'); } }
    else if (sh === 'shroom') {
      if (boss) for (const [ox, oy, s] of [[12, 0, .45], [-13, 0, .4], [16, -2, .3]]) { rb(x, ox - 1, oy - 6 * s * 2, 2.4, 6 * s * 2, '#e8dcc0'); x.fillStyle = shade(c, .1); x.beginPath(); x.ellipse(ox, oy - 6 * s * 2, 8 * s, 7 * s, 0, Math.PI, 0); x.fill(); }
      rb(x, -5, -1.5, 4, 2, '#c8b898'); rb(x, 2, -1.5, 4, 2, '#c8b898'); rb(x, -5, -19, 10, 18, vg(x, -19, 0, '#e8dcc0', .2, -.3), 4);
      dt2(x, -4, -13, '#120a18', 2); dt2(x, 0, -13, '#120a18', 2); dt2(x, -4, -13, '#ffffff'); rb(x, -3, -9, 3, 1.2, '#5a3a2a'); sk(x, [[-5, -11], [-8, -8 + (fr % 2)]], '#e8dcc0', 2);
      x.fillStyle = vg(x, -32, -18, c); x.beginPath(); x.ellipse(0, -20, 12, 11, 0, Math.PI, 0); x.lineTo(12, -19); x.quadraticCurveTo(0, -15.5, -12, -19); x.closePath(); x.fill();
      ell(x, 0, -19, 10, 1.6, shade(c, -.45)); for (const [sx2, sy2, r] of [[-6, -26, 2], [2, -29, 1.7], [6, -23, 1.9], [-1, -23, 1.3]]) ell(x, sx2, sy2, r, r, '#f4ecd8');
      if (boss) for (let i = 0; i < 5; i++) dt2(x, -9 + i * 4, -18, fr % 2 ? '#5affd0' : '#b0ffe8'); }
    else if (sh === 'puff') { const r = 10 + (fr % 2 ? .6 : 0);
      ell(x, 0, -r - 1, r, r, vg(x, -2 * r, 0, c)); for (const [sx2, sy2] of [[-5, -15], [3, -6], [5, -16], [-1, -9]]) ell(x, sx2, sy2, 1.6, 1.3, shade(c, -.3));
      dt2(x, -7, -13, '#120a18', 2); dt2(x, -3, -13, '#120a18', 2); dt2(x, -7, -13, '#ffffff'); ell(x, -5, -8, 2, 1.4, '#5a2a1a'); ell(x, -9, -10, 1.6, 1, '#ff9aa0'); sk(x, [[1, -2 * r - 1], [2, -2 * r - 4], [4, -2 * r - 5]], '#6a8a3a', 1.4); }
    else if (sh === 'brute') {
      rb(x, 2, -11, 6, 11, d, 2); rb(x, -7, -11, 6, 11, c, 2); ell(x, 1, -21, 11, 11, vg(x, -32, -10, c)); ell(x, 8, -18, 4, 9, d); ell(x, -4, -31, 4.5, 4, c); dt2(x, -7, -32, '#ffe23a', 2, 1); dt2(x, -4, -32, '#ffe23a');
      sk(x, [[-6, -25], [-12, -17], [-14, -10]], c, 5); ell(x, -14, -8 + (fr % 2), 4.5, 4, shade(c, .15));
      for (const [mx, my, r] of [[4, -31, 4], [9, -26, 3], [-1, -34, 2.5]]) { x.fillStyle = '#d8583a'; x.beginPath(); x.ellipse(mx, my, r, r * .8, 0, Math.PI, 0); x.fill(); rb(x, mx - .8, my, 1.6, 2, '#e8dcc0'); dt2(x, mx - 1, my - r * .5, '#ffffff'); } }
    else if (sh === 'bat') { const fl = [-7, -2, 3, -2][fr], cy = -24, wd = '#16302c';
      for (const s of [-1, 1]) fp(x, [[s * 2, cy - 1], [s * 13, cy - 6 + fl], [s * 16, cy + fl * .5], [s * 11, cy + 2 + fl * .4], [s * 7, cy + 1], [s * 4, cy + 4]], wd);
      for (const s of [-1, 1]) sk(x, [[s * 2, cy], [s * 13, cy - 5 + fl]], shade(c, -.2), 1.2);
      ell(x, 0, cy, 4.5, 5, vg(x, cy - 5, cy + 5, c)); fp(x, [[-4, cy - 3], [-3, cy - 8], [-1, cy - 4]], c); fp(x, [[4, cy - 3], [3, cy - 8], [1, cy - 4]], c);
      dt2(x, -3, cy - 1, '#ff3a3a'); dt2(x, 1, cy - 1, '#ff3a3a'); dt2(x, -2, cy + 2, '#ffffff'); }
    else if (sh === 'imp') { const fl = fr % 2;
      fp(x, [[3, -20], [12, -28 - fl * 2], [11, -18], [7, -15]], d); sk(x, [[4, -8], [9, -6], [12, -10], [11, -13]], d, 1.4); fp(x, [[10, -13], [13, -16], [12.5, -11]], d);
      sk(x, [[-2, -8], [-3, 0]], d, 2); sk(x, [[2, -8], [3, 0]], d, 2); ell(x, 0, -12, 5, 6, vg(x, -18, -6, c)); ell(x, -1, -23, 6, 5.5, c);
      fp(x, [[-5, -27], [-8, -33], [-3, -28]], '#f2e8d0'); fp(x, [[2, -28], [3, -34], [5, -27]], '#f2e8d0'); dt2(x, -5, -24, '#ffe23a', 2, 1); dt2(x, -1, -24, '#ffe23a', 2, 1);
      rb(x, -5, -21, 6, 2, '#2a0a0a'); dt2(x, -4, -21, '#ffffff'); dt2(x, -2, -21, '#ffffff'); sk(x, [[-3, -15], [-8, -16]], c, 2); ell(x, -10, -17, 2.4 + fl * .5, 2.4 + fl * .5, '#ffd23f'); ell(x, -10, -17, 1.2, 1.2, '#ffffff'); }
    else if (sh === 'beast') { const wolf = e.k === 'wolf', st = fr % 2;
      sk(x, [[6, -12], [7 + st, 0]], d, 2.4); sk(x, [[-5, -12], [-6 - st, 0]], d, 2.4);
      if (wolf) fp(x, [[11, -16], [17, -20], [18, -27], [15, -19], [10, -13]], shade(c, -.1)); else for (let i = 0; i < 3; i++) ell(x, 13 + i * 2, -18 - i * 3 - (i === 2 ? fr % 2 : 0), 2.6 - i * .5, 2.6 - i * .5, ['#ffd23f', '#ff9a2a', '#e8402a'][i]);
      ell(x, 2, -15, 11, 6, vg(x, -21, -9, c)); sk(x, [[8, -12], [9 - st, 0]], c, 2.6); sk(x, [[-4, -12], [-3 + st, 0]], c, 2.6);
      ell(x, -8, -19, 5, 5, c); ell(x, -13, -21, 6, 4, c); ell(x, -17, -19.5, 3, 2.2, shade(c, .1)); fp(x, [[-10, -24], [-9, -30], [-7, -24]], d); fp(x, [[-13, -24], [-13, -29], [-11, -24]], c);
      rb(x, -20, -18, 6, 1.2, '#2a0a0a'); dt2(x, -18, -17, '#ffffff'); dt2(x, -16, -17, '#ffffff'); dt2(x, -14, -23, wolf ? '#7ad8ff' : '#ffe23a', 2, 1);
      if (wolf) { for (let i = 0; i < 4; i++) dt2(x, -6 + i * 4, -21, '#ffffff', 2, 1); } else for (let i = 0; i < 4; i++) sk(x, [[-6 + i * 4, -19], [-4 + i * 4, -14]], fr % 2 ? '#ffd23f' : '#ff9a2a', 1.1); }
    else if (sh === 'golem') { const lava = e.k === 'golem';
      rb(x, -8, -10, 6, 10, d, 1); rb(x, 2, -10, 6, 10, d, 1); rb(x, -11, -28, 22, 19, vg(x, -28, -9, c), 3); rb(x, -16, -27, 6, 16, c, 2); rb(x, 10, -27, 6, 16, d, 2); rb(x, -17, -13, 7, 5, shade(c, .15), 2); rb(x, -5, -36, 10, 9, shade(c, .1), 2);
      if (e.k === 'sentinel') { rb(x, -4, -33, 8, 2, '#120a18'); dt2(x, -4 + (fr % 4) * 2, -33, '#ff5a3a', 2); for (const [rx, ry] of [[-9, -26], [8, -26], [-9, -12], [8, -12]]) dt2(x, rx, ry, shade(c, .45)); }
      else { dt2(x, -4, -33, '#ffe23a', 2); dt2(x, 1, -33, '#ffe23a', 2); }
      if (lava) { const hot = fr % 2 ? '#ffd23f' : '#ff9a2a'; sk(x, [[-7, -25], [-3, -19], [-6, -13]], hot, 1.2); sk(x, [[4, -26], [2, -20], [6, -15]], hot, 1.2); sk(x, [[-14, -22], [-13, -17]], hot, 1); } }
    else if (sh === 'yeti') { const face = '#7a9ab8';
      rb(x, -7, -10, 6, 10, shade(c, -.25), 2); rb(x, 1, -10, 6, 10, c, 2); ell(x, 0, -20, 10, 12, vg(x, -32, -8, c, .1, -.25)); ell(x, 7, -17, 4, 9, shade(c, -.25));
      ell(x, -3, -31, 6.5, 5.5, c); ell(x, -5, -30, 4, 3.5, face); dt2(x, -7, -31, '#120a18', 2, 1); dt2(x, -4, -31, '#120a18', 2, 1); rb(x, -7, -28, 4, 1.2, '#120a18'); dt2(x, -6, -28, '#ffffff'); dt2(x, -4, -28, '#ffffff');
      fp(x, [[-1, -35], [2, -42], [3, -34]], '#d8d0c0'); sk(x, [[-7, -24], [-13, -16], [-14, -9]], c, 5); ell(x, -14, -8 + (fr % 2), 3.5, 3.5, face);
      for (let i = 0; i < 5; i++) sk(x, [[-5 + i * 3, -18 + (i % 2) * 4], [-4 + i * 3, -15 + (i % 2) * 4]], shade(c, -.25), 1); }
    else if (sh === 'wraith') { const crown = e.k === 'crown', hov = -4 - (fr % 2), top = -38;
      if (crown) { fp(x, [[-10, top + 6], [12, top + 6], [16, hov - 2], [-12, hov - 2]], '#2a1440'); rb(x, -12, hov - 4, 28, 2, '#ffd23f'); }
      x.fillStyle = vg(x, top, hov, c, .3, -.35); x.beginPath(); x.moveTo(-8, top + 8); x.quadraticCurveTo(0, top - 4, 8, top + 8); x.lineTo(11, hov - 9);
      for (let i = 0; i <= 6; i++) x.lineTo(11 - i * 3.8, hov - 9 + ((i + fr) % 2 ? 9 : 2)); x.closePath(); x.fill(); sk(x, [[-4, top + 14], [-2, hov - 6]], shade(c, -.3), 1);
      ell(x, -2, top + 9, 4.5, 4, '#0c0612'); dt2(x, -4, top + 8, crown ? '#ffffff' : '#7ad8ff', 2, 1); dt2(x, -1, top + 8, crown ? '#ffffff' : '#7ad8ff', 2, 1);
      sk(x, [[-6, top + 15], [-12, top + 18], [-15, top + 16 + (fr % 2)]], c, 2); sk(x, [[-15, top + 16], [-17.5, top + 14]], '#ffffff', 1); sk(x, [[-15, top + 16], [-17.5, top + 18.5]], '#ffffff', 1);
      if (crown) { const wc = FT[e.wk || 'atk'].c; crownArt(x, -1, top + 1, 7, '#ff3a3a'); ell(x, -2, top + 4.5, 2.6, 2.2, '#0c0612'); ell(x, -2, top + 4.5, 1.7, 1.4, wc); dt2(x, -3, top + 4, '#ffffff'); } }
    else if (sh === 'shard') { const hv = -3 - (fr % 2);
      const cr = (cx, h, w, tilt) => { x.save(); x.translate(cx, hv); x.rotate(tilt); fp(x, [[0, -h], [w, -h * .55], [w * .7, 0], [-w * .7, 0], [-w, -h * .55]], vg(x, -h, 0, c, .4, -.2)); fp(x, [[0, -h], [-w * .35, -h * .5], [0, -h * .2]], '#ffffff'); x.restore(); };
      cr(6, 18, 4, .25); cr(-6, 20, 4, -.25); cr(0, 28, 5, 0);
      dt2(x, -2, hv - 14, '#ffffff', 2); dt2(x, 1, hv - 14, '#ffffff', 2); dt2(x, -2, hv - 13, '#120a18'); dt2(x, 1, hv - 13, '#120a18');
      for (let i = 0; i < 3; i++) { const a = fr * .8 + i * 2.1; dt2(x, Math.cos(a) * 14, hv - 14 + Math.sin(a) * 6, '#ffffff', 2); } }
    else if (sh === 'wyrm') { const b2 = fr % 2;
      sk(x, [[8, -4], [16, -6], [20, -12], [18, -16 - b2]], d, 3); ell(x, 6, -7, 11, 6, vg(x, -13, -1, c));
      fp(x, [[4, -18], [12, -36], [20, -30 + b2], [16, -22], [10, -16]], shade(c, -.2)); sk(x, [[4, -18], [12, -36], [20, -30 + b2]], d, 1.2);
      x.strokeStyle = c; x.lineWidth = 6; x.beginPath(); x.moveTo(-2, -8); x.quadraticCurveTo(-4, -26, -13, -30); x.stroke();
      for (let i = 0; i < 4; i++) dt2(x, -1 - i * 3, -15 - i * 4, '#ffffff');
      ell(x, -16, -31, 6, 4, shade(c, .1)); fp(x, [[-20, -33], [-27, -31], [-21, -28]], shade(c, .1)); rb(x, -26, -30, 7, 1.2, '#120a18');
      fp(x, [[-13, -34], [-8, -40], [-10, -33]], '#e8f4ff'); fp(x, [[-15, -34], [-13, -39], [-12, -34]], '#e8f4ff'); dt2(x, -17, -33, '#ffe23a', 2, 1); }
    else if (sh === 'eye') { const cy = -22;
      for (let i = 0; i < 5; i++) { const xx = -6 + i * 3, w = (i + fr) % 2 ? 2 : -2; sk(x, [[xx, cy + 6], [xx + w, cy + 12], [xx - w / 2, cy + 18]], d, 1.6); }
      ell(x, 0, cy, 10, 10, d); ell(x, 0, cy, 8, 8, '#f2eaf8'); sk(x, [[5, cy - 4], [3, cy - 2]], '#ff5a6a', 1); sk(x, [[4, cy + 5], [2, cy + 3]], '#ff5a6a', 1);
      ell(x, -3, cy, 4, 4.5, c); ell(x, -3.5, cy, 1.3, 3, '#120a18'); dt2(x, -5, cy - 3, '#ffffff'); if (fr === 3) ell(x, 0, cy, 8.4, 8.4, d); }
    else if (sh === 'knight') {
      fp(x, [[0, -30], [9, -28], [12, -2], [6, 0], [1, -4]], '#2a1a3a');
      x.save(); x.translate(7, -24); x.rotate(-1.25 - (fr % 2) * .06); rb(x, 0, -1.2, 22, 2.4, '#c8c0e0'); rb(x, -1, -3, 2, 6, '#ffd23f'); x.restore();
      rb(x, -5, -12, 4, 12, d, 1); rb(x, 1, -12, 4, 12, c, 1); rb(x, -7, -28, 14, 17, vg(x, -28, -11, c), 3); rb(x, -5, -38, 10, 11, shade(c, .1), 3);
      rb(x, -5, -34, 7, 2, '#120a18'); dt2(x, -4, -34, '#d8a8ff', 2, 1); dt2(x, -1, -34, '#d8a8ff'); fp(x, [[1, -38], [5, -44], [4, -37]], d);
      fp(x, [[-14, -25], [-7, -25], [-7, -17], [-10.5, -12], [-14, -17]], shade(c, -.2)); rb(x, -11.5, -23, 1.6, 8, '#b07aff'); }
    else if (sh === 'worm') { const w = fr % 2 ? 1 : -1;
      ell(x, 0, -1, 10, 2.5, '#0c0612');
      [[0, -4, 5], [-1 - w, -10, 5], [-1, -16, 4.5], [-4 + w, -21, 4.5], [-7, -26, 5]].forEach(([sx2, sy2, r], i) => { ell(x, sx2, sy2, r, r, vg(x, sy2 - r, sy2 + r, c)); if (i < 4) sk(x, [[sx2 - r + 1, sy2 + 1], [sx2 + r - 1, sy2 + 1]], d, 1); });
      ell(x, -10, -26, 2.8, 3, '#2a0a1a'); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; dt2(x, -10 + Math.cos(a) * 2.2, -26 + Math.sin(a) * 2.6, '#ffffff'); }
      for (const [bx, by] of [[-8, -31], [-5, -31], [-6, -33]]) ell(x, bx, by, 1.8, 1.4, '#ffb0d8'); dt2(x, -6, -28, '#ffe23a'); }
  }
  // how a monster holds itself this moment: rear back before it strikes, lunge and stretch into the hit, recoil when hit, squash on landing
  const MP = { idle: [0, 1, 1], wind: [.14, 1.08, .9], atk: [-.2, 1.15, .9], hit: [.17, .93, 1.05], land: [0, 1.24, .76] };
  function monPose(e) { if (e.dead) return e.die > (e.boss ? 1 : .75) ? 'hit' : 'idle'; if (e.land > 0) return 'land'; if (e.lunge > 0) { const f = 1 - e.lunge / .32; return f < .35 ? 'wind' : f < .78 ? 'atk' : 'idle'; } return e.jolt > .12 ? 'hit' : 'idle'; }
  function monSprite(e, white, frO, dnO, pzO) {
    const pz = pzO || monPose(e);
    if (e.boss && BOSSH[e.k]) return bossSprite(e, white, frO != null ? frO : Math.floor(t * 3.2 + e.seed) % 4, dnO != null ? dnO : e.down && !e.dead ? 1 : 0, pz);
    const sz = e.sz, fr = frO != null ? frO : Math.floor(t * (e.sh === 'bat' ? 10 : 4.5) + e.seed) % 4, W = Math.ceil(60 * sz) + 18, H = Math.ceil(58 * sz) + 14, dn = dnO != null ? dnO : e.down && !e.dead ? 1 : 0;
    return sprite(`m|${e.k}|${sz}|${fr}|${white ? 1 : 0}|${dn}|${e.wk || ''}|${pz}`, W, H, x => { x.translate(W / 2, H - 3); if (!dn && pz !== 'idle') { const m = MP[pz]; x.rotate(m[0]); x.scale(m[1], m[2]); } if (dn) { if (e.sh === 'rat') { x.translate(0, -12 * sz); x.scale(1, -1); } else if (e.sh === 'worm') { x.scale(1, .45); } else { if (['bat', 'eye', 'wraith', 'shard'].includes(e.sh)) x.translate(0, 14 * sz); x.translate(-10 * sz, 0); x.rotate(1.2); } } x.scale(sz, sz); monArt(x, e, fr); }, { white });
  }
  let WARM = [];
  function warmMon(e) { for (const dn of [0, 1]) for (const w of [0, 1]) for (let fr = 0; fr < 4; fr++) WARM.push(() => monSprite(e, w, fr, dn, 'idle')); for (const pz of ['wind', 'atk', 'hit', 'land']) for (let fr = 0; fr < 4; fr++) WARM.push(() => monSprite(e, pz === 'hit', fr, 0, pz)); }
  function warmHero() { for (const pose in HPOSE) for (let cf = 0; cf < 3; cf++) { for (let lf = 1; lf < (['idle', 'guard', 'run'].includes(pose) ? 4 : 1); lf++) WARM.push(() => heroSprite(pose, false, '', cf, null, lf)); WARM.push(() => heroSprite(pose, false, '', cf, null, 0)); if (pose === 'hurt' || pose === 'idle' || pose === 'guard') WARM.push(() => heroSprite(pose, true, '', cf)); if (pose === 'cast') for (const k of EL) WARM.push(() => heroSprite(pose, false, '', cf, FT[k].c)); } }
  function warmTick() { const t0 = performance.now(); while (WARM.length && performance.now() - t0 < 4) WARM.shift()(); }
  const tmpC = document.createElement('canvas'), tmpX = tmpC.getContext('2d');
  function dissolve(spr, x, y, f) { if (tmpC.width !== spr.width || tmpC.height !== spr.height) { tmpC.width = spr.width; tmpC.height = spr.height; } tmpX.globalCompositeOperation = 'copy'; tmpX.drawImage(spr, 0, 0); tmpX.globalCompositeOperation = 'destination-out'; tmpX.fillStyle = dp('#000000', Math.round(f * 16)); tmpX.fillRect(0, 0, spr.width, spr.height); tmpX.globalCompositeOperation = 'source-over'; p.drawImage(tmpC, x, y); }
  function drawMon(e) {
    if (e.dead && e.die <= 0) return;
    const spr = monSprite(e, e.hit > .12 || (e.dead && (e.boss ? e.die > 1 && Math.floor(t * 14) % 3 === 0 : e.die > .75))), W = spr.width, H = spr.height, sz = e.sz;
    let sx = Math.round(e.x / U), sy = Math.round(e.y / U);
    if (e.lunge > 0) { const f = 1 - e.lunge / .32; sx += Math.round(f < .35 ? 3 * f / .35 : -18 * Math.sin((f - .35) / .65 * Math.PI) * (e.boss ? .6 : 1)); }
    if (e.dy < 0) sy += Math.round(e.dy / U);
    if (e.jolt > 0) sx += (Math.floor(t * 40) % 2 ? 1 : -1) * Math.ceil(e.jolt * 5);
    if (e.dead && e.boss && e.die > 1) sx += (Math.floor(t * 30) % 2 ? 2 : -2);
    if (e.boss && !e.dead) bossAura(e, sx, sy);
    if (!e.dead) shadow(sx, Math.round(e.y / U), Math.max(3, Math.round(11 * sz * (1 - Math.min(.7, -(e.dy || 0) / 400)))), e.boss ? 4 : 2);
    if (e.wk && !e.dead && !e.down && !e.boss) glow(sx - 2, sy - Math.round((TOP[e.sh] - 6) * sz), 13, FT[e.wk].c, .55 + .2 * Math.sin(t * 4), 10);
    if (e.dead) dissolve(spr, sx - W / 2, sy - H + 3, 1 - e.die); else p.drawImage(spr, sx - W / 2, sy - H + 3);
    if (e.down && !e.dead) for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3, x = sx + 8 * sz + Math.cos(a) * 9 * sz, y = sy - 14 * sz + Math.sin(a) * 3; PR(x - 1, y, 3, 1, '#ffd23f'); PR(x, y - 1, 1, 3, '#ffd23f'); }
    if (e.big && !e.dead && !e.down && Math.floor(t * 8) % 2) { const c = mc(e); PRing(c.x / U, c.y / U, 16 * sz + Math.sin(t * 9) * 2, '#ff5a6a'); }
  }
  /* ---------- the dungeon ---------- */
  const FLY0 = 108;
  const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  let BGD = { key: '' }, VIG = { key: '' };
  // draw into another canvas with the stage tools
  function onto(c, fn) { const keep = p; p = c.getContext('2d'); p.setTransform(1, 0, 0, 1, -pox, -poy); fn(); p = keep; }
  function archF(cx, top, r, bot, c) { for (let y = -r; y <= 0; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); PR(cx - w, top + r + y, w * 2 + 1, 1, c); } PR(cx - r, top + r, r * 2 + 1, bot - top - r, c); }
  function dungeonBack(f) {
    const bi = Math.floor((f - 1) / 5) % 5, B = BIO[bi], key = `${bi}|${pox}|${poy}|${pw}|${ph}`; if (BGD.key === key) return BGD.c;
    const c = document.createElement('canvas'); c.width = pw; c.height = ph;
    onto(c, () => {
      const X0 = pox, X1 = pox + pw, Y0 = poy, Y1 = poy + ph, FL = FLY0;
      PR(X0, Y0, pw, FL - Y0, shade(B.wall2, -.25));
      for (let row = Math.floor(Y0 / 8) - 1; row * 8 < FL; row++) { const y = row * 8, off = (row & 1) * 8; for (let bx = Math.floor((X0 - off) / 16) * 16 + off - 16; bx < X1 + 16; bx += 16) { const h = hash(row * 97.3 + bx * 1.37), col = h < .25 ? B.wall2 : h > .86 ? shade(B.wall, .1) : B.wall, hgt = Math.min(7, FL - y - 1); if (hgt <= 0) continue;
        PR(bx + 1, y + 1, 15, hgt, col); PR(bx + 1, y + 1, 15, 1, shade(col, .2)); if (hgt === 7) PR(bx + 1, y + 7, 15, 1, shade(col, -.22)); PR(bx + 15, y + 1, 1, hgt, shade(col, -.15));
        if (h > .94) PL(bx + 4, y + 2, bx + 9, y + 6, shade(col, -.4)); if (h > .55 && h < .58) PR(bx + 6, y + 3, 2, 2, shade(col, -.3)); } }
      // the floor, its tiles running away to the back
      PR(X0, FL, pw, Y1 - FL, B.floor); const fl2 = shade(B.floor, .16);
      for (const y of [FL + 5, FL + 11, FL + 19, FL + 30, FL + 45, FL + 66, FL + 96]) PR(X0, y, pw, 1, fl2);
      for (let i = -20; i <= 20; i++) PL(160 + i * 15, FL + 3, 160 + i * 15 * 3.4, FL + 96, shade(B.floor, .1));
      PR(X0, FL, pw, 2, shade(B.wall, .12)); PR(X0, FL + 2, pw, 1, shade(B.floor, -.5));
      // alcoves in the back wall, each holding something of its area
      for (const ax of [104, 222]) { archF(ax, 40, 16, FL, shade(B.wall, .2)); archF(ax, 43, 13, FL, '#0a0710'); PDR(ax - 13, 56, 6, FL - 56, '#000000', 8); prop(bi, 'alcove', ax, FL); }
      // pillars with torch brackets
      for (const px2 of [22, 298]) { PR(px2 - 8, 14, 16, FL - 14, shade(B.wall, -.05)); PR(px2 - 8, 14, 3, FL - 14, shade(B.wall, .18)); PR(px2 + 5, 14, 3, FL - 14, shade(B.wall, -.3)); for (let y = 22; y < FL - 6; y += 9) PR(px2 - 8, y, 16, 1, shade(B.wall, -.35)); PR(px2 - 10, 10, 20, 5, shade(B.wall, .14)); PR(px2 - 10, 10, 20, 1, shade(B.wall, .3)); PR(px2 - 10, FL - 5, 20, 5, shade(B.wall, .06)); PR(px2 - 2, 48, 4, 6, '#3a2a20'); PR(px2 - 3, 46, 6, 2, '#6a5a4a'); }
      prop(bi, 'wall', 0, FL); prop(bi, 'floor', 0, FL);
      // the dark above, and the floor fading into the dark below
      for (const [a, b, lv] of [[Y0, 0, 16], [0, 8, 13], [8, 16, 10], [16, 24, 7], [24, 32, 4], [32, 40, 2]]) if (b > a) PDR(X0, a, pw, b - a, '#06040a', lv);
      PDR(X0, FL + 44, pw, 22, '#000000', 3); PDR(X0, FL + 66, pw, Math.max(0, Y1 - FL - 66), '#000000', 7);
    });
    BGD = { key, c }; return c;
  }
  // what each area keeps in its alcoves, on its walls and on its floor
  function prop(bi, where, ax, FL) {
    const X0 = pox, X1 = pox + pw;
    if (where === 'alcove') {
      if (bi === 0) { PR(ax - 6, FL - 26, 12, 24, '#4a3020'); PR(ax - 5, FL - 25, 10, 22, '#6a4430'); PR(ax - 1, FL - 22, 2, 9, '#c8b890'); PR(ax - 4, FL - 19, 8, 2, '#c8b890'); PL(ax - 13, 44, ax - 7, 50, '#8a8494'); PL(ax - 13, 48, ax - 9, 44, '#8a8494'); }
      else if (bi === 1) { for (const [dx, h, r] of [[-6, 10, 5], [3, 15, 6], [8, 7, 3]]) { PR(ax + dx - 1, FL - h, 2, h, '#d8ccb0'); PE(ax + dx, FL - h, r, 2, '#1aa88a'); PR(ax + dx - r + 1, FL - h - 1, r * 2 - 1, 1, '#5affd0'); } }
      else if (bi === 2) { PR(ax - 13, 58, 27, FL - 58, '#3a0e08'); for (let i = 0; i < 6; i++) PR(ax - 4 + i * 2 - (i % 2), 56 + i * 3, 3, FL - 56 - i * 3, i % 2 ? '#ff6a2a' : '#ffb43a'); PDR(ax - 13, FL - 10, 27, 10, '#ffd23f', 6); }
      else if (bi === 3) { for (let i = 0; i < 6; i++) { const ix = ax - 11 + i * 4, h = 4 + (i * 5) % 9; PO([[ix, 57], [ix + 3, 57], [ix + 1.5, 57 + h]], '#c8f0ff'); } PO([[ax - 5, FL], [ax - 2, FL - 18], [ax + 2, FL - 22], [ax + 6, FL]], '#7ad8ff'); PO([[ax - 2, FL - 18], [ax + 2, FL - 22], [ax, FL - 6]], '#e8fbff'); }
      else { PE(ax, FL - 22, 8, 5, '#2a0a3a'); PE(ax, FL - 22, 6, 4, '#e8d8f8'); PE(ax - 1, FL - 22, 3, 3, '#8a3aca'); PR(ax - 2, FL - 23, 2, 2, '#120a18'); }
      return; }
    if (where === 'wall') {
      if (bi === 1) for (let i = 0; i < 14; i++) { const x = X0 + hash(i * 3.3) * pw, y = 14 + hash(i * 5.1) * 70; PDR(x, y, 6 + hash(i) * 10, 4 + hash(i * 2) * 6, '#3a8a4a', 7); }
      if (bi === 1) for (let i = 0; i < 6; i++) { const x = 40 + i * 48 + hash(i) * 10, len = 10 + hash(i * 4) * 22; PL(x, 0, x + 1, len, '#2a6a3a'); for (let y = 4; y < len; y += 5) PR(x + (y % 10 ? -1 : 1), y, 2, 1, '#4aaa5a'); }
      if (bi === 2) { for (let i = 0; i < 10; i++) { const x = X0 + hash(i * 7.1) * pw, y = 20 + hash(i * 1.3) * 70; PL(x, y, x + 4, y + 5, '#ff6a2a'); PL(x + 4, y + 5, x + 2, y + 9, '#ff9a2a'); } for (const cx2 of [60, 260]) for (let y = 0; y < 50; y += 3) PR(cx2 + (y % 6 ? 0 : 1), y, 2, 2, '#4a3a3a'); }
      if (bi === 3) { for (let i = 0; i < 24; i++) { const x = X0 + hash(i * 2.7) * pw, h = 3 + hash(i * 9) * 9; PO([[x, 0], [x + 3, 0], [x + 1.5, h]], '#c8f0ff'); } for (let i = 0; i < 30; i++) PR(X0 + hash(i * 4.4) * pw, Math.floor(hash(i * 6.6) * 12) * 8 + 1, 4, 1, '#e8fbff'); }
      if (bi === 4) for (let i = 0; i < 9; i++) { const x = X0 + hash(i * 8.8) * pw, y = 20 + hash(i * 3.9) * 64; PR(x, y, 3, 1, '#b07aff'); PR(x + 1, y - 1, 1, 3, '#b07aff'); }
      if (bi === 0) for (const [cx2, cy2] of [[8, 14], [312, 14]]) for (let i = 0; i < 4; i++) PL(cx2, cy2, cx2 + (cx2 < 160 ? 1 : -1) * (6 + i * 3), cy2 + 10 - i * 3, '#6a6474');
      return; }
    // the floor
    for (let i = 0; i < 16; i++) { const x = X0 + hash(i * 6.1 + bi) * pw, y = FL + 4 + hash(i * 2.9) * 10; if (x > 50 && x < 270 && y > FL + 6) continue;
      if (bi === 0) { PR(x, y, 4, 1, '#d8d0bc'); if (i % 4 === 0) { PD(x + 6, y - 1, 2, '#d8d0bc'); PR(x + 5, y - 1, 1, 1, '#120a18'); PR(x + 7, y - 1, 1, 1, '#120a18'); } }
      else if (bi === 1) { PR(x, y - 3, 1, 3, '#d8ccb0'); PE(x, y - 3, 2, 1, '#1aa88a'); }
      else if (bi === 2) { PL(x, y, x + 6, y + 2, '#ff6a2a'); PL(x + 6, y + 2, x + 10, y + 1, '#ffb43a'); }
      else if (bi === 3) { PE(x, y, 4, 1, '#d8f0ff'); PR(x - 2, y - 1, 4, 1, '#ffffff'); }
      else { PO([[x, y], [x + 2, y - 6], [x + 4, y]], '#8a4aca'); PR(x + 2, y - 4, 1, 3, '#d8a8ff'); } }
  }
  // what moves: torch flames and their light, the specks in the air
  function flame(x, y, k) { const fr = Math.floor(t * 9 + k) % 3, h = [7, 8, 6][fr]; PR(x - 2, y - 2, 5, 3, '#c8402a'); PR(x - 1, y - h + 2, 3, h - 2, '#ff9a2a'); PR(x + (fr === 1 ? 0 : fr === 2 ? -1 : 1), y - h, 1, 2, '#ff9a2a'); PR(x - 1, y - 3, 3, 2, '#ffd23f'); PR(x, y - 4, 1, 2, '#ffffff'); }
  function dungeonLive(f) {
    const B = bioOf(f), X0 = pox, fl = Math.round(Math.sin(t * 7) + Math.sin(t * 13.3));
    for (const px2 of [22, 298]) { glow(px2, 44, 26 + fl, B.light, .45, 22 + fl); flame(px2, 46, px2); glow(px2, FLY0 + 6, 24, B.light, .3, 4); }
    const air = B.air, n = 30;
    for (let i = 0; i < n; i++) { const h1 = hash(i * 3.1), h2 = hash(i * 7.7), h3 = hash(i * 1.9);
      if (air === 'dust') { const x = X0 + ((h1 * pw + t * (2 + h2 * 4)) % pw), y = 16 + h2 * 120 + Math.sin(t * .6 + i) * 3; PR(x, y, 1, 1, h3 < .5 ? '#6a6070' : '#8a8090'); }
      else if (air === 'spore') { const x = X0 + ((h1 * pw + Math.sin(t * .4 + i) * 6) % pw), y = 150 - ((h2 * 150 + t * (3 + h3 * 4)) % 150); PR(x, y, 1, 1, Math.floor(t * 3 + i) % 4 ? '#5affd0' : '#c8fff0'); }
      else if (air === 'ember') { const x = X0 + ((h1 * pw + Math.sin(t * 1.3 + i) * 4) % pw), y = 160 - ((h2 * 160 + t * (8 + h3 * 10)) % 160); PR(x, y, 1, 1, Math.floor(t * 6 + i) % 3 ? '#ff9a2a' : '#ffd23f'); }
      else if (air === 'snow') { const x = X0 + ((h1 * pw + Math.sin(t * .9 + i) * 5 + t * 2) % pw), y = (h2 * 180 + t * (6 + h3 * 8)) % 180; PR(x, y, 1, 1, '#ffffff'); }
      else { if (Math.floor(t * 1.5 + h3 * 9) % 3 === 0) { const x = X0 + h1 * pw, y = 10 + h2 * 140; PR(x, y, 1, 1, '#d8a8ff'); if (h3 > .6) { PR(x - 1, y, 3, 1, '#8a4aca'); PR(x, y - 1, 1, 3, '#8a4aca'); PR(x, y, 1, 1, '#ffffff'); } } } }
  }
  // dark corners, in dither
  function vignette() {
    const key = `${pox}|${poy}|${pw}|${ph}`; if (VIG.key !== key) { const c = document.createElement('canvas'); c.width = pw; c.height = ph; onto(c, () => { const X0 = pox, Y0 = poy, X1 = pox + pw, Y1 = poy + ph;
      for (let i = 0; i < 5; i++) { const lv = [9, 6, 4, 2, 1][i], w = 6; PDR(X0 + i * w, Y0, w, ph, '#000000', lv); PDR(X1 - (i + 1) * w, Y0, w, ph, '#000000', lv); PDR(X0, Y0 + i * 4, pw, 4, '#000000', lv); PDR(X0, Y1 - (i + 1) * 4, pw, 4, '#000000', lv); } }); VIG = { key, c }; }
    p.drawImage(VIG.c, pox, poy);
  }
  /* ---------- the town ---------- */
  let BGT = { key: '' };
  const SKY = ['#0e0a24', '#15103a', '#20164a', '#341c56', '#542458', '#7c3256', '#b04c4e', '#e07c48'];
  function townBack() {
    const key = `${pox}|${poy}|${pw}|${ph}`; if (BGT.key === key) return BGT.c; const c = document.createElement('canvas'); c.width = pw; c.height = ph;
    onto(c, () => {
      const X0 = pox, X1 = pox + pw, Y0 = poy, Y1 = poy + ph;
      for (let i = 0; i < SKY.length; i++) { const y = i === 0 ? Y0 : 4 + i * 12, y2 = i === SKY.length - 1 ? 116 : 16 + i * 12; PR(X0, y, pw, y2 - y, SKY[i]); if (i) { PDR(X0, y, pw, 3, SKY[i - 1], 8); PDR(X0, y + 3, pw, 2, SKY[i - 1], 3); } }
      for (let i = 0; i < 70; i++) { const x = X0 + hash(i * 4.1) * pw, y = Y0 + hash(i * 9.3) * (60 - Y0); PR(x, y, 1, 1, hash(i) > .8 ? '#fff2c8' : '#a8a0d0'); }
      PD(262, 30, 9, '#3a2a5a'); PD(262, 30, 8, '#fff2c8'); PD(266, 27, 7, SKY[2]); PR(258, 31, 1, 1, '#e8dca8'); PR(260, 35, 2, 1, '#e8dca8');
      PO([[X0, 100], [X0, 82], [30, 70], [58, 80], [92, 62], [128, 78], [170, 66], [210, 80], [246, 60], [282, 74], [320, 64], [X1, 70], [X1, 100]], '#2a1a46');
      PR(298, 48, 4, 18, '#2a1a46'); PO([[296, 48], [300, 40], [304, 48]], '#2a1a46'); PR(299, 52, 1, 2, '#ff5a6a');
      PO([[X0, 112], [X0, 92], [40, 86], [70, 94], [110, 84], [150, 92], [190, 86], [230, 94], [270, 88], [X1, 92], [X1, 112]], '#1c1234');
      for (let i = 0; i < 26; i++) { const x = X0 + hash(i * 5.5) * pw, h = 6 + hash(i * 2.2) * 8; PO([[x - 3, 108], [x, 108 - h], [x + 3, 108]], '#140c24'); }
      PR(X0, 112, pw, Y1 - 112, '#2a1e2a'); PDR(X0, 112, pw, 4, '#3a2a3a', 8);
      PR(X0, 117, pw, 15, '#45363e'); for (let r = 0; r < 5; r++) for (let x = Math.floor(X0 / 6) * 6 - (r % 2) * 3; x < X1; x += 6) PR(x, 117 + r * 3, 5, 2, hash(x * .7 + r) > .5 ? '#56464c' : '#4e3e46');
      PO([[150, 180], [176, 132], [196, 132], [210, 180]], '#45363e'); for (let y = 134; y < 180; y += 3) { const w = 26 + (y - 132) * .55, x0 = 176 - (y - 132) * .55; for (let x = x0; x < x0 + w - 3; x += 5) PR(x + (y % 2) * 2, y, 4, 2, '#56464c'); }
      for (let i = 0; i < 40; i++) { const x = X0 + hash(i * 3.7) * pw, y = 134 + hash(i * 8.1) * 46; if (x > 145 && x < 215) continue; PR(x, y, 1, 2, '#2a4a2a'); PR(x + 1, y + 1, 1, 1, '#3a6a3a'); if (i % 7 === 0) PR(x, y - 1, 1, 1, pick(['#ff9aa0', '#ffd23f', '#9ad8ff'])); }
      // the inn
      PR(16, 76, 56, 40, '#c8a878'); for (const bx of [16, 43, 70]) PR(bx, 76, 2, 40, '#4a2a1a'); PR(16, 76, 56, 2, '#4a2a1a'); PR(16, 95, 56, 2, '#4a2a1a'); PL(18, 78, 28, 94, '#4a2a1a'); PL(69, 78, 59, 94, '#4a2a1a');
      PO([[10, 78], [44, 50], [78, 78]], '#8a3a2a'); for (let y = 54; y < 78; y += 4) { const hw = (y - 50) * 34 / 28; PR(44 - hw, y, hw * 2, 1, '#6a2a20'); } PL(10, 78, 44, 50, '#4a1a14', 2); PL(44, 50, 78, 78, '#4a1a14', 2);
      PR(58, 52, 6, 14, '#6a4a40'); PR(57, 50, 8, 3, '#4a3430'); PR(39, 100, 10, 16, '#3a2012'); PR(40, 101, 8, 15, '#6a3a22'); PR(46, 108, 1, 1, '#ffd23f');
      PR(23, 97, 1, 3, '#2a1a10'); PR(22, 100, 12, 7, '#6a4a2a'); PR(23, 101, 10, 5, '#8a6a3a'); PR(26, 102, 2, 3, '#ffe8a8'); PR(28, 102, 1, 1, '#ffe8a8');
      for (const [bx, by] of [[76, 110], [80, 112]]) { PE(bx, by, 3, 4, '#6a4a2a'); PR(bx - 3, by - 1, 7, 1, '#3a2a1a'); }
      // the forge
      PR(86, 84, 48, 32, '#5a5458'); for (let r = 0; r < 8; r++) for (let x = 86 + (r % 2) * 4; x < 134; x += 8) PR(x, 84 + r * 4, 1, 4, '#4a4448'); for (let r = 1; r < 8; r++) PR(86, 84 + r * 4, 48, 1, '#4a4448');
      PO([[80, 86], [92, 70], [128, 70], [140, 86]], '#2e2a36'); PL(80, 86, 92, 70, '#1a1620', 2); PL(128, 70, 140, 86, '#1a1620', 2); PR(92, 70, 36, 1, '#4a4656');
      PR(118, 46, 9, 26, '#4a4448'); PR(116, 44, 13, 3, '#3a3438'); PR(96, 96, 26, 20, '#1a0e0c'); PE(109, 96, 13, 4, '#1a0e0c'); PR(90, 108, 10, 3, '#3a3a44'); PR(93, 111, 4, 5, '#3a3a44'); PR(91, 115, 8, 1, '#2a2a34'); PR(90, 108, 10, 1, '#6a6a7a');
      // the armoury
      PR(148, 86, 42, 30, '#6a6a7a'); for (let r = 1; r < 8; r++) PR(148, 86 + r * 4, 42, 1, '#5a5a6a'); for (let r = 0; r < 8; r++) for (let x = 148 + (r % 2) * 4; x < 190; x += 8) PR(x, 86 + r * 4, 1, 4, '#5a5a6a');
      PO([[142, 88], [169, 64], [196, 88]], '#3a4a7a'); for (let y = 68; y < 88; y += 4) { const hw = (y - 64) * 27 / 24; PR(169 - hw, y, hw * 2, 1, '#2a3a6a'); } PL(142, 88, 169, 64, '#1a2440', 2); PL(169, 64, 196, 88, '#1a2440', 2);
      PO([[164, 76], [174, 76], [174, 81], [169, 86], [164, 81]], '#ffd23f'); PO([[165, 77], [173, 77], [173, 81], [169, 85], [165, 81]], '#4a6ad8'); PR(168, 77, 2, 8, '#c8d0e0'); PR(165, 79, 8, 1, '#c8d0e0'); PR(172, 98, 10, 18, '#2a2a3a'); PR(173, 99, 8, 17, '#3a3a4e');
      for (let i = 0; i < 3; i++) { PL(186 + i * 3, 116, 187 + i * 3, 99, '#6a4a2a'); PO([[186 + i * 3, 99], [187.5 + i * 3, 95], [189 + i * 3, 99]], '#c8d0e0'); }
      // the bounty board
      PR(208, 92, 2, 24, '#4a2a1a'); PR(234, 92, 2, 24, '#4a2a1a'); PR(206, 92, 32, 16, '#4a2a1a'); PR(207, 93, 30, 14, '#7a5a3a'); PO([[203, 93], [222, 86], [241, 93]], '#5a3a24');
      // the dungeon gate in its hill
      PO([[238, 116], [244, 86], [254, 68], [270, 57], [290, 55], [306, 64], [316, 82], [X1, 96], [X1, 116]], '#3a3040'); PO([[244, 86], [254, 68], [270, 57], [262, 70], [252, 88]], '#4a4052');
      for (let i = 0; i < 8; i++) PL(250 + hash(i) * 60, 70 + hash(i * 3) * 30, 254 + hash(i) * 60, 74 + hash(i * 3) * 30, '#2a2030');
      archF(279, 74, 17, 116, '#5a5060'); for (let a = 0; a < 9; a++) { const an = Math.PI + a / 8 * Math.PI; PL(279 + Math.cos(an) * 13, 91 + Math.sin(an) * 13, 279 + Math.cos(an) * 17, 91 + Math.sin(an) * 17, '#3a3442'); }
      archF(279, 78, 13, 116, '#08060c'); PD(279, 75, 3, '#e8e0cc'); PR(277, 74, 1, 1, '#120a18'); PR(280, 74, 1, 1, '#120a18');
      for (const tx2 of [258, 300]) { PR(tx2 - 1, 90, 3, 8, '#3a2a20'); PR(tx2 - 2, 89, 5, 2, '#6a5a4a'); }
      for (const lx of [80, 141, 200]) { PR(lx, 98, 2, 18, '#2a2230'); PR(lx - 2, 93, 6, 6, '#3a3040'); PR(lx - 3, 92, 8, 1, '#2a2230'); }
    });
    BGT = { key, c }; return c;
  }
  function townLive() {
    for (let i = 0; i < 18; i++) if (Math.floor(t * 2 + hash(i) * 7) % 5 === 0) { const x = pox + hash(i * 4.1) * pw, y = poy + hash(i * 9.3) * (60 - poy); PR(x, y, 1, 1, '#ffffff'); if (hash(i * 2) > .5) { PR(x - 1, y, 3, 1, '#a8a0d0'); PR(x, y - 1, 1, 3, '#a8a0d0'); PR(x, y, 1, 1, '#ffffff'); } }
    const fk = Math.floor(t * 4) % 2;
    for (const [wx, wy] of [[22, 81], [56, 81], [22, 100]]) { PR(wx, wy, 9, 8, '#2a1a10'); PR(wx + 1, wy + 1, 7, 6, fk ? '#ffd27a' : '#ffc860'); PR(wx + 4, wy + 1, 1, 6, '#4a2a1a'); PR(wx + 1, wy + 4, 7, 1, '#4a2a1a'); }
    glow(44, 116, 28, '#ffb45a', .25, 4); glow(158, 96, 10, '#ffd27a', .4, 8); PR(154, 92, 8, 8, '#2a2a3a'); PR(155, 93, 6, 6, fk ? '#ffd27a' : '#ffc860'); PR(158, 93, 1, 6, '#2a2a3a');
    for (let i = 0; i < 5; i++) { const k = (t * .35 + i / 5) % 1; PD(61 + Math.sin(t + i * 2) * 2 + k * 8, 48 - k * 40, 1 + Math.round(k * 3), k > .7 ? '#3a3448' : '#5a5468'); }
    for (let i = 0; i < 5; i++) { const k = (t * .5 + i / 5) % 1; PD(122 + Math.sin(t * 1.3 + i) * 2 - k * 6, 42 - k * 36, 1 + Math.round(k * 3), k > .6 ? '#2a2430' : '#4a4450'); }
    for (let i = 0; i < 4; i++) { const k = (t * 1.6 + i / 4) % 1; PR(122 + Math.sin(i * 7 + t * 5) * 4, 44 - k * 30, 1, 1, k < .5 ? '#ffd23f' : '#ff6a2a'); }
    glow(109, 104, 20, '#ff8a2a', .5, 12); const ff = Math.floor(t * 10) % 3; for (let i = 0; i < 6; i++) { const h = 4 + ((i * 3 + ff) % 4) * 2; PR(98 + i * 4, 116 - h, 3, h, i % 2 ? '#ff9a2a' : '#ffd23f'); PR(99 + i * 4, 116 - h + 1, 1, 2, '#fff6c8'); }
    glow(109, 118, 30, '#ff8a2a', .5, 4);
    if (S) S.bounties.slice(0, 3).forEach((b, i) => { const done = b.at >= b.n && !b.claimed; PR(210 + i * 9, 95, 7, 9, done ? (fk ? '#ffd23f' : '#fff2a8') : '#efe6d0'); PR(211 + i * 9, 97, 5, 1, '#5a4030'); PR(211 + i * 9, 99, 5, 1, '#5a4030'); PR(211 + i * 9, 101, 3, 1, '#5a4030'); });
    const gp = .6 + .4 * Math.sin(t * 2); glow(279, 102, 15, '#b03a6a', gp, 16); glow(279, 106, 9, '#ff5a6a', gp * .8, 9); if (Math.floor(t * .8) % 4 === 0) { PR(275, 100, 1, 1, '#ff3a3a'); PR(282, 100, 1, 1, '#ff3a3a'); }
    for (const tx2 of [258, 300]) { glow(tx2, 86, 13, '#ff9a3a', .4, 11); flame(tx2, 89, tx2); }
    for (const lx of [80, 141, 200]) { glow(lx + 1, 96, 12, '#ffd27a', .35, 10); PR(lx - 1, 94, 4, 4, fk ? '#ffe8a8' : '#ffd27a'); glow(lx + 1, 117, 12, '#ffd27a', .35, 3); }
    // two townsfolk on their errands, a cat on the inn roof, fireflies
    for (const [k, base, span, sp, col] of [[0, 96, 60, 9, '#4a6ad8'], [1, 196, 70, 7, '#5aa04a']]) { const ph2 = (t * sp / span + k * .4) % 2, dir = ph2 < 1 ? 1 : -1, x = Math.round(base + (ph2 < 1 ? ph2 : 2 - ph2) * span), y = 128, st = Math.floor(t * 6) % 2;
      PR(x - 1, y - 9, 3, 3, '#f0c8a0'); PR(x - 1, y - 10, 3, 1, k ? '#e8d8a0' : '#4a2a1a'); PR(x + (dir > 0 ? 1 : -1), y - 8, 1, 1, '#120a18'); PR(x - 1, y - 6, 3, 4, col); PR(x - 1, y - 2, 1, 2 - st, '#2a2230'); PR(x + 1, y - 2, 1, 1 + st, '#2a2230'); if (k) PR(x + (dir > 0 ? -2 : 2), y - 6, 1, 3, '#8a6a3a'); }
    { const cx2 = 32, cy2 = 64; PR(cx2, cy2, 4, 2, '#1a1220'); PR(cx2 - 2, cy2 - 2, 3, 2, '#1a1220'); PR(cx2 - 2, cy2 - 3, 1, 1, '#1a1220'); PR(cx2, cy2 - 3, 1, 1, '#1a1220'); if (Math.floor(t * .7) % 5) { PR(cx2 - 2, cy2 - 2, 1, 1, '#ffd23f'); PR(cx2, cy2 - 2, 1, 1, '#ffd23f'); } const tl = Math.floor(t * 2) % 2; PR(cx2 + 4, cy2 - 1 - tl, 1, 2, '#1a1220'); PR(cx2 + 5, cy2 - 2 - tl, 1, 1, '#1a1220'); }
    for (let i = 0; i < 8; i++) { const x = pox + ((hash(i * 3) * pw + Math.sin(t * .7 + i) * 12) % pw), y = 104 + hash(i * 5) * 30 + Math.sin(t * 1.1 + i * 2) * 5; if (Math.floor(t * 2 + i) % 3) PR(x, y, 1, 1, '#d8ff8a'); }
  }
