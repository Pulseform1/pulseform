# Keep Out!: master prompt

You are making Keep Out!, the villain trap game on Pulsebox (box.pulseform.org), more stimulating and captivating.
The owner pointed at a short video of an anti-platformer as the reference for how it should feel. This document is what
that video teaches, turned into a design for our own game. Build to it, test against it, and where it is silent,
decide the way a player would want and note the decision at the bottom.

## What the reference shows (the feel to reach)

- **You are the boss at the end of the level.** A big grumpy character sits on top of a tall tower at the end of the
  road and pulls faces: arms crossed and scowling while heroes come, smug when they fall, sweating when they reach the
  door. The boss is on screen and alive the whole time.
- **Hordes, not trickles.** Dozens of small cheerful heroes pour in at once, jumping, stacking up against walls,
  bouncing off traps in high arcs, flying in every direction. Crowds are the spectacle.
- **Money, then a shop of cards.** Stopping heroes earns money. Between waves a row of cards slides in, each a trap
  with a picture, a name and "Build x13", and you buy what you can afford. Better traps cost more.
- **A grid you build on.** The build view shows a light grid. The trap you hold follows your finger as a ghost in a
  dashed box; where it cannot go, the box is red and hatched.
- **Traps you recognise at a glance:** pits, brick walls, spikes in the ceiling, spike balls, saws on rails, spiked
  maces on chains that slam down, arrow towers, zap coils, chains of fireballs, giant arrows fired from the wall, and
  something with teeth waiting in the water at the end.
- **The level expands.** The road grows as the game goes on, into new places (a dark castle inside, a purple dusk),
  and the explosions get bigger as your machine grows.
- **Every hit is loud.** Shakes, flashes, sparks, heroes popping, a little pause on a big hit.

## It must stay our own game

The genre and its mechanics are free to use; the reference's name, characters, art and look are not. Our boss is the
grumpy wizard (not a crab), our traps have our own names and pixel art, our heroes are our own. No blood: heroes pop
into stars and their hats float away. Never the red #ff4655.

## The five things that must be true

1. **The boss is alive.** The wizard is big on his tower, readable at a glance, and reacts to everything: a scowl and
   crossed arms when a wave starts, a grin and a laugh on a combo, a gasp and sweat when someone reaches the door, a
   victory dance at the end, and a speech bubble now and then ("GET OFF MY LAWN!", "MWAHAHA!").
2. **Money and a shop drive every wave.** Each hero stopped pays gold (champions far more, combos a bonus, a clean
   wave a bonus). The shop shows five cards with a price each; buy as many as you can afford, reroll for a little
   gold, and one card in each shop is free. Prices make choices matter: cheap bricks and pits, mid spike balls and
   saws, expensive arrow towers and slammers. Before buying you can see which heroes are coming next.
3. **The trap set matches the reference.** As well as the current traps: a **Chain Mace** (a spiked ball on a chain
   that swings down and slams), an **Arrow Tower** (a wooden tower that shoots arcs of arrows at the nearest heroes),
   a **Snapper Pool** (a pit of water with a hungry snapper in it), and a **Ballista** (a giant arrow fired along the
   road from a wall, through everything in its path).
4. **It is a spectacle.** Heroes fly in arcs with spin and a little trail, crowds pile up, champion kills slow time
   for a moment, big hits pause the game for a few frames, the screen shakes in proportion, a wave starts with a
   banner and a horn and the hero count, and when the road grows the camera pans across the new land.
5. **Building feels exact.** In the build phase a light grid covers the buildable area. The held trap is a ghost in a
   dashed box: green when it fits, red and hatched when it does not.

## Systems (where each lives)

- `00-game.js`: the lists: traps (with shop price), heroes, towers, perks.
- `10-sim.js`: the fixed-step simulation (heroes, traps, the learning horde, gold earned). No drawing.
- `20-play.js`: waves, the shop (buy, reroll, free card, next-wave preview), the camera, rooms.
- `30-art.js`: every sprite, painted in code (pixel art, one-pixel dark outline).
- `40-draw.js`: the screens, the wizard's moods and speech, the grid and ghost, the juice.

## Acceptance checks

- Unit simulation: every tower can be cleared by a sensible scripted builder that shops; the learning horde still
  makes the late towers hard for a builder that never changes its traps; no wave stalls.
- Browser: a whole tower plays through the shop and build phases with no errors; the shop buys, rerolls and frees
  correctly; gold never goes negative; co-op keeps gold and the road identical on both screens.
- Chromebook stand-in (CPU slowed four times): 45 fps or better with a full road and a big horde.
- Screenshots: the shop, a build with the grid and ghost, a wave in full flight, the wizard's moods.

## Decisions taken while building

(Add to this list as you go.)

## Done in this pass (2026-12-10)
- Shop replaces the free draft: gold = coins from kills (1, tank 3, champion 12) + wave bonus (8 + 2 x wave, +10 clean) + 32 to start. Prices are PRICE0 x 1.5 (one knob in 00-game.js). One free card per shop, perk sometimes in slot 5, reroll 5 then +4.
- Wizard boss on a balcony with moods (calm, scowl, grin, laugh, gasp, dance) and speech lines (go, combo 8/20, champion, knock, shop, clean wave, hurt). Shown as a portrait when the tower is off screen.
- New traps: Chain Mace, Arrow Tower, Snapper Pool, Ballista, with art and shots.
- Juice: wave banner + horn, slow-mo and hit-stop on champion kills, flung-hero trails, build grid, dashed ghost and red hatched invalid spot, NEW ROAD outline and camera pan to new land.
- Balance (random builder, 20 seeds): towers 1-6 win 16-20/20, Cloudtop 3/20 without the boot, 16/20 with it. Browser full tower won 3 stars; co-op/versus/party sync; 54 fps at 4x CPU slowdown.

## Balance pass: no more endless invincibility (2026-12-10)
- Problem: piling up traps (saw + crusher + mace stacks especially) held Endless for ever, because traps never wore out and waves stopped growing after wave 16.
- Trap limit: the road holds 12 + 3 x wave traps (max 36). Bricks and stone don't count. Shown as TRAPS n/m while building; the ghost says TRAP LIMIT when full.
- Wear: damaging traps, springs and geysers have so many hits or shots a wave (WEAR in 10-sim.js), then jam (greyed out) until the next wave. Campaign towers give +14% wear per tower; Endless uses the base numbers. Snapper Pools bite 8 times a wave.
- Endless waves keep growing past wave 16 (+7% heroes a wave).
- Sim with unlimited gold, no boot, Endless: every combo now falls between wave 8 and 24 (before: some held all 30+). Normal random building with boot: towers 1-6 win 10-17/20, towers 7-10 win 3-10/20.

## Smarter, faster horde with an insane peak (2026-12-10)
- Learns from 2 losses to a trap (was 4). Smarts = 0.8 x wave + 0.6 x tower (Endless: + wave/6), up to 10 (was 7).
- New top skills: 6 SCOUTING (knows every hop/wait/brace trick without losing heroes first), 8 ADAPTING (a trap that kills 4 in a wave is learned on the spot, "THEY'RE CATCHING ON"), 9 SABOTAGE (heroes snip traps they pass, off for 4 s), 10 INSANE (+18% speed, 42% trap dodge, 82% boot dodge).
- Saw-wise heroes read the blade: follow it, wait, jump it, sprint out from under it.
- Per-kind limit: 4 Saws/Crushers/Maces/Ballistas/Snapper Pools, 6 of anything else, so chains need variety.
- Sim, unlimited gold, all-traps road, last tower: wave 7 insane horde got through where it used to be wiped. With the boot, only a varied fire/tesla/cloud/chomper road beat the last tower (1 of 5). Early towers with random building + boot still win about half.

## No kill boxes (2026-12-10)
- Owner's screenshot: 2 crushers + 2 maces + 2 saws + glue all covering the same few tiles.
- Crowding: no 5-column stretch may hold more than 3 damaging traps (checked over every window the new trap sits in, so rows built one by one are caught too) ("TOO CROWDED: SPREAD THEM OUT").
- Hit recovery: after a trap hurts a hero, other traps can't for 0.25 s (the boot still can), so stacked traps don't all land at once.
- First two towers learn a little slower (0.6 x wave) so new players get a gentler start.

## Bought traps vanishing, wall mazes, untouchable champions (2026-12-11)
- Bug: the trap bar showed only 10 kinds, so an 11th bought kind never appeared. Slots now shrink to fit, and used-up kinds drop off at the start of each build.
- Walls: bricks and stone capped at 16 + 3 x wave (max 40). TRAPS and WALLS counters above the GO button.
- Champions: 0.7x hero speed (was 0.5x), take 70% damage from traps (boot full), 0.5 s hit recovery, hit the door for 3 (was 5). Strong builds now let about half of champions through unless you stomp them.
- Sim, random builder + boot: towers 1-3 win 15-18/20, 4-6 win 6-8/20, 7-10 win 0/20 (insane horde). Endless strong builds end at waves 8-16.

## Menus revamp and satisfying take-downs (2026-12-11)
- Title screen: night scene with the horde marching on the wizard's tower, bobbing logo, stats panel (stars, coins, traps, best endless), tower cards with stars, lock icons and a pulsing NEXT badge, mode buttons with hero icons, hover lift on every button.
- Solo defeat now has its own screen (THEY GOT IN!): sweating wizard, stats, what the horde had learned and a tip, TRY AGAIN (Space), TOWER MAP, ENDLESS. Coins are banked like the victory screen.
- Victory screen has the wizard dancing. Waiting messages sit in a panel with a little loader.
- Take-downs: KO'd heroes spin away with stars round their heads, a burst ring where they fell, a coin flies to the gold counter (which bumps, pitch rising with the combo), DOUBLE!/TRIPLE!/QUAD!/MULTI callouts with a small hit-stop and shake. Still no blood.

## Walls (2026-12-11)
- Heroes now bash walls as a team (everyone pressed behind joins in, up to 4x), hit harder on later waves and towers (+8%/wave, +6%/tower), and 12 s of wall-bashing sends the horde into its fury (3x bashing, ignores slows).
- Sim of wall-heavy builds (sealing columns, or a solid 5-wide stone block before the door): walls alone don't hold, results match before the change, so no wall build found that stops every hero. Ask the owner for a screenshot of the wall setup if it still happens.

## Trap upgrades (2026-12-11)
- A shop card for a trap kind you already own shows UPGRADE LVn (price = card price x (1.2 + 0.6 x level)). Taking it uses up the card instead of buying more copies.
- Each level, for every copy: +35% damage, +30% reload speed, +50% wear and uses. Max level 3. Levels show as stars on the traps and the cards, and sync in co-op (S.lv in packWorld).
- Fixed: Snapper Pools turned into plain pits after a co-op world sync.

## Slow Chromebooks (2026-12-11)
- Only the visible stretch of road (plus a margin) is drawn each frame: background, traps (swinging/sliding ones always), heroes.
- Smooth mode: frames slower than ~32 fps for 2.5 s during a wave switch on fewer pixels (maxDpr 1), a third of the particles, fewer KO flights and rings, no fling trails. Remembered in localStorage (ko-lite).
- 6x slowed CPU, busy last tower: slow frames 70 -> ~40 in 6 s; normal machine stays at 60 fps with smooth mode off.

## Merging traps (2026-12-11)
- While building, put a trap of the same kind on top of a placed one: they merge, one level up (2 merges per trap). It uses the piece but takes no extra room. The ghost shows MERGE: LVn.
- A trap's level = its merges + its kind's shop upgrades, 4 levels in all (LV1 to LV4). Each level: +35% damage, +30% reload, +50% wear.
- Looks: LV2 an icy outline, LV3 a gold double outline, LV4 magenta and white; standing traps grow 10% a level; a glowing aura, stars, rising embers from LV3, crackling sparks at LV4 (sprites cached; embers and sparks skipped in smooth mode). Merging bursts with MERGED! LVn. Merge levels sync in co-op.
