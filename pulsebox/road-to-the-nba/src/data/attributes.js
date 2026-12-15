// The 20 player attributes (25..99) and the five positions.
import { clamp } from '../core/math.js';

export const ATTRIBUTES = [
  ['three', 'Three-Point Shooting'], ['mid', 'Midrange Shooting'], ['ft', 'Free Throws'], ['layup', 'Layups'],
  ['dunk', 'Dunking'], ['vertical', 'Vertical Jump'], ['handle', 'Ball Handling'], ['pass', 'Passing Accuracy'],
  ['speed', 'Speed'], ['accel', 'Acceleration'], ['strength', 'Strength'], ['stamina', 'Stamina'],
  ['perimD', 'Perimeter Defense'], ['interiorD', 'Interior Defense'], ['steal', 'Stealing'], ['block', 'Blocking'],
  ['oreb', 'Offensive Rebounding'], ['dreb', 'Defensive Rebounding'], ['iq', 'Basketball IQ'], ['composure', 'Composure'],
];
export const ATTR_KEYS = ATTRIBUTES.map(a => a[0]);

// Each position shifts the base attributes. Guards handle and shoot; bigs rebound, block and finish.
// Heights in meters. Nothing here is "best": the bonuses trade off against each other.
export const POSITIONS = {
  PG: { name: 'Point Guard', height: [1.83, 1.93], mods: { handle: 10, pass: 10, speed: 8, accel: 8, three: 4, perimD: 3, iq: 5, strength: -8, block: -10, interiorD: -8, oreb: -8, dreb: -6, dunk: -6 } },
  SG: { name: 'Shooting Guard', height: [1.91, 1.98], mods: { three: 8, mid: 8, ft: 5, handle: 4, speed: 5, perimD: 4, steal: 3, strength: -5, block: -8, interiorD: -6, oreb: -6, dreb: -4 } },
  SF: { name: 'Small Forward', height: [1.98, 2.03], mods: { layup: 4, dunk: 4, vertical: 4, perimD: 4, mid: 3, strength: 0 } },
  PF: { name: 'Power Forward', height: [2.03, 2.08], mods: { strength: 7, interiorD: 6, oreb: 6, dreb: 8, dunk: 5, block: 4, handle: -6, speed: -4, three: -6, pass: -3 } },
  C:  { name: 'Center', height: [2.08, 2.18], mods: { strength: 10, interiorD: 10, block: 10, oreb: 9, dreb: 10, dunk: 6, handle: -12, speed: -8, accel: -8, three: -12, mid: -4, ft: -6, perimD: -6 } },
};
export const POSITION_ORDER = ['PG', 'SG', 'SF', 'PF', 'C'];

// Archetypes give AI players personalities (and tendencies the AI reads).
export const ARCHETYPES = {
  sharpshooter: { label: 'Sharpshooter', mods: { three: 12, mid: 8, ft: 8, composure: 4 }, tend: { shoot3: 0.9, drive: 0.3, pass: 0.5 } },
  slasher:      { label: 'Slasher', mods: { layup: 10, dunk: 8, accel: 6, vertical: 6, three: -6 }, tend: { shoot3: 0.2, drive: 0.9, pass: 0.4 } },
  playmaker:    { label: 'Playmaker', mods: { pass: 12, handle: 10, iq: 8 }, tend: { shoot3: 0.4, drive: 0.5, pass: 0.9 } },
  lockdown:     { label: 'Lockdown Defender', mods: { perimD: 12, steal: 8, accel: 4, three: -4 }, tend: { shoot3: 0.4, drive: 0.4, pass: 0.6 } },
  rimProtector: { label: 'Rim Protector', mods: { block: 12, interiorD: 10, dreb: 6, vertical: 4, mid: -6 }, tend: { shoot3: 0.05, drive: 0.5, pass: 0.5 } },
  glassCleaner: { label: 'Glass Cleaner', mods: { oreb: 12, dreb: 12, strength: 6, three: -8 }, tend: { shoot3: 0.05, drive: 0.6, pass: 0.5 } },
  twoWay:       { label: 'Two-Way', mods: { perimD: 6, mid: 6, layup: 4, iq: 4 }, tend: { shoot3: 0.5, drive: 0.5, pass: 0.55 } },
};

export function makeAttributes(base, position, archetype, rng) {
  const a = {};
  const pm = POSITIONS[position].mods, am = ARCHETYPES[archetype]?.mods || {};
  for (const k of ATTR_KEYS) a[k] = Math.round(clamp(base + (pm[k] || 0) + (am[k] || 0) + (rng ? rng.normal() * 4 : 0), 25, 99));
  return a;
}

// overall rating: position-weighted average
const OVR_WEIGHTS = {
  PG: { handle: 2, pass: 2, three: 1.5, speed: 1.2, perimD: 1, iq: 1.5, mid: 1 },
  SG: { three: 2, mid: 1.8, handle: 1, perimD: 1.2, speed: 1, ft: 0.8, layup: 1 },
  SF: { mid: 1.2, three: 1.2, layup: 1.4, perimD: 1.3, dunk: 1, vertical: 0.8, iq: 1 },
  PF: { dreb: 1.6, interiorD: 1.5, strength: 1.2, layup: 1.2, mid: 1, dunk: 1, block: 1 },
  C:  { dreb: 1.8, oreb: 1.2, block: 1.8, interiorD: 1.8, strength: 1.4, dunk: 1.2, layup: 1 },
};
export function overall(attrs, position) {
  const w = OVR_WEIGHTS[position] || {}; let s = 0, n = 0;
  for (const k of ATTR_KEYS) { const wt = w[k] || 0.35; s += attrs[k] * wt; n += wt; }
  return Math.round(s / n);
}

// Can this player physically dunk? Depends on height, vertical and the dunk rating (spec: dunking is earned).
export function dunkReach(p) { return p.height * 1.33 + 0.35 + (p.attrs.vertical - 25) / 74 * 0.6; } // max hand height in a jump (m)
export function canDunk(p, rimHeight = 3.048) { return p.attrs.dunk >= 55 && dunkReach(p) >= rimHeight + 0.18; }
