  /* ---------- answers, rarity, the day's prompts, the server tally and the save ---------- */
  const PER_DAY = 7, ASK_T = 25;
  // how far one answer's rarity launches you: its odds are scaled down so that seven of the rarest answers in a row
  // (each about 1 in 1,000) just reach the top, 1 in a pulse-billion, and nothing goes past it
  const LIFT = .45, TOP = 9;
  // how much a prompt's built-in "how common" weights count, in players: real answers from real players outweigh them
  // more and more as the day goes on
  const PRIOR = .6;
  // tidy what was typed: lower case, letters and digits only, no "a", "an" or "the" in front
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|an|the) /, '');
  const key = s => norm(s).replace(/ /g, '');
  // how many slips apart two spellings are: a letter added, dropped or changed, or two letters swapped, each count one
  function lev(a, b, max) { if (Math.abs(a.length - b.length) > max) return max + 1; let pp = null, prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const cur = [i]; let lo = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1); cur[j] = v; if (v < lo) lo = v; } if (lo > max) return max + 1; pp = prev; prev = cur; } return prev[b.length]; }
  // the extra answers (21-more.js) and whole lists that also count for another prompt: a fish lives in the sea, a fruit can be in
  // a kitchen. Extras go after the first list, so an answer's number never changes; they all count as rare, but they don't
  // change how rare anything else is
  const ALSO = { sea: ['sea2'], fly: ['bird', 'insect'], pet: ['dog'], mammal: ['dog', 'bigcat'], body: ['bone'], wheels: ['vehicle'], planetfeature: ['planet', 'constellation', 'space'], space: ['planet', 'constellation'],
    kitchen: ['fruit', 'veg', 'spice', 'cheese', 'pasta', 'breakfast', 'nut'], breakfast: ['fruit'], dessert: ['sweet'], sweet: ['dessert'], fruit: ['berry'], camp: ['clothing', 'hat', 'shoe'], seaside: ['sea', 'clothing'], round: ['berry'], bathroom: ['clothing'] };
  const NOT = { fly: /penguin|ostrich|emu\b|cassowary|kiwi|rhea\b|kakapo|dodo|moa\b|spider|scorpion|tarantula|tick\b|mite\b|centipede|millipede|worm|slug|snail|woodlouse|roly poly|silverfish|flea|lice|louse|caterpillar|larva|maggot|grub|nymph|daddy|springtail|harvestman/i,
    wheels: /boat|ship|yacht|canoe|kayak|raft|ferry|barge|sled|sleigh|toboggan|luge|submarine|balloon|blimp|zeppelin|hovercraft|rocket|jet ski|snowmobile|gondola|glider|drone|sub\b|liner|sail|craft\b|schooner|sloop|frigate|destroyer|cruiser$|galleon|dinghy|catamaran|tanker$|bobsled|chairlift|elevator|parachute|torpedo|missile/i };
  const EX = {}, extras = pid => EX[pid] || (EX[pid] = (MORE[pid] || '').split(',').filter(Boolean).map(s => { const w = s.split('/'); return [w[0], 1, ...w.slice(1)]; }));
  // each prompt's answers, indexed the first time it is asked: every spelling (with and without spaces) points at its answer.
  // B is how many are in the first list
  const PIDX = {}, BYID = {}; for (const P of PROMPTS) { BYID[P.id] = P; P.base = P.a.map(a => a.slice()); let I = null; Object.defineProperty(PIDX, P.id, { enumerable: true, get: () => I || (I = indexOf(P)) }); }
  const LITTLE = /^(name|an?|that|is|in|you|can|the|or|of|a|to|for|with|used|find|see|might|from|when|take|has|have|it|find|lives|something|people|made|built|eat|no|brand|names|starts|letter|rhymes|word|3|z|star|moon|animal|keep|as|big|member)$/;
  function indexOf(P) { const m = new Map(), B = P.base.length;
    const put = (s, i) => { const k = key(s); if (k && !m.has(k)) m.set(k, i); };
    const one = (a, i) => { for (const s of [a[0], ...a.slice(2)]) { put(s, i); const k = key(s); if (k.length > 4 && k.endsWith('s') && !k.endsWith('ss')) { const k2 = k.slice(0, -1); if (!m.has(k2)) m.set(k2, i); } } };
    P.base.forEach(one);
    const add = e => { const w = [e[0], ...e.slice(2)], hit = w.find(s => m.has(key(s))); let i; if (hit != null) i = m.get(key(hit)); else { i = P.a.length; P.a.push([e[0], 1]); } for (const s of w) put(s, i); };
    extras(P.id).forEach(add);
    for (const o of ALSO[P.id] || []) { const no = NOT[P.id]; for (const e of BYID[o].base.concat(extras(o))) if (!no || !no.test(e[0])) add(e); }
    // the prompt's own words can be left on: "golden retriever dog", "yellow car", "the river Thames"
    const gen = new Set(); for (const w of norm(P.q).split(' ')) if (!LITTLE.test(w)) { gen.add(w); gen.add(w.endsWith('s') ? w.slice(0, -1) : w + 's'); }
    ({ river: ['river'], mountain: ['mount', 'mt', 'mountains', 'mountain', 'range', 'peak'], ocean: ['sea', 'ocean'], colour: ['color', 'colour'], sea2: ['fish'], gem: ['stone', 'gem', 'crystal'], bigcat: ['cat'], dance: ['dance', 'dancing'], genre: ['music'], myth: ['monster'], round: ['round'], state: ['state'], tree: ['tree'], flower: ['flower'], hat: ['hat'], shoe: ['shoe', 'shoes'] }[P.id] || []).forEach(w => gen.add(w));
    return { P, m, gen, B, W: P.base.reduce((n, a) => n + a[1], 0) }; }
  const FILL = /^(my|your|some|left|right|big|small|little|large|old|new|really|very|like|maybe|um|its|it s|i|think|say|kind|type|types|sort|pair|piece|bit|of|an?|the)$/;
  // a spelling as it stands, or its singular
  function exact(I, k) { if (!k) return -1; const t = [k]; if (k.endsWith('ies')) t.push(k.slice(0, -3) + 'y'); if (k.endsWith('ves')) t.push(k.slice(0, -3) + 'f', k.slice(0, -3) + 'fe'); if (k.endsWith('es')) t.push(k.slice(0, -2)); if (k.endsWith('s')) t.push(k.slice(0, -1)); else t.push(k + 's'); if (k.length > 5) { if (k.endsWith('ing')) t.push(k.slice(0, -3), k.slice(0, -3) + 'e'); if (/gray/.test(k)) t.push(k.replace('gray', 'grey')); if (/color/.test(k)) t.push(k.replace('color', 'colour')); } for (const s of t) if (I.m.has(s)) return I.m.get(s); return -1; }
  // how many typing slips are let through: the longer the word, the more
  const slips = n => n < 4 ? 0 : n < 7 ? 1 : n < 12 ? 2 : 3;
  function near(I, k) { const max = slips(k.length); if (!max) return -1; let best = -1, bd = max + 1; for (const [s, i] of I.m) { if (Math.abs(s.length - k.length) > max || s.length < 4) continue; const lim = Math.min(max, slips(s.length)), d = lev(k, s, lim); if (d > lim || d >= bd && !(d === bd && i < best)) continue; if (s[0] !== k[0] && (d > 1 || k.length < 7)) continue; bd = d; best = i; } return best; }
  // which answer the typing means (or -1): the spelling itself, then with the extra words left off, then with small typos
  const TIGHT = { rhymestar: 1, rhymemoon: 1, zword: 1, threeanimal: 1 };
  function match(pid, txt) { const I = PIDX[pid], k = key(txt); if (!I || !k) return -1; let i = exact(I, k); if (i >= 0) return i; if (TIGHT[pid]) return -1;
    let w = norm(txt).split(' '), v = w; const cut = () => { v = w.filter(x => !I.gen.has(x)); return exact(I, w.join('')) >= 0 ? exact(I, w.join('')) : v.length && v.length < w.length ? exact(I, v.join('')) : -1; };
    i = cut(); while (i < 0 && w.length > 1 && FILL.test(w[0])) { w = w.slice(1); i = cut(); } if (i >= 0) return i;
    i = near(I, w.join('')); if (i < 0 && v.length && v.length < w.length) i = near(I, v.join('')); if (i >= 0) return i;
    // "eggs and bacon": the first of the two counts
    const two = norm(txt).split(/ (?:and|or) /); if (two.length > 1) for (const t of two) { i = exact(I, key(t)); if (i >= 0) return i; } return -1; }
  const akey = (pid, i) => key(PIDX[pid].P.a[i][0]).slice(0, 40);
  // the odds: how many players (built-in guess plus everyone who answered today) gave this answer, out of how many in all
  function odds(pid, i, live) { const I = PIDX[pid], a = I.P.a[i], lc = live && live.c ? live.c[akey(pid, i)] || 0 : 0, lt = live ? live.t || 0 : 0;
    const n = a[1] * PRIOR + lc, t = I.W * PRIOR + lt; return Math.max(1, t / Math.max(.6, n)); }
  // what the others said most, and a few rare ones you could have tried
  function popular(pid, live, k) { const I = PIDX[pid]; return I.P.a.map((a, i) => [i, 1 / odds(pid, i, live)]).sort((x, y) => y[1] - x[1]).slice(0, k); }
  function rareOnes(pid, k, avoid) { const I = PIDX[pid], r = rng(hash(pid + (avoid || 0))); return I.P.a.slice(0, I.B).map((a, i) => [i, a[1] + r() * .5]).filter(x => x[0] !== avoid).sort((x, y) => x[1] - y[1]).slice(0, 12).sort(() => r() - .5).slice(0, k).map(x => x[0]); }
  // big odds in words: 1 in 3.4 million, 1 in a pulse-billion, 1 in 2.1 pulse-trillion
  const BIG = [[1e18, 'pulse-quintillion'], [1e15, 'pulse-quadrillion'], [1e12, 'pulse-trillion'], [1e9, 'pulse-billion'], [1e6, 'million']];
  function oddsTxt(N) { N = Math.max(1, N); for (const [v, w] of BIG) if (N >= v) { const x = N / v; if (N >= 1e21) return '1 in ' + Math.round(N / 1e18).toLocaleString('en-US') + ' pulse-quintillion'; return '1 in ' + (x < 1.05 && w.startsWith('pulse') ? 'a ' : x < 10 ? x.toFixed(1).replace(/\.0$/, '') + ' ' : Math.round(x) + ' ') + w; } return '1 in ' + Math.round(N).toLocaleString('en-US'); }
  const oddsShort = N => { N = Math.max(1, N); for (const [v, w] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (N >= v) return (N / v < 10 ? (N / v).toFixed(1).replace(/\.0$/, '') : Math.round(N / v)) + w; return String(Math.round(N)); };
  // where the odds take you: one band of space for every ten times rarer
  const ZONES = [[0, 'Launch pad', '#9fd8ff'], [1, 'The clouds', '#cfefff'], [2, 'The sky\'s edge', '#7fb8ff'], [3, 'Low orbit', '#6aa0ff'], [4, 'The Moon', '#e8e6df'], [5, 'Mars', '#ff8a5c'],
    [6, 'The asteroid belt', '#c9a87c'], [7, 'Jupiter', '#f0c58a'], [8, 'Saturn\'s rings', '#f3d9a0'], [9, 'Edge of the galaxy: 1 in a pulse-billion', '#ffd76a']];
  const zoneOf = A => { let z = ZONES[0]; for (const q of ZONES) if (A >= q[0]) z = q; return z; };
  // today, for everyone: the date in UTC; the day's seven prompts come from it
  const today = () => new Date().toISOString().slice(0, 10);
  function dayPrompts(d) { const r = rng(hash('orbit' + d)), ids = PROMPTS.map(p => p.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, PER_DAY); }
  function freePrompts() { const ids = PROMPTS.map(p => p.id).filter(id => !dayPrompts(today()).includes(id)); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; } return ids.slice(0, PER_DAY); }
  /* the server tally: today's answer goes in, and what everyone said comes back. If the server can't be reached the game
     still works on the built-in guesses alone */
  async function sendAnswer(d, pid, k) {
    try { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 2500); const r = await fetch('/api/orbit/answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ d, p: pid, k: k || '' }), signal: ctl.signal }); clearTimeout(to); if (!r.ok) return null; const j = await r.json(); return j && j.c ? j : null; } catch (e) { return null; } }
  async function fetchDay(d, pids) { try { const r = await fetch('/api/orbit/day?d=' + d + '&p=' + pids.join(',')); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } }
  // the save: each day's launch, the best ever, the streak of days in a row
  let SV = null;
  function loadSave() { if (K.bot) { SV = { days: {}, best: 0, streak: 0, last: '', free: 0, seen: 1 }; return; } SV = K.save.orb || (K.save.orb = { days: {}, best: 0, streak: 0, last: '', free: 0, seen: 0 }); SV.days = SV.days || {}; const ks = Object.keys(SV.days).sort(); while (ks.length > 40) delete SV.days[ks.shift()]; }
  const persist = () => { if (!K.bot) K.persist(); };
