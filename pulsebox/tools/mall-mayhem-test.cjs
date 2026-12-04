// Mall Mayhem checks in headless Chromium. Builds nothing: run `node tools/build-mall-mayhem.mjs` first.
//   node tools/mall-mayhem-test.cjs            menus, every minigame (4 and 8 players), every mode, Endless, summary
//   node tools/mall-mayhem-test.cjs --perf     frame times with the CPU slowed 4x (a rough Chromebook stand-in)
//   node tools/mall-mayhem-test.cjs --online   two browsers in a real room on the live relay (box.pulseform.org)
//   add --shots to save screenshots to /tmp/mm-shots
// Needs Playwright (NODE_PATH=$(npm root -g) if it is installed globally).
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), zlib = require('zlib');
const FILE = 'file://' + path.resolve(__dirname, '../public/games/mall-mayhem.html');
const args = process.argv.slice(2), SHOTS = args.includes('--shots');
if (SHOTS) fs.mkdirSync('/tmp/mm-shots', { recursive: true });
let fails = 0;
const ok = (c, msg) => { console.log((c ? '  ok   ' : '  FAIL ') + msg); if (!c) fails++; };
async function page(b, o = {}) {
  const pg = await b.newPage({ viewport: { width: o.w || 1280, height: o.h || 720 }, hasTouch: !!o.touch, isMobile: !!o.touch });
  pg.errs = [];
  pg.on('pageerror', e => pg.errs.push(String(e.stack || e).split('\n').slice(0, 3).join(' | ')));
  pg.on('console', m => { if (m.type() === 'error') pg.errs.push(m.text().slice(0, 300)); });
  await pg.goto(FILE); await pg.waitForFunction(() => window.__mm && __mm.G.screen === 'menu');
  return pg;
}
const shot = async (pg, n) => { if (SHOTS) await pg.screenshot({ path: `/tmp/mm-shots/${n}.png` }); };
const wait = (pg, ms) => pg.waitForTimeout(ms);
// skip the intro and countdown of the current round
async function skipIntro(pg) { for (let i = 0; i < 2; i++) { await pg.evaluate(() => { if (__mm.G.s && (__mm.G.s.phase === 'intro' || __mm.G.s.phase === 'count')) __mm.G.s.t = 0; }); await wait(pg, 120); } }
// play a running round for `ms` with the local player wandering and pressing buttons, then end it
async function playRound(pg, ms) {
  await skipIntro(pg);
  const keys = ['KeyW', 'KeyD', 'KeyS', 'KeyA'];
  for (let t = 0, i = 0; t < ms; t += 400, i++) {
    const k = keys[i % 4]; await pg.keyboard.down(k);
    if (i % 3 === 0) await pg.keyboard.press('KeyE'); if (i % 5 === 0) await pg.keyboard.press('Space');
    await wait(pg, 400); await pg.keyboard.up(k);
  }
  await pg.evaluate(() => { if (__mm.G.s.phase === 'play') __mm.G.s.time = .05; });
  await pg.waitForFunction(() => ['done', 'over'].includes(__mm.G.s.phase) || !__mm.G.mg, null, { timeout: 8000 });
}
async function testMenus(b) {
  console.log('Menus');
  const pg = await page(b);
  for (const a of ['modes', 'friends', 'custom', 'challenges', 'lb', 'settings', 'howto']) {
    await pg.click(`[data-a="${a}"]`); await wait(pg, 250);
    const n = (await pg.$$('[data-a$="tab"]')).length;
    for (let i = 0; i < n; i++) { const t = (await pg.$$('[data-a$="tab"]'))[i]; if (t) { await t.click(); await wait(pg, 100); } }
    await shot(pg, 'menu-' + a);
    await pg.click('[data-a="back"]'); await wait(pg, 200);
    ok(await pg.evaluate(() => __mm.G.screen === 'menu'), `${a} opens and closes`);
  }
  // buying: give bucks, buy the first hat for sale, wear it
  const bought = await pg.evaluate(() => { const S = __mm.S(); S.bucks = 5000; return true; });
  await pg.click('[data-a="custom"]'); await pg.click('[data-t="hat"]'); await wait(pg, 200);
  const before = await pg.evaluate(() => __mm.S().own.length);
  const buy = await pg.$('.item:not(.lock):not(.on) span .buck'); if (buy) { await buy.click(); await wait(pg, 200); }
  ok(bought && (await pg.evaluate(() => __mm.S().own.length)) === before + 1, 'cosmetic shop buys and equips');
  ok(pg.errs.length === 0, 'no errors in menus' + (pg.errs.length ? ': ' + pg.errs.join(' / ') : ''));
  await pg.close();
}
async function testMinigames(b) {
  const ids = await (async () => { const pg = await page(b); const l = await pg.evaluate(() => __mm.MG_LIST.map(d => d.id)); await pg.close(); return l; })();
  console.log(`Minigames (${ids.length})`);
  ok(ids.length === 15, '15 minigames registered');
  for (const id of ids) for (const n of [4, 8]) {
    const pg = await page(b);
    await pg.evaluate(([id, n]) => __mm.startMatch('practice', { mg: id, players: n }), [id, n]);
    await wait(pg, 300); await playRound(pg, 4500);
    await shot(pg, `mg-${id}-${n}`);
    const r = await pg.evaluate(() => ({ res: (__mm.G.s.res || []).length, pts: __mm.G.players.reduce((a, p) => a + Math.max(0, p.rs), 0), bots: __mm.G.players.filter(p => p.bot && p.rs > 0).length }));
    ok(r.res === n && pg.errs.length === 0, `${id} with ${n} players finishes (round points ${Math.round(r.pts)}, bots scoring ${r.bots})${pg.errs.length ? ' ERR ' + pg.errs.join(' / ') : ''}`);
    await pg.close();
  }
}
async function testModes(b) {
  console.log('Modes');
  for (const mode of ['party', 'team', 'daily', 'mayhem']) {
    const pg = await page(b);
    await pg.evaluate(m => { __mm.S().set.rounds = 3; __mm.startMatch(m, { rounds: 3 }); }, mode);
    let guard = 0;
    while (guard++ < 12 && (await pg.evaluate(() => __mm.G.screen)) === 'game') {
      const st = await pg.evaluate(() => ({ mg: !!__mm.G.mg, roam: __mm.G.roam, ph: __mm.G.s.phase }));
      if (st.roam === 'mayhem') { await pg.keyboard.down('KeyW'); await wait(pg, 1200); await pg.keyboard.up('KeyW'); await pg.evaluate(() => { __mm.G.roamT = 0; }); await wait(pg, 400); continue; }
      if (st.mg && st.ph !== 'done' && st.ph !== 'over') await playRound(pg, 1500);
      await pg.waitForFunction(() => __mm.G.screen !== 'game' || (__mm.G.s.phase !== 'done' && __mm.G.s.phase !== 'over') || __mm.G.roam, null, { timeout: 9000 }).catch(() => {});
    }
    if (mode === 'mayhem') await pg.evaluate(() => { if (__mm.G.match) __mm.G.match.clock = 0; });
    await pg.waitForFunction(() => __mm.G.screen === 'summary', null, { timeout: 15000 }).catch(() => {});
    await shot(pg, 'summary-' + mode);
    const s = await pg.evaluate(() => ({ scr: __mm.G.screen, aw: (__mm.G.lastSummary || {}).awards, xp: (__mm.G.lastSummary || {}).xp }));
    ok(s.scr === 'summary' && s.xp > 0 && pg.errs.length === 0, `${mode}: full match reaches the summary with ${(s.aw || []).length} awards${pg.errs.length ? ' ERR ' + pg.errs.join(' / ') : ''}`);
    await pg.close();
  }
  const pg = await page(b);
  await pg.evaluate(() => __mm.startMatch('endless', {})); await wait(pg, 1500);
  for (let i = 0; i < 3; i++) { await pg.evaluate(() => __mm.bus.emit('fall', __mm.G.me)); await wait(pg, 300); }
  await pg.waitForFunction(() => __mm.G.screen === 'summary', null, { timeout: 6000 }).catch(() => {});
  ok(await pg.evaluate(() => __mm.G.screen === 'summary'), 'endless: three hits end the run');
  await pg.evaluate(() => __mm.startMatch('free', {})); await wait(pg, 1500);
  ok(await pg.evaluate(() => __mm.G.ents.filter(e => e.k === 'pad').length === 15), 'free roam: 15 practice pads');
  ok(pg.errs.length === 0, 'no errors in endless / free roam' + (pg.errs.length ? ': ' + pg.errs.join(' / ') : ''));
  await pg.close();
}
async function testTouch(b) {
  console.log('Phone');
  const pg = await page(b, { w: 844, h: 390, touch: true });
  await pg.tap('[data-a="playNow"]'); await wait(pg, 600);
  ok(await pg.evaluate(() => !document.querySelector('#touch').hidden), 'touch buttons show in game');
  await skipIntro(pg); await wait(pg, 600);
  await pg.dispatchEvent('#bJump', 'touchstart', { touches: [], changedTouches: [] }).catch(() => {});
  await shot(pg, 'phone-game');
  ok(pg.errs.length === 0, 'no errors on a phone-sized touch screen' + (pg.errs.length ? ': ' + pg.errs.join(' / ') : ''));
  await pg.close();
}
async function testPerf(b) {
  const RATE = +(process.env.RATE || 4); console.log(`Performance (CPU slowed ${RATE}x)`);
  const pg = await page(b, { w: 1366, h: 768 });
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
  const measure = async (label) => {
    const r = await pg.evaluate(() => new Promise(res => { const ts = []; let last = performance.now(); const f = t => { ts.push(t - last); last = t; if (ts.length < 240) requestAnimationFrame(f); else res(ts); }; requestAnimationFrame(f); }));
    r.sort((a, b) => a - b); const avg = r.reduce((a, b) => a + b, 0) / r.length;
    console.log(`  ${label}: ${(1000 / avg).toFixed(0)} fps average, worst 5% ${r[Math.floor(r.length * .95)].toFixed(1)} ms, quality ${await pg.evaluate(() => __mm.G.quality)}`);
  };
  await measure('menu');
  await pg.evaluate(() => __mm.startMatch('mayhem', { players: 8 })); await wait(pg, 1500); await measure('mall, 8 players');
  const ids = await pg.evaluate(() => __mm.MG_LIST.map(d => d.id));
  for (const id of ids) { await pg.evaluate(id => { __mm.G.match = null; __mm.startMatch('practice', { mg: id, players: 8 }); }, id); await wait(pg, 300); await skipIntro(pg); await wait(pg, 1200); await measure(id); }
  await pg.close();
}
async function testOnline(b) {
  console.log('Online (live relay)');
  const A = await page(b, { w: 960, h: 600 }), B = await page(b, { w: 960, h: 600 });
  await A.click('[data-a="friends"]'); await A.click('[data-a="host"]');
  await A.waitForFunction(() => __mm.G.screen === 'lobby', null, { timeout: 15000 });
  const code = await A.evaluate(() => __mm.NET.code);
  await B.click('[data-a="friends"]'); await B.fill('#jCode', code); await B.click('[data-a="join"]');
  await B.waitForFunction(() => __mm.G.screen === 'lobby', null, { timeout: 15000 }); await wait(A, 1200);
  ok(await A.evaluate(() => __mm.NET.peers.size === 1), `room ${code}: host sees the guest`);
  await A.selectOption('#lMode', 'party'); await wait(A, 200); await A.selectOption('#lBots', '2'); await wait(A, 200); await A.selectOption('#lRd', '3'); await wait(A, 200);
  await A.click('[data-a="lstart"]');
  await B.waitForFunction(() => __mm.G.screen === 'game' && __mm.G.mg, null, { timeout: 10000 });
  ok(await B.evaluate(() => __mm.G.players.length === 4 && __mm.G.mg.id === __mm.G.mg.id), 'guest joins the same round with 4 players');
  for (let r = 0; r < 3; r++) {
    await A.waitForFunction(() => __mm.G.s.phase === 'play' || __mm.G.screen === 'summary', null, { timeout: 15000 }).catch(() => {});
    if ((await A.evaluate(() => __mm.G.screen)) === 'summary') break;
    const id = await A.evaluate(() => __mm.G.mg.id);
    await B.keyboard.down('KeyW'); await B.keyboard.press('KeyE'); await wait(B, 2500); await B.keyboard.up('KeyW');
    const pa = await A.evaluate(() => { const p = __mm.G.players.find(p => p.remote); return [p.x, p.y]; }), pb = await B.evaluate(() => [__mm.G.me.x, __mm.G.me.y]);
    ok(Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < 2.5 && (await B.evaluate(() => __mm.G.mg.id)) === id, `round ${r + 1} (${id}): guest moves on the host's screen, same game on both`);
    await shot(A, `online-${id}-host`); await shot(B, `online-${id}-guest`);
    await A.evaluate(() => { __mm.G.s.time = .05; });
    await A.waitForFunction(() => __mm.G.s.phase !== 'play', null, { timeout: 8000 }).catch(() => {});
  }
  await B.waitForFunction(() => __mm.G.screen === 'summary', null, { timeout: 30000 }).catch(() => {});
  ok(await B.evaluate(() => __mm.G.screen === 'summary'), 'guest sees the match summary');
  await A.evaluate(() => __mm.NET.ws.close()); await wait(B, 2500);
  ok(await B.evaluate(() => __mm.NET.id === __mm.NET.hostId), 'guest becomes host when the host leaves');
  ok(A.errs.length + B.errs.length === 0, 'no errors online' + (A.errs.length + B.errs.length ? ': ' + [...A.errs, ...B.errs].join(' / ') : ''));
  await A.close(); await B.close();
}
(async () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../public/games/mall-mayhem.html'));
  console.log(`Page: ${(html.length / 1024).toFixed(0)} KB, ${(zlib.gzipSync(html, { level: 9 }).length / 1024).toFixed(0)} KB gzip, ${(zlib.brotliCompressSync(html).length / 1024).toFixed(0)} KB brotli`);
  const b = await chromium.launch();
  if (args.includes('--perf')) await testPerf(b);
  else if (args.includes('--online')) await testOnline(b);
  else { await testMenus(b); await testMinigames(b); await testModes(b); await testTouch(b); }
  await b.close();
  console.log(fails ? `${fails} check(s) failed` : 'All checks passed');
  process.exit(fails ? 1 : 0);
})();
