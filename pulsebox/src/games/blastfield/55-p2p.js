  /* ----- when the room server is down: players' computers connect straight to each other. The game's room connection
     is a WebSocket to /api/room/CODE; here that is wrapped. It tries the server first, as always. If the server will not
     open the room (an error, or nothing heard in 6 s), the first player in becomes the room itself: their browser does
     what the server would (hands out ids, says who joined and left, passes messages on), and everyone else connects to
     them directly. Only finding each other goes through a public introduction service (PeerJS); the game itself goes
     player to player. The multiplayer library above never knows the difference ----- */
  (() => {
    if (typeof window === 'undefined' || !window.WebSocket || window.WebSocket.p2p) return; const RealWS = window.WebSocket;
    const PJ = 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js', ONLY = new Set(['hello', 'join', 'leave', 'host', 'full']), MAXP = 8;
    let pjP = null; const loadPJ = () => pjP || (pjP = new Promise((res, rej) => { if (window.Peer) return res(); const s = document.createElement('script'); s.src = PJ; s.onload = res; s.onerror = () => { pjP = null; rej(); }; document.head.appendChild(s); }));
    class RoomSocket {
      constructor(url, prot) { this.readyState = 0; this.onmessage = this.onclose = this.onopen = this.onerror = null; this.mode = 'ws'; this.gone = false;
        if (!/\/api\/room\//.test(String(url))) return new RealWS(url, prot);
        const u = new URL(url); this.code = u.pathname.split('/').pop(); this.name = (u.searchParams.get('n') || 'Player').slice(0, 20); this.game = (u.searchParams.get('g') || 'game').replace(/[^a-z0-9-]/g, '');
        let heard = false; const w = this.ws = new RealWS(url);
        w.onopen = () => { if (this.mode === 'ws') { this.readyState = 1; if (this.onopen) this.onopen({}); } };
        w.onmessage = e => { heard = true; clearTimeout(this.t); if (this.mode === 'ws' && this.onmessage) this.onmessage(e); };
        w.onclose = e => { clearTimeout(this.t); if (this.mode !== 'ws' || this.gone) return; if (!heard) return this.direct(); this.readyState = 3; if (this.onclose) this.onclose(e); };
        w.onerror = () => {};
        this.t = setTimeout(() => { if (!heard && !this.gone && this.mode === 'ws') { w.onclose = null; try { w.close(); } catch (e) {} this.direct(); } }, 6000);
      }
      send(d) { if (this.gone) return; if (this.mode === 'ws') { if (this.ws.readyState === 1) this.ws.send(d); } else if (this.room) this.route(d, 1); else if (this.conn && this.conn.open) this.conn.send(d); }
      close() { if (this.gone) return; this.gone = true; this.readyState = 3; clearTimeout(this.t); try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) {} try { if (this.peer) this.peer.destroy(); } catch (e) {} setTimeout(() => { if (this.onclose) this.onclose({ code: 1000 }); }, 0); }
      local(m) { const s = typeof m === 'string' ? m : JSON.stringify(m); setTimeout(() => { if (!this.gone && this.onmessage) this.onmessage({ data: s }); }, 0); }
      fail() { if (this.gone) return; this.gone = true; this.readyState = 3; try { if (this.peer) this.peer.destroy(); } catch (e) {} if (this.onclose) this.onclose({ code: 1006 }); }
      async direct() { if (this.gone) return; this.mode = 'p2p'; try { await loadPJ(); } catch (e) { return this.fail(); } if (this.gone) return;
        try { if (typeof toast === 'function') toast('Room server busy: connecting players directly'); } catch (e) {}
        const hid = 'pbx-' + this.game + '-' + this.code; let p;
        try { p = this.peer = new window.Peer(hid, { debug: 0 }); } catch (e) { return this.fail(); }
        p.on('open', () => this.asRoom(p));
        p.on('error', err => { if (err && err.type === 'unavailable-id') { try { p.destroy(); } catch (e) {} this.asGuest(hid); } else if (!this.readyState || this.readyState === 0) this.fail(); });
      }
      // this browser is the room: it is player 1 and the host
      asRoom(p) { const R = this.room = { next: 2, conns: new Map() }; this.readyState = 1;
        this.local({ t: 'hello', id: 1, host: 1, players: [{ id: 1, name: this.name }] });
        p.on('connection', c => { c.on('open', () => {
          if (R.conns.size + 1 >= MAXP) { try { c.send(JSON.stringify({ t: 'full' })); } catch (e) {} setTimeout(() => c.close(), 300); return; }
          const id = R.next++, nm = String((c.metadata && c.metadata.n) || 'Player').slice(0, 20); R.conns.set(id, { c, name: nm });
          c.send(JSON.stringify({ t: 'hello', id, host: 1, players: [{ id: 1, name: this.name }].concat([...R.conns].map(([i, q]) => ({ id: i, name: q.name }))) }));
          this.cast({ t: 'join', id, name: nm }, id); c.on('data', d => this.route(d, id)); const bye = () => { if (R.conns.delete(id)) this.cast({ t: 'leave', id }); }; c.on('close', bye); c.on('error', bye); }); });
        p.on('disconnected', () => { try { if (!this.gone) p.reconnect(); } catch (e) {} });
      }
      // what the room server does with a message: stamp who sent it, then to one player or to everyone else
      route(d, from) { let m; try { m = JSON.parse(d); } catch (e) { return; } if (!m || typeof m !== 'object' || ONLY.has(m.t)) return; m.from = from;
        if (m.to) { if (m.to === 1) this.local(m); else { const q = this.room.conns.get(m.to); if (q) try { q.c.send(JSON.stringify(m)); } catch (e) {} } } else this.cast(m, from); }
      cast(m, except) { const s = JSON.stringify(m); if (except !== 1) this.local(s); for (const [i, q] of this.room.conns) if (i !== except) try { q.c.send(s); } catch (e) {} }
      // someone else is the room: connect straight to them
      asGuest(hid) { if (this.gone) return; let p; try { p = this.peer = new window.Peer('pbx-g-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), { debug: 0 }); } catch (e) { return this.fail(); }
        p.on('open', () => { const c = this.conn = p.connect(hid, { metadata: { n: this.name }, serialization: 'json' }); c.on('open', () => { this.readyState = 1; }); c.on('data', d => this.local(d)); c.on('close', () => this.fail()); c.on('error', () => this.fail()); });
        p.on('error', () => this.fail()); }
    }
    RoomSocket.p2p = 1; RoomSocket.CONNECTING = 0; RoomSocket.OPEN = 1; RoomSocket.CLOSING = 2; RoomSocket.CLOSED = 3; window.WebSocket = RoomSocket;
  })();
