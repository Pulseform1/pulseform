#!/bin/bash
# pack.sh <id> [colour size] [normal size] [data size] [extra json]     raw GLB -> assets/models/<id>.glb
cd "$(dirname "$0")/../../.." || exit 1
: "${ABYSS_RAW:=/tmp/claude-0/s/533474443866/scratchpad/ab/raw}"; export ABYSS_RAW
SRC="original geometry (Blender/Python); surfaces from Poly Haven scans (CC0)"
node tools/assets/pack.mjs "$ABYSS_RAW/built/$1.glb" "$1" "{\"tex\":{\"color\":${2:-1024},\"normal\":${3:-1024},\"data\":${4:-512}},\"tags\":[\"built\"],\"source\":\"$SRC\",\"licence\":\"CC0\"${5:+,$5}}"
