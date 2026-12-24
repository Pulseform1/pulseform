# Hearthwake: hub entry (add to the games list in public/index.html when the game goes live)

Built with `python3 tools/build-games.py hearthwake`. Pictures: `node tools/hearthwake-media.cjs cover|shots`, trailer:
`node tools/hearthwake-trailer.cjs 0..4 <folder>` and then `join <folder>` (both read `THREE_JS` and `FONTS` from the environment).
Media: `public/media/hearthwake-cover.jpg`, `-shot1.jpg`, `-shot2.jpg`, `-trailer.mp4`.

```js
  {
    id: 'hearthwake',
    title: 'Hearthwake',
    category: 'Strategy',
    kind: 'Strategy · Build a people, light the world',
    tags: ['3D', 'Turn-based', 'Strategy', 'City building', 'Solo'],
    badge: 'NEW',
    file: 'games/hearthwake.html',
    cover: 'media/hearthwake-cover.jpg',
    shots: ['media/hearthwake-shot1.jpg', 'media/hearthwake-shot2.jpg'],
    aspect: 16 / 9,
    pitch: 'Found cities, meet rivals, survive the Long Night.',
    blurb: 'Lead a people out of the vaults and settle a world covered in living fog. Every family you place, every ward you build, stands on the map. Six leaders to befriend, trade with or fight. Four Ages, and each one ends in a Long Night, when beasts come for your lamps. Win with a great lens, with songs, by taking every First Flame, or by shining brightest at the end. A quick game takes about 25 minutes, and it saves every turn.',
    how: [
      'The big button at the bottom right always knows what to do next. Space presses it.',
      'When a city grows, click a glowing tile and choose what the new family does there.',
      'Build wards and wonders on the map. Where three parts of a town meet, a Plaza appears.',
      'Click a unit, then a blue tile to move or an orange one to strike. The odds are shown first.',
      'Save Ember before the Long Night. If it runs out, your lamps go dark.',
      'Drag or WASD to look around, wheel or pinch to zoom, Esc for the menu.'
    ]
  },
```

To deploy: give Hearthwake a pin in `tools/deploy-live/build.sh`, add `games/hearthwake.html` and the four media files there,
add the entry above, then follow `tools/deploy-live/README.md`. Off the site for now (taken down 2026-12-24, last pin HWV a9af7ed3). To bring it back, follow the HEARTHWAKE OFF notes in tools/deploy-live/build.sh and add its date, media pins and version replaces again (see that file before the commit that took it down).
