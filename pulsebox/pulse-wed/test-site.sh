#!/bin/bash
# Builds the Pulse Wednesday TEST SITE: the live Pulsebox build (made by the live branch's own build script, unchanged)
# plus Pulse Wednesday and the test controls, as its own worker "pulsebox-wednesday-test" on workers.dev, with its own
# empty storage (separate from box.pulseform.org and its players). Usage:
#   LIVE=<worktree of the live branch> bash pulsebox/pulse-wed/test-site.sh          -> builds into $OUT (default /tmp/pw-test-site)
#   then: cd $OUT/pulsebox && CLOUDFLARE_API_TOKEN=... npx wrangler deploy -c wrangler.wedtest.toml
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIVE=${LIVE:?worktree of the live branch}; OUT=${OUT:-/tmp/pw-test-site}
S="$LIVE/pulsebox/tools/deploy-live/.build-wedtest.sh"
sed 's#^python3 build-worker.py --embedded#PULSE_WED_DIR="'"$HERE"'" WED_TEST=1 bash "'"$HERE"'/site/wed-hook.sh"\n&#' "$LIVE/pulsebox/tools/deploy-live/build.sh" > "$S"
grep -q 'wed-hook.sh' "$S"
WT="$OUT" bash "$S"; rm -f "$S"
cd "$OUT/pulsebox"
python3 - <<'PY'
import re
s = open('wrangler.embedded.toml').read()
s = re.sub(r'^name = "pulsebox"$', 'name = "pulsebox-wednesday-test"', s, flags=re.M)
s = re.sub(r'^routes = .*\n', '', s, flags=re.M)
assert 'box.pulseform.org' not in s and 'name = "pulsebox-wednesday-test"' in s
s = s.replace('compatibility_date', 'workers_dev = true\npreview_urls = false\ncompatibility_date', 1)
s = s.rstrip() + '\n\n[vars]\nWED_TEST = "1"\n'
open('wrangler.wedtest.toml', 'w').write('# Pulse Wednesday TEST SITE (not box.pulseform.org): its own worker and its own storage\n' + s)
PY
node --check worker.js
echo "test site built in $OUT/pulsebox (wrangler.wedtest.toml)"
