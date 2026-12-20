// Fusion or Bust store media: node tools/fusion-or-bust-media.cjs
// -> public/media/fusion-or-bust-shot1.jpg, -shot2.jpg (1280x720) and -trailer.mp4 (1280x720, about 14 s)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const PUB = path.join(__dirname, '..', 'public'), MED = path.join(PUB, 'media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fob-media-'));
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const open = async video => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true, recordVideo: video ? { dir: TMP, size: { width: 1280, height: 720 } } : undefined });
    const p = await ctx.newPage();
    await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://x/')) return r.fulfill({ path: path.join(PUB, u.slice(9).split('?')[0]) }); if (u.includes('fonts.g')) return r.continue(); return r.abort(); });
    await p.goto('http://x/games/fusion-or-bust.html'); await p.waitForTimeout(1500); await p.click('#bPlay'); await p.waitForTimeout(600);
    await p.evaluate(() => { const m = document.getElementById('bMute'); if (m) m.style.visibility = 'hidden'; });
    return { ctx, p };
  };
  // put a given era on screen with a fresh visitor
  const era = (p, e, turn) => p.evaluate(([e2, t2]) => { const T = GAME.test; T.SV.seen = true; T.setMode('play'); T.run.era = e2; T.run.turn = t2; T.run.bossQ = null; T.run.next = null; T.run.sched = [['x', 99999], ['y', 99999]]; T.deal(); }, [e, turn]);
  // two stills
  { const { ctx, p } = await open(false);
    await era(p, 0, 6); await p.waitForTimeout(3200); await p.screenshot({ path: path.join(TMP, 's1.png') });
    await era(p, 4, 30); await p.waitForTimeout(3200); await p.screenshot({ path: path.join(TMP, 's2.png') });
    await ctx.close(); }
  // the trailer: a visitor in each era, an answer clicked, the meters move
  { const { ctx, p } = await open(true); const v = p.video();
    for (const [e, t] of [[0, 5], [1, 12], [2, 20], [3, 25], [4, 30], [5, 40]]) {
      await era(p, e, t); await p.waitForTimeout(1500);
      await p.mouse.move(990, 540); await p.waitForTimeout(250); await p.mouse.click(990, 540); await p.waitForTimeout(650);
    }
    await ctx.close(); fs.renameSync(await v.path(), path.join(TMP, 'raw.webm')); }
  await b.close();
  for (const [i, f] of [[1, 's1.png'], [2, 's2.png']]) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(TMP, f), '-q:v', '3', path.join(MED, 'fusion-or-bust-shot' + i + '.jpg')]);
  const out = path.join(MED, 'fusion-or-bust-trailer.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '2.2', '-i', path.join(TMP, 'raw.webm'), '-t', '14', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(TMP, { recursive: true, force: true }); console.log('done', fs.statSync(out).size);
})();
