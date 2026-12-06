// Duelpoint's pause menu, in a real browser: Escape opens it (and again closes it), the match waits under it offline,
// P and O do nothing, Settings opens over it and Escape steps back, Leave match goes to the lobby, Close game to the title.
//   node tools/duelpoint-pause-check.mjs <shots dir>
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const O = process.argv[2] || '.', URL0 = 'file://' + path.resolve('public/games/duelpoint.html');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = []; let failed = 0; const ok = (c, n, x = '') => { if (!c) failed++; console.log((c ? '  ok   ' : '  FAIL ') + n + (x !== '' ? '  (' + x + ')' : '')); };
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; });
await p.goto(URL0, { timeout: 120000 }); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 90000 }); await p.waitForTimeout(400);
await p.click('#bPlay'); await p.waitForTimeout(600);
const start = () => p.evaluate(() => { const t = GAME.test; t.CFG.quality = 'low'; t.play({ mode: 'bot', diff: 0, size: 1 }); t.skipLoad(); t.UI.armory = false; t.UI.pendingArmory = false; });
const st = () => p.evaluate(() => { const t = GAME.test; return { pause: !!t.UI.pause, opts: t.UI.opts, screen: t.screen, time: t.M ? +t.M.time.toFixed(2) : null, kit: GAME && document.getElementById('sTitle').hidden === false }; });
await start(); await p.waitForTimeout(500);
await p.keyboard.press('Escape'); await p.waitForTimeout(300); let s = await st();
ok(s.pause && s.screen === 'play', 'Escape opens the pause menu', JSON.stringify(s));
await p.screenshot({ path: O + '/pause.png' });
const t0 = s.time; await p.waitForTimeout(700); s = await st(); ok(s.time === t0, 'the match waits under it offline', t0 + ' -> ' + s.time);
await p.keyboard.press('Escape'); await p.waitForTimeout(400); s = await st(); ok(!s.pause, 'Escape again resumes');
await p.waitForTimeout(400); const t1 = (await st()).time; ok(t1 > t0, 'and the match runs on', t1);
await p.keyboard.press('KeyP'); await p.keyboard.press('KeyO'); await p.waitForTimeout(300); s = await st(); ok(!s.pause && !s.opts, 'P and O do nothing', JSON.stringify(s));
await p.keyboard.press('Escape'); await p.waitForTimeout(400);
const click = lbl => p.evaluate(l => GAME.test.clickLabel ? GAME.test.clickLabel(l) : null, lbl);
const press = async lbl => { const z = await p.evaluate(l => { const Z = GAME.test.zonesFor ? GAME.test.zonesFor(l) : null; return Z; }, lbl); return z; };
// buttons: find them by label via the kit's zones list
const tap = async label => { const r = await p.evaluate(l => GAME.test.tapLabel(l), label); await p.waitForTimeout(350); return r; };
ok(await tap('SETTINGS'), 'the Settings button'); s = await st(); ok(s.opts === 'main' && s.pause, 'opens the settings over the pause menu', JSON.stringify(s));
await p.screenshot({ path: O + '/pause-settings.png' });
await p.keyboard.press('Escape'); await p.waitForTimeout(400); s = await st(); ok(!s.opts && s.pause, 'Escape steps back to the pause menu', JSON.stringify(s));
ok(await tap('RESUME'), 'Resume'); s = await st(); ok(!s.pause && s.screen === 'play', 'resumes the match');
await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(await tap('LEAVE MATCH'), 'Leave match'); s = await st(); ok(s.screen === 'menu' && !s.pause, 'goes back to the lobby', JSON.stringify(s));
await start(); await p.waitForTimeout(400); await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(await tap('CLOSE GAME'), 'Close game'); await p.waitForTimeout(500);
s = await p.evaluate(() => ({ title: !document.getElementById('sTitle').hidden, m: !!GAME.test.M }));
ok(s.title && !s.m, 'goes back to the Duelpoint title', JSON.stringify(s));
ok(errs.length === 0, 'no page errors', errs.slice(0, 3).join(' | '));
await b.close(); console.log(failed ? failed + ' failed' : 'all checks passed'); process.exit(failed ? 1 : 0);
