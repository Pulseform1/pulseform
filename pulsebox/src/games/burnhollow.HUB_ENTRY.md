# Burnhollow: hub entry (add to the games list in public/index.html when the game goes live)

Media made by `node tools/burnhollow-media.cjs`: `public/media/burnhollow-cover.jpg`, `-shot1.jpg`, `-shot2.jpg`.
Trailer: `node tools/burnhollow-trailer.cjs` -> `public/media/burnhollow-trailer.mp4`.
Browser check: `node tools/burnhollow-check.cjs`.

```js
  {
    id: 'burnhollow',
    title: 'Burnhollow',
    category: 'Action',
    kind: 'Action · Burn a giant log with a growing flamethrower',
    tags: ['Pixel', 'Fire', 'Upgrades', 'Idle', 'Sandbox'],
    badge: 'NEW',
    file: 'games/burnhollow.html',
    cover: 'media/burnhollow-cover.jpg',
    video: 'media/burnhollow-trailer.mp4',
    shots: ['media/burnhollow-shot1.jpg', 'media/burnhollow-shot2.jpg'],
    aspect: 16 / 9,
    pitch: 'One tiny guy. One giant log. Burn all of it.',
    blurb: 'You float in the only cave inside an enormous log, holding a lighter taped to a stick. The fire pours out like burning liquid, splashes on the wood, runs along it and climbs. Burnt wood drops cinders, cinders buy upgrades that never run out, and the flamethrower grows into something ridiculous. Then rebirth into a tougher log with a new flame colour.',
    how: [
      'WASD or arrows float. Aim with the mouse, hold click to burn. F keeps the fire on.',
      'On a phone: left thumb floats, right thumb aims and burns.',
      'E opens upgrades. Every few upgrades the flamethrower changes shape.',
      'Amber sap pockets burst. Gold heartwood pays big. Tougher wood lies further out.',
      'REBIRTH when the bar is full: a tougher, richer log and Cores that boost everything.'
    ]
  },
```
