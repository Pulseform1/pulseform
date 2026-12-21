  /* ---------- the run ---------- */
  // K.save.fob holds what lasts (notebook pages, endings seen, best run) and the run in progress, with a checkpoint
  // taken at the start of each era so a lost run can be retried from that era.
  const CARD = {}; for (const c of CARDS) CARD[c.id] = c;
  // the run's dice: a seeded run (the daily challenge) rolls the same numbers for everyone; others roll freely
  const RR = () => { if (run && run.rs != null) { let t = run.rs = (run.rs + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), 1 | t); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } return Math.random(); };
  const MK = METERS.map(q => q.k);
  // each era's cards pull the meters a little on average (cash mostly down). Worked out here and cancelled week by week,
  // so the game stays fair however the cards are written; the era's own burn and fade then add a steady, small pressure.
  const PULL = ERAS.map((E, e) => { const o = {}; let n = 0; for (const k of MK) o[k] = 0;
    for (const c of CARDS) { if (c.boss || c.back || c.sp || c.gold || (Array.isArray(c.era) ? c.era[0] : c.era || 0) !== e) continue; const fxs = [c.yes, c.no].filter(a => a && a.fx).map(a => a.fx); if (!fxs.length) continue; n++; for (const k of MK) o[k] += fxs.reduce((s2, fx) => s2 + (fx[k] || 0), 0) / fxs.length; }
    for (const k of MK) o[k] = n ? o[k] / n : 0; return o; });
  let SV = null, run = null, mode = 'play', cur = null, modeT = 0;
  function loadSave() {
    // the title screen's demo plays on a throwaway save, never the real one
    const base = () => ({ v: 1, pages: [], endings: {}, best: { nw: 0, era: 0 }, runs: 0, seen: false, run: null, check: null, decisions: 0, sparks: 0, un: [], looks: {}, daily: {}, mainRun: null, mainCheck: null });
    if (K.bot) { SV = Object.assign(base(), { seen: true }); return; }
    SV = K.save.fob = Object.assign(base(), K.save.fob || {});
    // eras used to be far longer: a run saved before the change is trimmed to the new length
    if (SV.run && !SV.run.sp) { SV.run.turn = Math.min(SV.run.turn, ERAS[SV.run.era].len - 1); fillRun(SV.run); }
  }
  const persist = () => { if (!K.bot) K.persist(); };
  const meters0 = () => ({ cash: 50, team: 50, tech: 50, hype: 50, backers: 50, planet: 50 });
  const has = k => SV.un.includes(k);
  // the run's extra parts (older saves get them filled in)
  function fillRun(r) { Object.assign(r, Object.assign({ builds: [], parts: {}, gad: {}, rage: 0, proof: 0, fav: {}, peek: 0, shield: 0, wind: 0, windOk: 0, sp: null }, r)); if (!r.sp) r.sp = plan(r, r.era); }
  // when this era's special moments happen: two builds, a crisis, and (before the Reactor) the rival
  function plan(r, e) {
    const L = ERAS[e].len, free = []; for (let t = 2; t < L - 1; t++) free.push(t);
    const b = [Math.round(L * .3), Math.round(L * .68)], left = free.filter(t => !b.includes(t)), take = () => left.splice(Math.floor(RR() * left.length), 1)[0];
    return { b, c: take(), r: e < 5 ? take() : null, done: {} };
  }
  // a new company. daily: the date of the daily challenge (same seed for everyone, no unlocks, no retries)
  function newRun(daily) {
    run = { m: meters0(), era: 0, turn: 0, total: 0, f: {}, sched: [], used: {}, recent: [], nw: 2500, next: null, bossQ: null, pages: [] };
    if (daily) { let h = 2166136261; for (const ch of 'fob' + daily) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } run.rs = h | 0; run.daily = daily; }
    fillRun(run); SV.run = run;
    goldOn = !daily && has('gold');
    if (!daily) {
      if (has('dot')) run.f.dot = true;
      if (has('bram')) run.f.bram = true;
      if (has('kit')) for (let i = 0; i < 3; i++) addPart(PKEYS[Math.floor(RR() * PKEYS.length)]);
      if (has('crystal')) run.gad.peek = 1;
      if (has('wind')) run.windOk = 1;
      SV.runs++; SV.check = JSON.parse(JSON.stringify(run));
    }
    cur = null; persist();
  }
  const addPart = k => { run.parts[k] = (run.parts[k] || 0) + 1; };
  // the daily challenge: the company in progress waits while you play today's seed
  const todayStr = () => new Date().toISOString().slice(0, 10);
  function startDaily() {
    if (run && !run.daily) { SV.mainRun = run; SV.mainCheck = SV.check; }
    newRun(todayStr()); mode = 'play'; modeT = 0;
  }
  function backToMain() {
    run = SV.run = SV.mainRun || null; SV.check = SV.mainCheck || SV.check; SV.mainRun = SV.mainCheck = null;
    if (!run) newRun(); goldOn = has('gold'); cur = null; mode = 'play'; modeT = 0; persist();
  }
  const mr = () => { const o = {}; for (const k of MK) o[k] = Math.round(run.m[k]); return o; };
  // the daily challenge counts only the pages found in that run, so everyone gets the same deck
  const pagesN = () => run && run.daily ? run.pages.length : SV.pages.length;
  const foundP = () => run && run.daily ? run.pages : SV.pages;
  const okNeed = c => { if (!c.need) return true; try { return !!c.need(run.f, mr(), pagesN()); } catch (e) { return false; } };
  const inEra = (c, e) => Array.isArray(c.era) ? e >= c.era[0] && e <= c.era[1] : (c.era || 0) === e;
  const goalMet = () => { const G = ERAS[run.era].goal; return Object.keys(G).every(k => run.m[k] >= G[k]); };
  const finaleIds = e => e === 5 ? ['final_open', 'final_lamp', 'final_switch'] : e === 4 ? ['rival_show', 'boss_4'] : ['boss_' + e];
  // which card comes next: a crisis chain, then the boss queue, then a follow-up that is due, then this era's special
  // moments (builds, a crisis, the rival), then the era's deck
  function special(kind) {
    if (kind === 'build') return BKEYS.filter(k => !run.builds.includes(k)).length >= 2 ? 'build' : null;
    const L = CARDS.filter(c => c.sp === kind && inEra(c, run.era) && !run.used[c.id]); return L.length ? L[Math.floor(RR() * L.length)].id : null;
  }
  function pickNext() {
    if (run.next) { const id = run.next; run.next = null; if (CARD[id]) return id; }
    while (run.bossQ && run.bossQ.length) { const id = run.bossQ.shift(); if (CARD[id] && okNeed(CARD[id])) return id; }
    if (run.bossQ && !run.bossQ.length) { run.bossQ = null; eraUp(); return null; }
    const due = run.sched.findIndex(s => s[1] <= run.total); if (due >= 0) { const id = run.sched.splice(due, 1)[0][0]; if (CARD[id]) return id; }
    const S = run.sp;
    if (S) for (const [key, t, kind] of [['b0', S.b[0], 'build'], ['b1', S.b[1], 'build'], ['c', S.c, 'crisis'], ['r', S.r, 'rival']]) if (t != null && !S.done[key] && run.turn >= t) { S.done[key] = 1; const id = special(kind); if (id) return id; }
    if (run.turn >= ERAS[run.era].len && goalMet()) { const q = finaleIds(run.era).filter(id => CARD[id]); if (q.length) { run.bossQ = q; return pickNext(); } eraUp(); return null; }
    const pool = [], rec = new Set(run.recent);
    for (const c of CARDS) { if (c.back || c.boss || c.sp || !inEra(c, run.era) || (c.once && run.used[c.id]) || !okNeed(c)) continue; pool.push(c); }
    let list = pool.filter(c => !rec.has(c.id)); if (!list.length) list = pool; if (!list.length) return null;
    const wOf = c => (c.w || 1) * (([c.yes, c.no].some(a => a && a.page && !foundP().includes(a.page))) ? 3 : 1); let tot = 0; for (const c of list) tot += wOf(c); let r = RR() * tot; for (const c of list) { r -= wOf(c); if (r <= 0) return c.id; } return list[list.length - 1].id;
  }
  // show the next card (a visitor walks in)
  function deal() {
    const id = pickNext(); if (!id) { if (mode === 'play') cur = null; return; }
    let c = CARD[id]; run.cur = id; run.recent.push(id); if (run.recent.length > 22) run.recent.shift(); if (c.once || c.back || c.boss || c.sp) run.used[id] = true;
    // a build: two things you could add to the room, picked from what you don't have yet
    if (c.sp === 'build') { const L = BKEYS.filter(k => !run.builds.includes(k)), a = L.splice(Math.floor(RR() * L.length), 1)[0], b = L[Math.floor(RR() * L.length)], who = ['bram', 'pem', 'dot', 'sol'][Math.floor(RR() * 4)];
      const opt = k => ({ label: BUILDS[k].n, build: k, fx: { cash: -3 }, note: 'The ' + BUILDS[k].n + ' is in! ' + BUILDS[k].d });
      c = Object.assign({}, c, { who, text: 'Business is good: we can add one new thing to the place. ' + BUILDS[a].n + ' or ' + BUILDS[b].n + '?', yes: opt(a), no: opt(b) }); }
    cur = { id, c, ph: 'in', t: 0, typed: 0, out: null, clock: c.crisis && c.late ? 9 : 0 };
    // a helper's favour: a secret third answer, now and then, once per helper per era
    if (!c.sp && !c.boss && !c.res && !c.gamble && !c.rival && c.yes && c.no && !c.yes.end && !c.no.end && RR() < .3) {
      const hs = HELP.filter(h => h.ok(run.f, pagesN()) && !run.fav[h.k + run.era]);
      if (hs.length) { const h = hs[Math.floor(RR() * hs.length)], sc = a => { let v = 0; for (const k in (a.fx || {})) v += a.fx[k]; return v; }, best = sc(c.yes) >= sc(c.no) ? c.yes : c.no, fx = {};
        for (const k in (best.fx || {})) if (best.fx[k] > 0) fx[k] = best.fx[k]; fx[h.m] = (fx[h.m] || 0) + 4;
        cur.fav = { label: h.lab, fx, note: h.note, h: h.k, set: best.set, page: best.page, call: best.call }; } }
    // a follow-up with an outcome rolls it now: the visitor comes in with the news
    if (c.res) { const q = c.res, ch = cl((q.base ?? .5) + ((run.m[q.on] ?? 50) - 50) / 100, .06, .94), win = RR() < ch; cur.out = Object.assign({ win }, win ? q.win : q.lose); }
    K.sfx(330, .05, 'square', .04); persist();
  }
  // scale an answer's meter changes for the era (later eras hit harder)
  const scaled = fx => { const o = {}; for (const k of MK) if (fx && fx[k]) o[k] = cl(Math.round(fx[k] * ERAS[run.era].k), -40, 40); return o; };
  function choose(which) {
    if (!cur || cur.ph !== 'ask') return;
    const c = cur.c; let a, fx, note = '';
    if (which === 'fav' && cur.fav) { a = cur.fav; fx = a.fx; note = a.note; run.fav[a.h + run.era] = 1; }
    else if (which === 'late') { a = c.late; fx = a.fx; note = a.note; cur.late = 1; }
    else if (c.res) { a = cur.out || {}; fx = a.fx; note = ''; }
    else if (c[which] && c[which].duel) { a = c[which]; const w = run.proof >= 3, o = w ? a.win : a.lose; fx = o.fx; note = o.note + (w ? '' : ' (Proof: ' + run.proof + ' of 3)'); cur.gambleWon = w; if (w && o.set) run.f[o.set] = true; }
    else { a = c[which]; if (!a) return; if (c.gamble && which === 'yes' && a.win) { const w = RR() < .5, o = w ? a.win : a.lose; fx = o.fx; note = (w ? 'It paid off! ' : 'It went wrong. ') + (o.note || ''); cur.gambleWon = w; } else { fx = a.fx; note = a.note || ''; } }
    const d = scaled(fx);
    // the rival's tricks hit harder the angrier he is
    if (c.rival && !c.boss) for (const k in d) if (d[k] < 0) d[k] = Math.round(d[k] * (1 + run.rage / 100));
    // a Bubble Shield soaks up every bad change of one answer
    if (run.shield) { for (const k in d) if (d[k] < 0) delete d[k]; run.shield = 0; cur.shielded = 1; }
    for (const k in d) { run.m[k] = cl(run.m[k] + d[k], 0, 100); }
    if (run.peek > 0) run.peek--;
    if (a.rage) run.rage = cl(run.rage + a.rage, 0, 100);
    if (a.proof) run.proof += a.proof;
    if (a.build) { run.builds.push(a.build); cur.built = a.build; K.chime(587, [0, 4, 7, 12]); }
    if (a.gadget) run.gad[a.gadget] = (run.gad[a.gadget] || 0) + 1;
    if (a.parts) for (let i = 0; i < a.parts; i++) addPart(PKEYS[Math.floor(RR() * PKEYS.length)]);
    // now and then a spare part turns up (always, for keeping your head in a crisis)
    if (!a.build && !cur.late && (c.crisis || RR() < .28)) { const pk = PKEYS[Math.floor(RR() * PKEYS.length)]; addPart(pk); cur.part = pk; }
    cur.delta = d; cur.note = note; cur.which = which;
    const flags = [].concat(a.set || []); for (const fl of flags) run.f[fl] = true;
    if (a.page && !foundP().includes(a.page)) { if (!SV.pages.includes(a.page)) SV.pages.push(a.page); run.pages.push(a.page); cur.page = a.page; K.chime(784, [0, 4, 7, 12, 16]); }
    if (a.call && CARD[a.call]) run.sched.push([a.call, run.total + 3 + Math.floor(RR() * 8)]);
    if (a.next) run.next = a.next;
    // the slow drift: running costs eat cash, and people forget you a little
    const E = ERAS[run.era]; for (const k of MK) run.m[k] = cl(run.m[k] - PULL[run.era][k] * E.k, 0, 100);
    run.m.cash = cl(run.m.cash - E.burn, 0, 100); run.m.hype = cl(run.m.hype - E.fade, 0, 100);
    // what you've built pulls its meter gently towards 60
    for (const b of run.builds) { const k = BUILDS[b].k, v = run.m[k]; if (v > 0 && v < 100) run.m[k] = v + cl(60 - v, -1.5, 1.5); }
    run.turn++; run.total++; SV.decisions++;
    run.nw += Math.max(0, run.m.cash) * 40 * [1, 5, 20, 80, 320, 1200][run.era] + Math.max(0, run.m.hype + run.m.backers - 60) * 15 * [1, 5, 20, 80, 320, 1200][run.era];
    if (run.nw > SV.best.nw) SV.best.nw = run.nw;
    // how did that go? (sounds by the biggest change)
    let up = 0, dn = 0; for (const k in d) { if (d[k] > 0) up += d[k]; else dn -= d[k]; }
    if (up > dn) K.chime(523, [0, 4, 7]); else if (dn > 0) K.sfx(150, .18, 'sawtooth', .05, -40); else K.sfx(440, .06, 'triangle', .05);
    if (dn >= 25) K.shake(6);
    cur.ph = 'note'; cur.t = 0;
    // a run can end on an answer, or on a meter hitting the floor or the ceiling
    let end = a.end; if (typeof end === 'function') { try { end = end(run.f, mr(), pagesN()); } catch (e) { end = null; } }
    if (!end) for (const k of MK) { if (run.m[k] <= 0) { end = k + '0'; break; } if (run.m[k] >= 100) { end = k + '100'; break; } }
    // Second wind (an unlock): once a run, a meter at the edge bounces back
    if (end && /^[a-z]+(0|100)$/.test(end) && ENDINGS[end] && run.windOk && !run.wind) { const k = end.replace(/\d+$/, ''); run.m[k] = end.endsWith('100') ? 85 : 15; run.wind = 1; cur.saved = k; end = null; K.chime(660, [0, 7, 12, 19]); }
    cur.end = end || null;
    if (c.boss && !end && run.bossQ && !run.bossQ.length && run.era < 5) cur.eraAfter = true;
    persist();
  }
  // after the note: the visitor walks out, and the run either ends, moves to the next era, or carries on
  function afterNote() {
    if (!cur) return;
    if (cur.end) { endRun(cur.end); return; }
    if (cur.eraAfter) { run.bossQ = null; eraUp(); return; }
    cur.ph = 'out'; cur.t = 0;
  }
  function eraUp() {
    if (run.era >= 5) return;
    run.era++; run.turn = 0; run.recent = [];
    // a fresh start in a bigger building: every meter eases a quarter of the way back towards the middle
    for (const k of MK) run.m[k] = Math.round(lp(run.m[k], 50, .25));
    if (run.era > SV.best.era) SV.best.era = run.era;
    run.sp = plan(run, run.era);
    if (!run.daily) SV.check = JSON.parse(JSON.stringify(run));
    cur = null; mode = 'mini'; modeT = 0; startMini(run.era - 1);
    K.chime(392, [0, 4, 7, 12, 16, 19, 24]); persist();
  }
  let endInfo = null;
  function endRun(id) {
    const E = ENDINGS[id] || ENDINGS.cash0, first = !SV.endings[id];
    SV.endings[id] = (SV.endings[id] || 0) + 1;
    // Sparks for the unlocks: more for going further, finding pages and new endings
    const sparks = 2 + run.era * 3 + Math.floor(run.total / 6) + run.pages.length * 2 + (first ? 5 : 0);
    SV.sparks += sparks;
    endInfo = { id, E, first, era: run.era, total: run.total, nw: run.nw, pages: run.pages.length, sparks, daily: run.daily || null, story: ['dawn', 'king', 'walkaway', 'return', 'meltdown', 'crane', 'soldEarly'].includes(id) };
    if (run.daily) { const sc = dailyScore(run), D = SV.daily; if (!D[run.daily] || sc > D[run.daily]) D[run.daily] = sc; for (const k of Object.keys(D)) if (k < todayStr().slice(0, 8) + '00' && Object.keys(D).length > 10) delete D[k]; endInfo.score = sc; dailyPost(run.daily, sc); }
    SV.run = null; mode = 'end'; modeT = 0; cur = null;
    if (E.bad) { K.sfx(110, .9, 'sawtooth', .07, -50); K.shake(10); } else K.chime(523, [0, 4, 7, 12, 16, 19, 24, 28]);
    persist();
  }
  // the daily score: the era reached counts most, then net worth (a whole number the leaderboard can keep)
  const dailyScore = r => r.era * 100000000 + Math.min(99999999, Math.round(r.nw / 1000));
  function retryEra() { if (!SV.check) return newRun(); run = SV.run = JSON.parse(JSON.stringify(SV.check)); cur = null; mode = 'play'; modeT = 0; persist(); }
  // the year and week the run is at (a decision is about a week)
  const when = () => { const w = run.turn, y = ERAS[run.era].yr + Math.floor(w / 52); return 'Year ' + y + ' · Week ' + (w % 52 + 1); };

  /* ---------- a fast simulation, for balancing (no drawing) ---------- */
  // policy(card, run) returns 'yes' or 'no'. Returns how the run ended and how many decisions it took.
  let lastCheck = null;
  function simRun(policy, from) {
    const keep = [run, cur, mode, SV.pages.slice(), JSON.stringify(SV.endings), SV.check, SV.runs, SV.decisions]; const silent = [K.sfx, K.chime, K.shake]; K.sfx = K.chime = K.shake = () => {};
    let out = null;
    try {
      if (from) run = JSON.parse(JSON.stringify(from)); else newRun();
      mode = 'play'; let guard = 0;
      while (guard++ < 5000) {
        if (mode === 'end') { out = { end: endInfo.id, era: endInfo.era, n: endInfo.total }; break; }
        if (mode === 'mini') miniSkip();
        if (mode === 'era') { mode = 'play'; }
        deal(); if (!cur) { if (mode === 'era') continue; out = { end: 'stuck', era: run.era, n: run.total }; break; }
        cur.ph = 'ask'; choose(cur.c.res ? 'res' : policy(cur.c, run)); afterNote();
      }
    } finally { lastCheck = SV.check ? JSON.parse(JSON.stringify(SV.check)) : null; [run, cur, mode] = keep; SV.pages = keep[3]; SV.endings = JSON.parse(keep[4]); SV.check = keep[5]; SV.runs = keep[6]; SV.decisions = keep[7]; SV.run = run; [K.sfx, K.chime, K.shake] = silent; }
    return out;
  }
  // a careful player: picks the answer that keeps the meters furthest from 0 and 100 (they can't see the direction in
  // the real game, so this is better than a real player)
  const smart = c => { if (c.id === 'final_switch') return 'yes'; const sc = a => { if (!a) return -1e9; if (a.end) return -1e8; const fx = a.fx || (a.win ? a.win.fx : {}); const d = scaled(fx); let worst = 100; for (const k of MK) { const v = (run.m[k] || 0) + (d[k] || 0); worst = Math.min(worst, v, 100 - v); } return worst + R() * 4; }; return sc(c.yes) >= sc(c.no) ? 'yes' : 'no'; };
  const coin = c => c && c.id === 'final_switch' ? 'yes' : c && c.boss && ((c.yes && c.yes.end) || (c.no && c.no.end)) ? (c.yes && c.yes.end ? 'no' : 'yes') : R() < .5 ? 'yes' : 'no';
