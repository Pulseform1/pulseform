/* ---------- the Primeval dragons ----------
   Twelve one-off showpieces between Mythic and the Cataclysm card. Each starts from the full anatomy painter with its
   own body plan, pose and colours, then gets a bespoke world and bespoke work painted over and around the creature:
   a living galaxy for a hide, a city on a crystal back, a lighthouse in a storm, bark and moss, living gold, a glowing
   lure, phoenix flame, gears and a furnace heart, a torn portal, ice crowns, a coral reef and a split eclipse. */

/* paints fn into a copy that is clipped to the dragon, then lays it over the dragon with the given blend */
function maskedPaint(l, fn, mode, alpha) {
  const W = l.canvas.width, H = l.canvas.height, k = W / 100;
  const t = document.createElement('canvas'); t.width = W; t.height = H;
  const x = t.getContext('2d'); x.scale(k, k); fn(x);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-in'; x.drawImage(l.canvas, 0, 0);
  l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = mode || 'source-atop'; l.globalAlpha = alpha == null ? 1 : alpha; l.drawImage(t, 0, 0); l.restore();
}
function primeGeo(res) {
  const sp = res.sp, rg = rigFor(sp), pl = res.pl, d = sp.dir, s = pl.s;
  const T = ([lx, ly]) => [pl.cx + d * lx * s, pl.gy + ly * s];
  const tube = part => { if (!part) return null; const pts = spline(part.ctrl.map(T), 10), wd = warr(part.ws.map(w => w * s), pts.length); return { pts, wd }; };
  return { sp, rg, pl, d, s, T, torso: tube(rg.torso), neck: tube(rg.neck), tail: tube(rg.tail), body: tube(rg.body) };
}
/* points along the top of a tube */
function dorsalPts(t, from, to, n) { const out = []; if (!t) return out; for (let k = 0; k < n; k++) { const i = Math.round((from + (to - from) * k / Math.max(1, n - 1)) * (t.pts.length - 1)), p = t.pts[i], a = t.pts[Math.max(0, i - 1)], b = t.pts[Math.min(t.pts.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const dl = Math.hypot(nx, ny) || 1; nx /= dl; ny /= dl; if (ny > 0) { nx = -nx; ny = -ny; } out.push({ x: p[0] + nx * t.wd[i] * 0.85, y: p[1] + ny * t.wd[i] * 0.85, nx, ny, w: t.wd[i] }); } return out; }
function cog(x, cx, cy, r, teeth, rot, col) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  x.beginPath(); for (let i = 0; i < teeth * 2; i++) { const a = i / (teeth * 2) * Math.PI * 2, rr = i % 2 ? r : r * 1.18; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath();
  const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, lt(col, 0.45)); g.addColorStop(0.5, col); g.addColorStop(1, dk(col, 0.5)); x.fillStyle = g; x.fill(); x.lineWidth = r * 0.06; x.strokeStyle = dk(col, 0.7); x.stroke();
  x.beginPath(); x.arc(0, 0, r * 0.62, 0, 7); x.fillStyle = dk(col, 0.35); x.fill();
  for (let i = 0; i < 5; i++) { x.save(); x.rotate(i / 5 * Math.PI * 2); x.fillStyle = g; x.fillRect(-r * 0.09, -r * 0.6, r * 0.18, r * 0.6); x.restore(); }
  x.beginPath(); x.arc(0, 0, r * 0.2, 0, 7); x.fillStyle = lt(col, 0.3); x.fill(); x.stroke();
  x.restore();
}
function flameTongue(x, px, py, ang, len, w, a) {
  x.save(); x.translate(px, py); x.rotate(ang);
  const g = x.createLinearGradient(0, 0, len, 0); g.addColorStop(0, hexA('#fff6c0', a)); g.addColorStop(0.35, hexA('#ffb030', a * 0.9)); g.addColorStop(0.8, hexA('#ff4a10', a * 0.5)); g.addColorStop(1, hexA('#ff2a00', 0));
  x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(len * 0.5, -w * 1.3, len, 0); x.quadraticCurveTo(len * 0.5, w * 0.9, 0, w); x.closePath(); x.fill(); x.restore();
}
const PRIME_DEF = {
  /* a dragon whose body is a living galaxy */
  '01': { clan: 'star', plan: 'classic', r: 3, pose: 'fly', col: '#c8a0ff',
    tweak: sp => { sp.dir = 1; sp.wing = 'bat'; sp.pattern = 'plain'; sp.breath = 'star'; sp.horn = 'crescent'; Object.assign(sp.S, { col: '#3a2a7a', shade: '#0c0824', hi: '#a89aff', mem: '#4a2a9a', belly: '#7a6ae8', spike: '#e0d8ff', horn: '#f0ecff', rim: '#d8b8ff', eye: '#ffffff', glow: '#d0a8ff', line: 'rgba(10,6,30,0.55)', scaleA: 0.25 }); },
    bg: (x, R) => {
      skyGrad(x, '#020108', '#0a0626', '#140a30');
      nebula(x, R, ['#7a3aff', '#ff3ab0', '#3ab0ff', '#ff9a3a'], 12); stars(x, R, 320, 140, '#f0f0ff');
      x.save(); x.translate(76, 28); x.rotate(-0.5); x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 420; i++) { const t = R() * 3.5, arm = i % 2 ? 0 : Math.PI, rr = 2 + t * 6, a = arm + t * 1.9 + (R() - 0.5) * 0.5; x.fillStyle = hexA(['#ffffff', '#c8b0ff', '#ffb0e0', '#a0d8ff'][i % 4], 0.35 + R() * 0.5); x.fillRect(Math.cos(a) * rr, Math.sin(a) * rr * 0.45, 0.5, 0.5); }
      glow2(x, 0, 0, 10, '#fff0d0', 0.8); x.restore();
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      maskedPaint(l, m => { nebula(m, R, ['#ff4ad8', '#4ad0ff', '#8a5aff', '#ff9a5a', '#5affc8'], 14); for (let i = 0; i < 260; i++) { const s2 = R(); m.fillStyle = `rgba(255,255,255,${0.4 + s2 * 0.6})`; m.fillRect(R() * 100, R() * 140, 0.25 + s2 * 0.45, 0.25 + s2 * 0.45); } }, 'screen', 0.85);
      maskedPaint(l, m => { for (let i = 0; i < 40; i++) glow2(m, R() * 100, R() * 140, 0.8 + R() * 1.5, '#ffffff', 0.9); }, 'lighter', 0.7);
      glow2(x, g.pl.cx, g.pl.gy - 50 * g.s, 46, '#9a6aff', 0.35);
    } },
  /* a crystal titan carrying a city of spires on its back */
  '02': { clan: 'prism', plan: 'behemoth', r: 3, pose: 'stand', col: '#9af0ff',
    tweak: sp => { sp.dir = -1; sp.wing = 'none'; sp.spikes = 'crystal'; sp.armor = false; sp.pattern = 'plain'; sp.horn = 'spike'; sp.breath = 'prism'; sp.size *= 1.08; Object.assign(sp.S, { col: '#8ac8e8', shade: '#2a4a7a', hi: '#ffffff', belly: '#e0f4ff', spike: '#e8faff', horn: '#ffffff', rim: '#c8f8ff', eye: '#ffe8ff', glow: '#a8f4ff', scaleA: 0.35 }); },
    bg: (x, R, world) => {
      skyGrad(x, '#2a1a4a', '#c87ab8', '#ffd0a8');
      glow2(x, 30, 70, 30, '#fff0c8', 0.6);
      peaks(x, R, 96, 34, '#3a2a5a', '#ffc8e0', 5); haze(x, 84, 104, '#ffd8e8', 0.35);
      for (let i = 0; i < 10; i++) { const px = R() * 100, h = 10 + R() * 26; x.beginPath(); x.moveTo(px - 3, 116); x.lineTo(px, 116 - h); x.lineTo(px + 3, 116); x.closePath(); const g = x.createLinearGradient(px - 3, 116 - h, px + 3, 116); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#6a8ad8'); x.fillStyle = g; x.fill(); }
      groundTop(x, R, 118, '#3a2a5a', 1.2);
      void world;
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res), top = dorsalPts(g.torso, 0.15, 0.9, 9);
      /* the city: towers with lit windows and spires, bridges between them */
      const towers = top.map((p, i) => ({ x: p.x + (R() - 0.5) * 1.2, y: p.y + 1.2, h: (5 + R() * 9 + (i === 4 ? 7 : 0)) * g.s * 1.3, w: (2 + R() * 1.8) * g.s * 1.2 }));
      for (let i = 0; i < towers.length - 1; i++) { const a = towers[i], c2 = towers[i + 1]; l.strokeStyle = 'rgba(240,250,255,0.85)'; l.lineWidth = 0.35; l.beginPath(); l.moveTo(a.x, a.y - a.h * 0.55); l.quadraticCurveTo((a.x + c2.x) / 2, Math.min(a.y - a.h * 0.55, c2.y - c2.h * 0.55) - 1.5, c2.x, c2.y - c2.h * 0.55); l.stroke(); }
      for (const t of towers) {
        const gr = l.createLinearGradient(t.x - t.w / 2, 0, t.x + t.w / 2, 0); gr.addColorStop(0, '#f0faff'); gr.addColorStop(0.5, '#b8d8f0'); gr.addColorStop(1, '#6a8ab8');
        l.fillStyle = gr; l.fillRect(t.x - t.w / 2, t.y - t.h, t.w, t.h);
        l.beginPath(); l.moveTo(t.x - t.w * 0.62, t.y - t.h); l.lineTo(t.x, t.y - t.h - t.w * 1.6); l.lineTo(t.x + t.w * 0.62, t.y - t.h); l.closePath(); l.fillStyle = '#e8c8ff'; l.fill(); l.strokeStyle = 'rgba(40,40,90,0.6)'; l.lineWidth = 0.2; l.stroke();
        for (let yy = t.y - t.h + 1.2; yy < t.y - 0.8; yy += 1.6) for (let xx = -1; xx <= 1; xx += 2) { glow2(l, t.x + xx * t.w * 0.22, yy, 0.6, '#ffd870', 0.5); l.fillStyle = '#ffe8a0'; l.fillRect(t.x + xx * t.w * 0.22 - 0.2, yy - 0.3, 0.4, 0.6); }
        l.strokeStyle = 'rgba(30,40,90,0.55)'; l.lineWidth = 0.22; l.strokeRect(t.x - t.w / 2, t.y - t.h, t.w, t.h);
      }
      glow2(x, g.pl.cx, g.pl.gy - 40 * g.s, 40, '#c8f4ff', 0.3);
    } },
  /* a storm serpent wrapped around a lighthouse */
  '03': { clan: 'storm', plan: 'serpent', r: 3, pose: 'coil', col: '#9ad4ff',
    tweak: sp => { sp.dir = 1; sp.wing = 'none'; sp.breath = 'lightning'; sp.crest = 'mane'; Object.assign(sp.S, { col: '#3a5ab8', shade: '#0e1a4a', hi: '#a8c8ff', belly: '#d8e8ff', mem: '#c8e0ff', spike: '#e8f4ff', rim: '#bfe6ff', glow: '#bfe6ff', eye: '#ffffff' }); },
    rigTweak: rg => { if (!rg.coil) return; rg.coil.cx = -2; rg.coil.rx = 32; rg.body = { ctrl: [[22, -22], [30, -46], [18, -70], [26, -92], [36, -100]], ws: [7.2, 6.6, 6, 5.4, 4.8] }; rg.heads = [{ x: 38, y: -101, a: 0.12, s: 19 }]; },
    bg: (x, R) => {
      skyGrad(x, '#040814', '#0e1a34', '#1a2a4a');
      for (let i = 0; i < 9; i++) smoke(x, R() * 110 - 5, 10 + R() * 40, 12 + R() * 10, ['#1a2238', '#243050', '#2e3a5e'][i % 3], 0.95);
      for (let k = 0; k < 3; k++) { let bx = 12 + R() * 80, by = 0; x.strokeStyle = 'rgba(210,235,255,0.85)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(bx, by); for (let i = 0; i < 7; i++) { bx += (R() - 0.5) * 10; by += 6 + R() * 5; x.lineTo(bx, by); } x.stroke(); glow2(x, bx, by, 8, '#9ad4ff', 0.4); }
      /* the lighthouse, its beam sweeping across the storm */
      const lx = 47; x.save(); x.globalCompositeOperation = 'lighter';
      for (const [a, w] of [[-0.42, 0.16], [2.9, 0.12]]) { const g = x.createRadialGradient(lx, 38, 0, lx, 38, 90); g.addColorStop(0, 'rgba(255,248,210,0.5)'); g.addColorStop(1, 'rgba(255,248,210,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(lx, 38); x.arc(lx, 38, 90, a - w, a + w); x.closePath(); x.fill(); }
      x.restore();
      x.beginPath(); x.moveTo(lx - 7, 122); x.lineTo(lx - 4, 42); x.lineTo(lx + 4, 42); x.lineTo(lx + 7, 122); x.closePath();
      const tg = x.createLinearGradient(lx - 7, 0, lx + 7, 0); tg.addColorStop(0, '#8a8a92'); tg.addColorStop(0.45, '#f0f0f4'); tg.addColorStop(1, '#6a6a74'); x.fillStyle = tg; x.fill();
      x.save(); x.clip(); x.fillStyle = 'rgba(200,40,50,0.85)'; for (let y = 50; y < 122; y += 16) x.fillRect(lx - 10, y, 20, 7); x.restore();
      x.fillStyle = '#2a2a34'; x.fillRect(lx - 6, 40, 12, 2.4); x.fillStyle = '#fff6d0'; x.fillRect(lx - 3.5, 33, 7, 7); glow2(x, lx, 36, 14, '#fff6c0', 0.9);
      x.beginPath(); x.moveTo(lx - 5, 33); x.lineTo(lx, 27); x.lineTo(lx + 5, 33); x.closePath(); x.fillStyle = '#3a2a30'; x.fill();
      const sea = x.createLinearGradient(0, 112, 0, 140); sea.addColorStop(0, '#1a3050'); sea.addColorStop(1, '#06101e'); x.fillStyle = sea; x.fillRect(0, 114, 100, 26);
      for (let i = 0; i < 16; i++) { const px = R() * 100, py = 114 + R() * 24; x.strokeStyle = 'rgba(200,230,255,0.6)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 3, py - 2.5, px + 6, py); x.stroke(); }
      x.fillStyle = 'rgba(190,210,240,0.35)'; for (let i = 0; i < 90; i++) { const px = R() * 100, py = R() * 140; x.fillRect(px, py, 0.25, 2.2); }
    },
    over: (l, b, x, res, R) => { const g = primeGeo(res); maskedPaint(l, m => { m.strokeStyle = 'rgba(210,240,255,0.9)'; m.lineWidth = 0.35; for (let k = 0; k < 7; k++) { let px = R() * 100, py = 40 + R() * 90; m.beginPath(); m.moveTo(px, py); for (let i = 0; i < 4; i++) { px += (R() - 0.5) * 5; py += 2 + R() * 3; m.lineTo(px, py); } m.stroke(); } }, 'lighter', 0.8); void g; } },
  /* an ancient tree dragon */
  '04': { clan: 'thorn', plan: 'classic', r: 3, pose: 'stand', col: '#8aff6a',
    tweak: sp => { sp.dir = -1; sp.wing = 'leaf'; sp.horn = 'antler'; sp.hornLen = 1.7; sp.crest = 'none'; sp.pattern = 'plain'; sp.breath = 'spore'; sp.spikes = 'leaf'; sp.tail = 'leaf'; Object.assign(sp.S, { col: '#6a4e36', shade: '#2a1a10', hi: '#a88a62', belly: '#9a8a5a', mem: '#6aa83a', horn: '#7a5a3a', spike: '#5a9a3a', rim: '#d8ffb0', eye: '#ffe86a', glow: '#b8ff7a', scaleA: 0.2 }); },
    bg: (x, R) => {
      skyGrad(x, '#0e1e10', '#2a4a24', '#5a7a3a');
      rays(x, 70, -20, 7, '#fff6c0', 0.12, 4);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 5; i++) { const px = R() * 110 - 5, w = 6 + k * 4 + R() * 4; x.fillStyle = ['#3a5a30', '#2a3a20', '#1a2414'][k]; x.fillRect(px, 0, w, 124); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px + w * 0.6, 0, w * 0.4, 124); haze(x, 0, 124, '#a8c878', 0.08); }
      haze(x, 96, 120, '#d8f0b0', 0.35); groundTop(x, R, 120, '#2a3a1a', 1.4);
      for (let i = 0; i < 30; i++) glow2(x, R() * 100, R() * 120, 0.8, '#f0ffb0', 0.6);
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      maskedPaint(l, m => { m.lineCap = 'round'; for (let i = 0; i < 160; i++) { const px = R() * 100, py = R() * 140, L = 2 + R() * 5; m.strokeStyle = R() < 0.6 ? 'rgba(30,18,8,0.5)' : 'rgba(200,170,120,0.3)'; m.lineWidth = 0.25 + R() * 0.3; m.beginPath(); m.moveTo(px, py); m.quadraticCurveTo(px + (R() - 0.5) * 2, py + L / 2, px + (R() - 0.5) * 2, py + L); m.stroke(); } for (let i = 0; i < 22; i++) { m.fillStyle = hexA(['#4a8a2a', '#6aa83a', '#3a6a2a'][i % 3], 0.65); ell(m, R() * 100, 40 + R() * 90, 1.5 + R() * 3, 0.8 + R() * 1.6, R() * 3); m.fill(); } }, 'source-atop', 1);
      for (const o of res.outs) for (let i = 0; i < 26; i++) { const a = R() * Math.PI * 2, rr = 3 + R() * 7; l.fillStyle = hexA(['#7ad84a', '#5aa83a', '#b8f06a', '#ffd0e8'][i % 4], 0.9); ell(l, o.eye[0] + g.d * (-8 + Math.cos(a) * rr) * g.s, o.eye[1] - 13 * g.s + Math.sin(a) * rr * 0.7 * g.s, 1.4 * g.s, 0.8 * g.s, a); l.fill(); }
      for (const L of g.rg.legs.filter(L => L.ctrl && !L.far)) { const f = g.T(L.ctrl[L.ctrl.length - 1]); x.strokeStyle = '#3a2a18'; x.lineCap = 'round'; for (let k = 0; k < 4; k++) { x.lineWidth = 1.4 - k * 0.25; x.beginPath(); x.moveTo(f[0], f[1]); x.quadraticCurveTo(f[0] + (k - 1.5) * 4, f[1] + 2, f[0] + (k - 1.5) * 8 + (R() - 0.5) * 3, f[1] + 3 + R() * 2); x.stroke(); } }
    } },
  /* a sun-forged dragon of living gold */
  '05': { clan: 'dawn', plan: 'classic', r: 3, pose: 'rear', col: '#ffd04a',
    tweak: sp => { sp.dir = 1; sp.wing = 'bat'; sp.horn = 'crown'; sp.pattern = 'plain'; sp.breath = 'solar'; Object.assign(sp.S, { col: '#e0a830', shade: '#6a3a0a', hi: '#fff6c8', belly: '#fff0b0', mem: '#f0b840', spike: '#ffe8a0', horn: '#fff8e0', plate: '#ffd060', rim: '#fff2c0', eye: '#ffffff', glow: '#ffe08a', scaleA: 0.45 }); },
    bg: (x, R) => {
      skyGrad(x, '#3a1a04', '#c86a14', '#ffd27a');
      glow2(x, 52, 52, 60, '#fff0a0', 0.7); ell(x, 52, 52, 26, 26); const sg = x.createRadialGradient(52, 52, 0, 52, 52, 26); sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.7, '#fff0a0'); sg.addColorStop(1, '#ffc040'); x.fillStyle = sg; x.fill();
      rays(x, 52, 52, 18, '#fff4c0', 0.16, 4);
      peaks(x, R, 108, 12, '#5a2a0a', '#ffd080', 4);
      x.fillStyle = '#3a1a06'; x.beginPath(); x.moveTo(12, 118); x.lineTo(22, 96); x.lineTo(32, 118); x.fill(); x.fillRect(70, 100, 14, 18); x.fillRect(68, 98, 18, 3);
      groundTop(x, R, 118, '#6a3a10', 1);
    },
    over: (l, b, x, res, R) => {
      maskedPaint(l, m => { const gr = m.createLinearGradient(0, 0, 30, 140); for (let i = 0; i <= 12; i++) gr.addColorStop(i / 12, i % 2 ? 'rgba(255,250,220,0.85)' : 'rgba(90,40,0,0.7)'); m.fillStyle = gr; m.fillRect(0, 0, 100, 140); }, 'overlay', 0.55);
      maskedPaint(l, m => { for (let i = 0; i < 26; i++) { const px = R() * 100, py = R() * 140, r = 0.6 + R() * 1.6; glow2(m, px, py, r * 2.5, '#ffffff', 0.9); m.strokeStyle = 'rgba(255,255,255,0.9)'; m.lineWidth = 0.18; m.beginPath(); m.moveTo(px - r * 2, py); m.lineTo(px + r * 2, py); m.moveTo(px, py - r * 2); m.lineTo(px, py + r * 2); m.stroke(); } }, 'lighter', 0.6);
    } },
  /* an abyssal anglerfish dragon */
  '06': { clan: 'abyss', plan: 'tank', r: 3, pose: 'roar', col: '#5affe0',
    tweak: sp => { sp.dir = -1; sp.wing = 'none'; sp.jaw = 0.72; sp.snout = 'short'; sp.horn = 'nub'; sp.spikes = 'hooks'; sp.armor = false; sp.pattern = 'speckle'; sp.breath = null; Object.assign(sp.S, { col: '#1e3242', shade: '#04080e', hi: '#5a7a8a', belly: '#4a6a6a', spike: '#c8d8d0', horn: '#a8b8b0', rim: '#5affe0', eye: '#d8fff4', glow: '#5affe0', patCol: '#7affe8', scaleA: 0.3 }); },
    bg: (x, R) => {
      skyGrad(x, '#01060a', '#020c14', '#010408');
      rays(x, 30, -40, 5, '#3af0d0', 0.04, 3);
      for (let i = 0; i < 140; i++) { x.fillStyle = `rgba(200,240,255,${0.15 + R() * 0.35})`; x.fillRect(R() * 100, R() * 140, 0.3, 0.3); }
      for (let i = 0; i < 6; i++) glow2(x, R() * 100, 30 + R() * 80, 3 + R() * 4, ['#3affd8', '#8a5aff'][i % 2], 0.35);
      groundTop(x, R, 124, '#06121a', 1.4);
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      for (const o of res.outs) {
        const sx = o.eye[0] - g.d * 1 * g.s, sy = o.eye[1] - 3 * g.s, tx = o.mouth[0] + g.d * 5 * g.s, ty = o.eye[1] - 1 * g.s;
        l.lineCap = 'round'; l.strokeStyle = '#0e1a24'; l.lineWidth = 1.1 * g.s; l.beginPath(); l.moveTo(sx, sy); l.bezierCurveTo(sx - g.d * 2 * g.s, sy - 24 * g.s, tx + g.d * 6 * g.s, sy - 26 * g.s, tx, ty - 3 * g.s); l.stroke(); l.lineWidth = 0.4 * g.s; l.beginPath(); l.moveTo(tx, ty - 3 * g.s); l.lineTo(tx, ty); l.stroke();
        l.strokeStyle = 'rgba(90,255,224,0.35)'; l.lineWidth = 0.4 * g.s; l.stroke();
        glow2(l, tx, ty, 22 * g.s, '#5affe0', 0.55); glow2(l, tx, ty, 8 * g.s, '#ffffff', 0.9); ell(l, tx, ty, 2.2 * g.s, 2.6 * g.s); l.fillStyle = '#e8fff8'; l.fill();
        maskedPaint(l, m => glow2(m, tx, ty + 10 * g.s, 30 * g.s, '#5affe0', 0.55), 'lighter', 0.8);
      }
      maskedPaint(l, m => { for (let i = 0; i < 50; i++) glow2(m, R() * 100, R() * 140, 0.6 + R() * 0.8, '#5affe0', 0.9); }, 'lighter', 0.8);
    } },
  /* a dragon with phoenix wings of living flame */
  '07': { clan: 'ember', plan: 'classic', r: 3, pose: 'fly', col: '#ff8a2a',
    tweak: sp => { sp.dir = -1; sp.wing = 'feather'; sp.tail = 'flame'; sp.breath = 'fire'; sp.pattern = 'glow'; sp.horn = 'swept'; Object.assign(sp.S, { col: '#c83a14', shade: '#4a0804', hi: '#ffd080', belly: '#ffd08a', mem: '#c8200a', ftip: '#ffb81a', spike: '#ffd060', rim: '#ffe0a0', eye: '#fff6a0', glow: '#ffb040', scaleA: 0.4 }); },
    bg: (x, R) => {
      skyGrad(x, '#1a0402', '#7a1a06', '#e8641a');
      glow2(x, 50, 110, 60, '#ffb040', 0.6);
      for (let i = 0; i < 8; i++) smoke(x, R() * 110 - 5, 90 + R() * 30, 10 + R() * 8, '#3a1206', 0.7);
      x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,200,100,0.35)'; x.lineWidth = 1.4; x.beginPath(); x.arc(50, 56, 38, 0, 7); x.stroke(); x.restore();
      for (let i = 0; i < 60; i++) glow2(x, R() * 100, R() * 140, 0.6 + R(), '#ffc060', 0.8);
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      for (const w of g.rg.wings) { const tips = w.tips.map(g.T), wr = g.T(w.wrist); for (const tp of tips) for (let k = 0; k < 4; k++) { const ang = Math.atan2(tp[1] - wr[1], tp[0] - wr[0]) + (R() - 0.5) * 0.6 - 0.4; flameTongue(l, tp[0] + (R() - 0.5) * 3, tp[1] + (R() - 0.5) * 3, ang, (6 + R() * 8) * g.s, (1.2 + R()) * g.s, 0.85); } }
      maskedPaint(l, m => { const gr = m.createLinearGradient(0, 0, 0, 140); gr.addColorStop(0, 'rgba(255,220,120,0.6)'); gr.addColorStop(1, 'rgba(255,80,0,0.1)'); m.fillStyle = gr; m.fillRect(0, 0, 100, 140); }, 'lighter', 0.55);
      for (let i = 0; i < 40; i++) glow2(l, g.pl.cx + (R() - 0.5) * 70, g.pl.gy - R() * 90, 0.8 + R() * 1.2, '#ffd080', 0.9);
    } },
  /* a colossus of brass and gears */
  '08': { clan: 'brass', plan: 'tank', r: 3, pose: 'stand', col: '#ffb84a',
    tweak: sp => { sp.dir = 1; sp.wing = 'none'; sp.armor = true; sp.horn = 'blade'; sp.pattern = 'plain'; sp.breath = 'steam'; sp.size *= 1.05; Object.assign(sp.S, { col: '#b8823a', shade: '#3a2410', hi: '#ffe8b0', belly: '#d8b070', spike: '#e8c070', horn: '#f0d8a0', plate: '#d8a048', rim: '#ffe0a0', eye: '#7af0ff', glow: '#ffd88a', scaleA: 0.15 }); },
    bg: (x, R) => {
      skyGrad(x, '#120a04', '#3a2410', '#6a4418');
      for (let i = 0; i < 9; i++) cog(x, R() * 110 - 5, R() * 110, 8 + R() * 16, 10 + Math.floor(R() * 8), R() * 3, ['#4a3014', '#5a3c18', '#3a2810'][i % 3]);
      haze(x, 80, 116, '#ffc870', 0.25); glow2(x, 50, 70, 46, '#ffd08a', 0.25);
      groundTop(x, R, 118, '#3a2610', 1); x.fillStyle = 'rgba(255,220,150,0.2)'; for (let i = 0; i < 10; i++) x.fillRect(i * 10 + 2, 118, 0.6, 22);
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      for (const L of g.rg.legs.filter(L => L.ctrl && !L.far)) { const p = g.T(L.ctrl[0]); cog(l, p[0], p[1], L.ws[0] * g.s * 0.85, 12, R() * 3, '#c8903a'); }
      const top = dorsalPts(g.torso, 0.1, 0.92, 14); for (const p of top) { ell(l, p.x - p.nx * 1.2, p.y - p.ny * 1.2, 0.45, 0.45); l.fillStyle = '#ffe8b0'; l.fill(); l.strokeStyle = '#3a2410'; l.lineWidth = 0.15; l.stroke(); }
      if (g.neck) { const nb = g.neck.pts[Math.round(g.neck.pts.length * 0.15)], r = g.neck.wd[0] * 0.6; ell(l, nb[0] + g.d * 1.5, nb[1] + r * 0.6, r, r * 0.8); const fg = l.createRadialGradient(nb[0], nb[1] + r * 0.6, 0, nb[0], nb[1] + r * 0.6, r); fg.addColorStop(0, '#fff6c0'); fg.addColorStop(0.5, '#ff9a2a'); fg.addColorStop(1, '#7a2a06'); l.fillStyle = fg; l.fill(); l.strokeStyle = '#2a1608'; l.lineWidth = 0.35; for (let k = -1; k <= 1; k++) { l.beginPath(); l.moveTo(nb[0] + g.d * 1.5 + k * r * 0.45, nb[1] + r * 0.6 - r * 0.7); l.lineTo(nb[0] + g.d * 1.5 + k * r * 0.45, nb[1] + r * 0.6 + r * 0.7); l.stroke(); } glow2(l, nb[0], nb[1] + r * 0.6, r * 3, '#ff9a2a', 0.5); }
      for (const p of top.filter((p, i) => i % 4 === 1)) for (let k = 0; k < 3; k++) smoke(l, p.x + (R() - 0.5) * 2, p.y - 3 - k * 3.5, 1.5 + k * 0.8, '#f0ece4', 0.45 - k * 0.1);
    } },
  /* a void dragon bursting from a torn portal */
  '09': { clan: 'rift', plan: 'classic', r: 4, pose: 'fly', col: '#e07aff',
    tweak: sp => { sp.dir = 1; sp.wing = 'tatter'; sp.breath = 'void'; sp.pattern = 'plain'; sp.horn = 'hook'; Object.assign(sp.S, { col: '#24103a', shade: '#06020c', hi: '#9a6aff', mem: '#3a1260', belly: '#5a3a7a', spike: '#e8c8ff', horn: '#f0d8ff', rim: '#e07aff', eye: '#7affff', glow: '#e07aff', scaleA: 0.3 }); },
    bg: (x, R) => {
      skyGrad(x, '#05020a', '#0e0618', '#1a0a26');
      stars(x, R, 80, 140);
      const cx = 36, cy = 62;
      x.save(); x.translate(cx, cy);
      for (let k = 0; k < 30; k++) { x.rotate(0.21); x.strokeStyle = `rgba(${120 + k * 4},${40 + k * 2},${200 + k},${0.2 + k * 0.02})`; x.lineWidth = 0.8; x.beginPath(); x.arc(0, 0, 30 - k * 0.9, 0, 2.4); x.stroke(); }
      const vg = x.createRadialGradient(0, 0, 0, 0, 0, 30); vg.addColorStop(0, '#000000'); vg.addColorStop(0.7, 'rgba(20,0,40,0.9)'); vg.addColorStop(1, 'rgba(20,0,40,0)'); x.fillStyle = vg; x.beginPath(); x.arc(0, 0, 30, 0, 7); x.fill();
      x.globalCompositeOperation = 'lighter'; for (const [c2, w] of [['#e07aff', 2.4], ['#7affff', 1], ['#ffffff', 0.4]]) { x.strokeStyle = c2; x.lineWidth = w; x.beginPath(); x.arc(0, 0, 31, 0, 7); x.stroke(); }
      x.restore();
      glow2(x, cx, cy, 50, '#e07aff', 0.4);
      for (let i = 0; i < 8; i++) { const a = R() * Math.PI * 2, rr = 36 + R() * 20, px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) x.lineTo(px + (R() - 0.5) * 6, py + (R() - 0.5) * 6); x.closePath(); x.fillStyle = '#1e1028'; x.fill(); x.strokeStyle = 'rgba(224,122,255,0.6)'; x.lineWidth = 0.3; x.stroke(); }
      x.strokeStyle = 'rgba(224,122,255,0.4)'; x.lineWidth = 0.5; for (let k = 0; k < 6; k++) { let px = cx + (R() - 0.5) * 10, py = cy - 30; x.beginPath(); x.moveTo(px, py); for (let i = 0; i < 5; i++) { px += (R() - 0.5) * 14; py -= 6; x.lineTo(px, py); } x.stroke(); }
    },
    over: (l, b, x, res, R) => {
      maskedPaint(l, m => { const g2 = m.createRadialGradient(30, 60, 4, 30, 60, 70); g2.addColorStop(0, 'rgba(0,0,0,0.85)'); g2.addColorStop(0.5, 'rgba(40,0,60,0.25)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g2; m.fillRect(0, 0, 100, 140); for (let i = 0; i < 60; i++) { m.fillStyle = `rgba(224,180,255,${0.3 + R() * 0.6})`; m.fillRect(R() * 100, R() * 140, 0.3, 0.3); } }, 'source-atop', 1);
      maskedPaint(l, m => { m.strokeStyle = 'rgba(224,122,255,0.8)'; m.lineWidth = 0.3; for (let k = 0; k < 14; k++) { let px = R() * 100, py = R() * 140; m.beginPath(); m.moveTo(px, py); for (let i = 0; i < 4; i++) { px += (R() - 0.5) * 6; py += (R() - 0.5) * 6; m.lineTo(px, py); } m.stroke(); } }, 'lighter', 0.8);
    } },
  /* a three-headed frost wyrm emperor crowned with ice */
  '10': { clan: 'frost', plan: 'classic', r: 5, pose: 'roar', col: '#c8f4ff',
    tweak: sp => { sp.dir = -1; sp.wing = 'crystal'; sp.spikes = 'crystal'; sp.horn = 'spike'; sp.breath = 'frost'; sp.pattern = 'plain'; Object.assign(sp.S, { col: '#a8d0ec', shade: '#2a4a7a', hi: '#ffffff', belly: '#f2fbff', mem: '#bfe8ff', spike: '#ffffff', horn: '#ffffff', rim: '#e0f8ff', eye: '#7af6ff', glow: '#a8f4ff', scaleA: 0.35 }); },
    bg: (x, R) => {
      skyGrad(x, '#02081a', '#0a2040', '#2a5a7a');
      x.save(); x.globalCompositeOperation = 'lighter'; for (let k = 0; k < 4; k++) { const g = x.createLinearGradient(0, 8, 0, 70); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, hexA(['#5affb0', '#7ad8ff', '#c87aff', '#9affff'][k], 0.28)); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-5, 60); for (let px = 0; px <= 105; px += 6) x.lineTo(px, 14 + k * 8 + Math.sin(px * 0.07 + k * 1.3) * 9); x.lineTo(105, 75); x.lineTo(-5, 75); x.fill(); } x.restore();
      for (let i = 0; i < 6; i++) { const px = 6 + i * 18 + R() * 6, h = 50 + R() * 30; x.beginPath(); x.moveTo(px - 4, 120); x.lineTo(px - 2, 120 - h); x.lineTo(px, 120 - h - 6); x.lineTo(px + 2, 120 - h); x.lineTo(px + 4, 120); x.closePath(); const g = x.createLinearGradient(px - 4, 0, px + 4, 0); g.addColorStop(0, '#6a9ac8'); g.addColorStop(0.5, '#e8f8ff'); g.addColorStop(1, '#4a7aa8'); x.fillStyle = g; x.fill(); }
      haze(x, 96, 120, '#e0f4ff', 0.4); groundTop(x, R, 120, '#c8e4f4', 1);
      for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillRect(R() * 100, R() * 140, 0.4, 0.4); }
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      for (const o of res.outs) { const cx = o.eye[0] - g.d * 4 * g.s, cy = o.eye[1] - 7 * g.s; for (let k = -2; k <= 2; k++) { const h = (5 + (k === 0 ? 4 : 2 - Math.abs(k)) * 1.6) * g.s, bx = cx + k * 2.2 * g.s; l.beginPath(); l.moveTo(bx - 1 * g.s, cy); l.lineTo(bx + k * 0.6 * g.s, cy - h); l.lineTo(bx + 1 * g.s, cy); l.closePath(); const gr = l.createLinearGradient(bx, cy, bx, cy - h); gr.addColorStop(0, '#7ab8e8'); gr.addColorStop(1, '#ffffff'); l.fillStyle = gr; l.fill(); l.strokeStyle = 'rgba(40,80,140,0.6)'; l.lineWidth = 0.15; l.stroke(); } glow2(l, cx, cy - 4 * g.s, 6 * g.s, '#c8f4ff', 0.6); }
      maskedPaint(l, m => { for (let i = 0; i < 30; i++) { const px = R() * 100, py = R() * 140; m.strokeStyle = 'rgba(255,255,255,0.8)'; m.lineWidth = 0.15; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; m.beginPath(); m.moveTo(px - Math.cos(a), py - Math.sin(a)); m.lineTo(px + Math.cos(a), py + Math.sin(a)); m.stroke(); } } }, 'lighter', 0.7);
      for (let i = 0; i < 6; i++) smoke(x, g.pl.cx + (R() - 0.5) * 50, g.pl.gy - 2, 5 + R() * 4, '#e8f6ff', 0.4);
    } },
  /* a sea dragon grown over with a living coral reef */
  '11': { clan: 'reef', plan: 'seadragon', r: 3, pose: 'water', col: '#ff9a8a',
    tweak: sp => { sp.dir = 1; sp.breath = 'bubble'; sp.pattern = 'spots'; sp.spikes = 'spike'; sp.archFins = false; sp.spikeH = Math.min(sp.spikeH || 1, 0.8); Object.assign(sp.S, { col: '#3a7a8a', shade: '#0e2a3a', hi: '#a8e8f0', belly: '#f0e8c8', mem: '#ff9a7a', spike: '#ffb08a', rim: '#ffe0d0', eye: '#fff0a0', glow: '#ffb8a0', patCol: '#1a4a5a', scaleA: 0.4 }); },
    bg: (x, R) => {
      skyGrad(x, '#ff9a6a', '#ffd0a0', '#7ad8e8');
      glow2(x, 70, 50, 26, '#fff4d0', 0.7);
      const sea = x.createLinearGradient(0, 96, 0, 140); sea.addColorStop(0, '#2ab8d0'); sea.addColorStop(1, '#0a5a7a'); x.fillStyle = sea; x.fillRect(0, 96, 100, 44);
      for (let i = 0; i < 14; i++) { const px = R() * 100, py = 108 + R() * 30, col = ['#ff7a8a', '#ffb05a', '#c87aff', '#ff9ad8'][i % 4]; x.strokeStyle = hexA(col, 0.6); x.lineWidth = 1; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + (k - 1.5) * 2, py - 3 - R() * 3); x.stroke(); } }
      x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 0.4; for (let i = 0; i < 30; i++) { const px = R() * 100, py = 98 + R() * 40; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 2, py - 1, px + 4, py); x.stroke(); } x.restore();
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      const coral = (px, py, ang, len, depth, col) => { if (depth <= 0 || len < 0.6) return; const ex = px + Math.cos(ang) * len, ey = py + Math.sin(ang) * len; l.strokeStyle = col; l.lineWidth = len * 0.32; l.lineCap = 'round'; l.beginPath(); l.moveTo(px, py); l.lineTo(ex, ey); l.stroke(); coral(ex, ey, ang - 0.45 - R() * 0.2, len * 0.72, depth - 1, col); coral(ex, ey, ang + 0.45 + R() * 0.2, len * 0.72, depth - 1, col); };
      const parts = [];
      if (g.body) parts.push(dorsalPts(g.body, 0.05, 0.85, 7));
      for (const a of g.rg.arches || []) { const pts = spline(a.map(g.T), 10); parts.push([pts[Math.round(pts.length * 0.5)]].map(p => ({ x: p[0], y: p[1] - 5.4 * g.s, nx: 0, ny: -1 }))); }
      let i = 0; for (const list of parts) for (const p of list) { coral(p.x, p.y, -Math.PI / 2 + (R() - 0.5) * 0.6, (3 + R() * 3) * g.s, 3, ['#ff6a8a', '#ffb05a', '#c87aff', '#ff8ad8'][i++ % 4]); ell(l, p.x + 1.5, p.y + 0.5, 1.2 * g.s, 0.8 * g.s); l.fillStyle = '#ffe07a'; l.fill(); }
      for (let k = 0; k < 18; k++) { const px = g.pl.cx + (R() - 0.5) * 70, py = g.pl.gy - 20 - R() * 70; ell(l, px, py, 1.1, 0.5); l.fillStyle = ['#ffd84a', '#5ad8ff', '#ff8a5a'][k % 3]; l.fill(); l.beginPath(); l.moveTo(px - 1.1, py); l.lineTo(px - 1.9, py - 0.5); l.lineTo(px - 1.9, py + 0.5); l.closePath(); l.fill(); }
    } },
  /* a dragon split between sun and moon, with two tails */
  '12': { clan: 'moon', plan: 'classic', r: 3, pose: 'stand', col: '#fff0a0',
    tweak: sp => { sp.dir = 1; sp.wing = 'bat'; sp.horn = 'crescent'; sp.pattern = 'plain'; sp.breath = 'moon'; sp.tail = 'spade'; Object.assign(sp.S, { col: '#a89aa8', shade: '#2a2238', hi: '#fff8e0', belly: '#f0e8d8', mem: '#8a7aa8', spike: '#fff0c0', horn: '#fff8e8', rim: '#fff0c0', eye: '#ffffff', glow: '#fff0a0', scaleA: 0.35 }); },
    rigTweak: rg => { if (rg.tail) rg.tail2 = { ctrl: rg.tail.ctrl.map(([a, b2], i) => [a + i * 1.5, b2 + i * 4.5]), ws: rg.tail.ws.map(w => w * 0.92) }; },
    bg: (x, R) => {
      const g = x.createLinearGradient(0, 0, 100, 0); g.addColorStop(0, '#ffcf7a'); g.addColorStop(0.48, '#c86a2a'); g.addColorStop(0.52, '#141a3a'); g.addColorStop(1, '#050816'); x.fillStyle = g; x.fillRect(0, 0, 100, 140);
      stars(x, R, 60, 140);
      x.save(); x.globalCompositeOperation = 'lighter'; glow2(x, 50, 40, 40, '#fff4d0', 0.6); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, L2 = 20 + R() * 14; x.strokeStyle = 'rgba(255,240,200,0.35)'; x.lineWidth = 0.4; x.beginPath(); x.moveTo(50 + Math.cos(a) * 14, 40 + Math.sin(a) * 14); x.lineTo(50 + Math.cos(a) * L2, 40 + Math.sin(a) * L2); x.stroke(); } x.restore();
      ell(x, 50, 40, 14, 14); x.fillStyle = '#020204'; x.fill(); x.strokeStyle = '#fff8e0'; x.lineWidth = 0.8; x.stroke();
      peaks(x, R, 108, 16, '#1a1420', '#fff0c0', 5); groundTop(x, R, 118, '#1a1420', 1);
    },
    over: (l, b, x, res, R) => {
      const g = primeGeo(res);
      maskedPaint(l, m => { const gr = m.createLinearGradient(g.pl.cx - 6, 0, g.pl.cx + 6, 0); gr.addColorStop(0, g.d > 0 ? 'rgba(255,210,110,0.75)' : 'rgba(20,24,70,0.8)'); gr.addColorStop(1, g.d > 0 ? 'rgba(20,24,70,0.8)' : 'rgba(255,210,110,0.75)'); m.fillStyle = gr; m.fillRect(0, 0, 100, 140); for (let i = 0; i < 70; i++) { const px = g.pl.cx + 4 + R() * 50, py = R() * 140; m.fillStyle = 'rgba(255,255,255,0.8)'; m.fillRect(px, py, 0.3, 0.3); } }, 'overlay', 0.9);
      maskedPaint(l, m => { m.strokeStyle = 'rgba(255,240,200,0.9)'; m.lineWidth = 0.4; m.beginPath(); m.moveTo(g.pl.cx, 0); m.lineTo(g.pl.cx, 140); m.stroke(); }, 'lighter', 0.6);
    } }
};
function primeCard(c) {
  const d = PRIME_DEF[c.p.k];
  return Object.assign({}, c, { cat: d.clan, plan: d.plan, r: d.r, p: Object.assign({}, c.p, { pose: d.pose }), tweak: d.tweak, rigTweak: d.rigTweak });
}
function primeColor(c) { const d = c && c.p && PRIME_DEF[c.p.k]; return d ? d.col : PRIME_COL; }
/* ---------- the high tiers' art ----------
   They are painted as three-headed Mythic-grade dragons with one more axis each: Insane bodies run with the clan's
   element, Colossal dragons are larger and crowned, Ascendant ones stand in a ring of storm light. */
function hiCard(c) {
  const hi = c.r - 7;
  return Object.assign({}, c, { r: 5, hi, tweak: sp => {
    sp.pattern = 'glow';
    if (hi >= 2) { sp.size *= 1.1; sp.horn = 'crown'; }
    if (hi >= 3) sp.breath = sp.breath || 'holy';
  } });
}
function hiOverlay(l, x, res, hi, cat, R) {
  const g = primeGeo(res), col = cat.glow || cat.col, el = cat.col;
  /* Insane and up: the hide glows with the element from within, with bright veins running through it */
  maskedPaint(l, m => { const gr = m.createLinearGradient(0, 30, 0, 130); gr.addColorStop(0, hexA(lt(el, 0.4), 0.55)); gr.addColorStop(1, hexA(col, 0.18)); m.fillStyle = gr; m.fillRect(0, 0, 100, 140); m.strokeStyle = hexA('#ffffff', 0.5); m.lineWidth = 0.35; for (let i = 0; i < 26; i++) { let px = g.pl.cx + (R() - 0.5) * 70, py = g.pl.gy - R() * 80; m.beginPath(); m.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (R() - 0.5) * 7; py += (R() - 0.5) * 7; m.lineTo(px, py); } m.stroke(); } }, 'lighter', 0.6);
  for (let i = 0; i < 26 + hi * 8; i++) glow2(l, g.pl.cx + (R() - 0.5) * 80, g.pl.gy - R() * 90, 0.6 + R() * 1.3, R() < 0.5 ? col : '#ffffff', 0.85);
  /* Colossal and up: a gold crown over every head */
  if (hi >= 2) for (const o of res.outs) {
    const [ex, ey] = o.eye, s = g.s * 4.2;
    l.save(); l.translate(ex, ey - s * 0.9);
    const gr = l.createLinearGradient(0, -s, 0, s * 0.3); gr.addColorStop(0, '#fff4c8'); gr.addColorStop(0.5, '#ffd36a'); gr.addColorStop(1, '#8a5a10');
    l.beginPath(); l.moveTo(-s, s * 0.3); l.lineTo(-s, -s * 0.2); l.lineTo(-s * 0.55, s * 0.05); l.lineTo(-s * 0.3, -s * 0.75); l.lineTo(0, -s * 0.05); l.lineTo(s * 0.3, -s * 0.75); l.lineTo(s * 0.55, s * 0.05); l.lineTo(s, -s * 0.2); l.lineTo(s, s * 0.3); l.closePath();
    l.fillStyle = gr; l.fill(); l.lineWidth = 0.25; l.strokeStyle = '#3a2200'; l.stroke();
    for (const k of [-0.6, 0, 0.6]) { l.beginPath(); l.arc(s * k, s * 0.05, s * 0.12, 0, 7); l.fillStyle = k ? '#ff3a6e' : '#7af0ff'; l.fill(); }
    l.restore();
  }
  /* Ascendant: a halo of storm light rings the dragon on the world behind it */
  if (hi >= 3) {
    const cx = g.pl.cx, cy = g.pl.gy - 42 * g.s, rr = 34 * g.s;
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse(cx, cy, rr * (1 + k * 0.12), rr * (0.92 + k * 0.1), 0, 0, 7); x.strokeStyle = hexA(['#ffffff', '#b8e0ff', '#ffb8f0'][k], 0.5 - k * 0.12); x.lineWidth = 1.4 - k * 0.3; x.stroke(); }
    x.strokeStyle = 'rgba(220,235,255,0.75)'; x.lineWidth = 0.5;
    for (let i = 0; i < 9; i++) { const a = R() * Math.PI * 2; let px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += Math.cos(a) * 3 + (R() - 0.5) * 5; py += Math.sin(a) * 3 + (R() - 0.5) * 5; x.lineTo(px, py); } x.stroke(); }
    glow2(x, cx, cy, rr * 1.3, '#e8e0ff', 0.35);
    x.restore();
  }
}
