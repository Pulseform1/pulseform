// Chaos Gambit store media: node tools/chaos-gambit-media.cjs
// -> public/media/chaos-gambit-shot1.jpg, -shot2.jpg (1280x720) and -trailer.mp4 (1280x720, about 15 s)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const PUB = path.join(__dirname, '..', 'public'), MED = path.join(PUB, 'media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cg-media-'));
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined });
  const open = async video => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true, recordVideo: video ? { dir: TMP, size: { width: 1280, height: 720 } } : undefined });
    const p = await ctx.newPage();
    await p.route('**/*', r => { const u = r.request().url(); if (u.startsWith('http://x/')) return r.fulfill({ path: path.join(PUB, u.slice(9).split('?')[0]) }); if (u.includes('fonts.g') || u.includes('cdnjs')) return r.continue(); return r.abort(); });
    await p.goto('http://x/games/chaos-gambit.html'); await p.waitForTimeout(1500); await p.click('#bPlay'); await p.waitForTimeout(500);
    await p.evaluate(() => { const m = document.getElementById('bMute'); if (m) m.style.visibility = 'hidden'; });
    return { ctx, p };
  };
  const until = async (p, fn, ms) => { for (let i = 0; i < ms / 100; i++) { if (await p.evaluate(fn)) return; await p.waitForTimeout(100); } };
  // stills: a chaos game with the coach on, a bomb about to go and glue down; then a classic game with ratings
  { const { ctx, p } = await open(false);
    await p.evaluate(() => { const T = GAME.test; T.SV().rate = true; T.newGame('chaos', [{ kind: 'bot', lv: 1, name: 'Mia' }, { kind: 'bot', lv: 1, name: 'Bot · Medium' }, { kind: 'bot', lv: 1, name: 'Chaos bot' }]); });
    await until(p, () => GAME.test.G.log.length >= 14, 60000);
    await p.evaluate(() => { const T = GAME.test, G = T.G; G.seats.forEach(s => s.kind = 'me'); G.seats[0].kind = 'me'; const P = G.P; const e = []; for (let s = 16; s < 48; s++) if (!P.b[s] && !P.traps.some(t => t.sq === s)) e.push(s); P.traps.push({ k: 'bomb', sq: e[7], t: 1 }); P.traps.push({ k: 'glue', sq: e[20] }); });
    await p.waitForTimeout(2500); await p.screenshot({ path: path.join(TMP, 's1.png') });
    await p.evaluate(() => { const T = GAME.test; T.newGame('classic', [{ kind: 'bot', lv: 2, name: 'You' }, { kind: 'bot', lv: 2, name: 'Bot · Hard' }, { kind: 'bot', lv: 1 }]); });
    await until(p, () => GAME.test.G.log.length >= 16 && GAME.test.G.lastGrade, 60000);
    await p.evaluate(() => { GAME.test.G.seats[0].kind = 'me'; GAME.test.G.seats[1].kind = 'me'; }); await p.waitForTimeout(2500); await p.screenshot({ path: path.join(TMP, 's2.png') });
    await ctx.close(); }
  // the trailer: a quick chaos game between bots, with the coach on
  { const { ctx, p } = await open(true); const v = p.video();
    await p.evaluate(() => { const T = GAME.test; T.SV().rate = true; T.newGame('chaos', [{ kind: 'bot', lv: 1, name: 'Mia' }, { kind: 'bot', lv: 1, name: 'Bot · Medium' }, { kind: 'bot', lv: 2, name: 'Chaos bot' }]); });
    await p.waitForTimeout(19000);
    await ctx.close(); fs.renameSync(await v.path(), path.join(TMP, 'raw.webm')); }
  await b.close();
  for (const [i, f] of [[1, 's1.png'], [2, 's2.png']]) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(TMP, f), '-q:v', '3', path.join(MED, 'chaos-gambit-shot' + i + '.jpg')]);
  const out = path.join(MED, 'chaos-gambit-trailer.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '3', '-i', path.join(TMP, 'raw.webm'), '-t', '15', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(TMP, { recursive: true, force: true }); console.log('done', fs.statSync(out).size);
})();
