// Particles, floating score pops, camera shake and screen flashes.
const FX = { parts: [], pops: [], flash: 0, flashCol: '#fff', max: 600 };
function burst(x, y, z, n, o = {}) {
  const lim = G.quality === 'low' ? .4 : G.quality === 'medium' ? .7 : 1;
  n = Math.ceil(n * lim);
  for (let i = 0; i < n && FX.parts.length < FX.max; i++) {
    const a = Math.random() * TAU, sp = (o.speed || 3) * (.4 + Math.random() * .8);
    FX.parts.push({
      x, y, z, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (o.up == null ? 4 : o.up) * (.5 + Math.random()),
      life: 0, max: (o.life || .8) * (.6 + Math.random() * .7), col: Array.isArray(o.col) ? o.col[i % o.col.length] : (o.col || '#fff'),
      size: (o.size || 3) * (.6 + Math.random() * .8), type: o.type || 'dot', g: o.g == null ? 1 : o.g, rot: Math.random() * TAU, vr: (Math.random() - .5) * 12, txt: o.txt
    });
  }
}
const CONFETTI = ['#ff5fa2', '#3d8bff', '#ffd23f', '#3fe0b0', '#a46cff', '#ff9a2e'];
function confetti(x, y, z = 1, n = 40) { burst(x, y, z, n, { type: 'confetti', col: CONFETTI, speed: 4, up: 8, life: 1.8, size: 4, g: .35 }); }
function smoke(x, y, z = 0, n = 8, col = '#ffffff') { burst(x, y, z, n, { type: 'smoke', col, speed: 1.2, up: 1.2, life: .8, size: 7, g: -.05 }); }
function sparks(x, y, z = .5, n = 12, col = PAL.yellow) { burst(x, y, z, n, { type: 'spark', col, speed: 5, up: 5, life: .45, size: 2.2 }); }
function pop(x, y, z, txt, col = '#fff', size = 18) { FX.pops.push({ x, y, z, txt, col, size, life: 0, max: 1.1 }); }
function shake(v) { G.cam.shake = Math.max(G.cam.shake, v); }
function flash(col = '#fff', v = .5) { FX.flash = v; FX.flashCol = col; }
function updateFx(dt) {
  const P = FX.parts;
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.life += dt;
    if (p.life >= p.max) { P[i] = P[P.length - 1]; P.pop(); continue; }
    p.vz -= 18 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.vr * dt;
    if (p.type === 'confetti') { p.vx *= .97; p.vy *= .97; p.vz = Math.max(p.vz, -2.2); }
    if (p.z < 0 && p.type !== 'smoke') { p.z = 0; p.vz *= -.35; p.vx *= .6; p.vy *= .6; }
  }
  for (let i = FX.pops.length - 1; i >= 0; i--) { const p = FX.pops[i]; p.life += dt; p.z += dt * 1.4; if (p.life > p.max) FX.pops.splice(i, 1); }
  G.cam.shake = Math.max(0, G.cam.shake - dt * 2.4);
  FX.flash = Math.max(0, FX.flash - dt * 2);
}
function drawFx(c) {
  for (const p of FX.parts) {
    const k = 1 - p.life / p.max, x = isoX(p.x, p.y), y = isoY(p.x, p.y, p.z);
    c.globalAlpha = p.type === 'smoke' ? k * .55 : Math.min(1, k * 2);
    switch (p.type) {
      case 'confetti': c.save(); c.translate(x, y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 * (.4 + Math.abs(Math.sin(p.rot * 2)))); c.restore(); break;
      case 'smoke': c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.size * (1.6 - k * .8), 0, TAU); c.fill(); break;
      case 'spark': c.strokeStyle = p.col; c.lineWidth = p.size; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p.vx * 2.5, y - p.vz * 2 + p.vy); c.stroke(); break;
      case 'star': c.fillStyle = p.col; c.save(); c.translate(x, y); c.rotate(p.rot); starPath(c, 0, 0, p.size, p.size * .45, 5); c.fill(); c.restore(); break;
      case 'ring': c.strokeStyle = p.col; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, p.size * (2 - k) * 4, p.size * (2 - k) * 2, 0, 0, TAU); c.stroke(); break;
      case 'bubble': c.strokeStyle = p.col; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, p.size, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - p.size * .35, y - p.size * .35, p.size * .25, 0, TAU); c.fill(); break;
      case 'note': c.fillStyle = p.col; c.font = `900 ${p.size * 3}px sans-serif`; c.textAlign = 'center'; c.fillText('♪', x, y); break;
      case 'receipt': c.save(); c.translate(x, y); c.rotate(p.rot * .3); c.fillStyle = '#fff'; c.fillRect(-3, -5, 6, 10); c.fillStyle = '#9aa'; c.fillRect(-2, -3, 4, 1); c.fillRect(-2, 0, 4, 1); c.restore(); break;
      case 'coin': c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(x, y, p.size * Math.abs(Math.cos(p.rot)) + .5, p.size, 0, 0, TAU); c.fill(); c.strokeStyle = '#c98a00'; c.lineWidth = 1; c.stroke(); break;
      case 'heart': c.fillStyle = p.col; c.save(); c.translate(x, y); heartPath(c, p.size); c.fill(); c.restore(); break;
      case 'drop': c.fillStyle = p.col; c.beginPath(); c.ellipse(x, y, p.size * .6, p.size, 0, 0, TAU); c.fill(); break;
      default: c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.size, 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1;
  for (const p of FX.pops) {
    const k = p.life / p.max, s = p.size * (k < .15 ? .6 + k * 2.7 : 1);
    c.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
    floatText(c, p.txt, p.x, p.y, p.z, s, p.col);
  }
  c.globalAlpha = 1;
}
function starPath(c, x, y, r1, r2, n) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = i / (n * 2) * TAU - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); }
function heartPath(c, s) { c.beginPath(); c.moveTo(0, s * .35); c.bezierCurveTo(-s, -s * .3, -s * .5, -s, 0, -s * .45); c.bezierCurveTo(s * .5, -s, s, -s * .3, 0, s * .35); c.closePath(); }
// each player's trail cosmetic
const TRAILS = {
  t_dust: p => { if (p.onGround && Math.random() < .35) burst(p.x, p.y, .05, 1, { type: 'smoke', col: '#f0e6ff', speed: .4, up: .6, life: .5, size: 4, g: -.05 }); },
  t_sparkle: p => { if (Math.random() < .5) burst(p.x, p.y, .4 + Math.random() * .8, 1, { type: 'star', col: ['#fff6a0', '#ffffff', '#ffd23f'], speed: .3, up: .5, life: .6, size: 3.5, g: .1 }); },
  t_bubbles: p => { if (Math.random() < .4) burst(p.x, p.y, .5, 1, { type: 'bubble', col: '#9fe8ff', speed: .3, up: 1.2, life: 1, size: 3.5, g: -.08 }); },
  t_receipts: p => { if (Math.random() < .35) burst(p.x, p.y, .7, 1, { type: 'receipt', speed: .8, up: 2, life: 1, g: .25 }); },
  t_notes: p => { if (Math.random() < .3) burst(p.x, p.y, 1, 1, { type: 'note', col: CONFETTI, speed: .4, up: 1.4, life: 1, size: 4, g: -.05 }); },
  t_fire: p => { if (Math.random() < .7) burst(p.x, p.y, .1, 1, { type: 'smoke', col: ['#ffd23f', '#ff9a2e', '#ff5f2e'], speed: .5, up: 2, life: .45, size: 4.5, g: -.2 }); },
  t_rainbow: p => { if (Math.random() < .8) burst(p.x, p.y, .3, 1, { col: CONFETTI[(G.frame >> 2) % 6], speed: .1, up: .1, life: .7, size: 4, g: 0 }); }
};
