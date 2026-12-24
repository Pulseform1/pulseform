/* Fake Exhibit: build a silly fake exhibit, hide inside it, and fool the museum guards. Solo with bots or online for up to 8.
   Built from the numbered parts in this folder, joined in name order:
     00-game   the record the kit reads, small helpers      10-parts  the shapes everything is made of
     20-art    the wings' styles, real exhibits, titles      30-map    rooms, walls, paths, who can see whom
     40-gl     drawing                                       50-match  rounds, points and the network
     60-bots   bot fakes and bot guards                      70-build  the workshop
     80-hud    page elements and controls                    85-sound  music and sounds        90-main  the loop, start-up, tests
   Everything after this record runs inside one function, closed in 90-main.js. */
// @use mp
const GAME = {
  id: 'fake-exhibit', title: 'Fake Exhibit', tagline: 'Build a silly sculpture. Hide inside it. Fool the guards.',
  font: 'Bowlby One', accent: '#ffcf3f', accent2: '#ff6f59', bg: '#17131f', noSkins: true, noHud: true, noPause: true, maxDpr: .05, scoreLabel: 'Points',
  how: [
    'Fakes: every fake has a tell it can never take off: an eyeball, a toe, an ear, a nose or a finger.',
    'Build your exhibit around it, paint it, and make it look like it belongs. It twitches now and then!',
    'Pick a good spot in the dark, then stay still. Moving shows your feet.',
    'Guards: catch a fake by pointing right at its tell. Pointing at anything else costs a guess.',
    'With friends online, walk around the lobby. Stand in the gold circle in the middle to be a guard.',
  ],
  skins: [{ name: 'Default', price: 0 }],
};
(() => {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, t) => a + (b - a) * t, hyp = Math.hypot, r3 = v => Math.round(v * 1000) / 1000;
  const angD = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // the same numbers on every device from the same seed
  function rng(seed) { let s = (seed >>> 0) || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + f() * (b - a); f.i = n => Math.floor(f() * n); f.p = a => a[Math.floor(f() * a.length)]; f.mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return f; }
  const RND = rng((Date.now() ^ Math.random() * 1e9) >>> 0);
  const hexC = s => { const c = parseInt(s.slice(1), 16); return [(c >> 16) / 255, (c >> 8 & 255) / 255, (c & 255) / 255]; };
  let T3 = null;
