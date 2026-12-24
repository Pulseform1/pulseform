  /* ================= DEAD HIGHWAY: THE CREW (expansion phase 5) =================
     55 survivors, each with a name, a portrait, a profession, a rarity, a story and a passive bonus. They turn up at
     supply stations, in newly reached regions and after boss levels; recruiting is free. Seats on duty are limited by the
     crew quarters (bought with gears; every Crew Quarters platform adds two more). Crew on duty gain experience from every
     level finished and are promoted with gears and parts. Nobody ever leaves: losing a level costs no one. The journal
     records every survivor discovered, with rewards for whole professions, every region and big milestones. */

  const DH_PROF = {
    mech: { n: 'Mechanic', pl: 'Mechanics', c: '#e8a030', ic: 'wrench', plat: 'repair' },
    eng: { n: 'Engineer', pl: 'Engineers', c: '#ff7a3a', ic: 'gear', plat: 'shop' },
    drv: { n: 'Driver', pl: 'Drivers', c: '#e84a4a', ic: 'bolt', plat: 'heavy' },
    scav: { n: 'Scavenger', pl: 'Scavengers', c: '#b8a060', ic: 'box', plat: 'storage' },
    nav: { n: 'Navigator', pl: 'Navigators', c: '#4ab0e8', ic: 'pin', plat: 'obs' },
    med: { n: 'Medic', pl: 'Medics', c: '#5ad07a', ic: 'heart', plat: 'crew' },
    qm: { n: 'Quartermaster', pl: 'Quartermasters', c: '#c8b030', ic: 'box', plat: 'storage' },
    res: { n: 'Researcher', pl: 'Researchers', c: '#a87aff', ic: 'star', plat: 'shop' },
    elec: { n: 'Electrician', pl: 'Electricians', c: '#ffd23f', ic: 'bolt', plat: 'util' },
    expl: { n: 'Explorer', pl: 'Explorers', c: '#7ac85a', ic: 'pin', plat: 'obs' },
  };
  const DH_PROFS = Object.keys(DH_PROF);
  // id is made from the name. g: f or m (for the portrait), o: 1 if old (grey hair), x: an epic or legendary survivor's second specialty
  const DH_CREW = `Rosa Delgado|f|0|mech|common|interstate||Ran a tire shop off Exit 12 until the dead came. Still carries her favourite lug wrench everywhere.
Hank Bellweather|m|1|drv|common|interstate||Long-haul trucker, thirty years on the road. Claims he has never missed a delivery and does not plan to start now.
Priya Raman|f|0|med|common|interstate||A night-shift nurse who walked out of a fallen hospital carrying two bags of supplies and a cat.
Tobias Finch|m|0|scav|common|rust||Knows every junkyard in three states by smell. Cannot walk past a bin without looking inside.
Lena Kowalski|f|0|eng|common|rust||Built her own generator out of a lawnmower and a bicycle. It still works, mostly.
Marcus Hale|m|0|qm|common|rust||A former grocery manager. Counts everything twice and labels the rest.
Juniper Ashby|f|0|nav|common|dust||Grew up reading paper maps on road trips. Now they are the only maps that work.
Dale Pruitt|m|0|elec|common|dust||A line repairman who keeps a pocketful of fuses for luck.
Wren Calloway|f|0|expl|common|dust||Hiked the backcountry for fun before the fall. Now she does it to stay alive.
Omar Haddad|m|0|mech|common|pine||A school bus mechanic who once got a bus running with chewing gum and wire.
Bea Thornton|f|1|res|common|pine||A librarian who saved the technical manuals first, fiction second and cookbooks third.
Eli Navarro|m|0|drv|common|pine||Delivered pizzas in a beaten-up hatchback. Says zombies are easier than rush hour.
Gus Lindqvist|m|1|scav|common|frost||An ice fisherman who knows where everything frozen ends up.
Nadia Petrov|f|0|med|common|frost||A ski patrol medic: splints, stitches and a very calm voice.
Clyde Mercer|m|1|qm|common|iron||Ran a hardware store. Can find the right size of bolt blindfolded.
Sunny Okafor|f|0|elec|common|iron||Wired stage lights for touring bands. The convoy's lights have never looked better.
Ivy Marsh|f|0|nav|common|hollow||Used to plan bus routes for the city. She would like a word about your route choices.
Ruben Castillo|m|0|expl|common|hollow||A park ranger who still wears the hat, and still gives the safety talk.
Theo Blackwood|m|0|mech|uncommon|rust||Kept a fleet of garbage trucks alive for twenty years on a budget of nothing.
Mira Saito|f|0|eng|uncommon|dust||A drone hobbyist who builds tiny helpers out of old phones.
Bo Jennings|m|0|drv|uncommon|frost||Drove snowplows through blizzards. Thinks a horde is just a different kind of snowdrift.
Ada Whitlock|f|1|scav|uncommon|iron||A pawnshop owner with an eye for anything worth more than it looks.
Felix Brandt|m|0|nav|uncommon|pine||A former air traffic controller who still talks in call signs.
Hope Delacroix|f|0|med|uncommon|hollow||A vet. Says people are just big animals that complain more.
Winston Pike|m|1|qm|uncommon|black||An army supply sergeant: retired, then un-retired.
Cora Lindgren|f|0|res|uncommon|tunnels||A chemistry teacher who can make soap, glue or a smoke bomb out of almost anything.
Jasper Quill|m|0|elec|uncommon|black||Repaired arcade machines. Brings dead circuits back with a soldering iron and patience.
Sage Whitfield|f|0|expl|uncommon|coast||A storm chaser who traded tornadoes for something worse.
Ray Montoya|m|0|mech|uncommon|tunnels||A subway maintenance worker who knows how to fix things in the dark.
Lucy Graves|f|0|scav|uncommon|coast||Beachcomber, metal-detecting champion, finder of lost things.
Pete Abernathy|m|0|drv|uncommon|ash||A stunt driver for cheap action movies. His driving was the only real thing on set.
Opal Reyes|f|0|elec|uncommon|plains||Fixed wind turbines on the plains. Not afraid of heights or sparks.
Viktor Halloran|m|0|eng|rare|iron||A steel mill foreman who can weld a plate onto a moving truck.
Imani Clarke|f|0|med|rare|black||An army field surgeon. Works fast, says little and never loses her nerve.
Diego Santana|m|0|nav|rare|coast||A ship's navigator who finds north by the stars, the wind or the smell of the sea.
Hazel Mortimer|f|1|res|rare|hollow||A botanist who listed every plant that survived the fall, and which ones you can eat.
Knox Varga|m|0|scav|rare|tunnels||A former urban explorer who knows every hidden room under the city.
Greta Holm|f|0|qm|rare|frost||Ran a mountain supply depot. Nothing goes in or out without her say-so.
Ezra Cole|m|0|expl|rare|ash||A volcanologist who walked out of the ashfall with notes on every safe road.
Mabel Tran|f|0|mech|rare|plains||A crop-duster mechanic who can patch an engine mid-flight, or mid-horde.
Silas Wright|m|0|drv|rare|deadwater||A swamp airboat racer. Floors it first and never asks questions.
June Albright|f|0|elec|rare|deadwater||A radio engineer who keeps the convoy's antennas listening for other survivors.
Cyrus Bell|m|1|eng|rare|frontier||Built bridges for the state. Now builds ramps, barricades and whatever else is needed.
Captain Odessa Vale|f|0|nav|epic|black|expl|Commanded a coast guard cutter. Reads roads like tides and never steers the convoy wrong.
Doc Ambrose Kettle|m|1|med|epic|deadwater|qm|A country doctor with a bag that seems bottomless and a joke for every stitch.
Rook Mallory|f|0|scav|epic|tunnels|expl|A legend among scavengers. They say she once stripped a whole mall in one night.
Professor Lionel Grey|m|1|res|epic|ash|eng|A physicist who carried his lab notebooks through the fall. The diagrams keep getting stranger.
Iron Annie Brook|f|0|mech|epic|frontier|eng|Welded the first armoured bus of the wasteland. Her name is painted on its side.
Zeke Morrow|m|0|drv|epic|plains|elec|Won every demolition derby in the county. Now he plays for higher stakes.
Thea Voss|f|0|elec|epic|frontier|res|A power plant engineer who keeps the lights on through anything.
The Cartographer|f|1|nav|legendary|horizon|expl|Nobody knows her real name. She has been drawing the map of the new world since the first day, and says it is almost finished.
Old Man Grady|m|1|mech|legendary|horizon|qm|The oldest mechanic on the road. He has fixed everything there is to fix except the world, and he is working on that.
Selene Ardent|f|0|expl|legendary|frontier|scav|She has walked to the edge of every map and come back. She says there is another highway past the last one.
Atlas Kade|m|0|qm|legendary|horizon|scav|Ran the biggest survivor market in the wasteland. Everyone owes him a favour.
Dr. Nkem Okonkwo|f|0|res|legendary|deadwater|med|The scientist who studied the dead from the very start. She is closer to understanding them than anyone alive.`.split('\n').map((l, i) => {
    const [n, g, o, p, rar, reg, x, d] = l.split('|'); return { id: 'cr_' + n.toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_|_$/g, ''), i, n, g, old: o === '1', p, rar, reg, x, d };
  });
  const DH_CRBY = {}; for (const c of DH_CREW) DH_CRBY[c.id] = c;
  const DH_CRM = { common: 1, uncommon: 1.5, rare: 2.2, epic: 3.2, legendary: 4.5 };
  const DH_CRMAX = 10;
  // seats on duty: bought one step at a time (the plan's 2 / 4 / 6 / 10 / 15 / 20 / 30 / 50)
  const DH_SEATS = [{ n: 2, c: 0, lv: 0 }, { n: 4, c: 1500, lv: 5 }, { n: 6, c: 5000, lv: 12 }, { n: 10, c: 15000, lv: 25 }, { n: 15, c: 40000, lv: 45 }, { n: 20, c: 100000, lv: 70 }, { n: 30, c: 250000, lv: 100 }, { n: 50, c: 650000, lv: 140 }];

  /* ---------- the save ---------- */
  // own: id -> { lv, xp, on (on duty), a (assigned section: 0 the fortress, i the i-th platform), at (where found), t (when) }
  // seen: id -> where found (the journal); wait: ids found but not yet recruited; q: seat level bought; rw: rewards paid
  function dhCrewFix(v) {
    v = dhO(v) ? v : {}; const N = (x, a, b, z) => Math.floor(dhN(x, a, b, z)), o = { own: {}, seen: {}, wait: [], q: N(v.q, 0, DH_SEATS.length - 1, 0), rw: {}, xpAll: dhN(v.xpAll, 0, 1e12, 0), start: !!v.start };
    if (dhO(v.own)) for (const k in v.own) { const c = v.own[k]; if (!DH_CRBY[k] || !dhO(c)) continue; o.own[k] = { lv: N(c.lv, 1, DH_CRMAX, 1), xp: dhN(c.xp, 0, 1e9, 0), on: !!c.on, a: N(c.a, 0, 10, 0), at: typeof c.at === 'string' ? c.at.slice(0, 60) : '' }; }
    if (dhO(v.seen)) for (const k in v.seen) if (DH_CRBY[k]) o.seen[k] = typeof v.seen[k] === 'string' ? v.seen[k].slice(0, 60) : 'The road';
    for (const k in o.own) if (!o.seen[k]) o.seen[k] = o.own[k].at || 'The road';
    if (Array.isArray(v.wait)) for (const k of v.wait) if (DH_CRBY[k] && !o.own[k] && !o.wait.includes(k)) o.wait.push(k);
    if (dhO(v.rw)) for (const k in v.rw) o.rw[k] = 1;
    return o;
  }
  const dhCr = () => { const d = dhS(); return d && d.crew; };
  const dhSeats = () => { const C = dhCr(); return C ? DH_SEATS[C.q].n + 2 * dhPlats().filter(p => p.t === 'crew').length : 2; };
  const dhOnDuty = () => { const C = dhCr(); return C ? Object.keys(C.own).filter(k => C.own[k].on) : []; };
  const dhCrNeed = lv => Math.round(30 * Math.pow(1.55, lv - 1));
  function dhCrPromoCost(c, lv) {
    const R = DH_CRM[c.rar], g = Math.round(150 * Math.pow(1.75, lv - 1) * R), m = {};
    if (lv < 4) { m.scrap = 3 + lv * 2; m.bolts = 2 + lv; } else if (lv < 7) { m.elec = lv - 1; m.panel = lv - 2; m.scrap = 6 + lv; } else { m.circ = lv - 5; m.batt = lv - 6; m.alloy = lv - 6; }
    return { g, m };
  }

  /* ---------- what the crew do ---------- */
  // the bonus value of one survivor: rarity × level × where they work (their own kind of platform: +25%; the command platform: +10%)
  function dhCrV(id) {
    const C = dhCr(), c = DH_CRBY[id], o = C.own[id]; if (!o) return 0; let k = DH_CRM[c.rar] * (1 + .2 * (o.lv - 1));
    const p = o.a ? dhPlats()[o.a - 1] : null; if (p) { if (p.t === DH_PROF[c.p].plat || (c.p === 'qm' && p.t === 'storage') || (c.p === 'res' && p.t === 'shop')) k *= 1.25; else if (p.t === 'cmd') k *= 1.1; }
    return k;
  }
  // the total value of each profession on duty (second specialties count half)
  function dhCrewV() {
    const d = dhS(); if (!d || !d.crew) return {}; if (DHK.crewV === DH.ver && DHK.crewT) return DHK.crewT;
    const T = {}; for (const p of DH_PROFS) T[p] = 0; const seats = dhSeats(); let n = 0;
    for (const id in d.crew.own) { const o = d.crew.own[id]; if (!o.on || n >= seats) continue; n++; const c = DH_CRBY[id], v = dhCrV(id); T[c.p] += v; if (c.x) T[c.x] += v * .5; }
    DHK.crewT = T; DHK.crewV = DH.ver; return T;
  }
  function dhCrewK(k) { if (DH_NOMETA) return k === 'kits' || k === 'cans' || k === 'heal' || k === 'bp' ? 0 : 1;   // no crew: no bonus either way
    const T = dhCrewV(); if (!T.mech && T.mech !== 0) return k === 'kits' || k === 'cans' ? 0 : 1;
    switch (k) {
      case 'craft': return 1 - Math.min(.35, .02 * T.eng);
      case 'up': return 1 - Math.min(.3, .015 * T.eng);
      case 'sup': return 1 + .03 * T.scav;
      case 'mats': return 1 + .03 * T.scav;
      case 'rare': return 1 + .04 * T.nav;
      case 'xp': return 1 + .05 * T.med;
      case 'heal': return Math.min(.15, .01 * T.med);
      case 'kits': return Math.floor(T.qm / 2.5);
      case 'cans': return Math.floor(T.qm / 4);
      case 'bp': return Math.min(.6, .04 * T.res);
      case 'fire': return 1 + Math.min(.25, .01 * T.elec);
      case 'reg': return 1 + .05 * T.expl;
    }
    return 1;
  }
  function dhCrewStat(st) { if (DH_NOMETA) return;
    const T = dhCrewV(); if (T.mech === undefined) return;
    st.rep += .25 * T.mech; st.spd *= 1 + Math.min(.2, .01 * T.drv); st.ram *= 1 + .03 * T.drv; st.sh = Math.round(st.sh * (1 + .02 * T.elec));
  }
  // one survivor's bonus in words (v: their value)
  function dhCrTxt(p, v) {
    const f = x => (Math.round(x * 10) / 10).toString(), pc = x => f(x) + '%';
    switch (p) {
      case 'mech': return '+' + f(.25 * v) + ' hull repaired a second';
      case 'eng': return 'Crafting ' + pc(2 * v) + ' and upgrades ' + pc(1.5 * v) + ' cheaper';
      case 'drv': return '+' + pc(v) + ' speed, +' + pc(3 * v) + ' ram damage';
      case 'scav': return '+' + pc(3 * v) + ' station gears and parts';
      case 'nav': return 'Rare stations ' + pc(4 * v) + ' likelier; calls out good stations ahead';
      case 'med': return 'Heals ' + pc(v) + ' after every wave; crew learn ' + pc(5 * v) + ' faster';
      case 'qm': return 'Storage: +' + f(v * .4) + ' repair kit and +' + f(v * .25) + ' canister slots (whole slots count, crew added together)';
      case 'res': return pc(4 * v) + ' chance of blueprint scraps every level';
      case 'elec': return '+' + pc(v) + ' fire rate, +' + pc(2 * v) + ' shield';
      case 'expl': return '+' + pc(5 * v) + ' gears from regions found and cleared';
    }
    return '';
  }

  /* ---------- finding survivors ---------- */
  // the pool: not yet found, from a region you have reached (or the given one), up to a rarity
  function dhCrewPool(reg, maxR) {
    const d = dhS(), C = d.crew, mr = dhRi(maxR || 'legendary');
    return DH_CREW.filter(c => !C.seen[c.id] && (reg ? c.reg === reg : d.reg.seen[c.reg] || c.reg === 'interstate') && dhRi(c.rar) <= mr);
  }
  // finds one: it joins the journal and waits to be recruited in the garage. where: shown in the journal
  function dhCrewFind(where, reg, maxR, minR) { if (DH_NOMETA) return null;
    const C = dhCr(); if (!C) return null; let pool = dhCrewPool(reg, maxR); if (minR) { const hi = pool.filter(c => dhRi(c.rar) >= dhRi(minR)); if (hi.length) pool = hi; }
    if (!pool.length && reg) pool = dhCrewPool(null, maxR);
    if (!pool.length) return null;
    // rarer survivors are rarer
    let tot = 0; for (const c of pool) tot += DH_RAR[c.rar].w; let x = Math.random() * tot, pick = pool[0]; for (const c of pool) { x -= DH_RAR[c.rar].w; if (x <= 0) { pick = c; break; } }
    C.seen[pick.id] = where; if (!C.wait.includes(pick.id)) C.wait.push(pick.id); dhAchCheck(); dhSave(); return pick;
  }
  // a station: a small chance, better at rarer stations
  function dhCrewStation(r, s, out) { if (DH_NOMETA) return;
    const ch = { common: .03, uncommon: .06, rare: .12, epic: .25, legendary: .5 }[s.rar] || .03; if (Math.random() > ch) return;
    const c = dhCrewFind(s.n, null, DH_RO[Math.min(4, dhRi(s.rar) + 1)]); if (c) out.push({ ic: 'star', t: 'Survivor: ' + c.n + ' (' + DH_PROF[c.p].n + ') will meet you at the garage', c: DH_RAR[c.rar].c });
  }
  function dhCrewRegFind(g) { const c = dhCrewFind(g.n, g.id); return c; }
  function dhCrewLevelDone(L, out) { if (DH_NOMETA) return;
    const d = dhS(), C = d.crew; if (!C) return;
    // experience for everyone on duty
    const xp = (8 + L * .3) * (out.first ? 1 : .4) * dhCrewK('xp'); let up = 0;
    for (const id of dhOnDuty()) { const o = C.own[id]; if (o.lv >= DH_CRMAX) continue; const was = o.xp >= dhCrNeed(o.lv); o.xp = Math.min(dhCrNeed(o.lv), o.xp + xp); if (!was && o.xp >= dhCrNeed(o.lv)) up++; }
    C.xpAll += xp * dhOnDuty().length; if (up) out.crewUp = up;
    // researchers: blueprint scraps
    if (Math.random() < dhCrewK('bp')) { dhMatAdd({ bp: 1 }); out.mats = out.mats || {}; out.mats.bp = (out.mats.bp || 0) + 1; }
    // a boss level, the first time: a survivor (rare or better when there is one)
    if (L % 10 === 0 && out.first && !C.rw['boss' + L]) { C.rw['boss' + L] = 1; const c = dhCrewFind('Level ' + L + ' boss', null, null, 'rare'); if (c) out.crew = c; }
  }
  // an older save: the first survivor, and one for each region already reached (once)
  function dhCrewCatchUp() { if (DH_NOMETA) return;
    const d = dhS(), C = d && d.crew; if (!C || C.start) return null; C.start = true;
    const first = DH_CRBY.cr_rosa_delgado; C.seen[first.id] = 'Exit 12, the Interstate'; C.own[first.id] = { lv: 1, xp: 0, on: true, a: 0, at: C.seen[first.id] };
    C.wait = C.wait.filter(k => k !== first.id); const got = [first]; for (const g of DH_REG) if (d.reg.seen[g.id]) { const c = dhCrewFind(g.n, g.id); if (c) got.push(c); }
    DH.ver++; dhAchCheck(); dhSave(); return got;
  }
  function dhCrewRecruit(id) {
    const C = dhCr(), c = DH_CRBY[id]; if (!C || !c || C.own[id]) return false; C.wait = C.wait.filter(k => k !== id);
    C.own[id] = { lv: 1, xp: 0, on: dhOnDuty().length < dhSeats(), a: dhCrewBestSpot(c), at: C.seen[id] || 'The road' }; DH.ver++; dhAchCheck(); dhCrewRewards(); dhSave(); return true;
  }
  // the best section for a survivor: their own kind of platform if there is one
  function dhCrewBestSpot(c) { const P = dhPlats(); const i = P.findIndex(p => p.t === DH_PROF[c.p].plat); return i >= 0 ? i + 1 : 0; }
  function dhCrewDuty(id, on) {
    const C = dhCr(), o = C && C.own[id]; if (!o) return false; if (on && !o.on && dhOnDuty().length >= dhSeats()) return false; o.on = !!on; DH.ver++; dhSave(); return true;
  }
  function dhCrewPromo(id) {
    const d = dhS(), C = d.crew, o = C.own[id], c = DH_CRBY[id]; if (!o || o.lv >= DH_CRMAX || o.xp < dhCrNeed(o.lv)) return false;
    const cost = dhCrPromoCost(c, o.lv); if (d.gears < cost.g) return false; for (const k in cost.m) if ((d.craft.m[k] || 0) < cost.m[k]) return false;
    dhGearSpend(cost.g); for (const k in cost.m) d.craft.m[k] -= cost.m[k]; o.lv++; o.xp = 0; DH.ver++; dhAchCheck(); dhSave(); return true;
  }
  function dhCrPromoWhy(id) {
    const d = dhS(), o = d.crew.own[id], c = DH_CRBY[id]; if (o.lv >= DH_CRMAX) return 'Top level'; if (o.xp < dhCrNeed(o.lv)) return 'Needs more experience';
    const cost = dhCrPromoCost(c, o.lv); if (d.gears < cost.g) return 'Not enough gears'; for (const k in cost.m) if ((d.craft.m[k] || 0) < cost.m[k]) return 'Needs ' + DH_MBY[k].n; return '';
  }
  function dhSeatBuy() {
    const d = dhS(), C = d.crew, nx = DH_SEATS[C.q + 1]; if (!nx || d.best < nx.lv || !dhGearSpend(nx.c)) return false; C.q++; DH.ver++; dhAchCheck(); dhSave(); return true;
  }

  /* ---------- the journal's rewards ---------- */
  const DH_CRCOS = [
    { id: 'flag_crew', cat: 'flag', n: "Survivor's Banner", v: '#d8c8a0', how: { crew: 'Journal: discover 10 survivors' }, need: s => s.found >= 10 },
    { id: 'lt_crew', cat: 'lt', n: 'Campfire Lanterns', v: '#ffb060', how: { crew: 'Journal: discover 25 survivors' }, need: s => s.found >= 25 },
    { id: 'ex_crew', cat: 'ex', n: 'Caravan Smoke', v: '#c8b8e8', how: { crew: 'Journal: a survivor of every profession' }, need: s => s.profs >= 10 },
    { id: 'head_crew', cat: 'head', n: 'Homeward Lights', v: '#ffe2a8', how: { crew: 'Journal: a survivor from every region' }, need: s => s.regs >= DH_REG.length },
    { id: 'paint_crew', cat: 'paint', n: 'Wayfarer Teal', v: '#3a7a78', how: { crew: 'Journal: discover 40 survivors' }, need: s => s.found >= 40 },
    { id: 'paint_roster', cat: 'paint', n: 'Full Roster Gold', v: '#c8962a', how: { crew: 'Journal: discover all 55 survivors' }, need: s => s.found >= DH_CREW.length },
  ];
  for (const c of DH_CRCOS) { const q = { id: c.id, cat: c.cat, n: c.n, v: c.v, how: c.how }; DH_COS.push(q); DH_CBY[c.id] = q; }
  function dhCrewSum() {
    const C = dhCr(), s = { found: 0, profs: 0, regs: 0, byP: {}, byR: {} }; if (!C) return s;
    for (const c of DH_CREW) { const k = !!C.seen[c.id]; s.byP[c.p] = s.byP[c.p] || [0, 0]; s.byP[c.p][1]++; s.byR[c.reg] = s.byR[c.reg] || [0, 0]; s.byR[c.reg][1]++; if (k) { s.found++; s.byP[c.p][0]++; s.byR[c.reg][0]++; } }
    s.profs = DH_PROFS.filter(p => s.byP[p][0] > 0).length; s.regs = DH_REG.filter(g => s.byR[g.id] && s.byR[g.id][0] > 0).length; return s;
  }
  // a whole profession found: gears and parts; the milestones: their looks. Paid once each
  function dhCrewRewards() {
    const d = dhS(), C = d.crew; if (!C) return []; const s = dhCrewSum(), out = [];
    for (const p of DH_PROFS) if (s.byP[p][0] >= s.byP[p][1] && !C.rw['p_' + p]) { C.rw['p_' + p] = 1; const g = Math.round(3000 * DH_GK); dhGearAdd(g); dhMatAdd({ alloy: 2, circ: 2 }); out.push('All ' + DH_PROF[p].pl + ': +' + fmt(g) + ' gears, 2 Alloy, 2 Circuits'); }
    for (const c of DH_CRCOS) if (c.need(s) && !d.cown[c.id]) { d.cown[c.id] = 1; out.push('New look: ' + c.n); }
    return out;
  }

  /* ---------- achievements ---------- */
  {
    const A = (stat, key, steps, names, gear, txt) => steps.forEach((n, i) => { const a = { id: key + '_' + (i + 1), stat, n: names[i], need: n, g: gear[i], d: txt(n) }; DH_ACH.push(a); DH_ABY[a.id] = a; });
    A('crewOwn', 'crew', [1, 5, 15, 30, 55], ['First Recruit', 'Small Crew', 'Road Family', 'Caravan', 'Full Roster'], [100, 500, 2000, 6000, 20000], n => n === 1 ? 'Recruit a survivor' : `Recruit ${n} survivors`);
    A('crewLeg', 'crewleg', [1, 5], ['Living Legend', 'Hall of Legends'], [3000, 15000], n => n === 1 ? 'Recruit a legendary survivor' : 'Recruit every legendary survivor');
    A('crewMax', 'crewmax', [1, 5], ['Veteran', 'Seasoned Crew'], [2000, 8000], n => n === 1 ? 'Promote a survivor to level 10' : `Promote ${n} survivors to level 10`);
    A('crewProf', 'crewprof', [1, 5, 10], ['Specialists', 'Guild', 'Every Trade'], [1500, 5000, 12000], n => n === 1 ? 'Find every survivor of one profession' : `Find every survivor of ${n} professions`);
  }
  function dhStatOf6(k) {
    const C = dhCr(); if (!C) return 0; const own = Object.keys(C.own);
    switch (k) {
      case 'crewOwn': return own.length; case 'crewLeg': return own.filter(id => DH_CRBY[id].rar === 'legendary').length;
      case 'crewMax': return own.filter(id => C.own[id].lv >= DH_CRMAX).length; case 'crewProf': { const s = dhCrewSum(); return DH_PROFS.filter(p => s.byP[p][0] >= s.byP[p][1]).length; }
    }
    return dhStatOf7(k);
  }

  /* ---------- portraits: drawn from the survivor's own traits (SVG), cached ---------- */
  const DH_CRPIC = {};
  function dhCrPic(id, sz, dark) {
    const c = DH_CRBY[id]; if (!c) return ''; const key = id + (dark ? ':d' : ''); let s = DH_CRPIC[key];
    if (!s) {
      let h = 0; for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const pk = a => a[(h = (h * 1103515245 + 12345) >>> 0) % a.length];
      const SK = ['#f3d2b4', '#e6b48e', '#c98e66', '#a86d48', '#7d4e32', '#5a3826'], HC = ['#2a1d16', '#4a2e1c', '#7a4a26', '#b07a3a', '#d8b066', '#8a2e1a', '#1c1c22'];
      const sk = pk(SK), hc = c.old ? pk(['#c8c8c8', '#e0e0dc', '#9a9a9a']) : pk(HC), R = DH_RAR[c.rar].c, P = DH_PROF[c.p], ri = dhRi(c.rar), k = '#14161b';
      const cloth = pk(['#5a6a7a', '#7a5a3a', '#4a6a4a', '#6a4a5a', '#3a4a6a', '#8a7a5a']), hs = pk(c.g === 'f' ? ['long', 'bun', 'pony', 'curly', 'bob'] : ['short', 'bald', 'curly', 'mohawk', 'short']), beard = c.g === 'm' && pk([0, 0, 1, 2]);
      let g = `<defs><radialGradient id="g${c.i}" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="${dhMix(R, '#ffffff', .25)}"/><stop offset="1" stop-color="${dhMix(R, '#000000', .55)}"/></radialGradient></defs>`;
      g += `<rect x="1" y="1" width="78" height="78" rx="14" fill="url(#g${c.i})" stroke="${ri >= 3 ? '#ffe08a' : k}" stroke-width="${ri >= 3 ? 3 : 2}"/>`;
      if (ri >= 4) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g += `<path d="M40 40 L${40 + Math.cos(a) * 60} ${40 + Math.sin(a) * 60} L${40 + Math.cos(a + .2) * 60} ${40 + Math.sin(a + .2) * 60} Z" fill="#fff6c0" opacity=".14"/>`; }
      // long hair behind the head
      if (hs === 'long' || hs === 'curly' && c.g === 'f') g += `<path d="M20 38 Q18 66 26 72 L54 72 Q62 66 60 38 Z" fill="${hc}" stroke="${k}" stroke-width="1.5"/>`;
      // shoulders: profession clothes
      g += `<path d="M10 80 Q12 60 28 57 L52 57 Q68 60 70 80 Z" fill="${cloth}" stroke="${k}" stroke-width="2"/><path d="M33 57 L40 66 L47 57" fill="none" stroke="${dhMix(cloth, '#000', .35)}" stroke-width="2"/>`;
      if (c.p === 'med') g += `<path d="M28 60 Q40 74 52 60" fill="none" stroke="#3a3d44" stroke-width="2"/><circle cx="52" cy="62" r="2.5" fill="#c8ccd2"/>`;
      if (c.p === 'mech') g += `<rect x="46" y="64" width="12" height="4" rx="1" fill="#c8ccd2" transform="rotate(-30 52 66)"/>`;
      if (c.p === 'nav') g += `<circle cx="40" cy="70" r="4" fill="#d8b040" stroke="${k}" stroke-width="1.2"/><path d="M40 67 L41 70 L40 73 L39 70 Z" fill="#c83a2a"/>`;
      if (c.p === 'qm') g += `<rect x="24" y="62" width="10" height="7" rx="1" fill="#c8b070" stroke="${k}" stroke-width="1"/>`;
      if (c.p === 'scav') g += `<path d="M14 80 Q16 62 26 58 L24 80 Z M66 80 Q64 62 54 58 L56 80 Z" fill="${dhMix(cloth, '#000', .25)}"/>`;
      g += `<rect x="35" y="49" width="10" height="10" fill="${dhMix(sk, '#000', .12)}"/>`;
      g += `<ellipse cx="22" cy="40" rx="3.5" ry="5" fill="${sk}" stroke="${k}" stroke-width="1.5"/><ellipse cx="58" cy="40" rx="3.5" ry="5" fill="${sk}" stroke="${k}" stroke-width="1.5"/>`;
      g += `<ellipse cx="40" cy="38" rx="17" ry="19" fill="${sk}" stroke="${k}" stroke-width="2"/>`;
      // hair on top
      if (hs === 'short') g += `<path d="M23 34 Q24 18 40 18 Q56 18 57 34 Q50 26 40 26 Q30 26 23 34 Z" fill="${hc}" stroke="${k}" stroke-width="1.5"/>`;
      else if (hs === 'mohawk') g += `<path d="M36 26 Q36 10 40 8 Q44 10 44 26 Z" fill="${hc}" stroke="${k}" stroke-width="1.5"/>`;
      else if (hs === 'curly') { for (let i = 0; i < 7; i++) g += `<circle cx="${24 + i * 5.3}" cy="${24 - Math.sin(i / 6 * Math.PI) * 6}" r="5.2" fill="${hc}" stroke="${k}" stroke-width="1.2"/>`; }
      else if (hs === 'bald') g += `<path d="M26 30 Q40 22 54 30" fill="none" stroke="${dhMix(sk, '#fff', .3)}" stroke-width="2"/>`;
      else { g += `<path d="M22 38 Q20 18 40 17 Q60 18 58 38 Q54 26 44 24 Q34 28 22 38 Z" fill="${hc}" stroke="${k}" stroke-width="1.5"/>`; if (hs === 'bun') g += `<circle cx="40" cy="14" r="6" fill="${hc}" stroke="${k}" stroke-width="1.5"/>`; if (hs === 'pony') g += `<path d="M56 30 Q66 40 60 56" fill="none" stroke="${hc}" stroke-width="6" stroke-linecap="round"/>`; if (hs === 'bob') g += `<path d="M22 36 Q20 50 26 52 M58 36 Q60 50 54 52" fill="none" stroke="${hc}" stroke-width="5" stroke-linecap="round"/>`; }
      // the face
      const eY = 39, gl = c.p === 'res' || c.old && pk([0, 1]);
      g += `<path d="M30 ${eY - 6} L36 ${eY - 7}" stroke="${dhMix(hc, '#000', .2)}" stroke-width="2" stroke-linecap="round"/><path d="M44 ${eY - 7} L50 ${eY - 6}" stroke="${dhMix(hc, '#000', .2)}" stroke-width="2" stroke-linecap="round"/>`;
      g += `<circle cx="33" cy="${eY}" r="2.2" fill="${k}"/><circle cx="47" cy="${eY}" r="2.2" fill="${k}"/><path d="M40 ${eY + 2} Q38 ${eY + 8} 41 ${eY + 8}" fill="none" stroke="${dhMix(sk, '#000', .3)}" stroke-width="1.5"/>`;
      g += pk([0, 1]) ? `<path d="M34 ${eY + 12} Q40 ${eY + 16} 46 ${eY + 12}" fill="none" stroke="${k}" stroke-width="1.8" stroke-linecap="round"/>` : `<path d="M35 ${eY + 13} L45 ${eY + 13}" stroke="${k}" stroke-width="1.8" stroke-linecap="round"/>`;
      if (beard === 1) g += `<path d="M24 42 Q26 60 40 60 Q54 60 56 42 Q50 52 40 52 Q30 52 24 42 Z" fill="${hc}" stroke="${k}" stroke-width="1.2"/>`;
      if (beard === 2) g += `<path d="M33 ${eY + 10} Q40 ${eY + 7} 47 ${eY + 10}" fill="none" stroke="${hc}" stroke-width="3" stroke-linecap="round"/>`;
      if (gl) g += `<circle cx="33" cy="${eY}" r="5" fill="none" stroke="#2a2d33" stroke-width="1.6"/><circle cx="47" cy="${eY}" r="5" fill="none" stroke="#2a2d33" stroke-width="1.6"/><path d="M38 ${eY} L42 ${eY}" stroke="#2a2d33" stroke-width="1.6"/>`;
      if (ri >= 3 && pk([0, 1])) g += c.g === 'm' ? `<path d="M28 ${eY - 4} L38 ${eY - 4} L37 ${eY + 3} L29 ${eY + 3} Z" fill="#1c1d21"/><path d="M22 ${eY - 9} L58 ${eY - 1}" stroke="#1c1d21" stroke-width="1.4"/>` : `<path d="M50 ${eY + 4} L55 ${eY + 11}" stroke="#a8503a" stroke-width="1.6"/>`;
      // headgear: what the profession wears
      const hat = { mech: `<path d="M22 30 Q24 16 40 16 Q56 16 58 30 Z" fill="#c8462a" stroke="${k}" stroke-width="1.5"/><path d="M22 30 L66 32 L64 35 L22 33 Z" fill="#9a3420" stroke="${k}" stroke-width="1.2"/>`,
        eng: `<rect x="24" y="24" width="32" height="7" rx="3" fill="#3a3d44"/><circle cx="33" cy="27" r="5" fill="#5ac8e8" stroke="${k}" stroke-width="1.5"/><circle cx="47" cy="27" r="5" fill="#5ac8e8" stroke="${k}" stroke-width="1.5"/>`,
        drv: `<path d="M23 32 Q22 15 40 15 Q58 15 57 32 L52 30 Q40 24 28 30 Z" fill="#6a4a2a" stroke="${k}" stroke-width="1.5"/><rect x="27" y="35" width="11" height="7" rx="2" fill="#1c2a3a" opacity=".9"/><rect x="42" y="35" width="11" height="7" rx="2" fill="#1c2a3a" opacity=".9"/>`,
        scav: `<path d="M18 46 Q16 12 40 12 Q64 12 62 46 Q58 26 40 24 Q22 26 18 46 Z" fill="${dhMix(cloth, '#000', .15)}" stroke="${k}" stroke-width="1.5"/>`,
        nav: `<path d="M22 30 Q24 19 40 19 Q56 19 58 30 Q50 25 40 25 Q30 25 22 30 Z" fill="#2a6ac8" stroke="${k}" stroke-width="1.3"/><path d="M58 28 L66 34 L60 36 Z" fill="#2a6ac8"/>`,
        med: `<rect x="23" y="22" width="34" height="6" rx="2" fill="#f0f0ea" stroke="${k}" stroke-width="1.2"/><path d="M38 23 h4 v4 h-4 z M36.5 24.2 h7 v1.6 h-7 z" fill="#d83a3a"/>`,
        qm: `<ellipse cx="42" cy="22" rx="18" ry="6" fill="#3a5a3a" stroke="${k}" stroke-width="1.5"/><circle cx="34" cy="21" r="2" fill="#d8b040"/>`,
        res: '',
        elec: `<path d="M22 30 Q22 13 40 13 Q58 13 58 30 Z" fill="#ffc531" stroke="${k}" stroke-width="1.5"/><rect x="18" y="29" width="44" height="4" rx="2" fill="#e8a820" stroke="${k}" stroke-width="1.2"/><path d="M41 16 L36 24 L40 24 L38 29 L44 21 L40 21 Z" fill="#1c1d21"/>`,
        expl: `<ellipse cx="40" cy="27" rx="27" ry="5" fill="#8a6a3a" stroke="${k}" stroke-width="1.5"/><path d="M27 27 Q28 12 40 12 Q52 12 53 27 Z" fill="#a8824a" stroke="${k}" stroke-width="1.5"/><rect x="27" y="23" width="26" height="3" fill="#5a3e22"/>` }[c.p];
      g += hat;
      if (ri >= 4) g += `<path d="M10 80 Q12 60 28 57 L24 80 Z M70 80 Q68 60 52 57 L56 80 Z" fill="#c8962a" opacity=".85"/><path d="M62 8 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 l5 -1 Z" fill="#ffe08a"/>`;
      s = DH_CRPIC[key] = `<svg viewBox="0 0 80 80" width="SZ" height="SZ" aria-hidden="true"${dark ? ' style="filter:brightness(0) opacity(.55)"' : ''}>${g}</svg>`;
    }
    return s.replace(/SZ/g, sz || 56);
  }

  /* ---------- the 3D garage icons ---------- */
  DHICO_M.crew = b => {
    const sk = '#e6b48e'; dC(b, 0, .55, 0, .62, 1.1, '#5a6a7a', 0, 0, 12, .45); dS(b, 0, 1.5, 0, .5, sk, 1, 1.05, 1, 14);
    dC(b, 0, 1.82, 0, .55, .28, '#ffc531', 0, 0, 14, .4); dC(b, 0, 1.7, 0, .72, .06, '#e8a820', 0, 0, 16);
    dS(b, -.17, 1.52, .45, .06, '#1c1d21'); dS(b, .17, 1.52, .45, .06, '#1c1d21');
    dC(b, .8, .45, .1, .32, .9, '#7a5a3a', 0, 0, 10, .26); dS(b, .8, 1.12, .1, .3, '#a86d48');
  };
  DHICO_ROT.crew = [.15, -.45];
  DHICO_M.book = b => {
    dB(b, 0, .12, 0, 1.6, .24, 2, '#6a3a22'); dB(b, 0, .3, .02, 1.48, .16, 1.9, '#efe6cc'); dR(b, 0, .45, 0, 1.62, .1, 2.04, '#8a4a2a', 0, 0, 0);
    dB(b, 0, .52, 0, .6, .04, .6, '#d8b040'); dB(b, .55, .6, -.7, .08, .5, .12, '#c83a2a');
    dS(b, -.35, .9, .4, .32, '#e6b48e'); dC(b, -.35, 1.15, .4, .35, .12, '#8a6a3a', 0, 0, 12, .25);
  };
  DHICO_ROT.book = [.5, -.5];

  /* ---------- the crew screen ---------- */
  function dhuCrewCard(id) {
    const C = dhCr(), c = DH_CRBY[id], o = C.own[id], P = DH_PROF[c.p], R = DH_RAR[c.rar], need = dhCrNeed(o.lv), full = o.lv < DH_CRMAX && o.xp >= need, pl = dhPlats();
    const where = o.a && pl[o.a - 1] ? o.a + '. ' + DH_PBY[pl[o.a - 1].t].sn : 'Fortress', match = o.a && pl[o.a - 1] && (dhCrV(id) / (DH_CRM[c.rar] * (1 + .2 * (o.lv - 1)))) > 1.05;
    return `<div class="dh-crc${o.on ? '' : ' off'}" style="--rc:${R.c}" data-id="${id}"><div class="pt">${dhCrPic(id, 58)}<span class="lv">${o.lv}</span></div>
      <div class="tx"><h4>${esc(c.n)}</h4><div class="tg"><span style="color:${P.c}">${P.n}</span> · <span style="color:${R.c}">${R.n}</span></div>
      <p>${esc(dhCrTxt(c.p, dhCrV(id)))}${c.x ? `<br><i>Also: ${esc(dhCrTxt(c.x, dhCrV(id) * .5))}</i>` : ''}</p>
      <div class="xp"><b style="width:${o.lv >= DH_CRMAX ? 100 : Math.min(100, o.xp / need * 100)}%"></b><span>${o.lv >= DH_CRMAX ? 'TOP LEVEL' : full ? 'READY FOR PROMOTION' : 'XP ' + Math.floor(o.xp) + ' / ' + need}</span></div>
      <div class="bt"><button class="u-btn ${o.on ? '' : 'pri'}" data-a="duty">${o.on ? 'Off duty' : 'On duty'}</button><button class="u-btn" data-a="where">${IC('pin')} ${esc(where)}${match ? ' ★' : ''}</button>${full ? `<button class="u-btn pri" data-a="promo">Promote</button>` : ''}</div></div></div>`;
  }
  function dhuCrew() {
    const d = dhS(), C = d.crew, body = dhuE('dhBody'), on = dhOnDuty().length, seats = dhSeats(), nx = DH_SEATS[C.q + 1], ids = Object.keys(C.own);
    ids.sort((a, b) => (C.own[b].on - C.own[a].on) || dhRi(DH_CRBY[b].rar) - dhRi(DH_CRBY[a].rar) || C.own[b].lv - C.own[a].lv);
    const T = dhCrewV(), tops = DH_PROFS.filter(p => T[p] > 0);
    let h = `<div class="dh-cv-hd"><div><h3>On duty: ${on} / ${seats} seats</h3><p>${ids.length} recruited. Crew on duty give their bonus and learn from every level you finish. Nobody ever leaves the convoy.</p></div>
      ${tops.length ? `<div class="dh-crt">${tops.map(p => `<span style="--pc:${DH_PROF[p].c}">${DH_PROF[p].pl}</span>`).join('')}</div>` : ''}
      <div class="dh-row" style="margin:0">${nx ? `<button class="u-btn ${d.best >= nx.lv ? 'pri' : 'off'}" data-a="seat" ${d.best >= nx.lv ? '' : 'disabled'}>${d.best >= nx.lv ? 'Crew quarters: ' + nx.n + ' seats ' + dhuG(nx.c) : IC('lock') + ' ' + nx.n + ' seats at level ' + nx.lv}</button>` : '<span class="dh-tag own">Crew quarters at their biggest</span>'}</div>
      <p style="font-size:11px">Every Crew Quarters platform adds 2 seats. A survivor on their own kind of platform works 25% better (★).</p></div>`;
    if (C.wait.length) h += `<div class="dh-sub">Waiting to join</div>` + C.wait.map(id => { const c = DH_CRBY[id], P = DH_PROF[c.p], R = DH_RAR[c.rar];
      return `<div class="dh-crc wait" style="--rc:${R.c}" data-id="${id}"><div class="pt">${dhCrPic(id, 58)}</div><div class="tx"><h4>${esc(c.n)}</h4><div class="tg"><span style="color:${P.c}">${P.n}</span> · <span style="color:${R.c}">${R.n}</span></div><p>${esc(c.d)}</p><p class="fx">${esc(dhCrTxt(c.p, DH_CRM[c.rar]))}</p><div class="bt"><button class="u-btn pri" data-a="join">Recruit (free)</button></div></div></div>`; }).join('');
    h += `<div class="dh-sub">Your crew</div>` + (ids.length ? ids.map(dhuCrewCard).join('') : '<p class="dh-sub">No one yet. Survivors turn up at supply stations, in new regions and after boss levels.</p>');
    body.innerHTML = h;
    body.onclick = e => {
      const b = e.target.closest('button'), card = e.target.closest('.dh-crc'); if (!b && card) return dhuCrewInfo(card.dataset.id); if (!b || b.disabled) return; e.stopPropagation(); dhSfx('ui'); const a = b.dataset.a, id = card && card.dataset.id;
      if (a === 'seat') { if (d.gears < nx.c) return dhuNoGears(nx.c); return dhuAsk('Bigger crew quarters?', `Room for ${nx.n} on duty (from ${DH_SEATS[C.q].n}). Costs ${dhuG(nx.c)}.`, 'Build it', () => { if (dhSeatBuy()) dhuToast('Crew quarters: ' + nx.n + ' seats', 'garage'); dhuRefreshG(); dhuCrew(); }); }
      if (a === 'join') { const c = DH_CRBY[id]; dhCrewRecruit(id); dhSfx8('recruit'); dhBuzz(35); dhuBanner(c.n.toUpperCase(), 'Joined the convoy · ' + DH_PROF[c.p].n, c.rar === 'legendary' || c.rar === 'epic' ? 'gold' : ''); return dhuCrew(); }
      if (a === 'duty') { const o = C.own[id]; if (!dhCrewDuty(id, !o.on)) { dhSfx('no'); return dhuToast('Every seat is taken: build bigger crew quarters or take someone off duty', 'lock'); } return dhuCrew(); }
      if (a === 'where') { const pl = dhPlats(), o = C.own[id]; o.a = (o.a + 1) % (pl.length + 1); DH.ver++; dhSave(); return dhuCrew(); }
      if (a === 'promo') { const why = dhCrPromoWhy(id); const o = C.own[id], cost = dhCrPromoCost(DH_CRBY[id], o.lv); if (why) { dhSfx('no'); return dhuToast(why + ' (' + fmt(cost.g) + ' gears, ' + dhMatTxt(cost.m, true) + ')', 'lock'); }
        return dhuAsk('Promote ' + DH_CRBY[id].n + '?', `Level ${o.lv} → ${o.lv + 1}: their bonus grows by a fifth. Costs ${dhuG(cost.g)} and ${esc(dhMatTxt(cost.m))}.`, 'Promote', () => { if (dhCrewPromo(id)) { dhSfx('up'); dhuToast(DH_CRBY[id].n + ' is now level ' + C.own[id].lv, 'star'); } dhuRefreshG(); dhuCrew(); }); }
    };
  }
  // a survivor's page: the portrait large, the story, the bonuses by level, where they were found
  function dhuCrewInfo(id) {
    const C = dhCr(), c = DH_CRBY[id], o = C.own[id], P = DH_PROF[c.p], R = DH_RAR[c.rar], seen = C.seen[id], lv = o ? o.lv : 1, m = DH_CRM[c.rar];
    const w = document.createElement('div'); w.className = 'dh-dlg';
    w.innerHTML = `<div class="dh-cri" style="--rc:${R.c}">${seen ? dhCrPic(id, 120) : dhCrPic(id, 120, 1)}<h3>${seen ? esc(c.n) : '???'}</h3><div class="tg"><span style="color:${P.c}">${P.n}</span> · <span style="color:${R.c}">${R.n}</span>${o ? ' · Level ' + o.lv : ''}</div>
      ${seen ? `<p>${esc(c.d)}</p>
      <div class="lvs">${[1, 5, 10].map(L => `<div class="${lv >= L ? 'on' : ''}"><b>Level ${L}</b><span>${esc(dhCrTxt(c.p, m * (1 + .2 * (L - 1))))}${c.x ? '; ' + esc(dhCrTxt(c.x, m * (1 + .2 * (L - 1)) * .5)) : ''}</span></div>`).join('')}</div>
      <p class="fr">${IC('pin')} Found: ${esc(seen)}${o ? '' : ' · waiting to join'}</p>` : `<p>Not found yet. Home region: <b>${esc(DH_RBY[c.reg].n)}</b>.</p>`}<button class="u-btn pri" data-a="x">Close</button></div>`;
    DHU.el.appendChild(w); w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-a="x"]')) { e.stopPropagation(); w.remove(); } });
  }

  /* ---------- the journal ---------- */
  function dhuJournal(tab) {
    tab = tab || DHU.jTab || 'all'; DHU.jTab = tab; const C = dhCr(), s = dhCrewSum(), body = dhuE('dhBody'), pc = Math.round(s.found / DH_CREW.length * 100);
    dhuTabs([['all', 'Survivors'], ['prof', 'Jobs'], ['reg', 'Regions'], ['rw', 'Rewards'], ['boss', 'Bosses']], tab, dhuJournal);
    if (tab === 'boss') return dhuBossBook();
    let h = `<div class="dh-cv-hd"><div><h3>Survivor Journal: ${pc}%</h3><p>${s.found} of ${DH_CREW.length} survivors discovered · ${Object.keys(C.own).length} recruited</p></div><div class="dh-jbar"><b style="width:${pc}%"></b></div></div>`;
    if (tab === 'all') h += `<div class="dh-jg">${DH_CREW.map(c => { const k = !!C.seen[c.id], o = C.own[c.id]; return `<button class="dh-jc${k ? '' : ' un'}" style="--rc:${DH_RAR[c.rar].c}" data-id="${c.id}">${dhCrPic(c.id, 64, !k)}<b>${k ? esc(c.n.replace(/^(Captain|Doc|Professor|Dr\.|Old Man|Iron) /, '')) : '???'}</b><small>${k ? DH_PROF[c.p].n + (o ? ' · Lv ' + o.lv : '') : esc(DH_RBY[c.reg].n)}</small></button>`; }).join('')}</div>`;
    if (tab === 'prof') h += `<div class="dh-list">${DH_PROFS.map(p => { const [a, b] = s.byP[p], done = a >= b; return `<div class="dh-li"><div class="tx"><h3 style="color:${DH_PROF[p].c}">${DH_PROF[p].pl} <span class="dh-tag ${done ? 'own' : ''}">${a}/${b}</span></h3><p>${esc(dhCrTxt(p, 1))} (per common survivor)</p><p>Reward for all of them: ${fmt(Math.round(3000 * DH_GK))} gears, 2 Alloy, 2 Circuits${C.rw['p_' + p] ? ' · <b style="color:#9bff5a">COLLECTED</b>' : ''}</p></div></div>`; }).join('')}</div>`;
    if (tab === 'reg') h += `<div class="dh-list">${DH_REG.map(g => { const [a, b] = s.byR[g.id] || [0, 0]; return `<div class="dh-li"><div class="tx"><h3>${esc(g.n)} <span class="dh-tag ${a >= b ? 'own' : ''}">${a}/${b}</span></h3><p>${DH_CREW.filter(c => c.reg === g.id).map(c => C.seen[c.id] ? esc(c.n) : '???').join(' · ')}</p></div></div>`; }).join('')}</div><p class="dh-sub">A survivor from every region unlocks Homeward Lights.</p>`;
    if (tab === 'rw') h += `<div class="dh-list">${DH_CRCOS.map(c => { const own = dhS().cown[c.id]; return `<div class="dh-li"><div class="tx"><h3>${esc(c.n)} <span class="dh-tag ${own ? 'own' : ''}">${own ? 'UNLOCKED' : 'LOCKED'}</span></h3><p>${esc(c.how.crew.replace('Journal: ', ''))} · ${DH_CCATS.find(x => x[0] === c.cat)[1]}</p></div><span class="dh-swatch" style="background:${c.v}"></span></div>`; }).join('')}</div>`;
    body.innerHTML = h;
    body.onclick = e => { const b = e.target.closest('.dh-jc'); if (!b) return; e.stopPropagation(); dhSfx('ui'); dhuCrewInfo(b.dataset.id); };
  }
  // the garage: survivors found since the last visit come to the gate
  function dhuCrewGate() {
    const C = dhCr(); if (!C) return; const got = dhCrewCatchUp(); const rw = dhCrewRewards();
    if (got) setTimeout(() => dhuToast(got.length > 1 ? `${got.length} survivors have found your convoy: see the Crew` : `${got[0].n} has joined your crew`, 'star'), 1200);
    if (rw.length) setTimeout(() => dhuToast(rw.join(' · '), 'star'), 2400);
  }
  const dhuCrewReady = () => { const C = dhCr(); if (!C) return false; return C.wait.length > 0 || Object.keys(C.own).some(id => !dhCrPromoWhy(id)); };

  const DH_CRCSS2 = `#dhUI .dh-dlg{z-index:30}#dhUI .dh-ban,#dhUI .dh-toasts{z-index:31}
#dhUI .dh-tile[data-c=c]{background:linear-gradient(180deg,#e87a8a 0%,#c04a62 50%,#8e3448 100%)!important}#dhUI .dh-tile[data-c=j]{background:linear-gradient(180deg,#8a9ab0 0%,#5a6a84 50%,#404c62 100%)!important}
.dh-grid.g5{grid-template-columns:repeat(5,1fr)!important;gap:6px!important}.dh-grid.g5 .dh-tile{font-size:11.5px!important;padding:5px 1px 7px!important;letter-spacing:-.3px;min-width:0;overflow:hidden}.dh-grid.g5 .dh-tile .ic3{width:38px;height:38px}
.dh-crc{display:flex;gap:10px;background:#262a33;border:2px solid #0e1014;border-left:5px solid var(--rc);border-radius:14px;padding:9px;margin-bottom:8px;cursor:pointer}.dh-crc.off{opacity:.62}.dh-crc.wait{background:linear-gradient(90deg,#3a3016,#262a33)}
.dh-crc .pt{position:relative;flex:0 0 58px}.dh-crc .pt svg{display:block;border-radius:14px}.dh-crc .pt .lv{position:absolute;right:-4px;bottom:-4px;background:#ffc531;color:#1c1d21;font:400 14px/22px var(--u-fh);min-width:22px;text-align:center;border-radius:11px;border:2px solid #0e1014}
.dh-crc .tx{flex:1;min-width:0}.dh-crc h4{margin:0;font:400 16px/1.1 var(--u-fh);color:#fff}.dh-crc .tg{font:800 11px/1.4 var(--u-fb)}.dh-crc p{margin:3px 0;font:600 12px/1.3 var(--u-fb);color:#c8d0dc}.dh-crc p.fx,.dh-crc p:not(.fx){color:#c8d0dc}.dh-crc p i{color:#a8b0bc;font-style:normal}
.dh-crc .xp{position:relative;height:16px;background:#14161b;border-radius:8px;overflow:hidden;margin:4px 0}.dh-crc .xp b{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#3a8ad8,#5ac8ff)}.dh-crc .xp span{position:relative;display:block;text-align:center;font:800 10px/16px var(--u-fb);color:#fff}
.dh-crc .bt{display:flex;gap:5px;flex-wrap:wrap}.dh-crc .bt .u-btn{flex:1;font-size:11.5px;padding:6px 4px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dh-crc .bt .u-btn svg{width:13px;height:13px;vertical-align:-2px}
.dh-crt{display:flex;flex-wrap:wrap;gap:4px}.dh-crt span{font:800 10px/1 var(--u-fb);padding:4px 7px;border-radius:8px;background:color-mix(in srgb,var(--pc) 25%,#14161b);color:var(--pc);border:1px solid var(--pc)}
.dh-cri{max-height:86vh;overflow:auto}.dh-cri svg{border-radius:22px;box-shadow:0 0 0 3px var(--rc)}.dh-cri .tg{font:800 12px/1.4 var(--u-fb);margin-bottom:6px}.dh-cri p{font:600 13px/1.4 var(--u-fb);color:#d8dee8}.dh-cri .fr{color:#9aa3ad;font-size:12px}.dh-cri .fr svg{width:13px;height:13px;box-shadow:none;vertical-align:-2px}
.dh-cri .lvs{display:flex;flex-direction:column;gap:4px;text-align:left;margin:8px 0}.dh-cri .lvs div{background:#14161b;border-radius:10px;padding:6px 8px;opacity:.5;font:600 12px/1.3 var(--u-fb);color:#c8d0dc}.dh-cri .lvs div.on{opacity:1;border:1px solid var(--rc)}.dh-cri .lvs b{display:block;color:#ffc531;font:400 13px/1.2 var(--u-fh)}
.dh-jbar{height:12px;background:#14161b;border-radius:6px;overflow:hidden}.dh-jbar b{display:block;height:100%;background:linear-gradient(90deg,#ffb020,#ffe08a)}
.dh-jg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.dh-jc{display:flex;flex-direction:column;align-items:center;gap:2px;background:#22262f;border:2px solid #0e1014;border-bottom:4px solid var(--rc);border-radius:12px;padding:5px 2px;cursor:pointer;color:#fff;min-width:0}.dh-jc svg{border-radius:12px;width:100%;max-width:64px;height:auto}
.dh-jc b{font:400 11px/1.1 var(--u-fh);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.dh-jc small{font:700 9px/1.1 var(--u-fb);color:#9aa3ad;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.dh-jc.un{border-bottom-color:#3a3d44}
.dh-swatch{width:34px;height:34px;border-radius:50%;border:3px solid #0e1014;flex:0 0 34px}`;
  function dhCrewCss() { if (document.getElementById('dhCrewCss')) return; const s = document.createElement('style'); s.id = 'dhCrewCss'; s.textContent = DH_CRCSS2; document.head.appendChild(s); }
  try { dhCrewCss(); } catch (e) {}
  try { if (GAME.test && GAME.test.dh) GAME.test.dh.crew = { C: () => dhCr(), find: (w, r, mx, mn) => dhCrewFind(w || 'Test', r, mx, mn), join: id => dhCrewRecruit(id), duty: (id, on) => dhCrewDuty(id, on), promo: id => dhCrewPromo(id), seat: () => dhSeatBuy(), V: () => dhCrewV(), K: k => dhCrewK(k), list: () => DH_CREW, sum: () => dhCrewSum(), seats: () => dhSeats(), pic: id => dhCrPic(id, 80), rw: () => dhCrewRewards() }; } catch (e) {}
