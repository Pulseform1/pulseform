// Cover (600x600) and two screenshots (1280x720) for the hub, captured from public/games/sunset-dash.html.
// Run from pulsebox/: node tools/sunset-dash-media.cjs
const { chromium } = require('playwright');
const path = require('path');
const page = 'file://' + path.resolve(__dirname, '../public/games/sunset-dash.html');
const out = path.resolve(__dirname, '../public/media');
async function scene(p, { meters, score, coins, power, jump }) {
  await p.goto(page); await p.waitForTimeout(300);
  await p.click('#playBtn');
  await p.evaluate(([meters, score, coins, power]) => { game.player.invuln = 999; game.player.invuln = 1e9; game.score = score; game.coins = coins; game.distance = meters * 40; if (power) game.active[power] = 5; }, [meters, score, coins, power]);
  await p.waitForTimeout(2400);
  if (jump) { await p.keyboard.down('Space'); await p.waitForTimeout(180); await p.keyboard.up('Space'); await p.waitForTimeout(160); await p.keyboard.press('Space'); await p.waitForTimeout(140); }
  await p.evaluate(() => { game.player.invuln = 0.0001; game.toasts = []; game.draw(); }); // no blinking or messages in the picture
}
(async () => {
  const b = await chromium.launch();
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await scene(p, { meters: 1180, score: 1640, coins: 31, power: 'magnet', jump: true });
  await p.screenshot({ path: path.join(out, 'sunset-dash-shot1.jpg'), type: 'jpeg', quality: 84 });
  await scene(p, { meters: 2150, score: 3120, coins: 64, power: 'shield', jump: false });
  await p.screenshot({ path: path.join(out, 'sunset-dash-shot2.jpg'), type: 'jpeg', quality: 84 });
  await p.close();
  // cover: the title screen at sunset, square
  // a 16:9 frame, cropped to the middle square (the game keeps its aspect ratio, so a square window would letterbox)
  p = await b.newPage({ viewport: { width: 1067, height: 600 } });
  await p.goto(page); await p.waitForTimeout(300);
  await p.evaluate(() => { game.distance = 2200 * 40 * 0.44; for (const s of ['#startScreen', '.corner']) document.querySelector(s).style.display = 'none'; game.player.x = 470; });
  await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(out, 'sunset-dash-cover.jpg'), type: 'jpeg', quality: 86, clip: { x: 233, y: 0, width: 600, height: 600 } });
  await b.close();
  console.log('wrote sunset-dash-cover.jpg, -shot1.jpg, -shot2.jpg');
})();
