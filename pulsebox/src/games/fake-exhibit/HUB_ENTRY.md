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
    pitch: 'Hide your tell, stay still, and fool the museum guards.',
    blurb: 'The museum closes in two minutes, and some of the exhibits are breathing. Every fake has a tell it can never take off: an eyeball, a toe, an ear, a nose or a finger, stuck to the rim of its stand. Build a silly sculpture around it, paint it, and make it look like it belongs. Then pick a spot in the dark and stay perfectly still, because now and then your tell blinks, wiggles or sniffs. Guards walk the halls with a torch and only so many guesses, and they catch a fake only by pointing right at its tell. With friends online you all meet in the lobby first: whoever stands in the gold circle in the middle hunts. Or play on your own with bots.',
    how: [
      'Fakes: your tell is stuck to your stand. Paint it and build around it, but you can never cover it.',
      'Pick a spot while the lights are out, then stay still. Moving shows your feet.',
      'Your tell twitches now and then, and the guard\'s whistle makes every tell nearby twitch at once.',
      'Guards: point right at a fake\'s tell and press Fake! (or E). Pointing anywhere else costs a guess.',
      'Online: walk around the lobby. Stand in the gold circle in the middle to be a guard.'
    ]
  },
```

Live since 2026-12-24 (pin FEV). Tells, stay-still hunt and lobby live since 2026-12-24 (FEV 18093fbd).
