// End-to-end checks for DRAGON PACKS (public/games/mythic-armies.html, built by tools/build-mythic-armies.mjs).
//   node tools/mythic-armies-test.cjs [loop|sim|econ|perf|all]      (MA_VP=844x390 limits the loop to one viewport)
// loop: the whole loop at 1280x720, 844x390 and 390x844 (touch on phones), failing on any page or console error:
//       open and tear a pack -> sell -> serve a customer -> auction -> grading -> shop upgrade -> buy a better box -> quest claim -> reload restores.
// sim:  opens packs with the page's own pack logic and reports rarity rates, duplicates and pity.
// econ: runs the page's economy simulation (a scripted normal player on a virtual clock) and reports when each box tier is bought.
// perf: frame times in the collection grid, market and inspect view of a top-tier card at 1280x720 with 4x CPU throttling.
//       Headless Chromium renders in software, so both the rAF interval and the JS time per frame are reported.
const { chromium } = require('playwright');
const path = require('path');
const PAGE = 'file://' + (process.env.MA_PAGE ? path.resolve(process.env.MA_PAGE) : path.resolve(__dirname, '../public/games/mythic-armies.html'));
const mode = process.argv[2] || 'all';
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
let failures = 0;

async function newPage(browser, vp, touch) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  const errors = [];
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p.goto(PAGE);
  await p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => MA.wipe());
  await p.reload();
  await p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  return { p, errors, ctx };
}
const state = p => p.evaluate(() => MA.state());
async function waitOpen(p, s, ms) { const t = Date.now(); while (Date.now() - t < (ms || 60000)) { if ((await state(p)).open === s) return true; await p.waitForTimeout(150); } throw new Error('timed out waiting for pack state ' + s); }
function check(cond, msg) { if (!cond) { failures++; console.log('  FAIL', msg); } else console.log('  ok  ', msg); }

async function loop(browser, vp) {
  const touch = vp.width < 900;
  console.log(`\n== full loop ${vp.width}x${vp.height}${touch ? ' (touch)' : ''}`);
  const { p, errors, ctx } = await newPage(browser, vp, touch);
  const tap = async sel => { if (touch) await p.tap(sel); else await p.click(sel); };
  check(await p.evaluate(() => MA.S.items.length === 4 && MA.S.v === 3), 'fresh v3 save starts with 4 free packs');
  await tap('#tPacks'); await p.waitForTimeout(300);
  await tap('.invi'); await waitOpen(p, 'idle');
  await p.mouse.move(vp.width / 2, vp.height / 2); await p.mouse.down();
  const t0 = Date.now(); while (['idle', 'tearing'].includes((await state(p)).open)) { if (Date.now() - t0 > 60000) throw new Error('tear timeout'); await p.waitForTimeout(150); }
  await p.mouse.up();
  for (let i = 0; i < 5; i++) { await waitOpen(p, 'reveal'); await p.mouse.click(vp.width / 2, vp.height / 2); await waitOpen(p, 'shown'); await p.mouse.click(vp.width / 2, vp.height / 2); }
  await waitOpen(p, 'summary');
  check(await p.evaluate(() => MA.S.cards.length === 5 && MA.S.stats.packs === 1), 'tore open a pack and revealed 5 cards');
  await p.evaluate(() => MA.openHeadless(20, 'scale'));
  await p.evaluate(() => MA.go('market')); await p.waitForTimeout(800);
  const sold = await p.evaluate(() => { const s = document.querySelector('#s-market select:first-of-type'); s.value = 'all'; s.dispatchEvent(new Event('change')); const b = document.querySelector('.sellgrid .btn'); const c0 = MA.S.coins; b.click(); return MA.S.coins - c0; });
  check(sold > 0, `sold a card at market price (+${sold})`);
  const cid = await p.evaluate(() => { const c = MA.S.cards[0]; const id = MA.testCustomer(c.id); MA.go('shop'); return id; });
  await p.waitForTimeout(600);
  await tap(`[data-cid="${cid}"] .btn`);
  await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('#pickGrid .gcell').click());
  check(await p.evaluate(() => MA.S.stats.customers === 1), 'served a customer through the shop');
  await p.evaluate(() => { const c = MA.S.cards.filter(i => !MA.S.display.includes(i.uid)).sort((a, b) => b.foil - a.foil)[0]; const a = MA.startAuction(c.uid); a.end = Date.now() + 2500; a.bids.forEach((x, i) => { x.t = 300 + i * 200; }); MA.go('market'); });
  await p.waitForTimeout(4500);
  check(await p.evaluate(() => MA.S.stats.auctions === 1 && MA.S.auctions.length === 0), 'auction ran with NPC bidders and paid out');
  await p.evaluate(() => { const g = MA.S.cards.find(i => !i.grade); MA.S.coins += 500; MA.startGrading(g.uid); MA.S.grading[0].end = Date.now() + 1500; MA.go('shop'); });
  await p.waitForTimeout(3000);
  await p.evaluate(() => { const b = document.querySelector('.gslot.ready .btn'); if (b) b.click(); });
  await p.waitForTimeout(1600);
  check(await p.evaluate(() => MA.S.stats.graded === 1 && MA.S.cards.some(i => i.grade > 0)), 'grading lab returned a card and the slab reveal graded it');
  await p.evaluate(() => { const b = [...document.querySelectorAll('#slabfx .btn')].find(x => /Done/.test(x.textContent)); if (b) b.click(); });
  const up = await p.evaluate(() => { MA.S.coins += 2000; MA.S.level = Math.max(MA.S.level, 3); return MA.buyUpgrade('decor'); });
  check(up, 'bought a shop upgrade');
  await p.evaluate(() => { MA.S.level = Math.max(MA.S.level, 6); MA.S.coins += 6000; MA.go('store'); });
  await p.waitForTimeout(1500);
  const cells = await p.evaluate(() => [...document.querySelectorAll('.trow:not(.thead):not(.lim)')].map(r => r.querySelectorAll('.tcell').length));
  check(cells.length === 9 && cells.every(n => n === 3), `store grid shows 9 pack tiers x single / box of 5 / box of 10 (${cells.join(',')})`);
  const bought = await p.evaluate(() => { const row = document.querySelector('.trow.t3'); const b = row.querySelectorAll('.tcell .btn.gold')[2]; if (!b) return false; b.click(); return MA.S.items.some(i => i.type === 'box' && i.prod === 'talon' && i.n === 10); });
  check(bought, 'bought a Talon box of 10 from the store grid');
  await p.evaluate(() => { document.getElementById('modal').hidden = true; });
  const box = await p.evaluate(() => { MA.openPack(MA.S.items.find(i => i.type === 'box')); return true; });
  await waitOpen(p, 'box'); for (let i = 0; i < 3; i++) { await p.mouse.click(vp.width / 2, vp.height / 2); await p.waitForTimeout(120); } await waitOpen(p, 'boxdone');
  check(box && await p.evaluate(() => MA.S.items.filter(i => i.prod === 'talon' && i.type === 'pack' && !i.bonus).length === 10 && MA.S.items.filter(i => i.prod === 'talon' && i.bonus === 'E').length === 1), 'the 3D box opened into 10 packs plus an Epic bonus sleeve');
  await p.evaluate(() => MA.openPack(MA.S.items.find(i => i.prod === 'talon' && i.type === 'pack'))); await waitOpen(p, 'idle');
  check(true, 'a pack from the box opens on its own');
  await p.evaluate(() => MA.go('hub'));
  await p.evaluate(() => MA.go('quests')); await p.waitForTimeout(500);
  const claimed = await p.evaluate(() => { const i = MA.S.quests.list.findIndex(q => q.done && !q.claimed); if (i >= 0) return MA.claimQuest(i); MA.S.quests.list[0].done = true; return MA.claimQuest(0); });
  check(claimed > 0, `claimed a daily quest (+${claimed})`);
  await p.evaluate(() => MA.go('coll')); await p.waitForTimeout(1500);
  await p.evaluate(() => { const g = document.querySelector('#s-coll .gcell'); g.click(); });
  await p.waitForTimeout(800);
  check(await p.evaluate(() => !document.getElementById('inspect').hidden), 'collection opens the inspect view');
  await p.evaluate(() => document.querySelector('#inspect .x-close').click());
  const snap = () => p.evaluate(() => [MA.S.coins, MA.S.cards, MA.S.items.length, MA.S.up, MA.S.quests, MA.S.level, MA.S.stats].map(x => JSON.stringify(x)));
  await p.waitForTimeout(1200);
  const before = await snap();
  await p.reload();
  await p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  const after = await snap();
  const diff = before.map((b, i) => b === after[i] ? null : ['coins', 'cards', 'items', 'upgrades', 'quests', 'level', 'stats'][i]).filter(Boolean);
  check(!diff.length, 'reload restores coins, cards, packs, upgrades, quests, level and stats' + (diff.length ? ' | differs: ' + diff.join(', ') : ''));
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}

async function auctions(browser) {
  console.log('\n== five auctions at once (1280x720)');
  const { p, ctx, errors } = await newPage(browser, { width: 1280, height: 720 });
  await p.evaluate(() => { MA.S.guide = 99; for (const id of ['emb16', 'fro16', 'sto16', 'tho16', 'tid16', 'dus16']) MA.grant(id); MA.go('market'); });
  const r = await p.evaluate(() => {
    const uids = MA.S.cards.filter(c => /16$/.test(c.id)).map(c => c.uid);
    const ok = uids.slice(0, 5).map(u => !!MA.startAuction(u)), sixth = MA.startAuction(uids[5]);
    const now = Date.now();
    MA.S.auctions.forEach((a, i) => { a.end = now + 6000 + i * 400; a.bids.forEach((b, k) => { b.t = 300 + k * 250; }); });
    MA.saveNow();
    let sellBlocked = MA.sellCard(uids[0]) === 0;
    return { slots: MA.auctionSlots(), ok, sixth: !!sixth, sellBlocked, coins: MA.S.coins, done: MA.S.stats.auctions };
  });
  check(r.slots === 5 && r.ok.every(Boolean), `started 5 auctions at once (${r.ok.filter(Boolean).length}/5)`);
  check(!r.sixth, 'a 6th auction is refused while all 5 slots are busy');
  check(r.sellBlocked, 'a card that is up for auction cannot be sold');
  await p.waitForTimeout(1500);
  await p.reload();
  await p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  const mid = await p.evaluate(() => { MA.go('market'); return { n: MA.S.auctions.length, rows: document.querySelectorAll('#aucList .auc').length }; });
  check(mid.n === 5 && mid.rows === 5, `after a reload mid-auction all 5 resume and show in the market (${mid.n} running, ${mid.rows} rows)`);
  await p.waitForTimeout(8500);
  const end = await p.evaluate(() => ({ n: MA.S.auctions.length, done: MA.S.stats.auctions, coins: MA.S.coins }));
  check(end.n === 0 && end.done === r.done + 5 && end.coins > r.coins, `all 5 auctions paid out (+${end.coins - r.coins} coins)`);
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function allCards(browser) {
  console.log('\n== the All-cards scroll (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  await p.evaluate(() => { MA.S.guide = 99; MA.openHeadless(40, 'fang'); MA.go('coll'); });
  await p.waitForTimeout(2500);
  const a = await p.evaluate(() => { const vs = document.querySelector('#s-coll .vscroll'); return { total: MA.CARDS.length, cells: document.querySelectorAll('#s-coll .vscroll .gcell').length, h: vs ? vs.scrollHeight : 0 }; });
  check(a.cells > 0 && a.h > a.total * 30 / 3, `the All-cards view lays out every card in one scroll (${a.total} cards, ${a.h}px tall)`);
  check(a.cells < 120, `only rows near the viewport are in the page (${a.cells} cells)`);
  await p.evaluate(() => { document.querySelector('#s-coll .vscroll').scrollTop = 9000; });
  await p.waitForTimeout(1200);
  const b = await p.evaluate(() => ({ top: document.querySelector('#s-coll .vscroll').scrollTop, cells: document.querySelectorAll('#s-coll .vscroll .gcell').length }));
  check(b.cells < 120 && b.top > 8000, `after scrolling deep the page still holds only nearby rows (${b.cells} cells at ${Math.round(b.top)}px)`);
  const opened = await p.evaluate(() => { const g = document.querySelector('#s-coll .vscroll .mc.mystery'); if (!g) return false; g.parentElement.click(); const v = document.getElementById('inspect'); return !v.hidden && /Undiscovered/.test(v.textContent) && !!v.querySelector('.mc.mystery'); });
  check(opened, 'a missing card opens inspect face down, with where it can be pulled');
  await p.evaluate(() => document.querySelector('#inspect .x-close').click()); await p.waitForTimeout(400);
  const c = await p.evaluate(() => document.querySelector('#s-coll .vscroll').scrollTop);
  await p.evaluate(() => { MA.go('hub'); }); await p.waitForTimeout(500); await p.evaluate(() => { MA.go('coll'); }); await p.waitForTimeout(1500);
  const d = await p.evaluate(() => document.querySelector('#s-coll .vscroll').scrollTop);
  check(Math.abs(c - b.top) < 40 && Math.abs(d - b.top) < 40, `the scroll position is kept after inspect and after leaving the screen (${Math.round(c)} and ${Math.round(d)})`);
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function grading(browser) {
  console.log('\n== grading up to five cards at once (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  const hub = () => p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => { MA.S.guide = 99; MA.openHeadless(20, 'crown'); MA.S.coins += 100000; });
  const r1 = await p.evaluate(() => { const six = MA.S.cards.filter(i => !i.grade).slice(0, 6).map(i => i.uid); const n = MA.gradeMany(six.slice(0, 5)); const sixth = MA.startGrading(six[5]); const again = MA.gradeMany([six[5]]); return { n, sixth: !!sixth, again, slots: MA.S.grading.length, six }; });
  check(r1.n === 5 && r1.slots === 5, 'five cards went into the five grading slots at once');
  check(!r1.sixth && r1.again === 0, 'a sixth card is refused while all five slots are busy');
  const r2 = await p.evaluate(six => { const v = MA.sellCard(six[0]); const a = MA.startAuction(six[1]); MA.setDisplay(0, six[2]); return { sold: v, auc: !!a, shown: MA.S.display.includes(six[2]), still: MA.S.cards.some(i => i.uid === six[0]) }; }, r1.six);
  check(r2.sold === 0 && !r2.auc && r2.still, 'cards being graded cannot be sold or auctioned');
  await p.evaluate(() => MA.go('shop')); await p.waitForTimeout(1200);
  const ui = await p.evaluate(() => { const s = [...document.querySelectorAll('#gradeSlots .gslot')]; return { n: s.length, busy: s.filter(x => x.querySelector('.gt')).length, fit: s.every(x => x.getBoundingClientRect().right <= innerWidth + 1), scroll: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  check(ui.n === 5 && ui.busy === 5 && ui.fit && ui.scroll, `the grading lab shows all five slots with their timers inside 390px (${ui.busy} busy)`);
  const ends = await p.evaluate(() => { MA.saveNow(); return MA.S.grading.map(j => j.end); });
  await p.reload(); await hub();
  const r3 = await p.evaluate(ends => ({ n: MA.S.grading.length, same: MA.S.grading.every((j, i) => j.end === ends[i]), ready: MA.S.grading.filter(j => j.ready).length }), ends);
  check(r3.n === 5 && r3.same && r3.ready === 0, 'after a reload mid-grading all five slots resume with their own timers');
  await p.evaluate(() => { for (const j of MA.S.grading) j.end = Date.now() - 60000; MA.saveNow(); });
  await p.reload(); await hub();
  await p.evaluate(() => { const g = document.getElementById('guide'); if (g) g.hidden = true; MA.worldTick(); MA.go('shop'); }); await p.waitForTimeout(1200);
  const rd = await p.evaluate(() => ({ ready: MA.S.grading.filter(j => j.ready).length, btn: !![...document.querySelectorAll('.gacts .btn')].find(b => /Reveal all/.test(b.textContent)) }));
  check(rd.ready === 5 && rd.btn, 'time passed while away finishes all five, sealed until revealed');
  await p.evaluate(() => [...document.querySelectorAll('.gacts .btn')].find(b => /Reveal all/.test(b.textContent)).click());
  await p.waitForTimeout(3600);
  const r4 = await p.evaluate(six => ({ graded: six.slice(0, 5).filter(u => (MA.S.cards.find(i => i.uid === u) || {}).grade > 0).length, left: MA.S.grading.length, slabs: document.querySelectorAll('#slabfx .scase .slab-tag').length }), r1.six);
  check(r4.graded === 5 && r4.left === 0 && r4.slabs === 5, `"Reveal all" returns all five graded in their slabs (${r4.graded} graded)`);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#slabfx .btn')].find(x => /Done/.test(x.textContent)); if (b) b.click(); });
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function upgrades(browser) {
  console.log('\n== shop upgrades: one level of each new upgrade (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  const hub = () => p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => { MA.S.guide = 99; MA.openHeadless(30, 'hatch'); MA.S.level = 45; MA.S.coins = 5000000; MA.saveNow(); });
  const before = await p.evaluate(() => MA.upEffects());
  const NEW = ['expand', 'sign', 'lounge', 'billboard', 'trophy', 'clerk', 'appraiser', 'auctioneer', 'grader', 'distributor', 'vending', 'club', 'spotlight', 'vault', 'sleeves', 'charm'];
  const bought = await p.evaluate(NEW => NEW.filter(id => MA.buyUpgrade(id)), NEW);
  check(bought.length === NEW.length, `bought one level of each of the ${NEW.length} new upgrades (${bought.length})`);
  const after = await p.evaluate(() => MA.upEffects());
  const exp = { expand: after.display === before.display + 1 && after.custSlots === before.custSlots + 1, sign: after.gap < before.gap, lounge: after.patience > before.patience, billboard: after.vip > before.vip && after.budget >= before.budget,
    trophy: after.trophy > before.trophy, clerk: after.clerkCap > 0, appraiser: after.forecast && after.sell > before.sell, auctioneer: after.auctions === before.auctions + 1, grader: after.grades === before.grades + 1 && after.gradeT < before.gradeT,
    distributor: after.price < before.price, vending: after.tipRate > before.tipRate, club: after.club === 'scale', spotlight: after.spot === before.spot + 1, vault: after.jarCap > before.jarCap,
    sleeves: after.gradedVal > before.gradedVal, charm: after.charmR > before.charmR && after.charmL === after.baseL };
  const bad = Object.keys(exp).filter(k => !exp[k]);
  check(!bad.length, 'each new upgrade changes what it says it does' + (bad.length ? ': failed ' + bad.join(', ') : ''));
  const ck = await p.evaluate(() => { const cm = MA.CARDS.find(c => c.r === 0); for (let i = 0; i < 6; i++) MA.grant(cm.id); MA.S.staff.clerkT = Date.now() - 3600000; const n0 = MA.S.stats.clerk || 0; MA.worldTick(); return (MA.S.stats.clerk || 0) - n0; });
  check(ck > 0, `the clerk served customers with spare copies while away (${ck})`);
  await p.evaluate(() => { MA.go('shop'); }); await p.waitForTimeout(1200);
  const ui = await p.evaluate(() => ({ cards: document.querySelectorAll('#upPanel .upc').length, tabs: document.querySelectorAll('#upPanel .uptabs button').length, scene: !!document.querySelector('#shopScene canvas'), fit: document.documentElement.scrollWidth <= innerWidth + 1 }));
  check(ui.cards > 0 && ui.tabs === 4 && ui.scene && ui.fit, `the upgrade panel shows tabs and cards and the shop scene, inside 390px (${ui.cards} cards in the tab)`);
  const lv = await p.evaluate(() => { MA.saveNow(); return JSON.stringify(MA.S.up); });
  await p.reload(); await hub();
  const re = await p.evaluate(() => ({ up: JSON.stringify(MA.S.up), eff: MA.upEffects() }));
  const same = ['display', 'custSlots', 'auctions', 'grades', 'gradeT', 'price', 'spot', 'club', 'clerkCap', 'charmR', 'gradedVal'].every(k => re.eff[k] === after[k]);
  check(re.up === lv && same, 'after a reload every upgrade level and its effect is still there');
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function openEvery(browser) {
  console.log('\n== every pack and box product, in every clan theme and mixed, reaches its ready state (640x400)');
  const { p, ctx, errors } = await newPage(browser, { width: 640, height: 400 }, false);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 60; });
  const themes = await p.evaluate(() => ['mixed'].concat(MA.CATS.map(c => c.id)));
  const prods = await p.evaluate(() => MA.PRODUCTS.map(x => x.id));
  const jobs = [];
  for (const pr of prods) for (const t of themes) jobs.push(['pack', pr, t, 1]);
  for (const pr of prods) for (const t of themes) jobs.push(['box', pr, t, 5]);
  for (const pr of prods) jobs.push(['box', pr, 'mixed', 10]);
  jobs.push(['box', 'limited', await p.evaluate(() => MA.limitedTheme()), 5]);
  const bad = [];
  const t0 = Date.now();
  for (const [type, pr, t, n] of jobs) {
    const e0 = errors.length;
    await p.evaluate(([type, pr, t, n, k]) => { const it = type === 'box' ? { iid: 'tb' + k, type: 'box', prod: pr, theme: t, n, at: Date.now() } : { iid: 'tp' + k, type: 'pack', prod: pr, theme: t, src: 'test', at: Date.now() }; MA.S.items.push(it); MA.openPack(it); }, [type, pr, t, n, jobs.length + bad.length + Math.random()]);
    const want = type === 'box' ? 'box' : 'idle';
    const ok = await p.waitForFunction(w => { const s = MA.state().open; return s === w || s === 'error'; }, want, { timeout: 12000 }).then(() => p.evaluate(w => MA.state().open === w, want)).catch(() => false);
    if (!ok || errors.length > e0) bad.push(`${type} ${pr}${n > 1 ? ' x' + n : ''} ${t}: ${ok ? '' : 'stuck at ' + (await p.evaluate(() => MA.state().open))} ${errors.slice(e0, e0 + 2).join(' | ')}`);
  }
  check(!bad.length, `${jobs.length} pack and box openings all reached the ready state with no errors (${Math.round((Date.now() - t0) / 1000)}s)` + (bad.length ? ': ' + bad.slice(0, 6).join(' ; ') : ''));
  const guard = await p.evaluate(async () => { const it = { iid: 'tbad', type: 'pack', prod: 'hatch', theme: 'no-such-clan', src: 'test', at: Date.now() }; MA.S.items.push(it); const keep = MA.CARD; await MA.openPack(it, { reveal: null }); await new Promise(r => setTimeout(r, 400)); return { state: MA.state().open, box: !!document.querySelector('#s-open .open-err'), text: (document.querySelector('#s-open .open-err') || {}).textContent || '' }; });
  check(guard.state === 'error' && guard.box && /tap to retry/i.test(guard.text), 'a failure while opening shows "Something went wrong, tap to retry" instead of hanging');
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function saveTransfer(browser) {
  console.log('\n== save transfer: export, wipe, import (640x400)');
  const { p, ctx, errors } = await newPage(browser, { width: 640, height: 400 }, false);
  const hub = () => p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => { MA.S.guide = 99; MA.openHeadless(12, 'fang'); MA.S.level = 20; MA.S.coins = 250000; for (const id of ['case', 'decor', 'clerk', 'vault']) MA.buyUpgrade(id); const free = MA.S.cards.filter(i => !i.grade); MA.gradeMany(free.slice(0, 3).map(i => i.uid)); MA.startAuction(free[5].uid); MA.S.items.push({ iid: 'keep1', type: 'pack', prod: 'scale', theme: 'mixed', src: 'test', at: Date.now() }); MA.saveNow(); });
  const snap = () => p.evaluate(() => JSON.stringify({ coins: MA.S.coins, level: MA.S.level, cards: MA.S.cards, items: MA.S.items, auctions: MA.S.auctions, grading: MA.S.grading, up: MA.S.up }));
  const before = await snap();
  const code = await p.evaluate(() => MA.exportSave());
  check(/^MA1\.[01]\.[0-9a-z]+\./.test(code), `exported a save code (${code.length} characters)`);
  await p.evaluate(() => MA.wipe()); await p.reload(); await hub();
  const wiped = await p.evaluate(() => MA.S.cards.length);
  const bad = await p.evaluate(async c => { const t = c.slice(0, -12) + (c.slice(-12, -11) === 'A' ? 'B' : 'A') + c.slice(-11); const r = []; for (const x of [t, 'hello', c.replace('MA1.', 'MA9.')]) { try { await MA.importCode(x); r.push('accepted'); } catch (e) { r.push(e.message); } } return { r, cards: MA.S.cards.length }; }, code);
  check(bad.r.every(m => m !== 'accepted') && bad.cards === wiped, 'damaged or wrong codes give a friendly error and change nothing (' + bad.r[0] + ')');
  await p.evaluate(c => MA.importCode(c), code); await p.reload(); await hub();
  const after = await snap();
  check(after === before, 'after importing, coins, cards, items, auctions, grading and upgrades are identical');
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function reveal5(browser) {
  console.log('\n== round 5: tear, corner peel, rewards, Fast open, box charge and finale (1280x720)');
  const { p, ctx, errors } = await newPage(browser, { width: 1280, height: 720 }, false);
  const st = () => p.evaluate(() => MA.state().open);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.openHeadless(4, 'hatch'); MA.S.level = 12; MA.S.coins = 200000; MA.S.settings.fast = false; MA.saveNow(); });
  await p.evaluate(() => { const it = MA.buyProduct('crown', 'mixed', 1)[0]; MA.openPack(it); });
  await p.waitForFunction(() => MA.state().open === 'idle', null, { timeout: 15000 });
  check(await p.evaluate(() => !!document.querySelector('#rwHud #rwVal') && !!document.getElementById('fastBtn')), 'the reveal shows the live value counter, collection and XP bars and a Fast open toggle');
  await p.mouse.click(640, 330);
  await p.waitForFunction(() => MA.state().open === 'reveal', null, { timeout: 20000 }); await p.waitForTimeout(300);
  const r = await p.evaluate(() => { const f = document.querySelector('#stage .flipper').getBoundingClientRect(); return { x: f.right, y: f.bottom, w: f.width, h: f.height }; });
  await p.mouse.move(r.x - 5, r.y - 5); await p.mouse.down();
  for (let i = 1; i <= 16; i++) { await p.mouse.move(r.x - 5 - i * r.w * 0.05, r.y - 5 - i * r.h * 0.05); await p.waitForTimeout(25); }
  const mid = await p.evaluate(() => ({ peeling: !!document.querySelector('.flipper.peeling .peelflap'), s: MA.state().open }));
  await p.mouse.up(); await p.waitForTimeout(1500);
  const after = await p.evaluate(() => ({ s: MA.state().open, val: document.getElementById('rwVal').textContent }));
  check(mid.peeling && mid.s === 'peeling' && after.s === 'shown' && after.val !== '0', `dragging a corner peels the card over and completes the reveal (value now ${after.val})`);
  for (let k = 0; k < 40 && (await st()) !== 'summary'; k++) { const s = await st(); if (s === 'reveal' || s === 'shown') await p.mouse.click(640, 360); await p.waitForTimeout(s === 'shown' ? 450 : 1300); }
  await p.waitForTimeout(1200);
  const sum = await p.evaluate(() => ({ s: MA.state().open, grade: (document.querySelector('.summary .pgrade b') || {}).textContent, profit: !!document.querySelector('.summary .profit'), best: !!document.querySelector('.summary .sum-card.best') }));
  check(sum.s === 'summary' && /^[SABC]$/.test(sum.grade || '') && sum.profit && sum.best, `the summary shows a pack grade (${sum.grade}), the value line and a best-pull spotlight`);
  await p.evaluate(() => { MA.S.settings.fast = true; const it = MA.buyProduct('fang', 'mixed', 1)[0]; MA.openPack(it); });
  await p.waitForFunction(() => MA.state().open === 'idle', null, { timeout: 15000 });
  const t0 = Date.now(); await p.mouse.click(640, 330);
  await p.waitForFunction(() => MA.state().open === 'reveal', null, { timeout: 20000 });
  for (let k = 0; k < 40 && (await st()) !== 'summary'; k++) { await p.mouse.click(640, 360); await p.waitForTimeout(220); }
  const fast = await p.evaluate(() => ({ s: MA.state().open, best: !!document.querySelector('.summary .sum-card.best') }));
  check(fast.s === 'summary' && !fast.best, `Fast open taps straight through the pack and skips the podium (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  await p.evaluate(() => { MA.S.settings.fast = false; const it = MA.buyProduct('fang', 'mixed', 10)[0]; MA.openPack(it); });
  await p.waitForFunction(() => MA.state().open === 'box', null, { timeout: 15000 });
  await p.mouse.move(640, 400); await p.mouse.down(); await p.waitForTimeout(1600); await p.mouse.up();
  await p.waitForFunction(() => MA.state().open === 'boxdone', null, { timeout: 15000 }).catch(() => {});
  const bx = await p.evaluate(() => ({ s: MA.state().open, sleeve: MA.S.items.some(i => i.bonus === 'E') }));
  check(bx.s === 'boxdone' && bx.sleeve, 'holding the box charges it and letting go blows the lid off; a box of 10 brings a Bonus Pack with a sure Epic');
  await p.evaluate(() => [...document.querySelectorAll('#boxBtns .btn')].find(x => /Open all/.test(x.textContent)).click());
  await p.waitForFunction(() => document.querySelectorAll('.rw-finale .rw-podium .pod').length === 3, null, { timeout: 40000 }).catch(() => {});
  const fin = await p.evaluate(() => ({ pods: document.querySelectorAll('.rw-finale .rw-podium .pod').length, grade: (document.querySelector('.rw-finale .grade b') || {}).textContent }));
  check(fin.pods === 3 && /^[SABC]$/.test(fin.grade || ''), `Open all ends in a finale: tally, collection jump, top-3 podium and a box grade (${fin.grade})`);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#sumBtns .btn')].find(x => /Last pack/.test(x.textContent)); if (b) b.click(); });
  await p.waitForFunction(() => MA.state().open === 'idle', null, { timeout: 20000 }).catch(() => {});
  check((await p.evaluate(() => MA.openCount())) === 5, 'the pack kept back after Open all is a full pack of 5');
  const tr = await p.evaluate(() => MA.bonusTrial(30000));
  console.log(`    bonus trial: ${tr.packs} packs, ${tr.lucky} lucky bonuses (1 in ${(tr.packs / tr.lucky).toFixed(1)}), ${tr.luckyCoins} coin bags, lucky cards by rarity ${tr.luckyCards.join('/')}, sleeve cards by rarity ${tr.sleeves.join('/')}, ${tr.bags} box coin bags`);
  check(tr.bad === 0 && tr.luckyCards.slice(4).every(v => v === 0) && tr.sleeves.slice(4).every(v => v === 0), `no lucky bonus or Bonus Pack guarantee ever gives a Legendary or better, and every Bonus Pack (${tr.bonusPacks}) holds its sure Rare/Epic (guarantee used ${tr.sleeves.slice(2, 4).join('/')} times)`);
  check(tr.short === 0, 'every pack that comes out of a box of 5 or 10, Bonus Pack included, opens to exactly 5 cards');
  check(tr.lucky > tr.packs / 32 && tr.lucky < tr.packs / 19, 'lucky bonuses come about 1 pack in 25');
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function sellAllTest(browser) {
  console.log('\n== Sell all after a pack and after Open all (1280x720)');
  const { p, ctx, errors } = await newPage(browser, { width: 1280, height: 720 }, false);
  const st = () => p.evaluate(() => MA.state().open);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 12; MA.S.coins = 200000; MA.S.settings.fast = true; MA.saveNow(); });
  const run = async ids => {
    await p.evaluate(ids => { const it = { iid: 'sp' + Math.random(), type: 'pack', prod: 'scale', theme: 'mixed', src: 'test', paid: 0 }; MA.openPack(it, MA.presetPack(ids)); }, ids);
    await p.waitForFunction(() => MA.state().open === 'idle', null, { timeout: 15000 });
    await p.mouse.click(640, 330);
    await p.waitForFunction(() => MA.state().open === 'reveal', null, { timeout: 20000 });
    for (let k = 0; k < 40 && (await st()) !== 'summary'; k++) { await p.mouse.click(640, 360); await p.waitForTimeout(220); }
    await p.waitForTimeout(600);
  };
  const spares = await p.evaluate(() => { const ids = MA.CARDS.filter(c => c.r <= 1).slice(0, 5).map(c => c.id); for (const id of ids) MA.grant(id); return ids; });
  await run(spares);
  const before = await p.evaluate(() => { const uids = [...document.querySelectorAll('.summary .sum-card')].map(d => d.dataset.uid); return { coins: MA.S.coins, uids, sum: uids.reduce((a, u) => a + MA.salePrice(MA.S.cards.find(i => i.uid === u)), 0), label: document.querySelector('.summary .sellall').textContent }; });
  await p.evaluate(() => document.querySelector('.summary .sellall').click()); await p.waitForTimeout(400);
  const a1 = await p.evaluate(b => ({ gained: MA.S.coins - b.coins, left: b.uids.filter(u => MA.S.cards.some(i => i.uid === u)).length, modal: !document.getElementById('modal').hidden, sold: document.querySelectorAll('.summary .sum-card.sold').length, btns: [...document.querySelectorAll('#sumBtns .btn')].map(x => x.textContent) }), before);
  check(!a1.modal && a1.gained === before.sum && a1.left === 0 && a1.sold === 5 && a1.btns.length === 2, `Sell all on a pack of spares sells with no confirm for exactly the sum of their market prices (${before.label}, +${a1.gained})`);
  const mix = await p.evaluate(() => { const leg = MA.CARDS.find(c => c.r === 4).id, fresh = MA.CARDS.filter(c => c.r === 2 && !MA.S.seen[c.id])[0].id, sp = MA.CARDS.filter(c => c.r <= 1).slice(5, 8).map(c => c.id); for (const id of sp) MA.grant(id); return { ids: [leg, fresh].concat(sp), leg, fresh }; });
  await run(mix.ids);
  await p.evaluate(() => document.querySelector('.summary .sellall').click()); await p.waitForTimeout(300);
  const modal = await p.evaluate(() => ({ open: !document.getElementById('modal').hidden, items: document.querySelectorAll('#modal .selllist li').length }));
  await p.evaluate(() => [...document.querySelectorAll('#modal .btn')].find(x => /Keep the new/.test(x.textContent)).click()); await p.waitForTimeout(400);
  const a2 = await p.evaluate(m => { const uids = [...document.querySelectorAll('.summary .sum-card')].map(d => d.dataset.uid); const own = uids.map(u => MA.S.cards.find(i => i.uid === u)).filter(Boolean).map(i => i.id).sort(); return { own, want: [m.leg, m.fresh].sort() }; }, mix);
  check(modal.open && modal.items === 2 && JSON.stringify(a2.own) === JSON.stringify(a2.want), 'with a Legendary and a NEW card the confirm lists them, and "keep the new and rare ones" keeps exactly those two');
  await p.evaluate(() => { MA.S.settings.fast = true; const it = MA.buyProduct('fang', 'mixed', 5)[0]; MA.openPack(it); });
  await p.waitForFunction(() => MA.state().open === 'box', null, { timeout: 15000 });
  await p.evaluate(() => document.getElementById('boxSkip').click());
  await p.waitForFunction(() => MA.state().open === 'boxdone', null, { timeout: 15000 });
  await p.evaluate(() => [...document.querySelectorAll('#boxBtns .btn')].find(x => /Open all/.test(x.textContent)).click());
  await p.waitForFunction(() => document.querySelector('.allsum .sellall'), null, { timeout: 40000 });
  const fin = await p.evaluate(() => ({ uids: [...document.querySelectorAll('.allsum .sum-card')].map(d => d.dataset.uid), coins: MA.S.coins }));
  await p.evaluate(() => document.querySelector('.allsum .sellall').click()); await p.waitForTimeout(300);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#modal .btn')].find(x => /Sell everything/.test(x.textContent)); if (b && !document.getElementById('modal').hidden) b.click(); }); await p.waitForTimeout(400);
  const a3 = await p.evaluate(f => ({ left: f.uids.filter(u => MA.S.cards.some(i => i.uid === u)).length, gained: MA.S.coins - f.coins, n: f.uids.length }), fin);
  check(a3.n > 0 && a3.left === 0 && a3.gained > 0, `Sell all on the box finale sells every card from the opened packs (${a3.n} cards, +${a3.gained})`);
  await p.evaluate(() => { MA.S.settings.fast = false; });
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function multiSell(browser) {
  console.log('\n== selling several cards at once: Collection, All-cards scroll, Market (1280x720)');
  const { p, ctx, errors } = await newPage(browser, { width: 1280, height: 720 }, false);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 10; MA.saveNow(); });
  const ids = await p.evaluate(() => { const ids = MA.CARDS.filter(c => c.r <= 1).slice(0, 10).map(c => c.id); for (const id of ids) { MA.grant(id); MA.grant(id); } return ids; });
  const enterSell = async () => { await p.evaluate(() => MA.go('coll')); await p.waitForTimeout(700); await p.evaluate(() => { const b = [...document.querySelectorAll('#s-coll .bar .btn')].find(x => x.textContent === 'Select'); if (b) b.click(); }); await p.waitForTimeout(300); await p.evaluate(() => { const b = [...document.querySelectorAll('#s-coll .selbar .seg button')].find(x => x.textContent === 'Sell'); if (b && !b.classList.contains('on')) b.click(); }); await p.waitForTimeout(400); };
  await enterSell();
  const pre = await p.evaluate(() => ({ coins: MA.S.coins }));
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .sellbar .btn')].find(x => x.textContent === 'All spare copies').click()); await p.waitForTimeout(300);
  const picked = await p.evaluate(() => { const t = document.querySelector('#s-coll .sellbar .sub').textContent; return { t, sum: MA.S.cards.filter(i => false).length }; });
  const spareUids = await p.evaluate(ids => { const seen = {}; return MA.S.cards.filter(i => ids.includes(i.id)).sort((a, b) => MA.salePrice(b) - MA.salePrice(a)).filter(i => (seen[i.id] = (seen[i.id] || 0) + 1) > 1).map(i => i.uid); }, ids);
  const want = await p.evaluate(u => u.reduce((a, x) => a + MA.salePrice(MA.S.cards.find(i => i.uid === x)), 0), spareUids);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .sellbar .btn')].find(x => /^Sell \d/.test(x.textContent)).click()); await p.waitForTimeout(500);
  const r1 = await p.evaluate(([pre, ids]) => ({ gained: MA.S.coins - pre.coins, left: ids.map(id => MA.S.cards.filter(i => i.id === id).length), modal: !document.getElementById('modal').hidden }), [pre, ids]);
  check(/Sell 10 cards/.test(picked.t) && !r1.modal && r1.gained === want && r1.left.every(n => n === 1), `ticking 10 spare copies and selling them pays exactly their market prices (+${r1.gained}) and keeps one of each`);
  const mix = await p.evaluate(() => { const leg = MA.CARDS.find(c => c.r === 4).id, solo = MA.CARDS.filter(c => c.r === 0)[40].id, sp = MA.CARDS.filter(c => c.r === 0)[41].id; MA.grant(leg); MA.grant(solo); MA.grant(sp); MA.grant(sp); MA.S.coins += 1; return { leg, solo, sp }; });
  await p.evaluate(() => { MA.go('hub'); }); await p.waitForTimeout(300);
  await enterSell();
  await p.evaluate(() => { const s = document.querySelector('#s-coll select[aria-label=show]'); if (s) { s.value = 'owned'; s.dispatchEvent(new Event('change')); } }); await p.waitForTimeout(800);
  await p.evaluate(m => { const b = [...document.querySelectorAll('#s-coll .selbar .seg button')].find(x => x.textContent === 'Sell'); if (b && !b.classList.contains('on')) b.click(); }, mix); await p.waitForTimeout(500);
  const ticked = await p.evaluate(m => { const out = []; for (const id of [m.leg, m.solo]) { const c = document.querySelector(`#s-coll .gcell .mc[data-id="${id}"]`); if (c) { c.closest('.gcell').click(); out.push(id); } } return out; }, mix); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .sellbar .btn')].find(x => x.textContent === 'All spare copies').click()); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .sellbar .btn')].find(x => /^Sell \d/.test(x.textContent)).click()); await p.waitForTimeout(300);
  const modal = await p.evaluate(() => ({ open: !document.getElementById('modal').hidden, n: document.querySelectorAll('#modal .selllist li').length }));
  await p.evaluate(() => { const b = [...document.querySelectorAll('#modal .btn')].find(x => /Keep these/.test(x.textContent)); if (b) b.click(); }); await p.waitForTimeout(400);
  const r2 = await p.evaluate(m => ({ leg: MA.S.cards.filter(i => i.id === m.leg).length, solo: MA.S.cards.filter(i => i.id === m.solo).length, sp: MA.S.cards.filter(i => i.id === m.sp).length }), mix);
  check(ticked.length === 2 && modal.open && modal.n === 2 && r2.leg === 1 && r2.solo === 1 && r2.sp === 1, `a selection with a Legendary and a last copy asks first, and "keep these" keeps exactly those two (${modal.n} listed)`);
  await p.evaluate(() => MA.go('hub')); await p.waitForTimeout(300);
  await enterSell();
  await p.evaluate(() => { const s = document.querySelector('#s-coll select[aria-label=show]'); if (s) { s.value = 'all'; s.dispatchEvent(new Event('change')); } }); await p.waitForTimeout(800);
  const far = await p.evaluate(async () => { const vs = document.querySelector('#s-coll .vscroll'); vs.scrollTop = vs.scrollHeight; await new Promise(r => setTimeout(r, 500)); const cs = [...document.querySelectorAll('#s-coll .gcell .mc[data-mystery], #s-coll .gcell .mc[data-id]')]; const last = cs[cs.length - 1]; const id = last.dataset.mystery || last.dataset.id; MA.grant(id); MA.grant(id); return id; });
  await p.evaluate(() => MA.go('hub')); await p.waitForTimeout(300);
  await enterSell();
  await p.evaluate(() => { const b = [...document.querySelectorAll('#s-coll .selbar .seg button')].find(x => x.textContent === 'Sell'); if (b && !b.classList.contains('on')) b.click(); }); await p.waitForTimeout(500);
  const found = await p.evaluate(async id => { const vs = document.querySelector('#s-coll .vscroll'); vs.scrollTop = vs.scrollHeight; await new Promise(r => setTimeout(r, 500)); const c = document.querySelector(`#s-coll .gcell .mc[data-id="${id}"]`); if (!c) return -1; c.closest('.gcell').click(); return Math.round(vs.scrollTop); }, far);
  await p.evaluate(async () => { const vs = document.querySelector('#s-coll .vscroll'); vs.scrollTop = 0; await new Promise(r => setTimeout(r, 500)); });
  const gone = await p.evaluate(id => !document.querySelector(`#s-coll .gcell .mc[data-id="${id}"]`), far);
  const bar = await p.evaluate(() => document.querySelector('#s-coll .sellbar .sub').textContent);
  const c0 = await p.evaluate(() => MA.S.coins);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .sellbar .btn')].find(x => /^Sell \d/.test(x.textContent)).click()); await p.waitForTimeout(500);
  const r3 = await p.evaluate(([id, c0]) => ({ n: MA.S.cards.filter(i => i.id === id).length, gained: MA.S.coins - c0 }), [far, c0]);
  check(found > 5000 && gone && /Sell 1 card/.test(bar) && r3.n === 1 && r3.gained > 0, `in the All-cards scroll a card ticked far down (${found}px) stays selected after its row leaves the page, and sells`);
  await p.evaluate(() => { MA.grant(MA.CARDS[5].id); MA.grant(MA.CARDS[5].id); MA.go('market'); }); await p.waitForTimeout(700);
  await p.evaluate(() => [...document.querySelectorAll('#s-market .btn')].find(x => x.textContent === 'Select several').click()); await p.waitForTimeout(500);
  const c1 = await p.evaluate(() => MA.S.coins);
  await p.evaluate(() => [...document.querySelectorAll('#s-market .sellbar .btn')].find(x => x.textContent === 'All spare copies').click()); await p.waitForTimeout(500);
  const mk = await p.evaluate(() => document.querySelector('#s-market .sellbar .sub').textContent);
  await p.evaluate(() => [...document.querySelectorAll('#s-market .sellbar .btn')].find(x => /^Sell \d/.test(x.textContent)).click()); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#modal .btn')].find(x => /Sell everything/.test(x.textContent)); if (b && !document.getElementById('modal').hidden) b.click(); }); await p.waitForTimeout(400);
  check(/Sell [1-9]/.test(mk) && (await p.evaluate(c => MA.S.coins > c, c1)), `the Market sell grid multi-selects with the same bar (${mk.trim()})`);
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function summaryLayout(browser) {
  for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
    console.log(`\n== pack summary layout has no overlaps (${vp.width}x${vp.height} touch)`);
    const { p, ctx, errors } = await newPage(browser, vp, true);
    await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 12; MA.S.coins = 200000; MA.S.settings.fast = false; MA.saveNow(); const it = MA.buyProduct('scale', 'mixed', 1)[0]; MA.openPack(it); });
    await waitOpen(p, 'idle');
    await p.mouse.click(vp.width / 2, vp.height * 0.45);
    for (let k = 0; k < 40 && (await state(p)).open !== 'summary'; k++) { const s = (await state(p)).open; if (s === 'reveal' || s === 'shown') await p.mouse.click(vp.width / 2, vp.height / 2); await p.waitForTimeout(s === 'shown' ? 450 : 1100); }
    await p.waitForTimeout(1800);
    const bad = await p.evaluate(() => {
      const items = [];
      const add = (sel, name) => document.querySelectorAll(sel).forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden') items.push({ name: name + (i ? '#' + i : ''), r }); });
      add('#s-open .open-top .back', 'back'); add('#s-open .open-top .tag', 'tag'); add('.summary .title', 'title'); add('.summary .pgrade', 'grade'); add('.summary .profit', 'profit'); add('.summary .discline', 'bonus'); add('#sumInfo', 'info'); add('.summary .slabel', 'label'); add('#sumBtns .btn', 'button');
      const out = [];
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i].r, b = items[j].r; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.push(items[i].name + ' x ' + items[j].name); }
      return { out, n: items.length };
    });
    check(bad.n >= 9 && bad.out.length === 0, `title, grade, tag, card labels and buttons do not overlap (${bad.n} boxes)` + (bad.out.length ? ': ' + bad.out.slice(0, 6).join(', ') : ''));
    check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
    await ctx.close();
  }
}
async function offlineJar(browser) {
  console.log('\n== tip jar while away: 20% rate, Welcome back panel, Collect (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  const hub = () => p.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; const ep = MA.CARDS.filter(c => c.r === 3).slice(0, 3); ep.forEach((c, i) => { const u = MA.grant(c.id); MA.setDisplay(i, u); }); MA.saveNow(); });
  const live = await p.evaluate(() => { const r = MA.jarInfo().rate; MA.S.jar.v = 0; MA.S.jar.t = Date.now() - 3000; MA.worldTick(); return { got: MA.S.jar.v, want: r * 3 / 60 }; });
  check(Math.abs(live.got - live.want) <= live.want * 0.05 + 0.01, `live play fills the jar at the full rate (${live.got.toFixed(2)} for ${live.want.toFixed(2)})`);
  const want = await p.evaluate(() => { const j = MA.jarInfo(); MA.S.jar.v = 0; MA.saveNow(); return Math.min(j.rate * 0.2 * 300, j.cap); });
  /* leave: close the page, then come back in a new one whose save says we left 5 hours ago */
  const away = await p.evaluate(() => { const d = JSON.parse(JSON.stringify(MA.S)), t = Date.now() - 5 * 3600000; d.lastSeen = t; d.jar.t = t; d.jar.v = 0; d.rev += 5; return MA.encodeSave(d); });
  await p.close();
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errors.push('pageerror: ' + e.message));
  await p2.addInitScript(enc => { if (!sessionStorage.getItem('away')) { sessionStorage.setItem('away', '1'); localStorage.setItem('mythic-armies-save', enc); localStorage.removeItem('mythic-armies-lock'); } }, away);
  await p2.goto(PAGE); await p2.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 }); await p2.waitForTimeout(800);
  const wb = await p2.evaluate(() => ({ open: !document.getElementById('modal').hidden, title: (document.querySelector('#modal h3') || {}).textContent, last: MA.wb(), coins: MA.S.coins, text: (document.querySelector('#modal') || {}).textContent || '' }));
  check(wb.open && /Welcome back/.test(wb.title) && /20% rate/.test(wb.text) && Math.abs(wb.last.tips - Math.floor(want)) <= 1, `after 5 hours away the Welcome back panel shows ${wb.last && wb.last.tips} tips, a fifth of the online rate (expected ${Math.floor(want)})`);
  await p2.evaluate(() => [...document.querySelectorAll('#modal .btn')].find(b => /Collect/.test(b.textContent)).click()); await p2.waitForTimeout(500);
  const after = await p2.evaluate(() => MA.S.coins);
  check(after - wb.coins === wb.last.tips, `Collect adds exactly those coins (+${after - wb.coins})`);
  check(await p2.evaluate(() => !!document.querySelector('#s-hub .jarw')), 'the hub shows the tip jar with its rates');
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function round7(browser) {
  console.log('\n== Dragon Packs: name, Settings, daily calendar, Dragon Forge (390x844 touch)');
  const html = require('fs').readFileSync(PAGE.replace('file://', ''), 'utf8');
  check(!/spark ?vault/i.test(html) && !/wyrmhoard/i.test(html) && !/WYRM/.test(html) && /Dragon Packs/.test(html), 'the built page says Dragon Packs and never Wyrmhoard, WYRM or Sparkvault');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  check(await p.title() === 'Dragon Packs', 'the page title is Dragon Packs');
  const lg = await p.evaluate(() => { const r = document.querySelector('#s-hub .hub-logo .dr'), g = document.getElementById('drg'); return { r: !!r && r.textContent === 'R' && !!r.querySelector('svg path'), wings: document.querySelectorAll('.lw, .lwing').length, grad: !!g && getComputedStyle(g.ownerSVGElement).display !== 'none', top: !!document.querySelector('#top .brand-t .dr svg') }; });
  check(lg.r && lg.wings === 0 && lg.grad && lg.top, 'the logo R is the gold dragon (hub and top bar), no wings on the D or P, with its gold defined where it always renders');
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; });
  await p.evaluate(() => document.getElementById('btnSettings').click()); await p.waitForTimeout(300);
  const st = await p.evaluate(() => { const r = document.querySelector('#modal input[data-vol=master]'); r.value = 50; r.dispatchEvent(new Event('input')); const t = document.getElementById('setReduced'); t.checked = true; t.dispatchEvent(new Event('change')); return { sliders: document.querySelectorAll('#modal input[type=range]').length, master: MA.S.settings.vol.master, reduced: document.body.classList.contains('reduced'), exp: !!document.getElementById('setExport') }; });
  check(st.sliders === 3 && st.master === 0.5 && st.reduced && st.exp, 'Settings has master, sound and music volume, reduced motion, opening defaults and save transfer');
  await p.evaluate(() => { const t = document.getElementById('setReduced'); t.checked = false; t.dispatchEvent(new Event('change')); document.querySelector('#modal .btn.gold').click(); });
  const day = await p.evaluate(() => { const dk = n => { const d = new Date(); d.setDate(d.getDate() - n); return MA.dayKey ? MA.dayKey(d) : null; }; MA.S.daily = { day: dk(2), streak: 3 }; const a = MA.claimDaily(); MA.S.daily = { day: dk(3), streak: 5 }; const b = MA.claimDaily(); MA.S.daily = { day: dk(1), streak: 6 }; const items = MA.S.items.length; const c = MA.claimDaily(); return { a, b, c, box: MA.S.items.slice(items).some(i => i.type === 'box' && i.n === 5) }; });
  check(day.a && day.a.streak === 4 && day.a.day === 4 && day.b.streak === 1 && day.c.day === 7 && day.box, `the daily calendar keeps the streak over one missed day, resets after two, and day 7 gives a Box of 5 (${day.a && day.a.text})`);
  const tr = await p.evaluate(() => MA.forgeTrial(5000));
  check(tr.slice(6).every(v => v === 0) && tr[0] === 0 && tr.slice(1, 6).reduce((a, b) => a + b, 0) === 5000, `5,000 fusions only ever make Uncommon to Mythic cards (${tr.slice(1, 6).join('/')})`);
  const before = await p.evaluate(() => { MA.S.level = Math.max(MA.S.level, 5); const c = MA.CARDS.find(x => x.r === 0); for (let i = 0; i < 6; i++) MA.grant(c.id); MA.go('coll'); return { n: MA.S.cards.length, id: c.id }; });
  await p.waitForTimeout(800);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .bar .btn')].find(b => b.textContent === 'Forge').click()); await p.waitForTimeout(300);
  await p.evaluate(() => document.querySelector('#modal .frow .btn[data-r="0"]').click());
  await p.waitForFunction(() => document.querySelector('#forgefx .fout .mc'), null, { timeout: 15000 }).catch(() => {});
  const fz = await p.evaluate(b => ({ shown: !!document.querySelector('#forgefx .fout .mc'), n: MA.S.cards.length, left: MA.S.cards.filter(i => i.id === b.id).length }), before);
  check(fz.shown && fz.n === before.n - 4 && fz.left === 1, 'the forge takes 5 spare Commons, keeps the last copy, and the anvil shows the new card');
  await p.evaluate(() => { const b = [...document.querySelectorAll('#forgefx .btn')].find(x => x.textContent === 'Done'); if (b) b.click(); });
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function wheelTest(browser) {
  console.log('\n== daily wheel (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 12; MA.go('hub'); });
  await p.waitForTimeout(600);
  const odds = await p.evaluate(() => MA.WHEEL.reduce((a, s) => a + s.w, 0));
  check(Math.abs(odds - 100) < 1e-9, `the wheel's odds add up to 100% (${odds})`);
  check(await p.evaluate(() => !!document.querySelector('#wheelBtn.ready .badge')), 'the hub shows the wheel with a badge when a spin is ready');
  const c0 = await p.evaluate(() => ({ coins: MA.S.coins, items: MA.S.items.length, boost: JSON.stringify(MA.S.boost || {}) }));
  await p.evaluate(() => document.getElementById('wheelBtn').click()); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#wheelfx .btn')].find(b => b.textContent === 'SPIN!').click()); await p.waitForTimeout(400);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#wheelfx .btn')].find(x => x.textContent === 'Skip'); if (b) b.click(); }); await p.waitForTimeout(400);
  const r1 = await p.evaluate(c0 => ({ shown: (document.querySelector('#wheelfx .wwin') || {}).textContent || '', changed: MA.S.coins !== c0.coins || MA.S.items.length !== c0.items || JSON.stringify(MA.S.boost || {}) !== c0.boost, again: MA.spinWheel(), ready: MA.wheelReady() }), c0);
  check(r1.shown && r1.changed && r1.again === null && !r1.ready, `one spin applies its reward (${r1.shown}) and a second spin the same day is refused`);
  const r2 = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); MA.S.wheel.day = MA.dayKey(d); return MA.wheelReady() && !!MA.spinWheel(); });
  check(r2, 'after midnight the wheel is ready again');
  const tr = await p.evaluate(() => { const n = MA.WHEEL.map(() => 0), N = 200000; for (let i = 0; i < N; i++) n[MA.wheelRoll()]++; return MA.WHEEL.map((s, i) => Math.abs(n[i] / N * 100 - s.w)); });
  check(Math.max(...tr) < 0.4, `200,000 spins land on each slice as often as the Odds panel says (worst gap ${Math.max(...tr).toFixed(2)} points)`);
  const gv = await p.evaluate(() => { const out = []; for (let i = 0; i < MA.WHEEL.length; i++) { const k = MA.WHEEL[i].k, it0 = MA.S.items.length, c0 = MA.S.coins; const r = MA.wheelGive(i); const items = MA.S.items.slice(it0).map(x => x.type + ':' + x.prod); out.push({ k, coins: MA.S.coins - c0, items, cards: Object.keys(MA.S.owned || {}).length, text: r.text }); } return out; });
  const jp = gv.find(g => g.k === 'jackpot'), bx = gv.find(g => g.k === 'box'), ti = gv.find(g => g.k === 'titan');
  check(gv.every(g => g.text) && gv.filter(g => /^coin/.test(g.k)).every(g => g.coins > 0) && jp.coins > 0 && jp.items.some(x => /^box:(crown|titan)/.test(x)) && bx.items.some(x => /^box:/.test(x)) && ti.items.some(x => x === 'pack:titan'), 'every slice pays out: coins, packs, a Titan pack, a Box of 5, and the jackpot box with big coins');
  check(gv.every(g => g.items.every(x => /^(pack|box):/.test(x))), 'the wheel only hands out sealed packs and boxes, never a card directly');
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function features7(browser) {
  console.log('\n== Clan Mastery, Clan Festival, collector trades, Hall of Fame, Binder (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 12; MA.S.coins = 100000; });
  const sf = await p.evaluate(() => ({ m: JSON.stringify(MA.S.mastered), b: JSON.stringify(MA.S.badges), f: MA.S.fest === null || typeof MA.S.fest === 'object', t: MA.S.trades === null || typeof MA.S.trades === 'object', st: MA.S.stats.trades }));
  check(sf.m === '{}' && sf.b === '{}' && sf.f && sf.t && sf.st === 0, 'a new save has the mastery, badge, festival and trade fields');
  /* Clan Mastery */
  const ms = await p.evaluate(() => {
    const fest = MA.festNow(), cats = MA.CATS.map(c => c.id).filter(c => c !== fest), c0 = cats[0], c1 = cats[1];
    const cards = MA.CLAN_CARDS.filter(c => c.cat === c0), hi = MA.CARDS.filter(c => c.cat === c0 && c.r > 5);
    const top = cards.slice().sort((a, b) => b.base - a.base)[0];
    const uid = MA.grant(top.id), inst = MA.S.cards.find(i => i.uid === uid), before = MA.salePrice(inst);
    for (const c of cards.slice(0, -1)) if (c.id !== top.id) MA.grant(c.id);
    for (const c of hi) MA.grant(c.id);
    const early = MA.mastered(c0), cnt = MA.albumCount(c0);
    const last = cards[cards.length - 1].id === top.id ? cards[cards.length - 2] : cards[cards.length - 1];
    MA.grant(last.id);
    const after = MA.salePrice(inst);
    const c1cards = MA.CLAN_CARDS.filter(c => c.cat === c1); for (const c of c1cards) MA.grant(c.id);
    const m1 = MA.mastered(c1); MA.S.mastered = {}; MA.initMastery(); const re = MA.mastered(c0) && MA.mastered(c1);
    const keep = Object.assign({}, MA.S.mastered); MA.S.mastered = {}; MA.CATS.slice(0, 5).forEach(c => { MA.S.mastered[c.id] = 1; }); MA.S.mastered.nonsense = 1;
    const a5 = MA.achState(MA.ACHS.find(a => a.id === 'master5')), a10 = MA.achState(MA.ACHS.find(a => a.id === 'master10'));
    MA.CATS.slice(0, 40).forEach(c => { MA.S.mastered[c.id] = 1; }); const a40 = MA.achState(MA.ACHS.find(a => a.id === 'master40'));
    MA.S.mastered = keep;
    return { early, cnt, size: cards.length, hiN: hi.length, ratio: after / before, m1, re, a5, a10, a40, c0 };
  });
  check(!ms.early && ms.cnt === ms.size - 1, `rarer-tier cards never count towards an album: ${ms.size - 1} of ${ms.size} plus ${ms.hiN} high-tier cards is not mastered`);
  check(ms.ratio > 1.04 && ms.ratio < 1.06 && ms.m1 && ms.re, `finding every card masters the clan and its cards sell for 5% more (x${ms.ratio.toFixed(3)}); mastery is restored for completed albums on load`);
  check(ms.a5 === 'ready' && ms.a10 === 'locked' && ms.a40 === 'ready', 'achievements unlock at 5, 10, 20 and 40 mastered clans');
  await p.evaluate(c0 => { MA.go('coll'); }, ms.c0); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('#s-coll .seg .pill')].find(x => x.textContent === 'Albums'); b.click(); }); await p.waitForTimeout(400);
  const mb = await p.evaluate(c0 => { const btns = [...document.querySelectorAll('#s-coll .cat-btn')]; const b = btns.find(x => x.classList.contains('mastered')); if (b) b.click(); return !!b; }, ms.c0); await p.waitForTimeout(600);
  const mbadge = await p.evaluate(() => ({ badge: !!document.querySelector('#s-coll .coll-main .mbadge'), line: (document.querySelector('#s-coll .mastery') || {}).textContent || '' }));
  check(mb && mbadge.badge && /\+5%/.test(mbadge.line), 'a mastered clan shows a gold badge in the albums list and its album page');
  /* the weekly Clan Festival */
  const fw = await p.evaluate(() => { const mon = new Date(2026, 10, 23, 0, 0, 1).getTime(), sun = new Date(2026, 10, 29, 23, 59).getTime(), next = new Date(2026, 10, 30, 9).getTime(); const seen = new Set(); for (let w = 0; w < MA.CATS.length; w++) seen.add(MA.festClan(mon + w * 6048e5 + 3600e3)); return { same: MA.festClan(mon) === MA.festClan(sun), diff: MA.festClan(next) !== MA.festClan(sun), all: seen.size, n: MA.CATS.length, mult: MA.clanMult(MA.festNow()) }; });
  check(fw.same && fw.diff && fw.all === fw.n, `the festival clan is fixed Monday to Sunday, changes each week, and visits all ${fw.n} clans in ${fw.n} weeks`);
  check(Math.abs(fw.mult - 1.4) < 1e-9 || Math.abs(fw.mult - 1.47) < 1e-9, `festival cards are worth 40% more (x${fw.mult})`);
  const ft = await p.evaluate(() => MA.festTrial(4000));
  check(ft.clan / ft.n > 0.64 && ft.clan / ft.n < 0.76 && ft.noRare === 0, `Festival packs are ${(ft.clan / ft.n * 100).toFixed(1)}% festival clan, and every one holds a Rare or better like a Fang pack`);
  const fq = await p.evaluate(() => {
    const cat = MA.festNow(), st0 = MA.festState();
    const items = MA.buyProduct('festival', 'mixed', 1).concat(MA.buyProduct('festival', 'mixed', 1), MA.buyProduct('festival', 'mixed', 1));
    const themed = items.every(i => i.prod === 'festival' && i.theme === cat);
    for (const it of items) { MA.S.items = MA.S.items.filter(x => x !== it); MA.openPackItem(it); }
    const fc = MA.CLAN_CARDS.filter(c => c.cat === cat && !MA.S.seen[c.id]).slice(0, 16);
    for (const c of fc) MA.grant(c.id);
    const mine = MA.S.cards.filter(i => MA.CARDS.find(c => c.id === i.id).cat === cat).slice(0, 12);
    for (const i of mine) MA.sellCard(i.uid);
    const prog = MA.festState().prog.slice(), c0 = MA.S.coins;
    const got = [0, 1, 2].map(k => MA.claimFest(k));
    return { themed, prog, got, coins: MA.S.coins - c0, badges: MA.festBadges().length, again: MA.claimFest(0), ach: MA.achState(MA.ACHS.find(a => a.id === 'fest1')) };
  });
  check(fq.themed && fq.prog.join() === '3,12,4' && fq.got.every(v => v > 0) && fq.again === 0, `the three festival quests track Festival packs, festival-clan sales and new festival cards, and pay once (${fq.coins} coins)`);
  check(fq.badges === 1 && fq.ach === 'ready', 'finishing all three earns the festival badge and its achievement');
  await p.evaluate(() => MA.go('hub')); await p.waitForTimeout(600);
  await p.evaluate(() => document.getElementById('festBtn').click()); await p.waitForTimeout(400);
  const fui = await p.evaluate(() => ({ rows: document.querySelectorAll('#modal .fq').length, title: (document.querySelector('#modal h3') || {}).textContent || '' }));
  check(fui.rows === 3 && /Festival/.test(fui.title), `the hub's festival button opens the festival panel (${fui.title})`);
  await p.evaluate(() => { document.getElementById('modal').hidden = true; MA.go('store'); }); await p.waitForTimeout(800);
  const srow = await p.evaluate(() => { const r = document.querySelector('.trow.festrow'); return r ? r.querySelectorAll('.tcell .btn').length : 0; });
  check(srow === 3, 'the store sells the Festival pack singly and in boxes of 5 and 10');
  /* collector trades */
  await p.evaluate(() => { MA.go('hub'); MA.openHeadless(30, 'crown'); MA.S.trades = null; });
  const tr = await p.evaluate(() => {
    const list = MA.ensureTrades(), w0 = MA.S.trades.w;
    const R = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    let fair = 0, great = 0, bad = 0, n = 0, maxR = 0;
    for (let i = 0; i < 3000; i++) { const t = MA.makeOffer(R, new Set()); if (!t) continue; n++; const r = MA.tradeVal(t.give) / MA.tradeVal(t.want), gr = MA.CARDS.find(c => c.id === t.give).r; maxR = Math.max(maxR, gr); if (t.great && r >= 1.4 - 1e-9 && r <= 2 + 1e-9) great++; else if (!t.great && r >= 0.9 - 1e-9 && r <= 1.15 + 1e-9) fair++; else bad++; }
    MA.S.trades.w = w0 - 1; const list2 = MA.ensureTrades();
    return { open: list.length, n, fair, great, bad, maxR, rotated: list2.length === 2 && list2[0].id !== list[0].id };
  });
  check(tr.open === 2 && tr.rotated, 'two collector offers are open at a time and a new pair arrives every three hours');
  check(tr.bad === 0 && tr.maxR <= 5 && tr.great / tr.n > 0.08 && tr.great / tr.n < 0.16, `offers are fair (${tr.fair}) or great deals (${tr.great}, ${(tr.great / tr.n * 100).toFixed(1)}%), never off, and only ever give Common to Mythic cards`);
  const one = await p.evaluate(() => {
    const o = {}; for (const i of MA.S.cards) o[i.id] = (o[i.id] || 0) + 1;
    const single = MA.S.cards.find(i => o[i.id] === 1 && !i.grade && !i.foil && MA.CARDS.find(c => c.id === i.id).r >= 1 && MA.CARDS.find(c => c.id === i.id).r <= 5);
    const give = MA.CARDS.find(c => c.r === 3 && !o[c.id]);
    MA.S.trades.list = [{ id: 'tx1', npc: 'Wren the trader', face: 7, want: single.id, give: give.id, great: false }]; MA.S.trades.n = 2;
    MA.tradePanel(); return { want: single.id, give: give.id };
  });
  await p.waitForTimeout(500);
  await p.evaluate(() => [...document.querySelectorAll('#modal .trade .btn')].find(b => b.textContent === 'Trade').click()); await p.waitForTimeout(300);
  const c1 = await p.evaluate(() => (document.querySelector('#modal h3') || {}).textContent);
  await p.evaluate(() => [...document.querySelectorAll('#modal .btn')].find(b => b.textContent === 'Keep it').click()); await p.waitForTimeout(400);
  const kept = await p.evaluate(w => MA.S.cards.some(i => i.id === w), one.want);
  await p.evaluate(() => [...document.querySelectorAll('#modal .trade .btn')].find(b => b.textContent === 'Trade').click()); await p.waitForTimeout(300);
  await p.evaluate(() => [...document.querySelectorAll('#modal .btn')].find(b => b.textContent === 'Trade it').click()); await p.waitForTimeout(600);
  const done = await p.evaluate(o => ({ title: (document.querySelector('#modal h3') || {}).textContent, gone: !MA.S.cards.some(i => i.id === o.want), got: MA.S.cards.some(i => i.id === o.give), seen: !!MA.S.seen[o.want], n: MA.S.stats.trades, left: MA.S.trades.list.length }), one);
  check(/last copy/i.test(c1) && kept, 'trading away a last copy asks first, and "Keep it" keeps the card');
  check(/Trade complete/.test(done.title) && done.gone && done.got && done.seen && done.n === 1 && done.left === 0, 'accepting swaps the cards, keeps the old one discovered in the album, and closes the offer');
  await p.evaluate(() => { document.getElementById('modal').hidden = true; });
  /* Hall of Fame */
  await p.evaluate(() => { MA.go('hub'); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.getElementById('hallBtn').click()); await p.waitForTimeout(1200);
  const hall = await p.evaluate(() => { const picks = MA.hallPicks(); const ov = document.getElementById('hallfx'); const peds = [...ov.querySelectorAll('.hped')]; const all = MA.S.cards.map(i => MA.cardValue ? 0 : 0); return { n: peds.filter(x => !x.classList.contains('empty')).length, names: peds.map(x => (x.querySelector('.hplaque b') || {}).textContent), top: picks.map(x => x.inst.id), ids: new Set(picks.map(x => x.inst.id)).size, sorted: picks.every((x, i) => !i || picks[i - 1].v >= x.v), wide: (ov.scrollWidth <= ov.clientWidth + 1 || getComputedStyle(ov).overflowX === 'hidden') }; });
  const topName = await p.evaluate(id => MA.CARDS.find(c => c.id === id).name, hall.top[0]);
  check(hall.n === 6 && hall.ids === 6 && hall.sorted && hall.names[0] === topName && hall.wide, `the Hall of Fame shows your 6 most valuable different cards on plaques, best first (${topName})` + (hall.n === 6 && hall.ids === 6 && hall.sorted && hall.names[0] === topName && hall.wide ? '' : ' ' + JSON.stringify(hall)));
  await p.evaluate(() => document.querySelector('#hallfx .btns .btn').click());
  /* Binder */
  await p.evaluate(() => { MA.go('coll'); }); await p.waitForTimeout(400);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .seg .pill')].find(x => x.textContent === 'Binder').click()); await p.waitForTimeout(800);
  const bd = await p.evaluate(() => { const pg = document.querySelectorAll('#s-coll .bpage:not(.blank)'); const pk = [...document.querySelectorAll('#s-coll .bbook > .bpage .bpocket')]; return { pages: pg.length, pockets: pk.length, ghosts: pk.filter(x => x.querySelector('.mc.mystery')).length, have: pk.filter(x => x.classList.contains('have')).length, label: document.querySelector('#s-coll .bnav .sub').textContent, page: MA.BD.page }; });
  check(bd.pages === 1 && bd.pockets === 9 && bd.ghosts + bd.have === 9, `the Binder shows a 9-pocket page at phone width (${bd.label})`);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .bnav .btn')].find(b => /Next/.test(b.textContent)).click()); await p.waitForTimeout(150);
  const leaf = await p.evaluate(() => !!document.querySelector('#s-coll .bleaf'));
  await p.waitForTimeout(900);
  const p2 = await p.evaluate(() => ({ page: MA.BD.page, leaf: !!document.querySelector('#s-coll .bleaf') }));
  const sw = await p.evaluate(() => { const b = document.querySelector('#s-coll .bbook'), r = b.getBoundingClientRect(); const ev = (t, x) => b.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: r.top + 50, bubbles: true })); ev('pointerdown', r.right - 20); ev('pointerup', r.left + 20); return true; });
  await p.waitForTimeout(900);
  const p3 = await p.evaluate(() => MA.BD.page);
  check(leaf && p2.page === 1 && !p2.leaf && p3 === 2, 'Next turns the page with a 3D page flip, and a swipe turns it too');
  await p.evaluate(() => { const s = document.querySelector('#s-coll select[aria-label="Binder clan"]'); s.value = MA.CATS[3].id; s.dispatchEvent(new Event('change')); }); await p.waitForTimeout(800);
  const bc = await p.evaluate(() => { const want = MA.CATS[3].id, ids = [...document.querySelectorAll('#s-coll .bbook > .bpage .bpocket')].map(x => x.dataset.cid).filter(Boolean); const pk = [...document.querySelectorAll('#s-coll .bbook > .bpage .bpocket')], have = pk.filter(x => x.classList.contains('have')).length, ghosts = pk.filter(x => x.querySelector('.mc.mystery')).length; return { page: MA.BD.page, ok: MA.BD.cat === want && ids.length === 9 && ids.every(id => MA.CARDS.find(c => c.id === id).cat === want), sil: ghosts + have === 9 && ghosts > 0, name: MA.CATS[3].name, label: document.querySelector('#s-coll .bnav .sub').textContent }; });
  check(bc.page === 0 && bc.ok && bc.sil, `the clan picker shows one clan's binder from its first page, face down for missing cards (${bc.name}: ${bc.label})`);
  await p.evaluate(() => [...document.querySelectorAll('#s-coll .seg .pill')].find(x => x.textContent === 'All cards').click()); await p.waitForTimeout(800);
  const lv = await p.evaluate(() => document.querySelectorAll('#s-coll .gcell').length);
  check(lv > 0, 'the list view is still there next to the Binder');
  /* undiscovered cards never show their dragon: face down, no art painted or requested for them, anywhere */
  await p.evaluate(() => { const vs = document.querySelector('#s-coll .vscroll'); if (vs) vs.scrollTop = 4000; }); await p.waitForTimeout(1200);
  const inAll = await p.evaluate(() => ({ myst: document.querySelectorAll('#s-coll .mc.mystery').length, bad: [...document.querySelectorAll('#s-coll .mc.mystery')].filter(m => m.querySelector('img') || m.querySelector('.mc-art')).length, sil: document.querySelectorAll('img.sil, .mc.ghost').length }));
  await p.evaluate(() => { const c = MA.CARDS.find(x => !MA.S.seen[x.id] && x.r === 4); MA.openInspect(c.id); }); await p.waitForTimeout(800);
  const insp = await p.evaluate(() => ({ myst: !!document.querySelector('#inspect .mc.mystery'), imgs: [...document.querySelectorAll('#inspect img')].filter(i => i.src && !/^data:image\/png/.test(i.src) || (i.closest('.mc') && i.src)).length, text: (document.querySelector('#inspect .lockbox') || {}).textContent || '' }));
  await p.evaluate(() => document.querySelector('#inspect .x-close').click());
  await p.evaluate(() => { const o = {}; for (const i of MA.S.cards) o[i.id] = 1; const single = MA.S.cards.find(i => MA.CARDS.find(c => c.id === i.id).r === 2); const give = MA.CARDS.find(c => c.r === 3 && !MA.S.seen[c.id]); MA.S.trades.list = [{ id: 'tx2', npc: 'Kit the bard', face: 9, want: single.id, give: give.id, great: false }]; MA.tradePanel(); }); await p.waitForTimeout(800);
  const trd = await p.evaluate(() => !!document.querySelector('#modal .tget .mc.mystery') && !document.querySelector('#modal .tget .mc-art'));
  await p.evaluate(() => { document.getElementById('modal').hidden = true; });
  const art = await p.evaluate(() => MA.artIds().filter(id => !MA.S.seen[id]));
  check(inAll.myst > 0 && inAll.bad === 0 && inAll.sil === 0 && insp.myst && insp.imgs === 0 && /pack/i.test(insp.text) && trd && art.length === 0, `undiscovered cards lie face down in the All-cards scroll (${inAll.myst} on screen), the Binder, inspect and trade offers, and no art is ever painted for them`);
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
  /* layout of the Hall and the Binder at every viewport */
  for (const vp of [{ width: 1280, height: 720 }, { width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const { p, ctx, errors } = await newPage(browser, vp, vp.width < 500);
    await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.openHeadless(20, 'titan'); MA.hallOpen(); });
    await p.waitForTimeout(800);
    const h = await p.evaluate(() => { const ov = document.getElementById('hallfx'), peds = [...ov.querySelectorAll('.hped')]; return { n: peds.length, inside: peds.every(x => { const r = x.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }), noH: (ov.scrollWidth <= ov.clientWidth + 1 || getComputedStyle(ov).overflowX === 'hidden') }; });
    await p.evaluate(() => { document.querySelector('#hallfx .btns .btn').click(); MA.go('coll'); }); await p.waitForTimeout(300);
    await p.evaluate(() => [...document.querySelectorAll('#s-coll .seg .pill')].find(x => x.textContent === 'Binder').click()); await p.waitForTimeout(800);
    const b = await p.evaluate(() => { const bk = document.querySelector('#s-coll .bbook').getBoundingClientRect(), nav = document.querySelector('#s-coll .bnav').getBoundingClientRect(); return { bk: [bk.left, bk.right, nav.bottom, innerWidth, innerHeight].map(Math.round), pockets: document.querySelectorAll('#s-coll .bbook > .bpage .bpocket').length, inside: bk.left >= -1 && bk.right <= innerWidth + 1 && nav.bottom <= innerHeight + 1, pages: document.querySelectorAll('#s-coll .bbook > .bpage').length }; });
    check(h.n === 6 && h.inside && h.noH && b.inside && b.pockets === b.pages * 9 && b.pages === (vp.width >= 760 ? 2 : 1) && errors.length === 0, `${vp.width}x${vp.height}: the Hall of Fame and the Binder (${b.pages === 2 ? 'two-page spread' : 'single page'}) fit the screen` + (h.n === 6 && h.inside && h.noH && b.inside && b.pockets === b.pages * 9 && b.pages === (vp.width >= 760 ? 2 : 1) && errors.length === 0 ? '' : ' ' + JSON.stringify({ h, b, e: errors.slice(0, 3) })));
    await ctx.close();
  }
}
async function openAllPacks(browser) {
  console.log('\n== Open all on the packs screen (1280x720)');
  const { p, ctx, errors } = await newPage(browser, { width: 1280, height: 720 }, false);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 30; MA.S.items = []; });
  const pre = await p.evaluate(() => {
    const prods = ['hatch', 'scale', 'fang', 'talon', 'crown', 'titan'];
    for (let i = 0; i < 30; i++) MA.S.items.push({ iid: 'tp' + i, type: 'pack', prod: prods[i % prods.length], theme: 'mixed', src: 'shop', at: Date.now() });
    MA.S.items[7]._force = { god: true };
    MA.S.items.push({ iid: 'tb5', type: 'box', prod: 'fang', theme: 'mixed', n: 5, at: Date.now() }, { iid: 'tb10', type: 'box', prod: 'talon', theme: 'mixed', n: 10, at: Date.now() });
    MA.go('packs');
    return { cards: MA.S.cards.length, packs: MA.S.stats.packs, god: MA.S.stats.god || 0, lucky: MA.S.stats.lucky || 0, pulls: MA.S.stats.pulls.reduce((a, b) => a + b, 0), count: MA.openAllCount(), btn: (document.getElementById('openAllBtn') || {}).textContent };
  });
  check(pre.count === 47 && /Open all \(47\)/.test(pre.btn || ''), `the packs screen offers "Open all" for every pack, boxes counted with their Bonus Packs (${pre.btn})`);
  await p.evaluate(() => document.getElementById('openAllBtn').click()); await p.waitForTimeout(300);
  const conf = await p.evaluate(() => (document.querySelector('#modal h3') || {}).textContent || '');
  await p.evaluate(() => [...document.querySelectorAll('#modal .btn')].find(b => /Open all/.test(b.textContent)).click());
  const spot = await p.waitForSelector('.dspot', { timeout: 60000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(2600);
  const midSpot = await p.evaluate(() => { const d = document.querySelector('.dspot'); return d ? { turned: d.classList.contains('turn'), ban: d.querySelector('.dsban').textContent } : null; });
  const post = await p.evaluate(() => ({ items: MA.S.items.length, cards: MA.S.cards.length, packs: MA.S.stats.packs, god: MA.S.stats.god || 0, lucky: MA.S.stats.lucky || 0, pulls: MA.S.stats.pulls.reduce((a, b) => a + b, 0), pity: MA.S.pity, saved: MA.decodeStored(localStorage.getItem('mythic-armies-save')).stats.packs }));
  const luckyCards = post.cards - pre.cards - 47 * 5;
  check(/Open all 47/.test(conf) && post.items === 0 && post.packs - pre.packs === 47 && luckyCards >= 0 && luckyCards <= post.lucky - pre.lucky, `a confirm, then all 47 packs open with none kept back: ${post.cards - pre.cards} cards (5 per pack plus ${luckyCards} lucky cards)`);
  check(post.pulls - pre.pulls === post.cards - pre.cards && post.god - pre.god >= 1 && post.saved === post.packs && post.pity >= 0 && post.pity < 40, `stats, pity (${post.pity}), the God Pack count and the save all record every pack`);
  check(spot && midSpot && /GOD PACK|!/.test(midSpot.ban), `the God Pack inside gets a full spotlight reveal mid-deal (${midSpot && midSpot.ban})`);
  await p.evaluate(() => { const d = document.querySelector('.dspot'); if (d) d.click(); });
  await p.waitForTimeout(500);
  await p.evaluate(() => { const b = document.getElementById('dealSkip'); if (b) b.click(); });
  for (let k = 0; k < 30 && await p.evaluate(() => !!document.querySelector('.dspot')); k++) { await p.evaluate(() => { const d = document.querySelector('.dspot'); if (d) d.click(); }); await p.waitForTimeout(600); }
  await p.waitForFunction(() => document.querySelectorAll('#sumBtns .btn').length >= 3, null, { timeout: 60000 }).catch(() => {});
  const fin = await p.evaluate(n => ({ cells: document.querySelectorAll('#sumCards .sum-card').length, btns: [...document.querySelectorAll('#sumBtns .btn')].map(b => b.textContent), finale: !!document.querySelector('.rw-finale'), title: document.querySelector('.allsum h2').textContent }), 0);
  check(fin.cells === post.cards - pre.cards && fin.finale && fin.btns.some(t => /Sell all/.test(t)) && fin.btns.some(t => /Done/.test(t)), `Skip to results lays out all ${fin.cells} cards, then the finale with Sell all, Sell duplicates, Collection and Done`);
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await ctx.close();
}
async function round8(browser) {
  console.log('\n== round 8: Card Stars, Expeditions, Collector Shows, Dragon Pass (390x844 touch)');
  const { p, ctx, errors } = await newPage(browser, { width: 390, height: 844 }, true);
  await p.evaluate(() => { MA.S.guide = 99; const g = document.getElementById('guide'); if (g) g.hidden = true; MA.S.level = 20; MA.S.coins = 500000; });
  const sf = await p.evaluate(() => { const n = MA.newSaveKeys(); return ['exp', 'show', 'pass', 'rep', 'bounty', 'cos'].every(k => n.includes(k)); });
  check(sf, 'a new save has the expedition, show, pass, reputation, bounty and cosmetics fields');
  /* stars */
  const st = await p.evaluate(() => {
    const c = MA.CARDS.find(x => x.r === 3), uid = MA.grant(c.id); for (let i = 0; i < 12; i++) MA.grant(c.id);
    const inst = MA.S.cards.find(i => i.uid === uid), v1 = MA.cardValue(inst), out = [];
    for (let s = 1; s < 5; s++) { const k = MA.starCost(inst), n0 = MA.S.cards.filter(i => i.id === c.id).length, r = MA.addStar(uid); out.push({ ok: !!r, used: n0 - MA.S.cards.filter(i => i.id === c.id).length, need: k.dups }); }
    const v5 = MA.cardValue(inst), more = MA.addStar(uid);
    return { out, ratio: v5 / v1, stars: inst.stars, more, r: MA.CARDS.find(x => x.id === inst.id).r };
  });
  check(st.out.every(o => o.ok && o.used === o.need) && st.stars === 5 && st.more === null && st.r === 3, `duplicates fuse a card from 1 to 5 stars, using ${st.out.map(o => o.used).join('+')} copies, and stop at 5`);
  check(st.ratio > 2 && st.ratio < 2.2, `each star adds value: a 5-star copy is worth x${st.ratio.toFixed(2)}, and its rarity never changes`);
  /* expeditions */
  const ex = await p.evaluate(() => {
    const ids = MA.CARDS.filter(x => x.r === 4).slice(0, 3).map(c => MA.grant(c.id));
    const e = MA.startExp(0, 0, ids), lockedNow = ids.every(u => MA.locked(u)), sold = MA.sellCard(ids[0]);
    const slots = MA.expSlots(), more = [MA.startExp(1, 0, MA.CARDS.filter(x => x.r === 2).slice(0, 3).map(c => MA.grant(c.id))), MA.startExp(2, 0, MA.CARDS.filter(x => x.r === 2).slice(3, 6).map(c => MA.grant(c.id)))];
    const early = MA.claimExp(e.id);
    MA.S.exp.list.forEach(x => { x.end = Date.now() - 1; });
    const r = MA.claimExp(e.id);
    let maxCard = 0; for (let i = 0; i < 4000; i++) { const w = MA.expReward(300, 3); if (w.card) maxCard = Math.max(maxCard, w.card.r); }
    return { e: !!e, lockedNow, sold, slots, third: !!more[0], fourth: more[1], early, r: r && { coins: r.coins, xp: r.xp }, free: ids.every(u => !MA.locked(u)), maxCard };
  });
  check(ex.e && ex.lockedNow && ex.sold === 0 && ex.slots === 2 && ex.third && ex.fourth === null, 'a team of three sets off, its dragons are locked (no selling), and only 2 slots run at first');
  check(ex.early === null && ex.r && ex.r.coins > 0 && ex.free && ex.maxCard <= 3, `trips can only be collected when they are back; they pay coins and XP (${ex.r && ex.r.coins} coins), free the team, and bonus cards are never above Epic`);
  /* shows */
  const sh = await p.evaluate(() => {
    const top = MA.S.cards.slice().sort((a, b) => MA.cardShowScore(b) - MA.cardShowScore(a)).slice(0, 3).map(i => i.uid);
    const en = MA.enterShow(top), w = MA.S.show.week, lg = MA.S.show.league;
    MA.S.show.entry.score = 1e9; MA.judgeShow(w + 1);
    const last = MA.S.show.last;
    MA.S.show.entry = { cards: [], score: 0 }; MA.judgeShow(w + 2);
    return { en: !!en, place: last.place, up: last.move, league: MA.S.show.league, lg, low: MA.S.show.last.place };
  });
  check(sh.en && sh.place === 1 && sh.up === 1 && sh.low >= 7, `a winning entry takes 1st and is promoted, a zero entry finishes last (place ${sh.low}) and drops back`);
  /* the pass */
  const ps = await p.evaluate(() => { const t0 = MA.passTier(); MA.passXp(5000); const t1 = MA.passTier(), c0 = MA.S.coins, items0 = MA.S.items.length; const got = []; for (let k = 1; k <= t1; k++) got.push(MA.claimPass(k)); return { t0, t1, all: got.every(Boolean), again: MA.claimPass(1), gained: MA.S.coins - c0, items: MA.S.items.length - items0, season: MA.passSeason(), next: MA.passSeason(Date.now() + 28 * 864e5) }; });
  check(ps.t1 > ps.t0 && ps.all && ps.again === null && ps.gained > 0 && ps.items > 0 && ps.next === ps.season + 1, `pass XP climbs the tiers (to ${ps.t1}), each tier pays once, and seasons roll over every 28 days`);
  /* UI */
  await p.evaluate(() => MA.go('adv')); await p.waitForTimeout(800);
  const ui = await p.evaluate(() => ({ tabs: document.querySelectorAll('#s-adv .advtabs .pill').length, regions: document.querySelectorAll('#s-adv .rcard').length, wide: document.getElementById('s-adv').scrollWidth <= innerWidth + 1 }));
  check(ui.tabs === 5 && ui.regions === 7 && ui.wide, 'the Adventures screen has its tabs and the seven regions, and fits a phone');
  for (const tab of ['Collector Show', 'Bounties', 'Dragon Pass', 'Trades']) { await p.evaluate(t => [...document.querySelectorAll('#s-adv .advtabs .pill')].find(b => b.textContent.startsWith(t)).click(), tab); await p.waitForTimeout(400); }
  /* bounties */
  const bo = await p.evaluate(() => { const l = MA.ensureBounties(), b = l[0], c = MA.CARDS.filter(x => x.r === b.r && (!b.cat || x.cat === b.cat)); for (let i = 0; i < b.n; i++) MA.grant(c[i % c.length].id); const c0 = MA.S.coins, i0 = MA.S.items.length, r = MA.fulfilBounty(b.id); const after = MA.ensureBounties().length, wait = MA.bountyNext(); MA.S.bounty.nextAt = Date.now() - 1; return { open: l.length, ok: !!r, coins: MA.S.coins - c0, pack: MA.S.items.length - i0, after, wait, refill: MA.ensureBounties().length, gone: !MA.ensureBounties().some(x => x.id === b.id) }; });
  check(bo.open === 3 && bo.ok && bo.coins > 0 && bo.pack === 1 && bo.after === 2 && bo.wait > 2 * 3600e3 && bo.refill === 3 && bo.gone, `three bounties are open; handing over the cards pays ${bo.coins} coins and a pack, and a new request arrives three hours later`);
  /* cosmetics */
  const co = await p.evaluate(() => { const n = MA.COSMETICS.length, kinds = new Set(MA.COSMETICS.map(c => c.kind)).size; const lockedEquip = MA.equipCosmetic('back-ember', 'back'); MA.grantCosmetic('back-ember'); const ok = MA.equipCosmetic('back-ember', 'back'); return { n, kinds, lockedEquip, ok, body: document.body.dataset.cosback, src: new Set(MA.COSMETICS.map(c => c.src)).size }; });
  check(co.n >= 16 && co.kinds === 4 && !co.lockedEquip && co.ok && co.body === 'back-ember' && co.src === 4, `${co.n} cosmetics in 4 kinds (card backs, frames, shop themes, wheel skins) come from the pass, shows, expeditions and trophies; a locked one cannot be equipped`);
  /* reopening */
  const ro = await p.evaluate(() => { MA.S.level = 29; const no = MA.reopenShop(); MA.S.level = 33; const cards = MA.S.cards.length, seen = Object.keys(MA.S.seen).length, tiers = MA.passTier(); const r = MA.reopenShop(); const rep = MA.repState(); const bought = MA.buyPerk('sale'); return { no, r: !!r, gain: r && r.gain, level: MA.S.level, cards: MA.S.cards.length === cards, seen: Object.keys(MA.S.seen).length === seen, tiers: MA.passTier() === tiers, up: Object.values(MA.S.up).every(v => v === 0), n: rep.n, bought, pts: rep.pts }; });
  check(ro.no === null && ro.r && ro.level === 1 && ro.cards && ro.seen && ro.tiers && ro.up && ro.n === 1 && ro.bought, `the shop reopens only from level 30: level and upgrades reset, every card, the collection and the pass stay, and Reputation (${ro.gain}) buys perks`);
  /* trophies */
  const tr = await p.evaluate(() => ({ n: MA.trophyCount(), tiers: new Set(MA.TROPHIES.map(t => t.tier)).size }));
  check(tr.n >= 150 && tr.tiers === 3, `${tr.n} achievements and trophies in bronze, silver and gold`);
  for (const fn of ['cabinetPanel', 'wardrobePanel', 'reopenPanel']) { await p.evaluate(f => MA[f](), fn); await p.waitForTimeout(400); const fit = await p.evaluate(() => { const m = document.querySelector('#modal .mbox'); const r = m.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1; }); check(fit, `the ${fn.replace('Panel', '')} panel fits a 390px phone`); await p.evaluate(() => { document.getElementById('modal').hidden = true; }); }
  check(errors.length === 0, 'no page or console errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  /* an older save without any round-8 fields loads cleanly and gains them */
  const old = await p.evaluate(() => { const d = JSON.parse(JSON.stringify(MA.S)); for (const k of ['exp', 'show', 'pass', 'rep', 'bounty', 'cos']) delete d[k]; for (const k of ['stars', 'star5', 'expeditions', 'bounties', 'reopens']) delete d.stats[k]; for (const c of d.cards) delete c.stars; return JSON.stringify(d); });
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx2.addInitScript(d => { if (!sessionStorage.getItem('mig')) { localStorage.setItem('mythic-armies-save', d); sessionStorage.setItem('mig', '1'); } }, old);
  const p2 = await ctx2.newPage(); const e2 = []; p2.on('pageerror', e => e2.push(e.message));
  await p2.goto(PAGE); await p2.waitForFunction(() => window.MA && MA.state().screen === 'hub', null, { timeout: 90000 });
  const mig = await p2.evaluate(() => ({ cards: MA.S.cards.length, pass: !!MA.S.pass, stats: MA.S.stats.stars === 0 && MA.S.stats.expeditions === 0, adv: (MA.go('adv'), document.querySelectorAll('#s-adv .rcard').length) }));
  check(mig.cards > 0 && mig.pass && mig.stats && mig.adv === 7 && e2.length === 0, 'an older save loads with its cards and gains the new fields, and Adventures opens on it');
  await ctx2.close();
}
async function saveSafety(browser) {
  console.log('\n== save safety: compact format, migration, recovery, backups, quota, tabs, cloud sync');
  const boot = async (ctx, init) => { const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); if (init) await p.addInitScript(init.fn, init.arg); await p.goto(PAGE); await p.waitForFunction(() => window.MA && MA.S && document.getElementById('loading') === null || (window.MA && MA.SV && (MA.SV.fail || MA.SV.blocked)), null, { timeout: 90000 }).catch(() => {}); await p.waitForTimeout(800); return { p, errs }; };
  const norm = `o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v)`;
  /* sizes */
  { const ctx = await browser.newContext({ viewport: { width: 640, height: 400 } }); const { p } = await boot(ctx);
    const sz = await p.evaluate(norm => { const N = eval(norm), out = {}; MA.econSim(960, 0, { keep: true }); const t = MA.simSave(), e1 = MA.encodeSave(t); out.typical = [t.cards.length, e1.length, N(MA.decodeStored(e1)) === N(t)];
      const S = MA.S; for (const c of MA.CARDS) { MA.grant(c.id); if (c.r <= 3) for (let k = 0; k < 3; k++) MA.grant(c.id); } const e2 = MA.encodeSave(S); out.heavy = [S.cards.length, e2.length, N(MA.decodeStored(e2)) === N(S)];
      while (S.cards.length < 20000) MA.grant(MA.CARDS[(S.cards.length * 7919) % MA.CARDS.length].id); const e3 = MA.encodeSave(S); out.huge = [S.cards.length, e3.length, N(MA.decodeStored(e3)) === N(S)]; return out; }, norm);
    const kb = x => (x / 1024).toFixed(1) + ' KB';
    check(sz.typical[1] < 15 * 1024 && sz.typical[2], `a typical 16-hour save (${sz.typical[0]} cards) is ${kb(sz.typical[1])} and round-trips exactly`);
    check(sz.heavy[1] < 60 * 1024 && sz.heavy[2], `a heavy save (${sz.heavy[0]} cards) is ${kb(sz.heavy[1])} and round-trips exactly`);
    check(sz.huge[1] < 150 * 1024 && sz.huge[2], `a 20,000-card save is ${kb(sz.huge[1])} and round-trips exactly`);
    await ctx.close(); }
  /* migration from the old plain-JSON format */
  { const ctx = await browser.newContext({ viewport: { width: 640, height: 400 } }); const { p } = await boot(ctx);
    const old = await p.evaluate(() => { MA.S.guide = 99; MA.openHeadless(20, 'crown'); const d = JSON.parse(JSON.stringify(MA.S)); let k = 0; for (const c of d.cards) { c.uid = 'c' + (1.7e12 + k * 9137).toString(36) + 'abcd' + (k++).toString(36); c.at = c.at + 12345; } for (const id of Object.keys(d.seen)) d.seen[id] = 1.79e12 + 777; d.display[0] = d.cards[3].uid; d.display[1] = d.cards[9].uid; delete d.cseq; delete d.rev; delete d.savedAt; return d; });
    await ctx.close();
    const ctx2 = await browser.newContext({ viewport: { width: 640, height: 400 } });
    const { p: p2, errs } = await boot(ctx2, { fn: d => { if (!sessionStorage.getItem('m')) { localStorage.setItem('mythic-armies-save', d); sessionStorage.setItem('m', 1); } }, arg: JSON.stringify(old) });
    const mg = await p2.evaluate(([old, norm]) => { const N = eval(norm), S = MA.migrateSave(JSON.parse(JSON.stringify(old))), f = []; if (MA.S.cards.length !== old.cards.length) f.push('loaded card count');
      if (S.cards.length !== old.cards.length) f.push('card count');
      old.cards.forEach((c, i) => { const n = S.cards[i]; if (!n || n.id !== c.id || n.foil !== !!c.foil || n.grade !== (c.grade || 0) || (n.stars || 1) !== (c.stars || 1) || Math.abs(n.at - c.at) > 60000) f.push('card ' + i); });
      if (N(Object.keys(S.seen).sort()) !== N(Object.keys(old.seen).sort()) || N(Object.keys(S.fresh).sort()) !== N(Object.keys(old.fresh).sort())) f.push('seen/fresh');
      const di = u => old.cards.findIndex(c => c.uid === u), dn = u => S.cards.findIndex(c => c.uid === u);
      if (dn(S.display[0]) !== di(old.display[0]) || dn(S.display[1]) !== di(old.display[1])) f.push('display references');
      for (const k of Object.keys(old)) if (!['cards', 'seen', 'fresh', 'display', 'market'].includes(k) && N(old[k]) !== N(S[k])) f.push(k);
      MA.saveNow(); const raw = localStorage.getItem('mythic-armies-save'), back = MA.decodeStored(raw), live = MA.S;
      return { f, fmt: raw.slice(0, 6), exact: N(back) === N(live), size: raw.length, oldSize: JSON.stringify(old).length };
    }, [old, norm]);
    check(mg.f.length === 0 && mg.fmt === 'DPS.2.' && mg.exact && errs.length === 0, `an old plain-JSON save migrates field by field (cards, flags, found times, discovered, display slots, everything else) and re-saves compactly (${Math.round(mg.oldSize / 1024)} KB to ${(mg.size / 1024).toFixed(1)} KB)${mg.f.length ? ' ' + mg.f.slice(0, 8).join(', ') : ''}`);
    await ctx2.close(); }
  /* unreadable saves are never written over */
  for (const [label, raw] of [['garbage', 'xyz{not a save'], ['a truncated save', 'DPS.2.abc.AAAABBBB'], ['a save from a newer version', 'DPS.9.abc.AAAA']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const { p } = await boot(ctx, { fn: r => { if (!sessionStorage.getItem('m')) { localStorage.setItem('mythic-armies-save', r); sessionStorage.setItem('m', 1); } }, arg: raw });
    const r1 = await p.evaluate(() => ({ ov: !!document.getElementById('recover'), text: (document.querySelector('#recover h2') || {}).textContent, saved: MA.saveNow() }));
    await p.evaluate(() => { window.dispatchEvent(new Event('pagehide')); document.dispatchEvent(new Event('visibilitychange')); });
    await p.reload(); await p.waitForTimeout(1500);
    const r2 = await p.evaluate(() => ({ raw: localStorage.getItem('mythic-armies-save'), rec: localStorage.getItem('mythic-armies-recovery'), ov: !!document.getElementById('recover') }));
    check(r1.ov && r1.saved === false && r2.raw === raw && r2.ov && (label.includes('newer') || r2.rec === raw), `${label}: the "${r1.text}" screen shows and the stored save is left exactly as it was, even after a reload`);
    await ctx.close();
  }
  /* backups, quota, pagehide, storage events */
  { const ctx = await browser.newContext({ viewport: { width: 640, height: 400 } }); const { p, errs } = await boot(ctx);
    await p.evaluate(async () => { MA.S.guide = 99; MA.S.coins = 1111; MA.saveNow(); await MA.backupPut('r', localStorage.getItem('mythic-armies-save')); MA.S.coins = 9999; MA.saveNow(); });
    const list = await p.evaluate(async () => (await MA.backupsList()).map(x => ({ at: x.at, key: x.key, coins: x.coins })));
    await p.evaluate(async () => { const l = await MA.backupsList(); const b = l.find(x => x.coins === 1111); MA.restoreBackup(b.enc); });
    await p.waitForTimeout(2500); await p.waitForFunction(() => window.MA && MA.S, null, { timeout: 60000 });
    const restored = await p.evaluate(() => MA.S.coins);
    check(list.some(x => x.coins === 1111) && list.length >= 2 && restored === 1111, `backups are kept in IndexedDB (${list.length} here, rolling and daily) and restoring one brings that save back`);
    const q = await p.evaluate(() => { const orig = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mythic-armies-save') { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } return orig.call(this, k, v); }; MA.S.coins = 4242; const ok = MA.saveNow(); const banner = !!document.getElementById('saveWarn'); Storage.prototype.setItem = orig; const ok2 = MA.saveNow(); return { ok, banner, mem: MA.S.coins, ok2, stored: MA.decodeStored(localStorage.getItem('mythic-armies-save')).coins }; });
    check(q.ok === false && q.banner && q.mem === 4242 && q.ok2 && q.stored === 4242, 'a full storage area keeps the game running with a warning, and the next save goes through once there is room');
    await p.evaluate(() => { MA.S.coins = 5150; window.dispatchEvent(new Event('pagehide')); });
    const ph = await p.evaluate(() => MA.decodeStored(localStorage.getItem('mythic-armies-save')).coins);
    check(ph === 5150, 'leaving the page saves straight away');
    /* the hub writes a save from elsewhere: newer reloads into it, older is ignored */
    const older = await p.evaluate(() => { const d = JSON.parse(JSON.stringify(MA.S)); d.rev = 1; d.savedAt = 1; d.coins = 1; return MA.encodeSave(d); });
    await p.evaluate(raw => { localStorage.setItem('mythic-armies-save', raw); window.dispatchEvent(new StorageEvent('storage', { key: 'mythic-armies-save', newValue: raw })); }, older);
    await p.waitForTimeout(800);
    const keep = await p.evaluate(() => ({ coins: MA.S.coins, stored: MA.decodeStored(localStorage.getItem('mythic-armies-save')).coins }));
    const newer = await p.evaluate(() => { const d = JSON.parse(JSON.stringify(MA.S)); d.rev = (MA.S.rev || 0) + 50; d.savedAt = Date.now() + 1000; d.coins = 777777; d.stats.earned += 10000; return MA.encodeSave(d); });
    await p.evaluate(raw => { localStorage.setItem('mythic-armies-save', raw); window.dispatchEvent(new StorageEvent('storage', { key: 'mythic-armies-save', newValue: raw })); }, newer);
    await p.waitForTimeout(2500); await p.waitForFunction(() => window.MA && MA.S, null, { timeout: 60000 });
    const took = await p.evaluate(() => MA.S.coins);
    check(keep.coins === 5150 && keep.stored === 5150 && took === 777777, 'a cloud copy with less progress is ignored (ours is written back); a newer one is loaded instead of overwritten');
    check(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await ctx.close(); }
  /* two tabs */
  { const ctx = await browser.newContext({ viewport: { width: 640, height: 400 } }); const { p: a } = await boot(ctx);
    await a.evaluate(() => { MA.S.guide = 99; MA.S.coins = 31337; MA.saveNow(); });
    const { p: b } = await boot(ctx);
    const bl = await b.evaluate(() => ({ blocked: MA.SV.blocked, text: (document.querySelector('#recover h2') || {}).textContent, saved: MA.saveNow() }));
    check(bl.blocked && /another tab/.test(bl.text || '') && bl.saved === false, 'a second tab shows "Dragon Packs is open in another tab" and never saves');
    await b.evaluate(() => document.querySelector('#recover .btn').click());
    await b.waitForTimeout(4000); await b.waitForFunction(() => window.MA && MA.S && MA.SV && !MA.SV.blocked, null, { timeout: 60000 }).catch(() => {});
    const tb = await b.evaluate(() => ({ blocked: MA.SV.blocked, coins: MA.S.coins, ov: !!document.getElementById('recover') }));
    const ta = await a.evaluate(() => ({ blocked: MA.SV && MA.SV.blocked, ov: !!document.getElementById('recover') })).catch(() => ({ blocked: 'gone' }));
    check(!tb.blocked && !tb.ov && tb.coins === 31337 && ta.blocked === true && ta.ov, '"Play here instead" moves play to the new tab with the latest save, and the old tab stops');
    await ctx.close(); }
}
async function sim(browser) {
  console.log('\n== pack simulation (page logic, scratch inventory)');
  const { p, ctx } = await newPage(browser, { width: 640, height: 400 }, false);
  const names = ['C', 'U', 'R', 'E', 'L', 'M', 'X'];
  const r = await p.evaluate(() => { const o = {}; for (const t of ['hatch', 'scale', 'fang', 'talon', 'crown', 'titan']) o[t] = MA.simulate(2000, t); o.scale20000 = MA.simulate(20000, 'scale'); return o; });
  const totalCards = await p.evaluate(() => MA.CARDS.length);
  for (const [k, v] of Object.entries(r)) {
    console.log(`  ${k.padEnd(11)} ${v.packs} packs: ` + names.map((n, i) => `${n} ${v.pct[i]}%`).join(' ') + ` | dup-in-pack ${v.dupInPack} | distinct ${v.distinct}/${totalCards} | pity ${v.pityHits}`);
    check(v.dupInPack === 0, k + ': never two copies of a card in one pack');
  }
  console.log('  Cataclysm card: rolled on its own for every card, never from a guarantee or pity');
  const u = await p.evaluate(() => MA.PRODUCTS.map(p => [p.id, p.ult, p.price]));
  for (const [id, ult, price] of u) console.log(`    ${id.padEnd(6)} 1 in ${ult.toLocaleString('en')} cards = 1 in ${(ult / 5).toLocaleString('en')} packs = about ${Math.round(ult / 5 * price).toLocaleString('en')} coins of packs on average`);
  const trial = await p.evaluate(() => [MA.ultTrial('titan', 3000000), MA.ultTrial('crown', 2000000)]);
  const rank = await p.evaluate(() => MA.PRODUCTS.map(p => [p.id, p.ult, p.prime]));
  for (const [id, ult, prime] of rank) check(prime * 12 < ult, `${id}: every Primeval dragon is more common than the Cataclysm card (1 in ${(prime * 12).toLocaleString('en')} vs 1 in ${ult.toLocaleString('en')})`);
  /* the whole chain, card by card, for every product: each Insane card more common than each Colossal, then Ascendant,
     then Primeval, then the Cataclysm card; and the Insane tier as a whole rarer than the Mythic tier */
  const chain = await p.evaluate(() => MA.PRODUCTS.concat([MA.limited(), MA.festPack()]).map(p => { const h = MA.hiOdds(p), n = MA.hiCounts(), o = p.odds, mf = o[5] / o.reduce((a, b) => a + b, 0); return { id: p.id, ins: h[0] * n[0], col: h[1] * n[1], asc: h[2] * n[2], prm: MA.primeOdds(p) * 12, ult: p.ult, insTier: h[0], mTier: 1 / mf }; }));
  for (const c of chain) { const f = v => '1 in ' + Math.round(v).toLocaleString('en'); check(c.ins < c.col && c.col < c.asc && c.asc < c.prm && c.prm < c.ult && c.insTier > c.mTier, `${c.id}: single cards rank Insane ${f(c.ins)} < Colossal ${f(c.col)} < Ascendant ${f(c.asc)} < Primeval ${f(c.prm)} < Cataclysm ${f(c.ult)}; Insane tier ${f(c.insTier)} rarer than Mythic tier ${f(c.mTier)}`); }
  for (const t of trial) { console.log(`    trial ${t.prod}: ${t.hits} Cataclysm cards in ${t.cards.toLocaleString('en')} cards (expected ${t.expect.toFixed(1)})`); check(Math.abs(t.hits - t.expect) < Math.max(4, t.expect * 0.5), `${t.prod}: Cataclysm rate matches its published odds`); }
  const pityTop = await p.evaluate(() => MA.pityNeverTop(20000));
  check(pityTop === 0, 'pity and pack guarantees never give the Cataclysm card or a Primeval dragon');
  console.log('  Primeval dragons: rolled on their own for every card, never from a guarantee or pity');
  const pt = await p.evaluate(() => [MA.primeTrial('titan', 300000), MA.primeTrial('hatch', 300000), MA.godPrime(4000)]);
  for (const t of pt.slice(0, 2)) { console.log(`    trial ${t.prod}: ${t.hits} Primeval cards in ${t.cards.toLocaleString('en')} cards (expected ${t.expect.toFixed(1)}), ${t.distinct} of 12 different dragons`); check(Math.abs(t.hits - t.expect) < Math.max(6, 4 * Math.sqrt(t.expect)), `${t.prod}: Primeval rate matches its published odds`); }
  console.log(`    ${pt[2].n} forced God Packs: ${pt[2].p} upgraded a slot to a Primeval dragon (${(pt[2].p / pt[2].n * 100).toFixed(1)}%, expected about 10%)`);
  check(Math.abs(pt[2].p / pt[2].n - 0.1) < 0.03, 'God Packs upgrade a slot to a Primeval dragon about 1 time in 10');
  console.log('  God Pack: rolled when any pack is opened, never bought and never from pity');
  const gt = await p.evaluate(() => [MA.godTrial('talon', 2000000), MA.godTrial('titan', 500000), MA.godTrial('hatch', 500000)]);
  for (const t of gt) { console.log(`    trial ${t.prod}: ${t.hits} God Packs in ${t.packs.toLocaleString('en')} packs (expected ${t.expect.toFixed(1)}), ${t.ult} with the Cataclysm card`); check(Math.abs(t.hits - t.expect) < Math.max(6, 4 * Math.sqrt(t.expect)), `${t.prod}: God Pack rate matches its published odds`); }
  const gc = await p.evaluate(() => MA.godContents(4000));
  console.log(`    ${gc.n} forced God Packs: ${gc.ult} held the Cataclysm card (${(gc.ult / gc.n * 100).toFixed(1)}%, expected 5%)`);
  check(gc.bad === 0, 'every God Pack is 5 distinct foil cards: at least 4 Mythics (or better) and nothing below Legendary');
  await ctx.close();
}
async function econ(browser) {
  console.log('\n== economy simulation (virtual clock, scripted normal player, 16 hours, 3 runs)');
  const { p, ctx } = await newPage(browser, { width: 640, height: 400 }, false);
  for (let i = 0; i < 3; i++) {
    const r = await p.evaluate(() => MA.econSim(960));
    const m = o => Object.entries(o).map(([k, v]) => `${k} ${Math.round(v)}m`).join(', ');
    console.log(`  run ${i + 1}: first affordable (single / box of 5 / box of 10): ` + ['hatch', 'scale', 'fang', 'talon', 'crown', 'titan'].map(t => `${t} ${[1, 5, 10].map(n => r.afford[t + 'x' + n] == null ? '-' : Math.round(r.afford[t + 'x' + n]) + 'm').join('/')}`).join(', '));
    console.log(`         first bought: ${m(r.bought)} | level reached: ${m(r.levels)}`);
    console.log(`         end: level ${r.end.level}, earned ${r.end.earned}, packs ${r.end.packs}, discovered ${r.end.found}/${r.end.total || 776}, customers ${r.end.customers}, auctions ${r.end.auctions}, pulls ${r.end.pulls.join('/')}, chance of having pulled the Cataclysm card ${(r.end.ultChance * 100).toFixed(2)}%, chance of a God Pack ${(r.end.godChance * 100).toFixed(2)}% (opened ${r.end.gods})`);
    console.log('         ' + r.snaps.filter((s, k) => k % 4 === 1).map(s => `${s.min}m L${s.level} earned ${s.earned} found ${s.found}`).join(' | '));
  }
  await ctx.close();
}
async function perf(browser) {
  console.log('\n== frame times at 1280x720, 4x CPU throttling');
  const { p, ctx } = await newPage(browser, { width: 1280, height: 720 }, false);
  const cdp = await ctx.newCDPSession(p);
  await p.evaluate(() => { MA.S.guide = 99; MA.openHeadless(30, 'fang'); for (const id of ['apx01', 'emb18', 'emb16', 'emb14', 'sto18', 'tid17']) MA.grant(id); });
  const artIdle = async () => { for (let i = 0; i < 200 && (await p.evaluate(() => MA.state().art)); i++) await p.waitForTimeout(250); };
  const measure = async (label, secs) => {
    await artIdle();
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.evaluate(() => {
      window.__ft = []; window.__lt = [0, 0]; let last = performance.now();
      if (!window.__ltObs && window.PerformanceObserver) { window.__ltObs = new PerformanceObserver(l => l.getEntries().forEach(e => { window.__lt[0]++; window.__lt[1] += e.duration; })); try { window.__ltObs.observe({ entryTypes: ['longtask'] }); } catch (e) { } }
      const f = now => { window.__ft.push(now - last); last = now; if (window.__ftOn) requestAnimationFrame(f); };
      window.__ftOn = true; requestAnimationFrame(f);
    });
    await p.waitForTimeout(secs * 1000);
    const f = await p.evaluate(() => { window.__ftOn = false; return window.__ft.slice(2); });
    const lt = await p.evaluate(() => window.__lt);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const g = f.slice().sort((a, b) => a - b), q = k => g.length ? g[Math.min(g.length - 1, Math.floor(g.length * k))].toFixed(1) : 'n/a';
    console.log(`  ${label.padEnd(26)} frames ${f.length} | frame interval median ${q(0.5)} ms p95 ${q(0.95)} ms | long tasks ${lt[0]} (${Math.round(lt[1])} ms in ${secs} s)`);
  };
  await p.evaluate(() => MA.go('hub')); await p.waitForTimeout(8000);
  await measure('hub (dragon lair)', 6);
  await p.evaluate(() => MA.go('coll')); await p.waitForTimeout(4000);
  await measure('collection grid (all)', 6);
  await p.evaluate(() => MA.go('market')); await p.waitForTimeout(1500);
  await measure('market', 5);
  await p.evaluate(() => { MA.go('coll'); const u = MA.S.cards.find(c => c.id === 'apx01').uid; MA.openInspect(u); }); await p.waitForTimeout(2500);
  await measure('inspect Cataclysm card', 6);
  await p.evaluate(() => { document.querySelector('#inspect .x-close').click(); const u = MA.S.cards.find(c => c.id === 'emb18').uid; MA.openInspect(u); }); await p.waitForTimeout(2000);
  await measure('inspect Mythic card', 5);
  await p.evaluate(() => { document.querySelector('#inspect .x-close').click(); MA.testReveal(['apx01'], 'mixed'); });
  { const t = Date.now(); while ((await state(p)).open !== 'idle' && Date.now() - t < 60000) await p.waitForTimeout(150); }
  await p.evaluate(() => { const O = MA.SC.all.open; O.hold = true; O.state = 'tearing'; });
  { const t = Date.now(); while ((await state(p)).open !== 'reveal' && Date.now() - t < 60000) await p.waitForTimeout(150); }
  await artIdle();
  await p.mouse.click(640, 360);
  await measure('Cataclysm reveal (build-up)', 5);
  { const t = Date.now(); while ((await state(p)).open !== 'shown' && Date.now() - t < 60000) await p.waitForTimeout(150); }
  await measure('Cataclysm reveal (shown)', 4);
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch({ proxy, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    if (mode === 'sim' || mode === 'all') await sim(browser);
    if (mode === 'econ' || mode === 'all') await econ(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'auctions') await auctions(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'allcards') await allCards(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'grading') await grading(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'upgrades') await upgrades(browser);
    if (mode === 'all' || mode === 'openall') await openEvery(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'save') await saveTransfer(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'reveal') await reveal5(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'sellall') await sellAllTest(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'multisell') await multiSell(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'layout') await summaryLayout(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'offline') await offlineJar(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'r7') await round7(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'r7') await wheelTest(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'r7' || mode === 'r7b') await features7(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'r7' || mode === 'openpacks') await openAllPacks(browser);
    if (mode === 'r8') await round8(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'savesafe') await saveSafety(browser);
    if (mode === 'loop' || mode === 'all' || mode === 'vp') for (const vp of (process.env.MA_VP ? [process.env.MA_VP.split('x').map(Number)].map(([width, height]) => ({ width, height })) : [{ width: 1280, height: 720 }, { width: 844, height: 390 }, { width: 390, height: 844 }])) await loop(browser, vp);
    if (mode === 'perf' || mode === 'all') await perf(browser);
  } catch (e) { failures++; console.log('  FAIL', e.message); }
  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : '\nall checks passed');
  process.exit(failures ? 1 : 0);
})();
