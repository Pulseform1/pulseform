// My Journey: the road is forced (high school -> college -> draft -> pro), workouts are limited per week,
// progress has diminishing returns and level ceilings, and a career with steady work reaches the pros.
import test from 'node:test';
import assert from 'node:assert/strict';
import { newCareer, finishWorkout, finishGame, resolvePending, finishDraftNight, ovr, nextGame, STAGES, WORKOUTS_PER_WEEK, forfeitGame } from '../src/career/career.js';
import { ATTR_KEYS } from '../src/data/attributes.js';

const me = () => newCareer({ name: 'Test Player', number: 7, position: 'SG', height: 1.95, skin: '#a26a42', hair: 'fade', hairColor: '#141010' });
const line = (pts, won) => ({ pts, reb: 4, ast: 3, stl: 1, blk: 0, tov: 2, fgm: Math.round(pts / 2.4), fga: Math.round(pts / 1.1), tpm: 1, tpa: 4, ftm: 2, fta: 3, myScore: won ? 60 : 50, oppScore: won ? 50 : 60 });

test('everyone starts as a modest high school freshman', () => {
  const c = me();
  assert.equal(c.stage, 'highschool'); assert.equal(c.year, 1); assert.equal(c.team, 'lincoln');
  assert.ok(ovr(c) < 50, `starts too good: ${ovr(c)}`);
  for (const k of ATTR_KEYS) assert.ok(c.player.attrs[k] <= 55);
});

test('workouts are limited each week', () => {
  const c = me();
  for (let i = 0; i < WORKOUTS_PER_WEEK; i++) assert.ok(finishWorkout(c, 'shooting', 1));
  assert.equal(finishWorkout(c, 'shooting', 1), null);
  finishGame(c, line(10, true), true, 70, false);
  assert.equal(c.energy, WORKOUTS_PER_WEEK);
});

test('ratings never pass the level ceiling, and gains shrink near it', () => {
  const c = me();
  c.player.attrs.three = 74;
  for (let i = 0; i < 60; i++) { c.energy = 3; finishWorkout(c, 'shooting', 1); }
  assert.equal(c.player.attrs.three, STAGES.highschool.cap);
});

test('forfeiting counts as a loss with no progress', () => {
  const c = me(); const before = JSON.stringify(c.player.attrs);
  forfeitGame(c);
  assert.equal(c.season.l, 1); assert.equal(JSON.stringify(c.player.attrs), before);
});

test('a hard-working career goes high school -> college -> draft -> pro, in order', () => {
  const c = me(); const path = []; let guard = 0, games = 0;
  while (c.stage !== 'pro' && guard++ < 400) {
    if (c.pending) {
      path.push(c.pending.type);
      if (c.pending.type === 'college') resolvePending(c, c.offers[c.offers.length - 1]);
      else if (c.pending.type === 'declare') resolvePending(c, 'declare');
      else if (c.pending.type === 'draftNight') finishDraftNight(c);
      else resolvePending(c, null);
      continue;
    }
    while (c.energy > 0) finishWorkout(c, ['shooting', 'finishing', 'cones', 'weights', 'defense', 'freethrows'][guard % 6], 0.75);
    const won = games % 3 !== 0; games++;
    finishGame(c, line(8 + Math.min(20, games / 2), won), won, 72, false);
  }
  assert.equal(c.stage, 'pro');
  const firstCollege = path.indexOf('college'), draft = path.indexOf('draftNight');
  assert.ok(firstCollege > 0 && draft > firstCollege, path.join(','));
  assert.ok(games >= 24 + 6, `reached the pros too fast: ${games} games`);
  assert.ok(ovr(c) >= 60, `ended high school/college too weak: ${ovr(c)}`);
  assert.ok(nextGame(c));
  console.log(c.seasons.map(s => s.stage[0] + s.year + ':' + s.ovr).join(' '));
  console.log(`pro after ${games} games, OVR ${ovr(c)}, path ${path.join(' > ')}`);
});
