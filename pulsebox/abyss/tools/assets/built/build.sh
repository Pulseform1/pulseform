#!/bin/bash
# Rebuilds the "built" package: models in Python (geometry kit, Blender for ray casts), textures composed from Poly Haven scans, then packs them.
#   tools/assets/built/build.sh [id ...]      ids: rowboat palms coconut shack rods market lighthouse huts village banana_plant outboard   (none = all, about 6 minutes)
#   ABYSS_RAW = folder for downloads and raw GLBs (default <project>/.raw), PY = Python 3 with bpy, numpy, scipy, pillow, requests
#   Look at the result:  node tools/assets/built/look.mjs out.png '{"id":"rowboat","show":"hull_LOD0|oar","views":[{"az":35,"el":25}]}'
set -e; cd "$(dirname "$0")"
: "${ABYSS_RAW:=$(cd ../../.. && pwd)/.raw}"; : "${PY:=python3}"; export ABYSS_RAW; mkdir -p "$ABYSS_RAW/built"
want=("$@"); [ ${#want[@]} -eq 0 ] && want=(rowboat palms coconut shack rods market lighthouse huts village banana_plant outboard)
pack() { ./pack.sh "$@" 2>&1 | grep -E "^packed|rror" | cut -c1-200; }
TIMBER="old_planks_02 rough_wood wood_planks_grey wood_peeling_paint_weathered rust_coarse_01 rusty_metal_02 hessian_230 reed_roof_04"
for a in "${want[@]}"; do
  case $a in
    rowboat) $PY boat.py; SCANS="wood_peeling_paint_weathered weathered_brown_planks old_planks_02 green_rough_planks rough_wood rust_coarse_01 brown_leather" pack rowboat 2048 2048 1024 '"ktx":{"color":{"q":255},"normal":{"q":235}}' ;;
    palms) $PY palms.py; for p in palm_a palm_b palm_c palm_young; do SCANS="palm_tree_bark" pack $p 1024 1024 512 '"keepAttributes":true'; done ;;
    coconut) $PY coconut.py; pack coconut 512 512 256; pack coconut_green 512 512 256 ;;
    shack) $PY shack.py; SCANS="$TIMBER" pack shack 2048 2048 512 ;;
    rods) $PY rods.py; SCANS="weathered_brown_planks" pack rods 1024 1024 512 ;;
    market) $PY market.py; SCANS="$TIMBER" pack market 1024 1024 512 ;;
    lighthouse) $PY lighthouse.py; SCANS="$TIMBER white_sandstone_blocks_02 white_rough_plaster" pack lighthouse 2048 2048 512 ;;
    huts) $PY huts.py; SCANS="$TIMBER" pack hut_a 1024 1024 512; SCANS="$TIMBER bamboo_wall_03" pack hut_b 1024 1024 512 ;;
    village) $PY village.py; SCANS="$TIMBER" pack village 1024 1024 512 ;;
    banana_plant) $PY banana.py; pack banana_plant 1024 1024 512 '"keepAttributes":true' ;;
    outboard) $PY outboard.py; pack outboard 1024 1024 512 ;;
    *) echo "unknown id: $a"; exit 1 ;;
  esac
done
