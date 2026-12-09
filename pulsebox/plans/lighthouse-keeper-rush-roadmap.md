# Lighthouse Keeper Rush: roadmap

A 3D co-op party game for 1 to 3 players. One lighthouse, ten nights, ships to bring home, and something enormous in
the water that hates the light. Working title; everything in it is our own.

## The loop (one night is 5 to 7 minutes)

1. **Ships come in from the dark.** Swing the beam onto a ship and hold it there to guide it past the rocks. Every ship
   landed pays salvage and adds a light to the harbour town.
2. **The light eats fuel.** Coal burns down all night. No coal, no light.
3. **The creature circles.** It is called **the Undertow**: a whale-sized shape with too many arms. Light on it pushes
   it back out to sea; darkness lets it come closer. If it reaches the tower it starts breaking things.
4. **So you are always choosing:** the ship or the creature? Then the jobs pile up: the lens fogs, the door rattles,
   the basement floods.
5. **Dawn.** Count ships saved, tower damage, coal left. Spend salvage on upgrades. Next night adds something new.

Lose a night if the tower's strength hits zero (you replay that night; upgrades are kept).

## Who does what

| Players | Top: the lamp room | Bottom: the ground floor | Basement |
|---|---|---|---|
| **1** | Aim the beam, load coal that arrives by itself, sound the horn | (does itself: the dumbwaiter is automatic, the door bars itself) | (closed) |
| **2** | Aim the beam, take coal out of the dumbwaiter and load the lamp, wipe the lens, crank the gears | Shovel coal into the dumbwaiter and send it up, bar the door, shut windows, work the rescue winch | (does itself) |
| **3** | As above | As above, coal now arrives from below by chute | Break coal from the pile and feed the chute, run the pump when the sea comes in, keep the generator and fuses alive, chase out what crawls in |

With fewer players the missing jobs are done automatically but slower, so more friends is easier **and** more chaotic.
Players can swap floors any time by the stairs. Voice chat is not needed: there is a speaking tube (ping "COAL!",
"PUMP!", "IT'S HERE!") between floors.

## The ten nights (each adds one or two things)

| Night | Name | New this night |
|---|---|---|
| 1 | Calm water | Aim the beam, guide 3 ships, feed the lamp. No danger, just learn the tower. |
| 2 | Fog | Ships are hard to spot; sound the foghorn to make them answer. Two eyes far out in the fog. |
| 3 | The Undertow | The creature approaches whenever the beam leaves it too long. First time you must choose: ship or creature. |
| 4 | Salt and wind | The lens clouds with salt and must be wiped; windows blow open downstairs and let the lamp gutter. |
| 5 | The storm | Lightning shows you the sea for a moment. Waves flood the basement: pump or lose the coal. The gears jam and need cranking. |
| 6 | The wreck | A ship is already on the rocks. Winch its crew up the cliff while still guiding the others. Two shipping lanes. |
| 7 | Arms | The Undertow reaches the tower: arms at the windows (bash them off), it grabs the dumbwaiter, the door must be barred. |
| 8 | Blackout | The generator fails and fuses blow: the beam flickers. Wreckers on the rocks light a false lamp to lure ships; outshine it. |
| 9 | The brood | Small ones climb the tower and steal coal. A supply boat must be guided in for extra fuel, or you run dry. |
| 10 | The long night | The Undertow surfaces fully and attacks in three phases. Everything from every night at once. Hold until sunrise, then every player pulls their lever together for one blinding flash that sends it home. |

After night 10: **Endless** (how many nights can you last?) and a daily night with a fixed seed and a leaderboard.

## Upgrades between nights (bought with salvage)

Bigger lens (wider beam), better coal (burns longer), a faster dumbwaiter, storm shutters, a second pump, a bell that
warns when the creature is close, a harpoon-flare the bottom player can fire to buy a few seconds.

## Look and speed (realistic, and still fine on a Chromebook)

- **Realistic low-budget:** proper modelled lighthouse (stone, iron stairs, brass lamp, coal, ropes), a moving sea,
  rain and fog, real light and shadow from the beam. Night and fog do us a favour: they hide the distance, so we
  only ever draw the tower, a patch of sea, a few ships and one creature.
- **View: first person.** You are inside the tower, looking through your own eyes: up the iron stairs, out of the
  lamp-room glass at a black sea, down into the coal store. You only know what the other floors are doing by the
  speaking tube, the dumbwaiter arriving (or not), and the noises through the floor.
- **Eerie low light:** the only strong light is the beam. Inside there are oil lamps that gutter, the red glow of the
  coal, lightning, and whatever your own lantern reaches. Most of the screen is dark most of the time, which is
  the mood and also what keeps it cheap to draw.
- **Budget:** under about 60,000 triangles and 120 draw calls on screen, one real light (the beam) and cheap glow
  for the rest, sea as one animated surface, and the automatic resolution scaling already proven in our last test
  (33 to 53 fps at Chromebook size on a machine with no graphics card).
- **Tone:** spooky, not gory. The creature breaks the tower, never people.

## Online

Rooms by code for 1 to 3 friends on our existing room servers, drop-in and drop-out (jobs switch between automatic
and manual as people come and go). Each player's own character is run on their device; the night's events come from
one seed so everyone sees the same sea.

## Milestones

- **L0, look and speed test:** the tower cutaway, the sea, the beam, one ship, the creature's shape in the fog; frame
  rate on a Chromebook stand-in. Three pictures.
- **L1, nights 1 to 3, solo:** the whole loop with one player; upgrades.
- **L2, friends:** the three roles, rooms by code, the speaking tube.
- **L3, nights 4 to 7.**
- **L4, nights 8 to 10 and the ending.**
- **L5, polish and launch:** sound, music, tutorial hints, cover and trailer, Endless and the daily night.

Each milestone ends with a private test link before anything goes on the live site.
