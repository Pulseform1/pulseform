#!/usr/bin/env python3
"""More (and clearer) ways to raise your Pulse Score. Usage: python3 lb-ways.py public/index.html players.js

New ways (each checked by the server like the old ones, and each with a long way to go so nobody runs out):
  days      +15  each different day you play any game                        (up to 400 days)
  weeks     +80  each week you play on 3 or more different days                (up to 60 weeks)
  regulars  +40  each game you've come back to: played it 5 or more times      (up to 90 games)
  rated     +8   each game you've played and rated (thumbs up or down)         (up to 90 games)
  avatar    +150 once, for making your avatar (the server checks its own record of avatars)
The leaderboard's "How the Pulse Score works" turns into cards: what counts, how to do it, the points, and (signed in)
how many you have and what they're worth right now.
"""
import sys
page, pj = sys.argv[1], sys.argv[2]


def rep(s, a, b):
    assert s.count(a) == 1, 'anchor not found once: ' + a[:80]
    return s.replace(a, b)


# ---------------- the server: the new numbers in the Pulse Score ----------------
s = open(pj, encoding='utf8').read(); assert 'regulars' not in s, 'already added'
s = rep(s, "  sessions: 1,       // per game session (counts up to 1,500)\n",
        "  sessions: 1,       // per game session (counts up to 1,500)\n"
        "  days: 15,          // per different day you've played\n"
        "  weeks: 80,         // per week with 3 or more days of play\n"
        "  regulars: 40,      // per game you've played 5 or more times\n"
        "  rated: 8,          // per game you've played and rated\n"
        "  avatar: 150,       // once, for making your avatar (from the server's own avatars table)\n")
s = rep(s, "const CAP = { streak: 150, bestStreak: 150, dailies: 150, beaten: 90, tried: 90, badges: 30, top10: 90, firsts: 90, sessions: 4000 };",
        "const CAP = { streak: 150, bestStreak: 150, dailies: 150, beaten: 90, tried: 90, badges: 30, top10: 90, firsts: 90, sessions: 4000, days: 400, weeks: 60, regulars: 90, rated: 90 };")
s = rep(s, "const GROW = { dailies: [2, 1 / 20], sessions: [60, 15], tried: [20, 6], beaten: [20, 6], badges: [8, 3], top10: [4, 1], firsts: [2, .25], xp: [3000, 900] };",
        "const GROW = { dailies: [2, 1 / 20], sessions: [60, 15], tried: [20, 6], beaten: [20, 6], badges: [8, 3], top10: [4, 1], firsts: [2, .25], xp: [3000, 900], days: [2, 1 / 20], weeks: [1, 1 / 150], regulars: [10, 3], rated: [15, 6] };\n"
        "const NEWK = ['days', 'weeks', 'regulars', 'rated'];   // added later: the first time a player sends one, it isn't held to a growth rate (bounded below instead)")
s = rep(s, "  st.xp = Math.floor(xp); st.bud = {};",
        "  st.xp = Math.floor(xp); st.bud = {};\n"
        "  // the newer ways: they must agree with the rest (no more days than sessions, a regular needs 5 sessions, a rating needs a game played)\n"
        "  st.days = Math.min(n('days', s.days), st.sessions); st.weeks = Math.min(n('weeks', s.weeks), Math.floor(st.days / 3));\n"
        "  st.regulars = Math.min(n('regulars', s.regulars), st.tried, Math.floor(st.sessions / 5)); st.rated = Math.min(n('rated', s.rated), st.tried); st.avatar = s.avatar === 1 ? 1 : 0;\n"
        "  if (!prev || prev.days === undefined) st.days = Math.min(st.days, 60);    // a first claim: the hub only kept the last 60 days\n"
        "  if (!prev || prev.weeks === undefined) st.weeks = Math.min(st.weeks, 9);")
s = rep(s, "  st.level = levelOf(st.xp);",
        "  for (const k of NEWK) if (s[k] === undefined) st[k] = prev ? prev[k] : undefined;   // an older page that doesn't send a newer number: leave it as it was\n  st.level = levelOf(st.xp);")
s = rep(s, "    for (const [k, [cap, per]] of Object.entries(GROW)) {\n",
        "    for (const [k, [cap, per]] of Object.entries(GROW)) {\n      if (prev[k] === undefined && NEWK.includes(k)) { st.bud[k] = cap; continue; }\n")
s = rep(s, "      Object.assign(b, pulseScore(b.s, prev ? JSON.parse(prev.st) : null, prev ? (now - prev.at) / 3600000 : 0));",
        "      this.sql.exec('CREATE TABLE IF NOT EXISTS avatars (uid TEXT PRIMARY KEY, cfg TEXT NOT NULL, at INTEGER NOT NULL)');\n"
        "      b.s = Object.assign({}, b.s, { avatar: this.one('SELECT 1 FROM avatars WHERE uid = ?', b.uid) ? 1 : 0 });   // the avatar bonus comes from the server's records, never the page\n"
        "      Object.assign(b, pulseScore(b.s, prev ? JSON.parse(prev.st) : null, prev ? (now - prev.at) / 3600000 : 0));")
open(pj, 'w', encoding='utf8').write(s)

# ---------------- the page: track the new numbers, send them, explain everything ----------------
s = open(page, encoding='utf8').read(); assert 'goodWeeks' not in s, 'already added'
# a new day of play: count it, and count a week once it has 3 days
s = rep(s, "    e.n++; P.plays++; P.days[d] = (P.days[d] || 0) + 1;",
        "    if (!P.days[d]) { P.dayCount = dayCount() + 1; const wk = weekOf(d); if (!P.wk || P.wk.k !== wk) P.wk = { k: wk, n: 0 }; P.wk.n++; if (P.wk.n === 3) P.goodWeeks = goodWeeks() + 1; }\n"
        "    e.n++; P.plays++; P.days[d] = (P.days[d] || 0) + 1;")
s = rep(s, "  function myStats() {",
        "  /* the newer Pulse Score numbers; players from before them start from the days the hub kept (the last 60) */\n"
        "  function weekOf(d) { const t = new Date(d + 'T12:00:00Z'); return new Date(t - ((t.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); }\n"
        "  function dayCount() { return Math.max(+P.dayCount || 0, Object.keys(P.days).length); }\n"
        "  function goodWeeks() { if (P.goodWeeks != null) return +P.goodWeeks || 0; const w = {}; for (const d of Object.keys(P.days)) { const k = weekOf(d); w[k] = (w[k] || 0) + 1; } return Object.values(w).filter(n => n >= 3).length; }\n"
        "  function myStats() {")
s = rep(s, "badges: Object.keys(P.badges).length, top10: Object.values(P.ranks).filter(r => r <= 10).length, firsts: Object.values(P.ranks).filter(r => r === 1).length, sessions: P.plays, lastPlay: days[days.length - 1] || '' };",
        "badges: Object.keys(P.badges).length, top10: Object.values(P.ranks).filter(r => r <= 10).length, firsts: Object.values(P.ranks).filter(r => r === 1).length, sessions: P.plays, lastPlay: days[days.length - 1] || '',\n"
        "      days: dayCount(), weeks: goodWeeks(), regulars: Object.values(P.games).filter(g => (g.n || 0) >= 5).length, rated: Object.keys(P.rated).filter(id => P.games[id]).length };")
# two devices: keep the bigger counts
s = rep(s, "    o.xp = mx(a.xp, b.xp); o.plays = mx(a.plays, b.plays); o.bestStreak = mx(a.bestStreak, b.bestStreak);",
        "    o.xp = mx(a.xp, b.xp); o.plays = mx(a.plays, b.plays); o.bestStreak = mx(a.bestStreak, b.bestStreak);\n"
        "    if (a.dayCount != null || b.dayCount != null) o.dayCount = mx(a.dayCount, b.dayCount); if (a.goodWeeks != null || b.goodWeeks != null) o.goodWeeks = mx(a.goodWeeks, b.goodWeeks);")
# the explanation: cards in four groups, each with how to do it and your progress
i = s.index("    const how = [['streak',"); j = s.index("\n", s.index("['sessions', 'Each session (up to 1,500)']];")) + 1
s = s[:i] + r"""    /* every way to raise your score: [key, icon, title, how to do it, cap note] in four groups */
    const WAYS = [
      ['Every day', [
        ['streak', '🔥', 'Daily streak', 'Play the Daily Challenge (the featured game of the day on the home page) every day. Each day in a row is worth this much, as long as the streak is alive. Miss a day and it starts again from 0.', 'Biggest of all'],
        ['days', '📅', 'Days played', 'Play any game on a new day. Every different day you play counts once, even on days you skip the Daily Challenge.', 'Up to 400 days'],
        ['weeks', '🗓️', 'Busy weeks', 'Play on 3 or more different days in the same week (Monday to Sunday). Each week like that counts once.', 'Up to 60 weeks'],
        ['dailies', '⭐', 'Daily Challenges done', 'Every Daily Challenge you\'ve played, streak or not. One per day.', 'Up to 150'],
        ['bestStreak', '📈', 'Best streak', 'Each day of your longest streak ever. It stays even after a streak ends.', 'Up to 150 days'],
      ]],
      ['Playing games', [
        ['tried', '🎮', 'Games tried', 'Play a game you\'ve never played before.', 'Up to 90 games'],
        ['regulars', '🔁', 'Favourite games', 'Play the same game 5 or more times. Each game you keep coming back to counts once.', 'Up to 90 games'],
        ['beaten', '🎯', 'Games with a score', 'Finish a game with a score on the board (any score counts).', 'Up to 90 games'],
        ['rated', '👍', 'Games rated', 'After playing a game, rate it with the thumbs up or down on its page.', 'Up to 90 games'],
        ['sessions', '🕹️', 'Play sessions', 'Each time you start a game.', 'Up to 1,500'],
      ]],
      ['Skill', [
        ['firsts', '🥇', 'World #1', 'Hold the top spot on a game\'s world leaderboard.', 'Per game'],
        ['top10', '🏅', 'World top 10', 'Get into the top 10 on a game\'s world leaderboard.', 'Per game'],
        ['level', '⬆️', 'Level', 'Earn XP by playing: new games, personal bests, daily challenges and badges all give XP. Each level counts.', 'Keeps going'],
        ['badges', '🎖️', 'Badges', 'Unlock badges from your profile (tap your level chip at the top to see them all and what each needs).', 'Up to 30'],
      ]],
      ['One time', [
        ['avatar', '🧑‍🎨', 'Make your avatar', 'Create your avatar with the "Make your avatar" banner on the home page.', 'Once'],
      ]],
    ];
    const st = (me && me.st) || null, have = k => !st ? null : k === 'level' ? (me.level || 0) : Math.min(+st[k] || 0, k === 'sessions' ? 1500 : 1e9);
    /* "Which games?": the games where each one can be done, shown only when tapped */
    const gl = (list, note) => list.length ? `<details class="wg"><summary>Which games? (${list.length})</summary><div>${list.map(([id, extra]) => { const g = byIdP(id); return g ? `<a href="#${esc(id)}">${esc(g.title)}${extra ? ` <i>${esc(extra)}</i>` : ''}</a>` : ''; }).join('')}</div>${note ? `<p>${note}</p>` : ''}</details>` : '';
    const scored = Object.keys(SCORE).filter(id => byIdP(id)).sort((a, b) => byIdP(a).title.localeCompare(byIdP(b).title));
    const gamesFor = k => {
      if (k === 'firsts' || k === 'top10') return gl(scored.map(id => [id, P.ranks[id] ? (P.ranks[id] === 1 ? 'you\'re #1 ✓' : 'you: #' + P.ranks[id]) : '']), 'These games have world leaderboards. Your place shows next to the ones you\'ve played.');
      if (k === 'beaten') return gl(scored.filter(id => !((P.games[id] || {}).best > 0)).map(id => [id, '']), 'Games with a score board that you haven\'t scored on yet.');
      if (k === 'streak' || k === 'dailies') { const d = dailyGame(today()); return d && byIdP(d) ? gl([[d, (today() in P.daily) ? 'done today ✓' : 'today']], 'The Daily Challenge changes every day.') : ''; }
      if (k === 'tried') return gl(GAMES.filter(g => byIdP(g.id) && !P.games[g.id]).map(g => [g.id, '']).sort((a, b) => byIdP(a[0]).title.localeCompare(byIdP(b[0]).title)), 'Games you haven\'t played yet.');
      if (k === 'regulars') return gl(Object.keys(P.games).filter(id => byIdP(id) && (P.games[id].n || 0) < 5).sort((a, b) => P.games[b].n - P.games[a].n).map(id => [id, (P.games[id].n || 0) + ' / 5 plays']), 'Games you\'ve played that need a few more plays. Any game counts once you reach 5.');
      if (k === 'rated') return gl(Object.keys(P.games).filter(id => byIdP(id) && !P.rated[id]).map(id => [id, '']), 'Games you\'ve played but haven\'t rated yet.');
      return '';
    };
    const card = ([k, ic, t, d, cap]) => { const h = have(k), pts = W[k] || 0;
      return `<li class="way${k === 'streak' ? ' big' : ''}"><div class="wi" aria-hidden="true">${ic}</div><div class="wt"><b>${t}</b><span>${d}</span><small>${cap}</small>${gamesFor(k)}</div>
        <div class="wp"><b>+${num(pts)}</b><small>${k === 'avatar' ? 'once' : 'each'}</small>${h != null ? `<em class="${h ? 'got' : ''}">You: ${k === 'avatar' ? (h ? 'done ✓' : 'not yet') : num(h) + ' · +' + num(h * pts)}</em>` : ''}</div></li>`; };
"""+ s[j:]
a = s[s.index("      <section class=\"lbv-how\"><h2>How the Pulse Score works</h2>"):]
a = a[:a.index("</ul></section>`;") + len("</ul></section>`;")]
s = rep(s, a, """      <section class="lbv-how"><h2>How the Pulse Score works</h2><p>Your Pulse Score adds up everything below. Coming back often counts most of all. Played in the last 2 days? Your whole score gets a <b>×1.25 active bonus</b>. Away for a while, and it slowly shrinks until you play again (×1 within a week, down to ×0.6 after a month).${st ? '' : ' <b>Sign in</b> to see your own progress on each one.'}</p>
        ${WAYS.map(([g, list]) => `<h3>${g}</h3><ul class="ways">${list.map(card).join('')}</ul>`).join('')}
        <p class="lbv-fair">Your score updates a few seconds after you play. Every number is checked by the server, and each one can only grow as fast as real play allows, so there's no shortcut, just play!</p></section>`;""")
CSS = """
<style id="lbways-style">
  .lbv-how h3 { margin: 18px 0 8px; font: 800 13px/1 system-ui, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: #ffd23f; }
  .lbv-how ul.ways { grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
  .lbv-how li.way { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: start; gap: 12px; padding: 14px; font-weight: 500; }
  .lbv-how li.way .wi { font-size: 26px; line-height: 1; padding-top: 2px; }
  .lbv-how li.way .wt b { display: block; font-size: 16px; margin-bottom: 3px; } .lbv-how li.way .wt span { display: block; color: #cfc8b0; font-size: 14px; line-height: 1.4; }
  .lbv-how li.way .wt small { display: inline-block; margin-top: 6px; font-size: 11px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: #8c866f; }
  .lbv-how li.way .wp { text-align: right; } .lbv-how li.way .wp b { display: block; color: #ffd23f; font-size: 20px; } .lbv-how li.way .wp small { color: #8c866f; font-size: 12px; font-weight: 700; }
  .lbv-how li.way .wp em { display: block; margin-top: 8px; font-style: normal; font-size: 12px; font-weight: 800; color: #8c866f; white-space: nowrap; } .lbv-how li.way .wp em.got { color: #c6ff3d; }
  .lbv-how li.way.big { box-shadow: 0 0 0 1px rgba(255,210,63,.45) inset; background: rgba(255,210,63,.08); }
  .lbv-how .lbv-fair { margin: 16px 0 0; font-size: 14px; }
  .lbv-how details.wg { margin-top: 8px; } .lbv-how details.wg summary { cursor: pointer; display: inline-block; padding: 5px 10px; border-radius: 999px; background: rgba(255,210,63,.12); color: #ffd23f; font-size: 12px; font-weight: 800; list-style: none; }
  .lbv-how details.wg summary::-webkit-details-marker { display: none; } .lbv-how details.wg summary::after { content: ' ▾'; } .lbv-how details.wg[open] summary::after { content: ' ▴'; }
  .lbv-how details.wg div { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; max-height: 220px; overflow: auto; }
  .lbv-how details.wg a { padding: 5px 9px; border-radius: 9px; background: rgba(255,255,255,.07); color: #f1ecd8; text-decoration: none; font-size: 13px; font-weight: 700; }
  .lbv-how details.wg a:hover { background: rgba(255,210,63,.2); } .lbv-how details.wg a i { font-style: normal; color: #c6ff3d; font-weight: 800; margin-left: 4px; }
  .lbv-how details.wg p { margin: 6px 0 0; font-size: 12px; color: #8c866f; }
  @media (max-width: 520px) { .lbv-how ul.ways { grid-template-columns: 1fr; } }
</style>
"""
s = s.rstrip() + '\n' + CSS
open(page, 'w', encoding='utf8').write(s)
print('more ways to score added to', page, 'and', pj)
