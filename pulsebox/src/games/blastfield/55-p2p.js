  /* ----- Blastfield's multiplayer through the room server, kept cheap. The game's room connection is a WebSocket to
     /api/room/CODE; here it is wrapped. Cloudflare bills a room for every second it is awake and counts every message
     sent in, and Blastfield talks a lot (positions, shots, vehicles, breaking blocks). What keeps that small:
     - on the server every Blastfield match shares ONE room (rooms-hub.py in the deploy build), so any number of matches
       cost one room's time;
     - everything a player sends goes out in bundles, messages for one player included (the others skip those), with a
       budget of two bundles a second: plain movement waits about 0.65 s, while a hit, damage, a block break, getting in
       or out, or a sharp turn goes at once if the budget allows, so a player costs at most two messages a second;
     - a bundle is handed over the moment it arrives, each message tagged with how old it is (_ag, in ms), and the game
       moves other players, vehicles and shots on by that much, so they show where they are now, not where they were;
     - nothing is sent while a player is alone in the room (and the game sends no position while you stand still);
     - a daily safety cap on the server: past it, new matches wait until tomorrow (shown plainly here).
     Only the library's own rare messages (pings, start) skip the bundle. The multiplayer library above never knows ----- */
  (() => {
    if (typeof window === 'undefined' || !window.WebSocket || window.WebSocket.bundled) return; const RealWS = window.WebSocket;
    const REG = 650, RATE = 2, CAP = 1.5, MAXB = 11000, now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    // what should not wait: hits, damage, explosions, block breaks, getting in or out, round events, and sharp turns ("u":1)
    const URGENT = /^\{"t":"(E|e|ph|vh|vd|vx|vq|vs|vl|vsl|caught|end|again)"/;
    class RoomSocket {
      constructor(url, prot) {
        if (!/\/api\/room\//.test(String(url))) return new RealWS(url, prot);
        this.readyState = 0; this.onmessage = this.onclose = this.onopen = this.onerror = null; this.q = []; this.qo = []; this.qn = 0; this.qt = 0; this.q0 = 0; this.gone = false; this.me = 0; this.others = 0; this.tk = 1; this.tt = now(); this.qd = 0;
        const w = this.ws = new RealWS(url, prot);
        w.onopen = e => { this.readyState = 1; if (this.onopen) this.onopen(e || {}); };
        w.onmessage = e => { if (this.gone) return; const d = typeof e.data === 'string' ? e.data : '';
          if (d.startsWith('{"t":"_b"')) { let m = null; try { m = JSON.parse(d); } catch (er) {} if (!m || !Array.isArray(m.L)) return;
            // a bundle: hand its messages over at once, each tagged with its age, skipping ones meant for someone else
            m.L.forEach((q, k) => { if (!q || typeof q !== 'object' || (q.to && q.to !== this.me)) return; q.from = m.from; q._ag = Array.isArray(m.a) ? Math.max(0, Math.min(1500, +m.a[k] || 0)) : 0; if (this.onmessage) this.onmessage({ data: JSON.stringify(q) }); });
            return; }
          // the server's daily safety cap is reached: say so plainly (the library would only say the room is full)
          if (d.startsWith('{"t":"cap"')) { if (this.onmessage) this.onmessage({ data: '{"t":"full"}' }); setTimeout(() => { const el = document.getElementById('mp-msg'); if (el) el.textContent = 'Online play is resting until tomorrow (daily limit reached). Solo still works.'; try { if (typeof toast === 'function') toast('Online play is resting until tomorrow - solo still works'); } catch (er) {} }, 0); return; }
          if (d.startsWith('{"t":"hello"') || d.startsWith('{"t":"join"') || d.startsWith('{"t":"leave"')) try { const m = JSON.parse(d); if (m.t === 'hello') { this.me = m.id; this.others = Math.max(0, (m.players || []).length - 1); } else if (m.t === 'join') this.others++; else this.others = Math.max(0, this.others - 1); } catch (er) {}
          if (this.onmessage) this.onmessage(e); };
        w.onclose = e => { clearTimeout(this.qt); this.readyState = 3; if (!this.gone && this.onclose) this.onclose(e); };
        w.onerror = e => { if (this.onerror) this.onerror(e); };
      }
      send(d) { if (this.gone || this.ws.readyState !== 1) return; d = String(d);
        if (d.startsWith('{"t":"mp-') || d.length > 6000) return this.ws.send(d);
        if (this.me && !this.others) return;   // alone in the room: nobody to tell
        if (this.qn + d.length > MAXB) this.flush(true); if (!this.q.length) this.q0 = now();
        this.q.push(d); this.qo.push(Math.round(now() - this.q0)); this.qn += d.length + 8;
        this.plan(URGENT.test(d) || d.includes('"u":1') ? 0 : REG); }
      // the budget: refills at two a second, holds at most one and a half
      refill() { const t = now(); this.tk = Math.min(CAP, this.tk + (t - this.tt) / 1000 * RATE); this.tt = t; }
      // send no later than wait ms after the first message waiting, and never before the budget allows
      plan(wait) { this.refill(); const t = now(), due = Math.max(this.q0 + wait, t + Math.max(0, (1 - this.tk) / RATE * 1000));
        if (this.qt && this.qd <= due) return; clearTimeout(this.qt); this.qd = due; this.qt = setTimeout(() => this.flush(), Math.max(0, due - t)); }
      flush(force) { clearTimeout(this.qt); this.qt = 0; if (this.gone || this.ws.readyState !== 1 || !this.q.length) return;
        this.refill(); if (this.tk < 1 && !force) { this.plan(0); return; } this.tk -= 1;
        const L = this.q, O = this.qo, f = Math.round(now() - this.q0); this.q = []; this.qo = []; this.qn = 0;
        this.ws.send('{"t":"_b","a":[' + O.map(o => f - o).join(',') + '],"L":[' + L.join(',') + ']}'); }
      close(c, r) { if (this.gone) return; this.flush(true); this.gone = true; this.readyState = 3; clearTimeout(this.qt); try { this.ws.onclose = null; this.ws.close(c, r); } catch (e) {} setTimeout(() => { if (this.onclose) this.onclose({ code: c || 1000 }); }, 0); }
    }
    RoomSocket.bundled = 1; RoomSocket.CONNECTING = 0; RoomSocket.OPEN = 1; RoomSocket.CLOSING = 2; RoomSocket.CLOSED = 3; window.WebSocket = RoomSocket;
  })();
