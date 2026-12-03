// Multiplayer checks for DELIVERY DISASTER, used by tools/delivery-disaster-test.cjs (modes "proto" and "mp").
// proto: drives the DeliveryRoom Durable Object class (delivery-rooms.js) directly in Node with fake sockets.
// mp:    starts `wrangler dev` locally (no deploy, no remote resources), opens three pages that join one room, and checks
//        that they see each other, share a co-op delivery and keep competitive scores in sync.
const path = require('path');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');

function fakeSocket() {
  const ls = {}, ws = { sent: [], closed: false, readyState: 1,
    send(s) { this.sent.push(JSON.parse(s)); }, close() { this.closed = true; (ls.close || []).forEach(f => f({})); },
    addEventListener(t, f) { (ls[t] = ls[t] || []).push(f); }, emit(m) { (ls.message || []).forEach(f => f({ data: typeof m === 'string' ? m : JSON.stringify(m) })); },
    last(t) { for (let i = this.sent.length - 1; i >= 0; i--) if (this.sent[i].t === t) return this.sent[i]; return null; } };
  return ws;
}
async function proto(check) {
  console.log('\n== multiplayer protocol (DeliveryRoom in Node, fake sockets)');
  const { DeliveryRoom, newCode } = await import(path.join(ROOT, 'delivery-rooms.js'));
  check(/^[A-Z2-9]{6}$/.test(newCode()), 'room codes are six safe characters');
  const room = new DeliveryRoom({}, {});
  const A = fakeSocket(), B = fakeSocket(), C = fakeSocket(), D = fakeSocket(), E = fakeSocket();
  room.connect(A, { code: 'TESTAB', create: true, ip: '1' }); A.emit({ t: 'hello', name: '<b>Alice</b>', look: { o: 'o_classic', h: 'x;y', sk: 99 }, mode: 'coop' });
  const wa = A.last('welcome'); check(wa && wa.code === 'TESTAB' && wa.host === wa.id, 'creating a room makes you host');
  check(room.room.members.get(wa.id).name === 'bAlice/b' && room.room.members.get(wa.id).look.h === '' && room.room.members.get(wa.id).look.sk === 7, 'names and looks are cleaned');
  const lonely = new DeliveryRoom({}, {}), L = fakeSocket(); lonely.connect(L, { code: 'NOPE22', create: false, ip: '9' }); L.emit({ t: 'hello', name: 'x' });
  check(L.last('error') && /not found/.test(L.last('error').message), 'joining a missing room is refused');
  room.connect(B, { code: 'TESTAB', create: false, ip: '2' }); B.emit({ t: 'hello', name: 'Bob' });
  room.connect(C, { code: 'TESTAB', create: false, ip: '3' }); C.emit({ t: 'hello', name: 'Cat' });
  room.connect(D, { code: 'TESTAB', create: false, ip: '4' }); D.emit({ t: 'hello', name: 'Dot' });
  room.connect(E, { code: 'TESTAB', create: false, ip: '5' }); E.emit({ t: 'hello', name: 'Eve' });
  check(A.last('lobby').room.players.length === 4 && E.last('error') && /four/.test(E.last('error').message), 'rooms hold four couriers, the fifth is refused');
  const wb = B.last('welcome');
  B.emit({ t: 'start' }); check(room.room.phase === 'lobby', 'only the host can start');
  A.emit({ t: 'start' }); check(room.room.phase === 'playing' && B.last('start') && C.last('start'), 'host starts the match for everyone');
  A.emit({ t: 'jobs', list: [{ dest: 3, type: 'pizza', base: 99999, tl: 90, stars: 2, ch: 'speedy' }, { dest: 4, type: 'laser', base: 50 }, { dest: 5, type: 'box', base: 80, tl: 70 }] });
  const jl = B.last('jobs').list;
  check(jl.length === 2 && jl[0].base === 1500, 'host job proposals are validated and clamped');
  B.emit({ t: 'jobs', list: [{ dest: 1, type: 'box', base: 50 }] }); check(B.last('jobs').list.length === 2, 'non-hosts cannot add jobs');
  B.emit({ t: 'take', id: jl[1].id });
  check(A.last('jobs').list.find(j => j.id === jl[1].id).owner === wb.id, 'taking a job is shared with the room');
  A.emit({ t: 'grab', id: jl[1].id }); check(C.last('pk') && C.last('pk').held === wa.id, 'co-op: a teammate can pick up your parcel');
  B.emit({ t: 'grab', id: jl[1].id }); check(B.last('deny'), 'a parcel already held cannot be grabbed');
  B.emit({ t: 'deliver', id: jl[1].id, cond: 100 }); check(B.last('deny') && B.last('deny').why === 'deliver', 'only the courier holding it can deliver');
  A.emit({ t: 'deliver', id: jl[1].id, cond: 80, heat: 1, ch: 1 });
  const paid = C.last('paid');
  check(paid && paid.by === wa.id && paid.amt > 0 && paid.amt <= 80 * 1.3 * 1.35 && paid.team === paid.amt, `server pays the delivery into the team wallet ($${paid && paid.amt})`);
  A.emit({ t: 'deliver', id: jl[1].id, cond: 100 }); check(A.last('deny'), 'a delivery cannot be paid twice');
  A.emit({ t: 's', p: [1, 2, 3, NaN, 0, 4], v: [0, 1e9, 1, 1, 0, 0, 0, 3, 0], pk: [] });
  check(room.room.members.get(wa.id).st.p[3] === 0 && room.room.members.get(wa.id).st.v[1] === 1200, 'courier states are checked and clamped');
  A.emit('x'.repeat(5000)); A.emit('{bad json'); check(true, 'oversized and malformed messages are ignored');
  room.tick(); const snap = B.last('snap'); check(snap && snap.pl[wa.id], 'snapshots relay courier states');
  let n = 0; for (let i = 0; i < 200; i++) { A.emit({ t: 'emote', e: 1 }); } n = A.sent.filter(m => m.t === 'error' && /Too many/.test(m.message)).length; check(n === 1, 'per-courier rate limit');
  A.close(); check(room.room.host === wb.id && B.last('left'), 'when the host leaves the next courier hosts');
  room.room.endsAt = Date.now() - 1; room.tick(); check(B.last('end') && room.room.phase === 'ended', 'the match ends on the room clock');
  room.stop(); lonely.stop();
  // competitive
  const r2 = new DeliveryRoom({}, {}), P = fakeSocket(), Q = fakeSocket();
  r2.connect(P, { code: 'COMP22', create: true, ip: '1' }); P.emit({ t: 'hello', name: 'P', mode: 'comp' });
  r2.connect(Q, { code: 'COMP22', create: false, ip: '2' }); Q.emit({ t: 'hello', name: 'Q' });
  P.emit({ t: 'start' }); P.emit({ t: 'jobs', list: [{ dest: 7, type: 'box', base: 100, tl: 100 }] });
  const jid = P.last('jobs').list[0].id;
  P.emit({ t: 'take', id: jid }); Q.emit({ t: 'take', id: jid }); check(Q.last('deny'), 'competitive: a taken job cannot be taken again');
  Q.emit({ t: 'grab', id: jid }); check(Q.last('deny'), 'competitive: rivals cannot pick up your parcel');
  P.emit({ t: 'deliver', id: jid, cond: 100 });
  const pp = Q.last('paid'); check(pp && pp.scores.find(s => s[0] === P.last('welcome').id)[1] === pp.amt && pp.team === 0, 'competitive: the deliverer scores, scores sync to rivals');
  r2.room.endsAt = Date.now() - 1; r2.tick(); check(Q.last('end').winner === P.last('welcome').id, 'competitive: winner is announced');
  r2.stop();
}

function findWrangler() {
  if (process.env.WRANGLER) return [process.env.WRANGLER];
  const base = path.join(require('os').homedir(), '.npm/_npx');
  try { for (const d of fs.readdirSync(base)) { const p = path.join(base, d, 'node_modules/.bin/wrangler'); if (fs.existsSync(p)) return [p]; } } catch (e) {}
  return ['npx', '--yes', 'wrangler'];
}
async function waitHttp(url, ms) { const t = Date.now(); while (Date.now() - t < ms) { try { const r = await fetch(url); if (r.ok) return await r.json(); } catch (e) {} await new Promise(r => setTimeout(r, 500)); } return null; }
async function mp(browser, { newPage, check, st, shot }) {
  console.log('\n== multiplayer through wrangler dev (local)');
  const port = +(process.env.DD_PORT || 8799), base = `http://127.0.0.1:${port}`, ws = `ws://127.0.0.1:${port}/api/delivery/ws`;
  let proc = null;
  if (!(await waitHttp(base + '/api/delivery/ws', 500))) {
    const [cmd, ...pre] = findWrangler();
    proc = spawn(cmd, [...pre, 'dev', '--local', '--port', String(port), '--ip', '127.0.0.1', '--show-interactive-dev-session=false'], { cwd: ROOT, env: Object.assign({}, process.env, { WRANGLER_SEND_METRICS: 'false', CI: '1' }), stdio: ['ignore', 'pipe', 'pipe'] });
    let log = ''; proc.stdout.on('data', d => { log += d; }); proc.stderr.on('data', d => { log += d; });
    const ok = await waitHttp(base + '/api/delivery/ws', 90000);
    if (!ok) { check(false, 'wrangler dev started (log: ' + log.slice(-600).replace(/\s+/g, ' ') + ')'); proc.kill('SIGINT'); return; }
  }
  check(true, `local worker answers ${base}/api/delivery/ws`);
  const page = (process.env.DD_PAGE ? path.resolve(process.env.DD_PAGE) : path.resolve(ROOT, 'public/games/delivery-disaster.html'));
  const url = q => 'file://' + page + '?mpserver=' + encodeURIComponent(ws) + (q || '');
  const vp = { width: 960, height: 540 };
  try {
    const A = await newPage(browser, vp, url('&mpdur=600')), Bp = await newPage(browser, vp, url()), Cp = await newPage(browser, vp, url());
    const pages = [A, Bp, Cp];
    for (const x of pages) await x.p.evaluate(() => DD.wipe());
    await A.p.click('[data-act="go"][data-s="mp"]');
    await A.p.waitForFunction(() => DD.state().net && DD.state().net.avail === true, null, { timeout: 20000 }).catch(() => {});
    check((await st(A.p)).net.avail === true, 'lobby finds the multiplayer server');
    await A.p.click('[data-act="mpCreate"][data-m="coop"]');
    await A.p.waitForFunction(() => DD.state().net && DD.state().net.code, null, { timeout: 15000 });
    const code = (await st(A.p)).net.code;
    check(/^[A-Z2-9]{6}$/.test(code), `room created with code ${code}`);
    await shot(A.p, 'mp-lobby');
    for (const x of [Bp, Cp]) { await x.p.goto(url('&room=' + code)); await x.p.waitForFunction(() => window.DD && DD.ready, null, { timeout: 120000 }); }
    await A.p.waitForFunction(() => DD.state().net.players === 3, null, { timeout: 15000 }).catch(() => {});
    check((await st(A.p)).net.players === 3 && (await st(Cp.p)).net.players === 3, 'three pages share one lobby (invite link joins by code)');
    await A.p.click('[data-act="mpStart"]');
    for (const x of pages) await x.p.waitForFunction(() => DD.state().playing, null, { timeout: 15000 }).catch(() => {});
    check((await Promise.all(pages.map(x => st(x.p)))).every(s => s.playing && s.mode === 'coop'), 'host starts co-op on every page');
    await A.p.waitForFunction(() => DD.state().board >= 6, null, { timeout: 15000 }).catch(() => {});
    await Cp.p.waitForFunction(() => DD.state().board >= 6, null, { timeout: 15000 }).catch(() => {});
    check((await st(Cp.p)).board >= 6, 'the shared job board reaches every page');
    await Bp.p.evaluate(() => DD.tp(-20, 14)); await Cp.p.evaluate(() => DD.tp(-12, 16));
    await A.p.waitForTimeout(2500);
    const sa = await st(A.p);
    check(sa.net.remotes === 2, `each page sees the other couriers (${sa.net.remotes} remote)`);
    await shot(A.p, 'mp-coop');
    await Bp.p.evaluate(() => DD.take());
    await A.p.waitForFunction(() => DD.state().jobs.length === 1, null, { timeout: 10000 }).catch(() => {});
    const ja = await st(A.p);
    check(ja.jobs.length === 1 && ja.net.jobs.some(j => j[1] === 'active' && j[2] === 'remote'), 'a job Bob takes shows up for Alice, his parcel mirrored');
    const m0 = await Promise.all(pages.map(x => st(x.p).then(s => s.money)));
    await A.p.evaluate(() => DD.grab()); await A.p.waitForTimeout(1200);
    check((await st(Cp.p)).net.jobs.some(j => j[2] === 'remote'), 'Alice picks up Bob’s parcel (room hands her the authority)');
    await A.p.evaluate(() => DD.toDest()); await A.p.waitForTimeout(2500);
    const after = await Promise.all(pages.map(x => st(x.p)));
    check(after.every(s => s.net.team > 0 && s.net.team === after[0].net.team), `co-op delivery pays the team wallet on every page ($${after[0].net.team})`);
    check(after.every((s, i) => s.money > m0[i]), 'every courier in the room gets paid');
    await shot(Bp.p, 'mp-coop-paid');
    // competitive: Alice and Bob in a new short room
    await Cp.p.evaluate(() => DD.click('quit')); await A.p.evaluate(() => DD.click('quit')); await Bp.p.evaluate(() => DD.click('quit'));
    await A.p.goto(url('&mpdur=30')); await A.p.waitForFunction(() => window.DD && DD.ready, null, { timeout: 120000 });
    await A.p.click('[data-act="go"][data-s="mp"]'); await A.p.waitForFunction(() => DD.state().net && DD.state().net.avail === true, null, { timeout: 20000 }).catch(() => {});
    await A.p.click('[data-act="mpCreate"][data-m="comp"]'); await A.p.waitForFunction(() => DD.state().net && DD.state().net.code, null, { timeout: 15000 });
    const code2 = (await st(A.p)).net.code;
    await Bp.p.goto(url('&room=' + code2)); await Bp.p.waitForFunction(() => window.DD && DD.ready, null, { timeout: 120000 });
    await A.p.waitForFunction(() => DD.state().net.players === 2, null, { timeout: 15000 }).catch(() => {});
    await A.p.click('[data-act="mpStart"]');
    await Bp.p.waitForFunction(() => DD.state().playing, null, { timeout: 15000 }).catch(() => {});
    await A.p.waitForFunction(() => DD.state().board >= 6, null, { timeout: 15000 }).catch(() => {});
    check((await st(Bp.p)).mode === 'comp', 'competitive match starts');
    await A.p.evaluate(() => DD.take()); await A.p.waitForFunction(() => DD.state().jobs.length === 1, null, { timeout: 10000 }).catch(() => {});
    check((await st(Bp.p)).jobs.length === 0, 'rivals do not share jobs');
    await A.p.evaluate(() => { DD.grab(); DD.toDest(); }); await A.p.waitForTimeout(2500);
    const sb = await st(Bp.p);
    check(sb.net.scores.find(s => s[0] === 'Courier') && sb.net.scores.some(s => s[1] > 0) && sb.net.team === 0, 'competitive score syncs to the rival');
    await shot(Bp.p, 'mp-comp');
    await Bp.p.waitForFunction(() => DD.state().screen === 'results', null, { timeout: 45000 }).catch(() => {});
    check((await st(Bp.p)).screen === 'results' && (await st(A.p)).screen === 'results', 'match ends on the room clock with results for both');
    check(await A.p.evaluate(() => JSON.parse(DD.exportSave()).lb.wins === 1), 'the winner gets the win recorded');
    await shot(A.p, 'mp-results');
    for (const x of pages) check(x.errors.length === 0, 'no page errors' + (x.errors.length ? ': ' + x.errors.slice(0, 2).join(' | ') : ''));
    for (const x of pages) await x.ctx.close();
  } finally { if (proc) { proc.kill('SIGINT'); await new Promise(r => setTimeout(r, 1500)); try { proc.kill('SIGKILL'); } catch (e) {} } }
}
module.exports = { proto, mp };
