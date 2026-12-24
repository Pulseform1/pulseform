#!/usr/bin/env python3
"""Pulse Wednesday's link to the Pulsebox leaderboard. Usage: python3 players-wed.py players.js

Adds to the Players Durable Object (internal routes only: the public /api/players/* router never reaches them):
  /wedgrant  { ev, uid, amt }   pays a Pulse Wednesday reward as leaderboard credits, once per (event, player)
  /wedrevoke { ev, uid }        takes a reward back (a player disqualified after the close)
  /wedcheck  { uid }            { name, onBoard }: the username, and whether the account has a Pulse Score yet
  /avs       { uids }           { uid: avatar look } for the avatars table (lb-avatars.py)
  /wedcredits { uids }          { uid: credits }
Credits are added on top of the Pulse Score: when they are paid (the board row moves at once) and every time the score
is worked out again (/stats).
"""
import sys
p = sys.argv[1]
s = open(p, encoding='utf8').read()
assert 'wedgrant' not in s, 'already added'


def rep(a, b):
    global s
    assert s.count(a) == 1, 'anchor not found once: ' + a[:70]
    s = s.replace(a, b)


rep("      CREATE INDEX IF NOT EXISTS board_score ON board (score DESC, at ASC);",
    "      CREATE INDEX IF NOT EXISTS board_score ON board (score DESC, at ASC);\n"
    "      CREATE TABLE IF NOT EXISTS credits (uid TEXT PRIMARY KEY, total INTEGER NOT NULL);\n"
    "      CREATE TABLE IF NOT EXISTS wedgrants (ev TEXT NOT NULL, uid TEXT NOT NULL, amt INTEGER NOT NULL, at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (ev, uid));\n"
    "      CREATE TABLE IF NOT EXISTS avatars (uid TEXT PRIMARY KEY, cfg TEXT NOT NULL, at INTEGER NOT NULL);")
rep("      Object.assign(b, pulseScore(b.s, prev ? JSON.parse(prev.st) : null, prev ? (now - prev.at) / 3600000 : 0));",
    "      Object.assign(b, pulseScore(b.s, prev ? JSON.parse(prev.st) : null, prev ? (now - prev.at) / 3600000 : 0));\n"
    "      { const cr = this.one('SELECT total FROM credits WHERE uid = ?', b.uid); if (cr) b.score += cr.total; }   // Pulse Wednesday rewards")
rep("    if (p === '/me') {",
    """    if (p === '/wedgrant') {   // Pulse Wednesday: a top-three reward, paid once per (event, player)
      const amt = Math.max(0, Math.min(100000, Math.floor(+b.amt || 0))), ev = String(b.ev), uid = String(b.uid);
      // no await between the check and the writes: nothing else runs in this object meanwhile, so a repeat can't pay twice
      if (!this.one('SELECT 1 FROM wedgrants WHERE ev = ? AND uid = ?', ev, uid)) {
        this.sql.exec('INSERT INTO wedgrants (ev, uid, amt, at) VALUES (?, ?, ?, ?)', ev, uid, amt, now);
        this.sql.exec('INSERT INTO credits (uid, total) VALUES (?, ?) ON CONFLICT(uid) DO UPDATE SET total = total + excluded.total', uid, amt);
        this.sql.exec('UPDATE board SET score = score + ? WHERE uid = ?', amt, uid); this.cache = null;
      }
      return json({ ok: true, credits: (this.one('SELECT total FROM credits WHERE uid = ?', String(b.uid)) || { total: 0 }).total });
    }
    if (p === '/wedrevoke') {
      const g = this.one('SELECT amt, revoked FROM wedgrants WHERE ev = ? AND uid = ?', String(b.ev), String(b.uid));
      if (g && !g.revoked) { this.sql.exec('UPDATE wedgrants SET revoked = 1 WHERE ev = ? AND uid = ?', String(b.ev), String(b.uid));
        this.sql.exec('UPDATE credits SET total = MAX(0, total - ?) WHERE uid = ?', g.amt, String(b.uid)); this.sql.exec('UPDATE board SET score = MAX(0, score - ?) WHERE uid = ?', g.amt, String(b.uid)); this.cache = null; }
      return json({ ok: true });
    }
    if (p === '/wedcheck') { const n = this.one('SELECT name FROM names WHERE uid = ?', String(b.uid)); return json({ name: n ? n.name : null, onBoard: !!this.one('SELECT 1 FROM board WHERE uid = ?', String(b.uid)) }); }
    if (p === '/avs') { const out = {}; for (const u of (Array.isArray(b.uids) ? b.uids : []).slice(0, 50)) { const a = this.one('SELECT cfg FROM avatars WHERE uid = ?', String(u)); if (a) try { out[u] = JSON.parse(a.cfg); } catch (e) {} } return json(out); }
    if (p === '/wedcredits') { const out = {}; for (const u of (Array.isArray(b.uids) ? b.uids : []).slice(0, 100)) { const c = this.one('SELECT total FROM credits WHERE uid = ?', String(u)); out[u] = c ? c.total : 0; } return json(out); }
    if (p === '/me') {""")
open(p, 'w', encoding='utf8').write(s)
print('Pulse Wednesday rewards linked to the leaderboard in', p)
