// Makes the DELIVERY DISASTER store media from the source (it builds a private debug copy of the page first):
//   public/media/delivery-disaster-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480, 30 fps, ~18 s, H.264).
// requestAnimationFrame is replaced by a manual clock, so every frame is stepped at exactly 1/30 s and the trailer plays at
// true speed even though headless Chromium renders slowly. Needs ffmpeg on PATH.
// Run: node tools/delivery-disaster-media.cjs        (DDM_ONLY=cover|shot1|shot2|trailer to make one piece)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'public/media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'dd-media-'));
const ONLY = process.env.DDM_ONLY;
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);

// a debug build with a hook into the game's internals (never shipped)
const SRC = path.join(ROOT, 'src/games/delivery-disaster/19-main.js'), orig = fs.readFileSync(SRC, 'utf8');
const PAGE = path.join(TMP, 'dd.html');
try {
  fs.writeFileSync(SRC, orig + '\nDD._peek = () => ({ G, POL, spawnCop, addHeat, W, CAM });\n');
  execFileSync('node', [path.join(ROOT, 'tools/build-delivery-disaster.mjs'), '--out', PAGE]);
} finally { fs.writeFileSync(SRC, orig); }

async function open(browser, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.error('pageerror', e.message));
  await p.addInitScript(() => {
    window.__raf = []; window.__t = 1000;
    window.requestAnimationFrame = cb => { window.__raf.push(cb); return window.__raf.length; };
    window.__step = n => { for (let i = 0; i < n; i++) { const q = window.__raf; window.__raf = []; window.__t += 1000 / 30; for (const cb of q) cb(window.__t); } };
  });
  await p.goto('file://' + PAGE);
  for (let i = 0; i < 2400 && !(await p.evaluate(() => !!(window.DD && DD.ready))); i++) { await p.evaluate(() => window.__step && window.__step(1)); await p.waitForTimeout(50); }
  await p.evaluate(() => { DD.wipe(); DD.give(90000, 40000); });
  await p.evaluate(() => { DD.quality('high'); document.body.classList.add('media'); });
  return p;
}
const step = (p, n) => p.evaluate(n => window.__step(n), n);
// put the player in a vehicle on a straight road, driving east
async function drive(p, id, x, z) {
  await p.evaluate(([id, x, z]) => {
    DD.useVehicle(id); const { G } = DD._peek(), v = G.myVehicle;
    v.pos.set(x, 0, z); v.yaw = Math.PI / 2; v.vel.set(0, 0, 0);
    DD.tp(x - 3, z); DD.enter && DD.enter();
  }, [id, x, z]);
}
async function enter(p) { await p.keyboard.press('KeyE'); await step(p, 3); }

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shotJpg = async (p, file, clip) => { const f = path.join(TMP, 'x.png'); await p.screenshot({ path: f, clip }); ff('-i', f, '-q:v', '3', path.join(OUT, file)); };

  if (!ONLY || ONLY === 'shot1' || ONLY === 'shot2' || ONLY === 'cover') {
    const p = await open(browser, { width: 960, height: 540 });
    await p.evaluate(() => DD.start('free')); await step(p, 40);
    // shot 1: the gold megacar tearing down the road through a beach ball storm
    await drive(p, 'aurum', -200, 73); await enter(p);
    await p.keyboard.down('KeyW'); await step(p, 50); await p.evaluate(() => DD.event('balls')); await step(p, 70);
    if (!ONLY || ONLY === 'shot1') await shotJpg(p, 'delivery-disaster-shot1.jpg');
    await p.keyboard.up('KeyW');
    // shot 2: the van with the police on its tail
    await p.evaluate(() => DD.endEvent()); await p.keyboard.press('KeyE'); await step(p, 5);
    await drive(p, 'van', -150, 153); await enter(p);
    await p.evaluate(() => { const { addHeat, spawnCop, G } = DD._peek(); addHeat(6, 'Trailer'); const v = G.myVehicle; for (const dz of [-1, 1]) { const c = spawnCop(v.pos.x, v.pos.z); if (c) { c.pos.set(v.pos.x - 16 - dz * 6, 0, v.pos.z + dz * 2.5); c.yaw = Math.PI / 2; c.sp = 26; } } });
    await p.keyboard.down('KeyW'); await step(p, 75);
    if (!ONLY || ONLY === 'shot2') await shotJpg(p, 'delivery-disaster-shot2.jpg');
    await p.keyboard.up('KeyW');
    await p.close();
  }
  if (!ONLY || ONLY === 'cover') {
    // cover: the title screen, square
    const p = await open(browser, { width: 900, height: 900 });
    await step(p, 90);
    await p.evaluate(() => { document.getElementById('toasts').innerHTML = ''; });
    await shotJpg(p, 'delivery-disaster-cover-big.jpg');
    ff('-i', path.join(OUT, 'delivery-disaster-cover-big.jpg'), '-vf', 'scale=600:600', '-q:v', '3', path.join(OUT, 'delivery-disaster-cover.jpg'));
    fs.unlinkSync(path.join(OUT, 'delivery-disaster-cover-big.jpg'));
    await p.close();
  }
  if (!ONLY || ONLY === 'trailer') {
    const p = await open(browser, { width: 854, height: 480 });
    let n = 0; const FR = path.join(TMP, 'f'); fs.mkdirSync(FR, { recursive: true });
    const rec = async (frames) => { for (let i = 0; i < frames; i++) { await step(p, 1); await p.screenshot({ path: path.join(FR, String(n++).padStart(5, '0') + '.png') }); } };
    // 1. title screen (2.5 s)
    await step(p, 20); await rec(75);
    // 2. the megacar, then a chaos event (5 s)
    await p.evaluate(() => DD.start('free')); await step(p, 30);
    await drive(p, 'aurum', -220, 73); await enter(p);
    await p.keyboard.down('KeyW'); await rec(60); await p.evaluate(() => DD.event('balls')); await rec(90); await p.keyboard.up('KeyW');
    // 3. police chase (5 s)
    await p.evaluate(() => DD.endEvent()); await p.keyboard.press('KeyE'); await step(p, 5);
    await drive(p, 'van', -200, 153); await enter(p);
    await p.evaluate(() => { const { addHeat, spawnCop, G } = DD._peek(); addHeat(6, 'Trailer'); const v = G.myVehicle; for (const dz of [-1, 1]) { const c = spawnCop(v.pos.x, v.pos.z); if (c) { c.pos.set(v.pos.x - 18 - dz * 6, 0, v.pos.z + dz * 2.5); c.yaw = Math.PI / 2; c.sp = 26; } } });
    await p.keyboard.down('KeyW'); await rec(150); await p.keyboard.up('KeyW');
    // 4. a delivery with confetti (3.5 s)
    await p.keyboard.press('KeyE'); await step(p, 5);
    await p.evaluate(() => { DD.take(); DD.grab(); DD.toDest(); }); await rec(105);
    ff('-framerate', '30', '-i', path.join(FR, '%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', path.join(OUT, 'delivery-disaster-trailer.mp4'));
    await p.close();
  }
  await browser.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  for (const f of fs.readdirSync(OUT).filter(f => f.startsWith('delivery-disaster-'))) console.log(f, fs.statSync(path.join(OUT, f)).size);
})();
