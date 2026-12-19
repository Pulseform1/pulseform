  /* ---------- rooms. The host puts every edit in order and tells everyone, so all screens hold the same town.
     Positions and vehicles are sent by whoever controls them; shells from other players are only pictures here. ---------- */
  let OTH = {}, roster = [{ id: 1, name: 'You', col: '#39d0ff' }], online = false, posT = 0;
  const isAuth = () => !online || MP.isHost();
  function netSend(m) { if (online && MP.online()) MP.send(m); }
  function hostEdit(e, pid) { if (online) MP.send({ t: 'E', p: pid, E: [e] }); runEdit(e, pid); }
  function flushEdits() {
    if (!outE.length) return; const E = outE; outE = [];
    if (!online || MP.isHost()) { if (online) MP.send({ t: 'E', p: myId, E }); for (const e of E) runEdit(e, myId); }
    // not the host: break the blocks here at once (no waiting for the host's copy), and tell the host
    else { for (const e of E) if (e[0] !== 'p') runEdit(e, myId); for (let i = 0; i < E.length; i += 24) MP.to(MP.hostId, { t: 'e', E: E.slice(i, i + 24) }); }
  }
  const okEdit = e => Array.isArray(e) && ((e[0] === 'v' && (e.length === 10 || ((e.length === 11 || (e.length === 12 && (e[11] === 0 || e[11] === 1))) && e[10] >= 0 && e[10] <= 2)) && e[6] > 0 && e[6] <= 7 && e[8] > 0 && e[8] <= 14 && e[7] - e[2] > 0 && e[7] - e[2] <= 7 && e[9] >= 0 && e[9] <= 1e6) || (e[0] === 's' && e.length >= 5 && e[4] > 0 && e[4] <= 18) || (e[0] === 'c' && e.length === 8 && e[7] > 0 && e[7] <= 3.6) || (e[0] === 'b' && (e.length === 5 || (e.length === 6 && Number.isInteger(e[5]) && e[5] >= 0 && e[5] < 27)) && e[4] <= 80)) && e.slice(1).every(v => v === undefined || v === null || (typeof v === 'number' && isFinite(v))) || okPlace(e);
  const okPlace = e => Array.isArray(e) && e[0] === 'p' && (e.length === 4 || (e.length === 5 && Array.isArray(e[4]) && e[4].length === 7 && e[4].every(Number.isFinite))) && Array.isArray(e[2]) && Array.isArray(e[3]) && e[2].length === e[3].length && e[2].length <= 6000 && e[2].every(i => Number.isInteger(i) && i >= NXZ && i < NX * NY * NZ) && e[3].every(m => Number.isInteger(m) && m > 0 && m < 64);
  /* news from other players is up to half a second old when it lands (the room server gets bundles twice a second).
     netPred keeps how fast a thing was going from its last two positions; netAhead says how far to carry it on: its
     age, up to 0.6 s, easing back if no news follows (it stopped) so it never drifts off */
  function netPred(o, x, y, z, ag) { const t = performance.now() - (+ag || 0), d = (t - (o.nt || 0)) / 1000;
    if (o.nt !== undefined && d > .02 && d < 1.5) { o.nvx = (x - o.nlx) / d; o.nvy = (y - o.nly) / d; o.nvz = (z - o.nlz) / d; if (Math.hypot(o.nvx, o.nvy, o.nvz) > 250) o.nvx = o.nvy = o.nvz = 0; } else o.nvx = o.nvy = o.nvz = 0;
    o.nlx = x; o.nly = y; o.nlz = z; o.nt = t; }
  function netAhead(o) { if (o.nt === undefined || !o.nvx && !o.nvy && !o.nvz) return 0; const a = (performance.now() - o.nt) / 1000; return a < .6 ? Math.max(0, a) : Math.max(0, .6 - (a - .6) * 1.5); }
  function netVeh(v, dt) { const s = v.net; if (!s) return; const k = Math.min(1, 10 * dt), ah = netAhead(v); v.x = lp(v.x, s[0] + (v.nvx || 0) * ah, k); v.y = lp(v.y, s[1] + (v.nvy || 0) * ah, k); v.z = lp(v.z, s[2] + (v.nvz || 0) * ah, k); v.yaw += angd(s[3], v.yaw) * k; v.pitch += angd(s[4], v.pitch) * k; v.roll += angd(s[5], v.roll) * k; if (s[12] > 0) v.lw = (v.lw || 0) | (s[12] & 15); v.tur += angd(s[6], v.tur) * k; v.tp = lp(v.tp, s[7], k); v.hp = s[8]; v.air = !!s[9]; v.sp = s[10]; }
  // hide and seek roles in the lobby: the host taps a player's tag to switch it; everyone sees the same
  let hsRoles = {};
  const RL = () => onMode === 'sub' ? ['c', 'a', 'CAPTAIN', 'ATTACKER'] : ['s', 'h', 'SEEKER', 'HIDER'];
  function hsFinal() { const [A, B] = RL(), ps = MP.players().length ? MP.players() : [{ id: MP.id }], r = {}; ps.forEach((p, i) => { const q = hsRoles[p.id]; r[p.id] = q === A || q === B ? q : (i === 0 ? A : B); }); const v = Object.values(r); if (ps.length > 1 && !v.includes(A)) r[ps[0].id] = A; if (ps.length > 1 && !v.includes(B)) r[ps[ps.length - 1].id] = B;
    if (onMode === 'sub') { let one = false; for (const p of ps) if (r[p.id] === A) { if (one) r[p.id] = B; one = true; } } return r; }
  function hsDecorate(force) { const ul = document.getElementById('mp-list'); if (!ul || (onMode !== 'hide' && onMode !== 'sub')) return; const ps = MP.players(), R = hsFinal(); if (force) ul.querySelectorAll('.hsr').forEach(b => b.remove());
    ps.forEach((p, i) => { const li = ul.children[i]; if (!li || li.querySelector('.hsr')) return; const L = RL(), s = R[p.id] === L[0], b = document.createElement('button'); b.className = 'hsr'; b.textContent = s ? L[2] : L[3];
      b.style.cssText = 'float:right;margin-left:8px;padding:2px 10px;border-radius:8px;border:0;font:700 13px sans-serif;color:#fff;cursor:' + (MP.isHost() ? 'pointer' : 'default') + ';background:' + (s ? '#c0392b' : '#2e86c1');
      b.onclick = () => { if (!MP.isHost()) return; hsRoles = hsFinal(); if (onMode === 'sub' && !s) for (const k in hsRoles) hsRoles[k] = L[1]; hsRoles[p.id] = s ? L[1] : L[0]; MP.send({ t: 'hsr', r: hsRoles }); hsDecorate(true); }; li.appendChild(b); }); }
  function netSetup() {
    Object.assign(MP.opts, { max: 4, min: onMode === 'team' || onMode === 'hide' || onMode === 'sub' ? 2 : 1, bots: 0, solo: false, sub: onMode === 'team' ? 'Base Battle on Twin Forts: 2 players is 1v1, 4 is 2v2. Share the room code.' : onMode === 'hide' ? 'Hide & Seek, 2 to 4 players. The host taps each tag to make that player a hider or a seeker.' : onMode === 'sub' ? 'Leviathan, 2 to 4 players. The host taps a tag to choose who drives the submarine.' : 'Up to 4 players. Share the room code with friends.',
      onRoster: () => { if (onMode === 'hide' || onMode === 'sub') setTimeout(() => { hsDecorate(false); if (MP.isHost() && MP.online()) MP.send({ t: 'hsr', r: hsFinal() }); }, 0); },
      config: () => ({ mode: onMode, roles: onMode === 'hide' || onMode === 'sub' ? hsFinal() : undefined, mission: onMode === 'coop' ? onMis : null, map: onMode === 'team' || onMode === 'sub' ? 'forts' : onMode === 'coop' ? (MISSIONS[onMis].map || 'rust') : onMap, seed: 7, time: onMode === 'race' ? 180 : onMode === 'hide' ? 300 : onMode === 'sub' ? 480 : onMode === 'team' ? 480 : onMode === 'coop' ? MISSIONS[onMis].time + 60 : 0 }),
      // someone arrives after the start: the host hands them the match and every edit so far, and they build the same town
      onJoin: (id, name) => { if (!G || scr !== 'play' || !MP.isHost() || G.over || roster.length >= 4 || G.mode === 'team' || G.mode === 'hide' || G.mode === 'sub' || roster.some(r => r.id === id)) return; roster.push({ id, name, col: MP.colors[roster.length % MP.colors.length] }); MP.send({ t: 'ros', roster }); MP.to(id, { t: 'mp-start', cfg: Object.assign({}, G.cfg, { time: G.cfg.time ? Math.max(5, G.left) : 0, late: 1 }), roster: roster.map((r, i) => ({ id: r.id, name: r.name, col: r.col, seat: i })) }); for (let i = 0; i < G.log.length; i += 200) MP.to(id, { t: 'L', E: G.log.slice(i, i + 200) }); const sp = G.vehs.filter(v => v.pad.temp).map(v => ({ id: v.id, k: v.k, vt: v.vt, x: q2(v.x), y: q2(v.y), z: q2(v.z), yaw: q2(v.yaw), dead: v.dead ? 1 : 0 })); if (sp.length) MP.to(id, { t: 'vsl', list: sp }); toast(name + ' joined'); },
      onStart: (cfg, ros) => { online = MP.online(); myId = online ? MP.id : 1; roster = ros.map(r => ({ id: online ? r.id : 1, name: r.name, col: r.col })); OTH = {}; const seat = Math.max(0, ros.findIndex(r => r.id === MP.id)); startGame(Object.assign({}, cfg, { seat })); },
      onMsg: m => { if (m.t === 'hsr' && m.from === MP.hostId && m.r && typeof m.r === 'object') { hsRoles = {}; for (const k in m.r) if (['h', 's', 'c', 'a'].includes(m.r[k])) hsRoles[k] = m.r[k]; hsDecorate(true); return; } if (!G) return;
        switch (m.t) {
          case 'vq': if (MP.isHost() && canSpawn() && VEH[m.vt || m.k] && G.vehs.filter(v => v.pad.temp && !v.dead).length < 12) addSpawned({ id: G.vehs.length + 1, k: VEH[m.vt || m.k].b, vt: VEH[m.vt] ? m.vt : m.k, x: +m.x || 0, y: +m.y || 0, z: +m.z || 0, yaw: +m.yaw || 0, air: m.air ? 1 : 0, by: m.from, enter: m.enter ? 1 : 0 }, true); break;
          case 'vs': if (m.from === MP.hostId) addSpawned(m, false); break;
          case 'vsl': if (m.from === MP.hostId && Array.isArray(m.list)) for (const q of m.list.sort((a, b) => a.id - b.id)) addSpawned(q, false); break;
          case 'ros': if (m.from === MP.hostId && Array.isArray(m.roster)) roster = m.roster.map(r => ({ id: r.id, name: String(r.name).slice(0, 12), col: r.col })); break;
          case 'L': if (m.from === MP.hostId && Array.isArray(m.E)) for (const q of m.E) if (Array.isArray(q) && okEdit(q[1])) { G.eseq = (G.eseq || 0) + 1; const out = applyEdit(q[1]); G.blocks[q[0]] = (G.blocks[q[0]] || 0) + out.n; G.log.push(q); } break;
          case 'e': if (MP.isHost() && Array.isArray(m.E)) { const E = m.E.filter(okEdit).slice(0, 24); if (E.length) { MP.send({ t: 'E', p: m.from, E }); for (const e of E) runEdit(e, m.from); } } break;
          case 'E': if (m.from === MP.hostId && Array.isArray(m.E)) for (const e of m.E) if (okEdit(e) && !(m.p === myId && e[0] !== 'p')) runEdit(e, m.p); break;   // my own breaks already happened here
          case 'p': { const r = roster.find(q => q.id === m.from), o = OTH[m.from] || (OTH[m.from] = { col: r ? r.col : '#3ec5ff' }); o.x = m.x; o.y = m.y; o.z = m.z; o.yw = m.yw; o.v = m.v; netPred(o, m.x, m.y, m.z, m._ag);
            for (const v of G.vehs) { if (v.id === m.v) { if (v.drv === myId && m.from < myId) leaveVeh(false); if (v.drv !== myId) { v.drv = m.from; v.net = m.s; if (Array.isArray(m.s)) netPred(v, m.s[0], m.s[1], m.s[2], m._ag); v.dead = 0; if (Array.isArray(m.s) && m.s[11] > 0) setParts(v, m.s[11]); } } else if (v.drv === m.from) v.drv = 0; } break; }
          case 'vp': { const v = G.vehs[m.id - 1]; if (v && MP.isHost() && !v.drv && Math.abs(m.dx) < 1 && Math.abs(m.dz) < 1) shoveVeh(v, +m.dx || 0, +m.dz || 0); break; }
          case 'vu': { const v = G.vehs[m.id - 1]; if (v && m.from === MP.hostId && !v.drv && Array.isArray(m.s) && m.s.length >= 11 && m.s.slice(0, 11).every(Number.isFinite)) { v.net = m.s; v.netT = .4; netPred(v, m.s[0], m.s[1], m.s[2], m._ag); } break; }
          case 'vl': { const v = G.vehs[m.id - 1]; if (v && v.drv !== myId) { v.drv = 0; v.net = m.s; netVeh(v, 1); v.vx = v.vz = 0; } break; }
          case 'vh': { const v = G.vehs[m.id - 1]; if (v && typeof m.x === 'number' && m.r > 0 && m.r < 1.2) { FX.vehCarve(v, m.x, m.y, m.z, m.r); if (m.d > 0 && m.d < 200) { if (v.drv === myId || (!v.drv && isAuth())) hurtVeh(v, m.d); partHit(v, m.x, m.y, m.z, m.d * .017); } } break; }
          case 'vd': { const v = G.vehs[m.id - 1]; if (!v) break; const own = v.drv === myId || (!v.drv && isAuth());
            if (own && m.d > 0 && m.d < 400) { hurtVeh(v, m.d, 1); partHit(v, +m.x, +m.y, +m.z, Math.min(.5, m.d * .004), 1); }
            if (own && !v.dead && Array.isArray(m.i) && m.i.length === 6 && m.i.every(Number.isFinite)) vKick(v, ...m.i.map(c => cl(c, -40, 40)));
            if (typeof m.x === 'number' && m.r > 0) FX.vehCarve(v, +m.x, +m.y, +m.z, Math.min(1.3, +m.r)); break; }
          case 'ph': if (G && G.mode === 'hide' && (myRole() === 's' || (G.roles[m.from] || 'h') !== 's')) break; if (m.to == myId && !ME.dead && !ME.veh && m.d > 0 && m.d <= 150 && G && !G.over) { hurtMe(+m.d, +m.fx, +m.fz); G.hurtT = .5; if (m.h) toast('Headshot!'); } break;
          case 'tr': if (Array.isArray(m.L)) for (const q of m.L.slice(0, 12)) if (Array.isArray(q) && q.length === 7 && q.every(Number.isFinite) && Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) < 300) FX.tracer([q[0], q[1], q[2]], [q[3], q[4], q[5]], [3, 4, 5, 6].includes(q[6]) ? q[6] : 3); break;
          case 'vx': { const v = G.vehs[m.id - 1]; if (v && !v.dead) { if (v.drv === myId) leaveVeh(true); v.dead = 22; v.drv = 0; const ac = m.c === 1 || m.c === 2 ? m.c : 0; if (Array.isArray(m.s) && m.s.length === 7 && m.s.every(Number.isFinite)) { v.x = m.s[0]; v.y = m.s[1]; v.z = m.s[2]; v.yaw = m.s[6]; startWreck(v, [m.s[3], m.s[4], m.s[5]], false, ac); } if (ac) FX.air(v, ac === 1 ? 'hit' : 'shot'); else FX.vehBoom(v); } break; }
          case 'vr': { const v = G.vehs[m.id - 1]; if (v && m.from === MP.hostId) resetVeh(v); break; }
          case 'f': if (PROJ[m.k] && Array.isArray(m.o) && Array.isArray(m.v) && G.projs.length < 200) { const a = Math.min(.8, (+m._ag || 0) / 1000), g = PROJ[m.k].g || 0; G.projs.push({ k: m.k, src: +m.src || 0, tg: +m.tg || 0, x: m.o[0] + m.v[0] * a, y: m.o[1] + m.v[1] * a - g * a * a / 2, z: m.o[2] + m.v[2] * a, vx: m.v[0], vy: m.v[1] - g * a, vz: m.v[2], t: a, own: false, fuse: PROJ[m.k].fuse || 0, stuck: 0 }); } break;
          case 'sub': { const v = G.vehs[m.id - 1]; if (v && v.drv !== myId && v.vt === 'sub') { v.sh = cl(+m.sh || 0, 0, 1e5); v.tm = m.tm | 0; if (Array.isArray(m.core) && m.core.length === 3 && m.core.every(Number.isFinite)) v.core = m.core; } break; }
          case 'caught': if (G.roles) { G.roles[m.from] = 's'; const r = roster.find(q => q.id === m.from); toast((r ? r.name : 'A hider') + ' was found!'); } break;
          case 'end': if (m.from === MP.hostId && G.mode === 'hide') { G.hw = m.hw; endRound(myRole() === m.hw); break; } if (m.from === MP.hostId) { if (m.w) G.wteam = m.w; endRound(m.w ? m.w === myTeam() : true); } break;
          case 'again': if (m.from === MP.hostId && m.cfg) { const seat = Math.max(0, roster.findIndex(r => r.id === myId)); startGame(Object.assign({}, m.cfg, { seat })); } break;
        } },
      onLeave: id => { if (id === -1) { if (scr === 'play') { toMenu(); toast('The connection to the room was lost.'); } return; } const r = roster.find(q => q.id === id); if (r && G) toast(r.name + ' left'); roster = roster.filter(q => q.id !== id); delete OTH[id]; if (G) for (const v of G.vehs) if (v.drv === id) v.drv = 0; },
      onHost: () => { if (G && MP.isHost()) toast('You are the host now'); },
      onClose: () => { scr = 'menu'; panel = 'online'; } });
  }
  function openLobby() { netSetup(); MP.show(); }
  function netFrame(dt) { if (!online || !G) return; posT -= dt; if (posT > 0) return; posT = .08; flushTr(); const v = ME.veh, pm = { t: 'p', x: q2(ME.x), y: q2(ME.y), z: q2(ME.z), yw: q2(ME.yaw), v: v ? v.id : 0, s: v ? vehState(v) : undefined };
    // a sharp turn or a sudden stop goes out at once (the room bundle waits otherwise), so others are not left guessing
    { const L = netFrame.L, dx = pm.x - (L ? L[0] : pm.x), dz = pm.z - (L ? L[1] : pm.z), ox = L ? L[2] : 0, oz = L ? L[3] : 0, a = Math.hypot(dx, dz), b = Math.hypot(ox, oz);
      if (L && b > .25 && (a < b * .3 || (a > .25 && (dx * ox + dz * oz) / (a * b) < .8))) pm.u = 1; netFrame.L = [pm.x, pm.z, dx, dz]; }
    // standing still sends nothing (a reminder every 3 s): the room server counts every message
    const pk = JSON.stringify(pm); if (pk === netFrame.k) { if (netFrame.r && performance.now() - netFrame.t < 3000) return; netFrame.r = 1; } else netFrame.r = 0; netFrame.k = pk; netFrame.t = performance.now(); MP.send(pm); }
