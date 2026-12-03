/* Pocket Bowl: retro arcade football with a team to run between games. On the field you only play offense: call PASS or
   RUN, then drag back to aim a throw (or just tap a receiver), steer whoever has the ball, and one move button does what the moment needs (pump fake, spin out, leap, juke, spin, dive). The other
   team's drives are simulated against your defense. Between games, spend coaching credits on your roster. Ten-game
   season, then the top four play off for the Pocket Bowl. The team and roster carry over from season to season. */
const GAME = {
  id: 'pocket-bowl', title: 'Pocket Bowl', tagline: 'Retro football. Run the team, win the Bowl.',
  font: 'Press Start 2P', accent: '#ffd23f', accent2: '#3ddc84', bg: '#0b2a16', noHud: true, scoreLabel: 'Season score',
  how: ['PASS: drag back from anywhere and release to throw, or tap a receiver. Keys 1, 2, 3 throw to WR1, WR2 and the running back. RUN: the back follows his blocking to the hole (the white arrow), then he is yours.', 'With the ball, defenders hunt you down. When one plants his feet and a red ! pops over his head, he is about to dive at you: JUKE (Space or the button) right then and he eats turf. Juke too early and he just adjusts. Hold left (or drag behind your runner) to slow down and let blockers lead.', 'Space also does what the moment needs: pump fake or spin out of a sack in the pocket, LEAP when the ball is in the air, DIVE at the goal line. Every week brings new weather: rain makes the ball slick, snow slows everyone down.', 'DEFENSE: when they get the ball, play it or sim it. Pick BLITZ, COVER or RUN STOP, then steer the ringed defender (arrows or drag). Space dives at the runner or the quarterback, or jumps the throw; E switches to the man nearest the ball. Their runner can juke your dive too.', 'Four quarters of 3:00 on the clock. It runs during plays and after tackles in bounds; it stops for incompletions, the sideline and scores. Tied at the end: sudden-death overtime. A pass caught behind the back line of the end zone is incomplete.', 'Between games: open recruit packs (one free every week) and sign new players, upgrade players, build facilities (Training Center, Weight Room, Film Room, Fan Zone), run one practice drill a week for credits, and chase the weekly goal. Win your division and take the Pocket Bowl.'],
  skins: [{ name: 'Home Uniform', price: 0 }, { name: 'Throwback', price: 30, u: ['#e0b040', '#5a2a10'] }, { name: 'Chrome', price: 70, u: ['#d8dde4', '#1a1a1a'] }, { name: 'Royal', price: 110, u: ['#7a3aff', '#ffd23f'] }, { name: 'Neon Night', price: 160, u: ['#b6ff3a', '#ff2e88'] }, { name: 'Blackout', price: 220, u: ['#2a2a30', '#e8e8e8'] }],
};
(() => {
  const PX = '"Press Start 2P", monospace', BODY = '800 17px Nunito, system-ui, sans-serif';
  const TEAMS = [
    ['Pixel City', 'Pilots', '#ff6a1a', '#1a1a2a'], ['Neon Bay', 'Sharks', '#29e0ff', '#0a1a2a'], ['Route 9', 'Rattlers', '#9cff3a', '#14240a'], ['Starlite', 'Comets', '#ffd23f', '#2a1a0a'],
    ['Pinewood', 'Owls', '#a56bff', '#1a0a2a'], ['Harbor', 'Hammers', '#e8e8e8', '#2a2a30'], ['Desert', 'Dusters', '#e0a060', '#2a160a'], ['Midnight', 'Moose', '#4a7aff', '#0a0e24'],
  ].map(([city, nick, c, c2], i) => ({ i, city, nick, c, c2, ab: (city[0] + nick[0] + nick[1]).toUpperCase() }));
  const POS = [['QB', 'Arm & accuracy'], ['RB', 'Speed & power'], ['WR1', 'Speed & hands'], ['WR2', 'Speed & hands'], ['OL', 'Time to throw'], ['DEF', 'Stops their drives'], ['K', 'Kicking']];
  const FN = ['Ace', 'Buck', 'Cash', 'Dex', 'Eli', 'Flash', 'Gus', 'Hank', 'Ike', 'Jett', 'Kip', 'Lou', 'Max', 'Nate', 'Odie', 'Pete', 'Quinn', 'Rex', 'Sam', 'Tex', 'Vic', 'Wes', 'Zeke', 'Bo', 'Cy', 'Duke'];
  const LN = ['Blaze', 'Stone', 'Rivers', 'Hart', 'Cobb', 'Dash', 'Fox', 'Gale', 'Hawk', 'Irons', 'Jackson', 'King', 'Lane', 'Moon', 'Nash', 'Orr', 'Pike', 'Rush', 'Steel', 'Tate', 'Vance', 'Wolfe', 'York', 'Booker'];
  const NEWS = ['Fans line up at dawn for tickets.', 'Local diner names a burger after your QB.', 'Rival coach calls your offense "cute". Prove him wrong.', 'Your kicker has been practicing in the parking lot.', 'The marching band learned a new song. It is the same song, louder.', 'Sports radio: "This team is for real."', 'Your running back ate eleven pancakes. Coach approves.'];
  // field: x is yards from your own goal line (0) to theirs (100), y is yards across (0..53)
  const YX = 24, YY = 8.6, FY = 132, FW = 53.3;
  const sx = x => (x - cam) * YX, sy = y => FY + y * YY;
  const ROUTES = {
    go: [[30, 0]], slant: [[4, 0], [18, -9]], out: [[9, 0], [9, 9]], curl: [[12, 0], [9, 0]], post: [[11, 0], [26, -11]], corner: [[11, 0], [24, 11]], drag: [[3, 0], [5, -22]],
  };
  const RBR = { flat: [[1, 6], [9, 12]], swing: [[-2, 5], [6, 12]], wheel: [[1, 6], [7, 9], [26, 10]] };
  let S, cam = 0, P, mode, ptr = null, keys = {}, msg = null, kick = null, anim = 0, hover = null, botT = 0, posed = false, oppAnim = null, endCard = null;
  // the broadcast: slow motion on big moments, turf and dust, crowd excitement, the play-by-play line and the crowd's roar
  let slow = null, parts = [], hype = 0, tick = null, amb = null, hubTab = 'roster';
  const WXN = { clear: '☀ Clear skies', sunset: '🌇 Sunset kickoff', night: '🌙 Under the lights', rain: '🌧 Rain: slick ball', snow: '❄ Snow: slow going' };
  const wxPick = w => w < 1 ? 'clear' : pick(['clear', 'clear', 'sunset', 'night', 'night', 'rain', 'snow']);
  const R = Math.random, rnd = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)], clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const pname = () => pick(FN) + ' ' + pick(LN);

  /* ---------- the franchise: saved between sessions ---------- */
  function newRoster() { return POS.map(([p], i) => ({ p, name: pname(), st: i === 0 || i === 5 ? 2 : 1 + (R() < .4 ? 1 : 0), num: [12, 28, 81, 17, 66, 54, 3][i], age: 21 + Math.floor(R() * 6), lv: 0, xp: 0 })); }
  // five leagues: win the Pocket Bowl to move up. Every league's teams are tougher, and they pay better
  const LEAGUES = [['ROOKIE LEAGUE', '#cfd8e0'], ['PRO LEAGUE', '#3ddc84'], ['ALL-PRO LEAGUE', '#29e0ff'], ['LEGEND LEAGUE', '#c58cff'], ['HALL OF FAME LEAGUE', '#ffd23f']];
  const lg = F => Math.min(4, (F && F.league) || 0), payX = F => 1 + lg(F) * .25;
  function newSeason(F) {
    F.week = 0; F.season = (F.season || 0) + 1; F.games = []; F.playoff = 0;
    F.rec = TEAMS.map(() => ({ w: 0, l: 0 }));
    F.opp = TEAMS.map((t, i) => i === F.team ? 0 : clamp(1.6 + ((i * 7 + F.season * 3) % 8) * .38 + F.season * .12 + lg(F) * .75, 1.5 + lg(F) * .6, 5 + lg(F) * .7)); if (F.rival != null && F.rival !== F.team) F.opp[F.rival] += F.rivalB || 0;
    const others = TEAMS.map(t => t.i).filter(i => i !== F.team); F.sched = [];
    for (let w = 0; w < 10; w++) F.sched.push(others[(w + F.season) % others.length]);
    F.news = pick(NEWS); F.wx = Array.from({ length: 10 }, (_, w) => wxPick(w)); F.goal = F.goal || pick(GOALS)[0];
  }
  // the demo behind the title screen and the cover pose play with a throwaway team, never the player's saved one
  function tempF() { const F = { team: 0, roster: newRoster(), credits: 3, season: 0, picked: true, titles: 0 }; newSeason(F); return F; }
  function franchise() {
    let F = K.save.pb;
    if (!F || !F.roster) { F = K.save.pb = { team: 0, roster: newRoster(), credits: 3, season: 0, picked: false, titles: 0 }; newSeason(F); }
    rivalOf(F);
    for (const p of F.roster) { if (p.age == null) p.age = 22 + Math.floor(R() * 6); if (p.lv == null) { p.lv = 0; p.xp = 0; } }
    return F;
  }
  const star = p => { const r = S.F.roster.find(x => x.p === p); return r.st + (r.perk ? .5 : 0) + (r.perk2 ? .5 : 0) + Math.min(10, r.lv || 0) * .1; };
  /* ---------- between games: facilities, a weekly team goal, one practice a week ---------- */
  const FAC = [
    { k: 'train', n: 'Training Center', d: l => `Everyone runs ${3 * l}% faster` },
    { k: 'weight', n: 'Weight Room', d: l => `Break more tackles, and make them stick on defense` },
    { k: 'film', n: 'Film Room', d: l => `Their defense reads you slower; yours reads them faster` },
    { k: 'fans', n: 'Fan Zone', d: l => `+${l} credit${l === 1 ? '' : 's'} for every win` },
  ];
  const facCost = l => [3, 5, 8][l] || 0;
  const fac = k => ((S && S.F && S.F.fac) || {})[k] || 0;
  const GOALS = [['margin', 'Win by 14 or more'], ['tds', 'Score 3 touchdowns'], ['sack', 'Sack their QB on defense'], ['int', 'Pick off a pass on defense'], ['ankles', 'Break 3 ankles'], ['hold', 'Hold them to 7 points or fewer'], ['pass', 'Throw for 150 yards'], ['rush', 'Run for 80 yards'], ['tk', 'Make 3 tackles on defense']];
  function goalMet(k, g) { const s = g.stats, d = g.dstats || {}; return k === 'margin' ? g.us - g.them >= 14 : k === 'tds' ? s.td >= 3 : k === 'sack' ? d.sack > 0 : k === 'int' ? d.int > 0 : k === 'ankles' ? s.ankles >= 3 : k === 'hold' ? g.them <= 7 : k === 'pass' ? s.pass >= 150 : k === 'rush' ? s.rush >= 80 : k === 'tk' ? (d.tk || 0) >= 3 : false; }
  const weekKey = () => `${S.F.season}-${S.F.week}-${S.F.playoff}`;
  function facBuy(i) {
    const F = S.F, f = FAC[i]; F.fac = F.fac || {}; const l = F.fac[f.k] || 0;
    if (l >= 3) return say('Fully built', 1.2); if (F.credits < facCost(l)) { K.sfx(160, .15, 'square', .06); return say(`Need ${facCost(l)} credits`, 1.2, '#ff8a8a'); }
    F.credits -= facCost(l); F.fac[f.k] = l + 1; K.chime(587, [0, 4, 7, 12]); K.persist(); say(`${f.n} level ${l + 1}!`, 1.4, '#ffd23f');
  }
  function startPractice(kind) {
    const F = S.F; if (F.practiced === weekKey()) return say('Already practised this week', 1.2, '#ff8a8a');
    startGame(); S.g.practice = { kind, n: 0, good: 0, yds: 0 }; ambience(false);
    if (kind === 'kick') { startKick('fg', 30); cast('Kicking drill: three field goals, 30, 40 and 50 yards.'); }
    else { S.d.ball = 20; driveStart(20); cast('Juke drill: three runs from your own 20 against the full defense.'); }
  }
  function practiceAfter(r) {
    const pr = S.g.practice; pr.n++; pr.yds += r.kind === 'td' ? 100 - P.L : Math.max(0, r.kind === 'inc' || r.kind === 'int' ? 0 : P.gain || 0);
    if (pr.n < 3) { driveStart(20); return; } endPractice(Math.min(4, Math.floor(pr.yds / 25)), `${Math.round(pr.yds)} yards in three runs`);
  }
  function endPractice(cr, what) {
    const F = S.F; F.practiced = weekKey(); F.credits += cr; F.boost = cr >= 2 ? weekKey() : F.boost; S.g = null; mode = 'hub'; K.persist(); hubTab = 'practice';
    say(`Practice: ${what}. +${cr} credit${cr === 1 ? '' : 's'}${cr >= 2 ? ' · team fired up for the game!' : ''}`, 3, '#9cff3a');
  }
  const wxNow = () => S.F.playoff ? 'night' : (S.F.wx && S.F.wx[S.F.week]) || 'clear';
  const nm = p => { const r = S.F.roster.find(x => x.p === p); return r ? r.name.split(' ')[1] : p; };
  const who = p => p.role === 'RB' ? nm('RB') : p.role === 'WR1' ? nm('WR1') : p.role === 'WR2' ? nm('WR2') : p.role === 'QB' ? nm('QB') : 'the ' + ({ CB: 'corner', S: 'safety', LB: 'linebacker', DL: 'end' }[p.role] || 'lineman');
  const cast = t => { tick = { t, k: 0 }; };
  const oppTeam = () => TEAMS[S.oppI];
  const myTeam = () => { const t = TEAMS[S.F.team], u = K.skin && K.skin.u; return u ? Object.assign({}, t, { c: u[0], c2: u[1] }) : t; };   // the uniform you bought in the shop
  GAME.drawSkin = (g, s, r) => { const c = s.u ? s.u[0] : '#ff6a1a', c2 = s.u ? s.u[1] : '#1a1a2a'; g.fillStyle = c; g.beginPath(); g.arc(0, -r * .1, r * .62, Math.PI * .9, Math.PI * 2.2); g.fill(); g.fillStyle = c2; g.fillRect(-r * .62, -r * .12, r * 1.24, r * .14); g.fillStyle = '#ddd'; g.fillRect(r * .2, r * .05, r * .5, r * .1); g.fillStyle = c; g.beginPath(); g.roundRect(-r * .55, r * .3, r * 1.1, r * .55, 6); g.fill(); g.fillStyle = c2; g.font = `bold ${r * .4 | 0}px sans-serif`; g.textAlign = 'center'; g.fillText('12', 0, r * .72); };

  /* ---------- sound ---------- */
  const whistle = () => { K.sfx(2400, .18, 'sine', .07, 120); K.sfx(2600, .12, 'sine', .05, 0, .2); };
  const thud = () => { K.sfx(90, .18, 'triangle', .2, -40); K.sfx(160, .06, 'square', .05); };
  const crowd = (d = 1.6, v = .08) => { if (!K.ac || K.bot || K.save.mute) return; const ac = K.ac, n = ac.sampleRate * d, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (R() * 2 - 1) * Math.sin(Math.PI * i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .6; g.gain.value = v; s.buffer = b; s.connect(f).connect(g).connect(K.master); s.start(); };

  /* ---------- a game ---------- */
  function startGame() {
    const F = S.F; S.oppI = F.playoff ? S.oppI : F.sched[F.week];
    S.g = { us: 0, them: 0, poss: 0, maxPoss: 999, ot: false, q: 1, clock: QLEN, over: false, wx: wxNow(), best: null, stats: { pass: 0, rush: 0, td: 0, int: 0, ankles: 0, moves: 0, whiffs: 0 } };
    mode = 'field'; msg = null; kick = null; oppAnim = null; endCard = null; parts = []; slow = null; hype = .6;
    driveStart(25); crowd(1.2, .05); ambience(true); cast(`Kickoff: ${myTeam().nick} vs ${oppTeam().nick}. ${WXN[S.g.wx]}.`);
  }
  function driveStart(at) { S.d = { ball: at, down: 1, togo: 10, first: Math.min(100, at + 10) }; presnap(); chain.a = at; chain.b = S.d.first; }
  function quarter() { const g = S.g; return g.ot ? 'OT' : 'Q' + Math.min(4, g.q || 1); }
  const QLEN = 180, clockTxt = () => { const c = Math.max(0, Math.ceil(S.g.clock)); return `${Math.floor(c / 60)}:${String(c % 60).padStart(2, '0')}`; };
  // the clock runs during plays (sped up) and between them on a tackle in bounds; it stops for incompletions, the sideline and scores
  function tickClock(sec) {
    const g = S.g; if (!g || g.practice || g.over) return; g.clock -= sec;
    if (g.clock <= 0) {
      if (g.ot) { g.clock = 0; g.over = true; return; }
      if (g.q < 4) { g.q++; g.clock = QLEN; say(g.q === 3 ? 'HALFTIME' : `END OF Q${g.q - 1}`, 1.4, '#ffd23f'); cast(g.q === 3 ? 'Halftime. The band takes the field.' : `End of the ${['first', 'second', 'third'][g.q - 2]} quarter.`); }
      else { g.clock = 0; g.over = true; }
    } else if (g.q === 4 && !g.ot && g.clock < 120 && g.clock + sec >= 120) { say('TWO-MINUTE WARNING', 1.4, '#ffd23f'); }
  }
  // after any play or drive: is the game over? Tied at the end of regulation means sudden-death overtime
  function gameDone() {
    const g = S.g; if (!g || g.practice) return false;
    if (g.ot && g.us !== g.them) { finishGame(); return true; }
    if (!g.over) return false;
    if (g.us !== g.them) { finishGame(); return true; }
    g.ot = true; g.over = false; g.clock = 150; say('OVERTIME! Next score wins.', 1.8, '#ffd23f'); cast('Tied at the end of regulation. Sudden death!'); return false;
  }
  function mk(team, role, x, y, o = {}) { return { team, role, x, y, vx: 0, vy: 0, ...o }; }
  function presnap() {
    mode = 'field'; const d = S.d, L = d.ball, mid = FW / 2;
    const combos = [['go', 'slant'], ['post', 'curl'], ['out', 'go'], ['slant', 'corner'], ['curl', 'drag'], ['corner', 'post'], ['drag', 'go']], cmb = pick(combos);
    const fit = (1 + fac('train') * .03) * (S.F.boost === weekKey() && !S.g.practice ? 1.03 : 1), ws1 = (6.3 + star('WR1') * .45) * fit, ws2 = (6.2 + star('WR2') * .45) * fit, def = S.F.opp[S.oppI] || 2;
    P = {
      phase: 'call', t: 0, L, ball: null, carrier: null, thrown: false, play: null, gain: 0, result: null,
      off: [mk('o', 'QB', L - 1.5, mid), mk('o', 'WR1', L - .5, mid - 19, { route: ROUTES[cmb[0]], rname: cmb[0], sp: ws1, side: -1 }), mk('o', 'WR2', L - .5, mid + 19, { route: ROUTES[cmb[1]], rname: cmb[1], sp: ws2, side: 1 }),
        mk('o', 'RB', L - 6, mid + 1.5, { route: RBR[pick(Object.keys(RBR))], sp: (5.6 + star('RB') * .45) * fit, side: 1 }), mk('o', 'OL', L - .4, mid - 2.4), mk('o', 'OL', L - .4, mid), mk('o', 'OL', L - .4, mid + 2.4)],
      def: [mk('d', 'CB', L + 6, mid - 19, { cover: 1 }), mk('d', 'CB', L + 6, mid + 19, { cover: 2 }), mk('d', 'S', L + 15, mid, {}), mk('d', 'LB', L + 5, mid + 3, { cover: 3 }),
        mk('d', 'DL', L + .6, mid - 1.6), mk('d', 'DL', L + .6, mid + 1.6)],
      hold: 2.3 + star('OL') * .5 - def * .2, dsp: (5.1 + def * .33) * (S.g && S.g.wx === 'snow' ? .93 : 1), react: .7 - def * .06 + fac('film') * .05,
      lane: 0, laneY: mid, ref: { x: L - 7, y: FW - 2.6, sig: null },
    };
    P.lane = pick([-1, 0, 1]); P.laneY = clamp(mid + P.lane * 4.6, 3, FW - 3);
    P.def.forEach(p => p.sp = P.dsp * (p.role === 'DL' ? .78 : p.role === 'S' ? 1.02 : 1));
    P.off.forEach(p => { p.x0 = p.x; p.y0 = p.y; p.wi = 0; });
    cam = L - 14;
  }
  const qb = () => P.off[0];
  function snap(kind) {
    if (!P || P.phase !== 'call') return;
    P.play = kind; P.phase = 'live'; P.t = 0; whistle();
    const q = qb(); K.pop(sx(q.x), sy(q.y) - 70, 'HUT! HUT!', '#fff', 20); K.sfx(140, .05, 'square', .05); K.sfx(140, .05, 'square', .05, 0, .16);
    if (kind === 'run') { const rb = P.off[3]; rb.route = [[2.4, P.laneY - rb.y0], [30, P.laneY - rb.y0]]; rb.side = 1; cast(`${nm('QB')} turns and hands it to ${nm('RB')}...`); }
    else cast(`${nm('QB')} takes the snap and drops back...`);
  }
  // a throw: target point, flight time from distance, a little error from the QB's accuracy
  function throwAt(tx, ty) {
    if (!P || P.phase !== 'live' || P.play !== 'pass' || P.thrown || P.carrier) return;
    const q = qb(), arm = 22 + star('QB') * 6, dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy);
    if (d < 3) return;
    const k = Math.min(1, arm / d); tx = q.x + dx * k; ty = q.y + dy * k;
    const err = (1.25 - star('QB') * .17) * Math.min(d, arm) * .045;
    tx += rnd(-err, err); ty = clamp(ty + rnd(-err, err), .5, FW - .5);
    const dist = Math.hypot(tx - q.x, ty - q.y);
    P.ball = { x0: q.x, y0: q.y, tx, ty, t: 0, T: .32 + dist / (20 + star('QB') * 2.2), rec: near(P.off.slice(1, 4), tx, ty).p }; P.thrown = true; P.throwFrom = q.x; q.throwT = .35;
    cast(dist > 20 ? `${nm('QB')} lets it fly deep for ${P.ball.rec ? who(P.ball.rec) : 'nobody'}...` : `${nm('QB')} fires to ${P.ball.rec ? who(P.ball.rec) : 'the flat'}...`);
    K.sfx(500, .08, 'square', .06, 300);
  }
  // tap a receiver: lead them by where they will be when the ball arrives
  function throwTo(p) {
    const q = qb(), d = Math.hypot(p.x - q.x, p.y - q.y), T = .32 + d / (20 + star('QB') * 2.2);
    throwAt(p.x + p.vx * T * 1.05, p.y + p.vy * T * 1.05);
  }
  const near = (list, x, y) => list.reduce((b, p) => { const d = Math.hypot(p.x - x, p.y - y); return d < b.d ? { p, d } : b; }, { p: null, d: 1e9 });
  function land() {
    if (P.ball.tx > 109.6) { P.ball = null; cast('Caught... but out of the back of the end zone. Incomplete.'); return endPlay('OUT OF THE END ZONE', 'inc'); }
    const b = P.ball, rec = near(P.off.slice(1, 4), b.tx, b.ty), df = near(P.def, b.tx, b.ty), hands = rec.p ? star(rec.p.role === 'RB' ? 'RB' : rec.p.role) : 1;
    P.ball = null; const lp = rec.p && rec.p.leap > 0 ? 1 : 0;   // a receiver who went up for it reaches further and wins the fight for it
    if (df.d < 1 && (!rec.p || df.d < rec.d - .3 - lp * .6) && R() < .4 - lp * .25) { S.g.stats.int++; return endPlay('INTERCEPTED!', 'int'); }
    const slick = S.g.wx === 'rain' ? .3 : 0;
    if (rec.p && df.p && df.d < 1.5 && df.d < rec.d + .6 && R() < (.17 - hands * .02) * (lp ? .3 : 1)) { S.g.stats.int++; cast(`PICKED OFF! ${who(df.p)} jumps the route!`); return endPlay('INTERCEPTED!', 'int'); }
    if (rec.p && rec.d < 1.6 + hands * .16 + lp * .9 - slick) {
      if (df.d < .9 && R() < (.26 - hands * .04 + slick * .4) * (lp ? .35 : 1)) { cast(`Knocked away by ${who(df.p)}!`); return endPlay('BROKEN UP', 'inc'); }
      if (lp) { say(rec.d > 1.6 ? 'SKYED FOR IT!' : 'HIGH-POINTED IT!', 1.1, '#9cff3a'); crowd(1.2, .06); K.add(10, sx(b.tx), sy(b.ty) - 40, '#9cff3a'); }
      rec.p.x = b.tx; rec.p.y = b.ty; P.carrier = rec.p; P.caught = true; K.sfx(880, .07, 'square', .06); K.sfx(1320, .07, 'square', .05, 0, .07);
      if (!lp) say(pick(['CAUGHT!', 'GOT IT!', 'NICE GRAB!']), 1); cast(`${who(rec.p)} hauls it in!`); hype = Math.max(hype, .4); return;
    }
    cast(S.g.wx === 'rain' && rec.p && rec.d < 2.4 ? 'Slips right through his hands in the rain.' : 'Falls incomplete.'); endPlay('INCOMPLETE', 'inc');
  }
  function say(t, d = 1.4, c = '#fff') { msg = { t, d, k: 0, c }; }
  function endPlay(text, kind) {
    if (P.phase === 'over') return;
    P.phase = 'over'; P.t = 0; P.result = { text, kind };
    const d = S.d, spot = P.carrier ? P.carrier.x : kind === 'sack' ? qb().x : d.ball;
    if (kind === 'td') { banner('TOUCHDOWN!', myTeam().c, myTeam().c2); confetti(140); celebrate(); S.g.stats.td++; K.add(70, 640, 300, '#ffd23f'); K.coin(2); K.chime(523, [0, 4, 7, 12, 16]); crowd(2.4, .1); K.shake(10); K.burst(sx(100), sy(FW / 2), ['#ffd23f', '#fff', myTeam().c], 40, 520); }
    else if (kind === 'int') { K.sfx(140, .5, 'sawtooth', .08, -60); K.shake(6); banner('PICKED OFF', oppTeam().c, oppTeam().c2); }
    else if (kind === 'tackle' || kind === 'sack' || kind === 'out') { const g = Math.round(spot - d.ball); P.gain = g; if (P.caught || P.play === 'run') S.g.stats[P.play === 'run' && !P.caught ? 'rush' : 'pass'] += g; thud(); }
    if (kind === 'tackle' || kind === 'sack') tickClock(rnd(12, 22));
    if (kind === 'tackle' || kind === 'out' || kind === 'sack') {
      d.ball = clamp(spot, 1, 99); d.togo = d.first - d.ball;
      if (d.ball >= d.first) { P.result.text += '  ·  FIRST DOWN!'; P.result.first = true; P.ref.sig = 'first'; }
    }
    const gain = Math.round(spot - P.L), c = P.carrier, ank = P.ankles || 0;
    if (kind === 'td') { P.ref.sig = 'td'; P.ref.x = 99; hype = 1; cast(`TOUCHDOWN ${myTeam().nick.toUpperCase()}! ${c ? who(c) : 'He'} takes it ${Math.max(1, Math.round(100 - P.L))} yards to the house!`); }
    else if (kind === 'sack') cast(`${nm('QB')} is buried. Sack.`);
    else if (kind === 'tackle' && c) cast(gain > 15 ? `${who(c)} is finally dragged down after ${gain} yards!` : gain > 0 ? `${who(c)} picks up ${gain}.` : gain === 0 ? 'Stuffed at the line.' : `Dropped for a loss of ${-gain}.`);
    else if (kind === 'out' && c) cast(`${who(c)} steps out after ${gain}.`);
    if (c && (kind === 'tackle' || kind === 'out' || kind === 'td')) {
      const yds = kind === 'td' ? Math.round(100 - P.L) : gain, v = yds + ank * 8 + (kind === 'td' ? 25 : 0);
      S.g.long = Math.max(S.g.long || 0, yds);
      if (!S.g.best || v > S.g.best.v) S.g.best = { v, text: `${who(c)}: ${yds}-yard ${kind === 'td' ? 'touchdown' : P.caught ? 'catch and run' : 'run'}${ank ? `, ${ank} broken ankle${ank > 1 ? 's' : ''}` : ''}` };
      if (yds > 15) hype = Math.max(hype, .8);
    }
  }
  // after the result card: next down, a kick, or the end of the drive
  function afterPlay() {
    const d = S.d, r = P.result;
    if (isDaily()) { const pr = S.g.practice; pr.n++; if (r.kind === 'td') return endDaily(true); if (pr.n >= pr.max || r.kind === 'int' || (d.down >= 4 && !r.first)) return endDaily(false); }
    else if (S.g.practice) return practiceAfter(r);
    if (r.kind !== 'td' && gameDone()) return;
    if (r.kind === 'td') return startKick('xp', 2);
    if (r.kind === 'int') return driveOver('int', d.ball);
    if (r.first) { d.down = 1; d.first = Math.min(100, d.ball + 10); d.togo = d.first - d.ball; return presnap(); }
    if (r.kind === 'inc') d.togo = d.first - d.ball;
    if (d.down >= 4) return driveOver('downs', d.ball);
    d.down++; presnap();
  }
  function fgRange() { return 100 - S.d.ball + 17 <= 54; }
  function fourth(choice) {
    if (choice === 'punt') return driveOver('punt', S.d.ball);
    if (choice === 'fg') return startKick('fg', 100 - S.d.ball + 17);
  }
  // kicking: a needle sweeps across the bar; stop it in the green
  function startKick(kind, yards) {
    const ks = star('K'), w = kind === 'xp' ? .3 + ks * .03 : clamp(.32 - (yards - 20) * .006 + ks * .035, .07, .34);
    mode = 'kick'; kick = { kind, yards, w, c: rnd(.35, .65), n: 0, dir: 1, sp: .9 + yards * .012, done: false, t: 0 };
  }
  function kickNow() {
    if (!kick || kick.done) return;
    kick.done = true; kick.t = 0; kick.good = Math.abs(kick.n - kick.c) <= kick.w / 2;
    K.sfx(180, .1, 'square', .12); if (kick.good) { K.chime(659, [0, 7, 12]); crowd(1.4, .07); setTimeout(() => { if (kick && kick.good) K.burst(640, 260, ['#ffd23f', '#fff', myTeam().c], 40, 420); }, 1000); } else K.sfx(220, .4, 'triangle', .08, -120);
  }
  function kickDone() {
    const k = kick; kick = null;
    if (S.g.practice) { const pr = S.g.practice; pr.n++; if (k.good) pr.good++; if (pr.n < 3) return startKick('fg', 30 + pr.n * 10); return endPractice(pr.good, `${pr.good} of 3 field goals`); }
    if (S.g.ot && k.kind !== 'xp' && k.good) { S.g.us += 3; return finishGame(); }
    if (k.kind === 'xp') { S.g.us += 6 + (k.good ? 1 : 0); return driveOver('score', 0); }
    if (k.good) { S.g.us += 3; K.add(30); return driveOver('score', 0); }
    driveOver('fgmiss', S.d.ball);
  }
  // their drive, simulated against your defense; where it starts depends on how yours ended
  function driveOver(how, spot) {
    if (gameDone()) return;
    const g = S.g; g.poss++;
    const def = star('DEF'), opp = S.F.opp[S.oppI] || 2, give = how === 'int' || how === 'downs' ? clamp((100 - spot) / 100, .1, .9) : how === 'punt' ? .15 : how === 'fgmiss' ? .3 : 0;
    const pTD = clamp(.24 + (opp - def) * .07 + give * .3, .05, .8), pFG = .2;
    const r = R(), res = r < pTD ? 'td' : r < pTD + pFG ? 'fg' : R() < .7 ? 'punt' : 'turnover';
    const pts = res === 'td' ? 7 : res === 'fg' ? 3 : 0;
    // where they start: on the spot of your turnover, after a punt or a missed kick deep in their end, or after your score from their 25
    const start = how === 'int' || how === 'downs' || how === 'fgmiss' ? clamp(100 - spot, 5, 80) : how === 'punt' ? rnd(14, 32) : 25;
    // and where your next drive starts: the 25 after they score, deep after their punt, wherever they coughed it up after a turnover
    const end = res === 'punt' ? clamp(start + rnd(10, 35), start, 70) : clamp(start + rnd(5, 30), start, 80), after = res === 'td' || res === 'fg' ? 25 : res === 'punt' ? rnd(12, 32) : clamp(100 - end, 15, 70);
    g.poss++;
    oppAnim = { choice: true, res, pts, t: 0, from: how, start: Math.round(start), end: res === 'td' ? 100 : res === 'fg' ? Math.max(start, 72) : Math.round(end), after: Math.round(after) };
    mode = 'opp'; wipeTo(oppTeam().c);
  }
  function oppDone() {
    const a = oppAnim; oppAnim = null; S.g.them += a.pts;
    const g = S.g; tickClock(rnd(70, 150)); if (gameDone()) return;
    driveStart(a.res === 'td' || a.res === 'fg' ? 25 : a.after);
  }
  function finishGame() {
    const F = S.F, g = S.g, win = g.us > g.them, goal = F.goal && goalMet(F.goal, g), riv = rivalResult(F, win), earn = Math.round(((win ? 2 + fac('fans') : 1) + Math.min(3, g.stats.td) + (goal ? 2 : 0)) * payX(F)) + riv; hype = win ? 1 : 0;
    const goalT = F.goal && (GOALS.find(x => x[0] === F.goal) || [])[1]; F.goal = pick(GOALS.filter(x => x[0] !== F.goal))[0];
    F.credits += earn; K.coin(win ? 4 : 1);
    if (win) { K.add(200, 640, 300, '#3ddc84'); K.chime(523, [0, 4, 7, 12]); } else K.sfx(200, .6, 'triangle', .08, -100);
    endCard = { win, earn, us: g.us, them: g.them, opp: S.oppI, stats: g.stats, playoff: F.playoff, best: g.best, dstats: g.dstats, goal, goalT, lvl: gameXP(F, g, win), recs: gameRecords(F, g, win), riv: S.oppI === F.rival ? (win ? 'win' : 'loss') : null };
    if (!win && endCard.riv) F.news = TRASH[Math.floor(R() * TRASH.length)].replace('{R}', TEAMS[F.rival].nick);
    if (!F.playoff) {
      F.rec[F.team][win ? 'w' : 'l']++; F.rec[S.oppI][win ? 'l' : 'w']++;
      // the rest of the league plays too
      const rest = TEAMS.map(t => t.i).filter(i => i !== F.team && i !== S.oppI).sort(() => R() - .5);
      for (let i = 0; i + 1 < rest.length; i += 2) { const a = rest[i], b = rest[i + 1], pa = .5 + (F.opp[a] - F.opp[b]) * .12; if (R() < pa) { F.rec[a].w++; F.rec[b].l++; } else { F.rec[b].w++; F.rec[a].l++; } }
      F.games.push({ opp: S.oppI, us: g.us, them: g.them }); F.week++;
    }
    mode = 'result'; K.persist();
  }
  function standings() { const F = S.F; return TEAMS.map(t => ({ t, ...F.rec[t.i] })).sort((a, b) => b.w - a.w || a.l - b.l || (b.t.i === F.team) - (a.t.i === F.team)); }
  // back to the team screen, or on to the playoffs, or the end of the season
  function fromResult() {
    const F = S.F, c = endCard;
    if (F.playoff) {
      if (!c.win) return seasonOver(false, F.playoff === 1 ? 'Out in the semifinal' : 'Lost the Pocket Bowl');
      if (F.playoff === 2) { F.titles = (F.titles || 0) + 1; K.add(1000); return seasonOver(true, 'Pocket Bowl champions!'); }
      F.playoff = 2; S.oppI = standings().filter(x => x.t.i !== F.team)[0].t.i; mode = 'hub'; K.persist(); return;
    }
    if (F.week >= 10) {
      const top = standings().slice(0, 4).map(x => x.t.i);
      if (!top.includes(F.team)) return seasonOver(false, 'Missed the playoffs');
      F.playoff = 1; S.oppI = top.filter(i => i !== F.team)[top.length - 2] ?? top.find(i => i !== F.team);
    }
    mode = 'hub'; K.persist();
  }
  function seasonOver(champ, title) {
    const F = S.F, r = F.rec[F.team];
    let up = '';
    if (champ) { (F.banners = F.banners || []).push({ s: F.season, lg: lg(F) }); if (lg(F) >= 4) F.hofTitle = true; for (const p of F.roster) p.rings = (p.rings || 0) + 1; if (lg(F) < 4) { F.league = lg(F) + 1; up = ` PROMOTED to the ${LEAGUES[F.league][0]}! Tougher teams, bigger pay.`; } else up = ' You rule the Hall of Fame League, and the teams keep getting tougher.'; }
    F.leagueTop = Math.max(F.leagueTop || 0, lg(F));
    const text = `${myTeam().city} ${myTeam().nick} went ${r.w}-${r.l}${champ ? ' and lifted the Pocket Bowl' : ''}.${up} Season ${F.season} is over: your roster and credits carry into the next one.${F.titles ? ' Titles: ' + F.titles + '.' : ''}`;
    F.credits += 2 + lg(F); offseason(F); newSeason(F); K.persist();
    K.over({ title, text, delay: 300 });
  }
  /* ---------- the long game: records, the trophy room, gear you unlock, the daily play and a rival ---------- */
  const REC = [['td', 'Most touchdowns in a game', ''], ['pass', 'Most passing yards in a game', ' yds'], ['rush', 'Most rushing yards in a game', ' yds'], ['long', 'Longest play', ' yds'], ['margin', 'Biggest win', ' pts'], ['ankles', 'Most ankles broken in a game', '']];
  const tot = F => F.tot || (F.tot = { g: 0, w: 0, td: 0, pass: 0, ankles: 0, big: 0 });
  const GEAR = {
    field: [['classic', 'Classic Turf', null, () => true], ['retro', 'Retro Dirt', 'Reach the Pro League', F => (F.leagueTop || 0) >= 1], ['neon', 'Neon Night', 'Win 25 games', F => tot(F).w >= 25], ['royal', 'Royal Purple', 'Reach the Legend League', F => (F.leagueTop || 0) >= 3], ['gold', 'Golden Field', 'Win the Hall of Fame League Bowl', F => !!F.hofTitle]],
    trail: [['none', 'No trail', null, () => true], ['fire', 'Fire Trail', 'Score 10 touchdowns', F => tot(F).td >= 10], ['ice', 'Ice Trail', 'Throw for 2,000 yards', F => tot(F).pass >= 2000], ['comet', 'Comet Trail', 'Break 50 ankles', F => tot(F).ankles >= 50], ['rainbow', 'Rainbow Trail', 'Score 100 touchdowns', F => tot(F).td >= 100]],
    celeb: [['confetti', 'Confetti', null, () => true], ['fireworks', 'Fireworks', 'Win a Pocket Bowl', F => (F.titles || 0) >= 1], ['coins', 'Gold Rain', 'Win 10 games by 21 or more', F => tot(F).big >= 10], ['lightning', 'Lightning Strike', 'Score 50 touchdowns', F => tot(F).td >= 50]],
  };
  const GEARN = { field: 'FIELD', trail: 'BALL TRAIL', celeb: 'TOUCHDOWN CELEBRATION' };
  const gearOn = k => (S && S.F && S.F.gear && S.F.gear[k]) || GEAR[k][0][0];
  const FIELDC = { retro: ['#8a7a3a', '#7d6f34'], neon: ['#141436', '#18183e'], royal: ['#3a1a5a', '#331650'], gold: ['#8a6a14', '#7d5f10'] };
  function newGear(F) {
    const seen = F.gearSeen || (F.gearSeen = []), got = [];
    for (const k of Object.keys(GEAR)) for (const [id, n, need, ok] of GEAR[k]) if (need && ok(F) && !seen.includes(id)) { seen.push(id); got.push(`🎁 Unlocked: ${n} (${GEARN[k].toLowerCase()})`); }
    return got;
  }
  // after every real game: totals, records, banners and gear
  function gameRecords(F, g, win) {
    const T = tot(F), s = g.stats, d = g.dstats || {}, R0 = F.recs || (F.recs = {}), out = [];
    T.g++; if (win) T.w++; T.td += s.td; T.pass += s.pass; T.ankles += s.ankles || 0; if (win && g.us - g.them >= 21) T.big++;
    const now = { td: s.td, pass: Math.round(s.pass), rush: Math.round(s.rush), long: Math.round(g.long || 0), margin: win ? g.us - g.them : 0, ankles: s.ankles || 0 };
    for (const [k, n, u] of REC) if (now[k] > 0 && now[k] > (R0[k] ? R0[k].v : 0)) { const had = !!R0[k]; R0[k] = { v: now[k], s: F.season }; if (had) out.push(`📜 NEW RECORD: ${n.toLowerCase()}, ${now[k]}${u}!`); }
    return out.concat(newGear(F));
  }
  function celebrate() {
    const c = gearOn('celeb'), v = K.view;
    if (c === 'fireworks') for (let i = 0; i < 5; i++) setTimeout(() => { K.burst(rnd(200, 1080), rnd(120, 300), [pick(['#ff5a4a', '#29e0ff', '#ffd23f', '#c58cff', '#9cff3a']), '#fff'], 50, 520); K.sfx(rnd(300, 600), .25, 'sawtooth', .04, -200); }, i * 220);
    if (c === 'coins') for (let i = 0; i < 6; i++) setTimeout(() => K.burst(rnd(150, 1130), 80, ['#ffd23f', '#ffb02e', '#fff4b0'], 30, 380), i * 120);
    if (c === 'lightning') { flashT = 1; K.shake(16); K.sfx(80, .6, 'sawtooth', .1, -40); K.burst(640, 260, ['#fff', '#ffd23f', '#29e0ff'], 90, 700); }
  }
  let flashT = 0;
  function drawTrail(g, b, k) {
    const tr = gearOn('trail'); if (tr === 'none') return;
    for (let j = 10; j >= 1; j--) { const kk = k - j * .025; if (kk <= 0) continue; const x = b.x0 + (b.tx - b.x0) * kk, y = b.y0 + (b.ty - b.y0) * kk, h = Math.sin(kk * Math.PI) * (12 + b.T * 22), a = (1 - j / 11) * .8;
      g.globalAlpha = a; g.fillStyle = tr === 'fire' ? (j % 2 ? '#ff6a1a' : '#ffd23f') : tr === 'ice' ? (j % 2 ? '#bff8ff' : '#29e0ff') : tr === 'comet' ? (j % 3 ? '#fff' : '#c58cff') : `hsl(${(j * 36 + anim * 300) % 360},100%,62%)`;
      g.beginPath(); g.arc(sx(x), sy(y) - 22 - h * 4, 6 - j * .4, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  // the daily play: one short situation a day, the same for everyone. Keep the streak going; every 7th day brings a free Elite pack
  const dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  const DAILY = [
    { t: '4th & goal from the 3', ball: 97, down: 4, togo: 3, max: 1 }, { t: 'Score from the 20 in 2 plays', ball: 80, down: 1, togo: 10, max: 2 },
    { t: '3rd & goal from the 8', ball: 92, down: 3, togo: 8, max: 2 }, { t: 'Score from midfield in 4 plays', ball: 50, down: 1, togo: 10, max: 4 },
    { t: 'Snow game: score from the 30 in 3 plays', ball: 70, down: 1, togo: 10, max: 3, wx: 'snow' }, { t: 'Rain: score from the 25 in 3 plays', ball: 75, down: 1, togo: 10, max: 3, wx: 'rain' },
    { t: 'Score from your own 40 in 5 plays', ball: 40, down: 1, togo: 10, max: 5 }, { t: 'Under the lights: score from the 35 in 3 plays', ball: 65, down: 1, togo: 10, max: 3, wx: 'night' },
  ];
  const dailyOf = () => DAILY[((dayNo() * 7919) % DAILY.length + DAILY.length) % DAILY.length];
  const isDaily = () => S && S.g && S.g.practice && S.g.practice.kind === 'daily';
  const dailyDone = F => F.daily && F.daily.day === dayNo();
  function startDaily() {
    const F = S.F; if (dailyDone(F)) return say('Today\'s play is done. Come back tomorrow!', 1.6, '#ff8a8a');
    const D = dailyOf(); startGame(); S.g.practice = { kind: 'daily', n: 0, max: D.max }; if (D.wx) S.g.wx = D.wx; ambience(false);
    S.d = { ball: D.ball, down: D.down, togo: D.togo, first: Math.min(100, D.ball + D.togo) }; presnap(); chain.a = D.ball; chain.b = S.d.first;
    cast(`DAILY PLAY: ${D.t}. Make it count!`);
  }
  function endDaily(win) {
    const F = S.F, d = F.daily || { streak: 0, day: 0, best: 0 }, dn = dayNo();
    d.streak = d.day === dn - 1 ? d.streak + 1 : 1; d.day = dn; d.won = win; d.best = Math.max(d.best || 0, d.streak); F.daily = d;
    let cr = win ? 2 + Math.min(4, d.streak - 1) : 1, extra = '';
    if (d.streak % 7 === 0) { F.eliteTok = (F.eliteTok || 0) + 1; extra = ' · Day 7: a FREE ELITE PACK!'; K.chime(659, [0, 4, 7, 12, 16]); }
    F.credits += cr; S.g = null; mode = 'hub'; hubTab = 'practice'; K.persist();
    say(`${win ? 'DAILY PLAY DONE!' : 'So close.'} +${cr} credit${cr === 1 ? '' : 's'} · 🔥 ${d.streak} day${d.streak === 1 ? '' : 's'}${extra}`, 3.2, win ? '#9cff3a' : '#ffd23f');
  }
  // the rival: one team has it in for you. Every time they beat you they get tougher; beat them for a bonus
  const TRASH = ['"You got lucky last time." - the {R} coach', '{R} fans printed shirts mocking your QB.', 'The {R} say your stadium smells like old socks.', '"We\'re going to run you off the field." - {R} linebacker', '{R}: "Nobody remembers the Pilots." Wait, that\'s not even you.', 'The {R} painted their locker room in your colors. Then they painted over it.'];
  function rivalOf(F) { if (F.rival == null || F.rival === F.team) { const o = TEAMS.map(t => t.i).filter(i => i !== F.team); F.rival = o[Math.floor(R() * o.length)]; F.rivalB = 0; F.rivalRec = { w: 0, l: 0 }; } return F.rival; }
  function rivalResult(F, win) {
    if (S.oppI !== rivalOf(F)) return 0;
    F.rivalRec[win ? 'w' : 'l']++;
    if (win) { F.rivalB = Math.max(0, (F.rivalB || 0) - .15); return 3; }
    F.rivalB = Math.min(1.5, (F.rivalB || 0) + .3); F.opp[F.rival] = (F.opp[F.rival] || 2) + .3; return 0;
  }
  /* ---------- the offseason: everyone gets a year older. Young players can break out, veterans slow down, and the old ones retire ---------- */
  function offseason(F) {
    const out = []; F.ring = F.ring || [];
    F.roster.forEach((p, i) => {
      p.yrs = (p.yrs || 0) + 1; p.best = Math.max(p.best || 0, p.st); p.age = (p.age || 24) + 1;
      if (p.age >= 34 && (p.age >= 37 || R() < (p.age - 33) * .3)) {
        const honor = p.best >= 4 || (p.lv || 0) >= 5 || (p.rings || 0) > 0 || p.yrs >= 6;
        if (honor) { F.ring.unshift({ name: p.name, p: p.p, num: p.num, yrs: p.yrs, rings: p.rings || 0, best: p.best, lv: p.lv || 0, yds: Math.round(p.yds || 0), gp: p.gp || 0, s: F.season }); F.ring = F.ring.slice(0, 16); }
        const rk = { p: p.p, name: pname(), st: 1 + (R() < .5 ? 1 : 0) + lg(F) * (R() < .5 ? 1 : 0), num: 1 + Math.floor(R() * 98), age: 21 + Math.floor(R() * 2), lv: 0, xp: 0 }; rk.st = Math.min(5, rk.st);
        F.roster[i] = rk; out.push([`👋 ${p.name} (${p.p}) retires at ${p.age}${honor ? ': into the Ring of Honor!' : '.'}`, honor ? '#ffd23f' : '#cfd8e0'], [`🆕 Rookie ${rk.name} takes over at ${p.p} (${'★'.repeat(rk.st)})`, '#9cff3a']);
      } else if (p.age >= 31 && p.st > 1 && R() < (p.age - 30) * .2) { p.st--; out.push([`📉 ${p.name} is slowing down at ${p.age}: now ${'★'.repeat(p.st)}`, '#ff8a8a']); }
      else if (p.age <= 25 && p.st < 5 && R() < .28) { p.st++; out.push([`📈 Breakout! ${p.name} jumps to ${'★'.repeat(p.st)}`, '#9cff3a']); }
    });
    F.offs = out.length ? out : [['A quiet offseason. Everyone is back, a year older.', '#cfd8e0']];
  }
  // after every game each player earns XP; levels add a tenth of a star each, level 5 brings a perk and level 10 a second one
  const XPN = lv => 40 + lv * 25;
  function gameXP(F, g, win) {
    const s = g.stats, d = g.dstats || {}, ups = [];
    const role = { QB: s.pass / 12 + s.td * 3, RB: s.rush / 8, WR1: s.pass / 22, WR2: s.pass / 22, OL: (s.pass + s.rush) / 30, DEF: (d.tk || 0) * 2 + (d.sack || 0) * 5 + (d.int || 0) * 6 + (d.pbu || 0) * 3 + (g.them <= 14 ? 6 : 0), K: g.us / 3 };
    for (const p of F.roster) {
      p.gp = (p.gp || 0) + 1; if (p.p === 'QB') p.yds = (p.yds || 0) + s.pass; if (p.p === 'RB') p.yds = (p.yds || 0) + s.rush;
      if ((p.lv || 0) >= 10) continue;
      p.xp = (p.xp || 0) + Math.round((win ? 14 : 8) + Math.min(30, Math.max(0, role[p.p] || 0)));
      while ((p.lv || 0) < 10 && p.xp >= XPN(p.lv || 0)) {
        p.xp -= XPN(p.lv || 0); p.lv = (p.lv || 0) + 1; let extra = '';
        const pool = PERKS[p.p.startsWith('WR') ? 'WR' : p.p];
        if (p.lv === 5 && !p.perk) { p.perk = pick(pool); extra = ` · ✦ ${p.perk}`; }
        else if (p.lv === 10) { p.perk2 = pool.find(x => x !== p.perk) || pool[0]; extra = ` · ✦✦ ${p.perk2}`; }
        ups.push(`${p.name} (${p.p}) reached level ${p.lv}${extra}`);
      }
      if (p.lv >= 10) p.xp = 0;
    }
    return ups;
  }
  function upgrade(i) {
    const F = S.F, p = F.roster[i], cost = p.st + 1;
    if (p.st >= 5) return say('Already a superstar', 1.2);
    if (F.credits < cost) { K.sfx(160, .15, 'square', .06); return say(`Need ${cost} credits`, 1.2, '#ff8a8a'); }
    F.credits -= cost; p.st++; K.chime(659, [0, 4, 7]); K.persist(); say(`${p.name} is now ${'★'.repeat(p.st)}`, 1.4, '#ffd23f');
  }

  /* ---------- simulation of a live play ---------- */
  function stepTo(p, tx, ty, sp, dt) { const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(sp, d / dt); p.vx = dx / d * v; p.vy = dy / d * v; p.x += p.vx * dt; p.y = clamp(p.y + p.vy * dt, .3, FW - .3); }
  // run toward a spot but turn like a person: heading swings round at a limited rate, so the path curves instead of snapping
  function chase(p, tx, ty, sp, dt, turn = 7) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy); if (d < .15) { p.vx *= .8; p.vy *= .8; return; }
    const want = Math.atan2(dy, dx), cur = Math.hypot(p.vx, p.vy) > .4 ? Math.atan2(p.vy, p.vx) : want; let da = want - cur; da = Math.atan2(Math.sin(da), Math.cos(da));
    const a = cur + clamp(da, -turn * dt, turn * dt), v = Math.min(sp, d / dt, d * 4 + 1);
    p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v; p.x += p.vx * dt; p.y = clamp(p.y + p.vy * dt, .3, FW - .3);
  }
  function runRoute(p, dt) {
    const r = p.route; if (!r) return;
    if (p.wi < r.length) { const [ax, ay] = r[p.wi], tx = Math.min(108.5, p.x0 + ax), ty = p.y0 + ay * (p.side || 1); stepTo(p, tx, ty, p.sp, dt); if (Math.hypot(tx - p.x, ty - p.y) < .3) p.wi++; }
    else if (p.x < 108) stepTo(p, Math.min(108.5, p.x + (p.vx || p.sp)), p.y + (p.vy || 0) * .2, p.sp, dt); else stepTo(p, 108.5, p.y + (FW / 2 - p.y) * .3, p.sp * .5, dt);
  }
  function update(dt) {
    if (msg && (msg.k += dt) > msg.d) msg = null;
    if (mode === 'kick') { const k = kick; if (!k.done) { k.n += k.dir * k.sp * dt; if (k.n > 1) { k.n = 1; k.dir = -1; } if (k.n < 0) { k.n = 0; k.dir = 1; } } else if ((k.t += dt) > 1.6) kickDone(); return; }
    if (mode === 'opp') { if (oppAnim.choice) return; if ((oppAnim.t += dt) > 3) oppDone(); return; }
    if (mode === 'def') { if (Q) defUpdate(dt); return; }
    if (mode !== 'field' || !P) return;
    P.t += dt;
    const q = qb(), mid = FW / 2;
    for (const p of [...P.off, ...P.def]) { if (p.leap > 0) p.leap -= dt; if (p.pump > 0) p.pump -= dt; if (p.throwT > 0) p.throwT -= dt; if (p.armsUp > 0) p.armsUp -= dt; }
    if (P.phase === 'over') { overStep(dt); if (P.t > (P.result && P.result.kind === 'td' ? 2.9 : 1.8)) afterPlay(); return; }
    if (P.phase === 'live') {
      tickClock(dt * 2.5);
      const wxs = S.g.wx === 'snow' ? .93 : S.g.wx === 'rain' ? .97 : 1, ol = P.off.slice(4), dls = P.def.filter(p => p.role === 'DL');
      // the line holds for a while; on a run it also drives the ends away from the hole
      const holdOn = P.t < P.hold + (P.play === 'run' ? .5 : 0) && (!P.carrier || (P.play === 'run' && !P.caught));
      // offense
      if (!P.carrier) {
        if (P.play === 'run' && P.t > .45) { P.carrier = P.off[3]; P.off[3].route = null; }
        if (q.spin > 0) { q.spin -= dt; stepTo(q, q.x - .4, q.jy, 7, dt); } else stepTo(q, P.L - (P.play === 'run' ? 1.5 : 4.5), q.y, 3.4, dt);
        // once the ball is up, the man it's thrown to (and anyone close) breaks off the route and bends toward where it will come down
        for (const p of P.off.slice(1, 4)) if (p !== P.carrier) { const b = P.ball; if (b && (p === b.rec || Math.hypot(b.tx - p.x, b.ty - p.y) < 8)) chase(p, b.tx, b.ty, p.sp * (p === b.rec ? 1.06 : .95), dt); else runRoute(p, dt); }
      } else {
        const c = P.carrier, patient = keys.left || (ptr && ptr.steer && ptr.x < sx(c.x) - 40);
        const sp = (c.sp || 5.6) * wxs * (c.juke > 0 ? (c.spin > 0 ? 1.12 : 1.35) : patient ? .62 : 1);
        if (c.spin > 0) c.spin -= dt;
        if (c.dive) {   // a lunge for the line: nobody can stop it mid-air, and the play ends where it lands
          const D = c.dive; D.t += dt; c.x = D.x0 + (D.x1 - D.x0) * Math.min(1, D.t / D.T); c.vx = 8; c.vy = 0;
          if (c.x >= 100) { c.x = 100.5; c.dive = null; return endPlay('TOUCHDOWN!', 'td'); }
          if (D.t >= D.T) { c.dive = null; puff(c.x, c.y, 8); return endPlay(`${S.d.first < 100 && c.x >= S.d.first ? 'STRETCHED IT' : 'DIVE'}  ${fmtGain(c.x - S.d.ball)}`, 'tackle'); }
        } else {
          let ty = c.y; const steer = keys.up || keys.down || (ptr && ptr.steer);
          if (keys.up) ty -= 6; if (keys.down) ty += 6; if (ptr && ptr.steer) ty = clamp((ptr.y - FY) / YY, .5, FW - .5);
          if (!steer && P.play === 'run' && !P.caught && c.x < P.L + 2.5) ty = P.laneY;   // he follows his blocking to the hole until you take over
          if (c.juke > 0) { c.juke -= dt; ty = c.jy; }
          const pvy = c.vy; stepTo(c, c.x + sp, ty, sp, dt); if (c.jcd > 0) c.jcd -= dt;
          if (Math.abs(c.vy - pvy) > 2.5) turf(c.x, c.y, 3);   // a hard cut tears up the turf
          if (c.juke > 0 || c.spin > 0) (c.trail = c.trail || []).push({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, spin: c.spin, a: .55 });
        }
        // everyone without the ball looks for someone to block
        for (const p of P.off) if (p !== c && p.role !== 'QB' && !(p.role === 'OL' && holdOn)) { if (!block(p, dt, p.role === 'OL' ? 3 : 5.5)) stepTo(p, c.x + 2, p.y + (c.y - p.y) * .02, 4.6, dt); }
      }
      // line play: blockers hold the rush, then it gets home
      for (const [i, dl] of dls.entries()) { dl.held = 0; if (holdOn && !(dl.stun > 0)) { const o = ol[i * 2]; dl.held = 1; dl.x = Math.max(dl.x, o.x + .9); dl.y += (o.y - dl.y) * .05; if (P.play === 'run') { dl.y = clamp(dl.y + Math.sign(dl.y - P.laneY || 1) * 1.6 * dt, .5, FW - .5); o.y += (dl.y - o.y) * .2; } } }
      if (holdOn || !P.carrier) for (const o of ol) { const tg = near(dls, o.x, o.y); if (tg.p && P.t < P.hold + .5) stepTo(o, tg.p.x - .9, tg.p.y, 2.5, dt); }
      // defense
      for (const d of P.def) {
        if (d.stun > 0) { d.stun -= dt; if (d.stun <= 0) d.fell = false; continue; }
        if (d.held) continue;
        if (d.bite > 0) { d.bite -= dt; stepTo(d, d.x - 2, d.y + (qb().y - d.y) * .1, d.sp * .7, dt); continue; }   // bit on the pump fake: crashing toward the line
        if (P.t < P.react && d.role !== 'DL') continue;
        if (P.carrier) { pursue(d, P.carrier, dt); continue; }
        if (P.ball && d.role !== 'DL') { const b = P.ball, dd = Math.hypot(b.tx - d.x, b.ty - d.y); if (dd < 9) stepTo(d, b.tx, b.ty, d.sp * .95, dt); else stepTo(d, d.x + .5, d.y, d.sp * .5, dt); }
        else if (d.role === 'DL') { if (P.t > P.hold) stepTo(d, q.x, q.y, d.sp, dt); }
        else if (d.cover) { const m = P.off[d.cover], back = d.role === 'LB' ? 1.8 : 2.6; stepTo(d, m.x + back - Math.min(1.6, P.t * .35), m.y + (mid - m.y) * .06, d.sp * .97, dt); }
        else { const deep = P.off.slice(1, 3).reduce((a, b) => a.x > b.x ? a : b); stepTo(d, Math.max(P.L + 14, deep.x + 5), d.y + (deep.y - d.y) * .3, d.sp * .9, dt); }
      }
      // the ball in the air
      if (P.ball) { P.ball.t += dt; if (P.ball.t >= P.ball.T) land(); }
      // sacks, tackles, touchdowns, sidelines
      if (!P.carrier && !P.thrown && P.play === 'pass') { for (const d of P.def) if (d.role === 'DL' && !(d.stun > 0) && Math.hypot(d.x - q.x, d.y - q.y) < .9) { P.carrier = null; q.fell = true; q.stun = 9; d.fell = true; d.stun = 9; puff(q.x, q.y, 10); K.shake(5); return endPlay('SACKED!', 'sack'); } }
      if (P.carrier && P.phase === 'live') {
        const c = P.carrier;
        if (c.x >= 100) { c.x = 100.5; return endPlay('TOUCHDOWN!', 'td'); }
        if (c.y <= .35 || c.y >= FW - .35) return endPlay(`OUT OF BOUNDS  ${fmtGain(c.x - S.d.ball)}`, 'out');
        for (const d of P.def) {
          if (c.dive) break;
          if (d.stun > 0 || d.blk) continue;
          const dist = Math.hypot(d.x - c.x, d.y - c.y), lunge = d.tk && d.tk.ph === 'lunge';
          if (dist > (lunge ? 1 : .78)) continue;
          if (c.juke > 0 || c.spin > 0) { if (lunge || dist < .6) whiff(d, c); continue; }
          // a diving tackle almost always brings you down; running into a man upright is an arm tackle you can bounce off
          const brk = (.2 + star(c.role === 'RB' ? 'RB' : c.role) * .05 + fac('weight') * .04 - (S.F.opp[S.oppI] || 2) * .025) * (lunge ? .45 : 1.3);
          if (!d.tried && R() < brk) { d.tried = 1; d.stun = .8; d.tk = null; say('BROKE A TACKLE!', .9, '#9cff3a'); cast(`${who(c)} bounces off ${who(d)}!`); K.sfx(300, .08, 'square', .06); hype = Math.max(hype, .6); continue; }
          c.fell = true; c.stun = 9; d.fell = true; d.stun = 9; d.tk = null; puff(c.x, c.y, lunge ? 14 : 9);
          if (lunge) { K.shake(7); K.sfx(70, .25, 'triangle', .22, -30); K.noise && K.noise(.12, .12, 500); pow(c.x, c.y); } 
          return endPlay(`TACKLED  ${fmtGain(c.x - S.d.ball)}`, 'tackle');
        }
      }
      // the ref trots along behind the play
      const rf = P.ref; rf.x += ((P.carrier ? P.carrier.x : P.ball ? P.ball.tx : P.L) - 6 - rf.x) * Math.min(1, dt * 1.6);
      cam += ((P.carrier ? P.carrier.x - 18 : P.ball ? Math.max(P.L - 14, P.ball.tx - 30) : P.L - 14) - cam) * Math.min(1, dt * 3);
    }
  }
  // a blocker walls off the nearest free defender; while the block holds, that man is barely moving
  function block(o, dt, reach) {
    if (o.eng) { const d = o.eng; if (d.blk !== o || d.stun > 0) o.eng = null; else { stepTo(o, d.x - .6, d.y, 6, dt); return true; } }
    const tg = near(P.def.filter(d => !d.blk && !(d.blkCD > 0) && !(d.stun > 0) && !(d.tk && d.tk.ph === 'lunge') && !d.held), o.x, o.y);
    if (!tg.p || tg.d > reach) return false;
    chase(o, tg.p.x - .5, tg.p.y, (o.role === 'OL' ? 4.6 : 5.6) * (S.g.wx === 'snow' ? .93 : 1), dt);
    if (tg.d < .95) { const d = tg.p; o.eng = d; d.blk = o; d.blkT = o.role === 'OL' ? .55 + star('OL') * .14 : .45 + star(o.role === 'RB' ? 'RB' : o.role) * .08; d.tk = null; K.sfx(110, .05, 'square', .04); }
    return true;
  }
  const lunging = () => P.def.filter(d => d.tk).length;
  // a defender hunting the ball carrier: takes an angle, closes with a burst, then plants and dives. The plant (the red !)
  // is your cue: juke during it or the dive and he goes down; juke early and he just adjusts and comes again.
  function pursue(d, c, dt) {
    const opp = S.F.opp[S.oppI] || 2;
    if (d.blkCD > 0) d.blkCD -= dt; if (d.tkCD > 0) d.tkCD -= dt;
    if (d.blk) { if ((d.blkT -= dt) <= 0 || d.blk.eng !== d) { if (d.blk.eng === d) d.blk.eng = null; d.blk = null; d.blkCD = 1.1; } else { stepTo(d, d.x + (c.x - d.x) * .04, d.y + Math.sign(c.y - d.y) * .2, d.sp * .16, dt); return; } }
    if (d.tk) {
      const k = d.tk; k.t += dt;
      if (k.ph === 'wind') {
        chase(d, c.x + c.vx * .2, c.y + c.vy * .2, d.sp * .35, dt, 9);
        if (k.t >= k.W) { const lx = c.x + c.vx * .2 - d.x, ly = c.y + c.vy * .2 - d.y, L = Math.hypot(lx, ly) || 1; d.tk = { ph: 'lunge', t: 0, ax: lx / L, ay: ly / L }; K.sfx(200, .07, 'triangle', .05, -80); }
      } else {
        d.vx = k.ax * 10.5; d.vy = k.ay * 10.5; d.x += d.vx * dt; d.y = clamp(d.y + d.vy * dt, .3, FW - .3);
        if (k.t >= .3) { d.tk = null; d.stun = .9; d.fell = true; d.tkCD = 1.4; puff(d.x, d.y, 5); if (Math.hypot(c.x - d.x, c.y - d.y) < 3.5) { S.g.stats.whiffs++; say('MISSED TACKLE!', .8, '#9cff3a'); cast(`${who(d)} dives and grabs nothing but turf!`); } }
      }
      return;
    }
    const dx = c.x - d.x, dy = c.y - d.y, dist = Math.hypot(dx, dy), t = clamp(dist / (d.sp + 3), 0, 1.1), behind = d.x < c.x - 1.2;
    chase(d, behind ? c.x + 1 : c.x + c.vx * t * .9, behind ? c.y : c.y + c.vy * t * .9, d.sp * (dist < 7 ? 1.17 : 1.04), dt, 4.4 + opp * .25);
    const rvx = c.vx - d.vx, rvy = c.vy - d.vy, clos = -(dx * rvx + dy * rvy) / Math.max(dist, .01), ttc = clos > .5 ? dist / clos : 9;
    if (!(d.tkCD > 0) && lunging() < 2 && dist < 4.2 && (dist < 1.9 || ttc < .55)) d.tk = { ph: 'wind', t: 0, W: clamp(.27 - opp * .015, .17, .27) };
  }
  // a defender who committed and missed: down on the turf
  function whiff(d, c) {
    d.tk = null; d.stun = 1.2; d.fell = true; d.tkCD = 1.4; S.g.stats.whiffs++; puff(d.x, d.y, 6);
    say('MISSED HIM!', .8, '#9cff3a'); K.sfx(900, .06, 'square', .04, -300);
  }
  // after the whistle: a touchdown party in the end zone; on anything else everyone pulls up
  function overStep(dt) {
    const r = P.result; if (!r) return;
    if (r.kind === 'td' && P.carrier) {
      const c = P.carrier; c.cel = (c.cel || 0) + dt; c.vx *= .8; c.vy *= .8;
      for (const p of P.off) if (p !== c && p.role !== 'QB') chase(p, c.x - 1.3, c.y + (p.y < c.y ? -1.2 : 1.2), 6.5, dt);
      for (const d of P.def) { d.vx *= .9; d.vy *= .9; }
      if (R() < dt * 3.5) K.burst(rnd(K.view.x0 + 60, K.view.x1 - 60), rnd(56, 110), ['#ffd23f', '#fff', myTeam().c, myTeam().c2], 22, 300);
    } else { for (const p of [...P.off, ...P.def]) { p.vx *= .82; p.vy *= .82; } if (P.t > 1.1) for (const p of [...P.off, ...P.def]) if (p.fell) { p.fell = false; p.stun = 0; } }
    const rf = P.ref; if (r.kind === 'td') rf.x += (98.5 - rf.x) * Math.min(1, dt * 2);
  }
  // turf and dust kicked up on the field, in field coordinates with a height
  function turf(x, y, n) { const sn = S.g.wx === 'snow'; for (let i = 0; i < n; i++) parts.push({ x, y, z: 0, vx: rnd(-3, 1), vy: rnd(-2, 2), vz: rnd(2, 5), life: 0, max: rnd(.35, .6), c: sn ? '#f4f8ff' : pick(['#2a7d38', '#5a3a1e', '#3f9a4a']), s: 3 }); }
  function puff(x, y, n) { const sn = S.g.wx === 'snow', rn = S.g.wx === 'rain'; for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-.4, .4), y: y + rnd(-.3, .3), z: rnd(0, .4), vx: rnd(-2.5, 2.5), vy: rnd(-1.5, 1.5), vz: rnd(.5, 2.4), life: 0, max: rnd(.4, .8), c: sn ? '#ffffff' : rn ? '#9fb4c8' : pick(['#c8b48a', '#a8946a', '#2f8a3e']), s: rnd(4, 7), puff: 1 }); }
  function stepParts(dt) {
    for (const p of parts) { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, p.z + p.vz * dt); p.vz -= (p.puff ? 2 : 14) * dt; }
    parts = parts.filter(p => p.life < p.max); if (parts.length > 260) parts.splice(0, parts.length - 260);
    if (P && P.carrier && P.carrier.trail) { for (const t of P.carrier.trail) t.a -= dt * 2.2; P.carrier.trail = P.carrier.trail.filter(t => t.a > 0); }
  }
  // the crowd: a looping roar whose level follows the excitement (the kit's master gain silences it on menus and pause)
  function ambience(on) {
    if (!K.ac || K.bot) return;
    if (on && !amb) {
      const ac = K.ac, n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { l = l * .995 + (R() * 2 - 1) * .02; x[i] = (R() * 2 - 1) * .45 + l * 6 * (1 + .3 * Math.sin(i / ac.sampleRate * 2.1)); }
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), gn = ac.createGain(); src.buffer = b; src.loop = true; f.type = 'bandpass'; f.frequency.value = 650; f.Q.value = .45; gn.gain.value = 0;
      src.connect(f).connect(gn).connect(K.master); src.start(); amb = { src, gn };
    }
    if (!on && amb) { try { amb.src.stop(); } catch (e) { } amb = null; }
  }
  const fmtGain = g => (g >= 0 ? '+' : '') + Math.round(g) + ' YDS';
  // one button, and what it does depends on the moment:
  //   QB in the pocket: PUMP FAKE (coverage bites and crashes down) or, with a rusher on him, SPIN OUT of the sack. Once a play.
  //   ball in the air: LEAP. The receiver goes up for it: longer reach, wins contested balls.
  //   ball carrier: JUKE sideways, SPIN through a man right in front, or DIVE for the goal line or the sticks.
  //   juke with a defender right on you and it's an ANKLE BREAKER: he falls, and the cooldown resets so you can chain them.
  function jukeKind() {
    if (!P || P.phase !== 'live' || mode !== 'field') return null;
    const c = P.carrier;
    if (c) {
      if (c.jcd > 0 || c.dive) return null;
      const tg = near(P.def.filter(d => !(d.stun > 0)), c.x, c.y);
      if (tg.p && tg.d < 2.8 && (c.x + 2.8 >= 100 || (S.d.first < 100 && c.x < S.d.first && c.x + 2.8 >= S.d.first))) return 'DIVE';
      if (tg.p && tg.p.x > c.x && tg.p.x - c.x < 2.6 && Math.abs(tg.p.y - c.y) < .9) return 'SPIN';
      return 'JUKE';
    }
    if (P.ball) return P.ball.t / P.ball.T > .3 && P.ball.rec && !(P.ball.rec.leap > 0) && !P.leapt ? 'LEAP' : null;
    if (P.play === 'pass' && !P.thrown && !P.qbMove) { const q = qb(), r = near(P.def.filter(d => d.role === 'DL' && !(d.stun > 0)), q.x, q.y); return r.p && r.d < 2.3 ? 'SPIN OUT' : 'PUMP FAKE'; }
    return null;
  }
  function juke() {
    const k = jukeKind(); if (!k) return;
    const q = qb(), c = P.carrier, G = S.g.stats; G.moves++;
    if (k === 'PUMP FAKE') {
      P.qbMove = 1; for (const d of P.def) if (d.role !== 'DL') d.bite = .55 + R() * .2 - (S.F.opp[S.oppI] || 2) * .04;
      q.pump = .3; say('PUMP FAKE!', .9, '#ffd23f'); K.sfx(420, .06, 'square', .05, 200); return;
    }
    if (k === 'SPIN OUT') {
      const r = near(P.def.filter(d => d.role === 'DL'), q.x, q.y).p; r.stun = 1.1; r.fell = true; P.qbMove = 1; P.hold = Math.max(P.hold, P.t + .9);
      q.spin = .4; q.jy = clamp(q.y + (q.y < r.y ? -2.4 : 2.4), .8, FW - .8); say('SPUN OUT OF THE SACK!', 1.1, '#9cff3a'); K.sfx(760, .1, 'square', .05, -400); crowd(1, .05); return;
    }
    if (k === 'LEAP') { P.leapt = 1; P.ball.rec.leap = P.ball.T - P.ball.t + .25; K.sfx(520, .12, 'square', .05, 500); return; }
    if (k === 'DIVE') { c.dive = { t: 0, T: .34, x0: c.x, x1: Math.min(c.x + 2.8, 101) }; c.jcd = 9; say('DIVE!', .8, '#ffd23f'); K.sfx(300, .2, 'triangle', .07, 300); return; }
    const free = P.def.filter(d => !(d.stun > 0) && !d.blk), tg = near(free, c.x, c.y);
    // which way: the way you're steering, else away from the nearest man
    const steerDir = keys.up ? -1 : keys.down ? 1 : ptr && ptr.steer && Math.abs(ptr.y - sy(c.y)) > 24 ? Math.sign(ptr.y - sy(c.y)) : 0;
    let away = steerDir || (tg.p ? (c.y < tg.p.y ? -1 : 1) : 1); if (c.y + away * 3.2 < .8 || c.y + away * 3.2 > FW - .8) away = -away;
    if (k === 'SPIN') { c.juke = .45; c.spin = .45; c.jy = c.y; c.jcd = 1.1; K.sfx(820, .1, 'square', .05, -500); }
    else { c.juke = .38; c.jcd = 1.3; c.jy = clamp(c.y + away * 3.2, .6, FW - .6); K.sfx(700, .07, 'square', .05, -300); }
    turf(c.x, c.y, 6);
    // the men who committed to the tackle (planted or already diving) are the ones you fake out; a man right in your face too
    const victims = [];
    for (const d of free) if (d.tk && Math.hypot(d.x - c.x, d.y - c.y) < 3.2) {
      if (d.tk.ph === 'lunge' || d.tk.t >= d.tk.W * .4) victims.push(d);   // he's committed: he can't change direction now
      else { d.tk.t = -.12; K.pop(sx(d.x), sy(d.y) - 70, 'READ IT', '#ff8a8a', 14); }   // too early: he stays home and resets
    }
    if (!victims.length && tg.p && tg.d < 1.2 && !tg.p.tk) victims.push(tg.p);
    if (victims.length) {
      for (const v of victims) { v.tk = null; v.stun = 1.25; v.fell = true; v.tkCD = 1.6; P.ankles = (P.ankles || 0) + 1; G.ankles++; }
      c.jcd = .3; slow = { t: .55, k: .32 }; hype = 1;
      say(P.ankles > 1 ? `ANKLE BREAKER x${P.ankles}!` : k === 'SPIN' ? 'SPUN HIM AROUND!' : 'ANKLE BREAKER!', 1.1, '#9cff3a');
      cast(victims.length > 1 ? `${who(c)} leaves TWO of them on the ground!` : `${who(c)} breaks ${who(victims[0])}'s ankles!`);
      K.add(10 * P.ankles, sx(c.x), sy(c.y) - 60, '#9cff3a'); K.shake(4); crowd(1.3, .08); K.sfx(1040, .08, 'square', .05, 0, .06);
    }
  }


  /* ---------- DEFENSE: their drives, played. You make the call and steer one defender (the ringed one) ---------- */
  // Their offence attacks your end zone (x = 0). Dive at the ball carrier or the quarterback, jump a throw, or switch to
  // whoever is closest to the ball. Their runner can juke a dive he sees coming, the way yours does.
  let DF = null, Q = null;
  const DCALLS = { blitz: ['BLITZ', 'Linebacker and safety go after the QB', '#ff5a4a'], cover: ['COVER', 'Everyone drops deep. Jump the throw', '#29a8ff'], stop: ['RUN STOP', 'Crowd the line, stuff the run', '#3ddc84'] };
  const oppStar = () => S.F.opp[S.oppI] || 2;
  const yl = x => x >= 50 ? `their ${Math.round(100 - x)}` : `your ${Math.round(x)}`;
  function startDefense(start) {
    const x = clamp(100 - start, 5, 95);
    DF = { ball: x, down: 1, first: Math.max(0, x - 10), plays: 0 };
    S.g.dstats = S.g.dstats || { tk: 0, sack: 0, int: 0, pbu: 0 };
    mode = 'def'; wipeTo(oppTeam().c); defPresnap(); cast(`${oppTeam().nick} ball on ${yl(x)}. Defense, take the field!`);
  }
  function defPresnap() {
    const L = DF.ball, mid = FW / 2, os = oppStar(), cmb = pick([['go', 'slant'], ['post', 'curl'], ['out', 'go'], ['slant', 'corner'], ['curl', 'drag'], ['corner', 'post']]);
    const osp = (5.9 + os * .32) * (S.g.wx === 'snow' ? .93 : 1), dsp = (5.5 + star('DEF') * .32) * (S.g.wx === 'snow' ? .93 : 1) * (1 + fac('train') * .03);
    const O = (role, x, y, o = {}) => mk('d', role, x, y, o), D = (role, x, y, o = {}) => mk('o', role, x, y, o);
    Q = { phase: 'call', t: 0, L, call: null, kind: null, ball: null, carrier: null, thrown: false, result: null, caught: false,
      off: [O('QB', L + 1.5, mid), O('WR1', L + .5, mid - 19, { route: ROUTES[cmb[0]], side: -1, sp: osp }), O('WR2', L + .5, mid + 19, { route: ROUTES[cmb[1]], side: 1, sp: osp }), O('RB', L + 6, mid - 1.5, { sp: osp * .97, route: RBR[pick(Object.keys(RBR))], side: -1 }), O('OL', L + .4, mid - 2.4), O('OL', L + .4, mid), O('OL', L + .4, mid + 2.4)],
      def: [D('DL', L - .6, mid - 1.6), D('DL', L - .6, mid + 1.6), D('LB', L - 5, mid + 1), D('CB', L - 6, mid - 19, { cover: 1 }), D('CB', L - 6, mid + 19, { cover: 2 }), D('S', L - 15, mid)],
      hold: 2.1 + os * .16 - star('DEF') * .16, lane: pick([-1, 0, 1]), ref: { x: L + 7, y: FW - 2.6, sig: null }, tq: rnd(1.3, 2.4) };
    Q.laneY = clamp(mid + Q.lane * 4.6, 3, FW - 3);
    Q.off.forEach(p => { p.x0 = p.x; p.y0 = p.y; p.wi = 0; });
    Q.def.forEach(p => { p.sp = dsp * (p.role === 'DL' ? .82 : p.role === 'S' ? 1.03 : 1); p.x0 = p.x; p.y0 = p.y; });
    Q.me = Q.def[2]; cam = L - 34; ptr = null;
  }
  // their routes run toward your end zone (the mirror of yours)
  function runRouteL(p, dt) {
    const r = p.route; if (!r) return;
    if (p.wi < r.length) { const [ax, ay] = r[p.wi], tx = Math.max(-8.5, p.x0 - ax), ty = p.y0 + ay * (p.side || 1); stepTo(p, tx, ty, p.sp, dt); if (Math.hypot(tx - p.x, ty - p.y) < .3) p.wi++; }
    else if (p.x > -8) stepTo(p, Math.max(-8.5, p.x + (p.vx || -p.sp)), p.y + (p.vy || 0) * .2, p.sp, dt); else stepTo(p, -8.5, p.y + (FW / 2 - p.y) * .3, p.sp * .5, dt);
  }
  function defSnap(call) {
    if (!Q || Q.phase !== 'call') return;
    const togo = DF.first === 0 ? DF.ball : DF.ball - DF.first;
    Q.call = call; Q.kind = R() < (togo <= 3 ? .62 : togo >= 8 ? .22 : .42) ? 'run' : 'pass'; Q.phase = 'live'; Q.t = 0; DF.plays++;
    whistle(); const q = Q.off[0]; K.pop(sx(q.x), sy(q.y) - 70, 'HUT! HUT!', '#fff', 20);
    for (const d of Q.def) {
      if (call === 'blitz' && (d.role === 'LB' || d.role === 'S')) d.rush = 1;
      if (call === 'stop' && d.role === 'LB') d.x0 = Q.L - 2.6; if (call === 'stop' && d.role === 'S') d.x0 = Q.L - 7;
      if (call === 'cover' && d.role !== 'DL') d.deep = 1;
    }
    if (Q.kind === 'run') { const rb = Q.off[3]; rb.route = [[2.4, Q.laneY - rb.y0], [30, Q.laneY - rb.y0]]; rb.side = 1; cast(`${oppTeam().nick} hand it off...`); }
    else cast(`${oppTeam().nick} drop back to pass...`);
  }
  function defThrow() {
    const q = Q.off[0], os = oppStar(), recs = Q.off.slice(1, 4), free = Q.def.filter(d => !(d.stun > 0));
    const sc = p => near(free, p.x, p.y).d + (Q.L - p.x) * .1 + R() * 2;
    const rec = recs.reduce((a, b) => sc(a) > sc(b) ? a : b), dist = Math.hypot(rec.x - q.x, rec.y - q.y), T0 = .32 + dist / (20 + os * 2.2);
    let tx = rec.x + rec.vx * T0, ty = rec.y + rec.vy * T0; const err = (1.2 - os * .15) * dist * .045; tx += rnd(-err, err); ty = clamp(ty + rnd(-err, err), .5, FW - .5);
    Q.ball = { x0: q.x, y0: q.y, tx, ty, t: 0, T: .32 + Math.hypot(tx - q.x, ty - q.y) / (20 + os * 2.2), rec, at: Q.t }; Q.thrown = true; q.throwT = .35;
    K.sfx(500, .08, 'square', .06, 300); cast(`They throw it ${dist > 20 ? 'deep ' : ''}to the ${rec.role === 'RB' ? 'back' : 'receiver'}...`);
  }
  function defLand() {
    if (Q.ball.tx < -9.6) { Q.ball = null; cast('Out of the back of the end zone. Incomplete!'); return defEnd('OUT OF THE END ZONE', 'inc', Q.L); }
    const b = Q.ball, rec = near(Q.off.slice(1, 4), b.tx, b.ty), df = near(Q.def.filter(d => !(d.stun > 0)), b.tx, b.ty), os = oppStar(), slick = S.g.wx === 'rain' ? .3 : 0;
    Q.ball = null; const lp = !!(df.p && df.p.leap > 0), mine = df.p === Q.me;
    // your man got there first: pick it or knock it down
    if (df.p && df.d < (lp ? 1.9 : 1.1) && (!rec.p || df.d < rec.d + (lp ? .9 : 0))) {
      const pInt = (lp ? .48 : .26) + star('DEF') * .04 + (mine ? .08 : 0);
      if (R() < pInt) { if (mine) S.g.dstats.int++; df.p.armsUp = 1; cast(`PICKED OFF by ${mine ? 'YOU' : 'your ' + ({ CB: 'corner', S: 'safety', LB: 'linebacker', DL: 'end' }[df.p.role])}!`); return defEnd('INTERCEPTED!', 'int', b.tx); }
      if (mine) S.g.dstats.pbu++; cast(mine ? 'You knock it away!' : 'Knocked away!'); return defEnd('PASS BROKEN UP', 'inc', Q.L);
    }
    if (rec.p && rec.d < 1.6 + os * .14 - slick) {
      if (df.p && df.d < 1 && R() < .25) { cast('Broken up!'); return defEnd('BROKEN UP', 'inc', Q.L); }
      rec.p.x = b.tx; rec.p.y = b.ty; Q.carrier = rec.p; Q.caught = true; rec.p.armsUp = .4; cast('Caught. Bring him down!'); autoSwitch(); return;
    }
    cast(S.g.wx === 'rain' ? 'Slips through his hands. Incomplete.' : 'Incomplete.'); defEnd('INCOMPLETE', 'inc', Q.L);
  }
  // you: move, dive, jump, or switch men
  function meMove(d, dt) {
    let tx = d.x, ty = d.y, mv = false;
    if (keys.left) { tx -= 6; mv = true; } if (keys.right) { tx += 6; mv = true; } if (keys.up) { ty -= 6; mv = true; } if (keys.down) { ty += 6; mv = true; }
    if (ptr && ptr.def) { tx = cam + ptr.x / YX; ty = clamp((ptr.y - FY) / YY, .5, FW - .5); mv = Math.hypot(tx - d.x, ty - d.y) > .3; }
    if (d.burst > 0) d.burst -= dt;
    if (mv) stepTo(d, tx, ty, d.sp * 1.07 * (d.burst > 0 ? 1.3 : 1), dt); else { d.vx *= .8; d.vy *= .8; }
  }
  function defActionKind() {
    if (!Q || Q.phase !== 'live') return null; const d = Q.me; if (d.stun > 0 || d.dv) return null;
    if (Q.ball && !Q.carrier && Math.hypot(Q.ball.tx - d.x, Q.ball.ty - d.y) < 4 && !(d.leap > 0)) return 'JUMP';
    const tgt = Q.carrier || (!Q.thrown && Q.kind === 'pass' ? Q.off[0] : null);
    if (tgt && Math.hypot(tgt.x - d.x, tgt.y - d.y) < 3.4) return 'DIVE';
    return d.burst > 0 ? null : 'BURST';
  }
  function defAction() {
    const k = defActionKind(); if (!k) return; const d = Q.me;
    if (k === 'JUMP') { d.leap = Q.ball.T - Q.ball.t + .25; K.sfx(520, .12, 'square', .05, 500); return; }
    if (k === 'DIVE') { const tgt = Q.carrier || Q.off[0], lx = tgt.x + tgt.vx * .18 - d.x, ly = tgt.y + tgt.vy * .18 - d.y, L = Math.hypot(lx, ly) || 1; d.dv = { t: 0, ax: lx / L, ay: ly / L }; K.sfx(200, .08, 'triangle', .06, -80); return; }
    d.burst = .55; K.sfx(330, .06, 'square', .04, 200); turf(d.x, d.y, 4);
  }
  function switchMan() {
    if (!Q || Q.phase === 'over') return; const f = Q.carrier || (Q.ball ? { x: Q.ball.tx, y: Q.ball.ty } : Q.off[0]);
    const c = Q.def.filter(d => !(d.stun > 0) && d !== Q.me).sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[0];
    if (c) { Q.me = c; c.held = 0; K.sfx(900, .04, 'square', .04); }
  }
  function autoSwitch() { const c = Q.carrier; if (c && Math.hypot(Q.me.x - c.x, Q.me.y - c.y) > 9) switchMan(); }
  function defUpdate(dt) {
    Q.t += dt; const q = Q.off[0], os = oppStar(), mid = FW / 2, wxs = S.g.wx === 'rain' ? .97 : 1;
    for (const p of [...Q.off, ...Q.def]) { if (p.leap > 0) p.leap -= dt; if (p.throwT > 0) p.throwT -= dt; if (p.armsUp > 0) p.armsUp -= dt; }
    if (Q.phase === 'over') { defOverStep(dt); if (Q.t > (Q.result && Q.result.kind === 'td' ? 2.7 : 1.9)) defAfter(); return; }
    if (Q.phase !== 'live') return;
    tickClock(dt * 2.5);
    const holdOn = Q.t < Q.hold && (!Q.carrier || (Q.kind === 'run' && !Q.caught && Q.carrier.x > Q.L - 2));
    // their offence
    if (!Q.carrier) {
      if (Q.kind === 'run' && Q.t > .45) { Q.carrier = Q.off[3]; Q.off[3].route = null; autoSwitch(); }
      if (!(q.stun > 0)) stepTo(q, Q.L + (Q.kind === 'run' ? 1.5 : 4.5), q.y, 3.4, dt);
      for (const p of Q.off.slice(1, 4)) if (p !== Q.carrier) { const b = Q.ball; if (b && (p === b.rec || Math.hypot(b.tx - p.x, b.ty - p.y) < 8)) chase(p, b.tx, b.ty, p.sp * (p === b.rec ? 1.04 : .95), dt); else runRouteL(p, dt); }
      if (Q.kind === 'pass' && !Q.thrown && !(q.stun > 0)) { const rush = near(Q.def.filter(d => !(d.stun > 0) && !d.held), q.x, q.y); if (Q.t > Q.tq || (rush.d < 2.3 && Q.t > .9 && R() < dt * 2.5)) defThrow(); }
    } else {
      const c = Q.carrier;
      if (c.juke > 0) { c.juke -= dt; stepTo(c, c.x - c.sp, c.jy, c.sp * 1.3 * wxs, dt); }
      else {   // he runs for your end zone, bending away from the nearest man in front of him
        const th = near(Q.def.filter(d => !(d.stun > 0) && !d.blk && d.x < c.x + 1), c.x - 3, c.y);
        let ty = c.y; if (Q.kind === 'run' && !Q.caught && c.x > Q.L - 2.5) ty = Q.laneY; else if (th.p && th.d < 7) ty = clamp(c.y + (c.y < th.p.y ? -4 : 4), 1, FW - 1);
        stepTo(c, c.x - c.sp, ty, c.sp * wxs, dt);
      }
      if (c.jcd > 0) c.jcd -= dt;
      for (const p of Q.off) if (p !== c && p.role !== 'QB' && !(p.role === 'OL' && holdOn)) { if (!blockL(p, dt, p.role === 'OL' ? 3 : 5)) stepTo(p, c.x - 2, p.y, 4.4, dt); }
    }
    // the line: their blockers hold your rush for a while (the man you control fights through)
    const ol = Q.off.slice(4), dls = Q.def.filter(d => d.role === 'DL');
    for (const [i, dl] of dls.entries()) { dl.held = 0; if (holdOn && !(dl.stun > 0) && dl !== Q.me) { const o = ol[i * 2]; dl.held = 1; dl.x = Math.min(dl.x, o.x - .9); dl.y += (o.y - dl.y) * .05; } }
    if (holdOn || !Q.carrier) for (const o of ol) { const tg = near(dls, o.x, o.y); if (tg.p && Q.t < Q.hold + .4) stepTo(o, tg.p.x + .9, tg.p.y, 2.5, dt); }
    // your defence
    for (const d of Q.def) {
      if (d.stun > 0) { d.stun -= dt; if (d.stun <= 0) d.fell = false; continue; }
      if (d.dv) { const v = d.dv; v.t += dt; d.vx = v.ax * 11; d.vy = v.ay * 11; d.x += d.vx * dt; d.y = clamp(d.y + d.vy * dt, .3, FW - .3); if (v.t > .3) { d.dv = null; d.stun = .9; d.fell = true; puff(d.x, d.y, 5); } continue; }
      if (d.blk) { if ((d.blkT -= dt) <= 0 || d.blk.eng !== d) { if (d.blk.eng === d) d.blk.eng = null; d.blk = null; d.blkCD = 1; } else { stepTo(d, d.x + ((Q.carrier || q).x - d.x) * .03, d.y, d.sp * .15, dt); continue; } }
      if (d.blkCD > 0) d.blkCD -= dt;
      if (d === Q.me && !K.bot) { meMove(d, dt); continue; }
      if (d.held) continue;
      const react = .3 - star('DEF') * .035 - fac('film') * .04;
      if (Q.carrier) { const c = Q.carrier, lead = Math.min(1, Math.hypot(c.x - d.x, c.y - d.y) / 10); chase(d, c.x + c.vx * lead * .4, c.y + c.vy * lead * .4, d.sp * .97, dt, 5); botDive(d); continue; }
      if (Q.ball) { if (Q.t - Q.ball.at < react) continue; const b = Q.ball; if (Math.hypot(b.tx - d.x, b.ty - d.y) < 10) stepTo(d, b.tx, b.ty, d.sp, dt); continue; }
      if (d.role === 'DL' || d.rush) { if (Q.t > (d.role === 'DL' ? Q.hold : .25)) stepTo(d, q.x, q.y, d.sp * (d.rush ? 1.02 : 1), dt); botDive(d); continue; }
      if (d.cover) { const m = Q.off[d.cover]; stepTo(d, m.x - (d.deep ? 3.2 : 2.2) + Math.min(1.4, Q.t * .3), m.y + (mid - m.y) * .06, d.sp * .98, dt); continue; }
      if (d.role === 'S') { const deep = Q.off.slice(1, 3).reduce((a, b) => a.x < b.x ? a : b); stepTo(d, Math.min(d.x0 - (d.deep ? 3 : 0), deep.x - 5), d.y + (deep.y - d.y) * .3, d.sp * .9, dt); continue; }
      const rb = Q.off[3]; stepTo(d, Math.min(d.x0, rb.x - 2), rb.y, d.sp * .9, dt);   // the linebacker shadows the back
    }
    if (Q.ball) { Q.ball.t += dt; if (Q.ball.t >= Q.ball.T) defLand(); }
    // sacks
    if (!Q.carrier && Q.kind === 'pass' && !Q.thrown) for (const d of Q.def) if (!(d.stun > 0) && !d.held && Math.hypot(d.x - q.x, d.y - q.y) < (d.dv ? 1.05 : .85)) { const big = !!d.dv; q.fell = true; q.stun = 9; d.fell = true; d.stun = 9; d.dv = null; if (d === Q.me) S.g.dstats.sack++; puff(q.x, q.y, 12); K.shake(big ? 8 : 5); pow(q.x, q.y); cast(d === Q.me ? 'YOU sack the quarterback!' : 'Sacked!'); return defEnd(`SACKED!  ${fmtGain(Q.L - q.x)}`, 'sack', q.x); }
    // tackles, juked dives, scores
    if (Q.carrier) {
      const c = Q.carrier;
      if (c.x <= 0) { c.x = -.5; return defEnd(`TOUCHDOWN ${oppTeam().nick.toUpperCase()}`, 'td', 0); }
      if (c.y <= .35 || c.y >= FW - .35) return defEnd(`OUT OF BOUNDS  ${fmtGain(Q.L - c.x)}`, 'tackle', c.x);
      for (const d of Q.def) if (d.dv && !d.dv.seen && Math.hypot(d.x - c.x, d.y - c.y) < 2.8) { d.dv.seen = 1; if (!(c.jcd > 0) && R() < .14 + os * .06) { c.juke = .36; c.jcd = 1.2; c.jy = clamp(c.y + (c.y < d.y ? -3 : 3), .6, FW - .6); c.trail = []; turf(c.x, c.y, 6); K.sfx(700, .07, 'square', .05, -300); } }
      for (const d of Q.def) {
        if (d.stun > 0 || d.blk) continue; const dist = Math.hypot(d.x - c.x, d.y - c.y), dive = !!d.dv;
        if (dist > (dive ? 1.05 : .8)) continue;
        if (c.juke > 0) { if (dive) { d.dv = null; d.stun = 1.2; d.fell = true; say(d === Q.me ? 'HE JUKED YOU!' : 'JUKED!', .9, '#ff8a8a'); cast(`${d === Q.me ? 'You get' : 'Your ' + d.role + ' gets'} juked out of his shoes.`); } continue; }
        const brk = (.1 + os * .04) * (dive ? (d === Q.me ? .35 : .6) : 1.3) * (1 - fac('weight') * .12);
        if (!d.tried && R() < brk) { d.tried = 1; d.stun = .7; d.dv = null; say('BROKE A TACKLE!', .8, '#ff8a8a'); cast('He bounces off!'); continue; }
        c.fell = true; c.stun = 9; d.fell = true; d.stun = 9; d.dv = null; puff(c.x, c.y, dive ? 14 : 9);
        if (dive) { K.shake(7); K.sfx(70, .25, 'triangle', .22, -30); pow(c.x, c.y); hype = Math.max(hype, .7); }
        if (d === Q.me) S.g.dstats.tk++;
        const gain = Math.round(Q.L - c.x); cast(d === Q.me ? (gain <= 0 ? `YOU stuff him for ${gain < 0 ? 'a loss of ' + -gain : 'no gain'}!` : `You bring him down after ${gain}.`) : gain > 15 ? `Finally dragged down after ${gain} yards.` : `Brought down after ${gain}.`);
        return defEnd(`TACKLED  ${fmtGain(Q.L - c.x)}`, 'tackle', c.x);
      }
      if (c.juke > 0) (c.trail = c.trail || []).push({ x: c.x, y: c.y, vx: c.vx, vy: c.vy, a: .55 });
    }
    const rf = Q.ref; rf.x += ((Q.carrier ? Q.carrier.x : Q.ball ? Q.ball.tx : Q.L) + 6 - rf.x) * Math.min(1, dt * 1.6);
    cam += ((Q.carrier ? Q.carrier.x - 35 : Q.ball ? Math.min(Q.L - 36, Q.ball.tx - 22) : Q.L - 34) - cam) * Math.min(1, dt * 3);
    if (Q.carrier && Q.carrier.trail) { for (const tr of Q.carrier.trail) tr.a -= dt * 2.2; Q.carrier.trail = Q.carrier.trail.filter(tr => tr.a > 0); }
  }
  // the computer's defenders (and yours in the demo) dive when they're close
  function botDive(d) {
    if (d === Q.me && !K.bot) return; const tgt = Q.carrier || (!Q.thrown && Q.kind === 'pass' ? Q.off[0] : null); if (!tgt || d.dv) return;
    const dist = Math.hypot(tgt.x - d.x, tgt.y - d.y); if (dist < 2.4 && dist > 1 && R() < (d === Q.me ? .2 : .05)) { const lx = tgt.x + tgt.vx * .18 - d.x, ly = tgt.y + tgt.vy * .18 - d.y, L = Math.hypot(lx, ly) || 1; d.dv = { t: 0, ax: lx / L, ay: ly / L }; }
  }
  function blockL(o, dt, reach) {
    if (o.eng) { const d = o.eng; if (d.blk !== o || d.stun > 0) o.eng = null; else { stepTo(o, d.x + .6, d.y, 6, dt); return true; } }
    const tg = near(Q.def.filter(d => !d.blk && !(d.blkCD > 0) && !(d.stun > 0) && !d.dv && !d.held && d !== Q.me), o.x, o.y);
    if (!tg.p || tg.d > reach) return false;
    chase(o, tg.p.x + .5, tg.p.y, o.role === 'OL' ? 4.6 : 5.6, dt);
    if (tg.d < .95) { const d = tg.p; o.eng = d; d.blk = o; d.blkT = .5 + oppStar() * .12; }
    return true;
  }
  function defEnd(text, kind, spot) {
    if (Q.phase === 'over') return; Q.phase = 'over'; Q.t = 0; Q.result = { text, kind }; whistle();
    if (kind === 'td') { Q.ref.sig = 'td'; Q.ref.x = 1; K.shake(4); K.sfx(200, .6, 'triangle', .08, -100); hype = .15; banner(`${oppTeam().nick.toUpperCase()} SCORE`, oppTeam().c, oppTeam().c2); return; }
    if (kind === 'int') { DF.end = { kind: 'int', spot }; hype = 1; K.shake(6); crowd(2.2, .1); banner('INTERCEPTION!', myTeam().c, myTeam().c2); confetti(80); return; }
    if (kind === 'sack') { hype = Math.max(hype, .9); crowd(1.6, .08); banner('SACK!', myTeam().c, myTeam().c2); }
    if (kind === 'inc') { DF.down++; return; }
    thud(); const x = clamp(spot, 1, 99); DF.ball = x; if (kind !== 'out') tickClock(rnd(12, 22));
    if (x <= DF.first) { DF.down = 1; DF.first = Math.max(0, x - 10); Q.result.text += '  ·  THEIR FIRST DOWN'; Q.ref.sig = 'first'; } else DF.down++;
    if (Q.L - x <= 0) { hype = Math.max(hype, .6); crowd(1.2, .06); }
  }
  function defOverStep(dt) {
    const r = Q.result; for (const p of [...Q.off, ...Q.def]) { p.vx *= .82; p.vy *= .82; }
    if (r.kind === 'td' && Q.carrier) { const c = Q.carrier; c.cel = (c.cel || 0) + dt; for (const p of Q.off) if (p !== c && p.role !== 'QB') chase(p, c.x + 1.3, c.y + (p.y < c.y ? -1.2 : 1.2), 6.5, dt); }
    if (r.kind === 'int') for (const d of Q.def) if (!(d.stun > 0)) d.armsUp = .3;
    if (Q.t > 1.1 && r.kind !== 'td') for (const p of [...Q.off, ...Q.def]) if (p.fell) { p.fell = false; p.stun = 0; }   // everyone gets up
  }
  function defAfter() {
    const r = Q.result;
    if (r.kind !== 'td' && r.kind !== 'int' && gameDone()) return;
    if (r.kind === 'td') return defDone(7, 25, 'td');
    if (DF.end && DF.end.kind === 'int') return defDone(0, clamp(DF.end.spot, 5, 95), 'int');
    if (DF.down > 4) return defDone(0, clamp(DF.ball, 5, 95), 'downs');
    if (DF.down === 4 || DF.plays >= 9) {   // fourth down (or a drive that's gone on long enough): they kick, unless it's short
      const togo = DF.first === 0 ? DF.ball : DF.ball - DF.first, fgd = DF.ball + 17;
      if (!(DF.down === 4 && togo <= 2 && DF.ball < 55 && R() < .55)) {
        if (fgd <= 52) { const ok = R() < clamp(1.05 - (fgd - 20) * .018, .3, .97); return defDone(ok ? 3 : 0, ok ? 25 : clamp(DF.ball + 7, 20, 80), ok ? 'fg' : 'fgmiss', fgd); }
        return defDone(0, Math.round(rnd(12, 32)), 'punt');
      }
    }
    defPresnap();
  }
  // skip the rest of their drive: resolve it from where it stands
  function simDefRest() {
    const def = star('DEF'), os = oppStar(), dist = DF.ball, pTD = clamp(.12 + (os - def) * .06 + (1 - dist / 100) * .35, .05, .75), r = R();
    if (r < pTD) return defDone(7, 25, 'td'); if (r < pTD + .2 && dist + 17 <= 52) return defDone(3, 25, 'fg', dist + 17);
    return R() < .7 ? defDone(0, Math.round(rnd(12, 32)), 'punt') : defDone(0, clamp(Math.round(dist - rnd(0, 20)), 10, 80), 'downs');
  }
  function defDone(pts, next, how, fgd) {
    const g = S.g; g.them += pts; Q = null; DF = null; wipeTo(myTeam().c);
    if (gameDone()) return;
    mode = 'field'; driveStart(next);
    cast(how === 'int' ? 'Your defense picked it off. Offense, go!' : how === 'downs' ? 'Stopped on downs! Your ball.' : how === 'punt' ? 'Defense holds! They punt it away.' : how === 'fg' ? `They kick a ${Math.round(fgd)}-yard field goal.` : how === 'fgmiss' ? `Their ${Math.round(fgd)}-yarder sails wide! Your ball.` : pts === 7 ? 'They scored. Answer back!' : 'Your ball.');
  }
  function oppChoose(play) { const a = oppAnim; if (!a || !a.choice) return; a.choice = false; if (play) { oppAnim = null; startDefense(a.start); } else a.t = 0; }
  function drawDef(g) {
    const me = myTeam(), op = oppTeam();
    g.fillStyle = '#29a8ff'; g.fillRect(sx(DF.ball) - 2, FY, 4, FW * YY); if (DF.first > 0) { g.fillStyle = '#ffd23f'; g.fillRect(sx(DF.first) - 2, FY, 4, FW * YY); }
    drawPrints(g);
    if (Q.phase === 'call') { const m = Q.me; g.strokeStyle = 'rgba(255,255,255,.35)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.ellipse(sx(m.x), sy(m.y) + 4, 34, 14, 0, 0, 7); g.stroke(); g.setLineDash([]); }
    const cr = Q.carrier; if (cr && cr.trail) for (const tr of cr.trail) { g.globalAlpha = tr.a * .5; player(g, { ...cr, x: tr.x, y: tr.y, vx: tr.vx, vy: tr.vy, trail: null }, op.c, op.c2, false); g.globalAlpha = 1; }
    drawRef(g, Q.ref);
    const b = Q.ball; if (b && b.rec) b.rec.reach = b.t / b.T > .55;
    const all = [...Q.off.map(p => [p, op.c, op.c2]), ...Q.def.map(p => [p, me.c, me.c2])].sort((a, b2) => a[0].y - b2[0].y);
    const num = { QB: 7, RB: 22, WR1: 84, WR2: 11, OL: 70, CB: 21, S: 33, LB: S.F.roster[5].num, DL: 95 };
    for (const [p, c, c2] of all) { p.num = num[p.role]; p.stance = Q.phase === 'call' && (p.role === 'OL' || p.role === 'DL'); player(g, p, c, c2, p === Q.me); }
    if (b && b.rec) b.rec.reach = false;
    drawParts(g);
    // you, and who has the ball
    const m = Q.me; txt(g, 'YOU', sx(m.x), sy(m.y) - 78, `10px ${PX}`, '#ffd23f');
    const hold = Q.carrier || (Q.phase !== 'over' && !Q.thrown ? Q.off[0] : null);
    if (b) { const k = b.t / b.T, x = b.x0 + (b.tx - b.x0) * k, y = b.y0 + (b.ty - b.y0) * k, h = Math.sin(k * Math.PI) * (12 + b.T * 22); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(sx(x), sy(y) + 2, 6, 3, 0, 0, 7); g.fill(); ballSprite(g, sx(x), sy(y) - 22 - h * 4, k * 9); g.strokeStyle = 'rgba(255,90,74,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(sx(b.tx), sy(b.ty), 16, 7, 0, 0, 7); g.stroke(); }
    else if (hold) { ballSprite(g, sx(hold.x) - 13, sy(hold.y) - 20, 0); if (Q.carrier) { const bx = sx(hold.x), by = sy(hold.y) - 80 + Math.sin(anim * 8) * 3; g.fillStyle = '#ff5a4a'; g.beginPath(); g.moveTo(bx - 8, by); g.lineTo(bx + 8, by); g.lineTo(bx, by + 10); g.fill(); } }
  }
  function defUI(g) {
    if (posed) return;
    const DK = { blitz: { x: 230, y: 640, w: 260, h: 66 }, cover: { x: 510, y: 640, w: 260, h: 66 }, stop: { x: 790, y: 640, w: 260, h: 66 } };
    if (Q.phase === 'call') {
      for (const k of ['blitz', 'cover', 'stop']) { BTN['d' + k] = DK[k]; btn(g, DK[k], DCALLS[k][0], DCALLS[k][2], '#141414'); }
      const togo = DF.first === 0 ? 'GOAL' : Math.round(DF.ball - DF.first);
      txt(g, `DEFENSE · ${['1st', '2nd', '3rd', '4th'][DF.down - 1]} & ${togo}. Make the call (1 2 3), then steer the ringed man.`, 640, 616, BODY, '#fff');
    } else if (Q.phase === 'live') {
      const k = defActionKind(), tgtNear = k === 'DIVE' || k === 'JUMP';
      txt(g, k === 'DIVE' ? 'In range: DIVE (Space)!' : k === 'JUMP' ? 'Under the throw: JUMP for it!' : Q.carrier ? 'Chase him down. E or SWITCH grabs the closest man.' : 'Steer with arrows or drag. Space: burst. E: switch man.', 520, 664, BODY, '#fff');
      BTN.dswap = { x: 780, y: 640, w: 200, h: 62 }; btn(g, BTN.dswap, 'SWITCH', '#cfd8e0', '#141414', 'E');
      if (k) btn(g, BTN.juke, k, tgtNear ? (Math.floor(anim * 10) & 1 ? '#9cff3a' : '#ff5a4a') : '#ffd23f', '#141414', 'SPACE');
    }
    if (Q.phase !== 'over') { BTN.dsim = { x: 1090, y: 92, w: 150, h: 34 }; rr(g, 1090, 92, 150, 34, 8, 'rgba(8,8,12,.8)', 'rgba(255,255,255,.3)'); txt(g, 'SIM DRIVE ▶', 1165, 109, `9px ${PX}`, '#cfd8e0'); }
    if (Q.phase === 'over' && Q.result && !(Q.result.kind === 'td' && banners)) { const r = Q.result, big = r.kind === 'td' || r.kind === 'int'; rr(g, 340, 290, 600, big ? 120 : 80, 14, 'rgba(8,8,12,.86)', r.kind === 'td' ? '#ff6a6a' : big ? '#3ddc84' : 'rgba(255,255,255,.25)'); txt(g, r.text, 640, big ? 350 : 330, `${big ? 30 : 17}px ${PX}`, r.kind === 'td' ? '#ff8a8a' : r.kind === 'int' || r.kind === 'sack' ? '#9cff3a' : '#fff'); }
  }

  /* ---------- show-off bits: POW stars, big banners, confetti, a wipe between drives ---------- */
  let banners = null, confs = [], wipe = null, sbFlash = { us: 0, them: 0, pu: 0, pt: 0 };
  function pow(x, y) { K.pop(sx(x), sy(y) - 60, pick(['POW!', 'BAM!', 'WHAM!', 'CRUNCH!']), '#fff', 26); for (let i = 0; i < 10; i++) parts.push({ x, y, z: .6, vx: rnd(-6, 6), vy: rnd(-3, 3), vz: rnd(2, 6), life: 0, max: .35, c: i % 2 ? '#fff' : '#ffd23f', s: 4 }); }
  function banner(t, c, c2) { banners = { t: 0, text: t, c, c2 }; }
  function confetti(n) { const v = K.view; for (let i = 0; i < n; i++) { const L = i % 2; confs.push({ x: L ? v.x0 + 10 : v.x1 - 10, y: 600, vx: (L ? 1 : -1) * rnd(150, 520), vy: -rnd(500, 900), r: R() * 6, vr: rnd(-12, 12), c: pick(['#ffd23f', '#fff', myTeam().c, myTeam().c2, '#29e0ff', '#ff5aa0']), l: 0, w: rnd(6, 11) }); } }
  function wipeTo(c) { if (!K.bot || R() < .5) wipe = { t: 0, c }; }
  function stepShow(dt) {
    if (banners && (banners.t += dt) > 2.2) banners = null;
    for (const c of confs) { c.l += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 900 * dt; c.vx *= .99; c.r += c.vr * dt; if (c.vy > 120) c.vy = 120; } confs = confs.filter(c => c.l < 3.2);
    if (wipe && (wipe.t += dt) > .8) wipe = null;
    if (S.g) { if (S.g.us !== sbFlash.pu) { sbFlash.us = 1; sbFlash.pu = S.g.us; } if (S.g.them !== sbFlash.pt) { sbFlash.them = 1; sbFlash.pt = S.g.them; } }
    sbFlash.us = Math.max(0, sbFlash.us - dt * 1.2); sbFlash.them = Math.max(0, sbFlash.them - dt * 1.2);
  }
  function drawShow(g) {
    const v = K.view;
    for (const c of confs) { g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-c.w / 2, -3, c.w, 6 * Math.abs(Math.cos(c.r * 1.7)) + 1); g.restore(); }
    if (banners) {
      const B = banners, k = B.t, a = Math.min(1, k * 5, (2.2 - k) * 3), n = B.text.length, fs = n > 12 ? 40 : 54;
      g.globalAlpha = Math.max(0, a); const sw = Math.min(1, k * 4); g.fillStyle = B.c; g.beginPath(); g.moveTo(v.x0, 160); g.lineTo(v.x0 + (v.x1 - v.x0) * sw + 80, 160); g.lineTo(v.x0 + (v.x1 - v.x0) * sw, 250); g.lineTo(v.x0, 250); g.fill();
      g.fillStyle = B.c2; g.fillRect(v.x0, 156, (v.x1 - v.x0) * sw, 5); g.fillRect(v.x0, 250, (v.x1 - v.x0) * sw, 5);
      g.font = `${fs}px ${PX}`; const W = g.measureText(B.text).width; let x = 640 - W / 2;
      for (let i = 0; i < n; i++) { const ch = B.text[i], cw = g.measureText(ch).width, d = k * 10 - i * .45, s = d < 0 ? 0 : d < 1 ? 1 + (1 - d) * .8 : 1, by = d < 1 ? -Math.sin(Math.max(0, d) * Math.PI) * 24 : Math.sin(k * 8 + i) * 2; if (s > 0) { g.save(); g.translate(x + cw / 2, 206 + by); g.scale(s, s); txt(g, ch, 3, 4, `${fs}px ${PX}`, 'rgba(0,0,0,.5)'); txt(g, ch, 0, 0, `${fs}px ${PX}`, B.c2); g.restore(); } x += cw; }
      g.globalAlpha = 1;
    }
    if (wipe) { const k = wipe.t / .8, W = v.x1 - v.x0 + 400, x = v.x0 - 200 + (k < .5 ? 0 : (k - .5) * 2 * W), w2 = k < .5 ? k * 2 * W : W * (1 - (k - .5) * 2); g.fillStyle = wipe.c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w2 + 200, 0); g.lineTo(x + w2, 720); g.lineTo(x - 200, 720); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + w2 - 30, 0, 12, 720); }
  }

  /* ---------- drawing ---------- */
  function rr(g, x, y, w, h, r, f, s) { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (s) { g.strokeStyle = s; g.lineWidth = 3; g.stroke(); } }
  function txt(g, t, x, y, f, c, al = 'center') { g.font = f; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); }
  function drawField(g) {
    const wx = S.g ? S.g.wx : 'clear', GR = { clear: ['#2f8a3e', '#2a7d38'], sunset: ['#3b8a3a', '#347f35'], night: ['#2b7a39', '#266f33'], rain: ['#27703a', '#226634'], snow: ['#86ab92', '#7ea48a'] }[wx] || ['#2f8a3e', '#2a7d38'];
    const fs = FIELDC[gearOn('field')]; if (fs && wx !== 'snow') { GR[0] = fs[0]; GR[1] = fs[1]; }
    g.fillStyle = wx === 'night' ? '#08140c' : '#123a1e'; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 720);
    drawStands(g, wx);
    for (let x = Math.floor(cam / 5) * 5 - 5; x < cam + 60; x += 5) {
      const x0 = sx(x); g.fillStyle = GR[Math.floor(x / 5) % 2 ? 0 : 1]; g.fillRect(x0, FY, 5 * YX + 1, FW * YY);
      if (wx === 'snow') { g.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 6; k++) { const h = (Math.floor(x) * 31 + k * 17) % 97; g.fillRect(x0 + (h % 5) * 24, FY + (h * 7 % 50) * 9, 40 + h % 30, 10); } }
      if (wx === 'rain') { g.fillStyle = 'rgba(160,200,230,.12)'; const h = (Math.floor(x) * 13) % 50; g.beginPath(); g.ellipse(x0 + 60, FY + 40 + h * 8, 40, 9, 0, 0, 7); g.fill(); }
      if (x >= 0 && x <= 100) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x0 - 1, FY, 3, FW * YY); if (x % 10 === 0 && x > 0 && x < 100) { const n = String(x <= 50 ? x : 100 - x); txt(g, n, x0, FY + 34, `20px ${PX}`, 'rgba(255,255,255,.55)'); txt(g, n, x0, FY + FW * YY - 34, `20px ${PX}`, 'rgba(255,255,255,.55)'); } }
      for (let k = 1; k < 5; k++) { g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(sx(x + k) - 1, sy(FW / 2 - 3.2), 2, 6); g.fillRect(sx(x + k) - 1, sy(FW / 2 + 3.2), 2, 6); }
    }
    // end zones
    for (const [a, t] of [[-10, myTeam()], [100, oppTeam()]]) { const x0 = sx(a); g.fillStyle = t.c2; g.fillRect(x0, FY, 10 * YX, FW * YY); g.save(); g.translate(x0 + 5 * YX, FY + FW * YY / 2); g.rotate(a < 0 ? -Math.PI / 2 : Math.PI / 2); txt(g, t.nick.toUpperCase(), 0, 0, `34px ${PX}`, t.c); g.restore(); }
    g.fillStyle = '#fff'; g.fillRect(sx(-10) - 3, FY - 3, 3, FW * YY + 6); g.fillRect(sx(110), FY - 3, 3, FW * YY + 6);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(sx(-10), FY, 120 * YX, FW * YY);
    // goal posts at the back of each end zone
    for (const a of [-10, 110]) { g.fillStyle = '#ffd23f'; g.fillRect(sx(a) - 3, sy(FW / 2 - 3), 6, 3 * 2 * YY); g.fillRect(sx(a) - 6, sy(FW / 2) - 3, 12, 6); }
    // midfield logo
    const me = myTeam(); g.globalAlpha = .28; rr(g, sx(50) - 46, sy(FW / 2) - 46, 92, 92, 46, me.c); txt(g, me.ab, sx(50), sy(FW / 2) + 2, `20px ${PX}`, me.c2); g.globalAlpha = 1;
    drawSideline(g, wx);
  }
  // the stands: four tiers of pixel fans (mostly in your colours), a wave that rolls round, everyone up on their feet for
  // a big play, flash bulbs at night, and ad boards along the front wall
  const ADS = ['PIXEL COLA', 'TURBO GUM', 'HOT DOG HUT', 'GO {T}!', 'BYTE BANK', 'MEGA MART', 'LET\'S GO {T}'];
  function drawStands(g, wx) {
    const v = K.view, me = myTeam(), op = oppTeam(), night = wx === 'night', W = v.x1 - v.x0, off = cam * YX * .3, span = W + 160;
    g.fillStyle = night ? '#0b0b16' : '#1c1c2a'; g.fillRect(v.x0, 46, W, 66);
    for (let r = 0; r < 4; r++) { g.fillStyle = night ? (r % 2 ? '#13132a' : '#0f0f20') : (r % 2 ? '#29293f' : '#232336'); g.fillRect(v.x0, 48 + r * 16, W, 16); }
    for (let i = 0; i < 300; i++) {
      const row = i % 4, x = ((i * 31.7 + row * 9 - off) % span + span) % span + v.x0 - 80, h = (i * 2654435761 >>> 0) % 100;
      const col = h < 56 ? me.c : h < 78 ? op.c : ['#e8e8e8', '#ffd23f', '#29e0ff', '#ff5a8a'][h % 4], sk = SKIN[h % 5];
      const wave = Math.max(0, 1 - Math.abs(((x - v.x0 + anim * 240) % 1500 + 1500) % 1500 - 750) / 70);
      const jump = hype > .2 && h % 3 !== 0 && (h < 56 || hype > .9) ? Math.abs(Math.sin(anim * 12 + i)) * 7 * hype : 0;
      const y = 51 + row * 16 - jump - wave * 4;
      g.fillStyle = col; g.fillRect(x, y + 6, 8, 7); g.fillStyle = sk; g.fillRect(x + 2, y + 1, 4, 5);
      if (wave > .35 || jump > 3) { g.fillRect(x - 2, y - 2, 2, 7); g.fillRect(x + 8, y - 2, 2, 7); }
      if (night && (h * 13 + Math.floor(anim * 9)) % 211 === 0) { g.fillStyle = '#fff'; g.fillRect(x - 2, y - 2, 10, 10); }
    }
    // front wall with ad boards
    g.fillStyle = me.c2; g.fillRect(v.x0, 112, W, 20); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(v.x0, 128, W, 4);
    const aw = 230, aoff = cam * YX * .6;
    for (let k = -1; k < W / aw + 2; k++) {
      const n = Math.floor(aoff / aw) + k, x = v.x0 + k * aw - (aoff % aw), t = ADS[((n % ADS.length) + ADS.length) % ADS.length].replace('{T}', me.nick.toUpperCase());
      rr(g, x + 6, 114, aw - 12, 15, 3, n % 2 ? me.c : '#14141c'); txt(g, t, x + aw / 2, 122, `8px ${PX}`, n % 2 ? me.c2 : '#ffd23f');
    }
    if (night) for (const lx of [v.x0 + W * .2, v.x0 + W * .8]) { g.fillStyle = '#3a3a48'; g.fillRect(lx - 2, 52, 4, 60); rr(g, lx - 26, 48, 52, 10, 3, '#fff8d8'); for (let k = 0; k < 4; k++) { g.fillStyle = '#ffffff'; g.fillRect(lx - 22 + k * 12, 50, 8, 6); } }
  }
  // the sideline under the field: your bench (up and cheering on big plays), the chain crew on the line and the sticks
  function drawSideline(g, wx) {
    const v = K.view, me = myTeam(), y0 = FY + FW * YY + 4;
    g.fillStyle = wx === 'snow' ? '#c9d6dc' : '#1d4a2a'; g.fillRect(v.x0, y0, v.x1 - v.x0, 44);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(v.x0, y0 + 2, v.x1 - v.x0, 2);
    // bench: fourteen teammates between the 35s
    for (let k = 0; k < 14; k++) {
      const fx = 36 + k * 2.1, x = sx(fx); if (x < v.x0 - 30 || x > v.x1 + 30) continue;
      const jump = hype > .25 && k % 2 === 0 ? Math.abs(Math.sin(anim * 11 + k)) * 6 * hype : 0, num = 10 + (k * 7) % 80;
      g.save(); g.imageSmoothingEnabled = false; g.drawImage(sprite(me.c, me.c2, num, 0, k % 5, 1), x - SW * .65, y0 + 40 - SH * 1.3 - jump, SW * 1.3, SH * 1.3); g.restore();
    }
    // the chain crew: down marker on the line of scrimmage, the sticks at the first-down line
    if ((S.d && mode === 'field') || (mode === 'def' && DF)) {
      const pole = (x, top, label) => { g.fillStyle = '#e8e8e8'; g.fillRect(x - 1, y0 + 6, 3, 34); rr(g, x - 11, y0 + 2, 22, 14, 3, top); if (label) txt(g, label, x, y0 + 10, `8px ${PX}`, '#141414'); };
      const def = mode === 'def', dn = def ? DF.down : S.d.down, goal = def ? DF.first <= 0 : S.d.first >= 100, back = def ? 10 : -10;
      pole(sx(chain.a), '#ff7a1a', String(Math.min(4, dn))); if (!goal) { pole(sx(chain.b), '#ff7a1a'); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx(chain.b + back), y0 + 30); g.lineTo(sx(chain.b), y0 + 30); g.stroke(); pole(sx(chain.b + back), '#ff7a1a'); }
    }
  }
  // a referee: striped shirt, black cap; arms up for a touchdown, arm forward for a first down. Drawn as a pixel sprite
  // like the players (outlined, cached per frame): his feet stay planted with a shadow under them, he breathes when he
  // stands still, and when he trots along the line his legs step and his shoulders bob
  const refGait = new WeakMap();
  function refSprite(frame, sig) {
    const key = 'ref' + frame + sig; let c = sprites.get(key); if (c) return c;
    const RW = 18, RH = 27, grid = Array.from({ length: RH }, () => Array(RW).fill(null)), put = (x, y, v) => { if (x >= 0 && x < RW && y >= 0 && y < RH) grid[y][x] = v; };
    const box = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, v); };
    const sk = SKIN[0], wh = '#f2f2f2', bk = '#1a1a20', pa = '#26262e', sh = '#3a3a44';
    // frames: 0 standing, 1 and 2 stepping (one knee up each), 3 a breath out (shoulders down a pixel)
    const up = frame === 1 || frame === 2 ? -1 : frame === 3 ? 1 : 0, lift = [frame === 1 ? 2 : 0, frame === 2 ? 2 : 0];
    // legs and shoes first; the lifted leg is shorter and its shoe rides up
    [[5, lift[0]], [10, lift[1]]].forEach(([lx, l]) => { box(lx, 21, 3, 3 - l, pa); box(lx - (lx < 8 ? 1 : 0), 24 - l, 4, 1, sh); put(lx + 1 - (lx < 8 ? 1 : 0), 24 - l, wh); });
    // trousers and belt
    box(5, 18 + up, 8, 3 - up, pa); put(8, 20, null); put(9, 20, null); box(5, 18 + up, 8, 1, bk);
    // striped shirt
    for (let i = 0; i < 4; i++) box(5 + i * 2, 11 + up, 2, 7, i % 2 ? bk : wh);
    box(7, 11 + up, 4, 1, bk);
    // head and cap
    box(6, 7 + up, 6, 4, sk); put(7, 8 + up, bk); put(10, 8 + up, bk); box(6, 4 + up, 6, 3, bk); box(5, 6 + up, 8, 1, bk);
    // arms
    if (sig === 'td') { for (const ax of [3, 13]) { box(ax, 1 + up, 2, 2, sk); box(ax, 3 + up, 2, 5, wh); box(ax, 8 + up, 2, 3, wh); } }
    else if (sig === 'first') { box(3, 11 + up, 2, 3, wh); box(3, 14 + up, 2, 3, sk); box(13, 11 + up, 3, 2, wh); box(16, 11 + up, 2, 2, sk); }
    else for (const ax of [3, 13]) { box(ax, 11 + up, 2, 3, wh); box(ax, 14 + up, 2, 3, sk); }
    c = document.createElement('canvas'); c.width = RW; c.height = RH; const x2 = c.getContext('2d');
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (!grid[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => grid[y + b] && grid[y + b][x + a] && grid[y + b][x + a] !== 'o')) grid[y][x] = 'o';
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { const v = grid[y][x]; if (!v) continue; x2.fillStyle = v === 'o' ? '#0c0c12' : v; x2.fillRect(x, y, 1, 1); }
    sprites.set(key, c); return c;
  }
  function drawRef(g, rf) {
    const x = Math.round(sx(rf.x)), y = Math.round(sy(rf.y)), k = 2.3;
    let st = refGait.get(rf); if (!st) refGait.set(rf, st = { x: rf.x, t: anim, v: 0, ph: 0, seed: (rf.x * 7.3) % 1 });
    const dA = anim - st.t; if (dA > 0) { const d = rf.x - st.x; st.v += (Math.abs(d) / dA - st.v) * Math.min(1, dA * 10); st.ph += Math.abs(d); st.x = rf.x; st.t = anim; }
    const frame = st.v > .7 ? 1 + (Math.floor(st.ph / .6) & 1) : (anim * .8 + st.seed) % 1 < .45 ? 3 : 0;
    g.fillStyle = 'rgba(0,0,0,.32)'; for (const [a, b, ww] of [[-7, 0, 14], [-9, 2, 18], [-7, 4, 14]]) g.fillRect(x + a * k * .55, y + b * .8 + 1, ww * k * .55, 2.4);
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(refSprite(frame, rf.sig || ''), x - 9 * k, y + 3 - 25 * k, 18 * k, 27 * k); g.restore();
  }
  // the weather and the lights over everything on the field
  function drawWeather(g) {
    const v = K.view, wx = S.g.wx, W = v.x1 - v.x0;
    if (wx === 'night') {
      g.fillStyle = 'rgba(4,8,30,.42)'; g.fillRect(v.x0, 0, W, 720);
      g.globalCompositeOperation = 'lighter';
      for (const lx of [v.x0 + W * .2, v.x0 + W * .8]) { const gr = g.createRadialGradient(lx, 330, 10, lx, 330, W * .42); gr.addColorStop(0, 'rgba(255,238,195,.2)'); gr.addColorStop(.6, 'rgba(255,238,195,.08)'); gr.addColorStop(1, 'rgba(255,238,195,0)'); g.fillStyle = gr; g.fillRect(lx - W * .42, 0, W * .84, 720); }
      for (const lx of [v.x0 + W * .2, v.x0 + W * .8]) { const gr = g.createRadialGradient(lx, 53, 2, lx, 53, 70); gr.addColorStop(0, 'rgba(255,250,220,.55)'); gr.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gr; g.fillRect(lx - 70, 0, 140, 130); }
      g.globalCompositeOperation = 'source-over';
    } else if (wx === 'sunset') {
      const gr = g.createLinearGradient(0, 0, 0, 720); gr.addColorStop(0, 'rgba(255,130,50,.22)'); gr.addColorStop(.6, 'rgba(255,90,90,.08)'); gr.addColorStop(1, 'rgba(110,40,150,.14)'); g.fillStyle = gr; g.fillRect(v.x0, 0, W, 720);
    } else if (wx === 'rain') {
      g.fillStyle = 'rgba(25,35,52,.2)'; g.fillRect(v.x0, 0, W, 720);
      g.strokeStyle = 'rgba(200,220,255,.4)'; g.lineWidth = 1.5; g.beginPath();
      for (let i = 0; i < 170; i++) { const x = ((i * 97.3 + anim * 160) % (W + 120)) + v.x0 - 60, y = ((i * 61.7 + anim * 980) % 780) - 30; g.moveTo(x, y); g.lineTo(x - 6, y + 20); } g.stroke();
      g.fillStyle = 'rgba(210,230,255,.5)'; for (let i = 0; i < 14; i++) { const h = (Math.floor(anim * 8) * 31 + i * 57) % 997; g.fillRect(v.x0 + (h * 13) % W, FY + (h * 7) % 450, 6, 2); }
    } else if (wx === 'snow') {
      g.fillStyle = 'rgba(255,255,255,.88)';
      for (let i = 0; i < 160; i++) { const y = ((i * 53.3 + anim * (38 + (i % 5) * 11)) % 780) - 30, x = ((i * 89.1 + Math.sin(anim * 1.3 + i) * 18 - cam * YX * .25) % (W + 120) + (W + 120)) % (W + 120) + v.x0 - 60, z = i % 3 ? 3 : 5; g.fillRect(x, y, z, z); }
    }
  }
  function drawParts(g) {
    for (const p of parts) { const a = 1 - p.life / p.max, x = sx(p.x), y = sy(p.y) - p.z * YY * 1.6; g.globalAlpha = Math.max(0, p.puff ? a * .6 : a); g.fillStyle = p.c; const z = p.puff ? p.s * (1 + p.life * 2) : p.s; g.fillRect(x - z / 2, y - z / 2, z, z); }
    g.globalAlpha = 1;
  }
  // snow underfoot: everyone on the field (and the ref) leaves alternating left and right prints that follow his path and
  // facing and fade over a few seconds, and kicks up a little snow when he's flying or cuts hard. A capped ring of prints,
  // each three tiny blocks. Visual only: it has its own random numbers and the game never reads any of it.
  const PRINT_MAX = 240, PRINT_LIFE = 7, prints = [], gait = new WeakMap();
  let printAt = 0, printGame = null, vSeed = 12345;
  const vr = () => (vSeed = (vSeed * 16807) % 2147483647) / 2147483647;
  function stepPrints(dt) {
    const gm = S && S.g; if (gm !== printGame) { prints.length = 0; printAt = 0; printGame = gm; }
    if (!gm || gm.wx !== 'snow' || !(dt > 0) || (mode !== 'field' && mode !== 'def')) return;
    const src = mode === 'def' ? Q : P; if (!src) return;
    for (const p of src.off) footStep(p, dt); for (const p of src.def) footStep(p, dt); if (src.ref) footStep(src.ref, dt);
  }
  function footStep(p, dt) {
    let t = gait.get(p); if (!t) { gait.set(p, { x: p.x, y: p.y, d: 0, side: 1, ux: 1, uy: 0, puff: 0 }); return; }
    const dx = p.x - t.x, dy = p.y - t.y, d = Math.hypot(dx, dy); t.x = p.x; t.y = p.y; t.puff -= dt;
    // a jump to a new spot (a new play) or a man diving or down on the turf leaves no steps
    if (d > 2.5 || d < 1e-4 || p.dive || p.dv || (p.fell && p.stun > 0) || (p.tk && p.tk.ph === 'lunge') || p.leap > 0) { t.d = 0; return; }
    const ex = dx * YX, ey = dy * YY, el = Math.hypot(ex, ey), ux = ex / el, uy = ey / el, sp = d / dt, turn = ux * t.ux + uy * t.uy;
    const s = Math.min(1, dt * 5); t.ux += (ux - t.ux) * s; t.uy += (uy - t.uy) * s; const tl = Math.hypot(t.ux, t.uy) || 1; t.ux /= tl; t.uy /= tl;
    if ((t.d += d) >= .75) {
      t.d = 0; t.side = -t.side;
      let q = prints[printAt]; if (!q) q = prints[printAt] = {};
      q.x = p.x; q.y = p.y; q.ox = -uy * 2.6 * t.side; q.oy = ux * 2.6 * t.side; q.ux = ux; q.uy = uy; q.t = anim; printAt = (printAt + 1) % PRINT_MAX;
    }
    const cut = turn < .6 && sp > 3;
    if ((sp > 6.3 || cut) && t.puff <= 0) {
      t.puff = cut ? .3 : .16;
      for (let i = cut ? 4 : 1; i > 0; i--) parts.push({ x: p.x + (vr() - .5) * .5, y: p.y + (vr() - .5) * .4, z: .05, vx: -dx / dt * .12 + (vr() - .5) * 2, vy: (vr() - .5) * 1.2, vz: .5 + vr() * 1.3, life: 0, max: .3 + vr() * .25, c: '#ffffff', s: 3 + vr() * 2, puff: 1 });
    }
  }
  function drawPrints(g) {
    if (!prints.length || !S.g || S.g.wx !== 'snow') return;
    const x0 = K.view.x0 - 12, x1 = K.view.x1 + 12;
    // two passes: a pale rim of pushed-up snow, then the pressed-down print over it
    for (let pass = 0; pass < 2; pass++) {
      g.fillStyle = pass ? '#4a675b' : '#f2f7fa';
      for (const q of prints) {
        const age = anim - q.t; if (!(age >= 0 && age < PRINT_LIFE)) continue;
        const cx = Math.round(sx(q.x) + q.ox), cy = Math.round(sy(q.y) + 4 + q.oy); if (cx < x0 || cx > x1) continue;
        const a = age < 2.5 ? 1 : 1 - (age - 2.5) / (PRINT_LIFE - 2.5); g.globalAlpha = (pass ? .5 : .55) * a;
        // a boot print: long along the way he was running, short across it
        const along = Math.abs(q.ux) > .6, w = along ? 6 : 4, h = along ? 3 : 4;
        if (pass) g.fillRect(cx - (w >> 1), cy - 1, w, h); else g.fillRect(cx - (w >> 1), cy + h - 1, w, 2);
      }
    }
    g.globalAlpha = 1;
  }
  function drawTicker(g) {
    if (!tick || mode !== 'field') return; const n = Math.min(tick.t.length, Math.floor(tick.k * 70)), a = Math.min(1, Math.max(0, 6 - tick.k));
    if (a <= 0) return; g.globalAlpha = a; rr(g, 330, 50, 620, 26, 7, 'rgba(8,8,14,.84)', 'rgba(255,210,63,.35)'); txt(g, '📣', 352, 63, '15px system-ui', '#fff'); txt(g, tick.t.slice(0, n), 372, 63, '800 15px Nunito, system-ui', '#fff', 'left'); g.globalAlpha = 1;
  }
  // 8-bit footballers: real pixel sprites (big helmet, shoulder pads, jersey number, two-frame run), drawn once per
  // team, number and frame into a little canvas, then blown up with no smoothing so every pixel stays square
  const HEAD = [
    '......hhshhh......',
    '.....hHhshhhhh....',
    '....hHhhshhhhhh...',
    '....hhhhshhhhkmm..',
    '....hhhhhhhhhkkm..',
    '....hhhhhhhhkkmm..',
    '.....hhhhhhkkk....',
    '.......kkkkk......'];
  const BODYF = [
    '...jjjjjjjjjjjj...',
    '..jjjjjjjjjjjjjj..',
    '..JjjjjjjjjjjjjJ..',
    '..JjjjjjjjjjjjjJ..',
    '..kJjjjjjjjjjjJk..',
    '..k.jjjjjjjjjj.k..',
    '....jjjjjjjjjj....',
    '....tttttttttt....'];
  const DIG = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
  const SKIN = ['#f0c8a0', '#c88a5a', '#8a5a3a', '#e0b080', '#6a4028'];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  const sprites = new Map(), SW = 18, SH = 26, PXS = 2.3;
  function sprite(col, col2, num, frame, skin, face, pose = '') {
    const key = col + col2 + num + frame + skin + face + pose; let c = sprites.get(key); if (c) return c;
    const grid = Array.from({ length: SH }, () => Array(SW).fill(null)), put = (x, y, v) => { if (x >= 0 && x < SW && y >= 0 && y < SH) grid[y][x] = v; };
    const pal = { h: col, H: shade(col, .55), s: '#f4f4f4', m: '#c8c8c8', k: SKIN[skin], j: col, J: shade(col, -.3), t: shade(col2, .1), p: '#ece6d4', P: '#bdb6a2', w: shade(col, -.15), b: '#161616' };
    const bob = frame ? 1 : 0, rows = [...HEAD, ...BODYF];
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') put(x, y + 1 - bob, pal[ch]); }));
    // pants, then two legs that scissor when running (frame 1 and 2 are opposite strides)
    for (let x = 4; x < 14; x++) { put(x, 17 - bob, pal.p); put(x, 18 - bob, x === 8 || x === 9 ? null : pal.p); }
    const legs = frame === 0 ? [[5, 0], [10, 0]] : frame === 1 ? [[3, -1], [12, 0]] : [[7, 0], [8, -1]];
    legs.forEach(([lx, lift], k) => { const y0 = 19 - bob + lift; for (let x = lx; x < lx + 3; x++) { put(x, y0, pal.P); put(x, y0 + 1, pal.w); put(x, y0 + 2, pal.w); } for (let x = lx; x < lx + 4; x++) put(x, y0 + 3, pal.b); });
    const o = 1 - bob;
    if (pose === 'up' || pose === 'wave') {   // both arms up: sleeves from the shoulders, gloves at the top
      for (const xs of [[1, 2], [15, 16]]) { for (const y of [12, 13]) { put(xs[0] + (xs[0] < 8 ? 1 : 0), y + o, null); put(xs[1] - (xs[0] < 8 ? 0 : 1), y + o, null); } }
      const hi = pose === 'wave' ? 1 : 0;
      for (const [a, b2] of [[1, 2], [16, 17]]) { for (let y = 3 + hi; y <= 9; y++) { put(a, y + o, y < 6 + hi ? pal.k : pal.j); put(b2, y + o, y < 6 + hi ? pal.k : pal.j); } }
    }
    if (pose === 'throw') {   // the throwing arm cocked up and forward
      for (const y of [12, 13]) put(15, y + o, null);
      [[15, 10], [16, 9], [16, 8], [17, 7], [17, 6]].forEach(([x, y], i) => put(x, y + o, i < 3 ? pal.j : pal.k));
    }
    if (pose === 'kick') {   // the kicking leg swung up and through, toe pointing up; the plant leg stays where it was
      for (let y = 19; y < 24; y++) for (let x = 10; x < 14; x++) put(x, y - bob, null);
      for (let x = 10; x < 13; x++) put(x, 19 - bob, pal.P);
      for (let x = 13; x < 16; x++) { put(x, 18 - bob, pal.w); put(x, 19 - bob, pal.w); }
      for (const [x, y] of [[16, 16], [16, 17], [17, 17], [16, 18], [17, 18]]) put(x, y - bob, pal.b);
    }
    if (face < 0) grid.forEach(r => r.reverse());   // facing left: mirror the body, but the number below still reads right
    // jersey number in a 3x5 pixel font
    const n = String(num % 100), nx = n.length > 1 ? 5 : 7;
    [...n].forEach((d, k) => [...DIG[+d]].forEach((b, q) => { if (b === '1') put(nx + k * 4 + (q % 3), 10 + Math.floor(q / 3) - bob, pal.t); }));
    // a dark outline around everything, the way old cartridge sprites read on grass
    c = document.createElement('canvas'); c.width = SW; c.height = SH; const x2 = c.getContext('2d');
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (!grid[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => grid[y + b] && grid[y + b][x + a] && grid[y + b][x + a] !== 'o')) grid[y][x] = 'o';
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const v = grid[y][x]; if (!v) continue; x2.fillStyle = v === 'o' ? '#0c0c12' : v; x2.fillRect(x, y, 1, 1); }
    sprites.set(key, c); return c;
  }
  function player(g, p, col, col2, sel) {
    const x = Math.round(sx(p.x)), y = Math.round(sy(p.y)), run = Math.hypot(p.vx, p.vy) > .5, frame = run ? 1 + (Math.floor(anim * 9 + p.x * .7) & 1) : 0;
    let face = Math.abs(p.vx) > .6 ? Math.sign(p.vx) : p.team === 'o' ? 1 : -1; if (p.cel && Math.floor(p.cel * 3) % 3 === 2) face = Math.floor(anim * 14) & 1 ? 1 : -1; const w = SW * PXS, h = SH * PXS;
    if (p.spin > 0) face = Math.floor(anim * 18) & 1 ? 1 : -1;   // a spin move: the sprite whips round
    g.fillStyle = 'rgba(0,0,0,.32)'; for (const [a, b, ww] of [[-9, 2, 18], [-12, 4, 24], [-9, 6, 18]]) g.fillRect(x + a * PXS * .55, y + b * .8, ww * PXS * .55, 2.4);
    if (sel) { const bl = Math.floor(anim * 6) & 1; g.fillStyle = bl ? '#ffd23f' : '#fff7b0'; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.fillRect(Math.round(x + Math.cos(a) * 22 - 2), Math.round(y + 4 + Math.sin(a) * 9 - 2), 4, 4); } }
    const skin = (p.num * 7 + (p.team === 'o' ? 1 : 3)) % SKIN.length;
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y + 5);
    // falling over takes a moment (with a little bounce), and so does getting back up
    if (p.fell && p.stun > 0) { if (!p.fallAt) p.fallAt = anim; } else if (p.fallAt) { p.upAt = anim; p.fallAt = 0; }
    const fk = p.fallAt ? Math.min(1, (anim - p.fallAt) / .22) : 0, uk = p.upAt && anim - p.upAt < .3 ? 1 - (anim - p.upAt) / .3 : 0;
    let pose = p.throwT > 0 ? 'throw' : p.cel ? (Math.floor(anim * 6) & 1 ? 'up' : 'wave') : p.reach || p.armsUp > 0 || p.leap > 0 ? 'up' : '';
    if (p.fallAt) { g.rotate(-face * 1.45 * (fk * fk * (3 - 2 * fk))); g.translate(0, -Math.sin(fk * Math.PI) * 7); g.globalAlpha = .92; pose = ''; }
    else if (uk > 0) g.rotate(-face * 1.45 * uk * uk);
    else if (p.stance) { g.translate(0, 5); g.scale(1.08, .84); }   // in a three-point stance before the snap
    else if (p.dive || (p.tk && p.tk.ph === 'lunge') || p.dv) { g.rotate(face * 1.2); if (p.tk || p.dv) g.translate(0, 6); }
    else if (p.tk) { g.translate(0, 4); g.scale(1.06, .9); }   // planted, about to dive
    else if (p.cel) g.translate(0, -Math.abs(Math.sin(p.cel * 9)) * 18);   // touchdown hops
    else if (p.leap > 0) { g.translate(0, -Math.min(1, p.leap * 3) * 22); }
    else if (p.pump > 0) g.translate(-face * 3, -2);
    g.drawImage(sprite(col, col2, p.num || 0, frame, skin, face, pose), -w / 2, -h, w, h); g.restore();
    if (p.tk && p.tk.ph === 'wind' && !(p.stun > 0)) { const bl = Math.floor(anim * 16) & 1; rr(g, x - 13, y - h - 20, 26, 26, 13, bl ? '#ff3a3a' : '#ffd23f', '#141414'); txt(g, '!', x, y - h - 6, `16px ${PX}`, '#141414'); }
  }
  function drawPlay(g) {
    const d = S.d, me = myTeam(), op = oppTeam();
    g.fillStyle = '#29a8ff'; g.fillRect(sx(d.ball) - 2, FY, 4, FW * YY);
    if (d.first < 100) { g.fillStyle = '#ffd23f'; g.fillRect(sx(d.first) - 2, FY, 4, FW * YY); }
    drawPrints(g);
    if (P.phase === 'call') {
      // routes drawn like a playbook before the snap
      for (const p of P.off.slice(1, 4)) { if (!p.route) continue; g.strokeStyle = p.role === 'RB' ? 'rgba(255,255,255,.4)' : 'rgba(255,230,120,.75)'; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.moveTo(sx(p.x), sy(p.y)); let cx = p.x, cy = p.y; for (const [ax, ay] of p.route) { cx = p.x0 + ax; cy = p.y0 + ay * (p.side || 1); g.lineTo(sx(cx), sy(cy)); } g.stroke(); g.setLineDash([]); }
      // the run lane: where the line will open the hole if you call RUN
      const rb = P.off[3], hx = sx(P.L + 3), hy = sy(P.laneY); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx(rb.x) + 10, sy(rb.y)); g.quadraticCurveTo(sx(P.L - 1), hy, hx, hy); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(hx + 14, hy); g.lineTo(hx - 2, hy - 9); g.lineTo(hx - 2, hy + 9); g.fill(); txt(g, 'RUN', hx + 32, hy, `9px ${PX}`, '#fff');
    }
    const cr = P.carrier; if (cr && cr.trail) for (const t of cr.trail) { g.globalAlpha = t.a * .5; player(g, { ...cr, x: t.x, y: t.y, vx: t.vx, vy: t.vy, spin: t.spin, trail: null }, me.c, me.c2, false); g.globalAlpha = 1; }
    drawRef(g, P.ref);
    const all = [...P.off.map(p => [p, me.c, me.c2]), ...P.def.map(p => [p, op.c, op.c2])].sort((a, b) => a[0].y - b[0].y);
    const num = { QB: S.F.roster[0].num, RB: S.F.roster[1].num, WR1: S.F.roster[2].num, WR2: S.F.roster[3].num, OL: 66, CB: 24, S: 31, LB: 52, DL: 90 };
    if (P.carrier) P.carrier.cel = P.result && P.result.kind === 'td' ? P.carrier.cel : 0;
    const bl = P.ball; if (bl && bl.rec) bl.rec.reach = bl.t / bl.T > .55;
    for (const [p, c, c2] of all) { p.num = num[p.role]; p.stance = P.phase === 'call' && (p.role === 'OL' || p.role === 'DL'); player(g, p, c, c2, p === P.carrier || (P.phase === 'live' && !P.thrown && P.play === 'pass' && hover === p)); }
    if (bl && bl.rec) bl.rec.reach = false;
    drawParts(g);
    // the ball: held, carried or in the air with its shadow
    const b = P.ball, hold = P.carrier || (P.phase !== 'over' && !P.thrown ? qb() : null);
    if (b) { const k = b.t / b.T, x = b.x0 + (b.tx - b.x0) * k, y = b.y0 + (b.ty - b.y0) * k, h = Math.sin(k * Math.PI) * (12 + b.T * 22); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(sx(x), sy(y) + 2, 6, 3, 0, 0, 7); g.fill(); drawTrail(g, b, k); ballSprite(g, sx(x), sy(y) - 22 - h * 4, k * 9); g.strokeStyle = 'rgba(255,210,63,.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(sx(b.tx), sy(b.ty), 14, 6, 0, 0, 7); g.stroke(); }
    else if (hold) ballSprite(g, sx(hold.x) + 13, sy(hold.y) - 20, 0);
    // aiming: the drag-back line and where the ball will come down
    if (P.phase === 'live' && P.play === 'pass' && !P.thrown && ptr && ptr.aim) {
      const t = aimTarget(); if (t) { const q = qb(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(sx(q.x), sy(q.y) - 14); g.quadraticCurveTo((sx(q.x) + sx(t.x)) / 2, Math.min(sy(q.y), sy(t.y)) - 80, sx(t.x), sy(t.y)); g.stroke(); g.setLineDash([]); g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); g.ellipse(sx(t.x), sy(t.y), 18, 8, 0, 0, 7); g.stroke(); }
    }
  }
  const BALL = ['..oooooo..', '.obbbbbbo.', 'obbwwwwbbo', 'obbbbbbbbo', '.obbbbbbo.', '..oooooo..'];
  function ballSprite(g, x, y, rot, sc = 1) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.round(rot / (Math.PI / 4)) * Math.PI / 4); const k = 2.6 * sc; BALL.forEach((r, j) => [...r].forEach((c, i) => { if (c === '.') return; g.fillStyle = c === 'o' ? '#1a0e06' : c === 'w' ? '#fff' : (j < 2 ? '#a8602a' : '#8a4a1e'); g.fillRect((i - 5) * k, (j - 3) * k, k, k); })); g.restore(); }
  function aimTarget() {
    if (!ptr || !ptr.aim) return null; const q = qb(), dx = ptr.x0 - ptr.x, dy = ptr.y0 - ptr.y, L = Math.hypot(dx, dy);
    if (L < 18) return null; const arm = 22 + star('QB') * 6, dist = Math.min(arm, L * .16 + 4);
    return { x: q.x + dx / L * dist, y: clamp(q.y + dy / L * dist * (YX / YY) * .55, .5, FW - .5) };
  }
  function scoreboard(g) {
    const me = myTeam(), op = oppTeam(), dd = mode === 'def' && DF, d = dd ? { down: DF.down, first: DF.first > 0 ? 0 : 100, togo: DF.ball - DF.first, ball: DF.ball } : S.d;
    rr(g, 340, 6, 600, 40, 8, 'rgba(8,8,12,.92)', 'rgba(255,255,255,.15)');
    const box = (x, c, c2, ab, n, f) => { g.save(); g.translate(x + 75, 26); const s2 = 1 + f * .25; g.scale(s2, s2); rr(g, -75, -16, 150, 32, 6, c); if (f > 0) rr(g, -75, -16, 150, 32, 6, `rgba(255,255,255,${f * .7})`); txt(g, ab, -39, 1, `14px ${PX}`, c2); txt(g, String(n), 43, 1, `16px ${PX}`, c2); g.restore(); };
    box(344, me.c, me.c2, me.ab, S.g.us, sbFlash.us); box(786, op.c, op.c2, op.ab, S.g.them, sbFlash.them);
    if (dd) { rr(g, 499, 2, 60, 14, 4, '#ff5a4a'); txt(g, 'DEF', 529, 9, `8px ${PX}`, '#fff'); }
    const ck = S.g.practice ? 'PRACTICE' : `${quarter()} ${clockTxt()}`, dn = ['1ST', '2ND', '3RD', '4TH'][Math.min(4, d.down) - 1], togo = dd ? (DF.first === 0 ? 'GOAL' : Math.max(1, Math.round(DF.ball - DF.first))) : d.first >= 100 ? 'GOAL' : Math.max(1, Math.round(d.togo));
    txt(g, `${ck}  ${dn} & ${togo}`, 640, 21, `12px ${PX}`, S.g.q === 4 && S.g.clock < 30 && !S.g.ot ? (Math.floor(anim * 4) & 1 ? '#ff6a6a' : '#ffd23f') : '#ffd23f'); if (S.g) txt(g, WXN[S.g.wx].split(':')[0], 1160, 27, '800 14px Nunito, system-ui', '#cfd8e0'); txt(g, dd ? `BALL ON ${yl(d.ball).toUpperCase()}` : `BALL ON ${d.ball <= 50 ? 'OWN ' + Math.round(d.ball) : 'OPP ' + Math.round(100 - d.ball)}`, 640, 36, `9px ${PX}`, '#cfd8e0');
  }
  const BTN = { pass: { x: 380, y: 640, w: 250, h: 66 }, run: { x: 650, y: 640, w: 250, h: 66 }, punt: { x: 250, y: 640, w: 240, h: 66 }, fg: { x: 520, y: 640, w: 240, h: 66 }, go: { x: 790, y: 640, w: 240, h: 66 },
    play: { x: 812, y: 560, w: 420, h: 104 }, juke: { x: 1000, y: 640, w: 210, h: 62 }, cont: { x: 490, y: 600, w: 300, h: 70 }, prev: { x: 812, y: 104, w: 52, h: 52 }, next: { x: 1180, y: 104, w: 52, h: 52 } };
  const hit = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  function btn(g, b, label, c, c2 = '#141414', sub) {
    const hv = hover === b; g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.roundRect(b.x, b.y + 6, b.w, b.h, 12); g.fill();
    rr(g, b.x, b.y + (hv ? 2 : 0), b.w, b.h, 12, c); txt(g, label, b.x + b.w / 2, b.y + b.h / 2 + (sub ? -9 : 1) + (hv ? 2 : 0), `${b.h > 90 ? 34 : 18}px ${PX}`, c2);
    if (sub) txt(g, sub, b.x + b.w / 2, b.y + b.h / 2 + 18 + (hv ? 2 : 0), BODY, c2);
  }
  function fieldUI(g) {
    if (posed) return;   // the cover shot: just the field
    if (P.phase === 'call') {
      if (S.d.down === 4 && !P.go4 && !isDaily()) { btn(g, BTN.punt, 'PUNT', '#e8e8e8'); btn(g, BTN.fg, 'FIELD GOAL', fgRange() ? '#3ddc84' : '#555', fgRange() ? '#141414' : '#999'); btn(g, BTN.go, 'GO FOR IT', '#ffd23f'); }
      else { btn(g, BTN.pass, 'PASS', '#ffd23f'); btn(g, BTN.run, 'RUN', '#3ddc84'); }
      txt(g, S.d.down === 4 && !P.go4 && !isDaily() ? '4th down: kick it or go for it?' : 'Call the play. The yellow lines are your receivers\' routes.', 640, 616, BODY, '#fff');
    } else if (P.phase === 'live') {
      const jk = jukeKind(), c = P.carrier;
      const t = c ? (jk === 'DIVE' ? 'Close to the line: hit DIVE to lunge for it!' : danger() ? 'He\'s diving at you: JUKE NOW!' : 'Steer with your finger or the arrows (left to slow down). Juke when a defender shows a red !') : P.play === 'pass' && !P.thrown ? 'Drag back to throw, or tap a receiver (1, 2, 3). Space: pump fake, or spin out of a sack.' : P.ball ? 'Ball in the air: hit LEAP so your receiver goes up and gets it!' : '';
      txt(g, t, 590, 664, BODY, '#fff');
      if (jk) { const hot = jk === 'SPIN OUT' || jk === 'LEAP' || jk === 'DIVE' || (c && danger()); btn(g, BTN.juke, hot && c && danger() ? 'JUKE NOW!' : jk, hot ? (Math.floor(anim * 10) & 1 ? '#9cff3a' : '#ff5a4a') : '#ffd23f', '#141414', 'SPACE'); }
      else if (c && c.jcd > 0 && !c.dive) { const b = BTN.juke; rr(g, b.x, b.y, b.w, b.h, 12, 'rgba(255,255,255,.12)'); rr(g, b.x, b.y, b.w * (1 - Math.min(1, c.jcd / 1.3)), b.h, 12, 'rgba(255,210,63,.35)'); txt(g, 'JUKE', b.x + b.w / 2, b.y + b.h / 2, `18px ${PX}`, 'rgba(255,255,255,.5)'); }
    }
    if (P.phase === 'over' && P.result && !(P.result.kind === 'td' && banners)) { const r = P.result, big = r.kind === 'td'; rr(g, 340, 290, 600, big ? 120 : 80, 14, 'rgba(8,8,12,.86)', big ? '#ffd23f' : 'rgba(255,255,255,.25)'); txt(g, r.text, 640, big ? 350 : 330, `${big ? 34 : 18}px ${PX}`, big ? '#ffd23f' : r.kind === 'int' ? '#ff6a6a' : '#fff'); }
  }
  function drawKick(g) {
    const k = kick; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 720);
    rr(g, 290, 140, 700, 400, 18, '#14141c', '#ffd23f');
    txt(g, k.kind === 'xp' ? 'EXTRA POINT' : `${Math.round(k.yards)} YARD FIELD GOAL`, 640, 190, `22px ${PX}`, '#ffd23f');
    // the field the kick is taken on: turf (or snow) from the foot of the posts to the tee, so the kicker stands on something
    const sn = S.g && S.g.wx === 'snow', GT = sn ? ['#86ab92', '#7ea48a', '#9bbba6'] : ['#2f8a3e', '#2a7d38', '#37964a'];
    g.fillStyle = GT[1]; g.fillRect(294, 384, 692, 102);
    for (let i = 0; i < 4; i++) { g.fillStyle = GT[i % 2 ? 0 : 2]; g.fillRect(294, 384 + i * 25, 692, 12 + i * 3); }
    if (sn) { g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 14; i++) { const h = (i * 53 + 11) % 97; g.fillRect(300 + (h * 7) % 660, 390 + (h * 3) % 86, 26 + h % 30, 5 + (i & 1) * 3); } }
    g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(294, 452, 692, 3);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(294, 384, 692, 3);
    // the uprights and the ball's flight once kicked
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(640, 390, 22, 5, 0, 0, 7); g.fill();
    g.fillStyle = '#ffd23f'; g.fillRect(630, 300, 20, 90); g.fillRect(560, 296, 160, 10); g.fillRect(556, 230, 10, 76); g.fillRect(714, 230, 10, 76);
    const me = myTeam(), run2 = k.done ? Math.min(1, k.t / .18) : 0, kx = 560 + run2 * 64, kf = k.done ? (k.t < .18 ? 1 + (Math.floor(k.t * 30) & 1) : 0) : 0;
    const kicking = k.done && k.t > .15 && k.t < .45, KS = 2.8, cx = kx - 30, fy = 486;
    // footprints of his run-up in the snow, and the scuffed spot where he planted
    if (sn) { g.fillStyle = '#557566'; for (let i = 0; i < 4; i++) { const px = 536 + i * 16; if (cx < px + 4) break; g.globalAlpha = .55; g.fillRect(px - 3, 477 + (i & 1) * 3, 3, 2); g.fillRect(px + 1, 477 + (i & 1) * 3, 3, 2); } g.globalAlpha = 1; }
    // a contact shadow under his feet
    g.fillStyle = 'rgba(0,0,0,.4)'; for (const [a, b, ww] of [[-9, -6, 18], [-12, -4, 24], [-9, -2, 18]]) g.fillRect(cx + a * KS * .5, fy + b, ww * KS * .5, 2.6);
    g.save(); g.imageSmoothingEnabled = false; g.translate(cx, fy);
    // standing: feet planted, only the chest rises and falls; the kick: the plant foot stays down and he leans back into it
    if (kicking) g.rotate(-.1); else if (!k.done || k.t >= .45) g.scale(1, 1 + Math.sin(anim * 3) * .018);
    g.drawImage(sprite(me.c, me.c2, S.F.roster[6].num, kf, 2, 1, kicking ? 'kick' : ''), -SW * KS / 2, -SH * KS, SW * KS, SH * KS); g.restore();
    // turf or snow kicked up off the tee
    if (k.done && k.t > .12 && k.t < .7) { const pt = (k.t - .12) / .58; g.globalAlpha = (1 - pt) * .8; g.fillStyle = sn ? '#ffffff' : '#c8b48a'; for (let i = 0; i < 7; i++) { const a = -2.6 + i * .37, r = 8 + pt * (22 + (i * 5) % 9), z = 5 + pt * 6; g.fillRect(630 + Math.cos(a) * r - z / 2, 478 + Math.sin(a) * r * .7 + pt * pt * 14 - z / 2, z, z); } g.globalAlpha = 1; }
    if (k.done) {
      const t = Math.min(1, Math.max(0, k.t - .15) / .9), off = (k.n - k.c) * 520, bx = 640 + off * t, by = 470 - t * 230 - Math.sin(t * Math.PI) * 70;
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(640 + off * t, 478 - t * 90, 12 * (1 - t * .6), 4 * (1 - t * .6), 0, 0, 7); g.fill();
      ballSprite(g, bx, by, t * 14, 1 - t * .55);
      if (t >= 1) { if (k.good) { const fl = Math.floor(anim * 8) & 1; g.fillStyle = fl ? '#fff4b0' : '#ffd23f'; g.fillRect(630, 300, 20, 90); g.fillRect(560, 296, 160, 10); g.fillRect(556, 230, 10, 76); g.fillRect(714, 230, 10, 76); } rr(g, 470, 390, 340, 40, 10, 'rgba(10,10,16,.8)'); txt(g, k.good ? 'IT\'S GOOD!' : 'NO GOOD', 640, 410, `28px ${PX}`, k.good ? '#3ddc84' : '#ff6a6a'); }
    } else { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(640, 478, 12, 4, 0, 0, 7); g.fill(); ballSprite(g, 640, 470, 0); }
    const bx = 360, bw = 560, by = 486; rr(g, bx, by, bw, 26, 6, '#2a2a34'); rr(g, bx + (k.c - k.w / 2) * bw, by, k.w * bw, 26, 6, '#3ddc84');
    g.fillStyle = '#fff'; g.fillRect(bx + k.n * bw - 3, by - 8, 6, 42);
    if (!k.done) txt(g, 'Tap or press Space when the line is in the green', 640, 530, BODY, '#fff');
  }
  function drawOpp(g) {
    const a = oppAnim, op = oppTeam(), k = Math.min(1, a.t / 2.2);
    if (a.choice) {
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 720);
      rr(g, 240, 170, 800, 360, 18, '#14141c', op.c);
      txt(g, `${op.city.toUpperCase()} ${op.nick.toUpperCase()} HAVE THE BALL`, 640, 214, `16px ${PX}`, op.c);
      txt(g, `On their own ${a.start}. Get out there and stop them, or let the sim play it.`, 640, 252, BODY, '#cfd8e0');
      const bob = Math.sin(anim * 4) * 3; BTN.defplay = { x: 300, y: 304 + bob, w: 380, h: 88 }; BTN.defsim = { x: 700, y: 304, w: 280, h: 88 };
      btn(g, BTN.defplay, 'PLAY DEFENSE', '#ffd23f', '#141414', 'Tackle, sack, pick it off'); btn(g, BTN.defsim, 'SIM DRIVE', '#3a3a48', '#cfd8e0', 'Quick result');
      txt(g, 'Space: play defense  ·  X: sim', 640, 470, '700 15px Nunito, system-ui', '#7a8aa0');
      txt(g, `${myTeam().ab} ${S.g.us}  -  ${S.g.them} ${op.ab}`, 640, 500, `14px ${PX}`, '#fff'); return;
    }
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 720);
    rr(g, 240, 190, 800, 300, 18, '#14141c', op.c);
    txt(g, `${op.city.toUpperCase()} ${op.nick.toUpperCase()} HAVE THE BALL`, 640, 236, `16px ${PX}`, op.c);
    txt(g, a.from === 'int' ? 'After your interception...' : a.from === 'downs' ? 'After you turned it over on downs...' : a.from === 'punt' ? 'After your punt...' : a.from === 'fgmiss' ? 'After your missed kick...' : 'Your defense takes the field...', 640, 272, BODY, '#cfd8e0');
    // a drive chart: their march across a mini field
    const fx = 300, fw = 680, fy = 320; rr(g, fx, fy, fw, 50, 6, '#2a7d38'); for (let i = 1; i < 10; i++) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(fx + fw * i / 10, fy, 2, 50); }
    const end = a.end, from = a.start, cur = from + (end - from) * k;
    g.fillStyle = op.c; g.fillRect(fx + fw * from / 100, fy + 20, fw * (cur - from) / 100, 10); ballSprite(g, fx + fw * cur / 100, fy + 25, 0);
    if (a.t > 2.2) { const t = { td: 'TOUCHDOWN ' + op.nick.toUpperCase(), fg: 'FIELD GOAL, +3', punt: 'DEFENSE HOLDS! THEY PUNT', turnover: 'TURNOVER! YOUR BALL' }[a.res]; txt(g, t, 640, 420, `20px ${PX}`, a.pts ? '#ff8a6a' : '#3ddc84'); }
    txt(g, `${myTeam().ab} ${S.g.us}  -  ${S.g.them + (a.t > 2.2 ? a.pts : 0)} ${op.ab}`, 640, 462, `14px ${PX}`, '#fff');
  }
  function drawHub(g) {
    const F = S.F, me = myTeam(), v = K.view;
    g.fillStyle = '#0d1a12'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.fillStyle = 'rgba(255,255,255,.03)'; for (let x = 0; x < 1280; x += 64) g.fillRect(x, 0, 2, 720);
    // team header
    rr(g, 30, 20, 1220, 70, 14, me.c2, me.c);
    rr(g, 44, 30, 50, 50, 10, me.c); txt(g, me.ab, 69, 56, `14px ${PX}`, me.c2);
    txt(g, `${me.city.toUpperCase()} ${me.nick.toUpperCase()}`, 110, 48, `20px ${PX}`, me.c, 'left');
    const r = F.rec[F.team]; const LG = LEAGUES[lg(F)]; txt(g, LG[0], 110, 74, `11px ${PX}`, LG[1], 'left'); g.font = `11px ${PX}`; const lw = g.measureText(LG[0] + '  ').width; txt(g, F.playoff ? (F.playoff === 1 ? '·  PLAYOFFS: SEMIFINAL' : '·  THE POCKET BOWL') : `·  SEASON ${F.season}  ·  WEEK ${F.week + 1} OF 10  ·  ${r.w}-${r.l}`, 110 + lw, 74, `11px ${PX}`, '#cfd8e0', 'left');
    txt(g, `🪙 ${F.credits}`, 1230, 48, `20px ${PX}`, '#ffd23f', 'right'); txt(g, 'COACHING CREDITS', 1230, 74, `9px ${PX}`, '#cfd8e0', 'right');
    // tabs: the roster, the facilities, and this week's practice
    if (!F.goal) F.goal = pick(GOALS)[0];
    [['roster', 'ROSTER'], ['recruit', 'RECRUIT'], ['fac', 'FACILITIES'], ['practice', 'PRACTICE'], ['honor', 'TROPHIES'], ['gear', 'GEAR']].forEach(([k, n], i) => { const b = { x: 30 + i * 124, y: 98, w: 118, h: 36 }, on = hubTab === k; BTN['tab' + k] = b; rr(g, b.x, b.y, b.w, b.h, 8, on ? '#ffd23f' : hover === b ? '#2a4a34' : '#1a3322', on ? null : 'rgba(255,255,255,.12)'); txt(g, n, b.x + b.w / 2, b.y + 19, `9px ${PX}`, on ? '#141414' : '#cfd8e0'); if (((k === 'practice' && (F.practiced !== weekKey() || !dailyDone(F))) || (k === 'recruit' && F.freePack !== weekKey())) && !on) { g.fillStyle = '#ff5a4a'; g.beginPath(); g.arc(b.x + b.w - 12, b.y + 10, 6, 0, 7); g.fill(); } });
    for (let i = 0; i < 7; i++) BTN['up' + i] = null; for (let i = 0; i < 4; i++) BTN['fac' + i] = null; BTN.prKick = BTN.prJuke = BTN.prDaily = null;
    if (hubTab === 'roster') F.roster.forEach((p, i) => {
      const y = 144 + i * 64, b = { x: 600, y: y + 7, w: 150, h: 44 }; BTN['up' + i] = b;
      rr(g, 30, y, 740, 58, 10, i % 2 ? '#14261a' : '#172c1e');
      rr(g, 40, y + 9, 70, 40, 8, me.c); txt(g, p.p, 75, y + 30, `13px ${PX}`, me.c2);
      txt(g, p.name, 124, y + 20, '800 19px Nunito, system-ui', '#fff', 'left'); txt(g, (p.perk ? '✦ ' + p.perk + (p.perk2 ? ' ✦ ' + p.perk2 : '') : POS[i][1]), 124, y + 42, '700 14px Nunito, system-ui', p.perk ? '#9cff3a' : '#9aa8a0', 'left');
      const old = (p.age || 24) >= 31; txt(g, `AGE ${p.age || '?'}${(p.rings || 0) ? '  💍' + p.rings : ''}`, 330, y + 20, `9px ${PX}`, old ? '#ff8a8a' : '#cfd8e0', 'left');
      txt(g, `LV ${p.lv || 0}`, 330, y + 40, `9px ${PX}`, (p.lv || 0) >= 10 ? '#ffd23f' : '#29e0ff', 'left'); rr(g, 380, y + 36, 70, 8, 4, '#0b1a10'); rr(g, 380, y + 36, (p.lv || 0) >= 10 ? 70 : 70 * Math.min(1, (p.xp || 0) / XPN(p.lv || 0)), 8, 4, (p.lv || 0) >= 10 ? '#ffd23f' : '#29e0ff');
      txt(g, '★'.repeat(p.st) + '☆'.repeat(5 - p.st), 525, y + 30, '20px system-ui', '#ffd23f');
      const max = p.st >= 5, can = !max && F.credits >= p.st + 1;
      rr(g, b.x, b.y + (hover === b ? 2 : 0), b.w, b.h, 8, max ? '#2a3a2e' : can ? '#3ddc84' : '#3a4a3e'); txt(g, max ? 'MAXED' : `+1 ★  for ${p.st + 1} 🪙`, b.x + b.w / 2, b.y + 23 + (hover === b ? 2 : 0), '900 16px Nunito, system-ui', can ? '#0b2a16' : '#9aa8a0');
    });
    if (hubTab === 'fac') { txt(g, 'Team-wide upgrades. They help every player, every game.', 40, 160, BODY, '#9aa8a0', 'left'); FAC.forEach((f, i) => {
      const y = 186 + i * 100, l = ((F.fac || {})[f.k]) || 0, b = { x: 600, y: y + 22, w: 150, h: 48 }; BTN['fac' + i] = b;
      rr(g, 30, y, 740, 90, 12, i % 2 ? '#14261a' : '#172c1e'); txt(g, ['🏃', '🏋', '🎬', '🎉'][i], 70, y + 45, '34px system-ui', '#fff');
      txt(g, f.n, 110, y + 30, '900 22px Nunito, system-ui', '#fff', 'left'); txt(g, l ? f.d(l) : f.d(1), 110, y + 60, '700 15px Nunito, system-ui', l ? '#9cff3a' : '#9aa8a0', 'left');
      for (let k = 0; k < 3; k++) rr(g, 470 + k * 34, y + 36, 26, 18, 4, k < l ? '#ffd23f' : '#2a3a2e');
      const can = l < 3 && F.credits >= facCost(l); rr(g, b.x, b.y + (hover === b ? 2 : 0), b.w, b.h, 8, l >= 3 ? '#2a3a2e' : can ? '#3ddc84' : '#3a4a3e'); txt(g, l >= 3 ? 'BUILT' : `Build for ${facCost(l)} 🪙`, b.x + b.w / 2, b.y + 25 + (hover === b ? 2 : 0), '900 16px Nunito, system-ui', can ? '#0b2a16' : '#9aa8a0');
    }); }
    for (let i = 0; i < 3; i++) BTN['pk' + i] = null; for (let i = 0; i < 6; i++) { BTN['ls' + i] = null; BTN['lr' + i] = null; }
    if (hubTab === 'recruit') drawRecruitTab(g);
    if (hubTab === 'honor') {
      const T = tot(F), ring = F.ring || [], bn = F.banners || [], RC = F.recs || {};
      txt(g, `🏆 ${F.titles || 0} TITLE${(F.titles || 0) === 1 ? '' : 'S'}   ALL-TIME ${T.w}-${T.g - T.w}   ${T.td} TDS`, 40, 158, `11px ${PX}`, '#ffd23f', 'left');
      // championship banners, coloured by league
      if (!bn.length) txt(g, 'Win the Pocket Bowl to hang a banner here.', 40, 196, '700 15px Nunito, system-ui', '#7a8a80', 'left');
      bn.slice(-14).forEach((x, i) => { const bx = 40 + i * 52, c = LEAGUES[x.lg][1]; g.fillStyle = c; g.beginPath(); g.moveTo(bx, 172); g.lineTo(bx + 44, 172); g.lineTo(bx + 44, 214); g.lineTo(bx + 22, 226); g.lineTo(bx, 214); g.closePath(); g.fill(); txt(g, 'S' + x.s, bx + 22, 190, `9px ${PX}`, '#141414'); txt(g, '🏆', bx + 22, 208, '13px system-ui', '#141414'); });
      // team records
      rr(g, 30, 240, 360, 350, 12, '#14261a', 'rgba(255,255,255,.1)'); txt(g, '📜 TEAM RECORDS', 46, 264, `10px ${PX}`, '#9cff3a', 'left');
      REC.forEach(([k, n, u], i) => { const r = RC[k], y = 296 + i * 48; txt(g, n, 46, y, '700 14px Nunito, system-ui', '#cfd8e0', 'left'); txt(g, r ? `${r.v}${u}` : '-', 374, y + 20, `13px ${PX}`, r ? '#fff' : '#5a6a5e', 'right'); if (r) txt(g, `season ${r.s}`, 46, y + 20, '700 12px Nunito, system-ui', '#7a8a80', 'left'); });
      // ring of honor
      rr(g, 400, 240, 370, 350, 12, '#14261a', 'rgba(255,255,255,.1)'); txt(g, '🏟 RING OF HONOR', 416, 264, `10px ${PX}`, '#ffd23f', 'left');
      if (!ring.length) { g.font = '700 14px Nunito, system-ui'; txt(g, 'Retired stars, ring winners, level 5+', 585, 380, '700 14px Nunito, system-ui', '#7a8a80'); txt(g, 'and long-timers get their number here.', 585, 402, '700 14px Nunito, system-ui', '#7a8a80'); }
      ring.slice(0, 7).forEach((h, i) => { const y = 280 + i * 44; rr(g, 412, y, 44, 34, 6, me.c); txt(g, String(h.num), 434, y + 18, `12px ${PX}`, me.c2);
        txt(g, `${h.name} · ${h.p}`, 466, y + 9, '900 14px Nunito, system-ui', '#fff', 'left'); txt(g, `${h.yrs} season${h.yrs === 1 ? '' : 's'} · ${'★'.repeat(h.best)}${h.rings ? ' · 💍' + h.rings : ''}${h.yds ? ' · ' + h.yds + ' yds' : ''}`, 466, y + 27, '700 12px Nunito, system-ui', '#cfd8e0', 'left'); });
      if (ring.length > 7) txt(g, `+${ring.length - 7} more legends`, 585, 582, '700 12px Nunito, system-ui', '#7a8a80');
    }
    for (let i = 0; i < 14; i++) BTN['gr' + i] = null;
    if (hubTab === 'gear') {
      txt(g, 'Unlock gear by playing. Tap one you have unlocked to use it.', 40, 158, BODY, '#9aa8a0', 'left'); let n = 0;
      Object.keys(GEAR).forEach((k, row) => { const y0 = 186 + row * 140; txt(g, GEARN[k], 40, y0, `10px ${PX}`, '#ffd23f', 'left');
        GEAR[k].forEach(([id, nm, need, ok], i) => { const b = { x: 30 + i * 148, y: y0 + 14, w: 140, h: 104 }, has = ok(F), on = gearOn(k) === id; BTN['gr' + n] = has ? b : null; b.k = k; b.id = id; n++;
          rr(g, b.x, b.y - (hover === b ? 2 : 0), b.w, b.h, 12, on ? '#2a4a1e' : has ? '#1a3322' : '#121a14', on ? '#9cff3a' : has ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.06)', on ? 3 : 2);
          const sw = k === 'field' ? (FIELDC[id] || ['#2f8a3e'])[0] : k === 'trail' ? ({ none: '#3a4a3e', fire: '#ff6a1a', ice: '#29e0ff', comet: '#c58cff', rainbow: '#ff5fa2' })[id] : ({ confetti: '#ffd23f', fireworks: '#ff5a4a', coins: '#ffb02e', lightning: '#bff8ff' })[id];
          rr(g, b.x + 10, b.y + 10, b.w - 20, 30, 6, has ? sw : '#1e2a22'); if (!has) txt(g, '🔒', b.x + b.w / 2, b.y + 26, '16px system-ui', '#fff');
          txt(g, nm, b.x + b.w / 2, b.y + 58, '900 14px Nunito, system-ui', has ? '#fff' : '#6a7a70');
          if (on) txt(g, 'IN USE', b.x + b.w / 2, b.y + 84, `9px ${PX}`, '#9cff3a'); else if (!has) { g.font = '700 11px Nunito, system-ui'; const words = need.split(' '); let l1 = '', l2 = ''; for (const w of words) { if (g.measureText(l1 + ' ' + w).width < 124 && !l2) l1 = l1 ? l1 + ' ' + w : w; else l2 = l2 ? l2 + ' ' + w : w; } txt(g, l1, b.x + b.w / 2, b.y + 78, '700 11px Nunito, system-ui', '#7a8a80'); txt(g, l2, b.x + b.w / 2, b.y + 92, '700 11px Nunito, system-ui', '#7a8a80'); }
          else txt(g, 'tap to use', b.x + b.w / 2, b.y + 84, '700 12px Nunito, system-ui', '#9aa8a0');
        }); });
    }
    if (hubTab === 'practice') {
      const done = F.practiced === weekKey(); txt(g, done ? 'Practised this week. Try the daily play, then go win!' : 'One practice a week: credits, and a good one fires the team up.', 40, 160, BODY, done ? '#9cff3a' : '#9aa8a0', 'left');
      const D = dailyOf(), dd = dailyDone(F), st = (F.daily && F.daily.day >= dayNo() - 1) ? F.daily.streak : 0, db = { x: 40 + 2 * 245, y: 190, w: 230, h: 300 }; BTN.prDaily = dd ? null : db; const dh = hover === db;
      rr(g, db.x, db.y + (dh ? -3 : 0), db.w, db.h, 16, dd ? '#14261a' : dh ? '#24442e' : '#1a3322', dd ? 'rgba(255,255,255,.1)' : '#29e0ff');
      txt(g, '📅 DAILY PLAY', db.x + db.w / 2, db.y + 40, `12px ${PX}`, dd ? '#5a6a5e' : '#29e0ff'); txt(g, `🔥 ${st} day streak`, db.x + db.w / 2, db.y + 70, '900 16px Nunito, system-ui', st ? '#ffb02e' : '#7a8a80');
      g.font = '700 16px Nunito, system-ui'; { let line = '', yy = db.y + 112; for (const w of D.t.split(' ')) { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > 196) { txt(g, line, db.x + db.w / 2, yy, '700 16px Nunito, system-ui', dd ? '#5a6a5e' : '#e8f0e8'); line = w; yy += 22; } else line = tt; } txt(g, line, db.x + db.w / 2, yy, '700 16px Nunito, system-ui', dd ? '#5a6a5e' : '#e8f0e8'); }
      txt(g, `Day ${dd ? (st % 7 || 7) : (st % 7) + 1} of 7 · day 7 = FREE ELITE PACK`, db.x + db.w / 2, db.y + 196, '800 12px Nunito, system-ui', '#ffd23f');
      if (dd) txt(g, F.daily.won ? 'DONE ✓  Back tomorrow' : 'Tried today. Back tomorrow', db.x + db.w / 2, db.y + 246, '900 15px Nunito, system-ui', F.daily.won ? '#9cff3a' : '#cfd8e0'); else { rr(g, db.x + 25, db.y + 220, 180, 50, 10, '#29e0ff'); txt(g, 'PLAY', db.x + 115, db.y + 246, `14px ${PX}`, '#141414'); }
      [['prKick', '🦶 KICKING DRILL', 'Three field goals: 30, 40 and 50 yards. A credit for every one that goes through.'], ['prJuke', '💨 JUKE DRILL', 'Three runs from your own 20 against the full defense. A credit for every 25 yards.']].forEach(([k, n, dsc], i) => {
        const b = { x: 40 + i * 245, y: 190, w: 230, h: 300 }; BTN[k] = done ? null : b; const hv = hover === b;
        rr(g, b.x, b.y + (hv ? -3 : 0), b.w, b.h, 16, done ? '#14261a' : hv ? '#24442e' : '#1a3322', done ? 'rgba(255,255,255,.1)' : '#ffd23f');
        txt(g, n, b.x + b.w / 2, b.y + 60, `14px ${PX}`, done ? '#5a6a5e' : '#ffd23f'); g.font = '700 17px Nunito, system-ui'; g.fillStyle = done ? '#5a6a5e' : '#e8f0e8'; g.textAlign = 'center';
        let line = '', yy = b.y + 120; for (const w of dsc.split(' ')) { const tt = line ? line + ' ' + w : w; if (g.measureText(tt).width > 196) { g.fillText(line, b.x + b.w / 2, yy); line = w; yy += 24; } else line = tt; } g.fillText(line, b.x + b.w / 2, yy);
        if (!done) { rr(g, b.x + 25, b.y + 220, 180, 50, 10, '#ffd23f'); txt(g, 'START', b.x + 115, b.y + 246, `14px ${PX}`, '#141414'); }
      });
    }
    // next game
    const op = oppTeam(), opr = F.opp[S.oppI] || 2;
    rr(g, 800, 104, 450, 440, 14, '#14141c', 'rgba(255,255,255,.12)');
    txt(g, F.playoff ? (F.playoff === 1 ? 'SEMIFINAL' : 'POCKET BOWL FINAL') : 'NEXT GAME', 1025, 134, `14px ${PX}`, '#ffd23f');
    if (!F.picked && F.week === 0 && F.season === 1) { rr(g, BTN.prev.x, BTN.prev.y, 52, 52, 10, '#2a2a34'); txt(g, '◀', BTN.prev.x + 26, BTN.prev.y + 27, '24px system-ui', '#fff'); rr(g, BTN.next.x, BTN.next.y, 52, 52, 10, '#2a2a34'); txt(g, '▶', BTN.next.x + 26, BTN.next.y + 27, '24px system-ui', '#fff'); txt(g, 'pick your team', 1025, 160, BODY, '#9aa8a0'); }
    rr(g, 845, 180, 160, 160, 16, me.c); txt(g, me.ab, 925, 260, `30px ${PX}`, me.c2);
    txt(g, 'VS', 1025, 260, `20px ${PX}`, '#fff');
    rr(g, 1045, 180, 160, 160, 16, op.c); txt(g, op.ab, 1125, 260, `30px ${PX}`, op.c2);
    txt(g, `${op.city} ${op.nick}`, 1125, 362, '800 18px Nunito, system-ui', '#fff'); txt(g, '★'.repeat(Math.min(5, Math.round(opr))) + '☆'.repeat(Math.max(0, 5 - Math.round(opr))) + (opr > 5.4 ? ' +' + Math.round((opr - 5) * 10) / 10 : ''), 1125, 388, '20px system-ui', opr > 5.4 ? '#ff5a4a' : op.c);
    txt(g, `${me.city} ${me.nick}`, 925, 362, '800 18px Nunito, system-ui', '#fff');
    const rr2 = F.rec[S.oppI], rv = S.oppI === F.rival; if (rv) { rr(g, 1060, 146, 130, 26, 8, '#ff5a4a'); txt(g, '⚔ RIVAL', 1125, 160, `10px ${PX}`, '#fff'); }
    if (!F.playoff) txt(g, rv ? `Rivalry: you ${F.rivalRec.w}-${F.rivalRec.l} · win for +3 🪙` : `Their record: ${rr2.w}-${rr2.l}`, 1025, 410, BODY, rv ? '#ff8a8a' : '#9aa8a0');
    txt(g, '🎯 Weekly goal: ' + ((GOALS.find(x => x[0] === F.goal) || [, ''])[1]) + '  (+2 🪙)', 1025, 436, '800 15px Nunito, system-ui', '#9cff3a'); txt(g, '📰 ' + F.news, 1025, 462, '700 15px Nunito, system-ui', '#cfd8e0'); txt(g, 'Forecast: ' + WXN[wxNow()], 1025, 490, '800 15px Nunito, system-ui', '#ffd23f');
    btn(g, BTN.play, 'PLAY', '#ffd23f', '#141414', 'Kick off');
    // standings
    if (!F.playoff) { const sd = standings().slice(0, 8); txt(g, 'STANDINGS', 40, 618, `11px ${PX}`, '#ffd23f', 'left'); sd.forEach((x, i) => { const cx = 40 + (i % 4) * 190, cy = 646 + Math.floor(i / 4) * 30; txt(g, `${i + 1}. ${x.t.ab} ${x.w}-${x.l}${x.t.i === F.rival ? ' ⚔' : ''}`, cx, cy, `11px ${PX}`, x.t.i === F.team ? '#ffd23f' : x.t.i === F.rival ? '#ff8a8a' : i < 4 ? '#e8e8e8' : '#7a8a80', 'left'); }); txt(g, 'Top 4 make the playoffs', 800, 690, '700 14px Nunito, system-ui', '#7a8a80', 'left'); }
    if (msg) { rr(g, 340, 560, 440, 44, 10, 'rgba(8,8,12,.92)'); txt(g, msg.t, 560, 582, '800 18px Nunito, system-ui', msg.c); }
    if (F.offs) {
      g.fillStyle = 'rgba(0,0,0,.78)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); const L = F.offs.slice(0, 10), h = 150 + L.length * 32;
      rr(g, 240, 360 - h / 2, 800, h, 16, '#14141c', '#ffd23f'); txt(g, `OFFSEASON · SEASON ${F.season}`, 640, 360 - h / 2 + 40, `18px ${PX}`, '#ffd23f');
      txt(g, LEAGUES[lg(F)][0], 640, 360 - h / 2 + 70, `11px ${PX}`, LEAGUES[lg(F)][1]);
      L.forEach(([t0, c0], i) => txt(g, t0, 640, 360 - h / 2 + 104 + i * 32, '800 18px Nunito, system-ui', c0));
      BTN.offok = { x: 540, y: 360 + h / 2 - 66, w: 200, h: 50 }; btn(g, BTN.offok, 'OK', '#ffd23f');
    } else BTN.offok = null;
  }
  function drawResult(g) {
    const c = endCard, me = myTeam(), op = TEAMS[c.opp], v = K.view;
    g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    rr(g, 290, 110, 700, 480, 18, '#14141c', c.win ? '#3ddc84' : '#ff6a6a');
    txt(g, c.win ? 'VICTORY!' : 'DEFEAT', 640, 168, `40px ${PX}`, c.win ? '#3ddc84' : '#ff6a6a');
    txt(g, `${me.ab}  ${c.us}  -  ${c.them}  ${op.ab}`, 640, 236, `28px ${PX}`, '#fff');
    const s = c.stats; [['Passing yards', s.pass], ['Rushing yards', s.rush], ['Touchdowns', s.td], ['Interceptions thrown', s.int], ['Ankles broken', s.ankles || 0], ['Missed tackles forced', s.whiffs || 0]].forEach(([k, n], i) => { txt(g, k, 440, 276 + i * 28, '700 19px Nunito, system-ui', '#cfd8e0', 'left'); txt(g, String(n), 840, 276 + i * 28, `15px ${PX}`, '#fff', 'right'); });
    const ds = c.dstats; if (ds && (ds.tk || ds.sack || ds.int || ds.pbu)) txt(g, `YOUR DEFENSE: ${ds.tk} tackles · ${ds.sack} sacks · ${ds.int} picks · ${ds.pbu} pass breakups`, 640, 440, '800 15px Nunito, system-ui', '#29e0ff');
    if (c.best) { txt(g, 'PLAY OF THE GAME', 640, 462, `10px ${PX}`, '#9cff3a'); txt(g, c.best.text, 640, 484, '800 18px Nunito, system-ui', '#fff'); }
    if (c.goalT) txt(g, `Weekly goal: ${c.goalT}  ${c.goal ? '✓ +2' : '✗'}`, 640, 418, '800 15px Nunito, system-ui', c.goal ? '#9cff3a' : '#9aa8a0');
    txt(g, `+${c.earn} coaching credits${lg(S.F) ? ' (league pay ×' + payX(S.F) + ')' : ''}`, 640, 506, `14px ${PX}`, '#ffd23f');
    const ex = (c.recs || []).concat(c.riv ? [c.riv === 'win' ? '⚔ You beat your rival! +3 credits' : '⚔ Your rival beat you. They are getting tougher...'] : []);
    if (ex.length) txt(g, ex[0] + (ex.length > 1 ? '   ' + ex[1] : ''), 640, 584, '800 14px Nunito, system-ui', ex[0].startsWith('⚔ Your') ? '#ff8a8a' : '#ffd23f');
    if (c.lvl && c.lvl.length) { txt(g, '⬆ ' + c.lvl[0] + (c.lvl.length > 1 ? `  (+${c.lvl.length - 1} more)` : ''), 640, 540, '800 16px Nunito, system-ui', '#29e0ff'); if (c.lvl.length > 1) txt(g, '⬆ ' + c.lvl[1], 640, 562, '800 16px Nunito, system-ui', '#29e0ff'); }
    btn(g, BTN.cont, 'CONTINUE', '#ffd23f');
  }

  /* ---------- recruiting: open packs, sign new players ---------- */
  const RPOS = ['QB', 'RB', 'WR', 'WR', 'OL', 'DEF', 'K'];
  const PERKS = { QB: ['Cannon Arm', 'Pocket Poise'], RB: ['Bulldozer', 'Jet Feet'], WR: ['Sure Hands', 'Burner'], OL: ['Brick Wall', 'Mauler'], DEF: ['Ballhawk', 'Heat Seeker'], K: ['Ice Veins', 'Big Leg'] };
  const RAR = st => st >= 5 ? ['LEGEND', '#c58cff'] : st >= 4 ? ['GOLD', '#ffd23f'] : st >= 3 ? ['SILVER', '#cfd8e0'] : ['BRONZE', '#d0905a'];
  const PACKS = [
    { k: 'free', n: 'WEEKLY PACK', cost: 0, odds: [.5, .32, .14, .04], sub: 'Free once a week' },
    { k: 'std', n: 'RECRUIT PACK', cost: 4, odds: [.45, .35, .16, .04], sub: '2★ to 5★' },
    { k: 'elite', n: 'ELITE PACK', cost: 9, odds: [0, .55, .35, .10], sub: '3★ or better' },
  ];
  let pack = null;   // { r, t, kind }
  function rollRecruit(P0) {
    let x = R(), st = 2; for (let i = 0; i < 4; i++) { if (x < P0.odds[i]) { st = 2 + i; break; } x -= P0.odds[i]; }
    const pos = pick(RPOS), perk = st >= 4 || R() < .45 ? pick(PERKS[pos]) : null;
    return { p: pos, name: pname(), st, perk, num: 1 + Math.floor(R() * 98), age: 21 + Math.floor(R() * 5) };
  }
  function openPack(i) {
    const F = S.F, P0 = PACKS[i]; F.locker = F.locker || [];
    if (P0.k === 'free' && F.freePack === weekKey()) return say('Your weekly pack is open. Next one after the game!', 1.6, '#ff8a8a');
    const tok = P0.k === 'elite' && (F.eliteTok || 0) > 0;
    if (!tok && F.credits < P0.cost) { K.sfx(160, .15, 'square', .06); return say(`Need ${P0.cost} credits`, 1.2, '#ff8a8a'); }
    if (tok) F.eliteTok--; else F.credits -= P0.cost; if (P0.k === 'free') F.freePack = weekKey();
    pack = { r: rollRecruit(P0), t: 0, kind: P0.k }; mode = 'pack'; K.persist(); K.sfx(200, .5, 'sawtooth', .04, 500);
  }
  // where a recruit would go: his position (the weaker of the two receivers)
  function slotFor(r) { const F = S.F; if (r.p === 'WR') { const a = F.roster[2], b = F.roster[3]; return a.st + (a.perk ? .5 : 0) <= b.st + (b.perk ? .5 : 0) ? 2 : 3; } return POS.findIndex(x => x[0] === r.p); }
  function signRecruit(r) {
    const F = S.F, i = slotFor(r), old = F.roster[i]; F.roster[i] = { p: POS[i][0], name: r.name, st: r.st, perk: r.perk, num: r.num, age: r.age || 23, lv: 0, xp: 0 };
    F.locker = (F.locker || []).filter(x => x !== r); K.chime(659, [0, 4, 7, 12]); K.persist(); say(`${r.name} signs! ${old.name} heads out.`, 2, '#9cff3a');
  }
  function packAction(k) {
    const r = pack.r, F = S.F;
    if (k === 'sign') signRecruit(r);
    else if (k === 'keep') { F.locker = F.locker || []; if (F.locker.length >= 6) return say('Locker full: sign or release someone first', 1.6, '#ff8a8a'); F.locker.push(r); say(`${r.name} waits in the locker room`, 1.6, '#cfd8e0'); }
    else { F.credits += 1; say(`Released ${r.name}: +1 credit`, 1.4, '#ffd23f'); }
    pack = null; mode = 'hub'; hubTab = 'recruit'; K.persist();
  }
  function recruitCard(g, r, x, y, sc = 1, glow = 0) {
    const [rn, rc] = RAR(r.st), me = myTeam(), w = 230, h = 320;
    g.save(); g.translate(x, y); g.scale(sc, sc);
    if (glow) { g.shadowColor = rc; g.shadowBlur = 40 * glow; }
    const fr = r.st >= 5 ? `hsl(${(anim * 120) % 360},90%,70%)` : rc; rr(g, -w / 2, -h / 2, w, h, 16, fr); g.shadowBlur = 0;
    rr(g, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 12, '#10141c');
    g.fillStyle = me.c + '44'; g.fillRect(-w / 2 + 8, -h / 2 + 40, w - 16, 150);
    g.save(); g.imageSmoothingEnabled = false; g.drawImage(sprite(me.c, me.c2, r.num, 0, r.num % 5, 1, r.st >= 4 ? 'up' : ''), -SW * 3, -h / 2 + 52, SW * 6, SH * 6 * .85); g.restore();
    txt(g, rn, 0, -h / 2 + 24, `12px ${PX}`, rc); rr(g, -w / 2 + 14, -h / 2 + 14, 44, 22, 5, rc); txt(g, r.p, -w / 2 + 36, -h / 2 + 26, `9px ${PX}`, '#141414');
    txt(g, '#' + r.num, w / 2 - 30, -h / 2 + 26, `10px ${PX}`, '#fff');
    txt(g, r.name, 0, 40, '900 20px Nunito, system-ui', '#fff'); txt(g, '★'.repeat(r.st) + '☆'.repeat(5 - r.st), 0, 70, '24px system-ui', '#ffd23f');
    txt(g, r.perk ? `✦ ${r.perk}: +½★` : 'No perk', 0, 104, '800 15px Nunito, system-ui', r.perk ? '#9cff3a' : '#6a7a70');
    g.restore();
  }
  function drawPackOpen(g) {
    const v = K.view, P0 = pack, e = P0.t, r = P0.r, [rn, rc] = RAR(r.st), flip = 1.1;
    g.fillStyle = 'rgba(0,0,0,.82)'; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    g.save(); g.translate(640, 330); g.rotate(anim * .4); for (let i = 0; i < 18; i++) { g.rotate(Math.PI * 2 / 18); g.fillStyle = e > flip ? rc + '22' : 'rgba(255,255,255,.04)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-30, -700); g.lineTo(30, -700); g.fill(); } g.restore();
    if (e < flip) {   // the sealed pack shakes, harder for rarer players
      const sh = Math.sin(e * 40) * e * (2 + r.st); g.save(); g.translate(640 + sh, 330); g.rotate(sh * .01);
      rr(g, -115, -160, 230, 320, 16, P0.kind === 'elite' ? '#ffd23f' : P0.kind === 'free' ? '#3ddc84' : '#29a8ff'); rr(g, -105, -150, 210, 300, 12, '#14141c');
      txt(g, 'POCKET', 0, -40, `22px ${PX}`, '#ffd23f'); txt(g, 'BOWL', 0, -6, `22px ${PX}`, '#ffd23f'); txt(g, PACKS.find(p => p.k === P0.kind).n, 0, 60, `11px ${PX}`, '#cfd8e0'); txt(g, 'tap to open', 0, 120, '700 15px Nunito, system-ui', '#7a8aa0');
      g.restore(); txt(g, 'RECRUITING', 640, 90, `24px ${PX}`, '#fff'); return;
    }
    const k = Math.min(1, (e - flip) / .25); if (e - flip < .15) { g.fillStyle = `rgba(255,255,255,${.8 - (e - flip) * 5})`; g.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0); }
    recruitCard(g, r, 640, 330, .6 + .4 * k, 1);
    txt(g, r.st >= 5 ? 'LEGEND SIGNING!' : r.st >= 4 ? 'GOLD PROSPECT!' : 'NEW RECRUIT', 640, 90, `24px ${PX}`, rc);
    const F = S.F, cur = F.roster[slotFor(r)], better = r.st + (r.perk ? .5 : 0) > cur.st + (cur.perk ? .5 : 0);
    txt(g, `Your ${POS[slotFor(r)][0]}: ${cur.name} ${'★'.repeat(cur.st)}${cur.perk ? ' ✦' : ''}  ${better ? '→ an upgrade!' : '→ not an upgrade'}`, 640, 520, '800 17px Nunito, system-ui', better ? '#9cff3a' : '#9aa8a0');
    if (e > flip + .3) { BTN.psign = { x: 330, y: 560, w: 200, h: 62 }; BTN.pkeep = { x: 545, y: 560, w: 190, h: 62 }; BTN.prel = { x: 750, y: 560, w: 200, h: 62 };
      btn(g, BTN.psign, 'SIGN', better ? '#3ddc84' : '#ffd23f', '#141414', `Replaces ${cur.name.split(' ')[1]}`); btn(g, BTN.pkeep, 'KEEP', '#cfd8e0', '#141414', 'To the locker'); btn(g, BTN.prel, 'RELEASE', '#3a3a48', '#cfd8e0', '+1 credit'); }
  }
  function drawRecruitTab(g) {
    const F = S.F; F.locker = F.locker || [];
    txt(g, 'Open packs for new players: sign them, keep them, or release for a credit.', 40, 158, BODY, '#9aa8a0', 'left');
    PACKS.forEach((P0, i) => {
      const b = { x: 40 + i * 245, y: 176, w: 230, h: 150 }, open = P0.k === 'free' && F.freePack === weekKey(), tok = P0.k === 'elite' && (F.eliteTok || 0) > 0, can = !open && (tok || F.credits >= P0.cost); BTN['pk' + i] = b; const hv = hover === b;
      const col = P0.k === 'elite' ? '#ffd23f' : P0.k === 'free' ? '#3ddc84' : '#29a8ff';
      rr(g, b.x, b.y - (hv ? 3 : 0), b.w, b.h, 14, can ? (hv ? '#24442e' : '#1a3322') : '#141e18', can ? col : 'rgba(255,255,255,.1)');
      txt(g, P0.n, b.x + b.w / 2, b.y + 34, `12px ${PX}`, can ? col : '#5a6a5e'); txt(g, P0.sub, b.x + b.w / 2, b.y + 66, '700 15px Nunito, system-ui', can ? '#e8f0e8' : '#5a6a5e');
      txt(g, open ? 'OPENED THIS WEEK' : tok ? `FREE ×${F.eliteTok}` : P0.cost ? `${P0.cost} 🪙` : 'FREE', b.x + b.w / 2, b.y + 112, `${open ? 10 : 16}px ${PX}`, can ? '#ffd23f' : '#5a6a5e');
    });
    txt(g, `LOCKER ROOM  ${F.locker.length}/6`, 40, 352, `11px ${PX}`, '#ffd23f', 'left');
    if (!F.locker.length) txt(g, 'Recruits you keep wait here until you sign them.', 40, 384, BODY, '#5a6a5e', 'left');
    F.locker.forEach((r, i) => {
      const x = 40 + (i % 3) * 245, y = 370 + Math.floor(i / 3) * 112, [rn, rc] = RAR(r.st);
      rr(g, x, y, 230, 102, 10, '#14261a', rc); txt(g, `${r.p} · ${r.name}`, x + 12, y + 22, '900 16px Nunito, system-ui', '#fff', 'left'); txt(g, '★'.repeat(r.st) + (r.perk ? '  ✦ ' + r.perk : ''), x + 12, y + 46, '700 14px Nunito, system-ui', '#ffd23f', 'left');
      const bs = { x: x + 10, y: y + 62, w: 100, h: 32 }, br = { x: x + 120, y: y + 62, w: 100, h: 32 }; BTN['ls' + i] = bs; BTN['lr' + i] = br;
      rr(g, bs.x, bs.y, bs.w, bs.h, 7, hover === bs ? '#5aeaa0' : '#3ddc84'); txt(g, 'SIGN', bs.x + 50, bs.y + 17, `10px ${PX}`, '#0b2a16'); rr(g, br.x, br.y, br.w, br.h, 7, hover === br ? '#4a4a58' : '#3a3a48'); txt(g, 'RELEASE', br.x + 50, br.y + 17, `9px ${PX}`, '#cfd8e0');
    });
  }
  /* ---------- kit hooks ---------- */
  GAME.reset = () => {
    S = { F: K.bot ? tempF() : franchise() }; posed = false; ptr = null; keys = {}; msg = null; kick = null; oppAnim = null; endCard = null;
    if (S.F.playoff) S.oppI = standings().filter(x => x.t.i !== S.F.team)[S.F.playoff === 2 ? 0 : 2].t.i; else S.oppI = S.F.sched[S.F.week];
    mode = 'hub';
    if (K.bot) { startGame(); S.g.wx = pick(['night', 'night', 'snow', 'clear', 'rain', 'sunset']); const q = location.search; if (/def/.test(q) || (!/off/.test(q) && R() < .5)) startDefense(Math.round(rnd(20, 35))); }
  };
  // a defender planted to dive at the ball carrier (the moment to juke)
  const danger = () => !!(P && P.carrier && P.phase === 'live' && !P.carrier.dive && P.def.some(d => d.tk && !(d.stun > 0) && Math.hypot(d.x - P.carrier.x, d.y - P.carrier.y) < 3.6) && !(P.carrier.jcd > 0));
  GAME.update = dt => {
    if (flashT > 0) flashT = Math.max(0, flashT - dt * 3);
    if (mode === 'pack' && pack) { const was = pack.t; pack.t += dt; if (was < 1.1 && pack.t >= 1.1) { const st = pack.r.st; K.shake(st >= 4 ? 8 : 3); K.burst(640, 330, [RAR(st)[1], '#fff', myTeam().c], st >= 4 ? 90 : 40, st >= 4 ? 560 : 360); K.chime(st >= 5 ? 659 : st >= 4 ? 587 : 523, st >= 4 ? [0, 4, 7, 12, 16, 19] : [0, 4, 7]); } }
    anim += dt; let k = 1;
    if (slow) { k = slow.k; if ((slow.t -= dt) <= 0) slow = null; }
    else if (mode === 'field' && danger()) k = .6;   // time slows a touch while he winds up, so you can read it
    hype = Math.max(0, hype - dt * .22); if (tick) tick.k += dt;
    if (amb) amb.gn.gain.value += ((mode === 'hub' ? 0 : .03 + hype * .09) - amb.gn.gain.value) * Math.min(1, dt * 3);
    stepParts(dt * k); update(dt * k); stepPrints(dt * k); stepShow(dt);
    // the chain crew walks the sticks to the new spot
    const tgA = mode === 'def' && DF ? DF.ball : S.d ? S.d.ball : 0, tgB = mode === 'def' && DF ? DF.first : S.d ? S.d.first : 0; chain.a += (tgA - chain.a) * Math.min(1, dt * 3); chain.b += (tgB - chain.b) * Math.min(1, dt * 3);
  };
  const chain = { a: 25, b: 35 };
  GAME.draw = g => {
    if (mode === 'hub') return drawHub(g);
    if (mode === 'pack' && pack) { drawHub(g); return drawPackOpen(g); }
    drawField(g); if (mode === 'def' && Q) drawDef(g); else if (P) drawPlay(g); if (flashT > 0) { g.fillStyle = `rgba(255,255,240,${(flashT * .7).toFixed(2)})`; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 720); } if (S.g) drawWeather(g); if (slow) { g.fillStyle = `rgba(0,0,0,${.18 * Math.min(1, slow.t * 4)})`; g.fillRect(K.view.x0, 0, K.view.x1 - K.view.x0, 720); }
    scoreboard(g); drawTicker(g); if (mode === 'field' && P) fieldUI(g); if (mode === 'def' && Q) defUI(g);
    if (mode === 'kick') drawKick(g); if (mode === 'opp') drawOpp(g); if (mode === 'result') drawResult(g);
    drawShow(g);
    if (msg && (mode === 'field' || mode === 'def')) { const a = Math.min(1, msg.k * 6, (msg.d - msg.k) * 4); g.globalAlpha = Math.max(0, a); txt(g, msg.t, 640, 112, `18px ${PX}`, msg.c); g.globalAlpha = 1; }
  };
  const playerAt = (x, y) => P && P.off.slice(1, 4).find(p => Math.hypot(sx(p.x) - x, sy(p.y) - 20 - y) < 40);
  GAME.down = (x, y) => {
    K.audio && K.audio();
    if (mode === 'hub') {
      const F = S.F;
      if (F.offs) { if (hit(BTN.offok, x, y)) { F.offs = null; K.persist(); K.sfx(600, .05, 'square', .04); } return; }
      if (hit(BTN.play, x, y)) { F.picked = true; K.persist(); return startGame(); }
      if (!F.picked && F.week === 0 && F.season === 1 && (hit(BTN.prev, x, y) || hit(BTN.next, x, y))) { F.team = (F.team + (hit(BTN.next, x, y) ? 1 : 7)) % 8; newSeason(F); F.season = 1; S.oppI = F.sched[0]; K.sfx(600, .06, 'square', .05); return; }
      for (const k of ['roster', 'recruit', 'fac', 'practice', 'honor', 'gear']) if (hit(BTN['tab' + k], x, y)) { hubTab = k; K.sfx(600, .05, 'square', .04); return; }
      for (let i = 0; i < 3; i++) if (hit(BTN['pk' + i], x, y)) return openPack(i);
      for (let i = 0; i < 6; i++) { const r = (F.locker || [])[i]; if (!r) continue; if (hit(BTN['ls' + i], x, y)) return signRecruit(r); if (hit(BTN['lr' + i], x, y)) { F.locker.splice(i, 1); F.credits++; K.persist(); return say(`Released ${r.name}: +1 credit`, 1.4, '#ffd23f'); } }
      for (let i = 0; i < 7; i++) if (hit(BTN['up' + i], x, y)) return upgrade(i);
      for (let i = 0; i < 4; i++) if (hit(BTN['fac' + i], x, y)) return facBuy(i);
      if (hit(BTN.prDaily, x, y)) return startDaily();
      for (let i = 0; i < 14; i++) { const b = BTN['gr' + i]; if (b && hit(b, x, y)) { F.gear = F.gear || {}; F.gear[b.k] = b.id; K.persist(); K.sfx(700, .06, 'square', .05); return say('Equipped!', 1, '#9cff3a'); } }
      if (hit(BTN.prKick, x, y)) return startPractice('kick'); if (hit(BTN.prJuke, x, y)) return startPractice('juke');
      return;
    }
    if (mode === 'result') { if (hit(BTN.cont, x, y)) fromResult(); return; }
    if (mode === 'pack' && pack) { if (pack.t < 1.1) { pack.t = 1.1 - 1e-3; return; } if (pack.t < 1.4) return; if (hit(BTN.psign, x, y)) return packAction('sign'); if (hit(BTN.pkeep, x, y)) return packAction('keep'); if (hit(BTN.prel, x, y)) return packAction('rel'); return; }
    if (mode === 'kick') return kickNow();
    if (mode === 'opp' && oppAnim && oppAnim.choice) { if (hit(BTN.defplay, x, y)) return oppChoose(true); if (hit(BTN.defsim, x, y)) return oppChoose(false); return; }
    if (mode === 'def' && Q) {
      if (Q.phase !== 'over' && hit(BTN.dsim, x, y)) return simDefRest();
      if (Q.phase === 'call') { for (const k of ['blitz', 'cover', 'stop']) if (hit(BTN['d' + k], x, y)) return defSnap(k); }
      if (Q.phase === 'live') { if (hit(BTN.juke, x, y)) return defAction(); if (hit(BTN.dswap, x, y)) return switchMan(); }
      const tap = Q.def.find(d => !(d.stun > 0) && Math.hypot(sx(d.x) - x, sy(d.y) - 20 - y) < 30); if (tap && tap !== Q.me) { Q.me = tap; tap.held = 0; K.sfx(900, .04, 'square', .04); }
      if (Q.phase !== 'over') ptr = { x, y, def: true }; return;
    }
    if (mode !== 'field' || !P) return;
    if (P.phase === 'call') {
      if (S.d.down === 4 && !P.go4 && !isDaily()) { if (hit(BTN.punt, x, y)) return fourth('punt'); if (hit(BTN.fg, x, y) && fgRange()) return fourth('fg'); if (hit(BTN.go, x, y)) return fourthGo(); return; }
      if (hit(BTN.pass, x, y)) return snap('pass'); if (hit(BTN.run, x, y)) return snap('run'); return;
    }
    if (P.phase !== 'live') return;
    if (hit(BTN.juke, x, y) && jukeKind()) return juke();
    if (P.carrier) { ptr = { x, y, x0: x, y0: y, t: 0, steer: true, at: anim }; return; }
    if (P.play === 'pass' && !P.thrown) ptr = { x, y, x0: x, y0: y, aim: true, at: anim, tap: playerAt(x, y) };
  };
  // "go for it" on 4th down: swap the kicking buttons back for a play call
  function fourthGo() { P.go4 = true; K.sfx(600, .06, 'square', .05); }
  GAME.move = (x, y) => {
    if (ptr) { ptr.x = x; ptr.y = y; }
    hover = null;
    if (mode === 'hub') { for (const k of ['play', 'prev', 'next', 'up0', 'up1', 'up2', 'up3', 'up4', 'up5', 'up6', 'tabroster', 'tabrecruit', 'tabfac', 'tabpractice', 'tabhonor', 'tabgear', 'offok', 'prDaily', 'gr0', 'gr1', 'gr2', 'gr3', 'gr4', 'gr5', 'gr6', 'gr7', 'gr8', 'gr9', 'gr10', 'gr11', 'gr12', 'gr13', 'pk0', 'pk1', 'pk2', 'ls0', 'ls1', 'ls2', 'ls3', 'ls4', 'ls5', 'lr0', 'lr1', 'lr2', 'lr3', 'lr4', 'lr5', 'fac0', 'fac1', 'fac2', 'fac3', 'prKick', 'prJuke']) if (BTN[k] && hit(BTN[k], x, y)) hover = BTN[k]; }
    else if (mode === 'opp' && oppAnim && oppAnim.choice) { for (const k of ['defplay', 'defsim']) if (hit(BTN[k], x, y)) hover = BTN[k]; }
    else if (mode === 'def' && Q) { for (const k of Q.phase === 'call' ? ['dblitz', 'dcover', 'dstop'] : ['dswap', 'juke']) if (BTN[k] && hit(BTN[k], x, y)) hover = BTN[k]; }
    else if (mode === 'result') { if (hit(BTN.cont, x, y)) hover = BTN.cont; }
    else if (mode === 'pack') { for (const k of ['psign', 'pkeep', 'prel']) if (BTN[k] && hit(BTN[k], x, y)) hover = BTN[k]; }
    else if (P && P.phase === 'call') { for (const k of S.d.down === 4 && !P.go4 && !isDaily() ? ['punt', 'fg', 'go'] : ['pass', 'run']) if (hit(BTN[k], x, y)) hover = BTN[k]; }
    else if (P && P.phase === 'live' && !P.thrown) hover = playerAt(x, y) || null;
    const c = document.getElementById('cv'); if (c) c.style.cursor = hover ? 'pointer' : 'default';
  };
  GAME.up = (x, y) => {
    if (!ptr) return; const p = ptr; ptr = null;
    if (p.aim) { const moved = Math.hypot(p.x0 - x, p.y0 - y); if (moved < 18 && p.tap) return throwTo(p.tap); p.x = x; p.y = y; ptr = p; const t = aimTarget(); ptr = null; if (t) throwAt(t.x, t.y); }
    else if (p.steer && anim - p.at < .22 && Math.hypot(p.x0 - x, p.y0 - y) < 14) juke();
  };
  GAME.key = (c, d) => {
    if (c === 'ArrowUp' || c === 'KeyW') keys.up = d; if (c === 'ArrowDown' || c === 'KeyS') keys.down = d; if (c === 'ArrowLeft' || c === 'KeyA') keys.left = d; if (c === 'ArrowRight' || c === 'KeyD') keys.right = d;
    if (!d) return;
    if (mode === 'opp' && oppAnim && oppAnim.choice) { if (c === 'Space' || c === 'Enter') return oppChoose(true); if (c === 'KeyX') return oppChoose(false); return; }
    if (mode === 'def' && Q) {
      if (Q.phase === 'call') { const k = { Digit1: 'blitz', Digit2: 'cover', Digit3: 'stop', KeyB: 'blitz', KeyC: 'cover', KeyR: 'stop' }[c]; if (k) return defSnap(k); }
      if (Q.phase === 'live') { if (c === 'Space') return defAction(); if (c === 'KeyE' || c === 'Tab' || c === 'ShiftLeft' || c === 'ShiftRight') return switchMan(); }
      if (c === 'KeyX' && Q.phase !== 'over') return simDefRest(); return;
    }
    if (mode === 'kick' && (c === 'Space' || c === 'Enter')) return kickNow();
    if (mode === 'result' && (c === 'Space' || c === 'Enter')) return fromResult();
    if (mode === 'pack' && pack && (c === 'Space' || c === 'Enter')) { if (pack.t < 1.1) pack.t = 1.1 - 1e-3; return; }
    if (mode === 'hub' && (c === 'Space' || c === 'Enter')) { if (S.F.offs) { S.F.offs = null; K.persist(); return; } S.F.picked = true; return startGame(); }
    if (mode !== 'field' || !P) return;
    if (P.phase === 'call') { if (S.d.down === 4 && !P.go4 && !isDaily()) { if (c === 'KeyP') fourth('punt'); if (c === 'KeyF' && fgRange()) fourth('fg'); if (c === 'KeyG') fourthGo(); return; } if (c === 'Space' || c === 'Enter' || c === 'KeyQ') snap('pass'); if (c === 'KeyE') snap('run'); return; }
    if (P.phase === 'live') { if (c === 'Space') juke(); const i = { Digit1: 1, Digit2: 2, Digit3: 3 }[c]; if (i && P.play === 'pass' && !P.thrown) throwTo(P.off[i]); }
  };
  GAME.bot = dt => {
    if ((botT -= dt) > 0) return; botT = P && P.carrier && mode === 'field' ? .07 : .25;
    if (mode === 'hub') return startGame();
    if (mode === 'result') return fromResult();
    if (mode === 'kick') { if (kick && !kick.done && Math.abs(kick.n - kick.c) < kick.w * .3) kickNow(); botT = .02; return; }
    if (mode === 'opp' && oppAnim && oppAnim.choice) return oppChoose(R() < .55);
    if (mode === 'def' && Q) { if (Q.phase === 'call') defSnap(pick(['blitz', 'cover', 'stop'])); return; }
    if (mode !== 'field' || !P) return;
    if (P.phase === 'call') { if (S.d.down === 4 && !P.go4 && !isDaily()) { if (fgRange()) fourth('fg'); else if (S.d.ball < 50) fourth('punt'); else fourthGo(); return; } snap(R() < .65 ? 'pass' : 'run'); return; }
    if (P.phase !== 'live') return;
    const jk = jukeKind();
    if (jk === 'SPIN OUT' || jk === 'LEAP' || jk === 'DIVE' || (jk === 'PUMP FAKE' && P.t > .7 && R() < .15)) return juke();
    if (P.play === 'pass' && !P.thrown && P.t > 1.1 + R() * .8) { const best = P.off.slice(1, 4).map(p => [p, near(P.def, p.x, p.y).d + (p.x - P.L) * .08]).sort((a, b) => b[1] - a[1])[0][0]; throwTo(best); return; }
    if (P.carrier) { const c = P.carrier, n = near(P.def.filter(d => !(d.stun > 0) && !d.blk), c.x + 2, c.y); keys.up = n.p && n.p.y > c.y && n.d < 7; keys.down = n.p && n.p.y <= c.y && n.d < 7; if (danger() && R() < .33) juke(); else if (!danger() && n.d < 1.2 && R() < .2) juke(); }
  };
  GAME.pose = () => {
    posed = true; S = { F: tempF() }; S.oppI = S.F.sched[0]; startGame(); S.g.us = 21; S.g.them = 17; S.g.wx = 'night'; hype = 1;
    S.d.ball = 78; S.d.first = 88; presnap(); P.phase = 'live'; P.play = 'pass'; P.thrown = true;
    const w = P.off[1]; w.x = 96; w.y = 18; w.vx = 6; P.off[2].x = 92; P.off[2].y = 40; P.off[3].x = 80; P.def[0].x = 97.5; P.def[0].y = 20; P.def[2].x = 94; P.def[2].y = 24; P.def[1].x = 93; P.def[1].y = 38;
    P.ball = { x0: 74, y0: 26, tx: 97, ty: 18, t: .8, T: 1 }; cam = 70;
  };
  GAME.test = { seasonOver: c => seasonOver(c, 'Test'), openPack: i => openPack(i), pack: () => pack, packAction: k => packAction(k), F: () => S.F, hub: t => { hubTab = t; }, def: () => ({ mode, DF, phase: Q && Q.phase, kind: Q && Q.kind, res: Q && Q.result && Q.result.text, them: S.g && S.g.them, us: S.g && S.g.us, ds: S.g && S.g.dstats }), defStart: st => startDefense(st), defSnap: k => defSnap(k), defAction: () => defAction(), switchMan: () => switchMan(), Q: () => Q, oppChoose: p => oppChoose(p), driveOver: (h, sp) => driveOver(h, sp), keys: () => keys, wx: w => { S.g.wx = w; }, danger: () => danger(), res: () => P && P.result && P.result.text, sim: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { GAME.bot(dt); GAME.update(dt); } }, st: () => ({ mode, phase: P && P.phase, d: S.d, g: S.g, F: { week: S.F.week, credits: S.F.credits, rec: S.F.rec[S.F.team] } }), start: startGame, snap, throwTo: i => throwTo(P.off[i]), juke, jukeKind, P: () => P, fourth, fourthGo, kickNow };
})();
