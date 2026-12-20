  /* ---------- the run ---------- */
  // K.save.fob holds what lasts (notebook pages, endings seen, best run) and the run in progress, with a checkpoint
  // taken at the start of each era so a lost run can be retried from that era.
  const CARD = {}; for (const c of CARDS) CARD[c.id] = c;
  const MK = METERS.map(q => q.k);
  // each era's cards pull the meters a little on average (cash mostly down). Worked out here and cancelled week by week,
  // so the game stays fair however the cards are written; the era's own burn and fade then add a steady, small pressure.
  const PULL = ERAS.map((E, e) => { const o = {}; let n = 0; for (const k of MK) o[k] = 0;
    for (const c of CARDS) { if (c.boss || c.back || (Array.isArray(c.era) ? c.era[0] : c.era || 0) !== e) continue; const fxs = [c.yes, c.no].filter(a => a && a.fx).map(a => a.fx); if (!fxs.length) continue; n++; for (const k of MK) o[k] += fxs.reduce((s2, fx) => s2 + (fx[k] || 0), 0) / fxs.length; }
    for (const k of MK) o[k] = n ? o[k] / n : 0; return o; });
  let SV = null, run = null, mode = 'play', cur = null, modeT = 0;
  function loadSave() {
    // the title screen's demo plays on a throwaway save, never the real one
    if (K.bot) { SV = { v: 1, pages: [], endings: {}, best: { nw: 0, era: 0 }, runs: 0, seen: true, run: null, check: null, decisions: 0 }; return; }
    SV = K.save.fob = Object.assign({ v: 1, pages: [], endings: {}, best: { nw: 0, era: 0 }, runs: 0, seen: false, run: null, check: null, decisions: 0 }, K.save.fob || {});
  }
  const persist = () => { if (!K.bot) K.persist(); };
  const meters0 = () => ({ cash: 50, team: 50, tech: 50, hype: 50, backers: 50, planet: 50 });
  function newRun() {
    run = SV.run = { m: meters0(), era: 0, turn: 0, total: 0, f: {}, sched: [], used: {}, recent: [], nw: 2500, next: null, bossQ: null, pages: [] };
    SV.runs++; SV.check = JSON.parse(JSON.stringify(run)); cur = null; persist();
  }
  const mr = () => { const o = {}; for (const k of MK) o[k] = Math.round(run.m[k]); return o; };
  const pagesN = () => SV.pages.length;
  const okNeed = c => { if (!c.need) return true; try { return !!c.need(run.f, mr(), pagesN()); } catch (e) { return false; } };
  const inEra = (c, e) => Array.isArray(c.era) ? e >= c.era[0] && e <= c.era[1] : (c.era || 0) === e;
  const goalMet = () => { const G = ERAS[run.era].goal; return Object.keys(G).every(k => run.m[k] >= G[k]); };
  const finaleIds = e => e === 5 ? ['final_open', 'final_lamp', 'final_switch'] : ['boss_' + e];
  // which card comes next: a crisis chain, then the boss queue, then a follow-up that is due, then the era's deck
  function pickNext() {
    if (run.next) { const id = run.next; run.next = null; if (CARD[id]) return id; }
    while (run.bossQ && run.bossQ.length) { const id = run.bossQ.shift(); if (CARD[id] && okNeed(CARD[id])) return id; }
    if (run.bossQ && !run.bossQ.length) { run.bossQ = null; eraUp(); return null; }
    const due = run.sched.findIndex(s => s[1] <= run.total); if (due >= 0) { const id = run.sched.splice(due, 1)[0][0]; if (CARD[id]) return id; }
    if (run.turn >= ERAS[run.era].len && goalMet()) { const q = finaleIds(run.era).filter(id => CARD[id]); if (q.length) { run.bossQ = q; return pickNext(); } eraUp(); return null; }
    const pool = [], rec = new Set(run.recent);
    for (const c of CARDS) { if (c.back || c.boss || !inEra(c, run.era) || (c.once && run.used[c.id]) || !okNeed(c)) continue; pool.push(c); }
    let list = pool.filter(c => !rec.has(c.id)); if (!list.length) list = pool; if (!list.length) return null;
    let tot = 0; for (const c of list) tot += c.w || 1; let r = R() * tot; for (const c of list) { r -= c.w || 1; if (r <= 0) return c.id; } return list[list.length - 1].id;
  }
  // show the next card (a visitor walks in)
  function deal() {
    const id = pickNext(); if (!id) { if (mode === 'play') cur = null; return; }
    const c = CARD[id]; run.cur = id; run.recent.push(id); if (run.recent.length > 22) run.recent.shift(); if (c.once || c.back || c.boss) run.used[id] = true;
    cur = { id, c, ph: 'in', t: 0, typed: 0, out: null };
    // a follow-up with an outcome rolls it now: the visitor comes in with the news
    if (c.res) { const q = c.res, ch = cl((q.base ?? .5) + ((run.m[q.on] ?? 50) - 50) / 100, .06, .94), win = R() < ch; cur.out = Object.assign({ win }, win ? q.win : q.lose); }
    K.sfx(330, .05, 'square', .04); persist();
  }
  // scale an answer's meter changes for the era (later eras hit harder)
  const scaled = fx => { const o = {}; for (const k of MK) if (fx && fx[k]) o[k] = cl(Math.round(fx[k] * ERAS[run.era].k), -40, 40); return o; };
  function choose(which) {
    if (!cur || cur.ph !== 'ask') return;
    const c = cur.c; let a, fx, note = '';
    if (c.res) { a = cur.out || {}; fx = a.fx; note = ''; }
    else { a = c[which]; if (!a) return; if (c.gamble && which === 'yes' && a.win) { const w = R() < .5, o = w ? a.win : a.lose; fx = o.fx; note = (w ? 'It paid off! ' : 'It went wrong. ') + (o.note || ''); cur.gambleWon = w; } else { fx = a.fx; note = a.note || ''; } }
    const d = scaled(fx);
    for (const k in d) { run.m[k] = cl(run.m[k] + d[k], 0, 100); }
    cur.delta = d; cur.note = note; cur.which = which;
    const flags = [].concat(a.set || []); for (const fl of flags) run.f[fl] = true;
    if (a.page && !SV.pages.includes(a.page)) { SV.pages.push(a.page); run.pages.push(a.page); cur.page = a.page; K.chime(784, [0, 4, 7, 12, 16]); }
    if (a.call && CARD[a.call]) run.sched.push([a.call, run.total + 3 + Math.floor(R() * 8)]);
    if (a.next) run.next = a.next;
    // the slow drift: running costs eat cash, and people forget you a little
    const E = ERAS[run.era]; for (const k of MK) run.m[k] = cl(run.m[k] - PULL[run.era][k] * E.k, 0, 100);
    run.m.cash = cl(run.m.cash - E.burn, 0, 100); run.m.hype = cl(run.m.hype - E.fade, 0, 100);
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
    SV.check = JSON.parse(JSON.stringify(run)); cur = null; mode = 'era'; modeT = 0;
    K.chime(392, [0, 4, 7, 12, 16, 19, 24]); persist();
  }
  let endInfo = null;
  function endRun(id) {
    const E = ENDINGS[id] || ENDINGS.cash0, first = !SV.endings[id];
    SV.endings[id] = (SV.endings[id] || 0) + 1;
    endInfo = { id, E, first, era: run.era, total: run.total, nw: run.nw, pages: run.pages.length, story: ['dawn', 'king', 'walkaway', 'return', 'meltdown', 'crane', 'soldEarly'].includes(id) };
    SV.run = null; mode = 'end'; modeT = 0; cur = null;
    if (E.bad) { K.sfx(110, .9, 'sawtooth', .07, -50); K.shake(10); } else K.chime(523, [0, 4, 7, 12, 16, 19, 24, 28]);
    persist();
  }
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
