/* PULSEBOX SEASONS, engine (inlined at the end of the hub page by tools/deploy-live/hub-season.py, after the themes).
   season-boot.js already chose today's theme (window.PF_SEASON). This file draws it: hands the theme's SVG pictures to
   its CSS, puts its decorations in place (and back, when the page redraws a section), runs the countdown and the
   festive-effects settings, and turns everything off while a game is open or the tab is hidden.
   It never touches a game, a click handler, a save or an ad. */
(function () {
  var P = window.PF_SEASON, TH = window.PF_SEASON_THEMES || {};
  if (!P || !TH[P.id]) return;
  var theme = TH[P.id], H = document.documentElement, KEY = 'pf-season';

  var S = {
    lite: !!P.prefs.lite,
    q: function (s) { return document.querySelector(s); },
    qa: function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); },
    el: function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; e.setAttribute('aria-hidden', 'true'); return e; },
    rng: function (seed) { var a = seed >>> 0 || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    svg: function (w, h, body, stretch) {
      return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '"' + (stretch ? ' preserveAspectRatio="none"' : '') + '>' + body + '</svg>') + '")';
    },
    /* add a decoration to parent once (before `before`, else at the end); it is found again by its data-pfs key */
    put: function (parent, key, make, before) {
      for (var c = parent.firstElementChild; c; c = c.nextElementSibling) if (c.getAttribute('data-pfs') === key) return c;
      var e = make(); e.setAttribute('data-pfs', key);
      parent.insertBefore(e, before && before.parentNode === parent ? before : null);
      return e;
    }
  };

  /* ---------- the pictures ---------- */
  var V = theme.vars(S), css = ':root{';
  for (var k in V) css += '--pfs-' + k + ':' + V[k] + ';';
  var st = document.createElement('style'); st.id = 'pfs-vars'; st.textContent = css + '}'; document.head.appendChild(st);

  /* ---------- the sky layer (behind the page) ---------- */
  var bg = S.el('div', 'pfs-bg', '<div class="frost"></div><div class="glow"></div><div class="pines"></div><div class="sn sn1"></div><div class="sn sn3"></div>');
  document.body.insertBefore(bg, document.body.firstChild);

  /* ---------- banner and footer scene (the theme decides where) ---------- */
  var cdEls = [];
  S.banner = function () {
    var b = S.el('section', 'pfs-banner');
    b.removeAttribute('aria-hidden'); b.setAttribute('aria-label', 'Season\'s greetings');
    b.innerHTML = '<div class="clip" aria-hidden="true"><div class="stars"></div><div class="fall"></div><div class="scene"></div></div>' +
      '<div class="pfs-lights" aria-hidden="true"><i class="g1"></i><i class="g2"></i></div>' +
      '<div class="txt"><h2>' + theme.title + '</h2><p>' + theme.sub + '</p>' +
      '<div class="side"><div class="pfs-cd" role="timer" aria-live="off"></div><button type="button" class="pfs-fx">❄️ Festive effects</button></div></div>';
    b.querySelector('.pfs-fx').addEventListener('click', openSet);
    cdEls.push(b.querySelector('.pfs-cd')); tick(true);
    return b;
  };
  S.footScene = function (msg) {
    var f = S.el('div', 'pfs-foot');
    f.removeAttribute('aria-hidden');
    f.innerHTML = '<div class="scene" aria-hidden="true"></div><div class="pfs-lights" aria-hidden="true"><i class="g1"></i><i class="g2"></i></div><p></p><button type="button" class="pfs-fx">❄️ Festive effects</button>';
    f.querySelector('p').textContent = msg;
    f.querySelector('.pfs-fx').addEventListener('click', openSet);
    return f;
  };

  /* ---------- countdown (local time) ---------- */
  function tick(keep) {
    var now = new Date(), g = theme.greeting(now), html;
    if (g) html = null;
    else {
      var ms = Math.max(0, theme.countTo(now) - now), m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
      html = '<span class="lab">' + theme.countLabel + '</span>' +
        '<span class="u"><b>' + d + '</b><small>' + (d === 1 ? 'day' : 'days') + '</small></span>' +
        '<span class="u"><b>' + h + '</b><small>' + (h === 1 ? 'hour' : 'hours') + '</small></span>' +
        '<span class="u"><b>' + mi + '</b><small>' + (mi === 1 ? 'min' : 'mins') + '</small></span>';
    }
    if (!keep) cdEls = cdEls.filter(function (e) { return e.isConnected; });
    cdEls.forEach(function (e) {
      if (g) { if (e.textContent !== g) { e.className = 'pfs-cd msg'; e.textContent = g; } }
      else if (e.innerHTML !== html) { e.className = 'pfs-cd'; e.innerHTML = html; }
    });
  }
  setInterval(function () { if (!document.hidden) tick(); }, 15000);

  /* ---------- keep decorations in place: the hub redraws its rows when you search or pick a topic ---------- */
  var queued = false, io = null;
  function place() { queued = false; try { theme.decorate(S); } catch (e) {} if (io) watchLights(); }
  function soon() { if (!queued) { queued = true; setTimeout(place, 120); } }
  place();
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var t = list[i].target;
      if (t.nodeType === 1 && !(t.closest && t.closest('.pfs-banner,.pfs-foot,.pfs-set,.pfs-bg,.pfs-cd,.pfs-knock'))) { soon(); return; }
    }
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- light strings off the screen stop twinkling ---------- */
  io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle('off', !e.isIntersecting); }); }) : null;
  function watchLights() { if (io) S.qa('.pfs-lights:not([data-io]), .pfs-plow:not([data-io])').forEach(function (l) { l.setAttribute('data-io', '1'); io.observe(l); }); }
  watchLights();

  /* ---------- clicking a game: the theme may knock its decoration off (it never stops or slows the click) ---------- */
  if (theme.knock) document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('.app');
    if (a && !a.classList.contains('soon')) { try { theme.knock(a, S); } catch (err) {} }
  }, true);

  /* ---------- a game is open: hide it all; the tab is in the background: stop all motion ---------- */
  var playing = document.getElementById('playing');
  function playState() { H.classList.toggle('pfs-play', !!(playing && !playing.hidden) || document.body.classList.contains('imm')); }
  if (playing) new MutationObserver(playState).observe(playing, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(playState).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  playState();
  document.addEventListener('visibilitychange', function () { H.classList.toggle('pfs-paused', document.hidden); if (!document.hidden) tick(); });

  /* ---------- festive effects settings (saved on this device) ---------- */
  var setEl = null;
  var OPTS = [
    ['snow', 'Falling snow', 'Gentle snow behind the page'],
    ['lights', 'Twinkling lights', 'Off keeps the lights lit but still'],
    ['decor', 'Decorations', 'Hats, wreaths, ornaments and holly'],
    ['lite', 'Reduced effects', 'Lighter for older computers']
  ];
  function apply() {
    var p = P.prefs;
    H.classList.toggle('pfs-nosnow', !p.snow); H.classList.toggle('pfs-still', !p.lights);
    H.classList.toggle('pfs-nodecor', !p.decor); H.classList.toggle('pfs-lite', !!p.lite);
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  }
  function openSet() {
    if (!setEl) {
      setEl = S.el('div', 'pfs-set'); setEl.removeAttribute('aria-hidden');
      setEl.setAttribute('role', 'dialog'); setEl.setAttribute('aria-modal', 'true'); setEl.setAttribute('aria-label', 'Festive effects');
      var h = '<div class="box"><button type="button" class="x" aria-label="Close">✕</button><h3>Festive effects</h3><p class="note">Saved on this device. Games are never changed.</p>';
      OPTS.forEach(function (o) { h += '<label><span>' + o[1] + '<small>' + o[2] + '</small></span><input type="checkbox" data-k="' + o[0] + '"></label>'; });
      setEl.innerHTML = h + '<button type="button" class="done">Done</button></div>';
      setEl.addEventListener('change', function (e) { var k = e.target.getAttribute('data-k'); if (k) { P.prefs[k] = e.target.checked; apply(); } });
      var close = function () { setEl.hidden = true; };
      setEl.querySelector('.x').onclick = close; setEl.querySelector('.done').onclick = close;
      setEl.addEventListener('click', function (e) { if (e.target === setEl) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && setEl && !setEl.hidden) close(); });
      document.body.appendChild(setEl);
    }
    Array.prototype.forEach.call(setEl.querySelectorAll('input'), function (i) { i.checked = !!P.prefs[i.getAttribute('data-k')]; });
    setEl.hidden = false; setEl.querySelector('input').focus();
  }
  window.pfSeasonSettings = openSet;
})();
