# Fake Exhibit: hub entry (add to the games list in public/index.html when the game goes live)

Built with `python3 tools/build-games.py fake-exhibit`. Pictures and trailer: `tools/fake-exhibit-media.cjs` (see its first lines).
Online play uses the shared rooms (`/api/room/CODE`, up to 8), so no server change is needed.

```js
  {
    id: 'fake-exhibit',
    title: 'Fake Exhibit',
    category: 'Action',
    kind: 'Party · Build a disguise, hide in a museum · Online up to 8',
    tags: ['Hide and seek', 'Online', 'Building', '3D', 'Funny'],
    badge: 'NEW',
    file: 'games/fake-exhibit.html',
    cover: 'media/fake-exhibit-cover.jpg',
    video: 'media/fake-exhibit-trailer.mp4',
    shots: ['media/fake-exhibit-shot1.jpg', 'media/fake-exhibit-shot2.jpg'],
    aspect: 16 / 9,
    pitch: 'Build a silly sculpture, hide inside it, and fool the museum guards.',
    blurb: 'The museum closes in two minutes, and some of the exhibits are breathing. Fakes get a workshop, a heap of odd shapes and 75 seconds to build something that looks like it belongs. Then the lights go out, and you shuffle about inside it, pocketing gold treasures whenever no guard is looking. Stand still too long and you get the giggles. Guards study the museum first and take photos, then hunt with a torch, a whistle and only so many guesses. The museum is different every round, everyone votes for the best fake, and the guards change. Play online with friends, or on your own with bots and choose to be a fake, a guard or both.',
    how: [
      'Fakes: pick a shape, then tap where it should stick. Match a wing\'s style to blend in.',
      'Move with WASD or the left thumb. Stand by a gold treasure to pocket it.',
      'Freeze when a guard can see you. Hold Space when the whistle blows, or you will sneeze.',
      'Guards: F takes a photo while the lights are on, and blows the whistle in the hunt.',
      'Click (or press Fake!) to point out an exhibit. Wrong guesses run out.'
    ]
  },
```

Not live until the owner says "deploy".
