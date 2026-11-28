/* ---------- Card Stars: duplicates of the same card fuse into one copy, raising it from 1 to 5 stars. Each star adds to
   that copy's value and gives it a row of stars and more shimmer. Stars belong to one copy, never change its rarity, and so
   never touch the odds of anything. ---------- */
const STAR_MAX = 5, STAR_MULT = [1, 1, 1.18, 1.4, 1.7, 2.1], STAR_DUPS = [0, 1, 2, 3, 4];
function starsOf(inst) { return Math.max(1, Math.min(STAR_MAX, (inst && inst.stars) || 1)); }
function starMult(inst) { return STAR_MULT[starsOf(inst)]; }
/* the copies a star would use: plain spares of the same card (never the target, a foil, a graded or a busy copy), cheapest first */
function starFodder(inst) { return S.cards.filter(i => i.id === inst.id && i.uid !== inst.uid && !i.foil && !i.grade && starsOf(i) === 1 && !locked(i.uid)).sort((a, b) => cardValue(a) - cardValue(b)); }
/* coins scale with the card: a fraction of its base value, more for each star, with a small floor */
function starCost(inst) { const s = starsOf(inst); if (s >= STAR_MAX) return null; const c = CARD[inst.id]; return { dups: STAR_DUPS[s], coins: Math.max(10 * s, Math.round(baseValue(c.id) * [0, 0.25, 0.5, 1, 2][s] / 5) * 5) }; }
function canStar(inst) { const k = starCost(inst); return !!k && !locked(inst.uid) && starFodder(inst).length >= k.dups && S.coins >= k.coins; }
function addStar(uid) {
  const inst = instByUid(uid); if (!inst || !canStar(inst)) return null;
  const k = starCost(inst), used = starFodder(inst).slice(0, k.dups);
  for (const u of used) removeCard(u.uid);
  S.coins -= k.coins; S.stats.spent += k.coins;
  inst.stars = starsOf(inst) + 1;
  S.stats.stars = (S.stats.stars || 0) + 1;
  if (inst.stars === STAR_MAX) S.stats.star5 = (S.stats.star5 || 0) + 1;
  gainXp(4 + inst.stars * 3);
  if (typeof passXp === 'function') passXp(6 + inst.stars * 4, 'star');
  saveNow(); refreshCurrency();
  return { inst, used: used.length, coins: k.coins, stars: inst.stars };
}
function starRow(n) { return `<div class="mc-starrow s${n}">${'★'.repeat(n)}${'<i>☆</i>'.repeat(STAR_MAX - n)}</div>`; }
