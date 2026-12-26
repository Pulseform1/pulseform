// Saving. Three layers: the main copy in this browser (the hub carries it to the player's account), two rolling backups on this device,
// and, when signed in, a checked copy on the server with its own history (server/abyss-server.js).
import { fresh, pack, unpack, sanitize, newer } from '../../shared/save.js';
const MAIN = 'pbx-abyss', BAK = ['abyss-a-recovery', 'abyss-b-recovery'], OLD = 'abyss-old-recovery', API = '/api/abyss/';
const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
export class Store {
  constructor(bus) { this.bus = bus; this.cloud = 'off'; this.lastCloud = 0; this.bi = 0; this.recovered = null; this.clash = null; this.older = []; this.replace = false; }
  // a sign-in token from the Pulsebox page around the game, when there is one
  async token() { try { const p = window.parent; if (p !== window && p.pbxToken) return await p.pbxToken(); } catch (e) {} return null; }
  async call(what, method, body, keep) { const t = await Promise.race([this.token(), new Promise(k => setTimeout(() => k(null), 2500))]); if (!t) return null; const r = await fetch(API + what, { method, headers: { authorization: 'Bearer ' + t, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body), keepalive: !!keep, signal: AbortSignal.timeout?.(8000) }); let j = {}; try { j = await r.json(); } catch (e) {} return { ok: r.ok, status: r.status, j }; }
  // best local copy: main if it is whole, otherwise the newest whole backup
  local() { const m = unpack(ls.get(MAIN) || ''); if (m) return m; const raw = ls.get(MAIN), b = BAK.map(k => unpack(ls.get(k) || '')).filter(Boolean).sort((x, y) => y.rev - x.rev)[0] || null; if (raw && b) this.recovered = 'backup'; return b; }
  async load() {
    const a = this.local(); let c = null; try { const r = await this.call('save', 'GET'); if (r?.ok && 'save' in r.j) { this.cloud = 'ok'; this.older = r.j.older || []; c = r.j.save ? sanitize(r.j.save) : null; } else if (r && r.status !== 404) this.cloud = 'bad'; } catch (e) { this.cloud = 'bad'; }
    if (!c) return a; const w = newer(a, c); if (w === 'a') return a; if (w === 'b') { if (a && a.rev) ls.set(OLD, pack(a)); this.recovered = null; return c; } this.clash = { mine: a, theirs: c }; return a;
  }
  // the player picked one of two copies that went separate ways; the other one is kept as a backup
  settle(which) { this.latest = null; const { mine, theirs } = this.clash; this.clash = null; this.cloud = 'ok'; const s = which === 'mine' ? mine : theirs, o = which === 'mine' ? theirs : mine; ls.set(OLD, pack(o)); if (which === 'mine') { s.rev = Math.max(s.rev, o.rev); this.replace = true; } ls.set(MAIN, pack(s)); return s; }
  save(s, now) {
    this.latest = s; s.rev++; s.plays = s.rev; s.saved = Date.now(); const str = pack(s), ok = ls.set(MAIN, str); if (s.rev % 4 === 0 || now) { ls.set(BAK[this.bi], str); this.bi ^= 1; } if (!ok) this.bus.emit('notice', 'This browser is not letting the game save. Check private browsing or storage settings.');
    if (now) try { if (window.parent !== window) window.parent.postMessage({ pbx: 'save' }, location.origin); } catch (e) {} if (this.cloud !== 'off' && !this.clash && (now || Date.now() - this.lastCloud > 150000)) this.push(s, now); this.bus.emit('saved', ok); return ok;
  }
  // try again later, unless something else has been loaded or started in the meantime
  later(sec) { clearTimeout(this.rt); this.rt = setTimeout(() => { if (this.latest && !this.clash && this.cloud !== 'off') this.push(this.latest); }, sec * 1000); }
  async push(s, keep) {
    if (this.busy) { this.again = s; return; } this.busy = true; this.lastCloud = Date.now(); const replace = this.replace; let bad = false;
    try { const r = await this.call('save', 'PUT', { save: s, replace }, keep); if (r) { if (r.ok) { this.cloud = 'ok'; this.fails = 0; clearTimeout(this.rt); if (replace) this.replace = false; } else if (r.status === 409) { const t = r.j.save ? sanitize(r.j.save) : null; this.cloud = 'refused'; if (t) { this.clash = { mine: s, theirs: t }; this.bus.emit('notice', 'Your Pulsebox account holds a save that went another way. It was left alone. You can choose between them on the title screen.'); } } else if (r.status === 429) this.later(3); else { this.cloud = 'bad'; bad = r.status >= 500; } } } catch (e) { this.cloud = 'bad'; bad = true; }
    if (bad) { this.fails = (this.fails || 0) + 1; this.later(Math.min(180, 8 * 2 ** this.fails)); }
    this.busy = false; const a = this.again; this.again = null; if (a && !this.clash && a !== s) this.push(a, keep);
  }
  reset(o) { this.latest = null; const old = ls.get(MAIN); if (old && unpack(old)) ls.set(OLD, old); this.replace = true; return fresh(o); }
  // earlier versions the player can go back to: the ones on the account, then the ones on this device
  versions() { const seen = new Set(), l = [...BAK, OLD].map(k => ({ k, s: unpack(ls.get(k) || '') })).filter(o => o.s && o.s.secs > 30 && !seen.has(o.s.made + ':' + o.s.rev) && seen.add(o.s.made + ':' + o.s.rev)); return [...this.older.map(o => ({ id: o.id, at: o.at, level: o.level, day: o.day, coins: o.coins, on: 'account' })), ...l.map(o => ({ s: o.s, at: o.s.saved, on: 'device' }))].sort((a, b) => b.at - a.at); }
  async goBack(v) { this.latest = null; const cur = this.local(); let s = v.s; if (v.id) { const r = await this.call('restore', 'POST', { id: v.id }).catch(() => null); if (!r?.ok) return null; s = sanitize(r.j.save); this.older = r.j.older || []; } else if (s) { if (cur) s.rev = Math.max(s.rev, cur.rev) + 1; this.replace = true; } if (!s) return null; if (cur) ls.set(OLD, pack(cur)); ls.set(MAIN, pack(s)); return s; }
}
