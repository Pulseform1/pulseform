// Makes the Critter Breeder store media from the built page (python3 tools/build-games.py critter-breeder first):
//   public/media/critter-breeder-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480, 30 fps, ~22 s, H.264).
// The page runs on a virtual clock (requestAnimationFrame and performance.now are replaced before it loads), so every frame
// is stepped by hand and the trailer plays at true speed although headless Chromium draws slowly. Needs ffmpeg.
//   node tools/critter-breeder-media.mjs        (CB_ONLY=cover|shots|trailer to make one piece)
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), PAGE = 'file://' + path.join(ROOT, 'public/games/critter-breeder.html'), OUT = path.join(ROOT, 'public/media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'cb-media-')), ONLY = process.env.CB_ONLY, ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
async function open(vp) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { let vt = 0, q = []; performance.now = () => vt; Date.now = (n => () => n + vt)(Date.now()); window.requestAnimationFrame = f => { q.push(f); return q.length; };
    window.__step = (n = 1) => { for (let i = 0; i < n; i++) { vt += 1000 / 30; const c = q; q = []; c.forEach(f => f(vt)); } }; try { localStorage.clear(); } catch (e) {} });
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('pageerror', e.message)); await p.goto(PAGE); await p.waitForTimeout(1500); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__step(20));
  // a player some way in: a strong team, coins and shards to spend
  await p.evaluate(() => { const B = [...document.querySelectorAll('button')].find(x => /play/i.test(x.textContent)); B.click(); window.__step(10); const T = GAME.test, S = T.S();
    S.coins = 48250; S.shards = 14; S.free = 0; S.freeDay = Math.floor(Date.now() / 864e5); S.best = 23; S.floor = 24; S.apFree = 3;
    const picks = [T.findTier(5, { body: 'beast', el: 0 }, 40), T.findTier(4, { body: 'raptor', el: 3 }, 60), T.findTier(4, { body: 'spikeshell', el: 4 }, 80)];
    S.team = picks.map(c => { const r = T.addCrit(c.seed, {}, [0, .6, 1, 1.3, 1.6, 1.9, 2.1, 2.4, 2.7][c.tier]); r.lv = 26; return r.id; });
    for (let i = 0; i < 14; i++) T.addCrit(500 + i, {}, .4); T.go('town'); T.quiet(); });
  return p;
}
const until = async (p, fn, rec, max = 400) => { for (let i = 0; i < max; i++) { if (await p.evaluate(fn)) return; await rec(1); } };
if (!ONLY || ONLY === 'shots' || ONLY === 'cover') {
  const p = await open({ width: 1280, height: 720 }); const snap = async n => p.screenshot({ path: path.join(TMP, n + '.png') }), step = n => p.evaluate(k => window.__step(k), n);
  // shot 1: a Mythic hatch, fully revealed
  await p.evaluate(() => { const T = GAME.test, c = T.findTier(5, { body: 'drake', el: 0, back: 'bat' }, 300); T.go('hatch'); T.nextEgg(c.seed, [0, .6, 1, 1.3, 1.6, 1.9, 2.1, 2.4, 2.7][5], { body: 'drake', el: 0, back: 'bat' }); T.pull([2, 2, 2]); });
  await step(90); await until(p, () => GAME.test.st().rev && GAME.test.st().rev.shown, step); await step(40); await snap('reveal');
  // shot 2: a special move landing in the tower
  await p.evaluate(() => { const T = GAME.test; T.revealDone('town'); T.startBattle(24); }); await step(80);
  await p.evaluate(() => { const B = GAME.test.B(); B.team[1].sp = 1; GAME.test.special(B.team[1]); }); await step(46); await snap('battle');
  ff('-i', path.join(TMP, 'reveal.png'), '-vf', 'scale=960:540:flags=neighbor', '-q:v', '2', path.join(OUT, 'critter-breeder-shot1.jpg'));
  ff('-i', path.join(TMP, 'battle.png'), '-vf', 'scale=960:540:flags=neighbor', '-q:v', '2', path.join(OUT, 'critter-breeder-shot2.jpg'));
  const jpg = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 600; GAME.test.coverArt(c); return c.toDataURL('image/jpeg', .92); });
  fs.writeFileSync(path.join(OUT, 'critter-breeder-cover.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
  await p.context().close();
}
if (!ONLY || ONLY === 'trailer') {
  const p = await open({ width: 854, height: 480 }); let n = 0;
  const rec = async frames => { for (let i = 0; i < frames; i++) { await p.evaluate(() => window.__step(1)); await p.screenshot({ path: path.join(TMP, `f${String(n++).padStart(4, '0')}.png`) }); } };
  await rec(45);   // the town
  // the machine: three clovers, a JACKPOT, a Mythic cutscene
  await p.evaluate(() => { const T = GAME.test, c = T.findTier(5, { body: 'drake', el: 0, back: 'bat' }, 300); T.go('hatch'); T.quiet(); T.nextEgg(c.seed, [0, .6, 1, 1.3, 1.6, 1.9, 2.1, 2.4, 2.7][5], { body: 'drake', el: 0, back: 'bat' }); }); await rec(12);
  await p.evaluate(() => GAME.test.pull([2, 2, 2])); await rec(60); await until(p, () => GAME.test.st().rev && GAME.test.st().rev.shown, rec); await rec(70);
  // breeding: the wheels spin
  await p.evaluate(() => { const T = GAME.test, S = T.S(); T.revealDone('town'); T.setBreed(S.team[0], S.team[1]); T.go('breed'); T.breed(); }); await rec(95);
  // the tower: a fight with a special move
  await p.evaluate(() => { const T = GAME.test; while (T.st().rev) T.revealDone('town'); T.startBattle(24); }); await rec(70);
  await p.evaluate(() => { const B = GAME.test.B(); B.team[0].sp = 1; GAME.test.special(B.team[0]); }); await rec(80);
  // the owl rates it
  await p.evaluate(() => { const T = GAME.test; T.openAppraise(T.S().team[0]); }); await rec(80);
  // and the dream: a Primordial
  await p.evaluate(() => { const T = GAME.test, c = T.findTier(8, { body: 'drake', mut: 5, back: 'bat', horn: 'crown' }, 900), r = T.addCrit(c.seed, { body: 'drake', mut: 5, back: 'bat', horn: 'crown' }, 2.7); T.forceReveal(r.id); }); await until(p, () => GAME.test.st().rev && GAME.test.st().rev.shown, rec, 220); await rec(75);
  ff('-framerate', '30', '-i', path.join(TMP, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', path.join(OUT, 'critter-breeder-trailer.mp4'));
  console.log('trailer frames', n);
  await p.context().close();
}
await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); console.log('media written to', OUT);
