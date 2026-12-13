# Blastfield: hub entry (add to the games list in public/index.html when the game goes live)

Media made by `node tools/blastfield-media.cjs`: `public/media/blastfield-cover.jpg`, `-shot1.jpg`, `-shot2.jpg`.
The trailer is made by `node tools/blastfield-trailer.cjs`. The live entry is `tools/deploy-live/bf-entry.txt`.

```js
  {
    id: 'blastfield',
    title: 'Blastfield',
    category: 'Action',
    kind: 'Action · Blow up a town built of blocks',
    tags: ['3D', 'Destruction', 'Vehicles', 'Sandbox', 'Co-op', 'Versus'],
    badge: 'NEW',
    file: 'games/blastfield.html',
    cover: 'media/blastfield-cover.jpg',
    shots: ['media/blastfield-shot1.jpg', 'media/blastfield-shot2.jpg'],
    aspect: 16 / 9,
    pitch: 'Every wall breaks. Tanks, jets, lasers, friends.',
    blurb: 'A whole harbour town built of little blocks, and all of it comes apart. Shoot the supports out from under a tower and watch it tip, crush and bury the street. Drive a tank through a house, fly a jet and drop bombs, cut a bridge in half with a beam. Missions, a daily run, and rooms for up to four friends.',
    how: [
      'WASD moves, the mouse aims, click fires. Number keys or the wheel change weapon.',
      'Space jumps, and held in the air it fires your jetpack. E gets in and out of vehicles.',
      'In a vehicle: click is the main gun, right click the second. Jets drop bombs with Space.',
      'Take out what holds a building up and the rest falls. Fuel tanks set each other off.',
      'Wrecking things earns cash. Spend it in the Armory on new weapons and upgrades.',
      'PLAY ONLINE: make a room, share the 4-letter code. Free Play, Wreck Race, Co-op missions, Base Battle.'
    ]
  },
```

To deploy: add a `BF=<commit>` pin and `games/blastfield.html` plus the three media files to `tools/deploy-live/build.sh`,
add the entry above, then follow `tools/deploy-live/README.md`.
