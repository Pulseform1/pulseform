/* ---------- online: rooms on the site's shared relay (/api/room/CODE, the Rooms Durable Object in api.js) ----------
   Nothing here needs a server of its own: the relay only passes JSON between up to 8 players in a room. The first player in
   is the host: they pick the settings, own the bots (drones in Air Combat Practice, rival pilots in races), keep the official
   score and end the match. If the host leaves, the relay names a new host, who takes over the bots.
   Online modes: Air Combat Practice (cannon + missiles, everyone for themselves), Team Combat Practice, Racing, Free Flight.
   Each player flies their own aircraft and sends its state ~15 times a second; everyone draws the others smoothly between updates.
   Hits are decided by the shooter's screen and sent to the jet's owner ('dmg'), who applies them and announces takedowns.
   Offline play (single player, every mode) never touches any of this. */
const GAME_ID = 'skybreak';
const WSHOST = /(^|\.)pulseform\.org$/.test(location.hostname) ? location.host : 'box.pulseform.org';
const NET = { ws: null, status: 'off', code: '', id: 0, hostId: 0, isHost: false, pub: false, pubMode: '', peers: new Map(), lobby: null, ready: false, votes: new Set(), sendT: 0, scT: 0, zT: 0, err: '', chat: [], autoT: 0, inMatch: false };
const PUB_LETTER = { combat: 'C', team: 'T', race: 'R', free: 'F' };
const CHATS = ['Good luck!', 'Nice flying!', 'Check six!', 'Follow me!', 'GG!', 'Rematch?', 'Wow!', 'Oops!'];
function netSend(m) { if (NET.ws && NET.ws.readyState === 1) try { NET.ws.send(JSON.stringify(m)); } catch (e) {} }
const netUI = () => { if (typeof uiNetUpdate === 'function') uiNetUpdate(); };
const newRoomCode = () => { const C = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += C[Math.floor(R() * C.length)]; return s.startsWith('Q') ? 'X' + s.slice(1) : s; };
async function roomInfo(code) { try { const r = await fetch(`https://${WSHOST}/api/room/${code}`, { cache: 'no-store' }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } }
function defaultLobby(mode) {
  const m = MODEBY[mode] && MODEBY[mode].online ? mode : 'combat', d = MODE_DEF[m];
  return { mode: m, map: 'random', time: 'random', weather: 'random', diff: 'normal', fill: m === 'race' ? 6 : m === 'free' ? 0 : 6, teamSize: 3, timeLimit: d.time, scoreLimit: d.score, laps: d.laps || 3 };
}
async function netHost(cfg) {
  NET.err = ''; NET.status = 'connecting'; netUI();
  for (let i = 0; i < 6; i++) {
    const c = newRoomCode(), info = await roomInfo(c);
    if (info === null && i === 0) { const again = await roomInfo(c); if (again === null) { netFail('The Pulseform room server could not be reached. Check your connection and try again.'); return; } }
    if (info && info.players === 0 || info === null) { NET.lobby = Object.assign(defaultLobby(cfg && cfg.mode), cfg || {}); return netJoin(c, false); }
  }
  netFail('Could not find a free room code. Try again.');
}
async function netQuick(mode) {
  NET.err = ''; NET.status = 'connecting'; NET.pubMode = PUB_LETTER[mode] ? mode : 'combat'; netUI();
  const L = PUB_LETTER[NET.pubMode]; let empty = null;
  for (let n = 1; n <= 6; n++) {
    const code = 'Q' + L + 'K' + n, info = await roomInfo(code);
    if (info === null) { netFail('The Pulseform room server could not be reached. Online play needs a connection; single player works offline.'); return; }
    if (info.players > 0 && info.players < 8 && (!info.game || info.game === GAME_ID)) return netJoin(code, true);
    if (info.players === 0 && !empty) empty = code;
  }
  if (empty) { NET.lobby = defaultLobby(NET.pubMode); return netJoin(empty, true); }
  netFail('Every public room for this mode is full right now. Try another mode or a private room.');
}
function netFail(msg) { NET.status = 'off'; NET.err = msg; netUI(); if (typeof toast === 'function') toast('Online play', msg, '#ff4b5c'); }
function netJoin(code, pub) {
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) { netFail('Room codes are 4 letters or numbers.'); return; }
  netLeave(true);
  NET.code = code; NET.pub = !!pub; NET.status = 'connecting'; NET.err = ''; NET.ready = false; NET.votes.clear(); NET.chat = []; netUI();
  let ws;
  try { ws = new WebSocket(`wss://${WSHOST}/api/room/${code}?n=${encodeURIComponent(S.name)}&g=${GAME_ID}`); } catch (e) { netFail('Could not connect to the room server.'); return; }
  NET.ws = ws;
  const timer = setTimeout(() => { if (NET.ws === ws && NET.status === 'connecting') { try { ws.close(); } catch (e) {} netFail('The room server did not answer. Try again in a moment.'); } }, 9000);
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } try { netMsg(m); } catch (err) { console.error(err); } };
  ws.onclose = () => {
    clearTimeout(timer); if (NET.ws !== ws) return; NET.ws = null;
    const was = NET.status; NET.status = 'off'; NET.peers.clear();
    if (PLAY && PLAY.online) { if (typeof toast === 'function') toast('Disconnected', 'Lost the connection to the room.', '#ff4b5c'); quitMatch('home'); }
    else if (was !== 'off') { NET.err = NET.err || 'Disconnected from the room.'; netUI(); }
  };
  ws.onerror = () => { if (NET.status === 'connecting') NET.err = 'Could not reach the room server.'; };
}
function netLeave(quiet) {
  if (NET.ws) { const w = NET.ws; NET.ws = null; try { w.close(); } catch (e) {} }
  NET.status = 'off'; NET.peers.clear(); NET.isHost = false; NET.inMatch = false; NET.votes.clear();
  if (!quiet) netUI();
}
function myProfile() { const lv = levelOf(S.xp).lvl; return { t: 'hi', name: S.name, jet: S.eq.jet, look: lookOf(S.eq.jet), lvl: lv, title: (COSBY.title[S.eq.title] || TITLES[0]).name, banner: S.eq.banner, ready: NET.ready }; }
function cleanName(s) { return String(s || 'Pilot').replace(/[^A-Za-z0-9 _.\-!?#$]/g, '').slice(0, 20) || 'Pilot'; }
function cleanLook(l) { l = l || {}; const o = {}; for (const k of ['paint', 'engine', 'trail', 'cockpit', 'fx']) o[k] = COSBY[k][l[k]] ? l[k] : COS[k][0].id; return o; }
function netMsg(m) {
  const P = PLAY;
  switch (m.t) {
    case 'hello':
      NET.id = m.id; NET.hostId = m.host; NET.isHost = m.id === m.host; NET.status = 'lobby'; NET.peers.clear();
      for (const p of m.players) if (p.id !== m.id) NET.peers.set(p.id, { id: p.id, name: cleanName(p.name), ready: false });
      if (NET.isHost) { NET.lobby = NET.lobby || defaultLobby(NET.pubMode || 'combat'); NET.autoT = 0; }
      netSend(myProfile());
      if (NET.isHost) netSend({ t: 'lobby', l: NET.lobby });
      if (typeof SFX === 'function') SFX('select');
      if (typeof go === 'function') go('lobby');
      break;
    case 'full': netFail('That room is full (8 pilots).'); netLeave(); break;
    case 'join':
      NET.peers.set(m.id, { id: m.id, name: cleanName(m.name), ready: false });
      netSend(Object.assign(myProfile(), { to: m.id }));
      if (NET.isHost) { netSend({ t: 'lobby', l: NET.lobby, to: m.id }); if (P && P.online && P.state !== 'end') netLateJoin(m.id); }
      if (typeof toast === 'function') toast(cleanName(m.name) + ' joined', NET.code);
      netUI(); break;
    case 'leave': {
      const p = NET.peers.get(m.id); NET.peers.delete(m.id); NET.votes.delete(m.id);
      if (p && typeof toast === 'function') toast(p.name + ' left', '');
      if (P && P.online) { const c = P.crafts.find(x => x.id === m.id); if (c) netOrphan(c); }
      netUI(); break;
    }
    case 'host':
      NET.hostId = m.id; NET.isHost = m.id === NET.id;
      if (NET.isHost) {
        if (typeof toast === 'function') toast('You are the host now', 'You run the bots and the match.');
        NET.lobby = NET.lobby || defaultLobby('combat');
        if (P && P.online) for (const c of P.crafts) if (c.bot || !NET.peers.has(c.id) && c.id !== NET.id) { c.owner = NET.id; c.remote = false; c.bot = true; c.brain = null; }
      } else if (P && P.online) for (const c of P.crafts) if (c.bot) c.owner = m.id;
      netUI(); break;
    case 'hi': { const p = NET.peers.get(m.from) || { id: m.from }; p.name = cleanName(m.name); p.jet = JETBY[m.jet] && !/^d\d/.test(m.jet) ? m.jet : 'j0'; p.look = cleanLook(m.look); p.lvl = cl(m.lvl | 0, 1, 99); p.title = String(m.title || '').slice(0, 24); p.banner = COSBY.banner[m.banner] ? m.banner : 'b0'; p.ready = !!m.ready; NET.peers.set(m.from, p); netUI(); break; }
    case 'lobby': if (m.from === NET.hostId) { NET.lobby = sanitizeLobby(m.l); netUI(); } break;
    case 'ready': { const p = NET.peers.get(m.from); if (p) { p.ready = !!m.on; netUI(); } break; }
    case 'chat': { const p = NET.peers.get(m.from), txt = CHATS[m.i | 0]; if (p && txt) { NET.chat.push({ name: p.name, txt, t: Date.now() }); NET.chat = NET.chat.slice(-8); if (P && typeof killFeed === 'function') killFeed('<b>' + esc(p.name) + ':</b> ' + esc(txt)); if (typeof SFX === 'function') SFX('ui'); netUI(); } break; }
    case 'start': if (m.from === NET.hostId) netStartLocal(m); break;
    case 's': if (P && P.online) netState(m); break;
    case 'dmg': if (P && P.online && m.to === NET.id) { const v = P.crafts.find(c => c.id === m.v), by = P.crafts.find(c => c.id === m.by); if (v && v.owner === NET.id) applyDamage(v, cl(+m.a || 0, 0, 200), by || null, m.k === 'dart' ? 'dart' : 'bolt'); } break;
    case 'kill': if (P && P.online) { const v = P.crafts.find(c => c.id === m.v), by = P.crafts.find(c => c.id === m.by); if (v && v.owner !== NET.id && v.alive) killCraft(v, by || null, m.k); } break;
    case 'dart': if (P && P.online) { const sh = P.crafts.find(c => c.id === m.sh); if (sh && sh.owner !== NET.id) { const tg = P.crafts.find(c => c.id === m.tg) || null; const keep = sh.darts; sh.darts = 99; launchDart(sh, tg, true); sh.darts = keep; } } break;
    case 'sc': if (P && P.online && m.from === NET.hostId) { for (const r of m.s || []) { const c = P.crafts.find(x => x.id === r[0]); if (c) { c.kills = r[1]; c.deaths = r[2]; c.assists = r[3]; c.score = r[4]; c.lives = r[5]; } } if (m.teams) P.teams = m.teams.slice(0, 2); if (m.tl !== undefined && P.timeLeft) P.timeLeft = m.tl; if (m.w !== undefined) P.wave = m.w; } break;
    case 'zones': if (P && P.online && m.from === NET.hostId && P.zones) m.z.forEach((z, i) => { const Z = P.zones[i]; if (Z) { Z.owner = z[0]; Z.prog = z[1]; } }); break;
    case 'add': if (P && P.online && P.state !== 'load' && m.from === NET.hostId) netAdd(m.list || [], m.keep); break;
    case 'own': if (P && P.online) { const c = P.crafts.find(x => x.id === m.id); if (c) { c.owner = m.owner; c.bot = true; c.remote = m.owner !== NET.id; if (!c.remote) c.brain = null; } } break;
    case 'end': if (P && P.online && m.from === NET.hostId && P.state !== 'end') { if (m.teams) P.teams = m.teams; if (m.s) netMsg({ t: 'sc', from: m.from, s: m.s }); endMatch(m.why || 'host'); } break;
    case 'vote': NET.votes.add(m.from); netUI(); if (NET.isHost) netMaybeRematch(); break;
    case 'toLobby': if (m.from === NET.hostId) { if (PLAY) { endCleanup(); } NET.inMatch = false; NET.votes.clear(); if (typeof music === 'function') music('menu'); if (typeof go === 'function') go('lobby'); } break;
  }
}
function sanitizeLobby(l) {
  const d = defaultLobby(l && l.mode); l = l || {};
  return { mode: d.mode, map: MAPBY[l.map] || l.map === 'random' ? l.map : 'random', time: TIMES[l.time] || l.time === 'random' ? l.time : 'random', weather: WEATHERS[l.weather] || l.weather === 'random' ? l.weather : 'random',
    diff: DIFFS[l.diff] ? l.diff : 'normal', fill: cl(l.fill | 0, 0, 16), teamSize: cl(l.teamSize | 0, 1, 8), timeLimit: cl(l.timeLimit | 0, 0, 1800), scoreLimit: cl(l.scoreLimit | 0, 0, 2000), laps: cl(l.laps | 0, 1, 9) };
}
function netSetLobby(cfg) { if (!NET.isHost) return; NET.lobby = sanitizeLobby(Object.assign({}, NET.lobby, cfg)); netSend({ t: 'lobby', l: NET.lobby }); netUI(); }
function netReady(on) { NET.ready = !!on; netSend({ t: 'ready', on: NET.ready }); netUI(); }
function netChat(i) { netSend({ t: 'chat', i }); NET.chat.push({ name: S.name, txt: CHATS[i], t: Date.now() }); NET.chat = NET.chat.slice(-8); netUI(); }
// the host builds the roster (players + bots to fill), then everyone starts the same match
function netStart() {
  if (!NET.isHost) return;
  const L = NET.lobby, mode = L.mode, team = MODEBY[mode].team, seed = ri(1, 1e6);
  const humans = [{ id: NET.id, ...myProfile() }].concat([...NET.peers.values()]);
  const roster = humans.map((h, i) => ({ id: h.id, owner: h.id, name: cleanName(h.name), jet: h.jet || 'j0', look: cleanLook(h.look), lvl: h.lvl || 1, title: h.title || '', banner: h.banner || 'b0', team: team ? i % 2 : -1 }));
  let total = team ? L.teamSize * 2 : mode === 'free' ? roster.length : Math.max(L.fill, roster.length);
  const names = rng(seed).shuffle(BOT_NAMES.slice()), pool = JETS.filter(j => j.lvl <= 16 && !gmFlags(j).heavy);
  // empty seats: computer pilots (armed fighters in the combat modes, rival racers in a race)
  for (let i = roster.length; i < total; i++) {
    if (mode === 'race') roster.push({ id: 100 + i, owner: NET.id, bot: true, name: names[i % names.length], jet: pick(pool.length ? pool : JETS).id, look: botLook(), team: -1, diff: L.diff, persona: PERSONAS[i % PERSONAS.length].id, lvl: ri(1, 30) });
    else { const ap = JETS.filter(j => jetSpec(j).armed && j.lvl <= 16); roster.push({ id: 100 + i, owner: NET.id, bot: true, name: names[i % names.length], jet: pick(ap.length ? ap : JETS).id, look: botLook(), team: team ? i % 2 : -1, diff: L.diff, persona: PERSONAS[i % PERSONAS.length].id, lvl: ri(1, 30) }); }
  }
  const m = MAPBY[L.map] ? L.map : pick(MAPS).id;
  const cfg = { mode, map: m, time: L.time, weather: L.weather, diff: L.diff, timeLimit: L.timeLimit, scoreLimit: L.scoreLimit, laps: L.laps, seed, online: true };
  const full = matchCfg(cfg); full.roster = roster;
  NET.votes.clear();
  netSend({ t: 'start', cfg: full });
  netStartLocal({ cfg: full, from: NET.id });
}
function netStartLocal(m) {
  const cfg = m.cfg; if (!cfg || !MODEBY[cfg.mode] || !MAPBY[cfg.map]) return;
  const roster = (cfg.roster || []).slice(0, 24).map(r => ({ id: r.id | 0, owner: r.owner | 0, bot: !!r.bot, drone: !!r.drone && !!r.bot, dk: GM_DRONE[r.dk] ? r.dk : '', name: cleanName(r.name), jet: JETBY[r.jet] ? r.jet : 'j0', look: cleanLook(r.look), team: r.team === 0 || r.team === 1 ? r.team : -1, diff: DIFFS[r.diff] ? r.diff : 'normal', persona: PERSONAS.find(p => p.id === r.persona) || PERSONAS[0], lvl: r.lvl | 0, title: String(r.title || '').slice(0, 24), banner: r.banner }));
  if (!roster.some(r => r.id === NET.id)) return;
  NET.inMatch = true; NET.status = 'match'; NET.votes.clear();
  if (typeof ubHide === 'function') ubHide();
  if (typeof go === 'function') go('none');
  startMatch(Object.assign({}, cfg, { roster, online: true }));
  netUI();
}
// someone joined mid-match: the host adds their jet and tells everyone
function netLateJoin(id) {
  const P = PLAY, p = NET.peers.get(id) || { name: 'Pilot' };
  const team = P.modeDef.team ? (P.crafts.filter(c => c.team === 0).length <= P.crafts.filter(c => c.team === 1).length ? 0 : 1) : -1;
  const r = { id, owner: id, name: cleanName(p.name), jet: p.jet || 'j0', look: cleanLook(p.look), team, lvl: p.lvl || 1 };
  const cfg = Object.assign({}, P.cfg); cfg.roster = P.crafts.filter(c => !c.drone).map(c => ({ id: c.id, owner: c.owner, bot: c.bot, name: c.name, jet: c.jet.id, look: c.look, team: c.team, diff: c.diff, persona: c.persona && c.persona.id, lvl: c.lvl })).concat([r]);
  netSend({ t: 'start', cfg, to: id, late: true });
  netSend({ t: 'add', list: [r] });
  netAdd([r]);
}
function netAdd(list, keep) {
  const P = PLAY;
  if (keep) P.crafts = P.crafts.filter(c => { if (c.drone && !keep.includes(c.id)) { if (c.obj) { G.scene.remove(c.obj); if (typeof disposeJet === 'function') disposeJet(c.obj); } for (const t of c.trails || []) if (typeof trailKill === 'function') trailKill(t.h); for (const t of c.fxCt || []) if (t && typeof trailKill === 'function') trailKill(t); return false; } return true; });
  for (const r of list) {
    if (P.crafts.some(c => c.id === r.id)) continue;
    const c = newCraft({ id: r.id | 0, owner: r.owner | 0, bot: !!r.bot, drone: !!r.drone, name: cleanName(r.name), jet: JETBY[r.jet] ? r.jet : 'j0', look: cleanLook(r.look), team: r.team === 0 || r.team === 1 ? r.team : -1, diff: DIFFS[r.diff] ? r.diff : 'normal', persona: PERSONAS[1], lvl: r.lvl | 0 });
    c.remote = c.owner !== NET.id; c.me = c.id === NET.id; c.lands = !c.bot;
    if (c.drone) gmDroneSpec(c, GM_DRONE[r.dk] ? r.dk : 'd1');
    craftModel(c, 2); P.crafts.push(c); placeCraft(c, WORLD.spawns[(c.id * 7) % WORLD.spawns.length]); c.prevPos = c.pos.clone();
  }
}
// a player left mid-match: the host's bots take over their jet
function netOrphan(c) {
  if (c.drone) return;
  c.owner = NET.hostId; c.bot = true; c.name = c.name.replace(/ \(bot\)$/, '') + ' (bot)';
  if (NET.isHost) { c.remote = false; c.brain = null; c.diff = PLAY.cfg.diff || 'normal'; c.persona = PERSONAS[0]; netSend({ t: 'own', id: c.id, owner: NET.id }); }
}
// the host tells everyone about a new set of drones (kept for drone waves in online rooms)
function netRoster(P) {
  const drones = P.crafts.filter(c => c.drone);
  netSend({ t: 'add', list: drones.map(c => ({ id: c.id, owner: NET.id, bot: true, drone: true, dk: c.dk, name: c.name, jet: c.jet.id, look: c.look, team: -1, diff: c.diff, lvl: c.lvl })), keep: drones.map(c => c.id) });
  for (const c of drones) c.remote = false;
}
/* ---------- the match traffic ---------- */
function netStep(dt) {
  const P = PLAY;
  NET.sendT -= dt;
  if (NET.sendT <= 0) {
    NET.sendT = 1 / 15;
    const list = [];
    for (const c of P.crafts) if (c.owner === NET.id && !c.remote) list.push(packCraft(c));
    if (list.length) netSend({ t: 's', c: list });
  }
  if (NET.isHost) {
    NET.scT -= dt;
    if (NET.scT <= 0) { NET.scT = 1; netSend({ t: 'sc', s: P.crafts.map(c => [c.id, c.kills, c.deaths, c.assists, Math.round(c.score), c.lives ?? 0]), teams: P.teams.map(x => Math.round(x * 10) / 10), tl: P.timeLeft, w: P.wave }); }
    if (P.zones && P.zones.length) { NET.zT -= dt; if (NET.zT <= 0) { NET.zT = .4; netZones(P); } }
  }
}
function netZones(P) { netSend({ t: 'zones', z: P.zones.map(z => [z.owner, Math.round(z.prog * 100) / 100]) }); }
const r1 = v => Math.round(v * 10) / 10, r3 = v => Math.round(v * 1000) / 1000;
function packCraft(c) { return [c.id, r1(c.pos.x), r1(c.pos.y), r1(c.pos.z), r3(c.q.x), r3(c.q.y), r3(c.q.z), r3(c.q.w), Math.round(c.spd), (c.alive ? 1 : 0) | (c.boosting ? 2 : 0) | (c.ctl.fire && c.overheat <= 0 && c.alive && !PLAY.noGuns && c.armed ? 4 : 0) | (c.finished ? 8 : 0) | (c.ground ? 16 : 0), Math.round(c.hp), Math.round((c.gear || 0) * 10) + Math.round((c.hover || 0) * 10) * 100, c.gate | 0, c.lap | 0, r1(c.thr)]; }
function netState(m) {
  const P = PLAY;
  for (const a of m.c || []) {
    if (!Array.isArray(a) || a.length < 15) continue;
    const c = P.crafts.find(x => x.id === a[0]); if (!c || c.owner === NET.id && !c.remote) continue;
    if (c.owner !== m.from) continue;
    if (!c.net) c.net = { p: new THREE.Vector3(), q: new THREE.Quaternion(), at: 0, has: false };
    const N = c.net; N.p.set(+a[1] || 0, +a[2] || 0, +a[3] || 0); N.q.set(+a[4] || 0, +a[5] || 0, +a[6] || 0, +a[7] || 1).normalize(); N.spd = cl(+a[8] || 0, 0, 900); N.at = G.t;
    const fl = a[9] | 0, alive = !!(fl & 1);
    if (alive && !c.alive) { c.alive = true; c.hp = c.spec.hp; c.invT = 2; c.wreckT = 0; c.pos.copy(N.p); c.q.copy(N.q); if (c.obj) c.obj.visible = true; }
    c.boosting = !!(fl & 2); c.netFire = !!(fl & 4); c.finished = !!(fl & 8); c.ground = !!(fl & 16); c.hp = cl(+a[10] || 0, 0, 999); { const gh = a[11] | 0; c.netGear = cl((gh % 100) / 10, 0, 1); c.netHover = cl(Math.floor(gh / 100) / 10, 0, 1); } c.gate = a[12] | 0; c.lap = a[13] | 0; c.thr = cl(+a[14] || 0, 0, 1);
    if (!N.has) { c.pos.copy(N.p); c.q.copy(N.q); N.has = true; }
    if (P.mode === 'race' && c.finished && !c.finishT) c.finishT = P.t;
  }
}
// draws a remote jet between updates: extrapolate along its heading, then ease toward that
function netInterp(c, dt) {
  const N = c.net;
  if (!c.alive) { wreckStep(c, dt); return; }
  if (!N || !N.has) return;
  const age = Math.min(.25, G.t - N.at);
  V1.set(0, 0, -1).applyQuaternion(N.q); V2.copy(N.p).addScaledVector(V1, N.spd * age);
  c.pos.lerp(V2, 1 - Math.exp(-12 * dt)); c.q.slerp(N.q, 1 - Math.exp(-12 * dt));
  if (c.pos.distanceToSquared(V2) > 250 * 250) c.pos.copy(V2);
  c.spd = N.spd; craftSync(c); c.vel.copy(c.fwd).multiplyScalar(c.spd);
  c.invT = Math.max(0, c.invT - dt);
  if (P_race()) c.raceDist = c.lap * 1000 + c.gate * 10 - Math.min(9.9, PLAY.gates[c.gate] ? c.pos.distanceTo(PLAY.gates[c.gate].p) / 400 : 0);
}
const P_race = () => PLAY && PLAY.mode === 'race' && PLAY.gates && PLAY.gates.length;
function netDamage(t, amt, by, kind) { netSend({ t: 'dmg', to: t.owner, v: t.id, a: Math.round(amt * 10) / 10, by: by ? by.id : 0, k: kind }); }
function netKill(v, by, kind) { netSend({ t: 'kill', v: v.id, by: by ? by.id : 0, k: kind }); }
function netDart(c, tgt) { netSend({ t: 'dart', sh: c.id, tg: tgt ? tgt.id : 0 }); }
function netEnd(P) { netSend({ t: 'end', why: P.endWhy, teams: P.teams, s: P.crafts.map(c => [c.id, c.kills, c.deaths, c.assists, Math.round(c.score), c.lives ?? 0]) }); }
function netAfterMatch() { NET.inMatch = false; NET.status = NET.ws ? 'lobby' : 'off'; NET.ready = false; NET.votes.clear(); netUI(); }
// rematch: everyone votes; the host restarts when every player has voted (or presses Start in the lobby)
function netRematch() { NET.votes.add(NET.id); netSend({ t: 'vote' }); netUI(); if (NET.isHost) netMaybeRematch(); }
function netMaybeRematch() { const need = NET.peers.size + 1; if (NET.votes.size >= need) { NET.votes.clear(); if (PLAY) endCleanup(); netStart(); } }
function netToLobby() { if (!NET.isHost) return; netSend({ t: 'toLobby' }); if (PLAY) endCleanup(); NET.inMatch = false; if (typeof music === 'function') music('menu'); if (typeof go === 'function') go('lobby'); }
// public rooms start on their own: 20 s after a second pilot arrives (or 40 s alone: bots fill in)
function netLobbyStep(dt) {
  if (!NET.isHost || !NET.pub || NET.status !== 'lobby' || PLAY) { NET.autoT = 0; return; }
  NET.autoT += dt; const need = NET.peers.size >= 1 ? 20 : 40;
  NET.autoLeft = Math.max(0, need - NET.autoT);
  if (NET.autoT >= need) { NET.autoT = 0; netStart(); }
}
