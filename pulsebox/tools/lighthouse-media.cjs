// Makes the Lighthouse Keeper Rush store media from the built page (node tools/build-lighthouse.mjs first):
//   public/media/lighthouse-keeper-rush-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480).
//   node tools/lighthouse-media.cjs
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), PAGE = 'file://' + path.join(ROOT, 'public/games/lighthouse-keeper-rush.html'), OUT = path.join(ROOT, 'public/media'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-')), ID = 'lighthouse-keeper-rush';
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const ARGS = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const quiet = () => { for (const id of ['pause', 'intro']) document.getElementById(id).style.display = 'none'; };
// keep the creature close and in the beam, with a ship beside it
const scene = () => { const N = LH.N; LH.act('wheel'); N.t = 40; N.ships.push({ id: 7, a: N.lanes[0], d: 70, lost: .2, kind: 'ship', st: 0, lit: true }); setInterval(() => { N.cr.d = 40; N.cr.a = N.lanes[0] + .32; N.fuel = 85; N.ships.forEach(s => { s.d = Math.max(s.d, 62); s.lost = .2; }); if (!LH.free) LH.ME.a = N.lanes[0] + .14; LH.ME.pitch = -.3; }, 60); };
(async () => {
  const b = await chromium.launch({ args: ARGS });
  let p = await b.newPage({ viewport: { width: 1280, height: 720 } }); await p.goto(PAGE); await p.waitForTimeout(2500);
  await p.evaluate(() => { LH.start(7, 5, 3); }); await p.evaluate(quiet); await p.evaluate(scene); await p.waitForTimeout(3500); await p.screenshot({ path: path.join(TMP, 's1.png') });
  await p.evaluate(() => { LH.free = 1; LH.act('wheel'); LH.go(1); const N = LH.N; N.wins[0] = 1; N.dw.load = 2; setTimeout(() => { LH.ME.x = -1.5; LH.ME.z = -2; LH.ME.a = 1.3; LH.ME.pitch = -.15; }, 100); }); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(TMP, 's2.png') });
  for (const n of [1, 2]) ff('-i', path.join(TMP, `s${n}.png`), '-vf', 'scale=960:540', '-q:v', '2', path.join(OUT, `${ID}-shot${n}.jpg`)); await p.close();
  // cover: the tower from outside with its beam, and the name
  p = await b.newPage({ viewport: { width: 720, height: 720 } }); await p.goto(PAGE); await p.waitForTimeout(6000);
  await p.evaluate(() => { document.getElementById('sTitle').innerHTML = '<h1 style="font-size:84px;line-height:.95;margin-top:-330px">Lighthouse<br>Keeper Rush</h1>'; }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(TMP, 'c.png') });
  ff('-i', path.join(TMP, 'c.png'), '-vf', 'scale=600:600', '-q:v', '2', path.join(OUT, `${ID}-cover.jpg`)); await p.close();
  // trailer: outside, then the rail, then the floors below
  const cx = await b.newContext({ viewport: { width: 854, height: 480 }, recordVideo: { dir: TMP, size: { width: 854, height: 480 } } }); p = await cx.newPage(); await p.goto(PAGE); await p.waitForTimeout(5500);
  await p.evaluate(() => { LH.start(7, 5, 3); }); await p.evaluate(quiet); await p.evaluate(scene); await p.waitForTimeout(1500);
  await p.evaluate(() => { LH.free = 1; let t = 0; const a0 = LH.N.lanes[0]; setInterval(() => { t += .05; LH.ME.a = a0 + .14 + Math.sin(t * .9) * .5; }, 50); }); await p.waitForTimeout(6500);
  await p.evaluate(() => { LH.act('wheel'); LH.go(1); const N = LH.N; N.wins[0] = 1; N.dw.load = 2; let t = 0; setInterval(() => { t += .05; LH.ME.x = -1.5 + Math.sin(t * .5) * .8; LH.ME.z = -2 + t * .25; LH.ME.a = 1.3 + Math.sin(t * .7) * .7; LH.ME.pitch = -.15; }, 50); }); await p.waitForTimeout(4500);
  const v = await p.video().path(); await cx.close();
  ff('-ss', '1.5', '-i', v, '-t', '16.5', '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', '-an', path.join(OUT, `${ID}-trailer.mp4`));
  await b.close(); console.log(fs.readdirSync(OUT).filter(f => f.startsWith(ID)).map(f => f + ' ' + fs.statSync(path.join(OUT, f)).size).join('\n'));
})();
