// Run: serve a patched copy of the home page and avatar-studio.html at http://127.0.0.1:8765 (see README), then node site/hubflow.cjs
// Main-page avatar flow on a local copy of the Pulsebox home page (sign-in faked in the page; nothing online is touched)
const { chromium, devices } = require('playwright');
const S = process.env.OUT || '/tmp/';
(async () => {
  const b = await chromium.launch();
  for (const [name, opt] of [['desk', { viewport: { width: 1366, height: 860 } }], ['phone', devices['iPhone 13']]]) {
    const ctx = await b.newContext(opt);
    // keep the local test offline: only this machine's test server answers
    await ctx.route(/^(?!http:\/\/127\.0\.0\.1:8765).*/, r => r.abort());
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://127.0.0.1:8765/index.html'); await p.waitForTimeout(1500);
    // pretend a player is signed in and their saves have arrived
    await p.evaluate(() => {
      window.pbxUser = () => ({ uid: 'test-player', email: '' });
      const g = document.getElementById('gate'); if (g) g.hidden = true; document.body.classList.remove('gated');
      const btn = document.getElementById('acctBtn'); btn.className = 'acct-btn in'; btn.innerHTML = '<span class="av">T</span><span class="nm">tester</span>';
      dispatchEvent(new CustomEvent('pbx-sync-done'));
    });
    await p.waitForTimeout(500);
    const r = { cardShown: await p.evaluate(() => !document.getElementById('avCard').hidden) };
    await p.screenshot({ path: S + `hub-${name}-1.png` });
    await p.click('#avCard [data-av=start]'); await p.waitForTimeout(2500);
    const f = p.frame({ url: /avatar-studio/ });
    r.frameOpen = !!f;
    await p.screenshot({ path: S + `hub-${name}-2.png` });
    await f.click('[data-act=gender][data-v=boy]'); await f.waitForTimeout(500);
    for (let i = 1; i < 7; i++) { await f.click('#wNext'); await f.waitForTimeout(700); }
    await f.click('#wNext'); await p.waitForTimeout(2500);
    r.closedAfterFinish = await p.evaluate(() => document.getElementById('avOv').hidden);
    r.cardGone = await p.evaluate(() => document.getElementById('avCard').hidden);
    r.stored = await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('avatar') || 'null'); return a && a.cfg && a.cfg.hair.id; });
    r.bytes = await p.evaluate(() => (localStorage.getItem('avatar') || '').length);
    r.btnPic = await p.evaluate(() => !!document.querySelector('#acctBtn img.av-img'));
    await p.screenshot({ path: S + `hub-${name}-3.png` });
    // the profile: Edit avatar opens the full studio
    await p.evaluate(() => { document.getElementById('acctModal').hidden = false; document.getElementById('amBox').innerHTML = window.pbxAvBlock(); });
    await p.screenshot({ path: S + `hub-${name}-4.png` });
    await p.click('[data-av=edit]'); await p.waitForTimeout(2500);
    const f2 = p.frame({ url: /avatar-studio/ });
    r.editOpen = !!f2 && await f2.evaluate(() => ST.wiz == null && !!document.getElementById('saveBtn'));
    await p.screenshot({ path: S + `hub-${name}-5.png` });
    await f2.click('[data-site=close]'); await p.waitForTimeout(500);
    r.closed = await p.evaluate(() => document.getElementById('avOv').hidden);
    // reload: card stays gone for this player
    await p.reload(); await p.waitForTimeout(1200);
    await p.evaluate(() => { window.pbxUser = () => ({ uid: 'test-player' }); const g = document.getElementById('gate'); if (g) g.hidden = true; dispatchEvent(new CustomEvent('pbx-sync-done')); });
    await p.waitForTimeout(300);
    r.cardGoneAfterReload = await p.evaluate(() => document.getElementById('avCard').hidden);
    console.log(name, JSON.stringify(r), errs.filter(e => /avatar|av-|pbxAv/i.test(e)).join(' | '));
    await ctx.close();
  }
  await b.close();
})();
