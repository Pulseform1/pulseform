// Burnhollow trailer: node tools/burnhollow-trailer.cjs   -> public/media/burnhollow-trailer.mp4 (854x480, 15 fps)
// The page's clock and frame loop are replaced so every video frame is exactly 1/15 s of game time, on any machine.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bh-trailer-')); let n = 0;
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const page = await (await browser.newContext({ viewport: { width: 854, height: 480 } })).newPage();
  await page.addInitScript(() => {
    let now = 0, q = []; performance.now = () => now; window.requestAnimationFrame = f => { q.push(f); return q.length; };
    window.tick = () => { now += 1000 / 30; const f = q; q = []; for (const cb of f) cb(now); };
  });
  await page.goto('file://' + path.join(__dirname, '..', 'public', 'games', 'burnhollow.html'));
  await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.S);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.tick(); });
  await page.click('#bPlay');
  await page.addStyleTag({ content: '.mute,.hud,.toast{display:none!important} #cap{position:fixed;left:0;right:0;text-align:center;z-index:60;font:22px "Press Start 2P",monospace;color:#ffe27a;text-shadow:3px 3px 0 #b3300c,6px 6px 0 #000;pointer-events:none;transition:none}' });
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'cap'; document.body.appendChild(d); const T = GAME.test; T.S.tot = 1e9; T.nohud = true;
    // run the fire unseen for a while, sweeping and drifting, so a scene opens on a big burning hollow
    window.ff = (secs, a0, sw, vx, vy) => { for (let i = 0; i < secs * 60; i++) { T.P.aim = a0 + Math.sin(i / 50) * sw; T.P.fire = true; T.IN.sx = vx; T.IN.sy = vy; T.step(1 / 60); } T.IN.sx = T.IN.sy = 0; T.cam.x = T.P.x; T.cam.y = T.P.y; }; });
  const cap = (txt, top, size) => page.evaluate(([t, tp, sz]) => { const d = document.getElementById('cap'); d.innerHTML = t; d.style.top = tp + 'px'; d.style.fontSize = sz + 'px'; }, [txt, top, size || 22]);
  const rec = async (frames) => { for (let i = 0; i < frames; i++) { await page.evaluate(i2 => { if (window.each) window.each(i2); window.tick(); window.tick(); }, i); await page.screenshot({ path: path.join(TMP, String(n++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 }); } };
  const setup = (fn, arg) => page.evaluate(([f, a]) => { const T = GAME.test; (new Function('T', 'a', f))(T, a); }, [fn.toString().replace(/^[^{]*{|}$/g, ''), arg]);

  // 1. a tiny guy with a lighter taped to a stick, in the only cave there is
  await setup(() => { T.S.up = [0, 0, 0, 0, 0, 0, 0, 0]; T.calc(); T.IN.down = true;
    window.each = i => { T.IN.mx = 640 + Math.cos(-.4 + Math.sin(i / 9) * .5) * 300; T.IN.my = 360 + Math.sin(-.4 + Math.sin(i / 9) * .5) * 300; }; });
  await cap('ONE TINY GUY', 60); await rec(22); await cap('ONE GIANT LOG', 60); await rec(22);
  // 2. upgrades: the lighter becomes a pipe, then a torch, then a burner
  await cap('UPGRADE IT', 60);
  await setup(() => { T.S.c = 1e12; window.each = i => { T.IN.mx = 640 + Math.cos(-.2 + Math.sin(i / 11) * .8) * 300; T.IN.my = 360 + Math.sin(-.2 + Math.sin(i / 11) * .8) * 300; if (i % 6 === 3) for (let k = 0; k < 8; k++) T.buy(k); T.shop = false; }; });
  await rec(48);
  // 3. the fire takes hold and spreads through the wood on its own; sap pockets burst
  await cap('AGAIN', 60);
  await setup(() => { T.S.up = [22, 18, 30, 14, 14, 6, 8, 8]; T.calc(); window.ff(7, 0, 1.4, .5, 0); T.IN.keys = { KeyD: true };
    window.each = i => { if (i === 18) T.IN.keys = {}; if (i === 30) T.IN.keys = { KeyW: true }; if (i === 44) T.IN.keys = {}; T.IN.mx = 640 + Math.cos(-.3 + Math.sin(i / 8) * 1.1) * 300; T.IN.my = 360 + Math.sin(-.3 + Math.sin(i / 8) * 1.1) * 300; }; });
  await rec(55);
  // 4. and again, until it is ridiculous
  await cap('AND AGAIN', 60);
  await setup(() => { T.S.up = [70, 60, 90, 60, 40, 20, 20, 20]; T.calc(); window.ff(6, Math.PI, 1.6, -.6, .2); T.IN.keys = { KeyA: true };
    window.each = i => { if (i === 25) T.IN.keys = { KeyS: true }; if (i === 45) T.IN.keys = {}; T.IN.mx = 640 + Math.cos(Math.PI + .2 + Math.sin(i / 10) * 1.3) * 300; T.IN.my = 360 + Math.sin(Math.PI + .2 + Math.sin(i / 10) * 1.3) * 300; }; });
  await rec(60);
  // 5. rebirth: a tougher log and a new colour of fire
  await cap('THEN BE REBORN', 60);
  await setup(() => { T.IN.down = false; T.IN.keys = {}; T.S.life = T.rebReq() * 2; T.rebirth(); T.S.up = [30, 24, 40, 20, 14, 6, 6, 6]; T.calc(); window.ff(4, -.3, 1.5, .3, -.2); T.IN.down = true;
    window.each = i => { T.IN.mx = 640 + Math.cos(-.5 + Math.sin(i / 9) * .9) * 300; T.IN.my = 360 + Math.sin(-.5 + Math.sin(i / 9) * .9) * 300; }; });
  await rec(50);
  // 6. the name
  await cap('BURN<br><span style="color:#ff9a2e">HOLLOW</span>', 150, 44);
  await rec(10); await cap('BURN<br><span style="color:#ff9a2e">HOLLOW</span><br><span style="font-size:13px;color:#fff;line-height:3">BURN ALL OF IT</span>', 150, 44); await rec(24);
  await browser.close();
  const out = path.join(__dirname, '..', 'public', 'media', 'burnhollow-trailer.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-i', path.join(TMP, '%04d.jpg'), '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(TMP, { recursive: true, force: true }); console.log('trailer', fs.statSync(out).size, 'bytes,', n, 'frames');
})();
