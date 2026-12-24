# Lost Luggage: hub entry (add to the games list in public/index.html when the game goes live)

Built with `python3 tools/build-games.py lost-luggage`. Design: `plans/lost-luggage-master-prompt.md` (gives the story away).
Pictures and trailer: `node tools/lost-luggage-media.cjs cover | shots | trailer`. Case checks: `node tools/lost-luggage-check.cjs`.
Solo, no server needed. Never show the last case in pictures: it gives the ending away.

```js
  {
    id: 'lost-luggage',
    title: 'Lost Luggage',
    category: 'Puzzle',
    kind: 'Detective · Ten nights at an airport lost and found',
    tags: ['Detective', 'Story', 'Mystery', '2D', 'Solo'],
    badge: 'NEW',
    file: 'games/lost-luggage.html',
    cover: 'media/lost-luggage-cover.jpg',
    video: 'media/lost-luggage-trailer.mp4',
    shots: ['media/lost-luggage-shot1.jpg', 'media/lost-luggage-shot2.jpg'],
    aspect: 16 / 9,
    pitch: 'Open the bags, catch the lies, and find out who is losing them on purpose.',
    blurb: 'You are the new night clerk at Desk 9, the lost and found of an airport where everybody changes planes and nobody stays. Every bag is telling the truth. Not every passenger is. Look closely at what is inside, listen to what people say, and tie together the two things that do not fit. Slide through a bag with the scanner, keep the baggage belts moving, and sneak past the guard into the rooms behind the walls. On your first night a locked grey suitcase comes round with your desk number on it. Ten nights, nineteen cases, one big secret, and then endless new bags.',
    how: [
      'Tap a thing to look at it properly. Everything people say is kept on a slip.',
      'Pick a thing or a slip, then tap what it fits with or clashes with. With a mouse you can drag.',
      'Four wrong guesses and people run out of patience. Ring Pip if you want a hint.',
      'Decide who gets the bag, and say what proves it.',
      'Back rooms: arrow keys or A and D to walk, E to look, take or hide. Stay out of the guard\'s light.'
    ]
  },
```

Off the site for now (taken down 2026-12-24, last pin LLV d2edf9de). To bring it back, follow the LOST LUGGAGE OFF notes in tools/deploy-live/build.sh.
