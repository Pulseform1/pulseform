# Vesper, the moth thief

Original character. `vesper.py` sculpts the body, `rig.py` holds the skeleton and skinning, `motion.js` the moves, springs and cape cloth, `viewer.js` the drawing.

- Build: `PY=<python with numpy, scipy, scikit-image, fast-simplification> ./build.sh` (`./build.sh view` skips the sculpting). Output goes to `/tmp/vesper`.
- Pose sheet: `node shot.cjs vesper.html out.jpg run:1.0 leap:.8:far`. Showreel frames: `node reel.cjs`. Rigged file with baked moves: `node glb.cjs vesper.html vesper.glb`.
- Moves are key poses in `MOVES` (`motion.js`). `Rg`/`Lg` let a hand hold the edge of the cape.
