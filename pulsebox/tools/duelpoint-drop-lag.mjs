// Duelpoint: does anything lag when a player drops in an online match? Two real browsers through the live room relay,
// a party of two against bots. Each page records, per phase: how long the game's own update takes (the work each frame
// does, without the drawing, which software rendering here makes slow), messages sent and received per second, and how
// stale the other human looks (seconds since their last position arrived). Phases: steady play, the friend drops and
// comes back, the host drops and comes back, the friend leaves for good.
//   node tools/duelpoint-drop-lag.mjs
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL0 = 'file://' + path.resolve('public/games/duelpoint.html');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--proxy-server=' + process.env.HTTPS_PROXY] });
const errs = [];
async function open(tag, name) {
  const ctx = await b.newContext({ viewport: { width: 640, height: 360 }, ignoreHTTPSErrors: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(tag + ': ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.addInitScript(n => {
    Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {};
    try { localStorage.setItem('pbx-mp-name', n); } catch (e) {}
    // __mute: the connection goes silent without closing (wifi gone, a tunnel): nothing out, nothing in
    window.__mute = false; window.__L = { up: [], sent: 0, sentB: 0, got: 0 }; const s0 = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { if (__mute) return; __L.sent++; __L.sentB += String(d).length; return s0.call(this, d); };
    const add = WebSocket.prototype.addEventListener; WebSocket.prototype.addEventListener = function (t, f, o) { if (t === 'message') { const g = f; f = e => { if (__mute) return; __L.got++; return g(e); }; } return add.call(this, t, f, o); };
    const on = Object.getOwnPropertyDescriptor(WebSocket.prototype, 'onmessage'); Object.defineProperty(WebSocket.prototype, 'onmessage', { set(f) { on.set.call(this, e => { if (__mute) return; __L.got++; return f(e); }); }, get() { return on.get.call(this); } });
  }, name);
  await p.goto(URL0); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 60000 }); await p.waitForTimeout(600);
  await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; const u = GAME.update; GAME.update = dt => { const t = performance.now(); u(dt); __L.up.push(performance.now() - t); }; }); await p.waitForTimeout(800);
  return p;
}
const T = (p, fn, a) => p.evaluate(fn, a);
const st = p => T(p, () => { const M = GAME.test.M; return M ? { host: M.host, online: MP.online(), rejoining: MP.rejoining, over: M.over ? M.over.why : null, dc: M.fs.filter(f => f.dc).length, gone: M.fs.filter(f => f.gone).length } : null; });
const until = async (p, fn, ms) => { const t0 = Date.now(); for (;;) { const s = await st(p); if ((s && fn(s)) || Date.now() - t0 > ms) return s; await p.waitForTimeout(400); } };
// record a phase on both pages for ms milliseconds
async function phase(name, ms, pages) {
  const start = async p => T(p, () => { __L.up = []; __L.sent = __L.sentB = __L.got = 0; __L.t0 = performance.now(); __L.stale = 0; __L.staleN = 0;
    __L.h0 = GAME.test.M && GAME.test.M.host; __L.dcAt = __L.hostAt = __L.rejAt = null; clearInterval(__L.iv); __L.iv = setInterval(() => { const M = GAME.test.M; if (!M) return; const el = +((performance.now() - __L.t0) / 1000).toFixed(1); if (__L.dcAt == null && M.fs.some(f => f.dc)) __L.dcAt = el; if (__L.hostAt == null && M.host !== __L.h0) __L.hostAt = el; if (__L.rejAt == null && MP.rejoining) __L.rejAt = el; const o = M.fs.find(f => !f.isBot && f.net && !f.gone); if (o && o.snaps && o.snaps.length) { const s = M.time - o.snaps[o.snaps.length - 1].at; __L.stale = Math.max(__L.stale, s); } }, 50); });
  const live = pages.filter(([, p]) => !p.isClosed()); await Promise.all(live.map(([, p]) => start(p))); await new Promise(r => setTimeout(r, ms));
  for (const [tag, p] of live) {
    const r = await T(p, () => { clearInterval(__L.iv); const s = (performance.now() - __L.t0) / 1000, u = __L.up.slice().sort((a, b) => a - b), q = f => u.length ? u[Math.min(u.length - 1, Math.floor(u.length * f))] : 0;
      return { fps: +(u.length / s).toFixed(1), upAvg: +(u.reduce((a, b) => a + b, 0) / Math.max(1, u.length)).toFixed(2), upP95: +q(.95).toFixed(2), upMax: +(u[u.length - 1] || 0).toFixed(1), sentPerS: +(__L.sent / s).toFixed(1), kbPerS: +(__L.sentB / s / 1024).toFixed(1), gotPerS: +(__L.got / s).toFixed(1), otherStaleMax: +__L.stale.toFixed(2), sawDropAt: __L.dcAt, hostChangedAt: __L.hostAt, reconnectingAt: __L.rejAt }; });
    console.log(name.padEnd(34), tag.padEnd(7), JSON.stringify(r));
  }
}
const H = await open('host', 'Hosty'), C = await open('friend', 'Frendo'), P = [['host', H], ['friend', C]];
await T(H, () => { GAME.test.openParty(); MP.create(); }); await H.waitForFunction(() => MP.online(), null, { timeout: 20000 });
const code = await T(H, () => MP.code);
await T(C, c => { GAME.test.openParty(); MP.join(c); }, code); await C.waitForFunction(() => MP.online(), null, { timeout: 20000 });
await H.waitForTimeout(1500); await T(C, () => { GAME.test.PARTY.ready = true; }); await C.waitForTimeout(1200);
await T(H, () => { const id = MP.players().find(p => p.id !== MP.id).id; GAME.test.PARTY.teams[id] = 0; GAME.test.PARTY.set.size = 2; MP.send({ t: 'lteam', teams: GAME.test.PARTY.teams, set: GAME.test.PARTY.set }); }); await H.waitForTimeout(800);
await T(H, () => MP.start()); await H.waitForTimeout(2500);
for (const p of [H, C]) await T(p, () => { const t = GAME.test; t.skipLoad && t.skipLoad(); t.UI.armory = false; t.M.t = .01; });
await H.waitForTimeout(4000);
console.log('in match:', JSON.stringify({ h: await st(H), c: await st(C) }));
await phase('1 steady play', 8000, P);
await T(C, () => MP._drop()); await phase('2 friend dropped (reconnecting)', 6000, P);
await C.waitForFunction(() => MP.online(), null, { timeout: 25000 }).catch(() => {}); await phase('3 friend back', 8000, P);
await T(H, () => MP._drop()); await phase('4 host dropped (friend takes over)', 8000, P);
await H.waitForFunction(() => MP.online(), null, { timeout: 25000 }).catch(() => {}); await until(C, s => s.host, 12000); await phase('5 host back as a player', 8000, P);
// a silent drop: the connection stays open but nothing gets through for 12 s, first the friend's, then the host's
const hostFlags = async () => JSON.stringify({ h: (await st(H)).host, c: (await st(C)).host });
await T(H, () => { __mute = true; }); await phase('6 a player goes silent 12 s', 12000, P); await T(H, () => { __mute = false; }); await phase('7 the player is heard again', 8000, P); console.log('hosts after:', await hostFlags());
await T(C, () => { __mute = true; }); await phase('8 the HOST goes silent 12 s', 12000, P); await T(C, () => { __mute = false; }); await phase('9 the host is heard again', 10000, P); console.log('hosts after:', await hostFlags());
await C.close(); await phase('10 friend gone (waiting for them)', 8000, [['host', H]]);
console.log('ERRORS', JSON.stringify(errs.slice(0, 6))); await b.close();
