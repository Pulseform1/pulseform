// Burnhollow's hub pictures: node tools/burnhollow-media.cjs  ->  public/media/burnhollow-cover.jpg (600x600), -shot1.jpg, -shot2.jpg
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const cp = require('child_process');
const out = n => path.join(__dirname, '..', 'public', 'media', n), tmp = path.join(require('os').tmpdir(), 'bh-media'); fs.mkdirSync(tmp, { recursive: true });
async function scene(w, h, up, secs, aim, hud, extra) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
  await page.goto('file://' + path.join(__dirname, '..', 'public', 'games', 'burnhollow.html')); await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.S); await page.waitForTimeout(1500);
  await page.click('#bPlay'); await page.waitForTimeout(200);
  await page.evaluate(([up, secs, aim, hud]) => { const T = GAME.test; T.S.up = up; T.S.c = 48200; T.calc(); T.nohud = !hud; for (let i = 0; i < secs * 60; i++) { T.P.aim = aim[0] + Math.sin(i / 60 * aim[2]) * aim[1]; T.P.fire = true; T.step(1 / 60); } window.__aim = aim; }, [up, secs, aim, hud]);
  await page.evaluate(() => { const T = GAME.test, a = window.__aim; setInterval(() => { T.P.fire = true; }, 1); Object.defineProperty(T.P, 'aim', { get: () => a[0], set: () => {} }); Object.defineProperty(T.P, 'fire', { get: () => true, set: () => {} }); });
  if (extra) await page.evaluate(extra);
  await page.waitForTimeout(1200); const png = path.join(tmp, 's.png'); await page.screenshot({ path: png }); await browser.close(); return png;
}
(async () => {
  const title = () => { const d = document.createElement('div'); d.innerHTML = '<div style="position:fixed;left:0;right:0;top:0;height:230px;background:linear-gradient(#000d,#0000);z-index:50"></div><div style="position:fixed;left:0;right:0;top:34px;text-align:center;z-index:51;font:54px \'Press Start 2P\',monospace;color:#ffe27a;text-shadow:5px 5px 0 #b3300c,10px 10px 0 #000">BURN<br><span style="color:#ff9a2e">HOLLOW</span></div>'; document.body.appendChild(d); document.querySelectorAll('.hud,.mute').forEach(e => e.style.display = 'none'); };
  let png = await scene(720, 720, [30, 26, 40, 22, 14, 6, 6, 6], 7, [-.35, .5, 1.3], false, title);
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=600:600:flags=neighbor', '-q:v', '3', out('burnhollow-cover.jpg')]);
  png = await scene(1280, 720, [16, 14, 22, 10, 8, 4, 4, 4], 9, [-.5, .7, 1.1], true);
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', out('burnhollow-shot1.jpg')]);
  png = await scene(1280, 720, [70, 50, 80, 40, 30, 10, 10, 10], 6, [.4, .8, 1.5], true);
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', out('burnhollow-shot2.jpg')]);
  console.log('done');
})();
