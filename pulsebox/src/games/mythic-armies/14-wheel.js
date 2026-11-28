/* ---------- the daily wheel: one free spin a day, resetting at local midnight. Its packs roll like any other pack; the
   wheel itself never hands out an Insane or better card, a Primeval or the Cataclysm card. ---------- */
const WHEEL = [
  { k: 'coinS', w: 20, col: '#3a6ac8', label: 'Coins' },
  { k: 'packLo', w: 14, col: '#2a8a5a', label: 'Pack' },
  { k: 'coinM', w: 14, col: '#7a3ac8', label: 'Coins+' },
  { k: 'xp', w: 8, col: '#c88a1a', label: '2x XP' },
  { k: 'pack', w: 12, col: '#2a7ab8', label: 'Pack' },
  { k: 'coinL', w: 6, col: '#c83a6a', label: 'Coins++' },
  { k: 'charm', w: 8, col: '#3aa88a', label: 'Lucky' },
  { k: 'titan', w: 4, col: '#8a1a2a', label: 'Titan' },
  { k: 'coinS', w: 6, col: '#3a6ac8', label: 'Coins' },
  { k: 'box', w: 2, col: '#d8a020', label: 'Box!' },
  { k: 'packLo', w: 5.5, col: '#2a8a5a', label: 'Pack' },
  { k: 'jackpot', w: 0.5, col: '#ffd36a', label: 'JACKPOT' }
];
function wheelReady() { return !S.wheel || S.wheel.day !== dayKey(new Date(NOW())); }
function wheelTier(down) { const un = PRODUCTS.filter(p => S.level >= p.lvl && p.i <= PROD.titan.i); return (un[Math.max(0, un.length - 1 - (down || 0))] || PRODUCTS[0]).id; }
function wheelRoll(R) { let x = (R || Math.random)() * WHEEL.reduce((a, s) => a + s.w, 0); for (let i = 0; i < WHEEL.length; i++) { x -= WHEEL[i].w; if (x < 0) return i; } return 0; }
/* applies the reward and says what it was */
function wheelGive(i) {
  const sg = WHEEL[i], lv = Math.max(1, S.level);
  let text = '', coins = 0, packs = [], pids = [];
  if (sg.k === 'coinS') coins = 40 * lv; else if (sg.k === 'coinM') coins = 110 * lv; else if (sg.k === 'coinL') coins = 280 * lv;
  else if (sg.k === 'pack' || sg.k === 'packLo') { const id = wheelTier(sg.k === 'packLo' ? 1 : 0); addPackItem(id, 'mixed', 'wheel'); packs.push(PROD[id].name); pids.push(id); }
  else if (sg.k === 'titan') { addPackItem('titan', 'mixed', 'wheel'); packs.push('Titan Pack'); pids.push('titan'); }
  else if (sg.k === 'box') { const id = wheelTier(0); S.items.push({ iid: newUid('b'), type: 'box', prod: id, theme: 'mixed', n: 5, at: NOW() }); packs.push(PROD[id].name.replace(/ Pack$/, '') + ' Box of 5'); pids.push(id); }
  else if (sg.k === 'xp') { S.boost = S.boost || {}; S.boost.xp = NOW() + 30 * 60000; text = 'Double XP for 30 minutes'; }
  else if (sg.k === 'charm') { S.boost = S.boost || {}; S.boost.charm = 3; text = 'Lucky Charm: more Rares and Epics in your next 3 packs'; }
  else if (sg.k === 'jackpot') { const top = PRODUCTS.filter(p => S.level >= p.lvl && p.i >= PROD.crown.i && p.i <= PROD.titan.i).pop(), id = top ? top.id : 'crown'; S.items.push({ iid: newUid('b'), type: 'box', prod: id, theme: 'mixed', n: 5, at: NOW() }); coins = 2000 * lv; packs.push(PROD[id].name.replace(/ Pack$/, '') + ' Box of 5'); pids.push(id); }
  if (coins) earn(coins, 'wheel');
  text = text || [coins ? fmt(coins) + ' coins' : '', ...packs].filter(Boolean).join(' + ');
  saveNow();
  return { i, k: sg.k, coins, packs, pids, text };
}
function spinWheel(R) {
  if (!wheelReady()) return null;
  S.wheel = { day: dayKey(new Date(NOW())), n: ((S.wheel && S.wheel.n) || 0) + 1 };
  passXp(20, 'wheel');
  return wheelGive(wheelRoll(R));
}
function wheelOddsBox() { const tot = WHEEL.reduce((a, s) => a + s.w, 0), m = {}; for (const s of WHEEL) m[s.k] = (m[s.k] || 0) + s.w; const names = { coinS: 'Coins (40 × level)', coinM: 'Coins (110 × level)', coinL: 'Coins (280 × level)', pack: 'A pack of your level', packLo: 'A pack one tier below', titan: 'A Titan Pack', box: 'A Box of 5', xp: 'Double XP for 30 minutes', charm: 'Lucky Charm for 3 packs (Rare and Epic only)', jackpot: 'JACKPOT: a Crown or better Box of 5 and 2,000 × level coins' }; showModal({ title: 'Wheel odds', html: `<dl class="kv">${Object.keys(m).map(k => `<dt>${names[k]}</dt><dd>${(m[k] / tot * 100).toFixed(1)}%</dd>`).join('')}</dl><p class="sub">Packs and boxes from the wheel roll like any other. The wheel never gives Insane or better cards, Primeval dragons or the Cataclysm card directly.</p>` }); }
function msToMidnight2() { const d = new Date(NOW()); const m = new Date(d); m.setHours(24, 0, 0, 0); return m - d; }
/* a test hook can force the next spin onto one slice */
let WHEEL_FORCE = null;
function forcedRoll(i) { const tot = WHEEL.reduce((a, s) => a + s.w, 0); let a = 0; for (let k = 0; k < i; k++) a += WHEEL[k].w; const v = (a + WHEEL[i].w / 2) / tot; return () => v; }
/* small prizes sparkle, bigger ones throw confetti, the jackpot brings the house down */
function wheelPrizeTier(k) { return k === 'jackpot' ? 3 : ['coinL', 'titan', 'box', 'charm'].includes(k) ? 2 : 1; }
function wheelConfetti(ov, n, coins) {
  if (REDUCED) return;
  const cols = ['#ffd36a', '#ff6ad8', '#6ad8ff', '#7aff9a', '#ffffff', '#b88aff', '#ffb04a'];
  for (let i = 0; i < Math.min(n, 70); i++) {
    const c = el('i', coins ? 'wconf coin' : 'wconf');
    c.style.left = (Math.random() * 100).toFixed(1) + '%';
    if (!coins) c.style.background = cols[i % cols.length];
    c.style.setProperty('--dx', ((Math.random() - 0.5) * 180).toFixed(0) + 'px'); c.style.setProperty('--r', (Math.random() * 900 - 450).toFixed(0) + 'deg');
    c.style.animationDuration = (1.7 + Math.random() * 1.5).toFixed(2) + 's'; c.style.animationDelay = (Math.random() * 0.5).toFixed(2) + 's';
    ov.appendChild(c); setTimeout(() => c.remove(), 4000);
  }
}
/* a soft round glow, made once, for every particle */
let WSPR = null;
function wheelSprite() {
  if (WSPR) return WSPR;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,190,.85)'); g.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(15, 2, 2, 28); x.fillRect(2, 15, 28, 2);
  return (WSPR = c);
}
/* the wheel screen. The wheel is painted once into layers (the gold rim and its gems, the turning face, the gold boss) and
   each frame only stacks them: the face turns, blurs at speed, and the jackpot slice shifts through a rainbow with its
   own glints. Rays, glow, sheen, marquee bulbs and twinkles are CSS; sparks off the rim are a capped particle canvas. */
function wheelOpen() {
  let ov = $('#wheelfx'); if (ov) { if (ov._stop) ov._stop(); ov.remove(); }
  ov = el('div', REDUCED ? 'still' : ''); ov.id = 'wheelfx'; document.body.appendChild(ov);
  const size = Math.min(440, Math.round(Math.min(GFX.w * 0.84, GFX.h * 0.6))), dpr = Math.min(2, window.devicePixelRatio || 1);
  const NG = REDUCED ? 0 : 16, glits = Array.from({ length: NG }, () => { const a = Math.random() * Math.PI * 2, rr = 0.53 + Math.random() * 0.16; return `<i style="left:${(50 + Math.cos(a) * rr * 100).toFixed(1)}%;top:${(50 + Math.sin(a) * rr * 100).toFixed(1)}%;--d:${(1.6 + Math.random() * 2.4).toFixed(2)}s;--dl:${(-Math.random() * 4).toFixed(2)}s;--s:${(0.5 + Math.random() * 0.9).toFixed(2)}"></i>`; }).join('');
  const gemA = Array.from({ length: 12 }, (_, i) => i * 30), bulbA = gemA.flatMap(a => [a + 10, a + 20]);
  ov.innerHTML = `<div class="wstars"></div><div class="wstars b"></div><div class="wtitle">Daily Wheel</div><div class="wwrap" style="--ws:${size}px"><div class="wrays"></div><div class="wglow"></div><canvas class="wcv" width="${Math.round(size * dpr)}" height="${Math.round(size * dpr)}"></canvas><div class="wsheen"></div><div class="wbulbs">${bulbA.map((a, i) => `<i style="--a:${a}deg;--i:${i}"></i>`).join('')}</div><canvas class="wfx" width="${Math.round(size * 1.6 * dpr)}" height="${Math.round(size * 1.6 * dpr)}"></canvas><div class="wptr"><b class="wpb"></b><i class="wgem"></i><em class="wflare"></em></div><div class="wglits">${glits}</div></div><div class="wres"></div><div class="btns wbtns"></div>`;
  const wrap = ov.querySelector('.wwrap'), cv = ov.querySelector('.wcv'), x = cv.getContext('2d'), R = cv.width / 2, n = WHEEL.length, seg = Math.PI * 2 / n;
  const lv = Math.max(1, S.level), short = id => PROD[id].name.replace(/ Pack$/, '').toUpperCase();
  const lab = s => s.k === 'coinS' ? [fmt(40 * lv), 'COINS'] : s.k === 'coinM' ? [fmt(110 * lv), 'COINS'] : s.k === 'coinL' ? [fmt(280 * lv), 'COINS'] : s.k === 'pack' ? [short(wheelTier(0)), 'PACK'] : s.k === 'packLo' ? [short(wheelTier(1)), 'PACK'] : s.k === 'titan' ? ['TITAN', 'PACK'] : s.k === 'box' ? ['BOX', 'OF 5'] : s.k === 'xp' ? ['2× XP', '30 MIN'] : s.k === 'charm' ? ['LUCKY', 'CHARM'] : ['JACKPOT', '★ ★ ★'];
  const layer = () => { const c = document.createElement('canvas'); c.width = c.height = R * 2; return c; };
  const RF = 0.84;
  /* the rim: a thick bevelled gold band, knurled, set with twelve faceted gems between the bulb sockets */
  const rimC = layer(); {
    const q = rimC.getContext('2d'); q.translate(R, R);
    const g = q.createLinearGradient(-R, -R, R, R); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.22, '#e8b030'); g.addColorStop(0.45, '#8a5a0c'); g.addColorStop(0.62, '#f8d060'); g.addColorStop(0.8, '#9a6410'); g.addColorStop(1, '#ffe48a');
    q.beginPath(); q.arc(0, 0, R * 0.995, 0, 7); q.fillStyle = g; q.fill();
    q.lineWidth = R * 0.012; q.strokeStyle = 'rgba(255,250,220,.85)'; q.beginPath(); q.arc(0, 0, R * 0.985, Math.PI * 0.95, Math.PI * 1.75); q.stroke();
    q.strokeStyle = 'rgba(60,30,0,.6)'; q.beginPath(); q.arc(0, 0, R * 0.985, Math.PI * 1.95, Math.PI * 2.75); q.stroke();
    for (let i = 0; i < 120; i++) { const a = i / 120 * Math.PI * 2; q.strokeStyle = i % 2 ? 'rgba(90,50,0,.35)' : 'rgba(255,240,190,.35)'; q.lineWidth = R * 0.006; q.beginPath(); q.moveTo(Math.cos(a) * R * 0.965, Math.sin(a) * R * 0.965); q.lineTo(Math.cos(a) * R * 0.99, Math.sin(a) * R * 0.99); q.stroke(); }
    q.beginPath(); q.arc(0, 0, R * 0.872, 0, 7); q.lineWidth = R * 0.03; q.strokeStyle = '#3a1e02'; q.stroke();
    q.beginPath(); q.arc(0, 0, R * 0.856, 0, 7); q.lineWidth = R * 0.008; q.strokeStyle = 'rgba(255,240,190,.7)'; q.stroke();
    /* an equipped wheel skin tints the metal of the rim */
    { const sk = COS[cosState().eq.wheel]; if (sk) { q.save(); q.globalCompositeOperation = 'color'; q.globalAlpha = 0.6; q.beginPath(); q.arc(0, 0, R * 0.995, 0, 7); q.arc(0, 0, R * 0.86, 0, 7, true); q.fillStyle = sk.a; q.fill(); q.restore(); } }
    for (const a of bulbA) { const t = (a - 90) * Math.PI / 180; q.beginPath(); q.arc(Math.cos(t) * R * 0.92, Math.sin(t) * R * 0.92, R * 0.026, 0, 7); q.fillStyle = '#2a1402'; q.fill(); q.lineWidth = R * 0.006; q.strokeStyle = '#fff0b0'; q.stroke(); }
    const GEM = [['#ff6a8a', '#b8102a', '#4a0010'], ['#7ac8ff', '#1a5ad8', '#061a4a'], ['#7affb0', '#10a050', '#033a18'], ['#d8a0ff', '#7a2ad8', '#260a4a']];
    gemA.forEach((a, i) => {
      const t = (a - 90) * Math.PI / 180, cx = Math.cos(t) * R * 0.92, cy = Math.sin(t) * R * 0.92, gr = R * 0.045, [hi, mid, lo] = GEM[i % 4];
      q.save(); q.translate(cx, cy); q.rotate(t + Math.PI / 2);
      const pts = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4 + Math.PI / 8) * gr, Math.sin(k * Math.PI / 4 + Math.PI / 8) * gr]);
      q.beginPath(); pts.forEach(([px, py], k) => k ? q.lineTo(px, py) : q.moveTo(px, py)); q.closePath(); q.fillStyle = '#fff0b0'; q.lineWidth = R * 0.012; q.strokeStyle = '#8a5a0c'; q.stroke(); q.fill();
      for (let k = 0; k < 8; k++) { const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % 8]; q.beginPath(); q.moveTo(0, 0); q.lineTo(ax * 0.92, ay * 0.92); q.lineTo(bx * 0.92, by * 0.92); q.closePath(); q.fillStyle = k % 3 === 0 ? hi : k % 3 === 1 ? mid : lo; q.fill(); }
      q.beginPath(); pts.forEach(([px, py], k) => k ? q.lineTo(px * 0.45, py * 0.45) : q.moveTo(px * 0.45, py * 0.45)); q.closePath(); q.fillStyle = hi; q.globalAlpha = 0.85; q.fill(); q.globalAlpha = 1;
      q.beginPath(); q.arc(-gr * 0.3, -gr * 0.35, gr * 0.18, 0, 7); q.fillStyle = 'rgba(255,255,255,.95)'; q.fill();
      q.restore();
    });
  }
  /* the turning face: foil slices with a holographic sheen, gold spokes, raised labels and gold studs */
  const faceC = layer(); {
    const q = faceC.getContext('2d'); q.translate(R, R);
    WHEEL.forEach((s, i) => {
      const a0 = i * seg - Math.PI / 2, a1 = a0 + seg;
      q.beginPath(); q.moveTo(0, 0); q.arc(0, 0, R * RF, a0, a1); q.closePath();
      const g = q.createRadialGradient(0, 0, R * 0.12, 0, 0, R * RF); g.addColorStop(0, lt(s.col, 0.45)); g.addColorStop(0.55, s.col); g.addColorStop(0.92, dk(s.col, 0.35)); g.addColorStop(1, dk(s.col, 0.55));
      q.fillStyle = g; q.fill();
      q.save(); q.clip();
      const am = a0 + seg / 2, fx = Math.cos(am + Math.PI / 2) * R * 0.5, fy = Math.sin(am + Math.PI / 2) * R * 0.5, fg = q.createLinearGradient(-fx, -fy, fx, fy);
      fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(0.45, 'rgba(255,255,255,.22)'); fg.addColorStop(0.55, 'rgba(255,255,255,0)'); q.fillStyle = fg; q.fillRect(-R, -R, R * 2, R * 2);
      q.restore();
    });
    if (q.createConicGradient) { const hg = q.createConicGradient(0, 0, 0); ['#ff6ad8', '#ffe36a', '#6affc8', '#6ad8ff', '#b88aff', '#ff6ad8'].forEach((c, k) => hg.addColorStop(k / 5, c)); q.save(); q.globalCompositeOperation = 'soft-light'; q.globalAlpha = 0.5; q.beginPath(); q.arc(0, 0, R * RF, 0, 7); q.fillStyle = hg; q.fill(); q.restore(); }
    q.save(); q.globalCompositeOperation = 'overlay'; for (let r = R * 0.2; r < R * RF; r += R * 0.012) { q.beginPath(); q.arc(0, 0, r, 0, 7); q.strokeStyle = (r / R * 83 | 0) % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.07)'; q.lineWidth = R * 0.006; q.stroke(); } q.restore();
    WHEEL.forEach((s, i) => {
      const a0 = i * seg - Math.PI / 2;
      q.beginPath(); q.moveTo(0, 0); q.lineTo(Math.cos(a0) * R * RF, Math.sin(a0) * R * RF); q.strokeStyle = '#8a5a0c'; q.lineWidth = R * 0.022; q.stroke(); q.strokeStyle = '#ffe9a0'; q.lineWidth = R * 0.009; q.stroke();
      const [big, sub] = lab(s), jp = s.k === 'jackpot';
      q.save(); q.rotate((i + 0.5) * seg); q.textAlign = 'center'; q.textBaseline = 'middle';
      q.font = `400 ${Math.round(R * 0.1)}px ${FONT_L}`; q.lineJoin = 'round'; q.lineWidth = R * 0.022; q.strokeStyle = jp ? '#fff6c8' : 'rgba(20,6,30,.85)'; q.strokeText(big, 0, -R * 0.66, R * 0.34);
      q.fillStyle = jp ? '#4a2604' : '#ffffff'; q.fillText(big, 0, -R * 0.66, R * 0.34);
      q.font = `900 ${Math.round(R * 0.05)}px ${FONT_U}`; q.lineWidth = R * 0.014; q.strokeText(sub, 0, -R * 0.53, R * 0.28); q.fillStyle = jp ? '#6a3a08' : '#ffe9a8'; q.fillText(sub, 0, -R * 0.53, R * 0.28);
      q.restore();
      const sx = Math.cos(a0) * R * 0.81, sy = Math.sin(a0) * R * 0.81, sg = q.createRadialGradient(sx - R * 0.006, sy - R * 0.006, 0, sx, sy, R * 0.02); sg.addColorStop(0, '#fffbe0'); sg.addColorStop(0.6, '#e8b030'); sg.addColorStop(1, '#6a4208');
      q.beginPath(); q.arc(sx, sy, R * 0.019, 0, 7); q.fillStyle = sg; q.fill();
    });
    const sh = q.createRadialGradient(0, 0, R * 0.6, 0, 0, R * RF); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.4)'); q.beginPath(); q.arc(0, 0, R * RF, 0, 7); q.fillStyle = sh; q.fill();
  }
  /* the polished gold boss with the logo */
  const bossC = layer(); {
    const q = bossC.getContext('2d'); q.translate(R, R); const br = R * 0.2;
    q.beginPath(); q.arc(0, R * 0.012, br * 1.06, 0, 7); q.fillStyle = 'rgba(0,0,0,.45)'; q.fill();
    const g = q.createRadialGradient(-br * 0.35, -br * 0.4, br * 0.05, 0, 0, br); g.addColorStop(0, '#fffbe6'); g.addColorStop(0.3, '#ffd860'); g.addColorStop(0.7, '#c88418'); g.addColorStop(1, '#5a3404');
    q.beginPath(); q.arc(0, 0, br, 0, 7); q.fillStyle = g; q.fill(); q.lineWidth = R * 0.014; q.strokeStyle = '#3a1e02'; q.stroke();
    q.beginPath(); q.arc(0, 0, br * 0.82, 0, 7); q.lineWidth = R * 0.006; q.strokeStyle = 'rgba(255,248,210,.8)'; q.stroke();
    drawSigil(q, 0, -br * 0.3, br / 230);
    q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round';
    for (const [t, y, f] of [['DRAGON', br * 0.22, 0.27], ['PACKS', br * 0.5, 0.3]]) { q.font = `400 ${Math.round(br * f)}px ${FONT_L}`; q.lineWidth = br * 0.08; q.strokeStyle = '#3a1e02'; q.fillStyle = '#fff2b0'; q.textBaseline = 'alphabetic'; const by = y + q.measureText('P').actualBoundingBoxAscent / 2; if (!logoLine(q, t, 0, by, br * 0.08, (u, px) => q.strokeText(u, px, by), (u, px) => { q.fillStyle = '#fff2b0'; q.fillText(u, px, by); })) { q.strokeText(t, 0, by); q.fillText(t, 0, by); } q.textBaseline = 'middle'; }
    q.beginPath(); q.ellipse(-br * 0.38, -br * 0.5, br * 0.32, br * 0.14, -0.6, 0, 7); q.fillStyle = 'rgba(255,255,255,.35)'; q.fill();
  }
  const JI = WHEEL.findIndex(s => s.k === 'jackpot');
  let rot = 0, omega = 0, alive = true, last = 0, lastT = performance.now(), spinning = false;
  const draw = t => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, R * 2, R * 2); x.drawImage(rimC, 0, 0);
    x.save(); x.translate(R, R);
    const sp = Math.abs(omega);
    if (sp > 2 && !REDUCED) { for (const k of [3, 2, 1]) { x.save(); x.rotate(rot + omega * 0.011 * k); x.globalAlpha = 0.22; x.drawImage(faceC, -R, -R); x.restore(); } }
    x.rotate(rot); x.drawImage(faceC, -R, -R);
    /* the jackpot slice: a rainbow foil that never stops moving, and three glints */
    const a0 = JI * seg - Math.PI / 2;
    x.save(); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * RF, a0, a0 + seg); x.closePath(); x.clip();
    const am = a0 + seg / 2, ex = Math.cos(am) * R, ey = Math.sin(am) * R, rg = x.createLinearGradient(-ey * 0.4, ex * 0.4, ey * 0.4, -ex * 0.4), h0 = (t * 80) % 360;
    for (let k = 0; k <= 5; k++) rg.addColorStop(k / 5, `hsl(${(h0 + k * 60) % 360},100%,70%)`);
    x.globalCompositeOperation = 'soft-light'; x.fillStyle = rg; x.fillRect(-R, -R, R * 2, R * 2);
    x.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { const tw = Math.max(0, Math.sin(t * 2.6 + k * 2.1)); if (tw < 0.05) continue; const rr = R * (0.35 + k * 0.17), aa = a0 + seg * (0.3 + 0.2 * k), sz = R * 0.09 * tw; x.globalAlpha = tw; x.drawImage(wheelSprite(), Math.cos(aa) * rr - sz / 2, Math.sin(aa) * rr - sz / 2, sz, sz); }
    x.restore();
    x.restore();
    x.drawImage(bossC, 0, 0);
  };
  /* sparks: trails off the rim while it spins, an occasional glint on the rim while it waits */
  const fx = ov.querySelector('.wfx'), fq = fx.getContext('2d'), FR = fx.width / 2, ps = [], MAXP = REDUCED ? 0 : 90;
  let fxDirty = false;
  const sparks = (t, dt) => {
    if (!MAXP) return;
    if (fxDirty) { fq.setTransform(1, 0, 0, 1, 0, 0); fq.clearRect(0, 0, fx.width, fx.height); fxDirty = false; }
    const sp = Math.abs(omega), want = spinning ? Math.min(6, sp * 0.35) : (Math.random() < dt * 3 ? 1 : 0);
    for (let k = 0; k < want && ps.length < MAXP; k++) {
      const a = Math.random() * Math.PI * 2, rr = R * (spinning ? 0.98 : 0.93), dir = Math.sign(omega) || 1, v = spinning ? sp * rr * (0.25 + Math.random() * 0.3) : 0;
      ps.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, vx: -Math.sin(a) * v * dir + Math.cos(a) * 40 * dpr, vy: Math.cos(a) * v * dir + Math.sin(a) * 40 * dpr, life: 0, max: spinning ? 0.35 + Math.random() * 0.4 : 0.7 + Math.random() * 0.5, s: (spinning ? 6 + Math.random() * 10 : 10 + Math.random() * 12) * dpr, tw: !spinning });
    }
    if (!ps.length) return;
    fxDirty = true;
    fq.setTransform(1, 0, 0, 1, 0, 0); fq.translate(FR, FR); fq.globalCompositeOperation = 'lighter';
    for (let k = ps.length - 1; k >= 0; k--) {
      const p = ps[k]; p.life += dt; if (p.life >= p.max) { ps.splice(k, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
      const f = p.life / p.max, al = p.tw ? Math.sin(f * Math.PI) : 1 - f, sz = p.s * (p.tw ? 0.4 + Math.sin(f * Math.PI) : 1 - f * 0.5);
      fq.globalAlpha = al; fq.drawImage(wheelSprite(), p.x - sz / 2, p.y - sz / 2, sz, sz);
    }
    fq.globalAlpha = 1;
  };
  /* idle at about 30 frames a second, every frame while spinning; one still frame with reduced motion */
  const frame = now => {
    if (!alive || !ov.isConnected) return;
    if (spinning || now - last > 33) { const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now; last = now; if (!spinning && !REDUCED && wheelReady()) rot += dt * 0.12; draw(now / 1000); sparks(now / 1000, dt); }
    requestAnimationFrame(frame);
  };
  draw(0);
  if (!REDUCED) requestAnimationFrame(frame);
  ov._stop = () => { alive = false; };
  const btns = ov.querySelector('.wbtns'), res = ov.querySelector('.wres');
  const odds = el('button', 'btn', 'Odds'); odds.onclick = () => wheelOddsBox();
  const close = el('button', 'btn', 'Close'); close.onclick = () => { alive = false; ov.remove(); if (UI.screen === 'hub') rerender(); refreshBadges(); };
  if (!wheelReady()) { const ms = msToMidnight2(); res.innerHTML = `<span class="sub">Next free spin in ${Math.floor(ms / 3600000)} h ${Math.floor(ms % 3600000 / 60000)} m</span>`; btns.append(odds, close); return; }
  ov.classList.add('ready');
  const spin = el('button', 'btn gold wspin', 'SPIN!'), skip = el('button', 'btn', 'Skip');
  btns.append(spin, odds, close);
  spin.onclick = () => {
    const forced = WHEEL_FORCE; WHEEL_FORCE = null;
    const r = spinWheel(forced != null ? forcedRoll(forced) : undefined); if (!r) return;
    spin.remove(); btns.insertBefore(skip, btns.firstChild); ov.classList.remove('ready'); ov.classList.add('spinning');
    /* stop somewhere inside the prize slice, sometimes right at its edge for a near miss */
    const edge = Math.random() < 0.35, within = edge ? (Math.random() < 0.5 ? 0.06 : 0.94) : 0.25 + Math.random() * 0.5;
    const start = rot, turns = REDUCED ? 1 : 7 + Math.floor(Math.random() * 2);
    let end = -(r.i + within) * seg; while (end > start - turns * Math.PI * 2) end -= Math.PI * 2;
    const dur = REDUCED ? 700 : 6400, t0 = performance.now(); let lastTick = Math.floor(-start / seg), done = false, prev = start, prevT = t0;
    const ptr = ov.querySelector('.wptr');
    const finish = () => {
      if (done) return; done = true; rot = end; omega = 0; spinning = false; draw(performance.now() / 1000); skip.remove();
      ov.classList.remove('spinning');
      const tierP = wheelPrizeTier(r.k);
      ov.classList.add('won', 'won' + tierP);
      res.innerHTML = `${r.pids.map(id => `<span class="wpack${r.k === 'box' || r.k === 'jackpot' ? ' box' : ''}" style="--c1:${PROD[id].col};--c2:${PROD[id].col2}"><b>${esc(short(id))}</b><small>${r.k === 'box' || r.k === 'jackpot' ? 'BOX OF 5' : 'PACK'}</small></span>`).join('')}<b class="wwin">${r.k === 'jackpot' ? 'JACKPOT! ' : ''}${esc(r.text)}</b>`;
      const burst = el('div', 'wburst'); wrap.appendChild(burst); setTimeout(() => burst.remove(), 1400);
      SFX.fanfare(tierP); vibrate(tierP >= 3 ? [60, 40, 120] : tierP === 2 ? [30, 20, 50] : 25);
      if (r.coins) SFX.cash(tierP * 3);
      if (tierP >= 2) wheelConfetti(ov, tierP === 3 ? 70 : 40);
      if (tierP === 3) {
        const fl = el('div', 'wflash'); ov.appendChild(fl); setTimeout(() => fl.remove(), 1000);
        const bn = el('div', 'wbanner', '<b>JACKPOT!</b>'); ov.appendChild(bn);
        wheelConfetti(ov, 50, true); SFX.boom();
      }
      refreshCurrency(); refreshBadges();
    };
    skip.onclick = finish;
    const step = now => {
      if (done) return;
      const k = Math.min(1, (now - t0) / dur);
      /* a short wind-up back, then a long glide that creeps through the last slices */
      const wind = k < 0.06 ? Math.sin(k / 0.06 * Math.PI) * 0.22 : 0, e = k < 0.06 ? 0 : 1 - Math.pow(1 - (k - 0.06) / 0.94, 4.2);
      rot = start + wind + (end - start) * e;
      omega = (rot - prev) / Math.max(0.001, (now - prevT) / 1000); prev = rot; prevT = now;
      const ticks = Math.floor(-rot / seg);
      if (ticks !== lastTick) { lastTick = ticks; SFX.tick(Math.min(11, Math.floor(k * 13))); ptr.classList.remove('tk'); void ptr.offsetWidth; ptr.classList.add('tk'); }
      if (REDUCED) draw(now / 1000);
      if (k < 1) requestAnimationFrame(step); else finish();
    };
    spinning = !REDUCED; SFX.riser(0.5); requestAnimationFrame(step);
    if (REDUCED) requestAnimationFrame(function rf(nw) { if (!done) { draw(nw / 1000); requestAnimationFrame(rf); } });
  };
}
