// Progress: the chapters, places found, Ines's pages, research points, and the night the sea answers.
import * as THREE from 'three';
import { QUESTS, PAGES } from '../../shared/data/story.js'; import { PLACE } from '../../shared/data/places.js'; import { points, earned, rankOf } from '../../shared/save.js'; import { SUBJECT } from '../../shared/data/subjects.js'; import { GEAR_BY } from '../../shared/data/gear.js'; import { dayAt } from '../../shared/clock.js';
const nightOf = t => dayAt(t - 474), HOME = QUESTS.findIndex(q => q.id === 'home');   // counts nights: the number changes at noon
export class Quests {
  constructor(G) { this.G = G; G.bus.on('*', (e, ...a) => this.event(e, a)); }
  load() { this.at = undefined; this.words = null; this.wait = 0; this.again = false; if (this.ev) { this.ev = null; this.G.sub.off = 0; this.G.life.quiet = 0; this.G.big?.stop(); } this.rank = rankOf(earned(this.G.state)).i; this.catch(); }
  get cur() { return QUESTS[this.G.state?.quest.i]; }
  get points() { return points(this.G.state); }
  seen() { const s = this.G.state, o = new Set(Object.keys(s.book)); for (const c of s.card) o.add(c.s); return [...o].filter(k => SUBJECT[k]?.k !== 'place').length; }
  event(e) { const s = this.G.state, q = this.cur; if (!q || !s || q.on !== e) return; s.quest.n = q.count === 'seen' ? this.seen() : s.quest.n + 1; if (s.quest.n >= (q.n || 1)) this.finish(); else this.G.bus.emit('quest', q, false); }
  // things done before their step came up count when it does
  done(q) { const s = this.G.state, b = s.book; if (/^page\d$/.test(q.on)) return s.pages.includes(q.on); if (q.count === 'seen') { s.quest.n = this.seen(); return s.quest.n >= q.n; } if (q.on === 'note') return Object.values(b).some(x => x.m); if (q.on === 'built') return Object.values(s.gear).some(Boolean); if (q.on === 'snap:living') return this.seen() > 0; if (q.on === 'at:marigold') return this.at === 'marigold'; if (q.on === 'snap:leviathan') return !!b.leviathan || s.card.some(c => c.s === 'leviathan'); return false; }
  catch() { let g = 0; while (this.cur && !this.cur.free && this.done(this.cur) && g++ < 20) this.finish(true); }
  finish(quiet) { const G = this.G, s = G.state, q = this.cur; if (q.free) return; s.quest = { i: Math.min(QUESTS.length - 1, s.quest.i + 1), n: 0 }; G.bus.emit('questdone', q, quiet); if (!quiet) { this.words = (q.say || []).map(x => [...x]); this.catch(); } this.gain(); G.bus.emit('quest', this.cur, true); G.save('quest'); }
  // a new rank, if the points now allow it
  gain() { const r = rankOf(earned(this.G.state)); if (r.i > this.rank) { this.rank = r.i; this.G.bus.emit('rank', r); } }
  // write one of the notes waiting on the desk into the book
  note(k) { const s = this.G.state, t = s.todo[k]; if (!t) return null; s.todo.splice(k, 1); const b = s.book[t[0]]; b.m |= 1 << t[1]; this.G.bus.emit('note', t[0], t[1]); this.gain(); this.G.save('note'); return t; }
  build(id) { const G = this.G, s = G.state, g = GEAR_BY[id], c = g.cost[s.gear[id]]; if (c === undefined || c > this.points) { G.bus.emit('deny'); return false; } s.gear[id]++; G.bus.emit('built', id); G.save('built'); return true; }
  page(id) { const s = this.G.state; if (s.pages.includes(id)) return; s.pages.push(id); this.G.bus.emit('page', PAGES.find(p => p.id === id)); this.G.bus.emit(id); this.G.save('page'); }
  update(dt, tick) {
    if (this.words?.length && (this.words[0][0] -= dt) <= 0) { const w = this.words.shift(); this.G.bus.emit('say', w[1], w[2]); }
    const G = this.G, s = G.state, p = G.player.pos; if (tick % 20 === 0) { const P = G.world.placeAt(p.x, p.z, p.y), at = P?.id || null; if (P && !s.found[at]) { s.found[at] = Math.round(G.t) || 1; G.bus.emit('found', P); this.gain(); G.save('found'); } if (at !== this.at) { this.at = at; G.bus.emit('place', at); if (at) G.bus.emit('at:' + at); } } s.stats.deepest = Math.max(s.stats.deepest, G.player.depth); this.call(dt);
  }
  // once it has been seen, the call can be played again: one night, one answer
  canCall() { const G = this.G, D = PLACE.drop, s = G.state; return s.quest.i >= HOME && !this.ev && !!G.big?.ready && G.R.light.night >= .8 && s.flags.called !== nightOf(G.t) && Math.hypot(G.sub.pos.x - D.x, G.sub.pos.z - D.z) < D.r * 1.25; }
  // The night at the Long Drop. Lantern waits over the edge, the engines stop, the call is played, and something comes up to look.
  call(dt) {
    const G = this.G, S = G.sub, q = this.cur, c = this.ev; if (!c) { if (q?.on !== 'call' && q?.on !== 'snap:leviathan' && !this.again) return; if (this.wait > 0) { this.wait -= dt; return; } const D = PLACE.drop; if (Math.hypot(S.pos.x - D.x, S.pos.z - D.z) > D.r * 1.25 || G.R.light.night < .8 || !G.big?.ready) return; if (this.again) G.state.flags.called = nightOf(G.t); this.again = false; this.ev = { t: 0, step: 0 }; G.bus.emit('callstart'); return; }
    c.t += dt; const L = G.big, at = (n, f) => { if (c.step === n) { c.step++; f(); } }; if (c.t > 4) at(0, () => { S.off = 200; G.bus.emit('say', 'Odessa', 'Engines off. Lights off. Nobody move.'); }); if (c.t > 11) at(1, () => { G.bus.emit('say', 'Tobias', 'Playing it back. Half speed.'); G.bus.emit('playcall'); }); if (c.t > 24) at(2, () => { G.life.quiet = 60; G.bus.emit('hush'); }); if (c.t > 33) at(3, () => { G.bus.emit('answer', 1); G.bus.emit('call'); }); if (c.t > 46) at(4, () => { L.start(S, G.player); G.bus.emit('say', 'Odessa', 'There. Below us. If you want your picture, go. Now.'); });
    if (c.step >= 5) { L.update(dt); if (L.done) { S.off = 0; this.ev = null; G.life.quiet = 0; if (this.cur?.on === 'snap:leviathan') { G.bus.emit('say', 'Tobias', 'Gone. We can call again.'); this.wait = 40; } else { s1(G); } } }
  }
}
const s1 = G => { G.state.flags.seen = true; G.save('seen'); };
