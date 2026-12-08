/* Bloodbath Blvd (id wreck-city): a 3D cartoon city where you walk, steal cars, drive and cause mayhem. Shoot people and they go out
   in cartoon-gory style: blood sprays, heads and limbs fly, explosions burst bodies into chunks, cars flatten them and
   leave red tire tracks. Zombie mode sends waves of the dead at you instead of the cops. Rack up mayhem combos, outrun a five-star police response, and spend your cash on guns.
   Built from the numbered parts in this folder, joined in name order:
     00-game.js    the GAME header, helpers and the save
     10-data.js    weapons, cars, people, shops, rampages
     20-world.js   the city: generation, tiles, collision, the road network, drawing the ground and buildings
     30-gore.js    blood, pools, gibs, corpses, the stain layer that keeps blood on the ground
     40-people.js  pedestrians, cops, SWAT, the player on foot, drawing people
     50-cars.js    cars: driving, traffic, police chases, damage, fire and explosions; the helicopter
     60-combat.js  guns, bullets, rockets, grenades, flames, damage and deaths
     70-play.js    the run: spawning, wanted level, mayhem combos, pickups, rampages, shops, the camera
     75-gfx.js     the 3D view: three.js, materials, the city's ground, buildings, trees and props
     77-actors.js  3D people, corpses and flying body parts, cars, the helicopter, effects and the camera
     80-hud.js     the HUD, radar, touch sticks, item buttons and messages
     85-menu.js    the start page, mode cards, game-over buttons, the shop (menus only) and the daily Death Wheel
     90-end.js     the kit hooks, input, the title-screen bot and the test hooks */
const GAME = {
  id: 'wreck-city', title: 'Bloodbath Blvd', tagline: 'Steal cars. Blast everything. Survive the dead.',
  font: 'Lilita One', accent: '#ff4d4d', accent2: '#ffd23f', bg: '#2b6f9e', noHud: true, noSkins: true, scoreLabel: 'Mayhem', maxDpr: 1.5,
  how: [
    'Two modes: City Rampage (cops, cars, chaos) and Zombie Night (survive waves of the dead in a gloomy city).',
    'Shop from the start page or the game-over screen. Guns you buy are yours forever with unlimited ammo; upgrades, cars and items stay too.',
    'Move with WASD and aim with the mouse: your gun locks onto whoever is near the cursor. Every kill pays cash. Click to shoot, 1-9/0 or Q/wheel to switch guns.',
    'Press E near any car to drive it, even cop cars and moving traffic. W/S drive, A/D steer, Space handbrake. C calls your own ride.',
    'Items: H medkit, G airstrike, J bribe. Red MEDIC markers heal you for $300. Respray shops clear your stars.',
    'Spin the Death Wheel on the start page once a day for free cash, items, or even a free gun.',
    'Kill quickly for mayhem combos. Crimes near cops bring them faster: up to five stars. On touch: left stick moves, right stick aims and fires.',
  ],
  skins: [{ name: 'Default', price: 0, c: ['#ff4d4d', '#f2c9a0'] }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
  const pick = a => a[Math.floor(R() * a.length)], rr = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(a + R() * (b - a + 1));
  const hyp = Math.hypot, angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const fmt = n => { n = Math.floor(n); const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(1).replace(/\.0$/, '') + 'B' : a >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : a >= 1e4 ? (n / 1e3).toFixed(0) + 'K' : '' + n; };
  const money = n => '$' + (n >= 1e4 ? fmt(n) : Math.floor(n).toLocaleString('en-US'));
  const HF = s => `${s}px 'Lilita One', 'Arial Black', sans-serif`, BF = s => `800 ${s}px Nunito, system-ui, sans-serif`;
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function txt(g, s, x, y, font, col, align = 'center', stroke = 0, sc = '#14161c') {
    g.font = font; g.textAlign = align; g.textBaseline = 'middle';
    if (stroke) { g.lineJoin = 'round'; g.lineWidth = stroke; g.strokeStyle = sc; g.strokeText(s, x, y); }
    g.fillStyle = col; g.fillText(s, x, y);
  }

  /* ---------- save (inside the kit's save, under wc) ---------- */
  const DEF = () => ({ v: 1, cash: 0, owned: ['pistol'], main: 'pistol', cars: [], ride: null, items: {}, up: {}, zbest: 0, best: 0, kills: 0, bk: { city: 0, zombie: 0 }, wheel: '', rampages: {}, runs: 0, gore: 'full', stats: { cars: 0, heads: 0, limbs: 0, splats: 0, cops: 0, maxStars: 0 } });
  let S;
  function loadSave() {
    S = Object.assign(DEF(), K.save.wc || {});
    S.stats = Object.assign(DEF().stats, S.stats || {}); if (!Array.isArray(S.owned) || !S.owned.includes('pistol')) S.owned = ['pistol'].concat(S.owned || []);
    if (!isFinite(S.cash) || S.cash < 0) S.cash = 0; if (!S.up || typeof S.up !== 'object') S.up = {}; if (!S.items || typeof S.items !== 'object') S.items = {}; if (!Array.isArray(S.cars)) S.cars = []; if (!S.owned.includes(S.main)) S.main = 'pistol';
    if (!S.bk || typeof S.bk !== 'object') S.bk = {}; S.bk = { city: +S.bk.city || 0, zombie: +S.bk.zombie || 0 }; if (!isFinite(S.kills) || S.kills < 0) S.kills = 0; if (typeof S.wheel !== 'string') S.wheel = '';
    K.save.wc = S;
  }
  const persist = () => { if (!K.bot) K.persist(); };
