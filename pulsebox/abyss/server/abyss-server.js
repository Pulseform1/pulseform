// ABYSS save service. One Durable Object per account. It only wakes when a request arrives (no timers, no sockets), so an idle player costs nothing.
//   GET  /api/abyss/save               -> { save, at, older: [{ id, at, notes, rank, day, secs }] }      save is null for a new account
//   PUT  /api/abyss/save { save, replace? } -> { ok, at }  |  409 { code, error, save }  when it clashes with the copy held here
//   POST /api/abyss/restore { id }     -> { save, at, older }                                            goes back to an earlier version
// Whatever a player sends is cleaned (sanitize: unknown fields dropped, every number inside its limits) and compared with the copy already
// held here (plausible: could real play have produced this since then?) before it replaces anything. Earlier versions are kept.
import { sanitize, plausible, notesOf, rankOf } from '../shared/save.js'; import { dayAt } from '../shared/clock.js';
export const MAX_CHARS = 60000, GAP_MS = 2500, BURST = 4, ARCHIVE_MS = 600000, KEEP_NEW = 3, KEEP_DAYS = 4;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
const say = { 'older save': 'A newer save is already on your account.', 'progress went backwards': 'The save on your account is further along.', 'other voyage': 'Your account holds a different voyage.' };

// `who` is the verified account id (or null). The caller checks the sign-in token; this module never sees it.
export async function abyssApi(req, env, url, who) {
  const p = url.pathname; if (p !== '/api/abyss/save' && p !== '/api/abyss/restore') return json({ error: 'There is nothing here.' }, 404);
  if (!who) return json({ error: 'Sign in to keep your save online.' }, 401); if (!(p.endsWith('save') ? ['GET', 'PUT'] : ['POST']).includes(req.method)) return json({ error: 'That is not how this works.' }, 405);
  let body; if (req.method !== 'GET') { if (+(req.headers.get('content-length') || 0) > MAX_CHARS) return json({ error: 'That save is too big.' }, 413); body = await req.text(); if (body.length > MAX_CHARS) return json({ error: 'That save is too big.' }, 413); }
  return env.ABYSS_SAVE.get(env.ABYSS_SAVE.idFromName(who)).fetch('https://abyss' + p, { method: req.method, body });
}

export class AbyssSave {
  constructor(ctx) { this.db = ctx.storage; this.last = 0; this.left = BURST; }
  async fetch(req) {
    if (req.method === 'GET') return this.read(); let b; try { b = JSON.parse(await req.text()); } catch (e) { return json({ error: 'That could not be read.' }, 400); } if (!b || typeof b !== 'object') return json({ error: 'That could not be read.' }, 400);
    return new URL(req.url).pathname.endsWith('/restore') ? this.restore(String(b.id || '')) : this.write(b);
  }
  // a copy kept by an older version of the game is brought up to date when it is read
  async current() { const c = await this.db.get('cur'); if (!c) return null; const save = sanitize(c.save); return save ? { at: c.at, save } : null; }
  async read(extra) { const c = await this.current(), older = (await this.db.get('older') || []).filter(o => 'notes' in o); return json({ save: c?.save || null, at: c?.at || 0, older, ...extra }); }
  async write(b) {
    const now = Date.now(); this.left = Math.min(BURST, this.left + (now - this.last) / GAP_MS); this.last = now; if (this.left < 1) return json({ code: 'wait', error: 'Saving too often.' }, 429);   // a few quick saves are fine (a note, then closing the page); a stream of them is not
    const next = sanitize(b.save); if (!next) return json({ error: 'That is not an ABYSS save.' }, 400);
    const cur = await this.current(), same = cur && cur.save.made === next.made; let why = null;
    if (cur && !same && !b.replace) why = 'other voyage'; else { why = plausible(same ? cur.save : null, next, now - (cur?.at || 0)); if (b.replace && same && (why === 'older save' || why === 'progress went backwards')) why = null; }
    if (why) return json({ code: why, error: say[why] || 'The server could not accept this save.', save: say[why] ? cur.save : undefined }, 409);
    this.left -= 1; if (cur) await this.archive(cur, !same || !!b.replace); await this.db.put('cur', { at: now, save: next }); return json({ ok: true, at: now });
  }
  // keeps the last few versions (at least ten minutes apart) and then one a day
  async archive(cur, force) {
    const older = await this.db.get('older') || []; if (older[0] && (older[0].at === cur.at || (!force && cur.at - older[0].at < ARCHIVE_MS))) return; const s = cur.save, id = cur.at.toString(36); await this.db.put('v:' + id, s); older.unshift({ id, at: cur.at, notes: notesOf(s), rank: rankOf(s.best).name, day: dayAt(s.t) + 1, secs: Math.round(s.secs) });
    const keep = [], days = new Set(), drop = []; older.forEach((o, i) => { const d = Math.floor(o.at / 864e5); if (i < KEEP_NEW || (!days.has(d) && keep.length < KEEP_NEW + KEEP_DAYS)) keep.push(o); else drop.push('v:' + o.id); days.add(d); }); if (drop.length) await this.db.delete(drop); await this.db.put('older', keep);
  }
  async restore(id) { const v = /^[a-z0-9]{1,12}$/.test(id) ? await this.db.get('v:' + id) : null, s = v && sanitize(v); if (!s) return json({ error: 'That version is gone.' }, 404); const cur = await this.current(); if (cur) { await this.archive(cur, true); s.rev = Math.max(s.rev, cur.save.rev) + 1; } await this.db.put('cur', { at: Date.now(), save: s }); return this.read(); }
}
