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
  - **Speed tricks:** instanced meshes for repeated things (fences, trees, cars, shelves, zombies), one merged mesh
    per chunk for walls and floors, and lower detail far away.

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

Say "start M0" and I'll build the town generator and chunk streaming spikes and send you the county minimap and a
frame-rate number from a phone-sized screen.
