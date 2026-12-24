# Pulsebox Avatar Studio: Development Preview

An isolated test site for a new avatar creator and profile picture system. **It is not part of the live
Pulsebox site**: it is not in the hub, `build-worker.py` never packs it, and it talks to no Pulsebox service,
account or database. Everything it saves stays in the tester's browser (`localStorage`, keys `pfav-dev:*`).
Integration into the live site waits for the owner's explicit approval.

## Open it

- Build: `node pulsebox/tools/build-avatar-studio.mjs` -> `pulsebox/private-builds/avatar-studio.html`
  (one self-contained page, ~200 KB; open it straight from disk, no server needed). `private-builds/` is git-ignored.
- The owner's private test link is an Artifact made from that file (see the session notes); it is private by default.
- Asset galleries for checking art: add `?gallery=hair&view=head&tile=200` (see `CONTRACT.md`).

## What is in it

- **Studio**: live preview (full body, or the profile picture as a circle or square), zoom, before/after against
  the saved avatar, undo/redo (Ctrl+Z / Ctrl+Shift+Z), Randomize with per-category locks, Reset, Save. Desktop:
  preview beside the options; phones: preview above a compact menu.
- **Profile preview**: the avatar in an example nav bar, profile card, leaderboard (fictional players), lobby,
  achievement toast, every picture size, PNG downloads, and the same widgets in desktop and phone frames.
- **Dev panel**: unlock or remove cosmetics, take part in active seasonal events, reset, report your own avatar,
  check the validator against a tampered config; as a simulated admin: feature switch, seasonal collections,
  the report queue (dismiss, reset avatar, disable an asset), and per-asset disable switches for the whole site.

## Files

| file | what |
| --- | --- |
| `src/00-util.js` | colours, seeded random, SVG path helpers |
| `src/10-catalog.js` | asset registry, palettes, skin tones, unlock kinds, seasonal collections, patterns |
| `src/20-body.js` | body landmarks, face shapes, ears, head, neck, body, hands |
| `src/25-face.js` | eyes, brows, noses, mouths, expressions, details, freckles |
| `src/30-hair.js`, `40-clothes.js`, `50-hats.js`, `55-acc.js`, `60-scenes.js` | the asset packs |
| `src/70-render.js` | layering, the avatar SVG, the profile picture SVG, PNG export |
| `src/75-config.js` | the versioned config, migration, **validateConfig**, randomizer |
| `src/80-state.js` ... `90-app.js` | preview state, studio UI, profile preview, dev panel, page shell |
| `CONTRACT.md` | coordinates, drawing style and layer rules for anyone adding assets |

## Data

An avatar is a small JSON config (about 700 bytes) of approved asset ids and palette colours, versioned
(`v: 2`), stored separately from the rendered picture so it can always be edited and re-rendered:

    { v, skin, body: { build, height, prop },
      face: { shape, ears, eyes, eyeColor, eyeSize, eyeSpace, eyeTilt, brows, browColor, nose, noseSize, mouth, mouthSize, expr, detail, def, beard, beardColor, freckles },
      hair: { id, c1, c2 }, top / bottom: { id, c1, c2, pat }, shoes, hat, acc: { eyes, face, ear, neck, wrist, back, pet, float },
      bg: { id, c1, c2 }, frame: { id, c1, c2, anim } }

Ownership (`owned: ['hat:crown-jewel', ...]`) is a separate list. `migrateConfig` upgrades old versions;
`validateConfig` replaces anything unknown, disabled, locked or off-palette with a safe default, so adding new
options never breaks old avatars and removing one never leaves a broken picture.

## Safety by design

- Closed system: no uploads, no drawing, no free text anywhere on the avatar, no free colour picker. Every option
  is a predefined asset; colours come from approved palettes; jersey numbers come from a fixed list.
- The catalogue has no weapons, tobacco, drugs, gang or extremist imagery, uniforms, armbands, insignia, real
  brands, real people or historical figures, and no stand-alone small moustache styles (facial hair comes only as
  stubble, sideburns, chin strap, goatee and beards). No presets of any person.
- Skin tones, face shapes, features and hairstyles are all free, all treated the same, never ranked or rarer.
- Moderation is human: players report an avatar with a closed list of reasons; admins dismiss, reset the avatar,
  or disable an asset everywhere. Nothing is flagged automatically, and never for skin, features, hair, religion
  or culture. A preset system can still produce an accidental resemblance to someone; moderation targets clearly
  inappropriate content and intentional misuse.
- Admin tools are a separate role; in the preview the role switch is simulated, in production the server decides.

## Integration plan (only after approval)

1. Account data: add `avatar` (the config) and `avatarOwned` to the player profile, synced like `pbx-profile`.
2. Server: `PUT /api/avatar` runs **the same `validateConfig` and catalogue** on the server with the player's
   server-side ownership list and the global disabled list, rejecting anything else; the client is never trusted.
   Pictures are rendered from the validated config (SVG from the shared renderer, cached by a hash of config +
   catalogue version), never uploaded as images, so a client cannot put arbitrary pixels on a profile.
3. Display: one `<img src="/api/avatar/<user>.svg?v=<hash>">` helper used by the nav button, profile pages,
   leaderboards, lobbies, achievements and settings, so a change shows everywhere at once.
4. Unlocks: the server grants items (games played, achievements, discovered games, milestones, challenges,
   seasonal events) by writing to `avatarOwned`; no purchases, no random paid rewards, no new currency.
5. Admin routes (admin auth only): feature flag, disabled assets, seasonal collections, report queue, avatar
   resets, new-asset previews. Seasonal items a player unlocked stay owned after the event.

## Step-by-step creator and the Pulsebox home page (not live yet)

- `?wizard=1` (or **Step by step** in the preview header) opens the creator new players get: Boy or girl → Body
  (skin tone, height, body type, head size) → Clothes → Hair → Face → Extras → Finish. Boy or girl only picks a
  starting look; every option stays open to everyone and it is not saved in the avatar.
- `?site=1` runs the studio inside Pulsebox (same site, full-screen frame): no dev bar or dev pages, a close button,
  and the avatar kept under the `avatar` key (config + a small icon, about 13 KB), which the home page already
  copies to the player's account with their other saves. `OWNER_UIDS` in `src/80-state.js` lists the account(s)
  that own the all-black suit; it is empty until the owner's account id is added.
- `site/hub-avatar.py public/index.html` adds to the home page: a **Make your avatar** card for signed-in players
  with no avatar (it waits for their saves to arrive, so it never shows to someone who made one on another
  device; **Not now** hides it for the visit), the avatar on the account button, and **Edit avatar** in the
  profile box. Deploying means: run the patch in the live build, copy `private-builds/avatar-studio.html` to
  `public/avatar-studio.html` and add it to the worker's page list. `site/hubflow.cjs` tests the flow on a local copy.
