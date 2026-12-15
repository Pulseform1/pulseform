# Road to the NBA: roadmap

The complete design is kept here so every update builds toward the same game. Status: **done** (in the game now),
**partial** (some of it is in), **next** (not started). Phase 1 is done; the rest is listed as planned work, not as
features that exist.

## Phase 1: core basketball (done)

| Item | Status | Where |
| --- | --- | --- |
| Functional 3D court, regulation markings per ruleset | done | `render/court.js` |
| Animated player characters (articulated, procedural animation) | done | `render/player-model.js` |
| Responsive movement, sprint, stamina, acceleration from attributes, player collisions | done | `sim/match.js` |
| Camera controls (broadcast, elevated, follow, behind) | done | `render/camera.js` |
| Ball physics (floor, board, rim, net, stanchion), scoring detection | done | `physics/ball.js` |
| Shot meter with timing grades and shot feedback | done | `sim/shooting.js`, `ui/hud.js` |
| Passing, lob passes, alley-oops, interceptions, deflections | done | `sim/match.js` |
| Dribbling with moves (crossover, spin, hesitation, step-back, behind-the-back, between-the-legs, size-up) | done | `sim/match.js` |
| Rebounding with predicted ball flight and box-outs | done | `sim/ai.js` |
| AI for both teams, 1v1 to 5v5 | done | `sim/ai.js` |
| Playable matches start to finish, box score | done | `game.js`, `ui/menus.js` |

## Phase 2: complete basketball simulation

| Item | Status |
| --- | --- |
| Full rules engine: fouls (shooting, reach-in, blocking, charging), bonus, foul-outs, free throws, and-ones, out of bounds, backcourt, shot clock, 3 seconds (offense, and defense in pro), goaltending, jump balls, overtime | done |
| Different rulesets for high school, college and pro; simplified beginner rules | done |
| Game clocks, shot clock resets on offensive rebounds | done |
| Difficulty settings that change AI decisions, not dice | done |
| Multiple courts (4 built) | partial: 4 of the 19 venues below |
| Team AI: screens, rolls, cuts, help, switches, double teams, steals, transition | done (first version) |
| Positions with real differences (attributes, AI roles) | done |
| Timeouts and voluntary substitutions with fatigue-based rotation | next |
| Traveling and double dribble (needs a "pick up dribble"/pivot control) | next |
| Free-throw lane violations, technical fouls beyond defensive 3 seconds, flagrant fouls | next |
| Hand-tuned animation transitions, more dribble moves, post moves (drop step, up-and-under) | next |
| More shot types: putbacks, tip dunks, reverse layups, Euro step | next |
| AI tendencies learned over a game (scouting what you do), zone defenses, set plays by team playstyle | next |

## Phase 3: career progression (My Journey)

**Partial, playable now** (`src/career/`, `src/ui/career-ui.js`): character creation, forced high school -> college -> draft -> pro
path, weekly workout energy, six gym drills, attribute growth with level ceilings, recruiting stars, college offers, declaring,
draft night, schedules with rivalry/state championship/national tournament games, news headlines, season and career stats,
Quick Play unlocks by career level. Still to come: the rest of this list below.

- Character creation: name, number, height, position (PG, SG, SF, PF, C), hairstyle and color, skin tone, facial features,
  jerseys, shoes, accessories, shooting form, celebration. (The player model already supports skin, hair style/color,
  headband, arm sleeve, team colors and numbers.)
- The 20 attributes (25 to 99) are already in `data/attributes.js`; career players start modest and improve through games,
  practice and experience, with soft caps so no one becomes unstoppable.
- High school: freshman to senior, JV and varsity, tryouts, starting-lineup competition, regular season, rivalry games,
  regional tournaments, state championships, national showcases, scouting, recruiting rankings (one to five stars),
  scholarship offers driven by performance, chemistry, consistency and development. Small gyms first, bigger venues as
  reputation grows.
- College: choose among fictional universities with different playstyles, conference play, national tournament, packed
  arenas, awards, draft projections, declare early or stay.
- Pro: combine, draft night presentation, rookie season, summer league, schedules, playoffs, championships, All-Star games,
  contracts, trades, free agency, sponsorships, milestones, retirement and legacy. Reaching the pros is a long journey.
- Training facility: vertical jump, shooting drills, dribbling obstacle course, passing accuracy, defensive reactions,
  rebounding, strength mini-games, sprints, free throws; each raises the matching attributes, with a recovery/fatigue
  system so grinding isn't the only path.
- Dunk progression: one-handed, two-handed, athletic, reverse, alley-oop finishes, advanced packages, gated by height,
  vertical, dunk rating, approach, stamina and pressure (the gate already exists; packages come here).
- Reputation, fan support, sponsorships, dynamic headlines ("Unknown freshman delivers breakout performance"), seasons with
  procedurally generated recruiting classes and changing standings, rivalries, multiple save slots, New Game Plus.
- Economy: currency from games, championships, challenges, milestones, tournaments and records; spent on cosmetics,
  shoes, jerseys, accessories, celebrations, court and facility cosmetics. No pay-to-win, no paid random rewards.
- Daily and weekly challenges (score 20, five threes, ten assists, no turnovers, rivalry win, double-double, triple-double,
  drills, multiplayer wins) that never punish missed days.
- Statistics: season and career totals, career highs, double- and triple-doubles, championships, awards, team records.
- Persistent, versioned saves (the versioned format and migrations are in `save/save.js` already).

## Phase 4: multiplayer

- Authoritative server: a Cloudflare Durable Object per room (the same pattern as the other Pulsebox multiplayer games)
  running `sim/match.js` at 120 Hz. Clients send intents with sequence numbers; the server simulates and broadcasts
  snapshots. The simulation is already DOM-free and seeded/deterministic for this.
- Private rooms with codes and invite links, 1v1 / 2v2 / 3v3 / 5v5, friends vs AI, friends on the same or opposing teams,
  public matchmaking, casual and ranked.
- Client-side prediction for your own player, server reconciliation, interpolation for others, latency compensation for
  shots and steals, reconnection, AFK detection, input validation (rate limits, sane intents), and server-side result and
  stat validation for leaderboards.
- Customized characters in supported modes; cloud careers for signed-in accounts (Pulsebox accounts already exist).
- Deployment instructions will ship with the server code. Until then "Play Online" stays disabled.

## Phase 5: premium polish

- More venues: small-town gym (done), modern high school arena, old wooden gymnasium, regional tournament arena, state
  championship arena; traditional university arena (done, Westbrook), modern college stadium, rivalry arena, national
  championship venue; modern pro stadium (done, Harbor City), championship arena, All-Star arena, luxury downtown
  stadium; outdoor neighborhood court, rooftop court, beachside court, nighttime city court (done, Eastside), indoor
  training facility, streetball tournament court. Lazy-loaded per venue.
- Broadcast presentation: arena entrances, lineup announcements (a lineup card exists), halftime reports, instant replays
  with a cinematic camera, highlight packages, player-of-the-game segment, championship ceremonies.
- Referees and coaching staff animations, bench reactions, player celebrations, stadium tunnels.
- Recorded or licensed commentary audio and announcer calls (text commentary exists).
- Additional modes: Blacktop, Three-Point Contest, Dunk Contest, Tournament mode, Franchise mode, Custom match options
  beyond Quick Play.
- Performance: LOD player models, texture atlases, compressed textures (KTX2) if real texture assets are added, crowd LOD.
  (Already in: instancing, frustum culling, object reuse, dynamic resolution, quality presets, venue memory cleanup.)

## QA checklist (run every phase)

Ball never disappears · no walking through players or out of the building · shots counted correctly (scoreboard equals
box score) · passes go to the intended teammate · fouls called consistently · AI never stands still in live play · sprint
drains stamina · animations blend · camera stays usable · saves round-trip · multiplayer clients stay in sync (Phase 4)
· games finish · restarting doesn't leak objects (GPU memory flat) · graphics presets change cost · Safari on an M1 MacBook Air.
Automated now: `npm test` (physics, full games under every ruleset and size, score consistency, bounds, overlap,
frozen-ball detection, determinism).
