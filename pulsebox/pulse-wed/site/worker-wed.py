#!/usr/bin/env python3
"""Wires Pulse Wednesday into a Pulsebox build (run in the build's pulsebox folder, before build-worker.py):
the PulseWed Durable Object (pulse-wed.js) imported, exported and routed at /api/wed/*, its binding and migration in
wrangler.toml, and /wednesday.html in the worker's pages."""
import re
p = 'build-worker.py'; s = open(p, encoding='utf8').read(); assert 'pulse-wed.js' not in s, 'already added'
a = "import { OrbitTally, orbitApi } from './orbit-answers.js';\n"; assert s.count(a) == 2, 'import anchor'
s = s.replace(a, a + "import { PulseWed, wedApi, useVerifier } from './pulse-wed.js';\nimport { verifyClaims as wedVerify } from './api.js';\nuseVerifier(wedVerify);\n")
a = 'TokenVault, OrbitTally };'; assert s.count(a) >= 1, 'export anchor'
s = s.replace(a, 'TokenVault, OrbitTally, PulseWed };')
a = "      if (new URL(request.url).pathname === '/api/delivery/ws'"; assert s.count(a) == 1, 'route anchor'
s = s.replace(a, "      if (new URL(request.url).pathname.startsWith('/api/wed/') && env.WED) return wedApi(request, env, ctx);\n" + a)
a = "'avatar-studio.html']"; assert s.count(a) == 1, 'pages anchor'
s = s.replace(a, "'avatar-studio.html', 'wednesday.html']")
open(p, 'w', encoding='utf8').write(s)
p = 'wrangler.toml'; s = open(p, encoding='utf8').read(); assert 'PulseWed' not in s
tags = [int(t) for t in re.findall(r'tag = "v(\d+)"', s)]; nt = max(tags) + 1
s = s.rstrip('\n') + f'\n\n# PULSE WEDNESDAY (pulse-wed.js): one Durable Object runs the weekly one-attempt competition\n[[durable_objects.bindings]]\nname = "WED"\nclass_name = "PulseWed"\n\n[[migrations]]\ntag = "v{nt}"\nnew_sqlite_classes = ["PulseWed"]\n'
open(p, 'w', encoding='utf8').write(s)
print('Pulse Wednesday wired into the worker (migration v%d)' % nt)
