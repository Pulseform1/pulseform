// Makes the Dicedelve store media from the built page (python3 tools/build-games.py dicedelve first):
//   public/media/dicedelve-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480, 30 fps, ~20 s, H.264).
// The page runs on a virtual clock (requestAnimationFrame and performance.now are replaced before it loads), so every
// frame is stepped by hand and the trailer plays at true speed although headless Chromium draws slowly. Needs ffmpeg.
// The cover's title is drawn in the page itself, in the game's own pixel font.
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
  const p = await ctx.newPage(); p.on('pageerror', e => console.error('pageerror', e.message)); await p.goto(PAGE); await p.waitForTimeout(1500); await p.evaluate(() => document.fonts.ready); await p.evaluate(() => window.__step(20));
  await p.evaluate(() => { const B = [...document.querySelectorAll('button')].find(x => /play/i.test(x.textContent)); B.click(); window.__step(10); const T = GAME.test, S = T.S(); S.gold = 640; S.lv = 6; S.hp = 54; T.quiet(); });
  return p;
}
// a strong set of dice, so the fights in the media are short and loud
const kit = p => p.evaluate(() => { const S = GAME.test.S(); S.slots = 4; S.dice = [S.dice[0], S.dice[1], S.dice[2], S.dice[0]].map((d, i) => Object.assign({}, d, { f: d.f.map(f => ({ t: f.t, v: f.t === 'x' || f.t === 'crit' ? f.v : f.v + 3 })), n: ['Grand Steel Blade', 'Grand Steel Ember', 'Fine Steel Mender', 'Grand Steel Blade'][i], r: [2, 2, 1, 2][i] })); });
// step (and record) until the player can roll
const untilRoll = async (p, rec) => { for (let i = 0; i < 300; i++) { if (await p.evaluate(() => GAME.test.st().phase) === 'roll') return; await rec(1); } };
// two strikes: fire knocks down the two that fear it, then a slash drops the last; the rush finishes them
async function weakFight(p, rec) {
  await p.evaluate(() => { const T = GAME.test, S = T.S(); T.quiet(); S.know.skel = { fire: 'w' }; S.know.ghoul = { fire: 'w' }; S.know.rat = { atk: 'w' }; T.spawn(['skel', 'ghoul', 'rat'], 3); });
  await rec(32); await untilRoll(p, rec);
  await p.evaluate(() => { const T = GAME.test, C = T.C(); T.face(0, 5); T.face(1, 0); T.face(2, 5); T.face(3, 5); C.dice[1].lock = true; T.target(C.en.findIndex(e => e.k === 'skel')); }); await rec(14);
  await p.evaluate(() => GAME.test.attack()); await rec(62); await untilRoll(p, rec);
  await p.evaluate(() => { const T = GAME.test, C = T.C(); T.face(0, 0); T.face(1, 5); T.face(2, 5); T.face(3, 5); C.dice[0].lock = true; T.target(C.en.findIndex(e => e.k === 'rat')); }); await rec(10);
  await p.evaluate(() => GAME.test.attack()); await rec(36);
  await p.evaluate(() => GAME.test.rush()); await rec(84);
}
if (!ONLY || ONLY === 'shots' || ONLY === 'cover') {
  const p = await open({ width: 1280, height: 720 }); await kit(p); const snap = async n => p.screenshot({ path: path.join(TMP, n + '.png') });
  let k = 0; const rec = async n => { for (let i = 0; i < n; i++) { await p.evaluate(() => window.__step(1)); k++; if (k === 78) await snap('weak'); } };
  await weakFight(p, rec);
  await p.evaluate(() => { const T = GAME.test; T.enter(1); T.goHome(); T.quiet(); window.__step(40); }); await snap('town');
  // the cover: lightning into the Bone King's weak spot
  await p.evaluate(() => { const T = GAME.test, S = T.S(); T.quiet(); S.know.boneking = { prc: 'w', psn: 'n' }; S.dice[2] = T.die('storm', 5, 2, 1); T.enter(5); T.openDoor('boss'); }); await untilRoll(p, rec); await rec(30); await p.evaluate(() => GAME.test.bare(true));
  await p.evaluate(() => { const T = GAME.test, B = T.C().en[0]; T.face(0, 5); T.face(1, 5); T.face(2, 0); T.face(3, 5); T.quiet(); T.attack(); T.hold(330, 'raise'); for (let i = 0; i < 9; i++) { B.hit = 0; window.__step(1); } T.quiet(); B.hit = 0; window.__step(1); }); await snap('cover');
  ff('-i', path.join(TMP, 'weak.png'), '-vf', 'scale=960:540:flags=neighbor', '-q:v', '2', path.join(OUT, 'dicedelve-shot1.jpg'));
  ff('-i', path.join(TMP, 'town.png'), '-vf', 'scale=960:540:flags=neighbor', '-q:v', '2', path.join(OUT, 'dicedelve-shot2.jpg'));
  // the cover: square, the hero and the boss in the middle, the name in the game's own pixel font
  const png = fs.readFileSync(path.join(TMP, 'cover.png')).toString('base64');
  const jpg = await p.evaluate(async src => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 470, 6, 660, 660, 0, 0, 600, 600);
    g.fillStyle = 'rgba(12,8,18,.84)'; g.fillRect(0, 456, 600, 144); g.fillStyle = '#ffb43a'; g.fillRect(0, 450, 600, 6);
    const t2 = (s, x, y, px, c, o) => { g.font = `${px}px "Press Start 2P"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#0c0812'; for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [o, o], [-o, -o], [o, -o], [-o, o], [o, o * 2], [0, o * 2]]) g.fillText(s, x + dx, y + dy); g.fillStyle = c; g.fillText(s, x, y); };
    t2('DICEDELVE', 300, 512, 48, '#ffd23f', 5); t2('HIT THEM WHERE IT HURTS', 300, 566, 16, '#ffffff', 3); return c.toDataURL('image/jpeg', .9); }, png);
  fs.writeFileSync(path.join(OUT, 'dicedelve-cover.jpg'), Buffer.from(jpg.split(',')[1], 'base64'));
  await p.context().close();
}
if (!ONLY || ONLY === 'trailer') {
  const p = await open({ width: 854, height: 480 }); await kit(p); let n = 0;
  const rec = async frames => { for (let i = 0; i < frames; i++) { await p.evaluate(() => window.__step(1)); await p.screenshot({ path: path.join(TMP, `f${String(n++).padStart(4, '0')}.png`) }); } };
  await rec(54);   // the town at dusk
  await p.evaluate(() => { GAME.test.quiet(); GAME.test.panel('forge'); }); await rec(14); await p.evaluate(() => GAME.test.forgeRoll(0, 'prc')); await rec(46);   // the forge rolls a die
  await p.evaluate(() => { const T = GAME.test; T.panel(null); T.quiet(); T.enter(3); }); await rec(40);   // pick a door
  await weakFight(p, rec);   // weak spots, ONE MORE, ALL-IN RUSH
  await p.evaluate(() => { const T = GAME.test; T.quiet(); T.S().hp = 54; T.enter(5); T.openDoor('boss'); }); await rec(110);   // the Bone King
  await p.evaluate(() => { const T = GAME.test; T.quiet(); T.enter(9); T.nextRoom(); T.nextRoom(); T.nextRoom(); }); await rec(50);   // the stairs: deeper, or home?
  ff('-framerate', '30', '-i', path.join(TMP, 'f%04d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', path.join(OUT, 'dicedelve-trailer.mp4'));
  console.log('trailer frames', n);
  await p.context().close();
}
await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); console.log('media written to', OUT);
