# Vesper, the moth thief

Original character. `vesper.py` sculpts the body, `rig.py` holds the skeleton and skinning, `motion.js` the moves, springs and cape cloth, `viewer.js` the drawing.

- Build: `PY=<python with numpy, scipy, scikit-image, fast-simplification> ./build.sh` (`./build.sh view` skips the sculpting). Output goes to `/tmp/vesper`.
- Pose sheet: `node shot.cjs vesper.html out.jpg run:1.0 leap:.8:far`. Showreel frames: `node reel.cjs`. Rigged file with baked moves: `node glb.cjs vesper.html vesper.glb`.
- Moves are key poses in `MOVES` (`motion.js`). `Rg`/`Lg` let a hand hold the edge of the cape.

## The summons

- `queen.py` sculpts the Lantern Queen (rigid pieces on joints, about 87,000 triangles). `summon.js` holds her poses, the dark stage, the effects, the padlock and the film camera. Vesper's side of each summon is `MOVES.summon` and `MOVES.eclipse` in `motion.js`.
- Everything in `summon.js` is worked out from the time since the move began, so changing a number in `SHOW` is enough to retime a beat.
- Stills: `node film.cjs vesper.html out.jpg summon 2.6 3.5 5.3`. Frames for a video: `FR=dir PART=0 PARTS=1 node film.cjs vesper.html x eclipse`.
- The `.glb` has the queen and both summons, but not the fire, light, moon or padlock: those are drawn by the viewer.

### Attacks

Physical: `summon` (Moon Scythe), `fists`, `rush`. Elemental: `fire`, `ice`, `bolt`, `gale`, `eclipse`. The quick ones are made with `quick(el, length, break time, extras, poses)`; `el` picks the effects in `strike()` and the colours in `PAL`. To add an element: a `PAL` row, a `quick(...)` entry, its effect in `strikes()`/`strike()`, and Vesper's own `MOVES` entry with `g: 'Elemental'`.

## The crew

- `people.py vesper|harrow|gus|poppy day|tower out` sculpts all four in both outfits, on Vesper's skeleton. Rosette is called `poppy` in the code and in old saves. It borrows pieces from `vesper.py` (cape, braid, feelers, buckle) and `crew.py` (bodies, faces, ears) by cutting them out between marker lines, so keep those markers. The Harrow in `crew.py` and the Vesper and Harrow in `plain.py` are the old ones and are no longer built; `folk.py` still uses the clothes tools in `plain.py`.
- `crew.js` holds who they are, their colours, build, how thick their clothes are for the cape (`bulk`), and their painted capes. `./build-crew.sh [names]` sculpts and packs, `./build-crew.sh page` makes `/tmp/vesper/crew.html` with all four.
- Vesper: tailcoat, pale waistcoat, wing down his back; day: navy hoodie. Harrow: quilted vest with a fur collar and a wolf's head on the back, taped hands; day: rust jacket with a fleece collar. Trousers are `legs(rows, who, ...)`, belts `ringbelt`, badges and pockets `sewn`.
- Rosette (the best friend: high red ponytail, yellow bow, freckles; tailcoat, check skirt and boots in the tower) and Gus (the joker: backwards cap, big grin, plaster; team jacket, long shorts, striped socks, keeper's gloves, bin lid). Their clothes are cut as panels, not carved: `wrap` (round the body, open at the front), `sleeve` (a tube along a path), `panel` (any grid of points; `who(i, j)` colours each square, which is how stripes and checks are woven in), `cutout` (flat shapes with holes, for masks and mouths). Hair is `scalp` (combed to one place) with `fall`, `piece` and `curl` on top; give each piece a little more `off` than the one before or they chew into each other. If a head changes size, change `hs` and `day` in `FACES` (viewer.js) with `HS` at the bottom of people.py. After a change of outline remake the runners (`cutshot.cjs`, `cutart.py`) and put the numbers it prints in `RUN` (cutin.js).
- Bone weights are bytes and must add up to exactly 255 (rig.py makes them so, `sew()` in viewer.js checks again): one short moves a point 7 mm and every edge looks chewed.
- Who they are: all four are at Candlewick High. Vesper, Harrow and Gus are he, Rosette is she. Gus and Rosette took the places of Tawny (owl) and Pip (bat), who are gone from the game. Their outfits are not meant to match their cognitos.
- `ways.js` holds how each of them moves. Any key in there replaces Vesper's move of the same name for that person; `w` is how quickly they settle into a pose. Harrow is heavy and square, Gus slouches with his hands in his pockets, Rosette stands with one hand resting in the other: keep a gap between them (`TS` in ways.js), they must not cross. Vesper has a hand in his pocket; Harrow folds his arms now and then.
- Checks: `cast.cjs` (front, back, faces), `poses.cjs` (all four mid-move), `ways.cjs crew.html out.jpg "harrow poppy"` (six moments of each person's own moves), `crewreel.cjs crew.html dir` (frames for a clip).
- Clothes tagged `trunk` ignore the arms and `skirt` bends as one bell of cloth (`rig.py`).
- The outline is a shell drawn inside out; three.js flips its normals for that, which is why `ink()` subtracts them.

## The other cognitos

In the game: Old Gatebreaker (Harrow, `cog.js`), Judge Bogwick the toad (Gus) and Miss Emberwick the fox (Rosette), both from `cog2.js`. Matron Hush and the Upside Baroness below belonged to Tawny and Pip and are no longer used.

- `cog.py hush|gate|baro out.bin` sculpts Matron Hush (Tawny's owl), Old Gatebreaker (Harrow's wolf) and the Upside Baroness (Pip's bat): rigid pieces on joints, about 80,000 to 105,000 triangles, a second or two each apart from Hush (about 15 s). The Baroness is sculpted the right way up and turned over when shown.
- `cog.js` holds their colours (`COGS`), resting poses (`REST`) and moves (`CLIPS`), and what never stops: Hush's clocks and pendulum, Gatebreaker's chains and loose gate, the Baroness swinging from her handle. `V.show.call('hush')` picks who answers the next `wait`; `V.show.crew.hush.play('mend')` plays a move; `call(null)` gives the stage back to the queen.
- In a fight `SHOW` in `summon.js` ties a skill to one of their moves (`crew(element, clip, length, when it lands)`), and `ways.js` gives their person the gesture to go with it (`casts`).
- The Lantern Queen's four wing sheets share one curve and each has its own layer (`uL`), so they cannot cross; `node wings.mjs` proves it (it repeats the sums in `summon.js`, so change both).
- What they look like now: Hush is a tall lady with a barn owl's porcelain face, a clock for a halo and a pendulum in her skirts; Gatebreaker stands upright, a lamp caged in his ribs and the railings fanned behind him (his clips were made on all fours, so `gate()` lifts his reaches and halves how far he leans); the Baroness's skirt is an umbrella blown inside out.
- Checks: `cogs.cjs crew.html out.jpg "hush:rest:.1:hero gate:howl:1.2"`, film frames `cogreel.cjs crew.html dir hush|gate|baro|queen [every nth frame] [moves]`, and as the player sees it `cogbattle.cjs battle.html dir gate 0 [nth] [seconds]`.
- How they move (cog.js): `track()` flows through its keys and only stops where a movement turns round. `SPR` puts every channel on a spring (quickness, settling) that looks slightly ahead, so blows land on time and the follow-through is late. `heave()` leans the body when it starts and stops, `drag()` leaves loose parts behind, `IDLE` holds the small things they do while waiting (random order), `EDGE` is what leaves a streak. The Queen uses the same springs (`QSP` in summon.js).
- The wolf's clips use his own channels: `pos` is hip height in metres, `look` is where the face points whatever the back does, hands are measured from the shoulder in the chest's space, `gr` puts them on the floor, feet stay planted and step by themselves, `air` lets go of the floor. `trem` is shaking.
- Weaknesses: `badge()` in battle.js draws the stickers (Weak!, 2 weak!, Resists) in the skill list and on the enemies while choosing. They only show once that element has been tried on that kind. Health vials take their owner's colour (`tones()` in vial.js): the Snuffer violet, Wicklings green, and each of ours their own, which jumps out beside them when they are hurt (`ouch`). Pictures of all of it: `uishots.cjs battle.html out wide|tall harrow`.
- Effects (vfx.js): two pools, two draw calls. `BITS` are thrown pieces (rock, sparks, smoke, feathers, ice, glows, moons, Zs), `CARDS` are big drawn shapes (shock ring, impact star, claw marks, crescent, sound ring, clock face, shaft, scorch, volt, whirlwind, halo). All motion is in the shader. `CUES` says what each move does and when, in the clip's own seconds. `show.tgs` is who it lands on (battle.js sets it); with several targets each gets a smaller share. Half the bits on slow machines and with reduced motion. Keep glow low: you must always see who is being hit.
- If a hit time in a clip changes, change `crew()` in summon.js too: damage, numbers and sound follow it. `show.eye` and `show.punch` drive the small camera follow and the push-in on the last blow.

## Standing and moving like people

`motion.js` adds a layer on top of every pose (`Body.live`): breath that starts in the belly, weight going from foot to foot with the hip rising over the straight leg, quick small looks, and hands that trail behind the shoulders. `LIFE` holds each person's rhythm. Nothing in it repeats and no two people share it. A pose has `lu` (the curve of the back) and `Rb`/`Lb` (shoulders forward) as well. Keep idle moves free of steady sine waves; put only events in them (a yawn, a knuckle crack). `node feet.cjs crew.html` checks that feet stay planted.

## Music

`music.js` plays one of two songs, picked by a coin toss for every battle; both are the owner's own recordings. `python music/bake.py a|b recording out.mp3` makes `music/a.mp3` (+13 dB) and `music/b.mp3` (+14 dB), cut to where the song starts and joined from the last chorus back to the first; put the numbers it prints in `LOOPS`. The song eases back while someone is choosing, goes under while the Snuffer charges, brightens when it is nearly beaten, and stops with the fight. The button top right or N silences it and is remembered (M is the map).

`music.scene(m)` is what the story does to whatever is playing outside a fight: `soft` and `still` turn it down, `sad` and `tense` let it die away and bring up a quiet piece instead, and `''` brings it back slowly. The two quiet pieces are made from nothing by `python music/calm.py sad|tense out.mp3`. `CUES` in story.js says when: how each scene starts, and what it turns to at certain lines. `tale.air()` is the same for walking about. `node tune.cjs` prints how loud everything is. `node music.cjs page.html` checks it in a real browser.

## The Keep

`KEEP=true PY=... ./build-battle.sh view` makes `/tmp/vesper/vesper-keep.html`: sixteen floors down (`FLOORS` in level.js), made afresh every time, with the battle as its fights and the Snuffer at the bottom.

- `floors.js` decides where things are (3 m cells). One road: big chambers end to end (`road`), joined by ways three cells wide (kind 4), with a runner (`lane`) laid from the door to the stairs. Off it, narrow halls (kind 2, or 3 where they lose their walls) go to small rooms with a jar, and one comes back to the road further on. Stairs (`flights`) are outside the grid, three cells wide and four deep, through an arch in the first and last chamber: `Halls.stairs` builds them, `Keep.well` and `level` say where and how high he is on one, and the door at the end takes him up or down. `Keep.past` remembers each floor as it was left. No drawing, so `node floors.test.mjs 3000` tests thousands. `halls.js` builds one out of about forty pieces, with its light painted into a small map. `THEME` is the one look every floor shares (stone, marble, brass, fog, carpet, what stands on the walls and in the middle of big rooms). Materials are numbers painted in one shader (`m==0` stone with panelling, a rail and a band of moons, `7` polished marble, `8` stained glass, `15` lantern glass); lamps are `lantern()` and `moth()` and always burn the warm `fl`, so they read against the jars. The five separate looks there used to be are in git before this change.
- `fiends.js` holds the 14 enemies: `DESIGN` (how each is built and moves), `MOLD` (health, weaknesses, moves, first floor it appears on). `DESIGN.shade` is the one dark shape they all wear in the halls: a moth that ate the lamps, wings folded until it has seen you.
- `gait.js` is the walk, run and sprint, driven by distance so feet do not slide. `STYLE` gives each their own: Vesper pitches forward, Harrow charges low, Gus and Rosette have their own too. `step` changes the length of the stride and the reach of the foot together, which is what keeps the feet planted. `STROLL` is the same for walking. When they stop, their arms hang and only drift back to their own way of standing after a couple of seconds; idles are meant to be slow, and `node calm.cjs page.html` measures how fast heads and hands move while nothing is happening.
- `keep.js` is on foot: keys, touch, camera, shades (wander, notice, chase), the strike and the valuables (`LOOT` in `fiends.js`). A shade has to look at you for a while before it is sure (`sus`, the question mark that fills); running past the back of one is safe, sprinting within 7.5 m makes it come and look at a walk. It gives up after 2 s out of sight, 15 m or 11 s, and then ignores you for a moment.
- `cutin.js` is the way into a fight, all flat drawing on a canvas: the blow, then everyone running in as silhouettes against the shadow. The room behind them is a flattened picture of the real dome and they stop on the real spots (`survey()` in `battle.js`), so the drawing wipes straight into the fight. Remake its shapes with `node cutshot.cjs page dir cutshots.json 2` and `python cutart.py dir cut` after changing a model.
- `SPITE` in `fiends.js` is what makes each enemy frightening (glares, fangs, claws, size), laid over its `DESIGN`.
- Music: the halls have their own song (`music/c.mp3`), which is put down and picked up again round each fight. Outside there are two, `music/day.mp3` and `music/night.mp3` (the slow one): `HOUR` in `music.js` says which place has which, and `music.town(place)` changes over. Only the one that is playing is unpacked. It stops at the tower door, picks up again if you come back out, and both are let go once somebody jumps. `music/d.mp3` was the street's before that, and is kept but not built in. The two battle songs take turns.
- `battle.js` has the rest under `DEEP`: `descent()` is the whole run, `muster()` changes who is on the other side, `room_()` puts the battle room away and back.
- Health and glow carry over between fights. The stairs give back a quarter. Striking a shade that has not seen you: they are opened up and miss their first go. Being caught: they go first.
- `node keep.cjs page seed seconds careful|rash firstfloor` has a bot play it with the real keys. `node keepcost.cjs page` compares what frames cost.

## Sound effects

`python music/sfx.py music/sfx.mp3 music/sfx.json [pictures.png]` makes all 51 from nothing (noise, sines, struck metal; anything pitched is in A minor, like both songs) into one file. `sfx.js` plays pieces of it: `snd('pick', { v, r, x, d, duck })`. Every choice a person makes goes through `done()` in `battle.js`, so every button sounds; `HIT` picks the element's sound, `ouch` ours. `duck` makes the song step back. The button top right or M silences song and sounds together. `node sounds.cjs page.html` lists which sound each step asks for and checks that none is missing, unused or distorted.

## The battle

`battle.html` + `battle.js`: the four of them against the Snuffer (`shadow.py`) and two Wicklings. `party.js` is the place to change health, skills, costs, items, masks and what the enemies fear. Physical moves cost `hp`, magic costs `c` (glow).

- A round: Vesper, Harrow, the Wicklings, Rosette, Gus, the Snuffer. Knocking something down for the first time earns another go.
- `me` is whoever is acting and always stands at the middle of the floor; `FORM` stands the others round them for each camera, and `shot(name, true)` moves everybody on the cut. Nobody ever leaves the floor.
- `gap.js`: how far apart the two sides stand. `build-battle.sh` sets it (`GAPZ`, 1.7 m more than the viewers) and `reach()` stretches every dash, lunge and spell to match, so change that one number and check the cameras in `SH`/`SP`.
- The party stands on an arc in front of the enemies (`ARC`, one angle each). For someone's turn the others are placed from that person's spot and `arena.turn()` turns the room to match, so each turn has its own view. In side shots they gather on the near side, never beside the enemies. `handOver(m)` is the turn change: cut, grey picture, then the diagonal panel (`#blade`) sweeps the colour back in.
- `ours()` chooses a friend, `aim()` an enemy. `nofoe` hides the other side while the camera looks at ours.
- Two pictures, full and light. `pace.js` picks from the time each frame takes (three seconds of trouble, not a hiccup; back to full if light did not help, or once it has run smoothly for a while; after three failed goes it stays light) and `node pace.test.mjs` tries it on made-up machines. The player can fix it with G or the button under the sound (`vesper-look` in localStorage). Light swaps everyone to about a third of their triangles: `lod.mjs` makes shorter lists over the same points, so the same skeleton, paint and outlines work, for about 0.7 MB in the page; `person().lite(on)` puts them on and takes them off.
- The page holds gzipped models and a lighter Vesper (`/tmp/vesper/lite`), so it is smaller than when he was alone.

 Build with `PY=... ./build.sh`, then `PY=... ./build-battle.sh`; the page is `/tmp/vesper/vesper-battle.html`.

- The queen waits with the looping `wait` move; an attack then joins its normal timeline at `JOIN[...]` in `summon.js`, and her pose blends across.
- `vial.js` is the enemy's health: a small, quiet glass tube of four lobes in a zigzag (the owner's drawing) at the right of its chest (`vialAt()` places it from `foe.mid`); its name and weaknesses are `#know`, top left. It empties right to left by area, fizzes off what was lost, and at nothing cracks and shatters; `vial.gone` tells the fight it may move on. It swells and flashes for a moment after every hit (`e.hot`), and the lost part burns white before it goes.
- `boot()` draws everything once behind the loading screen (`once()`), so no shader, shape or picture is prepared mid-fight, and times a few frames to choose the lighter picture up front. `node lag.cjs page` must report 0/0/0 during the first summon; `node live.cjs page` checks the start on a real clock.
- `E` is everyone on the other side (`hp`, `weak`, what is `known`, its `vial`); `tgt` is who is chosen and `all: 1` in `SK` marks attacks that reach everyone. `stage()` moves the chosen to the middle, where every attack lands, and the rest aside. `LAY` holds where everyone stands for each view and `cutTo(shot, layout)` changes both at once, so nobody is ever seen shuffling; choosing a target always uses `front`. Every attack then plays in the one `side` view, with no cuts inside it (the cuts in `SHOW[...].cam` are only for the model viewer). Abilities answer to keys and touch, never the mouse, and a wing is lit only after you back out of it (`node hands.cjs page mouse` and `touch` check this). Left/right or A/D switch target in the menu, the attack list and while aiming.
- `aim.js` draws being chosen: spikes, the torn moon ring, the thread through everyone, ink round the feet. `V.tone()` is the flat copy slipped out behind a figure. `DK` darkens the room.
- `wick.js` is the light little helper enemy, with the same handles as `Foe`.
- `foe.js` is the enemy in motion: `ACT` holds poses as goals and `SPR` the spring each joint chases them on. `node pose.cjs vesper-battle.html out.jpg claw:.95:-60` photographs any pose.
- `arena.js` holds the rooms. `ROOMS.candleVault` is the first; a new one is a function that fills a `Kit` with solids and lights and returns `step(t)`. Then `new Arena('name', ...)`. The room is cut away in front of the camera and its upper half burns off when the queen is out.
- Nothing is loosed until `aim()` is confirmed.
- `SK` the attacks and damage, `WEAK`/`WEAKW` what they fear, `PLAN` its turns, `SH`/`SP` the camera shots (wide and phone).
- Every wait goes through `sleep()` on one clock, so `play.cjs` can press keys, take stills and record frame by frame. `soak.cjs` has a bot play whole battles.
- Lettering: Grenze and Grenze Gotisch, SIL Open Font License, embedded in the page.

## The front page

`title.js`: `Title` is a place with its own camera (`shot`) and its own way of moving people (`cast`), and a moth, torn silk and wax worked out in one shader; `front()` is the menu over it. Only Vesper is on it: `STAND` says how he stands for each line of the menu. (`HOST` is for the pictures in `hold.js`.) `poster()` and `unposter()` in `battle.js` put it up behind the loading curtain and take it down. Begin starts the day in his room. The tower can only be reached by walking there. It is skipped when `window.STILL` is set (the test clock) unless `window.TITLE` is too.

## The menu in the game

`hold.js`: Esc, Tab, or the button on a phone. `halt()` in `battle.js` stops everything (`HOOK.hold`: nothing is stepped or drawn), hands over a picture of the world, and starts it again. `sitter()` takes Vesper's picture (the bow, cape out) once behind the loading curtain, in both sets of clothes. `hold()` paints a flat canvas (world in violet, the wing with rings on it, him) and puts words on top: `LIST`. Crew, Pockets (things can be used from here), Controls and Settings (shared with the front page: `PANELS`, `knobs()` in `title.js`), Title (`home_()` puts everything back), Carry on. The staging (freeze, flood, sweep, silhouette, big word) follows the genre; the picture, shapes, letters and colours are ours, and must stay so.

## The line: home, school, town, Downtown
Each place has its name under it (drawn in `paint`, last). The night song is checked by `night.cjs`: every stop by train, and out of the tower both ways.

The game starts in his room, beside the bed (`room.js`); the first time he goes out you see the neighbourhood from above. `suburb.js` is Hollyhock Row, a small crammed neighbourhood late in the afternoon: `LANES` is where you can walk, `PLOTS` is one row per house, and each house is made from its plot. His own house is the blue one at the bottom of the lane with the moth window.

- `homes.js`: the tools (`kit()`), the wall and glass shaders, and houses in five manners (`MANNER`: timbered cottage, painted boards, brick, modern, old shop-house). Walls are told what they are made of (`KIND`); rooms behind windows are worked out in the shader.
- `K.row()` in `homes.js`: a terrace with no gaps in it. Every outdoor place is closed off with them, so there is nowhere to see past the last house. After moving anything near an edge, look all the way round from there.
- `train.js`: the train menu. No words: the four places are cut-outs in the inks of the cut-in (`cutin.js`), black until looked at and then green, joined by one jagged line (`line()`, `ribbon()`) that lights as far as the place being looked at. The train sits where he is and runs along the line. A gold moth marks where the story wants him, chains and a red line mean not yet, the disc behind is the sun or that night's moon. `SHAPE` has the shapes (`cut()` makes holes), `LIVE` what moves. `ride({ at, stops, aim, t, moon, odd, snd, low })` gives back `{ done, gone }`: `done` is the place picked, or null for staying. Names are only `aria-label`s. Check it with `node trainsee.cjs look|go|phone|side|shut [part of day]`.
- `station.js`: the station, the train, the shops on the square, and the blue house.
- Shadows: `bake()` in `suburb.js` draws everything that stands still once from where the sun is, and every shader asks that picture (`sees()`). Move something and it needs baking again.

 The station at the top opens the map (`board()` and `LINE` in `battle.js`). School is `school.js`, Candlewick High: a front hall, a corridor either way, and classroom 2-B, with the city painted on the sky outside (`view()`). The tower stands in it as one tall ordinary building: nobody mentions it, nothing on the board or in a prompt points at it, and nothing about it moves. What the school is made of is `SKIN` in `school.js` (asked before the street's own materials in `homes.js`), `room()` there is what anything polished reflects, and `uAO` is the soft dark under the furniture. Outside, `lawn`, `hedge` and `way` are real, and what is over the hedges is painted at the end of `view()`; a thing he can look at may have a `view`, and then the camera goes to his eyes for a moment (`glance()` in `keep.js`). Town is `town.js`, Tallow Market at dusk: brick arches with the railway on top, a street of shops, a square with a market, a candle fountain and a picture house. It is a `Suburb` with nothing in it (`bare`) and its own light: the sun is nearly gone and every lamp is painted on one picture seen from above (`uG`, from the `glow()` list), which walls, glass, water and wet stones all ask. A new stop: a name in `LINE` and a line in `unbuilt` in `keep.outside()` (built on the first visit). Town is not Downtown; Downtown (`street.js`) is where the tower is. His house is `room.js`: one room, looked into through the wall that is not there (`eye`, and `indoors()` in `keep.js`); `near()` there lists what he can look at and what he thinks of it (`say`).

He walks by himself (`alone` on a place). The other three stand by the tower door Downtown (`wait` in `street.js`), look round when he comes, and go in with him.

## Portraits (a study, not used by any page)

`portraits/` draws Vesper's 2D head-and-shoulders pictures in code: `kit.js` brush lines and layers, `draw.js` face, eyes and clothes, `hair.js` strands and braid, `casual.js` everyday clothes, `faces.js` the five expressions (`calm`, `sly`, `shut`, `shock`, `mask`). `SS=2 BG= node portraits/go.cjs [names]` writes see-through PNGs beside it. A new expression is one entry in `FACES`. `harrow.js` is the same for Harrow (`harrow-calm`, `-grin`, `-mad`, `-shock`, `-shy`, `-laugh`, `-sad`, `-mask`): his own face, eyes, brows, hair and two outfits. Flat colour with one light shadow (under the hair, nose, lip and jaw only); an expression is one entry in `FACES_H`. Each has a mouth at rest (`m`) and two talking shapes (`talk`), drawn as `harrow-calm`, `harrow-calm-1` (part open), `harrow-calm-2` (open): swap them about every 90 ms while his words appear, go back to rest at a pause. None of these are in the game yet.

Vesper's coat, mask, dark eye shadow and braid belong to the Keep only. Everywhere else: navy zip hoodie, plain white shirt, no braid, no mole.

## The way in (street.js, plain.py)

The demo opens outside: `Street`, an ordinary evening street with a brick office tower at the end, then `Lobby`, the same building upside down with a gate in the floor, then floor 1. It is shown once per page load; `arrive()` in `battle.js` runs it, and `window.FLOOR = n` (the bots set it) skips it. The lobby has a door back to the street, up under the ceiling and on its head (`rise()`: they leap and turn over); the jump is one way. The tower comes apart at a fixed pace (`Street.step`, at most .125 a second) however fast you come, and nothing in it may be turned by `k*uT`, which spins it by the age of the game. The doors wind up into a hole torn along the wall's own bricks (`pt`, `torn()`), with more bricks circling and going in, holes in the wall breathe teal ribbons, and `follow()` turns the camera to the tower while you walk to it, unless the mouse is in use (`gaze`).

On foot (`hands()` and `step()` in `keep.js`): the mouse looks about with nothing held, by pointer lock, or where a page inside a page forbids that, by a hidden pointer and the window's edges. Escape frees it, a click takes it back, a fight frees it by itself. Held keys survive every change of scene; only losing the window clears them. A change of direction over 109 degrees is a turn on the spot (`spin`).

`city.js` is everything round the street: shop buildings along it and tall ones behind (3D), then flat cards. One mesh, one shader; a wall says its kind and the shader draws its windows to fit. Walls are one-sided. Nobody can enter a shop yet: `SHOPS` numbers them in the order they are built. What is behind a shop's glass follows its name (`SORT`), and the door is where the shader and `front()` both expect it: by the shop's number, odd or even. `props.js` makes everything on the pavement. `trees()` makes all leaves, bushes and flowers too. `lots()` is what keeps it affordable: the street is cut into lengths and into sizes, small things far away are not drawn, and distant trees have fewer, bigger leaves.

Walking about, the shadow lamp is fixed overhead (`HOOK.lamp`), not tied to the camera like the light on faces. Knees are hinges: `solve()` bends them in the plane the toes point along. Keep a running ankle at least .15 below the hip (`RF`, `SF`, `knee` in `gait.js`) or the thigh swings over the top.
- `uW` (0 to 1) is how wrong the tower has gone. It follows the distance to the door, and the bricks, the holes they leave, the bend, the sky and the hum all read it. Everything moves on the graphics card. The rest of the city is black cut-outs on purpose, a placeholder.
- The crowd is flat pictures that look solid: five faceless townspeople, eight sides, six steps of a walk and two ways of standing, on cards that turn to face the camera. Everything moves on the graphics card. They have no collision and thin out close to the camera.
  - `folk.py KIND out.bin` sculpts one (blazer, suit, coat, parka, cardigan) on a hero's skeleton; keep what it prints in `KIND.log` beside the bin, since the bake reads where the bag hangs from it. `folkbake.cjs vesper-keep.html dir sheet.raw` photographs all five, and `folkpack.py sheet.raw cut/folk.webp` packs the sheet. The build picks up everything in `cut/`.
  - The sheet holds what each spot is made of, not its colour (red jacket, green skin, blue skirt or trousers, red+blue hair, green+blue bag, grey the rest), so `crowd()` in `street.js` gives everyone their own colours.
- `plain.py` sculpts the everyday clothes on the same skeleton (`/tmp/vesper/plain/*.bin`), `person().wear(true)` puts them on. Coats, capes, masks and Vesper's braid are for the Keep only; they change just inside the door.

## Faces (viewer.js, FACES / SKINF / HAIRF)

Nothing on a person is cel-shaded: light goes round softly, shade is the same cloth about a third darker and cooler, and creases are only hinted at. `uKy` and `uFl` are the light of the place, on the lit side and in the shade; `keep.js` `look()` sets them.

A face is drawn, not lit. The shading is worked out in the head as it was sculpted, so shadows are simple shapes on purpose: fringe, one side of the nose, under nose, lip and jaw, plus a few thin lines (eye crease, nostrils). The light only picks the side. `FACES` holds each person's numbers (head size, fringe height, eye height, kind of hair, shade colour). Hair is strands (`HAIRF`): noise run along the way it is combed, with one soft sheen across it. Outlines are thin, a darker version of whatever they go round, never black, and none cross the front of a face.

Eyes, lashes, brows and lips are `flat()` pieces (vesper.py): the drawn curve cut out as a sheet and laid on the skin, never carved and thinned. Cloth takes its light from its broad shape (`mesh()` in sculpt.py, and `vNs` in viewer.js for head and chest); people do not catch cast shadows, they only throw them. Check faces with a close camera from three sides, not one.

## Six more cognitos, two of them in the game (cog2.py, cog2.js, cog2.html)

The Winter Usher (stag), Madam Ninepin (cat), Dame Ouroline (cobra), Judge Bogwick (toad), Miss Emberwick (a fox with a market on her back, the only one on four legs) and Captain Halfmoon (a duelist, half white and half midnight, whose two blades join into a full moon), each with an arrival, three moves, a resting pose that never stops and a few slow habits. `./build-cog2.sh [view]` sculpts them and makes `/tmp/vesper/cog2.html`, a page to look at them on; `node cog2shot.cjs page.html out.jpg "bog:lick:.9:side ..."` photographs them.

Anything held goes in a `fist()` (cog2.py) and is moved with `grip()` (cog2.js), which turns the hand until the rod runs through the palm.

Three tall ones came after them (`cog3.py`, `cog3.js`, on the same page): the Long Lamplighter (his head is the lamp, a crescent blade on a pole), Sexton Vane (a cracked bell for a head, six bells on a yoke, a key as long as he is) and Madame Selvedge (a tailor; her shears come apart into two swords). They share one body: `torso`, `coat`, `sleeve` and `stilt` in `cog3.py`, `tall` in `cog3.js`. How they move: a clip only says where hips, chest, head and hands want to be. The rest is worked out in `tall`: the chest curls along its length (`soft` puts a bend in a piece's shader, `curl` is the same sum for whatever is fastened to it), feet stay planted until they have to step, the hands go with the chest, `two` puts the second hand on the pole, `aim` makes the weapon arrive last and fastest, the coat is two weights on a string per panel (`cloth`) and ribbons are ropes (`rope`). `hit` in a clip is when a blow lands. `COGS[id].lead` lets a cognito's hips start before its arms. Clipping: every hard part is a capsule (`solids`); `reach` finds an elbow that is not inside anything, `wield` turns what is held away from him, the coat goes outside the legs and under the arms (`over`), ribbons and bells are pushed out, tapes are tacked inside the coat. Only one of two things ever gives way, or they shake. `node cog3clip.cjs lamp|bell|stitch [clip]` measures it with the real points of the meshes, in hundredths of his size, and says what trembles. Standing is close to clean; fast swings still brush the coat. `node cog3film.cjs out.jpg "lamp:reap bell:knell"` makes strips and measures foot sliding, `node cog3reel.cjs lamp out.mp4` films one, `node cog3reel.cjs slow` tries bad frame rates. Nothing in the game uses them yet. `ONLY=lamp,bell,stitch ./build-cog2.sh view` puts just those three on the page.

Bogwick and Emberwick are in the game; the other four are spare. To use one: `./cog2.js` is already imported by `summon.js` (it adds itself to `COGS`, `CLIPS`, `REST`, `SPR`, `IDLE`, `EDGE` and `Cog`), give the page its `.bin`, and write its `SHOW` entries in `summon.js`. Clips in `cog2.js` are written small: `'when:a,b,c when:a,b,c!'`, where `!` is a strike and a bare `when:` is the resting pose.

Sound: everything goes through `music.n.out`, whose level is `music.level()` (volume squared, or nothing when off). The speaker opens the slider; M is on and off, minus and equals are down and up. Both are remembered in the browser.

Handing the turn over (`toss`): the light is thrown across as a small moth and whoever catches it gets wings of it. `node passer.cjs out.jpg [WxH] [n]`. Choosing who to heal shows a bar over each head with what it would give (`heals`, `healsAt`); heals are exact, so the number is what lands. `node healsee.cjs 2|4`.

Feet in a fight (`body.steps`, `tread` and `lead_` in motion.js): a foot stays where it was put until the body is too far from it, then steps; fast moves along the floor get running legs; in a turn the head goes first. Off outside fights. Start a move part-way with `body.play(k, at)`, never by setting `body.t` after, or he jumps. `node treads.cjs battle.html out.jpg 0-3`, and `ME=1 node queenshot.cjs ...` for Vesper up close during a cognito's moves (it says how far his feet slid).

What Harrow points out in the Keep: `n_shape`, `n_jar` (treasure on a stand), `n_stairs` when they first come near one (`noticing` in battle.js, with the camera on it, `keep.spyOn`), and `n_low`, `n_glow`, `n_up` after a fight, one at a time. Each is said once (`ST.flags`). What he says has to be how the rules really are. `tale.how()` is the same as a list, in the phone. `window.NOTICE = 0` keeps him quiet for tests; `node guided.cjs notice|after|rules` plays them.

All-out attack (`canAll`, `askAll`, `allOut` in `battle.js`): when every enemy is down and two or more of ours are up, a gold button offers it (Enter, or Esc for not now). Each of them crosses the enemies, their lights make one big moth (`bigMoth`, the Queen's wing art in their colours), and it drops on everybody. They think of it in the first Night Porter fight (`together`, after the second round; `ST.flags.allout`). `node allout.cjs porter|after|card [WxH]` plays it. `tale.porter` is what Harrow says when they reach floor eight, with the camera on him (`keep.spyOn`).

The Queen in a fight: `FLY` in `summon.js` has where she goes and what the camera does for each move (`SHOW[k].reel`, played by `C.reel`). Hits must stay at the times in `thud` and `boom`. `node queenshot.cjs vesper-battle.html out.jpg fire,ice` makes a sheet of stills. Reduced motion keeps the old side camera. She learns Mothlight (heals one) at level 2; older saves get it if there is room.

Passing the light (`ours_`, `SWAP`, `toss` in `battle.js`): the big blow of a skill landing on a weakness, on something still on its feet, earns another go, finishing blows included. If anyone else is standing, a sixth wing, gold, opens in the menu with the others (key T), and picking it chooses a teammate the way any ally is chosen. Nobody can be handed it twice in one chain, and each hand-over adds `LIT` to what they hit for (`m.lit`), until the chain ends. Going again yourself adds nothing. An enemy already down gives nothing, so a chain always ends.

## Menus: what each part is

`flat.js` holds the flat drawing that `title.js` and `hold.js` share: `cutout()` (a person with a paper edge, baked once), `ring()`, `moth()`, `wax()`, and `gate()`, the first page of all: a moon with bites out of it, Vesper in one flat colour on a roof, and outlined words that fill with wax from the top and drain again. Any key, click or tap opens it like an eye. It shows once per visit, not on coming back to the title. That first press is also what lets the browser start the music.

Pages (Crew, Items, Controls, Settings, Leave) fill the screen, with a very large heading, one line under it saying what the chosen thing does, and bars that run off the left edge. `PAGE` in `hold.js` says who stands on each one. The Crew page shows whoever is picked and takes their colours. `sittings()` in `battle.js` takes all the pictures behind the loading curtain, in both sets of clothes. On the Settings page, up and down moves between lines and left and right changes one.

## The two shops

How they look: `till.js`. Going in shows the shop's name on a slanted sign, then one flat colour floods the screen (`.flood`: turquoise for the chemist, orange for the mender) with the keeper printed huge in ink and one colour (`print()`), a pattern over them (`NET`: honeycomb or stitching), a slanted list and the wallet along the bottom. Sizes are in em off the `.sh` layer.

Both are on Tallow Market: `Bitter & Sweet` (the chemist, last on the left) and `Mended Here` (weapons and repairs, first on the right). `near()` in `town.js` offers the door, `shopping()` in `battle.js` takes him in and out.

- `store.js`: the rooms. `Store` is a place with its own camera and people, like the title. Nobody walks about in it. `lean` moves the camera: 0 while they talk, 1 with the list up. The keepers, Mrs Comfrey and Old Tack, are `DESIGN` entries made the way the shades are; neither shows much of a face, on purpose. The ceiling is added after the shadows' parts are listed, so that the big lamp can shine through it.
- `till.js`: the buying. `trade()` runs the whole visit: the first words, the list, the question at the door, goodbye. `TALK` is what they say, `ART` is a small picture of every single thing, `PAGE` is each list. One press finishes a line, another goes on.
- `party.js`: `BAG` (what can be used), `PRICE`, `GEAR` (weapons, guards, charms), `HOARD` (what each treasure sells for), `PURSE` (900 on the first morning). `wear()` works out what somebody can hold; `up_` and `down_` are read by `HIT` and `ouch` in `battle.js`.
- Money: every fight pays by how many there were and how deep it is, chests of coins pay 150, treasures can be sold to Old Tack, and the Warden pays 1200. What was bought and earned is kept between tries. After a try there is Go in again, or Back to town (T). Going back to the title starts over.

For any more shops: the shop stays visible behind its menu, every shop has its own paper, colours and things about, and the keeper speaks first and last. The look must stay our own.

## Loading, and how smoothly it runs

- `page.mjs` puts the page together. What the front page needs comes first, then the program, then songs, sounds and drawings, which go on arriving while the title is up (`IN(k)` waits for one). Take care: `IN` gives each thing once.
- `squeeze.mjs` packs a model to a bit over half the size and loses nothing; `UNSQ` in `page.mjs` undoes it.
- Only his room is built at the start. Every other place is built behind the curtain the first time (`wipe()` in `battle.js` stays shut until it is done), and everything for fights at the door of the tower (`arm()`).
- The cost of a frame is nearly all painting. `sharp()` in `viewer.js` puts a limit on how many dots are painted, however sharp the screen; `pace.js` goes over to the light picture when it is slow (`node pace.test.mjs`).

## Days

A day is morning, afternoon and evening. On weekdays the morning is school: it comes by itself after a night (or through his front door, on the first day and after coming back to a save), he only has to be there, and it gives Wits +1. The afternoon, the evening and the whole weekend are his. Nearly everything worth doing takes one of the three. The tower is only open in the evening, and after an evening there is a night, and he wakes up in his room.

- `days.js`: all of the rules and all of the words, and nothing that needs a screen. `LIFE` is what is kept: the day `d` (0 is Monday 5 October), the part `t`, the points `p`. `DEEDS` is everything there is to do, `SPOTS` is where, `ASK` is the lessons (the right answer is written first), `TONE` is the light in each place at each hour. Rain is worked out from the day, so it is always the same. The moon is full on the 24th and every 28 days after; fights pay double that night.
- Five traits, five ranks each (`TRAITS`, `STEP`): Wits (+glow), Nerve (+damage), Craft (better medicine), Warmth (+HP), Spark (cheaper shops). Some deeds need a rank. `boons()` in `battle.js` hands out what they do.
- `diary.js`: the candle clock in the corner, the wheel of wings, the card of things to do, the lesson, what came of it, the candle burning down, the week of candles at night, and the Diary page in the menu.
- `dawn.js`: every place was painted for one hour. `dawn()` gets into its shaders once, before they are first drawn, and `hour()` turns the light: a tint, a new sky, lit windows, no sun. Also the rain and the flames that float over things to do. A flame is only there if it can be done now, in the colour of what it is good for.
- `chime(where)` in `battle.js` is called whenever the time or the place changes: light, song (day, or night in the evening), clock.
- It is saved in the browser at every part of the day (`keepIn`, `kept`, `forget`). The title then says Carry on, and asks whether to start over.
- `class.js`: the lesson. `settle()` sits everybody down (fifteen pupils in one mesh, whose heads turn in the shader, and one of five teachers, one for each weekday) and `lesson_()` plays it. About once a week (`picked()`) he is asked something on that day's subject.
- Work: anything in `DEEDS` with `job: 1`. `wage()` says what it pays, which goes up after three shifts and again after seven (`LIFE.work` counts them). The board in town lists the jobs there; the paper round, the flyers and the hotel are found by walking about.
- What it did: `rose()` in `diary.js`. Vesper turns to the camera with a fist up (`keep.cheer`), a sign for every point flies from him into its wing on the wheel, and the bar under it grows. `did()` is only for a new rank or a raise. `reach()` makes the first points the easiest to see.
- Money: `wallet()` in `till.js`, top right wherever something costs or pays. `plan(-650)` shows what would be left.
- `node days.cjs` plays most of a week with keys (`TOUCH=1` for taps, `LATE=1` for the second half, `LATE=1 MID=1` for only the end); `node shops.cjs` does the shops.

The idea of days, traits and ranks is common to the genre. The names, the numbers, the wheel, the clock and the words are ours, and must stay so.

How the words are written: plain and short, the way somebody would say them. Say what a thing is or does first. No riddles.

## Levels (level.js, won.js, cogpage.js)

`level.js` has the rules and no pictures: exp needed, health and glow by level, damage by floor, the moves each cognito learns (`LEARN`), who is weak to what (`NATURE`), and the buff cards (`KIND`). `node level.test.mjs` checks the rules and plays a few hundred evenings with a team that never makes a mistake, to see how fast they climb.

- **The first visit.** Everybody starts at level 1 with about 70 HP, two weak moves and a cognito that is asleep (`m.lv.up`). The first time down there is an ambush (`ambush`), and each of them wakes theirs up on their first turn (`awaken`). Nobody can lose an enemy to a lucky hit before all four are awake (`FIRST`).
- **After a fight** (`spoil_`): Night Roll if there is one, then the results (`won`: four shadows in front of the moon, filled in with colour by a level), then a page for everybody who went up (`rise`), then a card (`giveTo`). All of it is kept in the diary (`lv`). A diary from before levels starts at level 1.
- **Eight slots.** Moves and buff cards share them. When they are full, one has to go, or the new one is left.
- **Night Roll**: the last hit of the fight has to land on an enemy that is already down, with something it is weak to. Three lanterns on a string, and a moth that lights up the one it lands on: more exp, more coins, or a buff card. Deeper floors deal better ones (`LUCK`).
- **What they are made of** (`GROW`, `stat`): Strength for slashes, punches and plain attacks, Magic for everything else, Guard for how much it hurts. Each cognito grows its own way. `force` and `guard` are how a fight uses them.
- **The cognito page** (cogpage.js) is one page used twice: in the menu (Cognitos), and by itself when somebody goes up a level (`rise`), with the old and new level, what every stat gained, and new moves marked. If there was no room for a move, `learn` asks about it straight after. Escape skips the rest of them. `back` draws the slanted wing, the moon and the picture on a canvas; `face_` is the words. `COGSEAT` in battle.js is where the camera stands for each picture.
- For tests: `B.after` opens every page by itself.

## The story (story.js, stage.js, talk.js, face.js, acts.js, fit.js, guide.js)
From the first morning in a new town to the first full moon, October 5 to 25. `ST.step` (0 to 20, listed at the top of story.js) is how far it has got, `ST.team` how many are in the party, `ST.tips` which tips have been seen (`off: 1` for none; Settings has a switch). All three are saved. A save from before there was a story opens as if it were over, with everybody together.
- **story.js** is the script: each scene is a list of things done and said. Vesper hardly speaks; `pick()` gives three things to say, and somebody answers that one. A line can begin with a mood, `'happy|Hey.'`. Everything can be skipped and leaves the world the same.
- From step 12 on the scenes wait for their day: `NEED` says how many nights have to be left (`toFull`). They hang on school mornings, so nobody can miss one, and the calendar comes round every 28 days, so an old save just gets the next moon. `hang()` is the once-only scenes with a friend while doing something in town; `said()` is what is said instead while Gus is not himself.
- `ST.flags` is kept too: `deep` (lowest floor reached), `gus` (he is out of the jar), `shelf`, `moonday`, `hang_*`.
- The night itself is `moonnight()` in battle.js. The Nightjar (`DESIGN.nightjar` in fiends.js) is sized to Vesper's and Harrow's levels, 5% less for every floor reached. At half health it opens (`tale.jar`), Gus joins, and from then on another try begins with him. Losing never costs the night.
- Rowan (`V.rowan()` in viewer.js) is Harrow's everyday model in other colours, made the first time he is needed; on a stage he is number 4.
- **stage.js** says who is there, where they walk, what they do and where the camera is.
- **face.js**: `MOODS`, and a mouth that opens with the letters being written (`shape`). It bends the drawn lines of the face, so it works in either set of clothes. `snap()` takes the pictures beside the words from the models, once for each mood.
- **acts.js** is the small acting; **fit.js** moves each arm a little for each person so nothing goes through anything. Do not edit fit.js by hand: change acts.js, then run `fitall.sh`.
- **chart.js** is the map: the round one in the corner and the big one on M (or a tap). It finds out where one can walk by trying (`push`), so nothing has to be drawn for a new place; only its ways out go in `DOOR`. `tale.aim()` is where he has to go next, `tale.todo()` how to get there in words. The train board picks out the same stop.
- `primer()` in diary.js is the three pages that explain what doing things is for, once, before the first card. `Wisp` in stage.js is the light he follows on the second night: it keeps ahead of him and waits.
- Scenes in the Keep are played in the middle of the nearest room (`indoors()` in story.js), wherever the fight ended.
- Irises are drawn on the white of the eye in its shader (`eyeInk`, `irises` in viewer.js), so they stay round and the lid covers them; `face.js` only says where they look and how big they are.
- The first time somebody's cognito answers, `gasp()` in battle.js plays what they say: `tale.fear` just before, `tale.woke` after, once each (`ST.flags`). `tale.land` is what is said on landing. Rosette's is in story2.js.
- Starting over: the last line of Settings, and Start over on the front page, both go through `twice()` in diary.js (a question, then a button held for 1.8 s). `look.again` in battle.js says what would be lost. `node again.cjs WxH[t]` checks it.
- While answers are up, the line they answer stays; if something was said after a question, the question is put back above it (`ask` in talk.js). `node q.cjs WxH scene:place ...` checks that nothing covers it.
- Leaving in the middle of a scene: `ST.scene` (which, how many lines are done, the answers) is saved after every line and `ST.at` is the place. `tale.back()` says where to pick up, `arrive()` and `below()` in battle.js do it, and the lines already read go by unseen (`past` in talk.js). `node leave.cjs 4` plays the first day and closes the game every fourth line; `node back.cjs scene:step:day:part:place:line` opens a save at any line.
- Where he is standing is kept too (`ST.spot`, written by `stand()` in battle.js every 1.2 s, when the page is put away and when the menu opens): the place and the exact spot, and in the Keep the floor, what is beaten and taken on it, and everybody's HP. `refloor()` puts a floor back. Nothing is written during a fight, so the game opens just before it. `node spot.cjs [menu] school:0:12 lobby halls:2 fight moon lesson` leaves and measures how far off he comes back (start the tower cases in a run of their own). The older checks need `NODE_OPTIONS="--require ./notale.cjs"`.
- **guide.js** gives one tip at a time, when it is wanted.
- `window.NOTALE = 1` before the page loads leaves the story and the tips out (`STILL` and `FLOOR` do too); the older checks need it.

### Between the first visit and the full moon

After the first fight nobody is sent home: they stop when he wants to (the stairs they came down by: Go home). Harrow explains the deadline the next day (`after5`), and then keeps teaching: `learn1` in Town, `learn2` to `learn4` on the floors, each once.
Every eighth floor (`GATE`) has a teleporter with the Night Porter in front of it (the Warden on the last). `ST.flags.gate` is the last one that is on. It goes to the desk on the ceiling of the lobby (`keep.fall()`), and the one under the desk goes back down. The hole in the lobby floor always goes to floor 1.
phone.js is Harrow's messages: `tale.text()` in story.js picks one for each part of the day. "On my way" goes there, and he is there (`ST.flags.call`, scenes `meet`, `gear1`, `heal1`, `run1`, `rest1`). P or a tap reads it.
On the day of the full moon with floors left (`tale.lastday()`), nothing else can be done; that night there is no going home, losing means trying the same floor again, and the Warden is followed straight away by the Nightjar.
**Things to do** (doing.js): each deed is acted out where it is done, with something in his hands (`PROP` in fiends.js), one small moment for the player (`ACT`: stop, beat, fill, or pick), and then the hours go by without a cut: `lapse()` mixes the light of one part of the day into the next (dawn.js `grab`, `mix`), the street hurries (`keep.rush`), and the camera slides home (`keep.ease`). Done well it is worth one more point, or a tip. `acts2.cjs out deed[:part] ...` plays them. candle.js is the candle: a solid model (`wax()` in fiends.js) made into pictures once, with a live flame; `wick.cjs 0 1 2 3x` shows it.

**The rule everything follows from:** a light can only be taken from somebody who is not looking at it. That is why Vesper and Harrow can see them (each looked straight at one), why nobody else notices, how Rowan was got (nine nights without sleep), why Gus was (he was looking at his phone), and why Rosette starts to see them (she watched it happen to the teacher). Keep to it.
Nobody knows anything they have not seen, been told, or worked out. `PAGES` in story.js is Rowan's notebook: six pages, found in order, one to a floor, near the stairs down (keep.js `leaf`, paper.js shows it). `script.py` prints everything anybody says, in order.
**Talking** (talk.js) cannot be skipped, only made faster (Escape, or the button): every line is still shown and questions wait. `ff.cjs` checks that. The other test scripts set `window.SKIP_` to get through quickly.
**Finding the way:** `goal()` is the one line under the candle, and comes up big whenever it changes (`#next`). P is the phone: messages, and Notes with `steps()` (numbered, from where he is standing, in plain words), `plan()` (what is left, ticked off) and `know()` (what has been found out). moth.js comes out when he has stood about or got no nearer for a while and leads him to the star on the map.
`guided.cjs first | learn | pages | way | come:gear | tele | last | end` plays each of these.

Checks (they expect the built page in /tmp/vesper): `maps.cjs out WxH[t] place:step:part:day` the map, `prime.cjs` the first-time pages, `hall.cjs out scene n` scenes in the Keep from awkward spots, `eyes.cjs out who moods` faces close up from all round, `bed.cjs` the bed and the cat, `land.cjs out` the first way down and both first cognitos, `wisp.cjs`, `flick.cjs lamp1|walk|moon1` the lights going out; `clip.cjs cast wear [moves]` measures how far hands and arms go into the rest of somebody, played for real; `desk.cjs cast:move:turn:shift` does the same with the desk and chair; `moods.cjs` draws every mood; `jar.cjs level 1` plays the Nightjar; `bits.cjs out scene:place:x:z:dir` plays single scenes; `tale.cjs day [skip]` plays a day with real keys (5 to 8: the sixteen days, Gus, the full moon, the morning after; `LOSE=1` loses the first try), takes pictures, and lists anybody standing in something or with a hand in somebody else.

**The first few days** `tale.early()` keeps everything that raises a trait or pays out of reach ("Maybe later") until Harrow has shown him round Town (`learn1`, `tut` 2). Sleep and the two shops always work, the map only marks the shops, and the tip about flames waits as well. `guided.cjs early`.

### The second month (story2.js)
`ST.step` 20 to 30, from the Monday after the first full moon to the second one (`TOLD` is 30). story.js puts these scenes in with its own; `two()` there says which month it is, and `NEED2` how many nights have to be left.
- What it is about: Rosette has stood on Hollyhock Row for eleven nights, because nothing can be taken while she looks. She forgot about her own. Vesper sees hers go, looks straight at it, and it goes back (`wall`). She joins (`party(4)` in `arrive`), and Miss Emberwick answers in her first fight.
- The tower goes on to `LAST` (32) once `ST.step > 20` (`keep.two_`): the Warden is gone and there are stairs behind him. Same halls, old colours (`OLD` in halls.js). Floor 24 has the Day Porter, 32 has both of them. `flags.cleared2` is all of it done.
- Ida Marsh was the night guard in 1987 and is Mrs Comfrey's sister, blank ever since. Her night book is five pages (`LOG`, `flags.log`). She hid Dorothy's light, so the count was always one short: that is the "not enough" Rowan heard.
- The show (`bigscreen` in story.js) is there so that everybody looks at it and not at their lamp. The Projectionist (`DESIGN.reelman`, `reelfight()` in battle.js) puts it on. It shines its light on somebody, who should guard. At half health Rowan gets the street to turn round (`tale.reel`): everybody is healed a bit and hits harder.
- It ends on: it goes four times, and the lights go up, not down. The third moon is December 19, the last January 16. Neither is written.
- Checks: `guided.cjs m2street | m2down | m2night | m2end | m2steps`, `moon2.cjs LEVEL [look|win]`, `level.test.mjs 1 2` (most teams take about eight evenings for the sixteen floors). Run at most two at once, or they time out.
- In any fight they were caught in, nobody can be knocked out before their first go (`MERCY`), and somebody who has just been revived is left alone until they have had one (`weak_`).

## The two films (blaze.js, jar.js, first.js)
Each plays once for each person and is remembered in `ST.flags` (`robe_<id>`, and `lv.up` for the cognito). Holding a key or a finger runs them three times as fast; nothing skips them. `window.SKIP_` and `STILL` leave them out, `window.FILMS = 1` puts them back.
- **blaze.js, the clothes.** `Fire` is the column, ribbons, sparks, floor, the dark, and a shape behind each of them (moth wings, a wolf, a star, a flower). `Burn` puts both sets of clothes on at once and cuts them along a front that spreads from where it began, by patching every material for as long as the film lasts. `robe()` takes one person or two: Vesper and Harrow change together (battle.js, `robed`), Gus in the middle of the Warden fight (`robedHere`), Rosette on her first night in the lobby.
- **jar.js, the first cognito.** Shut in a jar in the dark, eyes outside, out through the glass, light. `Glass` is all of it, `answer()` is the film.
- **first.js** is the acting: `a_see a_burn a_coil a_pose a_mine` for the clothes, `a_break a_call` for the cognito, different for each of the four. `HITS` is when the blows land.
- Look at them with `node blaze.cjs robe|birth who W H times` and `node firsts.cjs who`.

## The walk on the full moon (moonnight.js)
`uMn` in street.js is how far gone it is: `WARP` bends the tower with it, `MoonNight` adds the moon, a few wisps and the lights going in, and `body.moonwalk` puts the map and the clock away. One dark shape against one light: the first go had five times as much in it and nobody could see the tower. `node moonwalk.cjs [W H] [1]` takes pictures along it.
On that night the lobby only offers "Go down?" once every floor is done. A boss that was knocked down loses that turn, but not two running (`e.lost`).
If no frame has been drawn for a while the game offers to restart from the save (`#dead`), and a film whose clock has stopped ends by itself.

## Coming along behind (keep.js, behind())
In the halls everybody who has joined so far (`keep.team`) walks where Vesper has walked, a little to one side. `node trail.cjs team seconds` walks about and says whether anybody was in a wall or left behind.

## Teachers (teacher.js), and things that fight to be seen
`Teach` is what a teacher does all lesson: talk, write, point, walk, think, read. `node teachers.cjs close|film who`. Faces that lie in the same plane are pushed apart by `layers()` (city.js); `node zfight.cjs place` measures what is left. `node camcheck.cjs` finds scenes where the camera is inside somebody, `node swindow.cjs` looks out of the classroom and up the stairs.
Words are American: mom, color, sneakers, flashlight, Mr. and Mrs. with a period.

## Having it played
`node player.cjs serve 7001 [save.json]` opens the game for somebody who only gets the screen and the controls, and `node player.cjs 7001 "W:2 Space wait:1"` is one go at it: it does those things and answers with a picture. It is for playtests by somebody (or something) that has not read the code. What they found, and what was done about it, is checked by `node qol.cjs shop|look|fight|save|one`.
`node stroll.cjs out part:place:x:z:cy` stands somewhere and looks, at full quality. What was learned from critics who walked about: every place has its own crowd (`folk` says which sorts), every shop front its own goods (the shelves in `GLASS_F`, homes.js), the camera has its own idea of where it may go at school (`cam()`), and nothing floating is drawn right in front of the camera (street.js). Rosette remembers what she was told on the 15th (`flags.asked`), and Gus remembers noodles (`flags.noodles`).

On a phone: `node phonesee.cjs [w h]` stands him about, opens the menu and the controls with a finger, and checks nothing is covered or squashed (390 844 upright, 844 390 on its side). `W=390 H=844 node bits.cjs ...` plays a scene upright; a shot of two people can be given `tl`, where to look when the screen is that narrow. Walking about, anybody right against the camera goes see-through (`uClose` in viewer.js).
