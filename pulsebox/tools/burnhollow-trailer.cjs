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
  await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.S); await page.evaluate(() => { GAME.test.menu = false; });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(800);
  await page.evaluate(() => { for (let i = 0; i < 4; i++) window.tick(); });
  await page.waitForTimeout(100);
  await page.addStyleTag({ content: '.mute,.hud,.toast{display:none!important} #cap{position:fixed;left:0;right:0;text-align:center;z-index:60;font:22px "Press Start 2P",monospace;color:#ffe27a;text-shadow:3px 3px 0 #b3300c,6px 6px 0 #000;pointer-events:none;transition:none}' });
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'cap'; document.body.appendChild(d); const T = GAME.test; T.S.tot = 1e9; T.nohud = true;
    // run the fire unseen for a while, sweeping and drifting, so a scene opens on a big burning hollow
    window.ff = (secs, a0, sw, vx, vy) => { for (let i = 0; i < secs * 60; i++) { T.P.aim = a0 + Math.sin(i / 50) * sw; T.P.fire = true; T.IN.sx = vx; T.IN.sy = vy; T.step(1 / 60); } T.IN.sx = T.IN.sy = 0; T.cam.x = T.P.x; T.cam.y = T.P.y; }; });
  const cap = (txt, top, size) => page.evaluate(([t, tp, sz]) => { const d = document.getElementById('cap'); d.innerHTML = t; d.style.top = tp + 'px'; d.style.fontSize = sz + 'px'; }, [txt, top, size || 22]);
  const rec = async (frames) => { for (let i = 0; i < frames; i++) { await page.evaluate(i2 => { if (window.each) window.each(i2); window.tick(); window.tick(); }, i); await page.screenshot({ path: path.join(TMP, String(n++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 }); } };
  const setup = (fn, arg) => page.evaluate(([f, a]) => { const T = GAME.test; (new Function('T', 'a', f))(T, a); }, [fn.toString().replace(/^[^{]*{|}$/g, ''), arg]);

  const around = (a0, sw, sp) => 'T.IN.mx = 640 + Math.cos(' + a0 + ' + Math.sin(i / ' + sp + ') * ' + sw + ') * 300; T.IN.my = 360 + Math.sin(' + a0 + ' + Math.sin(i / ' + sp + ') * ' + sw + ') * 300;';
  // 1. a tiny guy, a taped lighter, and burning goo that sticks to the wood
  await setup(() => { T.S.up = [0, 0, 0, 0, 0, 0, 0, 0]; T.calc(); T.IN.down = true; window.each = i => { T.IN.mx = 640 + Math.cos(-.4 + Math.sin(i / 9) * .5) * 300; T.IN.my = 360 + Math.sin(-.4 + Math.sin(i / 9) * .5) * 300; }; });
  await cap('ONE TINY GUY', 60); await rec(20); await cap('STICKY BURNING GOO', 60); await rec(26);
  // 2-3. a close-up of the gun on a dark stand: each upgrade bolts on or grows a part, and the part flashes as it goes on
  await setup(() => { T.IN.down = false; T.S.c = 1e15; T.S.up = [0, 0, 0, 0, 0, 0, 0, 0]; T.calc();
    const c = document.createElement('canvas'); c.id = 'stand'; c.width = 854; c.height = 480; c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;z-index:55'; document.body.appendChild(c);
    let last = '', lastT = 0;
    window.stand = (i, k) => { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); const gr = g.createRadialGradient(427, 240, 40, 427, 240, 520); gr.addColorStop(0, '#3a2414'); gr.addColorStop(1, '#070403'); g.fillStyle = gr; g.fillRect(0, 0, 854, 480);
      if (k >= 0) { T.buy(k); const b = T.bandOf(T.S.up[k]); last = '+1 ' + T.UP[k].n + (b >= 0 ? '  ' + T.MATS[b][0] : ''); lastT = 12; }
      const st = T.ST.stage, L = T.GLEN[st] + 2 * Math.min(9, 1 + Math.floor(Math.sqrt(T.S.up[1]))) + 10, sc = Math.max(2, Math.min(18, Math.floor(Math.min(700 / L, 250 / (T.GLEN[st] > 30 ? 28 : 16)))));
      g.save(); g.translate(427 - (L / 2 - 6) * sc, 220); g.scale(sc, sc); T.drawSkinned(g, st, i / 15, true, null, T.S.skin, 1, 0, -1); g.restore();
      g.textAlign = 'center'; g.font = '14px "Press Start 2P"'; g.fillStyle = '#000'; g.fillText(T.ST.stage >= 0 ? '' : '', 0, 0);
      if (lastT-- > 0) { g.globalAlpha = Math.min(1, lastT / 4); g.font = '16px "Press Start 2P"'; g.fillStyle = '#000'; g.fillText(last, 429, 432); g.fillStyle = '#d8ffc8'; g.fillText(last, 427, 430); g.globalAlpha = 1; } };
    window.each = i => window.stand(i, i % 3 === 1 ? [2, 1, 0, 3, 4, 5, 7, 6][(i / 3 | 0) % 8] : -1); });
  await cap('EVERY UPGRADE IS A PART', 50, 18); await rec(54);
  await setup(() => { window.each = i => { let k = -1; if (i % 8 === 4) { k = (i / 8 | 0) % 8; const lv = [5, 10, 15, 25, 35, 50, 70, 100][Math.min(7, i / 8 | 0)]; for (let j = 0; j < 8; j++) T.S.up[j] = Math.max(T.S.up[j], lv - 1); T.calc(); } window.stand(i, k); }; });
  await cap('SCRAP TO PLASMA', 50, 18); await rec(66);
  await setup(() => { document.getElementById('stand').remove(); });
  // 4. back in the log: a big gun pouring goo into the wood, the goo clinging, steaming and eating in
  await setup(() => { T.shop = false; T.nohud = true; T.S.up = [40, 34, 50, 30, 20, 10, 12, 12]; T.calc(); window.ff(5, 0, 1.4, .5, 0); T.IN.down = true; T.IN.keys = {};
    window.each = i => { if (i === 20) T.IN.keys = { KeyW: true }; if (i === 34) T.IN.keys = {}; T.IN.mx = 640 + Math.cos(-.3 + Math.sin(i / 8) * 1.1) * 300; T.IN.my = 360 + Math.sin(-.3 + Math.sin(i / 8) * 1.1) * 300; }; });
  await cap('MELT THE WHOLE LOG', 60); await rec(50);
  // 5. skins: thirty of them, flicked through while it fires
  await setup(() => { T.S.up = [110, 100, 110, 100, 100, 100, 100, 100]; T.calc(); T.S.bought = 9999; T.S.rb = 9; T.S.burned = 9e9; window.ff(3, Math.PI, 1.5, -.5, .2);
    window.each = i => { if (i % 4 === 0) T.S.skin = (i / 4 | 0) % 30; T.IN.mx = 640 + Math.cos(Math.PI + .2 + Math.sin(i / 10) * 1.3) * 300; T.IN.my = 360 + Math.sin(Math.PI + .2 + Math.sin(i / 10) * 1.3) * 300; }; });
  await cap('30 SKINS', 60); await rec(60);
  // 6. the name
  await setup(() => { T.S.skin = 29; });
  await cap('BURN<br><span style="color:#ff9a2e">HOLLOW</span>', 150, 44);
  await rec(10); await cap('BURN<br><span style="color:#ff9a2e">HOLLOW</span><br><span style="font-size:13px;color:#fff;line-height:3">BURN ALL OF IT</span>', 150, 44); await rec(24);
  await browser.close();
  const out = path.join(__dirname, '..', 'public', 'media', 'burnhollow-trailer.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-i', path.join(TMP, '%04d.jpg'), '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(TMP, { recursive: true, force: true }); console.log('trailer', fs.statSync(out).size, 'bytes,', n, 'frames');
})();
