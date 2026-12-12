/* Legend Maker: create an athlete you are proud of, live the career, then put them up against other real players' legends.
   CREATE: pick a sport, then make them yours: name, skin, hair, team colours, number and build. Spin the reel of
   (fictional) pros and draft one of each pro's ratings into an empty attribute slot (eight slots, three rerolls), then choose a
   signature trait. You get a trading card of your legend.
   CAREER: every season is played, not picked from a menu: a training-camp drill you choose the skill for, two big moments
   from real game situations (timing shots, aiming, power throws, juke combos, battles for the ball), the finals clutch
   moment when your team gets there, and events in between (contract talks, rehab, rivalry games, the All-Star skills
   contest). Old enough, and you decide when to retire.
   AFTER: the Hall of Fame verdict, the Legends Ladder against ten all-time greats, and the ARENA: publish your legend
   online and duel other real players' legends, stat against stat, for an arena rating. Daily: the same reel for everyone. */
const GAME = {
  id: 'legend-maker', title: 'Legend Maker', tagline: 'Create a legend. Live the career. Beat real players.',
  font: 'Bebas Neue', accent: '#ffb02e', accent2: '#29e0ff', bg: '#101626', noHud: true, scoreLabel: 'Legacy',
  how: [
    'CREATE: pick a sport, name your legend and choose the look. Spin the reel and draft each pro\'s rating into an empty slot (six sport ratings plus CLUTCH and STAMINA), then pick a signature trait.',
    'THE REEL: tap as it slows to NUDGE it one name on. Land a LUCK tile and it spins again at 2× luck, then maybe 4×, 8×... Pros from the same club give chemistry. Gamble a pull on DOUBLE OR NOTHING, and watch for Mystery, Twin and Wild Card pulls.',
    'CAREER: choose what to drill at camp, then play the big moments: stop the bar, aim the shot, nail the combo, win the battle. The finals come down to one clutch moment.',
    'ARENA: publish your legend and duel other real players\' legends, stat against stat. Climb the Legends Ladder, and fill your Hall of Fame.',
    'PAST 99: chemistry and Double or Nothing can push ratings past 99, up to 105 (MYTHIC, TITAN, BEYOND). In the Hall of Fame, PRESTIGE a legend for another career with +1 on everything (five times), and take legends over 99 up the BEYOND LADDER.',
    'EVERY DAY: open your free pack, keep the streak going, level up the Legend Pass for Golden Spins and card frames, and collect all 40 Legend cards that turn up on the reel.',
  ],
  skins: [{ name: 'No extras', price: 0, k: 'none' }, { name: 'Headband', price: 25, k: 'band' }, { name: 'Shades', price: 60, k: 'shades' }, { name: 'Gold Chain', price: 100, k: 'chain' }, { name: 'Captain Armband', price: 150, k: 'arm' }, { name: 'Champion Crown', price: 240, k: 'crown' }, { name: 'Legend Aura', price: 380, k: 'aura' }],
};
(() => {
  const FD = '"Bebas Neue", Impact, sans-serif', FB = 'Nunito, system-ui, sans-serif', f = (px, w = 800) => `${w} ${px}px ${FB}`, d = px => `${px}px ${FD}`;
  const SPORTS = {
    hoops: { name: 'HOOPS', role: 'hooper', c: '#ff8a2e', at: ['Shooting', 'Finishing', 'Passing', 'Defense', 'Rebounding', 'Athleticism'], w: [1.3, 1.1, 1, 1, .9, 1.2],
      stat: ['PPG', 'RPG', 'APG'], champ: 'title', league: 'pro league', mvp: 'MVP', star: 'All-Star', dpoy: 'Defensive Player of the Year', lean: [0, 2], power: [4, 1],
      moments: [['Pull-up three at the buzzer', 'bar', 0], ['Fast break: beat your man', 'combo', 5], ['No-look pass to the cutter', 'aim', 2], ['Fight for the rebound', 'mash', 4], ['Lockdown stop on their star', 'combo', 3], ['And-one through contact', 'power', 1]] },
    gridiron: { name: 'GRIDIRON', role: 'quarterback', c: '#3ddc84', at: ['Arm', 'Accuracy', 'Vision', 'Mobility', 'Poise', 'Durability'], w: [1.2, 1.3, 1.2, .9, 1.1, .8],
      stat: ['Pass YDS', 'TD', 'INT'], champ: 'championship ring', league: 'league', mvp: 'MVP', star: 'Pro Bowl', dpoy: 'Offensive Player of the Year', lean: [3, 1], power: [0, 5],
      moments: [['Deep bomb down the sideline', 'power', 0], ['Thread it into the end zone', 'aim', 1], ['Read the blitz', 'combo', 2], ['Scramble out of the pocket', 'combo', 3], ['Fourth and one: sneak it', 'mash', 5], ['Two-minute drill', 'bar', 4]] },
    soccer: { name: 'SOCCER', role: 'striker', c: '#29e0ff', at: ['Finishing', 'Pace', 'Dribbling', 'Heading', 'Vision', 'Stamina'], w: [1.4, 1.2, 1.1, .8, 1, .9],
      stat: ['Goals', 'Assists', 'Apps'], champ: 'league title', league: 'top flight', mvp: 'Player of the Year', star: 'Team of the Year', dpoy: 'Golden Boot', lean: [1, 2], power: [3, 0],
      moments: [['Penalty kick: pick your corner', 'aim', 0], ['Breakaway on the counter', 'combo', 1], ['Dance past two defenders', 'combo', 2], ['Power header from the corner', 'power', 3], ['Hold off the centre-back', 'mash', 5], ['Curl it into the top corner', 'bar', 0]] },
    hockey: { name: 'HOCKEY', role: 'center', c: '#7ab8ff', at: ['Shooting', 'Skating', 'Passing', 'Checking', 'Faceoffs', 'Endurance'], w: [1.3, 1.2, 1.1, .9, .8, .9],
      stat: ['Goals', 'Assists', 'Points'], champ: 'cup', league: 'league', mvp: 'MVP', star: 'All-Star', dpoy: 'Top Scorer', lean: [1, 2], power: [3, 0],
      moments: [['One-timer from the point', 'bar', 0], ['Pick the top shelf', 'aim', 0], ['Deke the goalie', 'combo', 1], ['Win the faceoff', 'mash', 4], ['Saucer pass across the crease', 'aim', 2], ['Board battle in the corner', 'mash', 3]] },
    diamond: { name: 'BASEBALL', role: 'slugger', c: '#ff5f6a', at: ['Contact', 'Power', 'Eye', 'Speed', 'Fielding', 'Durability'], w: [1.25, 1.3, 1, .8, .8, .9],
      stat: ['AVG', 'HR', 'RBI'], champ: 'world title', league: 'league', mvp: 'MVP', star: 'All-Star', dpoy: 'Gold Glove', lean: [3, 0], power: [1, 5],
      moments: [['Time the fastball', 'bar', 0], ['Swing for the fences', 'power', 1], ['Lay off the slider', 'aim', 2], ['Stretch a double into a triple', 'combo', 3], ['Diving catch in the gap', 'aim', 4], ['Steal second', 'mash', 3]] },
  };
  const TRAITS = [
    { k: 'clutch', n: 'CLUTCH GENE', d: 'Big moments and the finals: your timing zones are 30% bigger.', ic: '⚡' },
    { k: 'iron', n: 'IRON MAN', d: 'Half the injuries, and two more seasons in the tank.', ic: '🛡️' },
    { k: 'gym', n: 'GYM RAT', d: 'Training camp gains are 60% bigger.', ic: '🏋️' },
    { k: 'show', n: 'SHOWTIME', d: 'Highlights and awards are worth 40% more legacy.', ic: '🎬' },
    { k: 'leader', n: 'LEADER', d: 'Your teams are better: more trips to the finals.', ic: '©️' },
    { k: 'bloom', n: 'LATE BLOOMER', d: 'A slower start, but you stay at your peak for years longer.', ic: '🌱' },
  ];
  const SKIN = ['#f6d2b4', '#e8b48a', '#c88a5a', '#a86a42', '#7a4a2a', '#4a2a18'];
  const HAIRC = ['#1a1210', '#4a2a14', '#8a5a2a', '#d8b060', '#c84a2a', '#e8e8e8'];
  const HAIRS = ['BUZZ', 'FADE', 'AFRO', 'BRAIDS', 'LONG', 'BALD', 'MOHAWK', 'BUN'];
  const TEAM = ['#e8343a', '#ff8a2e', '#ffd23f', '#3ddc84', '#1f9a5a', '#29e0ff', '#2a6aff', '#1a2a7a', '#8a4aff', '#ff5fa2', '#f2f2f2', '#2a2a2a'];
  const BUILDS = ['LEAN', 'ATHLETIC', 'POWER'];
  const FN = ['Marcus', 'Theo', 'Andre', 'Kofi', 'Luca', 'Mateo', 'Jalen', 'Dmitri', 'Ravi', 'Omar', 'Hugo', 'Keanu', 'Diego', 'Elijah', 'Tariq', 'Sven', 'Ivo', 'Malik', 'Nico', 'Rafe', 'Tobias', 'Xavi', 'Yusuf', 'Zane', 'Bruno', 'Caleb', 'Dante', 'Emil', 'Felix', 'Gio'];
  const LN = ['Okafor', 'Varga', 'Delacroix', 'Hollis', 'Mbeki', 'Santos', 'Lindqvist', 'Brennan', 'Kowalski', 'Achebe', 'Moreau', 'Tanaka', 'Reyes', 'Fairbanks', 'Osei', 'Petrov', 'Castillo', 'Whitfield', 'Nakamura', 'Duval', 'Ferraro', 'Grant', 'Haddad', 'Iverson', 'Jovic', 'Kessler', 'Lombardi', 'Monroe', 'Nwosu', 'Quill'];
  const CLUBS = ['Harbor City', 'Silver Lake', 'Ironwood', 'Port Royal', 'Granite Bay', 'Sun Valley', 'North Ridge', 'Bayside', 'Redwood', 'Capital', 'Lakeshore', 'Summit'];
  const TIERS = [[0, 'Journeyman', '#8a95ab'], [140, 'Solid Starter', '#cfd8e0'], [260, 'All-Star', '#29e0ff'], [420, 'Hall of Famer', '#ffb02e'], [620, 'Legend', '#ff5fa2'], [820, 'THE GOAT', '#ffd23f']];
  const R0 = Math.random, TAU = Math.PI * 2;
  const API = /^https?:/.test(location.protocol) ? '' : 'https://box.pulseform.org';
  let mode = 'home', sport = 'hoops', daily = false, rng = R0, build = null, reel = null, career = null, hover = null, msg = null, t = 0, posed = false, botT = 0;
  const rnd = (a, b) => a + rng() * (b - a), pick = a => a[Math.floor(rng() * a.length)], clamp = (v, a, b) => v < a ? a : v > b ? b : v, lp = (a, b, k) => a + (b - a) * k;
  const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
  const dayNo = () => Math.floor(Date.now() / 864e5);
  const SAVE = () => { const L = K.save.lm || (K.save.lm = { hof: [], best: {}, daily: {}, quests: { day: 0, done: [] }, builds: 0 }); if (!L.look) L.look = { skin: 2, hair: 1, hc: 0, c1: 6, c2: 10, build: 1, num: 23 }; return L; };
  const traitOf = k => TRAITS.find(x => x.k === k);
  const hasT = k => !!(career ? career.trait === k : build && build.trait === k);

  /* ---------- the pros on the reel: made-up players with one or two things they are great at ---------- */
  // six sport ratings, then two X-FACTOR slots every sport shares: CLUTCH (big moments and the finals) and STAMINA (a longer, healthier career)
  const XF = ['Clutch', 'Stamina'], NS = 8, MAXR = 105, atOf = sp => [...SPORTS[sp].at, ...XF], wOf = (sp, i) => SPORTS[sp].w[i] ?? .6;
  const xv = (v, i) => (v && v[i]) || 60;
  // luck: a pro off a 2x LUCK reel is the best of two, 4x the best of four, and so on, and the 98 and 99 chances grow with it
  function makePro(sp, luck = 1) {
    let best = null;
    for (let n = 0; n < Math.min(32, luck); n++) { const p = makePro1(sp, luck); if (!best || Math.max(...p.r) > Math.max(...best.r)) best = p; }
    return best;
  }
  function makePro1(sp, luck) {
    const S = SPORTS[sp], peak = [pick([0, 1, 2, 3, 4, 5, 6, 7])]; if (rng() < .55) peak.push(pick([0, 1, 2, 3, 4, 5, 6, 7]));
    // ratings above 90 are squeezed, so a normal pull tops out at 97; a 98 (about 1 in 35) or a 99 (about 1 in 125) is a special pull
    const soft = v => v <= 90 ? v : 90 + (v - 90) * .32, base = rnd(52, 74), r = Array.from({ length: NS }, (_, i) => Math.round(clamp(soft(base + rnd(-14, 12) + (peak.includes(i) ? rnd(14, 28) : 0)), 35, 97)));
    const luck2 = rng(), k = Math.sqrt(luck); if (luck2 < .008 * k) r[pick([0, 1, 2, 3, 4, 5])] = 99; else if (luck2 < .036 * k) r[pick([0, 1, 2, 3, 4, 5])] = 98;
    return { name: pick(FN) + ' ' + pick(LN), club: pick(CLUBS), year: 1975 + Math.floor(rng() * 50), r };
  }
  function newBuild(sp, dly) {
    sport = sp; daily = dly; rng = dly ? seeded(dayNo() * 31 + Object.keys(SPORTS).indexOf(sp) + 7) : R0;
    const L = SAVE();
    build = { slots: Array(NS).fill(null), rerolls: 3, spins: 0, pro: null, name: L.lastName || pick(FN) + ' ' + pick(LN), vs: null, look: { ...L.look }, trait: null, step: 'look', luck: 1, hot: 0 };
    mode = 'create'; reel = null;
  }
  const ROW = 58, TIER_R = { 'BRONZE': 0, 'SILVER': 1, 'GOLD': 2, 'WILD CARD': 2, 'TWIN PULL': 2, 'MYSTERY PRO': 2, 'STAR': 3, 'ICON PULL': 4, 'GOAT PULL': 5, 'LEGEND CARD': 5, 'MYTHIC PULL': 6 };
  const tierOf = m => m >= 100 ? ['MYTHIC PULL', '#7dfcff'] : m >= 99 ? ['GOAT PULL', '#ffffff'] : m >= 98 ? ['ICON PULL', '#ffd23f'] : m >= 93 ? ['STAR', '#ff5fa2'] : m >= 86 ? ['GOLD', '#ffb02e'] : m >= 78 ? ['SILVER', '#cfd8e0'] : ['BRONZE', '#c8864a'];
  const rarity = p => { if (p.legend) return ['LEGEND CARD', '#c58cff']; if (p.mystery && !p.seen) return ['MYSTERY PRO', '#7dfcff']; if (p.wild) return ['WILD CARD', '#ff9a3d']; if (p.twin) return ['TWIN PULL', '#3ddc84']; return tierOf(Math.max(...p.r)); };
  const rankOf = p => p.legend ? 5 : TIER_R[tierOf(Math.max(...p.r))[0]];
  const special = () => !daily && !build.vs;
  // one result off the reel: a LUCK tile (2x, then 4x, 8x... the chain keeps doubling), or a pro, now and then a special one
  function rollResult(L, plain, hotB = 1) {
    const M = SAVE();
    if (special() && !plain && L < 256) {
      const meter = (M.luckM || 0) >= 25 && L === 1, p = L > 1 ? .55 : .05 + luckBonus();
      if (meter || R0() < p) { if (meter) M.luckM = 0; return { luck: L * 2 }; }
    }
    L *= hotB;
    let pro = null; for (let n = 0; !pro && n < Math.min(4, Math.ceil(Math.log2(L + 1))); n++) pro = legendRoll();
    if (!pro) { pro = makePro(sport, L); for (let k = 0; build.gold && k < 60 && Math.max(...pro.r) < 86; k++) pro = makePro(sport, L); }   // a Golden Spin always lands GOLD or better
    if (pro.legend) { while (pro.r.length < NS) pro.r.push(Math.round(80 + R0() * 14)); return pro; }
    if (special() && !plain) {
      const q = R0();
      if (q < .035) { const m = makePro(sport, L * 3); m.mystery = true; return m; }
      if (q < .065) { pro.twin = true; return pro; }
      if (q < .08) { const v = 90 + Math.floor(R0() * 5); pro.r = pro.r.map(() => v); pro.wild = true; return pro; }
    }
    return pro;
  }
  const RC = ['#c8864a', '#c8864a', '#c8864a', '#cfd8e0', '#cfd8e0', '#cfd8e0', '#ffb02e', '#ffb02e', '#ff5fa2', '#ffd23f'];
  const rowOf = res => res.luck ? { n: `${res.luck}× LUCK`, c: '#7dfcff', luck: res.luck } : { n: res.name, c: rarity(res)[1] };
  function spin(don) {
    if (build.slots.every(Boolean) || reel || build.pro || (build.autoSpin && !don && t < build.autoSpin)) return;
    const hotB = build.hot >= 2 ? 2 : 1, L = build.luck, plain = !!don;
    const res = rollResult(L, plain, hotB), alt = rollResult(L, plain, hotB);
    if (!res.luck) build.gold = false;
    const W = 22 + Math.floor(R0() * 4);
    // the names flying past: mostly plain, a few shiny ones and fake LUCK tiles to tease you
    const names = Array.from({ length: W + 5 }, () => R0() < (special() ? .05 : 0) ? { n: `${2 ** (1 + Math.floor(R0() * 3))}× LUCK`, c: '#7dfcff', fake: 1 } : { n: pick(FN) + ' ' + pick(LN), c: RC[Math.floor(R0() * RC.length)] });
    names[W] = { ...rowOf(res), win: 1 }; names[W + 1] = rowOf(alt); if (R0() < .3) names[W + 2] = { n: pick(FN) + ' ' + pick(LN), c: '#ffffff' };
    const V = 15, A = .22, Td = 1.45 + R0() * .35, Dd = V * Td / 3, Tc = Math.max(.3, (W - V * A / 2 - Dd) / V), D0 = W - Dd, end = A + Tc + Td;
    reel = { t: 0, W, V, A, Tc, Td, Dd, D0, end0: end, end, T: end + (res.luck ? .5 : 1.05), names, pro: res, alt, row: -1, tick: 0, don, L: L * hotB };
    K.sfx(300, .08, 'square', .05, 200);
    if (!res.luck && special()) { const M = SAVE(); M.luckM = Math.min(25, (M.luckM || 0) + 1); }
  }
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  function reelPos(r) {
    const t = r.t; let p;
    if (t < r.A) p = r.V * t * t / (2 * r.A);
    else if (t < r.A + r.Tc) p = r.V * r.A / 2 + r.V * (t - r.A);
    else if (t < r.end0) { const u = (t - r.A - r.Tc) / r.Td; p = r.D0 + r.Dd * (1 - Math.pow(1 - u, 3)); }
    else { const k = Math.min(1, (t - r.end0) / .3); p = r.W + (r.nudged ? 0 : Math.sin(k * Math.PI) * .1 * (1 - k)); }
    if (r.nudged) p += easeOut(clamp((t - r.nT) / .3, 0, 1));
    return p;
  }
  // tap while the reel slows down: one nudge a spin bumps it on to the next name
  const nudgeOpen = r => r && !r.nudged && r.t >= r.end0 - 1.1 && r.t < r.end0 + .1;
  function nudge() {
    const r = reel; if (!nudgeOpen(r)) return false;
    r.nudged = true; r.nT = r.t; r.pro = r.alt; r.names[r.W].win = 0; r.names[r.W + 1].win = 1;
    r.end = Math.max(r.end0, r.t + .3); r.T = r.end + (r.pro.luck ? .5 : 1.05);
    K.sfx(520, .07, 'square', .06, 300); K.shake(2); return true;
  }
  function reroll() { if (!build.pro || build.rerolls <= 0) return; build.rerolls--; build.pro = null; spin(); }
  function place(i) {
    const p = build.pro; if (!p || build.slots[i] || i < 0 || i >= NS) return;
    build.slots[i] = { v: p.r[i], who: p.name, club: p.club }; build.spins++;
    if (p.mystery && !p.seen) { p.seen = true; build.revealM = { t0: t, i, v: p.r[i] }; K.chime(587, [0, 7, 12]); }
    K.chime(523 + build.slots[i].v * 3, [0, 7]);
    if (p.twin && !p.twinUsed && !build.slots.every(Boolean)) { p.twinUsed = true; msg = { t: 'TWIN PULL: take one more rating from this pro!', k: 0 }; return; }
    build.pro = null;
    if (build.vs) cpuPick();
    if (build.slots.every(Boolean)) { if (build.vs) { mode = 'ready'; } else build.step = 'trait'; K.sfx(880, .2, 'triangle', .06); }
  }
  // double or nothing: spin again. Same tier or better and the new pro gets +2 everywhere; worse and you are stuck with it
  function doubleOrNothing() {
    const p = build.pro; if (!p || p.don || !special() || reel || p.twinUsed || (p.mystery && !p.seen)) return;
    build.donFrom = rankOf(p); build.pro = null; spin(true); K.sfx(200, .3, 'sawtooth', .05, 400);
  }
  function cpuPick() {
    const V = build.vs, p = makePro(sport), open = V.cpu.map((c, i) => c ? -1 : p.r[i] * wOf(sport, i) + rnd(-8, 8)), i = open.indexOf(Math.max(...open));
    if (i >= 0) V.cpu[i] = { v: p.r[i], who: p.name };
  }
  // the overall comes from the six sport ratings; the X-FACTOR slots work in the career instead
  const wavg = (arr, sp = sport) => { const S = SPORTS[sp]; let a = 0, w = 0; for (let i = 0; i < 6; i++) { a += (arr[i] || 0) * S.w[i]; w += S.w[i]; } return Math.round(a / w); };
  const cpuOvr = () => wavg(build.vs.cpu.map(c => c ? c.v : 0));
  // club chemistry: two pros from the same club give both slots +1, three give +2, four or more +3
  function chem(slots) {
    const n = {}; slots.forEach(s => { if (s && s.club) n[s.club] = (n[s.club] || 0) + 1; });
    return slots.map(s => { const k = s && s.club ? n[s.club] : 0; return k >= 4 ? 3 : k === 3 ? 2 : k === 2 ? 1 : 0; });
  }
  // the build's body type nudges the drafted ratings: lean is quicker, power is stronger
  function finalRatings() {
    const S = SPORTS[sport], v = build.slots.map(s => s ? s.v : 0), b = build.look.build, ch = chem(build.slots);
    if (b === 0) { S.lean.forEach(i => v[i] += 3); S.power.forEach(i => v[i] -= 2); }
    if (b === 2) { S.power.forEach(i => v[i] += 3); S.lean.forEach(i => v[i] -= 2); }
    if (b === 1) { v[S.lean[0]] += 1; v[S.power[0]] += 1; }
    return v.map((x, i) => Math.min(MAXR, clamp(x, 30, Math.max(97, build.slots[i] ? build.slots[i].v : 0)) + ch[i]));
  }
  const draftV = () => { const ch = chem(build.slots); return build.slots.map((s, i) => s ? Math.min(MAXR, s.v + ch[i]) : 0); };
  const ovr = () => wavg(build.slots.every(Boolean) && build.step !== 'draft' ? finalRatings() : draftV());

  /* ---------- mini-games: every big moment in the game is one of these. diff runs 0 (easy) to 1 (very hard) ---------- */
  const ARROWS = ['up', 'right', 'down', 'left'], ARR = { up: '▲', right: '▶', down: '▼', left: '◀' };
  function MG(type, diff, ctx) {
    const M = { type, diff: clamp(diff, 0, 1), t: 0, res: null, rt: 0, ctx, big: ctx.big ? 1.3 : 1 };
    const zone = (a, b) => lp(a, b, M.diff) * M.big;
    if (type === 'bar') Object.assign(M, { pos: 0, zc: .22 + R0() * .56, zw: zone(.26, .075), speed: 2.1 + M.diff * 1.7 });
    if (type === 'power') Object.assign(M, { stage: 0, pos: 0, zc: .3 + R0() * .4, zw: zone(.3, .1), speed: 2 + M.diff * 1.5, z2: .62 + R0() * .26, got: [] });
    if (type === 'aim') Object.assign(M, { cx: 640, cy: 400, R: lp(70, 30, M.diff) * M.big, tx: 640 + (R0() - .5) * 320, ty: 390 + (R0() - .5) * 120, w1: 1.3 + M.diff * 1.4, w2: 1.9 + M.diff * 1.6, ph: R0() * 6, lim: 6 });
    if (type === 'combo') { const n = 3 + Math.round(M.diff * 2); Object.assign(M, { seq: Array.from({ length: n }, () => ARROWS[Math.floor(R0() * 4)]), at: 0, lim: (1.15 - M.diff * .45) * n * M.big + .5 }); }
    if (type === 'mash') Object.assign(M, { m: .45, drain: lp(.12, .34, M.diff) / M.big, lim: 4.5, taps: 0 });
    if (type === 'rings') Object.assign(M, { n: 5, i: 0, ring: null, score: 0, hits: [], D: lp(1.15, .7, M.diff) });
    if (type === 'hold') Object.assign(M, { m: 0, holding: false, zc: .62 + R0() * .2, zw: zone(.2, .08), v: 0 });
    if (type === 'rings') nextRing(M);
    mgInitT(M);
    return M;
  }
  function nextRing(M) { if (M.i >= M.n) { M.res = M.score >= 4.2 ? 'perfect' : M.score >= 2.4 ? 'hit' : 'miss'; return; } M.ring = { x: 380 + R0() * 520, y: 300 + R0() * 220, t: 0, done: false }; M.i++; }
  function mgEnd(M, res) {
    if (M.res) return; M.res = res; M.rt = 0;
    if (res === 'miss') K.sfx(180, .45, 'sawtooth', .06, -80);
    else { K.chime(523, res === 'perfect' ? [0, 4, 7, 12] : [0, 4, 7]); K.burst(640, 330, ['#ffd23f', '#fff', SPORTS[sport].c], res === 'perfect' ? 60 : 28, 480); K.shake(res === 'perfect' ? 8 : 4); }
  }
  const barRes = (pos, zc, zw) => { const off = Math.abs(pos - zc); return off <= zw / 6 ? 'perfect' : off <= zw / 2 ? 'hit' : 'miss'; };
  const osc = (M, sp) => (1 - Math.cos(M.t * sp)) / 2;
  function mgUpdate(M, dt) {
    if (!M) return false;
    if (M.res) { M.rt += dt; return M.rt > 1.25; }
    M.t += dt;
    if (M.type === 'bar') M.pos = osc(M, M.speed);
    if (M.type === 'power') { M.pos = (1 - Math.cos((M.t - (M.st || 0)) * M.speed * (M.stage ? 1.25 : 1))) / 2; }
    if (M.type === 'aim') { M.cx = 640 + Math.sin(M.t * M.w1 + M.ph) * 260; M.cy = 395 + Math.sin(M.t * M.w2) * 95; if (M.t > M.lim) mgEnd(M, 'miss'); }
    if (M.type === 'combo' && M.t > M.lim) mgEnd(M, 'miss');
    if (M.type === 'mash') { M.m -= M.drain * dt; if (M.m <= 0) mgEnd(M, 'miss'); else if (M.t > M.lim) mgEnd(M, M.m > .5 ? 'hit' : 'miss'); }
    if (M.type === 'rings' && M.ring) { M.ring.t += dt; if (M.ring.t > M.D * 1.25) { M.hits.push(0); K.sfx(200, .1, 'square', .04); nextRing(M); } }
    if (M.type === 'hold' && M.holding) { M.v += dt * (.55 + M.diff * .5); M.m += M.v * dt * 1.4; if (M.m >= 1) { M.m = 1; mgEnd(M, 'miss'); } }
    mgStepT(M, dt);
    return false;
  }
  function mgTap(M, x, y) {
    if (!M || M.res) return;
    if (M.type === 'pass' || M.type === 'lane' || M.type === 'read') return mgTapT(M, x, y);
    if (M.type === 'bar') return mgEnd(M, barRes(M.pos, M.zc, M.zw));
    if (M.type === 'power') {
      const z = M.stage ? M.z2 : M.zc, r = barRes(M.pos, z, M.zw); M.got.push(r); K.sfx(r === 'miss' ? 200 : 700, .08, 'triangle', .06);
      if (r === 'miss') return mgEnd(M, 'miss');
      if (M.stage) return mgEnd(M, M.got.every(q => q === 'perfect') ? 'perfect' : 'hit');
      M.stage = 1; M.st = M.t; return;
    }
    if (M.type === 'aim') { const dd = Math.hypot(M.cx - M.tx, M.cy - M.ty); return mgEnd(M, dd <= M.R / 3 ? 'perfect' : dd <= M.R ? 'hit' : 'miss'); }
    if (M.type === 'combo' && x != null) { for (let i = 0; i < 4; i++) { const b = comboBtn(i); if (Math.hypot(x - b.x, y - b.y) < 52) return mgKey(M, ARROWS[i]); } return; }
    if (M.type === 'mash') { M.m += .052; M.taps++; K.sfx(400 + M.m * 500, .03, 'square', .04); if (M.m >= 1) mgEnd(M, M.t < 2.2 ? 'perfect' : 'hit'); return; }
    if (M.type === 'rings' && M.ring) {
      const R = M.ring, k = R.t / M.D, outer = 90 * (1 - k) + 30 * k, off = Math.abs(outer - 30);
      if (x != null && Math.hypot(x - R.x, y - R.y) > 80) return;
      const s = R.t > M.D * 1.2 ? 0 : off <= 9 ? 1 : off <= 24 ? .6 : 0; M.score += s; M.hits.push(s);
      K.sfx(s >= 1 ? 1046 : s ? 784 : 220, .08, 'triangle', .06); if (s) K.burst(R.x, R.y, ['#ffd23f', '#fff'], s >= 1 ? 18 : 8, 260, { life: .4 });
      nextRing(M);
    }
    if (M.type === 'hold') { M.holding = true; }
  }
  function mgRelease(M) { if (M && M.type === 'hold' && M.holding && !M.res) { M.holding = false; mgEnd(M, barRes(M.m, M.zc, M.zw)); } }
  function mgKey(M, a) {
    if (!M || M.res || M.type !== 'combo') return;
    if (M.seq[M.at] === a) { M.at++; K.sfx(600 + M.at * 90, .05, 'square', .05); if (M.at >= M.seq.length) mgEnd(M, M.t < M.lim * .55 ? 'perfect' : 'hit'); }
    else mgEnd(M, 'miss');
  }
  const comboBtn = i => ({ x: 640 + [0, 110, 0, -110][i], y: 560 + [-55, 0, 55, 0][i] });
  // the computer plays mini-games for the attract demo
  function mgBot(M, skill = .8) {
    if (!M || M.res) return;
    const good = R0() < skill;
    mgBotT(M, good);
    if (M.type === 'bar' && Math.abs(M.pos - M.zc) < M.zw * (good ? .12 : .7)) mgTap(M);
    if (M.type === 'power' && Math.abs(M.pos - (M.stage ? M.z2 : M.zc)) < M.zw * (good ? .12 : .7)) mgTap(M);
    if (M.type === 'aim' && Math.hypot(M.cx - M.tx, M.cy - M.ty) < M.R * (good ? .25 : .9)) mgTap(M);
    if (M.type === 'combo' && M.t > .35 + M.at * .3) mgKey(M, good || R0() < .9 ? M.seq[M.at] : 'up');
    if (M.type === 'mash' && R0() < .5) mgTap(M);
    if (M.type === 'rings' && M.ring) { const k = M.ring.t / M.D; if (k > (good ? .97 : .88)) mgTap(M, M.ring.x, M.ring.y); }
    if (M.type === 'hold') { if (!M.holding && M.t > .3) mgTap(M); else if (M.holding && M.m >= M.zc - (good ? 0 : M.zw * .4)) mgRelease(M); }
  }
  const MGHOW = { pass: 'Pass to the OPEN teammate before the defense closes. Tap them (or keys 1-5, Space).', lane: 'Tap a lane (or ◀ ▶) to dodge the defenders. Grab stars for a perfect run.', read: 'Wait for the real CUT, then tap that way. Don\'t bite on the jab!', bar: 'Stop the bar in the green. Dead centre is perfect.', power: 'Two taps: stop the aim in the green, then the power.', aim: 'Tap when the crosshair is on the target.', combo: 'Hit the arrows in order: arrow keys, WASD or the buttons.', mash: 'Tap as fast as you can. Fill the bar before they push you back.', rings: 'Tap each ring as the outer circle closes onto it.', hold: 'Hold, and let go inside the green. Too far and the deal is off.' };

  /* ---------- the career: every season is played, not picked ---------- */
  const durOf = v => sport === 'hoops' ? v[5] * .6 + v[3] * .4 : v[5];
  const ageCurve = (age, bloom) => bloom ? (age < 25 ? .78 + (age - 21) * .03 : age <= 33 ? 1 : 1 - (age - 33) * .04) : (age < 27 ? .82 + (age - 21) * .03 : age <= 30 ? 1 : 1 - (age - 30) * .045);
  function startCareer(v0, pres) {
    const v = v0 || finalRatings(), O = wavg(v), crng = daily ? seeded(dayNo() * 97 + O) : R0;
    career = { v, O, O0: O, peak: O, crng, cr: (a, b) => a + crng() * (b - a), seasons: [], aw: { mvp: 0, star: 0, champ: 0, dpoy: 0, fmvp: 0, skills: 0 }, injuries: 0, legacy: 0, age: 21, fit: 1,
      team: .3 + crng() * .3, club: pick(CLUBS), yrs: 0, extra: 0, phase: 'camp', t: 0, done: false, mg: null, row: null, trait: build.trait, look: build.look, name: build.name, hl: [], fast: false, pres: pres ? pres.n : 0, presOf: pres ? pres.id : null };
    if (career.trait === 'leader') career.team += .12;
    career.maxS = Math.round(clamp(8 + (durOf(v) - 60) / 5 + career.cr(-2, 3), 6, 18)) + (career.trait === 'iron' ? 2 : 0) + Math.round(clamp((xv(v, 7) - 60) / 12, -2, 3));   // STAMINA: more seasons
    SAVE().lastName = build.name; SAVE().look = { ...build.look }; K.persist();
    mode = 'career'; K.chime(440, [0, 4, 7]);
    pushScene('draft', { pick: clamp(Math.round((99 - O) / 2.5) + 1, 1, 30) });
  }
  const relevantDiff = (v, i, extra = 0) => clamp((96 - v[i]) / 48 + extra, .02, .98);
  function campPick(i) {
    const c = career; if (!c || c.phase !== 'camp' || c.mg) return;
    c.campI = i; c.mg = MG('rings', clamp(.35 + c.seasons.length * .03, 0, .8), { title: 'TRAINING CAMP · ' + SPORTS[sport].at[i].toUpperCase(), sub: 'Tap each ring as the circle closes. Every clean rep makes you better.' });
    K.sfx(600, .06, 'triangle', .06);
  }
  function campDone() {
    const c = career, M = c.mg, i = c.campI, old = c.age >= 31 ? .5 : c.age >= 28 ? .8 : 1;
    const gain = Math.round(M.score / 5 * 4.2 * (c.trait === 'gym' ? 1.6 : 1) * old * (c.boost ? 1.5 : 1)); c.boost = false;
    const cap = Math.max(c.v[i], 99), pre = c.v[i]; c.v[i] = Math.min(cap, c.v[i] + gain);   // (training tops out at 99)
    if (c.v[i] === 99 && pre < 99) { K.chime(784, [0, 4, 7, 12, 16, 19]); K.burst(640, 300, ['#ffd23f', '#fff'], 70, 600); K.shake(6); }
    c.campGain = { i, gain: c.v[i] - pre }; c.mg = null;
    c.O = wavg(c.v); c.peak = Math.max(c.peak, c.O);
    msg = { t: gain ? `+${gain} ${SPORTS[sport].at[i]}  (${c.v[i]})` : 'A rough camp. No gains this year.', k: 0 };
    startMoments();
  }
  function startMoments() { const c = career, S = SPORTS[sport], pool = [...S.moments]; c.moments = []; while (c.moments.length < 2) c.moments.push(pool.splice(Math.floor(R0() * pool.length), 1)[0]); c.mi = 0; c.mres = []; c.phase = 'moment'; nextMoment(); }
  function nextMoment() {
    const c = career, [name, type, i] = c.moments[c.mi], age = c.age;
    c.mg = MG(type, clamp(relevantDiff(c.v, i, age > 32 ? (age - 32) * .03 : 0) - (xv(c.v, 6) - 60) * .003, .02, .98), { title: `${['FIRST', 'SECOND'][c.mi]} BIG MOMENT`, sub: name, big: c.trait === 'clutch', at: i });
  }
  function momentDone() {
    const c = career, M = c.mg, [name] = c.moments[c.mi]; c.mres.push(M.res); if (M.res === 'perfect') c.hl.push(name); c.mg = null; c.mi++;
    if (c.mi < c.moments.length) return nextMoment();
    playSeason();
  }
  function statsFor(r, v, cr) {
    const s = {};
    if (sport === 'hoops') { s.a = (r - 48) * .62 + v[0] * .05; s.b = 3 + v[4] * .07 * (r / 85); s.c = 1.5 + v[2] * .075 * (r / 85); }
    else if (sport === 'gridiron') { s.a = Math.round((r - 45) * 95 + v[0] * 9); s.b = Math.round((r - 50) * .82 + v[2] * .08); s.c = Math.round(clamp(22 - v[4] * .17 - (r - 70) * .12 + cr(-3, 3), 3, 25)); }
    else if (sport === 'hockey') { s.a = Math.round((r - 50) * .9 + v[0] * .12); s.b = Math.round((r - 52) * 1 + v[2] * .14); s.c = Math.max(0, s.a) + Math.max(0, s.b); }
    else if (sport === 'diamond') { s.a = clamp(.2 + (v[0] - 50) * .0022 + (r - 70) * .0018 + cr(-.012, .012), .18, .39); s.b = Math.round((r - 55) * .6 + v[1] * .2); s.c = Math.round(Math.max(0, s.b) * 2.4 + (r - 60) * 1.2); }
    else { s.a = Math.round((r - 52) * .72 + v[0] * .1); s.b = Math.round((r - 55) * .4 + v[4] * .08); s.c = Math.round(26 + Math.min(1, r / 90) * 12); }
    for (const k of ['a', 'b', 'c']) s[k] = Math.max(0, s[k]);
    return s;
  }
  function playSeason() {
    const c = career, S = SPORTS[sport], cr = c.cr, v = c.v, show = c.trait === 'show' ? 1.4 : 1;
    const mod = c.mres.reduce((a, r) => a + (r === 'perfect' ? 4 : r === 'hit' ? 2 : -2.5), 0);
    let L = c.mres.reduce((a, r) => a + (r === 'perfect' ? 12 : r === 'hit' ? 5 : 0), 0) * show;
    const age = c.age, dur = durOf(v), sta = xv(v, 7), inj = (.1 + (99 - dur) * .003) * (c.trait === 'iron' ? .5 : 1) * clamp(1 - (sta - 60) * .006, .45, 1.25);
    let hurt = false; if (c.crng() < inj) { c.injuries++; c.fit = cr(.35, .75); hurt = true; } else c.fit = Math.min(1, c.fit + .3);
    const r = clamp((c.O + cr(-5, 5) + mod) * ageCurve(age - clamp((sta - 60) / 20, -1, 2), c.trait === 'bloom') * (.7 + c.fit * .3), 30, 104), A = [];
    if (r > 86 && c.crng() < (r - 84) * .06) { c.aw.mvp++; A.push(S.mvp); L += 60 * show; }
    if (r > 78 && c.crng() < (r - 74) * .07) { c.aw.star++; A.push(S.star); L += 14 * show; }
    if (c.crng() < (sport === 'hoops' ? v[3] - 80 : sport === 'diamond' ? v[4] - 80 : r - 86) * .025) { c.aw.dpoy++; A.push(S.dpoy); L += 25 * show; }
    if (hurt) A.push('Injury: played hurt');
    L += Math.max(0, r - 60) * 1.4;
    const row = { L, age, r: Math.round(r), s: statsFor(r, v, cr), A, club: c.club, note: c.mres.map(x => x === 'perfect' ? '★' : x === 'hit' ? '✓' : '✗').join(''), hurt }, team = clamp(c.team + cr(-.2, .2) + (r - 80) * .006, 0, 1);
    c.yrs++; c.age++; c.row = row;
    if (c.crng() < team * .55) {   // made the finals: the title comes down to one clutch moment
      const opp = CLUBS.filter(x => x !== c.club).sort(() => R0() - .5).slice(0, 3); pushScene('bracket', { opp });
      c.phase = 'finals'; c.mg = MG('bar', clamp(.62 - (r - 75) * .016 - (xv(v, 6) - 60) * .005, .05, .95), { title: 'FINALS · GAME 7', sub: `Stop the bar in the zone to win the ${S.champ}. Dead centre is Finals MVP.`, big: c.trait === 'clutch', words: { perfect: 'FINALS MVP!', hit: 'CHAMPIONS!', miss: 'SO CLOSE. RUNNER-UP.' } });
      K.sfx(220, .3, 'sawtooth', .05, 200); return;
    }
    if (team > .55 && c.crng() < .5) A.push('Lost in the playoffs');
    pushSeason(row);
  }
  function finalsDone() {
    const c = career, S = SPORTS[sport], res = c.mg.res, show = c.trait === 'show' ? 1.4 : 1; c.mg = null;
    if (res === 'miss') { c.row.A.push('Runner-up'); c.row.L += 8; }
    else { c.aw.champ++; c.row.A.push(S.champ[0].toUpperCase() + S.champ.slice(1)); c.row.L += 45 * show; if (res === 'perfect') { c.aw.fmvp++; c.row.A.push('Finals MVP'); c.row.L += 25 * show; } }
    pushSeason(c.row);
  }
  function pushSeason(row) {
    const c = career; c.seasons.push(row); c.legacy += row.L; c.phase = 'show'; c.t = 0; c.row = null; c.news = seasonNews(row);
    pushScene('ticker', { games: seasonGames(row) }); const S = SPORTS[sport];
    if (row.A.some(a => a.toLowerCase() === S.champ.toLowerCase())) pushScene('trophy'); else if (row.A.includes(S.mvp)) pushScene('award');
    if (row.A.some(a => !/Injury|Lost|Runner/.test(a))) K.chime(659, [0, 7]); else K.sfx(420, .05, 'square', .03);
  }
  // between seasons, now and then, something happens that you play through
  function afterShow() {
    const c = career, last = c.seasons[c.seasons.length - 1];
    c.ev = null;
    if (last.hurt) c.ev = { k: 'rehab', mg: MG('mash', .45 + (c.age - 21) * .02, { title: 'REHAB', sub: 'You got hurt. Grind through rehab to come back at full strength.' }) };
    else if (last.A.includes(SPORTS[sport].star) && R0() < .55) c.ev = { k: 'skills', mg: MG('aim', relevantDiff(c.v, 0, .1), { title: 'ALL-STAR WEEKEND', sub: 'The skills challenge: one shot for the trophy.' }) };
    else if (c.yrs >= 3 && R0() < .35) c.ev = { k: 'contract', mg: MG('hold', .4, { title: 'CONTRACT TALKS', sub: 'Hold out for a bigger deal, and let go before they walk away.', words: { perfect: 'MAX DEAL!', hit: 'DEAL DONE', miss: 'TALKS COLLAPSED' } }) };
    else if (R0() < .3) c.ev = { k: 'rival', mg: MG('combo', relevantDiff(c.v, 1), { title: 'RIVALRY GAME', sub: 'Your rival talked trash all week. Shut them up.' }) };
    if (c.ev) { c.phase = 'event'; c.mg = c.ev.mg; return; }
    nextSeason();
  }
  function eventDone() {
    const c = career, E = c.ev, res = c.mg.res, row = c.seasons[c.seasons.length - 1]; c.mg = null; c.ev = null;
    if (E.k === 'rehab') { c.fit = res === 'miss' ? .6 : res === 'hit' ? .9 : 1; msg = { t: res === 'miss' ? 'A slow recovery. You start the season hurting.' : 'Back to full strength!', k: 0 }; }
    if (E.k === 'skills' && res !== 'miss') { c.aw.skills++; row.A.push('Skills champ'); row.L += 18; c.legacy += 18; msg = { t: 'Skills challenge champion! +18 legacy', k: 0 }; }
    if (E.k === 'contract') { const co = res === 'perfect' ? 8 : res === 'hit' ? 4 : 0; if (co) K.coin(co); if (res === 'miss') { c.team = Math.max(.15, c.team - .15); c.club = pick(CLUBS.filter(x => x !== c.club)); c.yrs = 0; msg = { t: 'No deal. You were traded to ' + c.club + '.', k: 0 }; } else msg = { t: `Signed! +${co} coins`, k: 0 }; }
    if (E.k === 'rival') { const l = res === 'perfect' ? 20 : res === 'hit' ? 10 : -5; row.L += l; c.legacy += l; msg = { t: l > 0 ? `You won the rivalry. +${l} legacy` : 'Your rival had the last laugh.', k: 0 }; }
    nextSeason();
  }
  function nextSeason() {
    const c = career;
    if (c.seasons.length >= c.maxS) { c.phase = 'retire'; c.t = 0; return; }
    c.phase = 'camp'; c.t = 0; c.campGain = null;
  }
  function retireChoice(more) {
    const c = career; if (c.phase !== 'retire') return;
    if (more && c.extra < 3) { c.extra++; c.maxS++; c.phase = 'camp'; c.t = 0; K.sfx(500, .08, 'triangle', .06); }
    else { c.phase = 'retired'; c.done = true; K.chime(440, [0, 4, 7]); }
  }
  // impatient? play the rest out automatically (average results, so less legacy than playing it yourself)
  function fastSim() { const c = career; if (!c || c.done) return; c.fast = true; }
  function fastStep() {
    const c = career; if (!c || !c.fast || c.done) return;
    if (c.mg && !c.mg.res) { c.mg.score = 2.4; mgEnd(c.mg, R0() < .55 ? 'hit' : 'miss'); c.mg.rt = 1.15; }
    if (c.phase === 'camp' && !c.mg) campPick(c.v.indexOf(Math.min(...c.v)));
    if (c.phase === 'retire') retireChoice(false);
  }

  /* ---------- PRESTIGE: a legend comes back for another career with +1 on every rating, up to five times ---------- */
  const PRES_MAX = 5, presCost = n => 60 * (n + 1);
  function startPrestige(rec) {
    const n = (rec.pres || 0) + 1, cost = presCost(n - 1); if (!rec || n > PRES_MAX || daily) return;
    if ((K.save.coins || 0) < cost) { msg = { t: `Prestige ${n} costs ${cost} coins. Keep playing to earn them!`, k: 0 }; K.sfx(160, .15, 'square', .06); return; }
    K.save.coins -= cost; sport = rec.sport; daily = false; rng = R0;
    const r = Array.from({ length: NS }, (_, i) => Math.min(MAXR, xv(rec.r, i) + 1));
    build = { slots: r.map(v => ({ v, who: rec.name })), rerolls: 0, spins: NS, pro: null, name: rec.name, vs: null, look: { ...(rec.look || SAVE().look) }, trait: rec.trait, step: 'card', luck: 1, hot: 0 };
    K.chime(523, [0, 4, 7, 12, 16, 19]); K.burst(640, 300, ['#ffd23f', '#fff', '#c58cff'], 90, 600); K.shake(8);
    startCareer(r, { n, id: rec.id }); msg = { t: `★ PRESTIGE ${n}: ${rec.name} is back, +1 on every rating!`, k: 0 }; K.persist();
  }

  /* ---------- the Legends Ladder: ten all-time greats ---------- */
  const NICK = ['The Wall', 'Ice Cold', 'The Professor', 'Air Mail', 'Big Ticket', 'The Machine', 'Sky Walker', 'Mr. Clutch', 'The Last Dynasty', 'THE G.O.A.T.'];
  const LOVR = [72, 75, 78, 81, 84, 87, 90, 93, 96, 99];
  function ladderOpps(sp) { const r = seeded(Object.keys(SPORTS).indexOf(sp) * 991 + 7); return NICK.map((n, i) => ({ nick: n, name: FN[Math.floor(r() * FN.length)] + ' ' + LN[Math.floor(r() * LN.length)], O: LOVR[i], club: CLUBS[Math.floor(r() * CLUBS.length)], look: { skin: Math.floor(r() * 6), hair: Math.floor(r() * 8), hc: Math.floor(r() * 6), c1: 11, c2: 2, build: Math.floor(r() * 3), num: 1 + Math.floor(r() * 98) } })); }
  const NICKB = ['The Myth', 'Titan', 'The Eclipse', 'The Eternal', 'BEYOND'], BOVR = [100, 101, 102, 103, 105];
  function beyondOpps(sp) { const r = seeded(Object.keys(SPORTS).indexOf(sp) * 577 + 31); return NICKB.map((n, i) => ({ nick: n, name: FN[Math.floor(r() * FN.length)] + ' ' + LN[Math.floor(r() * LN.length)], O: BOVR[i], club: CLUBS[Math.floor(r() * CLUBS.length)], look: { skin: Math.floor(r() * 6), hair: Math.floor(r() * 8), hc: Math.floor(r() * 6), c1: 8, c2: 2, build: Math.floor(r() * 3), num: 1 + Math.floor(r() * 98) } })); }
  let hofPage = 0, ladder = null, hofSel = -1, hofPick = false, lastRec = null, hofDel = -1, hofDelT = 0;
  function startLadder(rec) { if (!rec) return; const bey = rec.O >= 100; sport = rec.sport; ladder = { rec, bey, key: bey ? 'beyond' : 'ladder', opps: bey ? beyondOpps(rec.sport) : ladderOpps(rec.sport), rung: 0, over: false, duel: null, best: (bey ? rec.beyond : rec.ladder) || 0 }; mode = 'ladder'; K.sfx(600, .06, 'triangle', .06); }
  const DUEL_TYPES = ['bar', 'aim', 'combo', 'power', 'mash'];
  function newDuelRound() { const D = ladder.duel, o = ladder.opps[ladder.rung], O = ladder.rec.O, type = DUEL_TYPES[(D.w + D.l + ladder.rung) % DUEL_TYPES.length]; D.mg = MG(type, clamp(.45 + (o.O - O) * .035 + ladder.rung * .02, .03, .97), { title: 'CLUTCH MOMENT', sub: `Win 2 of 3 against "${o.nick}".`, words: { perfect: 'PERFECT!', hit: 'YOURS!', miss: 'THEIRS!' } }); }
  function startDuel() { if (!ladder || ladder.over) return; ladder.duel = { w: 0, l: 0, mg: null, end: 0 }; newDuelRound(); mode = 'duel'; }
  function duelDone() {
    const L = ladder, D = L.duel, won = D.w >= 2, rec = L.rec;
    if (won) {
      L.rung++;
      const N = L.opps.length, top = L.bey ? 60 : 25;
      if (L.rung > (rec[L.key] || 0)) { rec[L.key] = L.rung; K.coin(L.rung >= N ? top : (L.bey ? 8 : 2) + L.rung); gainXP((L.bey ? 30 : 10) + L.rung * 4, 'Ladder'); }
      if (L.rung >= N) { if (L.bey) rec.titan = true; else rec.goat = true; L.over = 'goat'; msg = { t: L.bey ? `${rec.name} went BEYOND! Nobody is left.  +${top} coins` : `${rec.name} beat every all-time great!  +25 coins`, k: 0 }; K.chime(523, [0, 4, 7, 12, 16]); K.burst(640, 260, ['#ffd23f', '#fff', '#ff5fa2'], 80, 560); K.shake(10); }
    } else L.over = 'lost';
    L.best = Math.max(L.best, rec[L.key] || 0); K.persist(); L.duel = null; mode = 'ladder';
  }

  /* ---------- the ARENA: other real players' legends, stat against stat ---------- */
  let arena = null;   // { rec, opp, status, rounds, top, mine, away }
  async function auth() { try { const tk = window.parent && window.parent !== window && window.parent.pbxToken ? await window.parent.pbxToken() : null; return tk ? { authorization: 'Bearer ' + tk } : {}; } catch (e) { return {}; } }
  async function api(path, body) {
    const o = { headers: { 'content-type': 'application/json', ...(await auth()) } }; if (body) { o.method = 'POST'; o.body = JSON.stringify(body); }
    const r = await fetch(API + '/api/arena/' + path, o); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'offline'), { status: r.status, j }); return j;
  }
  const cardOf = rec => ({ id: rec.arenaId, name: rec.name, sport: rec.sport, look: { ...(rec.look || {}), acc: rec.acc || 0 }, r: (rec.r || Array(6).fill(rec.O)).slice(0, 6), O: rec.O, legacy: rec.legacy, tier: rec.tier, aw: rec.aw, trait: rec.trait || '', seasons: rec.seasons });
  async function publish(rec) {
    if (!rec.arenaId) rec.arenaId = (Date.now().toString(36) + Math.floor(R0() * 1e9).toString(36)).slice(0, 20);
    try { const j = await api('publish', { card: cardOf(rec) }); rec.rating = j.rating; rec.w = j.w; rec.l = j.l; rec.pub = true; K.persist(); return true; }
    catch (e) { if (e.status === 403) { rec.arenaId = null; return publish(rec); } throw e; }
  }
  async function openArena(rec) {
    mode = 'arena'; arena = { rec, opp: null, status: 'publishing', top: null, away: null, err: null }; hofPick = false;
    try {
      await publish(rec); arena.status = 'ready';
      api('top?sport=' + rec.sport).then(j => { if (arena) arena.top = j.top; }).catch(() => {});
      api('mine').then(j => { if (!arena) return; for (const m of j.mine || []) { const own = SAVE().hof.find(h => h.arenaId === m.id); if (own) { const dw = m.w - (own.w || 0), dl = m.l - (own.l || 0); if ((dw > 0 || dl > 0) && own === rec) arena.away = { w: dw, l: dl }; own.w = m.w; own.l = m.l; own.rating = m.rating; } } K.persist(); }).catch(() => {});
    } catch (e) { arena.status = 'offline'; arena.err = e.status === 429 ? 'Slow down a little, then try again.' : 'Can\'t reach the Arena right now. Check your connection.'; }
  }
  async function findOpp() {
    if (!arena || arena.status === 'finding') return; arena.status = 'finding'; arena.opp = null;
    try { const j = await api('match?sport=' + arena.rec.sport + '&id=' + arena.rec.arenaId); if (!arena) return; arena.opp = j.opp; arena.status = j.opp ? 'tape' : 'empty'; arena.tt = 0; if (j.opp) K.sfx(520, .1, 'triangle', .06); }
    catch (e) { if (arena) { arena.status = 'offline'; arena.err = 'Can\'t reach the Arena right now.'; } }
  }
  // the battle: best of three rounds, each on one attribute; your rating against theirs sets how hard your moment is,
  // and their rating sets how well they do theirs
  function startBattle() {
    const A = arena, S = SPORTS[A.rec.sport], idx = S.w.map((w, i) => [w + R0() * .8, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
    A.battle = { idx, round: 0, me: 0, them: 0, log: [], mg: null, end: 0, theirRes: null }; mode = 'battle'; battleRound();
  }
  function battleRound() {
    const A = arena, B = A.battle, i = B.idx[B.round], mine = (A.rec.r || [])[i] || A.rec.O, theirs = (A.opp.r || [])[i] || A.opp.O, type = ['bar', 'aim', 'combo'][B.round];
    B.mine = mine; B.theirs = theirs; B.theirRes = null;
    B.mg = MG(type, clamp(.5 + (theirs - mine) * .03, .04, .96), { title: `ROUND ${B.round + 1} · ${SPORTS[A.rec.sport].at[i].toUpperCase()}`, sub: `Your ${mine} against their ${theirs}${A.opp.sport !== A.rec.sport ? ` (${SPORTS[A.opp.sport].at[i]})` : ''}.`, words: { perfect: 'PERFECT!', hit: 'GOOD!', miss: 'MISSED!' } });
  }
  const resPts = r => r === 'perfect' ? 2 : r === 'hit' ? 1 : 0;
  function battleRoundDone() {
    const A = arena, B = A.battle, my = B.mg.res, th = B.theirs, p = clamp((th - 40) / 70, .05, .92), q = R0();
    const their = q < p * .45 ? 'perfect' : q < p ? 'hit' : 'miss'; B.theirRes = their;
    const a = resPts(my), b = resPts(their), won = a > b || (a === b && B.mine >= B.theirs);
    if (won) B.me++; else B.them++; B.log.push({ my, their, won }); B.mg = null; B.show = 0;
    K.sfx(won ? 880 : 200, .2, won ? 'triangle' : 'sawtooth', .06);
  }
  async function battleOver() {
    const A = arena, B = A.battle, won = B.me >= 2; B.done = true; A.status = 'result'; A.won = won; A.delta = null; mode = 'arena'; if (won) questHit('arena');
    if (won) { K.coin(4); K.chime(523, [0, 4, 7, 12]); K.burst(640, 260, ['#ffd23f', '#fff', '#3ddc84'], 60, 500); }
    const L = SAVE(); L.arenaW = (L.arenaW || 0) + (won ? 1 : 0); L.arenaL = (L.arenaL || 0) + (won ? 0 : 1); streak(); gainXP(won ? 40 : 10, 'Arena'); K.persist();
    try { const j = await api('result', { me: A.rec.arenaId, opp: A.opp.id, won }); A.delta = j.delta; A.rec.rating = j.rating; A.rec.w = (A.rec.w || 0) + (won ? 1 : 0); A.rec.l = (A.rec.l || 0) + (won ? 0 : 1); K.persist(); } catch (e) { A.delta = 'x'; }
  }

  const fmtStat = (s, k) => sport === 'hoops' ? s[k].toFixed(1) : sport === 'diamond' && k === 'a' ? s[k].toFixed(3).replace(/^0/, '') : String(s[k]);
  function streak() { const L = SAVE(), st = L.streak || (L.streak = { last: 0, n: 0 }), dn = dayNo(); if (st.last === dn) return; st.n = st.last === dn - 1 ? st.n + 1 : 1; st.last = dn; }
  function finishCareer() {
    streak();
    const L = SAVE(), c = career; c.legacy = Math.round(c.legacy + c.O0 * 2); c.final = true; c.tier = TIERS.filter(x => c.legacy >= x[0]).pop();
    const rec = { id: Date.now().toString(36) + Math.floor(R0() * 1e4), name: c.name, sport, O: c.peak, legacy: c.legacy, tier: c.tier[1], aw: c.aw, daily, day: dayNo(), seasons: c.seasons.length, ladder: 0,
      look: { ...c.look }, r: c.v.slice(), trait: c.trait, acc: K.save.skin || 0 }; lastRec = rec;
    if (c.presOf) { const old = L.hof.find(h => h.id === c.presOf); rec.pres = c.pres; if (old) { for (const k of ['arenaId', 'rating', 'w', 'l', 'pub', 'goat', 'ladder', 'beyond', 'titan']) if (old[k] != null) rec[k] = old[k]; rec.O = Math.max(rec.O, old.O); L.hof = L.hof.filter(h => h !== old); } }
    L.builds = (L.builds || 0) + 1; L.hof.push(rec); L.hof.sort((a, b) => b.legacy - a.legacy); L.hof = L.hof.slice(0, 20);
    L.best[sport] = Math.max(L.best[sport] || 0, c.legacy); if (daily) L.daily[sport + dayNo()] = Math.max(L.daily[sport + dayNo()] || 0, c.legacy);
    rec.fr = META().frame; questCheck(rec); K.add(c.legacy); K.coin(Math.round(c.legacy / 80)); gainXP(50 + c.legacy / 3, 'Career'); K.persist();
    if (c.legacy >= 420 && !K.bot) { K.noise(2.2, .08, 500); K.sfx(392, .5, 'triangle', .06, 0, 2.2); K.sfx(523, .7, 'triangle', .06, 0, 2.45); }
    mode = 'verdict'; career.vt = 0;
    if (c.legacy >= 420) { K.chime(523, [0, 4, 7, 12, 16]); K.burst(640, 260, ['#ffd23f', '#ffb02e', '#fff'], 50, 520); K.shake(10); } else K.chime(440, [0, 4, 7]);
  }
  const QUESTS = [['ovr85', 'Build an 85+ overall'], ['champ', 'Win a title'], ['hof', 'Reach the Hall of Fame'], ['daily', 'Play the daily challenge'], ['three', 'Try three different sports'], ['arena', 'Win an Arena duel'], ['perfect', 'Hit 5 perfect moments in one career']];
  function quests() { const L = SAVE(); if (L.quests.day !== dayNo()) { const r = seeded(dayNo()); L.quests = { day: dayNo(), list: [...QUESTS].sort(() => r() - .5).slice(0, 3).map(q => q[0]), done: [], sports: [] }; } return L.quests; }
  function questHit(k) { const Q = quests(); if (Q.list.includes(k) && !Q.done.includes(k)) { Q.done.push(k); K.coin(10); msg = { t: 'Quest done: ' + QUESTS.find(q => q[0] === k)[1] + '  +10 coins', k: 0 }; gainXP(60, 'Quest'); K.persist(); } }
  function questCheck(rec) {
    const Q = quests(); Q.sports = [...new Set([...(Q.sports || []), rec.sport])];
    if (rec.O >= 85) questHit('ovr85'); if (rec.aw.champ) questHit('champ'); if (rec.legacy >= 420) questHit('hof'); if (rec.daily) questHit('daily'); if (Q.sports.length >= 3) questHit('three'); if (career && career.hl.length >= 5) questHit('perfect');
  }

  /* ---------- the long game: Legend Pass levels and tokens, a free daily pack, the Legends Album, the weekly spotlight ---------- */
  const META = () => { const L = SAVE(); if (!L.pass) L.pass = { lvl: 1, xp: 0, tok: { gold: 1, reroll: 1, camp: 1 }, album: {}, pack: 0, frame: null, frames: [] }; return L.pass; };
  const needXP = lv => 160 + lv * 45;
  const TITLES = ['ROOKIE', 'PROSPECT', 'STARTER', 'PRO', 'ALL-STAR', 'FRANCHISE', 'SUPERSTAR', 'HALL OF FAMER', 'IMMORTAL', 'THE GOAT'];
  const passTitle = () => TITLES[Math.min(TITLES.length - 1, Math.floor(META().lvl / 5))];
  // card frames you unlock with levels (and one for finishing an album), worn by every legend you make after
  const FRAMES = { ember: [10, ['#ffd23f', '#ff6a1a', '#8a1a0a']], glacier: [20, ['#e8fbff', '#29e0ff', '#1a4a8a']], neon: [30, ['#ff5fa2', '#3ddc84', '#29e0ff']], inferno: [40, ['#ffb02e', '#ff2a2a', '#2a0a0a']], cosmic: [50, ['#ffffff', '#8a4aff', '#1a0a3a']], album: [0, ['#f0d0ff', '#c58cff', '#4a1a7a']] };
  const spotlight = () => Object.keys(SPORTS)[Math.floor(dayNo() / 7) % 5];
  let toasts = [], xpPop = null, pack = null, albumSp = null;
  function gainXP(n, why) {
    if (K.bot || posed) return; const M = META(); n = Math.round(n * (sport === spotlight() ? 1.5 : 1)); M.xp += n; xpPop = { n, why, t: 0 };
    while (M.xp >= needXP(M.lvl)) { M.xp -= needXP(M.lvl); M.lvl++; levelReward(M.lvl); }
    K.persist();
  }
  function levelReward(lv) {
    const M = META(), items = [], coins = 6 + lv; K.coin(coins); items.push(`+${coins} coins`);
    const k = lv % 4; if (k === 1) { M.tok.gold++; items.push('Golden Spin'); } else if (k === 2) { M.tok.reroll++; items.push('Extra Reroll'); } else if (k === 3) { M.tok.camp++; items.push('Camp Boost'); } else { M.tok.gold++; M.tok.reroll++; items.push('Golden Spin + Reroll'); }
    if (lv % 5 === 0) items.push(`New title: ${TITLES[Math.min(TITLES.length - 1, lv / 5)]}`);
    for (const [key, [at]] of Object.entries(FRAMES)) if (at === lv && !M.frames.includes(key)) { M.frames.push(key); M.frame = key; items.push(`${key.toUpperCase()} card frame`); }
    toasts.push({ t: 0, title: `LEGEND LEVEL ${lv}`, items }); K.chime(523, [0, 4, 7, 12, 16]);
  }
  // the Legends Album: eight made-up all-time greats per sport, the same for every player. They turn up on the reel now and then.
  const LGN = { hoops: ['The Comet', 'Big Smooth', 'Silk', 'The Glove', 'Sky Hook', 'Downtown', 'The Mailman', 'Air Raid'], gridiron: ['Cannon', 'The Surgeon', 'Ice Veins', 'The Bus', 'Sweetness', 'Prime Time', 'The Fridge', 'Joe Cool'],
    soccer: ['El Mago', 'The Kaiser', 'Pistol', 'The Phantom', 'Little Bird', 'The Wall', 'Golden Boot', 'O Rei'], hockey: ['The Rocket', 'Mr. Hockey', 'Super Mario', 'The Hammer', 'Iceman', 'The Flash', 'Big Bird', 'The Great One'],
    diamond: ['The Splendid', 'Mr. October', 'The Kid', 'Hammerin\' Hank', 'Big Hurt', 'The Iron Horse', 'Say Hey', 'The Bambino'] };
  const LEG = {};
  function legendsOf(sp) {
    if (LEG[sp]) return LEG[sp];
    const r = seeded(4243 + Object.keys(SPORTS).indexOf(sp) * 7919), S = SPORTS[sp], P = a => a[Math.floor(r() * a.length)];
    return LEG[sp] = LGN[sp].map((nick, i) => {
      const a = Math.floor(r() * 6), b = (a + 1 + Math.floor(r() * 5)) % 6, rt = S.at.map(() => Math.round(78 + r() * 11)); rt[a] = 99; rt[b] = 96 + Math.floor(r() * 3);
      return { id: sp + i, nick, name: P(FN) + ' ' + P(LN), club: P(CLUBS), year: 1950 + Math.floor(r() * 55), r: rt, look: { skin: Math.floor(r() * 6), hair: Math.floor(r() * 8), hc: Math.floor(r() * 6), c1: Math.floor(r() * 12), c2: Math.floor(r() * 12), build: Math.floor(r() * 3), num: Math.floor(r() * 99) } };
    });
  }
  const albumN = sp => legendsOf(sp).filter(l => META().album[l.id]).length;
  const albumAll = () => Object.keys(SPORTS).reduce((a, k) => a + albumN(k), 0);
  function legendRoll() {
    if (daily || build.vs) return null;   // the daily reel stays the same for everyone, and the CPU draft stays fair
    const M = META(), p = .022 * (build.gold ? 5 : 1) * (sport === spotlight() ? 2 : 1); if (R0() >= p) return null;
    const all = legendsOf(sport), fresh = all.filter(l => !M.album[l.id]), L = fresh.length && R0() < .65 ? fresh[Math.floor(R0() * fresh.length)] : all[Math.floor(R0() * all.length)];
    return { name: L.name, club: L.club, year: L.year, r: L.r.slice(), legend: L.id, nick: L.nick };
  }
  function gotLegend(p) {
    const M = META(), first = !M.album[p.legend]; M.album[p.legend] = (M.album[p.legend] || 0) + 1;
    gainXP(first ? 60 : 20, 'Legend card');
    if (first && albumN(sport) === 8) { K.coin(150); if (!M.frames.includes('album')) M.frames.push('album'); toasts.push({ t: 0, title: `${SPORTS[sport].name} ALBUM COMPLETE`, items: ['+150 coins', 'ALBUM card frame'] }); }
    K.persist(); return first;
  }
  // the reel has stopped: a LUCK tile spins again at double luck; a pro shows its rarity, and the rare ones get the big show
  function landReel() {
    const r = reel, res = r.pro; reel = null;
    if (res.luck) {
      build.luck = res.luck; build.luckFx = { t0: t, L: res.luck };
      K.chime(440 + Math.log2(res.luck) * 60, [0, 4, 7, 12]); K.shake(Math.min(14, 3 + Math.log2(res.luck) * 2)); K.burst(640, 330, ['#7dfcff', '#fff', '#c58cff', '#ffd23f'], Math.min(160, 30 + res.luck * 3), 650);
      build.autoSpin = t + 1.25; return;
    }
    const L0 = build.luck; build.luck = 1; build.pro = res; res.luckWas = L0 > 1 ? L0 : 0;
    if (r.don) {   // double or nothing settles
      const win = rankOf(res) >= build.donFrom; res.don = true;
      if (win) { res.r = res.r.map(v => Math.min(101, v + 2)); res.donWin = true; build.donFx = { t0: t, win: 1 }; K.chime(659, [0, 4, 7, 12, 16]); K.burst(835, 260, ['#3ddc84', '#ffd23f', '#fff'], 70, 600); K.shake(6); }
      else { build.donFx = { t0: t, win: 0 }; K.sfx(160, .5, 'sawtooth', .07, -60); K.shake(8); }
    }
    const rk = rankOf(res); build.hot = rk >= 3 ? build.hot + 1 : 0;
    if (build.hot === 2) { msg = { t: 'HOT STREAK! Two STAR pulls in a row: 2× luck while it lasts.', k: 0 }; K.chime(784, [0, 4, 7, 12]); }
    const [rn] = rarity(res); build.stampT = t; K.sfx(330 + rk * 110, .14, 'triangle', .08);
    const extreme = res.legend || rk >= 4 || L0 >= 8;
    if (res.legend) { const first = gotLegend(res); build.pullFx = { t0: t, legend: res, first }; K.chime(659, [0, 4, 7, 12, 16, 19, 24]); K.shake(10); K.burst(640, 300, ['#c58cff', '#fff', '#ffd23f'], 120, 700); }
    else if (extreme) { const goat = rn === 'GOAT PULL'; build.pullFx = { t0: t, goat, rn, pro: res, luck: L0 }; K.chime(goat ? 659 : 587, [0, 4, 7, 12, 16, 19, 24]); K.sfx(220, .9, 'sawtooth', .05, 900); K.burst(640, 360, goat ? ['#ff5fa2', '#29e0ff', '#3ddc84', '#ffd23f', '#fff'] : ['#ffd23f', '#fff', '#ffb02e', '#7dfcff'], goat ? 160 : 110, 900); K.shake(goat ? 14 : 10); setTimeout(() => K.burst(640, 360, ['#ffd23f', '#fff'], 80, 700), 350); }
    else if (rn === 'STAR' || res.mystery || res.twin || res.wild) { K.chime(784, [0, 4, 7, 12]); K.burst(835, 260, [rarity(res)[1], '#fff', '#ffd23f'], 34, 440); K.shake(6); }
    else if (rn === 'GOLD') K.burst(835, 260, ['#ffb02e', '#fff'], 16, 320);
    if (build.vs) build.vs.clock = 10;
  }
  // the free daily pack: open it once a day. It keeps your streak going, and every seventh day of a streak it holds a Legend card.
  const packReady = () => !K.bot && META().pack !== dayNo();
  function openPack() {
    if (!packReady()) return; const M = META(); M.pack = dayNo(); streak(); const st = (SAVE().streak || { n: 1 }).n, mult = 1 + Math.min(6, st - 1) * .15;
    const tk = pick([['gold', 'GOLDEN SPIN', '#ffd23f', 'Your next spin lands GOLD or better, with five times the Legend odds'], ['reroll', 'EXTRA REROLL', '#29e0ff', 'One more reroll in your next draft'], ['camp', 'CAMP BOOST', '#3ddc84', 'One training camp with 1.5x gains']]);
    const cards = [{ k: 'tok', tok: tk[0], name: tk[1], c: tk[2], sub: tk[3] }, { k: 'coins', n: Math.round(rnd(8, 18) * mult), name: 'COINS', c: '#ffb02e' }];
    if (st % 7 === 0) { const sp = pick(Object.keys(SPORTS)), all = legendsOf(sp), fresh = all.filter(l => !M.album[l.id]), L = (fresh.length ? fresh : all)[Math.floor(R0() * (fresh.length || all.length))]; cards.push({ k: 'legend', L, sp, name: 'LEGEND CARD', c: '#c58cff' }); }
    else cards.push({ k: 'xp', n: Math.round(rnd(40, 80) * mult), name: 'LEGEND XP', c: '#ff5fa2' });
    pack = { t: 0, cards, open: [false, false, false], st }; mode = 'pack'; K.sfx(200, .4, 'sawtooth', .04, 500); K.persist();
  }
  function flipPack(i) {
    if (!pack || pack.open[i]) return; pack.open[i] = true; const c = pack.cards[i], M = META();
    K.shake(c.k === 'legend' ? 10 : 4); K.burst(330 + i * 310, 330, [c.c, '#fff'], c.k === 'legend' ? 90 : 36, c.k === 'legend' ? 600 : 360); K.chime(c.k === 'legend' ? 659 : 523 + i * 60, c.k === 'legend' ? [0, 4, 7, 12, 16, 19] : [0, 7]);
    if (c.k === 'tok') M.tok[c.tok]++; else if (c.k === 'coins') K.coin(c.n); else if (c.k === 'xp') gainXP(c.n, 'Daily pack'); else if (c.k === 'legend') { const sp0 = sport; sport = c.sp; c.first = gotLegend({ legend: c.L.id }); sport = sp0; }
    K.persist();
  }
  // a few words from the press and the fans after every season
  const HANDLES = ['@courtsidecarl', '@benchmob', '@statsnerd', '@ultras_77', '@dadjokesfan', '@the_real_scout', '@hotdogvendor', '@lifer_since_day1', '@blogboy', '@grandma_watches'];
  function seasonNews(row) {
    const c = career, S = SPORTS[sport], last = c.name.split(' ').slice(-1)[0].toUpperCase(), A = row.A, has = k => A.some(a => a.toLowerCase().includes(k.toLowerCase()));
    let head, mood;
    if (has('Finals MVP')) { head = `${last} OWNS THE FINALS`; mood = 2; }
    else if (A.some(a => a.toLowerCase() === S.champ.toLowerCase())) { head = `${c.club.toUpperCase()} ARE CHAMPIONS!`; mood = 2; }
    else if (has(S.mvp)) { head = `${last} NAMED ${S.mvp.toUpperCase()}`; mood = 2; }
    else if (row.hurt) { head = `${last} GOES DOWN HURT`; mood = -1; }
    else if (has('Runner-up')) { head = `HEARTBREAK FOR ${last} IN THE FINAL`; mood = 0; }
    else if (row.r >= 88) { head = `NOBODY CAN STOP ${last}`; mood = 1; }
    else if (c.seasons.length === 1) { head = row.r >= 76 ? `ROOKIE ${last} TURNS HEADS` : `ROOKIE ${last} SETTLES IN`; mood = row.r >= 76 ? 1 : 0; }
    else if (row.r < 70) { head = `IS ${last} WASHED?`; mood = -1; }
    else if (c.age >= 33) { head = `${last} STILL GOT IT AT ${c.age}`; mood = 1; }
    else { head = `${last} PUTS IN ANOTHER SOLID YEAR`; mood = 0; }
    const POS = ['Best I\'ve ever seen. Not close.', 'Frame this season and hang it in the Louvre.', `${c.club} should build a statue. Today.`, 'My son wants the jersey. So do I.', 'Cooking every single night 🔥', 'Generational. Tell your grandkids.'];
    const MID = ['Solid. We need more in the big games though.', 'Good year, now go get a ring.', 'Respect the grind 💪', 'Fine. Next.'];
    const NEG = ['Get well soon, we need you 🙏', 'Trade \'em. (Kidding. Mostly.)', 'This is a slump. Slumps end.', 'Still my favourite player. Always.'];
    const pool = mood >= 1 ? POS : mood === 0 ? MID : NEG, posts = [];
    for (let i = 0; i < 3; i++) posts.push({ h: HANDLES[Math.floor(R0() * HANDLES.length)], t: pool[Math.floor(R0() * pool.length)], likes: Math.round((c.fans || 1) * rnd(.4, 3)) });
    const gain = Math.max(20, Math.round((row.L + (mood > 1 ? 120 : 0)) * rnd(30, 60))); c.fans = (c.fans || 3) + gain / 10;
    return { head, mood, posts, gain, t: 0 };
  }
  const fansTxt = n => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'M' : Math.round(n) + 'K';

  /* ---------- drawing ---------- */
  const hitR = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  function rr(g, x, y, w, h, r, fill, stroke, lw = 3) { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
  function tx(g, s, x, y, font, c, al = 'center') { g.font = font; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  /* ---------- the look: a floodlit stadium behind everything, glossy buttons, glass panels ---------- */
  const shadeL = (hex, k) => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex; const n = parseInt(hex.slice(1), 16), fn = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${fn(n >> 16)},${fn((n >> 8) & 255)},${fn(n & 255)})`; };
  function bg(g) {
    const v = K.view, W = v.x1 - v.x0, H = v.y1 - v.y0, gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, '#1b1442'); gr.addColorStop(.5, '#0f1834'); gr.addColorStop(1, '#060914'); g.fillStyle = gr; g.fillRect(v.x0, v.y0, W, H);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (const [x0, ph, col] of [[v.x0 + W * .16, 0, '110,150,255'], [v.x1 - W * .16, 2.1, '255,140,90'], [v.x0 + W * .5, 4, '200,120,255']]) {
      const a = Math.sin(t * .33 + ph) * .38; g.save(); g.translate(x0, -40); g.rotate(a); const lg = g.createLinearGradient(0, 0, 0, 800); lg.addColorStop(0, `rgba(${col},.13)`); lg.addColorStop(1, `rgba(${col},0)`); g.fillStyle = lg; g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.lineTo(240, 800); g.lineTo(-240, 800); g.fill(); g.restore();
    }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.035)'; for (let i = 0; i < 40; i++) { const x = v.x0 + ((i * 97.3 + t * 8) % W), y = (i * 53.1) % 640; g.fillRect(x, y, 2, 2); }
    // the crowd along the bottom, phones up
    g.fillStyle = '#05070f'; for (let i = 0; i < 80; i++) { const x = v.x0 + (i * 17.9) % (W + 20) - 10, y = 698 + (i * 7 % 3) * 8; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.fillRect(x - 10, y + 6, 20, 30); }
    for (let i = 0; i < 80; i++) if ((i * 7 + Math.floor(t * 2.5)) % 11 === 0) { g.fillStyle = 'rgba(255,248,220,.75)'; g.fillRect(v.x0 + (i * 17.9) % (W + 20) - 12, 676 + (i * 7 % 3) * 8, 4, 6); }
    const vg = g.createRadialGradient(640, 330, 240, 640, 330, 840); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(v.x0, v.y0, W, H);
  }
  function panel(g, x, y, w, h, accent = 'rgba(255,255,255,.14)', r = 18) {
    g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 22; g.shadowOffsetY = 10;
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(32,42,80,.93)'); gr.addColorStop(1, 'rgba(10,14,32,.95)'); rr(g, x, y, w, h, r, gr); g.restore();
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); g.clip(); const sh = g.createLinearGradient(0, y, 0, y + 60); sh.addColorStop(0, 'rgba(255,255,255,.07)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(x, y, w, 60);
    g.fillStyle = typeof accent === 'string' && accent.startsWith('rgba(255,255,255') ? 'rgba(255,176,46,.55)' : accent; g.fillRect(x, y, w, 3); g.restore();
    rr(g, x, y, w, h, r, null, accent, 2);
  }
  function chip(g, x, y, w, h, c) { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(40,52,96,.95)'); gr.addColorStop(1, 'rgba(16,22,46,.95)'); rr(g, x, y, w, h, h / 2, gr, c, 2); }
  function bigTitle(g, a, b, y, size) {
    g.save(); g.font = d(size); const wa = g.measureText(a + ' ').width, wb = g.measureText(b).width, x0 = 640 - (wa + wb) / 2;
    g.shadowColor = 'rgba(255,176,46,.55)'; g.shadowBlur = 30; g.textBaseline = 'middle'; g.textAlign = 'left';
    const ga = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); ga.addColorStop(0, '#ffffff'); ga.addColorStop(1, '#b8c6e8'); g.fillStyle = ga; g.fillText(a, x0, y);
    const gb = g.createLinearGradient(0, y - size / 2, 0, y + size / 2); gb.addColorStop(0, '#ffe28a'); gb.addColorStop(1, '#ff8a2e'); g.fillStyle = gb; g.fillText(b, x0 + wa, y);
    g.restore();
    const sw = ((t * .25) % 1.6) - .3; g.save(); g.globalCompositeOperation = 'source-atop'; g.restore();
  }

  /* ---------- game day: every big moment is played in a full arena ---------- */
  const SURF = { hoops: ['#a8703c', '#c88a4a'], gridiron: ['#2f7a3e', '#3a8a48'], soccer: ['#2f8a46', '#3a9a52'], hockey: ['#dfe9f2', '#eef4fa'], diamond: ['#8a6a3a', '#3a8a46'] };
  const CLOCK = { hoops: ['Q4', '0:0'], gridiron: ['4TH', '0:1'], soccer: ["90+", ''], hockey: ['3RD', '0:4'], diamond: ['BOT 9', ''] };
  function arenaBg(g, sp, M) {
    const v = K.view, W = v.x1 - v.x0, S = SURF[sp] || SURF.hoops, hype = M && M.res ? 1 : 0;
    g.fillStyle = '#04060d'; g.fillRect(v.x0, v.y0, W, v.y1 - v.y0);
    for (let r = 0; r < 6; r++) { const y = 84 + r * 25; g.fillStyle = r % 2 ? '#0c1124' : '#090e1e'; g.fillRect(v.x0, y, W, 25); for (let i = 0; i < 70; i++) { const x = v.x0 + ((i * 21.7 + r * 13) % (W + 20)) - 10, h = (i * 31 + r * 7) % 9, jump = hype && h % 2 ? Math.abs(Math.sin(t * 12 + i)) * 6 : Math.sin(t * 3 + i + r) * 1; g.fillStyle = ['#2a3a6a', '#3a2a5a', '#5a2a3a', '#2a4a4a', '#4a3a2a'][h % 5]; g.beginPath(); g.arc(x, y + 12 - jump, 6, 0, TAU); g.fill(); g.fillRect(x - 6, y + 16 - jump, 12, 8); } }
    for (let i = 0; i < 8; i++) if (((t * 6 + i * 13) | 0) % 7 === 0) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(v.x0 + ((i * 211 + Math.floor(t * 6) * 97) % W), 96 + (i * 37) % 140, 4 + (i % 3), 0, TAU); g.fill(); }
    // the surface, in perspective, with its markings
    const top = 238, bot = 740, L1 = v.x0 + W * .14, R1 = v.x1 - W * .14;
    const sg = g.createLinearGradient(0, top, 0, bot); sg.addColorStop(0, S[0]); sg.addColorStop(1, S[1]); g.fillStyle = sg; g.beginPath(); g.moveTo(L1, top); g.lineTo(R1, top); g.lineTo(v.x1 + 120, bot); g.lineTo(v.x0 - 120, bot); g.fill();
    g.strokeStyle = sp === 'hockey' ? 'rgba(220,40,60,.7)' : 'rgba(255,255,255,.55)'; g.lineWidth = 3;
    const lx = (k, y) => lp(lp(L1, v.x0 - 120, (y - top) / (bot - top)), lp(R1, v.x1 + 120, (y - top) / (bot - top)), k);
    if (sp === 'gridiron' || sp === 'soccer') for (let k = 1; k < 10; k++) { const y = top + (bot - top) * k / 10; if (sp === 'gridiron') { g.beginPath(); g.moveTo(lx(0, y), y); g.lineTo(lx(1, y), y); g.stroke(); } else if (k % 2) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(v.x0, y, W, (bot - top) / 10); } }
    if (sp === 'hoops') { g.beginPath(); g.ellipse(640, 600, 260, 90, 0, Math.PI, 0); g.stroke(); g.strokeRect(560, top, 160, 220); }
    if (sp === 'soccer') { g.strokeRect(470, top, 340, 120); g.beginPath(); g.ellipse(640, 520, 150, 50, 0, 0, TAU); g.stroke(); }
    if (sp === 'hockey') { g.beginPath(); g.moveTo(lx(0, 470), 470); g.lineTo(lx(1, 470), 470); g.stroke(); g.strokeStyle = 'rgba(40,80,220,.6)'; for (const y of [340, 610]) { g.beginPath(); g.moveTo(lx(0, y), y); g.lineTo(lx(1, y), y); g.stroke(); } }
    if (sp === 'diamond') { g.fillStyle = '#3a8a46'; g.beginPath(); g.moveTo(640, 330); g.lineTo(840, 470); g.lineTo(640, 610); g.lineTo(440, 470); g.fill(); g.fillStyle = '#f4f4f4'; for (const [bx, by] of [[640, 330], [840, 470], [640, 610], [440, 470]]) g.fillRect(bx - 8, by - 8, 16, 16); }
    // floodlight haze, then darken so the moment's controls read
    g.save(); g.globalCompositeOperation = 'lighter'; for (const fx of [v.x0 + W * .2, v.x1 - W * .2]) { const fg = g.createRadialGradient(fx, 60, 4, fx, 60, 420); fg.addColorStop(0, 'rgba(255,248,220,.22)'); fg.addColorStop(1, 'rgba(255,248,220,0)'); g.fillStyle = fg; g.fillRect(fx - 420, 0, 840, 520); } g.restore();
    g.fillStyle = 'rgba(4,8,18,.5)'; g.fillRect(v.x0, v.y0, W, v.y1 - v.y0);
    if (M.noJb) return;
    // the jumbotron: a tight game, late
    if (!M.jb) { const r = () => Math.floor(R0() * 10), base = { hoops: 96, gridiron: 21, soccer: 1, hockey: 2, diamond: 3 }[sp] || 1, a = base + (sp === 'hoops' ? r() : 0), c = CLOCK[sp] || CLOCK.hoops; M.jb = { a, b: a + (R0() < .5 ? 1 : sp === 'hoops' ? 2 : 0), c: c[0], k: c[1] + (c[1] ? r() : sp === 'diamond' ? '2 OUTS' : String(1 + r() % 5)) }; }
    const J = M.jb; rr(g, 470, 14, 340, 58, 10, '#070a14', '#3a4a6a', 2);
    tx(g, 'YOU', 520, 30, f(12, 900), '#9fb0d0'); tx(g, String(J.a), 520, 53, d(30), '#ffb02e'); tx(g, 'THEM', 760, 30, f(12, 900), '#9fb0d0'); tx(g, String(J.b), 760, 53, d(30), '#eef1f8');
    tx(g, J.c, 640, 32, d(20), '#9fb0d0'); tx(g, J.k, 640, 55, d(24), Math.floor(t * 2) % 2 ? '#ff5f6a' : '#ff9a8a');
  }

  /* ---------- the career's big nights: draft, season in review, playoff bracket, trophies ---------- */
  const SCENE_T = { draft: 5.8, ticker: 3.2, bracket: 2.8, trophy: 3.6, award: 3.2 };
  const sceneOn = () => mode === 'career' && career && career.scenes && career.scenes.length > 0;
  function pushScene(k, data = {}) { const c = career; if (!c || c.fast) return; (c.scenes = c.scenes || []).push({ k, t: 0, ...data }); }
  function seasonGames(row) {
    const c = career, S = SPORTS[sport], opp = CLUBS.filter(x => x !== c.club), out = [], pw = clamp(.32 + c.team * .4 + (row.r - 75) * .012, .12, .9);
    const sc = { hoops: [92, 128], gridiron: [10, 42], soccer: [0, 4], hockey: [0, 6], diamond: [0, 9] }[sport];
    for (let i = 0; i < 10; i++) { const w = R0() < pw; let a = Math.round(lp(sc[0], sc[1], R0())), b = Math.round(lp(sc[0], sc[1], R0())); if (w === (a <= b)) [a, b] = [b + (a === b ? 1 : 0), a]; if (a === b) w ? a++ : b++; out.push({ w, a, b, vs: opp[Math.floor(R0() * opp.length)] }); }
    return out;
  }
  function drawScene(g) {
    const c = career, sc = c.scenes[0], e = sc.t, v = K.view, W = v.x1 - v.x0, S = SPORTS[sport], tc = TEAM[c.look.c1 ?? 6], tc2 = TEAM[c.look.c2 ?? 10] || '#fff';
    B.scene = { x: v.x0, y: v.y0, w: W, h: v.y1 - v.y0 };
    const fade = Math.min(1, e * 4, (SCENE_T[sc.k] - e) * 4); g.save(); g.globalAlpha = Math.max(0, fade);
    if (sc.k === 'draft') {
      g.fillStyle = '#05060c'; g.fillRect(v.x0, v.y0, W, v.y1 - v.y0);
      // the stage: a big screen, a podium, spotlights
      rr(g, 340, 60, 600, 250, 12, '#0c1430', '#2a3a6a', 3); tx(g, `${S.name} DRAFT`, 640, 110, d(52), '#ffb02e'); tx(g, `ROUND 1 · PICK ${sc.pick}`, 640, 160, d(30), '#9fb0d0');
      g.save(); g.globalCompositeOperation = 'lighter'; for (const sx0 of [v.x0 + 60, v.x1 - 60]) { const lg = g.createLinearGradient(sx0, 0, 640, 600); lg.addColorStop(0, 'rgba(255,240,200,.25)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(sx0 - 20, 0); g.lineTo(sx0 + 20, 0); g.lineTo(780, 640); g.lineTo(500, 640); g.fill(); } g.restore();
      g.fillStyle = '#1a2240'; g.beginPath(); g.moveTo(860, 470); g.lineTo(980, 470); g.lineTo(960, 640); g.lineTo(880, 640); g.fill(); tx(g, S.name, 920, 520, d(22), '#ffb02e'); g.fillStyle = '#333'; g.fillRect(918, 430, 4, 40);
      const say = (s, y, at, sz, col) => { const n = Math.floor(Math.max(0, e - at) * 40); if (n > 0) tx(g, s.slice(0, n), 640, y, d(sz), col); };
      say(`WITH THE #${sc.pick} PICK IN THE DRAFT...`, 210, .3, 34, '#eef1f8'); say(`THE ${c.club.toUpperCase()} SELECT...`, 258, 1.4, 34, '#eef1f8');
      if (e > 2.6) {
        const k = Math.min(1, (e - 2.6) / .4); if (e < 2.75) { g.fillStyle = `rgba(255,255,255,${(2.75 - e) * 5})`; g.fillRect(v.x0, v.y0, W, v.y1 - v.y0); }
        g.save(); g.translate(640, 400); g.scale(.8 + k * .2, .8 + k * .2); tx(g, c.name.toUpperCase(), 0, 0, d(c.name.length > 14 ? 74 : 92), '#ffd23f'); g.restore();
        athlete(g, sport, lp(200, 470, Math.min(1, (e - 2.6) / 1)), 600, 1.2, c.look);
        tx(g, `${S.role.toUpperCase()} · ${c.O} OVERALL`, 640, 470, d(30), '#fff');
        for (let i = 0; i < 5; i++) if (((e * 9 + i * 7) | 0) % 5 === 0) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(v.x0 + ((i * 263 + Math.floor(e * 9) * 131) % W), 560 + (i * 41) % 120, 6, 0, TAU); g.fill(); }
      }
      if (e > 3.8) tx(g, 'Tap to start your rookie year', 640, 520, f(18, 800), `rgba(255,255,255,${.5 + Math.sin(t * 5) * .3})`);
    } else if (sc.k === 'ticker') {
      dim(g, .95); tx(g, `SEASON ${c.seasons.length} IN REVIEW`, 640, 90, d(52), '#ffb02e');
      const shown = Math.min(10, Math.floor(e / .2)), w = sc.games.slice(0, shown).filter(x => x.w).length, l = shown - w;
      tx(g, `${c.club.toUpperCase()}  ${w}-${l}`, 640, 146, d(44), w >= l ? '#3ddc84' : '#ff8a8a');
      sc.games.slice(0, shown).forEach((gm, i) => { const x = 250 + (i % 5) * 195, y = 230 + Math.floor(i / 5) * 140, k = Math.min(1, (e - i * .2) / .2); g.save(); g.translate(x, y); g.scale(1, k); panel(g, -85, -54, 170, 108, gm.w ? '#3ddc84' : '#ff5f6a', 14); tx(g, gm.w ? 'W' : 'L', -50, -20, d(40), gm.w ? '#3ddc84' : '#ff5f6a'); tx(g, `${gm.a}-${gm.b}`, 30, -20, d(30), '#fff'); tx(g, 'vs ' + gm.vs, 0, 26, f(13, 800), '#9fb0d0'); g.restore(); });
      const row = c.seasons[c.seasons.length - 1]; if (e > 2.1 && row) tx(g, 'YOUR SEASON: ' + S.stat.map((nm, i) => fmtStat(row.s, 'abc'[i]) + ' ' + nm).join('  ·  '), 640, 560, d(30), '#fff');
    } else if (sc.k === 'bracket') {
      dim(g, .95); tx(g, 'PLAYOFFS', 640, 80, d(60), '#ffb02e');
      const rounds = [['QUARTERFINAL', sc.opp[0]], ['SEMIFINAL', sc.opp[1]], ['FINALS', sc.opp[2]]];
      rounds.forEach(([nm, op], i) => { const x = 280 + i * 360, k = Math.min(1, Math.max(0, (e - i * .7) / .45)); panel(g, x - 150, 200, 300, 220, i === 2 ? '#ffd23f' : 'rgba(255,255,255,.2)'); tx(g, nm, x, 236, d(28), i === 2 ? '#ffd23f' : '#9fb0d0'); tx(g, c.club, x, 290, f(20, 900), '#fff'); tx(g, 'vs', x, 322, f(14, 800), '#7a8aa8'); tx(g, op, x, 354, f(20, 900), '#cfd8e0');
        if (i < 2 && k > 0) { g.globalAlpha = fade * k; tx(g, 'WON', x, 396, d(30), '#3ddc84'); g.globalAlpha = fade; g.strokeStyle = '#3ddc84'; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 150, 310); g.lineTo(x + 150 + 60 * k, 310); g.stroke(); }
        if (i === 2 && e > 1.6) tx(g, 'GAME 7', x, 396, d(34), Math.floor(t * 4) % 2 ? '#ff5f6a' : '#ffd23f'); });
      if (e > 1.8) tx(g, 'It all comes down to one moment.', 640, 500, f(22, 800), '#fff');
    } else if (sc.k === 'trophy' || sc.k === 'award') {
      dim(g, .96); const champ = sc.k === 'trophy', rise = Math.min(1, e / .9);
      g.save(); g.globalCompositeOperation = 'lighter'; const sg2 = g.createRadialGradient(640, 330, 20, 640, 330, 380); sg2.addColorStop(0, 'rgba(255,220,120,.35)'); sg2.addColorStop(1, 'rgba(255,220,120,0)'); g.fillStyle = sg2; g.fillRect(v.x0, v.y0, W, v.y1 - v.y0); g.restore();
      for (let i = 0; i < 16; i++) { g.save(); g.translate(640, 330); g.rotate(t * .3 + i * TAU / 16); g.fillStyle = 'rgba(255,210,63,.07)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -700); g.lineTo(30, -700); g.fill(); g.restore(); }
      if (!champ) { g.fillStyle = '#2a3460'; g.fillRect(560, 520, 160, 90); g.fillStyle = '#3a4680'; g.fillRect(560, 520, 160, 12); tx(g, '1', 640, 570, d(50), '#ffd23f'); }
      athlete(g, sport, 640, champ ? 600 : 520, 1.25, c.look);
      const ty = lp(640, champ ? 300 : 250, rise) + Math.sin(t * 3) * 4; trophy(g, 640, ty, champ ? sport : 'mvp');
      tx(g, champ ? 'CHAMPIONS!' : S.mvp.toUpperCase(), 640, 96, d(80), '#ffd23f'); tx(g, champ ? `${c.club.toUpperCase()} WIN THE ${S.champ.toUpperCase()}` : `${c.name.toUpperCase()} · SEASON ${c.seasons.length}`, 640, 158, d(30), '#fff');
      if (e > .9 && e < 1.0 && !sc.boom) { sc.boom = 1; K.burst(640, ty, ['#ffd23f', '#fff', tc, tc2], 90, 620); K.shake(6); }
      if (champ) for (let i = 0; i < 30; i++) { const ph = (e * .7 + i * .037) % 1; g.fillStyle = [tc, tc2, '#ffd23f', '#fff'][i % 4]; g.fillRect(v.x0 + ((i * 97.3) % W), ph * 720, 8, 12); }
    }
    g.restore();
  }
  function trophy(g, x, y, kind) {
    g.save(); g.translate(x, y); const gold = g.createLinearGradient(-40, -60, 40, 60); gold.addColorStop(0, '#fff3b0'); gold.addColorStop(.4, '#ffd23f'); gold.addColorStop(1, '#a8740a'); g.fillStyle = gold;
    if (kind === 'mvp') { g.beginPath(); g.arc(0, -46, 14, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-10, -32); g.lineTo(10, -32); g.lineTo(18, 10); g.lineTo(-18, 10); g.fill(); g.fillRect(-28, 10, 56, 14); g.fillStyle = '#3a2a10'; g.fillRect(-32, 24, 64, 16); }
    else if (kind === 'gridiron') { g.beginPath(); g.ellipse(0, -40, 26, 16, -.6, 0, TAU); g.fill(); g.fillRect(-4, -28, 8, 50); g.fillRect(-26, 22, 52, 12); g.fillStyle = '#3a2a10'; g.fillRect(-30, 34, 60, 16); }
    else { g.beginPath(); g.moveTo(-36, -60); g.lineTo(36, -60); g.quadraticCurveTo(34, 0, 0, 6); g.quadraticCurveTo(-34, 0, -36, -60); g.fill(); g.lineWidth = 7; g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(-38, -36, 14, Math.PI * .5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(38, -36, 14, -Math.PI * .5, Math.PI * .5); g.stroke(); g.fillRect(-6, 4, 12, 20); g.fillRect(-26, 22, 52, 12); g.fillStyle = '#3a2a10'; g.fillRect(-30, 34, 60, 16); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-20, -54, 6, 30);
    g.restore();
  }
  function accessory(g, k, sp) {
    const hy = sp === 'gridiron' ? -30 : -23;
    if (k === 'band') { g.fillStyle = '#e8343a'; g.fillRect(-15, hy - 8, 30, 5); g.fillRect(12, hy - 8, 8, 12); }
    else if (k === 'shades') { g.fillStyle = '#111'; g.beginPath(); g.roundRect(-12, hy - 3, 11, 6, 2); g.roundRect(1, hy - 3, 11, 6, 2); g.fill(); g.fillRect(-2, hy - 2, 4, 2); }
    else if (k === 'chain') { g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.arc(0, hy + 6, 13, .3, Math.PI - .3); g.stroke(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, hy + 20, 4, 0, 7); g.fill(); }
    else if (k === 'arm') { g.fillStyle = '#ffd23f'; g.fillRect(-26, -2, 9, 8); g.fillStyle = '#1a2440'; g.font = 'bold 7px sans-serif'; g.fillText('C', -24, 5); }
    else if (k === 'crown') { g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-12, hy - 12); g.lineTo(-12, hy - 26); g.lineTo(-5, hy - 18); g.lineTo(0, hy - 30); g.lineTo(5, hy - 18); g.lineTo(12, hy - 26); g.lineTo(12, hy - 12); g.fill(); g.fillStyle = '#e8343a'; g.beginPath(); g.arc(0, hy - 16, 2.5, 0, 7); g.fill(); }
  }
  GAME.drawSkin = (g, s, r) => { g.save(); g.scale(r / 55, r / 55); g.translate(0, 18); if (s.k === 'aura') { const gl = g.createRadialGradient(0, -10, 6, 0, -10, 60); gl.addColorStop(0, 'rgba(255,210,63,.7)'); gl.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gl; g.fillRect(-60, -70, 120, 120); } g.fillStyle = '#3a6aff'; g.beginPath(); g.roundRect(-20, -8, 40, 40, 8); g.fill(); g.fillStyle = '#c88a5a'; g.beginPath(); g.arc(0, -23, 14, 0, 7); g.fill(); g.fillStyle = '#1a1210'; g.beginPath(); g.arc(0, -28, 14, Math.PI, 0); g.fill(); accessory(g, s.k, 'hoops'); g.restore(); };
  // a look: skin, hair, team colours, number and build. Old saves only had a colour: they get a look made from it
  const lookOf = (lk, fallbackC) => { if (lk && typeof lk === 'object') return lk; return { skin: 2, hair: 1, hc: 0, c1: Math.max(0, TEAM.indexOf(fallbackC)), c2: 11, build: 1, num: 0, col: fallbackC }; };
  function hair(g, L, hy, r, back) {   // back: what sits behind the head (an afro, long hair, braids, a bun); then the front
    const hc = HAIRC[L.hc || 0] || HAIRC[0], st = L.hair || 0; g.fillStyle = hc;
    if (back) {
      if (st === 2) { g.beginPath(); g.arc(0, hy - 5, r + 8, 0, TAU); g.fill(); }
      else if (st === 3) for (let k = -3; k <= 3; k++) g.fillRect(k * 4 - 1.5, hy - 4, 3, 18 + Math.abs(k) * 2);
      else if (st === 4) { g.beginPath(); g.roundRect(-r - 3, hy - 8, r * 2 + 6, r + 22, 8); g.fill(); }
      else if (st === 7) { g.beginPath(); g.arc(-2, hy - r - 5, 7, 0, TAU); g.fill(); }
      return;
    }
    if (st === 5) return;
    if (st === 0) { g.beginPath(); g.arc(0, hy - 2, r + .5, Math.PI * 1.05, Math.PI * 1.95); g.fill(); }
    else if (st === 6) { g.fillRect(-3, hy - r - 9, 6, 14); g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.arc(0, hy - 2, r + .5, Math.PI * 1.1, Math.PI * 1.9); g.fill(); }
    else { g.beginPath(); g.arc(0, hy - 3, r + (st === 2 ? 3 : 1), Math.PI, 0); g.fill(); if (st === 1) { g.fillRect(-r - 1, hy - 3, 3, 6); g.fillRect(r - 2, hy - 3, 3, 6); } }
  }
  function athlete(g, sp, x, y, s, lk, opt = {}) {
    const L = lookOf(lk, typeof lk === 'string' ? lk : SPORTS[sp].c), c = L.col || TEAM[L.c1 ?? 6], c2 = TEAM[L.c2 ?? 11] || '#1a2440', skin = SKIN[L.skin ?? 2] || SKIN[2], acc = opt.acc || (opt.noAcc ? 'none' : (K.skin && K.skin.k) || 'none');
    g.save(); g.translate(x, y); g.scale(s * [.92, 1, 1.1][L.build ?? 1], s);
    if (acc === 'aura') { const gl = g.createRadialGradient(0, 20, 10, 0, 20, 110); gl.addColorStop(0, 'rgba(255,210,63,.55)'); gl.addColorStop(1, 'rgba(255,210,63,0)'); g.fillStyle = gl; g.fillRect(-110, -90, 220, 220); }
    const limb = (x1, y1, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w * [.85, 1, 1.18][L.build ?? 1]; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    const num = (ny, sz) => { if (L.num == null) return; g.fillStyle = c2 === c ? '#fff' : c2; g.font = d(sz); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(L.num), 0, ny); };
    const head = (hy, r) => { hair(g, L, hy, r, true); g.fillStyle = skin; g.beginPath(); g.arc(0, hy, r, 0, 7); g.fill(); hair(g, L, hy, r, false); g.fillStyle = '#1a1210'; g.fillRect(3, hy - 1, 3, 3); g.fillRect(-5, hy - 1, 3, 3); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, hy + 4, 4, .2, Math.PI - .2); g.stroke(); };
    if (sp === 'hoops') {
      limb(-8, 40, -26, 86, 14, skin); limb(10, 40, 28, 80, 14, skin); limb(-26, 86, -30, 112, 12, skin); limb(28, 80, 40, 104, 12, skin);
      g.fillStyle = c; g.beginPath(); g.roundRect(-20, -10, 40, 54, 8); g.fill(); g.fillStyle = c2; g.fillRect(-20, 30, 40, 16); num(12, 22);
      limb(-16, -4, -34, -46, 12, skin); limb(16, -4, 30, -50, 12, skin);
      g.fillStyle = '#e8701a'; g.beginPath(); g.arc(34, -64, 15, 0, 7); g.fill(); g.strokeStyle = '#7a3a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(19, -64); g.lineTo(49, -64); g.moveTo(34, -79); g.lineTo(34, -49); g.stroke();
      head(-24, 14);
    } else if (sp === 'gridiron') {
      limb(-8, 44, -22, 92, 16, '#e8e8e8'); limb(10, 44, 26, 88, 16, '#e8e8e8'); limb(-22, 92, -26, 116, 12, '#1a1a1a'); limb(26, 88, 38, 110, 12, '#1a1a1a');
      g.fillStyle = c; g.beginPath(); g.roundRect(-26, -12, 52, 58, 12); g.fill(); num(22, 30);
      limb(18, -2, 44, -36, 13, c); limb(44, -36, 40, -62, 11, skin); limb(-18, 2, -34, 26, 13, c);
      g.fillStyle = '#8a4a1e'; g.beginPath(); g.ellipse(42, -70, 14, 9, -.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(36, -72, 12, 2);
      g.fillStyle = skin; g.beginPath(); g.arc(0, -29, 13, 0, 7); g.fill(); g.fillStyle = c2; g.beginPath(); g.arc(0, -30, 19, Math.PI * .95, Math.PI * 2.05); g.fill(); g.fillStyle = c; g.fillRect(-19, -34, 38, 5); g.fillStyle = '#ccc'; g.fillRect(6, -32, 16, 4); g.fillRect(6, -24, 16, 4);
    } else if (sp === 'hockey') {
      limb(-8, 40, -24, 88, 15, c2); limb(10, 40, 30, 84, 15, c2); limb(-24, 88, -40, 108, 8, '#ccc'); limb(30, 84, 46, 104, 8, '#ccc');
      g.fillStyle = c; g.beginPath(); g.roundRect(-24, -12, 48, 58, 10); g.fill(); g.fillStyle = c2; g.fillRect(-24, 26, 48, 6); num(10, 22);
      limb(16, 0, 40, 30, 12, c); limb(-16, 0, 10, 34, 12, c); limb(30, 20, 74, 104, 5, '#8a6a3a'); limb(74, 104, 98, 104, 7, '#1a1a1a');
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(112, 108, 8, 3, 0, 0, 7); g.fill();
      g.fillStyle = skin; g.beginPath(); g.arc(0, -24, 13, 0, 7); g.fill(); g.fillStyle = c2; g.beginPath(); g.arc(0, -28, 17, Math.PI, 0); g.fill(); g.fillStyle = '#ddd'; g.fillRect(-12, -26, 24, 3);
    } else if (sp === 'diamond') {
      limb(-8, 42, -28, 88, 14, '#eee'); limb(10, 42, 24, 90, 14, '#eee'); limb(-28, 88, -30, 112, 11, '#1a1a1a'); limb(24, 90, 34, 112, 11, '#1a1a1a');
      g.fillStyle = '#f2f2f2'; g.beginPath(); g.roundRect(-22, -10, 44, 54, 8); g.fill(); g.fillStyle = c; g.fillRect(-22, -10, 6, 54); g.fillRect(16, -10, 6, 54); g.fillStyle = c; g.font = d(22); g.textAlign = 'center'; g.textBaseline = 'middle'; if (L.num != null) g.fillText(String(L.num), 0, 14);
      limb(-14, 0, -30, -26, 12, '#f2f2f2'); limb(14, 0, -18, -30, 12, '#f2f2f2'); limb(-26, -30, 30, -86, 9, '#b07a42'); limb(18, -76, 34, -92, 12, '#b07a42');
      g.fillStyle = skin; g.beginPath(); g.arc(0, -22, 13, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(0, -27, 14, Math.PI, 0); g.fill(); g.fillRect(0, -30, 20, 5);
    } else {
      limb(-6, 40, -30, 70, 14, skin); limb(-30, 70, -22, 104, 12, skin); limb(8, 40, 40, 58, 14, skin); limb(40, 58, 64, 46, 12, skin);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(78, 50, 13, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(78, 50, 5, 0, 7); g.fill();
      g.fillStyle = c; g.beginPath(); g.roundRect(-20, -8, 40, 50, 8); g.fill(); g.fillStyle = c2; g.fillRect(-20, 30, 40, 14); num(12, 22);
      limb(-16, 0, -44, -22, 11, skin); limb(16, 0, 40, 16, 11, skin);
      head(-22, 14);
    }
    accessory(g, acc, sp);
    g.restore();
  }
  // the trading card: the thing you made, to be proud of
  // card finishes by overall: bronze, silver, gold, star, and a moving rainbow ICON finish for 95+
  const QUAL = { bronze: ['#6a3a1a', '#c8864a', '#f4c898', 'BRONZE'], silver: ['#5a6470', '#cfd8e0', '#ffffff', 'SILVER'], gold: ['#8a6208', '#ffd23f', '#fff4b0', 'GOLD'], star: ['#8a2058', '#ff5fa2', '#ffd0e8', 'STAR'], icon: ['#3a1a6a', '#ffffff', '#ffffff', 'ICON'], mythic: ['#0a3a44', '#7dfcff', '#e0feff', 'MYTHIC'], titan: ['#2a0a4a', '#c58cff', '#f0d0ff', 'TITAN'], beyond: ['#1a1200', '#ffd23f', '#ffffff', 'BEYOND'] };
  const HI = q => q === 'icon' || q === 'mythic' || q === 'titan' || q === 'beyond';
  const qualOf = O => O >= 105 ? 'beyond' : O >= 102 ? 'titan' : O >= 100 ? 'mythic' : O >= 95 ? 'icon' : O >= 89 ? 'star' : O >= 82 ? 'gold' : O >= 72 ? 'silver' : 'bronze';
  function frameGrad(g, q, w, h, ph = 0) {
    const Q = QUAL[q], gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    if (FRAMES[q]) { const C = FRAMES[q][1], s0 = (t * .25 + ph * .2) % 1; [0, .25, .5, .75, 1].forEach((k, i) => gr.addColorStop(k, C[(i + Math.floor(s0 * 3)) % 3])); return gr; }
    if (q === 'icon') { for (let k = 0; k <= 6; k++) gr.addColorStop(k / 6, `hsl(${(t * 90 + ph * 60 + k * 60) % 360},95%,${k % 2 ? 72 : 58}%)`); }
    else { gr.addColorStop(0, Q[2]); gr.addColorStop(.3, Q[1]); gr.addColorStop(.55, Q[0]); gr.addColorStop(.8, Q[1]); gr.addColorStop(1, Q[2]); }
    return gr;
  }
  function card(g, rec, x, y, sc = 1, opt = {}) {
    const S = SPORTS[rec.sport], q0 = opt.q || qualOf(rec.O), q = rec.fr && FRAMES[rec.fr] ? rec.fr : q0, Q = QUAL[q] || QUAL[q0], w = 280, h = 400, L = lookOf(rec.look, S.c), tc = TEAM[L.c1 ?? 6], tc2 = TEAM[L.c2 ?? 10] || '#ffffff';
    g.save(); g.translate(x, y); g.scale(sc, sc);
    if (opt.glow) { g.shadowColor = opt.glow; g.shadowBlur = 40; }
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.roundRect(-w / 2 + 8, -h / 2 + 12, w, h, 22); g.fill(); g.shadowBlur = 0;
    // metallic frame, then the dark face
    g.fillStyle = frameGrad(g, q, w, h, opt.ph || 0); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 22); g.fill();
    const face = g.createLinearGradient(0, -h / 2, 0, h / 2); face.addColorStop(0, '#16203a'); face.addColorStop(.6, '#0c1226'); face.addColorStop(1, '#070b18');
    g.fillStyle = face; g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 15); g.fill();
    g.save(); g.beginPath(); g.roundRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 15); g.clip();
    // team stripes and light rays behind the player
    g.globalAlpha = .22; g.fillStyle = tc; for (let k = -6; k < 8; k++) { g.beginPath(); g.moveTo(-w / 2 + k * 46, -h / 2); g.lineTo(-w / 2 + k * 46 + 22, -h / 2); g.lineTo(-w / 2 + k * 46 + 22 - 160, h / 2); g.lineTo(-w / 2 + k * 46 - 160, h / 2); g.fill(); } g.globalAlpha = 1;
    if (q0 === 'star' || HI(q0) || q0 === 'gold' || q !== q0) { g.save(); g.translate(0, -70); g.rotate(t * .25); for (let k = 0; k < 14; k++) { g.rotate(TAU / 14); g.fillStyle = q === 'icon' ? `hsla(${(t * 90 + k * 26) % 360},100%,70%,.16)` : Q[1] + '22'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-14, -260); g.lineTo(14, -260); g.fill(); } g.restore(); }
    const halo = g.createRadialGradient(0, -70, 10, 0, -70, 150); halo.addColorStop(0, tc + 'aa'); halo.addColorStop(1, tc + '00'); g.fillStyle = halo; g.fillRect(-w / 2, -h / 2, w, h);
    athlete(g, rec.sport, 12, -54, 1.05, L, { acc: accKey(rec) });
    // the foil sweep, stronger on rarer cards
    const sw = ((t * .35 + (opt.ph || 0)) % 1.6) - .3, fg = g.createLinearGradient(-w / 2 + sw * w * 1.6 - 70, -h / 2, -w / 2 + sw * w * 1.6 + 70, h / 2), fa = HI(q0) || q !== q0 ? .32 : q0 === 'star' ? .24 : q0 === 'gold' ? .18 : .12;
    fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(.5, `rgba(255,255,255,${fa})`); fg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fg; g.fillRect(-w / 2, -h / 2, w, h);
    if (HI(q0) || q0 === 'star' || q !== q0) for (let k = 0; k < 10; k++) { const a = (t * .6 + k * .37) % 1, sx = Math.sin(k * 91.7) * 110, sy = -150 + ((k * 53) % 240) - a * 30; g.globalAlpha = Math.sin(a * Math.PI); g.fillStyle = '#fff'; g.fillRect(sx - 1, sy - 4, 2, 8); g.fillRect(sx - 4, sy - 1, 8, 2); g.globalAlpha = 1; }
    g.restore();
    // overall badge: a shield in the card's metal
    g.fillStyle = frameGrad(g, q, 80, 90, (opt.ph || 0) + .5); g.beginPath(); g.moveTo(-w / 2 + 14, -h / 2 + 14); g.lineTo(-w / 2 + 94, -h / 2 + 14); g.lineTo(-w / 2 + 94, -h / 2 + 82); g.lineTo(-w / 2 + 54, -h / 2 + 104); g.lineTo(-w / 2 + 14, -h / 2 + 82); g.closePath(); g.fill();
    g.fillStyle = '#0c1226'; g.beginPath(); g.moveTo(-w / 2 + 19, -h / 2 + 19); g.lineTo(-w / 2 + 89, -h / 2 + 19); g.lineTo(-w / 2 + 89, -h / 2 + 79); g.lineTo(-w / 2 + 54, -h / 2 + 98); g.lineTo(-w / 2 + 19, -h / 2 + 79); g.closePath(); g.fill();
    tx(g, String(rec.O), -w / 2 + 54, -h / 2 + 50, d(46), ratingC(rec.O)); tx(g, S.name.slice(0, 7).toUpperCase(), -w / 2 + 54, -h / 2 + 82, d(13), S.c);
    if (L.num != null) tx(g, '#' + L.num, w / 2 - 36, -h / 2 + 34, d(30), '#fff');
    const tr = traitOf(rec.trait); if (tr) tx(g, tr.ic, w / 2 - 36, -h / 2 + 72, '24px system-ui', '#fff');
    // name plate in the team's colours, then the stats with bars
    if (rec.pres) tx(g, '★'.repeat(rec.pres), 0, 28, d(22), '#ffd23f');
    const np = g.createLinearGradient(-w / 2, 0, w / 2, 0); np.addColorStop(0, tc); np.addColorStop(1, tc2); g.fillStyle = np; g.beginPath(); g.roundRect(-w / 2 + 12, 40, w - 24, 38, 9); g.fill();
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(-w / 2 + 15, 43, w - 30, 32, 7); g.fill(); tx(g, rec.name.toUpperCase(), 0, 60, d(rec.name.length > 15 ? 24 : 30), '#fff');
    const r = rec.r || Array(6).fill(rec.O);
    S.at.forEach((a, i) => { const cx = -w / 2 + 20 + (i % 2) * 126, cy = 96 + Math.floor(i / 2) * 30, v = r[i];
      tx(g, a.slice(0, 9).toUpperCase(), cx, cy, f(11, 900), '#9fb0d0', 'left'); tx(g, (v >= 98 ? '★' : '') + v, cx + 110, cy, d(22), ratingC(v), 'right');
      g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(cx, cy + 11, 110, 3); g.fillStyle = ratingC(v); g.fillRect(cx, cy + 11, 110 * clamp((v - 30) / 69, 0, 1), 3); });
    const lab = rec.tier ? rec.tier.toUpperCase() : Q[3]; g.fillStyle = frameGrad(g, q, 150, 26, (opt.ph || 0) + 1); g.beginPath(); g.roundRect(-78, h / 2 - 32, 156, 26, 13); g.fill(); tx(g, lab, 0, h / 2 - 18, d(18), '#141414');
    if (opt.crack) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-40, -h / 2 + 20); g.lineTo(-10, -60); g.lineTo(-34, -10); g.lineTo(12, 40); g.lineTo(-6, 90); g.moveTo(-10, -60); g.lineTo(40, -90); g.moveTo(-34, -10); g.lineTo(-90, 10); g.stroke(); }
    g.restore();
  }
  const accKey = rec => ((GAME.skins[(rec && rec.acc != null ? rec.acc : rec && rec.look && rec.look.acc) || 0] || {}).k) || 'none';
  const B = {};
  function button(g, k, b, label, c, sub, tc = '#141414') {
    B[k] = b; const hv = hover === k, y = b.y - (hv ? 3 : 0), dark = /^#(1|2|0)/.test(c);
    g.save(); g.shadowColor = hv && !dark ? c : 'rgba(0,0,0,.6)'; g.shadowBlur = hv ? 26 : 14; g.shadowOffsetY = hv ? 3 : 8;
    const gr = g.createLinearGradient(0, y, 0, y + b.h); gr.addColorStop(0, shadeL(c, dark ? .12 : .25)); gr.addColorStop(.55, c); gr.addColorStop(1, shadeL(c, -.22));
    rr(g, b.x, y, b.w, b.h, 16, gr); g.restore();
    g.save(); g.beginPath(); g.roundRect(b.x, y, b.w, b.h, 16); g.clip(); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(b.x, y, b.w, b.h * .44);
    if (b.h >= 76 && !dark) { const sx0 = b.x - 160 + ((t * 300 + b.x) % (b.w + 520)), sg = g.createLinearGradient(sx0, 0, sx0 + 90, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.3)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(b.x, y, b.w, b.h); }
    g.restore(); rr(g, b.x + 1, y + 1, b.w - 2, b.h - 2, 15, null, dark ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.35)', 2);
    tx(g, label, b.x + b.w / 2, y + b.h / 2 + (sub ? -10 : 2), d(b.h > 80 ? 50 : b.h < 56 ? 24 : 30), tc);
    if (sub) tx(g, sub, b.x + b.w / 2, y + b.h / 2 + 22, f(15), tc);
  }
  function wrap(g, s, x, y, w, lh, c, al = 'left') { g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; let line = '', yy = y; for (const wd of s.split(' ')) { const tt = line ? line + ' ' + wd : wd; if (g.measureText(tt).width > w && line) { g.fillText(line, x, yy); line = wd; yy += lh; } else line = tt; } g.fillText(line, x, yy); return yy; }
  const ratingC = v => v >= 105 ? (Math.floor(t * 10) % 2 ? '#ffffff' : `hsl(${(t * 500) % 360},100%,60%)`) : v >= 102 ? (Math.floor(t * 4) % 2 ? '#c58cff' : '#ff5fa2') : v >= 100 ? (Math.floor(t * 4) % 2 ? '#7dfcff' : '#e0feff') : v >= 99 ? `hsl(${(t * 220) % 360},100%,68%)` : v >= 98 ? (Math.floor(t * 6) % 2 ? '#fff6c0' : '#ffd23f') : v >= 95 ? '#ffd23f' : v >= 88 ? '#ff5fa2' : v >= 80 ? '#3ddc84' : v >= 70 ? '#29e0ff' : v >= 60 ? '#cfd8e0' : '#8a95ab';
  function dim(g, a = .62) { const v = K.view; g.fillStyle = `rgba(4,8,18,${a})`; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }

  function drawHome(g) {
    const L = SAVE(), Q = quests(), best = L.hof[0];
    bigTitle(g, 'LEGEND', 'MAKER', 60, 88);
    { const M = META(), need = needXP(M.lvl); chip(g, 64, 16, 250, 52, '#ff5fa2'); g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(90, 42, 20, 0, TAU); g.fill(); tx(g, String(M.lvl), 90, 43, d(24), '#141414');
      tx(g, passTitle(), 120, 32, d(20), '#ffd0e8', 'left'); rr(g, 120, 46, 180, 8, 4, '#0c1222'); rr(g, 120, 46, Math.max(8, 180 * M.xp / need), 8, 4, '#ff5fa2');
      chip(g, 1070, 16, 180, 52, '#ffd23f'); tx(g, '🪙', 1098, 43, '24px system-ui', '#fff'); tx(g, String(K.save.coins || 0), 1124, 43, d(30), '#ffd23f', 'left');
      const st0 = SAVE().streak; if (st0 && st0.n) { chip(g, 930, 16, 130, 52, '#ff8a2e'); tx(g, `🔥 ${st0.n}`, 995, 43, d(28), '#ffb02e'); } }
    tx(g, 'Create a legend. Live the career. Beat real players in the Arena.', 640, 114, f(20, 700), '#9fb0d0');
    // your best legend's card, or an empty one
    if (best) { card(g, best, 220, 360, .9); tx(g, 'YOUR BEST LEGEND', 220, 160, d(22), '#ffb02e'); }
    else { rr(g, 94, 180, 252, 360, 20, 'rgba(255,255,255,.04)', 'rgba(255,255,255,.15)', 2); tx(g, '?', 220, 340, d(120), 'rgba(255,255,255,.15)'); tx(g, 'Your legend goes here', 220, 470, f(16), '#5a6a8a'); }
    button(g, 'play', { x: 400, y: 150, w: 600, h: 120 }, 'CREATE A LEGEND', '#ffd23f', 'Sport, look, draft, trait. Then live the career.');
    button(g, 'arena', { x: 400, y: 290, w: 194, h: 96 }, 'ARENA', '#ff5fa2', 'Real players');
    button(g, 'ladder', { x: 603, y: 290, w: 194, h: 96 }, 'LADDER', '#29e0ff', 'All-time greats');
    button(g, 'teams', { x: 806, y: 290, w: 194, h: 96 }, 'TEAMS', '#3ddc84', scoutN() ? `🔍 ${scoutN()} scout token${scoutN() > 1 ? 's' : ''}` : 'Play a season');
    // NEW: a glow and a tag on TEAMS until it has been opened once
    if (!SAVE().teamSeen && !K.bot) { const bx = 806, by = 290 - (hover === 'teams' ? 3 : 0), w = 194, h = 96, q = .5 + .5 * Math.sin(t * 4);
      g.save(); g.shadowColor = '#3ddc84'; g.shadowBlur = 16 + q * 22; rr(g, bx - 3, by - 3, w + 6, h + 6, 19, null, `rgba(170,255,210,${.45 + q * .55})`, 3); g.restore();
      g.save(); g.translate(bx + w - 14, by + 2); g.rotate(.14); g.scale(1 + q * .08, 1 + q * .08); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; rr(g, -36, -15, 72, 30, 15, '#ff3d5a'); g.shadowBlur = 0; rr(g, -36, -15, 72, 30, 15, null, '#fff', 2); tx(g, 'NEW', 0, 1, d(22), '#fff'); g.restore(); }
    button(g, 'daily', { x: 400, y: 400, w: 194, h: 78 }, 'DAILY', '#1f2a46', 'Same reel for all', '#eef1f8');
    button(g, 'vs', { x: 603, y: 400, w: 194, h: 78 }, 'DRAFT VS CPU', '#1f2a46', `${L.vsW || 0} wins`, '#eef1f8');
    button(g, 'hof', { x: 806, y: 400, w: 194, h: 78 }, 'HALL OF FAME', '#1f2a46', `${L.hof.length} legends`, '#eef1f8');
    // sport picker for the quick modes
    Object.keys(SPORTS).forEach((k, i) => { const S = SPORTS[k], b = { x: 400 + i * 121, y: 494, w: 111, h: 46 }, on = sport === k; B['sp' + k] = b; rr(g, b.x, b.y, b.w, b.h, 12, on ? S.c : '#1a2238', on ? '#fff' : hover === 'sp' + k ? S.c : 'rgba(255,255,255,.12)', 2); tx(g, S.name, b.x + b.w / 2, b.y + b.h / 2 + 1, d(22), on ? '#141414' : '#eef1f8'); });
    const st = L.streak || { n: 0 }; tx(g, st.n ? `🔥 ${st.n} day streak` : 'Play every day to build a streak', (L.arenaW || L.arenaL) ? 560 : 700, 626, f(16, 800), st.n ? '#ffb02e' : '#5a6a8a');
    if (L.arenaW || L.arenaL) tx(g, `Arena record ${L.arenaW || 0}-${L.arenaL || 0}`, 860, 626, f(15, 800), '#ff8ac8');
    // the Legend Pass: your level across every legend you make
    const M = META(), need = needXP(M.lvl), pb = { x: 400, y: 554, w: 600, h: 50 }; B.pass = pb; const hvP = hover === 'pass';
    rr(g, pb.x, pb.y - (hvP ? 2 : 0), pb.w, pb.h, 14, hvP ? '#24315a' : '#1a2440', '#ff5fa2', 2);
    tx(g, `LV ${M.lvl}`, pb.x + 46, pb.y + 25, d(30), '#ff5fa2'); tx(g, passTitle(), pb.x + 90, pb.y + 17, f(12, 900), '#ffd0e8', 'left');
    rr(g, pb.x + 90, pb.y + 28, 380, 12, 6, '#0c1222'); rr(g, pb.x + 90, pb.y + 28, Math.max(12, 380 * M.xp / need), 12, 6, '#ff5fa2');
    tx(g, `${M.xp}/${need} XP`, pb.x + 470, pb.y + 17, f(12, 900), '#cfd8e0', 'right'); tx(g, 'LEGEND PASS ▶', pb.x + pb.w - 16, pb.y + 25, d(20), '#ffd0e8', 'right');
    // the free daily pack and the album
    const ready = packReady(), kb = { x: 94, y: 556, w: 252, h: 62 }; B.pack = kb;
    if (ready) { g.save(); g.shadowColor = '#ffd23f'; g.shadowBlur = 20 + Math.sin(t * 5) * 12; }
    rr(g, kb.x, kb.y - (hover === 'pack' ? 2 : 0), kb.w, kb.h, 14, ready ? '#ffd23f' : '#161e34', ready ? '#fff' : 'rgba(255,255,255,.12)', 2); if (ready) g.restore();
    tx(g, ready ? '🎁 DAILY PACK' : '🎁 PACK OPENED', kb.x + kb.w / 2, kb.y + 24, d(28), ready ? '#141414' : '#5a6a8a'); tx(g, ready ? 'Free! Tap to open' : 'Come back tomorrow', kb.x + kb.w / 2, kb.y + 47, f(13, 800), ready ? '#3a2a00' : '#5a6a8a');
    const ab = { x: 94, y: 626, w: 252, h: 50 }; B.album = ab; rr(g, ab.x, ab.y - (hover === 'album' ? 2 : 0), ab.w, ab.h, 14, '#1f1430', '#c58cff', 2); tx(g, `📖 LEGENDS ALBUM  ${albumAll()}/40`, ab.x + ab.w / 2, ab.y + 26, d(24), '#e6c8ff');
    const spS = SPORTS[spotlight()]; rr(g, 1030, 96, 220, 44, 12, spS.c + '33', spS.c, 2); tx(g, `★ ${spS.name} WEEK`, 1140, 111, d(22), spS.c); tx(g, '1.5× XP · 2× Legend odds', 1140, 130, f(11, 800), '#cfd8e0');
    panel(g, 1030, 150, 220, 452, 'rgba(255,255,255,.12)', 16);
    tx(g, 'QUESTS', 1140, 182, d(28), '#ffb02e'); tx(g, `${Q.done.length}/3 today`, 1140, 206, f(14), '#9fb0d0');
    Q.list.forEach((k, i) => { const done = Q.done.includes(k), y = 230 + i * 74; rr(g, 1044, y, 192, 62, 10, done ? '#1f4a34' : '#1a2238'); tx(g, done ? '✓' : '○', 1062, y + 31, f(22, 900), done ? '#3ddc84' : '#9fb0d0'); g.font = f(14); wrap(g, (QUESTS.find(q => q[0] === k) || ['', ''])[1], 1078, y + 22, 148, 17, done ? '#bff5d6' : '#eef1f8'); });
    tx(g, 'BEST LEGACY', 1140, 478, d(22), '#ffb02e'); Object.keys(SPORTS).forEach((k, i) => tx(g, `${SPORTS[k].name}  ${L.best[k] || '-'}`, 1140, 504 + i * 20, f(13), '#eef1f8'));
    tx(g, 'Every player and team here is made up. Arena legends are made by real players.', 680, 692, f(13, 700), '#5a6a8a');
  }

  /* ---------- the creator ---------- */
  let nameEl = null;
  function nameInput(show) {
    if (!show) { if (nameEl) { nameEl.remove(); nameEl = null; } return; }
    const cv = document.querySelector('canvas'); if (!cv) return;
    if (!nameEl) {
      nameEl = document.createElement('input'); nameEl.maxLength = 18; nameEl.autocomplete = 'off'; nameEl.spellcheck = false; nameEl.setAttribute('aria-label', 'Your legend\'s name');
      Object.assign(nameEl.style, { position: 'fixed', zIndex: 5, background: '#0e1428', color: '#fff', border: '2px solid #ffb02e', borderRadius: '10px', textAlign: 'center', fontFamily: FD, letterSpacing: '.04em', outline: 'none', padding: '0' });
      nameEl.value = build.name; nameEl.addEventListener('input', () => { build.name = nameEl.value.replace(/[^A-Za-z0-9 .'-]/g, '').slice(0, 18); }); nameEl.addEventListener('keydown', e => e.stopPropagation());
      document.body.appendChild(nameEl);
    }
    const r = cv.getBoundingClientRect(), sc = r.width / (K.view.x1 - K.view.x0), X = gx => r.left + (gx - K.view.x0) * sc, Y = gy => r.top + (gy - K.view.y0) * sc;
    Object.assign(nameEl.style, { left: X(560) + 'px', top: Y(96) + 'px', width: 440 * sc + 'px', height: 50 * sc + 'px', fontSize: 34 * sc + 'px' });
  }
  const swatch = (g, k, x, y, col, on, r = 19) => { B[k] = { x: x - r, y: y - r, w: r * 2, h: r * 2 }; g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = on ? '#fff' : hover === k ? '#ffd23f' : 'rgba(0,0,0,.4)'; g.lineWidth = on ? 4 : 2; g.stroke(); };
  function drawLook(g) {
    const S = SPORTS[sport], L = build.look;
    tx(g, 'CREATE YOUR LEGEND', 640, 44, d(44), '#ffb02e');
    // the sport
    Object.keys(SPORTS).forEach((k, i) => { const Sk = SPORTS[k], b = { x: 40 + i * 98, y: 90, w: 90, h: 40 }, on = sport === k; B['csp' + k] = b; rr(g, b.x, b.y, b.w, b.h, 10, on ? Sk.c : '#1a2238', on ? '#fff' : 'rgba(255,255,255,.12)', 2); tx(g, Sk.name, b.x + b.w / 2, b.y + 21, d(20), on ? '#141414' : '#eef1f8'); });
    // the athlete, big
    panel(g, 40, 146, 482, 470, TEAM[L.c1], 18);
    g.save(); g.beginPath(); g.roundRect(40, 146, 482, 470, 18); g.clip(); g.fillStyle = TEAM[L.c1] + '33'; g.beginPath(); g.arc(281, 360, 190, 0, TAU); g.fill(); athlete(g, sport, 275, 370, 2.15, L); g.restore();
    tx(g, (build.name || 'NO NAME').toUpperCase(), 281, 590, d(34), '#fff');
    tx(g, 'NAME', 560, 80, f(14, 900), '#9fb0d0', 'left'); if (!nameEl) { rr(g, 560, 96, 440, 50, 10, '#0e1428', '#ffb02e', 2); tx(g, (build.name || '').toUpperCase(), 780, 122, d(34), '#fff'); } B.dice = { x: 1012, y: 96, w: 60, h: 50 }; rr(g, 1012, 96, 60, 50, 10, '#1f2a46', hover === 'dice' ? '#ffd23f' : 'rgba(255,255,255,.15)', 2); tx(g, '🎲', 1042, 122, '26px system-ui', '#fff');
    const row = (label, y) => tx(g, label, 560, y, f(14, 900), '#9fb0d0', 'left');
    row('SKIN', 178); SKIN.forEach((c, i) => swatch(g, 'skin' + i, 660 + i * 50, 178, c, L.skin === i));
    row('HAIR', 236); HAIRS.forEach((n, i) => { const b = { x: 640 + (i % 4) * 106, y: 214 + Math.floor(i / 4) * 44, w: 98, h: 36 }; B['hair' + i] = b; rr(g, b.x, b.y, b.w, b.h, 9, L.hair === i ? '#ffb02e' : '#1a2238', hover === 'hair' + i ? '#ffd23f' : 'rgba(255,255,255,.12)', 2); tx(g, n, b.x + b.w / 2, b.y + 19, d(20), L.hair === i ? '#141414' : '#eef1f8'); });
    row('HAIR COLOUR', 330); HAIRC.forEach((c, i) => swatch(g, 'hc' + i, 720 + i * 50, 330, c, L.hc === i));
    const px = i => i < 6 ? 700 + i * 44 : 972 + (i - 6) * 44;
    row('TEAM COLOUR', 386); TEAM.forEach((c, i) => swatch(g, 'c1' + i, px(i), 386, c, L.c1 === i, 17));
    row('TRIM', 432); TEAM.forEach((c, i) => swatch(g, 'c2' + i, px(i), 432, c, L.c2 === i, 17));
    row('NUMBER', 488); B.numDn = { x: 680, y: 466, w: 48, h: 44 }; B.numUp = { x: 820, y: 466, w: 48, h: 44 }; rr(g, 680, 466, 48, 44, 10, '#1f2a46'); rr(g, 820, 466, 48, 44, 10, '#1f2a46'); tx(g, '−', 704, 488, d(32), '#fff'); tx(g, '+', 844, 488, d(32), '#fff'); tx(g, '#' + L.num, 774, 490, d(40), '#ffd23f');
    row('BUILD', 548); BUILDS.forEach((n, i) => { const b = { x: 660 + i * 140, y: 526, w: 130, h: 44 }; B['bld' + i] = b; rr(g, b.x, b.y, b.w, b.h, 10, L.build === i ? '#ffb02e' : '#1a2238', hover === 'bld' + i ? '#ffd23f' : 'rgba(255,255,255,.12)', 2); tx(g, n, b.x + b.w / 2, b.y + 23, d(24), L.build === i ? '#141414' : '#eef1f8'); });
    const bt = L.build === 0 ? `+3 ${S.at[S.lean[0]]} & ${S.at[S.lean[1]]}, -2 ${S.at[S.power[0]]} & ${S.at[S.power[1]]}` : L.build === 2 ? `+3 ${S.at[S.power[0]]} & ${S.at[S.power[1]]}, -2 ${S.at[S.lean[0]]} & ${S.at[S.lean[1]]}` : `+1 ${S.at[S.lean[0]]} & ${S.at[S.power[0]]}: balanced`;
    tx(g, bt, 900, 590, f(14, 800), '#cfd8e0');
    button(g, 'tolook2', { x: 900, y: 620, w: 340, h: 76 }, 'NEXT: THE DRAFT ▶', '#ffd23f', null);
    button(g, 'home', { x: 40, y: 636, w: 160, h: 60 }, 'BACK', '#1f2a46', null, '#eef1f8');
  }
  function drawDraft(g) {
    const S = SPORTS[sport], AT = atOf(sport), ch = chem(build.slots), p0 = build.pro, hide = p0 && p0.mystery && !p0.seen;
    tx(g, `${daily ? 'DAILY · ' : build.vs ? 'DRAFT VS CPU · ' : ''}DRAFT ${build.name.toUpperCase()}'S RATINGS`, 640, 36, d(36), S.c);
    AT.forEach((a, i) => {
      const s = build.slots[i], xf = i >= 6, b = { x: 40, y: 64 + i * 66 + (xf ? 10 : 0), w: 360, h: 58 }, can = p0 && !s; B['slot' + i] = b;
      if (i === 6) tx(g, 'X-FACTOR', 220, b.y - 8, f(11, 900), '#7dfcff');
      rr(g, b.x, b.y, b.w, b.h, 12, s ? (xf ? '#132a36' : '#1f2a46') : can ? (hover === 'slot' + i ? '#3a4a20' : '#26301e') : '#161e34', can ? (hover === 'slot' + i ? '#ffd23f' : 'rgba(255,210,63,.5)') : xf ? 'rgba(125,252,255,.25)' : 'rgba(255,255,255,.1)', 2);
      tx(g, a.toUpperCase(), b.x + 18, b.y + 20, d(23), xf ? '#bff8ff' : '#eef1f8', 'left');
      const pop = build.revealM && build.revealM.i === i ? Math.max(0, 1 - (t - build.revealM.t0) / .6) : 0;
      if (s) { tx(g, (ch[i] ? `⚡+${ch[i]} ${s.club} · ` : 'from ') + s.who, b.x + 18, b.y + 43, f(12, 800), ch[i] ? '#7dfcff' : '#9fb0d0', 'left'); g.save(); g.translate(b.x + b.w - 44, b.y + 30); g.scale(1 + pop * .8, 1 + pop * .8); tx(g, String(Math.min(MAXR, s.v + ch[i])), 0, 0, d(40), ratingC(s.v + ch[i])); g.restore(); }
      else if (can) { tx(g, hide ? 'tap to take ?' : `tap to take ${p0.r[i]}`, b.x + 18, b.y + 43, f(12, 800), '#ffd23f', 'left'); tx(g, hide ? '?' : String(p0.r[i]), b.x + b.w - 44, b.y + 30, d(40), 'rgba(255,255,255,.35)'); }
      else tx(g, xf ? (i === 6 ? 'big moments and the finals' : 'longer career, fewer injuries') : 'empty', b.x + 18, b.y + 43, f(12, 700), '#5a6a8a', 'left');
    });
    const cx0 = 430, cw = 810, cy = 64, ch0 = 516, px = cx0 + cw / 2, hot = build.hot >= 2;
    panel(g, cx0, cy, cw, ch0, hot ? `hsl(${(t * 160) % 360},100%,62%)` : S.c, 18);
    if (hot) tx(g, `🔥 HOT STREAK ×${build.hot} · 2× LUCK`, px, cy - 12, f(14, 900), '#ffb02e');
    if (build.luck > 1 || (reel && reel.L > 1)) { const L = reel ? reel.L : build.luck; rr(g, cx0 + cw - 190, cy + 14, 170, 40, 20, '#0d2a33', `hsl(${(t * 240) % 360},100%,70%)`, 3); tx(g, `🍀 ${L}× LUCK`, cx0 + cw - 105, cy + 35, d(28), '#7dfcff'); }
    if (reel) {
      const RH = 74, pos = reelPos(reel), yc = cy + 270, landed = reel.t >= reel.end, top = yc - RH * 2.5, fast = reel.t > reel.A && reel.t < reel.A + reel.Tc + reel.Td * .3;
      tx(g, landed ? (reel.pro.luck ? 'LUCK!' : 'LOCKED IN') : reel.don ? 'DOUBLE OR NOTHING...' : 'SPINNING...', px, cy + 40, d(34), landed ? '#fff' : reel.don ? '#ff9a3d' : '#ffd23f');
      g.save(); g.beginPath(); g.rect(cx0 + 12, top, cw - 24, RH * 5); g.clip();
      g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(cx0 + 12, top, cw - 24, RH * 5);
      for (let j = Math.max(0, Math.floor(pos) - 3); j <= Math.min(reel.names.length - 1, Math.floor(pos) + 3); j++) {
        const it = reel.names[j], y = yc + (j - pos) * RH, dist = Math.abs(y - yc) / RH, mid = dist < .5, win = it.win && landed;
        g.globalAlpha = Math.max(.2, 1 - dist * .32);
        rr(g, cx0 + 60, y - RH / 2 + 5, cw - 120, RH - 10, 12, win ? 'rgba(255,210,63,.22)' : it.luck || it.fake ? 'rgba(20,70,80,.9)' : 'rgba(31,42,70,.85)');
        g.fillStyle = it.luck || it.fake ? `hsl(${(t * 300 + j * 40) % 360},100%,65%)` : it.c; g.fillRect(cx0 + 60, y - RH / 2 + 5, 10, RH - 10); g.fillRect(cx0 + cw - 70, y - RH / 2 + 5, 10, RH - 10);
        const label = (it.luck || it.fake ? '🍀 ' : '') + it.n.toUpperCase();
        if (fast) { g.globalAlpha *= .55; tx(g, label, px, y - 7, d(mid ? 42 : 34), '#eef1f8'); g.globalAlpha /= .55; }
        tx(g, label, px, y, d(mid ? 42 : 34), win ? '#ffd23f' : it.luck || it.fake ? '#bff8ff' : mid ? '#fff' : '#b8c4dc');
      }
      g.globalAlpha = 1;
      const fade = g.createLinearGradient(0, top, 0, top + RH * 5); fade.addColorStop(0, '#121a2e'); fade.addColorStop(.28, 'rgba(18,26,46,0)'); fade.addColorStop(.72, 'rgba(18,26,46,0)'); fade.addColorStop(1, '#121a2e'); g.fillStyle = fade; g.fillRect(cx0 + 12, top, cw - 24, RH * 5); g.restore();
      const glow = landed ? 1 - Math.min(1, (reel.t - reel.end) / .5) : 0;
      rr(g, cx0 + 44, yc - RH / 2, cw - 88, RH, 14, null, landed ? `rgba(255,255,255,${.6 + glow * .4})` : '#ffd23f', 4 + glow * 4);
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(cx0 + 22, yc - 16); g.lineTo(cx0 + 42, yc); g.lineTo(cx0 + 22, yc + 16); g.fill(); g.beginPath(); g.moveTo(cx0 + cw - 22, yc - 16); g.lineTo(cx0 + cw - 42, yc); g.lineTo(cx0 + cw - 22, yc + 16); g.fill();
      if (nudgeOpen(reel)) { const k = .6 + Math.sin(t * 16) * .4; g.globalAlpha = k; tx(g, '▼ TAP TO NUDGE ▼', px, cy + ch0 - 34, d(30), '#7dfcff'); g.globalAlpha = 1; }
      else if (!landed) tx(g, reel.nudged ? 'nudged!' : 'tap to fast-forward', px, cy + ch0 - 34, f(15, 700), reel.nudged ? '#7dfcff' : '#5a6a8a');
      // the rarity stamp: slams onto the reel the moment it locks in
      if (landed && !reel.pro.luck) { const e = reel.t - reel.end, k = clamp(e / .16, 0, 1), [rn, rc] = rarity(reel.pro); g.save(); g.translate(px, yc + 76); g.rotate(-.06); g.scale(2.4 - 1.4 * k, 2.4 - 1.4 * k); g.globalAlpha = k; rr(g, -150, -26, 300, 52, 12, '#0c1226', rc === '#ffffff' ? `hsl(${(t * 240) % 360},100%,70%)` : rc, 5); tx(g, rn, 0, 2, d(36), rc === '#ffffff' ? `hsl(${(t * 240) % 360},100%,75%)` : rc); g.restore(); if (e < .12) { g.fillStyle = `rgba(255,255,255,${(.25 * (1 - e / .12)).toFixed(2)})`; g.fillRect(cx0, cy, cw, ch0); } }
    } else if (!p0 && !build.slots.every(Boolean)) {
      g.save(); g.globalAlpha = .18; athlete(g, sport, px, cy + 300, 1.7, build.look); g.restore();
      const filled = build.slots.filter(Boolean).length, waiting = build.autoSpin && t < build.autoSpin;
      tx(g, `PICK ${filled + 1} OF ${NS}`, px, cy + 70, d(34), '#9fb0d0'); tx(g, waiting ? 'LUCK KICKS IN. SPINNING AGAIN...' : 'Spin the reel to land on a pro.', px, cy + 112, f(18, 800), waiting ? '#7dfcff' : '#cfd8e0');
      if (!waiting) button(g, 'spin', { x: px - 190, y: cy + 160, w: 380, h: 130 }, build.luck > 1 ? `SPIN · ${build.luck}× LUCK` : 'SPIN', build.luck > 1 ? '#7dfcff' : '#ffd23f', 'Space / tap');
      tx(g, 'Tap as the reel slows to NUDGE it on one name. Same-club pros give ⚡ chemistry.', px, cy + 330, f(15, 700), '#9fb0d0');
      if (special()) { const m = SAVE().luckM || 0; tx(g, m >= 25 ? '🍀 LUCK METER FULL: next spin is a LUCK tile!' : `🍀 LUCK METER ${m}/25`, px, cy + 380, f(15, 900), m >= 25 ? '#7dfcff' : '#5a8a9a'); rr(g, px - 160, cy + 398, 320, 12, 6, '#1f2a46'); rr(g, px - 160, cy + 398, 320 * m / 25, 12, 6, '#7dfcff'); }
    } else if (p0) {
      const p = p0, lx = cx0 + 170;
      g.save(); g.beginPath(); g.roundRect(cx0 + 20, cy + 20, 300, ch0 - 40, 14); g.clip(); g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(cx0 + 20, cy + 20, 300, ch0 - 40); athlete(g, sport, lx, cy + 220, 1.35, S.c, { noAcc: true }); g.restore();
      const [rn, rc] = rarity(p), sk = build.stampT ? clamp((t - build.stampT) / .2, 0, 1) : 1, rainbow = rc === '#ffffff' ? `hsl(${(t * 240) % 360},100%,70%)` : rc;
      g.save(); g.translate(lx, cy + 48); g.scale(1.8 - .8 * sk, 1.8 - .8 * sk); rr(g, -95, -18, 190, 36, 18, rainbow); tx(g, rn, 0, 1, d(25), '#141414'); g.restore();
      if (p.luckWas) tx(g, `🍀 from a ${p.luckWas}× LUCK spin`, lx, cy + 82, f(13, 900), '#7dfcff');
      if (p.donWin) tx(g, 'DOUBLED: +2 EVERYWHERE', lx, cy + 82 + (p.luckWas ? 18 : 0), f(13, 900), '#3ddc84'); else if (p.don) tx(g, 'NOTHING... STUCK WITH IT', lx, cy + 82 + (p.luckWas ? 18 : 0), f(13, 900), '#ff8a8a');
      tx(g, p.name.toUpperCase(), lx, cy + 396, d(34), '#fff');
      const same = build.slots.filter(s => s && s.club === p.club).length; tx(g, `${p.club} · ${p.year}`, lx, cy + 426, f(15, 700), same ? '#7dfcff' : '#9fb0d0'); if (same) tx(g, `⚡ club chemistry with ${same} of yours`, lx, cy + 448, f(13, 900), '#7dfcff');
      if (p.twin) tx(g, p.twinUsed ? 'TWIN: one more slot!' : 'TWIN: fill TWO slots', lx, cy + 470, f(14, 900), '#3ddc84'); if (p.wild) tx(g, 'WILD: the same rating anywhere', lx, cy + 470, f(14, 900), '#ff9a3d');
      const rx = cx0 + 350; tx(g, hide ? 'RATINGS HIDDEN UNTIL YOU PICK' : 'THIS PRO\'S RATINGS', rx, cy + 40, d(24), hide ? '#7dfcff' : '#ffb02e', 'left');
      AT.forEach((a, i) => { const y = cy + 82 + i * 46 + (i >= 6 ? 8 : 0), free = !build.slots[i], v = p.r[i]; tx(g, a, rx, y - 10, f(16, 800), free ? (i >= 6 ? '#bff8ff' : '#eef1f8') : '#5a6a8a', 'left'); rr(g, rx, y + 4, 330, 12, 6, '#1f2a46');
        if (hide) { rr(g, rx, y + 4, 330 * (.3 + .4 * (.5 + .5 * Math.sin(t * 3 + i))), 12, 6, '#2a5a66'); tx(g, free ? '?' : 'taken', rx + 420, y + 2, d(free ? 34 : 20), free ? '#7dfcff' : '#5a6a8a', 'right'); }
        else { rr(g, rx, y + 4, 330 * Math.min(1, v / 100), 12, 6, free ? ratingC(v) : '#3a4660'); tx(g, free ? String(v) : 'taken', rx + 420, y + 2, d(free ? 34 : 20), free ? ratingC(v) : '#5a6a8a', 'right'); } });
      tx(g, '◀  Tap an empty slot to draft one of these', px + 140, cy + ch0 - 22, f(15, 800), '#ffd23f');
    } else if (mode === 'ready') {
      g.save(); g.beginPath(); g.roundRect(cx0 + 20, cy + 20, cw - 40, ch0 - 40, 14); g.clip(); athlete(g, sport, px - 200, cy + 230, 1.6, build.look); g.restore();
      tx(g, 'DRAFT DONE', px + 150, cy + 150, d(40), '#9fb0d0'); tx(g, build.name.toUpperCase(), px + 150, cy + 210, d(54), '#fff');
      tx(g, String(ovr()), px + 150, cy + 300, d(130), ratingC(ovr())); tx(g, 'OVERALL', px + 150, cy + 380, d(30), '#9fb0d0');
    }
    panel(g, 40, 612, 360, 92, 'rgba(255,255,255,.1)', 14);
    tx(g, 'OVERALL', 64, 640, d(24), '#9fb0d0', 'left'); const filled = build.slots.filter(Boolean).length;
    tx(g, filled ? String(ovr()) : '--', 380, 656, d(64), filled ? ratingC(ovr()) : '#5a6a8a', 'right'); tx(g, `${filled}/${NS} slots${filled ? (ovr() >= 99 ? (ovr() >= MAXR ? ' · BEYOND: MAXED OUT' : ` · ${MAXR - ovr()} to BEYOND (105)`) : ` · ${99 - ovr()} to the GOAT (99)`) : ''}`, 64, 676, f(15), '#9fb0d0', 'left');
    if (build.vs) { const V = build.vs; rr(g, 1056, 590, 168, 96, 14, '#2a1430', '#ff5fa2', 2); tx(g, 'CPU RIVAL', 1140, 610, d(22), '#ff5fa2'); tx(g, String(cpuOvr()), 1140, 644, d(40), '#fff'); tx(g, `${V.cpu.filter(Boolean).length}/${NS} · clock ${p0 && mode === 'create' ? Math.ceil(Math.max(0, V.clock)) : '-'}`, 1140, 672, f(13), '#ffb0d8'); }
    if (mode === 'create' && !build.vs && !daily) { const M = META(), canG = M.tok.gold > 0 && !p0 && !reel && !build.gold && !build.slots.every(Boolean);
      button(g, 'tokgold', { x: 1060, y: 598, w: 180, h: 48 }, build.gold ? 'GOLDEN SPIN ON' : `GOLDEN SPIN ×${M.tok.gold}`, build.gold ? '#ffd23f' : canG ? '#3a3010' : '#141a2a', null, build.gold ? '#141414' : canG ? '#ffd23f' : '#5a6a8a');
      button(g, 'tokreroll', { x: 1060, y: 652, w: 180, h: 48 }, `+1 REROLL ×${M.tok.reroll}`, M.tok.reroll > 0 ? '#10303a' : '#141a2a', null, M.tok.reroll > 0 ? '#29e0ff' : '#5a6a8a');
      if (scoutN()) { const can = !p0 && !reel && build.luck <= 1 && !build.slots.every(Boolean); button(g, 'scout', { x: 1060, y: 544, w: 180, h: 48 }, `🔍 SCOUT ${scoutBest()}× (${scoutN()})`, can ? '#0e3a2a' : '#141a2a', null, can ? '#3ddc84' : '#5a6a8a'); } }
    if (mode === 'create') {
      const canD = p0 && !p0.don && special() && !p0.twinUsed && !hide && !reel;
      if (canD) { button(g, 'reroll', { x: 420, y: 608, w: 300, h: 80 }, `REROLL (${build.rerolls})`, build.rerolls ? '#1f2a46' : '#141a2a', 'Skip this pro', build.rerolls ? '#eef1f8' : '#5a6a8a');
        button(g, 'don', { x: 732, y: 608, w: 316, h: 80 }, 'DOUBLE OR NOTHING', '#ff9a3d', 'Same tier or better: +2 all', '#141414'); }
      else button(g, 'reroll', { x: 625, y: 606, w: 420, h: 84 }, `REROLL  (${build.rerolls} left)`, build.rerolls && p0 ? '#1f2a46' : '#141a2a', 'Skip this pro, spin again', build.rerolls && p0 ? '#eef1f8' : '#5a6a8a');
    }
    else if (build.vs) { const me2 = ovr(), cp = cpuOvr(); button(g, 'vsdone', { x: 625, y: 596, w: 420, h: 104 }, me2 > cp ? 'YOU WIN!' : me2 === cp ? 'TIE' : 'CPU WINS', me2 > cp ? '#3ddc84' : me2 === cp ? '#cfd8e0' : '#ff5f6a', `${me2} vs ${cp} overall · tap to finish`); }
    if (build.luckFx && t - build.luckFx.t0 < 1.3) drawLuckFx(g);
    if (build.donFx && t - build.donFx.t0 < 1.4) { const e = t - build.donFx.t0, k = clamp(e / .15, 0, 1), a = e > 1 ? (1.4 - e) / .4 : 1; g.save(); g.globalAlpha = a; g.translate(835, 330); g.scale(2 - k, 2 - k); g.rotate(-.08); tx(g, build.donFx.win ? 'DOUBLE!' : 'NOTHING!', 0, 0, d(110), build.donFx.win ? '#3ddc84' : '#ff5f6a'); g.restore(); }
  }
  // a LUCK tile: the multiplier punches onto the screen, bigger and wilder the higher the chain goes
  function drawLuckFx(g) {
    const P = build.luckFx, e = t - P.t0, lv = Math.log2(P.L), a = e < .1 ? e / .1 : e > 1 ? (1.3 - e) / .3 : 1, v = K.view, hue = h => `hsl(${(t * (120 + lv * 60) + h) % 360},100%,70%)`;
    g.save(); g.globalAlpha = a * Math.min(.85, .35 + lv * .08); g.fillStyle = '#04121a'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); g.restore();
    g.save(); g.globalAlpha = a; g.translate(640, 330);
    for (let i = 0; i < 3; i++) { const rr0 = ((e * 600 + i * 160) % 480); g.strokeStyle = hue(i * 90); g.globalAlpha = a * (1 - rr0 / 480) * .7; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, rr0, 0, TAU); g.stroke(); }
    g.globalAlpha = a; const sc = (1 + Math.max(0, .35 - e) * 3) * (1 + Math.min(.6, lv * .07)); g.scale(sc, sc); g.rotate(Math.sin(t * 20) * .02 * lv);
    tx(g, `${P.L}×`, 0, -30, d(150), hue(0)); tx(g, 'LUCK!', 0, 70, d(64), '#fff');
    tx(g, P.L >= 32 ? 'THIS IS GETTING RIDICULOUS' : P.L >= 8 ? 'THE CHAIN KEEPS GOING!' : 'SPINNING AGAIN...', 0, 120, f(20, 900), '#bff8ff');
    g.restore();
  }
  function drawTrait(g) {
    const S = SPORTS[sport];
    tx(g, 'CHOOSE A SIGNATURE TRAIT', 640, 46, d(48), '#ffb02e'); tx(g, 'One thing that makes ' + build.name + ' different. It lasts the whole career.', 640, 86, f(19, 700), '#9fb0d0');
    TRAITS.forEach((tr, i) => {
      const b = { x: 70 + (i % 3) * 386, y: 120 + Math.floor(i / 3) * 210, w: 366, h: 190 }, on = build.trait === tr.k, hv = hover === 'tr' + i; B['tr' + i] = b;
      rr(g, b.x, b.y - (hv ? 3 : 0), b.w, b.h, 18, on ? '#2a3a20' : hv ? '#24315a' : '#1a2440', on ? '#ffd23f' : S.c, on ? 5 : 2);
      tx(g, tr.ic, b.x + 52, b.y + 60, '46px system-ui', '#fff'); tx(g, tr.n, b.x + 100, b.y + 56, d(38), '#fff', 'left');
      g.font = f(17, 700); wrap(g, tr.d, b.x + 30, b.y + 116, b.w - 60, 24, '#cfd8e0');
    });
    button(g, 'card', { x: 440, y: 560, w: 400, h: 90 }, build.trait ? 'REVEAL YOUR CARD ▶' : 'PICK A TRAIT FIRST', build.trait ? '#ffd23f' : '#2a2a3e', null, build.trait ? '#141414' : '#7a8aa8');
  }
  // a 98 or a 99 off the reel: the whole screen celebrates
  function drawPullFx(g) {
    const P = build.pullFx, e = t - P.t0, a = e < .15 ? e / .15 : e > 2 ? Math.max(0, (2.6 - e) / .6) : 1, v = K.view, hue = h => `hsl(${(t * 200 + h) % 360},100%,68%)`;
    if (e < .3) { g.fillStyle = `rgba(255,255,255,${((.3 - e) / .3 * .9).toFixed(2)})`; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    g.save(); g.globalAlpha = a * .92; g.fillStyle = 'rgba(8,10,24,.8)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.translate(640, 330); g.rotate(t * .5); for (let i = 0; i < 24; i++) { g.rotate(TAU / 24); g.fillStyle = P.legend ? (i % 2 ? '#c58cff' : '#f0d0ff') : P.goat ? hue(i * 15) : (i % 2 ? '#ffd23f' : '#fff4b0'); g.globalAlpha = a * .22; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -900); g.lineTo(26, -900); g.fill(); } g.restore();
    g.save(); g.globalAlpha = a; const sc = 1 + Math.max(0, .5 - e) * 1.6; g.translate(640, 300); g.scale(sc, sc);
    if (P.legend) { tx(g, 'LEGEND CARD', 0, -10, d(104), '#c58cff', 'center', 10); tx(g, `"${P.legend.nick.toUpperCase()}"  ${P.legend.name.toUpperCase()}`, 0, 70, d(40), '#fff', 'center', 6); tx(g, P.first ? 'NEW! ADDED TO YOUR LEGENDS ALBUM' : 'DUPLICATE · +20 XP', 0, 116, f(22, 900), P.first ? '#ffd23f' : '#cfd8e0', 'center'); }
    else {
      const big = P.goat ? 'GOAT PULL' : P.rn && P.rn !== 'ICON PULL' ? P.rn : 'ICON PULL', top = P.pro ? Math.max(...P.pro.r) : P.goat ? 99 : 98;
      tx(g, big, 0, 0, d(110), P.goat ? hue(0) : '#ffd23f', 'center', 10);
      tx(g, P.luck >= 8 ? `${P.luck}× LUCK PAID OFF · TOP RATING ${top}` : P.goat ? '99 · ONCE IN A LIFETIME' : '98 · ONE IN THIRTY-FIVE', 0, 84, d(34), '#fff', 'center', 6);
      if (P.pro) { const ek = clamp((e - .5) / .5, 0, 1); g.globalAlpha = a * ek; tx(g, P.pro.name.toUpperCase(), 0, 140 + (1 - ek) * 30, d(46), hue(120)); g.globalAlpha = a; }
    }
    g.restore();
    // shockwaves and rising sparks for the rarest pulls
    g.save(); g.globalAlpha = a; g.translate(640, 300);
    for (let i = 0; i < 4; i++) { const rr0 = (e * 520 + i * 130) % 620; g.strokeStyle = P.legend ? '#c58cff' : hue(i * 70); g.globalAlpha = a * (1 - rr0 / 620) * .6; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, rr0, 0, TAU); g.stroke(); }
    for (let i = 0; i < 26; i++) { const k = (e * .7 + i / 26) % 1, x = Math.sin(i * 12.9) * 560, y = 320 - k * 760; g.globalAlpha = a * Math.sin(k * Math.PI); g.fillStyle = P.legend ? '#f0d0ff' : hue(i * 30); g.beginPath(); g.arc(x, y, 3 + (i % 3) * 2, 0, TAU); g.fill(); }
    g.restore();
  }
  function drawCardReveal(g) {
    const e = t - (build.revealT || 0), rec = { name: build.name, sport, look: build.look, r: finalRatings(), O: ovr(), trait: build.trait, tier: '', acc: K.save.skin || 0 }, q = qualOf(rec.O), Q = QUAL[q], flip = 1.1, k = e >= flip + .9 ? 1 : 0;
    tx(g, e < flip ? 'OPENING YOUR CARD...' : 'MEET YOUR LEGEND', 640, 46, d(52), q === 'icon' ? `hsl(${(t * 120) % 360},100%,70%)` : Q[1]);
    // light rays behind the card, growing as it spins
    g.save(); g.translate(400, 370); g.rotate(t * .4); const ra = Math.min(1, e / flip); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.fillStyle = q === 'icon' ? `hsla(${(t * 90 + i * 20) % 360},100%,70%,${(.1 + .12 * ra).toFixed(2)})` : Q[1] + (ra > .5 ? '33' : '1a'); g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -600); g.lineTo(30, -600); g.fill(); } g.restore();
    if (e < flip) {   // face down, spinning faster and glowing hotter
      const sp = e * e * 9, sx = Math.cos(sp), s0 = .55 + .45 * (e / flip); g.save(); g.translate(400, 370); g.scale(Math.abs(sx) * s0 * 1.15, s0 * 1.15);
      g.shadowColor = Q[1] === '#ffffff' ? '#ff5fa2' : Q[1]; g.shadowBlur = 20 + 50 * (e / flip); g.fillStyle = frameGrad(g, q, 280, 400); g.beginPath(); g.roundRect(-140, -200, 280, 400, 22); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#0c1226'; g.beginPath(); g.roundRect(-131, -191, 262, 382, 15); g.fill(); tx(g, 'L', 0, -10, d(160), Q[1]); tx(g, 'LEGEND MAKER', 0, 120, d(22), Q[1]); g.restore();
    } else {
      const fe = Math.min(1, (e - flip) / .25); g.save(); g.translate(400, 370); g.scale((.6 + .4 * fe) * 1.15, 1.15); card(g, rec, 0, 0, 1, { glow: q === 'icon' ? '#ff5fa2' : Q[1] }); g.restore();
      if (e < flip + .35) { g.fillStyle = `rgba(255,255,255,${(1 - (e - flip) / .35).toFixed(2)})`; g.fillRect(K.view.x0, K.view.y0, K.view.x1 - K.view.x0, K.view.y1 - K.view.y0); }
    }
    if (e >= flip) {   // the overall counts up, then the tier slams down
      const cnt = Math.round(lp(40, rec.O, Math.min(1, (e - flip) / .8))), sl = clamp((e - flip - .9) / .18, 0, 1);
      tx(g, String(cnt), 870, 312, d(130), ratingC(cnt)); tx(g, 'OVERALL', 870, 386, d(28), '#9fb0d0');
      if (sl > 0) { g.save(); g.translate(870, 112); g.scale(2.2 - 1.2 * sl, 2.2 - 1.2 * sl); g.globalAlpha = sl; g.fillStyle = frameGrad(g, q, 300, 50); g.beginPath(); g.roundRect(-150, -26, 300, 52, 26); g.fill(); tx(g, Q[3] + ' CARD', 0, 2, d(30), '#141414'); g.restore(); }
    }
    if (k >= 1) {
      tx(g, build.name.toUpperCase(), 870, 172, d(build.name.length > 14 ? 40 : 50), '#fff'); tx(g, `${SPORTS[sport].role} · #${build.look.num} · ${BUILDS[build.look.build].toLowerCase()} build`, 870, 206, f(17, 800), '#9fb0d0');
      const tr = traitOf(build.trait); tx(g, `${tr.ic} ${tr.n}`, 870, 428, d(30), '#ffd23f');
      button(g, 'sim', { x: 690, y: 470, w: 360, h: 100 }, 'START CAREER ▶', '#ffd23f', 'Rookie year, age 21');
      button(g, 'relook', { x: 690, y: 590, w: 172, h: 60 }, 'EDIT LOOK', '#1f2a46', null, '#eef1f8');
      button(g, 'home', { x: 878, y: 590, w: 172, h: 60 }, 'MENU', '#1f2a46', null, '#eef1f8');
    }
  }


  /* ---------- the career screen ---------- */
  function drawCareer(g) {
    const S = SPORTS[sport], c = career;
    tx(g, c.name.toUpperCase(), 640, 34, d(44), '#fff');
    tx(g, `${S.role} · age ${c.age} · ${c.O} overall${c.O !== c.O0 ? ` (built ${c.O0})` : ''} · ${c.club}${c.trait ? ' · ' + traitOf(c.trait).n.toLowerCase() : ''}`, 640, 68, f(17, 700), '#9fb0d0');
    const x0 = 40, w = 790, y0 = 92; panel(g, x0, y0, w, 524, 'rgba(255,255,255,.1)', 14);
    const cols = ['YR', 'AGE', 'CLUB', ...S.stat, 'SEASON'], cx = [70, 116, 168, 350, 432, 512, 576];
    cols.forEach((h, i) => tx(g, h, cx[i], y0 + 22, d(20), '#ffb02e', i === 2 || i === 6 ? 'left' : 'center'));
    const n = c.seasons.length, list = c.seasons.slice(Math.max(0, n - 13), n);
    if (!n) tx(g, 'Your rookie season is next.', x0 + w / 2, y0 + 250, f(19, 700), '#5a6a8a');
    list.forEach((s, j) => {
      const i = Math.max(0, n - 13) + j, y = y0 + 54 + j * 36, fresh = i === n - 1 && c.phase === 'show';
      if (fresh) rr(g, x0 + 6, y - 16, w - 12, 32, 6, 'rgba(255,210,63,.16)');
      tx(g, String(i + 1), cx[0], y, f(16), '#eef1f8'); tx(g, String(s.age), cx[1], y, f(16), '#9fb0d0'); tx(g, s.club, cx[2], y, f(14, 700), '#cfd8e0', 'left');
      ['a', 'b', 'c'].forEach((k, q) => tx(g, fmtStat(s.s, k), cx[3 + q], y, f(16), '#eef1f8'));
      const good = s.A.filter(a => !/Injury|Lost|Runner/.test(a)), txt = (s.note ? s.note + ' ' : '') + (good.length ? good.join(' · ') : s.A.length ? s.A.join(' · ') : '');
      tx(g, txt.length > 32 ? txt.slice(0, 31) + '…' : txt || '-', cx[6], y, f(14, 800), good.length ? '#ffd23f' : s.A.length ? '#ff8a8a' : '#7a8aa8', 'left');
    });
    // the legend and the trophy case
    panel(g, 850, 92, 390, 524, 'rgba(255,255,255,.1)', 14);
    g.save(); g.beginPath(); g.roundRect(850, 92, 390, 200, 14); g.clip(); g.fillStyle = TEAM[c.look.c1] + '30'; g.fillRect(850, 92, 390, 200); athlete(g, sport, 960, 200, .95, c.look); g.restore();
    tx(g, 'LEGACY', 1150, 130, d(22), '#9fb0d0'); tx(g, String(Math.round(c.legacy + (c.final ? 0 : c.O0 * 2))), 1150, 170, d(50), '#ffd23f');
    tx(g, `${c.seasons.length} season${c.seasons.length === 1 ? '' : 's'}`, 1150, 210, f(14, 700), '#9fb0d0'); tx(g, `👥 ${fansTxt(c.fans || 3)}`, 1150, 258, f(15, 900), '#bff5d6'); if (c.hl.length) tx(g, `★ ${c.hl.length} highlight${c.hl.length > 1 ? 's' : ''}`, 1150, 234, f(14, 800), '#ffd23f');
    [[S.mvp, '🏆', c.aw.mvp], [S.champ, '💍', c.aw.champ], ['Finals MVP', '🎖️', c.aw.fmvp], [S.star, '⭐', c.aw.star], [S.dpoy, '🥇', c.aw.dpoy]].forEach(([k, em, v], i) => {
      const y = 320 + i * 56; tx(g, em, 892, y, '30px system-ui', '#fff'); tx(g, k[0].toUpperCase() + k.slice(1), 930, y - 9, f(16), '#eef1f8', 'left'); tx(g, `× ${v}`, 930, y + 14, d(24), v ? '#ffd23f' : '#5a6a8a', 'left');
    });
    if (c.done && mode !== 'verdict') button(g, 'verdict', { x: 360, y: 630, w: 560, h: 76 }, 'HALL OF FAME VERDICT', '#ffd23f');
    else if (!c.done && !c.fast && (c.phase === 'camp' || c.phase === 'show')) button(g, 'fast', { x: 1000, y: 636, w: 240, h: 60 }, 'SIM THE REST', '#1f2a46', null, '#9fb0d0');
    if (c.phase === 'show') tx(g, `Season ${c.seasons.length} done`, 440, 664, d(30), '#9fb0d0');
    if (c.phase === 'show' && !c.fast) drawNews(g);
    if (c.phase === 'camp' && !c.mg) drawCampPick(g);
    if (c.phase === 'retire') drawRetire(g);
    if (c.mg) drawMG(g, c.mg);
    if (c.scenes && c.scenes.length) drawScene(g);
  }
  function drawCampPick(g) {
    const c = career, S = SPORTS[sport], k = Math.min(1, c.t * 5); dim(g, .84 * k); g.globalAlpha = k;
    tx(g, c.seasons.length ? `OFFSEASON · AGE ${c.age}` : 'ROOKIE TRAINING CAMP', 640, 130, d(56), '#ffd23f');
    tx(g, 'What do you want to work on? Tap a skill, then nail the drill.', 640, 176, f(19, 700), '#cfd8e0');
    S.at.forEach((a, i) => {
      const b = { x: 170 + (i % 3) * 320, y: 220 + Math.floor(i / 3) * 170, w: 300, h: 150 }, hv = hover === 'camp' + i, wt = S.w[i]; B['camp' + i] = b;
      rr(g, b.x, b.y - (hv ? 3 : 0), b.w, b.h, 18, hv ? '#24315a' : '#1a2440', hv ? '#ffd23f' : S.c, hv ? 4 : 2);
      tx(g, String(i + 1), b.x + 22, b.y + 24, d(22), 'rgba(255,255,255,.3)');
      tx(g, a.toUpperCase(), b.x + b.w / 2, b.y + 46, d(34), '#fff'); tx(g, String(c.v[i]), b.x + b.w / 2, b.y + 98, d(54), ratingC(c.v[i]));
      tx(g, wt >= 1.2 ? 'key skill' : wt >= 1 ? 'important' : 'nice to have', b.x + b.w / 2, b.y + 132, f(13, 800), wt >= 1.2 ? '#ffd23f' : '#7a8aa8');
    });
    tx(g, c.age >= 31 ? 'Veteran: gains are smaller now.' : c.trait === 'gym' ? 'Gym rat: bigger gains.' : '', 640, 580, f(16, 800), '#ffb02e');
    const M = META(); if (!daily && (M.tok.camp > 0 || c.boost)) button(g, 'boost', { x: 490, y: 600, w: 300, h: 56 }, c.boost ? 'CAMP BOOST ON · 1.5×' : `USE CAMP BOOST (×${M.tok.camp})`, c.boost ? '#3ddc84' : '#123a26', null, c.boost ? '#141414' : '#3ddc84');
    g.globalAlpha = 1;
  }
  function drawRetire(g) {
    const c = career, k = Math.min(1, c.t * 4); dim(g, .86 * k); g.globalAlpha = k;
    tx(g, 'DECISION TIME', 640, 200, d(70), '#ff5fa2'); tx(g, `${c.seasons.length} seasons in. You are ${c.age}. Your body is telling you something.`, 640, 252, f(20, 700), '#cfd8e0');
    button(g, 'retire', { x: 250, y: 320, w: 370, h: 140 }, 'RETIRE A LEGEND', '#ffd23f', 'Hear the Hall of Fame verdict');
    if (c.extra < 3) button(g, 'more', { x: 660, y: 320, w: 370, h: 140 }, 'ONE MORE YEAR', '#1f2a46', 'Expect a decline. It could end badly.', '#eef1f8');
    g.globalAlpha = 1;
  }
  // a mini-game, drawn over whatever screen it belongs to
  const mgWho = () => mode === 'career' && career ? [sport, career.look, career] : mode === 'duel' && ladder ? [ladder.rec.sport, ladder.rec.look, ladder.rec] : mode === 'battle' && arena ? [arena.rec.sport, arena.rec.look, arena.rec] : mode === 'tgame' && tgame ? [tgame.sp, tgame.star.look, tgame.star] : null;
  function ball(g, sp, x, y) {
    if (sp === 'hoops') { g.fillStyle = '#e8701a'; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); g.strokeStyle = '#7a3a0a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x + 13, y); g.moveTo(x, y - 13); g.lineTo(x, y + 13); g.stroke(); }
    else if (sp === 'gridiron') { g.fillStyle = '#8a4a1e'; g.beginPath(); g.ellipse(x, y, 15, 9, -.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(x - 5, y - 1, 10, 2); }
    else if (sp === 'hockey') { g.fillStyle = '#111'; g.beginPath(); g.ellipse(x, y, 12, 5, 0, 0, TAU); g.fill(); }
    else { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, sp === 'diamond' ? 9 : 12, 0, TAU); g.fill(); g.fillStyle = sp === 'diamond' ? '#e8343a' : '#1a1a1a'; if (sp === 'diamond') { g.fillRect(x - 5, y - 1, 10, 2); } else { g.beginPath(); g.arc(x, y, 4.5, 0, TAU); g.fill(); } }
  }
  function drawMG(g, M) {
    const who = mgWho(); arenaBg(g, who ? who[0] : sport, M); B.mg = { x: K.view.x0, y: K.view.y0, w: K.view.x1 - K.view.x0, h: K.view.y1 - K.view.y0 };
    if (M.res === 'perfect' && M.rt < 1.4) { g.save(); g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 720; y += 4) g.fillRect(K.view.x0, y, K.view.x1 - K.view.x0, 1); tx(g, '● REPLAY', 1160, 96, d(26), Math.floor(t * 3) % 2 ? '#ff5f6a' : '#ffb0b0'); g.restore(); } if (who) { g.save(); g.globalAlpha = .9; athlete(g, who[0], 150, 470, 1.05, who[1], { acc: accKey(who[2]) }); g.restore(); }
    if (who && M.res && ['bar', 'aim', 'power'].includes(M.type)) {   // the shot: in, or off wide
      const k = Math.min(1, M.rt / .55), tx2 = M.res === 'miss' ? 1240 : M.type === 'aim' ? M.tx : 1040, ty2 = M.res === 'miss' ? 110 : M.type === 'aim' ? M.ty : 300, bx = lp(200, tx2, k), by = lp(380, ty2, k) - Math.sin(k * Math.PI) * 140;
      if (k < 1 || M.res !== 'miss') ball(g, who[0], bx, by);
      if (k >= 1 && M.res !== 'miss') { g.globalAlpha = Math.max(0, 1 - (M.rt - .55) * 2); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.beginPath(); g.arc(tx2, ty2, 20 + (M.rt - .55) * 120, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    }
    tx(g, M.ctx.title, 640, 120, d(56), '#ffd23f'); tx(g, M.ctx.sub, 640, 168, f(20, 800), '#fff');
    if (!M.res) tx(g, MGHOW[M.type], 640, 204, f(16, 700), '#9fb0d0');
    const S = SPORTS[sport];
    if (M.type === 'bar' || M.type === 'power') {
      const x0 = 290, w = 700, y = 330, h = 60, zc = M.type === 'power' && M.stage ? M.z2 : M.zc;
      if (M.type === 'power') tx(g, M.stage ? 'POWER' : 'AIM', 640, 300, d(30), M.stage ? '#ff8a2e' : '#29e0ff');
      rr(g, x0, y, w, h, 30, '#121a2e', 'rgba(255,255,255,.25)', 3);
      rr(g, x0 + (zc - M.zw / 2) * w, y + 6, M.zw * w, h - 12, 22, '#3ddc84'); rr(g, x0 + (zc - M.zw / 6) * w, y + 6, M.zw / 3 * w, h - 12, 18, '#ffd23f');
      const nx = x0 + M.pos * w; g.fillStyle = '#fff'; g.fillRect(nx - 4, y - 14, 8, h + 28); g.beginPath(); g.moveTo(nx - 12, y - 22); g.lineTo(nx + 12, y - 22); g.lineTo(nx, y - 8); g.fill();
      if (M.type === 'power' && M.stage) tx(g, `aim: ${M.got[0] === 'perfect' ? 'perfect' : 'good'}`, 640, 420, f(16, 800), '#3ddc84');
    }
    if (M.type === 'aim') {
      // the target area: a goal, a net, a strike zone or a hoop
      rr(g, 340, 280, 600, 230, 12, 'rgba(255,255,255,.04)', 'rgba(255,255,255,.3)', 3);
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; for (let x = 360; x < 940; x += 30) { g.beginPath(); g.moveTo(x, 280); g.lineTo(x, 510); g.stroke(); } for (let y = 300; y < 510; y += 30) { g.beginPath(); g.moveTo(340, y); g.lineTo(940, y); g.stroke(); }
      g.fillStyle = 'rgba(61,220,132,.25)'; g.beginPath(); g.arc(M.tx, M.ty, M.R, 0, TAU); g.fill(); g.strokeStyle = '#3ddc84'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(M.tx, M.ty, M.R / 3, 0, TAU); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(M.cx, M.cy, 18, 0, TAU); g.moveTo(M.cx - 28, M.cy); g.lineTo(M.cx + 28, M.cy); g.moveTo(M.cx, M.cy - 28); g.lineTo(M.cx, M.cy + 28); g.stroke();
      if (!M.res) { rr(g, 440, 530, 400, 10, 5, '#1f2a46'); rr(g, 440, 530, 400 * Math.max(0, 1 - M.t / M.lim), 10, 5, '#ffb02e'); }
    }
    if (M.type === 'combo') {
      const n = M.seq.length, x0 = 640 - (n - 1) * 46;
      M.seq.forEach((a, i) => { const done = i < M.at, cur = i === M.at && !M.res; rr(g, x0 + i * 92 - 38, 280, 76, 76, 14, done ? '#1f4a34' : cur ? '#3a2a10' : '#1a2440', done ? '#3ddc84' : cur ? '#ffd23f' : 'rgba(255,255,255,.2)', cur ? 4 : 2); tx(g, ARR[a], x0 + i * 92, 320, d(44), done ? '#3ddc84' : '#fff'); });
      if (!M.res) { rr(g, 440, 380, 400, 10, 5, '#1f2a46'); rr(g, 440, 380, 400 * Math.max(0, 1 - M.t / M.lim), 10, 5, M.t < M.lim * .55 ? '#ffd23f' : '#ff8a2e'); }
      for (let i = 0; i < 4; i++) { const b = comboBtn(i); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.arc(b.x, b.y, 44, 0, TAU); g.fill(); tx(g, ARR[ARROWS[i]], b.x, b.y + 2, d(40), '#cfd8e0'); }
    }
    if (M.type === 'mash') {
      const x0 = 290, w = 700, y = 330, h = 60; rr(g, x0, y, w, h, 30, '#3a1a20', 'rgba(255,255,255,.25)', 3); rr(g, x0, y, w * clamp(M.m, 0, 1), h, 30, S.c);
      tx(g, 'YOU', x0 - 40, y + 30, d(28), S.c); tx(g, 'THEM', x0 + w + 46, y + 30, d(28), '#ff5f6a');
      if (!M.res) { tx(g, 'TAP! TAP! TAP!', 640, 450, d(48 + Math.sin(t * 20) * 3), '#fff'); rr(g, 440, 500, 400, 10, 5, '#1f2a46'); rr(g, 440, 500, 400 * Math.max(0, 1 - M.t / M.lim), 10, 5, '#ffb02e'); }
    }
    if (M.type === 'rings') {
      if (M.ring && !M.res) { const R = M.ring, k = R.t / M.D, outer = 90 * (1 - k) + 30 * k; g.fillStyle = 'rgba(255,210,63,.25)'; g.beginPath(); g.arc(R.x, R.y, 30, 0, TAU); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 4; g.stroke(); g.strokeStyle = k > 1 ? '#ff5f6a' : '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(R.x, R.y, Math.max(2, outer), 0, TAU); g.stroke(); }
      for (let i = 0; i < M.n; i++) { const s = M.hits[i]; g.fillStyle = s == null ? 'rgba(255,255,255,.15)' : s >= 1 ? '#ffd23f' : s > 0 ? '#3ddc84' : '#ff5f6a'; g.beginPath(); g.arc(560 + i * 40, 600, 13, 0, TAU); g.fill(); }
    }
    if (M.type === 'hold') {
      const x0 = 290, w = 700, y = 330, h = 60; rr(g, x0, y, w, h, 30, '#121a2e', 'rgba(255,255,255,.25)', 3);
      rr(g, x0 + (M.zc - M.zw / 2) * w, y + 6, M.zw * w, h - 12, 22, '#3ddc84'); rr(g, x0 + (M.zc - M.zw / 6) * w, y + 6, M.zw / 3 * w, h - 12, 18, '#ffd23f');
      rr(g, x0 + 4, y + 18, Math.max(8, (w - 8) * M.m), h - 36, 12, M.m > M.zc + M.zw / 2 ? '#ff5f6a' : '#fff');
      tx(g, '$', x0 - 30, y + 30, d(40), '#3ddc84'); tx(g, 'WALK AWAY', x0 + w + 64, y + 30, d(22), '#ff5f6a');
      if (!M.res) tx(g, M.holding ? 'LET GO IN THE GREEN!' : 'PRESS AND HOLD', 640, 450, d(40), '#fff');
    }
    if (M.type === 'pass' || M.type === 'lane' || M.type === 'read') drawMGT(g, M);
    if (M.res) { const words = M.ctx.words || { perfect: 'PERFECT!', hit: 'NICE!', miss: 'MISSED!' }, cc = M.res === 'miss' ? '#ff8a8a' : M.res === 'perfect' ? '#ffd23f' : '#3ddc84', s = 1 + Math.max(0, .3 - M.rt) * 1.5; g.save(); g.translate(640, 480); g.scale(s, s); tx(g, words[M.res], 0, 0, d(70), cc); g.restore(); }
    else if (M.type === 'bar' || M.type === 'power' || M.type === 'aim') tx(g, 'TAP · CLICK · SPACE', 640, M.type === 'aim' ? 580 : 470, f(20, 900), `rgba(255,255,255,${.5 + Math.sin(t * 6) * .3})`);
  }
  function drawVerdict(g) {
    const c0 = career, cl = cerLen(); if (c0.vt < cl) return drawCeremony(g, c0.vt);
    const c = career, [, name, col] = c.tier, vt = c.vt - cl, k = Math.min(1, vt / .8), S = SPORTS[sport];
    dim(g, .7);
    g.save(); g.globalAlpha = k;
    card(g, lastRec, 250 + (1 - k) * -200, 330, .95);
    panel(g, 450, 90, 790, 440, col, 22);
    if (c.legacy >= 420) tx(g, '🎉 INDUCTED INTO THE HALL OF FAME', 845, 128, f(18, 900), col); else tx(g, 'THE VERDICT', 845, 128, d(30), '#9fb0d0');
    tx(g, name.toUpperCase(), 845, 190, d(name.length > 12 ? 60 : 76), col);
    tx(g, c.name, 845, 246, f(24), '#fff'); tx(g, `${c.peak} peak OVR · ${c.seasons.length} seasons · legacy ${c.legacy}`, 845, 280, f(18, 700), '#9fb0d0');
    rr(g, 600, 306, 490, 110, 14, '#0c1222', 'rgba(255,255,255,.12)', 2); tx(g, 'TROPHY CABINET', 845, 324, f(13, 900), '#7a8aa8');
    const items = [['🏆', c.aw.mvp], ['💍', c.aw.champ], ['🎖️', c.aw.fmvp], ['⭐', c.aw.star], ['🥇', c.aw.dpoy], ['🎯', c.aw.skills]];
    items.forEach(([em, v], i) => { const x = 650 + i * 78; g.globalAlpha = k * (v ? 1 : .3); tx(g, em, x, 362, '30px system-ui', '#fff'); tx(g, `×${v}`, x, 396, d(22), v ? '#ffd23f' : '#5a6a8a'); });
    g.globalAlpha = k;
    const nxt = TIERS.find(x => x[0] > c.legacy); tx(g, nxt ? `${nxt[0] - c.legacy} legacy short of ${nxt[1]}` : 'Nobody has ever done better.', 845, 446, f(16, 700), '#ffb02e');
    tx(g, `${c.hl.length} perfect big moment${c.hl.length === 1 ? '' : 's'} · put ${c.name.split(' ')[0]} in the Arena against real players`, 845, 480, f(14, 700), '#9fb0d0');
    g.restore(); g.globalAlpha = 1;
    if (vt > 1) {
      button(g, 'arenago', { x: 450, y: 560, w: 260, h: 90 }, 'ARENA', '#ff5fa2', 'Real players\' legends');
      button(g, 'ladgo', { x: 724, y: 560, w: 250, h: 90 }, 'LADDER', '#29e0ff', 'All-time greats');
      button(g, 'again', { x: 988, y: 560, w: 252, h: 90 }, 'NEW LEGEND', '#ffd23f', 'Create another');
      button(g, 'home', { x: 60, y: 600, w: 180, h: 60 }, 'MENU', '#1f2a46', null, '#eef1f8');
    }
  }
  // the daily pack: three cards face down, tap each to flip it
  function drawPack(g) {
    const P = pack; dim(g, .82);
    tx(g, 'DAILY PACK', 640, 70, d(72), '#ffd23f'); tx(g, P.st > 1 ? `🔥 ${P.st} day streak: bigger rewards${P.st % 7 === 0 ? ' and a LEGEND CARD inside!' : ` · Legend card on day ${Math.ceil(P.st / 7) * 7}`}` : 'Open one every day. Day 7 of a streak holds a Legend card.', 640, 122, f(19, 800), '#cfd8e0');
    P.cards.forEach((c, i) => {
      const x = 330 + i * 310, y = 360, open = P.open[i], b = { x: x - 125, y: y - 175, w: 250, h: 350 }; B['pk' + i] = b;
      const bob = open ? 0 : Math.sin(t * 3 + i) * 6, hv = hover === 'pk' + i && !open;
      g.save(); g.translate(x, y + bob - (hv ? 6 : 0));
      if (!open) {
        const gr = g.createLinearGradient(-125, -175, 125, 175); gr.addColorStop(0, '#2a1a4a'); gr.addColorStop(.5, '#ff5fa2'); gr.addColorStop(1, '#ffd23f'); g.fillStyle = gr; g.beginPath(); g.roundRect(-125, -175, 250, 350, 22); g.fill();
        g.fillStyle = '#0c1226'; g.beginPath(); g.roundRect(-115, -165, 230, 330, 16); g.fill(); tx(g, '?', 0, -10, d(150), '#ffd23f'); tx(g, 'TAP TO FLIP', 0, 120, d(24), '#9fb0d0');
      } else {
        g.shadowColor = c.c; g.shadowBlur = 30; g.fillStyle = c.c; g.beginPath(); g.roundRect(-125, -175, 250, 350, 22); g.fill(); g.shadowBlur = 0;
        g.fillStyle = '#0c1226'; g.beginPath(); g.roundRect(-115, -165, 230, 330, 16); g.fill();
        tx(g, c.name, 0, -132, d(34), c.c);
        if (c.k === 'legend') { g.save(); g.beginPath(); g.roundRect(-105, -110, 210, 170, 12); g.clip(); g.fillStyle = '#c58cff33'; g.fillRect(-105, -110, 210, 170); athlete(g, c.sp, 0, 20, .7, lookOf(c.L.look, SPORTS[c.sp].c)); g.restore(); tx(g, `"${c.L.nick}"`, 0, 84, d(30), '#fff'); tx(g, c.L.name, 0, 112, f(15, 800), '#cfd8e0'); tx(g, c.first ? 'NEW FOR YOUR ALBUM!' : 'DUPLICATE · +20 XP', 0, 140, f(14, 900), c.first ? '#ffd23f' : '#9fb0d0'); }
        else { tx(g, c.k === 'tok' ? (c.tok === 'gold' ? '✨' : c.tok === 'reroll' ? '🔄' : '💪') : c.k === 'coins' ? '🪙' : '⚡', 0, -30, '86px system-ui', '#fff'); tx(g, c.k === 'tok' ? '+1' : '+' + c.n, 0, 60, d(52), '#fff'); if (c.sub) { g.font = f(14, 700); wrap(g, c.sub, 0, 104, 200, 18, '#cfd8e0', 'center'); } }
      }
      g.restore();
    });
    if (P.open.every(Boolean)) button(g, 'packdone', { x: 490, y: 590, w: 300, h: 80 }, 'COLLECT', '#ffd23f');
    else tx(g, 'Tap the cards', 640, 620, f(18, 800), '#9fb0d0');
  }
  // the Legends Album: forty made-up all-time greats to collect
  function drawAlbum(g) {
    const M = META();
    tx(g, 'LEGENDS ALBUM', 640, 46, d(56), '#c58cff'); tx(g, `${albumAll()} of 40 collected. Legend cards turn up on the reel now and then (more often with a Golden Spin, and in the sport of the week). Finish a sport for 150 coins and a frame.`, 640, 88, f(15, 700), '#cfd8e0');
    Object.keys(SPORTS).forEach((sp, row) => {
      const S = SPORTS[sp], y = 116 + row * 104, n = albumN(sp);
      rr(g, 30, y, 150, 92, 12, S.c + '22', S.c, 2); tx(g, S.name, 105, y + 34, d(28), S.c); tx(g, `${n}/8`, 105, y + 66, d(26), n === 8 ? '#ffd23f' : '#fff');
      legendsOf(sp).forEach((L, i) => {
        const x = 194 + i * 132, got = M.album[L.id], b = { x, y, w: 124, h: 92 }; B['al' + sp + i] = b;
        rr(g, x, y, 124, 92, 12, got ? '#1f1430' : '#10141f', got ? '#c58cff' : 'rgba(255,255,255,.08)', 2);
        if (got) { g.save(); g.beginPath(); g.roundRect(x, y, 124, 92, 12); g.clip(); athlete(g, sp, x + 30, y + 64, .34, lookOf(L.look, S.c)); g.restore(); tx(g, L.nick.length > 11 ? L.nick.slice(0, 10) + '…' : L.nick, x + 82, y + 22, f(12, 900), '#fff'); tx(g, String(Math.max(...L.r)), x + 82, y + 50, d(30), '#ffd23f'); tx(g, got > 1 ? `×${got}` : 'NEW', x + 82, y + 76, f(11, 900), '#c58cff'); }
        else { tx(g, '?', x + 62, y + 44, d(54), 'rgba(255,255,255,.12)'); tx(g, '???', x + 62, y + 78, f(11, 900), '#3a4660'); }
      });
    });
    button(g, 'home', { x: 540, y: 640, w: 200, h: 62 }, 'BACK', '#1f2a46', null, '#eef1f8');
  }
  // the Legend Pass: level, tokens, what's coming and the frames to wear
  function drawPass(g) {
    const M = META(), need = needXP(M.lvl);
    tx(g, 'LEGEND PASS', 640, 46, d(60), '#ff5fa2'); tx(g, 'Every career, quest, Arena win, Ladder rung and Legend card earns XP. Levels pay out tokens, coins, titles and card frames.', 640, 88, f(16, 700), '#cfd8e0');
    rr(g, 60, 116, 1160, 100, 16, '#1a2440', '#ff5fa2', 2); tx(g, `LEVEL ${M.lvl}`, 170, 152, d(48), '#ff5fa2'); tx(g, passTitle(), 170, 190, d(24), '#ffd0e8');
    rr(g, 290, 150, 700, 22, 11, '#0c1222'); rr(g, 290, 150, Math.max(22, 700 * M.xp / need), 22, 11, '#ff5fa2'); tx(g, `${M.xp} / ${need} XP to level ${M.lvl + 1}`, 640, 192, f(15, 800), '#cfd8e0');
    tx(g, `★ ${SPORTS[spotlight()].name} WEEK: 1.5× XP`, 1110, 166, d(22), SPORTS[spotlight()].c);
    // tokens
    [['gold', '✨', 'GOLDEN SPIN', 'Next spin lands GOLD+ with 5× Legend odds'], ['reroll', '🔄', 'EXTRA REROLL', 'One more reroll in a draft'], ['camp', '💪', 'CAMP BOOST', '1.5× gains at one training camp']].forEach(([k, em, n, dsc], i) => {
      const x = 60 + i * 390; panel(g, x, 236, 370, 86, 'rgba(255,255,255,.12)', 14); tx(g, em, x + 44, 279, '38px system-ui', '#fff'); tx(g, `${n}  ×${M.tok[k]}`, x + 84, 266, d(28), '#fff', 'left'); tx(g, dsc, x + 84, 296, f(13, 700), '#9fb0d0', 'left'); });
    // the road ahead
    tx(g, 'COMING UP', 60, 350, d(26), '#ffb02e', 'left');
    for (let i = 1; i <= 6; i++) {
      const lv = M.lvl + i, k = lv % 4, x = 60 + (i - 1) * 196, fr = Object.entries(FRAMES).find(([, [at]]) => at === lv);
      rr(g, x, 366, 182, 104, 12, fr ? '#2a1a3a' : '#121a2e', fr ? '#c58cff' : lv % 5 === 0 ? '#ffd23f' : 'rgba(255,255,255,.1)', 2);
      tx(g, `LV ${lv}`, x + 91, 388, d(24), '#ff5fa2'); tx(g, k === 1 ? 'Golden Spin' : k === 2 ? 'Extra Reroll' : k === 3 ? 'Camp Boost' : 'Spin + Reroll', x + 91, 414, f(14, 800), '#eef1f8'); tx(g, `+${6 + lv} coins`, x + 91, 434, f(13, 700), '#ffb02e');
      if (fr) tx(g, `${fr[0].toUpperCase()} FRAME`, x + 91, 456, f(12, 900), '#e6c8ff'); else if (lv % 5 === 0) tx(g, `Title: ${TITLES[Math.min(9, lv / 5)]}`, x + 91, 456, f(12, 900), '#ffd23f');
    }
    // frames
    tx(g, 'CARD FRAMES', 60, 500, d(26), '#ffb02e', 'left'); tx(g, 'Your next legends wear the frame you pick.', 230, 500, f(14, 700), '#9fb0d0', 'left');
    const keys = ['none', ...Object.keys(FRAMES)];
    keys.forEach((k, i) => {
      const x = 60 + i * 166, b = { x, y: 516, w: 154, h: 104 }, own = k === 'none' || M.frames.includes(k), on = (M.frame || 'none') === k; B['fr' + k] = b;
      rr(g, x, 516, 154, 104, 12, on ? '#26345e' : '#121a2e', on ? '#ffd23f' : 'rgba(255,255,255,.12)', on ? 4 : 2);
      if (k !== 'none') { g.save(); g.translate(x + 77, 552); const gr = frameGrad(g, k, 120, 40); g.fillStyle = own ? gr : '#2a2a3a'; g.beginPath(); g.roundRect(-58, -18, 116, 36, 10); g.fill(); g.restore(); }
      else tx(g, 'BY RATING', x + 77, 552, d(22), '#9fb0d0');
      tx(g, k === 'none' ? 'Standard' : k[0].toUpperCase() + k.slice(1), x + 77, 586, f(14, 900), own ? '#fff' : '#5a6a8a'); tx(g, own ? (on ? 'EQUIPPED' : 'tap to wear') : k === 'album' ? 'Finish an album' : `Level ${FRAMES[k][0]}`, x + 77, 606, f(12, 800), on ? '#ffd23f' : own ? '#9fb0d0' : '#5a6a8a');
    });
    button(g, 'home', { x: 540, y: 640, w: 200, h: 62 }, 'BACK', '#1f2a46', null, '#eef1f8');
  }
  // headlines and the fan feed after a season
  function drawNews(g) {
    const c = career, N = c.news; if (!N || c.phase !== 'show') return; const k = Math.min(1, c.t * 5);
    g.save(); g.globalAlpha = k; g.translate(0, (1 - k) * 30);
    rr(g, 70, 120, 730, 470, 16, '#f2ece0', '#141414', 3);
    tx(g, 'THE DAILY BOX SCORE', 435, 150, d(26), '#3a3a3a'); g.fillStyle = '#141414'; g.fillRect(96, 166, 678, 3); g.fillRect(96, 172, 678, 1);
    tx(g, `SEASON ${c.seasons.length} · ${c.club.toUpperCase()}`, 435, 188, f(12, 900), '#6a6a6a');
    g.font = d(N.head.length > 26 ? 44 : 54); wrap(g, N.head, 435, 236, 660, 50, N.mood > 0 ? '#141414' : N.mood < 0 ? '#8a1a1a' : '#2a2a2a', 'center');
    g.save(); g.beginPath(); g.roundRect(100, 300, 220, 160, 8); g.clip(); g.fillStyle = TEAM[c.look.c1] + '55'; g.fillRect(100, 300, 220, 160); athlete(g, sport, 210, 420, .62, c.look); g.restore(); g.strokeStyle = '#141414'; g.lineWidth = 2; g.strokeRect(100, 300, 220, 160);
    tx(g, `+${fansTxt(N.gain / 10)} followers`, 210, 482, f(14, 900), '#1f6a3a');
    N.posts.forEach((p, i) => { const y = 312 + i * 72; rr(g, 340, y, 440, 62, 10, '#ffffff', '#d8d0c0', 1); tx(g, p.h, 354, y + 16, f(13, 900), '#2a6aff', 'left'); g.font = f(14, 700); wrap(g, p.t, 354, y + 38, 330, 16, '#141414'); tx(g, `♥ ${fansTxt(p.likes)}`, 768, y + 16, f(12, 900), '#e8343a', 'right'); });
    tx(g, 'tap to continue', 435, 566, f(13, 800), '#8a8a8a');
    g.restore(); B.news = { x: 70, y: 120, w: 730, h: 470 };
  }
  // a Hall of Famer gets the number raised to the rafters before the verdict
  const cerLen = () => career && career.legacy >= 420 && !K.bot ? 3.6 : 0;
  function drawCeremony(g, e) {
    const c = career, v = K.view, tc = TEAM[c.look.c1 ?? 6], tc2 = TEAM[c.look.c2 ?? 10] || '#fff';
    g.fillStyle = '#04060d'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.strokeStyle = 'rgba(120,140,190,.16)'; g.lineWidth = 3; for (let x = -60; x < 1340; x += 140) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 70, 70); g.lineTo(x + 140, 0); g.stroke(); }
    // older retired numbers already up there
    [[180, '#e8343a', 7], [330, '#2a6aff', 33], [950, '#3ddc84', 12], [1100, '#ffd23f', 4]].forEach(([x, col, n]) => { g.fillStyle = col + '55'; g.fillRect(x - 40, 40, 80, 110); tx(g, String(n), x, 95, d(46), 'rgba(255,255,255,.35)'); });
    // spotlights onto the banner
    const k = 1 - Math.pow(1 - Math.min(1, e / 2.2), 3), by = 640 - k * 450;
    g.globalCompositeOperation = 'lighter'; for (const sx0 of [v.x0 + 40, v.x1 - 40]) { const gr = g.createLinearGradient(sx0, 0, 640, by); gr.addColorStop(0, 'rgba(255,248,220,.22)'); gr.addColorStop(1, 'rgba(255,248,220,.05)'); g.fillStyle = gr; g.beginPath(); g.moveTo(sx0 - 30, 0); g.lineTo(sx0 + 30, 0); g.lineTo(640 + 170, by + 160); g.lineTo(640 - 170, by + 160); g.fill(); } g.globalCompositeOperation = 'source-over';
    // the banner and its ropes
    g.strokeStyle = '#8a8a8a'; g.lineWidth = 2; g.beginPath(); g.moveTo(560, 0); g.lineTo(560, by - 150); g.moveTo(720, 0); g.lineTo(720, by - 150); g.stroke();
    g.fillStyle = tc; g.fillRect(530, by - 150, 220, 290); g.fillStyle = tc2; g.fillRect(530, by - 150, 220, 14); g.fillRect(530, by + 126, 220, 14);
    g.beginPath(); g.moveTo(530, by + 140); g.lineTo(640, by + 190); g.lineTo(750, by + 140); g.fill();
    tx(g, String(c.look.num ?? 23), 640, by - 20, d(150), tc2); tx(g, c.name.toUpperCase(), 640, by + 84, d(c.name.length > 14 ? 26 : 32), tc2); tx(g, `${c.club.toUpperCase()} · ${c.seasons.length} SEASONS`, 640, by + 112, f(12, 900), tc2);
    // the crowd with phone lights
    for (let i = 0; i < 170; i++) { const x = (i * 7.9) % 1360 - 40, y = 590 + (i * 37 % 5) * 24; g.fillStyle = '#0b0f1c'; g.beginPath(); g.arc(x, y, 10, 0, TAU); g.fill(); g.fillRect(x - 12, y + 9, 24, 40); if ((i * 7 + Math.floor(t * 4)) % 9 === 0) { g.fillStyle = 'rgba(255,255,235,.9)'; g.fillRect(x - 3, y - 22, 6, 8); } }
    if ((Math.floor(t * 9) % 4) === 0) { g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    const a = Math.min(1, e * 2); g.globalAlpha = a; tx(g, 'JERSEY RETIREMENT NIGHT', 640, 34, d(40), '#ffd23f'); if (e > 2.2) { g.globalAlpha = Math.min(1, (e - 2.2) * 2); tx(g, 'NOBODY WILL EVER WEAR IT AGAIN', 640, 560, d(34), '#fff'); } g.globalAlpha = 1;
    B.cer = { x: v.x0, y: 0, w: v.x1 - v.x0, h: 720 };
  }
  // level-ups, unlocks and XP, over everything
  function drawOverlay(g) {
    if (mode === 'verdict' && career && career.vt < cerLen()) return;
    if (xpPop && xpPop.t < 2.4) { const a = Math.min(1, xpPop.t * 5, (2.4 - xpPop.t) * 2); g.globalAlpha = a; rr(g, 1040, 8, 220, 40, 12, '#2a1430', '#ff5fa2', 2); tx(g, `+${xpPop.n} XP · ${xpPop.why}`, 1150, 28, f(15, 900), '#ffd0e8'); g.globalAlpha = 1; }
    const T = toasts[0]; if (!T) return; const a = Math.min(1, T.t * 4, (3.4 - T.t) * 2.5), y = 60 + (1 - Math.min(1, T.t * 4)) * -40;
    g.globalAlpha = Math.max(0, a); g.save(); g.shadowColor = '#ff5fa2'; g.shadowBlur = 30; rr(g, 380, y, 520, 120, 18, '#1a0e2a', '#ff5fa2', 3); g.restore();
    tx(g, T.title, 640, y + 34, d(40), '#ff5fa2'); tx(g, T.items.join('  ·  '), 640, y + 80, f(16, 900), '#fff'); g.globalAlpha = 1;
  }
  function legendCard(g, r, b, sel, hv) {
    const T = TIERS.find(x => x[1] === r.tier) || TIERS[0], S = SPORTS[r.sport];
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.roundRect(b.x, b.y + 6, b.w, b.h, 16); g.fill();
    rr(g, b.x, b.y, b.w, b.h, 16, sel ? '#26345e' : hv ? '#1f2a4c' : '#162038', sel ? '#ffd23f' : T[2], sel ? 4 : 3);
    g.save(); g.beginPath(); g.roundRect(b.x, b.y, 96, b.h, [16, 0, 0, 16]); g.clip(); g.fillStyle = S.c + '33'; g.fillRect(b.x, b.y, 96, b.h); athlete(g, r.sport, b.x + 46, b.y + 62, .48, r.look || S.c, { acc: accKey(r) }); g.restore();
    tx(g, r.name.length > 15 ? r.name.split(' ')[1] || r.name : r.name, b.x + 106, b.y + 22, f(17, 900), '#fff', 'left');
    tx(g, S.name + (r.daily ? ' · DAILY' : ''), b.x + 106, b.y + 44, f(12, 900), S.c, 'left'); if (r.pres) tx(g, '★'.repeat(r.pres), b.x + b.w - 14, b.y + 44, f(14, 900), '#ffd23f', 'right');
    tx(g, r.tier.toUpperCase(), b.x + 106, b.y + 68, d(22), T[2], 'left');
    tx(g, `${r.O} OVR · ${r.legacy}`, b.x + 106, b.y + 92, f(14, 800), '#cfd8e0', 'left');
    tx(g, r.rating ? `⚔ ${r.rating} · ${r.w || 0}-${r.l || 0}` : `💍${r.aw.champ || 0}  🏆${r.aw.mvp || 0}`, b.x + 106, b.y + 116, f(14, 800), r.rating ? '#ff8ac8' : '#ffd23f', 'left');
    if (r.titan) tx(g, '♾️', b.x + b.w - 24, b.y + 24, '26px system-ui', '#fff'); else if (r.goat) tx(g, '👑', b.x + b.w - 24, b.y + 24, '26px system-ui', '#fff'); else if (r.ladder) tx(g, `▲${r.ladder}/10`, b.x + b.w - 14, b.y + 22, f(13, 900), '#ff5fa2', 'right');
  }
  function drawHof(g) {
    const L = SAVE(), title = hofPick === 'arena' ? 'PICK A LEGEND FOR THE ARENA' : hofPick ? 'PICK A LEGEND' : 'YOUR HALL OF FAME';
    tx(g, title, 640, 46, d(52), hofPick === 'arena' ? '#ff5fa2' : '#ffb02e');
    tx(g, hofPick === 'arena' ? 'Who will you send against real players\' legends?' : hofPick ? 'Who takes on the all-time greats?' : 'Your best legends. Tap one, then take them into the Arena or up the Ladder.', 640, 84, f(18, 700), '#9fb0d0');
    if (!L.hof.length) tx(g, 'Nobody yet. Go create someone.', 640, 330, f(24), '#9fb0d0');
    // twelve cards a page; arrows step through the rest (the Hall keeps up to 20)
    const pages = Math.max(1, Math.ceil(L.hof.length / 12)); hofPage = clamp(hofPage, 0, pages - 1);
    if (pages > 1) { button(g, 'hofprev', { x: 1040, y: 22, w: 64, h: 50 }, '◀', hofPage > 0 ? '#29e0ff' : '#1f2a46', null, hofPage > 0 ? '#141414' : '#5a6a8a'); tx(g, `${hofPage + 1}/${pages}`, 1146, 47, d(30), '#eef1f8'); button(g, 'hofnext', { x: 1188, y: 22, w: 64, h: 50 }, '▶', hofPage < pages - 1 ? '#29e0ff' : '#1f2a46', null, hofPage < pages - 1 ? '#141414' : '#5a6a8a'); }
    L.hof.slice(hofPage * 12, hofPage * 12 + 12).forEach((r, j) => { const i = hofPage * 12 + j, b = { x: 60 + (j % 4) * 295, y: 112 + Math.floor(j / 4) * 160, w: 275, h: 140 }; B['card' + i] = b; legendCard(g, r, b, hofSel === i, hover === 'card' + i); });
    const sel = L.hof[hofSel], nm = sel ? (sel.name.split(' ')[1] || sel.name).toUpperCase() : '';
    const full = !hofPick, bey = sel && sel.O >= 100, ladSub = sel ? (bey ? `Beyond: ${sel.titan ? 'beat them all ♾️' : (sel.beyond || 0) + '/5'}` : `Best: ${sel.goat ? 'beat them all 👑' : (sel.ladder || 0) + '/10 rungs'}`) : 'Tap a card above';
    const AB = full ? { x: 40, y: 610, w: 270, h: 80 } : { x: 160, y: 610, w: 340, h: 80 }, LB = full ? { x: 320, y: 610, w: 270, h: 80 } : { x: 520, y: 610, w: 340, h: 80 };
    if (hofPick !== true) button(g, 'arenago', AB, sel ? (full ? 'ARENA' : 'ARENA WITH ' + nm) : 'PICK A LEGEND', sel ? '#ff5fa2' : '#2a2a3e', sel ? (sel.rating ? `Rating ${sel.rating} · ${sel.w || 0}-${sel.l || 0}` : 'Duel real players') : 'Tap a card above', sel ? '#141414' : '#7a8aa8');
    if (hofPick !== 'arena') button(g, 'ladgo', LB, sel ? (bey ? 'BEYOND LADDER' : full ? 'LADDER' : `LADDER WITH ${nm}`) : 'PICK A LEGEND', sel ? (bey ? '#c58cff' : '#29e0ff') : '#2a2a3e', ladSub, sel ? '#141414' : '#7a8aa8');
    if (full) { const n = sel ? sel.pres || 0 : 0, ok = sel && n < PRES_MAX && !sel.daily, cost = presCost(n), can = ok && (K.save.coins || 0) >= cost;
      button(g, 'prestige', { x: 600, y: 610, w: 270, h: 80 }, !sel ? 'PRESTIGE' : n >= PRES_MAX ? 'MAX PRESTIGE ★★★★★' : sel.daily ? 'NO PRESTIGE' : `PRESTIGE ★${n + 1}`, can ? '#ffd23f' : '#2a2a3e', !sel ? 'Tap a card above' : ok ? `${cost} coins · new career, +1 all` : sel.daily ? 'daily legends stay as they are' : 'this legend has done it all', can ? '#141414' : '#7a8aa8'); }
    button(g, 'home', full ? { x: 880, y: 610, w: 190, h: 80 } : { x: 880, y: 610, w: 220, h: 80 }, 'BACK', '#1f2a46', null, '#eef1f8');
    // delete a legend: a second tap confirms, so nobody is lost by a slip
    if (full && sel) { const sure = hofDel === hofSel && performance.now() - hofDelT < 4000; button(g, 'hofdel', { x: 1080, y: 610, w: 170, h: 80 }, sure ? 'TAP AGAIN' : 'DELETE', sure ? '#ff4a4a' : '#3a1f2a', sure ? 'to delete ' + nm : nm, sure ? '#141414' : '#ff9a9a'); }
  }
  function drawLadder(g) {
    const L = ladder, r = L.rec, S = SPORTS[r.sport];
    const N = L.opps.length;
    tx(g, L.bey ? 'BEYOND LADDER' : 'LEGENDS LADDER', 640, 46, d(56), L.bey ? `hsl(${(t * 120) % 360},100%,70%)` : '#29e0ff'); tx(g, L.bey ? `${S.name} · five greats past 99. Only legends over 99 get in.` : `${S.name} · beat all ten all-time greats in clutch duels`, 640, 84, f(18, 700), '#9fb0d0');
    legendCard(g, r, { x: 60, y: 130, w: 300, h: 140 }, false, false);
    panel(g, 60, 290, 300, 300, 'rgba(255,255,255,.1)', 16);
    tx(g, 'HOW IT WORKS', 210, 318, d(24), '#ffb02e');
    g.font = f(15, 700); wrap(g, 'Each duel is best of three clutch moments, a different kind each round. The better your legend is than the opponent, the easier they are. Lose a duel and the climb is over. Coins for every new rung; beat the top rung for the crown.', 82, 350, 256, 22, '#cfd8e0');
    L.opps.slice().reverse().forEach((o, j) => {
      const i = N - 1 - j, y = 112 + j * 49, cur = i === L.rung && !L.over, beat = i < L.rung, b = { x: 400, y, w: 820, h: 42 };
      rr(g, b.x, b.y, b.w, b.h, 10, cur ? '#3a2240' : beat ? '#1f3a2e' : '#141c30', cur ? '#ff5fa2' : beat ? '#3ddc84' : 'rgba(255,255,255,.08)', cur ? 3 : 2);
      tx(g, String(i + 1), b.x + 26, y + 21, d(26), cur ? '#ff5fa2' : '#7a8aa8'); tx(g, `"${o.nick}"`, b.x + 60, y + 21, d(24), i === N - 1 ? '#ffd23f' : '#fff', 'left'); tx(g, o.name, b.x + 330, y + 21, f(15, 700), '#cfd8e0', 'left');
      tx(g, `${o.O} OVR`, b.x + 640, y + 21, d(24), ratingC(o.O)); tx(g, beat ? '✓ BEATEN' : cur ? 'NEXT' : '', b.x + b.w - 20, y + 21, f(14, 900), beat ? '#3ddc84' : '#ff5fa2', 'right');
    });
    if (L.over === 'goat') { tx(g, L.bey ? '♾️ BEYOND EVERYONE ♾️' : '👑 THE GREATEST OF ALL TIME 👑', 810, 630, d(40), '#ffd23f'); button(g, 'home', { x: 980, y: 606, w: 240, h: 70 }, 'MENU', '#1f2a46', null, '#eef1f8'); return; }
    if (L.over === 'lost') { tx(g, `Run over at rung ${L.rung + 1}. Best ever: ${L.best}/${N}.`, 640, 628, f(20, 900), '#ff8a8a'); button(g, 'ladretry', { x: 400, y: 652, w: 360, h: 60 }, 'CLIMB AGAIN', '#ff5fa2'); button(g, 'hof', { x: 780, y: 652, w: 220, h: 60 }, 'OTHER LEGEND', '#1f2a46', null, '#eef1f8'); button(g, 'home', { x: 1020, y: 652, w: 200, h: 60 }, 'MENU', '#1f2a46', null, '#eef1f8'); return; }
    const o = L.opps[L.rung];
    button(g, 'duel', { x: 400, y: 616, w: 560, h: 84 }, `FACE "${o.nick.toUpperCase()}"`, '#ffd23f', `Rung ${L.rung + 1} of ${N} · ${o.O} OVR vs your ${r.O}`);
    button(g, 'home', { x: 980, y: 616, w: 240, h: 84 }, 'MENU', '#1f2a46', null, '#eef1f8');
  }
  function drawDuel(g) {
    const L = ladder, D = L.duel, o = L.opps[L.rung], r = L.rec, S = SPORTS[r.sport];
    tx(g, `RUNG ${L.rung + 1} · ROUND ${Math.min(3, D.w + D.l + 1)}`, 640, 46, d(40), '#ffd23f');
    athlete(g, r.sport, 220, 330, 1.25, r.look || S.c, { acc: accKey(r) }); athlete(g, r.sport, 1060, 330, 1.25, o.look, { noAcc: true });
    tx(g, r.name.toUpperCase(), 220, 520, d(34), '#fff'); tx(g, `${r.O} OVR`, 220, 556, d(28), ratingC(r.O));
    tx(g, `"${o.nick.toUpperCase()}"`, 1060, 520, d(34), '#fff'); tx(g, `${o.name} · ${o.O} OVR`, 1060, 556, f(16, 800), '#cfd8e0');
    for (let i = 0; i < 2; i++) { g.fillStyle = i < D.w ? '#3ddc84' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(190 + i * 60, 600, 16, 0, 7); g.fill(); g.fillStyle = i < D.l ? '#ff5f6a' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(1030 + i * 60, 600, 16, 0, 7); g.fill(); }
    if (D.end) { const won = D.w >= 2; dim(g, .5); tx(g, won ? 'DUEL WON!' : 'DUEL LOST', 640, 340, d(90), won ? '#3ddc84' : '#ff8a8a'); return; }
    if (D.mg) drawMG(g, D.mg);
  }
  function drawArena(g) {
    const A = arena, r = A.rec, S = SPORTS[r.sport];
    tx(g, 'THE ARENA', 640, 44, d(58), '#ff5fa2'); tx(g, 'Real players\' legends. Stat against stat, three rounds, rating on the line.', 640, 84, f(18, 700), '#9fb0d0');
    card(g, r, 210, 360, .82, { ph: 0 });
    tx(g, r.rating ? `RATING ${r.rating}` : 'UNRANKED', 210, 560, d(32), '#ff8ac8'); tx(g, `${r.w || 0} wins · ${r.l || 0} losses`, 210, 592, f(15, 800), '#cfd8e0');
    if (A.away) tx(g, `While you were away: challenged ${A.away.w + A.away.l} times, ${A.away.w}-${A.away.l}`, 210, 620, f(13, 800), '#ffd23f');
    const mid = 640;
    if (A.status === 'publishing' || A.status === 'finding') tx(g, A.status === 'publishing' ? 'Entering the Arena...' : 'Finding an opponent...', mid, 340, d(40), `rgba(255,255,255,${.6 + Math.sin(t * 5) * .3})`);
    if (A.status === 'offline') { tx(g, A.err || 'Offline', mid, 300, f(20, 800), '#ff8a8a'); button(g, 'arenaretry', { x: mid - 150, y: 340, w: 300, h: 70 }, 'TRY AGAIN', '#ff5fa2'); }
    if (A.status === 'empty') { tx(g, 'No other legends here yet!', mid, 280, d(36), '#fff'); g.font = f(17, 700); wrap(g, 'You are one of the first. Your legend is now in the Arena, so other players will face them. Come back later, or try the Legends Ladder.', mid, 320, 420, 24, '#cfd8e0', 'center'); button(g, 'find', { x: mid - 150, y: 420, w: 300, h: 70 }, 'LOOK AGAIN', '#ff5fa2'); }
    if (A.status === 'ready') { button(g, 'find', { x: mid - 180, y: 260, w: 360, h: 110 }, 'FIND OPPONENT', '#ff5fa2', 'A real player\'s legend near your rating'); }
    if (A.status === 'tape' && A.opp) drawTape(g);
    if (A.status === 'result') drawResult(g);
    // the leaderboard
    panel(g, 920, 120, 330, 500, 'rgba(255,255,255,.12)', 16); tx(g, `TOP ${S.name} LEGENDS`, 1085, 148, d(26), '#ffb02e');
    if (!A.top) tx(g, '...', 1085, 300, d(30), '#5a6a8a'); else if (!A.top.length) tx(g, 'Nobody yet', 1085, 300, f(16), '#5a6a8a');
    else A.top.slice(0, 10).forEach((q, i) => { const y = 186 + i * 42, me = q.id === r.arenaId; rr(g, 932, y - 18, 306, 36, 8, me ? 'rgba(255,95,162,.25)' : 'rgba(255,255,255,.04)'); tx(g, `${i + 1}`, 950, y, d(22), '#7a8aa8'); tx(g, q.name, 972, y, f(15, 800), me ? '#ff8ac8' : '#fff', 'left'); tx(g, `${q.O} · ${q.rating}`, 1228, y, f(14, 900), '#ffd23f', 'right'); });
    if (A.status !== 'tape') button(g, 'home', { x: 1040, y: 636, w: 210, h: 60 }, 'MENU', '#1f2a46', null, '#eef1f8');
    if (A.status === 'ready' || A.status === 'empty' || A.status === 'result') button(g, 'hofa', { x: 820, y: 636, w: 210, h: 60 }, 'OTHER LEGEND', '#1f2a46', null, '#eef1f8');
  }
  function drawTape(g) {
    const A = arena, o = A.opp, r = A.rec, S = SPORTS[r.sport], So = SPORTS[o.sport] || S, k = A.tt;
    panel(g, 400, 116, 500, 520, '#ff5fa2', 16);
    tx(g, 'TALE OF THE TAPE', 650, 144, d(30), '#ffb02e');
    g.save(); g.beginPath(); g.roundRect(400, 156, 500, 150, 0); g.clip(); athlete(g, o.sport, 540, 236, .62, o.look, { acc: accKey(o) }); athlete(g, r.sport, 760, 236, .62, r.look, { acc: accKey(r) }); g.restore();
    tx(g, o.name.toUpperCase(), 520, 316, d(26), '#fff'); tx(g, `${o.O} OVR · ${So.name} · ${o.rating}`, 520, 340, f(12, 900), '#ff8ac8'); tx(g, 'VS', 650, 230, d(40), '#ffd23f');
    tx(g, 'YOU', 790, 316, d(26), '#fff'); tx(g, `${r.O} OVR`, 790, 340, f(12, 900), '#ff8ac8');
    let mine = 0, theirs = 0;
    S.at.forEach((a, i) => { const y = 380 + i * 34, show = k > .4 + i * .3; if (!show) return; const m = (r.r || [])[i] || r.O, th = (o.r || [])[i] || o.O; if (m > th) mine++; else if (th > m) theirs++;
      tx(g, String(th), 470, y, d(28), th > m ? '#ffd23f' : '#7a8aa8'); tx(g, a.toUpperCase() + (o.sport !== r.sport ? ' / ' + So.at[i].slice(0, 8).toUpperCase() : ''), 650, y, f(12, 900), '#9fb0d0'); tx(g, String(m), 830, y, d(28), m > th ? '#3ddc84' : '#7a8aa8'); });
    if (k > 2.4) { tx(g, `${mine} - ${theirs}`, 650, 596, d(30), mine >= theirs ? '#3ddc84' : '#ff8a8a'); button(g, 'fight', { x: 520, y: 640, w: 260, h: 64 }, 'FIGHT ▶', '#ffd23f'); button(g, 'find', { x: 400, y: 640, w: 110, h: 64 }, 'SKIP', '#1f2a46', null, '#eef1f8'); }
  }
  function drawResult(g) {
    const A = arena, B2 = A.battle, o = A.opp;
    panel(g, 400, 140, 500, 470, A.won ? '#3ddc84' : '#ff5f6a', 16);
    tx(g, A.won ? 'VICTORY!' : 'DEFEAT', 650, 200, d(80), A.won ? '#3ddc84' : '#ff8a8a');
    tx(g, `vs ${o.name} · ${B2.me}-${B2.them}`, 650, 256, f(20, 800), '#fff');
    B2.log.forEach((L2, i) => tx(g, `Round ${i + 1}: you ${L2.my}, them ${L2.their}  ${L2.won ? '✓' : '✗'}`, 650, 300 + i * 30, f(16, 800), L2.won ? '#bff5d6' : '#ffb0b0'));
    tx(g, A.delta == null ? 'Saving...' : A.delta === 'x' ? 'Could not save the result (offline).' : `Rating ${A.delta >= 0 ? '+' : ''}${A.delta} → ${A.rec.rating}`, 650, 410, d(34), A.delta > 0 ? '#ffd23f' : '#cfd8e0');
    if (A.won) tx(g, '+4 coins', 650, 446, f(16, 800), '#ffd23f');
    button(g, 'find', { x: 470, y: 500, w: 360, h: 84 }, 'NEXT OPPONENT', '#ff5fa2');
  }
  function drawBattle(g) {
    const A = arena, B2 = A.battle, r = A.rec, o = A.opp, L2 = B2.log[B2.log.length - 1], since = B2.show != null ? B2.show : 9, ent = clamp((t - (B2.t0 ?? (B2.t0 = t))) / .6, 0, 1), over = B2.me >= 2 || B2.them >= 2;
    tx(g, `${r.name.toUpperCase()}  vs  ${o.name.toUpperCase()}`, 640, 40, d(36), '#ff5fa2');
    const hitMe = L2 && !L2.won && since < .5, hitThem = L2 && L2.won && since < .5, sh = k => k ? (R0() - .5) * 16 * (.5 - since) : 0;
    const winBig = (me) => over && (me ? B2.me >= 2 : B2.them >= 2) ? 1.12 + Math.sin(t * 3) * .02 : 1;
    card(g, { ...r, tier: '' }, lp(-200, 250, ent) + sh(hitMe), 330 + sh(hitMe), .92 * winBig(true), { ph: 0, glow: L2 && L2.won && since < 1.2 ? '#3ddc84' : null, crack: B2.them >= 2 });
    card(g, { ...o, tier: '' }, lp(1480, 1030, ent) + sh(hitThem), 330 + sh(hitThem), .92 * winBig(false), { ph: .7, glow: L2 && !L2.won && since < 1.2 ? '#ff5f6a' : null, crack: B2.me >= 2 });
    for (let i = 0; i < 2; i++) { g.fillStyle = i < B2.me ? '#3ddc84' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(220 + i * 60, 620, 16, 0, 7); g.fill(); g.fillStyle = i < B2.them ? '#ff5f6a' : 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(1000 + i * 60, 620, 16, 0, 7); g.fill(); }
    // the stat being fought over, with a lightning VS between the cards
    if (B2.mine != null && !over) { const i = B2.idx[B2.round] ?? B2.idx[B2.idx.length - 1], nm = SPORTS[r.sport].at[i] || '';
      tx(g, nm.toUpperCase(), 640, 150, d(30), '#9fb0d0'); tx(g, String(B2.mine), 560, 220, d(70), ratingC(B2.mine)); tx(g, String(B2.theirs), 720, 220, d(70), ratingC(B2.theirs));
      g.strokeStyle = `rgba(255,${(200 + Math.sin(t * 20) * 55) | 0},80,.9)`; g.lineWidth = 4; g.beginPath(); g.moveTo(640, 170); for (let k = 1; k <= 6; k++) g.lineTo(640 + (k % 2 ? 10 : -10) + (R0() - .5) * 6, 170 + k * 18); g.stroke(); tx(g, 'VS', 640, 300, d(54), '#ffd23f', 'center', 6); }
    if (B2.mg) return drawMG(g, B2.mg);
    if (L2 && !over) { dim(g, .35); tx(g, `YOU: ${L2.my.toUpperCase()}`, 640, 330, d(40), L2.my === 'miss' ? '#ff8a8a' : '#3ddc84'); tx(g, `THEM: ${L2.their.toUpperCase()}`, 640, 380, d(40), L2.their === 'miss' ? '#7a8aa8' : '#ff8a8a'); const s2 = 1 + Math.max(0, .3 - since) * 2; g.save(); g.translate(640, 460); g.scale(s2, s2); tx(g, L2.won ? 'ROUND TO YOU!' : 'ROUND TO THEM', 0, 0, d(60), L2.won ? '#ffd23f' : '#ff5f6a', 'center', 6); g.restore(); }
    if (over) { const s2 = 1 + Math.max(0, .3 - since) * 2; g.save(); g.translate(640, 220); g.scale(s2, s2); tx(g, B2.me >= 2 ? 'YOUR CARD WINS!' : 'THEIR CARD WINS', 0, 0, d(64), B2.me >= 2 ? '#ffd23f' : '#ff5f6a', 'center', 8); g.restore(); }
  }


  /* ---------- kit hooks ---------- */
  /* ---------- TEAMS: your legends of one sport form a team and play a season against made-up teams. Wins earn SCOUT
     TOKENS that start the reel at 2× luck (4× after a three-win streak, 8× for winning the final), and a team level
     that makes LUCK tiles turn up a little more often on every reel.
     A game plays out on a live broadcast (scoreboard, a top-down view of the play, the play-by-play), stops halfway for a
     DEFENSIVE STOP you play, then you CALL THE PLAY for the last possession: three plays, each its own mini-game, and the
     scouting report says which one their defense is weak against. ---------- */
  const TEAM_N = 5, SEASON_G = 10, ROOKIE = 65;
  const MASCOTS = ['Comets', 'Vipers', 'Titans', 'Owls', 'Wolves', 'Storm', 'Kings', 'Rockets', 'Foxes', 'Bulldogs', 'Hornets', 'Sharks'];
  const PTS = { hoops: { base: 86, spread: 22, unit: 2, cl: [3, 2], per: 'Q' }, gridiron: { base: 17, spread: 14, unit: 7, cl: [7, 3], per: 'Q' }, soccer: { base: 1, spread: 2, unit: 1, cl: [1, 1], per: 'H' }, hockey: { base: 2, spread: 2, unit: 1, cl: [1, 1], per: 'P' }, diamond: { base: 3, spread: 3, unit: 1, cl: [2, 1], per: 'INN ' } };
  const POS = { hoops: ['PG', 'SG', 'SF', 'PF', 'C'], gridiron: ['QB', 'RB', 'WR', 'TE', 'LB'], soccer: ['ST', 'LW', 'CM', 'CB', 'GK'], hockey: ['C', 'LW', 'RW', 'D', 'G'], diamond: ['P', 'C', 'SS', 'CF', '1B'] };
  const PLAYS = {
    hoops: [['Iso for the star', 'bar'], ['Pick and roll', 'pass'], ['Fast break', 'lane'], ['Corner three', 'aim'], ['Post him up', 'mash']],
    gridiron: [['Hail mary', 'power'], ['Quick slants', 'pass'], ['Run it up the middle', 'lane'], ['Play action', 'combo'], ['Back-shoulder throw', 'aim']],
    soccer: [['Tiki-taka', 'pass'], ['Counter attack', 'lane'], ['Long-range screamer', 'power'], ['Cross and header', 'aim'], ['Take on the defender', 'combo']],
    hockey: [['Cycle the puck', 'pass'], ['Breakaway', 'lane'], ['One-timer', 'bar'], ['Top shelf', 'aim'], ['Crash the net', 'mash']],
    diamond: [['Swing away', 'bar'], ['Power swing', 'power'], ['Hit and run', 'lane'], ['Squeeze bunt', 'aim'], ['Work the count', 'combo']] };
  const SKILL = { bar: ['⏱️', 'TIMING'], power: ['💥', 'POWER'], aim: ['🎯', 'AIM'], combo: ['🕹️', 'COMBO'], mash: ['💪', 'STRENGTH'], pass: ['🤝', 'PASSING'], lane: ['⚡', 'SPEED'], read: ['🛡️', 'DEFENSE'] };
  const READS = [['OPEN', '#3ddc84', -.15, 'Their defense is weak here'], ['EVEN', '#9fb0d0', 0, 'A fair fight'], ['COVERED', '#ff6a6a', .12, 'They are ready for this one']];
  const TEAMS = () => { const L = SAVE(); if (!L.team) L.team = { lvl: 1, xp: 0, tok: { 2: 0, 4: 0, 8: 0 }, rost: {}, sea: {}, won: {}, streak: 0, banners: [] }; return L.team; };
  // a bug for a short while on Nov 29 drew drafted ratings as NaN: tidy anything it left in a save (stray team keys, a legend with a broken number)
  function repairSave() {
    const L = SAVE(); if (L.team && L.team.rost) for (const k of Object.keys(L.team.rost)) if (!SPORTS[k]) delete L.team.rost[k];
    for (const h of L.hof || []) { if (!SPORTS[h.sport]) continue; if (Array.isArray(h.r)) h.r = h.r.map(v => Number.isFinite(v) ? v : 70); if (!Number.isFinite(h.O)) h.O = Array.isArray(h.r) && h.r.length ? wavg(h.r, h.sport) : 70; if (!Number.isFinite(h.legacy)) h.legacy = 0; if (!h.tier) h.tier = TIERS.filter(x => h.legacy >= x[0]).pop()[1]; }
  }
  const teamNeed = l => 80 + l * 40, luckBonus = () => Math.min(.03, (TEAMS().lvl - 1) * .003);
  let team = null, tgame = null, teamPage = 0;
  const rosterOf = sp => { const T = TEAMS(), L = SAVE(), ids = (T.rost[sp] || []).filter(id => L.hof.some(h => h.id === id)); T.rost[sp] = ids; return ids.map(id => L.hof.find(h => h.id === id)); };
  function rookies(sp) { const r = seeded(Object.keys(SPORTS).indexOf(sp) * 131 + 9); return Array.from({ length: TEAM_N }, () => ({ name: FN[Math.floor(r() * FN.length)] + ' ' + LN[Math.floor(r() * LN.length)], O: ROOKIE, rookie: true, look: { skin: Math.floor(r() * 6), hair: Math.floor(r() * 8), hc: Math.floor(r() * 6), c1: 4, c2: 8, build: 1, num: 10 + Math.floor(r() * 80) } })); }
  function lineup(sp) { const ros = rosterOf(sp).slice().sort((a, b) => b.O - a.O), rk = rookies(sp); return [...ros, ...rk.slice(0, TEAM_N - ros.length)]; }
  // chemistry: +1 for each pair sharing a trait (up to +3), +1 for a crowned legend (beat the ladder or went beyond)
  function teamChem(sp) { const ros = rosterOf(sp); let c = 0; for (let i = 0; i < ros.length; i++) for (let j = i + 1; j < ros.length; j++) if (ros[i].trait && ros[i].trait === ros[j].trait) c++; return Math.min(3, c) + (ros.some(r => r.goat || r.titan) ? 1 : 0); }
  const teamOvr = sp => Math.round(lineup(sp).reduce((a, r) => a + r.O, 0) / TEAM_N) + teamChem(sp);
  const seaOf = sp => { const T = TEAMS(), s = T.sea[sp] || (T.sea[sp] = { n: 1, g: 0, w: 0, l: 0 }); if (!s.hist) s.hist = []; return s; };
  const lastName = n => (n.split(' ')[1] || n).toUpperCase();
  function oppAt(sp, i) {
    const s = seaOf(sp), T = TEAMS(), fin = i >= SEASON_G, r = seeded(1 + Math.imul(Object.keys(SPORTS).indexOf(sp) * 977 + s.n * 61 + i * 7 + 1, 2654435761) >>> 1), r0 = r(), tw = Math.min(8, (T.won[sp] || 0) * 2);
    const name = CLUBS[Math.floor(r() * CLUBS.length)] + ' ' + MASCOTS[Math.floor(r() * MASCOTS.length)], O = Math.round(fin ? 92 + tw : 66 + i * 2.6 + tw);
    const k1 = Math.floor(r() * TEAM.length); let k2 = Math.floor(r() * TEAM.length); if (k2 === k1) k2 = (k1 + 5) % TEAM.length;
    return { name, O, fin, c1: TEAM[k1], c2: TEAM[k2], ini: name.split(' ').slice(0, 2).map(w => w[0]).join(''), look: { skin: Math.floor(r() * 6), hair: Math.floor(r() * 8), hc: Math.floor(r() * 6), c1: k1, c2: k2, build: 1, num: Math.floor(r() * 99) } };
  }
  const oppOf = sp => oppAt(sp, seaOf(sp).g);
  function openTeams() { { const L = SAVE(); if (!L.teamSeen) { L.teamSeen = 1; K.persist(); } } team = { sp: SPORTS[sport] ? sport : 'hoops' }; teamPage = 0; mode = 'team'; K.sfx(600, .06, 'triangle', .06); }
  function toggleRoster(rec) { if (!rec || rec.sport !== team.sp) return; const T = TEAMS(), ids = T.rost[team.sp] || (T.rost[team.sp] = []), i = ids.indexOf(rec.id);
    if (i >= 0) { ids.splice(i, 1); K.sfx(400, .05, 'square', .04); } else if (ids.length >= TEAM_N) { msg = { t: 'Your team is full: tap a player in the starting five to bench them.', k: 0 }; K.sfx(180, .08, 'square', .05); } else { ids.push(rec.id); K.sfx(700, .06, 'triangle', .06); } K.persist(); }

  /* ---- a game ---- */
  function startTeamGame() {
    const sp = team.sp; sport = sp; const me = teamOvr(sp), op = oppOf(sp), P = PTS[sp], p = clamp(.5 + (me - op.O) * .03, .12, .88), lu = lineup(sp);
    const r = R0() + (p - .5) * .9, du = r < .14 ? -2 : r < .38 ? -1 : r < .62 ? 0 : r < .86 ? 1 : 2, base = P.base + Math.floor(R0() * P.spread), them = base, mine = Math.max(0, base + du * P.unit);
    const nP = sp === 'diamond' ? 9 : sp === 'soccer' ? 2 : sp === 'hockey' ? 3 : 4, split = tot => { const a = Array(nP).fill(0); for (let i = 0; i < tot / P.unit; i++) a[Math.floor(R0() * nP)] += P.unit; a[nP - 1] += tot - a.reduce((x, y) => x + y, 0); return a; };
    const star = lu.filter(x => !x.rookie)[0] || lu[0], on = op.name.split(' ').pop();
    const plays = Array.from({ length: 8 }, () => { const ours = R0() < p, who = R0() < .6 ? star : lu[Math.floor(R0() * TEAM_N)], wn = lastName(who.name);
      return { ours, txt: ours ? pick([`${wn} scores!`, `${wn} comes up huge!`, `${wn} takes over!`, `Big play by ${wn}!`, `${wn} makes it look easy`]) : pick([`The ${on} hit back`, `The ${on} answer`, `The ${on} close the gap`, `The ${on} have some momentum`]) }; });
    const opts = PLAYS[sp].slice().sort(() => R0() - .5).slice(0, 3), rd = [0, 1, 2].sort(() => R0() - .5);
    tgame = { sp, op, p, me, star, sn: lastName(star.name), a: split(mine), b: split(them), mine, them, t: 0, T: 6.5, plays, mg: null, phase: 'sim', stopped: false, calls: opts.map((o, i) => ({ name: o[0], type: o[1], rd: READS[rd[i]] })) };
    mode = 'tgame'; K.sfx(220, .5, 'sawtooth', .04, 400);
  }
  // the score so far, period by period, as the broadcast plays out
  function tScore(G) {
    const nP = G.a.length, k = G.phase === 'sim' || G.phase === 'stop' ? clamp(G.t / G.T, 0, 1) : 1, sh = Math.min(nP, Math.floor(k * nP + 1e-3)), sum = (a, n) => a.slice(0, n).reduce((x, y) => x + y, 0), part = a => sh < nP ? a[sh] * (k * nP - sh) : 0;
    return G.phase === 'result' ? [G.mine, G.them, nP] : [Math.round(sum(G.a, sh) + part(G.a)), Math.round(sum(G.b, sh) + part(G.b)), sh];
  }
  const situation = G => { const df = G.mine - G.them; return df > 0 ? `Up ${df}. Put it away!` : df < 0 ? `Down ${-df}. Last chance!` : 'Tied. Win it right here!'; };
  function teamStop() {
    const G = tgame, [sa, sb, sh] = tScore(G); G.phase = 'stop';
    G.mg = MG('read', clamp(.4 + (G.op.O - G.me) * .03, .05, .9), { title: 'DEFENSIVE STOP', sub: `The ${G.op.name.split(' ').pop()} attack. Read the real move. Don't bite on the fake!`, foe: G.op.look });
    G.mg.jb = { a: sa, b: sb, c: PTS[G.sp].per + Math.min(G.a.length, sh + 1), k: 'DEFENSE' };
  }
  function stopDone() {
    const G = tgame, P = PTS[G.sp], res = G.mg.res, i = G.a.length - 1; G.mg = null; G.phase = 'sim'; G.stopT = 0;
    if (res === 'perfect') { G.a[i] += P.unit; G.mine += P.unit; G.stopMsg = ['STEAL AND SCORE!', '#3ddc84']; }
    else if (res === 'hit') G.stopMsg = ['STOP! NO SCORE', '#3ddc84'];
    else { G.b[i] += P.unit; G.them += P.unit; G.stopMsg = ['THEY SCORE', '#ff8a8a']; }
  }
  function pickCall(i) {
    const G = tgame, c = G && G.calls[i]; if (!c || G.phase !== 'call') return; G.callI = i;
    G.phase = 'clutch'; G.mg = MG(c.type, clamp(.45 + (G.op.O - G.me) * .03 + (G.op.fin ? .08 : 0) + c.rd[2], .03, .95), { title: `CLUTCH: ${G.sn}`, sub: `${c.name} · ${situation(G)}`, big: true, foe: G.op.look });
    G.mg.jb = { a: G.mine, b: G.them, c: G.op.fin ? 'THE FINAL' : 'LAST PLAY', k: c.rd[0] }; K.sfx(660, .08, 'triangle', .06);
  }
  function mvpLine(G) { const m = G.mine, sp = G.sp; return sp === 'hoops' ? `${Math.max(8, Math.round(m * .34))} PTS · ${3 + m % 7} REB · ${2 + m % 5} AST` : sp === 'gridiron' ? `${180 + (m * 7) % 160} YDS · ${Math.max(1, Math.round(m / 7 * .6))} TD` : sp === 'diamond' ? `${1 + m % 3} FOR 4 · ${Math.max(1, Math.ceil(m / 2))} RBI` : `${Math.max(m ? 1 : 0, Math.ceil(m * .6))} GOALS · ${m % 3} ASSISTS`; }
  function teamGameDone() {
    const G = tgame, P = PTS[G.sp], res = G.mg.res; G.mg = null; G.clutchRes = res;
    if (res === 'perfect') G.mine += P.cl[0]; else if (res === 'hit') G.mine += P.cl[1];
    if (R0() < (1 - G.p) * .7) G.them += P.unit;
    let won = G.mine > G.them; if (G.mine === G.them) { G.ot = true; won = R0() < G.p; if (won) G.mine += P.unit; else G.them += P.unit; }
    const T = TEAMS(), s = seaOf(G.sp); G.won = won; G.phase = 'result'; G.mvp = mvpLine(G); G.rt = 0;
    let tok = 0, xp = won ? 30 : 10;
    if (G.op.fin) { if (won) { tok = 8; T.won[G.sp] = (T.won[G.sp] || 0) + 1; T.banners.push({ sp: G.sp, n: s.n, day: dayNo() }); xp = 120; K.coin(20); } s.n++; s.g = 0; s.w = 0; s.l = 0; s.hist = []; }
    else { s.g++; if (won) s.w++; else s.l++; s.hist.push(won ? 'W' : 'L'); }
    if (won) { T.streak++; if (!tok) tok = T.streak % 3 === 0 ? 4 : 2; K.coin(3); } else T.streak = 0;
    if (tok) T.tok[tok] = (T.tok[tok] || 0) + 1; G.tok = tok;
    T.xp += xp; let up = false; while (T.xp >= teamNeed(T.lvl)) { T.xp -= teamNeed(T.lvl); T.lvl++; up = true; } G.lvlUp = up; G.xp = xp;
    gainXP(won ? 20 : 6, 'Team'); streak(); K.persist();
    if (won) { K.chime(523, G.op.fin ? [0, 4, 7, 12, 16, 19] : [0, 4, 7, 12]); K.burst(640, 220, ['#ffd23f', '#fff', SPORTS[G.sp].c], G.op.fin ? 90 : 50, 520); if (G.op.fin) K.shake(10); } else K.sfx(200, .5, 'sawtooth', .05, -80);
  }
  function updateTeam(dt) {
    const G = tgame; if (!G) return;
    if (G.stopT != null) G.stopT += dt; if (G.rt != null) G.rt += dt;
    if (G.phase === 'sim') {
      G.t += dt;
      if (!G.stopped && G.t >= G.T * .55) { G.stopped = true; G.t = G.T * .55; teamStop(); }
      else if (G.t >= G.T) { G.t = G.T; G.phase = 'call'; if (K.bot) pickCall(Math.max(0, G.calls.findIndex(c => c.rd[0] === 'OPEN'))); }
    } else if ((G.phase === 'stop' || G.phase === 'clutch') && mgUpdate(G.mg, dt)) { if (G.phase === 'stop') stopDone(); else teamGameDone(); }
  }
  // use a Scout Token on the reel: the biggest one you have, before the next spin
  function useScout() {
    const T = TEAMS(), k = [8, 4, 2].find(n => T.tok[n] > 0); if (!k || !build || reel || build.pro || build.luck > 1 || build.slots.every(Boolean)) return;
    T.tok[k]--; build.luck = k; build.luckFx = { t0: t, L: k }; K.chime(440 + Math.log2(k) * 60, [0, 4, 7, 12]); K.shake(4 + k / 2); K.persist();
    msg = { t: `SCOUT TOKEN: the next spin starts at ${k}× luck!`, k: 0 };
  }
  const scoutBest = () => { const T = TEAMS(); return [8, 4, 2].find(n => T.tok[n] > 0) || 0; };
  const scoutN = () => { const T = TEAMS(); return (T.tok[2] || 0) + (T.tok[4] || 0) + (T.tok[8] || 0); };

  /* ---- the three team mini-games: PASS (find the open teammate), LANE (fast break through the defense), READ (defensive stop) ---- */
  const PASS_SPOTS = [[440, 485], [520, 335], [760, 335], [840, 485], [640, 550]], LANE_X = [500, 640, 780], READ_BTN = [[460, 612], [640, 612], [820, 612]];
  function passNext(M) { let o; do { o = Math.floor(R0() * 5); } while (o === M.hold); M.open = o; M.wt = -M.delay; }
  function mgPick(M, i) {
    if (!M || M.res) return;
    if (M.type === 'pass') {
      if (i === M.hold || i < 0 || i > 4) return;
      if (i !== M.open || M.wt < 0) { M.lost = i; return mgEnd(M, 'miss'); }
      if (M.wt < M.win * .5) M.fast++; M.from = M.hold; M.hold = i; M.bt = 0; M.at++; K.sfx(620 + M.at * 80, .06, 'triangle', .06);
      if (M.at >= M.n) return mgEnd(M, M.fast >= M.n ? 'perfect' : 'hit'); M.open = -1; passNext(M); return;
    }
    if (M.type === 'lane') { const n = clamp(i, 0, 2); if (n !== M.lane) { M.lane = n; K.sfx(500, .03, 'square', .03); } return; }
    if (M.type === 'read') {
      const C = M.cue; if (!C) return;
      if (C.fake) { M.bit = true; return mgEnd(M, 'miss'); }
      if (i !== C.dir) return mgEnd(M, 'miss');
      if (C.t < M.win * .5) M.fast++; M.at++; M.cue = null; M.wait = .45 + R0() * .45; K.sfx(700 + M.at * 90, .06, 'triangle', .06); K.burst(READ_BTN[i][0], READ_BTN[i][1], ['#3ddc84', '#fff'], 14, 260, { life: .4 });
      if (M.at >= M.n) mgEnd(M, M.fast >= M.n ? 'perfect' : 'hit');
    }
  }
  function mgInitT(M) {
    if (M.type === 'pass') { Object.assign(M, { n: 3 + Math.round(M.diff * 1.4), at: 0, hold: 4, from: 4, bt: 1, open: -1, win: lp(1.4, .7, M.diff) * M.big, wt: 0, delay: .35, fast: 0 }); passNext(M); }
    if (M.type === 'lane') Object.assign(M, { lane: 1, lx: 1, waves: [], n: 4 + Math.round(M.diff * 3), sent: 0, cleared: 0, sp: lp(360, 600, M.diff) / M.big, gap: lp(1.05, .66, M.diff) * M.big, nt: .5, stars: 0 });
    if (M.type === 'read') Object.assign(M, { n: 3, at: 0, fast: 0, cue: null, wait: .8, win: lp(1, .5, M.diff) * M.big, fakeP: lp(.25, .5, M.diff), lean: 0 });
  }
  function mgStepT(M, dt) {
    if (M.type === 'pass') { M.bt = Math.min(1, M.bt + dt * 4); if (M.open >= 0) { M.wt += dt; if (M.wt > M.win) { M.lost = M.open; mgEnd(M, 'miss'); } } }
    if (M.type === 'lane') {
      M.lx += (M.lane - M.lx) * Math.min(1, dt * 14);
      if (M.sent < M.n && (M.nt -= dt) <= 0) { const two = R0() < .25 + M.diff * .5, free = Math.floor(R0() * 3), other = (free + 1 + Math.floor(R0() * 2)) % 3; M.waves.push({ y: 226, bl: [0, 1, 2].map(i => i !== free && (two || i === other)), star: R0() < .6 ? free : -1, done: false }); M.sent++; M.nt = M.gap; }
      for (const w of M.waves) {
        w.y += M.sp * dt;
        if (!w.done && w.y >= 545) { w.done = true; if (w.bl[M.lane]) { M.crash = M.lane; mgEnd(M, 'miss'); return; } if (w.star === M.lane) { M.stars++; w.star = -1; K.sfx(988, .07, 'triangle', .06); K.burst(LANE_X[M.lane], 545, ['#ffd23f', '#fff'], 10, 200, { life: .35 }); } }
        if (w.y > 650 && !w.gone) { w.gone = true; M.cleared++; }
      }
      if (M.cleared >= M.n) mgEnd(M, M.stars >= Math.ceil(M.n * .5) ? 'perfect' : 'hit');
    }
    if (M.type === 'read') {
      const C = M.cue;
      if (!C) { if ((M.wait -= dt) <= 0) { const fake = !M.lastFake && R0() < M.fakeP; M.cue = { dir: Math.floor(R0() * 3), fake, t: 0 }; M.lastFake = fake; } }
      else { C.t += dt; if (C.fake && C.t > .5) { M.cue = null; M.wait = .22; } else if (!C.fake && C.t > M.win) mgEnd(M, 'miss'); }
      M.lean += ((M.cue ? [-1, 0, 1][M.cue.dir] * (M.cue.fake ? .45 : 1) : 0) - M.lean) * Math.min(1, dt * 12);
    }
  }
  function mgTapT(M, x, y) {
    if (M.type === 'pass') { if (x == null) { if (M.open >= 0 && M.wt >= 0) mgPick(M, M.open); return; } let bi = -1, bd = 70; PASS_SPOTS.forEach(([px, py], i) => { const dd = Math.hypot(x - px, y - py); if (dd < bd) { bd = dd; bi = i; } }); if (bi >= 0) mgPick(M, bi); return; }
    if (M.type === 'lane') { if (x != null) mgPick(M, x < 570 ? 0 : x < 710 ? 1 : 2); return; }
    if (M.type === 'read' && x != null) READ_BTN.forEach(([bx, by], i) => { if (Math.hypot(x - bx, y - by) < 72) mgPick(M, i); });
  }
  function mgKeyT(M, c, a) {
    const dg = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4 }[c];
    if (M.type === 'pass') { if (dg != null) return mgPick(M, dg); if ((c === 'Space' || c === 'Enter') && M.open >= 0 && M.wt >= 0) return mgPick(M, M.open); }
    if (M.type === 'lane') { if (a === 'left') return mgPick(M, M.lane - 1); if (a === 'right') return mgPick(M, M.lane + 1); }
    if (M.type === 'read') { if (dg != null && dg < 3) return mgPick(M, dg); const n = { left: 0, up: 1, down: 1, right: 2 }[a]; if (n != null) return mgPick(M, n); }
  }
  function mgBotT(M, good) {
    if (M.type === 'pass' && M.open >= 0 && M.wt > (good ? .15 : M.win * .6)) mgPick(M, M.open);
    if (M.type === 'lane') { const w = M.waves.find(q => !q.done && q.y > 300); if (w) { const free = [0, 1, 2].filter(i => !w.bl[i]), tgt = good && free.includes(w.star) ? w.star : free.sort((p, q) => Math.abs(p - M.lane) - Math.abs(q - M.lane))[0]; if (tgt !== M.lane) mgPick(M, M.lane + Math.sign(tgt - M.lane)); } }
    if (M.type === 'read' && M.cue && !M.cue.fake && M.cue.t > (good ? .2 : M.win * .7)) mgPick(M, M.cue.dir);
  }
  const starP = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  function drawMGT(g, M) {
    const S = SPORTS[sport];
    if (M.type === 'pass') {
      rr(g, 340, 236, 600, 360, 22, 'rgba(8,12,26,.62)', 'rgba(255,255,255,.22)', 2);
      g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3; g.beginPath(); g.arc(640, 244, 160, 0, Math.PI); g.stroke(); rr(g, 600, 238, 80, 12, 5, '#ff8a2e');
      PASS_SPOTS.forEach(([x, y], i) => {
        const open = i === M.open && M.wt >= 0, ux = 640 - x, uy = 250 - y, L0 = Math.hypot(ux, uy) || 1, far = open ? Math.min(1, M.wt * 5) : 0;
        const dx = x + ux / L0 * (30 + far * 40) - uy / L0 * far * 46, dy = y + uy / L0 * (30 + far * 40) + ux / L0 * far * 46;
        if (open && !M.res) { const k = clamp(1 - M.wt / M.win, 0, 1); g.fillStyle = 'rgba(61,220,132,.18)'; g.beginPath(); g.arc(x, y, 40 + Math.sin(t * 12) * 3, 0, TAU); g.fill(); g.strokeStyle = '#3ddc84'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 40, -Math.PI / 2, -Math.PI / 2 + TAU * k); g.stroke(); tx(g, 'OPEN!', x, y - 58, d(26), '#3ddc84'); }
        g.fillStyle = '#ff5f6a'; g.beginPath(); g.arc(dx, dy, 16, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#7a1a24'; g.fillRect(dx - 24, dy - 4, 48, 8);
        g.fillStyle = S.c; g.beginPath(); g.arc(x, y, 25, 0, TAU); g.fill(); g.strokeStyle = i === M.hold ? '#fff' : 'rgba(0,0,0,.45)'; g.lineWidth = i === M.hold ? 4 : 3; g.stroke();
        tx(g, String(i + 1), x, y + 1, d(26), '#141414'); if (M.res === 'miss' && M.lost === i) tx(g, '✕', x, y, d(70), '#ff4a4a');
      });
      const [fx, fy] = PASS_SPOTS[M.from], [hx, hy] = PASS_SPOTS[M.hold], k = M.bt; ball(g, sport, lp(fx, hx, k) + 20, lp(fy, hy, k) - 20 - Math.sin(k * Math.PI) * 50);
      for (let i = 0; i < M.n; i++) { g.fillStyle = i < M.at ? '#3ddc84' : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(640 - (M.n - 1) * 14 + i * 28, 622, 9, 0, TAU); g.fill(); }
      if (M.res === 'miss') tx(g, 'INTERCEPTED!', 640, 420, d(44), '#ff8a8a');
    }
    if (M.type === 'lane') {
      rr(g, 420, 222, 440, 400, 18, 'rgba(8,12,26,.62)', 'rgba(255,255,255,.22)', 2);
      g.save(); g.beginPath(); g.roundRect(420, 222, 440, 400, 18); g.clip();
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 3; g.setLineDash([24, 22]); g.lineDashOffset = -(M.t * M.sp) % 46; for (const x of [570, 710]) { g.beginPath(); g.moveTo(x, 222); g.lineTo(x, 622); g.stroke(); } g.setLineDash([]);
      for (const w of M.waves) { if (w.gone) continue; w.bl.forEach((b, i) => { if (!b) return; const x = LANE_X[i]; g.fillStyle = '#7a1a24'; g.fillRect(x - 36, w.y - 5, 72, 10); g.fillStyle = '#ff5f6a'; g.beginPath(); g.arc(x, w.y, 22, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2; g.stroke(); }); if (w.star >= 0) starP(g, LANE_X[w.star], w.y, 16, '#ffd23f'); }
      g.restore();
      const rx = 500 + M.lx * 140; g.save(); g.shadowColor = S.c; g.shadowBlur = 18; g.fillStyle = S.c; g.beginPath(); g.arc(rx, 560, 25, 0, TAU); g.fill(); g.restore(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(rx, 560, 25, 0, TAU); g.stroke(); ball(g, sport, rx + 22, 538);
      if (M.res === 'miss') tx(g, '💥', rx, 520, '52px system-ui', '#fff');
      tx(g, `${M.cleared}/${M.n}`, 440, 246, d(26), '#fff', 'left'); starP(g, 806, 246, 12, '#ffd23f'); tx(g, String(M.stars), 840, 246, d(26), '#ffd23f', 'right');
      tx(g, '◀ tap a lane ▶', 640, 648, f(15, 900), 'rgba(255,255,255,.55)');
    }
    if (M.type === 'read') {
      const C = M.cue; athlete(g, sport, 640 + M.lean * 80, 448, .9, M.ctx.foe, { noAcc: true });
      if (C && !M.res) { const x = 640 + [-240, 0, 240][C.dir], y = 266;
        if (C.fake) { g.globalAlpha = .6; tx(g, ['◀', '▲', '▶'][C.dir], x + Math.sin(t * 40) * 5, y, d(70), '#c58cff'); tx(g, 'jab...', x, y + 50, f(17, 900), '#c58cff'); g.globalAlpha = 1; }
        else { const k = clamp(1 - C.t / M.win, 0, 1); g.save(); g.shadowColor = '#ffd23f'; g.shadowBlur = 26; tx(g, ['◀', '▲', '▶'][C.dir], x, y, d(110), '#ffd23f'); g.restore(); tx(g, 'CUT!', x, y + 62, d(30), '#fff'); rr(g, x - 60, y + 82, 120, 8, 4, '#1f2a46'); rr(g, x - 60, y + 82, 120 * k, 8, 4, '#ffd23f'); } }
      else if (!M.res) tx(g, 'Read him... wait for the real move', 640, 266, f(18, 800), '#9fb0d0');
      if (M.bit) tx(g, 'BIT ON THE FAKE!', 640, 420, d(44), '#ff8a8a');
      READ_BTN.forEach(([x, y], i) => { const on = C && !C.fake && C.dir === i && !M.res; g.fillStyle = on ? 'rgba(255,210,63,.3)' : 'rgba(10,16,32,.7)'; g.beginPath(); g.arc(x, y, 52, 0, TAU); g.fill(); g.strokeStyle = on ? '#ffd23f' : 'rgba(255,255,255,.3)'; g.lineWidth = on ? 4 : 2; g.stroke(); tx(g, ['◀', '▲', '▶'][i], x, y - 8, d(36), '#fff'); tx(g, ['LEFT', 'DRIVE', 'RIGHT'][i], x, y + 26, f(12, 900), '#cfd8e0'); });
      for (let i = 0; i < M.n; i++) { g.fillStyle = i < M.at ? '#3ddc84' : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(612 + i * 28, 684, 9, 0, TAU); g.fill(); }
    }
  }

  /* ---- drawing: shared pieces ---- */
  function crest(g, x, y, r, c1, c2, label, fs) {
    g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-r, -r * .9); g.lineTo(r, -r * .9); g.lineTo(r, r * .15); g.quadraticCurveTo(r * .9, r * .8, 0, r * 1.12); g.quadraticCurveTo(-r * .9, r * .8, -r, r * .15); g.closePath();
    const gr = g.createLinearGradient(0, -r, 0, r); gr.addColorStop(0, shadeL(c1, .3)); gr.addColorStop(1, shadeL(c1, -.35)); g.fillStyle = gr; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0;
    g.lineWidth = Math.max(2, r * .13); g.strokeStyle = c2; g.stroke(); g.restore();
    g.save(); g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.55)'; g.font = d(fs || r * .9); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(label, x, y + 1); g.fillStyle = '#fff'; g.fillText(label, x, y + 1); g.restore();
  }
  function coin(g, x, y, r, n, have) {
    g.save(); if (have) { g.shadowColor = '#7dfcff'; g.shadowBlur = 14 + Math.sin(t * 4) * 6; }
    const gr = g.createRadialGradient(x - r * .35, y - r * .35, 2, x, y, r); gr.addColorStop(0, have ? '#f0ffff' : '#3a4a5a'); gr.addColorStop(.45, have ? '#7dfcff' : '#26324a'); gr.addColorStop(1, have ? '#137080' : '#141b2b');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); g.strokeStyle = have ? '#d8fdff' : 'rgba(255,255,255,.12)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r - 4, 0, TAU); g.stroke();
    tx(g, n + '×', x, y + 1, d(r * .85), have ? '#06323a' : '#5a6a8a');
  }
  // the broadcast scoreboard across the top, with each period underneath
  function scoreBug(g, G, sa, sb, sh) {
    const S = SPORTS[G.sp], P = PTS[G.sp], nP = G.a.length;
    g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; const gr = g.createLinearGradient(0, 14, 0, 112); gr.addColorStop(0, '#141c36'); gr.addColorStop(1, '#070b18'); rr(g, 240, 14, 800, 98, 22, gr); g.restore();
    rr(g, 240, 14, 800, 98, 22, null, 'rgba(255,255,255,.14)', 2); g.fillStyle = S.c; g.fillRect(262, 14, 340, 4); g.fillStyle = G.op.c1; g.fillRect(678, 14, 340, 4);
    crest(g, 290, 60, 26, S.c, '#ffffff', '★', 26); tx(g, `${S.name} LEGENDS`, 330, 48, d(22), '#fff', 'left'); tx(g, `TEAM ${G.me} OVR`, 330, 76, f(13, 900), S.c, 'left');
    crest(g, 990, 60, 26, G.op.c1, G.op.c2, G.op.ini, 22); tx(g, G.op.name.toUpperCase(), 950, 48, d(22), '#fff', 'right'); tx(g, `${G.op.O} OVR${G.op.fin ? ' · THE FINAL' : ''}`, 950, 76, f(13, 900), '#ff9a9a', 'right');
    tx(g, String(sa), 590, 58, d(58), sa > sb ? '#ffd23f' : '#fff'); tx(g, String(sb), 690, 58, d(58), sb > sa ? '#ffd23f' : '#fff'); tx(g, '-', 640, 56, d(36), '#5a6a8a');
    const lab = G.phase === 'result' ? (G.ot ? 'FINAL / OT' : 'FINAL') : G.phase === 'call' || G.phase === 'clutch' ? 'LAST PLAY' : `${P.per}${Math.min(nP, sh + 1)}`;
    rr(g, 590, 88, 100, 22, 11, G.phase === 'result' ? '#ffd23f' : '#ff3d5a'); tx(g, lab, 640, 100, f(12, 900), '#141414');
    const bw = nP > 4 ? 40 : 56, x0 = 640 - nP * bw / 2;
    for (let i = 0; i < nP; i++) { const x = x0 + i * bw, done = i < sh || G.phase === 'result'; rr(g, x + 2, 118, bw - 4, 30, 8, done ? 'rgba(20,28,54,.92)' : 'rgba(20,28,54,.5)', i === sh && G.phase === 'sim' ? '#ff3d5a' : 'rgba(255,255,255,.1)', 1.5);
      tx(g, P.per.trim() === 'INN' ? String(i + 1) : P.per + (i + 1), x + bw / 2, 126, f(9, 900), '#7a8aa8'); tx(g, done ? `${G.a[i]}-${G.b[i]}` : '·', x + bw / 2, 140, f(11, 900), done ? '#eef1f8' : '#5a6a8a'); }
  }
  // a top-down view of the play: two teams of dots and the ball, going end to end with the play-by-play
  function drawPitch(g, G, X, Y, W, H) {
    const sp = G.sp, S = SPORTS[sp], cs = { hoops: ['#c98a4a', '#bd7f42'], gridiron: ['#2f8a3e', '#2a7f38'], soccer: ['#2f9a46', '#2a8c3f'], hockey: ['#eef6ff', '#e2eefb'], diamond: ['#2f8a3e', '#2a7f38'] }[sp];
    g.save(); g.beginPath(); g.roundRect(X, Y, W, H, sp === 'hockey' ? 56 : 14); g.clip();
    for (let i = 0; i < 10; i++) { g.fillStyle = cs[i % 2]; g.fillRect(X + i * W / 10, Y, W / 10 + 1, H); }
    g.strokeStyle = sp === 'hockey' ? 'rgba(200,30,50,.75)' : 'rgba(255,255,255,.75)'; g.lineWidth = 2;
    if (sp !== 'diamond') { g.beginPath(); g.moveTo(X + W / 2, Y); g.lineTo(X + W / 2, Y + H); g.stroke(); g.beginPath(); g.arc(X + W / 2, Y + H / 2, H * .16, 0, TAU); g.stroke(); }
    if (sp === 'hoops') for (const s of [0, 1]) { g.strokeRect(s ? X + W - W * .16 : X, Y + H * .34, W * .16, H * .32); g.beginPath(); g.arc(s ? X + W : X, Y + H / 2, H * .42, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); g.stroke(); }
    if (sp === 'gridiron') { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X, Y, W * .08, H); g.fillRect(X + W * .92, Y, W * .08, H); for (let i = 0; i <= 10; i++) { const x = X + W * (.08 + i * .084); g.beginPath(); g.moveTo(x, Y); g.lineTo(x, Y + H); g.stroke(); } }
    if (sp === 'soccer') for (const s of [0, 1]) { g.strokeRect(s ? X + W - W * .14 : X, Y + H * .24, W * .14, H * .52); g.strokeRect(s ? X + W - W * .05 : X, Y + H * .38, W * .05, H * .24); }
    if (sp === 'hockey') { g.strokeStyle = 'rgba(40,80,220,.75)'; g.lineWidth = 4; for (const k of [.36, .64]) { g.beginPath(); g.moveTo(X + W * k, Y); g.lineTo(X + W * k, Y + H); g.stroke(); } g.strokeStyle = 'rgba(200,30,50,.75)'; g.lineWidth = 2; for (const k of [.07, .93]) { g.beginPath(); g.moveTo(X + W * k, Y); g.lineTo(X + W * k, Y + H); g.stroke(); } }
    const n = G.plays.length, k = G.phase === 'sim' || G.phase === 'stop' ? clamp(G.t / G.T, 0, .999) : .999, ei = Math.floor(k * n), u = k * n - ei, ev = G.plays[ei], dir = ev.ours ? 1 : -1, cx = X + W / 2, cy = Y + H / 2;
    const dot = (x, y, c, o) => { g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 2, y + 4, 9, 5, 0, 0, TAU); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.strokeStyle = o; g.lineWidth = 2; g.stroke(); };
    if (sp === 'diamond') {
      const hx = cx, hy = Y + H * .88, s = H * .34; g.fillStyle = '#b9824a'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + s, hy - s); g.lineTo(hx, hy - s * 2); g.lineTo(hx - s, hy - s); g.closePath(); g.fill();
      g.fillStyle = '#3a9a4a'; g.beginPath(); g.moveTo(hx, hy - s * .35); g.lineTo(hx + s * .65, hy - s); g.lineTo(hx, hy - s * 1.65); g.lineTo(hx - s * .65, hy - s); g.closePath(); g.fill();
      const bases = [[hx + s, hy - s], [hx, hy - s * 2], [hx - s, hy - s]]; g.fillStyle = '#fff'; for (const [bx, by] of [[hx, hy], ...bases]) g.fillRect(bx - 5, by - 5, 10, 10);
      const field = ev.ours ? G.op.c1 : S.c, bat = ev.ours ? S.c : G.op.c1;
      [[hx, hy - s], [hx + s * .9, hy - s * 1.15], [hx - s * .9, hy - s * 1.15], [hx + s * 1.6, hy - s * 2.3], [hx - s * 1.6, hy - s * 2.3]].forEach(([x, y], i) => dot(x + Math.sin(t * 2 + i) * 3, y, field, '#fff'));
      for (let b = 0; b < ei % 3; b++) dot(bases[b][0], bases[b][1] - 8, bat, '#141414'); dot(hx - 12, hy - 4, bat, '#141414');
      const ang = -Math.PI / 2 + Math.sin(ei * 2.3) * .7, dist = u * H * .95; ball(g, 'diamond', hx + Math.cos(ang) * dist, hy + Math.sin(ang) * dist - Math.sin(u * Math.PI) * 30);
    } else {
      const reach = Math.min(1, u * 1.25), bx = cx + dir * W * .42 * reach, by = cy + Math.sin(u * 9 + ei) * H * .2 * (1 - reach), shift = (bx - cx) * .55;
      const F = [[.08, 0], [.15, -.28], [.15, .28], [.26, -.12], [.26, .12]];
      F.forEach(([fx, fy], i) => { dot(cx - fx * W + shift + Math.sin(t * 2 + i) * 5, cy + fy * H + Math.cos(t * 1.7 + i * 2) * 5, S.c, '#fff'); dot(cx + fx * W + shift + Math.cos(t * 1.8 + i) * 5, cy - fy * H * .9 + Math.sin(t * 1.5 + i * 2) * 5, G.op.c1, '#141414'); });
      ball(g, sp === 'gridiron' ? 'gridiron' : sp, bx, by);
      if (u > .82) { const gx = cx + dir * W * .46, e = (u - .82) / .18; g.strokeStyle = `rgba(255,210,63,${1 - e})`; g.lineWidth = 4; g.beginPath(); g.arc(gx, cy, 14 + e * 40, 0, TAU); g.stroke(); }
    }
    g.restore(); rr(g, X, Y, W, H, sp === 'hockey' ? 56 : 14, null, 'rgba(255,255,255,.35)', 3);
  }

  /* ---- drawing: the team screen ---- */
  function drawTeam(g) {
    const sp = team.sp, S = SPORTS[sp], T = TEAMS(), L = SAVE(), ros = rosterOf(sp), lu = lineup(sp), s = seaOf(sp), op = oppOf(sp), ch = teamChem(sp), ov = teamOvr(sp), v = K.view;
    { const fg = g.createLinearGradient(0, 300, 0, 720); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, S.c + '2a'); g.fillStyle = fg; g.fillRect(v.x0, 300, v.x1 - v.x0, v.y1 - 300); }
    // championship banners hang from the rafters
    T.banners.slice(-7).forEach((bn, i) => { const bx = 640 + i * 58, c = SPORTS[bn.sp].c, sw = Math.sin(t * 1.3 + i) * 2; g.save(); g.translate(bx + 24, 0); g.rotate(sw * .01); g.translate(-24, 0); const gr = g.createLinearGradient(0, 0, 0, 72); gr.addColorStop(0, shadeL(c, .2)); gr.addColorStop(1, shadeL(c, -.35)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(48, 0); g.lineTo(48, 72); g.lineTo(24, 60); g.lineTo(0, 72); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.stroke(); tx(g, '🏆', 24, 22, '18px system-ui', '#fff'); tx(g, 'S' + bn.n, 24, 46, d(16), '#fff'); g.restore(); });
    tx(g, 'TEAMS', 70, 40, d(50), '#3ddc84', 'left'); tx(g, 'Win games with your legends. Earn Scout Tokens for luckier reels.', 72, 74, f(14, 700), '#9fb0d0', 'left');
    button(g, 'home', { x: 1080, y: 22, w: 160, h: 56 }, 'MENU', '#1f2a46', null, '#eef1f8');
    Object.keys(SPORTS).forEach((k, i) => { const b = { x: 70 + i * 106, y: 92, w: 98, h: 36 }, on = sp === k; B['tsp' + k] = b; rr(g, b.x, b.y, b.w, b.h, 18, on ? SPORTS[k].c : 'rgba(20,28,52,.9)', on ? '#fff' : hover === 'tsp' + k ? SPORTS[k].c : 'rgba(255,255,255,.12)', 2); tx(g, SPORTS[k].name, b.x + b.w / 2, b.y + 19, d(18), on ? '#141414' : '#eef1f8'); });
    // the starting five
    panel(g, 60, 140, 660, 322, S.c + 'aa', 18);
    crest(g, 96, 172, 20, S.c, '#ffffff', '★', 20); tx(g, `${S.name} LEGENDS`, 126, 164, d(28), '#fff', 'left'); tx(g, `STARTING FIVE · ${ros.length}/${TEAM_N} legends`, 128, 190, f(12, 900), S.c, 'left');
    crest(g, 678, 180, 26, '#1a2440', S.c, String(ov), 28); tx(g, 'TEAM OVR', 640, 164, f(12, 900), '#9fb0d0', 'right'); tx(g, ch ? `+${ch} chemistry` : 'no chemistry yet', 640, 186, f(12, 900), ch ? '#3ddc84' : '#5a6a8a', 'right');
    lu.forEach((r, i) => {
      const b = { x: 76 + i * 128, y: 214, w: 118, h: 234 }, hv = !r.rookie && hover === 'tros' + r.id, y = b.y - (hv ? 3 : 0); if (!r.rookie) B['tros' + r.id] = b;
      const gr = g.createLinearGradient(0, y, 0, y + b.h); gr.addColorStop(0, r.rookie ? '#141b30' : shadeL(S.c, -.45)); gr.addColorStop(1, r.rookie ? '#0c1122' : '#0e1428'); rr(g, b.x, y, b.w, b.h, 16, gr);
      g.save(); g.beginPath(); g.roundRect(b.x, y, b.w, b.h, 16); g.clip(); if (!r.rookie) { g.fillStyle = S.c + '22'; g.beginPath(); g.arc(b.x + b.w / 2, y + 118, 70, 0, TAU); g.fill(); } g.globalAlpha = r.rookie ? .4 : 1; athlete(g, sp, b.x + b.w / 2, y + 122, .52, r.look || S.c, { noAcc: !!r.rookie }); g.globalAlpha = 1; g.restore();
      if (r.rookie) { g.setLineDash([8, 6]); rr(g, b.x + 1, y + 1, b.w - 2, b.h - 2, 15, null, 'rgba(255,255,255,.2)', 2); g.setLineDash([]); } else rr(g, b.x + 1, y + 1, b.w - 2, b.h - 2, 15, null, hv ? '#ff8a8a' : S.c, 2);
      rr(g, b.x + 8, y + 8, 38, 22, 11, r.rookie ? 'rgba(255,255,255,.08)' : S.c); tx(g, POS[sp][i], b.x + 27, y + 19, f(11, 900), r.rookie ? '#7a8aa8' : '#141414');
      tx(g, String(r.O), b.x + b.w - 12, y + 22, d(30), r.rookie ? '#5a6a8a' : ratingC(r.O), 'right');
      rr(g, b.x, y + b.h - 58, b.w, 58, [0, 0, 16, 16], 'rgba(4,8,18,.78)');
      const nm = lastName(r.name); tx(g, nm.length > 9 ? nm.slice(0, 9) : nm, b.x + b.w / 2, y + b.h - 38, d(20), r.rookie ? '#7a8aa8' : '#fff');
      tx(g, r.rookie ? 'ROOKIE' : r.trait ? ((traitOf(r.trait) || {}).ic || '') + ' ' + ((traitOf(r.trait) || {}).n || '') : (r.tier || ''), b.x + b.w / 2, y + b.h - 16, f(10, 900), r.rookie ? '#5a6a8a' : '#cfd8e0');
      if (hv) tx(g, 'TAP TO BENCH', b.x + b.w / 2, y + 48, f(10, 900), '#ff8a8a');
    });
    // the bench: your legends of this sport
    const mine = L.hof.filter(h => h.sport === sp), per = 8, pages = Math.max(1, Math.ceil(mine.length / per)); teamPage = clamp(teamPage, 0, pages - 1);
    panel(g, 736, 140, 484, 322, 'rgba(255,255,255,.12)', 18); tx(g, 'BENCH', 760, 164, d(28), '#ffb02e', 'left'); tx(g, `Your ${S.name.toLowerCase()} legends · tap to add or bench`, 760, 190, f(12, 800), '#9fb0d0', 'left');
    if (pages > 1) { button(g, 'tpgp', { x: 1106, y: 150, w: 48, h: 34 }, '◀', '#1f2a46', null, '#eef1f8'); button(g, 'tpgn', { x: 1160, y: 150, w: 48, h: 34 }, '▶', '#1f2a46', null, '#eef1f8'); }
    if (!mine.length) { g.font = f(16, 700); wrap(g, `No ${S.name.toLowerCase()} legends yet. Create one and finish the career, and they can join this team.`, 762, 250, 430, 24, '#9fb0d0'); }
    mine.slice(teamPage * per, teamPage * per + per).forEach((r, j) => {
      const b = { x: 752 + (j % 2) * 236, y: 206 + Math.floor(j / 2) * 62, w: 226, h: 56 }, on = ros.includes(r), hv = hover === 'tadd' + r.id; B['tadd' + r.id] = b;
      rr(g, b.x, b.y - (hv ? 2 : 0), b.w, b.h, 12, on ? '#173a2c' : hv ? '#24305a' : '#151e36', on ? '#3ddc84' : 'rgba(255,255,255,.1)', 2);
      g.save(); g.beginPath(); g.roundRect(b.x, b.y, 48, b.h, [12, 0, 0, 12]); g.clip(); g.fillStyle = S.c + '30'; g.fillRect(b.x, b.y, 48, b.h); athlete(g, sp, b.x + 24, b.y + 34, .26, r.look || S.c, { acc: accKey(r) }); g.restore();
      const nm = r.name.length > 14 ? r.name.split(' ')[1] || r.name : r.name; tx(g, nm, b.x + 56, b.y + 19, f(14, 900), '#fff', 'left'); tx(g, `${r.tier} · ${r.legacy}`, b.x + 56, b.y + 39, f(11, 800), '#9fb0d0', 'left');
      tx(g, String(r.O), b.x + b.w - 40, b.y + 29, d(26), ratingC(r.O)); tx(g, on ? '✓' : '+', b.x + b.w - 13, b.y + 29, f(18, 900), on ? '#3ddc84' : '#7a8aa8');
    });
    // the season: the road to the final
    panel(g, 60, 476, 760, 228, 'rgba(255,255,255,.12)', 18);
    tx(g, `SEASON ${s.n}`, 84, 500, d(28), '#eef1f8', 'left'); tx(g, `${s.w}-${s.l}${T.streak ? `  🔥 ${T.streak} STRAIGHT` : ''}${T.won[sp] ? `  🏆 ×${T.won[sp]}` : ''}`, 796, 500, f(15, 900), T.streak ? '#ffb02e' : '#9fb0d0', 'right');
    g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 4; g.beginPath(); g.moveTo(100, 552); g.lineTo(760, 552); g.stroke(); g.strokeStyle = '#3ddc84'; g.beginPath(); g.moveTo(100, 552); g.lineTo(100 + Math.min(10, s.g) * 66, 552); g.stroke();
    for (let i = 0; i <= SEASON_G; i++) {
      const x = 100 + i * 66, cur = i === s.g, o = oppAt(sp, i);
      if (i === SEASON_G) { g.save(); if (cur) { g.shadowColor = '#ffd23f'; g.shadowBlur = 20 + Math.sin(t * 4) * 8; } g.fillStyle = cur ? '#ffd23f' : '#4a3e14'; g.beginPath(); g.arc(x, 552, cur ? 26 : 22, 0, TAU); g.fill(); g.restore(); tx(g, '🏆', x, 553, cur ? '26px system-ui' : '20px system-ui', '#fff'); tx(g, 'FINAL', x, 590, f(11, 900), '#ffd23f'); continue; }
      if (cur) { g.strokeStyle = `rgba(255,255,255,${.5 + Math.sin(t * 5) * .3})`; g.lineWidth = 3; g.beginPath(); g.arc(x, 552, 30, 0, TAU); g.stroke(); }
      g.globalAlpha = i > s.g ? .38 : 1; crest(g, x, 550, cur ? 21 : 17, o.c1, o.c2, o.ini, cur ? 17 : 14); g.globalAlpha = 1;
      const h = s.hist[i]; if (h) { rr(g, x - 13, 578, 26, 18, 9, h === 'W' ? '#3ddc84' : '#ff5f6a'); tx(g, h, x, 588, f(11, 900), '#141414'); } else if (cur) tx(g, 'NEXT', x, 590, f(11, 900), '#fff');
    }
    tx(g, op.fin ? 'THE FINAL' : `GAME ${s.g + 1} OF ${SEASON_G}`, 84, 622, f(12, 900), op.fin ? '#ffd23f' : '#9fb0d0', 'left');
    tx(g, op.name.toUpperCase(), 84, 646, d(24), '#fff', 'left'); tx(g, `${op.O} OVR vs your ${ov}`, 84, 670, f(14, 800), op.O > ov ? '#ff8a8a' : '#3ddc84', 'left');
    tx(g, `Win: Scout Token ${op.fin ? '8× + a banner' : (T.streak + 1) % 3 === 0 ? '4×' : '2×'}`, 84, 692, f(13, 800), '#7dfcff', 'left');
    button(g, 'tplay', { x: 500, y: 608, w: 300, h: 84 }, op.fin ? 'PLAY THE FINAL' : 'PLAY GAME', op.fin ? '#ffd23f' : '#3ddc84', ros.length ? `vs ${op.ini} · ${op.fin ? 'for the title' : 'game ' + (s.g + 1)}` : 'Add legends first!');
    // scout tokens and the team level
    panel(g, 836, 476, 384, 228, '#7dfcff88', 18); tx(g, '🔍 SCOUT TOKENS', 860, 500, d(26), '#7dfcff', 'left');
    [2, 4, 8].forEach((n, i) => { const x = 912 + i * 116, hv = !!T.tok[n]; coin(g, x, 552, 32, n, hv); rr(g, x + 14, 570, 30, 22, 11, hv ? '#ffd23f' : '#1f2a46'); tx(g, String(T.tok[n] || 0), x + 29, 581, f(12, 900), hv ? '#141414' : '#7a8aa8'); });
    const need = teamNeed(T.lvl); tx(g, `TEAM LV ${T.lvl}`, 860, 626, d(22), '#3ddc84', 'left'); rr(g, 980, 618, 216, 14, 7, '#0c1222'); rr(g, 980, 618, Math.max(14, 216 * T.xp / need), 14, 7, '#3ddc84'); tx(g, `${T.xp}/${need}`, 1196, 642, f(11, 800), '#7a8aa8', 'right');
    tx(g, `🍀 LUCK tiles +${(luckBonus() * 100).toFixed(1)}% on every reel`, 860, 664, f(13, 900), '#bff8ff', 'left'); tx(g, 'Spend tokens with SCOUT when you draft', 860, 688, f(12, 800), '#7a8aa8', 'left');
  }

  /* ---- drawing: a game ---- */
  function drawTGame(g) {
    const G = tgame, S = SPORTS[G.sp];
    if ((G.phase === 'stop' || G.phase === 'clutch') && G.mg) return drawMG(g, G.mg);
    const [sa, sb, sh] = tScore(G);
    arenaBg(g, G.sp, { type: 'bar', noJb: true }); dim(g, .3);
    athlete(g, G.sp, 165, 420, 1.0, G.star.look || S.c, { acc: G.star.rookie ? undefined : accKey(G.star), noAcc: !!G.star.rookie }); athlete(g, G.sp, 1115, 420, 1.0, G.op.look, { noAcc: true });
    rr(g, 70, 590, 190, 58, 14, 'rgba(6,10,22,.8)', S.c, 2); tx(g, G.sn, 165, 610, d(24), '#fff'); tx(g, 'YOUR STAR', 165, 634, f(11, 900), S.c);
    rr(g, 1020, 590, 190, 58, 14, 'rgba(6,10,22,.8)', G.op.c1, 2); tx(g, G.op.name.split(' ').pop().toUpperCase(), 1115, 610, d(24), '#fff'); tx(g, `${G.op.O} OVR`, 1115, 634, f(11, 900), '#ff9a9a');
    rr(g, 362, 162, 556, 316, 22, 'rgba(4,8,18,.6)'); drawPitch(g, G, 378, 178, 524, 284);
    // momentum
    const tot = Math.max(1, sa + sb), sh2 = clamp(.5 + (sa - sb) / tot * 1.2, .08, .92); rr(g, 378, 490, 524, 12, 6, G.op.c1); rr(g, 378, 490, 524 * sh2, 12, 6, S.c); g.fillStyle = '#fff'; g.fillRect(378 + 524 * sh2 - 2, 486, 4, 20); tx(g, 'MOMENTUM', 640, 516, f(10, 900), '#7a8aa8');
    scoreBug(g, G, sa, sb, sh);
    if (G.phase === 'sim') {
      const n = G.plays.length, k = clamp(G.t / G.T, 0, .999), ei = Math.floor(k * n);
      G.plays.slice(Math.max(0, ei - 1), ei + 1).forEach((p, i, a) => { const last = i === a.length - 1, y = 548 + (last ? 34 : 0) - (a.length === 1 ? 0 : 0); rr(g, 420, y - 16, 440, 32, 16, last ? (p.ours ? S.c + '33' : G.op.c1 + '33') : 'rgba(0,0,0,0)'); tx(g, (p.ours ? '▶ ' : '◀ ') + p.txt, 640, y, last ? d(22) : f(14, 800), last ? '#fff' : '#7a8aa8'); });
      if (G.stopMsg && G.stopT < 1.8) { const e = G.stopT, sc = 1 + Math.max(0, .25 - e) * 2; g.save(); g.globalAlpha = Math.min(1, (1.8 - e) * 3); g.translate(640, 320); g.scale(sc, sc); g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,.6)'; g.font = d(60); g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeText(G.stopMsg[0], 0, 0); g.fillStyle = G.stopMsg[1]; g.fillText(G.stopMsg[0], 0, 0); g.restore(); }
      B.tskip = { x: K.view.x0, y: 160, w: K.view.x1 - K.view.x0, h: 560 }; tx(g, 'tap to skip ahead', 640, 696, f(13, 800), 'rgba(255,255,255,.4)');
    }
    if (G.phase === 'call') {
      dim(g, .74); scoreBug(g, G, sa, sb, sh);
      tx(g, 'CALL THE PLAY', 640, 190, d(54), '#ffd23f'); tx(g, `Last possession · ${situation(G)} The ball goes to ${G.sn}.`, 640, 228, f(17, 800), '#fff');
      G.calls.forEach((c, i) => {
        const b = { x: 110 + i * 360, y: 256, w: 340, h: 300 }, hv = hover === 'tcall' + i, y = b.y - (hv ? 5 : 0), [ic, sk] = SKILL[c.type] || ['🏅', ''], rc = c.rd[1]; B['tcall' + i] = b;
        g.save(); g.shadowColor = hv ? rc : 'rgba(0,0,0,.5)'; g.shadowBlur = hv ? 30 : 14; const gr = g.createLinearGradient(0, y, 0, y + b.h); gr.addColorStop(0, '#1c2648'); gr.addColorStop(1, '#0c1224'); rr(g, b.x, y, b.w, b.h, 22, gr); g.restore();
        rr(g, b.x + 1, y + 1, b.w - 2, b.h - 2, 21, null, rc, hv ? 4 : 2); g.fillStyle = rc + '22'; g.beginPath(); g.arc(b.x + b.w / 2, y + 78, 50, 0, TAU); g.fill();
        tx(g, ic, b.x + b.w / 2, y + 80, '52px system-ui', '#fff'); tx(g, String(i + 1), b.x + 22, y + 24, d(22), 'rgba(255,255,255,.35)');
        tx(g, c.name.toUpperCase(), b.x + b.w / 2, y + 156, d(c.name.length > 16 ? 26 : 30), '#fff'); tx(g, `${sk} MINI-GAME`, b.x + b.w / 2, y + 186, f(13, 900), '#9fb0d0');
        rr(g, b.x + b.w / 2 - 70, y + 206, 140, 34, 17, rc + '33', rc, 2); tx(g, c.rd[0], b.x + b.w / 2, y + 223, d(22), rc); tx(g, c.rd[3], b.x + b.w / 2, y + 258, f(13, 800), '#cfd8e0');
        tx(g, hv ? 'CALL IT' : 'tap to call', b.x + b.w / 2, y + 284, f(12, 900), hv ? rc : '#5a6a8a');
      });
      tx(g, 'Scouting report: OPEN plays are easier. Or pick the mini-game you are best at.', 640, 590, f(15, 800), '#9fb0d0');
    }
    if (G.phase === 'result') {
      const e = G.rt || 0, fin = G.op.fin; dim(g, .66); scoreBug(g, G, G.mine, G.them, G.a.length);
      const word = G.won ? (fin ? 'CHAMPIONS!' : 'WIN!') : 'LOSS', sc = 1 + Math.max(0, .3 - e) * 2;
      g.save(); g.translate(640, 196); g.scale(sc, sc); g.rotate(-.03); g.font = d(fin && G.won ? 92 : 84); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(word, 0, 0);
      const wg = g.createLinearGradient(0, -40, 0, 40); wg.addColorStop(0, G.won ? '#fff6a8' : '#ffc0c0'); wg.addColorStop(1, G.won ? '#ff9f1c' : '#ff5f6a'); g.fillStyle = wg; g.fillText(word, 0, 0); g.restore();
      tx(g, G.clutchRes === 'miss' ? `${G.calls[G.callI].name}: it didn't come off.` : `${G.calls[G.callI].name}: ${G.clutchRes === 'perfect' ? 'PERFECT execution!' : 'it worked!'}`, 640, 252, f(16, 800), '#cfd8e0');
      // player of the game
      panel(g, 170, 280, 440, 230, S.c + 'aa', 18); g.save(); g.beginPath(); g.roundRect(170, 280, 170, 230, [18, 0, 0, 18]); g.clip(); g.fillStyle = S.c + '30'; g.fillRect(170, 280, 170, 230); athlete(g, G.sp, 255, 400, .72, G.star.look || S.c, { acc: G.star.rookie ? undefined : accKey(G.star), noAcc: !!G.star.rookie }); g.restore();
      tx(g, 'PLAYER OF THE GAME', 356, 312, f(12, 900), S.c, 'left'); tx(g, G.sn, 356, 346, d(34), '#fff', 'left'); g.font = f(15, 900); wrap(g, G.mvp, 356, 384, 240, 22, '#ffd23f'); tx(g, G.star.rookie ? 'Rookie' : `${G.star.O} OVR · ${G.star.tier || ''}`, 356, 480, f(12, 800), '#9fb0d0', 'left');
      // rewards
      panel(g, 670, 280, 440, 230, '#7dfcff88', 18);
      if (G.tok) { coin(g, 760, 372, 50, G.tok, true); tx(g, 'SCOUT TOKEN', 830, 344, d(30), '#7dfcff', 'left'); tx(g, `Your next reel can start at ${G.tok}× luck`, 830, 374, f(13, 800), '#bff8ff', 'left'); if (G.tok === 4) tx(g, '3 wins in a row: upgraded to 4×!', 830, 398, f(12, 900), '#ffd23f', 'left'); if (G.tok === 8) tx(g, 'Title winners get the big one', 830, 398, f(12, 900), '#ffd23f', 'left'); }
      else { coin(g, 760, 372, 50, 2, false); tx(g, 'NO TOKEN', 830, 350, d(30), '#7a8aa8', 'left'); tx(g, 'Win games to earn Scout Tokens', 830, 380, f(13, 800), '#9fb0d0', 'left'); }
      tx(g, `+${G.xp} TEAM XP${G.lvlUp ? `  ·  TEAM LEVEL ${TEAMS().lvl}!` : ''}`, 890, 452, d(22), G.lvlUp ? '#3ddc84' : '#cfd8e0'); if (fin) tx(g, G.won ? 'A banner goes up in your gym. Next season is tougher.' : 'So close. A new season starts.', 890, 484, f(13, 800), '#ffd0e8');
      button(g, 'tback', { x: 330, y: 552, w: 300, h: 84 }, 'TEAM', '#3ddc84', fin ? 'New season' : 'Next game'); button(g, 'tcreate', { x: 650, y: 552, w: 300, h: 84 }, 'CREATE', '#ffd23f', scoutN() ? `Use your ${scoutBest()}× token` : 'Make a new legend');
    }
  }
  /* coins go straight into the saved total as they are earned. The kit keeps a run's coins aside until a game-over screen,
     and Legend Maker hardly ever has one (quests, the ladder, the Arena, packs and the pass all pay mid-session), so the
     total shown never moved and the coins were lost when the page closed. lmEarned is this session's, shown on game over. */
  let lmEarned = 0;
  // (patched when the game first resets: this file loads before the kit, so K does not exist yet at the top)
  const lmCoinPatch = () => { if (K.lmCoin) return; const kc = K.coin; K.lmCoin = true; K.coin = (n = 1, x, y) => { kc(n, x, y); if (K.bot) return; K.runCoins -= n; K.save.coins = (K.save.coins || 0) + n; lmEarned += n; K.persist(); }; };
  // a game-over adds the run's coins to the total: hand it this session's (taking them back first, so nothing counts twice)
  const lmOver = o => { K.save.coins = Math.max(0, (K.save.coins || 0) - lmEarned); K.runCoins = lmEarned; lmEarned = 0; return K.over(o); };
  GAME.reset = () => { lmCoinPatch(); team = null; tgame = null; try { repairSave(); } catch (e) {} mode = 'home'; build = null; career = null; reel = null; msg = null; posed = false; rng = R0; ladder = null; arena = null; hofSel = -1; hofPick = false; nameInput(false); quests(); if (K.bot) { newBuild(pick(Object.keys(SPORTS)), false); build.name = pick(FN) + ' ' + pick(LN); build.demo = 0; } };
  GAME.update = dt => {
    t += dt; if (msg && (msg.k += dt) > 3.5) msg = null;
    const cer = mode === 'verdict' && career && career.vt < cerLen(); if (xpPop && !cer) xpPop.t += dt; if (toasts[0] && !cer && (toasts[0].t += dt) > 3.4) toasts.shift();
    if (mode === 'create' && build && build.step === 'card' && build.revealT != null && build.revealT > 0) {
      const e = t - build.revealT, O = ovr(), q = qualOf(O), Q = QUAL[q];
      if (e < 1.1 && (build.revTick = (build.revTick || 0) - dt) <= 0) { build.revTick = .2 - e * .14; K.sfx(300 + e * 500, .04, 'square', .03); }
      if (e >= 1.1 && !build.revFlip) { build.revFlip = true; K.shake(q === 'icon' ? 12 : q === 'star' ? 8 : 5); K.noise(.3, .2, 1800); K.burst(400, 370, q === 'icon' ? ['#ff5fa2', '#29e0ff', '#3ddc84', '#ffd23f', '#fff'] : [Q[1], '#fff', SPORTS[sport].c], q === 'icon' ? 140 : q === 'star' ? 90 : 50, 700); }
      if (e >= 2 && !build.revSlam) { build.revSlam = true; K.shake(q === 'icon' ? 10 : 6); K.sfx(110, .3, 'sawtooth', .07, -40); K.chime(q === 'icon' ? 659 : q === 'star' ? 587 : 523, q === 'icon' || q === 'star' ? [0, 4, 7, 12, 16, 19] : [0, 4, 7, 12]); K.burst(870, 112, [Q[1], '#fff'], 40, 400); }
    }
    if (build && build.autoSpin && t >= build.autoSpin && mode === 'create') { build.autoSpin = 0; spin(); }
    if (reel) {
      const was = reel.t < reel.end; reel.t += dt; reel.tick -= dt; const row = Math.floor(reelPos(reel) + .5);
      if (row !== reel.row && reel.tick <= 0) { reel.row = row; reel.tick = .045; K.sfx(700 + (row / reel.W) * 500, .025, 'square', .035); }
      if (was && reel.t >= reel.end) { K.sfx(980, .08, 'square', .06); K.shake(3); }
      if (reel.t >= reel.T + .15) landReel();
    }
    nameInput(mode === 'create' && build && build.step === 'look' && !K.bot && !posed);
    if (mode === 'create' && build.vs && build.pro && (build.vs.clock -= dt) <= 0) { const open = build.slots.map((s, i) => s ? -1 : build.pro.r[i] * wOf(sport, i)); place(open.indexOf(Math.max(...open))); msg = { t: 'Shot clock! Your pick was made for you.', k: 0 }; }
    if (mode === 'career' && career) {
      const c = career, sc = c.scenes && c.scenes[0];
      if (sc) { if (!sc.snd) { sc.snd = 1; if (sc.k === 'trophy' || sc.k === 'award') { K.chime(523, [0, 4, 7, 12, 16]); K.noise(1.6, .06, 600); } else if (sc.k === 'draft') K.sfx(220, .6, 'sawtooth', .04, 300); else K.sfx(660, .05, 'square', .04); } if (sc.k === 'ticker' && Math.floor(sc.t / .2) !== Math.floor((sc.t - dt) / .2) && sc.t < 2.1) K.sfx(sc.games[Math.min(9, Math.floor(sc.t / .2))].w ? 880 : 300, .04, 'square', .035); if (sc.k === 'draft' && sc.t > 2.6 && sc.t - dt <= 2.6) { K.shake(5); K.noise(1.2, .08, 900); K.chime(587, [0, 4, 7, 12]); }
        if ((sc.t += dt) > SCENE_T[sc.k]) c.scenes.shift(); }
      else { c.t += dt; fastStep(); }
      if (!sc && c.mg && mgUpdate(c.mg, dt)) { if (c.phase === 'camp') campDone(); else if (c.phase === 'moment') momentDone(); else if (c.phase === 'finals') finalsDone(); else if (c.phase === 'event') eventDone(); }
      if (!sc && c.phase === 'show' && c.t > (c.fast || K.bot ? .25 : 4.2)) afterShow();
    }
    if (mode === 'duel' && ladder && ladder.duel) {
      const D = ladder.duel;
      if (D.end) { if ((D.end += dt) > 1.6) duelDone(); }
      else if (D.mg && mgUpdate(D.mg, dt)) { if (D.mg.res === 'miss') D.l++; else D.w++; D.mg = null; if (D.w >= 2 || D.l >= 2) D.end = .001; else newDuelRound(); }
    }
    if (mode === 'battle' && arena && arena.battle) {
      const B2 = arena.battle;
      if (B2.mg) { if (mgUpdate(B2.mg, dt)) battleRoundDone(); }
      else if ((B2.show += dt) > (B2.me >= 2 || B2.them >= 2 ? 2.6 : 1.6)) { if (B2.me >= 2 || B2.them >= 2) battleOver(); else { B2.round++; battleRound(); } }
    }
    if (mode === 'tgame') updateTeam(dt);
    if (mode === 'arena' && arena && arena.status === 'tape') arena.tt += dt;
    if (mode === 'verdict') career.vt += dt;
  };
  GAME.draw = g => {
    for (const k in B) delete B[k];
    bg(g);
    if (mode === 'home') drawHome(g);
    else if (mode === 'create' || mode === 'ready') { if (build.step === 'look' && mode === 'create') drawLook(g); else if (build.step === 'trait') drawTrait(g); else if (build.step === 'card') drawCardReveal(g); else drawDraft(g); if (build.pullFx && t - build.pullFx.t0 < 2.6) drawPullFx(g); }
    else if (mode === 'career') drawCareer(g); else if (mode === 'verdict') { drawCareer(g); drawVerdict(g); }
    else if (mode === 'pack') { drawHome(g); for (const k in B) delete B[k]; drawPack(g); } else if (mode === 'album') drawAlbum(g); else if (mode === 'pass') drawPass(g);
    else if (mode === 'hof') drawHof(g); else if (mode === 'ladder') drawLadder(g); else if (mode === 'duel') drawDuel(g); else if (mode === 'arena') drawArena(g); else if (mode === 'battle') drawBattle(g); else if (mode === 'team') drawTeam(g); else if (mode === 'tgame') drawTGame(g);
    if (msg) { const a = Math.min(1, msg.k * 4, (3.5 - msg.k) * 2); g.globalAlpha = Math.max(0, a); rr(g, 340, 8, 600, 44, 12, '#1f4a34', '#3ddc84', 2); tx(g, msg.t, 640, 30, f(18), '#bff5d6'); g.globalAlpha = 1; }
    drawOverlay(g);
  };
  const anyMG = () => (!sceneOn() && mode === 'career' && career && career.mg) || (mode === 'duel' && ladder && ladder.duel && ladder.duel.mg) || (mode === 'battle' && arena && arena.battle && arena.battle.mg) || (mode === 'tgame' && tgame && tgame.mg) || null;
  function click(k, x, y) {
    if (!k) return;
    const L = SAVE();
    if (k.startsWith('sp') && SPORTS[k.slice(2)]) { sport = k.slice(2); K.sfx(600, .05, 'square', .05); return; }
    if (k === 'play') { newBuild(sport, false); return; }
    if (k === 'pack') { if (packReady()) openPack(); else msg = { t: 'Today\'s pack is open. A new one tomorrow!', k: 0 }; return; }
    if (k.startsWith('pk') && mode === 'pack') return flipPack(+k.slice(2));
    if (k === 'packdone') { mode = 'home'; pack = null; return; }
    if (k === 'album') { mode = 'album'; return; }
    if (k === 'pass') { mode = 'pass'; return; }
    if (k.startsWith('fr') && mode === 'pass') { const fk = k.slice(2), M = META(); if (fk === 'none') M.frame = null; else if (M.frames.includes(fk)) M.frame = fk; else return; K.sfx(700, .06, 'triangle', .06); K.persist(); return; }
    if (k === 'tokgold' && build && !build.gold) { const M = META(); if (M.tok.gold > 0 && !build.pro && !reel) { M.tok.gold--; build.gold = true; K.chime(659, [0, 7, 12]); K.persist(); } return; }
    if (k === 'tokreroll' && build) { const M = META(); if (M.tok.reroll > 0) { M.tok.reroll--; build.rerolls++; K.sfx(800, .08, 'triangle', .06); K.persist(); } return; }
    if (k === 'boost' && career) { const M = META(), c = career; if (!c.boost && M.tok.camp > 0) { M.tok.camp--; c.boost = true; K.chime(523, [0, 7]); K.persist(); } return; }
    if (k === 'news' && career && career.phase === 'show') { career.t = 99; return; }
    if (k === 'scene' && sceneOn()) { const sc = career.scenes[0]; if (sc.t > .4) sc.t = SCENE_T[sc.k]; return; }
    if (k === 'cer' && career && mode === 'verdict') { career.vt = Math.max(career.vt, cerLen()); return; }
    if (k === 'daily') { newBuild(sport, true); return; }
    if (k === 'teams' || k === 'tback') { if (k === 'tback') tgame = null; return openTeams(); }
    if (mode === 'team') {
      if (k.startsWith('tsp')) { team.sp = k.slice(3); teamPage = 0; K.sfx(600, .05, 'square', .05); return; }
      if (k.startsWith('tros') || k.startsWith('tadd')) { const rec = L.hof.find(h => h.id === k.slice(4)); if (rec) toggleRoster(rec); return; }
      if (k === 'tpgp') { teamPage--; return; } if (k === 'tpgn') { teamPage++; return; }
      if (k === 'tplay') return startTeamGame();
    }
    if (k === 'tskip' && tgame && tgame.phase === 'sim') { tgame.t = tgame.stopped ? tgame.T : tgame.T * .55; return; }
    if (k.startsWith('tcall') && tgame) return pickCall(+k.slice(5));
    if (k === 'tcreate') { tgame = null; team = null; newBuild(sport, false); return; }
    if (k === 'scout') return useScout();
    if (k === 'vs') { newBuild(sport, false); build.step = 'draft'; build.vs = { cpu: Array(NS).fill(null), clock: 10 }; build.rerolls = 1; return; }
    // the creator
    if (mode === 'create' && build.step === 'look') {
      const Lk = build.look, n = s => +k.slice(s);
      if (k.startsWith('csp')) { sport = k.slice(3); K.sfx(600, .05, 'square', .05); return; }
      if (k === 'dice') { build.name = pick(FN) + ' ' + pick(LN); if (nameEl) nameEl.value = build.name; K.sfx(700, .05, 'triangle', .05); return; }
      if (k.startsWith('skin')) Lk.skin = n(4); else if (k.startsWith('hair')) Lk.hair = n(4); else if (k.startsWith('hc')) Lk.hc = n(2); else if (k.startsWith('c1')) Lk.c1 = n(2); else if (k.startsWith('c2')) Lk.c2 = n(2); else if (k.startsWith('bld')) Lk.build = n(3);
      else if (k === 'numUp') Lk.num = (Lk.num + 1) % 100; else if (k === 'numDn') Lk.num = (Lk.num + 99) % 100;
      else if (k === 'tolook2') { if (!build.name.trim()) build.name = pick(FN) + ' ' + pick(LN); build.step = 'draft'; nameInput(false); K.sfx(660, .08, 'triangle', .06); return; }
      else if (k === 'home') { mode = 'home'; build = null; nameInput(false); return; }
      K.sfx(560 + Math.random() * 200, .04, 'triangle', .04); return;
    }
    if (k.startsWith('tr') && build && build.step === 'trait') { build.trait = TRAITS[+k.slice(2)].k; K.sfx(700, .06, 'triangle', .06); return; }
    if (k === 'card' && build && build.trait) { build.step = 'card'; build.revealT = t; build.revFlip = build.revSlam = false; K.sfx(200, .5, 'sawtooth', .04, 600); return; }
    if (k === 'relook') { build.step = 'look'; return; }
    if (k === 'spin' && mode === 'create') return spin();
    if (k === 'vsdone' && mode === 'ready') { const w = ovr() > cpuOvr(); if (w) { L.vsW = (L.vsW || 0) + 1; K.coin(5); gainXP(25, 'Draft win'); } streak(); K.persist(); K.add(ovr()); return lmOver({ title: w ? 'You win the draft!' : ovr() === cpuOvr() ? 'A tie' : 'The CPU wins', text: `${build.name} ${ovr()} overall vs the CPU's ${cpuOvr()}. Draft wins: ${L.vsW || 0}.`, delay: 50 }); }
    if (k === 'hof' || k === 'ladder' || k === 'arena' || k === 'hofa') { hofPick = k === 'ladder' ? true : k === 'arena' || k === 'hofa' ? 'arena' : false; hofSel = L.hof.length ? (hofSel >= 0 && hofSel < L.hof.length ? hofSel : 0) : -1; mode = 'hof'; hofPage = Math.max(0, Math.floor(hofSel / 12)); arena = null; if (!L.hof.length && k !== 'hof') msg = { t: 'Create and retire a legend first.', k: 0 }; return; }
    if (k === 'hofprev' && mode === 'hof') { if (hofPage > 0) { hofPage--; K.sfx(600, .04, 'triangle', .05); } return; }
    if (k === 'hofnext' && mode === 'hof') { if ((hofPage + 1) * 12 < L.hof.length) { hofPage++; K.sfx(600, .04, 'triangle', .05); } return; }
    if (k.startsWith('card') && mode === 'hof') { hofSel = +k.slice(4); K.sfx(700, .04, 'triangle', .05); return; }
    if (k === 'hofdel' && mode === 'hof' && L.hof[hofSel]) {
      if (hofDel !== hofSel || performance.now() - hofDelT > 4000) { hofDel = hofSel; hofDelT = performance.now(); K.sfx(330, .06, 'square', .04); return; }
      const gone = L.hof.splice(hofSel, 1)[0]; hofDel = -1; hofSel = L.hof.length ? Math.min(hofSel, L.hof.length - 1) : -1; K.persist();
      msg = { t: `${gone.name} has left your Hall of Fame.`, k: 0 }; K.sfx(180, .2, 'sawtooth', .05); return;
    }
    if (k === 'prestige' && mode === 'hof' && L.hof[hofSel]) return startPrestige(L.hof[hofSel]);
    if (k === 'ladgo') { const rec = mode === 'verdict' ? lastRec : L.hof[hofSel]; if (rec) startLadder(rec); return; }
    if (k === 'arenago') { const rec = mode === 'verdict' ? lastRec : L.hof[hofSel]; if (rec) openArena(rec); return; }
    if (k === 'arenaretry' && arena) return openArena(arena.rec);
    if (k === 'find' && arena) return findOpp();
    if (k === 'fight' && arena && arena.opp) return startBattle();
    if (k === 'duel') return startDuel();
    if (k === 'ladretry') { ladder.rung = 0; ladder.over = false; return startDuel(); }
    if (k === 'mg') { const M = anyMG(); if (M) mgTap(M, x, y); return; }
    if (k.startsWith('camp') && mode === 'career') return campPick(+k.slice(4));
    if (k === 'retire' || k === 'more') return retireChoice(k === 'more');
    if (k === 'fast') return fastSim();
    if (k.startsWith('slot') && mode === 'create') return place(+k.slice(4));
    if (k === 'reroll' && mode === 'create') return reroll();
    if (k === 'don' && mode === 'create') return doubleOrNothing();
    if (k === 'sim' && build && build.step === 'card') return startCareer();
    if (k === 'verdict' && career.done) return finishCareer();
    if (k === 'again') { const c = career; return lmOver({ title: c.tier[1], text: `${c.name}, ${c.peak} overall: ${c.seasons.length} seasons and a legacy of ${c.legacy}. ${c.legacy >= 420 ? 'Welcome to the Hall of Fame.' : 'Create again, build better.'}`, delay: 50 }); }
    if (k === 'home') { team = null; tgame = null; mode = 'home'; build = null; career = null; ladder = null; arena = null; hofPick = false; nameInput(false); return; }
  }
  const skip = () => { if (!reel) return; if (nudge()) return; if (reel.t < reel.end0 - 1.1) reel.t = reel.end0 - 1.1; };
  // whatever is on screen this frame can be clicked; a mini-game takes every tap
  const live = () => sceneOn() ? ['scene'] : anyMG() ? ['mg'] : Object.keys(B).filter(k => k !== 'mg');
  GAME.down = (x, y) => { K.audio && K.audio(); if (reel && mode === 'create') return skip(); const k = live().find(q => hitR(B[q], x, y)); click(k, x, y); };
  GAME.up = () => { const M = anyMG(); if (M) mgRelease(M); };
  GAME.move = (x, y) => { hover = live().find(k => hitR(B[k], x, y)) || null; const c = document.getElementById('cv'); if (c) c.style.cursor = hover ? 'pointer' : 'default'; };
  GAME.key = (c, dn) => {
    const M = anyMG();
    if (M) {
      if (!dn) { if (c === 'Space' || c === 'Enter') mgRelease(M); return; }
      const a = { ArrowUp: 'up', KeyW: 'up', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left' }[c];
      if (M.type === 'pass' || M.type === 'lane' || M.type === 'read') return mgKeyT(M, c, a);
      if (a && M.type === 'combo') return mgKey(M, a);
      if (c === 'Space' || c === 'Enter') return mgTap(M, M.type === 'rings' && M.ring ? M.ring.x : null, M.type === 'rings' && M.ring ? M.ring.y : null);
      return;
    }
    if (!dn) return; const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5, Digit7: 6, Digit8: 7 }[c];
    if (mode === 'career' && career.phase === 'camp' && n != null && n < 6) return campPick(n);
    if (mode === 'tgame' && tgame) { if (tgame.phase === 'call' && n != null && n < 3) return pickCall(n); if (c === 'Space' || c === 'Enter') return click(tgame.phase === 'sim' ? 'tskip' : tgame.phase === 'result' ? 'tback' : null); return; }
    if (c === 'KeyD' && mode === 'create') return doubleOrNothing();
    if (n != null && mode === 'create' && build.step === 'draft') return place(n);
    if (n != null && mode === 'create' && build.step === 'trait') return click('tr' + n);
    if (c === 'KeyR' && mode === 'create') return reroll();
    if ((c === 'Space' || c === 'Enter') && mode === 'create' && build.step === 'draft' && reel) return skip();
    if ((c === 'Space' || c === 'Enter') && mode === 'create' && build.step === 'draft' && !build.pro && !reel) return spin();
    if ((c === 'Space' || c === 'Enter') && sceneOn()) return click('scene');
    if ((c === 'Space' || c === 'Enter') && mode === 'pack' && pack) { const i = pack.open.indexOf(false); return i >= 0 ? flipPack(i) : click('packdone'); }
    if (c === 'Space' || c === 'Enter') { if (mode === 'home') return click('play'); if (mode === 'create' && build.step === 'card') return click('sim'); if (mode === 'create' && build.step === 'trait') return click('card'); if (mode === 'career' && career.done) return click('verdict'); if (mode === 'verdict' && career.vt > 1 + cerLen()) return click('again'); if (mode === 'ladder' && !ladder.over) return click('duel'); }
  };
  // the attract demo: drafts, picks a trait, then plays the career (fast)
  GAME.bot = dt => {
    const M = anyMG(); if (M) return mgBot(M, .75);
    if (reel && reel.t < reel.end0 - 1.1) reel.t = reel.end0 - 1.1;
    if ((botT -= dt) > 0) return; botT = .35;
    if (mode === 'home') { newBuild(pick(Object.keys(SPORTS)), false); build.name = pick(FN) + ' ' + pick(LN); build.demo = 0; return; }
    if (mode === 'create' && build.step === 'look') {   // the demo tries on a few looks first
      const L = build.look, k = (build.demo = (build.demo || 0) + 1) % 5; botT = .3;
      if (k === 0) L.hair = Math.floor(R0() * 8); else if (k === 1) L.c1 = Math.floor(R0() * 12); else if (k === 2) L.skin = Math.floor(R0() * 6); else if (k === 3) L.hc = Math.floor(R0() * 6); else L.num = Math.floor(R0() * 100);
      if (build.demo > 9) build.step = 'draft'; return;
    }
    if (mode === 'create' && build.step === 'draft' && !build.pro && !reel) return spin();
    if (mode === 'create' && build.pro) { const open = build.slots.map((s, i) => s ? -1 : build.pro.r[i] * wOf(sport, i)); const best = open.indexOf(Math.max(...open)); if (build.rerolls && Math.max(...build.pro.r.filter((_, i) => !build.slots[i])) < 70 && R0() < .7) return reroll(); return place(best); }
    if (mode === 'create' && build.step === 'trait') { build.trait = pick(TRAITS).k; build.step = 'card'; build.revealT = t; return; }
    if (mode === 'create' && build.step === 'card') { if (t - build.revealT < 2.8) return; return startCareer(); }
    if (mode === 'career' && career.phase === 'camp' && !career.mg && career.t > .6) { const S = SPORTS[sport], v = career.v.slice(0, 6); let bi = 0; v.forEach((x, i) => { if ((99 - x) * S.w[i] > (99 - v[bi]) * S.w[bi]) bi = i; }); return campPick(bi); }
    if (mode === 'career' && career.phase === 'retire') return retireChoice(R0() < .3);
    if (mode === 'career' && career.done) { botT = 1.5; return finishCareer(); }
    if (mode === 'verdict' && career.vt > 2.5) { mode = 'home'; build = null; career = null; }
  };
  GAME.pose = () => { posed = true; newBuild('hoops', false); build.step = 'card'; build.revealT = -10; build.name = 'Marcus Okafor'; build.look = { skin: 3, hair: 2, hc: 0, c1: 8, c2: 2, build: 1, num: 23 }; build.trait = 'clutch'; build.slots = [97, 88, 84, 81, 79, 95].map(v => ({ v, who: '' })); };
  GAME.test = {
    coins: () => ({ save: K.save.coins || 0, run: K.runCoins }), coin: n => K.coin(n),
    st: () => ({ mode, sport, step: build && build.step, slots: build && build.slots.map(s => s && s.v), pro: build && build.pro && build.pro.r, ovr: build && ovr(), look: build && build.look, name: build && build.name,
      career: career && { n: career.seasons.length, phase: career.phase, legacy: career.legacy, tier: career.tier && career.tier[1], aw: career.aw, age: career.age, O: career.O, v: career.v, mg: career.mg && { type: career.mg.type, res: career.mg.res }, hl: career.hl.length, fast: career.fast },
      ladder: ladder && { rung: ladder.rung, over: ladder.over, duel: ladder.duel && { w: ladder.duel.w, l: ladder.duel.l } },
      arena: arena && { status: arena.status, opp: arena.opp && arena.opp.name, rating: arena.rec.rating, battle: arena.battle && { me: arena.battle.me, them: arena.battle.them, round: arena.battle.round }, delta: arena.delta, top: arena.top && arena.top.length } }),
    team: () => ({ mode, team: TEAMS(), g: tgame && { phase: tgame.phase, mine: tgame.mine, them: tgame.them, won: tgame.won, tok: tgame.tok, mg: tgame.mg && tgame.mg.type, calls: tgame.calls.map(c => c.type + ':' + c.rd[0]) }, luck: build && build.luck, ovr: team && teamOvr(team.sp) }),
    battleTest: (me, opp) => { arena = { rec: me, opp, status: 'tape', top: null, away: null, err: null }; startBattle(); },
    reveal: () => { build.revealT = t; build.revFlip = build.revSlam = false; }, pull: goat => { build.pullFx = { t0: t, goat }; },
    cardSheet: () => { const c = document.createElement('canvas'); c.width = 1500; c.height = 440; const g = c.getContext('2d'); g.fillStyle = '#0a0e1c'; g.fillRect(0, 0, 1500, 440); [64, 76, 85, 91, 97].forEach((O, i) => card(g, { name: ['Dale Rook', 'Ivo Brandt', 'Marcus Okafor', 'Teo Vance', 'Ajax Moreau'][i], sport: 'hoops', look: { skin: i % 4, hair: i, hc: i % 3, c1: 2 + i * 2, c2: 9 - i, build: 1, num: 7 + i * 11 }, r: [O - 6, O + 2, Math.min(99, O + 4), O - 3, O === 97 ? 99 : O, O - 8], O, trait: 'clutch', tier: '' }, 150 + i * 300, 220, 1, { ph: i * .3 })); return c.toDataURL(); },
    scene: (k, dd) => pushScene(k, dd || (k === 'ticker' ? { games: seasonGames({ r: 85 }) } : k === 'bracket' ? { opp: ['Redwood', 'Bayside', 'Ironwood'] } : k === 'draft' ? { pick: 3 } : {})), scenes: () => career && career.scenes && career.scenes.map(x => x.k),
    click, place, newBuild, save: SAVE, mg: anyMG, mgBot, mgTap, mgKey, mgRelease, ff: () => { if (reel) { reel.t = reel.T + 1; landReel(); } }, spin, nudge, don: doubleOrNothing, reel: () => reel, b: () => build, B: () => Object.keys(B), startCareer, openArena, startPrestige, ladder: () => ladder, career: () => career,
  };
})();
