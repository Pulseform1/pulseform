// Levels (1 to 500, then optional prestige), achievements and the daily / weekly challenge pool.
import { CATEGORIES } from './items.js';

export const MAX_LEVEL = 500;
export const xpForLevel = L => Math.round(40 + 8 * L + 0.05 * L * L);   // XP needed to go from L to L+1
export const levelReward = L => 20 + 3 * L + (L % 10 === 0 ? 100 + 10 * L : 0);   // coins for reaching level L
export const MAX_PRESTIGE = 5;

const fmt = n => n >= 1e6 ? (n / 1e6) + 'M' : n >= 1000 ? (n / 1000) + 'K' : '' + n;
const ACH = [];
const tiers = (stat, list, title, desc, reward = (v, i) => Math.round(50 + i * i * 60)) =>
  list.forEach((v, i) => ACH.push({ id: `${stat}-${v}`, stat, target: v, name: `${title} ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV'][i] || i + 1}`, desc: v === 1 ? desc.replace('#', '1').replace(/1 ((?:[a-z]+ )?[a-z]+?)s\b/, '1 $1') : desc.replace('#', fmt(v)), reward: reward(v, i) }));
tiers('coinsEarned', [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1e6, 2.5e6, 5e6, 1e7], 'Coin Collector', 'Earn # coins in total.');
tiers('tosses', [1, 10, 50, 100, 250, 500, 1000, 2500, 5000, 10000], 'Robot Tosser', 'Throw Bolt # times.');
tiers('impacts', [10, 50, 100, 500, 1000, 2500, 5000, 10000, 25000, 50000], 'Crash Tester', 'Make Bolt bonk into things # times.');
tiers('bigImpacts', [1, 10, 50, 100, 250, 500, 1000], 'Mega Bonk', 'Land # huge impacts.');
tiers('level', [2, 5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 125, 150, 175, 200, 250, 300, 350, 400, 450, 500], 'Lab Veteran', 'Reach level #.', (v, i) => 100 + v * 20);
tiers('combos', [1, 3, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120], 'Discoverer', 'Discover # combinations.');
tiers('itemsOwned', [1, 3, 5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120], 'Gadget Hoarder', 'Own # pieces of equipment.');
tiers('uniqueUsed', [1, 5, 10, 25, 50, 75, 100, 120], 'Experimenter', 'Try # different pieces of equipment.');
tiers('cosmeticsOwned', [1, 5, 10, 20, 30, 50, 75, 100, 125, 150], 'Fashion Bot', 'Own # cosmetics.');
tiers('labsOwned', [2, 4, 6, 8, 10, 12, 14], 'Lab Tycoon', 'Own # labs.', (v, i) => 300 + i * 500);
tiers('challengesDone', [1, 5, 10, 25, 50, 100, 200], 'Challenger', 'Complete # challenges.');
tiers('playMinutes', [5, 15, 30, 60, 120, 300, 600, 1200], 'Lab Regular', 'Experiment for # minutes.');
tiers('maxHeight', [4, 6, 8], 'Sky High', 'Get Bolt # metres off the floor.');
tiers('maxSpeed', [10, 20, 30], 'Speed Demon', 'Throw Bolt at # metres per second.');
tiers('prestige', [1, 2, 3, 4, 5], 'Prestige', 'Prestige # times.', (v, i) => 5000 * v);
tiers('spawned', [10, 100, 500, 1000, 5000], 'Clutter Maker', 'Drop # objects into the lab.');
for (const c of CATEGORIES) ACH.push({ id: 'cat-' + c.id, stat: 'catComplete:' + c.id, target: 1, name: `${c.name} Collection`, desc: `Own every piece of ${c.name} equipment.`, reward: 1000 });
export const ACHIEVEMENTS = ACH;

// challenge pool. "distinct" challenges count different things (gadgets, cosmetics, labs) instead of a number.
export const CHALLENGE_POOL = [
  { id: 'coins', stat: 'coinsEarned', d: 500, w: 4000, text: n => `Earn ${n} coins` },
  { id: 'combos', stat: 'combos', d: 3, w: 10, text: n => `Discover ${n} combination${n > 1 ? 's' : ''}`, needsCombos: true },
  { id: 'gadgets', distinct: 'item', d: 5, w: 15, text: n => `Experiment with ${n} different gadgets` },
  { id: 'tosses', stat: 'tosses', d: 15, w: 100, text: n => `Throw Bolt ${n} times` },
  { id: 'bonks', stat: 'bigImpacts', d: 5, w: 40, text: n => `Land ${n} huge impacts` },
  { id: 'style', distinct: 'cosmetic', d: 3, w: 8, text: n => `Customize Bolt using ${n} different cosmetics` },
  { id: 'hidden', stat: 'hiddenCombos', d: 1, w: 3, text: n => `Discover ${n} hidden interaction${n > 1 ? 's' : ''}`, needsHidden: true },
  { id: 'zerog', stat: 'zeroGSeconds', d: 30, w: 240, text: n => `Spend ${n} seconds in zero gravity`, needsItem: 'zero-gravity' },
  { id: 'spawn', stat: 'spawned', d: 20, w: 150, text: n => `Drop ${n} objects into the lab` },
  { id: 'impacts', stat: 'impacts', d: 50, w: 400, text: n => `Make Bolt bonk ${n} times` },
  { id: 'labs', distinct: 'lab', d: 2, w: 4, text: n => `Experiment in ${n} different labs`, needsLabs: true },
  { id: 'play', stat: 'playMinutes', d: 10, w: 60, text: n => `Experiment for ${n} minutes` },
];
export const CHALLENGE_REWARD = { daily: 400, weekly: 3000 };
