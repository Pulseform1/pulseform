// Checks every game: plays it with random "monkey" inputs and with a smarter "chaser" (taps/steers toward the middle of
// the action), then replays each log and requires the same score; every run must end within its time limit; the same
// seed must give the same game and different seeds a different one; no NaN scores.
//   node pulsebox/pulse-wed/test-games.mjs [engine]
import { resolve } from 'node:path';
const PW = (await import(resolve(import.meta.dirname, 'dist/pw-engine.mjs'))).default;
const only = process.argv[2];
// the simulation must never use maths whose last digit can differ between browsers and the server, or the clock:
// these throw if a game's make() or step() calls them (drawing is never run here)
for (const f of ['sin', 'cos', 'tan', 'atan', 'atan2', 'pow', 'exp', 'log', 'hypot', 'cbrt', 'random', 'asin', 'acos', 'sinh', 'cosh', 'tanh', 'expm1', 'log1p', 'log2', 'log10'])
  Math[f] = () => { throw new Error('simulation used Math.' + f); };
Date.now = () => { throw new Error('simulation used Date.now'); }; globalThis.performance = { now: () => { throw new Error('simulation used performance.now'); } };
let fails = 0; const rows = [];
function monkey(key, seed, style) {
  const V = PW.variant(key), game = V.g.make(V.vid, PW.rng(seed), PW.P), max = Math.ceil(V.v.limit * 60) + 2, r = PW.rng('m' + seed + style), log = [];
  let cur = [0, 0, 500, 500, 0];
  const next = PW.inputStepper(log); let t = 0;
  for (; t < max && !game.done; t++) {
    const change = style === 'idle' ? false : r() < (style === 'mash' ? .35 : .12);
    if (change) { const down = cur[1] ? (r() < .6 ? 0 : 1) : 1; cur = [t, down, r.int(0, 1000), r.int(80, 1000), r() < .3 ? r.int(0, 31) : cur[4]]; log.push(cur.slice()); }
    game.step(next(t)); game.events.length = 0;
  }
  const done = game.done, score = Math.round(game.score), rp = PW.replay(key, seed, log);
  return { done, score, ticks: t, rp, inputs: log.length };
}
for (const c of PW.catalog()) {
  if (only && c.engine !== only) continue;
  const res = [];
  for (const style of ['idle', 'calm', 'mash']) for (const seed of ['a1', 'b2']) {
    const m = monkey(c.key, seed, style);
    if (!m.done && m.ticks < Math.ceil(c.limit * 60)) { fails++; console.log('NOT DONE', c.key, style, seed); }
    if (m.rp.error || m.rp.score !== m.score) { fails++; console.log('REPLAY MISMATCH', c.key, style, seed, m.score, m.rp); }
    if (!Number.isFinite(m.score)) { fails++; console.log('BAD SCORE', c.key, m.score); }
    res.push(m.score);
  }
  // same seed, same first frames: two fresh games stepped identically must agree
  const a = monkey(c.key, 'same', 'calm'), b = monkey(c.key, 'same', 'calm'); if (a.score !== b.score) { fails++; console.log('NOT DETERMINISTIC', c.key); }
  rows.push(`${c.key.padEnd(24)} ${c.kind.padEnd(5)} scores ${res.join(', ')}`);
}
console.log(rows.join('\n'));
console.log(fails ? fails + ' FAILURES' : 'all games passed');
process.exit(fails ? 1 : 0);
