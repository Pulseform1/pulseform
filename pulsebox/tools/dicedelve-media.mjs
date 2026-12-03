// Makes the Dicedelve store media from the built page (python3 tools/build-games.py dicedelve first):
//   public/media/dicedelve-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480, 30 fps, ~20 s, H.264).
// The page runs on a virtual clock (requestAnimationFrame and performance.now are replaced before it loads), so every
// frame is stepped by hand and the trailer plays at true speed although headless Chromium draws slowly. Needs ffmpeg.
//   node tools/dicedelve-media.mjs        (DD_ONLY=cover|shots|trailer to make one piece)
import { createRequire } from 'module'; import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), PAGE = 'file://' + path.join(ROOT, 'public/games/dicedelve.html'), OUT = path.join(ROOT, 'public/media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-media-')), ONLY = process.env.DD_ONLY, ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader'] });
async function open(vp) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { let vt = 0, q = []; performance.now = () => vt; Date.now = (n => () => n + vt)(Date.now()); window.requestAnimationFrame = f => { q.push(f); return q.length; };
    window.__step = (n = 1) => { for (let i = 0; i < n; i++) { vt += 1000 / 30; const c = q; q = []; c.forEach(f => f(vt)); } }; try { localStorage.clear(); } catch (e) {} });
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('pageerror', e.message)); await p.goto(PAGE); await p.evaluate(() => window.__step(20));
  await p.evaluate(() => { const B = [...document.querySelectorAll('button')].find(x => /play/i.test(x.textContent)); B.click(); window.__step(10); const S = GAME.test.S(); S.gold = 640; S.lv = 6; S.hp = 54; });
  return p;
}
// a scripted fight turn: lock the dice worth keeping, reroll once, attack
const turn = p => p.evaluate(() => { const T = GAME.test, st = T.st(); if (st.mode !== 'combat' || st.phase !== 'roll') return; T.lockGood(); if (st.rr > 0) T.reroll(); window.__step(14); T.attack(); });
if (!ONLY || ONLY === 'shots' || ONLY === 'cover') {
  const p = await open({ width: 1280, height: 720 });
  await p.evaluate(() => { const T = GAME.test, S = T.S(); S.dice = S.dice.concat([S.dice[0]]); S.slots = 4; T.enter(3); T.openDoor('fight'); window.__step(50); T.lockGood(); window.__step(4); });
  await p.screenshot({ path: path.join(TMP, 'shot1.png') });
  await p.evaluate(() => { const T = GAME.test; T.enter(5); T.openDoor('boss'); window.__step(60); T.lockGood(); window.__step(4); });
  await p.screenshot({ path: path.join(TMP, 'boss.png') });
  await p.evaluate(() => { const T = GAME.test; T.S().gold = 900; T.goHome(); window.__step(5); }); await p.mouse.click(430, 400); await p.evaluate(() => { GAME.test.quiet(); GAME.test.forgeRoll(0); window.__step(12); GAME.test.quiet(); window.__step(1); });
  await p.screenshot({ path: path.join(TMP, 'shot2.png') });
  ff('-i', path.join(TMP, 'shot1.png'), '-vf', 'scale=960:540', '-q:v', '3', path.join(OUT, 'dicedelve-shot1.jpg'));
  ff('-i', path.join(TMP, 'shot2.png'), '-vf', 'scale=960:540', '-q:v', '3', path.join(OUT, 'dicedelve-shot2.jpg'));
  // the cover: the boss fight, square, the name over it
  ff('-i', path.join(TMP, 'boss.png'), '-vf', "crop=720:720:250:0,scale=600:600,drawbox=y=0:w=600:h=150:color=0x120e16@0.75:t=fill,drawtext=text='DICEDELVE':fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:fontsize=72:fontcolor=0xffb43a:x=(w-tw)/2:y=26:borderw=4:bordercolor=0x2a1408,drawtext=text='Roll your weapons. Delve deeper.':fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:fontsize=24:fontcolor=white:x=(w-tw)/2:y=110", '-q:v', '3', path.join(OUT, 'dicedelve-cover.jpg'));
  await p.context().close();
}
if (!ONLY || ONLY === 'trailer') {
  const p = await open({ width: 854, height: 480 }); let n = 0;
  const rec = async (frames, each) => { for (let i = 0; i < frames; i++) { if (each) await each(i); await p.evaluate(() => window.__step(1)); await p.screenshot({ path: path.join(TMP, `f${String(n++).padStart(4, '0')}.png`) }); } };
  await rec(60);   // the town at dusk
  await p.evaluate(() => GAME.test.quiet()); await p.mouse.click(285, 270); await rec(20); await p.evaluate(() => GAME.test.forgeRoll(0)); await rec(55);   // the forge rolls a die
  await p.evaluate(() => { const T = GAME.test, S = T.S(); S.dice = S.dice.concat([S.dice[0]]); S.slots = 4; T.enter(3); }); await rec(45);   // pick a door
  await p.evaluate(() => GAME.test.openDoor('fight')); await rec(195, async i => { if (i % 40 === 30) await turn(p); });   // a fight
  await p.evaluate(() => { const T = GAME.test; T.S().hp = 54; T.enter(5); T.openDoor('boss'); }); await rec(180, async i => { if (i % 45 === 40) await turn(p); });   // the Bone King
  await p.evaluate(() => { const T = GAME.test; T.enter(9); T.nextRoom(); T.nextRoom(); T.nextRoom(); }); await rec(60);   // the stairs: deeper, or home?
  ff('-framerate', '30', '-i', path.join(TMP, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '28', '-preset', 'slow', '-movflags', '+faststart', path.join(OUT, 'dicedelve-trailer.mp4'));
  await p.context().close();
}
await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); console.log('media written to', OUT);
