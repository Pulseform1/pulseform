// Duelpoint: Prime Meridian's health rings, in a real browser. Only her player sees them; one per living teammate (never a
// rival, never herself); the ring shows the health left (24 segments) in mint, amber or white-on-red; low, the badge
// shows and she is told once (again only after a heal past 45 and a new drop); a fallen teammate's ring goes, and comes
// back with Second Wind; 5v5 shows all four; the menu hides everything.   node tools/duelpoint-rings-check.mjs [url]
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL0 = process.argv[2] || 'file://' + path.resolve('public/games/duelpoint.html');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; });
await p.goto(URL0); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 90000 });
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(500);
let bad = 0; const near = (a, b) => !!a && !!b && [0, 2, 4].every(i => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 2);   // (colours, give or take rounding)
const ok = (c, n, x = '') => { if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + n + (x !== '' ? '  (' + JSON.stringify(x) + ')' : '')); };
const T = (fn, a) => p.evaluate(fn, a), frames = ms => p.waitForTimeout(ms);
// a match of a given size, with me on a given operative; the bots stand still
const match = (size, op) => T(([size, op]) => { const t = GAME.test; if (t.M) t.toMenu(); t.CFG.sites = 1; t.menuPlay(size); t.skipLoad(); t.UI.armory = false; const M = t.M; M.phase = 'live'; M.t = 70; for (const f of M.fs) if (f.bot) f.bot.dummy = true; M.fs[0].op = op; window.__said = []; }, [size, op]);
// what the rings show: for each visible ring, the segments lit, their colour, the badge, and where it stands
const rings = () => T(() => { const K5 = GAME.test.X.kf5, M = GAME.test.M; return K5.vit.map((g, i) => g.visible ? { lit: g.userData.segs.filter(m => m.visible).length, col: g.userData.segs[0].material.color.clone().convertLinearToSRGB().getHexString(), badge: K5.lows[i].visible,
  at: M.fs.filter(f => Math.hypot(f.x - g.position.x, f.z - g.position.z) < .3).map(f => f.key) } : null).filter(Boolean); });
const said = () => T(() => { const s = GAME.test.M.say; return s && s.s; });
const mate = (i = 0) => T(i => { const M = GAME.test.M, P = M.fs[0]; return M.fs.filter(f => f !== P && f.team === P.team)[i].key; }, i);
const setHp = (k, hp) => T(([k, hp]) => { GAME.test.M.byKey[k].hp = hp; }, [k, hp]);

// 1: another operative sees no rings
await match(2, 'vex'); await frames(400); ok((await rings()).length === 0, 'playing another operative: no rings');
// 2: Prime Meridian in a 2v2: one ring, on the teammate (not on her, not on a rival)
await match(2, 'meridian'); await frames(400); let r = await rings(), mk = await mate();
ok(r.length === 1 && r[0].at.includes(mk), 'Meridian in a 2v2: one ring, on the teammate', r);
// 3: the health it shows, and the colour
for (const [hp, lit, col, badge] of [[100, 24, '4fe8b0', false], [61, 15, '4fe8b0', false], [60, 15, 'ffc24a', false], [45, 11, 'ffc24a', false], [31, 8, 'ffc24a', false], [30, 8, 'ffffff', true], [1, 1, 'ffffff', true]]) {
  await setHp(mk, hp); await frames(250); r = (await rings())[0];
  ok(r && r.lit === lit && near(r.col, col) && r.badge === badge && r.at.includes(mk), `health ${hp}: ${lit} of 24 lit, #${col}${badge ? ', badge on' : ''}`, r); }
// 3b: out of the way: a teammate at full health has a faint ring; hurt, it is bright; close up it fades part way
const op = () => T(() => { const g = GAME.test.X.kf5.vit.find(q => q.visible); return g ? +g.userData.segs[0].material.opacity.toFixed(2) : null; });
const away = d => T(([k, d]) => { const t = GAME.test, M = t.M, P = M.fs[0], v = M.byKey[k]; const dx = P.x - v.x, dz = P.z - v.z, L = Math.hypot(dx, dz) || 1; P.x = v.x + dx / L * d; P.z = v.z + dz / L * d; P.y = t.hAt(P.x, P.z); }, [mk, d]);
await away(8); await setHp(mk, 100); await frames(900); const oFull = await op(); await setHp(mk, 60); await frames(900); const oHurt = await op(); await away(1.4); await frames(900); const oNear = await op(); await away(8); await frames(600);
ok(oFull < .2 && oHurt > .8 && oNear < .5, 'full health: faint; hurt: bright; right up close: faded part way', { oFull, oHurt, oNear });
// 4: told once when low; not again while still low; again after a heal past 45 and a new drop
await setHp(mk, 100); await frames(250); await T(() => { GAME.test.M.say = null; }); await setHp(mk, 25); await frames(250); const s1 = await said();
await T(() => { GAME.test.M.say = null; }); await setHp(mk, 15); await frames(250); const s2 = await said();
await setHp(mk, 40); await frames(250); await T(() => { GAME.test.M.say = null; }); await setHp(mk, 20); await frames(250); const s3 = await said();
await setHp(mk, 60); await frames(250); await T(() => { GAME.test.M.say = null; }); await setHp(mk, 20); await frames(250); const s4 = await said();
ok(/IS LOW: 25/.test(s1 || '') && !s2 && !s3 && /IS LOW: 20/.test(s4 || ''), 'told once when low; not again until healed past 45', [s1, s2, s3, s4]);
// 5: a fallen teammate: no ring, no badge; Second Wind brings it back
await T(k => { const t = GAME.test, M = t.M, v = M.byKey[k], foe = M.fs.find(f => f.team !== M.fs[0].team); v.hp = 100; v.sh = 0; t.hurt(v, 400, foe, true); }, mk); await frames(300);
r = await rings(); const badges = await T(() => GAME.test.X.kf5.lows.filter(m => m.visible).length);
ok(r.length === 0 && badges === 0, 'a fallen teammate: their ring and badge are gone', { r, badges });
await T(k => { const t = GAME.test, M = t.M, P = M.fs[0], v = M.byKey[k]; P.x = v.x + 2; P.z = v.z; P.y = t.hAt(P.x, P.z); P.ult = 9; t.ability('x'); }, mk); await frames(300);
r = await rings(); ok(r.length === 1 && r[0].lit === 15 && near(r[0].col, 'ffc24a'), 'brought back with Second Wind (60): the ring is back, amber', r);
// 6: 5v5: four rings, one on each teammate
await match(5, 'meridian'); await frames(400); r = await rings(); const mates = await T(() => { const M = GAME.test.M, P = M.fs[0]; return M.fs.filter(f => f !== P && f.team === P.team).map(f => f.key).sort(); });
ok(r.length === 4 && JSON.stringify(r.map(x => x.at[0]).sort()) === JSON.stringify(mates), '5v5: a ring on each of the four teammates', { r: r.map(x => x.at), mates });
// 7: rivals at low health show nothing
await T(() => { const M = GAME.test.M; for (const f of M.fs) if (f.team !== M.fs[0].team) f.hp = 10; }); await frames(300);
ok((await rings()).length === 4 && (await T(() => GAME.test.X.kf5.lows.filter(m => m.visible).length)) === 0, 'rivals low on health: no rings or badges on them');
// 8: she falls: while she watches a teammate, nothing breaks
await T(() => { const t = GAME.test, M = t.M, P = M.fs[0], foe = M.fs.find(f => f.team !== P.team); P.fsafe = 0; t.hurt(P, 400, foe, true); }); await frames(600);
ok(errs.length === 0, 'Meridian down (watching a teammate): no errors', errs.slice(0, 2));
// 9: back to the menu: everything hidden
await T(() => GAME.test.toMenu()); await frames(400);
ok((await T(() => { const K5 = GAME.test.X.kf5; return K5.vit.filter(g => g.visible).length + K5.lows.filter(m => m.visible).length; })) === 0, 'back to the menu: no rings or badges left behind');
console.log(bad ? `${bad} check(s) failed` : 'all ring checks passed', 'errors', JSON.stringify(errs.slice(0, 3)));
await b.close();
