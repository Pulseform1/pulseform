#!/bin/bash
# Rebuilds the "built" package: models in Python (geometry kit, Blender for ray casts), textures composed from Poly Haven scans, then packs them.
#   tools/assets/built/build.sh [id ...]      under water: lantern wreck_marigold station_four seagear chimneys   (default; the two with baked light take 5 to 10 minutes each)
#                                              island version: rowboat palms coconut shack rods market lighthouse huts village banana_plant outboard   (about 6 minutes together)
#   ABYSS_RAW = folder for downloads and raw GLBs (default <project>/.raw), PY = Python 3 with bpy, numpy, scipy, pillow, requests
#   Look at the result:  node tools/assets/built/look.mjs out.png '{"id":"rowboat","show":"hull_LOD0|oar","views":[{"az":35,"el":25}]}'
set -e; cd "$(dirname "$0")"
: "${ABYSS_RAW:=$(cd ../../.. && pwd)/.raw}"; : "${PY:=python3}"; export ABYSS_RAW; mkdir -p "$ABYSS_RAW/built"
want=("$@"); [ ${#want[@]} -eq 0 ] && want=(lantern wreck_marigold station_four seagear chimneys)
pack() { ./pack.sh "$@" 2>&1 | grep -E "^packed|rror" | cut -c1-200; }
TIMBER="old_planks_02 rough_wood wood_planks_grey wood_peeling_paint_weathered rust_coarse_01 rusty_metal_02 hessian_230 reed_roof_04"
HQ='"ktx":{"color":{"q":255},"normal":{"q":235}}'; LIT='"keepAttributes":true,"ktx":{"color":{"q":255},"normal":{"q":235},"light":{"uastc":true,"rdo":0.6}}'          # LIT: the occlusion slot holds baked light
for a in "${want[@]}"; do
  case $a in
    lantern) $PY lantern.py bake s=160; SCANS="green_metal_rust wood_table_worn wood_cabinet_worn_long metal_plate wool_boucle rough_linen fabric_leather_02" pack lantern 2048 1024 512 "$LIT" ;;
    wreck_marigold) $PY wreck.py; SCANS="old_planks_02 rough_wood rusty_metal_04 rusty_metal_05 mossy_rock coral_mud_01" pack wreck_marigold 1024 1024 512 "$HQ" ;;
    station_four) $PY station.py bake s=160; SCANS="green_metal_rust mossy_rock coral_mud_01 rough_wood" pack station_four 1024 1024 512 "$LIT" ;;
    seagear) $PY seagear.py; for p in hydrophone dry_tube; do SCANS="mossy_rock coral_mud_01" pack $p 512 512 256 "$HQ"; done ;;
    chimneys) $PY vents.py; SCANS="coral_fort_wall_03 coral_ground_02" pack chimneys 1024 1024 512 "$HQ" ;;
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
