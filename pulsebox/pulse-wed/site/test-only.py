#!/usr/bin/env python3
"""TEST SITE ONLY (never in a live build): lets the test site's pretend accounts sign in. The server accepts their
"dev." tokens only when the worker has WED_TEST = "1" (set only in the test site's wrangler file) and only on a
workers.dev address; the page uses them only on a workers.dev address. Also tags the home page TEST SITE, no indexing."""
p = 'elite.js'; s = open(p, encoding='utf8').read()
a = "if (env.ELITE_DEV === '1' && tok.startsWith('dev.') && (host === 'localhost' || host === '127.0.0.1')) {"; assert s.count(a) == 1
s = s.replace(a, "if ((env.ELITE_DEV === '1' || env.WED_TEST === '1') && tok.startsWith('dev.') && (host === 'localhost' || host === '127.0.0.1' || (env.WED_TEST === '1' && host.endsWith('.workers.dev')))) {")
open(p, 'w', encoding='utf8').write(s)
p = 'public/index.html'; s = open(p, encoding='utf8').read()
a = "/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)"; assert s.count(a) == 1, 'dev user anchor'
s = s.replace(a, "/^(localhost|127\\.0\\.0\\.1|[a-z0-9-]+\\.[a-z0-9-]+\\.workers\\.dev)$/.test(location.hostname)")
s = s.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex,nofollow">', 1)
TAG = ('<div style="position:fixed;bottom:8px;left:8px;z-index:99999;background:#ffb020;color:#1a1200;font:800 11px system-ui;padding:4px 10px;'
       'border-radius:9px;letter-spacing:.08em;pointer-events:none">TEST SITE · Pulse Wednesday preview · not box.pulseform.org</div>')
s = s.rstrip() + '\n' + TAG + '\n'
open(p, 'w', encoding='utf8').write(s)
print('test-site sign-in and tag added')
