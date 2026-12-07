/* Choke Point: hold the corridors against a zombie horde. Buy soldiers from the cards at the bottom, drop them in the
   halls, and stop thousands of zombies before they reach your base on the left.
   Built from the numbered parts in this folder, joined in name order:
     00-game.js   the GAME header, helpers and the save
     10-data.js   units, zombies, maps, levels, abilities, training, missions, daily twists
     20-sim.js    the battle: grid, flow field, horde, soldiers, shots, waves, abilities, crates
     30-art.js    drawing: the map, zombies, soldiers, effects, the battle HUD
     40-menu.js   the base screens: campaign, endless, daily, armory, training, missions, results
     90-end.js    the kit hooks, the title-screen bot and the test hooks */
const GAME = {
  id: 'choke-point', title: 'Choke Point', tagline: 'The horde is coming. Hold the line.',
  font: 'Lilita One', accent: '#7ad957', accent2: '#ffd23f', bg: '#c9ccd2', noHud: true, noSkins: true, scoreLabel: 'Zombies defeated',
  how: [
    'Zombies pour in from the right. Do not let them reach your base on the left.',
    'Tap a soldier card, then tap the corridor to place them. Every kill pays cash.',
    'Tap a placed soldier to upgrade or sell them. Barricades and abilities sit on the right.',
    'Clear 20 levels, unlock new soldiers, train your squad with medals, and try Endless and the Daily Challenge.',
  ],
  skins: [{ name: 'Squad', price: 0, c: ['#4aa3ff', '#f2c9a0'] }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = Math.random, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k, pick = a => a[Math.floor(R() * a.length)];
  const CELL = 40, GW = 32, GH = 14, TOP = 40, FIELD_B = TOP + GH * CELL;   // the field: 32x14 cells under a 40px top bar; cards below
  const fmt = n => { n = Math.floor(n); const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + 'B' : a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1e3 ? (n / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K' : '' + n; };
  // a small seeded random for the daily challenge and map decoration
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const dayKey = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const HF = s => `${s}px 'Lilita One', 'Arial Black', sans-serif`, BF = s => `800 ${s}px Nunito, system-ui, sans-serif`;

  /* ---------- save (inside the kit's save, under cp) ---------- */
  const DEF = () => ({ v: 1, cleared: 0, stars: {}, medals: 0, train: {}, kills: 0, bestRun: 0, endless: {}, daily: { day: 0, done: false }, missions: [], mDone: 0, stats: { grenades: 0, brutes: 0, barricades: 0, bosses: 0, wins: 0, cash: 0 }, speed: 1, seenTip: {} });
  let S;
  function loadSave() {
    S = Object.assign(DEF(), K.save.cp || {});
    S.stats = Object.assign(DEF().stats, S.stats || {}); S.daily = Object.assign(DEF().daily, S.daily || {});
    // the squad has no size limit now: refund medals spent on the old Squad Size training
    const sq = S.train.squad | 0;
    if (sq > 0) { for (let r = 0; r < sq; r++) S.medals += 2 + r * 4; delete S.train.squad; }
    K.save.cp = S;
  }
  const persist = () => { if (!K.bot) K.persist(); };
  function report(n) { try { if (!K.bot && n > 0 && window.parent !== window) window.parent.postMessage({ pbx: 'score', score: Math.floor(n) }, location.origin); } catch (e) {} }
