/* Dead End Blvd (id wreck-city; called Bloodbath Blvd before the zombie rework): a 3D cartoon town overrun by the dead, and you are the last one alive. Walk, take the
   cars left in the street, drive and cause mayhem. Zombies go down in a stylized, non-graphic cartoon way: small red
   droplets and fading splats, bodies topple and sink away, no dismemberment (Settings > Blood Effects: Low by default, or Off). Two modes: Zombie Town (free roam:
   the dead wander until they hear you, and noise brings the town's dead police and SWAT, still armed, on foot and in cruisers and SWAT trucks, up to five stars) and Endless
   Waves (wave after wave of the dead, with a boss at the end of every wave that gets tougher each lap). Rack up mayhem
   combos and spend your cash on guns.
   Built from the numbered parts in this folder, joined in name order:
     00-game.js    the GAME header, helpers and the save
     01-loading.js the loading screen (dusk city, real progress, tips)
     10-data.js    weapons, cars, zombie kinds and bosses, shops, rampages
     20-world.js   the city: generation, tiles, collision, the road network, drawing the ground and buildings
     30-gore.js    hit puffs, Low-setting droplets and marks, fallen bodies, the stain layer (tyre marks)
     40-people.js  zombies (walkers, runners, brutes, dead cops and SWAT), boss abilities and acid
     50-cars.js    cars: driving, running zombies over, damage, fire and explosions
     60-combat.js  guns, bullets, rockets, grenades, flames, damage and deaths
     72-meta.js    progression: XP, levels, challenges, achievements, missions
     74-decay.js   the ruined town's layout: wear on buildings, landmarks, junk, lamps, wrecks, cracked ground
     74-world3.js  the ruined town in 3D: decay details, landmarks, wrecks, junk you can break, lights, papers, birds, lightning, graphics quality
     70-play.js    the run: spawning, noise and stars, waves and bosses, mayhem combos, pickups, rampages, shops, the camera
     75-gfx.js     the 3D view: three.js, materials, the city's ground, buildings, trees and props
     77-actors.js  3D zombies, corpses and flying body parts, cars, effects and the camera
     77c-cars-art.js  articulated rigs: the semi's trailer, the tow truck's hooked wreck, the tractor's hay wagon
     78-audio.js   sound effects and music
     79-ambience.js  the town's ambient sound
     80-hud.js     the HUD (health, cash, stars or wave, gun, score strip), radar, touch buttons and the floating move stick, messages
     84-home.js    the home screen
     85-menu.js    the shop and the daily Death Wheel
     87-meta-ui.js missions, garage, rewards, settings and how to play
     88-over.js    the Wasted screen
     90-end.js     the kit hooks, input, app-like page behaviour (no zoom or scrolling), crash recovery, the title-screen bot and the test hooks */
const GAME = {
  id: 'wreck-city', title: 'Dead End Blvd', tagline: 'The last one alive. Blast the dead. Beat the bosses.',
  font: 'Lilita One', accent: '#ff4d4d', accent2: '#ffd23f', bg: '#2b6f9e', noHud: true, noSkins: true, scoreLabel: 'Mayhem', maxDpr: matchMedia('(pointer: coarse)').matches ? 2 : 1.5,   // phones get sharp HUD text
 
  how: [
    'Two modes: Zombie Town (free roam in a town of the dead, with zombie cops and SWAT) and Endless Waves (wave after wave, with a boss at the end of each).',
    'Shop from the start page or the game-over screen. Guns you buy are yours forever with unlimited ammo; upgrades, cars and items stay too.',
    'Touch anywhere on the left to move: the stick starts where your thumb lands. Drag the aim pad on the right to aim and shoot, or just hold it to shoot the nearest zombie. Every kill pays cash. Pick your gun before the match (Shop, Equip): you keep it for the whole match.',
    'Tap the car button near any car to drive it: the town is full of abandoned ones. The left stick drives and steers. Your own ride from the Garage is parked next to you when a run starts.',
    'Medkits lie around town and heal you the moment you walk over them; when you are hurt, one turns up nearby (a red cross on the radar). Item: the decoy button. Red MEDIC markers heal you for $300. Respray shops fix your car and clear your stars.',
    'Spin the Death Wheel in Rewards once a day for free cash, items, or even a free gun.',
    'Missions: 15 new ones every day (kill zombies, get headshots, wreck cop cars, buy a gun...) and more every week. They count in any mode; claim the cash and XP in Missions.',
    'Kill quickly for mayhem combos. In Zombie Town, noise brings dead cops and SWAT: they shoot, and from two stars they come in cruisers and SWAT trucks. Bosses wind up before they strike: watch for the flash.',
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
  // The save lives inside the kit's save (localStorage), under wc. A second copy is kept under its own key, so a damaged
  // or wiped main save is recovered from it. The whole save can also be packed into a code (Profile > Settings) to move
  // it to another device, and CLOUD (72-meta.js) is where a cloud account would plug in later.
  const BAK_KEY = 'deb-save-backup';
  const saveOk = o => o && typeof o === 'object' && Array.isArray(o.owned) && isFinite(o.cash);
  function readBackup() { try { const o = JSON.parse(localStorage.getItem(BAK_KEY) || 'null'); return saveOk(o) ? o : null; } catch (e) { return null; } }
  // A save that still breaks the repairs below never stops the game from starting: the backup is tried next, and only
  // then a fresh save, with the damaged one kept aside under deb-save-damaged.
  function loadSave() {
    let src = K.save.wc; const bak = readBackup();
    if (!saveOk(src) && bak) src = bak;                                                   // the main save is missing or broken
    else if (saveOk(src) && bak && (bak.upd || 0) > (src.upd || 0) + 1000 && (bak.xp || 0) >= (src.xp || 0)) src = bak;   // the backup is newer (the main write was lost)
    try { useSave(src); return; } catch (e) { console.error('[Dead End Blvd] save repair failed', e); }
    try { localStorage.setItem('deb-save-damaged', JSON.stringify(src)); } catch (e) {}
    if (bak && bak !== src) { try { useSave(bak); return; } catch (e) {} }
    useSave(null);
  }
  function useSave(src) {
    S = Object.assign(DEF(), src || {});
    S.stats = Object.assign(DEF().stats, S.stats || {}); if (!Array.isArray(S.owned) || !S.owned.includes('pistol')) S.owned = ['pistol'].concat(S.owned || []);
    if (!isFinite(S.cash) || S.cash < 0) S.cash = 0; if (!S.up || typeof S.up !== 'object') S.up = {}; if (!S.items || typeof S.items !== 'object') S.items = {}; { const back = (+S.items.med || 0) * 400 + (+S.items.strike || 0) * 5000 + Math.min(+S.items.bribe || 0, 99) * 2000; if (back > 0 && isFinite(back)) S.cash += back; delete S.items.med; delete S.items.strike; delete S.items.bribe; }   // medkits, airstrikes and decoys are no longer carried: refund any stored ones
    if (!Array.isArray(S.cars)) S.cars = []; if (!S.owned.includes(S.main)) S.main = 'pistol';
    if (!S.bk || typeof S.bk !== 'object') S.bk = {}; S.bk = { city: +S.bk.city || 0, zombie: +S.bk.zombie || 0 }; if (!isFinite(S.kills) || S.kills < 0) S.kills = 0; if (typeof S.wheel !== 'string') S.wheel = '';
    metaFix(S);
    K.save.wc = S;
  }
  let bakT = 0;
  const persist = () => {
    if (!S) return; S.upd = Date.now(); K.persist();   // also on the title screen (its demo bot never touches the save), so menu buys, claims, spins and settings are kept
    if (S.upd - bakT > 4000) { bakT = S.upd; try { localStorage.setItem(BAK_KEY, JSON.stringify(S)); } catch (e) {} }
    CLOUD.dirty = true;
  };
