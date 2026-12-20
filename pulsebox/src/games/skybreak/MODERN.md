# SKYBREAK — modern-day direction (December 2026 rework)

The owner's new brief: **modern-day, semi-realistic aviation with accessible arcade flight.** Not futuristic, not sci-fi,
not WWII. Read this together with CONTRACT.md (all its rules still apply). Where they disagree, this file wins.

## What goes away
- Energy shields (bubble, shield bar, shield regen, shield sounds, "Shields down" voice). Aircraft have hull/damage only.
- Energy weapons and plasma: "blaster" becomes a **cannon** (short yellow-white tracer streaks), "darts" become **missiles**
  (white smoke trail, motor flame). Internal names (`darts`, `gun`) may stay in code; every word the player sees changes.
- Neon designs, glowing sci-fi colours, nebula/rainbow/plasma cosmetics, sci-fi fonts (Orbitron), "energy", "plasma", "holo".
- WWII maps (blitz city, carrier task force of battleships, steam trains, pillboxes...). The new maps are modern.
- Real product names in the player-facing text ("Inspired by the F-16"). Aircraft get original names and describe their
  **category** ("a single-engine multirole fighter with a bubble canopy"), never a real model or manufacturer.

## Aircraft (owner: aircraft — 05-data JETS/cosmetics section, 15-jets lines before the cockpit, 30-fx)
At least 26 aircraft, original names, covering every category, each with its own look, engine sound kind, handling and price:

| cat id | category | min |
|---|---|---|
| `fighter` | Modern fighter jets | 4 |
| `stealth` | Triangular / faceted stealth aircraft (incl. a flying-wing triangle) | 3 |
| `vector` | Thrust-vectoring jets (nozzles visibly swivel) | 2 |
| `vtol` | Vertical takeoff and landing (can hover) | 2 |
| `supersonic` | Supersonic interceptors / dash aircraft | 2 |
| `classic` | Classic jets (1950s–80s) | 3 |
| `aerobatic` | Aerobatic aircraft (propeller monoplane, biplane, small aerobatic jet) | 3 |
| `airliner` | Commercial passenger planes (regional jet, narrow-body, wide-body) | 3 |
| `cargo` | Cargo planes (high-wing turboprop, big jet freighter) | 2 |
| `experimental` | Experimental (forward-swept wing, tiltrotor that can hover, rocket-assisted research plane) | 2 |

Every `JETS` entry keeps `id name cls price lvl desc st look` and adds:
- `cat` (table above), `eng`: `'ab'` afterburning jet · `'jet'` jet without afterburner · `'fan'` high-bypass airliner/freighter turbofans · `'prop'` piston propeller · `'turboprop'` · `'rocket'`.
- `hover: true` if it can hover / take off vertically (VTOL, tiltrotor). `tv: true` if it has thrust vectoring.
- `armed: true` for military types that may fire the cannon/missiles. Airliners, cargo, aerobatic: not armed.
- `heavy: true` for airliners and freighters (slow roll, long takeoff run, gentle pitch).
- `st` = `{ spd, acc, turn, roll, hp, bst, gun, dart }` 1-10 (`gun`/`dart` 0 when unarmed). `sh` is gone.
- Keep the existing ids `j0`… so saves keep working (rename/re-theme them); add new ids after them. `JETS[0]` stays the free starter.
- `DRONES` (new, not purchasable): 3 fictional unmanned target aircraft (`d0` small target drone, `d1` fast jet drone, `d2` large
  flying-wing drone) built with the same `makeJet(id)`; `JETBY` must contain them too. No cockpit, no pilot.

`makeJet` additions: `userData.gearY` (metres from the model origin down to the wheel bottoms, gear down), `userData.setFx(s)` also takes
`s.gear` 0..1 (landing gear retract/extend animation), `s.hover` 0..1 (VTOL nozzles / tiltrotor nacelles rotate down), `s.vec` −1..1
(thrust-vector nozzle pitch), `s.spd` (m/s, for vapour), `s.g` (load factor, for wing vapour), `s.ground` bool. Propellers spin with `thr`.

Thrusters must be the showpiece: layered orange→blue afterburner with shock diamonds that lengthen with throttle/boost, a softer
blue core at idle, animated directional exhaust (follows nozzle vectoring), heat-distortion shimmer behind engines (a cheap
screen-space-like ripple or refracting sprite is fine), thick white contrails at altitude, wing vapour cones/sheets under high G
and near transonic speed, a vapour ring "boom" when boosting through high speed, airliner high-bypass exhaust (no flame) and prop
aircraft without flames (airshow smoke instead). Respect `G.q` particle caps.

Cosmetics: keep ids, re-theme content. Paints = real-world style liveries (camo schemes, air-force grey, airshow team stripes,
airline liveries, chrome/polished metal, gold...). Engine colours = realistic afterburner tints only. Trails = contrail + coloured
airshow smoke. Effects = wingtip vortices, airshow smoke burst, vapour cone, sparkling flares... nothing neon or magical.

## World (owner: world — 05-data MAPS/TIMES/WEATHERS, 12-world)
Replace the six WWII maps with at least six modern maps (keep the field names in `MAPS`; new ids are fine). Together they must show:
realistic airports and runways (markings, taxiways, terminals, control tower, aircraft hangars, apron with parked airliners),
mountain ranges, ocean + islands, a modern city (glass towers, highways, a big bridge, harbour), desert landscapes (canyons, mesas),
snow-covered mountains, dynamic clouds + thunderstorms (lightning), day/dawn/dusk/night (runway edge + approach lights, city lights).
Every map has at least one airport or airstrip. Low-poly, procedural, merged/instanced, no texture over 512².

`WORLD` additions:
- `runways: [{ id, name, p: Vector3 (centre, on the surface), yaw (radians; flying along the runway = heading yaw, same convention as spawns),
  len, w }]` — at least 1 per map (big airports 2). Surface perfectly flat (`groundY` exact on it). Lit at night.
- `pads: [{ p, r }]` — flat helipads / clear landing spots (≥3), used by VTOL landings and rescues.
- `rescues: [{ p, kind: 'hiker'|'boat'|'village'|'ship', r }]` — at least 5 places to fly to and land at (flat ground near them,
  or a pad), spread around the map, some hard to reach (valleys, peaks, islands).
- `hangars: [{ p, yaw }]` — at least one parking spot on an apron in front of a hangar, on the ground, facing the taxiway (ground starts).
- Keep `spawns`, `zones`, `raceGates`, `courseGates`; gates must not cut through terrain.

## Gameplay (owner: game — 05-data MODES/DIFFS/PERSONAS/jetSpec, 07-meta, 18-input, 20-flight, 25-combat, 35-ai, 40-modes, 45-net, 60-ui, 65-hud, 99-main, style.css, shell.html)
- No shields anywhere. `jetSpec` drops `sh`. Damage only for drones / online combat.
- Ground physics: aircraft can sit on the ground, taxi, take off from runways and the hangar apron, retract/extend gear (auto + key G),
  brakes, and land on runways/pads/flat ground. Touchdown too hard, gear up or too steep = crash (sparks, smoke, pieces — no pilots).
- Hover: `hover` aircraft get a hover mode (key H / a touch button): nozzles down, throttle = lift, stick moves it gently; vertical takeoff/landing.
- Thrust vectoring (`tv`): faster pitch at low speed, can hold high angle of attack.
- Heavy aircraft: gentle rates, longer takeoff run. Prop/aerobatic: very high roll rate, low top speed.
- Modes: Free Flight (start in the air or on a runway), **Drone Challenge** (offline opponents are fictional unmanned drones from `DRONES`;
  non-graphic: they break into sparks/smoke/parts), Racing, Obstacle Course, **Stunt Competition** (loops, rolls, knife-edge, inverted,
  low passes, under bridges, gate threading → combo score), **Rescue Missions** (fly to `WORLD.rescues`, land nearby, pick up, return to a
  runway/pad), **Landing Challenge** (approach + land on a runway; score touchdown sink rate, speed, centreline, touchdown zone;
  variants with crosswind, night, storm). Online rooms may keep players-vs-players air combat as a practice mode with cannon + missiles.
  Unarmed aircraft cannot enter armed modes (UI says why).
- UI: modern aviation look (no neon cyan glow, no Orbitron). Wording: aircraft, not jets; cannon, missiles; no shields.

## Cockpit + sound (owner: cockpit/audio — 15-jets from `JT_HUD_FS` to the end, 50-audio)
- `makeCockpit(cockpitId, jetId)`: a realistic glass cockpit — primary flight display (attitude, speed tape, altitude tape, heading),
  multi-function display with a moving map / radar, engine gauges, gear lights, warning panel; head-up display symbology in green.
  Airliners and cargo get a two-pilot airliner flight deck look; props get a simpler round-gauge panel. `updateCockpit(ck, s)` adds
  `s.gear`, `s.vs` (vertical speed m/s), `s.aoa`, `s.flaps`, `s.hover`; drop the shield readout.
- `engineSet(o)` adds `o.kind` (= jet `eng`) and `o.hover`: distinct engine sounds per kind (afterburner roar + crackle, airliner fan
  whine, turboprop drone, piston buzz, rocket hiss). Cannon (fast rattle) and missile launch replace blaster/dart sounds. Remove
  shield sounds/voice lines; add gear, touchdown chirp, "Gear down", "Sink rate", "Too low" style callouts (fictional voice).
