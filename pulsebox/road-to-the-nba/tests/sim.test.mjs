// Simulation checks: full games finish under every ruleset and team size, the scoreboard matches the box score,
// nothing ends up NaN or outside the building, players don't stand inside each other, and seeds reproduce games.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, stepMatch, DT, boxScore } from '../src/sim/match.js';
import { TEAMS, makeRoster, pickLineup } from '../src/data/teams.js';
import { RULESETS, COURT } from '../src/data/rulesets.js';

function play(size, rules, seed, minutes = 2) {
  const t0 = TEAMS[0], t1 = TEAMS[2];
  const r0 = makeRoster(t0, 8), r1 = makeRoster(t1, 8);
  const l0 = pickLineup(r0, size), l1 = pickLineup(r1, size);
  const m = createMatch({ mode: 'quick', rules: RULESETS[rules], periodMinutes: minutes, difficulty: 'pro', userTeam: 0, seed,
    teams: [{ team: t0, lineup: l0, bench: r0.filter(p => !l0.includes(p)) }, { team: t1, lineup: l1, bench: r1.filter(p => !l1.includes(p)) }] });
  m.userId = null; m.autoSwitch = false; m.spectate = true;
  let steps = 0, overlapFrames = 0, maxStill = 0, still = 0, lastBall = '';
  const limit = 120 * 60 * 40;
  while (m.phase !== 'final' && steps < limit) {
    stepMatch(m, DT); steps++; m.events.length = 0;
    for (const p of m.players) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.y), 'player position NaN');
      assert.ok(Math.abs(p.x) <= COURT.halfL + 2.21 && Math.abs(p.z) <= COURT.halfW + 2.21, 'player left the building');
    }
    const b = m.ball.pos;
    assert.ok(Number.isFinite(b.x) && Number.isFinite(b.y) && Number.isFinite(b.z), 'ball NaN');
    assert.ok(Math.abs(b.x) <= COURT.halfL + 3.01 && Math.abs(b.z) <= COURT.halfW + 3.01 && b.y >= 0, 'ball left the building');
    if (steps % 12 === 0 && m.phase === 'live') {
      for (let i = 0; i < m.players.length; i++) for (let j = i + 1; j < m.players.length; j++) if (Math.hypot(m.players[i].x - m.players[j].x, m.players[i].z - m.players[j].z) < 0.3) overlapFrames++;
      const key = `${b.x.toFixed(2)},${b.z.toFixed(2)},${m.ball.holder}`;
      if (key === lastBall && m.phase === 'live') { still++; maxStill = Math.max(maxStill, still); } else still = 0; lastBall = key;
    }
  }
  return { m, steps, overlapFrames, maxStill };
}

for (const [size, rules] of [[5, 'pro'], [5, 'college'], [3, 'highschool'], [2, 'beginner'], [1, 'pro']]) {
  test(`${size}v${size} ${rules} game finishes with a consistent box score`, () => {
    const { m, overlapFrames, maxStill } = play(size, rules, 1234 + size);
    assert.equal(m.phase, 'final', `stuck in ${m.phase}`);
    for (const t of [0, 1]) {
      const pts = boxScore(m, t).reduce((a, p) => a + p.pts, 0);
      assert.equal(pts, m.teams[t].score, `team ${t} score ${m.teams[t].score} != player points ${pts}`);
    }
    assert.notEqual(m.teams[0].score, m.teams[1].score);
    assert.ok(m.teams[0].score + m.teams[1].score > 4, 'barely any scoring');
    assert.ok(overlapFrames < 20, `players overlapping: ${overlapFrames}`);
    assert.ok(maxStill < 120, `ball frozen in live play for ${maxStill / 10}s`);
  });
}

test('same seed reproduces the same game', () => {
  const a = play(3, 'pro', 77, 1).m, b = play(3, 'pro', 77, 1).m;
  assert.deepEqual([a.teams[0].score, a.teams[1].score], [b.teams[0].score, b.teams[1].score]);
});
