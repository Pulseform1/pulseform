// @use mp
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
  const GW = 2816, GH = 1760, CS = 4, N = GW * GH, CX = GW >> 1, CY = GH >> 1, ROCK = 0x80, KNOT = 0x10, GOLD = 0x20, SAP = 0x40, CHEST = 0x08;
  // the log: what each cell is, how much of it is left, how hot it is, how long it keeps burning
  const T = new Uint8Array(N), HP = new Uint8Array(N), H = new Uint8Array(N), B = new Uint8Array(N);
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let rs = 0x2545F491;
  const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return rs >>> 0; };
  const rf = () => rnd() / 4294967296;
  const ZONES = ['SOFT PINE', 'OLD OAK', 'CHERRY HEART', 'DEEP MAHOGANY', 'IRONWOOD', 'BLACK EBONY', 'STONEWOOD'];
  const RINGS = [170, 380, 610, 850, 1100, 1375];
  const WOODC = [[0, 0, 0], [206, 164, 104], [160, 110, 58], [170, 82, 50], [116, 50, 36], [112, 108, 100], [58, 50, 66], [66, 120, 124]];
  // nozzles: bought once, kept through rebirth, one fitted at a time. rate/speed/life/size/dmg scale the spray; pat picks its shape
  const NOZ = [
    { n: 'STANDARD', d: 'A sticky spray of goo', price: 0, rate: 1, spd: 1, life: 1, cone: 1, size: 1, dmg: 1, stick: 1, drill: 1, pat: 'std', visc: 0.55 },
    { n: 'GLOOPER', d: 'Big, slow, heavy globs that stick and melt in', price: 600, rate: .45, spd: .62, life: 1.5, cone: .25, size: 1.9, dmg: 6, stick: 1, drill: 1.6, pat: 'gloop', visc: 1 },
    { n: 'SCATTER', d: 'A wide shower of tiny drops over a big area', price: 2500, rate: 2.5, spd: 1.15, life: .8, cone: 3, size: .5, dmg: .32, stick: .3, drill: 0.65, pat: 'std', visc: 0.1 },
    { n: 'PRESSURE LANCE', d: 'A thin white-hot beam that reaches miles', price: 9000, rate: 2.4, spd: 3.2, life: 1.5, cone: .03, size: .5, dmg: .62, stick: 0, drill: 2.4, pat: 'lance', visc: 0.04 },
    { n: 'MORTAR', d: 'Lobs fat globs that burst into a splash', price: 35000, rate: .24, spd: .95, life: 3, cone: .15, size: 2.4, dmg: 3.2, stick: 0, drill: 0.95, pat: 'mortar', visc: 0.9 },
    { n: 'TWISTER', d: 'Two streams that wind round each other', price: 150000, rate: 1.3, spd: 1.15, life: 1.1, cone: .1, size: .9, dmg: .9, stick: .8, drill: 1.3, pat: 'spiral', visc: 0.5 },
    { n: 'BLASTER', d: 'Kicks out bursts of goo like a shotgun', price: 600000, rate: 1.3, spd: 1.45, life: .85, cone: 1.8, size: 1.1, dmg: 1.9, stick: .9, drill: 1.15, pat: 'burst', visc: 0.4 },
    { n: 'FAN SHEET', d: 'A flat wall of fire that sweeps forward', price: 2.5e6, rate: 2.4, spd: .95, life: .95, cone: 0, size: .8, dmg: .95, stick: .75, drill: 0.9, pat: 'fan', visc: 0.3 },
    { n: 'CLUSTER', d: 'Globs that split into five mid-flight', price: 1e7, rate: .4, spd: 1.1, life: 1.3, cone: .2, size: 1.6, dmg: 1, stick: .9, drill: 1.15, pat: 'cluster', visc: 0.75 },
    { n: 'VORTEX', d: 'Spins three arms of goo out all round you', price: 4e7, rate: 1.7, spd: .9, life: 1.6, cone: .4, size: .9, dmg: 1.1, stick: .8, drill: 1.05, pat: 'vortex', visc: 0.6 },
  ];
  // core perks: bought with cores, kept forever. [name, what it does, max level, cost of level n]
  const PERKS = [
    ['EMBER HEART', '+25% cinders from everything', 20, n => 1 + n],
    ['HOT CORE', '+15% heat: burns tougher wood', 20, n => 1 + n],
    ['HEAD START', 'Every part starts 2 levels up after rebirth', 10, n => 2 + n * 2],
    ['LUCKY', 'More lucky chests and better prizes', 8, n => 2 + n],
    ['KEEP NOZZLES', 'Your nozzles survive rebirth', 1, n => 3],
    ['LONG FUSE', 'Fire keeps burning 15% longer', 6, n => 1 + n],
  ];
  const PAYB = 5, GADD = 0.1;
  const UP = [
    { n: 'BURNER CORE', d: 'Hotter fire, eats tougher wood', c: 10, g: 1.39 },
    { n: 'BARREL', d: 'Longer reach', c: 12, g: 1.46 },
    { n: 'FUEL TANK', d: 'More fire every second', c: 15, g: 1.46 },
    { n: 'NOZZLE', d: 'A wider, fatter spray', c: 40, g: 1.51 },
    { n: 'IGNITER', d: 'Fire spreads by itself', c: 60, g: 1.51 },
    { n: 'ASH SIFTER', d: 'More cinders per block', c: 25, g: 1.46 },
    { n: 'JETPACK', d: 'Float faster', c: 30, g: 1.56 },
    { n: 'MAGNET', d: 'Pulls cinders from further', c: 20, g: 1.56 },
    { n: 'FIRE DRONE', d: 'A little drone squirts goo for you', c: 150, g: 1.56 },
    { n: 'SPARK COIL', d: 'Burnt blocks pop and light their neighbours', c: 300, g: 1.56 },
    { n: 'TWIN BARREL', d: 'A second barrel fires an extra stream', c: 500, g: 1.52 },
    { n: 'AFTERBURNER', d: 'Bigger, hotter blobs of goo', c: 800, g: 1.5 },
    { n: 'INJECTOR', d: 'Stuck goo clings longer and digs deeper', c: 1200, g: 1.5 },
  ];
  const GUNS = ['TAPED LIGHTER', 'SPRAY CAN SPECIAL', 'RUSTY PIPE', 'GARAGE TORCH', 'SHOP BURNER', 'HEAT LANCE', 'TWIN-TANK ROASTER', 'TWIN SCORCHER', 'COIL REACTOR', 'SUN CANNON', 'HOLLOW KING', 'LOG ENDER', 'VOID ENGINE', 'STARFORGE', 'WORLD EATER'];
  const GTH = [0, 4, 10, 20, 34, 52, 75, 105, 140, 158, 190, 240, 295, 345, 395], GLEN = [9, 10, 12, 14, 16, 19, 23, 28, 33, 40, 52, 66, 78, 90, 104], GTHK = [3, 3, 3, 4, 4, 5, 6, 8, 9, 10, 12, 15, 18, 21, 24];
  const FLAMES = [[[130, 24, 0], [255, 122, 14], [255, 224, 96]], [[14, 26, 130], [44, 124, 255], [176, 232, 255]], [[0, 86, 24], [64, 224, 64], [214, 255, 152]], [[66, 0, 116], [184, 64, 255], [242, 194, 255]], [[116, 0, 56], [255, 74, 174], [255, 204, 232]], [[0, 96, 100], [40, 230, 220], [220, 255, 250]], [[120, 70, 0], [255, 190, 30], [255, 250, 196]], [[40, 70, 120], [150, 214, 255], [244, 252, 255]], [[60, 100, 0], [170, 240, 20], [240, 255, 170]], [[130, 20, 40], [255, 110, 60], [255, 214, 120]], [[30, 10, 40], [110, 60, 150], [210, 180, 240]], [[110, 0, 20], [235, 30, 60], [255, 170, 180]], [[120, 50, 0], [255, 150, 0], [255, 226, 140]], [[0, 90, 60], [60, 230, 160], [210, 255, 235]], [[20, 70, 140], [90, 180, 255], [220, 245, 255]], [[70, 40, 120], [170, 130, 255], [235, 225, 255]], [[130, 40, 30], [255, 120, 90], [255, 215, 195]], [[40, 80, 0], [150, 255, 0], [230, 255, 160]], [[120, 20, 90], [255, 110, 210], [255, 215, 245]], [[90, 40, 10], [210, 110, 50], [255, 200, 150]], [[70, 80, 90], [190, 200, 212], [250, 252, 255]], [[5, 10, 50], [50, 70, 200], [160, 190, 255]], [[120, 20, 0], [255, 80, 0], [255, 190, 100]], [[20, 90, 90], [110, 230, 200], [230, 255, 245]], [[60, 0, 50], [160, 40, 140], [240, 170, 230]], [[100, 90, 0], [230, 220, 20], [255, 255, 190]], [[0, 70, 40], [30, 180, 110], [180, 255, 210]], [[90, 10, 0], [220, 60, 0], [255, 160, 40]], [[90, 120, 160], [200, 230, 255], [255, 255, 255]], [[0, 20, 30], [0, 110, 140], [120, 230, 255]], [[150, 0, 60], [255, 70, 150], [255, 240, 200]], null, null, null, null, null];
  const FLN2 = ['ORANGE', 'BLUE', 'GREEN', 'VIOLET', 'PINK', 'TEAL', 'GOLD', 'ICE', 'LIME', 'SUNSET', 'SHADOW', 'RUBY', 'AMBER', 'MINT', 'SKY', 'LAVENDER', 'CORAL', 'TOXIC', 'BUBBLEGUM', 'COPPER', 'SILVER', 'MIDNIGHT', 'BLOOD ORANGE', 'SEAFOAM', 'PLUM', 'SULFUR', 'JADE', 'MAGMA', 'FROST', 'ABYSS', 'CANDY', 'RAINBOW', 'AURORA', 'COSMOS', 'PRISM', 'FIREFLY'], FRARE = [1, 1, 1, 1, 1, 1, 3, 3, 2, 2, 3, 2, 1, 1, 1, 2, 1, 2, 2, 2, 3, 2, 1, 1, 2, 1, 2, 2, 3, 3, 2, 5, 4, 5, 5, 4];
  // the World Eater burns pure red, whatever rebirth colour you are on
  const WE_RED = [[190, 20, 6], [255, 40, 16], [255, 130, 96]];
  const hsl3 = (h, sat) => [hue(h, .32, sat), hue(h, .62, sat), hue(h + 20, .92, sat * .6)];
  const ANIM = (i, t) => { const n = FLN2[i]; if (n === 'RAINBOW') return hsl3(t * 90, 1); if (n === 'AURORA') return hsl3(140 + Math.sin(t * .7) * 70, .9); if (n === 'COSMOS') return hsl3(250 + Math.sin(t * 1.3) * 40, .85);
    if (n === 'PRISM') { const h = (t * 160) % 360; return [hue(h, .35, 1), hue(h + 120, .65, 1), hue(h + 240, .92, .5)]; } return Math.sin(t * 4) > .2 ? [[60, 70, 0], [200, 255, 60], [250, 255, 210]] : [[40, 30, 0], [150, 140, 20], [240, 230, 140]]; };
  const FPAL = i => FLAMES[i] || ANIM(i, K.t);
  const FCOL = () => ST.stage >= 14 ? WE_RED : S && S.fl >= 0 && S.fl < FLAMES.length ? FPAL(S.fl) : FLAMES[S ? S.rb % 6 : 0];
  const FLN = ['ORANGE', 'BLUE', 'GREEN', 'VIOLET', 'PINK', 'TEAL'];

  /* ---------- the save ---------- */
  let S = null, worldKey = -1;
  const fresh = () => ({ fl: -1, fls: [], c: 0, life: 0, tot: 0, burned: 0, up: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], rb: 0, cores: 0, seed: 7 + (Math.random() * 1e6 | 0), x: CX, y: CY, mask: '', auto: 0, bought: 0, skin: 0, seen: 1, noz: [0], nz: 0, perk: [0, 0, 0, 0, 0, 0], zt: 1, pk: '' });
  // NIGHT: the nightmare log, its own save, so normal progress is never touched
  let NIGHT = 0; const SKEY = () => NIGHT ? 'bhN' : 'bh';
  function loadS() { const b = K.save[SKEY()]; S = Object.assign(fresh(), b && typeof b === 'object' ? b : {}); if (!Array.isArray(S.up)) S.up = fresh().up; if (!Array.isArray(S.perk)) S.perk = [0, 0, 0, 0, 0, 0]; while (S.up.length < UP.length) S.up.push(0); if (S.perk[2] > 0) { for (let n = 0; n < S.perk[2]; n++) S.cores += 2 + n * 2; S.perk[2] = 0; } K.save[SKEY()] = S; }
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
    if (!S || K.bot || worldKey < 0 || MODE !== 'main') return;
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
    blob(2080, 3, 7, KNOT, 60); blob(620, 2, 4.5, GOLD, 90); blob(980, 3, 6.5, SAP, 90); blob(Math.round(760 * (1 + .25 * (S && S.perk ? S.perk[3] : 0))), 2.2, 2.6, CHEST, 70); put(CX + 52, CY + 30, 2.4, CHEST); put(CX - 60, CY - 22, 2.4, CHEST);
    POCK = []; for (let k = 0; k < 130; k++) { const px2 = 60 + r() * (GW - 120) | 0, py2 = 60 + r() * (GH - 120) | 0, pr = 9 + r() * 8; if (Math.hypot(px2 - CX, py2 - CY) < 120) continue; POCK.push([px2, py2, pr]);
      for (let y = Math.floor(py2 - pr - 3); y <= py2 + pr + 3; y++) for (let x = Math.floor(px2 - pr - 3); x <= px2 + pr + 3; x++) { const i = y * GW + x, d = Math.hypot((x - px2) * .8, y - py2) + (r() - .5) * 2.4; if (T[i] === ROCK) continue; if (d < pr) T[i] = 0; else if (d < pr + 2.5 && T[i] && r() < .35) T[i] |= GOLD; }
      put(px2, py2 + pr - 1, 2.6, CHEST); put(px2 - pr * .6, py2 + pr * .7, 1.8, CHEST); }
    // two sap pockets and a gold knot close to home, to be found in the first minute
    put(CX + 78, CY - 14, 5, SAP); put(CX - 70, CY + 34, 4.5, SAP); put(CX - 30, CY - 62, 3.5, GOLD);
    HP.fill(255); H.fill(0); B.fill(0);
    if (mask) applyMask(mask);
  }

  /* ---------- what the upgrades do ---------- */
  const F = new Float32Array(256), FBN = new Float32Array(256), FEX = new Float32Array(256), FH = new Float32Array(256), VAL = new Float64Array(256), IGN = new Uint16Array(256), SPR = new Uint16Array(256);
  const ST = { power: .6, range: 34, flow: 18, cone: .09, thick: 1, bt: 40, greed: 1, fly: 70, mag: 16, stage: 0, total: 0 };
  const cost = (i, lv) => Math.ceil(UP[i].c * Math.pow(UP[i].g + GADD, lv));
  const rebReq = () => 6e7 * Math.pow(6, S.rb);
  const rebGain = () => S.life >= rebReq() ? Math.floor(3 * Math.pow(S.life / rebReq(), .25)) : 0;
  function calc() {
    while (S.up.length < UP.length) S.up.push(0);
    const u = S.up, tot = u.reduce((a, b) => a + b, 0); ST.total = tot;
    ST.power = .6 * Math.pow(1.2, u[0]) * Math.pow(1.02, u[1] + u[2] + u[3]) * (1 + .15 * S.perk[1]) * Math.pow(3.7, S.rb || 0);
    ST.range = Math.min(340, 34 + 4.5 * Math.pow(u[1], .85)); ST.flow = Math.min(420, 18 + 2.5 * u[2]);
    ST.cone = Math.min(.5, .08 + .008 * u[3]); ST.thick = 1 + Math.min(3, u[3] / 12 | 0);
    ST.bt = Math.min(250, 70 + 8 * u[4]); const sk = .03 * (1 + .15 * u[4]); ST.chain = u[9] ? Math.min(.1, .008 + u[9] * .003) : 0; ST.cr = 1 + Math.min(2, u[9] / 20 | 0); ST.drone = u[8] || 0;
    ST.greed = Math.pow(1.06, u[5]) * (1 + .25 * S.perk[0]); ST.fly = Math.min(230, 70 + 7 * u[6]); ST.mag = Math.min(220, 16 + 5 * u[7]);
    let st = 0; while (st < GUNS.length - 1 && tot >= GTH[st + 1]) st++; ST.stage = st;
    const wt = Math.pow(4, S.rb) * (NIGHT && MODE === 'main' ? 4 : 1), wv = Math.pow(5, S.rb);
    for (let t = 1; t < 128; t++) {
      const tier = t & 7; if (tier < 1) continue;
      const tough = Math.pow(9, tier - 1) * wt * (t & KNOT ? 3 : 1) * (t & GOLD ? 5 : 1) * (t & SAP ? .3 : 1), f = K.bot ? 0 : ST.power / tough;
      F[t] = f; FBN[t] = Math.min(6, f * 5); FEX[t] = Math.min(.3, f * .5) * (17 / 255); FH[t] = Math.min(12, f * 7); IGN[t] = Math.min(40 + 4 * u[4], f * 200) | 0; const life = Math.max(8, Math.min(ST.bt, 255 / Math.max(.05, FBN[t]))), rep2 = Math.min(.78, .32 + .012 * u[4]) * Math.min(1, f); SPR[t] = Math.min(1200, rep2 * 4096 / life) | 0;
      VAL[t] = Math.pow(PAYB, tier - 1) * wv * (t & CHEST ? 3 : 1) * (t & GOLD ? 12 : 1) * (t & SAP ? 4 : 1) * (t & KNOT ? 2 : 1) * ST.greed;
    }
    buildPal();
  }
  const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const fmt = n => { if (n < 1000) return String(Math.floor(n)); let k = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3)); const v = n / Math.pow(1000, k); return (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUF[k]; };

  /* ---------- the guy, the flames, the cinders ---------- */
  let cease = 0, FRESH = 255, streak = 0, streakT = 0, streakLv = 0, zoneT = 0, zoneMsg = '', zoneSub = '', POCK = [];
  const P = { x: CX, y: CY, vx: 0, vy: 0, aim: 0, fire: false, t: 0, face: 1 };
  const cam = { x: CX, y: CY };
  const VG = 2, VX = 48, VY = 32, VSX = new Float32Array(VX * VG * VY * VG / 2), VSY = new Float32Array(VX * VG * VY * VG / 2), VSN = new Uint16Array(VX * VG * VY * VG / 2);
  const PS = new Int32Array(3072), PK = new Uint8Array(3072), PZ = new Float32Array(3072), PD = new Float32Array(3072), FN = 3072, px = new Float32Array(FN), py = new Float32Array(FN), pvx = new Float32Array(FN), pvy = new Float32Array(FN), pl = new Float32Array(FN), pm = new Float32Array(FN); let fn = 0, emitAcc = 0;
  let sparks = [], debris = [], bursts = [], pops = [], drone = { x: CX, y: CY, cd: 0, a: 0 }, bank = 0, bankX = 0, bankY = 0, rate = 0, rateAcc = 0, rateT = 0, burning = 0;
  const NB = [-1, 1, -GW, GW], NB8 = [-1, 1, -GW, GW, -GW - 1, -GW + 1, GW - 1, GW + 1];
  let wx0 = CX - 200, wx1 = CX + 200, wy0 = CY - 130, wy1 = CY + 130;
  function burnOut(i, t, x, y, wild) {
    T[i] = 0; B[i] = 0; H[i] = 255; S.burned++; if (!wild) { streak += 1; streakT = .7; } bank += wild ? VAL[t] * .12 : VAL[t] * (1 + Math.min(2, streak / 160)); bankX = x; bankY = y;
    if (t & SAP && (rnd() & 7) === 0) bursts.push(x, y);
    if (t & CHEST && !K.bot) chestOpen(x, y);
    if (ST.chain && rf() < ST.chain && pops.length < 240) pops.push(x, y);
    if ((rnd() & 15) === 0 && debris.length < 260) debris.push({ x, y, vx: (rf() - .5) * 30, vy: -rf() * 20, l: 1.5 + rf() * 2, hot: 1 });
  }
  let AGW = null, SMW = null, DTMP = null, DRL = 1, TWA = 3, TWW = .1;
  function hurt(i, t, d) {
    if (t & ROCK) return; let di = d | 0; if (rf() < d - di) di++; if (!di) return;
    const hp = HP[i] - di; if (hp <= 0) burnOut(i, t, i % GW, (i / GW) | 0); else { HP[i] = hp; if (!B[i] && (rnd() & 255) < IGN[t]) B[i] = 255; }
  }
  // a blob hitting wood throws off a couple of droplets and goes 'glorp'
  let glorpT = 0, burstT = 0, vtxK = 0; const steam = [];
  function mortarHit(x, y) {
    const R = 4; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; const j = ((y | 0) + dy) * GW + (x | 0) + dx, tj = T[j]; if (tj && tj < ROCK) { hurt(j, tj, FH[tj] * 1.4); if (!B[j] && F[tj] > .004 && rf() < .3) B[j] = 255; } else if (!tj && H[j] < 250) H[j] = 250; }
    for (let k = 0; k < 10 && fn < FN; k++) { const a = rf() * 6.283, v = 30 + rf() * 60; px[fn] = x; py[fn] = y; pvx[fn] = Math.cos(a) * v; pvy[fn] = Math.sin(a) * v - 25; pl[fn] = pm[fn] = .4 + rf() * .3; PS[fn] = 0; PK[fn] = 1; PZ[fn] = 1; PD[fn] = .8; fn++; }
    if (!K.bot) { K.sfx(90, .2, 'sawtooth', .07, -50); K.noise(.12, .08, 300); } K.shake(2);
  }
  function splat(x, y, vx, vy) {
    const sp = Math.hypot(vx, vy) || 1; for (let k = 0; k < 2 && fn < FN; k++) { const a = Math.atan2(-vy, -vx) + (rf() - .5) * 2.2, v = 20 + rf() * 50; px[fn] = x; py[fn] = y; pvx[fn] = Math.cos(a) * v; pvy[fn] = Math.sin(a) * v - 15; pl[fn] = pm[fn] = .25 + rf() * .3; PS[fn] = 0; PK[fn] = 1; PZ[fn] = .8; PD[fn] = .5; fn++; }
    if (glorpT <= 0 && !K.bot) { glorpT = .06 + rf() * .06; K.sfx(150 + rf() * 120, .1, 'sine', .07, -90 - rf() * 60); }
  }
  function burst(x, y) {
    const R = 7;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; const i = (y + dy) * GW + x + dx, t = T[i]; if (!t) H[i] = 255; else if (!(t & ROCK)) { if (F[t] > .01) B[i] = Math.max(B[i], 120); hurt(i, t, F[t] * 120); } }
    for (let k = 0; k < 26 && fn < FN; k++) { const a = rf() * 6.283, sp = 40 + rf() * 90; px[fn] = x; py[fn] = y; pvx[fn] = Math.cos(a) * sp; pvy[fn] = Math.sin(a) * sp; pl[fn] = pm[fn] = .35 + rf() * .4; PS[fn] = 0; PK[fn] = 0; PZ[fn] = 1; PD[fn] = 1; fn++; }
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
    cease = P.fire ? 0 : cease + dt; FRESH = cease < 1 ? 255 : Math.max(2, (150 * (1 - cease / (9 * (1 + .15 * S.perk[5])))) | 0);
    const firing = P.fire, st = ST.stage, ca = Math.cos(P.aim), sa = Math.sin(P.aim);
    if (firing && !(st < 2 && Math.sin(P.t * 23) + Math.sin(P.t * 7.3) < -.7)) {
      const N = NOZ[S.nz] || NOZ[0]; emitAcc += ST.flow * 2.5 * N.rate * (1 + st * .05) * dt; let mzx = P.x, mzy = P.y - 1, gl = GLEN[st] + 1;
      for (let s = 1; s <= gl; s++) { if (solid(P.x + ca * s, P.y - 1 + sa * s)) break; mzx = P.x + ca * s; mzy = P.y - 1 + sa * s; }
      const G2 = 1 + st * .07 + S.up[11] * .06, sp = (80 + ST.range * 1.7) * N.spd * (1 + st * .02), life = ST.range / (80 + ST.range * 1.7) * 1.25 * N.life * (1 + st * .03), cone = (ST.cone * 1.8 + .2 + st * .012) * N.cone, pat = N.pat, mw = GTHK[st] * .5, twin = Math.min(.9, S.up[10] ? .12 + S.up[10] * .03 : 0), heatK = 1 + S.up[11] * .03;
      const put = (x, y, a, v, k, lf, z, dm, nt) => { if (fn >= FN) return; if (!nt && pat !== 'vortex' && mw > .6) { const o = (rf() - .5) * 2 * mw; x -= sa * o; y += ca * o; } z *= G2; dm *= heatK; if (!nt && twin && rf() < twin && fn + 1 < FN) put(x - sa * (mw + 2), y + ca * (mw + 2), a, v, k, lf, z / G2, dm / heatK, 1); px[fn] = x; py[fn] = y; pvx[fn] = Math.cos(a) * v + P.vx * .5; pvy[fn] = Math.sin(a) * v + P.vy * .5; PS[fn] = 0; PK[fn] = k; pl[fn] = pm[fn] = lf; PZ[fn] = z; PD[fn] = dm; fn++; };
      if (pat === 'burst') { burstT -= dt; if (burstT <= 0) { burstT = .26; const n = Math.min(40, 8 + ST.flow * .2); for (let k = 0; k < n; k++) put(mzx, mzy, P.aim + (rf() + rf() - 1) * cone, sp * (.7 + rf() * .6), 0, life * (.7 + rf() * .5), N.size, N.dmg * 2.2); kick = 1; K.sfx(120, .08, 'sawtooth', .05, -60); } emitAcc = 0; }
      while (emitAcc >= 1 && fn < FN) { emitAcc -= 1; const jit = (rf() + rf() - 1) * cone, v = sp * (pat === 'lance' ? .97 + rf() * .06 : .8 + rf() * .4), lf = life * (.75 + rf() * .5);
        if (pat === 'spiral') { TWA = 2 + mw * 1.6 + st * .5; TWW = 6.283 / (60 + mw * 5); const z2 = N.size * .75 / Math.sqrt(G2); put(mzx, mzy, P.aim + jit * .25, v, 7, lf, z2, N.dmg, 1); put(mzx, mzy, P.aim + jit * .25, v, 8, lf, z2, N.dmg, 1); }
        else if (pat === 'fan') { const off = (rf() - .5) * (10 + ST.thick * 5); put(mzx - sa * off, mzy + ca * off, P.aim, v, 0, lf, N.size, N.dmg); }
        else if (pat === 'vortex') { vtxK = (vtxK + 1) % 3; put(P.x, P.y - 1, P.aim + P.t * 4 + vtxK * 2.094 + jit * .1, v * 1.15, 5, lf * 1.6, N.size, N.dmg); }
        else put(mzx + (rf() - .5) * .6, mzy + (rf() - .5) * .6, P.aim + jit, v, pat === 'gloop' ? 4 : pat === 'lance' ? 6 : pat === 'mortar' ? 2 : pat === 'cluster' ? 3 : 0, lf, N.size * (pat === 'std' ? .85 + rf() * .3 : 1), N.dmg); }
      if (emitAcc > 8) emitAcc = 8;
      P.vx -= ca * dt * (8 + st * 3); P.vy -= sa * dt * (8 + st * 3);
    }
    // the fired flame is a burning liquid: it arcs, splashes on wood, runs along it and drips, and leaves heat that rises as flame
    DRL = (NOZ[S.nz] || NOZ[0]).drill || 1;
    const th = ST.thick, gx0 = (cam.x | 0) - VG * 2 * VX, gy0 = (cam.y | 0) - VG * 2 * VY, VI = (NOZ[S.nz] || NOZ[0]).visc, vk = Math.min(1, dt * (3 + 30 * VI)), dg = 1 - (.008 + .035 * VI);
    VSX.fill(0); VSY.fill(0); VSN.fill(0);
    for (let q = 0; q < fn; q++) { const gx = (px[q] - gx0) >> 2, gy = (py[q] - gy0) >> 2; if (gx >= 0 && gy >= 0 && gx < VX * VG && gy < VY * VG) { const k = (gy >> 1) * VX * VG + (gx >> 1); VSX[k] += pvx[q]; VSY[k] += pvy[q]; VSN[k]++; } }
    for (let q = fn - 1; q >= 0; q--) {
      let l = pl[q] - dt; if (l <= 0) { fn--; px[q] = px[fn]; py[q] = py[fn]; pvx[q] = pvx[fn]; pvy[q] = pvy[fn]; pl[q] = pl[fn]; pm[q] = pm[fn]; PS[q] = PS[fn]; PK[q] = PK[fn]; PZ[q] = PZ[fn]; PD[q] = PD[fn]; continue; }
      // stuck goo: clings to the wood and keeps eating it; when the wood under it is gone it oozes on into the hole
      if (PS[q]) { const c = PS[q] - 1, tc = T[c]; if (tc && tc < ROCK) { if (!B[c] && rf() < .06) B[c] = 170; hurt(c, tc, FH[tc] * .05 * (PD[q] || 1) * (1 + S.up[12] * .05) * DRL); if (rf() < .015 && steam.length < 160) steam.push(px[q], py[q] - 1, 1); } else if (!tc) { let nc = -1; for (const o of [GW, -1, 1, -GW, GW - 1, GW + 1, -GW - 1, -GW + 1, 2 * GW, -2, 2, -2 * GW]) { const t2 = T[c + o]; if (t2 && t2 < ROCK) { nc = c + o; break; } } if (nc >= 0) { PS[q] = nc + 1; px[q] += ((nc % GW) - (c % GW)) * .5; py[q] += (((nc / GW) | 0) - ((c / GW) | 0)) * .5; } else { PS[q] = 0; pvx[q] = pvy[q] = 0; } } else PS[q] = 0; pl[q] = l; const cx = px[q] | 0, cy = py[q] | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = (cy + dy) * GW + cx + dx; if (!T[j] && H[j] < 200) H[j] = 200; } continue; }
      const kq = PK[q]; if (kq === 3 && pm[q] - l > .32) { for (let m = 0; m < 5 && fn < FN; m++) { const a = Math.atan2(pvy[q], pvx[q]) + (m - 2) * .28, v = Math.hypot(pvx[q], pvy[q]) * .9; px[fn] = px[q]; py[fn] = py[q]; pvx[fn] = Math.cos(a) * v; pvy[fn] = Math.sin(a) * v; PS[fn] = 0; PK[fn] = 0; pl[fn] = pm[fn] = .5 + rf() * .3; PZ[fn] = 1; PD[fn] = 1.1; fn++; } l = 0; pl[q] = -1; continue; }
      if (kq < 6) { const gx = (px[q] - gx0) >> 2, gy = (py[q] - gy0) >> 2; if (gx >= 0 && gy >= 0 && gx < VX * VG && gy < VY * VG) { const k = (gy >> 1) * VX * VG + (gx >> 1), n = VSN[k]; if (n > 1) { pvx[q] += (VSX[k] / n - pvx[q]) * vk; pvy[q] += (VSY[k] / n - pvy[q]) * vk; } } }
      if (kq === 1) { pvx[q] *= .99; pvy[q] = pvy[q] * .99 + 150 * dt; } else if (kq === 2) { pvx[q] *= .995; pvy[q] = pvy[q] * .995 + 130 * dt; } else if (kq === 4) { pvx[q] *= .975; pvy[q] = pvy[q] * .975 + 45 * dt; } else if (kq === 6) { pvx[q] *= .997; pvy[q] *= .997; } else if (kq === 5) { const c = Math.cos(1.1 * dt), s2 = Math.sin(1.1 * dt), vx = pvx[q]; pvx[q] = (vx * c - pvy[q] * s2) * .99; pvy[q] = (vx * s2 + pvy[q] * c) * .99; } else { pvx[q] *= dg; pvy[q] = pvy[q] * dg - 8 * dt; }
      if (kq === 7 || kq === 8) { const vv = Math.hypot(pvx[q], pvy[q]) || 1, ag = pm[q] - l, w2 = TWW * vv, lat = TWA * w2 * Math.cos(ag * w2 + (kq === 8 ? Math.PI : 0)) * Math.min(1, ag * 6 + .3) * dt, nx2 = px[q] - pvy[q] / vv * lat, ny2 = py[q] + pvx[q] / vv * lat; if (!T[(ny2 | 0) * GW + (nx2 | 0)]) { px[q] = nx2; py[q] = ny2; } }
      const sub = Math.abs(pvx[q]) + Math.abs(pvy[q]) > 110 ? 3 : 1, sdt = dt / sub; let x = px[q], y = py[q];
      for (let s = 0; s < sub; s++) {
        let ax = x + pvx[q] * sdt, ay = y + pvy[q] * sdt; const ci = (ay | 0) * GW + (ax | 0), t = T[ci];
        if (t) { hurt(ci, t, FH[t] * .8 * (PD[q] || 1) * DRL); l -= dt * .3; if (kq === 2) { mortarHit(x, y); l = 0; break; } if (kq === 6) { l -= dt * 2; } if ((kq === 0 || kq === 3 || kq === 4 || kq === 5 || kq === 7 || kq === 8) && t < ROCK && rf() < (.5 - fn / 3000) * ((NOZ[S.nz] || NOZ[0]).stick) * (.25 + .9 * VI)) { PS[q] = ci + 1; l = Math.max(l, (fn < 2200 ? 3.4 + rf() * 2.2 : 1.6 + rf()) * (1 + S.up[12] * .08)); pm[q] = Math.max(pm[q], l); splat(x, y, pvx[q], pvy[q]); pvx[q] = pvy[q] = 0; break; } if (!T[(y | 0) * GW + (ax | 0)]) { ay = y; pvy[q] = 0; pvx[q] *= .6; } else if (!T[(ay | 0) * GW + (x | 0)]) { ax = x; pvx[q] = 0; pvy[q] *= .6; } else { ax = x; ay = y; pvx[q] *= .15; pvy[q] *= .15; } }
        x = ax; y = ay;
      }
      px[q] = x; py[q] = y; pl[q] = l; const hv = 120 + 135 * (l / pm[q]), cx = x | 0, cy = y | 0, tr = th + 1;
      for (let dy = -tr; dy <= tr; dy++) for (let dx = -tr; dx <= tr; dx++) { const j = (cy + dy) * GW + cx + dx, v = hv - (dx * dx + dy * dy) * 14; if (!T[j] && H[j] < v) H[j] = v; }
    }
    const hw = (vw || 322) >> 1, hh = (vh || 182) >> 1; wx0 = Math.max(1, (cam.x | 0) - hw - 46); wx1 = Math.min(GW - 2, (cam.x | 0) + hw + 46); wy0 = Math.max(1, (cam.y | 0) - hh - 46); wy1 = Math.min(GH - 2, (cam.y | 0) + hh + 46);
    // the heat grid, over what is on screen and a little past it: heat rises and flickers, wood near it chars, catches and spreads
    let r = rs, nb = 0; const DECP = Math.max(3, Math.round(6 / (1 + .15 * S.perk[5])));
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
            if (hp <= 0) burnOut(i, t, x, y, 1);
            else { HP[i] = hp; if (b === 1) H[i] = 1; const nb = ((r >>> 14) & 15) < DECP ? b - 1 : b; B[i] = nb; const up = ((r >>> 27) & 3) === 0, n = up ? i - GW + ((r >>> 25) & 1 ? 1 : -1) * ((r >>> 24) & 1) : i + NB8[(r >>> 20) & 7], tn = T[n]; if (tn && tn < ROCK && !B[n] && H[n] === 0 && ((r >>> 4) & 4095) < SPR[tn]) B[n] = nb > 1 ? nb - 1 : 0; if (T[i - GW] === 0 && H[i - GW] < 200) H[i - GW] = 200; }
          } else {
            const hn = H[i + NB[r & 3]];
            if (hn > 96 && T[i + NB[r & 3]] === 0) { const d = FEX[t] * hn; let di = d | 0; if (((r >>> 9) & 1023) < (d - di) * 1024) di++; if (di) { const hp = HP[i] - di; if (hp <= 0) burnOut(i, t, x, y); else { HP[i] = hp; if (H[i] === 0 && ((r >>> 20) & 2047) < IGN[t]) B[i] = FRESH; } } }
          }
        }
      }
    }
    rs = r || 1; burning = nb;
    for (let k = 0; k < bursts.length && k < 12; k += 2) burst(bursts[k], bursts[k + 1]); bursts.length = 0;
    for (let k = 0; k < pops.length && k < 60; k += 2) { const x = pops[k], y = pops[k + 1], R = ST.cr; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; const j = (y + dy) * GW + x + dx, tj = T[j]; if (tj && tj < ROCK && !B[j] && F[tj] > .004 && rf() < .45) B[j] = FRESH; else if (!tj && H[j] < 240) H[j] = 240; }
      if (debris.length < 300) for (let m = 0; m < 3; m++) debris.push({ x, y, vx: (rf() - .5) * 70, vy: (rf() - .5) * 70 - 10, l: .4 + rf() * .4, hot: 1 }); if (!K.bot && rf() < .3) K.sfx(1400 + rf() * 800, .03, 'square', .025); }
    pops.length = 0;
    // the fire drone: orbits you and squirts blobs of goo at the nearest wood
    if (ST.drone && !K.bot) { const d = drone; d.a += dt * 1.6; const tx = P.x + Math.cos(d.a) * 12, ty = P.y - 8 + Math.sin(d.a * 2) * 3; d.x += (tx - d.x) * Math.min(1, dt * 6); d.y += (ty - d.y) * Math.min(1, dt * 6); d.cd -= dt;
      if (d.cd <= 0) { d.cd = 1 / (1.2 + ST.drone * .25); let best = 1e9, ba = 0; const rr = 40 + Math.min(120, ST.drone * 3); for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, ca2 = Math.cos(a), sa2 = Math.sin(a); for (let q = 3; q < rr; q += 2) { const tq = T[((d.y + sa2 * q) | 0) * GW + ((d.x + ca2 * q) | 0)]; if (tq) { if (tq < ROCK && F[tq] > .004 && q < best) { best = q; ba = a; } break; } } }
        if (best < 1e9) { d.aim = ba; const nb2 = 4 + Math.min(20, ST.drone >> 1), sp2 = 120 + Math.min(120, ST.drone * 2); for (let k = 0; k < nb2 && fn < FN; k++) { const a = ba + (rf() - .5) * .3, v = sp2 * (.85 + rf() * .3); px[fn] = d.x; py[fn] = d.y; pvx[fn] = Math.cos(a) * v; pvy[fn] = Math.sin(a) * v; pl[fn] = pm[fn] = best / v * 1.4 + .2; PS[fn] = 0; PK[fn] = 0; PZ[fn] = 1; PD[fn] = 1; fn++; } if (!K.bot && rf() < .5) K.sfx(300 + rf() * 100, .05, 'sine', .03, -100); } } }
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
    streakT -= dt; if (streakT <= 0) streak = Math.max(0, streak - dt * 260); const sl = Math.floor(Math.min(2, streak / 160) * 2); if (sl > streakLv) { K.chime(440 + sl * 110, [0, 7, 12]); note = 'STREAK x' + (1 + sl / 2).toFixed(1); noteT = 1.4; } streakLv = sl;
    if (!K.bot && MODE === 'main') { const zt = tierAt(P.x | 0, P.y | 0); if (zt > (S.zt || 1)) { S.zt = zt; frenzyT = Math.max(frenzyT, 15); zoneMsg = ZONES[zt - 1]; zoneSub = 'Pays ' + Math.pow(PAYB, zt - 1) + 'x  -  ZONE BONUS: x3 CINDERS 15s'; zoneT = 3.5; K.chime(262, [0, 4, 7, 12, 16]); K.shake(6); }
      for (let k = 0; k < POCK.length; k++) { const q = POCK[k]; if (Math.hypot(P.x - q[0], P.y - q[1]) < q[2] - 2 && S.pk.indexOf('|' + k + '|') < 0) { S.pk += '|' + k + '|'; zoneMsg = 'CAVE FOUND!'; zoneSub = 'Treasure is buried in the floor'; zoneT = 3; K.chime(523, [0, 5, 9, 12]); earn(Math.max(rate * 10, VAL[tierAt(q[0], q[1])] * 40)); } } }
    zoneT -= dt; glorpT -= dt; for (let k = steam.length - 3; k >= 0; k -= 3) { steam[k + 2] -= dt * .9; steam[k + 1] -= dt * 14; steam[k] += Math.sin(steam[k + 1] * .3) * dt * 6; if (steam[k + 2] <= 0) steam.splice(k, 3); }
    rateT += dt; if (rateT >= .5) { rate += (rateAcc / rateT - rate) * .35; rateAcc = 0; rateT = 0; }
    saveT += dt; if (saveT > 12) { saveT = 0; saveNow(); }
    // the view follows, leaning toward where you aim
    const tx = P.x + ca * 22, ty = P.y + sa * 14, ck = Math.min(1, dt * 4); cam.x += (tx - cam.x) * ck; cam.y += (ty - cam.y) * ck;
  }
  function earn(v) { if (frenzyT > 0) v *= 3; S.c += v; S.life += v; S.tot += v; rateAcc += v; }
  // a lucky chest: the rest of it turns to plain wood, then a slot-machine reel spins and lands on a random prize
  let frenzyT = 0, reel = null; const PRIZES = [['CINDER POUCH', 45, '#ffb84a'], ['FREE UPGRADES', 20, '#b6ff9a'], ['FRENZY x3', 15, '#ff7ae0'], ['FIREBALL', 10, '#ff8a2e'], ['JACKPOT', 7, '#ffe27a'], ['+1 CORE', 3, '#e7a6ff']];
  let gunT = 0, rushSt = -1;
  function cinderRush() { frenzyT = Math.max(frenzyT, 25); gunT = 60; let made = 0;
    for (let k = 0; k < 40 && made < 3; k++) { const a = rf() * 6.283, d = 16 + rf() * 30, cx = (P.x + Math.cos(a) * d) | 0, cy = (P.y + Math.sin(a) * d) | 0, t0 = T[cy * GW + cx]; if (!t0 || t0 & ROCK || t0 & CHEST) continue;
      for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) { const i = y * GW + x, t = T[i]; if (t && t < 8 && (x - cx) * (x - cx) + (y - cy) * (y - cy) <= 6) T[i] = t | CHEST; } made++; }
    zoneMsg = 'CINDER RUSH!'; zoneSub = 'x3 cinders for 25s and ' + made + ' chests nearby'; zoneT = 3.5; K.chime(523, [0, 4, 7, 12, 16, 19]); K.shake(5); K.flash('#ffe27a', .25); }
  function chestOpen(x, y) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const j = (y + dy) * GW + x + dx; if (T[j] & CHEST && T[j] < ROCK) T[j] &= ~CHEST; }
    let r = rf() * 100, k = 0; r += (100 - r) * .07 * S.perk[3]; while (k < PRIZES.length - 1 && r >= PRIZES[k][1]) { r -= PRIZES[k][1]; k++; }
    reel = { k, t: 0, x, y, shown: 0, done: 0 }; K.sfx(660, .08, 'square', .06); K.burst(640, 120, ['#ffe27a', '#fff'], 16, 300, { square: true, size: 7, life: .5 });
  }
  function prize(k, x, y) {
    const base = Math.max(rate * 30, VAL[tierAt(x, y)] * 150) * (.6 + rf() * .8);
    if (k === 0) { earn(base); note = '+' + fmt(base) + ' CINDERS'; }
    else if (k === 1) { const i = (rf() * UP.length) | 0, n = 1 + ((rf() * 3) | 0); S.up[i] += n; calc(); hlI = i; hlT = 2; note = UP[i].n + ' +' + n + ' FREE'; }
    else if (k === 2) { frenzyT = 20; note = 'FRENZY! x3 CINDERS 20s'; }
    else if (k === 3) { const R = 11; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (dx * dx + dy * dy > R * R) continue; const j = (y + dy) * GW + x + dx, tj = T[j]; if (tj && tj < ROCK) { hurt(j, tj, FH[tj] * 4); if (!B[j] && F[tj] > .004) B[j] = 255; } else if (!tj && j > 0 && j < N) H[j] = 255; } K.shake(12); boom(); note = 'FIREBALL!'; }
    else if (k === 4) { earn(base * 6); for (let m = 0; m < 3; m++) { const i = (rf() * UP.length) | 0; S.up[i]++; } calc(); note = 'JACKPOT! +' + fmt(base * 6); K.flash('#ffe27a', .5); }
    else { S.cores++; calc(); note = 'A FREE CORE!'; }
    noteT = 3; K.chime(523, k >= 4 ? [0, 4, 7, 12, 16, 19, 24] : [0, 4, 7, 12]); K.burst(640, 140, [PRIZES[k][2], '#fff'], 30, 420, { square: true, size: 8, life: .7 }); saveNow();
  }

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
  let buf2 = null, bg3 = null, img2 = null, pix2 = null, f2x = 0, f2y = 0, f2w = 0, f2h = 0, p2x = 0, p2y = 0, p2w = 0, p2h = 0;
  let DEN = null, buf = null, bg2 = null, img = null, pix = null, LG = null, LT = null, LW = 0, LH = 0;
  const FR = new Uint8Array(256), FG = new Uint8Array(256), FB = new Uint8Array(256), FA = new Uint16Array(256);
  const WR = new Uint8Array(1024), WG = new Uint8Array(1024), WB = new Uint8Array(1024), WAV = new Int8Array(GW);
  for (let x = 0; x < GW; x++) WAV[x] = Math.round(Math.sin(x * .021) * 5 + Math.sin(x * .0057 + 2) * 9 + Math.sin(x * .13) * 1.2);
  function buildPal() {
    const fc = FCOL();
    for (let h = 0; h < 256; h++) {
      if (h < 56) { const k = h / 56; FR[h] = 60 + fc[0][0] * .3 * k; FG[h] = 56 + fc[0][1] * .3 * k; FB[h] = 58 + fc[0][2] * .3 * k; FA[h] = k * 120; }
      else { const k = (h - 56) / 199, a = k < .33 ? 0 : k < .7 ? 1 : 2, kk = k < .33 ? k / .33 : k < .7 ? (k - .33) / .37 : (k - .7) / .3, c0 = a === 0 ? [70, 62, 60] : fc[a - 1], c1 = a === 2 ? [255, 255, 240] : fc[a]; FR[h] = c0[0] + (c1[0] - c0[0]) * kk; FG[h] = c0[1] + (c1[1] - c0[1]) * kk; FB[h] = c0[2] + (c1[2] - c0[2]) * kk; FA[h] = 120 + Math.min(1, k * 2.4) * 136; }
    }
    for (let t = 0; t < 256; t++) for (let s = 0; s < 4; s++) {
      let c = t === ROCK ? [44, 44, 52] : WOODC[t & 15 & 7] || [0, 0, 0], m = [1, .88, .76, 1.1][s];
      if (t !== ROCK) { if (t & KNOT) c = [c[0] * .62, c[1] * .58, c[2] * .56]; if (t & GOLD) { c = [250, 200, 60]; m = [1, .8, 1.15, .9][s]; } if (t & CHEST) { c = [s === 1 ? 230 : 120, s === 1 ? 180 : 70, s === 1 ? 60 : 30]; m = 1; } if (t & SAP) { c = [240, 150, 30]; m = [1, 1.2, .85, 1.05][s]; } }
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
    const plx = P.x - vix, ply = P.y - viy, PR = 1 / (96 * 96), fc = FCOL()[1], lr = fc[0] / 255 * .5 + .5, lg = fc[1] / 255 * .5 + .5, lb = fc[2] / 255 * .5 + .5;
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
          if (t & (GOLD | SAP | CHEST)) { const gl = .25 + .12 * Math.sin(K.t * 3 + wx * .7 + wy); r += WR[k] * gl; gg += WG[k] * gl; b += WB[k] * gl * .6; }
          if (B[i]) { const a = 120 + (h & 127); r += (FR[h] - r) * a >> 8; gg += (FG[h] - gg) * a >> 8; b += (FB[h] - b) * a >> 8; }
        }
        pix[o] = 0xff000000 | (b > 255 ? 255 : b) << 16 | (gg > 255 ? 255 : gg) << 8 | (r > 255 ? 255 : r);
      }
    }
    // the burning fuel as one thick gooey mass: drops pile into a density map; past a threshold it is filled, hot in the middle, dark at the rim
    if (!DEN || DEN.length !== vw * vh) { DEN = new Uint8Array(vw * vh); AGW = new Float32Array(vw * vh); SMW = new Float32Array(vw * vh); } else { DEN.fill(0); AGW.fill(0); SMW.fill(0); }
    { const FK = Math.max(0, 1 - ST.stage / 10), VR2 = (NOZ[S.nz] || NOZ[0]).visc * (1 - .5 * FK), rad = Math.max(1, Math.round((2 + VR2 * 2 + Math.min(3, ST.thick)) * (1 - .35 * FK))), K2 = rad * rad, TH0 = 50 - VR2 * 12, TH1 = TH0 + 12; let mnx = vw, mny = vh, mxx = 0, mxy = 0;
      for (let q = 0; q < fn; q++) { const x = (px[q] | 0) - vix, y = (py[q] | 0) - viy; const r3 = Math.max(1, Math.min(14, Math.round(rad * (PZ[q] || 1)))), K3 = r3 * r3; if (x < r3 || y < r3 || x >= vw - r3 || y >= vh - r3) continue; const amp = PS[q] ? 34 + 50 * (pl[q] / pm[q]) : ((PK[q] === 6 ? 70 : 0) + (PK[q] ? 22 : 34) + 40 * (pl[q] / pm[q])) * (1 - .3 * FK);
        const AGq = PS[q] ? .62 + .1 * Math.sin(K.t * 5 + q) : Math.min(1, 1 - pl[q] / pm[q]); if (x - r3 < mnx) mnx = x - r3; if (x + r3 > mxx) mxx = x + r3; if (y - r3 < mny) mny = y - r3; if (y + r3 > mxy) mxy = y + r3;
        for (let dy = -r3; dy <= r3; dy++) { const o = (y + dy) * vw + x; for (let dx = -r3; dx <= r3; dx++) { const d2 = dx * dx + dy * dy; if (d2 > K3) continue; const w2 = amp * (1 - d2 / (K3 + 1)), v = DEN[o + dx] + w2; DEN[o + dx] = v > 255 ? 255 : v; AGW[o + dx] += w2 * AGq; SMW[o + dx] += w2; } } }
      // melt the drops together: a soft blur over the goo so stuck drops read as one mass, not scales
      { const bx0 = Math.max(1, mnx - 1), bx1 = Math.min(vw - 2, mxx + 1), by0 = Math.max(1, mny - 1), by1 = Math.min(vh - 2, mxy + 1), bw = bx1 - bx0 + 1;
        if (bw > 2 && by1 > by0) { if (!DTMP || DTMP.length < bw * 3) DTMP = new Uint16Array(bw * 3 + 64);
          for (let y = by0; y <= by1; y++) { const o = y * vw; for (let x = bx0; x <= bx1; x++) DTMP[x - bx0] = DEN[o + x - 1] + 2 * DEN[o + x] + DEN[o + x + 1]; for (let x = bx0; x <= bx1; x++) DEN[o + x] = DTMP[x - bx0] >> 2; }
          for (let x = bx0; x <= bx1; x++) { let a0 = DEN[(by0 - 1) * vw + x], a1 = DEN[by0 * vw + x]; for (let y = by0; y <= by1; y++) { const a2 = DEN[(y + 1) * vw + x]; DEN[y * vw + x] = (a0 + 2 * a1 + a2) >> 2; a0 = a1; a1 = a2; } } } }
      // the flame itself is drawn on its own layer at half the cell size, with the density smoothed between cells
      const fc = FCOL(), c0 = fc[0], c1 = fc[1], c2 = fc[2], ft = K.t, W2 = vw * 2;
      if (!buf2 || buf2.width !== W2 || buf2.height !== vh * 2) { buf2 = document.createElement('canvas'); buf2.width = W2; buf2.height = vh * 2; bg3 = buf2.getContext('2d'); img2 = bg3.createImageData(W2, vh * 2); pix2 = new Uint32Array(img2.data.buffer); }
      pix2.fill(0);
      const TL = 2 * (4 + Math.min(10, ST.stage * .7)), X0 = Math.max(2, (mnx - rad) * 2), X1 = Math.min(W2 - 4, (mxx + rad) * 2 + 1), Y0 = Math.max(2, (mny - rad) * 2), Y1 = Math.min(vh * 2 - 4, (mxy + rad) * 2 + 1), YT = Math.max(2, Y0 - TL - 12);
      f2w = 0; if (X1 > X0 && Y1 > Y0) { f2x = X0; f2y = YT; f2w = X1 - X0 + 1; f2h = Y1 - YT + 1; }
      const VN = (x, y) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), a = hsh(ix, iy) & 255, b = hsh(ix + 1, iy) & 255, c = hsh(ix, iy + 1) & 255, e = hsh(ix + 1, iy + 1) & 255; return ((a + (b - a) * ux) * (1 - uy) + (c + (e - c) * ux) * uy) / 255; };
      const D = (X, Y) => { const fx = X * .5 - .25, fy = Y * .5 - .25, ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, o = iy * vw + ix; return (DEN[o] * (1 - ax) + DEN[o + 1] * ax) * (1 - ay) + (DEN[o + vw] * (1 - ax) + DEN[o + vw + 1] * ax) * ay; };
      for (let X = X0; X <= X1; X++) { const wx = X + vix * 2, Ln = TL * (.5 + .3 * Math.sin(wx * .45 + ft * 7) + .2 * Math.sin(wx * .19 - ft * 11)); let h = 0, em = 0;
        for (let Y = Y1; Y >= YT; Y--) { const O = Y * W2 + X, d0 = D(X, Y), wy = Y + viy * 2, fy = wy + ft * 40;
          const d = d0 + Math.sin(wx * .21 + ft * 2.3) * Math.sin(wy * .17 - ft * 1.7) * 4 + FK * 10 * Math.sin(wx * .5 + (wy + ft * 50) * .3);
          if (d >= TH0 && !(h > 0 && d < TH1 + 6)) {
            if (d0 > TH1 + 60 - 45 * FK) { h = Ln * (.65 + .7 * FK); em = 6; } else if (h > 0) h = Math.max(0, h - 3); let r, gg, b;
            if (d < TH1 + 4) { const t2 = 1; r = c0[0] * .85 + 20; gg = c0[1] * .7; b = c0[2] * .7; pix2[O] = 0xff000000 | (b | 0) << 16 | (gg | 0) << 8 | (r | 0); continue; }
            else { const n = VN(wx * .11, fy * .09) * .6 + VN(wx * .3 + 50, fy * .26) * .4 - .5, oc0 = (Y >> 1) * vw + (X >> 1), ag = Math.min(1, AGW[oc0] / (SMW[oc0] + .001) * (1 + ST.stage * .07));
              const ht = Math.min(1, Math.max(.34, 1.02 - ag * 1.5 + (d - TH1) / 1100 - Math.max(0, 1 - (d - TH1) / 70) * .3 + n * .3)); let m;
              if (ht > .88) { m = (ht - .88) / .12; r = c2[0] + (255 - c2[0]) * m; gg = c2[1] + (250 - c2[1]) * m; b = c2[2] + (225 - c2[2]) * m; }
              else if (ht > .58) { m = (ht - .58) / .3; r = c1[0] + (c2[0] - c1[0]) * m; gg = c1[1] + (c2[1] - c1[1]) * m; b = c1[2] + (c2[2] - c1[2]) * m; }
              else if (ht > .26) { m = (ht - .26) / .32; r = c0[0] + (c1[0] - c0[0]) * m; gg = c0[1] + (c1[1] - c0[1]) * m; b = c0[2] + (c1[2] - c0[2]) * m; }
              else { m = ht / .26; r = c0[0] * (.55 + .45 * m); gg = c0[1] * (.55 + .45 * m); b = c0[2] * (.55 + .45 * m); }
              const oc = (Y >> 1) * vw + (X >> 1), gx = DEN[oc + 1] - DEN[oc - 1], gy = DEN[oc + vw] - DEN[oc - vw], sh = (gx * .45 + gy * .9) * .012;
              if (sh > .35 && d0 > TH1 + 24) { const k2 = Math.min(1, (sh - .35) * 2.2) * .22 * (1 - FK) * Math.min(1, ag * 1.6); r += (255 - r) * k2; gg += (250 - gg) * k2; b += (225 - b) * k2; } else if (sh < -.3) { const k3 = 1 - (1 - Math.max(.62, 1 + (sh + .3) * .8)) * (1 - FK) * .5; r *= k3; gg *= k3; b *= k3; }
              if (d0 > 150 && hsh(wx, (fy | 0)) % 97 === 0) { r = c2[0]; gg = c2[1]; b = c2[2]; } }
            const al = 255; pix2[O] = (al | 0) << 24 | (b > 255 ? 255 : b) << 16 | (gg > 255 ? 255 : gg) << 8 | (r > 255 ? 255 : r); continue; }
          if (h > 0) { h--; const f = h / Ln; if (f < .12 || d0 > TH0 * .6 || hsh(wx, (wy + ft * 52) | 0) % 13 === 0) continue;
            const cr = f > .55 ? c2 : c1, cd = f > .55 ? c1 : c0, m = f > .55 ? (f - .55) / .45 : f / .55, a2 = Math.min(1, f * 1.5);
            pix2[O] = ((a2 * 255) | 0) << 24 | (cd[2] + (cr[2] - cd[2]) * m) << 16 | (cd[1] + (cr[1] - cd[1]) * m) << 8 | (cd[0] + (cr[0] - cd[0]) * m); }
          else if (em > 0) { em--; if (hsh(wx, (wy + ft * 36) | 0) % 110 === 0) pix2[O] = 0xff000000 | c2[2] << 16 | c2[1] << 8 | c2[0]; } } } }
    for (let k = 0; k < steam.length; k += 3) { const x = (steam[k] | 0) - vix, y = (steam[k + 1] | 0) - viy; if (x < 0 || y < 0 || x >= vw || y >= vh) continue; const o = y * vw + x, a = steam[k + 2] * .45, c = pix[o]; const r = c & 255, gg = c >> 8 & 255, b = c >> 16 & 255; pix[o] = 0xff000000 | (b + (190 - b) * a) << 16 | (gg + (185 - gg) * a) << 8 | (r + (180 - r) * a); }
    // loose bits: falling char, cinders on their way to you
    for (const d of debris) { const x = (d.x | 0) - vix, y = (d.y | 0) - viy; if (x >= 0 && y >= 0 && x < vw && y < vh) pix[y * vw + x] = d.l > 1.2 ? 0xff30a0ff : 0xff181c22; }
    const sc = 0xff000000 | 255 << 16 | 235 << 8 | 255, sc2 = 0xff000000 | 90 << 16 | 215 << 8 | 255;
    for (const s of sparks) { const x = (s.x | 0) - vix, y = (s.y | 0) - viy; if (x >= 1 && y >= 1 && x < vw - 1 && y < vh - 1) { const o = y * vw + x; pix[o] = sc; pix[o + ((s.t * 20 | 0) & 1 ? 1 : vw)] = sc2; } }
    bg2.putImageData(img, 0, 0); g.imageSmoothingEnabled = false;
    g.drawImage(buf, v.x0 - (vfx - vix) * CS, v.y0 - (vfy - viy) * CS, vw * CS, vh * CS);
    if (buf2) bg3.clearRect(0, 0, buf2.width, buf2.height);
    if (buf2 && f2w) { bg3.putImageData(img2, 0, 0, f2x, f2y, f2w, f2h); g.drawImage(buf2, v.x0 - (vfx - vix) * CS, v.y0 - (vfy - viy) * CS, vw * CS, vh * CS); }
  }

  /* ---------- drawing the guy and the gun ---------- */
  const toS = (cx, cy) => [K.view.x0 + (cx - vfx) * CS, K.view.y0 + (cy - vfy) * CS];
  const hex = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
  /* ---------- skins: every one recolours the whole flamethrower, many move ---------- */
  let GS = CS; const OW = 180, OH = 104, OX = 10, OY = 52, oc = document.createElement('canvas'); oc.width = OW; oc.height = OH; const ocg = oc.getContext('2d');
  const hsh = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return (h ^ (h >>> 16)) >>> 0; };
  const hue = (h, l, sa) => { h = ((h % 360) + 360) % 360 / 60; const c = l * sa, x = c * (1 - Math.abs(h % 2 - 1)), m = l - c; const [r, g, b] = h < 1 ? [c, x, 0] : h < 2 ? [x, c, 0] : h < 3 ? [0, c, x] : h < 4 ? [0, x, c] : h < 5 ? [x, 0, c] : [c, 0, x]; return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; };
  const grad = (m, l) => { const k = l < .5 ? l * 2 : (l - .5) * 2, a = l < .5 ? m[0] : m[1], b = l < .5 ? m[1] : m[2]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  // m: dark, mid and light colours for the metal; a: the colour the painted parts take; fx: a pattern or a moving effect
  const SKINS = [
    { n: 'FACTORY' },
    { n: 'RUSTBUCKET', m: [[60, 30, 20], [140, 70, 40], [205, 125, 75]], a: [170, 80, 40], fx: (c, x, y) => hsh(x, y) % 9 === 0 ? [c[0] * .6, c[1] * .45, c[2] * .3] : c },
    { n: 'CHROME', m: [[40, 44, 52], [170, 180, 195], [248, 252, 255]], a: [120, 200, 255] },
    { n: 'GUNMETAL', m: [[18, 20, 24], [70, 76, 84], [135, 142, 154]], a: [96, 106, 118] },
    { n: 'GOLD', m: [[90, 60, 10], [212, 162, 40], [255, 238, 150]], a: [255, 200, 60] },
    { n: 'ROSE GOLD', m: [[90, 50, 50], [212, 142, 130], [255, 218, 208]], a: [240, 160, 150] },
    { n: 'COPPER', m: [[70, 30, 15], [190, 100, 50], [250, 182, 122]], a: [60, 170, 150] },
    { n: 'JADE', m: [[10, 50, 35], [50, 160, 110], [172, 242, 202]], a: [230, 200, 120] },
    { n: 'OBSIDIAN', m: [[8, 6, 12], [40, 30, 55], [112, 92, 142]], a: [150, 80, 255] },
    { n: 'BONE', m: [[90, 80, 60], [220, 210, 185], [255, 250, 236]], a: [70, 46, 34] },
    { n: 'CAMO', fx: (c, x, y, t, l) => { const k = hsh(x >> 1, y >> 1) % 4, b = [[86, 96, 48], [120, 98, 60], [46, 62, 36], [150, 140, 96]][k]; return [b[0] * (.5 + l), b[1] * (.5 + l), b[2] * (.5 + l)]; } },
    { n: 'CANDY', fx: (c, x, y, t, l) => { const w = ((x + y) >> 1) & 1, b = w ? [255, 120, 190] : [255, 242, 250]; return [b[0] * (.45 + l * .7), b[1] * (.45 + l * .7), b[2] * (.45 + l * .7)]; } },
    { n: 'OCEAN', m: [[5, 30, 60], [30, 110, 172], [152, 222, 242]], a: [255, 220, 120], fx: (c, x, y, t) => Math.sin(x * .5 + y * .9 - t * 4) > .92 ? [200, 240, 255] : c },
    { n: 'ROYAL', m: [[30, 10, 50], [100, 40, 152], [192, 142, 232]], a: [255, 200, 60] },
    { n: 'FROSTBITE', m: [[30, 60, 100], [140, 200, 240], [242, 255, 255]], a: [100, 220, 255], fx: (c, x, y, t) => hsh(x, y + (t * 3 | 0)) % 23 === 0 ? [255, 255, 255] : c },
    { n: 'TOXIC', m: [[10, 30, 10], [40, 82, 30], [120, 200, 60]], a: [160, 255, 40], fx: (c, x, y, t) => (hsh(x, 1) % 7 === 0 && ((y + (t * 10 | 0)) % 9) < 2) ? [190, 255, 70] : c },
    { n: 'LAVA', m: [[30, 8, 4], [62, 22, 12], [122, 42, 22]], a: [255, 120, 20], fx: (c, x, y, t) => { const v = Math.sin(x * .7 + Math.sin(y * 1.3) * 2 - t * 3); return v > .8 ? [255, 150 + 80 * (v - .8) * 5, 30] : c; } },
    { n: 'SUNSET', fx: (c, x, y, t, l) => { const k = Math.max(0, Math.min(1, (y + 12) / 24)), b = grad([[120, 40, 140], [255, 110, 60], [255, 220, 100]], k); return [b[0] * (.5 + l * .6), b[1] * (.5 + l * .6), b[2] * (.5 + l * .6)]; } },
    { n: 'NEON', m: [[5, 5, 10], [14, 14, 24], [30, 30, 46]], a: [20, 20, 30], fx: (c, x, y, t, l) => l > .45 ? (((x + (t * 8 | 0)) >> 2) & 1 ? [40, 240, 255] : [255, 60, 220]) : c },
    { n: 'BLAZE', fx: (c, x, y, t, l) => { const k = .5 + .5 * Math.sin(x * .35 - t * 6), b = grad([[120, 20, 0], [255, 110, 20], [255, 240, 120]], Math.min(1, k * .6 + l * .5)); return b; } },
    { n: 'GALAXY', m: [[10, 5, 25], [32, 20, 72], [72, 52, 142]], a: [200, 120, 255], fx: (c, x, y, t) => hsh(x, y) % 17 === 0 && Math.sin(t * 5 + x * y) > 0 ? [255, 255, 255] : c },
    { n: 'GLITCH', m: [[18, 20, 24], [70, 76, 84], [135, 142, 154]], a: [96, 106, 118], fx: (c, x, y, t) => { const k = hsh(y, t * 8 | 0) % 6; return k === 0 ? [30, 255, 230] : k === 1 ? [255, 40, 200] : c; } },
    { n: 'HOLOGRAM', fx: (c, x, y, t, l) => y & 1 ? [60, 200, 255, 120] : [120 + l * 135, 230, 255, 200 + 55 * Math.sin(t * 13)] },
    { n: 'RAINBOW', fx: (c, x, y, t, l) => hue(x * 9 + y * 4 + t * 140, .35 + l * .65, .85) },
    { n: 'EMERALD', m: [[5, 40, 20], [20, 140, 70], [122, 242, 162]], a: [232, 232, 242], fx: (c, x, y, t) => ((x - y + (t * 20 | 0)) % 31 === 0) ? [220, 255, 230] : c },
    { n: 'SAKURA', m: [[110, 60, 80], [245, 180, 200], [255, 236, 242]], a: [120, 70, 50], fx: (c, x, y, t) => hsh(x, y) % 13 === 0 ? [255, 140, 190] : c },
    { n: 'MIDNIGHT', m: [[5, 8, 20], [20, 30, 72], [62, 82, 162]], a: [200, 220, 255], fx: (c, x, y, t) => hsh(x, y) % 29 === 0 ? [230, 240, 255] : c },
    { n: 'DIAMOND', m: [[120, 160, 190], [200, 236, 255], [255, 255, 255]], a: [160, 220, 255], fx: (c, x, y, t) => { const s2 = ((x + y * 2 - (t * 30 | 0)) % 40 + 40) % 40; return s2 < 2 ? [255, 255, 255] : c; } },
    { n: 'VOID', m: [[0, 0, 0], [8, 4, 14], [20, 10, 30]], a: [10, 6, 16], fx: (c, x, y, t, l, edge) => edge ? hue(280 + Math.sin(t * 3 + x * .3) * 30, .7, .9) : c },
    { n: 'PRISM', fx: (c, x, y, t, l, edge) => { const b = hue(x * 7 - y * 5 + t * 200, .45 + l * .55, .7); return edge || ((x + y - (t * 25 | 0)) % 23 + 23) % 23 < 2 ? [255, 255, 255] : b; } },
  ];
  // how each skin is earned: lifetime upgrades bought, rebirths, or blocks burned
  const SREQ = [0, 5, 12, 20, 30, 45, 60, 80, 100, 125, 150, 180, 210, 250, 300, 350, 400, 460, 530, 600].map(v => ['up', v]).concat([['rb', 1], ['rb', 1], ['rb', 2], ['rb', 2], ['rb', 3], ['rb', 4], ['burn', 5e4], ['burn', 2e5], ['burn', 1e6], ['rb', 6]]);
  const skinOpen = i => { const [k, v] = SREQ[i]; return k === 'up' ? S.bought >= v : k === 'rb' ? S.rb >= v : S.burned >= v; };
  const skinReq = i => { const [k, v] = SREQ[i]; return k === 'up' ? 'BUY ' + v + ' UPGRADES' : k === 'rb' ? 'REBIRTH ' + v + 'x' : 'BURN ' + fmt(v) + ' BLOCKS'; };
  const openCount = () => { let n = 0; for (let i = 0; i < SKINS.length; i++) if (skinOpen(i)) n++; return n; };
  function drawSkinned(g, st, t, fire, up, si, sc, flash, shine) {
    ocg.setTransform(1, 0, 0, 1, 0, 0); ocg.clearRect(0, 0, OW, OH); ocg.translate(OX, OY); GS = 1; drawGun(ocg, st, t, fire, up, hlI); GS = CS; ocg.setTransform(1, 0, 0, 1, 0, 0);
    const sk = SKINS[si] || SKINS[0];
    if (sk.m || sk.fx || flash > 0 || shine >= 0) {
      const id = ocg.getImageData(0, 0, OW, OH), d = id.data;
      for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
        const o = (y * OW + x) * 4; if (!d[o + 3]) continue;
        let r = d[o], gg = d[o + 1], b = d[o + 2], a = d[o + 3]; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (r * .3 + gg * .59 + b * .11) / 255, sat = mx ? (mx - mn) / mx : 0;
        let c = [r, gg, b];
        if (sk.m) { if (sat < .32) c = grad(sk.m, Math.min(1, l * 1.25)); else if (sk.a) { const k = .35 + l * 1.1; c = [sk.a[0] * k, sk.a[1] * k, sk.a[2] * k]; } }
        if (sk.fx) { const edge = (y > 0 && !d[o - OW * 4 + 3]) || (x > 0 && !d[o - 1]); c = sk.fx(c, x - OX, y - OY, t, l, edge); if (c.length > 3) a = Math.min(a, c[3]); }
        if (shine >= 0) { const sd = Math.abs((x - OX) - (y - OY) * .6 - shine); if (sd < 3) { const k = (3 - sd) / 3 * .8; c = [c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k]; } }
        if (flash > 0) c = [c[0] + (255 - c[0]) * flash, c[1] + (255 - c[1]) * flash, c[2] + (255 - c[2]) * flash];
        d[o] = c[0] > 255 ? 255 : c[0]; d[o + 1] = c[1] > 255 ? 255 : c[1]; d[o + 2] = c[2] > 255 ? 255 : c[2]; d[o + 3] = a;
      }
      ocg.putImageData(id, 0, 0);
    }
    g.imageSmoothingEnabled = false; g.drawImage(oc, -OX * sc, -OY * sc, OW * sc, OH * sc);
  }
  // every upgrade bolts something onto the flamethrower, and it gets bigger with the upgrade's level
    function drawGun(g, st, t, fire, up, hl) {
    curSt = st; const u = up || (S ? S.up : Array(13).fill(0)), L = GLEN[st], Tk = GTHK[st], top = -Math.ceil(Tk / 2);
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * GS, y * GS, w * GS, h * GS); };
    const fc = FCOL(), hot = hex(fc[1]), hot2 = hex(fc[2]);
    const pr = (i, ax, ay) => { g.save(); g.translate(ax * GS, ay * GS); drawPart(g, i, u[i], t, hl === i); g.restore(); };
    drawBody(g, st, t, fire);
    const bl = u[1] ? (1 + sizeOf(u[1]) * (st < 4 ? 1 : 2)) : 0;
    if (u[1]) pr(1, L, top + ((Tk - Math.max(1, Tk - 2)) >> 1));
    if (u[3]) pr(3, L + bl, top + (Tk >> 1));
    if (u[0]) pr(0, Math.max(1, L * .22 | 0), top);
    if (u[4]) pr(4, L + bl - 2, top + Tk);
    if (u[5]) pr(5, Math.max(2, L * .62 | 0), top);
    if (u[7]) pr(7, Math.max(2, L * .4 | 0), top);
    if (u[9]) pr(9, Math.max(1, L * .5 | 0), top + (Tk >> 1));
    if (u[10]) pr(10, Math.max(2, L * .35 | 0), top + Tk + 1);
    if (u[11]) pr(11, -2, top + (Tk >> 1));
    if (u[12]) pr(12, Math.max(2, L * .3 | 0), top);
    { const nz = S ? S.nz || 0 : 0, tx = L + bl + (u[3] ? 2 : 0), cy = top + (Tk >> 1), M = MATS[STAT(Math.max(0, bandOf(Math.max(1, u[3]))))], q = Math.max(1, Tk >> 1);
      if (nz === 2) { R(tx, cy - q - 2, 1, q * 2 + 4, M[2]); for (let k = -q - 1; k <= q + 1; k += 2) R(tx + 1, cy + k, 1, 1, '#111'); }
      else if (nz === 1) { R(tx, cy - q - 1, 3, q * 2 + 2, M[1]); R(tx + 1, cy - q - 2, 2, 1, M[3]); R(tx + 3, cy - q, 1, q * 2, M[0]); g.globalAlpha = .9; R(tx + 3, cy - 1, 1, 2, hot); g.globalAlpha = 1; }
      else if (nz === 3) { R(tx, cy - 1, 6 + (Tk >> 1), 1, M[3]); R(tx, cy, 6 + (Tk >> 1), 1, M[1]); R(tx + 6 + (Tk >> 1), cy - 1, 1, 2, '#9fe8ff'); }
      else if (nz === 4) { R(tx, cy - q - 3, 3, q * 2 + 3, M[0]); R(tx, cy - q - 3, 3, 1, M[3]); R(tx + 1, cy - q - 4, 1, 1, '#111'); }
      else if (nz === 5) { for (let k = 0; k < 4; k++) R(tx + k, cy - q + ((k & 1) ? 1 : -1), 1, q * 2, k & 1 ? M[3] : M[1]); }
      else if (nz === 6) { for (let k = -1; k <= 1; k++) R(tx, cy + k * (q + 1), 3, 1, M[2]); R(tx, cy - q - 1, 1, q * 2 + 3, M[0]); }
      else if (nz === 7) { R(tx, cy - q - 4, 2, q * 2 + 8, M[1]); R(tx + 1, cy - q - 4, 1, q * 2 + 8, '#111'); }
      else if (nz === 8) { R(tx, cy - q - 1, 3, 1, M[2]); R(tx, cy + q, 3, 1, M[2]); R(tx + 2, cy - q - 1, 1, q * 2 + 2, M[2]); g.globalAlpha = .8; R(tx + 1, cy - 1, 1, 2, hot); g.globalAlpha = 1; }
      else if (nz === 9) { R(tx, cy - q - 2, 1, q * 2 + 4, M[2]); R(tx + 1, cy - q - 2, 2, 1, M[3]); R(tx + 1, cy + q + 1, 2, 1, M[3]); R(tx + 2, cy - q - 1, 1, q * 2 + 2, M[1]); } }
  }
  // each part is drawn from its own level: it grows, picks up a rivet every level, and moves up a material every few levels
  const MATS = [['SCRAP', '#4a3c30', '#7d6856', '#a99280'], ['TIN', '#5c636b', '#a2abb4', '#dfe5ea'], ['STEEL', '#353d47', '#76828e', '#c2ccd6'], ['BRASS', '#6e5016', '#c49a3a', '#f0d27a'], ['COPPER', '#5e2a14', '#c06a3a', '#f2a878'], ['CHROME', '#46505e', '#c8d2de', '#ffffff'], ['GOLD', '#7e580c', '#e6b02c', '#fff0a0'], ['CRYSTAL', '#2e5e8e', '#8ad0ff', '#eefcff'], ['PLASMA', '', '', ''], ['VOID', '#12051f', '#5a1a9a', '#c08aff'], ['SOLAR', '#8a4a00', '#ffcf3a', '#fffbe0'], ['COSMIC', '#05061a', '#2a3a8a', '#9ab8ff'], ['OMEGA', '', '', '']];
  let curSt = 0;
  const MATLV = [1, 5, 10, 15, 25, 35, 50, 70, 100, 150, 220, 320, 450]; const STAT = b => b === 8 ? 7 : b === 12 ? 11 : b;
  const bandOf = lv => { let n = -1; while (n < MATLV.length - 1 && lv >= MATLV[n + 1]) n++; return n; };
  const sizeOf = lv => Math.min(12, 1 + Math.floor(Math.sqrt(lv)));
  const HEATC = ['#c8321e', '#ff6a1e', '#ffb02e', '#ffe27a', '#ffffff', '#9ad8ff', '#5a8cff', '#b86aff', '#ff6ae0', '#c08aff', '#fff6c0', '#9ab8ff', '#ffffff'];
  function drawPart(g, i, lv, t, hl) {
    const b = Math.max(0, bandOf(lv)), z = sizeOf(lv), riv = lv % 5;
    let M = MATS[b]; if (b === 12) { const h = (t * 300) % 360; M = ['O', 'hsl(' + h + ',90%,30%)', 'hsl(' + ((h + 120) % 360) + ',100%,60%)', 'hsl(' + ((h + 240) % 360) + ',100%,85%)']; } else if (b === 10 && ((t * 6) | 0) % 2) M = ['S', '#a85a00', '#ffe066', '#ffffff']; else if (b === 8) { const h = (t * 120) % 360; M = ['P', 'hsl(' + h + ',80%,25%)', 'hsl(' + h + ',90%,55%)', 'hsl(' + ((h + 60) % 360) + ',100%,85%)']; }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * GS, y * GS, w * GS, h * GS); if (x < x0) x0 = x; if (y < y0) y0 = y; if (x + w > x1) x1 = x + w; if (y + h > y1) y1 = y + h; };
    const rivets = (x, y, w) => { for (let k = 0; k < riv; k++) R(x + (k * 2) % Math.max(1, w), y, 1, 1, M[3]); };
    const hc = HEATC[Math.min(HEATC.length - 1, b)], pulse = .6 + .4 * Math.sin(t * 9);
    if (i === 0) { // burner core: a glowing chamber that gets bigger, with more coils and a hotter colour
      const w = 2 + z, h = 1 + Math.ceil(z / 2), y = -h; R(0, y, w, h, M[1]); R(0, y, w, 1, M[3]); R(0, y + h - 1, w, 1, M[0]);
      g.globalAlpha = pulse; R(1, y + 1, w - 2, Math.max(1, h - 2), hc); g.globalAlpha = 1; for (let k = 2; k < w - 1; k += 2) if (h > 2) R(k, y + 1, 1, h - 2, M[0]);
      if (b >= 4) { R(-1, y + (h >> 1), 1, 1, M[2]); R(w, y + (h >> 1), 1, 1, M[2]); } if (b >= 6) { g.globalAlpha = pulse; R(w >> 1, y - 1, 1, 1, hc); g.globalAlpha = 1; } rivets(1, y + h - 1, w - 2);
    } else if (i === 1) { // barrel: longer with every level, banded
      const L = 1 + z * (curSt < 4 ? 1 : 2), h = Math.max(1, GTHK[curSt] - 2); R(0, 0, L, h, M[1]); R(0, 0, L, 1, M[3]); if (h > 2) R(0, h - 1, L, 1, M[0]);
      for (let k = 1; k < L; k += 3) R(k, -(h > 2 ? 1 : 0), 1, h + (h > 2 ? 2 : 0), M[2]); if (b >= 5) for (let k = 2; k < L - 1; k += 3) R(k, h >> 1, 1, 1, '#111'); rivets(0, h - 1, L);
    } else if (i === 2) { // fuel tank: a can that becomes a drum, with a sloshing fuel window
      const w = 2 + z, h = 1 + Math.ceil(z * .7); R(0, 0, w, h, M[1]); R(0, 0, w, 1, M[3]); R(w - 1, 0, 1, h, M[0]); if (b >= 3 && h > 2) for (let k = 0; k < w; k += 2) R(k, h - 1, 1, 1, '#e3c34a');
      if (h > 2 && w > 3) { const fl = Math.round((h - 2) * (.5 + .3 * Math.sin(t * 3))); R(1, 1, 1, h - 2, '#111'); R(1, h - 1 - fl, 1, fl, hc); } R(-1, 0, 1, 1, '#444'); R(-1, -1, 1, 1, '#444'); rivets(2, 1, w - 3);
    } else if (i === 3) { // nozzle: flares wider, grows prongs
      const f = Math.min(10, z + 1), w = 1 + (z > 3 ? 1 : 0) + (z > 6 ? 1 : 0), y = -Math.ceil(f / 2) - 1; R(0, y, w, f + 2, M[1]); R(0, y, w, 1, M[3]); R(w - 1, y, 1, f + 2, M[2]);
      if (b >= 4) { R(w, y, 2, 1, M[2]); R(w, y + f + 1, 2, 1, M[2]); } if (b >= 7) { g.globalAlpha = pulse; R(w, y + 1, 1, f, hc); g.globalAlpha = 1; } rivets(0, y + 1, 1);
    } else if (i === 4) { // igniter: a spark plug under the muzzle with a pilot flame that grows
      const w = 1 + Math.ceil(z / 3), fh = 1 + Math.min(6, z), fl = ((t * 14) | 0) & 1; R(0, 0, w, 2, M[1]); R(0, 0, w, 1, M[3]); R(w, 0, 1, 1, '#ddd');
      g.globalAlpha = .9; R(w + 1, 1 - fh + fl, 1, fh - fl, hc); R(w + 1, 1 - fh + 1, 1, 1, '#fff'); if (z > 4) R(w + 2, 2 - fh + fl, 1, fh - 2, hc); g.globalAlpha = 1;
      if (b >= 5 && ((t * 7) | 0) % 3 === 0) { R(w + 1, 1, 1, 1, '#9fe8ff'); R(w + 2, 0, 1, 1, '#9fe8ff'); } rivets(0, 1, w);
    } else if (i === 5) { // ash sifter: a mesh box on top, a spinning fan once it is good enough
      const w = 1 + z, h = 1 + Math.ceil(z / 2), y = -h - 1; R(0, y, w, h, M[0]); for (let yy = 0; yy < h; yy++) for (let xx = (yy & 1); xx < w; xx += 2) R(xx, y + yy, 1, 1, M[2]);
      R(0, y - 1, w, 1, M[3]); if (b >= 3 && h > 2) { const f = ((t * 12) | 0) & 1; R((w >> 1) - 1 + f, y + (h >> 1), 1, 1, '#fff'); R((w >> 1) - f, y + (h >> 1), 1, 1, M[1]); } rivets(0, y - 1, w);
    } else if (i === 6) { // jetpack (shown in the shop): a pack with jets that grow
      const w = 2 + (z >> 1), h = 2 + z; R(0, 0, w, h, M[1]); R(0, 0, w, 1, M[3]); R(w - 1, 0, 1, h, M[0]); const fl = 1 + ((t * 20) | 0) % 2 + (z >> 1); g.globalAlpha = .9; R(0, h, 1, fl, '#ffd66b'); R(w - 1, h, 1, fl, '#ffd66b'); g.globalAlpha = 1; rivets(1, 1, w - 1);
    } else if (i === 8) { // fire drone (shown in the shop)
      const w = 3 + (z >> 1), pr2 = ((t * 30) | 0) & 1; R(0, 0, w, 2 + (z >> 2), M[2]); R(0, 0, w, 1, M[3]); R(1, 1, 1, 1, '#6fd6ff'); R(-1 - pr2, -1, 2 + pr2, 1, '#ddd'); R(w - 1 - pr2, -1, 2 + pr2, 1, '#ddd'); rivets(1, 1 + (z >> 2), w - 1);
    } else if (i === 10) { // twin barrel: a second, slimmer barrel slung under the first
      const len = Math.max(4, (GLEN[curSt] * .65 | 0) + z * 2), h = Math.max(1, (GTHK[curSt] >> 1)); R(0, 0, len, h, M[1]); R(0, 0, len, 1, M[3]); R(len, -1, 1, h + 2, M[2]); for (let k = 2; k < len; k += 5) R(k, 0, 1, h, M[0]); rivets(1, h - 1, len - 2);
    } else if (i === 11) { // afterburner: glowing exhaust rings at the back of the gun
      const n = 1 + Math.min(6, z >> 1), h = GTHK[curSt] + 2; for (let k = 0; k < n; k++) { R(-k * 2, -(h >> 1) - 1, 1, h + 2, M[1]); g.globalAlpha = .5 + .5 * Math.sin(t * 10 + k); R(-k * 2 - 1, -(h >> 1), 1, h, hc); g.globalAlpha = 1; } rivets(-n * 2, (h >> 1), n * 2);
    } else if (i === 12) { // injector: fuel pipes running along the top
      const len = Math.max(4, (GLEN[curSt] * .4 | 0) + z), y = -2 - (z > 6 ? 1 : 0); R(0, y, len, 1, M[2]); for (let k = 0; k < len; k += 4) { R(k, y - 1, 2, 2, M[1]); g.globalAlpha = .7 + .3 * Math.sin(t * 8 + k); R(k + 1, y, 1, 1, hc); g.globalAlpha = 1; } rivets(0, y - 1, len);
    } else if (i === 9) { // spark coil: copper windings round the barrel that crackle
      const n = 2 + Math.min(10, z), h = GTHK[curSt] + 2, y = -Math.ceil(h / 2); for (let k = 0; k < n; k++) R(k, y, 1, h, k & 1 ? M[2] : '#b8642c'); R(0, y - 1, n, 1, M[3]);
      if (((t * 9) | 0) % 2 === 0) { g.globalAlpha = .9; R((((t * 37) | 0) % n), y - 2, 1, 1, '#9fe8ff'); R(((((t * 53) | 0) + 3) % n), y + h, 1, 1, '#9fe8ff'); g.globalAlpha = 1; } rivets(0, y + h - 1, n);
    } else { // magnet: a bigger horseshoe, sparking later
      const m = 1 + (z >> 1), y = -2 - m; R(0, y, m * 2 + 1, 1, '#c8322a'); R(0, y, 1, m + 1, '#c8322a'); R(m * 2, y, 1, m + 1, '#c8322a'); R(0, y + m, 1, 1, M[3]); R(m * 2, y + m, 1, 1, M[3]);
      if (b >= 4 && ((t * 6) | 0) % 3 === 0) R(m, y + m, 1, 1, '#9fe8ff'); rivets(1, y, m * 2 - 1);
    }
    if (hl && hlT > 0 && x1 > x0) { g.globalAlpha = hlT * (.5 + .5 * Math.sin(t * 30)); g.strokeStyle = '#fff'; g.lineWidth = GS; g.strokeRect((x0 - .5) * GS, (y0 - .5) * GS, (x1 - x0 + 1) * GS, (y1 - y0 + 1) * GS); g.globalAlpha = 1; }
  }
  function drawBody(g, st, t, fire) {
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x) * GS, Math.round(y) * GS, Math.max(0, Math.round(w)) * GS, Math.max(0, Math.round(h)) * GS); };
    const fc = FCOL(), hot = hex(fc[1]), hot2 = hex(fc[2]), L = GLEN[st], Tk = GTHK[st], top = -Math.ceil(Tk / 2), bot = top + Tk;
    const pulse = .6 + .4 * Math.sin(t * (fire ? 18 : 5)), INK = '#120a06';
    // outlined, shaded block: c = [dark, mid, light]
    const O = (x, y, w, h, c) => { R(x - 1, y - 1, w + 2, h + 2, INK); R(x, y, w, h, c[1]); R(x, y, w, 1, c[2]); if (h > 2) R(x, y + h - 1, w, 1, c[0]); };
    const Dk = (cx, cy, r, c) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); R(cx - w, cy + dy, w * 2 + 1, 1, c); } };
    const glow = (a, f) => { g.globalAlpha = a; f(); g.globalAlpha = 1; };
    const STL = ['#353c45', '#6f7a86', '#b3bdc7'], DRK = ['#1c2027', '#3c434e', '#646e7c'], RUST = ['#5c3018', '#8a4f2c', '#b5763f'], BRS = ['#6e5016', '#c49a3a', '#f0d27a'], COP = ['#5e2a14', '#b8642f', '#ec9a62'], WOOD = ['#4a2c18', '#7a4a2c', '#a06a3e'], RED = ['#6a1c14', '#b03a2a', '#e0644a'];
    const grip = (x, y, h) => { O(x, y, 2, h, WOOD); R(x + 2, y, 1, 2, INK); };
    if (st === 0) { // taped lighter
      O(0, -1, 6, 3, RED); R(2, -1, 1, 3, '#e9e2c8'); R(4, -1, 1, 3, '#e9e2c8'); O(6, -2, 3, 4, STL); R(7, -1, 1, 1, INK); R(7, 1, 1, 1, INK); R(5, -3, 2, 1, DRK[1]);
      glow(.5 + .5 * pulse, () => R(9, 0, 1, 1, hot)); return; }
    if (st === 1) { // spray can with a lighter taped under it
      O(0, -1, 8, 3, ['#24605c', '#3f8f8a', '#6fc2ba']); R(3, -1, 2, 3, '#e8e0cc'); R(3, 0, 2, 1, '#c33d2e'); O(8, -1, 1, 3, ['#9a9a9a', '#e6e6e6', '#ffffff']); R(9, 0, 1, 1, '#9aa3ad');
      O(5, 2, 4, 1, RED); R(9, 2, 1, 1, STL[2]); grip(1, 2, 2); return; }
    if (st === 2) { // rusty pipe with a valve
      O(0, -1, 12, 3, RUST); for (const x of [4, 9]) O(x, -2, 1, 5, DRK); R(2, 0, 1, 1, RUST[0]); R(7, -1, 1, 1, '#c98a5a'); R(10, 1, 1, 1, RUST[0]);
      R(6, -3, 1, 2, DRK[1]); R(5, -4, 3, 1, '#c33d2e'); R(5, -4, 1, 1, '#e0644a'); O(12, -1, 1, 3, DRK); grip(1, 2, 3); R(-2, 0, 2, 1, DRK[1]); return; }
    if (st === 3) { // garage torch on a gas bottle
      O(0, -2, 10, 3, BRS); R(3, -2, 1, 3, BRS[0]); O(10, -1, 3, 1, STL); O(13, -2, 1, 3, STL);
      O(1, 2, 6, 4, RED); R(1, 3, 6, 1, '#e8e0cc'); O(3, 1, 2, 1, STL); O(8, 1, 1, 2, ['#222', '#444', '#888']); glow(.4 + .4 * pulse, () => R(14, -1, 1, 1, hot2)); return; }
    if (st === 4) { // shop burner: a proper little flamethrower
      O(0, -2, 16, 4, STL); for (let x = 9; x < 15; x += 2) R(x, -1, 1, 2, STL[0]); R(0, -2, 3, 4, DRK[1]); O(16, -3, 1, 6, BRS);
      grip(3, 2, 4); R(5, 2, 1, 2, INK); grip(10, 2, 3); R(-2, 0, 2, 1, DRK[1]); R(-3, 0, 1, 3, DRK[1]);
      glow(.5 + .5 * pulse, () => R(15, 3, 1, 1, hot)); return; }
    if (st === 5) { // heat lance: long finned barrel with glowing rings
      O(0, -2, 8, 5, STL); R(2, -1, 3, 3, DRK[1]); glow(pulse, () => R(3, 0, 1, 1, hot)); O(8, -1, 11, 3, ['#4a525c', '#9aa5b0', '#dfe6ec']);
      for (let x = 9; x < 18; x += 2) { R(x, -3, 1, 7, INK); R(x, -3, 1, 1, STL[2]); } for (let k = 0; k < 4; k++) glow(.35 + .65 * Math.max(0, Math.sin(t * 10 - k)), () => R(10 + k * 2, -1, 1, 3, hot));
      O(19, -2, 1, 5, BRS); grip(2, 3, 4); O(-3, -1, 3, 3, RED); return; }
    if (st === 6) { // twin-tank roaster
      O(0, top, L, Tk, DRK); R(0, top + 1, L, 1, DRK[2]); for (let x = 4; x < L - 3; x += 4) R(x, top, 1, Tk, DRK[0]);
      for (const [x, c] of [[2, RED], [11, ['#1f4a66', '#3f7fa8', '#7ab8e0']]]) { O(x, bot + 1, 7, 4, c); R(x + 2, bot + 2, 3, 2, '#e8e0cc'); R(x + 3 + ((t * 2 | 0) & 1), bot + 2, 1, 1, INK); R(x + 3, bot, 1, 1, STL[1]); }
      O(L - 2, top - 1, 2, Tk + 2, BRS); grip(5, bot, 2); glow(pulse, () => R(L - 6, top + 2, 2, 1, hot)); return; }
    if (st === 7) { // twin scorcher: two barrels on one receiver
      O(0, top, 9, Tk, DRK); R(2, top + 2, 4, Tk - 4, DRK[0]); glow(pulse, () => R(3, top + 3, 2, Tk - 6, hot));
      for (const y of [top, bot - 3]) { O(9, y, L - 9, 3, STL); O(L - 1, y - 1, 1, 5, BRS); } for (const x of [14, 21]) O(x, top - 1, 2, Tk + 2, BRS);
      for (let x = 10; x < L - 2; x += 2) R(x, top + 3, 1, Tk - 6, x % 4 ? '#e0b030' : INK); grip(3, bot, 4); O(-3, top + 2, 3, Tk - 4, RED); return; }
    if (st === 8) { // coil reactor: copper coils wound round the barrel
      O(0, top, 12, Tk, DRK); R(2, top + 2, 6, Tk - 4, INK); glow(pulse, () => R(3, top + 3, 4, Tk - 6, hot)); glow(.8, () => R(4, top + 4, 2, Tk - 8, hot2));
      O(12, top + 2, L - 12, Tk - 4, STL); for (let x = 13; x < L - 2; x += 2) { R(x, top, 1, Tk, COP[1]); R(x, top, 1, 1, COP[2]); R(x, bot - 1, 1, 1, COP[0]); }
      for (const x of [2, 7]) { O(x, top - 3, 3, 3, ['#2a3a4a', '#4f6f8f', '#8fb0d0']); R(x + 1, top - 4, 1, 1, STL[2]); } O(L, top + 1, 2, Tk - 2, BRS); grip(4, bot, 5);
      glow(.5 + .5 * Math.sin(t * 25), () => R(13 + ((t * 30 | 0) % Math.max(2, L - 16)), top - 1, 1, 1, '#bfe8ff')); return; }
    if (st === 9) { // sun cannon: a little sun burns in the chamber
      O(0, top, L, Tk, DRK); R(0, top + 1, L, 1, DRK[2]); for (let x = 22; x < L - 4; x += 3) R(x, top + 2, 1, Tk - 4, INK);
      Dk(12, 0, 7, INK); Dk(12, 0, 6, BRS[1]); Dk(12, 0, 5, INK); glow(pulse, () => Dk(12, 0, 4, hot)); Dk(12, 0, 2, hot2);
      for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + t * .8; R(12 + Math.round(Math.cos(a) * 6), Math.round(Math.sin(a) * 6), 1, 1, BRS[2]); }
      O(L - 4, top - 2, 4, Tk + 4, BRS); R(L - 3, top - 1, 1, Tk + 2, BRS[2]); grip(5, bot, 5); O(-4, top + 2, 4, Tk - 4, DRK); return; }
    if (st === 10) { // hollow king: dark royal gun with a crown and gems
      const PUR = ['#140e1c', '#2e2440', '#4e3e68'];
      O(0, top, L, Tk, PUR); for (let x = 6; x < L - 6; x += 6) { R(x, top + 2, 1, Tk - 4, BRS[1]); R(x + 1, top + 2, 2, 1, BRS[1]); R(x + 1, bot - 3, 2, 1, BRS[1]); }
      for (let k = 0; k < 5; k++) { const x = 8 + k * 5, h = 3 + (k === 2 ? 3 : k & 1 ? 1 : 2); O(x, top - h, 3, h, BRS); R(x + 1, top - h - 1, 1, 1, BRS[2]); }
      for (let k = 0; k < 3; k++) glow(.7 + .3 * Math.sin(t * 3 + k), () => { R(11 + k * 10, top - 2, 2, 2, ['#e0304a', '#3a9aff', '#3ae07a'][k]); });
      O(L - 3, top - 3, 3, Tk + 6, BRS); for (let y = top - 2; y < bot + 2; y += 3) R(L, y, 1, 1, BRS[2]); grip(6, bot, 6); O(-5, top + 2, 5, Tk - 4, PUR); return; }
    if (st === 11) { // log ender: industrial hazard-striped wrecker with saw teeth
      const YEL = ['#7a5a0a', '#e0b020', '#ffe07a'];
      O(0, top, L, Tk, DRK); for (let x = 0; x < L - 8; x += 4) { R(x, bot - 3, 2, 3, YEL[1]); R(x + 2, bot - 3, 2, 3, INK); }
      O(4, top + 2, 18, Tk - 7, YEL); R(6, top + 4, 14, 1, YEL[0]); for (let k = 0; k < 4; k++) { O(26 + k * 4, top - 4 - (k & 1), 2, 4 + (k & 1), DRK); glow(.5, () => R(26 + k * 4, top - 7 - ((t * 6 + k) % 3), 2, 2, '#6a6a6a')); }
      for (let x = L - 12; x < L; x += 2) { R(x, top - 2, 1, 2, STL[2]); R(x + 1, top - 1, 1, 1, STL[2]); R(x, bot, 1, 2, STL[2]); R(x + 1, bot, 1, 1, STL[2]); }
      for (let x = 3; x < L - 3; x += 5) { R(x, top + 1, 1, 1, STL[2]); } O(L - 2, top - 3, 2, Tk + 6, YEL); grip(8, bot, 7); O(-6, top + 3, 6, Tk - 6, DRK); return; }
    if (st === 12) { // void engine: floating plates over a void core
      const VD = ['#0c0616', '#2a1648', '#5a3a8a'];
      R(2, top + 3, L - 6, Tk - 6, INK); glow(.5 + .4 * pulse, () => R(3, top + 4, L - 8, Tk - 8, '#3a0a6a')); glow(.8, () => R(4, -1, L - 10, 2, '#c08aff'));
      for (let k = 0; k < 7; k++) { const x = 1 + k * ((L - 6) / 7), b2 = Math.sin(t * 2 + k) * 1.2; O(x, top + b2, (L - 6) / 7 - 2, 4, VD); O(x, bot - 4 - b2, (L - 6) / 7 - 2, 4, VD); }
      O(L - 4, top - 2, 3, Tk + 4, VD); glow(pulse, () => R(L - 3, top - 1, 1, Tk + 2, '#c08aff')); grip(9, bot + 1, 7); O(-6, top + 4, 6, Tk - 8, VD); return; }
    if (st === 13) { // starforge: a crystal barrel full of stars on a forged breech
      const CRY = ['#2e5e8e', '#6ab0e8', '#d8f4ff'];
      O(0, top, 22, Tk, DRK); R(3, top + 3, 16, Tk - 6, DRK[0]); for (let k = 0; k < 3; k++) O(4 + k * 6, top - 2, 3, Tk + 4, BRS);
      O(22, top + 2, L - 24, Tk - 4, CRY); R(22, top + 4, L - 24, 1, '#ffffff');
      for (let k = 0; k < 18; k++) { const x = 24 + ((k * 37) % (L - 28)), y = top + 4 + ((k * 13) % Math.max(1, Tk - 8)), tw = Math.sin(t * 4 + k * 1.7); if (tw > 0) glow(tw, () => { R(x, y, 1, 1, '#ffffff'); if (tw > .7) { R(x - 1, y, 3, 1, '#fff6c0'); R(x, y - 1, 1, 3, '#fff6c0'); } }); }
      O(L - 2, top, 2, Tk, BRS); grip(8, bot, 8); O(-7, top + 3, 7, Tk - 6, DRK); return; }
    // world eater: a living maw with an eye, ribs and veins
    const FL = ['#2a0a0e', '#5a1820', '#8a2a32'];
    O(0, top, L - 10, Tk, FL); for (let x = 6; x < L - 14; x += 6) { R(x, top + 1, 2, Tk - 2, FL[0]); R(x + 2, top + 1, 1, Tk - 2, FL[2]); }
    for (let k = 0; k < 5; k++) glow(.4 + .6 * Math.max(0, Math.sin(t * 6 - k)), () => R(8 + k * 14, top + (Tk >> 1) + Math.round(Math.sin(k * 2.1) * 3), 10, 1, hot));
    const op = 2 + Math.round((fire ? 3 : 1) * (.5 + .5 * Math.sin(t * (fire ? 14 : 2))));
    O(L - 10, top - op, 10, (Tk >> 1) - 1, FL); O(L - 10, (Tk >> 1) + 1 + top - top + op - (Tk >> 1) + 0, 10, (Tk >> 1) - 1, FL);
    for (let x = L - 9; x < L; x += 2) { R(x, top - op + (Tk >> 1) - 1, 1, 2, '#f2ead8'); R(x, op - 1, 1, 2, '#f2ead8'); }
    Dk(22, top + 4, 4, INK); Dk(22, top + 4, 3, '#e8e0cc'); glow(pulse, () => Dk(22 + Math.round(Math.cos(t) * 1), top + 4, 1, hot)); R(22, top + 4, 1, 1, INK);
    for (let k = 0; k < 4; k++) { const x = 30 + k * 14, sw = Math.round(Math.sin(t * 3 + k) * 2); O(x, bot, 3, 3, FL); O(x + 1 + sw, bot + 3, 2, 3, FL); }
    grip(10, bot, 8); O(-8, top + 4, 8, Tk - 8, FL);
  }
  function drawDrone(g) {
    if (!ST.drone) return; const [sx, sy] = toS(drone.x, drone.y), lv = S.up[8], z = sizeOf(lv), b = Math.max(0, bandOf(lv)), M = MATS[STAT(b)], R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(sx + x * CS), Math.round(sy + y * CS), w * CS, h * CS); };
    const w = 4 + (z >> 1), pr = ((P.t * 30) | 0) & 1; R((-w / 2 | 0) - 1, -2, w + 2, 4 + (z >> 2), '#140c08'); R(-w / 2 | 0, -1, w, 2 + (z >> 2), M[2]); R(-w / 2 | 0, -1, w, 1, M[3]); R(-1, 0, 1, 1, '#6fd6ff');
    R((-w / 2 | 0) - 1 - pr, -2, 2 + pr, 1, '#ddd'); R((w / 2 | 0) - pr, -2, 2 + pr, 1, '#ddd'); const ca = Math.cos(drone.aim || 0), sa = Math.sin(drone.aim || 0); R(Math.round(ca * 2), 1 + Math.round(sa * 2), 1, 1, M[1]);
    if (b >= 4) { g.globalAlpha = .7; R(0, 2 + (z >> 2), 1, 1 + pr, '#ffd66b'); g.globalAlpha = 1; }
  }
  function drawGuy(g) {
    const [sx, sy] = toS(P.x, P.y), bob = Math.sin(P.t * 3.2) * 3, st = ST.stage, f = P.face, INK = '#120a06';
    g.save(); g.translate(Math.round(sx), Math.round(sy + bob)); g.imageSmoothingEnabled = false;
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * CS * f - (f < 0 ? w * CS : 0), y * CS, w * CS, h * CS); };
    const fc = FCOL(), hot = hex(fc[1]), hot2 = hex(fc[2]);
    // the fuel tank on his back: grows with the gun and with the FUEL TANK upgrade
    const u2 = S.up[2], z2 = u2 ? sizeOf(u2) : 0, TM = MATS[STAT(Math.max(0, bandOf(Math.max(1, u2))))], tw = 3 + Math.min(7, (st * .45 + z2 * .35) | 0), th = 5 + Math.min(16, (st * .9 + z2 * .7) | 0), x0 = -3 - tw, y0 = 3 - th;
    const jl = S.up[6], tj = jl ? sizeOf(jl) >> 1 : 0, jf = 1 + ((P.t * 20 | 0) & 1) + (Math.hypot(P.vx, P.vy) > 20 ? 1 : 0) + (tj >> 1);
    if (jl) { const JM = MATS[STAT(Math.max(0, bandOf(jl)))]; const nw = Math.max(1, Math.min(tw - 2, 1 + (tj >> 1))); for (const nx of tw > 4 ? [x0 + 1, x0 + tw - 1 - nw] : [x0 + 1]) { R(nx - 1, 3, nw + 2, 2, INK); R(nx, 3, nw, 1, JM[2]); g.globalAlpha = .85; R(nx, 4, nw, jf + 1, '#ffd66b'); g.globalAlpha = .5; R(nx, 5 + jf, nw, 1, hot); g.globalAlpha = 1; } }
    R(x0 - 1, y0 - 1, tw + 2, th + 2, INK); R(x0, y0, tw, th, TM[2]); R(x0, y0, 1, th, TM[3]); R(x0 + tw - 1, y0, 1, th, TM[1]); for (let y = y0 + 3; y < y0 + th - 1; y += 4) R(x0, y, tw, 1, TM[1]);
    R(x0 + (tw >> 1) - 1, y0 - 2, 2, 1, INK); R(x0 + (tw >> 1) - 1, y0 - 3, 2, 1, TM[3]); if (th >= 9) { R(x0 + 1, y0 + 1, 2, 2, '#e8e0cc'); R(x0 + 1 + ((P.t * 3 | 0) & 1), y0 + 1, 1, 1, INK); }
    g.globalAlpha = .7 + .3 * Math.sin(P.t * 6); R(x0 + (tw >> 1), y0 + (th >> 1), 1, Math.max(1, th >> 3), hot); g.globalAlpha = 1;
    R(-3, -1, 1, 3, '#3a2a1c'); R(x0 + tw, 1, 2, 1, '#2a2a2a'); R(x0 + tw + 1, 2, 4, 1, '#2a2a2a');
    // feet jets
    g.globalAlpha = .9; R(-2, 4, 1, jf, '#ffd66b'); R(1, 4, 1, jf, '#ffd66b'); g.globalAlpha = .5; R(-2, 4 + jf, 1, 1, hot); R(1, 4 + jf, 1, 1, hot); g.globalAlpha = 1;
    // the gun goes behind him so he never disappears under it
    g.save(); g.translate(0, -CS); g.rotate(P.aim); if (Math.cos(P.aim) < 0) g.scale(1, -1);
    g.translate(CS * 1 - kick * CS * 2, 0); drawSkinned(g, st, P.t, P.fire, null, S.skin, CS, gunFlash, shineT > 0 ? (1 - shineT) * (GLEN[st] + 30) - 10 : -1); g.restore();
    // the little guy, outlined so he reads on top of anything
    const body = [[-2, 2, 1, 2, '#3a3340'], [1, 2, 1, 2, '#3a3340'], [-2, -1, 4, 3, '#f2c84b'], [-2, 1, 4, 1, '#c99a2e'], [-2, -4, 4, 3, '#e9e2d0'], [-1, -3, 3, 1, '#243a4a'], [1, -3, 1, 1, '#6fd6ff'], [-2, -5, 4, 1, '#c8452f'], [-1, -6, 2, 1, '#c8452f'], [2, 0, 1, 1, '#f2c84b']];
    for (const b of body) R(b[0] - 1, b[1] - 1, b[2] + 2, b[3] + 2, INK);
    for (const b of body) R(b[0], b[1], b[2], b[3], b[4]);
    R(-3, -1, 1, 2, '#3a2a1c'); R(-2, 0, 4, 1, 'rgba(58,42,28,.55)');
    g.restore();
  }

  /* ---------- the shop and the rest of the screen ---------- */
  let hlI = -1, hlT = 0, kick = 0, gunFlash = 0, shineT = 0, combo = 0, comboT = 0, rowF = new Float32Array(14), dispC = 0, pvT = 0, pvMsg = '', pvMsgT = 0, tab = 0, page = 0, NOHUD = false, shop = false, mult = 1, rebArm = 0, note = '', noteT = 0, formT = 0, lastStage = -1, tip = 0;
  const FONT = s => s + "px 'Press Start 2P', monospace";
  const PAN = { x: 220, y: 44, w: 840, h: 632 };
  const txt = (g, s, x, y, size, c, al) => { g.font = FONT(size); g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, x + 2, y + 2); g.fillStyle = c; g.fillText(s, x, y); };
  const box = (g, x, y, w, h, c, e) => { g.fillStyle = e || '#000'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = c; g.fillRect(x, y, w, h); };
  function buyPlan(i) { let lv = S.up[i], sum = 0, n = 0; const lim = mult === 0 ? 1e9 : mult; while (n < lim) { const c = cost(i, lv); if (sum + c > S.c) break; sum += c; lv++; n++; } return [n, n ? sum : cost(i, lv)]; }
  function buy(i) {
    const [n, sum] = buyPlan(i); if (!n) { K.sfx(150, .12, 'sawtooth', .06); return false; }
    const band0 = bandOf(S.up[i]), was = SKINS.map((_, j) => skinOpen(j)); S.c -= sum; S.up[i] += n; S.bought += n; calc();
    // the satisfying part: a rising combo of notes, sparks from the button, the gun kicks, flashes and a shine runs down it
    combo = comboT > 0 ? Math.min(combo + 1, 14) : 0; comboT = .7; const f = 440 * Math.pow(2, (combo + i * .5) / 12);
    K.sfx(f, .06, 'square', .06); K.sfx(f * 1.5, .08, 'square', .045, 0, .05); rowF[i] = 1; kick = 1; gunFlash = Math.max(gunFlash, .55); shineT = 1;
    const p = PAN, cc = CARD(i), by = cc.y + cc.h / 2; K.burst(cc.x + cc.w - 62, by, ['#ffe27a', '#ff9a2e', '#fff'], 10 + Math.min(16, n * 2), 260, { square: true, size: 7, life: .5, gravity: 500 });
    K.pop(cc.x + cc.w - 62, by - 24, '+' + n + ' ' + UP[i].n, '#d8ffc8', 18);
    hlI = i; hlT = 1.6; if (bandOf(S.up[i]) > band0) { pvMsg = UP[i].n + (band0 < 0 ? ' FITTED' : ': ' + MATS[band0][0] + ' > ' + MATS[bandOf(S.up[i])][0]) + '!'; pvMsgT = 2; gunFlash = 1; K.chime(660, [0, 7, 12]); K.burst(640, p.y + 106, ['#ffe27a', '#fff', '#ffb84a'], 18, 380, { square: true, size: 9, life: .7, gravity: 300 }); K.shake(3); }
    if (ST.stage !== lastStage) { lastStage = ST.stage; formT = 3.2; pvMsg = 'NEW FLAMETHROWER: ' + GUNS[ST.stage]; pvMsgT = 3; pvT = 1; gunFlash = 1; K.chime(392, [0, 4, 7, 12, 16]); K.shake(9); K.flash('#fff', .35); for (let k = 0; k < 2; k++) K.burst(640, p.y + 106, ['#ff9a2e', '#ffe27a', '#fff', '#ff6a2e'], 22, 520 + k * 220, { square: true, size: 10, life: .9, gravity: 200 }); }
    const nj = SKINS.findIndex((_, j) => !was[j] && skinOpen(j)); if (nj >= 0) { note = 'NEW SKIN: ' + SKINS[nj].n; noteT = 3; K.chime(880, [0, 4, 7, 12, 19]); }
    return true;
  }
  function rebirth() {
    const gain = rebGain(); if (!gain) return;
    S.cores += gain; S.rb++; S.c = 0; S.life = 0; S.up = fresh().up; S.zt = 1; S.pk = ''; if (!S.perk[4]) { S.noz = [0]; S.nz = 0; } S.seed = 7 + (Math.random() * 1e6 | 0); S.mask = ''; S.x = CX; S.y = CY;
    worldKey = -1; begin(); shop = false; rebArm = 0; note = 'REBORN  +' + gain + ' CORES - SPEND THEM IN THE CORES TAB'; noteT = 5; tab = 3; K.flash('#fff', .9); K.chime(330, [0, 7, 12, 16, 19, 24]); saveNow();
  }
  const ROW0 = 160, ROWH = 30;
  // upgrade cards: two columns of seven
  const CW = 401, CH = 50, CG = 4, CARD = i => ({ x: PAN.x + 14 + (i % 2) * (CW + 10), y: PAN.y + ROW0 + 2 + ((i / 2) | 0) * (CH + CG), w: CW, h: CH }), REBY = () => PAN.y + ROW0 + 2 + 7 * (CH + CG) + 4;
  const statLine = i => { const u = S.up[i]; if (i === 10) return u ? Math.round(Math.min(90, 12 + u * 3)) + '% twin shots' : 'not built'; if (i === 11) return u ? '+' + Math.round(u * 6) + '% size' : 'not built'; if (i === 12) return u ? '+' + Math.round(u * 8) + '% cling' : 'not built'; if (i === 8) return u ? (1.2 + u * .25).toFixed(1) + ' shots/s' : 'not built'; if (i === 9) return u ? Math.round(Math.min(15, 1 + u * .4)) + '% chain' : 'not built'; return i === 0 ? 'x' + fmt(Math.pow(1.2, u) * 100) + '%' : i === 1 ? Math.round(ST.range) + ' reach' + (ST.range >= 340 ? ' MAX +heat' : '') : i === 2 ? Math.round(ST.flow) + '/s' + (ST.flow >= 420 ? ' MAX +heat' : '') : i === 3 ? Math.round(ST.cone * 115) + ' wide' : i === 4 ? '+' + u * 12 + '% spread' : i === 5 ? 'x' + fmt(Math.pow(1.06, u) * 100) + '%' : i === 6 ? Math.round(ST.fly) + ' speed' + (ST.fly >= 230 ? ' MAX' : '') : Math.round(ST.mag) + ' pull' + (ST.mag >= 220 ? ' MAX' : ''); };
  function drawPreview(g, x, y, w, h, si, st) {
    g.fillStyle = '#0e0906'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const ex = 2 * sizeOf(S.up[1]) + 6, L = GLEN[st] + ex + 4, H = GTHK[st] + 12, sc = Math.max(1, Math.min(9, Math.floor(Math.min((w - 24) / L, (h - 8) / H)))), zoom = 1 + pvT * .25;
    g.translate(x + w / 2 - ((GLEN[st] + ex) / 2 - 1) * sc * zoom - kick * 6, y + h / 2 + sc); g.scale(sc * zoom, sc * zoom);
    drawSkinned(g, st, K.t, true, null, si, 1, gunFlash, shineT > 0 ? (1 - shineT) * (GLEN[st] + 30) - 10 : -1); g.restore();
  }
  function drawShop(g) {
    const p = PAN; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0);
    box(g, p.x, p.y, p.w, p.h, '#1d130d', '#ff9a2e');
    const newSk = openCount() > S.seen;
    [['UPGRADES', 0], ['NOZZLES', 2], ['CORES', 3], ['SKINS', 1]].forEach(([n, k], j) => { const x = p.x + 16 + j * 124, on = tab === k; box(g, x, p.y + 14, 114, 38, on ? (k === 3 ? '#c55cff' : '#ff9a2e') : '#3a261a', '#000'); txt(g, n, x + 57, p.y + 33, 10, on ? '#1d130d' : k === 3 ? '#e7a6ff' : '#caa27a', 'center'); if ((k === 1 && newSk || k === 3 && S.cores > 0 && canPerk()) && !on) { g.fillStyle = (K.t * 4 | 0) & 1 ? '#ff7ae0' : '#fff'; g.fillRect(x + 100, p.y + 10, 14, 14); } });
    if (tab !== 0) txt(g, tab === 3 ? S.cores + ' CORES' : fmt(dispC), p.x + 530, p.y + 33, 13, tab === 3 ? '#e7a6ff' : '#ffb84a');
    box(g, p.x + p.w - 56, p.y + 16, 34, 34, '#7a2a1c', '#000'); txt(g, 'X', p.x + p.w - 39, p.y + 34, 14, '#fff', 'center');
    if (tab === 1) { drawSkins(g); return; }
    if (tab === 2) { drawNozzles(g); return; }
    if (tab === 3) { drawCores(g); return; }
    ['x1', 'x10', 'MAX'].forEach((m, k) => { const on = mult === [1, 10, 0][k], x = p.x + 590 + k * 62; box(g, x, p.y + 16, 54, 34, on ? '#ff9a2e' : '#3a261a', '#000'); txt(g, m, x + 27, p.y + 34, 11, on ? '#1d130d' : '#caa27a', 'center'); });
    drawPreview(g, p.x + 14, p.y + 60, p.w - 28, 94, S.skin, ST.stage);
    txt(g, GUNS[ST.stage], p.x + 24, p.y + 74, 9, '#ffe27a'); txt(g, fmt(dispC) + ' CINDERS', p.x + p.w - 24, p.y + 74, 11, '#ffb84a', 'right');
    if (pvMsgT > 0) { g.globalAlpha = Math.min(1, pvMsgT * 2); const s2 = 1 + Math.max(0, pvMsgT - 1.6) * 1.5; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(p.x + 14, p.y + 128, p.w - 28, 24); txt(g, pvMsg, 640, p.y + 140, Math.round(Math.min(13 * s2, 780 / pvMsg.length)), (K.t * 8 | 0) & 1 ? '#fff' : '#ffe27a', 'center'); g.globalAlpha = 1; }
    const ready = UP.reduce((a, _, i) => a + (buyPlan(i)[0] > 0 ? 1 : 0), 0);
    for (let i = 0; i < UP.length; i++) {
      const c = CARD(i), [n, sum] = buyPlan(i), ok = n > 0, bd = bandOf(S.up[i]), nx = MATLV[bd + 1], hot = IN.mx >= c.x && IN.mx <= c.x + c.w && IN.my >= c.y && IN.my <= c.y + c.h, M = bd >= 0 ? MATS[STAT(bd)] : null;
      // card body, lit up when you can afford it
      g.fillStyle = ok ? (hot ? '#3a2a16' : '#2e2112') : '#21170f'; g.fillRect(c.x, c.y, c.w, c.h);
      g.fillStyle = ok ? '#ff9a2e' : '#3a2a1e'; g.fillRect(c.x, c.y, 3, c.h); if (ok) { g.globalAlpha = .35 + .25 * Math.sin(K.t * 4 + i); g.strokeStyle = '#ffb84a'; g.lineWidth = 2; g.strokeRect(c.x + 1, c.y + 1, c.w - 2, c.h - 2); g.globalAlpha = 1; }
      if (rowF[i] > 0) { g.globalAlpha = rowF[i] * .55; g.fillStyle = '#ffe27a'; g.fillRect(c.x, c.y, c.w, c.h); g.globalAlpha = 1; }
      // the part itself, on a dark plate tinted by its material
      g.fillStyle = M && M[1] ? M[1] : '#120c08'; g.globalAlpha = .35; g.fillRect(c.x + 8, c.y + 4, 54, c.h - 8); g.globalAlpha = 1; g.fillStyle = '#0e0906'; g.fillRect(c.x + 10, c.y + 6, 50, c.h - 12);
      g.save(); g.beginPath(); g.rect(c.x + 10, c.y + 6, 50, c.h - 12); g.clip(); const ps = Math.max(2, Math.min(3, Math.floor(34 / (4 + sizeOf(S.up[i]) * (i === 1 ? 2 : 1))))); g.translate(c.x + 16 + (i === 1 || i === 4 ? 0 : 8), c.y + (i === 0 || i === 5 || i === 7 || i === 12 ? 26 : i === 3 || i === 9 || i === 11 ? 18 : 10)); GS = ps; curSt = ST.stage; if (S.up[i]) drawPart(g, i, S.up[i], K.t, hlI === i); else { g.globalAlpha = .4; txt(g, '?', 8, 6, 14, '#8a7566', 'center'); g.globalAlpha = 1; } GS = CS; g.restore();
      // name, level and what it does now
      txt(g, UP[i].n, c.x + 70, c.y + 13, 10, ok ? '#ffe27a' : '#caa27a'); txt(g, 'LV ' + S.up[i], c.x + 268, c.y + 13, 9, '#fff', 'right');
      txt(g, statLine(i), c.x + 70, c.y + 28, 7, '#ffb84a');
      // material and how close the next one is
      const mn = bd < 0 ? 'NOT FITTED' : MATS[bd][0]; txt(g, mn, c.x + 70, c.y + 41, 6, bd < 0 ? '#8a7566' : bd >= 8 ? '#ff7ae0' : '#e8d2b0');
      if (nx !== undefined) { const lo = bd < 0 ? 0 : MATLV[bd], k = (S.up[i] - lo) / (nx - lo); g.fillStyle = '#000'; g.fillRect(c.x + 150, c.y + 38, 118, 6); g.fillStyle = bd >= 8 ? '#ff7ae0' : '#ff9a2e'; g.fillRect(c.x + 151, c.y + 39, 116 * k, 4); txt(g, MATS[bd + 1][0], c.x + 268, c.y + 30, 5, '#8a7566', 'right'); }
      // the buy button
      const bs = 1 + rowF[i] * .08, bw = 118 * bs, bh = 36 * bs, bx = c.x + c.w - 66 - bw / 2, by2 = c.y + c.h / 2 - bh / 2;
      box(g, bx, by2, bw, bh, ok ? (rowF[i] > .5 ? '#7ad06a' : hot ? '#4aa843' : '#3d8b37') : '#3a2a22', '#000');
      if (ok && n > 1) { txt(g, 'BUY +' + n, c.x + c.w - 66, c.y + c.h / 2 - 7, 7, '#d8ffc8', 'center'); txt(g, fmt(sum), c.x + c.w - 66, c.y + c.h / 2 + 7, 10, '#fff', 'center'); } else txt(g, fmt(sum), c.x + c.w - 66, c.y + c.h / 2, 10, ok ? '#fff' : '#8a7566', 'center');
      if (i < 10 && !TC.on) txt(g, String((i + 1) % 10), c.x + c.w - 6, c.y + 8, 6, '#6a5040', 'right');
    }
    { const c = CARD(13); g.fillStyle = '#1a120c'; g.fillRect(c.x, c.y, c.w, c.h); txt(g, ready ? ready + ' UPGRADE' + (ready > 1 ? 'S' : '') + ' READY' : 'KEEP BURNING', c.x + c.w / 2, c.y + 17, 11, ready ? '#b6ff9a' : '#8a7566', 'center'); txt(g, 'Next gun: ' + (ST.stage < 14 ? GUNS[ST.stage + 1] + ' in ' + (GTH[ST.stage + 1] - ST.total) + ' levels' : 'you have the best one'), c.x + c.w / 2, c.y + 36, 7, '#caa27a', 'center'); }
    const ry = REBY(), gain = rebGain(), need = rebReq(); g.fillStyle = '#160d14'; g.fillRect(p.x + 14, ry, p.w - 28, p.y + p.h - 12 - ry);
    txt(g, 'REBIRTH ' + (S.rb + 1), p.x + 26, ry + 16, 13, '#e7a6ff'); txt(g, 'Start a tougher, richer log and earn CORES. Spend cores in the CORES tab on perks that last forever.', p.x + 26, ry + 36, 7, '#caa6d6');
    const k = Math.min(1, S.life / need); g.fillStyle = '#000'; g.fillRect(p.x + 26, ry + 50, 420, 18); g.fillStyle = gain ? '#c55cff' : '#6a3a8a'; g.fillRect(p.x + 28, ry + 52, 416 * k, 14); txt(g, fmt(S.life) + ' / ' + fmt(need), p.x + 236, ry + 60, 8, '#fff', 'center');
    box(g, p.x + p.w - 330, ry + 30, 304, 38, gain ? (rebArm > 0 ? '#ff4fd0' : '#9a3fd0') : '#2a2030', '#000'); txt(g, gain ? (rebArm > 0 ? 'SURE? TAP AGAIN' : 'REBIRTH +' + gain + ' CORES') : 'NOT YET', p.x + p.w - 178, ry + 50, 11, gain ? '#fff' : '#6a5a72', 'center');
  }
  /* ---------- the nozzle shop: each card shows its spray moving ---------- */
  function drawNozPreview(g, x, y, w, h, i, t) {
    g.fillStyle = '#0e0906'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const fc = FCOL(), c1 = hex(fc[1]), c2 = hex(fc[2]), pat = NOZ[i].pat, ox = x + 14, oy = y + h / 2, W2 = w - 20, hs = (k, s2) => ((Math.sin(k * 12.9898 + s2 * 78.233) * 43758.5453) % 1 + 1) % 1;
    g.fillStyle = '#555'; g.fillRect(x + 2, oy - 3, 12, 6); g.fillStyle = c1;
    const dot = (px2, py2, r, c) => { g.fillStyle = c; g.fillRect(Math.round(px2 - r), Math.round(py2 - r), Math.ceil(r * 2), Math.ceil(r * 2)); };
    const N2 = pat === 'std' && NOZ[i].size < 1 ? 70 : pat === 'lance' ? 40 : pat === 'gloop' || pat === 'mortar' || pat === 'cluster' ? 7 : 30;
    for (let k = 0; k < N2; k++) {
      const ph = ((t * (pat === 'lance' ? 2.2 : pat === 'gloop' ? .45 : pat === 'mortar' ? .5 : .9)) + k / N2) % 1, r0 = 2 + NOZ[i].size * 2.2, hk = hs(k, 1) - .5;
      let px2 = ox + ph * W2, py2 = oy, r = r0 * (1 - ph * .3);
      if (pat === 'std') py2 += hk * ph * h * .6 * NOZ[i].cone / 1.6;
      else if (pat === 'gloop') { py2 += hk * 6 + ph * ph * 18; r = r0 * 1.2; }
      else if (pat === 'lance') { py2 += hk * 1.5; r = 1.6; }
      else if (pat === 'mortar') { px2 = ox + ph * W2 * .9; py2 = oy + 10 - Math.sin(ph * Math.PI) * h * .4; if (ph > .9) { for (let m = 0; m < 6; m++) dot(px2 + Math.cos(m) * (ph - .9) * 160, py2 - Math.abs(Math.sin(m)) * (ph - .9) * 120, 2, c2); } }
      else if (pat === 'spiral') py2 += Math.sin(ph * 14 + (k & 1) * Math.PI - t * 6) * 12 * ph + 0;
      else if (pat === 'burst') { const pp = (t * 1.4) % 1; px2 = ox + pp * W2 * (.7 + hs(k, 3) * .3); py2 = oy + hk * pp * h * .9; r = r0 * (1 - pp * .4); }
      else if (pat === 'fan') { px2 = ox + 4 + ph * W2; py2 = oy + hk * h * .7; r = r0 * .7; }
      else if (pat === 'cluster') { if (ph < .45) py2 += hk * 3; else { for (let m = 0; m < 5; m++) dot(px2, oy + (m - 2) * (ph - .45) * 70, r0 * .55, m & 1 ? c2 : c1); continue; } r = r0 * 1.1; }
      else if (pat === 'vortex') { const a = ph * 9 + (k % 3) * 2.094 - t * 3, rr2 = ph * Math.min(w, h) * .55; px2 = x + w / 2 + Math.cos(a) * rr2; py2 = oy + Math.sin(a) * rr2 * .8; }
      dot(px2, py2, r, ph < .3 ? c2 : c1);
    }
    g.restore();
  }
  const wrap = (str, n) => { const out = []; let line = ''; for (const wd of str.split(' ')) { if ((line + ' ' + wd).trim().length > n) { out.push(line.trim()); line = wd; } else line += ' ' + wd; } if (line.trim()) out.push(line.trim()); return out; };
  function drawNozzles(g) {
    const p = PAN; txt(g, 'FITTED: ' + NOZ[S.nz].n, p.x + p.w - 70, p.y + 33, 9, '#caa27a', 'right');
    for (let k = 0; k < NOZ.length; k++) {
      const cx = p.x + 16 + (k % 5) * 164, cy = p.y + 62 + ((k / 5) | 0) * 282, own = S.noz.includes(k), on = S.nz === k, can = S.c >= NOZ[k].price;
      box(g, cx, cy, 156, 272, on ? '#4a2e14' : '#241810', on ? '#ffe27a' : '#000'); drawNozPreview(g, cx + 5, cy + 5, 146, 110, k, K.t + k * .37);
      txt(g, NOZ[k].n, cx + 78, cy + 132, NOZ[k].n.length > 11 ? 8 : 10, '#ffe27a', 'center'); wrap(NOZ[k].d, 22).forEach((ln, j) => txt(g, ln, cx + 78, cy + 156 + j * 15, 7, '#b08e6c', 'center'));
      const st = ['', 'x' + NOZ[k].size.toFixed(1) + ' size', NOZ[k].rate >= 1.5 ? 'fast flow' : NOZ[k].rate <= .5 ? 'slow, heavy' : '', NOZ[k].spd > 2 ? 'long reach' : ''].filter(Boolean).join('  '); txt(g, st, cx + 78, cy + 186, 7, '#ffb84a', 'center'); txt(g, 'DRILL', cx + 12, cy + 216, 6, '#caa27a', 'left'); for (let q = 0; q < 6; q++) { g.fillStyle = q < Math.max(1, Math.round(NOZ[k].drill * 2.5)) ? '#e8e0d0' : '#2a1c12'; g.fillRect(cx + 50 + q * 9, cy + 211, 7, 9); } txt(g, 'RUNNY', cx + 12, cy + 201, 6, '#8ab8d8', 'left'); txt(g, 'THICK', cx + 144, cy + 201, 6, '#ffb84a', 'right'); for (let q = 0; q < 6; q++) { g.fillStyle = q < Math.round(NOZ[k].visc * 6) ? (q < 2 ? '#8ab8d8' : q < 4 ? '#ffd27a' : '#ff8a2e') : '#2a1c12'; g.fillRect(cx + 50 + q * 9, cy + 196, 7, 9); }
      box(g, cx + 10, cy + 226, 136, 34, on ? '#7a5a2a' : own ? '#3a6a8a' : can ? '#3d8b37' : '#3a2a22', '#000'); txt(g, on ? 'FITTED' : own ? 'FIT IT' : fmt(NOZ[k].price), cx + 78, cy + 243, 11, on || own || can ? '#fff' : '#8a7566', 'center');
    }
  }
  function nozTap(k) {
    if (S.noz.includes(k)) { S.nz = k; } else if (S.c >= NOZ[k].price) { S.c -= NOZ[k].price; S.noz.push(k); S.nz = k; pvMsg = 'NEW NOZZLE: ' + NOZ[k].n; pvMsgT = 2; K.chime(523, [0, 4, 7, 12, 16]); K.shake(5); K.flash('#fff', .25); }
    else { K.sfx(150, .12, 'sawtooth', .06); return; }
    gunFlash = 1; shineT = 1; kick = 1; const p = PAN, cx = p.x + 16 + (k % 5) * 164 + 78, cy = p.y + 62 + ((k / 5) | 0) * 282 + 243; K.burst(cx, cy, ['#ffe27a', '#ff9a2e', '#fff'], 22, 320, { square: true, size: 8, life: .6, gravity: 400 }); K.sfx(700, .06, 'square', .06); K.sfx(1050, .08, 'square', .05, 0, .05); saveNow();
  }
  /* ---------- the core shop ---------- */
  const PSHOW = [0, 1, 3, 4, 5];
  const canPerk = () => PERKS.some((q, i) => i !== 2 && S.perk[i] < q[2] && S.cores >= q[3](S.perk[i]));
  const perkNow = i => { const n = S.perk[i]; return i === 0 ? '+' + n * 25 + '% cinders' : i === 1 ? '+' + n * 15 + '% heat' : i === 2 ? 'parts start at LV ' + n * 2 : i === 3 ? '+' + n * 25 + '% chests, luckier' : i === 4 ? (n ? 'KEPT' : 'nozzles reset') : '+' + n * 15 + '% burn time'; };
  function drawCores(g) {
    const p = PAN; g.fillStyle = '#160d14'; g.fillRect(p.x + 14, p.y + 60, p.w - 28, 84);
    txt(g, 'CORES: ' + S.cores, p.x + 30, p.y + 84, 18, '#e7a6ff'); txt(g, 'You earn cores each time you REBIRTH (bottom of UPGRADES).', p.x + 30, p.y + 110, 8, '#caa6d6'); txt(g, 'Spend them here on perks that are never lost, not even by rebirth.', p.x + 30, p.y + 126, 8, '#caa6d6');
    txt(g, 'next rebirth: +' + rebGain() + ' cores', p.x + p.w - 30, p.y + 84, 9, rebGain() ? '#ff7ae0' : '#7a6a82', 'right');
    PSHOW.forEach((i, row) => { const q = PERKS[i], y = p.y + 150 + row * 66, n = S.perk[i], max = n >= q[2], c = q[3](n), ok = !max && S.cores >= c;
      g.fillStyle = row & 1 ? '#1e1220' : '#24152a'; g.fillRect(p.x + 14, y, p.w - 28, 60); if (rowF[i] > 0) { g.globalAlpha = rowF[i] * .5; g.fillStyle = '#e7a6ff'; g.fillRect(p.x + 14, y, p.w - 28, 60); g.globalAlpha = 1; }
      g.fillStyle = '#c55cff'; g.beginPath(); g.arc(p.x + 46, y + 30, 16, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x + 46, y + 30, 7 + Math.sin(K.t * 3 + i) * 2, 0, 7); g.fill();
      txt(g, q[0], p.x + 76, y + 20, 12, '#e7a6ff'); txt(g, q[1], p.x + 76, y + 42, 8, '#b49ac0');
      txt(g, 'LV ' + n + (q[2] > 1 ? ' / ' + q[2] : ''), p.x + 440, y + 20, 10, '#fff'); txt(g, perkNow(i), p.x + 440, y + 42, 8, '#ffb84a');
      box(g, p.x + p.w - 240, y + 13, 214, 34, max ? '#3a2a44' : ok ? '#8a3fc0' : '#2a2030', '#000'); txt(g, max ? 'MAXED' : c + ' CORE' + (c > 1 ? 'S' : ''), p.x + p.w - 133, y + 30, 11, max || ok ? '#fff' : '#6a5a72', 'center'); });
  }
  function buyPerk(i) { const q = PERKS[i], n = S.perk[i], c = q[3](n); if (n >= q[2] || S.cores < c) { K.sfx(150, .12, 'sawtooth', .06); return; }
    S.cores -= c; S.perk[i]++; calc(); rowF[i] = 1; K.chime(440, [0, 7, 12, 19]); K.shake(4); K.burst(PAN.x + PAN.w - 133, PAN.y + 180 + Math.max(0, PSHOW.indexOf(i)) * 66, ['#e7a6ff', '#fff', '#c55cff'], 26, 360, { square: true, size: 8, life: .6 }); saveNow(); }
  const SPP = 12;
  function drawSkins(g) {
    const p = PAN, pages = Math.ceil(SKINS.length / SPP); S.seen = Math.max(S.seen, openCount());
    txt(g, openCount() + ' / ' + SKINS.length + ' UNLOCKED', p.x + 560, p.y + 33, 10, '#caa27a');
    for (let k = 0; k < SPP; k++) {
      const i = page * SPP + k; if (i >= SKINS.length) break; const cx = p.x + 18 + (k % 4) * 202, cy = p.y + 66 + (k >> 2) * 178, open = skinOpen(i), on = S.skin === i;
      box(g, cx, cy, 194, 168, on ? '#4a2e14' : '#241810', on ? '#ffe27a' : '#000');
      if (open) drawPreview(g, cx + 6, cy + 6, 182, 112, i, ST.stage); else { drawPreview(g, cx + 6, cy + 6, 182, 112, i, ST.stage); g.fillStyle = 'rgba(10,6,4,.78)'; g.fillRect(cx + 6, cy + 6, 182, 112); txt(g, 'LOCKED', cx + 97, cy + 62, 12, '#8a7566', 'center'); }
      txt(g, SKINS[i].n, cx + 97, cy + 134, 11, open ? '#ffe27a' : '#8a7566', 'center'); txt(g, on ? 'EQUIPPED' : open ? 'TAP TO EQUIP' : skinReq(i), cx + 97, cy + 154, 8, on ? '#b6ff9a' : open ? '#caa27a' : '#7a6556', 'center');
    }
    const by = p.y + p.h - 34; txt(g, 'PAGE ' + (page + 1) + ' / ' + pages, 640, by, 10, '#caa27a', 'center');
    box(g, p.x + 250, by - 16, 80, 32, page > 0 ? '#3a261a' : '#1d130d', '#000'); txt(g, '<', p.x + 290, by, 14, '#ffe27a', 'center');
    box(g, p.x + p.w - 330, by - 16, 80, 32, page < pages - 1 ? '#3a261a' : '#1d130d', '#000'); txt(g, '>', p.x + p.w - 290, by, 14, '#ffe27a', 'center');
  }
  function shopTap(x, y) {
    const p = PAN; if (x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h || (x > p.x + p.w - 64 && y < p.y + 56)) { shop = false; return; }
    if (y < p.y + 56) { if (x < p.x + 136) tab = 0; else if (x < p.x + 260) tab = 2; else if (x < p.x + 384) tab = 3; else if (x < p.x + 508) tab = 1; else if (tab === 0) for (let k = 0; k < 3; k++) if (x >= p.x + 586 + k * 62 && x < p.x + 648 + k * 62) mult = [1, 10, 0][k]; K.sfx(600, .04, 'square', .04); return; }
    if (tab === 3) { const row = Math.floor((y - p.y - 150) / 66); if (row >= 0 && row < PSHOW.length && x > p.x + p.w - 250) buyPerk(PSHOW[row]); return; }
    if (tab === 2) { const k = Math.floor((x - p.x - 16) / 164) + 5 * Math.floor((y - p.y - 62) / 282); if (k >= 0 && k < NOZ.length && y > p.y + 62 + (k >= 5 ? 282 : 0) + 222) nozTap(k); return; }
    if (tab === 1) {
      const pages = Math.ceil(SKINS.length / SPP), by = p.y + p.h - 34;
      if (y > by - 20) { if (x < 640 && page > 0) page--; else if (x > 640 && page < pages - 1) page++; K.sfx(500, .04, 'square', .04); return; }
      const k = Math.floor((x - p.x - 14) / 202) + 4 * Math.floor((y - p.y - 62) / 178), i = page * SPP + k;
      if (k >= 0 && k < SPP && i < SKINS.length) { if (skinOpen(i)) { S.skin = i; gunFlash = 1; shineT = 1; kick = 1; K.chime(700, [0, 7, 12]); K.burst(x, y, ['#ffe27a', '#fff'], 18, 300, { square: true, size: 7, life: .5 }); } else K.sfx(150, .12, 'sawtooth', .06); }
      return;
    }
    for (let i = 0; i < UP.length; i++) { const c = CARD(i); if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) { buy(i); return; } }
    const ry = REBY(); if (y > ry + 24 && x > p.x + p.w - 340 && rebGain()) { if (rebArm > 0) rebirth(); else { rebArm = 3; K.sfx(440, .1, 'triangle', .08); } }
  }
  // FLAME SLOTS: spend cores on a spin; three of a kind wins a flame colour
  let slotsOpen = false, spinAt = -9, spinRes = null, spinMsg = '';
  const SLB = () => ({ x: K.view.x0 + 62 / Math.min(innerWidth / 1280, innerHeight / 720), y: K.view.y0 + 82, w: 200, h: 40 });
  const SP = { x: 300, y: 70, w: 680, h: 590 }, SPIN_COST = 2;
  function spin() { if (K.t - spinAt < 1.8) return; if (S.cores < SPIN_COST) { spinMsg = 'You need ' + SPIN_COST + ' cores. Rebirth to earn more.'; K.sfx(150, .12, 'sawtooth', .06); return; }
    S.cores -= SPIN_COST; spinAt = K.t; spinMsg = ''; if (!Array.isArray(S.fls)) S.fls = [];
    const pick = () => { let tot = 0; const w = FLAMES.map((_, i) => (S.fls.includes(i) ? .35 : 1) / FRARE[i]); for (const x of w) tot += x; let r = rf() * tot; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return 0; };
    const r = rf(); let a = pick(), b, c;
    if (r < .34) { b = c = a; } else if (r < .76) { b = a; do { c = (rf() * FLAMES.length) | 0; } while (c === a); } else { do { b = (rf() * FLAMES.length) | 0; } while (b === a); do { c = (rf() * FLAMES.length) | 0; } while (c === a || c === b); }
    if (r >= .34 && r < .76 && rf() < .5) { const t2 = b; b = c; c = t2; }
    spinRes = { r: [a, b, c], paid: false }; K.sfx(300, .3, 'square', .05, 400); saveNow(); }
  function settleSpin() { if (!spinRes || spinRes.paid || K.t - spinAt < 1.75) return; spinRes.paid = true; const [a, b, c] = spinRes.r;
    if (a === b && b === c) { if (S.fls.includes(a)) { S.cores += 1; spinMsg = FLN2[a] + ' again - you already have it. +1 core back'; } else { S.fls.push(a); S.fl = a; spinMsg = 'JACKPOT! ' + FLN2[a] + ' FLAME UNLOCKED'; K.flash('#fff', .4); K.shake(6); }
      K.chime(523, [0, 4, 7, 12, 16, 19, 24]); K.burst(640, 300, ['#ffe27a', '#fff', '#ff9a2e'], 40, 500, { square: true, size: 8, life: .8 }); }
    else if (a === b || b === c || a === c) { S.cores += 1; spinMsg = 'A pair - 1 core back'; K.chime(440, [0, 7]); }
    else { spinMsg = 'No match. Try again!'; K.sfx(180, .2, 'triangle', .05, -60); } saveNow(); }
  function flameIcon(g, x, y, sz, fi, t) { const c = FPAL(fi); for (let k = 0; k < 3; k++) { const cc = c[k], r = sz * (1 - k * .28), fl = Math.sin(t * 9 + k + fi) * sz * .06; g.fillStyle = hex(cc); g.beginPath(); g.moveTo(x, y - r * 1.5 + fl); g.quadraticCurveTo(x + r * .95, y - r * .3, x + r * .7, y + r * .45); g.arc(x, y + r * .45, r * .7, 0, Math.PI); g.quadraticCurveTo(x - r * .95, y - r * .3, x, y - r * 1.5 + fl); g.fill(); } }
  function drawSlots(g) { const v = K.view, p = SP; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); box(g, p.x, p.y, p.w, p.h, '#1d130d', '#ffb84a');
    txt(g, 'FLAME SLOTS', 640, p.y + 34, 20, '#ffe27a', 'center'); txt(g, 'CORES: ' + S.cores + '   (' + SPIN_COST + ' per spin)', 640, p.y + 64, 9, '#e7a6ff', 'center');
    const res = spinRes ? spinRes.r : [0, 1, 2];
    for (let k = 0; k < 3; k++) { const x = 640 + (k - 1) * 160, y = p.y + 160, stop = spinAt + .8 + k * .45, rolling = K.t < stop; box(g, x - 64, y - 70, 128, 150, '#0e0906', '#000');
      const fi = rolling ? ((K.t * 18 + k * 5) | 0) % FLAMES.length : res[k]; flameIcon(g, x, y, 34, fi, K.t); txt(g, FLN2[fi], x, y + 62, 9, rolling ? '#8a7566' : '#fff', 'center'); if (!rolling && FRARE[fi] >= 3) txt(g, FRARE[fi] >= 5 ? 'LEGENDARY' : FRARE[fi] >= 4 ? 'EPIC' : 'RARE', x, y - 56, 7, FRARE[fi] >= 5 ? '#ffe27a' : '#ff7ae0', 'center'); }
    const can = S.cores >= SPIN_COST && K.t - spinAt >= 1.8, hot = Math.abs(IN.mx - 640) < 150 && Math.abs(IN.my - (p.y + 290)) < 28;
    box(g, 490, p.y + 262, 300, 56, can ? (hot ? '#ffb84a' : '#ff9a2e') : '#3a261a', '#000'); txt(g, 'SPIN', 640, p.y + 290, 18, can ? '#1d130d' : '#8a7566', 'center');
    if (spinMsg) txt(g, spinMsg, 640, p.y + 342, 9, spinMsg[0] === 'J' ? '#ffe27a' : '#e8d2b0', 'center');
    txt(g, 'YOUR FLAMES (' + (S.fls || []).length + ' / ' + FLAMES.length + ') - TAP TO WEAR', 640, p.y + 376, 8, '#caa27a', 'center'); const own = [-1].concat(S.fls || []);
    own.forEach((fi, i) => { const row = (i / 12) | 0, inRow = Math.min(12, own.length - row * 12), x = 640 + ((i % 12) - (inRow - 1) / 2) * 52, y = p.y + 420 + row * 52, on = (S.fl == null ? -1 : S.fl) === fi; box(g, x - 22, y - 22, 44, 44, on ? '#5a3a1a' : '#2a1c12', on ? '#ffe27a' : '#000'); if (fi < 0) txt(g, 'AUTO', x, y, 7, '#e8d2b0', 'center'); else flameIcon(g, x, y + 4, 11, fi, K.t); });
    box(g, p.x + p.w - 50, p.y + 14, 34, 34, '#7a2a1c', '#000'); txt(g, 'X', p.x + p.w - 33, p.y + 32, 14, '#fff', 'center');
    if (ST.stage >= 14) txt(g, 'The World Eater always burns red', 640, p.y + p.h - 12, 7, '#8a7566', 'center'); }
  function slotTap(x, y) { const p = SP; if (Math.abs(x - (p.x + p.w - 33)) < 22 && Math.abs(y - (p.y + 32)) < 22) { slotsOpen = false; return; } if (Math.abs(x - 640) < 150 && Math.abs(y - (p.y + 290)) < 28) { spin(); return; }
    const own = [-1].concat(S.fls || []); own.forEach((fi, i) => { const row = (i / 12) | 0, inRow = Math.min(12, own.length - row * 12), bx = 640 + ((i % 12) - (inRow - 1) / 2) * 52, by = p.y + 420 + row * 52; if (Math.abs(x - bx) < 24 && Math.abs(y - by) < 24) { S.fl = fi; K.sfx(600, .05, 'square', .05); saveNow(); } });
    if (x < p.x || x > p.x + p.w || y < p.y || y > p.y + p.h) slotsOpen = false; }
  const BTN = () => ({ x: K.view.x1 - 250, y: K.view.y0 + 14, w: 236, h: 50 });
  const TC = { on: false, mid: -1, aid: -1, mox: 0, moy: 0, aox: 0, aoy: 0, mx: 0, my: 0, ax: 0, ay: 0 };
  function drawHud(g) {
    const v = K.view, can = UP.reduce((a, u, i) => a + (cost(i, S.up[i]) <= S.c ? 1 : 0), 0), b = BTN();
    if (MODE !== 'main') drawModeHud(g, v); else {
    const hx = v.x0 + 62 / Math.min(innerWidth / 1280, innerHeight / 720); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(hx, v.y0 + 10, 330, 62); txt(g, fmt(S.c), hx + 14, v.y0 + 32, 20, '#ffb84a'); txt(g, '+' + fmt(rate) + '/s   CORES ' + S.cores, hx + 14, v.y0 + 58, 10, '#caa27a');
    { const sb = SLB(), cs = S.cores >= SPIN_COST; box(g, sb.x, sb.y, sb.w, sb.h, cs ? '#5a2a6a' : '#2a1c22', cs ? '#e7a6ff' : '#000'); flameIcon(g, sb.x + 22, sb.y + 22, 9, (K.t * 2 | 0) % FLAMES.length, K.t); txt(g, 'FLAME SLOTS', sb.x + 42, sb.y + 20, 9, cs ? '#fff' : '#8a7566'); }
    txt(g, ZONES[tierAt(P.x | 0, P.y | 0) - 1], 640, v.y0 + 24, 12, '#e8d2b0', 'center');
    box(g, b.x, b.y, b.w, b.h, can ? '#3d8b37' : '#3a261a', can ? '#b6ff9a' : '#000'); txt(g, 'UPGRADES' + (TC.on ? '' : ' [E]'), b.x + b.w / 2, b.y + 17, 11, '#fff', 'center'); txt(g, openCount() > S.seen ? 'NEW SKIN!' : can ? can + ' READY' : 'need more cinders', b.x + b.w / 2, b.y + 38, 10, can ? '#d8ffc8' : '#8a7566', 'center');
    if (rebGain()) txt(g, 'REBIRTH READY', b.x + b.w / 2, b.y + 70, 10, (K.t * 3 | 0) & 1 ? '#ff7ae0' : '#fff', 'center');
    // the gun: its name and how far to its next shape
    const st = ST.stage, nx = st < GUNS.length - 1 ? GTH[st + 1] : 0, by = v.y1 - 50, bx = TC.on ? 640 - 190 : v.x0 + 16;
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(bx, by - 8, 380, 46); txt(g, GUNS[st], bx + 12, by + 6, 11, '#ffe27a');
    if (nx) { const k = (ST.total - GTH[st]) / (nx - GTH[st]); g.fillStyle = '#000'; g.fillRect(bx + 12, by + 20, 240, 10); g.fillStyle = '#ff9a2e'; g.fillRect(bx + 12, by + 20, 240 * k, 10); txt(g, (nx - ST.total) + ' to next', bx + 262, by + 26, 10, '#caa27a'); } else txt(g, 'FINAL FORM', bx + 12, by + 26, 8, '#ff7ae0');
    }
    if (S.auto && !TC.on) txt(g, 'AUTO FIRE [F]', v.x0 + 16, by - 22, 8, '#ffb84a');
    if (tip < 12 && S.tot < 30) txt(g, TC.on ? 'LEFT THUMB FLOATS  -  RIGHT THUMB BURNS' : 'WASD FLOATS  -  HOLD CLICK TO BURN THE WOOD', 640, v.y1 - 96, 11, '#fff', 'center');
    if (formT > 0) { const a = Math.min(1, formT); g.globalAlpha = a; txt(g, 'NEW FLAMETHROWER', 640, 250, 14, '#fff', 'center'); txt(g, GUNS[st], 640, 290, 26, (K.t * 8 | 0) & 1 ? '#ffe27a' : '#ff9a2e', 'center'); g.globalAlpha = 1; }
    if (streak > 8 && !shop) { const m = 1 + Math.min(2, streak / 160), w3 = 220, x3 = 640 - w3 / 2, y3 = v.y1 - 120; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x3 - 6, y3 - 18, w3 + 12, 34); g.fillStyle = m >= 2.5 ? '#ff4fd0' : m >= 2 ? '#ff7a2e' : '#ffb84a'; g.fillRect(x3, y3 + 4, w3 * (m - 1) / 2, 8); txt(g, 'BURN STREAK x' + m.toFixed(1), 640, y3 - 4, 10, '#fff', 'center'); }
    if (zoneT > 0) { const a = Math.min(1, zoneT, (3.5 - zoneT) * 4 + .2), sc2 = 1 + Math.max(0, zoneT - 3) * .6; g.globalAlpha = a; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(v.x0, 300, v.x1 - v.x0, 110); txt(g, zoneMsg, 640, 342, Math.round(30 * sc2), zoneMsg === 'CAVE FOUND!' ? '#9fe8ff' : '#ffe27a', 'center'); txt(g, zoneSub, 640, 386, 11, '#fff', 'center'); g.globalAlpha = 1; }
    if (reel) { const sp = reel.t < .9, k = sp ? reel.shown % PRIZES.length : reel.k, w2 = 420, x2 = 640 - w2 / 2, y2 = v.y0 + 92; box(g, x2, y2, w2, 70, '#1d130d', sp ? '#ffe27a' : PRIZES[k][2]); txt(g, 'LUCKY CHEST', 640, y2 + 16, 10, '#caa27a', 'center'); txt(g, PRIZES[k][0], 640, y2 + 46, sp ? 18 : 22, sp ? '#fff' : PRIZES[k][2], 'center'); }
    if (frenzyT > 0) txt(g, 'FRENZY x3  ' + Math.ceil(frenzyT) + 's', 640, v.y0 + 48, 12, (K.t * 6 | 0) & 1 ? '#ff7ae0' : '#fff', 'center');
    if (noteT > 0) { g.globalAlpha = Math.min(1, noteT); txt(g, note, 640, 200, 22, '#e7a6ff', 'center'); g.globalAlpha = 1; }
    if (TC.on && !shop) { g.lineWidth = 4; for (const [id, ox, oy, dx, dy, c] of [[TC.mid, TC.mox, TC.moy, TC.mx, TC.my, '#fff'], [TC.aid, TC.aox, TC.aoy, TC.ax, TC.ay, '#ff9a2e']]) if (id >= 0) { g.strokeStyle = c; g.globalAlpha = .35; g.beginPath(); g.arc(ox, oy, 70, 0, 7); g.stroke(); g.globalAlpha = .6; g.fillStyle = c; g.beginPath(); g.arc(ox + dx * 70, oy + dy * 70, 26, 0, 7); g.fill(); g.globalAlpha = 1; } }
  }

  /* ---------- LEVELS and RACE: their own small logs, their own loadout; your main log and save are left alone ---------- */
  let raceAsked = false, MODE = 'main', MAIN = null, LV = null, lvlSel = false, RC = null;
  const LSAVE = () => { const b = K.save.bhL; if (b && typeof b === 'object' && b.st) return b; return (K.save.bhL = { st: {}, top: 1 }); };
  const NLEV = 30, BOSSN = ['OLD STUMP', 'IRONBARK', 'THE SAP KING', 'HOLLOW HEART', 'EMBER EATER', 'WORLD ROOT'];
  const lvTier = n => Math.min(7, 1 + ((n - 1) / 5 | 0)), lvKind = n => n % 5 === 0 ? 'boss' : ['clear', 'dig', 'gold', 'maze'][(n - 1) % 5];
  const lvTime = n => lvKind(n) === 'boss' ? 150 + n * 2 : 90 + n * 4;
  const lvLoad = n => { const t = lvTier(n), b = 9 + Math.round(n * 1.8), u = Array(UP.length).fill(b); u[0] = 11 + 12 * (t - 1) + ((n - 1) % 5); u[4] = Math.min(b, 18); return u; };
  const LVGOAL = { clear: 'Burn 85% of the wood', dig: 'Burn a way through to the flag', gold: 'Burn every gold knot', maze: 'Burn 80% of the wood around the rocks', boss: 'Burn out the boss\'s heart' };
  function modeState(up) { return Object.assign(fresh(), { up, noz: MAIN.noz.slice(), nz: MAIN.nz, skin: MAIN.skin, fl: MAIN.fl, fls: (MAIN.fls || []).slice(), rb: 0, perk: [0, 0, 0, 0, 0, 0], seen: MAIN.seen, gw: GW }); }
  function clearWorld() { T.fill(ROCK); HP.fill(255); H.fill(0); B.fill(0); fn = 0; sparks = []; debris = []; bursts.length = 0; pops.length = 0; bank = 0; frenzyT = 0; reel = null; streak = 0; }
  function carve(x0, y0, x1, y1, f) { for (let y = Math.max(12, y0 | 0); y <= Math.min(GH - 13, y1 | 0); y++) for (let x = Math.max(12, x0 | 0); x <= Math.min(GW - 13, x1 | 0); x++) { const v = f(x, y); if (v >= 0) T[y * GW + x] = v; } }
  function woodIn(x0, y0, x1, y1, flag) { let n = 0; for (let y = y0; y <= y1; y += 2) { const row = y * GW; for (let x = x0; x <= x1; x += 2) { const t = T[row + x]; if (t && !(t & ROCK) && (!flag || t & flag)) n++; } } return n; }
  function enterMode(m) { if (MODE === 'main') { saveNow(); MAIN = S; } MODE = m; shop = slotsOpen = menuOpen = false; lvlSel = false; worldKey = -2; }
  function leaveMode() { if (MODE === 'main') return; if (MODE === 'race' && MP.online()) MP.leave(); MODE = 'main'; LV = RC = null; S = null; worldKey = -1; begin(); menuOpen = true; }
  // one level: a chamber of wood cut into rock, with a goal
  function startLevel(n) {
    enterMode('level'); const r = mulberry(n * 7919 + 17), tier = lvTier(n), kind = lvKind(n); S = modeState(lvLoad(n)); calc(); clearWorld();
    const w = Math.min(560, 150 + n * 13), h = Math.min(230, 80 + n * 5), x0 = CX - (w >> 1), y0 = CY - (h >> 1), x1 = x0 + w, y1 = y0 + h, wt = (x, y) => Math.min(7, tier + (noise(x * 3 % GW, y * 3 % GH) > .72 && tier < 7 ? 1 : 0));
    LV = { n, kind, tier, t: 0, lim: lvTime(n), x0, y0, x1, y1, done: 0, fail: 0, chk: 0, pct: 0, need: kind === 'maze' ? .8 : .85, sap: [], sapT: 3, regT: 4, hitT: 0, boss: null };
    if (kind === 'dig') { const len = Math.min(800, 260 + n * 18), cy = CY; LV.x0 = CX - (len >> 1); LV.x1 = CX + (len >> 1); LV.y0 = cy - 40; LV.y1 = cy + 40;
      carve(LV.x0, LV.y0, LV.x1, LV.y1, (x, y) => { const k = Math.abs(y - cy) + (noise(x * 2 % GW, y * 2 % GH) - .5) * 30; return k < 34 ? wt(x, y) : -1; }); LV.flagX = LV.x1 - 14; LV.flagY = cy; }
    else carve(x0, y0, x1, y1, (x, y) => { const dx = (x - CX) / (w / 2), dy = (y - CY) / (h / 2), d = dx * dx + dy * dy + (noise(x * 2 % GW, y * 2 % GH) - .5) * .5; return d < 1 ? wt(x, y) : -1; });
    if (kind === 'maze') for (let k = 0; k < 10 + n; k++) { const px = x0 + 30 + r() * (w - 60), py = y0 + 20 + r() * (h - 40), pr = 5 + r() * 9; carve(px - pr, py - pr, px + pr, py + pr, (x, y) => Math.hypot(x - px, y - py) < pr ? ROCK : -1); }
    if (kind === 'gold') { LV.gold = 0; for (let k = 0; k < 6 + (n >> 1); k++) { const px = x0 + 30 + r() * (w - 60), py = y0 + 20 + r() * (h - 40); carve(px - 5, py - 5, px + 5, py + 5, (x, y) => { const t = T[y * GW + x]; return Math.hypot(x - px, y - py) < 4 && t && !(t & ROCK) ? t | GOLD : -1; }); } }
    // a little cave to start in on the left
    const sx = kind === 'dig' ? LV.x0 + 14 : x0 + 22; carve(sx - 9, CY - 7, sx + 9, CY + 7, (x, y) => Math.hypot(x - sx, (y - CY) * 1.2) < 8 ? 0 : -1);
    for (let k = 0; k < 4 + (n >> 2); k++) { const px = LV.x0 + 40 + r() * (LV.x1 - LV.x0 - 80), py = LV.y0 + 15 + r() * (LV.y1 - LV.y0 - 30), t0 = T[(py | 0) * GW + (px | 0)]; if (t0 && !(t0 & ROCK)) carve(px - 3, py - 3, px + 3, py + 3, (x, y) => { const t = T[y * GW + x]; return Math.hypot(x - px, y - py) < 2.4 && t && !(t & ROCK) ? t | CHEST : -1; }); }
    if (kind === 'boss') { const bx = x1 - Math.min(110, w * .3), by = CY, R = 34 + n, core = 10 + (n >> 2); LV.boss = { x: bx, y: by, R, core, name: BOSSN[(n / 5 | 0) - 1] || 'THE LAST LOG', max: 0, hp: 0, ang: 0, hurtT: 0 };
      carve(bx - R, by - R, bx + R, by + R, (x, y) => { const d = Math.hypot(x - bx, y - by); return d < core ? Math.min(7, tier + 1) | KNOT : d < R ? Math.min(7, tier + 1) : -1; }); LV.boss.max = LV.boss.hp = coreCells(); }
    LV.total = Math.max(1, woodIn(LV.x0, LV.y0, LV.x1, LV.y1)); if (kind === 'gold') LV.gold = Math.max(1, woodIn(LV.x0, LV.y0, LV.x1, LV.y1, GOLD));
    P.x = sx; P.y = CY; P.vx = P.vy = 0; cam.x = P.x; cam.y = P.y; lastStage = ST.stage; worldKey = -2; rushSt = ST.stage;
    zoneMsg = 'LEVEL ' + n + (kind === 'boss' ? ': ' + LV.boss.name : ''); zoneSub = LVGOAL[kind] + '  -  ' + LV.lim + 's'; zoneT = 3.5; K.chime(392, [0, 4, 7, 12]);
  }
  function coreCells() { const b = LV.boss; let n = 0; for (let y = (b.y - b.core) | 0; y <= b.y + b.core; y++) for (let x = (b.x - b.core) | 0; x <= b.x + b.core; x++) { const t = T[y * GW + x]; if (t && t & KNOT && !(t & ROCK)) n++; } return n; }
  function stars(L) { const k = L.t / L.lim; return k < .5 ? 3 : k < .75 ? 2 : 1; }
  function finishLevel(win) {
    const L = LV; if (L.done || L.fail) return; if (!win) { L.fail = 1; K.sfx(160, .4, 'sawtooth', .07, -80); return; }
    L.done = 1; L.st = stars(L); const sv = LSAVE(), old = sv.st[L.n] || 0; sv.st[L.n] = Math.max(old, L.st); sv.top = Math.max(sv.top, Math.min(NLEV, L.n + 1));
    L.prize = Math.round(150 * Math.pow(3.2, L.n / 3) * L.st * (old ? .4 : 1)); L.cores = L.kind === 'boss' && !old ? 2 + (L.n / 10 | 0) : 0; MAIN.c += L.prize; MAIN.life += L.prize; MAIN.cores += L.cores;
    K.persist(); K.chime(523, [0, 4, 7, 12, 16, 19, 24]); K.flash('#fff', .5); K.shake(6); for (let k = 0; k < 3; k++) K.burst(640, 300, ['#ffe27a', '#fff', '#ff9a2e'], 30, 520, { square: true, size: 8, life: .9 });
  }
  function levelStep(dt) {
    const L = LV; if (!L || L.done || L.fail) return; L.t += dt; if (L.t >= L.lim) { finishLevel(false); return; }
    L.chk -= dt; if (L.chk <= 0) { L.chk = .4; const left = woodIn(L.x0, L.y0, L.x1, L.y1); L.pct = 1 - left / L.total;
      if (L.kind === 'clear' || L.kind === 'maze') { if (L.pct >= L.need) finishLevel(true); }
      else if (L.kind === 'gold') { L.goldLeft = woodIn(L.x0, L.y0, L.x1, L.y1, GOLD); if (!L.goldLeft) finishLevel(true); }
      else if (L.kind === 'dig') { if (Math.hypot(P.x - L.flagX, P.y - L.flagY) < 12) finishLevel(true); }
      else if (L.kind === 'boss') { const b = L.boss, hp = coreCells(); if (hp < b.hp) b.hurtT = .4; b.hp = hp; if (hp <= b.max * .02) { for (let y = (b.y - b.R) | 0; y <= b.y + b.R; y++) for (let x = (b.x - b.R) | 0; x <= b.x + b.R; x++) { const i = y * GW + x; if (T[i] && !(T[i] & ROCK) && Math.hypot(x - b.x, y - b.y) < b.R) { T[i] = 0; H[i] = 255; } } finishLevel(true); } } }
    if (L.kind === 'boss') { const b = L.boss; b.hurtT -= dt; b.ang = Math.atan2(P.y - b.y, P.x - b.x);
      // it grows its bark back
      L.regT -= dt; if (L.regT <= 0) { L.regT = Math.max(1.6, 4 - L.n * .07); let k2 = 0; for (let a = 0; a < 6.283 && k2 < 120 + L.n * 6; a += .05) for (let d = b.core + 2; d < b.R; d += 2) { const x = (b.x + Math.cos(a) * d) | 0, y = (b.y + Math.sin(a) * d) | 0, i = y * GW + x; if (!T[i] && !B[i] && Math.hypot(x - P.x, y - P.y) > 10) { T[i] = Math.min(7, L.tier + 1); HP[i] = 255; k2++; break; } } }
      // and spits sap that puts your flame out
      L.sapT -= dt; if (L.sapT <= 0) { L.sapT = Math.max(1.1, 3 - L.n * .06); const a = b.ang + (rf() - .5) * .3, sp = 46 + L.n; L.sap.push({ x: b.x + Math.cos(a) * (b.R + 2), y: b.y + Math.sin(a) * (b.R + 2), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0 }); K.sfx(220, .15, 'sine', .06, -120); } }
    for (const s of L.sap) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; const i = (s.y | 0) * GW + (s.x | 0); if (T[i] & ROCK || s.t > 6) s.dead = 1; else if (H[i] > 140) { s.dead = 1; K.sfx(900, .05, 'square', .04); K.burst(...toS(s.x, s.y), ['#9cff5a', '#fff'], 8, 200, { square: true, size: 5, life: .4 }); }
      else if (Math.hypot(s.x - P.x, s.y - P.y) < 5) { s.dead = 1; L.hitT = 1.6; K.shake(5); K.sfx(140, .3, 'sawtooth', .07, -60); } }
    L.sap = L.sap.filter(s => !s.dead); if (L.hitT > 0) L.hitT -= dt;
  }
  function drawModeWorld(g) {
    if (MODE === 'level' && LV) { const L = LV;
      if (L.kind === 'dig') { const [fx, fy] = toS(L.flagX, L.flagY); g.fillStyle = '#ddd'; g.fillRect(fx - 2, fy - 40, 4, 44); g.fillStyle = (K.t * 3 | 0) & 1 ? '#5cf28a' : '#3ad06a'; g.fillRect(fx + 2, fy - 40, 26, 16); }
      if (L.kind === 'boss' && L.boss && !L.done) { const b0 = L.boss, [cx0, cy0] = toS(b0.x, b0.y), pr = .5 + .5 * Math.sin(K.t * (b0.hurtT > 0 ? 20 : 3));
        const gr = g.createRadialGradient(cx0, cy0, 0, cx0, cy0, b0.R * CS * 1.3); gr.addColorStop(0, 'rgba(255,90,40,' + (.35 + .25 * pr) + ')'); gr.addColorStop(.45, 'rgba(160,40,20,.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(cx0 - b0.R * CS * 1.3, cy0 - b0.R * CS * 1.3, b0.R * CS * 2.6, b0.R * CS * 2.6);
        g.strokeStyle = 'rgba(120,70,30,.8)'; g.lineWidth = CS * 2; g.beginPath(); g.arc(cx0, cy0, b0.R * CS, 0, 6.283); g.stroke(); g.strokeStyle = 'rgba(255,120,50,' + (.3 + .4 * pr) + ')'; g.lineWidth = CS; g.beginPath(); g.arc(cx0, cy0, b0.core * CS, 0, 6.283); g.stroke(); }
      if (L.kind === 'boss' && L.boss && !L.done) { const b = L.boss, [bx, by] = toS(b.x, b.y), s = CS * Math.max(6, b.core * .95), ex = Math.cos(b.ang) * s * .25, ey = Math.sin(b.ang) * s * .25, mad = b.hurtT > 0;
        for (const sg of [-1, 1]) { g.fillStyle = '#120a06'; g.fillRect(bx + sg * s * .55 - s * .28, by - s * .55, s * .56, s * .5); g.fillStyle = mad ? '#ff5a3a' : '#ffe27a'; g.fillRect(bx + sg * s * .55 - s * .16 + ex, by - s * .45 + ey, s * .32, s * .3); }
        g.fillStyle = '#120a06'; g.fillRect(bx - s * .55, by + s * .2, s * 1.1, s * (mad ? .5 : .22)); }
      for (const s of L.sap) { const [x, y] = toS(s.x, s.y); g.fillStyle = '#2a5a10'; g.fillRect(x - 10, y - 10, 20, 20); g.fillStyle = '#7ad04a'; g.fillRect(x - 7, y - 7, 14, 14); g.fillStyle = '#d8ffb0'; g.fillRect(x - 5, y - 5, 5, 5); } }
    if (MODE === 'race' && RC) raceDrawWorld(g);
  }
  function drawModeHud(g, v) {
    const hx = v.x0 + 62 / Math.min(innerWidth / 1280, innerHeight / 720);
    if (MODE === 'level' && LV) { const L = LV; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(hx, v.y0 + 10, 420, 70); txt(g, 'LEVEL ' + L.n + '  ' + (L.kind === 'boss' ? L.boss.name : ''), hx + 14, v.y0 + 28, 12, '#ffe27a'); txt(g, LVGOAL[L.kind], hx + 14, v.y0 + 48, 8, '#e8d2b0');
      const k = L.kind === 'gold' ? 1 - (L.goldLeft === undefined ? L.gold : L.goldLeft) / L.gold : L.kind === 'boss' ? 1 - L.boss.hp / L.boss.max : L.kind === 'dig' ? Math.max(0, Math.min(1, (P.x - L.x0) / (L.flagX - L.x0))) : Math.min(1, L.pct / L.need);
      g.fillStyle = '#000'; g.fillRect(hx + 14, v.y0 + 60, 300, 10); g.fillStyle = '#ff9a2e'; g.fillRect(hx + 14, v.y0 + 60, 300 * k, 10); txt(g, Math.round(k * 100) + '%', hx + 324, v.y0 + 65, 8, '#fff');
      const left = Math.max(0, L.lim - L.t), st = L.t / L.lim < .5 ? 3 : L.t / L.lim < .75 ? 2 : 1; txt(g, Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0'), 640, v.y0 + 26, 18, left < 15 ? ((K.t * 4 | 0) & 1 ? '#ff5a3a' : '#fff') : '#fff', 'center'); txt(g, '*'.repeat(st), 640, v.y0 + 50, 14, '#ffe27a', 'center');
      if (L.kind === 'boss' && !L.done) { const b = L.boss, w = 520; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(640 - w / 2 - 6, v.y0 + 94, w + 12, 30); g.fillStyle = '#3a0a0a'; g.fillRect(640 - w / 2, v.y0 + 100, w, 18); g.fillStyle = b.hurtT > 0 ? '#fff' : '#e0442a'; g.fillRect(640 - w / 2, v.y0 + 100, w * b.hp / b.max, 18); txt(g, b.name, 640, v.y0 + 109, 9, '#fff', 'center'); }
      if (L.hitT > 0) txt(g, 'SAPPED! YOUR FLAME IS OUT', 640, 240, 16, (K.t * 6 | 0) & 1 ? '#9cff5a' : '#fff', 'center');
      if (L.done || L.fail) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); box(g, 380, 190, 520, 320, '#1d130d', L.done ? '#ffe27a' : '#ff6a3a');
        txt(g, L.done ? 'LEVEL ' + L.n + ' CLEARED!' : 'OUT OF TIME', 640, 236, 20, L.done ? '#ffe27a' : '#ff8a5a', 'center');
        if (L.done) { txt(g, '*'.repeat(L.st) + '-'.repeat(3 - L.st), 640, 286, 26, '#ffe27a', 'center'); txt(g, '+' + fmt(L.prize) + ' cinders for your log' + (L.cores ? '  +' + L.cores + ' cores' : ''), 640, 330, 9, '#b6ff9a', 'center'); }
        else txt(g, 'Burned ' + Math.round(L.pct * 100) + '%. Try again!', 640, 300, 11, '#e8d2b0', 'center');
        for (const [lab, bx, by] of LVB()) { box(g, bx - 120, by - 24, 240, 48, lab === 'NEXT LEVEL' || lab === 'RETRY' ? '#ff9a2e' : '#2a1c12', '#000'); txt(g, lab, bx, by, 11, lab === 'NEXT LEVEL' || lab === 'RETRY' ? '#1d130d' : '#ffe27a', 'center'); } } }
    if (MODE === 'race' && RC) raceHud(g, v, hx);
    box(g, v.x1 - 140, v.y0 + 14, 124, 40, '#3a261a', '#000'); txt(g, 'LEAVE', v.x1 - 78, v.y0 + 34, 11, '#ffe27a', 'center');
  }
  const LVB = () => !LV ? [] : LV.done ? (LV.n < NLEV ? [['NEXT LEVEL', 640, 400], ['LEVELS', 640, 460]] : [['LEVELS', 640, 430]]) : [['RETRY', 640, 400], ['LEVELS', 640, 460]];
  function modeTap(x, y) { const v = K.view; if (x > v.x1 - 150 && y < v.y0 + 60) { leaveMode(); return true; }
    if (MODE === 'level' && LV && (LV.done || LV.fail)) { for (const [lab, bx, by] of LVB()) if (Math.abs(x - bx) < 120 && Math.abs(y - by) < 24) { const n = LV.n; if (lab === 'NEXT LEVEL') startLevel(n + 1); else if (lab === 'RETRY') startLevel(n); else { leaveMode(); lvlSel = true; menuOpen = true; } return true; } return true; }
    if (MODE === 'race' && RC && RC.over) { if (Math.abs(x - 640) < 120 && Math.abs(y - 420) < 24) leaveMode(); return true; }
    return false; }
  // the level select screen
  function drawLevelSel(g) { const v = K.view, sv = LSAVE(); g.fillStyle = 'rgba(8,4,2,.82)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); txt(g, 'LEVELS', 640, 70, 30, '#ff9a2e', 'center'); txt(g, 'A boss every 5 levels. Clear levels for cinders, beat bosses for cores.', 640, 108, 9, '#e8d2b0', 'center');
    for (let n = 1; n <= NLEV; n++) { const c = (n - 1) % 10, r = (n - 1) / 10 | 0, x = 640 + (c - 4.5) * 104, y = 190 + r * 150, open = n <= sv.top, boss = n % 5 === 0, st = sv.st[n] || 0;
      box(g, x - 44, y - 50, 88, 100, open ? (boss ? '#5a1a1a' : '#2a1c12') : '#141010', open ? (boss ? '#ff6a3a' : '#000') : '#000'); txt(g, String(n), x, y - 18, 18, open ? '#fff' : '#4a3a30', 'center');
      txt(g, boss ? 'BOSS' : lvKind(n).toUpperCase(), x, y + 10, 7, boss ? '#ffb84a' : '#caa27a', 'center'); txt(g, open ? '*'.repeat(st) + '-'.repeat(3 - st) : 'LOCKED', x, y + 32, open ? 12 : 7, st ? '#ffe27a' : '#6a5040', 'center'); }
    box(g, 520, 640, 240, 48, '#3a261a', '#000'); txt(g, 'BACK', 640, 664, 12, '#ffe27a', 'center'); }
  function levelSelTap(x, y) { const sv = LSAVE(); if (Math.abs(x - 640) < 120 && Math.abs(y - 664) < 24) { lvlSel = false; return; }
    for (let n = 1; n <= NLEV; n++) { const c = (n - 1) % 10, r = (n - 1) / 10 | 0, bx = 640 + (c - 4.5) * 104, by = 190 + r * 150; if (Math.abs(x - bx) < 44 && Math.abs(y - by) < 50) { if (n <= sv.top) { K.audio(); startLevel(n); } else K.sfx(150, .12, 'sawtooth', .06); return; } } }

  /* ---------- RACE: two tunnels, one each. The first to burn 99% of theirs and reach the far end wins ---------- */
  const RLEN = 640, RH = 40, RGAP = 30, RTOP = CY - RGAP / 2 - RH, RBOT = CY + RGAP / 2, RX0 = CX - RLEN / 2;
  const rY = seat => seat ? RBOT : RTOP;
  function startRace(cfg, roster) {
    enterMode('race'); const seed = cfg && cfg.seed || 77, r = mulberry(seed); S = modeState(Array(UP.length).fill(14)); S.up[0] = 18; calc(); clearWorld();
    const me = Math.max(0, roster.findIndex(p => p.id === (MP.online() ? MP.id : 0))), other = roster.find((p, i) => i !== me) || { name: 'Bot', bot: true, col: '#3ec5ff' };
    for (const sd of [0, 1]) { const y0 = rY(sd); carve(RX0, y0, RX0 + RLEN, y0 + RH, (x, y) => { const n2 = noise(x * 3 % GW, (y - y0 + 300) * 3 % GH); return n2 > .8 ? 2 | KNOT : n2 > .62 ? 2 : 1; }); carve(RX0, y0, RX0 + 14, y0 + RH, () => 0); }
    for (let k = 0; k < 16; k++) { const px = RX0 + 60 + r() * (RLEN - 90), py = r() * RH; for (const sd of [0, 1]) { const yy = rY(sd) + py; carve(px - 3, yy - 3, px + 3, yy + 3, (x, y) => { const t = T[y * GW + x]; return Math.hypot(x - px, y - yy) < 2.4 && t && !(t & ROCK) ? t | CHEST : -1; }); } }
    RC = { me, seat: me, other, t: -3, pct: 0, opct: 0, total: woodIn(RX0, rY(me), RX0 + RLEN, rY(me) + RH), ototal: woodIn(RX0, rY(1 - me), RX0 + RLEN, rY(1 - me) + RH), sendT: 0, maskT: 0, chk: 0, ghost: { x: RX0 + 7, y: rY(1 - me) + RH / 2, aim: 0, fire: 0 }, over: null, bot: !!other.bot || !MP.online(), front: 0 };
    P.x = RX0 + 7; P.y = rY(me) + RH / 2; P.vx = P.vy = 0; cam.x = P.x; cam.y = P.y; lastStage = ST.stage; rushSt = ST.stage;
    zoneMsg = 'TUNNEL RACE'; zoneSub = 'Burn 99% of YOUR tunnel, then reach the far end'; zoneT = 3.5; K.chime(392, [0, 7, 12]);
  }
  function packTunnel(sd) { const y0 = rY(sd), W2 = RLEN >> 2, H2 = RH >> 2, bits = new Uint8Array((W2 * H2 + 7) >> 3); for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const t = T[(y0 + j * 4 + 2) * GW + RX0 + i * 4 + 2]; if (!t) { const k = j * W2 + i; bits[k >> 3] |= 1 << (k & 7); } } let s = ''; for (const b of bits) s += String.fromCharCode(b); return btoa(s); }
  function applyTunnel(sd, m) { let s; try { s = atob(m); } catch (e) { return; } const y0 = rY(sd), W2 = RLEN >> 2, H2 = RH >> 2; for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const k = j * W2 + i; if (s.charCodeAt(k >> 3) >> (k & 7) & 1) for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) { const q = (y0 + j * 4 + dy) * GW + RX0 + i * 4 + dx; if (T[q] && !(T[q] & ROCK)) { T[q] = 0; B[q] = 0; } } } }
  function raceWin(who) { if (RC.over) return; RC.over = who; if (who === 'me') { K.chime(523, [0, 4, 7, 12, 16, 19, 24]); K.flash('#fff', .5); MAIN.c += 2000 + MAIN.life * .01; } else K.sfx(160, .5, 'sawtooth', .07, -60); if (MP.online()) MP.send({ t: 'rw', who: who === 'me' ? MP.id : -1 }); }
  function raceStep(dt) { const R = RC; if (!R || R.over) return; R.t += dt; if (R.t < 0) { P.fire = false; P.vx = P.vy = 0; return; }
    R.chk -= dt; if (R.chk <= 0) { R.chk = .4; R.pct = 1 - woodIn(RX0, rY(R.seat), RX0 + RLEN, rY(R.seat) + RH) / R.total; if (R.bot) R.opct = 1 - woodIn(RX0, rY(1 - R.seat), RX0 + RLEN, rY(1 - R.seat) + RH) / R.ototal; if (R.pct >= .99 && P.x > RX0 + RLEN - 16) raceWin('me'); }
    if (R.bot) { // the bot sweeps its tunnel from left to right, a little ragged, and slows at the end
      const sp = RLEN / 120 * (R.front > RLEN * .9 ? .6 : 1); R.front = Math.min(RLEN + 4, R.front + sp * dt); const y0 = rY(1 - R.seat), g2 = R.ghost; g2.x = RX0 + Math.max(7, R.front - 12); g2.y = y0 + RH / 2 + Math.sin(R.t * 1.3) * RH * .3; g2.aim = Math.sin(R.t * 2) * .7; g2.fire = 1;
      for (let y = y0; y < y0 + RH; y++) { const fx = RX0 + R.front - 6 + Math.sin(y * .4 + R.t) * 6; for (let x = Math.max(RX0, fx - 10) | 0; x < fx; x++) { const i = y * GW + x; if (T[i] && !(T[i] & ROCK)) { T[i] = 0; H[i] = 230; } } }
      if (R.front >= RLEN && R.opct > .99) raceWin('them'); }
    else { R.sendT -= dt; if (R.sendT <= 0) { R.sendT = .15; MP.send({ t: 'rp', x: Math.round(P.x), y: Math.round(P.y), a: Math.round(P.aim * 100) / 100, f: P.fire ? 1 : 0, p: Math.round(R.pct * 1000) }); }
      R.maskT -= dt; if (R.maskT <= 0) { R.maskT = 1; MP.send({ t: 'rm', m: packTunnel(R.seat) }); } } }
  function raceMsg(m) { const R = RC; if (!R || MODE !== 'race') return; if (m.t === 'rp') { R.ghost.x = +m.x || R.ghost.x; R.ghost.y = +m.y || R.ghost.y; R.ghost.aim = +m.a || 0; R.ghost.fire = m.f; R.opct = (+m.p || 0) / 1000; }
    else if (m.t === 'rm' && typeof m.m === 'string' && m.m.length < 4000) applyTunnel(1 - R.seat, m.m); else if (m.t === 'rw' && !R.over) raceWin(m.who === MP.id ? 'me' : 'them'); }
  function raceDrawWorld(g) { const R = RC, gh = R.ghost, [x, y] = toS(gh.x, gh.y), c = R.other.col || '#3ec5ff';
    g.fillStyle = '#120a06'; g.fillRect(x - 3 * CS, y - 7 * CS, 6 * CS, 11 * CS); g.fillStyle = c; g.fillRect(x - 2 * CS, y - 1 * CS, 4 * CS, 3 * CS); g.fillStyle = '#e9e2d0'; g.fillRect(x - 2 * CS, y - 4 * CS, 4 * CS, 3 * CS); g.fillStyle = c; g.fillRect(x - 2 * CS, y - 6 * CS, 4 * CS, 2 * CS);
    if (gh.fire) { const fc = FCOL(); for (let k = 0; k < 10; k++) { const d = 3 + k * 2.4, s2 = (1 + k * .5) * CS, jx = Math.sin(K.t * 20 + k) * k * .6; g.fillStyle = hex(k < 3 ? fc[2] : k < 7 ? fc[1] : fc[0]); g.globalAlpha = 1 - k / 12; g.fillRect(x + Math.cos(gh.aim) * d * CS - s2 / 2, y + (Math.sin(gh.aim) * d + jx) * CS - s2 / 2 - CS, s2, s2); } g.globalAlpha = 1; }
    txt(g, R.other.name, x, y - 9 * CS, 9, c, 'center');
    const [fx, fy] = toS(RX0 + RLEN - 4, rY(R.seat) + 2); g.fillStyle = '#ddd'; g.fillRect(fx, fy, 4, RH * CS - 8); g.fillStyle = R.pct >= .99 ? '#5cf28a' : '#ff9a2e'; g.fillRect(fx + 4, fy, 24, 14); }
  function raceHud(g, v, hx) { const R = RC; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(hx, v.y0 + 10, 460, 74);
    for (const [lab, p, col, yy] of [['YOU', R.pct, '#ff9a2e', 30], [R.other.name.slice(0, 10), R.opct, R.other.col || '#3ec5ff', 58]]) { txt(g, lab, hx + 14, v.y0 + yy, 9, col); g.fillStyle = '#000'; g.fillRect(hx + 120, v.y0 + yy - 6, 260, 12); g.fillStyle = col; g.fillRect(hx + 120, v.y0 + yy - 6, 260 * Math.min(1, p / .99), 12); txt(g, Math.min(100, Math.floor(p * 100)) + '%', hx + 392, v.y0 + yy, 9, '#fff'); }
    if (R.t < 0) txt(g, String(Math.ceil(-R.t)), 640, 300, 60, '#ffe27a', 'center'); else if (R.pct >= .99 && !R.over) txt(g, '99%! GET TO THE FAR END!', 640, 140, 14, (K.t * 4 | 0) & 1 ? '#5cf28a' : '#fff', 'center');
    if (R.over) { g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); box(g, 400, 220, 480, 260, '#1d130d', R.over === 'me' ? '#ffe27a' : '#ff6a3a'); txt(g, R.over === 'me' ? 'YOU WIN!' : R.other.name + ' WINS', 640, 290, 24, R.over === 'me' ? '#ffe27a' : '#ff8a5a', 'center'); if (R.over === 'me') txt(g, 'Bonus cinders added to your log', 640, 340, 9, '#b6ff9a', 'center'); box(g, 520, 396, 240, 48, '#ff9a2e', '#000'); txt(g, 'BACK TO MENU', 640, 420, 11, '#1d130d', 'center'); } }
  Object.assign(MP.opts, { max: 2, min: 2, bots: 0, solo: 'Race a bot', soloSeats: 2, sub: 'Two players: share the room code with a friend.', config: () => ({ seed: 1 + (Math.random() * 1e6 | 0) }),
    onStart: (cfg, ros) => startRace(cfg, ros), onMsg: m => raceMsg(m), onLeave: () => { if (MODE === 'race' && RC && !RC.over && !RC.bot) raceWin('me'); }, onClose: () => { menuOpen = true; } });

  /* ---------- the kit's hooks ---------- */
  function begin() {
    loadS();
    if (S.gw !== GW) { S.mask = ''; S.x = CX; S.y = CY; S.gw = GW; }
    if (worldKey !== S.seed) { gen(S.seed, S.mask); worldKey = S.seed; P.x = S.x; P.y = S.y; if (blocked(P.x, P.y)) { P.x = CX; P.y = CY; } cam.x = P.x; cam.y = P.y; }
    P.vx = P.vy = 0; fn = 0; sparks = []; debris = []; bursts.length = 0; bank = 0; rate = 0; calc(); lastStage = ST.stage; K.score = S.burned;
  }
  GAME.reset = () => { if (MODE !== 'main') { MODE = 'main'; LV = RC = null; worldKey = -1; S = null; } begin(); if (/[?&]room=/.test(location.search) && !raceAsked) { raceAsked = true; menuOpen = false; MP.show(); } shop = false; IN.down = false; IN.keys = {}; TC.mid = TC.aid = -1; IN.sx = IN.sy = 0; tip = 0; if (K.bot) { H.fill(0); B.fill(0); } };
  GAME.bot = () => { P.aim = -1.2 + Math.sin(K.t * .7) * 1.5; P.fire = Math.sin(K.t * .9) > -.6; };
  GAME.update = dt => {
    if (!S) return;
    if (!K.bot) { P.fire = !shop && !menuOpen && !slotsOpen && (IN.down || IN.tfire || !!S.auto || !!IN.keys.Space); if (!TC.on) { const [sx, sy] = toS(P.x, P.y - 1); P.aim = Math.atan2(IN.my - sy, IN.mx - sx); } else if (TC.aid >= 0 && Math.hypot(TC.ax, TC.ay) > .15) P.aim = Math.atan2(TC.ay, TC.ax); tip += dt; }
    if (MODE === 'level' && LV && (LV.hitT > 0 || LV.done || LV.fail)) P.fire = false; if (MODE === 'race' && RC && (RC.t < 0 || RC.over)) P.fire = false; if (menuOpen) P.fire = false;
    step(Math.min(dt, 1 / 30)); sound(dt); if (MODE === 'level') levelStep(Math.min(dt, 1 / 30)); else if (MODE === 'race') raceStep(Math.min(dt, 1 / 30));
    formT -= dt; noteT -= dt; rebArm -= dt; kick = Math.max(0, kick - dt * 6); frenzyT = Math.max(0, frenzyT - dt); if (ST.stage !== rushSt) { rushSt = ST.stage; gunT = 0; } else if (MODE === 'main' && !menuOpen && !shop && !slotsOpen && ST.stage >= 3 && ST.stage < 14) { gunT += dt; if (gunT > 150) cinderRush(); } if (reel) { reel.t += dt; const step2 = reel.t < .9 ? (reel.t * 14) | 0 : -1; if (step2 >= 0 && step2 !== reel.shown) { reel.shown = step2; K.sfx(900 + (step2 % 4) * 80, .03, 'square', .03); } if (reel.t >= .9 && !reel.done) { reel.done = 1; prize(reel.k, reel.x, reel.y); } if (reel.t > 2.6) reel = null; } hlT = Math.max(0, hlT - dt); gunFlash = Math.max(0, gunFlash - dt * 2.5); shineT = Math.max(0, shineT - dt * 1.6); comboT -= dt; pvMsgT -= dt; pvT = Math.max(0, pvT - dt * 2); for (let i = 0; i < 14; i++) rowF[i] = Math.max(0, rowF[i] - dt * 3);
    dispC += (S.c - dispC) * Math.min(1, dt * 10); if (Math.abs(S.c - dispC) < 1) dispC = S.c;
  };
  let menuOpen = !/[?&]demo/.test(location.search), howOpen = false;
  const goLog = nm => { if (NIGHT !== nm) { saveNow(); NIGHT = nm; S = null; worldKey = -1; begin(); lastStage = ST.stage; note = nm ? 'NIGHTMARE LOG: WOOD IS 4X TOUGHER' : 'BACK TO YOUR LOG'; noteT = 4; } menuOpen = false; howOpen = false; K.audio(); };
  const MB = () => [['PLAY', 640, 380, () => { goLog(0); K.chime(392, [0, 7, 12]); }], ['NIGHTMARE', 640, 432, () => { goLog(1); K.chime(196, [0, 3, 6, -6]); K.flash('#8a3dff', .4); }], ['LEVELS', 640, 484, () => { lvlSel = true; howOpen = false; K.audio(); }], ['RACE A FRIEND', 640, 536, () => { howOpen = false; K.audio(); menuOpen = false; MP.show(); }], ['HOW TO PLAY', 640, 588, () => { howOpen = !howOpen; }], ['SOUND: ' + (K.save.mute ? 'OFF' : 'ON'), 640, 640, () => { K.save.mute = !K.save.mute; K.persist(); }], [K.t - resetAt < 3 ? 'TAP AGAIN TO WIPE IT ALL' : 'RESET PROGRESS', 640, 692, () => { if (K.t - resetAt < 3) wipeAll(); else resetAt = K.t; }]];
  let resetAt = -9;
  function wipeAll() { resetAt = -9; const keepSeed = 7 + (Math.random() * 1e6 | 0); K.save[SKEY()] = Object.assign(fresh(), { seed: keepSeed, gw: GW }); S = null; worldKey = -1; begin(); P.x = CX; P.y = CY; cam.x = CX; cam.y = CY; lastStage = ST.stage; note = 'PROGRESS RESET - A FRESH LOG'; noteT = 4; K.flash('#fff', .5); K.chime(262, [0, -5, -12]); saveNow(); }
  function drawMenu(g) {
    const v = K.view; g.fillStyle = 'rgba(8,4,2,.55)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const gr = g.createRadialGradient(640, 200, 20, 640, 200, 520); gr.addColorStop(0, 'rgba(255,120,30,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const fl = Math.sin(K.t * 7) * .5 + Math.sin(K.t * 13) * .3;
    g.save(); g.shadowColor = '#ff6a00'; g.shadowBlur = 30 + fl * 10; txt(g, 'BURN', 640, 150, 92, '#fff3b0', 'center'); txt(g, 'HOLLOW', 640, 250, 66, '#ff9a2e', 'center'); g.restore();
    txt(g, 'One tiny guy. One giant log. Burn all of it.', 640, 312, 11, '#e8d2b0', 'center');
    const st = [['CINDERS', fmt(S.c)], ['CORES', S.cores], ['REBIRTHS', S.rb], ['BURNED', fmt(S.burned)], ['GUN', GUNS[ST.stage]]]; st.forEach(([a, b], i) => { const x = 640 + (i - 2) * 236; txt(g, a, x, 350, 8, '#caa27a', 'center'); txt(g, String(b), x, 372, b.length > 10 ? 9 : 13, '#ffe27a', 'center'); });
    for (const [label, x, y] of MB()) { const hot = Math.abs(IN.mx - x) < 160 && Math.abs(IN.my - y) < 23;
      // nightmare glows purple
      if (label === 'NIGHTMARE') { const p = .6 + .4 * Math.sin(K.t * 3.2); g.save(); g.shadowColor = '#b04dff'; g.shadowBlur = 16 + 18 * p; box(g, x - 160, y - 23, 320, 46, hot ? '#9a4dff' : '#6a1fd1', '#000'); g.restore(); txt(g, 'NIGHTMARE', x, y - 4, 16, '#f3e6ff', 'center'); txt(g, '4X TOUGHER WOOD - OWN LOG', x, y + 13, 6, '#d6b3ff', 'center'); continue; }
      box(g, x - 160, y - 23, 320, 46, label === 'PLAY' ? (hot ? '#ffb84a' : '#ff9a2e') : label[0] === 'T' && label[1] === 'A' ? '#9a2a1a' : hot ? '#4a3020' : '#2a1c12', '#000'); txt(g, label, x, y, label === 'PLAY' ? 20 : 13, label === 'PLAY' ? '#1d130d' : '#ffe27a', 'center'); }
    if (howOpen) { box(g, 180, 380, 920, 300, '#1d130d', '#ff9a2e'); GAME.how.concat(['C opens the core perks, N the nozzles. Lucky chests hide in the wood - burn them for prizes.']).forEach((l, i) => wrap(l, 80).forEach((ln, j, arr) => txt(g, ln, 200, 404 + i * 44 + j * 16, 8, '#e8d2b0'))); txt(g, 'TAP TO CLOSE', 640, 664, 9, '#caa27a', 'center'); }
  }
  function menuTap(x, y) { if (howOpen) { howOpen = false; return; } for (const [, bx, by, fn] of MB()) if (Math.abs(x - bx) < 160 && Math.abs(y - by) < 23) { K.sfx(600, .05, 'square', .05); fn(); return; } }
  GAME.draw = g => { if (!S) return; render(g); drawModeWorld(g); drawGuy(g); drawDrone(g); if (menuOpen && K.state === 'play') { if (lvlSel) drawLevelSel(g); else drawMenu(g); return; } if (!NOHUD && (K.state === 'play' || K.state === 'paused')) { drawHud(g); if (shop) drawShop(g); if (slotsOpen) { settleSpin(); drawSlots(g); } } };
  const tapUI = (x, y) => { if (menuOpen) { if (lvlSel) levelSelTap(x, y); else menuTap(x, y); return true; } if (MODE !== 'main') return modeTap(x, y); if (slotsOpen) { slotTap(x, y); return true; } if (shop) { shopTap(x, y); return true; } { const sb = SLB(); if (x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y <= sb.y + sb.h) { slotsOpen = true; K.sfx(500, .05, 'square', .05); return true; } } const b = BTN(); if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h + 30) { shop = true; rebArm = 0; K.sfx(500, .05, 'square', .05); return true; } return false; };
  GAME.down = (x, y, e) => { if (e && e.pointerType === 'touch') return; TC.on = false; IN.mx = x; IN.my = y; if (!tapUI(x, y)) IN.down = true; };
  GAME.move = (x, y, e) => { if (e && e.pointerType === 'touch') return; IN.mx = x; IN.my = y; };
  GAME.up = (x, y, e) => { if (e && e.pointerType === 'touch') return; IN.down = false; };
  GAME.key = (code, d) => {
    IN.keys[code] = d; if (!d) return; if (menuOpen) { if (code === 'Enter' || code === 'Space') menuTap(640, 430); return; }
    if (MODE !== 'main') { if (code === 'Escape') leaveMode(); return; }
    if (code === 'KeyE' || code === 'KeyU' || code === 'Tab') { shop = !shop; rebArm = 0; }
    else if (code === 'KeyF') { S.auto = S.auto ? 0 : 1; }
    else if (shop && tab === 0 && /^Digit[0-9]$/.test(code)) buy((+code.slice(5) + 9) % 10);
    else if (shop && code === 'KeyM') mult = mult === 1 ? 10 : mult === 10 ? 0 : 1;
    else if (shop && code === 'KeyQ') tab = tab === 0 ? 2 : tab === 2 ? 3 : tab === 3 ? 1 : 0;
    else if (code === 'KeyC') { shop = true; tab = 3; }
    else if (code === 'KeyN') { shop = true; tab = 2; }
  };
  GAME.esc = () => { if (menuOpen && lvlSel) { lvlSel = false; return true; } if (MODE !== 'main') { leaveMode(); return true; } if (slotsOpen) { slotsOpen = false; return true; } if (shop) { shop = false; return true; } return false; };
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
  // there is no start screen: the log is waiting as soon as the page opens, and Menu from pause just carries on
  { const st2 = document.createElement('style'); st2.textContent = '#sTitle{display:none!important}'; document.head.appendChild(st2); setTimeout(() => { const b = document.getElementById('bPlay'), q = document.getElementById('bQuit'); if (q) q.onclick = () => { b.click(); menuOpen = true; }; if (b && !/[?&]demo/.test(location.search)) b.click(); }, 0); }
  GAME.test = { get NIGHT() { return NIGHT; }, set menuOpen(v) { menuOpen = v; }, wt: () => F[9], GUNS, levelStep, raceStep, startLevel, startRace, leaveMode, get MODE() { return MODE; }, get LV() { return LV; }, get RC() { return RC; }, set lvlSel(v) { lvlSel = v; }, spin, set slots(v) { slotsOpen = v; }, cinderRush, get gunT() { return gunT; }, set menu(v) { menuOpen = v; }, get menu() { return menuOpen; }, buyPerk, PERKS, set tabn(v) { tab = v; }, chestOpen, get frenzy() { return frenzyT; }, MATS, bandOf, GLEN, UP, SKINS, skinOpen, set tab(v) { tab = v; }, set page(v) { page = v; }, drawSkinned, get S() { return S; }, P, ST, IN, T, H, B, HP, cam, calc, buy, rebirth, rebGain, rebReq, step, cost, saveNow, tierAt, GW, GH, drawGun, get shop() { return shop; }, set shop(v) { shop = v; }, get fn() { return fn; }, get burning() { return burning; }, get sparks() { return sparks.length; }, get win() { return [wx0, wy0, wx1, wy1]; }, set stage(v) { ST.stage = v; }, set nohud(v) { NOHUD = v; }, regen() { worldKey = -1; begin(); } };
})();
