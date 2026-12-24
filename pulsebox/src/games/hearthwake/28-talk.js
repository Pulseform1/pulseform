  /* ---------- what realms think of each other, deals, war and peace ----------
     An opinion is a list of reasons that add up. Some are remembered and fade (mods), the rest are simply true right now. */
  const REASONS = { gift: 'Gifts between you', letter: 'Your last letter', caught: 'You took our Wayfarers', taker: 'You take cities that are not yours', taken: 'You took our city', broke: 'You broke your word', demand: 'What you made us hand over', refused: 'You turned us down', truce: 'You kept the Night Truce', war: 'You brought war', warmaker: 'You start wars', beside: 'You fought beside us', deal: 'Honest trade', freed: 'You gave a city back' };
  function opin(a, b, k, v, d) { if (a === b || a === MURK || b === MURK) return; const m = S.rel[a][b].mods, q = m[k]; if (q) { q.v = cl(q.v + v, -40, 24); q.d = d; } else m[k] = { v, d }; }
  const might = r => { let v = 0; for (const u of unitsOf(r)) { const U = UNITS[u.k]; if (U.cl !== 'civil') v += Math.pow(Math.max(U.str, U.rs || 0), 1.35) * (.4 + u.hp / 166); } return v * (1 + md(r, 'str') / 30); };
  const discN = r => Object.keys(S.realms[r].disc).length - 1;
  // what each leader loves and hates to see, tested on realm b by realm a
  const LOVES = {
    trade: (a, b, m) => S.realms[b].routes.length >= Math.max(2, m.routes), hunter: (a, b, m) => S.realms[b].kills + S.realms[b].holes * 3 >= Math.max(4 + S.age * 3, m.hunt), wild: (a, b) => S.turn > 12 && S.realms[b].cut <= 1 + S.age * 2, wise: (a, b, m) => discN(b) >= Math.max(4, m.disc), explorer: (a, b, m) => S.realms[b].seenN >= m.seen * 1.08, strong: (a, b) => might(b) >= might(a) * .95 && S.turn > 8,
  };
  const HATES = {
    oath: (a, b) => (S.realms[b].lies || 0) > 0, lazy: (a, b) => S.turn > 24 && S.realms[b].holes === 0, axe: (a, b) => S.realms[b].cut > 4 + S.age * 4, dim: (a, b) => S.turn > 20 && discN(b) <= discN(a) - 3, shut: (a, b, m) => S.turn > 20 && S.realms[b].seenN < m.seen * .72, crowd: (a, b) => closeCities(a, b, 6) >= 2,
  };
  function closeCities(a, b, d) { let n = 0; for (const c of S.cities) if (c.r === b) for (const q of S.cities) if (q.r === a && hexDist(c.t, q.t) <= d) { n++; break; } return n; }
  function means() { const L = S.realms.filter(q => q.alive), n = L.length || 1; return { routes: sum(L.map(q => q.routes.length)) / n + .5, hunt: sum(L.map(q => q.kills + q.holes * 3)) / n, disc: sum(L.map(q => discN(q.i))) / n + .5, seen: sum(L.map(q => q.seenN)) / n }; }
  // how close somebody is to winning, 0 to 1
  function nearWin(r) { const R = S.realms[r]; let v = 0; if (S.lens && S.lens.r === r) v = 1; else if (R.lens) v = .4 + R.lens * .18; if (R.fame > FAME_WIN() * .6 && songLead(r) > 1.1) v = Math.max(v, Math.min(1, R.fame / FAME_WIN()) * Math.min(1, songLead(r) / 1.5)); return Math.max(v, flamesOf(r) / flamesNeed() * .9); }
  /* a's opinion of b: [number, reasons] */
  function opinion(a, b) {
    const A = S.realms[a], B = S.realms[b], q = S.rel[a][b], why = [], add = (n, v) => { v = Math.round(v); if (v) why.push([n, v]); return v; }, F = FACS[A.fac]; let v = 0;
    if (q.love) v += add(`Loves ${F.lv}`, 10); if (q.hate) v += add(`Hates ${F.ht}`, -11); let n = 0; for (const z of A.routes) if (!z.dom && S.cities[z.to].r === b) n++; for (const z of B.routes) if (!z.dom && S.cities[z.to].r === a) n++; v += add('Caravans between you', Math.min(9, n * 3));
    if (q.pact) v += add('Pact of Light', 14); if (q.roads) v += add('Open roads', 3); if (dealsWith(a, b).length) v += add('Trading now', 4); const e = S.realms.filter(z => z.i !== a && z.i !== b && z.alive && S.rel[a][z.i].st === 'war' && S.rel[b][z.i].st === 'war').length; if (e) v += add('The same enemies', 6);
    const cl6 = q.close || 0; if (cl6) v += add('Cities close to ours', -Math.min(9, cl6 * 3) * (.6 + F.t.war * .6)); if (A.creed !== 'kin' && A.creed === B.creed) v += add('The same creed', 4); if (S.realms.some(z => z.i !== a && z.i !== b && z.alive && S.rel[a][z.i].pact && S.rel[b][z.i].st === 'war')) v += add('At war with our friend', -10);
    const w = S.age >= 2 ? nearWin(b) : 0; if (w > .5) v += add('Close to winning', -w * 14); if (B.human && S.o.level === 0) v += add('In a good mood', 6); if (B.human && S.o.level === 3) v += add('In a bad mood', -5);
    for (const k in q.mods) v += add(REASONS[k] || k, q.mods[k].v); return [v, why];
  }
  const MOODN = v => v >= 18 ? 'Friend' : v >= 6 ? 'Warm' : v > -6 ? 'Even' : v > -18 ? 'Cool' : 'Hostile';
  function talkTick() {
    const m = means(); for (const A of S.realms) for (const B of S.realms) {
      if (A === B || !A.alive || !B.alive) continue; const q = S.rel[A.i][B.i]; for (const k in q.mods) { const z = q.mods[k]; z.v = z.v > 0 ? Math.max(0, z.v - z.d) : Math.min(0, z.v + z.d); if (!z.v) delete q.mods[k]; }
      if (!A.met[B.i]) continue; if ((S.turn + A.i) % 3 === 0 || q.close === undefined) { const F = FACS[A.fac]; q.love = LOVES[F.love](A.i, B.i, m) ? 1 : 0; q.hate = HATES[F.hate](A.i, B.i, m) ? 1 : 0; q.close = closeCities(A.i, B.i, 6); } q.op = opinion(A.i, B.i)[0];
      if (q.st === 'war') { A.weary += .12; }
    }
  }

  /* ---------- war and peace ---------- */
  const nameOf = r => 'the ' + FACS[S.realms[r].fac].n, wars = r => S.realms.filter(q => q.i !== r && q.alive && S.rel[r][q.i].st === 'war').map(q => q.i);
  const both = (a, b, f) => { f(S.rel[a][b]); f(S.rel[b][a]); };
  function breakWord(a, b) { const A = S.realms[a]; A.lies = (A.lies || 0) + 1; for (const q of S.realms) if (q.i !== a && q.alive && q.met[a]) opin(q.i, a, 'broke', q.i === b ? -18 : -9, .1); }
  function declare(a, b, join) {
    const q = S.rel[a][b]; if (a === b || q.st === 'war' || !S.realms[a].alive || !S.realms[b].alive) return false; if (q.pact || S.turn < q.calm) breakWord(a, b);
    both(a, b, z => { z.st = 'war'; z.since = S.turn; z.roads = false; z.pact = false; z.truce = 0; }); S.deals = S.deals.filter(d => !((d.a === a && d.b === b) || (d.a === b && d.b === a))); S.realms[a].res = S.realms[b].res = null; opin(b, a, 'war', join ? -6 : -14, .15);
    if (!join) for (const z of S.realms) if (z.i !== a && z.i !== b && z.alive && z.met[a] && S.rel[z.i][b].st !== 'war') opin(z.i, a, 'warmaker', -4, .15); ev('war', { a, b }); for (const z of S.realms) if (z.human) news(z.i, z.i === b ? `${cap1(nameOf(a))} declared war on you` : z.i === a ? `You are at war with ${nameOf(b)}` : `${cap1(nameOf(a))} went to war with ${nameOf(b)}`, { ic: 'sword', big: 1, realm: z.i === b ? a : b });
    if (!join) for (const z of S.realms) if (z.i !== a && z.i !== b && z.alive && S.rel[z.i][b].pact) { if (S.rel[z.i][a].pact) { both(z.i, b, y => { y.pact = false; }); } else declare(z.i, a, true); }
    return true;
  }
  const cap1 = s => s[0].toUpperCase() + s.slice(1);
  function makePeace(a, b) {
    if (S.rel[a][b].st !== 'war') return false; both(a, b, z => { z.st = 'peace'; z.since = S.turn; z.calm = S.turn + 10; z.truce = 0; }); for (const r of [a, b]) S.realms[r].weary = Math.max(0, S.realms[r].weary - 6); goHome(a, b); goHome(b, a); ev('peace', { a, b });
    for (const z of S.realms) if (z.human) news(z.i, z.i === a || z.i === b ? `Peace with ${nameOf(z.i === a ? b : a)}` : `${cap1(nameOf(a))} and ${nameOf(b)} made peace`, { ic: 'talk', big: z.i === a || z.i === b ? 1 : 0, realm: z.i === a ? b : a }); return true;
  }
  // soldiers of a leave the land of b when they no longer have a reason to be there
  function goHome(a, b) { for (const u of unitsOf(a)) { if (realmAt(u.t) !== b || mayEnter(a, u.t, u.k)) continue; const s = slotOf(u.k); let at = -1; for (const j of within(u.t, 9)) if (realmAt(j) !== b && !s[j] && !isWater(S.map.terr[j]) === !isWater(S.map.terr[u.t]) && S.map.rel[j] !== R_MOUNT && !deepMurk(j) && S.vil[j] < 0 && S.hol[j] < 0 && mayEnter(a, j, u.k) && canPass(u, j)) { at = j; break; } if (at < 0) { removeUnit(u); continue; } s[u.t] = 0; const from = u.t; u.t = at; s[at] = u.id; u.ord = null; ev('fled', { u: u.id, from, t: at }); } }
  const toDawn = () => SPD().day + SPD().night - S.tin;
  function nightTruce(a, b) { both(a, b, z => { z.truce = S.turn + toDawn(); }); opin(a, b, 'truce', 5, .15); opin(b, a, 'truce', 5, .15); ev('truce', { a, b }); for (const z of [a, b]) news(z, `Night Truce with ${nameOf(z === a ? b : a)} until Dawn`, { ic: 'moon', big: 1, realm: z === a ? b : a }); }
  function setPact(a, b) { both(a, b, z => { z.pact = true; z.roads = true; }); deed(a, 'pact'); deed(b, 'pact'); ev('pact', { a, b }); for (const z of S.realms) if (z.human) news(z.i, z.i === a || z.i === b ? `Pact of Light with ${nameOf(z.i === a ? b : a)}: you share sight, and stand together if attacked` : `${cap1(nameOf(a))} and ${nameOf(b)} made a Pact of Light`, { ic: 'talk', big: z.i === a || z.i === b ? 1 : 0 }); look(a); look(b); }
  function endPact(a, b) { both(a, b, z => { z.pact = false; z.roads = false; }); breakWord(a, b); goHome(a, b); goHome(b, a); }

  /* ---------- deals ----------
     An offer is { give: [...], get: [...] } from the side of the one who makes it. Items: { k: 'ember', n }, { k: 'per', n } (Ember a turn),
     { k: 'lux', id }, { k: 'roads' }, { k: 'pact' }, { k: 'peace' }, { k: 'truce' }, { k: 'war', x: realm } */
  const DEALT = () => Math.round(20 * (SPD().k * .5 + .5));
  // what an item is worth to realm r, in Ember
  function worth(r, o, it, gets) {
    const n = citiesOf(r).length, op = S.rel[r][o].op, sc = (1 + S.age * .7) * SPD().k;
    if (it.k === 'ember') return it.n; if (it.k === 'per') return it.n * DEALT() * .78; if (it.k === 'lux') { const h = resOf(r)[it.id] || 0; return gets ? (h > 0 ? 2 : (12 + 9 * n) * sc) : h > 1 ? 4 * sc : (15 + 11 * n) * sc; }
    if (it.k === 'roads') return gets ? 6 * sc : op < -5 ? 60 * sc : Math.max(0, 9 - op) * sc; if (it.k === 'pact') return gets ? Math.max(0, op) * 2 * sc : op < 13 ? 1e5 : Math.max(0, 24 - op) * 9 * sc;
    if (it.k === 'peace') { const w = peaceWish(r, o); return gets ? Math.max(0, w) * 40 * sc : w > 0 ? 0 : -w * 90 * sc; } if (it.k === 'truce') return 0;
    if (it.k === 'war') return gets ? 60 * sc : S.rel[r][it.x].pact || wars(r).length || might(r) < might(it.x) * .7 ? 1e5 : Math.max(20, 90 + S.rel[r][it.x].op * 5 - FACS[S.realms[r].fac].t.war * 60) * sc; return 0;
  }
  // over 0: this realm would like the war with o to stop
  function peaceWish(r, o) { const q = S.rel[r][o], t = S.turn - q.since, a = might(r), b = might(o); let v = -.7 + Math.min(1.1, t / 16) + Math.min(.8, S.realms[r].weary / 25) + cl((b - a) / Math.max(a, b, 1), -1, 1) * .8 - FACS[S.realms[r].fac].t.war * .4; if (t < 5) v -= 1; if (!S.realms[r].human && S.realms[r].plan.goal === 'flame' && a > b) v -= .55; if (S.cities.some(c => c.orig === r && c.r === o)) v -= .15; if (S.tin > SPD().day * .8) v += .3; return v; }
  /* does realm r (a rival) take what o offers? offer is written from o's side */
  function judge(r, o, offer) { let v = 0; for (const it of offer.give) v += worth(r, o, it, true); for (const it of offer.get) v -= worth(r, o, it, false); const op = S.rel[r][o].op, sc = (1 + S.age * .7) * SPD().k, slack = cl(op, -20, 25) * .5 * sc; return { v: v + slack, ok: v + slack >= (offer.get.length ? 2 : -1e9) && (offer.give.length || offer.get.length) }; }
  const spare = (r, it) => it.k === 'ember' ? S.realms[r].ember >= it.n : it.k === 'per' ? S.realms[r].inc[EM] >= it.n * .8 || S.realms[r].ember > it.n * 25 : it.k === 'lux' ? (resOf(r)[it.id] || 0) > 0 : true;
  /* what r would want on top (o pays Ember) to say yes, or null when no Ember would do */
  function balance(r, o, offer) { const base = { give: offer.give.filter(i => i.k !== 'ember'), get: offer.get.filter(i => i.k !== 'ember') }, j = judge(r, o, base); if (j.v < -5000) return null; const had = S.realms[o].ember; if (j.v < 2) { const n = Math.ceil((2 - j.v) / 5) * 5; if (n <= had) return { give: base.give.concat({ k: 'ember', n }), get: base.get }; const p = Math.ceil((2 - j.v) / (DEALT() * .78)); return S.realms[o].inc[EM] >= p ? { give: base.give.filter(i => i.k !== 'per').concat({ k: 'per', n: p }), get: base.get } : null; } const n = Math.floor(Math.min(j.v * .8, S.realms[r].ember * .7) / 5) * 5; return { give: base.give, get: n >= 5 && base.give.length ? base.get.concat({ k: 'ember', n }) : base.get }; }
  function strike(a, b, offer) {
    // a made the offer, b took it
    const move = (from, to, it) => { if (it.k === 'ember') { const n = Math.min(it.n, S.realms[from].ember); S.realms[from].ember -= n; S.realms[to].ember += n; } else if (it.k === 'per') S.deals.push({ a: from, b: to, eg: it.n, until: S.turn + DEALT() }); else if (it.k === 'lux') S.deals.push({ a: from, b: to, give: it.id, until: S.turn + DEALT() }); else if (it.k === 'war') { declare(from, it.x); opin(to, from, 'beside', 10, .1); } };
    for (const [L, f, t] of [[offer.give, a, b], [offer.get, b, a]]) for (const it of L) { if (it.k === 'peace') makePeace(a, b); else if (it.k === 'truce') nightTruce(a, b); else if (it.k === 'pact') setPact(a, b); else if (it.k === 'roads') both(a, b, z => { z.roads = true; }); else move(f, t, it); }
    const gift = !offer.get.length && offer.give.some(i => i.k === 'ember' || i.k === 'lux' || i.k === 'per'); if (gift) { let v = 0; for (const it of offer.give) v += worth(b, a, it, true); opin(b, a, 'gift', Math.min(14, v / (9 * (1 + S.age * .8) * SPD().k)) * (1 + md(a, 'gift') / 100), .22); } else if (offer.give.length || offer.get.length) { opin(a, b, 'deal', 2, .08); opin(b, a, 'deal', 2, .08); }
    S.realms[a].res = S.realms[b].res = null; ev('deal', { a, b, offer }); for (const r of [a, b]) S.rel[r][r === a ? b : a].op = opinion(r, r === a ? b : a)[0]; return true;
  }
  /* a rival is told to hand over Ember. Works when they are scared enough */
  function demand(a, b) { const q = S.rel[b][a], n = Math.round(Math.min(S.realms[b].ember * .5, 40 * (1 + S.age) * SPD().k) / 5) * 5, yes = q.st !== 'war' && !q.pact && n >= 10 && might(a) > might(b) * (1.7 + FACS[S.realms[b].fac].t.war * .5); if (yes) { S.realms[b].ember -= n; S.realms[a].ember += n; } opin(b, a, 'demand', yes ? -12 : -7, .12); q.op = opinion(b, a)[0]; return yes ? n : 0; }

  /* ---------- offers to the player wait in S.asks until answered ---------- */
  function ask(from, to, kind, offer) { S.asks = S.asks || []; if (S.asks.some(q => q.from === from) || S.asks.length > 1) return; S.asks.push({ from, to, kind, offer, turn: S.turn }); ev('ask', { from, kind }); }
  function answer(yes) {
    const q = S.asks && S.asks.shift(); if (!q) return; const { from, to, kind, offer } = q;
    if (yes) { if (offer.give.every(i => spare(from, i)) && offer.get.every(i => spare(to, i))) strike(from, to, offer); else return false; if (kind === 'demand') { S.rel[from][to].mods.gift && delete S.rel[from][to].mods.gift; S.rel[from][to].calm = S.turn + 12; S.rel[to][from].calm = S.turn + 12; } } else { opin(from, to, 'refused', kind === 'demand' ? -6 : kind === 'truce' ? -4 : -1, .2); if (kind === 'demand') S.rel[from][to].spurned = S.turn; } return true;
  }
