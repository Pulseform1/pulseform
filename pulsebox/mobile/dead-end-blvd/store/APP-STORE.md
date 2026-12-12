# Dead End Blvd: App Store submission kit

Everything Apple asks for, and where it is. Items marked **(you)** need a Mac, an Apple Developer account or your
own decision; nothing has been uploaded anywhere.

## 1. Pre-flight checklist

### Build and project (done in this repo)
- [x] Bundle id `com.pulsebox.deadendblvd`, display name "Dead End Blvd" (`capacitor.config.json`, `Info.plist`).
- [x] Version 1.0 (`MARKETING_VERSION`), build 1 (`CURRENT_PROJECT_VERSION`). Raise the build number for every upload.
- [x] **iPhone only** (`TARGETED_DEVICE_FAMILY = 1`). iPads can still install it from the store and run it in iPhone
      mode. That means Apple doesn't ask for iPad screenshots or review it as an iPad app, which is a common reason
      for rejection. To make it a full iPad app later, set this back to `1,2` and add 13" iPad screenshots.
- [x] Portrait only, full screen, status bar hidden (`Info.plist`).
- [x] App icon: a single 1024×1024 PNG, RGB with no transparency (`Assets.xcassets/AppIcon.appiconset`).
- [x] Launch screen: `LaunchScreen.storyboard` with the splash image (no seasonal art).
- [x] Privacy manifest: `App/PrivacyInfo.xcprivacy`. No tracking, no data collected. One required-reason API is
      declared: UserDefaults (CA92.1).
- [x] Export compliance: `ITSAppUsesNonExemptEncryption = NO`, so App Store Connect skips the encryption questions.
- [x] App category key: `public.app-category.action-games`.
- [x] Works offline. three.js and the fonts are bundled, and the app makes no network calls at all.
- [x] No ads, no in-app purchases, no accounts, no logins, no tracking, no third-party SDKs (`MONET.ads/iap = false`).
- [x] No references to other platforms or stores inside the app.
- [x] Pauses and saves when the app goes to the background. A damaged save falls back to a backup copy.
- [x] The music and sounds are synthesized in code. They contain no samples and no licensed or copyrighted audio.
- [x] The art and code are original. The only third-party code is three.js (MIT) and qrcode-generator (MIT, used
      only on the website). The fonts, Lilita One and Nunito, are under the SIL Open Font License.

### Apple guidelines this app could be judged on, and why it passes
| Guideline | Risk | Status |
| --- | --- | --- |
| 4.2 Minimum functionality ("just a website") | WebView apps get rejected when they are only a website | Passes: a full offline game, with nothing loaded from the web. It has native haptics, pause on background, and no browser UI. |
| 2.1 App completeness | Crashes, placeholder content, broken buttons | Regression suite passes (26 checks on iPhone and Android sizes). No "coming soon" screens. |
| 2.3 Accurate metadata | Screenshots must show the real app | The screenshots below are taken from the real build. |
| 2.3.10 Other platforms | Mentioning Android or Google Play | Don't mention them in the description or keywords. |
| 1.1 / age rating | Violence | Mild cartoon blood (on Low by default, can be turned Off), stylized and non-graphic. Answer the age-rating questionnaire honestly (section 3). |
| 5.1.1 Privacy | A privacy policy URL is required | `store/privacy.html`. It must be hosted at a public URL **(you)**. |
| 5.1.2 Data use | Data collection must be declared | "Data Not Collected" is accurate. |
| 3.1.1 In-app purchase | Unlocking content without IAP | Nothing is sold. All content is earned by playing. |
| 4.0 Design: launch | A blank or slow first screen | The native splash shows, then the loading screen with music. |

### What only you can do
1. **(you)** Join the Apple Developer Program ($99/year) and sign the agreements in App Store Connect. A free game
   needs no tax or banking forms.
2. **(you)** On a Mac with Xcode 16 or newer, run `npm install && npm run sync`, then open
   `ios/App/App.xcodeproj`. Under Signing & Capabilities, pick your team and use automatic signing.
3. **(you)** Run it on a real iPhone once. Check sound with the ring/silent switch both ways, and check that the
   music starts on the loading screen.
4. **(you)** In App Store Connect: New App, then iOS, name "Dead End Blvd", bundle id
   `com.pulsebox.deadendblvd`, SKU `deadendblvd-ios`.
5. **(you)** In Xcode: Product → Archive → Distribute App → App Store Connect → Upload.
6. **(you)** Test it through TestFlight (internal testers don't need review).
7. **(you)** Fill in the listing (section 2), the age rating (section 3) and App Privacy ("Data Not Collected"),
   add the screenshots, then submit for review.

## 2. Listing text (paste into App Store Connect)

**Name** (30 max): `Dead End Blvd`

**Subtitle** (30 max): `Zombie city survival shooter`

**Promotional text** (170 max):
`The dead own the streets now. Grab a gun, steal a ride and fight your way through a ruined city: missions, endless waves, bosses and a garage full of wrecks to fix up.`

**Description**:
```
The city fell. You didn't.

Dead End Blvd is a top-down zombie survival shooter built for one thumb. Drag anywhere to move, hold to fire,
and tear through a ruined city overrun by the dead.

ZOMBIE TOWN
Free roam a crumbling city. Hunt hidden secrets and rare cars across seven districts, and keep the zombie cops
off your back.

ENDLESS WAVES
How long can you last? Wave after wave of the dead, bigger and faster each round, with a boss to bring down
every few waves.

GUNS, GEAR AND WHEELS
Pistols, shotguns, assault rifles, grenades, flamethrowers and more. Every gun is yours forever once you buy it.
Jump into any car, plow through the horde, and build a garage of rides to paint and mod.

ALWAYS SOMETHING TO DO
15 new missions every day, weekly challenges, achievements, a free daily reward, districts to unlock and seasonal events that
follow the real calendar.

FAIR AND OFFLINE
No ads. No purchases. Everything is earned by playing. Plays fully offline, and your progress saves on your phone.
```

**Keywords** (100 max, comma separated, no spaces needed):
`zombie,shooter,survival,horde,waves,top down,apocalypse,city,cars,guns,offline,action,arcade,undead`

**Category**: Primary Games → Action. Secondary Games → Arcade (optional).

**Copyright**: `2026 Pulsebox` (or your legal name).

**Price**: Free. **Availability**: all regions.

**Support URL**: the hosted `support.html` **(you: host it and add a contact email)**.
**Privacy Policy URL**: the hosted `privacy.html` **(you)**.
**Marketing URL**: optional.

**App Review notes**:
```
Dead End Blvd is a single-player offline game. No account or login is needed. There are no in-app purchases
and no ads. Tap PLAY on Zombie Town to start. Drag anywhere on the lower screen to move; hold the red target
button to fire; the car button enters a nearby car.
```

## 3. Age rating questionnaire (how to answer)

Answer honestly. The game is low-poly and cartoony. Shooting zombies is the core of the game, so the violence is
frequent, but it is stylized and non-graphic:
- **Settings > Blood Effects**: **Low** is the default: small red cartoon droplets on hits that vanish as they land,
  and now and then a small red splat on a road or sidewalk that shrinks away within a few seconds (capped, so it never
  builds up). **Off** removes blood completely (grey dust puffs instead). There is no higher setting.
- Nobody is dismembered and no body parts fly. Fallen zombies topple over, then sink away after a few seconds.
- No blood on building walls or vehicles, and no lasting stains anywhere. The logo, icon and splash have no blood (the logo uses
  cracks, scratches, grime and vines).
- No graphic wording: popups and challenges say things like HEADSHOT, KNOCKOUT and KABOOM!

| Question | Answer |
| --- | --- |
| Cartoon or fantasy violence | **Frequent / intense** |
| Realistic violence | None, or Infrequent / mild if you count the human-shaped (cartoon) zombies |
| Prolonged graphic or sadistic violence | None |
| Horror / fear themes | Infrequent / mild (zombies) |
| Profanity, sexual content, drugs, alcohol, tobacco | None |
| Gambling / simulated gambling | None. The daily reward wheel uses no money and cannot be bought. |
| Contests, user-generated content, chat, web access | None |
| Medical or treatment info | None |

The content is aimed at a **13+** rating. Apple calculates the rating from these answers, so 13+ is not
guaranteed.

## 4. Screenshots

The 6.9" iPhone size, 1320×2868 portrait, is required, and Apple scales it down for the smaller iPhones. Five
shots come with this kit (`dist/screenshots/`; re-render them with the script in the session notes):

1. `1-menu`: the title and lobby.
2. `2-play`: a shotgun against the horde.
3. `3-play`: the horde closing in.
4. `4-shop`: the gun shop.
5. `5-missions`: the daily missions.

They were taken with the date set to autumn, so no holiday-only content appears.

## 5. App Privacy answers
- Data collection: **No, we do not collect data from this app.** That gives the label "Data Not Collected".
- Tracking: No.
