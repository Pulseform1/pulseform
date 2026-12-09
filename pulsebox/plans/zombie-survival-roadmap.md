# The Long Quiet: a big-town zombie survival game for Pulsebox

> Working title. Town and game names are ours and can change. This is a plan, not code yet.

Written in the voice of a small indie studio's devlog roadmap. We are two people and a lot of coffee. We ship small,
we playtest every week, and we cut anything that isn't fun by Friday.

---

## 0. What we studied, and what we take from it

We played and read about the best-known isometric zombie survival sandbox (Project Zomboid; it shipped stable
multiplayer, a much bigger map and multi-storey buildings in 2026). We take its **lessons**, never its map, names, art,
sounds, items, UI or text. Everything in our game is designed and drawn by us.

What makes that genre work, in our words:

1. **This is how you died.** The run ends. Death is the story, not a failure screen. Every run is a different short novel.
2. **The town is the main character.** Every house can be entered. Every drawer and fridge has something (or nothing).
   Loot makes sense for the room it is in: pills in bathrooms, tools in garages, cans in kitchens.
3. **Noise and sight are the real enemies.** One zombie is easy. The gunshot that brings forty is the mistake.
4. **Slow pressure, not jump scares.** Hunger, thirst, tiredness, boredom, panic, injury and infection pile up.
   You lose because of ten small choices, not one big one.
5. **The world runs out.** The water stops. Then the power. Food rots. Week 1 is looting; month 2 is farming.
6. **You get better by doing.** Skills rise with use, and books make them rise faster.
7. **Your base is your trophy.** Barricades, rain barrels, a generator, a garden. Building is how you say "I live here now".
8. **Friends make it a story.** Co-op turns survival into "remember when you set the kitchen on fire".

What we do **not** copy: its clunky inventory screens, its slow first hour, its menus inside menus.
Our rule: **one tap to loot a container, one tap to take all, two taps to equip.** Phones are half our players.

---

## 1. Pillars (every feature must serve one)

| Pillar | Means | Test question |
|---|---|---|
| **Every door opens** | All buildings enterable, all containers lootable | Did a player find something in a place they did not expect? |
| **Quiet is life** | Noise and sight drive everything | Did a player choose *not* to shoot? |
| **The slow slide** | Needs, wounds, decay, seasons | Did the player's plan change because the water stopped? |
| **Your place** | Barricade, build, farm, store | Did the player name their base? |
| **One more day** | Runs are short to start, long if you survive | Did they say "just one more day"? |

---

## 2. The town (the hard part, so it goes first)

**Target size:** a county about 4 km x 4 km of walkable tiles (1 tile = 1 m), so 16 million tiles. That is far too
many to store, so the town is **generated from a seed** and only what you change is saved.

- **Layout:** one downtown (offices, mall, hospital, police, fire station, school), three suburbs, a trailer park,
  an industrial strip, farmland with farmhouses, a lake, woods, a highway out (blocked).
- **About 2,500 buildings**, built from room templates (kitchen, bedroom, bathroom, garage, office, shop floor,
  storeroom...) snapped into house and shop plans. Each building gets a story seed: who lived here, did they flee,
  did they barricade, did they turn.
- **Chunks:** the world is cut into 32 x 32 tile chunks. Only chunks near the player are built (about 9 to 25 at once).
  Leaving a chunk unloads it.
- **Loot is rolled the first time you open a container**, from that room's loot table and the town's day count
  (fewer fresh foods as days pass). Until then it is just a seed. This is how a huge town stays light.
- **Saves are diffs:** only changed chunks (opened containers, broken windows, dropped items, builds, dead zombies)
  go to storage (IndexedDB on the device; the server for co-op). A month-long save should stay under a few MB.
- **Look: low-poly 3D seen from a fixed isometric angle**, the same kind of view as the game we studied, but every
  model ours. Built in three.js (which we already use):
  - **Camera:** orthographic, about 30 degrees down and 45 degrees round, with zoom in and out. No free rotation
    at first, so every building reads the same way.
  - **Models:** simple low-poly shapes with flat colours and soft vertex shading (no textures needed), so thousands
    of objects stay cheap. Houses are walls, roofs, doors and windows snapped from a kit; furniture is a few boxes each.
  - **Characters:** chunky low-poly people with a few bones (walk, run, sneak, swing, bite, fall), zombies the same
    bodies with torn clothes, grey skin and a lurch.
  - **Inside view:** walls between the camera and you drop to knee height and roofs fade out when you walk in, so
    you always see your character and the room.
  - **Light and mood:** a day and night cycle, flashlight and lamp light that you can see from outside (and so can
    zombies), rain, fog, and a vision cone that darkens what your character can't see.
  - **Hardly any blood or gore.** Hits land with a puff of dust, a flash and a stagger; zombies fall over and fade
    out after a while. No wounds shown on bodies, no dismemberment, no pools. At most a small dark smudge where
    something fell, off by default. The fear comes from sound, darkness and crowds, not from gore. Injuries to you
    show as icons and a limp, never as graphic detail.
  - **Speed tricks:** instanced meshes for repeated things (fences, trees, cars, shelves, zombies), one merged mesh
    per chunk for walls and floors, and lower detail far away.

---

## 2b. Weapons (plenty, and each one a trade-off)

About **60 at launch**, all found in places that make sense, none with a real brand name. Every weapon is a choice
between damage, reach, speed, **noise** and how fast it wears out. That trade-off is the genre.

| Family | Examples (ours) | Found in | The catch |
|---|---|---|---|
| Kitchen and home (10) | frying pan, rolling pin, kitchen knife, meat cleaver, golf club, fire poker | houses | weak, breaks fast, but everywhere |
| Tools (12) | hammer, crowbar, wrench, shovel, hand axe, wood axe, sledgehammer, pipe, machete | garages, sheds, hardware shop, farms | heavy ones tire you out |
| Sport and yard (8) | baseball bat, hockey stick, tennis racket, garden fork, pickaxe | school, sports shop, gardens | long reach, medium wear |
| Made by you (10) | nail bat, spear, spear with a knife, stone axe, pipe with a saw blade, shield from a door | crafted | cheap, needs skill to make well |
| Guns (12) | two pistols, revolver, hunting rifle, pump shotgun, double barrel, small-game rifle | police station, gun shop, hunters' cabins, some bedrooms | **very loud**: every shot calls a crowd; ammo is rare |
| Quiet and ranged (4) | bow, crossbow, slingshot, throwing knives | sports shop, cabins | slow, arrows can be picked back up |
| Thrown and fire (4) | fire bottle, noise maker (alarm clock, car alarm), smoke | crafted, houses | fire spreads to *your* base too |

- Weapons **wear out and break**; tape, glue and skill repair them a few times.
- **Skills matter more than the weapon:** a trained fighter with a pan beats a beginner with an axe.
- Guns jam when dirty, need the right ammo, and aiming is bad when you are panicked or tired.
- Reflection: the game we studied has far more weapons than this. 60 good ones at launch beats 200 samey ones; more
  come in updates once the trade-offs feel right.

---

## 2c. Places to build a base (at least 20 good ones, and anywhere else you like)

You can barricade and build **in any building or on any empty ground**. On top of that the generator always places
strong candidate sites, each with a clear upside and a clear problem:

| Site | Why it's good | Why it's dangerous |
|---|---|---|
| Two-storey suburb house | stairs you can break and use a rope instead | zombies all around the street |
| Farmhouse | fields, well, few zombies | far from medicine and tools |
| Fire station | garage doors, pole, tall fence | downtown crowds |
| Police station | cells, armoury, strong doors | everyone goes there first, so it's full |
| Warehouse | huge storage, few windows | dark, and one loud door |
| School | fenced yard, kitchen, many rooms | too big to secure alone |
| Lake cabin | fishing, quiet, water | tiny, long drive to anything |
| Gas station | fuel while the power lasts | glass front, main road |
| Rooftop of a shop row | ladders up, zombies can't climb | nothing grows there, you must carry everything |
| Gated community house | walls already built | one gate, and it sticks |
| Junkyard | car parts and fencing | no proper building |
| Water tower hill | you see everything | wind, cold, exposed |

Plus trailer park plots, a church, a motel, a storage-unit yard, a river island, a mall back room, a bunker a
survivor never finished, and a boat on the lake.

**What you can build:** window and door barricades (planks, metal sheets), walls and fences (wood, metal, sandbags),
gates, stairs and rope escapes, rain barrels, a generator room, crop plots, a kitchen with a stove or campfire,
storage with labels, beds, alarm lines made of cans, watch platforms, and a garage for your car.

---

## 2d. Places to visit (so every trip has a reason)

Each is a hand-designed landmark dropped into the generated town, with its own loot, its own danger and a story told
by what was left behind:

- **Hospital** (medicine, the worst crowds), **pharmacy**, **vet clinic**
- **Police station**, **gun shop**, **army checkpoint** on the blocked highway
- **Mall** (everything, and hundreds of zombies), **supermarket**, **corner shops**, **hardware shop**, **sports shop**
- **School**, **library** (skill books), **bookshop**, **church**, **town hall**
- **Fire station**, **gas stations**, **mechanic's garage**, **junkyard**
- **Warehouses**, **factory**, **rail yard**, **storage units** (a lucky dip behind every door)
- **Farms**, **orchard**, **lake and cabins**, **campground**, **woods with hunters' stands**
- **Motel**, **diner**, **bar**, **cinema**, **bowling alley**
- **Radio station** (turn the tower on and hear survivor broadcasts that point to stashes)
- **Survivor houses**: boarded up from inside, a note on the table, sometimes a stash, sometimes the owner

A paper map found in gas stations and bookshops marks some of these; the rest you find by exploring.

---

## 3. Systems (built in this order)

1. **Move, see, open.** Walk, run, sneak; the vision cone; doors, windows, containers. One-tap loot panel.
2. **Zombies.** Shamble toward sound and sight; hordes drift across the map on their own; they bang on doors and
   break windows. Thousands exist on the map as cheap "virtual" groups; only nearby ones get full AI.
3. **Noise.** Every action has a loudness (glass breaking, a car alarm, a gunshot, running). It is shown as a ring,
   so players learn it.
4. **Needs.** Hunger, thirst, fatigue, boredom, stress, temperature. Each has one clear icon and one clear fix.
5. **Body.** Scratches, bites, bleeding, fractures, infection, with bandages, splints and pills. A bite is a countdown.
6. **Skills.** About ten (short blade, long blade, aiming, carpentry, cooking, farming, first aid, mechanics,
   electrical, sneaking). They rise by use; books multiply gains.
7. **Crafting and building.** Barricades, walls, rain collectors, campfires, traps, storage. Simple recipes, shown in
   one list.
8. **The world runs out.** Water off on a random day in week 2, power in week 3. Food rots. Seasons change crops and cold.
9. **Vehicles.** Keys, fuel, noise, hotwiring with skill, crashing through a fence. Cars are loud and that is the point.
10. **Events.** A siren that pulls every zombie in a district, a burning building spreading, a supply drop, a radio
    message leading to a stash.
11. **Co-op.** 2 to 4 friends in one county, using our Durable Object room servers (like Delivery Disaster's).

---

## 4. Roadmap (each milestone ends with a playable build and a playtest)

**M0: Paper and spikes (1 to 2 weeks)**
- Town generator spike: seed to 4 km county map, shown as a minimap image. Measure generation time.
- Chunk streaming spike: walk across the whole county at speed with steady frame rate on a low-end phone.
- Low-poly art test: one house built from the wall kit, a few pieces of furniture, a survivor and a zombie, seen
  from the isometric camera by day, at night with a flashlight, and with the roof faded out. Three screenshots.

**M1: The vertical slice, "one street" (3 weeks)**
- One suburb street, 12 houses, all enterable and lootable, 40 zombies, needs, death screen.
- Ship it to the test site. Question: is looting a kitchen fun on a phone?

**M2: "One neighbourhood" (3 weeks)**
- Noise rings, horde drift, barricading, first aid, 4 skills, day and night.
- Saving and loading diffs.

**M3: "The county" (4 weeks)**
- Full generator: downtown, suburbs, farms, industrial, roads. 2,500 buildings, loot tables per room type.
- Minimap and a paper map you can find and mark.

**M4: "The slow slide" (3 weeks)**
- Water and power shut off, food rot, seasons, farming, rain collectors, generators.

**M5: "Wheels" (2 weeks)**
- Vehicles, fuel, keys, hotwiring, car alarms.

**M6: "Together" (3 weeks)**
- Co-op for 2 to 4 players, shared world diffs on the server, drop-in.

**M7: Polish and launch (2 weeks)**
- Death recap ("You survived 23 days. You were bitten in a pharmacy."), trailer, cover, store page, performance pass.

About **5 months** to a launchable game if each milestone holds. We review this plan after every milestone and cut
what isn't earning its place.

---

## 4b. How every decision gets checked before it is built

Before any feature, map area, weapon or screen is built, it has to pass this check, and the answer is written in the
decision log below. No silent decisions.

1. **Is it good?** Does it serve a pillar (section 1)? Would a player notice if it were missing?
2. **Is it close to the game we studied, in feel?** Slow dread, real consequences, noise and sight, loot that makes
   sense, a run that ends. If the genre's best game does it a certain way, we need a reason to differ.
3. **Is it ours?** Our own names, art, map, items and words. Close in feel, never a copy.
4. **Does it work on a phone?** Taps, small screen, low-end frame rate.
5. **What is the cheapest version that proves it?** Build that first and playtest it.

If a decision fails 1 or 2 it is cut or redesigned. If it passes, it is built, tested, and the result goes in the log.
After every milestone there is a written look back: what felt like the genre, what didn't, what changes.

### Decision log

| # | Decision | Good? | Close to the genre? | Verdict |
|---|---|---|---|---|
| 1 | Low-poly 3D from a fixed isometric camera | Reads clearly, cheap to draw | Same view and feel; ours is true 3D | Keep |
| 2 | Town generated from a seed, not hand-built | Only way to get a very large town on a phone | The studied game's map is hand-made, so ours risks feeling samey | Keep, with hand-made landmarks and story seeds per house to fix that |
| 3 | Loot rolled when a container is first opened | Saves memory | Same result for the player: loot fits the room | Keep |
| 4 | One-tap looting, no nested bags at launch | Much better on phones | Less fiddly than the genre; weight and limited space stay, so choices still hurt | Keep, revisit after M1 playtest |
| 5 | About 60 weapons at launch | Each one distinct | Fewer than the genre, same trade-offs (noise, wear, skill) | Keep, add more after launch |
| 6 | Guns are loud and ammo rare | Makes "don't shoot" a real choice | Core of the genre | Keep |
| 7 | Build a base anywhere, plus 20 strong candidate sites | Freedom and clear goals | Matches the genre's "any house can be home" | Keep |
| 8 | Permanent death, with a recap of how you died | The story of each run | Core of the genre | Keep; add an optional easier mode later, off by default |
| 9 | Water and power shut off on random days | Changes the whole plan mid-run | Core of the genre | Keep |
| 10 | Co-op for 2 to 4, not big servers | Fits our room servers | Smaller than the genre's servers | Keep for launch; bigger servers only if players ask |
| 11 | No NPC survivors at launch | Big cost, easy to do badly | The studied game also left them for later | Cut from launch; radio broadcasts and survivor houses carry the stories |
| 12 | Free camera rotation | Nice to have | The genre uses a fixed view | Cut for launch (fixed angle keeps buildings readable) |
| 13 | Hardly any blood or gore (dust puffs, staggers, bodies fade) | Friendlier for everyone on the site, cheaper to draw | Less graphic than the genre; the dread comes from noise, dark and crowds, which is the genre's real core | Keep (owner's call) |
| 14 | Lighting worked out per corner, not per pixel; the flashlight is a pool of light on the ground plus a nearby lamp | About 3x faster on a machine with weak graphics | Less realistic than the genre's lighting, same job (you see where you point, the dark hides the rest) | Keep (Chromebooks must run it) |
| 15 | Picture drawn smaller and stretched when frames run slow (down to 60%), back up when there is room | Keeps it smooth on Chromebooks without a settings menu | Not a genre matter | Keep |

### M0 results (done)

Test page: `public/games/long-quiet-lab-m0.html` (built by `node tools/build-long-quiet.mjs`; private, not in the hub,
not on the live site). Source: `src/games/long-quiet/`.

- **Town generator:** a 4.1 km county from a seed in about 0.05 to 0.13 s. Seed 7 has 2,807 buildings (1,566 houses,
  449 shops and offices, 191 warehouses, 147 trailers, 195 farms with barns, 56 cabins, 23 named landmarks), 9,955
  rooms and 21,368 containers to search. Nothing is stored: any chunk can be rebuilt from the seed.
- **Streaming:** 25 chunks (5 x 5) live at once; each builds in 3 to 7 ms, one a frame. Running flat out across the
  county the frame rate is the same as standing still, and geometry and texture counts stay level (no leak).
- **Speed:** under 100 draw calls and about 10,000 triangles on screen. On this test machine (no graphics card at
  all, CPU slowed 4x to stand in for a Chromebook) it holds 33 to 53 fps at 1366 x 768 with the picture scaled to
  60%, and 41 to 58 fps at phone size at full sharpness. A real Chromebook has a graphics chip, so it should do
  better, but that still has to be checked on a real one.
- **Art test:** low-poly house from the wall kit with a pitched roof; walk in and the front and inside walls drop to
  knee height and the roof fades; furniture per room; survivor and zombies; day, night and flashlight.
- **Looting:** walk up to a container, SEARCH, TAKE ALL. Contents are rolled from the room's table on first look.

Look back: the fixed isometric low-poly view reads well and feels like the genre. What does not yet: roads are
plain, downtown blocks are samey boxes (decision 2's risk, as expected: landmarks need hand-made shapes in M3), the
flashlight beam has a hard far edge, and nothing blocks sight yet (the vision cone is M1).

---

## 5. Risks and what we do about them

| Risk | Plan |
|---|---|
| Phones can't hold a huge world | Chunks, lazy loot, diff saves, virtual zombies; budget tested every milestone |
| Thousands of zombies tank frame rate | Only nearby zombies are real; the rest are groups on a coarse grid |
| Procedural towns look samey | Hand-made landmark buildings (mall, hospital, school) placed into the generated town |
| Inventory becomes a chore | One-tap loot, auto-sort, weight shown as a bar, no nested bags in the first release |
| Too close to the game we studied | Our own setting, names, art, items, UI and text; lessons only. Reviewed at each milestone |

---

## 6. What would help me build it (tools and plugins)

I searched the plugin catalog for anything that helps make games (art, 3D, level design, procedural generation,
playtesting, performance). **Nothing in it is aimed at game development**, so I don't recommend installing any
plugin for this. What actually helps:

1. **What this session already has:** three.js, Playwright and Chromium for screenshots and automated playtests,
   wrangler for the room servers and the test site, and the build and deploy scripts we already use. That covers
   M0 to M7.
2. **Free (CC0) sound effects, if you want real recorded sounds** instead of generated ones: that needs network
   access to a sound library host, which I can ask you to approve when we get there.
3. **A test site build** (like the Delivery Disaster and Mall Mayhem test sites) so you can play each milestone on your
   phone before anything goes on box.pulseform.org.
4. **Optional: a multi-agent workflow** for the big content jobs (hundreds of room templates and loot tables) if you
   ask for one. It costs a lot more tokens, so only when you say so.

---

## 7. Next step

M0 is done (see "M0 results"). Next is M1, "one street": needs, combat with the first weapons, the vision cone,
noise, a death screen, and a test site link to play on a phone or Chromebook.
