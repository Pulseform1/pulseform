# Dead End Blvd — phone app (Android + iPhone)

The game from `pulsebox/src/games/wreck-city`, packaged as a native app with
[Capacitor](https://capacitorjs.com). Portrait only, works fully offline
(fonts and three.js are bundled), saves stay on the phone. No test money: the
build refuses to package the test-link money code.

| What | Where |
| --- | --- |
| App id | `com.pulsebox.deadendblvd` (change it in `capacitor.config.json`, `android/app/build.gradle` and Xcode **before** the first store upload; it can never change after) |
| Web build | `build-www.js` → `www/` (from `public/games/wreck-city.html`) |
| Android project | `android/` |
| iPhone project | `ios/App/App.xcodeproj` |
| Icon / splash art | `res-src/` (`node res-src/render.cjs res-src/out && python3 res-src/make-res.py`) |
| Back button, haptics, full screen | `app-shell.js`, `MainActivity.java`, `AppDelegate.swift` |

## Everyday commands

```sh
cd pulsebox && python3 tools/build-games.py wreck-city   # after changing the game
cd mobile/dead-end-blvd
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
6. Content rating questionnaire: frequent cartoon/fantasy violence, mild cartoon blood on Low by default, can be turned Off (Settings > Blood Effects; non-graphic, fades quickly), no dismemberment. Aimed at Teen / PEGI 12; the rating is set from your answers, so it is not guaranteed. Target audience: 13+.
7. Data safety: no data collected or shared (saves are local only). A privacy policy URL is still required — a one-page "we collect nothing" page on the Pulsebox site works.
8. Raise `versionCode` / `versionName` in `android/app/build.gradle` for every new upload.

## Apple App Store

Needs a Mac with Xcode and an Apple Developer account ($99/year).

1. `npm install && npm run sync` on the Mac, then open `ios/App/App.xcodeproj`.
2. Target **App** → Signing & Capabilities: pick your team; set the bundle id.
3. Device orientation is already portrait-only and the status bar hidden.
4. Product → Archive → Distribute App → App Store Connect, then submit in App Store Connect.
5. Age rating: see `store/APP-STORE.md` section 3 (frequent cartoon violence, mild non-graphic cartoon blood, Low by default; aimed at 13+, not guaranteed). Privacy: "Data Not Collected".
6. Screenshots: 6.7" and 6.5" iPhone sizes from the simulator.

## How the app behaves (and where that is done)

| Behaviour | Where |
| --- | --- |
| Full screen | Android: `MainActivity.java` hides the status and navigation bars (a swipe shows them briefly) and keeps the screen on. iPhone: `UIStatusBarHidden` + `UIRequiresFullScreen` in `Info.plist`, idle timer off in `AppDelegate.swift`. |
| Portrait only | `android:screenOrientation="portrait"` in `AndroidManifest.xml`; `UISupportedInterfaceOrientations` (iPhone and iPad) = portrait in `Info.plist`. |
| Notches, rounded corners, home bar | `viewport-fit=cover` (set by `build-www.js`). The game reads the safe-area insets (`safeIn()` in `80-hud.js`: CSS `env(safe-area-inset-*)`, or the `--safe-area-inset-*` variables Capacitor 8's SystemBars sets on Android) and keeps the HUD, the pause button and the touch buttons inside them. |
| No zoom, scrolling, bounce or pull-to-refresh | `maximum-scale=1,user-scalable=no` (build-www.js), `scrollEnabled: false` / `contentInset: never` (iOS config), and in the page itself (so the web version behaves the same): `touch-action:none`, `overscroll-behavior:none`, pinch and double-tap blocked (`90-end.js`, `app-shell.js`). Menus that scroll (shop lists) still scroll with one finger. |
| No text selection, long-press menus or link previews | `user-select:none`, `-webkit-touch-callout:none`, no context menu (save-code text boxes excepted); `allowsLinkPreview: false` on iOS. |
| Pause + save in the background | The kit pauses on `visibilitychange`/`blur`; the game saves on `visibilitychange`/`pagehide`; `app-shell.js` also listens to Capacitor App `appStateChange` / `pause` and calls `WRECK.save()` and `WRECK.pause()` (the match stays paused when you come back). |
| Crash recovery | `90-end.js`: errors from the game are logged and the save is written; if the game loop is really broken (every frame failing for a second, or nothing drawn for 4 s after an error) a small "Something went wrong" panel offers CONTINUE, which reloads to the menu with the save intact. Errors from other scripts (browser extensions) are ignored. A damaged save never stops the start: `loadSave()` falls back to the backup copy (`deb-save-backup`), then to a fresh save (keeping the damaged one under `deb-save-damaged`). |
| Offline | Everything is in the app (three.js and the fonts are bundled by `build-www.js`); nothing in the game uses the network after loading. The cloud-save hook (`CLOUD` in `72-meta.js`) has no provider and never touches the network. On the web, a failed three.js download shows the loading screen's retry state. |

## Is Capacitor still the right wrapper?

Yes. The game is one HTML page drawing with three.js (WebGL) and a 2D canvas, with no build step and no engine. A
WebView wrapper runs it unchanged; Capacitor 8 gives the native pieces it needs (back button, app lifecycle, haptics,
safe-area insets, store-ready Android and Xcode projects) and nothing more. An engine port (Unity, Godot) would mean
rewriting the whole game for no gain; other wrappers (Cordova, a hand-made WKWebView/WebView app) would add work
without adding anything. Performance: the WebView is the system's Chrome / Safari engine with full WebGL, the same
engine the web version is tested on.

## TestFlight checklist (what is left; nothing here has been uploaded)

1. **Mac + Xcode 16 or newer**, Apple Developer Program membership.
2. `npm install && npm run sync`, open `ios/App/App.xcodeproj`.
3. **Signing**: target App → Signing & Capabilities → your team, automatic signing; bundle id `com.pulsebox.deadendblvd` (or your own, and the same in `capacitor.config.json`).
4. **Version**: General → Version (`MARKETING_VERSION`, e.g. 1.0.0) and Build (`CURRENT_PROJECT_VERSION`, raise it for every upload).
5. **Icon**: `Assets.xcassets/AppIcon` has the single 1024 px icon (`AppIcon-512@2x.png`); it must have no transparency. Re-render from `res-src/` if the art changes.
6. **Privacy manifest**: `App/PrivacyInfo.xcprivacy` is in the project (no tracking, no data collected, UserDefaults reason CA92.1). Capacitor's own frameworks bring their own.
7. **Export compliance**: `ITSAppUsesNonExemptEncryption = NO` is set in `Info.plist` (the app uses no encryption), so TestFlight asks nothing.
8. **App category**: Games → Action (`LSApplicationCategoryType` is set; pick the same in App Store Connect).
9. **Age rating** (App Store Connect questionnaire): cartoon or fantasy violence = *frequent/intense*, realistic violence = *none or infrequent* (stylized and non-graphic: dust puffs on hits, no dismemberment, mild cartoon blood on Low by default, which can be turned Off), horror/fear themes = *infrequent* (zombies). Aimed at **13+**, but Apple sets the rating from your answers. No gambling: the daily Death Wheel is free and uses no real money.
10. **Privacy**: App Privacy → "Data Not Collected". A privacy policy URL is still required (the Pulsebox `privacy.html` page works).
11. **Archive**: select "Any iOS Device (arm64)", Product → Archive → Distribute App → App Store Connect → Upload. Then in App Store Connect → TestFlight, add internal testers (no review needed) or external testers (needs a short beta review).
12. **Before the App Store** (not needed for TestFlight): screenshots for 6.9"/6.7" and 6.5" iPhones, description, keywords, support URL.

## Notes

- Only the single-player game is in the app; there is no online play to pretend about.
- `res-src/out/` is generated and git-ignored; re-render it with the command above.
- Android display cutouts: the app uses the default cutout mode (in portrait the game is drawn below the camera hole
  while the bars are hidden). For true edge-to-edge, add `android:windowLayoutInDisplayCutoutMode=shortEdges` to the
  launch theme in a `values-v28/styles.xml`; the game already keeps its HUD inside the safe area.
