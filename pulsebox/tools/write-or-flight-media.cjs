// Write or Flight store media: node tools/write-or-flight-media.cjs [cover|shots|trailer]
// Frames are stepped and drawn one by one, so the clip is smooth however slow the computer is.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const PUB = path.join(__dirname, '..', 'public'), MED = path.join(PUB, 'media'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'wof-media-')), only = process.argv[2];
const save = (u, f) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined }), c = await b.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true }), p = await c.newPage(); p.on('pageerror', e => console.log('PAGE', e.message));
  await p.route('**/*', r => { const u = r.request().url(); if (u.includes('fonts.g')) return r.continue(); if (!u.startsWith('http://x/')) return r.abort(); r.fulfill({ path: path.join(PUB, u.slice(9).split('?')[0]) }); });
  await p.goto('http://x/games/write-or-flight.html'); await p.waitForTimeout(1500); await p.click('#bPlay'); await p.waitForTimeout(900);
  await p.evaluate(() => { const T = GAME.test; T.hold(true); window.cv2 = document.createElement('canvas'); cv2.width = 1280; cv2.height = 720; window.g2 = cv2.getContext('2d'); window.snap = q => { g2.setTransform(1, 0, 0, 1, 0, 0); GAME.draw(g2); return cv2.toDataURL('image/jpeg', q || .92); };
    window.say = w => { T.G.ink = 100; T.write(T.read(w)); }; window.fresh = (wave, mons) => { T.newGame('story'); T.step(40); T.G.wave = wave; T.G.queue = []; T.G.noteT = 0; T.G.score = wave * 290 + 20; mons.forEach(a => T.spawnMon(...a)); }; });
  if (!only || only === 'cover') {
    save(await p.evaluate(() => { const T = GAME.test, S = 2, k = document.createElement('canvas'); k.width = k.height = 600 * S; const g = k.getContext('2d'); g.scale(S, S); g.fillStyle = '#ffcf3a'; g.fillRect(0, 0, 600, 600);
      g.save(); g.translate(300, 330); g.rotate(-.035); g.fillStyle = 'rgba(70,40,0,.22)'; g.fillRect(-252, -400, 520, 760); g.fillStyle = '#fff'; g.fillRect(-262, -400, 520, 740); g.strokeStyle = '#cfe0ff'; g.lineWidth = 2; for (let y = -90; y < 330; y += 44) { g.beginPath(); g.moveTo(-262, y); g.lineTo(258, y); g.stroke(); } g.strokeStyle = '#ffb3c0'; g.beginPath(); g.moveTo(-214, -400); g.lineTo(-214, 340); g.stroke(); g.restore();
      const st = (w, x, y, s, o) => T.stamp(g, T.framesOf(T.findWord(w), s * S), x, y, s, o || {}), mn = (m, x, y, s, r) => T.stamp(g, T.scribble(m, 0), x, y, s, { rot: r || 0 });
      const tx = (t, x, y, z, col, r) => { g.save(); g.translate(x, y); g.rotate(r); g.font = z + 'px "Gochi Hand"'; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = z * .2; g.strokeText(t, 0, 0); g.strokeStyle = g.fillStyle = col; g.lineWidth = z * .045; g.strokeText(t, 0, 0); g.fillText(t, 0, 0); g.restore(); };
      mn('fly', 505, 262, 92, .1); st('dragon', 210, 392, 300); st('knight', 176, 262, 124); st('fireball', 392, 372, 74, { rot: .3 }); mn('brute', 498, 440, 210, .05); mn('run', 404, 540, 88); mn('blot', 312, 548, 84, -.1); st('cake', 74, 540, 84); 
      tx('Write', 226, 118, 138, '#1d1a2b', -.05); tx('or', 428, 100, 78, '#1d1a2b', .05); tx('Flight', 350, 208, 138, '#e8483b', -.03); st('pencil', 520, 92, 110, { rot: -.7 }); return k.toDataURL('image/png'); }), path.join(TMP, 'c.png'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(TMP, 'c.png'), '-vf', 'scale=600:600:flags=lanczos', '-q:v', '3', path.join(MED, 'write-or-flight-cover.jpg')]);
  }
  if (!only || only === 'shots') {
    const run = f => p.evaluate(f); await run(() => { fresh(9, [['brute', 1080], ['armor', 930], ['flame', 800], ['fly', 760, 230], ['fly', 980, 180], ['ghost', 1160]]); GAME.test.G.mons.forEach(m => { m.hp *= 3; m.max = m.hp; }); say('knight riding a dragon'); GAME.test.step(40); say('wizard'); GAME.test.step(30); say('5 giant fire arrows'); GAME.test.step(16); GAME.test.G.text = 'cake cannon'; GAME.test.G.typeT = 0; GAME.test.G.ink = 74; });
    save(await p.evaluate(() => snap(.95)), path.join(MED, 'write-or-flight-shot1.jpg'));
    await run(() => { fresh(6, [['eater', 1010], ['blot', 860], ['run', 720], ['split', 940], ['fly', 900, 210], ['armor', 1130]]); GAME.test.G.mons.forEach(m => { m.hp *= 3; m.max = m.hp; }); say('wall of cheese'); GAME.test.step(20); say('cake cannon'); GAME.test.step(40); say('rain of frogs'); GAME.test.step(75); GAME.test.G.text = 'army of penguins'; GAME.test.G.typeT = 0; GAME.test.G.ink = 58; });
    save(await p.evaluate(() => snap(.95)), path.join(MED, 'write-or-flight-shot2.jpg'));
  }
  if (!only || only === 'trailer') {
    await p.evaluate(() => { fresh(7, [['blot', 760], ['run', 900], ['fly', 900, 240], ['blot', 1040], ['brute', 1220]]); window.PLAN = ['5 giant fire arrows', 'knight riding a dragon', 'cake cannon', 'rain of frogs', 'tornado', 'monkey in a tank', 'piano']; window.fi = 0; window.nx = 14; window.wi = 0; window.ci = 0; });
    let n = 0; for (let k = 0; k < 45; k++) { const L = await p.evaluate(() => { const T = GAME.test, out = [], KS = ['blot', 'run', 'fly', 'armor', 'split', 'flame', 'hop']; for (let j = 0; j < 10; j++) { const G = T.G; fi++; G.hearts = Math.max(G.hearts, 4); if (fi % 26 === 0 && fi < 400) { const m = KS[(fi / 26) % KS.length]; T.spawnMon(m, 1330, m === 'fly' ? 230 : undefined); } if (--nx <= 0 && wi < PLAN.length) { const w = PLAN[wi]; if (ci < w.length) { G.text = w.slice(0, ++ci); G.typeT = 0; nx = 2; if (ci === w.length) nx = 7; } else { G.text = ''; say(w); G.ink = 88 - wi * 6; wi++; ci = 0; nx = 26; } } T.step(2); out.push(snap(.9)); } return out; }); for (const u of L) save(u, path.join(TMP, 'f' + String(n++).padStart(4, '0') + '.jpg')); }
    const out = path.join(MED, 'write-or-flight-trailer.mp4'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(TMP, 'f%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-preset', 'medium', '-movflags', '+faststart', out]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', out, '-vf', 'fps=0.8,scale=480:-1,tile=4x3', '-frames:v', '1', path.join(process.env.SHEET || TMP, 'wof-sheet.jpg')]);
  }
  await b.close(); fs.rmSync(TMP, { recursive: true, force: true }); console.log(fs.readdirSync(MED).filter(f => f.startsWith('write-or')).map(f => f + ' ' + fs.statSync(path.join(MED, f)).size).join('\n'));
})();
