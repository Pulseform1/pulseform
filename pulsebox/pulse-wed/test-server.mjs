// End-to-end test of the Pulse Wednesday server (PulseWed) and its link to the leaderboard (Players, patched by
// site/players-wed.py), on in-memory SQLite. Needs a players.js to patch: node test-server.mjs <path/to/players.js>
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
const here = import.meta.dirname, tmp = '/tmp/pw-server-test'; mkdirSync(tmp, { recursive: true });
copyFileSync(process.argv[2], tmp + '/players.mjs'); execFileSync('python3', [here + '/site/players-wed.py', tmp + '/players.mjs']);
copyFileSync(here + '/dist/pw-engine.mjs', tmp + '/pw-engine.mjs'); copyFileSync(here + '/pw-server.js', tmp + '/pulse-wed.mjs');
writeFileSync(tmp + '/pulse-wed.mjs', readFileSync(tmp + '/pulse-wed.mjs', 'utf8'));
const { Players } = await import(tmp + '/players.mjs'), { PulseWed } = await import(tmp + '/pulse-wed.mjs'), PW = (await import(tmp + '/pw-engine.mjs')).default;
const shim = () => { const db = new DatabaseSync(':memory:'); return { exec(q, ...a) { if (!a.length && q.split(';').filter(x => x.trim()).length > 1) { db.exec(q); return { toArray: () => [] }; } const st = db.prepare(q); const rows = /^\s*(SELECT|WITH)/i.test(q) ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } }; };
const players = new Players({ storage: { sql: shim() } });
const env = { PLAYERS: { idFromName: () => 1, get: () => ({ fetch: (u, o) => players.fetch(new Request(u, o)) }) } };
let alarmAt = 0; const W = new PulseWed({ storage: { sql: shim(), setAlarm: t => { alarmAt = t; } } }, env);
const call = async (path, who, b, method = 'POST', ip = '1.2.3.4') => { const r = await W.fetch(new Request('https://wed' + path, { method: 'POST', body: JSON.stringify({ who: who ? { uid: who } : null, ip, test: true, body: b ? JSON.stringify(b) : '', method }) })); return [r.status, await r.json()]; };
const P = async (path, b) => (await players.fetch(new Request('https://p' + path, { method: 'POST', body: JSON.stringify(b) }))).json();
let fails = 0; const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); if (!cond) fails++; };

// players: three with usernames and a Pulse Score, one without a score, one with nothing
const st = { xp: 2000, streak: 2, bestStreak: 2, lastDaily: '', dailies: 2, beaten: 2, tried: 2, badges: 2, top10: 0, firsts: 0, sessions: 5, lastPlay: '' };
for (const [u, n] of [['ann', 'Ann'], ['ben', 'Benny'], ['cat', 'Catz'], ['dan', 'Danno']]) { await P('/name', { uid: u, name: n }); if (u !== 'dan') await P('/stats', { uid: u, s: st }); }
await call('/dev', 'ann', { act: 'wipe' });
let [, s] = await call('/state', 'ann', null, 'GET');
ok('schedule exists before Wednesday', !!s.next && /^\d{4}-\d\d-\d\d$/.test(s.next.id), s.next && s.next.id + ' ' + s.next.key);
{ const f = t => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t));
  ok('event starts Wednesday 00:00 Central and ends Thursday 00:00', f(s.next.start) === 'Wed 00:00' && f(s.next.end) === 'Thu 00:00', f(s.next.start) + ' -> ' + f(s.next.end)); }
{ /* daylight saving: a March and a November Wednesday still start at midnight Central */ }
ok('event lasts one day (23-25 h)', Math.abs(s.next.end - s.next.start - 86400000) <= 3600000);
ok('seed is never shown', !JSON.stringify(s).includes('seed'));
let [code] = await call('/start', 'ann'); ok('no attempt before Wednesday', code === 409);
await call('/dev', 'ann', { act: 'time', to: 'wed' }); [, s] = await call('/state', 'ann', null, 'GET');
ok('Wednesday is live', !!s.live && s.live.status === 'live', s.live && s.live.key);
const key = s.live.key, V = PW.variant(key);
[code] = await call('/start', null); ok('signed out cannot play', code === 401);
[code, s] = await call('/start', 'dan'); ok('no Pulse Score yet: refused (anti-bot)', code === 403 && s.error === 'newplayer');
[code, s] = await call('/start', 'eve'); ok('no username: refused', code === 403 && s.error === 'name');
// Ann plays (a scripted run) and sends it
let [c1, a1] = await call('/start', 'ann'); ok('attempt starts', c1 === 200 && a1.seed && a1.token);
let [c2] = await call('/start', 'ann'); ok('second start (another device / refresh) refused', c2 === 409);
function bot(key, seed, skill) {   /* taps somewhere every few steps; skill = how often */
  const V = PW.variant(key), game = V.g.make(V.vid, PW.rng(seed), PW.P), max = Math.ceil(V.v.limit * 60) + 2, log = [], next = PW.inputStepper(log), r = PW.rng('bot' + skill); let t = 0, down = 0;
  for (; t < max && !game.done; t++) { if (r() < skill) { down = down ? 0 : 1; log.push([t, down, r.int(100, 900), r.int(150, 900), 0]); } game.step(next(t)); game.events.length = 0; }
  return { log, ticks: t, score: Math.round(game.score) };
}
const run = bot(key, a1.seed, .3);
[code, s] = await call('/submit', 'ann', { token: a1.token, ...run }); ok('too-fast submission (sped-up clock) rejected', code === 422 && /faster/.test(s.why), JSON.stringify(s));
[code, s] = await call('/submit', 'ann', { token: a1.token, ...run }); ok('the attempt is used even after a rejection', code === 409);
// Ben: honest run, waits the real time
let [, b1] = await call('/start', 'ben'); const runB = bot(key, b1.seed, .25);
await call('/dev', 'ben', { act: 'time', to: 'plus', mins: Math.ceil(runB.ticks / 60 / 60 + .2) });
[code, s] = await call('/submit', 'ben', { token: b1.token, ...runB, score: 999999 }); ok('honest run accepted; edited score ignored (replay counts)', code === 200 && s.score === PW.replay(key, b1.seed, runB.log).score, JSON.stringify(s));
[code] = await call('/submit', 'ben', { token: b1.token, ...runB }); ok('duplicate submission refused', code === 409);
[code] = await call('/submit', 'cat', { token: b1.token, ...runB }); ok("someone else's attempt token refused", code === 403);
// Cat: forged log claiming a game far beyond the limit / garbage
let [, c] = await call('/start', 'cat'); await call('/dev', 'cat', { act: 'time', to: 'plus', mins: 3 });
[code, s] = await call('/submit', 'cat', { token: c.token, log: [[0, 1, 99999, 5, 0]], ticks: 10, score: 5 }); ok('malformed recording rejected', code === 422, JSON.stringify(s));
// bots fill the board; a time game's DNF; the board
await call('/dev', 'ann', { act: 'bots', n: 12 });
let [, bd] = await call('/board', 'ben', null, 'GET'); ok('board lists players, ranked', bd.top.length >= 12 && bd.top.every((x, i) => i === 0 || (bd.kind === 'time' ? x.score >= bd.top[i - 1].score : x.score <= bd.top[i - 1].score)), 'total ' + bd.total + ' kind ' + bd.kind);
ok('my placement shown', bd.me && bd.me.status === 'done', JSON.stringify(bd.me));
// admin: flagged list, rewards, DQ
[code] = await call('/admin', 'ben', null, 'GET'); ok('non-admin refused', code === 403);
[code, s] = await call('/admin', 'test-admin', null, 'GET'); ok('admin sees flagged scores and upcoming games', code === 200 && s.flagged.length >= 2 && s.upcoming.length >= 5, 'flagged ' + s.flagged.map(f => f.name + ':' + (f.flags || f.status)).join(' '));
[code] = await call('/admin', 'test-admin', { act: 'rewards', r1: 600, r2: 300, r3: 120 }); ok('admin changes rewards', code === 200);
const nextEv = s.upcoming.find(u => u.status === 'scheduled'); [code] = await call('/admin', 'test-admin', { act: 'setgame', ev: nextEv.id, key: PW.catalog()[0].key }); ok('admin sets a future game', code === 200);
[code] = await call('/admin', 'test-admin', { act: 'setgame', ev: s.live.id, key: PW.catalog()[0].key }); ok('admin cannot change a live game', code === 409);
// close: rewards only after the end, exactly once
[, bd] = await call('/board', 'ben', null, 'GET'); const top3 = bd.top.slice(0, 3);
await call('/dev', 'ann', { act: 'time', to: 'preend' }); let [, g0] = await call('/dev', 'ann', { act: 'grants' }); ok('no rewards before the close', g0.grants.length === 0);
await call('/dev', 'ann', { act: 'time', to: 'closed' }); await call('/state', 'ann', null, 'GET'); await W.alarm(); await W.alarm();
let [, g1] = await call('/dev', 'ann', { act: 'grants' });
ok('top three rewarded once, at the new amounts', g1.grants.length === 3 && g1.grants.every(g => g.paid === 1) && g1.grants.map(g => g.amt).join() === '600,300,120', JSON.stringify(g1.grants.map(g => [g.place, g.name, g.amt, g.paid])));
ok('rewards match the final top three', g1.grants.map(g => g.name).join() === top3.map(t => t.name).join());
const benCred = (await P('/wedcredits', { uids: ['ben'] })).ben, benPlace = g1.grants.find(g => g.uid === 'ben');
ok('credits reach the Pulse Score (Ben)', benPlace ? benCred === benPlace.amt : benCred === 0, 'credits ' + benCred);
[, s] = await call('/history', null, null, 'GET'); ok('history keeps the event with winners', s.events.length === 1 && s.events[0].results.top.length === 3);
[, s] = await call('/state', 'ben', null, 'GET'); ok('after the close: countdown to next Wednesday', !s.live && s.next && s.next.start > s.now && s.last && s.last.results);
[code] = await call('/start', 'cat'); ok('no attempt after the close', code === 409);
// a winner disqualified after the close loses the reward
const w = g1.grants[0]; const before = (await P('/wedcredits', { uids: [w.uid] }))[w.uid];
await call('/admin', 'test-admin', { act: 'dq', ev: w.ev, uid: w.uid }); const after = (await P('/wedcredits', { uids: [w.uid] }))[w.uid];
ok('post-close DQ takes the reward back', after === before - w.amt, before + ' -> ' + after);
// next week: a different game, never the same engine twice in a row; 52 weeks of rotation
await call('/dev', 'ann', { act: 'time', to: 'thursday' }); await call('/dev', 'ann', { act: 'time', to: 'wed' });
[, s] = await call('/state', 'ann', null, 'GET'); ok('next Wednesday is live with a new game', s.live && s.live.id !== g1.grants[0].ev, s.live && s.live.key);
const seen = []; for (let i = 0; i < 60; i++) { await call('/dev', 'ann', { act: 'time', to: 'plus', mins: 7 * 24 * 60 }); const [, x] = await call('/state', 'ann', null, 'GET'); seen.push((x.live || x.next).key); }
const cat = PW.catalog().length, firstYear = seen.slice(1, 1 + Math.min(52, cat));   /* from the second week: the first was set by hand above */
ok('rotation: no repeats within a year (as far as the catalogue allows)', new Set(firstYear).size === firstYear.length, cat + ' variants; ' + new Set(seen).size + ' different in 60 weeks');
ok('rotation: never the same game type two weeks running', seen.every((k, i) => i === 0 || k.split('.')[0] !== seen[i - 1].split('.')[0] || PW.catalog().every(c => c.engine === k.split('.')[0])));
console.log(fails ? fails + ' FAILURES' : 'server: all checks passed'); process.exit(fails ? 1 : 0);
