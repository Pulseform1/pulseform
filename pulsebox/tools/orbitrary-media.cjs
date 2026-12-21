// Orbitrary store media: node tools/orbitrary-media.cjs
// -> public/media/orbitrary-shot1.jpg, -shot2.jpg (1280x720) and -trailer.mp4 (1280x720, about 15 s)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const PUB = path.join(__dirname, '..', 'public'), MED = path.join(PUB, 'media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'orb-media-'));
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const open = async video => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true, recordVideo: video ? { dir: TMP, size: { width: 1280, height: 720 } } : undefined });
    const p = await ctx.newPage();
    await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://x/')) { if (u.includes('/api/')) return r.fulfill({ status: 404, body: '{}' }); return r.fulfill({ path: path.join(PUB, u.slice(9).split('?')[0]) }); } if (u.includes('fonts.g')) return r.continue(); return r.abort(); });
    await p.goto('http://x/games/orbitrary.html'); await p.waitForTimeout(1500); await p.click('#bPlay'); await p.waitForTimeout(600);
    await p.evaluate(() => { GAME.test.bakeAll(); const m = document.getElementById('bMute'); if (m) m.style.visibility = 'hidden'; });
    return { ctx, p };
  };
  // a rare answer for the prompt on screen: the n-th least common
  const rare = (p, n) => p.evaluate(k => { const T = GAME.test, P = T.PIDX[T.cur.pid].P; const s = P.a.slice().sort((x, y) => x[1] - y[1]); return s[Math.min(k, s.length - 1)][0]; }, n);
  const answer = async (p, n, slow) => { const a = await rare(p, n); await p.click('#orbIn'); if (slow) await p.keyboard.type(a, { delay: 70 }); else await p.fill('#orbIn', a); await p.waitForTimeout(slow ? 300 : 50); await p.press('#orbIn', 'Enter'); };
  // two stills: a rare answer revealed high up, then the results
  { const { ctx, p } = await open(false);
    await p.evaluate(() => GAME.test.startFree()); await p.waitForTimeout(600);
    for (let i = 0; i < 4; i++) { await answer(p, 1); await p.waitForTimeout(1800); await p.keyboard.press('Enter'); await p.waitForTimeout(500); }
    await answer(p, 0); await p.waitForTimeout(3200); await p.screenshot({ path: path.join(TMP, 's1.png') });
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    for (let i = 0; i < 2; i++) { await answer(p, 2); await p.waitForTimeout(1800); await p.keyboard.press('Enter'); await p.waitForTimeout(500); }
    await p.waitForTimeout(2500); await p.screenshot({ path: path.join(TMP, 's2.png') });
    await ctx.close(); }
  // the trailer: answers typed, the ship climbs from the pad into deep space
  { const { ctx, p } = await open(true); const v = p.video();
    await p.waitForTimeout(1200); await p.evaluate(() => GAME.test.startFree()); await p.waitForTimeout(900);
    for (let i = 0; i < 7; i++) { await answer(p, i % 3, i < 3); await p.waitForTimeout(i < 3 ? 2300 : 1500); await p.keyboard.press('Enter'); await p.waitForTimeout(350); }
    await p.waitForTimeout(2200);
    await ctx.close(); fs.renameSync(await v.path(), path.join(TMP, 'raw.webm')); }
  await b.close();
  for (const [i, f] of [[1, 's1.png'], [2, 's2.png']]) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(TMP, f), '-q:v', '3', path.join(MED, 'orbitrary-shot' + i + '.jpg')]);
  const out = path.join(MED, 'orbitrary-trailer.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '3.4', '-i', path.join(TMP, 'raw.webm'), '-t', '15', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(TMP, { recursive: true, force: true }); console.log('done', fs.statSync(out).size);
})();
