# Blastfield: master prompt

You are building Blastfield, a new game for Pulsebox (box.pulseform.org): a 3D sandbox where everything can be
blown apart. Buildings, bridges, towers and walls are made of small blocks, and every block can be shot, blasted,
lasered or bombed away. You fight on foot or take fighter jets, helicopters, tanks and boats. You can play alone or
online with friends. Build to this document, test against it, and where it says nothing, choose what a player would
want and write the choice down in the Decisions section at the bottom.

## It must stay our own game

The genre and its mechanics are free to use: block destruction, vehicles, heists. Other games' names, characters,
maps, art and interfaces are not. Blastfield has its own world (Rustbay, a sunny harbour town on an island),
its own crew and its own weapons. It looks bright and chunky, with a toy-like feel. There is no blood or gore:
people are cartoon crew in padded suits. When knocked out they flop, flash, and teleport back to base in a
puff of sparks. Never use the red #ff4655.

## The five things that must be true

1. **Destruction is the star.** Every wall, roof, floor, bridge and tower is made of blocks. Shooting chips them away,
   explosions blow out round craters, and the big lasers cut long trenches. Structures that lose their support fall:
   a tower that has its base cut sways, cracks and topples in chunks that bounce and break up. Smoke, dust, fire
   and flying debris come from every big hit. This has to feel satisfying even after an hour.
2. **Vehicles are fun at once.** Each vehicle can be driven in seconds with simple controls, has weight and
   speed you can feel, has its own weapons, and can be wrecked. Getting in and out takes one key (E).
3. **It runs on a school Chromebook.** It runs at 60 fps on a mid-range laptop and at least 30 fps on a
   4 GB Chromebook in Smooth mode. Destruction never freezes the game; when it can't keep up, there is less debris,
   but the result looks the same.
4. **Multiplayer just works.** Join with a room code, up to 4 players (kit `// @use mp`). The destruction
   everyone sees is the same, and vehicles, shots and explosions line up on every screen.
5. **There is always a reason for one more round.** Missions with stars, a destruction score that piles up,
   cash to unlock weapons and vehicles, a shareable "damage report" card, and daily challenges.

## Decisions already made

- Id `blastfield`, a kit game folder `src/games/blastfield/` built by `python3 tools/build-games.py blastfield`,
  with numbered part files joined in name order. Every file starts with a comment saying what it owns. Uses
  `// @use mp`, so the hub's scores, pause, sound toggle and room invites keep working.
- three.js r128 from cdnjs, loaded at run time like the other 3D games (see `wreck-city/75-gfx.js`). No other
  libraries.
- Rules, the block world, damage and networking run without the renderer, so `tools/blastfield-sim-test.mjs`
  can test them in Node in seconds.

## The block world (the most important system)

- **Blocks:** 0.5 m cubes in a grid of 16×16×16 chunks. Each block has a material: wood, brick, concrete, glass,
  metal or reinforced steel. A material sets the block's strength and colour, the debris and sound it makes, and
  whether it burns (wood) or shatters (glass). The ground (sand, dirt) can be cratered but never goes below bedrock.
- **Meshing:** one merged mesh per chunk (greedy meshing, vertex colours plus slight per-block shading, no textures
  needed). When a block changes, only the chunks it touches are rebuilt. The rebuild budget is at most 4 chunks per
  frame on Chromebooks and 12 on fast machines, and the rest wait in a queue.
- **Damage:** a block has HP set by its material. Bullets damage one block. Explosions remove a sphere, with
  material strength shrinking the radius (steel holds, wood vanishes). Lasers remove a capsule along the beam.
- **Collapse:** after each change, flood-fill the blocks nearby from the ground. Any group no longer connected to
  the ground becomes a falling **chunk body**: a simple rigid body with box collision that drops, tumbles, hits
  the ground, and breaks into debris and rubble blocks (rubble lands back in the grid as loose blocks you can
  blast again). Large chunks hitting things deal damage. Cap active falling bodies (8 Smooth / 24 Full) and merge
  the rest into instant debris.
- **Debris:** a single InstancedMesh of small cubes, pooled (400 Smooth / 1500 Full), with simple physics and no
  collision between pieces. Dust and smoke use a pooled sprite system. Fire spreads slowly through wood.
- **Map:** Rustbay is about 256 × 256 m of land plus sea. It has a harbour with ships and cranes, a downtown with
  tall towers, a fuel depot that chain-explodes, a long bridge to a second island, a dam and an airstrip. The world
  is built by code from a seed (so it costs no download), and landmarks are placed by hand in code.

## Vehicles

All vehicles have HP, show smoke then fire as they take damage, and explode into chunky wreck parts when destroyed,
which damages the blocks around them. Vehicles respawn at their pads after 30 s.

- **Fighter jet:** fast, needs the runway or a carrier deck to take off (or a quick air start in solo), has a
  boost and stalls if too slow. Weapons: cannon, homing rockets (lock on vehicles), and a bomb bay (drop bombs that
  fall with real arcs). Simple arcade flight: W/S pitch, A/D roll, mouse aims the nose, Shift throttle. Clear
  "PULL UP" warning.
- **Helicopter:** hovers and strafes. Weapons: rotary gun, rocket pods. Can pick up and drop a container (or a
  car) with a winch and use it as a weapon. Spinning rotors hit walls and chip them.
- **Tank:** slow, very tough, smashes through wood and brick by driving. Turret follows the mouse on its own;
  main cannon (big crater, slow reload) and a coaxial gun. Treads leave marks.
- **Boat:** fast attack boat with wake, jumps over waves, deck gun and torpedoes that blow holes in docks, ships
  and the dam (break the dam and the water floods the low town as a visual event, kept simple: a rising water
  plane in that basin).
- Nice to have later: a buggy and a hover drone.

## Weapons (on foot)

Up to four slots: main gun, heavy weapon, throwable, gadget. Weapons are unlocked with cash and upgraded three
times (damage, magazine, blast radius). Each has its own model, sound and screen shake.

- **Guns:** pistol, auto rifle, shotgun (sprays blocks), sniper (punches through thin walls), minigun.
- **Explosives:** grenade, sticky bomb (stick to walls, set off with a button, up to 6), C4 packs, timed
  demolition charge (huge), rocket launcher, grenade launcher, mortar (call in shells on a map mark).
- **Big lasers (the showpieces):**
  - **Cutter Beam:** a steady beam that slices through anything in a line, with a heat meter.
  - **Nova Lance:** a 2-second charge, then a thick beam that cuts a tunnel straight through a building.
  - **Orbital Strike:** mark a spot, and 3 seconds later a beam from the sky leaves a deep crater (one use per
    mission or a long cooldown).
- **Bombs:** air-drop bombs from the jet, cluster bombs that split, a big "Breaker" bomb from the cargo plane
  (unlocked last, makes the biggest hole in the game).
- **Gadgets:** jetpack (short hops), grapple hook (pull yourself or pull walls down), shield wall, sledgehammer
  (melee for blocks).
- Every explosion shows a bright flash, a shockwave ring, flying debris, lasting smoke and scorch marks, and plays a
  layered boom that sounds different near and far. Hit pause and screen shake scale with size.

## Modes

**Solo**
- **Missions** (start with 12): demolish targets in a time limit, heists (blast in, grab the loot, get out),
  "bring down the tower in one blast", destroy the convoy, sink the ships, defend a point from drone waves, race
  through checkpoints in a vehicle. Each mission has 1–3 stars and a par time.
- **Sandbox:** everything unlocked so far, spawn any vehicle, rewind the map with a reset button, slow motion
  toggle.
- **Daily Demolition:** the same target and the same seed for everyone each day. Only your first try is ranked,
  and the score goes on the daily leaderboard.

**Multiplayer (room code, up to 4)**
- **Co-op missions:** the same missions with more targets.
- **Wreck Race (versus):** each player has a city block. Whoever destroys the most blocks wins.
- **Team Battle (2v2):** each side has a base made of blocks with a core; first to destroy the other core wins,
  with vehicles on both sides.
- **Free Play:** shared sandbox.
- Friendly bots fill empty slots in co-op so a small group still has fun.

## Networking (keep it light)

- The host is the authority for the block world. Clients send actions such as "fire weapon X from here, this
  way" and "explosion at (x,y,z) radius r". The host applies them in order and broadcasts compact **edit events**
  (explosion sphere, laser capsule, single block hit) with a sequence number. Every client runs the same
  deterministic edit code, so worlds stay identical without sending blocks. Collapse uses fixed seeds so it
  plays out the same on every screen; falling chunks are effects only, and the rubble they leave is decided by the
  host and sent as a short list.
- A player who joins late gets the seed plus the list of edits so far (compressed). If the list grows past a set
  size, the host sends the changed chunks instead.
- Players and vehicles: each owner sends their position and state 15 times a second, smoothed with interpolation
  on other screens. A shot is checked on the shooter's own screen, like Duelpoint.
- Bandwidth target is under 20 KB/s per player during heavy fighting.

## Progression and showing off

- Cash from destruction (each block's value depends on its material), mission stars and challenges. Spend it on
  weapons, upgrades, vehicles and paint jobs (original patterns, no logos).
- **Damage Report** at the end of every round: blocks destroyed, biggest single blast, tallest thing toppled,
  vehicles wrecked, and a short replay of the best moment. It can be saved as an image to share.
- Personal records and friend/global leaderboards for the daily challenge and each mission.
- Destruction combo: blasts in quick succession multiply score, with a big readable counter.

## Controls

- PC: WASD move, mouse aim, click fire, right-click aim/zoom, R reload, Q swap weapon, G throw, F gadget,
  E enter/exit vehicle, Space jump/jetpack, Shift sprint, Tab score, M map. Settings let you change sensitivity
  and invert flight.
- Touch: move stick on the left, aim by dragging on the right side, big fire button, contextual buttons (enter
  vehicle, throw, gadget). Vehicles get simple touch layouts (jet: tilt-stick plus throttle slider).
- Controller support if the kit already provides it.

## Performance budget (Chromebook first)

- Smooth mode on by default for weak devices (detect at start, saved in localStorage `bf-lite`):
  view distance 120 m, fog, no shadows, low-res render scale 0.75, fewer debris, chunk rebuild budget 4.
- Full mode: 250 m view, one shadow-casting sun with a small shadow map near the player, more debris.
- Draw calls under 150, triangles under 400k in Smooth. Chunks far away use lower-detail meshes or are hidden.
- No per-frame allocation in hot loops; pools for bullets, debris, smoke and sounds.
- An FPS meter in settings, and auto-drop to Smooth if the average falls under 28 fps for 5 s.

## Look and sound

- Bright, sunny, chunky toy style: soft colours per material, edges darkened slightly, warm sky, blue sea with
  simple waves.
- Vehicles and crew are built from simple shapes in code, with recognisable silhouettes and our own designs.
- Sounds made with Web Audio (no big files): layered booms, crumbling concrete, glass tinkle, engine loops, laser
  hum. Music is an upbeat loop with an option to mute.
- HUD: health, weapon and ammo, minimap with targets, destruction score and combo, vehicle HP and speed.

## Build order

1. Block world + meshing + bullets and grenades on foot in a test yard. Measure fps on Smooth.
2. Collapse, falling chunks, debris, smoke, fire. Make destruction feel great.
3. Rustbay map generation and landmarks.
4. Tank, then boat, then helicopter, then jet.
5. Full weapon list, the three big lasers, bombs.
6. Missions, Sandbox, Daily Demolition, progression, shop, damage report.
7. Multiplayer: edit events, late join, co-op, Wreck Race, Team Battle.
8. Menus, touch controls, polish, sounds, Chromebook pass.

## Tests (must pass before calling it done)

- Node sim test: same seed plus the same edits gives an identical world hash on two copies (the multiplayer
  guarantee); collapse detaches unsupported groups and leaves supported ones; explosion radius respects materials;
  edit list replay for late join matches.
- Browser test with Playwright: load, start a mission, fire every weapon, enter and drive every vehicle, topple a
  tower, no console errors, and screenshots of each.
- Two-browser test: host and client in a room, both blow things up, compare world hashes at the end.
- Performance: run a scripted heavy-destruction scene with CPU throttling ×4 and report average and worst frame
  times for Smooth and Full.

## Decisions (add here while building)

First build (the playable core):

- **World:** 512 x 96 x 512 blocks of 0.5 m in one byte array (25 MB), 32-block chunks. The town is always seed 7 (it is
  hand-laid in code); the seed only changes small things. Textures are a 4x4 sheet of 256 px tiles painted by code; the
  block shader picks a tile and repeats it over merged faces, so a chunk is one draw call (two with glass).
- **What holds things up:** ground materials (rock, sand, grass, asphalt, dirt) never fall and hold anything touching
  them. After every edit a search runs from the hole's neighbours, diving down first. A piece that cannot reach the ground
  comes away. One block is enough to hold a building, as in the game that inspired this: shoot the last support.
- **Falling pieces are pictures, not world.** The loose blocks leave the world at once (the same on every screen). What
  you see is a mesh that falls and tips, and its bottom is crushed into debris as it lands while the rest keeps coming.
  Rubble does not go back into the grid yet (the prompt asks for it): it would need the host to send it.
- **Edits are the only way the world changes in a match:** blast ['s'], beam ['c'], block hit ['b']. The host orders them;
  everyone applies them with the same code. The two-browser test ends with equal world hashes.
- **Weapons:** number keys and the wheel pick from every weapon you own (no four-slot limit). Grenades are always on G.
- **Vehicles are free to use.** Cash buys weapons only, for now.
- **Missions:** eight, each "destroy enough of a landmark in time", plus one "destroy 25,000 blocks".
- **Measured (software renderer, so only the counts mean anything):** Smooth mode draws 185-215 calls and 57-71k
  triangles downtown; sim and effects cost under 1 ms a frame on average; a 7 m blast on the warehouse takes 13 ms.

Second pass (the cube look, and collapses that feel better):

- **Look:** everything is built of little flat-coloured cubes. Each tile of the sheet is 16 x 16 flat squares (four to a
  block), drawn with hard edges; the shader gives every cube its own slight shade so walls never repeat. Faces get soft
  corner shading from their neighbours (worked out in the mesher, on in both modes). Vehicles, shells and the weapon in
  your hands use the same cube textures and square shapes; smoke and dust are small squares.
- **Thin leftovers snap.** Next to a hole, a slice of structure only a few blocks across (8 for weak materials, 5 for
  concrete and metal, 1 for steel) breaks too, so a sliver of wall no longer holds a building up. Steel cores still do.
- **Falling pieces smash what they land on.** While a piece is being crushed, the host adds small blasts (flag 2: no
  fireball, no harm to players) where it touches, so a tower takes the houses under it with it. Same on every screen.
- **Measured:** corner shading about doubles the triangles (107-137k downtown in Smooth, about 200 draw calls); a 7 m
  blast is 4 ms; sim and effects average 0.7 ms a frame.

Third pass (finishing, and richer textures):

- **Textures:** 32 tiles of 32 x 32 cubes (eight to a block, 6 cm), each cube lit on two edges and shaded on two.
  Real detail drawn cube by cube: mortar lines and burnt bricks, wood grain with knots, nails and plank joints, concrete
  panels with bolt holes and drips, window frames and glints, rust runs on metal, scalloped roof tiles. Tops, sides and
  undersides can differ (grass over a dirt side with a ragged lip, gravel roofs, plank ends). The shader adds slow
  weathering over big areas so no wall is one flat tone. Glass shines in the sun. Clouds are blocks; blasts are bursts of
  glowing cubes; smoke and dust are small solid cubes that shrink.
- **Sound:** an engine voice and a noise voice retuned every frame (tank rumble, rotor chop, jet roar, boat, jetpack,
  wind), and a small tune on the menus (Settings can turn it off).
- **Touch:** left thumb moves, right thumb looks, round buttons for fire, second weapon or grenade, jump (up, bombs),
  in and out, swap (down in the helicopter) and sticky bombs; a pause button at the top.
- **Joining late:** in Free Play, Wreck Race and Co-op the host hands a newcomer the match and every edit so far (up to
  9000); they replay them and hold the same town. Tested with two browsers.
- **Base Battle:** two forts (west and east), each a steel vault round a fuel core. Seats 1 and 3 against 2 and 4,
  eight minutes, the core under 45% loses; on time, the more damaged core loses. Not open to late joiners.
- **Fire:** a blast near wood or leaves can light them; the host walks each fire from block to block with small burn
  edits (flag 3), so it spreads the same for everyone and dies when it runs out of wood.
- **Upgrades:** three levels per weapon in the Armory: bullets hit 30% harder a level, blasts and beams are 12% wider.
- **Damage report picture:** SAVE PICTURE on the report downloads a 1200 x 630 card of the view with the numbers.
- **Scores:** the blocks you destroyed are posted to the hub at the end of every round, like the other games.
- **Slow machines:** in Smooth mode, a frame rate under 24 for six seconds turns the corner shading off.
- **Cover and shots** are made by tools/blastfield-media.cjs; the hub entry is written out in HUB_ENTRY.md.

Fourth pass (closer to the voxel look the owner pointed at; the style, never its content):

- **What that look is made of:** flat cubes with no outlines, muted and weathered colours, a low warm sun with soft
  shadows and cool shade, haze, soft smoke, and above all many small modelled things. So:
- The edge lines on cubes are gone and the palette is quieter (grey concrete, dusty brick, dull grass with dry patches).
- **Shadows in both modes.** Full redraws them every frame. Smooth uses a 1024 map and redraws it only when a chunk
  changed, a piece is falling or you moved 12 m, so standing still costs nothing. Under 24 fps they switch off first,
  the corner shading second.
- A warm sun low in the sky, cool sky light, warm haze, a darkened corner vignette. Smoke and dust are soft again and
  the fireball is a soft glow; debris stays as cubes.
- **Eight more materials** (painted red, yellow, white and green metal, rubber, a lit lamp, rust, dark wood) and town
  props made of real blocks, so all of them break: parked cars, street lamps, fences round the houses, park benches,
  bins, barrels and pallets at the harbour, runway markers, door frames, window sills, chimneys, roof units.

Fifth pass (voxel models, a fuller town, Chromebook settings, the spawn menu):

- **Voxel models.** Every vehicle, person and gun is now a grid of small cubes (10 cm on vehicles, 8 cm on people, 2 cm
  on the guns in your hands), sculpted in code from boxes, ellipsoids and round bars, then meshed like the town: merged
  faces, soft corner shading, each cube a slightly different shade, painted camouflage from noise. Shapes are built once
  and shared by every copy. Tank: tracks with treads, road wheels, side skirts, sloped front, deck grille, turret with
  hatch, sight, rack and antenna. Helicopter: glass nose with frames, tail fin, engine, skids, stub wings with pods.
  Jet: tapering fuselage, canopy, intakes, swept wings, canted twin fins, two glowing nozzles, missiles. Boat: V hull with
  stripe, cabin, mast, radar, rails, twin gun. People: suit in the player's colour, helmet and visor, backpack.
- **Post effects (Full only):** the scene is drawn to a picture first, then a soft glow round very bright things, a slight
  warm grade and film grain. Colours match the plain view (checked: centre brightness 63 without, 59 with).
- **The town:** a church with a bell tower, clock faces and spire; a park with paths, a fountain and benches; a building
  site with a half-built frame, scaffolding, a hoarding and a tower crane with a load on its hook; rows of shops with glass
  fronts and striped awnings; balconies on apartments. West side: a brick factory with a sawtooth roof and a 28 m
  chimney that smokes, fuel tanks, a filling station with a canopy and pumps, a car park with marked bays and cars. East
  side: a suburb of houses with gardens, fences and driveways. Three new missions: Smokestack, Fuel Stop, Crane Drop.
- **Graphics settings:** Smooth (no shadows), Balanced (shadows redrawn only when something changed, no post effects),
  Full (everything), and Auto, which picks Balanced on Chromebooks, phones and machines with 4 cores or 4 GB or less.
  In every setting the resolution follows the frame rate: under 47 fps it drops 10% every 0.6 s (down to 55%), over
  58 fps it climbs back. Only at the lowest resolution do shadows and then corner shading switch off.
- **Spawn menu:** V (or SPAWN VEHICLE in the pause menu on touch) in Sandbox and Free Play. Four cards with pictures
  drawn from the real models. A tank or helicopter lands on open ground in front of you, a boat on the nearest water, a
  jet appears 38 m up, flying, with you in it. Twelve spawned at most; wrecked ones do not come back. Online, the host
  numbers each new vehicle and tells everyone; late joiners get the list.

Sixth pass (three maps, bigger things to break):

- **Maps:** SANDBOX opens a map picker; online Free Play and Wreck Race have a MAP button; missions have a tab per map.
  Co-op uses the mission's map, Base Battle and the daily run stay on Rustbay. Changing map rebuilds the town (a few
  seconds; a "Building..." bar shows while it fills in, nearest chunks first).
  - **Frostpine:** a closed valley with mountains to the north, a frozen lake (ice over water: blow a hole and it opens),
    a village of log cabins with snow on the roofs, a store and a church, a red sawmill with log stacks, a log ramp and a
    wooden water tower, a ski lift with chairs up to a lodge on the mountain, a radio mast, three wind turbines, 700
    snowy pines, falling snow, cool light.
  - **Sunstone Quarry:** high desert ringed by mesas, a dry canyon crossed by a rail line on a wooden trestle with a
    train on it, a terraced open pit with water at the bottom, explosive crates and dump trucks on the terraces, a
    crusher plant with silos and a conveyor down into the pit, a giant bucket-wheel digger, two oil derricks, a
    frontier town with false fronts and porches, a water tower, cactus, warm low sun.
  - **Rustbay** also gained a 25 m big wheel by the south shore and a striped lighthouse on the west coast.
- **Seven new materials** (snow, ice, sandstone, pine, red planks, logs, snow on roofs) with their own textures; the
  texture sheet is now 8 x 5 tiles. Snow, sandstone and the ground stones are terrain; everything built is breakable.
- **Missions:** Timber Mill, Lift Closed, Wind Down (Frostpine); Rock Crusher, Last Train, Digger Down, Oil Fire
  (Sunstone); Big Wheel, Lights Out (Rustbay).
- **Measured, Balanced setting, the four directions from each spawn:** at most 235 draw calls and 227k triangles
  (Rustbay downtown), 172 / 186k (Frostpine), 135 / 198k (Sunstone); game logic under 1 ms a frame. The resolution
  adjusts itself on top of that.

Seventh pass (looks, before the first deploy):

- **Water** has ripples (a tiling normal map of crossing waves, scrolled), sharp sun glints, and shows the sky at low
  angles; the sea, the reservoir and the quarry pool all use it.
- **Light:** stronger sun and less sky light on every map (more contrast, deeper shade), each map with its own mix.
- **Cubes:** every 6 cm cube in the town, and every cube on the models, gets soft bevelled edges and its own slight
  shade in the shader, fading out with distance so it never shimmers.
- **Trailer:** tools/blastfield-trailer.cjs records three stepped scenes (a tower coming down, the tank in the
  harbour, an orbital strike at the quarry) and encodes them with ffmpeg.

Phone fix and new cover (after the first deploy):

- **Phones could not move and the view shook.** Two causes, both fixed. (1) Some phones give touch pointer events no
  position, so the stick never saw the thumb move: touches now come from the page's own touch events (as Duelpoint
  does), and touch pointer events are ignored. (2) The ground check sampled 5 cm above the feet, so the player sank and
  snapped back every few steps; at a phone's frame rate that showed as shaking. Now the feet are checked just under
  the soles and the player stands exactly on the block. Checked in an emulated Pixel 5: the camera holds still, the
  stick walks, dragging looks, FIRE fires.
- On a touch screen the weapon panel moves up under the map (it sat under the buttons), the kit's round sound button is
  hidden during play (it took taps meant for FIRE; sound stays in the menus), and an upright phone is asked to turn.
- **Cover** is now square (600 x 600, as the hub shows every cover) with the logo centred: the tall tower blowing
  apart in golden light, seen from above the rooftops.

Left out on purpose for now: the helicopter winch (carrying loose block objects needs a second physics system),
rubble going back into the grid, the dam flooding the town (the reservoir drains), paint jobs, drone enemies and
bots, a trailer video, and a separate daily leaderboard (the hub's own score board is used).


## Pass: localized destruction
- Only what is hit breaks. The old "thin sliver snaps" rule is gone; a blast, beam or bullet removes just its cells.
- Pieces that lose support fall as one body and land back in the world as real blocks (edit 'p', sent by the host so every copy stays the same). Only a hard landing crushes, and at most a third of a piece.
- Bullet holes: dark marks on the wall at each hit, cleared when that block breaks.
