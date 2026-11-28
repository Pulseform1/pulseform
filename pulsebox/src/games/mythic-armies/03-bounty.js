/* ---------- the Bounty Board: three long requests at a time ("Bring me 3 Frostspire Epics within 3 days"). Hand over the
   cards before the deadline for a big reward; an expired or finished bounty is replaced by a new one. ---------- */
const BOUNTY = { open: 3, mult: 1.3, lvl: 6, gap: 3 * 3600e3 };
function bountyState() { if (!S.bounty) S.bounty = { list: [], seq: 0, done: 0 }; return S.bounty; }
function bountyMatches(b, inst) { const c = CARD[inst.id]; return !locked(inst.uid) && c.r === b.r && (!b.cat || c.cat === b.cat) && !inst.grade; }
/* a bounty asks for what the player could plausibly find in a few days at their level */
function makeBounty(R) {
  const lv = Math.max(1, S.level), maxR = lv < 5 ? 2 : lv < 12 ? 3 : lv < 22 ? 4 : 5;
  const r = Math.max(1, Math.min(maxR, Math.floor(R() * (maxR + 1)))), useCat = R() < 0.7, cat = useCat ? CATS[Math.floor(R() * CATS.length)].id : null;
  const n = r >= 4 ? 1 : r === 3 ? 2 + Math.floor(R() * 2) : 3 + Math.floor(R() * 3), days = r >= 4 ? 4 : r === 3 ? 3 : 2;
  const avg = CLAN_CARDS.filter(c => c.r === r).reduce((a, c, _, l) => a + c.base / l.length, 0);
  const coins = Math.round(avg * n * BOUNTY.mult * (useCat ? 1.3 : 1) / 5) * 5 + 50 * r;
  const prod = r >= 4 ? 'talon' : r === 3 ? 'fang' : 'scale';
  return { id: newUid('q'), r, cat, n, until: NOW() + days * 864e5, coins, pack: S.level >= PROD[prod].lvl ? prod : 'fang', who: pick(R, NAMES_A) + ' ' + pick(R, NAMES_B), face: Math.floor(R() * 1e9) };
}
/* the board opens at level 6 with three requests; after that a new request arrives every three hours while a place is free */
function ensureBounties() {
  const st = bountyState(), now = NOW();
  if (S.level < BOUNTY.lvl && !st.seq) return st.list;
  st.list = st.list.filter(b => b.until > now);
  if (!st.seq) { while (st.list.length < BOUNTY.open) { st.seq++; st.list.push(makeBounty(rng(st.seq * 977 + hashStr(S.device || 'x')))); } st.nextAt = now + BOUNTY.gap; }
  if (st.list.length >= BOUNTY.open) st.nextAt = Math.max(st.nextAt || 0, now);
  while (st.list.length < BOUNTY.open && now >= (st.nextAt || 0)) { st.seq++; st.list.push(makeBounty(rng(st.seq * 977 + hashStr(S.device || 'x')))); st.nextAt = Math.max(st.nextAt || 0, now) + BOUNTY.gap; }
  return st.list;
}
function bountyNext() { const st = bountyState(); return st.list.length < BOUNTY.open ? Math.max(0, (st.nextAt || 0) - NOW()) : 0; }
function bountyText(b) { return `${b.n} ${b.cat ? CAT[b.cat].name + ' ' : ''}${RAR[b.r].name}${b.n > 1 ? 's' : ''}`; }
function bountyCandidates(b) { return S.cards.filter(i => bountyMatches(b, i)).sort((a, c) => cardValue(a) - cardValue(c)); }
function fulfilBounty(id, uids) {
  const st = bountyState(), b = st.list.find(x => x.id === id);
  if (!b || b.until <= NOW()) return null;
  const insts = (uids || bountyCandidates(b).slice(0, b.n).map(i => i.uid)).map(instByUid).filter(Boolean);
  if (insts.length !== b.n || insts.some(i => !bountyMatches(b, i))) return null;
  for (const i of insts) removeCard(i.uid);
  st.list = st.list.filter(x => x !== b); st.done++;
  earn(b.coins, 'bounty'); addPackItem(b.pack, 'mixed', 'bounty');
  gainXp(10 + b.r * 5);
  S.stats.bounties = (S.stats.bounties || 0) + 1;
  if (typeof passXp === 'function') passXp(60 + b.r * 20, 'bounty');
  ensureBounties(); saveNow(); refreshCurrency();
  return b;
}
