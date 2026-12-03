# Legend Maker past 99: the Arena keeps ratings up to 105, and matches legends over 99 against each other first.
# Usage: python3 beyond-arena.py path/to/api.js   (edits it in place; safe to run twice)
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
R = [("r: c.r.map(v => int(v, 30, 99, 50)), O: int(c.O, 30, 99, 50),", "r: c.r.map(v => int(v, 30, 105, 50)), O: int(c.O, 30, 105, 50),"),
     ("const me = this.sql.exec('SELECT rating FROM arena WHERE id = ?', q.get('id') || '').toArray()[0], rt = me ? me.rating : 1000;\n      for (const [cond, args] of [['sport = ? AND ABS(rating - ?) <= 250', [sport, rt]], ['sport = ?', [sport]], ['1 = 1', []]]) {",
      "const me = this.sql.exec('SELECT rating, ovr FROM arena WHERE id = ?', q.get('id') || '').toArray()[0], rt = me ? me.rating : 1000, bey = me && me.ovr >= 100 ? 1 : 0;   // legends past 99 meet each other first\n      for (const [cond, args] of [['sport = ? AND (ovr >= 100) = ? AND ABS(rating - ?) <= 250', [sport, bey, rt]], ['sport = ? AND (ovr >= 100) = ?', [sport, bey]], ['sport = ? AND ABS(rating - ?) <= 250', [sport, rt]], ['sport = ?', [sport]], ['1 = 1', []]]) {")]
for a, b in R:
    if b in s: continue
    assert s.count(a) == 1, a[:60]; s = s.replace(a, b)
open(p, 'w', encoding='utf8').write(s)
print('beyond-arena applied to', p)
