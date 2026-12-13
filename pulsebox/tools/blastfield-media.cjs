// Blastfield cover and screenshots: node tools/blastfield-media.cjs   (needs three.min.js r128 beside it, or the network)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const three = [path.join(__dirname, 'three.min.js'), process.env.THREE_JS || ''].find(f => f && fs.existsSync(f));
(async () => { const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = n => path.join(__dirname, '..', 'public', 'media', n);
  const open = async (w, h) => { const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
    await page.route('**/*', r => { const u = r.request().url(); if (three && u.includes('three.min.js')) return r.fulfill({ body: fs.readFileSync(three), contentType: 'application/javascript' }); return r.continue(); });
    await page.goto('file://' + path.join(__dirname, '..', 'public', 'games', 'blastfield.html')); await page.waitForFunction(() => GAME.test && GAME.test.ready && GAME.test.dirty === 0, null, { timeout: 180000 });
    await page.click('#bPlay'); await page.waitForTimeout(400);
    await page.evaluate(() => { const T = GAME.test; for (const k in T.WPN) T.SV.own[k] = 1; T.setQ(0); T.startGame({ mode: 'sandbox', seed: 7 }); T.unpause(); T.freeze(true); document.getElementById('hud').style.display = 'none'; const m = document.getElementById('bMute'); if (m) m.style.display = 'none';
      window.step = n => { for (let i = 0; i < n; i++) { T.unpause(); const f = T.IN.fire, a = T.IN.alt; T.readInput(); T.IN.fire = f; T.IN.alt = a; T.simTick(1 / 60); T.renderFrame(1 / 60, i < n - 1); } }; });
    return page; };
  // cover (square, as the hub shows it): looking up from the park at the tall tower as it comes down, the tank in front, blasts going off, the logo centred
  { const page = await open(720, 720);
    await page.evaluate(() => { const T = GAME.test, M = T.ME; T.hud(3); T.applyEnv('sun'); T.X.gun.scale.setScalar(0); M.x = 88; M.z = 175; M.y = 27; M.vy = 0; M.yaw = Math.atan2(-(119 - M.x), -(138.3 - M.z)); M.pitch = -.03; window.hold = () => { M.y = 27; M.vy = 0; M.x = 88; M.z = 175; }; window.step(3);
      const b = T.LM.tg.skyline[0], cx = (b[0] + b[3]) / 4, cz = (b[2] + b[5]) / 4; for (const o of [-6, -3, 0, 3, 6]) T.hostEdit(['c', cx - 8, 15, cz + o, cx + 8, 15, cz + o, 3], 1); window.step(32);
      T.hostEdit(['s', cx + 3, 33, cz + 7, 6], 0); T.hostEdit(['s', cx - 6, 20, cz + 9, 5], 0); window.step(4); T.hostEdit(['s', cx + 8, 9, cz + 12, 5.5], 0); T.hostEdit(['s', cx - 2, 26, cz + 11, 4], 0); window.hold(); });
    await page.evaluate(() => { window.step(2); window.hold(); window.step(1); }); await page.waitForTimeout(2500); const png = path.join(require('os').tmpdir(), 'bf-cover.png'); await page.screenshot({ path: png });
    require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=600:600:flags=lanczos', '-q:v', '3', out('blastfield-cover.jpg')]); console.log('cover'); await page.context().close(); }
  const page = await open(1280, 720);
  const shot = async (n, k) => { await page.evaluate(k2 => window.step(k2), k); await page.waitForFunction(() => GAME.test.dirty === 0, null, { timeout: 60000 }).catch(() => {}); await page.evaluate(() => window.step(1)); await page.waitForTimeout(2500); await page.screenshot({ path: out(n), type: 'jpeg', quality: 88 }); console.log(n); };
  if (process.env.COVER_ONLY) { await browser.close(); return; }
  await page.evaluate(() => { GAME.test.startGame({ mode: 'sandbox', seed: 7 }); GAME.test.unpause(); });
  // shot 1: the tank in the harbour, firing
  await page.evaluate(() => { const T = GAME.test; T.hud(true); T.leaveVeh(); T.ME.dead = 0; T.ME.hp = 100; const v = T.G.vehs[0]; T.enterVeh(v); T.ME.yaw = v.yaw + .5; T.ME.pitch = -.12; T.keys.KeyW = true; window.step(40); T.keys.KeyW = false; T.IN.fire = 1; });
  await shot('blastfield-shot1.jpg', 16);
  // shot 2: on foot downtown with the big beam
  await page.evaluate(() => { const T = GAME.test; T.IN.fire = 0; T.leaveVeh(); const M = T.ME; M.x = 132; M.z = 168; M.y = T.topAt(132, 168, 12) + .05; M.yaw = .5; M.pitch = .16; M.wi = 10; M.cd = 0; T.IN.fire = 1; window.step(90); T.IN.fire = 0; });
  await shot('blastfield-shot2.jpg', 5);
  await browser.close(); })();
