  /* ----- Blastfield goes player to player first, so it costs the room server (Cloudflare's paid-by-the-second rooms)
     nothing. The game's room connection is a WebSocket to /api/room/CODE; here that is wrapped. The first player in a
     room code becomes the room itself: their browser does what the server would (hands out ids, says who joined and
     left, passes messages on), and everyone else connects straight to them. Only finding each other goes through a free
     public introduction service (PeerJS). The room server is the backup, used only if that service cannot be reached, and there every Blastfield match shares ONE room (rooms are billed per awake second, so five matches cost the same as one).
     The multiplayer library above never knows the difference ----- */
  (() => {
    if (typeof window === 'undefined' || !window.WebSocket || window.WebSocket.p2p) return; const RealWS = window.WebSocket;
    const PJ = 'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js', ONLY = new Set(['hello', 'join', 'leave', 'host', 'full']), MAXP = 8;
    let pjP = null; const loadPJ = () => pjP || (pjP = new Promise((res, rej) => { if (window.Peer) return res(); const s = document.createElement('script'); s.src = PJ; s.onload = res; s.onerror = () => { pjP = null; rej(); }; document.head.appendChild(s); }));
    class RoomSocket {
      constructor(url, prot) { this.readyState = 0; this.onmessage = this.onclose = this.onopen = this.onerror = null; this.mode = 'ws'; this.gone = false;
        if (!/\/api\/room\//.test(String(url))) return new RealWS(url, prot);
        const u = new URL(url); this.code = u.pathname.split('/').pop(); this.name = (u.searchParams.get('n') || 'Player').slice(0, 20); this.game = (u.searchParams.get('g') || 'game').replace(/[^a-z0-9-]/g, '');
        this.url = url; this.mode = 'p2p'; this.direct();
      }
      // the backup: the room server (all Blastfield matches share one room there, kept apart by their code)
      server() { if (this.gone) return; this.mode = 'ws'; try { this.peer && this.peer.destroy(); } catch (e) {} this.peer = null;
        try { if (typeof toast === 'function') toast('Direct connect unavailable: using the room server'); } catch (e) {}
        let heard = false; const w = this.ws = new RealWS(this.url);
        w.onopen = () => { if (this.mode === 'ws') { this.readyState = 1; if (this.onopen) this.onopen({}); } };
        w.onmessage = e => { heard = true; clearTimeout(this.t); if (this.mode !== 'ws' || !this.onmessage) return; let m = null; try { m = JSON.parse(e.data); } catch (er) {} if (m && m.t === '_b' && Array.isArray(m.L)) { for (const q of m.L) if (q && typeof q === 'object') { q.from = m.from; this.onmessage({ data: JSON.stringify(q) }); } } else this.onmessage(e); };
        w.onclose = e => { clearTimeout(this.t); if (this.mode !== 'ws' || this.gone) return; this.readyState = 3; if (this.onclose) this.onclose(e); };
        w.onerror = () => {};
        this.t = setTimeout(() => { if (!heard && !this.gone && this.mode === 'ws') { w.onclose = null; try { w.close(); } catch (e) {} this.fail(); } }, 8000);
      }
      send(d) { if (this.gone) return; if (this.mode === 'ws') { if (this.ws.readyState !== 1) return; if (/"to":/.test(d) || d.length > 6000) return this.ws.send(d); if (this.q && (this.q.n || 0) + d.length > 11000) this.flush(); const q = this.q || (this.q = []); q.push(d); q.n = (q.n || 0) + d.length + 1; if (!this.qt) this.qt = setTimeout(() => this.flush(), 250); } else if (this.room) this.route(d, 1); else if (this.conn && this.conn.open) this.conn.send(d); }
      // the backup server bills by message: what goes to everyone is sent four times a second, bundled as one
      flush() { clearTimeout(this.qt); this.qt = 0; const L = this.q || []; this.q = []; if (this.gone || !this.ws || this.ws.readyState !== 1 || !L.length) return; this.ws.send(L.length === 1 ? L[0] : '{"t":"_b","L":[' + L.join(',') + ']}'); }
      close() { if (this.gone) return; this.gone = true; this.readyState = 3; clearTimeout(this.t); try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) {} try { if (this.peer) this.peer.destroy(); } catch (e) {} setTimeout(() => { if (this.onclose) this.onclose({ code: 1000 }); }, 0); }
      local(m) { const s = typeof m === 'string' ? m : JSON.stringify(m); setTimeout(() => { if (!this.gone && this.onmessage) this.onmessage({ data: s }); }, 0); }
      fail() { if (this.gone) return; this.gone = true; this.readyState = 3; try { if (this.peer) this.peer.destroy(); } catch (e) {} if (this.onclose) this.onclose({ code: 1006 }); }
      async direct() { if (this.gone) return; this.mode = 'p2p'; try { await loadPJ(); } catch (e) { return this.server(); } if (this.gone) return;
        const hid = 'pbx-' + this.game + '-' + this.code; let p, up = false;
        try { p = this.peer = new window.Peer(hid, { debug: 0 }); } catch (e) { return this.server(); }
        const t0 = setTimeout(() => { if (!up && !this.gone && this.mode === 'p2p') this.server(); }, 9000);
        p.on('open', () => { up = true; clearTimeout(t0); this.asRoom(p); });
        p.on('error', err => { const ty = err && err.type; if (ty === 'unavailable-id') { up = true; clearTimeout(t0); try { p.destroy(); } catch (e) {} this.asGuest(hid); } else if (!up) { clearTimeout(t0); if (this.mode === 'p2p') this.server(); } });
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
        p.on('open', () => { const c = this.conn = p.connect(hid, { metadata: { n: this.name }, serialization: 'json' }); const tg = setTimeout(() => { if (this.readyState !== 1 && !this.gone) { try { if (typeof toast === 'function') toast('Could not reach the host directly'); } catch (e) {} this.fail(); } }, 15000); c.on('open', () => { clearTimeout(tg); this.readyState = 1; }); c.on('data', d => this.local(d)); c.on('close', () => this.fail()); c.on('error', () => this.fail()); });
        p.on('error', () => this.fail()); }
    }
    RoomSocket.p2p = 1; RoomSocket.CONNECTING = 0; RoomSocket.OPEN = 1; RoomSocket.CLOSING = 2; RoomSocket.CLOSED = 3; window.WebSocket = RoomSocket;
  })();
