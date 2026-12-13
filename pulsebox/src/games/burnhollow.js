/* Burnhollow: a tiny floating guy with a flamethrower inside one enormous log. There is one cave, the one you start in;
   everything else is solid wood until you burn it. The fire is a grid of heat that rises, licks along the wood, sets it
   alight and spreads on its own once you are hot enough. Burnt wood pays cinders, cinders buy upgrades without end, and
   the flamethrower grows from a lighter taped to a stick into something absurd. Rebirth starts a tougher, richer log.
   Parts: the log (cells), the fire (heat grid + flame particles), the guy and gun, the shop, drawing, input, saving. */
const GAME = {
  id: 'burnhollow', title: 'Burnhollow', tagline: 'One tiny guy. One giant log. Burn all of it.',
  font: 'Press Start 2P', accent: '#ff9a2e', accent2: '#ffe27a', bg: '#070403', noSkins: true, noHud: true, scoreLabel: 'Wood burned',
  how: [
    'WASD or arrows float around. Aim with the mouse and hold click to burn. F keeps the fire on.',
    'On a phone: left thumb floats, right thumb aims and burns.',
    'Burnt wood drops cinders. Press E (or tap UPGRADES) to spend them. Upgrades never run out.',
    'Hotter fire spreads by itself and eats tougher wood further out. Amber sap pockets burst. Gold heartwood pays big.',
    'When the log has paid enough, REBIRTH: a tougher, richer log, a new flame colour and Cores that boost everything.',
  ],
  skins: [{ name: 'Default', price: 0 }],
};
(() => {
  'use strict';
  const GW = 2048, GH = 1280, CS = 4, N = GW * GH, CX = GW >> 1, CY = GH >> 1, ROCK = 0x80, KNOT = 0x10, GOLD = 0x20, SAP = 0x40;
  // the log: what each cell is, how much of it is left, how hot it is, how long it keeps burning
  const T = new Uint8Array(N), HP = new Uint8Array(N), H = new Uint8Array(N), B = new Uint8Array(N);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let rs = 0x2545F491;
  const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return rs >>> 0; };
  const rf = () => rnd() / 4294967296;
  const ZONES = ['SOFT PINE', 'OLD OAK', 'CHERRY HEART', 'DEEP MAHOGANY', 'IRONWOOD', 'BLACK EBONY', 'STONEWOOD'];
  const RINGS = [150, 300, 460, 630, 810, 1000];
  const WOODC = [[0, 0, 0], [206, 164, 104], [160, 110, 58], [170, 82, 50], [116, 50, 36], [112, 108, 100], [58, 50, 66], [66, 120, 124]];
  const UP = [
    { n: 'HEAT', d: 'Burns faster, eats tougher wood', c: 10, g: 1.33 },
    { n: 'PRESSURE', d: 'Flames reach further', c: 12, g: 1.4 },
    { n: 'FUEL FLOW', d: 'More fire every second', c: 15, g: 1.4 },
    { n: 'NOZZLE', d: 'A wider, fatter flame', c: 40, g: 1.45 },
    { n: 'WILDFIRE', d: 'Fire spreads by itself', c: 60, g: 1.45 },
    { n: 'SIFTER', d: 'More cinders per block', c: 25, g: 1.4 },
    { n: 'THRUSTERS', d: 'Float faster', c: 30, g: 1.5 },
    { n: 'MAGNET', d: 'Pulls cinders from further', c: 20, g: 1.5 },
  ];
  const GUNS = ['TAPED LIGHTER', 'SPRAY CAN SPECIAL', 'RUSTY PIPE', 'GARAGE TORCH', 'SHOP BURNER', 'HEAT LANCE', 'TWIN-TANK ROASTER', 'TWIN SCORCHER', 'COIL REACTOR', 'SUN CANNON', 'HOLLOW KING', 'LOG ENDER'];
  const GTH = [0, 4, 10, 20, 34, 52, 75, 105, 140, 185, 240, 310], GLEN = [7, 8, 10, 11, 13, 17, 21, 26, 31, 39, 52, 70], GTHK = [1, 3, 2, 2, 3, 3, 4, 5, 6, 9, 12, 16];
  const FLAMES = [[[130, 24, 0], [255, 122, 14], [255, 224, 96]], [[14, 26, 130], [44, 124, 255], [176, 232, 255]], [[0, 86, 24], [64, 224, 64], [214, 255, 152]], [[66, 0, 116], [184, 64, 255], [242, 194, 255]], [[116, 0, 56], [255, 74, 174], [255, 204, 232]], [[0, 96, 100], [40, 230, 220], [220, 255, 250]]];
  const FLN = ['ORANGE', 'BLUE', 'GREEN', 'VIOLET', 'PINK', 'TEAL'];

  /* ---------- the save ---------- */
  let S = null, worldKey = -1;
  const fresh = () => ({ c: 0, life: 0, tot: 0, burned: 0, up: [0, 0, 0, 0, 0, 0, 0, 0], rb: 0, cores: 0, seed: 7 + (Math.random() * 1e6 | 0), x: CX, y: CY, mask: '', auto: 0 });
  function loadS() { const b = K.save.bh; S = Object.assign(fresh(), b && typeof b === 'object' ? b : {}); if (!Array.isArray(S.up) || S.up.length !== UP.length) S.up = fresh().up; K.save.bh = S; }
  const MW = GW >> 2, MH = GH >> 2;
  function packMask() {
    const bits = new Uint8Array(MW * MH >> 3); let any = 0;
    for (let my = 0; my < MH; my++) for (let mx = 0; mx < MW; mx++) { const i = (my * 4 + 1) * GW + mx * 4 + 1; if (!T[i] && !T[i + GW + 1]) { const k = my * MW + mx; bits[k >> 3] |= 1 << (k & 7); any = 1; } }
    let s = ''; for (let i = 0; i < bits.length; i += 4096) s += String.fromCharCode.apply(null, bits.subarray(i, i + 4096)); return any ? btoa(s) : '';
  }
  function applyMask(m) {
    let s; try { s = atob(m); } catch (e) { return; }
    for (let k = 0; k < MW * MH; k++) if (s.charCodeAt(k >> 3) >> (k & 7) & 1) { const mx = k % MW, my = (k / MW) | 0; for (let dy = 0; dy < 4; dy++) { const i = (my * 4 + dy) * GW + mx * 4; if (T[i] !== ROCK) { T[i] = T[i + 1] = T[i + 2] = T[i + 3] = 0; } } }
  }
  let saveT = 0, postT = 0, postN = 0;
  function saveNow() {
    if (!S || K.bot || worldKey < 0) return;
    S.x = Math.round(P.x); S.y = Math.round(P.y); S.mask = packMask(); K.save.best = Math.max(K.save.best || 0, S.burned); K.score = S.burned; K.persist();
    if (S.burned > postN && K.t - postT > 60) { postT = K.t; postN = S.burned; try { if (window.parent !== window) window.parent.postMessage({ pbx: 'score', score: S.burned }, location.origin); } catch (e) {} }
  }
  addEventListener('pagehide', saveNow); addEventListener('blur', saveNow); document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

  /* ---------- the log ---------- */
  let NZ = null; const NGW = (GW >> 6) + 2;
  const noise = (x, y) => { const gx = x / 64, gy = y / 64, ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, i = iy * NGW + ix; const a = NZ[i] + (NZ[i + 1] - NZ[i]) * fx, b = NZ[i + NGW] + (NZ[i + NGW + 1] - NZ[i + NGW]) * fx; return a + (b - a) * fy; };
  const tierAt = (x, y) => { const dx = x - CX, dy = (y - CY) * 1.3, d = Math.sqrt(dx * dx + dy * dy) + (noise(x, y) - .5) * 110; let t = 1; while (t < 7 && d > RINGS[t - 1]) t++; return t; };
  function gen(seed, mask) {
    const r = mulberry(seed); NZ = new Float32Array(NGW * ((GH >> 6) + 2)); for (let i = 0; i < NZ.length; i++) NZ[i] = r();
    for (let y = 0; y < GH; y++) {
      const dy = (y - CY) * 1.3, row = y * GW, edge = y < 10 || y >= GH - 10;
      for (let x = 0; x < GW; x++) {
        if (edge || x < 10 || x >= GW - 10) { T[row + x] = ROCK; continue; }
        const dx = x - CX, n = noise(x, y), d = Math.sqrt(dx * dx + dy * dy) + (n - .5) * 110;
        let t = 1; while (t < 7 && d > RINGS[t - 1]) t++;
        // the one cave: a lumpy hollow in the middle
        const cd = Math.sqrt(dx * dx * .75 + dy * dy) + (noise(x * 5 % GW, y * 5 % GH) - .5) * 16;
        T[row + x] = cd < 30 ? 0 : t;
      }
    }
    const blob = (n, r0, r1, flag, keep) => { for (let k = 0; k < n; k++) { const bx = 30 + r() * (GW - 60) | 0, by = 30 + r() * (GH - 60) | 0, br = r0 + r() * (r1 - r0); if (Math.hypot(bx - CX, by - CY) < keep) continue; put(bx, by, br, flag); } };
    const put = (bx, by, br, flag) => { for (let y = Math.floor(by - br); y <= by + br; y++) for (let x = Math.floor(bx - br); x <= bx + br; x++) { const i = y * GW + x, t = T[i]; if (t && t < 8 && (x - bx) * (x - bx) + (y - by) * (y - by) <= br * br + r() * 3) T[i] = t | flag; } };
    blob(1100, 3, 7, KNOT, 60); blob(330, 2, 4.5, GOLD, 90); blob(520, 3, 6.5, SAP, 90);
    // two sap pockets and a gold knot close to home, to be found in the first minute
    put(CX + 78, CY - 14, 5, SAP); put(CX - 70, CY + 34, 4.5, SAP); put(CX - 30, CY - 62, 3.5, GOLD);
    HP.fill(255); H.fill(0); B.fill(0);
    if (mask) applyMask(mask);
  }

  /* ---------- what the upgrades do ---------- */
  const F = new Float32Array(256), FBN = new Float32Array(256), FEX = new Float32Array(256), FH = new Float32Array(256), VAL = new Float64Array(256), IGN = new Uint16Array(256), SPR = new Uint16Array(256);
  const ST = { power: .6, range: 34, flow: 18, cone: .09, thick: 1, bt: 40, greed: 1, fly: 70, mag: 16, stage: 0, total: 0 };
  const cost = (i, lv) => Math.ceil(UP[i].c * Math.pow(UP[i].g, lv));
  const rebReq = () => 8e6 * Math.pow(6, S.rb);
  const rebGain = () => S.life >= rebReq() ? Math.floor(3 * Math.sqrt(S.life / rebReq())) : 0;
  function calc() {
    const u = S.up, tot = u.reduce((a, b) => a + b, 0); ST.total = tot;
    ST.power = .6 * Math.pow(1.2, u[0]) * Math.pow(1.02, u[1] + u[2] + u[3]) * (1 + .05 * S.cores);
    ST.range = Math.min(240, 34 + 4.5 * Math.pow(u[1], .85)); ST.flow = Math.min(280, 18 + 2.5 * u[2]);
    ST.cone = Math.min(.5, .08 + .008 * u[3]); ST.thick = 1 + Math.min(3, u[3] / 12 | 0);
    ST.bt = Math.min(250, 40 + 6 * u[4]); const sk = .012 * (1 + .12 * u[4]);
    ST.greed = Math.pow(1.06, u[5]) * (1 + .25 * S.cores); ST.fly = Math.min(230, 70 + 7 * u[6]); ST.mag = Math.min(220, 16 + 5 * u[7]);
    let st = 0; while (st < 11 && tot >= GTH[st + 1]) st++; ST.stage = st;
    const wt = Math.pow(4, S.rb), wv = Math.pow(5, S.rb);
    for (let t = 1; t < 128; t++) {
      const tier = t & 15; if (tier < 1 || tier > 7) continue;
      const tough = Math.pow(9, tier - 1) * wt * (t & KNOT ? 3 : 1) * (t & GOLD ? 5 : 1) * (t & SAP ? .3 : 1), f = K.bot ? 0 : ST.power / tough;
      F[t] = f; FBN[t] = Math.min(1.1 + .05 * u[4], 150 / ST.bt, f * 4); FEX[t] = Math.min(.3, f * .5) * (17 / 255); FH[t] = Math.min(12, f * 7); IGN[t] = Math.min(40 + 4 * u[4], f * 200) | 0; SPR[t] = Math.min(200, f * sk * 4096) | 0;
      VAL[t] = Math.pow(7, tier - 1) * wv * (t & GOLD ? 12 : 1) * (t & SAP ? 4 : 1) * (t & KNOT ? 2 : 1) * ST.greed;
    }
    buildPal();
  }
  const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const fmt = n => { if (n < 1000) return String(Math.floor(n)); let k = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3)); const v = n / Math.pow(1000, k); return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUF[k]; };

  /* ---------- the guy, the flames, the cinders ---------- */
  const P = { x: CX, y: CY, vx: 0, vy: 0, aim: 0, fire: false, t: 0, face: 1 };
  const cam = { x: CX, y: CY };
  const VG = 2, VX = 48, VY = 32, VSX = new Float32Array(VX * VG * VY * VG / 2), VSY = new Float32Array(VX * VG * VY * VG / 2), VSN = new Uint16Array(VX * VG * VY * VG / 2);
  const FN = 3072, px = new Float32Array(FN), py = new Float32Array(FN), pvx = new Float32Array(FN), pvy = new Float32Array(FN), pl = new Float32Array(FN), pm = new Float32Array(FN); let fn = 0, emitAcc = 0;
  let sparks = [], debris = [], bursts = [], bank = 0, bankX = 0, bankY = 0, rate = 0, rateAcc = 0, rateT = 0, burning = 0;
  const NB = [-1, 1, -GW, GW], NB8 = [-1, 1, -GW, GW, -GW - 1, -GW + 1, GW - 1, GW + 1];
  let wx0 = CX - 200, wx1 = CX + 200, wy0 = CY - 130, wy1 = CY + 130;
  function burnOut(i, t, x, y) {
    T[i] = 0; B[i] = 0; H[i] = 255; S.burned++; bank += VAL[t]; bankX = x; bankY = y;
    if (t & SAP && (rnd() & 7) === 0) bursts.push(x, y);
    if ((rnd() & 15) === 0 && debris.length < 260) debris.push({ x, y, vx: (rf() - .5) * 30, vy: -rf() * 20, l: 1.5 + rf() * 2, hot: 1 });
  }
  function hurt(i, t, d) {
    if (t & ROCK) return; let di = d | 0; if (rf() < d - di) di++; if (!di) return;
    const hp = HP[i] - di; if (hp <= 0) burnOut(i, t, i % GW, (i / GW) | 0); else { HP[i] = hp; if (!B[i] && (rnd() & 255) < IGN[t]) B[i] = ST.bt; }
  }
  function burst(x, y) {
    const R = 7;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; const i = (y + dy) * GW + x + dx, t = T[i]; if (!t) H[i] = 255; else if (!(t & ROCK)) { if (F[t] > .01) B[i] = Math.max(B[i], 120); hurt(i, t, F[t] * 120); } }
    for (let k = 0; k < 26 && fn < FN; k++) { const a = rf() * 6.283, sp = 40 + rf() * 90; px[fn] = x; py[fn] = y; pvx[fn] = Math.cos(a) * sp; pvy[fn] = Math.sin(a) * sp; pl[fn] = pm[fn] = .35 + rf() * .4; fn++; }
    bank += VAL[tierAt(x, y) | SAP] * 6; bankX = x; bankY = y; K.shake(7); boom();
  }
  const solid = (x, y) => T[(y | 0) * GW + (x | 0)] !== 0;
  const blocked = (x, y) => solid(x - 2.4, y - 3.4) || solid(x + 2.4, y - 3.4) || solid(x - 2.4, y + 3.4) || solid(x + 2.4, y + 3.4) || solid(x - 2.4, y) || solid(x + 2.4, y) || solid(x, y - 3.4) || solid(x, y + 3.4);
  const IN = { mx: 0, my: 0, down: false, keys: {}, sx: 0, sy: 0, ax: 0, ay: 0, tfire: false };
  function step(dt) {
    P.t += dt;
    // float: push toward where the keys or the stick point, drift to a stop, never fall
    let ix = (IN.keys.KeyD || IN.keys.ArrowRight ? 1 : 0) - (IN.keys.KeyA || IN.keys.ArrowLeft ? 1 : 0) + IN.sx, iy = (IN.keys.KeyS || IN.keys.ArrowDown ? 1 : 0) - (IN.keys.KeyW || IN.keys.ArrowUp ? 1 : 0) + IN.sy;
    const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; }
    const k = Math.min(1, dt * 7); P.vx += (ix * ST.fly - P.vx) * k; P.vy += (iy * ST.fly - P.vy) * k;
    let nx = P.x + P.vx * dt; if (!blocked(nx, P.y)) P.x = nx; else P.vx = 0;
    let ny = P.y + P.vy * dt; if (!blocked(P.x, ny)) P.y = ny; else P.vy = 0;
    if (Math.abs(Math.cos(P.aim)) > .2) P.face = Math.cos(P.aim) > 0 ? 1 : -1;
    // the flamethrower
    const firing = P.fire, st = ST.stage, ca = Math.cos(P.aim), sa = Math.sin(P.aim);
    if (firing && !(st < 2 && Math.sin(P.t * 23) + Math.sin(P.t * 7.3) < -.7)) {
      emitAcc += ST.flow * 2.5 * dt; let mzx = P.x, mzy = P.y - 1, gl = GLEN[st] + 1;
      for (let s = 1; s <= gl; s++) { if (solid(P.x + ca * s, P.y - 1 + sa * s)) break; mzx = P.x + ca * s; mzy = P.y - 1 + sa * s; }
      const sp = 80 + ST.range * 1.7, life = ST.range / sp * 1.25;
      while (emitAcc >= 1 && fn < FN) { emitAcc -= 1; const a = P.aim + (rf() + rf() - 1) * (ST.cone * 1.8 + .2), v = sp * (.8 + rf() * .4); px[fn] = mzx + (rf() - .5) * .6; py[fn] = mzy + (rf() - .5) * .6; pvx[fn] = Math.cos(a) * v + P.vx * .5; pvy[fn] = Math.sin(a) * v + P.vy * .5; pl[fn] = pm[fn] = life * (.75 + rf() * .5); fn++; }
      if (emitAcc > 8) emitAcc = 8;
      P.vx -= ca * dt * (8 + st * 3); P.vy -= sa * dt * (8 + st * 3);
    }
    // the fired flame is a burning liquid: it arcs, splashes on wood, runs along it and drips, and leaves heat that rises as flame
    const th = ST.thick, gx0 = (cam.x | 0) - VG * 2 * VX, gy0 = (cam.y | 0) - VG * 2 * VY, vk = Math.min(1, dt * 14);
    VSX.fill(0); VSY.fill(0); VSN.fill(0);
    for (let q = 0; q < fn; q++) { const gx = (px[q] - gx0) >> 2, gy = (py[q] - gy0) >> 2; if (gx >= 0 && gy >= 0 && gx < VX * VG && gy < VY * VG) { const k = (gy >> 1) * VX * VG + (gx >> 1); VSX[k] += pvx[q]; VSY[k] += pvy[q]; VSN[k]++; } }
    for (let q = fn - 1; q >= 0; q--) {
      let l = pl[q] - dt; if (l <= 0) { fn--; px[q] = px[fn]; py[q] = py[fn]; pvx[q] = pvx[fn]; pvy[q] = pvy[fn]; pl[q] = pl[fn]; pm[q] = pm[fn]; continue; }
      { const gx = (px[q] - gx0) >> 2, gy = (py[q] - gy0) >> 2; if (gx >= 0 && gy >= 0 && gx < VX * VG && gy < VY * VG) { const k = (gy >> 1) * VX * VG + (gx >> 1), n = VSN[k]; if (n > 1) { pvx[q] += (VSX[k] / n - pvx[q]) * vk; pvy[q] += (VSY[k] / n - pvy[q]) * vk; } } }
      pvx[q] *= .972; pvy[q] = pvy[q] * .972 - 8 * dt;
      const sub = Math.abs(pvx[q]) + Math.abs(pvy[q]) > 110 ? 3 : 1, sdt = dt / sub; let x = px[q], y = py[q];
      for (let s = 0; s < sub; s++) {
        let ax = x + pvx[q] * sdt, ay = y + pvy[q] * sdt; const ci = (ay | 0) * GW + (ax | 0), t = T[ci];
        if (t) { hurt(ci, t, FH[t] * .8); l -= dt * .3; if (!T[(y | 0) * GW + (ax | 0)]) { ay = y; pvy[q] = 0; pvx[q] *= .6; } else if (!T[(ay | 0) * GW + (x | 0)]) { ax = x; pvx[q] = 0; pvy[q] *= .6; } else { ax = x; ay = y; pvx[q] *= .15; pvy[q] *= .15; } }
        x = ax; y = ay;
      }
      px[q] = x; py[q] = y; pl[q] = l; const hv = 120 + 135 * (l / pm[q]), cx = x | 0, cy = y | 0, tr = th + 1;
      for (let dy = -tr; dy <= tr; dy++) for (let dx = -tr; dx <= tr; dx++) { const j = (cy + dy) * GW + cx + dx, v = hv - (dx * dx + dy * dy) * 14; if (!T[j] && H[j] < v) H[j] = v; }
    }
    const hw = (vw || 322) >> 1, hh = (vh || 182) >> 1; wx0 = Math.max(1, (cam.x | 0) - hw - 46); wx1 = Math.min(GW - 2, (cam.x | 0) + hw + 46); wy0 = Math.max(1, (cam.y | 0) - hh - 46); wy1 = Math.min(GH - 2, (cam.y | 0) + hh + 46);
    // the heat grid, over what is on screen and a little past it: heat rises and flickers, wood near it chars, catches and spreads
    let r = rs, nb = 0;
    for (let y = wy0; y <= wy1; y++) {
      let i = y * GW + wx0;
      for (let x = wx0; x <= wx1; x++, i++) {
        const t = T[i]; r ^= r << 13; r ^= r >>> 17; r ^= r << 5;
        if (t === 0) {
          const own = H[i]; let src = (r & 12) === 0 ? i + ((r & 16) ? 1 : -1) : i + GW + ((r >>> 5) % 3) - 1; let h = H[src];
          if (h | own) { h -= h > 70 ? 7 + ((r >>> 8) & 7) : ((r >>> 8) & 3) === 0 ? 2 : 1; const o = own - 14; h = h > o ? h : o; H[i] = h > 0 ? h : 0; }
        } else if (t !== ROCK) {
          const b = B[i];
          if (b) {
            nb++; H[i] = 190 + ((r >>> 3) & 63); const d = FBN[t]; let di = d | 0; if (((r >>> 9) & 1023) < (d - di) * 1024) di++;
            const hp = HP[i] - di;
            if (hp <= 0) burnOut(i, t, x, y);
            else { HP[i] = hp; if (b === 1) H[i] = 1; B[i] = b - 1; const n = i + NB8[(r >>> 20) & 7], tn = T[n]; if (tn && tn < ROCK && !B[n] && H[n] === 0 && ((r >>> 4) & 4095) < SPR[tn]) B[n] = ST.bt; }
          } else {
            const hn = H[i + NB[r & 3]];
            if (hn > 96 && T[i + NB[r & 3]] === 0) { const d = FEX[t] * hn; let di = d | 0; if (((r >>> 9) & 1023) < (d - di) * 1024) di++; if (di) { const hp = HP[i] - di; if (hp <= 0) burnOut(i, t, x, y); else { HP[i] = hp; if (H[i] === 0 && ((r >>> 20) & 255) < IGN[t]) B[i] = ST.bt; } } }
          }
        }
      }
    }
    rs = r || 1; burning = nb;
    for (let k = 0; k < bursts.length && k < 12; k += 2) burst(bursts[k], bursts[k + 1]); bursts.length = 0;
    // cinders pop out of burnt wood and fly to you
    if (bank > 0) {
      if (K.bot) bank = 0;
      else if (sparks.length < 90) { const n = Math.min(2, 90 - sparks.length), v = bank / n; for (let k = 0; k < n; k++) sparks.push({ x: bankX + rf() * 2, y: bankY + rf() * 2, vx: (rf() - .5) * 50, vy: -20 - rf() * 40, v, t: 0 }); bank = 0; }
      else { earn(bank); bank = 0; }
    }
    for (let k = sparks.length - 1; k >= 0; k--) {
      const s = sparks[k]; s.t += dt; const dx = P.x - s.x, dy = P.y - s.y, d = Math.hypot(dx, dy) || 1;
      if (s.t > .25 && (d < ST.mag || s.t > 1.4)) { const a = 500 + s.t * 400; s.vx += dx / d * a * dt; s.vy += dy / d * a * dt; s.vx *= .93; s.vy *= .93; } else { s.vy += 60 * dt; s.vx *= .98; }
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (d < 4 || s.t > 7) { earn(s.v); pick(); sparks[k] = sparks[sparks.length - 1]; sparks.pop(); }
    }
    for (let k = debris.length - 1; k >= 0; k--) { const d = debris[k]; d.l -= dt; d.vy += 90 * dt; const nx2 = d.x + d.vx * dt, ny2 = d.y + d.vy * dt; if (solid(nx2, ny2)) { d.vx *= .4; d.vy = 0; } else { d.x = nx2; d.y = ny2; } if (d.l <= 0) { debris[k] = debris[debris.length - 1]; debris.pop(); } }
    rateT += dt; if (rateT >= .5) { rate += (rateAcc / rateT - rate) * .35; rateAcc = 0; rateT = 0; }
    saveT += dt; if (saveT > 12) { saveT = 0; saveNow(); }
    // the view follows, leaning toward where you aim
    const tx = P.x + ca * 22, ty = P.y + sa * 14, ck = Math.min(1, dt * 4); cam.x += (tx - cam.x) * ck; cam.y += (ty - cam.y) * ck;
  }
  function earn(v) { S.c += v; S.life += v; S.tot += v; rateAcc += v; }

  /* ---------- sound ---------- */
  let hiss = null, hissG = null, pickT = 0, crackT = 0;
  function sound(dt) {
    const ac = K.ac; if (!ac) return;
    if (!hiss) { const n = ac.sampleRate, b = ac.createBuffer(1, n, n), ch = b.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { v = v * .6 + (Math.random() * 2 - 1) * .4; ch[i] = v; } hiss = ac.createBufferSource(); hiss.buffer = b; hiss.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; hissG = ac.createGain(); hissG.gain.value = 0; hiss.connect(f).connect(hissG).connect(K.master); hiss.start(); }
    hissG.gain.setTargetAtTime(P.fire && !K.bot ? .1 + ST.stage * .012 : 0, ac.currentTime, .06);
    pickT -= dt; crackT -= dt;
    if (burning > 0 && crackT <= 0 && !K.bot) { crackT = .05 + Math.random() * (burning > 200 ? .08 : .3); K.noise(.02 + Math.random() * .03, .03 + Math.min(.05, burning / 8000), 1800 + Math.random() * 3000); }
  }
  function pick() { if (pickT <= 0) { pickT = .07; K.sfx(900 + Math.random() * 500, .05, 'square', .025); } }
  function boom() { K.noise(.35, .22, 120); K.sfx(140, .3, 'sawtooth', .1, -90); }

  /* ---------- drawing the log and the fire ---------- */
  let DEN = null, buf = null, bg2 = null, img = null, pix = null, LG = null, LT = null, LW = 0, LH = 0;
  const FR = new Uint8Array(256), FG = new Uint8Array(256), FB = new Uint8Array(256), FA = new Uint16Array(256);
  const WR = new Uint8Array(1024), WG = new Uint8Array(1024), WB = new Uint8Array(1024), WAV = new Int8Array(GW);
  for (let x = 0; x < GW; x++) WAV[x] = Math.round(Math.sin(x * .021) * 5 + Math.sin(x * .0057 + 2) * 9 + Math.sin(x * .13) * 1.2);
  function buildPal() {
    const fc = FLAMES[S.rb % FLAMES.length];
    for (let h = 0; h < 256; h++) {
      if (h < 56) { const k = h / 56; FR[h] = 60 + fc[0][0] * .3 * k; FG[h] = 56 + fc[0][1] * .3 * k; FB[h] = 58 + fc[0][2] * .3 * k; FA[h] = k * 120; }
      else { const k = (h - 56) / 199, a = k < .33 ? 0 : k < .7 ? 1 : 2, kk = k < .33 ? k / .33 : k < .7 ? (k - .33) / .37 : (k - .7) / .3, c0 = a === 0 ? [70, 62, 60] : fc[a - 1], c1 = a === 2 ? [255, 255, 240] : fc[a]; FR[h] = c0[0] + (c1[0] - c0[0]) * kk; FG[h] = c0[1] + (c1[1] - c0[1]) * kk; FB[h] = c0[2] + (c1[2] - c0[2]) * kk; FA[h] = 120 + Math.min(1, k * 2.4) * 136; }
    }
    for (let t = 0; t < 256; t++) for (let s = 0; s < 4; s++) {
      let c = t === ROCK ? [44, 44, 52] : WOODC[t & 15 & 7] || [0, 0, 0], m = [1, .88, .76, 1.1][s];
      if (t !== ROCK) { if (t & KNOT) c = [c[0] * .62, c[1] * .58, c[2] * .56]; if (t & GOLD) { c = [250, 200, 60]; m = [1, .8, 1.15, .9][s]; } if (t & SAP) { c = [240, 150, 30]; m = [1, 1.2, .85, 1.05][s]; } }
      WR[t * 4 + s] = Math.min(255, c[0] * m); WG[t * 4 + s] = Math.min(255, c[1] * m); WB[t * 4 + s] = Math.min(255, c[2] * m);
    }
  }
  let vfx = 0, vfy = 0, vix = 0, viy = 0, vw = 0, vh = 0;
  function render(g) {
    const v = K.view, uw = v.x1 - v.x0, uh = v.y1 - v.y0; vw = Math.min(560, Math.ceil(uw / CS) + 2); vh = Math.min(360, Math.ceil(uh / CS) + 2);
    if (!buf || buf.width !== vw || buf.height !== vh) { buf = document.createElement('canvas'); buf.width = vw; buf.height = vh; bg2 = buf.getContext('2d'); img = bg2.createImageData(vw, vh); pix = new Uint32Array(img.data.buffer); LW = (vw >> 2) + 2; LH = (vh >> 2) + 2; LG = new Float32Array(LW * LH); LT = new Float32Array(LW * LH); }
    cam.x = cl(cam.x, uw / CS / 2 + 12, GW - uw / CS / 2 - 12); cam.y = cl(cam.y, uh / CS / 2 + 12, GH - uh / CS / 2 - 12);
    vfx = cam.x - uw / CS / 2; vfy = cam.y - uh / CS / 2; vix = Math.floor(vfx); viy = Math.floor(vfy);
    // a coarse, blurred map of how much fire is about, used to light the wood near it
    for (let ly = 0; ly < LH; ly++) for (let lx = 0; lx < LW; lx++) { const i = Math.min(GH - 2, viy + ly * 4 + 1) * GW + Math.min(GW - 3, vix + lx * 4 + 1); LT[ly * LW + lx] = (H[i] + H[i + GW + 2] + H[i + 2] + H[i + GW]) * (1 / 1020); }
    for (let pass = 0; pass < 2; pass++) { for (let ly = 0; ly < LH; ly++) for (let lx = 1; lx < LW - 1; lx++) { const k = ly * LW + lx; LT[k] = (LT[k - 1] + LT[k] * 2 + LT[k + 1]) * .25; } for (let ly = 1; ly < LH - 1; ly++) for (let lx = 0; lx < LW; lx++) { const k = ly * LW + lx; LT[k] = (LT[k - LW] + LT[k] * 2 + LT[k + LW]) * .25; } }
    for (let k = 0; k < LG.length; k++) LG[k] += (LT[k] * 3.2 - LG[k]) * .4;
    const plx = P.x - vix, ply = P.y - viy, PR = 1 / (96 * 96), fc = FLAMES[S.rb % FLAMES.length][1], lr = fc[0] / 255 * .5 + .5, lg = fc[1] / 255 * .5 + .5, lb = fc[2] / 255 * .5 + .5;
    for (let y = 0; y < vh; y++) {
      const wy = viy + y; let i = wy * GW + vix, o = y * vw; const dy2 = (y - ply) * (y - ply), lrow = (y >> 2) * LW;
      for (let x = 0; x < vw; x++, i++, o++) {
        const t = T[i], h = H[i], wx = vix + x; let pl2 = 1 - ((x - plx) * (x - plx) + dy2) * PR; if (pl2 < 0) pl2 = 0;
        const fl = LG[lrow + (x >> 2)], li = .13 + pl2 * pl2 * .85; let r, gg, b;
        if (t === 0) {
          const gy = wy + WAV[wx], n = ((wx * 7 + wy * 13) ^ (wx >> 3) * 5) & 7, base = (gy % 9 === 0 ? 20 : gy % 4 === 0 ? 30 : 36) + n, la = li + .14; r = base * 1.5 * (la + fl * lr * 1.3); gg = base * (la + fl * lg); b = base * .8 * (la + fl * lb * .8);
          if (h) { const a = FA[h]; r += (FR[h] - r) * a >> 8; gg += (FG[h] - gg) * a >> 8; b += (FB[h] - b) * a >> 8; }
        } else {
          const gy = wy + WAV[wx], s = (gy % 9 === 0 || ((wx * 31 + gy * 17) & 63) === 0) ? 2 : gy % 4 === 0 ? 1 : ((wx ^ gy * 3) & 31) === 0 ? 3 : 0, k = t * 4 + s, ch = t === ROCK ? 1 : .22 + HP[i] * (.78 / 255);
          const lt = ch * (li + fl * .9); r = WR[k] * lt * (1 + fl * (lr - .5)); gg = WG[k] * lt; b = WB[k] * lt * (1 - fl * .3);
          if (t & (GOLD | SAP)) { const gl = .25 + .12 * Math.sin(K.t * 3 + wx * .7 + wy); r += WR[k] * gl; gg += WG[k] * gl; b += WB[k] * gl * .6; }
          if (B[i]) { const a = 120 + (h & 127); r += (FR[h] - r) * a >> 8; gg += (FG[h] - gg) * a >> 8; b += (FB[h] - b) * a >> 8; }
        }
        pix[o] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (gg > 255 ? 255 : gg) << 8 | (r > 255 ? 255 : r);
      }
    }
    // the burning fuel as one thick gooey mass: drops pile into a density map; past a threshold it is filled, hot in the middle, dark at the rim
    if (!DEN || DEN.length !== vw * vh) DEN = new Uint8Array(vw * vh); else DEN.fill(0);
    { const rad = 3 + Math.min(3, ST.thick), K2 = rad * rad; let mnx = vw, mny = vh, mxx = 0, mxy = 0;
      for (let q = 0; q < fn; q++) { const x = (px[q] | 0) - vix, y = (py[q] | 0) - viy; if (x < rad || y < rad || x >= vw - rad || y >= vh - rad) continue; const amp = 34 + 40 * (pl[q] / pm[q]);
        if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y;
        for (let dy = -rad; dy <= rad; dy++) { const o = (y + dy) * vw + x; for (let dx = -rad; dx <= rad; dx++) { const d2 = dx * dx + dy * dy; if (d2 > K2) continue; const v = DEN[o + dx] + amp * (1 - d2 / (K2 + 1)); DEN[o + dx] = v > 255 ? 255 : v; } } }
      const fc = FLAMES[S.rb % FLAMES.length], c0 = fc[0], c1 = fc[1], c2 = fc[2], wob = K.t * 9;
      for (let y = Math.max(1, mny - rad); y <= Math.min(vh - 2, mxy + rad); y++) for (let x = Math.max(1, mnx - rad); x <= Math.min(vw - 2, mxx + rad); x++) {
        const o = y * vw + x, d = DEN[o]; if (d < 40) continue;
        let r, gg, b; const sh = (DEN[o - vw] - DEN[o + vw]) * .004;
        if (d < 56) { r = c0[0] * .7; gg = c0[1] * .7; b = c0[2] * .7; }
        else { const k = Math.min(1, (d - 56) / 160 + Math.sin(wob + x * .5 + y * .3) * .06 + sh); if (k < .55) { const m = k / .55; r = c1[0] * (.7 + .3 * m); gg = c1[1] * (.7 + .3 * m); b = c1[2] * (.7 + .3 * m); } else { const m = (k - .55) / .45; r = c1[0] + (c2[0] - c1[0]) * m; gg = c1[1] + (c2[1] - c1[1]) * m; b = c1[2] + (c2[2] - c1[2]) * m; } }
        if (sh > .12) { r += 60; gg += 60; b += 50; }
        pix[o] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (gg > 255 ? 255 : gg) << 8 | (r > 255 ? 255 : r); } }
    // loose bits: falling char, cinders on their way to you
    for (const d of debris) { const x = (d.x | 0) - vix, y = (d.y | 0) - viy; if (x >= 0 && y >= 0 && x < vw && y < vh) pix[y * vw + x] = d.l > 1.2 ? 0xff30a0ff : 0xff181c22; }
    const sc = 0xff000000 | 255 << 16 | 235 << 8 | 255, sc2 = 0xff000000 | 90 << 16 | 215 << 8 | 255;
    for (const s of sparks) { const x = (s.x | 0) - vix, y = (s.y | 0) - viy; if (x >= 1 && y >= 1 && x < vw - 1 && y < vh - 1) { const o = y * vw + x; pix[o] = sc; pix[o + ((s.t * 20 | 0) & 1 ? 1 : vw)] = sc2; } }
    bg2.putImageData(img, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(buf, v.x0 - (vfx - vix) * CS, v.y0 - (vfy - viy) * CS, vw * CS, vh * CS);
  }

  /* ---------- drawing the guy and the gun ---------- */
  const toS = (cx, cy) => [K.view.x0 + (cx - vfx) * CS, K.view.y0 + (cy - vfy) * CS];
  const hex = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
  // every upgrade bolts something onto the flamethrower, and it gets bigger with the upgrade's level
  const TIER = [1, 3, 6, 10, 16, 25, 40, 60, 90], tierOf = lv => { let n = 0; while (n < TIER.length && lv >= TIER[n]) n++; return n; };
  function drawGun(g, st, t, fire, up) {
    const u = up || (S ? S.up : [0, 0, 0, 0, 0, 0, 0, 0]), tr = u.map(tierOf), L = GLEN[st], Tk = GTHK[st], top = -Math.ceil(Tk / 2);
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * CS, y * CS, w * CS, h * CS); };
    const fc = FLAMES[S ? S.rb % FLAMES.length : 0], hot = hex(fc[1]), hot2 = hex(fc[2]);
    // FUEL FLOW: a fuel can strapped under the gun, growing into a big drum, with a hose
    if (tr[2]) { const w = 2 + tr[2], h = 1 + Math.ceil(tr[2] / 2), x = st >= 4 ? Math.round(L * .62) - (w >> 1) : Math.max(0, (L >> 1) - (w >> 1)), y = top + Tk + 1 + (st >= 4 ? Math.max(2, Tk * .7 | 0) : 0); R(x, y, w, h, '#2f7a3a'); R(x, y, w, 1, '#52a85c'); R(x + w - 1, y, 1, h, 'rgba(0,0,0,.3)'); if (tr[2] >= 3) R(x + 1, y + (h >> 1), w - 2, 1, '#e3c34a'); R(x - 1, y, 1, 1, '#444'); R(x - 1, top + Tk, 1, 1, '#444'); }
    drawBody(g, st, t, fire);
    // PRESSURE: the barrel grows longer, and gets a gauge on top
    let ml = L; if (tr[1]) { const ext = tr[1] * (st < 4 ? 1 : 2); const eh = Math.max(1, Tk - 2), ey = top + ((Tk - eh) >> 1); R(L, ey, ext, eh, '#5d646c'); R(L, ey, ext, 1, '#9aa3ac'); for (let k = 1; k < ext; k += 3) R(L + k, ey - (eh > 2 ? 1 : 0), 1, eh + (eh > 2 ? 2 : 0), '#c98a3a'); ml = L + ext; if (tr[1] >= 2) { const gx = Math.max(1, L >> 2); R(gx, top - 2, 2, 2, '#ddd'); R(gx + (((t * 3) | 0) & 1), top - 2, 1, 1, '#c33'); } }
    // NOZZLE: a wider, flared mouth
    if (tr[3]) { const f = Math.min(5, tr[3]); R(ml, top - (f >> 1), 1 + (f > 2 ? 1 : 0), Tk + f, '#c98a3a'); R(ml, top - (f >> 1), 1, 1, '#f0c070'); ml += 1 + (f > 2 ? 1 : 0); }
    // HEAT: cooling fins along the barrel that glow hotter with more levels
    if (tr[0]) { const n = Math.min(8, tr[0]), x0 = st >= 4 ? L * .45 : 0, sp = Math.max(1.5, (L - 2 - x0) / (n + 1)), glow = tr[0] >= 4; for (let k = 1; k <= n; k++) { const x = Math.round(x0 + k * sp); R(x, top - 1, 1, Tk + 2, glow ? hot : '#6b6f75'); if (glow) { g.globalAlpha = .5 + .5 * Math.sin(t * 8 + k); R(x, top - 1, 1, 1, hot2); g.globalAlpha = 1; } } }
    // WILDFIRE: a pilot flame dancing at the muzzle
    if (tr[4]) { const h = 1 + Math.min(4, tr[4]), fl = ((t * 14) | 0) & 1; R(ml, top + Tk - 1 - h + fl, 1, h - fl, hot); R(ml, top + Tk - 1 - h + 1, 1, 1, hot2); if (tr[4] >= 4) R(ml + 1, top + Tk - h + fl, 1, h - 1, hot); }
    // SIFTER: a mesh box on the side that catches cinders
    if (tr[5]) { const w = 1 + Math.min(4, tr[5]), x = Math.max(1, L - w - 3), y = top - 1 - Math.ceil(w / 2); R(x, y, w, Math.ceil(w / 2) + 1, '#8a6a3a'); for (let k = 0; k < w; k += 2) R(x + k, y, 1, 1, '#d9b46a'); }
    // MAGNET: a red horseshoe magnet that sparks
    if (tr[7]) { const m = 1 + Math.min(3, tr[7] >> 1), x = Math.max(1, (L >> 1) + 2), y = top - 2 - m; R(x, y, m * 2 + 1, 1, '#c8322a'); R(x, y, 1, m + 1, '#c8322a'); R(x + m * 2, y, 1, m + 1, '#c8322a'); R(x, y + m, 1, 1, '#ddd'); R(x + m * 2, y + m, 1, 1, '#ddd'); if (tr[7] >= 4 && ((t * 6) | 0) % 3 === 0) R(x + m, y + m, 1, 1, '#9fe8ff'); }
  }
  function drawBody(g, st, t, fire) {
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * CS, y * CS, w * CS, h * CS); };
    const fc = FLAMES[S ? S.rb % FLAMES.length : 0], hot = hex(fc[1]), hot2 = hex(fc[2]), L = GLEN[st], Tk = GTHK[st], top = -Math.ceil(Tk / 2);
    if (st === 0) { R(0, 0, 6, 1, '#7a5230'); R(1, 0, 1, 1, '#5e3d22'); R(5, -2, 2, 3, '#9aa3ad'); R(5, -3, 2, 1, '#c33d2e'); R(3, -1, 1, 3, '#e9e2c8'); R(4, 1, 1, 1, '#e9e2c8'); return; }
    if (st === 1) { R(0, -1, 6, 3, '#3f8f8a'); R(0, -1, 6, 1, '#5fb5ae'); R(2, -1, 1, 3, '#e8e0cc'); R(6, -1, 1, 1, '#f2f2f2'); R(6, 0, 1, 1, '#c8c8c8'); R(6, 2, 2, 1, '#9aa3ad'); R(7, 1, 1, 1, '#c33d2e'); R(1, 2, 1, 2, '#6a4a2c'); return; }
    if (st === 2) { R(0, -1, 9, 2, '#8a4f2c'); R(0, -1, 9, 1, '#a9683c'); R(3, -1, 1, 2, '#5c3018'); R(7, -1, 1, 2, '#5c3018'); R(9, -1, 1, 2, '#3a3a3a'); R(-2, 0, 2, 1, '#3b3b3b'); R(-2, 1, 1, 2, '#3b3b3b'); R(1, 1, 1, 2, '#5c3018'); return; }
    if (st === 3) { R(0, -1, 10, 2, '#8a4f2c'); R(0, -1, 10, 1, '#b0713f'); R(10, -2, 1, 4, '#4a4a4a'); R(1, 1, 5, 3, '#a53a2a'); R(1, 1, 5, 1, '#c9543f'); R(6, 2, 1, 1, '#777'); R(2, 4, 1, 2, '#5c3018'); R(-2, 0, 2, 1, '#3b3b3b'); return; }
    // from here on one body is built bigger and stranger at every stage
    const pal = st < 6 ? ['#8d98a3', '#b9c3cc', '#5b646d', '#39414a'] : st < 9 ? ['#59616c', '#8893a0', '#373d46', '#22262d'] : st < 10 ? ['#3a3f4c', '#6d7688', '#232733', '#14161d'] : ['#2a2233', '#e9b93c', '#1a1422', '#0d0a12'];
    const trim = st >= 9 ? '#f0c24a' : '#c98a3a', pulse = .6 + .4 * Math.sin(t * (fire ? 18 : 5));
    const tanks = st >= 8 ? 3 : st >= 6 ? 2 : 1, tl = Math.max(4, L * .32 | 0), th = Math.max(2, Tk * .7 | 0);
    for (let k = 0; k < tanks; k++) { const up = k === 1, tx = 1 + (k === 2 ? tl + 1 : 0), ty = up ? top - th : top + Tk; R(tx, ty, tl, th, k === 1 ? '#3f7fa8' : '#a53a2a'); R(tx, ty, tl, 1, k === 1 ? '#63a6cf' : '#cf5a42'); R(tx + tl - 1, ty, 1, th, 'rgba(0,0,0,.3)'); R(tx + (tl >> 1), up ? ty + th : ty - 1, 1, 1, '#777'); }
    R(-2, top + 1, 2, Math.max(1, Tk - 2), pal[3]); R(2, top + Tk, 2, Math.max(2, Tk * .6 | 0) + (tanks ? th : 0), '#4a3526');
    R(0, top, L, Tk, pal[0]); R(0, top, L, 1, pal[1]); R(0, top + Tk - 1, L, 1, pal[2]);
    for (let x = 3; x < L - 3; x += Math.max(4, L / 6 | 0)) R(x, top, 1, Tk, pal[2]);
    if (st >= 5) for (let x = (L * .45 | 0); x < L - 4; x += 2) R(x, top + 1, 1, Math.max(1, Tk - 3), pal[3]);
    if (st >= 7) { const bars = st >= 8 ? 2 : 1; for (let k = 1; k <= bars; k++) R(L * .55 | 0, top + Math.round(Tk * k / (bars + 1)), L - (L * .55 | 0), 1, pal[3]); }
    if (st >= 8) for (let x = (L * .3 | 0); x < L * .55; x += 2) { g.globalAlpha = pulse; R(x, top - 1, 1, Tk + 2, hot); g.globalAlpha = 1; }
    R(L - 2, top - 1, 2, Tk + 2, pal[3]); R(L, top - (st >= 6 ? 2 : 1), st >= 9 ? 2 : 1, Tk + (st >= 6 ? 4 : 2), trim);
    if (st >= 5) { R(L - 5, top + Tk, 1, 2, '#777'); g.globalAlpha = .7 + .3 * Math.sin(t * 30); R(L - 5, top + Tk + 2, 1, 1, hot2); g.globalAlpha = 1; }
    if (st >= 9) { const cx = L * .28 | 0, cr = Math.max(2, Tk * .32 | 0); R(cx - cr - 1, top + (Tk >> 1) - cr - 1, cr * 2 + 2, cr * 2 + 2, pal[3]); g.globalAlpha = pulse; R(cx - cr, top + (Tk >> 1) - cr, cr * 2, cr * 2, hot); g.globalAlpha = 1; R(cx - cr + 1, top + (Tk >> 1) - cr + 1, Math.max(1, cr), Math.max(1, cr), hot2); }
    if (st >= 10) { for (let k = 0; k < 4; k++) { R(6 + k * 3, top - 2 - k, 3, 2 + k, trim); R(L - 14 + k * 2, top - 1 - k, 2, 1 + k, pal[0]); R(6 + k * 3, top + Tk, 3, 1 + (k >> 1), trim); } R(L + 1, top - 4, 1, 3, trim); R(L + 1, top + Tk + 1, 1, 3, trim); }
    if (st >= 11) { for (let k = 0; k < 6; k++) { const a = t * 2.2 + k * 1.047, ox = L * .5 + Math.cos(a) * L * .42, oy = Math.sin(a) * (Tk * .5 + 6); g.globalAlpha = .55 + .45 * Math.sin(a * 2); R(Math.round(ox), Math.round(oy) - 1, 2, 2, k & 1 ? hot2 : hot); } g.globalAlpha = 1; for (let k = 0; k < 5; k++) R(L - 3 - k * 4, top - 3 - ((k * 3 + (t * 8 | 0)) % 3), 1, 2, hot); }
  }
  function drawGuy(g) {
    const [sx, sy] = toS(P.x, P.y), bob = Math.sin(P.t * 3.2) * 3, st = ST.stage, f = P.face;
    g.save(); g.translate(Math.round(sx), Math.round(sy + bob)); g.imageSmoothingEnabled = false;
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * CS * f - (f < 0 ? w * CS : 0), y * CS, w * CS, h * CS); };
    // little jets under the feet keep him up
    const tj = tierOf(S ? S.up[6] : 0), jf = 1 + ((P.t * 20 | 0) & 1) + (Math.hypot(P.vx, P.vy) > 20 ? 1 : 0) + (tj >> 1); g.globalAlpha = .9; R(-2, 4, 1, jf, '#ffd66b'); R(1, 4, 1, jf, '#ffd66b'); if (tj >= 2) { R(-3, 3, 2, 1, '#8a8f99'); R(1, 3, 2, 1, '#8a8f99'); } if (tj >= 5) { R(-3, 4, 1, jf - 1, '#ff8a2e'); R(2, 4, 1, jf - 1, '#ff8a2e'); } g.globalAlpha = .5; R(-2, 4 + jf, 1, 1, '#ff8a2e'); R(1, 4 + jf, 1, 1, '#ff8a2e'); g.globalAlpha = 1;
    R(-2, 2, 1, 2, '#3a3340'); R(1, 2, 1, 2, '#3a3340'); R(-2, -1, 4, 3, '#f2c84b'); R(-2, 1, 4, 1, '#c99a2e'); R(-3, -1, 1, 2, '#8a8f99');
    R(-2, -4, 4, 3, '#e9e2d0'); R(-1, -3, 3, 1, '#243a4a'); R(1, -3, 1, 1, '#6fd6ff'); R(-2, -5, 4, 1, '#c8452f'); R(-1, -6, 2, 1, '#c8452f');
    g.translate(0, -CS); g.rotate(P.aim); if (Math.cos(P.aim) < 0) g.scale(1, -1);
    g.translate(CS * 1, 0); drawGun(g, st, P.t, P.fire);
    g.restore();
  }

  /* ---------- the shop and the rest of the screen ---------- */
  let NOHUD = false, shop = false, mult = 1, rebArm = 0, note = '', noteT = 0, formT = 0, lastStage = -1, tip = 0;
  const FONT = s => s + "px 'Press Start 2P', monospace";
  const PAN = { x: 220, y: 44, w: 840, h: 632 };
  const txt = (g, s, x, y, size, c, al) => { g.font = FONT(size); g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, x + 2, y + 2); g.fillStyle = c; g.fillText(s, x, y); };
  const box = (g, x, y, w, h, c, e) => { g.fillStyle = e || '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = c; g.fillRect(x, y, w, h); };
  function buyPlan(i) { let lv = S.up[i], sum = 0, n = 0; const lim = mult === 0 ? 1e9 : mult; while (n < lim) { const c = cost(i, lv); if (sum + c > S.c) break; sum += c; lv++; n++; } return [n, n ? sum : cost(i, lv)]; }
  function buy(i) {
    const [n, sum] = buyPlan(i); if (!n) { K.sfx(150, .12, 'sawtooth', .06); return false; }
    S.c -= sum; S.up[i] += n; calc(); K.sfx(520 + i * 40, .07, 'square', .06); K.sfx(780 + i * 40, .09, 'square', .05, 0, .06);
    if (ST.stage !== lastStage) { lastStage = ST.stage; formT = 3.2; K.chime(392, [0, 4, 7, 12, 16]); K.shake(5); } return true;
  }
  function rebirth() {
    const gain = rebGain(); if (!gain) return;
    S.cores += gain; S.rb++; S.c = 0; S.life = 0; S.up = fresh().up; S.seed = 7 + (Math.random() * 1e6 | 0); S.mask = ''; S.x = CX; S.y = CY;
    worldKey = -1; begin(); shop = false; rebArm = 0; note = 'REBORN  +' + gain + ' CORES'; noteT = 4; K.flash('#fff', .9); K.chime(330, [0, 7, 12, 16, 19, 24]); saveNow();
  }
  const statLine = i => { const u = S.up[i]; return i === 0 ? 'x' + fmt(Math.pow(1.2, u) * 100) + '%' : i === 1 ? Math.round(ST.range) + ' reach' + (ST.range >= 240 ? ' MAX +heat' : '') : i === 2 ? Math.round(ST.flow) + '/s' + (ST.flow >= 280 ? ' MAX +heat' : '') : i === 3 ? Math.round(ST.cone * 115) + ' wide' : i === 4 ? '+' + u * 12 + '% spread' : i === 5 ? 'x' + fmt(Math.pow(1.06, u) * 100) + '%' : i === 6 ? Math.round(ST.fly) + ' speed' + (ST.fly >= 230 ? ' MAX' : '') : Math.round(ST.mag) + ' pull' + (ST.mag >= 220 ? ' MAX' : ''); };
  function drawShop(g) {
    const p = PAN; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
    box(g, p.x, p.y, p.w, p.h, '#1d130d', '#ff9a2e'); txt(g, 'UPGRADES', p.x + 24, p.y + 34, 22, '#ffe27a'); txt(g, fmt(S.c), p.x + 300, p.y + 34, 18, '#ffb84a');
    ['x1', 'x10', 'MAX'].forEach((m, k) => { const on = mult === [1, 10, 0][k], x = p.x + 520 + k * 84; box(g, x, p.y + 16, 72, 34, on ? '#ff9a2e' : '#3a261a', '#000'); txt(g, m, x + 36, p.y + 34, 12, on ? '#1d130d' : '#caa27a', 'center'); });
    box(g, p.x + p.w - 56, p.y + 16, 34, 34, '#7a2a1c', '#000'); txt(g, 'X', p.x + p.w - 39, p.y + 34, 14, '#fff', 'center');
    for (let i = 0; i < UP.length; i++) {
      const y = p.y + 70 + i * 54, [n, sum] = buyPlan(i), ok = n > 0; g.fillStyle = i & 1 ? '#241810' : '#2a1c12'; g.fillRect(p.x + 14, y, p.w - 28, 48);
      txt(g, (i + 1) + ' ' + UP[i].n, p.x + 26, y + 16, 13, '#ffe27a'); txt(g, UP[i].d, p.x + 26, y + 36, 9, '#b08e6c');
      txt(g, 'LV ' + S.up[i], p.x + 380, y + 16, 12, '#fff'); txt(g, statLine(i), p.x + 380, y + 36, 9, '#ffb84a');
      box(g, p.x + p.w - 250, y + 6, 224, 36, ok ? '#3d8b37' : '#3a2a22', '#000'); txt(g, (ok && n > 1 ? '+' + n + ' ' : '') + fmt(sum), p.x + p.w - 138, y + 25, 12, ok ? '#fff' : '#8a7566', 'center');
    }
    const ry = p.y + 70 + UP.length * 54 + 6, gain = rebGain(), need = rebReq(); g.fillStyle = '#160d14'; g.fillRect(p.x + 14, ry, p.w - 28, 112);
    txt(g, 'REBIRTH ' + (S.rb + 1), p.x + 26, ry + 20, 14, '#e7a6ff'); txt(g, 'CORES ' + S.cores + '   +' + S.cores * 25 + '% cinders  +' + S.cores * 5 + '% heat', p.x + 26, ry + 44, 8, '#caa6d6');
    txt(g, 'A tougher, richer log. Upgrades start over. New flame: ' + FLN[(S.rb + 1) % FLN.length], p.x + 26, ry + 62, 8, '#9a8aa2');
    const k = Math.min(1, S.life / need); g.fillStyle = '#000'; g.fillRect(p.x + 26, ry + 78, 420, 20); g.fillStyle = gain ? '#c55cff' : '#6a3a8a'; g.fillRect(p.x + 28, ry + 80, 416 * k, 16); txt(g, fmt(S.life) + ' / ' + fmt(need), p.x + 236, ry + 89, 8, '#fff', 'center');
    box(g, p.x + p.w - 330, ry + 62, 304, 40, gain ? (rebArm > 0 ? '#ff4fd0' : '#9a3fd0') : '#2a2030', '#000'); txt(g, gain ? (rebArm > 0 ? 'SURE? TAP AGAIN' : 'REBIRTH +' + gain + ' CORES') : 'NOT YET', p.x + p.w - 178, ry + 83, 11, gain ? '#fff' : '#6a5a72', 'center');
  }
  function shopTap(x, y) {
    const p = PAN; if (x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h || (x > p.x + p.w - 64 && y < p.y + 56)) { shop = false; return; }
    if (y < p.y + 56) { for (let k = 0; k < 3; k++) if (x >= p.x + 516 + k * 84 && x < p.x + 596 + k * 84) { mult = [1, 10, 0][k]; K.sfx(600, .04, 'square', .04); } return; }
    const i = Math.floor((y - p.y - 70) / 54); if (i >= 0 && i < UP.length) { if (x > p.x + p.w - 260) buy(i); return; }
    const ry = p.y + 70 + UP.length * 54 + 6; if (y > ry + 56 && x > p.x + p.w - 340 && rebGain()) { if (rebArm > 0) rebirth(); else { rebArm = 3; K.sfx(440, .1, 'triangle', .08); } }
  }
  const BTN = () => ({ x: K.view.x1 - 250, y: K.view.y0 + 14, w: 236, h: 50 });
  const TC = { on: false, mid: -1, aid: -1, mox: 0, moy: 0, aox: 0, aoy: 0, mx: 0, my: 0, ax: 0, ay: 0 };
  function drawHud(g) {
    const v = K.view, can = UP.reduce((a, u, i) => a + (cost(i, S.up[i]) <= S.c ? 1 : 0), 0), b = BTN();
    const hx = v.x0 + 62 / Math.min(innerWidth / 1280, innerHeight / 720); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(hx, v.y0 + 10, 330, 62); txt(g, fmt(S.c), hx + 14, v.y0 + 32, 20, '#ffb84a'); txt(g, '+' + fmt(rate) + '/s   CORES ' + S.cores, hx + 14, v.y0 + 58, 10, '#caa27a');
    txt(g, ZONES[tierAt(P.x | 0, P.y | 0) - 1], 640, v.y0 + 24, 12, '#e8d2b0', 'center');
    box(g, b.x, b.y, b.w, b.h, can ? '#3d8b37' : '#3a261a', can ? '#b6ff9a' : '#000'); txt(g, 'UPGRADES' + (TC.on ? '' : ' [E]'), b.x + b.w / 2, b.y + 17, 11, '#fff', 'center'); txt(g, can ? can + ' READY' : 'need more cinders', b.x + b.w / 2, b.y + 38, 10, can ? '#d8ffc8' : '#8a7566', 'center');
    if (rebGain()) txt(g, 'REBIRTH READY', b.x + b.w / 2, b.y + 70, 10, (K.t * 3 | 0) & 1 ? '#ff7ae0' : '#fff', 'center');
    // the gun: its name and how far to its next shape
    const st = ST.stage, nx = st < 11 ? GTH[st + 1] : 0, by = v.y1 - 50, bx = TC.on ? 640 - 190 : v.x0 + 16;
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(bx, by - 8, 380, 46); txt(g, GUNS[st], bx + 12, by + 6, 11, '#ffe27a');
    if (nx) { const k = (ST.total - GTH[st]) / (nx - GTH[st]); g.fillStyle = '#000'; g.fillRect(bx + 12, by + 20, 240, 10); g.fillStyle = '#ff9a2e'; g.fillRect(bx + 12, by + 20, 240 * k, 10); txt(g, (nx - ST.total) + ' to next', bx + 262, by + 26, 10, '#caa27a'); } else txt(g, 'FINAL FORM', bx + 12, by + 26, 8, '#ff7ae0');
    if (S.auto && !TC.on) txt(g, 'AUTO FIRE [F]', v.x0 + 16, by - 22, 8, '#ffb84a');
    if (tip < 12 && S.tot < 30) txt(g, TC.on ? 'LEFT THUMB FLOATS  -  RIGHT THUMB BURNS' : 'WASD FLOATS  -  HOLD CLICK TO BURN THE WOOD', 640, v.y1 - 96, 11, '#fff', 'center');
    if (formT > 0) { const a = Math.min(1, formT); g.globalAlpha = a; txt(g, 'NEW FLAMETHROWER', 640, 250, 14, '#fff', 'center'); txt(g, GUNS[st], 640, 290, 26, (K.t * 8 | 0) & 1 ? '#ffe27a' : '#ff9a2e', 'center'); g.globalAlpha = 1; }
    if (noteT > 0) { g.globalAlpha = Math.min(1, noteT); txt(g, note, 640, 200, 22, '#e7a6ff', 'center'); g.globalAlpha = 1; }
    if (TC.on && !shop) { g.lineWidth = 4; for (const [id, ox, oy, dx, dy, c] of [[TC.mid, TC.mox, TC.moy, TC.mx, TC.my, '#fff'], [TC.aid, TC.aox, TC.aoy, TC.ax, TC.ay, '#ff9a2e']]) if (id >= 0) { g.strokeStyle = c; g.globalAlpha = .35; g.beginPath(); g.arc(ox, oy, 70, 0, 7); g.stroke(); g.globalAlpha = .6; g.fillStyle = c; g.beginPath(); g.arc(ox + dx * 70, oy + dy * 70, 26, 0, 7); g.fill(); g.globalAlpha = 1; } }
  }

  /* ---------- the kit's hooks ---------- */
  function begin() {
    loadS();
    if (worldKey !== S.seed) { gen(S.seed, S.mask); worldKey = S.seed; P.x = S.x; P.y = S.y; if (blocked(P.x, P.y)) { P.x = CX; P.y = CY; } cam.x = P.x; cam.y = P.y; }
    P.vx = P.vy = 0; fn = 0; sparks = []; debris = []; bursts.length = 0; bank = 0; rate = 0; calc(); lastStage = ST.stage; K.score = S.burned;
  }
  GAME.reset = () => { begin(); shop = false; IN.down = false; IN.keys = {}; TC.mid = TC.aid = -1; IN.sx = IN.sy = 0; tip = 0; if (K.bot) { H.fill(0); B.fill(0); } };
  GAME.bot = () => { P.aim = -1.2 + Math.sin(K.t * .7) * 1.5; P.fire = Math.sin(K.t * .9) > -.6; };
  GAME.update = dt => {
    if (!S) return;
    if (!K.bot) { P.fire = !shop && (IN.down || IN.tfire || !!S.auto || !!IN.keys.Space); if (!TC.on) { const [sx, sy] = toS(P.x, P.y - 1); P.aim = Math.atan2(IN.my - sy, IN.mx - sx); } else if (TC.aid >= 0 && Math.hypot(TC.ax, TC.ay) > .15) P.aim = Math.atan2(TC.ay, TC.ax); tip += dt; }
    step(Math.min(dt, 1 / 30)); sound(dt);
    formT -= dt; noteT -= dt; rebArm -= dt;
  };
  GAME.draw = g => { if (!S) return; render(g); drawGuy(g); if (!NOHUD && (K.state === 'play' || K.state === 'paused')) { drawHud(g); if (shop) drawShop(g); } };
  const tapUI = (x, y) => { if (shop) { shopTap(x, y); return true; } const b = BTN(); if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h + 30) { shop = true; rebArm = 0; K.sfx(500, .05, 'square', .05); return true; } return false; };
  GAME.down = (x, y, e) => { if (e && e.pointerType === 'touch') return; TC.on = false; IN.mx = x; IN.my = y; if (!tapUI(x, y)) IN.down = true; };
  GAME.move = (x, y, e) => { if (e && e.pointerType === 'touch') return; IN.mx = x; IN.my = y; };
  GAME.up = (x, y, e) => { if (e && e.pointerType === 'touch') return; IN.down = false; };
  GAME.key = (code, d) => {
    IN.keys[code] = d; if (!d) return;
    if (code === 'KeyE' || code === 'KeyU' || code === 'Tab') { shop = !shop; rebArm = 0; }
    else if (code === 'KeyF') { S.auto = S.auto ? 0 : 1; }
    else if (shop && /^Digit[1-8]$/.test(code)) buy(+code.slice(5) - 1);
    else if (shop && code === 'KeyM') mult = mult === 1 ? 10 : mult === 10 ? 0 : 1;
  };
  GAME.esc = () => { if (shop) { shop = false; return true; } return false; };
  // touch: read straight from the screen, two thumbs at once
  const cv2 = document.getElementById('cv'), tw = t => [K.view.x0 + t.clientX / innerWidth * (K.view.x1 - K.view.x0), K.view.y0 + t.clientY / innerHeight * (K.view.y1 - K.view.y0)];
  const stick = (ox, oy, x, y) => { let dx = (x - ox) / 70, dy = (y - oy) / 70; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; } return [dx, dy]; };
  function tStart(e) {
    if (K.state !== 'play') return; e.preventDefault(); TC.on = true; K.audio();
    for (const t of e.changedTouches) { const [x, y] = tw(t); if (tapUI(x, y)) continue; if (x < 640 && TC.mid < 0) { TC.mid = t.identifier; TC.mox = x; TC.moy = y; TC.mx = TC.my = 0; } else if (TC.aid < 0) { TC.aid = t.identifier; TC.aox = x; TC.aoy = y; TC.ax = TC.ay = 0; IN.tfire = true; } }
  }
  function tMove(e) {
    if (K.state !== 'play') return; e.preventDefault();
    for (const t of e.changedTouches) { const [x, y] = tw(t); if (t.identifier === TC.mid) { [TC.mx, TC.my] = stick(TC.mox, TC.moy, x, y); IN.sx = TC.mx; IN.sy = TC.my; } else if (t.identifier === TC.aid) [TC.ax, TC.ay] = stick(TC.aox, TC.aoy, x, y); }
  }
  function tEnd(e) { for (const t of e.changedTouches) { if (t.identifier === TC.mid) { TC.mid = -1; IN.sx = IN.sy = 0; } else if (t.identifier === TC.aid) { TC.aid = -1; IN.tfire = false; } } }
  cv2.addEventListener('touchstart', tStart, { passive: false }); cv2.addEventListener('touchmove', tMove, { passive: false }); cv2.addEventListener('touchend', tEnd); cv2.addEventListener('touchcancel', tEnd);
  GAME.test = { get S() { return S; }, P, ST, IN, T, H, B, HP, cam, calc, buy, rebirth, rebGain, rebReq, step, cost, saveNow, tierAt, GW, GH, drawGun, get shop() { return shop; }, set shop(v) { shop = v; }, get fn() { return fn; }, get burning() { return burning; }, get sparks() { return sparks.length; }, get win() { return [wx0, wy0, wx1, wy1]; }, set stage(v) { ST.stage = v; }, set nohud(v) { NOHUD = v; }, regen() { worldKey = -1; begin(); } };
})();
