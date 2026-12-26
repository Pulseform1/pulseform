# Vesper, the moth thief

Original character. `vesper.py` sculpts the body, `rig.py` holds the skeleton and skinning, `motion.js` the moves, springs and cape cloth, `viewer.js` the drawing.

- Build: `PY=<python with numpy, scipy, scikit-image, fast-simplification> ./build.sh` (`./build.sh view` skips the sculpting). Output goes to `/tmp/vesper`.
- Pose sheet: `node shot.cjs vesper.html out.jpg run:1.0 leap:.8:far`. Showreel frames: `node reel.cjs`. Rigged file with baked moves: `node glb.cjs vesper.html vesper.glb`.
- Moves are key poses in `MOVES` (`motion.js`). `Rg`/`Lg` let a hand hold the edge of the cape.

## The summons

- `queen.py` sculpts the Lantern Queen (rigid pieces on joints, about 87,000 triangles). `summon.js` holds her poses, the dark stage, the effects, the padlock and the film camera. Vesper's side of each summon is `MOVES.summon` and `MOVES.eclipse` in `motion.js`.
- Everything in `summon.js` is worked out from the time since the move began, so changing a number in `SHOW` is enough to retime a beat.
- Stills: `node film.cjs vesper.html out.jpg summon 2.6 3.5 5.3`. Frames for a video: `FR=dir PART=0 PARTS=1 node film.cjs vesper.html x eclipse`.
- The `.glb` has the queen and both summons, but not the fire, light, moon or padlock: those are drawn by the viewer.

### Attacks

Physical: `summon` (Moon Scythe), `fists`, `rush`. Elemental: `fire`, `ice`, `bolt`, `gale`, `eclipse`. The quick ones are made with `quick(el, length, break time, extras, poses)`; `el` picks the effects in `strike()` and the colours in `PAL`. To add an element: a `PAL` row, a `quick(...)` entry, its effect in `strikes()`/`strike()`, and Vesper's own `MOVES` entry with `g: 'Elemental'`.
