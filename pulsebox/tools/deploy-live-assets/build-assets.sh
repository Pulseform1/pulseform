#!/bin/bash
# Builds the live Pulsebox site in the normal static-assets mode (no 10 MB worker limit):
#   1. the live branch's own deploy-live/build.sh, unchanged (the embedded build deployed today), then
#   2. to-assets.py: the same pages and media as files in dist/, and a small worker for /api/ and /elite/.
#   LIVE=<checkout of the live branch at the commit to publish> [WT=<build folder>] bash build-assets.sh
#   then: cd $WT/pulsebox && npx wrangler deploy --message "..."      (wrangler.toml: [assets] from ./dist)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIVE=${LIVE:?checkout of the live branch}; WT=${WT:-/tmp/pulsebox-assets-wt}
WT="$WT" bash "$LIVE/pulsebox/tools/deploy-live/build.sh"
cd "$WT/pulsebox" && python3 "$HERE/to-assets.py" "$LIVE" && node --check worker.js
echo "static-assets build ready in $WT/pulsebox"
