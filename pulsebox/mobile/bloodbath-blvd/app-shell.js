// Runs only inside the Android / iPhone app (added by build-www.js before the game's own code).
// The game reads window.BBAPP to start with the phone controls; this file wires up the hardware back button.
window.BBAPP = true;
(function () {
  const esc = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
  const open = id => { const el = document.getElementById(id); return el && !el.hidden; };
  function onBack() {
    const K = window.K, App = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App;
    // a sheet on top (shop, Death Wheel): close it
    if (open('wcShop') || document.querySelector('.wc-wheel:not([hidden])')) { esc(); return; }
    // in a match: pause, or un-pause
    if (K && (K.state === 'play' || K.state === 'paused')) { esc(); return; }
    // on the menus: leave the app (Android keeps it in the background)
    if (App) App.minimizeApp ? App.minimizeApp() : App.exitApp();
  }
  function hook() {
    const App = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.App; if (!App) return;
    App.addListener('backButton', onBack);
    // coming back to the app: the game was paused by the kit when it went to the background; nothing else to do
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();
  // no long-press menus, text selection or pinch zoom inside the app
  const st = document.createElement('style');
  st.textContent = 'html,body{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;touch-action:none}input,textarea{-webkit-user-select:text;user-select:text}';
  document.head.appendChild(st);
})();
