/* PULSE WEDNESDAY: drawing helpers for the games (browser only; never used by the simulation).
   Pulsebox colours: lime #c6ff3d, cyan #29e0ff, pink #ff2e88, amber #ffb020, violet #8b5cff, ink #0a0c12. */
(function (G) {
  const PW = G.PW = G.PW || {};
  const C = { lime: '#c6ff3d', cyan: '#29e0ff', pink: '#ff2e88', amber: '#ffb020', violet: '#8b5cff', red: '#ff4d5e', green: '#3dff8b', white: '#f4f6fb', ink: '#0a0c12', panel: '#151a2b', edge: '#2a3150', muted: '#8a93b2' };
  const D = PW.D = {
    C,
    /* a dark playfield with a soft glow and a faint grid */
    bg(g, top = '#1a1440', bottom = '#0b1020', glow = 'rgba(139,92,255,.25)') {
      const gr = g.createLinearGradient(0, 0, 0, 1000); gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 1000, 1000);
      const rg = g.createRadialGradient(500, 420, 60, 500, 420, 700); rg.addColorStop(0, glow); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 1000, 1000);
      g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2; g.beginPath();
      for (let i = 50; i < 1000; i += 50) { g.moveTo(i, 0); g.lineTo(i, 1000); g.moveTo(0, i); g.lineTo(1000, i); } g.stroke();
    },
    rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); },
    box(g, x, y, w, h, r, fill, stroke, lw = 4) { D.rr(g, x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } },
    circle(g, x, y, r, fill, stroke, lw = 4) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } },
    /* a shiny ball: highlight top-left, darker rim */
    orb(g, x, y, r, col) {
      const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, col); gr.addColorStop(1, D.shade(col, -.45));
      D.circle(g, x, y, r, gr); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = Math.max(2, r * .06); g.stroke();
    },
    glow(g, col, blur, fn) { g.save(); g.shadowColor = col; g.shadowBlur = blur; fn(); g.restore(); },
    text(g, s, x, y, size, col = C.white, align = 'center', weight = 800, font = 'system-ui, -apple-system, Segoe UI, sans-serif') {
      g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y);
    },
    /* big outlined title text */
    title(g, s, x, y, size, col = C.white) { g.font = `900 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = size * .14; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); },
    /* the heads-up bar: score on the left, time on the right */
    hud(g, left, right, sub) {
      D.box(g, 20, 20, 960, 74, 22, 'rgba(10,12,18,.62)', 'rgba(255,255,255,.08)', 2);
      D.text(g, left, 50, 57, 38, C.white, 'left', 900); D.text(g, right, 950, 57, 38, C.lime, 'right', 900);
      if (sub) D.text(g, sub, 500, 57, 26, C.muted, 'center', 700);
    },
    bar(g, x, y, w, h, frac, col) { D.box(g, x, y, w, h, h / 2, 'rgba(255,255,255,.1)'); if (frac > 0) D.box(g, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2, col); },
    shade(hex, a) {   /* lighten (a > 0) or darken (a < 0) a #rrggbb colour */
      const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
      const f = v => Math.round(a < 0 ? v * (1 + a) : v + (255 - v) * a); r = f(r); gg = f(gg); b = f(b);
      return '#' + ((1 << 24) | (r << 16) | (gg << 8) | b).toString(16).slice(1);
    },
    star(g, x, y, r, col, spin = 0) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = spin + i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 4; g.stroke(); },
    timeLeft: (ticksLeft) => Math.max(0, ticksLeft / 60).toFixed(1) + 's',
    clock: ms => (ms / 1000).toFixed(2) + 's',
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
