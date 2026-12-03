// Duelpoint: pictures of a skin's equip and reload, held at moments through them, in first person.
//   node tools/duelpoint-motion-shots.mjs <line> <gun> <out prefix>
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, LINE, K, OUT] = process.argv;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8 }); });
await p.goto('file://' + path.resolve('public/games/duelpoint.html')); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 });
await p.evaluate(() => { GAME.test.X.low = false; });
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(500);
await p.evaluate(() => { const t = GAME.test; t.CFG.sites = 1; t.menuPlay(5); t.skipLoad(); t.UI.armory = false; });
await p.waitForTimeout(1500);
await p.evaluate(([line, k]) => { const t = GAME.test, me = t.M.fs[0]; t.M.fs[0].credits = 99999; t.buy(k); me.skins[k] = line + ':' + k; t.UI.armory = false; }, [LINE, K]);
const cat = await p.evaluate(k => GAME.test.GUNS[k].cat, K); await p.keyboard.press(cat === 'Sidearm' ? 'Digit2' : 'Digit1'); await p.waitForTimeout(1500);
const shots = [];
const hold = async (kind, v) => p.evaluate(([kind, v]) => { clearInterval(window.__hold); const t = GAME.test, X = t.X, me = t.M.fs[0], G = t.GUNS[me.guns ? me.guns[me.slot] || 'lancer' : 'lancer'];
  window.__hold = setInterval(() => { if (kind === 'draw') X.drawT = (X.drawD || .5) * (1 - v); else if (kind === 'reload') { const g = t.GUNS[X.viewKey && Object.keys(t.GUNS).find(k => X.viewKey.startsWith(k))] || G; me.reloadT = g.rel * (1 - v); } }, 4); }, [kind, v]);
for (const [kind, v] of [['draw', .1], ['draw', .35], ['draw', .65], ['draw', .97], ['reload', .3], ['reload', .7], ['reload', .8], ['reload', .9]]) {
  await hold(kind, v); await p.waitForTimeout(900); const f = `${OUT}-${kind}-${v}.png`; await p.screenshot({ path: f, clip: { x: 560, y: 300, width: 720, height: 420 } }); shots.push(f);
}
console.log(errs.slice(0, 3)); await b.close();
