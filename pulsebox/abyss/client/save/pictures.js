// The pictures themselves. They are too big for the save, so they stay in this browser (IndexedDB); the save only remembers what is on them.
const DB = 'abyss-pictures', T = 'p';
export class Pictures {
  constructor() { this.urls = new Map(); this.mem = new Map(); this.made = 0; }
  open() { return this.db ||= new Promise((ok, no) => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(T); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked')); } catch (e) { no(e); } }).catch(() => null); }
  key(i) { return this.made + ':' + i; }
  async run(mode, f) { const d = await this.open(); if (!d) return null; return new Promise(ok => { try { const t = d.transaction(T, mode), r = f(t.objectStore(T)); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => ok(null); } catch (e) { ok(null); } }); }
  async put(i, blob) { this.mem.set(this.key(i), blob); await this.run('readwrite', s => s.put(blob, this.key(i))); if (this.mem.size > 24) this.mem.delete(this.mem.keys().next().value); }
  async get(i) { const k = this.key(i); return this.mem.get(k) || await this.run('readonly', s => s.get(k)); }
  // an address for an <img>, or null when the picture is not on this device
  async url(i) { const k = this.key(i); if (this.urls.has(k)) return this.urls.get(k); const b = await this.get(i); if (!b) return null; const u = URL.createObjectURL(b); this.urls.set(k, u); if (this.urls.size > 120) { const [a, c] = this.urls.entries().next().value; URL.revokeObjectURL(c); this.urls.delete(a); } return u; }
  async drop(i) { const k = this.key(i), u = this.urls.get(k); if (u) { URL.revokeObjectURL(u); this.urls.delete(k); } this.mem.delete(k); await this.run('readwrite', s => s.delete(k)); }
  // throw away pictures of other voyages and of this one that no longer have a line in the save
  async tidy(keep) { const all = await this.run('readonly', s => s.getAllKeys()) || [], ok = new Set(keep.map(i => this.key(i))), mine = this.made + ':'; const old = all.filter(k => String(k).startsWith(mine) ? !ok.has(k) : false); for (const k of old) await this.run('readwrite', s => s.delete(k)); if (all.length > 600) for (const k of all.filter(k => !String(k).startsWith(mine)).slice(0, all.length - 500)) await this.run('readwrite', s => s.delete(k)); }
}
