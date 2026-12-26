# Adding ABYSS to the live Pulsebox site

Nothing here is live. These are the pieces, ready for when the owner says yes.

1. **Page and assets.** In the live build (`deploy-live-assets/build-assets.sh`, after `to-assets.py`), check out `pulsebox/abyss` at a pinned commit, then `npm ci && node build.mjs --out <dist>/games`. That writes `games/abyss.html` and the folder `games/abyss/` (about 86 MB, under 300 files, nothing near the 25 MB file limit; a first visit downloads about 44 MB before play). The binaries stay out of the site's own repository history.
2. **Save service.** Add to the worker: `import { abyssApi, AbyssSave } from './abyss/server/abyss-server.js'`, export `AbyssSave`, and one route: `if (url.pathname.startsWith('/api/abyss/') && env.ABYSS_SAVE) return abyssApi(request, env, url, await verify(token))`. In `wrangler.toml`: the binding `ABYSS_SAVE` for class `AbyssSave` and the next free migration tag.
3. **Hub card.** `abyss-entry.txt`, first in the list. Leaderboard label in the hub's `SCORE` map: `Level`. The game reports the player's level with the usual `score` message.
4. **Media.** Everything in `hub/media/`: `abyss-cover.jpg` and `abyss-shot1.jpg` to `abyss-shot3.jpg`, all in-game pictures.
5. **Cache.** `games/abyss/{chunk,main,worker,loader}-*` never change: one year, immutable. Models, ground and audio: one day with revalidation.

The game talks to the site only through what every game uses: the sign-in token the hub hands out, the save message and the score message. It adds no keys and no new outside services.
