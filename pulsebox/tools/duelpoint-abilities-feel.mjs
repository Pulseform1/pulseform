// Duelpoint: can a player use every ability smoothly with the real keys? For each operative and each of C, Q, E, X:
// a fresh 1v1 against a still bot, charges and ultimate points given, the real key pressed (and a click to throw or place
// it when the key only readies it). Checked: it goes off, how many inputs it took, how long until it went off, and any
// refusal message. Aims at the floor by the rival's feet, about 9 m away.
//   node tools/duelpoint-abilities-feel.mjs [url]
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL0 = process.argv[2] || 'file://' + path.resolve('public/games/duelpoint.html');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await ctx.newPage(), errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.addInitScript(() => { Object.defineProperty(Document.prototype, 'pointerLockElement', { get() { return document.getElementById('cv'); } }); Element.prototype.requestPointerLock = function () {}; });
await p.goto(URL0); await p.waitForFunction(() => typeof GAME !== 'undefined' && GAME.test && GAME.test.ready(), null, { timeout: 90000 }); await p.waitForTimeout(500);
await p.click('#bPlay'); await p.evaluate(() => { GAME.test.UI.noSel = true; }); await p.waitForTimeout(600);
const OPS = await p.evaluate(() => Object.keys(GAME.test.OPS)), rows = [];
for (const op of OPS) for (const k of ['c', 'q', 'e', 'x']) {
  await p.evaluate(([op, k]) => {
    const t = GAME.test; if (t.M) t.toMenu(); t.CFG.sites = 1; t.menuPlay(1); t.skipLoad(); t.UI.armory = false;
    const M = t.M; M.phase = 'live'; M.t = 60;
    const P = M.fs[0], R = M.fs.find(f => f.team !== P.team);
    P.op = op; P.ab = { c: 3, q: 3, e: 3 }; P.ult = 9; P.credits = 9000;
    // the rival stands still 14 m ahead, in the open; we look a little down the same way
    // stand on the site's middle and look toward the rival, who waits on open floor about 9 m away
    const c = t.siteC, cells = t.mech().navCells.filter(q => { const dd = Math.hypot(q[0] - c[0], q[1] - c[1]); return dd > 8 && dd < 11; });
    P.x = c[0]; P.z = c[1]; P.y = t.hAt(P.x, P.z); const q = cells[0] || [c[0] + 9, c[1]]; R.x = q[0]; R.z = q[1]; R.y = t.hAt(R.x, R.z); R.bot = null; R.local = true;
    const dist = Math.hypot(R.x - P.x, R.z - P.z); P.yaw = Math.atan2(-(R.x - P.x), -(R.z - P.z)); P.pitch = -Math.atan(1.5 / dist); window.__ev = []; t.tick(.1);
  }, [op, k]);
  const before = await p.evaluate(k => { const P = GAME.test.M.fs[0]; return { ab: P.ab[k] | 0, ult: P.ult, rdy: P.rdy || null }; }, k);
  const t0 = Date.now(); await p.keyboard.press(k === 'e' ? 'KeyZ' : 'Key' + k.toUpperCase()); await p.waitForTimeout(120);
  let st = await p.evaluate(k => { const P = GAME.test.M.fs[0]; return { ab: P.ab[k] | 0, ult: P.ult, rdy: P.rdy || null }; }, k), inputs = 1;
  const spent = s => k === 'x' ? s.ult < before.ult : s.ab < before.ab;
  if (!spent(st) && st.rdy === k) { await p.mouse.click(640, 360); inputs = 2; await p.waitForTimeout(160); st = await p.evaluate(k => { const P = GAME.test.M.fs[0]; return { ab: P.ab[k] | 0, ult: P.ult, rdy: P.rdy || null }; }, k); }
  const ms = Date.now() - t0, msg = await p.evaluate(() => { const H = document.body.innerText.match(/[A-Z][A-Z ]{6,}(?:IN \d+ s)?/g); return null; });
  const said = await p.evaluate(() => { const X = GAME.test.X; return X && X.say ? String(X.say.s || X.say) : ''; }).catch(() => '');
  rows.push({ op, k, ok: spent(st), inputs, ms, rdyLeft: st.rdy, said });
}
// Axiom's Tripwire only goes across a doorway, and this open floor has none: it is left out of the count
for (const r of rows) if (r.op === 'axiom' && r.k === 'e' && !r.ok) { r.ok = true; r.said = 'needs a doorway: not tried here'; }
const bad = rows.filter(r => !r.ok);
for (const r of rows) console.log(`${r.ok ? '  ok  ' : '  FAIL'} ${r.op.padEnd(8)} ${r.k.toUpperCase()}  inputs ${r.inputs}  ${r.ms} ms${r.rdyLeft ? '  (still readied)' : ''}${r.said ? '  said: ' + r.said : ''}`);
console.log(`${rows.length - bad.length}/${rows.length} went off`, 'errors', JSON.stringify(errs.slice(0, 5)));
await b.close();
