  /* ---------- 60 net: online play over the room relay ----------
     Each device simulates its own fighter and streams it twenty times a second; the rival is drawn a tenth of a second
     in the past, between two received snapshots, so it moves smoothly. The shooter decides hits against what they see
     and sends the damage; the victim applies it and reports its own death. The host runs the clock and calls rounds.
     Every message names the fighter it is about (f: its key); a hit also names its victim (v). */
  function net(m) { if (M && M.online && MP.online()) MP.send(m); }
  const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
  // every fighter this device runs (you, and the bots if you host) streams its state, tagged with whose it is
  function goneFor(f) {   // a dropped fighter who did not come back in time
    f.gone = true; f.alive = false; f.dc = 0; if (carries(f) && !M.planted) setCharge(null, f.x, f.z, true);
    if (M.fs.length <= 2 || !M.fs.some(q => q.team === f.team && !q.gone)) { M.wins[0] = Math.max(M.wins[0], M.wins[1] + 1); M.host = true; matchOver('left'); } else if (M.host) judge();
  }
  function netTick(dt) {
    if (!M.online) return;
    if (!M.over) for (const f of M.fs) if (f.dc && M.time - f.dc > DC_WAIT) goneFor(f);
    // who has loaded: each player says so until the host calls everyone in (or gives up waiting after 45 s)
    if (!M.allIn) {
      M.ldT = (M.ldT || 0) - dt; const mine = me();
      if (M.ldT <= 0 && (ready || failed)) { M.ldT = .5; mine.loaded = true; net({ t: 'ld', f: mine.key }); }
      if (M.host) { const humans = M.fs.filter(f => !f.isBot && !f.gone), all = humans.every(f => f.loaded || (f.dc && M.time - f.dc > 3));
        if ((all && mine.loaded) || M.time > 45) { M.allIn = true; M.t = Math.min(M.t, BUY_T + 2); net({ t: 'go' }); } }
    }
    // the more people, the fewer updates each sends (and the further back the rivals are drawn), so the relay keeps up
    const gap = .1; // 10 snapshots per second at every room size
    M.netDelay = .15; // a little extra interpolation buffer for the slower snapshots
    M.netT -= dt; if (M.netT > 0) return; M.netT = gap;
    M.fullT = (M.fullT || 0) - gap; const full = M.fullT <= 0; if (full) M.fullT = 1;   // the things that rarely change go once a second
    // a host running bots sends all its fighters in one message (up to eight fighters: far fewer messages through the relay)
    const out = [];
    for (const f of M.fs) if (!f.net && !f.gone) out.push({ t: 's', f: f.key, x: r2(f.x), y: r2(f.y), z: r2(f.z), yw: r3(f.yaw), pt: r3(f.pitch), vx: r2(f.vx), vz: r2(f.vz), cr: r2(f.crouch), sl: f.slot, g: f.guns[f.slot], hp: Math.ceil(f.hp), sh: f.sh,
      al: f.alive ? 1 : 0, sc: f.scoped, pl: f.plant > 0 ? Math.max(.01, r2(f.plant)) : 0, df: f.defuse > 0 ? Math.max(.01, r2(f.defuse)) : 0, st: f.step > 0 ? 1 : 0, rd: f.ready ? 1 : 0, ar: f.rdy || undefined, wd: f.ward > 0 ? 1 : undefined, ov: f.over > 0 ? 1 : undefined, sp: f.sprinting ? 1 : 0, sd: f.slide ? 1 : 0 });
    for (const q of out) { const f = M.byKey[q.f], sk = (f.skins && f.skins[f.guns[f.slot]]) || 0, key = f.op + '|' + q.g + '|' + sk;
      if (full || f._sent !== key) { q.op = f.op; q.rt = f.rating || 0; q.sk = sk; f._sent = key; } if (full) { q.dm = Math.round(f.stat.dmg); if (f === me()) q.cd = cardCode(); }
      const iv = f.credits + '|' + (f.guns[1] || '') + '|' + (f.guns[2] || '') + '|' + (f.smokes | 0) + '|' + (f.ab.q | 0) + '|' + (f.ab.c | 0);   // what they have and what they can spend: for their team's armory
      if (full || f._iv !== iv) { q.c = f.credits; q.g1 = f.guns[1] || ''; q.g2 = f.guns[2] || ''; q.sm = f.smokes | 0; q.aq = f.ab.q | 0; q.ac = f.ab.c | 0; f._iv = iv; } }
    const changed = [];
    for (const q of out) {
      for (const k of ['sc', 'pl', 'df', 'st', 'sp', 'sd']) if (!q[k]) delete q[k];
      const fighter = M.byKey[q.f], sig = JSON.stringify(q);
      if (full || fighter._netLast !== sig) { changed.push(q); fighter._netLast = sig; }
    }   // skip unchanged snapshots; full state still refreshes once a second
    if (changed.length === 1) net(changed[0]); else if (changed.length) net({ t: 'S', a: changed.map(q => { delete q.t; return q; }) });
  }
  function netMsg(m) {
    if (!M || !M.online || M.over) return;
    if (m.t === 'S') { if (Array.isArray(m.a)) for (const q of m.a) if (q && typeof q === 'object') netMsg(Object.assign(q, { t: 's', from: m.from })); return; }   // several fighters' snapshots in one
    switch (m.t) {   // the host's calls
      case 'live': if (!M.host) { M.allIn = true; M.phase = 'live'; M.t = roundT(); emit('live'); } return;
      case 'go': if (!M.host && !M.allIn) { M.allIn = true; M.t = Math.min(M.t, BUY_T + 2); } return;   // everyone has loaded: the match starts together
      case 'end': if (!M.host) endRound(m.wi ^ (M.flip || 0), m.why); return;
      case 'rs': if (!M.host) startRound(m.n); return;
      case 'over': if (!M.host) matchOver(); return;
    }
    if (m.t === 'mp-rejoin') { M.alias = M.alias || {}; const key = M.alias[String(m.old)] || String(m.old); M.alias[String(m.from)] = key; const R0 = M.byKey[key]; if (R0) R0.dc = 0; return; }   // back with a new room id: same fighter
    const F = M.byKey[String(m.f != null ? m.f : (M.alias && M.alias[String(m.from)]) || m.from)];
    if (!F || !F.net) return;   // about nobody here, or about a fighter this device runs itself
    if (F.dc) F.dc = 0;
    if (m.t === 'ld') { F.loaded = true; return; }
    if (m.t === 'gate') { const G = GATES[m.g | 0]; if (G && G.open !== !!m.o) toggleGate(m.g | 0, F, true); return; }   // someone used a gate's switch
    if (m.t === 'brk') { hitWall(m.b | 0, +m.d || 0, F, true); return; }   // someone shot a breakable wall
    switch (m.t) {
      case 's':
        { const sn = F.snaps || (F.snaps = []), q = { at: M.time, x: m.x, y: m.y, z: m.z, yw: m.yw, pt: m.pt, vx: m.vx, vz: m.vz }; if (sn.length && Math.hypot(sn[sn.length - 1].x - m.x, sn[sn.length - 1].z - m.z) > 6) sn.length = 0; if (sn.length && sn[sn.length - 1].at >= M.time) sn[sn.length - 1] = q; else sn.push(q); if (sn.length > 12) sn.shift(); }   // two in the same instant: keep the newer
        if (m.rt) F.rating = m.rt; if (m.cd) F.card = cardFrom(m.cd); if (m.dm != null) F.stat.dmg = +m.dm || 0; if (m.g && 'sk' in m) { F.skins = F.skins || {}; F.skins[m.g] = m.sk || null; } F.op = m.op || F.op; F.hp = m.hp; F.sh = m.sh; F.slot = m.sl; if (m.g) F.guns[m.sl] = m.g; F.crouch = m.cr; F.rdy = m.ar || null; F.wardV = !!m.wd; F.overV = !!m.ov; F.scoped = m.sc || 0; { const pl = +m.pl || 0, df = +m.df || 0; F.plant = pl > 0 ? (F.plant > 0 && Math.abs(F.plant - pl) < .5 ? F.plant : pl) : 0; F.defuse = df > 0 ? (F.defuse > 0 && Math.abs(F.defuse - df) < .5 ? F.defuse : df) : 0; }   // (kept running between messages by netFollow; a message only corrects it when it has drifted)
        F.ready = !!m.rd; F.sprinting = !!m.sp; if (m.sd && !F.slide) emit('slide', F); F.slide = m.sd ? { t: SLIDE_T } : null;
        if (m.c != null) { F.credits = +m.c || 0; F.guns[1] = GUNS[m.g1] ? m.g1 : null; F.guns[2] = GUNS[m.g2] ? m.g2 : 'pip'; F.smokes = m.sm | 0; F.ab.q = m.aq | 0; F.ab.c = m.ac | 0; }   // their credits and loadout
        if (m.st && !(F.step > 0)) emit('step', F); F.step = m.st ? .3 : 0;
        if (m.al && !F.alive && M.phase === 'buy' && !F.gone) F.alive = true;
        break;
      case 'sh': { const S = castShot(F, viewDir(m.a, m.b)), G = gun(F); F.kick = .08; F.cloak = 0; if (!(F.spray > .5)) F.sseed = Math.random() * TAU; F.spray = (F.spray || 0) + 1; F.sprayFrom = 0; F.fireT = Math.max(F.fireT || 0, -.02) + 60 / (G.rpm || 600); emit('shot', F, S, true); break; }
      case 'kn': F.swing = { t: 0, heavy: !!m.h, side: 1 }; emit('melee', F, !!m.h, null); break;
      case 'hit': { const V = M.byKey[String(m.v)]; if (V && !V.net) applyDamage(V, m.d, F, !!m.h, m.w, !!m.l); break; }
      case 'dead': {
        if (!F.alive) break; const by = M.byKey[String(m.by)] || other(F); F.alive = false; F.hp = 0; F.stat.d++; by.stat.k++; if (m.h) by.stat.hs++; if (!by.net && by.team !== F.team) { by.credits = Math.min(CASH.cap, by.credits + CASH.kill); ultGain(by, 1); novaKill(by, F); }   // your kill charges your ultimate (and Nova's Surge), as it does offline
        M.feed.unshift({ a: by.name, b: F.name, w: GUNS[m.w] ? GUNS[m.w].n : m.w, head: !!m.h, t: 0, mine: by === me() }); emit('kill', F, by, !!m.h, m.w); if (M.host) judge(); break;
      }
      case 'lo': if (F) { F.leech = null; F.snare = 0; emit('leechOff', F); } break;   // they pulled a Snare out
      case 'sh': { const s = M.kit && M.kit.snares.find(q => q.id === m.id); if (s) { s.hp = (s.hp == null ? SNARE.hp : s.hp) - 1; s.hitT = .2; emit('snareHit', s); } break; }   // a Snare shot (not yet broken)
      case 'th': { const Q = M.byKey[m.o]; if (Q) hurtTether(Q, true); break; }   // someone shot a Wraith's Tether box
      case 'dk': { const D = M.kit && M.kit.decoys.find(q => q.id === m.id); if (D) decoyPop(D, M.byKey[m.v] || null, true); break; }
      case 'hd': { const h = M.kit && M.kit.hexes.find(q => q.id === m.id); if (h) dropHex(h, true); break; }   // a rival shot out Vanta's medallion
      case 'hx': { const F2 = M.byKey[m.f], h = M.kit && M.kit.hexes.find(q => q.id === m.id); if (F2 && h) takeHex(F2, h, true); else if (F2) F2.ward = 20; break; }
      case 'ab': if (!(m.d && m.d.free)) spendAb(F, m.k); applyAbility(F, m.k, m.d || {}); break;
      case 'vb': if (F.veil) veilBack(F, m.w ? 'shot' : 'cancel', true); break;   // a Nightwalk ended early on its owner's device
      case 'orb': takeOrb(m.i | 0, F); break;   // someone took an ultimate orb
      case 'kx': if (typeof m.id === 'string' && m.v != null) kitTrip(m.id.slice(0, 64), String(m.v), true); break;   // a snare or mine went off on the victim's device
      case 'ed': { const W = M.kit && M.kit.eyes.find(q => q.id === m.id); if (W) breakEye(W, true); break; }   // someone shot out a Watcher
      case 'lz': { const Z = typeof m.id === 'string' && M.kit && M.kit.lenses && M.kit.lenses.find(q => q.id === m.id); if (Z) breakLens(Z, true); break; }   // someone shot out a Lull lens
      case 'kd': { const s2 = typeof m.id === 'string' && M.kit && (M.kit.sentries.find(q => q.id === m.id) || M.kit.beacons.find(q => q.id === m.id)), d = +m.d; if (s2 && d > 0 && d <= 300) hurtSentry(s2, d, true); break; }   // someone shot a sentry or a Ward Beacon
      case 'tt': { const D = typeof m.id === 'string' && M.kit && M.kit.devs.find(q => q.id === m.id); if (D && D.by === F && F.alive && M.phase === 'live' && devReach(D, F) < TRIG.r + 6) fireDev(D, true); break; }
      case 'fo': { const Fl = M.kit && M.kit.flowers.find(q => q.id === m.id); if (Fl && Fl.by === F) flowerPop(Fl, true); break; }   // Tessel opened a Bloom
      case 'fb': { const Fl = M.kit && M.kit.flowers.find(q => q.id === m.id); if (Fl) flowerBreak(Fl, true); break; }   // someone shot a Bloom   // Tessel fired one of her devices (hers, live, and near enough)
      case 'kb': if (typeof m.id === 'string') kitBreak(m.id.slice(0, 64), true); break;   // someone shot out a dormant device or a trap
      case 'pk': { const k = m.k === 'q' || m.k === 'e' ? m.k : null, K2 = M.kit, D = k && typeof m.id === 'string' && K2 && [...K2.sentries, ...K2.wires, ...K2.snares].find(q => q.id === m.id); if (D && D.by === F) { pickUp(F, k, D, true); break; }
        const L = !k && M.loot && M.loot.find(q => q.id === String(m.id)); if (L) takeLoot(F, L, true); break; }   // a device picked back up, or (no q/e) a gun picked up off the floor: both travel as 'pk'
      case 'wd': { const w = typeof m.id === 'string' && M.walls.find(q => q.id === m.id), d = +m.d; if (w && d > 0 && d <= 300) hurtWall(w, d, true); break; }   // someone shot a Rampart
      case 'nd': F.smokes = Math.max(0, (F.smokes || 0) - 1); F.throwT = .6; addNade({ x: m.x, y: m.y, z: m.z, vx: m.vx, vy: m.vy, vz: m.vz }); emit('throw', F); break;
      case 'pl': if (!M.planted) plantAt(m.x, m.z, F); break;
      case 'df': defuseDone(F); break;
      case 'dh': if (M.planted) M.planted.half = true; break;   // a defuse got halfway
      case 'mp': { const P = typeof m.id === 'string' && M.kit && M.kit.packs && M.kit.packs.find(q => q.id === m.id); if (P) takePack(P, F, true); break; }   // a Mend Pack taken (by the sender's fighter)
      case 'pg': if (F.team === me().team) ping(F, true, { x: +m.x, y: +m.y, z: +m.z }); break;   // a teammate's ping
      case 'rdy': F.ready = true; break;
      case 'bt': if (M && M.phase === 'buy' && typeof m.v === 'number') { M.t = Math.min(M.t, m.v); emit('readySkip'); } break;
      case 'dp': if (GUNS[m.k]) addLoot({ id: String(m.id), k: m.k, x: +m.x, z: +m.z, m: m.m | 0, r: m.r | 0, by: F.key, fo: m.fo ? String(m.fo) : '', sk: typeof m.sk === 'string' && skinOfId(m.sk) ? m.sk : '' }); break;   // a gun put on the floor
      case 'cc': {   // the charge changed hands. Two people grabbing it at once: the lower key keeps it, the same on every device
        const nk = String(m.k || ''), c = M.charge, mine = c && c.k && M.byKey[c.k] && !M.byKey[c.k].net && M.time - c.at < 1;
        if (nk && mine && c.k !== nk && c.k < nk) break;
        if (nk && M.byKey[nk]) setCharge(M.byKey[nk], 0, 0, true); else setCharge(null, +m.x || 0, +m.z || 0, true); break;
      }
    }
  }
  // place a network fighter between the two snapshots either side of "a tenth of a second ago"
  function netFollow(f, dt) {
    for (const k of ['flash', 'reveal', 'kick']) if (f[k] > 0) f[k] = Math.max(0, f[k] - dt);
    if (f.fireT > -1) f.fireT = (f.fireT || 0) - dt; settleSpray(f, gun(f), dt);   // (their spray, kept from their shots: a spectator's crosshair rides it)
    if (f.swing) { f.swing.t += dt; if (f.swing.t > .7) f.swing = null; }
    if (f.plant > 0) f.plant = Math.min(PLANT_T, f.plant + dt); if (f.defuse > 0) f.defuse = Math.min(DEFUSE_T, f.defuse + dt);   // their plant or defuse runs on between messages
    f.kn = lp(f.kn || 0, f.plant > 0 || f.defuse > 0 ? 1 : 0, Math.min(1, dt * 9));   // and they kneel for it, so their hitbox matches what you see
    const sn = f.snaps; if (!sn || !sn.length) return; const rt = M.time - (M.netDelay || .1); while (sn.length > 2 && sn[1].at <= rt) sn.shift();
    const a = sn[0], b = sn[1] || a, k = b === a || b.at - a.at < 1e-6 ? 1 : cl((rt - a.at) / (b.at - a.at), 0, 1.4);
    f.x = lp(a.x, b.x, k); f.y = lp(a.y, b.y, k); f.z = lp(a.z, b.z, k); f.yaw = a.yw + angDiff(b.yw, a.yw) * k; f.pitch = lp(a.pt, b.pt, k); f.vx = b.vx; f.vz = b.vz; f.walkT += Math.hypot(f.vx, f.vz) * dt;
  }
  /* The room: two to eight friends. VERSUS (2v2) splits them into two teams of at least two (seat order: 1st and 3rd against
     2nd and 4th); DUEL is one-on-one with two players; CO-OP puts everyone on one team. Bots fill the short team, run by the host; the host's settings say who attacks first.
     From the party, teams run up to 5v5. A bot takes an operative nobody on its team has yet, and a name no player has. */
  function seatsFor(cfg, roster) {
    const humans = roster.filter(p => !p.bot), coop = cfg.team === 'coop';
    let seats, b = 0;
    const bot = t => { const mine = seats.filter(s => s.team === t).map(s => s.op), ops = cfg.ops, names = cfg.names.filter(n => !seats.some(s => s.name === n));
      let op = ops[b % ops.length]; for (let i = 0; i < ops.length; i++) { const k = ops[(b + i) % ops.length]; if (!mine.includes(k)) { op = k; break; } }
      seats.push({ key: 'b' + b, name: names.length ? names[b % names.length] : cfg.names[b % cfg.names.length], team: t, bot: true, op }); b++; };
    if (cfg.teams) {   // from the party: the host's teams, everyone's operative and rating; bots fill up to the team size (or just enough for a rival)
      seats = humans.map((p, i) => ({ key: String(p.id), name: p.name, team: cfg.teams[p.id] != null ? +cfg.teams[p.id] : i % 2, op: cfg.hops && cfg.hops[p.id], rating: cfg.rts && cfg.rts[p.id], rk: cfg.rks ? +cfg.rks[p.id] || 0 : undefined, rkp: cfg.rkps ? +cfg.rkps[p.id] || 0 : 0 })); const size = cfg.size || 2;
      // two players on one team never share an operative: the first in the room keeps it, the other takes the first one
      // (in the room's shuffled order, the same on every device) that nobody on their team has
      seats.forEach((s, i) => { if (OPS[s.op] && !seats.slice(0, i).some(q => q.team === s.team && q.op === s.op)) return; const mine = seats.filter(q => q !== s && q.team === s.team).map(q => q.op); s.op = cfg.ops.find(k => OPS[k] && !mine.includes(k)) || s.op; });
      for (const t of [0, 1]) { const have = seats.filter(s => s.team === t).length, want = cfg.fill === false ? Math.max(1, have) : Math.max(size, have); for (let n = have; n < want; n++) bot(t); }
      return seats;
    }
    seats = humans.map((p, i) => ({ key: String(p.id), name: p.name, team: coop ? 0 : i % 2 }));
    const size = coop ? Math.max(2, humans.length) : Math.max(cfg.team === 'duel' ? 1 : 2, ...[0, 1].map(t => seats.filter(s => s.team === t).length));
    for (const t of [0, 1]) for (let n = seats.filter(s => s.team === t).length; n < size; n++) bot(t);
    return seats;
  }
  function beginOnline(cfg, roster) { startMatch({ mode: 'online', seats: seatsFor(cfg, roster), hostAtt: cfg.hostAtt, decHostAtt: cfg.decHostAtt, map: cfg.map, botDiff: cfg.botDiff, win: cfg.win, ranked: !!cfg.ranked }); emit('matchStart'); }
  Object.assign(MP.opts, {
    max: 10, min: 2, bots: 0, solo: false, onClose: () => { if (screen !== 'menu') toMenu(); }, sub: 'Create a room and send your friends the code. Two to ten players.',
    config: () => ({ hostAtt: R() < .5 ? 1 : 0, decHostAtt: R() < .5 ? 1 : 0, map: pick(mapPool(CFG.sites)), sites: CFG.sites, win: winOf(CFG.win), team: CFG.team, botDiff: CFG.diff === 'auto' ? diffFor(STATS.rating).i : CFG.diff,
      names: [...BOT_NAMES].sort(() => R() - .5), ops: [...Object.keys(OPS)].sort(() => R() - .5) }),
    // a party's match opens on agent select first (95-select), everyone picking together; the match starts from there
    onStart: (cfg, roster) => { cfg.names = cfg.names || BOT_NAMES; cfg.ops = cfg.ops || ['vex']; if (cfg.teams && !cfg.noSel && typeof openOnlineSelect === 'function') openOnlineSelect(cfg, roster); else beginOnline(cfg, roster); },
    onMsg: netMsg,
    // someone's connection dropped: they get DC_WAIT seconds to come back (their game rejoins the room by itself) before
    // they count as gone. Gone: in a duel you win; in a team game they drop out. If the host dropped, the room's next
    // player became host and took over the bots and the clock.
    onLeave: id => {
      if (!M || !M.online || M.over) return;
      if (id === -1) { matchOver('dropped'); return; }   // it was you, and getting back in failed
      const f = M.byKey[(M.alias && M.alias[String(id)]) || String(id)]; if (f && !f.gone && !f.dc) f.dc = M.time;
    },
    onHost: id => { if (!M || !M.online || M.over) return;
      if (String(id) === String(MP.id)) { if (!M.host) { M.host = true; for (const f of M.fs) if (f.isBot) { f.net = false; f.bot = { diff: 1 }; } } }
      else if (M.host) { M.host = false; for (const f of M.fs) if (f.isBot) { f.net = true; f.bot = null; f.snaps = []; } } },   // someone else hosts now: their bots, their clock
    // your own connection: lost (the game keeps running while it reconnects) and back. Back, you may no longer be the host.
    rejoin: true,
    onDrop: on => { if (M && M.online) M.dropped = on; },
    onRejoin: () => { if (!M || !M.online || M.over) return; M.dropped = false; const host = MP.hostId === MP.id;
      if (M.host && !host) { M.host = false; for (const f of M.fs) if (f.isBot) { f.net = true; f.bot = null; f.snaps = []; } }
      else if (!M.host && host) MP.opts.onHost(MP.id); },
  });
