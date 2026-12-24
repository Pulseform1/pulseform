"""The home page without its Daily Challenge and Elite Games boxes (the owner's wish, Dec 24): the leaderboard box has the row
to itself. Only the boxes go: daily scores, streaks and the Elite page keep working. To bring them back, drop the call in build.sh."""
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
m = re.search(r'<button class="xcard el"[^>]*id="xEl".*?</button>', s, re.S)
assert m and 'xLb' not in m.group(0) and len(m.group(0)) < 1200, 'the Elite box was not where it used to be'
s = s.replace(m.group(0), '', 1)
i = s.rindex('</style>', 0, s.index('id="extras"'))
s = s[:i] + "  #dailyCard { display: none !important; } .extras { grid-template-columns: minmax(0, 1fr) !important; grid-template-areas: 'lb' !important; }\n" + s[i:]
open(p, 'w', encoding='utf8').write(s)
