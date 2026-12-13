// Blastfield trailer: node tools/blastfield-trailer.cjs   -> public/media/blastfield-trailer.mp4 (854x480, 15 fps)
// Frames are stepped by hand (the sim and effects advance exactly 1/15 s per frame), so it looks the same on any machine.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os'); const { execFileSync } = require('child_process');
const three = [path.join(__dirname, 'three.min.js'), process.env.THREE_JS || ''].find(f => f && fs.existsSync(f));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-trailer-')); let n = 0;
(async () => { const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await (await browser.newContext({ viewport: { width: 854, height: 480 } })).newPage();
  await page.route('**/*', r => { const u = r.request().url(); if (three && u.includes('three.min.js')) return r.fulfill({ body: fs.readFileSync(three), contentType: 'application/javascript' }); return r.continue(); });
  await page.goto('file://' + path.join(__dirname, '..', 'public', 'games', 'blastfield.html')); await page.waitForFunction(() => GAME.test && GAME.test.ready && GAME.test.dirty === 0, null, { timeout: 180000 });
  await page.click('#bPlay'); await page.waitForTimeout(400);
  await page.evaluate(() => { const T = GAME.test; for (const k in T.WPN) T.SV.own[k] = 1; T.setQ(0); document.getElementById('hud').style.display = 'none'; const m = document.getElementById('bMute'); if (m) m.style.display = 'none';
    window.frame = () => { for (let i = 0; i < 4; i++) { T.unpause(); const f = T.IN.fire, a = T.IN.alt; T.readInput(); T.IN.fire = f; T.IN.alt = a; T.simTick(1 / 60); } T.renderFrame(1 / 15); const c = document.getElementById('cv'), cx = c.getContext('2d'); cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, c.width, c.height); cx.restore(); }; });
  const map = async m => { await page.evaluate(m2 => { const T = GAME.test; T.startGame({ mode: 'sandbox', seed: 7, map: m2 }); T.unpause(); T.freeze(true); T.hud(false); }, m); for (let k = 0; k < 500; k++) { const d = await page.evaluate(() => { const T = GAME.test; for (let i = 0; i < 6; i++) T.renderFrame(1 / 60, true); return T.dirty; }); if (!d) break; } };
  const rec = async (frames, each) => { for (let i = 0; i < frames; i++) { await page.evaluate(i2 => { if (window.each) window.each(i2); window.frame(); }, i); await page.waitForTimeout(60); await page.screenshot({ path: path.join(TMP, String(n++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 }); } };
  // 1. Rustbay: the tall tower's base is cut and it comes down, seen from a hovering helicopter
  await map('rust');
  await page.evaluate(() => { const T = GAME.test, h = T.G.vehs[2]; T.enterVeh(h); h.x = 92; h.y = 36; h.z = 166; h.air = true; T.ME.yaw = h.yaw = Math.atan2(92 - 120.5, 166 - 138.5); T.ME.pitch = -.3;
    window.each = i => { const b = T.LM.tg.skyline[0], cx = (b[0] + b[3]) / 4, cz = (b[2] + b[5]) / 4; if (i === 6) T.hostEdit(['s', cx + 5, 24, cz + 5, 5], 0); if (i === 14) for (const o of [-6, -3, 0, 3, 6]) T.hostEdit(['c', cx - 8, 9, cz + o, cx + 8, 9, cz + o, 3], 0); T.ME.yaw += .002; }; });
  await rec(70);
  // 2. the tank in the harbour, firing into the sheds
  await page.evaluate(() => { const T = GAME.test; T.leaveVeh(); T.ME.dead = 0; T.ME.hp = 100; const v = T.G.vehs[0]; T.enterVeh(v); T.ME.yaw = v.yaw + .5; T.ME.pitch = -.12; T.keys.KeyW = true;
    window.each = i => { if (i === 18) T.keys.KeyW = false; T.IN.fire = i > 20 && i % 20 < 2 ? 1 : 0; T.IN.alt = i > 30 && i % 10 < 6 ? 1 : 0; }; });
  await rec(62);
  // 3. the quarry at golden hour: an orbital strike on the crusher plant, then the silos go
  await page.evaluate(() => { const T = GAME.test; T.IN.fire = T.IN.alt = 0; T.keys.KeyW = false; if (T.ME.veh) T.leaveVeh(); });
  await map('sun');
  await page.evaluate(() => { const T = GAME.test, M = T.ME; M.x = 160; M.z = 98; M.y = T.topAt(160, 98, 40) + 6; M.vy = 0; M.yaw = Math.atan2(160 - 185, 98 - 66); M.pitch = .02; M.wi = 11; M.cd = 0;
    window.each = i => { const M2 = T.ME; M2.vy = 0; M2.y = T.topAt(M2.x, M2.z, 40) + 6; if (i === 4) T.G.calls.push({ k: 'orbital', x: 185, y: 13, z: 66, t: 1.4, n: 1, rm: 1.3 }); if (i === 40) { T.hostEdit(['s', 203, 14, 64, 6], 0); T.hostEdit(['s', 196, 13, 64, 5], 0); } }; });
  await rec(70);
  await browser.close();
  const out = path.join(__dirname, '..', 'public', 'media', 'blastfield-trailer.mp4');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '15', '-i', path.join(TMP, '%04d.jpg'), '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '27', '-preset', 'slow', '-movflags', '+faststart', '-an', out]);
  fs.rmSync(TMP, { recursive: true, force: true }); console.log('trailer', fs.statSync(out).size, 'bytes,', n, 'frames');
})();
