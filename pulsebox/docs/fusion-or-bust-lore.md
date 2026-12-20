# Fusion or Bust: lore bible and card rules

Everything in the game must match this. The game is original: our own names, characters, places and story.
Tone: warm, funny, a little bit epic. Friendly for school (no gore, no swearing, no real brands or real people).

## The story

**Brightwater** is a river city stuck in "the Dimming": for thirty years the power keeps cutting out, and the only
power company, **Halberd Energy**, keeps raising prices. Its CEO is **Vesper Crane**, silver-haired, polite and cold.

You (never named, never seen: the player is "you") inherit a cluttered **garage** on Tinker Lane from your grandmother,
**Dr. Nell Marrow**, a physicist who vanished thirty years ago. In the garage: her locked workbench, a dead lamp in the
window, and the **Lantern Notebook**, her designs for "the Lantern", a small fusion reactor, "a sun in a jar". Most of
its pages are missing. 24 pages are scattered across the city and across time; you find them as you play.

What the pages slowly reveal: Nell and Vesper Crane were partners (**Marrow & Crane Labs**, in the old cannery by the
river). Their prototype held a star for 9 seconds. Crane secretly sold the rights to Halberd Energy, which keeps the
city dim on purpose so it can sell power dear. Nell hid the Lantern's heart, **the Ember** (a fuel crystal she grew
herself), and disappeared. Crane has hunted it ever since. Someone has been quietly fixing Brightwater's streetlights
at night for years: **the Night Engineer**. It is Nell. She promised: "Light the lamp in the garage window and I'll
know." Your journey runs from the garage (Year 1) to switching on your own Lantern on Observatory Hill (Year 10).

## The characters (ids for cards)

| id | name | who |
|---|---|---|
| `dot` | Dot | your first employee, a 16-year-old coding prodigy from next door, blunt and brilliant; grows into your CTO |
| `bram` | Bram | gruff old mechanic across the lane, knew Nell, secretly soft-hearted |
| `sol` | Auntie Sol | runs the dumpling food truck; your first customer; the voice of the neighbourhood |
| `pem` | Pemberton | nervous, wild inventor with ridiculous gadgets; sometimes a genius; recurring |
| `ash` | Ms. Ashgrove | banker at Riverbank Savings; careful, fair, becomes your lead investor |
| `ravi` | Ravi Kettle | flashy rival founder; can become friend or enemy |
| `juno` | Juno Reyes | journalist chasing the Halberd story |
| `okafor` | Inspector Okafor | city safety and energy inspector; strict but honest |
| `crane` | Vesper Crane | Halberd CEO; only appears in person from era 4; before that, through `halberd` reps |
| `halberd` | a Halberd rep | sharp suit, sunglasses, a smile that isn't one (different reps, same company) |
| `gus` | Old Gus | retired cannery worker, remembers Marrow & Crane Labs |
| `mayor` | Mayor Lindqvist | Brightwater's mayor, wants good headlines |
| `kid` | a kid | neighbourhood kids, school groups, young fans |
| `worker` | a worker | your staff (any era) |
| `buyer` | a customer | customers, shop owners, clients |
| `stranger` | a stranger | mysterious visitors; in late eras sometimes the Night Engineer in disguise |
| `nell` | Dr. Nell Marrow | only in era 6, and only in the true ending path |

You may add minor characters with `CHARS.newid = { name: 'Name', role: 'what they are', look: { ... } }` (see
`10-lore.js` for the look fields).

## The six eras

| era | name | years | what is going on | pages | boss |
|---|---|---|---|---|---|
| 0 | The Garage | Year 1 | scrap gadgets, your first product (Garage Glow lamps that run through blackouts), neighbours, Dot joins, Halberd notices | 1-4 | `boss_0` pitch to Ms. Ashgrove |
| 1 | The Shopfront | Year 2 | the "Marrow Lights" shop on Canal Street, Ravi's rival startup, first press with Juno, Halberd squeezes suppliers | 5-8 | `boss_1` Halberd offers to buy you (yes ends the run: `soldEarly`) |
| 2 | The Factory | Years 3-4 | you buy the old cannery (where Marrow & Crane Labs was!), workers, safety, pollution, Okafor, the Halo coil research | 9-12 | `boss_2` the factory accident inspection |
| 3 | The Campus | Years 5-6 | a tech campus, hiring, culture, spies, Halberd poaching staff, Night Engineer sightings, Crane in person | 13-16 | `boss_3` IPO day |
| 4 | The Tower | Years 7-9 | a skyscraper, going worldwide, governments, Crane's final offer to merge (yes ends: `crane`) | 17-20 | `boss_4` Crane's merger offer |
| 5 | The Reactor | Year 10 | building the full Lantern on Observatory Hill, finding the Ember, the finale | 21-24 | the final sequence (below) |

### The finale (era 5)

`final_open`: give the Lantern's power to everyone (`set: 'open'`) or keep the keys (`set: 'keep'`).
`final_lamp` (only if the player has 20+ pages): light the lamp in the garage window (`set: 'lamp'`) or not.
`final_switch`: "Switch it on" ends the run: Tech under 35 → `meltdown`; lamp and all 24 pages → `return`;
open → `dawn`; otherwise → `king`. Its other answer, "Walk away", → `walkaway`.

## Endings

Meter endings: `cash0` Bankrupt, `cash100` Swallowed Whole, `team0` Empty Desks, `team100` Mutiny of Friends,
`tech0` Held Together With Tape, `tech100` Stolen Genius, `hype0` Forgotten, `hype100` The Bubble Pops,
`backers0` Loans Called In, `backers100` The Board Takes Over, `planet0` Shut Down, `planet100` The People's Choice.
Story endings: `soldEarly` Sold Early, `crane` Crane's Heir, `meltdown` Meltdown, `king` The Lantern King,
`dawn` Dawn for Everyone, `walkaway` The Long Walk Home, `return` Nell Comes Home (the true ending).

## How a card is written (the data format)

```js
CARDS.push(
{ id: 'g_glow_first', era: 0, who: 'sol',
  text: "My truck's lights died again in the blackout. If your little lamp works, I'll buy ten.",
  yes: { label: 'Sell her ten', fx: { cash: 8, hype: 4, tech: -2 } },
  no:  { label: 'Not ready yet', fx: { hype: -3, tech: 4 } } },
);
```

- `id`: unique, prefixed by era: `g_` garage, `s_` shopfront, `f_` factory, `c_` campus, `t_` tower, `r_` reactor.
- `era`: 0-5, or `[from, to]` for a card that can turn up in several eras.
- `who`: a character id. `text`: what they say, at most 170 characters, no name in front (the game shows it).
- `yes` and `no`: the two answers. `label` at most 22 characters. `fx` moves the meters: `cash`, `team`, `tech`,
  `hype`, `backers`, `planet`. Write sizes for era 0: small 3-5, medium 6-10, big 12-18. The game multiplies them
  for later eras, so write every era at those sizes. Almost every answer should cost something somewhere: no free wins.
  Both answers should be tempting.

Optional, on an answer:
- `call: 'id'`: brings that follow-up card back 3-10 decisions later (the two-visit stories).
- `set: 'flag'` (or an array): sets a story flag for later cards and endings.
- `page: n`: gives Lantern Notebook page n (only the era's own page numbers).
- `next: 'id'`: that card comes straight after (crisis chains).
- `end: 'endingId'`: ends the run (boss and finale cards only).
- `note: 'text'`: a short line shown after the choice (what happened), at most 90 characters.

Optional, on a card:
- `need: (f, m) => ...`: only appears when true; `f` is the story flags, `m` the meters (`m.cash` ...).
- `once: true`: at most once per run. Story and lore cards should be `once`.
- `w: 2`: more likely (default 1). `crisis: true`: a red emergency card. `boss: true`: the era's boss.
- `back: true`: a follow-up; only appears when an answer `call`s it.
- `res`: for a follow-up that reports what happened, instead of yes/no:
  `res: { on: 'tech', base: .5, win: { text, fx, page, set }, lose: { text, fx, set } }`. The chance is
  `base + (meter - 50) / 100`. The game shows the win or lose text with one Continue button.
- `gamble: true`: the yes answer is a coin flip: give `yes: { label, win: { fx, note }, lose: { fx, note } }`.

A boss card (`id: 'boss_N'`, `boss: true`): both answers move you into the next era (the game does that), unless an
answer has `end`.
