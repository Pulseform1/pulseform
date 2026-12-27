# ABYSS: the dive

This replaces the island version. The owner's words: no island, no above water, you are in the middle of the ocean the whole time, home is a boat (not a raft), and there is underwater stuff you take pictures of and research. Later: you play alone, it is almost a horror game, and it runs smoothly on almost any Chromebook or MacBook.

## In one breath
You live on *Lantern*, an old research boat that never comes up. You drop out through the pool in her floor, swim, photograph what lives down there, bring the pictures home, and work out what they mean. That pays for better gear, and better gear takes you deeper. You are alone, and something down there is learning how to be you.

There is no surface. High above is a bright, moving ceiling of light by day and a dark one by night. Swimming up into the last metres meets a current that turns you back.

## The loop
1. **Desk**: see what is known, what is missing, pick a job or just go.
2. **Dive**: camera, lamp, one tank of air. Deeper water uses air faster. The boat fills the tank.
3. **Photograph**: raise the camera, zoom, let it focus, use the strobe. A picture is judged on size in the frame, framing, which side of the animal you see, light and stillness: one to three stars.
4. **Research**: back at the desk every subject has three notes. The first needs any usable picture; the others ask for something special (close, sleeping, a whole school, glowing at night, both halves of the wreck). Each note is a true fact.
5. **Workshop**: research points buy tanks, fins, suits (depth), lenses, strobes, lamps, a scooter, and a stronger hull for the boat.
6. **Helm**: take *Lantern* to the next place yourself.

Nothing is killed and nothing is sold. Danger is air, depth, dark, and being noticed.

## Being afraid
By day the sea is bright and safe. Half of the 24 minutes is night, and the first dive ends in it. Then:
- **It copies.** A lamp far away that goes out when yours does. A diver who stands at the edge of your light, in your gear, without a face. One picture too many in the album, taken from behind you.
- **It hunts**, from the second page on, at most once every few minutes. The fish leave, the sea goes silent, and its lamp comes looking. It goes by what shines and what moves: lamp off, hold still. If it sees you, swim to the light under the boat; it never comes closer than 10.5 metres to that. Being caught costs half of the pictures you carry and nothing else. Hiding earns 10 points.
- **It comes aboard**: knocks on the hull (rule three: do not knock back), wet footprints, lamps that fail, a face at the glass, a monitor that counts two people.
- No blood, no wounds, no bodies, no screaming. Loud sounds are kept short. **Calm** (asked on the start page, and in the settings) leaves out the hunts and everything that jumps.

What scares is written in `client/play/dread.js` as short scenes; who it is and how it moves is in `client/world/other.js`. Every sound that matters is also described in words, because many people play at school without sound.

## Places (all depths below the surface, which is y = 0)
| id | name | depth | what it is |
| --- | --- | --- | --- |
| garden | Ines's Garden | 14 to 26 | coral reef with sand channels; the boat rests here at the start |
| meadow | The Meadow | 11 to 17 | sea grass, rays, turtles, seahorses |
| kelp | Kelp Cathedral | 18 to 36 | giant kelp, light falling between the stems |
| marigold | The Marigold | 38 | a small cargo steamer broken in two; you can swim inside |
| arches | The Arches | 22 to 46 | stone arches and table corals |
| well | The Well | 24 to 112 | a round blue hole |
| drop | The Long Drop | 50 to 260 | the wall at the edge of the shelf |
| station | Station Four | 84 | Ines's sea bed station, one half crushed |
| chimneys | The Chimneys | 140 to 170 | hot vents |
| quiet | The Quiet | 260 and below | the plain at the bottom |

## Budgets (the Chromebook decides)
Target: 1366 x 768 on a Celeron N4500 (Intel UHD, 16 units) or N4020 (UHD 600), 4 GB memory: 45 to 60 pictures a second in the garden, never under 30.
- At most 150 draw calls and 450 000 triangles in view on Low, twice that on High.
- Models: metres, y up, KTX2 + meshopt through `tools/assets/pack.mjs`. Three detail levels for anything seen from far. Few materials: every material is a draw call.
- Textures: 1024 at most, 512 for anything smaller than a person. Only the boat may use 2048.
- Nothing see-through if solid shapes can do it.

## The boat: `lantern`
A 19 m research submarine, thirty years old, looked after with paint and stubbornness. Same boat as on the loading picture (`client/ui/loading.worker.js`): grey-green hull, a worn orange line, round lit windows, a glass dome at the bow, a small tower with a red light, two propellers.

Frame: origin at the middle of the floor pool, **y = 0 is the top of the floor**, bow at +Z, port side at +X (facing the bow, port is left), metres. Pressure hull: a tube with its middle line at y = 1.15, inside radius 2.05, outside radius 2.3; the floor is 3.4 m wide.

Inside, from bow to stern, all one open space with ring frames between (openings at least 1.15 wide and 2.05 high):
- **Helm** z 6.4 to 9.3: clear dome (centre 0, 1.15, 7.6, radius 1.9), pilot seat on the middle line, yoke, two sloping consoles with lit instruments.
- **Lab** z 2.4 to 6.4: port side the research desk (monitor, lamp, microscope, papers, jars); starboard a chart table and, above it, a cork board.
- **Wet room** z -2.2 to 2.4: the floor pool, opening x -0.85 to 0.85, z -1.2 to 1.2, low yellow rim, trunk walls down to the outside at y = -1.15, ladder at the stern side of the pool down to y = -2.0; tank rack, wetsuits on hooks, fins, a workbench with a vice, a locker.
- **Quarters** z -6.4 to -2.2: two bunks one above the other to starboard, small galley to port (kettle, mugs, a shelf with books, a plant), closed round hatch in the stern wall.

Outside: skids (lowest point y = -2.7), ballast tanks along the sides, tower z -1.5 to 1.2 up to y = 4.9 with a closed hatch and a mast light at about y = 6.1, four floodlights round the pool opening, two searchlights under the dome and two on the tower, sample basket and folded arm at the bow, two ducted propellers, rudder and planes, grab rails, zinc blocks, weld seams, streaks, chipped paint, a little growth low down. The name LANTERN on both sides.

Nodes: `hull_LOD0..2` (16k / 4k / 900 triangles), `interior_LOD0` (26k) and `interior_LOD1` (4k, for looking in from outside), `glass` (dome and windows, own material `glass`), `prop_l`, `prop_r` (origin on the shaft, spin about Z), `yoke` (origin at its pivot), `screen` (the desk monitor's face, own material `screen`, UV 0..1), `lamps` (everything that glows, own material `glow`, so it can be dimmed). Boxes: `COL_*` what stops a person walking inside, `OUT_*` what stops a swimmer outside (hull, skids, tower). Empties: `desk`, `chart`, `board` (centre of the cork board, +Z out of it, scale x and y = half width and half height), `seat`, `eye_helm`, `locker`, `tanks`, `bench`, `bunk`, `radio`, `galley`, `ladder_top`, `ladder_bottom`, `odessa` and `tobias` (from the version with a crew, unused), `lamp_helm`, `lamp_lab`, `lamp_wet`, `lamp_quarters`, `flood_1..4`, `search_l`, `search_r`, `tower_l`, `tower_r`, `beacon`. An empty's +Z is the way a person there faces, or the way a light shines.

## Story
Ines Vale, your aunt, ran *Lantern* for nineteen years with a skipper, Odessa Reed, and a mechanic, Tobias. Eleven years ago the boat went silent with all three aboard. Last week her lights came back on, and you came down alone. What is left of the crew is paper: nine notes in the cabin (some of them were not there yesterday, and some were written by somebody who is still learning how), and five pages of Ines's out in the sea. They tell of the one that answers: calls, knocks, lamps, handwriting, voices, and in the end people. Chapter one ends with a picture nobody will believe, and with a sixth page on the desk. The ink is still wet.
