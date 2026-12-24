  /* ---------- the rules of a case (no drawing in here) ----------
     A run knows what has been looked at, said and tied together. Four goes at a pair that proves nothing, and people stop
     helping: you decide with what you have. */
  const PATIENCE = 4;
  function newRun(c, extra) {
    const r = { id: c.id, c, seen: {}, things: [], slips: [], ties: [], pat: PATIENCE, asked: {}, miss: 0, hints: 0 };
    for (const k in c.things) if (!c.things[k].at) r.things.push(k);
    if (extra) for (const s of extra) r.slips.push(s);
    return r;
  }
  const slipOf = (c, id) => {
    for (const p in c.people) { for (const l of c.people[p].say) if (Array.isArray(l) && l[1] === id) return { id, who: p, t: l[0] }; const a = c.people[p].ask || {}; for (const k in a) if (Array.isArray(a[k]) && a[k][1] === id) return { id, who: p, t: a[k][0] }; }
    return CHAT[id] ? { id, who: 'alder', t: CHAT[id] } : null;
  };
  const isSlip = (r, id) => r.slips.includes(id), looked = (r, id) => { const t = r.c.things[id]; return !t || t.f.every((_, i) => (r.seen[id] || {})[i]); };
  function look(r, id, i) { const t = r.c.things[id], s = r.seen[id] = r.seen[id] || {}; s[i] = 1; const g = t.f[i][2]; if (g && g.gives && !r.things.includes(g.gives)) { r.things.push(g.gives); return g.gives; } return null; }
  function ask(r, who, id) { const a = (r.c.people[who].ask || {})[id]; r.asked[who + id] = 1; if (!a) return { t: r.c.people[who].no }; if (Array.isArray(a)) { const fresh = !r.slips.includes(a[1]); if (fresh) r.slips.push(a[1]); return { t: a[0], slip: a[1], fresh }; } return { t: a }; }
  // a thing whose slip partner shares its name is told apart by which list it is in, so ids inside a case are never shared
  function tie(r, a, b) {
    if (a === b) return { no: 'same' };
    for (const id of [a, b]) if (r.c.things[id] && !looked(r, id)) return { no: 'look', id };
    const i = r.c.ties.findIndex(t => (t.a === a && t.b === b) || (t.a === b && t.b === a));
    if (i >= 0) { if (r.ties.includes(i)) return { no: 'had', tie: r.c.ties[i], i }; r.ties.push(i); return { ok: 1, tie: r.c.ties[i], i }; }
    if (r.pat <= 0) return { no: 'done' };
    r.pat--; r.miss++;
    const s = slipOf(r.c, b) && isSlip(r, b) ? slipOf(r.c, b) : isSlip(r, a) ? slipOf(r.c, a) : null;
    return { no: 'miss', who: s && s.who, left: r.pat };
  }
  // right: the bag went to the right place. proved: and a string you picked really shows it
  function judge(r, choice, picked) { const right = choice === r.c.right, good = picked.filter(i => r.ties.includes(i) && r.c.ties[i].out.length).length, need = r.c.need || 1; return { right: right && !(r.c.need && good < need), proved: good >= need, stars: right ? (good >= need ? 2 : 1) : 0 }; }
  function hint(r) {
    const left = r.c.ties.map((t, i) => i).filter(i => !r.ties.includes(i) && r.c.ties[i].out.length), have = id => r.things.includes(id) || r.slips.includes(id);
    if (r.c.ties.some((t, i) => r.ties.includes(i) && t.out.length)) { const out = new Set(); r.ties.forEach(i => r.c.ties[i].out.forEach(o => out.add(o))); if (Object.keys(r.c.choices).length - out.size <= 1) return "You've got it already! Look at your strings. Who's left standing?"; }
    const un = r.things.find(id => !looked(r, id)); if (un) return `Have a proper look at everything first. You haven't finished with the ${r.c.things[un].name.toLowerCase()}.`;
    const i = left.find(i => have(r.c.ties[i].a) && have(r.c.ties[i].b)); r.hints++;
    if (i === undefined) return r.c.scan ? "I'd put that bag through the scanner, me." : 'Ask them about the things. All of the things. People talk.';
    const t = r.c.ties[i], th = r.c.things[t.a], nm = th ? `the ${th.name.toLowerCase()}` : 'what people have said', sl = slipOf(r.c, r.c.things[t.b] ? t.a : t.b), n = r.hintAt === i ? ++r.hintN : (r.hintAt = i, r.hintN = 1);
    if (n === 1) return `Hmm. I'd think again about ${nm}.`;
    if (n === 2) return sl ? `Hold ${nm} up against something ${(r.c.people[sl.who] || FOLK[sl.who]).name} said.` : `Hold ${nm} up against another thing.`;
    return sl ? `"${sl.t.replace(/^\(.*?\) /, '')}" That, and ${nm}. Go on.` : `${nm} and the ${r.c.things[t.b].name.toLowerCase()}. Go on.`;
  }
  /* the four rules every case must pass. Returns what is wrong, or an empty list */
  function check(c) {
    const bad = [], ch = Object.keys(c.choices), ids = new Set(Object.keys(c.things)), sl = new Set(Object.keys(CHAT));
    for (const p in c.people) { const P = c.people[p]; for (const l of P.say) if (Array.isArray(l)) { if (ids.has(l[1])) bad.push('slip and thing share a name: ' + l[1]); sl.add(l[1]); } for (const k in P.ask || {}) { if (!ids.has(k)) bad.push(p + ' is asked about a missing thing ' + k); if (Array.isArray(P.ask[k])) { if (ids.has(P.ask[k][1])) bad.push('shared name ' + P.ask[k][1]); sl.add(P.ask[k][1]); } } if (!P.no) bad.push(p + ' has no shrug'); for (const k in c.things) if (!(P.ask || {})[k] && !c.made) bad.push('(note) ' + p + ' says nothing about ' + k); }
    const out = {}; for (const t of c.ties) { for (const x of [t.a, t.b]) if (!ids.has(x) && !sl.has(x)) bad.push('tie to missing ' + x); for (const o of t.out) { if (!ch.includes(o)) bad.push('rules out a missing choice ' + o); if (o === c.right) bad.push('rules out the right answer: ' + t.a + '+' + t.b); (out[o] = out[o] || []).push(t); } if (!t.say) bad.push('silent tie ' + t.a + '+' + t.b); }
    if (!ch.includes(c.right)) bad.push('no right answer'); for (const o of ch) { if (o !== c.right && !(out[o] || []).length) bad.push('nothing rules out ' + o); if (!c.end[o] && !c.final) bad.push('no ending for ' + o); }
    const good = c.ties.filter(t => t.out.length), hid = x => c.things[x] && (c.things[x].at === 'scan' || c.things[x].at === 'room');
    if (good.length < 2) bad.push('only one path'); if (!good.some(t => !hid(t.a) && !hid(t.b))) bad.push('needs quick hands');
    for (const o of ch) if (o !== c.right && !(out[o] || []).some(t => !hid(t.a) && !hid(t.b))) bad.push('(note) only a hidden thing rules out ' + o);
    for (const k in c.things) { const t = c.things[k]; if (!t.f || !t.f.length) bad.push(k + ' has nothing to find'); if (t.at === 'in' && !Object.values(c.things).some(q => q.f.some(f => f[2] && f[2].gives === k))) bad.push(k + ' can never be found'); if (t.at === 'scan' && !c.scan) bad.push(k + ' needs the scanner'); if (typeof ART !== 'undefined' && !ART[t.art]) bad.push('no picture: ' + t.art); }
    return bad;
  }
