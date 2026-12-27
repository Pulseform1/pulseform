# ABYSS: Beyond the Surface. How it is built

ABYSS is a 3D diving game for Pulsebox. This page explains the systems, how saving works, and what later phases plug into.
What the game is and where everything stands: `DIVE.md`. How assets are made: `ASSET-BRIEF.md`. What is planned when: `ROADMAP.md`.

## The three layers

| Folder | Runs where | Rule |
| --- | --- | --- |
| `shared/` | page, web workers, server | Pure functions and data. No three.js, no DOM, no `Math.random` in anything that decides what the world looks like. |
| `client/` | page | Rendering, input, sound, UI, and play. |
| `server/` | Cloudflare Worker | Saves. It imports `shared/`, so both sides always agree on the rules. |

`build.mjs` bundles `client/` with esbuild into small ES modules, copies the assets the game mentions and fingerprints the workers. The result is `abyss.html` plus the folder `abyss/`.

## The world is a function

`shared/world.js` answers `height(x, z)`, `ground(x, z)` (reef, rock, grass, silt) and `waters(x, z, y)` from the world seed. Nothing about the sea bed is stored or sent. For the picture of the ground it also returns `mx` and `my`, reef and rock values that run on past 0 and 1: the shader draws the border between two grid points from them, so sand and rock meet in a clean line. Loose stones are seated with `world/rims.js` (their measured lower edges, made by `tools/assets/rims.mjs`), and a test checks that none hovers.

- Axes: x east, z south, y up, metres. The surface is y = 0 and nobody ever gets there: the last metres push you back down.
- The ten places live in `shared/data/places.js`, each with the spot where Lantern moors. Between them the function keeps going, up to an oval current that turns you back.
- Corals, kelp and rocks come from `client/world/scatter.js`, a pure function too, run in workers one cell at a time.
- Animals belong to cells of the sea bed (`client/world/life.js`), so the same ridge keeps the same residents. Each kind has a way of living: school, roam, hover, hide, stand, drift.
- Time is one number, `t` (seconds since the voyage began). A day lasts 24 minutes.

## One material for everything

A school Chromebook has a very small graphics chip, so the whole renderer is built around doing little per pixel:

- `render/sea.js` holds one block of 28 numbers (`F`): water colours, light, lamps, shadow map, current. Every shader reads the same block, so it is sent once per frame.
- `render/seamat.js` makes every solid material: moving light from above, soft light, up to four lamps, one shadow map, haze. On Low the haze is worked out per corner of a triangle, relief and gloss pictures are not even downloaded, and lamps that are off cost nothing.
- The inside of Lantern and of Station Four carries its light in a picture (baked), which is cheaper and nicer than lamps.
- Light and Medium draw straight to the screen with one pass that smooths edges. High and Ultra draw in high dynamic range with glow.

### Keeping it fast
- Budget on Low: about 150 draw calls and 450 000 triangles.
- Everything scattered is instanced with three detail levels. Shadows are thrown by the coarsest shape.
- On a new device the title screen is timed for a few pictures and the setting is chosen from that (`check` in `client/main.js`). After that `core/pace.js` watches the pictures: they are drawn on every first, second or third beat of the screen (an even 60 or 30 looks smoother than an uneven 50), and when they come late the game gives up sharpness first, then detail (one setting lower, `Game.lighter`), then every second picture. It carefully tries to take them back. `test/pace.test.mjs` runs machines on paper through it.
- Lowest is Low with a shorter view, fewer plants, no shadows and no edge smoothing. Both use the same shaders, so the switch between them costs nothing.
- In the dark nothing is drawn beyond a little more than half of the usual distance (`Renderer.farK`): nobody could see it.
- Low downloads lighter copies of the models (`assets` to `abyss/lite/`, `tools/assets/lite.mjs`).

## One frame

1. Boat, camera, player, held things, quests, the director (`play/dread.js`), animals, sites, the other diver (`world/other.js`), particles, in that order (`Game.step`).
2. `Game.env` turns depth, place and hour into light, and picks the lamps that matter.
3. Shadow map (every third frame on Low), the sea bed and everything on it, background water, see-through things, edge smoothing.

Lantern has her own frame (`client/boat/lantern.js`): whoever is aboard walks in her coordinates, so the floor holds still while she turns and dives.

## A picture

`client/play/photo.js` lists everything in the viewfinder, best first: size in the frame, how central, which side you see, light, how clear the water is up to there. It gives one to three stars and checks which of the open notes the picture answers. The pictures themselves stay in the browser (IndexedDB, `client/save/pictures.js`); the save only remembers what is on them.

## The director

`client/play/dread.js` decides when something happens. It counts found pages, darkness and quiet minutes, and plays one scene at a time. A scene is a generator: `yield 2` waits two seconds, `yield 0` waits for the next picture. To add one, write `*name_()` and put `name` with a first page and a weight into `OUT` (in the water) or `IN` (aboard). `fear` (0 to 1) follows from darkness, distance and what just happened; it drives the vignette, the grain, the heartbeat, the breath and two sound beds. If a scene is interrupted, `stop` puts everything back.

The other diver is a second body made from the player's own model and gear, so it needs no download.

## Saving

One plain object, described and checked in `shared/save.js`:

- `VERSION` and `MIGRATE`: every change to the shape gets a number and a function that lifts old saves. Saves of the first version, the one with the island, become a fresh start.
- `sanitize`: returns a clean copy. Unknown fields are dropped, numbers are held inside their limits.
- Points are never stored. They follow from notes, places and chapters, minus the gear that was built. Gear nobody paid for is taken back.
- `pack` / `unpack`: the stored text carries a checksum, so a half-written save is noticed.

Where it is kept (`client/save/store.js`):

1. The browser: the main copy plus two rolling backups. If the main copy is damaged the newest whole backup is used.
2. The Pulsebox hub, which carries the main copy to the player's account like it does for every game.
3. The ABYSS save service (`server/abyss-server.js`): one Durable Object per account. It cleans every save, compares it with the one it holds (`plausible`: could real play have produced this in the time that passed?), refuses what could not have happened, and keeps earlier versions.

If two copies went separate ways, the title screen shows both and the player picks. The other one is kept.

No keys, tokens or passwords are part of the game's files. The sign-in token comes from the Pulsebox page at run time and is only sent to the save service.

## Adding to the game

| To add | Edit |
| --- | --- |
| an animal | a model, a row in `KIND` (`client/world/life.js`), a subject with three notes in `shared/data/subjects.js`, then `node tools/assets/moves.mjs` |
| a place | `shared/data/places.js`, its shape in `shared/world.js`, its water in `client/render/light.js` |
| a wreck, a building | a model, a line in `client/world/sites-data.js` |
| gear | `shared/data/gear.js` |
| a chapter step, a page or a note aboard | `shared/data/story.js` (a note also needs a spot in `SPOT`, `client/boat/decor.js`) |
| something that scares | a scene in `client/play/dread.js` |
| a setting | `DEF` in `client/main.js` and a row in `client/ui/panels.js` |

## Tests

- `npm test`: saves (round trip, damage, hostile input, impossible progress), the save service, and the world (depths, slopes, that every place can be reached, that notes pay for all gear).
- `test/play/story.mjs`: plays the whole story in a headless browser, from the first note to page six, with the keys a player would use. Run it after every change to play: `node build.mjs --dev --out <folder>`, then `node test/play/story.mjs <folder>` (about 35 seconds).
- `tools/play.mjs`: plays the real game in a headless browser from a script of steps and takes pictures.
- `test/e2e/run.mjs`: the finished build inside a stand-in Pulsebox page against the save service in Cloudflare's local runtime.
