// The shot model: which shot a player is taking, the shot meter timing and the make probability.
// The probability only decides how accurate the release is; the ball then flies physically and the rim decides.
import { clamp } from '../core/math.js';
import { canDunk } from '../data/attributes.js';
import { isThree } from '../data/rulesets.js';

const n = v => (v - 25) / 74; // attribute 25..99 -> 0..1

export const SHOT_TYPES = {
  jumper:   { label: 'Jump shot', peak: 0.56, jump: true, arc: 52 },
  pullup:   { label: 'Pull-up jumper', peak: 0.54, jump: true, arc: 51 },
  catchShoot: { label: 'Catch-and-shoot', peak: 0.5, jump: true, arc: 52 },
  stepback: { label: 'Step-back', peak: 0.58, jump: true, arc: 53 },
  fadeaway: { label: 'Fadeaway', peak: 0.6, jump: true, arc: 55 },
  floater:  { label: 'Floater', peak: 0.42, jump: true, arc: 62 },
  hook:     { label: 'Hook shot', peak: 0.46, jump: true, arc: 58 },
  layup:    { label: 'Layup', peak: 0.44, jump: true, arc: 60 },
  dunk:     { label: 'Dunk', peak: 0.5, jump: true, arc: 0 },
  freethrow:{ label: 'Free throw', peak: 0.62, jump: false, arc: 52 },
};

// Decide the shot type from the situation when the player presses shoot.
export function chooseShotType(p, ctx) {
  const { distToRim, speed, towardRim, recentStepback, recentCatch, sprinting } = ctx;
  if (ctx.freeThrow) return 'freethrow';
  if (distToRim < 2.6 && (speed > 3.0 || distToRim < 1.5) && towardRim > -0.2) {
    if (canDunk(p.info) && (sprinting || distToRim < 1.3) && distToRim < 2.4 && p.stamina > 0.15) return 'dunk';
    return 'layup';
  }
  if ((p.info.position === 'C' || p.info.position === 'PF') && distToRim < 3.2 && speed < 2.5) return 'hook';
  if (distToRim < 4.6 && speed > 3.2 && towardRim > 0.3) return 'floater';
  if (recentStepback) return 'stepback';
  if (towardRim < -0.5 && speed > 1.4 && distToRim < 6.5) return 'fadeaway';
  if (recentCatch) return 'catchShoot';
  if (speed > 2.0) return 'pullup';
  return 'jumper';
}

// Perfect-release window half-width (seconds). Better shooters get a bigger window.
export function releaseWindow(p, type) {
  const rating = type === 'freethrow' ? p.info.attrs.ft : type === 'layup' || type === 'floater' ? p.info.attrs.layup : p.info.attrs.mid;
  return 0.028 + 0.03 * n(rating) + (type === 'layup' ? 0.02 : 0) + (type === 'dunk' ? 0.05 : 0);
}

export function timingGrade(diff, win) {
  const a = Math.abs(diff);
  if (a <= win) return { key: 'perfect', label: 'Perfect release', mult: 1.32 };
  if (a <= win * 2.6) return { key: diff < 0 ? 'slightEarly' : 'slightLate', label: diff < 0 ? 'Slightly early' : 'Slightly late', mult: 0.9 };
  if (a <= win * 5) return { key: diff < 0 ? 'early' : 'late', label: diff < 0 ? 'Early' : 'Late', mult: 0.6 };
  return { key: diff < 0 ? 'veryEarly' : 'veryLate', label: diff < 0 ? 'Very early' : 'Very late', mult: 0.3 };
}

// Base make chance before timing, from shot type, distance and attributes.
export function baseChance(p, type, dist, three, rules) {
  const a = p.info.attrs;
  switch (type) {
    case 'dunk': return clamp(0.82 + 0.16 * n(a.dunk), 0, 0.98);
    case 'layup': return clamp(0.46 + 0.38 * n(a.layup) - Math.max(0, dist - 1.2) * 0.05, 0.2, 0.9);
    case 'floater': return clamp(0.3 + 0.32 * (0.6 * n(a.layup) + 0.4 * n(a.mid)), 0.15, 0.7);
    case 'hook': return clamp(0.34 + 0.32 * (0.5 * n(a.layup) + 0.5 * n(a.strength)), 0.15, 0.72);
    case 'freethrow': return clamp(0.45 + 0.47 * n(a.ft), 0.3, 0.94);
  }
  const r = n(three ? a.three : a.mid);
  let dFactor = clamp(1.12 - 0.055 * Math.max(0, dist - 3), 0.3, 1.12);
  const maxRange = rules.threeArc + 1.6 + 1.2 * r;
  if (dist > maxRange) dFactor *= clamp(1 - (dist - maxRange) * 0.35, 0.03, 1);
  let c = (0.22 + 0.46 * r) * dFactor;
  if (type === 'stepback' || type === 'fadeaway') c *= 0.86 + 0.1 * n(a.handle);
  if (type === 'pullup') c *= 0.9 + 0.08 * n(a.handle);
  if (type === 'catchShoot') c *= 1.06;
  return c;
}

// How contested is this shot? 0 = wide open, 1 = a hand in the face.
export function contestLevel(shooter, defenders, hoop) {
  let best = 0, who = null;
  const tx = hoop.x - shooter.x, tz = hoop.z - shooter.z, tl = Math.hypot(tx, tz) || 1;
  for (const d of defenders) {
    const dx = d.x - shooter.x, dz = d.z - shooter.z, dist = Math.hypot(dx, dz);
    if (dist > 3) continue;
    const front = (dx * tx + dz * tz) / (tl * (dist || 1)); // 1 = between shooter and rim
    let c = clamp(1 - (dist - 0.55) / 1.7, 0, 1) * (0.5 + 0.5 * clamp(front + 0.3, 0, 1));
    const reachDiff = (d.info.height + (d.y || 0) * 1.4) - shooter.info.height - (shooter.y || 0);
    c *= clamp(0.85 + reachDiff * 0.6, 0.5, 1.25);
    const skill = n(Math.max(d.info.attrs.perimD, d.info.attrs.interiorD));
    c *= 0.75 + 0.35 * skill;
    if (d.stance || d.action?.type === 'jump' || d.action?.type === 'contest') c *= 1.15;
    if (d.action?.type === 'stumble') c *= 0.25;
    if (c > best) { best = c; who = d; }
  }
  return { level: clamp(best, 0, 1), by: who };
}

export function contestLabel(level) {
  if (level < 0.12) return 'Wide open';
  if (level < 0.35) return 'Open';
  if (level < 0.6) return 'Contested';
  return 'Heavily contested';
}

// Final probability. ctx: { type, dist, three, timingMult, contest, speed, stamina, stumble, clutch }
export function makeChance(p, rules, ctx) {
  let c = baseChance(p, ctx.type, ctx.dist, ctx.three, rules);
  if (ctx.type !== 'freethrow') {
    const contestWeight = ctx.type === 'dunk' ? 0.3 : ctx.type === 'layup' ? 0.45 : 0.5;
    c *= 1 - ctx.contest * contestWeight;
    if (ctx.type !== 'layup' && ctx.type !== 'dunk' && ctx.type !== 'floater') c *= 1 - clamp((ctx.speed - 1.5) / 6, 0, 0.25) * (1 - 0.5 * n(p.info.attrs.handle));
  }
  c *= ctx.timingMult;
  c *= 0.78 + 0.22 * clamp(ctx.stamina, 0, 1);
  if (ctx.stumble) c *= 0.5;
  if (ctx.clutch) c *= 0.9 + 0.12 * n(p.info.attrs.composure);
  return clamp(c, 0.01, ctx.type === 'dunk' ? 0.98 : 0.95);
}

export function shotPoints(rules, x, z, rimX) { return isThree(rules, x, z, rimX) ? 3 : 2; }
