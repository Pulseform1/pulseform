#!/usr/bin/env bash
# Rebuilds the whole characters package: the two divers, Odessa, Tobias, all clips, the diving gear, the camera housing, the lamp and the scooter
# (about 20 minutes on 4 cores)
#   tools/assets/characters/make.sh [--draft]     draft = half-resolution bake, for quick looks
# Needs the CC0 downloads in $ABYSS_RAW/../dl (MPFB add-on zip, MakeHuman *_cc0.zip asset packs, Quaternius animation libraries).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd)
export ABYSS_RAW=${ABYSS_RAW:-/tmp/claude-0/s/533474443866/scratchpad/ab/raw}
py=${ABYSS_PYTHON:-$ABYSS_RAW/../venv/bin/python}; dl=$ABYSS_RAW/../dl; w=$ABYSS_RAW/characters; mkdir -p "$w"/{src,mpfb,sim,out,tmp,renders}
for z in "$dl"/mh/*_cc0.zip; do n=$(basename "$z" _cc0.zip); [ -d "$w/src/$n" ] || { mkdir -p "$w/src/$n"; unzip -q "$z" -d "$w/src/$n"; }; done
[ -d "$w/mpfb/data" ] || unzip -q "$dl/mpfb/mpfb.zip" -d "$w/mpfb"
[ -f "$ABYSS_RAW/ph/fishermans_hat_1k/fishermans_hat_1k.gltf" ] || (cd "$root" && node -e "import('./tools/assets/lib.mjs').then(l => l.polyhaven('fishermans_hat', '1k'))")
cd "$here"
"$py" -I anims.py
printf '%s\n' char_player_a char_player_b char_odessa char_tobias | xargs -P 2 -I{} "$py" -I build.py {} "$@"
"$py" -I gear.py "$@"
"$py" -I props.py "$@"
"$py" -I measure.py
node pack.mjs
