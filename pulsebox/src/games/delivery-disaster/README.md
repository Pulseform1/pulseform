# Delivery Disaster

A 3D third-person cartoon delivery game for Pulsebox. Pick up parcels at the depot in Bumbleton Bay, load them into one
of eight vehicles and get them to the customer's door in one piece, while chaos events (low gravity, rubber-duck rain,
runaway carts…) make it harder. Single player (Career, Free Roam, Time Attack, Chaos Mode) and online rooms for up
to 4 players (co-op or competitive). All names, characters, art, sound and music are original and generated in code.

## Round 2 additions

- Look: 12-minute day/night cycle (sunrise/sunset skies, moon, stars), lit windows, glowing street lights, headlights
  and tail lights, neon shop signs, rain showers (Medium and up), baked ground occlusion, a rim light on characters and
  vehicles (High/Ultra), traffic lights that traffic obeys, parked cars, rooftop units, bins and planters, skid marks,
  dust/exhaust, speed lines, money and stunt pop-ups, dizzy stars and open-mouth faces. Night deliveries pay +20%.
- Fun: stunt combos (flips, rolls, spins, air time, drifts, near misses, ragdoll flights) paid in cash; nitro;
  trampolines, boost pads, ramps, the Beach Cannon and the Catapult; hold F to aim and throw parcels (doorstep-toss bonus);
  VIP parcels, 3-stop routes, runaway parcels, races against the rival Turbo Totes; 25 golden packages; 3 daily
  challenges; delivery streak; customer reactions and style tips; emotes (1/2/3), per-vehicle horns (H) and photo mode (P).
- Online: horns, emotes and stunt names are relayed (`emote` messages now carry a short cleaned label `s`); the room
  accepts the three VIP parcel types. Special job kinds, golden packages and dailies are single-player.
- Save is now version 2; `MIGRATE[1]` adds the new fields and keeps everything from round 1.

## Destruction and smoother motion

- `27-smash.js`: hit a street lamp or hydrant at 22+ km/h and it snaps off as a Rapier body (a hydrant leaves a
  fountain); crates on market, downtown, industry, warehouse, building-site and beach pavements burst into planks,
  barrels and cones scatter. Houses hit at 45+ km/h collapse into flying wall panels, roof slabs, the door, the chimney
  and bricks, leave rubble, and add police heat. Lamps, hydrants and houses are merged into chunk meshes, so the town
  records each one's vertex ranges (`propStart`/`propEnd`, `houseStart`/`houseEnd`) and smashing folds them away and
  sinks their collision box (and a house's Rapier collider). Everything mends once you are far away; a new game resets
  it. Combos pay: LAMP SMASH, HYDRANT POP, CRATE SMASH, STRIKE!, BARREL ROLL, HOUSE DEMOLISHED!.
- `28-smooth.js`: the player, vehicles and camera are drawn blended between the last two physics steps, so the 30 Hz
  simulation on Low (and 60 Hz on fast screens) no longer stutters; physics keeps the true positions. Low also scales
  its resolution (100% down to 70%) to hold about 45+ frames a second.
- Test hooks: `DD.smash()`, `DD.smashAim(kind, x, z)` (lamp, hydrant, crates, barrels, cones), `DD.houseAim(x, z)`.


    node tools/build-delivery-disaster.mjs          # -> public/games/delivery-disaster.html (one self-contained page)
    node tools/build-delivery-disaster.mjs --out /tmp/x.html

The page is about 340 KB before compression. It loads two libraries at run time:

- three.js r128 from cdnjs (`https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js`), like the other games;
- Rapier `@dimforge/rapier3d-compat@0.14.0` (`rapier.es.js`, wasm embedded) from cdn.jsdelivr.net, via `import()`.
  If it cannot be fetched, the loading screen says so and offers "Try again".

Source files are joined in numeric order inside one closure: `00-core` helpers, `02-data` (vehicles, packages,
cosmetics, achievements, events), `03-save`, `04-audio`, `05-gfx` (renderer, presets, rounded geometry, sky, water,
particles), `06-world` (terrain, roads, collision grid), `07-town` (every district), `08-physics` (Rapier, ragdolls),
`09-character`, `10-vehicles`, `11-life` (traffic, pedestrians, animals, landmarks), `12-packages` (parcels, jobs, pay),
`13-player` (controller, camera), `14-chaos`, `15-input`, `16-hud`, `17-ui`, `18-net`, `19-main` (loop, modes, `window.DD`
test hooks). The build fails on a `//` comment after code, on the colour #ff4655, or if the page passes 1.5 MB.

## Test

    node tools/delivery-disaster-test.cjs ui      # every menu/screen/button at 1280x720, 844x390 and 390x844 (touch)
    node tools/delivery-disaster-test.cjs loop    # take a job, pick up, load, drive, deliver, get paid; all 10 events; ragdoll; save
    node tools/delivery-disaster-test.cjs modes   # Time Attack end + leaderboard, Chaos Mode, all 8 vehicles, levels, leak check
    node tools/delivery-disaster-test.cjs perf    # frame times, Low and Medium presets, 4x CPU throttling (CDP)
    node tools/delivery-disaster-test.cjs proto   # the room Durable Object in Node with fake sockets
    node tools/delivery-disaster-test.cjs mp      # starts `wrangler dev --local`, 3 pages join one room (co-op + competitive)
    node tools/delivery-disaster-test.cjs all

`DD_SHOTS=dir` saves screenshots, `DD_PAGE=path` tests another build. Headless Chromium renders WebGL in software
(SwiftShader), so its frame times are far slower than any real GPU; the JS time per frame is the useful number.
The mp test reuses a server already on port 8799 (`DD_PORT`) or starts the wrangler found in the npx cache (`WRANGLER=path` to override).

## Controls

| Keyboard and mouse | Touch (iPad, phones) |
|---|---|
| WASD / arrows: move, drive | Left joystick: move; push up for gas, down to brake |
| Mouse: camera (click to lock the pointer), wheel: zoom | Drag on the right half: camera |
| Space: jump, handbrake when driving (+A/D in the air: barrel roll) | JUMP (BRAKE when driving) |
| Shift: sprint, nitro when driving; H: horn | RUN (NITRO when driving), HONK |
| W/S in the air: flip, A/D in the air: spin | joystick in the air |
| Hold F: aim and throw; 1/2/3: wave/dance/flop; P: photo mode | hold F; 😀 dances; Photo mode in the pause menu |
| E: enter/exit vehicle, job board, garage, ride with a friend | E |
| F: pick up, drop, load into / unload from your vehicle | F |
| R: reset a stuck vehicle, call your vehicle, get up | R |
| M: map, Tab: switch tracked job, Esc: pause | MAP, II (pause) |

## Save

One localStorage key, `deliveryDisaster`: a compact versioned object (`v: 1`, typically under 2 KB, capped lists keep it
well under 30 KB). `MIGRATE[n]` upgrades a version-n save to n+1 when it loads, then `sanitizeSave` fills gaps, so an
older cloud copy can always be loaded. `window.DD.exportSave()` / `DD.importSave(text)` are the hooks for cloud sync.

## Multiplayer backend

`pulsebox/delivery-rooms.js` adds the `DeliveryRoom` Durable Object, one instance per room code (like STILLWATER):

- `GET /api/delivery/ws?create=1` opens a WebSocket to a new room (the Worker picks a 6-character code);
  `?code=AB12CD` joins one; a plain GET answers `{ ok: true }`, which the lobby uses to tell whether the server exists.
- Up to 4 couriers, 4 sockets per IP per room, 4 KB message cap, 60 messages/s per socket (closed past 3x),
  names and looks cleaned, every number checked and clamped to the town.
- Server-relayed and server-scored: each client is authoritative for its own courier, vehicle and the parcels it is
  holding or last touched; the room keeps the job list (the host's game proposes jobs, the room validates and numbers
  them), who holds which parcel (one holder at a time; in competitive mode only the job's owner), the match clock,
  chaos events (one every 45-70 s) and every score. Pay is computed by the room from its own timer; clients only report
  condition, pizza heat and whether the bonus challenge was met (the bonus is capped).
- Snapshots go out about 12 times a second; clients send their state 15 times a second and draw other couriers
  120 ms in the past, interpolated. The host role moves on if the host leaves; empty rooms stop their timer.
- Co-op (8 minutes): shared job board, anyone can carry anyone's parcel, one team wallet and everyone is paid.
  Competitive (5 minutes): jobs are claimed, rivals' parcels cannot be picked up, most money wins.

Source changes for it (not deployed):

- `delivery-rooms.js` (new);
- `build-worker.py`: both the normal and the `--embedded` templates import `DeliveryRoom, deliveryApi`, export
  `DeliveryRoom` and route `/api/delivery/ws` (after the per-IP rate limit, before `api()`); `worker.js` (generated, git-ignored) edited the same way;
- `wrangler.toml`: `DELIVERY` binding to `DeliveryRoom` and migration `v11` (`new_sqlite_classes = ["DeliveryRoom"]`).

### To deploy (owner)

1. Commit and push the files above plus `public/games/delivery-disaster.html`.
2. The live site is deployed from `tools/deploy-live/` (embedded mode, `wrangler.embedded.toml` in the deploy worktree).
   That worktree is built from an older commit, so `build.sh` must also take `delivery-rooms.js` and the updated
   `build-worker.py` from the pushed commit, and `wrangler.embedded.toml` needs the same `DELIVERY` binding and `v11`
   migration as `wrangler.toml` (check that no other `v11` tag exists there first).
3. Add the game page to the list of games `build.sh` takes from the pushed commit, build, diff, then deploy as the
   deploy-live README describes. Until the Durable Object is deployed the lobby honestly shows
   "Multiplayer server not available" and single player works as normal.

### Plan and cost (checked against Cloudflare's Durable Objects pricing page, December 2026)

SQLite-backed Durable Objects run on both plans. The room keeps a 12 Hz timer while anyone is connected, so it is
billed for wall-clock duration at 128 MB (it does not use the WebSocket Hibernation API).

- One room open for an hour: 3,600 s x 0.125 GB = 450 GB-s. Paid plan: $12.50 per million GB-s -> about $0.0056.
- One courier for an hour sends about 54,000 messages (15/s), billed at 20:1 -> 2,700 requests -> about $0.0004
  at $0.15 per million. Outgoing snapshots are free. The Worker only runs once per connection (the upgrade).
- Estimate per active player-hour: about $0.002 in a full 4-player room, up to $0.006 for a player alone in a room.
  1,000 player-hours a month would cost roughly $2-6, inside the Paid plan's included 400,000 GB-s and 1M requests
  (which cover about 890 room-hours) on top of the $5/month minimum.
- Free plan: 13,000 GB-s/day (about 29 room-hours a day) and 100,000 requests/day (about 37 player-hours of
  incoming messages); past either limit, new operations fail until 00:00 UTC.

## Add it to the Pulsebox hub

Do this in `pulsebox/public/index.html` (the owner's step): add an entry to `GAMES`, and add a square cover, a trailer
and two screenshots to `public/media/`. Suggested entry:

```js
  {
    id: "delivery-disaster",
    title: "Delivery Disaster",
    category: "Action",
    kind: "Action · 3D driving & physics · Online with friends",
    tags: ["3D", "8 vehicles", "Ragdoll physics", "10 chaos events", "Online, up to 4 players", "iPad touch controls"],
    badge: 'NEW',
    file: 'games/delivery-disaster.html',
    cover: 'media/delivery-disaster-cover.jpg',
    video: 'media/delivery-disaster-trailer.mp4',
    shots: ['media/delivery-disaster-shot1.jpg', 'media/delivery-disaster-shot2.jpg'],
    aspect: 16 / 9,
    pitch: "Every parcel arrives. Eventually. Mostly.",
    blurb: "A wobbly cartoon delivery game in Bumbleton Bay. Take jobs at the depot, load parcels into a van, scooter, golf cart, pickup, box truck, sports car, bicycle or monster truck, and get them to the door before the pizza goes cold or the ice cream melts. Fragile glass, couches, heavy crates, bouncy boxes and mystery boxes all handle differently, and chaos events like low gravity, windstorms, runaway shopping carts and giant rubber ducks make every shift a mess. Earn money and levels, buy vehicles, outfits, hats and paints, and grow your company. Play Career, Free Roam, Time Attack or Chaos Mode, or create a room for up to four friends in co-op or competitive.",
    how: ["Computer: WASD to move and drive, mouse to look, Space jump (handbrake), Shift sprint (horn), E enter/exit and use, F pick up and load, R reset, M map, Esc pause.", "iPad and phones: left joystick to move or steer, drag on the right to look, buttons for jump, run, E, F, reset and map.", "Online: Multiplayer, create a room and share the six-character code or invite link."]
  },
```

The game id `delivery-disaster` must also be one of the hub's game ids (they come from `GAMES` via `build-worker.py`)
for play stats to count.

## Chaos update (guide, detours, mayhem)

- `29-guide.js`: the one-line "what next" guide (steps 1 to 4), with an arrow and beam on the thing it means.
- `30-detours.js`: roadside situations with no menu. The outcome is what the player physically does. Each outcome
  moves the conscience meter (`S.kar`, Town Saint at +40 pays 12% more, Town Menace at -40 gets 25% bigger combos).
  Test hooks: `DD.detour(id, metresAhead)`, `DD.detState()`, `DD.detIds()`, `DD.detours(false)` to switch them off.
- `31-mayhem.js`: explosive barrels that chain off any explosion, the meteor / twister / chicken stampede events (also
  listed in `delivery-rooms.js` so online rooms roll them), coworker ramming and run-overs (credited through the
  existing `emote` message, no protocol change), and crash sparks, smoke and loose parts. Hooks: `DD.barrels()`,
  `DD.popBarrel(i)`, `DD.mayhem()`.
- `DESIGN_NOTES.md` holds the inspiration core and the reflection checkpoints for this update.
