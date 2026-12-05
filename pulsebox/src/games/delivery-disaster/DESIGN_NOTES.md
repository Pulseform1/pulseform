# Delivery Disaster: inspiration and reflection notes

These notes keep the "chaos update" honest. The owner asked for higher visual and gameplay quality, the wobbly bugs
kept, a lot more chaos, moral-decision detours, more multiplayer mischief and clearer pickups, built in the spirit of
the classic indie multiplayer chaos games. Nothing here copies a game: no names, characters, art, levels or sounds.
What is borrowed is the craft those developers talk about.

## The inspiration core (what those games get right)

1. **Failure is the best content.** The funniest moment in a wobbly-physics game is the plan going wrong. So a mess
   must never just cost you: it pays in combo points, a headline, a story. Punish boredom, not disaster.
2. **Simple verbs, physical consequences.** Players have a handful of verbs (drive, honk, grab, throw, bonk, shoot).
   Every "decision" is made with those verbs in the world, never in a dialog box. The game then reads what you did.
3. **Friends are the best obstacle.** Co-op chaos games are funniest when your teammate is the hazard. Friendly fire
   is a feature, but it must be quick to recover from (seconds, not minutes) so it stays a joke and never a grief.
4. **Readable goal, unreadable journey.** The job is always crystal clear (one sentence, one beam of light). That
   clarity is what makes detours funny instead of confusing: you know exactly what you are failing to do.
5. **A deadpan world.** The town treats the absurd as paperwork. Text is short, dry and specific. Never explain a joke.
6. **Jank is a texture.** Ragdolls that fold wrong, vans that land on roofs, a parcel orbiting a lamp post: keep
   them. Polish goes into feedback (sound, shake, sparks, pop-ups) and frame rate, not into removing wobble.
7. **Escalation and chain reactions.** One small thing sets off a bigger thing. Systems should be able to hit each
   other (barrel -> car -> lamp -> house) without the designer scripting it.
8. **Short loops, instant restarts.** Anything that takes control away lasts a couple of seconds at most.

## Rules for this update (derived from the core)

- A detour never opens a menu. It appears on the road, a one-line banner says what it is, and the outcome is whatever
  you physically did: waited, honked, helped, drove through, or worse.
- Every detour has at least three outcomes, and the "bad" ones are as rewarded with spectacle as the good ones are
  with money. The conscience meter tracks it without lecturing; both ends (Saint, Menace) have perks.
- No new chaos may make the current job unclear: objective tracker and beams stay on screen through everything.
- Everything new must run on Low: pooled meshes, no new per-frame allocations, effects scale with `G.quality.parts`.
- The existing jank is not "fixed" unless it stops the game.

## Reflection log

### Checkpoint 0 (before any change)
Read the whole game first. It already has most of the toys: stunts, cannons, guns, police, ragdolls, smashable
houses. What it lacks, measured against the core: (a) the goal is not readable enough for a first-time player
(principle 4: the pickup flow lives in small prompts and a toast), (b) the world never asks anything of the player
(principle 2: plenty of verbs, no situations), (c) online, friends can ride together but cannot bother each other
(principle 3), (d) things break but rarely set each other off (principle 7). So the order is: clarity first (it is the
foundation the jokes stand on), then detours, then chain reactions and new events, then multiplayer mischief, then
feedback polish. Resisting the urge to add menus, currencies or tutorials: none of those are in the core.
