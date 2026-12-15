// Teammate grade (F to A+) for the human player. Rewards team basketball, punishes hero ball.
const POINTS = {
  assist: 5, steal: 4, block: 4, charge: 5, reb: 1.5, oreb: 2.5, stop: 3, goodPass: 1.5,
  makeGood: 2.5, makeBad: 0.5, missGood: -0.5, missBad: -3.5, turnover: -4.5, foul: -2.5,
  allowed: -2.5, ignoredOpen: -2, win: 4, loss: 0,
};
export const LETTERS = [[95, 'A+'], [90, 'A'], [85, 'A-'], [80, 'B+'], [75, 'B'], [70, 'B-'], [65, 'C+'], [60, 'C'], [55, 'C-'], [50, 'D+'], [45, 'D'], [40, 'D-'], [-1e9, 'F']];
export function makeGrade() { return { score: 65, history: [] }; }
export function letter(score) { for (const [min, l] of LETTERS) if (score >= min) return l; return 'F'; }
// Only events by the player the human is controlling count (team result counts too).
export function gradeEvent(m, p, kind) {
  if (!m.grade || m.mode === 'practice') return;
  if (p && (p.team !== m.userTeam || p.id !== m.userId)) return;
  if (!p && kind !== 'win' && kind !== 'loss') return;
  const d = POINTS[kind] || 0; if (!d) return;
  const before = letter(m.grade.score);
  m.grade.score = Math.max(20, Math.min(100, m.grade.score + d));
  m.grade.history.push({ kind, d, t: m.time });
  const after = letter(m.grade.score);
  m.events.push({ type: 'grade', kind, d, letter: after, changed: before !== after, t: m.time });
}
