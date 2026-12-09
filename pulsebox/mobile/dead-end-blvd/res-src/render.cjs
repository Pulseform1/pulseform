// Renders art.html to PNGs: node render.cjs <outdir>
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const out = process.argv[2]; const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(__dirname, 'art.html')); await p.evaluate(() => document.fonts.load('100px "Lilita One"'));
  for (const [mode, W, H] of [['icon', 1024, 1024], ['fg', 1024, 1024], ['splash', 1290, 2796], ['feature', 1024, 500]]) {
    await p.evaluate(([m, w, h]) => draw(m, w, h), [mode, W, H]);
    await p.setViewportSize({ width: W, height: H });
    await p.locator('#c').screenshot({ path: path.join(out, mode + '.png'), omitBackground: mode === 'fg' });
  }
  await b.close();
})();
