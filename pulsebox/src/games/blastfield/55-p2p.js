  /* ----- Blastfield's multiplayer through the room server, kept cheap. The game's room connection is a WebSocket to
     /api/room/CODE; here it is wrapped. Cloudflare bills a room for every second it is awake and counts every message
     sent in, and Blastfield talks a lot (positions, shots, vehicles, breaking blocks). What keeps that small:
     - on the server every Blastfield match shares ONE room (rooms-hub.py in the deploy build), so any number of matches
       cost one room's time;
     - everything a player sends goes out twice a second as one bundle, messages for one player included (the others
       skip those), so a player costs at most two messages a second whatever they are doing;
     - each bundle carries when each message in it was made, and the receiving game plays them back on that timing, so
       movement stays smooth, about half a second behind;
     - nothing is sent while a player is alone in the room (and the game sends no position while you stand still).
     Only the library's own rare messages (pings, start) skip the bundle. The multiplayer library above never knows ----- */
  (() => {
    if (typeof window === 'undefined' || !window.WebSocket || window.WebSocket.bundled) return; const RealWS = window.WebSocket;
    const EVERY = 500, MAXB = 11000, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    class RoomSocket {
      constructor(url, prot) {
        if (!/\/api\/room\//.test(String(url))) return new RealWS(url, prot);
        this.readyState = 0; this.onmessage = this.onclose = this.onopen = this.onerror = null; this.q = []; this.qo = []; this.qn = 0; this.qt = 0; this.q0 = 0; this.gone = false; this.me = 0; this.others = 0;
        const w = this.ws = new RealWS(url, prot);
        w.onopen = e => { this.readyState = 1; if (this.onopen) this.onopen(e || {}); };
        w.onmessage = e => { if (this.gone) return; const d = typeof e.data === 'string' ? e.data : '';
          if (d.startsWith('{"t":"_b"')) { let m = null; try { m = JSON.parse(d); } catch (er) {} if (!m || !Array.isArray(m.L)) return;
            // a bundle: play its messages back on the timing they were made, skipping ones meant for someone else
            m.L.forEach((q, k) => { if (!q || typeof q !== 'object' || (q.to && q.to !== this.me)) return; q.from = m.from; const out = JSON.stringify(q), at = Array.isArray(m.o) ? Math.max(0, Math.min(1500, +m.o[k] || 0)) : 0;
              const go = () => { if (!this.gone && this.onmessage) this.onmessage({ data: out }); }; if (at > 0) setTimeout(go, at); else go(); });
            return; }
          if (d.startsWith('{"t":"hello"') || d.startsWith('{"t":"join"') || d.startsWith('{"t":"leave"')) try { const m = JSON.parse(d); if (m.t === 'hello') { this.me = m.id; this.others = Math.max(0, (m.players || []).length - 1); } else if (m.t === 'join') this.others++; else this.others = Math.max(0, this.others - 1); } catch (er) {}
          if (this.onmessage) this.onmessage(e); };
        w.onclose = e => { clearTimeout(this.qt); this.readyState = 3; if (!this.gone && this.onclose) this.onclose(e); };
        w.onerror = e => { if (this.onerror) this.onerror(e); };
      }
      send(d) { if (this.gone || this.ws.readyState !== 1) return; d = String(d);
        if (d.startsWith('{"t":"mp-') || d.length > 6000) return this.ws.send(d);
        if (this.me && !this.others) return;   // alone in the room: nobody to tell
        if (this.qn + d.length > MAXB) this.flush(); if (!this.q.length) this.q0 = now();
        this.q.push(d); this.qo.push(Math.round(now() - this.q0)); this.qn += d.length + 8; if (!this.qt) this.qt = setTimeout(() => this.flush(), EVERY); }
      flush() { clearTimeout(this.qt); this.qt = 0; const L = this.q, O = this.qo; this.q = []; this.qo = []; this.qn = 0; if (this.gone || this.ws.readyState !== 1 || !L.length) return;
        this.ws.send(L.length === 1 ? L[0] : '{"t":"_b","o":[' + O.join(',') + '],"L":[' + L.join(',') + ']}'); }
      close(c, r) { if (this.gone) return; this.flush(); this.gone = true; this.readyState = 3; clearTimeout(this.qt); try { this.ws.onclose = null; this.ws.close(c, r); } catch (e) {} setTimeout(() => { if (this.onclose) this.onclose({ code: c || 1000 }); }, 0); }
    }
    RoomSocket.bundled = 1; RoomSocket.CONNECTING = 0; RoomSocket.OPEN = 1; RoomSocket.CLOSING = 2; RoomSocket.CLOSED = 3; window.WebSocket = RoomSocket;
  })();
