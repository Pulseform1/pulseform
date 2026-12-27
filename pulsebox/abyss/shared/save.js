// The save game: one plain object, a version number, migrations, and a validator that the server and the page both use.
// Points are never stored: they follow from the notes, places and chapters in the save, minus the gear that was built.
import { SUBJECTS, SUBJECT, notePoints } from './data/subjects.js'; import { timeOfHour } from './clock.js'; import { GEAR } from './data/gear.js'; import { PLACES, PLACE, LIMIT } from './data/places.js'; import { PAGES, NOTES, QUESTS } from './data/story.js';
export const VERSION = 3, ALBUM = 80, HID = 10, HIDS = 60;    // most pictures kept in the album; points for every time it did not find you, and how often that counts
export const RANKS = [[0, 'Guest'], [150, 'Deckhand'], [500, 'Observer'], [1200, 'Diver'], [2500, 'Researcher'], [4500, 'Field scientist'], [7500, 'Expedition leader'], [12000, 'Ines\'s equal']];
export const rankOf = n => { let r = 0; while (r < RANKS.length - 1 && n >= RANKS[r + 1][0]) r++; return { i: r, name: RANKS[r][1], from: RANKS[r][0], to: RANKS[r + 1]?.[0] ?? null }; };
export const START = timeOfHour(16.3);                         // you come aboard in the late afternoon: the first dive has daylight, the second one does not
export function fresh(o = {}) {
  return { v: VERSION, rev: 0, plays: 0, best: 0, owned: [], made: Date.now(), saved: 0, secs: 0, t: START, body: o.body === 'b' ? 'b' : 'a', p: null, sub: null, gear: Object.fromEntries(GEAR.map(g => [g.id, 0])), book: {}, found: {}, pages: [], read: [], quest: { i: 0, n: 0 }, card: [], todo: [], album: [], shot: 1,
    stats: { photos: 0, dives: 0, deepest: 0, swum: 0, sailed: 0, blackouts: 0, days: 0, hid: 0 }, flags: {} };
}
const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
export const notesOf = s => { let n = 0; for (const k in s.book) n += bits(s.book[k].m); return n; };
export function earned(s) { let t = 0; for (const k in s.book) { const S = SUBJECT[k]; if (S) for (let i = 0; i < 3; i++) if (s.book[k].m >> i & 1) t += notePoints(S, i); } for (let i = 0; i < s.quest.i; i++) t += QUESTS[i].pts || 0; for (const k in s.found) if (PLACE[k]) t += 15; return t + Math.min(HIDS, s.stats?.hid || 0) * HID; }
export const spent = s => GEAR.reduce((t, g) => { for (let i = 0; i < (s.gear[g.id] || 0); i++) t += g.cost[i]; return t; }, 0);
export const points = s => earned(s) - spent(s);
const MIGRATE = { 1: s => { const f = fresh({ body: s.body }); for (const k of Object.keys(s)) delete s[k]; Object.assign(s, f); s.flags.moved = true; },   // the island game was a different game: its players start again, aboard
  2: s => { s.read = s.met?.odessa ? ['rules'] : []; delete s.met; (s.flags ||= {}).alone = true; s.v = 3; } };                    // the version with a crew: the same dive, but now you are alone

export function migrate(s) { if (!s || typeof s !== 'object') return null; let g = 0; while (s.v < VERSION && MIGRATE[s.v] && g++ < 50) MIGRATE[s.v](s); return s.v === VERSION ? s : null; }
const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, int = (v, lo, hi, d) => Math.round(num(v, lo, hi, d));
// returns a clean copy (unknown fields dropped, numbers inside their limits) or null when it is not a save at all
export function sanitize(s) {
  s = migrate(s && typeof s === 'object' ? JSON.parse(JSON.stringify(s)) : null); if (!s) return null; const f = fresh(), o = { ...f, v: VERSION, rev: int(s.rev, 0, 1e9, 0), made: num(s.made, 0, 9e15, f.made), saved: num(s.saved, 0, 9e15, 0), secs: num(s.secs, 0, 1e9, 0), t: num(s.t, 0, 1e9, f.t), body: s.body === 'b' ? 'b' : 'a', shot: int(s.shot, 1, 1e9, 1) }; o.plays = o.rev;
  const fin = v => typeof v === 'number' && isFinite(v), pos = p => p && fin(p.x) && fin(p.z) && fin(p.y) && Math.abs(p.x - LIMIT.x) < 4000 && Math.abs(p.z - LIMIT.z) < 4000 ? { x: +p.x, y: num(p.y, -400, 20, -20), z: +p.z, yaw: num(p.yaw, -1e4, 1e4, 0) } : null; o.sub = pos(s.sub); const p = pos(s.p); o.p = p && { ...p, in: !!s.p.in, pitch: num(s.p.pitch, -2, 2, 0), air: num(s.p.air, 0, 1, 1) };
  for (const g of GEAR) o.gear[g.id] = int(s.gear?.[g.id], 0, g.cost.length, 0);
  for (const S of SUBJECTS) { const b = s.book?.[S.id]; if (b && typeof b === 'object') { const n = int(b.n, 0, 1e6, 0), m = int(b.m, 0, 7, 0); if (n) o.book[S.id] = { n, s: int(b.s, 0, 3, 0), t: num(b.t, 0, 1e9, 0), m }; } }
  for (const q of PLACES) if (s.found?.[q.id]) o.found[q.id] = num(s.found[q.id], 0, 1e12, 1); o.pages = PAGES.map(l => l.id).filter(l => (s.pages || []).includes?.(l)); o.quest = { i: int(s.quest?.i, 0, QUESTS.length - 1, 0), n: int(s.quest?.n, 0, 1000, 0) }; o.read = NOTES.map(n => n.id).filter(n => (s.read || []).includes?.(n));
  const pic = (a, card) => a && Number.isInteger(a.i) && a.i > 0 && SUBJECT[a.s] ? { i: a.i, s: a.s, st: int(a.st, 0, 3, 0), t: num(a.t, 0, 1e9, 0), at: PLACE[a.at] ? a.at : null, d: int(a.d, 0, 400, 0), ...(card ? { m: int(a.m, 0, 7, 0) } : { k: !!a.k }), ...(a.x ? { x: 1 } : {}) } : null, arr = x => Array.isArray(x) ? x : [];
  o.album = arr(s.album).slice(-ALBUM).map(a => pic(a)).filter(Boolean); o.card = arr(s.card).slice(0, 40).map(a => pic(a, 1)).filter(Boolean); o.todo = arr(s.todo).slice(0, 200).filter(x => Array.isArray(x) && o.book[x[0]] && x[1] >= 0 && x[1] < 3 && !(o.book[x[0]].m >> x[1] & 1)).map(x => [x[0], x[1] | 0, int(x[2], 0, 1e9, 0)]);
  for (const k in f.stats) o.stats[k] = num(s.stats?.[k], 0, 1e12, f.stats[k]); for (const k in s.flags || {}) if (/^[a-z0-9_]{1,20}$/.test(k) && Object.keys(o.flags).length < 60) o.flags[k] = s.flags[k] === true ? true : num(s.flags[k], -1e12, 1e12, 0);
  while (spent(o) > earned(o)) { const g = [...GEAR].sort((a, b) => (o.gear[b.id] ? b.cost[o.gear[b.id] - 1] : 0) - (o.gear[a.id] ? a.cost[o.gear[a.id] - 1] : 0))[0]; if (!o.gear[g.id]) break; o.gear[g.id]--; }     // gear nobody paid for is taken back
  o.best = earned(o); return o;
}
// is this save something real play could have produced from the previous one? (server side)
export function plausible(prev, next, elapsedMs) {
  if (prev && prev.made !== next.made) prev = null;      // a new voyage is judged on its own
  const n = notesOf(next); if (!prev) return n > 8 + next.secs * .12 ? 'too much progress for the time played' : null;
  const dt = Math.max(0, next.secs - prev.secs), real = elapsedMs / 1000 + 90; if (next.rev < prev.rev) return 'older save'; if (dt > real * 1.25 + 60) return 'time ran too fast'; if (n - notesOf(prev) > 14 + dt * .15) return 'research grew too fast'; if (n < notesOf(prev) || next.quest.i < prev.quest.i) return 'progress went backwards'; return null;
}
// two copies of a save: which one holds everything the other does? 'a', 'b', or 'ask' when they went separate ways
export function newer(a, b) {
  if (!a || !b) return a ? 'a' : 'b'; const has = (x, y) => x.rev >= y.rev && x.secs >= y.secs - 5 && notesOf(x) >= notesOf(y) && x.quest.i >= y.quest.i, small = x => x.secs < 150 && notesOf(x) < 2;
  if (a.made === b.made) return has(a, b) ? 'a' : has(b, a) ? 'b' : 'ask'; return small(a) ? 'b' : small(b) ? 'a' : 'ask';
}
export function checksum(str) { let a = 0x811c9dc5, b = 5381; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
export const pack = s => { const j = JSON.stringify(s); return JSON.stringify({ plays: s.rev, best: s.best, owned: [], c: checksum(j), s: j }); };
export function unpack(str) { try { const o = JSON.parse(str); if (typeof o.s !== 'string' || o.c !== checksum(o.s)) return null; return sanitize(JSON.parse(o.s)); } catch (e) { return null; } }
