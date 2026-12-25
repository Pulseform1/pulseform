// Plays games for real in Chromium (fast synthetic taps, drags and keys through the page's own input handling, in real
// time), then replays each recorded run in Node the way the server will, and requires the same score.
//   node pulsebox/pulse-wed/test-browser.cjs [engine-or-key ...]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const PW = (await import(path.resolve(__dirname, 'dist/pw-engine.mjs'))).default;
  const want = process.argv.slice(2), cat = PW.catalog().filter(c => !want.length || want.includes(c.engine) || want.includes(c.key));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 900, height: 900 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fails = 0;
  for (const c of cat) {
    await p.goto('file://' + path.resolve(__dirname, 'dist/pw-lab.html') + '?cd=0&g=' + c.key + '&seed=br-' + c.key); await p.evaluate(() => PWLAB.start());
    const box = await (await p.$('#stage canvas')).boundingBox(); const t0 = Date.now(); let n = 0;
    const lim = Math.min(c.limit, 25) * 1000;   /* long games: play 25 s of it, then let it run out */
    while (Date.now() - t0 < lim && !(await p.evaluate(() => !!window.lastRun))) {
      const x = box.x + box.width * (.1 + .8 * Math.random()), y = box.y + box.height * (.15 + .8 * Math.random()), r = Math.random();
      if (r < .5) await p.mouse.click(x, y, { delay: 10 + Math.random() * 60 });
      else if (r < .75) { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + 60 - Math.random() * 120, y - 80 - Math.random() * 120, { steps: 5 }); await p.mouse.up(); }
      else await p.keyboard.press(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'][Math.floor(Math.random() * 5)], { delay: 20 + Math.random() * 80 });
      n++; await p.waitForTimeout(40 + Math.random() * 160);
    }
    await p.waitForFunction(() => !!window.lastRun, null, { timeout: (c.limit + 10) * 1000 });
    const run = await p.evaluate(() => window.lastRun), rp = PW.replay(c.key, run.seed, run.log), ok = rp.score === run.score && !rp.error;
    if (!ok) fails++;
    console.log((ok ? 'ok  ' : 'FAIL') + ' ' + c.key.padEnd(24) + ' browser ' + run.score + ' replay ' + rp.score + ' (' + run.log.length + ' inputs, ' + n + ' actions)');
  }
  if (errs.length) { fails++; console.log('page errors', errs.slice(0, 5)); }
  console.log(fails ? fails + ' FAILURES' : 'browser runs all replay exactly'); await b.close(); process.exit(fails ? 1 : 0);
})();
