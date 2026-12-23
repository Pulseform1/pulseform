  /* ---------- playing online ---------- */
  // The room's players take the seats in the order they joined: White, Black, then Chaos. Empty seats get bots, run by
  // the host. Every device plays every move and chaos action in the same order (n counts them), so all boards agree.
  function netOpen() {
    const s = SV(), chaos = s.mode === 'chaos';
    Object.assign(MP.opts, {
      max: chaos ? 3 : 2, min: 1, bots: 1, solo: false,
      config: () => ({ mode: s.mode, lv: 1, clock: s.clock | 0 }),
      onStart: (cfg, roster) => {
        const seats = [0, 1, 2].map(i => { const r = roster[i]; if (!r) return { kind: 'bot', lv: cfg.lv, name: 'Bot' }; return { kind: r.bot ? 'bot' : r.id === MP.id ? 'me' : 'net', lv: cfg.lv, name: r.name, id: r.id }; });
        newGame(cfg.mode || 'classic', seats, true, cfg.clock | 0);
      },
      onMsg: m => {
        // a message from the other player ends any highlights being watched
        if (G && G.reel) endReel(G.reel);
        if (!G || !G.online) return;
        if (rateMsg(m)) return;
        if (m.t === 'mv' && m.n === G.n) { const mv = legal(G.P).find(o => uciOf(o) === m.u); if (mv) { if (G.clock && m.ck != null) G.clock[G.P.side] = m.ck; doMove(mv, true); } }
        else if (m.t === 'cx' && m.n === G.n) doChaosAct(m.a, true);
        else if (m.t === 'resign') resign(m.s);
      },
      onLeave: id => {
        if (G && G.reel) endReel(G.reel);
        if (!G || !G.online) return;
        const s2 = G.seats.findIndex(o => o.id === id && o.kind === 'net'); if (s2 < 0) return;
        G.seats[s2] = { kind: 'bot', lv: 1, name: 'Bot (' + G.seats[s2].name + ' left)' }; note(SEATN[s2] + ' left: a bot takes over.');
      },
      onClose: () => { screen = 'menu'; },
    });
    screen = 'lobby'; MP.show();
  }
