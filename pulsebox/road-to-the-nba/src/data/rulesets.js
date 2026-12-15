// Court geometry (meters) and rules for each level of play. x runs along the court length, z across it, y up.
export const COURT = {
  length: 28.65, width: 15.24, halfL: 14.325, halfW: 7.62,
  rimHeight: 3.048, rimRadius: 0.2286, rimTube: 0.012, ballRadius: 0.12,
  boardFromBaseline: 1.22, boardWidth: 1.83, boardHeight: 1.07, boardBottom: 2.9, boardThick: 0.05,
  centerCircle: 1.83,
};
COURT.boardX = COURT.halfL - COURT.boardFromBaseline;           // front face of the backboard
COURT.rimX = COURT.boardX - 0.151 - COURT.rimRadius;             // rim center
COURT.ftFromBoard = 4.57;

// periods: count and minutes; shotClock seconds (0 = none); threeArc radius and corner distance from the rim center
export const RULESETS = {
  highschool: {
    id: 'highschool', name: 'High School', periods: 4, periodName: 'Q', periodMinutes: 8, otMinutes: 4,
    shotClock: 35, offReboundReset: 35, threeArc: 6.02, threeCorner: 6.02, laneWidth: 3.66,
    foulOut: 5, bonusAt: 5, bonusPerHalf: false, backcourtSeconds: 10, threeSeconds: true, defThreeSeconds: false,
  },
  college: {
    id: 'college', name: 'College', periods: 2, periodName: 'H', periodMinutes: 20, otMinutes: 5,
    shotClock: 30, offReboundReset: 20, threeArc: 6.75, threeCorner: 6.6, laneWidth: 3.66,
    foulOut: 5, bonusAt: 7, bonusPerHalf: true, backcourtSeconds: 10, threeSeconds: true, defThreeSeconds: false,
  },
  pro: {
    id: 'pro', name: 'Pro', periods: 4, periodName: 'Q', periodMinutes: 12, otMinutes: 5,
    shotClock: 24, offReboundReset: 14, threeArc: 7.24, threeCorner: 6.71, laneWidth: 4.88,
    foulOut: 6, bonusAt: 5, bonusPerHalf: false, backcourtSeconds: 8, threeSeconds: true, defThreeSeconds: true,
  },
  // optional beginner setting: no fouls except obvious shooting fouls, no backcourt / 3-second / shot clock violations
  beginner: {
    id: 'beginner', name: 'Beginner (simplified)', periods: 4, periodName: 'Q', periodMinutes: 5, otMinutes: 2,
    shotClock: 0, offReboundReset: 0, threeArc: 6.75, threeCorner: 6.6, laneWidth: 4.88,
    foulOut: 99, bonusAt: 99, bonusPerHalf: false, backcourtSeconds: 0, threeSeconds: false, defThreeSeconds: false, simplified: true,
  },
};

// Is a floor point (x,z) beyond the three-point line of the basket at rimX (sign = which end)?
export function isThree(rules, x, z, rimX) {
  const dx = x - rimX, d = Math.hypot(dx, z);
  const cornerZ = rules.threeCorner;
  // corners: straight lines at |z| = cornerZ until they meet the arc
  const arcMeet = Math.sqrt(Math.max(0, rules.threeArc ** 2 - cornerZ ** 2));
  const towardCenter = Math.sign(-rimX) * dx; // >0 means further from the baseline than the rim
  if (towardCenter < arcMeet && rules.threeCorner < rules.threeArc) return Math.abs(z) > cornerZ;
  return d > rules.threeArc;
}
