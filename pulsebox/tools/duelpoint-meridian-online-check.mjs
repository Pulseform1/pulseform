// Duelpoint online: Prime Meridian with two real players through the room relay. Link, Repair Beam, a Mend Pack taken
// by the friend, and Second Wind bringing the friend back, all agreed on both screens.   node tools/duelpoint-meridian-online-check.mjs [url]
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const O = '.', URL0 = process.argv[2] || 'file://' + path.resolve('public/games/duelpoint.html');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=' + process.env.HTTPS_PROXY] });
const errs = [], ok = (c, n, x = '') => { console.log((c ? '  ok   ' : '  FAIL ') + n + (x !== '' ? '  (' + x + ')' : '')); if (!c) process.exitCode = 1; };
async function open(tag) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + ': ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; try { localStorage.setItem('pbx-mp-name', 'Q' + Math.floor(Math.random() * 90 + 10)); } catch (e) {} });
  await p.goto(URL0, { timeout: 120000 }); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 90000 }); await p.waitForTimeout(600);
  await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(900); return p;
}
const T = (p, fn, a) => p.evaluate(fn, a), wait = ms => new Promise(r => setTimeout(r, ms));
// (Prime Meridian online: run against a page given as the second argument, or the local build)
const H = await open('host'), C = await open('friend');
await T(H, () => { GAME.test.openParty(); MP.create(); }); await H.waitForFunction(() => MP.online(), null, { timeout: 20000 }); const code = await T(H, () => MP.code);
await T(C, c => { GAME.test.openParty(); MP.join(c); }, code); await C.waitForFunction(() => MP.online(), null, { timeout: 20000 }); await wait(2000);
await T(H, () => { const t = GAME.test, id = MP.players().find(p => p.id !== MP.id).id; t.PARTY.set.size = 2; t.PARTY.teams[id] = 0; MP.send({ t: 'lteam', teams: t.PARTY.teams, set: t.PARTY.set }); });
await T(C, () => { GAME.test.PARTY.ready = true; }); await wait(1500); await T(H, () => { MP.start(); }); await wait(3500);
const hostKey = await T(H, () => GAME.test.M.fs[0].key), friendKey = await T(C, () => GAME.test.M.fs[0].key);
// both screens: the host plays Prime Meridian, the round is live, the bots stand still
for (const p of [H, C]) await T(p, hk => { const t = GAME.test, M = t.M; M.allIn = true; t.team().startRound(1); M.loading = false; t.UI.armory = false; M.phase = 'live'; M.t = 70; M.byKey[hk].op = 'meridian'; for (const f of M.fs) if (f.bot) f.bot.dummy = true; }, hostKey);
await wait(800);
// the friend stands 4 m from the host (on the friend's own screen, which runs the friend)
// (an open spot 3 to 6 m away on the same floor, in plain sight of the host)
const spot = await T(H, () => { const t = GAME.test, P = t.M.fs[0], m = t.mech(), ey = P.y + 1.5; const c = m.navCells.filter(q => { const d = Math.hypot(q[0] - P.x, q[1] - P.z); return d > 3 && d < 6 && Math.abs(t.hAt(q[0], q[1]) - P.y) < .2 && m.los(P.x, ey, P.z, q[0], t.hAt(q[0], q[1]) + 1.2, q[1], false) >= d - .3; }); return c[0]; });
await T(C, xz => { const P = GAME.test.M.fs[0]; P.x = xz[0]; P.z = xz[1]; P.y = GAME.test.hAt(P.x, P.z); P.vx = P.vz = 0; }, spot); await wait(1500);
// Link: the host aims at the friend; the friend's screen shows the link
await T(H, fk => { const t = GAME.test, M = t.M, P = M.fs[0], F = M.byKey[fk]; P.ab = { c: 2, q: 1, e: 1 }; P.ult = 9; P.yaw = Math.atan2(-(F.x - P.x), -(F.z - P.z)); P.pitch = -.05; t.ability('q'); }, friendKey); await wait(1200);
await C.waitForFunction(() => GAME.test.M.fs[0].linkT > 0, null, { timeout: 8000 }).catch(() => {});   // (two 3D pages at once run slower than real time: wait on the game, not the clock)
let r = await T(C, () => { const P = GAME.test.M.fs[0]; return { link: +(P.linkT || 0).toFixed(1), by: P.linkBy && P.linkBy.key }; });
ok(r.link > 2 && r.by === hostKey, 'Link: the friend is linked on their own screen', JSON.stringify(r));
// Repair Beam: the friend, hurt, heals on their own screen
await T(C, () => { const P = GAME.test.M.fs[0]; P.hp = 40; P.linkT = 0; }); await T(H, fk => { const t = GAME.test, M = t.M, P = M.fs[0], F = M.byKey[fk]; P.yaw = Math.atan2(-(F.x - P.x), -(F.z - P.z)); t.ability('e'); }, friendKey);
await C.waitForFunction(() => GAME.test.M.fs[0].mendT > 0, null, { timeout: 8000 }).catch(() => {}); await C.waitForFunction(() => !(GAME.test.M.fs[0].mendT > 0), null, { timeout: 40000 }).catch(() => {});
r = await T(C, () => Math.round(GAME.test.M.fs[0].hp)); ok(r >= 95, 'Repair Beam: the friend heals (60 over its 6 s) on their own screen', r);
// Mend Pack: the host lobs one at their own feet; the friend walks onto it: healed, and the pack is gone on both screens
await T(H, () => { const t = GAME.test, P = t.M.fs[0]; P.pitch = -1.3; t.ability('c'); }); await wait(200);
await T(H, () => { const t = GAME.test, P = t.M.fs[0]; t.M.fs[0].rdy === 'c' && t.castReady(P, false); }); await wait(2500);
r = await T(C, () => (GAME.test.M.kit.packs || []).map(q => [q.x, q.z])); const pk = r[0];
ok(!!pk, 'Mend Pack: the pack the host threw lies on the friend\'s screen', JSON.stringify(r));
if (pk) { await T(C, xz => { const P = GAME.test.M.fs[0]; P.hp = 50; P.x = xz[0]; P.z = xz[1]; P.y = GAME.test.hAt(P.x, P.z); }, pk); await wait(1500);
  r = { c: await T(C, () => ({ hp: Math.round(GAME.test.M.fs[0].hp), packs: GAME.test.M.kit.packs.length })), h: await T(H, () => GAME.test.M.kit.packs.length) };
  ok(r.c.hp >= 80 && r.c.packs === 0 && r.h === 0, 'Mend Pack: the friend takes it (+30) and it is gone on both screens', JSON.stringify(r)); }
// the health ring on the host's screen follows the friend's health as their screen reports it
await T(C, () => { GAME.test.M.fs[0].hp = 25; }); await H.waitForFunction(fk => { const K5 = GAME.test.X.kf5; return K5 && K5.vit.some(g => g.visible && g.userData.segs.filter(m => m.visible).length === 6); }, friendKey, { timeout: 15000 }).catch(() => {});
r = await T(H, () => { const K5 = GAME.test.X.kf5; return K5.vit.filter(g => g.visible).map((g, i) => ({ lit: g.userData.segs.filter(m => m.visible).length, badge: K5.lows[i].visible })); });
ok(r.length === 1 && r[0].lit === 6 && r[0].badge, 'online: the host\'s ring on the friend follows their health (25: 6 lit, the badge on)', JSON.stringify(r));
// Second Wind: the friend goes down on their own screen; the host brings them back; both screens agree
await T(C, () => { const t = GAME.test, M = t.M, me = M.fs[0], foe = M.fs.find(f => f.team !== me.team); me.linkT = 0; t.hurt(me, 400, foe, true); }); await wait(1500);
r = await T(H, fk => !GAME.test.M.byKey[fk].alive, friendKey); ok(r, 'the friend goes down: the host sees it');
await T(H, () => { const t = GAME.test; t.M.fs[0].ult = 9; t.ability('x'); }); await wait(1500);
r = { c: await T(C, () => { const P = GAME.test.M.fs[0]; return { alive: P.alive, hp: Math.round(P.hp) }; }), h: await T(H, fk => GAME.test.M.byKey[fk].alive, friendKey) };
ok(r.c.alive && r.c.hp === 60 && r.h, 'Second Wind: the friend is back up on both screens, with 60 health', JSON.stringify(r));
// and the friend can move and shoot again
await T(C, () => { const P = GAME.test.M.fs[0]; P.x += 1; }); await wait(800); r = await T(C, () => GAME.test.fire()); ok(r !== undefined, 'the friend acts again after coming back', String(r));
console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
await b.close();
