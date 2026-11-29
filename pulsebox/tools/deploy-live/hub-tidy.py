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
  '<button class="xcard lb" type="button" id="xLb"><span class="xi" aria-hidden="true">🏆</span><span><b>Leaderboard</b><small>Top 100 players. Where do you rank?</small></span></button>'
  '<button class="xcard el" type="button" id="xEl"><span class="xi" aria-hidden="true">👑</span><span><b>Elite games</b><small>Exclusive games, coming soon</small></span></button></section>\n'
  '    <section class="actions" id="actions" aria-label="Find a game fast"></section>\n'
  '    <div id="shelves"></div>\n')
r('    <section class="site-stats" id="siteStats"', '    <details class="more-info"><summary>About Pulsebox and live stats</summary>\n    <section class="site-stats" id="siteStats"')
i = s.index('<section class="learning-intro"'); j = s.index('</section>', i) + len('</section>'); s = s[:j] + '\n    </details>' + s[j:]

# ---- the daily challenge card goes in the slim row; topic pages hide the row
r("    top.prepend(card);\n    const d = today(), id = dailyGame(d)", "    ($('extras') || top).prepend(card);\n    const d = today(), id = dailyGame(d)")
r("$('eliteBand').hidden = !!tm; $('lbBand').hidden = !!tm;", "$('eliteBand').hidden = !!tm; $('lbBand').hidden = !!tm; $('extras').hidden = !!tm;")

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

# ---- the slim cards' clicks
r("function renderHome() { renderFinder();",
  "{ const lb = $('xLb'), el = $('xEl'); if (lb) lb.addEventListener('click', () => go('#leaderboard')); if (el) el.addEventListener('click', () => go('#elite')); }\nfunction renderHome() { renderFinder();")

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
  .extras { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr); gap: 12px; margin: 26px 0 14px; align-items: stretch; }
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
  @media (max-width: 860px) { .extras { grid-template-columns: 1fr 1fr; } .extras .daily-card { grid-column: 1 / -1; } }
  @media (max-width: 420px) { .xcard { padding: 12px; gap: 9px; } .xcard .xi { font-size: 26px; } .xcard b { font-size: 15px; } .xcard small { font-size: 12px; } }
  .actions { margin-bottom: 8px; } .act { padding: 12px 16px !important; }
  .more-info { margin: 40px 0 10px; border: 1px solid var(--edge); border-radius: 16px; background: var(--panel); }
  .more-info > summary { cursor: pointer; padding: 16px 20px; font-family: var(--display); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); list-style: none; }
  .more-info > summary::after { content: ' ▾'; } .more-info[open] > summary::after { content: ' ▴'; }
  .more-info > section { margin: 0 16px 16px; }
'''
k = s.rindex('</style>'); s = s[:k] + css + s[k:]
open(p, 'w', encoding='utf8').write(s)
print('hub tidied')
