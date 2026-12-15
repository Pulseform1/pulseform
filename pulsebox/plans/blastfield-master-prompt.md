# Blastfield master prompt

Use this when changing Blastfield. It says what the game should feel like, what we take from the best block-destruction
games (Teardown is the benchmark), what we have, what we are missing, and the order to build it in. Blastfield stays our
own game: no names, art, levels or sounds from any other game.

## The feeling we are after

Every building is a toy made of blocks, and the fun is cause and effect: you take out what holds something up and watch
the rest come down the way it would; you plan a route of destruction and then carry it out. Teardown gets this from four
things working together:

1. **Materials that behave differently.** Glass shatters at a touch, wood splinters, brick and plaster crumble, concrete
   needs explosives, steel needs heavy weapons, and the ground/bedrock holds everything up.
2. **Structure.** Anything no longer connected to the ground falls, and falling pieces keep their speed, tumble, smash what
   they land on and break up on impact.
3. **Momentum everywhere.** Vehicles, falling pieces and wrecks all carry their weight. A truck driven into a wall goes
   through it if it is fast and heavy enough; a car hitting a concrete pillar stops and crumples.
4. **Readable cause and effect.** Big, satisfying explosions, dust, debris and fire that spreads through wood, so the player
   always sees what their action did.

Its gameplay loop on top of that: freedom first (sandbox), then jobs with a clock that make you plan (prepare a path,
then trigger the alarm and race), and tools you unlock and upgrade.

## Where Blastfield is now

| Area | Teardown-style target | Blastfield today | Gap |
|---|---|---|---|
| Blocks | Many materials, each with its own strength | 30+ materials with blast softness and bullet hp | Good. Metal does not bend; fine. |
| Ground | Terrain holds things up; deep ground does not break | Sand, grass, asphalt, dirt, snow and sandstone break | **Ground must not break** |
| Structure | Unsupported parts fall | Collapse search; pieces fall and land as rubble | Pieces do not tumble or break on impact (later) |
| Explosions | Big, punchy, debris, dust, fire | Staged fireball, streamers, smoke column | **Radius is small; make them much bigger** |
| Fire | Spreads through wood | Fires start on wood and fuel | OK |
| Vehicles | Weight, momentum, damage, many kinds | Tank, attack heli, fighter jet, boat; part damage; wrecks keep momentum | **More kinds; cars; crashes keep momentum while alive** |
| Weapons vs people | Online play needs fair, readable hits | Bullets hit blocks and vehicles, not other players | **Bullets must hurt players well** |
| Loop | Sandbox, timed jobs, unlocks, upgrades | Sandbox, 20 missions, daily, online, armory | OK |

## Rules for this round (build in this order)

1. **The ground never breaks.** Terrain materials (rock, sand, grass, asphalt, dirt, snow, sandstone) are untouched by
   blasts, bullets, cutters and crashes. Craters are drawn as scorch marks, not holes. Buildings still collapse onto it.
2. **Explosions are much bigger.** Every explosive's blast radius goes up by about 60–80%, damage to people and vehicles
   with it, and the visual effect scales to match. Keep frame time on a Chromebook in mind: scale particle counts with
   the LITE setting.
3. **Crashes keep momentum.** A moving vehicle that hits a building carves through it if it is heavy and fast enough
   (energy = mass x speed squared, compared with the material's strength), losing speed for every block it breaks; it
   only stops when it runs out of energy. Helicopters and jets crashing into buildings plough in and become wrecks that
   keep going. Light vehicles bounce off strong material and take damage.
4. **Bullets hurt players properly.** Shots trace against other players (head and body), apply damage on the victim's
   screen, show a hit marker for the shooter and a direction flash for the victim. Headshots do double.
5. **More vehicles.** Each family gets variants with their own model, stats and weapons:
   - Tanks: light tank (fast, small gun), main battle tank, heavy tank (slow, huge gun, very tough).
   - Helicopters: scout (fast, light gun), attack helicopter, heavy lifter with twin rotors (tough, rockets).
   - Jets: fighter, interceptor (fastest, guns), bomber (slow, many bombs).
   - Cars (new family): hatchback, pickup truck, armoured truck. Cars are fast, crash and crumple, and plough through
     weak walls with momentum.
   The spawn menu shows every variant with its picture.
6. **Everything stays online-safe.** New messages are validated; the person who drives a vehicle applies its damage;
   edits stay host-ordered.

## Later (not this round)

- Falling pieces as tumbling rigid bodies that break apart when they land.
- Grab and throw small objects; ropes.
- Heist-style jobs: plan a path, then start the clock.
- Vehicle suspension and wheels that come off.

## How to check

- Every mode, map, weapon and vehicle runs with no page errors and no NaN positions (bug test script).
- Ground blocks count is unchanged after a big blast on open ground.
- Explosion radius on a test wall is clearly larger than before.
- A car driven at a wooden house goes through; driven at a concrete wall it stops and takes damage.
- Online: one player shooting another takes their health down on the victim's screen.

## Done (this round)

- Ground never breaks; explosions about 70% bigger; crashes plough through and keep momentum; bullets hurt players (head x2, hit marker, red edges).
- 13 vehicles: light, battle and heavy tanks; scout, attack and twin-rotor heavy helicopters; interceptor, fighter and bomber jets; hatchback, pickup and armoured truck; attack boat. Spawn menu shows all of them with pictures.

## Round 3: material strength and small blocks

- Small blocks: a block a blast or bullet only partly breaks is cut into 3 x 3 x 3 small blocks (17 cm). Only broken blocks
  store them (a 27-bit mask each), so the untouched world costs nothing extra. Bullets chip small blocks outward from where
  they hit. Far away (over 46 m on Chromebook settings, 80 m otherwise) they draw as whole blocks.
- Ground can be dug about 2 m (4 blocks) under where it started; deeper is bedrock.
- Armour: each vehicle zone has a thickness (tank front 160, turret front 190, sides 70, back 40, roof 30). Each weapon has
  a penetration (shell 150, rocket 80, bullets 3 x damage up to 60). Angle matters; weak shots bounce off tanks.
  Weak spots: lower front plate (60%), engine bay at the back (x1.4 damage), tracks (break easily, soak hull damage).
- Damaged vehicles smoke white, then grey, then black; they only burn once they explode.

## Round 4: crashing through, no hitches, pieces that stay

- Crash-through (like Teardown): on contact a vehicle breaks a box the shape of its front, nearest blocks first, while its
  energy lasts (weight x speed squared, plus engine push that builds while leaning on something). It loses only the speed
  that took. Steel, rock and the ground stop it. Same rule for tanks, cars, helicopters, jets and wrecks ('v' edit).
- Hitches removed: vehicle dents rebuild only the 0.8 m slices they touch, a few ms a frame; world chunks rebuild in steps
  over several frames (old mesh stays until the new one is ready); shaders for wrecks, vehicles and effects are built
  while the island loads; the crash fireball is capped at 6.5 m.
- Tank camera never drops behind the hull; looking up pans up. Gun elevates -8 to 40 degrees at its own pace, with a
  diamond showing where the shell will really go.
- Loose pieces rest at the angle they land: the grid under them holds hidden blocks for collision; breaking those takes the
  piece's blocks with them. Hard landings split pieces by material. Rubble stays (400 Chromebook / 1500 otherwise).

## Round 5: vehicles as bodies, blasts that push

- Tumbling: cars and tanks become rigid bodies (quaternion, corner contacts) when a blast throws them, a hard turn rolls
  them, or they leave a ramp at speed. Landing on the wheels drives on with the speed it had; on the side or roof it lies
  flipped until the driver holds Space (lifted and turned back onto its wheels).
- Suspension: springs for height, pitch and roll; the body dips braking, leans out of turns, bounces on landings.
- Ramps and stairs: the crash box rises at the slope a vehicle can climb (car 0.7, tank 1 per metre), measured from the
  ground under the nose, so slopes are driven up and walls still count.
- Blasts push: vehicles by distance and weight (host moves empty ones and sends 'vu' states), falling pieces flung and
  spun, rubble thrown, glass shatters further out (soft 2.4).
- Parts come off: rotors and tail rotors fly away, car wheels pop off (shots to a wheel, big crashes, hard landings) and the
  car drags and sparks on that corner, jet wings and tank tracks are torn.
- People and vehicles: stand on and ride vehicles, bump off their sides, shove empty cars (host applies others' shoves).

## Round 6 (not deployed yet)
- Craters: blasts in the ground carve a bowl half as deep as wide; the floor is scorched, a ring of dirt around it. Fixed a chunk rebuild stall that left sky showing in crater floors.
- Biggest blasts capped (10 m), fireballs compressed for big radii.
- Tanks: crash damage halved, crew never hurt by crashes, tear metal for less and force through steel (engine push no longer lost between layers).
- Vehicle against vehicle: rigid-body impulses through the contact point (mass, spin, roll, friction, crumple damage). A car hit sideways slides and spins on its wheels until it settles.
- Aircraft crashes (studied two Teardown clips): engines burn in flight with a flame streak and smoke; wings and tails shot or clipped off tear away as their own voxel pieces; a wing tip clipping a building cuts a notch and spins the plane down; shot down = burns and falls, no blast in the air; on impact the nose crumples, a wing goes, a fire ring splashes out, then each engine blows in turn and last the middle; the wreck slides and cartwheels, shedding parts; ground fires linger.
- Helicopters climb faster; head-on hits, hard drops with no rotor and rotor strikes end in the same crash sequence.
- New: Airliner (wide-body twin-jet, no weapons), Prop Fighter (guns + a bomb), Ground Attack Jet (heavy nose gun), Artillery Tank (lobbed shells), Flak Tank (bursts near aircraft), Rocket Tank (8-rocket salvo), Motor Yacht. Built lazily so startup is unchanged. Spawn menu now 6 rows.
