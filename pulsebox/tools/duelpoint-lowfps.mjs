// Duelpoint on low quality (a Chromebook's browser name), 4v4 and 5v5 bot matches: the average frame time with this
// machine's software graphics. Slow in absolute terms (no GPU here), but it moves with how much there is to draw, so it
// compares one build with another.   node tools/duelpoint-lowfps.mjs [url] [seconds=10]
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL0 = process.argv[2] || 'file://' + path.resolve('public/games/duelpoint.html'), SECS = +(process.argv[3] || 10);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 }, userAgent: 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' });
const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; });
await p.goto(URL0); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 120000 });
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(500);
for (const size of [1, 4, 5]) {
  const r = await p.evaluate(async ([size, secs]) => { const t = GAME.test; if (t.M) t.toMenu(); t.CFG.sites = 1; t.menuPlay(size); t.skipLoad(); t.UI.armory = false; t.botMe(2);
    t.X.renderer.setPixelRatio(.75); t.X.pr = .75; t.X.slow = -1e9;   // (the resolution held still, so both builds draw the same pixels)
    await new Promise(r => setTimeout(r, 2500)); const ts = []; let last = performance.now(); const t0 = last;
    await new Promise(res => { const f = () => { const n = performance.now(); ts.push(n - last); last = n; if (n - t0 < secs * 1000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    ts.sort((a, b) => a - b); return { size, frames: ts.length, avg: +(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(1), p50: +ts[ts.length >> 1].toFixed(1), p95: +ts[Math.floor(ts.length * .95)].toFixed(1) }; }, [size, SECS]);
  console.log(`${size}v${size}: avg ${r.avg} ms, middle ${r.p50} ms, slowest 5% ${r.p95} ms (${r.frames} frames)`);
}
console.log('errors', JSON.stringify(errs.slice(0, 3))); await b.close();
