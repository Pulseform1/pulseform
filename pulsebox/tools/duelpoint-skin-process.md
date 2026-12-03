# Duelpoint: how a Mythic or Paragon skin is made

The owner's standard (Nov 30, 2026). Every Mythic and Paragon line is built this way, and nothing goes in game until
every check below passes and the owner has seen the pictures.

## 1. Theme first
Write down, before any modelling:
- a name, three adjectives, the mood;
- three or four materials that contrast (for example matte ceramic, mirror metal, wet enamel, light, glass);
- one signature piece (a core, a crown, fins...) and the "wow" moment (when it lights up, unfolds, fires);
- who in the world would carry it.
Everything on the gun must belong to that theme. Designs are original: nothing taken from another game.

## 2. A body of its own
The skin is a new gun, not a painted one: its own receiver shape, handguard or sleeve, stock, grip, magazine cover,
muzzle and sight housing, fitted to every weapon by measuring that weapon first (`77-forms.js`, `77-forms2.js`).
The outline must change a lot, not just the paint (the owner, Nov 30: "break the outline, go wild"). Each line finds its
own way to do it: blades or keels hung under the barrel, fangs or prongs round the muzzle, fins off the flanks, a stock
split open or reshaped, grips and magazines cut to a new shape, with windows and points. Compare it side by side with
the plain gun (the checker's `compare` sheet): if the outline still reads as the plain gun, it is not done.
The body itself must be the line's own too, not only the add-ons (the owner, Nov 30: two lines looked the same under
their colours): the barrel sleeve's profile (stepped, twisted, faceted, square...), the grip and the magazine each get a
shape no other line uses. Put each new line beside the others before sending it: if two match with the colour taken
away, change one. A drum magazine keeps reading as a drum (rim, spokes, hub), never one flat panel.
Rules that keep it fair (no skin may help or hurt):
- it may stand out past the plain weapon, within limits: at most 12% (or 60 mm) longer, 45% taller, 40 mm wider;
- nothing more than 30 mm in front of the muzzle, and only off to the sides or below, never across the bore;
- the sight at exactly the original height, nothing in the line you aim along, nothing over a rail or sight;
- the muzzle tip on the original's muzzle point (tracers and the flash come out of the same spot);
- moving parts stay moving parts: the magazine, slide, bolt, pump and break-open barrels keep their own covers.

## 3. Motion
- Equip: inside the weapon's own draw time. The skin's pieces wake up (unfold, light, spin up), back to front.
- Reload: inside the weapon's own reload time, on its beats: the glow drains while the magazine is out and comes back
  with a wave of light when it seats.
- Final kill: the kill that ends a round plays the line's finisher (1.2 to 1.6 s, never blocking the view). Every other
  kill plays the line's normal kill effect.

## 4. Light enough for a Chromebook
Per weapon, measured by the checker: at most 40 meshes after merging (each is a draw call), 25,000 triangles, 28 materials (the weapon's own parts included). No extra
full-screen passes. On fast graphics (cheap laptops, phones) the simple lighting is used and effects are halved.

## 5. The checks (`node tools/duelpoint-skin-qa.mjs <line>`)
Automatic, on every weapon:
- **Floating parts**: every piece must touch the gun (1.5 mm). A fin or ring hanging in the air fails.
- **Disconnected barrel**: along the barrel, a short dip (under 15 mm) between two thicker parts looks like a gap
  and fails (a groove under 3 mm is a panel line). A long bare barrel is a design choice and passes.
- **Barrel line and muzzle**: round parts centred on the bore, the muzzle face within 4 mm of the original's, and nothing
  reaching more than 30 mm past it.
- **Sight, rails, bore**: nothing in the aim line, over a fitting, or across the bore (the older audit).
- **Size and budget**: length, height, width, meshes, triangles, materials against the limits above.
Then the pictures, which a person looks at (rendered in the full look; add `q=low` for the fast look):
- before and after: the plain gun beside the skin, same angle;
- every side (right, left, top, under, front, back, three-quarters, down the sights);
- close-ups of the spots that go wrong: the muzzle joint, the sight mount, where the stock meets the receiver, the
  grip and trigger, the magazine seam, and the roots of anything that sticks out (fins, blades, rings);
- metals must read as their colour from the side (a mirror metal can look black: give it some colour of its own);
- equip and reload frames, and the finisher.

## 6. Owner review
Send the sheets. Only after the owner's OK does the line go in the game, and only "deploy" puts it live.
