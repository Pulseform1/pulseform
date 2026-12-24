#!/bin/bash
# Adds Pulse Wednesday to a Pulsebox build. Run in the build's pulsebox folder, before build-worker.py.
#   PULSE_WED_DIR=<repo>/pulsebox/pulse-wed [WED_TEST=1] bash wed-hook.sh
set -e
D=${PULSE_WED_DIR:?}
node "$D/build.mjs"
cp "$D/dist/pw-engine.mjs" pw-engine.mjs; cp "$D/dist/pulse-wed.js" pulse-wed.js; cp "$D/dist/wednesday.html" public/wednesday.html
python3 "$D/site/players-wed.py" players.js
python3 "$D/site/hub-wed.py" public/index.html
python3 "$D/site/worker-wed.py"
if [ "$WED_TEST" = 1 ]; then python3 "$D/site/test-only.py"; fi
