// Runs only inside the Android / iPhone app (added by build-www.js before the game's own code).
// The game reads window.BBAPP to start with the phone controls. This file wires up the hardware back button, pauses and
// saves the game when the app goes to the background, and makes the page behave like a native screen (no zoom, no
// scrolling or bounce, no text selection, no long-press menus). The game page does most of that itself too
// (90-end.js), so the web version behaves the same; this is the app's belt and braces.
window.BBAPP = true;
(function () {
  const esc = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
  const open = id => { const el = document.getElementById(id); return el && !el.hidden; };
  const plugin = () => window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
  function onBack() {
    const K = window.K, App = plugin();
    // the crash panel: CONTINUE
    const crash = document.getElementById('wcCrashGo'); if (crash) { crash.click(); return; }
    // a sheet on top (shop, Death Wheel): close it
    if (open('wcShop') || document.querySelector('.wc-wheel:not([hidden])')) { esc(); return; }
    // a full-screen menu (Missions, Garage, Rewards, Settings): back closes it, like its own back arrow
    if (open('wcMeta')) { const c = document.querySelector('#wcMeta [data-a=close]'); c ? c.click() : esc(); return; }
    // in a match: pause, or un-pause
    if (K && (K.state === 'play' || K.state === 'paused')) { esc(); return; }
    // on the menus: leave the app (Android keeps it in the background)
    if (App) App.minimizeApp ? App.minimizeApp() : App.exitApp();
  }
  // going to the background (home button, app switcher, a phone call): save right away, then pause a match in progress.
  // The kit also pauses on visibilitychange and the game also saves on visibilitychange / pagehide; the app's own
  // lifecycle events are hooked as well because a WebView does not always fire those before the OS freezes it.
  let away = false;
  function toBackground() {
    if (away) return; away = true;
    const W = window.WRECK;
    try { if (W && W.save) W.save(); } catch (e) {}
    try { if (W && W.pause) W.pause(); } catch (e) {}
  }
  function toForeground() { away = false; }   // the match stays paused: the player taps Resume when ready
  function hook() {
    const App = plugin(); if (!App) return;
    App.addListener('backButton', onBack);
    App.addListener('appStateChange', s => { if (s && s.isActive === false) toBackground(); else toForeground(); });
    App.addListener('pause', toBackground);
    App.addListener('resume', toForeground);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  // no long-press menus, text selection, bounce or pinch zoom inside the app
  const st = document.createElement('style');
  st.textContent = 'html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;touch-action:none;-webkit-text-size-adjust:100%}input,textarea{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default}';
  (document.head || document.documentElement).appendChild(st);
  addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
})();
