// Fictional teams and procedurally generated rosters. No real leagues, teams or players.
import { makeRng, hashString } from '../core/rng.js';
import { makeAttributes, overall, POSITIONS, POSITION_ORDER, ARCHETYPES } from './attributes.js';

export const TEAMS = [
  { id: 'harbor', city: 'Harbor City', name: 'Tides', abbr: 'HBR', level: 'pro', primary: '#1d6fd8', secondary: '#f4c430', rating: 66 },
  { id: 'summit', city: 'Summit', name: 'Peaks', abbr: 'SUM', level: 'pro', primary: '#2e8b57', secondary: '#f2f2f2', rating: 64 },
  { id: 'ironvale', city: 'Ironvale', name: 'Forge', abbr: 'IRV', level: 'pro', primary: '#b33a2e', secondary: '#222222', rating: 65 },
  { id: 'desert', city: 'Mesa Verde', name: 'Comets', abbr: 'MVC', level: 'pro', primary: '#e07b1a', secondary: '#4b2a7a', rating: 63 },
  { id: 'northstar', city: 'Northstar', name: 'Wolves', abbr: 'NSW', level: 'pro', primary: '#5b6b7a', secondary: '#0e2a47', rating: 62 },
  { id: 'bayline', city: 'Bayline', name: 'Royals', abbr: 'BAY', level: 'pro', primary: '#6a2c91', secondary: '#e8c547', rating: 64 },
  { id: 'lincoln', city: 'Lincoln Heights', name: 'Lions', abbr: 'LHL', level: 'highschool', primary: '#8a1c2b', secondary: '#f0d58c', rating: 46 },
  { id: 'cedar', city: 'Cedar Falls', name: 'Hawks', abbr: 'CFH', level: 'highschool', primary: '#1f4e9c', secondary: '#ffffff', rating: 45 },
  { id: 'riverside', city: 'Riverside', name: 'Rams', abbr: 'RVR', level: 'highschool', primary: '#2d6a4f', secondary: '#ffffff', rating: 44 },
  { id: 'oakmont', city: 'Oakmont', name: 'Knights', abbr: 'OAK', level: 'highschool', primary: '#3c3c3c', secondary: '#d4af37', rating: 47 },
  { id: 'eastview', city: 'Eastview', name: 'Eagles', abbr: 'EVE', level: 'highschool', primary: '#5b2a86', secondary: '#f2c14e', rating: 48 },
  { id: 'southgate', city: 'Southgate', name: 'Panthers', abbr: 'SGP', level: 'highschool', primary: '#111111', secondary: '#e63946', rating: 49 },
  { id: 'northridge', city: 'Northridge', name: 'Bears', abbr: 'NRB', level: 'highschool', primary: '#7b3f00', secondary: '#f4d35e', rating: 50 },
  { id: 'westbrook', city: 'Westbrook', name: 'State', abbr: 'WSU', level: 'college', primary: '#0b5d3b', secondary: '#d9b44a', rating: 56 },
  { id: 'pacifica', city: 'Pacifica', name: 'Tech', abbr: 'PTU', level: 'college', primary: '#c8102e', secondary: '#0b1f3a', rating: 57 },
  { id: 'redrock', city: 'Red Rock', name: 'Coyotes', abbr: 'RRC', level: 'college', primary: '#b5541c', secondary: '#f6e7cb', rating: 52 },
  { id: 'capital', city: 'Capital City', name: 'Senators', abbr: 'CCS', level: 'college', primary: '#1b3a6b', secondary: '#c0c0c0', rating: 54 },
  { id: 'lakeshore', city: 'Lakeshore', name: 'Mariners', abbr: 'LSU', level: 'college', primary: '#0077b6', secondary: '#ffffff', rating: 59 },
  { id: 'bayou', city: 'Bayou', name: 'Tech Gators', abbr: 'BTG', level: 'college', primary: '#2b9348', secondary: '#f9c74f', rating: 61 },
];
export const teamById = id => TEAMS.find(t => t.id === id) || TEAMS[0];

const FIRST = ['Marcus', 'Jalen', 'Devin', 'Andre', 'Tyrese', 'Caleb', 'Isaiah', 'Malik', 'Jordan', 'Elijah', 'Darius', 'Xavier', 'Miles', 'Trey', 'Noah', 'Cam', 'Luka', 'Mateo', 'Kenji', 'Omar', 'Rafael', 'Theo', 'Dante', 'Quinn', 'Reggie', 'Bryce', 'Silas', 'Amari', 'Nico', 'Zion', 'Owen', 'Jamal', 'Tariq', 'Diego', 'Ezra', 'Kofi'];
const LAST = ['Carter', 'Hayes', 'Brooks', 'Coleman', 'Reed', 'Okafor', 'Silva', 'Novak', 'Bennett', 'Price', 'Moreno', 'Grant', 'Whitaker', 'Ellis', 'Fontaine', 'Kowalski', 'Mensah', 'Tanaka', 'Rivers', 'Dalton', 'Ashford', 'Pryor', 'Vance', 'Holloway', 'Banks', 'Ruiz', 'Sterling', 'Mbeki', 'Lindqvist', 'Abara', 'Castillo', 'Byrne', 'Osei', 'Whitfield', 'Ibarra', 'Calloway'];
const SKINS = ['#f1c9a5', '#e0ac7e', '#c68a5d', '#a26a42', '#7d4e2d', '#5a3720', '#3f2616'];
const HAIR_STYLES = ['buzz', 'short', 'fade', 'afro', 'braids', 'bald', 'curly', 'twists'];
const HAIR_COLORS = ['#141010', '#2b1d14', '#4a3020', '#7a5230', '#c9a15a', '#9c3b1b'];
const ARCH_BY_POS = { PG: ['playmaker', 'sharpshooter', 'slasher', 'lockdown'], SG: ['sharpshooter', 'slasher', 'twoWay', 'lockdown'], SF: ['twoWay', 'slasher', 'sharpshooter', 'lockdown'], PF: ['glassCleaner', 'twoWay', 'rimProtector', 'slasher'], C: ['rimProtector', 'glassCleaner', 'twoWay'] };

export function makeRoster(team, count = 5) {
  const rng = makeRng(hashString(team.id));
  const used = new Set(), roster = [];
  for (let i = 0; i < count; i++) {
    const pos = POSITION_ORDER[i % 5];
    const arch = rng.pick(ARCH_BY_POS[pos]);
    let name; do { name = `${rng.pick(FIRST)} ${rng.pick(LAST)}`; } while (used.has(name)); used.add(name);
    const [h0, h1] = POSITIONS[pos].height;
    const p = {
      id: `${team.id}-${i}`, name, number: rng.int(0, 55), position: pos, archetype: arch, height: +(rng.range(h0, h1)).toFixed(2),
      attrs: makeAttributes(team.rating + rng.range(-3, 5), pos, arch, rng),
      look: { skin: rng.pick(SKINS), hair: rng.pick(HAIR_STYLES), hairColor: rng.pick(HAIR_COLORS), headband: rng.chance(0.15), sleeve: rng.chance(0.2) },
      tend: ARCHETYPES[arch].tend,
    };
    p.ovr = overall(p.attrs, pos);
    roster.push(p);
  }
  // make numbers unique
  const nums = new Set(); for (const p of roster) { while (nums.has(p.number)) p.number = (p.number + 7) % 56; nums.add(p.number); }
  return roster;
}

// For smaller games (1v1..3v3) take the best players, keeping a guard first so someone can handle.
export function pickLineup(roster, size) {
  if (size >= 5) return roster.slice(0, 5);
  const sorted = [...roster].sort((a, b) => b.ovr - a.ovr);
  return sorted.slice(0, size);
}
export const levelRating = { highschool: 46, college: 56, pro: 65 };
