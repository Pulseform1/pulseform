/* Pulse Chests: chests pop out of the ground anywhere on a little island. Click one before it burrows away, watch it
   burst open and see what you got: an Old Boot (1 in 2) most of the time, a Comet Core (1 in 100,000) almost never.
   Prizes sell for coins, coins buy faster chests, more at once and luckier ones.
   And then there is the Pulse Token. Only two will ever exist in the whole world. Those are rolled on the Pulsebox server
   (pulse-token.js), at most once every 45 s per account, whatever you have bought, so the shop never buys token odds.
   Chests appear in random places at random times and need a real click, so a recorded mouse macro finds nothing.
   Parts: prizes and chests, the island (drawn once), the token art, chests, effects, HUD, shop and collection, server. */
const GAME = {
  id: 'pulse-chests', title: 'Pulse Chests', tagline: 'Chests pop up anywhere. Only two Pulse Tokens will ever exist.',
  font: 'Lilita One', accent: '#c6ff3d', accent2: '#29e0ff', bg: '#0b3550', noSkins: true, noHud: true, scoreLabel: 'Chests opened', maxDpr: 1.5,
  how: [
    'Chests pop out of the ground anywhere on the island. Click or tap one before it burrows away.',
    'Every prize sells for coins. Spend them in the SHOP: chests sooner, two or three at once, luckier chests.',
    'Fill your COLLECTION, from the 1 in 2 Old Boot to the 1 in 100,000 Comet Core.',
    'Signed in, a chest can roll for a PULSE TOKEN. Only two exist in the world, ever. The first two finders keep them forever.',
  ],
  skins: [{ name: 'Default', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;
  const ease = t => 1 - Math.pow(1 - cl(t, 0, 1), 3);
  const back = t => { t = cl(t, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const FONT = "'Lilita One', 'Arial Black', system-ui, sans-serif";
  const EMOJI = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  const LIME = '#c6ff3d', CYAN = '#29e0ff';

  /* ---------- prizes ---------- */
  const TIERS = {
    common: { n: 'Common', c: '#c9d0db', r: 0 }, uncommon: { n: 'Uncommon', c: '#5be37a', r: 1 }, rare: { n: 'Rare', c: '#3fa9ff', r: 2 },
    epic: { n: 'Epic', c: '#b46bff', r: 3 }, legendary: { n: 'Legendary', c: '#ffb02e', r: 4 }, mythic: { n: 'Mythic', c: '#ff5fd2', r: 5 },
  };
  // odds are "1 in N" for each chest roll. The Coin Pile is whatever is left over (about 1 in 21).
  const ITEMS = [
    { id: 'boot', name: 'Old Boot', e: '🥾', odds: 2, v: 1, t: 'common', say: 'Smells like adventure.' },
    { id: 'pebble', name: 'Shiny Pebble', e: '🪨', odds: 5, v: 2, t: 'common', say: 'Very shiny. Still a pebble.' },
    { id: 'sock', name: 'Soggy Sock', e: '🧦', odds: 10, v: 3, t: 'common', say: 'Where is the other one?' },
    { id: 'key', name: 'Rusty Key', e: '🗝️', odds: 16, v: 5, t: 'uncommon', say: 'Opens something, somewhere.' },
    { id: 'pile', name: 'Coin Pile', e: '🪙', odds: 0, v: 10, t: 'uncommon', say: 'Somebody saved these.' },
    { id: 'duck', name: 'Rubber Duck', e: '🦆', odds: 25, v: 8, t: 'uncommon', say: 'Squeak.' },
    { id: 'orb', name: 'Fortune Orb', e: '🔮', odds: 40, v: 15, t: 'uncommon', say: 'It says: open more chests.' },
    { id: 'ring', name: 'Silver Ring', e: '💍', odds: 75, v: 30, t: 'rare', say: 'Someone is missing this.' },
    { id: 'clover', name: 'Four-Leaf Clover', e: '🍀', odds: 150, v: 60, t: 'rare', say: 'Luck, pressed flat.' },
    { id: 'cup', name: 'Golden Cup', e: '🏆', odds: 400, v: 150, t: 'epic', say: 'For winning at chests.' },
    { id: 'gem', name: 'Giant Diamond', e: '💎', odds: 1000, v: 400, t: 'epic', say: 'Heavier than it looks.' },
    { id: 'dragon', name: 'Dragon Charm', e: '🐉', odds: 2500, v: 1000, t: 'legendary', say: 'Warm to the touch.' },
    { id: 'crown', name: 'Lost Crown', e: '👑', odds: 7500, v: 3000, t: 'legendary', say: 'The island had a king once.' },
    { id: 'star', name: 'Star Shard', e: '🌟', odds: 25000, v: 10000, t: 'mythic', say: 'It fell from the sky. Into a chest.' },
    { id: 'comet', name: 'Comet Core', e: '☄️', odds: 100000, v: 40000, t: 'mythic', say: 'Still humming from space.' },
  ];
  {
    let p = 0; for (const it of ITEMS) if (it.odds) p += 1 / it.odds;
    const pile = ITEMS.find(i => i.id === 'pile'); pile.p = 1 - p; pile.odds = Math.round(1 / pile.p);
    for (const it of ITEMS) { if (it.id !== 'pile') it.p = 1 / it.odds; it.rank = TIERS[it.t].r * 100 + Math.log10(it.odds); }
  }
  const BYODDS = ITEMS.slice().sort((a, b) => a.odds - b.odds);
  // one roll: walk from the rarest prize down
  const RAREFIRST = ITEMS.slice().sort((a, b) => b.odds - a.odds);
  function rollItem() {
    let r = Math.random();
    for (const it of RAREFIRST) { if (r < it.p) return it; r -= it.p; }
    return ITEMS[0];
  }
  // a chest rolls `rolls` times and keeps the rarest
  function chestPrize(ch) { let best = null; for (let i = 0; i < ch.rolls; i++) { const it = rollItem(); if (!best || it.rank > best.rank) best = it; } return best; }

  const CHESTS = [
    { id: 'wood', name: 'Wooden Chest', w: 80, rolls: 1, body: ['#b4733a', '#6e4019'], band: ['#e0b766', '#8d6a2c'], lock: '#f4d27a', beam: '#ffd98a' },
    { id: 'iron', name: 'Iron Chest', w: 15, rolls: 2, body: ['#9aa5b5', '#4f5a68'], band: ['#eef2f8', '#9aa4b3'], lock: '#ffffff', beam: '#d8e6ff' },
    { id: 'gold', name: 'Gold Chest', w: 4, rolls: 4, body: ['#ffd23f', '#b8860b'], band: ['#fff6c4', '#d4a017'], lock: '#fffbe0', beam: '#ffe066' },
    { id: 'crystal', name: 'Crystal Chest', w: .9, rolls: 10, body: ['#9ef1ff', '#2a8fbf'], band: ['#ffffff', '#bdf6ff'], lock: '#ffffff', beam: '#8ff0ff' },
    { id: 'prism', name: 'Prism Chest', w: .1, rolls: 30, body: ['#2a2f48', '#0b0d16'], band: [LIME, CYAN], lock: LIME, beam: '#e6ffa0' },
  ];
  const UPS = [
    { id: 'speed', name: 'Quick Shovels', icon: '⛏️', what: 'Chests pop up sooner.', cost: [40, 120, 350, 900, 2200, 5000] },
    { id: 'twin', name: 'More Chests', icon: '📦', what: 'Two chests can be out at once, then three.', cost: [250, 4000] },
    { id: 'luck', name: 'Lucky Lantern', icon: '🏮', what: 'Iron, Gold, Crystal and Prism chests turn up a bit more often.', cost: [200, 1200, 6000] },
    { id: 'linger', name: 'Sticky Lids', icon: '⏳', what: 'Chests wait longer before burrowing away.', cost: [60, 500] },
    { id: 'haggle', name: 'Haggler', icon: '🤝', what: 'Every prize sells for 15% more.', cost: [100, 700, 4000] },
  ];

  /* ---------- save ---------- */
  let S = null;
  function loadSave() {
    const sv = K.save;
    S = sv.pc = Object.assign({ inv: {}, first: {}, up: {}, opened: 0, earned: 0, next: 0, token: 0, log: [] }, sv.pc || {});
    for (const u of UPS) S.up[u.id] = S.up[u.id] || 0;
  }
  const lvl = id => (K.bot ? (id === 'twin' ? 1 : id === 'speed' ? 3 : id === 'luck' ? 3 : 0) : S.up[id] || 0);
  const maxOut = () => 1 + lvl('twin');
  const lifeOf = () => 9 + 3 * lvl('linger');
  function pickChest() {
    const m = 1 + .25 * lvl('luck');
    const ws = CHESTS.map((c, i) => i ? c.w * m : c.w), tot = ws.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot; for (let i = 0; i < CHESTS.length; i++) { if (r < ws[i]) return CHESTS[i]; r -= ws[i]; }
    return CHESTS[0];
  }
  const sellOf = it => Math.round(it.v * (1 + .15 * lvl('haggle')));

  /* ---------- the island (drawn once) ---------- */
  const ICX = 640, ICY = 404, IRX = 585, IRY = 272;
  const HARM = [[2, .055, .4], [3, .05, 1.3], [5, .035, 4.1], [7, .022, 2.2], [11, .012, .9]];
  const rIsl = a => { let k = 1; for (const [n, amp, ph] of HARM) k += amp * Math.sin(n * a + ph); return k; };
  const islD = (x, y) => { const dx = (x - ICX) / IRX, dy = (y - ICY) / IRY; return Math.hypot(dx, dy) / rIsl(Math.atan2(dy, dx)); };
  function islPath(c, k = 1, n = 160) {
    c.beginPath();
    for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = rIsl(a) * k; const x = ICX + Math.cos(a) * IRX * r, y = ICY + Math.sin(a) * IRY * r; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.closePath();
  }
  // value noise
  function mkNoise(seed) {
    const P = new Float32Array(256 * 256); let s = seed;
    for (let i = 0; i < P.length; i++) { s = (s * 16807) % 2147483647; P[i] = s / 2147483647; }
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const at = (a, b) => P[((b & 255) << 8) | (a & 255)];
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
    };
  }
  let landAt = 0, LAND = null, BS = 1.5, SHRINE = { x: 640, y: 214 }, TREES = [], POND = { x: 958, y: 486, rx: 66, ry: 34 }, WALK = [], GLOW = null, SHADOW = null, ICONS = {}, SPR = {};
  function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function buildLand() {
    const R = rng(90210);
    // the shrine sits as high on the island as fits
    for (let y = 150; y < 320; y += 2) if (islD(560, y - 60) < .74 && islD(720, y - 60) < .74 && islD(640, y - 78) < .74) { SHRINE.y = y; break; }
    // trees near the shore, not on the shrine or the pond
    for (let tries = 0; TREES.length < 17 && tries < 4000; tries++) {
      const x = 90 + R() * 1100, y = 120 + R() * 560, d = islD(x, y);
      if (d < .6 || d > .86) continue;
      if (Math.abs(x - SHRINE.x) < 200 && y > SHRINE.y - 230 && y < SHRINE.y + 110) continue;
      if (Math.hypot((x - POND.x) / (POND.rx + 50), (y - POND.y) / (POND.ry + 40)) < 1) continue;
      if (TREES.some(t => Math.hypot(t.x - x, t.y - y) < 80)) continue;
      if (y > 640 && Math.abs(x - 640) < 260) continue;
      TREES.push({ x, y, r: 26 + R() * 14, hue: R() });
    }
    TREES.sort((a, b) => a.y - b.y);
    paintLand();
    // where a chest may appear
    WALK = [];
    for (let y = 120; y < 662; y += 18) for (let x = 40; x < 1240; x += 18) {
      if (islD(x, y) > .83) continue;
      if (Math.abs(x - SHRINE.x) < 175 && y > SHRINE.y - 150 && y < SHRINE.y + 70) continue;
      if (TREES.some(t => Math.hypot(t.x - x, t.y - 10 - y) < t.r + 26)) continue;
      if (Math.hypot((x - POND.x) / (POND.rx + 36), (y - POND.y) / (POND.ry + 36)) < 1) continue;
      if (x < 330 && y < 150) continue;
      WALK.push([x, y]);
    }
    // sprites: the token's glow, soft cloud shadows, prize icons, chests
    GLOW = document.createElement('canvas'); GLOW.width = GLOW.height = 128;
    { const gc = GLOW.getContext('2d'), gr = gc.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(220,255,140,.95)'); gr.addColorStop(.35, 'rgba(198,255,61,.45)'); gr.addColorStop(.7, 'rgba(41,224,255,.12)'); gr.addColorStop(1, 'rgba(41,224,255,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, 128, 128); }
    SHADOW = document.createElement('canvas'); SHADOW.width = SHADOW.height = 128;
    { const sc2 = SHADOW.getContext('2d'), gr = sc2.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(10,30,40,.22)'); gr.addColorStop(1, 'rgba(10,30,40,0)'); sc2.fillStyle = gr; sc2.fillRect(0, 0, 128, 128); }
    for (const it of ITEMS) ICONS[it.id] = makeIcon(it.e, 96);
    for (const ch of CHESTS) { SPR[ch.id] = makeChest(ch, false); SPR[ch.id + '_o'] = makeChest(ch, true); }
  }
  // the pixels the island needs on this screen (1 world unit = BS pixels), so drawing it each frame is one plain copy
  const wantBS = () => cl(Math.round(Math.min(2, window.devicePixelRatio || 1) * Math.min(innerWidth / 1280, innerHeight / 720) * 4) / 4, .75, 2);
  function paintLand() {
    const R = rng(4242), n1 = mkNoise(7), n2 = mkNoise(31);
    BS = wantBS();
    // ground colours at quarter size, smoothed when scaled up
    const lw = 320, lh = 180, low = document.createElement('canvas'); low.width = lw; low.height = lh;
    const lg = low.getContext('2d'), img = lg.createImageData(lw, lh), D = img.data;
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
      const x = i * 4 + 2, y = j * 4 + 2, d = islD(x, y), o = (j * lw + i) * 4;
      const a = n1(x / 90, y / 90), b = n2(x / 26, y / 26), k = a * .7 + b * .3;
      let r, gg, bb, al = 255;
      if (d < .9) {
        const dry = cl((d - .78) / .12, 0, 1);
        r = 70 + k * 40 + dry * 50; gg = 150 + k * 45 + dry * 25; bb = 58 + k * 20 + dry * 20;
        if (a < .32) { r -= 14; gg -= 18; bb -= 6; }
      } else if (d < 1) { r = 232 + b * 14; gg = 212 + b * 12; bb = 150 + b * 10; }
      else if (d < 1.07) { r = 90; gg = 210; bb = 205; al = Math.round(255 * (1 - (d - 1) / .07) * .65); }
      else al = 0;
      D[o] = r; D[o + 1] = gg; D[o + 2] = bb; D[o + 3] = al;
    }
    lg.putImageData(img, 0, 0);
    LAND = document.createElement('canvas'); LAND.width = Math.round(1280 * BS); LAND.height = Math.round(720 * BS);
    const c = LAND.getContext('2d', { alpha: false }); c.scale(BS, BS);
    // the sea is part of the picture, so the copy needs no blending
    const og = c.createLinearGradient(0, -200, 0, 920); og.addColorStop(0, '#0a3550'); og.addColorStop(.5, '#0f5a78'); og.addColorStop(1, '#0a3a58'); c.fillStyle = og; c.fillRect(0, 0, 1280, 720);
    c.imageSmoothingEnabled = true; c.drawImage(low, 0, 0, 1280, 720);
    // a crisp shoreline over the soft one
    c.save(); islPath(c, 1); c.lineWidth = 3; c.strokeStyle = 'rgba(255,248,220,.55)'; c.stroke();
    islPath(c, .9); c.lineWidth = 2; c.strokeStyle = 'rgba(90,140,50,.35)'; c.stroke(); c.restore();
    // a sandy path from the shrine down the island
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    const path = () => { c.beginPath(); c.moveTo(SHRINE.x, SHRINE.y + 30); c.bezierCurveTo(560, SHRINE.y + 150, 760, 430, 640, 520); c.bezierCurveTo(560, 580, 600, 640, 640, 690); };
    path(); c.strokeStyle = 'rgba(120,90,40,.25)'; c.lineWidth = 34; c.stroke();
    path(); c.strokeStyle = 'rgba(228,205,150,.75)'; c.lineWidth = 26; c.stroke();
    c.setLineDash([3, 9]); path(); c.strokeStyle = 'rgba(170,140,90,.5)'; c.lineWidth = 18; c.stroke(); c.restore();
    // grass tufts and flowers
    for (let i = 0; i < 1100; i++) {
      const x = 60 + R() * 1160, y = 100 + R() * 600; if (islD(x, y) > .86) continue;
      const dark = R() < .55; c.strokeStyle = dark ? 'rgba(40,100,40,.55)' : 'rgba(170,230,110,.55)'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(x - 3, y - 5); c.lineTo(x, y); c.lineTo(x + 3, y - 6); c.moveTo(x, y); c.lineTo(x + .5, y - 7); c.stroke();
    }
    const FL = ['#ffffff', '#ffe066', '#ff9ad5', '#c8a8ff', '#ffb36b'];
    for (let i = 0; i < 190; i++) {
      const x = 60 + R() * 1160, y = 100 + R() * 600; if (islD(x, y) > .84) continue;
      const col = FL[Math.floor(R() * FL.length)];
      c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(x + 1, y + 2, 3.4, 0, TAU); c.fill();
      c.fillStyle = col; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.256) * 2.4, y + Math.sin(k * 1.256) * 2.4, 1.8, 0, TAU); c.fill(); }
      c.fillStyle = '#ffcf33'; c.beginPath(); c.arc(x, y, 1.3, 0, TAU); c.fill();
    }
    // rocks
    for (let i = 0; i < 14; i++) {
      const x = 80 + R() * 1120, y = 110 + R() * 580, d = islD(x, y); if (d > .95 || d < .55) continue;
      const s = 7 + R() * 10;
      c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x + 3, y + s * .45, s * 1.1, s * .45, 0, 0, TAU); c.fill();
      const gr = c.createLinearGradient(x, y - s, x, y + s * .4); gr.addColorStop(0, '#c9ced6'); gr.addColorStop(1, '#6d7480');
      c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, s, s * .7, 0, Math.PI, 0); c.lineTo(x + s, y + s * .2); c.quadraticCurveTo(x, y + s * .5, x - s, y + s * .2); c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x - s * .3, y - s * .35, s * .35, s * .15, -.3, 0, TAU); c.fill();
    }
    // the pond
    c.save(); c.fillStyle = 'rgba(215,190,130,.9)'; c.beginPath(); c.ellipse(POND.x, POND.y, POND.rx + 7, POND.ry + 6, 0, 0, TAU); c.fill();
    const pg = c.createRadialGradient(POND.x - 10, POND.y - 8, 4, POND.x, POND.y, POND.rx);
    pg.addColorStop(0, '#5fe0e6'); pg.addColorStop(1, '#1d7fa0'); c.fillStyle = pg; c.beginPath(); c.ellipse(POND.x, POND.y, POND.rx, POND.ry, 0, 0, TAU); c.fill();
    for (const [lx, ly] of [[-30, 6], [22, -10], [36, 12]]) { c.fillStyle = '#3f9b48'; c.beginPath(); c.arc(POND.x + lx, POND.y + ly, 7, .4, TAU - .2); c.lineTo(POND.x + lx, POND.y + ly); c.fill(); }
    c.fillStyle = '#ff9ad5'; c.beginPath(); c.arc(POND.x + 22, POND.y - 12, 2.6, 0, TAU); c.fill(); c.restore();
    // the shrine: a stone dais with two pedestals for the two Pulse Tokens
    drawShrine(c);
    // trees last, back to front
    for (const t of TREES) drawTree(c, t);
    landAt = performance.now();
  }
  function drawShrine(c) {
    const { x, y } = SHRINE;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x + 6, y + 26, 172, 40, 0, 0, TAU); c.fill();
    for (const [w, h, dy, col] of [[170, 36, 16, '#9aa1ad'], [150, 30, 4, '#b9bfca'], [130, 26, -6, '#d3d8e0']]) {
      c.fillStyle = col; c.beginPath(); c.ellipse(x, y + dy, w, h, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(60,70,85,.35)'; c.lineWidth = 1.5; c.stroke();
    }
    // a lime inlay ring on the top step
    c.strokeStyle = 'rgba(198,255,61,.55)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y - 6, 112, 20, 0, 0, TAU); c.stroke();
    for (const px of [x - 66, x + 66]) {
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(px + 4, y - 4, 26, 8, 0, 0, TAU); c.fill();
      const gr = c.createLinearGradient(px - 18, 0, px + 18, 0); gr.addColorStop(0, '#8d94a1'); gr.addColorStop(.45, '#eef1f5'); gr.addColorStop(1, '#7a818e');
      c.fillStyle = gr; c.fillRect(px - 15, y - 58, 30, 52);
      c.fillStyle = '#6c7380'; c.fillRect(px - 22, y - 12, 44, 9);
      c.fillStyle = '#dfe3ea'; c.fillRect(px - 22, y - 66, 44, 10);
      c.fillStyle = 'rgba(198,255,61,.8)'; c.fillRect(px - 22, y - 57, 44, 2);
      c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(px - 8, y - 54, 4, 40);
    }
    c.restore();
  }
  function drawTree(c, t) {
    const { x, y, r } = t;
    c.fillStyle = 'rgba(10,40,20,.25)'; c.beginPath(); c.ellipse(x + r * .5, y + 4, r * 1.1, r * .45, 0, 0, TAU); c.fill();
    c.fillStyle = '#7a4e2a'; c.fillRect(x - 4, y - r * .9, 8, r * .9 + 2);
    const cols = t.hue < .5 ? ['#2f7d3a', '#3f9a45', '#5cbf55'] : ['#2b6f45', '#3a8f55', '#59b36b'];
    const blobs = [[-r * .45, -r * 1.05, r * .62], [r * .45, -r * 1.05, r * .62], [0, -r * 1.45, r * .7], [0, -r * 1.0, r * .72]];
    c.fillStyle = cols[0]; for (const [bx, by, br] of blobs) { c.beginPath(); c.arc(x + bx, y + by + 3, br, 0, TAU); c.fill(); }
    c.fillStyle = cols[1]; for (const [bx, by, br] of blobs) { c.beginPath(); c.arc(x + bx - 2, y + by - 1, br * .86, 0, TAU); c.fill(); }
    c.fillStyle = cols[2]; for (const [bx, by, br] of blobs) { c.beginPath(); c.arc(x + bx - br * .25, y + by - br * .3, br * .42, 0, TAU); c.fill(); }
  }
  function makeIcon(e, s) {
    const cv2 = document.createElement('canvas'); cv2.width = cv2.height = s; const c = cv2.getContext('2d');
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${Math.round(s * .74)}px ${EMOJI}`; c.fillText(e, s / 2, s * .54);
    return cv2;
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  // chest sprites: 2x, origin at the bottom middle (on the ground)
  const CS = 2, CW = 92, CH = 96;
  function makeChest(ch, open) {
    const cv2 = document.createElement('canvas'); cv2.width = CW * CS; cv2.height = CH * CS; const c = cv2.getContext('2d');
    c.scale(CS, CS); c.translate(CW / 2, CH - 6);
    const crystal = ch.id === 'crystal', prism = ch.id === 'prism';
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(2, 2, 36, 8, 0, 0, TAU); c.fill();
    // body
    let gr = c.createLinearGradient(0, -36, 0, 0); gr.addColorStop(0, ch.body[0]); gr.addColorStop(1, ch.body[1]);
    c.globalAlpha = crystal ? .92 : 1; c.fillStyle = gr; rr(c, -32, -36, 64, 36, 5); c.fill(); c.globalAlpha = 1;
    if (ch.id === 'wood') { c.strokeStyle = 'rgba(60,30,10,.45)'; c.lineWidth = 1.2; for (const yy of [-24, -12]) { c.beginPath(); c.moveTo(-31, yy); c.lineTo(31, yy); c.stroke(); } }
    if (crystal) { c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(-26, -34); c.lineTo(-12, -34); c.lineTo(-24, -4); c.lineTo(-30, -4); c.fill(); c.beginPath(); c.moveTo(6, -34); c.lineTo(12, -34); c.lineTo(2, -4); c.lineTo(-2, -4); c.fill(); }
    if (prism) { const pg = c.createLinearGradient(-32, 0, 32, 0); pg.addColorStop(0, 'rgba(198,255,61,.25)'); pg.addColorStop(1, 'rgba(41,224,255,.25)'); c.fillStyle = pg; rr(c, -30, -34, 60, 32, 4); c.fill(); }
    // bands
    gr = c.createLinearGradient(0, -36, 0, 0); gr.addColorStop(0, ch.band[0]); gr.addColorStop(1, ch.band[1]); c.fillStyle = gr;
    c.fillRect(-26, -36, 7, 36); c.fillRect(19, -36, 7, 36); c.fillRect(-32, -6, 64, 5);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.4; rr(c, -32, -36, 64, 36, 5); c.stroke();
    if (!open) {
      // closed lid: a rounded top
      gr = c.createLinearGradient(0, -60, 0, -36); gr.addColorStop(0, ch.body[0]); gr.addColorStop(1, ch.body[1]);
      c.globalAlpha = crystal ? .92 : 1; c.fillStyle = gr;
      c.beginPath(); c.moveTo(-33, -36); c.lineTo(-33, -46); c.bezierCurveTo(-33, -62, 33, -62, 33, -46); c.lineTo(33, -36); c.closePath(); c.fill(); c.globalAlpha = 1;
      if (prism) { c.fillStyle = 'rgba(198,255,61,.22)'; c.fill(); }
      gr = c.createLinearGradient(0, -60, 0, -36); gr.addColorStop(0, ch.band[0]); gr.addColorStop(1, ch.band[1]); c.fillStyle = gr;
      c.fillRect(-26, -57, 7, 21); c.fillRect(19, -57, 7, 21); c.fillRect(-33, -39, 66, 4);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(-33, -36); c.lineTo(-33, -46); c.bezierCurveTo(-33, -62, 33, -62, 33, -46); c.lineTo(33, -36); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(-8, -53, 16, 3.2, -.05, 0, TAU); c.fill();
      // the lock
      c.fillStyle = ch.lock; rr(c, -7, -44, 14, 15, 3); c.fill(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.stroke();
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.arc(0, -39, 2.2, 0, TAU); c.fill(); c.fillRect(-1, -39, 2, 5);
    } else {
      // open: a dark glowing inside, the lid tipped back
      c.fillStyle = '#140b04'; c.beginPath(); c.ellipse(0, -36, 30, 7, 0, 0, TAU); c.fill();
      gr = c.createLinearGradient(0, -88, 0, -60); gr.addColorStop(0, ch.body[0]); gr.addColorStop(1, ch.body[1]);
      c.globalAlpha = crystal ? .9 : 1; c.fillStyle = gr;
      c.beginPath(); c.moveTo(-33, -40); c.lineTo(-31, -70); c.bezierCurveTo(-30, -84, 30, -84, 31, -70); c.lineTo(33, -40); c.closePath(); c.fill(); c.globalAlpha = 1;
      c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(-28, -42); c.lineTo(-27, -66); c.bezierCurveTo(-26, -76, 26, -76, 27, -66); c.lineTo(28, -42); c.closePath(); c.fill();
      gr = c.createLinearGradient(0, -86, 0, -40); gr.addColorStop(0, ch.band[0]); gr.addColorStop(1, ch.band[1]); c.fillStyle = gr;
      c.fillRect(-26, -80, 7, 40); c.fillRect(19, -80, 7, 40);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(-33, -40); c.lineTo(-31, -70); c.bezierCurveTo(-30, -84, 30, -84, 31, -70); c.lineTo(33, -40); c.stroke();
    }
    return cv2;
  }

  /* ---------- the Pulse Token ---------- */
  const MARK = typeof Path2D !== 'undefined' ? new Path2D('M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z') : null;
  function star4(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
  // s = the face's side. o: { spin, glow (0..1), rings, dim (claimed and gone: a little darker) }
  function drawToken(c, x, y, s, t, o = {}) {
    const a = t * (o.spin ?? 1.5), cs = Math.cos(a), sn = Math.sin(a), w = Math.max(.05, Math.abs(cs)), glow = o.glow ?? 1;
    c.save(); c.translate(x, y);
    if (glow > 0) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = .6 * glow * (.85 + .15 * Math.sin(t * 3)); c.drawImage(GLOW, -s * 1.7, -s * 1.7, s * 3.4, s * 3.4);
      c.rotate(t * .4); c.globalAlpha = .13 * glow; c.fillStyle = LIME;
      if (o.rays !== false) for (let i = 0; i < 10; i++) { const b = i * TAU / 10; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s * 1.55, b, b + .14); c.closePath(); c.fill(); }
      c.rotate(-t * .4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    c.rotate(-.105);
    if (o.rings !== false) {
      c.save(); c.lineWidth = Math.max(1, s * .035);
      c.setLineDash([s * .2, s * .12]); c.lineDashOffset = -t * s * .5; c.strokeStyle = 'rgba(198,255,61,.9)'; rr(c, -s * .76, -s * .76, s * 1.52, s * 1.52, s * .34); c.stroke();
      c.setLineDash([s * .05, s * .15]); c.lineDashOffset = t * s * .8; c.strokeStyle = 'rgba(41,224,255,.75)'; rr(c, -s * .9, -s * .9, s * 1.8, s * 1.8, s * .42); c.stroke();
      c.restore();
    }
    // thickness: the edge shows while it turns
    const th = s * .16 * Math.abs(sn), dir = sn >= 0 ? 1 : -1, hw = s / 2 * w;
    c.fillStyle = o.dim ? '#4c6b14' : '#5f9410'; rr(c, -hw + dir * th / 2 - th / 2, -s / 2, hw * 2 + th, s, Math.min(s * .24, hw + th / 2)); c.fill();
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-hw + dir * th / 2 - th / 2 + (dir > 0 ? hw * 2 : 0), -s * .36, th, s * .72);
    c.save(); c.translate(-dir * th / 2, 0); c.scale(w, 1);
    const fg = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    if (o.dim) { fg.addColorStop(0, '#d6eb92'); fg.addColorStop(.5, '#a8cf3a'); fg.addColorStop(1, '#5f8a12'); }
    else { fg.addColorStop(0, '#f0ffb8'); fg.addColorStop(.45, LIME); fg.addColorStop(1, '#7fbf10'); }
    c.fillStyle = fg; rr(c, -s / 2, -s / 2, s, s, s * .24); c.fill();
    c.lineWidth = s * .03; c.strokeStyle = 'rgba(255,255,255,.6)'; rr(c, -s * .43, -s * .43, s * .86, s * .86, s * .19); c.stroke();
    c.strokeStyle = 'rgba(30,60,0,.55)'; rr(c, -s / 2, -s / 2, s, s, s * .24); c.stroke();
    if (MARK) {
      c.save(); if (cs < 0) c.scale(-1, 1); c.scale(s / 24, s / 24); c.translate(-12, -12);
      c.translate(.5, .6); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(MARK); c.translate(-.5, -.6);
      c.fillStyle = '#0a0c12'; c.fill(MARK); c.restore();
    }
    // a shine sweeping across
    c.save(); rr(c, -s / 2, -s / 2, s, s, s * .24); c.clip(); c.globalCompositeOperation = 'lighter';
    const sx = ((t * .5) % 1.6 - .8) * s * 2.2; const sg = c.createLinearGradient(sx - s * .3, 0, sx + s * .3, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.45)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = sg; c.fillRect(-s, -s, s * 2, s * 2); c.restore();
    c.restore();
    // sparkles orbiting
    if (glow > 0) {
      c.globalCompositeOperation = 'lighter'; c.fillStyle = '#f4ffd0';
      for (let k = 0; k < 5; k++) { const b = t * .9 + k * TAU / 5, rr2 = s * (.95 + .12 * Math.sin(t * 2 + k)), tw = .5 + .5 * Math.sin(t * 5 + k * 1.7); c.globalAlpha = glow * tw; star4(c, Math.cos(b) * rr2, Math.sin(b) * rr2 * .8, s * .09 * (.5 + tw)); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  }
  GAME.drawToken = drawToken;

  /* ---------- state ---------- */
  let chests = [], fxs = [], pollen = [], flies = [], ticker = [], reveal = null, tokenShow = null, hover = null;
  let spawnT = 1.2, scared = 0, misses = [], lastSpot = null, cursor = { x: 640, y: 420, tx: 640, ty: 420 }, ready = false, uiT = 0;
  const world = { left: null, total: 2, owners: [], at: 0 };
  const roll = { signed: null, busy: false, msg: '', msgT: 0 };
  const nowMs = () => Date.now();
  GAME.test = { low: () => LOW, chests: () => chests, S: () => S, world, roll, open: c => openChest(c), reveal: () => reveal, tokenShow: () => tokenShow };
  const rollReady = () => !K.bot && roll.signed !== false && world.left !== 0 && !S.token && !roll.busy && nowMs() >= (S.next || 0);

  function init() {
    if (ready) return; ready = true;
    loadSave(); buildLand(); buildUI();
    for (let i = 0; i < 46; i++) pollen.push({ x: Math.random() * 1280, y: 100 + Math.random() * 600, p: Math.random() * TAU, s: .6 + Math.random() });
    for (let i = 0; i < 4; i++) flies.push({ x: 200 + Math.random() * 900, y: 200 + Math.random() * 400, a: Math.random() * TAU, c: ['#ffe066', '#ff9ad5', '#9ad8ff', '#ffffff'][i], p: Math.random() * 9 });
    fetchWorld(); setInterval(() => { if (!document.hidden) fetchWorld(); }, 300000);
  }

  /* ---------- chests ---------- */
  function spot() {
    for (let k = 0; k < 60; k++) {
      const [x0, y0] = WALK[Math.floor(Math.random() * WALK.length)], x = x0 + (Math.random() - .5) * 14, y = y0 + (Math.random() - .5) * 14;
      if (chests.some(c => Math.hypot(c.x - x, c.y - y) < 120)) continue;
      // never right where the last one was, so a recorded click finds grass
      if (lastSpot && Math.hypot(lastSpot[0] - x, lastSpot[1] - y) < 160) continue;
      return [x, y];
    }
    return null;
  }
  function spawn() {
    const p = spot(); if (!p) return;
    const ch = pickChest(); lastSpot = p;
    chests.push({ x: p[0], y: p[1], ch, st: 'rise', t: 0, life: lifeOf(), seed: Math.random() * 9 });
    K.sfx(420 + CHESTS.indexOf(ch) * 120, .09, 'sine', .07, 380); K.noise(.08, .05, 2000);
    ring(p[0], p[1], ch.beam, 46, .5);
    if (ch.id !== 'wood') { K.burst(p[0], p[1] - 20, [ch.beam, '#ffffff'], 10 + CHESTS.indexOf(ch) * 6, 180, { life: .6, size: 5, gravity: -60 }); }
  }
  const spawnGap = () => { const f = 1 - .09 * lvl('speed'); return (4 + Math.random() * 4) * f; };
  function chestAt(x, y) {
    let best = null, bd = 1e9;
    for (const c of chests) {
      if (c.st !== 'idle' && c.st !== 'rise') continue;
      const dx = x - c.x, dy = y - (c.y - 28), d = Math.hypot(dx * .9, dy);
      if (d < 50 && d < bd) { bd = d; best = c; }
    }
    return best;
  }
  function openChest(c) {
    c.st = 'open'; c.t = 0; c.item = chestPrize(c.ch);
    if (GAME.test.next) { c.item = ITEMS.find(i => i.id === GAME.test.next) || c.item; GAME.test.next = null; }
    if (!K.bot) {
      if (rollReady()) { c.pulse = true; serverRoll(c); }
      const it = c.item; S.opened++; S.inv[it.id] = (S.inv[it.id] || 0) + 1; c.isNew = S.inv[it.id] === 1; if (c.isNew) S.first[it.id] = nowMs();
      c.gain = sellOf(it); K.save.coins += c.gain; S.earned += c.gain; K.save.best = Math.max(K.save.best, S.opened);
      if (TIERS[it.t].r >= 3) { S.log.unshift({ id: it.id, at: nowMs() }); S.log.length = Math.min(S.log.length, 30); }
      K.persist(); refreshUI();
    } else c.gain = c.item.v;
    K.sfx(180, .06, 'square', .04);
  }
  function burstChest(c) {
    const it = c.item, tr = TIERS[it.t], col = tr.c, x = c.x, y = c.y - 40;
    c.st = 'opened'; c.t = 0;
    K.noise(.14, .12, 1400); K.sfx(700, .14, 'triangle', .09, 500);
    K.burst(x, y, [col, '#ffffff', c.ch.beam], 16 + tr.r * 8, 260 + tr.r * 60, { life: .7 + tr.r * .1, size: 6, gravity: 380 });
    fxs.push({ k: 'rays', x, y, c: col, t: 0, max: 1 + tr.r * .25, s: 70 + tr.r * 22 });
    ring(x, c.y, col, 70 + tr.r * 20, .6);
    fxs.push({ k: 'item', x, y, it, t: 0, max: 1.5, gain: c.gain, isNew: c.isNew });
    chime(tr.r);
    if (tr.r >= 3) { K.shake(4 + tr.r * 2); K.flash(col, .22 + tr.r * .04); }
    if (!K.bot) {
      ticker.unshift({ it, t: 0 }); if (ticker.length > 7) ticker.pop();
      if (tr.r >= 2) reveal = { it, t: 0, gain: c.gain, isNew: c.isNew, max: 1.8 + tr.r * .7, chest: c.ch };
    }
  }
  function chime(r) {
    if (r === 0) K.sfx(660, .1, 'triangle', .07, 0, .02);
    else if (r === 1) K.chime(587, [0, 7]);
    else if (r === 2) K.chime(659, [0, 4, 7, 12]);
    else if (r === 3) { K.chime(523, [0, 4, 7, 11, 14]); K.sfx(130, .5, 'sine', .14, -60); }
    else { K.chime(r === 4 ? 440 : 392, [0, 4, 7, 12, 16, 19, 24]); K.sfx(98, .9, 'sine', .18, -40); K.noise(.5, .1, 300); }
  }
  function ring(x, y, c, r, max) { fxs.push({ k: 'ring', x, y, c, r, t: 0, max }); }

  /* ---------- the server: world status and token rolls ---------- */
  async function authHeader() {
    try {
      const f = (window.parent !== window && window.parent.pbxToken) || window.pbxToken;
      const tk = f ? await f() : null; return tk ? { authorization: 'Bearer ' + tk } : null;
    } catch (e) { return null; }
  }
  async function fetchWorld() {
    try { const r = await fetch('/api/token', { cache: 'no-cache' }); if (!r.ok) return; const j = await r.json(); if (typeof j.left === 'number') Object.assign(world, j, { at: nowMs() }); } catch (e) {}
    if (roll.signed === null) { const h = await authHeader(); roll.signed = !!h; }
    refreshUI();
  }
  async function serverRoll(c) {
    roll.busy = true;
    const h = await authHeader();
    if (!h) { roll.signed = false; roll.busy = false; c.pulse = false; return; }
    roll.signed = true;
    try {
      const odds = /[?&]odds=(\d+)/.exec(location.search), r = await fetch('/api/token/roll' + (odds ? '?odds=' + odds[1] : ''), { method: 'POST', headers: h });
      if (r.status === 401) { roll.signed = false; c.pulse = false; return; }
      const j = await r.json();
      if (typeof j.left === 'number') world.left = j.left;
      S.next = nowMs() + (j.wait || 0);
      if (j.won) {
        S.token = j.n; K.persist(); c.won = j.n; world.at = 0; setTimeout(fetchWorld, 4000);
        // no username yet: the pedestal would say 'A Pulsebox player', so the win screen says how to fix that
        fetch('/api/players/me', { headers: h }).then(r => r.json()).then(m => { if (m && !m.name) roll.noName = true; }).catch(() => {});
      }
      else c.miss = r.ok;
      if (j.own) { S.token = S.token || 1; }
      K.persist();
    } catch (e) { c.pulse = false; S.next = nowMs() + 20000; }
    finally { roll.busy = false; refreshUI(); }
  }

  /* ---------- update ---------- */
  GAME.reset = () => {
    init(); chests = []; fxs = []; reveal = null; tokenShow = null; spawnT = K.bot ? .4 : 1.2; scared = 0; misses = [];
    refreshUI();
  };
  // a slow machine (frames over ~28 ms for a few seconds) drops the drifting extras: clouds, pollen, sea glints, rays
  let LOW = false, slowT = 0, lastFrame = 0;
  GAME.update = dt => {
    uiT += dt;
    { const now = performance.now(), fd = lastFrame ? now - lastFrame : 16; lastFrame = now; if (!LOW && fd < 200) { slowT = fd > 28 ? slowT + dt : Math.max(0, slowT - dt * .5); if (slowT > 3) LOW = true; } }
    const busy = !!(reveal || tokenShow || panelOpen());
    cursor.x += (cursor.tx - cursor.x) * Math.min(1, dt * 10); cursor.y += (cursor.ty - cursor.y) * Math.min(1, dt * 10);
    if (scared > 0) scared -= dt;
    if (!busy && scared <= 0) {
      const out = chests.filter(c => c.st === 'rise' || c.st === 'idle').length;
      if (out < maxOut()) { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = spawnGap(); } }
    }
    for (let i = chests.length - 1; i >= 0; i--) {
      const c = chests[i];
      if (busy && (c.st === 'idle' || c.st === 'rise')) continue;
      c.t += dt;
      if (c.st === 'rise' && c.t > .55) { c.st = 'idle'; c.t = 0; K.burst(c.x, c.y - 4, ['#8a6a3a', '#c9a66b', '#6b4f2a'], 8, 160, { life: .5, size: 5, gravity: 500, square: true }); }
      else if (c.st === 'idle' && c.t > c.life) { c.st = 'gone'; c.t = 0; K.sfx(240, .2, 'sine', .05, -120); }
      else if (c.st === 'open') {
        // a token roll keeps the chest shaking until the server answers (with a cap)
        const wait = c.pulse && roll.busy && c.t < 3;
        if (c.t > .6 && !wait) burstChest(c);
        else if (Math.floor(c.t * 14) !== Math.floor((c.t - dt) * 14)) K.sfx(220 + c.t * 300, .03, 'square', .035);
      }
      else if (c.st === 'opened') {
        if (c.won && !c.wonShown && c.t > .3) { c.wonShown = true; tokenShow = { t: 0, n: c.won }; reveal = null; tokenSound(); }
        if (c.miss && !c.missShown && c.t > .5) { c.missShown = true; fxs.push({ k: 'miss', x: c.x, y: c.y - 70, t: 0, max: 1.8 }); K.sfx(880, .25, 'sine', .04, -500); }
        if (c.t > 1.6) chests.splice(i, 1);
      }
      else if (c.st === 'gone' && c.t > .5) chests.splice(i, 1);
    }
    for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt; if (f.t > f.max) fxs.splice(i, 1); }
    for (const p of pollen) { p.p += dt; p.x += Math.sin(p.p * .7) * 8 * dt + 6 * dt; p.y += Math.cos(p.p * .5) * 5 * dt - 2 * dt; if (p.x > 1290) p.x = -10; if (p.y < 90) p.y = 690; }
    for (const f of flies) {
      f.p += dt; f.a += (Math.sin(f.p * .9) + Math.sin(f.p * 2.3) * .6) * dt * 1.4;
      f.x += Math.cos(f.a) * 34 * dt; f.y += Math.sin(f.a) * 24 * dt;
      if (islD(f.x, f.y) > .8) f.a += Math.PI * dt * 3;
    }
    for (const tk of ticker) tk.t += dt;
    if (reveal) { reveal.t += dt; if (reveal.t > reveal.max) reveal = null; }
    if (tokenShow) {
      tokenShow.t += dt;
      if (tokenShow.t > 1.6 && Math.floor(tokenShow.t * 2.5) !== Math.floor((tokenShow.t - dt) * 2.5)) {
        const v = K.view; K.burst(K.rand(v.x0 + 100, v.x1 - 100), K.rand(v.y0 + 80, v.y1 - 200), [LIME, CYAN, '#ffffff', '#f0ffb8'], 26, 360, { life: 1.2, size: 7, gravity: 260, square: true });
      }
    }
    if (roll.msgT > 0) roll.msgT -= dt;
    syncButtons();
  };
  GAME.bot = dt => {
    const target = chests.find(c => c.st === 'idle');
    if (target) {
      cursor.tx = target.x; cursor.ty = target.y - 26;
      if (Math.hypot(cursor.x - cursor.tx, cursor.y - cursor.ty) < 8) openChest(target);
    } else { cursor.tx = 640 + Math.sin(K.t * .5) * 300; cursor.ty = 430 + Math.cos(K.t * .7) * 140; }
    if (reveal) reveal = null;
  };

  /* ---------- input ---------- */
  GAME.down = (x, y, e) => {
    if (tokenShow) { if (tokenShow.t > 4) { tokenShow = null; fetchWorld(); } return; }
    if (reveal) { if (reveal.t > .5) reveal = null; return; }
    if (panelOpen()) return;
    // a real click only: no scripted events
    if (e && e.isTrusted === false) return;
    cursor.tx = cursor.x = x; cursor.ty = cursor.y = y;
    const c = chestAt(x, y);
    if (c) { openChest(c); return; }
    // clicking all over the grass scares the chests away for a moment (an autoclicker sweeping the screen gets nothing)
    const t = K.t; misses.push(t); misses = misses.filter(m => t - m < 2.5);
    K.burst(x, y, ['#7ec850', '#a7e07a'], 4, 90, { life: .3, size: 4, gravity: 300 });
    if (misses.length >= 8 && scared <= 0) {
      scared = 6; misses = [];
      for (const ch of chests) if (ch.st === 'idle' || ch.st === 'rise') { ch.st = 'gone'; ch.t = 0; }
      K.sfx(300, .4, 'sawtooth', .06, -200); roll.msg = 'All that clicking scared the chests away!'; roll.msgT = 3;
    }
  };
  GAME.move = (x, y) => { cursor.tx = x; cursor.ty = y; hover = chestAt(x, y); };
  GAME.key = (code, down) => {
    if (!down) return;
    if (code === 'KeyE' || code === 'KeyS') openPanel('shop');
    if (code === 'KeyC') openPanel('book');
  };
  GAME.esc = () => { if (panelOpen()) { closePanel(); return true; } if (reveal) { reveal = null; return true; } return false; };

  /* ---------- drawing ---------- */
  let oceanG = null;
  GAME.draw = c => {
    if (!LAND) return;
    const v = K.view, t = K.t;
    if (!oceanG) { oceanG = c.createLinearGradient(0, -200, 0, 920); oceanG.addColorStop(0, '#0a3550'); oceanG.addColorStop(.5, '#0f5a78'); oceanG.addColorStop(1, '#0a3a58'); }
    if (v.x0 < 0 || v.y0 < 0) { c.fillStyle = oceanG; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    if (Math.abs(wantBS() - BS) > .3 && performance.now() - landAt > 1500) paintLand();
    c.drawImage(LAND, 0, 0, 1280, 720);
    // glints on the sea
    c.strokeStyle = 'rgba(190,240,255,.35)'; c.lineWidth = 2; c.lineCap = 'round';
    for (let i = 0; i < (LOW ? 0 : 46); i++) {
      const gx = ((i * 197.3 + t * (8 + i % 5 * 3)) % (v.x1 - v.x0 + 80)) + v.x0 - 40, gy = v.y0 + ((i * 113.7) % (v.y1 - v.y0)), tw = Math.sin(t * 1.6 + i * 2.1);
      if (tw < .2 || islD(gx, gy) < 1.08) continue;
      c.globalAlpha = (tw - .2) * .7; c.beginPath(); c.moveTo(gx - 7, gy); c.lineTo(gx + 7, gy); c.stroke();
    }
    c.globalAlpha = 1;
    // foam breathing around the shore
    c.save(); c.translate(ICX, ICY); const fs = 1.045 + .012 * Math.sin(t * 1.2); c.scale(fs, fs); c.translate(-ICX, -ICY);
    islPath(c, 1, 120); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 3; c.setLineDash([16, 12]); c.lineDashOffset = -t * 10; c.stroke(); c.setLineDash([]); c.restore();
    // soft cloud shadows drifting over
    for (let i = 0; i < (LOW ? 0 : 2); i++) { const cx = ((t * (9 + i * 3) + i * 820) % 1900) - 300, cy = 260 + i * 240; c.drawImage(SHADOW, cx - 220, cy - 110, 440, 220); }
    // pond sparkle
    { const k = Math.sin(t * 2.2) * .5 + .5; c.fillStyle = `rgba(255,255,255,${.25 + k * .35})`; star4(c, POND.x - 18 + Math.sin(t * .4) * 10, POND.y - 6, 4 + k * 3); }
    drawPedestals(c, t);
    const list = chests.slice().sort((a, b) => a.y - b.y);
    for (const ch of list) drawChestLive(c, ch, t);
    for (const f of flies) drawFly(c, f);
    c.globalCompositeOperation = 'lighter';
    if (!LOW) for (const p of pollen) { const a = .25 + .25 * Math.sin(p.p * 2); c.fillStyle = `rgba(255,250,200,${a})`; c.beginPath(); c.arc(p.x, p.y, 1.6 * p.s, 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    for (const f of fxs) if (!(reveal && f.k === 'item' && f.it === reveal.it)) drawFx(c, f);
    if (hover && (hover.st === 'idle' || hover.st === 'rise') && !K.bot) {
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.lineDashOffset = -t * 30;
      c.beginPath(); c.ellipse(hover.x, hover.y - 2, 44, 13, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    }
    if (K.bot && !poseMode) drawCursor(c);
    drawHud(c, t);
    if (reveal) drawReveal(c, reveal, t);
    if (tokenShow) drawTokenShow(c, tokenShow, t);
    if (poseMode) {
      const v = K.view, vg = c.createRadialGradient(640, 330, 120, 640, 330, 700); vg.addColorStop(0, 'rgba(4,10,16,0)'); vg.addColorStop(1, 'rgba(4,10,16,.7)');
      c.fillStyle = vg; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); drawToken(c, 640, 330, 170, 2.6, { spin: 1 });
    }
  };
  function drawPedestals(c, t) {
    const { x, y } = SHRINE;
    for (let i = 0; i < 2; i++) {
      const px = x + (i ? 66 : -66), o = world.owners.find(w => w.n === i + 1), bob = Math.sin(t * 1.4 + i * 1.7) * 4;
      c.fillStyle = 'rgba(198,255,61,.18)'; c.beginPath(); c.ellipse(px, y - 66, 26 - bob * .5, 6, 0, 0, TAU); c.fill();
      drawToken(c, px, y - 112 + bob, 46, t + i * 1.3, { glow: (o ? .65 : 1) * (LOW ? .6 : 1), dim: !!o, rays: !LOW });
      const label = o ? o.name : world.left === null ? 'Waiting…' : 'Unclaimed';
      c.font = `15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = Math.max(84, c.measureText(label).width + 22);
      c.fillStyle = o ? 'rgba(30,40,10,.82)' : 'rgba(10,20,30,.7)'; rr(c, px - w / 2, y + 2, w, 22, 11); c.fill();
      c.strokeStyle = o ? 'rgba(198,255,61,.9)' : 'rgba(255,255,255,.25)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = o ? LIME : '#dfe6ee'; c.fillText(label, px, y + 13.5);
    }
  }
  function drawChestLive(c, ch, t) {
    const { x, y } = ch, sp = SPR[ch.ch.id], spo = SPR[ch.ch.id + '_o'], ci = CHESTS.indexOf(ch.ch);
    let sx = 1, sy = 1, dy = 0, alpha = 1, rot = 0, img = sp;
    if (ch.st === 'rise') {
      const k = ch.t / .55;
      // a beam of light marks the spot, then the chest pops out of the ground
      c.globalCompositeOperation = 'lighter';
      const bw = 34 * (1 - k * .6), bg = c.createLinearGradient(0, y - 420, 0, y);
      bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(1, ch.ch.beam);
      c.globalAlpha = (1 - k) * .75; c.fillStyle = bg; c.fillRect(x - bw / 2, y - 420, bw, 420);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      const p = back(k); sy = .2 + .8 * p; sx = 1.25 - .25 * p; dy = (1 - p) * 10;
    } else if (ch.st === 'idle') {
      const b = Math.sin(t * 3 + ch.seed); sy = 1 + b * .025; sx = 1 - b * .02;
      // a chest about to burrow away flickers
      const left = ch.life - ch.t; if (left < 2.2) alpha = .55 + .45 * Math.abs(Math.sin(t * (left < 1 ? 16 : 9)));
    } else if (ch.st === 'open') {
      const k = Math.min(1, ch.t / .6); rot = Math.sin(ch.t * 46) * .07 * (0.3 + k); sy = 1 - k * .08; sx = 1 + k * .06;
    } else if (ch.st === 'opened') {
      img = spo; const k = ch.t; if (k < .15) { sy = 1.15 - k; sx = .9 + k * .5; } alpha = k > 1.1 ? Math.max(0, 1 - (k - 1.1) / .5) : 1;
    } else if (ch.st === 'gone') { const k = ch.t / .5; sy = 1 - k; sx = 1 + k * .3; alpha = 1 - k; }
    // auras: rarer chests glow, and when a Pulse roll is ready every chest shimmers lime
    if (ch.st === 'idle' || ch.st === 'rise' || ch.st === 'open') {
      if (ci >= 1) {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = (.18 + ci * .08) * alpha;
        c.drawImage(GLOW, x - 60 - ci * 8, y - 70 - ci * 8, 120 + ci * 16, 100 + ci * 16);
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        if (ci >= 3) for (let k = 0; k < 3; k++) { const a = t * 1.2 + k * 2.1 + ch.seed; c.fillStyle = ch.ch.beam; c.globalAlpha = .7 * alpha; star4(c, x + Math.cos(a) * 40, y - 30 + Math.sin(a) * 22, 3 + Math.sin(t * 4 + k) * 1.5); c.globalAlpha = 1; }
      }
      if ((rollReady() || ch.pulse) && !K.bot) {
        c.globalAlpha = (.35 + .25 * Math.sin(t * 4)) * alpha; c.strokeStyle = LIME; c.lineWidth = 2;
        c.beginPath(); c.ellipse(x, y - 2, 40 + Math.sin(t * 3) * 3, 11, 0, 0, TAU); c.stroke();
        if (ch.pulse) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5 + .3 * Math.sin(t * 20); c.drawImage(GLOW, x - 70, y - 90, 140, 120); c.globalCompositeOperation = 'source-over'; }
        c.globalAlpha = 1;
      }
    }
    c.save(); c.globalAlpha = alpha; c.translate(x, y + dy); c.rotate(rot); c.scale(sx, sy);
    c.drawImage(img, -CW / 2, -(CH - 6), CW, CH);
    // a glint runs across closed chests now and then
    if (ch.st === 'idle') {
      const g0 = ((t * .7 + ch.seed) % 2.6) - .3;
      if (g0 < 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55 * alpha; c.fillStyle = '#ffffff'; c.beginPath(); const gx = -40 + g0 * 80; c.moveTo(gx, -60); c.lineTo(gx + 10, -60); c.lineTo(gx - 6, -2); c.lineTo(gx - 16, -2); c.fill(); c.globalCompositeOperation = 'source-over'; }
    }
    c.restore();
    // light pouring out of an opened chest
    if (ch.st === 'opened' && ch.t < 1.2) {
      const col = TIERS[ch.item.t].c, k = 1 - ch.t / 1.2;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * .8;
      const lg = c.createLinearGradient(0, y - 150, 0, y - 36); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, col);
      c.fillStyle = lg; c.beginPath(); c.moveTo(x - 26, y - 38); c.lineTo(x + 26, y - 38); c.lineTo(x + 52, y - 160); c.lineTo(x - 52, y - 160); c.fill();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
  function drawFly(c, f) {
    const flap = Math.abs(Math.sin(f.p * 16)), s = 5;
    c.save(); c.translate(f.x, f.y); c.rotate(Math.cos(f.a) * .3);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(4, 16, 5, 2, 0, 0, TAU); c.fill();
    c.fillStyle = f.c; c.beginPath(); c.ellipse(-s * .6, 0, s * flap + 1, s, -.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(s * .6, 0, s * flap + 1, s, .4, 0, TAU); c.fill();
    c.fillStyle = '#2b2b2b'; c.fillRect(-1, -s * .8, 2, s * 1.6); c.restore();
  }
  function drawCursor(c) {
    c.save(); c.translate(cursor.x, cursor.y); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.lineTo(6, 16); c.lineTo(11, 26); c.lineTo(15, 24); c.lineTo(10, 14); c.lineTo(18, 14); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function drawFx(c, f) {
    const k = f.t / f.max;
    if (f.k === 'ring') {
      c.globalAlpha = 1 - k; c.strokeStyle = f.c; c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath(); c.ellipse(f.x, f.y, f.r * ease(k), f.r * ease(k) * .32, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
    } else if (f.k === 'rays') {
      c.save(); c.translate(f.x, f.y); c.rotate(f.t * .8); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - k) * .5; c.fillStyle = f.c;
      const r = f.s * (.6 + ease(Math.min(1, k * 3)) * .6);
      for (let i = 0; i < 12; i++) { const b = i * TAU / 12; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, b, b + .12); c.closePath(); c.fill(); }
      c.restore();
    } else if (f.k === 'item') {
      const up = ease(Math.min(1, k * 2.2)), a = k > .75 ? 1 - (k - .75) / .25 : 1, s = 44 + 18 * back(Math.min(1, k * 3));
      c.globalAlpha = a; c.drawImage(ICONS[f.it.id], f.x - s / 2, f.y - 30 - up * 64 - s / 2, s, s);
      c.font = `18px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.55)';
      const ty = f.y - 30 - up * 64 + s / 2 + 12;
      c.strokeText(f.it.name, f.x, ty); c.fillStyle = TIERS[f.it.t].c; c.fillText(f.it.name, f.x, ty);
      c.font = `16px ${FONT}`; c.strokeText('+' + f.gain, f.x, ty + 20); c.fillStyle = '#ffd94a'; c.fillText('+' + f.gain, f.x, ty + 20);
      if (f.isNew) { c.strokeText('NEW!', f.x, ty - s - 6); c.fillStyle = '#ffffff'; c.fillText('NEW!', f.x, ty - s - 6); }
      c.globalAlpha = 1;
    } else if (f.k === 'miss') {
      const a = k < .1 ? k * 10 : 1 - Math.max(0, (k - .6) / .4);
      c.globalAlpha = a; drawToken(c, f.x, f.y - k * 20, 18, K.t * 2, { glow: .3, rings: false });
      c.font = `14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.6)';
      c.strokeText('Pulse roll: not this time', f.x, f.y - k * 20 + 24); c.fillStyle = '#e9ffb0'; c.fillText('Pulse roll: not this time', f.x, f.y - k * 20 + 24);
      c.globalAlpha = 1;
    }
  }
  function coinIcon(c, x, y, r) {
    const gr = c.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); gr.addColorStop(0, '#fff3a8'); gr.addColorStop(.6, '#ffcf2e'); gr.addColorStop(1, '#c48a00');
    c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(120,70,0,.7)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(140,90,0,.7)'; c.font = `${Math.round(r * 1.2)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', x, y + 1);
  }
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'k' : String(n);
  const mmss = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function pill(c, x, y, w, h, fill, edge) { c.fillStyle = fill; rr(c, x, y, w, h, h / 2); c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 1.5; c.stroke(); } }
  function drawHud(c, t) {
    if (K.bot) return;
    const v = K.view, L = Math.max(v.x0, 0) + 16 + 52 * (v.x1 - v.x0) / innerWidth, T = Math.max(v.y0, 0) + 14;
    c.textBaseline = 'middle';
    // coins and chests opened
    pill(c, L, T, 190, 46, 'rgba(8,16,26,.72)', 'rgba(255,217,74,.45)');
    coinIcon(c, L + 24, T + 23, 15); c.font = `28px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#ffe27a'; c.fillText(fmt(K.save.coins), L + 46, T + 25);
    pill(c, L, T + 54, 150, 30, 'rgba(8,16,26,.6)');
    c.font = `16px ${FONT}`; c.fillStyle = '#cfe0ee'; c.fillText('📦 ' + fmt(S.opened) + ' opened', L + 14, T + 70);
    // the world's Pulse Tokens and this account's roll
    const cx = 640, w = 380;
    pill(c, cx - w / 2, T, w, 46, 'rgba(8,16,26,.78)', 'rgba(198,255,61,.6)');
    drawToken(c, cx - w / 2 + 28, T + 23, 22, t, { glow: .4, rings: false });
    c.textAlign = 'left'; c.font = `19px ${FONT}`; c.fillStyle = LIME;
    const head = S.token ? `YOU OWN PULSE TOKEN #${S.token}` : world.left === null ? 'PULSE TOKENS: ONLY 2 EXIST' : world.left > 0 ? `PULSE TOKENS LEFT IN THE WORLD: ${world.left}/2` : 'BOTH PULSE TOKENS ARE CLAIMED';
    c.fillText(head, cx - w / 2 + 52, T + 24);
    let sub = '', subC = '#cfe0ee', prog = -1;
    if (roll.msgT > 0) { sub = roll.msg; subC = '#ffb3b3'; }
    else if (S.token) sub = 'The rarest thing in Pulsebox. Forever yours.';
    else if (world.left === 0) sub = 'Gone forever. Every other prize is still out there.';
    else if (roll.signed === false) sub = 'Sign in on Pulsebox to roll for a Pulse Token';
    else if (roll.busy) { sub = 'Rolling for a Pulse Token…'; subC = LIME; }
    else if (rollReady()) { sub = 'PULSE ROLL READY: open any chest'; subC = LIME; }
    else { const left = (S.next || 0) - nowMs(); sub = 'Next Pulse roll in ' + mmss(Math.max(0, left)); prog = 1 - cl(left / 45000, 0, 1); }
    c.font = `15px ${FONT}`; const sw = Math.max(260, c.measureText(sub).width + 30);
    pill(c, cx - sw / 2, T + 52, sw, 28, rollReady() ? `rgba(60,90,10,${.6 + .2 * Math.sin(t * 5)})` : 'rgba(8,16,26,.62)', rollReady() ? LIME : null);
    if (prog >= 0) { c.save(); rr(c, cx - sw / 2, T + 52, sw, 28, 14); c.clip(); c.fillStyle = 'rgba(198,255,61,.16)'; c.fillRect(cx - sw / 2, T + 52, sw * prog, 28); c.restore(); }
    c.textAlign = 'center'; c.fillStyle = subC; c.fillText(sub, cx, T + 67);
    // recent finds
    const B = Math.min(v.y1, 720) - 16, n = ticker.length;
    if (n) {
      const tw = n * 46 + 14; pill(c, cx - tw / 2, B - 50, tw, 50, 'rgba(8,16,26,.55)');
      ticker.forEach((tk, i) => {
        const ix = cx - tw / 2 + 30 + i * 46, iy = B - 25, pop = back(Math.min(1, tk.t * 4)), col = TIERS[tk.it.t].c;
        c.fillStyle = col; c.globalAlpha = .28; c.beginPath(); c.arc(ix, iy, 19, 0, TAU); c.fill(); c.globalAlpha = 1;
        c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(ix, iy, 19, 0, TAU); c.stroke();
        const s = 34 * pop; c.drawImage(ICONS[tk.it.id], ix - s / 2, iy - s / 2, s, s);
      });
    }
    if (scared > 0) {
      c.font = `26px ${FONT}`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.5)';
      const m = `The chests are hiding… ${Math.ceil(scared)}`; c.strokeText(m, 640, 400); c.fillStyle = '#ffffff'; c.fillText(m, 640, 400);
    }
  }
  function dim(c, a) { const v = K.view; c.fillStyle = `rgba(4,8,14,${a})`; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
  function drawReveal(c, r, t) {
    const tr = TIERS[r.it.t], k = r.t, inA = ease(Math.min(1, k * 4)), out = r.max - k < .3 ? (r.max - k) / .3 : 1, a = inA * out;
    c.save(); c.globalAlpha = a; dim(c, .62);
    c.translate(640, 330);
    c.save(); c.rotate(t * .5); c.globalCompositeOperation = 'lighter';
    const rg = c.createRadialGradient(0, 0, 20, 0, 0, 360); rg.addColorStop(0, tr.c); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.globalAlpha = a * .45;
    for (let i = 0; i < 18; i++) { const b = i * TAU / 18; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 360, b, b + .07); c.closePath(); c.fill(); }
    c.globalAlpha = a * .5; c.drawImage(GLOW, -170, -170, 340, 340); c.restore();
    c.globalAlpha = a;
    const s = 150 * back(Math.min(1, k * 2.5)); c.drawImage(ICONS[r.it.id], -s / 2, -s / 2 - 20, s, s);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.6)';
    c.font = `58px ${FONT}`; const big = tr.n.toUpperCase() + '!'; c.strokeText(big, 0, -150); c.fillStyle = tr.c; c.fillText(big, 0, -150);
    c.font = `40px ${FONT}`; c.strokeText(r.it.name, 0, 100); c.fillStyle = '#ffffff'; c.fillText(r.it.name, 0, 100);
    c.font = `22px ${FONT}`; c.lineWidth = 5;
    const line = `1 in ${r.it.odds.toLocaleString()}   ·   +${r.gain} coins${r.isNew ? '   ·   NEW!' : ''}`; c.strokeText(line, 0, 142); c.fillStyle = '#ffe27a'; c.fillText(line, 0, 142);
    c.font = `18px ${FONT}`; c.strokeText(r.it.say, 0, 174); c.fillStyle = '#cfe0ee'; c.fillText(r.it.say, 0, 174);
    c.restore();
  }
  function drawTokenShow(c, s, t) {
    const k = s.t, v = K.view;
    dim(c, Math.min(.92, k * 1.2));
    c.save(); c.translate(640, 320);
    if (k > .8) {
      const bk = Math.min(1, (k - .8) / .4);
      c.globalCompositeOperation = 'lighter';
      const bg = c.createLinearGradient(0, v.y0 - 320, 0, 0); bg.addColorStop(0, 'rgba(198,255,61,0)'); bg.addColorStop(1, 'rgba(198,255,61,.65)');
      c.globalAlpha = bk * (k < 2 ? 1 : .45); c.fillStyle = bg; const bw = 60 + 120 * bk; c.fillRect(-bw / 2, v.y0 - 320, bw, 320 - v.y0);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (k > 1.1) {
      const p = back(Math.min(1, (k - 1.1) / .7)), size = 170 * p;
      if (Math.floor(k * 10) !== Math.floor((k - 1 / 60) * 10) && k < 1.3) { K.shake(14); K.flash(LIME, .6); }
      for (let i = 0; i < 3; i++) { const rk = ((k - 1.1) * .7 + i / 3) % 1; c.globalAlpha = (1 - rk) * .6; c.strokeStyle = i % 2 ? CYAN : LIME; c.lineWidth = 3; rr(c, -size * (1 + rk * 1.6) / 2, -size * (1 + rk * 1.6) / 2, size * (1 + rk * 1.6), size * (1 + rk * 1.6), size * .3); c.stroke(); }
      c.globalAlpha = 1; drawToken(c, 0, 0, Math.max(1, size), t, { spin: 1.1 });
    }
    if (k > 1.9) {
      const a = ease((k - 1.9) / .5); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,.7)';
      c.font = `78px ${FONT}`; c.strokeText('PULSE TOKEN', 0, -200); c.fillStyle = LIME; c.fillText('PULSE TOKEN', 0, -200);
      c.font = `30px ${FONT}`; c.lineWidth = 6; const l1 = `#${s.n} of only 2 in the whole world`; c.strokeText(l1, 0, 175); c.fillStyle = '#ffffff'; c.fillText(l1, 0, 175);
      c.font = `24px ${FONT}`; c.strokeText('It is yours. Forever. Your name is on its pedestal.', 0, 215); c.fillStyle = '#e9ffb0'; c.fillText('It is yours. Forever. Your name is on its pedestal.', 0, 215);
      if (roll.noName) { c.font = `20px ${FONT}`; c.lineWidth = 5; const l3 = 'Pick a username on the Pulsebox leaderboard to put your name on it.'; c.strokeText(l3, 0, 250); c.fillStyle = '#29e0ff'; c.fillText(l3, 0, 250); }
      if (k > 4) { c.globalAlpha = .6 + .4 * Math.sin(t * 4); c.font = `18px ${FONT}`; c.fillStyle = '#cfe0ee'; c.fillText('tap to continue', 0, roll.noName ? 290 : 260); }
    }
    c.restore();
  }
  function tokenSound() {
    K.sfx(55, 1.4, 'sawtooth', .08, 40); K.noise(1, .08, 200);
    setTimeout(() => { K.sfx(110, 1.2, 'sine', .2, -40); K.noise(.6, .2, 600); K.chime(523, [0, 4, 7, 12, 16, 19, 24, 28, 31]); }, 1100);
    setTimeout(() => K.chime(784, [0, 4, 7, 12, 16, 19, 24]), 1900);
  }
  let poseMode = false;
  GAME.pose = () => {
    init(); chests = []; poseMode = true;
    const put = (x, y, id, st) => chests.push({ x, y, ch: CHESTS.find(c => c.id === id), st, t: st === 'opened' ? .2 : .2, life: 99, seed: x, item: ITEMS[9] });
    put(380, 420, 'wood', 'idle'); put(860, 380, 'gold', 'idle'); put(560, 560, 'prism', 'idle'); put(1010, 600, 'crystal', 'idle');
  };

  /* ---------- shop and collection (page elements over the canvas) ---------- */
  let ui = null, panelKind = '';
  const panelOpen = () => !!(ui && !ui.panel.hidden);
  function buildUI() {
    const st = document.createElement('style');
    st.textContent = `
#pcBtns{position:fixed;top:max(14px,env(safe-area-inset-top));right:62px;display:flex;gap:8px;z-index:5}
#pcBtns button{font:20px ${FONT};color:#0a0c12;background:${LIME};border:0;border-radius:14px;padding:9px 16px;cursor:pointer;box-shadow:0 4px 0 #6f9a12,0 0 18px rgba(198,255,61,.35)}
#pcBtns button.b2{background:#29e0ff;box-shadow:0 4px 0 #128aa0,0 0 18px rgba(41,224,255,.3)}
#pcBtns button:active{transform:translateY(3px);box-shadow:0 1px 0 #6f9a12}
#pcBtns b{font-weight:400;opacity:.7;margin-left:4px}
#pcPanel{position:fixed;inset:0;z-index:6;display:grid;place-items:center;background:rgba(3,8,14,.6);backdrop-filter:blur(3px)}
#pcPanel[hidden]{display:none}
.pc-card{width:min(760px,94vw);max-height:88vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#14202c,#0c141d);border:2px solid rgba(198,255,61,.45);border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.6);color:#e8f0f6;font-family:Nunito,system-ui,sans-serif;overflow:hidden}
.pc-head{display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid rgba(255,255,255,.08)}
.pc-head h2{margin:0;font:32px ${FONT};color:${LIME};flex:1;letter-spacing:.02em}
.pc-coins{font:22px ${FONT};color:#ffe27a}
.pc-x{font:22px ${FONT};width:42px;height:42px;border-radius:12px;border:0;background:rgba(255,255,255,.1);color:#fff;cursor:pointer}
#pcBody{overflow:auto;padding:14px 18px 18px}
.pc-up{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;padding:12px;border-radius:16px;background:rgba(255,255,255,.05);margin-bottom:10px}
.pc-up .ic{font-size:34px;text-align:center}
.pc-up h3{margin:0;font:21px ${FONT};color:#fff}
.pc-up p{margin:2px 0 6px;color:#a9bccb;font-size:14px;font-weight:700}
.pips{display:flex;gap:4px}.pips i{width:18px;height:7px;border-radius:4px;background:rgba(255,255,255,.14)}.pips i.on{background:${LIME};box-shadow:0 0 8px rgba(198,255,61,.6)}
.pc-buy{font:19px ${FONT};border:0;border-radius:12px;padding:10px 14px;min-width:110px;cursor:pointer;background:#ffd23f;color:#3a2600;box-shadow:0 4px 0 #b8860b}
.pc-buy[disabled]{background:#3a4652;color:#8796a3;box-shadow:none;cursor:default}
.pc-note{color:#8fa3b3;font-size:13px;font-weight:700;margin:6px 2px 0;line-height:1.5}
.pc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px}
.pc-it{position:relative;border-radius:16px;padding:10px 8px 10px;text-align:center;background:rgba(255,255,255,.05);border:2px solid var(--c);box-shadow:inset 0 0 22px color-mix(in srgb,var(--c) 22%,transparent)}
.pc-it .e{font-size:44px;line-height:1.15;height:52px}
.pc-it.no .e{filter:brightness(0) opacity(.35)}
.pc-it h4{margin:4px 0 0;font:16px ${FONT};color:var(--c)}
.pc-it small{display:block;color:#a9bccb;font-weight:800;font-size:12px}
.pc-it .n{position:absolute;top:6px;right:8px;font:14px ${FONT};color:#fff;opacity:.8}
.pc-tok{grid-column:1/-1;display:grid;grid-template-columns:120px 1fr;gap:14px;align-items:center;border-radius:18px;padding:12px;background:radial-gradient(circle at 20% 50%,rgba(198,255,61,.18),rgba(255,255,255,.03) 60%);border:2px solid ${LIME}}
.pc-tok h4{margin:0;font:26px ${FONT};color:${LIME}}
.pc-tok p{margin:4px 0 0;color:#cfe0ee;font-weight:700;font-size:14px;line-height:1.5}
@media (max-width:560px){#pcBtns{right:56px;top:auto;bottom:max(14px,env(safe-area-inset-bottom))}#pcBtns button{font-size:17px;padding:8px 12px}}`;
    document.head.appendChild(st);
    document.body.insertAdjacentHTML('beforeend', `<div id="pcBtns" hidden><button id="pcShop">🛒 Shop</button><button id="pcBook" class="b2">📖 Collection<b id="pcBookN"></b></button></div>
<div id="pcPanel" hidden><div class="pc-card"><div class="pc-head"><h2 id="pcTitle"></h2><span class="pc-coins" id="pcCoins"></span><button class="pc-x" id="pcX" aria-label="Close">✕</button></div><div id="pcBody"></div></div></div>`);
    ui = { btns: document.getElementById('pcBtns'), panel: document.getElementById('pcPanel'), body: document.getElementById('pcBody'), title: document.getElementById('pcTitle'), coins: document.getElementById('pcCoins'), bookN: document.getElementById('pcBookN') };
    document.getElementById('pcShop').onclick = () => openPanel('shop');
    document.getElementById('pcBook').onclick = () => openPanel('book');
    document.getElementById('pcX').onclick = closePanel;
    ui.panel.addEventListener('pointerdown', e => { if (e.target === ui.panel) closePanel(); });
  }
  function syncButtons() { if (ui) { const show = K.state === 'play' && !K.bot && !tokenShow; if (ui.btns.hidden === show) ui.btns.hidden = !show; } }
  function openPanel(kind) { if (!ui || K.bot) return; panelKind = kind; ui.panel.hidden = false; K.audio(); K.sfx(520, .06, 'triangle', .06); renderPanel(); }
  function closePanel() { if (ui) ui.panel.hidden = true; }
  function refreshUI() {
    if (!ui || !S) return;
    ui.bookN.textContent = ' ' + ITEMS.filter(i => S.inv[i.id]).length + '/' + ITEMS.length;
    if (panelOpen()) renderPanel();
  }
  function tokenCard() {
    const own = world.owners.map(o => `#${o.n}: <b style="color:${LIME}">${esc(o.name)}</b>`).join('<br>');
    const status = S.token ? `You found Pulse Token #${S.token}. One of only two that will ever exist.` : world.left === 0 ? 'Both are claimed. Gone forever.' : world.left === null ? 'Only two will ever exist.' : `${world.left} of 2 still out there. Each chest you open while your Pulse roll is ready has a tiny chance.`;
    return `<div class="pc-tok"><canvas id="pcTokCv" width="240" height="240" style="width:120px;height:120px"></canvas><div><h4>PULSE TOKEN</h4><p>${status}</p><p style="color:#8fa3b3">Rolled by the Pulsebox server: one roll every 45 seconds per account at most, the same for everyone. Upgrades do not change it.</p>${own ? `<p>${own}</p>` : ''}</div></div>`;
  }
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  let tokCvRaf = 0;
  function renderPanel() {
    ui.coins.innerHTML = '🪙 ' + fmt(K.save.coins);
    if (panelKind === 'shop') {
      ui.title.textContent = 'Shop';
      ui.body.innerHTML = UPS.map(u => {
        const l = S.up[u.id], max = u.cost.length, cost = u.cost[l];
        return `<div class="pc-up"><div class="ic">${u.icon}</div><div><h3>${u.name}</h3><p>${u.what}</p><div class="pips">${u.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
<button class="pc-buy" data-u="${u.id}" ${l >= max || K.save.coins < cost ? 'disabled' : ''}>${l >= max ? 'MAX' : '🪙 ' + fmt(cost)}</button></div>`;
      }).join('') + `<p class="pc-note">Upgrades bring more chests, never better Pulse Token odds: a Pulse roll comes at most once every 45 seconds for everyone.</p>`;
      ui.body.querySelectorAll('.pc-buy').forEach(b => b.onclick = () => {
        const u = UPS.find(x => x.id === b.dataset.u), l = S.up[u.id], cost = u.cost[l];
        if (l >= u.cost.length || K.save.coins < cost) return;
        K.save.coins -= cost; S.up[u.id]++; K.persist(); K.chime(660, [0, 4, 7, 12]); renderPanel();
      });
    } else {
      ui.title.textContent = 'Collection';
      ui.body.innerHTML = `<div class="pc-grid">${BYODDS.map(it => {
        const n = S.inv[it.id] || 0, col = TIERS[it.t].c;
        return `<div class="pc-it ${n ? '' : 'no'}" style="--c:${n ? col : '#3a4652'}">${n ? `<span class="n">×${fmt(n)}</span>` : ''}<div class="e">${it.e}</div><h4>${n ? it.name : '???'}</h4><small>${TIERS[it.t].n} · 1 in ${it.odds.toLocaleString()}</small><small style="color:#ffe27a">🪙 ${sellOf(it)}</small></div>`;
      }).join('')}${tokenCard()}</div><p class="pc-note">Chests: Wooden (1 roll), Iron (best of 2), Gold (best of 4), Crystal (best of 10), Prism (best of 30).</p>`;
      const cv2 = document.getElementById('pcTokCv');
      if (cv2) {
        cancelAnimationFrame(tokCvRaf);
        const c = cv2.getContext('2d'), loop = () => { if (!panelOpen() || !cv2.isConnected) return; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 240, 240); c.setTransform(2, 0, 0, 2, 0, 0); drawToken(c, 60, 60, 52, performance.now() / 1000); tokCvRaf = requestAnimationFrame(loop); };
        loop();
      }
    }
  }
})();
