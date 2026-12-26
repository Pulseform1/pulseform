# ABYSS: Beyond the Surface. How it is built

ABYSS is a 3D ocean game for Pulsebox. This page explains the systems, how saving and networking are meant to work, and what every later phase plugs into.
Assets have their own page: `ASSET-BRIEF.md`. What is planned when: `ROADMAP.md`.

## The three layers

| Folder | Runs where | Rule |
| --- | --- | --- |
| `shared/` | page, web workers, server | Pure functions and data. No three.js, no DOM, no `Date`, no `Math.random` in anything that decides what the world looks like. |
| `client/` | page | Rendering, input, sound, UI, and the parts of play that only one player sees. |
| `server/` | Cloudflare Worker | Saves today; crews, trading and tournaments later. It imports `shared/`, so both sides always agree on the rules. |

`build.mjs` bundles `client/` with esbuild into small ES modules, copies the assets and fingerprints the workers. The result is `abyss.html` plus the folder `abyss/`.

## The world is a function

`shared/world.js` answers `height(x, z)`, `ground(x, z)` and `islands(x, z, r)` from the world seed. Nothing about the terrain is stored or sent.
The page, the terrain workers and a future server get the same sea floor from the same seed, so a crew only has to exchange positions and events.

- Axes: x east, z south, y up, metres, sea level at 0.
- Hand-placed islands live in `shared/data/places.js`. Beyond them the function keeps going: open ocean with procedural islands, shelves and drop-offs.
- Plants, corals and rocks come from `client/world/scatter.js`, a pure function too, run in workers one cell at a time.
- Time is one number, `t` (seconds since the world began). Sun, moon, stars, tides of light, weather and the daily beach finds are functions of `t` and the seed. Two players with the same `t` stand in the same storm.

A new region is: an entry in `places.js`, a row in the ground and scatter tables, water colours, fish that name its zones, and its quests. The Tropical Coast is written exactly that way.

## One frame

1. World step at 60 Hz: weather, boat, player, held tools, fishing, wildlife, quests.
2. `render/oceanfft.js` simulates three wave cascades on the graphics card. `shared/spectrum.js` runs the two large ones on the processor from the same numbers, so boats and swimmers float on the waves you see.
3. The solid world is drawn, copied with its depth, and the sea is drawn over the copy (refraction, reflection, foam, shore waves).
4. One pass adds air haze, or, below the surface, water colour, light shafts and particles in the water. Then glow, tone curve and edge smoothing.

Light on solid things: the sun (or moon) with three shadow layers fitted to the view (`render/sunshadow.js`), the sky as a small captured dome (`render/sky.js`) whose lower half is the sea or, on land, the sunlit ground around you (`Game.bounce`), a room box that dims the sky light under a roof (`ROOMS` in `world/props.js`), and soft dark spots under the player's soles.

The number of lights never changes and all shaders are built during loading, so nothing compiles in the middle of play.

### Keeping it fast
- Terrain: a quadtree of tiles made in workers, finer near the camera, never more than a few uploads a frame.
- Everything scattered is instanced, with three detail levels and billboards beyond them. Leaves beyond 16 m dissolve instead of filling in, and lose their gloss.
- `core/assets.js` loads meshopt geometry and KTX2 textures. What stands near the start is loaded before play; the reef and the other islands follow while you play, nearest first.
- Presets Low, Medium, High, Ultra and Custom (`PRESETS` in `render/renderer.js`), and the internal resolution drops by itself when the frame rate does.

## Saving

One plain object, described and checked in `shared/save.js`:

- `VERSION` and `MIGRATE`: every change to the shape gets a number and a function that lifts old saves. Old saves always load.
- `sanitize`: returns a clean copy. Unknown fields are dropped, numbers are held inside their limits, unknown items disappear.
- `pack` / `unpack`: the stored text carries a checksum, so a half-written save is noticed.

Where it is kept (`client/save/store.js`):

1. The browser: the main copy plus two rolling backups. If the main copy is damaged the newest whole backup is used.
2. The Pulsebox hub, which carries the main copy to the player's account like it does for every game.
3. The ABYSS save service (`server/abyss-server.js`): one Durable Object per account. It cleans every save, compares it with the one it holds (`plausible`: could real play have produced this in the time that passed?), refuses what could not have happened, and keeps earlier versions the player can return to.

The page sends a save at every step that matters (a sale, a quest step, sleep, leaving the page) and otherwise every two and a half minutes. A save the server puts off or that gets lost on the way is sent again. The server takes up to four in quick succession, then one every two and a half seconds.

If two copies went separate ways, the title screen shows both and the player picks. The other one is kept.

**Money and items for multiplayer never come from this save.** A single-player save lives on the player's machine and can be edited there. See below.

## Networking (designed now, built in Phase 5)

Nothing in Phase 1 pretends to be online. What is already in place for it: the deterministic world, one world clock, saves with revisions, rules shared with the server, and an event bus (`core/events.js`) where every action already passes as a named event.

Crew rooms, 2 to 8 players:

- One Durable Object per crew, running the shared rules at 10 Hz. It owns the clock, weather seed, boats, creatures, dropped items, cargo and chests.
- Players send intentions and their own position (15 Hz, 20 bytes: position in centimetres, yaw, pitch, state, held tool). The server checks speed and reach, then relays. Others are drawn 120 ms in the past and interpolated; your own diver answers at once.
- Boats and submarines are simulated by whoever steers and checked by the server; passengers are stored in the boat's own space, so walking on a moving deck needs no special messages.
- Fish on the line are rolled by the server (`rollFish` already takes its random source as an argument), so a catch is worth what the server says.
- Only what is near you is sent. Everything else is known from the seed.

**Shared wallet.** Coins and items that can be traded live in a separate server ledger per account: append-only entries, each with an id, so a repeated or late message cannot pay twice. A trade is one transaction over both ledgers. Single-player coins cannot be moved into it.

Safety: names come from the Pulsebox account, chat uses the site's filter, and mute, block, report and private crews are part of the first multiplayer release, not an afterthought.

Cost: rooms close when empty and each has a daily limit, like the other Pulsebox rooms.

## Adding to the game

| To add | Edit |
| --- | --- |
| a fish | `shared/data/fish.js`, a model `fish_<id>.glb` |
| an item, rod or upgrade | `shared/data/items.js` |
| a place, page or quest | `shared/data/story.js`, and where it stands in `client/world/layout.js` |
| a small find on the beach or the sea bed | a shape function in `client/world/finds.js` (the bag uses the same model for its picture) and an entry in `shared/data/items.js` |
| a building or prop | a model, one line in `client/world/layout.js` |
| a boat | a hull model with the anchors listed in `ASSET-BRIEF.md`; `client/boat/boat.js` floats anything with a list of contact points |
| a setting | `DEF` in `client/main.js` and a row in `client/ui/panels.js` |

## Tests

- `npm test`: waves (size, and that the processor and graphics versions agree), saves (round trip, damage, hostile input, impossible progress), the save service, fish odds and prices.
- `tools/play.mjs`: plays the real game in a headless browser from a script of steps and takes pictures.
- `tools/shot.mjs`, `tools/ui-shots.mjs`, `tools/map.mjs`: pictures of the renderer, the menus and the map.
