#!/bin/bash
# pack.sh <id> [colour size] [normal size] [data size] [extra json]     raw GLB -> assets/models/<id>.glb.  SCANS = Poly Haven texture ids used, for the licence record
cd "$(dirname "$0")/../../.." || exit 1
: "${ABYSS_RAW:=$PWD/.raw}"; export ABYSS_RAW
SRC="original geometry (Python and Blender)"; [ -n "$SCANS" ] && SRC="$SRC; surfaces made from Poly Haven scans: $SCANS" || SRC="$SRC and original textures"
node tools/assets/pack.mjs "$ABYSS_RAW/built/$1.glb" "$1" "{\"tex\":{\"color\":${2:-1024},\"normal\":${3:-1024},\"data\":${4:-512}},\"tags\":[\"built\"],\"source\":\"$SRC\",\"licence\":\"CC0\"${5:+,$5}}"
