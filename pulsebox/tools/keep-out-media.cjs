// Makes the Keep Out! store media from the built page (python3 tools/build-games.py keep-out first):
//   public/media/keep-out-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480).
//   node tools/keep-out-media.cjs
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PAGE = 'file://' + path.join(ROOT, 'public/games/keep-out.html'), OUT = path.join(ROOT, 'public/media'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ko-'));
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const stage = `(ti, wave) => { GAME.test.begin(ti, 4242 + ti, { u: 9 }); const S = GAME.test.S(); const put = (k, c) => placeTrap(k, c);
  [['glue', 5], ['spikes', 6], ['spring', 8], ['banana', 10], ['flame', 12], ['trapdoor', 14], ['glove', 16], ['freeze', 18], ['scarecrow', 20], ['wall', 22], ['cannon', 24], ['portal', 26]].forEach(a => put(a[0], a[1]));
  [['swing', 6], ['fan', 10], ['piano', 13], ['crusher', 17], ['bees', 20], ['cage', 23], ['swing', 25]].forEach(a => put(a[0], a[1])); S.wave = wave; }`;
(async () => {
  const b = await chromium.launch();
  // shots: the real game with its cards and buttons
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(PAGE); await p.waitForTimeout(1500); await p.click('#bPlay'); await p.waitForTimeout(300);
  await p.evaluate(`(${stage})(3, 5)`); await p.waitForTimeout(400); await p.screenshot({ path: path.join(TMP, 's2.png') });
  await p.evaluate(() => GAME.test.go()); await p.waitForTimeout(11000); await p.screenshot({ path: path.join(TMP, 's1.png') });
  ff('-i', path.join(TMP, 's1.png'), '-vf', 'scale=960:540', '-q:v', '2', path.join(OUT, 'keep-out-shot1.jpg')); ff('-i', path.join(TMP, 's2.png'), '-vf', 'scale=960:540', '-q:v', '2', path.join(OUT, 'keep-out-shot2.jpg'));
  // cover: the tower end of a busy road, with the name on top
  await p.evaluate(`(${stage})(0, 6)`); await p.evaluate(() => GAME.test.go()); await p.waitForTimeout(9000); await p.evaluate(() => { GAME.test.S().heroes.forEach((h, i) => { h.x = 19.6 + i * 1.15; h.air = null; h.st = 0; if (i === 2) h.air = { t: .2, T: .6, x0: h.x, x1: h.x - 2, ht: 2.2 }; }); }); await p.waitForTimeout(120);
  const jpg = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'), s = cv.width / 1280; g.drawImage(cv, 760 * s, 60 * s, 520 * s, 520 * s, 0, 0, 600, 600);
    const gr = g.createLinearGradient(0, 0, 0, 190); gr.addColorStop(0, 'rgba(26,20,48,.95)'); gr.addColorStop(1, 'rgba(26,20,48,0)'); g.fillStyle = gr; g.fillRect(0, 0, 600, 190);
    g.font = '92px "Bowlby One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 14; g.strokeStyle = '#1a1430'; g.strokeText('KEEP OUT!', 300, 98); g.fillStyle = '#ffd23f'; g.fillText('KEEP OUT!', 300, 98);
    return c.toDataURL('image/jpeg', .9); });
  fs.writeFileSync(path.join(OUT, 'keep-out-cover.jpg'), Buffer.from(jpg.split(',')[1], 'base64')); await p.close();
  // trailer: the game playing itself
  const cx = await b.newContext({ viewport: { width: 854, height: 480 }, recordVideo: { dir: TMP, size: { width: 854, height: 480 } } }); p = await cx.newPage(); await p.goto(PAGE + '?demo'); await p.waitForTimeout(1200);
  await p.evaluate(`(${stage})(4, 3)`); await p.evaluate(() => { GAME.test.go(); }); await p.waitForTimeout(19000); const v = await p.video().path(); await cx.close();
  ff('-ss', '1.6', '-i', v, '-t', '17', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', '-an', path.join(OUT, 'keep-out-trailer.mp4'));
  await b.close(); console.log(fs.readdirSync(OUT).filter(f => f.startsWith('keep-out')).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'));
})();
