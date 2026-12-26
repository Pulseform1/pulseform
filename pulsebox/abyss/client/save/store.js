// Saving. Three layers: the main copy in this browser (the hub carries it to the player's account), two rolling backups on this device,
// and, when signed in, a checked copy on the server with its own history (server/abyss-server.js).
import { fresh, pack, unpack, sanitize } from '../../shared/save.js';
const MAIN = 'pbx-abyss', BAK = ['abyss-a-recovery', 'abyss-b-recovery'];
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
export class Store {
  constructor(bus) { this.bus = bus; this.cloud = 'off'; this.lastCloud = 0; this.bi = 0; this.recovered = null; }
  async token() { try { const p = window.parent; if (p !== window && p.pbxToken) return await p.pbxToken(); } catch (e) {} return null; }
  // best local copy: main if it is whole, otherwise the newest whole backup
  local() { const m = unpack(ls.get(MAIN) || ''); if (m) return m; const raw = ls.get(MAIN), b = BAK.map(k => unpack(ls.get(k) || '')).filter(Boolean).sort((x, y) => y.rev - x.rev)[0] || null; if (raw && b) this.recovered = 'backup'; return b; }
  async load() { let a = this.local(); const t = await Promise.race([this.token(), new Promise(k => setTimeout(() => k(null), 2500))]); if (t) { try { const r = await fetch('/api/abyss/save', { headers: { authorization: 'Bearer ' + t }, signal: AbortSignal.timeout?.(6000) }); if (r.ok) { const j = await r.json(); this.cloud = 'ok'; const c = j.save ? sanitize(j.save) : null; if (c && (!a || c.rev > a.rev || (c.made !== a.made && c.saved > a.saved))) { a = c; this.recovered = null; } } else if (r.status !== 404) this.cloud = 'bad'; } catch (e) { this.cloud = 'bad'; } } return a; }
  save(s, now) { s.rev++; s.plays = s.rev; s.saved = Date.now(); const str = pack(s), ok = ls.set(MAIN, str); if (s.rev % 4 === 0 || now) { ls.set(BAK[this.bi], str); this.bi ^= 1; } if (!ok) this.bus.emit('notice', 'This browser is not letting the game save. Check private browsing or storage settings.'); if (now) try { if (window.parent !== window) window.parent.postMessage({ pbx: 'save' }, location.origin); } catch (e) {} if (this.cloud === 'ok' && (now || Date.now() - this.lastCloud > 90000)) this.push(s); this.bus.emit('saved', ok); return ok; }
  async push(s, keep) { if (this.busy) return; this.busy = true; this.lastCloud = Date.now(); try { const t = await this.token(); if (t) { const r = await fetch('/api/abyss/save', { method: 'PUT', headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' }, body: JSON.stringify({ save: s }), keepalive: !!keep }); if (r.status === 409) { const j = await r.json().catch(() => ({})); this.bus.emit('cloudrefused', j.error); } this.cloud = r.ok ? 'ok' : r.status === 409 ? 'ok' : 'bad'; } } catch (e) { this.cloud = 'bad'; } this.busy = false; }
  reset(o) { const old = ls.get(MAIN); if (old) ls.set('abyss-old-recovery', old); return fresh(o); }
  exists() { return !!this.local(); }
}
