// Online play over the site's shared room relay (/api/room/CODE, the Rooms Durable Object in api.js): up to 8 players,
// 4-character codes, and a host chosen by the server (it moves to the next player if the host leaves).
// The host runs the rules, the bots and the minigame things; every player moves their own character and sends it 15x a second.
// the relay lives on box.pulseform.org; local files and the workers.dev testing site use it from there
const WSHOST = /(^|\.)pulseform\.org$/.test(location.hostname) ? location.host : 'box.pulseform.org';
const NET = { ws: null, code: '', id: 0, hostId: 0, peers: new Map(), stT: 0, snapT: 0, lobby: null, pub: false, status: 'off', inMatch: false, retry: 0 };
const PUBLIC_CODES = ['MMQ1', 'MMQ2', 'MMQ3', 'MMQ4', 'MMQ5', 'MMQ6', 'MMQ7', 'MMQ8'];
const CHATS = ['Nice one!', 'Oops!', 'Come at me!', 'GG!', 'Help!', 'Watch this!', 'So close!', 'Rematch?', 'LOL', 'Follow me!'];
function netSend(m) { if (NET.ws && NET.ws.readyState === 1) try { NET.ws.send(JSON.stringify(m)); } catch (e) {} }
const newRoomCode = () => { const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += C[R.int(C.length)]; return s; };
async function roomInfo(code) { try { const r = await fetch(`https://${WSHOST}/api/room/${code}`, { cache: 'no-store' }); if (!r.ok) return null; return await r.json(); } catch (e) { return null; } }
async function hostRoom() { for (let i = 0; i < 5; i++) { const c = newRoomCode(); const info = await roomInfo(c); if (info && info.players === 0) return joinRoom(c); if (info === null) return joinRoom(c); } toast('Could not find a free room code. Try again.'); }
// Quick Play: join the first public room with space, or open one
async function quickPlay() {
  NET.pub = true; setNetStatus('Looking for a public room…');
  let empty = null;
  for (const c of PUBLIC_CODES) {
    const info = await roomInfo(c);
    if (info === null) { toast('Online play is not reachable right now.'); setNetStatus(''); return; }
    if (info.players > 0 && info.players < 8 && (!info.game || info.game === GAME_ID)) return joinRoom(c, true);
    if (info.players === 0 && !empty) empty = c;
  }
  if (empty) return joinRoom(empty, true);
  toast('Every public room is full. Try a private room!');
}
function joinRoom(code, pub = false) {
  code = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(code)) { toast('Room codes are 4 letters or numbers.'); return; }
  leaveRoom(true);
  NET.code = code; NET.pub = pub; NET.status = 'connecting'; setNetStatus('Connecting…');
  let ws;
  try { ws = new WebSocket(`wss://${WSHOST}/api/room/${code}?n=${encodeURIComponent(S.nm)}&g=${GAME_ID}`); } catch (e) { toast('Could not connect.'); return; }
  NET.ws = ws;
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } netMsg(m); };
  ws.onclose = () => { if (NET.ws !== ws) return; NET.ws = null; NET.status = 'off'; if (G.online) { toast('Disconnected from the room.'); G.online = false; if (G.screen === 'game') { G.match = null; setScreen('menu'); } else renderScreen(); } };
  ws.onerror = () => { if (NET.status === 'connecting') toast('Could not reach the room server.'); };
}
function leaveRoom(quiet) {
  if (NET.ws) { const w = NET.ws; NET.ws = null; try { w.close(); } catch (e) {} }
  NET.peers.clear(); NET.status = 'off'; G.online = false; NET.inMatch = false;
  if (!quiet) renderScreen();
}
function netPlayer(id) { return G.players.find(p => p.id === id); }
function myHi() { return { t: 'hi', name: S.nm, look: S.look, col: BODY_COLS[S.look.col] || PLAYER_COLS[0], v: VERSION }; }
function netMsg(m) {
  switch (m.t) {
    case 'hello':
      NET.id = m.id; NET.hostId = m.host; NET.status = 'in'; G.online = true; G.myId = m.id;
      NET.peers.clear(); for (const p of m.players) if (p.id !== m.id) NET.peers.set(p.id, { id: p.id, name: p.name, look: null });
      netSend(myHi());
      if (NET.id === NET.hostId) NET.lobby = { mode: NET.pub ? 'mayhem' : 'party', bots: NET.pub ? 0 : 2, rounds: 5, startAt: 0 };
      setScreen('lobby'); sfx('ding');
      break;
    case 'full': toast('That room is full (8 players).'); leaveRoom(); break;
    case 'join': NET.peers.set(m.id, { id: m.id, name: m.name, look: null }); netSend(Object.assign(myHi(), { to: m.id })); toast(`${m.name} joined!`); sfx('pop');
      if (NET.id === NET.hostId) { netSend({ t: 'lobby', l: NET.lobby }); if (NET.inMatch && G.match) netSend({ t: 'spec', to: m.id, mode: G.match.mode, seed: G.match.seed, plan: G.match.plan, i: G.match.i - 1, roster: rosterOut() }); }
      renderLobby(); break;
    case 'leave': { const p = NET.peers.get(m.id); NET.peers.delete(m.id); if (p) toast(`${p.name} left.`); const pl = netPlayer(m.id); if (pl) { pl.out = true; pl.left = true; if (G.host && G.match) { pl.bot = true; pl.remote = false; pl.name += ' (bot)'; pl.out = false; } } renderLobby(); break; }
    case 'host': NET.hostId = m.id; if (m.id === NET.id) { G.host = true; toast('You are the host now.'); for (const p of G.players) if (p.bot) p.remote = false; if (!NET.lobby) NET.lobby = { mode: 'party', bots: 2, rounds: 5, startAt: 0 }; } renderLobby(); break;
    case 'hi': { const p = NET.peers.get(m.from) || { id: m.from }; p.name = cleanName(m.name); p.look = sanitizeLook(m.look); p.col = /^#[0-9a-f]{6}$/i.test(m.col) ? m.col : PLAYER_COLS[0]; NET.peers.set(m.from, p); renderLobby(); break; }
    case 'lobby': if (m.from === NET.hostId) { NET.lobby = m.l; renderLobby(); } break;
    case 'chat': { const pl = netPlayer(m.from); const txt = CHATS[m.i | 0]; if (pl && txt) pl.say = { txt, t: 2.5 }; else if (txt) toast(`${(NET.peers.get(m.from) || {}).name || 'Someone'}: ${txt}`); sfx('pop', { p: 1.3 }); break; }
    case 'match': if (m.from === NET.hostId) clientStartMatch(m, false); break;
    case 'spec': if (m.from === NET.hostId) clientStartMatch(m, true); break;
    case 'step': if (m.from === NET.hostId && G.match) { G.match.i = m.i + 1; G.match.cur = G.match.plan[m.i]; runStep(G.match.plan[m.i], m.seed); } break;
    case 'st': { const p = netPlayer(m.from); if (p && p.remote) { p.net.buf.push(m); if (p.net.buf.length > 4) p.net.buf.shift(); } break; }
    case 'snap': if (m.from === NET.hostId && !G.host) applySnap(m); break;
    case 'act': if (G.host) { const p = netPlayer(m.from); if (p && !p.out) { if (G.mg && G.mg.action) { if (G.mg.action(G, p) === false && G.mg.shove !== false) {} } else if (G.roam) roamAct(p); } } break;
    case 'hit': if (G.host) { const a = netPlayer(m.from), q = netPlayer(m.q); if (a && q && !q.out && dist(a.x, a.y, q.x, q.y) < 2.5) hitPlayer(a, q, clamp(+m.vx || 0, -12, 12), clamp(+m.vy || 0, -12, 12)); } break;
    case 'fall': if (G.host && G.mg && G.mg.onFall) { const p = netPlayer(m.from); if (p && !p.out) G.mg.onFall(G, p); } break;
    case 'kb': if (m.to === NET.id && G.me) knock(G.me, clamp(+m.vx || 0, -30, 30), clamp(+m.vy || 0, -30, 30), clamp(+m.stun || .8, 0, 3), clamp(+m.vz || 5, 0, 20)); break;
    case 'tp': if (m.to === NET.id && G.me) { G.me.x = +m.x; G.me.y = +m.y; G.me.z = +m.z || 0; G.me.vx = G.me.vy = G.me.vz = 0; G.camSnap = true; } break;
    case 'stat': if (m.to === NET.id && ['coins', 'golds', 'cartm', 'secrets'].includes(m.k)) { stat(m.k, clamp(m.n | 0 || 1, 1, 50)); if (m.snd) sfx(m.snd); } break;
    case 'end': if (m.from === NET.hostId) clientEnd(m.sum); break;
    case 'toLobby': if (m.from === NET.hostId) { NET.inMatch = false; G.match = null; G.mg = null; setScreen('lobby'); } break;
  }
}
function sanitizeLook(l) {
  const o = {}; l = l || {};
  for (const k of ['outfit', 'hat', 'acc', 'trail', 'victory']) o[k] = COS[l[k]] && COS[l[k]].t === { outfit: 'outfit', hat: 'hat', acc: 'acc', trail: 'trail', victory: 'victory' }[k] ? l[k] : null;
  o.outfit = o.outfit || 'o_tee'; o.hat = o.hat || 'h_none'; o.acc = o.acc || 'a_none'; o.trail = o.trail || 't_none'; o.victory = o.victory || 'v_jump';
  o.skin = clamp(l.skin | 0, 0, SKINS.length - 1); o.col = clamp(l.col | 0, 0, BODY_COLS.length - 1);
  return o;
}
function rosterOut() { return G.players.map(p => ({ id: p.id, team: p.team, slot: p.slot, bot: p.bot, name: p.name, look: p.look, col: p.col })); }
// host: start an online match with everyone in the room plus bots
function hostStartMatch() {
  if (!G.online || NET.id !== NET.hostId) return;
  const l = NET.lobby;
  G.host = true; G.players = [];
  const me = makeLocalPlayer(); me.id = NET.id; G.players.push(me); G.me = me;
  for (const pe of NET.peers.values()) G.players.push(makePlayer({ id: pe.id, name: pe.name || 'Player', remote: true, look: pe.look || BOT_LOOKS(), col: pe.col || PLAYER_COLS[G.players.length % 8] }));
  const want = Math.min(8, G.players.length + (l.bots | 0));
  addBots(Math.max(0, want - G.players.length));
  NET.inMatch = true;
  startMatch(l.mode || 'party', { rounds: l.rounds || 5 });
}
function clientStartMatch(m, spectating) {
  G.host = false; NET.inMatch = true;
  G.players = (m.roster || []).slice(0, 8).map(r => makePlayer({ id: r.id, name: r.id === NET.id ? S.nm : cleanName(r.name), local: r.id === NET.id, remote: r.id !== NET.id, bot: !!r.bot, look: r.id === NET.id ? Object.assign({}, S.look) : sanitizeLook(r.look), col: r.col, team: r.team | 0, slot: r.slot | 0 }));
  G.players.forEach(p => { if (p.team == null) p.team = -1; });
  if (m.mode !== 'team') G.players.forEach(p => { p.team = -1; });
  G.me = G.players.find(p => p.local) || null;
  if (!G.me) { G.spectating = true; }
  G.match = { mode: m.mode, plan: m.plan, i: 0, seed: m.seed, teams: m.mode === 'team', teamScore: [0, 0], played: [], clock: m.mode === 'mayhem' ? 300 : 0 };
  setScreen('game');
  if (spectating && m.i >= 0) { G.match.i = m.i + 1; runStep(m.plan[m.i], m.seed + (m.i + 1) * 101); toast('Match in progress: you are watching. You will join the next one!'); }
}
// the host's snapshot: round state, entities, players' scores and the bots' positions
const r2 = v => typeof v === 'number' ? Math.round(v * 100) / 100 : v;
function packEnt(e) { const o = {}; for (const k in e) { if (k[0] === '_') continue; const v = e[k]; if (typeof v === 'function') continue; o[k] = typeof v === 'number' ? r2(v) : v; } return o; }
function sendSnap() {
  const s = {}; for (const k in G.s) if (k[0] !== '_') s[k] = G.s[k];
  const m = {
    t: 'snap', s, e: G.ents.map(packEnt),
    p: G.players.map(p => [p.id, r2(p.rs), Math.round(p.score), p.out ? 1 : 0, p.frozen ? 1 : 0, p.tag || '', r2(p.speedMul), p.hold || '', p.team]),
    b: G.players.filter(p => p.bot).map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.vx), r2(p.vy), r2(p.vz), r2(p.face), p.onGround ? 1 : 0, p.anim.pose || '', r2(p.stun)]),
    ev: G.events.map(e => [e.id, r2(e.t), r2(e.left)]), mc: G.match ? r2(G.match.clock) : 0, rt: r2(G.roamT || 0), ts: G.match ? G.match.teamScore : null
  };
  const str = JSON.stringify(m);
  if (str.length > 15500) { m.e = m.e.slice(0, 40); }
  netSend(m);
}
function applySnap(m) {
  const prevPhase = G.s && G.s.phase;
  G.s = m.s || {};
  if (G.s.phase !== prevPhase) onPhaseChange(prevPhase, G.s.phase);
  // entities: keep the same objects so they glide between snapshots
  const old = new Map(G.ents.map(e => [e.id, e])), next = [];
  for (const ne of m.e || []) {
    const e = old.get(ne.id);
    if (e && e.k === ne.k) { const px = e.x, py = e.y, pz = e.z; Object.assign(e, ne); e._tx = ne.x; e._ty = ne.y; e._tz = ne.z; e.x = px; e.y = py; e.z = pz; next.push(e); }
    else { ne._tx = ne.x; ne._ty = ne.y; ne._tz = ne.z; next.push(ne); }
  }
  G.ents = next;
  for (const a of m.p || []) { const p = netPlayer(a[0]); if (!p) continue; p.rs = a[1]; p.score = a[2]; p.out = !!a[3]; p.frozen = !!a[4]; p.tag = a[5]; if (!p.local || true) p.speedMul = a[6]; p.hold = a[7] || null; p.team = a[8]; }
  for (const b of m.b || []) { const p = netPlayer(b[0]); if (!p) continue; p.net.buf.push({ x: b[1], y: b[2], z: b[3], vx: b[4], vy: b[5], vz: b[6], f: b[7], g: !!b[8], p: b[9], st: b[10] }); if (p.net.buf.length > 4) p.net.buf.shift(); }
  syncEvents(m.ev || []);
  if (G.match) { G.match.clock = m.mc; if (m.ts) G.match.teamScore = m.ts; }
  G.roamT = m.rt;
}
function netEntLerp(dt) { const k = 1 - Math.exp(-12 * dt); for (const e of G.ents) if (e._tx != null) { if (Math.abs(e._tx - e.x) > 5 || Math.abs(e._ty - e.y) > 5) { e.x = e._tx; e.y = e._ty; e.z = e._tz; } e.x += (e._tx - e.x) * k; e.y += (e._ty - e.y) * k; e.z += ((e._tz || 0) - (e.z || 0)) * k; } }
// clients run the phase banners themselves when the host's phase changes
function onPhaseChange(a, b) {
  if (!G.mg) return;
  if (b === 'count') hideIntro();
  if (b === 'play') bus.emit('go');
  if (b === 'done') bus.emit('roundDone', G.s.res || []);
}
function netTick(dt) {
  if (!G.online || !NET.ws) return;
  NET.stT -= dt; NET.snapT -= dt;
  const me = G.me;
  if (me && NET.stT <= 0 && G.screen === 'game') { NET.stT = 1 / 15; netSend({ t: 'st', x: r2(me.x), y: r2(me.y), z: r2(me.z), vx: r2(me.vx), vy: r2(me.vy), vz: r2(me.vz), f: r2(me.face), g: me.onGround ? 1 : 0, p: me.anim.pose || '', st: r2(me.stun) }); }
  if (G.host && NET.snapT <= 0 && G.screen === 'game' && G.match) { NET.snapT = G.netDirty ? 1 / 12 : 1 / 8; G.netDirty = false; sendSnap(); }
}
function clientEnd(sum) {
  // build the same summary screen from the host's numbers
  for (const o of sum.order || []) { const p = netPlayer(o.id); if (p) { p.score = o.score; p._hl = o.hl; } }
  const order = G.players.slice().sort((a, b) => b.score - a.score), me = G.me;
  const myPlace = me ? order.indexOf(me) + 1 : 0;
  const won = G.match && G.match.teams ? sum.teamWin === (me && me.team) : myPlace === 1;
  const out = { mode: G.match ? G.match.mode : 'party', order: order.map(p => ({ id: p.id, name: p.name, score: Math.round(p.score), col: p.col, look: p.look, local: p.local, team: p.team, hl: p._hl || '' })), awards: (sum.awards || []).map(a => { const p = netPlayer(a.id) || {}; return { name: a.name, who: p.name || '?', id: a.id, line: a.line, col: p.col, look: p.look }; }), place: myPlace, won, teamWin: sum.teamWin, teamScore: sum.teamScore };
  if (me) { const mp = Math.round(me.score); const xp = 120 + Math.round(mp / 18) + (won ? 120 : 0), bucks = 60 + Math.round(mp / 12) + (won ? 100 : 0); out.xp = xp; out.bucks = bucks; stat('matches'); stat('points', mp); stat('online'); if (won) stat('wins'); reward(xp, bucks); }
  G.lastSummary = out; G.match = null; G.mg = null; NET.inMatch = false;
  showSummary(out);
}
function sendChat(i) { netSend({ t: 'chat', i }); if (G.me) G.me.say = { txt: CHATS[i], t: 2.5 }; sfx('pop', { p: 1.3 }); }
