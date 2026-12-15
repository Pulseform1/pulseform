// Plays a full AI-vs-AI game headlessly and prints the result (node tools/sim-run.mjs [size] [minutes] [rules])
import { createMatch, stepMatch, DT, boxScore } from '../src/sim/match.js';
import { TEAMS, makeRoster, pickLineup } from '../src/data/teams.js';
import { RULESETS } from '../src/data/rulesets.js';
const size = +(process.argv[2] || 5), minutes = +(process.argv[3] || 3), rules = process.argv[4] || 'pro';
const t0 = TEAMS[0], t1 = TEAMS[2];
const r0 = makeRoster(t0, 8), r1 = makeRoster(t1, 8);
const m = createMatch({ mode: 'quick', rules: RULESETS[rules], periodMinutes: minutes, teams: [{ team: t0, lineup: pickLineup(r0, size), bench: r0.slice(5) }, { team: t1, lineup: pickLineup(r1, size), bench: r1.slice(5) }], userTeam: 0, difficulty: 'pro', seed: +(process.argv[5] || 42) });
m.oobLog = []; m.userId = null; m.autoSwitch = false; m.spectate = true;
const counts = {};
const shots = []; let steps = 0; const start = Date.now();
while (m.phase !== 'final' && steps < 120 * 60 * 60) {
  stepMatch(m, DT); steps++;
  for (const e of m.events) { if (e.type === 'pass') { const w = 'why:' + (m.players.find(p => p.id === e.id)?.ai.why || (m.phase === 'inbound' ? 'inb' : '?')); counts[w] = (counts[w] || 0) + 1; m.players.find(p => p.id === e.id).ai.why = null; } counts[e.type] = (counts[e.type] || 0) + 1; if (['violation', 'foul'].includes(e.type)) counts[e.label] = (counts[e.label] || 0) + 1; }
  for (const e of m.events) if (e.type === 'shotRelease' && e.shotType !== 'freethrow') { shots.push(e); }
  m.events.length = 0;
}
console.log(`phase=${m.phase} period=${m.period} simTime=${(steps / 120 / 60).toFixed(1)}min wall=${Date.now() - start}ms`);
console.log(`score ${m.teams[0].info.abbr} ${m.teams[0].score} - ${m.teams[1].score} ${m.teams[1].info.abbr}`);
for (const t of [0, 1]) { const b = boxScore(m, t); const tot = b.reduce((a, p) => { for (const k of ['pts', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'reb', 'ast', 'stl', 'blk', 'tov', 'pf']) a[k] = (a[k] || 0) + p[k]; return a; }, {}); console.log(t, JSON.stringify(tot)); }
console.log(counts);
if (process.env.SHOTS) { const by = {}; for (const e of shots) { const k = e.shotType + (e.pts === 3 ? '3' : ''); by[k] = by[k] || { n: 0, ch: 0, tm: {}, con: {} }; by[k].n++; by[k].ch += e.chance; by[k].tm[e.timing] = (by[k].tm[e.timing] || 0) + 1; by[k].con[e.contest] = (by[k].con[e.contest] || 0) + 1; } for (const k in by) console.log(k, by[k].n, (by[k].ch / by[k].n).toFixed(2), JSON.stringify(by[k].tm), JSON.stringify(by[k].con)); }
if (process.env.OOB) console.log(m.oobLog);
