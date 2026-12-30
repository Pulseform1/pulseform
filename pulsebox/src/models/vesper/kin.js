/* The cognitos Vesper has poured in the moth cage, and what they are poured from. rules only: nothing in here needs a screen (rite.js shows it, battle.js uses it). node kin.test.mjs checks it.
   an ember is what is left when one of the shapes in the tower goes out. it was never anybody's light. two of them, or one and a cognito he has already made, go into one jar, and something wakes up.
   m.kin: { em: { fire: 2 }, have: { lamp: { deck, shine } }, with: ['queen', 'lamp'], on: 'queen' }. only the one that is out (on) has its moves in m.lv.deck; everybody else's wait in have */
import { POURED, LEARN, SLOTS, src, arrange, isBuff, thing } from './level.js';
export const CARRY = 3, EMBERS = { fire: { n: 'Fire ember', c: '#ff9a4a' }, ice: { n: 'Ice ember', c: '#8fd4ff' }, bolt: { n: 'Lightning ember', c: '#ffe27a' }, gale: { n: 'Wind ember', c: '#8df0a0' }, moon: { n: 'Moon ember', c: '#c9b0ff' }, steel: { n: 'Steel ember', c: '#f4eefc' } }, KINDS = Object.keys(EMBERS), FULL = 9;
/* who they are. ac to dark: their colours on a page. from: the level he has to be */
export const WHO = {
  queen: { n: 'Lantern Queen', ac: '#6fe6bd', ac2: '#c9ffe9', un: '#8a45f0', deep: '#58d9ad', dark: '#2a1440', el: 'moon', line: 'She came when you said her name.' },
  lamp: { n: 'Long Lamplighter', ac: '#ffb648', ac2: '#fff0c4', un: '#1f5f86', deep: '#f0862a', dark: '#10233a', el: 'fire', from: 1, line: 'He lights them. He puts them out, too.' },
  usher: { n: 'Winter Usher', ac: '#9fe8ff', ac2: '#ecfbff', un: '#3d57c4', deep: '#6fc4f0', dark: '#131f4a', el: 'ice', from: 1, line: 'He holds the door. It’s always cold out.' },
  stitch: { n: 'Madame Selvedge', ac: '#ff7fd0', ac2: '#ffe0f3', un: '#6a2f9a', deep: '#f0449a', dark: '#2a1238', el: 'steel', from: 1, line: 'She can take in anything. Including you.' },
  nine: { n: 'Madam Ninepin', ac: '#ff6f8a', ac2: '#ffe0d8', un: '#6a22a0', deep: '#e8405e', dark: '#230d38', el: 'bolt', from: 5, line: 'Eight lives down. She’s not worried.' },
  ouro: { n: 'Dame Ouroline', ac: '#b6ff6a', ac2: '#f2ffd4', un: '#8a2f74', deep: '#6fc93a', dark: '#0f2f2c', el: 'gale', from: 7, line: 'Don’t hum along.' },
  bell: { n: 'Sexton Vane', ac: '#8ff2c0', ac2: '#e2fff0', un: '#8a2a40', deep: '#4fc494', dark: '#2a0f1e', el: 'steel', from: 9, line: 'He’s got a key. Nobody knows what for.' },
  moon: { n: 'Captain Halfmoon', ac: '#b48cff', ac2: '#efe4ff', un: '#26348a', deep: '#8a5cf0', dark: '#15123c', el: 'moon', from: 12, line: 'Half of him is on your side. So is the other half.' }
};
/* what two of them make. the order does not matter */
const MIX = { 'fire fire': 'lamp', 'fire gale': 'lamp', 'fire ice': 'lamp', 'ice ice': 'usher', 'gale ice': 'usher', 'ice steel': 'usher', 'steel steel': 'stitch', 'gale steel': 'stitch', 'fire steel': 'stitch', 'bolt gale': 'nine', 'bolt moon': 'nine', 'bolt ice': 'nine', 'gale gale': 'ouro', 'gale moon': 'ouro', 'fire moon': 'ouro', 'bolt bolt': 'bell', 'bolt steel': 'bell', 'bolt fire': 'bell', 'moon moon': 'moon', 'moon steel': 'moon', 'ice moon': 'moon' };
export const mix = (a, b) => MIX[[a, b].sort().join(' ')];
/* the kind of ember something counts as: an ember is itself, a cognito is what it is made of */ export const kindOf = x => EMBERS[x] ? x : WHO[x].el;
/* what an attack leaves behind, when whatever used it goes out */ export const emberOf = el => EMBERS[el] ? el : 'steel';
export const none = () => ({ em: {}, have: {}, with: ['queen'], on: 'queen' });
export const gather = (m, k, n = 1) => { const E = (m.kin ??= none()).em, was = E[k] || 0; E[k] = Math.min(FULL, was + n); return E[k] - was; };
/* everything that could go in a jar: embers he has, and cognitos he has made. never the Queen */
export const shelf = m => [...KINDS.filter(k => m.kin.em[k]).map(k => ({ id: k, n: EMBERS[k].n, c: EMBERS[k].c, has: m.kin.em[k] })), ...POURED.filter(k => m.kin.have[k]).map(k => ({ id: k, n: WHO[k].n, c: WHO[k].ac, cog: 1, has: 1 }))];
/* what would come of it. old: he has one already, and it only gets brighter. shut: the level it needs. loses: which cognito goes into the jar for good */
export const would = (m, a, b) => { if (!a || !b || a === b && !(EMBERS[a] && m.kin.em[a] > 1)) return null; const id = mix(kindOf(a), kindOf(b)), L = [a, b].filter(x => !EMBERS[x]); return { id, old: !!m.kin.have[id] && !L.includes(id), shut: m.lv.l < WHO[id].from ? WHO[id].from : 0, loses: L, gives: [...new Set(L.flatMap(x => deckOf(m, x)))].filter(q => !knows(id, m.lv.l).includes(q)) }; };
const knows = (id, l) => LEARN[id].filter(s => s.lv <= l).slice(1 - SLOTS).map(s => s.id);
/* somebody's moves, whether they are out or not */
export const deckOf = (m, id) => m.kin.on === id ? m.lv.deck : id === 'queen' ? m.kin.queen || [] : m.kin.have[id].deck;
/* who is out. his own numbers go with it: moves, what he is weak to, how hard he hits */
export const swap = (m, id) => { const K = m.kin; if (K.on === id) return m; if (K.on === 'queen') K.queen = m.lv.deck; else if (K.have[K.on]) K.have[K.on].deck = m.lv.deck; K.on = id; m.lv.deck = id === 'queen' ? K.queen : K.have[id].deck; return dress(m); };
/* the names and the colours that go with whoever it is */
export const dress = m => { const K = m.kin, W = WHO[K.on]; m.cog = K.on === 'queen' ? null : K.on; m.shine = K.on === 'queen' ? 0 : K.have[K.on].shine || 0; m.who = W.n; m.call = 'Call ' + (K.on === 'queen' ? 'the ' : '') + W.n; arrange(m); if (m.mhp) { m.hp = Math.min(m.hp, m.mhp); m.gl = Math.min(m.gl, m.mgl); } return m; };
/* it is done. keep: a move from the cognito that went in. answers with who woke up, and whether they were new */
export const pour = (m, a, b, keep) => { const w = would(m, a, b); if (!w || w.shut) return null; const K = m.kin; for (const x of [a, b]) if (EMBERS[x]) { if (!--K.em[x]) delete K.em[x]; } else { if (K.on === x) swap(m, 'queen'); if (x !== w.id) { delete K.have[x]; K.with = K.with.filter(q => q !== x); } } if (K.have[w.id]) { const h = K.have[w.id]; h.shine = Math.min(5, (h.shine || 0) + 1); if (K.on === w.id) dress(m); if (w.gives.includes(keep) && !h.deck.includes(keep) && h.deck.length < SLOTS) h.deck.push(keep); return { id: w.id, fresh: false, shine: h.shine }; } K.have[w.id] = { deck: [...knows(w.id, m.lv.l), ...(w.gives.includes(keep) ? [keep] : [])], shine: 0 }; if (K.with.length < CARRY) K.with.push(w.id); return { id: w.id, fresh: true, shine: 0 }; };
/* who comes with him: at most three, and somebody always does. true if it changed */
export const take = (m, id) => { const K = m.kin; if (K.with.includes(id)) { if (K.with.length < 2) return false; K.with = K.with.filter(q => q !== id); if (K.on === id) swap(m, K.with[0]); return true; } if (K.with.length >= CARRY) return false; K.with.push(id); return true; };
/* he went up a level: the ones who are not out learn as well, if they have the room */
export const learnAll = (m, from) => { for (const id of ['queen', ...Object.keys(m.kin.have)]) { if (id === m.kin.on) continue; const D = deckOf(m, id); for (const s of LEARN[id === 'queen' ? m.id : id]) if (s.lv > from && s.lv <= m.lv.l && !D.includes(s.id) && D.length < SLOTS) D.push(s.id); } };
export const keepKin = m => m.kin && JSON.parse(JSON.stringify({ ...m.kin, ...(m.kin.on === 'queen' ? { queen: m.lv.deck } : { have: { ...m.kin.have, [m.kin.on]: { ...m.kin.have[m.kin.on], deck: m.lv.deck } } }) }));
export const openKin = (m, q) => { const good = D => Array.isArray(D) ? D.filter(id => isBuff(id) || thing(id)) : []; const K = m.kin = none(); if (q) { for (const k of KINDS) if (q.em && q.em[k] > 0) K.em[k] = Math.min(FULL, q.em[k]); for (const k of POURED) if (q.have && q.have[k]) { const d = good(q.have[k].deck); K.have[k] = { deck: d.some(x => !isBuff(x)) ? d : knows(k, m.lv.l), shine: Math.min(5, q.have[k].shine || 0) }; } K.with = (q.with || []).filter((k, i, L) => (k === 'queen' || K.have[k]) && L.indexOf(k) === i).slice(0, CARRY); if (!K.with.length) K.with = ['queen']; if (q.on !== 'queen' && K.with.includes(q.on)) { K.on = q.on; K.queen = good(q.queen); if (!K.queen.length) K.queen = LEARN[m.id].filter(s => s.lv <= m.lv.l).slice(-SLOTS).map(s => s.id); m.lv.deck = K.have[q.on].deck; } } return dress(m); };
export { src };
