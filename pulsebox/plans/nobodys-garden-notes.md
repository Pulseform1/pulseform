# Nobody's Garden

Long idle game: plants take back an empty city. Source `src/idle/garden/`, build with `node tools/build-garden.mjs`, one file out: `public/games/nobodys-garden.html`.

- **What makes it different from Let There Be Watts:** a planting puzzle. Eight buildings are grids of squares (bare wall, sunny, shady, damp, indoors). 14 plants like different squares and help or crowd their neighbours. 10 new kinds appear when two plants stand together for 45 seconds. 18 animals move in when a place suits them. 38 lost things tell the story. Weather changes what does well.
- **Starting again:** winter gives seeds (after the flats), a hundred years gives rings (after the Glass Tower). The Old Square ends the story; play carries on after.
- **Balance rules (`20-engine.js`):** a plant's strength grows slower than its price (`EXPO`, `GL`). Too many of one kind in a place crowd each other (`CRW`, `share`), and each different kind makes the place 5% better (`VAR`). Without those two, the best garden is oak on every square.
- **Pace:** `node tools/garden-sim.mjs casual 50 7` plays it. Casual (three 12-minute visits a day) finishes in about 6 weeks. The pretend player buys instantly, so real people take longer at the start.
- **Hand planting:** squares planted by hand are pinned, so the sorting button and Wild Sense leave them alone.
- **Save:** `pbx-nobodys-garden`. `plays` follows progress so account sync keeps the furthest copy; `era` goes up on a fresh start.
- **Media:** `node tools/garden-media.cjs [cover|shots|trailer]`. Menu entry: `tools/deploy-live/garden-entry.txt`.
