# Fusion or Bust: roadmap

An original Pulsebox game: you start a business in a garage and grow it, one yes/no decision at a time, until you
switch on your own fusion reactor. Pixel art, high stakes, every choice moves your six meters. No quiz questions.
(The genre is "decision cards with meters"; the name, characters, art, eras and events are all our own.)

## The core loop

- A visitor walks in with a request, offer or problem. You pick one of two answers (buttons, or swipe on a phone).
- Every answer moves some of the **six meters**. Before you choose, dots over the meters show which ones will move
  and how much (small/big dot), but not which way: you have to think about it.
- **Any meter at 0 ends the run**, each with its own ending. **Any meter at 100 is dangerous too**: it triggers a
  crisis card (too much hype → a bubble, too much cash sitting around → a hostile takeover attempt).
- Survive enough decisions and hit the era goal to move up to the next era.

## The six meters

| Meter | What it is | At 0 | At 100 |
|---|---|---|---|
| 💰 Cash | money in the bank | Bankrupt | Takeover bid |
| 🧑‍🤝‍🧑 Team | staff morale and loyalty | Everyone quits | Team demands to run things |
| 🔧 Tech | how good the product is | Product falls apart | Too far ahead: rivals steal it |
| 📣 Hype | customers and buzz | Forgotten | Bubble pops |
| 🏦 Backers | investors' and banks' trust | Loans called in | Board takes control |
| 🌍 Planet | the public, regulators, the environment | Shut down by regulators | Activists make you a target |

## The six eras (layers)

Each era has its own pixel-art building that you can see growing, its own visitors and its own goal. Choices hit
harder as you go up (a multiplier on every meter change), and meters slowly drift every turn, faster in later eras.

| # | Era | Choices hit | Goal to move on | Era boss decision |
|---|---|---|---|---|
| 1 | The Garage | ×1.0 | 20 decisions, Cash 40+ | Pitch to your first investor |
| 2 | The Shopfront | ×1.25 | 25 decisions, Hype 50+ | A giant chain offers to buy you |
| 3 | The Factory | ×1.5 | 30 decisions, Tech 55+ | A factory accident inspection |
| 4 | The Campus | ×1.8 | 30 decisions, Team 50+ | Go public (IPO day) |
| 5 | The Tower | ×2.2 | 35 decisions, Backers 50+ | A world government wants your help |
| 6 | The Reactor | ×2.6 | 20 decisions, all six meters 30+ | Switch it on |

Winning era 6 plays the fusion finale. Each era change plays a short cutscene: the building upgrades, the camera
pulls back, and your net worth counts up.

## Characters who come back (two-visit stories)

- About 25 characters make a proposal now and **come back 3-12 decisions later with the result**. Example: a
  nervous inventor asks for $5k for a "self-folding laundry robot". If you said yes, they come back with either a
  hit product (big Tech and Hype boost) or a fire in the garage.
- The result depends on what you chose **and** on your meters at the time (a good team makes risky bets work more).
- Pending stories show as sealed envelopes on a shelf, so you can see what is still coming.
- A few characters return a third time in a later era (an old friend from the garage turns up at the Tower).

## Making it high stakes and rewarding

- **Gamble cards**: double-or-nothing offers with huge swings.
- **Crises**: chains of 2-4 cards that must be handled in a row (a product recall, a power cut, a strike).
- **Net worth** counter that climbs all run; the best run is saved.
- **Endings book**: 12+ endings to collect (every meter at 0 and 100, plus special ones like "Sold out" or "Fusion").
- **Legacy perks** unlocked by reaching new eras: start with an advisor who hints which way a choice goes, an extra
  starting meter boost, one "undo" per run.
- **Daily run**: the same deck order for everyone that day, with a Pulsebox leaderboard by net worth.
- Juice: meters shake and flash when they move, big pixel number pops, chiptune stings, screen shake on disasters.

## The look

- Pixel art drawn into a small low-resolution canvas (about 320×180) and scaled up crisp (no smoothing).
- One fixed palette. Characters built from parts (head, hair, face, outfit, prop) so 60+ visitors look distinct.
- Every era has its own room (garage → shopfront → factory floor → campus office → skyscraper top → reactor hall).
- Must run smoothly on school Chromebooks and phones; no gore; friendly tone, with a bit of humour.

## Build order (what I follow)

1. **Core loop**: card, two answers, six meters with move-preview dots, drift, game over at 0, crisis at 100, a
   quick ending screen. Built in Pulsebox's game kit as `src/games/fusion-or-bust.js`.
2. **Pixel engine**: the low-res canvas, palette, character maker, the six rooms, meter bar art, animations.
3. **Eras 1-2 content**: about 60 cards, the callback system (stories that come back), the first two era bosses.
4. **Eras 3-6 content**: about 140 more cards, harder scaling, crises, gamble cards, the reactor finale.
5. **Rewards**: net worth, endings book, legacy perks, run summary, daily run and leaderboard.
6. **Juice**: sounds, screen shake, number pops, era cutscenes, the finale cutscene.
7. **Balance**: a bot plays thousands of runs; tune so a typical run reaches era 3, about 1 in 20 reaches the
   reactor, and no single strategy (always yes, always no) works.
8. **Phones and Chromebooks**, then cover, screenshots, trailer, and the hub entry.
9. **Deploy only when the owner says so.**
