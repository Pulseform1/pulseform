/* Pulse Chests: you stand on a sunny beach and chests burst up out of the sand, near and far. Click one before it
   burrows away, watch it blow open and see what you got: an Old Boot (1 in 2) most of the time, a Ringed Planet
   (1 in 250,000) almost never. Prizes sell for coins, coins buy quicker chests, more at once and luckier ones.
   And then there are the WORLD PRIZES, limited for good and rolled on the Pulsebox server (pulse-token.js):
     2 Pulse Tokens, the rarest thing in Pulsebox;
     5 Update Tickets (one update to the winner's favourite game) and 5 Wish Tickets (any one thing in any game).
   A world-prize roll comes at most once every 45 s per account, whatever you have bought, so the shop never buys odds.
   Chests appear in random places at random times and need a real click, so a recorded mouse macro finds sand.
   Parts: prizes and chests, the beach (painted once, seen from the ground), the token and ticket art, chests, crabs,
   effects, HUD, shop and collection, the server. */
const GAME = {
  id: 'pulse-chests', title: 'Pulse Chests', tagline: 'Chests burst out of the sand. Some prizes exist only 2 or 5 times in the world.',
  font: 'Lilita One', accent: '#c6ff3d', accent2: '#29e0ff', bg: '#3d8fe0', noSkins: true, noHud: true, scoreLabel: 'Chests opened', maxDpr: 1.5,
  how: [
    'Chests burst out of the sand, near and far. Click or tap one before it burrows back down.',
    'Every prize sells for coins. Spend them in the SHOP: chests sooner, up to three at once, luckier chests.',
    'Fill your COLLECTION: 26 prizes, from the 1 in 2 Old Boot to the 1 in 250,000 Ringed Planet.',
    'Signed in, your PULSE ROLL also tries for the world prizes: 2 Pulse Tokens, 5 Update Tickets and 5 Wish Tickets. Once they are found, they are gone forever.',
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
    common: { n: 'Common', c: '#d6dce6', r: 0 }, uncommon: { n: 'Uncommon', c: '#5be37a', r: 1 }, rare: { n: 'Rare', c: '#3fa9ff', r: 2 },
    epic: { n: 'Epic', c: '#b46bff', r: 3 }, legendary: { n: 'Legendary', c: '#ffb02e', r: 4 }, mythic: { n: 'Mythic', c: '#ff5fd2', r: 5 },
  };
  // odds are "1 in N" for each chest roll. The Coin Pile is whatever is left over.
  const ITEMS = [
    { id: 'boot', name: 'Old Boot', e: '🥾', odds: 2, v: 1, t: 'common', say: 'Smells like adventure.' },
    { id: 'shell', name: 'Seashell', e: '🐚', odds: 7, v: 2, t: 'common', say: 'You can hear the sea. You are at the sea.' },
    { id: 'sock', name: 'Soggy Sock', e: '🧦', odds: 12, v: 3, t: 'common', say: 'Where is the other one?' },
    { id: 'pebble', name: 'Shiny Pebble', e: '🪨', odds: 16, v: 3, t: 'common', say: 'Very shiny. Still a pebble.' },
    { id: 'pile', name: 'Coin Pile', e: '🪙', odds: 0, v: 8, t: 'uncommon', say: 'Somebody saved these.' },
    { id: 'key', name: 'Rusty Key', e: '🗝️', odds: 25, v: 5, t: 'uncommon', say: 'Opens something, somewhere.' },
    { id: 'duck', name: 'Rubber Duck', e: '🦆', odds: 35, v: 7, t: 'uncommon', say: 'Squeak.' },
    { id: 'crab', name: 'Hermit Crab', e: '🦀', odds: 45, v: 9, t: 'uncommon', say: 'It moved in. It pays no rent.' },
    { id: 'orb', name: 'Fortune Orb', e: '🔮', odds: 60, v: 12, t: 'uncommon', say: 'It says: open more chests.' },
    { id: 'compass', name: 'Brass Compass', e: '🧭', odds: 80, v: 18, t: 'rare', say: 'Always points at the next chest. Probably.' },
    { id: 'ring', name: 'Silver Ring', e: '💍', odds: 110, v: 25, t: 'rare', say: 'Someone is missing this.' },
    { id: 'clover', name: 'Four-Leaf Clover', e: '🍀', odds: 160, v: 40, t: 'rare', say: 'Luck, pressed flat.' },
    { id: 'map', name: 'Treasure Map', e: '🗺️', odds: 220, v: 55, t: 'rare', say: 'X marks this exact beach.' },
    { id: 'pearl', name: 'Giant Pearl', e: '🦪', odds: 350, v: 90, t: 'epic', say: 'The oyster wants it back.' },
    { id: 'cup', name: 'Golden Cup', e: '🏆', odds: 500, v: 130, t: 'epic', say: 'For winning at chests.' },
    { id: 'scope', name: 'Captain\'s Spyglass', e: '🔭', odds: 750, v: 200, t: 'epic', say: 'You can see a chest from here.' },
    { id: 'gem', name: 'Giant Diamond', e: '💎', odds: 1200, v: 350, t: 'epic', say: 'Heavier than it looks.' },
    { id: 'blade', name: 'Pirate Cutlass', e: '🗡️', odds: 2000, v: 600, t: 'legendary', say: 'Rusty, but very dramatic.' },
    { id: 'dragon', name: 'Dragon Charm', e: '🐉', odds: 3500, v: 1000, t: 'legendary', say: 'Warm to the touch.' },
    { id: 'crown', name: 'Lost Crown', e: '👑', odds: 6000, v: 1800, t: 'legendary', say: 'The beach had a king once.' },
    { id: 'trident', name: 'Sea King\'s Trident', e: '🔱', odds: 10000, v: 3000, t: 'legendary', say: 'The waves listen to it.' },
    { id: 'unicorn', name: 'Unicorn Figurine', e: '🦄', odds: 18000, v: 5000, t: 'mythic', say: 'Nobody believes you found it.' },
    { id: 'star', name: 'Star Shard', e: '🌟', odds: 30000, v: 9000, t: 'mythic', say: 'It fell from the sky. Into a chest.' },
    { id: 'moon', name: 'Moon Crystal', e: '🌙', odds: 50000, v: 15000, t: 'mythic', say: 'It glows a little at night.' },
    { id: 'comet', name: 'Comet Core', e: '☄️', odds: 100000, v: 30000, t: 'mythic', say: 'Still humming from space.' },
    { id: 'planet', name: 'Ringed Planet', e: '🪐', odds: 250000, v: 80000, t: 'mythic', say: 'A whole tiny planet. In a chest. On a beach.' },
  ];
  {
    let p = 0; for (const it of ITEMS) if (it.odds) p += 1 / it.odds;
    const pile = ITEMS.find(i => i.id === 'pile'); pile.p = 1 - p; pile.odds = Math.round(1 / pile.p);
    for (const it of ITEMS) { if (it.id !== 'pile') it.p = 1 / it.odds; it.rank = TIERS[it.t].r * 100 + Math.log10(it.odds); }
  }
  // the world prizes (the server rolls them; these are just for showing)
  const WORLD = {
    token: { name: 'Pulse Token', total: 2, what: 'The rarest thing in Pulsebox. Your name goes on its pedestal on the home page, forever.' },
    update: { name: 'Update Ticket', total: 5, what: 'One update to your favourite Pulsebox game. You say what it is.' },
    wish: { name: 'Wish Ticket', total: 5, what: 'Any one thing you want added to any Pulsebox game.' },
  };
  const BYODDS = ITEMS.slice().sort((a, b) => a.odds - b.odds);
  const RAREFIRST = ITEMS.slice().sort((a, b) => b.odds - a.odds);
  function rollItem() {
    let r = Math.random();
    for (const it of RAREFIRST) { if (r < it.p) return it; r -= it.p; }
    return ITEMS[0];
  }
  // a chest rolls `rolls` times and keeps the rarest
  function chestPrize(ch, extra = 0) { let best = null; for (let i = 0; i < ch.rolls + extra; i++) { const it = rollItem(); if (!best || it.rank > best.rank) best = it; } return best; }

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
    S = sv.pc = Object.assign({ inv: {}, first: {}, up: {}, opened: 0, earned: 0, next: 0, token: 0, won: {}, sent: {}, log: [], crabs: 0, lvl: 1, xp: 0, rushM: 0, picks: 0, xs: 0, goals: null }, sv.pc || {});
    for (const u of UPS) S.up[u.id] = S.up[u.id] || 0;
    if (S.token && !S.won.token) S.won.token = S.token;
  }
  const lvl = id => (K.bot ? (id === 'twin' ? 1 : id === 'speed' ? 3 : id === 'luck' ? 3 : 0) : S.up[id] || 0);
  const maxOut = () => rush.on ? 3 : 1 + lvl('twin');
  const lifeOf = () => rush.on ? 4.5 : 9 + 3 * lvl('linger');
  function pickChest() {
    const m = 1 + .25 * lvl('luck');
    const ws = CHESTS.map((c, i) => i ? c.w * m : c.w), tot = ws.reduce((a, b) => a + b, 0);
    let r = Math.random() * tot; for (let i = 0; i < CHESTS.length; i++) { if (r < ws[i]) return CHESTS[i]; r -= ws[i]; }
    return CHESTS[0];
  }
  const sellOf = it => Math.round(it.v * (1 + .15 * lvl('haggle')));

  /* ---------- the beach, seen standing on the sand ---------- */
  // a point on the sand at depth z (1 = at your feet) is at screen height HOR + F / z; things there are drawn at 1.25 / z
  const HOR = 236, F = 470, ZS = 8, SHORE = HOR + F / ZS;
  const zOfY = y => F / Math.max(1, y - HOR), kOfY = y => 1.25 * (y - HOR) / F;
  const LX = -320, LY = -200, LW = 1920, LH = 1120;
  const POOLS = [[300, 468, 1], [948, 566, 1.15], [170, 650, 1.3], [1030, 430, .8], [560, 628, .9]];
  const SHRINE = { x: 640, y: 384 }, SUN = { x: 1010, y: 104 };
  function mkNoise(seed) {
    const P = new Float32Array(256 * 256); let s = seed;
    for (let i = 0; i < P.length; i++) { s = (s * 16807) % 2147483647; P[i] = s / 2147483647; }
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const at = (a, b) => P[((b & 255) << 8) | (a & 255)];
      return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
    };
  }
  function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  let landAt = 0, LAND = null, BS = 1, GLOW = null, SHADE = null, PUFF = null, CLOUD = null, ICONS = {}, SPR = {}, DECOR = [];
  const wantBS = () => cl(Math.round(Math.min(1.5, window.devicePixelRatio || 1) * Math.min(innerWidth / 1280, innerHeight / 720) * 4) / 4, .75, 1.5);
  function buildArt() {
    GLOW = document.createElement('canvas'); GLOW.width = GLOW.height = 128;
    { const gc = GLOW.getContext('2d'), gr = gc.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(220,255,140,.95)'); gr.addColorStop(.35, 'rgba(198,255,61,.45)'); gr.addColorStop(.7, 'rgba(41,224,255,.12)'); gr.addColorStop(1, 'rgba(41,224,255,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, 128, 128); }
    SHADE = document.createElement('canvas'); SHADE.width = SHADE.height = 64;
    { const gc = SHADE.getContext('2d'), gr = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(70,50,25,.22)'); gr.addColorStop(1, 'rgba(70,50,25,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, 64, 64); }
    PUFF = document.createElement('canvas'); PUFF.width = PUFF.height = 64;
    { const gc = PUFF.getContext('2d'), gr = gc.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(250,236,200,.9)'); gr.addColorStop(.6, 'rgba(240,220,175,.45)'); gr.addColorStop(1, 'rgba(240,220,175,0)'); gc.fillStyle = gr; gc.fillRect(0, 0, 64, 64); }
    CLOUD = document.createElement('canvas'); CLOUD.width = 320; CLOUD.height = 120;
    { const gc = CLOUD.getContext('2d');
      for (const [x, y, r, a] of [[80, 78, 38, .9], [130, 60, 50, 1], [190, 66, 44, 1], [240, 82, 32, .9], [160, 88, 46, 1]]) {
        const gr = gc.createRadialGradient(x, y - r * .3, 2, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(.75, `rgba(255,255,255,${a * .85})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        gc.fillStyle = gr; gc.beginPath(); gc.arc(x, y, r, 0, TAU); gc.fill();
      }
      gc.globalCompositeOperation = 'source-atop'; const sh = gc.createLinearGradient(0, 40, 0, 120); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(150,175,205,.45)'); gc.fillStyle = sh; gc.fillRect(0, 0, 320, 120); }
    for (const it of ITEMS) ICONS[it.id] = makeIcon(it.e, 96);
    for (const ch of CHESTS) { SPR[ch.id] = makeChest(ch, false); SPR[ch.id + '_o'] = makeChest(ch, true); }
    // things lying on the sand (painted into the beach), placed once
    const R = rng(777);
    for (let i = 0; i < 70; i++) {
      const y = 300 + Math.pow(R(), 1.4) * 600, x = LX + R() * LW, kind = R();
      DECOR.push({ x, y, kind: kind < .6 ? 'shell' : 'pebble', r: R(), h: R() });
    }
    DECOR.sort((a, b) => a.y - b.y);
  }
  function paintLand() {
    BS = wantBS();
    const n1 = mkNoise(7), n2 = mkNoise(31), n3 = mkNoise(53);
    LAND = document.createElement('canvas'); LAND.width = Math.round(LW * BS); LAND.height = Math.round(LH * BS);
    const c = LAND.getContext('2d', { alpha: false }); c.scale(BS, BS); c.translate(-LX, -LY);
    // sky
    const sk = c.createLinearGradient(0, LY, 0, HOR); sk.addColorStop(0, '#2f7fd6'); sk.addColorStop(.55, '#7cc0f2'); sk.addColorStop(.9, '#d9efff'); sk.addColorStop(1, '#ffe9c8');
    c.fillStyle = sk; c.fillRect(LX, LY, LW, HOR - LY + 1);
    { const sg = c.createRadialGradient(SUN.x, SUN.y, 10, SUN.x, SUN.y, 260); sg.addColorStop(0, 'rgba(255,250,220,.95)'); sg.addColorStop(.12, 'rgba(255,240,190,.65)'); sg.addColorStop(.4, 'rgba(255,230,170,.18)'); sg.addColorStop(1, 'rgba(255,230,170,0)');
      c.fillStyle = sg; c.fillRect(SUN.x - 260, SUN.y - 260, 520, 520); c.fillStyle = '#fffbe8'; c.beginPath(); c.arc(SUN.x, SUN.y, 30, 0, TAU); c.fill(); }
    // far islands on the horizon
    c.fillStyle = 'rgba(70,130,140,.55)';
    for (const [x, w, h] of [[150, 220, 18], [300, 120, 10], [1240, 260, 22], [-120, 200, 14]]) { c.beginPath(); c.moveTo(x - w / 2, HOR); c.quadraticCurveTo(x - w * .2, HOR - h * 1.6, x, HOR - h); c.quadraticCurveTo(x + w * .25, HOR - h * 1.4, x + w / 2, HOR); c.fill(); }
    // the sea
    const sea = c.createLinearGradient(0, HOR, 0, SHORE); sea.addColorStop(0, '#6fb6dc'); sea.addColorStop(.35, '#2b8fc0'); sea.addColorStop(.8, '#1fb0bf'); sea.addColorStop(1, '#6fe0d4');
    c.fillStyle = sea; c.fillRect(LX, HOR, LW, SHORE - HOR + 2);
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 1;
    for (let y = HOR + 3; y < SHORE; y += 2 + (y - HOR) * .18) { c.beginPath(); c.moveTo(LX, y); c.lineTo(LX + LW, y); c.stroke(); }
    // the sand, worked out pixel by pixel at half size: grain, ripples that shrink into the distance, wet sand by the sea
    const hw = LW / 2, y0 = Math.floor(SHORE), hh = Math.ceil((LY + LH - y0) / 2), low = document.createElement('canvas'); low.width = hw; low.height = hh;
    const lg = low.getContext('2d'), img = lg.createImageData(hw, hh), D = img.data;
    for (let j = 0; j < hh; j++) {
      const y = y0 + j * 2 + 1, z = zOfY(y), fade = cl(1.7 - z * .3, 0, 1), wet = cl((z - 6.1) / 1.4, 0, 1), haze = cl((z - 2.5) / 9, 0, .4);
      for (let i = 0; i < hw; i++) {
        const x = LX + i * 2 + 1, gx = (x - 640) * z / F, o = (j * hw + i) * 4;
        const n = n1(gx * 1.1 + 40, z * 1.1) * .65 + n2(gx * 5 + 9, z * 5) * .35;
        const rp = Math.sin(z * 10 + gx * 1.4 + n3(gx * .6, z * .6) * 7);
        const crest = rp > .6 ? (rp - .6) * 2.5 : 0;
        let r = 238 + (n - .5) * 30 + rp * fade * 8 + crest * fade * 10, g = 214 + (n - .5) * 28 + rp * fade * 7 + crest * fade * 9, b = 160 + (n - .5) * 20 + rp * fade * 5 + crest * fade * 6;
        const sp = n2(gx * 30, z * 30); if (sp > .86 && z < 4) { r += 18; g += 18; b += 16; }
        if (sp < .1 && z < 4) { r -= 22; g -= 22; b -= 18; }
        r -= 46 * wet; g -= 40 * wet; b -= 22 * wet;
        r += (246 - r) * haze; g += (232 - g) * haze; b += (204 - b) * haze;
        D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = 255;
      }
    }
    lg.putImageData(img, 0, 0);
    c.imageSmoothingEnabled = true; c.drawImage(low, LX, y0, LW, hh * 2);
    // a shine on the wet sand under the sun
    { const sh = c.createRadialGradient(SUN.x, SHORE + 8, 4, SUN.x, SHORE + 8, 220); sh.addColorStop(0, 'rgba(255,250,225,.55)'); sh.addColorStop(1, 'rgba(255,250,225,0)'); c.save(); c.translate(SUN.x, SHORE + 8); c.scale(1, .14); c.translate(-SUN.x, -(SHORE + 8)); c.fillStyle = sh; c.fillRect(SUN.x - 220, SHORE - 212, 440, 440); c.restore(); }
    // footprints wandering off towards the sea
    for (let s = 0; s < 34; s++) {
      const z = 1.05 + s * .17, y = HOR + F / z, k = kOfY(y), wob = Math.sin(s * .35) * 60 - 180 + s * 4, x = 640 + wob * k * 1.6 + (s % 2 ? 9 : -9) * k * 1.6;
      c.save(); c.translate(x, y); c.scale(k, k * .45);
      c.fillStyle = 'rgba(150,110,60,.22)'; c.beginPath(); c.ellipse(0, 0, 9, 16, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,245,215,.35)'; c.beginPath(); c.ellipse(1.5, 2.5, 7, 13, 0, 0, Math.PI); c.fill(); c.restore();
    }
    for (const [px, py, ps] of POOLS) {
      const k = kOfY(py), rx = 72 * k * ps, ry = 13 * k * ps;
      c.fillStyle = 'rgba(150,115,65,.35)'; c.beginPath(); c.ellipse(px, py + 2 * k, rx + 8 * k, ry + 4 * k, 0, 0, TAU); c.fill();
      const pg = c.createLinearGradient(0, py - ry, 0, py + ry); pg.addColorStop(0, '#a9dcf2'); pg.addColorStop(.6, '#62b9d6'); pg.addColorStop(1, '#4aa3c2');
      c.fillStyle = pg; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(px - rx * .25, py - ry * .35, rx * .35, ry * .18, 0, 0, TAU); c.fill();
    }
    for (const d of DECOR) drawDecor(c, d);
    drawShrine(c);
    // a soft darkening at the bottom corners, where you stand
    const vg = c.createRadialGradient(640, 420, 300, 640, 470, 900); vg.addColorStop(0, 'rgba(60,40,10,0)'); vg.addColorStop(1, 'rgba(60,40,10,.28)');
    c.fillStyle = vg; c.fillRect(LX, SHORE, LW, LY + LH - SHORE);
    landAt = performance.now();
  }
  function drawDecor(c, d) {
    const k = kOfY(d.y); if (d.y < SHORE + 6) return;
    if (Math.abs(d.x - SHRINE.x) < 230 && Math.abs(d.y - SHRINE.y) < 60) return;
    if (POOLS.some(([px, py, ps]) => Math.abs(d.x - px) < 90 * kOfY(py) * ps && Math.abs(d.y - py) < 24 * kOfY(py) * ps)) return;
    c.save(); c.translate(d.x, d.y); c.scale(k, k);
    if (d.kind === 'shell') {
      const col = ['#ffd3dc', '#fff1dc', '#ffc9a8', '#f4e1ff'][Math.floor(d.h * 4)];
      c.rotate((d.r - .5) * 1.2); c.fillStyle = 'rgba(120,90,50,.25)'; c.beginPath(); c.ellipse(2, 3, 11, 5, 0, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(0, 4); c.arc(0, 4, 11, Math.PI * 1.08, Math.PI * 1.92); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(170,110,90,.5)'; c.lineWidth = 1; for (let a = -.8; a <= .81; a += .4) { c.beginPath(); c.moveTo(0, 4); c.lineTo(Math.sin(a) * 10, 4 - Math.cos(a) * 10); c.stroke(); }
    } else if (d.kind === 'pebble') {
      c.fillStyle = 'rgba(110,85,50,.25)'; c.beginPath(); c.ellipse(2, 2, 9, 4, 0, 0, TAU); c.fill();
      const g2 = c.createLinearGradient(0, -6, 0, 3); g2.addColorStop(0, d.h < .5 ? '#d9d4cc' : '#b9a58c'); g2.addColorStop(1, d.h < .5 ? '#8f8a83' : '#7a6650');
      c.fillStyle = g2; c.beginPath(); c.ellipse(0, -1, 8, 5, d.r, 0, TAU); c.fill();
    } else if (d.kind === 'star') {
      c.scale(1, .55); c.rotate(d.r * 6); c.fillStyle = 'rgba(120,80,40,.25)'; star5(c, 2, 4, 15, 6); c.fillStyle = d.h < .5 ? '#ff8a5c' : '#ffb347'; star5(c, 0, 0, 14, 5.5);
      c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - Math.PI / 2; c.beginPath(); c.arc(Math.cos(a) * 6, Math.sin(a) * 6, 1.4, 0, TAU); c.fill(); }
    } else if (d.kind === 'weed') {
      c.strokeStyle = '#3f6e3a'; c.lineWidth = 3; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-8 + i * 5, 0); c.quadraticCurveTo(-14 + i * 7, -6, -6 + i * 6 + Math.sin(i + d.r * 6) * 8, -3); c.stroke(); }
    } else {
      c.rotate((d.r - .5) * .6); c.fillStyle = 'rgba(110,80,40,.25)'; c.beginPath(); c.ellipse(4, 5, 34, 6, 0, 0, TAU); c.fill();
      const g2 = c.createLinearGradient(0, -6, 0, 6); g2.addColorStop(0, '#c9ab86'); g2.addColorStop(1, '#7d6146'); c.fillStyle = g2;
      c.beginPath(); c.ellipse(0, 0, 32, 6, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(80,55,30,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-26, -1); c.lineTo(24, 1); c.stroke();
    }
    c.restore();
  }
  function star5(c, x, y, R, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r : R; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }


  function drawShrine(c) {
    const { x, y } = SHRINE;
    c.save();
    c.fillStyle = 'rgba(100,70,30,.25)'; c.beginPath(); c.ellipse(x + 10, y + 10, 190, 26, 0, 0, TAU); c.fill();
    for (const [w, h, dy, col] of [[175, 24, 4, '#c9b48e'], [152, 20, -6, '#dcc9a3'], [128, 16, -14, '#eadcbd']]) {
      c.fillStyle = col; c.fillRect(x - w, y + dy - h * .2, w * 2, h * .7);
      c.beginPath(); c.ellipse(x, y + dy - h * .2, w, h * .55, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(110,85,50,.35)'; c.lineWidth = 1.5; c.stroke();
    }
    c.strokeStyle = 'rgba(198,255,61,.6)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y - 16, 104, 11, 0, 0, TAU); c.stroke();
    for (const px of [x - 62, x + 62]) {
      c.fillStyle = 'rgba(90,60,25,.25)'; c.beginPath(); c.ellipse(px + 5, y - 15, 24, 6, 0, 0, TAU); c.fill();
      const gr = c.createLinearGradient(px - 16, 0, px + 16, 0); gr.addColorStop(0, '#a99a7d'); gr.addColorStop(.45, '#f6efe0'); gr.addColorStop(1, '#998a6e');
      c.fillStyle = gr; c.fillRect(px - 13, y - 62, 26, 46);
      c.fillStyle = '#8a7b60'; c.fillRect(px - 19, y - 22, 38, 8);
      c.fillStyle = '#efe6d2'; c.fillRect(px - 19, y - 70, 38, 9);
      c.fillStyle = 'rgba(198,255,61,.85)'; c.fillRect(px - 19, y - 61, 38, 2);
      c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(px - 7, y - 58, 3, 34);
    }
    c.restore();
  }


  // where a chest may come up
  function okSpot(x, y) {
    if (Math.abs(x - SHRINE.x) < 225 && y > SHRINE.y - 40 && y < SHRINE.y + 78) return false;
    return true;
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

  /* ---------- the tickets: 5 Update Tickets and 5 Wish Tickets in the world ---------- */
  // w = width; the ticket turns like a card (spin), with a shine running across
  function drawTicket(c, x, y, w, kind, t, o = {}) {
    const h = w * .52, a = t * (o.spin ?? 1.2), sx = Math.max(.06, Math.abs(Math.cos(a))), front = Math.cos(a) >= 0, glow = o.glow ?? 1;
    const upd = kind === 'update', c0 = upd ? '#fff3a8' : '#e8c8ff', c1 = upd ? '#ffc93d' : '#a45cff', c2 = upd ? '#c98a00' : '#5e2bb0', ink = upd ? '#5a3a00' : '#2a0f55';
    c.save(); c.translate(x, y);
    if (glow > 0) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45 * glow; c.drawImage(GLOW, -w * 1.1, -w * 1.1, w * 2.2, w * 2.2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    c.rotate(-.08); c.scale(sx, 1);
    const path = () => { c.beginPath(); c.moveTo(-w / 2 + 8, -h / 2); c.lineTo(w / 2 - 8, -h / 2); c.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 8); c.lineTo(w / 2, -h * .14); c.arc(w / 2, 0, h * .14, -Math.PI / 2, Math.PI / 2, true); c.lineTo(w / 2, h / 2 - 8); c.quadraticCurveTo(w / 2, h / 2, w / 2 - 8, h / 2); c.lineTo(-w / 2 + 8, h / 2); c.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - 8); c.lineTo(-w / 2, h * .14); c.arc(-w / 2, 0, h * .14, Math.PI / 2, -Math.PI / 2, true); c.lineTo(-w / 2, -h / 2 + 8); c.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 8, -h / 2); c.closePath(); };
    const gr = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, c0); gr.addColorStop(.5, c1); gr.addColorStop(1, c2);
    path(); c.fillStyle = gr; c.fill(); c.lineWidth = Math.max(1, w * .018); c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    c.save(); path(); c.clip();
    c.setLineDash([w * .025, w * .025]); c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(w * .22, -h / 2); c.lineTo(w * .22, h / 2); c.stroke(); c.setLineDash([]);
    if (front || o.both) {
      c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `${Math.round(w * .13)}px ${FONT}`; c.fillText(upd ? 'UPDATE' : 'WISH', -w * .14, -h * .14);
      c.font = `${Math.round(w * .075)}px ${FONT}`; c.fillText('TICKET', -w * .14, h * .17);
      c.font = `${Math.round(w * .16)}px ${EMOJI}`; c.fillText(upd ? '🛠️' : '⭐', w * .36, h * .02);
    } else { c.fillStyle = 'rgba(255,255,255,.35)'; c.font = `${Math.round(w * .1)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PULSEBOX', 0, 0); }
    c.globalCompositeOperation = 'lighter'; const shx = ((t * .55) % 1.7 - .85) * w * 1.6, sg = c.createLinearGradient(shx - w * .2, 0, shx + w * .2, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.5)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sg; c.fillRect(-w, -h, w * 2, h * 2);
    c.restore(); c.restore();
  }
  GAME.drawTicket = drawTicket;

  /* ---------- state ---------- */
  let chests = [], fxs = [], pts = [], crabs = [], gulls = [], drift = [], ticker = [], reveal = null, worldShow = null, hover = null, poseMode = false;
  let clock = 0, hitStop = 0, punch = { x: 640, y: 400, a: 0 }, streak = 0, pending = 0, shown = null, coinBump = 0, hudCoin = { x: 100, y: 40 }, tickAt = 0, dolphins = [], dolT = 10, splashes = [];
  let spawnT = 1.2, crabT = 6, scared = 0, misses = [], lastSpot = null, cursor = { x: 640, y: 480, tx: 640, ty: 480 }, ready = false;
  const world = { left: null, total: 2, owners: [], tickets: null, at: 0 };
  const roll = { signed: null, busy: false, msg: '', msgT: 0, noName: false };
  const nowMs = () => Date.now();
  // what this account could still win from the world prizes
  const wantable = () => ['token', 'update', 'wish'].some(k => !S.won[k] && worldLeft(k) !== 0);
  const worldLeft = k => k === 'token' ? world.left : world.tickets && world.tickets[k] ? world.tickets[k].left : null;
  const rollReady = () => !K.bot && roll.signed !== false && wantable() && !roll.busy && nowMs() >= (S.next || 0);
  GAME.test = { low: () => LOW, chests: () => chests, S: () => S, world, roll, open: c => openChest(c), reveal: () => reveal, worldShow: () => worldShow, next: null };

  function init() {
    if (ready) return; ready = true;
    loadSave(); buildArt(); paintLand(); buildUI();
    for (let i = 0; i < 3; i++) gulls.push({ x: Math.random() * 1280, y: 60 + Math.random() * 110, p: Math.random() * 9, v: 18 + Math.random() * 14, s: .6 + Math.random() * .5 });
    for (let i = 0; i < 26; i++) drift.push(newDrift(true));
    fetchWorld(); setInterval(() => { if (!document.hidden) fetchWorld(); }, 300000);
  }
  function newDrift(any) { const y = SHORE + 10 + Math.random() * 420; return { x: any ? Math.random() * 1400 - 60 : -40 - Math.random() * 200, y, k: kOfY(y), v: 60 + Math.random() * 90, p: Math.random() * 9 }; }

  /* ---------- the extras that keep it moving: beach level, daily goals, Chest Rush, lock picks, X marks ---------- */
  // none of these touch the world prizes: they pay coins and better chest prizes only
  let rush = { on: false, t: 0, n: 0, coins: 0 }, pick = null, xmark = null, xT = 45, banners = [];
  const RUSHN = 25, need = l => 12 + l * 8;
  function banner(text, sub, col = '#ffffff', dur = 2.2) { banners.push({ text, sub, col, t: 0, max: dur }); if (banners.length > 3) banners.shift(); }
  function addXP(n) {
    S.xp += n;
    while (S.xp >= need(S.lvl)) {
      S.xp -= need(S.lvl); S.lvl++; const pay = 40 + S.lvl * 25; K.save.coins += pay;
      banner('BEACH LEVEL ' + S.lvl + '!', '+' + pay + ' coins', LIME, 2.6); K.chime(523, [0, 4, 7, 12, 16]);
      const v = K.view; for (let i = 0; i < 3; i++) K.burst(K.rand(v.x0 + 200, v.x1 - 200), K.rand(200, 420), [LIME, CYAN, '#ffffff', '#ffe066'], 24, 320, { life: 1.1, size: 7, gravity: 300, square: true });
    }
  }
  const GOALS = [
    { id: 'open', what: n => `Open ${n} chests`, ns: [30, 60, 100], pay: [150, 300, 500] },
    { id: 'rare', what: n => `Find ${n} Rare or better prizes`, ns: [2, 4, 6], pay: [200, 400, 600] },
    { id: 'crab', what: n => `Pinch ${n} crabs`, ns: [2, 4], pay: [150, 300] },
    { id: 'streak', what: n => `Reach a ${n} chest streak`, ns: [8, 15], pay: [200, 400] },
    { id: 'quick', what: n => `Grab ${n} chests the moment they pop up`, ns: [8, 15], pay: [200, 350] },
    { id: 'pick', what: n => `Win ${n} lock picks`, ns: [2, 4], pay: [250, 450] },
    { id: 'gold', what: n => `Open ${n} Gold, Crystal or Prism chests`, ns: [2, 4], pay: [250, 450] },
    { id: 'rush', what: n => `Open ${n} chests in Chest Rushes`, ns: [15, 30], pay: [250, 450] },
    { id: 'x', what: n => `Dig up ${n} X marks`, ns: [1, 2], pay: [200, 400] },
  ];
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function ensureGoals() {
    const day = today(); if (S.goals && S.goals.day === day) return;
    let h = 7; for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) % 2147483647; const r = rng(h + 1), pool = GOALS.slice(), list = [];
    while (list.length < 3) { const g = pool.splice(Math.floor(r() * pool.length), 1)[0], d = Math.floor(r() * g.ns.length); list.push({ id: g.id, n: g.ns[d], pay: g.pay[d], have: 0, done: false }); }
    S.goals = { day, list, bonus: false };
  }
  function goal(id, n = 1, set) {
    if (K.bot || !S) return; ensureGoals();
    for (const g of S.goals.list) {
      if (g.id !== id || g.done) continue;
      g.have = set ? Math.max(g.have, n) : g.have + n;
      if (g.have >= g.n) { g.have = g.n; g.done = true; K.save.coins += g.pay; banner('GOAL DONE!', GOALS.find(q => q.id === g.id).what(g.n) + '   +' + g.pay + ' coins', '#ffd23f', 2.8); K.chime(659, [0, 4, 7, 12]); }
    }
    if (!S.goals.bonus && S.goals.list.every(g => g.done)) {
      S.goals.bonus = true; K.save.coins += 600; banner('ALL DAILY GOALS!', '+600 coins and a Crystal Chest', CYAN, 3.2); K.chime(523, [0, 4, 7, 12, 16, 19, 24]);
      const p = spot(); if (p) chests.push({ x: p[0], y: p[1], k: kOfY(p[1]), ch: CHESTS[3], st: 'dig', t: 0, life: 14, seed: Math.random() * 9 });
    }
    K.persist(); refreshUI();
  }
  function startRush() {
    if (K.bot || rush.on || S.rushM < RUSHN || reveal || worldShow || pick) return;
    S.rushM = 0; K.persist(); rush = { on: true, t: 20, n: 0, coins: 0 }; spawnT = .15;
    banner('CHEST RUSH!', '20 seconds · every chest pays double', '#ffb02e', 2); K.chime(392, [0, 7, 12, 19]); K.noise(.5, .12, 400); K.shake(6);
    refreshUI();
  }
  function startPick(c) {
    const ci = CHESTS.indexOf(c.ch); c.picked = true;
    pick = { c, t: 0, ang: Math.random() * TAU, zone: Math.random() * TAU, w: [0, 0, 1.2, .95, .7][ci], sp: 6.5 + ci * .6, bonus: [0, 0, 2, 5, 12][ci] };
    K.sfx(520, .08, 'triangle', .07); K.sfx(780, .08, 'triangle', .06, 0, .08);
  }
  function resolvePick(timeout) {
    const p = pick; pick = null; if (!p) return;
    let d = Math.abs(((p.ang - p.zone) % TAU + TAU) % TAU); if (d > Math.PI) d = TAU - d;
    const win = !timeout && d < p.w / 2, k = p.c.k, y = p.c.y - 100 * Math.max(.6, k);
    if (win) { S.picks++; fxs.push({ k: 'call', x: p.c.x, y, t: 0, max: 1.2, text: 'PERFECT PICK! +' + p.bonus + ' rolls', c: LIME, s: .9 }); K.chime(784, [0, 4, 7, 12]); goal('pick'); }
    else { fxs.push({ k: 'call', x: p.c.x, y, t: 0, max: 1, text: timeout ? 'Too slow!' : 'Missed the pin', c: '#cfd6e0', s: .8 }); K.sfx(200, .15, 'sawtooth', .05, -80); }
    openChest(p.c, win ? p.bonus : 0);
  }
  function digX() {
    const m = xmark; xmark = null; S.xs++; goal('x');
    const r = Math.random(), ch = r < .85 ? CHESTS[2] : r < .98 ? CHESTS[3] : CHESTS[4];
    chests.push({ x: m.x, y: m.y, k: m.k, ch, st: 'dig', t: .4, life: lifeOf() + 3, seed: Math.random() * 9 });
    fxs.push({ k: 'call', x: m.x, y: m.y - 80 * Math.max(.6, m.k), t: 0, max: 1.2, text: 'TREASURE!', c: '#ffd23f', s: 1 });
    sandBurst(m.x, m.y, m.k, 24, 1.2); K.chime(587, [0, 4, 7, 12]); K.shake(5);
  }

  Object.defineProperties(GAME.test, { pick: { get: () => pick }, rush: { get: () => rush }, xmark: { get: () => xmark }, banners: { get: () => banners }, streak: { get: () => streak } });
  GAME.test.startRush = () => startRush(); GAME.test.setClock = v => { clock = v; }; GAME.test.goal = (a, b, c) => goal(a, b, c);
  /* ---------- chests ---------- */
  function spot() {
    for (let n = 0; n < 80; n++) {
      // spread over the screen's height, so near and far chests come up about equally
      const y = 345 + Math.random() * 278, x = 130 + Math.random() * 1020, k = kOfY(y);
      if (!okSpot(x, y)) continue;
      if (chests.some(c => Math.hypot(c.x - x, (c.y - y) * 1.6) < 90 + 60 * Math.max(k, c.k))) continue;
      // never right where the last one was, so a recorded click finds sand
      if (lastSpot && Math.hypot(lastSpot[0] - x, lastSpot[1] - y) < 150) continue;
      return [x, y];
    }
    return null;
  }
  function spawn() {
    const p = spot(); if (!p) return;
    const ch = pickChest(), ci = CHESTS.indexOf(ch), k = kOfY(p[1]); lastSpot = p;
    // first it rumbles under the sand (a bulge, cracks, a glow for the rare ones), then it bursts out
    chests.push({ x: p[0], y: p[1], k, ch, st: 'dig', t: rush.on ? .4 : 0, life: lifeOf(), seed: Math.random() * 9 });
    K.sfx(70 + ci * 10, .7, 'sine', .09, -20); K.noise(.6, .04, 220);
  }
  function popUp(c) {
    const ci = CHESTS.indexOf(c.ch);
    c.st = 'rise'; c.t = 0;
    K.sfx(300 + ci * 110, .12, 'sine', .07, 420); K.noise(.18, .07, 900);
    sandBurst(c.x, c.y, c.k, 14 + ci * 4, 1);
    ring(c.x, c.y, 'rgba(120,85,40,.6)', 70 * c.k, .55, c.k);
    if (ci >= 2) K.chime(523 + ci * 60, [0, 7, 12]);
  }
  const spawnGap = () => { if (rush.on) return .4 + Math.random() * .4; const f = 1 - .09 * lvl('speed'); return (4 + Math.random() * 4) * f; };
  function chestAt(x, y) {
    let best = null, bd = 1e9;
    for (const c of chests) {
      if (c.st !== 'idle' && c.st !== 'rise') continue;
      const r = Math.max(24, 52 * c.k), dx = x - c.x, dy = y - (c.y - 30 * c.k), d = Math.hypot(dx * .9, dy);
      if (d < r && d / r < bd) { bd = d / r; best = c; }
    }
    return best;
  }
  function openChest(c, extra = 0) {
    c.st0 = c.st; c.t0 = c.t; c.st = 'open'; c.t = 0; c.item = chestPrize(c.ch, extra);
    if (GAME.test.next) { c.item = ITEMS.find(i => i.id === GAME.test.next) || c.item; GAME.test.next = null; }
    // the rarer the prize, the longer the lock flickers before it bursts
    { const r = TIERS[c.item.t].r; c.od = .7 + (r >= 2 ? .35 : 0) + (r >= 4 ? .4 : 0); }
    if (!K.bot) {
      if (rollReady()) { c.pulse = true; serverRoll(c); }
      const it = c.item; S.opened++; S.inv[it.id] = (S.inv[it.id] || 0) + 1; c.isNew = S.inv[it.id] === 1; if (c.isNew) S.first[it.id] = nowMs();
      // grabbed the moment it came up: +25%; a streak (no chest lost) adds 5% a chest, up to +50%
      c.quick = c.st0 === 'rise' || (c.st0 === 'idle' && c.t0 < 1.2); c.mult = 1 + Math.min(streak, 10) * .05; streak++;
      c.rush = rush.on; c.gain = Math.round(sellOf(it) * c.mult * (c.quick ? 1.25 : 1) * (c.rush ? 2 : 1)); K.save.coins += c.gain; pending += c.gain;
      if (c.rush) { rush.n++; rush.coins += c.gain; goal('rush'); } else S.rushM = Math.min(RUSHN, (S.rushM || 0) + 1);
      addXP(1 + TIERS[it.t].r * 2); goal('open'); goal('streak', streak, true); if (c.quick) goal('quick'); if (TIERS[it.t].r >= 2) goal('rare'); if (CHESTS.indexOf(c.ch) >= 2) goal('gold'); S.earned += c.gain; K.save.best = Math.max(K.save.best, S.opened);
      if (TIERS[it.t].r >= 3) { S.log.unshift({ id: it.id, at: nowMs() }); S.log.length = Math.min(S.log.length, 30); }
      K.persist(); refreshUI();
    } else c.gain = c.item.v;
    K.sfx(160, .07, 'square', .04);
  }
  function burstChest(c) {
    const it = c.item, tr = TIERS[it.t], col = tr.c, k = c.k, x = c.x, y = c.y - 44 * k;
    c.st = 'opened'; c.t = 0;
    K.noise(.16, .13, 1300); K.sfx(640, .16, 'triangle', .09, 520);
    sparks(x, y, k, [col, '#ffffff', c.ch.beam], 18 + tr.r * 8, 1 + tr.r * .15);
    { const n = Math.min(16, 3 + Math.round(Math.log2(c.gain + 1) * 1.6)); coinFountain(x, y, k, n, K.bot ? 0 : c.gain / n); }
    hitStop = .05 + tr.r * .025; punch = { x: c.x, y: c.y - 30 * k, a: .03 + tr.r * .014 };
    if (tr.r >= 1) fxs.push({ k: 'call', x, y: y - 70 * Math.max(.6, k), t: 0, max: 1.1, text: tr.n.toUpperCase() + (tr.r >= 2 ? '!' : ''), c: col, s: Math.max(.7, k) });
    if (!K.bot && c.quick) fxs.push({ k: 'pop', x: c.x + 60 * Math.max(.6, k), y: y - 20, t: 0, max: 1.1, text: 'QUICK! +25%' });
    if (!K.bot && streak >= 3) fxs.push({ k: 'pop', x: c.x - 60 * Math.max(.6, k), y: y - 20, t: 0, max: 1.1, text: '🔥 x' + c.mult.toFixed(2) });
    sandBurst(c.x, c.y, k, 10 + tr.r * 3, .8);
    fxs.push({ k: 'rays', x, y, c: col, t: 0, max: 1 + tr.r * .25, s: (90 + tr.r * 26) * Math.max(.5, k) });
    ring(c.x, c.y, col, (110 + tr.r * 26) * k, .7, k);
    fxs.push({ k: 'item', x, y, it, t: 0, max: 1.6, gain: c.gain, isNew: c.isNew, s: Math.max(.6, k) });
    chime(tr.r);
    if (tr.r >= 3) { K.shake(4 + tr.r * 2); K.flash(col, .2 + tr.r * .04); }
    if (!K.bot) {
      ticker.unshift({ it, t: 0 }); if (ticker.length > 7) ticker.pop();
      if (tr.r >= 2) reveal = { it, t: 0, gain: c.gain, isNew: c.isNew, max: 1.8 + tr.r * .7 };
    }
  }
  function chime(r) {
    if (r === 0) K.sfx(660, .1, 'triangle', .07, 0, .02);
    else if (r === 1) K.chime(587, [0, 7]);
    else if (r === 2) K.chime(659, [0, 4, 7, 12]);
    else if (r === 3) { K.chime(523, [0, 4, 7, 11, 14]); K.sfx(130, .5, 'sine', .14, -60); }
    else { K.chime(r === 4 ? 440 : 392, [0, 4, 7, 12, 16, 19, 24]); K.sfx(98, .9, 'sine', .18, -40); K.noise(.5, .1, 300); }
  }
  function ring(x, y, c, r, max, k = 1) { fxs.push({ k: 'ring', x, y, c, r, t: 0, max, kk: k }); }

  /* ---------- particles (sand, sparks, coins), drawn at their depth ---------- */
  const SANDC = ['#f3dca6', '#e6c98c', '#d9b877', '#fff0c8'];
  function sandBurst(x, y, k, n, power) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, s = (120 + Math.random() * 260) * power * k;
      pts.push({ x: x + (Math.random() - .5) * 40 * k, y: y - 4 * k, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 900 * k, life: 0, max: .5 + Math.random() * .5, s: (3 + Math.random() * 4) * k, c: SANDC[i % 4], f: y, kind: 'sq' });
    }
    for (let i = 0; i < 4; i++) pts.push({ x: x + (Math.random() - .5) * 60 * k, y: y - 6 * k, vx: (Math.random() - .5) * 60 * k, vy: -30 * k, g: 0, life: 0, max: .8 + Math.random() * .5, s: (40 + Math.random() * 30) * k, kind: 'puff' });
  }
  function sparks(x, y, k, cols, n, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (140 + Math.random() * 320) * power * Math.max(.5, k);
      pts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120 * k, g: 520 * k, life: 0, max: .6 + Math.random() * .6, s: (3 + Math.random() * 4) * Math.max(.6, k), c: cols[i % cols.length], kind: i % 3 ? 'c' : 'star' });
    }
  }
  function coinFountain(x, y, k, n, val) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * 1.3, s = (300 + Math.random() * 260) * Math.max(.55, k);
      pts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 1100 * Math.max(.55, k), life: 0, max: val ? 3.5 : .9 + Math.random() * .4, s: 9 * Math.max(.6, k), p: Math.random() * 9, f: y + 44 * k, kind: 'coin', val, wait: .45 + i * .035 });
    }
  }
  function stepPts(dt) {
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i]; p.life += dt; if (p.life > p.max) { pts.splice(i, 1); continue; }
      // coins bounce on the sand, then zip up into the coin counter
      if (p.kind === 'coin' && p.val && p.life > p.wait) {
        if (!p.fly) { p.fly = 1; p.g = 0; p.f = 0; }
        const dx = hudCoin.x - p.x, dy = hudCoin.y - p.y, d = Math.hypot(dx, dy) || 1, sp = 300 + (p.life - p.wait) * 2200;
        p.vx += (dx / d * sp - p.vx) * Math.min(1, dt * 9); p.vy += (dy / d * sp - p.vy) * Math.min(1, dt * 9);
        if (d < 22) { pending = Math.max(0, pending - p.val); coinBump = 1; pts.splice(i, 1); if (performance.now() - tickAt > 45) { tickAt = performance.now(); K.sfx(1320 + Math.random() * 300, .05, 'square', .035); } continue; }
      }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      // sand and coins land on the beach and bounce a little
      if (p.f && p.y > p.f && p.vy > 0) { p.y = p.f; p.vy *= -.45; p.vx *= .6; }
      if (p.kind === 'puff') { p.vx *= .96; p.s *= 1 + dt * .6; }
    }
  }
  function drawPts(c) {
    for (const p of pts) {
      const a = 1 - p.life / p.max;
      if (p.kind === 'puff') { c.globalAlpha = a * .7; c.drawImage(PUFF, p.x - p.s / 2, p.y - p.s / 2, p.s, p.s * .7); continue; }
      c.globalAlpha = Math.min(1, a * 1.6);
      if (p.kind === 'sq') { c.fillStyle = p.c; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
      else if (p.kind === 'coin') {
        const w = Math.abs(Math.cos(p.life * 14 + p.p)) * p.s + 1;
        c.fillStyle = '#c48a00'; c.beginPath(); c.ellipse(p.x, p.y + 1, w, p.s, 0, 0, TAU); c.fill();
        c.fillStyle = '#ffd23f'; c.beginPath(); c.ellipse(p.x, p.y, w, p.s, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(p.x - w * .3, p.y - p.s * .3, w * .3, p.s * .3, 0, 0, TAU); c.fill();
      } else if (p.kind === 'star') { c.fillStyle = p.c; star4(c, p.x, p.y, p.s * 1.4); }
      else { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.s / 2, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  }

  /* ---------- crabs: click one for a few coins ---------- */
  function spawnCrab() {
    const y = 380 + Math.random() * 220, dir = Math.random() < .5 ? 1 : -1;
    crabs.push({ x: dir > 0 ? -60 : 1340, y, k: kOfY(y), dir, t: 0, p: Math.random() * 9, run: 0, hue: Math.random() < .5 ? '#ff7a3d' : '#ff9a4a' });
  }
  function crabAt(x, y) { return crabs.find(cb => !cb.run && Math.hypot(x - cb.x, (y - (cb.y - 12 * cb.k)) * 1.3) < Math.max(22, 40 * cb.k)); }
  function drawCrab(c, cb, t) {
    const k = cb.k, step = Math.sin(cb.p * 18);
    c.save(); c.translate(cb.x, cb.y); c.scale(k, k);
    c.fillStyle = 'rgba(100,70,30,.3)'; c.beginPath(); c.ellipse(0, 2, 30, 7, 0, 0, TAU); c.fill();
    c.strokeStyle = cb.hue; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const o = (i - 1) * 8, l = step * (i % 2 ? 4 : -4); c.beginPath(); c.moveTo(-14 + o * .3, -12); c.lineTo(-26 + o * .4, -4 + l); c.lineTo(-30 + o * .4, 0); c.stroke(); c.beginPath(); c.moveTo(14 - o * .3, -12); c.lineTo(26 - o * .4, -4 - l); c.lineTo(30 - o * .4, 0); c.stroke(); }
    const g2 = c.createRadialGradient(-4, -22, 2, 0, -16, 22); g2.addColorStop(0, '#ffc08a'); g2.addColorStop(1, cb.hue);
    c.fillStyle = g2; c.beginPath(); c.ellipse(0, -16, 20, 12, 0, 0, TAU); c.fill();
    for (const s of [-1, 1]) {
      c.fillStyle = cb.hue; c.beginPath(); c.ellipse(s * 26, -30 + Math.sin(cb.p * 4 + s) * 2, 8, 6, s * .4, 0, TAU); c.fill();
      c.fillStyle = '#ffd0a8'; c.beginPath(); c.moveTo(s * 30, -34); c.lineTo(s * 38, -40); c.lineTo(s * 33, -30); c.fill();
      c.strokeStyle = '#7a3a10'; c.lineWidth = 2; c.beginPath(); c.moveTo(s * 5, -26); c.lineTo(s * 7, -36); c.stroke();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(s * 7, -38, 4, 0, TAU); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(s * 7 + cb.dir, -38, 2, 0, TAU); c.fill();
    }
    c.restore();
  }

  /* ---------- the server: world prizes ---------- */
  async function authHeader() {
    try {
      const f = (window.parent !== window && window.parent.pbxToken) || window.pbxToken;
      const tk = f ? await f() : null; return tk ? { authorization: 'Bearer ' + tk } : null;
    } catch (e) { return null; }
  }
  async function fetchWorld() {
    try { const r = await fetch('/api/token', { cache: 'no-cache' }); if (r.ok) { const j = await r.json(); if (typeof j.left === 'number') Object.assign(world, j, { at: nowMs() }); } } catch (e) {}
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
      if (j.left) { world.left = j.left.token; if (world.tickets) for (const k of ['update', 'wish']) if (world.tickets[k]) world.tickets[k].left = j.left[k]; }
      S.next = nowMs() + (j.wait || 0);
      if (j.won) {
        S.won[j.won] = j.n; if (j.won === 'token') S.token = j.n; c.won = j.won; c.wonN = j.n; setTimeout(fetchWorld, 4000);
        // no username yet: the pedestal and the owner's list would say 'A Pulsebox player', so the win screen says how to fix that
        fetch('/api/players/me', { headers: h }).then(q => q.json()).then(m => { if (m && !m.name) roll.noName = true; }).catch(() => {});
      } else c.miss = r.ok;
      K.persist();
    } catch (e) { c.pulse = false; S.next = nowMs() + 20000; }
    finally { roll.busy = false; refreshUI(); }
  }
  async function sendNote(kind, text) {
    const h = await authHeader(); if (!h) return 'Sign in on Pulsebox first.';
    try {
      const r = await fetch('/api/token/note', { method: 'POST', headers: { ...h, 'content-type': 'application/json' }, body: JSON.stringify({ kind, text }) });
      const j = await r.json(); if (r.ok || r.status === 409) { S.sent[kind] = true; K.persist(); return r.ok ? '' : j.error; }
      return j.error || 'That did not send. Try again in a moment.';
    } catch (e) { return 'That did not send. Try again in a moment.'; }
  }

  /* ---------- update ---------- */
  GAME.reset = () => {
    init(); rush = { on: false, t: 0, n: 0, coins: 0 }; pick = null; xmark = null; banners = []; streak = 0; chests = []; fxs = []; pts = []; reveal = null; worldShow = null; spawnT = K.bot ? .4 : 1.2; scared = 0; misses = [];
    refreshUI();
  };
  // a slow machine (frames over ~28 ms for a few seconds) drops the extras: clouds, gulls, drifting sand, sea glints, rays
  let LOW = false, slowT = 0, lastFrame = 0;
  GAME.update = dt => {
    { const now = performance.now(), fd = lastFrame ? now - lastFrame : 16; lastFrame = now; if (!LOW && fd < 200) { slowT = fd > 28 ? slowT + dt : Math.max(0, slowT - dt * .5); if (slowT > 3) LOW = true; } }
    clock += dt;
    punch.a *= Math.exp(-7 * dt); coinBump = Math.max(0, coinBump - dt * 4);
    if (shown === null) shown = K.save.coins;
    { const target = K.save.coins - pending; shown += (target - shown) * Math.min(1, dt * 8); if (Math.abs(target - shown) < .6) shown = target; }
    if (!pts.some(p => p.fly || (p.kind === 'coin' && p.val))) pending = 0;
    // the hit pause when a chest bursts: the world holds still for a blink
    if (hitStop > 0) { hitStop -= dt; syncButtons(); return; }
    dolT -= dt; if (dolT <= 0) { dolT = 14 + Math.random() * 26; const y = HOR + 8 + Math.random() * (SHORE - HOR - 22), n = Math.random() < .35 ? 2 : 1, x = 80 + Math.random() * 1120, dir = Math.random() < .5 ? 1 : -1; for (let i = 0; i < n; i++) dolphins.push({ x: x + i * 30 * dir, y: y + i * 2, dir, t: -i * .35, s: .35 + (y - HOR) / (SHORE - HOR) * .55 }); }
    for (let i = dolphins.length - 1; i >= 0; i--) { const d = dolphins[i], was = d.t; d.t += dt; if (was < 0 && d.t >= 0 || was < 1.3 && d.t >= 1.3) splashes.push({ x: d.x + (d.t >= 1.3 ? d.dir * 90 * d.s : 0), y: d.y, s: d.s, t: 0 }); if (d.t > 1.5) dolphins.splice(i, 1); }
    for (let i = splashes.length - 1; i >= 0; i--) { splashes[i].t += dt; if (splashes[i].t > .7) splashes.splice(i, 1); }
    for (let i = banners.length - 1; i >= 0; i--) { banners[i].t += dt; if (banners[i].t > banners[i].max) banners.splice(i, 1); }
    if (pick) { pick.t += dt; pick.ang += pick.sp * dt; if (Math.floor(pick.t * 8) !== Math.floor((pick.t - dt) * 8)) K.sfx(900, .02, 'square', .02); if (pick.t > 3.2) resolvePick(true); }
    const busy = !!(reveal || worldShow || panelOpen() || pick);
    if (rush.on && !busy) { rush.t -= dt; if (rush.t <= 0) { rush.on = false; banner('RUSH OVER!', rush.n + ' chests  ·  +' + rush.coins + ' coins', '#ffb02e', 2.6); K.chime(659, [0, 4, 7]); refreshUI(); } }
    if (!K.bot && !busy && !rush.on && scared <= 0) {
      if (xmark) { xmark.t += dt; if (xmark.t > xmark.life) xmark = null; }
      else { xT -= dt; if (xT <= 0) { xT = 55 + Math.random() * 70; const p = spot(); if (p) { xmark = { x: p[0], y: p[1], k: kOfY(p[1]), t: 0, life: 7 }; K.sfx(1046, .1, 'triangle', .06); K.sfx(1318, .12, 'triangle', .06, 0, .1); } } }
    }
    cursor.x += (cursor.tx - cursor.x) * Math.min(1, dt * 10); cursor.y += (cursor.ty - cursor.y) * Math.min(1, dt * 10);
    if (scared > 0) scared -= dt;
    if (!busy && scared <= 0) {
      const out = chests.filter(c => c.st === 'dig' || c.st === 'rise' || c.st === 'idle').length;
      if (out < maxOut()) { spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = spawnGap(); } }
    }
    for (let i = chests.length - 1; i >= 0; i--) {
      const c = chests[i];
      if (busy && (c.st === 'idle' || c.st === 'rise' || c.st === 'dig')) continue;
      c.t += dt;
      if (c.st === 'dig') { if (Math.random() < .35) sandBurst(c.x + (Math.random() - .5) * 40 * c.k, c.y, c.k, 1, .3); if (c.t > .75) popUp(c); }
      else if (c.st === 'rise' && c.t > .6) { c.st = 'idle'; c.t = 0; sandBurst(c.x, c.y, c.k, 6, .5); }
      else if (c.st === 'idle' && c.t > c.life) { c.st = 'gone'; c.t = 0; K.sfx(240, .2, 'sine', .05, -120); sandBurst(c.x, c.y, c.k, 8, .6); if (!K.bot && streak >= 2) { roll.msg = 'Streak lost!'; roll.msgT = 1.6; } streak = 0; }
      else if (c.st === 'open') {
        // a world-prize roll keeps the chest shaking until the server answers (with a cap)
        const wait = c.pulse && roll.busy && c.t < 3;
        if (c.t > c.od && !wait) burstChest(c);
        else { const rate = 10 + 22 * Math.min(1, c.t / c.od); if (Math.floor(c.t * rate) !== Math.floor((c.t - dt) * rate)) { K.sfx(200 + Math.min(1, c.t / c.od) * 700, .03, 'square', .035); if (Math.random() < .5) sandBurst(c.x, c.y, c.k, 2, .25); } }
      }
      else if (c.st === 'opened') {
        if (c.won && !c.wonShown && c.t > .3) { c.wonShown = true; worldShow = { t: 0, kind: c.won, n: c.wonN }; reveal = null; worldSound(c.won); }
        if (c.miss && !c.missShown && c.t > .5) { c.missShown = true; fxs.push({ k: 'miss', x: c.x, y: c.y - 90 * c.k, t: 0, max: 1.8 }); K.sfx(880, .25, 'sine', .04, -500); }
        if (c.t > 1.6) chests.splice(i, 1);
      }
      else if (c.st === 'gone' && c.t > .5) chests.splice(i, 1);
    }
    // crabs wander across now and then
    if (!K.bot || true) { crabT -= dt; if (crabT <= 0 && crabs.length < 2) { spawnCrab(); crabT = 14 + Math.random() * 22; } }
    for (let i = crabs.length - 1; i >= 0; i--) {
      const cb = crabs[i]; cb.t += dt; cb.p += dt * (cb.run ? 2.5 : 1);
      const sp = (cb.run ? 380 : 55 + Math.sin(cb.t * 1.3) * 25) * cb.k;
      cb.x += cb.dir * sp * dt; if (cb.run) cb.y += 30 * dt;
      if (cb.x < -100 || cb.x > 1380) crabs.splice(i, 1);
    }
    for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t += dt; if (f.t > f.max) fxs.splice(i, 1); }
    stepPts(dt);
    for (const gl of gulls) { gl.p += dt; gl.x += gl.v * dt; if (gl.x > 1400) { gl.x = -80; gl.y = 50 + Math.random() * 120; } }
    for (const d of drift) { d.p += dt; d.x += d.v * d.k * dt; if (d.x > 1360) Object.assign(d, newDrift(false)); }
    for (const tk of ticker) tk.t += dt;
    if (reveal) { reveal.t += dt; if (reveal.t > reveal.max) reveal = null; }
    if (worldShow) {
      worldShow.t += dt;
      if (worldShow.t > 1.6 && Math.floor(worldShow.t * 2.5) !== Math.floor((worldShow.t - dt) * 2.5)) {
        const v = K.view, cols = worldShow.kind === 'token' ? [LIME, CYAN, '#ffffff', '#f0ffb8'] : worldShow.kind === 'update' ? ['#ffd23f', '#fff3a8', '#ffffff', CYAN] : ['#b46bff', '#e8c8ff', '#ffffff', '#ff9ad5'];
        K.burst(K.rand(v.x0 + 100, v.x1 - 100), K.rand(v.y0 + 80, v.y1 - 200), cols, 26, 360, { life: 1.2, size: 7, gravity: 260, square: true });
      }
      if (worldShow.t > 3.2 && worldShow.kind !== 'token' && !S.sent[worldShow.kind] && !worldShow.form) { worldShow.form = true; openNote(worldShow.kind); }
    }
    if (roll.msgT > 0) roll.msgT -= dt;
    syncButtons();
  };
  GAME.bot = dt => {
    const target = chests.find(c => c.st === 'idle');
    if (target) {
      cursor.tx = target.x; cursor.ty = target.y - 30 * target.k;
      if (Math.hypot(cursor.x - cursor.tx, cursor.y - cursor.ty) < 8) openChest(target);
    } else { cursor.tx = 640 + Math.sin(K.t * .5) * 300; cursor.ty = 500 + Math.cos(K.t * .7) * 80; }
    if (reveal) reveal = null;
  };

  /* ---------- input ---------- */
  GAME.down = (x, y, e) => {
    if (worldShow) { if (worldShow.t > 4 && !noteOpen()) { worldShow = null; fetchWorld(); } return; }
    if (reveal) { if (reveal.t > .5) reveal = null; return; }
    if (panelOpen()) return;
    // a real click only: no scripted events
    if (e && e.isTrusted === false) return;
    if (pick) { resolvePick(false); return; }
    cursor.tx = cursor.x = x; cursor.ty = cursor.y = y;
    const c = chestAt(x, y);
    if (c) { if (!K.bot && CHESTS.indexOf(c.ch) >= 2 && !c.picked && !rush.on) startPick(c); else openChest(c); return; }
    if (xmark && Math.hypot(x - xmark.x, (y - xmark.y) * 1.6) < Math.max(30, 60 * xmark.k)) { digX(); return; }
    const cb = crabAt(x, y);
    if (cb) {
      cb.run = 1; cb.dir = x < 640 ? -1 : 1;
      const n = 1 + Math.floor(Math.random() * 3); if (!K.bot) { K.save.coins += n; S.crabs = (S.crabs || 0) + 1; K.persist(); goal('crab'); }
      fxs.push({ k: 'pop', x: cb.x, y: cb.y - 50 * cb.k, t: 0, max: 1, text: 'Pinch! +' + n });
      K.sfx(1200, .06, 'square', .05); K.sfx(900, .06, 'square', .05, 0, .07); sandBurst(cb.x, cb.y, cb.k, 6, .5);
      return;
    }
    // clicking all over the sand scares the chests away for a moment (an autoclicker sweeping the screen gets nothing)
    const t = K.t; misses.push(t); misses = misses.filter(m => t - m < 2.5);
    sandBurst(x, y, kOfY(Math.max(y, SHORE + 20)), 3, .3);
    if (misses.length >= 8 && scared <= 0) {
      scared = 6; misses = [];
      for (const ch of chests) if (ch.st === 'idle' || ch.st === 'rise' || ch.st === 'dig') { ch.st = 'gone'; ch.t = 0; }
      streak = 0;
      K.sfx(300, .4, 'sawtooth', .06, -200); roll.msg = 'All that clicking scared the chests away!'; roll.msgT = 3;
    }
  };
  GAME.move = (x, y) => { cursor.tx = x; cursor.ty = y; hover = chestAt(x, y) || crabAt(x, y); };
  GAME.key = (code, down) => {
    if (!down || noteOpen()) return;
    if (code === 'KeyE' || code === 'KeyS') openPanel('shop');
    if (code === 'KeyC') openPanel('book');
    if (code === 'KeyG') openPanel('goals');
    if (code === 'KeyR') startRush();
    if (code === 'Space' && pick) resolvePick(false);
  };
  GAME.esc = () => { if (pick) { resolvePick(true); return true; } if (noteOpen()) { closeNote(); return true; } if (panelOpen()) { closePanel(); return true; } if (reveal) { reveal = null; return true; } return false; };

  /* ---------- the time of day: about 7 minutes of day, sunset, a starry night and dawn ---------- */
  const CYC = 420, smooth = (a, b, x) => cl((x - a) / (b - a), 0, 1);
  function skyState() {
    const p = (clock / CYC) % 1, night = smooth(.6, .68, p) * (1 - smooth(.88, .95, p));
    const dusk = cl(Math.max(1 - Math.abs(p - .6) / .07, 1 - Math.abs(p - .92) / .05, 0), 0, 1);
    return { night, dusk };
  }
  const STARS = []; for (let i = 0; i < 80; i++) STARS.push([LX + ((i * 733.7) % LW), LY + 20 + ((i * 377.3) % (HOR - LY - 40)), .6 + (i % 3) * .5, i * 1.7]);
  function drawSkyTint(c, sk, t) {
    const v = K.view;
    if (sk.dusk > .01) {
      const g2 = c.createLinearGradient(0, LY, 0, SHORE + 40); g2.addColorStop(0, 'rgba(120,60,150,.55)'); g2.addColorStop(.7, 'rgba(255,120,60,.6)'); g2.addColorStop(1, 'rgba(255,150,80,.25)');
      c.globalAlpha = sk.dusk * .75; c.fillStyle = g2; c.fillRect(v.x0, LY, v.x1 - v.x0, SHORE + 40 - LY);
      c.fillStyle = 'rgba(255,140,70,.16)'; c.fillRect(v.x0, SHORE, v.x1 - v.x0, v.y1 - SHORE); c.globalAlpha = 1;
    }
    if (sk.night > .01) {
      const n = sk.night;
      c.fillStyle = `rgba(8,14,42,${.58 * n})`; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      { const sg = c.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, 230); sg.addColorStop(0, `rgba(14,22,52,${.85 * n})`); sg.addColorStop(.2, `rgba(14,22,52,${.6 * n})`); sg.addColorStop(1, 'rgba(14,22,52,0)'); c.fillStyle = sg; c.fillRect(SUN.x - 230, SUN.y - 230, 460, 460); }
      for (const [sx, sy, sz, ph] of STARS) { c.globalAlpha = n * (.5 + .5 * Math.sin(t * 2 + ph)); c.fillStyle = '#ffffff'; c.fillRect(sx, sy, sz, sz); }
      c.globalAlpha = n; const mg = c.createRadialGradient(290, 92, 4, 290, 92, 90); mg.addColorStop(0, 'rgba(230,240,255,.5)'); mg.addColorStop(1, 'rgba(230,240,255,0)'); c.fillStyle = mg; c.fillRect(200, 2, 180, 180);
      c.fillStyle = '#eef3ff'; c.beginPath(); c.arc(290, 92, 20, 0, TAU); c.fill(); c.fillStyle = 'rgba(180,190,215,.6)'; c.beginPath(); c.arc(284, 88, 4, 0, TAU); c.arc(296, 98, 3, 0, TAU); c.fill();
      c.globalAlpha = 1;
    }
  }
  function drawSea(c, t, sk) {
    // a little sailboat crossing the horizon
    { const bx = ((clock * 5) % 1800) - 240, by = HOR + 5 + Math.sin(t * 1.5) * .6;
      c.fillStyle = '#2b3d52'; c.beginPath(); c.moveTo(bx - 11, by); c.lineTo(bx + 11, by); c.lineTo(bx + 8, by + 3); c.lineTo(bx - 8, by + 3); c.fill();
      c.fillStyle = '#f5f8ff'; c.beginPath(); c.moveTo(bx, by - 1); c.lineTo(bx, by - 17); c.lineTo(bx + 9, by - 1); c.fill(); c.fillStyle = '#e6ecf7'; c.beginPath(); c.moveTo(bx - 1, by - 1); c.lineTo(bx - 1, by - 13); c.lineTo(bx - 8, by - 1); c.fill(); }
    // dolphins leaping
    for (const d of dolphins) {
      if (d.t < 0) continue; const q = d.t / 1.3; if (q > 1) continue;
      const px = d.x + d.dir * q * 90 * d.s, py = d.y - Math.sin(q * Math.PI) * 38 * d.s, ang = Math.atan2(-Math.cos(q * Math.PI) * 38 * Math.PI, d.dir * 90) ;
      c.save(); c.translate(px, py); c.rotate(d.dir > 0 ? ang : Math.PI - ang); if (d.dir < 0) c.scale(1, -1); c.scale(d.s, d.s);
      const g2 = c.createLinearGradient(0, -8, 0, 8); g2.addColorStop(0, '#3f5f7d'); g2.addColorStop(1, '#a9c3d6'); c.fillStyle = g2;
      c.beginPath(); c.ellipse(0, 0, 26, 7, 0, 0, TAU); c.fill();
      c.beginPath(); c.moveTo(26, -1); c.lineTo(36, 0); c.lineTo(26, 3); c.fill();
      c.fillStyle = '#3f5f7d'; c.beginPath(); c.moveTo(-2, -6); c.lineTo(-10, -15); c.lineTo(-10, -6); c.fill();
      c.beginPath(); c.moveTo(-24, 0); c.lineTo(-34, -7); c.lineTo(-31, 0); c.lineTo(-34, 7); c.fill(); c.restore();
    }
    for (const sp of splashes) { const q = sp.t / .7; c.strokeStyle = `rgba(255,255,255,${(1 - q) * .8})`; c.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(sp.x + i * 4 * sp.s, sp.y); c.quadraticCurveTo(sp.x + i * 9 * sp.s, sp.y - (16 - Math.abs(i) * 4) * sp.s * (1 - q * .5), sp.x + i * 14 * sp.s, sp.y + q * 4); c.stroke(); } }
    // sun rays in the day
    if (!LOW && sk.night < .5) {
      c.save(); c.translate(SUN.x, SUN.y); c.rotate(Math.sin(t * .05) * .1); c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const a = 1.75 + (i - 3) * .19 + Math.sin(t * .3 + i) * .02, w = .035 + (i % 3) * .012; c.globalAlpha = (.05 + .025 * Math.sin(t * .7 + i * 2)) * (1 - sk.night * 2) * (1 - sk.dusk * .4); const rg = c.createLinearGradient(0, 0, Math.cos(a) * 760, Math.sin(a) * 760); rg.addColorStop(0, 'rgba(255,246,210,1)'); rg.addColorStop(1, 'rgba(255,246,210,0)'); c.fillStyle = rg; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * 760, Math.sin(a - w) * 760); c.lineTo(Math.cos(a + w) * 760, Math.sin(a + w) * 760); c.fill(); }
      c.restore();
    }
  }
  function drawSandLife(c, t, sk) {
    // cloud shadows sliding over the sand, and the tide pools glinting
    if (!LOW) for (let i = 0; i < 2; i++) { const y = 440 + i * 140, k = kOfY(y), x = ((clock * (14 + i * 6) + i * 900) % 1900) - 300; c.globalAlpha = 1 - sk.night; c.drawImage(SHADE, x - 220 * k * 1.6, y - 50 * k, 440 * k * 1.6, 100 * k); }
    c.globalAlpha = 1;
    for (const [px, py, ps] of POOLS) { const k = kOfY(py), tw = Math.sin(t * 2.3 + px) * .5 + .5; c.fillStyle = sk.night > .5 ? `rgba(200,220,255,${.2 + tw * .4})` : `rgba(255,255,255,${.25 + tw * .5})`; star4(c, px + Math.sin(t * .5 + py) * 30 * k * ps, py - 3 * k, (2.5 + tw * 3) * Math.max(.6, k)); }
  }

  /* ---------- drawing ---------- */
  GAME.draw = c => {
    if (!LAND) return;
    const v = K.view, t = K.t;
    if (v.x0 < LX || v.y0 < LY || v.x1 > LX + LW || v.y1 > LY + LH) { c.fillStyle = '#e9cf98'; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    if (Math.abs(wantBS() - BS) > .3 && performance.now() - landAt > 1500) paintLand();
    const sk = skyState(), punched = punch.a > .002;
    if (punched) { c.save(); c.translate(punch.x, punch.y); c.scale(1 + punch.a, 1 + punch.a); c.translate(-punch.x, -punch.y); }
    c.drawImage(LAND, LX, LY, LW, LH);
    // clouds and gulls
    if (!LOW) {
      for (let i = 0; i < 3; i++) { const cx = ((t * (6 + i * 2.5) + i * 610) % 1900) - 320, cy = 40 + i * 52, s = .9 - i * .2; c.globalAlpha = .9; c.drawImage(CLOUD, cx, cy, 320 * s, 120 * s); }
      c.globalAlpha = 1; c.strokeStyle = 'rgba(40,50,70,.75)'; c.lineCap = 'round';
      for (const gl of gulls) { const f = Math.sin(gl.p * 5) * 5 * gl.s; c.lineWidth = 2.2 * gl.s; c.beginPath(); c.moveTo(gl.x - 12 * gl.s, gl.y + f); c.quadraticCurveTo(gl.x - 5 * gl.s, gl.y - 6 * gl.s, gl.x, gl.y); c.quadraticCurveTo(gl.x + 5 * gl.s, gl.y - 6 * gl.s, gl.x + 12 * gl.s, gl.y + f); c.stroke(); }
    }
    // the sun on the water and glints
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - sk.night;
    for (let i = 0; i < 14; i++) { const yy = HOR + 3 + i * 4.2, w = 8 + i * 3 + Math.sin(t * 3 + i * 1.7) * 6, a = .35 - i * .018; if (a <= 0) break; c.fillStyle = `rgba(255,245,210,${a})`; c.fillRect(SUN.x - w / 2 + Math.sin(t * 2 + i) * 4, yy, w, 1.6); }
    if (!LOW) for (let i = 0; i < 40; i++) {
      const yy = HOR + 4 + ((i * 7.3) % (SHORE - HOR - 8)), gx = ((i * 197.3 + t * (6 + i % 4 * 3)) % 1920) - 320, tw = Math.sin(t * 2 + i * 2.3);
      if (tw < .3) continue; c.fillStyle = `rgba(255,255,255,${(tw - .3) * .6})`; c.fillRect(gx, yy, 4 + (yy - HOR) * .25, 1.2);
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    drawSea(c, t, sk);
    drawWaves(c, t, sk);
    if (!LOW) { c.fillStyle = 'rgba(255,245,215,.55)'; for (const d of drift) { const l = 10 * d.k; c.globalAlpha = .35 + .25 * Math.sin(d.p * 3); c.fillRect(d.x, d.y - 6 * d.k + Math.sin(d.p * 4) * 3 * d.k, l, 1.3 * Math.max(.6, d.k)); } c.globalAlpha = 1; }
    drawSandLife(c, t, sk);
    drawSkyTint(c, sk, t);
    drawPedestals(c, t);
    if (xmark) drawX(c, xmark, t);
    // chests and crabs back to front
    const list = chests.map(ch => [ch.y, 0, ch]).concat(crabs.map(cb => [cb.y, 1, cb])).sort((a, b) => a[0] - b[0]);
    for (const [, kind, o] of list) kind ? drawCrab(c, o, t) : drawChestLive(c, o, t);
    drawPts(c);
    for (const f of fxs) if (!(reveal && f.k === 'item' && f.it === reveal.it)) drawFx(c, f);
    if (hover && !K.bot && (hover.st === 'idle' || hover.st === 'rise' || (hover.dir && !hover.run))) {
      const k = hover.k; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.lineDashOffset = -t * 30;
      c.beginPath(); c.ellipse(hover.x, hover.y, Math.max(20, 50 * k), Math.max(6, 14 * k), 0, 0, TAU); c.stroke(); c.setLineDash([]);
    }
    if (punched) c.restore();
    if (pick) drawPick(c, pick, t);
    if (K.bot && !poseMode) drawCursor(c);
    drawHud(c, t);
    drawBanners(c, t);
    if (reveal) drawReveal(c, reveal, t);
    if (worldShow) drawWorldShow(c, worldShow, t);
    if (poseMode) {
      const vg = c.createRadialGradient(640, 330, 140, 640, 330, 720); vg.addColorStop(0, 'rgba(4,10,16,0)'); vg.addColorStop(1, 'rgba(4,10,16,.6)');
      c.fillStyle = vg; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
      drawTicket(c, 330, 420, 230, 'update', .35, { spin: 1 }); drawTicket(c, 950, 420, 230, 'wish', -.3, { spin: 1 });
      drawToken(c, 640, 330, 170, 2.6, { spin: 1 });
    }
  };
  function drawX(c, m, t) {
    const k = m.k, a = m.t < .3 ? m.t / .3 : m.life - m.t < 1.5 ? .4 + .6 * Math.abs(Math.sin(t * 10)) : 1, pul = 1 + Math.sin(t * 6) * .08;
    c.save(); c.globalAlpha = a; c.translate(m.x, m.y); c.scale(k * pul, k * .38 * pul);
    c.lineCap = 'round'; c.lineWidth = 16; c.strokeStyle = 'rgba(255,245,215,.9)'; c.beginPath(); c.moveTo(-26, -26); c.lineTo(26, 26); c.moveTo(26, -26); c.lineTo(-26, 26); c.stroke();
    c.lineWidth = 10; c.strokeStyle = '#d2462a'; c.stroke();
    c.lineWidth = 4; c.strokeStyle = `rgba(255,220,90,${.5 + .5 * Math.sin(t * 6)})`; c.beginPath(); c.arc(0, 0, 52 + Math.sin(t * 4) * 6, 0, TAU); c.stroke();
    c.restore(); c.globalAlpha = a;
    c.fillStyle = '#fff6c0'; star4(c, m.x + 30 * k, m.y - 26 * k, (5 + Math.sin(t * 8) * 2) * Math.max(.7, k));
    outlined(c, 'X marks the spot!', m.x, m.y - 50 * Math.max(.7, k), 16, '#ffe27a', 4); c.globalAlpha = 1;
  }
  function drawPick(c, p, t) {
    const v = K.view; c.fillStyle = 'rgba(4,8,14,.35)'; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const k = p.c.k, cx = cl(p.c.x, 120, 1160), cy = Math.max(170, p.c.y - 70 * Math.max(.6, k) - 90), R0 = 62, col = p.c.ch.beam;
    c.fillStyle = 'rgba(10,16,26,.85)'; c.beginPath(); c.arc(cx, cy, R0 + 16, 0, TAU); c.fill();
    c.lineWidth = 14; c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.arc(cx, cy, R0, 0, TAU); c.stroke();
    c.strokeStyle = col; c.shadowColor = col; c.beginPath(); c.arc(cx, cy, R0, p.zone - p.w / 2, p.zone + p.w / 2); c.stroke();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(cx, cy, R0, p.zone - .02, p.zone + .02); c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(p.ang); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(R0 + 12, 0); c.lineTo(8, -5); c.lineTo(8, 5); c.fill(); c.restore();
    c.fillStyle = '#d9b44a'; rr(c, cx - 13, cy - 18, 26, 30, 6); c.fill(); c.fillStyle = '#20160a'; c.beginPath(); c.arc(cx, cy - 6, 5, 0, TAU); c.fill(); c.fillRect(cx - 2, cy - 6, 4, 11);
    outlined(c, 'LOCK PICK! Click when the arrow is in the glow', cx, cy + R0 + 34, 18, '#ffffff', 5);
    outlined(c, 'Hit it: +' + p.bonus + ' extra rolls for a better prize', cx, cy + R0 + 56, 14, col, 4);
  }
  function drawBanners(c, t) {
    let y = 210;
    if (rush.on) { const a = .75 + .25 * Math.sin(t * 8); pill(c, 640 - 170, 116, 340, 40, `rgba(90,45,0,${a})`, '#ffb02e'); outlined(c, `⚡ CHEST RUSH  ${Math.ceil(rush.t)}s  ·  x2 coins`, 640, 137, 20, '#ffe0a0', 4); y = 230; }
    for (const b of banners) {
      const q = b.t / b.max, sc = q < .12 ? back(q / .12) : 1, a = q > .8 ? 1 - (q - .8) / .2 : 1;
      c.save(); c.globalAlpha = a; c.translate(640, y); c.scale(sc, sc); outlined(c, b.text, 0, 0, 44, b.col, 8); if (b.sub) outlined(c, b.sub, 0, 36, 20, '#ffffff', 5); c.restore(); c.globalAlpha = 1;
      y += b.sub ? 86 : 60;
    }
  }
  function drawWaves(c, t, sk = { night: 0 }) {
    // the sea washing up the sand and sliding back
    const wash = (Math.sin(t * .55) * .5 + .5), reach = 4 + wash * 16, y0 = SHORE;
    c.beginPath(); c.moveTo(LX, y0 - 2);
    for (let x = LX; x <= LX + LW; x += 40) c.lineTo(x, y0 + reach + Math.sin(x * .012 + t * 1.3) * 3 + Math.sin(x * .031 - t) * 1.5);
    c.lineTo(LX + LW, y0 - 2); c.closePath();
    c.fillStyle = 'rgba(120,225,215,.55)'; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = `rgba(255,255,255,${.55 + .3 * wash})`;
    c.beginPath(); for (let x = LX; x <= LX + LW; x += 40) { const yy = y0 + reach + Math.sin(x * .012 + t * 1.3) * 3 + Math.sin(x * .031 - t) * 1.5; x === LX ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.4)';
    c.beginPath(); for (let x = LX; x <= LX + LW; x += 40) { const yy = y0 - 5 + Math.sin(x * .02 + t * 2.1) * 1.5; x === LX ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
    // at night the surf glows blue
    if (sk.night > .05) {
      c.globalCompositeOperation = 'lighter'; c.lineWidth = 3; c.strokeStyle = `rgba(60,220,255,${.5 * sk.night})`;
      c.beginPath(); for (let x = LX; x <= LX + LW; x += 40) { const yy = y0 + reach + Math.sin(x * .012 + t * 1.3) * 3 + Math.sin(x * .031 - t) * 1.5; x === LX ? c.moveTo(x, yy) : c.lineTo(x, yy); } c.stroke();
      for (let i = 0; i < 40; i++) { const x = ((i * 151.3 + t * 12) % 1500) - 110, yy = y0 + reach * Math.random() + 1, a = (Math.sin(t * 4 + i * 2.7) * .5 + .5) * sk.night; c.fillStyle = `rgba(120,240,255,${a * .8})`; c.fillRect(x, yy, 2.5, 2.5); }
      c.globalCompositeOperation = 'source-over';
    }
  }
  function drawPedestals(c, t) {
    const { x, y } = SHRINE;
    for (let i = 0; i < 2; i++) {
      const px = x + (i ? 62 : -62), o = world.owners.find(w => w.n === i + 1), bob = Math.sin(t * 1.4 + i * 1.7) * 4;
      c.fillStyle = 'rgba(198,255,61,.2)'; c.beginPath(); c.ellipse(px, y - 70, 24 - bob * .5, 5, 0, 0, TAU); c.fill();
      drawToken(c, px, y - 112 + bob, 44, t + i * 1.3, { glow: (o ? .65 : 1) * (LOW ? .6 : 1), dim: !!o, rays: !LOW });
      const label = o ? o.name : world.left === null ? 'Waiting…' : 'Unclaimed';
      c.font = `15px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = Math.max(84, c.measureText(label).width + 22);
      c.fillStyle = o ? 'rgba(30,40,10,.82)' : 'rgba(40,30,15,.62)'; rr(c, px - w / 2, y + 4, w, 22, 11); c.fill();
      c.strokeStyle = o ? 'rgba(198,255,61,.9)' : 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = o ? LIME : '#fff6e0'; c.fillText(label, px, y + 15.5);
    }
  }
  const TORDER = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  function drawChestLive(c, ch, t) {
    const { x, y, k } = ch, sp = SPR[ch.ch.id], spo = SPR[ch.ch.id + '_o'], ci = CHESTS.indexOf(ch.ch);
    if (ch.st === 'dig') {
      const q = ch.t / .75, r0 = (18 + 34 * q) * k, jx = Math.sin(t * 70) * 1.6 * k * q;
      c.fillStyle = 'rgba(120,85,40,.3)'; c.beginPath(); c.ellipse(x + jx, y + 2 * k, r0 * 1.25, r0 * .32, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8cc92'; c.beginPath(); c.ellipse(x + jx, y - 2 * k * q, r0, r0 * .26 * (1 + q * .6), 0, Math.PI, 0); c.fill();
      c.strokeStyle = 'rgba(95,65,28,.65)'; c.lineWidth = Math.max(1, 1.6 * k); c.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + ch.seed, l = r0 * (.4 + .7 * q); c.beginPath(); c.moveTo(x + jx, y); c.lineTo(x + jx + Math.cos(a) * l * .5 + Math.sin(i * 3) * 3 * k, y + Math.sin(a) * l * .14); c.lineTo(x + jx + Math.cos(a) * l, y + Math.sin(a) * l * .28); c.stroke(); }
      if (ci >= 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = q * (.3 + ci * .12) * (.7 + .3 * Math.sin(t * 20)); c.drawImage(GLOW, x - r0 * 1.4, y - r0 * .9, r0 * 2.8, r0 * 1.4); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
      return;
    }
    let sx = 1, sy = 1, dy = 0, alpha = 1, rot = 0, img = sp, clipK = 1;
    if (ch.st === 'rise') {
      const q = ch.t / .6;
      if (ci >= 1) {
        // rarer chests come with a beam of light from the sky
        c.globalCompositeOperation = 'lighter';
        const bw = (44 - q * 20) * Math.max(.5, k), bg = c.createLinearGradient(0, y - 520, 0, y); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(1, ch.ch.beam);
        c.globalAlpha = (1 - q) * .8; c.fillStyle = bg; c.fillRect(x - bw / 2, y - 520, bw, 520); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      }
      // bursting up out of the sand: the bottom stays hidden below the ground line until it is out
      const p = back(q); dy = (1 - p) * 70 * k; clipK = 1; sy = .85 + .15 * p; sx = 1.12 - .12 * p;
    } else if (ch.st === 'idle') {
      const b = Math.sin(t * 3 + ch.seed); sy = 1 + b * .025; sx = 1 - b * .02;
      const left = ch.life - ch.t; if (left < 2.2) alpha = .55 + .45 * Math.abs(Math.sin(t * (left < 1 ? 16 : 9)));
    } else if (ch.st === 'open') {
      const q = Math.min(1, ch.t / .6); rot = Math.sin(ch.t * 46) * .07 * (0.3 + q); sy = 1 - q * .08; sx = 1 + q * .06;
    } else if (ch.st === 'opened') {
      img = spo; const q = ch.t; if (q < .15) { sy = 1.15 - q; sx = .9 + q * .5; } alpha = q > 1.1 ? Math.max(0, 1 - (q - 1.1) / .5) : 1;
    } else if (ch.st === 'gone') { const q = ch.t / .5; dy = q * 70 * k; alpha = 1 - q * .5; }
    // its shadow and the dent it makes in the sand
    c.fillStyle = 'rgba(110,75,30,.32)'; c.beginPath(); c.ellipse(x + 6 * k, y + 2 * k, 46 * k, 11 * k, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,240,205,.35)'; c.beginPath(); c.ellipse(x, y + 5 * k, 42 * k, 7 * k, 0, 0, Math.PI); c.fill();
    if (ch.st === 'idle' || ch.st === 'rise' || ch.st === 'open') {
      if (ci >= 1) {
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = (.16 + ci * .08) * alpha;
        c.drawImage(GLOW, x - (70 + ci * 10) * k, y - (86 + ci * 10) * k, (140 + ci * 20) * k, (110 + ci * 20) * k);
        c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
        if (ci >= 3) for (let q = 0; q < 3; q++) { const a = t * 1.2 + q * 2.1 + ch.seed; c.fillStyle = ch.ch.beam; c.globalAlpha = .75 * alpha; star4(c, x + Math.cos(a) * 46 * k, y - 34 * k + Math.sin(a) * 24 * k, (3.5 + Math.sin(t * 4 + q) * 1.5) * Math.max(.6, k)); c.globalAlpha = 1; }
      }
      if ((rollReady() || ch.pulse) && !K.bot) {
        c.globalAlpha = (.4 + .25 * Math.sin(t * 4)) * alpha; c.strokeStyle = LIME; c.lineWidth = 2;
        c.beginPath(); c.ellipse(x, y, (46 + Math.sin(t * 3) * 3) * k, 12 * k, 0, 0, TAU); c.stroke();
        if (ch.pulse) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .5 + .3 * Math.sin(t * 20); c.drawImage(GLOW, x - 80 * k, y - 104 * k, 160 * k, 136 * k); c.globalCompositeOperation = 'source-over'; }
        c.globalAlpha = 1;
      }
    }
    c.save();
    if (ch.st === 'rise' || ch.st === 'gone') { c.beginPath(); c.rect(x - 80 * k, y - 140 * k, 160 * k, 140 * k + 4 * k); c.clip(); }
    c.globalAlpha = alpha; c.translate(x, y + dy); c.rotate(rot); c.scale(sx * k, sy * k);
    c.drawImage(img, -CW / 2, -(CH - 6), CW, CH);
    if (ch.st === 'idle') {
      const g0 = ((t * .7 + ch.seed) % 2.6) - .3;
      if (g0 < 1) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .55 * alpha; c.fillStyle = '#ffffff'; c.beginPath(); const gx = -40 + g0 * 80; c.moveTo(gx, -60); c.lineTo(gx + 10, -60); c.lineTo(gx - 6, -2); c.lineTo(gx - 16, -2); c.fill(); c.globalCompositeOperation = 'source-over'; }
    }
    c.restore();
    if (ch.st === 'open' && ch.item) {
      // the lock glows through the rarity colours, slower and slower, and settles on the real one just before it bursts
      const q = Math.min(1, ch.t / ch.od), tr = TIERS[ch.item.t];
      let col = tr.c;
      if (q < .8) { const ph = 9 * (1 - Math.pow(1 - q / .8, 2)), top = Math.max(2, tr.r); col = TIERS[TORDER[Math.floor(ph * 2 + ch.seed) % (top + 1)]].c; }
      const gx = x, gy = y - 38 * k, rad = (34 + 40 * q + (q > .8 ? tr.r * 10 : 0)) * Math.max(.5, k);
      c.globalCompositeOperation = 'lighter';
      const rg = c.createRadialGradient(gx, gy, 2, gx, gy, rad); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = .45 + .45 * q; c.fillStyle = rg; c.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
      c.fillStyle = col; c.globalAlpha = .6 + .4 * q; c.fillRect(x - 31 * k, y - 37.5 * k, 62 * k, Math.max(1, 2.2 * k));
      for (let i = -1; i <= 1; i++) { c.globalAlpha = q * .35; c.beginPath(); c.moveTo(x + i * 18 * k - 3 * k, y - 38 * k); c.lineTo(x + i * 18 * k + 3 * k, y - 38 * k); c.lineTo(x + i * 30 * k + 8 * k, y - (60 + q * 60) * k); c.lineTo(x + i * 30 * k - 8 * k, y - (60 + q * 60) * k); c.fill(); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (ch.st === 'opened' && ch.t < 1.2) {
      const col = TIERS[ch.item.t].c, q = 1 - ch.t / 1.2;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = q * .8;
      const lg = c.createLinearGradient(0, y - 180 * k, 0, y - 38 * k); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, col);
      c.fillStyle = lg; c.beginPath(); c.moveTo(x - 27 * k, y - 40 * k); c.lineTo(x + 27 * k, y - 40 * k); c.lineTo(x + 60 * k, y - 190 * k); c.lineTo(x - 60 * k, y - 190 * k); c.fill();
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }
  function drawCursor(c) {
    c.save(); c.translate(cursor.x, cursor.y); c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 22); c.lineTo(6, 16); c.lineTo(11, 26); c.lineTo(15, 24); c.lineTo(10, 14); c.lineTo(18, 14); c.closePath(); c.fill(); c.stroke(); c.restore();
  }
  function outlined(c, text, x, y, size, col, lw = 5) { c.font = `${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = lw; c.strokeStyle = 'rgba(0,0,0,.55)'; c.strokeText(text, x, y); c.fillStyle = col; c.fillText(text, x, y); }
  function drawFx(c, f) {
    const q = f.t / f.max;
    if (f.k === 'ring') {
      c.globalAlpha = 1 - q; c.strokeStyle = f.c; c.lineWidth = (3 * (1 - q) + 1) * Math.max(.6, f.kk);
      c.beginPath(); c.ellipse(f.x, f.y, f.r * ease(q), f.r * ease(q) * .26, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
    } else if (f.k === 'rays') {
      c.save(); c.translate(f.x, f.y); c.rotate(f.t * .8); c.globalCompositeOperation = 'lighter';
      const r = f.s * (.6 + ease(Math.min(1, q * 3)) * .6), rg = c.createRadialGradient(0, 0, 4, 0, 0, r); rg.addColorStop(0, f.c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = (1 - q) * .7; c.fillStyle = rg;
      for (let i = 0; i < 12; i++) { const b = i * TAU / 12; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, b, b + .13); c.closePath(); c.fill(); }
      c.restore();
    } else if (f.k === 'item') {
      const up = ease(Math.min(1, q * 2.2)), a = q > .75 ? 1 - (q - .75) / .25 : 1, s = (44 + 18 * back(Math.min(1, q * 3))) * f.s;
      c.globalAlpha = a; const iy = f.y - 30 * f.s - up * 70 * f.s; c.drawImage(ICONS[f.it.id], f.x - s / 2, iy - s / 2, s, s);
      const ty = iy + s / 2 + 12; outlined(c, f.it.name, f.x, ty, 18, TIERS[f.it.t].c); outlined(c, '+' + f.gain, f.x, ty + 20, 16, '#ffd94a');
      if (f.isNew) outlined(c, 'NEW!', f.x, iy - s / 2 - 8, 16, '#ffffff');
      c.globalAlpha = 1;
    } else if (f.k === 'miss') {
      const a = q < .1 ? q * 10 : 1 - Math.max(0, (q - .6) / .4);
      c.globalAlpha = a; drawToken(c, f.x, f.y - q * 20, 18, K.t * 2, { glow: .3, rings: false });
      outlined(c, 'Pulse roll: not this time', f.x, f.y - q * 20 + 24, 14, '#e9ffb0', 4); c.globalAlpha = 1;
    } else if (f.k === 'call') {
      const sc = q < .15 ? back(q / .15) : 1, a = q > .7 ? 1 - (q - .7) / .3 : 1; c.globalAlpha = a;
      c.save(); c.translate(f.x, f.y - q * 18); c.scale(sc, sc); outlined(c, f.text, 0, 0, Math.round(26 * f.s), f.c, 6); c.restore(); c.globalAlpha = 1;
    } else if (f.k === 'pop') { c.globalAlpha = 1 - q; outlined(c, f.text, f.x, f.y - q * 40, 18, '#ffd94a'); c.globalAlpha = 1; }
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
    hudCoin = { x: L + 24, y: T + 23 };
    pill(c, L, T, 190, 46, 'rgba(8,16,26,.72)', coinBump > 0 ? `rgba(255,230,120,${.45 + coinBump * .55})` : 'rgba(255,217,74,.45)');
    { const b = 1 + coinBump * .25; coinIcon(c, L + 24, T + 23, 15 * b); c.save(); c.translate(L + 46, T + 25); c.scale(1 + coinBump * .12, 1 + coinBump * .12); c.font = `28px ${FONT}`; c.textAlign = 'left'; c.fillStyle = coinBump > .3 ? '#fff6c0' : '#ffe27a'; c.fillText(fmt(Math.round(shown ?? K.save.coins)), 0, 0); c.restore(); }
    // beach level and how close the next one is
    pill(c, L, T + 54, 190, 30, 'rgba(8,16,26,.62)');
    c.font = `16px ${FONT}`; c.textAlign = 'left'; c.fillStyle = LIME; c.fillText('LV ' + S.lvl, L + 12, T + 70);
    { const bx = L + 64, bw = 112, f = cl(S.xp / need(S.lvl), 0, 1); c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, bx, T + 64, bw, 10, 5); c.fill(); c.fillStyle = LIME; rr(c, bx, T + 64, Math.max(10, bw * f), 10, 5); c.fill(); }
    if (streak >= 2) { const m = 1 + Math.min(streak, 10) * .05; pill(c, L, T + 90, 190, 30, `rgba(90,30,10,${.7 + .1 * Math.sin(t * 6)})`, 'rgba(255,150,60,.8)'); c.font = `16px ${FONT}`; c.textAlign = 'left'; c.fillStyle = '#ffcf8a'; c.fillText(`🔥 ${streak} streak  x${m.toFixed(2)}`, L + 12, T + 106); }
    // the world prizes: how many are left, and this account's roll
    const cx = 640, w = 500;
    pill(c, cx - w / 2, T, w, 46, 'rgba(8,16,26,.8)', 'rgba(198,255,61,.6)');
    const seg = (x0, draw, txt, col) => { draw(x0); c.font = `19px ${FONT}`; c.textAlign = 'left'; c.fillStyle = col; c.fillText(txt, x0 + 20, T + 24); };
    const tl = world.left, ul = worldLeft('update'), wl = worldLeft('wish');
    seg(cx - 236, x0 => drawToken(c, x0 + 6, T + 23, 20, t, { glow: .35, rings: false }), (tl ?? 2) + '/2 tokens', LIME);
    seg(cx - 96, x0 => drawTicket(c, x0 + 4, T + 23, 30, 'update', t * .6, { glow: 0 }), (ul ?? 5) + '/5', '#ffd23f');
    seg(cx - 10, x0 => drawTicket(c, x0 + 4, T + 23, 30, 'wish', t * .6 + 1, { glow: 0 }), (wl ?? 5) + '/5', '#cfa0ff');
    c.font = `13px ${FONT}`; c.fillStyle = '#8fa3b3'; c.textAlign = 'right'; c.fillText('LEFT IN THE WORLD', cx + w / 2 - 14, T + 24);
    let sub = '', subC = '#cfe0ee', prog = -1;
    if (roll.msgT > 0) { sub = roll.msg; subC = '#ffb3b3'; }
    else if (!wantable()) sub = S.won.token ? `You own Pulse Token #${S.won.token}. Forever.` : 'Nothing left for you to win from the world prizes.';
    else if (roll.signed === false) sub = 'Sign in on Pulsebox to roll for the world prizes';
    else if (roll.busy) { sub = 'Rolling for a world prize…'; subC = LIME; }
    else if (rollReady()) { sub = 'PULSE ROLL READY: open any chest'; subC = LIME; }
    else { const left = (S.next || 0) - nowMs(); sub = 'Next Pulse roll in ' + mmss(Math.max(0, left)); prog = 1 - cl(left / 45000, 0, 1); }
    c.font = `15px ${FONT}`; const sw = Math.max(270, c.measureText(sub).width + 30);
    pill(c, cx - sw / 2, T + 52, sw, 28, rollReady() ? `rgba(60,90,10,${.65 + .2 * Math.sin(t * 5)})` : 'rgba(8,16,26,.66)', rollReady() ? LIME : null);
    if (prog >= 0) { c.save(); rr(c, cx - sw / 2, T + 52, sw, 28, 14); c.clip(); c.fillStyle = 'rgba(198,255,61,.18)'; c.fillRect(cx - sw / 2, T + 52, sw * prog, 28); c.restore(); }
    c.textAlign = 'center'; c.fillStyle = subC; c.fillText(sub, cx, T + 67);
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
    if (scared > 0) outlined(c, `The chests are hiding… ${Math.ceil(scared)}`, 640, 470, 26, '#ffffff', 6);
  }
  function dim(c, a) { const v = K.view; c.fillStyle = `rgba(4,8,14,${a})`; c.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
  function drawReveal(c, r, t) {
    const tr = TIERS[r.it.t], q = r.t, inA = ease(Math.min(1, q * 4)), out = r.max - q < .3 ? (r.max - q) / .3 : 1, a = inA * out;
    c.save(); c.globalAlpha = a; dim(c, .62);
    c.translate(640, 330);
    c.save(); c.rotate(t * .5); c.globalCompositeOperation = 'lighter';
    const rg = c.createRadialGradient(0, 0, 20, 0, 0, 360); rg.addColorStop(0, tr.c); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.globalAlpha = a * .45;
    for (let i = 0; i < 18; i++) { const b = i * TAU / 18; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 360, b, b + .07); c.closePath(); c.fill(); }
    c.globalAlpha = a * .5; c.drawImage(GLOW, -170, -170, 340, 340); c.restore();
    c.globalAlpha = a;
    const s = 150 * back(Math.min(1, q * 2.5)); c.drawImage(ICONS[r.it.id], -s / 2, -s / 2 - 20, s, s);
    outlined(c, tr.n.toUpperCase() + '!', 0, -150, 58, tr.c, 8);
    outlined(c, r.it.name, 0, 100, 40, '#ffffff', 8);
    outlined(c, `1 in ${r.it.odds.toLocaleString()}   ·   +${r.gain} coins${r.isNew ? '   ·   NEW!' : ''}`, 0, 142, 22, '#ffe27a');
    outlined(c, r.it.say, 0, 174, 18, '#cfe0ee');
    c.restore();
  }
  function drawWorldShow(c, s, t) {
    const q = s.t, v = K.view, W0 = WORLD[s.kind], col = s.kind === 'token' ? LIME : s.kind === 'update' ? '#ffd23f' : '#b46bff';
    dim(c, Math.min(.92, q * 1.2));
    c.save(); c.translate(640, 300);
    if (q > .8) {
      const bk = Math.min(1, (q - .8) / .4); c.globalCompositeOperation = 'lighter';
      const bg = c.createLinearGradient(0, v.y0 - 300, 0, 0); bg.addColorStop(0, 'rgba(255,255,255,0)'); bg.addColorStop(1, col);
      c.globalAlpha = bk * (q < 2 ? .8 : .35); c.fillStyle = bg; const bw = 60 + 120 * bk; c.fillRect(-bw / 2, v.y0 - 300, bw, 300 - v.y0);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    if (q > 1.1) {
      const p = back(Math.min(1, (q - 1.1) / .7)), size = 160 * p;
      if (q < 1.15) { K.shake(14); K.flash(col, .6); }
      for (let i = 0; i < 3; i++) { const rk = ((q - 1.1) * .7 + i / 3) % 1; c.globalAlpha = (1 - rk) * .6; c.strokeStyle = i % 2 ? '#ffffff' : col; c.lineWidth = 3; const z = size * (1 + rk * 1.6); rr(c, -z / 2, -z / 2, z, z, z * .3); c.stroke(); }
      c.globalAlpha = 1;
      if (s.kind === 'token') drawToken(c, 0, 0, Math.max(1, size), t, { spin: 1.1 });
      else drawTicket(c, 0, 0, Math.max(2, size * 1.7), s.kind, t, { spin: .9 });
    }
    if (q > 1.9) {
      const a = ease((q - 1.9) / .5); c.globalAlpha = a;
      outlined(c, W0.name.toUpperCase(), 0, -190, 74, col, 10);
      outlined(c, `#${s.n} of only ${W0.total} in the whole world`, 0, 160, 30, '#ffffff', 6);
      outlined(c, W0.what, 0, 198, 21, '#f0f4ff', 5);
      if (roll.noName) outlined(c, 'Pick a username on the Pulsebox leaderboard so your name is shown.', 0, 232, 18, CYAN, 5);
      if (q > 4 && !noteOpen()) { c.globalAlpha = .6 + .4 * Math.sin(t * 4); outlined(c, 'tap to continue', 0, roll.noName ? 266 : 240, 18, '#cfe0ee', 4); }
    }
    c.restore();
  }
  function worldSound(kind) {
    K.sfx(55, 1.4, 'sawtooth', .08, 40); K.noise(1, .08, 200);
    const base = kind === 'token' ? 523 : kind === 'update' ? 587 : 659;
    setTimeout(() => { K.sfx(110, 1.2, 'sine', .2, -40); K.noise(.6, .2, 600); K.chime(base, [0, 4, 7, 12, 16, 19, 24, 28, 31]); }, 1100);
    setTimeout(() => K.chime(base * 1.5, [0, 4, 7, 12, 16, 19, 24]), 1900);
  }
  GAME.pose = () => {
    init(); chests = []; poseMode = true;
    const put = (x, y, id) => chests.push({ x, y, k: kOfY(y), ch: CHESTS.find(c => c.id === id), st: 'idle', t: .2, life: 99, seed: x });
    put(250, 470, 'wood'); put(1000, 430, 'gold'); put(470, 600, 'prism'); put(860, 610, 'crystal');
  };

  /* ---------- shop, collection and the ticket request (page elements over the canvas) ---------- */
  let ui = null, panelKind = '';
  const panelOpen = () => !!(ui && !ui.panel.hidden);
  const noteOpen = () => !!(ui && !ui.note.hidden);
  function buildUI() {
    const st = document.createElement('style');
    st.textContent = `
#pcBtns{position:fixed;top:max(14px,env(safe-area-inset-top));right:14px;display:flex;flex-direction:column;align-items:stretch;gap:8px;z-index:5;width:196px}
#pcBtns button{white-space:nowrap}
#pcBtns button{font:20px ${FONT};color:#0a0c12;background:${LIME};border:0;border-radius:14px;padding:9px 16px;cursor:pointer;box-shadow:0 4px 0 #6f9a12,0 0 18px rgba(198,255,61,.35)}
#pcBtns button.b3{background:#ffd23f;box-shadow:0 4px 0 #b8860b,0 0 18px rgba(255,210,63,.3)}
#pcBtns button.b4{background:linear-gradient(90deg,#ffb02e var(--f,0%),#3a4652 var(--f,0%));color:#fff;box-shadow:0 4px 0 #222b35}
#pcBtns button.b4.ready{background:#ffb02e;color:#2a1600;box-shadow:0 4px 0 #a86a00,0 0 26px rgba(255,176,46,.8);animation:pcPulse .7s ease-in-out infinite alternate}
@keyframes pcPulse{to{transform:scale(1.07)}}
.pc-goal{padding:12px 14px;border-radius:16px;background:rgba(255,255,255,.05);margin-bottom:10px;border:2px solid transparent}
.pc-goal.done{border-color:#ffd23f;background:rgba(255,210,63,.08)}
.pc-goal h3{margin:0 0 6px;font:19px ${FONT};color:#fff;display:flex;justify-content:space-between;gap:10px}
.pc-goal h3 span{color:#ffe27a}
.pc-bar{height:12px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}.pc-bar i{display:block;height:100%;background:linear-gradient(90deg,#ffd23f,#ffb02e)}
.pc-tip{display:grid;grid-template-columns:40px 1fr;gap:10px;align-items:center;margin:8px 0;color:#cfe0ee;font-weight:700;font-size:14px;line-height:1.45}.pc-tip b{color:#fff}.pc-tip .ic{font-size:28px;text-align:center}
#pcBtns button.b2{background:#29e0ff;box-shadow:0 4px 0 #128aa0,0 0 18px rgba(41,224,255,.3)}
#pcBtns button:active{transform:translateY(3px);box-shadow:0 1px 0 #6f9a12}
#pcBtns b{font-weight:400;opacity:.7;margin-left:4px}
#pcPanel,#pcNote{position:fixed;inset:0;z-index:6;display:grid;place-items:center;background:rgba(3,8,14,.6);backdrop-filter:blur(3px)}
#pcNote{z-index:7;background:rgba(3,8,14,.35)}
#pcPanel[hidden],#pcNote[hidden]{display:none}
.pc-card{width:min(780px,94vw);max-height:88vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#14202c,#0c141d);border:2px solid rgba(198,255,61,.45);border-radius:22px;box-shadow:0 20px 60px rgba(0,0,0,.6);color:#e8f0f6;font-family:Nunito,system-ui,sans-serif;overflow:hidden}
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
.pc-note{color:#8fa3b3;font-size:13px;font-weight:700;margin:8px 2px 0;line-height:1.5}
.pc-sec{font:20px ${FONT};color:#fff;margin:4px 2px 10px;letter-spacing:.03em}
.pc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:10px}
.pc-it{position:relative;border-radius:16px;padding:10px 8px 10px;text-align:center;background:rgba(255,255,255,.05);border:2px solid var(--c);box-shadow:inset 0 0 22px color-mix(in srgb,var(--c) 22%,transparent)}
.pc-it .e{font-size:44px;line-height:1.15;height:52px}
.pc-it.no .e{filter:brightness(0) opacity(.35)}
.pc-it h4{margin:4px 0 0;font:16px ${FONT};color:var(--c)}
.pc-it small{display:block;color:#a9bccb;font-weight:800;font-size:12px}
.pc-it .n{position:absolute;top:6px;right:8px;font:14px ${FONT};color:#fff;opacity:.8}
.pc-wp{display:grid;gap:10px;margin-bottom:16px}
.pc-w{display:grid;grid-template-columns:120px 1fr;gap:14px;align-items:center;border-radius:18px;padding:12px;background:radial-gradient(circle at 15% 50%,color-mix(in srgb,var(--c) 22%,transparent),rgba(255,255,255,.03) 60%);border:2px solid var(--c)}
.pc-w h4{margin:0;font:24px ${FONT};color:var(--c)}
.pc-w p{margin:4px 0 0;color:#cfe0ee;font-weight:700;font-size:14px;line-height:1.5}
.pc-w .own{color:#8fa3b3}
.pc-w button{margin-top:8px;font:17px ${FONT};border:0;border-radius:12px;padding:8px 14px;cursor:pointer;background:var(--c);color:#14081f}
.pc-nc{width:min(560px,94vw);background:linear-gradient(180deg,#1b1530,#0e0b1a);border:2px solid var(--c);border-radius:22px;padding:20px;color:#eef;font-family:Nunito,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.6)}
.pc-nc h3{margin:0 0 6px;font:28px ${FONT};color:var(--c)}
.pc-nc p{margin:0 0 12px;color:#c9cbe6;font-weight:700;line-height:1.5}
.pc-nc textarea{width:100%;box-sizing:border-box;min-height:120px;border-radius:14px;border:2px solid rgba(255,255,255,.15);background:rgba(0,0,0,.35);color:#fff;font:16px Nunito,system-ui,sans-serif;padding:12px;resize:vertical}
.pc-nc .row{display:flex;gap:10px;justify-content:flex-end;margin-top:12px;align-items:center}
.pc-nc .err{flex:1;color:#ffb3b3;font-weight:800;font-size:14px}
.pc-nc button{font:19px ${FONT};border:0;border-radius:12px;padding:10px 16px;cursor:pointer}
.pc-nc .go{background:var(--c);color:#14081f}.pc-nc .later{background:rgba(255,255,255,.1);color:#fff}
@media (max-width:760px){#pcBtns{width:auto;top:auto;right:62px;bottom:max(14px,env(safe-area-inset-bottom));flex-direction:row}#pcBtns button{font-size:15px;padding:7px 10px}.pc-w{grid-template-columns:84px 1fr}}`;
    document.head.appendChild(st);
    document.body.insertAdjacentHTML('beforeend', `<div id="pcBtns" hidden><button id="pcRush" class="b4">⚡ Rush</button><button id="pcGoals" class="b3">🎯 Goals<b id="pcGoalsN"></b></button><button id="pcShop">🛒 Shop</button><button id="pcBook" class="b2">📖 Collection<b id="pcBookN"></b></button></div>
<div id="pcPanel" hidden><div class="pc-card"><div class="pc-head"><h2 id="pcTitle"></h2><span class="pc-coins" id="pcCoins"></span><button class="pc-x" id="pcX" aria-label="Close">✕</button></div><div id="pcBody"></div></div></div>
<div id="pcNote" hidden><div class="pc-nc" id="pcNc"><h3 id="pcNh"></h3><p id="pcNp"></p><textarea id="pcNt" maxlength="600"></textarea><div class="row"><span class="err" id="pcNe"></span><button class="later" id="pcNl">Later</button><button class="go" id="pcNs">Send</button></div></div></div>`);
    const $$ = id => document.getElementById(id);
    ui = { rush: $$('pcRush'), goalsN: $$('pcGoalsN'), btns: $$('pcBtns'), panel: $$('pcPanel'), body: $$('pcBody'), title: $$('pcTitle'), coins: $$('pcCoins'), bookN: $$('pcBookN'), note: $$('pcNote') };
    $$('pcShop').onclick = () => openPanel('shop');
    $$('pcBook').onclick = () => openPanel('book');
    $$('pcGoals').onclick = () => openPanel('goals');
    $$('pcRush').onclick = () => startRush();
    $$('pcX').onclick = closePanel;
    ui.panel.addEventListener('pointerdown', e => { if (e.target === ui.panel) closePanel(); });
    $$('pcNl').onclick = closeNote;
    $$('pcNs').onclick = async () => {
      const kind = ui.note.dataset.kind, text = $$('pcNt').value.trim();
      if (text.length < 3) { $$('pcNe').textContent = 'Write what you want first.'; return; }
      $$('pcNs').disabled = true; $$('pcNe').textContent = 'Sending…';
      const err = await sendNote(kind, text); $$('pcNs').disabled = false;
      if (err) { $$('pcNe').textContent = err; return; }
      $$('pcNe').textContent = ''; closeNote(); roll.msg = 'Sent! The Pulsebox team has your request.'; roll.msgT = 4; K.chime(784, [0, 4, 7, 12]); refreshUI();
    };
  }
  function openNote(kind) {
    if (!ui) return; const upd = kind === 'update';
    ui.note.dataset.kind = kind; ui.note.hidden = false;
    document.getElementById('pcNc').style.setProperty('--c', upd ? '#ffd23f' : '#b46bff');
    document.getElementById('pcNh').textContent = upd ? 'Your Update Ticket' : 'Your Wish Ticket';
    document.getElementById('pcNp').textContent = upd ? 'Which game, and what update do you want? Be as clear as you can. The Pulsebox team will read it and make it happen (it has to fit Pulsebox: friendly, no gore).' : 'What one thing do you want added, and to which game? A skin, a level, a weapon, a pet, anything. The Pulsebox team will read it and make it happen (it has to fit Pulsebox: friendly, no gore).';
    document.getElementById('pcNe').textContent = ''; setTimeout(() => document.getElementById('pcNt').focus(), 50);
  }
  function closeNote() { if (ui) ui.note.hidden = true; }
  function syncButtons() { if (ui) { const show = K.state === 'play' && !K.bot && !worldShow; if (ui.btns.hidden === show) ui.btns.hidden = !show; } }
  function openPanel(kind) { if (!ui || K.bot) return; panelKind = kind; ui.panel.hidden = false; K.audio(); K.sfx(520, .06, 'triangle', .06); renderPanel(); }
  function closePanel() { if (ui) ui.panel.hidden = true; }
  function refreshUI() {
    if (!ui || !S) return;
    ui.bookN.textContent = ' ' + ITEMS.filter(i => S.inv[i.id]).length + '/' + ITEMS.length;
    ensureGoals(); ui.goalsN.textContent = ' ' + S.goals.list.filter(g => g.done).length + '/3';
    const f = Math.round(100 * (S.rushM || 0) / RUSHN), rdy = f >= 100 && !rush.on; ui.rush.style.setProperty('--f', f + '%'); ui.rush.classList.toggle('ready', rdy); ui.rush.textContent = rush.on ? '⚡ Rushing!' : rdy ? '⚡ RUSH! (R)' : '⚡ Rush ' + (S.rushM || 0) + '/' + RUSHN; ui.rush.disabled = !rdy;
    if (panelOpen()) renderPanel();
  }
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  function worldCard(kind) {
    const W0 = WORLD[kind], col = kind === 'token' ? LIME : kind === 'update' ? '#ffd23f' : '#b46bff';
    const left = worldLeft(kind), owners = kind === 'token' ? world.owners : world.tickets && world.tickets[kind] ? world.tickets[kind].owners : [];
    const mine = S.won[kind];
    const status = mine ? `You found ${W0.name} #${mine}!` : left === 0 ? 'All found. Gone forever.' : left === null ? `Only ${W0.total} will ever exist.` : `${left} of ${W0.total} still out there.`;
    const btn = mine && kind !== 'token' && !S.sent[kind] ? `<button data-note="${kind}">Send your request</button>` : mine && kind !== 'token' ? '<p class="own">Request sent. The Pulsebox team has it.</p>' : '';
    return `<div class="pc-w" style="--c:${col}"><canvas data-art="${kind}" width="240" height="240" style="width:120px;height:120px"></canvas><div><h4>${W0.name.toUpperCase()}</h4><p>${W0.what}</p><p>${status}</p>${owners.length ? `<p class="own">${owners.map(o => `#${o.n}: <b style="color:${col}">${esc(o.name)}</b>`).join(' · ')}</p>` : ''}${btn}</div></div>`;
  }
  let artRaf = 0;
  function renderPanel() {
    ui.coins.innerHTML = '🪙 ' + fmt(K.save.coins);
    cancelAnimationFrame(artRaf);
    if (panelKind === 'goals') {
      ensureGoals(); ui.title.textContent = 'Goals';
      ui.body.innerHTML = `<div class="pc-sec">TODAY'S GOALS</div>` + S.goals.list.map(g => `<div class="pc-goal ${g.done ? 'done' : ''}"><h3>${GOALS.find(q => q.id === g.id).what(g.n)}<span>${g.done ? '✔ +' + g.pay : '🪙 ' + g.pay}</span></h3><div class="pc-bar"><i style="width:${Math.round(100 * g.have / g.n)}%"></i></div><p class="pc-note" style="margin:6px 0 0">${g.have} / ${g.n}</p></div>`).join('')
        + `<p class="pc-note">Finish all three for +600 coins and a Crystal Chest. New goals every day.</p>`
        + `<div class="pc-sec" style="margin-top:14px">BEACH LEVEL ${S.lvl}</div><div class="pc-bar"><i style="width:${Math.round(100 * S.xp / need(S.lvl))}%;background:${LIME}"></i></div><p class="pc-note">${S.xp} / ${need(S.lvl)} XP. Every chest gives XP (rarer prizes give more). Next level: +${40 + (S.lvl + 1) * 25} coins.</p>`
        + `<div class="pc-sec" style="margin-top:14px">HOW TO EARN MORE</div>
<div class="pc-tip"><span class="ic">⚡</span><span><b>Chest Rush:</b> every ${RUSHN} chests fills the Rush button. Press it (or R) for 20 seconds of chests everywhere, all paying double.</span></div>
<div class="pc-tip"><span class="ic">🔐</span><span><b>Lock picks:</b> Gold, Crystal and Prism chests have a lock. Click when the arrow is in the glow for extra rolls (a better prize).</span></div>
<div class="pc-tip"><span class="ic">❌</span><span><b>X marks the spot:</b> now and then an X appears in the sand. Click it fast to dig up a Gold chest or better.</span></div>
<div class="pc-tip"><span class="ic">🔥</span><span><b>Streaks:</b> don't let a chest burrow away. Every chest in a row adds 5% coins, up to +50%. Grab one the moment it pops up for +25%.</span></div>
<div class="pc-tip"><span class="ic">🦀</span><span><b>Crabs:</b> pinch them for a few coins.</span></div>`;
      return;
    }
    if (panelKind === 'shop') {
      ui.title.textContent = 'Shop';
      ui.body.innerHTML = UPS.map(u => {
        const l = S.up[u.id], max = u.cost.length, cost = u.cost[l];
        return `<div class="pc-up"><div class="ic">${u.icon}</div><div><h3>${u.name}</h3><p>${u.what}</p><div class="pips">${u.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div></div>
<button class="pc-buy" data-u="${u.id}" ${l >= max || K.save.coins < cost ? 'disabled' : ''}>${l >= max ? 'MAX' : '🪙 ' + fmt(cost)}</button></div>`;
      }).join('') + `<p class="pc-note">Upgrades bring more chests, never better odds for the world prizes: a Pulse roll comes at most once every 45 seconds, the same for everyone.</p>`;
      ui.body.querySelectorAll('.pc-buy').forEach(b => b.onclick = () => {
        const u = UPS.find(x => x.id === b.dataset.u), l = S.up[u.id], cost = u.cost[l];
        if (l >= u.cost.length || K.save.coins < cost) return;
        K.save.coins -= cost; S.up[u.id]++; K.persist(); K.chime(660, [0, 4, 7, 12]); renderPanel();
      });
    } else {
      ui.title.textContent = 'Collection';
      ui.body.innerHTML = `<div class="pc-sec">WORLD PRIZES</div><div class="pc-wp">${['token', 'update', 'wish'].map(worldCard).join('')}</div>
<p class="pc-note" style="margin:-6px 2px 14px">Rolled by the Pulsebox server: one Pulse roll every 45 seconds per account at most, the same for everyone. One of each per account.</p>
<div class="pc-sec">CHEST PRIZES · ${ITEMS.filter(i => S.inv[i.id]).length}/${ITEMS.length}</div><div class="pc-grid">${BYODDS.map(it => {
        const n = S.inv[it.id] || 0, col = TIERS[it.t].c;
        return `<div class="pc-it ${n ? '' : 'no'}" style="--c:${n ? col : '#3a4652'}">${n ? `<span class="n">×${fmt(n)}</span>` : ''}<div class="e">${it.e}</div><h4>${n ? it.name : '???'}</h4><small>${TIERS[it.t].n} · 1 in ${it.odds.toLocaleString()}</small><small style="color:#ffe27a">🪙 ${sellOf(it)}</small></div>`;
      }).join('')}</div><p class="pc-note">Chests: Wooden (1 roll), Iron (best of 2), Gold (best of 4), Crystal (best of 10), Prism (best of 30). Crabs pinched: ${S.crabs || 0}.</p>`;
      ui.body.querySelectorAll('[data-note]').forEach(b => b.onclick = () => openNote(b.dataset.note));
      const arts = [...ui.body.querySelectorAll('canvas[data-art]')];
      const loop = () => {
        if (!panelOpen() || !arts[0] || !arts[0].isConnected) return;
        const tt = performance.now() / 1000;
        for (const cv2 of arts) { const c = cv2.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 240, 240); c.setTransform(2, 0, 0, 2, 0, 0); if (cv2.dataset.art === 'token') drawToken(c, 60, 60, 50, tt); else drawTicket(c, 60, 60, 96, cv2.dataset.art, tt); }
        artRaf = requestAnimationFrame(loop);
      };
      loop();
    }
  }
})();
