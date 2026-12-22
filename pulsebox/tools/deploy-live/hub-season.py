"""Seasonal themes on the hub page (Christmas now; others later), from pulsebox/season/. Only the hub page: games are
never touched. What shows and when is set in season/season.config.json (mode "auto" = each theme in its own dates,
by the visitor's local date; "off"; or a theme id to force it on). See season/README.md.
  python3 hub-season.py public/index.html
Not part of build.sh yet: it goes live only when the owner says so."""
import json, os, sys

p = sys.argv[1]
s = open(p, encoding='utf8').read()
assert 'pfs-boot' not in s, 'hub-season: already added'
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'season')
rd = lambda n: open(os.path.join(D, n), encoding='utf8').read()

cfg = json.loads(rd('season.config.json'))
cfg = {'mode': cfg.get('mode', 'auto'), 'themes': cfg.get('themes', {})}
themes = [t for t in cfg['themes'] if os.path.exists(os.path.join(D, t + '.js'))]
cfg['themes'] = {t: cfg['themes'][t] for t in themes}

def safe(js): return js.replace('</', '<\\/')   # nothing in the inlined code can close its <script> early

head = ('<script id="pfs-boot">window.PF_SEASON_CFG=' + safe(json.dumps(cfg, separators=(',', ':'))) + ';\n' + safe(rd('season-boot.js')) + '</script>\n' +
        ''.join('<style id="pfs-' + t + '">\n' + rd(t + '.css') + '</style>\n' for t in themes if os.path.exists(os.path.join(D, t + '.css'))))
tail = '<script id="pfs-run">\n' + ''.join(safe(rd(t + '.js')) for t in themes) + safe(rd('season.js')) + '</script>\n'

at = s.find('</head>')
if at < 0:   # the hub leaves out <head>: go after the last <style> of the page's own head, before its first <div
    at = s.find('<div')
    at = s.rfind('</style>', 0, at) + len('</style>\n') if s.rfind('</style>', 0, at) >= 0 else at
s = s[:at] + head + s[at:]
end = s.rfind('</body>')
s = s[:end] + tail + s[end:] if end >= 0 else s.rstrip('\n') + '\n' + tail
open(p, 'w', encoding='utf8').write(s)
print('season: added', ', '.join(themes) or 'nothing', '(mode ' + cfg['mode'] + ')')
