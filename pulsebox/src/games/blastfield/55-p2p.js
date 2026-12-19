  /* ----- Blastfield's multiplayer through the room server, kept cheap. The game's room connection is a WebSocket to
     /api/room/CODE; here it is wrapped. Cloudflare bills a room for every second it is awake and counts every message
     sent in, and Blastfield talks a lot (positions, shots, vehicles, breaking blocks). Two things keep that small:
     on the server every Blastfield match shares ONE room (rooms-hub.py in the deploy build), so any number of matches
     cost one room's time; and what each player sends to everyone is bundled and sent four times a second as one message
     instead of dozens. Messages for one player only still go at once. The multiplayer library above never knows ----- */
  (() => {
    if (typeof window === 'undefined' || !window.WebSocket || window.WebSocket.bundled) return; const RealWS = window.WebSocket;
    const EVERY = 250, MAXB = 11000;
    class RoomSocket {
      constructor(url, prot) {
        if (!/\/api\/room\//.test(String(url))) return new RealWS(url, prot);
        this.readyState = 0; this.onmessage = this.onclose = this.onopen = this.onerror = null; this.q = []; this.qn = 0; this.qt = 0; this.gone = false;
        const w = this.ws = new RealWS(url, prot);
        w.onopen = e => { this.readyState = 1; if (this.onopen) this.onopen(e || {}); };
        // a bundle from someone else is unpacked into the messages it carries, each stamped with who sent it
        w.onmessage = e => { if (!this.onmessage) return; let m = null; if (typeof e.data === 'string' && e.data.startsWith('{"t":"_b"')) try { m = JSON.parse(e.data); } catch (er) {}
          if (m && Array.isArray(m.L)) { for (const q of m.L) if (q && typeof q === 'object') { q.from = m.from; this.onmessage({ data: JSON.stringify(q) }); } } else this.onmessage(e); };
        w.onclose = e => { clearTimeout(this.qt); this.readyState = 3; if (!this.gone && this.onclose) this.onclose(e); };
        w.onerror = e => { if (this.onerror) this.onerror(e); };
      }
      send(d) { if (this.gone || this.ws.readyState !== 1) return; d = String(d);
        if (/"to":/.test(d) || d.length > 6000) return this.ws.send(d);
        if (this.qn + d.length > MAXB) this.flush(); this.q.push(d); this.qn += d.length + 1; if (!this.qt) this.qt = setTimeout(() => this.flush(), EVERY); }
      flush() { clearTimeout(this.qt); this.qt = 0; const L = this.q; this.q = []; this.qn = 0; if (this.gone || this.ws.readyState !== 1 || !L.length) return;
        this.ws.send(L.length === 1 ? L[0] : '{"t":"_b","L":[' + L.join(',') + ']}'); }
      close(c, r) { if (this.gone) return; this.flush(); this.gone = true; this.readyState = 3; clearTimeout(this.qt); try { this.ws.onclose = null; this.ws.close(c, r); } catch (e) {} setTimeout(() => { if (this.onclose) this.onclose({ code: c || 1000 }); }, 0); }
    }
    RoomSocket.bundled = 1; RoomSocket.CONNECTING = 0; RoomSocket.OPEN = 1; RoomSocket.CLOSING = 2; RoomSocket.CLOSED = 3; window.WebSocket = RoomSocket;
  })();
