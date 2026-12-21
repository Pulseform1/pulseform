  /* ---------- space: the sky turning to black, clouds, Earth, the Moon, the planets, the galaxy; the ship; the gauge ---------- */
  const SPAN = 250, SHX = 250, SHY = 470;
  let cam = 0, shipA = 0, thrust = 0, T = 0;
  const yAt = A => SHY + (cam - A) * SPAN;
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mix = (a, b, k) => { const x = hex(a), y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',') + ')'; };
  const SKY = [[-1, '#a8e0ff'], [0, '#8fd3ff'], [1, '#4a9be8'], [2, '#1d3f8f'], [2.8, '#0a1230'], [3.5, '#05060f'], [6.5, '#0a0618'], [8.5, '#170b28'], [9.2, '#22123a'], [10.5, '#080818'], [13, '#000000']];
  const skyAt = A => { for (let i = 1; i < SKY.length; i++) if (A <= SKY[i][0]) { const [a0, c0] = SKY[i - 1], [a1, c1] = SKY[i]; return mix(c0, c1, cl((A - a0) / (a1 - a0), 0, 1)); } return SKY[SKY.length - 1][1]; };
  const STARS = Array.from({ length: 240 }, (_, i) => { const r = rng(i * 7919 + 13); return { x: r(), y: r(), d: .15 + r() * .85, s: r() < .1 ? 2.4 : r() < .4 ? 1.6 : 1, tw: r() * TAU }; });
  const CLOUDS = Array.from({ length: 14 }, (_, i) => { const r = rng(i * 131 + 7); return { a: .55 + r() * 1.3, x: r(), w: 120 + r() * 200, sp: 6 + r() * 14 }; });
  const ROCKS = Array.from({ length: 40 }, (_, i) => { const r = rng(i * 977 + 3); return { a: 6 + (r() - .5) * .5, x: r(), s: 4 + r() * 14, sp: 10 + r() * 30, rot: r() * TAU }; });
  const FAR = Array.from({ length: 16 }, (_, i) => { const r = rng(i * 4441 + 9); return { a: 10 + r() * 3.5, x: .08 + r() * .84, s: 20 + r() * 60, c: ['#c58cff', '#5ff0ff', '#ff9ad5', '#ffd76a'][i % 4], rot: r() * TAU }; });
  const FX = [];
  function fxStep(dt) { for (let i = FX.length - 1; i >= 0; i--) { const p = FX[i]; p.t += dt; if (p.t > p.life) { FX.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; } }
  function drawSpace(g) {
    const V = K.view, W = V.x1 - V.x0, H = V.y1 - V.y0;
    const gr = g.createLinearGradient(0, V.y0, 0, V.y1); gr.addColorStop(0, skyAt(cam + (SHY - V.y0) / SPAN)); gr.addColorStop(1, skyAt(cam - (V.y1 - SHY) / SPAN)); g.fillStyle = gr; g.fillRect(V.x0, V.y0, W, H);
    // stars fade in above the sky; nearer ones slide past faster
    const sa = cl((cam - 1.6) / 1.4, 0, 1); if (sa > 0) { for (const s of STARS) { const y = V.y0 + (((s.y * H + cam * SPAN * s.d * .35) % H) + H) % H, a = sa * (.55 + .45 * Math.sin(T * 2 + s.tw)); g.globalAlpha = a; g.fillStyle = s.d > .8 ? '#ffffff' : '#bfd6ff'; g.fillRect(V.x0 + s.x * W, y, s.s, s.s); } g.globalAlpha = 1; }
    // far galaxies past the pulse-billion line
    for (const f of FAR) { const y = yAt(f.a); if (y < V.y0 - 100 || y > V.y1 + 100) continue; g.save(); g.translate(V.x0 + f.x * W, y); g.rotate(f.rot + T * .02); const rg = g.createRadialGradient(0, 0, 0, 0, 0, f.s); rg.addColorStop(0, f.c); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.globalAlpha = .55; g.scale(1, .45); g.beginPath(); g.arc(0, 0, f.s, 0, TAU); g.fill(); g.restore(); }
    // the galaxy at 1 in a pulse-billion: a golden spiral
    { const y = yAt(9.3); if (y > V.y0 - 400 && y < V.y1 + 400) { g.save(); g.translate(930, y); g.rotate(T * .05); g.globalCompositeOperation = 'lighter';
      for (let arm = 0; arm < 2; arm++) for (let i = 0; i < 90; i++) { const t = i / 90, a = arm * Math.PI + t * 4.2, r = 20 + t * 260; g.globalAlpha = (1 - t) * .5; g.fillStyle = i % 3 ? '#ffd76a' : '#ff9ad5'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r * .5, 8 * (1 - t) + 2, 0, TAU); g.fill(); }
      const cg = g.createRadialGradient(0, 0, 0, 0, 0, 120); cg.addColorStop(0, 'rgba(255,240,200,.9)'); cg.addColorStop(1, 'rgba(255,200,100,0)'); g.globalAlpha = 1; g.fillStyle = cg; g.beginPath(); g.ellipse(0, 0, 120, 70, 0, 0, TAU); g.fill(); g.restore(); } }
    // Saturn, Jupiter, the asteroid belt, Mars, the Moon
    planet(g, 980, yAt(8), 80, '#e9cf96', '#c9a86a', true); planet(g, 1040, yAt(7), 130, '#e8b98a', '#b8875a', false, 1);
    for (const r of ROCKS) { const y = yAt(r.a); if (y < V.y0 - 30 || y > V.y1 + 30) continue; const x = V.x0 + ((r.x * W + T * r.sp) % W + W) % W; g.save(); g.translate(x, y); g.rotate(r.rot + T * .3); g.fillStyle = '#8a7a66'; g.beginPath(); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, rr = r.s * (.75 + ((k * 37) % 5) / 10); g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(-r.s * .2, -r.s * .2, r.s * .35, 0, TAU); g.fill(); g.restore(); }
    planet(g, 1010, yAt(5), 62, '#e07a4c', '#a8502e'); planet(g, 990, yAt(4), 72, '#e6e4dc', '#b9b6ad', false, 0, 1);
    // Earth below you once you're above the sky
    { const y = yAt(1.9) + 1500; if (y - 1500 < V.y1 + 50) { g.save(); const eg = g.createRadialGradient(640, y, 1350, 640, y, 1560); eg.addColorStop(0, '#2a6fd6'); eg.addColorStop(.92, '#4aa3ff'); eg.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = eg; g.beginPath(); g.arc(640, y, 1560, 0, TAU); g.fill(); g.fillStyle = '#3f9a52'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(200 + i * 210, y - 1420 + (i % 2) * 30, 90, 26, 0, 0, TAU); g.fill(); } g.restore(); } }
    // clouds drifting by
    for (const c of CLOUDS) { const y = yAt(c.a); if (y < V.y0 - 60 || y > V.y1 + 60) continue; const x = V.x0 + ((c.x * (W + 400) + T * c.sp) % (W + 400)) - 200; g.fillStyle = 'rgba(255,255,255,.85)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * c.w * .25, y - Math.sin(k * 1.7) * 14, c.w * .28, 26, 0, 0, TAU); g.fill(); } }
    // the ground and the launch pad
    { const y = yAt(0) + 46; if (y < V.y1 + 10) { g.fillStyle = '#3f8f4a'; g.fillRect(V.x0, y, W, V.y1 - y + 10); g.fillStyle = '#5fae5a'; g.fillRect(V.x0, y, W, 10); g.fillStyle = '#596270'; g.fillRect(SHX - 90, y - 10, 180, 12); g.fillStyle = '#7d8794'; g.fillRect(SHX + 60, y - 140, 14, 140); for (let k = 0; k < 6; k++) g.fillRect(SHX + 42, y - 130 + k * 22, 32, 4); } }
  }
  function planet(g, x, y, r, c1, c2, ring, bands, craters) { if (y < K.view.y0 - r * 2.5 || y > K.view.y1 + r * 2.5) return; g.save();
    if (ring) { g.strokeStyle = 'rgba(240,215,160,.55)'; g.lineWidth = r * .22; g.beginPath(); g.ellipse(x, y, r * 1.9, r * .5, -.25, Math.PI, TAU); g.stroke(); }
    const pg = g.createRadialGradient(x - r * .4, y - r * .4, r * .1, x, y, r); pg.addColorStop(0, c1); pg.addColorStop(1, c2); g.fillStyle = pg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (bands) { g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); for (let k = -3; k <= 3; k++) { g.fillStyle = k % 2 ? 'rgba(150,90,50,.35)' : 'rgba(255,235,200,.25)'; g.fillRect(x - r, y + k * r * .26 - r * .06, r * 2, r * .12); } g.fillStyle = 'rgba(190,80,50,.6)'; g.beginPath(); g.ellipse(x + r * .35, y + r * .3, r * .18, r * .1, 0, 0, TAU); g.fill(); g.restore(); }
    if (craters) { g.fillStyle = 'rgba(0,0,0,.12)'; for (const [a, b, s] of [[-.3, -.2, .18], [.25, .1, .12], [-.05, .35, .1], [.35, -.35, .08]]) { g.beginPath(); g.arc(x + a * r, y + b * r, s * r, 0, TAU); g.fill(); } }
    if (ring) { g.strokeStyle = 'rgba(240,215,160,.75)'; g.lineWidth = r * .22; g.beginPath(); g.ellipse(x, y, r * 1.9, r * .5, -.25, 0, Math.PI); g.stroke(); }
    g.restore(); }
  // the ship: a little rocket with a flame that grows with thrust
  function drawShip(g, x, y, k) { k = k || 1; g.save(); g.translate(x, y + Math.sin(T * 3) * 3); g.scale(k, k);
    const fl = 26 + thrust * 70 + Math.sin(T * 40) * 6; const fg = g.createLinearGradient(0, 40, 0, 40 + fl); fg.addColorStop(0, '#fff6c8'); fg.addColorStop(.4, '#ffb43a'); fg.addColorStop(1, 'rgba(255,90,40,0)'); g.fillStyle = fg; g.beginPath(); g.moveTo(-14, 38); g.quadraticCurveTo(0, 40 + fl * 1.1, 14, 38); g.fill();
    g.fillStyle = '#ff8a3c'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 16, 10); g.lineTo(s * 34, 42); g.lineTo(s * 14, 38); g.fill(); }
    const bg = g.createLinearGradient(-20, 0, 20, 0); bg.addColorStop(0, '#c9d4e2'); bg.addColorStop(.45, '#ffffff'); bg.addColorStop(1, '#9aa8b8'); g.fillStyle = bg; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(26, -34, 22, 20, 16, 40); g.lineTo(-16, 40); g.bezierCurveTo(-22, 20, -26, -34, 0, -62); g.fill();
    g.fillStyle = '#ff8a3c'; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(9, -52, 13, -44, 14, -38); g.lineTo(-14, -38); g.bezierCurveTo(-13, -44, -9, -52, 0, -62); g.fill();
    g.fillStyle = '#1b2a44'; g.beginPath(); g.arc(0, -14, 10, 0, TAU); g.fill(); g.fillStyle = '#5ff0ff'; g.beginPath(); g.arc(0, -14, 7, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(-2.5, -16.5, 2.4, 0, TAU); g.fill();
    g.fillStyle = '#5ff0ff'; g.fillRect(-1.5, 6, 3, 26); g.restore(); }
  function shipFx(dt) { if (thrust > .05) for (let i = 0; i < Math.ceil(thrust * 4); i++) FX.push({ x: SHX + (R() - .5) * 18, y: yAt(shipA) + 46, vx: (R() - .5) * 60, vy: 140 + R() * 160, t: 0, life: .5 + R() * .4, c: R() < .5 ? '#ffb43a' : '#fff1b8', s: 3 + R() * 5 }); fxStep(dt); }
  function drawFx(g) { for (const p of FX) { const a = 1 - p.t / p.life; g.globalAlpha = a; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * (p.big ? 1 : a + .3), 0, TAU); g.fill(); } g.globalAlpha = 1; }
  // the gauge up the right side: every band of space, where you are, and your best
  const GX = 1222, GT = 96, GB = 640, GMAX = 9.3;
  const gy = A => GB - cl(A / GMAX, 0, 1) * (GB - GT);
  function drawGauge(g, best) {
    g.fillStyle = 'rgba(5,8,20,.55)'; rr(g, GX - 14, GT - 22, 28, GB - GT + 44, 14); g.fill();
    const lg = g.createLinearGradient(0, GB, 0, GT); lg.addColorStop(0, '#8fd3ff'); lg.addColorStop(.3, '#3a62c8'); lg.addColorStop(.7, '#7a4cc8'); lg.addColorStop(.77, '#ffd76a'); lg.addColorStop(1, '#5ff0ff'); g.fillStyle = lg; rr(g, GX - 4, GT, 8, GB - GT, 4); g.fill();
    for (const z of ZONES) { const y = gy(z[0]); g.fillStyle = z[0] === 9 ? '#ffd76a' : 'rgba(255,255,255,.55)'; g.fillRect(GX - 12, y - 1, z[0] === 9 ? 24 : 8, 2); }
    g.font = HF(10); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = '#ffd76a'; g.fillText('1 IN A PULSE-BILLION', GX - 18, gy(9));
    if (best > 0) { const y = gy(best); g.fillStyle = '#ff9ad5'; g.beginPath(); g.moveTo(GX + 14, y); g.lineTo(GX + 22, y - 5); g.lineTo(GX + 22, y + 5); g.fill(); }
    const y = gy(shipA); g.fillStyle = '#fff'; g.beginPath(); g.arc(GX, y, 8, 0, TAU); g.fill(); g.fillStyle = '#5ff0ff'; g.beginPath(); g.arc(GX, y, 5, 0, TAU); g.fill(); }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
