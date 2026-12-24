// Screenshot helper for asset galleries: AV_PAGE=/path/to/avatar-studio.html node pulsebox/avatar-studio/shot.cjs "?gallery=hair&view=head" out.png [width] [height]
// node shot.js "<query>" out.png [width] [height]
const { chromium } = require('playwright');
(async () => {
  const [q, out, w, h] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +(w || 1280), height: +(h || 900) } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + (process.env.AV_PAGE || '/home/user/pulseform/pulsebox/private-builds/avatar-studio.html') + (q || ''));
  await p.waitForFunction(() => window.GALLERY_READY || window.AV_READY, null, { timeout: 30000 }).catch(e => errs.push('timeout'));
  await p.waitForTimeout(400);
  await p.screenshot({ path: out, fullPage: !h });
  if (errs.length) console.log('ERRORS', errs.join('\n').slice(0, 1500));
  await b.close();
})();
