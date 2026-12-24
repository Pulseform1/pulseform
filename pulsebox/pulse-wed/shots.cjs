// Screenshots of every variant a couple of seconds in (with a few taps), into a contact sheet: node shots.cjs [engine] [out.png]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const PW = (await import(path.resolve(__dirname, 'dist/pw-engine.mjs'))).default, want = process.argv[2], out = process.argv[3] || '/tmp/pw-shots.png';
  const cat = PW.catalog().filter(c => !want || want === 'all' || c.engine === want || c.key === want);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 500, height: 500 } }); const imgs = [];
  for (const c of cat) {
    await p.goto('file://' + path.resolve(__dirname, 'dist/pw-lab.html') + '?cd=0&g=' + c.key + '&seed=shot'); await p.addStyleTag({ content: 'header,#info{display:none!important} main{padding:0;display:block} #stage{width:500px;height:500px;border-radius:0}' });
    await p.evaluate(() => PWLAB.start()); await p.waitForTimeout(1600);
    for (let i = 0; i < 4; i++) { await p.mouse.click(120 + Math.random() * 260, 150 + Math.random() * 280); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250); }
    await p.waitForTimeout(500); imgs.push({ k: c.key, b64: (await p.screenshot()).toString('base64') });
  }
  const html = '<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(4,300px);gap:6px;font:12px system-ui;color:#fff">' + imgs.map(i => `<div><img src="data:image/png;base64,${i.b64}" width="300"><div>${i.k}</div></div>`).join('') + '</body>';
  const q = await b.newPage({ viewport: { width: 1224, height: 400 } }); await q.setContent(html); await q.screenshot({ path: out, fullPage: true }); await b.close(); console.log(out);
})();
