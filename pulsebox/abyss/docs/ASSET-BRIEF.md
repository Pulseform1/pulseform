# ABYSS asset brief

ABYSS: Beyond the Surface is a realistic 3D ocean exploration, fishing and (later) deep-sea horror game in the browser
(three.js r188, WebGL2, desktop and phones). Look: believable, weathered, natural PBR. Not cartoonish, not flat "low-poly".
Everything must be original or CC0 / public domain. Nothing may copy a character, logo or design from another game or film.

## Rules for every asset
- Work only in your own folder `tools/assets/<package>/` (scripts, kept) and write finished files to `assets/` with the shared tools.
  Never edit `client/`, `shared/`, `server/`, other packages, or git. Temporary files, downloads and renders go to `$ABYSS_RAW/<package>/`
  (`export ABYSS_RAW=/tmp/claude-0/s/533474443866/scratchpad/ab/raw`), never into the project.
- Scripts must be re-runnable (one command rebuilds the package) and are the source of truth.
- Metres, +Y up, forward is +Z, origin at the ground contact centre unless said otherwise. Apply transforms.
- Node names `<name>_LOD0`, `_LOD1`, `_LOD2` for detail levels; each at identity. Empties for anchors (a node with no mesh).
- Collision for buildings: simple boxes as nodes named `COL_<n>` (unit cube scaled/rotated by the node, no material needed), ramps as rotated boxes.
- PBR metallic-roughness: base colour, normal (OpenGL), and one ORM texture (occlusion R, roughness G, metallic B). Textures power of two.
- Budget is download size and phone memory: stay under the triangle and texture numbers below.
- Tools: Blender 5.3 as a Python module: `/tmp/claude-0/s/533474443866/scratchpad/ab/venv/bin/python script.py` (`import bpy`; has numpy, scipy, pillow; no GPU, use Cycles CPU
  only for small bakes). Poly Haven (CC0) textures/models through `https://api.polyhaven.com/files/<id>`; `tools/assets/lib.mjs` has `polyhaven(id,res)` and `get(url,file)`.
  A list of Poly Haven ids is in `$ABYSS_RAW/../../ph/models.json` and `textures.json`.
- Export a plain GLB (PNG/JPEG textures, no compression) to `$ABYSS_RAW/<package>/`, then pack it:
  `node tools/assets/pack.mjs in.glb <id> '{"tex":{"color":1024,"normal":1024,"data":512},"tags":["..."],"source":"...","licence":"CC0"}'`
  This compresses textures (KTX2) and geometry (meshopt), writes `assets/models/<id>.glb` and the licence record `assets/meta/<id>.json`.
- Look at your work: `node tools/assets/preview.mjs out.png '{"models":[{"id":"rowboat"}],"az":35,"el":18}'` renders packed assets
  (options in the file header), then view the PNG. Iterate until it would hold up next to photoscanned rocks and crates in a close third-person view.
- The machine has 4 cores shared by several jobs: run at most 2 heavy processes at once, and keep single commands under about 100 seconds
  (use background runs for longer ones).

## Package: characters (`tools/assets/characters/`)
MakeHuman/MPFB CC0 people on one shared skeleton, plus one shared animation file.
- Sources already downloaded: MPFB add-on `$ABYSS_RAW/../dl/mpfb/mpfb.zip`, CC0 asset packs `$ABYSS_RAW/../dl/mh/*_cc0.zip` (bodies, skins, hair, clothes),
  CC0 animations `$ABYSS_RAW/../dl/ual/lib/Godot/AnimationLibrary_Godot_Standard.glb` and `$ABYSS_RAW/../dl/ual2/lib/Unreal-Godot/UAL2_Standard.glb`.
- Skeleton: the MPFB "game engine" rig (Unreal-style names: root, pelvis, spine_01..03, neck_01, head, clavicle_l, upperarm_l, lowerarm_l, hand_l, fingers, thigh_l, calf_l, foot_l, ball_l).
  Every character uses the same bone names and hierarchy; bone lengths may differ a little.
- People: `char_player_a` (man, about 30, fit, short dark hair, light stubble, weathered light shirt with rolled sleeves or T-shirt, knee-length shorts, barefoot or simple shoes),
  `char_player_b` (woman, about 30, athletic, tied-back or short hair, tank top or T-shirt, shorts), `char_odessa` (trader, woman about 55, grey hair tied back, work shirt, trousers, boots, optional apron),
  `char_tobias` (retired fisherman, man about 70, grey beard if a good CC0 one exists, cap or the fisherman's hat `hat_fisher`, jumper or work shirt, trousers, boots).
  Realistic skin, believable proportions, natural closed-mouth neutral faces. LOD0 up to 20k triangles, LOD1 about 5k, both skinned; hidden body skin under clothes removed;
  at most 4 bone influences; body and clothes textures 1024, packed into as few materials as practical (skin, clothes, hair, eyes).
- `anims` (no mesh needed beyond what glTF requires): every clip retargeted from the two libraries onto this skeleton with correct rest-pose correction (their rest is a T-pose; ours may be an A-pose), no
  foot sliding offset, in place (no root motion), 30 fps, looping clips seamless. Clip names: idle, walk, jog, sprint, swim (Swim_Fwd_Loop), tread (Swim_Idle_Loop), jump_start, jump_loop, jump_land,
  sit (Sitting_Idle_Loop), sit_talk, drive (Driving_Loop), interact, pickup (Farm_Harvest or PickUp_Table), kneel_fix, torch_idle, lantern_idle, talk (Idle_Talking_Loop), fold_arms, rail_idle (Idle_Rail_Loop),
  carry_walk, throw (OverhandThrow), eat (Consume), chest_open, chop (TreeChopping_Loop), crouch_idle, crouch_walk, yes, no, push, hit. Pelvis height scaled to the target's leg length.
  Pack with `"dir":"models"`, id `anims`. Check at least idle, walk, sprint, swim, sit and throw on two characters with the preview tool (`anim`, `time`, `whole:true`): no twisted wrists, no bent-back knees, feet on the ground.
  (The animation file must play on the characters when three.js binds tracks by bone name; if the preview needs the clips inside a character file for checking, make a temporary merged GLB.)
- Wearables fitted to the head/feet and exported as separate meshes with the bone they attach to in the node name: `gear_mask_head` (diving mask with snorkel), `gear_fin_foot_l`, `gear_fin_foot_r` in one file `gear`.

## Package: built (`tools/assets/built/`)
Hard-surface and plant models made in Blender with Poly Haven textures. Weathered, asymmetrical, with bevelled edges, nail heads, rope, wear and salt stains; use real plank thickness, never flat boxes with a texture.
- `rowboat`: 4.3 m long, 1.55 m wide clinker-built wooden dinghy: overlapping strakes, ribs, three thwarts, floor boards, stem, transom, gunwale, knees, iron oarlocks, painter rope coiled at the bow; faded off-white and sea-green paint
  worn to the wood. Origin at the middle of the keel line at the design waterline (y=0 is the waterline; the keel is about 0.18 m below). Nodes `hull_LOD0` (up to 14k tris), `hull_LOD1` (3.5k), `hull_LOD2` (600), `oar_l`, `oar_r`
  (pivot at the oarlock, blade pointing out to the side along local X (left oar -X, right oar +X), 2.3 m long), `water_mask` (one simple watertight cap surface filling the inside of the hull just under the gunwale, used to hide the sea inside the boat),
  anchors `seat_rower`, `seat_stern`, `seat_bow`, `oarlock_l`, `oarlock_r`, `bow_ring`, `lantern`, `bucket`.
- `outboard`: small vintage outboard motor (about 1.1 m tall), nodes `motor_LOD0/1`, `prop` (pivot on its axis), origin at the transom clamp, tiller toward +Z (forward).
- Coconut palms `palm_a` (11 m, curved trunk), `palm_b` (8 m, leaning toward the sea), `palm_c` (13 m, tall and slim), `palm_young` (2.8 m, no trunk): ringed tapering trunk with swollen base, 16 to 24 arching fronds with separate drooping leaflets (geometry, not one flat card)
  in LOD0, some dry brown fronds hanging, a cluster of coconuts. LOD0 up to 9k tris, LOD1 up to 2.2k (textured frond cards), LOD2 up to 260. Two materials: `bark`, `frond` (double sided, alpha MASK for cards). Vertex colour COLOR_0: R = how much this vertex sways in wind
  (0 at the trunk base to 1 at leaf tips), G = random phase per frond, B = ambient occlusion. Pack with `"keepAttributes":true`.
- `coconut` (brown husk; and `coconut_green`), `banana_plant` (3 m, big split leaves, same COLOR_0 convention).
- `shack`: the player's one-room beach shack, about 5.0 x 4.0 m inside plus a 1.6 m porch, raised 0.7 m on posts with three steps, plank walls, thatch or rusted corrugated roof, two shuttered window openings, open doorway with a separate `door` node (pivot on the hinge). Walkable inside. `COL_*` boxes for floor, walls, roof, steps (as a ramp).
  Anchors: `bed`, `table`, `shelf`, `radio`, `lamp`, `chest`. LOD0 up to 16k tris, LOD1 3k, LOD2 400.
- `market`: open-fronted trading post, about 7 x 5 m, with a counter, shelves, striped faded canvas awning on poles, hanging nets and lanterns, a blank painted sign board (node `sign`). Anchors `trader`, `counter`, `lamp_1`, `lamp_2`. Collision.
- `hut_a`, `hut_b`: two different small fishing-village houses on stilts (closed doors), LOD0 12k, LOD1 2.5k, LOD2 350, collision.
- `lighthouse`: 24 m weathered white masonry tower with a faded red band, stone base, iron gallery with railing, lantern room with glass, door, small windows. Nodes `tower_LOD0/1/2`, `lamp` (rotating lens, pivot on the axis), anchor `light`. Collision for the base and steps.
- Small props in one file `village`: each as its own `<name>_LOD0/_LOD1`: `mooring_post`, `rope_coil`, `signpost` (three blank arrow boards), `net_rack`, `crab_pot`, `fish_rack`, `hammock`, `campfire_logs`, `dock_ladder`, `pennants` (string of small faded flags, 6 m), `torch_post`, `oar_pair`, `surf_float` (glass net floats).
- `rods`: `rod_bamboo`, `rod_glass`, `rod_carbon` (each with reel, origin at the hand grip, pointing +Y, anchor `<name>_tip`), `bobber`, `hook_bait`, `hand_flashlight` is not needed (Poly Haven has one).

## Package: fish (`tools/assets/fish/`)
A parametric fish builder and 20 species plus a few animals. Real species must be recognisable and anatomically right (profile, fin placement, eye, mouth, gill cover, scales, lateral line), wet and slightly iridescent, not cartoonish. You may use public-domain references; do not copy photos with other licences.
- One file per species `fish_<id>`: nodes `<id>_LOD0` (900 to 1800 tris), `_LOD1` (about 300), `_LOD2` (about 60). Nose at +Z, tail at -Z, 1.0 m long (the game scales it), origin at the body centre. Texture 1024x512 colour, 512 normal, 256 ORM; fins with alpha MASK or solid thin geometry, double sided.
  Vertex colour COLOR_0: R = swim bend weight (0 at the head to 1 at the tail tip), G = 1 on fins that flutter, B = 1 on the eye. Pack with `"keepAttributes":true`.
- Species ids: sergeant_major, yellowtail_snapper, bluestriped_grunt, squirrelfish, blue_tang, queen_angelfish, stoplight_parrotfish, bonefish, lookdown, flying_fish, porgy, red_snapper, nassau_grouper, porcupinefish, great_barracuda, permit, mahi_mahi, wahoo, tarpon,
  pale_lantern (invented: a rare, ghostly pale deep-water fish about 0.6 m long with large dark eyes, translucent skin and a row of soft blue-green light organs along the belly; add an emissive texture).
- `gull`: a gull with nodes `gull_fly_LOD0/1` (wings spread; COLOR_0 R = wing flap weight growing to the tip, G = 1 on the wings) and `gull_stand_LOD0/1`. `crab` (shore crab, 0.12 m, COLOR_0 R = leg weight, G = phase per leg). `turtle` (green sea turtle, 1.0 m, COLOR_0 R = flipper weight, G = front 1 / back 0.5).
  `eagle_ray` (spotted eagle ray, 1.6 m wide, COLOR_0 R = wing flap weight). `jelly` (moon jellyfish, bell and arms, COLOR_0 R = pulse weight, G = tentacle weight).

## Package: audio (`tools/assets/audio/`)
Real recordings (public domain or CC0 only, for example the US National Park Service sound gallery, NOAA, Wikimedia Commons PD/CC0, OpenGameArt CC0) where they are clearly better, otherwise original synthesis in numpy/scipy. No CC-BY, no "free for personal use".
- MP3, 44.1 kHz. One-shots mono about 96 kbps, trimmed, no clicks, peak about -3 dBFS. Loops stereo about 112 kbps, 20 to 45 s, with the last 1.5 s crossfadable into the start (the game overlaps them). Loudness consistent inside each group. Write to `assets/audio/<id>.mp3` and one record per file (or per source) in `assets/meta/audio.json`: id, seconds, loop, source, author, licence.
- Loops: waves_shore, waves_open, waves_storm, wind_light, wind_strong, rain, jungle_day, night_insects, underwater, underwater_deep, fire, radio_static, reel_loop, motor_loop.
- One-shots (numbered variants): thunder_1..4, gull_1..5, step_sand_1..5, step_wood_1..5, step_grass_1..5, step_rock_1..4, step_water_1..5, splash_in_1..2, splash_out_1, swim_1..4, bubbles_1..3, oar_1..4, oarlock_1..4, boat_creak_1..4, cast_1..2, bobber_plop, fish_splash_1..3, line_creak, line_snap, pickup_1..2, coin_1..2, eat_1, gasp_1, heartbeat, door, ui_click, ui_open, ui_close, ui_deny, page_turn,
  catch_small, catch_rare, level_up, discovery, quest_done, whale_1..2, metal_groan_1..2, sonar_ping, and `deep_call`: the game's signature sound. An original, distinctive, very low (roughly 20 to 80 Hz with audible harmonics up to 400 Hz so small speakers reproduce it), slowly rising and falling call, 9 to 12 s, immense and far away, organic rather than mechanical, unsettling. It must not be the 1997 NOAA recording or a copy of it.
- Music, original, composed by script (soft felt-piano, warm pads, bowed textures, subtle sub; sparse, slow, emotional; no drums): `music_theme` (menu, 90 to 120 s, quiet awe turning uneasy), `music_day_1`, `music_day_2` (sunny, calm, hopeful), `music_night`, `music_under` (weightless), `music_deep` (dread). Stereo 128 kbps. They must sound composed (chord progressions, voice leading, motifs, reverb), not like random notes.
- Check with spectrograms and loudness measurements (you cannot listen): no clipping, no DC offset, no silence gaps, loop points match.

## Report back
Finish with a short report: files made (id, KB, triangles), anchor names, anything that differs from this brief, and anything weak that should be improved. Keep it under 250 words.
