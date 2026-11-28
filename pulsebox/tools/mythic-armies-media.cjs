// Makes the DRAGON PACKS store media from the built page (run tools/build-mythic-armies.mjs first):
//   public/media/mythic-armies-cover.jpg (600x600), -shot1.jpg and -shot2.jpg (960x540), -trailer.mp4 (854x480, 30 fps, ~20 s, H.264).
// The page is stepped frame by frame (MA.manual / MA.tick) and CSS animations run on the same virtual clock,
// so the trailer plays at true speed even though headless Chromium renders slowly. Needs ffmpeg on PATH.
// Run: node tools/mythic-armies-media.cjs        (MA_ONLY=cover|shot1|shot2|trailer to make one piece)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
const PAGE = 'file://' + path.join(ROOT, 'public/games/mythic-armies.html');
const OUT = path.join(ROOT, 'public/media');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ma-media-'));
const ONLY = process.env.MA_ONLY;
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);

async function open(browser, vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.error('pageerror', e.message));
  await p.goto(PAGE);
  await p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => MA.wipe());
  await p.reload();
  await p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => {
    MA.S.guide = 99; MA.S.settings.sfx = false; MA.S.settings.music = false;
    document.getElementById('guide').hidden = true;
    MA.manual(true);
    window.__vt = 0;
    window.__step = (dt, n) => {
      for (let i = 0; i < (n || 1); i++) {
        window.__vt += dt * 1000; MA.tick(dt);
        for (const a of document.getAnimations()) { if (a.__t0 == null) a.__t0 = window.__vt - dt * 1000; a.pause(); a.currentTime = window.__vt - a.__t0; }
      }
      document.getElementById('toasts').innerHTML = '';
      document.getElementById('guide').hidden = true;
    };
  });
  return p;
}
const step = (p, n) => p.evaluate(n => window.__step(1 / 30, n), n || 1);
async function until(p, cond, max) { for (let i = 0; i < (max || 900); i++) { if (await p.evaluate(cond)) return true; await step(p, 1); } return false; }
async function artReady(p, sel) {
  await p.waitForFunction(sel => { const im = [...document.querySelectorAll(sel)]; return im.length && im.every(i => i.complete && i.naturalWidth > 0); }, sel, { timeout: 60000, polling: 200 });
}
async function artVisible(p) {
  await p.waitForFunction(() => [...document.querySelectorAll('.screen.on .mc-art img, #inspect .mc-art img')].filter(i => { const b = i.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < innerHeight && b.right > 0 && b.left < innerWidth; }).every(i => i.complete && i.naturalWidth > 0), null, { timeout: 60000, polling: 250 });
}
async function stock(p) {
  await p.evaluate(() => {
    MA.S.items = []; MA.S.coins = 24800; MA.S.level = 12;
    MA.openHeadless(26, 'fang');
    for (const id of ['apx01', 'emb18', 'sto18', 'tid18', 'pri18', 'emb16', 'dus16', 'hoa17', 'vin16']) MA.grant(id);
    MA.grant('emb14', { grade: 10 });
    document.getElementById('toasts').innerHTML = '';
  });
}
async function reveal(p, ids, theme, vp, frames) {
  await p.evaluate(([ids, theme]) => MA.testReveal(ids, theme), [ids, theme]);
  await until(p, () => MA.state().open === 'idle');
  await step(p, 8);
  await p.evaluate(() => { const O = MA.SC.all.open; O.hold = true; O.state = 'tearing'; });
  for (let c = 0; c < ids.length; c++) {
    await until(p, () => MA.state().open === 'reveal');
    await step(p, 6);
    await p.mouse.click(vp.width / 2, vp.height / 2);
    await until(p, () => MA.state().open === 'shown');
    await step(p, frames || 40);
    if (c < ids.length - 1) await p.mouse.click(vp.width / 2, vp.height / 2);
  }
}

(async () => {
  const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
  const browser = await chromium.launch({ proxy, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  if (!ONLY || ONLY === 'shot1') {
    const vp = { width: 1280, height: 720 }, p = await open(browser, vp);
    await reveal(p, ['apx01'], 'mixed', vp, 96);
    await p.evaluate(() => { document.querySelectorAll('.open-hint').forEach(e => e.style.display = 'none'); });
    await p.screenshot({ path: path.join(TMP, 'shot1.png'), timeout: 120000 });
    ff('-i', path.join(TMP, 'shot1.png'), '-vf', 'scale=960:540:flags=lanczos', '-q:v', '3', path.join(OUT, 'mythic-armies-shot1.jpg'));
    await p.context().close();
    console.log('shot1 done');
  }
  if (!ONLY || ONLY === 'cover') {
    const vp = { width: 900, height: 900 }, p = await open(browser, vp);
    await stock(p);
    await p.evaluate(() => { MA.go('coll'); const u = MA.S.cards.find(c => c.id === 'apx01').uid; MA.openInspect(u); });
    await artReady(p, '#inspect .mc-art img');
    await p.evaluate(() => {
      for (const s of ['.ins-info', '#inspect .x-close', '#top', '#s-coll']) document.querySelector(s).style.display = 'none';
      const ins = document.getElementById('inspect');
      ins.style.background = 'radial-gradient(70% 60% at 50% 40%,#5a1a2a,#1a0a1a 70%,#07030a)';
      const box = document.querySelector('.ins'); box.style.justifyContent = 'center'; box.style.transform = 'translateY(-78px) scale(1.24)';
      const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;padding:60px 0 34px;text-align:center;z-index:60;pointer-events:none;background:linear-gradient(rgba(8,6,20,0),rgba(8,6,20,.85) 45%)'; const lg = document.createElement('div'); lg.className = 'hub-logo'; lg.style.cssText = 'font-size:92px;line-height:.95;display:inline-block'; const src = document.querySelector('#s-hub .hub-logo'); lg.innerHTML = src ? src.innerHTML.replace('<small>', '<small style="font-size:24px">') : 'DRAGON PACKS'; d.appendChild(lg); document.body.appendChild(d);
    });
    await step(p, 44);
    await p.screenshot({ path: path.join(TMP, 'cover.png'), timeout: 120000 });
    ff('-i', path.join(TMP, 'cover.png'), '-vf', 'scale=600:600:flags=lanczos', '-q:v', '3', path.join(OUT, 'mythic-armies-cover.jpg'));
    await p.context().close();
    console.log('cover done');
  }
  if (!ONLY || ONLY === 'shot2') {
    const vp = { width: 1280, height: 720 }, p = await open(browser, vp);
    await stock(p);
    await p.evaluate(() => { MA.go('coll'); const s = document.querySelector('#s-coll select[aria-label=asort]') || document.querySelector('#s-coll select[aria-label=sort]'); if (s) { s.value = 'value'; s.dispatchEvent(new Event('change')); } });
    for (let i = 0; i < 20; i++) { await step(p, 3); await p.waitForTimeout(60); }
    await artVisible(p); await step(p, 10);
    await p.screenshot({ path: path.join(TMP, 'shot2.png'), timeout: 120000 });
    ff('-i', path.join(TMP, 'shot2.png'), '-vf', 'scale=960:540:flags=lanczos', '-q:v', '3', path.join(OUT, 'mythic-armies-shot2.jpg'));
    await p.context().close();
    console.log('shot2 done');
  }
  if (!ONLY || ONLY === 'trailer') {
    const vp = { width: 854, height: 480 }, p = await open(browser, vp);
    let f = 0;
    const fdir = path.join(TMP, 'frames'); fs.mkdirSync(fdir);
    const cap = async n => { for (let i = 0; i < (n || 1); i++) { await step(p, 1); await p.screenshot({ path: path.join(fdir, String(f++).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90, timeout: 120000 }); } };
    const capUntil = async (cond, max) => { for (let i = 0; i < (max || 300); i++) { if (await p.evaluate(cond)) return; await cap(1); } };
    await stock(p);
    await p.evaluate(() => { MA.S.coins = 24800; MA.go('hub'); });
    for (let i = 0; i < 40; i++) { await step(p, 2); await p.waitForTimeout(60); }
    await cap(30);
    await p.evaluate(() => MA.testReveal(['emb16', 'emb18', 'apx01'], 'ember'));
    await capUntil(() => MA.state().open === 'idle', 60);
    await cap(4);
    await p.evaluate(() => { const O = MA.SC.all.open; O.hold = true; O.state = 'tearing'; });
    const holds = [18, 24, 78];
    for (let c = 0; c < holds.length; c++) {
      await capUntil(() => MA.state().open === 'reveal', 150);
      await cap(c ? 5 : 3);
      await p.mouse.click(vp.width / 2, vp.height / 2);
      await capUntil(() => MA.state().open === 'shown', 160);
      await cap(holds[c]);
      if (c < holds.length - 1) await p.mouse.click(vp.width / 2, vp.height / 2);
    }
    await p.evaluate(() => { MA.S.level = 12; MA.go('store'); });
    await p.waitForFunction(() => { const h = [...document.querySelectorAll('.tcell .pimgw')]; return h.length && h.every(x => x.querySelector('canvas')); }, null, { timeout: 120000, polling: 300 });
    await cap(20);
    await p.evaluate(() => { const g = document.querySelector('.tiers'); g.scrollTop = g.scrollHeight; });
    await cap(18);
    await p.evaluate(() => { MA.go('coll'); const s = document.querySelector('#s-coll select[aria-label=asort]') || document.querySelector('#s-coll select[aria-label=sort]'); if (s) { s.value = 'value'; s.dispatchEvent(new Event('change')); } });
    for (let i = 0; i < 20; i++) { await step(p, 2); await p.waitForTimeout(50); }
    await artVisible(p);
    await cap(30);
    await p.evaluate(() => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:80;display:grid;place-items:center;background:radial-gradient(90% 90% at 50% 45%,#2a1d58,#0d0a1c 75%);text-align:center'; d.innerHTML = '<div><div class="hub-logo" style="font-size:78px">' + ((document.querySelector('#s-hub .hub-logo') || {}).innerHTML || 'DRAGON PACKS').replace(/<small>.*<\/small>/, '') + '</div><div style="margin-top:14px;font:800 20px Nunito,sans-serif;color:#f2c46d;letter-spacing:.12em">OPEN · COLLECT · SELL</div><div style="margin-top:8px;color:#b8b0c9;font:600 14px Nunito,sans-serif">Free on PulseBox</div></div>'; document.body.appendChild(d); });
    await cap(30);
    console.log('frames', f);
    ff('-framerate', '30', '-i', path.join(fdir, '%04d.jpg'), '-vf', 'fade=t=in:st=0:d=0.4,fade=t=out:st=' + (f / 30 - 0.5).toFixed(2) + ':d=0.5,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-profile:v', 'high', '-movflags', '+faststart', '-an', path.join(OUT, 'mythic-armies-trailer.mp4'));
    await p.context().close();
  }
  await browser.close();
  for (const n of ['cover.jpg', 'shot1.jpg', 'shot2.jpg', 'trailer.mp4']) console.log(n, Math.round(fs.statSync(path.join(OUT, 'mythic-armies-' + n)).size / 1024) + ' KB');
  fs.rmSync(TMP, { recursive: true, force: true });
})();
