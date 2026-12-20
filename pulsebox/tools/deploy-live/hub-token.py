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
  .tok-band h2, .tok-band p.tok-does { font-family: 'Bungee', var(--display); }
  .tok-band p.tok-does { margin: 2px 0 8px; color: #fff; font-weight: 400; font-size: clamp(18px, 2vw, 23px); line-height: 1.25; max-width: 34ch; }
  .tok-does span { color: #c6ff3d; text-transform: uppercase; letter-spacing: .04em; }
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
  /* the worldwide announcement when a world prize is found */
  .tok-pop { position: fixed; left: 50%; top: 14px; z-index: 9999; transform: translate(-50%, -140%); transition: transform .5s cubic-bezier(.2,1.4,.4,1); width: min(560px, 94vw); display: grid; grid-template-columns: 64px 1fr 34px; gap: 14px; align-items: center; padding: 14px 16px; border-radius: 20px; cursor: pointer;
    background: linear-gradient(135deg, #18230b, #0c1118); border: 2px solid var(--pc, #c6ff3d); box-shadow: 0 0 0 4px rgba(0,0,0,.25), 0 0 40px color-mix(in srgb, var(--pc, #c6ff3d) 55%, transparent), 0 18px 50px rgba(0,0,0,.55); }
  .tok-pop.on { transform: translate(-50%, 0); }
  .tok-pop .ti { font-size: 44px; text-align: center; animation: tokPulse 1s ease-in-out infinite; }
  .tok-pop small { display: block; font-family: var(--display); letter-spacing: .14em; text-transform: uppercase; font-size: 12px; color: #29e0ff; }
  .tok-pop b { display: block; font-family: var(--display); font-size: clamp(17px, 2.4vw, 21px); line-height: 1.15; color: var(--pc, #c6ff3d); }
  .tok-pop span { display: block; color: #cfd8e3; font-size: 13px; margin-top: 3px; }
  .tok-pop button { width: 34px; height: 34px; border-radius: 10px; border: 0; background: rgba(255,255,255,.1); color: #fff; font-size: 16px; cursor: pointer; }
  /* the owner's pinned inbox of ticket requests */
  .tok-inbox { margin: 14px 0 4px; padding: 16px 18px; border-radius: 20px; background: linear-gradient(135deg, #1b1430, #0e0b1a); border: 2px solid #ffd23f; box-shadow: 0 0 30px rgba(255,210,63,.18); }
  .tok-inbox[hidden] { display: none; }
  .tok-inbox h2 { margin: 0 0 4px; font-family: var(--display); text-transform: uppercase; font-size: 22px; color: #ffd23f; display: flex; gap: 10px; align-items: center; }
  .tok-inbox h2 i { font-style: normal; font-size: 13px; padding: 3px 9px; border-radius: 999px; background: #ff5fd2; color: #fff; }
  .tok-inbox > p { margin: 0 0 10px; color: var(--muted); font-size: 13px; }
  .tok-req { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: start; padding: 12px; border-radius: 14px; background: rgba(255,255,255,.05); margin-top: 8px; }
  .tok-req.done { opacity: .5; }
  .tok-req h3 { margin: 0; font-family: var(--display); font-size: 16px; color: #fff; }
  .tok-req h3 em { font-style: normal; color: var(--rc); margin-right: 6px; }
  .tok-req q { display: block; margin-top: 6px; color: #f0f4ff; font-size: 15px; line-height: 1.45; white-space: pre-wrap; quotes: none; }
  .tok-req .wait { color: var(--muted); font-style: italic; font-size: 14px; margin-top: 6px; }
  .tok-req button { font-family: var(--display); font-size: 14px; border: 0; border-radius: 10px; padding: 8px 12px; cursor: pointer; background: #c6ff3d; color: #0a0c12; white-space: nowrap; }
  .tok-req.done button { background: rgba(255,255,255,.15); color: #fff; }
  @keyframes tokSpin { to { transform: rotateY(360deg); } }
  @keyframes tokRing { to { transform: rotate(360deg); } }
  @keyframes tokPulse { 50% { opacity: .65; transform: scale(.92); } }
  @keyframes tokShine { 0%, 40% { background-position: -60px 0; } 80%, 100% { background-position: 60px 0; } }
  @media (max-width: 640px) { .tok-band { grid-template-columns: 1fr; padding: 16px; } .tok-peds { justify-content: center; } .tok-band p { font-size: 14px; } }
  @media (prefers-reduced-motion: reduce) { .tok-coin, .tok-ring, .tok-spin::before, .tok-coin::after { animation: none !important; } }
""".replace('%MARK%', MARK)

PED = """<div class="tok-ped"><div class="tok-spin"><span class="tok-ring r2"></span><span class="tok-ring"></span><div class="tok-tilt"><div class="tok-coin"><i class="m m1"></i><i class="m m2"></i><i class="f"></i><i class="b"></i></div></div></div><div class="tok-col"></div><div class="tok-base"></div><div class="tok-name" id="tokN%d">Unclaimed</div></div>"""
HTML = """
    <section class="tok-band" id="tokBand" role="button" tabindex="0" aria-labelledby="tokTitle"><div><span class="tok-kick">The rarest thing in Pulsebox</span><h2 id="tokTitle">Pulse Tokens</h2><p class="tok-does"><span>What it does:</span> think of ANY game and we will make it and put it on Pulsebox. Not only that, but your name will be on one of these plaques forever!</p><p id="tokLine">Only 2 will ever exist, in the whole world. Every chest in Pulse Chests has a chance. (5 Update Tickets and 5 Wish Tickets are hiding in there too.)</p><span class="tok-go">Hunt for one &rsaquo;</span></div><div class="tok-peds" aria-label="The two Pulse Tokens">""" + PED % 1 + PED % 2 + """<div class="tok-count" id="tokCount" hidden></div></div></section>"""

JS = """<script>
/* Pulse Tokens: who found the two (GET /api/token, cached a minute), and the band follows the hero (hidden on topic pages) */
(() => {
  const band = document.getElementById('tokBand'); if (!band) return;
  // the band's display font (Bungee), loaded only for this band
  try { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Bungee&display=swap'; document.head.appendChild(l); } catch (e) {}
  const open = () => { if (typeof go === 'function') go('#pulse-chests'); else location.hash = '#pulse-chests'; };
  band.addEventListener('click', open);
  band.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  const hero = document.getElementById('hero');
  if (hero) { const sync = () => { band.hidden = hero.hidden; }; new MutationObserver(sync).observe(hero, { attributes: true, attributeFilter: ['hidden'] }); sync(); }
  // ---- a worldwide announcement when someone finds a world prize (every open Pulsebox page checks every 90 s)
  const NAMES = { token: ['Pulse Token', 2, '🏆', '#c6ff3d'], update: ['Update Ticket', 5, '🎟️', '#ffd23f'], wish: ['Wish Ticket', 5, '⭐', '#b46bff'] };
  const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let seen = null, popQ = [], popOn = false;
  try { seen = JSON.parse(localStorage.getItem('pbx-wp-seen') || 'null'); } catch (e) {}
  function popNext() {
    if (popOn || !popQ.length) return; popOn = true;
    const r = popQ.shift(), [nm, total, icon, col] = NAMES[r.kind] || NAMES.token, d = document.createElement('div');
    d.className = 'tok-pop'; d.style.setProperty('--pc', col);
    d.innerHTML = `<div class="ti">${icon}</div><div><small>🌍 Worldwide announcement</small><b>${esc(r.name)} just found ${nm} #${r.n} of ${total}!</b><span>${r.kind === 'token' ? (r.n >= 2 ? 'Both Pulse Tokens are gone forever.' : 'Only one Pulse Token is left in the world.') : 'Hunt for the rest in Pulse Chests.'}</span></div><button aria-label="Close">✕</button>`;
    document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('on')));
    const close = () => { d.classList.remove('on'); setTimeout(() => { d.remove(); popOn = false; popNext(); }, 500); };
    d.querySelector('button').onclick = e => { e.stopPropagation(); close(); };
    d.onclick = () => { close(); open(); };
    setTimeout(close, 12000);
  }
  function announce(j) {
    if (!j || !Array.isArray(j.recent)) return;
    const keys = j.recent.map(r => r.kind + '#' + r.n), now = Date.now();
    if (!seen) { seen = keys.filter((k, i) => now - j.recent[i].at > 15 * 60000); }
    for (const r of j.recent.slice().reverse()) { const k = r.kind + '#' + r.n; if (!seen.includes(k)) { seen.push(k); if (now - r.at < 24 * 3600000) popQ.push(r); } }
    try { localStorage.setItem('pbx-wp-seen', JSON.stringify(seen.slice(-40))); } catch (e) {}
    popNext();
  }
  setInterval(() => { if (!document.hidden) fetch('/api/token').then(r => r.ok ? r.json() : null).then(announce).catch(() => {}); }, 90000);

  // ---- the owner's pinned inbox: every ticket request, on the home page, for the PhilioTHeGOAT account only
  const box = document.getElementById('tokInbox');
  async function tokOf() { try { return window.pbxToken ? await window.pbxToken() : null; } catch (e) { return null; } }
  async function loadInbox(tries) {
    const tk = await tokOf();
    // (signing in can take a while: keep checking, every 3 s for the first minute, then every 20 s)
    if (!tk) { setTimeout(() => loadInbox(tries - 1), tries > 0 ? 3000 : 20000); return; }
    let j = null; try { const r = await fetch('/api/token/inbox', { method: 'POST', headers: { authorization: 'Bearer ' + tk } }); if (r.status === 403) return; j = r.ok ? await r.json() : null; } catch (e) {}
    if (!j || !box) return;
    const req = j.items, open2 = req.filter(i => !i.done);
    box.hidden = false;
    box.innerHTML = `<h2>📬 Prize requests ${open2.length ? `<i>${open2.length} new</i>` : ''}</h2><p>Pinned for you, PhilioTHeGOAT. Pulse Token winners send the game they want made; Update and Wish Ticket winners write what they want.${j.items.some(i => i.kind === 'token') ? ' Pulse Tokens found: ' + j.items.filter(i => i.kind === 'token').map(i => '#' + i.n + ' ' + esc(i.name)).join(', ') + '.' : ''}</p>`
      + (req.length ? req.map(i => `<div class="tok-req ${i.done ? 'done' : ''}" style="--rc:${NAMES[i.kind][3]}"><div><h3><em>${NAMES[i.kind][2]} ${NAMES[i.kind][0]} #${i.n}</em>${esc(i.name)} · ${new Date(i.at).toLocaleDateString()}</h3>${i.note ? `<q>${esc(i.note)}</q>` : '<div class="wait">Won, but no request written yet.</div>'}</div><button data-k="${i.kind}" data-n="${i.n}" data-d="${i.done ? 0 : 1}">${i.done ? 'Undo' : 'Done ✓'}</button></div>`).join('') : '<p style="margin:8px 0 0;color:#cfd8e3">No ticket winners yet. When someone wins one, their request shows up right here.</p>');
    box.querySelectorAll('button[data-k]').forEach(b => b.onclick = async () => { const t2 = await tokOf(); await fetch('/api/token/done', { method: 'POST', headers: { authorization: 'Bearer ' + t2, 'content-type': 'application/json' }, body: JSON.stringify({ kind: b.dataset.k, n: +b.dataset.n, done: b.dataset.d === '1' }) }).catch(() => {}); loadInbox(0); });
  }
  loadInbox(20); setInterval(() => { if (!document.hidden && box && !box.hidden) loadInbox(1); }, 120000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && box && box.hidden) loadInbox(1); });
  window.addEventListener('pbx-signed-in', () => loadInbox(10));

  fetch('/api/token').then(r => r.ok ? r.json() : null).then(j => {
    announce(j);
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
# the owner's inbox goes at the very top of the home page, above the games of the day
s = s.replace(a, '    <section class="tok-inbox" id="tokInbox" hidden aria-label="Ticket requests"></section>\n' + a, 1)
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
