// The save game: one plain object, a version number, migrations, and a validator that the server and the page both use.
import { FISH_BY } from './data/fish.js'; import { ITEMS, PACKS, RODS, BAIT } from './data/items.js'; import { PLACES, LOGS, QUESTS } from './data/story.js'; import { WORLD_SEED } from './data/places.js';
export const VERSION = 1, MAP_N = 128, MAP_SPAN = 12288;      // explored map: 128 x 128 squares of 96 m
export const xpFor = l => Math.round(45 * Math.pow(Math.max(0, l - 1), 1.72)), MAX_LEVEL = 200;
export const levelOf = xp => { let l = 1; while (l < MAX_LEVEL && xp >= xpFor(l + 1)) l++; return l; };
export function fresh(o = {}) {
  return { v: VERSION, rev: 0, plays: 0, best: 1, owned: [], made: Date.now(), saved: 0, secs: 0, seed: WORLD_SEED, t: 24, body: o.body === 'b' ? 'b' : 'a', p: null, boat: null, coins: 25, xp: 0, bag: [], gear: { rod: 0, pack: 0, fins: 0, lungs: 0, lamp: 0, oars: 0, boatlamp: 0, chart: 0 }, hasRod: false, bait: { cut: 6, shrimp: 0, squid: 0 }, baitSel: 'cut',
    fish: {}, found: {}, logs: [], quest: { i: 0, n: 0 }, met: {}, map: '', taken: { d: 0, k: [] }, stats: { caught: 0, released: 0, sold: 0, earned: 25, walked: 0, rowed: 0, swum: 0, deepest: 0, days: 0 }, flags: {} };
}
const MIGRATE = { /* 1: s => { ...; s.v = 2; } */ };
export function migrate(s) { if (!s || typeof s !== 'object') return null; let g = 0; while (s.v < VERSION && MIGRATE[s.v] && g++ < 50) MIGRATE[s.v](s); return s.v === VERSION ? s : null; }
const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
// returns a clean copy (unknown fields dropped, numbers inside their limits) or null when it is not a save at all
export function sanitize(s) {
  s = migrate(s && typeof s === 'object' ? JSON.parse(JSON.stringify(s)) : null); if (!s) return null; const f = fresh(), o = { ...f, v: VERSION, rev: int(s.rev, 0, 1e9, 0), made: num(s.made, 0, 9e15, f.made), saved: num(s.saved, 0, 9e15, 0), secs: num(s.secs, 0, 1e9, 0), seed: int(s.seed, 0, 2 ** 31, WORLD_SEED), t: num(s.t, 0, 1e9, 24), body: s.body === 'b' ? 'b' : 'a', coins: int(s.coins, 0, 1e9, 0), xp: int(s.xp, 0, 1e8, 0), hasRod: !!s.hasRod };
  o.plays = o.rev; o.gear = { rod: int(s.gear?.rod, 0, RODS.length - 1, 0), pack: int(s.gear?.pack, 0, PACKS.length - 1, 0), fins: int(s.gear?.fins, 0, 1, 0), lungs: int(s.gear?.lungs, 0, 2, 0), lamp: int(s.gear?.lamp, 0, 1, 0), oars: int(s.gear?.oars, 0, 1, 0), boatlamp: int(s.gear?.boatlamp, 0, 1, 0), chart: int(s.gear?.chart, 0, 1, 0) };
  const pos = (p, extra) => p && isFinite(p.x) && isFinite(p.z) && Math.abs(p.x) < 5e4 && Math.abs(p.z) < 5e4 ? { x: +p.x, z: +p.z, yaw: num(p.yaw, -1e4, 1e4, 0), ...extra(p) } : null; o.p = pos(s.p, p => ({ y: num(p.y, -12000, 500, 3), pitch: num(p.pitch, -2, 2, 0), hp: num(p.hp, 1, 100, 100), boat: !!p.boat })); o.boat = pos(s.boat, () => ({}));
  o.bag = (Array.isArray(s.bag) ? s.bag : []).slice(0, PACKS[o.gear.pack].slots).map(b => { if (b?.id === 'fish') { const F = FISH_BY[b.f]; return F ? { id: 'fish', f: b.f, n: 1, cm: num(b.cm, F.cm[0] * .5, F.cm[1] * 1.05, F.cm[0]), kg: num(b.kg, 0, 500, 0) } : null; } const d = ITEMS[b?.id]; return d ? { id: b.id, n: int(b.n, 1, d.stack, 1) } : null; }).filter(Boolean);
  for (const k in BAIT) o.bait[k] = int(s.bait?.[k], 0, 999, 0); o.baitSel = BAIT[s.baitSel] ? s.baitSel : 'cut'; for (const k in s.fish || {}) if (FISH_BY[k]) { const x = s.fish[k]; o.fish[k] = { n: int(x.n, 0, 1e6, 0), cm: num(x.cm, 0, FISH_BY[k].cm[1] * 1.05, 0), kg: num(x.kg, 0, 500, 0), t: num(x.t, 0, 9e15, 0), seen: !!x.seen }; }
  for (const p of PLACES) if (s.found?.[p.id]) o.found[p.id] = num(s.found[p.id], 0, 1e12, 1); o.logs = LOGS.map(l => l.id).filter(l => (s.logs || []).includes(l)); o.quest = { i: int(s.quest?.i, 0, QUESTS.length - 1, 0), n: int(s.quest?.n, 0, 1000, 0) }; o.met = { odessa: !!s.met?.odessa, tobias: !!s.met?.tobias, light: !!s.met?.light };
  o.map = typeof s.map === 'string' && /^[A-Za-z0-9+/=]*$/.test(s.map) && s.map.length <= 2800 ? s.map : ''; o.taken = { d: int(s.taken?.d, 0, 1e7, 0), k: (Array.isArray(s.taken?.k) ? s.taken.k : []).filter(x => typeof x === 'string' && x.length < 24).slice(0, 400) };
  for (const k in f.stats) o.stats[k] = num(s.stats?.[k], 0, 1e12, f.stats[k]); for (const k in s.flags || {}) if (/^[a-z0-9_]{1,20}$/.test(k) && Object.keys(o.flags).length < 60) o.flags[k] = s.flags[k] === true ? true : num(s.flags[k], -1e12, 1e12, 0); o.best = levelOf(o.xp); return o;
}
// is this save something real play could have produced from the previous one? (server side)
export function plausible(prev, next, elapsedMs) {
  if (prev && prev.made !== next.made) prev = null;      // a new voyage is judged on its own
  if (next.coins > next.stats.earned + 5) return 'coins without earnings'; if (!prev) { if (next.xp > 400 + next.secs * 3.2 || next.stats.earned > 200 + next.secs * 4.5) return 'too much progress for the time played'; return null; }
  const dt = Math.max(0, next.secs - prev.secs), real = elapsedMs / 1000 + 90; if (next.rev < prev.rev) return 'older save'; if (dt > real * 1.25 + 60) return 'time ran too fast'; if (next.xp - prev.xp > 700 + dt * 3.6) return 'experience grew too fast'; if (next.stats.earned - prev.stats.earned > 1400 + dt * 6) return 'money grew too fast'; if (next.xp < prev.xp - 1 && next.made === prev.made) return 'progress went backwards'; return null;
}
// two copies of a save: which one holds everything the other does? 'a', 'b', or 'ask' when they went separate ways
export function newer(a, b) {
  if (!a || !b) return a ? 'a' : 'b'; const has = (x, y) => x.rev >= y.rev && x.secs >= y.secs - 5 && x.xp >= y.xp && x.stats.caught >= y.stats.caught, small = x => x.secs < 150 && x.xp < 60;
  if (a.made === b.made) return has(a, b) ? 'a' : has(b, a) ? 'b' : 'ask'; return small(a) ? 'b' : small(b) ? 'a' : 'ask';
}
export function checksum(str) { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
export const pack = s => { const j = JSON.stringify(s); return JSON.stringify({ plays: s.rev, best: s.best, owned: [], c: checksum(j), s: j }); };
export function unpack(str) { try { const o = JSON.parse(str); if (typeof o.s !== 'string' || o.c !== checksum(o.s)) return null; return sanitize(JSON.parse(o.s)); } catch (e) { return null; } }
