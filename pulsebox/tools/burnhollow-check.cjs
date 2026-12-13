// Burnhollow in a real browser: the shop, the save coming back after a reload, rebirth. node tools/burnhollow-check.cjs
const open = require('./burnhollow-open.cjs');
(async () => { const { browser, page, errs } = await open(); const o = {};
  await page.waitForTimeout(100); await page.waitForTimeout(300);
  // burn a while, then buy through the shop with real clicks
  await page.mouse.move(1000, 260); await page.mouse.down(); await page.waitForTimeout(6000); await page.mouse.up();
  await page.evaluate(() => { GAME.test.S.c += 500; });
  await page.mouse.click(1140, 40); await page.waitForTimeout(200); o.shopOpens = await page.evaluate(() => GAME.test.shop);
  await page.mouse.click(940, 221); await page.waitForTimeout(50); await page.mouse.click(940, 259); await page.waitForTimeout(200); await page.screenshot({ path: require('os').tmpdir() + '/bh-check.png' });
  o.bought = await page.evaluate(() => GAME.test.S.up.slice(0, 2).join(','));
  await page.keyboard.press('Digit3'); o.keyBuy = await page.evaluate(() => GAME.test.S.up[2]);
  await page.keyboard.press('Escape'); o.escCloses = await page.evaluate(() => !GAME.test.shop);
  // the save: burnt wood, cinders and upgrades come back after a reload
  const before = await page.evaluate(() => { const T = GAME.test; T.saveNow(); let air = 0; for (let y = 560; y < 720; y++) for (let x = 900; x < 1150; x++) if (!T.T[y * T.GW + x]) air++; return { air, c: Math.floor(T.S.c), up: T.S.up.join(','), burned: T.S.burned }; });
  await page.reload(); await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.S); await page.waitForTimeout(100); await page.waitForTimeout(300);
  const after = await page.evaluate(() => { const T = GAME.test; let air = 0; for (let y = 560; y < 720; y++) for (let x = 900; x < 1150; x++) if (!T.T[y * T.GW + x]) air++; return { air, c: Math.floor(T.S.c), up: T.S.up.join(','), burned: T.S.burned }; });
  o.save = [before, after];
  // rebirth
  o.reb = await page.evaluate(() => { const T = GAME.test; T.S.life = T.rebReq() * 4; T.S.up = [20, 20, 20, 20, 20, 20, 5, 5]; T.calc(); const st = T.ST.stage, g = T.rebGain(); T.rebirth(); return { gain: g, stageBefore: st, stageAfter: T.ST.stage, rb: T.S.rb, cores: T.S.cores, c: T.S.c, caveBack: !T.T[640 * T.GW + 1024] }; });
  await page.mouse.move(900, 300); await page.mouse.down(); await page.waitForTimeout(2500); await page.screenshot({ path: require('os').tmpdir() + '/bh-check.png' }); await page.mouse.up();
  // every gun shape in a row
  await page.evaluate(() => { const T = GAME.test, c = document.createElement('canvas'); c.width = 1280; c.height = 720; c.id = 'guns'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:999;background:#1a120c'; document.body.appendChild(c); const g = c.getContext('2d'); for (let s = 0; s < 12; s++) { g.save(); g.translate(40 + (s % 3) * 420, 80 + (s / 3 | 0) * 170); T.drawGun(g, s, 1.3, true); g.restore(); } });
  await page.waitForTimeout(100); await page.screenshot({ path: require('os').tmpdir() + '/bh-check.png' });
  console.log(JSON.stringify(o, null, 1)); console.log('errors:', errs.slice(0, 6)); await browser.close(); })();
