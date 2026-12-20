"""Pulse Tokens on the home page: two spinning tokens on pedestals, the rarest thing in Pulsebox. Only two will ever
exist; each pedestal shows who found it (or Unclaimed). Clicking the band opens Pulse Chests, where they are found.
The names come from GET /api/token (pulse-token.js), cached at the edge for a minute, so the band costs almost nothing.
Usage: python3 hub-token.py public/index.html"""
import sys

p = sys.argv[1]
s = open(p, encoding='utf8').read()
assert 'tokBand' not in s

MARK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z' fill='%230a0c12'/%3E%3C/svg%3E"
CSS = """
  /* PULSE TOKENS: two spinning tokens on pedestals */
  .tok-band { position: relative; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 18px; margin: 14px 0 4px; padding: 18px 22px 16px; border-radius: 20px; cursor: pointer; overflow: hidden;
    background: radial-gradient(circle at 78% 40%, rgba(198,255,61,.18), transparent 55%), linear-gradient(135deg, #10161f, #0a0f16); border: 1px solid rgba(198,255,61,.45); box-shadow: 0 0 0 1px rgba(198,255,61,.08), 0 0 34px rgba(198,255,61,.12); }
  .tok-band:hover, .tok-band:focus-visible { border-color: #c6ff3d; box-shadow: 0 0 0 1px rgba(198,255,61,.3), 0 0 44px rgba(198,255,61,.25); outline: none; }
  .tok-band[hidden] { display: none; }
  .tok-kick { font-family: var(--display); text-transform: uppercase; letter-spacing: .16em; font-size: 12px; color: #29e0ff; }
  .tok-band h2 { margin: 4px 0 6px; font-family: var(--display); text-transform: uppercase; font-size: clamp(26px, 3.4vw, 40px); line-height: 1; color: #c6ff3d; text-shadow: 0 0 18px rgba(198,255,61,.45); }
  .tok-band p { margin: 0 0 10px; color: var(--muted); font-size: 15px; line-height: 1.5; max-width: 46ch; }
  .tok-go { display: inline-block; font-family: var(--display); text-transform: uppercase; font-size: 14px; letter-spacing: .06em; color: #0a0c12; background: #c6ff3d; padding: 8px 14px; border-radius: 999px; box-shadow: 0 0 16px rgba(198,255,61,.4); }
  .tok-peds { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px clamp(14px, 3vw, 34px); padding-right: 6px; max-width: 300px; }
  .tok-count { flex-basis: 100%; text-align: center; font-family: var(--display); font-size: 13px; color: #ffe27a; padding: 5px 10px; border-radius: 999px; background: rgba(255,217,74,.08); border: 1px solid rgba(255,217,74,.35); }
  .tok-ped { width: 112px; display: flex; flex-direction: column; align-items: center; }
  .tok-spin { position: relative; width: 112px; height: 104px; display: grid; place-items: center; perspective: 420px; }
  .tok-spin::before { content: ''; position: absolute; inset: -6px; border-radius: 50%; background: radial-gradient(circle, rgba(214,255,120,.55), rgba(198,255,61,.18) 40%, rgba(41,224,255,.06) 62%, transparent 70%); animation: tokPulse 2.4s ease-in-out infinite; }
  .tok-ring { position: absolute; width: 84px; height: 84px; border-radius: 26px; border: 2px dashed rgba(198,255,61,.85); animation: tokRing 9s linear infinite; }
  .tok-ring.r2 { width: 98px; height: 98px; border-radius: 30px; border: 2px dotted rgba(41,224,255,.7); animation-duration: 14s; animation-direction: reverse; }
  .tok-coin { position: relative; width: 60px; height: 60px; transform-style: preserve-3d; animation: tokSpin 4.2s linear infinite; }
  .tok-coin i { position: absolute; inset: 0; border-radius: 15px; backface-visibility: hidden; background: url("%MARK%") center / 100% no-repeat, linear-gradient(135deg, #f0ffb8, #c6ff3d 45%, #7fbf10); box-shadow: inset 0 0 0 2px rgba(255,255,255,.55), inset 0 -4px 8px rgba(40,80,0,.35); }
  .tok-coin i.f { transform: translateZ(4px); }
  .tok-coin i.b { transform: rotateY(180deg) translateZ(4px); }
  .tok-coin i.m { background: #5f9410; box-shadow: none; backface-visibility: visible; }
  .tok-coin i.m1 { transform: translateZ(1.4px); } .tok-coin i.m2 { transform: translateZ(-1.4px); }
  .tok-coin::after { content: ''; position: absolute; inset: 0; border-radius: 15px; transform: translateZ(4.2px); background: linear-gradient(110deg, transparent 35%, rgba(255,255,255,.55) 50%, transparent 65%) -60px 0 / 200% 100% no-repeat; animation: tokShine 3s ease-in-out infinite; pointer-events: none; }
  .tok-tilt { transform: rotate(-6deg); }
  .tok-col { width: 34px; height: 30px; margin-top: -4px; background: linear-gradient(90deg, #7d8592, #eef1f5 45%, #6f7683); border-top: 6px solid #dfe3ea; border-bottom: 6px solid #6c7380; position: relative; }
  .tok-col::after { content: ''; position: absolute; left: 0; right: 0; top: 4px; height: 2px; background: #c6ff3d; box-shadow: 0 0 6px #c6ff3d; }
  .tok-base { width: 70px; height: 10px; border-radius: 50%; background: radial-gradient(#b9bfca, #6f7683); margin-top: -2px; }
  .tok-name { margin-top: 8px; max-width: 112px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--display); font-size: 13px; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,.07); color: #cfd8e3; border: 1px solid rgba(255,255,255,.12); }
  .tok-name.won { color: #c6ff3d; border-color: rgba(198,255,61,.7); background: rgba(198,255,61,.1); }
  @keyframes tokSpin { to { transform: rotateY(360deg); } }
  @keyframes tokRing { to { transform: rotate(360deg); } }
  @keyframes tokPulse { 50% { opacity: .65; transform: scale(.92); } }
  @keyframes tokShine { 0%, 40% { background-position: -60px 0; } 80%, 100% { background-position: 60px 0; } }
  @media (max-width: 640px) { .tok-band { grid-template-columns: 1fr; padding: 16px; } .tok-peds { justify-content: center; } .tok-band p { font-size: 14px; } }
  @media (prefers-reduced-motion: reduce) { .tok-coin, .tok-ring, .tok-spin::before, .tok-coin::after { animation: none !important; } }
""".replace('%MARK%', MARK)

PED = """<div class="tok-ped"><div class="tok-spin"><span class="tok-ring r2"></span><span class="tok-ring"></span><div class="tok-tilt"><div class="tok-coin"><i class="m m1"></i><i class="m m2"></i><i class="f"></i><i class="b"></i></div></div></div><div class="tok-col"></div><div class="tok-base"></div><div class="tok-name" id="tokN%d">Unclaimed</div></div>"""
HTML = """
    <section class="tok-band" id="tokBand" role="button" tabindex="0" aria-labelledby="tokTitle"><div><span class="tok-kick">The rarest thing in Pulsebox</span><h2 id="tokTitle">Pulse Tokens</h2><p id="tokLine">Only 2 will ever exist, in the whole world. Find one in Pulse Chests and your name goes on its pedestal forever. (5 Update Tickets and 5 Wish Tickets are hiding in there too.)</p><span class="tok-go">Hunt for one &rsaquo;</span></div><div class="tok-peds" aria-label="The two Pulse Tokens">""" + PED % 1 + PED % 2 + """<div class="tok-count" id="tokCount" hidden></div></div></section>"""

JS = """<script>
/* Pulse Tokens: who found the two (GET /api/token, cached a minute), and the band follows the hero (hidden on topic pages) */
(() => {
  const band = document.getElementById('tokBand'); if (!band) return;
  const open = () => { if (typeof go === 'function') go('#pulse-chests'); else location.hash = '#pulse-chests'; };
  band.addEventListener('click', open);
  band.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  const hero = document.getElementById('hero');
  if (hero) { const sync = () => { band.hidden = hero.hidden; }; new MutationObserver(sync).observe(hero, { attributes: true, attributeFilter: ['hidden'] }); sync(); }
  fetch('/api/token').then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !Array.isArray(j.owners)) return;
    const cnt = document.getElementById('tokCount'); if (cnt && typeof j.chests === 'number') { cnt.textContent = '📦 ' + j.chests.toLocaleString() + ' chests opened worldwide'; cnt.hidden = false; }
    for (const o of j.owners) { const el = document.getElementById('tokN' + o.n); if (el) { el.textContent = o.name; el.title = 'Pulse Token #' + o.n + ': ' + o.name; el.classList.add('won'); } }
    const goEl = band.querySelector('.tok-go'); if (goEl && j.left === 0) goEl.textContent = 'Play Pulse Chests \u203a';
    const line = document.getElementById('tokLine');
    if (line) line.textContent = j.left === 0 ? 'Both Pulse Tokens have been found. Gone forever. These two names stay on the pedestals.' : j.left === 1 ? 'Only 2 will ever exist. One is already taken. The last one is still out there in Pulse Chests.' : line.textContent;
  }).catch(() => {});
})();
</script>
"""

a = '    <section class="hero" id="hero"'
assert s.count(a) == 1
i = s.index(a); j = s.index('</section>', i) + len('</section>')
s = s[:j] + HTML + s[j:]
a = '</style>'
assert a in s
s = s.replace(a, CSS + a, 1)
# (the hub page has no closing body tag: its last script is the end of the file)
i = s.rfind('</body>')
s = s[:i] + JS + s[i:] if i >= 0 else s.rstrip('\n') + '\n' + JS
open(p, 'w', encoding='utf8').write(s)
print('hub-token: pedestals added')
