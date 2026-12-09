/* ---------- rooms for 2 or 3 keepers: the host runs the night and tells the others what happened ---------- */
let sendT = 0, posT = 0;
function netSetup() {
  Object.assign(MP.opts, { max: 3, min: 1, bots: 0, custom: true, solo: false,
    onRoster: () => lobbyDraw(), onStatus: s => { $('lobMsg').textContent = s || ''; },
    onStart: (cfg, ros) => { roster = ros.map(r => ({ id: r.id, name: r.name, col: r.col })); ME.id = MP.id; isHost = MP.isHost(); others = {}; showMap(); },
    onMsg: m => {
      switch (m.t) {
        case 'night': N = newNight(m.n, m.seed, m.ids, m.up); beginPlay(); break;
        case 's': if (N && !isHost) { const r = N.r, was = N.done; N = m.N; N.r = r; if (was) N.done = was; if (N.ev && N.ev.length) events(N.ev); N.ev = []; } break;
        case 'u': if (isHost && N) act(N, m.from, m.k); break;
        case 'h': if (isHost && N && N.pl[m.from]) { N.pl[m.from].hold = m.k; if (m.k && N.holder === m.from) N.holder = 0; } break;
        case 'f': if (isHost && N && N.pl[m.from]) N.pl[m.from].floor = m.f; break;
        case 'w': if (isHost && N && N.holder === m.from) N.want = m.a; break;
        case 'p': others[m.from] = m; break;
        case 'ping': ping(m.i, m.from); break;
        case 'map': showMap(); break;
      }
    },
    onLeave: id => {
      if (id === -1 || !MP.online()) { N = null; isHost = true; ME.id = 1; roster = [{ id: 1, name: ME.name, col: '#ffd23f' }]; showTitle('The connection to the room was lost.'); return; }
      const r = roster.find(q => q.id === id); if (r) toast(`${r.name} left the tower`, true); roster = roster.filter(q => q.id !== id); delete others[id]; isHost = MP.isHost(); if (N && isHost) { delete N.pl[id]; if (N.holder === id) N.holder = 0; } lobbyDraw(); mapDraw();
    },
    onHost: () => { isHost = MP.isHost(); if (isHost && mode === 'play') toast('You are running the night now'); mapDraw(); } });
}
function hostNight(n, seed, fake) {
  const ids = MP.online() ? roster.map(r => r.id) : [1, 2, 3].slice(0, fake || 1); if (!MP.online()) { ME.id = 1; isHost = true; }
  N = newNight(n, seed || 1 + Math.floor(Math.random() * 1e9), ids, SAVE.up); if (MP.online()) MP.send({ t: 'night', n, seed: N.seed, ids, up: SAVE.up }); beginPlay();
}
function netFrame(dt) {
  if (!MP.online() || !N || mode === 'menu') { outEv.length = 0; return; }
  sendT -= dt; posT -= dt;
  if (isHost && sendT <= 0) { sendT = .12; const o = Object.assign({}, N); delete o.r; o.ev = outEv; MP.send({ t: 's', N: o }); outEv = []; }
  if (!isHost && N.holder === ME.id && sendT <= 0) { sendT = .08; MP.to(MP.hostId, { t: 'w', a: +ME.a.toFixed(3) }); }
  if (posT <= 0) { posT = .16; MP.send({ t: 'p', x: +ME.x.toFixed(2), z: +ME.z.toFixed(2), a: +ME.a.toFixed(2), f: ME.floor }); }
}
