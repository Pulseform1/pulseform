#!/usr/bin/env python3
"""Avatars on the Pulsebox leaderboard. Usage: python3 lb-avatars.py public/index.html players.js

- players.js (the Players Durable Object): an 'avatars' table keeps each player's avatar look (the creator's settings,
  never a picture, so only creator items can be shown); POST /api/players/avatar <- { cfg } saves yours (signed in, with a
  username); GET /api/players/top adds 'av' (the look) to the top 3.
- index.html: the page sends your look when it changes, and the podium's top 3 show their avatar instead of the initial
  (players with no avatar keep their initial). The pictures are drawn by the creator in a hidden frame (?render=1).
"""
import sys

page, pj = sys.argv[1], sys.argv[2]


def rep(s, a, b, n=1):
    assert s.count(a) == n, 'anchor not found %d time(s): %s' % (n, a[:70])
    return s.replace(a, b)


# ---- server
s = open(pj, encoding='utf8').read()
assert 'avatars' not in s, 'already added'
s = rep(s, "      CREATE INDEX IF NOT EXISTS board_score ON board (score DESC, at ASC);`);",
        "      CREATE INDEX IF NOT EXISTS board_score ON board (score DESC, at ASC);\n      CREATE TABLE IF NOT EXISTS avatars (uid TEXT PRIMARY KEY, cfg TEXT NOT NULL, at INTEGER NOT NULL);`);")
s = rep(s, "const rows = this.sql.exec('SELECT n.name, b.level,", "const rows = this.sql.exec('SELECT b.uid, n.name, b.level,")
s = rep(s, "this.cache = { top: rows.map((r, i) => ({ rank: i + 1, ...r })),",
        "this.cache = { top: rows.map(({ uid, ...r }, i) => { const o = { rank: i + 1, ...r }; if (i < 3) { const a = this.one('SELECT cfg FROM avatars WHERE uid = ?', uid); if (a) try { o.av = JSON.parse(a.cfg); } catch (e) {} } return o; }),")
s = rep(s, "    if (p === '/me') {",
        """    if (p === '/avatar') {   // your avatar's look for the leaderboard (the creator's settings; a page only ever draws creator items from it)
      if (!this.one('SELECT 1 FROM names WHERE uid = ?', b.uid)) return json({ error: 'name first' }, 409);
      const prev = this.one('SELECT at FROM avatars WHERE uid = ?', b.uid);
      if (prev && now - prev.at < 5000) return json({ error: 'slow down' }, 429);
      if (b.cfg === null) { this.sql.exec('DELETE FROM avatars WHERE uid = ?', b.uid); this.cache = null; return json({ ok: true }); }
      const c = b.cfg && typeof b.cfg === 'object' && !Array.isArray(b.cfg) ? JSON.stringify(b.cfg) : '';
      if (!c || c.length > 6000) return json({ error: 'bad avatar' }, 400);
      this.sql.exec('INSERT INTO avatars (uid, cfg, at) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET cfg = excluded.cfg, at = excluded.at', b.uid, c, now);
      this.cache = null; return json({ ok: true });
    }
    if (p === '/me') {""")
s = rep(s, "  if (sub === 'stats') return stub.fetch(",
        "  if (sub === 'avatar') return stub.fetch('https://p/avatar', { method: 'POST', body: JSON.stringify({ uid: who.uid, cfg: b.cfg === undefined ? undefined : b.cfg }) });\n  if (sub === 'stats') return stub.fetch(")
s = rep(s, "//   POST /api/players/stats ", "//   POST /api/players/avatar      <- { cfg } -> { ok }             (your avatar's look, shown on the podium when you're top 3; cfg null removes it)\n//   POST /api/players/stats ")
open(pj, 'w', encoding='utf8').write(s)

# ---- page: the podium
s = open(page, encoding='utf8').read()
assert 'pbxLbAvatars' not in s, 'already added'
s = rep(s, "</ul></section>`;\n  }", "</ul></section>`;\n    if (B && window.pbxLbAvatars) window.pbxLbAvatars(top.slice(0, 3));\n  }")
JS = r"""
<style id="lbav-style">
  .pod .av .av-pic { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 50%; object-fit: cover; }
  .pod .av.has-pic { color: transparent; }
  .pod .av .crown { z-index: 1; }
</style>
<script id="lbav-script">
/* LEADERBOARD AVATARS: your avatar's look goes to the board when it changes; the podium's top 3 show theirs (drawn by
   the creator in a hidden frame), and anyone without an avatar keeps their initial. */
(() => {
  const API = /^https?:/.test(location.protocol) ? '' : 'https://box.pulseform.org';
  const user = () => { try { return window.pbxUser ? window.pbxUser() : null; } catch (e) { return null; } };
  const look = () => { try { const a = JSON.parse(localStorage.getItem('avatar') || 'null'); return a && a.cfg ? a.cfg : null; } catch (e) { return null; } };
  // ---- send your look (once per change, per account)
  let sending = false;
  async function send() {
    const u = user(), cfg = look(); if (!u || !cfg || sending || !window.pbxToken) return;
    const mark = u.uid + '|' + JSON.stringify(cfg); let last = ''; try { last = localStorage.getItem('pbx-av-sent') || ''; } catch (e) {}
    if (last === mark) return;
    sending = true;
    try { const t = await window.pbxToken(); if (!t) return;
      const r = await fetch(API + '/api/players/avatar', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify({ cfg }) });
      if (r.ok) try { localStorage.setItem('pbx-av-sent', mark); } catch (e) {}
    } catch (e) {} finally { sending = false; }
  }
  addEventListener('pbx-sync-done', () => setTimeout(send, 1500));
  addEventListener('pbx-auth', () => setTimeout(send, 4000));
  addEventListener('message', e => { if (e.origin === location.origin && e.data && (e.data.pbx === 'avatar-done' || e.data.pbx === 'avatar-saved')) setTimeout(send, 800); });
  setTimeout(send, 8000);
  // ---- the podium
  const pics = new Map(); let frame = null, ready = false, queue = [], seq = 0;
  const keyOf = cfg => JSON.stringify(cfg);
  function paint(list) {
    document.querySelectorAll('#lbRoot .lbv-podium .pod').forEach(pod => {
      const r = +((pod.className.match(/\bp(\d)\b/) || [])[1]), p = list[r - 1], av = pod.querySelector('.av'); if (!av || !p || !p.av) return;
      const src = pics.get(keyOf(p.av)); if (!src) return;
      let img = av.querySelector('.av-pic'); if (!img) { img = document.createElement('img'); img.className = 'av-pic'; img.alt = ''; av.appendChild(img); }
      if (img.src !== src) img.src = src; av.classList.add('has-pic'); av.setAttribute('aria-label', p.name + "'s avatar");
    });
  }
  function ask(items, list) {
    if (!frame) { frame = document.createElement('iframe'); frame.hidden = true; frame.tabIndex = -1; frame.setAttribute('aria-hidden', 'true'); frame.title = 'Leaderboard pictures'; frame.src = '/avatar-studio.html?site=1&render=1'; document.body.appendChild(frame); }
    queue.push({ id: ++seq, items, list }); flush();
  }
  function flush() { if (!ready || !frame) return; for (const q of queue.splice(0)) frame.contentWindow.postMessage({ pbx: 'avatar-render-req', id: q.id, items: q.items }, location.origin); }
  let lastList = [];
  addEventListener('message', e => {
    if (e.origin !== location.origin || !e.data) return;
    if (e.data.pbx === 'avatar-render-ready') { ready = true; flush(); }
    else if (e.data.pbx === 'avatar-render' && Array.isArray(e.data.out)) { for (const o of e.data.out) if (o.icon && /^data:image\/(webp|jpeg|png);base64,/.test(o.icon)) pics.set(o.k, o.icon); paint(lastList); }
  });
  window.pbxLbAvatars = list => {
    lastList = list; paint(list);
    const need = list.filter(p => p && p.av && typeof p.av === 'object' && !pics.has(keyOf(p.av))).map(p => ({ k: keyOf(p.av), cfg: p.av }));
    if (need.length) ask(need, list);
  };
})();
</script>
"""
s = s.rstrip() + '\n' + JS
open(page, 'w', encoding='utf8').write(s)
print('leaderboard avatars added to', page, 'and', pj)
