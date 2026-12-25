# Write or Flight: notes

Replaces Inkling Post (the first version, a typing game with big light effects, is in git history at 1917b36f). The owner asked for a
plain white page where ink scribble monsters come at you and you may write **anything**: what you write comes to life.

- **It stays our own game.** Writing a word and having it appear is a general idea; other games' names, heroes, art, words lists and levels
  are not ours. Ours: an ink bottle hero with a quill, scribble monsters, a white page that turns.
- **Every word does something.** About 4,600 words are placed by hand (`14-words.js`, `14b-words2.js`, `14c-brainrot.js`, `14d-words4.js`), with 398 pictures, 26,000 more are sorted by kind (`13-more.js`, built from
  Orbitrary's checked lists). A word nobody knows stands up as its own letters and fights. Rude words only smudge.
- **Words can be put together** (`20-read.js`): X riding Y, X with Y, rain of X, army of X, X cannon, wall of X, X bomb, X and Y. Cost follows the
  strength of what is inside, and a cannon full of creatures only sometimes leaves one behind, for a few seconds.
- **Internet nonsense words** (`14c-brainrot.js`): 67, sigma, rizz, ohio, aura and the Italian-sounding creatures, drawn as our own doodles, any
  spelling (`PLAIN`). Crude ones (and ones about real people's crimes) are in the smudge list. Add new ones here as they turn up.
- **Famous names** are read as plain things (`PLAIN`), so no brand is ever shown.
- **Describing words** change size, strength, speed, colour, element, count: "5 giant fire arrows".
- **Why not write the same word for ever:** each word wears out as it is repeated and new words are 25% stronger. Ink refills slowly.
- **Balance (Dec 25):** measured with four pretend players (strong words, everyday words, six helpers over and over, only freezing). On Normal
  everyday words reach about page 6, strong words about page 13 to 15. Helpers cost by health and damage, things that hit the whole page cost more,
  similar words wear out together, monsters get used to being held still, and health grows faster on later pages (`up`, `up2` in `DIFF`).
- **Big words** (42 ink or more) share one well (`G.big`): each one straight after another is weaker, small words refill it. No single word should
  clear a whole page from page 9 on. Check with a damage table per word (page 3, 9, 13 and a boss) after adding strong ones.
- **Time slows while you type** (most on Easy), so slow typists have a fair game.
- **Monsters ask questions:** Crosshatch shrugs off blades, Scorcher hates water, Smudge fears light, Gobbler prefers cake.
- A beaten scribble leaves a proper little drawing on the page; each wave the page turns.
- Everything is stamped from pictures drawn once and kept, so it is light on a Chromebook.

Ideas for later: more pictures for common words, a daily page, two players on one page, cover and trailer.
