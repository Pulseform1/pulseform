// Burnhollow's hub pictures: node tools/burnhollow-media.cjs  ->  public/media/burnhollow-cover.jpg (600x600), -shot1.jpg, -shot2.jpg
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const cp = require('child_process');
const out = n => path.join(__dirname, '..', 'public', 'media', n), tmp = path.join(require('os').tmpdir(), 'bh-media'); fs.mkdirSync(tmp, { recursive: true });
async function scene(w, h, up, secs, aim, hud, extra) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] }); const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 })).newPage();
  await page.goto('file://' + path.join(__dirname, '..', 'public', 'games', 'burnhollow.html')); await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.S); await page.evaluate(() => { GAME.test.menu = false; }); await page.waitForTimeout(1500);
  await page.waitForTimeout(100); await page.waitForTimeout(200);
  await page.evaluate(([up, secs, aim, hud]) => { const T = GAME.test; T.S.up = up; T.S.c = 48200; T.calc(); T.nohud = !hud; for (let i = 0; i < secs * 60; i++) { T.P.aim = aim[0] + Math.sin(i / 60 * aim[2]) * aim[1]; T.P.fire = true; T.step(1 / 60); } window.__aim = aim; }, [up, secs, aim, hud]);
  await page.evaluate(() => { const T = GAME.test, a = window.__aim; setInterval(() => { T.P.fire = true; }, 1); Object.defineProperty(T.P, 'aim', { get: () => a[0], set: () => {} }); Object.defineProperty(T.P, 'fire', { get: () => true, set: () => {} }); });
  if (extra) await page.evaluate(extra);
  await page.waitForTimeout(1200); const png = path.join(tmp, 's.png'); await page.screenshot({ path: png }); await browser.close(); return png;
}
(async () => {
  // the cover: a zoomed-in shot of a maxed-out gold flamethrower pouring goo into the wood, with a big glowing title on top
  let png = await scene(720, 720, [80, 60, 90, 60, 40, 20, 20, 20, 30, 30], 6, [-.2, .35, 1.2], false, () => { const T = GAME.test; T.S.skin = 4; T.S.nz = 0; document.querySelectorAll('.hud,.mute').forEach(e => e.style.display = 'none'); });
  const crop = path.join(tmp, 'crop.png');
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'crop=380:380:190:118,scale=600:600:flags=neighbor', crop]);
  { const browser = await chromium.launch(); const page = await (await browser.newContext({ viewport: { width: 600, height: 600 }, deviceScaleFactor: 1 })).newPage();
    const img = 'data:image/png;base64,' + fs.readFileSync(crop).toString('base64');
    await page.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet"><style>
      body{margin:0;width:600px;height:600px;overflow:hidden;background:#000;font-family:'Press Start 2P',monospace}
      .bg{position:absolute;inset:0;background:url(${img});background-size:600px 600px;image-rendering:pixelated}
      .vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 60%,rgba(0,0,0,0) 45%,rgba(0,0,0,.65) 100%),linear-gradient(rgba(0,0,0,.82),rgba(0,0,0,0) 46%)}
      .t{position:absolute;left:0;right:0;text-align:center;line-height:1}
      .a{top:28px;font-size:96px;color:#fff3b0;text-shadow:0 0 18px #ff8a1e,0 0 42px #ff5a00,6px 6px 0 #b3300c,12px 12px 0 #3a0c00}
      .b{top:132px;font-size:72px;color:#ff9a2e;text-shadow:0 0 16px #ff6a00,0 0 36px #ff3c00,5px 5px 0 #8a2000,10px 10px 0 #2a0800}
      .s{bottom:22px;font-size:17px;color:#fff;letter-spacing:2px;text-shadow:3px 3px 0 #000,0 0 12px #ff7a1e}
    </style></head><body><div class="bg"></div><div class="vig"></div><div class="t a">BURN</div><div class="t b">HOLLOW</div><div class="t s">BURN ALL OF IT</div></body></html>`);
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800); const fin = path.join(tmp, 'cover.png'); await page.screenshot({ path: fin }); await browser.close();
    cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', fin, '-q:v', '2', out('burnhollow-cover.jpg')]); }
  if (process.env.COVER_ONLY) { console.log('cover'); return; }
  png = await scene(1280, 720, [16, 14, 22, 10, 8, 4, 4, 4], 9, [-.5, .7, 1.1], true);
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', out('burnhollow-shot1.jpg')]);
  png = await scene(1280, 720, [70, 50, 80, 40, 30, 10, 10, 10], 6, [.4, .8, 1.5], true);
  cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '3', out('burnhollow-shot2.jpg')]);
  console.log('done');
})();
