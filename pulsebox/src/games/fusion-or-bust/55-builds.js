  /* ---------- the things you build, the looks you unlock, and what a crisis does to the room ---------- */
  // All in stage pixels (320 x 180). The card panel covers x > 178, so everything stands in the left part of the room.
  // A thing with a dark outline: draw the outline box, then the fill.
  const OB = (x, y, w, h, c) => { PR(x - 1, y - 1, w + 2, h + 2, OUT); PR(x, y, w, h, c); };
  const PROP = {
    coffee(x, b, t) {
      OB(x - 8, b - 9, 16, 9, '#6a4a30'); PR(x - 8, b - 9, 16, 2, '#8a6a48');
      OB(x - 5, b - 20, 10, 11, '#c8ccd4'); PR(x - 5, b - 20, 10, 3, '#e8ecf4'); PR(x - 2, b - 15, 4, 2, '#2a2a34'); PR(x - 4, b - 13, 8, 1, '#8a909c');
      OB(x - 1, b - 12, 3, 3, '#f4f0e6'); PR(x + 3, b - 18, 1, 1, (t % 1) < .5 ? '#ff5a4a' : '#5a2a2a');
      for (let i = 0; i < 3; i++) { const q = (t * .8 + i / 3) % 1; p.globalAlpha = 1 - q; PR(x + Math.round(Math.sin(q * 6 + i) * 1.5), b - 14 - q * 10, 1, 1, '#ffffff'); } p.globalAlpha = 1;
    },
    beanbag(x, b) {
      PE(x - 5, b - 4, 7, 4, OUT); PE(x - 5, b - 4, 6, 3, '#ff5fa2'); PR(x - 8, b - 6, 4, 1, '#ffa0d0');
      PE(x + 5, b - 3, 6, 3, OUT); PE(x + 5, b - 3, 5, 2, '#39d0ff'); PR(x + 3, b - 5, 3, 1, '#a0e8ff');
    },
    server(x, b, t) {
      OB(x - 6, b - 30, 12, 30, '#1c1c28'); PR(x - 6, b - 30, 12, 2, '#3a3a4a');
      for (let r = 0; r < 6; r++) { PR(x - 4, b - 27 + r * 4, 8, 3, '#2c2c3a'); const on = Math.sin(t * (3 + r) + r * 2) > 0; PR(x + 2, b - 26 + r * 4, 1, 1, on ? '#c6ff3d' : '#3a5a1a'); PR(x - 3, b - 26 + r * 4, 1, 1, (r + Math.floor(t * 4)) % 5 ? '#39d0ff' : '#ff5a4a'); }
    },
    robot(x, b, t) {
      const y = b - Math.round(Math.abs(Math.sin(t * 3)) * 1.5);
      OB(x - 4, y - 12, 8, 7, '#9aa4b4'); OB(x - 3, y - 18, 6, 5, '#c8d0dc'); PR(x - 2, y - 16, 4, 1, '#141018'); PR(x - 2 + (Math.floor(t * 1.3) % 4), y - 16, 1, 1, '#39d0ff');
      PR(x, y - 21, 1, 3, '#6a7080'); PR(x - 1, y - 22, 2, 1, Math.sin(t * 5) > 0 ? '#ff5a4a' : '#6a2a2a'); PR(x - 2, y - 10, 4, 2, '#ffd23f');
      PR(x - 4, b - 4, 3, 3, OUT); PR(x + 1, b - 4, 3, 3, OUT); PR(x - 6, y - 11, 2, 4, '#9aa4b4'); PR(x + 4, y - 11 - Math.round(Math.max(0, Math.sin(t * 2)) * 3), 2, 4, '#9aa4b4');
    },
    vault(x, b, t) {
      OB(x - 8, b - 16, 16, 16, '#4a5060'); PR(x - 6, b - 14, 12, 12, '#6a7080'); PR(x - 6, b - 14, 12, 1, '#8a90a0');
      PE(x, b - 8, 3, 3, '#c8c0a0'); const a = t * 1.5; PR(x + Math.round(Math.cos(a) * 2), b - 8 + Math.round(Math.sin(a) * 2), 1, 1, OUT); PR(x + 4, b - 10, 1, 4, '#c8c0a0');
      if ((t % 3) < .25) PR(x - 5, b - 13, 1, 1, '#ffffff');
    },
    turbine(x, b, t) {
      PR(x - 1, b - 30, 2, 30, '#d8dce4'); PR(x - 3, b - 2, 6, 2, '#8a90a0');
      for (let k = 0; k < 3; k++) { const a = t * 4 + k * TAU / 3; for (let i = 2; i < 11; i++) PR(x + Math.round(Math.cos(a) * i) - 1, b - 30 + Math.round(Math.sin(a) * i) - 1, 2, 2, '#f0f2f6'); }
      PE(x, b - 30, 2, 2, '#5fe07a');
    },
    neon(x, y, t) {
      OB(x - 9, y - 7, 18, 14, '#141018'); const on = flick() ? 0 : Math.sin(t * 13) > -.9;
      if (on) LIT(x, y, 16, '#ff5fd2', .5);
      PO([[x + 2, y - 5], [x - 4, y + 1], [x, y + 1], [x - 2, y + 6], [x + 5, y - 1], [x + 1, y - 1]], on ? '#ff9ae8' : '#5a2a4a');
    },
    trophy(x, y, t) {
      PR(x - 10, y + 6, 20, 2, '#6a4a30');
      for (const [ox, h, c] of [[-6, 9, '#ffd23f'], [0, 12, '#e8ecf4'], [6, 8, '#c87a3a']]) { OB(x + ox - 2, y + 6 - h, 5, 4, c); PR(x + ox - 1, y + 6 - h + 4, 3, h - 6, shade(c, -.3)); PR(x + ox - 2, y + 4, 5, 2, shade(c, -.4)); }
      if ((t % 2.5) < .3) PR(x - 1, y - 6, 1, 1, '#ffffff');
    },
    ticker(x, y, t) {
      OB(x - 9, y - 7, 18, 13, '#0a0c10');
      let py = 0; for (let i = 0; i < 16; i++) { const v = Math.round(Math.sin(i * .9 + t * 2) * 2 + Math.sin(i * .37 + t) * 2 - i * .25); PR(x - 8 + i, y + v, 1, 1, v <= py ? '#5fe07a' : '#ff5a4a'); py = v; }
      PR(x - 8, y + 4, 16, 1, '#2a2e3a'); PR(x + 4, y - 6, 4, 1, '#ffd23f');
    },
    map(x, y, t) {
      OB(x - 9, y - 7, 18, 13, '#2a5a8a');
      PR(x - 7, y - 5, 5, 3, '#c8b070'); PR(x - 6, y - 2, 3, 4, '#c8b070'); PR(x - 1, y - 5, 4, 2, '#7ab05a'); PR(x, y - 3, 3, 5, '#7ab05a'); PR(x + 4, y - 4, 4, 3, '#c8b070'); PR(x + 5, y + 1, 2, 2, '#7ab05a');
      for (const [px, py, k] of [[-5, -4, 0], [1, -1, 1], [6, -3, 2]]) if (Math.sin(t * 3 + k * 2) > 0) PR(x + px, y + py, 1, 1, '#ff5a4a');
    },
    plants(x, y, t) {
      PR(x - 10, y + 6, 20, 2, '#6a4a30');
      for (const [ox, c] of [[-6, '#5fe07a'], [0, '#3aa05a'], [6, '#8ae07a']]) { OB(x + ox - 2, y + 2, 4, 4, '#c87a4a'); const sw = Math.round(Math.sin(t * 1.5 + ox) * 1); PE(x + ox + sw, y - 1, 3, 3, c); PR(x + ox - 3 + sw, y - 5, 2, 2, c); PR(x + ox + 2 + sw, y - 4, 2, 2, shade(c, .3)); }
    },
    banner(x, y, t) {
      PR(x - 22, y, 44, 1, '#3a3058');
      for (let i = 0; i < 7; i++) { const fx = x - 20 + i * 6, sw = Math.round(Math.sin(t * 2 + i) * .8), c = ['#a98bff', '#ffd23f', '#5fe07a', '#ff5fd2'][i % 4]; PO([[fx, y + 1], [fx + 5, y + 1], [fx + 2.5 + sw, y + 7]], c); }
    },
  };
  // where things go, in the order you get them
  const SLOTS = { floor: [[100, 166], [122, 166], [144, 166], [14, 166], [32, 166], [164, 166]], wall: [[94, 72], [114, 92], [134, 72], [154, 92], [168, 66]], ceil: [[128, 31]] };
  function drawBuilds(t) {
    if (!run) return;
    const used = { floor: 0, wall: 0, ceil: 0 };
    for (const k of run.builds || []) { const B = BUILDS[k], L = SLOTS[B.spot], s = L[used[B.spot]++ % L.length]; PROP[k](s[0], s[1], t); }
    const L = SV && SV.looks || {};
    if (L.lights) { for (let x = 0; x < 178; x++) { const y = 33 + Math.round(Math.sin(x / 178 * Math.PI * 3) ** 2 * 4); PR(x, y, 1, 1, '#3a3058'); if (x % 8 === 4) { const c = ['#ffd23f', '#ff5fd2', '#39d0ff', '#5fe07a'][(x >> 3) % 4], on = Math.sin(t * 3 + x) > -.3; PR(x - 1, y + 1, 2, 2, on ? c : shade(c, -.6)); if (on) glow(x, y + 2, 4, c, .6); } } }
    if (L.glow) for (let x = 0; x < 178; x += 12) { const k = (Math.sin(t * 2 + x * .2) + 1) / 2, c = ['#7a5cff', '#39d0ff', '#ff5fd2'][(x / 12) % 3]; PD(x + 1, 170, 10, 9, c, 2 + k * 5); }
    if (L.cat) { const x = 92, b = 177, z = (t * .7) % 1; PE(x, b - 3, 6, 3, OUT); PE(x, b - 3, 5, 2, '#e8944a'); PR(x + 3, b - 6, 4, 3, '#e8944a'); PR(x + 3, b - 7, 1, 1, '#e8944a'); PR(x + 6, b - 7, 1, 1, '#e8944a'); PR(x + 4, b - 5, 1, 1, OUT); PR(x - 6, b - 2 - (Math.sin(t * 2) > .6 ? 1 : 0), 3, 1, '#c87430'); p.globalAlpha = 1 - z; PR(x + 8 + z * 4, b - 10 - z * 8, 2, 1, '#ffffff'); p.globalAlpha = 1; }
  }
  // a crisis takes over the room while you decide
  function drawEv(ev, t) {
    const x0 = pox, y0 = poy, W = 180, H = ph;
    // every crisis: a red alarm light turning on the ceiling
    PR(86, 30, 8, 3, '#5a1414'); PE(90, 30, 3, 2, Math.sin(t * 8) > 0 ? '#ff3a2a' : '#8a1a1a'); BEAM(90, 31, t * 4, 120, 22, '#ff2a1a', .18); BEAM(90, 31, t * 4 + Math.PI, 120, 22, '#ff2a1a', .18);
    if (ev === 'dark') { p.fillStyle = 'rgba(4,4,16,' + (.62 + .1 * Math.sin(t * 9)) + ')'; p.fillRect(x0, 34, W, H); LIT(66, 130, 30, '#ffd88a', .25); }
    else if (ev === 'fire') { LIT(130, 150, 60, '#ff6a1a', .35); for (let i = 0; i < 4; i++) fxAdd({ x: 110 + R() * 60, y: 166, vx: (R() - .5) * 8, vy: -20 - R() * 30, life: .5 + R() * .4, c: pick(['#ff5a1a', '#ffb43a', '#ffe680']), s: R() < .5 ? 2 : 3 }); if (R() < .3) fxAdd({ k: 'soft', x: 130 + R() * 40, y: 120, vy: -10, life: 2, s: 16, c: '#3a3038' }); }
    else if (ev === 'flood') { const h = 10 + Math.sin(t * 1.5) * 2; p.globalAlpha = .7; PR(x0, 180 - h, W, h, '#2a6aa8'); p.globalAlpha = 1; for (let x = x0; x < x0 + W; x += 2) PR(x, 180 - h + Math.round(Math.sin(x * .3 + t * 4)), 2, 1, '#9ad0ff'); }
    else if (ev === 'storm') { for (let i = 0; i < 3; i++) fxAdd({ k: 'rain', x: x0 + R() * W, y: 34, vx: -6, vy: 160, life: 1, c: 'rgba(170,190,240,.6)' }); if ((t % 2.3) < .12) { p.fillStyle = 'rgba(220,230,255,.5)'; p.fillRect(x0, 34, W, H); } }
    else if (ev === 'gold') { LIT(66, 120, 50, '#ffd23f', .3); if (R() < .5) fxAdd({ x: 30 + R() * 140, y: 40 + R() * 120, vy: -6, life: .7, c: pick(['#ffd23f', '#fff4b0']), s: 1 }); }
    else if (ev === 'hack') { for (let i = 0; i < 18; i++) { const x = (i * 10 + 3) % 178, y = 34 + ((t * (30 + i * 7) + i * 37) % 140); PR(x, y, 1, 3, '#5fe07a'); PR(x, y - 4, 1, 2, '#2a7a3a'); } p.fillStyle = 'rgba(20,60,20,.18)'; p.fillRect(x0, 34, W, H); }
    else if (ev === 'steam') { if (R() < .6) fxAdd({ k: 'soft', x: 120 + R() * 50, y: 150, vx: (R() - .5) * 20, vy: -18, life: 2.2, s: 18, c: '#e8ecf4' }); }
    else if (ev === 'viral') { if ((t % .8) < .06) { p.fillStyle = 'rgba(255,255,255,.4)'; p.fillRect(x0, 34, W, H); } if (R() < .3) fxAdd({ x: 30 + R() * 140, y: 160, vy: -30, life: 1.2, c: '#ff5fd2', s: 2 }); }
    else if (ev === 'rush') { for (let i = 0; i < 6; i++) { const y = 40 + ((t * 60 + i * 22) % 120); PR(x0, y, W, 1, 'rgba(255,180,58,.18)'); } }
  }
