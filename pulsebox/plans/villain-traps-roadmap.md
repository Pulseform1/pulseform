# Keep Out!: roadmap (the "you are the villain" trap game)

Working title. Built from the idea in the video you sent: an **anti-platformer** where you are the villain and place
traps to stop a horde of little heroes reaching your tower.

**What we take from the video:** the idea only. You are the bad guy; heroes pour in from the left; you are dealt random
trap cards with a limited number of builds; survive the wave. **What we do not take:** its name, its characters, its
art, its levels, or its trap names. Ours gets its own villain, its own heroes, its own look and its own traps.

## The loop (a wave is about 60 seconds)

1. **Deal:** three random trap cards, each with a number of builds (for example "Spring Floor x4").
2. **Build:** drop traps onto the path in front of your tower. Heroes wait at the gate while you place them.
3. **Release:** the heroes run, jump and climb toward your tower. Watch your machine work (or fail).
4. **React:** during the run you get one free trap every few seconds to patch the leak.
5. **Count:** heroes stopped pay coins; heroes who reach the door damage the tower. Pick one of three upgrades.
6. Every fifth wave a **champion** hero arrives with a trick (a shield, a jetpack, a ladder).

## Ours

- **You:** a grumpy landlord wizard who just wants some peace. **Them:** cheerful door-to-door heroes who will not take
  no for an answer.
- **No blood:** a stopped hero pops into a puff of stars and their hat floats away.
- **Traps (about 30 at launch):** spring floors, trapdoors, swinging weights, rolling barrels, glue, fans, freeze
  plates, conveyor belts, bee hives, banana peels, falling pianos, portals that send heroes back to the gate. They
  combine: a fan blows heroes onto glue under a swinging weight.
- **Heroes (about 12 kinds):** runners, jumpers, shield carriers, climbers, diggers, ones that build bridges, ones
  that disarm traps.
- **Ten towers** (worlds), each with a twist: ice, wind, low gravity, darkness, moving platforms.

## Multiplayer (new: the video's game does not have this)

- **Co-op (2 to 4):** share one tower; each player has their own hand of cards and their own colour of traps.
- **Versus (2 to 4):** each has a tower; heroes you stop quickly are sent to a rival's gate.
- **Heroes against the Villain (2 to 5):** one player places traps while the others *play the heroes* with jump and
  dash. Swap roles each round. This is the party mode.

Rooms by code on our existing room servers.

## Chromebooks

2D with simple shapes and flat colours: hundreds of heroes on screen as one batch of sprites, no 3D at all. This is
the cheapest kind of game we make and should hold 60 fps on any Chromebook.

## Milestones

- **K0:** one tower, 6 traps, 3 hero kinds, 10 waves, solo. Private test link.
- **K1:** all traps and heroes, upgrades, champions, the ten towers.
- **K2:** co-op and versus.
- **K3:** Heroes against the Villain.
- **K4:** polish and launch (sound, cover, trailer, daily challenge).

## What shipped (and what went past this plan)

All of K0 to K4 is live, rebuilt as pixel art on a grid of tiles:

- The horde really runs the level: heroes jump walls two tiles high, bash through taller ones, fall in pits, get flung by
  springs and bombs into whatever is near. Nobody can be stuck for ever (after three seconds they smash or scramble on).
- 24 traps, 13 kinds of hero and champions; ten towers of eight waves with twists; Endless and the Daily Tower.
- Card picks each wave ("Pit: build x3"), builds you do not use are kept, and you can keep building while they run.
- Past the plan: the wizard's BOOT (tap the road to stomp, on a cooldown), combos with bonus coins, drag to lay bricks.
- Rooms: co-op (one tower), versus (a tower each), and the party mode, Heroes against the Villain: one player builds,
  the others play heroes with run, jump and dash, three lives each, and the villain changes every round.

## Longer roads (after launch)

Every tower starts longer than the last (27 tiles for the first, 4 more per tower) and the road grows 3 tiles at the
gate between every wave, so the last wave of the last tower is about three screens long. The new land is made from the
tower's seed, and the later the level the more kinds of land it uses: steps and hills first, then floating rocks, rock
ledges over the road, natural pits, pillars to hop, tunnels and cliffs. Dirt and natural pits cannot be dug away.
A camera follows the hero nearest the door; scroll with the wheel, arrow keys, A/D or the map strip under the road.
Hordes grow with the road, and the heroes lose patience sooner on long roads so no wave drags on.

## The horde learns (after launch)

The horde remembers what stopped it and, before each wave, picks lessons from its worst losses. How many lessons it
can hold grows with the wave and the tower (shown as HORDE SMARTS on the card screen, with the list of what they will
do next wave, so you can change your build). Lessons: jump every pit; hop over Spikes, Bombs, Glue, Springs or
Chompers; wait for Flame Jets, Geysers, the Saw or the Fire Bar; dive out from under Crushers; dodge the Boot (about
half of them hop clear); brace against Spike Balls, Bumpers, Zap Coils, Storm Clouds, cannonballs and boulders (half
the hurt, no flinging); and from SMARTS 3, climb on each other over walls one or two tiles too tall. Heroes say HUP!,
WAIT... or MISSED! when they use a trick. Against a builder who never changes, later towers let roughly half again as
many heroes through; a player who mixes up their traps gets that back.

## Locked building, the road slider, acrobats, and the victory screen

- Once a wave starts you can no longer build or dig: all that is left is the boot. Plan between waves.
- The bar under the road is a slider: drag it (or tap it, use the wheel, arrow keys or A/D) to see the whole road at
  any time. While they run the camera follows the lead hero until you look elsewhere; FOLLOW (or F) turns it back on.
- A very clever horde gains skills on top of its lessons: SMARTS 4 acrobatics (a second jump over pits and nasty
  floor traps, landing on their feet when flung), SMARTS 5 dashing through trap zones and dodging the boot more often,
  SMARTS 7 (the last tower and long Endless runs) ninja dodges that slip past a quarter of all hits.
- Clearing a tower opens a victory screen: stars, what it unlocked, and a big NEXT button (or Space) straight into
  the next tower, plus PLAY AGAIN and TOWER MAP. After the last tower it offers Endless.
