// Makes the Keep Out! store media from the built page (python3 tools/build-games.py keep-out first):
//   public/media/keep-out-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480).
//   node tools/keep-out-media.cjs
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PAGE = 'file://' + path.join(ROOT, 'public/games/keep-out.html'), OUT = path.join(ROOT, 'public/media'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ko-'));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
// a road with a bit of everything on it, part way through a tower
const stage = `(ti, wave, go) => { GAME.test.begin(ti, 4242 + ti, { u: 9 }); GAME.test.pick(0); GAME.test.pick(1); GAME.test.pick(2); const S = GAME.test.S(), P = (k, c, r) => placeTrap(k, c, r);
  P('pit', 5, 11); P('pit', 6, 11); P('spikes', 4, 10); for (let r = 8; r <= 10; r++) P('brick', 8, r); P('brick', 9, 10); P('brick', 9, 9); P('spikes', 9, 8); P('ball', 7, 6); P('ball', 10, 5); P('spring', 11, 10); P('saw', 12, 8); P('bomb', 13, 10);
  P('crusher', 14, 7); P('flame', 15, 10); P('bumper', 16, 6); P('chomper', 17, 10); P('firebar', 19, 6); P('geyser', 20, 10); P('cannon', 21, 10); P('cloud', 20, 3); S.wave = wave; S.maxHp = S.hp = 10; if (go) GAME.test.askGo(); }`;
(async () => {
  const b = await chromium.launch();
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(PAGE); await p.waitForTimeout(2000); await p.click('#bPlay'); await p.waitForTimeout(300);
  await p.evaluate(`(${stage})(0, 5, true)`); await p.waitForTimeout(6200); await p.evaluate(() => GAME.test.stomp(GAME.test.S().heroes.reduce((a, q) => q.x > a.x ? q : a, { x: 6 }).x)); await p.waitForTimeout(140); await p.screenshot({ path: path.join(TMP, 's1.png') });
  await p.evaluate(() => { GAME.test.begin(4, 99, { u: 9 }); }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(TMP, 's2.png') });
  for (const n of [1, 2]) ff('-i', path.join(TMP, `s${n}.png`), '-vf', 'scale=960:540:flags=neighbor', '-q:v', '2', path.join(OUT, `keep-out-shot${n}.jpg`)); await p.close();
  // cover and trailer: the game playing itself, with no buttons on screen
  p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(PAGE + '?demo'); await p.waitForTimeout(2000);
  await p.evaluate(`(${stage})(3, 6, true)`); await p.waitForTimeout(7000); await p.evaluate(() => GAME.test.stomp(10.5)); await p.waitForTimeout(150);
  const jpg = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'), s = cv.width / 1280; g.imageSmoothingEnabled = false; g.drawImage(cv, 110 * s, 84 * s, 560 * s, 560 * s, 0, 0, 600, 600);
    g.font = '58px "Press Start 2P", monospace'; g.textAlign = 'center'; g.fillStyle = '#1c1426'; for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5], [5, 5], [-5, 5], [5, -5], [-5, -5], [0, 9], [5, 9], [-5, 9]]) g.fillText('KEEP OUT!', 300 + dx, 86 + dy); g.fillStyle = '#ffd23f'; g.fillText('KEEP OUT!', 300, 86); return c.toDataURL('image/jpeg', .92); });
  fs.writeFileSync(path.join(OUT, 'keep-out-cover.jpg'), Buffer.from(jpg.split(',')[1], 'base64')); await p.close();
  const cx = await b.newContext({ viewport: { width: 854, height: 480 }, recordVideo: { dir: TMP, size: { width: 854, height: 480 } } }); p = await cx.newPage(); await p.goto(PAGE + '?demo'); await p.waitForTimeout(1500);
  await p.evaluate(`(${stage})(0, 6, true)`); await p.waitForTimeout(18500); const v = await p.video().path(); await cx.close();
  ff('-ss', '1.8', '-i', v, '-t', '16', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', path.join(OUT, 'keep-out-trailer.mp4'));
  await b.close(); console.log(fs.readdirSync(OUT).filter(f => f.startsWith('keep-out')).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'));
})();
