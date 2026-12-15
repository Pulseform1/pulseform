// My Journey: the career. Everyone starts as an unknown high school freshman. Each week you get a few gym workouts
// (limited energy, so grinding isn't the only way up), then a game. Workout scores and game performance raise your
// attributes, with diminishing returns and a ceiling for each level. High school -> college offers (based on your
// recruiting stars) -> college -> the draft (declare once you're ready, forced after senior year) -> the pros.
// Pure data and rules: no DOM, no rendering.
import { clamp } from '../core/math.js';
import { makeRng, hashString } from '../core/rng.js';
import { ATTR_KEYS, ATTRIBUTES, POSITIONS, makeAttributes, overall, dunkReach } from '../data/attributes.js';
import { TEAMS, teamById } from '../data/teams.js';

export const CAREER_VERSION = 1;
export const STAGES = {
  highschool: { label: 'High School', years: 4, games: 6, cap: 75, rules: 'highschool', court: 'lincoln-gym', yearNames: ['Freshman', 'Sophomore', 'Junior', 'Senior'] },
  college: { label: 'College', years: 4, games: 6, cap: 85, rules: 'college', court: 'westbrook-fieldhouse', yearNames: ['Freshman', 'Sophomore', 'Junior', 'Senior'] },
  pro: { label: 'Pro', years: 99, games: 8, cap: 99, rules: 'pro', court: 'harbor-arena', yearNames: null },
};
export const WORKOUTS_PER_WEEK = 3;
const ATTR_NAME = Object.fromEntries(ATTRIBUTES);
export const attrName = k => ATTR_NAME[k] || k;

// The gym. Each drill trains specific attributes (weights add up to 1).
export const DRILLS = {
  shooting: { label: 'Spot shooting', place: 'Court', blurb: 'Five spots, 60 seconds. Shoot from the glowing spot, then move to the next.', trains: { three: 0.4, mid: 0.4, composure: 0.2 } },
  freethrows: { label: 'Free throws', place: 'Court', blurb: 'Ten free throws. Release at the top of the meter.', trains: { ft: 0.75, composure: 0.25 } },
  finishing: { label: 'Finishing at the rim', place: 'Court', blurb: '45 seconds of layups and dunks. Attack the rim, catch the pass, go again.', trains: { layup: 0.45, dunk: 0.3, vertical: 0.25 } },
  cones: { label: 'Dribble cone course', place: 'Court', blurb: 'Dribble through six cones as fast as you can. Moves near a cone earn a bonus.', trains: { handle: 0.45, speed: 0.2, accel: 0.25, pass: 0.1 } },
  weights: { label: 'Weight room', place: 'Weight room', blurb: 'Ten reps. Press Space when the bar is in the green zone.', trains: { strength: 0.35, vertical: 0.3, stamina: 0.35 } },
  defense: { label: 'Defensive slides', place: 'Weight room', blurb: 'React to the coach: press the arrow he points to before time runs out.', trains: { perimD: 0.35, interiorD: 0.2, steal: 0.2, block: 0.1, iq: 0.15 } },
};

export function newCareer(p) {
  const pos = POSITIONS[p.position] ? p.position : 'SG';
  const [h0, h1] = POSITIONS[pos].height;
  const height = clamp(+p.height || (h0 + h1) / 2, h0 - 0.05, h1 + 0.05);
  // an unknown freshman: modest attributes, shaped by position, never great at anything yet
  const rng = makeRng(hashString(p.name + pos));
  const attrs = makeAttributes(36, pos, null, rng);
  for (const k of ATTR_KEYS) attrs[k] = clamp(attrs[k], 25, 55);
  const c = {
    version: CAREER_VERSION,
    player: { id: 'me', name: (p.name || 'Rookie').slice(0, 22), number: clamp(Math.round(+p.number || 0), 0, 99), position: pos, height: +height.toFixed(2),
      look: { skin: p.skin, hair: p.hair, hairColor: p.hairColor, headband: !!p.headband, sleeve: !!p.sleeve }, attrs, archetype: 'twoWay' },
    progress: {}, stage: 'highschool', year: 1, team: 'lincoln', week: 0, energy: WORKOUTS_PER_WEEK,
    schedule: [], record: { w: 0, l: 0 }, season: blankLine(), career: blankLine(), seasons: [],
    stars: 0, offers: [], pending: null, news: [], draft: null, milestones: {}, created: Date.now(),
    settings: { minutes: 3, difficulty: 'pro' },
  };
  c.schedule = makeSchedule(c);
  addNews(c, `${c.player.name}, an unknown freshman, joins the Lincoln Heights Lions.`);
  return c;
}
const blankLine = () => ({ gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, w: 0, l: 0, bestPts: 0 });

export function makeSchedule(c) {
  const st = STAGES[c.stage];
  const pool = TEAMS.filter(t => t.level === c.stage && t.id !== c.team);
  const rng = makeRng(hashString(`${c.stage}${c.year}${c.player.name}`));
  const games = [];
  for (let i = 0; i < st.games; i++) {
    const opp = pool[(i + Math.floor(rng() * pool.length)) % pool.length];
    games.push({ opp: opp.id, home: i % 2 === 0, label: i === st.games - 1 ? (c.stage === 'pro' ? 'Rivalry night' : 'Rivalry game') : null, result: null });
  }
  // the last game of a high school senior season is the state championship; college ends with the national tournament
  if (c.stage === 'highschool' && c.year === 4) games[games.length - 1].label = 'State championship';
  if (c.stage === 'college') games[games.length - 1].label = 'National tournament';
  return games;
}

export const ovr = c => overall(c.player.attrs, c.player.position);
export const yearLabel = c => c.stage === 'pro' ? `Season ${c.year}` : STAGES[c.stage].yearNames[c.year - 1];
export const stageCap = c => STAGES[c.stage].cap;
export const nextGame = c => c.schedule[c.week] || null;
export const canDunkNow = c => c.player.attrs.dunk >= 55 && dunkReach(c.player) >= 3.048 + 0.18;

// Diminishing returns: progress slows as an attribute nears this level's ceiling.
// Fractional progress is kept, so every workout counts even when it doesn't tick a number over.
export function gain(c, key, points) {
  const a = c.player.attrs, cap = stageCap(c);
  if (a[key] >= cap) return 0;
  const room = (cap - a[key]) / (cap - 25);
  c.progress[key] = (c.progress[key] || 0) + points * clamp(room * 1.4, 0.12, 1);
  let up = 0;
  while (c.progress[key] >= 1 && a[key] < cap) { c.progress[key] -= 1; a[key]++; up++; }
  return up;
}
function spread(c, weights, total) {
  const ups = {};
  for (const [k, w] of Object.entries(weights)) { const u = gain(c, k, total * w); if (u) ups[k] = (ups[k] || 0) + u; }
  return ups;
}

// A finished workout. score is 0..1 (how well you did).
export function finishWorkout(c, kind, score) {
  const d = DRILLS[kind]; if (!d || c.energy <= 0) return null;
  c.energy--;
  const before = ovr(c);
  const ups = spread(c, d.trains, 2.5 + 6.5 * clamp(score, 0, 1));
  const r = { kind, score, ups, ovrBefore: before, ovrAfter: ovr(c) };
  c.lastWorkout = r;
  milestoneChecks(c);
  return r;
}

// A finished game: your box score line, the result, your teammate grade (0..100) and whether it was simulated.
export function finishGame(c, line, won, gradeScore, simulated) {
  const g = c.schedule[c.week]; if (!g) return null;
  const opp = teamById(g.opp);
  g.result = { won, my: line.myScore, opp: line.oppScore, pts: line.pts, reb: line.reb, ast: line.ast, sim: !!simulated };
  for (const T of [c.season, c.career]) {
    T.gp++; for (const k of ['pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta']) T[k] += line[k] || 0;
    if (won) T.w++; else T.l++; T.bestPts = Math.max(T.bestPts, line.pts);
  }
  // progress from what you actually did on the floor
  const perf = clamp((gradeScore - 45) / 50, 0, 1);
  const k = simulated ? 0.5 : 1;
  const w = {};
  const add = (key, v) => { w[key] = (w[key] || 0) + v; };
  add('iq', 0.6 + perf); add('composure', 0.4 + perf * 0.6); add('stamina', 0.5);
  add('three', (line.tpa || 0) * 0.25 + (line.tpm || 0) * 0.35);
  add('mid', Math.max(0, (line.fga || 0) - (line.tpa || 0)) * 0.12 + Math.max(0, (line.fgm || 0) - (line.tpm || 0)) * 0.15);
  add('layup', Math.max(0, (line.fgm || 0) - (line.tpm || 0)) * 0.1);
  add('ft', (line.fta || 0) * 0.12);
  add('pass', (line.ast || 0) * 0.35); add('dreb', (line.reb || 0) * 0.2); add('oreb', (line.reb || 0) * 0.08);
  add('steal', (line.stl || 0) * 0.5); add('block', (line.blk || 0) * 0.5); add('perimD', 0.3 + perf * 0.4); add('interiorD', 0.2 + perf * 0.3);
  add('handle', 0.3 - (line.tov || 0) * 0.05);
  const total = Object.values(w).reduce((a, b) => a + Math.max(0, b), 0) || 1;
  const pts = (3 + 5 * perf + (won ? 1.5 : 0)) * k;
  const weights = {}; for (const [key, v] of Object.entries(w)) if (v > 0) weights[key] = v / total;
  const before = ovr(c);
  const ups = spread(c, weights, pts);
  // headlines
  const name = c.player.name, line3 = `${line.pts} pts, ${line.reb} reb, ${line.ast} ast`;
  if (!c.milestones.firstGame) { c.milestones.firstGame = true; addNews(c, `${name} debuts for the ${teamById(c.team).name}: ${line3}.`); }
  else if (line.pts >= 30) addNews(c, `${name} erupts for ${line.pts} against ${opp.city}.`);
  else if (line.pts >= 10 && line.reb >= 10 || line.pts >= 10 && line.ast >= 10) addNews(c, `Double-double: ${name} posts ${line3}.`);
  else if (g.label && won) addNews(c, `${teamById(c.team).name} win the ${g.label.toLowerCase()} behind ${name} (${line3}).`);
  else if (won && line.pts >= 20) addNews(c, `${name} scores ${line.pts} in a win over ${opp.name}.`);
  c.week++; c.energy = WORKOUTS_PER_WEEK;
  const r = { won, line, opp: opp.id, ups, ovrBefore: before, ovrAfter: ovr(c), label: g.label, seasonOver: c.week >= c.schedule.length };
  milestoneChecks(c);
  if (r.seasonOver) endSeason(c);
  c.lastGame = r;
  return r;
}

// Leaving a game early: a loss, no progress.
export function forfeitGame(c) {
  const g = c.schedule[c.week]; if (!g) return null;
  g.result = { won: false, forfeit: true };
  c.season.gp++; c.season.l++; c.career.gp++; c.career.l++;
  c.week++; c.energy = WORKOUTS_PER_WEEK;
  if (c.week >= c.schedule.length) endSeason(c);
  return true;
}

function milestoneChecks(c) {
  if (!c.milestones.canDunk && canDunkNow(c)) { c.milestones.canDunk = true; addNews(c, `${c.player.name} can dunk now. Time to throw one down in a game.`); }
  for (const o of [60, 70, 80, 90]) if (!c.milestones['ovr' + o] && ovr(c) >= o) { c.milestones['ovr' + o] = true; addNews(c, `${c.player.name} reaches ${o} overall.`); }
}

export function recruitingStars(c) {
  const o = ovr(c), ppg = c.season.gp ? c.season.pts / c.season.gp : 0;
  let s = o < 50 ? 1 : o < 56 ? 2 : o < 61 ? 3 : o < 66 ? 4 : 5;
  if (ppg >= 18 && s < 5) s++;
  return s;
}
export function draftProjection(c) {
  const o = ovr(c), ppg = c.season.gp ? c.season.pts / c.season.gp : 0;
  const score = o + ppg * 0.25;
  if (score < 71 || o < 68) return { label: 'Not on draft boards yet', pick: null, ready: false };
  const pick = clamp(Math.round((88 - score) * 3) + 1, 1, 60);
  return { label: pick <= 14 ? `Lottery pick (projected #${pick})` : pick <= 30 ? `First round (projected #${pick})` : `Second round (projected #${pick})`, pick, ready: true };
}

// Season transitions. Decisions that need the player (college choice, declaring) wait in c.pending.
function endSeason(c) {
  const st = STAGES[c.stage];
  c.seasons.push({ stage: c.stage, year: c.year, team: c.team, line: { ...c.season }, ovr: ovr(c) });
  if (c.stage === 'highschool') {
    c.stars = recruitingStars(c);
    addNews(c, `${c.player.name} is now a ${c.stars}-star prospect after the ${yearLabel(c).toLowerCase()} season.`);
    if (c.year >= st.years) {
      c.offers = collegeOffers(c);
      c.pending = { type: 'college' };
      addNews(c, `${c.player.name} has ${c.offers.length} scholarship offer${c.offers.length > 1 ? 's' : ''}.`);
      return;
    }
    c.pending = { type: 'nextYear' };
  } else if (c.stage === 'college') {
    const dp = draftProjection(c);
    if (c.year >= st.years) { c.pending = { type: 'draft', forced: true }; return; }
    c.pending = dp.ready ? { type: 'declare', projection: dp } : { type: 'nextYear' };
  } else c.pending = { type: 'nextYear' };
}
export function collegeOffers(c) {
  const cols = TEAMS.filter(t => t.level === 'college').sort((a, b) => a.rating - b.rating);
  // better colleges only offer to better prospects; the lowest always offers, so the road never ends here
  const maxRating = 51 + c.stars * 2.2;
  const offers = cols.filter(t => t.rating <= maxRating).map(t => t.id);
  return offers.length ? offers : [cols[0].id];
}
export function resolvePending(c, choice) {
  const p = c.pending; if (!p) return;
  if (p.type === 'college') {
    const pick = c.offers.includes(choice) ? choice : c.offers[0];
    c.stage = 'college'; c.year = 1; c.team = pick;
    addNews(c, `${c.player.name} commits to ${teamById(pick).city} ${teamById(pick).name}.`);
  } else if (p.type === 'declare' && choice === 'declare' || p.type === 'draft') {
    runDraft(c); return;
  } else c.year++;
  startSeason(c);
}
function startSeason(c) { c.pending = null; c.week = 0; c.energy = WORKOUTS_PER_WEEK; c.season = blankLine(); c.schedule = makeSchedule(c); }
function runDraft(c) {
  const dp = draftProjection(c);
  const pick = dp.pick || clamp(Math.round((84 - ovr(c)) * 3), 31, 60);
  const pros = TEAMS.filter(t => t.level === 'pro');
  const team = pros[(pick - 1) % pros.length];
  c.draft = { pick, team: team.id, year: c.year, from: c.team };
  c.pending = { type: 'draftNight', pick, team: team.id };
  addNews(c, `With pick #${pick}, the ${team.city} ${team.name} select ${c.player.name}.`);
}
export function finishDraftNight(c) {
  c.stage = 'pro'; c.year = 1; c.team = c.draft.team;
  startSeason(c);
}
function addNews(c, text) { c.news.unshift({ text, stage: c.stage, year: c.year }); c.news = c.news.slice(0, 30); }

// The roster info your player uses in a match.
export function playerInfo(c) {
  const p = c.player;
  return { id: 'me', name: p.name, number: p.number, position: p.position, height: p.height, attrs: { ...p.attrs }, look: { ...p.look },
    archetype: 'twoWay', tend: { shoot3: 0.5, drive: 0.5, pass: 0.6 }, ovr: ovr(c) };
}

export function migrateCareer(c) {
  if (!c || typeof c !== 'object' || !c.player) return null;
  // future: step through versions here
  return c;
}
