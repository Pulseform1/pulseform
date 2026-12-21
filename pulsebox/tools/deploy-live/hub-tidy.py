#!/usr/bin/env python3
"""A tidier home page for the live hub (applied by build.sh to public/index.html).
- The top: the featured carousel, then search and one row of topic chips that open each topic.
- Three slim cards (daily challenge, leaderboard, Elite) in place of three big banners.
- Fewer rows with no repeats: a game shows in at most two rows. One trailer carousel; "Start with these" is gone.
- The bottom "What do you want to play?" box and the big "Play with friends" banner are gone (their jobs are in the chips,
  the top search, the actions row and the top bar); the stats and the about text fold into one closed box at the bottom.
"""
import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
def r(a, b, n=1):
    global s
    assert s.count(a) == n, ('hub-tidy: expected %d of' % n, a[:90], s.count(a)); s = s.replace(a, b)

# ---- page layout: search into the top, slim cards after the trending rows, the bottom folded
i = s.index('        <label class="big-search" for="q2">'); j = s.index('</label>', i) + len('</label>\n')
search = s[i:j]; s = s[:i] + s[j:]
r('    <div class="home-top">\n      <p class="pulse-line" id="pulseLine" hidden></p>\n      <nav class="chips" id="chips" aria-label="Jump to a category"></nav>\n    </div>\n',
  '    <div class="home-top">\n' + search.replace('<label class="big-search"', '<label class="big-search top-search"') +
  '      <p class="pulse-line" id="pulseLine" hidden></p>\n      <nav class="chips" id="chips" aria-label="Browse by topic"></nav>\n    </div>\n')
r('    <div id="trendTop"></div>\n    <section class="actions" id="actions" aria-label="Find a game fast"></section>\n    <div class="home-top">',
  '    <div class="home-top">')
r('    <div id="shelves"></div>\n',
  '    <div id="trendTop"></div>\n'
  '    <section class="extras" id="extras" aria-label="Challenges and more">'
  '<div class="xcard lb xlb" id="xLb" role="button" tabindex="0" aria-label="Leaderboard: see the top 100"><div class="xh"><span class="xi" aria-hidden="true">🏆</span><span><b>Leaderboard</b><small>The top 10 right now. Where do you rank?</small></span><span class="xgo">Top 100 ›</span></div><div class="xlb-list" id="xLbList"><div class="r dim">Loading the board…</div></div></div>'
  '<button class="xcard el" type="button" id="xEl"><span class="xi" aria-hidden="true">👑</span><span><b>Elite games</b><small>Exclusive games, coming soon</small></span></button></section>\n'
  '    <section class="actions" id="actions" aria-label="Find a game fast"></section>\n'
  '    <div id="shelves"></div>\n'
  '    <section class="week-count" id="weekCount" hidden aria-label="Plays this week"><span class="wc-dot" aria-hidden="true"></span><span class="wc-v" id="wcV">0</span><span class="wc-l">plays this week<small>since Monday</small></span><div class="wc-bars" id="wcBars" aria-hidden="true"></div></section>\n')
i = s.index('    <section class="site-stats" id="siteStats"'); j = s.index('</section>', s.index('<section class="learning-intro"')) + len('</section>\n')
about = s[i:j]; s = s[:i] + s[j:]
r('  <main id="home" class="home">\n', '  <main id="home" class="home">\n    <details class="more-info" id="moreInfo"><summary>About Pulsebox and live stats</summary>\n' + about + '    </details>\n')

# ---- the daily challenge card goes in the slim row; topic pages hide the row
r("    top.prepend(card);\n    const d = today(), id = dailyGame(d)", "    ($('extras') || top).prepend(card);\n    const d = today(), id = dailyGame(d)")
r("$('eliteBand').hidden = !!tm; $('lbBand').hidden = !!tm;", "$('eliteBand').hidden = !!tm; $('lbBand').hidden = !!tm; $('extras').hidden = !!tm; $('moreInfo').hidden = !!tm; $('weekCount').classList.toggle('off', !!tm);")

# ---- chips: every topic, each opening its page
a = s.index('function renderChips() {'); b = s.index('function shelf(id, title, games, soon, o = {}) {')
s = s[:a] + '''function renderChips() {
  const box = $('chips'); box.innerHTML = '';
  const cats = [['🎮', 'All games', '#t-all', '#c6ff3d', GAMES.length], ['🆕', 'New', '#new', '#c6ff3d', newlyAdded().length]];
  CATEGORIES.forEach(c => { const n = GAMES.filter(g => inTopic(g, c)).length; if (n) cats.push([TOPICS[c][0], c, '#t-' + c.toLowerCase(), TOPICS[c][1], n]); });
  cats.forEach(([em, label, hash, col, n]) => {
    const b = document.createElement('button'); b.className = 'chip jc'; b.type = 'button'; b.style.setProperty('--c', col);
    b.innerHTML = '<span class="je"></span><span class="jl"></span><span class="jn"></span>'; b.querySelector('.je').textContent = em; b.querySelector('.jl').textContent = label; b.querySelector('.jn').textContent = n;
    b.addEventListener('click', () => go(hash)); box.append(b);
  });
}
''' + s[b:]

# ---- rows: no game in more than two; friends first; one trailer carousel after it; no "Start with these"
r("  const newly = newlyAdded(), nsh = shelf(", "  const seenN = new Map(), mark = l => { l.forEach(g => seenN.set(g.id, (seenN.get(g.id) || 0) + 1)); return l; }, fresh2 = l => l.filter(g => (seenN.get(g.id) || 0) < 2);\n  mark(order.slice(0, 10)); mark(newlyAdded().slice(0, 12));\n  const newly = newlyAdded(), nsh = shelf(")
r("  box.append(spotlight('shelf-new', '🎬 New game trailers', fresh, { pill: addedLabel }));\n", "")
r("  MOOD_ORDER.forEach((k, n) => {\n    const list = moodList(k); if (list.length < 3) return;\n    const sh = shelf('shelf-mood-' + k, MOODS[k][0] + ' ' + MOODS[k][1], list.slice(0, 8),",
  "  ['friends', ...MOOD_ORDER.filter(k => k !== 'friends')].forEach((k, n) => {\n    const list = moodList(k), show = mark(fresh2(list).slice(0, 8)); if (show.length < 3) return;\n    const sh = shelf('shelf-mood-' + k, MOODS[k][0] + ' ' + MOODS[k][1], show,")
r("    if (n === 1 && fresh0.length >= 3) box.append(spotlight('shelf-spot', recent.length ? '🎯 You haven\\'t played these yet' : '🎯 Start with these', fresh0));\n",
  "    if (n === 0 && fresh.length) box.append(spotlight('shelf-new', '🎬 New game trailers', fresh, { pill: addedLabel }));\n")

# ---- the leaderboard card is painted with the board
r("        <button class=\"lb-go\" type=\"button\" tabindex=\"-1\">See the top 100</button></div>`; };",
  "        <button class=\"lb-go\" type=\"button\" tabindex=\"-1\">See the top 100</button></div>`;\n      const xl = $('xLbList'), t10 = (B && B.top || []).slice(0, 10); if (xl) xl.innerHTML = t10.length ? t10.map(p => `<div class=\"r${p.rank <= 3 ? ' top' : ''}\"><span class=\"m\">${medal(p.rank)}</span><span class=\"lvt\">${p.level}</span><span class=\"n\">${esc(p.name)}</span><span class=\"s\">${num(p.score)}</span></div>`).join('') : '<div class=\"r dim\">Be the first on the board</div>'; };")

# ---- the weekly counter: filled with the same numbers as the stats, counting up when it comes into view
r("  $('siteStats').hidden = false;\n}", "  $('siteStats').hidden = false;\n  weekCounter(week.plays, days);\n}")

# ---- the slim cards' clicks
r("function renderHome() { renderFinder();",
  "{ const lb = $('xLb'), el = $('xEl'); if (lb) { lb.addEventListener('click', () => go('#leaderboard')); lb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('#leaderboard'); } }); } if (el) el.addEventListener('click', () => go('#elite')); }\nfunction weekCounter(v, days) {\n  const el = $('weekCount'); if (!el) return; el.hidden = false; el.dataset.to = v;\n  const max = Math.max(1, ...days.map(x => x.plays)); $('wcBars').innerHTML = days.map(x => '<i' + (x.future ? ' class=\"later\"' : '') + ' style=\"height:' + (x.future ? 12 : Math.max(12, Math.round(x.plays / max * 100))) + '%\"></i>').join('');\n  const run = () => { const out = $('wcV'), from = +(out.dataset.v || 0), to = +el.dataset.to; out.dataset.v = to; if (from === to) { out.textContent = to.toLocaleString('en-US'); return; } const t0 = performance.now(); (function step(now) { const k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 3); out.textContent = Math.round(from + (to - from) * e).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(step); })(t0); };\n  if (el.dataset.seen) return run();\n  if (!window.IntersectionObserver) { el.dataset.seen = 1; return run(); }\n  if (!el._io) { el._io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { el.dataset.seen = 1; el._io.disconnect(); run(); } }, { threshold: .6 }); el._io.observe(el); }\n}\nfunction renderHome() { renderFinder();")

# ---- the bottom bar's Search goes to the search box at the top; while searching, the slim cards and actions step aside
r("$('finder').scrollIntoView({ block: 'start' }); $('q2').focus();", "$('q2').closest('label').scrollIntoView({ block: 'center' }); $('q2').focus();")
r("function renderShelves() {\n  const box = $('shelves'); box.innerHTML = '';", "function renderShelves() {\n  const box = $('shelves'); box.innerHTML = ''; { const qq = !!query.trim(); if (qq || !topic) { $('extras').hidden = qq || !!topic; $('actions').hidden = qq || !!topic; } }")

# ---- styles
css = '''
  /* hub tidy */
  #eliteBand, #lbBand, #finder, #friendsBand, #chipsLab { display: none !important; }
  .top-search { margin: 0; padding: 10px 16px; }
  @media (min-width: 701px) { .top-search { display: none; } }
  .chips { display: flex !important; flex-wrap: wrap !important; overflow-x: auto; scrollbar-width: none; grid-auto-flow: unset; }
  @media (max-width: 760px) { .chips { flex-wrap: nowrap !important; } }
  .chips::-webkit-scrollbar { display: none; }
  .chips .jc { flex: 0 0 auto; }
  .extras { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); grid-template-areas: 'daily lb' 'el lb'; gap: 12px; margin: 26px 0 14px; align-items: stretch; }
  .extras .daily-card { grid-area: daily; } #xLb { grid-area: lb; } #xEl { grid-area: el; }
  .xlb { flex-direction: column; align-items: stretch; gap: 10px; }
  .xlb .xh { display: flex; align-items: center; gap: 12px; } .xlb .xh > span:nth-child(2) { flex: 1; min-width: 0; }
  .xlb .xgo { flex: none; font-family: var(--display); font-weight: 800; font-size: 14px; color: #1a1406; background: #ffd65a; border-radius: 999px; padding: 6px 14px; }
  .xlb-list { display: grid; grid-template-rows: repeat(5, auto); grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); column-gap: 10px; row-gap: 6px; }
  .xlb-list .r { display: flex; align-items: center; gap: 7px; min-width: 0; padding: 5px 9px; border-radius: 10px; background: rgba(0,0,0,.32); box-shadow: 0 0 0 1px rgba(255,214,90,.14) inset; font-weight: 800; font-size: 13px; }
  .xlb-list .r.top { box-shadow: 0 0 0 1px rgba(255,214,90,.4) inset; } .xlb-list .r.dim { color: var(--muted); grid-row: 1; }
  .xlb-list .m { width: 22px; text-align: center; flex: none; } .xlb-list .n { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .xlb-list .s { flex: none; color: #ffd65a; font-family: var(--display); }
  .xlb-list .lvt { min-width: 24px; height: 22px; font-size: 12px; padding: 0 4px; } .xlb-list .lvt::before { font-size: 7px; }
  @media (max-width: 560px) { .xlb-list { grid-template-rows: none; grid-auto-flow: row; } .xlb .xgo { padding: 5px 10px; font-size: 13px; } }
  .xcard { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 18px; border: 1px solid rgba(255,255,255,.14); color: var(--text); text-align: left; cursor: pointer; font: inherit; transition: transform .2s ease, filter .2s ease; }
  .xcard:hover { transform: translateY(-2px); filter: brightness(1.1); }
  .xcard .xi { font-size: 32px; line-height: 1; }
  .xcard b { display: block; font-family: var(--display); font-size: 18px; letter-spacing: .03em; text-transform: uppercase; }
  .xcard small { display: block; color: var(--muted); font-size: 13px; font-weight: 600; margin-top: 2px; }
  .xcard.lb { background: linear-gradient(135deg, rgba(255,196,40,.22), rgba(255,140,0,.06)); border-color: rgba(255,200,60,.42); }
  .xcard.el { background: linear-gradient(135deg, rgba(160,96,255,.26), rgba(80,60,200,.07)); border-color: rgba(180,130,255,.42); }
  .extras .daily-card { grid-template-columns: 64px minmax(0, 1fr) !important; gap: 14px; margin: 0; padding: 12px 14px; border-radius: 18px; text-align: left; }
  .extras .daily-card .dc-art { width: 64px !important; height: 64px !important; }
  .extras .daily-card h2 { font-size: 22px; margin: 2px 0; } .extras .daily-card p { font-size: 13px; margin: 0 0 8px; }
  .extras .dc-board { display: none; } .extras .dc-lab { font-size: 11px; } .extras .dc-go { padding: 8px 14px; font-size: 14px; } .extras .dc-streak { font-size: 13px; }
  @media (max-width: 860px) { .extras { grid-template-columns: 1fr; grid-template-areas: 'daily' 'lb' 'el'; } }
  @media (max-width: 420px) { .xcard { padding: 12px; gap: 9px; } .xcard .xi { font-size: 26px; } .xcard b { font-size: 15px; } .xcard small { font-size: 12px; } }
  .actions { margin-bottom: 8px; } .act { padding: 12px 16px !important; }
  .week-count { display: flex; align-items: center; justify-content: center; gap: 14px; width: fit-content; max-width: 100%; margin: 30px auto 8px; padding: 12px 22px; border-radius: 999px; background: linear-gradient(135deg, rgba(41,224,255,.16), rgba(41,224,255,.04)); border: 1px solid rgba(41,224,255,.38); box-shadow: 0 0 34px rgba(41,224,255,.12); }
  .week-count[hidden], .week-count.off { display: none; }
  .wc-dot { width: 10px; height: 10px; flex: none; border-radius: 50%; background: var(--cyan); box-shadow: 0 0 10px var(--cyan); animation: wcPulse 1.6s ease-in-out infinite; } @keyframes wcPulse { 50% { opacity: .35; } }
  .wc-v { font-family: var(--display); font-weight: 800; font-size: 32px; line-height: 1; color: #fff; font-variant-numeric: tabular-nums; }
  .wc-l { display: flex; flex-direction: column; font-family: var(--display); font-weight: 700; text-transform: uppercase; letter-spacing: .07em; font-size: 13px; line-height: 1.25; color: var(--cyan); }
  .wc-l small { font-family: inherit; color: var(--muted); font-size: 11px; letter-spacing: .04em; text-transform: none; font-weight: 600; }
  .wc-bars { display: flex; align-items: flex-end; gap: 3px; height: 30px; padding-left: 4px; } .wc-bars i { display: block; width: 6px; border-radius: 3px; background: var(--cyan); opacity: .85; } .wc-bars i.later { opacity: .18; }
  .more-info { margin: 0 0 18px; border: 1px solid var(--edge); border-radius: 16px; background: var(--panel); }
  .more-info > summary { cursor: pointer; padding: 16px 20px; font-family: var(--display); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); list-style: none; }
  .more-info > summary::after { content: ' ▾'; } .more-info[open] > summary::after { content: ' ▴'; }
  .more-info > section { margin: 0 16px 16px; }
'''

# ---- the weekly counter's bars are days you can click: the big number shows that day's plays, click again for the week
old_bars = """  const max = Math.max(1, ...days.map(x => x.plays)); $('wcBars').innerHTML = days.map(x => '<i' + (x.future ? ' class="later"' : '') + ' style="height:' + (x.future ? 12 : Math.max(12, Math.round(x.plays / max * 100))) + '%"></i>').join('');"""
new_bars = """  const max = Math.max(1, ...days.map(x => x.plays)), dn = (d, o) => { const t = new Date(d + 'T12:00:00Z'); return isNaN(t) ? d : t.toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o)); };
  el._days = days; el._dn = dn; el._week = v; if (el._pick === undefined) el._pick = -1;
  $('wcBars').innerHTML = days.map((x, i) => '<button type="button" class="wcb' + (x.future ? ' later' : '') + (i === el._pick ? ' on' : '') + '" data-i="' + i + '" aria-label="' + dn(x.d, { weekday: 'long', month: 'short', day: 'numeric' }) + ': ' + (x.future ? 'still to come' : x.plays.toLocaleString('en-US') + ' plays') + '"' + (x.future ? ' disabled' : '') + '><i style="height:' + (x.future ? 12 : Math.max(12, Math.round(x.plays / max * 100))) + '%"></i><span>' + dn(x.d, { weekday: 'narrow' }) + '</span></button>').join('');
  $('wcBars').removeAttribute('aria-hidden');
  if (!el._wcb) { el._wcb = 1; $('wcBars').addEventListener('click', e => { const b = e.target.closest('.wcb'); if (!b || b.disabled) return; e.stopPropagation(); const i = +b.dataset.i; wcPick(i === el._pick ? -1 : i); }); document.addEventListener('click', e => { if (el._pick >= 0 && !e.target.closest('#weekCount')) wcPick(-1); }); }
  if (el._pick >= 0) { wcPick(el._pick); return; }"""
assert s.count(old_bars) == 1, 'bars line'
s = s.replace(old_bars, new_bars)
fn = """function wcPick(i) {
  const el = $('weekCount'), out = $('wcV'), lab = el.querySelector('.wc-l'), d = i >= 0 ? el._days[i] : null; el._pick = d ? i : -1;
  el.querySelectorAll('.wcb').forEach(b => b.classList.toggle('on', +b.dataset.i === el._pick)); el.classList.toggle('picked', !!d);
  if (d) { lab.innerHTML = 'plays on ' + el._dn(d.d, { weekday: 'long' }) + '<small>' + el._dn(d.d, { month: 'long', day: 'numeric' }) + ' · tap again for the week</small>'; }
  else lab.innerHTML = 'plays this week<small>since Monday</small>';
  const from = +(out.dataset.v || 0), to = d ? d.plays : el._week; out.dataset.v = to; const t0 = performance.now();
  (function step(now) { const k = Math.min(1, (now - t0) / 500), e = 1 - Math.pow(1 - k, 3); out.textContent = Math.round(from + (to - from) * e).toLocaleString('en-US'); if (k < 1) requestAnimationFrame(step); })(t0);
}
function weekCounter(v, days) {"""
assert s.count("function weekCounter(v, days) {") == 1
s = s.replace("function weekCounter(v, days) {", fn)
css += """
  .wc-bars { gap: 4px; height: 44px; align-items: flex-end; }
  .wcb { display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 3px; height: 100%; width: 16px; padding: 0; border: 0; background: none; cursor: pointer; font: inherit; }
  .wcb i { display: block; width: 10px; height: 12%; max-height: calc(100% - 14px); border-radius: 3px; background: var(--cyan); opacity: .75; transition: opacity .15s, transform .15s, box-shadow .15s; }
  .wcb span { font-family: var(--display); font-size: 10px; font-weight: 700; line-height: 1; color: var(--muted); }
  .wcb:hover i, .wcb:focus-visible i { opacity: 1; transform: scaleX(1.25); }
  .wcb.on i { opacity: 1; background: #fff; box-shadow: 0 0 12px var(--cyan); } .wcb.on span { color: #fff; }
  .wcb.later { cursor: default; } .wcb.later i { opacity: .18; }
  .week-count.picked { border-color: rgba(255,255,255,.55); }
  .wc-l { min-width: 150px; }
  @media (max-width: 560px) { .week-count { flex-wrap: wrap; border-radius: 22px; row-gap: 10px; padding: 12px 16px; } .wc-bars { width: 100%; justify-content: center; gap: 10px; } .wcb { width: 24px; } .wcb i { width: 14px; } .wc-l { min-width: 0; } }
"""
k = s.rindex('</style>'); s = s[:k] + css + s[k:]
open(p, 'w', encoding='utf8').write(s)
print('hub tidied')
