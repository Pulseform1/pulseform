/* ---------- Collector Shows: a weekly show against seven NPC collectors in your league. You enter your best three cards;
   each scores on rarity, stars, grade and foil, with a bonus for a clan set. When the week ends the show is judged: the top
   two move up a league, the bottom two move down, and everyone in the top three takes home a trophy. ---------- */
const SHOW = {
  leagues: ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'], cols: ['#d08a4a', '#c8d4e0', '#ffd36a', '#9ae8e0', '#b8e8ff'],
  base: [30, 80, 190, 420, 900], pts: [2, 4, 9, 20, 46, 110, 400, 260, 160, 200, 240],
  pay: [[600, 350, 200], [1500, 900, 500], [4000, 2400, 1300], [10000, 6000, 3200], [25000, 15000, 8000]]
};
function showWeek(t) { return festWeek(t); }
function cardShowScore(c) { const k = CARD[c.id]; return SHOW.pts[k.r] * STAR_MULT[Math.max(1, c.stars || 1)] * (c.grade ? 0.8 + c.grade * 0.06 : 1) * (c.foil ? 1.3 : 1); }
function entryScore(cards) {
  if (!cards || !cards.length) return 0;
  const cats = cards.map(c => CARD[c.id].cat), same = Math.max(...cats.map(a => cats.filter(b => b === a).length));
  return Math.round(cards.reduce((a, c) => a + cardShowScore(c), 0) * (same >= 3 ? 1.25 : same === 2 ? 1.1 : 1));
}
function showState() {
  const w = showWeek();
  if (!S.show) S.show = { week: w, league: 0, entry: null, last: null, trophies: { gold: 0, silver: 0, bronze: 0 }, best: 0, entered: 0 };
  if (S.show.week !== w) judgeShow(w);
  return S.show;
}
/* the seven rivals for a league and week: the same for every player in that league and week */
function showField(league, week) {
  const R = rng(week * 131 + league * 7 + 5), b = SHOW.base[league];
  return Array.from({ length: 7 }, (_, i) => ({ name: pick(R, NAMES_A) + ' ' + pick(R, NAMES_B), face: Math.floor(R() * 1e9), score: Math.round(b * (0.55 + R() * 1.1) * (1 + i * 0.02)) }));
}
function enterShow(uids) {
  const st = showState();
  if (uids.length !== 3 || new Set(uids).size !== 3) return null;
  const cards = uids.map(instByUid);
  if (cards.some(c => !c)) return null;
  const snap = cards.map(c => ({ id: c.id, stars: c.stars || 1, grade: c.grade || 0, foil: !!c.foil })), sc = entryScore(snap);
  if (!st.entry) st.entered++;
  st.entry = { cards: snap, score: sc, at: NOW() };
  st.best = Math.max(st.best, sc);
  questEvent('show', 1);
  if (typeof passXp === 'function') passXp(30, 'show');
  saveNow();
  return st.entry;
}
/* judging happens the first time the game notices a new week: placing, trophies, coins and the league move */
function judgeShow(newWeek) {
  const st = S.show, week = st.week, league = st.league;
  if (st.entry) {
    const field = showField(league, week).concat([{ name: 'You', you: true, score: st.entry.score }]).sort((a, b) => b.score - a.score);
    const place = field.findIndex(f => f.you) + 1, pay = place <= 3 ? SHOW.pay[league][place - 1] : Math.round(SHOW.pay[league][2] * 0.3);
    const move = place <= 2 ? 1 : place >= 7 ? -1 : 0, nl = Math.max(0, Math.min(SHOW.leagues.length - 1, league + move));
    earn(pay, 'show');
    if (place <= 3) st.trophies[['gold', 'silver', 'bronze'][place - 1]]++;
    let cos = null;
    if (place === 1 && league >= 2) { const pool = COSMETICS.filter(c => c.src === 'show' && !cosOwned(c.id)); if (pool.length) { cos = pool[0].id; grantCosmetic(cos); } }
    if (typeof passXp === 'function') passXp(place <= 3 ? 150 - place * 30 : 40, 'show');
    st.last = { week, league, place, field: field.map(f => ({ name: f.name, score: f.score, you: !!f.you, face: f.face })), pay, move, nl, cos, seen: false };
    st.league = nl;
  } else if (league > 0 && newWeek - week === 1) { st.last = { week, league, place: 0, field: [], pay: 0, move: -1, nl: league - 1, seen: false, missed: true }; st.league = league - 1; }
  st.week = newWeek; st.entry = null;
}
