const { chromium } = require('playwright'); const fs = require('fs');
module.exports = async function open(opts = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const ctx = await browser.newContext(Object.assign({ viewport: { width: opts.w || 1280, height: opts.h || 720 }, deviceScaleFactor: 1 }, opts.ctx || {}));
  const page = await ctx.newPage(); const errs = [];
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await page.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.goto('file://' + require('path').join(__dirname, '..', 'public', 'games', 'burnhollow.html'));
  await page.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.S, null, { timeout: 30000 });
  await page.evaluate(() => { GAME.test.menu = false; });
  return { browser, page, errs };
};
