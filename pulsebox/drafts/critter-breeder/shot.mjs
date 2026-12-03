import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const D = '/tmp/claude-0/-home-user-pulseform/8173f552-f6c7-5d53-8331-8af8f86a2326/scratchpad/cb';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
for (const s of process.argv.slice(2)) { await p.goto(`file://${D}/draft.html?s=${s}`); await p.waitForFunction(() => window.DONE, null, { timeout: 15000 }).catch(e => errs.push('timeout ' + s));
  const url = await p.evaluate(() => document.getElementById('cv').toDataURL()); require('fs').writeFileSync(`${D}/${s}.png`, Buffer.from(url.split(',')[1], 'base64')); }
console.log(errs.join('\n') || 'ok'); await b.close();
