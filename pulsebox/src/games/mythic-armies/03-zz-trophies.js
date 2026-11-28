/* ---------- the trophy cabinet: achievements in bronze, silver and gold tiers, each with a progress bar. They are built from
   a table of what to count and the three goals, plus one trophy for every clan album. ---------- */
const TROPHY_DEFS = [
  ['packs', 'Open {n} packs', () => S.stats.packs, [50, 500, 5000]],
  ['seen', 'Discover {n} cards', () => Object.keys(S.seen).length, [100, 700, 1700]],
  ['sold', 'Sell {n} cards', () => S.stats.sold, [250, 2500, 20000]],
  ['cust', 'Serve {n} customers', () => S.stats.customers, [50, 400, 2500]],
  ['auc', 'Complete {n} auctions', () => S.stats.auctions, [25, 250, 1500]],
  ['graded', 'Grade {n} cards', () => S.stats.graded, [10, 100, 600]],
  ['gem', 'Get {n} perfect 10 grades', () => S.stats.gem10, [3, 15, 60]],
  ['earned', 'Earn {n} coins in total', () => S.stats.earned, [250000, 2500000, 25000000]],
  ['forged', 'Fuse {n} times at the Dragon Forge', () => S.stats.forged || 0, [10, 100, 500]],
  ['stars', 'Add {n} card stars', () => S.stats.stars || 0, [10, 100, 500]],
  ['star5', 'Raise {n} cards to five stars', () => S.stats.star5 || 0, [1, 10, 50]],
  ['exp', 'Finish {n} expeditions', () => S.stats.expeditions || 0, [10, 100, 500]],
  ['trades', 'Complete {n} collector trades', () => S.stats.trades || 0, [25, 100, 300]],
  ['bounty', 'Fulfil {n} bounties', () => S.stats.bounties || 0, [5, 40, 200]],
  ['shows', 'Enter {n} Collector Shows', () => (S.show && S.show.entered) || 0, [3, 15, 52]],
  ['showgold', 'Win {n} Collector Shows', () => (S.show && S.show.trophies.gold) || 0, [1, 10, 40]],
  ['league', 'Reach the {n} league', () => ((S.show && S.show.league) || 0) + 1, [3, 4, 5], n => ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'][n - 1]],
  ['pass', 'Reach Dragon Pass tier {n}', () => (typeof passTier === 'function' ? passTier() : 0), [10, 30, 50]],
  ['seasons', 'Earn {n} season badges', () => Object.keys((S.pass && S.pass.badges) || {}).length, [1, 3, 8]],
  ['reopen', 'Reopen the shop {n} times', () => (S.rep && S.rep.n) || 0, [1, 3, 8]],
  ['mastered', 'Master {n} clans', () => masteredCount(), [3, 15, 40]],
  ['fests', 'Earn {n} festival badges', () => festBadges().length, [1, 5, 15]],
  ['wheel', 'Spin the daily wheel {n} times', () => (S.wheel && S.wheel.n) || 0, [7, 30, 100]],
  ['streak', 'Keep a daily streak of {n} days', () => S.daily.streak, [7, 21, 60]],
  ['god', 'Open {n} God Packs', () => S.stats.god || 0, [1, 3, 10]],
  ['legend', 'Pull {n} Legendary cards', () => S.stats.pulls[4], [10, 100, 600]],
  ['mythic', 'Pull {n} Mythic cards', () => S.stats.pulls[5], [3, 30, 200]],
  ['lucky', 'Get {n} Lucky Bonuses', () => S.stats.lucky || 0, [10, 100, 500]],
  ['level', 'Reach shop level {n}', () => S.level, [15, 25, 40]],
  ['cos', 'Collect {n} cosmetics', () => Object.keys((S.cos && S.cos.owned) || {}).length, [3, 8, 16]]
];
const TIERS = ['bronze', 'silver', 'gold'], TIER_COINS = [60, 500, 2500];
const TROPHIES = [];
for (const [id, text, get, goals, name] of TROPHY_DEFS) goals.forEach((g, k) => TROPHIES.push({ id: `t-${id}-${k}`, text: text.replace('{n}', name ? name(g) : fmt(g)), get, goal: g, tier: k, coins: TIER_COINS[k], group: id }));
for (const c of CATS) TROPHIES.push({ id: `t-album-${c.id}`, text: `Complete the ${c.name} album`, get: () => albumCount(c.id), goal: clanSize(c.id), tier: 1, coins: 1000, group: 'albums' });
function trophyState(t) { if (S.ach[t.id] === 'claimed') return 'claimed'; return t.get() >= t.goal ? 'ready' : 'locked'; }
function claimTrophy(id) { const t = TROPHIES.find(x => x.id === id); if (!t || trophyState(t) !== 'ready') return 0; S.ach[id] = 'claimed'; const c = Math.round(t.coins * (1 + upL('trophy') * 0.15)); earn(c, 'ach'); if (t.tier === 2 && t.group === 'league') grantCosmetic('back-gold'); if (t.tier === 2 && t.group === 'wheel') grantCosmetic('wheel-emerald'); saveNow(); return c; }
function trophyCount() { return ACHS.length + TROPHIES.length; }
