/* PULSEBOX SEASONS, boot (inlined in <head> by tools/deploy-live/hub-season.py, before the page paints).
   Picks today's theme from PF_SEASON_CFG (season.config.json) and the visitor's local date, reads the visitor's
   festive-effects choices, and tags <html> so the theme's CSS applies from the first frame. No theme today: nothing. */
(function () {
  var C = window.PF_SEASON_CFG || { mode: 'off', themes: {} }, T = C.themes || {}, id = null, h = document.documentElement;
  var q = (location.search.match(/[?&]season=([a-z-]+)/) || [])[1];   // ?season=christmas or ?season=off, for checking a theme any day
  var now = new Date(), md = (now.getMonth() + 1) * 100 + now.getDate();
  var inWin = function (w) { var a = +String(w.from).replace('-', ''), b = +String(w.to).replace('-', ''); return a <= b ? md >= a && md <= b : md >= a || md <= b; };
  if (q === 'off') id = null;
  else if (q && T[q]) id = q;
  else if (C.mode === 'off') id = null;
  else if (C.mode && C.mode !== 'auto' && T[C.mode]) id = C.mode;
  else for (var k in T) if (T[k] && T[k].enabled !== false && inWin(T[k])) { id = k; break; }
  if (!id) return;
  var P = {}; try { P = JSON.parse(localStorage.getItem('pf-season') || '{}') || {}; } catch (e) {}
  var rm = false; try { rm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  var slow = cores <= 2 || mem <= 2 || (cores <= 4 && mem <= 4);   // most school Chromebooks: start with lighter effects
  var pr = { snow: P.snow != null ? !!P.snow : !rm, lights: P.lights != null ? !!P.lights : !rm, decor: P.decor !== false, lite: P.lite != null ? !!P.lite : !!slow };
  window.PF_SEASON = { id: id, prefs: pr, reduced: rm };
  h.classList.add('pfs', 'pfs-' + id);
  if (!pr.snow) h.classList.add('pfs-nosnow');
  if (!pr.lights) h.classList.add('pfs-still');
  if (!pr.decor) h.classList.add('pfs-nodecor');
  if (pr.lite) h.classList.add('pfs-lite');
})();
