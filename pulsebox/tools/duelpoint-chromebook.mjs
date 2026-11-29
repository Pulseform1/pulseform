// Duelpoint on a cheap Chromebook, as near as this machine gets: a Chromebook's browser name (so the game picks its own low
// quality), the CPU slowed 4x, a 1366x768 screen. Measures the game's own JavaScript per frame in bot matches (the GPU
// here is a software one, so the frame rate itself means nothing; the script time is what a slow CPU feels).
//   node tools/duelpoint-chromebook.mjs [url]
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL0 = process.argv[2] || 'file://' + path.resolve('public/games/duelpoint.html');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; });
await p.goto(URL0); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 });
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(800);
const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
// a warm-up match first: the first one builds the shaders and models, once
for (const [size, op, label] of [[1, 'vex', 'warm-up'], [1, 'vex', '1v1'], [5, 'vex', '5v5'], [5, 'meridian', '5v5 as Prime Meridian (rings on)']]) {
  await p.evaluate(([size, op]) => { const t = GAME.test; if (t.M) t.toMenu(); t.CFG.sites = 1; t.menuPlay(size); t.skipLoad(); t.UI.armory = false; t.M.fs[0].op = op; t.botMe && t.botMe(2); window.__n = 0; const f = () => { window.__n++; requestAnimationFrame(f); }; requestAnimationFrame(f); }, [size, op]);
  await p.waitForTimeout(2500); const m0 = await metric(), n0 = await p.evaluate(() => window.__n); await p.waitForTimeout(8000); const m1 = await metric(), n1 = await p.evaluate(() => window.__n);
  const fr = n1 - n0, js = (m1.ScriptDuration - m0.ScriptDuration) * 1000 / fr;
  if (label !== 'warm-up') console.log(`${label.padEnd(34)} game script ${js.toFixed(1)} ms a frame (4x slower CPU)   quality: ${await p.evaluate(() => GAME.test.CFG.quality || 'auto')}`);
}
// the new pass page
await p.evaluate(() => { const t = GAME.test; t.toMenu(); t.UI.panel = 'pass'; window.__n = 0; }); await p.waitForTimeout(1500); { const m0 = await metric(), n0 = await p.evaluate(() => window.__n); await p.waitForTimeout(5000); const m1 = await metric(), n1 = await p.evaluate(() => window.__n); console.log(`${'pass page'.padEnd(34)} game script ${((m1.ScriptDuration - m0.ScriptDuration) * 1000 / (n1 - n0)).toFixed(1)} ms a frame`); }
console.log('errors', JSON.stringify(errs.slice(0, 3))); await b.close();
