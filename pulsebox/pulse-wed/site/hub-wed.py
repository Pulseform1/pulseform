#!/usr/bin/env python3
"""Pulse Wednesday on the Pulsebox home page. Usage: python3 hub-wed.py public/index.html

- A banner near the top of the home page (under the avatar banner): on Wednesdays an animated LIVE NOW badge, today's
  game and a Play button; on other days a countdown to the next event and a peek at its game. Times come from the server.
- The event page (/wednesday.html) opens full screen in a frame over the home page, at #wednesday.
"""
import sys
p = sys.argv[1]
s = open(p, encoding='utf8').read()
assert 'id="wedBand"' not in s, 'already added'


def rep(a, b):
    global s
    assert s.count(a) == 1, 'anchor not found once: ' + a[:70]
    s = s.replace(a, b)


BAND = """
    <section class="wed-band" id="wedBand" hidden role="button" tabindex="0" aria-labelledby="wedBandT">
      <div class="wb-glow" aria-hidden="true"></div>
      <div class="wb-l"><div class="wb-badge" id="wedBadge"></div><h2 id="wedBandT" class="wb-t">Pulse <b>Wednesday</b></h2><p class="wb-g" id="wedGame"></p></div>
      <div class="wb-c" id="wedCount" aria-live="off"></div>
      <button class="wb-go" type="button" id="wedGo" tabindex="-1">Play</button>
    </section>"""
i = s.index('<section class="av-card" id="avCard"') if 'id="avCard"' in s else -1
if i >= 0:
    j = s.index('</section>', i) + len('</section>'); s = s[:j] + BAND + s[j:]
else:
    rep('<main id="home" class="home">', '<main id="home" class="home">' + BAND)
rep("  if (h === 'leaderboard') {", "  if (h === 'wednesday') { show('home'); if (window.pbxWedOpen) window.pbxWedOpen(); return; }\n  if (h === 'leaderboard') {")

ADD = r"""
<style id="wed-style">
  .wed-band { position: relative; isolation: isolate; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 18px; margin: 0 0 22px; padding: 18px 22px; border-radius: 22px; cursor: pointer; color: #fff;
    background: radial-gradient(60% 120% at 0% 50%, rgba(255,210,63,.28), transparent 70%), radial-gradient(60% 120% at 100% 50%, rgba(255,46,136,.3), transparent 70%), linear-gradient(120deg, #21124d, #0d1230 60%, #0a1a2c);
    box-shadow: 0 14px 40px rgba(0,0,0,.4), inset 0 0 0 1px rgba(255,255,255,.07); transition: transform .15s; }
  .wed-band:hover { transform: translateY(-2px); } .wed-band[hidden] { display: none; }
  .wed-band.live { box-shadow: 0 0 0 2px #ffd23f, 0 0 40px rgba(255,210,63,.45), 0 14px 40px rgba(0,0,0,.4); animation: wb-pulse 2.4s ease-in-out infinite; }
  @keyframes wb-pulse { 50% { box-shadow: 0 0 0 2px #ffd23f, 0 0 60px rgba(255,210,63,.7), 0 14px 40px rgba(0,0,0,.4); } }
  .wed-band .wb-glow { position: absolute; inset: -60%; z-index: -1; background: repeating-conic-gradient(rgba(255,255,255,.05) 0 6deg, transparent 6deg 20deg); animation: wb-rot 30s linear infinite; }
  @keyframes wb-rot { to { transform: rotate(360deg); } }
  .wed-band .wb-t { margin: 4px 0 2px; font: 900 clamp(24px, 3.6vw, 36px)/1 'Chakra Petch', 'Barlow', system-ui, sans-serif; text-transform: uppercase; letter-spacing: .02em; }
  .wed-band .wb-t b { background: linear-gradient(90deg, #ffd23f, #c6ff3d, #29e0ff); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .wed-band .wb-g { margin: 0; color: rgba(255,255,255,.8); font-weight: 600; }
  .wed-band .wb-live { display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px; border-radius: 999px; background: #ff2e4e; font: 900 12px/1 system-ui; letter-spacing: .14em; animation: wb-lp 1.6s infinite; }
  .wed-band .wb-live i { width: 8px; height: 8px; border-radius: 50%; background: #fff; animation: wb-bl 1s infinite; } @keyframes wb-bl { 50% { opacity: .2; } }
  @keyframes wb-lp { 0% { box-shadow: 0 0 0 0 rgba(255,46,78,.6); } 70% { box-shadow: 0 0 0 12px rgba(255,46,78,0); } 100% { box-shadow: 0 0 0 0 rgba(255,46,78,0); } }
  .wed-band .wb-soon { font: 800 11px/1 system-ui; letter-spacing: .16em; color: #ffd23f; }
  .wed-band .wb-c { display: flex; gap: 6px; } .wed-band .wb-c div { min-width: 52px; padding: 8px 6px 6px; border-radius: 12px; background: rgba(0,0,0,.35); text-align: center; }
  .wed-band .wb-c b { display: block; font: 800 22px/1 'Chakra Petch', ui-monospace, monospace; color: #c6ff3d; font-variant-numeric: tabular-nums; } .wed-band .wb-c span { font: 700 9px/1 system-ui; letter-spacing: .16em; color: rgba(255,255,255,.6); }
  .wed-band .wb-go { padding: 14px 22px; border-radius: 14px; border: 0; background: linear-gradient(180deg, #e3ff7a, #c6ff3d); color: #0a0c12; font: 900 17px/1 system-ui; box-shadow: 0 8px 24px rgba(198,255,61,.4); cursor: pointer; }
  @media (max-width: 700px) { .wed-band { grid-template-columns: 1fr auto; } .wed-band .wb-c { grid-column: 1 / -1; order: 3; } .wed-band .wb-c div { flex: 1; } }
  .wed-ov { position: fixed; inset: 0; z-index: 9000; background: #07080f; } .wed-ov[hidden] { display: none; } .wed-ov iframe { width: 100%; height: 100%; border: 0; display: block; }
  body.wed-open { overflow: hidden; }
</style>
<div class="wed-ov" id="wedOv" hidden role="dialog" aria-modal="true" aria-label="Pulse Wednesday"><iframe id="wedFrame" title="Pulse Wednesday" allow="fullscreen"></iframe></div>
<script id="wed-script">
/* PULSE WEDNESDAY: the home page banner and the full-screen event page. The banner's clock is the server's. */
(() => {
  const $ = id => document.getElementById(id), esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let S = null, skew = 0, reopen = false;
  async function load() { try { const r = await fetch('/api/wed/state'); if (!r.ok) return; S = await r.json(); skew = S.now - Date.now(); paint(); } catch (e) {} }
  function paint() {
    const b = $('wedBand'); if (!b || !S) return; const L = S.live, F = L || S.next; if (!F) { b.hidden = true; return; }
    b.hidden = false; b.classList.toggle('live', !!L);
    $('wedBadge').innerHTML = L ? '<span class="wb-live"><i></i>LIVE NOW</span>' : '<span class="wb-soon">EVERY WEDNESDAY · ONE CHANCE · TOP 3 WIN</span>';
    $('wedGame').textContent = (L ? 'Today: ' : 'Next: ') + F.icon + ' ' + F.name + ' · ' + (L ? 'one attempt, top 3 win credits' : 'one attempt, top 3 win credits');
    $('wedGo').textContent = L ? 'Play now' : 'Preview';
    count();
  }
  const pad = n => String(n).padStart(2, '0');
  function count() {
    if (!S) return; const L = S.live, t = L ? L.end : S.next ? S.next.start : 0; if (!t) return;
    const ms = Math.max(0, t - (Date.now() + skew)); if (ms === 0) { setTimeout(load, 2000); }
    const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    $('wedCount').innerHTML = (d ? [[d, 'DAYS']] : []).concat([[pad(h), 'HRS'], [pad(m), 'MIN'], [pad(s), 'SEC']]).map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('');
    $('wedCount').title = L ? 'Until the competition closes' : 'Until the next Pulse Wednesday';
  }
  setInterval(count, 1000);
  function open() { const ov = $('wedOv'); if (!ov.hidden) return; $('wedFrame').src = '/wednesday.html'; ov.hidden = false; document.body.classList.add('wed-open'); if (location.hash !== '#wednesday') try { history.pushState(null, '', '#wednesday'); } catch (e) {} }
  function close(go) { $('wedOv').hidden = true; $('wedFrame').src = 'about:blank'; document.body.classList.remove('wed-open'); if (go) location.hash = go; else if (location.hash === '#wednesday') try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} load(); }
  window.pbxWedOpen = open;
  const band = $('wedBand'); band.addEventListener('click', open); band.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  addEventListener('message', e => { if (e.origin !== location.origin || !e.data) return;
    if (e.data.pbx === 'wed-close') close(e.data.go);
    if (e.data.pbx === 'wed-signin') { $('wedOv').hidden = true; document.body.classList.remove('wed-open'); reopen = true; if (window.pbxSignIn) window.pbxSignIn('Sign in to play Pulse Wednesday.'); } });
  addEventListener('pbx-auth', e => { if (reopen && e.detail) { reopen = false; $('wedOv').hidden = false; document.body.classList.add('wed-open'); try { $('wedFrame').contentWindow.location.reload(); } catch (x) {} } });
  addEventListener('popstate', () => { if (location.hash !== '#wednesday' && !$('wedOv').hidden) close(); });
  if (location.hash === '#wednesday') setTimeout(open, 50);
  load(); setInterval(() => { if (document.visibilityState === 'visible') load(); }, 120000);
})();
</script>
"""
s = s.rstrip() + '\n' + ADD
open(p, 'w', encoding='utf8').write(s)
print('Pulse Wednesday banner and event page added to', p)
