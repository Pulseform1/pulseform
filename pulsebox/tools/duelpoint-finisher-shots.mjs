// Duelpoint: pictures of a skin line's round-ending finisher, held at moments through it (tools/duelpoint-skin-process.md).
//   node tools/duelpoint-finisher-shots.mjs <line> <out prefix>
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, LINE, OUT] = process.argv;
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 8 }); });
await p.goto('file://' + path.resolve('public/games/duelpoint.html')); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 });
await p.evaluate(() => { GAME.test.X.low = false; });
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(500);
await p.evaluate(() => { const t = GAME.test; t.CFG.sites = 1; t.menuPlay(5); t.skipLoad(); t.UI.armory = false; });
await p.waitForTimeout(1500); await p.evaluate(() => { GAME.test.UI.armory = false; });
const at = await p.evaluate(line => { const t = GAME.test, me = t.M.fs[0], cam = t.X.camera, d = new t.X.camera.position.constructor(); cam.getWorldDirection(d); d.y = 0; d.normalize(); const x = me.x + d.x * 5, z = me.z + d.z * 5; window.DPFIN.hold(0); window.DPFIN.play(line, x, me.y || 0, z); return [x, z]; }, LINE);
const frames = [];
for (const tt of [.15, .45, .8, 1.0, 1.12, 1.35]) { await p.evaluate(tt => window.DPFIN.hold(tt), tt); await p.waitForTimeout(700); const f = `${OUT}-${String(tt).replace('.', '')}.png`; await p.screenshot({ path: f, clip: { x: 240, y: 120, width: 800, height: 500 } }); frames.push(f); }
console.log(JSON.stringify(at), errs.slice(0, 4)); await b.close();
