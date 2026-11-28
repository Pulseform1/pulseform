/* ---------- the card: a full-art picture in a rarity frame, with effects that escalate by rarity ----------
   Lite cards (grids) use cheap CSS layers that only animate while on screen. Full cards (inspect, reveal) add pointer tilt,
   a holographic layer that follows the tilt, parallax art and a canvas of particles, lightning and shockwaves. */

const VIS_IO = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
  for (const e of es) {
    const t = e.target, id = t.dataset.id;
    t.classList.toggle('vis', e.isIntersecting);
    if (!e.isIntersecting || !id) continue;
    if (t.dataset.lazy) { delete t.dataset.lazy; artURL(id).then(a => setCardArt(t, a)); }
    if (!artNow(id)) prioritiseArt([id]);
  }
}, { rootMargin: '120px' }) : null;
/* glitter: two small sparkle textures, made once, that twinkle against each other on Rare and better */
function glitterURL(seed, n) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 160;
  const x = cv.getContext('2d'), R = rng(seed), cols = ['#ffffff', '#ffffff', '#fff3b0', '#b8f4ff', '#ffc8f4', '#d8c8ff'];
  for (let i = 0; i < n; i++) {
    const px = R() * 160, py = R() * 160, col = cols[Math.floor(R() * cols.length)], big = R() < 0.14;
    x.globalAlpha = 0.45 + R() * 0.55;
    if (big) { const s = 2.5 + R() * 3; x.fillStyle = col; x.beginPath(); x.moveTo(px, py - s); x.lineTo(px + s * 0.22, py - s * 0.22); x.lineTo(px + s, py); x.lineTo(px + s * 0.22, py + s * 0.22); x.lineTo(px, py + s); x.lineTo(px - s * 0.22, py + s * 0.22); x.lineTo(px - s, py); x.lineTo(px - s * 0.22, py - s * 0.22); x.closePath(); x.fill(); }
    else { x.fillStyle = col; x.fillRect(px, py, R() < 0.5 ? 1 : 1.6, R() < 0.5 ? 1 : 1.6); }
  }
  return cv.toDataURL('image/png');
}
try {
  document.documentElement.style.setProperty('--gl1', `url(${glitterURL(71, 120)})`);
  document.documentElement.style.setProperty('--gl2', `url(${glitterURL(913, 120)})`);
} catch (e) {}
/* where light catches the frame: lens-flare glints sit on these spots, in % of the card */
const GLINT_SPOTS = [[8, 5], [92, 7], [96, 46], [4, 64], [90, 95], [14, 95], [50, 2], [97, 78], [3, 26]];
function setCardArt(el, a) {
  if (!a) return;
  const img = el.querySelector('.mc-art img');
  if (img && a.bg) img.src = a.bg;
  const pop = el.querySelector('.mc-pop');
  if (!pop) return;
  if (!a.pop) { pop.hidden = true; return; }
  el.style.setProperty('--ax', a.ax.toFixed(1) + '%');
  el.style.setProperty('--ay', a.ay.toFixed(1) + '%');
  el.style.setProperty('--ps', (a.ps || 1.12).toFixed(3));
  pop.querySelector('img').src = a.pop;
  const sh = pop.querySelector('.mc-popshine');
  if (sh) { sh.style.webkitMaskImage = sh.style.maskImage = `url(${a.pop})`; }
  pop.hidden = false;
}
/* a card nobody has found yet stays face down: the Dragon Packs card back with a big question mark, framed in its rarity
   colour. No art is painted or requested for it, so its dragon cannot show through anywhere. */
function mysteryEl(id, o) {
  const c = CARD[id], el = document.createElement('div');
  el.className = `mc mystery r${c.r}${o.lite ? ' lite' : ' full'}`;
  el.style.setProperty('--w', (o.w || 160) + 'px'); el.style.setProperty('--rc', RAR[c.r].col);
  if (c.r === PRIME) el.style.setProperty('--pc', primeColor(c));
  el.innerHTML = `<div class="mc-tilt"><div class="mc-frame"></div><div class="mcm"><div class="mcb-sig" style="background-image:url(${iconURL('sigil', 0, 80)})"></div><b>DRAGON<br>PACKS</b><i>?</i></div><div class="mcm-shim"></div></div>`;
  el.dataset.mystery = id;
  return el;
}
function cardEl(src, o) {
  o = o || {};
  const inst = typeof src === 'string' ? { id: src, foil: !!o.foil, grade: o.grade || 0 } : src;
  if (o.missing && !S.seen[inst.id]) return mysteryEl(inst.id, o);
  const c = CARD[inst.id], r = c.r, missing = !!o.missing, lite = !!o.lite, shiny = !missing && (r >= 2 || inst.foil);
  const el = document.createElement('div');
  el.className = `mc r${r}${inst.foil ? ' foil' : ''}${lite ? ' lite' : ' full'}${missing ? ' gone' : ''}`;
  el.style.setProperty('--w', (o.w || 160) + 'px');
  el.style.setProperty('--rc', RAR[r].col);
  if (r === PRIME) el.style.setProperty('--pc', primeColor(c));
  let h = '';
  if (!missing && r >= 4) h += '<div class="mc-aura"></div><div class="mc-rays"></div>';
  h += `<div class="mc-tilt"><div class="mc-frame">${!missing && r >= 1 ? '<i class="mc-fs"></i>' : ''}</div><div class="mc-art"><img alt="" draggable="false"></div>`;
  if (!missing) {
    if (r === TOP) h += '<div class="mc-stars"></div><div class="mc-swirl"></div>';
    h += '<div class="mc-gloss"></div>';
    if (shiny) h += '<div class="mc-holo"></div><div class="mc-glitter"></div>';
    if (r >= 1) h += '<div class="mc-sheen"></div>';
    if (!lite) h += '<div class="mc-glare"></div><div class="mc-flare"></div>';
  }
  h += '<div class="mc-edge"></div>';
  if (!missing && (inst.stars || 1) > 1) h += starRow(inst.stars);
  h += `<div class="mc-pop" hidden><img alt="" draggable="false">${shiny ? '<i class="mc-popshine"></i>' : ''}</div>`;
  if (!missing && r >= 2) {
    const rs = isHi(r) ? 5 + (r - 7) * 0.25 : r, n = lite ? (r >= 5 ? 3 : 0) : Math.round(6 + (rs - 2) * 4);
    if (n) h += '<div class="mc-sparks">' + Array.from({ length: n }, (_, i) => `<i style="left:${(R1(i + c.seed % 97) * 92 + 4).toFixed(1)}%;top:${(R1(i * 3 + c.seed % 89) * 92 + 4).toFixed(1)}%;animation-delay:${(R1(i * 7) * 3).toFixed(2)}s"></i>`).join('') + '</div>';
    const ng = lite ? [0, 0, 0, 0, 1, 1, 2, 2, 1, 2, 2][r] : [0, 0, 2, 3, 4, 5, 6, 6, 5, 6, 6][r], off = c.seed % GLINT_SPOTS.length;
    if (ng) h += '<div class="mc-glints">' + Array.from({ length: ng }, (_, i) => { const sp = GLINT_SPOTS[(off + i * 4) % GLINT_SPOTS.length]; return `<b style="left:${sp[0]}%;top:${sp[1]}%;animation-delay:${(i * (3.4 / ng) + R1(c.seed + i) * 0.6).toFixed(2)}s"></b>`; }).join('') + '</div>';
  }
  h += '</div>';
  if (!missing && r >= 5) h += '<div class="mc-orbit">' + Array.from({ length: lite ? 4 : 10 }, (_, i) => `<i style="--a:${(i / (lite ? 4 : 10) * 360).toFixed(0)}deg"></i>`).join('') + '</div>';
  if (!missing && r === TOP) h += '<div class="mc-wave"></div><div class="mc-wave w2"></div>';
  if (inst.grade && !missing) h = `<div class="slab-tag">GRADE ${inst.grade}<span>${gradeWord(inst.grade)}</span></div>` + h;
  el.innerHTML = h;
  if (inst.grade && !missing) el.classList.add('slab');
  if (!missing && (inst.stars || 1) > 1) el.classList.add('st' + inst.stars);
  const a = artNow(inst.id);
  if (a) setCardArt(el, a);
  else if (lite && VIS_IO) el.dataset.lazy = '1';
  else { artURL(inst.id).then(v => setCardArt(el, v)); if (!lite) prioritiseArt([inst.id]); }
  el.dataset.id = inst.id;
  if (lite && VIS_IO) VIS_IO.observe(el); else el.classList.add('vis');
  if (!lite && !missing) enableTilt(el, r);
  else if (lite && !missing) enableHover(el);
  return el;
}
function gradeWord(g) { return g >= 10 ? 'GEM MINT' : g >= 9 ? 'MINT' : g >= 8 ? 'NEAR MINT' : g >= 6 ? 'EXCELLENT' : g >= 4 ? 'GOOD' : 'WORN'; }
/* turning a card: drag it side to side (mouse or finger) up to 35 degrees, or tilt the device; hovering tilts it gently.
   The angle drives the foil: the rainbow sweeps, the glitter shifts, the glare follows and light flares off it at set angles. */
const TILT_MAX = 35;
function tiltVars(el, cx, cy) {
  const a = Math.abs(cx) * TILT_MAX, shine = Math.max(0, 1 - Math.abs(a - 19) / 7) + Math.max(0, 1 - Math.abs(a - 32) / 4) * 0.8;
  el.style.setProperty('--px', (50 + cx * 70).toFixed(1) + '%'); el.style.setProperty('--py', (50 + cy * 60).toFixed(1) + '%');
  el.style.setProperty('--tx', cx.toFixed(3)); el.style.setProperty('--ty', cy.toFixed(3));
  el.style.setProperty('--atx', Math.min(1, Math.abs(cx) * 1.3).toFixed(3)); el.style.setProperty('--shine', Math.min(1, shine).toFixed(3));
}
function enableTilt(el, r) {
  const tilt = el.querySelector('.mc-tilt');
  let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0, auto = true, drag = null, idle = 0;
  el.style.touchAction = 'none';
  const apply = () => {
    raf = 0;
    cx += (tx - cx) * 0.24; cy += (ty - cy) * 0.24;
    tilt.style.transform = `rotateY(${(cx * TILT_MAX).toFixed(2)}deg) rotateX(${(-cy * 14).toFixed(2)}deg)`;
    tiltVars(el, cx, cy);
    if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) raf = requestAnimationFrame(apply);
  };
  const set = (x, y) => { tx = clamp(x, -1, 1); ty = clamp(y, -1, 1); if (!raf) raf = requestAnimationFrame(apply); };
  el.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, tx, ty, moved: false }; auto = false; el._dragged = false;
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
    askMotion();
  });
  el.addEventListener('pointermove', e => {
    const b = el.getBoundingClientRect();
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 7) drag.moved = true;
      set(drag.tx + dx / (b.width * 0.8), drag.ty + dy / (b.height * 1.1));
    } else if (e.pointerType === 'mouse') { auto = false; set(((e.clientX - b.left) / b.width * 2 - 1) * 0.55, ((e.clientY - b.top) / b.height * 2 - 1) * 0.55); }
  });
  const end = () => { if (!drag) return; el._dragged = drag.moved; drag = null; clearTimeout(idle); idle = setTimeout(() => { auto = true; }, 2500); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('pointerleave', e => { if (!drag && e.pointerType === 'mouse') { auto = true; set(0, 0); } });
  el._tilt = set;
  el._auto = () => auto;
}
/* device tilt drives every full card on screen (gyro phones and tablets) */
let MOTION_ASKED = false;
function askMotion() {
  if (MOTION_ASKED) return; MOTION_ASKED = true;
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) {}
}
window.addEventListener('deviceorientation', e => {
  if (e.gamma == null) return;
  const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
  let h = e.gamma, v = e.beta - 40;
  if (ang === 90) { h = e.beta; v = -e.gamma - 40; } else if (ang === -90 || ang === 270) { h = -e.beta; v = e.gamma - 40; }
  for (const el of document.querySelectorAll('.mc.full')) if (el._tilt && el._auto && el._auto()) el._tilt(clamp(h / 30, -1, 1), clamp(v / 35, -1, 1));
});
/* grid cards: a light hover tilt and shimmer on desktop, only while hovered */
function enableHover(el) {
  if (IS_TOUCH) return;
  const tilt = el.querySelector('.mc-tilt');
  let raf = 0, nx = 0, ny = 0;
  const apply = () => { raf = 0; tilt.style.transform = `rotateY(${(nx * 18).toFixed(1)}deg) rotateX(${(-ny * 10).toFixed(1)}deg)`; tiltVars(el, nx * 0.8, ny * 0.8); };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') el.classList.add('hov'); });
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = el.getBoundingClientRect(); nx = (e.clientX - b.left) / b.width * 2 - 1; ny = (e.clientY - b.top) / b.height * 2 - 1; if (!raf) raf = requestAnimationFrame(apply); });
  el.addEventListener('pointerleave', () => { el.classList.remove('hov'); tilt.style.transform = ''; tiltVars(el, 0, 0); });
}

/* ---------- canvas effects around full cards: particles, lightning, flame wisps, cosmic dust, shockwaves ---------- */
const FXC = { list: [], raf: 0, last: 0 };
function attachFx(el, r) {
  if (r < 3) return null;
  const cv = document.createElement('canvas');
  cv.className = 'mc-fx';
  el.appendChild(cv);
  const f = { el, cv, x: cv.getContext('2d'), r, p: [], bolts: [], waves: [], t: 0, w: 0, h: 0, nb: 0.6, nw: 1.2, pc: (el.style.getPropertyValue('--pc') || '').trim() || PRIME_COL };
  FXC.list.push(f);
  if (!FXC.raf) FXC.raf = requestAnimationFrame(fxLoop);
  return f;
}
function fxManual(dt) { FXC.list = FXC.list.filter(f => f.el.isConnected); for (const f of FXC.list) drawFx(f, dt); }
function fxLoop(now) {
  FXC.raf = 0;
  if (SC.manual) { FXC.last = now; if (FXC.list.length) FXC.raf = requestAnimationFrame(fxLoop); return; }
  const dt = Math.min(0.05, (now - (FXC.last || now)) / 1000);
  FXC.last = now;
  FXC.list = FXC.list.filter(f => f.el.isConnected);
  if (!FXC.list.length) return;
  for (const f of FXC.list) drawFx(f, dt);
  FXC.raf = requestAnimationFrame(fxLoop);
}
function drawFx(f, dt) {
  const { cv, x, r } = f;
  const b = f.el.getBoundingClientRect();
  if (b.width < 2 || b.bottom < 0 || b.top > innerHeight) return;
  const k = Math.min(r === TOP ? 1 : 1.25, devicePixelRatio || 1) * (r === TOP ? 0.85 : 1);
  const W = Math.round(cv.clientWidth * k), H = Math.round(cv.clientHeight * k);
  if (W !== cv.width || H !== cv.height) { cv.width = W; cv.height = H; }
  f.t += dt;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.clearRect(0, 0, W, H);
  x.setTransform(k, 0, 0, k, 0, 0);
  const cw = cv.clientWidth, ch = cv.clientHeight, cx = cw / 2, cy = ch / 2, hw = b.width / 2, hh = b.height / 2, s = b.width / 300;
  const hueBase = r === TOP ? (f.t * 60) % 360 : 0, q = h => Math.round(h / 12) * 12 % 360;
  const col = i => r === 3 ? (i % 2 ? '#e8c8ff' : '#ffffff') : r === 4 ? (i % 3 ? '#ffd86a' : '#fff6d0') : r === 5 ? `hsl(${q(i * 47 + f.t * 90)},95%,72%)` : r === PRIME ? [PRIME_COL, '#fff4c8', f.pc][i % 3] : `hsl(${q(hueBase + i * 37)},100%,78%)`;
  const rate = [0, 0, 0, 8, 26, 44, 70, 56, 48, 52, 56][r] * (f.boost || 1);
  f.acc = (f.acc || 0) + dt * rate;
  while (f.acc > 1) {
    f.acc--;
    const side = Math.floor(Math.random() * 4), u = Math.random();
    const px = side < 2 ? cx - hw + u * hw * 2 : side === 2 ? cx - hw : cx + hw, py = side === 0 ? cy - hh : side === 1 ? cy + hh : cy - hh + u * hh * 2;
    const a = Math.atan2(py - cy, px - cx) + (Math.random() - 0.5) * 0.8, sp = (30 + Math.random() * 80) * s * (r >= 5 ? 1.4 : 1);
    f.p.push({ x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (r === 5 ? 30 * s : 0), life: 0, max: 0.8 + Math.random() * 1.2, sz: (1.5 + Math.random() * 2.5) * s, i: Math.floor(Math.random() * 99), kind: r >= 5 && Math.random() < 0.3 ? 'flame' : 'dot' });
  }
  if (r >= 5) {
    const no = r === TOP ? 3 : 1;
    for (let o = 0; o < no; o++) for (let i = 0; i < 22; i++) { const a = f.t * (0.6 + o * 0.25) * (o % 2 ? -1 : 1) + i / 22 * Math.PI * 2, rx = hw * (1.25 + o * 0.12), ry = hh * (0.32 + o * 0.08); const px = cx + Math.cos(a) * rx, py = cy + Math.sin(a) * ry * (o === 1 ? -1 : 1) + (o === 2 ? Math.sin(a * 2) * hh * 0.3 : 0); const front = Math.sin(a) > 0; x.globalAlpha = front ? 0.95 : 0.35; dot(x, px, py, (front ? 2.4 : 1.4) * s, col(i + o * 9)); }
    x.globalAlpha = 1;
  }
  x.globalCompositeOperation = 'lighter';
  for (let i = f.p.length - 1; i >= 0; i--) {
    const q = f.p[i];
    q.life += dt;
    if (q.life > q.max) { f.p.splice(i, 1); continue; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.vy += (q.kind === 'flame' ? -40 : 10) * s * dt; q.vx *= 0.99;
    const a = 1 - q.life / q.max;
    x.globalAlpha = a;
    if (q.kind === 'flame') { x.fillStyle = col(q.i); x.beginPath(); x.ellipse(q.x, q.y, q.sz * 1.2, q.sz * 3 * a + q.sz, 0, 0, Math.PI * 2); x.fill(); }
    else dot(x, q.x, q.y, q.sz * (0.6 + a * 0.6), col(q.i));
  }
  x.globalAlpha = 1;
  if (r >= 5) {
    f.nb -= dt;
    if (f.nb <= 0) { f.nb = (r === TOP ? 0.35 : 0.7) + Math.random() * 0.8; f.bolts.push(makeBolt(cx, cy, hw, hh, s)); }
    for (let i = f.bolts.length - 1; i >= 0; i--) { const bo = f.bolts[i]; bo.life += dt; if (bo.life > 0.22) { f.bolts.splice(i, 1); continue; } const ba = 1 - bo.life / 0.22; x.strokeStyle = r === TOP ? `hsl(${(hueBase + 180) % 360},100%,80%)` : (bo.c || '#ffb8f8'); x.lineJoin = 'round'; x.beginPath(); bo.pts.forEach((p, j) => j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.globalAlpha = ba * 0.25; x.lineWidth = 9 * s; x.stroke(); x.globalAlpha = ba; x.lineWidth = 2.4 * s; x.stroke(); x.lineWidth = 0.9 * s; x.strokeStyle = '#ffffff'; x.stroke(); }
    x.globalAlpha = 1;
  }
  if (r === TOP) {
    f.nw -= dt;
    if (f.nw <= 0) { f.nw = 1.6; f.waves.push({ t: 0 }); }
    for (let i = f.waves.length - 1; i >= 0; i--) { const wv = f.waves[i]; wv.t += dt; const k2 = wv.t / 1.4; if (k2 >= 1) { f.waves.splice(i, 1); continue; } x.globalAlpha = (1 - k2) * 0.8; x.strokeStyle = `hsl(${(hueBase + k2 * 120) % 360},100%,75%)`; x.lineWidth = (6 - k2 * 5) * s; x.beginPath(); x.ellipse(cx, cy, hw * (1 + k2 * 0.9), hh * (1 + k2 * 0.6), 0, 0, Math.PI * 2); x.stroke(); }
    x.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { const a = f.t * 1.4 + i * 2.1; x.strokeStyle = `hsla(${(hueBase + i * 120) % 360},100%,75%,0.5)`; x.lineWidth = 3 * s; x.beginPath(); for (let k3 = 0; k3 < 40; k3++) { const rr = hw * 0.2 + k3 * hw * 0.03, aa = a + k3 * 0.16; x.lineTo(cx + Math.cos(aa) * rr * 1.6, cy + Math.sin(aa) * rr * 1.2); } x.stroke(); }
  }
  x.globalCompositeOperation = 'source-over';
}
const DOTS = new Map();
function dotSprite(col) {
  let s = DOTS.get(col);
  if (s) return s;
  s = document.createElement('canvas'); s.width = s.height = 32;
  const x = s.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  if (DOTS.size > 300) DOTS.clear();
  DOTS.set(col, s);
  return s;
}
function dot(x, px, py, r, col) { const d = r * 2.2; x.drawImage(dotSprite(col), px - d, py - d, d * 2, d * 2); }
function makeBolt(cx, cy, hw, hh, s) {
  const side = Math.random() < 0.5 ? -1 : 1, sy = cy + (Math.random() - 0.5) * hh * 1.6;
  let px = cx + side * hw * 0.98, py = sy;
  const pts = [[px, py]], n = 6 + Math.floor(Math.random() * 4);
  for (let i = 0; i < n; i++) { px += side * (8 + Math.random() * 14) * s; py += (Math.random() - 0.5) * 26 * s; pts.push([px, py]); }
  return { pts, life: 0, c: Math.random() < 0.5 ? '#ffb8f8' : '#9ff7ff' };
}

/* ---------- the card back (pack reveals) ---------- */
function cardBackEl(w, hint) {
  const el = document.createElement('div');
  el.className = 'mc-back' + (hint ? ' hint' : '');
  el.style.setProperty('--w', w + 'px');
  if (hint != null) el.style.setProperty('--rc', RAR[hint].col);
  el.innerHTML = `<div class="mcb-in"><div class="mcb-sig" style="background-image:url(${iconURL('sigil', 0, 80)})"></div><b>${logoHTML(true)}</b></div>`;
  return el;
}

/* ---------- icons ---------- */
const ICONS = {};
/* the dragon R of the Dragon Packs logo: the letter is the dragon. Its stem is the body, standing on a clawed foot; the
   bowl is the neck, coiling up and over into a horned head that looks right; the leg is the tail, ending in a spade; and a
   wing grows from the stem. Units: the cap height is 100 and the letter is 84 wide, like the font's own R. Thick lines are
   strokes; the head, horns, wing, spade and claws are shapes. Everything is drawn twice, a dark outline pass and a gold pass,
   so the parts merge into one letter. */
const DR = {
  strokes: [['M16 10 L16 97', 25], ['M16 9 C34 -6 74 -6 79 20 C84 44 58 56 24 53', 23], ['M38 55 C54 66 66 84 78 96', 21]],
  under: ['M8 32 C-1 18 -8 2 -16 -22 C-17 -11 -23 -5 -31 -3 C-25 2 -25 8 -29 13 C-20 13 -14 18 -12 25 C-6 22 0 25 8 32 Z', 'M72 90 C82 95 92 94 100 87 L110 101 L94 112 C91 104 84 100 72 98 Z', 'M6 98 L-9 103 L5 92 Z', 'M6 90 L-11 92 L6 85 Z', 'M28 99 L40 104 L26 93 Z'],
  over: ['M52 -2 C58 -15 74 -20 88 -15 L104 -10 C103 -4 98 -1 92 0 L101 6 C93 11 83 10 74 7 C68 10 60 10 54 8 Z', 'M60 -12 C56 -24 50 -32 40 -40 C54 -36 64 -28 69 -15 Z', 'M70 -15 C70 -26 67 -33 62 -40 C73 -34 78 -26 78 -16 Z'],
  bones: 'M8 30 L-16 -20 M2 24 L-29 -2 M-2 18 L-28 12',
  eye: [86, -7, 3.6], glint: 'M40 -50 L43 -42 L51 -40 L43 -38 L40 -30 L37 -38 L29 -40 L37 -42 Z'
};
const DR_SCALES = [22, 34, 46, 58, 70, 82].map(y => `M23.1 ${y + 3.6} A8 8 0 0 1 8.9 ${y + 3.6}`).join(' ');
const DR_GOLD = [[0, '#fff8d0'], [0.35, '#ffe070'], [0.62, '#ffb820'], [0.85, '#e07a08'], [1, '#ffd860']];
function drSVG(o) {
  const ink = '#3a1802';
  const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shape = (d, c, w) => `<path d="${d}" fill="${c}"${w ? ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round"` : ''}/>`;
  const outline = DR.strokes.map(([d, w]) => line(d, w + 2 * o, ink)).join('') + DR.under.concat(DR.over).map(d => shape(d, ink, 2 * o)).join('');
  const gold = DR.under.map(d => shape(d, 'url(#drg)')).join('') + DR.strokes.map(([d, w]) => line(d, w, 'url(#drg)')).join('') + DR.over.map(d => shape(d, 'url(#drg)')).join('');
  const detail = line(DR.bones, 2.2, 'rgba(90,40,4,.55)') + line(DR_SCALES, 2, 'rgba(90,40,4,.35)') + `<circle cx="${DR.eye[0]}" cy="${DR.eye[1]}" r="${DR.eye[2]}" fill="#ff6a10"/><circle cx="${DR.eye[0] + 1}" cy="${DR.eye[1] - 1.2}" r="1.1" fill="#fff4c0"/>` + shape(DR.glint, '#ffffff');
  return `<svg viewBox="-36 -46 166 164" aria-hidden="true">${outline}${gold}${detail}</svg>`;
}
/* the gold gradient lives once in an always-rendered SVG, so logos inside hidden parts of the page never lose it */
function drDefs() { if (document.getElementById('drg')) return; const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; s.innerHTML = `<defs><linearGradient id="drg" gradientUnits="userSpaceOnUse" x1="0" y1="-24" x2="0" y2="104">${DR_GOLD.map(([k, c]) => `<stop offset="${k}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`; document.body.prepend(s); }
let DR_SVG = null;
/* in HTML the letter keeps an invisible R for spacing and reading, and the drawn dragon sits over it */
function logoR() { return `<span class="dr"><span class="drt">R</span>${DR_SVG || (DR_SVG = drSVG(3))}</span>`; }
function logoHTML(br) { return `D${logoR()}AGON${br ? '<br>' : ' '}PACKS`; }
/* on canvas: one pass at a time, so a whole line of text can be outlined first and filled after */
function dragonRCanvas(x, rx, base, rw, capH, pass, o) {
  const s = capH / 100;
  x.save(); x.translate(rx + (rw - 84 * s) / 2, base - capH); x.scale(s, s);
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (pass === 'outline') {
    x.strokeStyle = x.fillStyle = 'rgba(12,6,20,0.92)';
    for (const [d, w] of DR.strokes) { x.lineWidth = w + 2 * o; x.stroke(new Path2D(d)); }
    for (const d of DR.under.concat(DR.over)) { const p = new Path2D(d); x.lineWidth = 2 * o; x.stroke(p); x.fill(p); }
  } else {
    const g = x.createLinearGradient(0, -24, 0, 104); DR_GOLD.forEach(([k, c]) => g.addColorStop(k, c));
    x.strokeStyle = x.fillStyle = g;
    for (const d of DR.under) x.fill(new Path2D(d));
    for (const [d, w] of DR.strokes) { x.lineWidth = w; x.stroke(new Path2D(d)); }
    for (const d of DR.over) x.fill(new Path2D(d));
    x.strokeStyle = 'rgba(90,40,4,.55)'; x.lineWidth = 2.2; x.stroke(new Path2D(DR.bones));
    x.strokeStyle = 'rgba(90,40,4,.35)'; x.lineWidth = 2; x.stroke(new Path2D(DR_SCALES));
    x.shadowColor = '#ff4a00'; x.shadowBlur = 6 * s; x.fillStyle = '#ff6a10'; x.beginPath(); x.arc(DR.eye[0], DR.eye[1], DR.eye[2], 0, 7); x.fill(); x.shadowBlur = 0;
    x.fillStyle = '#fff4c0'; x.beginPath(); x.arc(DR.eye[0] + 1, DR.eye[1] - 1.2, 1.1, 0, 7); x.fill();
    if (pass === 'glint') { x.fillStyle = '#ffffff'; x.fill(new Path2D(DR.glint)); }
  }
  x.restore();
}
/* draws a centred line of logo text with its R as the dragon: outline, then fill, so the letters and the dragon merge.
   fill(text, x) paints a run of ordinary text (textAlign left); returns false for text without the dragon R */
function logoLine(x, text, cx, y, outlineW, strokeRun, fillRun, glint) {
  const i = text.indexOf('R');
  if (!/^DRAGON/.test(text) || i < 0) return false;
  const a = text.slice(0, i), b = text.slice(i + 1), wA = x.measureText(a).width, wR = x.measureText('R').width, w = x.measureText(text).width, m = x.measureText('R');
  const capH = m.actualBoundingBoxAscent || parseFloat(x.font.split('px')[0].split(' ').pop()) * 0.703, x0 = cx - w / 2, rx = x0 + wA, o = (outlineW / 2) / (capH / 100);
  x.save(); x.textAlign = 'left';
  strokeRun(a, x0); strokeRun(b, rx + wR); dragonRCanvas(x, rx, y, wR, capH, 'outline', o);
  fillRun(a, x0); fillRun(b, rx + wR); dragonRCanvas(x, rx, y, wR, capH, glint ? 'glint' : 'fill', o);
  x.restore();
  return true;
}
/* the Dragon Packs sigil: a gold dragon coiled in a ring around its hoard of coins, on a dark medallion */
function drawSigil(x, cx, cy, s) {
  x.save(); x.translate(cx, cy); x.scale(s, s);
  const gold = x.createLinearGradient(-60, -80, 60, 80); gold.addColorStop(0, '#fff6cc'); gold.addColorStop(0.45, '#f0c050'); gold.addColorStop(0.75, '#b07818'); gold.addColorStop(1, '#fff0b0');
  x.fillStyle = gold; x.strokeStyle = '#3a2408'; x.lineWidth = 3;
  x.beginPath(); x.arc(0, 0, 72, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#1a0e2a'; x.beginPath(); x.arc(0, 0, 60, 0, Math.PI * 2); x.fill();
  /* the hoard: stacked coins in the middle */
  for (const [px, py, r] of [[-14, 22, 13], [12, 24, 12], [0, 10, 14], [-6, -6, 11], [14, 4, 10]]) { x.beginPath(); x.ellipse(px, py, r, r * 0.55, 0, 0, Math.PI * 2); x.fillStyle = gold; x.fill(); x.strokeStyle = '#6a4208'; x.lineWidth = 2; x.stroke(); }
  /* the dragon: a thick ring body that tapers to a tail tip, with a horned head biting near its tail */
  x.lineCap = 'round';
  for (let i = 0; i < 28; i++) { const a0 = -Math.PI * 0.35 + i / 28 * Math.PI * 1.75, a1 = a0 + Math.PI * 1.75 / 28, w = 5 + 9 * Math.sin(Math.min(1, (i + 1) / 28) * Math.PI * 0.9); x.strokeStyle = gold; x.lineWidth = w; x.beginPath(); x.arc(0, 0, 44, a0, a1 + 0.02); x.stroke(); }
  x.strokeStyle = 'rgba(58,36,8,0.55)'; x.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const a = -Math.PI * 0.2 + i / 12 * Math.PI * 1.5; x.beginPath(); x.arc(Math.cos(a) * 44, Math.sin(a) * 44, 5, a + 0.6, a + 2.5); x.stroke(); }
  x.save(); x.rotate(-Math.PI * 0.38); x.translate(44, 0);
  x.fillStyle = gold; x.strokeStyle = '#3a2408'; x.lineWidth = 2.5;
  x.beginPath(); x.moveTo(-10, -12); x.quadraticCurveTo(14, -16, 26, -4); x.lineTo(30, 2); x.quadraticCurveTo(14, 4, 12, 12); x.quadraticCurveTo(0, 16, -10, 12); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(-2, -12); x.quadraticCurveTo(-8, -30, -20, -34); x.quadraticCurveTo(-10, -24, -10, -12); x.fill(); x.stroke();
  x.fillStyle = '#ff6a2a'; x.beginPath(); x.ellipse(8, -6, 3, 1.6, -0.2, 0, Math.PI * 2); x.fill();
  x.restore();
  x.restore();
}
/* clan emblems: an element glyph on the clan's colour, readable down to 18 px */
function clanGlyph(x, id) {
  x.lineCap = 'round'; x.lineJoin = 'round';
  const P = (pts) => { x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.closePath(); };
  if (id === 'ember') { x.beginPath(); x.moveTo(50, 18); x.bezierCurveTo(70, 40, 76, 56, 70, 70); x.bezierCurveTo(64, 84, 36, 84, 30, 70); x.bezierCurveTo(26, 58, 34, 48, 40, 40); x.bezierCurveTo(42, 52, 46, 56, 50, 56); x.bezierCurveTo(48, 44, 46, 30, 50, 18); x.fill(); }
  else if (id === 'frost') { x.lineWidth = 6; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; x.beginPath(); x.moveTo(50, 50); x.lineTo(50 + Math.cos(a) * 30, 50 + Math.sin(a) * 30); x.moveTo(50 + Math.cos(a) * 18, 50 + Math.sin(a) * 18); x.lineTo(50 + Math.cos(a + 0.5) * 26, 50 + Math.sin(a + 0.5) * 26); x.moveTo(50 + Math.cos(a) * 18, 50 + Math.sin(a) * 18); x.lineTo(50 + Math.cos(a - 0.5) * 26, 50 + Math.sin(a - 0.5) * 26); x.stroke(); } }
  else if (id === 'storm') P([56, 14, 30, 54, 48, 54, 40, 86, 70, 42, 52, 42]), x.fill();
  else if (id === 'thorn' || id === 'vine') { x.beginPath(); x.moveTo(26, 76); x.bezierCurveTo(24, 40, 52, 22, 78, 22); x.bezierCurveTo(78, 52, 58, 78, 26, 76); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(28, 74); x.quadraticCurveTo(48, 50, 72, 28); x.stroke(); if (id === 'vine') { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.arc(70, 70, 12, 0.5, 5.2); x.stroke(); } }
  else if (id === 'tide') { x.lineWidth = 8; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 20; i++) { const px = 18 + i * 3.2, py = 44 + k * 20 + Math.sin(i * 0.6) * 7; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } }
  else if (id === 'dusk') { x.beginPath(); x.moveTo(16, 50); x.quadraticCurveTo(50, 20, 84, 50); x.quadraticCurveTo(50, 80, 16, 50); x.fill(); x.fillStyle = 'rgba(20,0,40,0.85)'; x.beginPath(); x.ellipse(50, 50, 6, 14, 0, 0, 7); x.fill(); }
  else if (id === 'prism') { P([50, 16, 76, 40, 50, 84, 24, 40]); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 40); x.lineTo(76, 40); x.moveTo(50, 16); x.lineTo(40, 40); x.lineTo(50, 84); x.lineTo(60, 40); x.closePath(); x.stroke(); }
  else if (id === 'sky') { x.beginPath(); x.moveTo(20, 80); x.bezierCurveTo(30, 40, 60, 20, 82, 18); x.bezierCurveTo(78, 46, 56, 70, 20, 80); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.lineWidth = 3; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(30 + i * 12, 70 - i * 12); x.lineTo(40 + i * 12, 72 - i * 10); x.stroke(); } }
  else if (id === 'dune') { x.beginPath(); x.arc(50, 44, 14, 0, 7); x.fill(); for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(14, 72 + k * 10); x.quadraticCurveTo(40, 58 + k * 10, 60, 70 + k * 10); x.quadraticCurveTo(74, 76 + k * 10, 86, 66 + k * 10); x.lineTo(86, 74 + k * 10); x.quadraticCurveTo(60, 84 + k * 10, 14, 80 + k * 10); x.fill(); } }
  else if (id === 'bog') { x.beginPath(); x.moveTo(50, 16); x.bezierCurveTo(64, 40, 74, 52, 74, 62); x.arc(50, 62, 24, 0, Math.PI); x.bezierCurveTo(26, 52, 36, 40, 50, 16); x.fill(); x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(44, 64, 6, 0, 7); x.arc(58, 70, 4, 0, 7); x.fill(); }
  else if (id === 'moon') { x.beginPath(); x.arc(50, 50, 30, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(62, 42, 26, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }
  else if (id === 'dawn') { x.beginPath(); x.arc(50, 50, 16, 0, 7); x.fill(); x.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; x.beginPath(); x.moveTo(50 + Math.cos(a) * 24, 50 + Math.sin(a) * 24); x.lineTo(50 + Math.cos(a) * 34, 50 + Math.sin(a) * 34); x.stroke(); } }
  else if (id === 'hoard') { P([20, 70, 24, 34, 38, 52, 50, 26, 62, 52, 76, 34, 80, 70]); x.fill(); x.fillRect(20, 72, 60, 8); }
  else if (id === 'grave') { x.beginPath(); x.arc(50, 44, 24, Math.PI, 0); x.lineTo(74, 62); x.lineTo(64, 66); x.lineTo(64, 78); x.lineTo(36, 78); x.lineTo(36, 66); x.lineTo(26, 62); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,0.7)'; x.beginPath(); x.arc(40, 50, 7, 0, 7); x.arc(60, 50, 7, 0, 7); x.fill(); }
  else if (id === 'iron') { x.fillRect(22, 30, 46, 16); P([68, 30, 84, 38, 68, 46]); x.fill(); x.fillRect(42, 46, 12, 18); x.fillRect(30, 64, 36, 10); }
  else if (id === 'quake') { P([16, 74, 36, 30, 50, 52, 62, 24, 84, 74]); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 4; x.beginPath(); x.moveTo(50, 52); x.lineTo(44, 62); x.lineTo(54, 66); x.lineTo(48, 76); x.stroke(); }
  else if (id === 'mist') { x.lineWidth = 7; for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(20 + k * 6, 34 + k * 16); x.bezierCurveTo(36, 26 + k * 16, 52, 42 + k * 16, 80 - k * 4, 32 + k * 16); x.stroke(); } }
  else if (id === 'star') { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 13 : 32; x.lineTo(50 + Math.cos(a) * r, 52 + Math.sin(a) * r); } x.closePath(); x.fill(); }
  else if (id === 'abyss') { x.beginPath(); x.arc(50, 40, 22, Math.PI, 0); x.lineTo(72, 44); x.lineTo(28, 44); x.closePath(); x.fill(); x.lineWidth = 5; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(32 + i * 12, 44); x.quadraticCurveTo(28 + i * 12, 64, 36 + i * 12, 82); x.stroke(); } }
  else if (id === 'ash') { x.beginPath(); x.arc(50, 56, 20, 0, 7); x.fill(); x.beginPath(); x.arc(38, 40, 13, 0, 7); x.arc(62, 38, 15, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(34 + i * 8, 62 + (i % 2) * 6, 2.4, 0, 7); x.fill(); } }
  else if (id === 'reef') { x.lineWidth = 7; x.beginPath(); x.moveTo(50, 84); x.lineTo(50, 44); x.moveTo(50, 62); x.quadraticCurveTo(30, 56, 28, 34); x.moveTo(50, 54); x.quadraticCurveTo(70, 48, 72, 26); x.moveTo(50, 44); x.lineTo(46, 20); x.stroke(); }
  else if (id === 'aurora') { x.lineWidth = 6; for (let k = 0; k < 3; k++) { x.beginPath(); for (let i = 0; i <= 16; i++) { const px = 18 + i * 4, py = 30 + k * 14 + Math.sin(i * 0.5 + k) * 8; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } x.fillRect(18, 76, 64, 6); }
  else if (id === 'brass') { x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 26 : 33; x.lineTo(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); } x.closePath(); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(50, 50, 11, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }
  else if (id === 'crimson') { x.beginPath(); x.arc(50, 50, 30, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.arc(42, 42, 6, 0, 7); x.arc(60, 56, 4, 0, 7); x.arc(56, 36, 3, 0, 7); x.fill(); x.beginPath(); x.moveTo(50, 80); x.quadraticCurveTo(46, 90, 50, 94); x.quadraticCurveTo(54, 90, 50, 80); x.fill(); }
  else if (id === 'bloom') { for (let i = 0; i < 5; i++) { const an = i / 5 * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.ellipse(50 + Math.cos(an) * 17, 50 + Math.sin(an) * 17, 14, 9, an, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(50, 50, 7, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; }
  else if (id === 'obsid') { P([50, 12, 70, 42, 62, 88, 38, 88, 30, 42]); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(50, 12); x.lineTo(48, 88); x.moveTo(30, 42); x.lineTo(70, 42); x.stroke(); }
  else if (id === 'hive') { for (const [cx, cy] of [[50, 30], [34, 48], [66, 48], [50, 66], [34, 84], [66, 84]].slice(0, 5)) { x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10); } x.closePath(); x.fill(); } }
  else if (id === 'spore') { x.beginPath(); x.ellipse(50, 42, 30, 18, 0, Math.PI, 0); x.closePath(); x.fill(); x.fillRect(44, 42, 12, 36); x.fillStyle = 'rgba(0,0,0,0.3)'; for (const [px, py] of [[38, 32], [56, 28], [64, 38]]) { x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); } }
  else if (id === 'rune') { x.lineWidth = 7; x.beginPath(); x.moveTo(36, 82); x.lineTo(36, 18); x.lineTo(64, 34); x.lineTo(36, 50); x.lineTo(66, 82); x.stroke(); }
  else if (id === 'echo') { x.lineWidth = 6; for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(30, 50, 12 + k * 14, -0.7, 0.7); x.stroke(); } x.beginPath(); x.arc(30, 50, 6, 0, 7); x.fill(); }
  else if (id === 'rift') { x.beginPath(); x.moveTo(56, 12); x.lineTo(44, 40); x.lineTo(58, 52); x.lineTo(42, 88); x.lineTo(50, 56); x.lineTo(38, 46); x.closePath(); x.fill(); }
  else if (id === 'salt') { x.lineWidth = 5; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; x.beginPath(); x.moveTo(50 - Math.cos(a) * 32, 50 - Math.sin(a) * 32); x.lineTo(50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32); x.stroke(); } x.fillRect(42, 42, 16, 16); }
  else if (id === 'ink') { x.beginPath(); x.moveTo(50, 14); x.bezierCurveTo(66, 40, 74, 56, 66, 72); x.bezierCurveTo(58, 88, 42, 88, 34, 72); x.bezierCurveTo(26, 56, 34, 40, 50, 14); x.fill(); x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(44, 66, 6, 0, 7); x.fill(); }
  else if (id === 'peak') { P([10, 82, 40, 26, 54, 50, 66, 34, 90, 82]); x.fill(); x.fillStyle = 'rgba(0,0,0,0.25)'; P([40, 26, 32, 42, 40, 38, 46, 46]); x.fill(); }
  else if (id === 'savanna') { x.beginPath(); x.arc(50, 50, 16, 0, 7); x.fill(); x.lineWidth = 5; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(50 + Math.cos(a) * 20, 50 + Math.sin(a) * 20); x.quadraticCurveTo(50 + Math.cos(a + 0.3) * 30, 50 + Math.sin(a + 0.3) * 30, 50 + Math.cos(a + 0.1) * 36, 50 + Math.sin(a + 0.1) * 36); x.stroke(); } }
  else if (id === 'lantern') { x.fillRect(46, 12, 8, 8); x.beginPath(); x.ellipse(50, 50, 22, 30, 0, 0, 7); x.fill(); x.fillRect(40, 78, 20, 6); x.fillStyle = 'rgba(0,0,0,0.3)'; for (const dx of [-8, 0, 8]) x.fillRect(49 + dx, 24, 2, 52); }
  else if (id === 'bamboo') { for (const [bx, h] of [[34, 70], [52, 80], [68, 62]]) { x.fillRect(bx - 5, 92 - h, 10, h); x.fillStyle = 'rgba(0,0,0,0.3)'; for (let y = 92 - h + 14; y < 90; y += 16) x.fillRect(bx - 6, y, 12, 3); x.fillStyle = x.strokeStyle; } }
  else if (id === 'halo') { x.lineWidth = 7; x.beginPath(); x.ellipse(50, 30, 26, 9, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(50, 44); x.lineTo(60, 66); x.lineTo(50, 88); x.lineTo(40, 66); x.closePath(); x.fill(); }
  else if (id === 'lode') { x.lineWidth = 14; x.beginPath(); x.arc(50, 46, 22, Math.PI, 0); x.stroke(); x.fillRect(21, 46, 14, 34); x.fillRect(65, 46, 14, 34); x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(21, 70, 14, 10); x.fillRect(65, 70, 14, 10); }
  else { x.beginPath(); x.arc(50, 50, 22, 0, 7); x.fill(); }
}
function catIconCanvas(cat, size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const x = cv.getContext('2d'), C = CAT[cat], k = size / 100;
  x.scale(k, k);
  const g = x.createRadialGradient(38, 32, 4, 50, 50, 54); g.addColorStop(0, lt(C.col, 0.35)); g.addColorStop(0.6, C.col); g.addColorStop(1, dk(C.col, 0.55));
  x.fillStyle = g; x.beginPath(); x.arc(50, 50, 48, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 4; x.stroke();
  x.save(); x.fillStyle = '#ffffff'; x.strokeStyle = '#ffffff'; x.shadowColor = 'rgba(0,0,0,0.45)'; x.shadowBlur = 6; x.shadowOffsetY = 2;
  clanGlyph(x, cat); x.restore();
  return cv;
}
function iconURL(kind, a, size) {
  const k = kind + a + size;
  if (ICONS[k]) return ICONS[k];
  let cv;
  if (kind === 'cat') cv = catIconCanvas(a, size * 2);
  else {
    cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
    const x = cv.getContext('2d');
    if (kind === 'sigil') drawSigil(x, size, size, size / 75);
    else if (kind === 'gem') { const col = RAR[a].col; x.translate(size, size); x.beginPath(); const n = a >= 4 ? 8 : a >= 2 ? 6 : 4; for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2 - Math.PI / 2; x.lineTo(Math.cos(an) * size * 0.8, Math.sin(an) * size * 0.85); } x.closePath(); const g = x.createLinearGradient(-size, -size, size, size); if (a >= 5) ['#ff8ae8', '#ffe36a', '#7af0ff', '#a87aff'].forEach((cc, i) => g.addColorStop(i / 3, cc)); else { g.addColorStop(0, lt(col, 0.5)); g.addColorStop(1, dk(col, 0.4)); } x.fillStyle = g; x.fill(); x.strokeStyle = '#1a1420'; x.lineWidth = size * 0.12; x.stroke(); }
  }
  return (ICONS[k] = cv.toDataURL());
}
function faceURL(seed, size) {
  const k = 'face' + seed;
  if (ICONS[k]) return ICONS[k];
  const R = rng(seed), cv = document.createElement('canvas'); cv.width = cv.height = size * 2;
  const x = cv.getContext('2d'); x.scale(size * 2 / 100, size * 2 / 100);
  const bg = hsl(R() * 360, 60, 70); x.fillStyle = bg; x.beginPath(); x.arc(50, 50, 50, 0, 7); x.fill();
  const skin = pick(R, ['#f6d6b8', '#e8b48a', '#c88a5a', '#8a5a3a', '#f2c8a0', '#b8d8a8', '#c8b8f0']);
  const hair = pick(R, ['#2a1a10', '#8a4a1a', '#e8c84a', '#c83a2a', '#3a3a4a', '#f2f2f2', '#5a3aa8', '#2a8a8a']);
  blob(x, 50, 98, 34, 24, pick(R, ['#3a6ae8', '#e84a6a', '#4ab86a', '#ffb03a', '#8a5ae8']));
  blob(x, 50, 52, 24, 26, skin);
  const style = Math.floor(R() * 4);
  x.fillStyle = hair;
  if (style === 0) { x.beginPath(); x.arc(50, 44, 26, Math.PI, 0); x.fill(); }
  else if (style === 1) { x.beginPath(); x.arc(50, 44, 27, Math.PI * 0.9, Math.PI * 2.1); x.fill(); x.fillRect(23, 44, 8, 30); x.fillRect(69, 44, 8, 30); }
  else if (style === 2) { for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(30 + i * 7, 32 + Math.abs(i - 3) * 2, 7, 0, 7); x.fill(); } }
  else { x.beginPath(); x.ellipse(50, 30, 22, 9, 0, 0, 7); x.fill(); }
  if (R() < 0.3) { x.strokeStyle = '#1a1a22'; x.lineWidth = 2; for (const sd of [-1, 1]) { x.beginPath(); x.arc(50 + sd * 9, 54, 6, 0, 7); x.stroke(); } x.beginPath(); x.moveTo(47, 54); x.lineTo(53, 54); x.stroke(); }
  eye(x, 41, 54, 3.4); eye(x, 59, 54, 3.4); smile(x, 50, 66, 6); cheeks(x, 50, 63, 13, 3);
  return (ICONS[k] = cv.toDataURL());
}
