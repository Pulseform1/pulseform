// Save, cosmetics, challenges and achievements. Everything is earned by playing: no paid items and nothing that helps you win.
const SAVE_KEY = 'mall-mayhem-v1';
const COSMETICS = [
  // outfits: drawn by drawChar from these settings
  { id: 'o_tee', t: 'outfit', name: 'Mall Tee', price: 0 },
  { id: 'o_hoodie', t: 'outfit', name: 'Comfy Hoodie', price: 300 },
  { id: 'o_overalls', t: 'outfit', name: 'Stock Boy Overalls', price: 450 },
  { id: 'o_track', t: 'outfit', name: 'Speedy Tracksuit', price: 600, lvl: 3 },
  { id: 'o_chef', t: 'outfit', name: 'Food Court Chef', price: 800, lvl: 4 },
  { id: 'o_suit', t: 'outfit', name: 'Manager Suit', price: 1200, lvl: 6 },
  { id: 'o_dino', t: 'outfit', name: 'Dino Onesie', price: 1500, lvl: 8 },
  { id: 'o_hero', t: 'outfit', name: 'Super Shopper', price: 2200, lvl: 10 },
  { id: 'o_astro', t: 'outfit', name: 'Space Cadet', price: 3000, lvl: 14 },
  { id: 'o_gold', t: 'outfit', name: 'Golden Receipt', price: 6000, lvl: 20 },
  // hats
  { id: 'h_none', t: 'hat', name: 'No hat', price: 0 },
  { id: 'h_cap', t: 'hat', name: 'Back-to-front Cap', price: 0 },
  { id: 'h_beanie', t: 'hat', name: 'Bobble Beanie', price: 250 },
  { id: 'h_party', t: 'hat', name: 'Party Cone', price: 300 },
  { id: 'h_chef', t: 'hat', name: 'Chef Toque', price: 500, lvl: 3 },
  { id: 'h_cowboy', t: 'hat', name: 'Ten-Gallon', price: 700, lvl: 4 },
  { id: 'h_prop', t: 'hat', name: 'Propeller Cap', price: 900, lvl: 5 },
  { id: 'h_cone', t: 'hat', name: 'Wet Floor Cone', price: 1000, lvl: 7 },
  { id: 'h_bunny', t: 'hat', name: 'Bunny Ears', price: 1200, lvl: 9 },
  { id: 'h_viking', t: 'hat', name: 'Viking Helm', price: 1600, lvl: 11 },
  { id: 'h_tophat', t: 'hat', name: 'Fancy Top Hat', price: 2000, lvl: 13 },
  { id: 'h_crown', t: 'hat', name: 'Mall Crown', price: 4000, lvl: 18 },
  { id: 'h_halo', t: 'hat', name: 'Shopping Saint Halo', price: 0, secret: 1 },
  // accessories
  { id: 'a_none', t: 'acc', name: 'Nothing', price: 0 },
  { id: 'a_shades', t: 'acc', name: 'Cool Shades', price: 300 },
  { id: 'a_stache', t: 'acc', name: 'Fancy Moustache', price: 350 },
  { id: 'a_bow', t: 'acc', name: 'Bow Tie', price: 400, lvl: 2 },
  { id: 'a_bag', t: 'acc', name: 'Shopping Bag', price: 500, lvl: 3 },
  { id: 'a_scarf', t: 'acc', name: 'Long Scarf', price: 700, lvl: 5 },
  { id: 'a_cape', t: 'acc', name: 'Sale Cape', price: 1400, lvl: 9 },
  { id: 'a_balloon', t: 'acc', name: 'Lucky Balloon', price: 1800, lvl: 12 },
  // trails
  { id: 't_none', t: 'trail', name: 'No trail', price: 0 },
  { id: 't_dust', t: 'trail', name: 'Dust Puffs', price: 0 },
  { id: 't_sparkle', t: 'trail', name: 'Sparkles', price: 600, lvl: 2 },
  { id: 't_bubbles', t: 'trail', name: 'Bubbles', price: 800, lvl: 4 },
  { id: 't_receipts', t: 'trail', name: 'Receipt Storm', price: 1000, lvl: 6 },
  { id: 't_notes', t: 'trail', name: 'Music Notes', price: 1200, lvl: 8 },
  { id: 't_fire', t: 'trail', name: 'Hot Deals', price: 2000, lvl: 12 },
  { id: 't_rainbow', t: 'trail', name: 'Rainbow Dash', price: 3500, lvl: 16 },
  // victory poses
  { id: 'v_jump', t: 'victory', name: 'Happy Hops', price: 0 },
  { id: 'v_spin', t: 'victory', name: 'Twirl', price: 500, lvl: 2 },
  { id: 'v_flex', t: 'victory', name: 'Big Flex', price: 900, lvl: 5 },
  { id: 'v_flip', t: 'victory', name: 'Backflip', price: 1500, lvl: 8 },
  { id: 'v_cash', t: 'victory', name: 'Money Rain', price: 2500, lvl: 12 },
  { id: 'v_worm', t: 'victory', name: 'The Worm', price: 3000, lvl: 15 }
];
const COS = Object.fromEntries(COSMETICS.map(c => [c.id, c]));
const SKINS = ['#ffd9b8', '#f5c29a', '#e0a77a', '#c68654', '#9b6440', '#6e4426', '#ffe0ef', '#cfe8ff', '#d6ffd2'];
const BODY_COLS = PLAYER_COLS.concat(['#ffffff', '#2d2a4a', '#ff9ec6', '#7de3ff']);

const CHALLENGES = [
  { id: 'win1', t: 'Win a match', n: 1, k: 'wins', xp: 150, c: 200 },
  { id: 'play3', t: 'Play 3 matches', n: 3, k: 'matches', xp: 120, c: 150 },
  { id: 'mg5', t: 'Win 5 minigames', n: 5, k: 'mgwins', xp: 150, c: 180 },
  { id: 'pts', t: 'Earn 3,000 Mayhem Points', n: 3000, k: 'points', xp: 120, c: 150 },
  { id: 'gold', t: 'Grab a golden collectible', n: 1, k: 'golds', xp: 150, c: 200 },
  { id: 'secret', t: 'Find a secret in the mall', n: 1, k: 'secrets', xp: 160, c: 220 },
  { id: 'carts', t: 'Push carts for 200 m', n: 200, k: 'cartm', xp: 100, c: 120 },
  { id: 'jumps', t: 'Jump 150 times', n: 150, k: 'jumps', xp: 80, c: 100 },
  { id: 'events', t: 'Survive 6 chaos events', n: 6, k: 'events', xp: 120, c: 140 },
  { id: 'coins', t: 'Collect 60 coins', n: 60, k: 'coins', xp: 100, c: 120 },
  { id: 'daily', t: 'Finish the Daily Challenge', n: 1, k: 'dailies', xp: 200, c: 250 },
  { id: 'friends', t: 'Play a match online', n: 1, k: 'online', xp: 200, c: 250 },
  { id: 'team', t: 'Win a Team Battle', n: 1, k: 'teamwins', xp: 160, c: 200 },
  { id: 'bounce', t: 'Bounce on 25 mattresses', n: 25, k: 'bounces', xp: 80, c: 100 }
];
const WEEKLY = [
  { id: 'w_win', t: 'Win 8 matches', n: 8, k: 'wins', xp: 600, c: 900 },
  { id: 'w_mg', t: 'Win 30 minigames', n: 30, k: 'mgwins', xp: 600, c: 900 },
  { id: 'w_pts', t: 'Earn 25,000 Mayhem Points', n: 25000, k: 'points', xp: 500, c: 800 },
  { id: 'w_secret', t: 'Find 5 secrets', n: 5, k: 'secrets', xp: 600, c: 900 },
  { id: 'w_daily', t: 'Finish 4 Daily Challenges', n: 4, k: 'dailies', xp: 700, c: 1000 },
  { id: 'w_events', t: 'Survive 40 chaos events', n: 40, k: 'events', xp: 500, c: 800 },
  { id: 'w_endless', t: 'Score 2,500 in Endless Chaos', n: 2500, k: 'endlessbest', max: 1, xp: 600, c: 900 }
];
const ACHIEVEMENTS = [
  { id: 'first', name: 'Grand Opening', d: 'Finish your first match', k: 'matches', n: 1 },
  { id: 'win', name: 'Shopper of the Month', d: 'Win a match', k: 'wins', n: 1 },
  { id: 'win25', name: 'Mall Legend', d: 'Win 25 matches', k: 'wins', n: 25 },
  { id: 'mg50', name: 'Minigame Maestro', d: 'Win 50 minigames', k: 'mgwins', n: 50 },
  { id: 'all15', name: 'Tried Everything', d: 'Play all 15 minigames', k: 'mgplayed', n: 15 },
  { id: 'secret1', name: 'Nosy Shopper', d: 'Find a secret', k: 'secrets', n: 1 },
  { id: 'secretall', name: 'Mall Detective', d: 'Find all 8 secrets', k: 'secretset', n: 8 },
  { id: 'gold5', name: 'Gold Rush', d: 'Grab 5 golden collectibles', k: 'golds', n: 5 },
  { id: 'events50', name: 'Chaos Veteran', d: 'Survive 50 chaos events', k: 'events', n: 50 },
  { id: 'online', name: 'Party People', d: 'Play a match online', k: 'online', n: 1 },
  { id: 'online10', name: 'Group Chat', d: 'Play 10 online matches', k: 'online', n: 10 },
  { id: 'team5', name: 'Team Player', d: 'Win 5 Team Battles', k: 'teamwins', n: 5 },
  { id: 'daily7', name: 'Regular Customer', d: 'Finish 7 Daily Challenges', k: 'dailies', n: 7 },
  { id: 'endless1k', name: 'Chaos Tamer', d: 'Score 1,000 in Endless Chaos', k: 'endlessbest', n: 1000 },
  { id: 'endless5k', name: 'Eye of the Storm', d: 'Score 5,000 in Endless Chaos', k: 'endlessbest', n: 5000 },
  { id: 'lvl10', name: 'Loyalty Card', d: 'Reach level 10', k: 'level', n: 10 },
  { id: 'lvl25', name: 'Platinum Member', d: 'Reach level 25', k: 'level', n: 25 },
  { id: 'cos10', name: 'Fashionista', d: 'Own 10 cosmetics', k: 'owned', n: 10 },
  { id: 'cos30', name: 'Walking Catalogue', d: 'Own 30 cosmetics', k: 'owned', n: 30 },
  { id: 'jump1k', name: 'Bouncy Castle', d: 'Jump 1,000 times', k: 'jumps', n: 1000 },
  { id: 'cart1k', name: 'Trolley Dolly', d: 'Push carts for 1 km', k: 'cartm', n: 1000 },
  { id: 'clutch', name: 'Buzzer Beater', d: 'Win a match in the final round from behind', k: 'clutch', n: 1 },
  { id: 'flawless', name: 'Flawless Shopper', d: 'Win every round of a match', k: 'flawless', n: 1 },
  { id: 'coins500', name: 'Penny Pincher', d: 'Collect 500 coins', k: 'coins', n: 500 },
  { id: 'rich', name: 'Big Spender', d: 'Spend 10,000 Mall Bucks', k: 'spent', n: 10000 },
  { id: 'roof', name: 'Head in the Clouds', d: 'Reach the rooftop', k: 'roof', n: 1 },
  { id: 'under', name: 'Down Below', d: 'Find the underground', k: 'under', n: 1 }
];
const SECRETS = [
  { id: 'vault', name: 'The Old Vault', hint: 'Something hums beneath the fountain.' },
  { id: 'arcadeX', name: 'Machine X', hint: 'One arcade cabinet has no name.' },
  { id: 'toyking', name: 'Toy King\'s Throne', hint: 'The toy store has a back room.' },
  { id: 'freezer', name: 'Walk-in Freezer', hint: 'It is very cold behind the supermarket.' },
  { id: 'booth', name: 'Projection Booth', hint: 'Who runs the films at the cinema?' },
  { id: 'roofgarden', name: 'Rooftop Garden', hint: 'Bees live somewhere up high.' },
  { id: 'mattress', name: 'The Big Bounce', hint: 'Bounce ten times without touching the floor.' },
  { id: 'duck', name: 'Golden Duck', hint: 'The fountain hides a tiny friend.' }
];
const LEVEL_XP = l => 200 + l * 120;
function levelOf(xp) { let l = 1; while (xp >= LEVEL_XP(l)) { xp -= LEVEL_XP(l); l++; } return { lvl: l, into: xp, need: LEVEL_XP(l) }; }

function freshSave() {
  return {
    v: VERSION, nm: 'Shopper' + (100 + R.int(900)), xp: 0, bucks: 0,
    look: { col: R.int(8), skin: R.int(5), outfit: 'o_tee', hat: 'h_cap', acc: 'a_none', trail: 't_dust', victory: 'v_jump' },
    own: ['o_tee', 'h_none', 'h_cap', 'a_none', 't_none', 't_dust', 'v_jump'],
    st: {}, best: {}, lb: { mayhem: [], endless: [], daily: [], party: [] },
    ach: {}, secrets: {}, mgp: {},
    ch: { day: '', list: [], prog: {}, done: {} }, wk: { week: '', list: [], prog: {}, done: {} },
    set: { mus: .5, sfx: .8, quality: 'auto', shake: 1, names: 1 },
    daily: { day: '', best: 0, tries: 0 }, tips: {}
  };
}
let S = load();
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) {}
  const f = freshSave();
  if (!s || typeof s !== 'object') return f;
  for (const k in f) if (s[k] == null || typeof s[k] !== typeof f[k]) s[k] = f[k];
  for (const k in f.look) if (s.look[k] == null) s.look[k] = f.look[k];
  for (const k in f.set) if (s.set[k] == null) s.set[k] = f.set[k];
  for (const k in f.lb) if (!Array.isArray(s.lb[k])) s.lb[k] = [];
  if (!Array.isArray(s.own)) s.own = f.own;
  for (const k of ['outfit', 'hat', 'acc', 'trail', 'victory']) if (!COS[s.look[k]] || !s.own.includes(s.look[k])) s.look[k] = f.look[k];
  s.nm = cleanName(s.nm);
  return s;
}
let saveT = 0;
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 400); }
function cleanName(s) { return String(s || '').replace(/[^\p{L}\p{N} _.!?-]/gu, '').trim().slice(0, 14) || 'Shopper'; }

// progress: add to a stat, tick the daily and weekly challenges and achievements that follow it
function stat(k, n = 1, max = false) {
  const st = S.st;
  if (max) st[k] = Math.max(st[k] || 0, n); else st[k] = (st[k] || 0) + n;
  rollChallenges();
  for (const set of [S.ch, S.wk]) for (const id of set.list) {
    const c = CHALLENGES.concat(WEEKLY).find(x => x.id === id);
    if (!c || c.k !== k || set.done[id]) continue;
    set.prog[id] = c.max ? Math.max(set.prog[id] || 0, n) : (set.prog[id] || 0) + n;
    if (set.prog[id] >= c.n) { set.done[id] = 1; reward(c.xp, c.c, `Challenge done: ${c.t}`); }
  }
  checkAch();
  saveSoon();
}
function rollChallenges() {
  const d = dayKey(), w = weekKey();
  if (S.ch.day !== d) { const r = rng(hashStr('mm-day-' + d)); S.ch = { day: d, list: r.shuffle(CHALLENGES).slice(0, 3).map(c => c.id), prog: {}, done: {} }; }
  if (S.wk.week !== w) { const r = rng(hashStr('mm-week-' + w)); S.wk = { week: w, list: r.shuffle(WEEKLY).slice(0, 3).map(c => c.id), prog: {}, done: {} }; }
}
function checkAch() {
  const v = k => k === 'level' ? levelOf(S.xp).lvl : k === 'owned' ? S.own.length : k === 'secretset' ? Object.keys(S.secrets).length : k === 'mgplayed' ? Object.keys(S.mgp).length : (S.st[k] || 0);
  for (const a of ACHIEVEMENTS) if (!S.ach[a.id] && v(a.k) >= a.n) { S.ach[a.id] = Date.now(); toast(`🏆 Achievement: ${a.name}`, 'gold'); sfx('rare'); reward(100, 100); }
}
function reward(xp, bucks, msg) {
  const before = levelOf(S.xp).lvl;
  S.xp += xp | 0; S.bucks += bucks | 0;
  if (msg) toast(`${msg}  +${xp} XP  +${bucks} bucks`, 'good');
  const after = levelOf(S.xp).lvl;
  if (after > before) { toast(`⭐ Level ${after}!`, 'gold'); sfx('fanfare'); const un = COSMETICS.filter(c => c.lvl && c.lvl > before && c.lvl <= after); if (un.length) toast(`New in the shop: ${un.map(c => c.name).join(', ')}`, 'good'); }
  saveSoon();
}
function findSecret(id) {
  if (S.secrets[id]) return false;
  S.secrets[id] = Date.now(); stat('secrets');
  const s = SECRETS.find(x => x.id === id);
  toast(`🔍 Secret found: ${s ? s.name : id}!`, 'gold'); sfx('rare');
  if (Object.keys(S.secrets).length >= SECRETS.length && !S.own.includes('h_halo')) { S.own.push('h_halo'); toast('All secrets found! The Shopping Saint Halo is yours.', 'gold'); }
  reward(150, 150);
  return true;
}
