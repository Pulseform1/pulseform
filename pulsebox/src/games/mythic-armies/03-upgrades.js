/* ---------- shop upgrades ----------
   Twenty upgrades in four groups, each with several levels. The first levels arrive in the opening hour as before; the
   last ones need shop level 30 to 42 and cost hundreds of thousands, so a rich or lucky shop always has something to
   build toward. Every level's effect is a plain formula below, read by the system it changes. */
const UP_CATS = [['shop', 'Shop'], ['staff', 'Staff'], ['packs', 'Packs'], ['lux', 'Luxury']];
const pct = v => Math.round(v * 100) + '%';
const LAB_T = [45, 34, 22, 18, 15, 12, 10];
const UPGRADES = [
  { id: 'camp', cat: 'shop', name: 'Expedition Camp', icon: '⛺', cost: [6000, 45000, 260000], lvl: [9, 17, 27], eff: l => `${2 + l} expedition slots`, info: 'More teams of dragons out on expeditions at once.' },
  { id: 'case', cat: 'shop', name: 'Display Case', icon: '▣', cost: [400, 1600, 5200, 16000, 38000, 80000, 160000, 320000], lvl: [2, 4, 7, 11, 16, 22, 30, 38],
    eff: l => `${3 + 2 * Math.min(l, 4) + Math.max(0, l - 4)} display slots`, info: 'Displayed cards earn tips and impress customers.' },
  { id: 'bell', cat: 'shop', name: 'Customer Bell', icon: '♪', cost: [700, 2600, 9000, 24000, 60000, 130000, 280000], lvl: [3, 6, 10, 15, 21, 28, 36],
    eff: l => `${3 + l} customers at once, arriving ${pct(1 - Math.pow(0.84, l))} faster`, info: 'More people waiting in the shop.' },
  { id: 'decor', cat: 'shop', name: 'Shop Decor', icon: '✿', cost: [350, 1400, 4600, 14000, 36000, 80000, 170000, 350000], lvl: [2, 5, 8, 12, 17, 23, 30, 40],
    eff: l => `+${l * 8}% on offers and tips · ${pct(vipBase(l))} VIP visitors`, info: 'A finer shop: customers pay more.' },
  { id: 'expand', cat: 'shop', name: 'Shop Expansion', icon: '⌂', cost: [6000, 30000, 120000, 400000], lvl: [8, 15, 24, 34],
    eff: l => l ? `${['', 'New wall', 'Second room', 'Upstairs gallery', 'Rooftop terrace'][l]}: +${l} display and +${l} customer slots` : 'One room', info: 'The shop grows: more room for cards and people.' },
  { id: 'sign', cat: 'shop', name: 'Neon Sign', icon: '✶', cost: [2500, 8000, 24000, 70000, 180000, 420000], lvl: [6, 10, 15, 21, 29, 38],
    eff: l => l ? `${pct(l * 0.07)} more walk-ins` : 'No sign', info: 'A glowing sign pulls people in off the street.' },
  { id: 'lounge', cat: 'shop', name: 'Coffee Lounge', icon: '☕', cost: [3000, 11000, 35000, 100000, 260000], lvl: [7, 12, 18, 25, 33],
    eff: l => l ? `Customers wait ${pct(l * 0.3)} longer` : 'Customers wait 5 to 10 minutes', info: 'Sofas and coffee keep customers around.' },
  { id: 'billboard', cat: 'shop', name: 'Billboard', icon: '▤', cost: [5000, 16000, 45000, 120000, 300000, 650000], lvl: [9, 14, 19, 26, 34, 42],
    eff: l => l ? `+${l * 3}% VIP visitors · budgets +${l * 4}%` : 'No billboard', info: 'Advertising brings richer collectors.' },
  { id: 'trophy', cat: 'shop', name: 'Trophy Wall', icon: '♛', cost: [4000, 15000, 50000, 150000, 400000], lvl: [8, 14, 21, 29, 38],
    eff: l => l ? `+${l * 15}% coins from achievements` : 'Bare wall', info: 'Show off what you have done; it pays.' },
  { id: 'clerk', cat: 'staff', name: 'Clerk', icon: '☺', cost: [5000, 15000, 40000, 100000, 240000, 500000], lvl: [8, 12, 17, 23, 30, 38],
    eff: l => l ? `Serves simple customers with your spare ${RAR[clerkMaxR(l)].name}-or-lower copies, up to ${clerkCap(l)} while you are away` : 'Not hired', info: 'A clerk sells spare duplicates for you, even offline. Never your last copy, foils or graded cards.' },
  { id: 'appraiser', cat: 'staff', name: 'Appraiser', icon: '⚖', cost: [8000, 40000, 150000], lvl: [10, 18, 28],
    eff: l => l ? `${l >= 2 ? 'Forecasts every clan' : 'Forecasts hot and cold clans'}${l >= 3 ? ', advises when to sell' : ''} · +${l * 2}% on market sales` : 'Not hired', info: 'Know where prices are heading before they move.' },
  { id: 'auctioneer', cat: 'staff', name: 'Auctioneer', icon: '⚑', cost: [12000, 60000, 250000], lvl: [11, 20, 32],
    eff: l => `${AUCTION_SLOTS + l} auction slots`, info: 'Runs extra auctions beside your five.' },
  { id: 'podium', cat: 'staff', name: 'Auction Podium', icon: '▲', cost: [1800, 9000, 30000, 80000, 200000, 450000], lvl: [5, 9, 14, 20, 28, 38],
    eff: l => `+${l * 6}% on winning bids`, info: 'Bigger crowds at your auctions.' },
  { id: 'grader', cat: 'staff', name: 'Head Grader', icon: '✎', cost: [10000, 50000, 200000], lvl: [10, 19, 30],
    eff: l => `${GRADE_SLOTS + l} grading slots${l ? `, ${l * 10}% faster` : ''}`, info: 'Grades more cards at once.' },
  { id: 'lab', cat: 'staff', name: 'Grading Lab', icon: '⚗', cost: [900, 3400, 12000, 40000, 120000, 300000], lvl: [4, 8, 13, 19, 27, 36],
    eff: l => `${LAB_T[l]}s per card · ${pct(labSecond(l))} get a second look`, info: 'Faster graders, and low grades get another try.' },
  { id: 'distributor', cat: 'packs', name: 'Distributor Deal', icon: '%', cost: [4000, 14000, 45000, 130000, 320000, 700000], lvl: [7, 12, 18, 25, 33, 42],
    eff: l => l ? `${l * 2}% off every pack and box` : 'Full price', info: 'Buy stock straight from the distributor.' },
  { id: 'vending', cat: 'packs', name: 'Pack Vending Machine', icon: '▥', cost: [3500, 12000, 38000, 110000, 280000, 600000], lvl: [6, 11, 17, 24, 32, 41],
    eff: l => l ? `About ${vendingAt(l, S.level).toFixed(0)} coins a minute into the tip jar` : 'No machine', info: 'Visitors buy packs from a machine by the door.' },
  { id: 'club', cat: 'packs', name: "Collector's Club", icon: '✉', cost: [6000, 25000, 80000, 220000, 500000], lvl: [9, 15, 22, 30, 40],
    eff: l => l ? `A free ${PROD[clubProd(l)].name} with each daily reward` : 'Not a member', info: 'Members get a pack every day.' },
  { id: 'spotlight', cat: 'packs', name: 'Spotlight Stock', icon: '✧', cost: [5000, 20000, 70000, 200000], lvl: [6, 13, 21, 31],
    eff: l => `${3 + l} Spotlight boxes a day`, info: 'More of the daily themed box.' },
  { id: 'vault', cat: 'lux', name: 'Vault', icon: '◎', cost: [7000, 25000, 75000, 200000, 480000], lvl: [9, 15, 22, 30, 39],
    eff: l => `Tips keep coming while you are away (at a fifth of the rate) for ${JAR.hours[Math.min(5, l)]} hours, and the jar holds that much`, info: 'More earned while you are away.' },
  { id: 'sleeves', cat: 'lux', name: 'Sleeves & Toploaders', icon: '▯', cost: [6000, 22000, 70000, 190000, 450000], lvl: [9, 16, 23, 31, 40],
    eff: l => l ? `Display tips +${l * 10}% · graded cards worth +${l * 4}%` : 'Bare cards', info: 'Protected cards look better and sell higher.' },
  { id: 'charm', cat: 'lux', name: 'Lucky Charm', icon: '☘', cost: [10000, 40000, 120000, 320000, 750000], lvl: [12, 18, 25, 33, 42],
    eff: l => l ? `Rare and Epic chances +${l * 5}% in packs (never Legendary or better)` : 'No charm', info: 'A little luck for the middle rarities only.' }
];
const UPG = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
function upL(id) { return (S.up && S.up[id]) || 0; }
function upMax(u) { return u.cost.length; }
function upTotal() { return UPGRADES.reduce((a, u) => a + upL(u.id), 0); }
function vipBase(l) { return 0.06 + 0.04 * Math.min(l, 4) + 0.02 * Math.max(0, l - 4); }
function labSecond(l) { return Math.min(0.9, 0.2 * Math.min(l, 2) + 0.1 * Math.max(0, l - 2)); }
function clerkMaxR(l) { return Math.max(0, Math.min(3, l - 1)); }
function clerkCap(l) { return (10 + 10 * l) * (1 + upL('vault') * 0.5); }
function vendingAt(l, lv) { return l * 5 * (1 + lv * 0.05); }
function clubProd(l) { return ['', 'scale', 'fang', 'talon', 'crown', 'titan'][l]; }
function upState(u) {
  const l = upL(u.id);
  if (l >= upMax(u)) return 'max';
  if (S.level < u.lvl[l]) return 'locked';
  return S.coins >= u.cost[l] ? 'can' : 'poor';
}
function affordableUpgrades() { return UPGRADES.filter(u => upState(u) === 'can').length; }
function buyUpgrade(id) {
  const u = UPG[id], l = upL(id);
  if (!u || l >= upMax(u) || S.level < u.lvl[l] || S.coins < u.cost[l]) return false;
  S.coins -= u.cost[l]; S.stats.spent += u.cost[l]; S.stats.upSpent = (S.stats.upSpent || 0) + u.cost[l];
  S.up[id] = l + 1;
  while (S.display.length < displaySlots()) S.display.push(null);
  if (id === 'clerk' && !S.staff.clerkT) S.staff.clerkT = NOW();
  questEvent('upgrade', 1);
  saveNow(); refreshCurrency();
  return true;
}
/* the clerk: one simple sale for every two customer arrivals, from spare low-rarity copies; while the player is away the
   sales add up to a cap and are reported on return */
function clerkTick() {
  const l = upL('clerk');
  if (!l) return null;
  const now = NOW(), every = customerGap() * 2;
  if (!S.staff.clerkT) S.staff.clerkT = now;
  let n = Math.floor((now - S.staff.clerkT) / every);
  if (n <= 0) return null;
  const away = n > 3;
  /* while the player is away the clerk serves a fifth as many people */
  if (away) n = Math.floor(n * JAR.away);
  n = Math.min(n, Math.round(clerkCap(l)));
  S.staff.clerkT = now;
  const maxR = clerkMaxR(l);
  let sold = 0, coins = 0;
  const pool = spareCopies(true).filter(i => !i.foil && !i.grade && CARD[i.id].r <= maxR && !locked(i.uid)).sort((a, b) => cardValue(a) - cardValue(b));
  for (const i of pool.slice(0, n)) {
    const v = Math.round(cardValue(i) * 1.5 * decorBonus() * levelBonus()) + 4;
    removeCard(i.uid); coins += v; sold++;
  }
  if (!sold) return null;
  S.stats.customers += sold; S.stats.sold += sold; S.stats.clerk = (S.stats.clerk || 0) + sold;
  earn(coins, 'sale'); gainXp(sold * 3);
  save();
  return { sold, coins, away };
}
/* the appraiser reads the market's next move, which is drawn one tick ahead */
function marketNoise(id) { const M = S.market; M.next = M.next || {}; if (M.next[id] == null) M.next[id] = (Math.random() - 0.5) * 0.16; return M.next[id]; }
function forecast(id) {
  const cur = S.market.idx[id] || 1, tgt = marketTarget(id);
  const v = clamp(cur + (tgt - cur) * 0.18 + marketNoise(id), 0.45, 2.4);
  return (v - cur) / cur;
}
function canForecast(id) { const l = upL('appraiser'); return l >= 2 || (l === 1 && (S.market.hot.includes(id) || S.market.cold.includes(id))); }
/* the charm moves weight from Commons to Rares and Epics; Legendary and better keep exactly their old share */
function charmOdds(w) {
  const l = upL('charm') + (S.boost && S.boost.charm > 0 ? 3 : 0);
  if (!l || !w) return w;
  const o = w.slice(), add2 = o[2] * 0.05 * l, add3 = o[3] * 0.05 * l, take = Math.min(o[0] * 0.5, add2 + add3);
  if (take <= 0) return w;
  const f = take / (add2 + add3);
  o[2] += add2 * f; o[3] += add3 * f; o[0] -= take;
  return o;
}
