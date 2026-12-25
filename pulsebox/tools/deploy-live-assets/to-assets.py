#!/usr/bin/env python3
"""Turns a finished live build (made by deploy-live/build.sh in its emergency "embedded" mode, exactly as deployed today)
into the normal static-assets build: pages and media as files in dist/ that Cloudflare serves directly, and a small
worker.js for /api/ and /elite/ only. Run in the build's pulsebox folder:  python3 to-assets.py <repo>
- media: every file in dist/media is taken from the same commit the embedded worker serves it from today (its PIN, or the
  default commit), so players see exactly the same covers, shots and trailers
- /robots.txt, /sitemap.xml and /ads.txt, which the embedded worker answered itself, become files in dist/
"""
import json, os, re, subprocess, sys
REPO = sys.argv[1]
w = open('worker.js', encoding='utf-8').read()
m = re.search(r'const PIN = (\{.*?\}); const RAW', w); assert m, 'PIN not found in the embedded worker'
PIN = json.loads(m.group(1))
m = re.search(r"\(PIN\[path\] \|\| '([0-9a-f]{40})'\)", w); assert m, 'default media commit not found'
DEFAULT = m.group(1)
ads = re.search(r"'google\.com, (pub-\d+), DIRECT, ([0-9a-f]+)\\n'", w)
ids = json.loads(re.search(r'const GAME_IDS = (\[.*?\]);', w).group(1)); elite = json.loads(re.search(r'ELITE_IDS = (\[.*?\]);', w).group(1))
# extra /api/ routes the live build adds to the embedded worker only (Pulse Tokens, Orbitrary, Delivery Disaster rooms, any
# later ones): every "if (...) return <x>Api(...)" line before the main api() call, copied into the small worker below
emb_fetch = w[w.index('export default {'):]; emb_fetch = emb_fetch[:emb_fetch.index('return api(request, env, ctx, GAME_IDS, ELITE);')]
routes = [l.strip() for l in emb_fetch.split('\n') if re.match(r'\s*if \(.*\) return \w+\(request, env', l)]
# the normal build (writes dist/ and the small worker.js; the embedded one is replaced)
subprocess.run(['python3', 'build-worker.py'], check=True)
src0 = open('worker.js', encoding='utf-8').read(); anchor = '    return api(request, env, ctx, GAME_IDS, ELITE);'
assert src0.count(anchor) == 1, 'api() call not found in the small worker'
missing = [r for r in routes if r not in src0]
src0 = src0.replace(anchor, ''.join('    ' + r + '\n' for r in missing) + anchor); open('worker.js', 'w', encoding='utf-8').write(src0)
for r in routes: assert r in src0, 'route not copied: ' + r
print('api routes copied from the embedded worker:', len(missing), [re.search(r'return (\w+)\(', r).group(1) for r in missing])
D = 'dist'
# media from the commits the live site serves them from
same = moved = kept = 0
for n in sorted(os.listdir(os.path.join(D, 'media'))):
    commit = PIN.get('/media/' + n, DEFAULT)
    r = subprocess.run(['git', '-C', REPO, 'show', commit + ':pulsebox/public/media/' + n], capture_output=True)
    if r.returncode != 0: kept += 1; continue   # not at that commit (the embedded worker can't serve it either): keep the built file
    p = os.path.join(D, 'media', n); old = open(p, 'rb').read()
    if old != r.stdout: open(p, 'wb').write(r.stdout); moved += 1
    else: same += 1
# the three small files the embedded worker answered itself (the sitemap lists the hub and every open game page)
open(os.path.join(D, 'robots.txt'), 'w').write('User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /elite/\nDisallow: /bugs.html\nDisallow: /picks.html\n\nSitemap: https://box.pulseform.org/sitemap.xml\n')
urls = ['https://box.pulseform.org/'] + ['https://box.pulseform.org/games/%s.html' % i for i in ids if os.path.exists(os.path.join(D, 'games', i + '.html')) and i not in elite]
open(os.path.join(D, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + '\n'.join('  <url><loc>%s</loc></url>' % u for u in urls) + '\n</urlset>\n')
if ads: open(os.path.join(D, 'ads.txt'), 'w').write('google.com, %s, DIRECT, %s\n' % (ads.group(1), ads.group(2)))
h = open(os.path.join(D, '_headers')).read()
if '/robots.txt' not in h: h += '/robots.txt\n  Cache-Control: public, max-age=3600\n/sitemap.xml\n  Cache-Control: public, max-age=3600\n/ads.txt\n  Cache-Control: public, max-age=3600\n'
open(os.path.join(D, '_headers'), 'w').write(h)
toml = open('wrangler.toml').read(); assert '[assets]' in toml and 'directory = "./dist"' in toml, 'wrangler.toml has no [assets] block'
# the same addresses as today: pages only at their exact .html paths (no redirects of shared /games/x.html links), and the
# home page at / (the worker answers / with index.html; every other page is a plain file)
toml = re.sub(r'^html_handling = .*$', 'html_handling = "none"', toml, flags=re.M)
toml = toml.replace('run_worker_first = ["/api/*", "/elite/*"]', 'run_worker_first = ["/", "/api/*", "/elite/*"]'); assert '"/", "/api/*"' in toml, 'run_worker_first not found'
open('wrangler.toml', 'w').write(toml)
src = open('worker.js', encoding='utf-8').read()
a2 = "    if (!path.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });"
assert src.count(a2) == 1, 'worker asset line not found'
src = src.replace(a2, "    if (path === '/' && env.ASSETS) return env.ASSETS.fetch(new Request(new URL('/index.html', request.url), request));\n" + a2)
open('worker.js', 'w', encoding='utf-8').write(src)
# the hub links games at their .html address, as today
hub = open(os.path.join(D, 'index.html'), encoding='utf-8').read(); hub2 = re.sub(r"file: '(games/[a-z0-9-]+)'", r"file: '\1.html'", hub); open(os.path.join(D, 'index.html'), 'w', encoding='utf-8').write(hub2)
files = sum(len(f) for _, _, f in os.walk(D)); size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(D) for f in fs)
big = [f for r, _, fs in os.walk(D) for f in fs if os.path.getsize(os.path.join(r, f)) > 25 * 1024 * 1024]
assert not big and files < 20000, 'too big for static assets: %s' % big
print('static assets build: %d files, %.1f MB in dist/; media: %d already right, %d taken from their live commit, %d kept; worker.js %d KB' % (files, size / 1048576, same, moved, kept, os.path.getsize('worker.js') // 1024))
