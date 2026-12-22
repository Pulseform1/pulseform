/* ==========================================================================
   Profile preview: how the avatar would look across Pulseform (examples only,
   fictional players): navigation chip, profile card, sizes, leaderboard,
   lobby, achievement toast, and the same widgets in desktop and phone frames.
   ========================================================================== */
const PFP_CACHE = new Map();
function initialsPic(name, size) { const c = PAL.bg[3 + hash32(name) % 12]; return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${esc(name)}"><circle cx="32" cy="32" r="32" fill="${c}"/><text x="32" y="41" text-anchor="middle" font-family="Chakra Petch, Arial" font-weight="700" font-size="26" fill="#0a0c12">${esc(name[0] || '?')}</text></svg>`; }
/* a profile picture for any user: the saved PNG for you (what production would serve), live SVG for the demo players */
function pic(user, size, shape = 'circle') {
  if (!ST.admin.feature) return `<span class="pic ${shape}" style="--s:${size}px">${initialsPic(user.name, size)}</span>`;
  if (user.me && ST.player.pfp && ST.player.cfg) return `<span class="pic ${shape}" style="--s:${size}px"><img src="${shape === 'square' ? ST.player.pfp.square : size <= 48 ? ST.player.pfp.icon : ST.player.pfp.circle}" alt="Your profile picture" width="${size}" height="${size}"></span>`;
  const cfg = user.me ? myShown() : shown(ST.admin.users[user.id], null, user.id), key = JSON.stringify(cfg) + shape + (size >= 96) + ST.admin.disabled.join();
  let svg = PFP_CACHE.get(key); if (!svg) { svg = pfpSvg(cfg, { shape, size: 256, anim: ST.player.prefs.anim, fx: size >= 96 }); PFP_CACHE.set(key, svg); if (PFP_CACHE.size > 200) PFP_CACHE.delete(PFP_CACHE.keys().next().value); }
  return `<span class="pic ${shape}" style="--s:${size}px">${svg}</span>`;
}
const ME = () => ({ me: true, id: 'me', name: 'You', score: 6310, lvl: 30 });
function demoUser(id) { const d = DEMO_USERS.find(u => u[0] === id); return d ? { id: d[0], name: d[1], score: d[2], lvl: d[3] } : ME(); }

function navMock() {
  const me = ME();
  return `<div class="pv-nav"><span class="pv-logo"><span class="mark"><svg viewBox="0 0 24 24"><path d="M7 7h10v4h-4v2h4v4H7v-4h2v-2H7z" fill="#0a0c12"/></svg></span><span class="word">Pulse<b>box</b></span></span>
    <span class="pv-links"><span>Games</span><span>Leaderboards</span><span>Friends</span></span><span class="pv-acct">${pic(me, 34)}<span><b>${me.name}</b><small>Level ${me.lvl}</small></span></span></div>`;
}
function profileCard() {
  const me = ME(), cfg = myShown();
  return `<div class="pv-card"><div class="pv-hero">${pic(me, 132)}<div><h3>Your profile</h3><p class="dim">Level ${me.lvl} · Arcade Ace</p>
    <div class="pv-badges">${['Speed Runner', '50 Games', 'Daily Streak', 'Team Player'].map(b => `<span>${ico('star')}${b}</span>`).join('')}</div></div></div>
    <div class="pv-body">${avatarSvg(cfg, { view: 'full', bg: true, fx: true })}<div class="pv-stats"><div><b>184</b><small>Games played</small></div><div><b>37</b><small>Achievements</small></div><div><b>${fmtN(me.score)}</b><small>Points</small></div></div></div></div>`;
}
const fmtN = n => n.toLocaleString('en-US');
function leaderboard(compact) {
  const rows = DEMO_USERS.map(([id]) => demoUser(id)); rows.splice(4, 0, ME());
  return `<div class="pv-lb"><h3>Top players <span class="dim">· example</span></h3><ol>${rows.map((u, i) => `<li class="${u.me ? 'me' : ''}"><span class="rk">${i + 1}</span>${pic(u, compact ? 30 : 38)}<span class="nm">${esc(u.name)}${u.me ? ' <em>you</em>' : ''}</span><span class="sc">${fmtN(u.score)}</span>${u.me ? '<span class="rp"></span>' : `<button class="rp" data-act="report" data-v="${u.id}" title="Report ${esc(u.name)}'s avatar">${ico('flag')}</button>`}</li>`).join('')}</ol></div>`;
}
function lobby() {
  const ps = [ME(), demoUser('u2'), demoUser('u6'), demoUser('u9')];
  return `<div class="pv-lobby"><h3>Multiplayer lobby <span class="dim">· example</span></h3><div class="lob">${ps.map((u, i) => `<div class="lp">${pic(u, 72, 'square')}<b>${esc(u.name)}</b><small class="${i < 3 ? 'ok' : 'dim'}">${i < 3 ? 'Ready' : 'Choosing a game'}</small></div>`).join('')}</div></div>`;
}
function achievementToast() { return `<div class="pv-ach">${pic(ME(), 46)}<div><small>Achievement unlocked</small><b>Canyon Threader</b></div>${ico('star', 'big')}</div>`; }
function sizesStrip() {
  const me = ME();
  return `<div class="pv-sizes"><h3>Every size <span class="dim">· circle and square</span></h3><div class="sz">${[24, 32, 48, 64, 96, 128].map(s => `<figure>${pic(me, s)}<figcaption>${s}px</figcaption></figure>`).join('')}</div><div class="sz">${[32, 64, 128].map(s => `<figure>${pic(me, s, 'square')}<figcaption>${s}px</figcaption></figure>`).join('')}</div>
    <div class="dl"><button class="btn ghost" data-act="dl" data-v="circle">${ico('download')}Full size circle (1024px)</button><button class="btn ghost" data-act="dl" data-v="square">${ico('download')}Full size square (1024px)</button></div></div>`;
}
function previewHtml() {
  return `<section class="preview" id="preview">
    <div class="pv-intro card"><div><h2>Your avatar around Pulseform</h2><p class="dim">Examples of where the profile picture would appear. These players are fictional. Save in the studio and every spot below updates.</p></div>${ST.player.cfg ? '' : '<p class="warn">You have not saved an avatar yet, so these show your current draft.</p>'}${ST.admin.feature ? '' : `<p class="warn">The avatar feature is switched off in the Dev panel, so everyone shows a plain initial.</p>`}</div>
    <div class="pv-grid">
      <div class="card span2">${navMock()}</div>
      <div class="card">${profileCard()}</div>
      <div class="card">${leaderboard(false)}</div>
      <div class="card">${lobby()}${achievementToast()}</div>
      <div class="card">${sizesStrip()}</div>
      <div class="card span2"><h3>Desktop and phone <span class="dim">· the same widgets in each frame</span></h3><div class="devices">
        <div class="dev desk"><div class="dev-bar"><i></i><i></i><i></i></div><div class="dev-scr">${navMock()}<div class="dev-cols">${profileCard()}${leaderboard(false)}</div></div></div>
        <div class="dev phone"><div class="dev-notch"></div><div class="dev-scr">${navMock()}${profileCard()}${leaderboard(true)}</div></div>
      </div></div>
    </div></section>`;
}
function previewRefresh() { const el = $('#page-preview'); if (el && !el.hidden) { el.innerHTML = previewHtml(); } }
async function downloadPic(shape) {
  const cfg = myShown(), url = await svgToPng(pfpSvg(cfg, { shape, size: 1024, anim: false }), 1024);
  modal(`<h3>Your profile picture · 1024 x 1024</h3><div class="bigpic"><img src="${url}" alt="Your profile picture, ${shape}" width="1024" height="1024"><p class="dim">Right-click or long-press the picture to save it.</p></div><div class="mrow"><button class="btn pri" data-act="mclose">Done</button></div>`);
}

/* ---------- reporting (closed list of reasons; reports only go to the admin queue, nothing is automatic) ---------- */
const REPORT_REASONS = [['outfit', 'Inappropriate outfit or combination'], ['symbol', 'Hateful or offensive symbol or look'], ['impersonation', 'Made to look like a real person to mock or harass'], ['other', 'Something else against the rules']];
function openReport(uid) {
  const u = uid === 'me' ? ME() : demoUser(uid);
  modal(`<h3>${ico('flag')} Report ${esc(u.name)}'s avatar</h3><div class="rep-pic">${pic(u, 96)}</div>
    <p class="dim">Reports go to Pulseform admins, who review them by hand. Nothing changes automatically, and nobody is flagged for how their avatar's skin, face, hair or culture looks.</p>
    <div class="reasons">${REPORT_REASONS.map(([k, n], i) => `<label><input type="radio" name="rr" value="${k}"${i === 0 ? ' checked' : ''}> ${n}</label>`).join('')}</div>
    <div class="mrow"><button class="btn ghost" data-act="mclose">Cancel</button><button class="btn pri" data-act="sendreport" data-v="${u.id}">Send report</button></div>`);
}
function sendReport(uid) {
  const reason = ($('input[name=rr]:checked') || {}).value || 'other', cfg = uid === 'me' ? JSON.parse(JSON.stringify(ST.player.cfg || ST.cur)) : JSON.parse(JSON.stringify(ST.admin.users[uid]));
  ST.admin.reports.push({ id: ST.admin.nextReport++, user: uid, reason, at: Date.now(), cfg, status: 'open' }); saveAdmin(); closeModal();
  toast(`${ico('check')} Report sent to the admin queue (Dev panel).`, 'ok');
}
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="mbox card" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = $('button, input', m); if (f) f.focus(); }
function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
