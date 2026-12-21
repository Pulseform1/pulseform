  /* ---------- space, drawn to look real: a dusk launch in misty mountains, clouds, the blue limb of Earth, nebulas and
     the Milky Way, shaded planets with real-looking surfaces, a spiral galaxy; the rocket; the altitude gauge.
     The detailed pictures are worked out pixel by pixel from layered noise, once, a few at a time while the menu is up,
     so each frame only copies pictures (smooth on Chromebooks) ---------- */
  const SPAN = 250, SHX = 250, SHY = 470;
  let cam = 0, shipA = 0, thrust = 0, T = 0;
  const yAt = A => SHY + (cam - A) * SPAN;
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')'; };
  const SKY = [[-1.2, '#f6b27a'], [-.55, '#d98a86'], [0, '#7a6aa8'], [.6, '#3f5aa8'], [1.3, '#24438f'], [2, '#122a66'], [2.8, '#08112e'], [3.5, '#04060f'], [6, '#05050f'], [9, '#07050f'], [13, '#000000']];
  const skyAt = A => { for (let i = 1; i < SKY.length; i++) if (A <= SKY[i][0]) { const [a0, c0] = SKY[i - 1], [a1, c1] = SKY[i]; return mix(c0, c1, cl((A - a0) / (a1 - a0), 0, 1)); } return SKY[SKY.length - 1][1]; };
  const mk = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const glowDot = (g, x, y, r, c, a) => { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  // smooth noise, and noise in layers (fine detail on top of broad shapes)
  const NP = new Uint8Array(512); { const r = rng(99), p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) NP[i] = p[i & 255]; }
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), h = (i, j) => NP[(NP[(xi + i) & 255] + yi + j) & 511] / 255, a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y, o = 5) => { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); n += a; a *= .5; f *= 2.03; } return s / n; };
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function bakePx(w, h, fn) { return mk(w, h, g => { const im = g.createImageData(w, h), d = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y); if (!c) continue; const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3]; } g.putImageData(im, 0, 0); }); }
  // the pictures to work out, one per frame until all are ready
  const BK = {}, BQ = [];
  const bake = (k, fn) => { BQ.push([k, fn]); };
  function bakeStep(n) { for (let i = 0; i < (n || 1) && BQ.length; i++) { const [k, fn] = BQ.shift(); BK[k] = fn(); } }
  // nebulas: glowing gas twisted by noise, with dark lanes of dust
  const NEBS = [[3.7, .76, [70, 110, 255], [150, 90, 255], 1], [5.5, .22, [255, 80, 150], [130, 70, 255], 2], [7.5, .72, [60, 220, 200], [80, 110, 255], 3], [9.5, .3, [255, 200, 110], [255, 110, 200], 4]];
  NEBS.forEach(([a, x, c1, c2, s], n) => bake('neb' + n, () => bakePx(320, 220, (px, py) => { const nx = px / 320 * 3 + s * 7, ny = py / 220 * 2 + s * 3, q = fbm(nx, ny, 4), d = fbm(nx + q * 1.9, ny + q * 1.5, 5), ex = (px / 320 - .5) * 2, ey = (py / 220 - .5) * 2, fall = sm(0, .6, 1 - (ex * ex + ey * ey));
    const dens = sm(.42, .78, d) * fall, dust = sm(.5, .72, fbm(nx * 2.4 + 9, ny * 2.4, 4)); if (dens < .01) return null; const k = fbm(nx * 1.7 + 4, ny * 1.7, 3), a2 = dens * (1 - dust * .75);
    return [c1[0] + (c2[0] - c1[0]) * k, c1[1] + (c2[1] - c1[1]) * k, c1[2] + (c2[2] - c1[2]) * k, Math.min(255, a2 * 210)]; })));
  // the Milky Way: a long band of faint stars and dust
  bake('milky', () => { const c = bakePx(640, 170, (px, py) => { const t = Math.abs(py / 170 - .5) * 2, band = Math.exp(-t * t * 5), n = fbm(px / 640 * 8, py / 170 * 2.2, 5), dust = sm(.52, .7, fbm(px / 640 * 14 + 5, py / 170 * 4, 4)), a = band * sm(.3, .8, n) * (1 - dust * .8); if (a < .01) return null; return [215 + n * 40, 200 + n * 30, 230, a * 150]; });
    const g = c.getContext('2d'), r = rng(5); for (let i = 0; i < 1400; i++) { const x = r() * 640, y = 85 + (r() + r() + r() - 1.5) * 60; g.fillStyle = 'rgba(255,250,240,' + (.25 + r() * .6) + ')'; g.fillRect(x, y, r() < .1 ? 1.5 : .8, r() < .1 ? 1.5 : .8); } return c; });
  // a planet: each pixel lit like a ball in sunlight, with a surface from noise, darker at the rim
  const LV = [-.55, -.5, .67], LL = Math.hypot(...LV), L = LV.map(v => v / LL);
  function planetPx(r, surf) { return bakePx(r * 2 + 2, r * 2 + 2, (px, py) => { const nx = (px - r) / r, ny = (py - r) / r, d2 = nx * nx + ny * ny; if (d2 > 1.0) return null; const nz = Math.sqrt(1 - d2), lam = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]), lit = .05 + .95 * Math.pow(lam, .85), u = Math.atan2(nx, nz), v = Math.asin(cl(ny, -1, 1)); const c = surf(u, v, nx, ny), limb = .55 + .45 * Math.pow(nz, .5), edge = cl((1 - Math.sqrt(d2)) * r, 0, 1); return [c[0] * lit * limb, c[1] * lit * limb, c[2] * lit * limb, 255 * edge]; }); }
  const SURF = {
    moon: (u, v) => { const m = sm(.5, .62, fbm(u * 1.6 + 3, v * 1.6 + 1, 4)), f = fbm(u * 9, v * 9, 4), c = 200 - m * 75 + (f - .5) * 40; return [c, c, c * .98]; },
    mars: (u, v, nx, ny) => { const dk = sm(.52, .66, fbm(u * 2.2 + 7, v * 2.2, 5)), f = fbm(u * 7, v * 7, 4); let c = [205 - dk * 80 + (f - .5) * 30, 110 - dk * 50 + (f - .5) * 18, 68 - dk * 25]; const cap = sm(.86, .93, Math.abs(ny) + (fbm(u * 4, v * 4, 3) - .5) * .08); return c.map((x, i) => x + ([240, 236, 230][i] - x) * cap); },
    jupiter: (u, v) => { const w = fbm(u * 2.4, v * 5, 5), b = Math.sin(v * 15 + w * 4.2) * .5 + .5, t = fbm(u * 8 + w * 3, v * 20, 4), A = [158, 104, 72], Bc = [210, 165, 120], C = [240, 224, 196]; let c = b < .5 ? A.map((x, i) => x + (Bc[i] - x) * sm(0, .5, b)) : Bc.map((x, i) => x + (C[i] - x) * sm(.5, 1, b)); c = c.map(x => x + (t - .5) * 26); const sx = (u - .55) / .32, sy = (v - .38) / .11, sd = sx * sx + sy * sy; if (sd < 1) { const k = sm(1, .3, sd); c = c.map((x, i) => x + ([200, 95, 70][i] - x) * k * .9); } return c; },
    saturn: (u, v) => { const w = fbm(u * 2, v * 4, 4), b = Math.sin(v * 12 + w * 2.5); return [228 + b * 14, 202 + b * 16, 150 + b * 14]; },
    ice: (u, v) => { const b = Math.sin(v * 9 + fbm(u * 2, v * 3, 3) * 2); return [110 + b * 8, 175 + b * 10, 230 + b * 6]; } };
  const PL = [[4, 990, 74, 'moon', '200,210,255'], [5, 1010, 62, 'mars', '255,150,110'], [7, 1050, 132, 'jupiter', '255,210,160'], [8, 990, 78, 'saturn', '255,225,170'], [8.55, 560, 46, 'ice', '120,200,255']];
  PL.forEach(([a, x, r, k, glow]) => bake('pl' + k, () => { const body = planetPx(r, SURF[k]), m = Math.round(r * (k === 'saturn' ? 2.4 : 1.5)), S = m * 2;
    return mk(S, S, g => { const ag = g.createRadialGradient(m, m, r * .96, m, m, r * 1.35); ag.addColorStop(0, 'rgba(' + glow + ',.32)'); ag.addColorStop(1, 'rgba(' + glow + ',0)'); g.fillStyle = ag; g.fillRect(0, 0, S, S);
      let ring = null; if (k === 'saturn') ring = bakePx(S, S, (px, py) => { const x = px - m, y = py - m, c = Math.cos(.32), s = Math.sin(.32), rx = x * c + y * s, ry = (-x * s + y * c) / .26, rad = Math.hypot(rx, ry) / r; if (rad < 1.28 || rad > 2.3) return null; const bands = .55 + .45 * Math.sin(rad * 46) * Math.sin(rad * 13), gap = rad > 1.93 && rad < 2.0 ? .08 : 1, a = bands * gap * sm(1.28, 1.38, rad) * sm(2.3, 2.15, rad); return [232, 214, 176, a * 200]; });
      if (ring) { g.save(); g.beginPath(); g.rect(0, 0, S, m); g.clip(); g.drawImage(ring, 0, 0); g.restore(); }
      g.drawImage(body, m - r - 1, m - r - 1);
      if (ring) { g.save(); g.beginPath(); g.rect(0, m, S, m); g.clip(); g.drawImage(ring, 0, 0); g.restore(); } }); }));
  // Earth from orbit: oceans, land, deserts and clouds on a huge lit sphere; only its top shows, at the bottom of the screen
  bake('earth', () => bakePx(900, 210, (px, py) => { const R = 750, dx = (px - 450) / R, dy = (py - 760) / R, d2 = dx * dx + dy * dy; if (d2 > 1) return null; const nz = Math.sqrt(1 - d2), lam = Math.max(0, dx * L[0] + dy * L[1] + nz * L[2]), u = Math.atan2(dx, nz) * 3, v = Math.asin(cl(dy, -1, 1)) * 3;
    const land = fbm(u * 1.4 + 5, v * 1.4 + 2, 6), isL = sm(.53, .56, land), dry = sm(.55, .7, fbm(u * 2 + 9, v * 2, 4)); let c = [18 + (1 - isL) * 10, 60 + (land * 60) * (1 - isL), 140 + land * 50 * (1 - isL)];
    if (isL > 0) { const lc = [70 + dry * 120, 110 + dry * 60, 60 + dry * 20]; c = c.map((x, i) => x + (lc[i] - x) * isL); }
    const cl2 = sm(.5, .72, fbm(u * 3 + 20, v * 6 + 4, 5)); c = c.map(x => x + (250 - x) * cl2 * .9); const lit = .1 + .9 * Math.pow(lam, .8), haze = Math.pow(1 - nz, 3); c = c.map((x, i) => (x * lit) * (1 - haze) + [120, 180, 255][i] * haze * (.4 + lit * .6)); return [c[0], c[1], c[2], 255]; }));
  // clouds near the ground: puffy, lit warm from above by the low sun, blue-grey underneath
  for (let n = 0; n < 4; n++) bake('cloud' + n, () => bakePx(220, 90, (px, py) => { const ex = (px / 220 - .5) * 2, ey = (py / 90 - .62) * 2.2, fall = cl(1 - ex * ex - (ey > 0 ? ey * ey * 3 : ey * ey * .7), 0, 1), d = fbm(px * .03 + n * 9, py * .05 + n, 5) * fall; const a = sm(.18, .4, d); if (a < .01) return null; const top = cl(1 - py / 90 + (d - .3) * .8, 0, 1); return [130 + top * 125, 115 + top * 105, 150 + top * 60, a * 235]; }));
  // the mountains at the launch site, in misty layers, with town lights at their feet
  bake('land', () => mk(1600, 420, (g, w, h) => { const layers = [[.0025, 120, 150, '#8a6f98', .6], [.004, 170, 120, '#5a4677', .8], [.006, 230, 90, '#2e2448', .95], [.009, 300, 60, '#191428', 1]];
    for (const [f, base, amp, col, a] of layers) { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) { const n = fbm(x * f + base, base * .1, 5), rid = 1 - Math.abs(n * 2 - 1); g.lineTo(x, base + (1 - (n * .6 + rid * .4)) * amp); } g.lineTo(w, h); g.fill(); const hz = g.createLinearGradient(0, base, 0, h); hz.addColorStop(0, 'rgba(255,170,150,0)'); hz.addColorStop(1, 'rgba(255,170,150,' + (.18 * (1 - a) + .04) + ')'); g.fillStyle = hz; g.fill(); }
    g.globalAlpha = 1; const r = rng(31); for (let i = 0; i < 260; i++) { const x = r() * w, y = 345 + r() * 70; g.fillStyle = r() < .8 ? 'rgba(255,205,140,' + (.4 + r() * .6) + ')' : 'rgba(170,215,255,.8)'; g.fillRect(x, y, r() < .2 ? 2 : 1.2, r() < .2 ? 2 : 1.2); } }));
  // the galaxy at 1 in a pulse-billion
  bake('gal', () => mk(900, 900, (g, w) => { const c = w / 2, r = rng(4242); g.globalCompositeOperation = 'lighter'; const cg = g.createRadialGradient(c, c, 0, c, c, 220); cg.addColorStop(0, 'rgba(255,244,215,.95)'); cg.addColorStop(.25, 'rgba(255,205,140,.45)'); cg.addColorStop(1, 'rgba(255,150,80,0)'); g.fillStyle = cg; g.fillRect(0, 0, w, w);
    for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 1500; i++) { const t = Math.pow(r(), .8), a = arm * TAU / 3 + t * 5.4 + (r() - .5) * .45, d = 26 + t * 400, sp = 22 * (1 + t), x = c + Math.cos(a) * d + (r() - .5) * sp, y = c + Math.sin(a) * d + (r() - .5) * sp, col = t < .25 ? '255,225,175' : r() < .55 ? '175,190,255' : r() < .5 ? '255,160,210' : '210,230,255'; g.fillStyle = 'rgba(' + col + ',' + (.2 + r() * .55) * (1 - t * .55) + ')'; const s = r() < .04 ? 2.2 : 1.1; g.fillRect(x, y, s, s); }
    for (let i = 0; i < 60; i++) { const a = r() * TAU, d = 50 + r() * 340; glowDot(g, c + Math.cos(a) * d, c + Math.sin(a) * d, 26 + r() * 46, r() < .5 ? 'rgba(255,120,200,.1)' : 'rgba(120,150,255,.1)', 1); } }));
  // stars: many small ones of slightly different colours, a few bright ones with a soft glow
  const STARS = Array.from({ length: 420 }, (_, i) => { const r = rng(i * 7919 + 13), d = r(); return { x: r(), y: r(), d: .1 + d * .9, s: d > .985 ? 2.2 : d > .9 ? 1.5 : d > .55 ? 1.05 : .75, c: ['#ffffff', '#d6e2ff', '#fff0d8', '#e2d8ff', '#ffd9c2'][Math.floor(r() * 5)], tw: r() * TAU, sp: .5 + r() * 2 }; });
  const SHOOT = [];
  const CLOUDS = Array.from({ length: 12 }, (_, i) => { const r = rng(i * 131 + 7); return { a: .5 + r() * 1.35, x: r(), w: 300 + r() * 340, sp: 5 + r() * 12, k: i % 4, f: r() < .5 }; });
  const ROCKS = Array.from({ length: 46 }, (_, i) => { const r = rng(i * 977 + 3); return { a: 6 + (r() - .5) * .5, x: r(), s: 4 + r() * 15, sp: 10 + r() * 30, rot: r() * TAU, sh: Array.from({ length: 9 }, () => .7 + r() * .4) }; });
  const FX = [];
  function fxStep(dt) { for (let i = FX.length - 1; i >= 0; i--) { const p = FX[i]; p.t += dt; if (p.t > p.life) { FX.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; if (p.k === 'smoke') { p.vx *= 1 - .9 * dt; p.vy *= 1 - .9 * dt; } } }
  function drawSpace(g) {
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0, sp = cl((cam - 1.6) / 1.6, 0, 1);
    const gr = g.createLinearGradient(0, V.y0, 0, V.y1); for (let k = 0; k <= 6; k++) gr.addColorStop(k / 6, skyAt(cam + (SHY - (V.y0 + H * k / 6)) / SPAN)); g.fillStyle = gr; g.fillRect(V.x0, V.y0, W, H);
    // the low sun's glow, behind the mountains, while you're still in the air
    const sunA = cl(1 - cam / 1.6, 0, 1); if (sunA > 0) { glowDot(g, V.x0 + W * .8, yAt(0) - 40, 620, 'rgba(255,170,110,.55)', sunA); glowDot(g, V.x0 + W * .8, yAt(0) - 30, 160, 'rgba(255,230,190,.8)', sunA); }
    // stars, the Milky Way and the nebulas fade in as the air thins
    if (sp > 0) { if (BK.milky) { g.save(); g.globalAlpha = sp * .85; g.translate(640, SHY + (cam - 5.5) * SPAN * .25); g.rotate(-.42); g.drawImage(BK.milky, -1300, -330, 2600, 660); g.restore(); }
      for (let n = 0; n < NEBS.length; n++) { const img = BK['neb' + n]; if (!img) continue; const [a, x] = NEBS[n], y = SHY + (cam - a) * SPAN * .55; if (y < V.y0 - 520 || y > V.y1 + 520) continue; g.globalAlpha = sp * .9; g.drawImage(img, V.x0 + x * W - 700, y - 480, 1400, 960); } g.globalAlpha = 1;
      for (const s of STARS) { const y = V.y0 + (((s.y * H + cam * SPAN * s.d * .3) % H) + H) % H, x = V.x0 + s.x * W, a = sp * (.5 + .5 * (.5 + .5 * Math.sin(T * s.sp + s.tw))); g.globalAlpha = a; g.fillStyle = s.c; g.fillRect(x, y, s.s, s.s); if (s.s > 2) glowDot(g, x + 1, y + 1, 7, 'rgba(220,230,255,.5)', a * .6); } g.globalAlpha = 1;
      if (R() < .004 && SHOOT.length < 2) SHOOT.push({ x: V.x0 + R() * W, y: V.y0 + R() * H * .5, vx: -500 - R() * 400, vy: 220 + R() * 160, t: 0 });
      for (let i = SHOOT.length - 1; i >= 0; i--) { const s = SHOOT[i]; s.t += 1 / 60; s.x += s.vx / 60; s.y += s.vy / 60; if (s.t > .9) { SHOOT.splice(i, 1); continue; } const lg = g.createLinearGradient(s.x, s.y, s.x - s.vx * .12, s.y - s.vy * .12); lg.addColorStop(0, 'rgba(255,255,255,' + sp * (1 - s.t) * .8 + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = lg; g.lineWidth = 1.4; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * .12, s.y - s.vy * .12); g.stroke(); } }
    // the galaxy
    if (BK.gal) { const y = yAt(9.4); if (y > V.y0 - 600 && y < V.y1 + 600) { g.save(); g.translate(900, y); glowDot(g, 0, 0, 260, 'rgba(255,200,130,.22)', 1); g.rotate(-.25); g.scale(1.35, .72); g.rotate(T * .03); g.globalCompositeOperation = 'lighter'; g.drawImage(BK.gal, -450, -450); g.restore(); } }
    // the planets and the asteroid belt
    for (const [a, x, r, k] of PL) { const img = BK['pl' + k]; if (!img) continue; const y = yAt(a); if (y < V.y0 - r * 3 || y > V.y1 + r * 3) continue; g.drawImage(img, x - img.width / 2, y - img.height / 2); }
    for (const r of ROCKS) { const y = yAt(r.a); if (y < V.y0 - 30 || y > V.y1 + 30) continue; const x = V.x0 + ((r.x * W + T * r.sp) % W + W) % W; g.save(); g.translate(x, y); g.rotate(r.rot + T * .3); const rg = g.createRadialGradient(-r.s * .4, -r.s * .4, 1, 0, 0, r.s * 1.1); rg.addColorStop(0, '#a8987f'); rg.addColorStop(.6, '#5c5044'); rg.addColorStop(1, '#221c18'); g.fillStyle = rg; g.beginPath(); r.sh.forEach((k, i) => { const a = i / 9 * TAU; g.lineTo(Math.cos(a) * r.s * k, Math.sin(a) * r.s * k); }); g.fill(); g.restore(); }
    // Earth's limb with its thin glowing air, at the bottom of the screen once you're in orbit
    { const ea = cl((cam - 1.95) / .5, 0, 1), top = yAt(2.05); if (ea > 0 && BK.earth && top < V.y1 + 40) { g.save(); g.globalAlpha = ea; const cy = top + 1500; const at = g.createRadialGradient(640, cy, 1494, 640, cy, 1560); at.addColorStop(0, 'rgba(140,200,255,.9)'); at.addColorStop(.25, 'rgba(90,160,255,.35)'); at.addColorStop(1, 'rgba(60,110,255,0)'); g.fillStyle = at; g.beginPath(); g.arc(640, cy, 1560, 0, TAU); g.fill(); g.drawImage(BK.earth, 640 - 900, top - 10, 1800, 420); g.restore(); } }
    // clouds drifting past
    for (const c of CLOUDS) { const img = BK['cloud' + c.k]; if (!img) continue; const y = yAt(c.a); if (y < V.y0 - 120 || y > V.y1 + 120) continue; const x = V.x0 + ((c.x * (W + 700) + T * c.sp) % (W + 700)) - 350; g.save(); g.globalAlpha = cl(1.15 - (c.a - 1.1), .3, .95); g.translate(x, y); if (c.f) g.scale(-1, 1); g.drawImage(img, -c.w / 2, -c.w * .2, c.w, c.w * .41); g.restore(); }
    // the launch site
    { const y = yAt(0) + 84; if (y - 420 < V.y1) { if (BK.land) g.drawImage(BK.land, V.x0 - 160 - cam * 30, y - 410 + cam * 90, 1600, 420); const gg = g.createLinearGradient(0, y, 0, y + 240); gg.addColorStop(0, '#1a1528'); gg.addColorStop(1, '#07060e'); g.fillStyle = gg; g.fillRect(V.x0, y, W, V.y1 - y + 10); drawPad(g, y); } }
  }
  // the launch pad and its tower: concrete, a steel lattice, service arms, a lightning mast with a red light
  function drawPad(g, y) { g.fillStyle = '#2a2b36'; g.fillRect(SHX - 130, y - 8, 260, 10); const pg = g.createLinearGradient(0, y - 8, 0, y + 2); pg.addColorStop(0, 'rgba(255,255,255,.12)'); pg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = pg; g.fillRect(SHX - 130, y - 8, 260, 10);
    for (let k = 0; k < 8; k++) { const on = Math.sin(T * 3 + k * .7) > 0; if (on) glowDot(g, SHX - 120 + k * 34, y - 4, 8, 'rgba(255,210,120,.9)', .8); }
    const tx = SHX + 52, th = 200; g.strokeStyle = '#3c4152'; g.lineWidth = 2; g.beginPath(); g.moveTo(tx, y - 8); g.lineTo(tx, y - th); g.moveTo(tx + 22, y - 8); g.lineTo(tx + 22, y - th); g.stroke();
    g.lineWidth = 1; for (let k = 0; k < th - 10; k += 16) { g.beginPath(); g.moveTo(tx, y - 8 - k); g.lineTo(tx + 22, y - 24 - k); g.moveTo(tx + 22, y - 8 - k); g.lineTo(tx, y - 24 - k); g.moveTo(tx, y - 8 - k); g.lineTo(tx + 22, y - 8 - k); g.stroke(); }
    if (shipA < .05) { g.strokeStyle = '#4a5063'; g.lineWidth = 3; for (const h of [60, 130]) { g.beginPath(); g.moveTo(tx, y - h); g.lineTo(SHX + 16, y - h); g.stroke(); } }
    g.strokeStyle = '#3c4152'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx + 11, y - th); g.lineTo(tx + 11, y - th - 50); g.stroke(); if (Math.sin(T * 2.5) > 0) glowDot(g, tx + 11, y - th - 52, 14, 'rgba(255,70,70,.95)', 1); }
  // the rocket: two stages, a payload fairing, grid fins, folded landing legs, three engine bells, and its exhaust
  function drawShip(g, x, y, k) { k = k || 1; g.save(); g.translate(x, y + Math.sin(T * 2.2) * 1.5); g.scale(k * .92, k * .92);
    const vac = cl((cam - 1) / 2.5, 0, 1), L1 = 60 + thrust * 120, pw = 9 + vac * 46 + thrust * 6;
    if (thrust > .03) { g.save(); g.globalCompositeOperation = 'lighter';
      // the plume: soft overlapping glows, narrow and fiery in the air, wide and faint blue in the vacuum of space
      for (let i = 0; i < 6; i++) { const t = i / 5, cy = 88 + L1 * (.1 + t * (.9 + vac * .5)), rx = 8 + pw * (.35 + t * (1 + vac * 1.3)), ry = 14 + L1 * .22 * (1 + vac), a = (1 - t) * (vac > .5 ? .26 : .34) * (.6 + thrust * .4);
        g.save(); g.translate(0, cy); g.scale(rx / ry, 1); const pg = g.createRadialGradient(0, 0, 0, 0, 0, ry); pg.addColorStop(0, vac > .5 ? 'rgba(175,190,255,' + a + ')' : 'rgba(255,175,95,' + a + ')'); pg.addColorStop(1, 'rgba(255,120,60,0)'); g.fillStyle = pg; g.fillRect(-ry, -ry, ry * 2, ry * 2); g.restore(); }
      const cg = g.createLinearGradient(0, 84, 0, 84 + L1); cg.addColorStop(0, 'rgba(255,255,250,1)'); cg.addColorStop(.35, 'rgba(255,240,200,.9)'); cg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = cg; for (const nx of [-9, 0, 9]) { g.beginPath(); g.moveTo(nx - 4, 84); g.quadraticCurveTo(nx, 84 + L1 * .95, nx + 4, 84); g.fill(); }
      if (vac < .6) for (let d = 0; d < 4; d++) glowDot(g, 0, 98 + d * L1 * .16, 9 - d * 1.5, 'rgba(255,255,230,.8)', (1 - vac) * .8);
      glowDot(g, 0, 92, 46 + thrust * 30, vac > .5 ? 'rgba(150,170,255,.35)' : 'rgba(255,170,90,.45)', 1); g.restore(); }
    const cyl = (y0, y1, dark) => { const bg = g.createLinearGradient(-15, 0, 15, 0); if (dark) { bg.addColorStop(0, '#15171c'); bg.addColorStop(.35, '#4b505c'); bg.addColorStop(.5, '#3a3e48'); bg.addColorStop(1, '#101216'); } else { bg.addColorStop(0, '#5b6272'); bg.addColorStop(.16, '#b8c0cd'); bg.addColorStop(.36, '#ffffff'); bg.addColorStop(.52, '#eef1f6'); bg.addColorStop(.82, '#8b93a3'); bg.addColorStop(1, '#4a5060'); } g.fillStyle = bg; g.fillRect(-15, y0, 30, y1 - y0); };
    // the engine bells
    for (const nx of [-9, 0, 9]) { const ng = g.createLinearGradient(nx - 5, 0, nx + 5, 0); ng.addColorStop(0, '#2a1d16'); ng.addColorStop(.4, '#b07a52'); ng.addColorStop(1, '#3a2a20'); g.fillStyle = ng; g.beginPath(); g.moveTo(nx - 3, 70); g.lineTo(nx + 3, 70); g.lineTo(nx + 5.5, 85); g.lineTo(nx - 5.5, 85); g.fill(); }
    cyl(62, 71, true);
    // first stage, its band, its folded legs and lettering
    cyl(8, 62); g.fillStyle = 'rgba(20,22,28,.85)'; g.fillRect(-15, 29, 30, 2.5); g.fillStyle = 'rgba(0,0,0,.08)'; for (const px of [-8, -1, 6]) g.fillRect(px, 8, .8, 54);
    g.fillStyle = '#1d2027'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 15, 36); g.lineTo(s * 17.5, 40); g.lineTo(s * 17.5, 70); g.lineTo(s * 15, 70); g.fill(); }
    g.save(); g.translate(2, 46); g.rotate(-Math.PI / 2); g.font = '800 7px Orbitron, sans-serif'; g.fillStyle = 'rgba(30,34,44,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ORBITRARY', 0, 0); g.restore();
    // the interstage with its grid fins
    cyl(-6, 8, true); g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = .6; for (let gx = -13; gx <= 13; gx += 3.5) { g.beginPath(); g.moveTo(gx, -6); g.lineTo(gx, 8); g.stroke(); }
    for (const s of [-1, 1]) { g.fillStyle = '#2b2f38'; g.fillRect(s > 0 ? 15 : -22, -4, 7, 7); g.strokeStyle = '#6b7282'; g.lineWidth = .6; for (let q = 1; q < 7; q += 2) { g.beginPath(); g.moveTo((s > 0 ? 15 : -22) + q, -4); g.lineTo((s > 0 ? 15 : -22) + q, 3); g.stroke(); g.beginPath(); g.moveTo(s > 0 ? 15 : -22, -4 + q); g.lineTo(s > 0 ? 22 : -15, -4 + q); g.stroke(); } }
    // second stage and the payload fairing (an ogive nose), with its seam
    cyl(-42, -6); g.fillStyle = 'rgba(20,22,28,.7)'; g.fillRect(-15, -43, 30, 1.6);
    const fg = g.createLinearGradient(-15, 0, 15, 0); fg.addColorStop(0, '#5b6272'); fg.addColorStop(.16, '#b8c0cd'); fg.addColorStop(.36, '#ffffff'); fg.addColorStop(.52, '#eef1f6'); fg.addColorStop(.82, '#8b93a3'); fg.addColorStop(1, '#4a5060'); g.fillStyle = fg; g.beginPath(); g.moveTo(-15, -42); g.bezierCurveTo(-15, -70, -7, -92, 0, -100); g.bezierCurveTo(7, -92, 15, -70, 15, -42); g.fill();
    g.strokeStyle = 'rgba(40,44,56,.35)'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, -99); g.lineTo(0, -42); g.stroke();
    // a cool rim of light from space on the shadow side
    g.strokeStyle = 'rgba(150,190,255,' + (.15 + vac * .25) + ')'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(14.4, -40); g.lineTo(14.4, 62); g.stroke();
    g.restore(); }
  // exhaust leftovers: billowing grey smoke near the ground, faint sparks in space
  function shipFx(dt) { const pad = shipA < .08, low = cam < 1.6; if (thrust > .05) for (let i = 0; i < Math.ceil(thrust * (pad ? 3 : 4)); i++) {
      if (low) FX.push({ k: 'smoke', x: SHX + (R() - .5) * 20, y: yAt(shipA) + 78 + R() * 20, vx: pad ? (R() - .5) * 280 : (R() - .5) * 50, vy: pad ? -R() * 30 : 60 + R() * 90, t: 0, life: 1.6 + R() * 1.4, s: 10 + R() * 12, c: R() < .5 ? '205,200,212' : '170,165,182' });
      else if (R() < .4) FX.push({ x: SHX + (R() - .5) * 14, y: yAt(shipA) + 90, vx: (R() - .5) * 60, vy: 160 + R() * 140, t: 0, life: .5 + R() * .4, c: R() < .5 ? '#bcd0ff' : '#ffe3c0', s: 1.5 + R() * 2 }); }
    fxStep(dt); }
  function drawFx(g) { for (const p of FX) if (p.k === 'smoke') { const a = 1 - p.t / p.life, r = p.s * (1 + p.t * 2.2); g.globalAlpha = a * .32; const sg = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); sg.addColorStop(0, 'rgba(' + p.c + ',1)'); sg.addColorStop(1, 'rgba(' + p.c + ',0)'); g.fillStyle = sg; g.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; for (const p of FX) if (p.k !== 'smoke') { const a = 1 - p.t / p.life; g.globalAlpha = a * .8; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * (p.big ? 1 : a + .3), 0, TAU); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // the altimeter up the right side: each place you can reach, where you are, and your best
  const GX = 1232, GT = 92, GB = 640, GMAX = 9.3;
  const gy = A => GB - cl(A / GMAX, 0, 1) * (GB - GT);
  function drawGauge(g, best) {
    const lg = g.createLinearGradient(0, GB, 0, GT); lg.addColorStop(0, '#ff9b8f'); lg.addColorStop(.2, '#3d6fe0'); lg.addColorStop(.5, '#6a4cff'); lg.addColorStop(.85, '#c86cff'); lg.addColorStop(.97, '#ffd76a'); lg.addColorStop(1, '#ffd76a');
    g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, GX - 3, GT, 6, GB - GT, 3); g.fill(); const fy = gy(shipA); g.fillStyle = lg; rr(g, GX - 3, fy, 6, GB - fy, 3); g.fill();
    g.font = BF(11, 800); g.textAlign = 'right'; g.textBaseline = 'middle'; g.save(); g.shadowColor = 'rgba(0,0,10,.9)'; g.shadowBlur = 6;
    for (const z of ZONES) { const y = gy(z[0]), on = shipA >= z[0] - .01; g.fillStyle = on ? z[2] : 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(GX, y, z[0] === 9 ? 5 : 3, 0, TAU); g.fill(); g.globalAlpha = on ? .95 : .4; g.fillText(z[0] === 9 ? '1 IN A PULSE-BILLION' : z[1].toUpperCase(), GX - 14, y); g.globalAlpha = 1; } g.restore();
    if (best > 0) { const y = gy(best); g.fillStyle = '#ff7ad9'; g.beginPath(); g.moveTo(GX + 9, y); g.lineTo(GX + 17, y - 5); g.lineTo(GX + 17, y + 5); g.fill(); }
    glowDot(g, GX, fy, 22, 'rgba(95,240,255,.6)', 1); g.fillStyle = '#fff'; g.beginPath(); g.arc(GX, fy, 6, 0, TAU); g.fill(); }
  function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
