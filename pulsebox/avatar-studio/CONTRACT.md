# Avatar Studio asset contract

Pulseform Avatar Studio is a closed avatar system: every option is a predefined asset in this folder, drawn as
procedural SVG. No uploads, no free drawing, no free text, no free colour pickers (approved palettes only).

Build: `node pulsebox/tools/build-avatar-studio.mjs [--out path]` joins `src/NN-*.js` in order into one page
(top-level names are shared between files) and syntax-checks it. Open the page with `?gallery=<category>` to see
every asset of a category on a sample avatar:

    ?gallery=hair&view=head&tile=220          views: full | head | face | torso | legs | pfp
    ?gallery=hair&view=head&cut=128           hair as if under a hat whose brim line is y 128
    ?gallery=hat&view=head&hair=afro          hats over a given hairstyle
    ?gallery=top&view=torso   ?gallery=acc   ?gallery=bg   ?gallery=frame&shape=square
    ?gallery=random&n=24&seed=5               random full avatars

## Coordinates (400 x 600 box, centre line x = 200), see `src/20-body.js` `G`

- Cranium: top y 86, half width at the temples 84 (points (200,86) (262,102) (284,146), mirrored). All 10 face
  shapes keep this; only cheeks, jaw and chin change (chin y 258..280). Hair and hats are drawn to the cranium.
- Eyes y 186 at x 160 / 240; brows y ~156; nose y 214; mouth y 240; ears centred (112 / 288, 196).
- Neck x 176..224 from the chin to y 300. Shoulders y ~304; shoulder joints (124 / 276, 312).
- Arms: `G.armL` = `M124 312Q104 372 106 436`, `G.armR` mirrored, width 28 (outline adds 7). Hands at (104 / 296, 450).
- Torso: `G.torso` (sides x ~122..278, from y 292 down to 460). Waist y 440.
- Legs: `G.legL` = `M172 446L170 566`, `G.legR` = `M228 446L230 566`, width 44. Ankles y 566, soles y ~590.
- Profile picture crop: square (55, 38, 290, 290): head and shoulders. Keep hats inside y >= 14.

## Head and body scaling (config v2)

The head and the body are drawn in these fixed coordinates and then scaled per avatar. The body is three layers:
upper (torso, arms, tops, hands, neck/wrist/back items; width 1.0-1.38 by build, length by height, pivot y 300),
lower (legs and bottoms; scaled from the hips at y 446, legs 1.22-1.62 long) and feet (shoes, moved to the ankles,
never stretched), the head by proportion (Cartoon 1.0, Balanced 0.85,
Mature 0.74, pivot (200, 300), raised a little so the neck shows). Head layers: hair, hats, hoods (`top.back`),
ears, face, facial hair, and accessories in the eyes / face / ear / float slots. Body layers: clothes, hands,
backpacks, neck and wrist items. Pets stand unscaled beside the feet. Draw everything in the fixed coordinates
above; never assume the head's on-screen size.

## Drawing style (keep it consistent)

- Clean outlines: `P(d, fill)` draws a filled path with an outline in `ink(fill)` (a deep version of the fill), width
  3.5. Use `limb(d, fill, width)` for sleeves, legs, straps (a stroked path with an outline). `L(d, colour, w)` for
  lines and seams. `E / C` ellipses and circles. `smooth(points)` makes a smooth closed path through points.
- Light comes from the top left: shade the right side and undersides with `shade(c, -.2)` (darker, slightly
  purple), add soft highlights top-left with `shade(c, .25)` or white at low opacity. Subtle, not glossy.
- Slightly exaggerated, rounded proportions. Smooth curves, no jagged polygons unless the item is pixel-themed.
- Everything school-friendly and original: no brand logos, no real teams, no real or historical people, no
  weapons, no tobacco or drugs, no gang colours or signs, no military or extremist uniforms or insignia, no
  armbands, no skulls with crossbones, no slogans or words (the only text allowed: jersey numbers from the approved
  list, and the Pulseform mark). Nothing revealing. Inclusive: religious and cultural head coverings are fine as
  respectful options, never jokes.
- Pulseform's own mark (for merch): a rounded lime (#c6ff3d) square tilted -6 degrees with the dark glyph
  `M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z` in a 24-unit box. Brand colours: lime #c6ff3d, pink #ff2e88, cyan #29e0ff,
  dark #0a0c12.

## Asset items (`addAsset(category, item)`, see `src/10-catalog.js`)

    { id, name, group, colors: ['Main', 'Accent'] (0-2 slot labels), pal: 'cloth' | 'hair' | 'metal' | 'bg',
      def: { c1, c2, pat }, unlock: { kind, label }, season: 'christmas' | 'halloween' | 'summer' | 'school',
      slot (accessories), tags, draw(ctx) }

Default colours must come from the item's palette (`PAL` in 10-catalog.js). Items with `unlock` or `season` are
locked until earned; most items should be free. Unlock kinds: play, achievement, discover, season, milestone,
challenge; label says how to earn it ("Play 10 different games").

`ctx`: `c1`, `c2` (the item's chosen colours), `fill` (c1, or a pattern paint for tops and bottoms), `def(str)` adds
SVG defs (gradients, clipPaths; prefix every id with `ctx.uid` plus something unique), `skin`, `hair`, `hat`, `top`
(the items worn), `hairTop` / `hairWide` (hair extent, for hats), `cut` (hat brim y, for hair), `cfg`.

Layers each category returns (see `src/70-render.js`):

- hair `{ back, front }`. back is behind the head and body (long hair, buns, ponytails); front is drawn over the
  forehead and face. Set `top` (highest y the hair reaches) and `wide` (half width) on the item: hats and
  headphones use them. Under a hat with `cut`, the renderer hides the hair above y = cut, so hair must still look
  right below the brim (sides, back, long lengths). `hatClip: false` for bald / buzz styles.
- hat `{ back, front }` plus `cut` (brim y) when it covers the top of the head. No cut: it sits on the hair
  (headbands, headphones, crowns, party hats); then use `ctx.hairTop` / `ctx.hairWide` to fit over big hair.
- top `{ back, body }` (back = hood behind the head), bottom `{ body }`, shoes `{ body }`. Tops cover the torso
  and the arms down to their sleeve length; hands are drawn on top afterwards. Patterns: `addPattern(id, name,
  (pid, c1, c2) => '<pattern id="'+pid+'" ...>')`; a top or bottom lists the patterns it accepts in `pats`.
- acc `{ back, body, face, front, float }` and a `slot`: eyes (glasses, front), face (stickers, face), ear
  (earrings, face), neck (necklaces, scarves, bow ties, body), wrist (watches, wristbands, body), back
  (backpacks, back + straps in body), pet (small pets beside the legs, float), float (floating stars etc, float).
- bg `draw(ctx, x, y, w, h)` -> SVG filling that box (used at any size: keep it recognisable at 32 px).
- frame `draw(ctx, shape, S)` -> SVG overlay for an S x S picture, shape 'circle' or 'square' (square corner
  radius S * 0.14). Optional animation: put `class="av-anim av-<name>"` on an element when `ctx.anim` is true and
  define `@keyframes` + `.av-<name>` in `scenes.css`; reduced motion turns `.av-anim` off.
