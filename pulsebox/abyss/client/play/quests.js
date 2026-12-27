// Progress: the chapters, places found, Ines's pages, the crew's notes, research points, and the night the sea answers.
import * as THREE from 'three';
import { QUESTS, PAGES, NOTES, NOTE } from '../../shared/data/story.js'; import { PLACE } from '../../shared/data/places.js'; import { points, earned, rankOf } from '../../shared/save.js'; import { SUBJECT } from '../../shared/data/subjects.js'; import { GEAR_BY } from '../../shared/data/gear.js'; import { dayAt } from '../../shared/clock.js';
const nightOf = t => dayAt(t - 474), AT = Object.fromEntries(QUESTS.map((q, i) => [q.id, i])), HOME = AT.home;   // counts nights: the number changes at noon
export class Quests {
  constructor(G) { this.G = G; G.bus.on('*', (e, ...a) => this.event(e, a)); }
  load() { this.at = undefined; this.words = null; this.wait = 0; this.again = false; if (this.ev) { this.ev = null; this.G.sub.off = 0; this.G.life.quiet = 0; this.G.big?.stop(); } this.rank = rankOf(earned(this.G.state)).i; this.catch(); }
  get cur() { return QUESTS[this.G.state?.quest.i]; }
  get points() { return points(this.G.state); }
  // has a step of the story been finished
  past(id) { return id === null || this.G.state.quest.i > AT[id]; }
  seen() { const s = this.G.state, o = new Set(Object.keys(s.book)); for (const c of s.card) o.add(c.s); return [...o].filter(k => SUBJECT[k]?.k !== 'place').length; }
  event(e) { const s = this.G.state, q = this.cur; if (!q || !s || q.on !== e) return; s.quest.n = q.count === 'seen' ? this.seen() : s.quest.n + 1; if (s.quest.n >= (q.n || 1)) this.finish(); else this.G.bus.emit('quest', q, false); }
  // things done before their step came up count when it does
  done(q) { const s = this.G.state, b = s.book; if (/^page\d$/.test(q.on)) return s.pages.includes(q.on); if (/^read:/.test(q.on)) return s.read.includes(q.on.slice(5)); if (q.count === 'seen') { s.quest.n = this.seen(); return s.quest.n >= q.n; } if (q.on === 'note') return Object.values(b).some(x => x.m); if (q.on === 'built') return Object.values(s.gear).some(Boolean); if (q.on === 'snap:living') return this.seen() > 0; if (q.on === 'at:marigold') return this.at === 'marigold'; if (q.on === 'snap:leviathan') return !!b.leviathan || s.card.some(c => c.s === 'leviathan'); return false; }
  catch() { let g = 0; while (this.cur && !this.cur.free && this.done(this.cur) && g++ < 20) this.finish(true); }
  finish(quiet) { const G = this.G, s = G.state, q = this.cur; if (q.free) return; s.quest = { i: Math.min(QUESTS.length - 1, s.quest.i + 1), n: 0 }; G.bus.emit('questdone', q, quiet); if (!quiet) { this.words = (q.say || []).map(x => [...x]); this.catch(); } this.gain(); G.bus.emit('quest', this.cur, true); G.save('quest'); }
  // a new rank, if the points now allow it
  gain() { const r = rankOf(earned(this.G.state)); if (r.i > this.rank) { this.rank = r.i; this.G.bus.emit('rank', r); } }
  // write one of the notes waiting on the desk into the book
  note(k) { const s = this.G.state, t = s.todo[k]; if (!t) return null; s.todo.splice(k, 1); const b = s.book[t[0]]; b.m |= 1 << t[1]; this.G.bus.emit('note', t[0], t[1]); this.gain(); this.G.save('note'); return t; }
  build(id) { const G = this.G, s = G.state, g = GEAR_BY[id], c = g.cost[s.gear[id]]; if (c === undefined || c > this.points) { G.bus.emit('deny'); return false; } s.gear[id]++; G.bus.emit('built', id); G.save('built'); return true; }
  page(id) { const s = this.G.state; if (s.pages.includes(id)) return; s.pages.push(id); this.G.bus.emit('page', PAGES.find(p => p.id === id)); this.G.bus.emit(id); this.G.save('page'); }
  // ---- paper aboard: at each place the first one you have not read, or the last one. A new one is only ever put down while you are not looking
  papers() { const s = this.G.state, L = []; for (const at of new Set(NOTES.map(n => n.at))) { const l = NOTES.filter(n => n.at === at && this.past(n.from)), n = l.find(n => !s.read.includes(n.id)) || l[l.length - 1]; if (n) L.push(n); } if (s.quest.i >= AT.six && !s.pages.includes('page6')) L.push({ id: 'page6', at: 'desk' }); return L; }
  read(id) { const s = this.G.state, n = NOTE[id]; if (!n) return; const first = !s.read.includes(id); if (first) s.read.push(id); this.G.bus.emit('paper', n); if (first) { this.G.bus.emit('read', id); this.G.bus.emit('read:' + id); this.G.save('read'); } }
  // it looked for you and did not find you
  hid() { const s = this.G.state; s.stats.hid++; this.G.bus.emit('hid', s.stats.hid); this.gain(); this.G.save('hid'); }
  say(t) { this.G.bus.emit('say', 'You', t); }
  update(dt, tick) {
    if (this.words?.length && (this.words[0][0] -= dt) <= 0) this.say(this.words.shift()[1]);
    const G = this.G, s = G.state, p = G.player.pos; if (tick % 20 === 0) { const P = G.world.placeAt(p.x, p.z, p.y), at = P?.id || null; if (P && !s.found[at]) { s.found[at] = Math.round(G.t) || 1; G.bus.emit('found', P); this.gain(); G.save('found'); } if (at !== this.at) { this.at = at; G.bus.emit('place', at); if (at) G.bus.emit('at:' + at); } } s.stats.deepest = Math.max(s.stats.deepest, G.player.depth); this.call(dt);
  }
  // The tape in the machine by the radio. It works at night, with Lantern at the Long Drop. After the story: one night, one answer
  get tape() { const G = this.G, D = PLACE.drop, i = G.state.quest.i; return i >= AT.edge && !this.ev && Math.hypot(G.sub.pos.x - D.x, G.sub.pos.z - D.z) < D.r * 1.25; }
  canCall() { const G = this.G, s = G.state; return this.tape && !!G.big?.ready && G.R.light.night >= .8 && (s.quest.i < HOME || s.flags.called !== nightOf(G.t)); }
  play() { const G = this.G; if (this.canCall()) { this.again = true; return; } G.bus.emit('notice', G.R.light.night < .8 ? 'Nothing answers by day. She only ever played it at night.' : !G.big?.ready ? 'The tape is still winding back.' : 'It has already answered tonight. You do not want to ask twice.'); }
  // The night at the Long Drop. The tape runs, the boat goes dark by itself, and something comes up to look.
  call(dt) {
    const G = this.G, S = G.sub, c = this.ev; if (!c) { if (!this.again) return; this.again = false; if (!this.canCall()) return; if (G.state.quest.i >= HOME) G.state.flags.called = nightOf(G.t); this.ev = { t: 0, step: 0 }; G.bus.emit('callstart'); return; }
    c.t += dt; const L = G.big, at = (n, t, f) => { if (c.step === n && c.t > t) { c.step++; f(); } }; at(0, 1.2, () => G.bus.emit('playcall')); at(1, 11, () => { S.off = 200; G.bus.emit('powerdown'); }); at(2, 14, () => this.say('I did not switch that off.')); at(3, 20, () => { G.life.quiet = 60; G.bus.emit('hush'); }); at(4, 29, () => { G.bus.emit('answer', 1); G.bus.emit('call'); }); at(5, 42, () => { L.start(S, G.player); this.say('It is under the boat. If I want that picture, I have to go now.'); });
    if (c.step >= 6) { L.update(dt); if (L.done) { S.off = 0; this.ev = null; G.life.quiet = 0; G.bus.emit('powerup'); if (this.cur?.on === 'snap:leviathan') this.say('Gone. The tape is still in the machine.'); else { G.state.flags.seen = true; G.save('seen'); } } }
  }
}
