# SKYBREAK module contract

One page, built by `node tools/build-skybreak.mjs` → `private-builds/skybreak.html` (test link only until the owner says otherwise).
Every `NN-name.js` part in this folder is joined in name order inside ONE function (`'use strict'`), so all top-level
`const`/`let`/`function` names are shared globals between parts. three.js r128 is loaded from a CDN at boot (`THREE`).

## Rules for every part
- Only whole-line `//` comments (never `code; // comment`). Use `/* */` after code. The build rejects the other kind.
- No top-level code that touches `THREE`, `S` or the DOM: parts are evaluated before three.js and the save load. Do it in an init function.
- Never name a top-level thing that another part already owns (list below). Prefix private helpers with your part's prefix (`wd`, `jt`, `fx`, `au`, `ui`, `hd`).
- No external assets except the three.js CDN and Google Fonts (Orbitron + Rajdhani are linked in shell.html). Everything is procedural (canvas textures, geometry, Web Audio).
- Nothing violent beyond arcade: jets burst into sparks, smoke and pieces; no pilots, no blood. Weapons are fictional energy weapons.
- Performance matters: reuse geometries/materials (`mat()` in 10-gfx), pool particles, merge static meshes, use `InstancedMesh` for repeated scenery, respect `G.q` (QUALITY in 10-gfx).
- Units: metres and seconds. +Y is up. Jets fly toward their local −Z (three.js camera convention); +X is the right wing.

## Already written (read these first)
- `00-core.js`: `cl lp sm damp $ fmt esc fmtTime R rr ri pick hash32 rng noise2 dayKey weekKey seasonOf`, save (`S`, `save()`, `saveSoon()`, `addCredits`, `spend`, `lookOf(jetId)`, `DEFAULT_KEYS`), `IS_TOUCH`, `TAU PI DEG`.
- `05-data.js`: `JETS JETBY PAINTS ENGINES TRAILS COCKPITS EFFECTS BANNERS TITLES COS COSBY MAPS MAPBY TIMES WEATHERS MODES MODEBY DIFFS PERSONAS BOT_NAMES xpFor levelOf RANKS rankOf jetSpec`.
- `10-gfx.js`: `THREE G QUALITY QORDER loadThree initGfx setQuality resizeGfx perfStep sunFollow mat glowTex puffTex` and scratch `V1 V2 V3 V4 QQ QQ2 M4 EU`.
  `G.scene`, `G.cam` (PerspectiveCamera), `G.r` renderer, `G.sun` (DirectionalLight), `G.hemi`, `G.q` current quality, `G.t` time.

## 12-world (owner: world)
- `async buildWorld(mapId, o)` — o = `{ time: 'dawn'|'day'|'dusk'|'night', weather: id, seed, menu: bool }`. Removes the previous world, builds the new one into `G.scene`, sets fog/sky/sun/hemi (`G.sunDir` = unit vector toward the sun). Returns `WORLD`. May `await` between chunks so the loading bar moves (`o.onProg(k)`).
- `WORLD` = `{ id, map (MAPS entry), size, ceil, time, weather, water: y|null, seed,
  spawns: [{p: Vector3, yaw}] (≥16 safe air spawns, ~500-900 m up, spread out, facing inward),
  zones: [Vector3] (≥5 open-air points for Capture the Zone), raceGates: [{p, yaw, pitch, r}] (a closed loop of 12-18 gates, radius ~45, flyable, fun lines between them),
  courseGates: [{p, yaw, pitch, r}] (20-30 tight gates through the map's interesting terrain: canyons, between towers, under arches, through waterfall gaps — a line, not a loop),
  dest: [] destructibles (internal), lightning: number (time of last strike, for HUD flash) }`.
- `groundY(x, z)` — height of the solid surface (terrain, or water level if higher). Fast (called many times per frame).
- `worldCollide(p, r)` — `null` or `{ y, n: Vector3 }` if a sphere at p with radius r hits terrain, a building, a floating island, a ship, etc.
- `worldHit(p, r, dmg, fromId)` — a projectile/explosion touched scenery: damage destructibles (buildings, towers, bridges, fuel tanks, radar dishes, ships' deck props, ice sheets, rocks...). Returns `true` if it hit something solid (projectile should stop). Destructibles crumble with a stylised animation (sink + tilt + break into chunks), dust/smoke via 30-fx, then stay as rubble. Calls `SFX('crumble', {pos})` and `stat('destroyed', 1)` when one is destroyed by the player (fromId === PLAY.me.id).
- `stepWorld(dt, camPos)` — water waves, clouds drifting, weather particles around the camera, lightning (calls `SFX('thunder', {dist})` and flashes the sky), lava glow, waterfalls, rotating radar dishes, etc.
- `setTimeOfDay(t)`, `setWeather(w)`, `worldQuality()` (rebuild things that depend on `G.q`), `windAt(p)` → Vector3 gust (small, for turbulence + camera shake), `weatherShake()` → 0..1.
- `disposeWorld()`.
- Each map must feel big (fog + horizon), be distinct, and stay light (no textures larger than 512², merged geometry, instancing).

## 15-jets (owner: jets) and 30-fx (owner: jets)
- `makeJet(jetId, look, lod)` → `THREE.Group`. look = `{ paint, engine, trail, cockpit, fx }` ids from COS. lod 0 = hangar/close (most detail), 1 = in-game player and nearby, 2 = far bots.
  `group.userData` = `{ jet, len, span, nozzles: [Vector3 local], tips: [Vector3 local wingtips], guns: [Vector3 local muzzles], pylons: [Vector3 local], eyeY (cockpit eye height), setFx(state) }`
  where `setFx({ thr 0..1, boost bool, t time, bank -1..1, dmg 0..1, shield 0..1, shieldHit 0..1 })` animates engine glow/flame length, afterburner cone, control surfaces, swing wings, damage smoke emitters, a shield bubble flash. Jets face −Z.
- `makeCockpit(cockpitId)` → `THREE.Group` to add to the camera (first-person): canopy frame, dashboard, HUD glass, animated instruments. `updateCockpit(ck, s)` with `s = { spd, alt, thr, boost 0..1, hp 0..1, sh 0..1, heading, pitch, roll, warn: ''|'lock'|'missile'|'ground'|'stall'|'damage', heat 0..1, darts, dartsMax, lock 0..1, t }`. Instruments: attitude ball, speed tape, altimeter, throttle, boost gauge, warning lights, a small radar screen (draw it with a CanvasTexture updated ≤15 times/s).
- `disposeJet(group)`.
- `jetThumb(jetId, look)` → data URL (a small rendered or drawn side/top view for menus), cached.
- 30-fx: `initFx()`, `stepFx(dt)`, `fxQuality()`, `fxExplosion(p, size, col)`, `fxBurst(p, n, col, speed)` (sparks), `fxDebris(p, n, col, vel)`, `fxSmoke(p, size, dark)`, `fxDust(p, size)`, `fxShockRing(p, size, col)`, `fxFlash(p, size, col)`,
  `trailMake(kind, color, width)` → handle; `trailPush(h, p, on)` call each frame with a world point; `trailKill(h)`. Contrails use these. Everything pooled and capped by `G.q.parts`.

## 18-input / 20-flight / 25-combat / 35-ai / 40-modes / 45-net / 99-main (owner: game)
- `IN` live input state, `TOUCH_IN = { sx, sy, yaw, thr, fire, msl, boost, active }` — the UI's touch layer writes here (sx/sy −1..1 stick: x roll, y pitch (+ = nose up when not inverted), thr 0..1, buttons bool).
- `PLAY` (null outside a match) = `{ mode, modeDef, map, cfg, state: 'load'|'intro'|'count'|'play'|'end', t, timeLeft, crafts: [], me, teams: [0,0], kills: [], wave, race, zones, gates, online, paused, result }`.
- craft = `{ id, name, team (-1 none, 0 Blue, 1 Red), bot, remote, me, jet, spec, look, obj, pos, q, vel, fwd, up, spd, thr, boosting, boost, hp, sh, alive, respawnT, score, kills, deaths, assists, heat, overheat, darts, dartT, lock: { tgt, k, locked }, lockedBy: n, dmgT, title, banner, lvl, ping, persona, lap, gate, finished }`.
- `startMatch(cfg)` cfg = `{ mode, map, time, weather, diff, bots, teamSize, timeLimit, scoreLimit, laps, online }` · `quitMatch()` · `pauseMatch(on)` · `camToggle()` · `rematch()`.
- `NET` = `{ status: 'off'|'connecting'|'lobby'|'match', code, id, hostId, isHost, pub, peers: Map(id → {id, name, ready, jet, lvl, title, banner}), lobby: cfg }`; `netHost(cfg)`, `netJoin(code)`, `netQuick(mode)`, `netLeave()`, `netReady(on)`, `netSetLobby(cfg)` (host), `netStart()` (host), `netChat(i)`. Online needs the site relay (box.pulseform.org); the UI must say so when it can't connect.

## 50-audio (owner: audio)
- `auInit()` (call on first gesture; safe to call repeatedly), `auResume()`, `AU = { ctx, ready }`.
- `SFX(name, o)` o = `{ vol, pos (Vector3, attenuated by distance to G.cam), rate, pan }`. Names: `gun gunEnemy dart dartEnemy lock locked lockTone warnMissile hit hitShield shieldBreak hullHit explode bigExplode crumble boost boostEnd ring gate capture countdown go win lose ui uiBack select buy level splash thunder crash whoosh overheat respawn wave`.
- `engineSet(o)` per frame: `{ thr, boost, spd (m/s), cockpit bool, alt, g (load), on bool }` — layered jet turbine whine + roar + afterburner rumble + wind rush (wind rises with speed, louder outside the cockpit).
- `alarm(kind)` / `alarmStop()` — looping cockpit alarms: `'lock'` (being locked: steady beeps), `'missile'` (dart incoming: fast beeps), `'ground'` (pull up), `'damage'`.
- `announce(text)` — a calm female/male cockpit voice (speechSynthesis with fallback to a tone) for "Warning. Missile lock.", "Pull up.", "Shields down." etc. Rate-limited, respects `S.set.voice`.
- `radio(who, text)` — fictional radio chatter: squelch click + band-limited noise + chirpy synthetic voice burble, and shows a subtitle via `radioSub(who, text)` (UI). Respects `S.set.radio`.
- `ambSet(kind, k)` — `'sea' 'wind' 'rain' 'storm' 'snow' 'sand' 'lava' 'city' 'none'`, k intensity.
- `music(state)` — `'menu' 'hangar' 'flight' 'combat' 'intense' 'race' 'victory' 'defeat' 'off'`, procedural, crossfaded; `musicIntensity(k 0..1)` adds layers in combat.
- Volumes from `S.set.vol` (master), `S.set.sfx`, `S.set.music`, `S.set.voice`; `auVolumes()` re-reads them.

## 07-meta, 60-ui, 65-hud (owner: ui)
- `stat(key, n=1)` adds to `S.st[key]` and advances matching daily/weekly challenges; `statMax(key, v)` keeps a maximum; `rec(key, v, lowerIsBetter)` personal records (returns true if new best).
- `metaMatchEnd(res)` → `{ credits, xp, lvlUp: [levels], done: [challenge names], ach: [achievement names], season }`; res = `{ mode, map, diff, online, won, place, of, kills, deaths, assists, score, darts, dartHits, shots, hits, destroyed, wave, laps, bestLap, time, rings, zones, flightSec }`.
- `rollChallenges()` (daily + weekly), achievements (≥60), season track (free tier, XP-based, quarterly `seasonOf()`).
- `go(screen, arg)` and the screens: home (Play Now, Multiplayer, Single Player, Hangar, Maps, Challenges, Leaderboards, Statistics, Settings), single player setup (mode, map, time, weather, difficulty, bots, time limit, score limit), multiplayer (Quick Match, Create Room, Join by code, lobby with players/ready/host settings/chat/start, rematch), hangar (3D, drag to rotate, zoom, jets + every cosmetic category, buy/equip), maps, challenges (daily/weekly/achievements/season), leaderboards (personal records + global board via `/api/lb` when reachable, honest message when not), statistics, settings (graphics Low/Medium/High/Ultra + auto, FPS counter, FOV, camera shake, volumes, radio, control scheme, sensitivities, invert, auto-level, aim assist, keybinds with rebinding + reset, touch layout left/right), tutorial, pause, results (scoreboard, rewards, rematch / continue).
- `UI = { cur, scene, cam }` — when the hangar or another menu wants its own 3D scene, set `UI.scene`/`UI.cam` and 99-main renders that instead of `G.scene`.
- `menuStep(dt)` — called every frame outside a match: animate the menu's 3D background (a cinematic fly-by over a world built with `buildWorld(id, {menu:true})`, 2-4 jets on smooth paths with contrails).
- `toast(title, sub, col)`, `bigMsg(text, sub, dur)`, `killFeed(html)`, `radioSub(who, text)`, `showResults(res, rewards)`.
- HUD: `hudShow(on)`, `hudStep(dt)` (every frame in a match; draws on canvas `#hudc` + updates DOM text at ≤10 Hz): health, shields, speed, altitude, throttle, boost, blaster heat, dart count/reload, lock reticle + target brackets with distance, lead indicator, off-screen arrows, incoming dart warning, "PULL UP", score, timer, mode objective (race gate arrow, zone status, wave), radar, kill feed, scoreboard on hold (`IN.scores`), hit markers, damage vignette.
- Touch: build the on-screen controls in the HUD when `S.set.control === 'touch'` (or a touch is seen): left virtual stick (pitch/roll), right side buttons FIRE / DART / BOOST, a throttle slider, CAM and PAUSE; write `TOUCH_IN`. Swap sides with `S.set.touchLeft`.
