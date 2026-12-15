# Road to the NBA

*Every legend starts somewhere.*

A browser 3D basketball game built with three.js. This folder is the game's source; the Pulsebox page
`public/games/road-to-the-nba.html` is built from it.

**Status: Phase 1 (core basketball) and the first version of My Journey (career) are playable.** See [ROADMAP.md](ROADMAP.md) for the full plan and what each later
phase adds. Menu items for later phases are visible but disabled and labelled with their phase; nothing pretends to work.

## What works now

- **My Journey (career)**: create your player (name, number, position, height, skin, hair, accessories) and start as an
  unknown high school freshman at Lincoln Heights. There is no way to start higher. Each week you get 3 gym workouts, then a
  game (play it, or sim it for half the progress; leaving a game counts as a loss). Workouts are real drills: spot shooting,
  free throws, finishing at the rim, a dribble cone course (in the 3D gym), plus weight-room and defensive-slide timing games.
  Workout scores and what you do in games raise your 20 attributes, with diminishing returns and a ceiling per level (high
  school 75, college 85, pro 99). 4 high school seasons earn recruiting stars; better stars bring offers from better colleges
  (you must pick one); after a college season you can declare once scouts project you (forced after senior year); draft night;
  then pro seasons. Headlines track your career. College and pro teams and arenas in Quick Play and the practice gym unlock
  only when your career gets there.
- **Quick Play**: 1v1, 2v2, 3v3 or 5v5, full court, ten fictional teams (pro, college, high school), four venues,
  High School / College / Pro / Beginner rules, 2 to 12 minute periods, four AI difficulty levels.
- **Shooting**: hold and release Space. The meter's green band is the perfect-release window (bigger for better shooters).
  Make chance comes from release timing, distance, the right shooting attribute, contest level, movement, stamina,
  shot type and clutch composure. Shot types: standing, pull-up, catch-and-shoot, step-back, fadeaway, floater, hook,
  layup, dunk, free throw. Feedback: Perfect release / Slightly early / Slightly late / Early / Late / Very early / Very late,
  plus Wide open / Open / Contested / Heavily contested / Out of range and the shot's percentage.
- **The ball is a physical object** whenever no one holds it: gravity, floor bounces, a backboard, a torus-shaped rim, the
  bracket and stanchion, and a net that slows the ball and swings. Scoring is detected when the ball's center passes down
  through the ring. The make roll only picks where the shooter aims; a quick physics preview checks that the chosen aim
  really produces that result, then the real ball flies.
- **Dunks are earned**: a player needs a dunk rating of 55+ and enough reach (height and vertical) to get a hand above the rim.
  Your first dunk shows a milestone message (saved).
- **Ball handling**: dribble cycle synced to the hand, crossover (C), spin (X), and a contextual move on F (hesitation,
  step-back, behind-the-back, between-the-legs, size-up depending on your stick direction). Moves can make the defender
  stumble (or fall: "ankle breaker"); spamming moves costs stamina, gets less effective, and the defense learns moves you
  repeat. Low-handle players can lose the ball.
- **Passing**: E passes toward the stick direction (or the best open teammate), Q lobs; a lob to a teammate near the rim who
  can dunk becomes an alley-oop. Defenders can intercept or deflect passes in their lane.
- **Defense**: a red ring marks the man you're guarding. Hold Ctrl (stance) near him and the defensive assist locks you
  in front and mirrors his slides (stance slides are quick; better perimeter defenders slide faster); with no keys pressed
  you drift into guarding position. R steals, and an R prompt appears over the handler when the ball is exposed on your
  side (reaching from behind or spamming draws fouls). Space near a shooter is a contest lunge with a slightly bigger block
  window. Tab switches to the defender nearest the ball (press again to cycle). Contested stops raise your teammate grade;
  leaving your man wide open lowers it. Assist can be turned off in Settings.
- **Instant replays** of dunks, alley-oops, and-ones and buzzer beaters, in slow motion with a swinging camera (Space skips).
- **Rules engine**: 2s and 3s by the ruleset's real line, free throws, shooting fouls (and-ones), reach-in fouls,
  blocking fouls and charges, team fouls and the bonus, fouling out (with a bench substitution), out of bounds,
  backcourt (8 or 10 seconds and over-and-back), shot clock with offensive-rebound reset, offensive 3 seconds, defensive
  3 seconds (pro), goaltending, jump balls, alternating possession, halftime basket switch, overtime.
- **AI**: man-to-man matchups, help defense on drives, closeouts and contest jumps, switches on screens, double teams on a
  hot human scorer (All-Star and Legend), steal attempts, box-outs and rebounding by predicted ball flight. Offense runs
  spacing spots, ball screens and rolls, cuts, drives with kick-outs, transition fast breaks, and shot selection by expected
  value. Players have archetypes (sharpshooter, slasher, playmaker, lockdown defender, rim protector, glass cleaner, two-way)
  that change their tendencies. Difficulty changes reaction time, help, contest timing and shot IQ, never the dice.
- **Teammate grade** (F to A+) with pop-ups for what changed it: assists, steals, blocks, charges, rebounds, good/bad shots,
  turnovers, fouls, and the result.
- **Presentation**: starting lineups intro with an orbiting camera, score bug with clocks, period, possession arrow, team fouls
  and bonus; player card (stamina, grade, line); arena scoreboards that show the real score; text commentary that reacts
  to plays; period and final cards; box score; player of the game.
- **Venues**: Lincoln Heights Gym (high school, pull-out bleachers, pennants, wall scoreboard), Westbrook Fieldhouse
  (college bowl, center-hung board, LED boards), Harbor City Arena (pro, two bowls, LED ribbon, spotlights), Eastside Night
  Court (blacktop, fence, streetlights, skyline). Crowds are instanced and animated in the vertex shader: they bounce,
  stand up on big plays and in close finishes, and do the wave.
- **Cameras**: Broadcast (default), Elevated full court, Player follow, Behind the player (V cycles; smoothing in Settings).
- **Audio**: all synthesized with Web Audio (dribbles, bounces, rim and backboard, swish, net, sneaker squeaks, whistle,
  buzzer, crowd bed, cheers and groans, a small menu groove). Separate volumes for effects, crowd and music.
- **Training Facility**: a practice gym with a rebounder who passes the ball back; makes, streaks and totals are saved.
- **Settings**: Low / Medium / High / Ultra graphics, dynamic resolution, FPS counter, every key remappable, gamepad support,
  commentary and hint toggles. Settings and records are saved locally with a versioned save format.

## Run it locally

Node 22+.

```sh
cd pulsebox/road-to-the-nba
npm ci
npm run dev        # http://127.0.0.1:5180 (no build step: ES modules + an import map)
npm test           # physics and full-game simulation tests
node tools/sim-run.mjs 5 3 pro 7   # one AI-vs-AI game: team size, period minutes, rules, seed
```

## Build and deploy on Pulsebox

```sh
cd pulsebox
node tools/build-road-to-the-nba.mjs   # writes public/games/road-to-the-nba.html (one self-contained ~0.7 MB page)
python3 build-worker.py && npx wrangler deploy   # the normal Pulsebox deploy
```

The page is a static asset, so it doesn't use any Worker requests. It needs no backend today.

### Embedding anywhere else

The built HTML file is self-contained: host it anywhere and embed it with
`<iframe src="road-to-the-nba.html" allow="fullscreen; gamepad; autoplay" style="width:100%;aspect-ratio:16/9;border:0"></iframe>`.
It fills its frame, never scrolls the page, takes keyboard focus when a game starts, and has its own fullscreen button
(in fullscreen it also asks the browser for keyboard lock so Ctrl+W can't close the tab mid-game on Windows/Linux; a
"leave this page?" prompt guards the same case otherwise). Set `window.RTTN_CONFIG = { backendUrl }` before the script
to point at the Phase 4 server when it exists; no secrets or API keys are in the client.

## Architecture

```
src/
  core/      math helpers, seeded RNG (reproducible rosters and games)
  data/      rulesets + court geometry, attributes/positions/archetypes, fictional teams + roster generator, venues
  physics/   ball.js: ball flight, floor, backboard, rim torus, net, scoring detection, launch solvers, shot preview
  sim/       match.js: players, actions, ball handling, rules engine, clocks, fouls, violations, free throws, stats
             shooting.js: shot types, meter windows, timing grades, contest model, make probability
             ai.js: team plans (matchups, spacing, screens, cuts, help, switches) and per-player decisions
             grade.js: teammate grade · commentary.js: text play-by-play
  render/    renderer.js (quality presets, venue load/unload, dynamic resolution) · court.js (floor, markings, hoops,
             nets) · arena.js (stands, instanced crowd shader, scoreboards, LED boards, lights) · player-model.js
             (articulated players + procedural animation) · camera.js · textures.js (all textures drawn on canvases)
  audio/     audio.js: synthesized sound and crowd
  input/     input.js: remappable keyboard, gamepad, pressed/held edges
  ui/        hud.js, menus.js, style.css
  save/      save.js: versioned local save with migrations
  game.js    state machine (menu, intro, playing, paused, final), fixed 120 Hz simulation step, events -> audio/HUD/crowd
```

Major decisions:

- **three.js** (the only runtime dependency), bundled by esbuild into one page for Pulsebox. No model, texture or audio files
  are downloaded: players, arenas, textures and sounds are generated in code, which keeps the game under a megabyte and
  starting instantly. Venues are built when a game starts and fully disposed after (tested: GPU memory stays flat across
  venue switches).
- **The simulation knows nothing about rendering.** Humans and AI both drive players only through an `intent` object
  (move vector, sprint, shoot held, pass, move, steal, jump...). That is exactly what a Phase 4 authoritative server needs:
  clients send intents, the server runs `stepMatch` at a fixed 120 Hz with the same seeded RNG, and sends state back.
  Games are deterministic for a given seed (there's a test for it).
- **Fixed-step simulation** at 120 Hz with an accumulator, rendering at the display rate, so movement and physics don't
  depend on frame rate. Ball physics runs two substeps per tick.
- **Procedural skeletal animation**: each player is a joint hierarchy (hips, spine, neck, shoulders, elbows, wrists, hips,
  knees, ankles). Every frame the sim state picks a target pose (run cycle, dribble synced to the ball, stance slides,
  jump shot dip/set/release/follow-through, layup, dunk and rim hang, pass, steal reach, contest, stumble/fall, celebration)
  and the joints blend toward it. Feet are kept on the floor from the leg angles. Rigid parts on each joint are merged by
  material to keep draw calls down.
- **Crowds** are two instanced meshes per venue (clothes, heads) animated entirely in a vertex shader.

## Honest limits of this version

- Not yet implemented (each is in the roadmap with its phase): contracts, trades, free agency, sponsorships, awards, All-Star games,
  multiple career save slots, a 3D look at your player in the creator, online multiplayer, challenges, leaderboards, timeouts and voluntary substitutions (only foul-out subs),
  traveling and double-dribble (the controls can't produce them yet), lane violations on free throws, instant replays,
  spoken commentary, referee models, celebrations chosen by the player, Three-Point and Dunk contests.
- Player models are stylized and built from shapes rather than sculpted meshes, and animation is procedural rather than
  motion-captured.
- Saves are local (on Pulsebox the hub syncs local saves for signed-in players). Anything competitive must be validated by
  the Phase 4 server; local data can always be edited by its owner.
- Licensing: the title uses "NBA". The game uses only fictional teams, players and branding, but using the NBA name
  commercially may need permission from the league. Changing the title is a one-line change if you decide to.
