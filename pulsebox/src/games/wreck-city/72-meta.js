
  /* ================= the long game, live: progress, challenges, achievements, missions, modes, secrets ================= */

  /* ---------- the save's newer parts (v2), filled in and repaired on every load ---------- */
  const ST0 = () => ({ kills: 0, heads: 0, roadkill: 0, bosses: 0, combo: 0, burn: 0, boomkill: 0, missions: 0, side: 0, races: 0, golds: 0, courses: 0,
    walk: 0, drive: 0, playT: 0, carsIn: 0, paints: 0, earned: 0, spent: 0, dailies: 0, weeklies: 0, fests: 0, deaths: 0, runs: 0 });
  function metaFix(s) {
    const obj = (k, d) => { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = d; return s[k]; };
    const first = !s.st;
    s.st = Object.assign(ST0(), obj('st', {})); for (const k in s.st) if (!isFinite(s.st[k]) || s.st[k] < 0) s.st[k] = 0;
    if (first) {   // a save from before levels: carry the old totals over, and turn past kills into XP (levels are worked out quietly)
      s.st.kills = s.kills || 0; s.st.heads = (s.stats && s.stats.heads) || 0; s.st.runs = s.runs || 0;
      s.xp = Math.min(60000, (s.kills || 0) * 2 + (s.runs || 0) * 40);
    }
    if (!isFinite(s.xp) || s.xp < 0) s.xp = 0; s.lvl = levelOf(s.xp).L;
    obj('hi', {}); obj('ach', {}); obj('eggs', {});
    obj('ch', {}); if (!Array.isArray(s.ch.daily)) s.ch.daily = []; if (!Array.isArray(s.ch.weekly)) s.ch.weekly = []; if (!Array.isArray(s.ch.fch)) s.ch.fch = [];
    obj('ms', {}); if (!s.ms.done || typeof s.ms.done !== 'object') s.ms.done = {};
    obj('cos', {}); if (!Array.isArray(s.cos.own)) s.cos.own = []; for (const c of COSM) if (!c.price && !c.how && !s.cos.own.includes(c.id)) s.cos.own.push(c.id);
    s.cos.own = s.cos.own.filter(i => COSBY[i]); if (!s.cos.eq || typeof s.cos.eq !== 'object') s.cos.eq = {};
    for (const [sl] of SLOTS) if (!s.cos.own.includes(s.cos.eq[sl])) s.cos.eq[sl] = COSM.find(c => c.slot === sl && !c.price && !c.how).id;
    obj('veh', {}); for (const k of ['paint', 'mods', 'glow']) if (!s.veh[k] || typeof s.veh[k] !== 'object') s.veh[k] = {};
    for (const t in s.veh.mods) if (!Array.isArray(s.veh.mods[t])) delete s.veh.mods[t];
    s.cars = s.cars.filter(t => CARS[t]); if (s.ride && !s.cars.includes(s.ride)) s.ride = s.cars[0] || null;
    obj('dist', {}); if (!DBY[s.dist.cur] || DBY[s.dist.cur].lvl > s.lvl) s.dist.cur = 'oldtown'; if (!s.dist.seen || typeof s.dist.seen !== 'object') s.dist.seen = {};
    obj('col', {}); if (!s.col.items || typeof s.col.items !== 'object') s.col.items = {}; if (!s.col.secrets || typeof s.col.secrets !== 'object') s.col.secrets = {};
    obj('set', {}); s.set = Object.assign({ haptics: true, shake: true, quality: 'auto', saver: false, south: false, hints: true, notif: true, vMus: .55, vSfx: 1, vAmb: .8, zoom: .38, blood: 'low' }, s.set);
    if (!['low', 'medium', 'high', 'auto'].includes(s.set.quality)) s.set.quality = 'auto';
    if (!s.set.song2) { s.set.song = 'dust'; s.set.song2 = 1; }   // Dust Devil became the theme: every save moves over once
    if (!['rising', 'neon', 'dust', 'last'].includes(s.set.song)) s.set.song = 'dust';   // the menu theme (79b-songs.js)
    if (!s.set.zoom2) { if (+s.set.zoom === .5) s.set.zoom = .38; s.set.zoom2 = 1; }   // the starting view moved a little closer: untouched saves follow once
    if (!s.set.blood2) { s.set.blood = 'low'; s.set.blood2 = 1; }   // the default changed to Low: saves from before move over once
    if (!['off', 'low'].includes(s.set.blood)) s.set.blood = 'low';   // Blood Effects: Low (the default) or Off
    for (const [k, d] of [['vMus', .55], ['vSfx', 1], ['vAmb', .8], ['zoom', .38]]) { const v = +s.set[k]; s.set[k] = isFinite(v) ? Math.max(0, Math.min(1, v)) : d; }   // volumes, 0..1
    obj('mon', {}); if (!Array.isArray(s.mon.ent)) s.mon.ent = []; if (!isFinite(s.mon.ads)) s.mon.ads = 0;
    if (typeof s.title !== 'string' || !titlesOf(s).includes(s.title)) s.title = 'Survivor';
    if (!s.dev) s.dev = Math.random().toString(36).slice(2, 10);
    seaFix(s);   // seasonal progress (73-season.js)
    hqFix(s);   /* HQ */ // the headquarters save (92-hq-core.js)
    s.v = 2;
  }

  /* ---------- cloud-ready save format and future store hooks (both switched off) ---------- */
  // A save travels as one string: JSON, then a checksum, base64'd. Today this is the Profile's "save code" (copy it
  // on one device, paste it on another). A cloud service would push and pull the same string; merge() decides which
  // wins when both sides changed (the one with more progress, then the newer one).
  const CLOUD = {
    provider: null, dirty: false,
    sum: t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); },
    pack() { const t = JSON.stringify(S); return 'DEB2.' + btoa(unescape(encodeURIComponent(t))) + '.' + CLOUD.sum(t); },
    unpack(code) {
      const m = /^DEB2\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec((code || '').trim()); if (!m) return null;
      try { const t = decodeURIComponent(escape(atob(m[1]))); if (CLOUD.sum(t) !== m[2]) return null; const o = JSON.parse(t); return saveOk(o) ? o : null; } catch (e) { return null; }
    },
    merge: (a, b) => ((a.xp || 0) !== (b.xp || 0) ? ((a.xp || 0) > (b.xp || 0) ? a : b) : ((a.upd || 0) >= (b.upd || 0) ? a : b)),
    load(o) { K.save.wc = o; loadSave(); persist(); },
    // later: provider = { push(code), pull() -> code }; sync() pushes when dirty and pulls on start
    async sync() { if (!CLOUD.provider || !CLOUD.dirty) return; CLOUD.dirty = false; try { await CLOUD.provider.push(CLOUD.pack()); } catch (e) { CLOUD.dirty = true; } },
  };
  // Optional rewarded ads and cosmetic purchases, for a later release. Both are OFF: nothing here shows in the game,
  // asks for money or plays an ad. Placements say where a player could choose to watch one; products would only ever
  // be cosmetics (never guns, upgrades, cash multipliers or random boxes).
  const MONET = {
    ads: false, iap: false,
    placements: { doubleRun: 'Double the cash from a run', wheelSpin: 'One extra Death Wheel spin a day' },
    products: [{ id: 'cos.pack.neon', kind: 'cosmetic', items: ['outfit:neon', 'trail:rainbow'] }],
    rewarded(placement) { return Promise.resolve(MONET.ads && MONET.adapter ? MONET.adapter.show(placement) : false); },
    buy(id) { return Promise.resolve(MONET.iap && MONET.adapter ? MONET.adapter.buy(id) : false); },
    owns: id => S.mon.ent.includes(id),
  };

  /* ---------- levels ---------- */
  function levelOf(xp) { let L = 1, need = xpNeed(1), x = xp; while (x >= need && L < 999) { x -= need; L++; need = xpNeed(L); } return { L, into: x, need }; }
  const titlesOf = s => LVTITLES.filter(t => t[0] <= (s.lvl || 1)).map(t => t[1]).concat(ACH.filter(a => a.title && s.ach && s.ach[a.id]).map(a => a.title)).concat(hqTitleNames(s));   /* HQ */
  const fest = () => FESTS[Math.floor(dayNum() / 7) % FESTS.length];
  // the title page runs a demo game as a bot; taps in the menus (claims, buys) still count, so they set MENU
  let MENU = false; const asMenu = f => { const m = MENU; MENU = true; try { return f(); } finally { MENU = m; } };
  const botNow = () => K.bot && !MENU;
  function addXP(n, why) {
    if (botNow() || !S || !(n > 0)) return; n = Math.round(n * (fest().xpK || 1) * (GS && K.state === 'play' && GS.xpK || 1)); S.xp += n;
    if (GS && !botNow() && K.state === 'play') GS.xpRun = (GS.xpRun || 0) + n;
    const nl = levelOf(S.xp).L;
    while (S.lvl < nl) {
      S.lvl++; const L = S.lvl, cash = LVL_CASH(L); S.cash += cash; S.st.earned += cash;
      const gifts = [], ms = MILESTONES[L];
      if (ms) { S.cash += ms.cash; S.st.earned += ms.cash; gifts.push(money(ms.cash)); gifts.push(grant(ms.item)); }
      for (const u of LV_UNLOCK[L] || []) { const [k, id] = u.split(':'); gifts.push(k === 'dist' ? DBY[id].name + ' unlocked' : MODES.find(m => m.id === id).name + ' mode unlocked'); }
      for (const c of COSM) if (c.how === 'lvl:' + L) gifts.push(grant(c.id));
      const t = LVTITLES.find(q => q[0] === L); if (t) gifts.push('Title: ' + t[1]);
      notify({ kind: 'level', title: 'LEVEL ' + L, sub: [...new Set(gifts.filter(Boolean))].join(' · ') || 'Keep going!', cash, col: '#ffc531' });
      hqEarn('lvl', L);   /* HQ */ // Red Gems for every level up
    }
    if (GS && GS.pops && why && GS.pl) GS.xpPop = (GS.xpPop || 0) + n;
  }
  // give a reward item: 'car:x', a cosmetic id, or a gun
  function grant(id) {
    if (!id) return '';
    if (id.startsWith('car:')) { const t = id.slice(4); if (!S.cars.includes(t)) { S.cars.push(t); if (!S.ride) S.ride = t; } return 'Car: ' + CARS[t].name; }
    const c = COSBY[id]; if (c) { if (!S.cos.own.includes(id)) S.cos.own.push(id); return RAR[c.rar].n + ' ' + c.name; }
    return '';
  }

  /* ---------- dates: daily, weekly and festival rotations (local time) ---------- */
  const dayNum = () => { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };
  const weekNum = () => Math.floor((dayNum() + 3) / 7);   // weeks start on Monday
  const toMidnight = () => { const d = new Date(), m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return m - d; };
  const toMonday = () => { const d = new Date(), wd = (d.getDay() + 6) % 7, m = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 - wd); return m - d; };
  const dur = ms => { const h = Math.floor(ms / 36e5); return h >= 24 ? Math.floor(h / 24) + 'd ' + (h % 24) + 'h' : h + 'h ' + Math.floor(ms / 6e4) % 60 + 'm'; };
  const season = () => seaLook().id;   // the real-life season in force: winter, christmas, spring, summer, fall, halloween (73-season.js)

  /* ---------- challenges ---------- */
  const chOk = c => !((c.id === 'blitz' && S.lvl < 2) || (c.id === 'race' && S.lvl < 4) || (c.id === 'away' && S.lvl < 3));
  function chRoll() {
    if (!S) return; const ch = S.ch, day = dayNum(), wk = weekNum(), f = fest();
    const pay = list => { for (const q of list) if (q.done && !q.got) payCh(q); };   // finished but not collected: paid when the list rolls over (never lost)
    // a challenge that no longer exists (the old delivery one) in a saved list: roll that list again (finished ones,
    // the old one too, still pay: a reward needs only the challenge's tier)
    const gone = list => (list || []).some(q => q.fi === undefined && !CHT.some(t => t.id === q.id));
    // 15 daily missions now (old saves had 3): roll a short list again
    if (gone(ch.daily) || (ch.daily && ch.daily.length && ch.daily.length < DAILY_N)) { pay(ch.daily || []); ch.daily = []; ch.day = -1; }
    if (gone(ch.weekly)) { pay(ch.weekly || []); ch.weekly = []; ch.week = -1; }
    if (ch.day !== day) {
      pay(ch.daily); ch.day = day; const r = mulberry(day * 7919 + 13), pool = CHT.filter(chOk), out = [];
      // 15 a day: 6 easy, 5 medium, 4 hard, each a different goal (if a low level leaves fewer goals than that, a goal can come back at another difficulty)
      for (let i = 0; i < DAILY_N; i++) { const d = i < 6 ? 0 : i < 11 ? 1 : 2; let t; for (let k = 0; k < 60; k++) { t = pool[Math.floor(r() * pool.length)]; if (!out.some(q => q.id === t.id) || (k > 40 && !out.some(q => q.id === t.id && q.d === d))) break; } out.push({ id: t.id, d, n: t.n[d], p: 0, done: false, got: false }); }
      ch.daily = out;
    }
    if (ch.week !== wk) {
      pay(ch.weekly); ch.week = wk; const r = mulberry(wk * 104729 + 7), pool = CHT.filter(chOk), out = [];
      while (out.length < 5 && out.length < pool.length) { const t = pool[Math.floor(r() * pool.length)]; if (!out.some(q => q.id === t.id)) out.push({ id: t.id, d: 3, n: t.n[3], p: 0, done: false, got: false }); }
      ch.weekly = out;
    }
    if (ch.fest !== f.id + wk) { pay(ch.fch); ch.fest = f.id + wk; ch.fch = f.ch.map((c, i) => ({ fi: i, n: c.n, p: 0, done: false, got: false })); }
  }
  const DAILY_N = 15;
  const chDef = q => q.fi !== undefined ? fest().ch[q.fi] : CHT.find(t => t.id === q.id);
  const chText = q => { const t = chDef(q); return t.t.replace('{n}', t.ev === 'cash' || t.id === 'cash' ? fmt(q.n) : q.n >= 1000 ? fmt(q.n) : q.n).replace('{s}', q.n === 1 ? '' : 's'); };
  const DAILY_K = .4;   // 15 a day: each daily pays 40% of its tier (a full day is still about twice the old three)
  const chRew = q => { if (q.fi !== undefined) return FEST_REW; const r = CH_REW[q.d]; return q.d < 3 ? { cash: Math.round(r.cash * DAILY_K / 10) * 10, xp: Math.round(r.xp * DAILY_K) } : r; };
  function payCh(q) {
    if (q.got) return; q.got = true; const r = chRew(q); S.cash += r.cash; S.st.earned += r.cash; addXP(r.xp);
    if (q.fi !== undefined) S.st.fests++; else if (q.d === 3) S.st.weeklies++; else S.st.dailies++;
    hqEarn('ch', q);   /* HQ */
  }
  // count something towards the challenges (and the active mission)
  function track(ev, n = 1) {
    if (botNow() || !S) return; chRoll(); seaTrack(ev, n); hqTrack(ev, n);   /* HQ */
    for (const list of [S.ch.daily, S.ch.weekly, S.ch.fch]) for (const q of list) {
      const t = chDef(q); if (!t || t.ev !== ev || q.done) continue;
      const v = t.km ? n / 16000 : n;
      q.p = t.max ? Math.max(q.p, v) : q.p + v;
      if (q.p >= q.n) { q.p = q.n; q.done = true; notify({ kind: 'ch', title: 'CHALLENGE COMPLETE', sub: chText(q), col: q.fi !== undefined ? fest().col : CH_REW[q.d].c, cash: chRew(q).cash, claim: true }); SFX('bell', { f: 523, n: 2 }); }
    }
  }
  const chReady = () => S ? [S.ch.daily, S.ch.weekly, S.ch.fch].reduce((n, l) => n + l.filter(q => q.done && !q.got).length, 0) : 0;

  /* ---------- achievements ---------- */
  const achN = a => typeof a.n === 'function' ? a.n() : a.n;
  const achV = a => { try { return a.v(S) || 0; } catch (e) { return 0; } };
  function achCheck(quiet) {
    if (botNow() || !S) return;
    for (const a of ACH) {
      if (S.ach[a.id] || achV(a) < achN(a)) continue;
      S.ach[a.id] = Date.now(); S.cash += a.cash; S.st.earned += a.cash; const xp = Math.round(40 + a.cash / 25); addXP(xp);
      for (const c of COSM) if (c.how === 'ach:' + a.id) grant(c.id);
      hqEarn('ach', a);   /* HQ */
      if (!quiet) notify({ kind: 'ach', title: (a.secret ? 'SECRET ' : '') + 'ACHIEVEMENT', sub: a.name + (a.title ? ' · Title: ' + a.title : ''), cash: a.cash, col: a.secret ? '#b45cff' : '#ffc531' });
    }
    questCheck();
  }
  /* ---------- the legendary quest guns (quest in WEAPONS, 10-data.js): finish the quest and the gun is yours ---------- */
  const questV = w => { try { return Math.max(0, +w.quest.v(S) || 0); } catch (e) { return 0; } };
  function questCheck() {
    if (botNow() || !S || !Array.isArray(S.owned)) return;
    for (const w of WEAPONS) {
      if (!w.quest || S.owned.includes(w.id) || questV(w) < w.quest.n) continue;
      S.owned.push(w.id); persist();
      if (!K.bot && K.state === 'play' && GS && GS.pl && GS.pl.ammo) { GS.pl.ammo[w.id] = Infinity; banner(w.name.toUpperCase() + ' UNLOCKED!', '#ffd23f'); K.flash && K.flash('#ff5a3a', .2); }   // yours this run already
      notify({ kind: 'relic', title: 'LEGENDARY GUN UNLOCKED', sub: w.name + ' · ' + w.quest.t, col: '#ffd23f', unlock: true });
      K.chime && K.chime(523, [0, 4, 7, 12, 16]);
    }
  }

  /* ---------- notifications: cards that drop in at the top of the screen ---------- */
  let toastEl = null; const toastQ = []; let toastLive = 0;
  function notify(o) {
    if (botNow() || !S || S.set.notif === false && o.kind !== 'level' && o.kind !== 'relic') return;
    if (!toastEl) {
      toastEl = document.createElement('div'); toastEl.id = 'wcToasts'; document.body.appendChild(toastEl);
      const st = document.createElement('style'); st.textContent = `#wcToasts{position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);z-index:70;display:flex;flex-direction:column;gap:6px;align-items:center;pointer-events:none;width:min(360px,86vw)}
#wcToasts.menu{top:auto;bottom:calc(10px + env(safe-area-inset-bottom));flex-direction:column-reverse}#wcToasts.menu .wt{animation-name:wtUp}#wcToasts.menu .wt.out{animation-name:wtDown}#wcToasts.menu .wt.level{animation-name:wtPop}.wt.level.out{animation:wtOut .3s ease-in forwards}#wcToasts.menu .wt.level.out{animation-name:wtDown}#wcToasts.menu.over{top:calc(8px + env(safe-area-inset-top));bottom:auto;flex-direction:column}#wcToasts.menu.over .wt{animation-name:wtIn}#wcToasts.menu.over .wt.out,#wcToasts.menu.over .wt.level.out{animation-name:wtOut}#wcToasts.menu.over .wt.level{animation-name:wtPop}
.wt{display:flex;align-items:center;gap:10px;width:100%;background:#191c23;border:3px solid #0e1014;border-radius:14px;padding:6px 12px 6px 6px;box-shadow:0 4px 0 #0e1014,0 10px 22px rgba(0,0,0,.35);font-family:Nunito,sans-serif;color:#fff;animation:wtIn .38s cubic-bezier(.2,1.3,.4,1)}
#wcToasts.play .wt{background:rgba(25,28,35,.94)}
.wt.out{animation:wtOut .3s ease-in forwards}
.wt i{flex:none;display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:#0e1014;border:2px solid var(--c);font:400 18px 'Lilita One',sans-serif;font-style:normal;color:var(--c)}.wt i svg{width:22px;height:22px}
.wt div{min-width:0}.wt b{display:block;font:400 14px/1.15 'Lilita One',sans-serif;color:var(--c);letter-spacing:.03em}.wt span{display:block;font:700 12px/1.25 Nunito,sans-serif;color:#dfe3ea}
.wt u{margin-left:auto;flex:none;text-decoration:none;font:400 15px 'Lilita One',sans-serif;color:#ffc531;white-space:nowrap}
.wt.relic{padding:8px 14px 8px 8px;background:linear-gradient(120deg,#2a0a10,#12080c 60%,#2a1a08);border-color:#ffd23f;box-shadow:0 4px 0 #0e1014,0 0 22px rgba(255,90,58,.6);animation:wtPop .55s cubic-bezier(.2,1.6,.4,1)}.wt.relic b{font-size:17px;text-shadow:0 0 8px rgba(255,90,58,.8)}.wt.relic i{width:44px;height:44px;border-width:3px;background:#3a0a10}.wt.relic i svg{width:28px;height:28px}#wcToasts.menu .wt.relic{animation-name:wtPop}.wt.relic.out{animation:wtOut .3s ease-in forwards}#wcToasts.menu .wt.relic.out{animation-name:wtDown}
.wt.level{padding:8px 14px 8px 8px;border-color:#ffc531;animation:wtPop .5s cubic-bezier(.2,1.6,.4,1)}.wt.level b{font-size:20px}.wt.level i{width:44px;height:44px;border-width:3px}.wt.level i svg{width:28px;height:28px}
@keyframes wtIn{from{transform:translateY(-130%);opacity:0}}@keyframes wtUp{from{transform:translateY(130%);opacity:0}}@keyframes wtDown{to{transform:translateY(130%);opacity:0}}@keyframes wtOut{to{transform:translateY(-130%);opacity:0}}@keyframes wtPop{0%{transform:scale(.4);opacity:0}60%{transform:scale(1.07);opacity:1}}
@media (prefers-reduced-motion:reduce){.wt,.wt.out,.wt.level{animation-duration:.01ms}}`;
      document.head.appendChild(st);
    }
    toastEl.classList.toggle('menu', K.state !== 'play'); toastEl.classList.toggle('play', K.state === 'play'); toastEl.classList.toggle('over', K.state === 'over');
    if (typeof hqNotePos === 'function') hqNotePos();   /* HQ: under the headquarters' top bar, clear of its panels */
    // several level-ups at once become one card (the highest level, every unlock listed)
    const q = o.kind === 'level' && toastQ.find(t => t.kind === 'level');
    if (q) { q.title = o.title; q.subs = [...new Set((q.subs || q.sub.split(' · ')).concat(o.sub.split(' · ')).filter(x => x && x !== 'Keep going!'))]; q.sub = q.subs.length > 3 ? q.subs.slice(0, 3).join(' · ') + ` · +${q.subs.length - 3} more` : q.subs.join(' · ') || 'Keep going!'; q.cash = (q.cash || 0) + (o.cash || 0); } else toastQ.push(o);
    pumpToast();
  }
  function pumpToast() {
    if (typeof hqNoteHold === 'function' && hqNoteHold()) return;   /* HQ: held during the construction show (95-hq-ui.js lets them go) */
    while (toastLive < 2 && toastQ.length) {
      const o = toastQ.shift(), el = document.createElement('div'); toastLive++; el._o = o;   /* HQ */
      const ic = { relic: IC('crown'), level: IC('star'), ach: IC('trophy'), ch: IC('tick'), coll: IC('diamond'), secret: IC('unknown'), car: IC('car'), mission: '!', fail: IC('cross'), info: 'i' }[o.kind] || '!';
      el.className = 'wt ' + (o.kind || ''); el.style.setProperty('--c', o.col || '#ffd23f');
      el.innerHTML = `<i${ic.startsWith('<svg') ? ' class="s"' : ''}>${ic}</i><div><b>${esc(o.title)}</b><span>${esc(o.sub || '')}</span></div>${o.cash ? `<u>+${money(o.cash)}</u>` : ''}`;
      toastEl.appendChild(el);
      if (o.kind === 'level') SFX('levelup'); else if (o.kind === 'ach') SFX('ach'); else if (o.kind === 'car' || o.unlock) SFX('unlock');
      const life = o.kind === 'level' ? 4200 : o.kind === 'relic' ? 5200 : 3000;
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); toastLive--; pumpToast(); }, 360); }, life);
    }
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---------- the run: modes, distance, cash, secrets ---------- */
  // GS.sub: free (Zombie Town free roam), blitz, race, explore. Endless Waves keeps GS.mode 'zombie'.
  let SUB = 'free', QUEUED = null, RACE_PICK = null;
  function metaRunStart() {
    GS.sub = K.bot ? 'free' : GS.mode === 'zombie' ? 'waves' : SUB; GS.xpRun = 0; GS.xp0 = S ? S.xp : 0; /* the game-over card shows S.xp - GS.xp0 */ GS.cashSeen = 0; GS.mis = null; GS.givers = []; GS.npcs = []; GS.kfx = []; GS.trail = []; GS.cones = [];
    GS.dist = S.dist.cur; GS.metaT = 0; GS.corners = 0; GS.fired = false; GS.fang = null; GS.night0 = false;
    if (K.bot) return;
    hqRunStart();   /* HQ */ // Red Gem caches, a survivor to rescue, the residents' bonuses
    if (!S.dist.seen[GS.dist]) hqEarn('dist', GS.dist);   /* HQ */ // first visit to a district
    GS.real = true; S.dist.seen[GS.dist] = 1; chRoll();
    // seasonal wardrobe pieces: yours just for playing during the season
    seaGift(); seaChRoll();
    if (GS.dist !== 'oldtown') track('awayrun');
    track('run'); if (GS.mode === 'zombie') track('zrun');
    if (GS.sub === 'blitz') { GS.blitzT = BLITZ_T; GS.clockT = 6; }
    if (GS.sub === 'explore') { GS.heat = 0; }
    if (GS.sub === 'race') raceSetup();
    else if (GS.mode === 'city') {
      if (QUEUED) { const id = QUEUED; GS.pending.push({ t: 1.2, f: () => misStart(id) }); }
      else if (GS.sub === 'free') placeGivers();
    }
    QUEUED = null;
    // rare car parked at its secret spot, until you have it
    const rv = city.rare; if (rv && !S.cars.includes(rv.type)) { const c = makeCar(rv.type, rv.x, rv.y, rv.a, 'none'); c.rare = true; GS.cars.push(c); GS.rareCar = c; }
  }
  // every frame of a real run
  function metaStep(dt) {
    if (K.bot || !GS || GS.pl.dead) return; const pl = GS.pl, me = pl.car || pl;
    S.st.playT += dt;
    // distance: on foot and behind the wheel
    if (GS.lx !== undefined) { const d = hyp(me.x - GS.lx, me.y - GS.ly); if (d < 400) { if (pl.car) { S.st.drive += d; GS.dd = (GS.dd || 0) + d; } else if (pl.moving) { S.st.walk += d; GS.wd = (GS.wd || 0) + d; } } }
    GS.lx = me.x; GS.ly = me.y;
    if ((GS.dd || 0) > 800) { track('drive', GS.dd); GS.dd = 0; } if ((GS.wd || 0) > 800) { track('walk', GS.wd); GS.wd = 0; }
    // cash earned this run (cashRun only ever goes up)
    if (GS.cashRun > GS.cashSeen) { const d = GS.cashRun - GS.cashSeen; GS.cashSeen = GS.cashRun; S.st.earned += d; track('cash', d); }
    // the active mission, and the places that start one
    if (GS.mis) misUpdate(dt); else givers(dt);
    if (GS.sub === 'blitz') blitzStep(dt);
    if (GS.sub === 'race' && GS.race) raceStep(dt);
    if (GS.sub === 'explore' && !GS.fired && GS.t > 300 && !S.eggs.pacifist) { S.eggs.pacifist = 1; }
    if (pl.fireCd > 0 && !GS.fired) GS.fired = true;
    secretsStep(dt); cosStep(dt); seaStep(); hqCityStep(dt);   /* HQ */
    // a slower beat: achievements and the challenge lists
    if ((GS.metaT -= dt) <= 0) { GS.metaT = 1; chRoll(); achCheck(); }
  }
  function metaRunEnd() {
    if (K.bot || !S || GS.metaDone) return; GS.metaDone = true;
    if (GS.dd) track('drive', GS.dd); if (GS.wd) track('walk', GS.wd); GS.dd = GS.wd = 0;
    S.st.runs++;
    const hk = GS.sub === 'free' ? 'city' : GS.sub === 'waves' ? 'zombie' : GS.sub, old = S.hi[hk] || 0; GS.hiOld = old;
    // personal best: beat your own record in a mode for a bonus (races keep their own per-track times)
    if (hk !== 'race' && GS.mayhem > old && old > 0) { const b = Math.min(5000, 500 + Math.round(old / 20)); S.cash += b; S.st.earned += b; addXP(120); notify({ kind: 'ach', title: 'NEW PERSONAL BEST', sub: (MODES.find(m => m.id === hk) || MODES[0]).name + ': ' + fmt(GS.mayhem) + ' (was ' + fmt(old) + ')', cash: b, col: '#4dfcff' }); }
    if (hk !== 'race' && GS.mayhem > old && old > 0) hqEarn('rec', hk);   /* HQ */
    if (hk !== 'race') S.hi[hk] = Math.max(old, GS.mayhem);
    if (GS.sub === 'blitz') track('blitz', GS.mayhem);
    if (S.st.kills === 404) S.eggs.e404 = 1;
    addXP(Math.min(300, Math.round(GS.t / 6)));   // a little XP just for time survived
    achCheck(); persist();
  }
  // end a run that is not a death (time up, race finished): to the game-over card
  function endRun(title, text) {
    if (GS.ended) return; GS.ended = true; metaRunEnd(); S.best = Math.max(S.best, GS.mayhem); S.bk[GS.mode] = Math.max(S.bk[GS.mode] || 0, GS.kills); persist();
    K.score = Math.floor(GS.mayhem); auStop(); K.over({ title, text, label: GS.sub === 'race' ? 'Race score' : GS.sub === 'blitz' ? 'Blitz score' : 'Mayhem' });
  }

  /* ---------- kills and other moments, from the game's own code ---------- */
  function metaKill(p, how, info) {
    if (K.bot) return; const st = S.st; st.kills++; track('kill');
    if (how === 'head') { st.heads++; track('head'); }
    if (info.car || how === 'flat' || how === 'hit') { st.roadkill++; track('roadkill'); }
    if (how === 'burn') { st.burn++; track('burn'); }
    if (how === 'boom' || how === 'blast') { st.boomkill++; track('boomkill'); }
    if (KINDS[p.kind].law) track('cop');
    if (p.boss) { st.bosses++; track('boss'); addXP(60); }
    st.combo = Math.max(st.combo, GS.combo); track('combo', GS.combo);
    if (GS.combo >= 13 && fest().id === 'bloodmoon') S.eggs.moon = 1;
    addXP(p.boss ? 0 : p.kind === 'brute' || p.kind === 'zswat' ? 6 : p.kind === 'zcop' || p.kind === 'runner' ? 3 : 2);
    if (GS.mis) { const s = GS.mis.s; if (s && s.k === 'kill' && (!s.kind || (s.kind === 'law' && KINDS[p.kind].law))) GS.mis.k++; }
    killFx(p);
    if (fest().confetti) killFx(p, 'kill:confetti');
  }
  function metaWreck(c) { if (K.bot) return; track('wreck'); if (c && c.d && c.d.cop) track('copcar'); if (GS.mis && GS.mis.s && GS.mis.s.k === 'wreck') GS.mis.k++; }

  /* ---------- missions ---------- */
  const misDef = id => { if (id && id.startsWith('race:')) return null; return ALLMISS().find(m => m.id === id); };
  const misKind = m => STORY.includes(m) ? 'story' : SIDEQ.includes(m) ? 'side' : 'job';
  const storyNext = () => STORY.find(m => !(S.ms.done[m.id] > 0));
  const sideNext = npc => SIDEQ.find(m => m.npc === npc && !(S.ms.done[m.id] > 0) && (!m.after || S.ms.done[m.after] > 0));
  function misAvail(m) {   // can this be started now? (story in order, side quests after the one before)
    if (!m) return false; if (m.lvl && S.lvl < m.lvl) return false;
    if (STORY.includes(m)) { const i = STORY.indexOf(m); return i === 0 || S.ms.done[STORY[i - 1].id] > 0; }
    if (SIDEQ.includes(m)) return !m.after || S.ms.done[m.after] > 0;
    return true;
  }
  // a spot in town to send you to: near (a few blocks) or far (across town), on a street or a pavement
  function misPlace(at, from) {
    const me = from || GS.pl.car || GS.pl, [a, b] = at === 'far' ? [1400, 2600] : at === 'mid' ? [800, 1500] : [450, 1050];
    for (let k = 0; k < 300; k++) {
      const ang = R() * TAU, d = rr(a, b), x = me.x + Math.cos(ang) * d, y = me.y + Math.sin(ang) * d, t = tileAt(x, y);
      if (t === ROAD || t === WALK || t === PLAZA || t === LOT) return { x, y };
    }
    return { x: WPX / 2, y: WPY / 2 };
  }
  // a route of n checkpoints along the streets: a walk over the road crossings that never doubles back
  function roadRoute(n, from, rnd) {
    rnd = rnd || R; let cur = nearestNode(from.x, from.y), prev = null; const pts = [], seen = new Set([cur]);
    // the town wraps (wrapCity moves its nodes about), so a neighbour's position is taken as one step from where the
    // route already is, never from its stored coordinates: the route is then the same every time, with no checkpoint
    // a whole map away across the seam
    const wd = (d, W) => d - W * Math.round(d / W); let cx = cur.x, cy = cur.y, px = 0, py = 0;
    for (let i = 0; i < n * 3 && pts.length < n; i++) {
      let opts = cur.nb.filter(q => q && !seen.has(q)); if (!opts.length) opts = cur.nb.filter(q => q && q !== prev); if (!opts.length) break;
      // keep going the same way half the time: longer straights, fewer zig-zags
      let nx = null; if (prev && rnd() < .5) { const dx = cx - px, dy = cy - py; nx = opts.find(q => Math.sign(wd(q.x - cur.x, WPX)) === Math.sign(dx) && Math.sign(wd(q.y - cur.y, WPY)) === Math.sign(dy)); }
      nx = nx || opts[Math.floor(rnd() * opts.length)];
      px = cx; py = cy; cx += wd(nx.x - cur.x, WPX); cy += wd(nx.y - cur.y, WPY);
      prev = cur; cur = nx; seen.add(cur); pts.push({ x: cx, y: cy, fx: px, fy: py });
    }
    return pts;
  }
  // cones: a slalom on the way to each checkpoint, and a gate at it
  function conesFor(pts, from) {
    const out = []; let px = from.x, py = from.y;
    pts.forEach((p, i) => {
      const sx = i ? pts[i - 1].x : p.fx, sy = i ? pts[i - 1].y : p.fy, dx = p.x - sx, dy = p.y - sy, L = hyp(dx, dy) || 1, ux = dx / L, uy = dy / L;
      if (L > 300) for (const [f, s] of [[.32, 1], [.5, -1], [.68, 1]]) out.push({ x: sx + dx * f - uy * 26 * s, y: sy + dy * f + ux * 26 * s, a: 0 });
      for (const s of [-1, 1]) out.push({ x: p.x - uy * 62 * s, y: p.y + ux * 62 * s, a: 0, gate: true });
      px = p.x; py = p.y;
    });
    return out;
  }
  function misStart(id, def) {
    const m = def || misDef(id); if (!m || !GS || GS.mis || GS.pl.dead || K.bot) return false;
    GS.mis = { m, id: m.id, si: -1, k: 0, t: 0, pen: 0, time: 0, kind: def ? 'race' : misKind(m) };
    for (const g of GS.givers) if (g.id === m.id) g.gone = true;
    banner(m.name.toUpperCase(), '#ffd23f'); if (!def) notify({ kind: 'mission', title: (GS.mis.kind === 'side' ? 'SIDE QUEST' : GS.mis.kind === 'story' ? 'STORY' : 'JOB') + ': ' + m.name.toUpperCase(), sub: m.txt, col: '#ffd23f' });
    SFX('radio'); misNext(); return true;
  }
  function misNext() {
    const M = GS.mis; M.si++; M.k = 0; M.tgt = null; M.items = null; M.rings = null; GS.cones = [];
    if (M.si >= M.m.steps.length) { misDone(); return; }
    const s = M.s = M.m.steps[M.si], me = GS.pl.car || GS.pl;
    M.time = s.time ? s.time : 0;
    if (s.k === 'go') M.tgt = misPlace(s.at || 'near');
    else if (s.k === 'ring') { M.rings = s.pts || roadRoute(s.n, me); M.ri = 0; if (s.cones) GS.cones = conesFor(M.rings, me); }
    else if (s.k === 'collect') { const c = misPlace('near'); M.items = []; for (let k = 0; k < 80 && M.items.length < s.n; k++) { const a = R() * TAU, d = rr(80, 520), x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d, t = tileAt(x, y); if ((walkable(t) || t === ROAD) && !M.items.some(q => hyp(q.x - x, q.y - y) < 90)) M.items.push({ x, y }); } M.need = M.items.length; }
    else if (s.k === 'survive') M.time = s.time;
    else if (s.k === 'boss') { const p = misPlace('mid'), b = makeBoss(2, p.x, p.y); b.name = 'THE BRUTE LEADER'; GS.peds.push(b); M.boss = b; banner('BOSS: ' + b.name, '#ff3b3b'); SFX('roar', { x: b.x, y: b.y }); }
    if (s.k !== 'car' || !GS.pl.car) toastMsg(s.t || (s.k === 'car' ? 'Get in a car' : ''));
  }
  const misRad = () => GS.pl.car ? 80 : 46;
  function misUpdate(dt) {
    const M = GS.mis, s = M.s, pl = GS.pl, me = pl.car || pl; if (!s) return; M.t += dt;
    if (M.lock > 0) { M.lock -= dt; return; }
    if (s.time && s.k !== 'survive') { M.time -= dt; if (M.time <= 0) { misFail('Out of time'); return; } }
    const at = p => hyp(p.x - me.x, p.y - me.y) < misRad();
    switch (s.k) {
      case 'car': if (pl.car) misNext(); break;
      case 'go': if (at(M.tgt)) misNext(); break;
      case 'ring': {
        if (s.car !== false && !pl.car && M.kind !== 'race') { if (!M.warnT || M.t - M.warnT > 4) { M.warnT = M.t; toastMsg('Get back in a car'); } }
        const r = M.rings[M.ri]; if (r && hyp(r.x - me.x, r.y - me.y) < (pl.car ? 92 : 50)) { M.ri++; SFX('ping', { f: 880 + M.ri * 40 }); GS.pops.push({ x: r.x, y: r.y - 20, s: M.ri + '/' + M.rings.length, c: '#4dfcff', t: 0, big: true }); if (M.ri >= M.rings.length) misNext(); }
        if (GS.cones.length && pl.car) for (const c of GS.cones) { if (c.hit) continue; if (hyp(c.x - pl.car.x, c.y - pl.car.y) < pl.car.d.wid / 2 + 9) { c.hit = true; c.vx = pl.car.vx * .7 + rr(-60, 60); c.vy = pl.car.vy * .7 + rr(-60, 60); c.vz = 160; c.z = 0; M.pen += 2; if (s.time) M.time -= 2; GS.pops.push({ x: c.x, y: c.y - 10, s: '+2s', c: '#ff8a3d', t: 0, big: true }); SFX('clack'); } }
        break;
      }
      case 'collect': for (let i = M.items.length - 1; i >= 0; i--) if (at(M.items[i])) { M.items.splice(i, 1); M.k++; SFX('coin'); GS.pops.push({ x: me.x, y: me.y - 20, s: M.k + '/' + M.need, c: '#ffd23f', t: 0, big: true }); } if (!M.items.length) misNext(); break;
      case 'kill': case 'wreck': if (M.k >= s.n) misNext(); break;
      case 'survive': M.time -= dt; if (M.time <= 0) misNext(); else if (s.k === 'survive' && R() < dt * 2 && GS.peds.length < 90) { spawnPed(false); const p = GS.peds[GS.peds.length - 1]; if (p) { p.aggro = true; } } break;
      case 'heat': if (GS.stars >= s.n) misNext(); break;
      case 'calm': if (GS.stars === 0) misNext(); break;
      case 'boss': if (!M.boss || M.boss.dead) misNext(); break;
    }
    for (const c of GS.cones) if (c.vz !== undefined && c.z !== undefined) { c.x += c.vx * dt; c.y += c.vy * dt; c.vz -= 600 * dt; c.z = Math.max(0, c.z + c.vz * dt); c.a += dt * 9; if (c.z === 0) { c.vx *= .9; c.vy *= .9; } }
  }
  function misDone() {
    const M = GS.mis, m = M.m; GS.mis = null; GS.cones = [];
    if (M.kind === 'race') { raceFinish(M); return; }
    const first = !(S.ms.done[m.id] > 0); S.ms.done[m.id] = (S.ms.done[m.id] || 0) + 1;
    const k = M.kind === 'job' ? 1 : first ? 1 : .25, f = fest(), cash = Math.round(m.cash * k * (f.cashK || 1) * (m.kind === 'race' || m.kind === 'course' ? f.raceK || 1 : 1));
    S.cash += cash; GS.cashRun += cash; addXP(Math.round(m.xp * k));
    S.st.missions++; track('mission'); if (m.sea) track('sea_mis');
    hqEarn('mis', m, M.kind, first);   /* HQ */
    if (M.kind === 'side') { S.st.side++; track('side'); }
    if (m.steps.some(s => s.k === 'ring' && s.cones)) { S.st.courses++; }
    else if (m.steps.some(s => s.k === 'ring')) { S.st.races++; track('race'); }
    banner('MISSION COMPLETE! +' + money(cash), '#7ad957'); SFX('kaching'); K.flash('#7ad957', .15);
    notify({ kind: 'mission', title: 'MISSION COMPLETE', sub: m.name + (M.kind === 'story' && storyNext() ? ' · Next: ' + storyNext().name : ''), cash, col: '#7ad957' });
    persist(); achCheck();
    GS.giveT = 4;
  }
  function misFail(why) {
    const M = GS.mis; if (!M) return; GS.mis = null; GS.cones = [];
    if (M.kind === 'race') { banner('RACE OVER', '#ff4d4d'); endRun('DID NOT FINISH', why); return; }
    banner('MISSION FAILED', '#ff4d4d'); SFX('die', { v: .3 }); notify({ kind: 'fail', title: 'MISSION FAILED', sub: why + ': try ' + M.m.name + ' again from the mission board or its marker', col: '#ff4d4d' });
    GS.giveT = 3; if (M.kind !== 'job') GS.givers.push(Object.assign({ id: M.m.id, kind: M.kind }, misPlace('near')));
  }
  // markers in Zombie Town that start a mission when you walk (or drive) into them, and survivors with side quests
  function placeGivers() {
    return;   // missions are the daily and weekly lists now: no markers or beams in town
    const sn = storyNext(); if (sn && misAvail(sn)) GS.givers.push(Object.assign({ id: sn.id, kind: 'story' }, misPlace('near')));
    const npc = NPCS.find(n => n.dist === GS.dist), sq = npc && sideNext(npc.id);
    if (sq) { const p = misPlace('mid'); GS.npcs.push({ id: npc.id, x: p.x, y: p.y, a: R() * TAU, quest: sq.id, ph: 0 }); GS.givers.push({ id: sq.id, kind: 'side', npc: npc.id, x: p.x, y: p.y }); }
    for (let k = 0; k < 2; k++) addJob();
    seaGiver();   // this season's job
  }
  function addJob() { const j = pick(JOBS.filter(q => !GS.givers.some(g => g.id === q.id && !g.gone))); if (j) GS.givers.push(Object.assign({ id: j.id, kind: 'job' }, misPlace(R() < .5 ? 'near' : 'mid'))); }
  function givers(dt) {
    return;
    if (GS.sub !== 'free' || GS.mode !== 'city') return;
    GS.giveT = Math.max(0, (GS.giveT || 0) - dt); const me = GS.pl.car || GS.pl;
    GS.givers = GS.givers.filter(g => !g.gone);
    if ((GS.jobT = (GS.jobT || 0) - dt) <= 0) { GS.jobT = 45; if (GS.givers.filter(g => g.kind === 'job').length < 2) addJob(); }
    if (GS.giveT > 0) return;
    for (const g of GS.givers) if (hyp(g.x - me.x, g.y - me.y) < (GS.pl.car ? 90 : 56)) {
      if (g.npc) { const n = NBY[g.npc]; notify({ kind: 'info', title: n.name.toUpperCase(), sub: '"' + n.line + '"', col: '#4da3ff' }); }
      if (misStart(g.id)) { g.gone = true; if (g.npc) { const n = GS.npcs.find(q => q.id === g.npc); if (n) n.quest = null; } }
      break;
    }
  }

  /* ---------- Blitz: three minutes, score as much mayhem as you can ---------- */
  function blitzStep(dt) {
    GS.blitzT -= dt;
    if ((GS.clockT -= dt) <= 0) { GS.clockT = 9; const s = offscreenSpot(250, 900, t => walkable(t) || t === ROAD); if (s && GS.pickups.filter(p => p.k === 'clock').length < 3) GS.pickups.push({ k: 'clock', x: s[0], y: s[1], v: 0, t: 0, world: true }); }
    if (GS.blitzT <= 10 && Math.floor(GS.blitzT + dt) !== Math.floor(GS.blitzT) && GS.blitzT > 0) SFX('click');
    if (GS.blitzT <= 0) { const best = S.hi.blitz || 0, rec = GS.mayhem > best; endRun(rec ? 'NEW RECORD!' : 'TIME UP', `Blitz score ${fmt(GS.mayhem)} · best ${fmt(Math.max(best, GS.mayhem))} · ${GS.kills} kills · +${money(GS.cashRun)}`); }
  }

  /* ---------- Racing: fixed tracks per district, medals and best times ---------- */
  const TRACK_N = [{ n: 'Sprint', cps: 6 }, { n: 'Circuit', cps: 10 }, { n: 'Cone Alley', cps: 7, cones: true }, { n: 'Grand Tour', cps: 14 }];
  function raceTracks(dist) {
    const d = DBY[dist] || DISTS[0];
    return TRACK_N.map((t, i) => ({ id: dist + ':' + i, dist, name: d.name + ' ' + t.n, cps: t.cps, cones: !!t.cones, seed: d.seed * 31 + i * 977 }));
  }
  function trackPts(tr) {
    const r = mulberry(tr.seed), n0 = city.nodes[Math.floor(r() * city.nodes.length)], pts = roadRoute(tr.cps, n0, r);
    let len = 0, px = n0.x, py = n0.y; for (const p of pts) { len += hyp(p.x - px, p.y - py); px = p.x; py = p.y; }
    const par = len / 470 + (tr.cones ? 6 : 2);   // a gold time: fast, clean driving
    return { start: n0, pts, gold: par, silver: par * 1.2, bronze: par * 1.45 };
  }
  function raceSetup() {
    const tr = raceTracks(GS.dist).find(t => t.id === RACE_PICK) || raceTracks(GS.dist)[0], T0 = trackPts(tr), st = T0.start, p0 = T0.pts[0];
    GS.peds.length = 0; for (const c of GS.cars) { if (hyp(c.x - st.x, c.y - st.y) < 260) c.dead = true; } GS.cars = GS.cars.filter(c => !c.dead);
    const a = Math.atan2(p0.y - st.y, p0.x - st.x), car = makeCar(S.ride || 'sports', st.x, st.y, a, 'player'); applyRide(car); GS.cars.push(car);
    const pl = GS.pl; pl.car = car; car.driver = pl.look; pl.x = car.x; pl.y = car.y; GS.cam.x = car.x; GS.cam.y = car.y; if (X) { X.cam.x = car.x; X.cam.y = car.y; X.cam.yaw = a; }
    GS.race = { tr, T: T0, count: 3.5 }; GS.heat = 0;
  }
  function raceStep(dt) {
    const R0 = GS.race; if (R0.count > 0) { const c0 = Math.ceil(R0.count); R0.count -= dt; const c1 = Math.ceil(R0.count); GS.pl.car.v = 0; GS.pl.car.vx = GS.pl.car.vy = 0;
      if (c1 !== c0) { if (c1 > 0) { banner('' + c1, '#ffd23f'); SFX('click'); } else { banner('GO!', '#7ad957'); SFX('bell', { f: 784, n: 1 }); misStart('race:' + R0.tr.id, { id: 'race:' + R0.tr.id, name: R0.tr.name, txt: '', steps: [{ k: 'ring', pts: R0.T.pts, cones: R0.tr.cones, car: true }], cash: 0, xp: 0 }); } } }
  }
  function raceFinish(M) {
    const R0 = GS.race, t = M.t + M.pen, T0 = R0.T, medal = t <= T0.gold ? 'GOLD' : t <= T0.silver ? 'SILVER' : t <= T0.bronze ? 'BRONZE' : '';
    const key = R0.tr.id, rb = S.hi.race || (S.hi.race = {}), old = rb[key], best = !old || t < old.t;
    const rank = { GOLD: 3, SILVER: 2, BRONZE: 1, '': 0 }; if (best) rb[key] = { t, m: Math.max(rank[medal], old ? old.m : 0) }; else rb[key].m = Math.max(rb[key].m || 0, rank[medal]);
    const f = fest(), pay = Math.round(({ GOLD: 2500, SILVER: 1500, BRONZE: 900, '': 300 })[medal] * (1 + R0.tr.cps / 14) * (f.raceK || 1));
    S.cash += pay; GS.cashRun += pay; addXP(medal === 'GOLD' ? 400 : medal ? 250 : 100);
    S.st.races++; track('race'); if (R0.tr.cones) S.st.courses++; if (medal === 'GOLD') { S.st.golds++; track('gold'); }
    GS.mayhem = Math.max(1, Math.round(10000 / Math.max(1, t)));   // the game-over score for a race: faster is higher
    endRun(medal ? medal + ' MEDAL!' : 'FINISHED', `${R0.tr.name}: ${t.toFixed(2)}s${M.pen ? ' (incl. +' + M.pen + 's cones)' : ''} · ${best ? 'NEW BEST' : 'best ' + rb[key].t.toFixed(2) + 's'} · gold ${T0.gold.toFixed(1)}s · +${money(pay)}`);
  }

  /* ---------- your ride: paint and mods ---------- */
  function applyRide(c) {
    if (!c || K.bot || !S.cars.includes(c.type)) return c;
    const p = S.veh.paint[c.type]; if (p) { c.col = p; const pd = PAINTS.find(q => q.c === p); c.design = pd && pd.dz || null; }
    const mods = S.veh.mods[c.type] || []; c.mods = mods.slice(); c.glow = S.veh.glow[c.type] || GLOWS[0];
    let arm = 0, spd = 0; for (const id of mods) { const m = CMODS.find(q => q.id === id); if (m) { arm += m.armor || 0; spd += m.speed || 0; } }
    c.max = c.hp = Math.round(c.d.hp * (1 + arm)); c.vk = 1 + spd; return c;
  }

  /* ---------- secrets, collectibles, rare cars and easter eggs ---------- */
  function secretsStep(dt) {
    const pl = GS.pl, me = pl.car || pl, d = GS.dist;
    for (const c of city.cols || []) { const key = d + ':' + c.i; if (S.col.items[key] || hyp(c.x - me.x, c.y - me.y) > (pl.car ? 60 : 36)) continue;
      S.col.items[key] = Date.now(); track('collect'); const n = (city.cols || []).filter(q => S.col.items[d + ':' + q.i]).length, v = 500 * ((fest().lootK || 1)); S.cash += v; GS.cashRun += v; addXP(80);
      hqEarn('col', key);   /* HQ */
      notify({ kind: 'coll', title: DBY[d].item.toUpperCase() + ' FOUND', sub: n + ' of ' + city.cols.length + ' in ' + DBY[d].name, cash: v, col: '#4dfcff' }); SFX('kaching'); K.flash('#4dfcff', .12); }
    for (const s of city.secrets || []) { const key = d + ':' + s.i; if (S.col.secrets[key] || hyp(s.x - me.x, s.y - me.y) > s.r) continue;
      S.col.secrets[key] = Date.now(); const v = s.cash || 1500; S.cash += v; GS.cashRun += v; addXP(200);
      hqEarn('secret', key);   /* HQ */
      notify({ kind: 'secret', title: 'SECRET FOUND: ' + s.name.toUpperCase(), sub: s.text, cash: v, col: '#b45cff' }); banner('SECRET FOUND!', '#b45cff'); SFX('bell', { f: 392, n: 3 }); }
    // the rare car: get in it and it is yours
    const rc = GS.rareCar; if (rc && pl.car === rc && !S.cars.includes(rc.type)) { S.cars.push(rc.type); rc.rare = false; GS.rareCar = null; addXP(500);
      notify({ kind: 'car', title: 'RARE VEHICLE FOUND', sub: 'The ' + rc.d.name + ' is in your garage now', col: '#ffb020' }); banner('RARE CAR: ' + rc.d.name.toUpperCase(), '#ffb020'); SFX('kaching'); persist(); }
    // easter eggs: the four corners, laps round a fountain, a whole night
    const q = 1100, mx = md(me.x, WPX), my = md(me.y, WPY), cx = mx < q ? 1 : mx > WPX - q ? 2 : 0, cy = my < q ? 1 : my > WPY - q ? 2 : 0; if (cx && cy) GS.corners |= 1 << ((cx - 1) * 2 + cy - 1);
    if (GS.corners === 15 && !S.eggs.corners) S.eggs.corners = 1;
    if (pl.car && !S.eggs.fountain) { const f = city.props.find(p => p.k === 'fountain' && hyp(p.x - me.x, p.y - me.y) < 260);
      if (f) { const a = Math.atan2(me.y - f.y, me.x - f.x); if (GS.fang && GS.fang.f === f) { GS.fang.sum += angD(GS.fang.a, a); GS.fang.a = a; if (Math.abs(GS.fang.sum) > TAU * 3) S.eggs.fountain = 1; } else GS.fang = { f, a, sum: 0 }; } else GS.fang = null; }
  }

  /* ---------- your look: skin and outfit from the wardrobe; hats, gear, trails and kill effects ---------- */
  const eqd = sl => COSBY[S && S.cos.eq[sl]] || null;
  function playerLook() {
    const L = { skin: '#e8b48a', hair: '#2b1d14', shirt: '#e0453a', pants: '#2e3a59' }; if (K.bot || !S) return L;
    const sk = eqd('skin'), of = eqd('outfit'); if (sk) Object.assign(L, sk.d); if (of) Object.assign(L, of.d); return L;
  }
  function cosStep(dt) {
    const pl = GS.pl, tr = eqd('trail'); if (pl.car || !tr || !tr.d.cols) return;
    if (pl.moving && (GS.trT = (GS.trT || 0) - dt) <= 0) { GS.trT = .05; if (GS.trail.length < 60) GS.trail.push({ x: pl.x - Math.cos(pl.a) * 6 + rr(-4, 4), y: pl.y - Math.sin(pl.a) * 6 + rr(-4, 4), t: 0, T: .7, c: pick(tr.d.cols), vz: rr(10, 30) }); }
  }
  function killFx(p, id) {
    const k = id ? COSBY[id] : eqd('kill'); if (!k || !k.d.k || GS.kfx.length > 160) return;
    const n = k.d.k === 'ghost' ? 1 : k.d.k === 'bolt' ? 1 : 10;
    for (let i = 0; i < n; i++) GS.kfx.push({ k: k.d.k, x: p.x, y: p.y, z: 20, vx: rr(-120, 120), vy: rr(-120, 120), vz: k.d.k === 'ghost' ? 40 : rr(120, 260), t: 0, T: k.d.k === 'ghost' ? 1.6 : 1, c: pick(k.d.cols), a: R() * TAU });
    if (k.d.k === 'bolt') { SFX('sizzle', { x: p.x, y: p.y }); }
  }
  function stepMetaFx(dt) {
    if (!GS.trail) return;
    for (let i = GS.trail.length - 1; i >= 0; i--) { const q = GS.trail[i]; q.t += dt; if (q.t > q.T) GS.trail.splice(i, 1); }
    for (let i = GS.kfx.length - 1; i >= 0; i--) { const q = GS.kfx[i]; q.t += dt; if (q.t > q.T) { GS.kfx.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; if (q.k !== 'ghost') { q.vz -= 520 * dt; q.z = Math.max(1, q.z + q.vz * dt); } else q.z += q.vz * dt; q.a += dt * 6; }
  }
