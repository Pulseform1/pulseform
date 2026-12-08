# Bloodbath Blvd — phone app (Android + iPhone)

The game from `pulsebox/src/games/wreck-city`, packaged as a native app with
[Capacitor](https://capacitorjs.com). Portrait only, works fully offline
(fonts and three.js are bundled), saves stay on the phone. No test money: the
build refuses to package the test-link money code.

| What | Where |
| --- | --- |
| App id | `com.pulsebox.bloodbathblvd` (change it in `capacitor.config.json`, `android/app/build.gradle` and Xcode **before** the first store upload; it can never change after) |
| Web build | `build-www.js` → `www/` (from `public/games/wreck-city.html`) |
| Android project | `android/` |
| iPhone project | `ios/App/App.xcodeproj` |
| Icon / splash art | `res-src/` (`node res-src/render.cjs res-src/out && python3 res-src/make-res.py`) |
| Back button, haptics, full screen | `app-shell.js`, `MainActivity.java`, `AppDelegate.swift` |

## Everyday commands

```sh
cd pulsebox && python3 tools/build-games.py wreck-city   # after changing the game
cd mobile/bloodbath-blvd
npm install                 # first time only
npm run apk                 # Android test APK (signed with the debug key unless keystore.properties exists)
npm run aab                 # Android App Bundle for Google Play (needs your upload key, below)
npm run sync                # copy the game into both native projects (do this before opening Xcode)
```

Android builds need the Android SDK (`ANDROID_HOME`) and Java 21. Output:
`android/app/build/outputs/apk/release/app-release.apk` and
`android/app/build/outputs/bundle/release/app-release.aab`.

To test on an Android phone: copy the APK to it and open it (allow "install unknown apps" for your file manager), or `adb install app-release.apk`.

## Google Play

1. Make a Google Play developer account ($25 once) at play.google.com/console.
2. Make an upload key **once** and keep it safe (lose it and you need Google support to reset it):
   ```sh
   keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
3. Create `android/keystore.properties` (it is git-ignored — never commit it or the `.jks`):
   ```
   storeFile=/full/path/to/upload.jks
   storePassword=...
   keyAlias=upload
   keyPassword=...
   ```
4. `npm run aab`, then in Play Console: Create app → upload `app-release.aab` to **Internal testing** first, then Production.
5. Store listing: use `res-src/out/icon.png` (512 px is fine to downscale), `res-src/out/feature.png` (1024×500 feature graphic) and phone screenshots.
6. Content rating questionnaire: violence and blood → expect **Mature 17+ / PEGI 18**. Target audience: 18+.
7. Data safety: no data collected or shared (saves are local only). A privacy policy URL is still required — a one-page "we collect nothing" page on the Pulsebox site works.
8. Raise `versionCode` / `versionName` in `android/app/build.gradle` for every new upload.

## Apple App Store

Needs a Mac with Xcode and an Apple Developer account ($99/year).

1. `npm install && npm run sync` on the Mac, then open `ios/App/App.xcodeproj`.
2. Target **App** → Signing & Capabilities: pick your team; set the bundle id.
3. Device orientation is already portrait-only and the status bar hidden.
4. Product → Archive → Distribute App → App Store Connect, then submit in App Store Connect.
5. Age rating: frequent realistic violence / blood → **17+**. Privacy: "Data Not Collected".
6. Screenshots: 6.7" and 6.5" iPhone sizes from the simulator.

## Notes

- Only the single-player game is in the app; there is no online play to pretend about.
- `res-src/out/` is generated and git-ignored; re-render it with the command above.
