// Duelpoint operative balance: every operative against every other in 1v1 bot matches (same skill), N rounds of the
// round robin, both ways round. Prints win rate, kills and ability uses per match.   node tools/duelpoint-balance.mjs [N]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'games', 'duelpoint');
const parts = fs.readdirSync(dir).filter(f => /^[1-6]\d-.*\.js$/.test(f)).sort();
const code = parts.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
// what the simulation expects from the page: the kit's K and the room library MP
const K = { save: {}, persist() {}, bot: false, state: 'play' };
const MP = { online: () => false, isHost: () => true, send() {}, opts: {}, name: 'Tester', id: 0 };
const T = new Function('K', 'MP', code + `
  return { SRC, get GW() { return GW; }, get GH() { return GH; }, CS, findPath, pathLen, SPAWN, SITE, siteC, ROUTES, HOLDS, SITES, MAPS, mapPool, dailyStore, storeLeft, codeHash, ALL_SKINS_HASH, allSkinIds, LINES, skinOfId, skinPrice, skinSort, botSkins, matchCoins, readyAb, castReady, abData, hexShot, lensShot, duelOk, unready, canSee, castShot, viewDir, blocked, ARMOR, xpForLevel, levelOf, seasonNow, passRewards, myPass, passTier, passGrant, buyPremium, giveReward, dailyChallenges, weeklyChallenges, myChallenges, challengeProgress, matchTally, matchXp, payProgress, botCard, cardFrom, matchAwards, csOf, PASS_TIERS, PASS_XP, PASS_PRICE, TITLES, BANNERS, CH_DAILY, CH_WEEKLY, roundT, loadingNow, skipLoad, LOAD_T, BUY_T, hAt, hMove, rayGrid, walkLine, NAV, idx, GUNS, dmgAt, CASH, DIFF, D2R, SPD, WIN_ROUNDS, WHY, SPRINT, SLIDE_V, diffFor, STATS, MAPS, loadMap,
    seed, startMatch, tick, buy, sellBack, fire, altAction, reload, spreadOf, patOf, moveErr, switchTo, giveAmmo, applyDamage, endRound, startRound, sideOf, me, foe, on, eyeY, yawTo, canSee, ability, onSite, areaAt,
    hitboxes, headOf, castShot, viewDir, BRKS, BRKX, setWall, lootAt, setCharge, ultCost, OPS, takeOrb, ORBS, hasAb, plantAt, ping, DEFUSE_T, sideOf: f => sideOf(f), netMsg, gunStats, dmgAt, HALF: () => HALF(), get WIN() { return WIN_ROUNDS; }, CFG, stepKits: dt => stepKits(dt), get M() { return M; }, setInput: fn => { readInput = fn; }, CH, siteAt,
    tesselTrigger, tesselState, tesselLook, tesselDorm, devPt, fireDev, trapShot, kitBreak, wireAim, pickDev, kitAltTry, rampOf, hurtWall, lockTrip, inZoneP, inZone, SPAWN, TRIG, SENTRY, WIRE, CAN, RAMP, BEACON, SNARE, PICK, LULL, LINE, losAt: (...a) => los(...a) };`)(K, MP);
const DT = 1 / 60;
// round robin: every operative against every other, 1v1 bots of the same skill, both ways round, on every map
const OPSK = Object.keys(T.OPS), W = {}, G = {}, KILL = {}, USE = {}; for (const o of OPSK) { W[o] = 0; G[o] = 0; KILL[o] = 0; USE[o] = {}; }
T.on('ability', (f, k) => { USE[f.op][k] = (USE[f.op][k] || 0) + 1; });
const N = +process.argv[2] || 1; let n = 0, err = 0;
for (let r = 0; r < N; r++) for (let i = 0; i < OPSK.length; i++) for (let j = 0; j < OPSK.length; j++) if (i !== j) {
  try {
    T.seed(++n * 7919 + r); T.startMatch({ mode: 'demo', map: n % T.MAPS.length }); const M = T.M, a = M.fs[0], b = M.fs[1];
    a.op = OPSK[i]; b.op = OPSK[j]; a.bot.diff = 2; b.bot.diff = 2;
    for (let s = 0; s < 60 * 60 * 25 && !M.over; s++) T.tick(DT);
    if (!M.over) continue;
    const wa = M.wins[a.team], wb = M.wins[b.team]; G[a.op]++; G[b.op]++; if (wa > wb) W[a.op]++; else W[b.op]++; KILL[a.op] += a.stat.k; KILL[b.op] += b.stat.k;
  } catch (e) { err++; if (err < 3) console.log(e.stack.split('\n').slice(0, 3).join(' | ')); }
}
console.log('matches', n, 'errors', err);
for (const o of OPSK.sort((x, y) => W[y] / G[y] - W[x] / G[x])) console.log(o.padEnd(8), 'win', (100 * W[o] / G[o]).toFixed(0).padStart(3) + '%', 'of', G[o], ' kills/match', (KILL[o] / G[o]).toFixed(1), ' uses/match', ['c', 'q', 'e', 'x'].map(k => k + ' ' + ((USE[o][k] || 0) / G[o]).toFixed(1)).join('  '));
