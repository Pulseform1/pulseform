# Let There Be Watts: notes

A long idle game (first release built Dec 25). The sun has overslept; you relight the world, place by place, until it wakes.

- **Files:** `src/idle/watts/` (10 data, 20 sums, 30/32 the nine paintings, 40 lighting, 50 machine pictures, 60 sound, 70 panel, 80 main), built by
  `node tools/build-watts.mjs`. It does not use the shared kit (that pauses when you look away; this must not).
- **The look:** each place is painted once, fully lit. The dark is the same painting under deep blue, and every lamp lets its colours back in.
- **Layers:** machines, lamps, ideas, fireflies (24), skills (3), blackout for sparks (18 upgrades), strange nights (6, three times each),
  dawn for sunbeams (10 upgrades), the ending, then carry on for ever.
- **Length:** `node tools/watts-sim.mjs casual 70` plays three 12-minute visits a day: about 23 to 33 days to wake the sun. `active` never leaves.
  If numbers change, run it with a few seeds. Rule of thumb: what a thing gives must grow slower than what it costs, or it runs away.
- **Saves:** key `pbx-let-there-be-watts`. The hub keeps the copy with the bigger `plays`, so `plays` follows progress. Score is "brightness", which only goes up.
- Tests used: every page and big moment on laptop and phone, a sped-up self-running soak, 4x slowed CPU, reload, broken save.
